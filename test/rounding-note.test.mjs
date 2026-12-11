// =============================================================
// test/rounding-note.test.mjs — "Give your answer to the nearest cent." is for
// decimal-currency answers only (AUD, USD, NZD, EUR). It must not appear on
// stem-and-leaf scores, distances in km, yen or pence (GBP).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { SUB_OPS } from '../generators/subOps.js';

const CENTS = /AUD|USD|NZD|EUR|\\\$/;
const NO_CENTS = /JPY|GBP|¥/;

test('"nearest cent" only appears on decimal-currency answers', () => {
    const bad = [];
    for (const topic of Object.keys(SUB_OPS)) {
        for (const difficulty of ['Easy', 'Medium', 'Hard']) {
            for (const stage of ['Stage 4', 'Stage 5']) {
                for (let seed = 1; seed <= 3; seed++) {
                    let qs = [];
                    try { qs = generateMathsQuestions({ subTopic: topic, difficulty, count: 12, seed, stage, includePath: true }); } catch { continue; }
                    for (const q of qs) {
                        if (!/to the nearest cent\./.test(q.clue)) continue;
                        // The answer's own currency decides it (a conversion from GBP to AUD is still cents).
                        const ans = q.answerDisplay || '';
                        const money = /\\\$/.test(q.clue) || CENTS.test(ans);   // a dollar sign in the maths means cents
                        if (!money || NO_CENTS.test(ans) || /\b(median|mode|range)\b/.test(q.clue)) {
                            bad.push(`${topic}: ${q.clue} → ${q.answerDisplay}`);
                        }
                    }
                }
            }
        }
    }
    assert.deepEqual(bad, []);
});
