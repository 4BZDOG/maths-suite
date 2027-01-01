// renderers/diagramKit.js
// The drawing kit every diagram builder shares: primitive constructors, the canvas fit, and the
// helpers that place a label clear of the strokes and of other labels. No diagram type lives here
// (see diagramPrims.js, which also describes the primitives and their colour keys).

// Print-safe shades (core/ink.js): the outline and the missing-value "?" must
// read on paper and on a greyscale printer. #10b981 / #ef4444 were 2.5:1 and
// 3.8:1 on white and printed as pale grey.
export const GC = '#047857';   // emerald-700, 5.5:1
export const MC = '#b91c1c';   // red-700, 6.5:1

export const poly   = (pts, o = {}) => ({ t: 'poly', pts, fill: 'tint', stroke: 'g', sw: 1.8, ...o });
export const path   = (pts, o = {}) => ({ t: 'path', pts, stroke: 'g', sw: 1.5, ...o });
export const line   = (a, b, o = {}) => path([a, b], o);
export const circle = (cx, cy, r, o = {}) => ({ t: 'circle', cx, cy, r, fill: 'none', stroke: 'g', sw: 1.8, ...o });
export const text   = (x, y, s, o = {}) => ({ t: 'text', x, y, s, anchor: 'middle', size: 10, color: 'l', ...o });

// Points along an ellipse arc, angles in radians (y down: a=0 right, π/2 bottom).
export function ellipsePts(cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 48) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return pts;
}

// Bounding box of a list of primitives (text width estimated from font size).
export function bboxOf(items) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    for (const it of items) {
        if (it.pts) it.pts.forEach(([x, y]) => add(x, y));
        else if (it.t === 'circle') { add(it.cx - it.r, it.cy - it.r); add(it.cx + it.r, it.cy + it.r); }
        else if (it.t === 'text') {
            // The PDF draws `p` (a plain-text form, often longer) where it is given, so
            // the canvas must hold that width, not the preview's shorter `s`.
            const w = String(it.p != null ? it.p : it.s).length * it.size * 0.55;
            const l = it.anchor === 'end' ? it.x - w : it.anchor === 'start' ? it.x : it.x - w / 2;
            add(l, it.y - it.size * 0.8); add(l + w, it.y + it.size * 0.25);
        }
    }
    return { x0, y0, x1, y1 };
}

// Crop the canvas to the drawn content (+ padding) so a diagram uses all the
// room it is given on screen and in the PDF, and nothing can ever be clipped.
export function fitPrims(items, pad = 6) {
    const b = bboxOf(items);
    const dx = pad - b.x0, dy = pad - b.y0;
    for (const it of items) {
        if (it.pts) it.pts = it.pts.map(([x, y]) => [x + dx, y + dy]);
        if (it.x != null) { it.x += dx; it.y += dy; }
        if (it.cx != null) { it.cx += dx; it.cy += dy; }
    }
    return { w: Math.ceil(b.x1 - b.x0 + 2 * pad), h: Math.ceil(b.y1 - b.y0 + 2 * pad), items };
}

// ─── Angles and labels ───────────────────────────────────────────────────────
// ─── Trigonometry: applications scenes, bearings, cuboid diagonals ───────────
// Angle arc at (vx,vy) from direction dirA to dirB (screen vectors), shorter way.
export function angArc(vx, vy, r, dirA, dirB) {
    const a0 = Math.atan2(dirA[1], dirA[0]);
    let d = Math.atan2(dirB[1], dirB[0]) - a0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    return { pts: ellipsePts(vx, vy, r, r, a0, a0 + d, 18), mid: a0 + d / 2 };
}
// Label helper: a missing value renders red + bold.
export const lbl = (x, y, s, { missing = false, size = 11, ...o } = {}) =>
    text(x, y, s, { size, ...(missing ? { color: 'm', bold: true } : {}), ...o });
