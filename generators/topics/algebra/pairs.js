// generators/topics/algebra/pairs.js — two linear equations in x and y (MA5-EQU-P-02).
// algebraPairs() gives the equations on their own (Algebra: simultaneous). equationPairs() reads graphs and stories
// (Equations: simultaneous), so the two skills never print the same question.
// Easy adds, subtracts or substitutes once. Medium multiplies one equation, or substitutes an expression. Hard
// multiplies both, tidies the equations up first, or writes them from the facts in a story.

import { gcd, rc, ri } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { groupLong, nonZero } from '../../shared/number.js';
import { signed, tex } from '../../shared/expressions.js';
import { eliminate, equation, made, multiplied, pairAnswer, substitute } from '../../shared/simultaneous.js';

const attempt = firstOf(400);
const LEADS = ['Solve:', 'Solve simultaneously:', 'Solve this pair of equations:', 'Find $x$ and $y$:'];
const lines = (rng, first, second, leads = LEADS) => `${rc(rng, leads)}\n$${first}$\n$${second}$`;
const either = (rng, a, b) => (rng() < 0.5 ? [a, b] : [b, a]);
const line = (m, c = 0) => `y = ${tex({ x: m, '': c })}`;
/** Values for x and y: positive for the first equations a student meets, either sign later. */
const values = (rng, easy) => (easy ? [ri(rng, 1, 9), ri(rng, 1, 9)] : [nonZero(rng, -5, 8), nonZero(rng, -5, 8)]);
/** No equation should be a multiple of a smaller one. */
const lowest = ([a, b, r]) => gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(r)) === 1;
/** Two equations that need exactly n of them multiplied before a letter goes, without large numbers on the way. */
function twoLines(rng, n, top, [x, y]) {
    const p = made(ri(rng, 1, top), nonZero(rng, -top, top), x, y), q = made(ri(rng, 1, top), nonZero(rng, -top, top), x, y);
    const det = Math.abs(p[0] * q[1] - p[1] * q[0]);
    return det && det < 24 && multiplied(p, q) === n && lowest(p) && lowest(q) ? [p, q] : null;
}
const solved = (rng, p, q, x, y) => ({ clue: lines(rng, equation(p), equation(q)), ...pairAnswer(x, y), worked: eliminate(p, q) });

