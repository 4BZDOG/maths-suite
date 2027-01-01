// renderers/diagramVectors.js
// Vectors in the plane, three-dimensional axes, the complex plane and the unit circle. What each one
// shows is written as vectors, complex numbers or an angle (core/vectors.js) and measured here, so a
// printed length, angle or argument is always the one drawn.

import { poly, path, line, circle, text, fitPrims, ellipsePts } from './diagramKit.js';
import { clipSeg, fmtNum, knockOutGrid, niceStep } from './diagramGrid.js';
import { arrow, arrowHead, dot, hatch, putLabel, labelBoxes } from './diagramMarks.js';
import { plane, piText } from './diagramPlane.js';
import { valueAt } from '../core/functions.js';
import { vectorOf, plus, minus, times, dotOf, lengthOf, angleBetween, projection, argOf, rootsOf, satisfies, isStrict } from '../core/vectors.js';

const round = (v, dp) => fmtNum(Number(v.toFixed(dp)));
const toward = (p, q, d) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) / L * d, p[1] + (q[1] - p[1]) / L * d]; };
const finish = (items) => fitPrims(knockOutGrid(items, labelBoxes(items)), 4);
// A label beside an arrow, clear of everything, tried from its middle outwards.
function beside(items, s, p, q, { spots = [0.5, 0.6, 0.4, 0.7, 0.3, 0.8], ...o } = {}) {
    const n = [q[1] - p[1], p[0] - q[0]], flip = n[1] > 0 ? [-n[0], -n[1]] : n;
    for (const t of spots) if (putLabel(items, s, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], { ways: [flip, [-flip[0], -flip[1]]], gap: 3, reach: 9, need: true, size: 11, bold: true, ...o })) return;
    putLabel(items, s, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], { gap: 4, reach: 40, size: 11, bold: true, ...o });
}
// The arc from direction u to direction v at a point (page units, the shorter way round).
function wedge(at, u, v, r) {
    const a = Math.atan2(u[1], u[0]); let d = Math.atan2(v[1], v[0]) - a;
    while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
    return { pts: ellipsePts(at[0], at[1], r, r, a, a + d, 24), mid: [Math.cos(a + d / 2), Math.sin(a + d / 2)], size: Math.abs(d) };
}

