// renderers/diagramNets.js
// Nets of solids, drawn to scale from the solid's own measurements. The outline is solid and the
// fold lines are dashed.
//
// diagram: { type:'net', kind, dims, unit?, show?, letters?, essential:true }
//   kind    : 'cube' {cells, s}         any arrangement of squares, as [column, row] pairs
//             'choice' {nets}           several arrangements side by side, lettered A, B, C …
//             'prism' {l,w,h,lids?}     a strip of four faces with two lids; lids: which l-face
//                                       (0 or 2) carries the top and the bottom one
//             'tri-prism' {a,b,c,L}     three rectangles with a triangle on each side of the middle
//                                       one: c is the triangle's side on the fold, a the side that
//                                       meets it on the left and b the one on the right
//             'cylinder' {r,h}, 'pyramid' {s,sl}, 'cone' {r,sl}, 'tetrahedron' {s}
//             'open-box' {L,W,x}        a sheet with a square cut from each corner
//   show    : measurement → its label. A key left out is not labelled; '?' (or a lone letter such
//             as 'x') is drawn in the missing-value colour. Extra keys: 'strip' (the whole length
//             of a prism's four faces), 'len' (the length of a cylinder's rectangle), 'ht' (the
//             height of a triangular face).
//   letters : one letter per square of a cube net
import {
    poly, path, line, circle, text, lbl, rAng, ellipsePts, fitPrims, dimTicks, sideLabelAt, centreBase, labelHalf, dashG,
} from './diagramKit.js';

const FOLD = { stroke: 'g', sw: 1.2, dash: true, op: 0.75 };
const centre = (F) => [F.reduce((t, p) => t + p[0], 0) / F.length, F.reduce((t, p) => t + p[1], 0) / F.length];
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const isAsked = (s) => /^[?a-z]$/.test(s) || /=\s*\?$/.test(s);
const label = (at, s, size = 10.5) => lbl(at.x, at.y, s, { missing: isAsked(s), size });

// Faces (polygons in pixels) → shading, solid outline and dashed folds. An edge that two faces share is a fold.
function faceItems(faces) {
    const key = (p) => p.map(v => Math.round(v * 2)).join(',');
    const edges = new Map();
    for (const F of faces) F.forEach((p, i) => {
        const q = F[(i + 1) % F.length], id = [key(p), key(q)].sort().join('|');
        edges.set(id, { p, q, n: (edges.get(id)?.n || 0) + 1 });
    });
    const all = [...edges.values()];
    return [
        ...faces.map(F => poly(F, { fill: 'gtint', stroke: 'none', sw: 0 })),
        ...all.filter(e => e.n > 1).map(e => line(e.p, e.q, FOLD)),
        ...all.filter(e => e.n === 1).map(e => line(e.p, e.q, { sw: 1.8 })),
    ];
}
// A length with its own dimension line, `gap` below the points a and b (at the same height).
const dimBelow = (a, b, y, s) => [...dimTicks([a, y], [b, y], 3, { stroke: 'l', sw: 1, op: 0.7 }), label({ x: (a + b) / 2, y: y + 13 }, s)];

// A triangle's height, labelled outside the triangle with a thin line back to it.
const pointTo = (x, edge, y, s) => [line([x + 2, y], [edge + 2, y], { stroke: 'l', sw: 0.9, op: 0.6 }),
    label({ x: edge + 6 + labelHalf(s, 10.5).hw, y: y + centreBase(10.5) }, s)];

function squares(cells, x0, y0, k) {
    return cells.map(([c, r]) => rect(x0 + c * k, y0 + r * k, k, k));
}
const extent = (cells, i) => Math.max(...cells.map(c => c[i])) + 1;

function cubeNet({ cells, s }, show, letters) {
    const k = Math.min(30, 150 / extent(cells, 0), 110 / extent(cells, 1));
    const faces = squares(cells, 0, 0, k), items = faceItems(faces);
    (letters || []).forEach((n, i) => { const [x, y] = centre(faces[i]); items.push(text(x, y + centreBase(12), n, { size: 12, bold: true })); });
    if (show.s && s) {
        // the side of the topmost square, above it
        const i = cells.reduce((best, c, j) => (c[1] < cells[best][1] ? j : best), 0), F = faces[i];
        items.push(label(sideLabelAt(F[0], F[1], centre(F), show.s, 10.5), show.s));
    }
    return items;
}

