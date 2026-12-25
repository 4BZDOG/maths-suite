// generators/exam/equationPictures.js — equations that come from a drawing (MA4-EQU-C-01, MA5-EQU-C-01).
// Extra variants of Equations: one-step, two-step, brackets, both-sides, fractions, substitution, word-problems and
// quadratic-square, and of Algebra: solve. The equation comes from a balanced scale, a bar, a function machine, angles
// that add to a known total, or the perimeter, area or volume of a shape.
// Stage 4 equations take at most two steps and have the letter on one side only.
// Every shape is drawn to scale for the solution.

import { ri, rc, lcm } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { degrees, dollars, number } from '../shared/answers.js';
import { leaning, polygonShape, straight } from '../shared/compoundShapes.js';
import { by, letter, long, op, plus, product, say, signed, tex, turn, worth } from '../shared/expressions.js';
import { bar, box, frame, given, inScale, machine, polygon, pyramid, rectangle, triangle } from '../shared/algebraShapes.js';

const attempt = firstOf(400);
const range = (n) => Array.from({ length: n }, (_, i) => i);
const shuffled = (rng, list) => list.map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

// ── Asking and answering ─────────────────────────────────────────────────────
/** `finds` ask for the solution; `forms` ask for the equation too, so the answer gives both. */
function asked(rng, v, x, eq, finds, forms = []) {
    const i = ri(rng, 0, finds.length + forms.length - 1), form = i >= finds.length;
    return {
        clue: [...finds, ...forms][i],
        answer: `${form ? `${eq.replace(/\\frac\{(.+?)\}\{(.+?)\}/g, '($1)/$2').replace(/\\times/g, '×')}, ${v} = ` : ''}${x}`,
        answerDisplay: `${form ? `$${eq}$, ` : ''}$${v} = ${x}$`,
    };
}
const sol = (v, x) => ({ answer: String(x), answerDisplay: `$${v} = ${x}$` });
/** An expression and its size, or the size alone when the expression is one letter whose value has just been found. */
const sized = (E, x) => (/^[a-z]$/.test(tex(E)) ? `${x}` : `${tex(E)} = ${x}`);
const br = (n) => (n < 0 ? `(${n})` : n);
/** The working for ax + b = R: the equation, what is left of it, and the solution. */
function undo(E, R, v) {
    const a = E[v], b = E[''] || 0, x = (R - b) / a, eq = `$${tex(E)} = ${R}$`;
    if (a === 1) return `${eq}, so $${v} = ${R} ${signed(-b)} = ${x}$`;
    return b ? `${eq}, so $${tex({ [v]: a })} = ${R - b}$ and $${v} = ${x}$` : `${eq}, so $${v} = ${R} \\div ${br(a)} = ${x}$`;
}
/** The working for k(x + b) = R: divide first. */
const undoBracket = (k, E, R, v) => `$${product(k, E)} = ${R}$, so $${tex(E)} = ${R / k}$ and $${v} = ${R / k - (E[''] || 0)}$`;
/** The working for A = B with the letter on both sides. */
function collect(A, B, v) {
    const [L, S] = A[v] > B[v] ? [A, B] : [B, A], a = L[v] - S[v], b = L[''] || 0, R = (S[''] || 0) - b, x = R / a;
    const last = b && a > 1 ? `, $${tex({ [v]: a })} = ${R}$ and $${v} = ${x}$` : b || a > 1 ? ` and $${v} = ${x}$` : '';
    return `$${tex(L)} = ${tex(S)}$, so $${tex(line(v, a, b))} = ${S[''] || 0}$${last}`;
}

// ── Drawings ─────────────────────────────────────────────────────────────────
const scales = (left, right) => ({ type: 'balance', essential: true, left, right });
const angles = (span, parts) => ({ type: 'angle-parts', essential: true, span, parts });
const triangleOf = (list, labels) => ({ type: 'triangle-angles', essential: true, a1: list[0], a2: list[1], a3: list[2], labels });
const regular = (n, s) => given(polygonShape(range(n).map(() => 1), '', { show: [0], names: { 0: s } }));
const table = (head, rows) => ({ type: 'table', essential: true, head, rows });
const SHAPES = { 3: 'equilateral triangle', 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 8: 'regular octagon' };
const aShape = (n) => `${n === 3 ? 'An' : 'A'} ${SHAPES[n]}`;
const SPANS = { 90: 'a right angle', 180: 'a straight line', 360: 'a full turn' };
const sumOf = (span) => `The angles make ${SPANS[span]}, $${span}$°`;
const wide = (list, most = 3) => inScale(list, most);
const cm = (E) => long(E, 'cm');
const line = (v, a, b) => ({ [v]: a, '': b });
/** Two parts of a turn whose labels both have room. */
const roomy = (list, span) => list.every(a => a >= Math.min(25, span / 6) && a <= 165);

// ── Kinds shared by more than one skill ──────────────────────────────────────
/** k boxes of x and a weight c, balanced by one weight. */
const scale = (k, c) => (rng) => {
    const v = letter(rng), n = rc(rng, k), b = c ? ri(rng, ...c) : 0, x = ri(rng, 2, 12), E = line(v, n, b), R = n * x + b;
    return {
        ...asked(rng, v, x, `${tex(E)} = ${R}`, [`The scale is balanced. Find the value of $${v}$.`, `Both sides of this scale have the same mass. What is the value of $${v}$?`], ['Write an equation for this balanced scale. Then solve it.']),
        worked: undo(E, R, v), diagram: scales([...range(n).map(() => v), ...(b ? [b] : [])], [R]),
    };
};
/** Two operations done to x, and the number that comes out: work backwards. */
const back = (steps, asks) => (rng) => {
    const v = letter(rng), x = ri(rng, 2, 12), s = steps(rng, v, x);
    return s && { ...asked(rng, v, s.x ?? x, s.eq, asks.finds(v, s.out), asks.forms), worked: s.worked, diagram: machine(v, s.steps, say({ '': s.out })) };
};
const BACK = {
    one: { finds: (v, out) => [`Work backwards through this machine to find $${v}$.`, `The output of this machine is $${out}$. What was the input, $${v}$?`], forms: ['Write an equation for this function machine. Then solve it.'] },
    two: { finds: (v, out) => [`Work backwards through both steps to find $${v}$.`, `This two-step machine gives $${out}$. What number, $${v}$, went in?`], forms: ['Write an equation for this two-step machine. Then solve it.'] },
    negative: { finds: (v, out) => [`One step of this machine uses a negative number. Work backwards to find $${v}$.`, `Undo each step of this machine, watching the signs, to find $${v}$.`, `What input, $${v}$, gives an output of $${out}$?`], forms: [] },
};
const minus = (n) => say({ '': n });

// ── One step ─────────────────────────────────────────────────────────────────
const oneStep = {
    Easy: [
        scale([1], [2, 15]),
        function rods(rng) {
            const v = letter(rng), c = ri(rng, 3, 15), x = ri(rng, 3, 15), E = line(v, 1, c);
            if (!wide([c, x], 2.5) || c === x) return null;
            return {
                ...asked(rng, v, x, `${tex(E)} = ${c + x}`, [`Two rods are joined end to end. Find the value of $${v}$.`, `The whole bar is $${c + x}$ cm long. What is the value of $${v}$?`], ['Write an equation for the length of this bar. Then solve it.']),
                worked: undo(E, c + x, v), diagram: bar(shuffled(rng, [{ share: x, s: `${v} cm` }, { share: c, s: `${c} cm` }]), `${c + x} cm`),
            };
        },
        function twoAngles(rng) {
            const v = letter(rng), span = rc(rng, [90, 180, 180]), a = ri(rng, 20, span - 20), x = span - a, E = line(v, 1, a);
            if (!roomy([a, x], span)) return null;
            return {
                ...asked(rng, v, x, `${tex(E)} = ${span}`, [`The two angles make ${SPANS[span]}. Find the value of $${v}$.`, `What is the value of $${v}$ in this diagram?`], ['Write an equation for these two angles. Then solve it.']),
                worked: `${sumOf(span)}: ${undo(E, span, v)}`, diagram: angles(span, shuffled(rng, [{ a: x, s: v }, { a, s: String(a) }])),
            };
        },
        function bricks(rng) {
            const v = letter(rng), c = ri(rng, 3, 20), x = ri(rng, 3, 20), E = line(v, 1, c);
            return {
                ...asked(rng, v, x, `${tex(E)} = ${c + x}`, [`The top brick is the sum of the two below it. Find the value of $${v}$.`, `Each brick is the sum of the two bricks below it. What is $${v}$?`]),
                worked: undo(E, c + x, v), diagram: pyramid([[String(c + x)], shuffled(rng, [v, String(c)])]),
            };
        },
        back((rng, v, x) => {
            const c = ri(rng, 2, 15) * (rng() < 0.5 && x > 3 ? -1 : 1), out = x + c;
            return out > 0 && { steps: [op(c)], out, eq: `${v} ${signed(c)} = ${out}`, worked: undo(line(v, 1, c), out, v) };
        }, BACK.one),
    ],
    Medium: [
        scale([2, 3, 4, 5]),
        function pieces(rng) {
            const v = letter(rng), n = ri(rng, 3, 8), x = ri(rng, 3, 15), E = { [v]: n };
            return {
                ...asked(rng, v, x, `${tex(E)} = ${n * x}`, [`This bar has $${n}$ equal parts. Find the value of $${v}$.`, `A ribbon is cut into equal pieces, as shown. How long is each piece? Find $${v}$.`], ['Write a multiplication equation for the length of this bar. Then solve it.']),
                worked: undo(E, n * x, v), diagram: bar(range(n).map(() => ({ share: 1, s: `${v} cm` })), `${n * x} cm`),
            };
        },
        function round(rng) {
            const v = letter(rng), n = rc(rng, [3, 4, 5, 6, 8]), x = ri(rng, 3, 15), E = { [v]: n };
            return {
                ...asked(rng, v, x, `${tex(E)} = ${n * x}`, [`The perimeter of this ${SHAPES[n]} is $${n * x}$ cm. Find the value of $${v}$.`, `${aShape(n)} has a perimeter of $${n * x}$ cm. How long is each side? Find $${v}$.`]),
                worked: `All $${n}$ sides are equal: ${undo(E, n * x, v)}`, diagram: regular(n, `${v} cm`),
            };
        },
        function area(rng) {
            const v = letter(rng), k = ri(rng, 3, 12), x = ri(rng, 4, 16), E = { [v]: k }, d = rng() < 0.5 ? rectangle({ [v]: 1 }, { '': k }, { [v]: x }, cm) : rectangle({ '': k }, { [v]: 1 }, { [v]: x }, cm);
            return d && {
                ...asked(rng, v, x, `${tex(E)} = ${k * x}`, [`The area of this rectangle is $${k * x}$ cm². Find the value of $${v}$.`, `This rectangle covers $${k * x}$ cm². What is the value of $${v}$?`]),
                worked: `Area is length times width: ${undo(E, k * x, v)}`, diagram: d,
            };
        },
        function equalAngles(rng) {
            const v = letter(rng), [span, n] = rc(rng, [[90, 2], [90, 3], [180, 3], [180, 4], [180, 5], [180, 6], [360, 3], [360, 4], [360, 5], [360, 6], [360, 8]]), x = span / n, E = { [v]: n };
            return {
                ...asked(rng, v, x, `${tex(E)} = ${span}`, [`These $${n}$ equal angles make ${SPANS[span]}. Find the value of $${v}$.`, `All of these angles are equal. What is the value of $${v}$?`]),
                worked: `${sumOf(span)}: ${undo(E, span, v)}`, diagram: angles(span, range(n).map(() => ({ a: x, s: v }))),
            };
        },
        back((rng, v, x) => {
            const k = ri(rng, 2, 9), share = rng() < 0.4;
            return share ? { steps: [`÷ ${k}`], out: x, x: k * x, eq: `\\frac{${v}}{${k}} = ${x}`, worked: `$\\frac{${v}}{${k}} = ${x}$, so $${v} = ${x} \\times ${k} = ${k * x}$` }
                : { steps: [`× ${k}`], out: k * x, eq: `${k}${v} = ${k * x}`, worked: undo({ [v]: k }, k * x, v) };
        }, BACK.one),
    ],
    Hard: [
        function threeAngles(rng) {
            const v = letter(rng), k = shuffled(rng, rc(rng, [[1, 2, 3], [2, 3, 4], [2, 3, 5], [1, 2, 2], [3, 4, 5], [3, 4, 8], [2, 5, 5], [2, 2, 5], [3, 5, 7]])), n = k[0] + k[1] + k[2], x = 180 / n, E = { [v]: n }, a = k.map(m => m * x), top = Math.max(...a);
            const w = `The angles of a triangle add to $180$°. ${undo(E, 180, v)}`, d = triangleOf(a, k.map(m => say({ [v]: m })));
            if (rng() < 0.5) return { ...asked(rng, v, x, `${tex(E)} = 180`, [`The angles of this triangle are multiples of $${v}$. Find the value of $${v}$.`], ['Write an equation for the angles of this triangle in simplest form. Then solve it.']), worked: w, diagram: d };
            return { clue: rc(rng, ['Find the size of the largest angle in this triangle.', `Each angle of this triangle is a multiple of $${v}$. How big is the largest one?`]), ...degrees(top), worked: `${w}. The largest angle is $${Math.max(...k)} \\times ${x} = ${top}$°`, diagram: d };
        },
        function longerSide(rng) {
            const v = letter(rng), [a, b] = rc(rng, [[1, 2], [2, 3], [3, 4], [3, 5], [1, 3], [2, 5]]), x = ri(rng, 2, 9), n = 2 * (a + b), E = { [v]: n }, d = rectangle({ [v]: b }, { [v]: a }, { [v]: x }, cm);
            return d && {
                clue: rc(rng, [`The perimeter of this rectangle is $${n * x}$ cm. How long is its longer side?`, `It is $${n * x}$ cm around this rectangle. Find the length of the longer side.`]),
                ...number(b * x, ' cm'), worked: `Add all four sides: ${undo(E, n * x, v)}. The longer side is $${b} \\times ${x} = ${b * x}$ cm`, diagram: d,
            };
        },
        function height(rng) {
            const v = letter(rng), l = ri(rng, 4, 12), w = ri(rng, 3, 8), x = ri(rng, 3, 12), V = l * w * x, d = box({ '': l }, { '': w }, { [v]: 1 }, { [v]: x });
            if (!d) return null;
            return {
                clue: rc(rng, [`This box has a volume of $${V}$ cm³. All lengths are in centimetres. Find the value of $${v}$.`, `The box holds $${V}$ cm³, and its lengths are in centimetres. What is its height, $${v}$?`]),
                ...sol(v, x), worked: `Volume is length times width times height: $${l} \\times ${w} \\times ${v} = ${V}$. ${undo({ [v]: l * w }, V, v)}`, diagram: d,
            };
        },
        function halfOf(rng) {
            const v = letter(rng), b = 2 * ri(rng, 3, 9), x = ri(rng, 4, 14), A = b * x / 2;
            if (!wide([b, x], 2)) return null;
            return {
                clue: rc(rng, [`The area of this triangle is $${A}$ cm². Find the value of $${v}$.`, `This triangle covers $${A}$ cm². What is its height? Find $${v}$.`]),
                ...sol(v, x), worked: `Area is half the base times the height: $\\frac{1}{2} \\times ${b} \\times ${v} = ${A}$. ${undo({ [v]: b / 2 }, A, v)}`, diagram: triangle(b, x, [`${b} cm`, `${v} cm`]),
            };
        },
        function longestPart(rng) {
            const v = letter(rng), k = shuffled(rng, rc(rng, [[1, 2, 3], [1, 2, 4], [2, 3, 4], [2, 3, 5], [1, 3, 3]])), n = k[0] + k[1] + k[2], x = ri(rng, 3, 12), top = Math.max(...k);
            return {
                clue: rc(rng, ['Find the length of the longest part of this bar.', `A $${n * x}$ cm rod is cut into the three pieces shown. How long is the longest piece?`]),
                ...number(top * x, ' cm'), worked: `Add the three parts: ${undo({ [v]: n }, n * x, v)}. The longest part is $${top} \\times ${x} = ${top * x}$ cm`,
                diagram: bar(k.map(m => ({ share: m, s: `${say({ [v]: m })} cm` })), `${n * x} cm`),
            };
        },
        back((rng, v, x) => {
            const neg = rng() < 0.5 ? -x : x, k = -ri(rng, 2, 9);
            return rng() < 0.6 ? { steps: [`× (${minus(k)})`], out: k * neg, x: neg, eq: '', worked: undo({ [v]: k }, k * neg, v) }
                : { steps: [`÷ (${minus(k)})`], out: neg, x: k * neg, eq: '', worked: `$${v} \\div (${k}) = ${neg}$, so $${v} = ${neg} \\times (${k}) = ${k * neg}$` };
        }, BACK.negative),
    ],
};

