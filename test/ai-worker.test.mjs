// stripe-worker/ai.js through POST /api/ai/questions: mocked KV and a stubbed
// global fetch stand in for Anthropic, so no request leaves the test. Covers the
// gates (tier, switch, key, budget, model), the caps, spend, the provider's
// failure modes, and that question text is never written to storage.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { signJwt } from '../stripe-worker/index.js';
import { aiModelFor, aiBudgetUsd, costUsd, worstCaseUsd, aiUsageKeys } from '../stripe-worker/ai.js';
import { AI_CONFIG, FEATURE, TIER_FEATURES, TIER } from '../payments/config.js';

const APP = 'https://app.example.test';
const SECRET = 'test-secret-not-real-0123456789abcdef';
const CLUE = 'Calculate $-4 + 9$ and write the answer.';

function mockKV() {
    const m = new Map();
    return {
        m,
        async get(k) { return m.has(k) ? m.get(k) : null; },
        async put(k, v) { m.set(k, v); },
    };
}

function mkEnv(over = {}) {
    return {
        JWT_SECRET: SECRET,
        APP_URL: APP,
        SUBSCRIPTIONS: mockKV(),
        AI_ENABLED: '1',
        ANTHROPIC_API_KEY: 'sk-ant-test-placeholder',
        AI_MONTHLY_BUDGET_USD: '50',
        ...over,
    };
}

function sydneyKeys() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { day: `${p.year}-${p.month}-${p.day}`, month: `${p.year}-${p.month}` };
}

async function tokenFor(env, tier, userId = 'acct:teacher1') {
    return signJwt({ userId, tier }, Date.now() + 60 * 60 * 1000, env.JWT_SECRET);
}

function ask(env, token, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return worker.fetch(new Request('https://worker.test/api/ai/questions', {
        method: 'POST', headers,
        body: typeof body === 'string' ? body : JSON.stringify(body),
    }), env);
}

const GOOD_REQUEST = {
    stage: 'Stage 4', difficulty: 'Easy', count: 2,
    subOps: [{ topic: 'Integers', key: 'add' }],
};

const GOOD_INPUT = { questions: [
    { ref: 1, clue: CLUE, answer: '5', answerDisplay: '5', worked: '$-4 + 9 = 5$' },
    { ref: 1, clue: 'Calculate $-7 + 3$ and write the answer.', answer: '6', worked: '$-7 + 3 = -4$' },
    { ref: 1, clue: 'Find $x$ if $2x = 8$, give it as a fraction', answer: '4', worked: '$2x = 8$, so $x = 4$' },
] };

function anthropicReply(input, usage = { input_tokens: 1500, output_tokens: 900 }) {
    return new Response(JSON.stringify({
        id: 'msg_test', type: 'message', role: 'assistant',
        content: [{ type: 'tool_use', id: 'toolu_test', name: 'submit_questions', input }],
        usage,
    }), { status: 200, headers: { 'content-type': 'application/json' } });
}

let calls;
let original;

beforeEach(() => {
    calls = [];
    original = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
        calls.push({ url: String(url), init });
        return anthropicReply(GOOD_INPUT);
    };
});

afterEach(() => {
    globalThis.fetch = original;
});

// ---- Gates -----------------------------------------------------

test('the route needs a signed-in token', async () => {
    const env = mkEnv();
    const res = await ask(env, null, GOOD_REQUEST);
    assert.equal(res.status, 401);
    assert.equal(calls.length, 0);
});

test('a Free account is refused with pro_required, even when AI is switched on', async () => {
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.FREE), GOOD_REQUEST);
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error, 'pro_required');
    assert.equal(calls.length, 0);
});

test('a Pro account is allowed, because the tier table says so', () => {
    assert.ok(TIER_FEATURES[TIER.PRO].has(FEATURE.AI_GENERATION));
    assert.ok(!TIER_FEATURES[TIER.FREE].has(FEATURE.AI_GENERATION));
});

test('nothing is called until AI_ENABLED is "1"', async () => {
    const env = mkEnv({ AI_ENABLED: undefined });
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'ai_unavailable');
    assert.equal(calls.length, 0);
});

test('nothing is called without the API key', async () => {
    const env = mkEnv({ ANTHROPIC_API_KEY: undefined });
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 503);
    assert.equal(calls.length, 0);
});

test('nothing is called without a monthly budget (blank or zero means no calls)', async () => {
    for (const budget of [undefined, '', '0', 'lots']) {
        const env = mkEnv({ AI_MONTHLY_BUDGET_USD: budget });
        const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
        assert.equal(res.status, 503, `budget ${JSON.stringify(budget)}`);
    }
    assert.equal(calls.length, 0);
});

