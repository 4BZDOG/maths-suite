// renderers/diagramSolids.js
// Solids with lettered corners, for trigonometry and vectors in three dimensions, and round solids
// joined end to end, for volumes, surface areas and containers that fill.

import { poly, path, line, lbl, fitPrims, ellipsePts, angleSpot, obstaclesOf, notToScale, bboxOf } from './diagramKit.js';
import { fmtNum } from './diagramGrid.js';
import { arrow, arrowHead, besideLine, dot, putLabel } from './diagramMarks.js';
import { angleText, endsOf, segOf, lenText, writeBeside, writeName } from './diagramGeometry.js';
import { ticks } from './diagramFigure.js';
import { minus, plus, times, dotOf, crossOf, lengthOf } from '../core/vectors.js';
import { angleAt, centreOf, distance, radiusOfPart, heightOfPart, heightOfParts } from '../core/figures.js';

const RAD = Math.PI / 180;

// ─── Solids with flat faces ─────────────────────────────────────────────────
// diagram: { type:'solid-figure', pts:{ A:[0, 0, 0], … }, faces:[['A', 'B', 'C', 'D'], …], …, unit?, nts?, essential }
//   pts and faces come from cuboid(), prism(), lyingPrism() or pyramid() in core/figures.js; more points can be
//   added (a midpoint, the foot of a height). Edges at the back are dashed, worked out from the faces.
//   segs     ['AG', { of:'AG', label?, dash?, ticks? }]    lines inside the solid are dashed for you.
//            An edge listed here only takes its label
//   shade    [['A', 'C', 'G']]                              a plane or a triangle to pick out
//   angles   [{ at, from, to, label?, right?: true }]       'deg' and 'min' print the true angle, not the drawn one
//   names    { A:null }   dots ['M']   view { turn, tilt }  degrees; the clearest view is chosen without it
//   Labels are written as on 'geometry'.
export function viewOf({ turn, tilt }) {
    const [a, e] = [turn * RAD, tilt * RAD];
    const to = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], right = [-Math.sin(a), Math.cos(a), 0], up = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)];
    return { to, flat: (p) => [dotOf(p, right), -dotOf(p, up)] };
}
const edgesOf = (faces) => { const m = new Map(); faces.forEach((f, i) => f.forEach((v, j) => { const w = f[(j + 1) % f.length], key = [v, w].sort().join('|'); m.set(key, [...(m.get(key) || []), i]); })); return m; };
const outward = (pts, f, c) => { const n = crossOf(minus(pts[f[1]], pts[f[0]]), minus(pts[f[2]], pts[f[0]])); return dotOf(n, minus(pts[f[0]], c)) < 0 ? times(-1, n) : n; };
const offLine = (p, a, b) => { const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2)) : 0; return Math.hypot(p[0] - a[0] - (b[0] - a[0]) * t, p[1] - a[1] - (b[1] - a[1]) * t); };
/**
 * The view that keeps every corner clearest of the other corners and of the lines it isn't on, with room
 * beside a line that has a label. `clear` is how many pixels the tightest corner has.
 */
export function clearView({ pts, faces, segs = [], view, W = 200, H = 138 }) {
    const names = Object.keys(pts), edges = [...edgesOf(faces).keys()].map(e => e.split('|')), lines = edges.concat(segs.map(s => endsOf(segOf(s).of))), told = segs.map(segOf).filter(s => s.label != null).map(s => endsOf(s.of));
    let best = null;
    for (const turn of view ? [view.turn] : [-66, -72, -60, -54, -78, -84, -48, -40, -30]) for (const tilt of view ? [view.tilt] : [18, 14, 23, 28]) {
        const v = viewOf({ turn, tilt }), at = Object.fromEntries(names.map(n => [n, v.flat(pts[n])])), xy = Object.values(at), span = [0, 1].map(i => Math.max(...xy.map(p => p[i])) - Math.min(...xy.map(p => p[i])));
        const k = Math.min(W / span[0], H / span[1]);
        let clear = 26;                                        // more room than this makes no difference
        names.forEach((n, i) => { for (const m of names.slice(i + 1)) clear = Math.min(clear, k * Math.hypot(at[n][0] - at[m][0], at[n][1] - at[m][1])); });
        for (const n of names) for (const [a, b] of lines) if (n !== a && n !== b && !isOn(pts[n], pts[a], pts[b])) clear = Math.min(clear, 1.6 * k * offLine(at[n], at[a], at[b]));
        const room = Math.min(30, ...told.map(e => k * roomBeside(at[e[0]], at[e[1]], lines.filter(l => !(l.includes(e[0]) && l.includes(e[1]))).map(l => l.map(n => at[n])))));
        const score = clear + 0.8 * room - Math.abs(turn + 66) * 0.12 - Math.abs(tilt - 18) * 0.15;
        if (!best || score > best.score + 1e-9) best = { score, clear, turn, tilt };
    }
    return best;
}
// The widest gap beside a line, on either side, before the next line.
function roomBeside(p, q, lines) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / L, (p[0] - q[0]) / L];
    return Math.max(...[0.35, 0.5, 0.65].flatMap(t => [1, -1].map(side => {
        const o = p.map((x, i) => x + (q[i] - x) * t);
        return Math.min(1e3, ...lines.map(([a, b]) => {        // along the normal from o to the line ab
            const u = [b[0] - a[0], b[1] - a[1]], d = n[0] * u[1] - n[1] * u[0], w = [a[0] - o[0], a[1] - o[1]];
            if (Math.abs(d) < 1e-9) return 1e3;
            const far = side * (w[0] * u[1] - w[1] * u[0]) / d, on = (w[0] * n[1] - w[1] * n[0]) / d;
            return far > 1e-6 && on >= 0 && on <= 1 ? far : 1e3;
        }));
    })));
}
const isOn = (p, a, b) => Math.abs(distance(p, a) + distance(p, b) - distance(a, b)) < 1e-6;

