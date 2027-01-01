// =============================================================
// test/pdf-latex.test.mjs — verify PDF text rendering matches HTML.
//
// 1.  Every LaTeX command used by the generator must have an explicit
//     mapping in pdf/pdfHelpers.js _parseLatex. The catch-all
//     /\\[a-zA-Z]+/g → '' silently deletes anything missing — leaving
//     unanswerable questions in print (see the \square regression).
// 2.  Markdown emphasis markers (* and **) must NOT leak into the final
//     PDF text (the inline drawer consumes them; the latexToText helper
//     strips them).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { latexToText, setLatexAsciiFallback } from '../pdf/pdfHelpers.js';
import { STAGE5_TOPICS as S5_ALL } from './_helpers.mjs';

const ALL_TOPICS = [
    'Integers', 'Decimals', 'Rounding', 'Fractions', 'Percentages',
    'Algebra', 'Geometry', 'Statistics', 'Financial Maths',
    'Probability', 'Ratios & Rates', 'Trigonometry', 'Non-linear Relationships',
];
const STAGE5_TOPICS = new Set(['Trigonometry', 'Non-linear Relationships']);

function gen(topic, difficulty, seed) {
    return generateMathsQuestions({
        subTopic: topic, difficulty, count: 8, seed,
        stage: STAGE5_TOPICS.has(topic) ? 'Stage 5' : 'Stage 4',
        includePath: true,
    });
}

test('latexToText: no LaTeX command survives the parser for any generated clue', () => {
    // Scan every topic × difficulty across many seeds. If any \command
    // makes it through latexToText, the catch-all strip is hiding it (the
    // word vanishes in the PDF) — flag it loudly.
    const stripped = new Map();   // command → sample clue
    for (const topic of ALL_TOPICS) {
        for (const diff of ['Easy', 'Medium', 'Hard']) {
            for (let seed = 1; seed <= 80; seed++) {
                const qs = gen(topic, diff, seed);
                for (const q of qs) {
                    for (const field of ['clue', 'worked', 'answer', 'answerDisplay']) {
                        const v = q[field];
                        if (!v) continue;
                        const out = latexToText(String(v));
                        const leftover = out.match(/\\[a-zA-Z]+/g);
                        if (leftover) {
                            for (const cmd of leftover) {
                                if (!stripped.has(cmd)) stripped.set(cmd, `${topic}/${diff}: ${v}`);
                            }
                        }
                    }
                }
            }
        }
    }
    assert.equal(stripped.size, 0,
        `LaTeX commands survived latexToText (would print as raw "\\foo"):\n` +
        [...stripped].map(([cmd, ex]) => `  ${cmd}  e.g. ${ex.slice(0, 100)}`).join('\n'));
});

test('latexToText: known commands map to the expected unicode', () => {
    const cases = [
        // From the regression — every form of \square
        ['$\\square + 7 = 12$',        '□ + 7 = 12'],
        ['$9 - \\square = 4$',         '9 - □ = 4'],
        ['$8\\square 0$',             '8□0'],
        ['$\\square 36$',             '□36'],
        // Greek + angle (Trig)
        ['$\\theta = 22.6°$',          'θ = 22.6°'],
        // Source "\angle A" has a space delimiting the command name; that space
        // is preserved (and the result reads more naturally that way).
        ['$\\angle A = 60°$',          '∠A = 60°'],
        // Statistics formula hint
        ['Use $\\overline{x} = \\text{sum} \\div n$.',
                                       'Use x̄ = sum ÷ n.'],
        // Pre-existing mappings — guard against future regressions
        ['$2 \\times 3$',              '2 × 3'],
        ['$6 \\div 2$',                '6 ÷ 2'],
        ['$\\frac{3}{4}$',             '3/4'],
        // \frac / \dfrac whose numerator or denominator carries an exponent
        // (nested braces) must still keep the division bar — a naive [^}]+
        // capture fails to match and silently drops it ("d⁸d⁵").
        ['$\\dfrac{d^{8}}{d^{5}}$',    'd⁸/d⁵'],
        ['$\\frac{p^{9}}{p^{5}}$',     'p⁹/p⁵'],
        // Compound fraction parts keep their grouping; single atoms stay bare.
        ['$\\dfrac{15d^{6}}{3d^{2}}$', '(15d⁶)/(3d²)'],
        ['$\\frac{3 + \\sqrt{3}}{3}$', '(3 + √3)/3'],
        ['$\\sqrt{16}$',               '√16'],
        // Indexed roots — cube root must not leak its "[3]" index (regression:
        // "\sqrt[3]{216}" printed as "[3]216" when the index rule was missing).
        ['$\\sqrt[3]{216}$',           '³√216'],
        ['Find $\\sqrt[3]{27}$',       'Find ³√27'],
        ['$\\sqrt[4]{81}$',            '⁴√81'],
        ['$\\sqrt{x + 1}$',            '√(x + 1)'],
        ['$\\pi r^2$',                 'π r²'],
        // An index without braces is one character, as in KaTeX: 16k²n printed as k with "2n" raised.
        ['$16k^2n$',                   '16k²n'],
        ['$-80b^2r^2$',                '-80b²r²'],
        ['$r^4y \\times 2^{10}$',       'r⁴y × 2¹⁰'],
        ['$x \\approx 3$',             'x ≈ 3'],
    ];
    for (const [input, expected] of cases) {
        const actual = latexToText(input);
        assert.equal(actual, expected,
            `latexToText(${JSON.stringify(input)}) → ${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`);
    }
});

