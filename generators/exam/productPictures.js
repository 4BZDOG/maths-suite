// generators/exam/productPictures.js — expanding, factorising and algebraic fractions read from a drawing
// (Algebra, Stage 5). Extra variants of:
//   expand              — area models, rectangles, squares, triangles, boxes and the square of a hypotenuse
//   special-products    — a square cut into four, a square with a square hole, sums done with two squares
//   factorise           — the sides of a rectangle from its area, tiles, then perimeters, boxes and joined shapes
//   factorise-bracket   — parts with the same height, a wall and its gable, a trapezium cut in two
//   factorise-grouping  — four areas as one product
//   factorise-nonmonic  — the same ideas with a first term such as 2x² or 6x²
//   alg-fractions-core  — bars, perimeters and areas with sides such as x/3, and trips with a time to add
// Every shape is drawn to scale for some value of its letters.

import { ri, rc, gcd } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { number } from '../shared/answers.js';
import { gable, leaning, polygonShape, straight } from '../shared/compoundShapes.js';
import { by, expr, less, letter, many, pair, plus, say, terms, tex, times, worth, written } from '../shared/expressions.js';
import { bar, box, frame, given, inScale, oneRow, parted, rectangle, triangle } from '../shared/algebraShapes.js';

const attempt = firstOf(400);
const range = (n) => Array.from({ length: n }, (_, i) => i);
const NO_BRACKETS = '{{constraint:without brackets}}', SIMPLEST = '{{constraint:simplest form}}', FACTORED = '{{constraint:factorised form}}';

const same = (F, G) => tex(F) === tex(G);
/** Two brackets side by side: (x + 3)(x + 5), or a square when they are the same. */
const brackets = (F, G) => (same(F, G) ? `(${tex(F)})^2` : `(${tex(F)})(${tex(G)})`);
const listed = (list) => `${list.slice(0, -1).map(s => `$${s}$`).join(', ')} and $${list[list.length - 1]}$`;
/** The four products of an area model with F along the top and G down the side. */
const products = (F, G) => terms(G).map(g => terms(F).map(f => times({ [f.v]: f.c }, { [g.v]: g.c })));
/** An area model: F along the top, G down the side; `cells` writes the areas in, `sides` the lengths. */
const model = (F, G, at, { cells = false, sides = true } = {}) => {
    const cols = parted(F, at), rows = parted(G, at).map(({ s, w }) => ({ s, h: w }));
    if (!inScale(cols.map(c => c.w), 3.4) || !inScale(rows.map(r => r.h), 3.4)) return null;
    const bare = (list) => (sides ? list : list.map(({ w, h }) => ({ ...(w && { w }), ...(h && { h }) })));
    return { type: 'area-model', essential: true, cols: bare(cols), rows: bare(rows), ...(cells && { cells: products(F, G).map((r, j) => r.map((e, i) => (typeof cells === 'function' ? cells(say(e), i, j) : say(e)))) }) };
};
const parts = (F, G) => products(F, G).flat().map(tex);
const askSide = (d, i) => ({ ...d, sides: d.sides.map(s => (s.i === i ? { ...s, s: '?' } : s)) });
const square = (E) => given(polygonShape([1, 1, 1, 1], '', { show: [0], names: { 0: typeof E === 'string' ? E : say(E) } }));
/** Coefficients with no common factor. */
const primitive = (E) => terms(E).reduce((g, { c }) => gcd(g, Math.abs(c)), 0) === 1;
const linear = (rng, v, a, b) => ({ [v]: a, '': typeof b === 'number' ? b : ri(rng, ...b) });

