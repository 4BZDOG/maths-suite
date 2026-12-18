// =============================================================
// test/text-hygiene.test.mjs — the wording slips the worksheet reviews found stay fixed.
//
// Every Stage 4 and Stage 5 sub-topic is sampled at each difficulty and the clues are
// checked as printed (latexToText, the PDF's text), for:
//   - a doubled full stop ("Round to 2 d.p..")
//   - "A $80 item" (needs "An")
//   - a lowercase aside after the question ("…? (round to the nearest litre).")
//   - "Answer Yes or No" (the sheets say "Answer yes or no.")
//   - "regular triangle" (an equilateral triangle) and "the rainfall (mm) are"
// Plus the PDF text fixes: T_n is lowered, ∠A has no gap, and maths prints a true
// minus sign when the font has one.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../generators/subOps.js';
import { latexToText, setLatexAsciiFallback } from '../pdf/pdfHelpers.js';
import { anArticles, endPunct } from '../generators/engine/postprocess.js';

let SAMPLE = null;
function sample() {
    if (SAMPLE) return SAMPLE;
    SAMPLE = [];
    for (const stage of ['Stage 4', 'Stage 5']) {
        for (const [topic, ops] of Object.entries(SUB_OPS)) {
            for (const op of ops) {
                if (!isSubOpAllowed(op, stage, true, true)) continue;
                for (const difficulty of ['Easy', 'Medium', 'Hard']) {
                    for (const seed of [1, 2]) {
                        const qs = generateMathsQuestions({ subTopics: [topic], subOpsFilter: { [topic]: [op.key] },
                            difficulty, count: 12, seed, stage, includePath: true });
                        for (const q of qs) SAMPLE.push({ where: `${stage} / ${topic} / ${op.key} / ${difficulty} / seed ${seed}`, q });
                    }
                }
            }
        }
    }
    return SAMPLE;
}
const printed = (s) => latexToText(String(s ?? '').replace(/\{\{[a-z]+:([^{}]*)\}\}/g, '$1'));

const RULES = [
    ['doubled full stop', /[^.]\.\.(?!\.)/],
    ['"A" before a number read with a vowel', /\b[Aa] \$?(8\d*|11|18)\b/],
    ['lowercase aside after the question', /\? +\([a-z][a-z ]+\)|[.?]\s+\((round|answer|use|give|write)\b/],
    ['"Answer Yes or No"', /[Aa]nswer Yes or No/],
    ['"regular triangle"', /regular triangle/],
    ['data label used as a plural noun', /\b(rainfall|water usage) \((mm|L)\) are\b/],
];

for (const [name, re] of RULES) {
    test(`no clue prints a ${name}`, () => {
        // "Answer yes or no." in lower case is the house style; the capitalised form is the slip.
        const bad = sample().filter(({ q }) => re.test(printed(q.clue)))
            .map(({ where, q }) => `${where}: ${printed(q.clue)}`);
        assert.deepEqual(bad.slice(0, 10), []);
    });
}

test('endPunct reads a closing tag as the end of the sentence', () => {
    assert.equal(endPunct('How long? Round to {{constraint:2 d.p.}}'), 'How long? Round to {{constraint:2 d.p.}}');
    assert.equal(endPunct('Round {{constraint:to 2 decimal places}}'), 'Round {{constraint:to 2 decimal places}}.');
});

test('"An" before a dollar amount read with a vowel', () => {
    assert.equal(anArticles('A $\\$80$ item'), 'An $\\$80$ item');
    assert.equal(anArticles('a $\\$18$ ticket'), 'an $\\$18$ ticket');
    assert.equal(anArticles('A $\\$20$ item'), 'A $\\$20$ item');
});

test('PDF text: lowered subscripts, ∠ with no gap, true minus with an embedded font', () => {
    assert.equal(latexToText('$T_n = 3n - 1$', { draw: true }), 'T_(n) = 3n - 1');
    assert.equal(latexToText('$T_n = 3n - 1$'), 'Tn = 3n - 1');           // measuring: inline
    assert.equal(latexToText('$\\angle Q = 90$°'), '∠Q = 90°');
    try {
        setLatexAsciiFallback(() => true);                                  // a font with U+2212
        assert.equal(latexToText('$-4 - (-3)$'), '−4 − (−3)');
        assert.equal(latexToText('$\\text{x-intercept}$'), 'x-intercept');  // a hyphenated word stays
    } finally { setLatexAsciiFallback(false); }
    setLatexAsciiFallback(true);                                            // the standard font
    try { assert.equal(latexToText('$-4 - (-3)$'), '-4 - (-3)'); } finally { setLatexAsciiFallback(false); }
});

// A maths span joined to a word ("$x$-coordinate") wraps as one word, so a line never
// starts with "-coordinate". Checked across a range of widths with a stand-in jsPDF.
test('PDF clue wrap keeps "$x$-coordinate" together', async () => {
    const { _drawClueInline } = await import('../pdf/pdfExport.js');
    const clue = 'A point moves along the line and stops when its $x$-coordinate is $4$. Find its $y$-coordinate.';
    for (let w = 70; w <= 200; w += 3) {   // wide enough for "x-coordinate." on one line
        const calls = [];
        let size = 10;
        const doc = {
            setFont() {}, setFontSize(s) { size = s; }, setTextColor() {}, setDrawColor() {}, setLineWidth() {},
            getTextWidth: t => t.length * size * 0.5, getTextColor: () => '#0f172a',
            text(t, x, y) { calls.push({ t, x, y }); }, line() {}, rect() {},
        };
        _drawClueInline(doc, clue, 10, 20, w, 10, 'helvetica', [15, 23, 42], 6);
        const minX = Math.min(...calls.map(c => c.x));
        const starts = calls.filter(c => Math.abs(c.x - minX) < 0.01).map(c => c.t);
        assert.ok(!starts.some(t => /^-coordinate/.test(t)), `width ${w}: a line starts with "-coordinate"`);
    }
});
