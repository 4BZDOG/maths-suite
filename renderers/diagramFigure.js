// renderers/diagramFigure.js
// Two general geometry drawings.
//   'figure'      points joined by edges, with vertex names, side and angle labels, equal-side
//                 ticks and parallel arrows. For triangles to classify, exterior angles and proofs.
//   'similar-pair' two similar flat shapes or boxes, each with a caption (area, volume, side).
//                 Always drawn at the same size ratio, so it never shows the scale factor.

import { poly, line, text, lbl, fitPrims, arcAt, angleSpot, bisectorLabelAt, obstaclesOf,
    sideLabelAt, centreBase, notToScale } from './diagramKit.js';

const along = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export function ticks(a, b, n) {
    const [mx, my] = mid(a, b), [ux, uy] = along(a, b);
    return Array.from({ length: n }, (_, i) => {
        const o = (i - (n - 1) / 2) * 4;
        return line([mx + ux * o + uy * 4, my + uy * o - ux * 4], [mx + ux * o - uy * 4, my + uy * o + ux * 4], { sw: 1.5 });
    });
}

// Chevrons pointing from a to b, marking sides that are parallel.
export function arrows(a, b, n) {
    // Past the midpoint, which belongs to the equal-side ticks.
    const [mx, my] = [a[0] + 0.7 * (b[0] - a[0]), a[1] + 0.7 * (b[1] - a[1])], [ux, uy] = along(a, b);
    const out = [];
    for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 6, x = mx + ux * o, y = my + uy * o;
        out.push(line([x - ux * 3 + uy * 4, y - uy * 3 - ux * 4], [x + ux * 3, y + uy * 3], { sw: 1.5 }),
            line([x + ux * 3, y + uy * 3], [x - ux * 3 - uy * 4, y - uy * 3 + ux * 4], { sw: 1.5 }));
    }
    return out;
}

// diagram: { type:'figure', pts:[[x,y],…], edges:[[i,j]], names:[[i,'A',dx?,dy?]],
//            angles:[{at,from,to,s}], sides:[{i,j,s}], ticks:[[i,j,n]], arrows:[[i,j,n]], nts? }
export function figurePrims({ pts, edges = [], names = [], angles = [], sides = [], ticks: tk = [], arrows: ar = [], nts }) {
    const cen = [0, 1].map(k => pts.reduce((t, p) => t + p[k], 0) / pts.length);
    const items = edges.map(([i, j]) => line(pts[i], pts[j], { sw: 1.8 }));
    for (const [i, j, n] of tk) items.push(...ticks(pts[i], pts[j], n));
    for (const [i, j, n] of ar) items.push(...arrows(pts[i], pts[j], n));
    for (const [i, s, dx, dy] of names) {
        const [ux, uy] = dx === undefined ? along(cen, pts[i]) : [dx, dy];
        items.push(text(pts[i][0] + ux * 11, pts[i][1] + uy * 11 + centreBase(11), s, { size: 11, bold: true }));
    }
    for (const { i, j, s } of sides) {
        const at = sideLabelAt(pts[i], pts[j], cen, s, 10.5);
        items.push(lbl(at.x, at.y, s, { size: 10.5 }));
    }
    for (const { at, from, to, r = 13 } of angles) items.push(...arcAt(pts[at], pts[from], pts[to], r, { sw: 1.3 }));
    for (const { at, from, to, s, r = 13 } of angles) {
        const isQ = s === '?', size = isQ ? 12 : 10.5, V = pts[at], P = pts[from], Q = pts[to];
        const spot = angleSpot(V, P, Q, s, { sizes: [size, size - 1, size - 2], arcR: r, ob: obstaclesOf(items), reach: 90 })
            || { ...bisectorLabelAt(V, P, Q, s, size, r, edges.map(([i, j]) => [pts[i], pts[j]]), 2.5), size };
        items.push(lbl(spot.x, spot.y, s, { missing: isQ, size: spot.size }));
    }
    if (nts) items.push(notToScale(Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1])) + 26));
    return fitPrims(items, 6);
}

const FLAT = [[0, 0], [1, 0], [1.14, -0.52], [0.55, -0.92], [-0.1, -0.56]];
function flatShape(x, y, w) {
    return [poly(FLAT.map(([u, v]) => [x + 0.1 * w + u * w, y + v * w]), { fill: 'gtint' })];
}
function box(x, y, w) {
    const h = 0.62 * w, dx = 0.42 * w, dy = -0.3 * w;
    const F = [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], back = F.map(([a, b]) => [a + dx, b + dy]);
    const dash = { dash: true, op: 0.55 };
    return [line(back[0], back[1], dash), line(back[0], back[3], dash), line(F[0], back[0], dash),
        poly(F), poly([F[3], F[2], back[2], back[3]]), poly([F[1], back[1], back[2], F[2]])];
}

// diagram: { type:'similar-pair', solid?:true, small:{cap,side?}, big:{cap,side?} }
export function similarPairPrims({ solid, small, big }) {
    const items = [], y = 100;
    let x = 0;
    for (const [d, w] of [[small, 52], [big, 82]]) {
        const span = w * (solid ? 1.42 : 1.24);
        items.push(...(solid ? box : flatShape)(x, y, w));
        const cx = x + (solid ? w / 2 : 0.1 * w + w / 2);
        if (d.side) items.push(lbl(cx, y + 13, d.side, { missing: /^\?/.test(d.side), size: 10.5 }));
        if (d.cap) items.push(text(x + span / 2, y + (d.side ? 29 : 17), d.cap, { size: 10.5, bold: true }));
        x += span + 46;
    }
    items.push(notToScale(0, y + (small.cap ? 31 : 29)));
    return fitPrims(items, 6);
}