// Unit suffix for a measurement label (" cm"), or '' when the generator gave none.
export const sfx = (unit) => (unit ? ` ${unit}` : '');
// Right-angle corner mark: legs go from (vx,vy) along unit directions a and b.
export const rAng = (vx, vy, ax, ay, bx, by, s = 7, sw = 1.3) =>
    path([[vx + ax * s, vy + ay * s], [vx + (ax + bx) * s, vy + (ay + by) * s], [vx + bx * s, vy + by * s]], { sw });
// Angle arc at v between the rays towards p1 and p2 (shorter way round).
export const arcAt = (v, p1, p2, r, o = {}) => {
    const d1 = [p1[0] - v[0], p1[1] - v[1]], d2 = [p2[0] - v[0], p2[1] - v[1]];
    if (!Math.hypot(...d1) || !Math.hypot(...d2)) return [];
    return [path(angArc(v[0], v[1], r, d1, d2).pts, { sw: 1.3, ...o })];
};
export const dimTicks = (a, b, tk, o = { stroke: 'g', sw: 1, op: 0.5 }) => {
    // dimension line a→b with end ticks perpendicular to it (tk half-length)
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * tk, ny = (b[0] - a[0]) / L * tk;
    return [line(a, b, o), line([a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny], o), line([b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], o)];
};
export const cornerMarks = (x0, y0, dw, dh, s = 7) => [
    rAng(x0, y0, 1, 0, 0, 1, s, 1.2), rAng(x0 + dw, y0, -1, 0, 0, 1, s, 1.2),
    rAng(x0, y0 + dh, 1, 0, 0, -1, s, 1.2), rAng(x0 + dw, y0 + dh, -1, 0, 0, -1, s, 1.2),
];
export const dashG = { stroke: 'g', sw: 1.3, dash: true, op: 0.85 };

// Clear space kept between a label's text and any stroke it names, in diagram
// units. The PDF fits these diagrams at about 0.25 mm a unit, so 6 units is
// roughly the 1.5 mm asked for; the preview scales the same way.
export const LABEL_GAP = 6;
// A minus sign is wider than a digit, and it stands at the end that meets the next label.
const textEm = (s) => String(s).length * 0.55 + (/^[-−]/.test(s) ? 0.2 : 0);
// Approximate text box of a label at (x, y) with the given anchor, as bboxOf()
// measures it (the box is 0.55 em a character wide, 0.8 em above the baseline).
export function labelBox(s, size, x, y, anchor = 'middle') {
    const w = textEm(s) * size;
    const x0 = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2;
    return { x0, x1: x0 + w, y0: y - size * 0.8, y1: y + size * 0.25 };
}
// Half-width and half-height of that box, for offsetting a label from a stroke.
export const labelHalf = (s, size) => ({ hw: textEm(s) * size / 2, hh: size * 0.525 });
// Baseline offset that centres the text's box on a point (the box centre sits
// 0.275 em above the baseline).
export const centreBase = (size) => size * 0.275;
/** Splits words into lines of at most `chars` characters (a longer word keeps a line to itself). */
export function wrapWords(s, chars) {
    return String(s).split(' ').reduce((l, w) => { const last = l[l.length - 1]; if (last != null && last.length + 1 + w.length <= chars) l[l.length - 1] = `${last} ${w}`; else l.push(w); return l; }, []);
}
// True when the segment a→b passes within `gap` of the box (sampled every half unit).
export function segNearBox(box, a, b, gap) {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    for (let i = 0; i <= n; i++) {
        const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n;
        if (x > box.x0 - gap && x < box.x1 + gap && y > box.y0 - gap && y < box.y1 + gap) return true;
    }
    return false;
}
// Strokes (as segments) and text boxes already drawn in `items`: the obstacles a
// new label must keep clear of. Circles contribute their outline.
export function obstaclesOf(items) {
    const segs = [], boxes = [];
    for (const it of items) {
        if (it.t === 'poly' || it.t === 'path') {
            const p = it.pts;
            for (let i = 0; i < p.length - 1; i++) segs.push([p[i], p[i + 1]]);
            if (it.t === 'poly' && p.length > 2) segs.push([p[p.length - 1], p[0]]);
        } else if (it.t === 'circle') {
            let prev = null;
            for (let i = 0; i <= 48; i++) {
                const a = (i / 48) * Math.PI * 2, q = [it.cx + it.r * Math.cos(a), it.cy + it.r * Math.sin(a)];
                if (prev) segs.push([prev, q]);
                prev = q;
            }
        } else if (it.t === 'text') boxes.push(labelBox(it.s, it.size, it.x, it.y, it.anchor));
    }
    return { segs, boxes };
}
// True when a label of `s` at candidate c keeps `clear` units from every stroke and every
// other label (the boxes of text and of earlier labels must not touch either).
export function clearSpot(c, s, size, ob, labelBoxesList, clear = LABEL_GAP) {
    const box = labelBox(s, size, c.x, c.y, c.anchor);
    if (ob.segs.some(([a, b]) => segNearBox(box, a, b, clear))) return false;
    return !ob.boxes.some(o => o.x0 < box.x1 + 2 && o.x1 > box.x0 - 2 && o.y0 < box.y1 + 2 && o.y1 > box.y0 - 2)
        && !labelBoxesList.some(o => o.x0 < box.x1 + 2 && o.x1 > box.x0 - 2 && o.y0 < box.y1 + 2 && o.y1 > box.y0 - 2);
}
// First candidate centre (cx, cy) whose text box clears every stroke and every
// existing label. Falls back to the first candidate when none is clear.
export function freeSpot(cands, s, size, anchor, ob, gap = LABEL_GAP) {
    for (const c of cands) {
        const box = labelBox(s, size, c.x, c.y, c.anchor ?? anchor);
        if (ob.segs.some(([a, b]) => segNearBox(box, a, b, gap))) continue;
        if (ob.boxes.some(o => o.x0 < box.x1 + 2 && o.x1 > box.x0 - 2 && o.y0 < box.y1 + 2 && o.y1 > box.y0 - 2)) continue;
        return c;
    }
    return cands[0];
}

