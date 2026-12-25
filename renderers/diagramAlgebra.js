// renderers/diagramAlgebra.js
// Pictures for algebra: an area model, a balance, a function machine and an addition pyramid. A '?' is drawn in
// the missing-value colour; a letter is given, so it is not.
//
// area-model : { cols:[{ s, w }], rows:[{ s, h }], cells?:[[s, …], …], essential:true }
//   A rectangle cut into columns and rows. `s` labels the length of a part along the top or the left (leave it
//   out for no label), `w` and `h` are the lengths it is drawn to, and `cells` holds the area of each part.
// balance    : { left:[…], right:[…], heavier?:'left'|'right', essential:true }
//   A level balance, or one that tips to its heavier side. A string is a box with that label, a number is a weight.
// machine    : { input, steps:['× 3', '+ 5'], output, mids?:[…], essential:true }
//   A function machine: the input, one box for each operation, and the output.
// number-pyramid : { rows:[[top], [a, b], [c, d, e]], essential:true }
//   Bricks where each one is the sum of the two below it. A brick with no label is left empty.
import { poly, line, circle, text, lbl, fitPrims, dimTicks, labelHalf } from './diagramKit.js';

const RULE = { stroke: 'l', sw: 1, op: 0.7 };
const asked = (s) => s === '?';
const total = (list, k) => list.reduce((t, x) => t + x[k], 0);

