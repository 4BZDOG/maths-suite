// renderers/diagramCubes.js
// Stacks of cubes on isometric axes, and the flat views of a solid (front, right side, top).
//
// diagram: { type:'cubes', heights?, views?, arrows?, essential:true }
//   heights : cubes in each column of the stack. heights[r][c]: row r counts from the front to the
//             back, column c from left to right as seen from the front.
//   arrows  : false hides the "Front" and "Right side" arrows (default: shown with a stack)
//   views   : [{ s, rows }] flat drawings with the caption `s`. `rows` run from top to bottom; a cell
//             is 0 (empty), 1 (a square) or a string written inside the square.
// With a stack, up to four views sit beside it in two columns. Without one they stand in a row.
import { poly, line, text, fitPrims } from './diagramKit.js';

const COS = Math.sqrt(3) / 2;
const CAPTION = 11;

/**
 * The visible part of a stack. On isometric axes every cube face covers two triangles of one lattice,
 * so the nearest face in each triangle gives the exact drawing, with nothing drawn behind it.
 * A lattice point (p, q) is the corner of a cube at (c, r, z) with p = c - z and q = r + z.
 * Returns Map 'L p q' | 'U p q' → { id, side }.
 */
export function visibleFaces(heights) {
    const cubes = [];
    heights.forEach((row, r) => row.forEach((h, c) => { for (let z = 0; z < h; z++) cubes.push([c, r, z]); }));
    cubes.sort((a, b) => (a[0] - a[1] + a[2]) - (b[0] - b[1] + b[2]));   // furthest from the viewer first
    const seen = new Map();
    for (const [c, r, z] of cubes) {
        const p = c - z, q = r + z, face = (side, ...tris) => tris.forEach(t => seen.set(t, { id: `${c} ${r} ${z} ${side}`, side }));
        face('top', `L ${p - 1} ${q + 1}`, `U ${p - 1} ${q + 1}`);
        face('front', `L ${p} ${q}`, `U ${p - 1} ${q}`);
        face('right', `U ${p} ${q}`, `L ${p} ${q + 1}`);
    }
    return seen;
}

/**
 * True when the drawing can mean only this stack: the whole top of every column shows, and a cube
 * standing on any empty square would show too.
 */
export function readsClearly(heights) {
    const wholeTops = (H) => {
        const n = new Map();
        for (const { id, side } of visibleFaces(H).values()) if (side === 'top') n.set(id, (n.get(id) || 0) + 1);
        return (r, c) => n.get(`${c} ${r} ${H[r][c] - 1} top`) === 2;
    };
    const shows = wholeTops(heights), each = (test) => heights.every((row, r) => row.every((h, c) => test(h, r, c)));
    return each((h, r, c) => !h || shows(r, c))
        && each((h, r, c) => h || wholeTops(heights.map((row, i) => row.map((x, j) => (i === r && j === c ? 1 : x))))(r, c));
}

const FILL = { top: 'none', front: 'gtint', right: 'gshade' };

