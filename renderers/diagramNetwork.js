// renderers/diagramNetwork.js
// Networks with weights, flows and cuts, projects with activities on the edges, and Gantt charts.
// All of them read a network from core/networks.js; what is highlighted (a shortest path, a spanning
// tree, a cut, the critical path) is worked out from that data here and never passed in as a picture.

import { poly, path, line, circle, text, centreBase, fitPrims, obstaclesOf } from './diagramKit.js';
import { niceStep, strokeHitsRect } from './diagramGrid.js';
import { arrowHead, putLabel } from './diagramMarks.js';
import { shortestPath, spanningTree, maxFlow, criticalPath, verticesOf } from '../core/networks.js';

const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const R = 9.5;                                    // a vertex with its name inside
const insideName = (v) => String(v).length <= 2;

/** Where each vertex goes on the canvas, as Map vertex → [x, y]. */
export function placeVertices(net, W = verticesOf(net).every(insideName) ? 270 : 232, H = 132) {
    const vs = verticesOf(net), pts = vs.map(v => net.at[v]), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1;
    const kx = W / w, ky = Math.min(H / h, kx * 1.5);          // never stretched far out of shape
    return new Map(vs.map((v, i) => [v, [(pts[i][0] - Math.min(...xs)) * Math.min(kx, ky * 2), (Math.max(...ys) - pts[i][1]) * ky]]));
}
// The points of an edge between the rims of its vertices; `bend` bows it to its left (−1…1).
function edgePoints(p, q, bend, rp, rq) {
    const L = dist(p, q), n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L], k = bend * L / 2;
    const at = (t) => [p[0] + (q[0] - p[0]) * t + n[0] * k * 4 * t * (1 - t) * 0.5, p[1] + (q[1] - p[1]) * t + n[1] * k * 4 * t * (1 - t) * 0.5];
    const all = bend ? Array.from({ length: 33 }, (_, i) => at(i / 32)) : [p, q];
    const trim = (pts, c, r) => {
        let i = 1; while (i < pts.length - 1 && dist(pts[i], c) < r) i++;
        let a = pts[i - 1], b = pts[i];
        for (let s = 0; s < 20; s++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (dist(m, c) < r) a = m; else b = m; }
        return [b, ...pts.slice(i)];
    };
    return trim(trim(all, p, rp).reverse(), q, rq).reverse();
}
const along = (pts, t) => {
    const legs = pts.slice(1).map((q, i) => dist(pts[i], q)); let left = legs.reduce((s, l) => s + l, 0) * t;
    for (let i = 0; i < legs.length; i++) { if (left <= legs[i] || i === legs.length - 1) { const f = left / legs[i]; return { p: [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f], n: [(pts[i + 1][1] - pts[i][1]) / legs[i], -(pts[i + 1][0] - pts[i][0]) / legs[i]] }; } left -= legs[i]; }
};
// A label beside an edge, as near its middle as there is room for.
function edgeLabel(items, s, pts, o = {}) {
    for (const reach of [3, 9]) for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73]) {
        const { p, n } = along(pts, t), ways = n[1] <= 0 ? [n, [-n[0], -n[1]]] : [[-n[0], -n[1]], n];
        if (putLabel(items, s, p, { ways, gap: 3.8, reach, clear: 1.2, need: true, bold: true, ...o })) return;
    }
    putLabel(items, s, along(pts, 0.5).p, { gap: 3, reach: 20, bold: true, ...o });
}
/** A straight line with `side` on one side and every other vertex on the other, or null: { a, b, gap }. */
export function separate(pos, side) {
    const vs = [...pos.keys()], xs = [...pos.values()].map(p => p[0]), ys = [...pos.values()].map(p => p[1]);
    let best = null;
    for (let deg = -85; deg <= 90; deg += 5) {
        const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), at = (v) => { const [x, y] = pos.get(v); return x * c + y * s; };
        const S = vs.filter(v => side.includes(v)).map(at), T = vs.filter(v => !side.includes(v)).map(at);
        for (const [lo, hi] of [[Math.max(...S), Math.min(...T)], [Math.max(...T), Math.min(...S)]]) {
            const score = hi - lo - Math.abs(deg) * 0.12;
            if (hi - lo > 2 * R + 4 && (!best || score > best.score)) best = { score, gap: hi - lo, c, s, m: (lo + hi) / 2 };
        }
    }
    if (!best) return null;
    const box = [Math.min(...xs) - 16, Math.min(...ys) - 18, Math.max(...xs) + 16, Math.max(...ys) + 18], { c, s, m } = best;
    // the line c·x + s·y = m, cut to the box
    const ends = [];
    if (Math.abs(c) > 1e-9) for (const y of [box[1], box[3]]) { const x = (m - s * y) / c; if (x >= box[0] && x <= box[2]) ends.push([x, y]); }
    if (Math.abs(s) > 1e-9) for (const x of [box[0], box[2]]) { const y = (m - c * x) / s; if (y >= box[1] && y <= box[3]) ends.push([x, y]); }
    return { a: ends[0], b: ends[ends.length - 1], gap: best.gap };
}

