// renderers/diagramPrimary.js
// Diagrams for the primary stages (Stages 1 to 3): number lines, base-ten blocks, arrays and
// equal groups, and ten frames. Built from the shared kit, so the preview and the PDF draw the
// same primitives (see diagramPrims.js for the primitive and colour keys).
//
// number-line : { from, to, step, labelEvery?, marks?:[{ v, s }], jumps?:[{ from, to, s? }], ranges?:[{ from, to, open:[…] }], ends?, essential }
//   ticks every `step` from `from` to `to`, a number under every `labelEvery` ticks (default every
//   tick). A mark puts a dot at v with its label `s` above it ('?' in the missing-value colour); a
//   jump draws an arc from one value to another with its label above. With `ends` the line stops at
//   `from` and `to`, as a probability scale does. A range is the solution of an inequality: `from` or `to` is null
//   where it has no end, and `open` says which of its two ends are left out.
// base-ten    : { hundreds, tens, ones, essential }
//   hundreds as 10 × 10 flats, tens as rods of ten and ones as single cubes, left to right.
// array       : { rows, cols, groups?, shade?, essential }
//   rows × cols dots; with `groups` the dots are drawn in that many circled groups of `cols` each
//   (rows is then ignored), for equal-groups questions.
// ten-frame   : { counts:[n, …], essential }
//   one 2 × 5 frame per count, with n counters filled in reading order.
// picture-graph : { rows:[{ name, n }], key?, unit?, essential }
//   one row of symbols per category; n is the number of symbols (a half symbol where n ends in .5),
//   or '?' for a row left for the reader. `key` (with `unit`) prints 'each ● = key unit' under it.
import { poly, line, path, circle, text, lbl, fitPrims, ellipsePts } from './diagramKit.js';

const isAsked = (s) => s === '?' || /^[a-z]$/.test(String(s));
// Scale labels group thousands as the question text does: 4000 → 4 000.
const tickText = (v) => String(Math.round(v * 1000) / 1000).replace(/^(-?\d+)(?=\d{3}(?:\.|$))/, '$1 ');

