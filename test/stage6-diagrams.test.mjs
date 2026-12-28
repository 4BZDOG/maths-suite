// =============================================================
// test/stage6-diagrams.test.mjs — the Stage 6 diagram map (docs/stages/stage-6-diagrams.md)
// covers every focus area and names only diagrams that exist.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SENIOR_FOCUS_AREAS } from '../core/focusAreasSenior.js';
import { isPrimDiagram } from '../renderers/diagramPrims.js';
import { SENIOR_SAMPLES } from '../tools/diagram-samples-senior.mjs';

const doc = readFileSync(new URL('../docs/stages/stage-6-diagrams.md', import.meta.url), 'utf8');
const rows = [...doc.matchAll(/^\| `(s6-[\w-]+)` [^|]*\| ([^|]*) \|/gm)].map(m => [m[1], [...m[2].matchAll(/`([^`]+)`/g)].map(t => t[1])]);

test('every Stage 6 focus area is on the diagram map, once', () => {
    assert.deepEqual(rows.map(r => r[0]), SENIOR_FOCUS_AREAS.map(a => a.id));
});

test('every diagram the map names can be drawn, and each new type has a sample', () => {
    for (const [id, types] of rows) for (const type of types) assert.ok(isPrimDiagram({ type }), `${id}: "${type}" is not a diagram type`);
    const made = [...doc.split('## New for Stage 6')[1].split('## By course')[0].matchAll(/^\| `([^`]+)` \|/gm)].map(m => m[1]);
    assert.deepEqual([...new Set(SENIOR_SAMPLES.map(([, d]) => d.type))].filter(t => !made.includes(t) && !rows.some(r => r[1].includes(t))), []);
    for (const t of made) assert.ok(SENIOR_SAMPLES.some(([, d]) => d.type === t), `no sample of ${t}`);
});
