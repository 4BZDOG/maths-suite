// renderers/diagramStats.js
// Distributions for the senior courses: the normal curve, any density and its cumulative function,
// discrete distributions as columns, and trees of three or more stages. Every area, height and
// product comes from core/distributions.js, the module the answer key uses.

import { poly, path, line, circle, text, fitPrims, centreBase } from './diagramKit.js';
import { niceStep, fmtNum, knockOutGrid } from './diagramGrid.js';
import { arrowHead, doubleArrow, hatch, putLabel, labelBoxes } from './diagramMarks.js';
import { curvesPrims, insidePoly } from './diagramPlane.js';
import { valueAt } from '../core/functions.js';
import { outcomesOf, meanOf, normalBetween, RULE_STRIPS, densityFacts } from '../core/distributions.js';

const tidy = (v) => fmtNum(Math.round(v * 1e6) / 1e6);

// ─── Normal curve ─────────────────────────────────────────────────────────────
// diagram: { type:'normal-curve', mu?, sigma?,       values on the axis; z-scores when both are left out
//            shade?: [{ from?, to?, hatch?, label? }]  in the axis's own units; a missing end is a tail;
//                      label: 'percent' (the 68–95–99.7 rule's figure) | 'area' (four places) | any text
//            marks?: [value | { at, label }],         named values in place of every standard deviation
//            both?: true,                             prints z-scores under the values
//            rule?: true | 'strips',                  brackets for 68, 95 and 99.7%, or a % in every strip
//            title? }
export function normalCurvePrims({ mu = 0, sigma = 1, shade = [], marks, both = false, rule = false, title, W = 270, H = 104 }) {
    const span = 3.6, X = (z) => (z + span) / (2 * span) * W, Y = (z) => H - H * 0.94 * Math.exp(-z * z / 2), zOf = (v) => (v - mu) / sigma;
    const curve = (a, b) => Array.from({ length: 61 }, (_, i) => { const z = a + (b - a) * i / 60; return [X(z), Y(z)]; });
    const items = [], ink = { stroke: 'l', sw: 1.2, op: 0.85 };
    for (const s of shade) {
        const a = Math.max(-span, s.from == null ? -span : zOf(s.from)), b = Math.min(span, s.to == null ? span : zOf(s.to));
        const pts = [[X(a), H], ...curve(a, b), [X(b), H]];
        if (s.hatch) items.push(...hatch((x, y) => insidePoly(pts, x, y), { x0: 0, y0: 0, x1: W, y1: H }, { lean: s.lean ?? 1 }));
        else items.push(poly(pts, { fill: 'gshade', stroke: 'none', sw: 0 }));
        for (const [end, z] of [[s.from, a], [s.to, b]]) if (end != null) items.push(line([X(z), H], [X(z), Y(z)], { sw: 1.4 }));
    }
    if (rule === 'strips') for (let z = -3; z <= 3; z++) items.push(line([X(z), H], [X(z), Y(z)], { ...ink, sw: 0.9, op: 0.6 }));
    items.push(path(curve(-span, span), { sw: 2 }), line([0, H], [W, H], ink));
    // On a z-axis, the edge of a shaded region that is not a whole number is marked in place of its neighbour.
    const zMarks = () => {
        const edges = mu === 0 && sigma === 1 ? [...new Set(shade.flatMap(s => [s.from, s.to]))].filter(z => z != null && !Number.isInteger(z) && Math.abs(z) < span) : [];
        return [...[-3, -2, -1, 0, 1, 2, 3].filter(z => !edges.some(e => Math.abs(e - z) < 0.75)).map(z => mu + z * sigma), ...edges].map(at => ({ at }));
    };
    const named = marks ? marks.map(m => (typeof m === 'object' ? m : { at: m })) : zMarks();
    for (const m of named) {
        const x = X(zOf(m.at));
        items.push(line([x, H - 2.5], [x, H + 2.5], ink), text(x, H + 13, m.label ?? tidy(m.at), { size: 9 }));
        if (both) items.push(text(x, H + 26, tidy(zOf(m.at)), { size: 9, op: 0.8 }));
    }
    if (both) items.push(text(-6, H + 13, title ?? 'x', { size: 9, anchor: 'end', bold: true }), text(-6, H + 26, 'z', { size: 9, anchor: 'end', bold: true }));
    else if (title) items.push(text(W / 2, H + 26, title, { size: 9.5 }));
    else if (mu === 0 && sigma === 1) items.push(text(W + 5, H + 4, 'z', { size: 10, bold: true, anchor: 'start' }));
    if (rule === 'strips') RULE_STRIPS.forEach((p, i) => { for (const sgn of [-1, 1]) {
        const z = sgn * (i + 0.5), low = i > 1;
        items.push(text(X(low ? sgn * (i === 2 ? 2.5 : 3.35) : z), low ? Y(sgn * i) - (i === 2 ? 6 : 14) : H - (i ? 8 : 22), `${p}%`, { size: i ? 8.5 : 10, bold: true }));
    } });
    if (rule === true) [[1, '68%'], [2, '95%'], [3, '99.7%']].forEach(([z, s], i) => {
        const y = H + 24 + (both ? 13 : 0) + i * 14, half = s.length * 2.6 + 4;
        items.push(...doubleArrow([X(-z), y], [X(z), y], { stroke: 'l', sw: 1, size: 5 }).map(it => (it.t === 'path' ? null : it)).filter(Boolean),
            line([X(-z) + 4, y], [X(0) - half, y], { stroke: 'l', sw: 1 }), line([X(0) + half, y], [X(z) - 4, y], { stroke: 'l', sw: 1 }), text(X(0), y + centreBase(9.5), s, { size: 9.5, bold: true }));
    });
    for (const s of shade) if (s.label) {
        const a = Math.max(-span, s.from == null ? -span : zOf(s.from)), b = Math.min(span, s.to == null ? span : zOf(s.to)), z = a <= 0 && b >= 0 ? (a + b) / 2 * 0.6 : a > 0 ? a + Math.min(0.35, (b - a) / 2) : b - Math.min(0.35, (b - a) / 2);
        const p = normalBetween({ ...s, mu, sigma }), str = s.label === 'area' ? p.toFixed(4) : s.label === 'percent' ? `${rulePercent(s, mu, sigma)}%` : s.label;
        putLabel(items, str, a <= 0 && b >= 0 ? [X(z), H - (H - Y(z)) * 0.42] : [X(z), Y(z)], { ways: [[Math.sign(z) || 1, -1], [0, -1]], gap: a <= 0 && b >= 0 ? 0 : 6, clear: 1, bold: true, size: str === '?' ? 13 : 10, color: 'm' });
    }
    return fitPrims(knockOutGrid(items, labelBoxes(items)), 5);
}
/** The 68–95–99.7 rule's percentage between two values that are whole standard deviations from the mean, or null. */
export function rulePercent({ from, to }, mu = 0, sigma = 1) {
    const z = (v, tail) => (v == null ? tail : Math.round((v - mu) / sigma * 1e9) / 1e9), a = z(from, -4), b = z(to, 4);
    if (![a, b].every(v => Number.isInteger(v) && Math.abs(v) <= 4)) return null;
    let sum = 0;
    for (let k = a; k < b; k++) sum += RULE_STRIPS[k >= 0 ? k : -k - 1];
    return Math.round(sum * 100) / 100;
}

