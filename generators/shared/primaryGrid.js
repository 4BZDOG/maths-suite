// =============================================================
// generators/shared/primaryGrid.js
// Shapes made of grid squares, for the primary area and perimeter questions (drawn by the
// grid-shape diagram): a random connected shape with no holes, rectangles of squares, and the
// perimeter of a shape counted in square sides.
// =============================================================

import { rc } from '../genUtils.js';

const key = (x, y) => `${x},${y}`;

/** Whether a set of cells, on a grid with a one-square border, has an empty square shut inside it. */
function hasHole(cells, cols, rows) {
    const filled = new Set(cells.map(([x, y]) => key(x, y))), seen = new Set([key(0, 0)]), todo = [[0, 0]];
    while (todo.length) {
        const [x, y] = todo.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, k = key(nx, ny);
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen.has(k) || filled.has(k)) continue;
            seen.add(k); todo.push([nx, ny]);
        }
    }
    return seen.size + filled.size < cols * rows;
}

/**
 * A connected shape of k squares, no wider than maxW or taller than maxH, grown one neighbour at a
 * time and placed with a border of one square. Shapes with a hole are grown again.
 */
export function blob(rng, k, maxW = 6, maxH = 4) {
    for (let attempt = 0; attempt < 20; attempt++) {
        const cells = [[0, 0]], has = (x, y) => cells.some(([a, b]) => a === x && b === y);
        let guard = 0;
        while (cells.length < k && guard++ < 400) {
            const [x, y] = rc(rng, cells), [dx, dy] = rc(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]), nx = x + dx, ny = y + dy;
            const xs = cells.map(c => c[0]).concat(nx), ys = cells.map(c => c[1]).concat(ny);
            if (has(nx, ny) || Math.max(...xs) - Math.min(...xs) >= maxW || Math.max(...ys) - Math.min(...ys) >= maxH) continue;
            cells.push([nx, ny]);
        }
        const x0 = Math.min(...cells.map(c => c[0])), y0 = Math.min(...cells.map(c => c[1]));
        const out = cells.map(([x, y]) => [x - x0 + 1, y - y0 + 1]);
        const shape = { cells: out, cols: Math.max(...out.map(c => c[0])) + 2, rows: Math.max(...out.map(c => c[1])) + 2 };
        if (!hasHole(shape.cells, shape.cols, shape.rows)) return shape;
    }
    return { cells: rectCells(2, 2), cols: 4, rows: 4 };
}

/** The squares of a c × r rectangle with its top-left square at (x0, y0). */
export function rectCells(c, r, x0 = 1, y0 = 1) {
    const out = [];
    for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) out.push([x + x0, y + y0]);
    return out;
}

/** The perimeter of a shape of squares, in square sides: every side that does not touch another square. */
export function gridPerimeter(cells) {
    const set = new Set(cells.map(([x, y]) => key(x, y)));
    let p = 0;
    for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!set.has(key(x + dx, y + dy))) p++;
    return p;
}
