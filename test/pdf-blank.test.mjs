// =============================================================
// test/pdf-blank.test.mjs — the blank working page (pdf/pdfDrawBlank.js).
//
// Records every line the drawer emits, then checks the geometry the teacher
// will see: writing lines on an 8 mm pitch, a 5 mm grid made of whole squares,
// two columns split by the question pages' 8 mm gutter with a centre rule, and
// nothing drawn past the margins.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { drawBlankWorkPage, blankColumns, LINE_PITCH_MM, GRID_PITCH_MM } from '../pdf/pdfDrawBlank.js';

const W = 210, H = 297, M = 10, START = 40;

/** A jsPDF page with line() recorded, and a ctx shaped like buildCtx()'s. */
function harness() {
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const lines = [];
    const orig = doc.line.bind(doc);
    doc.line = (x1, y1, x2, y2, ...rest) => { lines.push({ x1, y1, x2, y2 }); return orig(x1, y1, x2, y2, ...rest); };
    const ctx = { doc, PAGE_WIDTH: W, PAGE_HEIGHT: H, MARGIN: M, showExportId: false, pdfFont: 'helvetica' };
    return { doc, ctx, lines };
}
const horizontal = (ls) => ls.filter(l => Math.abs(l.y1 - l.y2) < 1e-9);
const vertical   = (ls) => ls.filter(l => Math.abs(l.x1 - l.x2) < 1e-9);
const uniq = (xs) => [...new Set(xs.map(v => +v.toFixed(3)))].sort((a, b) => a - b);

test('blank working page: pitches are the documented constants', () => {
    assert.equal(LINE_PITCH_MM, 8);
    assert.equal(GRID_PITCH_MM, 5);
});

test('blank working page: writing lines sit on an 8 mm pitch, full width, inside the margins', () => {
    const { ctx, lines } = harness();
    drawBlankWorkPage(ctx, START, { pattern: 'lines', layout: 'full' });
    const h = horizontal(lines);
    assert.ok(h.length > 20, `expected many writing lines, got ${h.length}`);
    const ys = uniq(h.map(l => l.y1));
    for (let i = 1; i < ys.length; i++) assert.ok(Math.abs(ys[i] - ys[i - 1] - LINE_PITCH_MM) < 1e-6, `pitch ${ys[i] - ys[i - 1]}`);
    assert.ok(Math.abs(ys[0] - (START + LINE_PITCH_MM)) < 1e-6, 'first rule one pitch below the head');
    assert.ok(ys.at(-1) <= H - M + 1e-6, 'last rule stays above the bottom margin');
    for (const l of h) {
        assert.equal(l.x1, M);
        assert.equal(l.x2, W - M);
    }
    assert.equal(vertical(lines).length, 0, 'lines pattern draws no vertical rules');
});

test('blank working page: the grid is whole 5 mm squares that end on a complete row and column', () => {
    const { ctx, lines } = harness();
    drawBlankWorkPage(ctx, START, { pattern: 'grid', layout: 'full' });
    const h = horizontal(lines), v = vertical(lines);
    const hy = uniq(h.map(l => l.y1)), vx = uniq(v.map(l => l.x1));
    for (let i = 1; i < hy.length; i++) assert.ok(Math.abs(hy[i] - hy[i - 1] - GRID_PITCH_MM) < 1e-6);
    for (let i = 1; i < vx.length; i++) assert.ok(Math.abs(vx[i] - vx[i - 1] - GRID_PITCH_MM) < 1e-6);
    assert.equal(hy[0], START, 'grid starts at the head');
    assert.equal(vx[0], M, 'grid starts at the left margin');
    // Every horizontal rule stops on a whole square, and every vertical rule stops at the last full row.
    const yEnd = Math.max(...v.map(l => l.y2));
    assert.ok(yEnd <= H - M + 1e-6, 'grid stays inside the bottom margin');
    assert.ok(Math.abs((yEnd - START) / GRID_PITCH_MM - Math.round((yEnd - START) / GRID_PITCH_MM)) < 1e-6, 'grid ends on a whole row');
});

test('blank working page: two columns split at the question pages gutter, with a centre rule', () => {
    const [[a0, a1], [b0, b1]] = blankColumns('two', M, W - M);
    assert.equal(a0, M);
    assert.equal(b1, W - M);
    assert.equal(b0 - a1, 8, 'the same 8 mm gutter as the question columns');
    assert.equal(a1 - a0, b1 - b0, 'columns are equal width');

    const { ctx, lines } = harness();
    drawBlankWorkPage(ctx, START, { pattern: 'lines', layout: 'two' });
    const h = horizontal(lines);
    assert.ok(h.every(l => (l.x1 === a0 && l.x2 === a1) || (l.x1 === b0 && l.x2 === b1)), 'every rule sits inside one column');
    assert.ok(h.some(l => l.x1 === a0) && h.some(l => l.x1 === b0), 'both columns are ruled');
    const divider = vertical(lines);
    assert.equal(divider.length, 1, 'one centre rule');
    assert.ok(Math.abs(divider[0].x1 - (a1 + 4)) < 1e-9, 'the rule runs down the middle of the gutter');
});

test('blank working page: an unknown layout falls back to a single full-width area', () => {
    assert.deepEqual(blankColumns('nonsense', M, W - M), [[M, W - M]]);
});