// ── Two steps ────────────────────────────────────────────────────────────────
/** Three or four expressions whose values at x add up to `target`; a constant part makes up the difference. */
const adding = (rng, v, x, coefs, target, lowest = 2) => {
    const list = coefs.map(k => line(v, k, k ? 5 * ri(rng, -4, 6) : 0)), i = ri(rng, 0, list.length - 1);
    list[i][''] = 0;
    list[i][''] = target - list.reduce((t, E) => t + worth(E, { [v]: x }), 0);
    return list.every(E => worth(E, { [v]: x }) >= lowest && Math.abs(E['']) <= 60) ? list : null;
};
const twoStep = {
    Easy: [
        scale([2, 3, 4], [2, 15]),
        function rods(rng) {
            const v = letter(rng), n = ri(rng, 2, 5), c = ri(rng, 3, 15), x = ri(rng, 3, 12), E = line(v, n, c), T = n * x + c;
            if (!wide([c, x], 2.5) || c === x) return null;
            const parts = range(n).map(() => ({ share: x, s: `${v} cm` })), rest = { share: c, s: `${c} cm` };
            return {
                ...asked(rng, v, x, `${tex(E)} = ${T}`, [`A $${T}$ cm strip is cut into $${n}$ equal pieces with $${c}$ cm left over. Find the value of $${v}$.`, `The whole bar is $${T}$ cm long. Use its parts to find the value of $${v}$.`], ['Write an equation for the total length of this bar. Then solve it.']),
                worked: undo(E, T, v), diagram: bar(rng() < 0.7 ? [...parts, rest] : [rest, ...parts], `${T} cm`),
            };
        },
        function isosceles(rng) {
            const v = letter(rng), c = ri(rng, 4, 15), x = ri(rng, 5, 15), E = line(v, 2, c), T = 2 * x + c, d = polygon([{ '': c }, { [v]: 1 }, { [v]: 1 }], { [v]: x }, { name: cm, equal: [1, 2] });
            if (!d) return null;
            d.sides = d.sides.filter(s => s.i !== 2);
            return {
                ...asked(rng, v, x, `${tex(E)} = ${T}`, [`The marked sides of this triangle are equal, and its perimeter is $${T}$ cm. Find the value of $${v}$.`, `This isosceles triangle has a perimeter of $${T}$ cm. What is the value of $${v}$?`]),
                worked: `The marked sides are both $${v}$ cm: ${undo(E, T, v)}`, diagram: d,
            };
        },
        function around(rng) {
            const v = letter(rng), c = ri(rng, 3, 14), x = ri(rng, 3, 16), E = line(v, 2, 2 * c), T = 2 * (x + c), d = rectangle({ [v]: 1 }, { '': c }, { [v]: x }, cm);
            return d && {
                ...asked(rng, v, x, `${tex(E)} = ${T}`, [`The perimeter of this rectangle is $${T}$ cm. Find the value of $${v}$.`, `It is $${T}$ cm around this rectangle. What is the value of $${v}$?`]),
                worked: `There are two sides of each length: ${undo(E, T, v)}`, diagram: d,
            };
        },
        back((rng, v, x) => {
            const k = ri(rng, 2, 6), c = ri(rng, 1, 12) * (rng() < 0.4 ? -1 : 1), out = k * x + c;
            return out > 0 && { steps: [`× ${k}`, op(c)], out, eq: `${tex(line(v, k, c))} = ${out}`, worked: undo(line(v, k, c), out, v) };
        }, BACK.two),
    ],
    Medium: [
        function anglePair(rng) {
            const v = letter(rng), span = rc(rng, [90, 180, 180]), k = rc(rng, [2, 3, 4, 5]), a = 5 * ri(rng, 4, 26), b = 5 * ri(rng, -6, 8), x = (span - a - b) / k, E = line(v, k, b), S = plus(E, { '': a });
            if (!Number.isInteger(x) || x < 5 || !b || !S[''] || !roomy([a, span - a], span) || (span === 180 && span - a < 40)) return null;
            return {
                ...asked(rng, v, x, `${tex(S)} = ${span}`, [`These two angles make ${SPANS[span]}. What is $${v}$?`, `Add the two angles in this diagram, then find the value of $${v}$.`], [`The angles make ${SPANS[span]}. Write an equation in simplest form and solve it.`]),
                worked: `${sumOf(span)}: ${undo(S, span, v)}`, diagram: angles(span, shuffled(rng, [{ a: span - a, s: turn(E) }, { a, s: String(a) }])),
            };
        },
        function baseAngles(rng) {
            const v = letter(rng), a = 2 * ri(rng, 12, 60), x = (180 - a) / 2, E = line(v, 2, a);
            if (x < 28 || x === a) return null;
            return {
                ...asked(rng, v, x, `${tex(E)} = 180`, [`Two angles of this triangle are equal. Find the value of $${v}$.`, `This is an isosceles triangle. What size, $${v}$°, are its equal angles?`], ['Write an equation for the angles of this isosceles triangle. Then solve it.']),
                worked: `The angles of a triangle add to $180$°. ${undo(E, 180, v)}`, diagram: triangleOf([x, x, a], [v, v, String(a)]),
            };
        },
        function threeSides(rng) {
            const v = letter(rng), [b, c] = [ri(rng, 1, 6), ri(rng, 2, 9)], x = ri(rng, 5, 14), list = shuffled(rng, [line(v, 1, 0), line(v, 1, b), line(v, 1, c)]), E = plus(...list), T = worth(E, { [v]: x }), d = b !== c && polygon(list, { [v]: x }, { name: cm });
            return d && {
                ...asked(rng, v, x, `${tex(E)} = ${T}`, [`The perimeter of this triangle is $${T}$ cm. Find the value of $${v}$.`, `The three sides of this triangle add to $${T}$ cm. What is $${v}$?`], [`This triangle has a perimeter of $${T}$ cm. Write an equation in simplest form and solve it.`]),
                worked: `Add the sides: ${undo(E, T, v)}`, diagram: d,
            };
        },
        function uneven(rng) {
            const v = letter(rng), n = rc(rng, [2, 3]), c = ri(rng, 2, 9), x = ri(rng, 4, 14), E = line(v, n, c), T = n * x + c;
            return {
                ...asked(rng, v, x, `${tex(E)} = ${T}`, [`One part of this $${T}$ cm bar is $${c}$ cm longer than ${n === 2 ? 'the other' : 'each of the others'}. Find the value of $${v}$.`], ['Add the parts of this bar to write an equation. Then solve it.']),
                worked: `Add the parts: ${undo(E, T, v)}`, diagram: bar(shuffled(rng, range(n).map(i => (i ? line(v, 1, 0) : line(v, 1, c)))).map(P => ({ share: worth(P, { [v]: x }), s: cm(P) })), `${T} cm`),
            };
        },
        function tower(rng) {
            const v = letter(rng), x = ri(rng, 3, 15), [a, b] = [ri(rng, 2, 15), ri(rng, 2, 15)], E = line(v, 2, a + b), T = 2 * x + a + b;
            return {
                ...asked(rng, v, x, `${tex(E)} = ${T}`, [`Each brick is the sum of the two bricks below it. Fill in the middle row, then find $${v}$.`, `In this tower, every brick is the sum of the two below it. What is the value of $${v}$?`]),
                worked: `The middle bricks are $${v} + ${a}$ and $${v} + ${b}$. ${undo(E, T, v)}`, diagram: pyramid([[String(T)], [null, null], [String(a), v, String(b)]]),
            };
        },
        back((rng, v, x) => {
            const k = ri(rng, 2, 6), c = ri(rng, 1, 12) * (rng() < 0.4 && x > 3 ? -1 : 1), out = x + c;
            return out > 0 && { steps: [`÷ ${k}`, op(c)], out, x: k * x, eq: `\\frac{${v}}{${k}} ${signed(c)} = ${out}`, worked: `$\\frac{${v}}{${k}} ${signed(c)} = ${out}$, so $\\frac{${v}}{${k}} = ${x}$ and $${v} = ${x} \\times ${k} = ${k * x}$` };
        }, BACK.two),
    ],
    Hard: [
        function longestSide(rng) {
            const v = letter(rng), x = ri(rng, 3, 9), n = rc(rng, [3, 4]), list = shuffled(rng, rc(rng, [[1, 1, 2, 1], [1, 2, 2, 1], [1, 2, 3, 0]])).slice(0, n).map(k => line(v, k, k ? ri(rng, -4, 9) : ri(rng, 5, 18)));
            const E = plus(...list), at = { [v]: x }, len = list.map(L => worth(L, at)), T = worth(E, at), top = Math.max(...len);
            if (Math.min(...len) < 3 || !E[''] || E[v] < 3 || len.filter(l => l === top).length > 1) return null;
            const d = polygon(list, at, { name: cm });
            return d && {
                clue: rc(rng, [`The perimeter of this shape is $${T}$ cm. How long is its longest side?`, `It is $${T}$ cm around this shape. Find the length of the longest side.`]),
                ...number(top, ' cm'), worked: `Add the sides: ${undo(E, T, v)}. The longest side is $${sized(list[len.indexOf(top)], top)}$ cm`, diagram: d,
            };
        },
        function anglesOfTriangle(rng) {
            const v = letter(rng), k = shuffled(rng, rc(rng, [[1, 1, 2], [1, 2, 3], [1, 2, 2], [2, 3, 1], [1, 1, 0], [2, 3, 0]])), x = ri(rng, 15, 60), list = adding(rng, v, x, k, 180, 25);
            if (!list || list.filter(E => E['']).length < 2) return null;
            const E = plus(...list), at = { [v]: x }, a = list.map(L => worth(L, at)), big = rng() < 0.5, top = Math[big ? 'max' : 'min'](...a), i = a.indexOf(top);
            if (a.filter(s => s === top).length > 1 || !list[i][v] || Math.max(...a) > 120 || !E['']) return null;
            return {
                clue: rc(rng, [`Find the size of the ${big ? 'largest' : 'smallest'} angle in this triangle.`, `Use the angle sum of a triangle to find its ${big ? 'largest' : 'smallest'} angle.`]),
                ...degrees(top), worked: `The angles add to $180$°. ${undo(E, 180, v)}. The angle is $${sized(list[i], top)}$°`,
                diagram: triangleOf(a, list.map(turn)),
            };
        },
        function anglesOfQuad(rng) {
            const v = letter(rng), k = shuffled(rng, rc(rng, [[1, 1, 1, 0], [1, 2, 1, 0], [2, 1, 1, 1], [1, 2, 2, 0]])), x = ri(rng, 20, 90), list = adding(rng, v, x, k, 360, 50);
            if (!list || list.filter(E => E['']).length < 2) return null;
            const E = plus(...list), a = list.map(L => worth(L, { [v]: x })), top = Math.max(...a), i = a.indexOf(top);
            if (a.filter(s => s === top).length > 1 || !list[i][v] || top > 140 || !E['']) return null;
            return {
                clue: rc(rng, ['Find the size of the largest angle in this quadrilateral.', 'Use the angle sum of a quadrilateral to find its largest angle.']),
                ...degrees(top), worked: `The angles of a quadrilateral add to $360$°. ${undo(E, 360, v)}. The largest angle is $${sized(list[i], top)}$°`,
                diagram: { type: 'quad-angles', essential: true, angles: a, labels: list.map(turn) },
            };
        },
        function areaFrom(rng) {
            const v = letter(rng), x = ri(rng, 2, 9), W = line(v, rc(rng, [1, 2, 3]), ri(rng, -3, 9)), H = line(v, rc(rng, [0, 1]), ri(rng, 1, 9)), at = { [v]: x }, E = by(plus(W, H), 2), T = worth(E, at), [w, h] = [worth(W, at), worth(H, at)];
            const d = w > h && h > 2 && W[''] && E[''] && rectangle(W, H, at, cm);
            return d && {
                clue: rc(rng, [`The perimeter of this rectangle is $${T}$ cm. Find its area.`, `It is $${T}$ cm around this rectangle. What is its area?`]),
                ...number(w * h, ' cm²'), worked: `Add all four sides: ${undo(E, T, v)}. The sides are $${w}$ cm and $${h}$ cm, so the area is $${w} \\times ${h} = ${w * h}$ cm²`, diagram: d,
            };
        },
        back((rng, v, x) => {
            const k = -ri(rng, 2, 6), c = ri(rng, 1, 12) * (rng() < 0.4 ? -1 : 1), n = rng() < 0.4 ? -x : x, out = k * n + c;
            return { steps: [`× (${minus(k)})`, op(c)], out, x: n, eq: '', worked: undo(line(v, k, c), out, v) };
        }, BACK.negative),
    ],
};

