// =============================================================
// test/pdf-superscript.test.mjs — exponents must survive PDF export.
//
// The embedded fontsource "latin" TTF subset (pdf/pdfFonts.js → latin-*.ttf)
// only carries ¹²³ (Latin-1); the U+2070 block (⁰⁴⁵⁶⁷⁸⁹ⁿ) is absent, so an
// exponent like x⁶ or 5⁰ silently vanished in the PDF answer key. drawSup()
// renders every exponent as a smaller, RAISED ASCII glyph (always present in
// the subset) instead of trusting the superscript codepoints, and draws √ as
// real vector strokes rather than a font glyph (also missing from the subset).
// These tests lock that in: no Unicode superscript glyph may reach doc.text(),
// the exponent digit must be drawn smaller and above the baseline, and √ must
// never be spelled out as the literal word "sqrt".
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawSup, measureSup, hasSuperscript, latexToText } from '../pdf/pdfHelpers.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
// The fontsource latin subset: Latin-1, general punctuation (en dash, quotes, ellipsis) and the minus sign.
const NOT_IN_LATIN_SUBSET = /[^\x00-\xFF\u2000-\u206F\u2212]/;

// Minimal jsPDF stand-in: records every text() call with the active font size,
// plus every line() call (drawSup draws √ as vector strokes, not text, since
// the embedded font subset has no √ glyph — see _drawRadical in pdfHelpers.js).
// Also records the font family of each text() call (so symbol runs drawn with
// the built-in 'symbol' font are told apart from text) and each stroked rect().
function mockDoc() {
    const calls = [];
    const lines = [];
    const rects = [];
    let size = 10;
    let font = { fontName: 'helvetica', fontStyle: 'normal' };
    return {
        calls,
        lines,
        rects,
        setFontSize(s) { size = s; },
        setFont(name, style) { font = { fontName: name, fontStyle: style }; },
        getFont() { return font; },
        getTextWidth(t) { return t.length * size * 0.5; },
        text(t, x, y) { calls.push({ t, x, y, size, font: font.fontName }); },
        getTextColor() { return '#0f172a'; },
        setDrawColor() {},
        setLineWidth() {},
        line(x1, y1, x2, y2) { lines.push({ x1, y1, x2, y2 }); },
        rect(x, y, w, h, style) { rects.push({ x, y, w, h, style }); },
    };
}

const SUP_GLYPHS = /[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿˣ⁺⁻]/;

test('hasSuperscript detects the U+2070 block and Latin-1 superscripts', () => {
    assert.ok(hasSuperscript('125x⁶'));
    assert.ok(hasSuperscript('5⁰'));
    assert.ok(hasSuperscript('a²'));
    assert.ok(!hasSuperscript('125x'));
    assert.ok(!hasSuperscript(''));
});

test('drawSup never emits a Unicode superscript glyph (would be a missing glyph in the subset)', () => {
    // Every exponent the indices generator can produce: 0 and 4-9 live in the
    // U+2070 block that the latin subset lacks.
    for (const exp of ['0', '4', '5', '6', '7', '8', '9', '11', 'n']) {
        const text = latexToText(`$x^{${exp}}$`);     // e.g. "x⁶"
        const doc = mockDoc();
        drawSup(doc, text, 0, 100, 10);
        for (const c of doc.calls) {
            assert.ok(!SUP_GLYPHS.test(c.t),
                `drawSup drew a superscript glyph "${c.t}" for exponent ${exp} — it will vanish in the PDF`);
        }
        // The bare exponent digits must still be present, just de-superscripted.
        const drawn = doc.calls.map(c => c.t).join('');
        assert.equal(drawn, `x${exp}`, `expected base+exponent "x${exp}", got "${drawn}"`);
    }
});

test('drawSup raises the exponent and shrinks it', () => {
    const doc = mockDoc();
    drawSup(doc, latexToText('$5^{0}$'), 0, 100, 10);   // "5⁰"
    const base = doc.calls.find(c => c.t === '5');
    const exp  = doc.calls.find(c => c.t === '0');
    assert.ok(base && exp, 'both base and exponent drawn');
    assert.equal(base.y, 100, 'base sits on the baseline');
    assert.ok(exp.y < base.y, 'exponent is raised above the baseline');
    assert.ok(exp.size < base.size, 'exponent is drawn smaller than the base');
});