export function numberLinePrims({ from, to, step = 1, labelEvery = 1, marks = [], jumps = [], ranges = [], ends = false, denom = 0, fracLabels = false, W: long }) {
    // A fraction line: ticks every 1/denom, whole numbers labelled, and with fracLabels every tick
    // labelled as a stacked fraction (improper above 1).
    if (denom) { step = 1 / denom; labelEvery = denom; }
    const n = Math.round((to - from) / step);
    const gap = long ? (long - 34) / Math.max(1, n) : Math.max(14, Math.min(34, 300 / Math.max(1, n)));
    const X = (v) => ((v - from) / step) * gap, W = n * gap, Y = 0, items = [];
    items.push(line([ends ? 0 : -10, Y], [ends ? W : W + 10, Y], { stroke: 'l', sw: 1.6 }));
    if (!ends) {
        // Arrow heads: the line carries on both ways.
        items.push(path([[-6, Y - 4], [-11, Y], [-6, Y + 4]], { stroke: 'l', sw: 1.4 }));
        items.push(path([[W + 6, Y - 4], [W + 11, Y], [W + 6, Y + 4]], { stroke: 'l', sw: 1.4 }));
    }
    for (let i = 0; i <= n; i++) {
        const v = from + i * step, labelled = i % labelEvery === 0;
        items.push(line([X(v), Y - (labelled ? 6 : 4)], [X(v), Y + (labelled ? 6 : 4)], { stroke: 'l', sw: labelled ? 1.4 : 1 }));
        // No number under a point the reader is asked to name: it would give the answer.
        if (marks.some(m => isAsked(m.s) && Math.abs(m.v - v) < step / 1000)) continue;
        if (labelled) {
            const s = tickText(v);
            items.push(text(X(v), Y + 19, s, { size: 9.5 }));
        } else if (denom && fracLabels) {
            const num = Math.round(v * denom), x = X(v);
            items.push(text(x, Y + 17, String(num), { size: 8 }), line([x - 4, Y + 19.5], [x + 4, Y + 19.5], { stroke: 'l', sw: 0.9 }),
                text(x, Y + 28, String(denom), { size: 8 }));
        }
    }
    jumps.forEach((j, k) => {
        const x0 = X(j.from), x1 = X(j.to), mid = (x0 + x1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.min(22, 8 + rx * 0.35);
        const pts = ellipsePts(mid, Y - 2, rx, ry, Math.PI, 2 * Math.PI, 24);
        if (x1 < x0) pts.reverse();
        items.push(path(pts, { sw: 1.4 }));
        const end = pts[pts.length - 1];
        // The arc lands pointing down at the line, so the head opens upward.
        items.push(path([[end[0] - 4, end[1] - 6], end, [end[0] + 4, end[1] - 6]], { sw: 1.4 }));
        if (j.s != null) items.push(lbl(mid, Y - ry - 6 - (k % 2) * 0, String(j.s), { size: 10, missing: isAsked(j.s) }));
    });
    marks.forEach(m => {
        const x = X(m.v), asked = isAsked(m.s);
        items.push(circle(x, Y, 3.4, { fill: asked ? 'm' : 'g', stroke: asked ? 'm' : 'g', sw: 0 }));
        if (m.s != null) items.push(lbl(x, Y - 12, String(m.s), { size: 11, missing: asked, bold: true }));
    });
    // A set of values, drawn just above the line: a ring at an end that is not included, a filled dot at one that is,
    // and an arrow where the set carries on.
    ranges.forEach(({ from: a, to: b, open = [] }) => {
        const y = Y - 14, x0 = a == null ? -9 : X(a), x1 = b == null ? W + 9 : X(b), R = 3.8;
        items.push(line([x0 + (a == null ? 5 : R), y], [x1 - (b == null ? 5 : R), y], { sw: 2.6 }));
        [[a, x0, -1, open[0]], [b, x1, 1, open[1]]].forEach(([v, x, way, ring]) => items.push(v == null
            ? poly([[x, y], [x - way * 8, y - 4.4], [x - way * 8, y + 4.4]], { fill: 'g', sw: 0.6 })
            : circle(x, y, R, { fill: ring ? 'none' : 'g', sw: 1.8 })));
    });
    return fitPrims(items, 6);
}

export function baseTenPrims({ hundreds = 0, tens = 0, ones = 0 }) {
    const c = 4.2, items = [];
    let x = 0;
    const square = (x0, y0, s, o = {}) => poly([[x0, y0], [x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s]], { sw: 0.7, ...o });
    for (let h = 0; h < hundreds; h++) {
        items.push(square(x, 0, 10 * c, { fill: 'gtint', sw: 1.4 }));
        for (let k = 1; k < 10; k++) {
            items.push(line([x + k * c, 0], [x + k * c, 10 * c], { sw: 0.5, op: 0.7 }), line([x, k * c], [x + 10 * c, k * c], { sw: 0.5, op: 0.7 }));
        }
        x += 10 * c + 6;
    }
    if (hundreds) x += 4;
    for (let t = 0; t < tens; t++) {
        items.push(poly([[x, 0], [x + c, 0], [x + c, 10 * c], [x, 10 * c]], { fill: 'gtint', sw: 1.2 }));
        for (let k = 1; k < 10; k++) items.push(line([x, k * c], [x + c, k * c], { sw: 0.5, op: 0.7 }));
        x += c + 3.2;
    }
    if (tens) x += 6;
    // Ones stack in columns of five, from the bottom, so a count reads at a glance.
    for (let o = 0; o < ones; o++) {
        const col = Math.floor(o / 5), row = o % 5;
        items.push(square(x + col * (c + 2.4), 10 * c - (row + 1) * (c + 2.4) + 2.4, c, { fill: 'gtint', sw: 1.1 }));
    }
    if (!items.length) items.push(text(0, 20, '0', { size: 11 }));
    return fitPrims(items, 6);
}

export function arrayPrims({ rows = 1, cols = 1, groups = 0, shade = -1 }) {
    // With `shade`, the first `shade` dots in reading order are filled and the rest drawn as rings,
    // for 'what fraction of the counters …' questions.
    let k0 = 0;
    const items = [], dot = (x, y) => (shade >= 0 && k0++ >= shade
        ? circle(x, y, 4, { fill: 'white', stroke: 'g', sw: 1.3 })
        : circle(x, y, 4, { fill: 'g', stroke: 'g', sw: 0 }));
    if (groups > 0) {
        // Equal groups: `groups` rings, each holding `cols` dots in a small cluster.
        const per = cols, across = Math.ceil(Math.sqrt(per)), down = Math.ceil(per / across), s = 11;
        const R = Math.max(across, down) * s / 2 + 8, gapX = 2 * R + 10;
        for (let g = 0; g < groups; g++) {
            const gx = R + (g % 5) * gapX, gy = R + Math.floor(g / 5) * (2 * R + 10);
            items.push(poly(ellipsePts(gx, gy, R, R, 0, 2 * Math.PI, 36), { fill: 'tint', sw: 1.4 }));
            for (let k = 0; k < per; k++) {
                const cx = gx - ((across - 1) * s) / 2 + (k % across) * s, cy = gy - ((down - 1) * s) / 2 + Math.floor(k / across) * s;
                items.push(dot(cx, cy));
            }
        }
        return fitPrims(items, 6);
    }
    const s = Math.max(11, Math.min(16, 220 / Math.max(rows, cols)));
    // A light frame round the array, so it reads as one arrangement of rows and columns.
    const m = s * 0.6, x1 = (cols - 1) * s + m, y1 = (rows - 1) * s + m;
    items.push(poly([[-m, -m], [x1, -m], [x1, y1], [-m, y1]], { fill: 'none', stroke: 'l', sw: 0.9, op: 0.5 }));
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) items.push(dot(k * s, r * s));
    return fitPrims(items, 6);
}