function netChoice({ nets }) {
    // as large as the page column allows
    const k = Math.max(12, Math.min(18, (236 - 20 * (nets.length - 1)) / nets.reduce((t, n) => t + extent(n, 0), 0))), items = [];
    const tall = Math.max(...nets.map(n => extent(n, 1))) * k;
    let x = 0;
    nets.forEach((cells, i) => {
        const w = extent(cells, 0) * k, h = extent(cells, 1) * k;
        items.push(...faceItems(squares(cells, x, tall - h, k)), text(x + w / 2, tall + 16, 'ABCDEF'[i], { size: 12, bold: true }));
        x += w + 20;
    });
    return items;
}

function prismNet({ l, w, h, lids = [0, 0] }, show) {
    const k = Math.min(224 / (2 * l + 2 * w), 120 / (h + 2 * w));
    const [L, W, H] = [l * k, w * k, h * k], xs = [0, L, L + W, 2 * L + W];
    const strip = [L, W, L, W].map((v, i) => rect(xs[i], W, v, H));
    const top = rect(xs[lids[0]], 0, L, W), bottom = rect(xs[lids[1]], W + H, L, W);
    const items = faceItems([...strip, top, bottom]);
    const at = (P, Q, F, s) => items.push(label(sideLabelAt(P, Q, centre(F), s, 10.5), s));
    if (show.l) at(top[0], top[1], top, show.l);
    if (show.w) { if (lids[0]) at(top[3], top[0], top, show.w); else at(top[1], top[2], top, show.w); }
    if (show.h) at(strip[0][3], strip[0][0], strip[0], show.h);
    if (show.strip) items.push(...dimBelow(0, 2 * L + 2 * W, 2 * W + H + 12, show.strip));
    return items;
}

function triPrismNet({ a, b, c, L }, show) {
    // the triangle's vertex above its base c: how far along, and how high
    const along = (a * a + c * c - b * b) / (2 * c), ht = Math.sqrt(Math.max(0, a * a - along * along));
    const k = Math.min(200 / (a + b + c), 132 / (L + 2 * ht));
    const [A, B, C, Y, H] = [a, b, c, L, ht].map(v => v * k), ax = A + along * k;
    const rects = [rect(0, H, A, Y), rect(A, H, C, Y), rect(A + C, H, B, Y)];
    const up = [[A, H], [A + C, H], [ax, 0]], down = [[A, H + Y], [A + C, H + Y], [ax, 2 * H + Y]];
    const items = faceItems([...rects, up, down]);
    const right = [[0, a, c, b], [1, b, c, a]].find(([, p, q, r]) => Math.abs(p * p + q * q - r * r) < 1e-6);
    if (right) for (const [T, dy] of [[up, -1], [down, 1]]) {
        const v = T[right[0]];
        items.push(rAng(v[0], v[1], right[0] ? -1 : 1, 0, 0, dy, 6, 1.1));
    }
    const at = (P, Q, F, s) => items.push(label(sideLabelAt(P, Q, centre(F), s, 10.5), s));
    if (show.a) at(up[0], up[2], up, show.a);
    if (show.b) at(up[1], up[2], up, show.b);
    if (show.c) {
        // inside the middle rectangle, under the fold it measures
        const { hh } = labelHalf(show.c, 10.5);
        items.push(label({ x: A + C / 2, y: H + hh + 5 + centreBase(10.5) }, show.c));
    }
    if (show.ht) {
        items.push(line([ax, H], [ax, 0], dashG), rAng(ax, H, 1, 0, 0, -1, 5, 1.1), ...pointTo(ax, A + C, H * 0.45, show.ht));
    }
    if (show.L) at(rects[0][3], rects[0][0], rects[0], show.L);
    return items;
}

function cylinderNet({ r, h }, show) {
    const len = 2 * Math.PI * r, k = Math.min(210 / len, 132 / (h + 4 * r));
    const [R, Y, X] = [r * k, h * k, len * k], cx = X * 0.32;
    const items = [
        circle(cx, R, R, { fill: 'gtint' }), circle(cx, 3 * R + Y, R, { fill: 'gtint' }), poly(rect(0, 2 * R, X, Y), { fill: 'gtint' }),
    ];
    if (show.r) {
        const s = show.r, { hw } = labelHalf(s, 10.5), inside = hw * 2 + 10 < R;
        items.push(circle(cx, R, 1.8, { fill: 'g', stroke: 'g', sw: 0 }), line([cx, R], [cx + R, R], { sw: 1.2 }));
        items.push(inside ? label({ x: cx + R / 2, y: R - 5 }, s) : label({ x: cx + R + hw + 7, y: R + centreBase(10.5) }, s));
    }
    if (show.h) { const F = rect(0, 2 * R, X, Y); items.push(label(sideLabelAt(F[3], F[0], centre(F), show.h, 10.5), show.h)); }
    if (show.len) {
        // across the inside of the rectangle, from end to end
        const y = 2 * R + Y / 2 + 7;
        items.push(...dimTicks([3, y], [X - 3, y], 3, { stroke: 'l', sw: 1, op: 0.7 }), label({ x: X / 2, y: y - 5 }, show.len));
    }
    return items;
}

