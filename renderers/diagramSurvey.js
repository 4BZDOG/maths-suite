// renderers/diagramSurvey.js
// Land surveys, floor plans, the globe and towers sighted from the ground: all drawn to scale from the
// measurements in the question (core/surveys.js).

import { poly, path, line, circle, text, fitPrims, ellipsePts, centreBase } from './diagramKit.js';
import { fmtNum, niceStep } from './diagramGrid.js';
import { arrow, dot, doubleArrow, putLabel } from './diagramMarks.js';
import { cornersOf, trianglesOf, observersOf, baseline, latText, lonText } from '../core/surveys.js';

const RAD = Math.PI / 180, mid = (p, q, t = 0.5) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const mark = (v, o) => (v === '?' ? { ...o, color: 'm', bold: true, size: 13 } : o);
const three = (b) => `${String(Math.round(b)).padStart(3, '0')}°`;
// "42 m" beside a segment, off its middle; `away` is a point it must not be on the same side as, where
// another segment is near enough for the label to be read as that one's.
function measure(items, s, p, q, { away, ...o } = {}) {
    const n = [q[1] - p[1], p[0] - q[0]], sideOf = (r) => Math.sign((r[0] - p[0]) * n[0] + (r[1] - p[1]) * n[1]), bad = away ? sideOf(away) : 0;
    const ways = bad ? [n.map(v => -bad * v)] : [n, n.map(v => -v)], style = { size: 9.5, ...mark(s, o) };
    for (const reach of [7, 14]) for (const t of [0.5, 0.6, 0.4, 0.7, 0.3]) {
        if (!putLabel(items, s, mid(p, q, t), { ways, gap: 3, reach, need: true, ...style })) continue;
        const it = items[items.length - 1];
        if (!bad || sideOf([it.x, it.y - centreBase(style.size)]) !== bad) return;
        items.pop();
    }
    putLabel(items, s, mid(p, q), { ways, gap: 4, reach: 40, ...style });
}

// ─── Radial survey ──────────────────────────────────────────────────────────
// diagram: { type:'radial-survey', stations:[{ name, bearing, dist }], unit?: 'm',
//            show?: 'bearings' | 'angles',   at the corners, or between the lines
//            hide?: [names whose distance is "?"], side?: ['AB', …] (writes "?" on those boundaries) }
export function radialSurveyPrims({ stations, unit = 'm', show = 'bearings', hide = [], side = [] }) {
    const C = cornersOf({ stations }), xs = [0, ...C.map(p => p[0])], ys = [0, ...C.map(p => p[1])];
    const k = Math.min(190 / (Math.max(...xs) - Math.min(...xs)), 128 / (Math.max(...ys) - Math.min(...ys))), pts = C.map(([x, y]) => [k * x, -k * y]);
    const items = [poly(pts, { fill: 'gtint', sw: 2 }), ...pts.map(p => line([0, 0], p, { stroke: 'l', sw: 1.2 }))];
    if (show === 'bearings') items.push(line([0, 0], [0, -30], { stroke: 'l', sw: 1, dash: true }));
    const T = trianglesOf({ stations });
    if (show === 'angles') stations.forEach((s, i) => { const a = (s.bearing - 90) * RAD; items.push(path(ellipsePts(0, 0, 12 + 3 * (i % 2), 12 + 3 * (i % 2), a, a + T[i].angle * RAD, 20), { stroke: 'l', sw: 1 })); });
    items.push(dot([0, 0], { color: 'l', r: 2.6 }));
    stations.forEach((s, i) => putLabel(items, show === 'bearings' ? `${s.name} (${three(s.bearing)})` : s.name, pts[i], { ways: [pts[i]], gap: 4, size: 10, bold: true }));
    if (show === 'angles') stations.forEach((s, i) => { const a = (s.bearing + T[i].angle / 2 - 90) * RAD, u = [Math.cos(a), Math.sin(a)]; putLabel(items, `${fmtNum(T[i].angle)}°`, [13 * u[0], 13 * u[1]], { ways: [u], gap: 3, size: 9 }); });
    else putLabel(items, 'N', [0, -30], { ways: [[0, -1]], gap: 1, size: 9 });
    stations.forEach((s, i) => measure(items, hide.includes(s.name) ? '?' : `${fmtNum(s.dist)} ${unit}`, [0, 0], pts[i]));
    T.forEach((t, i) => { if (side.includes(t.names)) measure(items, '?', pts[i], pts[(i + 1) % pts.length]); });
    putLabel(items, 'O', [0, 0], { ways: [[1, 1], [-1, 1]], gap: 3, size: 9.5 });
    return fitPrims(items, 5);
}

