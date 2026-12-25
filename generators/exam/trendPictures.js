// generators/exam/trendPictures.js — scatter plots and lines of best fit to read from (Statistics, Stage 5,
// MA5-DAT-C-02). Every line crosses corners of the grid, so its values can be read exactly. Extra variants of two skills:
//   bivariate        — read points and predictions off the graph, percentages above the line, residuals
//   line-of-best-fit — the gradient, the intercept and the equation of the line, then predictions beyond the graph
// What x and y stand for comes from generators/shared/trends.js.

import { rc, ri } from '../genUtils.js';
import { number, percent, word } from '../shared/answers.js';
import { firstOf } from '../shared/retry.js';
import { rangeOf } from '../shared/summary.js';
import { equation, gridTrend, plus, said, the, trend, where, wholeModel, yValue } from '../shared/trends.js';

const attempt = firstOf(400);
const LINE = '{{concept:line of best fit}}';
const intro = (rng, G) => rc(rng, [`The scatter plot shows some ${G.T.who} and a line of best fit.`, `Each point on the scatter plot is one ${G.T.thing}.`]);
const xValue = (T, x) => number(x, T.xUnit);
/** Two corners of the grid that the line passes through, at least `gap` apart. */
function corners(rng, G, gap = 2) {
    const a = rc(rng, G.corners), b = rc(rng, G.corners);
    return b - a >= gap ? [a, b] : null;
}
const gradientWork = (G, a, b) => `The line passes through $(${a}, ${G.on(a)})$ and $(${b}, ${G.on(b)})$, so $m = \\frac{${G.on(b)} - ${G.on(a)}}{${b} - ${a}} = ${G.m}$`;

