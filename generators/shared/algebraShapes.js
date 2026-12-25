// generators/shared/algebraShapes.js — drawings whose lengths, areas and angles are expressions.
// Each is drawn to scale for the values of the letters in `at`, and is null when it would not make a clear shape.

import { say, terms, worth } from './expressions.js';
import { closesUp, holed, polygonShape, straight } from './compoundShapes.js';

/** Letters in the labels are given, not asked for, so they are not drawn as the unknown. */
export const given = (d) => ({ ...d, given: true });
export const inScale = (sides, most = 3.2) => Math.min(...sides) > 0 && Math.max(...sides) / Math.min(...sides) <= most;
/** A rectangle with a rectangular hole, the hole's measurements beside it in the shaded part. Leave out H and h for two squares. */
export const frame = (d, [W, H, w, h]) => {
    const shape = holed(d, '', { w, h: h ?? '' });
    return given({ ...shape, sides: [{ i: 0, s: W }, { i: 1, s: H }].filter(s => s.s), lines: w ? shape.lines.map(l => ({ ...l, a: l.b, b: l.a })).filter(l => l.s) : [] });
};
/** A rectangle whose sides are expressions, drawn for the values in `at`; never so close to a square that it looks like one. */
export const rectangle = (W, H, at, name = say) => {
    const [w, h] = [worth(W, at), worth(H, at)];
    return inScale([w, h], 2.8) && Math.max(w, h) >= 1.15 * Math.min(w, h) ? given(straight('R', { W: w, H: h }, '', [0, 1], { 0: name(W), 1: name(H) })) : null;
};
/** A polygon whose sides are expressions; null if they do not make a clear shape. */
export const polygon = (sides, at, { name = say, hide, equal } = {}) => {
    const len = sides.map(s => worth(s, at));
    if (!inScale(len, len.length === 3 ? 2 : 2.6)) return null;
    if (len.length === 3) {
        const [a, b, c] = [...len].sort((p, q) => p - q);
        if (a + b < 1.25 * c) return null;
    } else if (!closesUp(len)) return null;
    const d = polygonShape(len, '', { names: Object.fromEntries(sides.map((s, i) => [i, i === hide ? '?' : name(s)])) });
    return given({ ...d, ...(equal ? { equal } : { equal: [] }) });
};
export const bar = (parts, total) => ({ type: 'divided-bar', essential: true, given: true, parts, total });
export const machine = (input, steps, output = '?') => ({ type: 'machine', essential: true, input, steps, output });
export const pyramid = (rows) => ({ type: 'number-pyramid', essential: true, rows });
export const oneRow = (height, cols, cells) => ({ type: 'area-model', essential: true, cols, rows: [height], cells: [cells] });
export const box = (l, w, h, at) => {
    const dims = { l: worth(l, at), w: worth(w, at), h: worth(h, at) };
    return inScale(Object.values(dims), 3.2) ? { type: 'solid', kind: 'prism', essential: true, hint: false, dims, names: { l: say(l), w: say(w), h: say(h) } } : null;
};
/** A triangle with base b and height h, its height drawn dashed. */
export const triangle = (b, h, [sb, sh], lean = 0.4) => given({
    type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b * lean, h]], sides: [{ i: 0, s: sb }], lines: [{ a: [b * lean, h], b: [b * lean, 0], s: sh, dash: true, square: [b, 0] }],
});
/** The columns of an area model, one for each term of an expression. */
export const parted = (E, at) => terms(E).map(({ c, v }) => ({ s: say({ [v]: c }), w: worth({ [v]: c }, at) }));
