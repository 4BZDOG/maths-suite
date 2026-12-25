// generators/exam/pairPictures.js — two linear equations at once, both read from a drawing (MA5-EQU-P-02).
// Extra variants of Equations: simultaneous. Each drawing gives two facts about x and y: opposite sides of a
// rectangle, two rows of a price list, angles, a total and a mean, or two lines on a grid. (Algebra: simultaneous
// keeps the equations without a context.)
// Easy adds, subtracts or substitutes once, Medium multiplies one equation first, and Hard multiplies both, has to
// tidy the equations up or has to find them first. Shapes are drawn to scale for the solution.

import { ri, rc, gcd } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { fraction } from '../shared/answers.js';
import { leaning, polygonShape, straight } from '../shared/compoundShapes.js';
import { long, plus, say, signed, tex, worth } from '../shared/expressions.js';
import { bar, given, inScale, pyramid } from '../shared/algebraShapes.js';
import { eliminate, equation, made, pairAnswer } from '../shared/simultaneous.js';

const attempt = firstOf(400);
const cm = (E) => long(E, 'cm');
const E = (a, b, c = 0) => ({ x: a, y: b, '': c });
const angles = (span, parts) => ({ type: 'angle-parts', essential: true, span, parts });
const table = (head, rows) => ({ type: 'table', essential: true, head, rows });
const coprime = (a, b) => gcd(a, b) === 1;
const both = (p, q) => `$${equation(p)}$ and $${equation(q)}$`;

/** A quadrilateral with opposite sides equal, each side with its own label: bottom, right, top, left. */
function fourSides(rng, sides, at) {
    const [w, h] = [worth(sides[0], at), worth(sides[1], at)], names = Object.fromEntries(sides.map((s, i) => [i, cm(s)]));
    if (!inScale([w, h], 2.8) || Math.max(w, h) < 1.15 * Math.min(w, h)) return null;
    return given(rng() < 0.6 ? straight('R', { W: w, H: h }, '', [0, 1, 2, 3], names) : leaning(w, h, '', { show: [0, 1, 2, 3], names }));
}
const nameOf = (d) => (d.pts[3][0] ? 'parallelogram' : 'rectangle');
/** Which of a pair of opposite sides gets the expression. */
const swapped = (rng, [a, b, c, d]) => (rng() < 0.5 ? [a, b, c, d] : [c, d, a, b]);

const SHOPS = [['Pies', 'Drinks', 'pie', 'drink', [3, 9], [2, 6]], ['Pens', 'Books', 'pen', 'book', [2, 5], [4, 12]], ['Muffins', 'Juices', 'muffin', 'juice', [3, 6], [3, 8]], ['Apples', 'Pears', 'kilogram of apples', 'kilogram of pears', [3, 7], [3, 8]], ['Rulers', 'Pencils', 'ruler', 'pencil', [2, 6], [1, 4]]];
/** Two orders at the same prices, as a table. */
function orders(rng, p, q) {
    const S = rc(rng, SHOPS), x = ri(rng, ...S[4]), y = ri(rng, ...S[5]);
    if (x === y) return null;
    const [P, Q] = [made(...p, x, y), made(...q, x, y)];
    return {
        S, x, y, P, Q, diagram: table(['', S[0], S[1], 'Cost'], [['Order 1', String(p[0]), String(p[1]), `$${P[2]}`], ['Order 2', String(q[0]), String(q[1]), `$${Q[2]}`]]),
        said: `Each ${S[2]} costs $x$ dollars and each ${S[3]} costs $y$ dollars.`,
    };
}

