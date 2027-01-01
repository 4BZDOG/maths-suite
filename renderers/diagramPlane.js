// renderers/diagramPlane.js
// Graphs of functions for the senior courses.
//
// diagram: { type:'curves', x:[from, to], y:[from, to], curves:[…], …, essential }
//   curves   [{ …a function (core/functions.js), from?, to?, dash?, color?, label?, ends? }]
//            ends: ['closed' | 'open' | 'arrow' | null, …] marks the two ends of a piece of a curve
//   circles  [{ h, k, r }]     paths [{ x:f, y:f, t:[from, to], arrow?, dash? }]  a curve given by a parameter
//   points   [{ on: curve number, x }]            its height is worked out from the curve
//            [{ on, find:'zeroes' | 'stationary' | 'inflections' | 'y-intercept' }]   every one there is
//            [{ meet:[i, j] }]                    where two curves cross
//            [{ x, y }]                           a point given in the question
//            each with label: 'coords' | 'x' | 'y' | any text | '?' (or labels:[…], in order) and open?
//   tangents [{ on, x, normal?, label?, dash? }]  chords [{ on, x:[a, b], label? }]
//   shade    [{ on, to?: another curve, from, to_x… }] see below   strips [{ on, from, to, n, kind }]
//   lines    [{ x } | { y } | { from:[x, y], to:[x, y] }], dashed, with label?
//   asymptotes true | [curve numbers]             worked out from the curves
// Shading: { on:i, x:[a, b] } to the x-axis, { on:i, and:j, x:[a, b] } between two curves,
//   { on:i, x:[a, b], beside:true } between the curve and the y-axis. hatch:true uses lines, not a tint.
// Strips: kind 'left' | 'right' | 'mid' | 'trapezium', for sums that estimate an area.
// Axes: xStep, yStep, xPi:n (a mark every π/n), xDeg (degrees), xTitle, yTitle, square (one scale on
//   both axes), numbers:false (a sketch: only labelled points are marked), grid:false, xTicks / yTicks
//   [{ at, s }] to name chosen values, W, H (at most 290 by 152), edge (numbers along the edges).
//
// Nothing here takes a height, gradient or area that could be typed wrongly: a mark on a curve names
// the curve and an x. test/curves.test.mjs reads the drawings back and compares them with the function.

import { poly, path, line, text, lbl, fitPrims, ellipsePts, labelBox, angleSpot, obstaclesOf } from './diagramKit.js';
import { niceStep, fmtNum, clipSeg, isGridLine, strokeHitsRect, knockOutGrid } from './diagramGrid.js';
import { arrow, arrowHead, dot, hatch, putLabel, labelBoxes } from './diagramMarks.js';
import { valueAt, slopeAt, zeroesOf, stationaryOf, inflectionsOf, crossingsOf, asymptotesOf } from '../core/functions.js';

// "π/2", "-3π/4", "2π": v as a multiple of π with a small denominator.
export function piText(v) {
    for (const d of [1, 2, 3, 4, 6, 8, 12]) {
        const n = Math.round(v / Math.PI * d);
        if (Math.abs(n * Math.PI / d - v) > 1e-6) continue;
        if (!n) return '0';
        const top = Math.abs(n) === 1 ? 'π' : `${Math.abs(n)}π`;
        return `${n < 0 ? '-' : ''}${top}${d > 1 ? `/${d}` : ''}`;
    }
    return fmtNum(v);
}

