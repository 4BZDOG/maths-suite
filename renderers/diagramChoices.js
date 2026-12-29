// renderers/diagramChoices.js
// Drawings lettered A to D, for a question that asks which one is right.
//
// diagram: { type:'choices', options:[diagram, diagram, diagram, diagram], cols?: 1 | 2, essential:true }
//   Each option is any other diagram. They are drawn at one size: two by two, or one under another when they
//   are wide and flat (number lines, box plots). Histograms share one height and box plots one number line, so
//   that students compare the data and not the axes. fourChoices() (core/choices.js) shuffles them and gives the letter.
import { text, fitPrims } from './diagramKit.js';

const KEY = 13, GAP = 6;                      // the letter's column, and the room between drawings
const letter = (i) => String.fromCharCode(65 + i);

/** The options with a shared axis, where they are all the same kind of chart. */
export function alike(options) {
    const all = (type) => options.every(o => o.type === type);
    if (all('histogram')) {
        const tall = (o) => (o.cumulative ? o.bins.reduce((t, b) => t + b.freq, 0) : Math.max(...o.bins.map(b => b.freq))), top = Math.max(...options.map(o => o.top ?? tall(o)));
        return options.map(o => ({ ...o, top }));
    }
    if (all('box-plot')) {
        const ends = options.flatMap(o => [o.min, o.max, ...(o.outliers || [])]), [least, most] = [Math.min(...ends), Math.max(...ends)], room = (most - least) * 0.06;
        return options.map(o => ({ ...o, lo: o.lo ?? Math.floor(least - room), hi: o.hi ?? Math.ceil(most + room) }));
    }
    return options;
}

export function choicesPrims({ options, cols }, build) {
    const set = alike(options), flat = set.map(build).every(p => p.w > 2.4 * p.h), n = cols ?? (flat ? 1 : 2);
    // Redraw at the size of the space, so that the lettering stays the size it is anywhere else.
    const [w, h] = n === 1 ? [236, 52] : [116, 116];
    let W = w, H = h, cells;
    for (let i = 0; i < 6; i++) {
        cells = set.map(o => build({ ...o, W, H }));
        const over = [Math.max(...cells.map(p => p.w)) - w, Math.max(...cells.map(p => p.h)) - h];
        if (over.every(v => v <= 0)) break;
        W = Math.max(48, W - Math.max(0, over[0])); H = Math.max(24, H - Math.max(0, over[1]));
    }
    // A kind that can't be redrawn is scaled down; diagramProblems() says when that makes the lettering too small.
    const k = Math.min(1, ...cells.map(p => Math.min(w / p.w, h / p.h)));
    const wide = Math.max(...cells.map(p => p.w)) * k + KEY + GAP, items = [];
    let y = 0;
    for (let r = 0; r * n < cells.length; r++) {
        const row = cells.slice(r * n, r * n + n), tall = Math.max(...row.map(p => p.h)) * k;
        row.forEach((p, c) => {
            const dx = c * wide + KEY, dy = y + (tall - p.h * k) / 2, at = ([a, b]) => [dx + a * k, dy + b * k];
            items.push(text(c * wide, y + (n === 1 ? tall / 2 + 1 : 12), letter(r * n + c), { size: 11.5, bold: true, anchor: 'start' }));
            for (const it of p.items) items.push({ ...it, ...(it.pts && { pts: it.pts.map(at) }), ...(it.x != null && { x: at([it.x, 0])[0], y: at([0, it.y])[1] }), ...(it.cx != null && { cx: at([it.cx, 0])[0], cy: at([0, it.cy])[1], r: it.r * k }), ...(it.size && { size: it.size * k }) });
        });
        y += tall + GAP;
    }
    return fitPrims(items, 4);
}
