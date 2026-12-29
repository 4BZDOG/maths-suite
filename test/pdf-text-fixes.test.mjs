// =============================================================
// test/pdf-text-fixes.test.mjs — PDF text rendering regressions.
//
// 1. An escaped dollar inside maths ("$\$2 : 200$") must print "$2"; the
//    auto-bold verb detector must not bold a prefix that ends inside maths.
// 2. A flattened fraction keeps grouping: (3 + √3)/3, (x - 2)/(x + 5).
// 3. A fraction used as an exponent prints as a raised "1/2" (no bar).
// 4. Surd radicands are bracketed only when they have more than one term.
// 5. π θ ≈ ∝ are drawn with the Symbol font, and a missing number □ as a box.
// 6. A log base is a lowered subscript (log₅125 in the PDF, not log5(125)).
// 7. Diagram hints use × for multiplication and real π / θ, and every diagram
//    text item is drawable (body text stays within Latin-1).
// 8. A width is the width of the text as drawn, without kerning, so the word
//    after "P," or "T." keeps its space.
// 11. A fraction that ends in a degree sign keeps its bar.
// 10. A * in a spreadsheet formula (=B1*B2*B3) is multiplication, not italics.
// 9. "×" has its real Helvetica width, so the words after maths keep their space.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { latexToText, drawSup, drawSupAligned, measureSup } from '../pdf/pdfHelpers.js';
import { jsPDF } from 'jspdf';
import { _drawClueInline, createExportDoc } from '../pdf/pdfExport.js';
import { detectVerb } from '../renderers/htmlUtils.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { SAMPLES } from '../tools/diagram-samples.mjs';
// The fontsource latin subset: Latin-1, general punctuation (en dash, quotes, ellipsis) and the minus sign.
const NOT_IN_LATIN_SUBSET = /[^\x00-\xFF\u2000-\u206F\u2212]/;

// jsPDF stand-in: records every text() call with its font family and size, and
// every stroked rect() and line().
function mockDoc() {
    const calls = [], lines = [], rects = [];
    let size = 10;
    let font = { fontName: 'helvetica', fontStyle: 'normal' };
    return {
        calls, lines, rects,
        setFontSize(s) { size = s; },
        setFont(name, style) { font = { fontName: name, fontStyle: style }; },
        getFont() { return font; },
        getTextWidth(t) { return String(t).length * size * 0.5; },
        text(t, x, y) { calls.push({ t: String(t), x, y, size, font: font.fontName }); },
        getTextColor() { return '#0f172a'; },
        setTextColor() {},
        setDrawColor() {},
        setLineWidth() {},
        setLineDashPattern() {},
        line(x1, y1, x2, y2) { lines.push({ x1, y1, x2, y2 }); },
        rect(x, y, w, h, style) { rects.push({ x, y, w, h, style }); },
    };
}

const body = doc => doc.calls.filter(c => c.font !== 'symbol').map(c => c.t).join('');

test('an escaped dollar inside maths prints as a literal "$2" (not dropped)', () => {
    const clue = 'Write the ratio $\\$2 : 200\\text{ c}$ in **simplest form**.';
    const doc = mockDoc();
    _drawClueInline(doc, clue, 10, 20, 150, 10, 'helvetica', [15, 23, 42], 6);
    const drawn = doc.calls.map(c => c.t).join(' ');
    assert.ok(drawn.includes('$2'), `"$2" missing from the drawn text: ${JSON.stringify(drawn)}`);
    assert.ok(!drawn.includes('\x03') && !drawn.includes('\x04'), 'atom sentinels leaked onto the page');
    assert.ok(drawn.includes('simplest'), 'the rest of the clue is still drawn');
});

test('detectVerb does not treat a prefix ending inside escaped-dollar maths as a verb phrase', () => {
    // "Write the ratio $\$2 :" holds one real "$" and one escaped "\$": the
    // escaped one is a literal dollar, so the colon is inside maths and the
    // verb is just the leading imperative.
    assert.equal(detectVerb('Write the ratio $\\$2 : 200\\text{ c}$ in'), 'Write');
    // A colon after a closed maths span is still a verb phrase.
    assert.equal(detectVerb('Find $x$: the value'), 'Find $x$: ');
});

