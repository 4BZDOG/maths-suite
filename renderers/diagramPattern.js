// renderers/diagramPattern.js
// Growing patterns: figures made from matchsticks, tiles, or tables with seats round them.
//
// diagram: { type:'pattern', figures:[{ sticks?, tiles?, shaded?, tables?, seats? }], name?, essential:true }
//   sticks : [[x1, y1, x2, y2], …] each one a matchstick
//   tiles  : [[x, y], …] the bottom left corner of each unit square; `shaded` squares are darker
//   tables : [[x, y, w], …] the bottom left corner of a table and its length
//   seats  : [[x, y], …] the middle of each seat
//   name   : the word under each figure ('Shape' gives Shape 1, Shape 2, …)
// Lengths are in the figure's own units, with y going up. Every figure is drawn at one scale, on one base line.
import { circle, fitPrims, line, poly, text } from './diagramKit.js';

const WIDTH = 318, TALL = 118, GAP = 16, CAPTION = 11, SEAT = 0.27;

function extent({ sticks = [], tiles = [], shaded = [], tables = [], seats = [] }) {
    const xs = [], ys = [];
    const add = (x, y) => { xs.push(x); ys.push(y); };
    sticks.forEach(([x1, y1, x2, y2]) => { add(x1, y1); add(x2, y2); });
    [...tiles, ...shaded].forEach(([x, y]) => { add(x, y); add(x + 1, y + 1); });
    tables.forEach(([x, y, w]) => { add(x, y); add(x + w, y + 1); });
    seats.forEach(([x, y]) => { add(x - SEAT, y - SEAT); add(x + SEAT, y + SEAT); });
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

export function patternPrims({ figures, name = 'Shape' }) {
    const boxes = figures.map(extent), captions = figures.map((_, i) => `${name} ${i + 1}`), least = captions.map(s => s.length * CAPTION * 0.56);
    const columns = (u) => boxes.map((b, i) => Math.max((b.x1 - b.x0) * u, least[i]));
    const tallest = Math.max(...boxes.map(b => b.y1 - b.y0));
    let u = Math.min(24, TALL / tallest);
    while (u > 7 && columns(u).reduce((t, w) => t + w, GAP * (figures.length - 1)) > WIDTH) u -= 0.25;
    const items = [], wide = columns(u);
    let left = 0;
    figures.forEach(({ sticks = [], tiles = [], shaded = [], tables = [], seats = [] }, i) => {
        const b = boxes[i], X = (x) => left + wide[i] / 2 + (x - (b.x0 + b.x1) / 2) * u, Y = (y) => -(y - b.y0) * u;
        const block = ([x, y, w = 1], fill) => poly([[X(x), Y(y)], [X(x + w), Y(y)], [X(x + w), Y(y + 1)], [X(x), Y(y + 1)]], { fill, sw: 1.3 });
        items.push(...tiles.map(t => block(t, 'none')), ...[...shaded, ...tables].map(t => block(t, 'gshade')));
        // a matchstick stops just short of the next one, with its head at the far end
        sticks.forEach(([x1, y1, x2, y2]) => {
            const at = (f) => [X(x1 + (x2 - x1) * f), Y(y1 + (y2 - y1) * f)];
            items.push(line(at(0.1), at(0.86), { sw: 2 }), circle(...at(0.86), 1.9, { fill: 'g', sw: 0 }));
        });
        items.push(...seats.map(([x, y]) => circle(X(x), Y(y), SEAT * u, { fill: 'gtint', sw: 1.2 })));
        items.push(text(left + wide[i] / 2, CAPTION + 7, captions[i], { size: CAPTION }));
        left += wide[i] + GAP;
    });
    return fitPrims(items, 6);
}
