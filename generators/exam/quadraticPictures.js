// generators/exam/quadraticPictures.js — quadratic equations that come from a drawing (MA5-EQU-P-02).
// Extra variants of Algebra: quadratic-solve. The equation comes from an area, a right-angled triangle, angles, a
// volume, or a pattern of dots. Easy needs a square root, Medium factorises a monic quadratic, and Hard builds the
// equation from more than one measurement or has to simplify it first.
// Every shape is drawn to scale for the solution, and a root that can't be a length is ruled out in the working.

import { ri, rc } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { number } from '../shared/answers.js';
import { polygonShape, straight } from '../shared/compoundShapes.js';
import { letter, long, many, plus, say, signed, tex, times } from '../shared/expressions.js';
import { box, frame, given, inScale, machine, rectangle, triangle } from '../shared/algebraShapes.js';

const attempt = firstOf(400);
const range = (n) => Array.from({ length: n }, (_, i) => i);
const cm = (E) => long(E, 'cm');
const sol = (v, x) => ({ answer: String(x), answerDisplay: `$${v} = ${x}$` });
const sq = (v) => `${v}^2`;
const table = (rows) => ({ type: 'table', essential: true, rows });

// ── Working ──────────────────────────────────────────────────────────────────
/** x² = n for a positive x. */
const root = (v, n, why = 'A length is positive') => `${why}, so $${v} = \\sqrt{${n}} = ${Math.sqrt(n)}$`;
/** v² + bv = T: the factors and the root that can be used. `x` is the positive root. */
function factors(v, b, T, why = 'A length is positive') {
    const x = (-b + Math.sqrt(b * b + 4 * T)) / 2, other = x + b;
    return { x, ok: Number.isInteger(x) && x > 0, text: `$${tex({ [sq(v)]: 1, [v]: b, '': -T })} = 0$, so $(${v} + ${other})(${v} - ${x}) = 0$. ${why}, so $${v} = ${x}$` };
}
const inBr = (E) => (many(E) ? `(${tex(E)})` : tex(E));

// ── Drawings ─────────────────────────────────────────────────────────────────
/** A row of rectangles that share a height. */
const row = (h, cols, cells) => ({ type: 'area-model', essential: true, cols, rows: [h], cells: [cells] });
const rightTriangle = (a, b, c, names) => given(polygonShape([a, b, c], '', { names }));
const slanted = (b, h, [sb, sh]) => {
    const lean = h * 0.45;
    return given({ type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b + lean, h], [lean, h]], sides: [{ i: 0, s: sb }], lines: [{ a: [lean, h], b: [lean, 0], s: sh, dash: true, square: [b, 0] }] });
};
const angles = (span, parts) => ({ type: 'angle-parts', essential: true, span, parts });
const SPANS = { 90: 'a right angle', 180: 'a straight line' };
/** Every diagonal of a regular polygon with n sides. */
function diagonals(n) {
    const pts = range(n).map(i => { const a = -Math.PI / 2 - Math.PI / n + 2 * Math.PI * i / n; return [Math.cos(a), Math.sin(a)]; });
    return { type: 'compound', essential: true, pts, sides: [], splits: pts.flatMap((p, i) => pts.slice(i + 2).filter((_, j) => i || j < n - 3).map(q => [p, q])) };
}

