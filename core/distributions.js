// core/distributions.js
// Probability distributions written once as data, for the graph, the table and the answer key.
//
//   discrete:    { x: [0, 1, 2], p: [0.2, 0.5, 0.3] }   or   { f: 'binomial', n: 6, p: 0.3 }
//   continuous:  a function from core/functions.js and the interval it lives on
//   normal:      { mu, sigma } (0 and 1 when left out)
//
// Nothing here draws or touches the DOM.

import { valueAt, integralOf, stationaryOf } from './functions.js';

// ─── Discrete ─────────────────────────────────────────────────────────────────
export function choose(n, r) { let c = 1; for (let i = 1; i <= r; i++) c = c * (n - r + i) / i; return Math.round(c); }
/** Every value and its probability: [{ x, p }]. */
export const outcomesOf = (d) => (d.f === 'binomial'
    ? Array.from({ length: d.n + 1 }, (_, r) => ({ x: r, p: choose(d.n, r) * d.p ** r * (1 - d.p) ** (d.n - r) }))
    : d.x.map((x, i) => ({ x, p: d.p[i] })));
export const meanOf = (d) => outcomesOf(d).reduce((s, o) => s + o.x * o.p, 0);
export const varianceOf = (d) => { const m = meanOf(d); return outcomesOf(d).reduce((s, o) => s + o.p * (o.x - m) ** 2, 0); };
/** P(from ≤ X ≤ to); leave an end out for a tail. */
export const probabilityOf = (d, { from = -Infinity, to = Infinity } = {}) => outcomesOf(d).reduce((s, o) => s + (o.x >= from && o.x <= to ? o.p : 0), 0);

// ─── Normal ───────────────────────────────────────────────────────────────────
/** P(Z ≤ z) for the standard normal distribution, right to 12 figures. */
export function normalBelow(z) {
    if (Math.abs(z) > 8) return z > 0 ? 1 : 0;
    let term = z, sum = z;
    for (let n = 1; n < 200 && Math.abs(term) > 1e-17; n++) { term *= z * z / (2 * n + 1); sum += term; }
    return 0.5 + sum * Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
}
/** P(from < X < to) for a normal distribution; leave an end out for a tail. */
export const normalBetween = ({ from, to, mu = 0, sigma = 1 }) => (to == null ? 1 : normalBelow((to - mu) / sigma)) - (from == null ? 0 : normalBelow((from - mu) / sigma));
/** The value with a proportion p of a normal distribution below it. */
export function normalValue(p, { mu = 0, sigma = 1 } = {}) {
    let lo = -8, hi = 8;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (normalBelow(m) < p) lo = m; else hi = m; }
    return mu + sigma * (lo + hi) / 2;
}
/** The percentages of the 68–95–99.7 rule for each strip one standard deviation wide, from the mean out. */
export const RULE_STRIPS = [34, 13.5, 2.35, 0.15];

// ─── Any density ────────────────────────────────────────────────────────────
/** The total, mean, variance, median and mode of a density on [a, b]. A mode is null when the density is level. */
export function densityFacts(s, a, b) {
    const X = { f: 'poly', c: [0, 1] }, times = (g) => ({ f: 'prod', p: [g, s] });
    const total = integralOf(s, a, b), mean = integralOf(times(X), a, b), variance = integralOf(times({ f: 'square', h: mean }), a, b);
    let lo = a, hi = b;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (integralOf(s, a, m) < total / 2) lo = m; else hi = m; }
    const tops = [a, b, ...stationaryOf(s, a, b).map(p => p.x)].map(x => ({ x, y: valueAt(s, x) })).sort((p, q) => q.y - p.y);
    const flat = Array.from({ length: 9 }, (_, i) => valueAt(s, a + (b - a) * (i + 0.5) / 9)).every((y, _, all) => Math.abs(y - all[0]) < 1e-9);
    return { total, mean, variance, median: (lo + hi) / 2, mode: flat ? null : tops[0].x };
}

// ─── Two variables ──────────────────────────────────────────────────────────
/** The least-squares line y = mx + c through points [[x, y], …], with Pearson's r. */
export function leastSquares(pts) {
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    const sum = (f) => pts.reduce((s, p) => s + f(p[0] - mx, p[1] - my), 0), xx = sum(x => x * x), xy = sum((x, y) => x * y), yy = sum((_, y) => y * y);
    return { m: xy / xx, c: my - xy / xx * mx, r: xy / Math.sqrt(xx * yy) };
}
