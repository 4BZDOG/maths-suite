// =============================================================
// test/curves.test.mjs — a graph shows the function its question is about.
//
// Each sample is drawn, then read back as a student would: the scale is taken from the numbers on
// the axes, and every point of the drawn curve is compared with the function's own value.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramProblems, CHECKED_TYPES } from '../renderers/diagramCheck.js';
import { piText, pointsOf } from '../renderers/diagramPlane.js';
import { valueAt, slopeAt } from '../core/functions.js';
import { SENIOR_SAMPLES } from '../tools/diagram-samples-senior.mjs';
import { diagramLabelFindings } from './regression/checks.mjs';

const isText = (it) => it.t === 'text';
// The scale of a graph, from the numbers printed along its axes.
function scales(p) {
    const nums = p.items.filter(it => isText(it) && it.size === 8.5 && /^-?\d+(\.\d+)?°?$/.test(it.s)).map(it => ({ v: parseFloat(it.s), x: it.x, y: it.y, anchor: it.anchor }));
    // numbers of one axis line up: x-axis numbers are centred, y-axis numbers are not
    const fit = (list, key) => {
        const s = [...list].sort((a, b) => a.v - b.v), lo = s[0], hi = s[s.length - 1];
        return s.length > 1 && lo.v !== hi.v ? (q) => lo.v + (q - lo[key]) * (hi.v - lo.v) / (hi[key] - lo[key]) : null;
    };
    return { x: fit(nums.filter(n => n.anchor === 'middle'), 'x'), y: fit(nums.filter(n => n.anchor === 'end').map(n => ({ ...n, y: n.y - 3 })), 'y') };
}

const CURVES = SENIOR_SAMPLES.filter(([, d]) => d.type === 'curves');

test('every drawn curve passes through the values of its function, read from the axis numbers', () => {
    let read = 0;
    for (const [name, d] of CURVES) {
        if (d.paths || !d.curves || d.xPi || d.numbers === false || d.yTicks) continue;
        const p = buildPrims(d), at = scales(p);
        if (!at.x || !at.y) continue;
        const drawn = p.items.filter(it => it.t === 'path' && it.sw === 2 && it.pts.length > 1);
        assert.ok(drawn.length >= d.curves.length, `${name}: a curve is missing`);
        const tolY = (d.y[1] - d.y[0]) * 0.012, tolX = (d.x[1] - d.x[0]) * 0.004;
        for (const it of drawn) for (const [px, py] of it.pts) {
            const x = at.x(px), y = at.y(py);
            const off = Math.min(...d.curves.map(s => Math.min(...[-1, -0.5, 0, 0.5, 1].map(k => Math.abs(valueAt(s, x + k * tolX) - y)).filter(Number.isFinite))));
            const steep = Math.max(...d.curves.map(s => Math.abs(slopeAt(s, x)) || 0)) * tolX;
            assert.ok(off <= tolY + steep, `${name}: drawn at (${x.toFixed(2)}, ${y.toFixed(2)}), ${off.toFixed(3)} from any curve`);
            read++;
        }
    }
    assert.ok(read > 400, `only ${read} points read`);
});

test('a marked point is where its curve is, and its label says so', () => {
    const d = { type: 'curves', x: [-3, 3], y: [-5, 5], curves: [{ f: 'poly', c: [0, -3, 0, 1] }], points: [{ on: 0, find: 'stationary', label: 'coords' }, { on: 0, x: 2, label: 'coords' }] };
    assert.deepEqual(pointsOf(d).map(p => [p.x, p.y]), [[-1, 2], [1, -2], [2, 2]]);
    const p = buildPrims(d), at = scales(p), dots = p.items.filter(it => it.t === 'circle').map(c => [at.x(c.cx), at.y(c.cy)]);
    [[-1, 2], [1, -2], [2, 2]].forEach(([x, y], i) => assert.ok(Math.abs(dots[i][0] - x) < 0.05 && Math.abs(dots[i][1] - y) < 0.12, `dot ${i} at ${dots[i]}`));
    assert.deepEqual(p.items.filter(it => isText(it) && it.s.startsWith('(')).map(it => it.s), ['(-1, 2)', '(1, -2)', '(2, 2)']);
});

