// =============================================================
// test/page-spread.test.mjs — a printed page does not bunch one sub-op, template, worded
// answer or "explain the error" form together (spreadPage in generators/engine/variety.js).
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSetBands } from '../generators/mathsQuestionGen.js';
import { spreadPage, PAGE_WINDOW } from '../generators/engine/variety.js';

const q = (topic, subOp, clue, answerDisplay = '$1$') => ({ topic, subOp, clue, answerDisplay, diagram: null });

test('spreadPage only reorders, and keeps one sub-op apart when it can', () => {
    const items = [q('P', 'a', 'One $1$'), q('P', 'a', 'Two words $2$'), q('P', 'a', 'Three $3$ more'), q('P', 'b', 'Four $4$ x'), q('P', 'c', 'Five $5$ y z')];
    const out = spreadPage(items);
    assert.equal(out.length, items.length);
    assert.deepEqual(new Set(out), new Set(items));
    assert.deepEqual(out.slice(0, 3).map(x => x.subOp), ['a', 'b', 'c']);
});

test('spreadPage keeps a small pool whole when it cannot spread it', () => {
    const items = Array.from({ length: 6 }, (_, i) => q('P', 'a', `Find ${'x'.repeat(i + 1)} $${i}$`));
    assert.deepEqual(spreadPage(items), items);
});

const SELECTIONS = [
    ['Stage 4', ['Statistics', 'Probability', 'Data Classification and Visualisation']],
    ['Stage 4', ["Properties of Geometrical Figures", 'Time', "Pythagoras' Theorem"]],
    ['Stage 4', ['Algebraic Indices', 'Equations', 'Linear Relationships']],
    ['Stage 5', ['Indices', 'Algebraic Indices', 'Equations']],
    ['Stage 5', ['Linear Relationships', 'Non-linear Relationships', 'Variation & Rates of Change']],
    ['Stage 5', ['Rounding', 'Algebra', 'Financial Maths']],
];

test('on the first page of each band no sub-op appears three times and no more than two questions explain an error', () => {
    for (const [stage, subTopics] of SELECTIONS) {
        for (let s = 1; s <= 12; s++) {
            const sets = generateSetBands({ subTopics, count: 30, seed: s * 7331, stage, includePath: false });
            for (const band of ['easy', 'medium', 'hard']) {
                const page = sets[band].slice(0, PAGE_WINDOW);
                const ops = {};
                for (const x of page) ops[`${x.topic}|${x.subOp}`] = (ops[`${x.topic}|${x.subOp}`] || 0) + 1;
                const most = Math.max(...Object.values(ops));
                assert.ok(most <= 2, `${stage} ${subTopics.join(', ')} ${band} seed ${s}: one sub-op ${most} times`);
                const errors = page.filter(x => /\b(?:says|claims|writes|thinks|works out)\b.*\b(?:Explain|error|mistake|wrong)\b/i.test(x.clue)).length;
                assert.ok(errors <= 2, `${stage} ${band} seed ${s}: ${errors} explain-the-error questions`);
            }
        }
    }
});
