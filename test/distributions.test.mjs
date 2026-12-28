// =============================================================
// test/distributions.test.mjs — distributions against known values, and their drawings read back.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choose, outcomesOf, meanOf, varianceOf, probabilityOf, normalBelow, normalBetween, normalValue, densityFacts, leastSquares } from '../core/distributions.js';
import { valueAt, slopeAt } from '../core/functions.js';
import { rulePercent, leavesOf } from '../renderers/diagramStats.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramProblems } from '../renderers/diagramCheck.js';
import { drawSup } from '../pdf/pdfHelpers.js';
import { SENIOR_SAMPLES } from '../tools/diagram-samples-senior.mjs';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} is not ${b}`);
const sample = (name) => SENIOR_SAMPLES.find(([n]) => n === name)[1];
const texts = (p) => p.items.filter(it => it.t === 'text').map(it => it.s);

test('normal areas match the printed tables', () => {
    for (const [z, p] of [[0, 0.5], [1, 0.8413447460685429], [1.25, 0.8943502263331446], [-1.96, 0.024997895148220435], [3, 0.9986501019683699]]) close(normalBelow(z), p, 1e-12);
    close(normalBetween({ from: 162, to: 178, mu: 170, sigma: 8 }), 0.6826894921370859, 1e-12);
    close(normalValue(0.975), 1.959963984540054, 1e-9);
    assert.equal(rulePercent({ from: -1, to: 2 }), 81.5);
    assert.equal(rulePercent({ from: 178 }, 170, 8), 16);
    assert.equal(rulePercent({ from: 0, to: 1.5 }), null);
    assert.equal(rulePercent({}), 100);
});

test('binomial and discrete distributions: totals, mean and variance', () => {
    const b = { f: 'binomial', n: 12, p: 0.4 };
    assert.equal(choose(12, 5), 792);
    close(outcomesOf(b).reduce((s, o) => s + o.p, 0), 1);
    close(meanOf(b), 4.8); close(varianceOf(b), 2.88);
    close(probabilityOf({ x: [0, 1, 2], p: [0.2, 0.5, 0.3] }, { from: 1 }), 0.8);
});

test('a density: total, mean, median, mode and cumulative function', () => {
    const f = { f: 'poly', c: [0, 0, 3 / 8] }, d = densityFacts(f, 0, 2);
    close(d.total, 1); close(d.mean, 1.5); close(d.median, 4 ** (1 / 3), 1e-9); close(d.mode, 2); close(d.variance, 0.15);
    assert.equal(densityFacts({ f: 'poly', c: [0.2] }, 2, 7).mode, null);
    const F = { f: 'integral-of', p: f, from: 0 };
    close(valueAt(F, 1), 1 / 8); close(slopeAt(F, 1), 3 / 8);
});

test('the least-squares line', () => {
    const { m, c, r } = leastSquares([[1, 2], [2, 3], [3, 5], [4, 6]]);
    close(m, 1.4); close(c, 0.5); close(r, 0.98994949366, 1e-9);
});

test('probability columns are as tall as their probabilities', () => {
    const d = sample('binomial distribution'), P = buildPrims(d), bars = P.items.filter(it => it.t === 'poly' && it.fill in { g: 1, gtint: 1 });
    const ticks = P.items.filter(it => it.t === 'text' && it.anchor === 'end').map(t => ({ v: +t.s, y: t.y - 3 })), [a, b] = [ticks[0], ticks[ticks.length - 1]];
    const wide = bars.filter(it => it.pts[1][0] - it.pts[0][0] > 9);     // not the arrow under the mean
    outcomesOf(d.dist).forEach((o, i) => close(a.v + (wide[i].pts[0][1] - a.y) * (b.v - a.v) / (b.y - a.y), o.p, 1e-6));
    assert.deepEqual(wide.map((w, i) => (w.fill === 'g' ? i : -1)).filter(i => i >= 0), [7, 8, 9, 10, 11, 12]);
});

test('a normal curve prints the area it shades', () => {
    assert.ok(texts(buildPrims(sample('normal curve with an area'))).includes('0.8944'));
    assert.ok(texts(buildPrims(sample('normal curve with values and z-scores'))).includes('16%'));
    // where the shading stops, read against the numbers on the axis
    const P = buildPrims(sample('normal curve in z-scores')), n = (s) => P.items.find(it => it.t === 'text' && it.s === s).x, xs = P.items.find(it => it.fill === 'gshade').pts.map(p => p[0]);
    close(Math.min(...xs), n('-1'), 1e-6); close(Math.max(...xs), n('2'), 1e-6);
});

test('a tree multiplies along its branches, and its outcomes add to 1', () => {
    const d = sample('tree without replacement'), leaves = leavesOf(d.stages);
    close(leaves.reduce((s, l) => s + l.p[0] / l.p[1], 0), 1);
    for (const l of leaves) assert.ok(texts(buildPrims(d)).includes(`${l.s}  ${l.p[0]}/${l.p[1]}`));
    assert.deepEqual(leavesOf([{ l: 'A', p: '0.3', next: [{ l: 'B', p: '0.5' }] }])[0].p, [3, 20]);
});

test('hatching stays in the regions of a Venn diagram that it names', () => {
    const P = buildPrims(sample('Venn diagram, A or B but not both')), [a, b] = P.items.filter(it => it.t === 'circle'), inside = (c, [x, y]) => Math.hypot(x - c.cx, y - c.cy) < c.r;
    const lines = P.items.filter(it => it.hatch);
    assert.ok(lines.length > 20);
    for (const l of lines) { const m = [(l.pts[0][0] + l.pts[1][0]) / 2, (l.pts[0][1] + l.pts[1][1]) / 2]; assert.notEqual(inside(a, m), inside(b, m)); }
});

test('the median is read off a cumulative frequency polygon where the polygon is', () => {
    const P = buildPrims(sample('cumulative frequency polygon')), num = (s) => P.items.find(it => it.t === 'text' && it.s === s && it.anchor === 'middle').x;
    const read = P.items.find(it => it.dash).pts[2][0];
    close(150 + (read - num('150')) * 25 / (num('175') - num('150')), 160 + 5 * 8 / 11, 1e-6);
});

test('a distribution that contradicts itself is reported', () => {
    const says = (d, re) => assert.match(diagramProblems(d).join('; '), re);
    says({ type: 'prob-bars', dist: { x: [0, 1], p: [0.5, 0.4] } }, /add to 0.9/);
    says({ type: 'density', of: { f: 'poly', c: [0, 1] }, on: [0, 2] }, /is 2, not 1/);
    says({ type: 'normal-curve', shade: [{ from: 0, to: 1.5, label: 'percent' }] }, /whole standard deviations/);
    says({ type: 'tree', stages: [{ l: 'A', p: '1/3' }, { l: 'B', p: '1/3' }] }, /add to 0.66/);
    says({ type: 'venn', labels: ['A', 'B'], regions: { a: 1, ab: 2, b: 3, out: 4 }, total: 11 }, /add to 10/);
    says({ type: 'histogram', bins: [{ label: '', from: 0, to: 5, freq: 1 }, { label: '', to: 5, freq: 1 }] }, /follow on/);
});

test('μ, σ, λ, ω and φ print as letters in the PDF', () => {
    const got = [], doc = new Proxy({}, { get: (_, k) => (k === 'getFont' ? () => ({ fontName: 'helvetica', fontStyle: 'normal' }) : k === 'getTextWidth' ? () => 1 : k === 'internal' ? { scaleFactor: 1, getFontSize: () => 10 } : k === 'getFontSize' ? () => 10 : (...a) => { if (k === 'text') got.push(a[0]); return doc; }) });
    drawSup(doc, 'μσλωφ', 0, 0, 10);
    assert.deepEqual(got, ['m', 's', 'l', 'w', 'f']);
});