export function pictureGraphPrims({ rows = [], key = 1, unit = '' }) {
    const R = 6.5, gap = 17, rowH = 22, x0 = 0, items = [];
    const sym = (x, y, half = false) => (half
        ? poly(ellipsePts(x, y, R, R, -Math.PI / 2, -3 * Math.PI / 2, 12), { fill: 'g', stroke: 'g', sw: 1 })
        : circle(x, y, R, { fill: 'g', stroke: 'g', sw: 0 }));
    rows.forEach((r, i) => {
        const y = i * rowH;
        items.push(text(x0 - 10, y + 4, r.name, { size: 10, anchor: 'end' }));
        if (r.n === '?' || r.n == null) { items.push(lbl(x0 + R + 4, y + 4, '?', { missing: true, size: 12, bold: true })); return; }
        const whole = Math.floor(r.n);
        for (let k = 0; k < whole; k++) items.push(sym(x0 + R + k * gap, y));
        if (r.n - whole >= 0.5) items.push(sym(x0 + R + whole * gap, y, true));
    });
    items.push(line([x0 - 4, -rowH / 2], [x0 - 4, rows.length * rowH - rowH / 2], { stroke: 'l', sw: 1.2, op: 0.8 }));
    if (key !== 1 || unit) {
        const y = rows.length * rowH + 6;
        items.push(sym(x0 + R, y), text(x0 + 2 * R + 6, y + 4, `= ${key}${unit ? ` ${unit}` : ''}`, { size: 10, anchor: 'start' }));
    }
    return fitPrims(items, 5);
}

// bag         : { bags:[{ s?, counters:[{ color, n }] }], essential }
//   one bag per entry, with its counters drawn as coloured discs (the colour's first letter on each,
//   so a black and white print still reads), four to a row; `s` names the bag under it.
const BAG_FILLS = { red: '#f87171', blue: '#60a5fa', green: '#4ade80', yellow: '#facc15', purple: '#c084fc', orange: '#fb923c' };
export function bagPrims({ bags = [] }) {
    const r = 7, gap = 18, per = 4, items = [];
    let x = 0;
    bags.forEach(b => {
        const discs = b.counters.flatMap(c => Array.from({ length: c.n }, () => c.color));
        const rows = Math.max(1, Math.ceil(discs.length / per)), W = per * gap + 14, H = rows * gap + 24, ry = 14;
        // The sack: straight sides, a rounded bottom, gathered at the top under a tie.
        const body = [[x + 6, 10], [x + W - 6, 10], [x + W, 18], ...ellipsePts(x + W / 2, 10 + H - ry, W / 2, ry, 0, Math.PI, 16), [x, 18]];
        items.push(poly(body, { fill: 'tint', sw: 1.6 }), path([[x + W / 2 - 10, 0], [x + W / 2, 10], [x + W / 2 + 10, 0]], { sw: 1.4 }));
        discs.forEach((col, i) => {
            const cx = x + 7 + gap / 2 + (i % per) * gap, cy = 10 + 8 + gap / 2 + Math.floor(i / per) * gap;
            items.push(circle(cx, cy, r, { fill: BAG_FILLS[col] || 'white', stroke: 'l', sw: 1 }), text(cx, cy + 3, col[0].toUpperCase(), { size: 8, bold: true }));
        });
        if (b.s) items.push(text(x + W / 2, 10 + H + 16, b.s, { size: 11, bold: true }));
        x += W + 24;
    });
    return fitPrims(items, 5);
}

// scale-dial  : { max, step, minor?, value, unit?, essential }
//   kitchen scales: a dial from 0 (bottom left) round to `max` (bottom right), labelled every `step`
//   with `minor` ticks between, and a needle at `value`. `unit` is printed under the hub.
export function scaleDialPrims({ max = 1000, step = 100, minor = 0, value = 0, unit = '' }) {
    const R = 52, cx = R + 6, cy = R + 6, a0 = -0.75 * Math.PI, a1 = 0.75 * Math.PI, items = [];
    const ang = (v) => a0 + (v / max) * (a1 - a0), at = (r, v) => [cx + r * Math.sin(ang(v)), cy - r * Math.cos(ang(v))];
    items.push(circle(cx, cy, R, { fill: 'tint', sw: 2 }));
    if (minor) for (let v = 0; v <= max + 1e-9; v += minor) items.push(line(at(R - 4, v), at(R - 1, v), { stroke: 'l', sw: 0.8, op: 0.8 }));
    for (let v = 0; v <= max + 1e-9; v += step) {
        items.push(line(at(R - 8, v), at(R - 1, v), { stroke: 'l', sw: 1.4 }));
        const [x, y] = at(R - 18, v);
        items.push(text(x, y + 3.5, tickText(v), { size: 8.5, bold: true }));
    }
    const tip = at(R - 6, value), back = at(-6, value), w = 2.2, ux = Math.cos(ang(value)), uy = Math.sin(ang(value));
    items.push(poly([[back[0] + ux * w, back[1] + uy * w], tip, [back[0] - ux * w, back[1] - uy * w]], { fill: 'm', stroke: 'm', sw: 0.6 }));
    items.push(circle(cx, cy, 3, { fill: 'g', stroke: 'g', sw: 0 }));
    if (unit) items.push(text(cx, cy + 22, unit, { size: 10, bold: true }));
    return fitPrims(items, 5);
}

