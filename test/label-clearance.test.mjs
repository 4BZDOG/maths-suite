// Diagram labels must not sit on a stroke (the regression sweep's label-on-line check).
// Each case here was drawn over a line before the label placement was fixed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagramLabelFindings } from './regression/checks.mjs';

const CASES = [
    { type: 'circle', r: 11, unit: 'cm', missing: 'area' },            // radius label crossed the outline
    { type: 'circle', r: 2, unit: 'mm', missing: 'circ' },
    { type: 'number-plane', pts: [[-2, -4], [14, 26]], line: true },   // cramped corner: the window grows
    { type: 'number-plane', pts: [[-3, -4], [9, 12]], line: true },
    { type: 'clock', essential: true, faces: [{ h: 4, m: 10, label: 'Start' }, { h: 4, m: 40, label: 'Finish' }] },
    { type: 'hyperbola', a: 2, h: 0, k: -1 },                         // asymptote label beside the line
    { type: 'coord-circle', h: -3, k: 2, r: 3 },
    // Generated line graphs the sweep flagged: a label drawn over the other line, and a label over a grid line.
    { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8, lines: [{ m: 3, c: 2, label: 'y = 3x + 2' }, { m: -3, c: 2, label: 'y = -3x + 2', color: 'm' }], points: [[0, 2]] },
    { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8, lines: [{ m: -1, c: 0, label: 'y = -x' }, { m: 3, c: -4, label: 'y = 3x - 4', color: 'm' }], points: [[1, -1]] },
    { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8, lines: [{ m: 2, c: -6, label: 'y = 2x - 6' }, { m: -2, c: 4, label: 'y = -2x + 4', color: 'm' }] },
];

for (const d of CASES) {
    test(`no label sits on a stroke: ${JSON.stringify(d)}`, () => {
        assert.deepEqual(diagramLabelFindings(d), []);
    });
}

// Two diagram labels must not overlap each other (the sweep's text-overlap check, on the primitives).
import { buildPrims } from '../renderers/diagramPrims.js';
const textBoxes = (d) => buildPrims(d).items.filter(it => it.t === 'text' && it.size).map(it => {
    const w = String(it.s).length * it.size * 0.55;
    const x0 = it.anchor === 'end' ? it.x - w : it.anchor === 'start' ? it.x : it.x - w / 2;
    return { s: it.s, x0, x1: x0 + w, y0: it.y - it.size * 0.8, y1: it.y + it.size * 0.25 };
});
const overlapping = (d) => {
    const bs = textBoxes(d), out = [];
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j];
        if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) out.push(`${a.s} / ${b.s}`);
    }
    return out;
};
const LINE_GRAPH_CASES = [
    { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8, lines: [{ m: -1, c: 0, label: 'y = -x' }, { m: 3, c: -4, label: 'y = 3x - 4', color: 'm' }], points: [[1, -1]] },
    { type: 'line-graph', essential: true, xMin: -5, xMax: 6, yMin: -8, yMax: 8, lines: [{ m: -1, c: -3 }], points: [[0, -3, 'coords'], [2, -5, 'coords']] },
];
for (const d of LINE_GRAPH_CASES) {
    test(`no two labels overlap: ${JSON.stringify(d).slice(0, 90)}`, () => {
        assert.deepEqual(overlapping(d), []);
    });
}