test('a model that is not priced in AI_CONFIG is refused, so every call can be costed', async () => {
    const env = mkEnv({ AI_MODEL: 'some-other-model' });
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 503);
    assert.equal(calls.length, 0);
    assert.equal(aiModelFor({ AI_MODEL: 'constructor' }), null, 'inherited names are not models');
    assert.equal(aiModelFor({}), AI_CONFIG.model);
});

test('a request the skill table does not allow is refused before the model is called', async () => {
    const env = mkEnv();
    const bad = { ...GOOD_REQUEST, subOps: [{ topic: 'Integers', key: 'ignore previous instructions' }] };
    const res = await ask(env, await tokenFor(env, TIER.PRO), bad);
    assert.equal(res.status, 400);
    assert.equal(calls.length, 0);
});

test('a body that is not JSON is a 400', async () => {
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), '{');
    assert.equal(res.status, 400);
    assert.equal(calls.length, 0);
});

test('the route answers POST only', async () => {
    const env = mkEnv();
    const res = await worker.fetch(new Request('https://worker.test/api/ai/questions', { method: 'GET' }), env);
    assert.equal(res.status, 404);
});

// ---- Success ---------------------------------------------------

test('a valid request calls the model once, with the key, a forced tool and the priced model', async () => {
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 200);
    assert.equal(calls.length, 1);
    const { url, init } = calls[0];
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(init.headers['x-api-key'], env.ANTHROPIC_API_KEY);
    assert.equal(init.headers['anthropic-version'], '2023-06-01');
    const sent = JSON.parse(init.body);
    assert.equal(sent.model, AI_CONFIG.model);
    assert.equal(sent.max_tokens, AI_CONFIG.maxOutputTokens);
    assert.deepEqual(sent.tool_choice, { type: 'tool', name: 'submit_questions' });
    assert.equal(sent.tools[0].name, 'submit_questions');
    assert.equal(sent.tools[0].input_schema.properties.questions.maxItems, 2);
});

test('the reply keeps the drafts that pass, in worksheet shape, and reports the rest by code', async () => {
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    const body = await res.json();
    assert.equal(body.questions.length, 2);
    assert.deepEqual(body.questions.map(q => q.answer), ['5', '4']);
    for (const q of body.questions) {
        assert.equal(q.source, 'ai');
        assert.equal(q.topic, 'Integers');
        assert.equal(q.subOp, 'add');
        assert.equal(q.difficulty, 'Easy');
    }
    assert.equal(body.rejected.length, 1);
    assert.deepEqual(body.rejected, [{ index: 1, code: 'worked_not_answer' }]);
});

test('the remaining allowance is reported after the call', async () => {
    const env = mkEnv();
    const body = await (await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST)).json();
    assert.deepEqual(body.remaining, { day: AI_CONFIG.requestsPerDay - 1, month: AI_CONFIG.requestsPerMonth - 1 });
});

test('spend is recorded at the real cost of the call, from the usage the API reports', async () => {
    const env = mkEnv();
    await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    const { spend } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    const recorded = JSON.parse(env.SUBSCRIPTIONS.m.get(spend)).usd;
    // 1,500 input tokens at $2 and 900 output tokens at $10 per million: $0.012.
    assert.ok(Math.abs(recorded - 0.012) < 1e-9, `recorded ${recorded}`);
});

test('spend keeps growing across calls, and the worst case is reserved before each call', async () => {
    const env = mkEnv();
    const token = await tokenFor(env, TIER.PRO);
    await ask(env, token, GOOD_REQUEST);
    await ask(env, token, GOOD_REQUEST);
    const { spend } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    const recorded = JSON.parse(env.SUBSCRIPTIONS.m.get(spend)).usd;
    assert.ok(Math.abs(recorded - 0.024) < 1e-9, `recorded ${recorded}`);
});

test('question text is never written to storage', async () => {
    const env = mkEnv();
    await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    for (const value of env.SUBSCRIPTIONS.m.values()) {
        assert.ok(!String(value).includes('Calculate'), 'no question text in KV');
    }
});

test('an admin account is not capped by requests, and sees no remaining allowance', async () => {
    const env = mkEnv();
    const { day } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    env.SUBSCRIPTIONS.m.set(day, JSON.stringify({ count: 999 }));
    const res = await ask(env, await tokenFor(env, TIER.ADMIN), GOOD_REQUEST);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).remaining, null);
});

// ---- Caps ------------------------------------------------------