test('a flattened fraction keeps compound numerators and denominators bracketed', () => {
    assert.equal(latexToText('$\\frac{3 + \\sqrt{3}}{3}$'), '(3 + √3)/3');
    assert.equal(latexToText('$\\frac{x - 2}{x + 5}$'), '(x - 2)/(x + 5)');
    assert.equal(latexToText('$\\frac{x^{2} - 4}{x^{2} + 7x + 10}$'), '(x² - 4)/(x² + 7x + 10)');
    assert.equal(latexToText('$\\frac{8y^{8}}{4y^{4}}$'), '(8y⁸)/(4y⁴)');
    // Single atoms (numbers, letters, a letter with a power) stay bare.
    assert.equal(latexToText('$\\frac{x^{2}}{3}$'), 'x²/3');
    assert.equal(latexToText('$\\frac{-\\sqrt{2}}{2}$'), '-√2/2');
});

test('a fraction in an exponent is a raised 1/2, never a literal caret or a stacked fraction', () => {
    const text = latexToText('Find $49^{\\frac{1}{2}}$', { draw: true });
    assert.equal(text, 'Find 49^(1/2)');
    const doc = mockDoc();
    _drawClueInline(doc, 'Calculate:\n$49^{\\frac{1}{2}}$', 10, 20, 150, 10, 'helvetica', [15, 23, 42], 6);
    assert.equal(doc.lines.length, 0, 'no stacked-fraction bar for an exponent fraction');
    const drawn = doc.calls.map(c => c.t).join('');
    assert.ok(!drawn.includes('^'), `literal caret on the page: ${drawn}`);
    const frac = doc.calls.find(c => c.t === '1/2');
    const base = doc.calls.find(c => c.t === '49');
    assert.ok(frac && base, `expected "49" and a "1/2" run, got ${drawn}`);
    assert.ok(frac.size < base.size && frac.y < base.y, 'the "1/2" is smaller and raised');
});

test('surd radicands are bracketed only when they have more than one term', () => {
    assert.equal(latexToText('$\\sqrt{8}$'), '√8');
    assert.equal(latexToText('$2\\sqrt{2}$'), '2√2');
    assert.equal(latexToText('$-\\frac{\\sqrt{2}}{2}$'), '-√2/2');
    assert.equal(latexToText('$\\sqrt{x + 1}$'), '√(x + 1)');
});

test('π, θ, ≈, ∝ use the Symbol font and the missing number □ is a vector box', () => {
    const doc = mockDoc();
    drawSup(doc, latexToText('$\\pi r^2 \\approx 3.14$ and $\\theta$ with $y \\propto x$', { draw: true }), 0, 100, 10);
    const symbols = doc.calls.filter(c => c.font === 'symbol').map(c => c.t);
    assert.deepEqual(symbols, ['p', '\xBB', 'q', '\xB5'], 'π, ≈, θ, ∝ drawn with Symbol-encoded codes');
    assert.ok(!/pi|theta|prop/.test(body(doc)), `ASCII spelling leaked: ${body(doc)}`);

    const boxDoc = mockDoc();
    drawSup(boxDoc, latexToText('$\\frac{4}{9} = \\frac{\\square}{45}$', { draw: true }), 0, 100, 10);
    assert.equal(boxDoc.rects.length, 1, 'the missing number is drawn as one box');
    assert.equal(boxDoc.rects[0].style, 'S');
    assert.ok(!/[\[\]]/.test(boxDoc.calls.map(c => c.t).join('')), 'no bracket placeholder on the page');
});

