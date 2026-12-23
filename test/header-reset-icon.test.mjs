// Reset all settings must not look like Undo or Redo. Font Awesome draws
// fa-rotate-left the same as fa-undo, so the reset icon is a trash can, and
// DESIGN.md names it so the sister apps can follow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = f => readFileSync(join(here, '..', f), 'utf8');
const html = read('puzzle-suite.html');
const design = read('DESIGN.md');

// Glyphs that draw as a turning arrow, the look of Undo, Redo and history.
const ARROW_FAMILY = ['fa-rotate-left', 'fa-rotate-right', 'fa-undo', 'fa-undo-alt', 'fa-redo', 'fa-redo-alt',
    'fa-rotate-back', 'fa-rotate-forward', 'fa-arrow-rotate-left', 'fa-arrow-rotate-right', 'fa-rotate', 'fa-arrows-rotate'];

test('the reset icon is not an arrow that reads as Undo or Redo', () => {
    const reset = html.match(/<button[^>]*class="brand-action--danger"[^>]*>\s*<i class="fas (fa-[a-z-]+)"/)?.[1];
    assert.ok(reset, 'the reset button has an icon');
    assert.ok(!ARROW_FAMILY.includes(reset), `reset icon ${reset} is not an arrow`);
    assert.equal(reset, 'fa-trash-can');
});

test('DESIGN.md names the reset icon, so the sister apps can match it', () => {
    assert.match(design, /reset[^.]*`fa-trash-can`/);
});