// ─── Density and cumulative functions ───────────────────────────────────────
// diagram: { type:'density', of: a function, on:[a, b], cumulative?: true, shade?:[{ from?, to?, hatch? }],
//            marks?: ['mean' | 'median' | 'mode' | { at, label? }], view?:[from, to], xTitle?, yTitle?, xStep?, yStep? }
//   The curve lies on the axis outside [a, b]. A cumulative function rises to 1 and stays there.
export const densityWindow = ({ of, on: [a, b], cumulative, view }) => {
    const x = view ?? [Math.min(0, a - (b - a) * 0.12), b + (b - a) * 0.15];
    const top = cumulative ? 1 : Math.max(...Array.from({ length: 201 }, (_, i) => valueAt(of, a + (b - a) * i / 200)).filter(Number.isFinite));
    const st = niceStep(top, 4);
    return { x, y: [0, cumulative ? 1.2 : Math.ceil(top / st - 1e-9) * st + st * 0.4] };
};
export function densityPrims(d) {
    const { of, on: [a, b], cumulative, shade = [], marks = [], xTitle = 'x', yTitle, xStep, yStep } = d, { x, y } = densityWindow(d);
    const shown = cumulative ? { f: 'integral-of', p: of, from: a } : of, flat = (c, from, to) => ({ f: 'poly', c: [c], from, to });
    const facts = marks.some(m => typeof m === 'string') ? densityFacts(of, a, b) : null, end = (at, to) => ({ from: [at, 0], to: [at, to], solid: true });
    return curvesPrims({ type: 'curves', x, y, xStep, yStep, xTitle, yTitle: yTitle ?? (cumulative ? 'F(x)' : 'f(x)'), H: 128,
        curves: [{ ...shown, from: a, to: b }, ...(x[0] < a ? [flat(0, x[0], a)] : []), ...(x[1] > b ? [flat(cumulative ? 1 : 0, b, x[1])] : [])],
        shade: shade.map(s => ({ on: 0, x: [s.from ?? a, s.to ?? b], hatch: s.hatch })),
        lines: [...(cumulative ? [{ y: 1 }] : [a, b].filter(v => valueAt(of, v) > 1e-9 && v !== 0).map(v => ({ ...end(v, valueAt(of, v)), solid: false }))),
            ...marks.map(m => { const at = typeof m === 'string' ? facts[m] : m.at; return cumulative ? { from: [at, 0], to: [at, valueAt(shown, at)] } : { from: [at, 0], to: [at, valueAt(of, at)], label: typeof m === 'string' ? m : m.label, at: 0.5 }; })],
    });
}

