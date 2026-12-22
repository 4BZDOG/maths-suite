// =============================================================
// stripe-worker/ai.js — AI question drafting, the server half.
//
// POST /api/ai/questions (routed in index.js) calls draftQuestions(). The
// Anthropic key stays on the server. A call goes to the model only when:
//   - the account's tier includes FEATURE.AI_GENERATION (Pro, admin);
//   - AI_ENABLED is "1", ANTHROPIC_API_KEY is set, the model is in
//     AI_CONFIG.models and AI_MONTHLY_BUDGET_USD is above zero (else 503);
//   - the request is valid (core/aiQuestions.js parseAiRequest; else 400);
//   - the user is under AI_CONFIG.requestsPerDay / requestsPerMonth (else 429);
//   - this month's spend plus the worst case for this call is within the budget (else 429).
//
// Question text is never stored or logged. KV holds only counts and spend, and
// the spend is reserved before each call and corrected after it. Like the copy
// counters, that is not atomic: two calls at once can overshoot a cap slightly.
// A hard guarantee needs a Durable Object (the roadmap in CLAUDE.md).
// =============================================================

import { AI_CONFIG, FEATURE, TIER, TIER_FEATURES } from '../payments/config.js';
import {
    AI_TOOL_NAME, aiToolSchema, buildAiPrompt, parseAiRequest, toWorksheetQuestion, validateAiBatch,
} from '../core/aiQuestions.js';

const ANTHROPIC_URL     = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';
const TIMEOUT_MS        = 60_000;
const COUNTER_TTL_S     = 40 * 24 * 60 * 60;   // outlives the longest window
const CHARS_PER_TOKEN   = 3;                    // conservative, for the worst case
const TOOL_TOKENS       = 2000;                 // allowance for the tool schema and framing

/** True when the worker may call the model at all (the switch and the key). */
export function aiConfigured(env) {
    return env?.AI_ENABLED === '1' && !!env.ANTHROPIC_API_KEY;
}

/** The model to call: AI_MODEL if it is priced in AI_CONFIG, else the default. Null if neither is. */
export function aiModelFor(env) {
    const model = env?.AI_MODEL || AI_CONFIG.model;
    return Object.hasOwn(AI_CONFIG.models, model) ? model : null;
}

/** The most the worker may spend in a Sydney month, in USD. Zero (the default) means no calls. */
export function aiBudgetUsd(env) {
    const n = Number(env?.AI_MONTHLY_BUDGET_USD);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

/** True when the tier includes AI generation, read from FEATURE_MIN_TIER. */
export function tierAllowsAi(tier) {
    return !!TIER_FEATURES[tier]?.has(FEATURE.AI_GENERATION);
}

/** KV keys for one user's request counts and the month's spend. */
export function aiUsageKeys(userId, dayKey, monthKey) {
    return {
        day:   `ai:${userId}:d:${dayKey}`,
        month: `ai:${userId}:m:${monthKey}`,
        spend: `ai-spend:m:${monthKey}`,
    };
}

/** What a call cost, in USD, from the usage the API reports. */
export function costUsd(model, usage) {
    const price = AI_CONFIG.models[model];
    const input  = Number(usage?.input_tokens)  || 0;
    const output = Number(usage?.output_tokens) || 0;
    return (input * price.input + output * price.output) / 1_000_000;
}

/** The most a call can cost: the whole prompt, and the largest answer the output limit allows. */
export function worstCaseUsd(model, promptChars) {
    const price = AI_CONFIG.models[model];
    const inputTokens = Math.ceil(promptChars / CHARS_PER_TOKEN) + TOOL_TOKENS;
    return (inputTokens * price.input + AI_CONFIG.maxOutputTokens * price.output) / 1_000_000;
}

/**
 * One call to the Messages API. The tool is forced, so the reply is the tool's input.
 * Returns { ok: true, input, usage } or { ok: false, status, reason }. Network errors and
 * timeouts throw; the caller maps them.
 */
export async function callAnthropic({ apiKey, model, prompt, count, fetchImpl = (...args) => fetch(...args), timeoutMs = TIMEOUT_MS }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetchImpl(ANTHROPIC_URL, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': ANTHROPIC_VERSION,
            },
            body: JSON.stringify({
                model,
                max_tokens: AI_CONFIG.maxOutputTokens,
                system: prompt.system,
                messages: [{ role: 'user', content: prompt.user }],
                tools: [aiToolSchema(count)],
                tool_choice: { type: 'tool', name: AI_TOOL_NAME },
            }),
            signal: controller.signal,
        });
        if (!res.ok) return { ok: false, status: res.status, reason: 'http' };
        const data = await res.json();
        const block = Array.isArray(data?.content)
            ? data.content.find(b => b?.type === 'tool_use' && b.name === AI_TOOL_NAME)
            : null;
        if (!block) return { ok: false, status: res.status, reason: 'no_tool_call' };
        return { ok: true, input: block.input, usage: data.usage };
    } finally {
        clearTimeout(timer);
    }
}

