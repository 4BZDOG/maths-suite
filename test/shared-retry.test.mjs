// retry(): the one retry rule for generators (generators/shared/retry.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RETRY, retry } from '../generators/shared/retry.js';

test('retry returns the first attempt that is not RETRY', () => {
    let n = 0;
    const q = retry(() => (++n < 3 ? RETRY : { n }), 10);
    assert.deepEqual(q, { n: 3 });
    assert.equal(n, 3);
});

test('retry passes a null attempt straight through (the generator gave up itself)', () => {
    let n = 0;
    assert.equal(retry(() => { n++; return null; }, 10), null);
    assert.equal(n, 1);
});

test('retry gives up with null after exactly `limit` attempts', () => {
    let n = 0;
    assert.equal(retry(() => { n++; return RETRY; }, 21), null);
    assert.equal(n, 21);
});

test('no generator recurses into itself any more', async () => {
    // Every retry goes through retry(); a generator that calls itself again would
    // bring back the unbounded recursion that step 4 removed.
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const root = new URL('../generators/', import.meta.url).pathname;
    const files = [];
    (function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } })(root);
    const offenders = [];
    for (const f of files) {
        const src = readFileSync(f, 'utf8');
        for (const m of src.matchAll(/^(?:export )?function ((?:_?gen)\w*)\(/gm)) {
            const name = m[1];
            const start = m.index, next = src.slice(start + 1).search(/^(?:export )?function /m);
            const body = src.slice(start + m[0].length, next < 0 ? undefined : start + 1 + next);
            if (new RegExp(`\\breturn[^;]*\\b${name}\\(`).test(body)) offenders.push(`${f.slice(root.length)}: ${name}`);
        }
    }
    assert.deepEqual(offenders, []);
});

test('no generator redraws in an unbounded loop', async () => {
    // A rejection loop must have a limit (for (let tries = 0; tries < N; …) then
    // return RETRY), so a change that rejects every draw can't freeze the page.
    // The graph builders' for (;;) is not a redraw: it ends once every degree is placed.
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const root = new URL('../generators/', import.meta.url).pathname;
    const ALLOWED = ['_realiseGraph', 'realise'];
    const offenders = [];
    (function walk(d) {
        for (const e of readdirSync(d, { withFileTypes: true })) {
            const p = join(d, e.name);
            if (e.isDirectory()) { walk(p); continue; }
            if (!p.endsWith('.js')) continue;
            const src = readFileSync(p, 'utf8');
            for (const m of src.matchAll(/for \(;;\)|while \(true\)/g)) {
                const before = src.slice(0, m.index);
                const fn = [...before.matchAll(/function (\w+)\(/g)].pop()?.[1];
                if (!ALLOWED.includes(fn)) offenders.push(`${p.slice(root.length)}: ${fn}`);
            }
        }
    })(root);
    assert.deepEqual(offenders, []);
});