test('latexToText: a \\frac/\\dfrac never collapses to juxtaposed terms (division bar survives)', () => {
    // Regression: \dfrac{d^{8}}{d^{5}} printed "d⁸d⁵" — the bar vanished, so the
    // question read as a product, not a quotient. Across every generated field,
    // any clue/worked containing a fraction command must keep a "/" after
    // conversion (the inline stand-in for the bar).
    // Force Stage 5 + Path so the gated \dfrac forms (divide / negative index)
    // are actually generated for the indices topics.
    const gen5 = (topic, diff, seed) => generateMathsQuestions({
        subTopic: topic, difficulty: diff, count: 8, seed,
        stage: 'Stage 5', includePath: true,
    });
    const offenders = [];
    for (const topic of ALL_TOPICS.concat(['Indices', 'Algebraic Indices'])) {
        for (const diff of ['Easy', 'Medium', 'Hard']) {
            for (let seed = 1; seed <= 60; seed++) {
                let qs;
                try { qs = gen5(topic, diff, seed); } catch { continue; }
                for (const q of qs) {
                    for (const field of ['clue', 'answerDisplay', 'worked']) {
                        const v = q[field];
                        if (!v || !/\\d?frac\{/.test(String(v))) continue;
                        const out = latexToText(String(v));
                        if (!out.includes('/')) offenders.push(`${topic}/${diff} ${field}: ${v} → ${out}`);
                    }
                }
            }
        }
    }
    assert.equal(offenders.length, 0,
        `fraction bar dropped during conversion:\n  ${offenders.slice(0, 8).join('\n  ')}`);
});

test('latexToText: markdown emphasis markers are stripped (not leaked as raw asterisks)', () => {
    const cases = [
        ['Find the **sum** of 3 and 4',         'Find the sum of 3 and 4'],
        ['Convert $\\frac{19}{8}$ to a *mixed number*.',
                                                'Convert 19/8 to a mixed number.'],
        ['**Calculate** the *sale price*.',     'Calculate the sale price.'],
    ];
    for (const [input, expected] of cases) {
        const actual = latexToText(input);
        assert.equal(actual, expected,
            `${JSON.stringify(input)} → ${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`);
        assert.ok(!/\*/.test(actual), `emphasis markers leaked: ${actual}`);
    }
});

test('latexToText: a mixed number keeps the whole part separate from the fraction', () => {
    // Regression: "$2\frac{2}{63}$" converted to "22/63" — the answer key for
    // "Evaluate 3 8/9 − 1 6/7" printed 22/63 instead of 2 2/63. Any digit sitting
    // directly in front of a \frac is a mixed number and needs a gap.
    const cases = [
        [String.raw`$2\frac{2}{63}$`,                        '2 2/63'],
        [String.raw`$2\frac{2}{3}$`,                         '2 2/3'],
        [String.raw`$2\dfrac{2}{3}$`,                        '2 2/3'],
        [String.raw`Evaluate $3\frac{8}{9} - 1\frac{6}{7}$`, 'Evaluate 3 8/9 - 1 6/7'],
        [String.raw`$\frac{1}{2}$`,                          '1/2'],   // plain fraction unchanged
    ];
    for (const [input, expected] of cases) {
        const actual = latexToText(input);
        assert.equal(actual, expected,
            `latexToText(${JSON.stringify(input)}) → ${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`);
    }
});

test('latexToText: no generated mixed number collapses into a single fraction', () => {
    // Every "W\frac{N}{D}" in a generated field must survive as "W N/D".
    const MIXED = /(\d+)\s*\\d?frac\s*\{(\d+)\}\s*\{(\d+)\}/g;
    const offenders = [];
    for (const topic of ALL_TOPICS) {
        for (const diff of ['Easy', 'Medium', 'Hard']) {
            for (let seed = 1; seed <= 80; seed++) {
                let qs;
                try { qs = gen(topic, diff, seed); } catch { continue; }
                for (const q of qs) {
                    for (const field of ['clue', 'answer', 'answerDisplay', 'worked']) {
                        const v = String(q[field] ?? '');
                        const out = latexToText(v);
                        for (const [, whole, num, den] of v.matchAll(MIXED)) {
                            if (!out.includes(`${whole} ${num}/${den}`)) {
                                offenders.push(`${topic}/${diff} ${field}: ${v} → ${out}`);
                            }
                        }
                    }
                }
            }
        }
    }
    assert.equal(offenders.length, 0,
        `mixed number collapsed during conversion:\n  ${offenders.slice(0, 8).join('\n  ')}`);
});

test('latexToText: subscripts never leak raw "_" into the PDF', () => {
    assert.equal(latexToText('$Q_1 = 14, Q_3 = 44$'), 'Q1 = 14, Q3 = 44');
    assert.equal(latexToText('$x_{n} + a_{max}$'), 'xn + a(max)');
    assert.equal(latexToText('$\\text{IQR} = Q_3 - Q_1$'), 'IQR = Q3 - Q1');
    // every generated clue/answer/worked line converts without an underscore
    for (const topic of ALL_TOPICS) for (const diff of ['Easy', 'Medium', 'Hard']) for (let seed = 1; seed <= 15; seed++) {
        for (const q of gen(topic, diff, seed)) {
            for (const field of [q.clue, q.answerDisplay, q.worked]) {
                if (!field) continue;
                assert.ok(!/[A-Za-z0-9)]_[A-Za-z0-9{]/.test(latexToText(field)), `raw subscript in PDF text: ${latexToText(field)}`);
            }
        }
    }
});

test('latexToText: no LaTeX command used by any generated question is silently deleted', () => {
    // Commands whose arguments carry the content (the command word itself may disappear).
    const STRUCTURAL = new Set(['frac', 'dfrac', 'tfrac', 'text', 'left', 'right', 'overline', 'mathrm', 'textbf', 'bar']);
    const seen = new Set();
    for (const q of everyQuestion()) {
        {
            for (const f of [q.clue, q.answerDisplay, q.worked]) {
                if (f) for (const m of f.matchAll(/\\([a-zA-Z]+)/g)) seen.add(m[1]);
            }
        }
    }
    const stripped = [...seen].filter(c => !STRUCTURAL.has(c) && latexToText(`$a \\${c} b$`) === 'a  b');
    assert.deepEqual(stripped, [], `LaTeX commands with no PDF mapping (they print as nothing): ${stripped.join(', ')}`);
});

test('latexToText: spacing commands become spaces, never literal backslashes', () => {
    assert.equal(latexToText('$Q_1 = 5.5,\\; Q_3 = 16$'), 'Q1 = 5.5,  Q3 = 16');
    assert.ok(!/\\/.test(latexToText('$a \\, b \\; c \\quad d \\! e$')));
});

// Every topic and sub-op (both stages where allowed), a few seeds each.
function* everyQuestion(seeds = [1, 2, 3, 4, 5, 6]) {
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            const stages = S5_ALL.includes(topic) || (op.stages && !op.stages.includes('Stage 4'))
                ? ['Stage 5'] : ['Stage 4', 'Stage 5'];
            for (const stage of stages) for (const difficulty of ['Easy', 'Medium', 'Hard']) for (const seed of seeds) {
                yield* generateMathsQuestions({
                    subTopic: topic, subOpsFilter: { [topic]: [op.key] }, difficulty,
                    count: 12, seed: seed * 977, stage, includePath: true,
                });
            }
        }
    }
}