// ─── Offset survey ──────────────────────────────────────────────────────────
// diagram: { type:'offset-survey', at:[0, 10, 20, 30], above:[…], below?:[…], unit?, curved?: true,
//            hide?: [index of an offset above to write as "?"] }
//   A straight line across the block with offsets measured at right angles to it. curved draws a natural
//   boundary, such as a river, through the ends of the offsets.
export function offsetSurveyPrims({ at, above, below, unit = 'm', curved = false, hide = [] }) {
    const span = at[at.length - 1] - at[0], tall = Math.max(...above) + (below ? Math.max(...below) : 0), k = Math.min(240 / span, 112 / tall), X = (v) => (v - at[0]) * k;
    const edge = (h, s) => { const p = at.map((v, i) => [X(v), -s * h[i] * k]); return curved ? spline(p) : p; }, base = [[X(at[at.length - 1]), 0], [0, 0]];
    const items = [poly([...edge(above, 1), ...(below ? edge(below, -1).reverse() : base)], { fill: 'gtint', stroke: 'none', sw: 0 })];
    items.push(path(edge(above, 1), { sw: 2 }), ...(below ? [path(edge(below, -1), { sw: 2 })] : []), line([0, 0], [X(at[at.length - 1]), 0], { sw: below ? 1.4 : 2, dash: !!below, stroke: below ? 'l' : 'g' }));
    const ends = [[0, 0], [at.length - 1, 0]].map(([i]) => i);
    for (const [h, s] of [[above, 1], ...(below ? [[below, -1]] : [])]) at.forEach((v, i) => {
        if (!h[i]) return;
        const x = X(v), out = ends.includes(i) && !below;
        items.push(line([x, 0], [x, -s * h[i] * k], { stroke: out ? 'g' : 'l', sw: out ? 2 : 1.2, dash: !out }));
        const c = i === at.length - 1 ? -1 : 1; if (h[i] * k > 9) items.push(path([[x + 5 * c, 0], [x + 5 * c, -5 * s], [x, -5 * s]], { stroke: 'l', sw: 0.9 }));
    });
    const low = below ? Math.max(...below) * k : 0;
    at.slice(1).forEach((v, i) => { const y = low + 12, a = X(at[i]), b = X(v); items.push(...doubleArrow([a, y], [b, y], { stroke: 'l', sw: 0.9, size: 5 })); putLabel(items, `${fmtNum(v - at[i])} ${unit}`, [(a + b) / 2, y], { ways: [[0, 1]], gap: 2, size: 9 }); });
    for (const [h, s] of [[above, 1], ...(below ? [[below, -1]] : [])]) at.forEach((v, i) => { if (h[i]) { const last = i === at.length - 1, p = [X(v), 0], q = [X(v), -s * h[i] * k], w = last ? [-1, 0] : [1, 0]; for (const t of [0.5, 0.62, 0.38, 0.75]) if (putLabel(items, s > 0 && hide.includes(i) ? '?' : `${fmtNum(h[i])}`, mid(p, q, t), { ways: [w], gap: 2.5, reach: 4, need: true, size: 9.5, bold: true, color: s > 0 && hide.includes(i) ? 'm' : 'l' })) break; } });
    return fitPrims(items, 5);
}
// A smooth line through every point (Catmull and Rom's method).
function spline(p) {
    const out = [p[0]], at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
    for (let i = 0; i < p.length - 1; i++) for (let j = 1; j <= 12; j++) {
        const t = j / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        out.push([0, 1].map(n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)));
    }
    return out;
}