// ─── Vectors in the plane ───────────────────────────────────────────────────
// diagram: { type:'vectors', defs:{ a:[3,1], … },
//            arrows:[{ v:'a + b', from?:'a', label?: text | 'mag', unit?, dash?, color? }]  label defaults to v
//            angles?:[{ of:['a','b'], at?, label?: 'deg' | text }],  shapes?:[['O','a','a + b','b'], …] (dashed outlines)
//            projections?:[{ of:'a', on:'b', label? }],  components?:['a'],  points?:[{ at, label }],
//            north?: true (a compass arrow at the side) | ['O', …] (a north line at each point),  x?, y?  (a window: draws the axes and grid too) }
export function vectorsPrims(d) {
    const { defs, arrows = [], angles = [], shapes = [], projections = [], components = [], points = [] } = d, north = Array.isArray(d.north) ? d.north : [], V = (e) => vectorOf(defs, e);
    const all = [...arrows.flatMap(a => { const f = V(a.from ?? 'O'); return [f, plus(f, V(a.v))]; }), ...shapes.flat().map(V), ...projections.map(p => projection(V(p.of), V(p.on))), ...points.map(p => V(p.at))];
    const lo = [0, 1].map(i => Math.min(...all.map(p => p[i]))), hi = [0, 1].map(i => Math.max(...all.map(p => p[i])));
    const wide = Math.max(hi[0] - lo[0], hi[1] - lo[1], 1e-6) * 0.04, framed = !!d.x;
    const P = plane({ ...d, x: d.x ?? [lo[0] - wide, hi[0] + wide], y: d.y ?? [lo[1] - wide, hi[1] + wide], square: true, W: d.W ?? 210, H: d.H ?? (framed ? 146 : 128) });
    const at = (e) => { const [x, y] = V(e); return [P.X(x), P.Y(y)]; }, items = framed ? [...P.items] : [];
    for (const s of shapes) items.push(poly(s.map(at), { fill: 'none', stroke: 'l', sw: 1.1, dash: true }));
    for (const n of north) { const p = at(n); items.push(line(p, [p[0], p[1] - 34], { stroke: 'l', sw: 1, dash: true }), arrowHead(p, [p[0], p[1] - 38], { size: 6, color: 'l' }), text(p[0], p[1] - 42, 'N', { size: 9 })); }
    if (d.north === true) items.push(...arrow([-22, 38], [-22, 8], { stroke: 'l', sw: 1.3, size: 7 }), text(-22, 4, 'N', { size: 9.5, bold: true }));
    for (const c of components) { const [x, y] = V(c); items.push(...arrow(at('O'), [P.X(x), P.Y(0)], { stroke: 'm', sw: 1.4, dash: true }), ...arrow([P.X(x), P.Y(0)], [P.X(x), P.Y(y)], { stroke: 'm', sw: 1.4, dash: true })); }
    for (const p of projections) {
        const foot = projection(V(p.of), V(p.on)), f = [P.X(foot[0]), P.Y(foot[1])], a = at(p.of), u = toward([0, 0], minus(a, f), 6), w = toward([0, 0], minus(at('O'), f), 6);
        items.push(line(a, f, { stroke: 'l', sw: 1.1, dash: true }), path([plus(f, u), plus(plus(f, u), w), plus(f, w)], { stroke: 'l', sw: 1 }));
    }
    const drawn = arrows.map(a => { const p = at(a.from ?? 'O'), q = minus(plus(V(a.from ?? 'O'), V(a.v)), [0, 0]); return [p, [P.X(q[0]), P.Y(q[1])]]; });
    arrows.forEach((a, i) => items.push(...arrow(...drawn[i], { stroke: a.color ?? 'g', dash: !!a.dash, sw: 2, size: 8 })));
    for (const p of projections) items.push(...arrow(at('O'), at(projection(V(p.of), V(p.on))), { stroke: 'm', sw: 3.4, size: 10 }));
    const arcs = angles.map(a => { const o = a.at == null ? 'O' : a.at, r = angleBetween(...a.of.map(V)) < 32 ? 34 : 20, w = wedge(at(o), ...a.of.map(v => { const [x, y] = V(v); return [x, -y]; }), r); items.push(path(w.pts, { stroke: 'l', sw: 1.3 })); return { a, w, r, p: at(o) }; });
    for (const p of points) items.push(dot(at(p.at), { color: 'l', r: 2.4 }));
    if (framed) items.push(...P.titles());
    for (const { a, w, r, p } of arcs) putLabel(items, a.label === 'deg' || a.label == null ? `${round(angleBetween(...a.of.map(V)), a.dp ?? 0)}°` : a.label, plus(p, times(r, w.mid)), { ways: [w.mid], gap: 2.5, reach: 24, size: 9.5 });
    for (const p of points) putLabel(items, p.label === 'coords' ? `(${V(p.at).map(v => fmtNum(v)).join(', ')})` : p.label, at(p.at), { ways: [[1, -1], [-1, -1], [1, 1], [-1, 1]], size: 10, gap: 4 });
    arrows.forEach((a, i) => { const s = a.label === 'mag' ? `${round(lengthOf(V(a.v)), a.dp ?? 1)}${a.unit ? ` ${a.unit}` : ''}` : a.label ?? a.v; if (s) beside(items, s, ...drawn[i], { color: a.color === 'm' ? 'm' : 'l' }); });
    projections.forEach((p) => { if (p.label) { const f = projection(V(p.of), V(p.on)); beside(items, p.label, at('O'), [P.X(f[0]), P.Y(f[1])], { color: 'm', size: 9.5 }); } });
    if (framed) items.push(...P.number(items));
    return finish(items);
}