// ─── Weighted network ───────────────────────────────────────────────────────
// diagram: { type:'weighted-network', net, W?, H?, unit?,   edges with no weights at all are allowed: ['A', 'B']
//            path?: ['A','F'], tree?: true,          highlights the shortest path or a minimum spanning tree
//            flow?: ['S','T'] | true,                prints flow/capacity: the greatest flow, or the flows in the edges
//            cut?: ['S','A',…] | { min: ['S','T'] }  a dashed line with those vertices on the source's side
//            hide?: [edge indices],                  weights to find, printed as "?"
//            blank?: [edge indices] | true,          edges with no weight, for a student to write in
//            omit?: [edge indices] | true,           edges left for a student to draw (true: the vertices alone)
//            ties?: true }                           allows a marked answer that is one of several (diagramCheck.js)
export function weightedNetworkPrims({ net, W, H, path: route, tree, flow, cut, hide = [], blank = [], omit = [] }) {
    const missed = (list, i) => list === true || list.includes(i), pos = placeVertices(net, W, H), r = (v) => (insideName(v) ? R : 3.2);
    const lit = new Set(route ? shortestPath(net, ...route).edges : tree ? spanningTree(net).edges : []);
    const flows = Array.isArray(flow) ? maxFlow(net, ...flow).flows : flow ? net.edges.map(e => e[3]?.flow ?? 0) : null;
    const items = [], runs = net.edges.map(([a, b, , o = {}]) => edgePoints(pos.get(a), pos.get(b), o.bend || 0, r(a), r(b)));
    runs.forEach((pts, i) => {
        if (missed(omit, i)) return;
        const on = lit.has(i), color = on ? 'm' : lit.size ? 'l' : 'g', last = pts[pts.length - 1];
        const run = net.directed ? shorten(pts, 6) : pts;
        items.push(path(run, { stroke: color, sw: on ? 4 : lit.size ? 1 : 1.4 }));
        if (net.directed) items.push(arrowHead(pts[pts.length - 2], last, { size: on ? 10 : 7.5, color }));
    });
    const side = Array.isArray(cut) ? cut : cut ? maxFlow(net, ...cut.min).side : null, slice = side && separate(pos, side);
    if (slice) items.push(line(slice.a, slice.b, { stroke: 'l', sw: 1.6, dash: true }));
    drawVertices(items, pos);
    net.edges.forEach(([, , w], i) => w == null || missed(omit, i) || missed(blank, i) || edgeLabel(items, hide.includes(i) ? '?' : flows ? `${flows[i]}/${w}` : String(w), runs[i], hide.includes(i) ? { missing: true, color: 'm' } : {}));
    nameVertices(items, pos);
    if (slice) putLabel(items, 'cut', slice.a[1] < slice.b[1] ? slice.a : slice.b, { ways: [[1, 0], [-1, 0], [0, -1]], gap: 3 });
    return fitPrims(items, 5);
}
function shorten(pts, by) {
    const out = [...pts], q = out.pop(); let p = out[out.length - 1], left = by;
    let end = q; while (dist(p, end) <= left && out.length > 1) { left -= dist(p, end); end = out.pop(); p = out[out.length - 1]; }
    const L = dist(p, end); return [...out, [end[0] + (p[0] - end[0]) * left / L, end[1] + (p[1] - end[1]) * left / L]];
}
function drawVertices(items, pos) {
    for (const [v, [x, y]] of pos) {
        items.push(circle(x, y, insideName(v) ? R : 3.2, { fill: insideName(v) ? 'none' : 'l', stroke: 'l', sw: insideName(v) ? 1.3 : 0 }));
        if (insideName(v)) items.push(text(x, y + centreBase(10), String(v), { size: 10, bold: true }));
    }
}
function nameVertices(items, pos) {
    const mid = [...pos.values()].reduce((s, p) => [s[0] + p[0] / pos.size, s[1] + p[1] / pos.size], [0, 0]);
    for (const [v, p] of pos) if (!insideName(v)) putLabel(items, String(v), p, { ways: [[p[0] - mid[0], (p[1] - mid[1]) * 2], [0, -1], [0, 1]], gap: 5, bold: true });
}

