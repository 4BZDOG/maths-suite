// renderers/diagramMarks.js
// Marks shared by the senior diagrams: arrows, hatched regions and a label placer that searches all
// round a point. Everything here is built from the ordinary primitives (diagramPrims.js).

import { poly, line, circle, text, labelBox, centreBase, obstaclesOf } from './diagramKit.js';
import { isGridLine, knockOutGrid, strokeHitsRect } from './diagramGrid.js';

const unit = ([ax, ay], [bx, by]) => { const d = Math.hypot(bx - ax, by - ay) || 1; return [(bx - ax) / d, (by - ay) / d]; };

/** A filled arrowhead with its tip at `tip`, pointing away from `from`. */
export function arrowHead(from, tip, { size = 7, color = 'g' } = {}) {
    const [ux, uy] = unit(from, tip), bx = tip[0] - ux * size, by = tip[1] - uy * size, w = size * 0.42;
    return poly([tip, [bx - uy * w, by + ux * w], [bx + uy * w, by - ux * w]], { fill: color, stroke: color, sw: 0.5 });
}
/** An arrow from a to b: a line that stops inside its head, so the tip stays sharp. */
export function arrow(a, b, { size = 7, stroke = 'g', sw = 1.8, dash = false, at = 1, ...o } = {}) {
    // `at` below 1 puts the head part of the way along (a directed edge, a ray)
    const [ux, uy] = unit(a, b), tip = [a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at];
    const end = at === 1 ? [b[0] - ux * size * 0.8, b[1] - uy * size * 0.8] : b;
    return [line(a, end, { stroke, sw, dash, ...o }), arrowHead(a, tip, { size, color: stroke })];
}
/** An arrow at both ends, for a distance. */
export const doubleArrow = (a, b, o = {}) => [...arrow(a, b, o), arrowHead(b, a, { size: o.size ?? 7, color: o.stroke ?? 'g' })];

/** A solid dot, or an open one for an end that is not included. */
export const dot = ([x, y], { open = false, color = 'g', r = 3 } = {}) => (open
    ? circle(x, y, r, { fill: 'white', stroke: color, sw: 1.6 })
    : circle(x, y, r, { fill: color, stroke: color, sw: 0 }));

/**
 * Hatching over every point of the box where inside(x, y) is true: sloping lines that read on a
 * photocopy, where a pale tint is lost. `lean` is 1 or −1, so two regions can be told apart.
 */
export function hatch(inside, { x0, y0, x1, y1 }, { gap = 6, lean = 1 } = {}) {
    const out = [], w = x1 - x0, h = y1 - y0, step = 1;
    for (let c = gap / 2; c < w + h; c += gap) {
        // points of the line X + Y = c, with X measured from the left (or from the right)
        const at = (t) => [lean > 0 ? x0 + t : x1 - t, y0 + c - t];
        const from = Math.max(0, c - h), to = Math.min(w, c);
        const edge = (p, q) => { for (let i = 0; i < 12; i++) { const m = (p + q) / 2; if (inside(...at(m)) === inside(...at(p))) p = m; else q = m; } return (p + q) / 2; };
        let start = null;
        for (let t = from, was = false; ; t = Math.min(to, t + step)) {
            const now = inside(...at(t));
            if (now && !was) start = t > from ? edge(t - step, t) : t;
            if ((!now || t >= to) && was && start != null) {
                const end = now ? t : edge(Math.max(from, t - step), t);
                if (end - start > 1.5) out.push(line(at(start), at(end), { stroke: 'l', sw: 0.8, op: 0.55, hatch: true }));
                start = null;
            }
            was = now;
            if (t >= to) break;
        }
    }
    return out;
}

const hits = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
/**
 * Adds the label `s` to `items` as near to the point `at` as there is room for, trying the
 * directions in `ways` (screen vectors, best first) before the rest of the circle. It keeps clear
 * of every stroke except grid lines and hatching, which it cuts, and of every other label. `within`
 * is a box it must stay in. Returns false, drawing nothing, when `need` is set and nothing is clear.
 */