// Position for a label centred on side P→Q, pushed off the side along its normal
// (the normal that points away from `away`) so its text keeps LABEL_GAP clear.
export function sideLabelAt(P, Q, away, s, size) {
    const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2;
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1;
    let nx = -(Q[1] - P[1]) / L, ny = (Q[0] - P[0]) / L;
    if (nx * (away[0] - mx) + ny * (away[1] - my) > 0) { nx = -nx; ny = -ny; }
    const { hw, hh } = labelHalf(s, size);
    const d = hw * Math.abs(nx) + hh * Math.abs(ny) + LABEL_GAP;
    return { x: mx + nx * d, y: my + ny * d + centreBase(size) };
}
// Position for an angle label at vertex V, on the bisector of the angle between
// the rays to P and Q. It starts clear of the arc (radius arcR) and moves outward
// only as far as needed to clear every side in `sides` (a list of [a, b] pairs).
export function bisectorLabelAt(V, P, Q, s, size, arcR, sides, gap = LABEL_GAP) {
    const u = (p) => { const d = Math.hypot(p[0] - V[0], p[1] - V[1]) || 1; return [(p[0] - V[0]) / d, (p[1] - V[1]) / d]; };
    const [u1, u2] = [u(P), u(Q)];
    let bx = u1[0] + u2[0], by = u1[1] + u2[1];
    const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
    const { hw, hh } = labelHalf(s, size);
    const ext = hw * Math.abs(bx) + hh * Math.abs(by);
    const at = (t) => ({ x: V[0] + bx * t, y: V[1] + by * t + centreBase(size) });
    const t0 = arcR + ext + gap;
    for (let t = t0; t < t0 + 400; t += 0.5) {
        const p = at(t), box = labelBox(s, size, p.x, p.y);
        if (!sides.some(([a, b]) => segNearBox(box, a, b, gap))) return p;
    }
    return at(t0);
}