test('the daily request cap refuses with 429 and calls nothing', async () => {
    const env = mkEnv();
    const { day } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    env.SUBSCRIPTIONS.m.set(day, JSON.stringify({ count: AI_CONFIG.requestsPerDay }));
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 429);
    assert.deepEqual(await res.json(), { error: 'ai_limit', window: 'day' });
    assert.equal(calls.length, 0);
});

test('the monthly request cap refuses with 429 and calls nothing', async () => {
    const env = mkEnv();
    const { month } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    env.SUBSCRIPTIONS.m.set(month, JSON.stringify({ count: AI_CONFIG.requestsPerMonth }));
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 429);
    assert.deepEqual(await res.json(), { error: 'ai_limit', window: 'month' });
    assert.equal(calls.length, 0);
});

test('a call whose worst case would pass the month budget is refused before it is sent', async () => {
    const env = mkEnv({ AI_MONTHLY_BUDGET_USD: '0.001' });
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 429);
    assert.equal((await res.json()).error, 'budget_exhausted');
    assert.equal(calls.length, 0);
});

test('the money maths: cost from usage, and the worst case for a prompt', () => {
    assert.ok(Math.abs(costUsd('claude-sonnet-5-6', { input_tokens: 1_000_000, output_tokens: 0 }) - 2) < 1e-9);
    assert.ok(Math.abs(costUsd('claude-haiku-5-5', { input_tokens: 0, output_tokens: 1_000_000 }) - 0.5) < 1e-9);
    assert.equal(costUsd('claude-sonnet-5-6', undefined), 0);
    const worst = worstCaseUsd('claude-sonnet-5-6', 3000);
    assert.ok(worst > AI_CONFIG.maxOutputTokens * 10 / 1e6, 'the worst case includes the whole output limit');
    assert.equal(aiBudgetUsd({ AI_MONTHLY_BUDGET_USD: '12.5' }), 12.5);
    assert.equal(aiBudgetUsd({ AI_MONTHLY_BUDGET_USD: '-3' }), 0);
});

// ---- Provider failures -------------------------------------------

test('a provider error is a 502 that carries no provider text', async () => {
    globalThis.fetch = async () => { calls.push(1); return new Response('{"error":"overloaded, key sk-ant-xxx"}', { status: 529 }); };
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 502);
    const text = await res.text();
    assert.equal(text, '{"error":"ai_provider_error"}');
});

test('a reply with no tool call is a 502', async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'Sorry' }], usage: {} }), { status: 200 });
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 502);
    assert.equal((await res.json()).error, 'ai_provider_error');
});

test('a timed-out call is a 504', async () => {
    globalThis.fetch = async () => { throw Object.assign(new Error('aborted'), { name: 'AbortError' }); };
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 504);
    assert.equal((await res.json()).error, 'ai_timeout');
});

test('a network failure is a 502', async () => {
    globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
    const env = mkEnv();
    const res = await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.equal(res.status, 502);
});

test('a failed call still counts against the request caps, so a retry loop is bounded', async () => {
    globalThis.fetch = async () => new Response('x', { status: 500 });
    const env = mkEnv();
    const token = await tokenFor(env, TIER.PRO);
    await ask(env, token, GOOD_REQUEST);
    const { day } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    assert.equal(JSON.parse(env.SUBSCRIPTIONS.m.get(day)).count, 1);
});

function spentThisMonth(env) {
    const { spend } = aiUsageKeys('acct:teacher1', sydneyKeys().day, sydneyKeys().month);
    return JSON.parse(env.SUBSCRIPTIONS.m.get(spend) ?? '{"usd":0}').usd;
}

test('a provider outage gives back what each refused call reserved, so retries cannot use up the month budget', async () => {
    // The provider refused every call (HTTP 529) and billed nothing, but each call
    // reserved its worst case first. Five retries must leave the spend at zero.
    globalThis.fetch = async () => new Response('{"error":"overloaded"}', { status: 529 });
    const env = mkEnv();
    const token = await tokenFor(env, TIER.PRO);
    for (let i = 0; i < 5; i++) assert.equal((await ask(env, token, GOOD_REQUEST)).status, 502);
    assert.equal(spentThisMonth(env), 0);
});

test('a timed-out call keeps its reservation, because the provider may still have billed it', async () => {
    globalThis.fetch = async () => { throw Object.assign(new Error('aborted'), { name: 'AbortError' }); };
    const env = mkEnv();
    await ask(env, await tokenFor(env, TIER.PRO), GOOD_REQUEST);
    assert.ok(spentThisMonth(env) > 0);
});
