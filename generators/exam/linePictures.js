// generators/exam/linePictures.js — straight lines read from a graph or a table (Linear Relationships: intercepts and
// linear-models, MA4-LIN-C-01 and MA5-LIN-C-01).
//   Easy   — read one value: an intercept, a cost, a starting amount
//   Medium — one calculation: continue the line past the drawing, write its equation, compare two plans
//   Hard   — two steps or more: areas and lengths between intercepts, budgets, discounts, percentages, profit
// Everyday amounts come from generators/shared/linearModels.js. Every point a question needs is on a gridline.

import { gcd, mcq, rc, ri } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { nonZero } from '../shared/number.js';
import { dollars, fraction, number, percent, word } from '../shared/answers.js';
import { forStage, ruleAnswer, ruleOf } from '../shared/growingPatterns.js';
import { CHANGES, COSTS, amount, equationOf, graphDrawing, graphOf, letters, plural } from '../shared/linearModels.js';

const attempt = firstOf(400);
const inside = (v, top = 6) => Math.abs(v) <= top;
const plane = (lines, points = [], [xMin, xMax, yMin, yMax] = [-6, 6, -6, 6]) => ({ type: 'line-graph', essential: true, xMin, xMax, yMin, yMax, lines, points });
const table = (first, second, xs, ys) => ({ type: 'table', essential: true, head: [first, ...xs.map(neg)], rows: [[second, ...ys.map(v => (v === '?' ? { q: true } : neg(v)))]] });
const neg = (v) => String(v).replace('-', '−');
const lineTex = (m, c) => `y = ${ruleOf(m, c, 'x')}`;
/** A line whose two intercepts are whole numbers on the grid, neither of them 0. */
function crossing(rng, top = 6) {
    const m = rc(rng, [-3, -2, -1, 1, 2, 3]), p = nonZero(rng, -top, top), c = -m * p;
    return inside(c, top) ? { m, p, c } : null;
}
/** The same for a slope that may be a fraction, such as 4 down for 3 across. */
function steep(rng, top = 6) {
    const p = nonZero(rng, -top, top), c = nonZero(rng, -top, top);
    return { p, c, m: -c / p };
}
const both = (p, c) => ({ answer: `(${p},0),(0,${c})`, answerDisplay: `$(${p}, 0)$ and $(0, ${c})$` });
const abs = Math.abs;