/** The plot window: maps x and y to the page and draws the grid, axes and axis names. */
export function plane({ x: [xMin, xMax], y: [yMin, yMax], W = 236, H, square = false, xStep, yStep, xPi, xDeg = false, grid = true, numbers = true, xTitle = 'x', yTitle = 'y', xTicks, yTicks, edge = false }) {
    let w = Math.min(290, W), h = Math.min(152, H ?? (xTitle.length > 2 ? 132 : 146));   // 180 in all prints 54 mm tall, the most a question gets
    if (square) { const k = Math.min(w / (xMax - xMin), h / (yMax - yMin)); w = k * (xMax - xMin); h = k * (yMax - yMin); }
    const X = (v) => (v - xMin) / (xMax - xMin) * w, Y = (v) => h - (v - yMin) / (yMax - yMin) * h;
    const xs = xPi ? Math.PI / xPi : xStep ?? niceStep(xMax - xMin, w / 26), ys = yStep ?? niceStep(yMax - yMin, h / 22);
    const every = (lo, hi, st) => { const out = []; for (let n = Math.ceil(lo / st - 1e-9); n * st <= hi + st * 1e-9; n++) out.push(n * st || 0); return out; };
    const marksX = xTicks ? xTicks.map(t => t.at) : every(xMin, xMax, xs), marksY = yTicks ? yTicks.map(t => t.at) : every(yMin, yMax, ys);
    const items = [], hasX = yMin <= 0 && yMax >= 0, hasY = xMin <= 0 && xMax >= 0;
    const ax = hasY ? X(0) : 0, ay = hasX ? Y(0) : h;
    if (grid) {
        for (const v of marksX) items.push(line([X(v), 0], [X(v), h], { stroke: 'f', sw: 0.8 }));
        for (const v of marksY) items.push(line([0, Y(v)], [w, Y(v)], { stroke: 'f', sw: 0.8 }));
    }
    const o = { stroke: 'l', sw: 1.3, op: 0.85 };
    // An axis that isn't in the window is replaced by the edge of the plot, which gets no arrow.
    items.push(line([0, ay], [w + (hasX ? 6 : 0), ay], o), line([ax, h], [ax, hasY ? -6 : 0], o));
    if (hasX) items.push(arrowHead([0, ay], [w + 9, ay], { size: 6, color: 'l' }));
    if (hasY) items.push(arrowHead([ax, h], [ax, -9], { size: 6, color: 'l' }));
    if (numbers || xTicks) for (const v of marksX) if (v !== 0 || !hasY) items.push(line([X(v), ay - 2], [X(v), ay + 2], o));
    if (numbers || yTicks) for (const v of marksY) if (v !== 0 || !hasX) items.push(line([ax - 2, Y(v)], [ax + 2, Y(v)], o));
    const nameX = (v, i) => (xTicks ? xTicks[i].s : xPi ? piText(v) : fmtNum(v) + (xDeg ? '°' : '')), nameY = (v, i) => (yTicks ? yTicks[i].s : fmtNum(v));
    return { items, X, Y, w, h, ax, ay, hasX, hasY, xMin, xMax, yMin, yMax,
        box: { x0: 0, y0: 0, x1: w, y1: h },
        // The numbers go in once the curves are drawn: under the x-axis or above it, left of the y-axis
        // or right of it, wherever no curve runs through them. One with no clear place is left out.
        number(all, room = 2.5) {   // room: kept clear round each number; more where the print may be small
            const solid = all.filter(it => it.t !== 'text' && it.stroke !== 'none' && !isGridLine(it)), taken = labelBoxes(all), out = [];
            const free = (b) => !taken.some(q => b.x0 < q.x1 + room && b.x1 > q.x0 - room && b.y0 < q.y1 + room - 0.5 && b.y1 > q.y0 - room + 0.5)
                && !solid.some(it => strokeHitsRect(it, { x0: b.x0 - 0.8, x1: b.x1 + 0.8, y0: b.y0 - 0.8, y1: b.y1 + 0.8 }));
            const [nx, ny] = edge ? [0, h] : [ax, ay];   // along the edges of the plot instead of the axes
            const put = (s, spots) => {
                if (!s) return;   // a grid line with no number
                for (const [x, y, anchor] of spots) {
                    const b = labelBox(s, 8.5, x, y, anchor);
                    if (!free(b)) continue;
                    out.push(text(x, y, s, { size: 8.5, anchor, op: 0.85 })); taken.push(b);
                    return;
                }
            };
            if (numbers || xTicks) marksX.forEach((v, i) => { if (v !== 0 || !hasY || edge) put(nameX(v, i), [[X(v), ny + 11.5, 'middle'], [X(v), ny - 5, 'middle'], [X(v) - 3, ny + 11.5, 'end'], [X(v) + 3, ny + 11.5, 'start']]); });
            if (numbers || yTicks) marksY.forEach((v, i) => { if (v !== 0 || !hasX || edge) put(nameY(v, i), [[nx - 5, Y(v) + 3, 'end'], [nx + 5, Y(v) + 3, 'start'], [nx - 5, Y(v) - 3, 'end'], [nx - 5, Y(v) + 9, 'end']]); });
            // O goes right of the axis only where the next number is far enough off for a small print too
            if (!edge && hasX && hasY && xMin < 0 && yMin < 0 && (numbers || xTicks || yTicks)) put('O', [[ax - 4, ay + 10, 'end'], ...(marksX.some(v => v > 0 && X(v) - ax < 24) ? [] : [[ax + 4, ay + 10, 'start']]), [ax - 4, ay - 4, 'end']]);
            return out;
        },
        // "x" past the arrow and "y" above it; a longer title goes under the axis, or above the plot.
        titles() {
            const out = [];
            if (xTitle) out.push(xTitle.length < 3 && hasX ? text(w + 13, ay + 3.5, xTitle, { size: 10, anchor: 'start' }) : text(w / 2, h + (yMin < 0 && !edge ? 12 : 25), xTitle, { size: 9.5 }));
            if (yTitle) out.push(yTitle.length < 3 && hasY ? text(ax, -13, yTitle, { size: 10 }) : text(ax - (hasY ? 0 : 4), hasY ? -13 : -8, yTitle, { size: 9.5, anchor: ax < 40 ? 'start' : 'middle' }));
            return out;
        },
    };
}