async function kvRead(kv, key) {
    const raw = await kv.get(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
}

async function kvWrite(kv, key, value) {
    await kv.put(key, JSON.stringify(value), { expirationTtl: COUNTER_TTL_S });
}

const reply = (status, body) => ({ status, body });

/**
 * The whole handler, without the HTTP layer. index.js authenticates and reads the
 * tier, then passes them in.
 * @returns {Promise<{status: number, body: object}>}
 */
export async function draftQuestions({ env, kv, userId, tier, body, dayKey, monthKey, fetchImpl }) {
    if (!tierAllowsAi(tier)) return reply(403, { error: 'pro_required' });
    if (!aiConfigured(env) || !kv) return reply(503, { error: 'ai_unavailable' });
    const model = aiModelFor(env);
    const budget = aiBudgetUsd(env);
    if (!model || budget <= 0) return reply(503, { error: 'ai_unavailable' });

    const parsed = parseAiRequest(body);
    if (!parsed.ok) return reply(400, { error: 'bad_request', message: parsed.error });
    const request = parsed.request;
    const prompt = buildAiPrompt(request);

    const keys = aiUsageKeys(userId, dayKey, monthKey);
    const admin = tier === TIER.ADMIN;
    const dayUsed = admin ? 0 : (await kvRead(kv, keys.day))?.count ?? 0;
    const monthUsed = admin ? 0 : (await kvRead(kv, keys.month))?.count ?? 0;
    if (!admin && dayUsed >= AI_CONFIG.requestsPerDay) return reply(429, { error: 'ai_limit', window: 'day' });
    if (!admin && monthUsed >= AI_CONFIG.requestsPerMonth) return reply(429, { error: 'ai_limit', window: 'month' });

    const spentBefore = (await kvRead(kv, keys.spend))?.usd ?? 0;
    const reserve = worstCaseUsd(model, prompt.system.length + prompt.user.length);
    if (spentBefore + reserve > budget) return reply(429, { error: 'budget_exhausted' });

    // Reserve before the call, and count the request even if it fails, so a
    // failing request cannot be retried without limit.
    await kvWrite(kv, keys.spend, { usd: spentBefore + reserve });
    if (!admin) {
        await kvWrite(kv, keys.day, { count: dayUsed + 1 });
        await kvWrite(kv, keys.month, { count: monthUsed + 1 });
    }

    let result;
    try {
        result = await callAnthropic({ apiKey: env.ANTHROPIC_API_KEY, model, prompt, count: request.count, fetchImpl });
    } catch (err) {
        const timedOut = err?.name === 'AbortError';
        console.error('[ai]', timedOut ? 'timeout' : 'network error');
        return reply(timedOut ? 504 : 502, { error: timedOut ? 'ai_timeout' : 'ai_provider_error' });
    }
    if (!result.ok) {
        console.error('[ai] provider', result.status, result.reason);
        // An HTTP error means the provider refused the request and billed nothing, so the
        // reservation goes back (an outage must not use up the month). A reply with no tool
        // call and a timeout may have been billed, so their reservation stays.
        if (result.reason === 'http') {
            const spentNow = (await kvRead(kv, keys.spend))?.usd ?? spentBefore + reserve;
            await kvWrite(kv, keys.spend, { usd: Math.max(0, spentNow - reserve) });
        }
        return reply(502, { error: 'ai_provider_error' });
    }

    // Swap the reservation for what the call really cost.
    const actual = costUsd(model, result.usage);
    const spentNow = (await kvRead(kv, keys.spend))?.usd ?? spentBefore + reserve;
    await kvWrite(kv, keys.spend, { usd: Math.max(0, spentNow - reserve) + actual });

    const batch = validateAiBatch(result.input, request);
    const questions = batch.questions.map(d => toWorksheetQuestion(d, request));
    console.log('[ai]', JSON.stringify({
        model, difficulty: request.difficulty, asked: request.count,
        kept: questions.length, rejected: batch.rejected.length, usd: Number(actual.toFixed(5)),
    }));

    const remaining = admin ? null : {
        day:   Math.max(0, AI_CONFIG.requestsPerDay - (dayUsed + 1)),
        month: Math.max(0, AI_CONFIG.requestsPerMonth - (monthUsed + 1)),
    };
    return reply(200, { questions, rejected: batch.rejected, remaining });
}