// ─── Discrete distribution ──────────────────────────────────────────────────
// diagram: { type:'prob-bars', dist, shade?:{ from?, to? }, values?: true (prints each probability),
//            hide?: [x values printed as "?"], mean?: true (a pointer under the mean), xTitle?, yTitle? }
export function probBarsPrims({ dist, shade, values = false, hide = [], mean = false, xTitle = 'x', yTitle = 'P(X = x)' }) {
    const all = outcomesOf(dist), top = Math.max(...all.map(o => o.p)), st = niceStep(top, 5), yTop = Math.ceil(top / st - 1e-9) * st, H = 108;
    const xs = all.map(o => o.x), lo = Math.min(...xs), hi = Math.max(...xs), least = Math.min(...xs.slice(1).map((x, i) => x - xs[i]), hi - lo || 1);
    const slot = Math.min(34, 260 / ((hi - lo) / least + 1)), X = (v) => slot / 2 + (v - lo) / least * slot, W = X(hi) + slot / 2, Y = (p) => H - p / yTop * H, half = slot * 0.36;
    const items = [];
    for (let i = 0; i * st <= yTop + 1e-9; i++) items.push(line([0, Y(i * st)], [W, Y(i * st)], { stroke: 'f', sw: 0.8 }), text(-5, Y(i * st) + 3, tidy(i * st), { size: 8.5, anchor: 'end', op: 0.85 }));
    const every = Math.ceil(16 / slot);
    all.forEach((o, i) => {
        const on = shade && o.x >= (shade.from ?? -Infinity) && o.x <= (shade.to ?? Infinity), q = hide.includes(o.x), box = [[X(o.x) - half, Y(o.p)], [X(o.x) + half, Y(o.p)], [X(o.x) + half, H], [X(o.x) - half, H]];
        if (o.p > 0 && !q) items.push(poly(box, { fill: on ? 'g' : 'gtint', stroke: 'g', sw: 1.3 }));
        if (i % every === 0) items.push(text(X(o.x), H + 12, tidy(o.x), { size: 9 }));
        if (q) items.push(text(X(o.x), H - 8, '?', { size: 13, color: 'm', bold: true }));
        else if (values) items.push(text(X(o.x), Y(o.p) - 4, tidy(Math.round(o.p * 1e3) / 1e3), { size: Math.min(8.5, slot * 0.29), bold: true }));
    });
    items.push(path([[0, -4], [0, H], [W, H]], { stroke: 'l', sw: 1.4, op: 0.85 }), text(-4, values && top > yTop * 0.9 ? -19 : -11, yTitle, { size: 9.5, anchor: 'start' }), text(W / 2, H + 25, xTitle, { size: 9.5 }));
    if (mean) { const m = X(meanOf(dist)); items.push(arrowHead([m, H + 40], [m, H + 30], { size: 9, color: 'm' }), text(m, H + 49, 'mean', { size: 9, color: 'm', bold: true })); }
    return fitPrims(knockOutGrid(items, labelBoxes(items)), 5);
}