// ── Expanding ────────────────────────────────────────────────────────────────
const fourParts = (F, G) => `The parts are ${listed(parts(F, G))}, which add to $${tex(times(F, G))}$.`;
const expand = {
    Easy: [
        function areaModel(rng) {
            const v = letter(rng), F = linear(rng, v, 1, [2, 9]), G = linear(rng, v, 1, [1, 9]), d = model(F, G, { [v]: ri(rng, 3, 7) });
            return d && {
                clue: rc(rng, [`Write the total area of this rectangle ${NO_BRACKETS}.`, `This rectangle shows $${brackets(F, G)}$. Add its four areas.`, `Find the area of each part of this rectangle. What do they add to, in ${SIMPLEST}?`]),
                ...expr(times(F, G)), worked: fourParts(F, G), diagram: d,
            };
        },
        function onePart(rng) {
            const v = letter(rng), F = linear(rng, v, 1, [2, 9]), G = linear(rng, v, 1, [2, 9]), gap = ri(rng, 0, 3), d = model(F, G, { [v]: ri(rng, 3, 7) }, { cells: (s, i, j) => (2 * j + i === gap ? '?' : s) });
            const f = terms(F)[gap % 2], g = terms(G)[gap >> 1], A = times({ [f.v]: f.c }, { [g.v]: g.c });
            return d && {
                clue: rc(rng, [`This area model shows $${brackets(F, G)}$. Which term is missing?`, 'Find the area of the part marked ?.']),
                ...expr(A), worked: `$${tex({ [f.v]: f.c })} \\times ${tex({ [g.v]: g.c })} = ${tex(A)}$`, diagram: d,
            };
        },
        function twoSides(rng) {
            const v = letter(rng), F = linear(rng, v, 1, [3, 9]), G = linear(rng, v, 1, [1, 7]), d = rectangle(F, G, { [v]: ri(rng, 2, 7) });
            return d && {
                clue: rc(rng, [`Write the area of this rectangle ${NO_BRACKETS}.`, `The area of this rectangle is $${brackets(F, G)}$. Expand the brackets.`]),
                ...expr(times(F, G)), worked: `$${brackets(F, G)} = ${parts(F, G).join(' + ')} = ${tex(times(F, G))}$`, diagram: d,
            };
        },
        function squareOf(rng) {
            const v = letter(rng), F = linear(rng, v, 1, [2, 10]);
            return {
                clue: rc(rng, [`Write the area of this square ${NO_BRACKETS}.`, 'All four sides of this shape are equal. Expand to find its area.']),
                ...expr(times(F, F)), worked: `$(${tex(F)})(${tex(F)}) = ${parts(F, F).join(' + ')} = ${tex(times(F, F))}$`, diagram: square(F),
            };
        },
    ],
    Medium: [
        function areaModel(rng) {
            const v = letter(rng), F = linear(rng, v, ri(rng, 2, 5), [1, 9]), G = linear(rng, v, ri(rng, 1, 3), [1, 9]), d = primitive(F) && primitive(G) && model(F, G, { [v]: ri(rng, 2, 6) });
            return d && {
                clue: rc(rng, [`Write the total area of this rectangle ${NO_BRACKETS}.`, `This area model shows $${brackets(F, G)}$. Expand and simplify.`]),
                ...expr(times(F, G)), worked: fourParts(F, G), diagram: d,
            };
        },
        function withMinus(rng) {
            const v = letter(rng), F = linear(rng, v, ri(rng, 1, 3), [-7, 9]), G = linear(rng, v, 1, [-6, 7]), d = F[''] && G[''] && Math.min(F[''], G['']) < 0 && primitive(F) && rectangle(F, G, { [v]: ri(rng, 6, 12) });
            const A = times(F, G);
            return d && A[v] && {
                clue: rc(rng, [`Write the area of this rectangle ${NO_BRACKETS}.`, 'Find an expression for the area of this rectangle. Expand and simplify.']),
                ...expr(A), worked: `$${brackets(F, G)} = ${tex({ [`${v}^2`]: A[`${v}^2`] })} ${products(F, G).flat().slice(1).map(e => { const [{ c, v: p }] = terms(e); return `${c < 0 ? '-' : '+'} ${tex({ [p]: Math.abs(c) })}`; }).join(' ')} = ${tex(A)}$`, diagram: d,
            };
        },
        function halfOf(rng) {
            const v = letter(rng), half = linear(rng, v, 1, [1, 8]), b = by(half, 2), h = linear(rng, v, 1, [1, 8]), t = ri(rng, 2, 7), at = { [v]: t };
            if (!inScale([worth(b, at), worth(h, at)], 1.9)) return null;
            return {
                clue: rc(rng, [`Write the area of this triangle ${NO_BRACKETS}.`, 'Use half the base times the height. Expand to find the area of this triangle.']),
                ...expr(times(half, h)), worked: `$\\frac{1}{2}(${tex(b)})(${tex(h)}) = ${brackets(half, h)} = ${tex(times(half, h))}$`, diagram: triangle(worth(b, at), worth(h, at), [say(b), say(h)]),
            };
        },
        function slanted(rng) {
            const v = letter(rng), b = linear(rng, v, ri(rng, 1, 3), [1, 9]), h = linear(rng, v, 1, [-3, 5]), t = ri(rng, 4, 8), B = worth(b, { [v]: t }), H = worth(h, { [v]: t });
            if (!h[''] || !primitive(b) || same(b, h) || !inScale([B, H], 2.2) || B < H) return null;
            const side = H / Math.sin(1.15), x = side * Math.cos(1.15), d = leaning(B, side, '', { show: [0], names: { 0: say(b) } });
            return {
                clue: rc(rng, [`Write the area of this parallelogram ${NO_BRACKETS}.`, 'The area of a parallelogram is base times height. Expand to find the area of this one.']),
                ...expr(times(b, h)), worked: `$(${tex(b)})(${tex(h)}) = ${tex(times(b, h))}$`, diagram: given({ ...d, lines: [{ a: [x, H], b: [x, 0], s: say(h), dash: true, square: [B, 0] }] }),
            };
        },
    ],
    Hard: [
        function shaded(rng) {
            const v = letter(rng), W = linear(rng, v, ri(rng, 1, 2), [4, 9]), H = linear(rng, v, 1, [2, 6]), w = linear(rng, v, 1, [-2, 2]), h = { '': ri(rng, 2, 5) }, at = { [v]: ri(rng, 3, 7) };
            const [B, D, b, k] = [W, H, w, h].map(e => worth(e, at)), whole = times(W, H), hole = times(w, h), A = less(whole, hole);
            if (!w[''] || !inScale([B, D], 2.2) || B <= D || b > 0.62 * B || b < 0.25 * B || k > 0.55 * D || k < 0.2 * D || !A[v] || !A['']) return null;
            return {
                clue: rc(rng, [`Write the shaded area as an expression ${NO_BRACKETS}.`, `A small rectangle is cut from a large one. Find an expression for the area left. Expand and simplify.`]),
                ...expr(A), worked: `$(${tex(W)})(${tex(H)}) - ${h['']}(${tex(w)}) = ${tex(whole)} - (${tex(hole)}) = ${tex(A)}$`, diagram: frame({ W: B, H: D, w: b, h: k }, [W, H, w, h].map(say)),
            };
        },
        function joined(rng) {
            const v = letter(rng), W = linear(rng, v, 2, [1, 7]), a = linear(rng, v, 1, [1, 5]), w = linear(rng, v, 1, [-2, 5]), b = { '': ri(rng, 2, 7) }, at = { [v]: ri(rng, 3, 6) }, A = plus(times(W, a), times(w, b));
            const [B, x, n, y] = [W, a, w, b].map(e => worth(e, at));
            if (!w[''] || n < 0.3 * B || n > 0.7 * B || !inScale([B, x + y], 1.9) || !inScale([x, y], 3)) return null;
            return {
                clue: rc(rng, [`Every corner of this shape is a right angle. Write its area ${NO_BRACKETS}.`, 'Split this shape into two rectangles. Write its total area, then expand and simplify.']),
                ...expr(A), worked: `$(${tex(W)})(${tex(a)}) + ${b['']}(${tex(w)}) = ${tex(times(W, a))} + ${tex(times(w, b))} = ${tex(A)}$`,
                diagram: given(straight('L', { W: B, H: x + y, p: B - n, q: y }, '', [0, 1, 3, 4], { 0: say(W), 1: say(a), 3: String(y), 4: say(w) })),
            };
        },
        function hypotenuse(rng) {
            const v = letter(rng), A = linear(rng, v, ri(rng, 1, 2), [-4, 8]), B = rng() < 0.4 ? { [v]: ri(rng, 1, 3) } : linear(rng, v, 1, [-3, 8]), at = { [v]: ri(rng, 4, 8) }, [a, b] = [worth(A, at), worth(B, at)], sq = [times(A, A), times(B, B)], C = plus(...sq);
            if (!many(A) || B[''] === 0 || !inScale([a, b], 2) || Math.abs(a - b) < 0.15 * a) return null;
            const d = given({ type: 'compound', essential: true, pts: [[0, 0], [a, 0], [0, b]], sides: [{ i: 0, s: say(A) }, { i: 1, s: 'c' === v ? 'h' : 'c' }, { i: 2, s: say(B) }] });
            return {
                clue: rc(rng, [`Write an expression for $c^2$ ${NO_BRACKETS}.`, `Use Pythagoras' theorem to write $c^2$ in terms of $${v}$. Expand and simplify.`]),
                ...expr(C), worked: `$c^2 = ${many(A) ? `(${tex(A)})^2` : tex(sq[0])} + ${many(B) || B[v] > 1 ? `(${tex(B)})^2` : `${v}^2`} = ${tex(sq[0])} + ${tex(sq[1])} = ${tex(C)}$`, diagram: d,
            };
        },
        function volume(rng) {
            const v = letter(rng), k = ri(rng, 2, 6), F = linear(rng, v, ri(rng, 1, 2), [1, 7]), G = linear(rng, v, 1, [-3, 6]), at = { [v]: ri(rng, 3, 7) }, d = G[''] && primitive(F) && worth(F, at) > worth(G, at) && box(F, G, { '': k }, at), A = times(F, G);
            return d && A[v] && {
                clue: rc(rng, [`Write the volume of this rectangular prism ${NO_BRACKETS}.`, 'Multiply the three sides of this box. Expand and simplify to find its volume.']),
                ...expr(by(A, k)), worked: `$${k}(${tex(F)})(${tex(G)}) = ${k}(${tex(A)}) = ${tex(by(A, k))}$`, diagram: d,
            };
        },
    ],
};

