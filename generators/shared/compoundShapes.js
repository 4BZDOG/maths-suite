// generators/shared/compoundShapes.js — compound (composite) shapes for perimeter and area questions.
// Each builder returns a 'compound' diagram (renderers/diagramCompound.js) in the shape's own units.
// `label` maps a length to its text, so a question can hide or rename one: labels are made from `u`
// (the unit) unless the caller passes its own `s` for a side.

const compound = (o) => ({ type: 'compound', essential: true, ...o });
const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const text = (v, u) => `${v} ${u}`;

/** Labels for the sides of `pts`: every side, or only those in `show`; `names` gives a side its own text. */
export function sideLabels(pts, u, show = pts.map((_, i) => i), names = {}) {
    return show.map(i => ({ i, s: names[i] ?? text(Number(len(pts[i], pts[(i + 1) % pts.length]).toFixed(2)), u) }));
}

/** The same drawing turned over left to right and / or top to bottom. */
export function mirrored(d, flipX, flipY) {
    if (!flipX && !flipY) return d;
    const m = ([x, y]) => [flipX ? -x : x, flipY ? -y : y], s = flipX === flipY ? 1 : -1;
    const all = (v) => (Array.isArray(v[0]) ? v.map(m) : m(v));
    return {
        ...d, pts: d.pts.map(m),
        ...(d.holes && { holes: d.holes.map(h => ({ ...h, ...(h.c ? { c: m(h.c) } : { pts: h.pts.map(m) }) })) }),
        ...(d.splits && { splits: d.splits.map(all) }),
        ...(d.dims && { dims: d.dims.map(v => ({ ...v, a: m(v.a), b: m(v.b), off: (v.off ?? 0) * s })) }),
        ...(d.lines && { lines: d.lines.map(v => ({ ...v, a: m(v.a), b: m(v.b), ...(v.square && { square: m(v.square) }) })) }),
    };
}

// Corners of the straight-sided shapes, anticlockwise from the bottom-left corner. W and H are the
// outside width and height; p by q is the piece cut out.
export const CORNERS = {
    // a plain rectangle; sides: 0 W, 1 H
    R: ({ W, H }) => [[0, 0], [W, 0], [W, H], [0, H]],
    // sides: 0 W, 1 H − q, 2 p, 3 q, 4 W − p, 5 H
    L: ({ W, H, p, q }) => [[0, 0], [W, 0], [W, H - q], [W - p, H - q], [W - p, H], [0, H]],
    // a stem p wide and q tall under a bar W wide; a is how far in the stem starts
    // sides: 0 a, 1 q, 2 p, 3 q, 4 W − a − p, 5 H − q, 6 W, 7 H − q
    T: ({ W, H, p, q, a }) => [[0, q], [a, q], [a, 0], [a + p, 0], [a + p, q], [W, q], [W, H], [0, H]],
    // a notch p wide and q deep in the top; a is how far in the notch starts
    // sides: 0 W, 1 H, 2 W − a − p, 3 q, 4 p, 5 q, 6 a, 7 H
    U: ({ W, H, p, q, a }) => [[0, 0], [W, 0], [W, H], [a + p, H], [a + p, H - q], [a, H - q], [a, H], [0, H]],
};
export const straight = (kind, d, u, show, names, extra = {}) => {
    const pts = CORNERS[kind](d);
    return compound({ pts, sides: sideLabels(pts, u, show, names), ...extra });
};

/**
 * The L-shape a clue describes in words (a W by H rectangle less a p by q corner), as an optional drawing.
 * `upright` turns it so that its sides, in the same order, run clockwise from the bottom-left corner.
 */
export function describedL(d, u, { show, names, upright = false } = {}) {
    const s = described(straight('L', d, u, show, names));
    return upright ? { ...s, pts: s.pts.map(([x, y]) => [y, x]) } : s;
}

// The same shape as an optional drawing, for a question whose words already give every measurement.
export const described = (d) => { const s = { ...d }; delete s.essential; return s; };

/** True when straight sides of these lengths close up into a polygon whose centre is well inside it. */
export const closesUp = (sides) => {
    const max = Math.max(...sides);
    return sides.reduce((t, s) => t + Math.asin(s / max), 0) > Math.PI * 1.05;
};

/**
 * A polygon with sides of the given lengths, in order, the first along the bottom: a triangle, or a polygon
 * with its corners on a circle (check closesUp() first). Equal sides are marked when they are all equal.
 */
export function polygonShape(sides, u, { show, names } = {}) {
    let pts;
    if (sides.length === 3) {
        const [a, b, c] = sides, x = (a * a + c * c - b * b) / (2 * a);
        pts = [[0, 0], [a, 0], [x, Math.sqrt(c * c - x * x)]];
    } else {
        let lo = Math.max(...sides) / 2, hi = sides.reduce((x, y) => x + y, 0);
        const turn = (R) => sides.map(s => 2 * Math.asin(Math.min(1, s / 2 / R)));
        for (let i = 0; i < 60; i++) {
            const R = (lo + hi) / 2;
            if (turn(R).reduce((x, y) => x + y, 0) > 2 * Math.PI) lo = R; else hi = R;
        }
        const steps = turn(hi);
        let a = -Math.PI / 2 - steps[0] / 2;
        pts = steps.map((step) => { const p = [hi * Math.cos(a), hi * Math.sin(a)]; a += step; return p; });
    }
    const same = sides.every(s => s === sides[0]);
    return compound({ pts, sides: sideLabels(pts, u, show, names), ...(same && { equal: sides.map((_, i) => i) }) });
}