function stackPrims(heights, arrows) {
    const R = heights.length, C = heights[0].length, H = Math.max(...heights.flat());
    const s = Math.min(22, 130 / ((C + R) * COS), 105 / ((C + R) / 2 + H));
    const at = (p, q) => [(p + q) * COS * s, (p - q) * 0.5 * s];
    const seen = visibleFaces(heights), idAt = (k) => seen.get(k)?.id;
    const items = [], edges = [];
    const corners = { L: (p, q) => [[p, q], [p + 1, q], [p, q + 1]], U: (p, q) => [[p + 1, q + 1], [p + 1, q], [p, q + 1]] };
    for (const [key, f] of seen) {
        const [t, p, q] = key.split(' '), P = +p, Q = +q;
        if (FILL[f.side] !== 'none') items.push(poly(corners[t](P, Q).map(v => at(...v)), { fill: FILL[f.side], stroke: 'none', sw: 0 }));
        // An edge shows where the two triangles beside it belong to different faces.
        const beside = t === 'L'
            ? [[`U ${P} ${Q}`, [P + 1, Q], [P, Q + 1]], [`U ${P} ${Q - 1}`, [P, Q], [P + 1, Q]], [`U ${P - 1} ${Q}`, [P, Q], [P, Q + 1]]]
            : [[`L ${P} ${Q}`, [P + 1, Q], [P, Q + 1]], [`L ${P} ${Q + 1}`, [P, Q + 1], [P + 1, Q + 1]], [`L ${P + 1} ${Q}`, [P + 1, Q], [P + 1, Q + 1]]];
        for (const [k, a, b] of beside) if (idAt(k) !== f.id && (t === 'L' || !seen.has(k))) edges.push([a, b]);
    }
    // Edges that carry straight on are joined, so the outline prints as whole lines.
    const byLine = new Map();
    for (const [a, b] of edges) {
        const dp = b[0] - a[0], key = `${dp} ${dp > 0 ? a[1] : dp < 0 ? a[0] + a[1] : a[0]}`;
        if (!byLine.has(key)) byLine.set(key, []);
        byLine.get(key).push({ along: dp > 0 ? a[0] : a[1], a, b });
    }
    for (const run of byLine.values()) {
        run.sort((x, y) => x.along - y.along);
        let cur = null;
        for (const e of run) {
            if (cur && cur[1][0] === e.a[0] && cur[1][1] === e.a[1]) { cur[1] = e.b; continue; }
            if (cur) items.push(line(...cur.map(v => at(...v)), { sw: 1.4 }));
            cur = [e.a, e.b];
        }
        items.push(line(...cur.map(v => at(...v)), { sw: 1.4 }));
    }
    if (arrows) {
        const pointer = (m, [ux, uy], s1) => {
            const tip = [m[0] + ux * 6, m[1] + uy * 6], tail = [m[0] + ux * 24, m[1] + uy * 24], n = [-uy, ux];
            items.push(line(tail, tip, { stroke: 'l', sw: 1.2, op: 0.8 }),
                poly([tip, [tip[0] + ux * 6 + n[0] * 2.6, tip[1] + uy * 6 + n[1] * 2.6], [tip[0] + ux * 6 - n[0] * 2.6, tip[1] + uy * 6 - n[1] * 2.6]], { fill: 'l', stroke: 'l', sw: 0.6 }),
                text(tail[0] + ux * 3, tail[1] + 11, s1, { size: 10 }));
        };
        pointer(at(C / 2, 0), [-COS, 0.5], 'Front');
        pointer(at(C, R / 2), [COS, 0.5], 'Right side');
    }
    return items;
}

function viewPrims({ s, rows }, CELL) {
    const items = [], W = rows[0].length * CELL, H = rows.length * CELL;
    rows.forEach((row, j) => row.forEach((v, i) => {
        if (!v) return;
        const [x, y] = [i * CELL, j * CELL];
        items.push(poly([[x, y], [x + CELL, y], [x + CELL, y + CELL], [x, y + CELL]], { fill: 'gtint', sw: 1.3 }));
        if (typeof v === 'string') items.push(text(x + CELL / 2, y + CELL / 2 + 3.4, v, { size: CELL > 14 ? 11 : 9.5 }));
    }));
    if (s) items.push(text(W / 2, H + 13, s, { size: CAPTION, bold: s.length === 1 }));
    return items;
}

export function cubesPrims({ heights, views = [], arrows = true }) {
    const items = [], place = (P, dx, dy) => { for (const it of P.items) {
        if (it.pts) it.pts = it.pts.map(([x, y]) => [x + dx, y + dy]);
        if (it.x != null) { it.x += dx; it.y += dy; }
        items.push(it);
    } };
    const flat = views.map(v => fitPrims(viewPrims(v, !heights && views.length === 1 ? 20 : 14), 0));
    if (!heights) {
        let x = 0;
        const h = Math.max(...flat.map(f => f.h));
        for (const f of flat) { place(f, x, h - f.h); x += f.w + 20; }
        return fitPrims(items, 5);
    }
    const stack = fitPrims(stackPrims(heights, arrows), 0);
    if (!flat.length) return fitPrims(stack.items, 5);
    const cols = flat.length > 1 ? 2 : 1, colW = Math.max(...flat.map(f => f.w)), rowH = Math.max(...flat.map(f => f.h)), nRows = Math.ceil(flat.length / cols);
    const total = nRows * rowH + (nRows - 1) * 12, h = Math.max(stack.h, total);
    place(stack, 0, (h - stack.h) / 2);
    flat.forEach((f, i) => place(f, stack.w + 22 + (i % cols) * (colW + 18) + (colW - f.w) / 2, (h - total) / 2 + Math.floor(i / cols) * (rowH + 12) + rowH - f.h));
    return fitPrims(items, 5);
}