// ── Brackets ─────────────────────────────────────────────────────────────────
/** k(x + b) = R from a drawing; `at` is the solution. */
const bracketed = (rng, sign, kLow = 2, kHigh = 6, v = letter(rng)) => {
    const k = ri(rng, kLow, kHigh), x = ri(rng, 3, 14), b = sign * ri(rng, 1, 9), E = line(v, 1, b), side = x + b;
    return side >= 3 ? { v, k, x, b, E, side, at: { [v]: x }, R: k * side, eq: `${product(k, E)} = ${k * side}`, worked: undoBracket(k, E, k * side, v) } : null;
};
const BR = '{{constraint:brackets}}';
const strip = (sign, words) => (rng) => {
    const s = bracketed(rng, sign, 3, 9), d = s && rectangle(s.E, { '': s.k }, s.at, cm);
    return d && { ...asked(rng, s.v, s.x, s.eq, words.finds(s), words.forms(s)), worked: `Area is length times width: ${s.worked}`, diagram: d };
};
const brackets = {
    Easy: [
        strip(1, { finds: ({ v, R }) => [`The area of this rectangle is $${R}$ cm². Find the value of $${v}$.`, `This rectangle covers $${R}$ cm². What is the value of $${v}$?`], forms: ({ R }) => [`This rectangle has an area of $${R}$ cm². Write an equation with ${BR} and solve it.`] }),
        function sameBoxes(rng) {
            const s = bracketed(rng, 1, 2, 3);
            return s && {
                ...asked(rng, s.v, s.x, s.eq, [`The $${s.k}$ boxes on this balanced scale are the same. Find the value of $${s.v}$.`], [`Write an equation with ${BR} for this balanced scale. Then solve it.`]),
                worked: s.worked, diagram: scales(range(s.k).map(() => say(s.E)), [s.R]),
            };
        },
        function regularShape(rng) {
            const s = bracketed(rng, 1, 3, 6);
            return s && {
                ...asked(rng, s.v, s.x, s.eq, [`The perimeter of this ${SHAPES[s.k]} is $${s.R}$ cm. Find the value of $${s.v}$.`, `All sides of this shape are equal, and it is $${s.R}$ cm around. What is $${s.v}$?`]),
                worked: `All $${s.k}$ sides are equal: ${s.worked}`, diagram: regular(s.k, cm(s.E)),
            };
        },
        function equalParts(rng) {
            const s = bracketed(rng, 1, 2, 4);
            return s && {
                ...asked(rng, s.v, s.x, s.eq, [`This $${s.R}$ cm bar is cut into $${s.k}$ equal parts. Find the value of $${s.v}$.`, `Each part of this bar has the same length. What is the value of $${s.v}$?`]),
                worked: s.worked, diagram: bar(range(s.k).map(() => ({ share: 1, s: cm(s.E) })), `${s.R} cm`),
            };
        },
        back((rng, v) => {
            const s = bracketed(rng, 1, 2, 9, v);
            return s && { steps: [op(s.b), `× ${s.k}`], out: s.R, x: s.x, eq: s.eq, worked: s.worked };
        }, BACK.two),
    ],
    Medium: [
        strip(-1, { finds: ({ v, R }) => [`This rectangle has an area of $${R}$ cm². Form an equation in your working to find $${v}$.`, `One side of this rectangle is a difference. Its area is $${R}$ cm². Find $${v}$.`], forms: () => [] }),
        function equalAngles(rng) {
            const v = letter(rng), [span, n] = rc(rng, [[90, 2], [180, 2], [180, 3], [180, 4], [360, 3], [360, 4], [360, 5]]), side = span / n, b = 5 * ri(rng, -8, 8), x = side - b, E = line(v, 1, b);
            if (!b || x < 5) return null;
            return {
                ...asked(rng, v, x, `${product(n, E)} = ${span}`, [`The $${n}$ equal angles make ${SPANS[span]}. What is $${v}$?`, `Each of these angles is the same size. Find the value of $${v}$.`]),
                worked: `${sumOf(span)}: ${undoBracket(n, E, span, v)}`, diagram: angles(span, range(n).map(() => ({ a: side, s: turn(E) }))),
            };
        },
        function halfway(rng) {
            const v = letter(rng), c = ri(rng, 3, 14), x = ri(rng, 3, 16), R = 2 * (x + c), E = line(v, 1, c), d = rectangle({ [v]: 1 }, { '': c }, { [v]: x }, cm);
            return d && {
                ...asked(rng, v, x, `${product(2, E)} = ${R}`, [`The perimeter of this rectangle is $${R}$ cm. One length and one width make half of it. What is $${v}$?`], [`The perimeter of this rectangle is $${R}$ cm. Write an equation with ${BR} and solve it.`]),
                worked: undoBracket(2, E, R, v), diagram: d,
            };
        },
        function halfOf(rng) {
            const s = bracketed(rng, rng() < 0.5 ? 1 : -1, 2, 7);
            if (!s || !wide([2 * s.k, s.side], 1.8)) return null;
            return {
                ...asked(rng, s.v, s.x, s.eq, [`The area of this triangle is $${s.R}$ cm². Find the value of $${s.v}$.`, `This triangle covers $${s.R}$ cm². Use half the base to find $${s.v}$.`]),
                worked: `Area is half the base times the height: ${s.worked}`, diagram: triangle(2 * s.k, s.side, [`${2 * s.k} cm`, cm(s.E)]),
            };
        },
        back((rng, v) => {
            const s = bracketed(rng, -1, 2, 9, v);
            return s && { steps: [op(s.b), `× ${s.k}`], out: s.R, x: s.x, eq: s.eq, worked: s.worked };
        }, { finds: (v, out) => [`The first step of this machine subtracts. Work backwards to find $${v}$.`, `What number, $${v}$, goes in for $${out}$ to come out?`], forms: [`Write an equation with ${BR} for this machine. Then solve it.`] }),
    ],
    Hard4: [
        function boxHeight(rng) {
            const s = bracketed(rng, rng() < 0.5 ? 1 : -1), l = ri(rng, 4, 10), w = ri(rng, 3, 7);
            if (!s) return null;
            const V = l * w * s.side, d = box({ '': l }, { '': w }, s.E, s.at);
            return d && {
                clue: rc(rng, [`This box holds $${V}$ cm³. Its lengths are in centimetres. Find the value of $${s.v}$.`, `The volume of this box is $${V}$ cm³, with every length in centimetres. What is $${s.v}$?`]),
                ...sol(s.v, s.x), worked: `Volume is length times width times height: ${undoBracket(l * w, s.E, V, s.v)}`, diagram: d,
            };
        },
        function trapezium(rng) {
            const v = letter(rng), h = 2 * ri(rng, 2, 6), a = ri(rng, 4, 12), x = ri(rng, 5, 18), E = line(v, 1, a), A = h / 2 * (x + a), lean = Math.abs(x - a) * 0.35;
            if (Math.abs(x - a) < 2 || !wide([x, a, h], 2.6)) return null;
            const [p, q] = x > a ? [x, a] : [a, x], [sp, sq] = x > a ? [v, String(a)] : [String(a), v], pts = [[0, 0], [p, 0], [lean + q, h], [lean, h]];
            return {
                clue: rc(rng, [`The area of this trapezium is $${A}$ cm². Find the value of $${v}$.`, `This trapezium covers $${A}$ cm². What is the value of $${v}$?`]),
                ...sol(v, x), worked: `Area is half the height times the sum of the parallel sides: ${undoBracket(h / 2, E, A, v)}`,
                diagram: given({ type: 'compound', essential: true, pts, sides: [{ i: 0, s: `${sp} cm` }, { i: 2, s: `${sq} cm` }], lines: [{ a: [lean, h], b: [lean, 0], s: `${h} cm`, dash: true, square: [p, 0] }] }),
            };
        },
        function slanted(rng) {
            const v = letter(rng), a = ri(rng, 3, 12), b = ri(rng, 1, 9), x = ri(rng, 3, 14), W = line(v, 1, b), E = line(v, 1, a + b), T = 2 * (x + a + b);
            if (!wide([x + b, a], 2.6) || x + b === a) return null;
            return {
                clue: rc(rng, [`The perimeter of this parallelogram is $${T}$ cm. Find the value of $${v}$.`, `It is $${T}$ cm around this parallelogram. What is $${v}$?`]),
                ...sol(v, x), worked: `Opposite sides are equal, so the perimeter is twice the sum of these two: ${undoBracket(2, E, T, v)}`, diagram: given(leaning(x + b, a, '', { names: { 0: cm(W), 1: `${a} cm` } })),
            };
        },
        back((rng, v) => {
            const s = bracketed(rng, rng() < 0.6 ? 1 : -1, 2, 6, v);
            return s && { steps: [op(s.b), `× (−${s.k})`], out: -s.R, x: s.x, eq: '', worked: undoBracket(-s.k, s.E, -s.R, s.v) };
        }, BACK.negative),
    ],
    Hard5: [
        function crossing(rng) {
            const v = letter(rng), k = rc(rng, [2, 3, 4]), m = ri(rng, 1, 6), x = ri(rng, 6, 40), b = ri(rng, -8, 15), a = k * (x + b), c = a - m * x, L = line(v, k, k * b), S = line(v, m, c);
            if (m === k || !b || !c || Math.abs(c) > 60 || a < 35 || a > 145) return null;
            const inner = line(v, 1, b), w = (`Vertically opposite angles are equal: $${product(k, inner)} = ${tex(S)}$. Expand: ${collect(L, S, v)}`);
            return {
                clue: rc(rng, [`Two straight lines cross. Find the value of $${v}$.`, `Form an equation from these vertically opposite angles, then find the value of $${v}$.`]),
                ...sol(v, x), worked: w, diagram: { type: 'vertically-opposite', essential: true, a, labels: shuffled(rng, [`${k}(${say(inner)})`, turn(S)]) },
            };
        },
        function twoFloors(rng) {
            const v = letter(rng), [p, q] = [ri(rng, 2, 7), ri(rng, 2, 7)], c = ri(rng, 2, 9), x = ri(rng, 3, 12), E = line(v, p + q, q * c), A = worth(E, { [v]: x });
            if (!wide([x, c, p + q], 3) || !wide([p, q], 2.5)) return null;
            // two rectangles, one on the other: x wide and p high, on top of (x + c) wide and q high
            const pts = [[0, 0], [x + c, 0], [x + c, q], [x, q], [x, p + q], [0, p + q]];
            return {
                clue: rc(rng, [`The two rectangles have a total area of $${A}$ cm². Find the value of $${v}$.`, `The area of this L-shape is $${A}$ cm². What is $${v}$?`]),
                ...sol(v, x), worked: `$${product(q, line(v, 1, c))} + ${p}${v} = ${A}$. Expand: ${undo(E, A, v)}`,
                diagram: given({ type: 'compound', essential: true, pts, splits: [[[0, q], [x, q]]], sides: [{ i: 0, s: cm(line(v, 1, c)) }, { i: 1, s: `${q} cm` }, { i: 3, s: `${p} cm` }, { i: 4, s: `${v} cm` }] }),
            };
        },
        function bothPans(rng) {
            const v = letter(rng), k = rc(rng, [2, 3]), m = ri(rng, 1, 4), b = ri(rng, 1, 8), x = ri(rng, 2, 12), E = line(v, 1, b), c = k * (x + b) - m * x;
            if (m === k || c < 1) return null;
            return {
                clue: rc(rng, [`The scale is balanced. Expand the brackets, then find the value of $${v}$.`, `The boxes on the left of this balanced scale are the same. What is $${v}$?`]),
                ...sol(v, x), worked: `$${product(k, E)} = ${tex(line(v, m, c))}$. Expand: ${collect(line(v, k, k * b), line(v, m, c), v)}`, diagram: scales(range(k).map(() => say(E)), [...range(m).map(() => v), c]),
            };
        },
        function regularBoth(rng) {
            const v = letter(rng), n = rc(rng, [3, 4, 5, 6]), a = rc(rng, [2, 3]), b = ri(rng, -5, 9), x = ri(rng, 3, 12), E = line(v, a, b), side = a * x + b;
            if (!b || side < 3) return null;
            return {
                clue: rc(rng, [`All sides of this ${SHAPES[n]} are equal. It is $${n * side}$ cm around. Find $${v}$.`, `The perimeter of this ${SHAPES[n]} is $${n * side}$ cm. Solve an equation with ${BR} to find $${v}$.`]),
                ...sol(v, x), worked: `$${product(n, E)} = ${n * side}$. Divide by $${n}$: ${undo(E, side, v)}`, diagram: regular(n, cm(E)),
            };
        },
    ],
};

