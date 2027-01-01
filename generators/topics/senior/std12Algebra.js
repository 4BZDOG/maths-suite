// generators/topics/senior/std12Algebra.js — Year 12 Standard 1 and 2, Algebraic relationships
// (MST-12-S1-01, MST-12-S2-01). Both courses share lines that meet, break-even and the graphs of practical
// situations; Standard 2 solves pairs of equations by algebra and studies exponential models further.
// Quadratic and reciprocal relationships are in std12Curves.js.
//   Easy   — read it from the graph, or substitute
//   Medium — complete a table, graph two lines, find a profit
//   Hard   — write the equations, solve, predict and state a limit of the model

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, formula, merged, n, onEdge, only, say, sheet, shown, step, table, thin } from '../../shared/senior.js';
import { without } from '../../shared/senior.js';
import { times } from '../../shared/summary.js';
import { eqn, expr, plus, pointAnswer, pt } from '../../shared/lineTex.js';
import { fourChoices } from '../../../core/choices.js';

// ── Two lines that meet ─────────────────────────────────────────────────────────
const pairAnswer = (x, y) => ({ answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$` });
/** Two lines with whole-number gradients that cross at a grid point: { a: [m, c], b: [m, c], x, y }. */
function crossing(rng) {
    const x = rc(rng, [-3, -2, -1, 1, 2, 3, 4]), y = ri(rng, -3, 4), m = rc(rng, [-3, -2, -1, 1, 2, 3]), k = rc(rng, [-2, -1, 1, 2]);
    const a = [m, y - m * x], b = [k, y - k * x];
    return m === k || Math.abs(a[1]) > 5 || Math.abs(b[1]) > 5 || a[1] === b[1] ? null : { a, b, x, y };
}
/** The plane with the lines on it, each named by its equation when `named`. */
const plane = (lines, points = [], named = false) => ({ type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -6, yMax: 6, lines: lines.map(([m, c]) => ({ m, c, ...(named ? { label: eqn(m, c) } : {}) })), points });
const both = (p) => `$${eqn(...p.a)}$ and $${eqn(...p.b)}$`;
const check = ([m, c], x) => `$${m} \\times ${x < 0 ? `(${x})` : x}${plus(c)} = ${m * x + c}$`;
// Two ways to pay that cost the same at one number of units: [who, unit, one unit, fee range, rate range]
const DEALS = [
    ['Two gyms', 'visits', 'visit', [20, 60, 10], [5, 14]], ['Two phone plans', 'gigabytes', 'gigabyte', [10, 40, 5], [2, 9]], ['Two bike hire shops', 'hours', 'hour', [5, 25, 5], [6, 15]],
    ['Two printers', 'posters', 'poster', [10, 50, 10], [3, 9]], ['Two taxi companies', 'kilometres', 'kilometre', [3, 9, 1], [2, 5]], ['Two streaming plans', 'films', 'film', [6, 20, 2], [2, 6]],
];
/** Plan A with the lower fee and the higher rate, plan B the other way, equal at `x` units. */
function deal(rng, key) {
    const [who, units, one, [lo, hi, s], [r0, r1]] = rcFresh(rng, DEALS, `s12 deal ${key}`), x = ri(rng, 3, 9), F = step(rng, lo, hi, s), r = ri(rng, r0 + 1, r1), d = ri(rng, 1, r - r0), G = F + d * x;
    return G > F ? { who, units, one, x, a: [r, F], b: [r - d, G], y: r * x + F } : null;
}
const costOf = ([m, c]) => `C = ${c} + ${m === 1 ? '' : m}n`;
/** Two straight lines from the vertical axis, with the scale set by where they end. */
function dealGraph(D, more = {}) {
    const to = D.x + ri(() => 0.5, 2, 4), top = Math.max(D.a[0] * to + D.a[1], D.b[0] * to + D.b[1]), yStep = [5, 10, 20, 25, 50, 100, 200, 500, 1000].find(s => top / s <= 7);
    return { type: 'curves', essential: true, x: [0, to], y: [0, Math.ceil(top / yStep) * yStep], xStep: 1, yStep, xTitle: `${D.units[0].toUpperCase()}${D.units.slice(1)}`, yTitle: 'Cost ($)', curves: [{ f: 'poly', c: [D.a[1], D.a[0]], label: 'A' }, { f: 'poly', c: [D.b[1], D.b[0]], label: 'B' }], ...more };
}
const onGrid = (g, y) => Number.isInteger(y / g.yStep);

const SIMULTANEOUS = {
    Easy: [
        function readMeet(rng) {
            const p = crossing(rng);
            return p && { clue: 'Write the coordinates of the point where the two lines meet.', ...pointAnswer(p.x, p.y), worked: `The lines cross at $x = ${p.x}$ and $y = ${p.y}$`, diagram: plane([p.a, p.b]) };
        },
        function readSolution(rng) {
            const p = crossing(rng);
            return p && { clue: `The graph shows ${both(p)}. Solve the two equations simultaneously.`, ...pairAnswer(p.x, p.y), worked: `The solution is the point where the lines cross: ${pt(p.x, p.y)}`, diagram: plane([p.a, p.b], [], true) };
        },
        function isSolution(rng) {
            const p = crossing(rng), yes = rng() < 0.5;
            if (!p) return null;
            const x = yes ? p.x : p.x + rc(rng, [-1, 1]), y = p.a[0] * x + p.a[1];
            return { clue: `Is ${pt(x, y)} the solution of ${both(p)}?`, ...say(yes ? 'Yes' : 'No'), worked: `First line: ${check(p.a, x)}. Second line: ${check(p.b, x)}. ${yes ? 'Both are true' : 'The point is not on the second line'}` };
        },
        function samePrice(rng) {
            const D = deal(rng, 'same'), g = D && dealGraph(D);
            return D && { clue: `${D.who}, A and B, have different charges. For how many ${D.units} do they cost the same?`, ...amount(D.x), worked: `The lines cross at $${D.x}$ ${D.units}`, diagram: g };
        },
        function cheaperAt(rng) {
            const D = deal(rng, 'cheap'), g = D && dealGraph(D), k = D && rc(rng, [D.x - 2, D.x + 2]);
            return D && { clue: `${D.who}, A and B, have different charges. Which is cheaper for ${n(k)} ${k === 1 ? D.one : D.units}?`, ...say(k < D.x ? 'A' : 'B'), worked: `At $${k}$, line ${k < D.x ? 'A' : 'B'} is lower`, diagram: g };
        },
        function parallel(rng) {
            const m = rc(rng, [-3, -2, 2, 3]), c = ri(rng, 1, 4), d = -ri(rng, 1, 4);
            return { clue: `The graph shows $${eqn(m, c)}$ and $${eqn(m, d)}$. How many solutions does this pair of equations have?`, ...say('None'), worked: `Both lines have a gradient of $${m}$, so they are parallel and never meet`, diagram: plane([[m, c], [m, d]]) };
        },
    ],
    Medium: [
        function graphBoth(rng) {
            const p = crossing(rng);
            return p && { clue: `Graph ${both(p)} on the number plane. Then write the solution.`, ...pairAnswer(p.x, p.y), worked: `Plot each y-intercept, ${pt(0, p.a[1])} and ${pt(0, p.b[1])}, and use each gradient. The lines meet at ${pt(p.x, p.y)}`, diagram: plane([]), answerDiagram: plane([p.a, p.b], [[p.x, p.y]], true) };
        },
        function addLine(rng) {
            const p = crossing(rng);
            return p && { clue: `The graph shows $${eqn(...p.a)}$. Draw $${eqn(...p.b)}$ on the same axes and find where the lines meet.`, ...pointAnswer(p.x, p.y), worked: `The new line passes through ${pt(0, p.b[1])} with a gradient of $${p.b[0]}$. The lines meet at ${pt(p.x, p.y)}`, diagram: plane([p.a], [], true), answerDiagram: plane([p.a, p.b], [[p.x, p.y]], true) };
        },
        function fromTables(rng) {
            const x = ri(rng, 1, 4), m = ri(rng, 1, 5), k = -ri(rng, 1, 4), y = ri(rng, 3, 12), f = (v) => m * (v - x) + y, g = (v) => k * (v - x) + y, xs = times(6, i => i);
            return { clue: 'The table gives values for two straight lines. At which point do they meet?', ...pointAnswer(x, y), worked: `Both lines have $y = ${y}$ when $x = ${x}$`, diagram: table(['x', ...xs], [['Line 1', ...xs.map(f)], ['Line 2', ...xs.map(g)]]) };
        },
        function saving(rng) {
            const D = deal(rng, 'save'), k = D && D.x + ri(rng, 2, 6);
            if (!D) return null;
            const [A, B] = [D.a, D.b].map(([m, c]) => m * k + c);
            return { clue: `${D.who} charge, in dollars, A: $${costOf(D.a)}$ and B: $${costOf(D.b)}$, where $n$ is the number of ${D.units}. How much is saved by choosing B for ${n(k)} ${D.units}?`, ...cashAnswer(A - B), worked: `A: $${D.a[1]} + ${D.a[0]} \\times ${k} = ${A}$. B: $${D.b[1]} + ${D.b[0]} \\times ${k} = ${B}$. $${A} - ${B} = ${A - B}$` };
        },
        function meaning(rng) {
            const D = deal(rng, 'mean'), g = D && dealGraph(D);
            if (!D || !onGrid(g, D.y)) return null;
            return { ...mcq(rng, `The graph shows the charges of ${D.who.toLowerCase()}. What does the point $(${D.x}, ${D.y})$ mean?`, [`Both cost $\\$${D.y}$ for $${D.x}$ ${D.units}`, `A is always cheaper than B`, `Both cost $\\$${D.x}$ for $${D.y}$ ${D.units}`, `Each ${D.one} costs $\\$${D.y}$`]), worked: `The lines cross there, so the two charges are equal`, diagram: g };
        },
        function whichWhen(rng) {
            const D = deal(rng, 'when'), g = D && dealGraph(D);
            return D && { clue: `For what numbers of ${D.units} is B cheaper than A?`, ...say(`More than $${D.x}$`), worked: `The lines cross at $${D.x}$. To the right of this, line B is below line A`, diagram: g };
        },
    ],
    Hard: [
        function writeAndGraph(rng) {
            const D = deal(rng, 'write');
            return D && { clue: `Of ${D.who.toLowerCase()}, A charges ${cash(D.a[1])} plus ${cash(D.a[0])} for each ${D.one}, and B charges ${cash(D.b[1])} plus ${cash(D.b[0])}. Graph both charges to find when they are equal, and the cost then.`, ...say(`$${D.x}$ ${D.units}, costing ${cash(D.y)}`), worked: `A: $${costOf(D.a)}$ and B: $${costOf(D.b)}$\nThe lines meet at $n = ${D.x}$\n$C = ${D.a[1]} + ${D.a[0]} \\times ${D.x} = ${D.y}$`, diagram: { ...dealGraph(D), curves: [] , points: [] }, answerDiagram: dealGraph(D, { points: [{ x: D.x, y: D.y }] }) };
        },
        function walkers(rng) {
            const v = ri(rng, 3, 6), w = v + ri(rng, 2, 6), t = ri(rng, 2, 5), h = (w - v) * t, [a, b] = [pickName(rng), pickName(rng)];
            return a === b ? null : { clue: `${a} starts ${n(h)} km ahead and walks at ${n(v)} km/h. ${b} starts at the same time and rides at ${n(w)} km/h. Write an equation for each distance $d$ after $t$ hours, then find when ${b} catches up.`, ...say(`After $${t}$ hours`), worked: `${a}: $d = ${v}t + ${h}$. ${b}: $d = ${w}t$\nThe graphs meet where the distances are equal\nAt $t = ${t}$, $${v} \\times ${t} + ${h} = ${w * t}$ and $${w} \\times ${t} = ${w * t}$` };
        },
        function tanks(rng) {
            const x = ri(rng, 4, 12), out = ri(rng, 3, 9), inn = ri(rng, 2, 8), y = ri(rng, 20, 60), A = y + out * x, B = y - inn * x;
            return B < 0 ? null : { clue: `Tank A holds ${n(A)} L and loses ${n(out)} L each minute. Tank B holds ${n(B)} L and gains ${n(inn)} L each minute. When do they hold the same amount, and how much is it?`, ...say(`After $${x}$ minutes, $${y}$ L`), worked: `A: $V = ${A} - ${out}t$. B: $V = ${B} + ${inn}t$\nThe gap of $${A - B}$ L closes by $${out + inn}$ L a minute: $\\frac{${A - B}}{${out + inn}} = ${x}$\n$${A} - ${out} \\times ${x} = ${y}$` };
        },
        function bestChoice(rng) {
            const D = deal(rng, 'best'), k = D && D.x + rc(rng, [-2, 3, 5]);
            if (!D || k < 2) return null;
            const [A, B] = [D.a, D.b].map(([m, c]) => m * k + c), low = Math.min(A, B);
            return { clue: `${D.who} charge A: $${costOf(D.a)}$ and B: $${costOf(D.b)}$, in dollars, for $n$ ${D.units}. ${pickName(rng)} needs ${n(k)} ${D.units}. Which is the better choice, and by how much?`, ...say(`${A < B ? 'A' : 'B'}, by ${cash(Math.abs(A - B))}`), worked: `A: $${D.a[1]} + ${D.a[0]} \\times ${k} = ${A}$\nB: $${D.b[1]} + ${D.b[0]} \\times ${k} = ${B}$\n$${Math.max(A, B)} - ${low} = ${Math.abs(A - B)}$` };
        },
        function missingFee(rng) {
            const D = deal(rng, 'fee');
            return D && { clue: `Plan A costs $C = ${D.a[1]} + ${D.a[0]}n$ dollars for $n$ ${D.units}. Plan B charges ${cash(D.b[0])} for each ${D.one} plus a fixed fee. Both cost the same for ${n(D.x)} ${D.units}. Find the fixed fee of plan B.`, ...cashAnswer(D.b[1]), worked: `Plan A costs $${D.a[1]} + ${D.a[0]} \\times ${D.x} = ${D.y}$\nThe ${D.units} of plan B cost $${D.b[0]} \\times ${D.x} = ${D.b[0] * D.x}$\n$${D.y} - ${D.b[0] * D.x} = ${D.b[1]}$` };
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const SIMULTANEOUS_MORE = {
    Hard: [
        /** A third line through the point where two others meet: solve the pair, then substitute into the new equation. */
        function throughMeet(rng) {
            const p = crossing(rng);
            if (!p) return null;
            const g = rc(rng, [-3, -2, -1, 1, 2, 3].filter(v => v !== p.a[0] && v !== p.b[0])), c = p.y - g * p.x;
            return Math.abs(c) > 12 ? null : { clue: `The graph shows ${both(p)}. A third line passes through the point where they meet, with gradient $${g}$. Find the y-intercept of the third line.`, ...amount(c), worked: `From the graph, the lines meet at ${pt(p.x, p.y)}\nSubstitute into $y = ${g}x + c$ with $x = ${p.x}$ and $y = ${p.y}$\n$${p.y} = ${g} \\times ${p.x < 0 ? `(${p.x})` : p.x} + c$, so $c = ${p.y} - ${g * p.x < 0 ? `(${g * p.x})` : g * p.x} = ${c}$`, diagram: plane([p.a, p.b], [], true) };
        },
    ],
};

// Standard 2 only: the same pairs solved by algebra.
const co = (v) => (v === 1 ? '' : v === -1 ? '-' : v);
const lhs = (a, b) => `${co(a)}x ${b < 0 ? '-' : '+'} ${co(Math.abs(b))}y`;
const ITEMS = [['adult ticket', 'child ticket', [14, 26], [6, 13]], ['coffee', 'muffin', [4, 7], [3, 6]], ['pen', 'notebook', [2, 4], [5, 9]], ['large pizza', 'drink', [15, 24], [3, 5]], ['chair', 'table', [25, 45], [60, 120]]];
/** "$3x = 12$, so $x = 4$", or "$x = 4$" alone when there is nothing to divide by. */
const solved = (k, right, v, x = 'x') => (k === 1 ? `$${x} = ${v}$` : `$${co(k)}${x} = ${right}$, so $${x} = ${v}$`);
const count = (k, s) => `${n(k)} ${s}${k === 1 ? '' : 's'}`;
const ALGEBRAIC = {
    Easy: [
        function substituteKnown(rng) {
            const x = ri(rng, 1, 8), m = ri(rng, 2, 6), c = ri(rng, -6, 9), y = m * x + c;
            return c ? { clue: `Solve simultaneously: $x = ${x}$ and $${eqn(m, c)}$.`, ...pairAnswer(x, y), worked: `Put $x = ${x}$ into the second equation: $y = ${m} \\times ${x}${plus(c)} = ${y}$` } : null;
        },
        function addThem(rng) {
            const x = ri(rng, 2, 12), y = ri(rng, 1, x - 1);
            return { clue: `Solve simultaneously: $x + y = ${x + y}$ and $x - y = ${x - y}$.`, ...pairAnswer(x, y), worked: `Add the equations: $2x = ${2 * x}$, so $x = ${x}$. Then $y = ${x + y} - ${x} = ${y}$` };
        },
    ],
    Medium: [
        function equate(rng) {
            const x = ri(rng, 1, 8), m = ri(rng, 3, 7), k = ri(rng, 1, m - 1), c = ri(rng, -9, 9), y = m * x + c, d = y - k * x;
            return !c || !d ? null : { clue: `Solve $${eqn(m, c)}$ and $${eqn(k, d)}$ simultaneously, using algebra.`, ...pairAnswer(x, y), worked: `$${expr(m, c)} = ${expr(k, d)}$, so ${solved(m - k, d - c, x)}. Then $y = ${m} \\times ${x}${plus(c)} = ${y}$` };
        },
        function eliminate(rng) {
            const x = ri(rng, 1, 9), y = ri(rng, 1, 9), a = ri(rng, 2, 6), b = ri(rng, 1, 5), d = ri(rng, 1, 5);
            return { clue: `Solve $${lhs(a, b)} = ${a * x + b * y}$ and $${lhs(d, -b)} = ${d * x - b * y}$ simultaneously.`, ...pairAnswer(x, y), worked: `Add the equations: $${a + d}x = ${(a + d) * x}$, so $x = ${x}$. Then $${co(b)}y = ${a * x + b * y} - ${a * x} = ${b * y}$${b === 1 ? '' : `, so $y = ${y}$`}` };
        },
        function substitution(rng) {
            const x = ri(rng, 1, 8), m = ri(rng, 1, 4), c = ri(rng, 1, 7), y = m * x + c, a = ri(rng, 2, 5), b = ri(rng, 2, 4);
            return { clue: `Solve $${eqn(m, c)}$ and $${lhs(a, b)} = ${a * x + b * y}$ simultaneously.`, ...pairAnswer(x, y), worked: `$${a}x + ${b}(${expr(m, c)}) = ${a * x + b * y}$, so $${a + b * m}x = ${(a + b * m) * x}$ and $x = ${x}$. Then $y = ${m} \\times ${x} + ${c} = ${y}$` };
        },
    ],
    Hard: [
        function prices(rng) {
            const [p, q, P, Q] = rcFresh(rng, ITEMS, 's12 items'), x = ri(rng, ...P), y = ri(rng, ...Q), a = ri(rng, 2, 5), b = ri(rng, 1, 4), d = ri(rng, 1, 4), k = a - d;
            if (k < 1 || x === y) return null;
            return { clue: `${count(a, p)} and ${count(b, q)} cost ${cash(a * x + b * y)}. ${count(d, p)} and ${count(b, q)} cost ${cash(d * x + b * y)}. Find the price of one ${p} and of one ${q}.`, ...say(`${cash(x)} and ${cash(y)}`), worked: `$${co(a)}x + ${co(b)}y = ${a * x + b * y}$ and $${co(d)}x + ${co(b)}y = ${d * x + b * y}$\nSubtract: ${solved(k, k * x, x)}\n$${co(b)}y = ${a * x + b * y} - ${a * x} = ${b * y}$${b === 1 ? '' : `, so $y = ${y}$`}` };
        },
        function multiplyFirst(rng) {
            const x = ri(rng, 1, 8), y = ri(rng, 1, 8), a = ri(rng, 1, 4), b = ri(rng, 2, 4), d = ri(rng, 1, 6);
            if (a * b === d) return null;
            return { clue: `Solve $${lhs(a, 1)} = ${a * x + y}$ and $${lhs(d, b)} = ${d * x + b * y}$ simultaneously.`, ...pairAnswer(x, y), worked: `Multiply the first by $${b}$: $${a * b}x + ${b}y = ${b * (a * x + y)}$\nSubtract the second: ${solved(a * b - d, (a * b - d) * x, x)}\n$y = ${a * x + y} - ${a} \\times ${x} = ${y}$` };
        },
        function mixture(rng) {
            const N = ri(rng, 20, 60), x = ri(rng, 8, N - 8), [A, B] = rcFresh(rng, [[12, 7], [20, 14], [15, 9], [25, 10], [18, 11]], 's12 mix'), T = A * x + B * (N - x);
            return { clue: `A school play sells ${n(N)} tickets for ${cash(T)}. Adults pay ${cash(A)} and students pay ${cash(B)}. How many of each ticket are sold?`, ...say(`$${x}$ adult and $${N - x}$ student`), worked: `$a + s = ${N}$ and $${A}a + ${B}s = ${thin(T)}$\n$${A}a + ${B}(${N} - a) = ${thin(T)}$, so $${A - B}a = ${thin(T)} - ${thin(B * N)} = ${(A - B) * x}$\n$a = ${x}$ and $s = ${N} - ${x} = ${N - x}$` };
        },
        function dealByAlgebra(rng) {
            const D = deal(rng, 'alg');
            return D && { clue: `Two companies charge $${costOf(D.a)}$ and $${costOf(D.b)}$ dollars for $n$ ${D.units}. Use algebra to find when the charges are equal, and the cost then.`, ...say(`$${D.x}$ ${D.units}, costing ${cash(D.y)}`), worked: `$${D.a[1]} + ${co(D.a[0])}n = ${D.b[1]} + ${co(D.b[0])}n$\n${solved(D.a[0] - D.b[0], D.b[1] - D.a[1], D.x, 'n')}\n$C = ${D.a[1]} + ${D.a[0]} \\times ${D.x} = ${D.y}$` };
        },
    ],
};

// ── Break-even ──────────────────────────────────────────────────────────────────
const STALLS = [
    ['candles', 'candle', [4, 9], [40, 160, 20]], ['T-shirts', 'T-shirt', [6, 14], [60, 300, 20]], ['cakes', 'cake', [5, 12], [50, 200, 10]], ['mugs', 'mug', [4, 10], [40, 200, 20]],
    ['jars of honey', 'jar', [3, 7], [30, 120, 10]], ['plants', 'plant', [2, 8], [40, 160, 10]], ['phone cases', 'phone case', [3, 8], [60, 240, 20]], ['posters', 'poster', [2, 6], [30, 150, 10]],
];
/** A stall with a fixed cost F, a cost v and a price p for each item: it breaks even at q items. */
function stall(rng, key, most = 40) {
    const [items, one, V, Fs] = rcFresh(rng, STALLS, `s12 stall ${key}`), v = ri(rng, ...V), F = step(rng, ...Fs), g = ri(rng, 2, 12), q = F / g;
    return Number.isInteger(q) && q >= 5 && q <= most ? { items, one, v, p: v + g, F, q, g, C: (k) => F + v * k, R: (k) => (v + g) * k } : null;
}
const moneyGraph = (s, more = {}) => {
    const xStep = [1, 2, 5, 10].find(k => s.q / k <= 6), to = Math.ceil(s.q * 1.7 / xStep) * xStep, top = s.R(to), yStep = [10, 20, 25, 50, 100, 200, 250, 500].find(k => top / k <= 7);
    return { type: 'curves', essential: true, x: [0, to], y: [0, Math.ceil(top / yStep) * yStep], xStep, yStep, xTitle: 'Items sold', yTitle: 'Amount ($)', curves: [{ f: 'poly', c: [s.F, s.v], label: 'Cost' }, { f: 'poly', c: [0, s.p], label: 'Revenue' }], ...more };
};
const readable = (s) => { const g = moneyGraph(s); return Number.isInteger(s.q / g.xStep) ? g : null; };
const setup = (s) => `A stall pays ${cash(s.F)} to set up. Each ${s.one} costs ${cash(s.v)} to make and sells for ${cash(s.p)}.`;
const BREAK_EVEN = {
    Easy: [
        function readBreak(rng) {
            const s = stall(rng, 'read'), g = s && readable(s);
            return g ? { clue: `The graph shows the cost and the revenue of selling ${s.items}. How many must be sold to break even?`, ...amount(s.q), worked: `The lines meet at $${s.q}$ items, where the revenue equals the cost`, diagram: g } : null;
        },
        function profitOrLoss(rng) {
            const s = stall(rng, 'side'), g = s && readable(s);
            if (!g) return null;
            const more = rng() < 0.5, k = s.q + (more ? 1 : -1) * g.xStep * (more ? 2 : 1) * 1;
            return k > 0 ? { clue: `The graph shows the cost and the revenue of selling ${s.items}. Does selling ${n(k)} of them make a profit or a loss?`, ...say(more ? 'A profit' : 'A loss'), worked: `At $${k}$ items, the ${more ? 'revenue line is above the cost' : 'cost line is above the revenue'} line`, diagram: g } : null;
        },
        function fixedCost(rng) {
            const s = stall(rng, 'fixed'), g = s && readable(s);
            return g && Number.isInteger(s.F / g.yStep) ? { clue: `The graph shows the cost and the revenue of selling ${s.items}. What is the cost before any are sold?`, ...cashAnswer(s.F), worked: `The cost line meets the vertical axis at $${s.F}$`, diagram: g } : null;
        },
        function revenueOf(rng) {
            const s = stall(rng, 'rev'), k = ri(rng, 12, 60);
            return s && { clue: `The revenue from selling $n$ ${s.items} is $R = ${s.p}n$ dollars. Find the revenue from ${n(k)}.`, ...cashAnswer(s.R(k)), worked: `$${s.p} \\times ${k} = ${thin(s.R(k))}$` };
        },
        function costFor(rng) {
            const s = stall(rng, 'cost'), k = ri(rng, 12, 60);
            return s && { clue: `The cost of making $n$ ${s.items} is $C = ${s.F} + ${s.v}n$ dollars. Find the cost of ${n(k)}.`, ...cashAnswer(s.C(k)), worked: `$${s.F} + ${s.v} \\times ${k} = ${thin(s.C(k))}$` };
        },
        function simpleProfit(rng) {
            const R = step(rng, 300, 900, 10), C = R + rc(rng, [-1, 1]) * step(rng, 40, 250, 10), up = R > C;
            return { clue: `A stall takes ${cash(R)} in sales, and its total cost is ${cash(C)}. How much is its profit or loss?`, ...say(`A ${up ? 'profit' : 'loss'} of ${cash(Math.abs(R - C))}`), worked: `$${thin(Math.max(R, C))} - ${thin(Math.min(R, C))} = ${Math.abs(R - C)}$, and the ${up ? 'sales' : 'costs'} are greater` };
        },
    ],
    Medium: [
        function profitAt(rng) {
            const s = stall(rng, 'pro'), k = s && s.q + ri(rng, 5, 30);
            return s && { clue: `${setup(s)} Find the profit from selling ${n(k)}.`, ...cashAnswer(s.R(k) - s.C(k)), worked: `Revenue: $${s.p} \\times ${k} = ${thin(s.R(k))}$. Cost: $${s.F} + ${s.v} \\times ${k} = ${thin(s.C(k))}$. $${thin(s.R(k))} - ${thin(s.C(k))} = ${s.R(k) - s.C(k)}$` };
        },
        function lossAt(rng) {
            const s = stall(rng, 'loss'), k = s && ri(rng, 1, s.q - 2);
            return s && { clue: `${setup(s)} Only ${n(k)} ${k === 1 ? 'is' : 'are'} sold. Find the loss.`, ...cashAnswer(s.C(k) - s.R(k)), worked: `Cost: $${s.F} + ${s.v} \\times ${k} = ${s.C(k)}$. Revenue: $${s.p} \\times ${k} = ${s.R(k)}$. $${s.C(k)} - ${s.R(k)} = ${s.C(k) - s.R(k)}$` };
        },
        function writeBoth(rng) {
            const s = stall(rng, 'eqs');
            return s && { clue: `${setup(s)} Write equations for the cost $C$ and the revenue $R$, in dollars, for $n$ ${s.items}.`, answer: `C=${s.F}+${s.v}n,R=${s.p}n`, answerDisplay: `$C = ${s.F} + ${s.v}n$ and $R = ${s.p}n$`, worked: `The cost is the fixed $${s.F}$ plus $${s.v}$ for each item. The revenue is $${s.p}$ for each item` };
        },
        function eachMakes(rng) {
            const s = stall(rng, 'each');
            return s && { clue: `${setup(s)} How many must be sold to break even?`, ...amount(s.q), worked: `Each one brings in $${s.p} - ${s.v} = ${s.g}$ more than it costs. $\\frac{${s.F}}{${s.g}} = ${s.q}$` };
        },
        function sheetCell(rng) {
            const s = stall(rng, 'sheet', 20);
            if (!s) return null;
            const ks = [s.q - 1, s.q, s.q + 1], i = ri(rng, 0, 2), k = ks[i];
            return { clue: `The spreadsheet shows the sales of ${s.items}. Column D is the revenue minus the cost. What value does D${i + 2} show?`, ...cashAnswer(s.R(k) - s.C(k)), answerDisplay: s.R(k) < s.C(k) ? `$-${cashTex(s.C(k) - s.R(k))}$` : cash(s.R(k) - s.C(k)), worked: `$${s.R(k)} - ${s.C(k)} = ${s.R(k) - s.C(k)}$`, diagram: sheet(['Sold', 'Cost ($)', 'Revenue ($)', 'Profit ($)'], ks.map((v, j) => [v, s.C(v), s.R(v), j === i ? '?' : s.R(v) - s.C(v)])) };
        },
        function sheetFormula(rng) {
            const s = stall(rng, 'form', 20), r = ri(rng, 2, 4);
            return s && { ...mcq(rng, `Each ${s.one} costs ${cash(s.v)} to make, and the fixed cost is ${cash(s.F)}. Which formula gives the cost in cell B${r}?`, [`=${s.F}+${s.v}*A${r}`, `=${s.v}+${s.F}*A${r}`, `=(${s.F}+${s.v})*A${r}`, `=${s.F}+${s.v}*B${r}`]), worked: `The cost is the fixed $${s.F}$ plus $${s.v}$ for each item. The number of items is in column A`, diagram: sheet(['Sold', 'Cost ($)'], [10, 20, 30].map((k, j) => [k, j + 2 === r ? '?' : ''])) };
        },
    ],
    Hard: [
        function target(rng) {
            const s = stall(rng, 'target'), k = s && s.q + ri(rng, 10, 40), P = s && s.R(k) - s.C(k);
            return s && { clue: `${setup(s)} How many must be sold to make a profit of ${cash(P)}?`, ...amount(k), worked: `Each one brings in $${s.p} - ${s.v} = ${s.g}$ more than it costs\nThis has to cover $${s.F} + ${P} = ${s.F + P}$\n$\\frac{${s.F + P}}{${s.g}} = ${k}$` };
        },
        function roundUp(rng) {
            const [items, one, V] = rcFresh(rng, STALLS, 's12 stall up'), v = ri(rng, ...V), g = ri(rng, 3, 9), F = step(rng, 50, 260, 5), q = F / g;
            return Number.isInteger(q) ? null : { clue: `A stall pays ${cash(F)} to set up. Each ${one} costs ${cash(v)} to make and sells for ${cash(v + g)}. What is the least number of ${items} that makes a profit?`, ...amount(Math.ceil(q)), worked: `Each one brings in $${v + g} - ${v} = ${g}$ more than it costs\n$\\frac{${F}}{${g}} ${eq(q, round(q, 1))} ${shown(q, 1)}$, and only whole items can be sold\nRound up to $${Math.ceil(q)}$` };
        },
        function newPrice(rng) {
            const s = stall(rng, 'price'), g2 = s && s.g + ri(rng, 1, 6);
            if (!s || !Number.isInteger(s.F / g2)) return null;
            return { clue: `${setup(s)} The price goes up by ${cash(g2 - s.g)}. How many fewer must be sold to break even?`, ...amount(s.q - s.F / g2), worked: `Before: $\\frac{${s.F}}{${s.p} - ${s.v}} = ${s.q}$\nAfter: $\\frac{${s.F}}{${s.v + g2} - ${s.v}} = ${s.F / g2}$\n$${s.q} - ${s.F / g2} = ${s.q - s.F / g2}$` };
        },
        function fromGraph(rng) {
            const [items] = rcFresh(rng, STALLS, 's12 stall graph'), q = rc(rng, [5, 10, 20]), unit = rc(rng, [20, 50]), a = ri(rng, 1, 3), b = a + ri(rng, 1, 3), F = unit * a, y = unit * b, p = y / q, v = (y - F) / q;
            if (!Number.isInteger(p * 2) || !Number.isInteger(v * 2)) return null;
            const s = { items, q, F, p, v, R: (k) => p * k }, g = { ...moneyGraph(s), yStep: unit }; g.y = [0, Math.ceil(s.R(g.x[1]) / unit) * unit];
            return { clue: `The graph shows the cost and the revenue of selling ${s.items}. Use it to find the selling price of each one, and the cost of making each one.`, ...say(`Sells for ${cash(s.p)}, costs ${cash(s.v)}`), worked: `The lines meet at $(${s.q}, ${y})$\nPrice: $\\frac{${y}}{${s.q}} = ${cashTex(s.p)}$\nCost: $\\frac{${y} - ${s.F}}{${s.q}} = ${cashTex(s.v)}$`, diagram: g };
        },
        function drawGraph(rng) {
            const s = stall(rng, 'draw'), g = s && readable(s);
            return g ? { clue: `The cost of making $n$ ${s.items} is $C = ${s.F} + ${s.v}n$ dollars, and the revenue is $R = ${s.p}n$. Draw both graphs and find the break-even point.`, ...pointAnswer(s.q, s.R(s.q)), worked: `The cost line starts at $${s.F}$ and the revenue line starts at $0$\nThey meet at $n = ${s.q}$\n$${s.p} \\times ${s.q} = ${s.R(s.q)}$`, diagram: { ...g, curves: [] }, answerDiagram: { ...g, points: [{ x: s.q, y: s.R(s.q) }] } } : null;
        },
        function limitOf(rng) {
            const s = stall(rng, 'limit');
            return s && { ...mcq(rng, `The profit from selling $n$ ${s.items} is modelled by $P = ${s.g}n - ${s.F}$. Which is a limitation of this model?`, ['It gives a profit for part of an item, which cannot be sold', 'It never shows a loss', 'It makes the fixed cost depend on the number sold', 'It has no break-even point']), worked: `Part of an item can't be sold, so $n$ has to be a whole number\nThe line also takes in values of $n$ between them` };
        },
    ],
};