// ─── Three dimensions ───────────────────────────────────────────────────────
// diagram: { type:'axes-3d', size:[x, y, z], defs?, numbers?,
//            points?:[{ at, label?: text | 'coords', drop?: true }]   drop: dashed lines down to the axes
//            arrows?:[{ v, from?, label? }],  lines?:[{ through, along, label? }],  box?:[x, y, z],
//            spheres?:[{ c, r }],  shapes?:[[…]],
//            low?:[x, y, z],  how far each axis runs back past O (sizes, not coordinates)
//            paths?:[{ x, y, z, t:[a, b], label? }] }   a curve: functions of t, as in core/functions.js
//   The x-axis comes towards the reader, y runs to the right and z goes up.
const SLANT = [-0.52, 0.4];
export const onPage = ([x, y, z], k = 1) => [k * (y + SLANT[0] * x), k * (SLANT[1] * x - z)];
const SEEN = (() => { const [a, e] = [28, 17].map(v => v * Math.PI / 180); return { to: [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], right: [-Math.sin(a), Math.cos(a), 0], down: [Math.sin(e) * Math.cos(a), Math.sin(e) * Math.sin(a), -Math.cos(e)] }; })();
export function axes3dPrims({ size, defs = {}, numbers = true, points = [], arrows = [], lines = [], box, spheres = [], shapes = [], low = [0, 0, 0], paths = [] }) {
    const V = (e) => (e === 'O' ? [0, 0, 0] : vectorOf(defs, e)), [sx, sy, sz] = size, [lx, ly, lz] = low, k = Math.min(170 / (sy + ly + 0.52 * (sx + lx)), 128 / (sz + lz + 0.4 * (sx + lx)));
    // A curve on a sphere is seen square on, so that the sphere's outline is a true circle and the curve stays inside it.
    const ball = paths.length && spheres[0], P = ball ? (p) => [k * dotOf(p, SEEN.right), k * dotOf(p, SEEN.down)] : (p) => onPage(p, k), items = [], ink = { stroke: 'l', sw: 1.2 };
    [[sx, 0, 0], [0, sy, 0], [0, 0, sz]].forEach((e) => items.push(...arrow([0, 0], P(times(1.1, e)), { ...ink, size: 6 })));
    low.forEach((v, i) => { if (v) items.push(line([0, 0], P([0, 1, 2].map(j => (j === i ? -1.08 * v : 0))), ink)); });
    const step = niceStep(Math.max(...size), 5);
    const ticksOn = (i) => { const out = []; for (let v = step; v <= Math.max(size[i], low[i]) + 1e-9; v += step) { if (v <= size[i] + 1e-9) out.push(v); if (v <= low[i] + 1e-9) out.push(-v); } return out; };
    if (numbers) [0, 1, 2].forEach(i => { for (const v of ticksOn(i)) { const p = P([0, 1, 2].map(j => (j === i ? v : 0))), t = i === 1 ? [0, 2.2] : [2.2, 0]; items.push(line(minus(p, t), plus(p, t), { ...ink, sw: 1 })); } });
    const thin = { stroke: 'l', sw: 1, dash: true, op: 0.75 };
    if (box) { const [a, b, c] = box, q = (i, j, l) => P([i * a, j * b, l * c]); for (const [s, e, hid] of [[[1, 0, 0], [1, 1, 0]], [[0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]]]) items.push(line(q(...s), q(...e), { sw: 1.4, dash: !!hid })); }
    for (const s of spheres) {
        const c = P(s.c), r = s.r * k, flat = ellipsePts(c[0], c[1], r, r * 0.3, 0, 2 * Math.PI, 48);
        items.push(circle(c[0], c[1], r, { fill: 'none', sw: 1.8 }), path(flat.slice(0, 25), { sw: 1.1 }), path(flat.slice(24), { sw: 1.1, dash: true }), dot(c, { r: 2.2, color: 'l' }));
    }
    for (const s of shapes) items.push(poly(s.map(e => P(V(e))), { fill: 'gtint', sw: 1.5 }));
    const curves = paths.map(c => Array.from({ length: 361 }, (_, i) => { const t = c.t[0] + (c.t[1] - c.t[0]) * i / 360; return [c.x, c.y, c.z].map(f => valueAt(f, t)); }));
    for (const c of curves) {
        const behind = (p) => !!ball && dotOf(minus(p, ball.c), SEEN.to) < 0;            // dashed on the far side of a sphere
        for (let i = 0; i < c.length - 1;) { let j = i + 1; while (j < c.length - 1 && behind(c[j]) === behind(c[i])) j++; items.push(path(c.slice(i, j + 1).map(P), behind(c[i]) ? { sw: 1.4, dash: true } : { sw: 2 })); i = j; }
    }
    for (const p of points) if (p.drop) { const [x, y, z] = V(p.at); items.push(line(P([x, y, z]), P([x, y, 0]), thin), line(P([x, y, 0]), P([x, 0, 0]), thin), line(P([x, y, 0]), P([0, y, 0]), thin)); }
    const runs = lines.map(l => { const p = V(l.through), u = V(l.along), ts = [0, 1, 2].filter(i => u[i]).map(i => [(-0.15 * size[i] - p[i]) / u[i], (size[i] * 1.05 - p[i]) / u[i]].sort((a, b) => a - b)); const t0 = Math.max(...ts.map(t => t[0])), t1 = Math.min(...ts.map(t => t[1])); return [P(plus(p, times(t0, u))), P(plus(p, times(t1, u)))]; });
    runs.forEach(([a, b]) => items.push(line(a, b, { sw: 2 })));
    const drawn = arrows.map(a => { const f = V(a.from ?? 'O'); return [P(f), P(plus(f, V(a.v)))]; });
    drawn.forEach(([a, b], i) => items.push(...arrow(a, b, { stroke: arrows[i].color ?? 'g', sw: 2, size: 8, dash: !!arrows[i].dash })));
    for (const p of points) items.push(dot(P(V(p.at)), { color: 'm', r: 2.8 }));
    ['x', 'y', 'z'].forEach((s, i) => { const e = P(times(1.1, [0, 1, 2].map(j => (j === i ? size[i] : 0)))), q = toward(e, [0, 0], -8); items.push(text(q[0], q[1] + 3, s, { size: 10 })); });
    for (const p of points) if (p.label) putLabel(items, p.label === 'coords' ? `(${V(p.at).map(v => fmtNum(v)).join(', ')})` : p.label, P(V(p.at)), { ways: [[1, -1], [-1, -1], [1, 1]], size: 9.5, bold: true, color: 'm', gap: 4.5 });
    arrows.forEach((a, i) => { const s = a.label ?? (typeof a.v === 'string' ? a.v : null); if (s) beside(items, s, ...drawn[i]); });
    paths.forEach((c, i) => { if (c.label) putLabel(items, c.label, P(curves[i][360]), { ways: [[1, 0], [0, -1]], bold: true, color: 'g' }); });
    lines.forEach((l, i) => { if (l.label) beside(items, l.label, runs[i][0], runs[i][1], { size: 10, spots: [0.94, 0.06, 0.85, 0.15] }); });
    if (numbers) [0, 1, 2].forEach(i => { for (const v of ticksOn(i)) putLabel(items, String(v), P([0, 1, 2].map(j => (j === i ? v : 0))), { ways: [i === 1 ? [0, 1] : i ? [-1, 0] : [-1, -0.6]], gap: 4, reach: 3, need: true, clear: 0.8, size: 8 }); });
    return finish(items);
}