// ── The letter on both sides (Stage 5) ───────────────────────────────────────
/** Two different expressions that are equal at a whole number, their value in [low, high]. */
const equalPair = (rng, { k = [1, 2, 3, 4, 5], x: [x0, x1], b = 9, low, high, least = 1 }) => {
    const v = letter(rng), x = ri(rng, x0, x1), p = rc(rng, k), q = rc(rng, k), c = ri(rng, -b, b), A = line(v, p, c), size = p * x + c, B = line(v, q, size - q * x);
    return p !== q && size >= low && size <= high && Math.abs(B['']) <= (b > 10 ? 45 : 20) && (c || B['']) && p + q >= least ? { v, x, A, B, size, at: { [v]: x } } : null;
};
const bothSides = {
    Easy: [
        function bothPans(rng) {
            const v = letter(rng), k = ri(rng, 2, 5), m = ri(rng, 1, k - 1), x = ri(rng, 2, 12), b = ri(rng, 0, 9), c = (k - m) * x + b, A = line(v, k, b), B = line(v, m, c);
            return {
                ...asked(rng, v, x, `${tex(A)} = ${tex(B)}`, [`There are boxes on both sides of this balanced scale. Find the value of $${v}$.`, `Take the same number of boxes from each side of this balanced scale to find $${v}$.`], ['Write an equation for this scale, with the pronumeral on both sides. Then solve it.']),
                worked: collect(A, B, v), diagram: scales([...range(k).map(() => v), ...(b ? [b] : [])], [...range(m).map(() => v), c]),
            };
        },
        function oppositeSides(rng) {
            const s = equalPair(rng, { k: [1, 2, 3], x: [3, 12], low: 6, high: 30 });
            if (!s || !(s.A[''] >= 0 && s.B[''] >= 0)) return null;
            const h = Math.round(s.size * rc(rng, [0.4, 0.5, 0.6])), d = straight('R', { W: s.size, H: h }, '', [0, 2], { 0: cm(s.A), 2: cm(s.B) });
            return {
                ...asked(rng, s.v, s.x, `${tex(s.A)} = ${tex(s.B)}`, [`Opposite sides of a rectangle are equal. Find the value of $${s.v}$.`, `This shape is a rectangle. What is the value of $${s.v}$?`], ['Use the opposite sides of this rectangle to write an equation. Then solve it.']),
                worked: `Opposite sides are equal: ${collect(s.A, s.B, s.v)}`, diagram: given(d),
            };
        },
        function crossing(rng) {
            const s = equalPair(rng, { k: [1, 2, 3, 4], x: [10, 45], b: 12, low: 30, high: 150 });
            if (!s || !(s.A[''] >= 0 && s.B[''] >= 0)) return null;
            return {
                ...asked(rng, s.v, s.x, `${tex(s.A)} = ${tex(s.B)}`, [`Vertically opposite angles are equal. Find the value of $${s.v}$.`, `Two straight lines cross. What is the value of $${s.v}$?`]),
                worked: `Vertically opposite angles are equal: ${collect(s.A, s.B, s.v)}`, diagram: { type: 'vertically-opposite', essential: true, a: s.size, labels: [turn(s.A), turn(s.B)] },
            };
        },
    ],
    Medium: [
        function equalSides(rng) {
            const s = equalPair(rng, { k: [1, 2, 3, 4], x: [3, 12], low: 7, high: 30 }), c = s && Math.round(s.size * rc(rng, [0.7, 0.9, 1.2, 1.4])), d = s && c !== s.size && polygon([{ '': c }, s.A, s.B], s.at, { name: cm, equal: [1, 2] });
            return d && {
                ...asked(rng, s.v, s.x, `${tex(s.A)} = ${tex(s.B)}`, [`The marked sides of this triangle are equal. Find the value of $${s.v}$.`, `This triangle is isosceles. What is the value of $${s.v}$?`]),
                worked: `The marked sides are equal: ${collect(s.A, s.B, s.v)}`, diagram: d,
            };
        },
        function parallel(rng) {
            const s = equalPair(rng, { x: [6, 40], b: 25, low: 35, high: 145 }), kind = rc(rng, ['alternate', 'corresponding']);
            return s && {
                ...asked(rng, s.v, s.x, `${tex(s.A)} = ${tex(s.B)}`, [`The two horizontal lines are parallel. Find the value of $${s.v}$.`, `A transversal crosses two parallel lines. Use the two marked angles to find $${s.v}$.`]),
                worked: `${kind === 'alternate' ? 'Alternate' : 'Corresponding'} angles are equal: ${collect(s.A, s.B, s.v)}`,
                diagram: { type: 'parallel-transversal', essential: true, a: s.size, angleType: kind, labels: [`${turn(s.A)}°`, `${turn(s.B)}°`] },
            };
        },
        function slanted(rng) {
            const s = equalPair(rng, { k: [1, 2, 3, 4], x: [10, 45], b: 25, low: 40, high: 140 });
            if (!s || Math.abs(s.size - 90) < 15) return null;
            const o = 180 - s.size;
            return {
                ...asked(rng, s.v, s.x, `${tex(s.A)} = ${tex(s.B)}`, [`Opposite angles of a parallelogram are equal. Find the value of $${s.v}$.`, `This shape is a parallelogram. Use its two marked angles to find $${s.v}$.`]),
                worked: `Opposite angles are equal: ${collect(s.A, s.B, s.v)}`, diagram: { type: 'quad-angles', essential: true, angles: [s.size, o, s.size, o], labels: [turn(s.A), null, turn(s.B), null] },
            };
        },
    ],
    Hard: [
        function round(rng) {
            const s = equalPair(rng, { k: [1, 2, 3, 4], x: [3, 12], low: 8, high: 30 });
            if (!s) return null;
            const H = line(s.v, rc(rng, [0, 1]), ri(rng, 1, 9)), h = worth(H, s.at), area = rng() < 0.5;
            if (!(h >= 0.35 * s.size && h <= 0.8 * s.size)) return null;
            return {
                clue: rc(rng, area ? ['Find the area of this rectangle.', 'The opposite sides of this rectangle are equal. What is its area?'] : ['Find the perimeter of this rectangle.', 'The opposite sides of this rectangle are equal. How far is it around the shape?']),
                ...(area ? number(s.size * h, ' cm²') : number(2 * (s.size + h), ' cm')),
                worked: `${collect(s.A, s.B, s.v)}. The sides are $${s.size}$ cm and $${h}$ cm, and ${area ? `$${s.size} \\times ${h} = ${s.size * h}$ cm²` : `$2 \\times (${s.size} + ${h}) = ${2 * (s.size + h)}$ cm`}`,
                diagram: given(straight('R', { W: s.size, H: h }, '', [0, 1, 2], { 0: cm(s.A), 1: cm(H), 2: cm(s.B) })),
            };
        },
        function apex(rng) {
            const s = equalPair(rng, { k: [1, 2, 3, 4], x: [8, 40], b: 25, low: 30, high: 72 });
            if (!s || s.size === 60) return null;
            const top = 180 - 2 * s.size;
            return {
                clue: rc(rng, ['The two angles on the base of this isosceles triangle are equal. Find the angle marked ?.', 'The base angles of this triangle are equal. How big is the third angle?']),
                ...degrees(top), worked: `${collect(s.A, s.B, s.v)}. Each base angle is $${s.size}$°, so the third angle is $180 - 2 \\times ${s.size} = ${top}$°`,
                diagram: triangleOf([s.size, s.size, top], [turn(s.A), turn(s.B), '?']),
            };
        },
        function parallel(rng) {
            const s = equalPair(rng, { x: [6, 40], b: 25, low: 35, high: 145 }), kind = rc(rng, ['alternate', 'corresponding']);
            if (!s || s.size === 90) return null;
            const big = Math.max(s.size, 180 - s.size), sharp = rng() < 0.5, out = sharp ? 180 - big : big;
            return {
                clue: rc(rng, [`A transversal crosses these two parallel lines. Find the size of each ${sharp ? 'acute' : 'obtuse'} angle it makes.`, `The horizontal lines are parallel. How big are the ${sharp ? 'acute' : 'obtuse'} angles in this diagram?`]),
                ...degrees(out), worked: `${kind === 'alternate' ? 'Alternate' : 'Corresponding'} angles are equal: ${collect(s.A, s.B, s.v)}. The marked angles are $${s.size}$°${out === s.size ? '' : `, so the others are $180 - ${s.size} = ${out}$°`}`,
                diagram: { type: 'parallel-transversal', essential: true, a: s.size, angleType: kind, labels: [`${turn(s.A)}°`, `${turn(s.B)}°`] },
            };
        },
        function meetLater(rng) {
            const [name, xTitle, yTitle, unit, what] = rc(rng, [
                [['Tank A', 'Tank B'], 'Time (min)', 'Water (L)', ' minutes', ['Two tanks are being filled at steady rates.', 'the same amount of water']],
                [['Plan A', 'Plan B'], 'Months', 'Cost ($)', ' months', ['The graph shows the total cost of two phone plans.', 'the same total cost']],
                [['Ava', 'Ben'], 'Weeks', 'Savings ($)', ' weeks', ['Ava and Ben save the same amount every week.', 'equal savings']],
            ]);
            const [a, b] = [10 * ri(rng, 4, 9), 10 * ri(rng, 0, 2)], [p, q] = [rc(rng, [5, 10, 15]), rc(rng, [15, 20, 25, 30])], x = (a - b) / (q - p), seen = 4;
            if (!(Number.isInteger(x) && x > seen + 1 && x <= 16)) return null;
            const yMax = Math.ceil((a + p * seen + 10) / 20) * 20;
            if (b + q * seen > a + p * seen - 8) return null;
            return {
                clue: `${what[0]} If the lines continue, when will they have ${what[1]}?`,
                ...number(x, unit), worked: `After $n$${unit}, the amounts are $${tex(line('n', p, a))}$ and $${tex(line('n', q, b))}$. ${collect(line('n', p, a), line('n', q, b), 'n')}`,
                diagram: { type: 'distance-time', essential: true, xMax: seen, yMax, xStep: 1, yStep: yMax > 80 ? 20 : 10, xTitle, yTitle, name: name[0], pts: [[0, a], [seen, a + p * seen]], other: { name: name[1], pts: [[0, b], [seen, b + q * seen]] } },
            };
        },
    ],
};

