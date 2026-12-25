// renderers/diagramShapes.js
// Primary-stage shape diagrams: named two-dimensional shapes, and shapes drawn on a square grid.
// Built from the shared kit, so the preview and the PDF draw the same primitives.
//
// shapes     : { shapes:[{ kind, rot?, s?, axis?:[a, b], marks? }], marks?, essential }
//   one or more shapes in a row, each from SHAPE_KINDS (shapeGeometry.js) turned `rot` degrees, with
//   its label `s` under it (A, B, C …). `axis` draws a dashed line through two points of the shape
//   (a corner number, or 'm2' for the middle of side 2), for symmetry questions. `marks` (on the
//   shape or the whole diagram) adds equal-side ticks and right-angle marks.
// grid-shape : { cols, rows, cells?, halves?, groups?:[{ cells, halves?, s }], outline?, axis?, essential }
//   a cols × rows grid of squares with cells [col, row] shaded. A half is [col, row, corner]: the
//   triangle at that corner ('tl', 'tr', 'bl', 'br') of the square. Groups are separate shapes on the
//   same grid, each labelled. `outline` draws the boundary of the shaded cells boldly (perimeter by
//   counting); `axis` { x } or { y } draws a dashed mirror line along a grid line; `frame` [x, y, w, h]
//   outlines a rectangle of squares (one to fill or finish).
import { poly, line, lbl, text, rAng, ellipsePts, fitPrims, dashG } from './diagramKit.js';
import { SHAPE_KINDS, shapeCorners, sideLengths, cornerAngles, refPoint } from './shapeGeometry.js';

const SLOT = 70;

function curvePts(curve) {
    if (curve === 'circle') return ellipsePts(0, 0, 24, 24, 0, 2 * Math.PI, 48);
    if (curve === 'oval') return ellipsePts(0, 0, 30, 18, 0, 2 * Math.PI, 48);
    return [...ellipsePts(0, 10, 28, 28, Math.PI, 2 * Math.PI, 32)];
}

// Ticks across the middle of each side that matches another side's length (1, 2, 3 ticks a group).
function equalSideTicks(pts, items) {
    const L = sideLengths(pts), groups = [];
    L.forEach((len, i) => {
        const g = groups.find(x => Math.abs(x.len - len) < 0.01 * len);
        if (g) g.sides.push(i); else groups.push({ len, sides: [i] });
    });
    groups.filter(g => g.sides.length > 1).slice(0, 3).forEach((g, gi) => {
        for (const i of g.sides) {
            const p = pts[i], q = pts[(i + 1) % pts.length], len = L[i];
            const u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], n = [-u[1], u[0]];
            const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
            for (let k = 0; k <= gi; k++) {
                const off = (k - gi / 2) * 3.2, cx = mx + u[0] * off, cy = my + u[1] * off;
                items.push(line([cx - n[0] * 3.5, cy - n[1] * 3.5], [cx + n[0] * 3.5, cy + n[1] * 3.5], { sw: 1.1 }));
            }
        }
    });
}

function rightAngleMarks(pts, items) {
    const A = cornerAngles(pts), n = pts.length;
    pts.forEach((v, i) => {
        if (Math.abs(A[i] - 90) > 0.5) return;
        const unit = (p) => { const d = Math.hypot(p[0] - v[0], p[1] - v[1]); return [(p[0] - v[0]) / d, (p[1] - v[1]) / d]; };
        items.push(rAng(v[0], v[1], ...unit(pts[(i + n - 1) % n]), ...unit(pts[(i + 1) % n]), 5, 1));
    });
}

