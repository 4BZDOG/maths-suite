// generators/topics/senior/adv12Waves.js — Year 12 Advanced, Further graph transformations and modelling
// (MAV-12-01, MAV-12-02). Periodic models use no calculus; logarithmic scales give their formula.
//   Easy   — one feature of a graph or a model
//   Medium — a rule from its features, an equation in a domain
//   Hard   — a model to build, a count of solutions, two quantities to compare

import { mcq, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, eq, onEdge, say, thin } from '../../shared/senior.js';
import { br } from '../../shared/lineTex.js';
import { coef, fr, num, piTex, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const PI = Math.PI;
const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const tail = (k) => (k ? ` ${k > 0 ? '+' : '-'} ${Math.abs(k)}` : '');
/** a f(bx - h) + k as TeX; b a number or fraction, h TeX that is taken away. */
const wave = (f, a = 1, b = 1, k = 0, v = 'x') => `${a === 1 ? '' : a === -1 ? '-' : num(a)}\\${f}${/frac/.test(num(b)) ? `\\left(${over2(b, v)}\\right)` : ` ${coef(b, v)}`}${tail(k)}`;
const over2 = (b, v) => { const [p, q] = Array.isArray(b) ? b : [b, 1]; return `\\frac{${coef(p, v)}}{${q}}`; };
const period = (b, base = 2) => { const [p, q] = Array.isArray(b) ? b : [b, 1]; return fr(base * q, p); };
const B = [2, 3, 4, [1, 2], [1, 3], 6];
const graph = (curves, hi, y, more = {}) => ({ type: 'curves', essential: true, x: [0, hi], y, xPi: 2, yStep: 1, W: 190, H: 130, curves, ...more });

// ── Transformations of trigonometric graphs ─────────────────────────────────────
export const WAVES = {
    Easy: [
        function amplitude(rng) {
            const a = signed(rng, 2, 9), f = rc(rng, ['sin', 'cos']), b = rc(rng, [1, ...B]), k = rc(rng, [0, signed(rng, 1, 6)]);
            return { clue: `State the amplitude of $y = ${wave(f, a, b, k)}$.`, ...amount(Math.abs(a)), worked: `The amplitude is the distance from the centre line to a peak, the size of the number in front: $${Math.abs(a)}$` };
        },
        function periodOf(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), b = rc(rng, B), a = ri(rng, 1, 6), p = period(b, f === 'tan' ? 1 : 2);
            return { clue: `State the period of $y = ${wave(f, a, b)}$.`, ...tex(piTex(...p)), worked: `$\\${f} x$ has a period of $${f === 'tan' ? '\\pi' : '2\\pi'}$. Divide it by $${num(b)}$ to get $${piTex(...p)}$` };
        },
        function rangeOf(rng) {
            const f = rc(rng, ['sin', 'cos']), a = signed(rng, 1, 6), k = signed(rng, 1, 7), m = Math.abs(a);
            return { clue: `State the range of $y = ${wave(f, a, rc(rng, [1, 2, 3]), k)}$.`, ...tex(`[${k - m}, ${k + m}]`), worked: `The centre line is $y = ${k}$ and the amplitude is $${m}$. $${k} - ${m} = ${k - m}$ and $${k} + ${m} = ${k + m}$` };
        },
        function describeOne(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), n = ri(rng, 2, 6), [t, w, y] = rcFresh(rng, [[`${n}\\${f} x`, `Vertical dilation by a factor of $${n}$`, `Every height is multiplied by $${n}$`], [`\\${f} ${n}x`, `Horizontal dilation by a factor of $\\frac{1}{${n}}$`, `Each wave takes $\\frac{1}{${n}}$ of the width`], [`\\${f} x + ${n}`, `Translation $${n}$ units up`, `Every height is $${n}$ more`], [`-\\${f} x`, 'Reflection in the $x$-axis', 'Every height changes sign'], [`\\${f}\\left(x - \\frac{\\pi}{${n}}\\right)`, `Translation $\\frac{\\pi}{${n}}$ units right`, `$x$ has become $x - \\frac{\\pi}{${n}}$`], [`\\${f}\\left(x + \\frac{\\pi}{${n}}\\right)`, `Translation $\\frac{\\pi}{${n}}$ units left`, `$x$ has become $x + \\frac{\\pi}{${n}}$`]], 'adv12 wave one');
            return { clue: `What transformation takes $y = \\${f} x$ to $y = ${t}$?`, ...say(w), worked: y };
        },
        function readAmplitude(rng) {
            const a = ri(rng, 1, 3), b = rc(rng, [1, 2]), k = ri(rng, -1, 1), f = rc(rng, ['sin', 'cos']);
            return { clue: 'State the amplitude and the period of this graph.', ...say(`Amplitude $${a}$, period $${piTex(2, b)}$`), worked: `The height goes from $${k - a}$ to $${k + a}$, and half of $${2 * a}$ is $${a}$. One whole wave takes $${piTex(2, b)}$`, diagram: graph([{ f, a, b, k }], 4 * PI / b, [Math.min(-1, k - a - 1), k + a + 1]) };
        },
    ],
    Medium: [
        function writeRule(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 2, 6), b = rc(rng, B), k = signed(rng, 1, 6);
            return { clue: `A graph of the form $y = a\\${f} bx + c$, with $a$ and $b$ positive, has an amplitude of $${a}$, a period of $${piTex(...period(b))}$ and a centre line of $y = ${k}$. Write its equation.`, ...tex(`y = ${wave(f, a, b, k)}`), worked: `$a = ${a}$ and $c = ${k}$. $\\frac{2\\pi}{b} = ${piTex(...period(b))}$ gives $b = ${num(b)}$` };
        },
        function ruleFromGraph(rng) {
            const f = rc(rng, ['sin', 'cos']), a = rc(rng, [1, 2, 3, -1, -2]), b = rc(rng, [1, 2, 3]), k = ri(rng, -1, 2), m = Math.abs(a);
            return { clue: `The graph has the rule $y = a\\${f} bx + c$, where $b > 0$. Find $a$, $b$ and $c$.`, ...say(`$a = ${a}$, $b = ${b}$, $c = ${k}$`), worked: `The heights run from $${k - m}$ to $${k + m}$, so $c = ${k}$. The graph ${f === 'sin' ? (a > 0 ? 'rises' : 'falls') : a > 0 ? 'starts at a peak' : 'starts at a trough'} at $x = 0$, so $a = ${a}$. The period is $${piTex(2, b)}$, so $b = ${b}$`, diagram: graph([{ f, a, b, k }], b === 1 ? 4 * PI : 2 * PI, [Math.min(-1, k - m - 1), k + m + 1]) };
        },
        function phase(rng) {
            const f = rc(rng, ['sin', 'cos']), b = ri(rng, 2, 4), q = rc(rng, [2, 3, 4]), s = rng() < 0.5 ? 1 : -1, h = fr(s, q * b);
            return { clue: `$y = \\${f}\\left(${b}x ${s > 0 ? '-' : '+'} \\frac{\\pi}{${q}}\\right)$ is $y = \\${f} ${b}x$ moved sideways. How far, and which way?`, ...say(`$${piTex(Math.abs(h[0]), h[1])}$ ${s > 0 ? 'right' : 'left'}`), worked: `Take out the $${b}$: $${b}x ${s > 0 ? '-' : '+'} \\frac{\\pi}{${q}}$ is $${b}\\left(x ${s > 0 ? '-' : '+'} ${piTex(Math.abs(h[0]), h[1])}\\right)$` };
        },
        function whichWave(rng) {
            const f = rc(rng, ['sin', 'cos']), a = rc(rng, [1, -1]), b = rc(rng, [1, 2]), g = (o) => ({ type: 'curves', essential: true, x: [0, 2 * PI], y: [-2, 2], xPi: 1, yStep: 1, W: 100, H: 70, grid: false, curves: [o] });
            const o = fourChoices(rng, g({ f, a, b }), [g({ f, a: -a, b }), g({ f, a, b: 3 - b }), g({ f: f === 'sin' ? 'cos' : 'sin', a, b })]);
            return { clue: `Which graph shows $y = ${wave(f, a, b)}$ for $0 \\le x \\le 2\\pi$?`, answer: o.answer, answerDisplay: o.answer, worked: `At $x = 0$ the height is $${f === 'sin' ? 0 : a}$. There ${b === 1 ? 'is one wave' : 'are two waves'} from $0$ to $2\\pi$${f === 'sin' ? `, and the graph first goes ${a > 0 ? 'up' : 'down'}` : ''}`, diagram: o.diagram };
        },
        function describeAll(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 2, 6), b = ri(rng, 2, 5), k = signed(rng, 1, 6);
            return { clue: `Describe the transformations, in order, that take $y = \\${f} x$ to $y = ${wave(f, a, b, k)}$.`, ...say(`Horizontal dilation by $\\frac{1}{${b}}$, vertical dilation by $${a}$, then $${Math.abs(k)}$ ${k > 0 ? 'up' : 'down'}`), worked: `$${b}x$ gives the horizontal dilation, by $\\frac{1}{${b}}$, and $${a}$ the vertical one. The $${Math.abs(k)}$ is ${k > 0 ? 'added' : 'taken away'} last` };
        },
        function sketchWave(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 1, 3), b = rc(rng, [1, 2]), k = ri(rng, -1, 2);
            return !k && a === 1 && b === 1 ? null : { clue: `Sketch $y = ${wave(f, a, b, k)}$ for $0 \\le x \\le 2\\pi$. State the greatest and least values.`, ...say(`Greatest $${k + a}$, least $${k - a}$`), worked: `Centre line $y = ${k}$ and amplitude $${a}$: $${k} + ${a} = ${k + a}$ and $${k} - ${a} = ${k - a}$. The period is $${piTex(2, b)}$`, answerDiagram: graph([{ f, a, b, k }], 2 * PI, [Math.min(-1, k - a - 1), k + a + 1]) };
        },
    ],
    Hard: [
        function firstPeak(rng) {
            const a = ri(rng, 2, 6), b = rc(rng, [2, 3, 4]), k = signed(rng, 1, 6), q = rc(rng, [3, 4, 6]), x = fr(q + 2, 2 * q * b);   // bx - π/q = π/2
            return { clue: `Find the first point with $x > 0$ where $y = ${a}\\sin\\left(${b}x - \\frac{\\pi}{${q}}\\right)${tail(k)}$ reaches its greatest value.`, answer: `(${x[0]}pi/${x[1]},${a + k})`, answerDisplay: `$\\left(${piTex(...x)}, ${a + k}\\right)$`, worked: `The greatest value is $${a}${tail(k)} = ${a + k}$\nIt happens when $${b}x - \\frac{\\pi}{${q}} = \\frac{\\pi}{2}$\n$${b}x = ${piTex(q + 2, 2 * q)}$, so $x = ${piTex(...x)}$` };
        },
        function sameGraph(rng) {
            const [p, q, w] = rcFresh(rng, [['\\cos x', '\\sin\\left(x + \\frac{\\pi}{2}\\right)', 'Moving $\\sin x$ left by $\\frac{\\pi}{2}$ puts its first peak at $x = 0$'], ['\\sin x', '\\cos\\left(x - \\frac{\\pi}{2}\\right)', 'Moving $\\cos x$ right by $\\frac{\\pi}{2}$ puts its peak at $x = \\frac{\\pi}{2}$'], ['-\\sin x', '\\sin(x + \\pi)', 'Half a wave along, each height of $\\sin x$ has the opposite sign'], ['-\\cos x', '\\cos(x - \\pi)', 'Half a wave along, each height of $\\cos x$ has the opposite sign'], ['\\tan x', '\\tan(x + \\pi)', '$\\tan x$ repeats every $\\pi$']], 'adv12 same wave'), wrong = ['\\sin\\left(x - \\frac{\\pi}{2}\\right)', '\\cos\\left(x + \\frac{\\pi}{2}\\right)', '\\tan\\left(x + \\frac{\\pi}{2}\\right)'];
            return { ...mcq(rng, `Which graph is the same as $y = ${p}$?`, [q, ...wrong].map(t => `$y = ${t}$`)), worked: w };
        },
        function findAll(rng) {
            const M = ri(rng, 3, 9), m = M - 2 * ri(rng, 1, 4), a = (M - m) / 2, k = (M + m) / 2, b = rc(rng, [2, 3, 4, 6]);
            return !k || !m ? null : { clue: `$y = a\\cos bx + c$, where $a$ and $b$ are positive, has a greatest value of $${M}$ at $x = 0$ and next reaches its least value, $${m}$, at $x = ${piTex(1, b)}$. Find $a$, $b$ and $c$.`, ...say(`$a = ${a}$, $b = ${b}$, $c = ${k}$`), worked: `$a = \\frac{${M} - ${br(m)}}{2} = ${a}$ and $c = \\frac{${M} + ${br(m)}}{2} = ${k}$\nPeak to trough is half a wave, so the period is $${piTex(2, b)}$\n$\\frac{2\\pi}{b} = ${piTex(2, b)}$, so $b = ${b}$` };
        },
        function tanFeatures(rng) {
            const b = rc(rng, [2, 3, 4]), a = ri(rng, 2, 5);
            return { clue: `For $y = ${a}\\tan ${b}x$, find the period and the first two asymptotes with $x > 0$. Find the value of $y$ at $x = ${piTex(1, 4 * b)}$.`, ...say(`Period $${piTex(1, b)}$, $x = ${piTex(1, 2 * b)}$, $x = ${piTex(3, 2 * b)}$, $y = ${a}$`), worked: `Period: $\\pi \\div ${b}$, which is $${piTex(1, b)}$\nAsymptotes: $${b}x = \\frac{\\pi}{2}$ and $${b}x = \\frac{3\\pi}{2}$, so $x = ${piTex(1, 2 * b)}$ and $x = ${piTex(3, 2 * b)}$\nAt $x = ${piTex(1, 4 * b)}$: $${a}\\tan\\frac{\\pi}{4} = ${a}$` };
        },
        function orderOfSteps(rng) {
            const q = rc(rng, [2, 3, 4, 6]), b = rc(rng, [2, 3]), h = fr(1, q * b);
            return { clue: `$y = \\sin x$ is moved $\\frac{\\pi}{${q}}$ right and then dilated horizontally by a factor of $\\frac{1}{${b}}$. Write the equation, and say where the image first crosses the $x$-axis going up, for $x > 0$.`, ...say(`$y = \\sin\\left(${b}x - \\frac{\\pi}{${q}}\\right)$, at $x = ${piTex(...h)}$`), worked: `Move: $y = \\sin\\left(x - \\frac{\\pi}{${q}}\\right)$\nDilate: replace $x$ by $${b}x$\n$${b}x - \\frac{\\pi}{${q}} = 0$ gives $x = ${piTex(...h)}$` };
        },
    ],
};

