// On a phone the preview toolbar's tool cluster is wider than the row. The row wraps
// already; the cluster must wrap too, or the zoom group runs off the screen and cannot
// be reached. DESIGN.md records the rule so the sister apps can follow it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, '..', 'puzzle-suite.css'), 'utf8');
const design = readFileSync(join(here, '..', 'DESIGN.md'), 'utf8');

test('on narrow screens the tool cluster wraps its own buttons', () => {
    const media = css.indexOf('@media (max-width: 900px) {');
    assert.ok(media > 0, 'narrow-screen block exists');
    const rule = css.indexOf('.toolbar-tools {', media);
    assert.ok(rule > media, 'the .toolbar-tools rule is in the narrow-screen block');
    const body = css.slice(rule, css.indexOf('}', rule));
    assert.match(body, /flex-wrap:\s*wrap;/);
});

test('on narrow screens the zoom group drops its divider when it wraps', () => {
    const media = css.indexOf('@media (max-width: 900px) {');
    // Anchored to the start of a line, so `.preview-toolbar > .zoom-controls` does not match.
    const rule = css.slice(media).match(/^\s*\.zoom-controls \{([^}]*)\}/m);
    assert.ok(rule, 'the .zoom-controls rule is in the narrow-screen block');
    assert.match(rule[1], /border-left:\s*0;/);
});

test('DESIGN.md records the wrap rule for the sister apps', () => {
    assert.match(design, /\.toolbar-tools/);
    assert.match(design, /flex-wrap: wrap; justify-content: center; row-gap: 8px/);
    // DESIGN.md must describe the same CSS: the cluster's rule is centred.
    assert.match(css, /\.toolbar-tools \{\s*flex-wrap: wrap;\s*justify-content: center;\s*row-gap: 8px;/);
});