// ─── Trees of any depth ───────────────────────────────────────────────────────
// diagram: { type:'tree', stages:[{ l, p, next:[…] }], products?: true }
//   products multiplies along each branch and prints the result beside the outcome.
const fractionOf = (s) => { const m = String(s).match(/^(\d+)\/(\d+)$/); if (m) return [+m[1], +m[2]]; const v = String(s).match(/^(\d*)\.?(\d*)$/); return v && s !== '' ? [Number(v[1] + v[2]), 10 ** v[2].length] : null; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** The chance of each outcome of a staged tree: [{ s, p: [top, bottom] | null }]. */
export const leavesOf = (stages, s = '', p = [1, 1]) => stages.flatMap(b => {
    const f = fractionOf(b.p), q = f && p && [f[0] * p[0], f[1] * p[1]], here = s + b.l;
    return b.next ? leavesOf(b.next, here, q) : [{ s: here, p: q && [q[0] / gcd(...q), q[1] / gcd(...q)] }];
});
export function deepTreePrims({ stages, products = false }) {
    const leaves = leavesOf(stages), dy = Math.min(26, 168 / leaves.length), R = Math.min(10, dy * 0.42), depth = (b) => 1 + Math.max(0, ...(b.next || []).map(depth)), D = Math.max(...stages.map(depth));
    const gap = Math.min(110, 250 / D), items = [], names = []; let n = 0;
    const walk = (list, level) => list.map(b => {
        const kids = b.next ? walk(b.next, level + 1) : null, y = kids ? (kids[0].y + kids[kids.length - 1].y) / 2 : n++ * dy, x = level * gap;
        for (const k of kids || []) edge([x, y], [x + gap, k.y], k.b.p, R);
        items.push(circle(x, y, R, { fill: 'gtint', sw: 1.4 }), text(x, y + centreBase(9.5), b.l, { size: 9.5, bold: true }));
        return { b, y };
    });
    const edge = (a, b, p, r) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        items.push(line([a[0] + u[0] * r, a[1] + u[1] * r], [b[0] - u[0] * R, b[1] - u[1] * R], { sw: 1.4 }));
        names.push([p, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u]);
    };
    const first = walk(stages, 1), y0 = (first[0].y + first[first.length - 1].y) / 2;
    for (const k of first) edge([0, y0], [gap, k.y], k.b.p, 3);
    items.push(circle(0, y0, 3.2, { fill: 'g', stroke: 'g', sw: 0 }));
    for (const [p, at, u] of names) putLabel(items, p, at, { ways: u[1] > 0.02 ? [[0, 1], [-0.4, 1]] : [[0, -1], [-0.4, -1]], gap: 2, clear: 0.8, reach: 12, size: 8.5, bold: p === '?', color: p === '?' ? 'm' : 'l' });
    leaves.forEach((o, i) => items.push(text(D * gap + R + 7, i * dy + centreBase(9.5), products && o.p ? `${o.s}  ${o.p[0]}/${o.p[1]}` : o.s, { anchor: 'start', size: 9.5 })));
    return fitPrims(items, 6);
}