test('latexToText: glyph fallback maps only what the loaded font cannot draw', () => {
    // A "latin" subset font: Latin-1, general punctuation and the minus sign.
    const latinSubset = cp => cp <= 0xff || (cp >= 0x2000 && cp <= 0x206f) || cp === 0x2212;
    try {
        setLatexAsciiFallback(latinSubset);
        assert.equal(latexToText('Use $\\pi \\approx 3.14$.'), 'Use pi ~ 3.14.');
        assert.equal(latexToText('$\\triangle XYZ$'), 'triangle XYZ');
        assert.equal(latexToText('$\\Delta = 25$'), 'Delta = 25');
        assert.equal(latexToText('$5 + \\square = 9$'), '5 + [ ] = 9');
        // drawSup() draws superscripts and the radical itself: they stay.
        assert.equal(latexToText('$x^6$, $\\sqrt{5}$, $8\\text{ cm}^2$'), 'x⁶, √5, 8 cm²');
        // The standard font (no embedded glyphs at all) maps superscripts too.
        setLatexAsciiFallback(true);
        assert.equal(latexToText('$x^6$ and $\\pi$'), 'x^6 and pi');
    } finally {
        setLatexAsciiFallback(false);
    }
});

test('latexToText: with a latin-subset font, every generated character is printable', () => {
    // Characters drawSup() renders itself (superscripts, √) need no glyph.
    const DRAWN = /[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿˣ⁺⁻√]/u;
    const latinSubset = cp => cp <= 0xff || (cp >= 0x2000 && cp <= 0x206f) || cp === 0x2212;
    const missing = new Map();
    try {
        setLatexAsciiFallback(latinSubset);
        for (const q of everyQuestion([1, 2])) {
            for (const f of [q.clue, q.answerDisplay, q.worked, String(q.answer ?? ''), q.unit || '']) {
                if (!f) continue;
                for (const ch of latexToText(f)) {
                    if (!latinSubset(ch.codePointAt(0)) && !DRAWN.test(ch) && !missing.has(ch)) missing.set(ch, f.slice(0, 80));
                }
            }
        }
    } finally {
        setLatexAsciiFallback(false);
    }
    assert.deepEqual([...missing.entries()], [], 'characters with no glyph and no ASCII fallback');
});

