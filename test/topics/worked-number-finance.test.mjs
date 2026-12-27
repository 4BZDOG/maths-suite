// =============================================================
// test/topics/worked-number-finance.test.mjs — every question of the
// Integers / Decimals / Fractions / Percentages / Financial Maths sub-ops
// below carries a non-empty `worked` solution, with no 'undefined' or 'NaN'.
// Where the answer is a plain number, the last number in `worked` must equal it.
// =============================================================
import { ungroup } from '../_helpers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const DIFFS_ALL = ['Easy', 'Medium', 'Hard'];
const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34];

// [topic, sub-op key, difficulties, stage]
const CELLS = [
    ['Integers', 'order-compare', DIFFS_ALL, 'Stage 4'],
    ['Integers', 'bodmas', DIFFS_ALL, 'Stage 4'],
    ['Integers', 'directed-context', ['Easy'], 'Stage 4'],
    ['Decimals', 'place-value', DIFFS_ALL, 'Stage 4'],
    ['Fractions', 'fraction-of', ['Medium', 'Hard'], 'Stage 4'],
    ['Fractions', 'multiply-divide', ['Easy'], 'Stage 4'],
    ['Percentages', 'fdp-convert-order', DIFFS_ALL, 'Stage 4'],
    ['Percentages', 'reverse-change', ['Medium'], 'Stage 4'],
    ['Financial Maths', 'gst', DIFFS_ALL, 'Stage 4'],
    ['Financial Maths', 'markup-profit', DIFFS_ALL, 'Stage 4'],
    ['Financial Maths', 'currency', DIFFS_ALL, 'Stage 5'],   // Stage 5 only (currency is in no Stage 4 source)
    ['Financial Maths', 'compound-period', DIFFS_ALL, 'Stage 5'],
    ['Financial Maths', 'depreciation', DIFFS_ALL, 'Stage 5'],
];

const NUMERIC = /^-?\d+(\.\d+)?$/;

for (const [topic, key, diffs, stage] of CELLS) {
    for (const diff of diffs) {
        test(`${topic} / ${key} / ${diff}: every question has a worked solution`, () => {
            let total = 0;
            for (const seed of SEEDS) {
                const qs = generateMathsQuestions({
                    subTopic: topic, subOpsFilter: { [topic]: [key] },
                    difficulty: diff, count: 12, seed, stage, includePath: true,
                });
                for (const q of qs) {
                    total++;
                    const w = q.worked;
                    assert.ok(typeof w === 'string' && w.trim() !== '',
                        `missing worked for: ${q.clue}`);
                    assert.ok(!/undefined|NaN/.test(w), `bad worked "${w}" for: ${q.clue}`);
                    const ans = String(q.answer);
                    if (NUMERIC.test(ans)) {
                        const nums = [...ungroup(w).matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
                        assert.ok(nums.length > 0, `no number in worked "${w}"`);
                        assert.equal(nums[nums.length - 1], Number(ans),
                            `worked "${w}" should end with answer ${ans}`);
                    }
                }
            }
            assert.ok(total > 0, 'no questions generated');
        });
    }
}