// ── Graphs of practical situations ──────────────────────────────────────────────
// Something that starts at k and is multiplied by a each time.
const GROWTH = [
    { what: 'the number of bacteria in a dish', axis: 'Bacteria', unit: 'hours', one: 'hour', k: [50, 100, 200, 300, 500], a: [2, 3], whole: true },
    { what: 'the number of views of a video', axis: 'Views', unit: 'days', one: 'day', k: [20, 40, 50, 100], a: [2, 3], whole: true },
    { what: 'the area covered by a weed, in square metres', axis: 'Area (m²)', unit: 'weeks', one: 'week', k: [2, 4, 5, 10], a: [2, 3] },
    { what: 'the mass of a medicine in the body, in milligrams', axis: 'Mass (mg)', unit: 'hours', one: 'hour', k: [160, 240, 320, 400, 480, 800], a: [0.5] },
    { what: 'the light that passes through panes of glass, as a percentage', axis: 'Light (%)', unit: 'panes', one: 'pane', k: [100], a: [0.8, 0.9, 0.5] },
    { what: 'the value of a laptop, in dollars', axis: 'Value ($)', unit: 'years', one: 'year', k: [800, 1600, 2000, 2400], a: [0.5] },
];
const tidy = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
function model(rng, key, want = () => true) {
    const M = rcFresh(rng, GROWTH.filter(want), `s12 growth ${key}`), k = rc(rng, M.k), a = rc(rng, M.a);
    return { ...M, k, a, at: (x) => round(k * a ** x, 6), up: a > 1 };
}
/** The amount as the start of a sentence: "The area covered by a weed, in square metres,". */
const opening = (M) => `${M.what[0].toUpperCase()}${M.what.slice(1)}${M.what.includes(',') ? ',' : ''}`;
const eachOf = (M) => `${M.one === 'pane' ? 'with' : ''} each ${M.one}`.trim();
const law = (M, y = 'y') => `${y} = ${thin(M.k)} \\times ${M.a}^x`;
const expGraph = (M, to = 5, more = {}) => {
    const top = Math.max(M.k, M.at(to)), yStep = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000].find(s => top / s <= 8);
    return { type: 'curves', essential: true, x: [0, to], y: [0, Math.ceil(top / yStep) * yStep], xStep: 1, yStep, xTitle: `${M.unit[0].toUpperCase()}${M.unit.slice(1)}`, yTitle: M.axis, curves: [{ f: 'exp', base: M.a, a: M.k }], ...more };
};
const LINES = [
    ['A candle is', 'cm tall and burns down', 'cm each hour', 'hours', [18, 40], [1, 3]], ['A tank holds', 'L and loses', 'L each minute', 'minutes', [80, 200], [4, 12]],
    ['A phone has', '% of its charge and loses', '% each hour', 'hours', [70, 100], [5, 12]], ['A plant is', 'cm tall and grows', 'cm each week', 'weeks', [5, 20], [2, 6]],
];
const PRACTICAL = {
    Easy: [
        function startValue(rng) {
            const M = model(rng, 'start'), g = expGraph(M, M.a >= 2 ? 3 : 5);
            return Number.isInteger(M.k / g.yStep) ? { clue: `The graph shows ${M.what}, over a number of ${M.unit}. What is the starting value?`, ...amount(M.k), worked: `The graph meets the vertical axis at $${thin(M.k)}$`, diagram: g } : null;
        },
        function linearOrNot(rng) {
            const lin = rng() < 0.5, M = model(rng, 'kind', m => m.a.includes(2)), d = rc(rng, [M.k, 2 * M.k]), ys = times(4, i => (lin ? M.k + d * i : M.at(i)));
            return { clue: 'Is the pattern in this table linear or exponential?', ...say(lin ? 'Linear' : 'Exponential'), worked: lin ? `The values go up by $${thin(d)}$ each time` : `The values are multiplied by $${M.a}$ each time`, diagram: table(['x', 0, 1, 2, 3], [['y', ...ys]]) };
        },
        function readValue(rng) {
            const M = model(rng, 'read'), g = expGraph(M, M.a >= 2 ? 3 : 4), ok = [1, 2, 3].filter(x => Number.isInteger(round(M.at(x) / g.yStep, 6)));
            if (!ok.length) return null;
            const x = rc(rng, ok);
            return { clue: `The graph shows ${M.what}. Read the value at ${n(x)} on the horizontal axis.`, ...amount(M.at(x)), worked: `Go up from $${x}$ to the curve, then across to $${thin(M.at(x))}$`, diagram: g };
        },
        function growOrDecay(rng) {
            const a = rc(rng, [0.4, 0.5, 0.7, 0.8, 0.95, 1.05, 1.2, 1.5, 2, 3]), k = step(rng, 20, 400, 20);
            return { clue: `Does $y = ${k} \\times ${a}^x$ show growth or decay as $x$ increases?`, ...say(a > 1 ? 'Growth' : 'Decay'), worked: `The amount is multiplied by $${a}$ each time, which is ${a > 1 ? 'greater' : 'less'} than $1$` };
        },
        function nextValue(rng) {
            const M = model(rng, 'next', m => m.a.includes(2) || m.a.includes(0.5)), i = 3;
            return tidy(M.at(i)) ? { clue: `The values in this table are multiplied by the same number each time. Find the missing value.`, ...amount(M.at(i)), worked: `Each value is multiplied by $${M.a}$: $${thin(M.at(i - 1))} \\times ${M.a} = ${thin(M.at(i))}$`, diagram: table(['x', 0, 1, 2, 3], [['y', M.k, M.at(1), M.at(2), '?']]) } : null;
        },
        function linearValue(rng) {
            const [a, b, c, unit, K, D] = rcFresh(rng, LINES, 's12 lines'), k = ri(rng, ...K), d = ri(rng, ...D), t = ri(rng, 2, 5), up = b.includes('grows'), v = up ? k + d * t : k - d * t;
            return v > 0 ? { clue: `${a} ${n(k)} ${b} ${n(d)} ${c}. Find its ${b.includes('cm') ? 'height' : b.includes('%') ? 'charge' : 'volume'} after ${n(t)} ${unit}.`.replace(/\$ %/g, '$%'), ...amount(v, b.includes('cm') ? ' cm' : b.includes('%') ? '%' : ' L'), worked: `$${k} ${up ? '+' : '-'} ${d} \\times ${t} = ${v}$` } : null;
        },
    ],
    Medium: [
        function chooseGraph(rng) {
            const M = model(rng, 'choose', m => m.a.includes(2) || m.a.includes(0.5)), a = M.up ? 2 : 0.5, K = M.up ? 1 : 8, ys = times(4, i => K * a ** i * 10);
            const base = { type: 'curves', essential: true, x: [0, 3], y: [0, 90], xStep: 1, yStep: 10, xTitle: 'x', yTitle: 'y' }, g = (c) => ({ ...base, curves: [c] });
            const right = g({ f: 'exp', base: a, a: K * 10 }), other = g({ f: 'exp', base: 1 / a, a: M.up ? 80 : 10 });
            const { diagram, answer } = fourChoices(rng, right, [other, g({ f: 'poly', c: M.up ? [10, 23.3] : [80, -23.3] }), g({ f: 'poly', c: M.up ? [80, -23.3] : [10, 23.3] })]);
            return { clue: `Which graph shows these values? When $x = 0, 1, 2, 3$, $y = ${ys.join(', ')}$.`, ...say(answer), worked: `The values are multiplied by $${a}$ each time, so the graph is a curve that ${a > 1 ? 'rises faster and faster' : 'falls more and more slowly'}`, diagram };
        },
        function completeTable(rng) {
            const M = model(rng, 'table'), x = ri(rng, 2, 4), xs = [0, 1, 2, 3, 4];
            return tidy(M.at(x)) && M.at(4) >= 1 ? { clue: `Find the missing value for $${law(M)}$.`, ...amount(M.at(x)), worked: `$${thin(M.k)} \\times ${M.a}^${x} = ${thin(M.at(x))}$`, diagram: table(['x', ...xs], [['y', ...xs.map(v => (v === x ? '?' : tidy(M.at(v)) ? M.at(v) : ''))]]) } : null;
        },
        function howLong(rng) {
            const M = model(rng, 'long', m => m.a.includes(2) || m.a.includes(0.5)), x = ri(rng, 2, 4), v = M.at(x);
            return Number.isInteger(v) ? { clue: `${opening(M)} starts at ${n(M.k)} and is multiplied by ${n(M.a)} ${eachOf(M)}. After how many ${M.unit} is it ${n(v)}?`, ...amount(x, ` ${M.unit}`), worked: `$${times(x + 1, i => thin(M.at(i))).join('$, $')}$. This takes $${x}$ ${M.unit}` } : null;
        },
        function linearZero(rng) {
            const [a, b, c, unit, , D] = rcFresh(rng, LINES.slice(0, 3), 's12 zero'), d = ri(rng, ...D), t = ri(rng, 6, 14), k = d * t;
            return b.includes('%') && k > 100 ? null : { clue: `${a} ${n(k)} ${b} ${n(d)} ${c}. After how many ${unit} does it reach zero?`.replace(/\$ %/g, '$%'), ...amount(t, ` ${unit}`), worked: `$\\frac{${k}}{${d}} = ${t}$` };
        },
        function writeModel(rng) {
            const M = model(rng, 'write');
            return { clue: `${opening(M)} starts at ${n(M.k)} and is multiplied by ${n(M.a)} ${eachOf(M)}. Write an equation for the amount $y$ after $x$ ${M.unit}.`, ...formula(law(M)), worked: `Start with $${thin(M.k)}$ and multiply by $${M.a}$ a total of $x$ times` };
        },
        function limitation(rng) {
            const c = rcFresh(rng, [['The number of bacteria in a dish doubles every hour', 'Food and space in the dish run out'], ['A rumour reaches twice as many people each day', 'The town has a limited number of people'], ['A child grows $6$ cm each year', 'People stop growing as adults'], ['A weed doubles the area it covers each week', 'The paddock has a limited area'], ['A puppy gains $2$ kg each month', 'A dog stops growing when it is an adult']], 's12 limits');
            return { clue: `${c[0]}. Give one reason why this model will not work for a long time.`, ...say(c[1]), worked: `The model goes on increasing for ever, but in real life this stops: ${c[1][0].toLowerCase()}${c[1].slice(1)}` };
        },
    ],
    Hard: [
        function compareModels(rng) {
            const k = rc(rng, [10, 20, 50]), d = k * ri(rng, 3, 6), x = ri(rng, 4, 6), L = k + d * x, E = k * 2 ** x;
            return L === E ? null : { clue: `Two savings of ${cash(k)} grow in different ways. A goes up by ${cash(d)} each month, and B doubles each month. Which is greater after ${n(x)} months, and by how much?`, ...say(`${L > E ? 'A' : 'B'}, by ${cash(Math.abs(L - E))}`), worked: `A: $${k} + ${d} \\times ${x} = ${thin(L)}$\nB: $${k} \\times 2^${x} = ${thin(E)}$\n$${thin(Math.max(L, E))} - ${thin(Math.min(L, E))} = ${thin(Math.abs(L - E))}$` };
        },
        function findRule(rng) {
            const a = rc(rng, [2, 3, 4, 0.5, 1.5]), k = rc(rng, [8, 16, 20, 40, 80]), ys = times(4, i => k * a ** i);
            return ys.every(tidy) ? { clue: 'The table shows an exponential relationship. Find its equation in the form $y = k \\times a^x$.', ...formula(`y = ${k} \\times ${a}^x`), worked: `When $x = 0$, $y = ${k}$, so $k = ${k}$\n$\\frac{${ys[1]}}{${k}} = ${a}$, so $a = ${a}$\n$y = ${k} \\times ${a}^x$`, diagram: table(['x', 0, 1, 2, 3], [['y', ...ys]]) } : null;
        },
        function firstBelow(rng) {
            const M = model(rng, 'below', m => m.a.includes(0.5)), a = 0.5, x = ri(rng, 3, 5), lim = Math.round(M.k * a ** x * rc(rng, [1.2, 1.3, 1.4])), vals = times(x + 1, i => round(M.k * a ** i, 4));
            return lim < vals[x - 1] && lim > vals[x] ? { clue: `${opening(M)} starts at ${n(M.k)} and halves ${eachOf(M)}. After how many whole ${M.unit} is it first below ${n(lim)}?`, ...amount(x, ` ${M.unit}`), worked: `$${thin(M.k)} \\times 0.5^${x - 1} = ${thin(vals[x - 1])}$, which is above $${lim}$\n$${thin(M.k)} \\times 0.5^${x} = ${thin(vals[x])}$, which is below $${lim}$\nIt takes $${x}$ ${M.unit}` } : null;
        },
        function drawCurve(rng) {
            const M = model(rng, 'draw', m => m.a.includes(2) || m.a.includes(0.5)), a = M.up ? 2 : 0.5, D = { ...M, a, at: (x) => M.k * a ** x }, g = expGraph(D, 4);
            return D.at(4) >= 1 ? { clue: `Draw the graph of $y = ${thin(M.k)} \\times ${a}^x$ from $x = 0$ to $x = 4$. What is $y$ when $x = 4$?`, ...amount(D.at(4)), worked: `Plot the points for $x = 0, 1, 2, 3, 4$: $y = ${times(5, i => thin(D.at(i))).join(',\\ ')}$\nJoin them with a smooth curve\n$${thin(M.k)} \\times ${a}^4 = ${thin(D.at(4))}$`, diagram: { ...g, curves: [] }, answerDiagram: { ...g, points: times(5, x => ({ on: 0, x })) } } : null;
        },
        function chargeRate(rng) {
            const v = ri(rng, 3, 9), t = ri(rng, 2, 4), t2 = t + ri(rng, 3, 6), k = ri(rng, 60, 100), A = k - v * t, B = k - v * t2;
            return B > 5 ? { clue: `A phone loses charge at a steady rate. It has ${n(A)}% after ${n(t)} hours and ${n(B)}% after ${n(t2)} hours. What was its charge at the start?`, ...amount(k, '%'), worked: `It loses $${A} - ${B} = ${A - B}$ in $${t2 - t}$ hours\n$\\frac{${A - B}}{${t2 - t}} = ${v}$ each hour\n$${A} + ${t} \\times ${v} = ${k}$` } : null;
        },
        function whichModel(rng) {
            const c = rcFresh(rng, [['The number of people with a cold doubles every $3$ days.', 'Exponential growth'], ['A car loses $15$% of its value each year.', 'Exponential decay'], ['A taxi charges $\\$4$ plus $\\$2.50$ for each kilometre.', 'Linear, increasing'], ['A pool is drained at $80$ L each minute.', 'Linear, decreasing'], ['An investment gains $5$% each year.', 'Exponential growth'], ['A medicine in the blood halves every $4$ hours.', 'Exponential decay'], ['A candle burns down $2$ cm each hour.', 'Linear, decreasing']], 's12 which'), all = ['Exponential growth', 'Exponential decay', 'Linear, increasing', 'Linear, decreasing'];
            return { ...mcq(rng, `${c[0]} Which type of model fits best?`, [c[1], ...shuffled(rng, all.filter(o => o !== c[1]))]), worked: `${c[1].startsWith('Lin') ? 'The same amount is added or taken away each time, so it is linear' : 'The amount is multiplied by the same number each time, so it is exponential'}\nThe amount ${/growth|incr/.test(c[1]) ? 'goes up' : 'goes down'}` };
        },
    ],
};

