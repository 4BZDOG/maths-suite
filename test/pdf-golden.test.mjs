// =============================================================
// test/pdf-golden.test.mjs — golden page counts for the PDF layout engine.
//
// Runs the real export pipeline (pdf/pdfExport.js: drawExportSet ->
// drawPageHead -> drawQuestionPage / drawKeyPage / formula sheet / duplex
// padding) DOM-free under Node jsPDF, on a frozen question fixture, and
// asserts the total page count plus how many numbered questions land on each
// PDF page. The goldens were recorded from the behaviour *before*
// drawQuestionPage() was decomposed into helpers; any layout change that moves a
// question to another page (or adds/drops a page) fails here.
//
// Re-recorded when the page margin went from 15 mm to 10 mm (PDF_MARGIN),
// which fits extra questions on some pages. Re-recorded again when a question
// too tall for the room left on a page let the next shorter question move up
// (_pullFittingQuestion): the same page totals, with gaps filled.
//
// The harness prints each sheet with its settings' title and subtitle, as exportPDF does. The
// subtitle takes height on the first page: "core outcomes header" fits 5 questions there, not 7
// (it had been recorded with an empty subtitle, which the app never prints).
//
// Diagrams grow and shrink with the text size (printScale in renderers/diagramPrims.js), so the
// large font fits one question fewer on a page with a tall diagram and the small font one more.
//
// The formula-sheet scenarios generate their questions, so new questions can move their counts:
// the fraction and percentage pictures took them from 9, 8 and 6 a page to 8, 7 and 6.
//
// Seven scenarios gained a question on some pages, and none lost one, when a later question that
// fits began to fill the foot of the left column (test/pdf-column-fill.test.mjs).
//
// If you change layout on purpose: run `node --test test/pdf-golden.test.mjs`,
// inspect the diff, and update GOLDEN below. If you change the fixture, rerun
// `node tools/make-pdf-fixtures.mjs` first.
// `q[i]` is the count of numbered question labels on PDF page i + 1 (0 for
// the answer key, formula sheet and blank duplex pages).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';
import { SCENARIOS } from './_pdfScenarios.mjs';

const GOLDEN = {
    "core a4 2col default": { total: 4, q: [9, 8, 8, 0] },
    "core a4 1col": { total: 4, q: [4, 4, 4, 0] },
    "core letter 2col": { total: 4, q: [7, 8, 6, 0] },
    "core letter 1col": { total: 4, q: [3, 4, 3, 0] },
    "core 2 pages per band": { total: 7, q: [9, 10, 8, 8, 8, 8, 0] },
    "core 2 pages per band 1col": { total: 7, q: [4, 5, 4, 4, 4, 4, 0] },
    "core second seed group": { total: 8, q: [9, 8, 8, 0, 10, 8, 8, 0] },
    "core large font 1.3": { total: 4, q: [6, 6, 6, 0] },
    "core small font 0.8": { total: 7, q: [11, 12, 10, 10, 8, 8, 0] },
    "core no key": { total: 3, q: [9, 8, 8] },
    "core easy+key only": { total: 2, q: [9, 0] },
    // The key is first in Page Order, so it prints first: drawn after the question pages (it lists
    // their answers) and then moved to the front (_orderSetPages). The question pages follow it.
    "core key first order": { total: 4, q: [0, 6, 8, 9] },
    "core formula sheet": { total: 5, q: [0, 7, 7, 6, 0] },
    "core topic pills + chips": { total: 4, q: [7, 8, 6, 0] },
    "core outcomes header": { total: 7, q: [7, 8, 6, 7, 6, 6, 0] },
    "geom diagrams 2col": { total: 4, q: [7, 6, 5, 0] },
    "geom diagrams 1col": { total: 4, q: [4, 3, 2, 0] },
    "geom diagrams hidden": { total: 4, q: [9, 8, 6, 0] },
    "geom 2 pages letter": { total: 7, q: [6, 6, 5, 4, 5, 4, 0] },
    "geom formula sheet + key": { total: 8, q: [0, 5, 4, 5, 4, 4, 5, 0] },
    "stats dense 2col": { total: 4, q: [8, 5, 5, 0] },
    "stats 2 pages 1col": { total: 7, q: [5, 4, 3, 4, 2, 3, 0] },
    "stage5 2col": { total: 4, q: [6, 6, 6, 1] },
    "stage5 2 pages font 1.15": { total: 7, q: [5, 4, 6, 5, 5, 5, 0] },
    "blank page lines (full)": { total: 5, q: [9, 8, 8, 0, 0] },
    "blank page grid (two columns)": { total: 5, q: [9, 8, 8, 0, 0] },
    "blank page first, no key": { total: 1, q: [0] },
    "duplex off 3 copies (5 pages)": { total: 12, q: [9, 8, 8, 0, 10, 8, 8, 0, 9, 8, 8, 0] },
    "duplex odd, even set (4 pages)": { total: 12, q: [9, 8, 8, 0, 10, 8, 8, 0, 9, 8, 8, 0] },
    "duplex odd, odd set (3 pages)": { total: 11, q: [9, 8, 0, 0, 10, 8, 0, 0, 9, 8, 0] },
    "duplex always 3 copies": { total: 14, q: [9, 8, 8, 0, 0, 10, 8, 8, 0, 0, 9, 8, 8, 0] },
    "duplex always single copy": { total: 4, q: [9, 8, 8, 0] },
    "duplex odd with formula sheet": { total: 11, q: [0, 7, 7, 6, 0, 0, 0, 7, 7, 6, 0] },
    "duplex always 2pp letter geom": { total: 15, q: [6, 6, 5, 4, 5, 4, 0, 0, 6, 6, 5, 4, 5, 4, 0] },
};