// calendar    : { title, start, days, marks?:[{ d, s? }], essential }
//   one month: a row of day names from Monday, `start` the weekday of the 1st (0 Monday … 6 Sunday),
//   `days` dates in the month. A marked date is shaded, with its letter `s` beside the number.
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function calendarPrims({ title = '', start = 0, days = 30, marks = [] }) {
    const cw = 30, ch = 20, items = [], top = title ? 18 : 0;
    if (title) items.push(text(3.5 * cw, 11, title, { size: 11, bold: true }));
    WEEKDAYS.forEach((d, i) => {
        items.push(poly([[i * cw, top], [(i + 1) * cw, top], [(i + 1) * cw, top + ch], [i * cw, top + ch]], { fill: 'gtint', sw: 1 }));
        items.push(text(i * cw + cw / 2, top + 14, d, { size: 9, bold: true }));
    });
    const rows = Math.ceil((start + days) / 7);
    for (let d = 1; d <= days; d++) {
        const k = start + d - 1, c = k % 7, r = Math.floor(k / 7), x = c * cw, y = top + ch * (r + 1), m = marks.find(mk => mk.d === d);
        items.push(poly([[x, y], [x + cw, y], [x + cw, y + ch], [x, y + ch]], { fill: m ? 'gshade' : 'none', sw: 0.8 }));
        items.push(text(x + cw / 2, y + 14, m?.s ? `${d} ${m.s}` : String(d), { size: 9.5, bold: !!m }));
    }
    items.push(poly([[0, top], [7 * cw, top], [7 * cw, top + ch * (rows + 1)], [0, top + ch * (rows + 1)]], { fill: 'none', sw: 1.6 }));
    return fitPrims(items, 5);
}

export function tenFramePrims({ counts = [] }) {
    const c = 17, items = [];
    counts.forEach((n, f) => {
        const x0 = f * (5 * c + 16);
        items.push(poly([[x0, 0], [x0 + 5 * c, 0], [x0 + 5 * c, 2 * c], [x0, 2 * c]], { fill: 'none', sw: 1.6 }));
        for (let k = 1; k < 5; k++) items.push(line([x0 + k * c, 0], [x0 + k * c, 2 * c], { sw: 1.1 }));
        items.push(line([x0, c], [x0 + 5 * c, c], { sw: 1.1 }));
        for (let i = 0; i < Math.min(10, n); i++) {
            items.push(circle(x0 + (i % 5) * c + c / 2, Math.floor(i / 5) * c + c / 2, c * 0.32, { fill: 'g', stroke: 'g', sw: 0 }));
        }
    });
    return fitPrims(items, 6);
}

// ruler       : { to, mm?, object?:{ from, to, kind? }, blocks?, essential }
//   a centimetre ruler from 0 to `to`, numbered every centimetre (millimetre marks with `mm`), with an
//   object drawn above it from `from` to `to` (in cm; kind 'pencil', 'ribbon' or 'nail'). With
//   `blocks` (a count) there is no ruler: the object lies above that many paper clips end to end.
export function rulerPrims({ to = 10, mm = false, object = null, blocks = 0 }) {
    const items = [], k = Math.max(14, Math.min(26, 260 / Math.max(to, blocks || 1)));
    const drawObject = (x0, x1, y, kind = 'ribbon') => {
        const h = kind === 'nail' ? 5 : 10, top = y - h;
        if (kind === 'pencil') {
            const tip = Math.min(14, (x1 - x0) * 0.25);
            items.push(poly([[x0, top], [x1 - tip, top], [x1, y - h / 2], [x1 - tip, y], [x0, y]], { fill: 'gtint', sw: 1.4 }));
            items.push(line([x1 - tip, top], [x1 - tip, y], { sw: 0.9 }));
        } else if (kind === 'nail') {
            items.push(poly([[x0, top - 3], [x0 + 3, top - 3], [x0 + 3, top], [x1 - 6, top], [x1, y - h / 2], [x1 - 6, y], [x0 + 3, y], [x0 + 3, y + 3], [x0, y + 3]], { fill: 'gtint', sw: 1.3 }));
        } else {
            items.push(poly([[x0, top], [x1, top], [x1, y], [x0, y]], { fill: 'gtint', sw: 1.4 }));
        }
    };
    if (blocks > 0) {
        // Informal units: paper clips laid end to end under the object, starting at the same line.
        for (let i = 0; i < blocks; i++) {
            const x = i * k;
            items.push(poly([[x + 1, 6], [x + k - 1, 6], [x + k - 1, 12], [x + 1, 12]], { fill: 'none', sw: 1.2 }));
            items.push(line([x + 4, 9], [x + k - 5, 9], { sw: 0.8 }));
        }
        items.push(line([0, -14], [0, 14], { stroke: 'l', sw: 0.9, dash: true }));
        drawObject(0, blocks * k, 0, object?.kind);
        return fitPrims(items, 6);
    }
    const Y = 0, H = 22;
    items.push(poly([[-6, Y], [to * k + 6, Y], [to * k + 6, Y + H], [-6, Y + H]], { fill: 'tint', stroke: 'l', sw: 1.1 }));
    for (let i = 0; i <= to * 10; i++) {
        const cm = i % 10 === 0, half = i % 5 === 0;
        if (!mm && !half) continue;
        const len = cm ? 9 : half ? 6 : 3.5;
        items.push(line([(i / 10) * k, Y], [(i / 10) * k, Y + len], { stroke: 'l', sw: cm ? 1.1 : 0.7, op: 0.9 }));
        if (cm) items.push(text((i / 10) * k, Y + 19, String(i / 10), { size: 8.5 }));
    }
    items.push(text(to * k + 2, Y + 19, 'cm', { size: 7.5, anchor: 'start' }));
    if (object) {
        drawObject(object.from * k, object.to * k, Y - 3, object.kind);
        // Faint guides drop from the object's ends to the scale.
        for (const v of [object.from, object.to]) items.push(line([v * k, Y - 3], [v * k, Y + 3], { stroke: 'l', sw: 0.8, op: 0.6 }));
    }
    return fitPrims(items, 6);
}

