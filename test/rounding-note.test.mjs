// =============================================================
// test/rounding-note.test.mjs — "Give your answer to the nearest cent." is for
// decimal-currency answers only (AUD, USD, NZD, EUR). It must not appear on
// stem-and-leaf scores, distances in km, yen or pence (GBP).
// The rule itself lives in test/regression/rules.mjs, which the PDF regression
// sweep also enforces on the sets it prints.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { SUB_OPS } from '../generators/subOps.js';
import { centNoteProblem } from './regression/rules.mjs';

test('"nearest cent" only appears on decimal-currency answers', () => {
    const bad = [];
    for (const topic of Object.keys(SUB_OPS)) {
        for (const difficulty of ['Easy', 'Medium', 'Hard']) {
            for (const stage of ['Stage 4', 'Stage 5']) {
                for (let seed = 1; seed <= 3; seed++) {
                    let qs = [];
                    try { qs = generateMathsQuestions({ subTopic: topic, difficulty, count: 12, seed, stage, includePath: true }); } catch { continue; }
                    for (const q of qs) {
                        const why = centNoteProblem(q);
                        if (why) bad.push(`${topic}: ${q.clue} → ${q.answerDisplay} (${why})`);
                    }
                }
            }
        }
    }
    assert.deepEqual(bad, []);
});
