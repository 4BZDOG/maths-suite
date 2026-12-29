// generators/topics/senior/std11Linear.js — Year 11 Standard, Linear relationships (MST-11-02):
// gradient and y-intercept, graphing straight lines, linear models in context, and direct variation.
//   Easy   — read or use y = mx + c in one step
//   Medium — build the equation, or work backwards from a value
//   Hard   — two points with neither on the axis, another form of the equation, limits of a model
//
// A line to draw has blank axes on the sheet and the finished graph on the worked copy (`answerDiagram`).

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { cash, cashAnswer, amount, eq, formula, n, say, sheet, step, table } from '../../shared/senior.js';
import { times } from '../../shared/summary.js';

const cents = (v) => round(v, 2);
/** " + 3", " - 3" or nothing. */
const plus = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`);
/** A number after an operation sign: negatives go in brackets. */
const br = (v) => (v < 0 ? `(${v})` : String(v));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A gradient p/q in lowest terms as TeX: 3, -2, \frac{1}{2}, -\frac{2}{3}. */
const ratio = (p, q = 1) => {
    const g = gcd(p, q) * Math.sign(q), a = p / g, b = q / g;
    return b === 1 ? String(a) : `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${b}}`;
};
/** mx + c, with m = p/q. */
const expr = (p, c, q = 1, x = 'x') => { const m = ratio(p, q); return `${m === '1' ? '' : m === '-1' ? '-' : m}${x}${plus(c)}`; };
const eqn = (p, c, q = 1) => `y = ${expr(p, c, q)}`;
const pt = (x, y) => `$(${x}, ${y})$`;
const pointAnswer = (x, y) => ({ answer: `(${x},${y})`, answerDisplay: pt(x, y) });
const slopeOf = (rng, max = 4) => rc(rng, [-1, 1]) * ri(rng, 1, max);
const nonZero = (rng, a, b) => { const v = ri(rng, a, b); return v || rc(rng, [a, b]); };

const WINDOW = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
const inside = (x, y) => Math.abs(x) <= 6 && Math.abs(y) <= 6;
/** The number plane with some lines ([m, c]) and points on it. */
const plane = (lines, points = []) => ({ type: 'line-graph', essential: true, ...WINDOW, lines: lines.map(([m, c]) => ({ m, c })), points });
/** Whole-number points of y = (p/q)x + c that show in the window, left to right. */
const gridPoints = (p, c, q = 1) => times(13, i => i - 6).filter(x => Number.isInteger(p * x / q)).map(x => [x, p * x / q + c]).filter(([x, y]) => inside(x, y));
/** A line that crosses the window with its y-intercept and another grid point in it: [p, q, c, [x, y]]. */
function shownLine(rng, fractions = false) {
    const [p, q] = fractions ? rc(rng, [[1, 2], [-1, 2], [3, 2], [-3, 2], [1, 3], [-1, 3], [2, 3], [-2, 3]]) : [slopeOf(rng, 3), 1], c = ri(rng, -4, 4);
    const others = gridPoints(p, c, q).filter(([x]) => x !== 0 && Math.abs(x) >= (q === 1 && Math.abs(p) > 1 ? 1 : 2));
    return others.length ? { p, q, c, m: p / q, at: rc(rng, others) } : null;
}
/** A line to draw: blank axes, and the finished graph for the worked copy. */
const draw = (m, c, points) => ({ diagram: plane([]), answerDiagram: plane([[m, c]], points.map(([x, y]) => [x, y, 'coords'])) });

// ── Gradient and y-intercept ────────────────────────────────────────────────────
const both = (g, c) => ({ answer: `m=${g},c=${c}`, answerDisplay: `Gradient $${g}$, y-intercept $${c}$` });
const GRADIENT = {
    Easy: [
        function fromEquation(rng) {
            const m = slopeOf(rng, 9), c = nonZero(rng, -9, 9);
            return { clue: `${rc(rng, ['State', 'Write down'])} the gradient and the y-intercept of $${eqn(m, c)}$.`, ...both(m, c), worked: `In $y = mx + c$, the gradient is $m = ${m}$ and the y-intercept is $c = ${c}$` };
        },
        function interceptFromGraph(rng) {
            const l = shownLine(rng);
            return l && { clue: 'What is the y-intercept of this line?', ...amount(l.c), worked: `The line crosses the y-axis at ${pt(0, l.c)}`, diagram: plane([[l.m, l.c]]) };
        },
        function gradientFromGraph(rng) {
            const l = shownLine(rng);
            if (!l) return null;
            const [x, y] = l.at, run = Math.abs(x), rise = Math.sign(x) * (y - l.c);
            return { clue: 'Find the gradient of the line through the two marked points.', ...amount(l.p), worked: `From left to right, the line ${rise > 0 ? 'rises' : 'falls'} ${n(Math.abs(rise))} over a run of ${n(run)}: $\\frac{${rise}}{${run}} = ${l.p}$`, diagram: plane([[l.m, l.c]], [[0, l.c, undefined], [x, y, undefined]]) };
        },
        function riseRun(rng) {
            const run = ri(rng, 2, 6), m = ri(rng, 2, 5), rise = m * run, down = rng() < 0.4;
            return { clue: `A line ${down ? 'falls' : 'rises'} ${n(rise)} units for every ${n(run)} units it moves to the right. What is its gradient?`, ...amount(down ? -m : m), worked: `$\\frac{\\text{rise}}{\\text{run}} = \\frac{${down ? -rise : rise}}{${run}} = ${down ? -m : m}$` };
        },
        function writeIt(rng) {
            const m = slopeOf(rng, 8), c = nonZero(rng, -9, 9);
            return { clue: `A line has a gradient of $${m}$ and a y-intercept of $${c}$. Write its equation.`, ...formula(eqn(m, c)), worked: `Put $m = ${m}$ and $c = ${c}$ into $y = mx + c$: $${eqn(m, c)}$` };
        },
        function reordered(rng) {
            const m = slopeOf(rng, 9), c = nonZero(rng, 2, 9), ask = rng() < 0.5;
            return { clue: `What is the ${ask ? 'gradient' : 'y-intercept'} of the line $y = ${c}${m > 0 ? ' + ' : ' - '}${Math.abs(m) === 1 ? '' : Math.abs(m)}x$?`, ...amount(ask ? m : c), worked: `Put the $x$ term first: $${eqn(m, c)}$, so ${ask ? `the gradient is $${m}$` : `the y-intercept is $${c}$`}` };
        },
        function signOf(rng) {
            const flat = rng() < 0.3, l = flat ? { m: 0, c: nonZero(rng, -4, 4) } : shownLine(rng);
            if (!l) return null;
            const word = flat ? 'Zero' : l.m > 0 ? 'Positive' : 'Negative';
            return { clue: 'Is the gradient of this line positive, negative or zero?', ...say(word), worked: flat ? 'The line is horizontal, so it does not rise or fall' : `The line goes ${l.m > 0 ? 'up' : 'down'} from left to right`, diagram: plane([[l.m, l.c]]) };
        },
    ],
    Medium: [
        function equationFromGraph(rng) {
            const l = shownLine(rng, rng() < 0.5);
            if (!l || !l.c) return null;
            const [x, y] = l.at, run = Math.abs(x), rise = Math.sign(x) * (y - l.c);
            return { clue: 'Find the equation of this line in the form $y = mx + c$.', ...formula(eqn(l.p, l.c, l.q)), worked: `The y-intercept is $${l.c}$. The gradient is $\\frac{${rise}}{${run}}${ratio(rise, run) === `\\frac{${rise}}{${run}}` ? '' : ` = ${ratio(rise, run)}`}$, so $${eqn(l.p, l.c, l.q)}$`, diagram: plane([[l.m, l.c]], [[0, l.c, undefined], [x, y, undefined]]) };
        },
        function twoPoints(rng) {
            const m = slopeOf(rng, 5), d = ri(rng, 2, 5), x = ri(rng, -5, 4), y = ri(rng, -8, 8);
            return { clue: `Find the gradient of the line that joins ${pt(x, y)} and ${pt(x + d, y + m * d)}.`, ...amount(m), worked: `$m = \\frac{${y + m * d} - ${br(y)}}{${x + d} - ${br(x)}} = \\frac{${m * d}}{${d}} = ${m}$` };
        },
        function divideFirst(rng) {
            const k = ri(rng, 2, 5), m = slopeOf(rng, 5), c = nonZero(rng, -6, 6);
            return { clue: `Find the gradient and the y-intercept of the line $${k}y = ${expr(k * m, k * c)}$.`, ...both(m, c), worked: `Divide every term by ${n(k)}: $${eqn(m, c)}$, so $m = ${m}$ and $c = ${c}$` };
        },
        function fromTable(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -9, 9);
            return { clue: 'The table shows points on a straight line. Find its equation.', ...formula(eqn(m, c)), worked: `The y-intercept is $${c}$, from the first column. The gradient is $${m}$, the change in $y$ for each step of ${n(1)}`, diagram: table(['x', 0, 1, 2, 3], [['y', ...times(4, i => m * i + c)]]) };
        },
        function interceptAndPoint(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -8, 8), x = ri(rng, 2, 6);
            return { clue: `A line passes through ${pt(0, c)} and ${pt(x, m * x + c)}. Find its equation.`, ...formula(eqn(m, c)), worked: `The y-intercept is $${c}$. $m = \\frac{${m * x + c} - ${br(c)}}{${x} - 0} = ${m}$, so $${eqn(m, c)}$` };
        },
        function matchGraph(rng) {
            const l = shownLine(rng);
            if (!l || !l.c || Math.abs(l.p) === Math.abs(l.c)) return null;
            return { ...mcq(rng, 'Which equation matches this graph?', [[l.p, l.c], [-l.p, l.c], [l.p, -l.c], [l.c, l.p]].map(([m, c]) => `$${eqn(m, c)}$`)), worked: `The line crosses the y-axis at $${l.c}$ and has a ${l.p > 0 ? 'positive' : 'negative'} gradient of $${l.p}$`, diagram: plane([[l.m, l.c]]) };
        },
        function steeper(rng) {
            const a = slopeOf(rng, 7), b = slopeOf(rng, 7), c = nonZero(rng, -6, 6), d = nonZero(rng, -6, 6);
            if (Math.abs(Math.abs(a) - Math.abs(b)) < 1) return null;
            const first = Math.abs(a) > Math.abs(b), [m, k] = first ? [a, c] : [b, d];
            return { clue: `Which line is steeper: $${eqn(a, c)}$ or $${eqn(b, d)}$?`, ...formula(eqn(m, k)), worked: `Compare the sizes of the gradients, without their signs: $${Math.max(Math.abs(a), Math.abs(b))} > ${Math.min(Math.abs(a), Math.abs(b))}$` };
        },
    ],
    Hard: [
        function twoFarPoints(rng) {
            const m = slopeOf(rng, 4), c = nonZero(rng, -9, 9), x = ri(rng, 1, 4), z = x + ri(rng, 2, 4), y = m * x + c, w = m * z + c;
            return { clue: `Find the equation of the line through ${pt(x, y)} and ${pt(z, w)}.`, ...formula(eqn(m, c)), worked: `$m = \\frac{${w} - ${br(y)}}{${z} - ${x}} = ${m}$\nAt ${pt(x, y)}, $${y} = ${m} \\times ${x} + c$, so $c = ${c}$\n$${eqn(m, c)}$` };
        },
        function general(rng) {
            const b = ri(rng, 2, 5), a = ri(rng, 1, 7), c = nonZero(rng, -5, 5), minus = rng() < 0.4;
            if (gcd(a, b) !== 1) return null;
            const A = a === 1 ? '' : a, p = minus ? a : -a;
            return { clue: `Find the gradient and the y-intercept of the line $${A}x ${minus ? '-' : '+'} ${b}y = ${minus ? -b * c : b * c}$.`, ...both(ratio(p, b), c), worked: `$${minus ? '-' : ''}${b}y = ${minus ? -b * c : b * c} - ${A}x$\nDivide by $${minus ? -b : b}$: $${eqn(p, c, b)}$` };
        },
        function missingCoordinate(rng) {
            const m = slopeOf(rng, 5), x = ri(rng, -4, 5), y = ri(rng, -8, 8), d = ri(rng, 2, 6);
            return { clue: `The line that joins ${pt(x, y)} and $(${x + d}, k)$ has a gradient of $${m}$. Find the value of $k$.`, ...amount(y + m * d), worked: `$\\frac{k - ${br(y)}}{${x + d} - ${br(x)}} = ${m}$\n$k - ${br(y)} = ${m} \\times ${d} = ${m * d}$\n$k = ${y + m * d}$` };
        },
        function slip(rng) {
            const m = ri(rng, 2, 5), d = ri(rng, 2, 4), x = ri(rng, 0, 4), y = ri(rng, 1, 6), who = pickName(rng);
            return { ...mcq(rng, `${who} finds the gradient of the line through ${pt(x, y)} and ${pt(x + d, y + m * d)} as $\\frac{${d}}{${m * d}}$. What went wrong?`, ['The run was divided by the rise', 'The points were used in the wrong order', 'The gradient should be negative', 'Nothing: the gradient is correct']), worked: `The gradient is rise over run\n$m = \\frac{${m * d}}{${d}} = ${m}$` };
        },
        function pointAndGradient(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -9, 9), x = rc(rng, [-3, -2, 2, 3, 4, 5]), y = m * x + c;
            return { clue: `A line has a gradient of $${m}$ and passes through ${pt(x, y)}. Find its equation.`, ...formula(eqn(m, c)), worked: `$${y} = ${m} \\times ${br(x)} + c$\n$c = ${y} - ${br(m * x)} = ${c}$\n$${eqn(m, c)}$` };
        },
        function graphToGeneral(rng) {
            const l = shownLine(rng, true);
            if (!l || !l.c) return null;
            const [x, y] = l.at;
            return { clue: `The line crosses the y-axis at ${pt(0, l.c)}. Find its equation, then find $y$ when $x = ${6 * l.q}$.`, ...amount(6 * l.p + l.c), worked: `$m = \\frac{${y} - ${br(l.c)}}{${x}} = ${ratio(l.p, l.q)}$\n$${eqn(l.p, l.c, l.q)}$\n$y = ${ratio(l.p, l.q)} \\times ${6 * l.q}${plus(l.c)} = ${6 * l.p + l.c}$`, diagram: plane([[l.m, l.c]], [[x, y, 'coords']]) };
        },
        function onTheLine(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -9, 9), x = ri(rng, 2, 8), k = m * x + c;
            return { clue: `The point ${`$(p, ${k})$`} lies on the line through ${pt(0, c)} with a gradient of $${m}$. Find the value of $p$.`, ...amount(x), worked: `The line is $${eqn(m, c)}$\n$${k} = ${expr(m, c, 1, 'p')}$, so $${m === 1 ? '' : m === -1 ? '-' : m}p = ${k - c}$\n$p = ${x}$` };
        },
    ],
};

// ── Graph straight lines ────────────────────────────────────────────────────────
const drawIt = (rng, eq) => `${rc(rng, ['Draw the graph of', 'Graph the line'])} $${eq}$ on the number plane.`;
const through = (a, b) => ({ answer: `(${a})(${b})`, answerDisplay: `A line through ${pt(...a)} and ${pt(...b)}` });
const GRAPHING = {
    Easy: [
        function tableCell(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -8, 8), i = ri(rng, 0, 4), xs = [-1, 0, 1, 2, 3];
            return { clue: `Complete the table for $${eqn(m, c)}$.`, ...amount(m * xs[i] + c), worked: `When $x = ${xs[i]}$, $y = ${m} \\times ${br(xs[i])}${plus(c)} = ${m * xs[i] + c}$`, diagram: table(['x', ...xs], [['y', ...xs.map((x, j) => (j === i ? '?' : m * x + c))]]) };
        },
        function valueAt(rng) {
            const m = slopeOf(rng, 7), c = nonZero(rng, -9, 9), x = ri(rng, 2, 9);
            return { clue: `A point on the line $${eqn(m, c)}$ has an x-coordinate of $${x}$. Find its y-coordinate.`, ...amount(m * x + c), worked: `$y = ${m} \\times ${x}${plus(c)} = ${m * x + c}$` };
        },
        function lies(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -9, 9), x = ri(rng, 1, 6), yes = rng() < 0.5, y = m * x + c + (yes ? 0 : nonZero(rng, -3, 3));
            return { clue: `Does the point ${pt(x, y)} lie on the line $${eqn(m, c)}$?`, ...say(yes ? 'Yes' : 'No'), worked: `When $x = ${x}$, $y = ${m} \\times ${x}${plus(c)} = ${m * x + c}$${yes ? '' : `, not $${y}$`}` };
        },
        function crossesAt(rng) {
            const m = slopeOf(rng, 7), c = nonZero(rng, -9, 9);
            return { clue: `At what point does the graph of $${eqn(m, c)}$ cross the y-axis?`, ...pointAnswer(0, c), worked: `The y-intercept is $${c}$, and $x = 0$ on the y-axis: ${pt(0, c)}` };
        },
        function readY(rng) {
            const l = shownLine(rng);
            if (!l) return null;
            const [x, y] = l.at;
            return { clue: `Use the graph to find $y$ when $x = ${x}$.`, ...amount(y), worked: `Go from $x = ${x}$ to the line, then across to the y-axis: $y = ${y}$`, diagram: plane([[l.m, l.c]]) };
        },
        function drawEasy(rng) {
            const m = rc(rng, [1, 2, -1, -2, 3]), c = ri(rng, -3, 3), p = [0, c], q = [1, m + c];
            return { clue: drawIt(rng, eqn(m, c)), ...through(p, q), worked: `Plot the y-intercept ${pt(...p)}. The gradient is $${m}$, so go across ${n(1)} and ${m > 0 ? 'up' : 'down'} ${n(Math.abs(m))} to ${pt(...q)}`, ...draw(m, c, [p, q]) };
        },
    ],
    Medium: [
        function drawFraction(rng) {
            const l = shownLine(rng, true);
            if (!l || !inside(l.q, l.p + l.c)) return null;
            const p = [0, l.c], q = [l.q, l.p + l.c];
            return { clue: drawIt(rng, eqn(l.p, l.c, l.q)), ...through(p, q), worked: `Plot ${pt(...p)}. The gradient is $${ratio(l.p, l.q)}$, so go across ${n(l.q)} and ${l.p > 0 ? 'up' : 'down'} ${n(Math.abs(l.p))} to ${pt(...q)}`, ...draw(l.m, l.c, [p, q]) };
        },
        function findX(rng) {
            const m = slopeOf(rng, 7), c = nonZero(rng, -9, 9), x = nonZero(rng, -6, 9), y = m * x + c;
            return { clue: `The line $${eqn(m, c)}$ passes through $(a, ${y})$. Find the value of $a$.`, ...amount(x), worked: `$${expr(m, c, 1, 'a')} = ${y}$, so $${m === 1 ? '' : m === -1 ? '-' : m}a = ${y - c}$ and $a = ${x}$` };
        },
        function twoIntercepts(rng) {
            const x = nonZero(rng, -6, 6), m = slopeOf(rng, 5), c = -m * x;
            return { clue: `Find where the line $${eqn(m, c)}$ crosses each axis.`, answer: `(0,${c}),(${x},0)`, answerDisplay: `${pt(0, c)} and ${pt(x, 0)}`, worked: `On the y-axis $x = 0$, so $y = ${c}$. On the x-axis $y = 0$, so $${m === 1 ? '' : m === -1 ? '-' : m}x = ${-c}$ and $x = ${x}$` };
        },
        function spreadsheet(rng) {
            const m = ri(rng, 2, 6), c = nonZero(rng, -8, 9), i = ri(rng, 1, 3), xs = times(4, j => j);
            return { clue: `Column B of this spreadsheet uses $${eqn(m, c)}$. Cell B2 holds the formula =${m}*A2${c > 0 ? '+' : '-'}${Math.abs(c)}, and it is filled down. What value does B${i + 2} show?`, ...amount(m * xs[i] + c), worked: `A${i + 2} is $${xs[i]}$, so B${i + 2} is $${m} \\times ${xs[i]}${plus(c)} = ${m * xs[i] + c}$`, diagram: sheet(['x', 'y'], xs.map((x, j) => [x, j === i ? '?' : j < i ? m * x + c : ''])) };
        },
        function readX(rng) {
            const l = shownLine(rng, rng() < 0.4);
            if (!l) return null;
            const [x, y] = l.at;
            return { clue: `Use the graph to find the value of $x$ that gives $y = ${y}$.`, ...amount(x), worked: `Go across from $y = ${y}$ to the line, then to the x-axis: $x = ${x}$`, diagram: plane([[l.m, l.c]]) };
        },
        function whichPoint(rng) {
            const m = slopeOf(rng, 4), c = nonZero(rng, -7, 7), x = ri(rng, 2, 5), y = m * x + c, opts = [pt(x, y), pt(y, x), pt(x, y + 2), pt(-x, y)];
            if (new Set(opts).size < 4 || m * y + c === x) return null;
            return { ...mcq(rng, `Which point lies on the graph of $${eqn(m, c)}$?`, opts), worked: `When $x = ${x}$, $y = ${m} \\times ${x}${plus(c)} = ${y}$` };
        },
        function twoCells(rng) {
            const p = rc(rng, [1, 3, -1, -3]), c = nonZero(rng, -6, 6), xs = [-2, 0, 2, 4], v = xs.map(x => p * x / 2 + c), [i, j] = rc(rng, [[0, 2], [0, 3], [1, 3], [1, 2]]);
            return { clue: `Find the two missing values, in order, for $${eqn(p, c, 2)}$.`, answer: `${v[i]}, ${v[j]}`, answerDisplay: `$${v[i]}$ and $${v[j]}$`, worked: `When $x = ${xs[i]}$, $y = ${ratio(p, 2)} \\times ${br(xs[i])}${plus(c)} = ${v[i]}$. When $x = ${xs[j]}$, $y = ${ratio(p, 2)} \\times ${br(xs[j])}${plus(c)} = ${v[j]}$`, diagram: table(['x', ...xs], [['y', ...v.map((y, k) => (k === i || k === j ? '?' : y))]]) };
        },
    ],
    Hard: [
        function drawGeneral(rng) {
            const [a, b] = rc(rng, [[1, 2], [2, 1], [2, 3], [3, 2], [1, 3], [3, 1], [1, 1]]), k = a * b * rc(rng, [1, 2, 3]) * rc(rng, [-1, 1]), x = k / a, y = k / b;
            if (!inside(x, y) || Math.max(Math.abs(x), Math.abs(y)) < 2) return null;
            const co = (v) => (v === 1 ? '' : v);
            return { clue: drawIt(rng, `${co(a)}x + ${co(b)}y = ${k}`).replace(' on the', ', by finding both intercepts, on the'), ...through([x, 0], [0, y]), worked: `When $y = 0$, $x = ${x}$, giving ${pt(x, 0)}\nWhen $x = 0$, $y = ${y}$, giving ${pt(0, y)}\nDraw the line through both points`, ...draw(-a / b, y, [[x, 0], [0, y]]) };
        },
        function wrongCell(rng) {
            const m = slopeOf(rng, 5), c = nonZero(rng, -8, 8), xs = [0, 1, 2, 3, 4], i = ri(rng, 1, 3), off = nonZero(rng, -3, 3), v = xs.map(x => m * x + c);
            return { clue: 'The points in this table should lie on one straight line, but one y-value is wrong. Find the correct value.', ...amount(v[i]), worked: `The other values follow $${eqn(m, c)}$\nAt $x = ${i}$ the table has $${v[i] + off}$\nIt should be $${m} \\times ${i}${plus(c)} = ${v[i]}$`, diagram: table(['x', ...xs], [['y', ...v.map((y, j) => (j === i ? y + off : y))]]) };
        },
        function triangle(rng) {
            const m = slopeOf(rng, 4), x = rc(rng, [-1, 1]) * ri(rng, 2, 8), c = -m * x, a = Math.abs(x * c) / 2;
            return { clue: `The graph of $${eqn(m, c)}$ makes a triangle with the two axes. Find its area in square units.`, ...amount(a, ' square units'), worked: `The line crosses the y-axis at $${c}$\nIt crosses the x-axis where $${expr(m, c)} = 0$, at $x = ${x}$\n$\\frac{1}{2} \\times ${Math.abs(x)} \\times ${Math.abs(c)} = ${a}$` };
        },
        function extend(rng) {
            const m = slopeOf(rng, 4), c = nonZero(rng, -7, 7), d = ri(rng, 2, 4), x = ri(rng, 8, 20);
            return { clue: `A graph is a straight line through ${pt(0, c)} and ${pt(d, m * d + c)}. Find the value of $y$ when $x = ${x}$, which is off the page.`, ...amount(m * x + c), worked: `$m = \\frac{${m * d + c} - ${br(c)}}{${d}} = ${m}$\nThe line is $${eqn(m, c)}$\n$y = ${m} \\times ${x}${plus(c)} = ${m * x + c}$` };
        },
        function fromIntercepts(rng) {
            const x = nonZero(rng, -6, 6), m = slopeOf(rng, 5), c = -m * x;
            return { clue: `A line cuts the x-axis at $${x}$ and the y-axis at $${c}$. Find its equation.`, ...formula(eqn(m, c)), worked: `The points are ${pt(x, 0)} and ${pt(0, c)}\n$m = \\frac{${c} - 0}{0 - ${br(x)}} = ${m}$\n$${eqn(m, c)}$` };
        },
        function drawFromPoint(rng) {
            const m = rc(rng, [1, 2, -1, -2, 3, -3]), x = rc(rng, [-3, -2, -1, 1, 2, 3]), c = ri(rng, -4, 4), y = m * x + c;
            if (!inside(x, y) || !c) return null;
            return { clue: `Draw the line that passes through ${pt(x, y)} with a gradient of $${m}$. Write its equation.`, ...formula(eqn(m, c)), worked: `From ${pt(x, y)}, step across ${n(1)} and ${m > 0 ? 'up' : 'down'} ${n(Math.abs(m))}, and draw the line\nIt crosses the y-axis at $${c}$\n$${eqn(m, c)}$`, ...draw(m, c, [[x, y], [0, c]]) };
        },
    ],
};

// ── Linear models in context ────────────────────────────────────────────────────
// Something that starts at `c` and goes up by `m` for each `x`.
const COSTS = [
    { who: 'A plumber', job: 'a job', x: 'hours', one: 'hour', c: [60, 120, 10], m: [70, 110, 5] },
    { who: 'A taxi driver', job: 'a trip', x: 'kilometres', one: 'kilometre', c: [4, 8, 1], m: [2, 4, 0.5] },
    { who: 'A printer', job: 'an order', x: 'shirts', one: 'shirt', c: [30, 80, 10], m: [12, 22, 1] },
    { who: 'A venue', job: 'a party', x: 'guests', one: 'guest', c: [150, 400, 50], m: [18, 35, 1] },
    { who: 'A boat hire shop', job: 'a hire', x: 'hours', one: 'hour', c: [20, 60, 5], m: [25, 45, 5] },
    { who: 'A phone company', job: 'a month', x: 'gigabytes', one: 'gigabyte', c: [15, 40, 5], m: [2, 6, 1] },
];
// Something that starts at `c` and runs down by `m` for each `x`.
const FALLS = [
    { thing: 'the water in a tank, in litres', V: 'V', x: 'minutes', one: 'minute', unit: ' L', c: [200, 900, 50], m: [5, 25, 5], end: 'empty' },
    { thing: 'the height of a candle, in centimetres', V: 'h', x: 'hours', one: 'hour', unit: ' cm', c: [12, 30, 2], m: [1, 3, 0.5], end: 'burnt out' },
    { thing: 'the fuel in a car, in litres', V: 'F', x: 'hours', one: 'hour', unit: ' L', c: [40, 80, 5], m: [4, 8, 1], end: 'empty' },
    { thing: 'the money left on a gift card, in dollars', V: 'M', x: 'weeks', one: 'week', unit: '', c: [100, 300, 20], m: [10, 25, 5], end: 'used up' },
];
const costly = (rng, key) => { const s = rcFresh(rng, COSTS, `s6 ${key}`); return { ...s, c: step(rng, ...s.c), m: step(rng, ...s.m), v: s.x[0] }; };
const falling = (rng, key) => {
    const s = rcFresh(rng, FALLS, `s6 ${key}`), c = step(rng, ...s.c), m = step(rng, ...s.m);
    return Number.isInteger(c / m) && c / m >= 4 ? { ...s, c, m, last: c / m } : null;
};
const cost = (s) => `C = ${s.c} + ${s.m}${s.v}`;
const drop = (s) => `${s.V} = ${s.c} - ${s.m === 1 ? '' : s.m}t`;
/** A context graph in one quadrant, from 0 to `to` along the bottom. */
function contextGraph(c, m, to, xTitle, yTitle, yStep, points = []) {
    return { type: 'curves', essential: true, x: [0, to], y: [0, Math.ceil((m * to + c) / yStep) * yStep], xStep: 1, yStep, xTitle, yTitle, curves: [{ f: 'poly', c: [c, m] }], points };
}
const capital = (s) => s[0].toUpperCase() + s.slice(1);
/** Costs whose graph can be read: the fee is on a gridline, and so is the cost of every even number. */
function readable(rng, key) {
    const s = rcFresh(rng, COSTS.filter(k => k.x !== 'kilometres'), `s6 ${key}`), u = rc(rng, [10, 20, 30, 40, 50, 100]), c = u * ri(rng, 1, 3), m = u * rc(rng, [0.5, 1]);
    return { ...s, c, m, v: s.x[0], to: 6, graph: (points) => contextGraph(c, m, 6, capital(s.x), 'Cost ($)', u, points) };
}
const LIMITS = [
    ['The height of a sunflower is modelled by $h = 4t + 20$ cm, where $t$ is in days.', 'The plant will stop growing, but the model never stops', ['The plant starts at $0$ cm', 'The height goes down each day', 'Height cannot be measured in centimetres']],
    ['The water in a bath is modelled by $V = 180 - 15t$ litres, where $t$ is in minutes.', 'After $12$ minutes the model gives a negative volume', ['The bath starts empty', 'The volume rises each minute', 'The model works for every value of $t$']],
    ['A runner\'s distance is modelled by $d = 12t$ km, where $t$ is in hours.', 'A runner cannot keep the same speed for many hours', ['The runner starts $12$ km ahead', 'The distance goes down', 'The gradient is $0$']],
    ['The cost of a school camp is modelled by $C = 900 + 45n$ dollars, where $n$ is the number of students.', 'The number of students must be a whole number, and buses can fill up', ['The cost is $0$ with no students', 'The cost falls as students join', 'A cost cannot be a straight line']],
    ['The temperature of a cooling drink is modelled by $T = 80 - 2t$ °C, where $t$ is in minutes.', 'The drink stops cooling once it reaches room temperature', ['The drink starts at $2$°C', 'The temperature rises', 'The model starts at $t = 80$']],
    ['A town\'s population is modelled by $P = 5200 + 90t$, where $t$ is in years.', 'Growth can change over many years, so far predictions are unreliable', ['The town starts with no people', 'The population falls by $90$ a year', 'Population cannot be graphed']],
];
const MODELS = {
    Easy: [
        function useModel(rng) {
            const s = costly(rng, 'use model'), x = ri(rng, 2, 9), v = cents(s.c + s.m * x);
            return { clue: `${s.who} charges $${cost(s)}$ dollars for ${s.job} of $${s.v}$ ${s.x}. Find the cost for ${n(x)} ${s.x}.`, ...cashAnswer(v), worked: `$C = ${s.c} + ${s.m} \\times ${x} = ${v}$` };
        },
        function fixedPart(rng) {
            const s = costly(rng, 'fixed part'), ask = rng() < 0.5;
            return { clue: `${s.who} charges $${cost(s)}$ dollars for ${s.job} of $${s.v}$ ${s.x}. ${ask ? `What is the fixed cost, before any ${s.x} are counted?` : `How much does each ${s.one} add?`}`, ...cashAnswer(ask ? s.c : s.m), worked: ask ? `When $${s.v} = 0$, $C = ${s.c}$` : `The gradient, $${s.m}$, is the cost of each ${s.one}` };
        },
        function interceptMeaning(rng) {
            const s = readable(rng, 'read start');
            return { clue: `The graph shows what ${s.who.replace(/^A/, 'a')} charges for ${s.job}. What is the fixed cost?`, ...cashAnswer(s.c), worked: `The graph starts at ${cash(s.c)} on the vertical axis, where there are ${n(0)} ${s.x}`, diagram: s.graph() };
        },
        function readValue(rng) {
            const s = readable(rng, 'read value'), x = rc(rng, [2, 4, 6]);
            return { clue: `The graph shows what ${s.who.replace(/^A/, 'a')} charges for ${s.job}. Find the cost for ${n(x)} ${s.x}.`, ...cashAnswer(s.c + s.m * x), worked: `Go up from ${n(x)} to the line, then across: ${cash(s.c + s.m * x)}`, diagram: s.graph() };
        },
        function writeModel(rng) {
            const s = costly(rng, 'write model');
            return { clue: `${s.who} charges ${cash(s.c)} plus ${cash(s.m)} for each ${s.one}. Write a formula for the cost, $C$ dollars, of $${s.v}$ ${s.x}.`, ...formula(cost(s)), worked: `The fixed cost is $${s.c}$ and each ${s.one} adds $${s.m}$: $${cost(s)}$` };
        },
        function startAndRate(rng) {
            const s = falling(rng, 'start'), ask = rng() < 0.5;
            return s && { clue: `The formula $${drop(s)}$ gives ${s.thing}, after $t$ ${s.x}. ${ask ? 'What is the starting value?' : `By how much does it fall each ${s.one}?`}`, ...(s.unit ? amount(ask ? s.c : s.m, s.unit) : cashAnswer(ask ? s.c : s.m)), worked: ask ? `When $t = 0$, $${s.V} = ${s.c}$` : `The gradient is $-${s.m}$, so it falls by $${s.m}$ each ${s.one}` };
        },
    ],
    Medium: [
        function modelFromGraph(rng) {
            const s = readable(rng, 'model from graph');
            return { clue: `The graph shows the cost, $C$ dollars, of $${s.v}$ ${s.x} from ${s.who.replace(/^A/, 'a')}. Find the formula for $C$.`, ...formula(cost(s)), worked: `The vertical intercept is $${s.c}$. Over ${n(2)} ${s.x} the cost rises by $${s.c + 2 * s.m} - ${s.c} = ${2 * s.m}$, so the gradient is $${2 * s.m} \\div 2 = ${s.m}$`, diagram: s.graph([{ on: 0, x: 0 }, { on: 0, x: 2 }]) };
        },
        function gradientMeans(rng) {
            const s = costly(rng, 'gradient means');
            return s.c === s.m ? null : { ...mcq(rng, `${s.who} charges $${cost(s)}$ dollars for $${s.v}$ ${s.x}. What does the gradient tell you?`, [`Each extra ${s.one} costs ${cash(s.m)}`, `The fixed cost is ${cash(s.m)}`, `${n(s.m)} ${s.x} cost ${cash(s.c)}`, `Each extra ${s.one} costs ${cash(s.c)}`]), worked: `The gradient is $${s.m}$: the change in cost for each extra ${s.one}` };
        },
        function howMany(rng) {
            const s = costly(rng, 'how many'), x = ri(rng, 3, 14), v = cents(s.c + s.m * x);
            return { clue: `A bill from ${s.who.replace(/^A/, 'a')} is ${cash(v)}. The charge is $${cost(s)}$ dollars for $${s.v}$ ${s.x}. How many ${s.x} were charged?`, ...amount(x, ` ${s.x}`), worked: `$${s.m}${s.v} = ${v} - ${s.c} = ${cents(v - s.c)}$, so $${s.v} = ${cents(v - s.c)} \\div ${s.m} = ${x}$` };
        },
        function modelFromTable(rng) {
            const s = costly(rng, 'model table');
            return { clue: `The table shows what ${s.who.replace(/^A/, 'a')} charges. Write a formula for the cost, $C$ dollars, of $${s.v}$ ${s.x}.`, ...formula(cost(s)), worked: `The cost at ${n(0)} ${s.x} is $${s.c}$. It rises by $${cents(s.c + s.m)} - ${s.c} = ${s.m}$ each time, so $${cost(s)}$`, diagram: table([capital(s.x), 0, 1, 2, 3], [['Cost ($)', ...times(4, i => cents(s.c + s.m * i))]]) };
        },
        function whenGone(rng) {
            const s = falling(rng, 'when gone');
            return s && { clue: `The formula $${drop(s)}$ gives ${s.thing}, after $t$ ${s.x}. After how many ${s.x} is it ${s.end}?`, ...amount(s.last, ` ${s.x}`), worked: `$${s.c} - ${s.m === 1 ? '' : s.m}t = 0$, so $t = ${s.c} \\div ${s.m} = ${s.last}$` };
        },
        function sheetModel(rng) {
            const s = costly(rng, 'sheet model'), x = ri(rng, 3, 12), v = cents(s.c + s.m * x);
            return { clue: `${s.who} uses this spreadsheet. Cell B4 holds the formula =B1+B2*B3. What value does B4 show?`, ...amount(v), worked: `$${s.c} + ${s.m} \\times ${x} = ${v}$`, diagram: sheet(null, [['Fixed cost ($)', s.c], [`Cost for each ${s.one} ($)`, s.m], [capital(s.x), x], ['Total ($)', '?']]) };
        },
        function rateBetween(rng) {
            const s = falling(rng, 'rate between');
            if (!s) return null;
            const a = ri(rng, 1, 2), b = a + ri(rng, 2, s.last - 2), va = cents(s.c - s.m * a), vb = cents(s.c - s.m * b);
            return { clue: `A graph of ${s.thing}, is a straight line. It shows $${va}$ after ${n(a)} ${a === 1 ? s.one : s.x} and $${vb}$ after ${n(b)} ${s.x}. How much is lost each ${s.one}?`, ...(s.unit ? amount(s.m, s.unit) : cashAnswer(s.m)), worked: `It falls by $${va} - ${vb} = ${cents(va - vb)}$ in $${b} - ${a} = ${b - a}$ ${s.x}. $${cents(va - vb)} \\div ${b - a} = ${s.m}$` };
        },
    ],
    Hard: [
        function limits(rng) {
            const [text, right, wrong] = rcFresh(rng, LIMITS, 's6 limits');
            return { ...mcq(rng, `${text} What is a limitation of this model?`, [right, ...wrong]), worked: `${right}. A model is only useful for the values where the situation really is a straight line` };
        },
        function fixedFromTwo(rng) {
            const s = costly(rng, 'fixed from two'), a = ri(rng, 2, 4), b = a + ri(rng, 2, 5), va = cents(s.c + s.m * a), vb = cents(s.c + s.m * b);
            return { clue: `${s.who} charges a fixed fee plus a rate for each ${s.one}. ${capital(s.job)} of ${n(a)} ${s.x} costs ${cash(va)} and one of ${n(b)} ${s.x} costs ${cash(vb)}. Find the fixed fee.`, ...cashAnswer(s.c), worked: `Each ${s.one} costs $(${vb} - ${va}) \\div (${b} - ${a}) = ${s.m}$\n$${a} \\times ${s.m} = ${cents(a * s.m)}$\n$${va} - ${cents(a * s.m)} = ${s.c}$` };
        },
        function plans(rng) {
            const s = costly(rng, 'plans'), c2 = s.c + ri(rng, 2, 6) * (s.c > 20 ? 10 : 2), m2 = cents(s.m - rc(rng, [0.5, 1])), x = ri(rng, 6, 40), a = cents(s.c + s.m * x), b = cents(c2 + m2 * x);
            if (a === b || m2 <= 0) return null;
            return { clue: `Company A charges $C = ${s.c} + ${s.m}${s.v}$ dollars for $${s.v}$ ${s.x}. Company B charges $C = ${c2} + ${m2 === 1 ? '' : m2}${s.v}$. Which is cheaper for ${n(x)} ${s.x}, and by how much?`, ...say(`Company ${a < b ? 'A' : 'B'}, by ${cash(cents(Math.abs(a - b)))}`), worked: `Company A charges $${s.c} + ${s.m} \\times ${x} = ${a}$\nCompany B charges $${c2} + ${m2} \\times ${x} = ${b}$\n$${Math.max(a, b)} - ${Math.min(a, b)} = ${cents(Math.abs(a - b))}$` };
        },
        function lastUseful(rng) {
            const s = falling(rng, 'last useful');
            if (!s) return null;
            const low = s.m * ri(rng, 1, Math.min(3, s.last - 2)), t = (s.c - low) / s.m;
            return { clue: `The formula $${drop(s)}$ gives ${s.thing}, after $t$ ${s.x}. A warning is given when $${s.V}$ falls to $${low}$. How many ${s.x} after the warning is it ${s.end}?`, ...amount(s.last - t, ` ${s.last - t === 1 ? s.one : s.x}`), worked: `The warning is at $t = (${s.c} - ${low}) \\div ${s.m} = ${t}$\nIt is ${s.end} at $t = ${s.c} \\div ${s.m} = ${s.last}$\n$${s.last} - ${t} = ${s.last - t}$` };
        },
        function budget(rng) {
            const s = costly(rng, 'budget'), x = ri(rng, 4, 20), left = round(s.m * rc(rng, [0.2, 0.4, 0.6]), 2), B = Math.ceil(s.c + s.m * x + left), k = Math.floor((B - s.c) / s.m + 1e-9), q = (B - s.c) / s.m;
            if (Number.isInteger(q)) return null;
            return { clue: `${s.who} charges ${cash(s.c)} plus ${cash(s.m)} for each ${s.one}, counted in whole ${s.x}. What is the most that ${cash(B)} can buy?`, ...amount(k, ` ${s.x}`), worked: `$${B} - ${s.c} = ${cents(B - s.c)}$ is left after the fixed cost\n$${cents(B - s.c)} \\div ${s.m} ${eq(q, round(q, 2))} ${round(q, 2)}$\nRound down to ${n(k)}` };
        },
        function newModel(rng) {
            const s = costly(rng, 'new model'), dc = s.c > 20 ? 10 : 1, dm = s.m >= 10 ? ri(rng, 1, 4) : 0.5, x = ri(rng, 3, 12), v = cents(s.c + dc + (s.m - dm) * x);
            return { clue: `${s.who} charges $${cost(s)}$ dollars for $${s.v}$ ${s.x}. The fixed cost goes up by ${cash(dc)} and the rate goes down by ${cash(dm)}. Find the new cost for ${n(x)} ${s.x}.`, ...cashAnswer(v), worked: `The fixed cost is $${s.c} + ${dc} = ${s.c + dc}$, and the rate is $${s.m} - ${dm} = ${cents(s.m - dm)}$\n$${s.c + dc} + ${cents(s.m - dm)} \\times ${x} = ${v}$` };
        },
        function graphBeyond(rng) {
            const s = readable(rng, 'graph beyond'), x = ri(rng, 9, 20);
            return { clue: `The graph shows what ${s.who.replace(/^A/, 'a')} charges. If the pattern continues, find the cost for ${n(x)} ${s.x}.`, ...cashAnswer(s.c + s.m * x), worked: `The fixed cost is $${s.c}$, and each ${s.one} adds $${s.m}$\n$C = ${s.c} + ${s.m} \\times ${x} = ${s.c + s.m * x}$`, diagram: s.graph() };
        },
    ],
};

// ── Direct variation ────────────────────────────────────────────────────────────
// `y` varies directly with `x`; k is the amount of y for each x.
const PAIRED = [
    { y: 'the cost of petrol, $C$ dollars', Y: 'C', x: 'the number of litres, $L$', X: 'L', ys: '', money: true, xs: ' L', k: [1.7, 2.3, 0.05], v: [20, 60, 5] },
    { y: 'the distance a car travels, $d$ km', Y: 'd', x: 'the time, $t$ hours', X: 't', ys: ' km', xs: ' hours', k: [60, 110, 5], v: [2, 8, 1] },
    { y: 'the pay, $P$ dollars', Y: 'P', x: 'the hours worked, $h$', X: 'h', ys: '', money: true, xs: ' hours', k: [24, 48, 1], v: [6, 38, 2] },
    { y: 'the mass of a cable, $m$ kg', Y: 'm', x: 'its length, $L$ metres', X: 'L', ys: ' kg', xs: ' m', k: [0.4, 1.8, 0.2], v: [10, 50, 5] },
    { y: 'the water used by a hose, $V$ litres', Y: 'V', x: 'the time, $t$ minutes', X: 't', ys: ' L', xs: ' minutes', k: [12, 24, 1], v: [5, 30, 5] },
    { y: 'the paint needed, $P$ litres', Y: 'P', x: 'the area, $A$ m²', X: 'A', ys: ' L', xs: ' m²', k: [0.1, 0.3, 0.05], v: [40, 120, 20] },
];
const paired = (rng, key) => { const s = rcFresh(rng, PAIRED, `s6 ${key}`), k = step(rng, ...s.k), x = step(rng, ...s.v); return { ...s, k, x1: x, y1: round(k * x, 3) }; };
const answerOf = (s, v) => (s.money ? cashAnswer(cents(v)) : amount(round(v, 3), s.ys));
const VARIATION = {
    Easy: [
        function findK(rng) {
            const k = ri(rng, 2, 12), x = ri(rng, 3, 12), half = rng() < 0.4 ? 0.5 : 0;
            return { clue: `$y$ varies directly with $x$, so $y = kx$. When $x = ${x}$, $y = ${round((k + half) * x, 1)}$. Find $k$.`, ...amount(k + half), worked: `$k = ${round((k + half) * x, 1)} \\div ${x} = ${k + half}$` };
        },
        function useK(rng) {
            const s = paired(rng, 'use k');
            return { clue: `${capital(s.y)}, varies directly with ${s.x}. The formula is $${s.Y} = ${s.k}${s.X}$. Find $${s.Y}$ when $${s.X} = ${s.x1}$.`, ...answerOf(s, s.y1), worked: `$${s.Y} = ${s.k} \\times ${s.x1} = ${s.y1}$` };
        },
        function whichIsDirect(rng) {
            const [a, b, c, d] = times(4, () => ri(rng, 2, 9));
            return { ...mcq(rng, 'Which equation shows direct variation?', [`$y = ${a}x$`, `$y = ${b}x + ${c}$`, `$y = ${d}$`, `$y = x - ${c}$`]), worked: 'Direct variation has the form $y = kx$, with nothing added or subtracted' };
        },
        function throughOrigin(rng) {
            const yes = rng() < 0.5, m = ri(rng, 1, 3), c = yes ? 0 : nonZero(rng, -3, 3);
            return { clue: 'Does this graph show direct variation?', ...say(yes ? 'Yes' : 'No'), worked: yes ? 'It is a straight line through the origin' : `It is a straight line, but it crosses the y-axis at $${c}$, not at the origin`, diagram: plane([[m, c]]) };
        },
        function formulaFrom(rng) {
            const s = rcFresh(rng, [['Apples cost', 'dollars for each kilogram', 'C', 'm', 3, 7, 'cost, $C$ dollars, of $m$ kilograms'], ['A printer makes', 'pages every minute', 'P', 't', 15, 40, 'number of pages, $P$, made in $t$ minutes'], ['A tap fills', 'litres every minute', 'V', 't', 8, 20, 'volume, $V$ litres, after $t$ minutes'], ['A cyclist rides', 'kilometres every hour', 'd', 't', 18, 32, 'distance, $d$ km, after $t$ hours'], ['A worker packs', 'boxes every hour', 'B', 'h', 12, 40, 'number of boxes, $B$, packed in $h$ hours']], 's6 formula from'), k = ri(rng, s[4], s[5]);
            return { clue: `${s[0]} ${n(k)} ${s[1]}. Write a formula for the ${s[6]}.`, ...formula(`${s[2]} = ${k}${s[3]}`), worked: `The constant of variation is $${k}$: $${s[2]} = ${k}${s[3]}$` };
        },
        function kFromGraph(rng) {
            const k = rc(rng, [-3, -2, -1, 1, 2, 3]), x = rc(rng, Math.abs(k) === 3 ? [1, 2] : [2, 3]), y = k * x;
            if (!inside(x, y)) return null;
            return { clue: 'The graph shows $y = kx$. Use the marked point to find $k$.', ...amount(k), worked: `At ${pt(x, y)}, $k = ${y} \\div ${x} = ${k}$`, diagram: plane([[k, 0]], [[x, y, 'coords']]) };
        },
    ],
    Medium: [
        function predict(rng) {
            const s = paired(rng, 'predict'), x2 = step(rng, ...s.v), y2 = round(s.k * x2, 3);
            if (x2 === s.x1) return null;
            return { clue: `${capital(s.y)}, varies directly with ${s.x}. When $${s.X} = ${s.x1}$, $${s.Y} = ${s.y1}$. Find $${s.Y}$ when $${s.X} = ${x2}$.`, ...answerOf(s, y2), worked: `$k = ${s.y1} \\div ${s.x1} = ${s.k}$. $${s.Y} = ${s.k} \\times ${x2} = ${y2}$` };
        },
        function backwards(rng) {
            const s = paired(rng, 'backwards'), x2 = step(rng, ...s.v), y2 = round(s.k * x2, 3);
            if (x2 === s.x1) return null;
            return { clue: `${capital(s.y)}, varies directly with ${s.x}. When $${s.X} = ${s.x1}$, $${s.Y} = ${s.y1}$. Find $${s.X}$ when $${s.Y} = ${y2}$.`, ...amount(x2, s.xs), worked: `$k = ${s.y1} \\div ${s.x1} = ${s.k}$. $${s.X} = ${y2} \\div ${s.k} = ${x2}$` };
        },
        function tableGap(rng) {
            const k = ri(rng, 3, 15) / 2, xs = [2, 4, 6, 10], i = ri(rng, 1, 3);
            return { clue: '$y$ varies directly with $x$. Find the missing value in the table.', ...amount(k * xs[i]), worked: `$k = ${k * 2} \\div 2 = ${k}$. $${k} \\times ${xs[i]} = ${k * xs[i]}$`, diagram: table(['x', ...xs], [['y', ...xs.map((x, j) => (j === i ? '?' : k * x))]]) };
        },
        function contextK(rng) {
            const s = rcFresh(rng, PAIRED.filter(p => ['d', 'V', 'P'].includes(p.Y) && !p.money && p.X === 't'), 's6 context k'), k = 10 * ri(rng, 1, 10), at = ri(rng, 2, 5), x2 = ri(rng, 7, 12);
            return { clue: `The graph shows ${s.y}, against ${s.x}. Find $${s.Y}$ when $${s.X} = ${x2}$.`, ...amount(k * x2, s.ys), worked: `The line passes through the origin, and at $${s.X} = ${at}$ it is at $${k * at}$. $k = ${k * at} \\div ${at} = ${k}$, and $${k} \\times ${x2} = ${k * x2}$`, diagram: contextGraph(0, k, 6, s.xs.trim() === 'hours' ? 'Time (hours)' : 'Time (minutes)', s.ys.trim() === 'km' ? 'Distance (km)' : 'Volume (L)', k, [{ on: 0, x: at }]) };
        },
        function equationTable(rng) {
            const s = paired(rng, 'equation table'), xs = [1, 2, 3].map(i => i * (s.v[0] >= 10 ? 10 : 2));
            return { clue: `The table shows that $${s.Y}$ varies directly with $${s.X}$. Write the formula.`, ...formula(`${s.Y} = ${s.k}${s.X}`), worked: `$k = ${round(s.k * xs[0], 3)} \\div ${xs[0]} = ${s.k}$, so $${s.Y} = ${s.k}${s.X}$`, diagram: table([`${s.X}`, ...xs], [[`${s.Y}`, ...xs.map(x => round(s.k * x, 3))]]) };
        },
        function currency(rng) {
            const c = rcFresh(rng, [['euros', 0.5, 0.65], ['US dollars', 0.6, 0.72], ['New Zealand dollars', 1.05, 1.2], ['Singapore dollars', 0.8, 0.95], ['Fijian dollars', 1.4, 1.55]], 's6 currency'), k = step(rng, c[1], c[2], 0.01), a = step(rng, 100, 900, 50), b = step(rng, 100, 900, 50), va = cents(k * a), vb = cents(k * b);
            if (a === b) return null;
            return { clue: `One day, ${cash(a)} in Australian money buys ${n(va)} ${c[0]}. How many ${c[0]} does ${cash(b)} buy at the same rate?`, ...amount(vb), worked: `Each dollar buys $${va} \\div ${a} = ${k}$. $${k} \\times ${b} = ${vb}$` };
        },
        function rises(rng) {
            const k = ri(rng, 3, 15) / 2, d = 2 * ri(rng, 1, 5), x = 2 * ri(rng, 4, 15);
            return { clue: `$y$ is directly proportional to $x$. When $x$ goes up by ${n(d)}, $y$ goes up by ${n(k * d)}. Find $y$ when $x = ${x}$.`, ...amount(k * x), worked: `$k = ${k * d} \\div ${d} = ${k}$. $y = ${k} \\times ${x} = ${k * x}$` };
        },
    ],
    Hard: [
        function breaksIt(rng) {
            const k = ri(rng, 3, 12) / 2, xs = [2, 4, 6, 8], i = ri(rng, 1, 3), off = rc(rng, [-1, 1, 2]), v = xs.map((x, j) => k * x + (j === i ? off : 0));
            return { clue: 'The table should show direct variation, but one y-value is wrong. Which x-value has the wrong y, and what should it be?', answer: `x=${xs[i]}, y=${k * xs[i]}`, answerDisplay: `$x = ${xs[i]}$, $y = ${k * xs[i]}$`, worked: `For the others, $y \\div x = ${k}$\nAt $x = ${xs[i]}$, $${v[i]} \\div ${xs[i]} ${Math.abs(round(v[i] / xs[i], 2) - v[i] / xs[i]) < 1e-9 ? '=' : '\\approx'} ${round(v[i] / xs[i], 2)}$\nIt should be $${k} \\times ${xs[i]} = ${k * xs[i]}$`, diagram: table(['x', ...xs], [['y', ...v]]) };
        },
        function chain(rng) {
            const per = rc(rng, [6, 7, 8, 9, 10]), a = 100 * ri(rng, 2, 4), p = step(rng, 1.7, 2.3, 0.05), d = 50 * ri(rng, 9, 18), L = round(per * d / 100, 2), v = cents(L * p);
            if (Math.abs(L * p - v) > 1e-9 || a === d) return null;
            return { clue: `The fuel a car uses varies directly with the distance. It uses ${n(per * a / 100)} L for ${n(a)} km. Fuel costs ${cash(p)} a litre. Find the cost of fuel for ${n(d)} km.`, ...cashAnswer(v), worked: `Each kilometre uses $${per * a / 100} \\div ${a} = ${per / 100}$ L\nThe trip uses $${per / 100} \\times ${d} = ${L}$ L\n$${L} \\times ${p} = ${v}$` };
        },
        function compareRates(rng) {
            const s = rcFresh(rng, [['Pump A', 'Pump B', 'litres', 'minutes'], ['Printer A', 'Printer B', 'pages', 'minutes'], ['Machine A', 'Machine B', 'bottles', 'minutes'], ['Worker A', 'Worker B', 'boxes', 'hours']], 's6 compare rates'), a = ri(rng, 12, 30), b = ri(rng, 12, 30), t = ri(rng, 4, 8), T = ri(rng, 10, 30);
            if (a === b) return null;
            return { clue: `${s[0]} makes or moves $y = ${a}x$ ${s[2]} in $x$ ${s[3]}. ${s[1]} takes ${n(t)} ${s[3]} for ${n(b * t)} ${s[2]}, at a steady rate. Which is faster, and by how many ${s[2]} in ${n(T)} ${s[3]}?`.replace('makes or moves', s[2] === 'litres' ? 'moves' : 'finishes'), ...say(`${a > b ? s[0] : s[1]}, by $${Math.abs(a - b) * T}$`), worked: `For ${s[1]}, $k = ${b * t} \\div ${t} = ${b}$\nThe difference is $${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(a - b)}$ each ${s[3].slice(0, -1)}\n$${Math.abs(a - b)} \\times ${T} = ${Math.abs(a - b) * T}$` };
        },
        function notDirect(rng) {
            const c = step(rng, 4, 9, 1), m = step(rng, 2, 4, 0.5), a = ri(rng, 4, 9), v = cents(c + m * a);
            return { clue: `A taxi costs ${cash(c)} plus ${cash(m)} a kilometre. ${pickName(rng)} says that a trip twice as long as ${n(a)} km costs twice as much. By how much is this estimate too high?`, ...cashAnswer(c), worked: `Twice the cost of ${n(a)} km is $2 \\times ${v} = ${cents(2 * v)}$\nThe real cost of ${n(2 * a)} km is $${c} + ${m} \\times ${2 * a} = ${cents(c + 2 * m * a)}$\n$${cents(2 * v)} - ${cents(c + 2 * m * a)} = ${c}$` };
        },
        function percentChange(rng) {
            const s = paired(rng, 'percent change'), p = rc(rng, [10, 20, 25, 50]), up = rng() < 0.6, y2 = round(s.y1 * (1 + (up ? p : -p) / 100), 4);
            if (Math.abs(y2 - round(y2, 2)) > 1e-9) return null;
            return { clue: `${capital(s.y)}, varies directly with ${s.x}. Now $${s.Y} = ${s.y1}$. If $${s.X}$ ${up ? 'rises' : 'falls'} by ${n(p)}%, find the new value of $${s.Y}$.`, ...answerOf(s, y2), worked: `$${s.Y}$ changes by the same percentage as $${s.X}$\n$${s.y1} \\times ${1 + (up ? p : -p) / 100} = ${y2}$` };
        },
        function shadow(rng) {
            const k = rc(rng, [0.4, 0.5, 0.6, 0.8, 1.2, 1.5]), a = step(rng, 1.5, 2.5, 0.5), sh = round(k * a, 2), H = ri(rng, 8, 30), S = round(k * H, 2);
            const c = rcFresh(rng, ['tree', 'flagpole', 'building', 'light pole'], 's6 shadow');
            return { clue: `At noon, the length of a shadow varies directly with height. A stick ${n(a)} m tall has a shadow of ${n(sh)} m. A ${c} has a shadow of ${n(S)} m. How tall is the ${c}?`, ...amount(H, ' m'), worked: `Let $s = kh$, so $k = ${sh} \\div ${a} = ${k}$\n$${S} = ${k}h$\n$h = ${S} \\div ${k} = ${H}$` };
        },
        function decide(rng) {
            const m = ri(rng, 2, 7), c = ri(rng, 1, 6), a = ri(rng, 2, 4), b = 2 * a, who = pickName(rng);
            return { ...mcq(rng, `${who} finds that $y = ${m * a + c}$ when $x = ${a}$, and $y = ${m * b + c}$ when $x = ${b}$. Which statement is correct?`, ['It is not direct variation: $y \\div x$ is not constant', 'It is direct variation, as both values rise', `It is direct variation with $k = ${m}$`, 'It is not direct variation, as $y$ should fall']), worked: `$${m * a + c} \\div ${a} ${(m * a + c) % a ? (Number.isInteger((m * a + c) / a * 100) ? '=' : '\\approx') : '='} ${round((m * a + c) / a, 2)}$\n$${m * b + c} \\div ${b} ${Math.abs((m * b + c) / b - round((m * b + c) / b, 2)) < 1e-9 ? '=' : '\\approx'} ${round((m * b + c) / b, 2)}$\nThese are different, so $y$ is not $kx$` };
        },
    ],
};

export const LINEAR_KINDS = { gradient: GRADIENT, graphing: GRAPHING, models: MODELS, variation: VARIATION };
