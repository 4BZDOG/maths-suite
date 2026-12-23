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

test('DESIGN.md records the wrap rule for the sister apps', () => {
    assert.match(design, /\.toolbar-tools/);
    assert.match(design, /flex-wrap: wrap; row-gap: 8px/);
});