test('measureSup matches the advance drawSup produces and counts the smaller exponent', () => {
    const doc = mockDoc();
    const text = latexToText('$2^{7}$');   // "2⁷"
    const endX = drawSup(doc, text, 0, 100, 10);
    assert.equal(measureSup(doc, text, 10), endX, 'measured width equals drawn advance');
    // "2" at size 10 + "7" at size 7 → 0.5*10 + 0.5*7 = 8.5 (narrower than 10).
    assert.ok(measureSup(doc, text, 10) < doc.getTextWidth('27'),
        'superscript run is measured at the reduced size');
});

test('the "^(?)" missing-index fallback renders as a raised "?" — never a literal caret', () => {
    // "Find the missing index" clues produce $3^{?}$, which has no Unicode
    // superscript glyph and falls back to caret notation "3^(?)". It must still
    // draw as a raised "?" rather than the literal "^(?)".
    const text = latexToText('Find the missing index: $(3^{?})^{2} = 3^{4}$');
    assert.ok(hasSuperscript(text), 'caret fallback is treated as a superscript');
    const doc = mockDoc();
    drawSup(doc, text, 0, 100, 10);
    const drawn = doc.calls.map(c => c.t).join('');
    assert.ok(!drawn.includes('^('), `literal caret leaked into the PDF: "${drawn}"`);
    assert.ok(!/[()]/.test(doc.calls.find(c => c.t.includes('?'))?.t ?? '?'),
        'the "?" is drawn bare, without its caret parentheses');
    const q = doc.calls.find(c => c.t === '?');
    assert.ok(q && q.y < 100 && q.size < 10, 'the "?" is raised and smaller');
});

// The fontsource "latin" subset is also missing every non-Latin-1 math symbol
// (√ π θ ∠ ≈ ≤ ≥ ≠ ∞ → □). drawSup draws √ as vector strokes, □ as a vector box, and
// the Greek and relation symbols with jsPDF's built-in Symbol font, so none of them
// reach the body font as raw characters.

// π θ ∠ ≈ ≥ are drawn with jsPDF's built-in Symbol font: the code is the Adobe
// Symbol encoding character (π = 'p', θ = 'q', ≈ = 0xBB, ≥ = 0xB3, ∠ = 0xD0).
test('drawSup draws symbols with the Symbol font, not ASCII spellings', () => {
    const cases = [
        // [input, symbol-font codes in order, the rest of the text drawn in the body font]
        ['$\\theta = 12.7$°',     ['q'],          ' = 12.7°'],
        ['$\\pi \\approx 3.14$',  ['p', '\xBB'],  '  3.14'],
        ['$\\angle A = 60$°',     ['\xD0'],       ' A = 60°'],
        ['7 $\\geq$ 5',           ['\xB3'],       '7  5'],
        ['$y \\propto x$',        ['\xB5'],       'y  x'],
    ];
    for (const [input, codes, body] of cases) {
        const doc = mockDoc();
        drawSup(doc, latexToText(input, { draw: true }), 0, 100, 10);
        const symbolCodes = doc.calls.filter(c => c.font === 'symbol').map(c => c.t);
        const bodyText = doc.calls.filter(c => c.font !== 'symbol').map(c => c.t).join('');
        assert.deepEqual(symbolCodes, codes, `${input}: symbol-font codes`);
        assert.equal(bodyText, body, `${input}: body text`);
    }
});

test('a missing-number □ is drawn as a vector box, not "[ ]"', () => {
    const doc = mockDoc();
    drawSup(doc, latexToText('$14 - \\square = 5$', { draw: true }), 0, 100, 10);
    const drawn = doc.calls.map(c => c.t).join('');
    assert.equal(doc.rects.length, 1, 'one stroked box');
    assert.equal(doc.rects[0].style, 'S', 'box is stroked, not filled');
    assert.ok(!drawn.includes('[') && !drawn.includes(']'), `bracket placeholder reached the page: ${drawn}`);
    assert.equal(drawn, '14 -  = 5', 'the surrounding text is drawn around the box');
});

test('latexToText default (measurement) output keeps the ASCII spelling', () => {
    assert.equal(latexToText('$\\pi \\approx 3.14$'), 'π ≈ 3.14');   // no fallback active: unchanged
    assert.equal(latexToText('$14 - \\square = 5$'), '14 - □ = 5');
});