// ─── Floor plan ─────────────────────────────────────────────────────────────
// diagram: { type:'floor-plan', rooms:[{ name (or ''), x, y, w, h, size?: true }], doors?:[{ x, y, w, up?: true }], windows?:[same],
//            fittings?:[{ kind:'stairs'|'sink'|'toilet'|'bath'|'shower'|'stove', x, y, w, h, tag?: 'A' }],
//            unit?: 'm', dims?: true (a room with open: true has dashed walls), bar?: length of the scale bar }
//   Corners and lengths in real units, y upwards. size prints a room's measurements; dims the outside ones.
//   A worksheet can print at any size, so the scale is a bar and never "1 : 100".
// The usual building symbols, each drawn inside its box [left, top, width, height] on the page.
const FITTINGS = {
    stairs(l, t, w, h, o) {
        const across = w >= h, count = Math.max(4, Math.round((across ? w : h) / 5)), c = [l + w / 2, t + h / 2];
        const treads = Array.from({ length: count - 1 }, (_, i) => { const f = (i + 1) / count; return line(...(across ? [[l + w * f, t], [l + w * f, t + h]] : [[l, t + h * f], [l + w, t + h * f]]), o); });
        return [...treads, arrow(...(across ? [[l + 3, c[1]], [l + w - 3, c[1]]] : [[c[0], t + h - 3], [c[0], t + 3]]), { stroke: 'l', sw: 1, size: 5 })].flat();
    },
    sink: (l, t, w, h, o) => [path(ellipsePts(l + w / 2, t + h / 2, w * 0.34, h * 0.34, 0, 2 * Math.PI, 24), o), circle(l + w / 2, t + h / 2, 0.9, { fill: 'l', stroke: 'l', sw: 0 })],
    toilet: (l, t, w, h, o) => [line([l, t + h * 0.28], [l + w, t + h * 0.28], o), path(ellipsePts(l + w / 2, t + h * 0.64, w * 0.38, h * 0.32, 0, 2 * Math.PI, 24), o)],
    bath: (l, t, w, h, o) => [path(ellipsePts(l + w / 2, t + h / 2, w * 0.42, h * 0.36, 0, 2 * Math.PI, 30), o), circle(...(w > h ? [l + w * 0.2, t + h / 2] : [l + w / 2, t + h * 0.2]), 1, { fill: 'l', stroke: 'l', sw: 0 })],
    shower: (l, t, w, h, o) => [line([l, t], [l + w, t + h], o), line([l + w, t], [l, t + h], o)],
    stove: (l, t, w, h, o) => [0.28, 0.72].flatMap(x => [0.28, 0.72].map(y => circle(l + w * x, t + h * y, Math.min(w, h) * 0.15, { fill: 'none', ...o }))),
};
export function floorPlanPrims({ rooms, doors = [], windows = [], fittings = [], unit = 'm', dims = false, bar }) {
    const x0 = Math.min(...rooms.map(r => r.x)), x1 = Math.max(...rooms.map(r => r.x + r.w)), y0 = Math.min(...rooms.map(r => r.y)), y1 = Math.max(...rooms.map(r => r.y + r.h));
    const k = Math.min(230 / (x1 - x0), 126 / (y1 - y0)), X = (v) => (v - x0) * k, Y = (v) => (y1 - v) * k, items = [];
    const corners = (r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
    for (const r of rooms) if (!r.open) items.push(poly(corners(r).map(([x, y]) => [X(x), Y(y)]), { fill: 'tint', stroke: 'none', sw: 0 }));
    // Each wall is drawn once, with a gap at every door and window.
    const walls = new Map();
    for (const r of rooms) corners(r).forEach((p, i, C) => {
        const q = C[(i + 1) % 4], up = p[0] === q[0], key = `${up ? 'x' : 'y'}${up ? p[0] : p[1]}${r.open ? '-' : ''}`;
        if (!walls.has(key)) walls.set(key, { up, at: up ? p[0] : p[1], open: !!r.open, runs: [] });
        walls.get(key).runs.push(up ? [p[1], q[1]].sort((a, b) => a - b) : [p[0], q[0]].sort((a, b) => a - b));
    });
    for (const { up, at, open, runs } of walls.values()) {
        const gaps = [...doors, ...windows].filter(o => !!o.up === up && Math.abs((up ? o.x : o.y) - at) < 1e-9).map(o => (up ? [o.y, o.y + o.w] : [o.x, o.x + o.w]));
        const cuts = [...new Set([...runs, ...gaps].flat())].sort((a, b) => a - b), has = (list, m) => list.some(([a, b]) => a < m && m < b);
        let from = null;
        cuts.forEach((v, i) => {
            const m = (v + cuts[i + 1]) / 2, solid = i < cuts.length - 1 && has(runs, m) && !has(gaps, m);
            if (solid && from == null) from = v;
            if (!solid && from != null) { items.push(line(...[from, v].map(t => (up ? [X(at), Y(t)] : [X(t), Y(at)])), { stroke: 'l', sw: 2.4, dash: open })); from = null; }
        });
    }
    const ends = (o) => (o.up ? [[X(o.x), Y(o.y)], [X(o.x), Y(o.y + o.w)]] : [[X(o.x), Y(o.y)], [X(o.x + o.w), Y(o.y)]]);
    for (const w of windows) { const [a, b] = ends(w), n = w.up ? [1.7, 0] : [0, 1.7]; items.push(poly([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], { fill: 'none', stroke: 'l', sw: 1 })); }
    for (const d of doors) {
        const [a] = ends(d), L = d.w * k, inside = d.in ?? 1, a0 = d.up ? -Math.PI / 2 : 0, a1 = d.up ? (inside > 0 ? 0 : -Math.PI) : (inside > 0 ? -Math.PI / 2 : Math.PI / 2);
        items.push(line(a, [a[0] + L * Math.cos(a1), a[1] + L * Math.sin(a1)], { stroke: 'l', sw: 1.2 }), path(ellipsePts(a[0], a[1], L, L, a0, a1, 14), { stroke: 'l', sw: 0.8 }));
    }
    for (const f of fittings) {
        const l = X(f.x), t = Y(f.y + f.h), w = f.w * k, h = f.h * k, o = { stroke: 'l', sw: 0.9 };
        items.push(poly([[l, t], [l + w, t], [l + w, t + h], [l, t + h]], { fill: 'none', ...o }), ...FITTINGS[f.kind](l, t, w, h, o));
        if (f.tag) {
            putLabel(items, f.tag, [l + w / 2, t + h / 2], { ways: [[1, 0], [-1, 0], [0, 1], [0, -1]], gap: 15 + Math.max(w, h) / 2, size: 12, bold: true, color: 'm' });
            // an arrow from the letter to the symbol it names
            const at = items.at(-1), from = [at.x + (at.anchor === 'start' ? 4 : at.anchor === 'end' ? -4 : 0), at.y - 4.3], near = (v, a, b) => Math.max(a, Math.min(b, v)), to = [near(from[0], l, l + w), near(from[1], t, t + h)], L = Math.hypot(to[0] - from[0], to[1] - from[1]);
            if (L > 12) items.push(...[arrow([from[0] + (to[0] - from[0]) * 6.5 / L, from[1] + (to[1] - from[1]) * 6.5 / L], to, { stroke: 'm', sw: 1.1, size: 4.5 })].flat());
        }
    }
    for (const r of rooms) {
        const c = [X(r.x + r.w / 2), Y(r.y + r.h / 2)], s = `${fmtNum(r.w)} × ${fmtNum(r.h)}`, big = Math.min(10, r.w * k / (r.name.length * 0.6 + 1));
        if (r.name) items.push(text(c[0], c[1] + centreBase(10) - (r.size ? 6 : 0), r.name, { size: big, bold: true }));
        if (r.size) items.push(text(c[0], c[1] + centreBase(9) + 7, s, { size: Math.min(9, r.w * k / (s.length * 0.55 + 1)) }));
    }
    const H = Y(y0), W = X(x1);
    if (dims) { items.push(...doubleArrow([W + 11, 0], [W + 11, H], { stroke: 'l', sw: 0.9, size: 5 }), text(W + 16, H / 2 + 3, `${fmtNum(y1 - y0)} ${unit}`, { anchor: 'start', size: 9 }), ...doubleArrow([0, -10], [W, -10], { stroke: 'l', sw: 0.9, size: 5 }), text(W / 2, -15, `${fmtNum(x1 - x0)} ${unit}`, { size: 9 })); }
    const L = bar ?? niceStep(x1 - x0, 5) * 2, y = H + 13;
    for (const i of [0, 1]) items.push(poly([[i * L * k / 2, y], [(i + 1) * L * k / 2, y], [(i + 1) * L * k / 2, y + 4], [i * L * k / 2, y + 4]], { fill: i ? 'none' : 'l', stroke: 'l', sw: 0.9 }));
    for (const [v, s] of [[0, '0'], [L / 2, fmtNum(L / 2)], [L, `${fmtNum(L)} ${unit}`]]) items.push(text(v * k + (v === L ? s.length * 1.2 : 0), y + 14, s, { size: 8.5 }));
    return fitPrims(items, 5);
}

// ─── Globe ──────────────────────────────────────────────────────────────────
// diagram: { type:'globe', places:[{ name, lat, lon, coords?: true }], face?: longitude at the front, tilt?: 18,
//            every?: 30, route?: true (joins the first two places along a great circle) }
/** A place on the page, [x, y, depth]; it is on the near side when depth is above 0. */
export function globePoint({ lat, lon }, face, tilt, R = 1) {
    const l = (lon - face) * RAD, p = lat * RAD, t = tilt * RAD, x = Math.cos(p) * Math.sin(l), y = Math.sin(p), z = Math.cos(p) * Math.cos(l);
    return [R * x, -R * (y * Math.cos(t) - z * Math.sin(t)), y * Math.sin(t) + z * Math.cos(t)];
}
export const globeFace = (places) => { const s = places.reduce((v, p) => [v[0] + Math.cos(p.lon * RAD), v[1] + Math.sin(p.lon * RAD)], [0, 0]); return Math.round(Math.atan2(s[1], s[0]) / RAD); };
export function globePrims({ places, face = globeFace(places), tilt = 12, every = 30, route = false }) {
    const R = 74, at = (lat, lon) => globePoint({ lat, lon }, face, tilt, R), items = [circle(0, 0, R, { fill: 'none', sw: 2 })];
    const run = (list, o) => { let r = []; for (const p of [...list, null]) { if (p && p[2] > 0) { r.push([p[0], p[1]]); continue; } if (r.length > 1) items.push(path(r, o)); r = []; } };
    const thin = { stroke: 'l', sw: 0.8, op: 0.5 };
    for (let lat = -90 + every; lat < 90; lat += every) run(Array.from({ length: 121 }, (_, i) => at(lat, face - 180 + 3 * i)), lat ? thin : { stroke: 'l', sw: 1.8 });
    for (let lon = -180 + every; lon <= 180; lon += every) run(Array.from({ length: 61 }, (_, i) => at(-90 + 3 * i, lon)), lon ? thin : { stroke: 'l', sw: 1.8 });
    if (route) { const v = places.slice(0, 2).map(p => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)]); run(Array.from({ length: 41 }, (_, i) => { const q = v[0].map((x, j) => x + (v[1][j] - x) * i / 40), L = Math.hypot(...q); return at(Math.asin(q[2] / L) / RAD, Math.atan2(q[1], q[0]) / RAD); }), { stroke: 'm', sw: 2.4 }); }
    const spots = places.map(p => at(p.lat, p.lon));
    for (const p of spots) items.push(dot(p, { color: 'm' }));
    const pole = at(90, 0); if (pole[2] > 0) items.push(dot(pole, { color: 'l', r: 2 }));
    // names go outside the sphere, on a leader, so that no grid line runs through them
    const sides = { L: [], R: [] };
    places.forEach((p, i) => sides[spots[i][0] < 0 ? 'L' : 'R'].push({ p, at: spots[i] }));
    const eq = at(0, face + 90);
    items.push(text(-R - 6, eq[1] + 3, 'Equator', { size: 9, anchor: 'end' }));
    for (const [k, list] of Object.entries(sides)) {
        const s = k === 'L' ? -1 : 1; let y = -Infinity;
        for (const { p, at: q } of list.sort((a, b) => a.at[1] - b.at[1])) {
            const rows = p.coords ? 2 : 1, above = eq[1] - 10 - 13 * (rows - 1), low = y; y = Math.max(y, q[1]);
            // clear of the word "Equator": above it when the place is north of it and there is room
            if (s < 0 && y > above && y < eq[1] + 14) y = q[1] < eq[1] && above >= low ? above : eq[1] + 17;
            const x = s * (R + 14);
            items.push(line([q[0] + s * 4, q[1] + (y - q[1]) * 0.05], [x, y], { stroke: 'l', sw: 0.9 }), text(x + s * 4, y + 3.5, p.name, { size: 10, bold: true, anchor: s < 0 ? 'end' : 'start' }));
            if (p.coords) items.push(text(x + s * 4, y + 15, `(${latText(p.lat)}, ${lonText(p.lon)})`, { size: 9, anchor: s < 0 ? 'end' : 'start' }));
            y += rows * 13 + 3;
        }
    }
    items.push(text(pole[0], -R - 6, 'N', { size: 9.5 }));
    return fitPrims(items, 5);
}

