// On a narrow screen a tap on the dimmed page closes the sidebar drawer. The
// wiring is checked here; the behaviour is checked in a browser during review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = f => readFileSync(join(here, '..', f), 'utf8');

test('the drawer dismiss handler is exported and set up at start-up', async () => {
    const sidebar = await import('../ui/sidebar.js');
    assert.equal(typeof sidebar.setupDrawerDismiss, 'function');
    assert.match(read('main.js'), /setupDrawerDismiss\(\);/);
});

test('taps inside the drawer, on the hamburger and in dialogs do not close it', () => {
    assert.match(read('ui/sidebar.js'), /closest\('aside, \.toggle-sidebar, dialog'\)/);
});

test('a folded meter on a narrow screen is the default, and the phone check is in planDashboard', () => {
    assert.match(read('ui/planDashboard.js'), /matchMedia\('\(max-width: 900px\)'\)/);
});
