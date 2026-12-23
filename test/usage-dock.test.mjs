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

test('the meter is open on a wide screen unless the teacher folded it away', () => {
    assert.equal(readDockCollapsed(null), false);
    assert.equal(readDockCollapsed(''), false);
    assert.equal(readDockCollapsed('{not json'), false);
    assert.equal(readDockCollapsed('{"collapsed":"yes"}'), false);
});

test('on a narrow screen the meter starts folded, and a stored choice wins', () => {
    assert.equal(readDockCollapsed(null, true), true);
    assert.equal(readDockCollapsed('{not json', true), true);
    assert.equal(readDockCollapsed(writeDockCollapsed(false), true), false);
    assert.equal(readDockCollapsed(writeDockCollapsed(true), true), true);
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