export function solidFigurePrims(d) {
    const { pts, faces, shade = [], angles = [], names = {}, dots = [], unit = '', W = 200, H = 138 } = d, segs = (d.segs || []).map(segOf);
    const v = viewOf(clearView(d)), raw = Object.fromEntries(Object.entries(pts).map(([n, p]) => [n, v.flat(p)])), xy = Object.values(raw), lo = [0, 1].map(i => Math.min(...xy.map(p => p[i]))), hi = [0, 1].map(i => Math.max(...xy.map(p => p[i])));
    const k = Math.min(W / (hi[0] - lo[0]), H / (hi[1] - lo[1])), flat = (p) => v.flat(p).map((x, i) => (x - lo[i]) * k), at = (n) => flat(pts[n]);
    const c = centreOf(pts, faces), seen = faces.map(f => dotOf(outward(pts, f, c), v.to) > 1e-9), items = [], back = { dash: true, sw: 1.3, op: 0.85 };
    const inFace = (f, p) => Math.abs(dotOf(outward(pts, f, c), minus(p, pts[f[0]]))) < 1e-6 * lengthOf(outward(pts, f, c)) * Math.max(1, lengthOf(minus(p, pts[f[0]])));
    faces.forEach((f, i) => { if (seen[i]) items.push(poly(f.map(at), { fill: 'tint', stroke: 'none', sw: 0 })); });
    for (const s of shade) items.push(poly(s.map(at), { fill: 'gshade', stroke: 'none', sw: 0 }));
    const edges = edgesOf(faces), lines = [];
    for (const [key, on] of edges) lines.push([key.split('|'), !on.some(i => seen[i])]);
    for (const s of segs) {
        const [a, b] = endsOf(s.of);
        if (!edges.has([a, b].sort().join('|')) && !lines.some(([e]) => isOn(pts[a], pts[e[0]], pts[e[1]]) && isOn(pts[b], pts[e[0]], pts[e[1]]))) lines.push([[a, b], s.dash ?? !faces.some((f, i) => seen[i] && inFace(f, pts[a]) && inFace(f, pts[b]))]);
    }
    for (const [[a, b], hidden] of lines) if (hidden) items.push(line(at(a), at(b), back));
    for (const [[a, b], hidden] of lines) if (!hidden) items.push(line(at(a), at(b), { sw: 1.8 }));
    for (const s of segs) if (s.ticks) items.push(...ticks(...endsOf(s.of).map(at), s.ticks));
    // ── angles, marked on the page between the drawn arms
    const size = Math.max(...Object.values(pts).map(p => distance(p, c)));
    const marks = angles.map(a => {
        const V = pts[a.at], u = [a.from, a.to].map(n => { const w = minus(pts[n], V); return times(1 / lengthOf(w), w); });
        if (a.right) { const s = size * 0.13; items.push(path([plus(V, times(s, u[0])), plus(V, times(s, plus(u[0], u[1]))), plus(V, times(s, u[1]))].map(flat), { sw: 1.3 })); return null; }
        const O = flat(V), r = 17 + 6 * angles.filter(b => b.at === a.at && !b.right).indexOf(a), dir = u.map(w => { const p = flat(plus(V, w)); return Math.atan2(p[1] - O[1], p[0] - O[0]); });
        let da = dir[1] - dir[0]; while (da > Math.PI) da -= 2 * Math.PI; while (da <= -Math.PI) da += 2 * Math.PI;
        items.push(path(ellipsePts(O[0], O[1], r, r, dir[0], dir[0] + da, 20), { sw: 1.3 }));
        return { O, p: at(a.from), q: at(a.to), r, s: angleText(angleAt(V, pts[a.from], pts[a.to]), a), m: dir[0] + da / 2 };
    });
    for (const n of dots) items.push(dot(at(n), { color: 'l', r: 2.3 }));
    for (const m of marks) if (m) {
        const missing = m.s === '?', z = missing ? 12.5 : 10, spot = angleSpot(m.O, m.p, m.q, m.s, { sizes: [z, z - 1], arcR: m.r, ob: obstaclesOf(items), reach: 60 });
        if (spot) items.push(lbl(spot.x, spot.y, m.s, { missing, size: spot.size }));
        else putLabel(items, m.s, [m.O[0] + m.r * Math.cos(m.m), m.O[1] + m.r * Math.sin(m.m)], { ways: [[Math.cos(m.m), Math.sin(m.m)]], gap: 3, size: z, ...(missing && { color: 'm', bold: true }) });
    }
    const mid = flat(c);
    for (const n of Object.keys(pts)) {
        const s = n in names ? names[n] : n; if (s == null) continue;
        const p = at(n), out = [p[0] - mid[0], p[1] - mid[1]];
        writeName(items, s, p, [Math.hypot(...out) < 4 ? [0.5, 1] : out]);
    }
    for (const s of segs) if (s.label != null) {
        const [a, b] = endsOf(s.of);
        writeBeside(items, s.label === 'len' ? lenText(distance(pts[a], pts[b]), unit, s.dp) : s.label, besideLine(at(a), at(b), mid));
    }
    if (d.nts) { const b = bboxOf(items); items.push(notToScale(b.x0, b.y1 + 11)); }
    return fitPrims(items, 6);
}

