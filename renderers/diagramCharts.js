// renderers/diagramCharts.js
// Displays of data by category or over time: sector graphs, divided bar graphs, column graphs and
// line graphs. Numerical data has its own builders in diagramPrims.js (histogram, dot plot, box plot).
//
// sector-graph : { parts:[{ name, share, s?, square? }], essential }
//   share is any weight; the angles come from the total. `s` is written inside the sector ('?' and a
//   lone letter in the missing-value colour) and `square` marks a right angle at the centre.
// divided-bar  : { parts:[{ name, share, s? }], total?, scale?, essential }
//   `s` labels the length of a part above the bar, `total` the whole bar below it, and `scale` draws
//   a percentage scale under the bar instead.
// data-graph   : { kind:'column'|'line', points:[{ x, v, v2? }], step, top, from?, minor?, yTitle, legend?, essential }
//   With `legend` ([first, second]) each column has a second, unshaded column beside it for v2.
//   gridlines every `step` from `from` (default 0) to `top`; `minor` adds one halfway between. A point
//   with v null is drawn as a '?'.
import { poly, line, path, circle, text, lbl, rAng, ellipsePts, fitPrims, dimTicks, labelHalf, wrapWords } from './diagramKit.js';
import { fmtNum, niceStep } from './diagramGrid.js';

// Neighbouring parts never share a fill, and the fills differ in greyscale.
const FILLS = ['none', 'gtint', 'gshade', 'gtint', 'tint'];
const isAsked = (s) => /^(\?|\d?[a-z]°?)$/.test(s);

export function sectorGraphPrims({ parts }) {
    const R = 54, total = parts.reduce((t, p) => t + p.share, 0), items = [], names = [];
    let a = -Math.PI / 2;
    parts.forEach((p, i) => {
        const b = a + p.share / total * 2 * Math.PI, m = (a + b) / 2, [cx, cy] = [Math.cos(m), Math.sin(m)];
        items.push(poly([[0, 0], ...ellipsePts(0, 0, R, R, a, b, Math.max(8, Math.round((b - a) * 14)))], { fill: FILLS[i], sw: 1.6 }));
        if (p.square) items.push(rAng(0, 0, Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), 8, 1.2));
        if (p.s) {
            // The narrower the sector, the further out its label has to sit to clear both edges.
            const d = R * (b - a > Math.PI / 2 ? 0.52 : b - a > 0.8 ? 0.66 : 0.75);
            names.push(lbl(cx * d, cy * d + 3.6, p.s, { missing: isAsked(p.s), size: 10.5 }));
        }
        const { hw, hh } = labelHalf(p.name, 10.5), d = R + 6;
        names.push(text(cx * d + cx * hw, cy * d + cy * hh + 3, p.name, { size: 10.5 }));
        a = b;
    });
    return fitPrims([...items, ...names]);
}

export const BAR_WIDTH = 260;
/** True when a part's name fits inside its piece of the bar. */
export const fitsBar = (name, share, total) => share / total * BAR_WIDTH >= labelHalf(name, 10).hw * 2 + 6;

