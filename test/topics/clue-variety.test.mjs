// =============================================================
// test/topics/clue-variety.test.mjs — every option has enough distinct
// wordings at every difficulty, so a worksheet does not repeat the same
// sentence with new numbers.
//
// A clue's *shape* is its text with every number replaced by "#" (the same
// rule generateMathsQuestions() uses to cap repeats on a page). For each
// topic / sub-op / difficulty, 20 seeds × 12 questions must produce at least
// MIN_SHAPES distinct shapes, across every stage and pathway the option
// appears in.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../../generators/mathsQuestionGen.js';
import { DIFFS, STAGE5_TOPICS, primaryStagesOf } from '../_helpers.mjs';

const MIN_SHAPES = 6;
const SEEDS = Array.from({ length: 20 }, (_, i) => (i + 1) * 104729 + 7);
const shapeOf = clue => clue.replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');

// Every (stage, includePath) combination the option can be generated in.
function settingsFor(topic, op) {
    const stages = [];
    if (!STAGE5_TOPICS.includes(topic) && (!op.stages || op.stages.includes('Stage 4'))) stages.push('Stage 4');
    if (!op.stages || op.stages.includes('Stage 5') || STAGE5_TOPICS.includes(topic)) stages.push('Stage 5');
    const paths = op.pathway === 'path' ? [true] : [true, false];
    return stages.flatMap(stage => paths.map(includePath => ({ stage, includePath })));
}

for (const [topic, ops] of Object.entries(SUB_OPS)) {
    test(`${topic}: every sub-op has at least ${MIN_SHAPES} clue wordings at each difficulty`, () => {
        const realError = console.error;
        console.error = () => {};
        const low = [];
        try {
            for (const op of ops) {
                // A primary op is held to the count in each of its stages; other ops across all of theirs.
                const groups = primaryStagesOf(op).length
                    ? primaryStagesOf(op).map(stage => [{ stage, includePath: false }])
                    : [settingsFor(topic, op)];
                for (const settings of groups) for (const difficulty of DIFFS) {
                    const shapes = new Set();
                    for (const { stage, includePath } of settings) {
                        for (const seed of SEEDS) {
                            const qs = generateMathsQuestions({
                                subTopic: topic, subOpsFilter: { [topic]: [op.key] },
                                difficulty, count: 12, seed, stage, includePath,
                            });
                            for (const q of qs) shapes.add(shapeOf(q.clue));
                        }
                    }
                    if (shapes.size < MIN_SHAPES) {
                        low.push(`${op.key} / ${difficulty}${groups.length > 1 ? ` / ${settings[0].stage}` : ''}: ${shapes.size} shape(s): ${[...shapes].slice(0, 3).join(' | ')}`);
                    }
                }
            }
        } finally {
            console.error = realError;
        }
        assert.equal(low.length, 0, `${low.length} low-variety option(s) in ${topic}:\n  ${low.join('\n  ')}`);
    });
}