// ─── Complex plane ──────────────────────────────────────────────────────────
// diagram: { type:'complex-plane', x, y,
//            points?:[{ z, label?, vector?: true, arg?: true, mod?: true }]   arg and mod print the measured values
//            roots?:{ of: z, n, circle?: true, polygon?: true },
//            loci?:[conditions], region?:[conditions that all hold],   see insideBy() in core/vectors.js
//            numbers?, xStep?, yStep? }
export function complexPlanePrims(d) {
    const { points = [], roots, loci = [], region = [] } = d, P = plane({ xTitle: 'Re', yTitle: 'Im', ...d, square: true, W: d.W ?? 210 }), items = [...P.items];
    const at = ([x, y]) => [P.X(x), P.Y(y)], unit = P.X(1) - P.X(0), z = (px, py) => [P.xMin + px / unit, P.yMax - py / unit];
    items.splice(items.length, 0, ...P.titles().map(t => (t.s === 'Re' ? { ...t, x: P.w + 13 } : t)));
    if (region.length) items.push(...hatch((x, y) => region.every(c => satisfies(c, z(x, y))), P.box, {}));
    const seg = (p, q, o) => { const s = clipSeg(...at(p), ...at(q), 0, 0, P.w, P.h); if (s) items.push(line(...s, o)); };
    for (const c of [...region, ...loci]) {
        const o = { sw: 2, dash: isStrict(c) }, far = 1e3;
        if (c.mod) {
            const ring = ellipsePts(...at(c.mod), c.r * unit, c.r * unit, 0, 2 * Math.PI, 96); let run = [];
            const flush = () => { if (run.length > 1) items.push(path(run, o)); run = []; };
            for (let i = 1; i < ring.length; i++) { const s = clipSeg(...ring[i - 1], ...ring[i], 0, 0, P.w, P.h); if (!s) { flush(); continue; } if (!run.length) run.push(s[0]); run.push(s[1]); }
            flush(); items.push(dot(at(c.mod), { color: 'l', r: 2 }));
        } else if (c.re != null) seg([c.re, -far], [c.re, far], o);
        else if (c.im != null) seg([-far, c.im], [far, c.im], o);
        else if (c.closer) { const m = times(0.5, plus(c.closer, c.than)), u = minus(c.than, c.closer), n = [-u[1], u[0]]; seg(plus(m, times(far, n)), minus(m, times(far, n)), o); items.push(dot(at(c.closer), { color: 'l', r: 2 }), dot(at(c.than), { color: 'l', r: 2 })); }
        else for (const t of c.is != null ? [c.is] : [c.from, c.to]) seg(c.arg, plus(c.arg, times(far, [Math.cos(t), Math.sin(t)])), o);
    }
    for (const c of [...region, ...loci]) if (c.arg) items.push(dot(at(c.arg), { open: true, color: 'g', r: 3 }));   // arg 0 has no value
    const ws = roots ? rootsOf(roots.of, roots.n) : [];
    if (ws.length && roots.circle !== false) items.push(circle(...at([0, 0]), lengthOf(ws[0]) * unit, { fill: 'none', stroke: 'l', sw: 1.1, dash: true }));
    if (roots?.polygon) items.push(poly(ws.map(at), { fill: 'none', sw: 1.6 }));
    for (const p of points) if (p.vector || p.mod || p.arg) items.push(...arrow(at([0, 0]), at(p.z), { sw: 2, size: 8 }));
    const arcs = points.filter(p => p.arg).map((p, i) => { const t = argOf(p.z), r = 15 + 6 * i, pts = ellipsePts(...at([0, 0]), r, r, 0, -t, 24); items.push(path(pts, { stroke: 'm', sw: 1.3 })); return [piText(t), plus(at([0, 0]), [r * Math.cos(t / 2), -r * Math.sin(t / 2)]), [Math.cos(t / 2), -Math.sin(t / 2)]]; });
    for (const q of [...points.filter(p => !(p.vector || p.mod || p.arg)).map(p => p.z), ...ws]) items.push(dot(at(q), { color: 'm' }));
    const o = { size: 10, bold: true, color: 'm', gap: 4.5, clear: 6 };   // the answer key prints these small
    for (const [s, p, w] of arcs) putLabel(items, s, p, { ...o, clear: 1.6, ways: [w], gap: 2, size: 9.5 });
    for (const p of points) {
        if (p.label) putLabel(items, p.label === 'coords' ? complexText(p.z) : p.label, at(p.z), { ...o, ways: [[p.z[0] || 0.5, -p.z[1]]] });
        if (p.mod) beside(items, typeof p.mod === 'string' ? p.mod : round(lengthOf(p.z), 2), at([0, 0]), at(p.z), { size: 9.5 });
    }
    ws.forEach((w, i) => { if (roots.labels) putLabel(items, roots.labels[i], at(w), { ...o, ways: [[w[0], -w[1]]] }); });
    items.push(...P.number(items, 6));
    return finish(items);
}
/** "3 - 2i", "-i", "4". */
export function complexText([x, y]) {
    const i = Math.abs(y) === 1 ? 'i' : `${fmtNum(Math.abs(y))}i`;
    return !y ? fmtNum(x) : !x ? `${y < 0 ? '-' : ''}${i}` : `${fmtNum(x)} ${y < 0 ? '-' : '+'} ${i}`;
}

