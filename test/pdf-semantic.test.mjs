// =============================================================
// test/pdf-semantic.test.mjs — the PDF draws {{concept}} cues as a dotted underline,
// and {{constraint}} cues in bold, by difficulty. A recording stand-in for jsPDF
// checks the drawing calls; positions still come from the real drawer.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { _drawClueInline } from '../pdf/pdfExport.js';

function recorder() {
    const calls = [];
    const doc = {
        setFont(family, style) { calls.push(['font', style]); },
        setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {},
        setLineDashPattern(a) { calls.push(['dash', a.length ? 'dotted' : 'solid']); },
        line() { calls.push(['line']); },
        getTextWidth(s) { return s.length * 1.5; },
        getCharSpace() { return 0; }, setCharSpace() {},
        text() {}, splitTextToSize(s) { return [s]; },
        internal: { getCurrentPageInfo() { return { pageNumber: 1 }; } },
        saveGraphicsState() {}, restoreGraphicsState() {},
    };
    return { doc, calls };
}

const CLUE = 'Find the {{concept:mean}} of the data, {{constraint:to 2 d.p.}}.';

function draw(difficulty) {
    const { doc, calls } = recorder();
    _drawClueInline(doc, CLUE, 10, 20, 80, 9, 'helvetica', [0, 0, 0], 4.5, difficulty);
    return calls;
}

test('Easy: the concept is underlined with a dotted line', () => {
    const calls = draw('Easy');
    assert.ok(calls.some(c => c[0] === 'dash' && c[1] === 'dotted'), 'dotted underline drawn');
    assert.ok(calls.some(c => c[0] === 'line'), 'a line is drawn');
});

test('Medium: the concept is plain, so no underline', () => {
    const calls = draw('Medium');
    assert.ok(!calls.some(c => c[0] === 'line'), 'no underline at Medium');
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
