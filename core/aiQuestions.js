// =============================================================
// core/aiQuestions.js — AI-drafted questions: the request, the prompt, the
// checks a draft must pass, and the shape a kept draft takes on a worksheet.
//
// Pure: no DOM and no network, so the Cloudflare Worker (stripe-worker/ai.js)
// and the app both import it, and the tests run it under Node. Only the worker
// calls the model. The app sends skill keys and levels, never free text, and
// the worker builds the prompt itself from SUB_OPS, so a caller cannot steer
// the model with its own wording.
//
// A draft is kept only if every check passes; a failed check drops that one
// question and the rest of the batch still counts. The checks catch broken
// markup, unpaired maths, missing working and an answer the working does not
// reach. Where the clue is a plain calculation or a linear equation, the answer
// is also worked out here (core/aiVerify.js): a wrong answer is dropped, and a
// right one is marked checked. Other drafts are kept and marked unchecked, so
// a teacher reviews every draft before it prints (see the Generate with AI dialog).
// =============================================================

import { SUB_OPS, isSubOpActive, subOpCodeIn } from '../generators/subOps.js';
import { verifyAnswer, AGREES, DISAGREES } from './aiVerify.js';

export const AI_STAGES = Object.freeze(['Stage 4', 'Stage 5']);
export const AI_DIFFICULTIES = Object.freeze(['Easy', 'Medium', 'Hard']);
export const AI_MAX_QUESTIONS = 12;   // per request
export const AI_MAX_SKILLS = 60;      // skills named in one request
export const AI_TOOL_NAME = 'submit_questions';

// ---- Request -------------------------------------------------

/**
 * Check a request body and turn it into the form the prompt is built from.
 * Only skills that SUB_OPS offers at this stage and Path setting pass, so a
 * request cannot reach a Stage 4 pool with Stage 5 content (or the reverse).
 * @returns {{ok: true, request: object} | {ok: false, error: string}}
 */
export function parseAiRequest(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('The request must be a JSON object.');
    const { stage, difficulty, count, subOps } = body;
    const includePath = body.includePath === undefined ? false : body.includePath;
    if (!AI_STAGES.includes(stage)) return fail('Stage must be Stage 4 or Stage 5.');
    if (typeof includePath !== 'boolean') return fail('includePath must be true or false.');
    if (!AI_DIFFICULTIES.includes(difficulty)) return fail('Difficulty must be Easy, Medium or Hard.');
    if (!Number.isInteger(count) || count < 1 || count > AI_MAX_QUESTIONS) {
        return fail(`count must be a whole number from 1 to ${AI_MAX_QUESTIONS}.`);
    }
    if (!Array.isArray(subOps) || subOps.length < 1 || subOps.length > AI_MAX_SKILLS) {
        return fail(`subOps must list from 1 to ${AI_MAX_SKILLS} skills.`);
    }

    const ops = [];
    const seen = new Set();
    for (const item of subOps) {
        if (!item || typeof item.topic !== 'string' || typeof item.key !== 'string') {
            return fail('Each skill needs a topic and a key.');
        }
        const op = (SUB_OPS[item.topic] || []).find(o => o.key === item.key);
        if (!op) return fail('A skill is not in the skill list.');
        if (!isSubOpActive(op, stage, includePath)) return fail('A skill is not offered at this stage.');
        const id = `${item.topic}\u0000${item.key}`;
        if (seen.has(id)) continue;
        seen.add(id);
        ops.push({ ref: ops.length + 1, topic: item.topic, key: item.key, label: op.label, outcome: subOpCodeIn(op, stage) ?? null });
    }
    return { ok: true, request: { stage, includePath, difficulty, count, ops } };
}

function fail(error) {
    return { ok: false, error };
}

// ---- Prompt --------------------------------------------------

const LEVELS = Object.freeze({
    Easy: {
        grade: 'elementary to basic',
        text: 'One familiar step, like a textbook example, with small whole numbers.',
    },
    Medium: {
        grade: 'sound to thorough',
        text: 'Two or three familiar steps, or a short worded context that needs a choice of method.',
    },
    Hard: {
        grade: 'heading towards A',
        text: 'Several linked steps, a reverse question (find the missing number), or an error to find. Stay inside the skill: this is not an extension problem.',
    },
});