test('a log base is drawn as a lowered subscript', () => {
    assert.equal(latexToText('$\\log_5(125)$'), 'log5(125)', 'measurement text keeps the inline form');
    const doc = mockDoc();
    drawSup(doc, latexToText('$\\log_5(125)$', { draw: true }), 0, 100, 10);
    const base = doc.calls.find(c => c.t === '5');
    const log = doc.calls.find(c => c.t === 'log');
    assert.ok(base && log, `expected "log" and a base "5", got ${JSON.stringify(doc.calls.map(c => c.t))}`);
    assert.ok(base.y > log.y, 'the base sits below the baseline');
    assert.ok(base.size < log.size, 'the base is smaller');
});

test('drawSupAligned right-aligns using the true width of symbol runs', () => {
    const doc = mockDoc();
    const w = measureSup(doc, 'π = 3', 10);
    const end = drawSupAligned(doc, 'π = 3', 100, 50, 10, 'right');
    assert.ok(Math.abs(end - 100) < 1e-6, `right edge should land on x=100, got ${end}`);
    assert.ok(w > 0);
});

test('every diagram hint reads with × for multiplication and real π / θ', () => {
    for (const [name, d] of SAMPLES) {
        const prims = buildPrims(d);
        if (!prims) continue;
        for (const it of prims.items) {
            if (it.t !== 'text') continue;
            const hint = it.p != null ? it.p : it.s;
            assert.ok(!/ x /.test(hint), `${name}: " x " used for multiplication in "${hint}"`);
            assert.ok(!/\bpi\b|\btheta\b/.test(hint), `${name}: ASCII spelling in "${hint}"`);
        }
    }
});

test('every diagram text item draws with the Symbol font or Latin-1 body text', () => {
    for (const [name, d] of SAMPLES) {
        const prims = buildPrims(d);
        if (!prims) continue;
        for (const it of prims.items) {
            if (it.t !== 'text') continue;
            const doc = mockDoc();
            drawSupAligned(doc, it.p != null ? it.p : it.s, 0, 100, 8, 'center');
            const bad = body(doc).match(NOT_IN_LATIN_SUBSET);
            assert.ok(!bad, `${name}: "${it.p ?? it.s}" leaves U+${bad && bad[0].codePointAt(0).toString(16)} for the body font`);
        }
    }
});

test('\\tfrac is drawn as a fraction, not run-together digits', () => {
    // Triangle-area, cone and sphere working lines write "\tfrac{1}{2}".
    assert.equal(latexToText('$V = \\tfrac{1}{2} \\times 8 \\times 5 \\times 12$'), 'V = 1/2 × 8 × 5 × 12');
    assert.equal(latexToText('$\\tfrac{4}{3}\\pi r^3$', { draw: true }).startsWith('(4/3)π'), true);
});

test('θ is a single term, so tan(θ/2) keeps its grouping', () => {
    assert.equal(latexToText('$\\tan\\left(\\frac{\\theta}{2}\\right) = \\frac{15}{20}$'), 'tan(θ/2) = 15/20');
});

test('a flattened fraction that multiplies a letter, bracket or π keeps its brackets', () => {
    // Worksheet review: "y = -1/2x - 4" reads as -1 over 2x.
    assert.equal(latexToText('$y = -\\frac{1}{2}x - 4$'), 'y = -(1/2)x - 4');
    assert.equal(latexToText('$A = \\frac{1}{2}bh$'), 'A = (1/2)bh');
    assert.equal(latexToText('$\\frac{x+1}{2}(x-3)$'), '((x+1)/2)(x-3)');
    assert.equal(latexToText('$V = \\frac{1}{3}\\pi r^2 h$'), 'V = (1/3)π r² h');
    // Nothing follows straight on, so no brackets are needed.
    assert.equal(latexToText('$\\frac{3}{4} \\times 8$'), '3/4 × 8');
    assert.equal(latexToText('$\\frac{x}{2} + 1$'), 'x/2 + 1');
    assert.equal(latexToText('$\\frac{2}{3}$ of the class'), '2/3 of the class');
});