test('drawSup draws √ as a real vector radical, not the ASCII word "sqrt"', () => {
    // Regression: √ used to be spelled out as the literal word "sqrt" (a
    // readability compromise for a missing glyph). It's now drawn as an actual
    // radical mark — 2 line strokes — positioned between the surrounding text.
    const doc = mockDoc();
    const text = latexToText('$2\\sqrt{3}$');   // "2√3" (a single-term radicand is not bracketed)
    const endX = drawSup(doc, text, 0, 100, 10);

    const drawn = doc.calls.map(c => c.t).join('');
    assert.equal(drawn, '23', `expected the radical itself to be drawn as vector lines, not text: got "${drawn}"`);
    assert.ok(!/sqrt/i.test(drawn), `√ was spelled out as ASCII text instead of drawn as a symbol: "${drawn}"`);
    assert.equal(doc.lines.length, 2, `expected 2 line strokes for the radical mark, got ${doc.lines.length}`);

    // The radical's strokes must sit between the "2" and the "3" — not
    // overlapping either, and not off at the wrong end of the string.
    const twoCall  = doc.calls.find(c => c.t === '2');
    const threeCall = doc.calls.find(c => c.t === '3');
    assert.ok(twoCall && threeCall, 'both surrounding text runs were drawn');
    const radicalX = doc.lines[0].x1;
    assert.ok(radicalX >= twoCall.x, 'radical starts at or after the "2"');
    assert.ok(threeCall.x >= radicalX, 'radical is drawn before the "3"');
    assert.equal(endX, threeCall.x + doc.getTextWidth('3'), 'final advance accounts for the radical width');
});

test('no generated field leaves an out-of-subset glyph on the page after drawSup', () => {
    // The decisive guard: across every topic/difficulty/seed, whatever drawSup
    // actually paints must contain only glyphs the embedded font can render
    // (ASCII, Latin-1, or the raised ASCII it emits for superscripts).
    const TOPICS = [
        'Integers', 'Decimals', 'Rounding', 'Fractions', 'Percentages', 'Algebra',
        'Geometry', 'Statistics', 'Financial Maths', 'Probability', 'Ratios & Rates',
        'Trigonometry', 'Non-linear Relationships', 'Indices', 'Algebraic Indices',
    ];
    const offenders = new Set();
    for (const topic of TOPICS) {
        for (const diff of ['Easy', 'Medium', 'Hard']) {
            for (let seed = 1; seed <= 25; seed++) {
                let qs;
                try {
                    qs = generateMathsQuestions({
                        subTopic: topic, difficulty: diff, count: 8, seed,
                        stage: 'Stage 5', includePath: true,
                    });
                } catch { continue; }
                for (const q of qs) {
                    for (const field of ['clue', 'answerDisplay', 'worked', 'unit']) {
                        if (!q[field]) continue;
                        const doc = mockDoc();
                        drawSup(doc, latexToText(String(q[field]), { draw: true }), 0, 100, 10);
                        // Body-font text must be Latin-1 or ASCII; symbols must be
                        // drawn with the Symbol font (their codes are Symbol-encoded).
                        const body = doc.calls.filter(c => c.font !== 'symbol').map(c => c.t).join('');
                        const symbolCodes = doc.calls.filter(c => c.font === 'symbol').map(c => c.t).join('');
                        if (NOT_IN_LATIN_SUBSET.test(body) || NOT_IN_LATIN_SUBSET.test(symbolCodes)) {
                            offenders.add(`${topic}/${field}: ${body.slice(0, 60)}`);
                        }
                    }
                }
            }
        }
    }
    assert.equal(offenders.size, 0,
        `glyphs that the PDF font subset cannot render reached the page:\n  ${[...offenders].slice(0, 8).join('\n  ')}`);
});

test('drawSup leaves plain (exponent-free) text untouched', () => {
    const doc = mockDoc();
    const endX = drawSup(doc, '125x', 0, 100, 10);
    assert.equal(doc.calls.length, 1);
    assert.deepEqual({ t: doc.calls[0].t, y: doc.calls[0].y }, { t: '125x', y: 100 });
    assert.equal(endX, doc.getTextWidth('125x'));
});
