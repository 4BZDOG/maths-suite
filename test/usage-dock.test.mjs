// The sidebar's usage meter can be folded away. The choice is kept in this
// browser, and a folded meter still says how many copies are left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readDockCollapsed, writeDockCollapsed, copiesLeftText, DOCK_PREF_KEY } from '../payments/usage.js';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', 'puzzle-suite.html'), 'utf8');

test('the meter starts folded, and stays open only for a teacher who opened it', () => {
    for (const raw of [null, '', '{not json', '{"collapsed":"yes"}', writeDockCollapsed(true)]) {
        assert.equal(readDockCollapsed(raw), true, String(raw));
    }
    assert.equal(readDockCollapsed(writeDockCollapsed(false)), false);
});

test('the folded choice survives a round trip through storage', () => {
    assert.equal(readDockCollapsed(writeDockCollapsed(true)), true);
    assert.equal(readDockCollapsed(writeDockCollapsed(false)), false);
    assert.equal(typeof DOCK_PREF_KEY, 'string');
});

test('a folded meter names the copies left in the window that binds', () => {
    const month = { left: 9 }, week = { left: 5 };
    assert.equal(copiesLeftText({ capped: true, binding: 'month', month, week }), '9 copies left this month');
    assert.equal(copiesLeftText({ capped: true, binding: 'week', month, week: { left: 1 } }), '1 copy left this week');
    assert.equal(copiesLeftText({ capped: false }), '');
});

test('the toggle controls the body it folds, and the body is in the page', () => {
    const toggle = html.match(/<button[^>]*id="usage-dock-toggle"[^>]*>/)?.[0];
    assert.ok(toggle, 'the usage meter has a toggle');
    assert.match(toggle, /aria-controls="usage-dock-body"/);
    assert.match(toggle, /aria-expanded="true"/);
    assert.match(html, /<div class="usage-dock-body" id="usage-dock-body">/);
    assert.match(html, /id="usage-dock-left"/);
});
