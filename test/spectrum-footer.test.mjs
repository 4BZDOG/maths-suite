// =============================================================
// test/spectrum-footer.test.mjs — the spectrum footer on a question page: the grade
// descriptor (Elementary … Extensive) is bold, and the Hard stop (Extensive) sits in
// the middle of the last column of the question grid (pdf/pdfSpectrum.js, and the
// preview's markup in renderers/spectrum.js).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { spectrumLayout, SPECTRUM_BANDS } from '../core/spectrum.js';
import { renderSpectrumHtml } from '../renderers/spectrum.js';
import { runExport } from './_pdfHarness.mjs';

test('the Hard stop is centred in the last column of two (about 76% across) and the middle of one', () => {
    const two = spectrumLayout('hard', ['hard'], 'Stage 4', 2).stops[0];
    assert.equal(two.at, 0.76);
    assert.equal(two.centred, true);
    assert.equal(spectrumLayout('hard', ['hard'], 'Stage 4', 1).stops[0].at, 0.5);
    // The other stops keep their places: E and D at 12% and 60%.
    assert.deepEqual(spectrumLayout('easy', SPECTRUM_BANDS, 'Stage 4', 2).stops.map(s => s.at), [0.12, 0.6]);
});

test('the preview bolds the grade descriptor and centres the Hard stop', () => {
    const html = renderSpectrumHtml(spectrumLayout('hard', SPECTRUM_BANDS, 'Stage 4', 2));
    assert.match(html, /<span class="spec-stop spec-stop--centred" style="left:76%">/);
    assert.match(html, /<strong class="spec-grade">Extensive<\/strong>: unfamiliar, multi-step/);
    const easy = renderSpectrumHtml(spectrumLayout('easy', SPECTRUM_BANDS));
    assert.match(easy, /<strong class="spec-grade">Elementary<\/strong>: guided, recognition/);
    assert.doesNotMatch(easy, /spec-stop--centred/, 'the Easy stops keep their places');
});

// The Hard page of the core fixture: the grade word is its own bold run, the profile follows
// in the regular weight, and the whole stop (ring and label) is centred in the right column.
test('PDF: "Extensive" is bold, its profile is not, and the stop is centred in the last column', () => {
    const res = runExport({ fixture: 'core', opts: { easy: false, medium: false, hard: true, key: false } });
    const page = res.pages.find(p => p.boxes.some(b => b.s === 'Extensive'));
    assert.ok(page, 'the Hard page prints its footer');
    const word = page.boxes.find(b => b.s === 'Extensive');
    const profile = page.boxes.find(b => /^: unfamiliar/.test(b.s));
    const ring = page.boxes.find(b => b.s === 'A' && b.y > 250);
    assert.equal(word.bold, true, 'Extensive is bold');
    assert.equal(profile.bold, false, 'the profile is regular weight');
    assert.ok(ring, 'the A ring is drawn');

    // Centre of the group (ring left edge to the end of the profile), in mm across the page.
    const left = ring.x + ring.w / 2 - 2.1;
    const right = profile.x + profile.w;
    const centre = (left + right) / 2;
    const margin = 10, availW = 190, colW = (availW - 8) / 2;
    const lastColumnMiddle = margin + colW + 8 + colW / 2;   // 154.5 mm on A4
    assert.ok(Math.abs(centre - lastColumnMiddle) < 1.5, `stop centre ${centre.toFixed(1)} mm, last column middle ${lastColumnMiddle.toFixed(1)} mm`);
    assert.ok(right < 200 - 1, 'the label clears the right margin and the arrowhead');
});