// bar-model   : { parts:[{ v, s }], whole?, essential }
//   a part-part-whole bar: the whole on top as one bar labelled `whole`, the parts under it, each as
//   wide as its value v and labelled s ('?' in the missing-value colour).
export function barModelPrims({ parts = [], whole = '?' }) {
    const total = parts.reduce((t, p) => t + Math.max(0, p.v), 0) || 1, H = 22, items = [];
    // Each part is at least wide enough for its label; the rest of the bar is shared by size.
    const mins = parts.map(p => Math.max(28, String(p.s).length * 6.8 + 12)), spare = Math.max(0, 230 - mins.reduce((t, m) => t + m, 0));
    const widths = parts.map((p, i) => mins[i] + spare * (Math.max(0, p.v) / total)), W = widths.reduce((t, w) => t + w, 0);
    items.push(poly([[0, 0], [W, 0], [W, H], [0, H]], { fill: 'gtint', sw: 1.6 }));
    items.push(lbl(W / 2, H / 2 + 4, String(whole), { size: 11, missing: isAsked(whole), bold: true }));
    let x = 0;
    for (const [i, p] of parts.entries()) {
        const x1 = x + widths[i];
        items.push(poly([[x, H + 6], [x1, H + 6], [x1, 2 * H + 6], [x, 2 * H + 6]], { fill: 'tint', sw: 1.4 }));
        items.push(lbl((x + x1) / 2, H + 6 + H / 2 + 4, String(p.s), { size: 11, missing: isAsked(p.s) }));
        x = x1;
    }
    return fitPrims(items, 6);
}

