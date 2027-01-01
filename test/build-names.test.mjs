// The live site runs a minified bundle. Stage 6 tables pick question kinds by function name, so the bundle
// must keep the names: without them a topic loses kinds, or all of its questions, on the live site only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const count = (tables) => Object.fromEntries(Object.entries(tables).flatMap(([name, t]) => (t.Hard ? [[name, t]] : Object.entries(t).map(([k, v]) => [`${name}.${k}`, v])))
    .map(([k, t]) => [k, [t.Easy.length, t.Medium.length, t.Hard.length]]));

test('the bundle that build.sh makes holds every Stage 6 question kind', async () => {
    const flags = /^npx esbuild main\.js (.*) --outfile/m.exec(readFileSync(join(root, 'build.sh'), 'utf8'))[1].split(' ');
    const dir = mkdtempSync(join(tmpdir(), 'bundle-'));
    try {
        const out = join(dir, 'year12.mjs');
        execFileSync(join(root, 'node_modules/.bin/esbuild'), [join(root, 'generators/topics/senior/year12.js'), ...flags, '--format=esm', `--outfile=${out}`], { stdio: 'pipe' });
        assert.deepEqual(count(await import(out)), count(await import('../generators/topics/senior/year12.js')));
    } finally { rmSync(dir, { recursive: true }); }
});
