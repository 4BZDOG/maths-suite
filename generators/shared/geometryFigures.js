// generators/shared/geometryFigures.js
// Data for the 'figure' diagrams of Properties of Geometrical Figures. Nothing here draws a random
// number, so adding a picture never changes a question's numbers.

const RAD = Math.PI / 180;

// Corners of a triangle with angles A (bottom left) and B (bottom right), the third at the top,
// fitted into a w by h box.
function corners(A, B, w = 150, h = 96) {
    // Very flat or very thin triangles have no room for their labels, so those angles are eased.
    let ang = [A, B, 180 - A - B];
    for (let n = 0; n < 3; n++) {
        ang = ang.map(v => Math.min(105, Math.max(30, v)));
        const over = ang.reduce((t, v) => t + v, 0) - 180;
        const free = ang.map(v => (over > 0 ? v > 30 : v < 105));
        ang = ang.map((v, i) => (free[i] ? v - over / free.filter(Boolean).length : v));
    }
    const side = Math.sin(ang[1] * RAD) / Math.sin(ang[2] * RAD);          // corner 0 to corner 2, base 1
    const P = [[0, 0], [1, 0], [side * Math.cos(ang[0] * RAD), -side * Math.sin(ang[0] * RAD)]];
    const xs = P.map(p => p[0]), top = -P[2][1];
    const s = Math.min(w / (Math.max(...xs) - Math.min(...xs)), h / top);
    return P.map(([x, y]) => [x * s, y * s]);
}
const SIDES = [[0, 1], [1, 2], [2, 0]];
const angleAt = (i, s) => ({ at: i, from: (i + 1) % 3, to: (i + 2) % 3, s });

/** A triangle with its three side lengths written, drawn in the true shape. */
export function sidesTriangle(x, y, z) {
    // The longest side is the base.
    const [c, a, b] = [x, y, z].sort((p, q) => q - p);
    const cos = (opp, p, q) => Math.acos((p * p + q * q - opp * opp) / (2 * p * q)) / RAD;
    const len = [c, a, b];                                                  // 01, 12, 20
    return { type: 'figure', pts: corners(cos(a, b, c), cos(b, a, c)), edges: SIDES, nts: true,
        sides: SIDES.map(([i, j], n) => ({ i, j, s: `${len[n]} cm` })) };
}

/** A triangle with `shape` angles; `labels` writes them (null leaves a corner blank). */
export function anglesTriangle(shape, labels) {
    const long = labels.some(s => String(s ?? '').length > 5);
    // The largest angle goes to the top, so the longest side is the base and the drawing is wide.
    const all = [shape[0], shape[1], 180 - shape[0] - shape[1]], top = all.indexOf(Math.max(...all));
    const order = [(top + 1) % 3, (top + 2) % 3, top];
    return { type: 'figure', pts: corners(all[order[0]], all[order[1]], long ? 230 : 160, long ? 130 : 100), edges: SIDES, nts: true,
        angles: order.flatMap((i, at) => (labels[i] == null ? [] : [angleAt(at, labels[i])])) };
}

/**
 * Triangle V0 V1 V2 with side V1 V2 produced to S. `a` and `b` are the drawn angles at V0 and V1;
 * labels: { v0, v1, v2, ext }, each a string or absent.
 */
export function exteriorTriangle(n, a, b, labels) {
    const long = Object.values(labels).some(s => String(s).length > 5);
    const [L, R, T] = corners(b, 180 - a - b, long ? 190 : 130, long ? 125 : 100);
    const S = [R[0] + (long ? 110 : 68), R[1]];
    const pts = [T, L, R, S];
    const at = { v0: [0, 1, 2], v1: [1, 2, 0], v2: [2, 0, 1], ext: [2, 3, 0] };
    return { type: 'figure', pts, nts: true,
        edges: [[0, 1], [1, 2], [2, 0], [2, 3]],
        names: [[0, n.V0, 0, -1], [1, n.V1, -0.8, 0.6], [2, n.V2, 0, 1], [3, n.S, 1, 0]],
        angles: Object.entries(labels).map(([key, s]) => {
            const [v, from, to] = at[key];
            // The exterior angle's arc is wider, so it doesn't read as one semicircle with the interior one.
            return { at: v, from, to, s, ...(key === 'ext' && labels.v2 && { r: 18 }) };
        }) };
}

// ── Proofs: only what the question gives is marked, never the step it asks for ──
const QUAD = [[0, 90], [125, 90], [160, 0], [35, 0]];                       // A B C D, AB ∥ DC
const named = (names) => names.slice(0, 4).map((s, i) => [i, s]);

/** Lines AC and BD crossing at O, with AO = CO and BO = DO. */
export function crossedLines([A, B, C, D]) {
    return { type: 'figure', pts: [[0, 0], [20, 85], [150, 77], [130, -8], [75, 38.5]],
        edges: [[0, 4], [4, 2], [1, 4], [4, 3], [0, 1], [2, 3]],
        names: [[0, A], [1, B], [2, C], [3, D], [4, 'O', 0, 1.3]],
        ticks: [[0, 4, 1], [4, 2, 1], [1, 4, 2], [4, 3, 2]] };
}

/** AB parallel and equal to CD, with the diagonal AC. */
export function parallelPair(names) {
    return { type: 'figure', pts: QUAD, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]], names: named(names),
        ticks: [[0, 1, 1], [2, 3, 1]], arrows: [[0, 1, 1], [3, 2, 1]] };
}

/** Kite ABCD with the diagonal AC: AB = AD and CB = CD. */
export function kiteProof(names) {
    return { type: 'figure', pts: [[65, 0], [0, 45], [65, 140], [130, 45]],
        edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]], names: named(names),
        ticks: [[0, 1, 1], [3, 0, 1], [1, 2, 2], [2, 3, 2]] };
}

/** Parallelogram ABCD with both diagonals meeting at O. */
export function parallelogramDiagonals(names) {
    return { type: 'figure', pts: [...QUAD, [80, 45]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]],
        names: [...named(names), [4, 'O', 0, 1.2]], arrows: [[0, 1, 1], [3, 2, 1], [0, 3, 2], [1, 2, 2]] };
}

/** Isosceles triangle PQR with PQ = PR and the median PM. */
export function medianProof(names) {
    return { type: 'figure', pts: [[75, 0], [0, 115], [150, 115], [75, 115]],
        edges: [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3]], names: [[0, names[0]], [1, names[1]], [2, names[2]], [3, names[3], 0, 1]],
        ticks: [[0, 1, 1], [2, 0, 1], [1, 3, 2], [3, 2, 2]] };
}

/** The two marked triangles of a congruence proof. RHS marks its right angle at C and F. */
export function proofTriangles(test, [A, B, C, D, E, F]) {
    return { type: 'congruent', test, names: test === 'RHS' ? [C + B + A, F + E + D] : [A + B + C, D + E + F] };
}
