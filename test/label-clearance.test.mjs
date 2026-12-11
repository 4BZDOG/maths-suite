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
];

for (const d of CASES) {
    test(`no label sits on a stroke: ${JSON.stringify(d)}`, () => {
        assert.deepEqual(diagramLabelFindings(d), []);
    });
}