// Standard 2 only: more with y = k aˣ and y = k a⁻ˣ.
const EXPONENTIAL = {
    Easy: [
        function atZero(rng) {
            const a = rc(rng, [1.2, 1.5, 2, 3, 5]), k = ri(rng, 2, 40), neg = rng() < 0.4;
            return { clue: `Where does the graph of $y = ${k} \\times ${a}^{${neg ? '-' : ''}x}$ cross the y-axis?`, ...pointAnswer(0, k), worked: `When $x = 0$, $y = ${k} \\times ${a}^0 = ${k}$` };
        },
        function valueOfPower(rng) {
            const a = ri(rng, 2, 5), x = ri(rng, 2, 4);
            return { clue: `Find $y$ when $x = ${x}$ for $y = ${a}^x$.`, ...amount(a ** x), worked: `$${a}^${x} = ${a ** x}$` };
        },
    ],
    Medium: [
        function negativePower(rng) {
            const a = rc(rng, [2, 4, 5]), x = ri(rng, 1, 3), v = rc(rng, [1, 2, 3, 5]), k = v * a ** x;
            return k <= 500 ? { clue: `Find $y$ when $x = ${x}$ for $y = ${k} \\times ${a}^{-x}$.`, ...amount(v), worked: `$${k} \\times ${a}^{-${x}} = \\frac{${k}}{${a ** x}} = ${v}$` } : null;
        },
        function matchEquation(rng) {
            const a = rc(rng, [2, 3]), k = rc(rng, [1, 2, 3]), neg = rng() < 0.5, top = 9;
            return { ...mcq(rng, 'Which equation matches this graph?', [[k, neg], [k, !neg], [k + 1, neg], [k + 1, !neg]].map(([c, m]) => `$y = ${c === 1 ? '' : `${c} \\times `}${a}^{${m ? '-' : ''}x}$`)), worked: `The graph crosses the y-axis at $${k}$ and ${neg ? 'falls' : 'rises'} from left to right`, diagram: { type: 'curves', essential: true, x: [-2, 3], y: [0, top], xStep: 1, yStep: 1, curves: [{ f: 'exp', base: a, a: k, b: neg ? -1 : 1 }], points: [{ on: 0, x: 0 }] } };
        },
        function percentModel(rng) {
            const p = rc(rng, [2, 3, 4, 5, 8, 10, 12, 15, 20]), up = rng() < 0.5, k = step(rng, 200, 9000, 100), a = round(up ? 1 + p / 100 : 1 - p / 100, 2), what = up ? rc(rng, ['A town\'s population', 'A colony of ants', 'The number of users of an app']) : rc(rng, ['The number of frogs in a wetland', 'The population of a village', 'The number of trees in a forest']);
            return { clue: `${what} is ${n(k)} and ${up ? 'increases' : 'decreases'} by ${n(p)}% each year. Write an equation for the number $N$ after $t$ years.`, ...formula(`N = ${thin(k)} \\times ${a}^t`), worked: `Each year leaves $100\\% ${up ? '+' : '-'} ${p}\\%$ of the number, so multiply by $${a}$ each time` };
        },
    ],
    Hard: [
        function predictPercent(rng) {
            const p = rc(rng, [2, 3, 4, 5, 8, 10, 12]), up = rng() < 0.5, k = step(rng, 200, 9000, 100), t = ri(rng, 3, 8), a = round(up ? 1 + p / 100 : 1 - p / 100, 2), v = k * a ** t;
            return onEdge(v, 0) || Number.isInteger(round(v, 6)) ? null : { clue: `A population of ${n(k)} ${up ? 'increases' : 'decreases'} by ${n(p)}% each year. Predict the population after ${n(t)} years, to the nearest whole number.`, ...amount(Math.round(v)), worked: `Multiply by $${a}$ each year\n$N = ${thin(k)} \\times ${a}^t$\n$${thin(k)} \\times ${a}^${t} \\approx ${thin(Math.round(v))}$` };
        },
        function sensible(rng) {
            const a = rc(rng, [2, 3]), k = rc(rng, [5, 10, 20]), x = ri(rng, 12, 16), v = k * a ** x;
            return { ...mcq(rng, `A fish farm models its number of fish by $N = ${k} \\times ${a}^t$, where $t$ is in months. The model gives ${n(v)} fish when $t = ${x}$. What does this show?`, ['The model works only for small values of $t$', 'The farm will need no more fish', 'The number of fish is linear', 'The starting number of fish is wrong']), worked: `$${k} \\times ${a}^{${x}} = ${thin(v)}$, far more than a farm could hold\nFood and space limit the real number\nSo the model fits only the first few months` };
        },
        function trialTime(rng) {
            const p = rc(rng, [5, 6, 8, 10, 12, 15, 20]), k = step(rng, 200, 2000, 100), a = round(1 + p / 100, 2), goal = rc(rng, [1.5, 2]), t = Math.ceil(Math.log(goal) / Math.log(a)), lo = k * a ** (t - 1), hi = k * a ** t;
            return Math.abs(hi - goal * k) < 0.02 * k || Math.abs(lo - goal * k) < 0.02 * k ? null : { clue: `The number of members of a club is modelled by $N = ${thin(k)} \\times ${a}^t$, where $t$ is in years. After how many whole years does it first pass ${n(goal * k)}?`, ...amount(t), worked: `Try values of $t$\n$${thin(k)} \\times ${a}^{${t - 1}} ${eq(lo, Math.round(lo))} ${thin(shown(lo, 0))}$, which is too small\n$${thin(k)} \\times ${a}^{${t}} ${eq(hi, Math.round(hi))} ${thin(shown(hi, 0))}$, so $t = ${t}$` };
        },
        function sameGraph(rng) {
            const a = rc(rng, [2, 4, 5, 10]), k = ri(rng, 2, 9), inv = round(1 / a, 4);
            return { ...mcq(rng, `Which equation has the same graph as $y = ${k} \\times ${a}^{-x}$?`, [`$y = ${k} \\times ${inv}^x$`, `$y = -${k} \\times ${a}^x$`, `$y = ${k} \\times ${inv}^{-x}$`, `$y = ${round(k / a, 4)} \\times ${a}^x$`]), worked: `$${a}^{-x}$ is the same as $\\left(\\frac{1}{${a}}\\right)^x$\n$\\frac{1}{${a}} = ${inv}$\nSo $y = ${k} \\times ${inv}^x$` };
        },
    ],
};

