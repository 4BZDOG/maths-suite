// Dead-code guard for the question generators. Lint cannot see an export that nothing imports,
// and as the generator file is split into modules (generators/shared, engine, topics) every
// helper becomes an export. This test fails on an exported name in generators/ that is used
// nowhere but its own declaration, so a helper left behind by a refactor is caught.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', 'dist', '.git', 'stripe-worker']);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (SKIP.has(e.name) ? [] : walk(join(dir, e.name)))
        : /\.m?js$/.test(e.name) && e.name !== 'bundle.js' ? [join(dir, e.name)] : []);

test('every export in generators/ is used somewhere', () => {
    const files = walk(ROOT);
    const text = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));
    const unused = [];
    for (const f of files.filter((p) => relative(ROOT, p).startsWith('generators'))) {
        const src = text.get(f);
        for (const m of src.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) {
            const word = new RegExp(`(?<![\\w$])${m[1].replace(/\$/g, '\\$')}(?![\\w$])`, 'g');
            let uses = -1;   // the declaration itself
            for (const s of text.values()) uses += (s.match(word) || []).length;
            if (uses < 1) unused.push(`${relative(ROOT, f)}: ${m[1]}`);
        }
    }
    assert.deepEqual(unused, [], 'exported but never used (delete it, or use it)');
});