// objects     : { items:[{ kind, s? }], essential }
//   plain three-dimensional objects in a row, with no measurements, hidden edges dashed and the
//   caption `s` under each. kind: cube, cuboid, tri-prism (lying down), cylinder, cone, sphere,
//   sq-pyramid, tri-pyramid, pent-prism, hex-prism, pent-pyramid, hex-pyramid.
const OBJ_DASH = { stroke: 'g', sw: 1.2, dash: true, op: 0.8 };
function hull(pts) {
    const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => list.reduce((h, p) => { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); return h; }, []);
    const lower = half(P), upper = half([...P].reverse());
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
// A shape from its corners and edges: the outline filled, each edge solid or dashed.
function edgeShape(items, pts, edges, hidden = []) {
    items.push(poly(hull(pts), { fill: 'tint', stroke: 'none', sw: 0 }));
    edges.forEach(([a, b], i) => items.push(line(pts[a], pts[b], hidden.includes(i) ? OBJ_DASH : { sw: 1.6 })));
}
// An n-sided prism or pyramid standing on its base: corners on an ellipse, seen from a little above.
function ngonSolid(items, cx, base, n, top, pyramid) {
    const rx = 25, ry = 9, off = n === 3 ? 100 : n === 4 ? 20 : n === 5 ? 90 : 0;
    const angs = Array.from({ length: n }, (_, k) => ((off + (360 * k) / n) * Math.PI) / 180);
    const B = angs.map(a => [cx + rx * Math.cos(a), base + ry * Math.sin(a)]);
    const xs = B.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
    const hid = B.map((p, k) => Math.sin(angs[k]) < -0.01 && p[0] > lo + 0.01 && p[0] < hi - 0.01);
    const edgeBack = (k) => Math.sin(angs[k]) + Math.sin(angs[(k + 1) % n]) < 0;
    const pts = [...B], edges = [], hidden = [];
    const add = (a, b, h) => { if (h) hidden.push(edges.length); edges.push([a, b]); };
    for (let k = 0; k < n; k++) add(k, (k + 1) % n, edgeBack(k));
    if (pyramid) {
        pts.push([cx, base - top]);
        for (let k = 0; k < n; k++) add(k, n, hid[k]);
    } else {
        B.forEach(p => pts.push([p[0], p[1] - top]));
        for (let k = 0; k < n; k++) add(n + k, n + (k + 1) % n, false);
        for (let k = 0; k < n; k++) add(k, n + k, hid[k]);
    }
    edgeShape(items, pts, edges, hidden);
}
function drawObject(items, kind, x0) {
    const cx = x0 + 36, base = 62;
    if (kind === 'cube' || kind === 'cuboid') {
        const w = kind === 'cube' ? 32 : 44, h = kind === 'cube' ? 32 : 26, dx = 16, dy = 11, L = cx - (w + dx) / 2;
        const pts = [[L, base], [L + w, base], [L + w, base - h], [L, base - h], [L + dx, base - dy], [L + w + dx, base - dy], [L + w + dx, base - h - dy], [L + dx, base - h - dy]];
        edgeShape(items, pts, [[0, 1], [1, 2], [2, 3], [3, 0], [1, 5], [5, 6], [6, 7], [7, 3], [2, 6], [0, 4], [4, 5], [4, 7]], [9, 10, 11]);
    } else if (kind === 'tri-prism') {
        const w = 40, h = 30, dx = 18, dy = 12, L = cx - (w + dx) / 2;
        const pts = [[L, base], [L + w, base], [L + w / 2, base - h], [L + dx, base - dy], [L + w + dx, base - dy], [L + w / 2 + dx, base - h - dy]];
        edgeShape(items, pts, [[0, 1], [1, 2], [2, 0], [1, 4], [2, 5], [4, 5], [0, 3], [3, 4], [3, 5]], [6, 7, 8]);
    } else if (kind === 'cylinder') {
        const rx = 20, ry = 7, top = base - 40;
        items.push(poly([[cx - rx, top], ...ellipsePts(cx, base, rx, ry, Math.PI, 0, 24), [cx + rx, top]], { fill: 'tint', stroke: 'none', sw: 0 }));
        items.push(poly(ellipsePts(cx, top, rx, ry, 0, 2 * Math.PI, 40), { fill: 'tint', sw: 1.6 }));
        items.push(path(ellipsePts(cx, base, rx, ry, 0, Math.PI, 24), { sw: 1.6 }), path(ellipsePts(cx, base, rx, ry, Math.PI, 2 * Math.PI, 24), OBJ_DASH));
        items.push(line([cx - rx, top], [cx - rx, base], { sw: 1.6 }), line([cx + rx, top], [cx + rx, base], { sw: 1.6 }));
    } else if (kind === 'cone') {
        const rx = 21, ry = 7, top = base - 46;
        items.push(poly([[cx, top], [cx + rx, base], ...ellipsePts(cx, base, rx, ry, 0, Math.PI, 24).slice(1, -1), [cx - rx, base]], { fill: 'tint', stroke: 'none', sw: 0 }));
        items.push(path(ellipsePts(cx, base, rx, ry, 0, Math.PI, 24), { sw: 1.6 }), path(ellipsePts(cx, base, rx, ry, Math.PI, 2 * Math.PI, 24), OBJ_DASH));
        items.push(line([cx - rx, base], [cx, top], { sw: 1.6 }), line([cx + rx, base], [cx, top], { sw: 1.6 }));
    } else if (kind === 'sphere') {
        const R = 23, cy = base - 22;
        items.push(circle(cx, cy, R, { fill: 'tint', sw: 1.6 }));
        items.push(path(ellipsePts(cx, cy, R, 7, 0, Math.PI, 24), { sw: 1.1, op: 0.8 }), path(ellipsePts(cx, cy, R, 7, Math.PI, 2 * Math.PI, 24), OBJ_DASH));
    } else {
        const [shape, sides] = { 'sq-pyramid': [1, 4], 'tri-pyramid': [1, 3], 'pent-pyramid': [1, 5], 'hex-pyramid': [1, 6], 'pent-prism': [0, 5], 'hex-prism': [0, 6] }[kind] || [0, 4];
        ngonSolid(items, cx, base - 4, sides, shape ? 46 : 34, !!shape);
    }
}
export function objectsPrims({ items: list = [] }) {
    const items = [];
    list.forEach((o, i) => {
        const x0 = i * 84;
        drawObject(items, o.kind, x0);
        if (o.s) items.push(text(x0 + 36, 82, o.s, { size: 11, bold: true }));
    });
    return fitPrims(items, 5);
}

