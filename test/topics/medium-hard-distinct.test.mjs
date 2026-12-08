// =============================================================
// test/topics/medium-hard-distinct.test.mjs
// Medium and Hard must differ in kind, not only in number size: at most
// MAX_SHARED of the clue shapes (numbers wildcarded) an option produces at
// Hard may also appear at Medium. Easy vs Hard is pinned elsewhere
// (difficulty-progression.test.mjs); this file pins Medium vs Hard.
//
// KNOWN_* lists the options that still share wording; remove an option from
// its list once its Hard questions have their own forms. The lists may only
// shrink: an option listed here that already passes fails the test, so the
// list never hides a regression.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS, generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { STAGE_TOPICS } from '../../core/outcomes.js';

const MAX_SHARED = 0.3;
const SEEDS = Array.from({ length: 8 }, (_, i) => (i + 1) * 15485863);

// Number, Indices and Time options.
const KNOWN_NUMBER = new Set([
    'Integers/add',
    'Integers/subtract',
    'Integers/multiply',
    'Integers/divide',
    'Integers/bodmas',
    'Rounding/sci-notation',
    'Decimals/place-value',
    'Decimals/add-subtract',
    'Rounding/nearest',
    'Fractions/simplify-convert',
    'Fractions/add-subtract',
    'Percentages/find-pct',
    'Indices/indices-evaluate',
    'Indices/indices-divide',
    'Indices/indices-power',
    'Time/convert',
    'Time/duration',
    'Time/zones',
]);

// Every other strand.
const KNOWN_OTHER = new Set([
    'Algebra/factorise-nonmonic',
    'Algebra/surds-simplify',
    'Statistics/bivariate',
    'Trigonometry/trig-equations',
    'Non-linear Relationships/identify-graph-path',
    'Probability/experimental',
    'Equations/both-sides',
    'Equations/one-step',
    'Financial Maths/simple-interest',
    'Linear Relationships/pattern-rule',
    'Linear Relationships/gradient-two-points',
    'Linear Relationships/plot-line',
    'Data Classification and Visualisation/frequency-total',
]);

const shape = (c) => c.replace(/-?\d+(\.\d+)?/g, '#');

// Stage the op is offered in (Stage 4 where it is offered in both).
function stageFor(topic, op) {
    if (op.stages) return op.stages[0];
    return STAGE_TOPICS['Stage 4'].includes(topic) ? 'Stage 4' : 'Stage 5';
}

function shapes(topic, op, difficulty) {
    const out = new Set();
    const realError = console.error;
    console.error = () => {};
    try {
        for (const seed of SEEDS) {
            for (const q of generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [op.key] }, difficulty,
                count: 12, seed, stage: stageFor(topic, op), includePath: true })) out.add(shape(q.clue));
        }
    } finally { console.error = realError; }
    return out;
}

for (const [topic, ops] of Object.entries(SUB_OPS)) {
    for (const op of ops) {
        const id = `${topic}/${op.key}`;
        test(`Medium and Hard differ in kind: ${id}`, () => {
            const m = shapes(topic, op, 'Medium');
            const h = shapes(topic, op, 'Hard');
            const shared = [...h].filter(s => m.has(s));
            const ratio = shared.length / Math.max(1, h.size);
            if (KNOWN_NUMBER.has(id) || KNOWN_OTHER.has(id)) {
                assert.ok(ratio > MAX_SHARED, `${id} now passes (${shared.length}/${h.size} Hard shapes shared): remove it from its KNOWN list`);
                return;
            }
            assert.ok(ratio <= MAX_SHARED,
                `${id}: ${shared.length}/${h.size} Hard clue shapes also appear at Medium, e.g. "${(shared[0] || '').slice(0, 100)}"`);
        });
    }
}
