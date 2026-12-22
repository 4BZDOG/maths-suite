// =============================================================
// test/page-tabs.test.mjs — the preview's page tabs follow Page Order.
//
// pageTabOrder (core/pageTabs.js) gives the data-page numbers in tab order. The
// default order keeps the tabs as they were; any other order moves the tabs with
// their page types, as the PDF moves its pages. main.js applies it to the DOM.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { pageTabOrder, PAGE_TAB } from '../core/pageTabs.js';

test('the default page order leaves the tabs as they were', () => {
    assert.deepEqual(pageTabOrder(['easy', 'medium', 'hard', 'key']), [1, 2, 3, 4, 5, 6]);
});

test('the tabs follow Page Order: a band moved up moves its tab with it', () => {
    assert.deepEqual(pageTabOrder(['hard', 'medium', 'easy', 'key']), [3, 2, 1, 4, 5, 6]);
});

test('the key tab moves to the front when the key is placed first', () => {
    assert.deepEqual(pageTabOrder(['key', 'easy', 'medium', 'hard']), [4, 1, 2, 3, 5, 6]);
});

test('the Working tab follows the blank page type, and the worked copy has no tab', () => {
    assert.equal(PAGE_TAB.blank, 6);
    assert.deepEqual(pageTabOrder(['easy', 'blank', 'worked', 'medium', 'hard', 'key']), [1, 6, 2, 3, 4, 5]);
});

test('every tab appears once, whatever the order holds', () => {
    const order = pageTabOrder(['hard', 'hard', 'nonsense', 'key', 'easy']);
    assert.deepEqual([...order].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(order, [3, 4, 1, 2, 5, 6]);
});

test('an empty or missing order keeps the tabs in their usual order', () => {
    assert.deepEqual(pageTabOrder(), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(pageTabOrder([]), [1, 2, 3, 4, 5, 6]);
});