// ─── Round solids joined end to end ─────────────────────────────────────────
// diagram: { type:'round-solid', parts:[…], unit?, lying?: true, water?: { depth, label? }, total?: true | text, nts?, essential }
//   parts, from the bottom up: see core/figures.js. Each prints its measurements; show:{ r | d | h | top: text }
//   writes another label ('?' to find, 'h', null for none). lying turns the solid on its side, the bottom to
//   the left. water fills it to a depth. total measures the whole height.
export function roundSolidPrims({ parts, unit = '', lying = false, water, total, nts = false, W = 150, H = 128 }) {
    const tall = heightOfParts(parts), ends = parts.map(p => [radiusOfPart(p, 0), radiusOfPart(p, heightOfPart(p))]), wide = 2 * Math.max(...ends.flat()), flat = 0.26;
    const k = Math.min(H / (tall + wide * flat), W / wide), T = ([x, y]) => (lying ? [-y, x] : [x, y]);   // the axis runs up the page, or to the right
    const items = [], ink = { sw: 1.8 }, back = { dash: true, sw: 1.2, op: 0.8 }, half = wide / 2 * k;
    const ring = (z, r, a0, a1) => ellipsePts(0, -z * k, r * k, r * k * flat, a0, a1, 40).map(T), front = (z, r) => ring(z, r, 0, Math.PI), rear = (z, r) => ring(z, r, Math.PI, 2 * Math.PI);
    const text1 = (v) => `${fmtNum(v)}${unit ? ` ${unit}` : ''}`, base = parts.map((_, i) => heightOfParts(parts.slice(0, i)));
    // the outline of a part, left or right, up to a height above its own base
    const edge = (i, side, to = Infinity) => {
        const p = parts[i], h = Math.min(to, heightOfPart(p)), n = p.kind === 'hemisphere' ? 40 : 1;
        return Array.from({ length: n + 1 }, (_, j) => { const z = p.kind === 'hemisphere' ? h * (p.down ? 1 - Math.cos(j / n * Math.PI / 2) : Math.sin(j / n * Math.PI / 2)) : h * j / n; return T([side * radiusOfPart(p, z) * k, -(base[i] + z) * k]); });
    };
    if (water) {
        const wet = parts.map((_, i) => i).filter(i => base[i] < water.depth - 1e-9), r = radiusAt(parts, water.depth), side = (s) => wet.flatMap(i => edge(i, s, water.depth - base[i]));
        items.push(poly([...side(-1), ...rear(water.depth, r), ...side(1).reverse(), ...front(0, ends[0][0])], { fill: 'gtint', stroke: 'none', sw: 0 }), path(front(water.depth, r), { sw: 1.3 }), path(rear(water.depth, r), { sw: 1.3 }));
    }
    parts.forEach((_, i) => items.push(path(edge(i, -1), ink), path(edge(i, 1), ink)));
    // Rims, seen from above: the front half of each shows. The back half shows on the top, and on a ledge
    // except where the part standing on it hides it.
    for (let j = 0; j <= parts.length; j++) {
        const z = base[j] ?? tall, under = j ? ends[j - 1][1] : 0, over = j < parts.length ? ends[j][0] : 0;
        for (const r of new Set([under, over].filter(v => v > 1e-9))) {
            items.push(path(front(z, r), { sw: 1.5 }));
            if (r > over + 1e-9) {                                                      // the top of a part, or a ledge
                const a = over ? Math.acos(Math.min(1, over / r)) : 0;
                if (!over) items.push(path(rear(z, r), { sw: 1.5 }));
                else items.push(path(ring(z, r, Math.PI, Math.PI + a), { sw: 1.5 }), path(ring(z, r, 2 * Math.PI - a, 2 * Math.PI), { sw: 1.5 }));
            } else items.push(path(rear(z, r), back));
        }
    }
    // ── measurements: heights beside the solid; a radius under it, over it, or across the rim it belongs to
    const thin = { stroke: 'l', sw: 1, op: 0.85, size: 5 }, notes = [];
    const span = (a, b, s, out) => { if (s == null) return; const [p, q] = [T(a), T(b)]; items.push(...arrow(p, q, thin), arrowHead(q, p, { size: 5, color: 'l' })); notes.push([s, [{ at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], out: T(out) }]]); };
    const across = (z, r, key, s, out) => {                                              // out: −1 above, 1 below, 0 on the rim
        const y = -z * k, off = y + out * (r * k * flat + 12), from = key === 'd' ? -r * k : 0;
        if (s == null) return;
        if (key !== 'd') items.push(dot(T([0, y]), { color: 'l', r: 1.8 }));
        if (out) { if (key !== 'd') items.push(line(T([0, y]), T([0, off]), { ...back, stroke: 'l', sw: 1 })); return span([from, off], [r * k, off], s, [0, out]); }
        items.push(line(T([from, y]), T([r * k, y]), { stroke: 'l', sw: 1.2, dash: true }));
        notes.push([s, [-1, 1].flatMap(w => [0.5, 0.35, 0.65].map(t => ({ at: T([from + (r * k - from) * t, y]), out: T([0, w]) })))]);
    };
    parts.forEach((p, i) => {
        const h = heightOfPart(p), hi = ends[i][1], key = p.d != null ? 'd' : 'r', r = p.r ?? p.d / 2, given = (n, v) => (p.show && n in p.show ? p.show[n] : text1(v)), up = !p.down, last = i === parts.length - 1;
        if (p.kind !== 'hemisphere') span([half + 14, -base[i] * k], [half + 14, -(base[i] + h) * k], given('h', h), [1, 0]);
        // a radius the part shares with the one below is printed once
        const same = i && Math.abs(r - ends[i - 1][1]) < 1e-9 && !(p.show && key in p.show);
        if (!same) {
            const z = up ? base[i] : base[i] + h, onTop = last && (p.down || p.kind === 'cylinder' && i > 0);
            across(onTop ? tall : z, r, key, given(key, p[key]), onTop ? -1 : i === 0 && up && p.kind !== 'hemisphere' ? 1 : 0);
        }
        if (p.kind === 'frustum' && hi > 1e-9 && (last || p.show && 'top' in p.show || Math.abs((ends[i + 1]?.[0] ?? 0) - hi) > 1e-9)) across(base[i] + h, hi, 'r', given('top', hi), last ? -1 : 0);
    });
    if (total) { const x = half + (parts.every(p => p.kind === 'hemisphere' || p.show?.h === null) ? 14 : lying ? 34 : 52); span([x, 0], [x, -tall * k], total === true ? text1(tall) : total, [1, 0]); }
    if (water && water.label !== null) span([-half - 14, 0], [-half - 14, -water.depth * k], water.label ?? text1(water.depth), [-1, 0]);
    for (const [s, spots] of notes) writeBeside(items, s, spots);
    if (nts) { const b = bboxOf(items); items.push(notToScale(b.x0, b.y1 + 11)); }
    return fitPrims(items, 6);
}
export function radiusAt(parts, z) {
    let at = 0;
    for (const p of parts) { const h = heightOfPart(p); if (z <= at + h + 1e-9) return radiusOfPart(p, Math.max(0, Math.min(h, z - at))); at += h; }
    return 0;
}