// ── Fractions ────────────────────────────────────────────────────────────────
const over = (top, n) => `\\frac{${top}}{${n}}`;
const fractions = {
    Easy: [
        function halfPan(rng) {
            const v = letter(rng), n = ri(rng, 2, 6), t = ri(rng, 2, 12), c = ri(rng, 2, 12), R = t + c;
            return {
                ...asked(rng, v, n * t, `${over(v, n)} + ${c} = ${R}`, [`The box on this balanced scale holds $${over(v, n)}$. Find the value of $${v}$.`], ['Write an equation with a fraction for this balanced scale. Then solve it.']),
                worked: `$${over(v, n)} + ${c} = ${R}$, so $${over(v, n)} = ${t}$ and $${v} = ${n} \\times ${t} = ${n * t}$`, diagram: scales([`${v}/${n}`, c], [R]),
            };
        },
        function rods(rng) {
            const v = letter(rng), n = ri(rng, 2, 6), t = ri(rng, 4, 12), c = ri(rng, 4, 12), R = t + c;
            if (!wide([t, c], 2.4)) return null;
            return {
                ...asked(rng, v, n * t, `${over(v, n)} + ${c} = ${R}`, [`The length of one part of this bar is written as a fraction. Find the value of $${v}$.`, `This bar is $${R}$ cm long. What is the value of $${v}$?`], ['Write an equation with a fraction for this bar. Then solve it.']),
                worked: `$${over(v, n)} + ${c} = ${R}$, so $${over(v, n)} = ${t}$ and $${v} = ${n} \\times ${t} = ${n * t}$`, diagram: bar(shuffled(rng, [{ share: t, s: `${v}/${n} cm` }, { share: c, s: `${c} cm` }]), `${R} cm`),
            };
        },
        function twoAngles(rng) {
            const v = letter(rng), n = ri(rng, 2, 5), span = rc(rng, [90, 180]), a = 5 * ri(rng, 5, 30), t = span - a;
            if (!roomy([a, t], span)) return null;
            return {
                ...asked(rng, v, n * t, `${over(v, n)} + ${a} = ${span}`, [`The angles make ${SPANS[span]}. Find the value of $${v}$.`, `One of these angles is written as a fraction. What is $${v}$?`]),
                worked: `${sumOf(span)}: $${over(v, n)} + ${a} = ${span}$, so $${over(v, n)} = ${t}$ and $${v} = ${n} \\times ${t} = ${n * t}$`, diagram: angles(span, shuffled(rng, [{ a: t, s: `${v}/${n}` }, { a, s: String(a) }])),
            };
        },
        back((rng, v) => {
            const k = ri(rng, 2, 6), t = ri(rng, 2, 12), c = ri(rng, 1, 9) * (rng() < 0.4 && t > 9 ? -1 : 1), out = t + c;
            return { steps: [`÷ ${k}`, op(c)], out, x: k * t, eq: `${over(v, k)} ${signed(c)} = ${out}`, worked: `$${over(v, k)} ${signed(c)} = ${out}$, so $${over(v, k)} = ${t}$ and $${v} = ${t} \\times ${k} = ${k * t}$` };
        }, BACK.two),
    ],
    Medium: [
        function mean(rng) {
            const v = letter(rng), n = rc(rng, [3, 4]), M = ri(rng, 6, 20), list = range(n - 1).map(() => ri(rng, M - 5, M + 6)), c = list.reduce((t, s) => t + s, 0), x = n * M - c;
            if (x < 2 || x > M + 9 || new Set([...list, x]).size < n) return null;
            const [title, unit, names] = rc(rng, [['Game', 'Points', range(n).map(i => `Game ${i + 1}`)], ['Day', 'Emails', ['Mon', 'Tue', 'Wed', 'Thu']], ['Student', 'Books read', ['Ava', 'Ben', 'Mia', 'Zoe']]]), row = shuffled(rng, [v, ...list]);
            return {
                ...asked(rng, v, x, `${over(`${v} + ${c}`, n)} = ${M}`, [`The mean of these $${n}$ values is $${M}$. Find the value of $${v}$.`, `The $${n}$ numbers in this table have a mean of $${M}$. What is $${v}$?`], [`The mean of the values in this table is $${M}$. Write an equation with a fraction and solve it.`]),
                worked: `$${over(`${v} + ${c}`, n)} = ${M}$, so $${v} + ${c} = ${n * M}$ and $${v} = ${x}$`, diagram: table([title, unit], row.map((s, i) => [names[i], String(s)])),
            };
        },
        function shared(rng) {
            const v = letter(rng), n = ri(rng, 3, 6), t = ri(rng, 3, 14), c = ri(rng, 1, 9) * (rng() < 0.4 ? -1 : 1), x = n * t - c, E = line(v, 1, c);
            if (x < 2) return null;
            return {
                ...asked(rng, v, x, `${over(tex(E), n)} = ${t}`, [`The bar is cut into $${n}$ equal parts of $${t}$ cm. Find the value of $${v}$.`], ['Write an equation with a fraction for one part of this bar. Then solve it.']),
                worked: `$${over(tex(E), n)} = ${t}$, so $${tex(E)} = ${n * t}$ and $${v} = ${x}$`, diagram: bar(range(n).map(i => ({ share: 1, s: i ? '' : `${t} cm` })), cm(E)),
            };
        },
        function halfHeight(rng) {
            const v = letter(rng), b = ri(rng, 5, 15), x = 2 * ri(rng, 2, 9), A = b * x / 2;
            if (!wide([b, x], 1.9)) return null;
            return {
                ...asked(rng, v, x, `${over(`${b}${v}`, 2)} = ${A}`, [`Half of the base times the height gives this triangle's area, $${A}$ cm². Find $${v}$.`], [`This triangle has an area of $${A}$ cm². Write an equation with a fraction and solve it.`]),
                worked: `$${over(`${b}${v}`, 2)} = ${A}$, so $${b}${v} = ${2 * A}$ and $${v} = ${2 * A} \\div ${b} = ${x}$`, diagram: triangle(b, x, [`${b} cm`, `${v} cm`]),
            };
        },
        back((rng, v) => {
            const k = ri(rng, 2, 6), t = ri(rng, 2, 10), c = ri(rng, 1, 9) * (rng() < 0.4 ? -1 : 1), x = k * t - c, E = line(v, 1, c);
            return x > 1 && { steps: [op(c), `÷ ${k}`], out: t, x, eq: `${over(tex(E), k)} = ${t}`, worked: `$${over(tex(E), k)} = ${t}$, so $${tex(E)} = ${k * t}$ and $${v} = ${x}$` };
        }, BACK.two),
    ],
    Hard4: [
        function wholeFromPart(rng) {
            const v = letter(rng), [p, n] = rc(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8]]), t = ri(rng, 3, 15), A = p * t, [thing, u] = rc(rng, [['The shaded part of this bar shows the water in a tank', 'L'], ['The shaded part of this bar shows the money Mia has spent', '$'], ['The shaded part of this bar shows how far a cyclist has ridden', 'km']]);
            const said = u === '$' ? `$\\$${A}$` : `$${A}$ ${u}`, ask = { L: 'How much does the full tank hold?', $: 'How much did she have to start with?', km: 'How long is the whole ride?' }[u];
            return {
                clue: `${thing}: ${said}. ${ask}`,
                ...(u === '$' ? dollars(n * t) : number(n * t, ` ${u}`)), worked: `Call the whole amount $${v}$: $${over(`${p}${v}`, n)} = ${A}$, so $${p}${v} = ${n * A}$ and $${v} = ${n * t}$`,
                diagram: { type: 'fraction', kind: 'bar', essential: true, parts: n, shaded: p },
            };
        },
        function threeAngles(rng) {
            const v = letter(rng), n = ri(rng, 2, 6), a = 5 * ri(rng, 6, 20), b = 5 * ri(rng, 6, 20), t = 180 - a - b;
            if (t < 28 || t > 110 || a === b) return null;
            return {
                clue: rc(rng, [`Use the angle sum of this triangle to find the value of $${v}$.`, `One angle of this triangle is written as a fraction. Find the value of $${v}$.`]),
                ...sol(v, n * t), worked: `The angles add to $180$°: $${over(v, n)} + ${a + b} = 180$, so $${over(v, n)} = ${t}$ and $${v} = ${n} \\times ${t} = ${n * t}$`, diagram: triangleOf([a, b, t], [String(a), String(b), `${v}/${n}`]),
            };
        },
        function fullTurn(rng) {
            const v = letter(rng), n = ri(rng, 2, 5), [a, b] = [10 * ri(rng, 5, 15), 10 * ri(rng, 5, 15)], t = 360 - a - b;
            if (t < 40 || t > 160 || a === b) return null;
            return {
                clue: `Three angles meet at a point. Find the value of $${v}$.`,
                ...sol(v, n * t), worked: `${sumOf(360)}: $${over(v, n)} + ${a + b} = 360$, so $${over(v, n)} = ${t}$ and $${v} = ${n} \\times ${t} = ${n * t}$`, diagram: angles(360, shuffled(rng, [{ a, s: String(a) }, { a: b, s: String(b) }, { a: t, s: `${v}/${n}` }])),
            };
        },
        back((rng, v) => {
            const k = ri(rng, 2, 6), t = ri(rng, 2, 9) * (rng() < 0.5 ? -1 : 1), c = ri(rng, 1, 12) * (rng() < 0.4 ? -1 : 1), out = t + c, x = -k * t;
            return { steps: [`÷ (−${k})`, op(c)], out, x, eq: '', worked: `$-${over(v, k)} ${signed(c)} = ${out}$, so $-${over(v, k)} = ${t}$ and $${v} = ${br(t)} \\times (-${k}) = ${x}$` };
        }, BACK.negative),
    ],
    Hard5: [
        function twoFractions(rng) {
            const v = letter(rng), [m, n] = rc(rng, [[2, 3], [2, 4], [2, 5], [3, 4], [3, 5], [3, 6], [4, 6], [2, 6]]), L = lcm(m, n), x = L * ri(rng, 1, 5), T = x / m + x / n, S = L / m + L / n;
            return {
                clue: rc(rng, [`Both parts of this bar are fractions of $${v}$. Find the value of $${v}$.`, `This bar is $${T}$ cm long. Write an equation, then clear its fractions to find $${v}$.`]),
                ...sol(v, x), worked: `$${over(v, m)} + ${over(v, n)} = ${T}$. Multiply by $${L}$: $${tex({ [v]: L / m })} + ${tex({ [v]: L / n })} = ${L * T}$, so $${S}${v} = ${L * T}$ and $${v} = ${x}$`,
                diagram: bar([{ share: 1 / m, s: `${v}/${m} cm` }, { share: 1 / n, s: `${v}/${n} cm` }], `${T} cm`),
            };
        },
        function trip(rng) {
            const v = 'd', [[a, s], [b, t]] = rc(rng, [[['Walk', 4], ['Cycle', 12]], [['Walk', 5], ['Cycle', 20]], [['Run', 10], ['Cycle', 15]], [['Walk', 6], ['Cycle', 18]], [['Walk', 5], ['Cycle', 15]], [['Bus', 40], ['Train', 80]], [['Bus', 30], ['Train', 60]], [['Drive', 60], ['Train', 90]], [['Drive', 60], ['Train', 80]]]);
            const L = lcm(s, t), S = L / s + L / t, T = ri(rng, 1, 6), x = T * L / S;
            if (!Number.isInteger(x) || x > 300) return null;
            return {
                clue: rc(rng, [`The trip there and the trip back are both $d$ km. Together they take $${T}$ hour${T > 1 ? 's' : ''}. Find $d$.`, `Each part of this trip is $d$ km long, and the total time is $${T}$ hour${T > 1 ? 's' : ''}. What is $d$?`]),
                ...sol(v, x), worked: `Time is distance divided by speed: $${over(v, s)} + ${over(v, t)} = ${T}$. Multiply by $${L}$: $${tex({ [v]: L / s })} + ${tex({ [v]: L / t })} = ${L * T}$, so $${S}d = ${L * T}$ and $d = ${x}$`,
                diagram: table(['Part', 'Distance', 'Speed'], [[a, 'd km', `${s} km/h`], [b, 'd km', `${t} km/h`]]),
            };
        },
        function crossing(rng) {
            const v = letter(rng), n = ri(rng, 2, 5), x = n * ri(rng, 6, 30), b = 5 * ri(rng, 4, 20), a = x / n + b, c = a - x, S = line(v, 1, c);
            if (a < 35 || a > 145 || !c || Math.abs(c) > 60) return null;
            return {
                clue: rc(rng, [`Two straight lines cross. One angle is written with a fraction. Find the value of $${v}$.`, `Use vertically opposite angles to write an equation with a fraction, then find the value of $${v}$.`]),
                ...sol(v, x), worked: `$${over(v, n)} + ${b} = ${tex(S)}$. Multiply by $${n}$: $${v} + ${n * b} = ${tex(by(S, n))}$, so $${tex({ [v]: n - 1 })} = ${n * b - n * c}$${n === 2 ? '' : ` and $${v} = ${x}$`}`,
                diagram: { type: 'vertically-opposite', essential: true, a, labels: [`(${v}/${n} + ${b})`, turn(S)] },
            };
        },
        function meanOfMultiples(rng) {
            const v = letter(rng), k = shuffled(rng, rc(rng, [[1, 2, 0], [1, 1, 0, 0], [1, 2, 3], [1, 2, 0, 0], [1, 3, 0, 0]])), n = k.length, x = ri(rng, 2, 12), list = k.map(m => (m ? line(v, m, rng() < 0.5 ? 0 : ri(rng, 1, 6)) : line(v, 0, ri(rng, 3, 25)))), E = plus(...list), T = worth(E, { [v]: x }), M = T / n;
            if (!Number.isInteger(M) || !E['']) return null;
            return {
                clue: rc(rng, [`The mean of these $${n}$ expressions is $${M}$. Find the value of $${v}$.`, `The table shows the points in $${n}$ games. The mean is $${M}$ points. What is $${v}$?`]),
                ...sol(v, x), worked: `$${over(tex(E), n)} = ${M}$, so ${undo(E, T, v)}`, diagram: table(['Game', 'Points'], list.map((P, i) => [`Game ${i + 1}`, say(P)])),
            };
        },
    ],
};