const INTERCEPTS = {
    Easy: [
        function readY(rng) {
            const L = steep(rng);
            return { clue: rc(rng, ['What is the {{concept:y-intercept}} of the line on the graph?', 'At what value of $y$ does the line cross the $y$-axis?']), ...number(L.c), worked: `The line crosses the $y$-axis at $(0, ${L.c})$`, diagram: plane([L]) };
        },
        function readX(rng) {
            const L = steep(rng);
            return { clue: rc(rng, ['What is the {{concept:x-intercept}} of the line on the graph?', 'At what value of $x$ does the line cross the $x$-axis?']), answer: String(L.p), answerDisplay: `$x = ${L.p}$`, worked: `The line crosses the $x$-axis at $(${L.p}, 0)$`, diagram: plane([L]) };
        },
        function readBoth(rng) {
            const L = steep(rng);
            return { clue: rc(rng, ['Write the coordinates of the points where the line crosses the two axes.', 'Where does this line meet the $x$-axis and the $y$-axis? Give the coordinates of both points.']), ...both(L.p, L.c), worked: `On the $x$-axis $y = 0$: the point is $(${L.p}, 0)$. On the $y$-axis $x = 0$: the point is $(0, ${L.c})$`, diagram: plane([L]) };
        },
        function whichLine(rng) {
            const A = crossing(rng), B = crossing(rng);
            if (!A || !B || A.c === B.c || A.p === B.p || A.m === B.m) return null;
            const [one, two] = rng() < 0.5 ? [A, B] : [B, A], y = rng() < 0.5, want = y ? one.c : one.p;
            if ([two.c, two.p, y ? one.p : one.c].includes(want)) return null;
            const name = one === A ? 'A' : 'B';
            return { clue: `Which line has {{constraint:${y ? 'a $y$-intercept' : 'an $x$-intercept'}}} of $${want}$, line A or line B?`, ...word(`Line ${name}`), worked: `Line ${name} crosses the $${y ? 'y' : 'x'}$-axis at $${want}$. The other line crosses it at $${y ? two.c : two.p}$`, diagram: plane([{ ...A, label: 'A' }, { ...B, label: 'B', color: 'm' }]) };
        },
        function boxConstant(rng) {
            const L = crossing(rng);
            return L && L.c > 0 ? { clue: rc(rng, [`The line on the graph has the equation $y = ${ruleOf(L.m, 0, 'x')} + \\square$. What number goes in the box?`, `The equation of this line is $y = ${ruleOf(L.m, 0, 'x')} + c$. Read the value of $c$ from the graph.`]), ...number(L.c), worked: `The number added is the $y$-intercept, and the line crosses the $y$-axis at $${L.c}$`, diagram: plane([L]) } : null;
        },
        function fromTable(rng) {
            const m = nonZero(rng, -4, 4), p = ri(rng, -1, 2), c = -m * p, xs = [-2, -1, 0, 1, 2], y = rng() < 0.5;
            return c ? { clue: `The points in the table lie on a straight line. What is the $${y ? 'y' : 'x'}$-intercept of the line?`, ...(y ? number(c) : { answer: String(p), answerDisplay: `$x = ${p}$` }), worked: y ? `The $y$-intercept is the value of $y$ when $x = 0$, which is $${c}$` : `The $x$-intercept is the value of $x$ when $y = 0$, which is $${p}$`, diagram: table('x', 'y', xs, xs.map(x => m * x + c)) } : null;
        },
        function start(rng) {
            const M = graphOf(rng, CHANGES, 'intercept graph');
            return M && { clue: rc(rng, [`The graph shows the ${M.what}. What was it at the start?`, `Read the graph to find the ${M.what} at the start.`]), ...unit(M, M.F), worked: `At the start the time is $0$, where the graph meets the vertical axis: ${amount(M, M.F)}`, diagram: graphDrawing(M) };
        },
    ],
    Medium: [
        function continues(rng) {
            const M = graphOf(rng, CHANGES.filter(c => c.down), 'intercept graph', { long: [3, 5] }), t = M && M.F / M.r;
            return M && Number.isInteger(t) && t > M.xMax ? { clue: `The graph shows the ${M.what}. It keeps changing at the same rate. After how many ${M.unit}s will ${M.it} ${M.done}?`, ...number(t, ` ${M.unit}s`), worked: `The graph goes down by $${M.r}$ each ${M.unit}, starting from $${M.F}$. $${M.F} \\div ${M.r} = ${t}$ ${M.unit}s`, diagram: graphDrawing(M) } : null;
        },
        function tableOn(rng) {
            const m = -ri(rng, 2, 6), p = ri(rng, 5, 9), c = -m * p, xs = [0, 1, 2, 3];
            return { clue: rc(rng, ['The points in the table lie on a straight line. Find the $x$-intercept of the line.', 'The pattern in the table continues. For what value of $x$ is $y$ equal to $0$?']), answer: String(p), answerDisplay: `$x = ${p}$`, worked: `$y$ goes down by $${-m}$ each time $x$ goes up by $1$. From $${c}$ down to $0$ takes $${c} \\div ${-m} = ${p}$ steps, so $x = ${p}$`, diagram: table('x', 'y', xs, xs.map(x => m * x + c)) };
        },
        function tableBack(rng) {
            const m = nonZero(rng, -5, 5), c = nonZero(rng, -9, 12), xs = rc(rng, [[2, 3, 4, 5], [1, 2, 3, 4], [3, 4, 5, 6]]), k = xs[0];
            return { clue: rc(rng, ['The points in the table lie on a straight line. Find the $y$-intercept of the line.', 'The table shows points on a line. Where does the line cross the $y$-axis?']), ...number(c), worked: `$y$ goes ${m < 0 ? 'down' : 'up'} by $${abs(m)}$ each time $x$ goes up by $1$. Go back ${k === 1 ? 'one step' : `$${k}$ steps`} from $x = ${k}$ to $x = 0$: $${m * k + c} ${m < 0 ? '+' : '-'} ${k === 1 ? '' : `${k} \\times `}${abs(m)} = ${c}$`, diagram: table('x', 'y', xs, xs.map(x => m * x + c)) };
        },
        function apartOn(rng) {
            const A = steep(rng), B = steep(rng), y = rng() < 0.5, d = y ? abs(A.c - B.c) : abs(A.p - B.p), v = y ? [A.c, B.c] : [A.p, B.p];
            return A.m !== B.m && d > 1 && A.c !== B.c && A.p !== B.p && abs(A.m) < 4 && abs(B.m) < 4 ? { clue: rc(rng, [`How far apart are the $${y ? 'y' : 'x'}$-intercepts of the two lines?`, `Find the distance along the $${y ? 'y' : 'x'}$-axis between the points where the two lines cross it.`]), ...number(d, ' units'), worked: `The lines cross the $${y ? 'y' : 'x'}$-axis at $${Math.max(...v)}$ and $${Math.min(...v)}$: $${Math.max(...v)} - ${Math.min(...v) < 0 ? `(${Math.min(...v)})` : Math.min(...v)} = ${d}$ units`, diagram: plane([A, { ...B, color: 'm' }]) } : null;
        },
        function matchEquation(rng) {
            const L = crossing(rng);
            if (!L || abs(L.m) === abs(L.c) || abs(L.m) < 2) return null;
            return { ...mcq(rng, rc(rng, ['Which equation matches the line on the graph?', 'Use the intercepts to choose the equation of this line.']), [[L.m, L.c], [-L.m, L.c], [L.m, -L.c], [L.m < 0 ? -abs(L.c) : abs(L.c), L.c < 0 ? -abs(L.m) : abs(L.m)]].map(([m, c]) => `$${lineTex(m, c)}$`)), worked: `The $y$-intercept is $${L.c}$. At the $x$-intercept, $x = ${L.p}$, the equation must give $y = 0$, and $${lineTex(L.m, L.c)}$ does`, diagram: plane([L]) };
        },
        function burnFirst(rng) {
            const P = twoFalls(rng);
            return P && { clue: `The graph shows the ${P.M.what.replace(`the ${P.M.each}`, `each of two ${P.M.each}s`)}, A and B. Which ${P.M.each} is first to ${P.M.done}, and how much sooner?`, answer: `${P.first}, ${P.gap} ${P.M.unit}${P.gap === 1 ? '' : 's'}`, answerDisplay: `${P.M.each[0].toUpperCase()}${P.M.each.slice(1)} ${P.first}, by ${plural(P.gap, P.M.unit)}`, worked: `Read where each line meets the time axis: A at $${P.t[0]}$ and B at $${P.t[1]}$. The difference is ${plural(P.gap, P.M.unit)}`, diagram: P.diagram };
        },
    ],
    Medium5: [
        function lineEquation(rng) {
            const L = crossing(rng);
            return L && { clue: rc(rng, ['Use the intercepts to find the equation of the line on the graph.', 'Find the equation of this line in the form $y = mx + c$.']), ...ruleAnswer(L.m, L.c, 'y', 'x'), worked: `The $y$-intercept is $${L.c}$. From $(0, ${L.c})$ to $(${L.p}, 0)$ $y$ changes by $${-L.c}$ while $x$ changes by $${L.p}$, so $m = ${L.m}$ and $${lineTex(L.m, L.c)}$`, diagram: plane([L]) };
        },
    ],
    Hard: [
        function areaWithAxes(rng) {
            const L = steep(rng), a = abs(L.p * L.c) / 2;
            return abs(L.p) > 1 && abs(L.c) > 1 ? { clue: rc(rng, ['Find the area of the triangle made by the line and the two axes.', 'The line and the axes enclose a triangle. Calculate its area.']), ...number(a, ' square units'), worked: `The line crosses the axes at $(${L.p}, 0)$ and $(0, ${L.c})$, so the sides along the axes are $${abs(L.p)}$ and $${abs(L.c)}$ units. Area $= \\frac{1}{2} \\times ${abs(L.p)} \\times ${abs(L.c)} = ${a}$ square units`, diagram: plane([L]) } : null;
        },
        function areaBetween(rng) {
            const c = nonZero(rng, -6, 6), p = nonZero(rng, -6, 6), q = nonZero(rng, -6, 6), base = abs(p - q), a = base * abs(c) / 2;
            return base > 2 && abs(c) > 1 && p < q ? { clue: rc(rng, ['Find the area of the triangle between the two lines and the $x$-axis.', 'The two lines and the $x$-axis enclose a triangle. Calculate its area.']), ...number(a, ' square units'), worked: `The base is on the $x$-axis from $${p}$ to $${q}$, which is $${base}$ units. The lines meet at $(0, ${c})$, so the height is $${abs(c)}$. Area $= \\frac{1}{2} \\times ${base} \\times ${abs(c)} = ${a}$ square units`, diagram: plane([{ m: -c / p, c }, { m: -c / q, c, color: 'm' }]) } : null;
        },
        function lengthOf(rng) {
            const [a, b, h] = rc(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]]), p = a * rc(rng, [-1, 1]), c = b * rc(rng, [-1, 1]), w = Math.max(a, b);
            return { clue: rc(rng, ['Find the length of the part of the line that lies between the two axes.', 'The line crosses the $x$-axis at $P$ and the $y$-axis at $Q$. Find the length of $PQ$.']), ...number(h, ' units'), worked: `The line crosses the axes at $(${p}, 0)$ and $(0, ${c})$. By Pythagoras' theorem, length $= \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${h * h}} = ${h}$ units`, diagram: plane([{ m: -c / p, c }], [], h > 5 ? [p < 0 ? -w - 1 : -2, p < 0 ? 2 : w + 1, c < 0 ? -w - 1 : -2, c < 0 ? 2 : w + 1] : [-5, 5, -5, 5]) };
        },
        function bothFromTable(rng) {
            const m = nonZero(rng, -4, 4), p = nonZero(rng, -6, 9), c = -m * p, xs = rc(rng, [[2, 4, 7], [1, 4, 6], [3, 5, 8], [-2, 1, 3]]);
            return !xs.includes(p) && abs(c) < 25 ? { clue: rc(rng, ['The points in the table lie on a straight line. Find both intercepts of the line.', 'The table shows three points on a line. Where does the line cross each axis?']), ...both(p, c), worked: `From $x = ${xs[0]}$ to $x = ${xs[1]}$, $y$ changes by $${m * (xs[1] - xs[0])}$, which is $${m}$ for each unit, so $${lineTex(m, c)}$. The $y$-intercept is $${c}$, and $y = 0$ when $x = ${p}$`, diagram: table('x', 'y', xs, xs.map(x => m * x + c)) } : null;
        },
        function breakEven(rng) {
            const [what, prices] = rc(rng, [['cupcakes', [2, 3, 4]], ['candles', [5, 6, 8, 10]], ['plants', [4, 5, 8]], ['badges', [2, 3]]]), price = rc(rng, prices), n = rc(rng, [20, 25, 30, 35, 40, 50, 60]), F = price * n, xs = [0, 5, 10, 15];
            return F <= 400 ? { clue: `A market stall sells ${what}. The table shows its profit, where a negative number is a loss. How many ${what} must be sold before the stall breaks even (a profit of $\\$0$)?`, ...number(n, ` ${what}`), worked: `Every $5$ sold adds $\\$${price * 5}$, so each one adds $\\$${price}$. The stall starts $\\$${F}$ behind, and $${F} \\div ${price} = ${n}$`, diagram: table('Sold', 'Profit ($)', xs, xs.map(x => price * x - F)) } : null;
        },
        function squareOn(rng) {
            const A = steep(rng, 5), B = { p: -A.p, c: -A.c, m: A.m }, d = 2 * abs(A.p * A.c);
            return abs(A.p) > 1 && abs(A.c) > 1 && A.p > 0 ? { clue: rc(rng, ['The four points where the two lines cross the axes are joined to make a quadrilateral. Find its area.', 'The four intercepts of the two lines are the corners of a quadrilateral. Calculate its area.']), ...number(d, ' square units'), worked: `The corners are $${abs(A.p)}$ units from the origin on the $x$-axis and $${abs(A.c)}$ units from it on the $y$-axis. The axes cut the shape into $4$ triangles, each $\\frac{1}{2} \\times ${abs(A.p)} \\times ${abs(A.c)} = ${abs(A.p * A.c) / 2}$. Area $= ${d}$ square units`, diagram: plane([A, { ...B, color: 'm' }]) } : null;
        },
    ],
    Hard5: [
        function secondLine(rng) {
            const L = steep(rng, 5), k = rc(rng, [2, 3]), c2 = L.c * k;
            return inside(L.m, 3) ? { clue: `A second line is parallel to the line on the graph and has a $y$-intercept of $${c2}$. Find its $x$-intercept.`, answer: String(L.p * k), answerDisplay: `$x = ${L.p * k}$`, worked: `The first line has intercepts $${L.p}$ and $${L.c}$. Parallel lines make similar triangles with the axes. $${c2}$ is $${k}$ times $${L.c}$, so the $x$-intercept is $${k} \\times ${L.p < 0 ? `(${L.p})` : L.p} = ${L.p * k}$`, diagram: plane([L]) } : null;
        },
    ],
};

