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

export function numberLinePrims({ from, to, step = 1, labelEvery = 1, marks = [], jumps = [], ranges = [], ends = false, denom = 0, fracLabels = false }) {
    // A fraction line: ticks every 1/denom, whole numbers labelled, and with fracLabels every tick
    // labelled as a stacked fraction (improper above 1).
    if (denom) { step = 1 / denom; labelEvery = denom; }
    const n = Math.round((to - from) / step);
    const gap = Math.max(14, Math.min(34, 300 / Math.max(1, n)));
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
        if (labelled) {
            const s = String(Math.round(v * 1000) / 1000);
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
        items.push(text(x, y + 3.5, String(Math.round(v * 1000) / 1000), { size: 8.5, bold: true }));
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
    const total = parts.reduce((t, p) => t + Math.max(0, p.v), 0) || 1, W = 230, H = 22, items = [];
    items.push(poly([[0, 0], [W, 0], [W, H], [0, H]], { fill: 'gtint', sw: 1.6 }));
    items.push(lbl(W / 2, H / 2 + 4, String(whole), { size: 11, missing: isAsked(whole), bold: true }));
    let x = 0;
    for (const p of parts) {
        const w = Math.max(28, (p.v / total) * W);
        const x1 = Math.min(W, x + w);
        items.push(poly([[x, H + 6], [x1, H + 6], [x1, 2 * H + 6], [x, 2 * H + 6]], { fill: 'tint', sw: 1.4 }));
        items.push(lbl((x + x1) / 2, H + 6 + H / 2 + 4, String(p.s), { size: 11, missing: isAsked(p.s) }));
        x = x1;
    }
    return fitPrims(items, 6);
}