const SYSTEM_PROMPT = `You write practice questions for NSW maths worksheets (NESA syllabus). A teacher checks every question before it prints, but each one must be right first time.

Rules:
- Submit every question with the ${AI_TOOL_NAME} tool. Do not reply in plain text.
- Use only the skills in the request. Set \`ref\` to the number of the skill each question tests, and spread the questions across the skills.
- Each question is self-contained, has one correct answer, and must not refer to a diagram, figure, table or graph.
- Check every calculation twice. If numbers are hard to check, choose simpler ones. Keep answers exact unless the question asks for rounding.
- Write in Australian English with NESA command words: "Calculate", "Find", "Show that", "Simplify", "Write your answer as".
- Put maths inside $...$ in LaTeX, for example $\\frac{3}{4}$, $x^2$ or $\\sqrt{12}$. Keep every $ paired. Write degrees as $40$° and area or volume units outside the maths, for example cm² or m³.
- In clue, answer, answerDisplay and worked, use plain text and LaTeX only: no Markdown, bold, colour, HTML, links, email addresses or names of real people.
- Multiple choice is allowed only when the clue ends with four lines, each starting (A) , (B) , (C) and (D) . Use it sparingly.
- answer is the final answer only, with units when the question asks for them. worked is the working in one or two short sentences or a chain of = steps, using the numbers in the clue, and it must reach every number in answer. Keep worked under 240 characters.
- Wrap the key concept in {{concept:...}} (at most one per question) and any form requirement, such as rounding, units or "as a fraction", in {{constraint:...}} (at most one). The question must still read correctly with the braces removed.
- Do not repeat a context or a set of numbers within the batch.`;

/**
 * The prompt for one request: a fixed system part and a user part that lists the
 * skills and the level. Built only from SUB_OPS and the parsed request.
 * @returns {{system: string, user: string}}
 */
export function buildAiPrompt(request) {
    const level = LEVELS[request.difficulty];
    const skills = request.ops
        .map(o => `${o.ref}. ${o.topic}: ${o.label}${o.outcome ? ` (outcome ${o.outcome})` : ''}`)
        .join('\n');
    const user = [
        `Write ${request.count} question${request.count === 1 ? '' : 's'} at ${request.difficulty} level (${level.grade}). ${level.text}`,
        `Stage: ${request.stage}${request.includePath ? ', with Path content' : ''}.`,
        'Skills (use the number as ref):',
        skills,
    ].join('\n');
    return { system: SYSTEM_PROMPT, user };
}

/** The tool the model must answer with; its input is checked by validateAiBatch(). */
export function aiToolSchema(count) {
    return {
        name: AI_TOOL_NAME,
        description: 'Submit the drafted questions for the worksheet.',
        input_schema: {
            type: 'object',
            properties: {
                questions: {
                    type: 'array',
                    maxItems: count,
                    items: {
                        type: 'object',
                        properties: {
                            ref: { type: 'integer', minimum: 1 },
                            clue: { type: 'string' },
                            answer: { type: 'string' },
                            answerDisplay: { type: 'string' },
                            worked: { type: 'string' },
                        },
                        required: ['ref', 'clue', 'answer', 'worked'],
                        additionalProperties: false,
                    },
                },
            },
            required: ['questions'],
            additionalProperties: false,
        },
    };
}

// ---- Checks --------------------------------------------------

const CUE_TAG_RE = /\{\{(concept|constraint):([^{}$]{1,60})\}\}/g;
const MAX_CUE_TAGS = 2;

