// =============================================================
// test/diagram-axes.test.mjs — axis names only on real 0-axes.
//
// When (0, 0) is off the plotted window, the outer frame is not an axis, so
// it must not be labelled "x" or "y" (David's review, Stage 5 Set 2 Q7 etc.).
// When an axis really passes through 0, it keeps its arrow and its name.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../renderers/diagramPrims.js';

const labelsOf = (diagram) =>
    buildPrims(diagram).items.filter(i => i.t === 'text').map(i => i.s);

test('off-origin plot labels neither frame edge as an axis', () => {
    // Every point sits in the first quadrant, so neither axis reaches the window.
    const labels = labelsOf({ type: 'number-plane', pts: [[2, 3], [5, 7]] });
    assert.ok(!labels.includes('x'), `unexpected x title in ${JSON.stringify(labels)}`);
    assert.ok(!labels.includes('y'), `unexpected y title in ${JSON.stringify(labels)}`);
});

test('a plot whose window crosses zero keeps both axis names', () => {
    const labels = labelsOf({ type: 'number-plane', pts: [[-3, 2], [4, -1]] });
    assert.ok(labels.includes('x'), `missing x title in ${JSON.stringify(labels)}`);
    assert.ok(labels.includes('y'), `missing y title in ${JSON.stringify(labels)}`);
});

test('only the axis that crosses zero is named when the other one is off the window', () => {
    // x runs from 2 to 9, so the y-axis (x = 0) is off the window; y crosses 0.
    const labels = labelsOf({ type: 'number-plane', pts: [[2, -3], [9, 4]] });
    assert.ok(labels.includes('x'), 'x-axis crosses zero and must be named');
    assert.ok(!labels.includes('y'), 'y-axis is off the window and must not be named');
});