// ── Substitution: the values come from the drawing ───────────────────────────
const USE = (f) => `Use $${f}$`;
const substitution = {
    Easy: [
        function lengthTimesWidth(rng) {
            const l = ri(rng, 5, 16), w = ri(rng, 3, 12), v = rc(rng, ['l', 'w']), known = v === 'l' ? w : l, x = v === 'l' ? l : w, A = l * w;
            if (l <= w || !wide([l, w], 2.6)) return null;
            return {
                clue: rc(rng, [`${USE('A = lw')} to find $${v}$ when the area of this rectangle is $${A}$ cm².`, `The area of this rectangle is $A = ${A}$ cm². Substitute into $A = lw$ to find $${v}$.`]),
                ...sol(v, x), worked: `$${A} = ${v === 'l' ? `l \\times ${w}` : `${l} \\times w`}$, so $${v} = ${A} \\div ${known} = ${x}$`, diagram: given(straight('R', { W: l, H: w }, '', [0, 1], { 0: v === 'l' ? 'l' : `${l} cm`, 1: v === 'w' ? 'w' : `${w} cm` })),
            };
        },
        function regularShape(rng) {
            const n = rc(rng, [3, 4, 5, 6, 8]), s = ri(rng, 3, 20), P = n * s;
            return {
                clue: rc(rng, [`${USE(`P = ${n}s`)} to find $s$ when the perimeter of this ${SHAPES[n]} is $${P}$ cm.`, `This ${SHAPES[n]} has a perimeter of $P = ${P}$ cm. Substitute into $P = ${n}s$ to find $s$.`]),
                ...sol('s', s), worked: `$${P} = ${n}s$, so $s = ${P} \\div ${n} = ${s}$`, diagram: regular(n, 's'),
            };
        },
        function trip(rng) {
            const [who, s] = rc(rng, [['Walk', [4, 5, 6]], ['Run', [8, 9, 10, 11, 12]], ['Ride', [15, 18, 20, 24, 25]], ['Drive', [60, 70, 80, 90, 100]]]), sp = rc(rng, s), t = ri(rng, 2, 5), d = sp * t, wantT = rng() < 0.5;
            return {
                clue: rc(rng, [`${USE('d = st')} and the table to find $${wantT ? 't' : 's'}$.`, `Substitute the values in the table into $d = st$. Then find $${wantT ? 't' : 's'}$.`]),
                ...sol(wantT ? 't' : 's', wantT ? t : sp), worked: wantT ? `$${d} = ${sp}t$, so $t = ${d} \\div ${sp} = ${t}$` : `$${d} = s \\times ${t}$, so $s = ${d} \\div ${t} = ${sp}$`,
                diagram: table(['', 'Distance (d)', 'Speed (s)', 'Time (t)'], [[who, `${d} km`, wantT ? `${sp} km/h` : 's', wantT ? 't' : `${t} h`]]),
            };
        },
    ],
    Medium: [
        function twoLengths(rng) {
            const l = ri(rng, 6, 18), w = ri(rng, 3, 12), P = 2 * (l + w), wantL = rng() < 0.5, [v, x, k] = wantL ? ['l', l, w] : ['w', w, l];
            if (l <= w || !wide([l, w], 2.6)) return null;
            return {
                clue: rc(rng, [`${USE('P = 2l + 2w')} to find $${v}$ when the perimeter of this rectangle is $${P}$ cm.`, `The perimeter of this rectangle is $P = ${P}$ cm. Substitute into $P = 2l + 2w$ to find $${v}$.`]),
                ...sol(v, x), worked: undo(line(v, 2, 2 * k), P, v), diagram: given(straight('R', { W: l, H: w }, '', [0, 1], { 0: wantL ? 'l' : `${l} cm`, 1: wantL ? `${w} cm` : 'w' })),
            };
        },
        function halfBase(rng) {
            const b = 2 * ri(rng, 3, 9), h = ri(rng, 4, 14), A = b * h / 2;
            if (!wide([b, h], 1.9)) return null;
            return {
                clue: rc(rng, [`${USE('A = \\frac{1}{2}bh')} to find $h$ when the area of this triangle is $${A}$ cm².`, `The area of this triangle is $A = ${A}$ cm². Substitute into $A = \\frac{1}{2}bh$ to find $h$.`]),
                ...sol('h', h), worked: `$${A} = \\frac{1}{2} \\times ${b} \\times h$, so $${b / 2}h = ${A}$ and $h = ${h}$`, diagram: triangle(b, h, [`${b} cm`, 'h']),
            };
        },
        function boxSide(rng) {
            const l = ri(rng, 5, 12), w = ri(rng, 3, 9), h = ri(rng, 3, 12), V = l * w * h, d = box({ '': l }, { '': w }, { h: 1 }, { h });
            return d && {
                clue: rc(rng, [`${USE('V = lwh')} to find $h$ when this box holds $${V}$ cm³. Lengths are in centimetres.`, `The volume of this box is $V = ${V}$ cm³, and its lengths are in centimetres. Substitute into $V = lwh$ to find $h$.`]),
                ...sol('h', h), worked: `$${V} = ${l} \\times ${w} \\times h$, so $${l * w}h = ${V}$ and $h = ${h}$`, diagram: d,
            };
        },
        function rule(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 2, 20), n = ri(rng, 6, 20), [thing, one, F] = rc(rng, [['bike hire', 'Hours (n)', 'C'], ['skate hire', 'Hours (n)', 'C'], ['a print order', 'Posters (n)', 'C'], ['a taxi trip', 'Distance (n km)', 'C']]);
            const at = (k) => a * k + b;
            return {
                clue: `The cost of ${thing} follows the rule $${F} = ${tex(line('n', a, b))}$. ${rc(rng, ['Find the missing value of $n$ in the table.', 'What number should replace the ? in the table?'])}`,
                ...sol('n', n), worked: undo(line('n', a, b), at(n), 'n').replace(/^\$(.+?) = (\d+)\$/, '$$$2 = $1$$'), diagram: table(null, [[one, 1, 2, 3, { q: true }], ['Cost ($)', at(1), at(2), at(3), at(n)]]),
            };
        },
    ],
    Hard: [
        function thenArea(rng) {
            const l = ri(rng, 6, 18), w = ri(rng, 3, 12), P = 2 * (l + w);
            if (l <= w || !wide([l, w], 2.6)) return null;
            return {
                clue: rc(rng, [`The perimeter of this rectangle is $${P}$ cm. ${USE('P = 2(l + w)')} to find $w$, and then find the area.`, `This rectangle has $P = ${P}$ cm. Find its width with $P = 2(l + w)$. What is its area?`]),
                answer: `w = ${w}, area = ${l * w}`, answerDisplay: `$w = ${w}$, area $${l * w}$ cm²`, worked: `$${P} = 2(${l} + w)$, so $${l} + w = ${P / 2}$ and $w = ${w}$. The area is $${l} \\times ${w} = ${l * w}$ cm²`,
                diagram: given(straight('R', { W: l, H: w }, '', [0, 1], { 0: `${l} cm`, 1: 'w' })),
            };
        },
        function shorterSide(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [15, 20, 25], [20, 21, 29]]), [p, q] = rng() < 0.5 ? [a, b] : [b, a];
            if (!wide([p, q], 2.5)) return null;
            return {
                clue: rc(rng, [`${USE('c^2 = a^2 + b^2')} to find $a$ in this right-angled triangle.`, `Substitute the two known sides of this triangle into $c^2 = a^2 + b^2$. Then find $a$.`]),
                ...sol('a', p), worked: `$${c}^2 = a^2 + ${q}^2$, so $a^2 = ${c * c} - ${q * q} = ${p * p}$ and $a = ${p}$, since a length is positive`,
                diagram: given({ type: 'compound', essential: true, pts: [[0, 0], [q, 0], [0, p]], sides: [{ i: 0, s: `${q} cm` }, { i: 1, s: `${c} cm` }, { i: 2, s: 'a' }] }),
            };
        },
        function sameArea(rng) {
            const b = 2 * ri(rng, 3, 8), h = ri(rng, 4, 14), A = b * h / 2, w = rc(rng, [2, 3, 4, 5, 6, 8].filter(k => A % k === 0));
            if (!wide([b, h], 1.9) || !w || w === h) return null;
            return {
                clue: `The area of this triangle is $${A}$ cm². ${USE('A = \\frac{1}{2}bh')} to find $h$. ${rc(rng, [`A rectangle $${w}$ cm wide has the same area. How long is it?`, `Then find the length of a rectangle with the same area and a width of $${w}$ cm.`])}`,
                answer: `h = ${h}, length = ${A / w}`, answerDisplay: `$h = ${h}$, length $${A / w}$ cm`, worked: `$${A} = \\frac{1}{2} \\times ${b} \\times h$, so $${b / 2}h = ${A}$ and $h = ${h}$. For the rectangle, $${A} \\div ${w} = ${A / w}$ cm`,
                diagram: triangle(b, h, [`${b} cm`, 'h']),
            };
        },
        function slowing(rng) {
            const u = rc(rng, [12, 15, 18, 20, 24, 25, 30]), a = -ri(rng, 2, 5), t = ri(rng, 2, 6), end = u + a * t;
            if (end < 0) return null;
            const yMax = Math.ceil((u + 4) / 5) * 5;
            return {
                clue: rc(rng, [`This graph shows the speed of a car as it brakes. ${USE('v = u + at')} with $u = ${u}$, $v = ${end}$ and $t = ${t}$ to find $a$.`, `A car slows from $u = ${u}$ m/s to $v = ${end}$ m/s in $t = ${t}$ seconds, as shown. Substitute into $v = u + at$ to find $a$.`]),
                ...sol('a', a), worked: `$${end} = ${u} + ${t}a$, so $${t}a = ${end - u}$ and $a = ${a}$`,
                diagram: { type: 'distance-time', essential: true, xMax: t + 1, yMax, xStep: 1, yStep: 5, xTitle: 'Time (s)', yTitle: 'Speed (m/s)', pts: [[0, u], [t, end]] },
            };
        },
    ],
};