// jugs        : { jugs:[{ max?, step?, level, unit?, w?, h?, s?, scale? }], essential }
//   containers side by side, each filled to `level` (a value on its scale, or a fraction of its
//   height with no scale). With a scale, a mark every `step` up to `max`, labelled with the unit.
export function jugsPrims({ jugs = [] }) {
    const items = [];
    let x = 0;
    const tall = Math.max(...jugs.map(j => j.h || 90));
    jugs.forEach((j) => {
        const w = j.w || 56, h = j.h || 90, scale = j.scale !== false && j.max, y0 = 6 + tall - h, bot = y0 + h;
        const frac = scale ? j.level / j.max : j.level;
        const wy = bot - frac * (h - 8);
        if (frac > 0) items.push(poly([[x, wy], [x + w, wy], [x + w, bot], [x, bot]], { fill: 'gtint', stroke: 'none', sw: 0 }));
        if (frac > 0) items.push(line([x, wy], [x + w, wy], { sw: 1.1 }));
        items.push(path([[x - 4, y0 - 4], [x, y0 + 2], [x, bot], [x + w, bot], [x + w, y0]], { sw: 1.8 }));
        if (j.handle !== false && scale) items.push(path([[x + w, y0 + 12], [x + w + 12, y0 + 16], [x + w + 12, y0 + h * 0.55], [x + w, y0 + h * 0.6]], { sw: 1.8 }));
        if (scale) {
            const n = Math.round(j.max / j.step);
            for (let k = 1; k <= n; k++) {
                const y = bot - (k / n) * (h - 8);
                const named = n <= 6 || k % 2 === 0;
                items.push(line([x, y], [x + (named ? 12 : 8), y], { sw: 1.2 }));
                const v = Math.round(k * j.step * 1000) / 1000;
                // Outside the wall, where neither the water nor its surface line can strike them.
                if (named) items.push(text(x - 7, y + 3, `${tickText(v)}${j.unit ? ` ${j.unit}` : ''}`, { size: 8, anchor: 'end' }));
                if (j.minor) for (let m = 1; m < j.minor; m++) { const ym = y + (m / j.minor) * ((h - 8) / n); items.push(line([x, ym], [x + 6, ym], { sw: 0.8, op: 0.8 })); }
            }
        }
        if (j.s) items.push(text(x + w / 2, bot + 16, j.s, { size: 11, bold: true }));
        x += w + (scale ? 58 : 22);
    });
    return fitPrims(items, 5);
}

