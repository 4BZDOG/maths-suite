// =============================================================
// test/watermark.test.mjs — the watermark picture: its size on the page and in the PDF.
// (tools/ui-check.mjs checks the upload itself, which needs a browser.)
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { watermarkSizeMM, watermarkPixels, WATERMARK_BOX_MM } from '../core/watermark.js';
import { buildCtx } from '../pdf/pdfHelpers.js';

test('a picture fills the box without changing shape', () => {
    assert.deepEqual(watermarkSizeMM(120, 60), { w: 150, h: 75 });
    assert.deepEqual(watermarkSizeMM(900, 1200), { w: 150, h: 200 });
    assert.deepEqual(watermarkSizeMM(100, 400), { w: 50, h: 200 });
});

test('a photo is made smaller, a small picture is left alone, a vector picture is drawn large', () => {
    assert.deepEqual(watermarkPixels(4000, 3000, 1400), { w: 1400, h: 1050 });
    assert.deepEqual(watermarkPixels(120, 60, 1400), { w: 120, h: 60 });
    assert.deepEqual(watermarkPixels(225, 150, 1400, true), { w: 1400, h: 933 });
});

test('the PDF centres the picture on the paper and stores it once', () => {
    const calls = [], doc = { setGState() {}, GState: function GState() {}, addImage: (...a) => calls.push(a) };
    const wm = { src: 'data:image/jpeg;base64,AAAA', format: 'JPEG', width: 300, height: 200 };
    const ctx = buildCtx(doc, 'helvetica', wm, 1, { PAGE_WIDTH: 210, PAGE_HEIGHT: 297, MARGIN: 10 }, { wmOpacity: 0.2 });
    ctx.drawWatermark();
    ctx.drawWatermark();
    const [src, format, x, y, w, h, alias] = calls[0];
    assert.deepEqual([src, format, x, y, w, h], [wm.src, 'JPEG', 30, 98.5, 150, 100]);
    assert.ok(alias && calls[1][6] === alias, 'one stored picture for every page');
});

test('the preview uses the same box as the PDF', () => {
    const css = readFileSync(new URL('../puzzle-suite.css', import.meta.url), 'utf8').match(/\.watermark-img \{[^}]*\}/)[0];
    assert.match(css, new RegExp(`\\bwidth: ${WATERMARK_BOX_MM.w}mm;`));
    assert.match(css, new RegExp(`\\bheight: ${WATERMARK_BOX_MM.h}mm;`));
    assert.match(css, /object-fit: contain;/);
    // and the question boxes let it show through, as the PDF does
    for (const [, rule] of readFileSync(new URL('../puzzle-suite.css', import.meta.url), 'utf8').matchAll(/\.problem-item \{([^}]*)\}/g)) assert.doesNotMatch(rule, /background: (?!transparent)/);
});
