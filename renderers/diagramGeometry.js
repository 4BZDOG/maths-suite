// renderers/diagramGeometry.js
// Figures drawn from measured points, as senior exams draw them: triangles, polygons, circles, arcs,
// shaded regions, bearings and dimension lines in one drawing.
//
// diagram: { type:'geometry', pts:{ A:[0, 0], B:[8, 0], … }, …, unit?, nts?, essential }
//   pts      real measurements with y up the page; core/figures.js works them out from sides and angles
//   shapes   [[ 'A', 'B', ['O', 'P', 'Q'], 'C' ]]    outlines, tinted. ['O', 'P', 'Q'] is an arc about O
//            from P round to Q, anticlockwise; ['O', 'P', 'Q', -1] goes clockwise
//   segs     ['AB', { of:'AB', label?, dash?, ticks?: 1, arrows?: 1 }]    ['P1', 'P2'] joins longer names
//   circles  [{ c:'O', r } | { c:'O', to:'A' }]
//   arcs     [{ of:['O', 'P', 'Q'], label?, dash? }]
//   shade    [{ in:[shape, …], out?:[shape, …] }]    hatches what is in all of `in` and none of `out`.
//            { c:'O', to:'A' } or { c, r } is a whole circle there
//   angles   [{ at:'A', from:'B', to:'C', label?, right?: true, turn?: 1 | -1 }]    from or to: 'N' is due
//            north. turn goes from `from` round to `to` anticlockwise (1) or clockwise (-1, a bearing),
//            so it can pass 180°; without it the smaller angle is marked
//   dims     [{ of:'AB', label?, off?: 14 }]         a dimension line beside AB; a negative `off` changes sides
//   north    ['A', …]                                a north line at each point
//   names    { A:'P', B:null }                       another name for a point, or none; centres get a dot
//   dots     ['M', …]
// Labels: 'len' and 'deg' print the measured length and angle ('min' an angle in degrees and minutes), '?'
//   the one to find, anything else as it is ('x', '2x + 1'). dp sets decimal places. A length or an angle typed as a number is checked against
//   the drawing by diagramProblems(), unless nts:true prints "Not to scale".

import { poly, path, line, circle, text, lbl, fitPrims, ellipsePts, angleSpot, obstaclesOf, notToScale, bboxOf } from './diagramKit.js';
import { fmtNum } from './diagramGrid.js';
import { arrow, arrowHead, besideLine, dot, hatch, putBeside, putLabel } from './diagramMarks.js';
import { insidePoly } from './diagramPlane.js';
import { ticks, arrows } from './diagramFigure.js';
import { degMin } from '../core/figures.js';

const RAD = Math.PI / 180;
export const endsOf = (of) => (Array.isArray(of) ? of : [...of]);
export const segOf = (s) => (typeof s === 'string' || Array.isArray(s) ? { of: s } : s);
const dirDeg = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD;
/** The angle turned through at a vertex, in degrees: with `turn`, 0 to 360 that way round. */
export function angleSize(d, { at, from, to, turn }) {
    const way = (n) => (n === 'N' && !d.pts.N ? 90 : dirDeg(d.pts[at], d.pts[n])), diff = way(to) - way(from), mod = (v) => ((v % 360) + 360) % 360;
    return turn ? mod(turn * diff) : Math.min(mod(diff), mod(-diff));
}
/** The points round an outline, with its arcs, in real units. */
export function outlineOf(d, shape) {
    if (!Array.isArray(shape)) { const c = d.pts[shape.c], r = shape.r ?? Math.hypot(d.pts[shape.to][0] - c[0], d.pts[shape.to][1] - c[1]); return ellipsePts(c[0], c[1], r, r, 0, 2 * Math.PI, 72).slice(0, -1); }
    return shape.flatMap(s => (Array.isArray(s) ? arcPts(d, s) : [d.pts[s]]));
}
export function arcPts(d, [c, from, to, way = 1]) {
    const O = d.pts[c], r = Math.hypot(d.pts[from][0] - O[0], d.pts[from][1] - O[1]), a = dirDeg(O, d.pts[from]);
    let turn = (((dirDeg(O, d.pts[to]) - a) * way % 360) + 360) % 360; if (turn < 1e-6) turn = 360;
    return ellipsePts(O[0], O[1], r, r, a * RAD, (a + way * turn) * RAD, Math.max(8, Math.ceil(turn / 5)));
}
export const lenText = (v, unit, dp = 1) => `${fmtNum(Number(v.toFixed(dp)))}${unit ? ` ${unit}` : ''}`;