export function shapesPrims({ shapes = [], marks = false }) {
    const items = [];
    shapes.forEach((sh, k) => {
        const cx = k * SLOT, kind = SHAPE_KINDS[sh.kind];
        if (!kind) return;
        const local = kind.curve ? curvePts(kind.curve) : shapeCorners(sh.kind, sh.rot || 0);
        const pts = local.map(([x, y]) => [x + cx, y]);
        items.push(poly(pts, { fill: 'gtint', sw: 1.8 }));
        if (!kind.curve && (sh.marks ?? marks)) { equalSideTicks(pts, items); rightAngleMarks(pts, items); }
        if (sh.axis && !kind.curve) {
            // The dashed line runs a little past the shape on both sides.
            const a = refPoint(pts, sh.axis[0]), b = refPoint(pts, sh.axis[1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
            items.push(line([a[0] - u[0] * 8, a[1] - u[1] * 8], [b[0] + u[0] * 8, b[1] + u[1] * 8], { ...dashG, sw: 1.4, stroke: 'm', op: 1 }));
        }
        if (sh.s != null) items.push(lbl(cx, 46, String(sh.s), { size: 11, bold: true }));
    });
    if (!items.length) items.push(text(0, 0, '?', { size: 11 }));
    return fitPrims(items, 6);
}

const HALF = { tl: [[0, 0], [1, 0], [0, 1]], tr: [[0, 0], [1, 0], [1, 1]], bl: [[0, 0], [0, 1], [1, 1]], br: [[1, 0], [1, 1], [0, 1]] };

export function gridShapePrims({ cols = 6, rows = 4, cells = [], halves = [], groups = null, outline = false, axis = null, frame = null }) {
    const c = Math.max(9, Math.min(15, 190 / cols, 120 / rows)), items = [];
    const sets = groups || [{ cells, halves }];
    for (const g of sets) {
        for (const [x, y] of g.cells || []) items.push(poly([[x * c, y * c], [(x + 1) * c, y * c], [(x + 1) * c, (y + 1) * c], [x * c, (y + 1) * c]], { fill: 'gshade', stroke: 'none', sw: 0 }));
        for (const [x, y, corner] of g.halves || []) {
            items.push(poly(HALF[corner].map(([u, v]) => [(x + u) * c, (y + v) * c]), { fill: 'gshade', stroke: 'g', sw: 1.1 }));
        }
    }
    // Grid lines over the shading, so every square can still be counted.
    for (let x = 0; x <= cols; x++) items.push(line([x * c, 0], [x * c, rows * c], { stroke: 'l', sw: 0.6 }));
    for (let y = 0; y <= rows; y++) items.push(line([0, y * c], [cols * c, y * c], { stroke: 'l', sw: 0.6 }));
    for (const g of sets) {
        const own = new Set((g.cells || []).map(([x, y]) => `${x},${y}`)), has = (x, y) => own.has(`${x},${y}`);
        if (outline || groups) {
            for (const [x, y] of g.cells || []) {
                if (!has(x, y - 1)) items.push(line([x * c, y * c], [(x + 1) * c, y * c], { sw: 1.8 }));
                if (!has(x, y + 1)) items.push(line([x * c, (y + 1) * c], [(x + 1) * c, (y + 1) * c], { sw: 1.8 }));
                if (!has(x - 1, y)) items.push(line([x * c, y * c], [x * c, (y + 1) * c], { sw: 1.8 }));
                if (!has(x + 1, y)) items.push(line([(x + 1) * c, y * c], [(x + 1) * c, (y + 1) * c], { sw: 1.8 }));
            }
        }
        if (g.s != null && g.cells?.length) {
            const xs = g.cells.map(([x]) => x), top = Math.min(...g.cells.map(([, y]) => y));
            const mid = ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * c;
            items.push(lbl(mid, top * c - 4, String(g.s), { size: 11, bold: true }));
        }
    }
    if (frame) {
        const [x, y, w, h] = frame;
        items.push(poly([[x * c, y * c], [(x + w) * c, y * c], [(x + w) * c, (y + h) * c], [x * c, (y + h) * c]], { fill: 'none', sw: 1.8 }));
    }
    if (axis) {
        const a = axis.x != null ? [[axis.x * c, -6], [axis.x * c, rows * c + 6]] : [[-6, axis.y * c], [cols * c + 6, axis.y * c]];
        items.push(line(...a, { ...dashG, sw: 1.6, stroke: 'm', op: 1 }));
    }
    return fitPrims(items, 6);
}
