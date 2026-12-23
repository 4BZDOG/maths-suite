// Worked Answers has one control: the Print Options choice. The page order
// row shows that choice and has no tick of its own, so the two cannot disagree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', 'puzzle-suite.html'), 'utf8');

test('the page order row for Worked Answers has no tick of its own', () => {
    assert.ok(!/id="sel-worked"/.test(html), 'no sel-worked checkbox');
    const row = html.match(/<div class="sortable-item"[^>]*data-page="worked"[\s\S]*?<\/div>/)?.[0];
    assert.ok(row, 'the Worked Answers row is in the page order list');
    assert.ok(!/<input/.test(row), 'the row has no input');
});

test('the page order row shows the Print Options placement', () => {
    const row = html.match(/<div class="sortable-item"[^>]*data-page="worked"[\s\S]*?<\/div>/)[0];
    assert.match(row, /id="worked-order-state"/);
    assert.match(html, /<select id="workedPlacement"/);
});

test('the Print Options choice starts with Off', () => {
    const select = html.match(/<select id="workedPlacement"[\s\S]*?<\/select>/)[0];
    assert.match(select, /<option value="off">Off<\/option>/);
});