export function putLabel(items, s, at, { ways = [], size = 10, gap = 5, clear = 1.6, reach = 34, within = null, need = false, ...o } = {}) {
    const free = roomFor(items, s, size, { clear, within }), w = String(s).length * size * 0.55, hh = size * 0.525;
    const round = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
    const tries = [];
    for (let r = gap; r <= gap + reach; r += 2) [...ways, ...round].forEach((d, i) => {
        const L = Math.hypot(...d) || 1, [ux, uy] = [d[0] / L, d[1] / L];
        const far = r + Math.min(w / 2 / Math.max(1e-6, Math.abs(ux)), hh / Math.max(1e-6, Math.abs(uy)));
        const like = ways.length ? Math.max(...ways.map(([p, q]) => (p * ux + q * uy) / (Math.hypot(p, q) || 1))) : 1;
        tries.push({ x: at[0] + ux * far, y: at[1] + uy * far + centreBase(size), cost: r + (1 - like) * 7 + (i < ways.length ? i * 0.4 : 1) });
    });
    tries.sort((p, q) => p.cost - q.cost);
    const spot = tries.find(free) ?? (need ? null : tries[0]);
    if (!spot) return false;
    items.push(text(spot.x, spot.y, s, { size, ...o }));
    return true;
}
// Whether a label at { x, y } keeps clear of every stroke it can't cut and of every other label.
function roomFor(items, s, size, { clear, within }) {
    const solid = items.filter(it => it.t !== 'text' && it.stroke !== 'none' && !isGridLine(it) || it.t === 'poly' && it.fill in { g: 1, m: 1, l: 1 });
    const boxes = obstaclesOf(items.filter(it => it.t === 'text')).boxes;
    return (c) => {
        const b = labelBox(s, size, c.x, c.y);
        if (within && (b.x0 < within.x0 || b.x1 > within.x1 || b.y0 < within.y0 || b.y1 > within.y1)) return false;
        const g = { x0: b.x0 - clear, x1: b.x1 + clear, y0: b.y0 - clear, y1: b.y1 + clear };
        return !boxes.some(q => hits(b, q, 1.5)) && !solid.some(it => strokeHitsRect(it, g));
    };
}
/**
 * Writes the label of a line beside it, `gap` away, so that it can't be read as another line's. `spots` are
 * the points along the line to try, best first, each { at, out }: out is the way from the line. With `cut`,
 * a crowded label may cross dashed lines, which are broken for it. Returns false when nothing is clear.
 */
export function putBeside(items, s, spots, { size = 10, gap = 3, clear = 1.6, cut = false, ...o } = {}) {
    const w = String(s).length * size * 0.55 / 2, hh = size * 0.525, soft = (it) => cut && it.t === 'path' && it.dash && it.pts.length === 2;
    const drawn = items.map(it => (soft(it) ? { ...it, hatch: true, cutFrom: it } : it)), free = roomFor(drawn, s, size, { clear, within: null });
    for (const { at, out } of spots) {
        const L = Math.hypot(...out) || 1, [ux, uy] = out.map(v => v / L), far = gap + Math.abs(ux) * w + Math.abs(uy) * hh;
        const c = { x: at[0] + ux * far, y: at[1] + uy * far + centreBase(size) };
        if (!free(c)) continue;
        if (cut) items.splice(0, items.length, ...knockOutGrid(drawn, [labelBox(s, size, c.x, c.y)]).map(it => { if (!it.cutFrom) return it; const { pts, cutFrom } = it; return { ...cutFrom, pts }; }));
        items.push(text(c.x, c.y, s, { size, ...o }));
        return true;
    }
    return false;
}
/** Spots for the label of the line PQ: its outer side first, then the other. */
export function besideLine(p, q, from, both = true) {
    let n = [q[1] - p[1], p[0] - q[0]]; const m = [(p[0] + q[0]) / 2 - from[0], (p[1] + q[1]) / 2 - from[1]], d = n[0] * m[0] + n[1] * m[1];
    if (d < -1e-6 || Math.abs(d) <= 1e-6 && n[1] < 0) n = n.map(v => -v);
    const along = [0.5, 0.43, 0.57, 0.36, 0.64, 0.29, 0.71, 0.22, 0.78].map(t => p.map((v, i) => v + (q[i] - v) * t));
    return [n, ...(both ? [n.map(v => -v)] : [])].flatMap(out => along.map(at => ({ at, out })));
}
/** The boxes of the labels in `items`, for knockOutGrid(). */
export const labelBoxes = (items) => obstaclesOf(items.filter(it => it.t === 'text')).boxes;