export function dividedBarPrims({ parts, total, scale, cells, given: told = false }) {
    const H = 28, sum = parts.reduce((t, p) => t + p.share, 0), items = [], X = (v) => v / sum * BAR_WIDTH;
    // Lengths such as x, 2x and x + 4 are all given, so none of them is marked as the one to find.
    const given = told || parts.some(p => /[a-z] [+-]/.test(p.s || ''));
    let at = 0;
    parts.forEach((p, i) => {
        const [x0, x1] = [X(at), X(at + p.share)], m = (x0 + x1) / 2;
        items.push(poly([[x0, 0], [x1, 0], [x1, H], [x0, H]], { fill: FILLS[i], sw: 1.6 }));
        // A bar model shows every equal part, so its names go under the bar instead of across the lines.
        if (cells) for (let k = 1; k < p.share; k++) items.push(line([X(at + k), 0], [X(at + k), H], { sw: 0.8, op: 0.7 }));
        if (p.name) items.push(text(m, cells ? H + 13 : H / 2 + 3.5, p.name, { size: 10 }));
        if (p.s) items.push(...dimTicks([x0 + 1.5, -8], [x1 - 1.5, -8], 3, { stroke: 'l', sw: 1, op: 0.7 }), lbl(m, -14, String(p.s), { missing: p.s === '?' || (!given && isAsked(p.s)), size: 10.5 }));
        at += p.share;
    });
    if (scale) {
        items.push(line([0, H + 8], [BAR_WIDTH, H + 8], { stroke: 'l', sw: 1.1, op: 0.8 }));
        for (let v = 0; v <= 100; v += 10) {
            const x = v / 100 * BAR_WIDTH;
            items.push(line([x, H + 8], [x, H + (v % 20 ? 11 : 13)], { stroke: 'l', sw: 1.1, op: 0.8 }));
            if (v % 20 === 0) items.push(text(x, H + 23, `${v}%`, { size: 9 }));
        }
    } else if (total) {
        const y = H + (cells && parts.some(p => p.name) ? 22 : 9);
        items.push(...dimTicks([0, y], [BAR_WIDTH, y], 3, { stroke: 'l', sw: 1, op: 0.7 }), lbl(BAR_WIDTH / 2, y + 13, total, { missing: total === '?', size: 10.5 }));
    }
    return fitPrims(items);
}

export function dataGraphPrims({ kind, points, step, top, from = 0, minor = false, yTitle, legend = null, W, H: tall = 144 }) {
    const n = points.length, line_ = kind === 'line', wide = Math.max(...points.map(p => p.x.length)) * 5 + 6;
    const colW = W ? (W - 26) / n : Math.max(legend ? 40 : 30, wide, Math.min(44, 230 / n)), x1 = n * colW, H = tall - 40;
    const Y = (v) => H - (v - from) / (top - from) * H, X = (i) => (i + 0.5) * colW, items = [];
    const rule = (v, op) => items.push(line([0, Y(v)], [x1, Y(v)], { stroke: 'f', sw: 0.8, ...(op ? { op } : {}) }));
    if (minor) for (let v = from + step / 2; v < top; v += step) rule(v, 0.12);
    for (let v = from; v <= top; v += step) {
        rule(v);
        items.push(text(-5, Y(v) + 3, String(v), { size: 9, anchor: 'end' }));
    }
    points.forEach((p, i) => {
        if (p.v == null) items.push(lbl(X(i), H - 5, '?', { missing: true, size: 13 }));
        else if (!line_ && legend) {
            const w = colW * 0.32;
            items.push(poly([[X(i) - w, Y(p.v)], [X(i), Y(p.v)], [X(i), H], [X(i) - w, H]], { fill: 'gshade', sw: 1.4 }));
            if (p.v2 != null) items.push(poly([[X(i), Y(p.v2)], [X(i) + w, Y(p.v2)], [X(i) + w, H], [X(i), H]], { fill: 'none', sw: 1.4 }));
        } else if (!line_) {
            const [l, r] = [X(i) - colW * 0.3, X(i) + colW * 0.3];
            items.push(poly([[l, Y(p.v)], [r, Y(p.v)], [r, H], [l, H]], { fill: 'gshade', sw: 1.4 }));
        }
        items.push(text(X(i), H + 13, p.x, { size: 9 }));
    });
    if (line_) {
        const pts = points.map((p, i) => [X(i), Y(p.v)]);
        items.push(path(pts, { sw: 1.8 }), ...pts.map(([x, y]) => circle(x, y, 2.6, { fill: 'g', stroke: 'g', sw: 0 })));
    }
    items.push(path([[0, 0], [0, H], [x1, H]], { stroke: 'l', sw: 1.4, op: 0.85 }));
    if (yTitle) items.push(text(-4, -9, yTitle, { size: 9.5, anchor: 'start' }));
    if (legend) {
        const y = H + 28;
        items.push(poly([[0, y - 8], [9, y - 8], [9, y + 1], [0, y + 1]], { fill: 'gshade', sw: 1.2 }), text(13, y, legend[0], { size: 9, anchor: 'start' }));
        const x2 = 26 + legend[0].length * 5.5;
        items.push(poly([[x2, y - 8], [x2 + 9, y - 8], [x2 + 9, y + 1], [x2, y + 1]], { fill: 'none', sw: 1.2 }), text(x2 + 13, y, legend[1], { size: 9, anchor: 'start' }));
    }
    return fitPrims(items);
}