const BANNED = Object.freeze([
    [/\*|__|`/, 'markdown'],
    [/<\/?[a-z][^>]*>/i, 'html'],
    [/\\(?:textbf|textit|emph|mathbf|boldsymbol|bf|bfseries|color|textcolor|colorbox|href|url|includegraphics|input|begin|end|write|def|newcommand)\b/, 'raw_markup'],
    [/https?:\/\/|www\.|\]\(/i, 'link'],
    [/[\w.+-]+@[\w-]+\.[\w.]+/, 'email'],
]);

const PLACEHOLDER_RE = /\?|…|\bTBD\b|\bundefined\b|\bNaN\b|\bnull\b|\bInfinity\b/;

// "in cm²" in the clue means the answer must carry that unit.
const UNIT_PHRASE_RE = /\bin (cm²|cm³|m²|m³|cm|mm|km|kg|mL|L|m|g|minutes|hours|seconds|dollars|cents|degrees)\b/;

/** Null when the text's maths and cue tags are sound, else a short code. */
export function checkMarkup(text) {
    for (const [re, code] of BANNED) if (re.test(text)) return code;

    const tags = text.match(CUE_TAG_RE) || [];
    if (tags.length > MAX_CUE_TAGS) return 'cue_tag_count';
    // "\$" is a literal dollar sign (currency, as $\$12$ in the generators), not a delimiter.
    const stripped = text.replace(CUE_TAG_RE, '').replace(/\\\$/g, '\u0001');
    if (/\{\{|\}\}/.test(stripped)) return 'cue_tag';

    const parts = stripped.split('$');
    if ((parts.length - 1) % 2 !== 0) return 'maths_unpaired';
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (i % 2 === 0) {
            if (/[{}]/.test(part)) return 'stray_brace';
            continue;
        }
        let depth = 0;
        for (const ch of part) {
            if (ch === '{') depth++;
            else if (ch === '}') depth--;
            if (depth < 0) return 'maths_braces';
        }
        if (depth !== 0) return 'maths_braces';
    }
    return null;
}

/** Null when the options are absent or exactly (A) to (D), one per line. */
function checkOptions(clue) {
    if (!/\(A\)|\(D\)/.test(clue)) return null;
    const letters = [...clue.matchAll(/^\((A|B|C|D)\) \S/gm)].map(m => m[1]).join('');
    return letters === 'ABCD' ? null : 'mcq_options';
}

/**
 * Check one drafted question. Returns the kept fields, or the first failed code.
 * @param {object} raw     - one entry of the tool input's questions
 * @param {object} request - the parsed request (from parseAiRequest)
 * @returns {{ok: true, draft: object} | {ok: false, code: string}}
 */
export function checkDraft(raw, request) {
    if (!raw || typeof raw !== 'object') return { ok: false, code: 'not_an_object' };
    const { ref, clue, answer } = raw;
    const answerDisplay = raw.answerDisplay == null || raw.answerDisplay === '' ? answer : raw.answerDisplay;
    const worked = raw.worked;
    const op = request.ops.find(o => o.ref === ref);
    if (!op) return { ok: false, code: 'unknown_ref' };
    if (typeof clue !== 'string' || clue.trim().length < 12) return { ok: false, code: 'clue_short' };
    if (clue.length > 700) return { ok: false, code: 'clue_long' };
    if (typeof answer !== 'string' || answer.trim() === '' || answer.length > 80) return { ok: false, code: 'answer_missing' };
    if (typeof answerDisplay !== 'string' || answerDisplay.length > 80) return { ok: false, code: 'answer_missing' };
    if (typeof worked !== 'string' || worked.trim().length < 10 || worked.length > 300) return { ok: false, code: 'worked_missing' };
    if (PLACEHOLDER_RE.test(answer) || PLACEHOLDER_RE.test(answerDisplay)) return { ok: false, code: 'answer_placeholder' };

    for (const text of [clue, answer, answerDisplay, worked]) {
        const code = checkMarkup(text);
        if (code) return { ok: false, code };
    }
    const optionCode = checkOptions(clue);
    if (optionCode) return { ok: false, code: optionCode };

    const unit = clue.match(UNIT_PHRASE_RE)?.[1];
    if (unit && !unitIn(answerDisplay + ' ' + answer, unit)) return { ok: false, code: 'unit_missing' };

    // Every number in the answer must appear in the working, so the working reaches it.
    const numbers = (answer.match(/\d+(?:\.\d+)?/g) || []);
    if (numbers.some(n => !worked.includes(n))) return { ok: false, code: 'worked_not_answer' };

    // Work the answer out independently where the clue allows it.
    const verdict = verifyAnswer(clue, answer);
    if (verdict === DISAGREES) return { ok: false, code: 'answer_disagrees' };

    return {
        ok: true,
        draft: {
            ref, topic: op.topic, key: op.key, clue: clue.trim(), answer: answer.trim(),
            answerDisplay: answerDisplay.trim(), worked: worked.trim(), checked: verdict === AGREES,
        },
    };
}

function unitIn(text, unit) {
    if (unit === 'degrees') return text.includes('°') || text.includes('degree');
    const core = unit.replace(/[²³]/g, '');
    return text.includes(unit) || text.includes(core);
}

/**
 * Check a whole tool input. Keeps drafts in order, drops failures and exact
 * repeats of a clue, and stops at the number asked for.
 * @returns {{questions: object[], rejected: {index: number, code: string}[]}}
 */
export function validateAiBatch(input, request) {
    const list = Array.isArray(input?.questions) ? input.questions : [];
    const questions = [];
    const rejected = [];
    const seen = new Set();
    list.forEach((raw, index) => {
        if (questions.length >= request.count) return;
        const result = checkDraft(raw, request);
        if (!result.ok) return rejected.push({ index, code: result.code });
        const key = result.draft.clue.toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(key)) return rejected.push({ index, code: 'duplicate' });
        seen.add(key);
        questions.push(result.draft);
    });
    return { questions, rejected };
}

// ---- Worksheet shape -----------------------------------------

/** FNV-1a, 32-bit, as a short hex string: a stable id for a draft. */
function hash32(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
}

/**
 * A kept draft in the shape the generator gives a question (generators/mathsQuestionGen.js),
 * so the preview, key and PDF handle it like any other. The app adds `category`.
 */
export function toWorksheetQuestion(draft, request) {
    const level = request.difficulty;
    return {
        id: 'ai_' + hash32(draft.topic + '|' + draft.key + '|' + draft.clue + '|' + draft.answer),
        topic: draft.topic,
        difficulty: level,
        clue: draft.clue,
        answer: draft.answer,
        answerDisplay: draft.answerDisplay,
        notes: draft.topic,
        subOp: draft.key,
        worked: draft.worked,
        unit: null,
        diagram: null,
        source: 'ai',
        checked: draft.checked === true,
    };
}
