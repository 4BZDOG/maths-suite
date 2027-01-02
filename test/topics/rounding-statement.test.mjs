// =============================================================
// test/topics/rounding-statement.test.mjs — every rounded answer says how it was rounded.
//
// For the sub-ops below, an answer that is a decimal, or whose working is an
// approximation (≈ / \approx), or a trig reverse calculation, must carry a
// rounding instruction in the clue ("to the nearest …", "to n decimal places",
// "correct to …", "significant figures"). Students cannot match a key that
// was rounded without being told to round.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { SUB_OPS } from '../../generators/subOps.js';

// Sub-ops whose answers can be rounded: trig, rates, money, statistics, volume and
// the surd / log / quadratic / distance answers. Exact-only ops (IQR and box-plot
// fences are half-integers, π-free areas are exact at 2 d.p.) are left out.
const AFFECTED = {
    'Trigonometry': ['find-side', 'find-angle', 'applications', 'sine-rule', 'cosine-rule',
        'area-rule', 'trig-equations', 'trig-3d', 'obtuse-angles', 'bearings'],
    'Ratios & Rates': ['unit-rate', 'speed'],
    'Probability': ['experimental'],
    'Financial Maths': ['simple-interest', 'compound-interest', 'simple-vs-compound',
        'compound-period', 'depreciation', 'term-payments', 'loans-bnpl', 'commission',
        'wages', 'gst', 'markup-profit', 'currency'],
    'Statistics': ['std-dev', 'mean-median'],
    'Volume': ['capacity', 'cylinder', 'composite-removed', 'pyramid', 'cone', 'sphere'],
    "Pythagoras' Theorem": ['hypotenuse', 'short-side'],
    'Equations': ['quad-formula', 'cubic-equations', 'complete-square', 'simultaneous-nonlinear'],
    'Non-linear Relationships': ['parabola-features'],
    'Linear Relationships': ['distance', 'linear-models'],
    'Variation & Rates of Change': ['rates-of-change', 'direct-variation', 'inverse-variation'],
    'Logarithms': ['evaluate', 'laws'],
};

// "to the nearest …", "to 2 d.p.", "correct to 1 decimal place", "3 significant figures", "whole number"
const ROUNDING_PHRASE = /nearest|decimal place|d\.p\.|\bdp\b|significant figure|s\.f\.|correct to|\bto \d+ ?(?:d\.p\.|dp|decimal|significant|s\.f\.)|whole number|whole years|complete years|nearest cent/i;

// Trig reverse calculations (the clue gives a rounded angle, the key is a height or distance):
// the working divides by tan(...), so the answer is rounded even when it prints as an integer.
function needsRounding(q, topic, op) {
    const ans = String(q.answer);
    const worked = String(q.worked || '');
    if (/\\sqrt|surd/.test(String(q.answerDisplay || ''))) return false;   // exact surd, shown as a surd
    // a unit conversion is exact (volume-capacity.test.mjs works each answer out again), and so is a mean or
    // median with one decimal place, unless its working says ≈
    if (/\d\.\d/.test(ans) && !['capacity', 'mean-median'].includes(op)) return true;
    if (/approx|≈/.test(worked)) return true;
    if (topic === 'Trigonometry' && op === 'applications' && /\\tan\(/.test(worked) && /\\tan\(\d+(\.\d+)?°\)/.test(worked)) return true;
    return false;
}

test('Rounding: every affected sub-op states the rounding when the answer is rounded', () => {
    const failures = [];
    let checked = 0;
    for (const [topic, ops] of Object.entries(AFFECTED)) {
        assert.ok(SUB_OPS[topic], `unknown topic ${topic}`);
        for (const op of ops) {
            assert.ok(SUB_OPS[topic].some(o => o.key === op), `${topic} has no sub-op ${op}`);
            for (const difficulty of ['Easy', 'Medium', 'Hard']) {
                for (let seed = 1; seed <= 8; seed++) {
                    const qs = generateMathsQuestions({ subTopic: topic, difficulty, count: 12, seed,
                        subOpsFilter: { [topic]: [op] }, stage: 'Stage 5', includePath: true });
                    for (const q of qs) {
                        checked++;
                        if (!needsRounding(q, topic, op)) continue;
                        if (!ROUNDING_PHRASE.test(q.clue)) {
                            failures.push(`${topic} | ${op} | ${difficulty}: "${q.clue.slice(0, 160)}" => ${q.answer}`);
                        }
                    }
                }
            }
        }
    }
    assert.ok(checked > 500, `only ${checked} questions checked`);
    // one line per sub-op: the count of failing questions and one example
    const byOp = new Map();
    for (const f of failures) {
        const key = f.split(':')[0];
        if (!byOp.has(key)) byOp.set(key, { n: 0, ex: f });
        byOp.get(key).n++;
    }
    const summary = [...byOp].map(([k, v]) => `${k} (${v.n}): ${v.ex}`);
    assert.equal(failures.length, 0, `rounded answers without a rounding instruction:\n  ${summary.join('\n  ')}`);
});