test('text is measured as it is drawn, without kerning, so "P, the" keeps its space', () => {
    for (const style of ['normal', 'bold']) {
        const doc = createExportDoc(jsPDF, { paperSize: 'a4' });
        doc.setFont('helvetica', style);
        doc.setFontSize(10);
        const drawn = (s) => [...s].reduce((w, c) => w + doc.getTextWidth(c), 0);
        for (const s of ['P, the', 'Time T. Write', 'AV', 'y, w', '11 cm']) {
            assert.ok(Math.abs(doc.getTextWidth(s) - drawn(s)) < 1e-9, `${style} "${s}": ${doc.getTextWidth(s)} mm measured, ${drawn(s)} mm drawn`);
        }
    }
    // Other documents keep jsPDF's own tables.
    const plain = new jsPDF({ unit: 'mm' });
    assert.ok(plain.getTextWidth('P,') < plain.getTextWidth('P') + plain.getTextWidth(','));
});

test('"×" and the other signs jsPDF has no Helvetica width for are measured at their real width', () => {
    const PT_1000 = 1000 * 72 / 25.4;   // at this size a width in mm is in AFM units
    for (const style of ['normal', 'bold', 'italic', 'bolditalic']) {
        const doc = createExportDoc(jsPDF, { paperSize: 'a4' });
        doc.setFont('helvetica', style);
        doc.setFontSize(PT_1000);
        for (const [char, afm] of [['×', 584], ['\u00a0', 278], ['²', 333], ['½', 834]]) {
            assert.ok(Math.abs(doc.getTextWidth(char) - afm) < 0.5, `${style} "${char}": ${doc.getTextWidth(char)}, AFM ${afm}`);
        }
    }
});

test('the words after "n × n × s" keep their space', () => {
    const doc = createExportDoc(jsPDF, { paperSize: 'a4' });
    const words = [];
    const text = doc.text.bind(doc);
    doc.text = (s, x, ...rest) => { words.push({ s, x }); return text(s, x, ...rest); };
    doc.setFont('helvetica', 'normal');
    _drawClueInline(doc, 'Write $n \\times n \\times s$ {{constraint:in index form}}.', 10, 20, 120, 10, 'helvetica', [0, 0, 0], 5);
    const maths = words.find(w => w.s === 'n × n × s');
    const after = words.find(w => w.s === 'in');
    // Helvetica AFM: n 556, × 584, s 500, space 278.
    const drawnWidth = (2 * 556 + 2 * 584 + 500 + 4 * 278) / 1000 * 10 * 25.4 / 72;
    const space = 278 / 1000 * 10 * 25.4 / 72;
    assert.ok(Math.abs(after.x - (maths.x + drawnWidth) - space) < 0.1, `gap ${after.x - maths.x - drawnWidth} mm, a space is ${space} mm`);
});

test('a spreadsheet formula keeps every *', () => {
    const formula = 'Cell B4 holds the formula =B1*(B2+1.5*B3)/100*A5.';
    assert.equal(latexToText(formula), formula);
    const doc = createExportDoc(jsPDF, { paperSize: 'a4' });
    const words = [];
    const text = doc.text.bind(doc);
    doc.text = (s, ...rest) => { words.push(s); return text(s, ...rest); };
    _drawClueInline(doc, formula, 10, 20, 160, 10, 'helvetica', [0, 0, 0], 5);
    assert.ok(words.join(' ').includes('=B1*(B2+1.5*B3)/100*A5'), words.join('|'));
    assert.equal(latexToText('an *italic* word'), 'an italic word');
});

test('a fraction that ends in degrees keeps its bar', () => {
    assert.equal(latexToText('$\\frac{x}{\\sin 40^\\circ} = \\frac{12 \\times \\sin 65^{\\circ}}{7}$'), 'x/(sin 40°) = (12 × sin 65°)/7');
});

test("a set keeps its braces, and grouping braces still go", () => {
    assert.equal(latexToText('$S = \\{HH, HT\\}$ and $x^{2}$'), 'S = {HH, HT} and x²');
});