// The pieces of y = f(x) that show in the window, as polylines in page units.
function trace(P, at, a, b) {
    const n = 320, runs = [];
    let run = [], prev = null;
    const flush = () => { if (run.length > 1) runs.push(run); run = []; };
    const add = (p) => {
        if (prev) {
            // both ends off the plot on opposite sides is a jump through an asymptote, not a steep line
            const jump = (prev[1] < 0 && p[1] > P.h) || (prev[1] > P.h && p[1] < 0);
            const seg = jump ? null : clipSeg(...prev, ...p, 0, 0, P.w, P.h);
            if (!seg) flush();
            else { if (!run.length) run.push(seg[0]); run.push(seg[1]); if (seg[1][0] !== p[0] || seg[1][1] !== p[1]) flush(); }
        }
        prev = p;
    };
    for (let i = 0; i <= n; i++) {
        const q = at(i === n ? b : a + (b - a) * i / n);
        if (q && q.every(Number.isFinite)) { add([P.X(q[0]), P.Y(q[1])]); continue; }
        // the curve stops here (√ at its end, the pieces of a function): find the last point it has
        if (prev && i) { let p = a + (b - a) * (i - 1) / n, r = a + (b - a) * i / n; for (let k = 0; k < 30; k++) { const m = (p + r) / 2, v = at(m); if (v && v.every(Number.isFinite)) p = m; else r = m; } const v = at(p); add([P.X(v[0]), P.Y(v[1])]); }
        flush(); prev = null;
        const next = i < n ? at(a + (b - a) * (i + 1) / n) : null;
        if (next && next.every(Number.isFinite)) { let p = a + (b - a) * i / n, r = a + (b - a) * (i + 1) / n; for (let k = 0; k < 30; k++) { const m = (p + r) / 2, v = at(m); if (v && v.every(Number.isFinite)) r = m; else p = m; } const v = at(r); add([P.X(v[0]), P.Y(v[1])]); }
    }
    flush();
    return runs.map(thin);
}
// Drops points that lie within 0.06 units of the line that replaces them, so a straight line is two points
// and a curve still looks smooth in print (Douglas and Peucker's method).
function thin(pts) {
    if (pts.length < 3) return pts;
    const [a, b] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let far = 0, at = 0;
    for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i], off = L ? Math.abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / L : Math.hypot(x - a[0], y - a[1]);
        if (off > far) { far = off; at = i; }
    }
    return far <= 0.06 ? [a, b] : [...thin(pts.slice(0, at + 1)).slice(0, -1), ...thin(pts.slice(at))];
}