// Standard 1 only: a table of values carried on, in place of finding the equation from it.
const TABLES_1 = {
    Hard: [
        function carryOn(rng) {
            const a = rc(rng, [2, 3, 0.5]), k = rc(rng, [8, 16, 20, 40, 80]), ys = times(6, i => k * a ** i), to = ri(rng, 4, 5);
            return ys.slice(0, to + 1).every(tidy) ? { clue: `The values in this table are multiplied by the same number each time. Find $y$ when $x = ${to}$.`, ...amount(ys[to]), worked: `$\\frac{${ys[1]}}{${k}} = ${a}$, so each value is multiplied by $${a}$\n${times(to - 2, i => `$${thin(ys[i + 2])} \\times ${a} = ${thin(ys[i + 3])}$`).join('\n')}`, diagram: table(['x', 0, 1, 2], [['y', ...ys.slice(0, 3)]]) } : null;
        },
    ],
};

export const ALGEBRA_1 = { simultaneous: merged(SIMULTANEOUS, SIMULTANEOUS_MORE), breakeven: BREAK_EVEN, practical: merged(without(PRACTICAL, 'findRule'), TABLES_1) };
export const LINEAR_2 = {
    simultaneous: merged(only(SIMULTANEOUS, 'readSolution', 'samePrice', 'isSolution', 'graphBoth', 'saving', 'writeAndGraph', 'walkers', 'tanks', 'missingFee'), only(BREAK_EVEN, 'readBreak', 'fixedCost', 'profitAt', 'eachMakes', 'fromGraph', 'roundUp'), ALGEBRAIC),
    exponential: merged(only(PRACTICAL, 'startValue', 'readValue', 'growOrDecay', 'nextValue', 'chooseGraph', 'completeTable', 'writeModel', 'limitation', 'findRule', 'firstBelow', 'drawCurve'), EXPONENTIAL),
};

// Shared with std12Long.js
export { dealGraph };