const equations = {
    Easy: [
        function sumAndDifference(rng) {
            const [x, y] = values(rng, true);
            return x > y ? solved(rng, made(1, 1, x, y), made(1, -1, x, y), x, y) : null;
        },
        function once(rng) {
            const [x, y] = values(rng, true), pq = twoLines(rng, 0, 4, [x, y]);
            return pq && pq.every(e => e[2] > 0) ? solved(rng, ...pq, x, y) : null;
        },
        function known(rng) {
            const [x, y] = values(rng, true), a = ri(rng, 2, 5), b = rc(rng, [-2, -1, 1, 2, 3]), p = made(a, b, x, y);
            return p[2] > 0 ? { clue: lines(rng, ...either(rng, equation(p), `y = ${y}`)), ...pairAnswer(x, y), worked: `Substitute $y = ${y}$: $${a}x ${signed(b * y)} = ${p[2]}$, so $${a}x = ${a * x}$ and $x = ${x}$` } : null;
        },
        function inTermsOf(rng) {
            const [x, y] = values(rng, true), times = rng() < 0.4, m = times ? y / x : 1, c = times ? 0 : y - x, p = made(1, 1, x, y);
            return (times ? m > 1 && Number.isInteger(m) : c) ? { clue: lines(rng, line(m, c), equation(p)), ...pairAnswer(x, y), worked: substitute([m, c], p) } : null;
        },
    ],
    Medium: [
        function multiplyOne(rng) {
            const [x, y] = values(rng), pq = twoLines(rng, 1, 6, [x, y]);
            return pq && solved(rng, ...pq, x, y);
        },
        function multiplySimple(rng) {
            const [x, y] = values(rng), a = ri(rng, 2, 6), b = nonZero(rng, -5, 5), p = made(a, b, x, y), q = made(1, rc(rng, [1, 1, -1]), x, y);
            return multiplied(p, q) === 1 && a * q[1] !== b && lowest(p) ? { ...solved(rng, p, q, x, y), clue: lines(rng, ...either(rng, equation(p), equation(q))) } : null;
        },
        function putIn(rng) {
            const [x, y] = values(rng), m = nonZero(rng, -3, 4), c = y - m * x, p = made(ri(rng, 1, 5), nonZero(rng, -3, 3), x, y);
            return c && Math.abs(c) < 13 && p[0] + p[1] * m > 0 && (Math.abs(p[1]) > 1 || Math.abs(m) > 1) ? { clue: lines(rng, line(m, c), equation(p)), ...pairAnswer(x, y), worked: substitute([m, c], p) } : null;
        },
        function equalLines(rng) {
            const [x, y] = values(rng), m = nonZero(rng, -3, 6), n = nonZero(rng, -4, 5), c = y - m * x, d = y - n * x, k = m - n;
            if (k < 2 || !c || !d || Math.abs(c) > 20 || Math.abs(d) > 20) return null;
            return {
                clue: lines(rng, ...either(rng, line(m, c), line(n, d))), ...pairAnswer(x, y),
                worked: `Both expressions equal $y$: $${tex({ x: m, '': c })} = ${tex({ x: n, '': d })}$, so $${k}x = ${d - c}$ and $x = ${x}$. Then $y = ${m === 1 ? '' : m === -1 ? '-' : `${m} \\times `}${x < 0 && m !== 1 ? `(${x})` : x} ${signed(c)} = ${y}$`,
            };
        },
    ],
    Hard: [
        function multiplyBoth(rng) {
            const [x, y] = values(rng), pq = twoLines(rng, 2, 7, [x, y]);
            return pq && pq.every(e => gcd(e[0], Math.abs(e[1])) === 1) ? solved(rng, ...pq, x, y) : null;
        },
        function fractions(rng) {
            const [a, b] = rc(rng, [[2, 3], [3, 2], [2, 5], [3, 4], [4, 3], [2, 4], [4, 6], [3, 5], [5, 2]]), x = a * ri(rng, 1, 5), y = b * nonZero(rng, -3, 5), g = gcd(a, b), L = a * b / g, sign = rc(rng, [1, 1, -1]);
            const S = x / a + sign * y / b, p = [L / a, sign * L / b, L * S], q = made(1, rc(rng, [1, -1]), x, y);
            if (!S || p[0] * q[1] === p[1] * q[0]) return null;
            return {
                clue: lines(rng, `\\dfrac{x}{${a}} ${sign < 0 ? '-' : '+'} \\dfrac{y}{${b}} = ${S}`, equation(q)), ...pairAnswer(x, y),
                worked: `Clear the fractions by multiplying by $${L}$: $${equation(p)}$. ${eliminate(p, q)}`,
            };
        },
        function rearranged(rng) {
            const [x, y] = values(rng), [p, q] = twoLines(rng, 1, 5, [x, y]) || [];
            if (!p || !p[2] || !q[2]) return null;
            // ax = r − by, and dy = s − cx
            return {
                clue: lines(rng, `${tex({ x: p[0] })} = ${tex({ y: -p[1], '': p[2] })}`, q[1] > 0 ? `${tex({ y: q[1] })} = ${tex({ x: -q[0], '': q[2] })}` : `${tex({ x: q[0], '': -q[2] })} = ${tex({ y: -q[1] })}`), ...pairAnswer(x, y),
                worked: `Rearrange to $${equation(p)}$ and $${equation(q)}$. ${eliminate(p, q)}`,
            };
        },
        function brackets(rng) {
            const [x, y] = values(rng), a = ri(rng, 2, 4), b = rc(rng, [1, -1]), c = nonZero(rng, -5, 5), k = a * (x + b * y + c), d = ri(rng, 2, 4), n = nonZero(rng, -5, 5), m = nonZero(rng, -4, 4), r = d * (x + n) + m * y;
            const p = [a, a * b, k - a * c], q = [d, m, r - d * n];
            if (!k || !r || p[0] * q[1] === p[1] * q[0] || multiplied(p, q) !== 1) return null;
            return {
                clue: lines(rng, `${a}(${tex({ x: 1, y: b, '': c })}) = ${k}`, `${d}(x ${signed(n)}) ${m < 0 ? '-' : '+'} ${tex({ y: Math.abs(m) })} = ${r}`), ...pairAnswer(x, y),
                worked: `Expand and collect: $${equation(p)}$ and $${equation(q)}$. ${eliminate(p, q)}`,
            };
        },
    ],
};

