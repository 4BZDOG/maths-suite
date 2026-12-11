// =============================================================
// test/pdf-density.test.mjs — Settings → Question Display → "Questions per page".
// Standard density caps every question page at STANDARD_PER_PAGE (6) questions
// in the real PDF pipeline; compact (the default) is covered by pdf-golden.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';
import { STANDARD_PER_PAGE } from '../core/density.js';

const standard = { settings: { questionDensity: 'standard' } };

test('standard density: one band page holds exactly 6 questions, numbering continues', () => {
    const { total, pages } = runExport({ fixture: 'core', ...standard });
    // Easy, Medium, Hard, then the answer key (which prints no question labels).
    assert.equal(total, 4);
    assert.deepEqual(pages.map(p => p.q), [STANDARD_PER_PAGE, STANDARD_PER_PAGE, STANDARD_PER_PAGE, 0]);
    assert.equal(pages[0].last, STANDARD_PER_PAGE);
});

test('standard density: two pages per band, each capped at 6', () => {
    const { pages } = runExport({ fixture: 'core', questionsPerSet: 2, ...standard });
    for (const p of pages) assert.ok(p.q <= STANDARD_PER_PAGE, `page with ${p.q} questions`);
    // Easy band: two full pages of 6, so the second page runs 7..12.
    assert.equal(pages[0].q, STANDARD_PER_PAGE);
    assert.equal(pages[1].q, STANDARD_PER_PAGE);
    assert.equal(pages[1].last, 2 * STANDARD_PER_PAGE);
});

test('standard density in one column also caps at 6 per page', () => {
    const { pages } = runExport({ fixture: 'core', cols: 1, ...standard });
    for (const p of pages.filter(p => p.q > 0)) assert.ok(p.q <= STANDARD_PER_PAGE);
});