/** Two falling amounts on one graph, each reaching 0 at a gridline. */
function twoFalls(rng) {
    const M = graphOf(rng, CHANGES.filter(c => c.each), 'intercept graph'), t = [ri(rng, 4, 8), ri(rng, 4, 8)], k = [ri(rng, 1, 2), ri(rng, 1, 2)], F = t.map((x, i) => x * k[i] * (M?.step || 1));
    if (!M || t[0] === t[1] || F[0] === F[1] || Math.max(...F) > 11 * M.step || (F[0] < F[1]) === (t[0] < t[1])) return null;
    const pts = t.map((x, i) => [[0, F[i]], [x, 0]]);
    return { M, t, F, first: t[0] < t[1] ? 'A' : 'B', gap: abs(t[0] - t[1]), diagram: { ...graphDrawing(M), xMax: Math.max(...t) + 1, yMax: Math.max(...F) + M.step, pts: pts[0], name: 'A', other: { name: 'B', pts: pts[1] } } };
}
const unit = (M, v) => (M.V === 'C' || M.money ? dollars(v) : M.u === '%' ? percent(v) : number(v, M.u));
const equation = (M) => { const { answer, answerDisplay } = equationOf(M); return { answer, answerDisplay }; };
const cost = (rng, long) => graphOf(rng, COSTS, 'cost graph', { long });
const shows = (M) => (M.V === 'C' ? `The graph shows the cost of ${M.of}.` : `The graph shows the ${M.what}.`);
const many = (M) => (M.unit === 'km' ? 'km' : `${M.unit}s`);
const sums = (M, n) => `$${M.F} + ${M.r} \\times ${n} = ${M.at(n)}$`;
/** What the fee and the rate are, read from the graph. */
const reads = (M) => `The line starts at $${M.F}$ and goes ${M.down ? 'down' : 'up'} by $${M.r}$ for each ${M.unit}`;
/** Two companies on one graph whose lines cross at a gridline, t units along. */
function twoPlans(rng) {
    const M = cost(rng, [4, 7]), s = M?.step, k = [2, 1], t = ri(rng, 2, 4), j = [ri(rng, 0, 2)];
    if (!M || M.unit === 'km') return null;
    j[1] = j[0] + t;
    const long = Math.min(7, Math.floor((10 - j[0]) / 2)), F = j.map(x => x * s), r = k.map(x => x * s), order = rng() < 0.5 ? [0, 1] : [1, 0], C = order.map(i => ({ ...M, F: F[i], r: r[i], d: r[i], at: (x) => F[i] + r[i] * x }));
    if (long < t + 1) return null;
    return { M, t, long, C, diagram: { ...graphDrawing(M), xMax: long, yMax: Math.max(C[0].at(long), C[1].at(long)) + s, pts: [[0, C[0].F], [long, C[0].at(long)]], name: 'A', other: { name: 'B', pts: [[0, C[1].F], [long, C[1].at(long)]] } } };
}
const PLANS = (P) => `The graph shows what company A and company B charge for ${P.M.of}.`;