// ── Special products (Path) ──────────────────────────────────────────────────
const TRIPLES = [[8, 15, 17], [20, 21, 29], [12, 35, 37], [5, 12, 13], [28, 45, 53], [33, 56, 65], [36, 77, 85], [39, 80, 89], [48, 55, 73], [65, 72, 97], [16, 30, 34], [10, 24, 26], [24, 45, 51], [40, 42, 58]];
const special = {
    Easy: [
        function squareInFour(rng) {
            const two = rng() < 0.6, [p, q] = pair(rng), F = two ? { [p]: 1, [q]: 1 } : linear(rng, p, 1, [2, 10]), d = model(F, F, { [p]: ri(rng, 6, 9), [q]: ri(rng, 3, 5) });
            return d && {
                clue: rc(rng, [`Write the total area of this square ${NO_BRACKETS}.`, `This square shows $(${tex(F)})^2$. Add its four parts.`, `The sides of this square are $${tex(F)}$ long. Expand $(${tex(F)})^2$.`]),
                ...expr(times(F, F)), worked: fourParts(F, F), diagram: d,
            };
        },
        function squareHole(rng) {
            const two = rng() < 0.55, [p, q] = pair(rng), F = { [p]: 1 }, G = two ? { [q]: 1 } : { '': ri(rng, 2, 12) }, W = ri(rng, 8, 14), w = Math.round(W * (0.3 + 0.2 * rng())), out = `(${tex(plus(F, G))})(${tex(less(F, G))})`;
            const a = tex(F), b = tex(G), d = frame({ W, H: W, w, h: w }, [say(F), , say(G)]);
            return {
                clue: rc(rng, ['A square is cut from a larger square. Write the shaded area as a product of two factors.', `Write the shaded area in ${FACTORED}.`, 'Both the shape and its hole are squares. Factorise the shaded area.']),
                ...written(out), worked: `The shaded area is $${a}^2 - ${two ? `${b}^2` : G[''] ** 2} = ${out}$.`, diagram: d,
            };
        },
        function sideOf(rng) {
            const [p, q] = pair(rng), F = rng() < 0.4 ? { [p]: 1, [q]: 1 } : linear(rng, p, 1, [2, 10]), d = model(F, F, { [p]: ri(rng, 6, 9), [q]: ri(rng, 3, 5) }, { cells: true, sides: false });
            return d && {
                clue: rc(rng, ['The area of each part of this square is shown. How long is each side of the square?', 'Use the four areas to find the side length of this square.']),
                ...expr(F), worked: `$${tex(times(F, F))} = (${tex(F)})^2$, so each side is $${tex(F)}$.`, diagram: d,
            };
        },
    ],
    Medium: [
        function squareInFour(rng) {
            const [p, q] = pair(rng), F = { [p]: ri(rng, 2, 5), ...(rng() < 0.5 ? { [q]: ri(rng, 2, 5) } : { '': ri(rng, 1, 9) }) }, d = primitive(F) && model(F, F, { [p]: ri(rng, 2, 5), [q]: ri(rng, 2, 5) });
            return d && {
                clue: rc(rng, [`Write the total area of this square ${NO_BRACKETS}.`, `This square shows $(${tex(F)})^2$. Expand and simplify.`]),
                ...expr(times(F, F)), worked: fourParts(F, F), diagram: d,
            };
        },
        function squareHole(rng) {
            const [p, q] = pair(rng), F = { [p]: ri(rng, 2, 9) }, G = rng() < 0.6 ? { [q]: ri(rng, 1, 9) } : { '': ri(rng, 1, 12) }, W = ri(rng, 9, 14), w = Math.round(W * (0.3 + 0.2 * rng())), out = `(${tex(plus(F, G))})(${tex(less(F, G))})`;
            if (gcd(F[p], Object.values(G)[0]) > 1) return null;
            return {
                clue: rc(rng, ['A square is cut from a larger square. Write the shaded area as a product of two factors.', `Both the shape and its hole are squares. Write the shaded area in ${FACTORED}.`]),
                ...written(out), worked: `The shaded area is $${tex(times(F, F))} - ${tex(times(G, G))} = ${out}$.`, diagram: frame({ W, H: W, w, h: w }, [say(F), , say(G)]),
            };
        },
        function sumAndDifference(rng) {
            const v = letter(rng), a = ri(rng, 1, 5), b = ri(rng, 2, 9), F = { [v]: a, '': b }, G = { [v]: a, '': -b }, d = gcd(a, b) === 1 && rectangle(F, G, { [v]: ri(rng, 4, 16) });
            return d && {
                clue: rc(rng, [`Write the area of this rectangle ${NO_BRACKETS}.`, 'Use a special product to find the area of this rectangle.']),
                ...expr(times(F, G)), worked: `$${brackets(F, G)} = ${a > 1 ? `(${a}${v})^2` : `${v}^2`} - ${b}^2 = ${tex(times(F, G))}$`, diagram: d,
            };
        },
        function squareLess(rng) {
            const v = letter(rng), F = { [v]: ri(rng, 1, 7), '': -ri(rng, 2, 9) };
            return primitive(F) && {
                clue: rc(rng, [`Every side of this square is $${tex(F)}$. Write its area ${NO_BRACKETS}.`, 'Expand to find the area of this square.']),
                ...expr(times(F, F)), worked: `$(${tex(F)})^2 = ${tex({ [`${v}^2`]: F[v] ** 2 })} - 2 \\times ${tex({ [v]: F[v] })} \\times ${-F['']} + ${-F['']}^2 = ${tex(times(F, F))}$`, diagram: square(F),
            };
        },
    ],
    Hard: [
        function numbers(rng) {
            const sum = rc(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100, 100, 100]), w = ri(rng, Math.ceil(sum * 0.21), Math.floor(sum * 0.35)), W = sum - w, A = sum * (W - w);
            if (W % 10 === 0) return null;
            return {
                clue: rc(rng, ['A square is cut from a larger square. Use a {{concept:difference of two squares}} to find the shaded area.', 'Find the shaded area without squaring either number. Both the shape and its hole are squares.']),
                ...number(A, ' cm²'), worked: `$${W}^2 - ${w}^2 = (${W} + ${w})(${W} - ${w}) = ${sum} \\times ${W - w} = ${A}$ cm²`, diagram: frame({ W, H: W, w, h: w }, [`${W} cm`, , `${w} cm`]),
            };
        },
        function shorterSide(rng) {
            const [a, b, c] = rc(rng, TRIPLES), swap = rng() < 0.4 && c - a <= 50, known = swap ? a : b, find = swap ? b : a, k = c - known;
            if (!inScale([a, b], 3)) return null;
            return {
                clue: rc(rng, ["Use Pythagoras' theorem and a {{concept:difference of two squares}} to find the side marked ?.", 'Find the length marked ? by factorising a difference of two squares.']),
                ...number(find, ' cm'), worked: `$${c}^2 - ${known}^2 = (${c} + ${known})(${c} - ${known}) = ${c + known} \\times ${k} = ${find * find}$, so the side is $\\sqrt{${find * find}} = ${find}$ cm.`,
                diagram: given({ type: 'compound', essential: true, pts: [[0, 0], [b, 0], [0, a]], sides: [{ i: 0, s: swap ? '?' : `${b} cm` }, { i: 1, s: `${c} cm` }, { i: 2, s: swap ? `${a} cm` : '?' }] }),
            };
        },
        function roundTheSquare(rng) {
            const v = letter(rng), F = { [v]: ri(rng, 2, 6), '': ri(rng, 1, 9) * (rng() < 0.4 ? -1 : 1) }, A = times(F, F), P = by(F, 4);
            return primitive(F) && {
                clue: rc(rng, [`The area of this square is $${tex(A)}$. Write an expression for its perimeter.`, `This square has an area of $${tex(A)}$. How far is it around the square?`]),
                ...expr(P), worked: `$${tex(A)} = (${tex(F)})^2$, so each side is $${tex(F)}$ and the perimeter is $4(${tex(F)}) = ${tex(P)}$.`, diagram: square('?'),
            };
        },
        function twoBrackets(rng) {
            const v = letter(rng), a = ri(rng, 3, 9), b = ri(rng, -4, 4), F = { [v]: 1, '': a }, G = { [v]: 1, '': b }, t = ri(rng, 3, 9), [W, w] = [t + a, t + b], A = less(times(F, F), times(G, G));
            if (!b || a - b < 2 || w < 0.25 * W || w > 0.55 * W || A[v] < 2 || !A['']) return null;
            return {
                clue: rc(rng, [`Both the shape and its hole are squares. Find the shaded area, in ${SIMPLEST}.`, `One square is cut from another. Write the area that is left ${NO_BRACKETS}, in ${SIMPLEST}.`]),
                ...expr(A), worked: `$(${tex(F)})^2 - (${tex(G)})^2 = ${a - b}(${tex(plus(F, G))}) = ${tex(A)}$`, diagram: frame({ W, H: W, w, h: w }, [say(F), , say(G)]),
            };
        },
    ],
};