// diagram: { type:'rectangle', l, w, missing:'area'|'perimeter' }
// The spot for an angle's label inside the angle at V between the rays to P and Q: nearest the arc
// (radius arcR) and the bisector, clear of the strokes and labels in `ob`. Tries each size in turn
// and returns { x, y, size }, or null when there is no room. `inView` rejects a spot with a line
// between it and V; a spot nearer to one of the vertices in `others` than to V is a last choice.
export function angleSpot(V, P, Q, s, { sizes = [11], arcR = 11, ob, gap = 2.5, reach = 62, inView = () => true, others = [] }) {
    const u = (p) => { const d = Math.hypot(p[0] - V[0], p[1] - V[1]) || 1; return [(p[0] - V[0]) / d, (p[1] - V[1]) / d]; };
    const [u1, u2] = [u(P), u(Q)], sum = [u1[0] + u2[0], u1[1] + u2[1]], L = Math.hypot(...sum);
    const b = L < 1e-6 ? [-u1[1], u1[0]] : [sum[0] / L, sum[1] / L];
    const half = Math.acos(Math.max(-1, Math.min(1, u1[0] * b[0] + u1[1] * b[1])));
    for (const size of sizes) {
        const { hw, hh } = labelHalf(s, size), cands = [];
        for (let r = arcR + 2; r <= arcR + reach; r += 1.5) for (const t of [0, 0.3, -0.3, 0.55, -0.55, 0.75, -0.75]) {
            const c = Math.cos(t * half), n = Math.sin(t * half);
            const d = [b[0] * c - b[1] * n, b[1] * c + b[0] * n];
            const far = r + hw * Math.abs(d[0]) + hh * Math.abs(d[1]), at = [V[0] + d[0] * far, V[1] + d[1] * far];
            const nearer = others.some(o => Math.hypot(o[0] - at[0], o[1] - at[1]) < far + 8);
            cands.push({ x: at[0], y: at[1] + centreBase(size), at, cost: far + 12 * Math.abs(t) + (nearer ? 25 : 0) });
        }
        const best = cands.sort((p, q) => p.cost - q.cost).find(c => clearSpot(c, s, size, ob, [], gap) && inView(V, c.at));
        if (best) return { x: best.x, y: best.y, size };
    }
    return null;
}
/**
 * Adds a label beside the point m to `items`, at the first spot that is clear of every stroke and
 * label already there. `ways` are the directions to try, best first. m can be a list of points, for
 * a length that shows on more than one edge of a solid.
 */
// With `within`, only spots where it is true will do, and nothing is drawn (false) when none of them is clear.
export function placeLabel(items, s, m, ways, { asked = false, size = 10.5, clear = 2.5, within } = {}) {
    const { hw, hh } = labelHalf(s, size), cands = [], points = Array.isArray(m[0]) ? m : [m];
    for (const [x, y] of points) for (const [nx, ny] of ways) for (const extra of points.length > 1 ? [0, 4, 9] : [0, 4, 9, 15, 22, 28]) for (const along of [0, 8, -8, 16, -16]) {
        const d = hw * Math.abs(nx) + hh * Math.abs(ny) + LABEL_GAP + 1 + extra;
        cands.push({ x: x + nx * d - ny * along, y: y + ny * d + nx * along + centreBase(size) });
    }
    const ob = obstaclesOf(items), spots = within ? cands.filter(c => within(c) && clearSpot({ ...c, anchor: 'middle' }, s, size, ob, [], clear)) : cands;
    if (!spots.length) return false;
    const at = freeSpot(spots, s, size, 'middle', ob, clear);
    items.push(lbl(at.x, at.y, s, { missing: asked, size }));
    return true;
}
export const notToScale = (x, y) => text(x, y, 'Not to scale', { anchor: 'start', size: 8.5, color: 'l', op: 0.8 });