// ── Form and solve ───────────────────────────────────────────────────────────
const NAMES = [['Ava', 'Ben'], ['Mia', 'Leo'], ['Zoe', 'Sam'], ['Ruby', 'Kai'], ['Priya', 'Noah'], ['Lily', 'Omar']];
const ITEMS = [['pens', 'pen'], ['muffins', 'muffin'], ['notebooks', 'notebook'], ['tickets', 'ticket'], ['plants', 'plant'], ['caps', 'cap']];
const words = {
    Easy: [
        function sharing(rng) {
            const v = letter(rng), [a, b] = rc(rng, NAMES), c = ri(rng, 2, 15), x = ri(rng, 4, 20), T = 2 * x + c;
            if (!wide([x, x + c], 2.4)) return null;
            return {
                clue: `${a} and ${b} share $\\$${T}$. The bar shows each share. ${rc(rng, [`How much does ${a} get?`, `Form an equation in your working to find ${a}'s share.`])}`,
                ...dollars(x), worked: undo(line(v, 2, c), T, v), diagram: bar([{ share: x, s: `${a}: $${v}` }, { share: x + c, s: `${b}: $(${v} + ${c})` }], `$${T}`),
            };
        },
        function receipt(rng) {
            const v = 'p', [many2, one] = rc(rng, ITEMS), n = ri(rng, 2, 6), x = ri(rng, 2, 12), c = ri(rng, 2, 12), T = n * x + c, [extra] = rc(rng, [['Bag'], ['Delivery'], ['Card']]);
            return {
                clue: rc(rng, [`Each ${one} on this receipt costs $\\$p$. Find the price of one ${one}.`, `The receipt shows $${n}$ ${many2} at $\\$p$ each. What does one ${one} cost?`]),
                ...dollars(x), worked: undo(line(v, n, c), T, v), diagram: table(['Item', 'Cost'], [[`${n} ${many2}`, `$${n}p`], [extra, `$${c}`], ['Total', `$${T}`]]),
            };
        },
        function fence(rng) {
            const v = letter(rng), n = rc(rng, [4, 4, 6, 8]), x = ri(rng, 3, 20), [what] = rc(rng, [['A fence goes around this garden'], ['Edging goes around this garden bed'], ['A rope goes around this play area']]);
            return {
                clue: `${what}, which is a ${SHAPES[n]}. The total length is $${n * x}$ m. ${rc(rng, ['How long is each side?', 'Find the length of one side.'])}`,
                ...number(x, ' m'), worked: `All $${n}$ sides are equal: ${undo({ [v]: n }, n * x, v)}`, diagram: regular(n, `${v} m`),
            };
        },
        function steps(rng) {
            const v = letter(rng), k = ri(rng, 2, 6), c = ri(rng, 1, 12), x = ri(rng, 2, 12), out = k * x + c;
            return {
                clue: rc(rng, [`${rc(rng, NAMES)[0]} puts a number into this machine and gets $${out}$. Find the number.`, `A number goes into this machine and $${out}$ comes out. What was the number?`]),
                ...number(x), worked: `Call the number $${v}$: ${undo(line(v, k, c), out, v)}`, diagram: machine('?', [`× ${k}`, op(c)], String(out)),
            };
        },
    ],
    Medium: [
        function garden(rng) {
            const v = 'w', c = ri(rng, 2, 9), x = ri(rng, 3, 14), P = 4 * x + 2 * c, d = rectangle(line(v, 1, c), { [v]: 1 }, { [v]: x }, (E) => long(E, 'm'));
            return d && {
                clue: `A garden is $${c}$ m longer than it is wide. Its perimeter is $${P}$ m. ${rc(rng, ['Find its length and width.', 'What are its length and its width?'])}`,
                answer: `length ${x + c} m, width ${x} m`, answerDisplay: `Length $${x + c}$ m, width $${x}$ m`, worked: `Add all four sides: ${undo(line(v, 4, 2 * c), P, v)}. The length is $${x} + ${c} = ${x + c}$ m`, diagram: d,
            };
        },
        function threeShares(rng) {
            const v = letter(rng), [a, b] = rc(rng, NAMES), k = rc(rng, [2, 3]), c = ri(rng, 2, 12), x = ri(rng, 4, 15), T = (2 + k) * x + c, third = rc(rng, ['Tom', 'Isla', 'Finn']);
            if (!wide([x, k * x, x + c], 3)) return null;
            return {
                clue: `The bar shows how ${a}, ${b} and ${third}, in that order, share $\\$${T}$. ${rc(rng, [`How much does ${b} get?`, `Work out ${b}'s share.`])}`,
                ...dollars(k * x), worked: `Add the three shares: ${undo(line(v, 2 + k, c), T, v)}. ${b} gets $${k} \\times ${x} = ${k * x}$ dollars`,
                diagram: bar([{ share: x, s: `$${v}` }, { share: k * x, s: `$${k}${v}` }, { share: x + c, s: `$(${v} + ${c})` }], `$${T}`),
            };
        },
        function receiptTwo(rng) {
            const v = 'p', [many2, one] = rc(rng, ITEMS), n = ri(rng, 2, 5), x = ri(rng, 3, 12), c = ri(rng, 2, 9), T = (n + 1) * x + c, [other] = rc(rng, [['Book'], ['Poster'], ['Mug'], ['Scarf']]);
            return {
                clue: `On this receipt, the ${other.toLowerCase()} costs $\\$${c}$ more than one ${one}. ${rc(rng, [`Find the price of the ${other.toLowerCase()}.`, `How much is the ${other.toLowerCase()}?`])}`,
                ...dollars(x + c), worked: `Add the two costs: ${undo(line(v, n + 1, c), T, v)}. The ${other.toLowerCase()} costs $${x} + ${c} = ${x + c}$ dollars`,
                diagram: table(['Item', 'Cost'], [[`${n} ${many2}`, `$${n}p`], [other, `$(p + ${c})`], ['Total', `$${T}`]]),
            };
        },
        function goingOut(rng) {
            const v = 'x', c = 10 * ri(rng, 1, 5), n = rc(rng, [2, 3]), k = shuffled(rng, n === 2 ? [1, 1, 1] : [1, 2, 1]), S = k.reduce((t, m) => t + m, 0), x = (180 - c) / S, i = k.indexOf(1), a = k.map((m, j) => m * x + (j === i ? c : 0));
            if (!Number.isInteger(x) || x < 25 || Math.max(...a) > 120) return null;
            const list = k.map((m, j) => line(v, m, j === i ? c : 0)), top = Math.max(...a);
            if (a.filter(s => s === top).length > 1) return null;
            return {
                clue: rc(rng, ['Three angles meet on a straight line. Find the size of the largest one.', 'These angles lie on a straight line. How big is the largest angle?']),
                ...degrees(top), worked: `${sumOf(180)}: ${undo(line(v, S, c), 180, v)}. The largest angle is $${sized(list[a.indexOf(top)], top)}$°`, diagram: angles(180, a.map((s, j) => ({ a: s, s: turn(list[j]) }))),
            };
        },
    ],
    Hard: [
        function byTheRiver(rng) {
            const v = 'w', k = rc(rng, [1, 2, 3]), c = ri(rng, 2, 15), x = ri(rng, 5, 20), L = k * x + c, T = 2 * x + L, d = rectangle(line(v, k, c), { [v]: 1 }, { [v]: x }, (E) => long(E, 'm'));
            if (!d || L <= x) return null;
            d.sides = [{ i: 0, s: long(line(v, k, c), 'm') }, { i: 1, s: 'w m' }, { i: 2, s: 'river' }];
            return {
                clue: `A paddock has a river along one side and $${T}$ m of fencing along the other three. ${rc(rng, ['Find the area of the paddock.', 'What area does the paddock cover?'])}`,
                ...number(x * L, ' m²'), worked: `Fencing: $2w + ${tex(line(v, k, c))} = ${T}$, so ${undo(line(v, 2 + k, c), T, v)}. The sides are $${x}$ m and $${L}$ m, and $${x} \\times ${L} = ${x * L}$ m²`, diagram: d,
            };
        },
        function meanScore(rng) {
            const v = letter(rng), n = 4, c = range(n).map(i => (i ? ri(rng, 1, 9) : 0)), x = ri(rng, 4, 18), S = c.reduce((t, s) => t + s, 0), M = x + S / n, who = rc(rng, NAMES)[0], top = x + Math.max(...c);
            if (S % n || new Set(c).size < n) return null;
            return {
                clue: `The table shows ${who}'s points in four games. The mean is $${M}$ points. ${rc(rng, ['Find the highest score.', `What was ${who}'s best score?`])}`,
                ...number(top, ' points'), worked: `The total is $${n} \\times ${M} = ${n * M}$. ${undo(line(v, n, S), n * M, v)}. The highest score is $${x} + ${Math.max(...c)} = ${top}$`,
                diagram: table(['Game', 'Points'], shuffled(rng, c).map((s, i) => [`Game ${i + 1}`, s ? `${v} + ${s}` : v])),
            };
        },
        function unevenAngles(rng) {
            const v = 'x', k = rc(rng, [2, 3]), c = 5 * ri(rng, -4, 8), S = 1 + k + 1, x = (180 - c) / S, a = [x, k * x, x + c];
            if (!c || !Number.isInteger(x) || Math.min(...a) < 22 || Math.max(...a) > 125 || a[1] === a[2]) return null;
            const list = [line(v, 1, 0), line(v, k, 0), line(v, 1, c)], top = Math.max(...a);
            const how = `One angle of a triangle is ${k === 2 ? 'twice' : 'three times'} the angle marked $x$°, and another is $${Math.abs(c)}$° ${c < 0 ? 'less' : 'more'} than it.`;
            return {
                clue: `${how} ${rc(rng, ['Find the largest angle.', 'How big is the largest angle?'])}`,
                ...degrees(top), worked: `The angles add to $180$°: ${undo(line(v, S, c), 180, v)}. The largest angle is $${sized(list[a.indexOf(top)], top)}$°`, diagram: triangleOf(a, ['x', null, null]),
            };
        },
        function framed(rng) {
            const v = 'x', c = ri(rng, 1, 6), x = ri(rng, 4, 16), n = rc(rng, [2, 3]), T = 2 * (n * x + c) + 2 * x;
            // n square photos side by side with a caption strip c wide: the frame goes round the outside
            if (!wide([x, c], 5)) return null;
            const W = n * x + c, pts = [[0, 0], [W, 0], [W, x], [0, x]];
            return {
                clue: `$${n}$ square photos sit beside a strip $${c}$ cm wide. The outside edge of the whole picture is $${T}$ cm. ${rc(rng, ['Find the side length of each photo.', 'How long is each side of a photo?'])}`,
                ...number(x, ' cm'), worked: `The picture is $(${tex(line(v, n, c))})$ cm by $x$ cm, so the perimeter gives ${undo(line(v, 2 * n + 2, 2 * c), T, v)}`,
                diagram: given({ type: 'compound', essential: true, pts, splits: range(n).map(i => [[(i + 1) * x, 0], [(i + 1) * x, x]]), sides: [{ i: 3, s: 'x cm' }], dims: [{ a: [W, 0], b: [n * x, 0], s: `${c} cm`, off: 10 }] }),
            };
        },
    ],
};