/** A parallelogram with sides a (along the bottom) and b, leaning to the right. */
export function leaning(a, b, u, { show = [0, 1], names } = {}) {
    const [x, y] = [b * Math.cos(1.15), b * Math.sin(1.15)], pts = [[0, 0], [a, 0], [a + x, y], [x, y]];
    return compound({ pts, sides: sideLabels(pts, u, show, names) });
}

/** A rectangle W by H with a triangle of height t on top: sides 0 W, 1 H, 2 and 3 the slopes, 4 H. */
export function gable({ W, H, t }, u, { show, names, split = true, height, total } = {}) {
    const pts = [[0, 0], [W, 0], [W, H], [W / 2, H + t], [0, H]];
    return compound({
        pts, sides: sideLabels(pts, u, show, names), ...(split && { splits: [[[0, H], [W, H]]] }),
        ...((height || total) && { dims: [{ a: [0, height ? H : 0], b: [0, H + t], s: height || total, off: height ? 12 : 48 }] }),
    });
}

/** A rectangle L by D with a semicircle on the right-hand end (or cut into it), and on the left with `both`. */
export function capped({ L, D }, u, { cut = false, both = false, shift = false, split = true, names = {} } = {}) {
    const pts = [[0, 0], [L, 0], [L, D], [0, D]], arcs = [{ i: 1, turn: 180, ...(cut && { in: true }) }];
    if (both) arcs.push({ i: 3, turn: 180, ...(shift ? {} : cut && { in: true }) });
    const splits = split ? [[[L, 0], [L, D]], ...(both ? [[[0, 0], [0, D]]] : [])] : [];
    // With no split line, a round end leaves it unclear where the straight side stops: mark both its ends.
    const marked = !split && (!cut || shift);
    return compound({
        pts, arcs, splits, sides: sideLabels(pts, u, [...(marked ? [] : [0]), ...(both ? [] : [3])], names),
        dims: [
            ...(both ? [{ a: [L / 2, 0], b: [L / 2, D], s: names.D ?? text(D, u) }] : []),
            ...(marked ? [{ a: [L, 0], b: [0, 0], s: names[0] ?? text(L, u), off: 9 }] : []),
        ],
    });
}

/** A quarter circle ('quadrant') or a half circle of radius r. */
export function sectorShape(kind, r, u, name) {
    const s = name ?? text(kind === 'half' ? 2 * r : r, u);
    return kind === 'half'
        ? compound({ pts: [[-r, 0], [r, 0]], arcs: [{ i: 1, turn: 180 }], sides: [{ i: 0, s }] })
        : compound({ pts: [[0, 0], [r, 0], [0, r]], arcs: [{ i: 1, turn: 90 }], sides: [{ i: 0, s }] });
}

/** A square of side S with a quarter circle of radius r cut from every corner. */
export function quarterCuts({ S, r }, u) {
    const m = S - r;
    return compound({
        pts: [[r, 0], [m, 0], [S, r], [S, m], [m, S], [r, S], [0, m], [0, r]], arcs: [1, 3, 5, 7].map(i => ({ i, turn: 90, in: true })),
        dims: [{ a: [0, S], b: [S, S], s: text(S, u), off: 14 }], lines: [{ a: [S, 0], b: [m, 0], s: text(r, u), dash: true }],
    });
}

/** A rectangle W by H with a hole: a circle of radius r, or a rectangle w by h in the middle. */
export function holed({ W, H, r, w, h }, u, names = {}) {
    const pts = [[0, 0], [W, 0], [W, H], [0, H]], [x, y] = [(W - w) / 2, (H - h) / 2];
    return compound({
        pts, sides: sideLabels(pts, u, [0, 1], names),
        ...(r ? { holes: [{ c: [W / 2, H / 2], r }], lines: [{ a: [W / 2, H / 2], b: [W / 2 + r, H / 2], s: text(r, u), dot: true }] }
            : { holes: [{ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }],
                lines: [{ a: [x, y], b: [x + w, y], s: names.w ?? text(w, u), bare: true }, { a: [x, y + h], b: [x, y], s: names.h ?? text(h, u), bare: true }] }),
    });
}

/** The ring between circles of radius R and r. */
export function ring({ R, r }, u) {
    const a = 0.75 * Math.PI;
    return compound({
        pts: [[-R, 0], [R, 0]], arcs: [{ i: 0, turn: 180 }, { i: 1, turn: 180 }], holes: [{ c: [0, 0], r }],
        lines: [{ a: [0, 0], b: [r, 0], s: text(r, u), dot: true }, { a: [0, 0], b: [R * Math.cos(a), R * Math.sin(a)], s: text(R, u), at: 0.8 }],
    });
}
