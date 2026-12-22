// =============================================================
// test/placement-order.test.mjs — placementOrder (renderers/questionLayout.js): the PDF's rule for
// which questions go on a band's pages, and in what order. The preview uses the same rule.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { placementOrder } from '../renderers/questionLayout.js';

test('everything fits on one page: the order is unchanged', () => {
    assert.deepEqual(placementOrder([30, 30, 30], { capacities: [100] }), { order: [0, 1, 2], placed: 3 });
});

test('a tall question moves aside for the first later one that fits', () => {
    // 80 leaves 20: the 50 does not fit, the 15 does
    assert.deepEqual(placementOrder([80, 50, 15], { capacities: [100] }), { order: [0, 2, 1], placed: 2 });
});

test('nothing later fits: the next page starts, and the rest follow in order', () => {
    assert.deepEqual(placementOrder([80, 50, 60], { capacities: [100, 100] }), { order: [0, 1, 2], placed: 2 });
});

test('a full page with no room left stops the band at its capacity', () => {
    assert.deepEqual(placementOrder([80, 50, 60], { capacities: [100] }), { order: [0, 1, 2], placed: 1 });
});

test('two columns: the head moves to the right column when it fits there', () => {
    assert.deepEqual(placementOrder([60, 70, 30, 50], { cols: 2, capacities: [100] }), { order: [0, 1, 2, 3], placed: 3 });
});

test('two columns: a later question fills the gap when the head fits neither column', () => {
    // 60 and 50 start both columns; the 70 fits neither, the 30 fits the right column
    assert.deepEqual(placementOrder([60, 50, 70, 30], { cols: 2, capacities: [100] }), { order: [0, 1, 3, 2], placed: 3 });
});

test('a question too tall even for an empty page is placed there anyway, as the PDF does', () => {
    assert.deepEqual(placementOrder([150, 20], { capacities: [100, 100] }), { order: [1, 0], placed: 2 });
});

test('the new order is stable: placing it again changes nothing', () => {
    const heights = [80, 50, 15, 40, 5];
    const first = placementOrder(heights, { capacities: [100] });
    const reordered = first.order.map(i => heights[i]);
    const again = placementOrder(reordered, { capacities: [100] });
    assert.deepEqual(again.order, reordered.map((_, i) => i));
    assert.equal(again.placed, first.placed);
});
