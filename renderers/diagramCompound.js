// renderers/diagramCompound.js
// Compound (composite) shapes: any outline of straight sides, semicircles and quarter circles, with
// optional holes, drawn to scale from its own measurements.
//
// diagram: { type:'compound', pts, arcs?, holes?, sides?, dims?, splits?, lines?, essential:true }
//   pts    : [x, y] corners in the shape's own units, in order, y upwards
//   arcs   : [{ i, turn, in? }] side i (from corner i to the next) is an arc of `turn` degrees, 180 or
//            90, bulging out of the shape, or into it with `in`
//   holes  : cut-outs, drawn white: { c:[x, y], r } or { pts }
//   sides  : [{ i, s }] the label of side i, outside the shape (inside for an arc that bulges in)
//   dims   : [{ a, b, s, off? }] a dimension line from a to b, moved `off` px to the left of the
//            direction a→b (default 0: along the segment, label beside it)
//   splits : [[a, b]] dashed lines that divide the shape into its parts
//   equal  : [i, ...] sides marked with a small stroke because they are equal
//   lines  : [{ a, b, s, dash?, dot?, at?, bare?, square? }] a labelled segment drawn on the shape, such as
//            a height or a radius: `at` moves its label along it (0 to 1), `bare` writes the label without the
//            line, and `square` marks the right angle between the line and that point, at whichever end it is
// A lone letter or '?' is drawn in the missing-value colour. Right angles between straight sides
// are marked.
import {
    poly, line, circle, rAng, ellipsePts, fitPrims, dimTicks, dashG, placeLabel,
} from './diagramKit.js';

const SIZE = 10.5;
const isAsked = (s) => /^[?a-z]$/.test(s) || /=\s*\?$/.test(s);
const area2 = (P) => P.reduce((t, [x, y], i) => { const [p, q] = P[(i + 1) % P.length]; return t + x * q - p * y; }, 0);

/** The arc from P to Q (y down) of `turn` degrees, as points; `side` 1 or -1 picks which way it bulges. */
function arcPts(P, Q, turn, side) {
    const half = turn * Math.PI / 360, dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy);
    const r = L / 2 / Math.sin(half), back = r * Math.cos(half), n = [-dy / L * side, dx / L * side];
    const c = [(P[0] + Q[0]) / 2 - n[0] * back, (P[1] + Q[1]) / 2 - n[1] * back];
    const a0 = Math.atan2(P[1] - c[1], P[0] - c[0]);
    let d = Math.atan2(Q[1] - c[1], Q[0] - c[0]) - a0;
    const bulge = Math.atan2(n[1], n[0]) - a0;
    const norm = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    d = norm(bulge) < Math.PI ? norm(d) : norm(d) - 2 * Math.PI;
    return { pts: ellipsePts(c[0], c[1], r, r, a0, a0 + d, 36), c, r };
}

/** The shape's outline with its arcs as points, in the units of `pts` (also used to check a drawing). */
export function compoundOutline({ pts, arcs = [] }) {
    const turn = Math.sign(area2(pts)) || 1, out = [];
    pts.forEach((P, i) => {
        const arc = arcs.find(a => a.i === i), Q = pts[(i + 1) % pts.length];
        if (arc) out.push(...arcPts(P, Q, arc.turn, (arc.in ? 1 : -1) * turn).pts.slice(0, -1));
        else out.push(P);
    });
    return out;
}