/** An angle's label: its size to the nearest degree ('deg'), or to the nearest minute ('min'), or the text given. */
export const angleText = (size, { label = 'deg', dp = 0 }) => (label === 'deg' ? `${fmtNum(Number(size.toFixed(dp)))}°` : label === 'min' ? degMin(size) : label);

export function geometryPrims(d) {
    let { W = 215, H = 132 } = d, p = drawn(d, W, H);
    // north lines, dimensions and names stand outside the figure, so a tall one is drawn smaller to make room
    for (let i = 0; i < 5 && (p.w > 340 || p.h > 198); i++) { W *= Math.min(1, 338 / p.w); H = Math.min(H, H - (p.h - 196)); p = drawn(d, W, H); }
    return p;
}
function drawn(d, W, H) {
    const { pts, shapes = [], circles = [], arcs = [], shade = [], angles = [], dims = [], north = [], names = {}, dots = [], unit = '' } = d;
    const segs = (d.segs || []).map(segOf), radius = (c) => c.r ?? Math.hypot(pts[c.to][0] - pts[c.c][0], pts[c.to][1] - pts[c.c][1]);
    // ── one scale both ways, from everything drawn
    const all = [...Object.values(pts), ...circles.flatMap(c => outlineOf(d, c)), ...[...shapes, ...arcs.map(a => [a.of])].flatMap(s => outlineOf(d, s))];
    const lo = [0, 1].map(i => Math.min(...all.map(p => p[i]))), hi = [0, 1].map(i => Math.max(...all.map(p => p[i])));
    const k = Math.min(W / (hi[0] - lo[0] || 1), H / (hi[1] - lo[1] || 1)), P = ([x, y]) => [(x - lo[0]) * k, (hi[1] - y) * k], at = (n) => P(pts[n]);
    const items = [], centres = new Set([...circles.map(c => c.c), ...arcs.map(a => a.of[0]), ...shapes.flat().filter(Array.isArray).map(a => a[0])]);
    // ── fills, then strokes
    for (const s of shapes) items.push(poly(outlineOf(d, s).map(P), { fill: shade.length ? 'none' : 'tint', sw: 1.8 }));
    for (const s of shade) {
        const [ins, outs] = [s.in, s.out || []].map(l => l.map(q => outlineOf(d, q).map(P))), box = bboxOf(ins.map(q => poly(q)));
        items.push(...hatch((x, y) => ins.every(q => insidePoly(q, x, y)) && !outs.some(q => insidePoly(q, x, y)), box, { lean: s.lean ?? 1 }));
    }
    for (const c of circles) items.push(circle(...at(c.c), radius(c) * k, { sw: 1.8, fill: shapes.length || shade.length ? 'none' : 'tint' }));
    for (const a of arcs) items.push(path(arcPts(d, a.of).map(P), { sw: 1.8, dash: !!a.dash }));
    for (const s of segs) {
        const [p, q] = endsOf(s.of).map(at);
        items.push(line(p, q, { sw: s.dash ? 1.3 : 1.8, dash: !!s.dash }));
        if (s.ticks) items.push(...ticks(p, q, s.ticks));
        if (s.arrows) items.push(...arrows(p, q, s.arrows));
    }
    for (const n of north) { const p = at(n); items.push(line(p, [p[0], p[1] - 34], { stroke: 'l', sw: 1, dash: true }), arrowHead(p, [p[0], p[1] - 38], { size: 6, color: 'l' }), text(p[0], p[1] - 42, 'N', { size: 9 })); }
    const mid = [0, 1].map(i => (P(lo)[i] + P(hi)[i]) / 2);
    const notes = [];
    const placed = [], dimLength = (m) => { const [p, q] = endsOf(m.of).map(at); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    for (const m of [...dims].sort((a, b) => dimLength(a) - dimLength(b))) {
        const [p, q] = endsOf(m.of).map(at), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
        if ((mid[0] - (p[0] + q[0]) / 2) * n[0] + (mid[1] - (p[1] + q[1]) / 2) * n[1] > 0) n = n.map(v => -v);
        // a longer dimension over the same stretch of the same side stands further out
        const side = (o) => [p, q].map(e => [e[0] + n[0] * o, e[1] + n[1] * o]), over = (o) => placed.some(e => segsNear(side(o), e));
        let off = m.off ?? 14; if (m.off == null) while (over(off)) off += 17;
        placed.push(side(off));
        const far = [p, q].map(e => [e[0] + n[0] * off, e[1] + n[1] * off]), thin = { stroke: 'l', sw: 1, op: 0.7 };
        [p, q].forEach((e, i) => items.push(line([e[0] + n[0] * Math.sign(off) * 3, e[1] + n[1] * Math.sign(off) * 3], [far[i][0] + n[0] * Math.sign(off) * 3, far[i][1] + n[1] * Math.sign(off) * 3], thin)));
        items.push(...arrow(far[0], far[1], { ...thin, op: 0.85, size: 5 }), arrowHead(far[1], far[0], { size: 5, color: 'l' }));
        const way = n.map(v => v * Math.sign(off));
        notes.push({ s: m.label ?? 'len', len: L / k, dp: m.dp, spots: [way, way.map(v => -v)].flatMap(out => [0.5, 0.35, 0.65].map(t => ({ at: far[0].map((v, i) => v + (far[1][i] - v) * t), out }))) });
    }
    // ── angles: marks first, so that every label keeps clear of them
    const marks = angles.map(a => {
        const V = at(a.at), toward = (n) => (n === 'N' && !pts.N ? [V[0], V[1] - 30] : at(n)), [p, q] = [toward(a.from), toward(a.to)], size = angleSize(d, a);
        const u = [p, q].map(e => { const l = Math.hypot(e[0] - V[0], e[1] - V[1]) || 1; return [(e[0] - V[0]) / l, (e[1] - V[1]) / l]; });
        if (a.right) { items.push(path([[V[0] + u[0][0] * 7, V[1] + u[0][1] * 7], [V[0] + (u[0][0] + u[1][0]) * 7, V[1] + (u[0][1] + u[1][1]) * 7], [V[0] + u[1][0] * 7, V[1] + u[1][1] * 7]], { sw: 1.3 })); return null; }
        const same = angles.filter(b => b.at === a.at && !b.right), r = (size < 25 ? 24 : size < 45 ? 18 : 14) + 5 * same.indexOf(a);
        const a0 = Math.atan2(u[0][1], u[0][0]), a1 = Math.atan2(u[1][1], u[1][0]);
        let way = a.turn ? -a.turn : 0, da = a1 - a0;
        if (!way) { while (da > Math.PI) da -= 2 * Math.PI; while (da <= -Math.PI) da += 2 * Math.PI; } else { da = ((way * da % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * way; }
        items.push(path(ellipsePts(V[0], V[1], r, r, a0, a0 + da, 28), { sw: 1.3 }));
        const m = a0 + da * (size > 175 ? 0.72 : 0.5);                  // clear of a smaller angle marked from the same line
        return { V, p, q, r, size, out: [Math.cos(m), Math.sin(m)], s: angleText(size, a) };
    });
    for (const n of new Set([...dots, ...[...centres].filter(c => names[c] !== null)])) items.push(dot(at(n), { color: 'l', r: 2.2 }));
    for (const m of marks) {
        if (!m || m.s === '') continue;
        const missing = m.s === '?', size = missing ? 12.5 : 10;
        const spot = m.size < 175 && angleSpot(m.V, m.p, m.q, m.s, { sizes: [size, size - 1], arcR: m.r, ob: obstaclesOf(items), reach: 60 });
        if (spot) items.push(lbl(spot.x, spot.y, m.s, { missing, size: spot.size }));
        else putLabel(items, m.s, [m.V[0] + m.out[0] * m.r, m.V[1] + m.out[1] * m.r], { ways: [m.out], gap: 3, size, ...(missing && { color: 'm', bold: true }) });
    }
    // ── names, away from the lines that meet there
    for (const n of Object.keys(pts)) {
        const s = n in names ? names[n] : n;
        if (s == null) continue;
        const p = at(n), meets = [...segs.map(q => endsOf(q.of)), ...shapes.flatMap(q => q.map((e, i) => [e, q[(i + 1) % q.length]]).filter(e => e.every(v => typeof v === 'string')))].filter(e => e.includes(n)).map(e => at(e[0] === n ? e[1] : e[0]));
        if (north.includes(n)) meets.push([p[0], p[1] - 34]);
        let out = meets.reduce((v, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [v[0] - (q[0] - p[0]) / l, v[1] - (q[1] - p[1]) / l]; }, [0, 0]);
        const free = Math.hypot(...out) < 0.25; if (free) out = [p[0] - mid[0], p[1] - mid[1]];
        if (Math.hypot(...out) < 1e-6) out = [0, 1];
        writeName(items, s, p, free ? [out, out.map(v => -v)] : [out]);
    }
    // ── lengths
    for (const g of segs) if (g.label != null) { const [p, q] = endsOf(g.of).map(at); notes.push({ s: g.label, len: Math.hypot(q[0] - p[0], q[1] - p[1]) / k, dp: g.dp, spots: besideLine(p, q, mid) }); }
    for (const a of arcs) if (a.label != null) {
        const r = arcPts(d, a.of).map(P), O = at(a.of[0]), spots = [0.5, 0.4, 0.6, 0.3, 0.7].map(t => { const e = r[Math.floor((r.length - 1) * t)]; return { at: e, out: [e[0] - O[0], e[1] - O[1]] }; });
        notes.push({ s: a.label, len: arcLength(d, a.of), dp: a.dp, spots: [...spots, ...spots.map(e => ({ at: e.at, out: e.out.map(v => -v) }))] });
    }
    for (const n of notes) writeBeside(items, n.s === 'len' ? lenText(n.len, unit, n.dp) : n.s, n.spots);
    if (d.nts) { const b = bboxOf(items); items.push(notToScale(b.x0, b.y1 + 11)); }
    return fitPrims(items, 6);
}
/** A length beside its own line; "?" in red. When there is no room it prints smaller, then breaks a dashed line. */
export function writeBeside(items, s, spots) {
    const o = s === '?' ? { size: 13, color: 'm', bold: true } : { size: 10 };
    const small = { ...o, size: o.size - 1.5, gap: 2, clear: 1 };
    if ([o, small, { ...o, cut: true }, { ...small, cut: true }].some(q => putBeside(items, s, spots, q))) return;
    putLabel(items, s, spots[0].at, { ...o, ways: [spots[0].out], gap: 3 });
}
/** A point's name, close to it. In a crowded spot it breaks a dashed line before it moves away. */
export function writeName(items, s, p, ways) {
    const o = { size: 11, bold: true }, round = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12)]), like = ([x, y]) => Math.max(...ways.map(([a, b]) => (a * x + b * y) / (Math.hypot(a, b) || 1)));
    const spots = [...ways, ...round.sort((a, b) => like(b) - like(a))].map(out => ({ at: p, out }));
    if (putLabel(items, s, p, { ...o, ways, gap: 3.5, reach: 5, need: true }) || putBeside(items, s, spots, { ...o, clear: 1, cut: true }) || putBeside(items, s, spots, { ...o, size: 9.5, clear: 0.6, gap: 2, cut: true })) return;
    putLabel(items, s, p, { ...o, ways, gap: 3.5, reach: 26 });
}
// Whether two dimension lines run along the same line and share more than an end.
function segsNear([a, b], [c, e]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], on = (p) => [(p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], Math.abs((p[0] - a[0]) * u[1] - (p[1] - a[1]) * u[0])], [p, q] = [on(c), on(e)];
    return p[1] < 12 && q[1] < 12 && Math.min(L, Math.max(p[0], q[0])) - Math.max(0, Math.min(p[0], q[0])) > 1;
}
/**
 * Whether a figure has room for its labels, for a generator that draws its numbers at random: no two points
 * close together, no sliver of an angle, and neither very tall nor very flat. Draw again when it says no.
 */