// ── Factorising quadratics (Path) ────────────────────────────────────────────
// `pick` draws the two brackets for a level; the kinds are the same for monic and non-monic quadratics.
const sidesFrom = (pick) => ({
    fromParts(rng) {
        const v = letter(rng), [F, G] = pick(rng, v), d = model(F, G, { [v]: ri(rng, 2, 6) }, { cells: true, sides: false });
        return d && {
            clue: rc(rng, ['The area of each part is shown. Write the total area as a product of two brackets.', `Find the length and the width of this rectangle. Write its area in ${FACTORED}.`, 'Four areas make up this rectangle. Factorise their total.']),
            ...written(brackets(F, G)), worked: `The total is $${tex(times(F, G))}$, and the sides are $${tex(F)}$ and $${tex(G)}$: $${brackets(F, G)}$.`, diagram: d,
        };
    },
    otherSide(rng) {
        const v = letter(rng), [F, G] = pick(rng, v), A = times(F, G), d = !same(F, G) && rectangle(F, G, { [v]: ri(rng, 3, 12) });
        return d && {
            clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Factorise to find the side marked ?.`, `This rectangle has an area of $${tex(A)}$. What is its other side?`, `Factorise $${tex(A)}$ to find the missing side of this rectangle.`]),
            ...expr(G), worked: `$${tex(A)} = ${brackets(F, G)}$, so the other side is $${tex(G)}$.`, diagram: askSide(d, 1),
        };
    },
    cornersOnly(rng) {
        const v = letter(rng), [F, G] = pick(rng, v), A = times(F, G), t = ri(rng, 2, 6), d = !same(F, G) && model(F, G, { [v]: t }, { cells: (s, i, j) => (i === j ? s : null), sides: false });
        return d && {
            clue: rc(rng, [`The total area of this rectangle is $${tex(A)}$. Write it as a product of two brackets.`, `Two of the four areas are shown, and the total is $${tex(A)}$. Factorise the total.`]),
            ...written(brackets(F, G)), worked: `The empty parts add to $${tex({ [v]: A[v] })}$: they are $${parts(F, G)[1]}$ and $${parts(F, G)[2]}$, so the area is $${brackets(F, G)}$.`, diagram: d,
        };
    },
    base(rng) {
        const v = letter(rng), [F, G] = pick(rng, v), A = times(F, G), at = { [v]: ri(rng, 3, 9) }, h = by(G, 2);
        if (!inScale([worth(F, at), worth(h, at)], 1.9)) return null;
        return {
            clue: rc(rng, [`The area of this triangle is $${tex(A)}$. Find its base, marked ?.`, `This triangle has an area of $${tex(A)}$. Factorise to find the length marked ?.`]),
            ...expr(F), worked: `Half of the height is $${tex(G)}$, and $${tex(A)} = (${tex(G)})(${tex(F)})$, so the base is $${tex(F)}$.`, diagram: triangle(worth(F, at), worth(h, at), ['?', say(h)]),
        };
    },
    around(rng) {
        const v = letter(rng), [F, G] = pick(rng, v), A = times(F, G), P = by(plus(F, G), 2), d = !same(F, G) && rectangle(F, G, { [v]: ri(rng, 3, 12) });
        return d && P[''] && {
            clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Write an expression for its perimeter.`, `This rectangle has an area of $${tex(A)}$. Find its other side, then its perimeter.`]),
            ...expr(P), worked: `$${tex(A)} = ${brackets(F, G)}$, so the other side is $${tex(G)}$ and the perimeter is $2(${tex(F)} + ${tex(G)}) = ${tex(P)}$.`.replace('+ -', '- '), diagram: askSide(d, 1),
        };
    },
    boxWidth(rng) {
        const v = letter(rng), [F, G] = pick(rng, v), k = ri(rng, 2, 5), A = times(F, G), V = by(A, k), d = !same(F, G) && box(F, G, { '': k }, { [v]: ri(rng, 3, 9) });
        return d && {
            clue: rc(rng, [`The volume of this box is $${tex(V)}$. Find the length marked ?.`, `This rectangular prism has a volume of $${tex(V)}$. Factorise {{constraint:fully}} to find its missing side.`]),
            ...expr(G), worked: `$${tex(V)} = ${k}(${tex(A)}) = ${k}${brackets(F, G)}$, so the missing side is $${tex(G)}$.`, diagram: { ...d, names: { ...d.names, w: '?' } },
        };
    },
    squareRound(rng) {
        const v = letter(rng), [F] = pick(rng, v), A = times(F, F), P = by(F, 4);
        return {
            clue: rc(rng, [`This square has an area of $${tex(A)}$. Write an expression for its perimeter.`, `The area of this square is $${tex(A)}$. Factorise it, then find the distance around the square.`]),
            ...expr(P), worked: `$${tex(A)} = (${tex(F)})^2$, so each side is $${tex(F)}$ and the perimeter is $4(${tex(F)}) = ${tex(P)}$.`, diagram: square('?'),
        };
    },
    joined(rng) {
        // a tall part x by (ax + p) and a small rectangle: the total area factorises
        const v = letter(rng), [F, G] = pick(rng, v), A = times(F, G), t = ri(rng, 4, 9), W = { [v]: A[`${v}^2`], '': A[v] }, c = A[''], splits = range(c).filter(n => n > 1 && n < c && c % n === 0);
        if (Math.min(F[''], G['']) < 0 || !splits.length) return null;
        const w = rc(rng, splits), h = c / w;
        const B = worth(W, { [v]: t });
        if (w < 0.18 * B || w > 0.75 * B || !inScale([B, t + h], 2.8) || !inScale([t, h], 2.8)) return null;
        return {
            clue: rc(rng, [`Write the total area of this shape, then factorise it.`, `Every corner of this shape is a right angle. Give its area in ${FACTORED}.`]),
            ...written(brackets(F, G)), worked: `$${v}(${tex(W)}) + ${w} \\times ${h} = ${tex(A)} = ${brackets(F, G)}$`,
            diagram: given(straight('L', { W: B, H: t + h, p: B - w, q: h }, '', [0, 1, 3, 4], { 0: say(W), 1: v, 3: String(h), 4: String(w) })),
        };
    },
});
const ordered = (F, G) => (F[''] >= G[''] ? [F, G] : [G, F]);
const monic = {
    Easy: (rng, v) => ordered(linear(rng, v, 1, [1, 9]), linear(rng, v, 1, [1, 9])),
    Medium: (rng, v) => ordered(linear(rng, v, 1, rc(rng, [2, 3, 4, 5, 6, 7, 8, 9])), linear(rng, v, 1, -ri(rng, 1, 9))),
    Hard: (rng, v) => ordered(linear(rng, v, 1, rc(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12])), linear(rng, v, 1, ri(rng, 1, 9) * (rng() < 0.35 ? -1 : 1))),
};
const factorise = {
    Easy: [
        sidesFrom(monic.Easy).fromParts,
        sidesFrom(monic.Easy).otherSide,
        function tiles(rng) {
            const v = letter(rng), a = ri(rng, 1, 4), b = ri(rng, 1, Math.min(a, 3)), t = 3, F = { [v]: 1, '': a }, G = { [v]: 1, '': b }, A = times(F, G);
            return {
                clue: rc(rng, [`These tiles have areas of $${v}^2$, $${v}$ and $1$. Write the total area as a product of two brackets.`, `A rectangle is made from tiles with areas of $${v}^2$, $${v}$ and $1$. Write its area in ${FACTORED}.`]),
                ...written(brackets(F, G)), worked: `The tiles make $${tex(A)}$. The rectangle is $${tex(F)}$ long and $${tex(G)}$ wide, so its area is $${brackets(F, G)}$.`,
                diagram: { type: 'area-model', essential: true, cols: [{ w: t }, ...range(a).map(() => ({ w: 1 }))], rows: [{ h: t }, ...range(b).map(() => ({ h: 1 }))], cells: range(b + 1).map(j => range(a + 1).map(i => (i && j ? '1' : i || j ? v : `${v}²`))) },
            };
        },
    ],
    Medium: [sidesFrom(monic.Medium).otherSide, sidesFrom(monic.Easy).cornersOnly, sidesFrom((rng, v) => rc(rng, [monic.Easy, monic.Medium])(rng, v)).base],
    Hard: [sidesFrom(monic.Hard).around, sidesFrom(monic.Hard).boxWidth, sidesFrom(monic.Hard).squareRound, sidesFrom(monic.Easy).joined],
};