export function compoundPrims({ pts, arcs = [], holes = [], sides = [], dims = [], splits = [], lines = [], equal = [], given = false }) {
    const outline = compoundOutline({ pts, arcs });
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.min(168 / (x1 - x0), 112 / (y1 - y0));
    const M = ([x, y]) => [(x - x0) * k, (y1 - y) * k];
    const P = pts.map(M), way = -Math.sign(area2(pts)) || -1, isArc = (i) => arcs.some(a => a.i === i);
    const items = [poly(outline.map(M), { fill: 'gtint', sw: 2 })];
    for (const h of holes) {
        items.push(h.pts ? poly(h.pts.map(M), { fill: 'white' }) : circle(...M(h.c), h.r * k, { fill: 'white' }));
    }
    for (const [a, b] of splits) items.push(line(M(a), M(b), dashG));

    // right angles between two straight sides
    const N = P.length, unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
    const square = (V, A, B) => {
        const u = unit(V, A), v = unit(V, B);
        if (Math.abs(u[0] * v[0] + u[1] * v[1]) < 1e-3) items.push(rAng(V[0], V[1], ...u, ...v, 5, 1));
    };
    P.forEach((V, i) => { if (!isArc(i) && !isArc((i + N - 1) % N)) square(V, P[(i + N - 1) % N], P[(i + 1) % N]); });

    for (const i of equal) {
        const [a, b] = [P[i], P[(i + 1) % N]], u = unit(a, b), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        items.push(line([c[0] - u[1] * 4, c[1] + u[0] * 4], [c[0] + u[1] * 4, c[1] - u[0] * 4], { sw: 1.3 }));
    }

    for (const l of lines) {
        const [a, b] = [M(l.a), M(l.b)];
        if (!l.bare) items.push(line(a, b, l.dash ? dashG : { sw: 1.3 }));
        if (l.dot) items.push(circle(...a, 1.8, { fill: 'g', stroke: 'g', sw: 0 }));
        if (l.square) { square(a, b, M(l.square)); square(b, a, M(l.square)); }
    }

    // Labels go on last, each at the first spot that is clear of the strokes and the other labels.
    const put = (s, m, ways, within) => placeLabel(items, s, m, ways, { asked: given ? s === '?' : isAsked(s), size: SIZE, within });
    const normal = (a, b) => { const u = unit(a, b); return [u[1], -u[0]]; };   // left of a→b on the screen
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const edges = outline.map(M).map((v, i, all) => [v, all[(i + 1) % all.length]]), side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const crosses = (a, b) => edges.some(([p, q]) => side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0);
    for (const d of dims) {
        const [a, b] = [M(d.a), M(d.b)], n = normal(a, b), off = d.off ?? 0, away = off < 0 ? -1 : 1;
        const [p, q] = [a, b].map(v => [v[0] + n[0] * off, v[1] + n[1] * off]);
        items.push(...dimTicks(p, q, 3, { stroke: 'l', sw: 1, op: 0.7 }));
        put(d.s, mid(p, q), [[n[0] * away, n[1] * away], [-n[0] * away, -n[1] * away]]);
    }
    for (const { i, s } of sides) {
        const a = P[i], b = P[(i + 1) % N], arc = arcs.find(v => v.i === i), n = normal(a, b);
        const out = way > 0 ? n : [-n[0], -n[1]];
        if (arc) {
            const A = arcPts(a, b, arc.turn, (arc.in ? 1 : -1) * way), m = A.pts[18], u = unit(A.c, m);
            put(s, m, [u, [-u[0], -u[1]]]);
        } else put(s, mid(a, b), [out, [-out[0], -out[1]]]);
    }
    for (const { a, b, s, at = 0.5 } of lines) {
        if (!s) continue;
        const [p, q] = [M(a), M(b)], n = normal(p, q), both = [n, [-n[0], -n[1]]], spot = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        // A label on the far side of the outline would read as the length of that side, so it stays on this one.
        const beside = (t) => { const m = spot(t); return (c) => { const u = unit(m, [c.x, c.y - SIZE * 0.35]); return !crosses([m[0] + u[0], m[1] + u[1]], [c.x, c.y - SIZE * 0.35]); }; };
        if ([at, 0.62, 0.74, 0.82].some(t => put(s, spot(t), both, beside(t)))) continue;
        // There is no room beside an upright height: measure it outside the shape instead.
        if (Math.abs(p[0] - q[0]) < 0.5) {
            const x = (x1 - x0) * k + 12;
            items.push(...dimTicks([x, p[1]], [x, q[1]], 3, { stroke: 'l', sw: 1, op: 0.7 }));
            put(s, [x, (p[1] + q[1]) / 2], [[1, 0]]);
        } else put(s, spot(at), both);
    }
    return fitPrims(items, 5);
}