export function isRoomy(d) {
    const pts = Object.values(d.pts), [w, h] = [0, 1].map(i => Math.max(...pts.map(p => p[i])) - Math.min(...pts.map(p => p[i]))), most = Math.max(w, h);
    const apart = pts.every((p, i) => pts.slice(i + 1).every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.15 * most));
    const legs = (n) => (d.segs || []).map(s => endsOf(segOf(s).of)).filter(e => e.includes(n)).map(e => (e[0] === n ? e[1] : e[0]));
    return apart && w >= 0.55 * h && h >= 0.2 * w && (d.angles || []).every(a => { const s = angleSize(d, a); return s >= 14 && s <= 346; })
        && (d.north || []).every(n => legs(n).every(to => Math.min(angleSize(d, { at: n, from: 'N', to }), 360) >= 14));
}
export function arcLength(d, [c, from, to, way = 1]) {
    const O = d.pts[c], turn = (((dirDeg(O, d.pts[to]) - dirDeg(O, d.pts[from])) * way % 360) + 360) % 360 || 360;
    return Math.hypot(d.pts[from][0] - O[0], d.pts[from][1] - O[1]) * turn * RAD;
}
/** The shaded area, measured from the drawing in square units: for checking an answer worked out exactly. */
export function shadedArea(d, n = 700) {
    const parts = (d.shade || []).map(s => [s.in, s.out || []].map(l => l.map(q => outlineOf(d, q)))), all = parts.flatMap(p => p[0].flat()), [x0, y0, x1, y1] = [0, 1].flatMap(i => [Math.min(...all.map(p => p[i]))]).concat([0, 1].map(i => Math.max(...all.map(p => p[i]))));
    let hit = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (x1 - x0) * (i + 0.5) / n, y = y0 + (y1 - y0) * (j + 0.5) / n; if (parts.some(([a, b]) => a.every(q => insidePoly(q, x, y)) && !b.some(q => insidePoly(q, x, y)))) hit++; }
    return hit / n / n * (x1 - x0) * (y1 - y0);
}
