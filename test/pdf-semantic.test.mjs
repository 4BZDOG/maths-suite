// =============================================================
// test/pdf-semantic.test.mjs — the PDF draws {{concept}} and {{constraint}} cues as
// bold keywords (never an underline), by difficulty. A recording stand-in for jsPDF
// checks the drawing calls; positions still come from the real drawer.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { _drawClueInline } from '../pdf/pdfExport.js';

function recorder() {
    const calls = [];
    let style = 'normal';
    const doc = {
        setFont(family, s) { style = s; calls.push(['font', s]); },
        setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {},
        setLineDashPattern(a) { calls.push(['dash', a.length ? 'dotted' : 'solid']); },
        line() { calls.push(['line']); },
        getTextWidth(s) { return s.length * 1.5; },
        getCharSpace() { return 0; }, setCharSpace() {},
        text(t) { calls.push(['text', String(t), style]); }, splitTextToSize(s) { return [s]; },
        internal: { getCurrentPageInfo() { return { pageNumber: 1 }; } },
        saveGraphicsState() {}, restoreGraphicsState() {},
    };
    return { doc, calls };
}

// The concept is not a maths keyword (those are bold at every difficulty, core/keywords.js), so this
// clue tests only the cue fade; "Consider" is not a keyword either.
const CLUE = 'Consider the {{concept:ogive}} of the data, {{constraint:to 2 d.p.}}.';

function draw(difficulty) {
    const { doc, calls } = recorder();
    _drawClueInline(doc, CLUE, 10, 20, 80, 9, 'helvetica', [0, 0, 0], 4.5, difficulty);
    return calls;
}

test('Easy: the concept is a bold keyword with no underline', () => {
    const calls = draw('Easy');
    assert.ok(calls.some(c => c[0] === 'text' && /ogive/.test(c[1]) && c[2] === 'bold'), 'ogive drawn in bold');
    assert.ok(!calls.some(c => c[0] === 'line'), 'no underline');
});

test('Medium: the concept is plain, so not bold and no underline', () => {
    const calls = draw('Medium');
    assert.ok(!calls.some(c => c[0] === 'line'), 'no underline at Medium');
    assert.ok(calls.some(c => c[0] === 'text' && /ogive/.test(c[1]) && c[2] !== 'bold'), 'ogive drawn plain');
});

test('Hard: neither cue is drawn', () => {
    const calls = draw('Hard');
    assert.ok(!calls.some(c => c[0] === 'line'), 'no underline at Hard');
    assert.ok(!calls.some(c => c[0] === 'font' && c[1] === 'bold'), 'no bold at Hard');
});

test('Medium and Easy: the constraint is drawn in bold', () => {
    for (const d of ['Easy', 'Medium']) {
        assert.ok(draw(d).some(c => c[0] === 'font' && c[1] === 'bold'), `bold constraint at ${d}`);
    }
});