for (const [name, sc] of Object.entries(SCENARIOS)) {
    test(`pdf golden: ${name}`, () => {
        const want = GOLDEN[name];
        assert.ok(want, `no golden recorded for "${name}"`);
        const r = runExport(sc);
        assert.equal(r.total, want.total, `page count (per-page questions: ${JSON.stringify(r.pages.map(p => p.q))})`);
        assert.deepEqual(r.pages.map(p => p.q), want.q);
    });
}

test('pdf golden: every scenario has a golden and vice versa', () => {
    assert.deepEqual(Object.keys(GOLDEN).sort(), Object.keys(SCENARIOS).sort());
});

test('pdf golden: question numbering is continuous across bands and pages', () => {
    const r = runExport({ fixture: 'core', questionsPerSet: 2 });
    // Last page is the answer key; everything before it is band pages. A clue that is
    // itself a bare number ("18.") can look like a label, so match 1, 2, 3... as a subsequence.
    let want = 1;
    r.pages.slice(0, -1).forEach(p => p.text.forEach(t => { if (t === `${want}.`) want++; }));
    assert.equal(want - 1, 51, "labels 1..51 appear in order across the six band pages");
});

test('pdf golden: duplex padding never follows the final set', () => {
    const r = runExport({ fixture: 'core', count: 2, blankPageMode: 'always' });
    assert.equal(r.total, 9);                       // 4 + blank + 4
    assert.equal(r.pages[4].text.some(t => /intentionally left blank/.test(t)), true);
    assert.equal(r.pages[8].text.some(t => /intentionally left blank/.test(t)), false);
});

test('pdf golden: papers differ (letter packs fewer questions than A4 at the same scale)', () => {
    const a4 = runExport({ fixture: 'core' }), lt = runExport({ fixture: 'core', paperSize: 'letter' });
    assert.ok(a4.pages[0].q >= lt.pages[0].q);
});

test('pdf golden: "leave blank pages fully empty" drops the footer line but keeps the page', () => {
    const base = { fixture: 'core', count: 2, blankPageMode: 'always' };
    const withText = runExport(base);
    const empty = runExport({ ...base, settings: { blankPageEmpty: true } });
    assert.equal(empty.total, withText.total, 'page count must not change');
    assert.equal(withText.pages[4].text.some(t => /intentionally left blank/.test(t)), true);
    assert.deepEqual(empty.pages[4].text, [], 'blank page has no text at all');
});
