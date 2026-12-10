// =============================================================
// test/topics/stage-leakage.test.mjs — Stage 5 content must not appear in the Stage 4 pool.
//
// Box plots, five-number summaries and skew (distribution shape) are Stage 5 focus areas.
// Each test checks the sub-op table (which ops a Stage 4 worksheet may draw from) and then
// generates the full Stage 4 pool over many seeds and checks that no question teaches them.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { activeSubOps, SUB_OPS } from '../../generators/subOps.js';

const STAGE5_ONLY_STATS = [
    'five-number-summary', 'box-plot', 'distribution-shape',
    'iqr', 'std-dev', 'compare-data', 'bivariate', 'scatter', 'line-of-best-fit', 'statistical-inquiry',
];
const LEAK_PATTERN = /skew|symmetr|box plot|five-number|outlier|interquartile|quartile/i;

test('Stage 4 Statistics has no Stage 5 ops', () => {
    const keys = activeSubOps('Statistics', 'Stage 4', false).map(op => op.key);
    const leaked = keys.filter(k => STAGE5_ONLY_STATS.includes(k));
    assert.deepEqual(leaked, [], `Stage 5 ops offered in Stage 4: ${leaked.join(', ')}`);
});

test('distribution-shape is offered in Stage 5 and never in Stage 4', () => {
    const op = SUB_OPS.Statistics.find(o => o.key === 'distribution-shape');
    assert.ok(op, 'distribution-shape op exists');
    assert.deepEqual(op.stages, ['Stage 5'], 'distribution-shape is restricted to Stage 5');
    const s5 = activeSubOps('Statistics', 'Stage 5', true).map(o => o.key);
    assert.ok(s5.includes('distribution-shape'), 'distribution-shape still offered in Stage 5');
});

test('Stage 4 Statistics pool generates no box plots, skew or quartile questions (200 seeds × 3 difficulties)', () => {
    const keys = activeSubOps('Statistics', 'Stage 4', false).map(op => op.key);
    assert.ok(keys.length > 0, 'Stage 4 Statistics has ops');
    const leaks = [];
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = generateMathsQuestions({
                subTopic: 'Statistics', difficulty, count: 8, seed,
                subOpsFilter: keys, stage: 'Stage 4', includePath: false,
            });
            for (const q of qs) {
                if (LEAK_PATTERN.test(q.clue) || q.diagram?.type === 'box-plot' || q.diagram?.type === 'box-plots') {
                    leaks.push(`${difficulty} seed ${seed}: ${q.clue.slice(0, 100)}`);
                }
            }
        }
    }
    assert.deepEqual(leaks.slice(0, 5), [], `Stage 5 content in Stage 4 pool (${leaks.length} hits)`);
});