// ── Solve trigonometric problems graphically ────────────────────────────────────
const exactOf = { sin: { 0.5: [[1, 6], [5, 6]], '-0.5': [[7, 6], [11, 6]], 0: [[0, 1], [1, 1], [2, 1]], 1: [[1, 2]], '-1': [[3, 2]] }, cos: { 0.5: [[1, 3], [5, 3]], '-0.5': [[2, 3], [4, 3]], 0: [[1, 2], [3, 2]], 1: [[0, 1], [2, 1]], '-1': [[1, 1]] } };
const half = (v) => num([v * 2, 2]);
const listPi = (L) => say(`$x = ${L.map(s => piTex(...s)).join('$, $')}$`);
export const SOLVE_WAVES = {
    Easy: [
        function howMany(rng) {
            const f = rc(rng, ['sin', 'cos']), b = ri(rng, 1, 5), v = rc(rng, [0.2, 0.4, -0.3, -0.7, 0.8]);
            return { clue: `How many solutions does $${wave(f, 1, b)} = ${v}$ have for $0 \\le x \\le 2\\pi$?`, ...amount(2 * b), worked: `There ${b === 1 ? 'is $1$ wave' : `are $${b}$ waves`} from $0$ to $2\\pi$, and the line $y = ${v}$ cuts each wave twice: $2 \\times ${b} = ${2 * b}$` };
        },
        function noSolution(rng) {
            const a = ri(rng, 2, 6), f = rc(rng, ['sin', 'cos']), k = signed(rng, 1, 4), yes = rng() < 0.5, v = yes ? k + ri(rng, -a + 1, a - 1) : k + a + ri(rng, 1, 3);
            return { clue: `Does $${wave(f, a, rc(rng, [1, 2]), k)} = ${v}$ have any solutions?`, ...say(yes ? 'Yes' : 'No'), worked: `The left side goes from $${k - a}$ to $${k + a}$, and $${v}$ is ${yes ? 'in' : 'outside'} that range` };
        },
        function readSolutions(rng) {
            const f = rc(rng, ['sin', 'cos']), v = rc(rng, [0.5, -0.5]), a = rc(rng, [1, 2]), L = exactOf[f][v];
            return { clue: `Use the graph to solve $${wave(f, a)} = ${half(v * a)}$ for $0 \\le x \\le 2\\pi$.`, ...listPi(L), worked: `$\\${f} x = ${half(v)}$. The line meets the curve at $x = ${piTex(...L[0])}$ and $x = ${piTex(...L[1])}$`, diagram: graph([{ f, a }, { f: 'poly', c: [v * a], color: 'm' }], 2 * PI, [-a - 0.5, a + 0.5], { xPi: 6, W: 220, H: 110 }) };
        },
        function whereGreatest(rng) {
            const f = rc(rng, ['sin', 'cos']), b = rc(rng, [1, 2]), a = ri(rng, 2, 7), top = rng() < 0.5, first = f === 'sin' ? (top ? [1, 2] : [3, 2]) : top ? [0, 1] : [1, 1], L = []; for (let p = first[0] / first[1]; p <= 2 * b + 1e-9; p += 2) L.push(fr(Math.round(p * 2), 2 * b));
            return { clue: `For what values of $x$ from $0$ to $2\\pi$ does $y = ${wave(f, a, b)}$ reach its ${top ? 'greatest' : 'least'} value?`, ...listPi(L), worked: `$\\${f} ${coef(b, 'x')} = ${top ? 1 : -1}$ when $${coef(b, 'x')}$ is $${L.map(s => piTex(s[0] * b, s[1])).join('$, $')}$${b > 1 ? `, so $x$ is $${L.map(s => piTex(...s)).join('$, $')}$` : ''}` };
        },
    ],
    Medium: [
        function solveDouble(rng) {
            const f = rc(rng, ['sin', 'cos']), b = rc(rng, [2, 3]), v = rc(rng, [0.5, -0.5]), base = exactOf[f][v], hi = rc(rng, [1, 2]), L = []; for (let t = 0; t < b * hi / 2; t++) for (const [p, q] of base) if (p / q + 2 * t <= b * hi + 1e-9) L.push(fr(p + 2 * t * q, q * b));
            return L.length > 4 ? null : { clue: `Solve $${wave(f, 1, b)} = ${half(v)}$ for $0 \\le x \\le ${hi === 1 ? '\\pi' : '2\\pi'}$.`, ...listPi(L), worked: `$${b}x$ goes from $0$ to $${piTex(b * hi)}$. So $${b}x$ is $${L.map(s => piTex(s[0] * b, s[1])).join('$, $')}$. Divide each by $${b}$: $${L.map(s => piTex(...s)).join('$, $')}$` };
        },
        function solveShifted(rng) {
            const f = rc(rng, ['sin', 'cos']), a = rc(rng, [2, 4]), k = ri(rng, 1, 4), s = rc(rng, [0.5, -0.5]), L = exactOf[f][s], R = k + a * s;
            return { clue: `Solve $${wave(f, a, 1, k)} = ${R}$ for $0 \\le x \\le 2\\pi$.`, ...listPi(L), worked: `$${a}\\${f} x = ${R} - ${k} = ${a * s}$, so $\\${f} x = ${half(s)}$. Then $x = ${piTex(...L[0])}$ or $x = ${piTex(...L[1])}$` };
        },
        function graphInequality(rng) {
            const f = rc(rng, ['sin', 'cos']), v = rc(rng, [0.5, -0.5]), L = exactOf[f][v], above = f === 'sin' ? v > 0 : v < 0;
            return { clue: `Use the graph to solve $\\${f} x ${above === (f === 'sin') ? '>' : '<'} ${half(v)}$ for $0 \\le x \\le 2\\pi$.`, ...tex(`${piTex(...L[0])} < x < ${piTex(...L[1])}`), worked: `The curve meets the line at $x = ${piTex(...L[0])}$ and $x = ${piTex(...L[1])}$. It is ${above === (f === 'sin') ? 'above' : 'below'} the line between them`, diagram: graph([{ f }, { f: 'poly', c: [v], color: 'm' }], 2 * PI, [-1.5, 1.5], { xPi: 6, W: 220, H: 110 }) };
        },
        function calculatorSolve(rng) {
            const a = ri(rng, 3, 8), k = ri(rng, 1, 6), R = k + ri(rng, 1, a - 1), s = (R - k) / a, x1 = Math.asin(s), x2 = PI - x1;
            return Math.abs(s - 0.5) < 1e-9 || onEdge(x1, 2) || onEdge(x2, 2) ? null : { clue: `Solve $${wave('sin', a, 1, k)} = ${R}$ for $0 \\le x \\le 2\\pi$, to 2 decimal places.`, ...say(`$x \\approx ${x1.toFixed(2)}$, $${x2.toFixed(2)}$`), worked: `$\\sin x = \\frac{${R - k}}{${a}}$. The first solution is $x \\approx ${x1.toFixed(2)}$, and the second is $\\pi - x \\approx ${x2.toFixed(2)}$` };
        },
        function countWithLine(rng) {
            const b = ri(rng, 1, 3), a = ri(rng, 1, 3), f = rc(rng, ['sin', 'cos']), v = rc(rng, [a, -a]), n = f === 'cos' && v > 0 ? b + 1 : b;
            return { clue: `The line $y = ${v}$ just touches the graph of $y = ${wave(f, a, b)}$. At how many points does it touch for $0 \\le x \\le 2\\pi$?`, ...amount(n), worked: `The line is at the ${v > 0 ? 'peaks' : 'troughs'}. There ${b === 1 ? 'is $1$ wave' : `are $${b}$ waves`}, each with one${n > b ? `, and the last wave ends on another peak: $${b} + 1 = ${n}$` : `: $${n}$`}` };
        },
    ],
    Hard: [
        function lineAndWave(rng) {
            const f = rc(rng, ['sin', 'cos']), d = ri(rng, 2, 7);
            // crossings counted on the real functions
            const from = -10.003, g = (x) => Math[f](x) - x / d; let k = 0, p = g(from); for (let i = 1; i <= 4000; i++) { const q = g(from + i * 20 / 4000); if (p * q < 0 || q === 0) k++; p = q; }
            return { clue: `By drawing both graphs, find the number of solutions of $\\${f} x = \\frac{x}{${d}}$.`, ...amount(k), worked: `Draw $y = \\${f} x$ and $y = \\frac{x}{${d}}$\nThe line leaves the strip from $-1$ to $1$ at $x = ${d}$ and $x = -${d}$, so look only between these\nThe graphs cross $${k}$ ${k === 1 ? 'time' : 'times'}`, answerDiagram: { type: 'curves', essential: true, x: [-8, 8], y: [-2, 2], xStep: 2, yStep: 1, W: 220, H: 90, curves: [{ f }, { f: 'poly', c: [0, 1 / d], color: 'm' }] } };
        },
        function kForSolutions(rng) {
            const a = ri(rng, 2, 6), k = signed(rng, 1, 5), f = rc(rng, ['sin', 'cos']);
            return { clue: `For what values of $k$ does $${wave(f, a, 1, k)} = k$ have no solutions?`, ...say(`$k < ${k - a}$ or $k > ${k + a}$`), worked: `The left side has centre $${k}$ and amplitude $${a}$\nIts range is $[${k} - ${a}, ${k} + ${a}] = [${k - a}, ${k + a}]$\nThere is no solution when $k$ is outside it` };
        },
        function twoWaves(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 3), n = b === 1 ? 2 : 2 * b;
            let c = 0; const g = (x) => Math.sin(b * x) * a - Math.cos(x), N = 7200; let p = g(0); for (let i = 1; i <= N; i++) { const q = g(2 * PI * i / N); if (p * q < 0) c++; p = q; }
            return c !== n ? null : { clue: `How many times do the graphs of $y = ${wave('sin', a, b)}$ and $y = \\cos x$ cross for $0 \\le x \\le 2\\pi$?`, ...amount(c), worked: `Draw both on the same axes\n$${wave('sin', a, b)}$ has $${b}$ ${b === 1 ? 'wave' : 'waves'} and $\\cos x$ has $1$\nCount the crossings from $0$ to $2\\pi$: $${c}$`, answerDiagram: graph([{ f: 'sin', a, b }, { f: 'cos', color: 'm' }], 2 * PI, [-a - 0.5, a + 0.5], { H: 110 }) };
        },
        function shiftedSolve(rng) {
            const q = rc(rng, [3, 4, 6]), v = rc(rng, [0.5, -0.5]), f = rc(rng, ['sin', 'cos']), L = []; for (const t of [-2, 0, 2]) for (const [p, r] of exactOf[f][v]) { const x = p / r + t + 1 / q; if (x >= 0 && x <= 2) L.push(fr(Math.round(x * 12), 12)); }
            L.sort((m, n) => m[0] / m[1] - n[0] / n[1]);
            return { clue: `Solve $\\${f}\\left(x - \\frac{\\pi}{${q}}\\right) = ${half(v)}$ for $0 \\le x \\le 2\\pi$.`, ...listPi(L), worked: `$x - \\frac{\\pi}{${q}}$ goes from $-\\frac{\\pi}{${q}}$ to $${piTex(2 * q - 1, q)}$\nIn that domain it is $${L.map(s => piTex(s[0] * q - s[1], s[1] * q)).join('$, $')}$\nAdd $\\frac{\\pi}{${q}}$: $x$ is $${L.map(s => piTex(...s)).join('$, $')}$` };
        },
    ],
};