// ── The kinds of question ────────────────────────────────────────────────────
const kinds = {
    Easy: [
        function joined(rng) {
            const v = letter(rng), x = ri(rng, 4, 12), a = ri(rng, 2, 14), c = a * x, T = x * x + c;
            if (!inScale([x, a], 2.2) || a === x) return null;
            return {
                clue: rc(rng, [`This rectangle is a square and a smaller rectangle, with a total area of $${T}$ cm². Find the value of $${v}$.`, `The two parts of this rectangle cover $${T}$ cm² altogether. How long is each side of the square? Find $${v}$.`]),
                ...sol(v, x), worked: `$${sq(v)} + ${c} = ${T}$, so $${sq(v)} = ${x * x}$. ${root(v, x * x)}`,
                diagram: row({ s: `${v} cm`, h: x }, [{ s: `${v} cm`, w: x }, { w: a }], [`${v}²`, String(c)]),
            };
        },
        function hole(rng) {
            const v = letter(rng), x = ri(rng, 5, 14), c = ri(rng, 2, 9), A = x * x - c * c;
            if (c < 0.3 * x || c > 0.65 * x) return null;
            return {
                clue: rc(rng, [`A small square is cut out of a large one, leaving $${A}$ cm². Find the value of $${v}$.`, `The shaded area is $${A}$ cm². How long is each side of the large square? Find $${v}$.`]),
                ...sol(v, x), worked: `$${sq(v)} - ${c}^2 = ${A}$, so $${sq(v)} = ${A} + ${c * c} = ${x * x}$. ${root(v, x * x)}`, diagram: frame({ W: x, H: x, w: c, h: c }, [`${v} cm`, '', `${c} cm`]),
            };
        },
        function pythagoras(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [12, 9, 15], [9, 12, 15], [12, 16, 20], [16, 12, 20], [8, 15, 17], [15, 20, 25], [20, 15, 25], [20, 21, 29]]), v = letter(rng);
            return {
                clue: rc(rng, [`Use Pythagoras' theorem to find the value of $${v}$ in this triangle.`, `This triangle has a right angle. Write an equation in $${sq(v)}$ and solve it to find $${v}$.`]),
                ...sol(v, a), worked: `$${sq(v)} + ${b}^2 = ${c}^2$, so $${sq(v)} = ${c * c} - ${b * b} = ${a * a}$. ${root(v, a * a)}`,
                diagram: rightTriangle(b, a, c, { 0: `${b} cm`, 1: `${v} cm`, 2: `${c} cm` }),
            };
        },
        function squareMachine(rng) {
            const v = letter(rng), x = ri(rng, 2, 12), c = ri(rng, 1, 20) * (rng() < 0.4 ? -1 : 1), out = x * x + c;
            if (out <= 0) return null;
            return {
                clue: rc(rng, [`Two different numbers $${v}$ give an output of $${out}$. Find both of them.`, `This machine squares the number that goes in. Which two values of $${v}$ give an output of $${out}$?`]),
                answer: `±${x}`, answerDisplay: `$${v} = \\pm ${x}$`, worked: `$${sq(v)} ${signed(c)} = ${out}$, so $${sq(v)} = ${x * x}$ and $${v} = \\pm\\sqrt{${x * x}} = \\pm ${x}$`,
                diagram: machine(v, ['square', c < 0 ? `− ${-c}` : `+ ${c}`], String(out)),
            };
        },
        function cube(rng) {
            const v = letter(rng), x = ri(rng, 2, 12), S = 6 * x * x, d = box({ [v]: 1 }, { [v]: 1 }, { [v]: 1 }, { [v]: x });
            return {
                clue: rc(rng, [`The surface area of this cube is $${S}$ cm², and its edges are $${v}$ cm long. Find the value of $${v}$.`, `It takes $${S}$ cm² of paper to cover this cube exactly. Find its edge length, $${v}$ cm.`]),
                ...sol(v, x), worked: `A cube has $6$ equal faces: $6${sq(v)} = ${S}$, so $${sq(v)} = ${x * x}$. ${root(v, x * x)}`, diagram: d,
            };
        },
        function squareAngle(rng) {
            const v = letter(rng), span = rc(rng, [90, 180]), x = ri(rng, 5, 12), a = x * x, c = span - a;
            if (Math.min(a, c) < 25 || a > 150) return null;
            const parts = [{ a, s: `(${v}²)` }, { a: c, s: String(c) }];
            return {
                clue: rc(rng, [`The two angles make ${SPANS[span]}. Find the positive value of $${v}$.`, `One of these angles is a square number of degrees. What is the positive value of $${v}$?`]),
                ...sol(v, x), worked: `$${sq(v)} + ${c} = ${span}$, so $${sq(v)} = ${a}$. ${root(v, a, `$${v}$ is positive`)}`, diagram: angles(span, rng() < 0.5 ? parts : parts.reverse()),
            };
        },
    ],
    Medium: [
        function longer(rng) {
            const v = letter(rng), x = ri(rng, 3, 12), a = ri(rng, 1, 9), T = x * (x + a), F = factors(v, a, T), d = rectangle({ [v]: 1, '': a }, { [v]: 1 }, { [v]: x }, cm);
            return d && {
                clue: rc(rng, [`One side of this rectangle is $${a}$ cm longer than the other, and its area is $${T}$ cm². Find the value of $${v}$.`, `The area of this rectangle is $${T}$ cm². Write a quadratic equation and solve it to find $${v}$.`]),
                ...sol(v, x), worked: `$${v}(${v} + ${a}) = ${T}$, so ${F.text}`, diagram: d,
            };
        },
        function shorter(rng) {
            const v = letter(rng), x = ri(rng, 5, 15), a = ri(rng, 1, 9), T = x * (x - a);
            const d = x - a > 1 && rectangle({ [v]: 1 }, { [v]: 1, '': -a }, { [v]: x }, cm);
            return d && {
                clue: rc(rng, [`This rectangle is $${a}$ cm shorter in one direction than the other. Its area is $${T}$ cm². Find the value of $${v}$.`, `The sides of this rectangle are $${v}$ cm and $(${v} - ${a})$ cm. If the area is $${T}$ cm², what is $${v}$?`]),
                ...sol(v, x), worked: `$${v}(${v} - ${a}) = ${T}$, so $${tex({ [sq(v)]: 1, [v]: -a, '': -T })} = 0$ and $(${v} - ${x})(${v} + ${x - a}) = 0$. A length is positive, so $${v} = ${x}$`, diagram: d,
            };
        },
        function model(rng) {
            const v = letter(rng), x = ri(rng, 3, 12), a = ri(rng, 2, 11), T = x * (x + a), F = factors(v, a, T);
            if (!inScale([x, a], 2.4) || a === x) return null;
            return {
                clue: rc(rng, [`The areas of the two parts add to $${T}$ cm². Find the value of $${v}$.`, `This area model shows $${tex({ [sq(v)]: 1, [v]: a })}$. Its total area is $${T}$ cm². What is $${v}$?`]),
                ...sol(v, x), worked: `$${tex({ [sq(v)]: 1, [v]: a })} = ${T}$, so ${F.text}`,
                diagram: row({ s: `${v} cm`, h: x }, [{ s: `${v} cm`, w: x }, { s: `${a} cm`, w: a }], [`${v}²`, `${a}${v}`]),
            };
        },
        function anglePair(rng) {
            const v = letter(rng), [span, x] = rc(rng, [[90, 5], [90, 6], [90, 9], [180, 6], [180, 9], [180, 10], [180, 12]]), b = span / x - x, F = factors(v, b, span, `$${v}$ is positive`);
            const parts = [{ a: x * x, s: `(${v}²)` }, { a: b * x, s: say({ [v]: b }) }];
            if (parts.some(p => p.a < 25 && span === 180)) return null;
            return {
                clue: rc(rng, [`These two angles make ${SPANS[span]}. Write a quadratic equation and find the positive value of $${v}$.`, `The angles in this diagram are $${sq(v)}$ and $${tex({ [v]: b })}$ degrees. Find the positive value of $${v}$.`]),
                ...sol(v, x), worked: `$${tex({ [sq(v)]: 1, [v]: b })} = ${span}$, so ${F.text}`, diagram: angles(span, rng() < 0.5 ? parts : parts.reverse()),
            };
        },
        function dots(rng) {
            const k = ri(rng, 1, 5), n = ri(rng, 6, 14), T = n * (n + k), F = factors('n', k, T, 'A pattern number is positive'), rule = tex({ 'n^2': 1, n: k });
            return {
                clue: `The number of dots in pattern $n$ is $${rule}$. ${rc(rng, [`Which pattern has $${T}$ dots?`, `Find the pattern number that uses $${T}$ dots.`])}`,
                answer: `n = ${n}`, answerDisplay: `Pattern $${n}$`, worked: `$${rule} = ${T}$, so ${F.text}`,
                diagram: table([['Pattern', '1', '2', '3', '4', 'n'], ['Dots', ...[1, 2, 3, 4].map(i => String(i * (i + k))), say({ 'n^2': 1, n: k })]]),
            };
        },
        function leaning(rng) {
            const v = letter(rng), x = ri(rng, 3, 11), a = ri(rng, 1, 9), T = x * (x + a), F = factors(v, a, T);
            if (!inScale([x, x + a], 2.4)) return null;
            return {
                clue: rc(rng, [`This parallelogram has an area of $${T}$ cm². Find its height, $${v}$ cm.`, `The base of this parallelogram is $${a}$ cm longer than its height. If the area is $${T}$ cm², find $${v}$.`]),
                ...sol(v, x), worked: `Base times height: $${v}(${v} + ${a}) = ${T}$, so ${F.text}`, diagram: slanted(x + a, x, [cm({ [v]: 1, '': a }), `${v} cm`]),
            };
        },
        function bricks(rng) {
            const v = letter(rng), x = ri(rng, 2, 9), a = ri(rng, 1, 9), c = ri(rng, 1, 9), T = x * x + a * x, F = factors(v, a, T, `$${v}$ is positive`);
            return {
                clue: rc(rng, [`Each brick is the sum of the two bricks below it. Find the positive value of $${v}$.`, `The top brick is $${T + 2 * c}$. Add the bricks in pairs to write an equation, then find the positive value of $${v}$.`]),
                ...sol(v, x), worked: `The top brick is $${tex({ [sq(v)]: 1, [v]: a, '': 2 * c })} = ${T + 2 * c}$, so ${F.text}`,
                diagram: { type: 'number-pyramid', essential: true, rows: [[String(T + 2 * c)], [null, null], [`${v}²`, String(c), say({ [v]: a })]] },
            };
        },
    ],
    Hard: [
        function path(rng) {
            const W = ri(rng, 6, 16), H = ri(rng, 4, 12), x = ri(rng, 1, 4), T = (W + 2 * x) * (H + 2 * x), half = (W + H) / 2;
            if (W <= H || W > 2.2 * H || (W + H) % 2 || x < 0.12 * H) return null;
            const F = factors('x', half, (T - W * H) / 4);
            const d = given({
                ...straight('R', { W: W + 2 * x, H: H + 2 * x }, '', []), holes: [{ pts: [[x, x], [x + W, x], [x + W, x + H], [x, x + H]] }],
                lines: [{ a: [x + W, x], b: [x, x], s: `${W} m` }, { a: [x, x], b: [x, x + H], s: `${H} m` }], dims: [{ a: [0, H + 2 * x], b: [x, H + 2 * x], s: 'x m', off: 12 }],
            });
            return {
                clue: rc(rng, [`A path $x$ m wide goes all the way around a $${W}$ m by $${H}$ m garden. The garden and the path cover $${T}$ m² together. Find the width of the path.`, `A $${W}$ m by $${H}$ m pool has paving $x$ m wide on every side. The total area is $${T}$ m². How wide is the paving?`]),
                ...number(x, ' m'), worked: `$(${W} + 2x)(${H} + 2x) = ${T}$, so $4x^2 + ${2 * (W + H)}x = ${T - W * H}$. Divide by $4$: ${F.text} m`, diagram: d,
            };
        },
        function threeSides(rng) {
            const [a, b, c] = rc(rng, [[5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [12, 16, 20], [20, 21, 29], [15, 20, 25], [10, 24, 26]]), d = b - a, e = c - a, v = letter(rng), other = (e * e - d * d) / a;
            if (!inScale([a, b], 2.4)) return null;
            const [clue, answer] = rc(rng, [
                [`All three sides of this right-angled triangle depend on $${v}$. Use Pythagoras' theorem to find $${v}$.`, sol(v, a)],
                [`Use Pythagoras' theorem to write a quadratic equation for this triangle. How long is its hypotenuse?`, number(c, ' cm')],
            ]);
            return {
                clue, ...answer,
                worked: `$${sq(v)} + (${v} + ${d})^2 = (${v} + ${e})^2$, so $${tex({ [sq(v)]: 1, [v]: 2 * (d - e), '': d * d - e * e })} = 0$ and $(${v} - ${a})(${v} + ${other}) = 0$. A length is positive, so $${v} = ${a}$ and the hypotenuse is $${c}$ cm`,
                diagram: rightTriangle(a, b, c, { 0: `${v} cm`, 1: `(${v} + ${d}) cm`, 2: `(${v} + ${e}) cm` }),
            };
        },
        function legs(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [15, 20, 25], [20, 21, 29], [18, 24, 30]]), d = b - a, v = letter(rng), F = factors(v, d, a * b);
            if (!inScale([a, b], 2.4)) return null;
            return {
                clue: rc(rng, [`The hypotenuse of this triangle is $${c}$ cm. Find the length of its longer leg.`, `One leg of this right-angled triangle is $${d}$ cm longer than the other. How long is the longer leg?`]),
                ...number(b, ' cm'), worked: `$${sq(v)} + (${v} + ${d})^2 = ${c}^2$, so $2${sq(v)} ${signed(2 * d)}${v} = ${c * c - d * d}$. Divide by $2$: ${F.text}. The longer leg is $${a} + ${d} = ${b}$ cm`,
                diagram: rightTriangle(a, b, c, { 0: `${v} cm`, 1: `(${v} + ${d}) cm`, 2: `${c} cm` }),
            };
        },
        function halfOf(rng) {
            const v = letter(rng), x = ri(rng, 4, 14), a = ri(rng, 1, 8), T = x * (x + a) / 2, F = factors(v, a, 2 * T);
            if (!Number.isInteger(T) || x + a > 2.2 * x) return null;
            return {
                clue: rc(rng, [`The area of this triangle is $${T}$ cm². How long is its base?`, `The base of this triangle is $${a}$ cm longer than its height, and the area is $${T}$ cm². Find the length of the base.`]),
                ...number(x + a, ' cm'), worked: `$\\frac{1}{2}${v}(${v} + ${a}) = ${T}$, so $${tex({ [sq(v)]: 1, [v]: a })} = ${2 * T}$. ${F.text}. The base is $${x} + ${a} = ${x + a}$ cm`, diagram: triangle(x + a, x, [cm({ [v]: 1, '': a }), `${v} cm`]),
            };
        },
        function volume(rng) {
            const v = letter(rng), x = ri(rng, 3, 10), a = ri(rng, 1, 7), h = ri(rng, 3, 9), V = h * x * (x + a), F = factors(v, a, V / h), d = box({ [v]: 1, '': a }, { [v]: 1 }, { '': h }, { [v]: x });
            return d && {
                clue: rc(rng, [`This box has a volume of $${V}$ cm³. Its lengths are in centimetres. Find the value of $${v}$.`, `The box holds $${V}$ cm³, and all its lengths are in centimetres. Write a quadratic equation to find $${v}$.`]),
                ...sol(v, x), worked: `$${h}${v}(${v} + ${a}) = ${V}$. Divide by $${h}$: $${tex({ [sq(v)]: 1, [v]: a })} = ${V / h}$, so ${F.text}`, diagram: d,
            };
        },
        function wrapped(rng) {
            const v = letter(rng), x = ri(rng, 2, 10), h = ri(rng, 3, 12), S = 2 * x * x + 4 * h * x, F = factors(v, 2 * h, S / 2), d = x !== h && box({ [v]: 1 }, { [v]: 1 }, { '': h }, { [v]: x });
            return d && {
                clue: rc(rng, [`The surface area of this box is $${S}$ cm², and its base is a square. All lengths are in centimetres. Find $${v}$.`, `It takes $${S}$ cm² of paper to cover this box. The base is a square, and the lengths are in centimetres. What is $${v}$?`]),
                ...sol(v, x), worked: `Two squares and four rectangles: $2${sq(v)} + ${4 * h}${v} = ${S}$. Divide by $2$: $${tex({ [sq(v)]: 1, [v]: 2 * h })} = ${S / 2}$, so ${F.text}`, diagram: d,
            };
        },
        function twoBrackets(rng) {
            const v = letter(rng), x = ri(rng, 2, 9), a = rc(rng, [1, 3, 5, 7]) * (rng() < 0.35 ? -1 : 1), b = ri(rng, 1, 9) * (rng() < 0.35 ? -1 : 1), W = { [v]: 2, '': a }, H = { [v]: 1, '': b }, T = (2 * x + a) * (x + b), q = 2 * x + a + 2 * b;
            const d = x + b > 1 && 2 * x + a > 1 && q > 0 && a * b !== T && rectangle(W, H, { [v]: x }, cm), E = plus(times(W, H), { '': -T });
            return d && {
                clue: rc(rng, [`The area of this rectangle is $${T}$ cm². Find the value of $${v}$.`, `This rectangle covers $${T}$ cm². Expand the brackets, write a quadratic equation equal to $0$, and find $${v}$.`]),
                ...sol(v, x), worked: `$${inBr(W)}${inBr(H)} = ${T}$, so $${tex(E)} = 0$ and $(2${v} + ${q})(${v} - ${x}) = 0$. Both sides must be positive, so $${v} = ${x}$`, diagram: d,
            };
        },
        function aroundAndIn(rng) {
            const v = letter(rng), x = ri(rng, 3, 12), y = ri(rng, 4, 16), s = x + y, T = x * y;
            const d = x < y && rectangle({ '': s, [v]: -1 }, { [v]: 1 }, { [v]: x }, (E) => (E[''] ? `(${s} − ${v}) cm` : `${v} cm`));
            return d && {
                clue: rc(rng, [`This rectangle has a perimeter of $${2 * s}$ cm and an area of $${T}$ cm². Find its length and width.`, `It is $${2 * s}$ cm around this rectangle, and its area is $${T}$ cm². How long are its sides?`]),
                answer: `${y} cm by ${x} cm`, answerDisplay: `$${y}$ cm by $${x}$ cm`,
                worked: `$${v}(${s} - ${v}) = ${T}$, so $${tex({ [sq(v)]: 1, [v]: -s, '': T })} = 0$ and $(${v} - ${x})(${v} - ${y}) = 0$. Then $${v} = ${x}$ or $${v} = ${y}$, and each gives sides of $${x}$ cm and $${y}$ cm`, diagram: d,
            };
        },
        function triangular(rng) {
            const n = ri(rng, 7, 20), T = n * (n + 1) / 2, F = factors('n', 1, 2 * T, 'A pattern number is positive');
            return {
                clue: `Pattern $n$ has $\\frac{1}{2}n(n + 1)$ dots. ${rc(rng, [`Which pattern has $${T}$ dots?`, `Kim has $${T}$ counters. Which pattern uses all of them?`])}`,
                answer: `n = ${n}`, answerDisplay: `Pattern $${n}$`, worked: `$\\frac{1}{2}n(n + 1) = ${T}$, so $n^2 + n = ${2 * T}$. ${F.text}`,
                diagram: table([['Pattern', '1', '2', '3', '4', '5'], ['Dots', '1', '3', '6', '10', '15']]),
            };
        },
        function polygonLines(rng) {
            const n = ri(rng, 7, 20), T = n * (n - 3) / 2, k = rc(rng, [5, 6]);
            return {
                clue: `A polygon with $n$ sides has $\\frac{1}{2}n(n - 3)$ diagonals, so this ${k === 5 ? 'pentagon' : 'hexagon'} has $${k * (k - 3) / 2}$. ${rc(rng, [`How many sides does a polygon with $${T}$ diagonals have?`, `Another polygon has $${T}$ diagonals. Find its number of sides.`])}`,
                ...number(n, ' sides'), worked: `$\\frac{1}{2}n(n - 3) = ${T}$, so $${tex({ 'n^2': 1, n: -3, '': -2 * T })} = 0$ and $(n - ${n})(n + ${n - 3}) = 0$. The number of sides is positive, so $n = ${n}$`, diagram: diagonals(k),
            };
        },
    ],
};

const generate = (rng, diff) => {
    const kind = rc(rng, kinds[diff] || kinds.Medium);
    return attempt(() => {
        const q = kind(rng);
        return q ? { ...q, exact: true } : null;
    });
};

export const EXAM_OPS = { 'Algebra': { 'quadratic-solve': { fn: generate, exclusive: false } } };
