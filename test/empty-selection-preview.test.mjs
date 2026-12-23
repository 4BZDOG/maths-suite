// With no topics selected, generateAll() used to show a toast and return, leaving the
// questions from the old selection on the preview. The sidebar then read 0/11 beside
// questions it no longer matched. The empty branch now drops the unlocked questions and
// redraws the preview. Locked questions stay: a lock is a teacher's choice, and it must
// survive an empty selection, as it did before the preview was cleared.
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
const branchStart = body.indexOf('if (topics.length === 0) {');
const empty = body.slice(branchStart, body.indexOf('return;', branchStart));

test('generateAll finds the generateAll body', () => {
    assert.ok(start > 0 && end > start, 'generateAll is in main.js');
});

test('the empty-selection branch keeps the locked questions and drops the rest', () => {
    assert.match(empty, /setGeneratedSets\(\{\s*easy: locked\('easy'\),\s*medium: locked\('medium'\),\s*hard: locked\('hard'\)\s*\}\)/);
    assert.match(empty, /filter\(q => q\?\._locked\)/);
});

test('the empty-selection branch redraws the preview', () => {
    assert.match(empty, /renderActivePage\(\);/);
});

test('locked questions are not reported as cleared when the selection is empty', () => {
    assert.doesNotMatch(src, /cleared because no topics are selected/);
});
