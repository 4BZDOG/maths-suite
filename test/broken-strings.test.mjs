// =============================================================
// test/broken-strings.test.mjs — printed text keeps its maths intact.
//
// Stage 5 review (Dec 2026) found workings that printed broken maths: nested
// braces in \sqrt and \frac collapsed ("√((D)2)²", "log(785)"), a log base took
// only the numerator ("log3x/(x - 16)"), "×" lost its spacing, "x1" leaked a
// placeholder into a key, Q_1/Q_3 printed literal underscores, and a
// rational function printed "+ 0". Every generated question is scanned here
// as the PDF prints it (latexToText), so a regression fails the suite.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../generators/subOps.js';
import { latexToText } from '../pdf/pdfHelpers.js';

const BROKEN = {
    'squared bracket after a root': /\(\(\w\)\d\)/,          // √((D)2)²
    'half lost inside a fraction': /\(\w\)\d\b/,           // (5)2
    'x1 placeholder in a worked line': /\bx1\b/,
    'literal Q_1 / Q_3': /Q_\d/,
    'underscore subscript left in text': /[a-zA-Zσµ]_[A-Za-z0-9]/,
    'missing space before ×': /\S×/,
    'constant + 0 in a function': /\)\s*\+ 0\b/,
};

test('no generated question prints a broken maths form', () => {
    const hits = [];
    for (const stage of ['Stage 4', 'Stage 5']) {
        const includePath = stage === 'Stage 5';
        for (const [topic, ops] of Object.entries(SUB_OPS)) {
            for (const op of ops) {
                if (!isSubOpAllowed(op, stage, includePath, true)) continue;
                for (const difficulty of ['Easy', 'Medium', 'Hard']) {
                    for (let seed = 1; seed <= 2; seed++) {
                        const qs = generateMathsQuestions({
                            subTopics: [topic], subOpsFilter: { [topic]: [op.key] },
                            difficulty, count: 12, seed: seed * 7919, stage, includePath,
                        });
                        for (const q of qs) {
                            for (const text of [q.clue, q.worked || '', String(q.answerDisplay || q.answer)]) {
                                const printed = latexToText(text);
                                for (const [name, re] of Object.entries(BROKEN)) {
                                    if (re.test(printed)) hits.push(`${name}: ${topic} > ${op.key} (${difficulty}): ${printed.slice(0, 120)}`);
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    assert.deepEqual([...new Set(hits)].slice(0, 10), []);
});

test('the converter keeps nested fractions, roots and log bases whole', () => {
    assert.equal(latexToText('$x = \\dfrac{\\log\\left(\\frac{78}{5}\\right)}{\\log 10}$'), 'x = (log(78/5))/(log 10)');
    assert.equal(latexToText('$\\log_{3}\\frac{x}{x - 16}$'), 'log3(x/(x - 16))');
    assert.equal(latexToText('$r = \\sqrt{(\\tfrac{D}{2})^2 + (\\tfrac{E}{2})^2 - F}$'), 'r = √((D/2)² + (E/2)² - F)');
    assert.equal(latexToText('$\\sqrt[3]{216}$'), '³√216');
});

test('the converter spaces × on both sides, including runs of it', () => {
    assert.equal(latexToText('$3\\times 3^{x}$'), '3 × 3ˣ');
    assert.equal(latexToText('$1200\\times2\\times1.175$'), '1200 × 2 × 1.175');
});

test('a Greek subscript keeps its symbol: σ_A prints as σA', () => {
    assert.equal(latexToText('$\\sigma_A = 7.515$'), 'σA = 7.515');
});
