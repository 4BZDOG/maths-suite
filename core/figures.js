// =============================================================
// core/figures.js — the corners of a figure, worked out from its measurements.
//
// A question gives a triangle's sides and angles, or a pyramid's base and height. These helpers turn
// them into coordinates, and the 'geometry' and 'solid-figure' diagrams draw the coordinates. The
// answer key measures the same points, so a drawing always has the shape the question describes.
// Points are [x, y] with y up the page, or [x, y, z] with z up.
//
// DOM-free: used by the generators, the diagram builders and the tests.
// =============================================================
import { minus, plus, times, lengthOf, angleBetween, crossOf } from './vectors.js';

const RAD = Math.PI / 180;

/** The point `r` from c in the direction `deg`, anticlockwise from east. */
export const polar = (c, r, deg) => [c[0] + r * Math.cos(deg * RAD), c[1] + r * Math.sin(deg * RAD)];
/** The point `r` from c on a true bearing. */
export const onBearing = (c, r, bearing) => polar(c, r, 90 - bearing);
export const distance = (p, q) => lengthOf(minus(p, q));
/** The angle PVQ in degrees, 0 to 180, in the plane or in space. */
export const angleAt = (v, p, q) => angleBetween(minus(p, v), minus(q, v));
/** An angle to the nearest minute: 36.87 is "36°52'". */
export function degMin(deg) { const m = Math.round(deg * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}'`; }
/** The point that divides PQ, a fraction t of the way from P. */
export const between = (p, q, t = 0.5) => plus(p, times(t, minus(q, p)));
/** The foot of the perpendicular from p to the line AB. */
export function footOf(p, a, b) {
    const u = minus(b, a), w = minus(p, a);
    return plus(a, times(u.reduce((s, x, i) => s + x * w[i], 0) / u.reduce((s, x) => s + x * x, 0), u));
}
/** Where the lines AB and CD meet in the plane, or null when they are parallel. */
export function meetOf(a, b, c, d) {
    const u = minus(b, a), v = minus(d, c), k = u[0] * v[1] - u[1] * v[0], w = minus(c, a);
    return Math.abs(k) < 1e-9 ? null : plus(a, times((w[0] * v[1] - w[1] * v[0]) / k, u));
}

/**
 * The corners { A, B, C } of a triangle from any three of its measurements that fix it: sides a, b, c
 * opposite the angles A, B, C (degrees). AB lies along the bottom with C above it. `obtuse` takes the
 * second triangle when two sides and an angle not between them allow two. Null when there is none.
 */
export function triangleFrom({ a, b, c, A, B, C, obtuse = false }) {
    const side = { a, b, c }, ang = { A, B, C }, K = ['a', 'b', 'c'], up = (k) => k.toUpperCase(), cos = (d) => Math.cos(d * RAD), sin = (d) => Math.sin(d * RAD);
    const known = K.filter(k => ang[up(k)] != null);
    if (known.length === 2) { const k = K.find(q => !known.includes(q)); ang[up(k)] = 180 - known.reduce((s, q) => s + ang[up(q)], 0); known.push(k); }
    const given = K.filter(k => side[k] != null);
    if (known.length === 3 && given.length) {                                    // the angles and a side
        const k = given[0]; for (const q of K) side[q] ??= side[k] * sin(ang[up(q)]) / sin(ang[up(k)]);
    } else if (given.length === 2) {
        const k = known[0], [p, q] = given;
        if (!k) return null;
        if (!given.includes(k)) side[k] = Math.sqrt(side[p] ** 2 + side[q] ** 2 - 2 * side[p] * side[q] * cos(ang[up(k)]));   // the angle between them
        else {                                                                       // the angle opposite one of them
            const o = given.find(x => x !== k), s = side[o] * sin(ang[up(k)]) / side[k];
            if (s > 1 + 1e-9) return null;
            let t = Math.asin(Math.min(1, s)) / RAD;
            if (obtuse) t = 180 - t;
            const m = K.find(x => x !== k && x !== o), last = 180 - ang[up(k)] - t;
            if (last <= 0) return null;
            side[m] = side[k] * sin(last) / sin(ang[up(k)]);
        }
    }
    const { a: p, b: q, c: r } = side;
    if (![p, q, r].every(x => x > 0) || p + q <= r || q + r <= p || r + p <= q) return null;
    const x = (q * q + r * r - p * p) / (2 * r);
    return { A: [0, 0], B: [r, 0], C: [x, Math.sqrt(Math.max(0, q * q - x * x))] };
}

const LETTERS = 'ABCDEFGHIJKLMNPQRSTUVWXYZ';           // O is kept for a centre
/** A regular polygon with n sides about O, its corners `r` from it: { O, A, B, … }. The bottom side is level. */
export function regularPolygon(n, r, names = LETTERS) {
    return Object.fromEntries([['O', [0, 0]], ...Array.from({ length: n }, (_, i) => [names[i], polar([0, 0], r, -90 - 180 / n + 360 * i / n)])]);
}
/** Turns every point of a figure about `c`, anticlockwise. */
export const turned = (pts, deg, c = [0, 0]) => Object.fromEntries(Object.entries(pts).map(([k, p]) => {
    const [x, y] = minus(p, c); return [k, [c[0] + x * Math.cos(deg * RAD) - y * Math.sin(deg * RAD), c[1] + x * Math.sin(deg * RAD) + y * Math.cos(deg * RAD)]];
}));

// ─── Solids with flat faces: { pts, faces } ─────────────────────────────────
/** A box l by w by h: ABCD round the base from the front left, EFGH above them. */
export function cuboid(l, w, h, names = 'ABCDEFGH') { return prism([[0, 0], [l, 0], [l, w], [0, w]], h, names); }
/** An upright prism on a polygon (corners anticlockwise from above). */
export function prism(base, h, names = LETTERS) {
    const n = base.length, low = [...names].slice(0, n), top = [...names].slice(n, 2 * n);
    return {
        pts: Object.fromEntries([...base.map((p, i) => [low[i], [...p, 0]]), ...base.map((p, i) => [top[i], [...p, h]])]),
        faces: [low, top, ...low.map((v, i) => [v, low[(i + 1) % n], top[(i + 1) % n], top[i]])],
    };
}
/** A prism lying on its side: `end` is the shape of its front end, [across, up], and `depth` how far back it goes. */
export function lyingPrism(end, depth, names = LETTERS) {
    const n = end.length, front = [...names].slice(0, n), back = [...names].slice(n, 2 * n);
    return {
        pts: Object.fromEntries([...end.map(([x, z], i) => [front[i], [x, 0, z]]), ...end.map(([x, z], i) => [back[i], [x, depth, z]])]),
        faces: [front, back, ...front.map((v, i) => [v, front[(i + 1) % n], back[(i + 1) % n], back[i]])],
    };
}
/** A pyramid on a polygon. The apex is over the middle of the base, or over `over`. */
export function pyramid(base, h, { names = LETTERS, apex = 'V', over } = {}) {
    const n = base.length, low = [...names].slice(0, n), mid = over ?? [0, 1].map(i => base.reduce((s, p) => s + p[i], 0) / n);
    return {
        pts: { ...Object.fromEntries(base.map((p, i) => [low[i], [...p, 0]])), [apex]: [...mid, h] },
        faces: [low, ...low.map((v, i) => [v, low[(i + 1) % n], apex])],
    };
}
/** The volume of a solid whose faces are all flat and whose corners all stick out. */
export function volumeOfFaces({ pts, faces }) {
    const c = centreOf(pts, faces);
    return faces.reduce((sum, f) => {
        const p = f.map(v => minus(pts[v], c));
        return sum + p.slice(1, -1).reduce((s, q, i) => s + Math.abs(crossOf(q, p[i + 2]).reduce((t, x, k) => t + x * p[0][k], 0)) / 6, 0);
    }, 0);
}
/** The area of a flat polygon in the plane or in space. */
export function areaOfFace(points) {
    const p = points.map(q => [...q, 0].slice(0, 3)), sum = p.slice(1, -1).reduce((s, q, i) => plus(s, crossOf(minus(q, p[0]), minus(p[i + 2], p[0]))), [0, 0, 0]);
    return lengthOf(sum) / 2;
}
export function centreOf(pts, faces) {
    const vs = [...new Set(faces.flat())];
    return [0, 1, 2].map(i => vs.reduce((s, v) => s + pts[v][i], 0) / vs.length);
}

// ─── Round solids joined end to end ─────────────────────────────────────────
// parts, from the bottom up: { kind:'cylinder', r, h } { kind:'cone', r, h, down? } { kind:'hemisphere', r, down? }
//   { kind:'frustum', r, top, h }. A radius may be given as a diameter, d. `down` points a cone or a
//   hemisphere at the ground.
const R = (p) => p.r ?? p.d / 2;
export const heightOfPart = (p) => (p.kind === 'hemisphere' ? R(p) : p.h);
export const heightOfParts = (parts) => parts.reduce((s, p) => s + heightOfPart(p), 0);
/** The radius of one part a height z above its own base. */
export function radiusOfPart(p, z) {
    const r = R(p), h = heightOfPart(p);
    if (p.kind === 'cylinder') return r;
    if (p.kind === 'cone') return r * (p.down ? z / h : 1 - z / h);
    if (p.kind === 'frustum') return r + (p.top - r) * z / h;
    return Math.sqrt(Math.max(0, r * r - (p.down ? r - z : z) ** 2));
}
// The volume of a part up to a height z above its own base.
function partVolume(p, z) {
    const r = R(p), h = heightOfPart(p);
    if (p.kind === 'cylinder') return Math.PI * r * r * z;
    if (p.kind === 'hemisphere') return p.down ? Math.PI * z * z * (3 * r - z) / 3 : Math.PI * (r * r * z - z ** 3 / 3);
    const [a, b] = [radiusOfPart(p, 0), radiusOfPart(p, z)];
    return h ? Math.PI * z / 3 * (a * a + a * b + b * b) : 0;
}
/** The volume of joined round solids, or of what they hold up to a depth. */
export function volumeOfParts(parts, depth = Infinity) {
    let v = 0, at = 0;
    for (const p of parts) { const h = heightOfPart(p); v += partVolume(p, Math.max(0, Math.min(h, depth - at))); at += h; }
    return v;
}
/** How deep a volume of water stands in a container made of round parts. */
export function depthOf(parts, volume) {
    let lo = 0, hi = heightOfParts(parts);
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (volumeOfParts(parts, m) < volume) lo = m; else hi = m; }
    return (lo + hi) / 2;
}