const MODELS = {
    Easy: [
        function readCost(rng) {
            const M = cost(rng, [4, 8]), n = M && ri(rng, 1, M.xMax);
            return M && { clue: rc(rng, [`${shows(M)} How much does ${M.job(n)} cost?`, `Read the graph to find the cost of ${M.job(n)}.`]), ...dollars(M.at(n)), worked: `Go up from $${n}$ to the line, then across to the cost: $\\$${M.at(n)}$`, diagram: graphDrawing(M) };
        },
        function readFee(rng) {
            const M = cost(rng, [4, 8]);
            return M && { clue: rc(rng, [`${shows(M)} How much is the ${M.fee}?`, `The cost of ${M.of} includes a ${M.fee}. Read the graph to find the ${M.fee}.`]), ...dollars(M.F), worked: `The ${M.fee} is the cost when the ${M.unit === 'km' ? 'distance' : 'time'} is $0$: $\\$${M.F}$`, diagram: graphDrawing(M) };
        },
        function readBack(rng) {
            const M = cost(rng, [4, 8]), n = M && ri(rng, 1, M.xMax);
            return M && { clue: rc(rng, [`${shows(M)} ${M.unit === 'km' ? 'How far can you travel' : `How many ${many(M)} can you have`} for $\\$${M.at(n)}$?`, `${shows(M)} The cost was $\\$${M.at(n)}$. ${M.unit === 'km' ? 'How far was the trip?' : `How many ${many(M)} was that for?`}`]), ...number(n, ` ${n === 1 ? M.unit : many(M)}`), worked: `Go across from $\\$${M.at(n)}$ to the line, then down: $${n}$`, diagram: graphDrawing(M) };
        },
        function eachExtra(rng) {
            const M = cost(rng, [4, 8]);
            return M && { clue: rc(rng, [`${shows(M)} How much does each extra ${M.unit} add to the cost?`, `By how much does the cost on the graph go up for each ${M.unit}?`]), ...dollars(M.r), worked: `At $0$ the cost is $\\$${M.F}$ and at $1$ it is $\\$${M.at(1)}$: $${M.at(1)} - ${M.F} = ${M.r}$ dollars`, diagram: graphDrawing(M) };
        },
        function readLevel(rng) {
            const M = graphOf(rng, CHANGES, 'change graph'), n = M && ri(rng, 1, M.xMax);
            return M && { clue: rc(rng, [`${shows(M)} What is it after ${plural(n, M.unit)}?`, `Read the graph to find the ${M.what} after ${plural(n, M.unit)}.`]), ...unit(M, M.at(n)), worked: `Go up from $${n}$ to the line, then across: ${amount(M, M.at(n))}`, diagram: graphDrawing(M) };
        },
        function costTable(rng) {
            const M = cost(rng, [4, 6]), i = ri(rng, 1, 4), xs = [1, 2, 3, 4, 5];
            return M && { clue: `The table shows the cost of ${M.of}. The cost goes up by the same amount for each ${M.unit}. What is the missing cost?`, ...dollars(M.at(i + 1)), worked: `The cost goes up by $\\$${M.r}$ each time: $${M.at(i)} + ${M.r} = ${M.at(i + 1)}$ dollars`, diagram: table(M.unit === 'km' ? 'Distance (km)' : `${M.unit[0].toUpperCase()}${M.unit.slice(1)}s`, 'Cost ($)', xs, xs.map((n, j) => (j === i ? '?' : M.at(n)))) };
        },
        function cheaperRead(rng) {
            const P = twoPlans(rng), n = P && ri(rng, 1, P.long);
            if (!P || n === P.t) return null;
            const a = P.C[0].at(n), b = P.C[1].at(n);
            return { clue: `${PLANS(P)} Which company is cheaper for ${P.M.job(n)}?`, ...word(`Company ${a < b ? 'A' : 'B'}`), worked: `At $${n}$ ${n === 1 ? P.M.unit : many(P.M)}, A costs $\\$${a}$ and B costs $\\$${b}$`, diagram: P.diagram };
        },
    ],
    Medium: [
        function writeEquation(rng) {
            const M = cost(rng, [4, 8]);
            return M && { clue: rc(rng, [`${shows(M)} Write an equation for ${letters(M)}.`, `Use the graph to write a formula for ${letters(M)}.`]), ...equation(M), worked: `${reads(M)}, so $${equationOf(M).tex}$`, diagram: graphDrawing(M) };
        },
        function writeChange(rng) {
            const M = graphOf(rng, CHANGES, 'change graph');
            return M && { clue: `${shows(M)} Write an equation for ${letters(M)}.`, ...equation(M), worked: `${reads(M)}, so $${equationOf(M).tex}$`, diagram: graphDrawing(M) };
        },
        function beyond(rng) {
            const M = cost(rng, [4, 6]), n = M && M.xMax + ri(rng, 3, 8);
            return M && { clue: rc(rng, [`${shows(M)} The line continues in the same way. Find the cost of ${M.job(n)}.`, `${shows(M)} How much would ${M.job(n)} cost?`]), ...dollars(M.at(n)), worked: `${reads(M)}. The cost is ${sums(M, n)} dollars`, diagram: graphDrawing(M) };
        },
        function tableEquation(rng) {
            const M = cost(rng, [4, 6]), xs = rng() < 0.5 ? [1, 2, 3, 4] : [2, 3, 4, 5];
            return M && { clue: `The table shows the cost of ${M.of}. Write an equation for ${letters(M)}.`, ...equation(M), worked: `Each ${M.unit} adds $\\$${M.r}$. The cost of $${xs[0]}$ is $\\$${M.at(xs[0])}$, and $${M.at(xs[0])} - ${xs[0] === 1 ? '' : `${xs[0]} \\times `}${M.r} = ${M.F}$, so $${equationOf(M).tex}$`, diagram: table(M.unit === 'km' ? 'Distance (km)' : `${M.unit[0].toUpperCase()}${M.unit.slice(1)}s`, 'Cost ($)', xs, xs.map(M.at)) };
        },
        function saving(rng) {
            const P = twoPlans(rng), n = P && ri(rng, 1, P.long);
            if (!P || n === P.t) return null;
            const a = P.C[0].at(n), b = P.C[1].at(n), d = abs(a - b), low = a < b ? 'A' : 'B';
            return { clue: `${PLANS(P)} How much is saved by choosing the cheaper company for ${P.M.job(n)}?`, ...dollars(d), worked: `A costs $\\$${a}$ and B costs $\\$${b}$, so choosing ${low} saves $${Math.max(a, b)} - ${Math.min(a, b)} = ${d}$ dollars`, diagram: P.diagram };
        },
        function meet(rng) {
            const P = twoPlans(rng);
            return P && { clue: rc(rng, [`${PLANS(P)} For how many ${many(P.M)} do they charge the same, and what is the cost?`, `${PLANS(P)} When is the cost the same with both companies, and how much is it?`]), answer: `${P.t} ${many(P.M)}, $${P.C[0].at(P.t)}`, answerDisplay: `$${P.t}$ ${many(P.M)}, $\\$${P.C[0].at(P.t)}$`, worked: `The lines cross at $${P.t}$ ${many(P.M)}, where the cost is $\\$${P.C[0].at(P.t)}$`, diagram: P.diagram };
        },
        function howLong(rng) {
            const M = graphOf(rng, CHANGES.filter(c => !c.down), 'change graph', { long: [3, 5] }), n = M && M.xMax + ri(rng, 3, 7);
            return M && { clue: `${shows(M)} It keeps going up at the same rate. After how many ${M.unit}s will it be ${amount(M, M.at(n))}?`, ...number(n, ` ${M.unit}s`), worked: `${reads(M)}. $${M.at(n)} - ${M.F} = ${M.at(n) - M.F}$, and $${M.at(n) - M.F} \\div ${M.r} = ${n}$ ${M.unit}s`, diagram: graphDrawing(M) };
        },
    ],
    Hard: [
        function budget(rng) {
            const M = cost(rng, [3, 5]), n = M && M.xMax + ri(rng, 2, 6), left = M && ri(rng, 1, M.r - 1), B = M && M.at(n) + left;
            return M && M.unit !== 'month' ? { clue: `${shows(M)} The line continues in the same way. What is the greatest whole number of ${M.unit === 'km' ? 'kilometres' : many(M)} that $\\$${B}$ will pay for?`, ...number(n, ` ${many(M)}`), worked: `${reads(M)}. $${B} - ${M.F} = ${B - M.F}$, and $${B - M.F} \\div ${M.r}$ is $${n}$ with $\\$${left}$ left over`, diagram: graphDrawing(M) } : null;
        },
        function discount(rng) {
            const M = cost(rng, [3, 6]), n = M && M.xMax + ri(rng, 1, 5), p = rc(rng, [5, 10, 15, 20, 25]), pay = M && M.at(n) * (100 - p) / 100;
            return M && Number.isInteger(pay) ? { clue: `${shows(M)} The line continues in the same way. How much does ${M.job(n)} cost after a $${p}\\%$ discount on the total?`, ...dollars(pay), worked: `${reads(M)}. The full cost is ${sums(M, n)} dollars, and $${100 - p}\\%$ of $\\$${M.at(n)}$ is $\\$${pay}$`, diagram: graphDrawing(M) } : null;
        },
        function share(rng) {
            const M = graphOf(rng, COSTS.filter(c => /bike|kayak|hall|taxi/i.test(c.who)), 'cost graph', { long: [3, 5] }), n = M && M.xMax + ri(rng, 1, 5), k = ri(rng, 3, 5), each = M && M.at(n) / k;
            return M && Number.isInteger(each) ? { clue: `${shows(M)} $${k}$ friends share the cost of ${M.job(n)} equally. How much does each friend pay?`, ...dollars(each), worked: `${reads(M)}. The cost is ${sums(M, n)} dollars, and $${M.at(n)} \\div ${k} = ${Number.isInteger(each) ? each : each.toFixed(2)}$ dollars`, diagram: graphDrawing(M) } : null;
        },
        function gapLater(rng) {
            const P = twoPlans(rng), n = P && P.long + ri(rng, 2, 6);
            if (!P) return null;
            const a = P.C[0].at(n), b = P.C[1].at(n), low = a < b ? 'A' : 'B';
            return { clue: `${PLANS(P)} The lines continue in the same way. Which company is cheaper for ${P.M.job(n)}, and by how much?`, answer: `${low}, $${abs(a - b)}`, answerDisplay: `Company ${low}, by $\\$${abs(a - b)}$`, worked: `A: ${sums(P.C[0], n)} dollars. B: ${sums(P.C[1], n)} dollars. Company ${low} is cheaper by $\\$${abs(a - b)}$`.replace(/\$0 \+ /g, '$'), diagram: P.diagram };
        },
        function twoReadings(rng) {
            const M = cost(rng, [4, 6]), xs = rc(rng, [[2, 5, 9], [2, 4, 7], [3, 5, 8], [4, 6, 10], [3, 7, 9]]), n = rc(rng, [1, 6, 11, 12]), d = xs[1] - xs[0];
            if (!M || (M.unit === 'hour' && n > 8)) return null;
            const head = M.unit === 'km' ? 'Distance (km)' : `${M.unit[0].toUpperCase()}${M.unit.slice(1)}s`, steps = `$${d}$ more ${many(M)} cost $\\$${M.r * d}$, so each ${M.unit} costs $\\$${M.r}$. The ${M.fee} is $${M.at(xs[0])} - ${xs[0]} \\times ${M.r} = ${M.F}$ dollars`, says = `The table shows the cost of ${M.of}: a ${M.fee} and then the same amount for each ${M.unit}.`, diagram = table(head, 'Cost ($)', xs, xs.map(M.at));
            return rc(rng, [
                { clue: `${says} Find the ${M.fee}.`, ...dollars(M.F), worked: steps, diagram },
                { clue: `${says} Write an equation for ${letters(M)}.`, ...equation(M), worked: `${steps}, so $${equationOf(M).tex}$`, diagram },
                { clue: `${says} Find the cost of ${M.job(n)}.`, ...dollars(M.at(n)), worked: `${steps}. The cost is $${M.F} + ${n === 1 ? '' : `${n} \\times `}${M.r} = ${M.at(n)}$ dollars`, diagram },
            ]);
        },
        function shareLeft(rng) {
            const M = graphOf(rng, CHANGES.filter(c => c.each), 'change graph', { long: [4, 7] }), n = M && ri(rng, 2, M.xMax), v = M && M.at(n), lost = M && M.F - v;
            if (!M || v <= 0) return null;
            const pc = 100 * lost / M.F, g = gcd(v, M.F);
            return Number.isInteger(pc) ? { clue: `${shows(M)} By what percentage does it go down in the first ${plural(n, M.unit)}?`, ...percent(pc), worked: `It goes from ${amount(M, M.F)} to ${amount(M, v)}, a drop of ${amount(M, lost)}. $\\frac{${lost}}{${M.F}} = ${pc}\\%$`, diagram: graphDrawing(M) }
                : g > 1 ? { clue: `${shows(M)} What fraction of the starting amount is left after ${plural(n, M.unit)}? Give your answer in simplest form.`, ...fraction(v, M.F), worked: `It starts at ${amount(M, M.F)} and is ${amount(M, v)} after ${plural(n, M.unit)}. $\\frac{${v}}{${M.F}} = \\frac{${v / g}}{${M.F / g}}$`, diagram: graphDrawing(M) } : null;
        },
        function profit(rng) {
            const step = rc(rng, [10, 20]), price = rc(rng, [2, 3, 4]), each = 1, F = step * ri(rng, 2, 4), long = 60, n = rc(rng, [80, 90, 100, 120, 150]), what = rc(rng, ['cupcakes', 'badges', 'drinks', 'muffins']), gain = (price - each) * n - F;
            const top = Math.max(price * long, F + each * long);
            return gain > 0 && top / 40 < 7 ? { clue: `The graph shows the cost of making ${what} and the income from selling them. Both lines continue in the same way. How much profit is made on $${n}$ ${what}?`, ...dollars(gain), worked: `Income goes up by $\\$${price}$ for each one: $${n} \\times ${price} = ${n * price}$ dollars. The cost starts at $\\$${F}$ and goes up by $\\$${each}$ for each one: $${F} + ${n} = ${F + n}$ dollars. The profit is $${n * price} - ${F + n} = ${gain}$ dollars`, diagram: { type: 'distance-time', essential: true, xMax: long, xStep: 10, yMax: Math.ceil(top / 20) * 20 + 20, yStep: 20, xTitle: 'Number sold', yTitle: 'Dollars ($)', pts: [[0, 0], [long, price * long]], name: 'Income', other: { name: 'Cost', pts: [[0, F], [long, F + each * long]] } } } : null;
        },
        function twoAmounts(rng) {
            const M = graphOf(rng, CHANGES.filter(c => c.down && c.V !== 'B'), 'change graph', { long: [3, 5] }), pc = rc(rng, [10, 20, 25]), level = M && M.F * pc / 100, t = M && (M.F - level) / M.r;
            return M && Number.isInteger(t) && Number.isInteger(level) && t > M.xMax ? { clue: `${shows(M)} It keeps going down at the same rate. After how many ${M.unit}s is it at $${pc}\\%$ of its starting value?`, ...number(t, ` ${M.unit}s`), worked: `$${pc}\\%$ of $${M.F}$ is $${level}$, so it must drop by $${M.F - level}$. It drops by $${M.r}$ each ${M.unit}, and $${M.F - level} \\div ${M.r} = ${t}$ ${M.unit}s`, diagram: graphDrawing(M) } : null;
        },
    ],
};

const from = (table) => ({ fn: (rng, diff, { stage } = {}) => { const kind = rc(rng, forStage(table, diff, stage)); const q = attempt(() => kind(rng)); return q && { ...q, exact: true }; }, exclusive: false });
export const EXAM_OPS = { 'Linear Relationships': { intercepts: from(INTERCEPTS), 'linear-models': from(MODELS) } };