// ── Graphs and stories ───────────────────────────────────────────────────────
const LET = (rng, a, b) => rc(rng, [`Let $x$ be ${a} and $y$ be ${b}. Find $x$ and $y$.`, `Find $x$, ${a}, and $y$, ${b}.`]);
/** What x and y stand for, and how a total and a difference read. Each row: [x, y, total sentence, difference sentence, range]. */
const TOTALS = [
    ['the price of a muffin in dollars', 'the price of a scone in dollars', (t) => `A muffin and a scone together cost $\\$${t}$.`, (d) => `The muffin costs $\\$${d}$ more than the scone.`, 9],
    ['the number of tulips', 'the number of roses', (t) => `A garden has $${t}$ tulips and roses altogether.`, (d) => `There are $${d}$ more tulips than roses.`, 40],
    ['the number of girls', 'the number of boys', (t) => `A choir has $${t}$ girls and boys altogether.`, (d) => `There are $${d}$ more girls than boys.`, 30],
    ['the length of the longer piece in cm', 'the length of the shorter piece in cm', (t) => `A $${t}$ cm ribbon is cut into two pieces.`, (d) => `One piece is $${d}$ cm longer than the other.`, 60],
    ['the larger number', 'the smaller number', (t) => `Two numbers add to $${t}$.`, (d) => `Their difference is $${d}$.`, 40],
];
const ITEMS = [['pie', 'pies', 'drink', 'drinks', [4, 9], [2, 5]], ['pen', 'pens', 'ruler', 'rulers', [2, 6], [1, 4]], ['sandwich', 'sandwiches', 'juice', 'juices', [5, 11], [3, 6]], ['adult ticket', 'adult tickets', 'child ticket', 'child tickets', [9, 20], [4, 12]], ['burger', 'burgers', 'salad', 'salads', [7, 14], [5, 11]]];
const count = (n, one, some) => `$${n}$ ${n === 1 ? one : some}`;
/** Two orders at the same prices, with the number of equations to multiply. */
function orders(rng, n) {
    const [one, some, other, others, px, py] = rc(rng, ITEMS), x = ri(rng, ...px), y = ri(rng, ...py), p = made(ri(rng, 1, 6), ri(rng, 1, 6), x, y), q = made(ri(rng, 1, 6), ri(rng, 1, 6), x, y);
    if (x === y || p[0] * q[1] === p[1] * q[0] || multiplied(p, q) !== n || (n < 2 && (p[0] + p[1] > 8 || q[0] + q[1] > 8))) return null;
    const cost = (e) => `${count(e[0], one, some)} and ${count(e[1], other, others)} cost $\\$${e[2]}$`;
    return { clue: `${cost(p)}. At the same prices, ${cost(q)}. ${LET(rng, `the price of one ${one} in dollars`, `the price of one ${other} in dollars`)}`, ...pairAnswer(x, y), worked: `$${equation(p)}$ and $${equation(q)}$. ${eliminate(p, q)}` };
}
const setUp = (p, q) => `$${equation(p)}$ and $${equation(q)}$. ${eliminate(p, q)}`;