// ── Solve x² = a (Stage 4): a length has only the positive root ──────────────
const root = (n) => `since a length is positive, $x = \\sqrt{${n * n}} = ${n}$`;
const squares = {
    Easy: [
        function side(rng) {
            const x = ri(rng, 3, 15);
            return {
                clue: rc(rng, [`The area of this square is $${x * x}$ cm². Solve an equation to find $x$.`, `This square covers $${x * x}$ cm². What is the value of $x$?`]),
                ...sol('x', x), worked: `$x^2 = ${x * x}$, and ${root(x)}`, diagram: regular(4, 'x cm'),
            };
        },
        function tiles(rng) {
            // paving tiles are 20 cm to 60 cm wide; the squares of a grid are small
            const n = ri(rng, 3, 6), patio = rng() < 0.5, t = patio ? 10 * ri(rng, 2, 6) : ri(rng, 2, 9);
            return {
                clue: patio ? `This square patio has $${n * n}$ square tiles, each with an area of $${t * t}$ cm². How long is each side of the patio?` : `Each small square has an area of $${t * t}$ cm². Find the side length of the large square.`,
                ...number(n * t, ' cm'), worked: `For one ${patio ? 'tile' : 'small square'}, $x^2 = ${t * t}$, and ${root(t)}. ${patio ? 'The patio' : 'The large square'} is $${n} \\times ${t} = ${n * t}$ cm long`, diagram: { type: 'area-model', essential: true, given: true, cols: range(n).map(() => ({ w: 1 })), rows: range(n).map(() => ({ h: 1 })) },
            };
        },
        function perimeterOf(rng) {
            const x = ri(rng, 3, 12);
            return {
                clue: rc(rng, [`This square has an area of $${x * x}$ cm². Find its perimeter.`, `How far is it around a square with an area of $${x * x}$ cm²?`]),
                ...number(4 * x, ' cm'), worked: `$x^2 = ${x * x}$, and ${root(x)}. The perimeter is $4 \\times ${x} = ${4 * x}$ cm`, diagram: regular(4, 'x cm'),
            };
        },
    ],
    Medium: [
        function row(rng) {
            const n = ri(rng, 2, 5), x = ri(rng, 3, 12), A = n * x * x;
            return {
                clue: rc(rng, [`This rectangle is made from $${n}$ equal squares. Its area is $${A}$ cm². Find the value of $x$.`, `The $${n}$ squares have a total area of $${A}$ cm². What is $x$?`]),
                ...sol('x', x), worked: `$${n}x^2 = ${A}$, so $x^2 = ${x * x}$, and ${root(x)}`,
                diagram: given({ ...straight('R', { W: n, H: 1 }, '', [3], { 3: 'x cm' }), splits: range(n - 1).map(i => [[i + 1, 0], [i + 1, 1]]) }),
            };
        },
        function hole(rng) {
            const x = ri(rng, 5, 15), c = ri(rng, 2, x - 2), A = x * x - c * c;
            if (c < 0.3 * x || c > 0.65 * x) return null;
            return {
                clue: rc(rng, [`A square hole is cut from this square. The shaded area is $${A}$ cm². Find the value of $x$.`, `The shaded part of this square has an area of $${A}$ cm². What is $x$?`]),
                ...sol('x', x), worked: `Put the hole back: $x^2 = ${A} + ${c * c} = ${x * x}$, and ${root(x)}`, diagram: frame({ W: x, H: x, w: c, h: c }, ['x cm', '', `${c} cm`]),
            };
        },
        function added(rng) {
            const x = ri(rng, 4, 14), a = ri(rng, 3, 14), b = x, A = x * x + a * b;
            if (!wide([x, a], 2.2)) return null;
            const C = a * b;
            return {
                clue: rc(rng, [`A square and a rectangle of area $${C}$ cm² are joined. The whole area is $${A}$ cm². Find the value of $x$.`, `The whole shape has an area of $${A}$ cm². The part beside the square has an area of $${C}$ cm². What is $x$?`]),
                ...sol('x', x), worked: `Take away the rectangle: $x^2 = ${A} - ${C} = ${x * x}$, and ${root(x)}`,
                diagram: { type: 'area-model', essential: true, cols: [{ s: 'x cm', w: x }, { w: a }], rows: [{ s: 'x cm', h: x }], cells: [['', `${C} cm²`]] },
            };
        },
    ],
    Hard: [
        function longer(rng) {
            const k = rc(rng, [2, 3]), x = ri(rng, 3, 12), A = k * x * x, d = rectangle({ x: k }, { x: 1 }, { x }, cm);
            return d ? {
                clue: rc(rng, [`The area of this rectangle is $${A}$ cm². Find its perimeter.`, `One side of this rectangle is $${k}$ times the other, and its area is $${A}$ cm². How far is it around?`]),
                ...number(2 * (k + 1) * x, ' cm'), worked: `$${k}x^2 = ${A}$, so $x^2 = ${x * x}$, and ${root(x)}. The perimeter is $2 \\times (${k * x} + ${x}) = ${2 * (k + 1) * x}$ cm`, diagram: d,
            } : null;
        },
        function halfSquare(rng) {
            const x = 2 * ri(rng, 2, 8), A = x * x / 2;
            return {
                clue: rc(rng, [`The base and height of this triangle are equal, and its area is $${A}$ cm². Find $x$.`, `This triangle has an area of $${A}$ cm². What is the value of $x$?`]),
                ...sol('x', x), worked: `$\\frac{1}{2}x^2 = ${A}$, so $x^2 = ${x * x}$, and ${root(x)}`, diagram: triangle(x, x, ['x cm', 'x cm']),
            };
        },
        function rightAngled(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [15, 20, 25], [20, 21, 29], [10, 24, 26], [12, 9, 15], [15, 8, 17], [8, 6, 10], [4, 3, 5], [24, 10, 26]]);
            if (!wide([a, b], 2.5)) return null;
            return {
                clue: rc(rng, [`Use Pythagoras' theorem to write an equation for this triangle. Then find $x$.`, `Find the unknown side of this right-angled triangle by solving an equation in $x^2$.`]),
                ...sol('x', a), worked: `$x^2 + ${b * b} = ${c * c}$, so $x^2 = ${a * a}$, and ${root(a)}`,
                diagram: given({ type: 'compound', essential: true, pts: [[0, 0], [b, 0], [0, a]], sides: [{ i: 0, s: `${b} cm` }, { i: 1, s: `${c} cm` }, { i: 2, s: 'x cm' }] }),
            };
        },
        function squareBase(rng) {
            const x = ri(rng, 3, 10), h = ri(rng, 3, 15), V = x * x * h, d = box({ x: 1 }, { x: 1 }, { '': h }, { x });
            return d && h !== x ? {
                clue: rc(rng, [`This box has a square base and a volume of $${V}$ cm³. Its lengths are in centimetres. Find $x$.`, `The box holds $${V}$ cm³ and its base is a square. All lengths are in centimetres. What is $x$?`]),
                ...sol('x', x), worked: `$${h}x^2 = ${V}$, so $x^2 = ${x * x}$, and ${root(x)}`, diagram: d,
            } : null;
        },
    ],
};

// ── Algebra: solve ───────────────────────────────────────────────────────────
// The same kinds as above, for a sheet of algebra: one or two steps in Stage 4, both sides in Stage 5.
const solve4 = { Easy: [oneStep.Easy[1], oneStep.Medium[4], twoStep.Easy[0], twoStep.Easy[2]], Medium: [twoStep.Medium[0], twoStep.Medium[2], brackets.Easy[0], twoStep.Medium[4]], Hard: [twoStep.Hard[0], twoStep.Hard[1], brackets.Hard4[1], fractions.Hard4[1]] };
const solve5 = { Easy: [twoStep.Easy[2], twoStep.Medium[0], brackets.Easy[0], bothSides.Easy[0]], Medium: [bothSides.Medium[0], bothSides.Medium[1], bothSides.Easy[1], brackets.Medium[1]], Hard: [bothSides.Hard[0], bothSides.Hard[1], brackets.Hard5[1], fractions.Hard5[0]] };

const from = (skill, five = skill) => (rng, diff, ctx) => {
    const table4 = ctx?.stage === 'Stage 4', kinds = (table4 ? skill : five)[diff] || skill[table4 ? 'Hard4' : 'Hard5'] || skill.Medium, kind = rc(rng, kinds);
    return attempt(() => {
        const q = kind(rng);
        return q ? { ...q, exact: true } : null;
    });
};

export const EXAM_OPS = {
    'Equations': {
        'one-step': { fn: from(oneStep), exclusive: false },
        'two-step': { fn: from(twoStep), exclusive: false },
        'brackets': { fn: from(brackets), exclusive: false },
        'both-sides': { fn: from(bothSides), exclusive: false },
        'fractions': { fn: from(fractions), exclusive: false },
        'substitution': { fn: from(substitution), exclusive: false },
        'word-problems': { fn: from(words), exclusive: false },
        'quadratic-square': { fn: from(squares), exclusive: false },
    },
    'Algebra': {
        'solve': { fn: from(solve4, solve5), exclusive: false },
    },
};