/** Every marked point of a 'curves' diagram with its true coordinates: [{ x, y, label, open, on }]. */
export function pointsOf({ x: [a, b], curves = [], points = [] }) {
    const span = (i) => [Math.max(a, curves[i].from ?? a), Math.min(b, curves[i].to ?? b)];
    return points.flatMap((p) => {
        const list = p.meet ? crossingsOf(curves[p.meet[0]], curves[p.meet[1]], Math.max(span(p.meet[0])[0], span(p.meet[1])[0]), Math.min(span(p.meet[0])[1], span(p.meet[1])[1]))
            : p.find === 'zeroes' ? zeroesOf(curves[p.on], ...span(p.on)).map(x => ({ x, y: 0 }))
            : p.find === 'stationary' ? stationaryOf(curves[p.on], ...span(p.on))
            : p.find === 'inflections' ? inflectionsOf(curves[p.on], ...span(p.on))
            : p.find === 'y-intercept' ? [{ x: 0, y: valueAt(curves[p.on], 0) }]
            : [{ x: p.x, y: p.on == null ? p.y : valueAt(curves[p.on], p.x) }];
        return list.map((q, i) => ({ on: p.on, ...(p.open && { open: true }), ...q, label: p.labels ? p.labels[i] : p.label }));
    });
}