// ─── Unit circle ──────────────────────────────────────────────────────────────
// diagram: { type:'unit-circle', angle (degrees, any size or sign), rad?: true, label?: text for the angle,
//            related?: true (the triangle to the x-axis and its acute angle), point?: 'exact' | 'trig' | text }
const EXACT = { 0: '0', 30: '1/2', 45: '1/√2', 60: '√3/2', 90: '1' };
/** The acute angle an angle makes with the x-axis, in degrees. */
export const relatedAngle = (deg) => { const t = ((deg % 180) + 180) % 180; return Math.min(t, 180 - t); };
/** sin θ and cos θ written exactly for multiples of 30° and 45°, or null. */
export function exactPoint(deg) {
    const a = relatedAngle(deg), s = EXACT[a], c = EXACT[90 - a], r = deg * Math.PI / 180;
    return s && c ? [Math.cos(r) < -1e-9 ? `-${c}` : c, Math.sin(r) < -1e-9 ? `-${s}` : s] : null;
}
export function unitCirclePrims({ angle, rad = false, label, related = false, point = 'trig' }) {
    const R = 60, t = angle * Math.PI / 180, p = [R * Math.cos(t), -R * Math.sin(t)], ink = { stroke: 'l', sw: 1.2, op: 0.85 }, name = (v) => (rad ? piText(v * Math.PI / 180) : `${fmtNum(v)}°`);
    const items = [line([-R - 12, 0], [R + 14, 0], ink), arrowHead([0, 0], [R + 18, 0], { size: 6, color: 'l' }), line([0, R + 12], [0, -R - 12], ink), arrowHead([0, 0], [0, -R - 16], { size: 6, color: 'l' })];
    const slim = Math.abs(p[1]) > 1 && Math.abs(p[0]) > 1;
    if (related && slim) items.push(poly([[0, 0], p, [p[0], 0]], { fill: 'gtint', stroke: 'none', sw: 0 }), line(p, [p[0], 0], { stroke: 'm', sw: 1.5, dash: true }), path([[p[0] - Math.sign(p[0]) * 6, 0], [p[0] - Math.sign(p[0]) * 6, Math.sign(p[1]) * 6], [p[0], Math.sign(p[1]) * 6]], { stroke: 'l', sw: 1 }));
    items.push(circle(0, 0, R, { fill: 'none', sw: 1.8 }), line([0, 0], p, { sw: 2 }));
    const n = Math.max(1, Math.ceil(Math.abs(angle) / 6)), turn = Array.from({ length: n + 1 }, (_, i) => { const u = t * i / n, r = 14 + 5 * Math.abs(u) / (2 * Math.PI); return [r * Math.cos(u), -r * Math.sin(u)]; });
    if (turn.length > 2) items.push(path(turn, { stroke: 'l', sw: 1.3 }), arrowHead(turn[turn.length - 3], turn[turn.length - 1], { size: 5, color: 'l' }));
    items.push(dot(p, { color: 'm' }), text(R + 24, 3.5, 'x', { size: 10 }), text(0, -R - 20, 'y', { size: 10 }));
    const e = point === 'exact' ? exactPoint(angle) : null, half = Math.min(Math.abs(t), 2 * Math.PI) / 2 * Math.sign(t), room = { x0: -170, x1: 170, y0: -90, y1: 90 };
    putLabel(items, e ? `P(${e.join(', ')})` : point === 'trig' ? `P(cos ${label ?? name(angle)}, sin ${label ?? name(angle)})` : point, p, { ways: [[Math.sign(p[0]) || 1, p[1] / R]], gap: 5, size: 9.5, bold: true, color: 'm', within: room });
    putLabel(items, label ?? name(angle), [19 * Math.cos(half), -19 * Math.sin(half)], { ways: [[Math.cos(half), -Math.sin(half)]], gap: 2, size: 9.5, bold: true });
    if (related && slim) { const w = [Math.sign(p[0]) * Math.cos(relatedAngle(angle) * Math.PI / 360), Math.sign(p[1]) * Math.sin(relatedAngle(angle) * Math.PI / 360)]; if (relatedAngle(angle) !== ((angle % 360) + 360) % 360) putLabel(items, name(relatedAngle(angle)), times(24, w), { ways: [w], gap: 1, size: 8.5, color: 'm' }); }
    for (const [s, x, y, a] of [['1', R + 3, 11, 'start'], ['-1', -R - 3, 11, 'end']]) putLabel(items, s, [x, y - 6], { ways: [[a === 'start' ? 1 : -1, 1]], gap: 3, size: 8.5, reach: 8, need: true });
    return fitPrims(items, 5);
}
