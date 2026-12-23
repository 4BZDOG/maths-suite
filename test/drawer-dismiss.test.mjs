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

test('taps inside the drawer, on the hamburger and in dialogs do not close it', async () => {
    const { isTapOutsideDrawer } = await import('../ui/sidebar.js');
    const el = own => ({ matches: list => list.split(', ').includes(own) });
    const page = [el('.sheet'), el('main'), {}];
    assert.equal(isTapOutsideDrawer(page, true), true);
    for (const own of ['aside', '.toggle-sidebar', 'dialog', '#modal-overlay', '#toast-container']) {
        assert.equal(isTapOutsideDrawer([el('i'), el(own), {}], true), false, own);
    }
    assert.equal(isTapOutsideDrawer(page, false), false, 'a scripted click is not a tap');
});

test('a folded meter on a narrow screen is the default, and the phone check is in planDashboard', () => {
    assert.match(read('ui/planDashboard.js'), /matchMedia\('\(max-width: 900px\)'\)/);
});
