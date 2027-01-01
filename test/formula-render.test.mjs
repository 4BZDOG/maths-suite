// =============================================================
// test/formula-render.test.mjs — every formula card prints in full.
//
// The PDF's embedded font subset (fontsource "latin") has no glyphs for Unicode
// subscripts (y₂, x₁) or for the modifier-letter exponents (aᵐ). A character the
// subset lacks is sent to doc.text() and prints as nothing, so the Gradient card
// read "m = (y - y) ÷ (x - x)" and the Index Laws card lost its m. drawSup() must
// draw each one as a raised or lowered ASCII run.
//
// This draws each card's name, formula lines and hint through drawSup(), the same
// path drawFormulaSheet() takes, into a recording jsPDF stand-in, and checks:
//   1. no character reaches doc.text() outside the latin subset (symbol-font runs
//      are exempt: drawSup() sends those through the built-in Symbol font);
//   2. the letters and digits printed are the ones the card is written with.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawSup, latexToText } from '../pdf/pdfHelpers.js';
import { FORMULA_CARDS } from '../core/formulaSheet.js';

// Code points the fontsource latin subset draws: Basic and Latin-1, general punctuation, minus sign.
const inLatinSubset = cp => cp <= 0xFF || (cp >= 0x2000 && cp <= 0x206F) || cp === 0x2212 || cp === 0x2215;

// Recording stand-in for the jsPDF calls drawSup() makes. Remembers the font of each text() call.
function recordingDoc() {
    const texts = [];
    let font = { fontName: 'helvetica', fontStyle: 'normal' };
    let size = 10;
    return {
        texts,
        setFont(name, style) { font = { fontName: name, fontStyle: style }; },
        getFont() { return font; },
        setFontSize(s) { size = s; },
        getTextWidth(t) { return String(t).length * size * 0.5; },
        text(t) { texts.push({ t: String(t), font: font.fontName }); },
        setDrawColor() {}, setLineWidth() {}, line() {}, lines() {}, rect() {},
    };
}

// The lines a card prints, as the sheet prints them (name, formulas, hint).
const linesOf = card => [card.name, ...card.formulas, card.hint].filter(Boolean);

// Letters and digits only, after compatibility folding: ²→2, ᵐ→m, y₂→y2.
// ½ is dropped first, since compatibility folding would split it into "1⁄2".
const keyChars = s => (String(s).replace(/½/g, '').normalize('NFKC').match(/[A-Za-z0-9]/g) || []).join('');

function draw(line) {
    const doc = recordingDoc();
    drawSup(doc, latexToText(line, { draw: true }), 0, 0, 7);
    return doc.texts;
}

// The regular-font text with any glyph the subset lacks removed, as the embedded font
// drops it. Symbol-font runs (π, ≥, θ) are left out: they are drawn from the built-in
// Symbol font and their codes ('p', '\xB3') are not the letters printed.
function printedOf(line) {
    return draw(line)
        .filter(({ font }) => font !== 'symbol')
        .map(({ t }) => [...t].filter(ch => inLatinSubset(ch.codePointAt(0))).join(''))
        .join('');
}

test('every formula card: no glyph reaches the regular font that the subset cannot draw', () => {
    const bad = [];
    for (const [id, card] of Object.entries(FORMULA_CARDS)) {
        for (const line of linesOf(card)) {
            for (const { t, font } of draw(line)) {
                if (font === 'symbol') continue;
                for (const ch of t) {
                    const cp = ch.codePointAt(0);
                    if (!inLatinSubset(cp)) bad.push(`${id}: U+${cp.toString(16).toUpperCase().padStart(4, '0')} "${ch}" in "${line}"`);
                }
            }
        }
    }
    assert.deepEqual(bad, [], 'characters the embedded font cannot draw');
});

test('every formula card prints the letters and digits it is written with', () => {
    const mismatches = [];
    for (const [id, card] of Object.entries(FORMULA_CARDS)) {
        for (const line of linesOf(card)) {
            const printed = printedOf(line);
            if (keyChars(printed) !== keyChars(line)) mismatches.push(`${id}: "${line}" printed as "${printed}"`);
        }
    }
    assert.deepEqual(mismatches, [], 'printed text drops or changes characters');
});

test('the index-law and gradient characters that were lost are drawn', () => {
    // The two cards that printed wrongly in the Stage 4 and Stage 5 sets.
    const index = printedOf(FORMULA_CARDS['index-laws'].formulas[0]);
    assert.ok(index.includes('m') && index.includes('n'), `index law lost its exponents: "${index}"`);
    const grad = printedOf(FORMULA_CARDS['linear-gradient'].formulas[0]);
    assert.equal(keyChars(grad), 'my2y1x2x1', `gradient subscripts: "${grad}"`);
});