// ─── Activity network ───────────────────────────────────────────────────────
// diagram: { type:'activity-network', net, W?, H?,
//            times?: true | 'blank' | 'early',  a box at each event: EST on the left, LST on the right
//            critical?: true,                   draws the critical path heavier, in red (ties: true allows several)
//            numbered?: true }                  prints each event's name in its circle
export function activityNetworkPrims({ net, times, W, H = 118, critical, numbered }) {
    const scan = criticalPath(net), wide = scan.time >= 100, pos = placeVertices(net, W ?? (times ? (wide ? 222 : 246) : 290), H), r = numbered ? R : 4.5, items = [];
    const runs = net.edges.map(([a, b, , o = {}]) => edgePoints(pos.get(a), pos.get(b), o.bend || 0, r, r));
    runs.forEach((pts, i) => {
        const on = critical && scan.edges.includes(i), color = on ? 'm' : critical ? 'l' : 'g';
        items.push(path(shorten(pts, 6), { stroke: color, sw: on ? 4 : critical ? 1 : 1.4, dash: !!net.edges[i][3]?.dummy }), arrowHead(pts[pts.length - 2], pts[pts.length - 1], { size: on ? 10 : 7.5, color }));
    });
    for (const [v, [x, y]] of pos) {
        items.push(circle(x, y, r, { fill: numbered ? 'none' : 'l', stroke: 'l', sw: numbered ? 1.3 : 0 }));
        if (numbered) items.push(text(x, y + centreBase(10), String(v), { size: 10, bold: true }));
    }
    if (times) for (const [v, p] of pos) {
        const { early, late } = scan.events.get(v), bw = wide ? 42 : 32, bh = 15, spot = boxSpot(items, p, bw, bh, r);
        items.push(poly([[spot[0], spot[1]], [spot[0] + bw, spot[1]], [spot[0] + bw, spot[1] + bh], [spot[0], spot[1] + bh]], { fill: 'none', stroke: 'l', sw: 1 }),
            line([spot[0] + bw / 2, spot[1]], [spot[0] + bw / 2, spot[1] + bh], { stroke: 'l', sw: 1 }));
        if (times !== 'blank') items.push(text(spot[0] + bw / 4, spot[1] + bh / 2 + centreBase(9.5), String(early), { size: 9.5, bold: true }));
        if (times === true) items.push(text(spot[0] + bw * 0.75, spot[1] + bh / 2 + centreBase(9.5), String(late), { size: 9.5, bold: true, color: early === late && critical ? 'm' : 'l' }));
    }
    net.edges.forEach(([, , w, o = {}], i) => { if (!o.dummy) edgeLabel(items, `${o.name}, ${w}`, runs[i]); });
    return fitPrims(items, 5);
}
// Room for an event's box: above, below, then further out.
function boxSpot(items, [x, y], bw, bh, r) {
    const solid = obstaclesOf(items.filter(it => it.t === 'text')).boxes, polys = items.filter(it => it.t !== 'text');
    const tries = [];
    for (const d of [4, 9, 15, 22]) for (const [i, [dx, dy]] of [[0, -1], [0, 1], [-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1], [-1, 0], [1, 0]].entries())
        tries.push({ p: [x + dx * (bw / 2 + (dy ? 0 : r + d)) - bw / 2, y + dy * (bh / 2 + r + d) - bh / 2], cost: d + i * 0.6 });
    tries.sort((a, b) => a.cost - b.cost);
    const free = ({ p }) => { const b = { x0: p[0] - 1.5, y0: p[1] - 1.5, x1: p[0] + bw + 1.5, y1: p[1] + bh + 1.5 }; return !polys.some(it => strokeHitsRect(it, b)) && !solid.some(q => q.x0 < b.x1 && q.x1 > b.x0 && q.y0 < b.y1 && q.y1 > b.y0); };
    return (tries.find(free) ?? tries[0]).p;
}