export function areaModelPrims({ cols, rows, cells = [] }) {
    const sumW = total(cols, 'w'), sumH = total(rows, 'h');
    // to scale, but never so thin that a label does not fit, or that a student can't write in an empty part
    const full = cells.length > 0 && cells.flat().every(s => s != null), [thin, low] = full ? [20, 20] : [34, 26];
    const W = Math.max(110, Math.min(190, Math.max(78, rows.length * 30) * sumW / sumH)), H = Math.max(rows.length * 30, Math.min(110, W * sumH / sumW));
    const sizes = (list, k, all, least) => {
        const raw = list.map(x => Math.max(least, x[k] / total(list, k) * all)), s = raw.reduce((t, v) => t + v, 0);
        return raw.map(v => v * all / s);
    };
    const widest = (c) => Math.max(0, ...cells.map(r => (r[c] == null ? 0 : labelHalf(r[c], 11).hw * 2 + 10)), cols[c].s ? labelHalf(cols[c].s, 11).hw * 2 + 6 : 0);
    const w = sizes(cols, 'w', W, thin).map((v, c) => Math.max(v, widest(c))), h = sizes(rows, 'h', H, low);
    const at = (list) => list.reduce((out, v) => [...out, out[out.length - 1] + v], [0]), X = at(w), Y = at(h), items = [], names = [];
    rows.forEach((r, j) => cols.forEach((c, i) => {
        items.push(poly([[X[i], Y[j]], [X[i + 1], Y[j]], [X[i + 1], Y[j + 1]], [X[i], Y[j + 1]]], { fill: (i + j) % 2 ? 'gtint' : 'tint', sw: 1.6 }));
        const s = cells[j]?.[i];
        if (s != null) names.push(lbl((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2 + 4, s, { missing: asked(s), size: asked(s) ? 14 : 11 }));
    }));
    cols.forEach((c, i) => {
        if (c.s == null) return;
        items.push(...dimTicks([X[i] + 1.5, -8], [X[i + 1] - 1.5, -8], 3, RULE));
        names.push(lbl((X[i] + X[i + 1]) / 2, -14, c.s, { missing: asked(c.s) }));
    });
    rows.forEach((r, j) => {
        if (r.s == null) return;
        items.push(...dimTicks([-8, Y[j] + 1.5], [-8, Y[j + 1] - 1.5], 3, RULE));
        names.push(lbl(-14, (Y[j] + Y[j + 1]) / 2 + 4, r.s, { missing: asked(r.s), anchor: 'end' }));
    });
    return fitPrims([...items, ...names]);
}

const BOX = 24, GAP = 3, IN_ROW = 4;
export function balancePrims({ left, right, heavier }) {
    const items = [], names = [];
    const widthOf = (it) => (typeof it === 'number' ? 22 : Math.max(BOX, labelHalf(it, 11).hw * 2 + 8));
    const rowsOf = (list) => Array.from({ length: Math.ceil(list.length / IN_ROW) }, (_, i) => list.slice(i * IN_ROW, (i + 1) * IN_ROW));
    const rowW = (row) => row.reduce((t, it) => t + widthOf(it) + GAP, -GAP);
    const pan = Math.max(84, ...[left, right].flatMap(rowsOf).map(r => rowW(r) + 16)), arm = pan / 2 + 24;
    const drop = { left: -11, right: 11 }[heavier] || 0;
    for (const [list, cx, dy] of [[left, -arm, -drop], [right, arm, drop]]) {
        items.push(line([cx - pan / 2, dy], [cx + pan / 2, dy], { sw: 2.4 }), line([cx, dy], [cx, dy + 14], { sw: 1.8 }));
        rowsOf(list).forEach((row, j) => {
            let x = cx - rowW(row) / 2;
            const y = dy - 1.5 - j * (BOX + 2);
            for (const it of row) {
                const w = widthOf(it), m = x + w / 2;
                if (typeof it === 'number') {
                    // a weight: a disc on the pan
                    items.push(circle(m, y - 11, 11, { fill: 'gshade', sw: 1.4 }));
                    names.push(text(m, y - 7, String(it), { size: String(it).length > 2 ? 9 : 11, bold: true }));
                } else {
                    items.push(poly([[x, y], [x + w, y], [x + w, y - BOX], [x, y - BOX]], { fill: 'tint', sw: 1.6 }));
                    names.push(lbl(m, y - BOX / 2 + 4, it, { missing: asked(it), size: 12 }));
                }
                x += w + GAP;
            }
        });
    }
    items.push(line([-arm, 14 - drop], [arm, 14 + drop], { sw: 2.4 }), poly([[0, 14], [13, 42], [-13, 42]], { fill: 'gtint', sw: 1.8 }));
    return fitPrims([...items, ...names]);
}

const arrow = (x0, x1, y) => [line([x0, y], [x1 - 3, y], { stroke: 'l', sw: 1.4, op: 0.85 }), poly([[x1, y], [x1 - 6, y - 3.4], [x1 - 6, y + 3.4]], { fill: 'l', stroke: 'l', sw: 0.6, op: 0.85 })];
export function machinePrims({ input, steps, output, mids = [] }) {
    const items = [], names = [], H = 32, run = 22, cy = H / 2;
    let x = 0;
    const say = (s) => {
        const w = labelHalf(s, 12).hw * 2;
        names.push(lbl(x + w / 2, cy + 4.2, s, { missing: asked(s), size: asked(s) ? 14 : 12 }));
        x += w + 5;
    };
    say(String(input));
    steps.forEach((s, i) => {
        const w = Math.max(44, labelHalf(s, 12).hw * 2 + 16);
        items.push(...arrow(x, x + run, cy));
        x += run + 2;
        items.push(poly([[x, 0], [x + w, 0], [x + w, H], [x, H]], { fill: 'gtint', sw: 1.8 }));
        names.push(text(x + w / 2, cy + 4.2, s, { size: 12, bold: true }));
        x += w + 2;
        if (mids[i] != null && i < steps.length - 1) {
            items.push(...arrow(x, x + run, cy));
            x += run + 5;
            say(String(mids[i]));
        }
    });
    items.push(...arrow(x, x + run, cy));
    x += run + 5;
    say(String(output));
    return fitPrims([...items, ...names]);
}

export function numberPyramidPrims({ rows }) {
    const items = [], names = [], H = 25;
    const W = Math.max(46, ...rows.flat().filter(s => s != null).map(s => labelHalf(s, 11).hw * 2 + 12));
    rows.forEach((row, j) => row.forEach((s, i) => {
        const x = (i - row.length / 2) * W, y = j * H;
        items.push(poly([[x, y], [x + W, y], [x + W, y + H], [x, y + H]], { fill: (i + j) % 2 ? 'gtint' : 'tint', sw: 1.6 }));
        if (s != null) names.push(lbl(x + W / 2, y + H / 2 + 4, String(s), { missing: asked(s), size: asked(s) ? 14 : 11 }));
    }));
    return fitPrims([...items, ...names]);
}