// grid-map    : { cols, rows, mode?, items?:[{ c, r, s }], shapes?:[{ pts, fill?, s? }], path?:[[c, r], …], compass?, essential }
//   mode 'cells' (default): a grid of squares named by a letter for the column (A from the left) and
//   a number for the row (1 at the bottom); an item sits in the square (c, r), counted from 0.
//   mode 'points': a first-quadrant coordinate plane from 0 to cols and 0 to rows; an item is a dot
//   at the point (c, r) with its label. Shapes are drawn in grid units (x from the left edge, y up
//   from the bottom edge), with the label s at the point `at` when given. A path joins square centres with an arrow at its end. `compass` adds an
//   N arrow.
export function gridMapPrims({ cols = 6, rows = 5, mode = 'cells', items = [], shapes = [], path: route = [], compass = false }) {
    const cs = mode === 'points' ? 28 : 36, W = cols * cs, H = rows * cs, items_ = [];
    const X = (x) => x * cs, Y = (y) => H - y * cs;
    shapes.forEach((sh) => {
        items_.push(poly(sh.pts.map(([x, y]) => [X(x), Y(y)]), { fill: sh.fill || 'gtint', sw: sh.sw || 1.8 }));
        if (sh.s) { const [cx, cy] = sh.at || [sh.pts.reduce((t, p) => t + p[0], 0) / sh.pts.length, sh.pts.reduce((t, p) => t + p[1], 0) / sh.pts.length]; items_.push(text(X(cx), Y(cy) + 4, sh.s, { size: 11, bold: true })); }
    });
    for (let i = 0; i <= cols; i++) items_.push(line([X(i), Y(0)], [X(i), Y(rows)], { stroke: 'l', sw: mode === 'points' && i === 0 ? 1.8 : 0.7, op: mode === 'points' && i === 0 ? 1 : 0.55 }));
    for (let j = 0; j <= rows; j++) items_.push(line([X(0), Y(j)], [X(cols), Y(j)], { stroke: 'l', sw: mode === 'points' && j === 0 ? 1.8 : 0.7, op: mode === 'points' && j === 0 ? 1 : 0.55 }));
    // A heavy outline goes on again over the grid, so the grid doesn't grey it out.
    shapes.filter(sh => sh.sw).forEach((sh) => items_.push(poly(sh.pts.map(([x, y]) => [X(x), Y(y)]), { fill: 'none', sw: sh.sw })));
    if (mode === 'points') {
        for (let i = 0; i <= cols; i++) items_.push(text(X(i), Y(0) + 13, String(i), { size: 9 }));
        for (let j = 1; j <= rows; j++) items_.push(text(X(0) - 8, Y(j) + 3.5, String(j), { size: 9 }));
        items.forEach((it) => {
            items_.push(circle(X(it.c), Y(it.r), 3.2, { fill: 'm', stroke: 'm', sw: 0 }));
            if (it.s) items_.push(text(X(it.c) + 8, Y(it.r) - 6, it.s, { size: 10.5, bold: true, anchor: 'start' }));
        });
    } else {
        for (let i = 0; i < cols; i++) items_.push(text(X(i + 0.5), Y(0) + 14, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] ?? '', { size: 10, bold: true }));
        for (let j = 0; j < rows; j++) items_.push(text(X(0) - 9, Y(j + 0.5) + 3.5, String(j + 1), { size: 10, bold: true }));
        items.forEach((it) => items_.push(text(X(it.c + 0.5), Y(it.r + 0.5) + (route.length > 1 ? 12 : 3.5), it.s, { size: it.s.length > 4 ? 8 : 9.5, bold: true, color: 'g' })));
        if (route.length > 1) {
            const P = route.map(([c, r]) => [X(c + 0.5), Y(r + 0.5)]);
            items_.push(path(P, { stroke: 'm', sw: 2 }));
            const [a, b] = [P[P.length - 2], P[P.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
            items_.push(poly([b, [b[0] - 8 * ux - 4 * uy, b[1] - 8 * uy + 4 * ux], [b[0] - 8 * ux + 4 * uy, b[1] - 8 * uy - 4 * ux]], { fill: 'm', stroke: 'm', sw: 0.5 }));
        }
    }
    if (compass) {
        const x = W + 22, y = 18;
        items_.push(line([x, y + 16], [x, y - 8], { sw: 1.6 }), poly([[x, y - 12], [x - 4, y - 4], [x + 4, y - 4]], { fill: 'g', stroke: 'g', sw: 0.5 }));
        items_.push(text(x, y - 15, 'N', { size: 10, bold: true }));
    }
    return fitPrims(items_, 6);
}

// angles      : { angles:[{ a, rot?, s? }], essential }
//   angles side by side, each two arms from a vertex with an arc (90° too: a square mark would answer the question); `rot` turns the
//   first arm anticlockwise from pointing right, and `s` is the caption under it.
export function anglesPrims({ angles = [] }) {
    const items = [], L = 40, D = Math.PI / 180;
    angles.forEach((g, i) => {
        const cx = i * 110 + 55, cy = 50, r0 = (g.rot || 0) * D, r1 = r0 + g.a * D;
        const at = (r, t) => [cx + r * Math.cos(t), cy - r * Math.sin(t)];
        items.push(line([cx, cy], at(L, r0), { sw: 1.8 }), line([cx, cy], at(L, r1), { sw: 1.8 }));
        const n = Math.max(8, Math.round(g.a / 6)), R = g.a > 180 ? 10 : 13;
        items.push(path(Array.from({ length: n + 1 }, (_, k) => at(R, r0 + ((r1 - r0) * k) / n)), { stroke: 'm', sw: 1.3 }));
        items.push(circle(cx, cy, 2, { fill: 'g', stroke: 'g', sw: 0 }));
        if (g.s) items.push(text(cx, cy + 52, g.s, { size: 11, bold: true }));
    });
    return fitPrims(items, 6);
}

// protractor  : { a, essential }
//   a protractor with marks every 10° (numbers every 20°), one arm along 0° and the other at a°.
export function protractorPrims({ a = 60 }) {
    const R = 80, cx = R + 8, cy = R + 8, D = Math.PI / 180, items = [];
    const at = (r, t) => [cx + r * Math.cos(t * D), cy - r * Math.sin(t * D)];
    items.push(poly([...Array.from({ length: 37 }, (_, k) => at(R, 5 * k)), [cx - R, cy]], { fill: 'tint', sw: 1.6 }));
    for (let t = 0; t <= 180; t += 5) items.push(line(at(R, t), at(R - (t % 10 ? 4 : 8), t), { stroke: 'l', sw: t % 10 ? 0.7 : 1.1 }));
    for (let t = 0; t <= 180; t += 20) { const [x, y] = at(R - 16, t === 0 ? 5 : t === 180 ? 175 : t); items.push(text(x, y + 3.5, String(t), { size: 8 })); }
    items.push(line([cx - R, cy], [cx + R, cy], { stroke: 'l', sw: 1 }));
    items.push(line([cx, cy], at(R + 14, 0), { stroke: 'm', sw: 2 }), line([cx, cy], at(R + 14, a), { stroke: 'm', sw: 2 }));
    items.push(circle(cx, cy, 2.5, { fill: 'm', stroke: 'm', sw: 0 }));
    return fitPrims(items, 6);
}

// decimal-grid : { n: 10 | 100, shade, essential }
//   a strip of ten (tenths) or a 10 × 10 square (hundredths) with the first `shade` parts shaded,
//   a column at a time in the square so whole tenths show as full columns.
export function decimalGridPrims({ n = 10, shade = 0 }) {
    const items = [], c = n === 10 ? 22 : 15, cols = 10, rows = n === 10 ? 1 : 10;
    for (let k = 0; k < n; k++) {
        const col = n === 10 ? k : Math.floor(k / 10), row = n === 10 ? 0 : k % 10, x = col * c, y = row * c;
        items.push(poly([[x, y], [x + c, y], [x + c, y + c], [x, y + c]], { fill: k < shade ? 'gshade' : 'white', stroke: 'g', sw: 0.8 }));
    }
    items.push(poly([[0, 0], [cols * c, 0], [cols * c, rows * c], [0, rows * c]], { fill: 'none', sw: 1.8 }));
    return fitPrims(items, 5);
}
