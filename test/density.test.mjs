import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maxPerPage, STANDARD_PER_PAGE, DENSITY_COMPACT, DENSITY_STANDARD } from '../core/density.js';

test('compact density has no per-page limit (the default worksheet)', () => {
    assert.equal(maxPerPage(DENSITY_COMPACT), 0);
    assert.equal(maxPerPage(undefined), 0);
    assert.equal(maxPerPage('something-else'), 0);
});

test('standard density caps each page at six questions', () => {
    assert.equal(STANDARD_PER_PAGE, 6);
    assert.equal(maxPerPage(DENSITY_STANDARD), 6);
});
