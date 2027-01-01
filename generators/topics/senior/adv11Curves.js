// generators/topics/senior/adv11Curves.js — Year 11 Advanced, Working with functions: quadratic, cubic and
// reciprocal graphs, circles, types of function, and modelling with variation (MAV-11-02).
//   Easy   — read a feature from the rule or the graph
//   Medium — find the rule, or where two graphs meet
//   Hard   — a condition to turn into an equation, or a model to build and use

import { mcq, pickName, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, n, say, table } from '../../shared/senior.js';
import { br, gcd, pointAnswer, pt, ratio } from '../../shared/lineTex.js';
import { at, coef, factor, factors, join, lin, pmul, poly, put, roots, surd, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const plane = (curves, more = {}) => ({ type: 'curves', essential: true, x: [-6, 6], y: [-6, 6], xStep: 1, yStep: 1, W: 176, H: 146, curves, ...more });
/** A sketch with no scale: only the points marked on it are known. */
const sketch = (curves, x, y, points) => ({ type: 'curves', essential: true, x, y, numbers: false, grid: false, W: 170, H: 120, curves, points });
const sgn = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`);

// ── Quadratic, cubic and reciprocal functions ───────────────────────────────────
export const CURVES = {
    Easy: [
        function vertexForm(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 8), a = rc(rng, [1, 2, 3, -1, -2]);
            return { clue: `Write the coordinates of the vertex of $y = ${coef(a, factor(h) + '^2')} ${sgn(k)}$.`, ...pointAnswer(h, k), worked: `The squared part is $0$ when $x = ${h}$, and then $y = ${k}$` };
        },
        function axisOf(rng) {
            const a = rc(rng, [1, 2, 3, -1]), h = signed(rng, 1, 5), c = [signed(rng, 1, 9), -2 * a * h, a];
            return { clue: `Find the axis of symmetry of the parabola $y = ${poly(c)}$.`, ...tex(`x = ${h}`), worked: `$x = -\\frac{b}{2a}$, so $x = \\frac{${-c[1]}}{2 \\times ${br(a)}} = ${h}$` };
        },
        function interceptsFactored(rng) {
            const r = signed(rng, 1, 6), s = signed(rng, 1, 6), t = signed(rng, 1, 6), cubic = rng() < 0.5, R = (cubic ? [r, s, t] : [r, s]).sort((p, q) => p - q);
            return new Set(R).size < R.length ? null : { clue: `Write the $x$-intercepts of $y = ${factors(1, R)}$.`, answer: R.join(','), answerDisplay: R.map(v => `$${v}$`).join(', '), worked: `$y = 0$ when a factor is $0$: $x = ${R.join('$, $x = ')}$` };
        },
        function asymptotes(rng) {
            const k = signed(rng, 1, 9);
            return { ...mcq(rng, `Which statement about the graph of $y = \\frac{${Math.abs(k)}}{x}$ is true?`, ['Both axes are asymptotes', 'It cuts the $y$-axis once', 'It is a straight line', 'It passes through the origin']), worked: 'The function is not defined at $x = 0$, and $y$ gets closer to $0$ as $x$ gets larger' };
        },
        function howManyIntercepts(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 6), rc(rng, [1, 2, -1])], D = c[1] ** 2 - 4 * c[2] * c[0];
            return { clue: `How many times does the parabola $y = ${poly(c)}$ meet the $x$-axis?`, ...amount(D > 0 ? 2 : D === 0 ? 1 : 0), worked: `$\\Delta = ${br(c[1])}^2 - 4 \\times ${br(c[2])} \\times ${br(c[0])} = ${D}$, so it meets the axis ${D > 0 ? '$2$ times' : D === 0 ? '$1$ time' : '$0$ times'}` };
        },
        function whichGraph(rng) {
            const names = ['a parabola', 'a cubic curve', 'a hyperbola', 'a straight line'], i = ri(rng, 0, 3), k = ri(rng, 2, 7);
            const t = [`y = ${k}x^2 - 1`, `y = ${k}x^3`, `y = \\frac{${k}}{x}`, `y = ${k}x - 1`][i];
            return { ...mcq(rng, `What is the graph of $${t}$?`, [names[i], ...names.filter((_, j) => j !== i)]), worked: ['The highest power of $x$ is $2$', 'The highest power of $x$ is $3$', '$x$ is in the denominator', 'The highest power of $x$ is $1$'][i] };
        },
    ],
    Medium: [
        function sketchParabola(rng) {
            const r = ri(rng, -4, 1), s = r + 2 * ri(rng, 1, 2), a = rc(rng, [1, 1, -1]), c = [a * r * s, -a * (r + s), a], h = (r + s) / 2, k = at(c, h);
            return Math.abs(c[0]) > 5 || Math.abs(k) > 5 || s > 5 ? null : { clue: `Sketch $y = ${poly(c)}$, showing the intercepts and the vertex.`, ...say(`Vertex ${pt(h, k)}, $x$-intercepts $${r}$ and $${s}$`), worked: `$y = ${factors(a, [r, s])}$, so the $x$-intercepts are $${r}$ and $${s}$. The axis is $x = ${h}$ and $y = ${k}$ there`, diagram: plane([]), answerDiagram: plane([{ f: 'poly', c }], { points: [{ on: 0, find: 'zeroes', label: 'x' }, { on: 0, find: 'stationary', label: 'coords' }] }) };
        },
        function equationFromRoots(rng) {
            const r = -ri(rng, 1, 4), s = ri(rng, 1, 5), a = rc(rng, [1, 2, 3, -1, -2]), y0 = a * r * s;
            return { clue: `A parabola cuts the $x$-axis at $${r}$ and $${s}$ and the $y$-axis at $${y0}$. Find its equation.`, ...tex(`y = ${factors(a, [r, s])}`), worked: `$y = a${factor(s)}${factor(r)}$. At $x = 0$: $${br(-s)} \\times ${br(-r)} \\times a = ${y0}$, so $a = ${a}$`.replace(/\$y = a(.*?)\$\./, (_, t) => `$y = a${t}$.`), diagram: sketch([{ f: 'zeros', a, z: [[r], [s]] }], [r - 1.5, s + 1.5], a > 0 ? [-Math.abs(a) * ((s - r) / 2) ** 2 * 1.3, Math.abs(y0) * 0.8 + 3] : [-Math.abs(y0) * 0.8 - 3, Math.abs(a) * ((s - r) / 2) ** 2 * 1.3], [{ on: 0, find: 'zeroes', label: 'x' }, { on: 0, find: 'y-intercept', label: 'y' }]) };
        },
        function lineMeets(rng) {
            const r = ri(rng, -4, 1), s = r + ri(rng, 1, 4), m = signed(rng, 1, 3), c = ri(rng, -4, 4), q = [r * s + c, m - r - s, 1];
            return { clue: `Find the points where $y = ${poly(q)}$ and $y = ${lin(m, c)}$ meet.`, ...say(`${pt(r, m * r + c)} and ${pt(s, m * s + c)}`), worked: `$${poly(q)} = ${lin(m, c)}$ gives $${poly([r * s, -r - s, 1])} = 0$. $x = ${r}$ or $x = ${s}$, then $y = ${m * r + c}$ or $y = ${m * s + c}$` };
        },
        function cubicSketch(rng) {
            const R = [-ri(rng, 1, 3), 0, 0].map((v, i) => (i === 1 ? ri(rng, 0, 1) : i === 2 ? ri(rng, 2, 4) : v)), a = rc(rng, [1, -1]), y0 = -a * R[0] * R[1] * R[2], Y = 1.35 * Math.max(...[0, 1, 2, 3, 4, 5, 6].map(i => Math.abs(at(pmul(pmul([-R[0], 1], [-R[1], 1]), [-R[2], a].map((v, j) => (j ? a : v * a))), R[0] + (R[2] - R[0]) * i / 6))));
            return { clue: `Sketch $y = ${factors(a, R)}$, showing the intercepts with both axes.`, ...say(`$x$-intercepts $${R.join('$, $')}$; $y$-intercept $${y0 === 0 ? 0 : y0}$`), worked: `$y = 0$ at $x = ${R.join('$, $x = ')}$. At $x = 0$, $y = ${y0 === 0 ? 0 : y0}$. The curve ends ${a > 0 ? 'up' : 'down'} on the right`, diagram: sketch([], [-5, 5.5], [-6, 6], []), answerDiagram: sketch([{ f: 'zeros', a, z: R.map(v => [v]) }], [R[0] - 1, R[2] + 1], [-Y, Y], [{ on: 0, find: 'zeroes', label: 'x' }]) };
        },
        function hyperbolaPoint(rng) {
            const x = signed(rng, 1, 6), y = signed(rng, 2, 6), k = x * y, x2 = rc(rng, [1, 2, 3, 4, 6, 8, 9, 12].filter(v => k % v === 0 && v !== Math.abs(x)));
            return !x2 ? null : { clue: `The graph of $y = \\frac{k}{x}$ passes through ${pt(x, y)}. Find $k$, then the value of $y$ when $x = ${x2}$.`, ...say(`$k = ${k}$, $y = ${k / x2}$`), worked: `$k = xy = ${br(x)} \\times ${br(y)} = ${k}$. At $x = ${x2}$, $y = \\frac{${k}}{${x2}} = ${k / x2}$` };
        },
        function matchGraph(rng) {
            const a = rc(rng, [1, -1]), h = signed(rng, 1, 3), g = (A, H, K = 0) => ({ type: 'curves', essential: true, x: [-5, 5], y: [-5, 5], xStep: 1, yStep: 1, W: 100, H: 72, numbers: false, grid: false, curves: [{ f: 'square', a: A, h: H, k: K }] }), o = fourChoices(rng, g(a, h), [g(a, -h), g(-a, h), g(a, 0, h)]);
            return { clue: `Which sketch shows $y = ${coef(a, factor(h) + '^2')}$?`, answer: o.answer, answerDisplay: o.answer, worked: `The vertex is ${pt(h, 0)}, and the parabola opens ${a > 0 ? 'up' : 'down'}`, diagram: o.diagram };
        },
    ],
    Hard: [
        function tangentLine(rng) {
            const r = signed(rng, 1, 4), m = signed(rng, 1, 4), c = [r * r, m - 2 * r, 1];   // x² + (m-2r)x + r² - (mx + 0) = (x - r)²
            return !c[1] ? null : { clue: `For what value of $k$ does the line $y = ${lin(m, 0)} + k$ touch the parabola $y = ${poly([0, c[1], 1])}$ at exactly one point?`, ...roots([-r * r], 'k'), worked: `$${poly([0, c[1], 1])} = ${lin(m, 0)} + k$ gives $${poly([0, -2 * r, 1])} - k = 0$\nOne solution needs $\\Delta = 0$: $${br(-2 * r)}^2 + 4k = 0$\n$4k = ${-4 * r * r}$, so $k = ${-r * r}$` };
        },
        function vertexAndPoint(rng) {
            const h = signed(rng, 1, 4), k = signed(rng, 1, 6), a = rc(rng, [1, 2, 3, -1, -2]), x = h + rc(rng, [-2, -1, 1, 2, 3]), y = a * (x - h) ** 2 + k;
            return { clue: `A parabola has its vertex at ${pt(h, k)} and passes through ${pt(x, y)}. Find its equation in the form $y = ax^2 + bx + c$.`, ...tex(`y = ${poly([a * h * h + k, -2 * a * h, a])}`), worked: `$y = a${factor(h)}^2 ${sgn(k)}$\nAt ${pt(x, y)}: $${y} = ${coef((x - h) ** 2, 'a')} ${sgn(k)}$, so $a = ${a}$\n$y = ${coef(a, factor(h) + '^2')} ${sgn(k)} = ${poly([a * h * h + k, -2 * a * h, a])}$` };
        },
        function twoParabolas(rng) {
            const r = ri(rng, -3, 1), s = r + ri(rng, 1, 4), b = signed(rng, 1, 3), c = signed(rng, 1, 4), p = [c, b, -1], q = [c + 2 * r * s, b - 2 * (r + s), 1];
            return !q[0] ? null : { clue: `Find the points where the parabolas $y = ${poly(q)}$ and $y = ${join(coef(-1, 'x^2'), coef(b, 'x'), c)}$ meet.`, ...say(`${pt(r, at(p, r))} and ${pt(s, at(p, s))}`), worked: `Equal heights: $${poly([2 * r * s, -2 * (r + s), 2])} = 0$\n$${factors(2, [r, s])} = 0$, so $x = ${r}$ or $x = ${s}$\n$y = ${at(p, r)}$ or $y = ${at(p, s)}$` };
        },
        function positiveDefinite(rng) {
            const b = 2 * ri(rng, 1, 5), a = ri(rng, 1, 3), v = ratio(b * b, 4 * a);
            return { clue: `For what values of $k$ is the parabola $y = ${poly([0, b, a])} + k$ always above the $x$-axis?`, ...tex(`k > ${v}`), worked: `The parabola opens up, so it must not meet the axis: $\\Delta < 0$\n$${b}^2 - 4 \\times ${a} \\times k < 0$\n$${4 * a}k > ${b * b}$, so $k > ${v}$` };
        },
        function cubicRule(rng) {
            const R = [-ri(rng, 1, 3), ri(rng, 1, 2), ri(rng, 3, 4)], a = rc(rng, [1, 2, -1, -2]), x = rc(rng, [-4, 0, 5].filter(v => !R.includes(v))), y = a * (x - R[0]) * (x - R[1]) * (x - R[2]);
            return { clue: `A cubic graph cuts the $x$-axis at $${R.join('$, $')}$ and passes through ${pt(x, y)}. Find its equation in factored form.`, ...tex(`y = ${factors(a, R)}`), worked: `$y = ${factors(1, R).replace(/^/, 'a')}$\nAt $x = ${x}$: $${y} = a \\times ${br(x - R[2])} \\times ${br(x - R[1])} \\times ${br(x - R[0])} $\n$${y} = ${(x - R[0]) * (x - R[1]) * (x - R[2])}a$, so $a = ${a}$`.replace(' $\n', '$\n') };
        },
        function hyperbolaLine(rng) {
            const r = -ri(rng, 1, 5), s = ri(rng, 1, 6), k = -r * s, c = r + s;
            return !c ? null : { clue: `Find the points where the line $y = ${lin(1, -c)}$ meets the hyperbola $y = \\frac{${k}}{x}$.`, ...say(`${pt(r, r - c)} and ${pt(s, s - c)}`), worked: `$${lin(1, -c)} = \\frac{${k}}{x}$, so $${poly([-k, -c, 1])} = 0$\n$${factors(1, [r, s])} = 0$, so $x = ${r}$ or $x = ${s}$\n$y = ${r - c}$ or $y = ${s - c}$` };
        },
    ],
};

// ── Circles and semicircles ─────────────────────────────────────────────────────
const ring = (r, more = {}) => ({ type: 'curves', essential: true, square: true, x: [-r - 2, r + 2], y: [-r - 2, r + 2], xStep: r > 6 ? 2 : 1, yStep: r > 6 ? 2 : 1, W: 146, H: 146, curves: [], ...more });
const SEMI = { top: { f: 'semicircle' }, bottom: { f: 'semicircle', lower: true } };
const TRIPLES = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]];
export const CIRCLES = {
    Easy: [
        function radiusOf(rng) {
            const r = ri(rng, 2, 13);
            return { clue: `State the radius of the circle $x^2 + y^2 = ${r * r}$.`, ...amount(r), worked: `$r^2 = ${r * r}$, so $r = \\sqrt{${r * r}} = ${r}$` };
        },
        function writeEquation(rng) {
            const r = ri(rng, 2, 12), s = rng() < 0.4, m = rc(rng, [2, 3, 5, 7]);
            return { clue: `Write the equation of the circle with its centre at the origin and a radius of $${s ? `\\sqrt{${m}}` : r}$.`, ...tex(`x^2 + y^2 = ${s ? m : r * r}`), worked: `$x^2 + y^2 = r^2$ and $r^2 = ${s ? m : r * r}$` };
        },
        function fromGraph(rng) {
            const r = ri(rng, 2, 6);
            return { clue: 'Write the equation of this circle.', ...tex(`x^2 + y^2 = ${r * r}`), worked: `The centre is the origin and the radius is $${r}$: $${r}^2 = ${r * r}$`, diagram: ring(r, { circles: [{ h: 0, k: 0, r }] }) };
        },
        function onCircle(rng) {
            const [a, b, c] = rc(rng, TRIPLES), yes = rng() < 0.5, x = rc(rng, [a, -a]), y = yes ? rc(rng, [b, -b]) : b + 1;
            return { clue: `Does ${pt(x, y)} lie on the circle $x^2 + y^2 = ${c * c}$?`, ...say(yes ? 'Yes' : 'No'), worked: `$${br(x)}^2 + ${br(y)}^2 = ${x * x + y * y}$, which is ${yes ? 'equal' : 'not equal'} to $${c * c}$` };
        },
        function semicircleEquation(rng) {
            const r = ri(rng, 2, 5), up = rng() < 0.5;
            return { clue: 'Write the equation of this semicircle.', ...tex(`y = ${up ? '' : '-'}\\sqrt{${r * r} - x^2}`), worked: `The radius is $${r}$, and $y$ is ${up ? 'never negative' : 'never positive'}. $${r}^2 = ${r * r}$`, diagram: ring(r, { curves: [{ ...SEMI[up ? 'top' : 'bottom'], r }] }) };
        },
        function domainCircle(rng) {
            const r = ri(rng, 2, 11), v = rc(rng, ['x', 'y']);
            return { clue: `State the ${v === 'x' ? 'domain' : 'range'} of the relation $x^2 + y^2 = ${r * r}$.`, ...tex(`-${r} \\le ${v} \\le ${r}`), worked: `The circle has radius $${r}$ and its centre is the origin` };
        },
    ],
    Medium: [
        function throughPoint(rng) {
            const a = signed(rng, 1, 7), b = signed(rng, 1, 7);
            return { clue: `A circle has its centre at the origin and passes through ${pt(a, b)}. Write its equation.`, ...tex(`x^2 + y^2 = ${a * a + b * b}`), worked: `$r^2 = ${br(a)}^2 + ${br(b)}^2 = ${a * a + b * b}$` };
        },
        function semicircleRange(rng) {
            const r = ri(rng, 2, 9), up = rng() < 0.5;
            return { clue: `State the domain and range of $y = ${up ? '' : '-'}\\sqrt{${r * r} - x^2}$.`, ...say(`Domain $-${r} \\le x \\le ${r}$, range $${up ? `0 \\le y \\le ${r}` : `-${r} \\le y \\le 0`}$`), worked: `$${r * r} - x^2 \\ge 0$, so $-${r} \\le x \\le ${r}$. It is the ${up ? 'top' : 'bottom'} half of a circle of radius $${r}$` };
        },
        function missingCoordinate(rng) {
            const [a, b, c] = rc(rng, TRIPLES), s = rng() < 0.5 ? -1 : 1, q = s > 0 ? 'above' : 'below';
            return { clue: `The point $(${a}, k)$ is on the circle $x^2 + y^2 = ${c * c}$, ${q} the $x$-axis. Find $k$.`, ...amount(s * b), worked: `$${a * a} + k^2 = ${c * c}$, so $k^2 = ${b * b}$. The point is ${q} the axis, so $k = ${s * b}$` };
        },
        function halfArea(rng) {
            const r = 2 * ri(rng, 1, 9);
            return { clue: `Find the exact area of the region enclosed by $y = \\sqrt{${r * r} - x^2}$ and the $x$-axis.`, ...tex(`${r * r / 2}\\pi`), worked: `The region is half a circle of radius $${r}$. $\\frac{1}{2} \\times \\pi \\times ${r}^2 = ${r * r / 2}\\pi$` };
        },
        function sidewaysSemicircle(rng) {
            const r = ri(rng, 2, 7), right = rng() < 0.5;
            return { ...mcq(rng, `Which half of the circle $x^2 + y^2 = ${r * r}$ is the graph of $x = ${right ? '' : '-'}\\sqrt{${r * r} - y^2}$?`, [right ? 'The right half' : 'The left half', right ? 'The left half' : 'The right half', 'The top half', 'The bottom half']), worked: `The square root is never negative, so $x ${right ? '\\ge' : '\\le'} 0$` };
        },
        function rearranged(rng) {
            const a = ri(rng, 2, 5), r = ri(rng, 2, 6);
            return { clue: `Find the radius of the circle $${a}x^2 + ${a}y^2 = ${a * r * r}$.`, ...amount(r), worked: `Divide by $${a}$: $x^2 + y^2 = ${r * r}$, so $r = ${r}$` };
        },
    ],
    Hard: [
        function lineAndCircle(rng) {
            const [p, q] = rc(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [1, 7], [7, 1], [2, 4], [1, 3], [2, 6]]), R2 = p * p + q * q, k = q - p;   // y = x + k through (p,q) and (-q,-p)
            return { clue: `Find the points where the line $y = ${lin(1, k)}$ meets the circle $x^2 + y^2 = ${R2}$.`, ...say(`${pt(p, q)} and ${pt(-q, -p)}`), worked: `$x^2 + (${lin(1, k)})^2 = ${R2}$, so $${poly([k * k - R2, 2 * k, 2])} = 0$\n$${factors(2, [p, -q])} = 0$, so $x = ${p}$ or $x = ${-q}$\n$y = ${q}$ or $y = ${-p}$` };
        },
        function tangentCircle(rng) {
            const [a, b, c] = rc(rng, TRIPLES), x = rc(rng, [a, -a]), y = rc(rng, [b, -b]), g = gcd(a, b), s = x < 0 ? -1 : 1;
            return { clue: `Find the equation of the tangent to the circle $x^2 + y^2 = ${c * c}$ at the point ${pt(x, y)}.`, ...tex(`${join(coef(s * x / g, 'x'), coef(s * y / g, 'y'))} = ${s * c * c / g}`), worked: `The radius to the point has gradient $${ratio(y, x)}$\nThe tangent is perpendicular to it, so its gradient is $${ratio(-x, y)}$\n$y ${y < 0 ? '+' : '-'} ${Math.abs(y)} = ${ratio(-x, y)}(x ${x < 0 ? '+' : '-'} ${Math.abs(x)})$, or $${join(coef(s * x / g, 'x'), coef(s * y / g, 'y'))} = ${s * c * c / g}$` };
        },
        function touchLine(rng) {
            const m = rc(rng, [1, 2, 3]), r2 = (m * m + 1) * ri(rng, 1, 4) ** 2, r = Math.sqrt(r2 * (m * m + 1));
            return { clue: `For what values of $k$ is $y = ${lin(m, 0)} + k$ a tangent to the circle $x^2 + y^2 = ${r2}$?`, ...roots([-r, r], 'k'), worked: `$x^2 + (${lin(m, 0)} + k)^2 = ${r2}$ gives $${m * m + 1}x^2 + ${2 * m}kx + k^2 - ${r2} = 0$\nOne solution: $\\Delta = ${4 * m * m}k^2 - ${4 * (m * m + 1)}(k^2 - ${r2}) = 0$\n$4k^2 = ${4 * (m * m + 1) * r2}$, so $k = \\pm ${r}$` };
        },
        function betweenCircles(rng) {
            const r = ri(rng, 2, 5), R = r + ri(rng, 1, 4);
            return { clue: `Find the exact area of the region between the circles $x^2 + y^2 = ${r * r}$ and $x^2 + y^2 = ${R * R}$.`, ...tex(`${R * R - r * r}\\pi`), worked: `The radii are $${r}$ and $${R}$\nThe area is $\\pi \\times ${R * R} - \\pi \\times ${r * r}$\n$${R * R}\\pi - ${r * r}\\pi = ${R * R - r * r}\\pi$` };
        },
        function archHeight(rng) {
            const [a, b, c] = rc(rng, TRIPLES.slice(0, 4).concat([[5, 12, 13]])), what = rcFresh(rng, ['bridge arch', 'tunnel', 'garden arch', 'shed roof'], 'adv arch');
            return { clue: `The curve of a ${what} is $y = \\sqrt{${c * c} - x^2}$, with $x$ and $y$ in metres and the ground at $y = 0$. How high is it at a point $${c - a}$ m in from one side?`, ...amount(b, ' m'), worked: `The arch goes from $x = -${c}$ to $x = ${c}$\n$${c - a}$ m in from the side, $x = ${c} - ${c - a} = ${a}$\n$y = \\sqrt{${c * c} - ${a * a}} = ${b}$` };
        },
        function chordLength(rng) {
            const d = ri(rng, 1, 4), m = ri(rng, 2, 30), r2 = d * d + m;
            return Number.isInteger(Math.sqrt(r2)) ? null : { clue: `The line $y = ${d}$ cuts the circle $x^2 + y^2 = ${r2}$ at $A$ and $B$. Find the exact length of $AB$.`, ...tex(surd(2, m)), worked: `Put $y = ${d}$: $x^2 = ${r2} - ${d * d} = ${m}$\n$x = \\pm\\sqrt{${m}}$\n$AB = 2\\sqrt{${m}}${surd(2, m) === `2\\sqrt{${m}}` ? '' : ` = ${surd(2, m)}`}$` };
        },
    ],
};

// ── Even, odd, composite, piecewise and absolute value ──────────────────────────
const inner = (rng) => rc(rng, [[signed(rng, 1, 6), ri(rng, 1, 4)], [signed(rng, 1, 5), -ri(rng, 1, 3)]]);
const compose = (f, g) => f.reduceRight((acc, k) => { const m = pmul(acc, g); m[0] += k; return m; }, [0]).slice(0, (f.length - 1) * (g.length - 1) + 1);
const abs = (a, b) => `|${lin(a, b)}|`;
export const TYPES = {
    Easy: [
        function evenOddRule(rng) {
            const k = ri(rng, 0, 2), a = ri(rng, 1, 5), b = signed(rng, 1, 6), c = [[b, 0, a, 0, 1], [0, b, 0, a], [0, b, a]][k];
            return { clue: `Is $f(x) = ${poly(c)}$ even, odd or neither?`, ...say(['Even', 'Odd', 'Neither'][k]), worked: `$f(-x) = ${poly(c.map((v, i) => (i % 2 ? -v : v)))}$, which is ${['$f(x)$', '$-f(x)$', 'neither $f(x)$ nor $-f(x)$'][k]}` };
        },
        function absoluteValue(rng) {
            const a = ri(rng, 1, 5), x = -ri(rng, 1, 6), b = ri(rng, 1, 4);
            return { clue: `Evaluate $|${lin(a, b)}|$ when $x = ${x}$.`, ...amount(Math.abs(a * x + b)), worked: `$${a} \\times (${x}) + ${b} = ${a * x + b}$, and $|${a * x + b}| = ${Math.abs(a * x + b)}$` };
        },
        function pieceValue(rng) {
            const k = ri(rng, -1, 3), p = [signed(rng, 1, 5), signed(rng, 1, 4)], q = [signed(rng, 1, 5), 0, 1], x = k + rc(rng, [-2, -1, 0, 1, 2]), low = x < k, c = low ? p : q;
            return { clue: `A function is $f(x) = ${poly(p)}$ for $x < ${k}$ and $f(x) = ${poly(q)}$ for $x \\ge ${k}$. Find $f(${x})$.`, ...amount(at(c, x)), worked: `$${x} ${low ? '<' : '\\ge'} ${k}$, so use the ${low ? 'first' : 'second'} rule: $${put(c, x)} = ${at(c, x)}$` };
        },
        function composeValue(rng) {
            const f = [signed(rng, 1, 6), 0, 1], g = inner(rng), x = ri(rng, 1, 4), u = at(g, x);
            return { clue: `If $f(x) = ${poly(f)}$ and $g(x) = ${poly(g)}$, find $f(g(${x}))$.`, ...amount(at(f, u)), worked: `$g(${x}) = ${u}$, so $f(${u}) = ${put(f, u)} = ${at(f, u)}$` };
        },
        function symmetryGraph(rng) {
            const even = rng() < 0.5, c = even ? rc(rng, [[-3, 0, 1], [3, 0, -0.5], [1, 0, 0.5]]) : rc(rng, [[0, -3, 0, 0.5], [0, 2, 0, -0.5], [0, 0, 0, 0.25]]);
            return { clue: 'Is the function in the graph even or odd? Give a reason.', ...say(even ? 'Even, symmetrical about the $y$-axis' : 'Odd, point symmetry about the origin'), worked: even ? 'The two sides of the $y$-axis are mirror images' : 'A half turn about the origin leaves the graph unchanged', diagram: plane([{ f: 'poly', c }]) };
        },
        function absEquation(rng) {
            const k = ri(rng, 1, 9), h = signed(rng, 1, 6);
            return { clue: `Solve $|${lin(1, -h)}| = ${k}$.`, ...roots([h - k, h + k]), worked: `$${lin(1, -h)} = ${k}$ or $${lin(1, -h)} = -${k}$` };
        },
    ],
    Medium: [
        function composeRule(rng) {
            const quad = rng() < 0.6, f = quad ? [signed(rng, 1, 6), 0, 1] : [signed(rng, 1, 6), ri(rng, 2, 4)], g = [signed(rng, 1, 5), rc(rng, [1, 2, 3])], flip = rng() < 0.4, h = flip ? compose(g, f) : compose(f, g);
            return { clue: `If $f(x) = ${poly(f)}$ and $g(x) = ${poly(g)}$, find $${flip ? 'g(f(x))' : 'f(g(x))'}$ in simplest form.`, ...tex(poly(h)), worked: flip ? `$g(f(x)) = ${join(coef(g[1], `(${poly(f)})`), g[0])} = ${poly(h)}$` : `$f(g(x)) = ${quad ? join(`(${poly(g)})^2`, f[0]) : join(coef(f[1], `(${poly(g)})`), f[0])} = ${poly(h)}$` };
        },
        function absLinear(rng) {
            const a = ri(rng, 2, 5), x1 = ri(rng, -5, 2), x2 = x1 + 2 * ri(rng, 1, 4), b = -a * (x1 + x2) / 2, k = a * (x2 - x1) / 2;
            return !b || !Number.isInteger(b) ? null : { clue: `Solve $${abs(a, b)} = ${k}$.`, ...roots([x1, x2]), worked: `$${lin(a, b)} = ${k}$ gives $x = ${x2}$. $${lin(a, b)} = -${k}$ gives $x = ${x1}$` };
        },
        function absGraph(rng) {
            const a = rc(rng, [1, 2]), h = ri(rng, -3, 3);
            return !h ? null : { clue: `Graph $y = ${abs(a, -a * h)}$ and state its range.`, ...tex('y \\ge 0'), worked: `The graph is a V with its lowest point where $${lin(a, -a * h)} = 0$, at ${pt(h, 0)}. An absolute value is never negative, so $y \\ge 0$`, diagram: plane([], { y: [-2, 7] }), answerDiagram: plane([{ f: 'abs', a, h }], { y: [-2, 7] }) };
        },
        function pieceGraph(rng) {
            const k = ri(rng, -1, 1), m = rc(rng, [-1, 1]), j = ri(rng, 1, 3), y0 = ri(rng, -2, 1), jump = rng() < 0.5, up = jump ? y0 + j : y0;
            return { clue: 'Is the function in the graph continuous? If not, where is it discontinuous?', ...say(jump ? `No, it is discontinuous at $x = ${k}$` : 'Yes, it is continuous'), worked: jump ? `The graph has a break at $x = ${k}$: it can't be drawn there without lifting the pen` : 'The whole graph can be drawn without lifting the pen', diagram: plane([{ f: 'poly', c: [y0 - m * k, m], to: k, ends: [null, jump ? 'open' : null] }, { f: 'poly', c: [up + m * k / 2, -m / 2], from: k, ends: [jump ? 'closed' : null, null] }]) };
        },
        function testSymmetry(rng) {
            const t = rcFresh(rng, [['x^3 - \\frac{1}{x}', -1, '-x^3 + \\frac{1}{x}'], ['\\frac{x^2}{x^2 + 1}', 1, '\\frac{x^2}{x^2 + 1}'], ['\\frac{x}{x^2 - 4}', -1, '-\\frac{x}{x^2 - 4}'], ['\\sqrt{9 - x^2}', 1, '\\sqrt{9 - x^2}'], ['x^2 + |x|', 1, 'x^2 + |x|'], ['x|x|', -1, '-x|x|'], ['x^4 - \\frac{2}{x^2}', 1, 'x^4 - \\frac{2}{x^2}'], ['\\frac{5}{x^3}', -1, '-\\frac{5}{x^3}'], ['x^5 - 4x', -1, '-x^5 + 4x'], ['\\frac{|x|}{x}', -1, '-\\frac{|x|}{x}'], ['3 - 2x^6', 1, '3 - 2x^6'], ['\\frac{x^3}{x^2 + 2}', -1, '-\\frac{x^3}{x^2 + 2}']], 'adv sym');
            return { clue: `Show whether $f(x) = ${t[0]}$ is even or odd.`, ...say(t[1] > 0 ? 'Even' : 'Odd'), worked: `$f(-x) = ${t[2]}$, which is $${t[1] > 0 ? '' : '-'}f(x)$` };
        },
        function missingHalf(rng) {
            const a = ri(rng, 1, 7), y = signed(rng, 1, 9), even = rng() < 0.5;
            return { clue: `$f(x)$ is an ${even ? 'even' : 'odd'} function and $f(${a}) = ${y}$. Find $f(-${a})$.`, ...amount(even ? y : -y), worked: even ? `An even function has $f(-x) = f(x)$, so $f(-${a}) = ${y}$` : `An odd function has $f(-x) = -f(x)$, so $f(-${a}) = ${-y}$` };
        },
    ],
    Hard: [
        function absLine(rng) {
            const a = ri(rng, 2, 4), m = ri(rng, 1, a - 1), x = signed(rng, 1, 5), c = ri(rng, 1, 8), b = m * x + c - a * x, rhs = m * x + c, x2n = -b - c, x2d = a + m, x2 = x2n / x2d;
            return rhs < 0 || !b || !Number.isInteger(x2) || x2 === x || m * x2 + c < 0 ? null : { clue: `Solve $${abs(a, b)} = ${lin(m, c)}$.`, ...roots([Math.min(x, x2), Math.max(x, x2)]), worked: `$${lin(a, b)} = ${lin(m, c)}$ gives $x = ${x}$\n$${lin(a, b)} = -(${lin(m, c)})$ gives $${x2d}x = ${x2n}$, so $x = ${x2}$\nAt both, $${lin(m, c)} \\ge 0$, so both are solutions` };
        },
        function continuousPiece(rng) {
            const k = ri(rng, 1, 3), a = signed(rng, 1, 4), b = signed(rng, 1, 6), p = [b, 0, a], m = signed(rng, 1, 4), c = at(p, k) - m * k;
            return { clue: `$f(x) = ${poly(p)}$ for $x \\le ${k}$ and $f(x) = ${lin(m, 0)} + c$ for $x > ${k}$. Find the value of $c$ that makes $f(x)$ continuous.`, ...amount(c), worked: `The two rules must agree at $x = ${k}$\nFirst rule: $${put(p, k)} = ${at(p, k)}$\n$${m * k} + c = ${at(p, k)}$, so $c = ${c}$` };
        },
        function oddPolynomial(rng) {
            const a = signed(rng, 1, 5), b = signed(rng, 1, 7);
            return { clue: `$f(x) = ax^3 + bx^2 + cx$ is an odd function with $f(1) = ${a + b}$ and $f(2) = ${8 * a + 2 * b}$. Find $a$, $b$ and $c$.`, ...say(`$a = ${a}$, $b = 0$, $c = ${b}$`), worked: `An odd function has only odd powers, so $b = 0$\n$a + c = ${a + b}$ and $8a + 2c = ${8 * a + 2 * b}$\n$6a = ${6 * a}$, so $a = ${a}$ and $c = ${b}$` };
        },
        function decompose(rng) {
            const a = ri(rng, 2, 5), b = signed(rng, 1, 7), k = rc(rng, [3, 4, 5]), c = signed(rng, 1, 6);
            return { clue: `$h(x) = f(g(x)) = (${lin(a, b)})^${k} ${sgn(c)}$ and $g(x) = ${lin(a, b)}$. Find $f(x)$, and the value of $h(x)$ when $g(x) = -1$.`, ...say(`$f(x) = x^${k} ${sgn(c)}$, $${(-1) ** k + c}$`), worked: `$h(x)$ raises $g(x)$ to the power $${k}$, then ${c < 0 ? 'subtracts' : 'adds'} $${Math.abs(c)}$\n$f(x) = x^${k} ${sgn(c)}$\n$(-1)^${k} ${sgn(c)} = ${(-1) ** k + c}$` };
        },
        function composeDomain(rng) {
            const r = ri(rng, 1, 12), b = r * r;
            return { clue: `If $f(x) = \\sqrt{x}$ and $g(x) = x^2 - ${b}$, find $f(g(x))$ and its domain.`, ...say(`$\\sqrt{x^2 - ${b}}$, $x \\le -${r}$ or $x \\ge ${r}$`), worked: `$f(g(x)) = \\sqrt{x^2 - ${b}}$\nNeed $x^2 - ${b} \\ge 0$, so $(x - ${r})(x + ${r}) \\ge 0$\n$x \\le -${r}$ or $x \\ge ${r}$` };
        },
        function absCount(rng) {
            const h = signed(rng, 1, 4), k = ri(rng, 1, 5), m = ri(rng, 1, 3);
            return { clue: `The graphs of $y = ${abs(m, -m * h)}$ and $y = k$ meet at two points, $${2 * k}$ units apart. Find the value of $k$ and the $x$-coordinates of the points.`, ...say(`$k = ${m * k}$, $x = ${h - k}$ and $x = ${h + k}$`), worked: `The V is symmetrical about $x = ${h}$\nThe points are $${k}$ each side: $x = ${h - k}$ and $x = ${h + k}$\n$k = |${join(m * (h + k) || '0', -m * h)}| = ${m * k}$`.replace('|0', '|0 ') };
        },
    ],
};

