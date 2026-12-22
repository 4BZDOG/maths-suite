// The markup and the entitlements config must agree. applyEntitlements() in
// ui/entitlementsUI.js reads data-feature from the HTML, so a typo there would
// silently leave a paid control unlocked. These tests read puzzle-suite.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURE } from '../payments/config.js';

const html = readFileSync(new URL('../puzzle-suite.html', import.meta.url), 'utf8');
const KNOWN = new Set(Object.values(FEATURE));

// Every opening tag that carries data-feature, with its attributes as text.
const tags = [...html.matchAll(/<[a-z][^>]*\bdata-feature="[^"]*"[^>]*>/gi)].map(m => m[0]);

test('the markup has paid elements to grey out', () => {
    assert.ok(tags.length >= 4, `expected several data-feature elements, found ${tags.length}`);
});

test('every data-feature in the markup names a real feature', () => {
    for (const tag of tags) {
        const key = tag.match(/data-feature="([^"]*)"/)[1];
        assert.ok(KNOWN.has(key), `unknown feature "${key}" in ${tag}`);
    }
});

test('every teaser and PRO pill names the feature it advertises', () => {
    for (const tag of tags.filter(t => /\bdata-(teaser|pro-badge)\b/.test(t))) {
        assert.match(tag, /data-feature="[^"]+"/, tag);
    }
});

test('the old hand-written gate class is gone from the markup', () => {
    assert.equal(html.includes('feature-gated'), false, 'feature-gated was replaced by data-feature');
});

test('each teaser row carries a label and a PRO pill for its feature', () => {
    const teasers = html.match(/<div class="ghost-pro-row[^"]*"[\s\S]*?<\/div>/g) ?? [];
    // Generate with AI is a feature-gated button (#btn-ai-generate), not a teaser row.
    assert.ok(teasers.length >= 2, `expected the teaser rows, found ${teasers.length}`);
    for (const row of teasers) {
        assert.match(row, /data-teaser/, row.slice(0, 80));
        assert.match(row, /class="pro-badge"/, row.slice(0, 80));
    }
});

test('Generate with AI is a gated button, hidden until the app switch is on', () => {
    const m = html.match(/<button[^>]*id="btn-ai-generate"[^>]*>/);
    assert.ok(m, 'the entry button exists');
    assert.match(m[0], /data-feature="ai_generation"/);
    assert.match(m[0], /\shidden[\s>]/, 'hidden until AI_CONFIG.enabled');
});