const bivariate = {
    Easy: [
        function readPoint(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const [x, y] = rc(rng, G.pts.filter(p => p[1] % G.row === 0).concat([[0, 0]]));
            return x > 0 && {
                clue: `Each point on the scatter plot is one ${G.T.thing}. What is the ${G.T.y} of ${the(G.T.at(x))}?`,
                ...yValue(G.T, y), worked: `Go up from $${x}$ on the horizontal axis to the point, then across to the vertical axis: $${y}$.`, diagram: G.plot(false),
            };
        },
        function countPoints(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const v = G.row * ri(rng, 2, G.top / G.row - 2), more = rng() < 0.5, k = G.pts.filter(p => (more ? p[1] > v : p[1] < v)).length;
            if (k < 2 || k > G.n - 2 || G.pts.some(p => Math.abs(p[1] - v) < G.row * 0.25)) return null;
            return {
                clue: `Each point on the scatter plot is one ${G.T.thing}. How many ${G.T.who} have a ${G.T.y} of ${more ? 'more' : 'less'} than ${said(G.T, v)}?`,
                ...number(k), worked: `Count the points ${more ? 'above' : 'below'} the gridline at $${v}$: $${k}$.`, diagram: G.plot(false),
            };
        },
        function readLine(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const x = rc(rng, G.corners.filter(v => v > 0));
            return {
                clue: rc(rng, [`${intro(rng, G)} Use the line of best fit to predict the ${G.T.y} of ${G.T.at(x)}.`, `Use the ${LINE} on the graph to predict the ${G.T.y} of ${G.T.at(x)}.`]),
                ...yValue(G.T, G.on(x)), worked: `Go up from $${x}$ to the line, then across: $${G.on(x)}$.`, diagram: G.plot(),
            };
        },
    ],
    Medium: [
        function readBack(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const x = rc(rng, G.corners.filter(v => v > 0));
            return {
                clue: `Use the ${LINE} on the graph. ${G.T.find} a predicted ${G.T.y} of ${said(G.T, G.on(x))}?`,
                ...xValue(G.T, x), worked: `Go across from $${G.on(x)}$ on the vertical axis to the line, then down: $${x}$.`, diagram: G.plot(),
            };
        },
        function percentAbove(rng) {
            const G = gridTrend(rng, { n: rc(rng, [8, 10]) });
            if (!G) return null;
            const up = rng() < 0.5, k = up ? G.above : G.n - G.above, p = 100 * k / G.n;
            return Number.isInteger(p) && {
                clue: rc(rng, [`${intro(rng, G)} What percentage of the points are ${up ? 'above' : 'below'} the line of best fit?`, `What percentage of the ${G.T.who} on this scatter plot are ${up ? 'above' : 'below'} the ${LINE}?`]),
                ...percent(p), worked: `$${k}$ of the $${G.n}$ points are ${up ? 'above' : 'below'} the line: $\\frac{${k}}{${G.n}} \\times 100\\% = ${p}\\%$`, diagram: G.plot(),
            };
        },
        function rangeOfY(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const y = G.pts.map(p => p[1]), hi = Math.max(...y), lo = Math.min(...y);
            return hi % G.row === 0 && lo % G.row === 0 && {
                clue: `Each point on the scatter plot is one ${G.T.thing}. Find the {{concept:data range}} of the ${G.T.y}s.`,
                ...yValue(G.T, rangeOf(y)), worked: `The highest point is at $${hi}$ and the lowest is at $${lo}$: range $= ${hi} - ${lo} = ${hi - lo}$`, diagram: G.plot(false),
            };
        },
        function howMuchMore(rng) {
            const G = gridTrend(rng), C = G && corners(rng, G);
            if (!C) return null;
            const [a, b] = C, d = Math.abs(G.on(b) - G.on(a)), [hi, lo] = G.m > 0 ? [b, a] : [a, b];
            return {
                clue: `Use the ${LINE} on the graph. How much greater is the predicted ${G.T.y} of ${hi ? G.T.at(hi) : G.T.none ?? G.T.at(0)} than that of ${lo ? G.T.at(lo) : G.T.none ?? G.T.at(0)}?`,
                ...yValue(G.T, d), worked: `Read both from the line: $${G.on(hi)} - ${G.on(lo)} = ${d}$`, diagram: G.plot(),
            };
        },
    ],
    Hard: [
        function residualOnPlot(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const at = G.pts.filter(([x, y]) => y % G.row === 0 && G.corners.includes(x));
            if (!at.length) return null;
            const [x, y] = rc(rng, at), p = G.on(x), r = y - p;
            return {
                clue: `Use the graph to find the {{concept:residual}} (actual minus predicted ${G.T.y}) for ${the(G.T.at(x))}.`,
                ...number(r), worked: `The point is at $${y}$ and the line is at $${p}$ when $x = ${x}$: residual $= ${y} - ${p} = ${r}$`, diagram: G.plot(),
            };
        },
        // a table of data and the equation: the value the model predicts worst
        function worstPrediction(rng) {
            const M = wholeModel(rng), xs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(() => rng() < 0.6), r = xs.map(() => ri(rng, 1, 3) * rc(rng, [-1, 1]));
            if (xs.length < 5 || xs.length > 6) return null;
            const i = ri(rng, 0, xs.length - 1);
            r[i] = Math.sign(r[i]) * ri(rng, 5, 9);
            const y = xs.map((x, k) => M.m * x + M.c + r[k]);
            if (Math.min(...y) < 1) return null;
            return {
                clue: `The line of best fit for this table is $${equation(M.m, M.c)}$, ${where(M.T)}. For which $x$ is the actual $y$ furthest from the prediction, and how far is it?`,
                answer: `${xs[i]}, ${Math.abs(r[i])}`, answerDisplay: `$x = ${xs[i]}$, $${Math.abs(r[i])}$ ${r[i] > 0 ? 'above' : 'below'}`,
                worked: `The predictions are $${xs.map(x => M.m * x + M.c).join(', ')}$. At $x = ${xs[i]}$ the actual value is $${y[i]}$, which is $${Math.abs(r[i])}$ ${r[i] > 0 ? 'above' : 'below'} $${y[i] - r[i]}$, and the others are at most $3$ away.`,
                diagram: { type: 'table', essential: true, rows: [['x', ...xs], ['y', ...y]] },
            };
        },
        function percentError(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const x = rc(rng, G.corners.filter(v => v > 0)), p = G.on(x), pc = rc(rng, [5, 10, 20, 25, 30, 40]) * rc(rng, [-1, 1]), y = p * (1 + pc / 100);
            if (!Number.isInteger(Math.round(y * 1e6) / 1e6) || (/mark/.test(G.T.y) && y > 100)) return null;
            return {
                clue: `Another ${G.T.at(x).slice(2)} has an actual ${G.T.y} of ${said(G.T, Math.round(y))}. By what percentage is this ${pc > 0 ? 'above' : 'below'} the value predicted by the ${LINE}?`,
                ...percent(Math.abs(pc)), worked: `The line predicts $${p}$ at $x = ${x}$. The difference is $${Math.abs(Math.round(y) - p)}$: $\\frac{${Math.abs(Math.round(y) - p)}}{${p}} \\times 100\\% = ${Math.abs(pc)}\\%$`, diagram: G.plot(),
            };
        },
    ],
};