const stories = {
    Easy: [
        function crossingLines(rng) {
            const x = nonZero(rng, -4, 4), y = ri(rng, -4, 4), m = nonZero(rng, -3, 3), n = nonZero(rng, -3, 3), c = y - m * x, d = y - n * x;
            if (m === n || Math.abs(c) > 7 || Math.abs(d) > 7) return null;
            const [L, M] = [line(m, c), line(n, d)];
            return {
                clue: rc(rng, [`The lines $${L}$ and $${M}$ are plotted on the grid. Read the point where they meet to solve the pair of equations.`, `Use this graph to solve $${L}$ and $${M}$ simultaneously.`]), ...pairAnswer(x, y),
                worked: `The lines cross at $(${x}, ${y})$, so $x = ${x}$ and $y = ${y}$`,
                diagram: { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8, lines: [{ m, c, label: L.replace(/-/g, '−') }, { m: n, c: d, label: M.replace(/-/g, '−'), color: 'm' }], points: [[x, y, undefined]] },
            };
        },
        function totalAndDifference(rng) {
            const [a, b, total, difference, top] = rc(rng, TOTALS), y = ri(rng, 2, top - 1), x = ri(rng, y + 1, top), [p, q] = [made(1, 1, x, y), made(1, -1, x, y)];
            return { clue: `${total(x + y)} ${difference(x - y)} ${LET(rng, a, b)}`, ...pairAnswer(x, y), worked: setUp(p, q) };
        },
        (rng) => orders(rng, 0),
        function timesAsMany(rng) {
            const [some, other] = rc(rng, [['ducks', 'hens'], ['cars', 'bikes'], ['red counters', 'blue counters']]);
            const m = ri(rng, 2, 6), x = ri(rng, 3, 12), y = m * x, T = x + y;
            return {
                clue: `There are $${T}$ ${some} and ${other} altogether, with ${m === 2 ? 'twice' : `$${m}$ times`} as many ${other} as ${some}. ${LET(rng, `the number of ${some}`, `the number of ${other}`)}`, ...pairAnswer(x, y),
                worked: `$x + y = ${T}$ and $y = ${m}x$. ${substitute([m, 0], [1, 1, T])}`,
            };
        },
    ],
    Medium: [
        (rng) => orders(rng, 1),
        function whereTheyCross(rng) {
            const [x, y] = values(rng), pq = twoLines(rng, 1, 5, [x, y]);
            return pq && {
                clue: rc(rng, [`Where do the lines $${equation(pq[0])}$ and $${equation(pq[1])}$ cross? Give the values of $x$ and $y$.`, `The graphs of $${equation(pq[0])}$ and $${equation(pq[1])}$ meet at one point. Find its $x$ and $y$ values.`]),
                ...pairAnswer(x, y), worked: eliminate(...pq),
            };
        },
        function twoNumbers(rng) {
            const [x, y] = [ri(rng, 3, 20), ri(rng, 2, 20)], b = ri(rng, 2, 5), a = rc(rng, [1, 1, -1]), [p, q] = [made(1, a, x, y), made(b, rc(rng, [2, 3]), x, y)];
            if (x === y || p[2] < 1 || p[0] * q[1] === p[1] * q[0] || multiplied(p, q) !== 1) return null;
            const n = ['', '', 'Twice', 'Three times', 'Four times', 'Five times'];
            return {
                clue: `${a > 0 ? `Two numbers, $x$ and $y$, add to $${p[2]}$.` : `The number $x$ is $${p[2]}$ more than the number $y$.`} ${n[b]} $x$ plus ${n[q[1]].toLowerCase()} $y$ is $${q[2]}$. ${rc(rng, ['Find $x$ and $y$.', 'What are the two numbers?'])}`,
                ...pairAnswer(x, y), worked: setUp(p, q),
            };
        },
        function fixedFee(rng) {
            const [who, fee, one, many, py, px] = rc(rng, [
                ['A plumber', 'call-out fee', 'hour', 'hours', [40, 90], [55, 95]], ['A taxi', 'flag fall', 'kilometre', 'kilometres', [4, 9], [2, 4]], ['A hire shop', 'booking fee', 'day', 'days', [10, 30], [15, 45]]]);
            const a = ri(rng, 2, 5), c = a + ri(rng, 2, 5), y = ri(rng, ...py), x = ri(rng, ...px), [p, q] = [made(a, 1, x, y), made(c, 1, x, y)];
            return {
                clue: `${who} charges a ${fee} plus the same amount for each ${one}. The cost is $\\$${p[2]}$ for $${a}$ ${many} and $\\$${q[2]}$ for $${c}$ ${many}. ${LET(rng, `the cost of each ${one} in dollars`, `the ${fee} in dollars`)}`,
                ...pairAnswer(x, y), worked: setUp(p, q),
            };
        },
    ],
    Hard: [
        (rng) => orders(rng, 2),
        function tickets(rng) {
            const a = ri(rng, 9, 20), b = ri(rng, 4, 12), x = ri(rng, 12, 90), y = ri(rng, 12, 90), [p, q] = [made(1, 1, x, y), made(a, b, x, y)];
            return a > b + 2 && x !== y ? {
                clue: `Adult tickets cost $\\$${a}$ and child tickets cost $\\$${b}$. A total of $${x + y}$ tickets were sold for $\\$${groupLong(q[2])}$. ${LET(rng, 'the number of adult tickets', 'the number of child tickets')}`,
                ...pairAnswer(x, y), worked: setUp(p, q),
            } : null;
        },
        function coins(rng) {
            const [a, b] = rc(rng, [[10, 20], [20, 50], [10, 50], [5, 20], [5, 10]]), x = ri(rng, 3, 18), y = ri(rng, 3, 18), V = a * x + b * y;
            return x !== y ? {
                clue: `A purse holds $${x + y}$ coins, all of them $${a}$-cent or $${b}$-cent coins, worth $\\$${(V / 100).toFixed(2)}$ altogether. ${LET(rng, `the number of $${a}$-cent coins`, `the number of $${b}$-cent coins`)}`,
                ...pairAnswer(x, y), worked: `In cents, ${setUp(made(1, 1, x, y), made(a, b, x, y))}`,
            } : null;
        },
        function ages(rng) {
            const k = rc(rng, [2, 2, 3]), ahead = ri(rng, 2, 12), y = ri(rng, 5, 30), x = k * (y + ahead) - ahead, S = x + y;
            return x < 80 ? {
                clue: `The sum of two people's ages is $${S}$. In $${ahead}$ years, the older person will be ${k === 2 ? 'twice' : 'three times'} as old as the younger. ${LET(rng, "the older person's age now", "the younger person's age now")}`,
                ...pairAnswer(x, y), worked: `$x + y = ${S}$ and $x + ${ahead} = ${k}(y + ${ahead})$, which is $${equation([1, -k, (k - 1) * ahead])}$. ${eliminate([1, 1, S], [1, -k, (k - 1) * ahead])}`,
            } : null;
        },
        function legs(rng) {
            const [a, b, m, n, some, others, part] = rc(rng, [['hens', 'sheep', 2, 4, 'animals', 'the farm', 'legs'], ['bicycles', 'tricycles', 2, 3, 'bicycles and tricycles', 'the shop', 'wheels'], ['motorbikes', 'cars', 2, 4, 'motorbikes and cars', 'the car park', 'wheels']]);
            const x = ri(rng, 4, 25), y = ri(rng, 4, 25), [p, q] = [made(1, 1, x, y), made(m, n, x, y)], animals = part === 'legs';
            return x !== y ? {
                clue: `${animals ? `A farmer has $${x + y}$ hens and sheep` : `There are $${x + y}$ ${some} in ${others}`}, with $${q[2]}$ ${part} altogether. ${LET(rng, `the number of ${a}`, `the number of ${b}`)}`,
                ...pairAnswer(x, y), worked: setUp(p, q),
            } : null;
        },
        function current(rng) {
            const y = ri(rng, 1, 4), x = ri(rng, y + 4, 16), down = ri(rng, 2, 4), D = down * (x + y), back = D / (x - y);
            return Number.isInteger(back) && back <= 8 ? {
                clue: `A boat takes $${down}$ hours to go $${D}$ km down a river and $${back}$ hours to come back. ${LET(rng, 'its speed in still water in km/h', 'the speed of the current in km/h')}`,
                ...pairAnswer(x, y), worked: `Down the river the speed is $x + y = ${D} \\div ${down} = ${x + y}$, and back it is $x - y = ${D} \\div ${back} = ${x - y}$. ${eliminate([1, 1, x + y], [1, -1, x - y])}`,
            } : null;
        },
        function mixture(rng) {
            const [a, b, what] = rc(rng, [['cashews', 'peanuts', 'nuts'], ['dried mango', 'raisins', 'dried fruit'], ['dark beans', 'light beans', 'coffee beans']]), P = ri(rng, 14, 30), Q = ri(rng, 6, 13), x = ri(rng, 2, 12), y = ri(rng, 2, 12), T = x + y, V = P * x + Q * y;
            return x !== y && V % T === 0 ? {
                clue: `A shop mixes ${a} at $\\$${P}$ per kg with ${b} at $\\$${Q}$ per kg to make $${T}$ kg of ${what} worth $\\$${V / T}$ per kg. ${LET(rng, `the mass of ${a} in kg`, `the mass of ${b} in kg`)}`,
                ...pairAnswer(x, y), worked: `The mixture is worth $${T} \\times ${V / T} = ${V}$ dollars, so ${setUp(made(1, 1, x, y), made(P, Q, x, y))}`,
            } : null;
        },
        function digits(rng) {
            const y = ri(rng, 1, 9), x = ri(rng, 1, 9), more = y - x;
            return more > 0 ? {
                clue: `The digits of a two-digit number add to $${x + y}$. When the digits are swapped, the number goes up by $${9 * more}$. ${LET(rng, 'the tens digit', 'the ones digit')}`,
                ...pairAnswer(x, y), worked: `$10y + x = 10x + y + ${9 * more}$, so $9y - 9x = ${9 * more}$ and $y - x = ${more}$. ${eliminate([1, 1, x + y], [-1, 1, more])}`,
            } : null;
        },
        function ratios(rng) {
            const [a, b] = rc(rng, [[1, 2], [2, 3], [3, 4], [3, 5], [2, 5], [1, 3]]), k = ri(rng, 2, 9), x = a * k, y = b * k, more = ri(rng, 2, 12), g = gcd(x + more, y + more), [c, d] = [(x + more) / g, (y + more) / g];
            if (d > 7 || (c === a && d === b)) return null;
            const p = [b, -a, 0], q = [d, -c, more * (c - d)];
            return {
                clue: `Two numbers, $x$ and $y$, are in the ratio $${a}:${b}$. When $${more}$ is added to each number, the ratio is $${c}:${d}$. ${rc(rng, ['Find $x$ and $y$.', 'What are the two numbers?'])}`,
                ...pairAnswer(x, y), worked: `$${tex({ x: b })} = ${tex({ y: a })}$ and $${d === 1 ? '' : d}(x + ${more}) = ${c === 1 ? '' : c}(y + ${more})$, which are $${equation(p)}$ and $${equation(q)}$. ${eliminate(p, q)}`,
            };
        },
    ],
};

const from = (table) => (rng, diff) => {
    const make = rc(rng, table[diff] || table.Medium);
    return attempt(() => make(rng));
};
export const algebraPairs = from(equations);
export const equationPairs = from(stories);