test('a picture that contradicts itself is reported', () => {
    const base = { type: 'curves', x: [-4, 4], y: [-4, 8], curves: [{ f: 'square' }, { f: 'poly', c: [2, 1] }] };
    const says = (extra, re) => assert.match(diagramProblems({ ...base, ...extra }).join('; '), re);
    assert.deepEqual(diagramProblems(base), []);
    says({ points: [{ x: 2, y: 4.1 }] }, /misses curve 0/);
    says({ points: [{ on: 0, x: 2, label: '(2, 5)' }] }, /is labelled \(2, 5\)/);
    says({ points: [{ on: 0, x: 3 }] }, /outside the window/);
    says({ points: [{ on: 2, x: 1 }] }, /not drawn/);
    says({ points: [{ on: 1, find: 'stationary' }] }, /nothing to mark/);
    says({ shade: [{ on: 1, and: 0, x: [-2, 2] }] }, /cross at x = -1/);
    says({ shade: [{ on: 0, x: [0, 4] }] }, /cut off/);
    says({ curves: [{ f: 'recip' }], shade: [{ on: 0, x: [-1, 1] }] }, /gap|cut off/);
    says({ tangents: [{ on: 0, x: 4 }] }, /outside the window/);
});

test('no Stage 6 sample has a problem, a label on a line, or a canvas too big for a worksheet', () => {
    for (const [name, d] of SENIOR_SAMPLES) {
        assert.ok(CHECKED_TYPES.includes(d.type), `${d.type} has no check in renderers/diagramCheck.js`);
        assert.deepEqual(diagramProblems(d), [], name);
        assert.deepEqual(diagramLabelFindings(d), [], name);
        const p = buildPrims(d);
        assert.ok(p.w >= 50 && p.w <= 340 && p.h >= 40 && p.h <= (d.type === 'choices' ? 290 : 190), `${name}: ${p.w} by ${p.h}`);
        assert.deepEqual(JSON.parse(JSON.stringify(d)), d, `${name} doesn't survive being saved`);
        for (const it of p.items) for (const [x, y] of it.pts || []) assert.ok(x >= -0.5 && y >= -0.5 && x <= p.w + 0.5 && y <= p.h + 0.5, `${name}: a line leaves the canvas`);
    }
});

test('multiples of π are written as fractions of π', () => {
    assert.deepEqual([0, 1 / 2, 1, -3 / 4, 2, 5 / 6].map(k => piText(k * Math.PI)), ['0', 'π/2', 'π', '-3π/4', '2π', '5π/6']);
});

test('a slope field has the gradient of its equation at every mark', () => {
    const d = { type: 'slope-field', x: [-2, 2], y: [-2, 2], W: 200, H: 200, dx: { f: 'poly', c: [0, 1] }, dy: { f: 'poly', c: [1, 0, 0.5] } };
    const P = buildPrims(d), marks = P.items.filter(it => it.t === 'path' && it.sw === 1.3 && it.stroke === 'g');
    assert.equal(marks.length, 25);
    const w = 200 / 5, hh = 152 / 5, xs = marks.map(m => (m.pts[0][0] + m.pts[1][0]) / 2), ys = marks.map(m => (m.pts[0][1] + m.pts[1][1]) / 2);
    marks.forEach((m, i) => {
        const x = Math.round((xs[i] - Math.min(...xs)) / w) - 2, y = 2 - Math.round((ys[i] - Math.min(...ys)) / hh);
        const [[ax, ay], [bx, by]] = m.pts;
        assert.ok(Math.abs(-(by - ay) / hh / ((bx - ax) / w) - x * (1 + y * y / 2)) < 1e-6, `at (${x}, ${y})`);
    });
});

test('no Stage 6 diagram puts a label on a white patch, which the dark theme would hide', () => {
    for (const [name, d] of SENIOR_SAMPLES) {
        const items = buildPrims(d).items, texts = items.filter(isText);
        for (const it of items.filter(q => q.fill === 'white')) {
            const [xs, ys] = it.pts ? [0, 1].map(i => it.pts.map(p => p[i])) : [[it.cx - it.r, it.cx + it.r], [it.cy - it.r, it.cy + it.r]];
            for (const t of texts) assert.ok(!(t.x > Math.min(...xs) && t.x < Math.max(...xs) && t.y - 3 > Math.min(...ys) && t.y - 3 < Math.max(...ys)), `${name}: "${t.s}"`);
        }
    }
});