test('latexToText: senior notation (calculus, sums, sets, vectors)', () => {
    for (const [tex, text] of [
        ['$\\frac{dy}{dx} = 7\\pi$', 'dy/dx = 7π'], ['$\\frac{7\\pi}{4}$', '7π/4'], ['$P(A \\cap \\overline{B})$', 'P(A ∩ B\u0304)'],
        ['$\\overline{A \\cup B}$', 'A\u0305\u00a0\u0305∪\u0305\u00a0\u0305B\u0305'],
        ['$x \\in A$', 'x ∈ A'], ['$X \\sim \\operatorname{Bin}(5, p)$', 'X ~ Bin(5, p)'], ['$E(\\bar{X})$', 'E(X\u0304)'], ['$\\frac{\\sigma}{\\sqrt{n}}$', 'σ/√n'], ['$\\sin^{-1}\\frac{x}{7}$', 'sin⁻¹(x/7)'], ['$\\operatorname{cosec}\\theta$', 'cosec θ'],
    ]) assert.equal(latexToText(tex), text, tex);
    for (const tex of ['$\\int_0^2 x^2\\, dx$', '$\\sum_{k=1}^{n} k$', '$\\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}$', '$e^{x^2}$', '$\\dot{x} = 3$', '$\\utilde{a}$', '$\\left[ x^3 \\right]_0^2$']) {
        assert.doesNotMatch(latexToText(tex, { draw: true }), /\\|[{}]|undefined/, tex);
    }
});

test('latexToText: no symbol in a senior generator is dropped', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const dir = new URL('../generators/topics/senior/', import.meta.url), source = readdirSync(dir).map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n');
    const takes = { frac: '{1}{2}', sqrt: '{2}', text: '{t}', operatorname: '{t}', overline: '{x}', bar: '{x}', hat: '{x}', dot: '{x}', ddot: '{x}', mathbb: '{R}', utilde: '{x}', left: '(1\\right)', right: null, displaystyle: null };
    for (const c of new Set([...source.matchAll(/\\\\([A-Za-z]{2,})/g)].map(m => m[1]))) {
        if (takes[c] === null) continue;
        assert.notEqual(latexToText(`$a \\${c}${takes[c] ?? ''} b$`).replace(/[\s\u00a0]/g, ''), 'ab', `\\${c} prints as nothing`);
    }
});
