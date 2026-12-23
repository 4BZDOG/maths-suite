// The first press on Delete arms the button, which then reads "Confirm delete". The
// toast that goes with it must name that same label, so the teacher knows which
// button to press again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const main = readFileSync(join(here, '..', 'main.js'), 'utf8');
const html = readFileSync(join(here, '..', 'puzzle-suite.html'), 'utf8');

test('the armed Delete button reads "Confirm delete"', () => {
    assert.match(main, /btn\.innerHTML = '<i class="fas fa-trash-can" aria-hidden="true"><\/i> Confirm delete';/);
});

test('the toast on the first press names the button the teacher must press', () => {
    assert.match(main, /showToast\(`Press Confirm delete to remove "\$\{setup\.name\}"\.`, 'info'\);/);
    assert.doesNotMatch(main, /Press Delete again/);
});

test('the Delete button itself is still labelled Delete when idle', () => {
    assert.match(html, /id="setup-delete"[\s\S]*?<\/i> Delete<\/button>/);
});