// ─── A tower sighted from two points ────────────────────────────────────────
// diagram: { type:'tower-3d', h, from:[{ name, bearing, elevation }, …], top?: 'T', foot?: 'F', unit?,
//            show?: { h?, base?, angle?, elevation?, dist? }  each true (its value) or '?' or text }
//   The ground is seen from above and to the south, north going up the page to the right.
export const groundPoint = ([e, n], k) => [k * (e + 0.42 * n), -k * 0.55 * n];
export function tower3dPrims(d) {
    const { h, top = 'T', foot = 'F', unit = 'm', show = {} } = d, obs = observersOf(d), base = baseline(d);
    const raw = obs.map(o => groundPoint(o.at, 1)), k = Math.min(230 / (Math.max(0, ...raw.map(p => p[0])) - Math.min(0, ...raw.map(p => p[0]))), 140 / (h + Math.max(0, ...raw.map(p => p[1])))), P = raw.map(p => [p[0] * k, p[1] * k]), F = [0, 0], T = [0, -h * k];
    const items = [poly([F, ...P], { fill: 'tint', stroke: 'none', sw: 0 }), ...P.map(p => line(F, p, { stroke: 'l', sw: 1.4 })), ...P.slice(1).map((p, i) => line(P[i], p, { stroke: 'l', sw: 1.8 })), ...P.map(p => line(p, T, { sw: 1.8 })), line(F, T, { sw: 3 })];
    const u = (p, q, r) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / L * r, (q[1] - p[1]) / L * r]; };
    P.forEach(p => { const v = u(F, p, 8); items.push(path([[v[0], v[1]], [v[0], v[1] - 7], [0, -7]], { stroke: 'l', sw: 1 })); });
    const arcAt = (p, q, r, R) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]); let e = Math.atan2(r[1] - p[1], r[0] - p[0]) - a; if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; items.push(path(ellipsePts(p[0], p[1], R, R, a, a + e, 16), { stroke: 'l', sw: 1.2 })); return [Math.cos(a + e / 2), Math.sin(a + e / 2)]; };
    // a further arc where the page squeezes the angle, so its size fits inside it
    const wide = (p) => { const a = u(p, F, 1), b = u(p, T, 1); return a[0] * b[0] + a[1] * b[1] > 0.8 ? 36 : 22; };
    const ups = show.elevation === false ? [] : P.map(p => arcAt(p, F, T, wide(p))), between = show.angle ? arcAt(F, P[0], P[1], 13) : null;
    const say = (v, own) => (v === true ? own : v);
    putLabel(items, top, T, { ways: [[0, -1]], gap: 3, size: 11, bold: true });
    putLabel(items, foot, F, { ways: [[1, 0.4], [-1, 0.4], [0, 1]], gap: 4, size: 11, bold: true });
    obs.forEach((o, i) => putLabel(items, o.name, P[i], { ways: [[P[i][0], P[i][1] + 20]], gap: 4, size: 11, bold: true }));
    ups.forEach((w, i) => {
        const p = P[i], str = Array.isArray(show.elevation) ? show.elevation[i] : `${fmtNum(obs[i].elevation)}°`, side = (r) => Math.sign(p[0] * r[1] - p[1] * r[0]);
        putLabel(items, str, [p[0] + w[0] * wide(p), p[1] + w[1] * wide(p)], { ways: [w], gap: 2.5, size: 9.5 });
        // under the line to the foot it would read as an angle on the ground: go outside the sloping line
        const it = items[items.length - 1];
        if (side([it.x, it.y - 3]) !== side(T)) { items.pop(); measure(items, str, p, mid(p, T, 0.5), { away: F }); }
    });
    if (between) putLabel(items, say(show.angle, `${fmtNum(base.angle)}°`), [between[0] * 13, between[1] * 13], { ways: [between], gap: 3, size: 9.5 });
    if (show.h) measure(items, say(show.h, `${fmtNum(h)} ${unit}`), F, T, { bold: true });
    if (show.base) measure(items, say(show.base, `${fmtNum(Math.round(base.length * 10) / 10)} ${unit}`), P[0], P[1], { bold: true, away: F });
    if (show.dist) P.forEach((p, i) => measure(items, say(show.dist, `${fmtNum(Math.round(obs[i].dist * 10) / 10)} ${unit}`), F, p, { away: T }));
    if (d.north) items.push(...arrow([Math.min(...P.map(p => p[0]), 0) - 8, -h * k + 34], [Math.min(...P.map(p => p[0]), 0) + 0.42 * 34 - 8, -h * k + 20], { stroke: 'l', sw: 1.2, size: 6 }), text(Math.min(...P.map(p => p[0]), 0) + 14, -h * k + 16, 'N', { size: 9 }));
    return fitPrims(items, 6);
}