const lineOfBestFit = {
    Easy: [
        function direction(rng) {
            const G = gridTrend(rng);
            return G && {
                clue: `The scatter plot shows some ${G.T.who}. Does the ${G.T.y} tend to increase or decrease as the ${G.T.grows} increases?`,
                ...word(G.m > 0 ? 'increase' : 'decrease'), worked: `The points ${G.m > 0 ? 'rise' : 'fall'} from left to right, so the ${G.T.y} tends to ${G.m > 0 ? 'increase' : 'decrease'}.`, diagram: G.plot(rng() < 0.5),
            };
        },
        function readLine(rng) {
            const G = gridTrend(rng);
            if (!G) return null;
            const x = rc(rng, G.corners.filter(v => v > 0));
            return {
                clue: `Read the ${G.T.y} of ${G.T.at(x)} from the ${LINE}.`,
                ...yValue(G.T, G.on(x)), worked: `Go up from $${x}$ to the line, then across: $${G.on(x)}$.`, diagram: G.plot(),
            };
        },
    ],
    Medium: [
        function gradient(rng) {
            const G = gridTrend(rng), C = G && corners(rng, G, 4);
            if (!C) return null;
            return { clue: rc(rng, [`Find the gradient of the ${LINE} on this graph.`, `${intro(rng, G)} Find the gradient of the line of best fit.`]), ...number(G.m), worked: gradientWork(G, ...C), diagram: G.plot() };
        },
        function perUnit(rng) {
            const G = gridTrend(rng), C = G && corners(rng, G, 4);
            if (!C) return null;
            const [a, b] = C, d = Math.abs(G.on(b) - G.on(a)), k = Math.abs(G.m);
            return {
                clue: `Use the ${LINE} on the graph. By how much does the predicted ${G.T.y} ${G.m > 0 ? 'rise' : 'fall'} for each extra ${G.T.one}?`,
                ...yValue(G.T, k), worked: `From $x = ${a}$ to $x = ${b}$ the line ${G.m > 0 ? 'rises' : 'falls'} by $${d}$, so each unit changes it by $${d} \\div ${b - a} = ${k}$`, diagram: G.plot(),
            };
        },
        function start(rng) {
            const G = gridTrend(rng, { T: trend(rng, (t) => t.none) });
            return G && {
                clue: `Use the ${LINE} to predict the ${G.T.y} of ${G.T.none}.`,
                ...yValue(G.T, G.c), worked: `This is where the line meets the vertical axis, at $x = 0$: $${G.c}$.`, diagram: G.plot(),
            };
        },
        function insideOrOutside(rng) {
            const from = ri(rng, 1, 3), to = ri(rng, 7, 8), inside = rng() < 0.5, G = gridTrend(rng, { n: ri(rng, 4, to - from), from, to });
            if (!G) return null;
            const lo = G.xs[0], hi = G.xs[G.n - 1], free = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => x > lo && !G.xs.includes(x) && x < hi === inside);
            if (!free.length) return null;
            const x = rc(rng, free);
            return {
                clue: `The line of best fit is used to predict the ${G.T.y} of ${G.T.at(x)}. Is this interpolation or extrapolation?`,
                ...word(inside ? 'interpolation' : 'extrapolation'), worked: `The data runs from $x = ${lo}$ to $x = ${hi}$, and $${x}$ is ${inside ? 'inside' : 'outside'} this range, so it is ${inside ? 'interpolation' : 'extrapolation'}.`, diagram: G.plot(),
            };
        },
    ],
    Hard: [
        function theEquation(rng) {
            const G = gridTrend(rng), C = G && corners(rng, G, 4);
            if (!C) return null;
            const e = equation(G.m, G.c);
            return { clue: rc(rng, [`Find the equation of the ${LINE} in the form $y = mx + c$.`, `Write the equation of the ${LINE} on this graph as $y = mx + c$.`]), answer: e, answerDisplay: `$${e}$`, worked: `${gradientWork(G, ...C)}. The line meets the $y$-axis at $${G.c}$, so $${e}$`, diagram: G.plot() };
        },
        function beyond(rng) {
            const G = gridTrend(rng), x = 2 * ri(rng, 6, 8), C = G && corners(rng, G, 4);
            if (!C || G.on(x) < 1 || (/mark/.test(G.T.y) && G.on(x) > 100)) return null;
            const e = equation(G.m, G.c), y = G.on(x);
            return {
                clue: `Find the equation of the ${LINE}. Use it to predict the ${G.T.y} of ${G.T.at(x)}.`,
                answer: `${e}, ${y}`, answerDisplay: `$${e}$, ${yValue(G.T, y).answerDisplay}`, worked: `${gradientWork(G, ...C)}. The line meets the $y$-axis at $${G.c}$: $${e}$. At $x = ${x}$, $y = ${G.m} \\times ${x}${plus(G.c)} = ${y}$`, diagram: G.plot(),
            };
        },
        function solveFor(rng) {
            const G = gridTrend(rng), x = ri(rng, 11, 16), C = G && corners(rng, G, 4);
            if (!C) return null;
            const y = G.on(x), least = G.T.zero ? 0 : 1;
            if (y < least || (/mark/.test(G.T.y) && y > 100) || !Number.isInteger(y)) return null;
            const e = equation(G.m, G.c);
            return {
                clue: `Find the equation of the ${LINE}. ${G.T.find} a predicted ${G.T.y} of ${said(G.T, y)}?`,
                answer: `${e}, ${x}`, answerDisplay: `$${e}$, ${xValue(G.T, x).answerDisplay}`, worked: `${gradientWork(G, ...C)}, and the line meets the $y$-axis at $${G.c}$: $${e}$. Solve $${G.m}x${plus(G.c)} = ${y}$: $x = \\frac{${y} - ${G.c}}{${G.m}} = ${x}$`, diagram: G.plot(),
            };
        },
        function percentChange(rng) {
            const G = gridTrend(rng), C = G && corners(rng, G, 2);
            if (!C) return null;
            const [a, b] = C, p = 100 * Math.abs(G.on(b) - G.on(a)) / G.on(a), at = (v) => (v ? G.T.at(v) : G.T.none);
            if (!Number.isInteger(p) || !at(a) || p > 200) return null;
            return {
                clue: `Use the ${LINE} on the graph. By what percentage is the predicted ${G.T.y} of ${at(b)} ${G.m > 0 ? 'greater' : 'less'} than that of ${at(a)}?`,
                ...percent(p), worked: `The predictions are $${G.on(a)}$ and $${G.on(b)}$, a change of $${Math.abs(G.on(b) - G.on(a))}$: $\\frac{${Math.abs(G.on(b) - G.on(a))}}{${G.on(a)}} \\times 100\\% = ${p}\\%$`, diagram: G.plot(),
            };
        },
    ],
};

// The kind is drawn first and then tried again until it works, so every kind gets its fair share.
const from = (skill) => ({
    exclusive: false,
    fn: (rng, diff) => {
        const kind = rc(rng, skill[diff] ?? skill.Medium), q = attempt(() => kind(rng));
        return q && { ...q, exact: true };
    },
});

export const EXAM_OPS = {
    Statistics: { bivariate: from(bivariate), 'line-of-best-fit': from(lineOfBestFit) },
};