// ── Model periodic phenomena ────────────────────────────────────────────────────
const TIDE = [['The depth of water at a wharf', 'm', 'hours after midnight'], ['The height of the tide at a boat ramp', 'm', 'hours after midnight']];
const CYCLES = [['The temperature in a greenhouse', '°C', 24, 'hours after 9 am', 22, 8], ['The number of daylight hours in a town', 'h', 12, 'months after the December solstice', 12, 3], ['The height of a seat on a Ferris wheel', 'm', 10, 'minutes after the ride starts', 12, 10], ['The water level in a wave pool', 'm', 6, 'seconds after the machine starts', 2, 1], ['The number of rabbits on an island', 'hundreds', 8, 'years after 2020', 9, 4]];
const inside = (P) => `\\frac{${coef(fr(2, P)[0], '\\pi t')}}{${fr(2, P)[1]}}`;
const model = (f, a, P, c) => `${c} ${a < 0 ? '-' : '+'} ${Math.abs(a) === 1 ? '' : Math.abs(a)}\\${f}\\left(${inside(P)}\\right)`;
const cycleGraph = (f, a, P, c, names = {}) => ({ type: 'curves', essential: true, x: [0, 2 * P], y: [0, Math.ceil(c + Math.abs(a) + 1)], xStep: P / 2, W: 200, H: 118, xTitle: 't', yTitle: names.y ?? 'h', curves: [{ f, a, b: 2 * PI / P, k: c }] });
export const PERIODIC = {
    Easy: [
        function highest(rng) {
            const [w, u, P, t] = rcFresh(rng, CYCLES, 'adv12 cycle high'), c = ri(rng, 12, 30), a = ri(rng, 2, 9), top = rng() < 0.5;
            return { clue: `${w} is modelled by $y = ${model(rc(rng, ['sin', 'cos']), a, P, c)}$, where $y$ is in ${u === 'h' ? 'hours' : u === '°C' ? 'degrees Celsius' : u === 'm' ? 'metres' : u} and $t$ is the number of ${t}. Find its ${top ? 'greatest' : 'least'} value.`, ...amount(top ? c + a : c - a), worked: `The sine or cosine is at ${top ? 'most $1$' : 'least $-1$'}: $${c} ${top ? '+' : '-'} ${a} = ${top ? c + a : c - a}$` };
        },
        function cycleLength(rng) {
            const P = rc(rng, [4, 5, 6, 8, 10, 12, 24, 365]), [w, t] = rcFresh(rng, [['The height of a buoy', P === 365 ? 'days' : 'seconds'], ['The brightness of a star', 'days'], ['The level of a tidal pool', 'hours'], ['The pressure in a pipe', 'seconds'], ['The position of a pendulum', 'seconds']], 'adv12 cycle len');
            return { clue: `${w} is modelled by $y = ${model('sin', ri(rng, 2, 9), P, ri(rng, 10, 20))}$, where $t$ is in ${t}. How long is one cycle?`, ...amount(P, ` ${t}`), worked: `The period is $2\\pi \\div ${over2(fr(2, P), '\\pi')}$, which is $${P}$` };
        },
        function atStart(rng) {
            const [w, , P, t] = rcFresh(rng, CYCLES, 'adv12 cycle start'), c = ri(rng, 10, 25), a = signed(rng, 2, 8), f = rc(rng, ['sin', 'cos']);
            return { clue: `${w} is modelled by $y = ${model(f, a, P, c)}$, where $t$ is the number of ${t}. Find $y$ when $t = 0$.`, ...amount(f === 'sin' ? c : c + a), worked: f === 'sin' ? `$\\sin 0 = 0$, so $y = ${c}$` : `$\\cos 0 = 1$, so $y = ${c} ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${c + a}$` };
        },
        function readCycle(rng) {
            const P = rc(rng, [4, 6, 8, 12]), a = ri(rng, 1, 3), c = a + ri(rng, 1, 3), f = rc(rng, ['sin', 'cos']);
            return { clue: 'The graph shows the depth of water, $h$ metres, in a rock pool after $t$ hours. Find the greatest depth and the period.', ...say(`$${c + a}$ m, $${P}$ hours`), worked: `The peaks are at a height of $${c + a}$, and one whole wave takes $${P}$ hours`, diagram: cycleGraph(f, a, P, c) };
        },
    ],
    Medium: [
        function valueAtTime(rng) {
            const [w, u, t] = rcFresh(rng, TIDE, 'adv12 tide at'), P = 12, c = ri(rng, 3, 9), a = 2 * ri(rng, 1, 2), T = rc(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), f = rc(rng, ['sin', 'cos']), s = round(Math[f](2 * PI * T / P), 9);
            return c <= a || ![0, 0.5, -0.5, 1, -1].includes(s) ? null : { clue: `${w} is $h = ${model(f, a, P, c)}$ ${u}, where $t$ is the number of ${t}. Find $h$ when $t = ${T}$.`, ...amount(c + a * s, ' m'), worked: `$\\${f}\\left(${piTex(2 * T, P)}\\right)$ is $${half(s)}$. $${c} + ${a} \\times ${s < 0 ? `(${s})` : s} = ${c + a * s}$` };
        },
        function buildModel(rng) {
            const lo = ri(rng, 1, 4), a = ri(rng, 1, 5), hi = lo + 2 * a, c = lo + a, P = rc(rng, [6, 8, 10, 12, 24]), f = rc(rng, ['cos', 'cos-']), [w, t] = rcFresh(rng, [['The depth of a harbour in metres', 'hours'], ['The height of a piston in centimetres', 'seconds'], ['The height of a Ferris wheel seat in metres', 'minutes'], ['The length of a spring in centimetres', 'seconds']], 'adv12 build');
            return { clue: `${w} varies between $${lo}$ and $${hi}$, with a period of $${P}$ ${t}. It is at its ${f === 'cos' ? 'greatest' : 'least'} when $t = 0$. Write a model in the form $y = a\\cos bt + c$.`, ...tex(`y = ${f === 'cos' ? '' : '-'}${a === 1 ? '' : a}\\cos\\left(${inside(P)}\\right) + ${c}`), worked: `$c = \\frac{${lo} + ${hi}}{2} = ${c}$ and the amplitude is $\\frac{${hi} - ${lo}}{2} = ${a}$. $b = \\frac{2\\pi}{${P}}$, so $bt$ is $${inside(P)}$. It starts at ${f === 'cos' ? 'a peak, so $a$ is positive' : 'a trough, so $a$ is negative'}` };
        },
        function firstLow(rng) {
            const [w, , P, t] = rcFresh(rng, CYCLES, 'adv12 first low'), c = ri(rng, 10, 20), a = ri(rng, 2, 8), f = rc(rng, ['sin', 'cos']), hi = rng() < 0.5, k = f === 'sin' ? (hi ? 1 : 3) : hi ? 4 : 2, T = P * k / 4;
            return { clue: `${w} is modelled by $y = ${model(f, a, P, c)}$, where $t$ is the number of ${t}. Find the first value of $t$ after $t = 0$ that gives its ${hi ? 'greatest' : 'least'} value.`, ...tex(`t = ${T}`), worked: `The period is $${P}$. A ${f === 'sin' ? 'sine' : 'cosine'} wave first ${hi ? 'peaks' : 'reaches a trough'} after $\\frac{${k}}{4}$ of a cycle: $\\frac{${k}}{4} \\times ${P} = ${T}$` };
        },
        function ruleFromCycle(rng) {
            const P = rc(rng, [4, 6, 8, 12]), a = ri(rng, 1, 3), c = a + ri(rng, 1, 3);
            return { clue: 'The graph shows the height, $h$ metres, of a float after $t$ seconds. Write its rule in the form $h = a\\cos bt + c$.', ...tex(`h = ${a === 1 ? '' : a}\\cos\\left(${inside(P)}\\right) + ${c}`), worked: `The heights run from $${c - a}$ to $${c + a}$: centre $${c}$, amplitude $${a}$. The period is $${P}$, so $b = \\frac{2\\pi}{${P}}${piTex(2, P) === `\\frac{2\\pi}{${P}}` ? '' : ` = ${piTex(2, P)}`}$`, diagram: cycleGraph('cos', a, P, c) };
        },
    ],
    Hard: [
        function aboveLevel(rng) {
            const P = rc(rng, [12, 24, 6, 18]), c = ri(rng, 4, 9), a = 2 * ri(rng, 1, 2), up = rng() < 0.5, L = c + (up ? a / 2 : -a / 2), T = up ? [P / 6, 5 * P / 6] : [P / 3, 2 * P / 3], dur = up ? P / 3 : 2 * P / 3;
            return c <= a ? null : { clue: `The depth of water in a channel is $d = ${model('cos', a, P, c)}$ metres after $t$ hours. A ship needs at least $${L}$ m. For how many hours in each cycle can it pass?`, ...amount(dur, ' hours'), worked: `$\\cos\\left(${inside(P)}\\right) = ${half(up ? 0.5 : -0.5)}$ at $t = ${T[0]}$ and $t = ${T[1]}$\nThe depth is under $${L}$ m between these, for $${T[1]} - ${T[0]} = ${T[1] - T[0]}$ hours\n$${P} - ${T[1] - T[0]} = ${dur}$` };
        },
        function wheel(rng) {
            const r = ri(rng, 6, 20), g = ri(rng, 1, 4), P = rc(rng, [6, 8, 10, 12, 20]), [k, s] = rc(rng, [[6, 0.5], [3, -0.5], [4, 0]]), T = P / k, h = r + g - r * s;
            return !Number.isInteger(T * 2) ? null : { clue: `A wheel of radius $${r}$ m turns once every $${P}$ minutes. Its lowest point is $${g}$ m above the ground. Maya gets on at the bottom. Write a model for Maya's height, $h$, after $t$ minutes, and find the height after $${T}$ minutes.`, ...say(`$h = ${r + g} - ${r}\\cos\\left(${inside(P)}\\right)$, $${h}$ m`), worked: `The centre is $${g} + ${r} = ${r + g}$ m up, and the height starts at a trough\n$h = ${r + g} - ${r}\\cos\\left(${inside(P)}\\right)$\nAt $t = ${T}$: $\\cos\\left(${piTex(2, k)}\\right)$ is $${half(s)}$, and $${r + g} - ${r} \\times ${s < 0 ? `(${s})` : s} = ${h}$` };
        },
        function constantsFromData(rng) {
            const c = ri(rng, 12, 24), a = ri(rng, 2, 8), t1 = ri(rng, 1, 5), half0 = rc(rng, [3, 4, 6, 12]), t2 = t1 + half0;
            return { clue: `The temperature in a cave is modelled by a cosine curve. It reaches its greatest value, $${c + a}$°C, at $t = ${t1}$ hours and next reaches its least, $${c - a}$°C, at $t = ${t2}$. Find the amplitude, the period and the mean temperature.`, ...say(`$${a}$°C, $${2 * half0}$ hours, $${c}$°C`), worked: `Amplitude: $\\frac{${c + a} - ${c - a}}{2} = ${a}$\nPeak to trough is half a cycle: $2 \\times (${t2} - ${t1}) = ${2 * half0}$\nMean: $\\frac{${c + a} + ${c - a}}{2} = ${c}$` };
        },
        function timeBetweenLevels(rng) {
            const c = ri(rng, 6, 20), a = 2 * ri(rng, 1, 5), T = rc(rng, [12, 24, 36]), w = rcFresh(rng, ['The depth of water at a jetty', 'The height of a float', 'The level of a lagoon'], 'adv12 between levels');
            return { clue: `${w} is $h = ${c} - ${a}\\cos ${piTex(2, T)}t$ metres, $t$ hours after midnight. How long does it take to rise from its lowest level to $${c + a / 2}$ m?`, ...amount(T / 3, ' hours'), worked: `The lowest level is at $t = 0$\n$${c} - ${a}\\cos ${piTex(2, T)}t = ${c + a / 2}$ gives $\\cos ${piTex(2, T)}t = -\\frac{1}{2}$\nThe first solution is $${piTex(2, T)}t = \\frac{2\\pi}{3}$, so $t = ${T / 3}$` };
        },
        function firstTimeAt(rng) {
            const P = rc(rng, [12, 10, 8, 24, 15]), c = ri(rng, 8, 15), a = ri(rng, 3, 7), d = ri(rng, 1, a - 1), T = Math.asin(d / a) * P / (2 * PI);
            return onEdge(T, 2) ? null : { clue: `The height of a valve is $h = ${model('sin', a, P, c)}$ cm after $t$ seconds. When does it first reach $${c + d}$ cm? Answer to 2 decimal places.`, ...amount(T.toFixed(2), ' s'), worked: `$${a}\\sin\\left(${inside(P)}\\right) = ${d}$, so $\\sin\\left(${inside(P)}\\right) = \\frac{${d}}{${a}}$\n$${inside(P)} \\approx ${Math.asin(d / a).toFixed(4)}$\n$t \\approx ${T.toFixed(2)}$` };
        },
    ],
};