function pyramidNet({ s, sl }, show) {
    const k = Math.min(140 / (s + 2 * sl), 56 / s), [S, H] = [s * k, sl * k];
    const q = rect(H, H, S, S), m = H + S / 2;
    const tips = [[m, 0], [2 * H + S, m], [m, 2 * H + S], [0, m]];
    const faces = [q, ...tips.map((t, i) => [q[i], q[(i + 1) % 4], t])];
    const items = faceItems(faces);
    if (show.sl) {
        items.push(line([m, H], [m, 0], dashG), rAng(m, H, 1, 0, 0, -1, 5, 1.1), ...pointTo(m, H + S, H * 0.45, show.sl));
    }
    if (show.s) items.push(label({ x: m, y: H + S / 2 + centreBase(10.5) }, show.s));
    return items;
}

function coneNet({ r, sl }, show) {
    const turn = 2 * Math.PI * r / sl, k = 66 / sl, R = r * k, S = 66;
    const a0 = Math.PI / 2 - turn / 2, arc = ellipsePts(0, 0, S, S, a0, a0 + turn, 48);
    const items = [poly([[0, 0], ...arc], { fill: 'gtint' }), circle(0, S + R, R, { fill: 'gtint' })];
    if (show.sl) items.push(label(sideLabelAt([0, 0], arc[0], [0, S / 2], show.sl, 10.5), show.sl));
    if (show.r) items.push(circle(0, S + R, 1.8, { fill: 'g', stroke: 'g', sw: 0 }), line([0, S + R], [R, S + R], { sw: 1.2 }),
        label({ x: R + labelHalf(show.r, 10.5).hw + 7, y: S + R + centreBase(10.5) }, show.r));
    return items;
}

function tetraNet({ s }, show) {
    const E = 52, H = E * Math.sqrt(3) / 2;
    const p = (i, j) => [i * E + j * E / 2, 2 * H - j * H];
    const items = faceItems([[p(0, 0), p(1, 0), p(0, 1)], [p(1, 0), p(2, 0), p(1, 1)], [p(0, 1), p(1, 1), p(0, 2)], [p(1, 0), p(1, 1), p(0, 1)]]);
    if (show.s && s) items.push(label(sideLabelAt(p(0, 0), p(1, 0), p(0, 1), show.s, 10.5), show.s));
    return items;
}

function openBoxNet({ L, W, x }, show) {
    const k = Math.min(190 / L, 104 / W), [X, Y, q] = [L * k, W * k, x * k];
    const items = faceItems([rect(q, q, X - 2 * q, Y - 2 * q), rect(q, 0, X - 2 * q, q), rect(q, Y - q, X - 2 * q, q), rect(0, q, q, Y - 2 * q), rect(X - q, q, q, Y - 2 * q)]);
    // the corners that are cut away
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [X, 0, -1, 1], [X, Y, -1, -1], [0, Y, 1, -1]]) {
        items.push(path([[cx + sx * q, cy], [cx, cy], [cx, cy + sy * q]], { stroke: 'l', sw: 1, dash: true, op: 0.6 }));
    }
    if (show.x) items.push(label({ x: q / 2, y: -7 }, show.x));
    if (show.L) items.push(...dimBelow(0, X, Y + 11, show.L));
    if (show.W) items.push(...dimTicks([X + 11, 0], [X + 11, Y], 3, { stroke: 'l', sw: 1, op: 0.7 }), label({ x: X + 18 + labelHalf(show.W, 10.5).hw, y: Y / 2 + centreBase(10.5) }, show.W));
    return items;
}

const NETS = { cube: cubeNet, choice: netChoice, prism: prismNet, 'tri-prism': triPrismNet, cylinder: cylinderNet, pyramid: pyramidNet, cone: coneNet, tetrahedron: tetraNet, 'open-box': openBoxNet };

export function netPrims({ kind, dims, show = {}, letters }) {
    return fitPrims(NETS[kind](dims, show, letters), 5);
}