// ─── Pareto chart ───────────────────────────────────────────────────────────
// diagram: { type:'pareto', bars:[{ x, freq }], step, yTitle?, line?: false, read?: 80, hide?: [names], essential }
//   Columns from most to least frequent (sorted here), against frequencies on the left. The line shows the
//   cumulative percentage, on the right, at the right-hand edge of each column, so both scales agree: 100% is
//   level with the total. read marks a percentage across to the line and down. line:false and hide leave the
//   line or a column for the student to draw.
export function paretoPrims({ bars, step, yTitle = 'Frequency', line: withLine = true, read, hide = [], W = 250, H = 122 }) {
    const sorted = paretoOrder(bars), total = sorted.reduce((s, b) => s + b.freq, 0), colW = Math.max(30, Math.min(48, W / sorted.length)), x1 = colW * sorted.length, Y = (v) => H - v / total * H, items = [];
    const by = step ?? niceStep(total, 6), cum = sorted.map((_, i) => sorted.slice(0, i + 1).reduce((s, b) => s + b.freq, 0));
    for (let v = 0; v <= total + 1e-9; v += by) items.push(line([0, Y(v)], [x1, Y(v)], { stroke: 'f', sw: 0.8 }), text(-5, Y(v) + 3, fmtNum(v), { size: 9, anchor: 'end' }));
    for (let p = 0; p <= 100; p += 20) items.push(line([x1, Y(total * p / 100)], [x1 + 3, Y(total * p / 100)], { stroke: 'l', sw: 1.1, op: 0.85 }), text(x1 + 6, Y(total * p / 100) + 3, `${p}%`, { size: 9, anchor: 'start' }));
    const names = sorted.map(b => wrapWords(b.x, Math.max(6, Math.floor((colW - 3) / 4.7))));
    sorted.forEach((b, i) => {
        if (!hide.includes(b.x)) items.push(poly([[i * colW, Y(b.freq)], [(i + 1) * colW, Y(b.freq)], [(i + 1) * colW, H], [i * colW, H]], { fill: 'gshade', sw: 1.4 }));
        names[i].forEach((s, j) => items.push(text((i + 0.5) * colW, H + 12 + j * 10, s, { size: 8.5 })));
    });
    items.push(path([[0, 0], [0, H], [x1, H], [x1, 0]], { stroke: 'l', sw: 1.4, op: 0.85 }));
    if (withLine) {
        const pts = cum.map((c, i) => [(i + 1) * colW, Y(c)]);
        items.push(path(pts, { sw: 1.8, stroke: 'm' }), ...pts.map(([x, y]) => circle(x, y, 2.6, { fill: 'm', stroke: 'm', sw: 0 })));
    }
    if (read != null) {
        const v = total * read / 100, i = cum.findIndex(c => c >= v - 1e-9), x = i ? (i + (v - cum[i - 1]) / (cum[i] - cum[i - 1])) * colW : colW;
        items.push(path([[x1, Y(v)], [x, Y(v)], [x, H]], { stroke: 'l', sw: 1.6, dash: true }));
    }
    items.push(text(-20, -9, yTitle, { size: 9.5, anchor: 'start' }), text(x1 + 24, -9, 'Cumulative %', { size: 9.5, anchor: 'end' }));
    return fitPrims(items);
}
/** The columns of a Pareto chart, most frequent first. */
export const paretoOrder = (bars) => [...bars].sort((a, b) => b.freq - a.freq);