// ── Logarithmic scales ──────────────────────────────────────────────────────────
const sci = (p) => `10^{${p}}`;
export const LOG_SCALES = {
    Easy: [
        function phFrom(rng) {
            const p = ri(rng, 1, 13), w = rcFresh(rng, ['lemon juice', 'rain water', 'sea water', 'a cleaning spray', 'black coffee', 'pool water'], 'adv12 ph');
            return { clue: `The pH of a solution is $-\\log_{10} H$, where $H$ is its hydrogen ion concentration in moles per litre. A sample of ${w} has $H = ${sci(-p)}$. Find its pH.`, ...amount(p), worked: `$\\log_{10} ${sci(-p)} = -${p}$, so the pH is $${p}$` };
        },
        function timesStronger(rng) {
            const a = ri(rng, 3, 6), d = ri(rng, 1, 3);
            return { clue: `On a seismic scale, each step of $1$ means shaking $10$ times as large. How many times as large is the shaking in an earthquake of magnitude $${a + d}$ as in one of magnitude $${a}$?`, ...amount(10 ** d), worked: `The difference is $${a + d} - ${a} = ${d}$. $10^${d} = ${10 ** d}$` };
        },
        function decibelsFrom(rng) {
            const k = ri(rng, 2, 11), w = rcFresh(rng, ['a whisper', 'a busy street', 'a chainsaw', 'a library', 'a concert', 'a vacuum cleaner'], 'adv12 db');
            return { clue: `The loudness of a sound in decibels is $10\\log_{10} R$, where $R$ is its intensity compared with the quietest sound that can be heard. For ${w}, $R = ${sci(k)}$. Find its loudness.`, ...amount(10 * k, ' dB'), worked: `$\\log_{10} ${sci(k)} = ${k}$, and $10 \\times ${k} = ${10 * k}$` };
        },
        function whyLog(rng) {
            const [q, a, b] = rcFresh(rng, [['the populations of towns', 500, 5000000], ['the masses of animals in grams', 2, 4000000], ['the brightness of stars', 1, 1000000], ['the incomes of companies in dollars', 2000, 9000000]], 'adv12 why log');
            return { ...mcq(rng, `A graph is to show ${q}, which range from $${thin(a)}$ to $${thin(b)}$. Why is a logarithmic scale suitable?`, ['The values cover a very large range', 'The values are all positive', 'The values are whole numbers', 'The values increase steadily']), worked: 'On an ordinary scale the small values are squashed together near $0$. Here each power of $10$ gets the same space' };
        },
    ],
    Medium: [
        function concentration(rng) {
            const p = round(ri(rng, 21, 120) / 10, 1), e = Math.ceil(p), m = round(10 ** (e - p), 2);
            return Number.isInteger(p) || onEdge(10 ** (e - p), 2) ? null : { clue: `The pH of a solution is $-\\log_{10} H$. Find $H$ when the pH is $${p}$. Write it in the form $a \\times 10^n$, with $a$ to 2 decimal places.`, ...tex(`${m.toFixed(2)} \\times ${sci(-e)}`), worked: `$\\log_{10} H = -${p}$, so $H = ${sci(-p)}$. A calculator gives $${m.toFixed(2)} \\times ${sci(-e)}$` };
        },
        function compareQuakes(rng) {
            const a = ri(rng, 40, 60) / 10, d = ri(rng, 5, 25) / 10, r = 10 ** d;
            return Number.isInteger(d) || onEdge(r, 0) ? null : { clue: `The magnitude of an earthquake is $M = \\log_{10} A + k$, where $A$ is the size of the shaking and $k$ is constant. How many times as large is the shaking at magnitude $${round(a + d, 1)}$ as at $${a}$? Answer to the nearest whole number.`, ...amount(Math.round(r)), worked: `The difference of the logarithms is $${round(a + d, 1)} - ${a} = ${d}$. $10^{${d}} ${eq(r, Math.round(r))} ${Math.round(r)}$` };
        },
        function louder(rng) {
            const a = 5 * ri(rng, 8, 16), d = rc(rng, [3, 5, 6, 8, 12, 15, 20, 30]), r = 10 ** (d / 10);
            return onEdge(r, 0) ? null : { clue: `Loudness in decibels is $L = 10\\log_{10} R$, where $R$ is the relative intensity. One machine is at $${a + d}$ dB and another at $${a}$ dB. How many times as intense is the louder one, to the nearest whole number?`, ...amount(Math.round(r)), worked: `$10\\log_{10}\\left(\\frac{R_1}{R_2}\\right) = ${d}$, so $\\frac{R_1}{R_2} = 10^{${d / 10}} ${eq(r, Math.round(r))} ${Math.round(r)}$` };
        },
        function starLight(rng) {
            const d = ri(rng, 1, 6), a = ri(rng, -1, 3), r = 100 ** (d / 5);
            return onEdge(r, 1) ? null : { clue: `Two stars with magnitudes $m_1$ and $m_2$ have brightnesses in the ratio $10^{0.4(m_2 - m_1)}$, and the lower magnitude is brighter. How many times as bright is a star of magnitude $${a}$ as one of magnitude $${a + d}$, to 1 decimal place?`, ...amount(eq(r, round(r, 1)) === '=' ? round(r, 1) : r.toFixed(1)), worked: `$m_2 - m_1 = ${d}$. $10^{0.4 \\times ${d}} ${eq(r, round(r, 1))} ${eq(r, round(r, 1)) === '=' ? round(r, 1) : r.toFixed(1)}$` };
        },
        function readLogAxis(rng) {
            const k = ri(rng, 1, 5), n = ri(rng, 2, 4);
            return { clue: `On a logarithmic scale, the marks for $${thin(10 ** k)}$ and $${thin(10 ** (k + 1))}$ are $1$ cm apart. How far apart are the marks for $${thin(10 ** k)}$ and $${thin(10 ** (k + n))}$, and what value is halfway between $1$ and $10^${2 * n}$?`, ...say(`$${n}$ cm, $${thin(10 ** n)}$`), worked: `Each power of $10$ takes $1$ cm, and $10^${k + n} \\div 10^${k} = 10^${n}$. Halfway between $10^0$ and $10^${2 * n}$ is $10^${n} = ${10 ** n}$` };
        },
    ],
    Hard: [
        function manyMachines(rng) {
            const L = 5 * ri(rng, 10, 18), n = rc(rng, [2, 3, 4, 5, 6, 8]), v = L + 10 * Math.log10(n);
            return onEdge(v, 1) ? null : { clue: `Loudness is $L = 10\\log_{10} R$ decibels. One pump makes a sound of $${L}$ dB. Find the loudness, to 1 decimal place, when $${n}$ of these pumps run together and their intensities add.`, ...amount(v.toFixed(1), ' dB'), worked: `The relative intensity becomes $${n}R$\n$10\\log_{10}(${n}R)$ is $10\\log_{10} R + 10\\log_{10} ${n}$\n$${L} + 10\\log_{10} ${n} \\approx ${v.toFixed(1)}$` };
        },
        function dilute(rng) {
            const p = ri(rng, 2, 5), n = rc(rng, [2, 4, 5, 20, 50]), v = p + Math.log10(n);
            return onEdge(v, 2) ? null : { clue: `The pH of an acid is $-\\log_{10} H$, and it is $${p}$. Water is added until $H$ is $\\frac{1}{${n}}$ of what it was. Find the new pH, to 2 decimal places.`, ...amount(v.toFixed(2)), worked: `At first $H = ${sci(-p)}$, and now $H = \\frac{${sci(-p)}}{${n}}$\n$-\\log_{10} H$ is $${p} + \\log_{10} ${n}$\nThis is about $${v.toFixed(2)}$` };
        },
        function energyRatio(rng) {
            const a = ri(rng, 50, 65) / 10, d = rc(rng, [1, 2, 0.4, 0.6, 1.2, 1.4]), r = 10 ** (1.5 * d);
            return onEdge(r, 0) ? null : { clue: `The energy $E$ released by an earthquake of magnitude $M$ satisfies $\\log_{10} E = 1.5M + 4.8$. How many times as much energy does magnitude $${round(a + d, 1)}$ release as magnitude $${a}$? Answer to the nearest whole number.`, ...amount(Math.round(r)), worked: `Subtract the two equations: $\\log_{10}\\left(\\frac{E_1}{E_2}\\right) = 1.5 \\times ${d} = ${round(1.5 * d, 2)}$\n$\\frac{E_1}{E_2} = 10^{${round(1.5 * d, 2)}}$\n$10^{${round(1.5 * d, 2)}} ${eq(r, Math.round(r))} ${Math.round(r)}$` };
        },
        function phMix(rng) {
            const p = ri(rng, 2, 6), d = rc(rng, [1, 2, 3]), r = (10 ** -p + 10 ** -(p + d)) / 2, v = -Math.log10(r);
            return onEdge(v, 2) ? null : { clue: `The pH of a solution is $-\\log_{10} H$. Equal volumes of two solutions, with pH $${p}$ and pH $${p + d}$, are mixed, and $H$ becomes the mean of the two values. Find the new pH, to 2 decimal places.`, ...amount(v.toFixed(2)), worked: `The values of $H$ are $${sci(-p)}$ and $${sci(-p - d)}$\nTheir mean is $${sci(-p)} \\times \\frac{1 + ${sci(-d)}}{2}$\nThe pH is $${p} - \\log_{10}${round((1 + 10 ** -d) / 2, 5)} \\approx ${v.toFixed(2)}$` };
        },
        function decibelDrop(rng) {
            const L = 5 * ri(rng, 15, 22), p = rc(rng, [50, 60, 70, 75, 80, 90, 95]), k = (100 - p) / 100, v = L + 10 * Math.log10(k);
            return onEdge(v, 1) ? null : { clue: `Loudness is $L = 10\\log_{10} R$ decibels. Ear protection stops $${p}$% of the intensity $R$ of a sound of $${L}$ dB. What loudness is heard, to 1 decimal place?`, ...amount(v.toFixed(1), ' dB'), worked: `The intensity heard is $${k}R$\n$10\\log_{10}(${k}R)$ is $10\\log_{10} R + 10\\log_{10} ${k}$\n$${L} + 10\\log_{10} ${k} \\approx ${v.toFixed(1)}$` };
        },
        function straightLine(rng) {
            const a = rc(rng, [2, 3, 5]), b = ri(rng, 1, 4), A = 10 ** b;
            return { clue: `$y = ${A} \\times ${a}^x$ is plotted with $\\log_{10} y$ on the vertical axis. Show that the graph is a straight line, and state its intercept and its gradient to 3 decimal places.`, ...say(`Intercept $${b}$, gradient $${Math.log10(a).toFixed(3)}$`), worked: `$\\log_{10} y$ is $\\log_{10} ${A} + x\\log_{10} ${a}$\nThis has the form $c + mx$\n$c = \\log_{10} ${A} = ${b}$ and $m = \\log_{10} ${a} \\approx ${Math.log10(a).toFixed(3)}$` };
        },
    ],
};
