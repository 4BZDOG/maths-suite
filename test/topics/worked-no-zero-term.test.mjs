// =============================================================
// A clue or worked line never writes a zero term ("8x + 0 = 360", "2(2) - 0 = 4").
// Every sub-op × difficulty, both stages, a few seeds. A zero coordinate
// inside a difference such as "(3 - 0)" is a real step and is allowed.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../../generators/subOps.js';
import { DIFFS } from '../_helpers.mjs';

const ZERO_TERM = /\+ 0(?![.\d])/;

test('no clue or worked line writes "+ 0"', () => {
    const hits = [];
    for (const [stage, includePath] of [['Stage 4', false], ['Stage 5', true]]) {
        for (const [topic, ops] of Object.entries(SUB_OPS)) {
            for (const op of ops) {
                if (!isSubOpAllowed(op, stage, includePath, true)) continue;
                for (const difficulty of DIFFS) {
                    for (const seed of [11, 4007]) {
                        const qs = generateMathsQuestions({
                            subTopics: [topic], subOpsFilter: { [topic]: [op.key] },
                            difficulty, count: 12, seed, stage, includePath,
                        });
                        for (const q of qs) {
                            for (const text of [q.clue, q.worked]) {
                                if (text && ZERO_TERM.test(text)) hits.push(`${stage} ${topic} > ${op.key} [${difficulty}]: ${text.slice(0, 120)}`);
                            }
                        }
                    }
                }
            }
        }
    }
    assert.deepEqual([...new Set(hits)], [], 'clue or worked lines with a "+ 0" term');
});