const lead = (rng, v, as, bs, minus) => {
    const F = linear(rng, v, rc(rng, as), ri(rng, 1, 9)), G = linear(rng, v, rc(rng, bs), ri(rng, 1, 9) * (rng() < minus ? -1 : 1));
    return primitive(F) && primitive(G) && !same(F, G) ? [F, G] : lead(rng, v, as, bs, minus);
};
const leading = {
    Easy: (rng, v) => lead(rng, v, [2, 3], [1], 0),
    Medium: (rng, v) => lead(rng, v, [2, 3, 5], [1], 0.6),
    Hard: (rng, v) => lead(rng, v, [2, 3, 4, 5], [1, 2, 3], 0.35),
};
const nonMonic = {
    Easy: [sidesFrom(leading.Easy).fromParts, sidesFrom(leading.Easy).otherSide, sidesFrom(leading.Easy).cornersOnly],
    Medium: [
        sidesFrom((rng, v) => { const [F, G] = leading.Medium(rng, v); return rng() < 0.5 ? [F, G] : [G, F]; }).otherSide,
        sidesFrom(leading.Medium).base,
        function squareSide(rng) {
            const v = letter(rng), F = linear(rng, v, ri(rng, 2, 7), ri(rng, 1, 9) * (rng() < 0.4 ? -1 : 1)), A = times(F, F);
            return primitive(F) && {
                clue: rc(rng, [`The area of this square is $${tex(A)}$. How long is each side?`, `This square has an area of $${tex(A)}$. Factorise to find its side length.`]),
                ...expr(F), worked: `$${tex(A)} = (${tex(F)})^2$, so each side is $${tex(F)}$.`, diagram: square('?'),
            };
        },
    ],
    Hard: [sidesFrom(leading.Hard).around, sidesFrom(leading.Hard).boxWidth, sidesFrom(leading.Easy).joined],
};

// ── Factorising with a common bracket (Path) ─────────────────────────────────
const strip = (E, at, widths, cells) => oneRow({ s: say(E), h: worth(E, at) }, widths, cells);
const sum = (list) => list.map((s, i) => (i && !s.startsWith('-') ? `+ ${s}` : i ? `- ${s.slice(1)}` : s)).join(' ');
const common = {
    Easy: [
        function sameHeight(rng) {
            const [p, q] = pair(rng), E = linear(rng, p, 1, [1, 9]), n = ri(rng, 2, 9), at = { [p]: ri(rng, 3, 7) }, w = ri(rng, 3, 8), out = `(${tex(E)})(${q} + ${n})`;
            if (!inScale([w, n], 2.4)) return null;
            return {
                clue: rc(rng, ['Write the total area of these two parts as a product of two brackets.', `The two parts have the same height. Write the total area in ${FACTORED}.`]),
                ...written(out), worked: `$${q}(${tex(E)}) + ${n}(${tex(E)}) = ${out}$`, diagram: strip(E, at, [{ s: q, w }, { s: String(n), w: n }], [null, null]),
            };
        },
        function fromAreas(rng) {
            const [p, q] = pair(rng), E = linear(rng, p, 1, [-6, 9]), n = ri(rng, 2, 9), out = `(${tex(E)})(${q} + ${n})`;
            return E[''] && {
                clue: rc(rng, ['The two parts have the same height and their areas are shown. Factorise the total area.', 'What do the two areas have in common? Write their total as a product of two brackets.']),
                ...written(out), worked: `$${q}(${tex(E)}) + ${n}(${tex(E)}) = ${out}$`, diagram: oneRow({ h: 5 }, [{ w: 6 }, { w: 5 }], [`${q}(${say(E)})`, `${n}(${say(E)})`]),
            };
        },
    ],
    Medium: [
        function threeParts(rng) {
            const [p, q] = pair(rng), r = rc(rng, ['r', 's', 'z'].filter(x => x !== p && x !== q)), E = linear(rng, p, rc(rng, [1, 1, 2, 3]), [1, 9]), n = ri(rng, 2, 9), at = { [p]: ri(rng, 2, 5) }, out = `(${tex(E)})(${tex({ [q]: 1, [r]: 1, '': n })})`;
            if (!primitive(E) || !inScale([5, n], 2.2)) return null;
            return {
                clue: rc(rng, ['Write the total area of these three parts as a product of two brackets.', `The three parts have the same height. Write the total area in ${FACTORED}.`]),
                ...written(out), worked: `$${sum([q, r].sort().map(x => `${x}(${tex(E)})`).concat(`${n}(${tex(E)})`))} = ${out}$`, diagram: strip(E, at, [{ s: q, w: 5 }, { s: r, w: 4 }, { s: String(n), w: n }], [null, null, null]),
            };
        },
        function cutOff(rng) {
            const [p, q] = pair(rng), E = linear(rng, p, 1, [1, 9]), n = ri(rng, 2, 6), H = worth(E, { [p]: ri(rng, 3, 6) }), W = Math.round(n * (2.4 + 1.4 * rng())), out = `(${tex(E)})(${q} - ${n})`;
            if (!inScale([W, H], 2) || W < H) return null;
            const d = straight('R', { W, H }, '', [0], { 0: q });
            return {
                clue: rc(rng, [`The strip on the right is cut off this rectangle. Write the area of the other part in ${FACTORED}.`, 'The dashed line cuts a strip from this rectangle. Write the area that is left as a product of two brackets.']),
                ...written(out), worked: `$${q}(${tex(E)}) - ${n}(${tex(E)}) = ${out}$`,
                diagram: given({ ...d, splits: [[[W - n, 0], [W - n, H]]], dims: [{ a: [W - n, H], b: [W, H], s: String(n), off: 12 }, { a: [0, 0], b: [0, H], s: say(E), off: 12 }] }),
            };
        },
        function house(rng) {
            const [p, q] = pair(rng), E = linear(rng, p, 1, [1, 9]), k = ri(rng, 2, 5), at = worth(E, { [p]: ri(rng, 3, 7) }), H = Math.round(at * 0.7), t = 2 * k, out = `(${tex(E)})(${q} + ${k})`;
            if (!inScale([H, t], 2.6) || H + t > 1.5 * at) return null;
            const d = gable({ W: at, H, t }, '', { show: [0, 1], names: { 0: say(E), 1: q }, height: String(t) });
            return {
                clue: rc(rng, [`This wall is a rectangle with a triangle on top. Write its area in ${FACTORED}.`, 'A triangle sits on a rectangle. Write the area of the whole shape as a product of two brackets.']),
                ...written(out), worked: `$${q}(${tex(E)}) + \\frac{1}{2} \\times ${t}(${tex(E)}) = ${q}(${tex(E)}) + ${k}(${tex(E)}) = ${out}$`, diagram: given({ ...d, equal: [2, 3] }),
            };
        },
    ],
    Hard: [
        function trapezium(rng) {
            const [p, q] = pair(rng), E = linear(rng, p, 1, [1, 9]), k = ri(rng, 2, 6), at = worth(E, { [p]: ri(rng, 2, 6) }), b = Math.round(at * (0.6 + 0.3 * rng())), a = Math.round(at * (1.2 + 0.5 * rng())), out = `(${tex(E)})(${tex({ [q]: 1, '': k })})`;
            const s = Math.round((a - b) * 0.4);
            return {
                clue: rc(rng, [`A diagonal cuts this trapezium into two triangles. Write the total area in ${FACTORED}.`, 'Find the area of each triangle in this trapezium. Write their total as a product of two brackets.']),
                ...written(out), worked: `$\\frac{1}{2} \\times 2${q}(${tex(E)}) + \\frac{1}{2} \\times ${2 * k}(${tex(E)}) = ${q}(${tex(E)}) + ${k}(${tex(E)}) = ${out}$`,
                diagram: given({ type: 'compound', essential: true, pts: [[0, 0], [a, 0], [s + b, at], [s, at]], sides: [{ i: 0, s: `2${q}` }, { i: 2, s: String(2 * k) }], splits: [[[0, 0], [s + b, at]]], dims: [{ a: [a, 0], b: [a, at], s: say(E), off: -14 }] }),
            };
        },
        function fourAreas(rng) {
            const [p, q] = pair(rng), F = linear(rng, p, 1, [2, 9]), G = linear(rng, q, 1, [2, 9]), d = model(F, G, { [p]: ri(rng, 3, 8), [q]: ri(rng, 3, 8) }, { cells: (s, i, j) => (2 * j + i === 3 ? null : s) });
            return d && {
                clue: rc(rng, ['One of the four areas is missing. Write the total area as a product of two brackets.', `Work out the empty part of this rectangle. Then write the total area in ${FACTORED}.`]),
                ...written(brackets(F, G)), worked: `The sides are $${tex(F)}$ and $${tex(G)}$, so the empty part is $${F['']} \\times ${G['']} = ${F[''] * G['']}$ and the total is $${brackets(F, G)}$.`, diagram: d,
            };
        },
        function stacked(rng) {
            const [p, q] = pair(rng), E = linear(rng, p, rc(rng, [1, 2, 3]), [1, 9]), a = ri(rng, 2, 5), n = ri(rng, 2, 9), out = `(${tex(E)})(${tex({ [q]: a, '': n })})`;
            if (!primitive(E) || gcd(a, n) > 1) return null;
            return {
                clue: rc(rng, ['The two parts have the same width, and their areas are shown. Write the total area as a product of two brackets.', `The two parts have equal widths. Write their total area in ${FACTORED}.`]),
                ...written(out), worked: `$${a}${q}(${tex(E)}) + ${n}(${tex(E)}) = ${out}$`,
                diagram: { type: 'area-model', essential: true, cols: [{ w: 12 }], rows: [{ h: 4 }, { h: 3 }], cells: [[`${a}${q}(${say(E)})`], [`${n}(${say(E)})`]] },
            };
        },
    ],
};