// ─── Gantt chart ────────────────────────────────────────────────────────────
// diagram: { type:'gantt', net, unit?: 'days', float?: false, plain?: true }
//   One row for each activity from its earliest start, the critical ones dark, its float dashed.
//   plain draws every activity alike and no key, for a question that asks which ones are critical.
export function ganttPrims({ net, unit = 'days', float = true, plain = false, W = 250 }) {
    const { time, activities } = criticalPath(net), row = Math.min(16, 140 / activities.length), step = Math.max(1, niceStep(time, 12));
    const X = (t) => t * W / time, items = [], h = row * activities.length;
    for (let t = 0; t <= time + 1e-9; t += step) items.push(line([X(t), 0], [X(t), h], { stroke: 'l', sw: 0.6, op: 0.35 }), text(X(t), h + 11, String(t), { size: 8.5 }));
    if (time % step) items.push(line([X(time), 0], [X(time), h], { stroke: 'l', sw: 0.6, op: 0.35 }));
    activities.forEach((a, i) => {
        const y0 = i * row + 2, y1 = (i + 1) * row - 2, box = (p, q) => [[X(p), y0], [X(q), y0], [X(q), y1], [X(p), y1]];
        if (float && !plain && a.float) items.push(poly(box(a.eft, a.lft), { fill: 'none', stroke: 'l', sw: 0.9, dash: true }));
        items.push(poly(box(a.est, a.eft), { fill: a.critical && !plain ? 'g' : 'tint', stroke: a.critical && !plain ? 'g' : 'l', sw: 1.1 }), text(-6, i * row + row / 2 + centreBase(10), a.name, { anchor: 'end', size: 10, bold: true }));
    });
    items.push(line([0, 0], [0, h], { stroke: 'l', sw: 1.2 }), line([0, h], [W, h], { stroke: 'l', sw: 1.2 }), text(W / 2, h + 23, `Time (${unit})`, { size: 9 }));
    if (plain) return fitPrims(items, 4);
    // the key
    let x = 0; const ky = h + 32;
    for (const [s, o] of [['critical', { fill: 'g', stroke: 'g', sw: 1 }], ['not critical', { fill: 'tint', stroke: 'l', sw: 1 }], ...(float && activities.some(a => a.float) ? [['float', { fill: 'none', stroke: 'l', sw: 0.9, dash: true }]] : [])]) {
        items.push(poly([[x, ky], [x + 14, ky], [x + 14, ky + 8], [x, ky + 8]], o), text(x + 18, ky + 7, s, { anchor: 'start', size: 9 }));
        x += 34 + s.length * 5;
    }
    return fitPrims(items, 4);
}
