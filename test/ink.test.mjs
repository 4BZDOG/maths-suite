// ink(): print-safe text shades (DESIGN.md §4 — text on the sheet >= 4.5:1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ink, contrastOnWhite, INK_MUTED, INK_SOFT } from '../core/ink.js';
import { GC, MC } from '../renderers/diagramPrims.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

test('known accents map to their 700 shade, in the form given', () => {
    assert.equal(ink('#10b981'), '#047857');
    assert.equal(ink('#EF4444'), '#b91c1c');
    assert.deepEqual(ink([16, 185, 129]), [4, 120, 87]);
});

test('every result reaches 4.5:1 on white', () => {
    const samples = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#06b6d4', '#0d9488',
        '#facc15', '#a3e635', '#f472b6', '#cccccc', '#ffffff', '#94a3b8'];
    for (const c of samples) {
        const r = contrastOnWhite(rgb(ink(c)));
        assert.ok(r >= 4.5, `${c} -> ${ink(c)} is ${r.toFixed(2)}:1`);
    }
});

test('a colour that already passes is returned unchanged', () => {
    assert.equal(ink('#1e293b'), '#1e293b');
    assert.deepEqual(ink([15, 23, 42]), [15, 23, 42]);
});

test('neutral greys and diagram colours pass', () => {
    for (const c of [INK_MUTED, INK_SOFT, GC, MC]) {
        assert.ok(contrastOnWhite(rgb(c)) >= 4.5, `${c} is below 4.5:1`);
    }
});

test('short hex is expanded, and bad input throws instead of returning NaN', () => {
    assert.equal(ink('#fff').length, 7);
    assert.ok(contrastOnWhite(rgb(ink('#fff'))) >= 4.5);
    for (const bad of ['rgb(1,2,3)', 'red', undefined, '#12345', [1, 2], ['a', 0, 0], 'constructor']) {
        assert.throws(() => ink(bad), TypeError, String(bad));
    }
    assert.deepEqual(ink([300, -5, 0]), ink([255, 0, 0]));
});