/** Where a path starts, and the velocity it starts with: [[x, y], [x′, y′]]. */
export const launchOf = (c) => [[c.x, c.y].map(f => valueAt(f, c.t[0])), [c.x, c.y].map(f => slopeAt(f, c.t[0]))];
export function curvesPrims(d) {
    const P = plane(d), { X, Y } = P, items = [...P.items], [a, b] = d.x, { curves = [] } = d;
    const at = (i) => (x) => valueAt(curves[i], x), clampY = (y) => Math.max(0, Math.min(P.h, y));
    const under = [], over = [];
    // ── shading and strips, under everything else
    for (const s of d.shade || []) {
        const [p, q] = s.x, f = at(s.on), n = 90, xs = Array.from({ length: n + 1 }, (_, i) => p + (q - p) * i / n);
        const top = xs.map(x => [X(x), clampY(Y(f(x)))]);
        const back = s.beside ? [[X(0), clampY(Y(f(q)))], [X(0), clampY(Y(f(p)))]] : xs.map(x => [X(x), clampY(Y(s.and == null ? 0 : at(s.and)(x)))]).reverse();
        const pts = [...top, ...back];
        if (s.hatch) under.push(...hatch((x, y) => insidePoly(pts, x, y), P.box, { lean: s.lean ?? 1 }));
        else under.push(poly(pts, { fill: 'gshade', stroke: 'none', sw: 0 }));
        // the two sides of the region, unless it closes to a point there
        if (!s.beside) for (const [x, i] of [[p, 0], [q, n]]) if (Math.abs(top[i][1] - back[n - i][1]) > 1.5) under.push(line([X(x), top[i][1]], [X(x), back[n - i][1]], { sw: 1.3 }));
        if (s.beside) for (const x of [p, q]) under.push(line([X(0), clampY(Y(f(x)))], [X(x), clampY(Y(f(x)))], { sw: 1.3 }));
    }
    for (const { on, from, to, n, kind = 'left' } of d.strips || []) {
        const w = (to - from) / n, f = at(on);
        for (let i = 0; i < n; i++) {
            const l = from + i * w, r = l + w, [hl, hr] = kind === 'trapezium' ? [f(l), f(r)] : Array(2).fill(f(kind === 'left' ? l : kind === 'right' ? r : l + w / 2));
            under.push(poly([[X(l), Y(0)], [X(l), Y(hl)], [X(r), Y(hr)], [X(r), Y(0)]], { fill: 'gtint', sw: 1.2 }));
        }
    }
    items.splice(0, items.length, ...under.filter(it => it.stroke === 'none'), ...P.items, ...under.filter(it => it.stroke !== 'none'));
    // ── asymptotes and given lines
    const dashed = { stroke: 'l', sw: 1.2, dash: true, op: 0.8 };
    const seen = new Set();
    for (const i of d.asymptotes === true ? curves.keys() : d.asymptotes || []) {
        const as = asymptotesOf(curves[i], a, b);
        for (const x of as.x) if (!seen.has(`x${x}`)) { seen.add(`x${x}`); if (Math.abs(X(x) - P.ax) > 0.5 || !P.hasY) items.push(line([X(x), 0], [X(x), P.h], dashed)); }
        for (const y of as.y) if (!seen.has(`y${y}`) && y >= d.y[0] && y <= d.y[1]) { seen.add(`y${y}`); if (Math.abs(Y(y) - P.ay) > 0.5 || !P.hasX) items.push(line([0, Y(y)], [P.w, Y(y)], dashed)); }
    }
    const notes = [];                                     // labels wait until every stroke is down
    for (const l of d.lines || []) {
        const [p, q] = l.x != null ? [[X(l.x), 0], [X(l.x), P.h]] : l.y != null ? [[0, Y(l.y)], [P.w, Y(l.y)]] : [l.from, l.to].map(([u, v]) => [X(u), Y(v)]);
        const s = clipSeg(...p, ...q, 0, 0, P.w, P.h);
        if (!s) continue;
        items.push(line(...s, { ...dashed, ...(l.solid && { dash: false }) }));
        if (l.label) notes.push([l.label, [s[0][0] + (s[1][0] - s[0][0]) * (l.at ?? 0.8), s[0][1] + (s[1][1] - s[0][1]) * (l.at ?? 0.8)], { ways: [[1, 0], [0, -1], [-1, 0], [0, 1]], gap: 3 }]);
    }
    // ── curves
    const along = [];                                     // each curve's drawn pieces, for its label
    // Two named graphs with the same pen are told apart by a dashed second one.
    const pair = curves.length === 2 && d.xTitle && curves.every(c => c.label && c.dash == null && !c.color);
    curves.forEach((c, n) => {
        const runs = trace(P, (x) => [x, valueAt(c, x)], Math.max(a, c.from ?? a), Math.min(b, c.to ?? b));
        items.push(...runs.map(r => path(r, { sw: 2, stroke: c.color ?? 'g', dash: !!c.dash || (pair && n === 1) })));
        along.push(runs);
        (c.ends || []).forEach((e, i) => {
            const x = i ? c.to ?? b : c.from ?? a, y = valueAt(c, i ? x - (c.f === 'pieces' ? 1e-9 : 0) : x), p = [X(x), Y(y)];
            if (e === 'arrow') { const r = i ? runs[runs.length - 1] : [...runs[0]].reverse(); over.push(arrowHead(r[Math.max(0, r.length - 3)], r[r.length - 1])); }
            else if (e && Number.isFinite(y)) over.push(dot(p, { open: e === 'open' }));
        });
    });
    for (const c of d.circles || []) items.push(poly(ellipsePts(X(c.h ?? 0), Y(c.k ?? 0), X(c.r) - X(0), Y(0) - Y(c.r), 0, 2 * Math.PI, 72).slice(0, -1), { fill: 'none', sw: 2 }));
    for (const c of d.paths || []) {
        const runs = trace(P, (t) => [valueAt(c.x, t), valueAt(c.y, t)], ...c.t);
        items.push(...runs.map(r => path(r, { sw: 2, dash: !!c.dash })));
        if (c.arrow) { const r = runs[runs.length - 1], k = Math.max(1, Math.floor(r.length * (c.arrow === true ? 1 : c.arrow)) - 1); over.push(arrowHead(r[Math.max(0, k - 3)], r[k])); }
    }
    // ── tangents, normals and chords, across the window or to the length asked for
    for (const t of [...(d.tangents || []), ...(d.chords || [])]) {
        const f = at(t.on), chord = Array.isArray(t.x), x0 = chord ? t.x[0] : t.x, y0 = f(x0);
        let m = chord ? (f(t.x[1]) - y0) / (t.x[1] - x0) : slopeAt(curves[t.on], x0);
        if (t.normal) m = -1 / m;
        const L = 1e4, s = Number.isFinite(m) ? clipSeg(X(x0 - L), Y(y0 - m * L), X(x0 + L), Y(y0 + m * L), 0, 0, P.w, P.h) : clipSeg(X(x0), -L, X(x0), L, 0, 0, P.w, P.h);
        items.push(line(...s, { stroke: 'm', sw: 1.7, dash: !!t.dash }));
        if (t.normal) {                                    // square corner where it meets the curve
            const p = [X(x0), Y(y0)], u = dirOf(s), v = [-u[1], u[0]];
            if (d.square) over.push(path([[p[0] + u[0] * 6, p[1] + u[1] * 6], [p[0] + (u[0] + v[0]) * 6, p[1] + (u[1] + v[1]) * 6], [p[0] + v[0] * 6, p[1] + v[1] * 6]], { sw: 1.2, stroke: 'm' }));
        }
        if (t.label) notes.push([t.label, s[(t.end ?? 1)].map((v, i) => v + (s[1 - (t.end ?? 1)][i] - v) * 0.12), { gap: 4, color: 'm', bold: true }]);
    }
    // ── the velocity a projectile leaves with: an arrow along its path, and the angle it makes with the level
    for (const l of d.launch || []) {
        const c = d.paths[l.path ?? 0], [p, q] = launchOf(c), o = [X(p[0]), Y(p[1])], tip = [X(p[0] + q[0]) - o[0], Y(p[1] + q[1]) - o[1]], L = Math.hypot(...tip), u = tip.map(v => v / L), far = l.size ?? 56, end = [o[0] + u[0] * far, o[1] + u[1] * far];
        items.push(...arrow(o, end, { stroke: 'm', sw: 2.2, size: 9 }));
        if (l.speed) notes.push([l.speed, end, { ways: [u, [u[1], -u[0]]], gap: 4, color: 'm', bold: true }]);
        if (l.angle == null) continue;
        const level = Math.sign(u[0]) || 1, a = Math.atan2(u[1], u[0]), base = level > 0 ? 0 : Math.PI, r = Math.abs(u[1]) < 0.6 ? 36 : 24;
        items.push(line(o, [o[0] + level * (r + 16), o[1]], { stroke: 'l', sw: 1.1, dash: true }), path(ellipsePts(...o, r, r, base, base + (level > 0 ? a : Math.atan2(-u[1], -u[0])), 16), { stroke: 'l', sw: 1.3 }));
        const said = l.angle === 'deg' ? `${fmtNum(Math.round(Math.atan2(Math.abs(q[1]), Math.abs(q[0])) * 1800 / Math.PI) / 10)}°` : l.angle, arms = [o, end, [o[0] + level * 90, o[1]], said];
        const spot = angleSpot(...arms, { sizes: [10, 9], arcR: r, ob: obstaclesOf(items), reach: 90 }) || angleSpot(...arms, { sizes: [9, 8.5], arcR: 4, gap: 1.5, ob: obstaclesOf(items), reach: r });
        if (spot) items.push(lbl(spot.x, spot.y, said, { size: spot.size, missing: said === '?' }));
        else notes.push([said, [o[0] + level * r, o[1]], { ways: [[level, 0]], gap: 3 }]);
    }
    // ── points
    const pts = pointsOf(d).filter(p => Number.isFinite(p.y));
    for (const p of pts) over.push(dot([X(p.x), Y(p.y)], { open: p.open, color: 'm' }));
    items.push(...over);
    const name = (v) => (d.xPi ? piText(v) : fmtNum(v) + (d.xDeg ? '°' : ''));
    const room = { x0: -34, y0: -8, x1: P.w + 40, y1: P.h + 12 };
    items.push(...P.titles());
    for (const p of pts) {
        if (p.label == null) continue;
        const s = p.label === 'coords' ? `(${name(p.x)}, ${fmtNum(p.y)})` : p.label === 'x' ? name(p.x) : p.label === 'y' ? fmtNum(p.y) : p.label;
        const up = p.kind === 'min' ? 1 : -1;
        putLabel(items, s, [X(p.x), Y(p.y)], { ways: p.y === 0 && p.label === 'x' ? [[0, 1]] : p.kind ? [[0, up], [1, up], [-1, up]] : [[1, -1], [-1, -1], [1, 1], [-1, 1]], size: s === '?' ? 13 : 9.5, bold: true, color: 'm', gap: 4.5, within: room });
    }
    curves.forEach((c, i) => {
        if (!c.label) return;
        // Beside the curve where it has most room: tried from its right-hand end inwards.
        const all = along[i].flat(), spots = [0.94, 0.85, 0.75, 0.6, 0.45, 0.3, 0.15, 0.04].map(t => all[Math.round(t * (all.length - 1))]);
        const o = { size: 10, bold: true, color: c.color === 'm' ? 'm' : 'g', gap: 4, reach: 10, need: true, within: room };
        const others = along.filter((_, k) => k !== i).flat(2);
        const ok = spots.filter(p => p && !others.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 14)).some(p => putLabel(items, c.label, p, o));
        if (!ok) putLabel(items, c.label, spots[0], { ...o, need: false, reach: 40 });
    });
    for (const [s, p, o] of notes) putLabel(items, s, p, { size: 9.5, within: room, ...o });
    items.push(...P.number(items));
    return fitPrims(knockOutGrid(items, labelBoxes(items)), 4);
}
const dirOf = ([p, q]) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
export function insidePoly(pts, x, y) {
    let odd = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) odd = !odd;
    }
    return odd;
}

