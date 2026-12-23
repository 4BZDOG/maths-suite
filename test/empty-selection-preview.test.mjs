// With no topics selected, generateAll() used to show a toast and return, leaving the
// questions from the old selection on the preview. The sidebar then read 0/11 beside
// questions it no longer matched. The empty branch must clear the generated sets and
// redraw the preview, so the page shows "No questions yet" like a fresh start.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'main.js'), 'utf8');
const start = src.indexOf('function generateAll() {');
const end = src.indexOf('\n}\n', start);
const body = src.slice(start, end);
const empty = body.slice(body.indexOf('if (topics.length === 0) {'), body.indexOf('return;', body.indexOf('if (topics.length === 0) {')));

test('generateAll finds the generateAll body', () => {
    assert.ok(start > 0 && end > start, 'generateAll is in main.js');
});

test('the empty-selection branch clears the generated sets before it returns', () => {
    assert.match(empty, /setGeneratedSets\(\s*\{\s*easy:\s*\[\],\s*medium:\s*\[\],\s*hard:\s*\[\]\s*\}\s*\)/);
});

test('the empty-selection branch redraws the preview', () => {
    assert.match(empty, /renderActivePage\(\);/);
});

test('locked questions cleared with an empty selection are reported', () => {
    assert.match(empty, /_locked/);
    assert.match(empty, /cleared because no topics are selected/);
});