const kinds = {
    Easy: [
        function sumAndDifference(rng) {
            const x = ri(rng, 6, 16), y = ri(rng, 2, x - 3), d = fourSides(rng, swapped(rng, [E(1, 1), E(1, -1), E(0, 0, x + y), E(0, 0, x - y)]), { x, y });
            const [p, q] = [made(1, 1, x, y), made(1, -1, x, y)];
            return d && {
                clue: rc(rng, [`Opposite sides of this ${nameOf(d)} are equal. Find $x$ and $y$.`, `Use both pairs of sides of this ${nameOf(d)} to find the values of $x$ and $y$.`]),
                ...pairAnswer(x, y), worked: `The sides give ${both(p, q)}. ${eliminate(p, q)}`, diagram: d,
            };
        },
        function anglesApart(rng) {
            const span = rc(rng, [90, 180]), c = 2 * ri(rng, 3, span / 4), y = (span - c) / 2, x = y + c;
            if (y < 25 || x > 150 || !Number.isInteger(y)) return null;
            const parts = [{ a: x, s: 'x' }, { a: y, s: 'y' }];
            return {
                clue: rc(rng, [`In this diagram, angle $x$ is $${c}$° bigger than angle $y$. Find both angles.`, `These two angles make ${span === 90 ? 'a right angle' : 'a straight line'}, and $x - y = ${c}$. Find $x$ and $y$.`]),
                ...pairAnswer(x, y), worked: `$x + y = ${span}$ and $x - y = ${c}$. ${eliminate([1, 1, span], [1, -1, c])}`, diagram: angles(span, rng() < 0.5 ? parts : parts.reverse()),
            };
        },
        function twoLengths(rng) {
            const y = ri(rng, 4, 14), c = ri(rng, 2, 10), x = y + c, T = x + y;
            if (!inScale([x, y], 2.6)) return null;
            return {
                clue: `The two parts of this bar are $x$ cm and $y$ cm long. ${rc(rng, [`The longer part is $${c}$ cm longer than the other. Find $x$ and $y$.`, `If $x = y + ${c}$, how long is each part?`])}`,
                ...pairAnswer(x, y), worked: `Substitute $x = y + ${c}$ into $x + y = ${T}$: $2y + ${c} = ${T}$, so $y = ${y}$ and $x = ${y} + ${c} = ${x}$`, diagram: bar([{ share: x, s: 'x cm' }, { share: y, s: 'y cm' }], `${T} cm`),
            };
        },
        function bricks(rng) {
            const x = ri(rng, 2, 14), y = ri(rng, 2, 14), k = ri(rng, 2, 12);
            if (x === y || k === y || k === x) return null;
            return {
                clue: rc(rng, ['Each brick is the sum of the two bricks below it. Find $x$ and $y$.', 'Add the bricks in pairs to write two equations, then find $x$ and $y$.']),
                ...pairAnswer(x, y), worked: `$y + ${k} = ${y + k}$, so $y = ${y}$. Then $x + ${y} = ${x + y}$, so $x = ${x}$`, diagram: pyramid([[null], [String(x + y), String(y + k)], ['x', 'y', String(k)]]),
            };
        },
        function balance(rng) {
            const x = ri(rng, 2, 10), c = ri(rng, 1, 8), y = x + c, n = rc(rng, [1, 2]), T = n * x + y;
            return {
                clue: `A box marked $y$ is $${c}$ kg heavier than a box marked $x$. ${rc(rng, ['Use this balanced scale to find the mass of each box, in kilograms.', 'The scale is balanced, and the weight is in kilograms. Find $x$ and $y$.'])}`,
                ...pairAnswer(x, y), worked: `Substitute $y = x + ${c}$ into $${equation([n, 1, T])}$: $${n + 1}x + ${c} = ${T}$, so $x = ${x}$ and $y = ${x} + ${c} = ${y}$`, diagram: { type: 'balance', essential: true, left: [...Array(n).fill('x'), 'y'], right: [T] },
            };
        },
        function sameDrinks(rng) {
            const n = ri(rng, 1, 3), a = ri(rng, 1, 3), O = orders(rng, [a + 1, n], [a, n]);
            return O && {
                clue: `${O.said} ${rc(rng, ['Compare the two orders to find both prices.', 'Subtract one order from the other to find $x$ and $y$.'])}`,
                ...pairAnswer(O.x, O.y), worked: eliminate(O.P, O.Q), diagram: O.diagram,
            };
        },
    ],
    Medium: [
        function oppositeSides(rng) {
            const x = ri(rng, 2, 9), y = ri(rng, 1, 9), a = ri(rng, 2, 5), b = ri(rng, 2, 4) * (rng() < 0.3 ? -1 : 1), p = made(a, b, x, y), q = made(1, 1, x, y);
            if (!coprime(a, b) || a === b) return null;
            const d = fourSides(rng, swapped(rng, [E(a, b), E(1, 1), E(0, 0, p[2]), E(0, 0, q[2])]), { x, y });
            return d && {
                clue: rc(rng, [`Write two equations from the opposite sides of this ${nameOf(d)}. Then find $x$ and $y$.`, `Opposite sides of a ${nameOf(d)} are equal. Use this to find the values of $x$ and $y$.`]),
                ...pairAnswer(x, y), worked: `The sides give ${both(p, q)}. ${eliminate(p, q)}`, diagram: d,
            };
        },
        function totals(rng) {
            const [who, p, q, one, two] = rc(rng, [['Ticket', [12, 20], [5, 10], 'Adult', 'Child'], ['Coin', [50, 50], [20, 20], '50c', '20c'], ['Box', [5, 9], [2, 4], 'Large', 'Small'], ['Animal', [4, 4], [2, 2], 'Sheep', 'Hens'], ['Vehicle', [4, 4], [2, 2], 'Cars', 'Bikes']]);
            const a = ri(rng, ...p), b = ri(rng, ...q), x = ri(rng, 3, 15), y = ri(rng, 3, 15), T = a * x + b * y, u = { Ticket: ['Price', '$', ''], Coin: ['Value', '', 'c'], Box: ['Mass', '', ' kg'], Animal: ['Legs', '', ''], Vehicle: ['Wheels', '', ''] }[who];
            if (x === y) return null;
            const what = { Ticket: ['tickets were sold', `for $\\$${T}$`], Coin: ['coins are in a jar', `worth $${T}$ cents`], Box: ['boxes are on a truck', `with a mass of $${T}$ kg`], Animal: ['animals are in a paddock', `with $${T}$ legs`], Vehicle: ['vehicles are in a car park', `with $${T}$ wheels`] }[who];
            return {
                clue: `$${x + y}$ ${what[0]}, ${what[1]} altogether. ${rc(rng, ['Use the table to find $x$ and $y$.', 'Write two equations from the table, then find $x$ and $y$.'])}`,
                ...pairAnswer(x, y), worked: `${both([1, 1, x + y], [a, b, T])}. ${eliminate([a, b, T], [1, 1, x + y])}`,
                diagram: table([who, 'Number', `${u[0]} each`], [[one, 'x', `${u[1]}${a}${u[2]}`], [two, 'y', `${u[1]}${b}${u[2]}`]]),
            };
        },
        function twoOrders(rng) {
            const a = ri(rng, 2, 5), b = ri(rng, 2, 5), O = a !== b && orders(rng, rng() < 0.5 ? [a, 1] : [1, a], [ri(rng, 2, 4), b]);
            if (!O || O.P[0] === O.Q[0] || O.P[1] === O.Q[1] || O.P[0] * O.Q[1] === O.Q[0] * O.P[1]) return null;
            return {
                clue: `${O.said} ${rc(rng, ['Use the two orders to find both prices.', 'Write an equation for each order, then find $x$ and $y$.'])}`,
                ...pairAnswer(O.x, O.y), worked: `${both(O.P, O.Q)}. ${eliminate(O.P, O.Q)}`, diagram: O.diagram,
            };
        },
        function crossing(rng) {
            // two lines cross: the angles go around as P, Q, P, Q
            const [a, b] = rc(rng, [[3, 2], [5, 2], [2, 3], [4, 3], [5, 3]]), y = ri(rng, 5, 35), x = (180 - (b + 1) * y) / (a + 1), p = [1, 1, x + y], q = made(a, b, x, y), big = q[2];
            if (!Number.isInteger(x) || x < 5 || x === y || p[2] < 40) return null;
            return {
                clue: rc(rng, ['Two straight lines cross at a point. Find $x$ and $y$.', 'Use the vertically opposite angles where these two lines cross to find $x$ and $y$.']),
                ...pairAnswer(x, y), worked: `Vertically opposite angles are equal: ${both(q, p)}. ${eliminate(q, p)}`,
                diagram: angles(360, [{ a: p[2], s: '(x + y)' }, { a: big, s: String(big) }, { a: p[2], s: String(p[2]) }, { a: big, s: `(${say(E(a, b))})` }]),
            };
        },
        function equilateral(rng) {
            const x = ri(rng, 2, 10), y = ri(rng, 1, 10), a = ri(rng, 2, 4), b = rc(rng, [1, 2]), c = a * x - b * y - x - y;
            // x + y = 2x − … : both expressions are equal to the side that is a number
            const L = x + y, k = [a, -b];
            if (c !== 0 || L < 5 || x === y) return null;
            const p = [1, 1, L], q = [...k, L], names = { 0: `${L} cm`, 1: cm(E(1, 1)), 2: cm(E(...k)) };
            return {
                clue: rc(rng, ['This triangle is equilateral. Find $x$ and $y$.', 'The three sides of this triangle are equal. Write two equations to find $x$ and $y$.']),
                ...pairAnswer(x, y), worked: `Every side is $${L}$ cm: ${both(p, q)}. ${eliminate(q, p)}`, diagram: given(polygonShape([1, 1, 1], '', { names })),
            };
        },
        function threeAngles(rng) {
            const x = ri(rng, 20, 90), y = ri(rng, 15, 60), a = rc(rng, [2, 3]), R = 180 - x - a * y, c = Math.abs(x - y);
            if (R !== 90 && R !== 60 && R !== 50 && R !== 40 || Math.min(x, a * y) < 25 || c < 5) return null;
            const S = 180 - R, p = [1, a, S], q = x > y ? [1, -1, c] : [-1, 1, c];
            return {
                clue: `${rc(rng, [`In this triangle, $${tex(E(q[0], q[1]))} = ${c}$.`, `The letters in this triangle satisfy $${equation(q)}$.`])} Find $x$ and $y$.`,
                ...pairAnswer(x, y), worked: `The angles add to $180$°, so $${equation(p)}$. ${eliminate(p, q)}`,
                diagram: { type: 'triangle-angles', essential: true, a1: x, a2: a * y, a3: R, labels: ['x', `${a}y`, String(R)] },
            };
        },
    ],
    Hard: [
        function lettersOnEverySide(rng) {
            const x = ri(rng, 2, 9), y = ri(rng, 2, 9), a = ri(rng, 2, 4), b = ri(rng, 1, 3), c = ri(rng, 1, 3), d = ri(rng, 2, 4);
            const top = a * x + b * y - x, side = c * x + d * y - 2 * y, p = [a - 1, b, top], q = [c, d - 2, side];
            if (top < 1 || side < 1 || !q[1] || p[0] * q[1] === q[0] * p[1] || !coprime(p[0], p[1]) || !coprime(q[0], q[1])) return null;
            const D = fourSides(rng, swapped(rng, [E(a, b), E(c, d), E(1, 0, top), E(0, 2, side)]), { x, y });
            return D && {
                clue: rc(rng, [`All four sides of this ${nameOf(D)} are written with letters. Find $x$ and $y$.`, `Collect the letters on one side of each equation to find $x$ and $y$ for this ${nameOf(D)}.`]),
                ...pairAnswer(x, y), worked: `$${tex(E(a, b))} = ${tex(E(1, 0, top))}$ and $${tex(E(c, d))} = ${tex(E(0, 2, side))}$, so ${both(p, q)}. ${eliminate(p, q)}`, diagram: D,
            };
        },
        function roundTheTriangle(rng) {
            // the base is x + y, and the equal sides are x + ky and mx + y, so (m − 1)x = (k − 1)y
            const [m, k] = rc(rng, [[2, 3], [2, 4], [3, 2], [4, 2]]), t = ri(rng, 2, 9), [x, y] = m === 2 ? [(k - 1) * t, t] : [t, (m - 1) * t];
            const sides = [E(1, 1), E(1, k), E(m, 1)], len = sides.map(e => worth(e, { x, y })), P = len.reduce((a, b) => a + b, 0), sum = plus(...sides);
            const [kept, gone, times] = m === 2 ? ['y', 'x', k - 1] : ['x', 'y', m - 1], all = kept === 'y' ? sum.x * times + sum.y : sum.x + sum.y * times;
            return inScale(len, 2) ? {
                clue: rc(rng, [`The two sloping sides of this triangle are equal, and its perimeter is $${P}$ cm. Find $x$ and $y$.`, `This isosceles triangle has a perimeter of $${P}$ cm. Its sloping sides are equal. Find $x$ and $y$.`]),
                ...pairAnswer(x, y), worked: `The equal sides give $${tex(sides[1])} = ${tex(sides[2])}$, so $${gone} = ${times}${kept}$. The perimeter gives $${equation([sum.x, sum.y, P])}$, so $${all}${kept} = ${P}$ and $${kept} = ${t}$. Then $${gone} = ${times} \\times ${t} = ${times * t}$`,
                diagram: given({ ...polygonShape(len, '', { names: Object.fromEntries(sides.map((e, i) => [i, cm(e)])) }), equal: [1, 2] }),
            } : null;
        },
        function harderOrders(rng) {
            const [a, b] = rc(rng, [[2, 3], [3, 2], [3, 4], [4, 3], [2, 5], [5, 2], [3, 5], [5, 3]]), [c, d] = rc(rng, [[3, 4], [4, 5], [5, 3], [3, 5], [4, 3], [5, 4], [5, 2], [2, 5], [3, 2]]);
            const easy = [[a, c], [b, d]].some(([m, n]) => m % n === 0 || n % m === 0), O = !easy && a * d !== c * b && orders(rng, [a, b], [c, d]);
            if (!O) return null;
            const work = `${both(O.P, O.Q)}. ${eliminate(O.P, O.Q)}`;
            if (rng() < 0.5) return {
                clue: `${O.said} ${rc(rng, ['Multiply both equations, then find $x$ and $y$.', 'Find both prices by multiplying each equation first.'])}`,
                ...pairAnswer(O.x, O.y), worked: work, diagram: O.diagram,
            };
            const want = `one ${O.S[2]} and one ${O.S[3]}`, cost = O.x + O.y;
            return {
                clue: `Both orders are at the same prices. ${rc(rng, [`What is the total cost of ${want}?`, `Find the cost of ${want}, bought together.`])}`,
                answer: String(cost), answerDisplay: `$\\$${cost}$`, worked: `Call the prices $x$ and $y$ dollars: ${work}. The total is $${O.x} + ${O.y} = ${cost}$ dollars`, diagram: O.diagram,
            };
        },
        function missingCounts(rng) {
            const scores = [1, 2, 3, 4, 5], f = scores.map(() => ri(rng, 1, 7)), i = ri(rng, 0, 2), j = ri(rng, i + 1, 4), N = f.reduce((t, n) => t + n, 0), T = f.reduce((t, n, k) => t + n * scores[k], 0), mean = T / N;
            if (!Number.isInteger(mean * 10) || f[i] === f[j] || (N % 5)) return null;
            const known = f.reduce((t, n, k) => (k === i || k === j ? t : t + n), 0), knownT = f.reduce((t, n, k) => (k === i || k === j ? t : t + n * scores[k]), 0);
            const p = [1, 1, N - known], q = [scores[i], scores[j], T - knownT];
            return {
                clue: `$${N}$ students took a quiz, and their mean score was $${mean}$. ${rc(rng, ['Find the missing frequencies $x$ and $y$.', 'Use the total and the mean to find $x$ and $y$.'])}`,
                ...pairAnswer(f[i], f[j]), worked: `The frequencies add to $${N}$: $${equation(p)}$. The scores add to $${mean} \\times ${N} = ${T}$: $${equation(q)}$. ${eliminate(q, p)}`,
                diagram: table(['Score', ...scores.map(String)], [['Frequency', ...f.map((n, k) => (k === i ? 'x' : k === j ? 'y' : String(n)))]]),
            };
        },
        function trip(rng) {
            const [[one, a], [two, b]] = rc(rng, [[['Walk', [4, 6]], ['Bus', [30, 50]]], [['Cycle', [12, 20]], ['Drive', [50, 80]]], [['Drive', [60, 80]], ['Train', [90, 120]]], [['Walk', [4, 6]], ['Cycle', [15, 24]]]]);
            const u = ri(rng, a[0], a[1]), w = ri(rng, b[0], b[1]), x = ri(rng, 1, 3), y = ri(rng, 1, 3), D = u * x + w * y;
            if ((u > 10 && u % 5) || (w > 24 && w % 10) || x === y || (one === 'Walk' && x > 2)) return null;
            return {
                clue: `The table shows a trip in two parts. It takes $${x + y}$ hours and covers $${D}$ km. ${rc(rng, ['Find $x$ and $y$.', `How long is each part? Find $x$ and $y$.`])}`,
                ...pairAnswer(x, y), worked: `Distance is speed times time: ${both([1, 1, x + y], [u, w, D])}. ${eliminate([u, w, D], [1, 1, x + y])}`,
                diagram: table(['Part', 'Speed', 'Time'], [[one, `${u} km/h`, 'x hours'], [two, `${w} km/h`, 'y hours']]),
            };
        },
        function offTheGrid(rng) {
            // both lines cross the y-axis and go through a second marked corner of the grid; they meet outside it
            const m = rc(rng, [1, 2, -1, -2]), n = rc(rng, [1, 2, 3, -1]), c = ri(rng, -5, 5), k = ri(rng, -5, 5), x = (k - c) / (m - n), y = m * x + c;
            if (m === n || !Number.isInteger(x) || (Math.abs(x) <= 7 && Math.abs(y) <= 7) || Math.abs(x) > 12 || Math.abs(y) > 20) return null;
            const second = (g, t) => [1, 2, -1, -2].map(i => [i, g * i + t]).find(([, v]) => Math.abs(v) <= 5), A = second(m, c), B = second(n, k), line = (g, t) => `y = ${tex({ x: g, '': t })}`;
            if (!A || !B) return null;
            const [f, g, r, s] = m > n ? [m, n, k, c] : [n, m, c, k], step = f - g === 1 ? '' : `$${f - g}x = ${r - s}$ and `;
            return {
                clue: rc(rng, ['These two lines meet outside the grid. Write the equation of each line, then find where they meet.', 'If these two lines were longer, where would they meet? Find their equations first.']),
                answer: `(${x}, ${y})`, answerDisplay: `$(${x}, ${y})$`, worked: `The lines are $${line(m, c)}$ and $${line(n, k)}$. They meet where $${tex({ x: m, '': c })} = ${tex({ x: n, '': k })}$, so ${step}$x = ${x}$. Then $y = ${m === 1 || m === -1 ? (m < 0 ? -x : x) : `${m} \\times ${x < 0 ? `(${x})` : x}`}${c ? ` ${signed(c)}` : ''} = ${y}$`,
                diagram: { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -6, yMax: 6, lines: [{ m, c }, { m: n, c: k, color: 'm' }], points: [[0, c, undefined], [...A, undefined], [0, k, undefined], [...B, undefined]] },
            };
        },
        function areaFromSides(rng) {
            const x = ri(rng, 3, 12), y = ri(rng, 2, 10), a = ri(rng, 2, 3), P = 2 * (a * x + y), A = made(1, -1, x, y);
            if (A[2] < 1 || !inScale([a * x, y], 2.8) || a * x < 1.15 * y) return null;
            const p = [a, 1, P / 2];
            return {
                clue: `${rc(rng, [`The perimeter of this rectangle is $${P}$ cm, and $x$ is $${A[2]}$ more than $y$.`, `It is $${P}$ cm around this rectangle, and $x - y = ${A[2]}$.`])} Find its area.`,
                answer: String(a * x * y), answerDisplay: `$${a * x * y}$ cm²`, worked: `Half of the perimeter is $${equation(p)}$, and $${equation(A)}$. ${eliminate(p, A)}. The area is $${a * x} \\times ${y} = ${a * x * y}$ cm²`,
                diagram: given(straight('R', { W: a * x, H: y }, '', [0, 1], { 0: `${a}x cm`, 1: 'y cm' })),
            };
        },
        function sectors(rng) {
            const N = rc(rng, [40, 60, 72, 90, 120]), K = rc(rng, [90, 120, 60]), k = N * K / 360, c = ri(rng, 2, 20), x = (N - k + c) / 2, y = x - c, deg = (n) => n * 360 / N;
            if (![k, x, y].every(Number.isInteger) || y < 4 || deg(y) < 40 || deg(x) > 200) return null;
            const [names, all, more] = rc(rng, [
                [['Walk', 'Bus', 'Car'], 'students were asked how they get to school', 'walk than catch the bus'],
                [['Cats', 'Dogs', 'Birds'], 'people chose their favourite pet', 'chose cats than dogs'],
                [['Plain', 'Fruit', 'Nut'], 'muffins are on a tray', 'are plain than fruit'],
            ]);
            return {
                clue: `$${N}$ ${all}. The sector for ${names[2]} is $${K}$°, and $${c}$ more ${more}. ${rc(rng, ['The letters stand for numbers, not angles. Find $x$ and $y$.', `Find $x$ and $y$, the numbers for ${names[0]} and ${names[1]}.`])}`,
                ...pairAnswer(x, y), worked: `${names[2]}: ${fraction(K, 360).answerDisplay} of $${N}$ is $${k}$. So $x + y = ${N - k}$ and $x - y = ${c}$. ${eliminate([1, 1, N - k], [1, -1, c])}`,
                diagram: { type: 'sector-graph', essential: true, parts: [{ name: names[0], share: deg(x), s: 'x' }, { name: names[1], share: deg(y), s: 'y' }, { name: names[2], share: K, s: `${K}°` }] },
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

export const EXAM_OPS = { 'Equations': { 'simultaneous': { fn: generate, exclusive: false } } };