// diagram: { type:'slope-field', x, y, dx:f(x)?, dy:g(y)?, nx?, ny?, solutions:[[x0, y0], …]?, … }
//   dy/dx = f(x) · g(y), with either factor left out when it is 1: the separable equations of the
//   course. Each solution curve is followed from the point given, so it always fits the field.
export function slopeFieldPrims(d) {
    const step = d.step ?? 1, [a, b] = d.x, [c, e] = d.y;
    // half a step more all round, so the numbers clear the outer marks
    const P = plane({ grid: false, edge: true, ...d, x: [a - step / 2, b + step / 2], y: [c - step / 2, e + step / 2] }), { X, Y } = P, items = [...P.items];
    const m = (x, y) => (d.dx ? valueAt(d.dx, x) : 1) * (d.dy ? valueAt(d.dy, y) : 1);
    const len = Math.min(X(step) - X(0), Y(0) - Y(step)) * 0.36;
    for (let x = Math.ceil(a / step) * step; x <= b + 1e-9; x += step) for (let y = Math.ceil(c / step) * step; y <= e + 1e-9; y += step) {
        const g = m(x, y);
        if (!Number.isFinite(g)) continue;
        // the direction on the page, which stretches with the axes
        const u = [X(1) - X(0), (Y(1) - Y(0)) * g], L = Math.hypot(...u), [px, py] = [X(x), Y(y)];
        items.push(line([px - u[0] / L * len, py - u[1] / L * len], [px + u[0] / L * len, py + u[1] / L * len], { sw: 1.3 }));
    }
    for (const [x0, y0] of d.solutions || []) {
        for (const dir of [1, -1]) {
            const h = dir * (b - a) / 600, run = [[X(x0), Y(y0)]];
            let [x, y] = [x0, y0];
            while (x >= a - 1e-9 && x <= b + 1e-9 && y >= c && y <= e && run.length < 700) {
                const k1 = m(x, y), k2 = m(x + h / 2, y + h * k1 / 2), k3 = m(x + h / 2, y + h * k2 / 2), k4 = m(x + h, y + h * k3), ny = y + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
                if (!Number.isFinite(ny)) break;
                const s = clipSeg(X(x), Y(y), X(x + h), Y(ny), 0, 0, P.w, P.h);
                if (s) run.push(s[1]);
                x += h; y = ny;
            }
            if (run.length > 1) items.push(path(thin(run), { sw: 2.4, stroke: 'm' }));
        }
        items.push(dot([X(x0), Y(y0)], { color: 'm' }));
    }
    items.push(...P.titles());
    return fitPrims([...items, ...P.number(items)], 4);
}