// ── Modelling and variation ─────────────────────────────────────────────────────
// [first quantity, its letter, second quantity, its letter, power of the second, k range, unit]
const DIRECT = [['The distance a dropped stone falls', 'd', 'the square of the time', 't', 2, [5], 'm'], ['The mass of a cube of metal', 'm', 'the cube of its side length', 's', 3, [2, 3, 8], 'g'], ['The area of a logo', 'A', 'the square of its width', 'w', 2, [2, 3, 4], 'cm²'], ['The power from a wind turbine', 'P', 'the cube of the wind speed', 'v', 3, [2, 4, 5], 'watts'], ['The braking distance of a bike', 'b', 'the square of its speed', 'v', 2, [2, 3], 'cm']];
const INVERSE = [['The time to fill a pool', 't', 'the rate of flow', 'r', [240, 360, 480, 720], 'hours'], ['The number of days to paint a school', 'D', 'the number of painters', 'n', [24, 36, 48, 60], 'days'], ['The pressure of a gas', 'P', 'its volume', 'V', [120, 180, 240, 360], 'kPa'], ['The time for a bus trip', 't', 'the average speed in km/h', 's', [240, 480, 720], 'hours'], ['The length of a rectangle of fixed area', 'l', 'its width', 'w', [48, 60, 72, 96], 'cm']];
export const MODELS = {
    Easy: [
        function directK(rng) {
            const k = ri(rng, 2, 9), x = ri(rng, 2, 8), p = rc(rng, [1, 2]), t = p === 1 ? 'x' : 'x^2';
            return { clue: `$y$ varies directly with $${t}$, and $y = ${k * x ** p}$ when $x = ${x}$. Find the constant of variation.`, ...amount(k), worked: `$y = k${t}$, so $${k * x ** p} = ${x ** p}k$ and $k = ${k}$` };
        },
        function inverseK(rng) {
            const x = ri(rng, 2, 9), y = ri(rng, 2, 12);
            return { clue: `$y$ is inversely proportional to $x$, and $y = ${y}$ when $x = ${x}$. Write the equation for $y$.`, ...tex(`y = \\frac{${x * y}}{x}`), worked: `$y = \\frac{k}{x}$, so $k = ${x} \\times ${y} = ${x * y}$` };
        },
        function useLinear(rng) {
            const f = 5 * ri(rng, 4, 20), m = ri(rng, 2, 15) * 5, who = rcFresh(rng, ['electrician', 'plumber', 'gardener', 'tutor', 'photographer'], 'adv callout');
            return { clue: `The cost of hiring a ${who} is $C = ${m}t + ${f}$, in dollars, for $t$ hours. What does the $${f}$ stand for?`, ...say(`A fixed charge of $\\$${f}$`), worked: `When $t = 0$, $C = ${f}$, so it is paid whatever the time` };
        },
        function whichVariation(rng) {
            const i = ri(rng, 0, 2), k = ri(rng, 2, 6), xs = [1, 2, 3, 6], ys = xs.map(x => [k * x, 6 * k / x, k * x * x][i]);
            return { ...mcq(rng, 'Which rule fits the table?', [`$y = ${[`${k}x`, `\\frac{${6 * k}}{x}`, `${k}x^2`][i]}$`, ...[`$y = ${k}x$`, `$y = \\frac{${6 * k}}{x}$`, `$y = ${k}x^2$`].filter((_, j) => j !== i), `$y = x + ${k}$`]), worked: `When $x = 2$, $y = ${ys[1]}$, and when $x = 3$, $y = ${ys[2]}$. Only this rule gives both`, diagram: table(['x', ...xs.map(String)], [['y', ...ys.map(String)]]) };
        },
        function doubling(rng) {
            const p = rc(rng, [1, 2, 3, -1]), m = rc(rng, [2, 3]), t = { 1: 'x', 2: 'x^2', 3: 'x^3' }[p];
            return { clue: p < 0 ? `$y$ varies inversely with $x$. What happens to $y$ when $x$ is multiplied by $${m}$?` : `$y$ varies directly with $${t}$. What happens to $y$ when $x$ is multiplied by $${m}$?`, ...say(p < 0 ? `It is divided by $${m}$` : `It is multiplied by $${m ** p}$`), worked: p < 0 ? `$\\frac{k}{${m}x}$ is $\\frac{k}{x}$ divided by $${m}$` : `$k(${m}x)${p > 1 ? `^${p}` : ''} = ${m ** p}k${t}$` };
        },
        function restriction(rng) {
            const L = 4 * ri(rng, 4, 15);
            return { clue: `A rectangle has a perimeter of $${L}$ cm and a width of $x$ cm. Write its length in terms of $x$.`, ...tex(`${L / 2} - x`), worked: `Length and width add to half the perimeter: $${L} \\div 2 = ${L / 2}$` };
        },
    ],
    Medium: [
        function directContext(rng) {
            const [a, A, b, B, p, ks, u] = rcFresh(rng, DIRECT, 'adv direct'), k = rc(rng, ks), x = ri(rng, 2, 4), z = x + ri(rng, 1, 4);
            return { clue: `${a}, $${A}$ ${u}, varies directly with ${b}, $${B}$. When $${B} = ${x}$, $${A} = ${k * x ** p}$. Find $${A}$ when $${B} = ${z}$.`, ...amount(k * z ** p, ` ${u}`), worked: `$${A} = k${B}^${p}$ and $${k * x ** p} = k \\times ${x}^${p}$, so $k = ${k}$. $${A} = ${k} \\times ${z}^${p} = ${k * z ** p}$` };
        },
        function inverseContext(rng) {
            const [a, A, b, B, ks, u] = rcFresh(rng, INVERSE, 'adv inverse'), k = rc(rng, ks), d = (A === 't' && B === 's' ? [40, 48, 60, 80] : [2, 3, 4, 5, 6, 8, 10, 12]).filter(v => k % v === 0), x = rc(rng, d), z = rc(rng, d.filter(v => v !== x));
            return { clue: `${a}, $${A}$ ${u}, is inversely proportional to ${b}, $${B}$. When $${B} = ${x}$, $${A} = ${k / x}$. Find $${A}$ when $${B} = ${z}$.`, ...amount(k / z, ` ${u}`), worked: `$${A} = \\frac{k}{${B}}$ and $k = ${x} \\times ${k / x} = ${k}$. $${A} = \\frac{${k}}{${z}} = ${k / z}$` };
        },
        function breakEven(rng) {
            const m = ri(rng, 3, 9), c = ri(rng, 1, m - 1), q = 10 * ri(rng, 3, 15), F = (m - c) * q, what = rcFresh(rng, ['candles', 'mugs', 'badges', 'posters', 'key rings'], 'adv break');
            return { clue: `It costs $\\$${F}$ to set up a stall and $\\$${c}$ to make each of its ${what}, which sell for $\\$${m}$ each. How many must be sold to break even?`, ...amount(q), worked: `$${m}x = ${c === 1 ? '' : c}x + ${F}$, so $${m - c === 1 ? '' : m - c}x = ${F}$ and $x = ${q}$` };
        },
        function areaModel(rng) {
            const P = 4 * ri(rng, 5, 15), s = P / 4;
            return { clue: `$${P}$ m of fencing goes round a rectangular yard of width $x$ m. Write the area in terms of $x$, and find the greatest possible area.`, ...say(`$A = ${P / 2}x - x^2$, $${s * s}$ m²`), worked: `The length is $${P / 2} - x$, so $A = x(${P / 2} - x) = ${P / 2}x - x^2$. The vertex is at $x = ${s}$, where $A = ${s} \\times ${s} = ${s * s}$` };
        },
        function twoPlans(rng) {
            const a = 10 * ri(rng, 1, 4), b = a + 5 * ri(rng, 2, 6), q = ri(rng, 1, 3), d = [1, 5, 10].filter(v => (b - a) % v === 0), e = rc(rng, d), p = q + e, t = (b - a) / e;
            return { clue: `Plan A costs $\\$${a}$ plus $\\$${p}$ per class and plan B costs $\\$${b}$ plus $\\$${q}$ per class. For what numbers of classes, $x$, is plan B cheaper?`, ...tex(`x > ${t}`), worked: `$${b} + ${q === 1 ? '' : q}x < ${a} + ${p}x$, so $${b - a} < ${e === 1 ? '' : e}x$ and $x > ${t}$` };
        },
        function heightModel(rng) {
            const a = rc(rng, [5, 4, 3]), r = ri(rng, 2, 7), h = a * (r / 2) ** 2;
            return { clue: `The height of a ball is $h = ${a * r}t - ${a}t^2$ metres after $t$ seconds. Find its greatest height and the time it is in the air.`, ...say(`$${h}$ m, $${r}$ seconds`), worked: `$h = ${a}t(${r} - t)$, so it lands at $t = ${r}$. The greatest height is at $t = ${r / 2}$: $${a * r} \\times ${r / 2} - ${a} \\times ${r / 2}^2 = ${h}$` };
        },
    ],
    Hard: [
        function profitModel(rng) {
            const p = 2 * ri(rng, 5, 12), N = 10 * ri(rng, 6, 15), d = rc(rng, [2, 5, 10]), x = (N / d - p) / 2, who = pickName(rng);
            return !Number.isInteger(x) || x <= 0 || x > 12 ? null : { clue: `${who} sells $${N}$ tickets at $\\$${p}$ each. Each $\\$1$ rise in price loses $${d}$ sales. Write a model for the income, $\\$I$, after a rise of $\\$x$, and find the price that gives the greatest income.`, ...say(`$I = (${p} + x)(${N} - ${d}x)$, $\\$${p + x}$`), worked: `Price $${p} + x$ and sales $${N} - ${d}x$\nThe income is $0$ at $x = -${p}$ and $x = ${N / d}$\nThe vertex is halfway: $x = \\frac{-${p} + ${N / d}}{2} = ${x}$, so the price is $${p} + ${x} = ${p + x}$` };
        },
        function squareLaw(rng) {
            const m = rc(rng, [2, 3, 4, 5]), I = m * m * ri(rng, 2, 12), what = rcFresh(rng, ['The brightness of a lamp', 'The signal from a transmitter', 'The force between two magnets', 'The sound from a speaker'], 'adv square law');
            return { clue: `${what} is inversely proportional to the square of the distance from it. At $${n(1).slice(1, -1)}$ m it measures $${I}$ units. At what distance does it measure $${I / (m * m)}$ units?`, ...amount(m, ' m'), worked: `$I = \\frac{k}{d^2}$ and $${I} = \\frac{k}{1}$, so $k = ${I}$\n$${I / (m * m)} = \\frac{${I}}{d^2}$, so $d^2 = ${m * m}$\n$d = ${m}$, since a distance is positive` };
        },
        function bridgeArch(rng) {
            const w = 2 * ri(rng, 3, 8), a = rc(rng, [[1, 2], [1, 4]]), h = a[0] * (w / 2) ** 2 / a[1], x = ri(rng, 1, w / 2 - 1), y = a[0] * x * (w - x) / a[1];
            return !Number.isInteger(h) ? null : { clue: `A parabolic arch is $${w}$ m wide at the ground and $${h}$ m high at its centre. How high is it $${x}$ m in from one end?`, ...amount(y, ' m'), worked: `Take one end as the origin: $y = ax(${w} - x)$\nAt $x = ${w / 2}$: $${(w / 2) ** 2}a = ${h}$, so $a = ${ratio(...a)}$\nAt $x = ${x}$: $y = ${ratio(...a)} \\times ${x} \\times ${w - x} = ${y}$` };
        },
        function numbersProduct(rng) {
            const a = ri(rng, 3, 15), b = a + ri(rng, 1, 9), s = a + b, P = a * b;
            return { clue: `Two positive numbers add to $${s}$ and multiply to $${P}$. Use simultaneous equations to find them.`, ...say(`$${a}$ and $${b}$`), worked: `$x + y = ${s}$ and $xy = ${P}$, so $x(${s} - x) = ${P}$\n$x^2 - ${s}x + ${P} = 0$\n$(x - ${a})(x - ${b}) = 0$, so the numbers are $${a}$ and $${b}$` };
        },
        function shareTrip(rng) {
            const k = rc(rng, [240, 360, 480, 600, 720]), x = rc(rng, [4, 5, 6, 8, 10, 12, 15]), y = x + rc(rng, [1, 2, 3, 4, 5]), d = k / x - k / y;
            return k % x || k % y || d < 2 ? null : { clue: `The cost of a $\\$${k}$ boat hire is shared equally by $n$ people. If $${y - x}$ more people join, each pays $\\$${d}$ less. Find $n$.`, ...amount(x), worked: `$\\frac{${k}}{n} - \\frac{${k}}{n + ${y - x}} = ${d}$\nMultiply by $n(n + ${y - x})$: $${k * (y - x)} = ${d}n(n + ${y - x})$\n$n(n + ${y - x}) = ${k * (y - x) / d}$, and $${x} \\times ${y} = ${x * y}$, so $n = ${x}$` };
        },
        function percentChange(rng) {
            const p = rc(rng, [2, 3]), up = rc(rng, [10, 20, 50, 100]), f = 1 + up / 100, r = Math.round((f ** p - 1) * 1000) / 10, [a, b] = rcFresh(rng, [['The mass of a statue', 'its height'], ['The energy of a car', 'its speed'], ['The price of a diamond', 'its mass'], ['The drag on a cyclist', 'the speed']], 'adv pc');
            return { clue: `${a} varies directly with the ${p === 2 ? 'square' : 'cube'} of ${b}. If ${b} increases by $${up}$%, by what percentage does ${a.toLowerCase()} increase?`, ...amount(r, '%'), worked: `The new value of ${b} is $${f}$ times the old one\n$${f}^${p} = ${Math.round(f ** p * 1000) / 1000}$, so the result is $${Math.round(f ** p * 1000) / 1000}$ times as large\nThat is an increase of $${r}$%` };
        },
    ],
};
