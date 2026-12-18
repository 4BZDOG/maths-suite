// =============================================================
// test/explain-keys.test.mjs — "explain the mistake" questions are keyed in full.
//
// From the Stage 5 worksheet review: "Explain Sam's mistake, then give the correct
// answer" was keyed with the number alone, so a teacher marking the first part had
// nothing to go on. Every such question now keys a short reason beside the answer,
// as "$-35$ (Sam treated +12 as -12)". Stage 4 and Stage 5 sub-topics are sampled at
// Medium and Hard, where these questions live.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../generators/subOps.js';

// A clue that asks the student to explain or find someone's error.
const ASKS_WHY = /\b(Explain|Identify|Find)\b[^.?]*\b(his|her|their|the|[A-Z][a-z]+'s)\s+(sign\s+)?(error|mistake)\b|\bExplain (why|what)\b[^.?]*\bwrong\b/i;
// Text in the key outside the maths: the reason.
const reasonOf = s => String(s ?? '').replace(/\$[^$]*\$/g, '').replace(/[\s():]/g, '');

function sample() {
    const out = [];
    for (const stage of ['Stage 4', 'Stage 5']) {
        for (const [topic, ops] of Object.entries(SUB_OPS)) {
            for (const op of ops) {
                if (!isSubOpAllowed(op, stage, false, true)) continue;
                for (const difficulty of ['Medium', 'Hard']) {
                    for (const seed of [1, 2, 3, 4]) {
                        const qs = generateMathsQuestions({ subTopics: [topic], subOpsFilter: { [topic]: [op.key] },
                            difficulty, count: 12, seed, stage, includePath: false });
                        for (const q of qs) out.push({ stage, topic, op: op.key, difficulty, seed, q });
                    }
                }
            }
        }
    }
    return out;
}

test('an explain-the-mistake question keys the reason as well as the answer', () => {
    const asks = sample().filter(({ q }) => ASKS_WHY.test(q.clue));
    assert.ok(asks.length >= 10, `only ${asks.length} explain-the-mistake questions sampled`);
    const bad = asks.filter(({ q }) => reasonOf(q.answerDisplay ?? q.answer).length < 6);
    assert.deepEqual(bad.map(({ stage, topic, op, difficulty, seed, q }) =>
        `${stage} / ${topic} / ${op} / ${difficulty} / seed ${seed}: ${q.clue} → ${q.answerDisplay ?? q.answer}`), []);
});