// ── Factorising by grouping (Path) ───────────────────────────────────────────
const two = (rng, p, q, most, minus = 0) => {
    const F = linear(rng, p, ri(rng, 1, most), ri(rng, 2, 9)), G = linear(rng, q, ri(rng, 1, most), ri(rng, 2, 9) * (rng() < minus ? -1 : 1));
    return primitive(F) && primitive(G) ? [F, G] : two(rng, p, q, most, minus);
};
const letters = (rng, p, q) => ({ [p]: ri(rng, 3, 8), [q]: ri(rng, 3, 8) });
const grouping = {
    Easy: [
        function fromParts(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 1), d = model(F, G, letters(rng, p, q), { cells: true, sides: false });
            return d && {
                clue: rc(rng, ['The four areas are shown. Write the total area as a product of two brackets.', `Find the length and the width of this rectangle. Write its area in ${FACTORED}.`, 'Factorise the total of these four areas.']),
                ...written(brackets(F, G)), worked: `$${tex(G)}$ is common to both columns: $${p}(${tex(G)}) + ${F['']}(${tex(G)}) = ${brackets(F, G)}$.`, diagram: d,
            };
        },
        function otherSide(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 1), A = times(F, G), d = rectangle(F, G, letters(rng, p, q));
            return d && {
                clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Factorise to find the side marked ?.`, `This rectangle has an area of $${tex(A)}$. What is its other side?`]),
                ...expr(G), worked: `$${tex(A)} = ${brackets(F, G)}$, so the other side is $${tex(G)}$.`, diagram: askSide(d, 1),
            };
        },
    ],
    Medium: [
        function fromParts(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 4), d = F[p] * G[q] > 1 && model(F, G, { [p]: ri(rng, 2, 4), [q]: ri(rng, 2, 4) }, { cells: true, sides: false });
            return d && {
                clue: rc(rng, ['Take out common factors to find the sides of this rectangle. Write its total area as a product.', `The four areas are shown. Write the total area in ${FACTORED}.`]),
                ...written(brackets(F, G)), worked: `$${tex({ [p]: F[p] })}(${tex(G)}) + ${F['']}(${tex(G)}) = ${brackets(F, G)}$`, diagram: d,
            };
        },
        function otherSide(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 3, 0.7), A = times(F, G), d = (F[p] > 1 || G[q] > 1 || G[''] < 0) && rectangle(F, G, { [p]: ri(rng, 2, 7), [q]: ri(rng, 5, 12) });
            return d && {
                clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Group the terms to find the side marked ?.`, `This rectangle has an area of $${tex(A)}$. Factorise to find its missing side.`]),
                ...expr(G), worked: `$${tex(A)} = ${brackets(F, G)}$, so the other side is $${tex(G)}$.`, diagram: askSide(d, 1),
            };
        },
    ],
    Hard: [
        function around(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 4, 0.3), A = times(F, G), P = by(plus(F, G), 2), d = P[''] && rectangle(F, G, { [p]: ri(rng, 2, 6), [q]: ri(rng, 3, 9) });
            return d && {
                clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Write an expression for its perimeter.`, `This rectangle has an area of $${tex(A)}$. Find its other side, then its perimeter.`]),
                ...expr(P), worked: `$${tex(A)} = ${brackets(F, G)}$, so the other side is $${tex(G)}$ and the perimeter is $2(${tex(F)}) + 2(${tex(G)}) = ${tex(P)}$.`, diagram: askSide(d, 1),
            };
        },
        function missingPart(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 4), gap = rc(rng, [0, 3]), d = F[p] > 1 && G[q] > 1 && model(F, G, { [p]: ri(rng, 2, 4), [q]: ri(rng, 2, 4) }, { cells: (s, i, j) => (2 * j + i === gap ? null : s), sides: false });
            const [a, b, c, e] = products(F, G).flat().map(tex);
            return d && {
                clue: rc(rng, ['One of the four areas is not shown. Write the total area as a product of two brackets.', `Use the three areas to find the sides of this rectangle. Then write the total area in ${FACTORED}.`]),
                ...written(brackets(F, G)), worked: `The empty part is $${gap ? `\\frac{${b} \\times ${c}}{${a}} = ${e}` : `\\frac{${b} \\times ${c}}{${e}} = ${a}`}$. The sides are $${tex(F)}$ and $${tex(G)}$, so the area is $${brackets(F, G)}$.`, diagram: d,
            };
        },
        function boxHeight(rng) {
            const [p, q] = pair(rng), [F, G] = two(rng, p, q, 2, 0.3), k = ri(rng, 2, 5), A = times(F, G), V = by(A, k), d = box(F, { '': k }, G, { [p]: ri(rng, 2, 6), [q]: ri(rng, 3, 9) });
            return d && {
                clue: rc(rng, [`The volume of this box is $${tex(V)}$. Factorise {{constraint:fully}} to find its height.`, `This rectangular prism has a volume of $${tex(V)}$. Find the length marked ?.`]),
                ...expr(G), worked: `$${tex(V)} = ${k}(${tex(A)}) = ${k}${brackets(F, G)}$, so the height is $${tex(G)}$.`, diagram: { ...d, names: { ...d.names, h: '?' } },
            };
        },
    ],
};

// ── Algebraic fractions with numerical denominators ──────────────────────────
// A fraction is an expression over a number, in lowest terms: { n: { x: 2, '': 1 }, d: 3 } is (2x + 1)/3.
const lcm = (a, b) => a * b / gcd(a, b);
const over = (n, d) => { const g = terms(n).reduce((t, { c }) => gcd(t, Math.abs(c)), d); return { n: by(n, 1 / g), d: d / g }; };
const ftex = ({ n, d }) => (d === 1 ? tex(n) : `\\frac{${tex(n)}}{${d}}`);
const fsay = ({ n, d }) => (d === 1 ? say(n) : `${many(n) ? `(${say(n)})` : say(n)}/${d}`);
const fworth = ({ n, d }, at) => worth(n, at) / d;
const fsum = (list) => { const L = list.reduce((t, f) => lcm(t, f.d), 1); return { L, n: plus(...list.map(f => by(f.n, L / f.d))) }; };
/** a/2 + b/3 written over the common denominator. */
const overOne = (list, sign = '+') => { const { L } = fsum(list); return `\\frac{${list.map(f => (L / f.d === 1 ? (many(f.n) ? `(${tex(f.n)})` : tex(f.n)) : many(f.n) ? `${L / f.d}(${tex(f.n)})` : tex(by(f.n, L / f.d)))).join(` ${sign} `)}}{${L}}`; };
const minus = (f) => ({ n: by(f.n, -1), d: f.d });
const part = (rng, v, dens, most = 4) => { const d = rc(rng, dens), c = ri(rng, 1, Math.min(most, d - 1)); return gcd(c, d) === 1 ? { n: { [v]: c }, d } : part(rng, v, dens, most); };
const half = (rng, v, dens) => ({ n: { [v]: 1, '': ri(rng, 1, 7) * (rng() < 0.3 ? -1 : 1) }, d: rc(rng, dens) });
const steps = (list, sign, out) => { const raw = fsum(sign === '-' ? [list[0], minus(list[1])] : list), full = `\\frac{${tex(raw.n)}}{${raw.L}}`; return `$${list.map(ftex).join(` ${sign} `)} = ${overOne(list, sign)}${full === overOne(list, sign) ? '' : ` = ${full}`}${ftex(out) === full ? '' : ` = ${ftex(out)}`}$`; };
const ratios = (list, at, most) => inScale(list.map(f => fworth(f, at)), most);
const fanswer = (f) => written(ftex(f));
// Everyday speeds in km/h.
const SPEEDS = { swim: [2, 3, 4], walk: [3, 4, 5, 6], jog: [7, 8, 9], run: [10, 12], ride: [15, 18, 20, 24, 30] };
const fractions = {
    Easy: [
        function joined(rng) {
            const v = letter(rng), d = rc(rng, [3, 5, 6, 7, 8, 9, 10, 12]), a = part(rng, v, [d], 7), b = part(rng, v, [d], 7), S = fsum([a, b]), out = over(S.n, S.L);
            if (a.n[v] === b.n[v] || !ratios([a, b], { [v]: 1 }, 3)) return null;
            return {
                clue: rc(rng, [`Write the total length of this bar in ${SIMPLEST}.`, `Two rods are joined end to end. Write their total length as a single fraction, in ${SIMPLEST}.`]),
                ...fanswer(out), worked: steps([a, b], '+', out), diagram: bar([a, b].map(f => ({ share: fworth(f, { [v]: 12 }), s: fsay(f) })), '?'),
            };
        },
        function rest(rng) {
            const v = letter(rng), a = part(rng, v, [3, 4, 5, 6, 8, 10], 9), out = over({ [v]: a.d - a.n[v] }, a.d), share = a.n[v] / a.d;
            if (share < 0.2 || share > 0.75) return null;
            return {
                clue: rc(rng, [`The whole bar is $${v}$ long. Find the length marked ?.`, `A rope of length $${v}$ is cut into two pieces. One piece is $${ftex(a)}$ long. How long is the other?`]),
                ...fanswer(out), worked: `$${v} - ${ftex(a)} = \\frac{${tex({ [v]: a.d })} - ${tex(a.n)}}{${a.d}} = ${ftex(out)}$`, diagram: bar([{ share, s: fsay(a) }, { share: 1 - share, s: '?' }], v),
            };
        },
        function regular(rng) {
            const v = letter(rng), n = rc(rng, [3, 4, 5, 6, 8]), f = part(rng, v, [2, 3, 4, 5, 6, 8, 9, 10, 12], 5), out = over(by(f.n, n), f.d), name = { 3: 'equilateral triangle', 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 8: 'regular octagon' }[n];
            return {
                clue: rc(rng, [`Write the perimeter of this ${name} in ${SIMPLEST}.`, `Every side of this ${name} is $${ftex(f)}$. How far is it around the shape?`]),
                ...fanswer(out), worked: `$${n} \\times ${ftex(f)} = \\frac{${tex(by(f.n, n))}}{${f.d}}${ftex(out) === `\\frac{${tex(by(f.n, n))}}{${f.d}}` ? '' : ` = ${ftex(out)}`}$`, diagram: given(polygonShape(range(n).map(() => 1), '', { show: [0], names: { 0: fsay(f) } })),
            };
        },
        function areaBy(rng) {
            const v = letter(rng), f = part(rng, v, [2, 3, 4, 5, 6, 8], 5), k = ri(rng, 2, 12), out = over(by(f.n, k), f.d), t = ri(rng, 8, 24), W = fworth(f, { [v]: t });
            if (!inScale([W, k], 2.6) || Math.abs(W - k) < 0.2 * k) return null;
            return {
                clue: rc(rng, [`Write the area of this rectangle in ${SIMPLEST}.`, 'Multiply the sides to find the area of this rectangle.']),
                ...fanswer(out), worked: `$${k} \\times ${ftex(f)} = \\frac{${tex(by(f.n, k))}}{${f.d}}${out.d === f.d ? '' : ` = ${ftex(out)}`}$`, diagram: given(straight('R', { W, H: k }, '', [0, 1], { 0: fsay(f), 1: String(k) })),
            };
        },
    ],
    Medium: [
        function joined(rng) {
            const v = letter(rng), a = part(rng, v, [2, 3, 4, 5, 6]), b = part(rng, v, [2, 3, 4, 5, 6, 8]), S = fsum([a, b]), out = over(S.n, S.L);
            if (a.d === b.d || !ratios([a, b], { [v]: 1 }, 3)) return null;
            return {
                clue: rc(rng, ['Write the total length of this bar as a {{constraint:single fraction}}.', `Two rods are joined end to end. How long are they together? Use a {{constraint:common denominator}}.`]),
                ...fanswer(out), worked: steps([a, b], '+', out), diagram: bar([a, b].map(f => ({ share: fworth(f, { [v]: 12 }), s: fsay(f) })), '?'),
            };
        },
        function rest(rng) {
            const v = letter(rng), T = part(rng, v, [2, 3, 4, 5, 6]), a = part(rng, v, [3, 4, 5, 6, 8, 10]), S = fsum([T, minus(a)]), out = over(S.n, S.L), [t, x] = [T, a].map(f => fworth(f, { [v]: 1 }));
            if (T.d === a.d || x < 0.22 * t || x > 0.75 * t) return null;
            return {
                clue: rc(rng, [`The whole bar is $${ftex(T)}$ long. Write the length marked ? as a {{constraint:single fraction}}.`, `A piece $${ftex(a)}$ long is cut from a rod of length $${ftex(T)}$. How much is left?`]),
                ...fanswer(out), worked: steps([T, a], '-', out), diagram: bar([{ share: x, s: fsay(a) }, { share: t - x, s: '?' }], fsay(T)),
            };
        },
        function around(rng) {
            const v = letter(rng), S = range(3).map(() => part(rng, v, [2, 3, 4, 5, 6], 3)), T = fsum(S), out = over(T.n, T.L), len = S.map(f => fworth(f, { [v]: 60 }));
            const [a, b, c] = [...len].sort((x, y) => x - y);
            if (new Set(len).size < 3 || a + b < 1.2 * c || T.L > 30) return null;
            return {
                clue: rc(rng, ['Write the perimeter of this triangle as a {{constraint:single fraction}}.', `Add the three sides of this triangle. Give your answer in ${SIMPLEST}.`]),
                ...fanswer(out), worked: steps(S, '+', out), diagram: given({ ...polygonShape(len, '', { names: Object.fromEntries(S.map((f, i) => [i, fsay(f)])) }), equal: [] }),
            };
        },
        function area(rng) {
            const v = letter(rng), a = part(rng, v, [2, 3, 4, 5]), b = part(rng, v, [2, 3, 4, 5, 6]), n = times(a.n, b.n), out = over(n, a.d * b.d), [W, H] = [a, b].map(f => fworth(f, { [v]: 60 })), raw = `\\frac{${tex(n)}}{${a.d * b.d}}`;
            if (!inScale([W, H], 2.6) || Math.abs(W - H) < 0.15 * H) return null;
            return {
                clue: rc(rng, [`Write the area of this rectangle in ${SIMPLEST}.`, `Multiply the two fractions to find the area of this rectangle.`]),
                ...fanswer(out), worked: `$${ftex(a)} \\times ${ftex(b)} = ${raw}${raw === ftex(out) ? '' : ` = ${ftex(out)}`}$`, diagram: given(straight('R', { W, H }, '', [0, 1], { 0: fsay(a), 1: fsay(b) })),
            };
        },
        function trip(rng) {
            const v = letter(rng), go = rc(rng, [['walk', 'jog'], ['walk', 'run'], ['walk', 'ride'], ['jog', 'ride']]), [s, t] = go.map(g => rc(rng, SPEEDS[g])), a = { n: { [v]: 1 }, d: s }, b = { n: { [v]: 1 }, d: t }, S = fsum([a, b]), out = over(S.n, S.L);
            if (S.L > 60) return null;
            return {
                clue: rc(rng, [`A path is $${v}$ km long. Find the total time for the trip there and back, in hours, as a {{constraint:single fraction}}.`, `The table shows a trip of $${v}$ km each way. How many hours does it take altogether, as a {{constraint:single fraction}}?`]),
                ...fanswer(out), worked: `Time is distance divided by speed: ${steps([a, b], '+', out)}.`,
                diagram: { type: 'table', essential: true, head: ['', 'Distance', 'Speed'], rows: [[`There (${go[0]})`, `${v} km`, `${s} km/h`], [`Back (${go[1]})`, `${v} km`, `${t} km/h`]] },
            };
        },
    ],
    Hard: [
        function joined(rng) {
            const v = letter(rng), a = half(rng, v, [2, 3, 4, 5]), b = half(rng, v, [2, 3, 4, 5, 6]), S = fsum([a, b]), out = over(S.n, S.L), at = { [v]: ri(rng, 6, 14) };
            if (a.d === b.d || !S.n[''] || !ratios([a, b], at, 2.4)) return null;
            return {
                clue: rc(rng, ['Write the total length of this bar as a {{constraint:single fraction}}.', `Two rods are joined. Expand and simplify to write their total length as a single fraction.`]),
                ...fanswer(out), worked: steps([a, b], '+', out), diagram: bar([a, b].map(f => ({ share: fworth(f, at), s: fsay(f) })), '?'),
            };
        },
        function rest(rng) {
            const v = letter(rng), T = { n: { [v]: ri(rng, 1, 3), '': ri(rng, 1, 9) }, d: rc(rng, [2, 3, 4]) }, a = half(rng, v, [2, 3, 4, 5, 6]), S = fsum([T, minus(a)]), out = over(S.n, S.L), at = { [v]: ri(rng, 6, 14) }, [t, x] = [T, a].map(f => fworth(f, at));
            if (T.d === a.d || gcd(gcd(T.n[v], T.n['']), T.d) > 1 || x < 0.25 * t || x > 0.65 * t || !S.n[''] || S.n[v] < 1) return null;
            return {
                clue: rc(rng, [`The whole bar is $${ftex(T)}$ long. Find the length marked ?, as a single fraction.`, `One part of this rod is $${ftex(a)}$ long. Subtract to find the other part. Take care with the signs.`]),
                ...fanswer(out), worked: steps([T, a], '-', out), diagram: bar([{ share: x, s: fsay(a) }, { share: t - x, s: '?' }], fsay(T)),
            };
        },
        function aroundTwice(rng) {
            const v = letter(rng), a = half(rng, v, [3, 4, 5, 6]), b = rng() < 0.4 ? part(rng, v, [3, 4, 5]) : half(rng, v, [3, 4, 5, 6]), S = fsum([a, b]), out = over(by(S.n, 2), S.L), at = { [v]: ri(rng, 6, 16) }, [W, H] = [a, b].map(f => fworth(f, at));
            if (a.d === b.d || !inScale([W, H], 2.4) || Math.abs(W - H) < 0.2 * H || !S.n['']) return null;
            return {
                clue: rc(rng, ['Write the perimeter of this rectangle as a {{constraint:single fraction}}.', `Find an expression for the distance around this rectangle, as one fraction in ${SIMPLEST}.`]),
                ...fanswer(out), worked: `Twice the sum of the sides: $2 \\times ${`\\frac{${tex(S.n)}}{${S.L}}`} = ${ftex(out)}$.`, diagram: given(straight('R', { W, H }, '', [0, 1], { 0: fsay(a), 1: fsay(b) })),
            };
        },
        function sideFromArea(rng) {
            const v = letter(rng), a = part(rng, v, [2, 3, 4, 5, 6]), b = part(rng, v, [2, 3, 4, 5, 6]), A = over(times(a.n, b.n), a.d * b.d), [W, H] = [a, b].map(f => fworth(f, { [v]: 60 }));
            if (!inScale([W, H], 2.6) || Math.abs(W - H) < 0.15 * H) return null;
            return {
                clue: rc(rng, [`The area of this rectangle is $${ftex(A)}$. Divide to find the side marked ?.`, `This rectangle has an area of $${ftex(A)}$. What is its other side, in ${SIMPLEST}?`]),
                ...fanswer(b), worked: `$${ftex(A)} \\div ${ftex(a)} = ${ftex(A)} \\times \\frac{${a.d}}{${tex(a.n)}} = ${ftex(b)}$`, diagram: askSide(given(straight('R', { W, H }, '', [0, 1], { 0: fsay(a), 1: fsay(b) })), 1),
            };
        },
        function longerTrip(rng) {
            const v = letter(rng), [x, y] = rc(rng, [['walk', 'ride'], ['run', 'ride'], ['swim', 'run'], ['swim', 'jog'], ['jog', 'ride']]), [s, t] = [x, y].map(g => rc(rng, SPEEDS[g])), more = ri(rng, 1, 9), a = { n: { [v]: 1 }, d: s }, b = { n: { [v]: 1, '': more }, d: t }, S = fsum([a, b]), out = over(S.n, S.L);
            if (S.L > 60) return null;
            return {
                clue: rc(rng, ['The table shows the two parts of a race. Write the total time in hours as a {{constraint:single fraction}}.', 'Use the table to write each time as a fraction. Then add them to find the total time, in hours.']),
                ...fanswer(out), worked: `Time is distance divided by speed: ${steps([a, b], '+', out)}.`,
                diagram: { type: 'table', essential: true, head: ['', 'Distance', 'Speed'], rows: [[x, `${v} km`, `${s} km/h`], [y, `(${v} + ${more}) km`, `${t} km/h`]].map(([a1, ...r]) => [a1[0].toUpperCase() + a1.slice(1), ...r]) },
            };
        },
    ],
};

const from = (skill) => (rng, diff) => {
    const kind = rc(rng, skill[diff] || skill.Medium);
    return attempt(() => {
        const q = kind(rng);
        return q ? { ...q, exact: true } : null;
    });
};

export const EXAM_OPS = {
    'Algebra': {
        'expand': { fn: from(expand), exclusive: false },
        'special-products': { fn: from(special), exclusive: false },
        'factorise': { fn: from(factorise), exclusive: false },
        'factorise-bracket': { fn: from(common), exclusive: false },
        'factorise-grouping': { fn: from(grouping), exclusive: false },
        'factorise-nonmonic': { fn: from(nonMonic), exclusive: false },
        'alg-fractions-core': { fn: from(fractions), exclusive: false },
    },
};
