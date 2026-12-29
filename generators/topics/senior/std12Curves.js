// generators/topics/senior/std12Curves.js — Year 12 Standard 2, Algebraic relationships (MST-12-S2-01),
// second half: quadratic relationships, and reciprocal relationships with inverse variation.
//   Easy   — read the graph or substitute
//   Medium — the axis of symmetry from the x-intercepts, the constant of variation
//   Hard   — a model in context: its greatest value, the values that make sense, a prediction

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, eq, formula, n, onEdge, say, shown, table, thin } from '../../shared/senior.js';
import { plus, pointAnswer, pt } from '../../shared/lineTex.js';
import { fourChoices } from '../../../core/choices.js';

// ── Quadratics ──────────────────────────────────────────────────────────────────
const co = (v) => (v === 1 ? '' : v === -1 ? '-' : v);
const br = (v) => (v < 0 ? `(${v})` : v);
/** ax² + bx + c in TeX. */
const quad = (a, b, c, x = 'x') => `${co(a)}${x}^2${b ? ` ${b < 0 ? '-' : '+'} ${co(Math.abs(b))}${x}` : ''}${plus(c)}`;
/** A parabola with whole-number x-intercepts p < q and a whole-number vertex (h, k). */
function parabola(rng, { up } = {}) {
    const p = ri(rng, -5, 2), q = p + rc(rng, [2, 4, 6]), a = up === undefined ? rc(rng, [1, -1]) : up ? 1 : -1, h = (p + q) / 2, k = -a * ((q - p) / 2) ** 2;
    return q > 6 ? null : { p, q, a, h, k, b: -a * (p + q), c: a * p * q, at: (x) => a * (x - p) * (x - q) };
}
const poly = (P) => ({ f: 'poly', c: [P.c, P.b, P.a] });
const parabolaGraph = (P, more = {}) => {
    const lo = Math.min(P.p, 0) - 1, hi = Math.max(P.q, 0) + 1, y = P.a > 0 ? [P.k - 1, Math.max(4, Math.min(6, P.c))] : [Math.min(-4, Math.max(-6, P.c)), P.k + 1];
    return { type: 'curves', essential: true, x: [lo, hi], y, xStep: 1, yStep: P.k ** 2 > 60 ? 2 : 1, curves: [poly(P)], ...more };
};
// Things thrown or launched: h = -5t² + vt or with a start height
const ARCS = ['A ball is thrown', 'A stone is flicked', 'A toy rocket is fired', 'A jet of water rises', 'A basketball is thrown'];
const QUADRATIC = {
    Easy: [
        function readVertex(rng) {
            const P = parabola(rng);
            return P && { clue: 'Write the coordinates of the vertex of this parabola.', ...pointAnswer(P.h, P.k), worked: `The vertex is the ${P.a > 0 ? 'lowest' : 'highest'} point: ${pt(P.h, P.k)}`, diagram: parabolaGraph(P) };
        },
        function readIntercepts(rng) {
            const P = parabola(rng);
            return P && { clue: 'What are the x-intercepts of this parabola?', answer: `${P.p}, ${P.q}`, answerDisplay: `$${P.p}$ and $${P.q}$`, worked: `The graph crosses the x-axis at $${P.p}$ and at $${P.q}$`, diagram: parabolaGraph(P) };
        },
        function maxOrMin(rng) {
            const P = parabola(rng), a = rc(rng, [-3, -2, -1, 1, 2, 3]);
            return P && { clue: `Does the graph of $y = ${quad(a, ri(rng, 1, 6), ri(rng, -8, 8))}$ have a maximum or a minimum?`, ...say(a > 0 ? 'A minimum' : 'A maximum'), worked: `The number in front of $x^2$ is ${a > 0 ? 'positive, so the parabola opens upwards' : 'negative, so the parabola opens downwards'}` };
        },
        function substitute(rng) {
            const a = rc(rng, [-2, -1, 1, 2, 3]), b = ri(rng, -6, 6), c = ri(rng, -9, 9), x = ri(rng, -4, 5), v = a * x * x + b * x + c;
            return b && c && x ? { clue: `Find $y$ when $x = ${x}$ for $y = ${quad(a, b, c)}$.`, ...amount(v), worked: `$${a} \\times ${br(x)}^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)} \\times ${br(x)}${plus(c)} = ${v}$` } : null;
        },
        function yIntercept(rng) {
            const a = rc(rng, [-3, -1, 1, 2, 4]), b = ri(rng, -8, 8), c = rc(rng, [-1, 1]) * ri(rng, 1, 12);
            return b ? { clue: `Where does the graph of $y = ${quad(a, b, c)}$ cross the y-axis?`, ...pointAnswer(0, c), worked: `When $x = 0$, only the last term is left: $y = ${c}$` } : null;
        },
        function axisFromGraph(rng) {
            const P = parabola(rng);
            return P && { clue: 'What is the equation of the axis of symmetry of this parabola?', ...formula(`x = ${P.h}`), worked: `The axis is the vertical line through the vertex ${pt(P.h, P.k)}`, diagram: parabolaGraph(P) };
        },
    ],
    Medium: [
        function axisFromIntercepts(rng) {
            const p = ri(rng, -8, 5), q = p + ri(rng, 3, 13), h = (p + q) / 2;
            return { clue: `A parabola crosses the x-axis at $x = ${p}$ and $x = ${q}$. Find the equation of its axis of symmetry.`, ...formula(`x = ${h}`), worked: `The axis is halfway between the x-intercepts: $\\frac{${p} + ${br(q)}}{2} = ${h}$` };
        },
        function vertexFromIntercepts(rng) {
            const P = parabola(rng);
            return P && P.b && P.c ? { clue: `The graph of $y = ${quad(P.a, P.b, P.c)}$ crosses the x-axis at $${P.p}$ and $${P.q}$. Find its vertex.`, ...pointAnswer(P.h, P.k), worked: `Axis: $x = \\frac{${P.p} + ${br(P.q)}}{2} = ${P.h}$. When $x = ${P.h}$, $y = ${P.a} \\times ${br(P.h)}^2 ${P.b < 0 ? '-' : '+'} ${Math.abs(P.b)} \\times ${br(P.h)}${plus(P.c)} = ${P.k}$` } : null;
        },
        function otherIntercept(rng) {
            const h = ri(rng, -4, 6), d = ri(rng, 1, 7), left = rng() < 0.5, a = left ? h - d : h + d, b = left ? h + d : h - d;
            return { clue: `A parabola has the axis of symmetry $x = ${h}$ and crosses the x-axis at $x = ${a}$. Where else does it cross the x-axis?`, ...formula(`x = ${b}`), worked: `$${a}$ is $${d}$ to the ${left ? 'left' : 'right'} of $${h}$. The other point is $${d}$ to the ${left ? 'right' : 'left'}: $${h} ${left ? '+' : '-'} ${d} = ${b}$` };
        },
        function drawIt(rng) {
            const P = parabola(rng);
            return P && P.b && P.c && P.q - P.p <= 4 ? { clue: `Draw the graph of $y = ${quad(P.a, P.b, P.c)}$. Write its vertex.`, ...pointAnswer(P.h, P.k), worked: `It crosses the x-axis at $${P.p}$ and $${P.q}$, so its axis is $x = ${P.h}$. The vertex is ${pt(P.h, P.k)}`, diagram: { ...parabolaGraph(P), curves: [] }, answerDiagram: parabolaGraph(P, { points: [{ on: 0, x: P.h, label: 'coords' }] }) } : null;
        },
        function completeTable(rng) {
            const a = rc(rng, [1, 2, -1]), b = ri(rng, -4, 4), c = ri(rng, -5, 6), xs = [-2, -1, 0, 1, 2], i = ri(rng, 0, 4), f = (x) => a * x * x + b * x + c;
            return b && xs[i] ? { clue: `Find the missing value for $y = ${quad(a, b, c)}$.`, ...amount(f(xs[i])), worked: `When $x = ${xs[i]}$, $y = ${a} \\times ${br(xs[i])}^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)} \\times ${br(xs[i])}${plus(c)} = ${f(xs[i])}$`, diagram: table(['x', ...xs], [['y', ...xs.map((x, j) => (j === i ? '?' : f(x)))]]) } : null;
        },
        function matchGraph(rng) {
            const P = parabola(rng);
            if (!P || !P.b || !P.c) return null;
            const opts = [[P.a, P.b, P.c], [-P.a, -P.b, -P.c], [P.a, -P.b, P.c], [-P.a, P.b, P.c]].map(o => `$y = ${quad(...o)}$`);
            return new Set(opts).size < 4 ? null : { ...mcq(rng, 'Which equation matches this parabola?', opts), worked: `It opens ${P.a > 0 ? 'upwards' : 'downwards'}, and when $x = ${P.p}$ the first equation gives $y = 0$`.replace('the first equation gives', 'only this equation gives'), diagram: parabolaGraph(P) };
        },
        function heightAt(rng) {
            const v = 5 * ri(rng, 3, 8), t = ri(rng, 1, Math.floor(v / 5) - 1), h = v * t - 5 * t * t;
            return { clue: `${rcFresh(rng, ARCS, 's12 arcs')} into the air. Its height after $t$ seconds is $h = ${v}t - 5t^2$ metres. Find its height after ${n(t)} second${t === 1 ? '' : 's'}.`, ...amount(h, ' m'), worked: `$${v} \\times ${t} - 5 \\times ${t}^2 = ${h}$` };
        },
    ],
    Hard: [
        function greatestHeight(rng) {
            const v = 10 * ri(rng, 2, 6), T = v / 5, t = T / 2, h = v * t - 5 * t * t;
            return { clue: `${rcFresh(rng, ARCS, 's12 arcs')} into the air. Its height is $h = ${v}t - 5t^2$ metres after $t$ seconds, and it lands when $t = ${T}$. Find its greatest height.`, ...amount(h, ' m'), worked: `The height is $0$ when $t = 0$ and $t = ${T}$\nThe vertex is halfway: $\\frac{0 + ${T}}{2} = ${t}$\n$h = ${v} \\times ${t} - 5 \\times ${t}^2 = ${h}$` };
        },
        function greatestArea(rng) {
            const P = 4 * ri(rng, 5, 25), s = P / 2, x = s / 2;
            return { clue: `A rectangular pen uses ${n(P)} m of fencing. If one side is $x$ metres, its area is $A = x(${s} - x)$. Find the greatest possible area.`, ...amount(x * x, ' m²'), worked: `$A = 0$ when $x = 0$ and $x = ${s}$\nThe greatest area is halfway: $x = \\frac{${s}}{2} = ${x}$\n$A = ${x} \\times (${s} - ${x}) = ${thin(x * x)}$` };
        },
        function wallPen(rng) {
            const P = 4 * ri(rng, 5, 25), x = P / 4;
            return { clue: `A farmer uses ${n(P)} m of fencing for three sides of a rectangular yard. A wall is the fourth side. If the two equal sides are $x$ metres, $A = x(${P} - 2x)$. Find the greatest area.`, ...amount(x * (P - 2 * x), ' m²'), worked: `$A = 0$ when $x = 0$ and when $${P} - 2x = 0$, at $x = ${P / 2}$\nHalfway is $x = ${x}$\n$A = ${x} \\times (${P} - 2 \\times ${x}) = ${thin(x * (P - 2 * x))}$` };
        },
        function bestPrice(rng) {
            const p0 = ri(rng, 6, 15) * 2, k = rc(rng, [2, 4, 5, 10, 20]), x = p0 / 2, R = k * x * (p0 - x);
            return { clue: `A shop sells $${k}(${p0} - p)$ items a day at a price of $p$ dollars, so its income is $I = ${k}p(${p0} - p)$. Which price gives the greatest income, and what is that income?`, ...say(`${cash(x)}, giving ${cash(R)}`), worked: `$I = 0$ when $p = 0$ and $p = ${p0}$\nThe greatest income is halfway, at $p = ${x}$\n$I = ${k} \\times ${x} \\times (${p0} - ${x}) = ${thin(R)}$` };
        },
        function domain(rng) {
            const v = 5 * ri(rng, 3, 9), T = v / 5;
            return { ...mcq(rng, `The height of a ball is modelled by $h = ${v}t - 5t^2$ metres after $t$ seconds. For which values of $t$ does the model make sense?`, [`$0 \\le t \\le ${T}$`, `$t \\ge ${T}$`, `$t \\le 0$`, 'All values of $t$']), worked: `$h = 0$ when $t = 0$ and $t = ${T}$\nBefore $0$ the ball has not been thrown, and after $${T}$ the height would be negative` };
        },
        function equationFromGraph(rng) {
            const P = parabola(rng), f = (r) => (r === 0 ? 'x' : `(x ${r > 0 ? '-' : '+'} ${Math.abs(r)})`);
            if (!P || !P.p || !P.q) return null;
            const e = (a, p, q) => `$y = ${a < 0 ? '-' : ''}${f(p)}${f(q)}$`, o = [e(P.a, P.p, P.q), e(P.a, -P.p, -P.q), e(-P.a, P.p, P.q), e(-P.a, -P.p, -P.q)];
            return P.p === -P.q ? null : { ...mcq(rng, 'Which equation matches this parabola?', o), worked: `The x-intercepts are $${P.p}$ and $${P.q}$, so the factors are $${f(P.p)}$ and $${f(P.q)}$\nThe parabola opens ${P.a > 0 ? 'upwards, so the sign in front is positive' : 'downwards, so the sign in front is negative'}`, diagram: parabolaGraph(P) };
        },
        function timeAbove(rng) {
            const v = 5 * ri(rng, 4, 9), T = v / 5, a = ri(rng, 1, Math.ceil(T / 2) - 1), h = v * a - 5 * a * a, b = T - a;
            return a >= b ? null : { clue: `The height of a ball is $h = ${v}t - 5t^2$ metres after $t$ seconds. It is ${n(h)} m high at $t = ${a}$ on the way up. By symmetry, find when it is next at this height.`, ...say(`$t = ${b}$`), worked: `The ball lands when $${v}t - 5t^2 = 0$, at $t = ${T}$\nThe axis is $t = ${T / 2}$\nThe time is as far after the axis as $${a}$ is before it: $${T} - ${a} = ${b}$` };
        },
    ],
};

// ── Reciprocal relationships ────────────────────────────────────────────────────
// y = k/x: [y, x, letters, unit of y, k from factors]
const SHARES = [
    { of: 'The time $t$, in hours, for a trip varies inversely with the speed $s$, in km/h', y: 't', x: 's', unit: ' hours', k: [240, 360, 480, 600, 720], xs: [40, 60, 80, 90, 120], ask: (x) => `a speed of ${n(x)} km/h` },
    { of: 'The cost $C$, in dollars, for each person varies inversely with the number of people $p$ who share a bus', y: 'C', x: 'p', unit: '$', k: [480, 600, 720, 960], xs: [10, 12, 15, 20, 24, 30, 40], ask: (x) => `${n(x)} people` },
    { of: 'The number of days $d$ to paint a school varies inversely with the number of painters $p$', y: 'd', x: 'p', unit: ' days', k: [24, 36, 48, 60, 72], xs: [2, 3, 4, 6, 8, 12], ask: (x) => `${n(x)} painters` },
    { of: 'The length $l$, in metres, of a garden bed with a fixed area varies inversely with its width $w$, in metres', y: 'l', x: 'w', unit: ' m', k: [24, 36, 48, 60, 72], xs: [2, 3, 4, 6, 8], ask: (x) => `a width of ${n(x)} m` },
    { of: 'The time $t$, in minutes, to fill a tank varies inversely with the flow rate $r$, in litres per minute', y: 't', x: 'r', unit: ' minutes', k: [360, 480, 600, 900, 1200], xs: [10, 12, 15, 20, 30, 40], ask: (x) => `a flow rate of ${n(x)} L/min` },
    { of: 'The number of days $d$ that a bag of feed lasts varies inversely with the number of hens $h$', y: 'd', x: 'h', unit: ' days', k: [60, 120, 180, 240], xs: [4, 5, 6, 10, 12, 15], ask: (x) => `${n(x)} hens` },
];
const valueIn = (S, v) => (S.unit === '$' ? cashAnswer(v) : amount(v, S.unit));
function share(rng, key) {
    const S = rcFresh(rng, SHARES, `s12 share ${key}`), k = rc(rng, S.k), ok = shuffled(rng, S.xs.filter(x => Number.isInteger(k / x) && k / x > 1));
    return ok.length < 2 ? null : { ...S, k, a: ok[0], b: ok[1], at: (x) => k / x };
}
const law = (S, k = S.k) => `${S.y} = \\frac{${k}}{${S.x}}`;
const hyper = (k, to, more = {}) => ({ type: 'curves', essential: true, x: [0, to], y: [0, to], xStep: to / 6 >= 2 ? 2 : 1, yStep: to / 6 >= 2 ? 2 : 1, curves: [{ f: 'recip', a: k, from: k / to }], ...more });
const RECIPROCAL = {
    Easy: [
        function substitute(rng) {
            const k = rc(rng, [12, 18, 24, 30, 36, 40, 48, 60, 72, 100]), x = rc(rng, [2, 3, 4, 5, 6, 8, 10, 12].filter(v => k % v === 0));
            return { clue: `Find $y$ when $x = ${x}$ for $y = \\frac{${k}}{x}$.`, ...amount(k / x), worked: `$\\frac{${k}}{${x}} = ${k / x}$` };
        },
        function readGraph(rng) {
            const k = rc(rng, [6, 8, 12]), x = rc(rng, [2, 3, 4, 6].filter(v => k % v === 0 && k / v > 1));
            return { clue: `The graph shows $y = \\frac{k}{x}$. Read $y$ when $x = ${x}$.`, ...amount(k / x), worked: `Go up from $x = ${x}$ to the curve, then across to $y = ${k / x}$`, diagram: hyper(k, k === 12 ? 12 : 8) };
        },
        function useModel(rng) {
            const S = share(rng, 'use');
            return S && { clue: `${S.of}. The model is $${law(S)}$. Find $${S.y}$ for ${S.ask(S.a)}.`, ...valueIn(S, S.at(S.a)), worked: `$${S.y} = \\frac{${S.k}}{${S.a}} = ${S.at(S.a)}$` };
        },
        function direction(rng) {
            const S = share(rng, 'dir');
            return S && { clue: `${S.of}. What happens to $${S.y}$ when $${S.x}$ increases?`, ...say('It decreases'), worked: `In inverse variation, one quantity goes down as the other goes up` };
        },
        function doubled(rng) {
            const S = share(rng, 'dbl'), k = rc(rng, [2, 3, 4]), w = { 2: 'halved', 3: 'divided by $3$', 4: 'divided by $4$' }[k];
            return S && { clue: `${S.of}. What happens to $${S.y}$ when $${S.x}$ is multiplied by ${n(k)}?`, ...say(`It is ${w}`), worked: `$${S.x}$ is on the bottom of the fraction, so $${S.y}$ is divided by $${k}$` };
        },
        function namesGraph(rng) {
            const k = rc(rng, [6, 8, 10, 12, 16]);
            return { ...mcq(rng, `What is the name of the graph of $y = \\frac{${k}}{x}$?`, ['Hyperbola', 'Parabola', 'Straight line', 'Exponential curve']), worked: 'A reciprocal relationship $y = \\frac{k}{x}$ has a graph called a hyperbola' };
        },
    ],
    Medium: [
        function findK(rng) {
            const S = share(rng, 'k');
            return S && { clue: `${S.of}. When $${S.x} = ${S.a}$, $${S.y} = ${S.at(S.a)}$. Find the constant of variation.`, ...amount(S.k), worked: `$${S.y} = \\frac{k}{${S.x}}$, so $k = ${S.at(S.a)} \\times ${S.a} = ${S.k}$` };
        },
        function writeEquation(rng) {
            const S = share(rng, 'eq');
            return S && { clue: `${S.of}. When $${S.x} = ${S.a}$, $${S.y} = ${S.at(S.a)}$. Write an equation for $${S.y}$.`, ...formula(law(S)), worked: `$k = ${S.at(S.a)} \\times ${S.a} = ${S.k}$, so $${law(S)}$` };
        },
        function tableValue(rng) {
            const k = rc(rng, [24, 36, 48, 60, 120]), xs = [1, 2, 3, 4, 6], i = ri(rng, 1, 4);
            return { clue: 'The table shows inverse variation. Find the missing value.', ...amount(k / xs[i]), worked: `$x \\times y$ is always $1 \\times ${k} = ${k}$. $\\frac{${k}}{${xs[i]}} = ${k / xs[i]}$`, diagram: table(['x', ...xs], [['y', ...xs.map((x, j) => (j === i ? '?' : k / x))]]) };
        },
        function isInverse(rng) {
            const k = rc(rng, [24, 36, 48, 60]), xs = [2, 3, 4, 6], yes = rng() < 0.5, fall = rc(rng, [1, 2, 3]), ys = xs.map((x, i) => (yes ? k / x : k / 2 - i * fall));
            return { clue: 'Does this table show inverse variation?', ...say(yes ? 'Yes' : 'No'), worked: yes ? `$x \\times y = ${k}$ in every column` : `$2 \\times ${ys[0]} = ${2 * ys[0]}$ but $3 \\times ${ys[1]} = ${3 * ys[1]}$, so $x \\times y$ is not constant`, diagram: table(['x', ...xs], [['y', ...ys]]) };
        },
        function matchGraph(rng) {
            const k = rc(rng, [6, 8]), base = { type: 'curves', essential: true, x: [0, 8], y: [0, 8], xStep: 2, yStep: 2 }, right = { ...base, curves: [{ f: 'recip', a: k, from: k / 8 }] };
            const { diagram, answer } = fourChoices(rng, right, [{ ...base, curves: [{ f: 'poly', c: [k, -1], to: k }] }, { ...base, curves: [{ f: 'poly', c: [0, 1] }] }, { ...base, curves: [{ f: 'poly', c: [0, 0, 0.12] }] }]);
            return { clue: `Which graph shows $y = \\frac{${k}}{x}$ for positive values of $x$?`, ...say(answer), worked: `As $x$ increases, $y$ falls quickly at first and then slowly, and the curve never meets an axis`, diagram };
        },
        function whichInverse(rng) {
            const wrong = shuffled(rng, ['The cost of petrol and the number of litres', 'The pay of a worker and the hours worked', 'The distance walked and the time taken at a steady speed', 'The mass of a pile of bricks and the number of bricks']), right = rcFresh(rng, ['The time for a trip and the average speed', 'The cost for each person and the number sharing a taxi', 'The number of days a job takes and the number of workers', 'The width and the length of a rectangle with an area of $60$ cm²'], 's12 inv');
            return { ...mcq(rng, 'Which pair of quantities varies inversely?', [right, ...wrong.slice(0, 3)]), worked: 'As one goes up, the other goes down, and their product stays the same' };
        },
    ],
    Hard: [
        function predict(rng) {
            const S = share(rng, 'pred');
            return S && { clue: `${S.of}. When $${S.x} = ${S.a}$, $${S.y} = ${S.at(S.a)}$. Find $${S.y}$ for ${S.ask(S.b)}.`, ...valueIn(S, S.at(S.b)), worked: `$${S.y} = \\frac{k}{${S.x}}$\n$k = ${S.at(S.a)} \\times ${S.a} = ${S.k}$\n$${S.y} = \\frac{${S.k}}{${S.b}} = ${S.at(S.b)}$` };
        },
        function backwards(rng) {
            const S = share(rng, 'back');
            return S && { clue: `${S.of}. When $${S.x} = ${S.a}$, $${S.y} = ${S.at(S.a)}$. What value of $${S.x}$ gives $${S.y} = ${S.at(S.b)}$?`, ...amount(S.b), worked: `$k = ${S.at(S.a)} \\times ${S.a} = ${S.k}$\n$${S.at(S.b)} = \\frac{${S.k}}{${S.x}}$\n$${S.x} = \\frac{${S.k}}{${S.at(S.b)}} = ${S.b}$` };
        },
        function timeSaved(rng) {
            const d = rc(rng, [180, 240, 300, 360, 420, 480]), [a, b] = rc(rng, [[60, 80], [80, 100], [90, 100], [60, 90], [75, 100]]), t = (d / a - d / b) * 60;
            return Number.isInteger(round(t, 6)) && t >= 5 && [d / a, d / b].every(v => v === round(v, 2)) ? { clue: `The time for a trip varies inversely with the average speed. At ${n(a)} km/h it takes ${n(round(d / a, 3))} hours. How many minutes are saved by averaging ${n(b)} km/h?`, ...amount(round(t, 6), ' minutes'), worked: `$k = ${round(d / a, 3)} \\times ${a} = ${d}$\nAt $${b}$ km/h: $\\frac{${d}}{${b}} = ${round(d / b, 3)}$ hours\n$(${round(d / a, 3)} - ${round(d / b, 3)}) \\times 60 = ${round(t, 6)}$` } : null;
        },
        function limitation(rng) {
            const c = rcFresh(rng, [['The number of days to build a wall is modelled by $d = \\frac{60}{w}$, where $w$ is the number of workers.', 'With very many workers, they would get in each other\'s way', ['The model gives a negative time', 'The time increases with more workers', 'The model is a straight line']], ['The time for a trip is modelled by $t = \\frac{300}{s}$, where $s$ is the speed in km/h.', 'Speeds above the speed limit are not allowed', ['The time increases as the speed increases', 'The model gives a negative time', 'The model is a parabola']], ['The cost for each person to hire a bus is modelled by $C = \\frac{800}{p}$, where $p$ is the number of people.', 'The bus holds only a certain number of people', ['The cost goes up when more people come', 'The model is a straight line', 'The cost can be negative']]], 's12 recip limit');
            return { ...mcq(rng, `${c[0]} Which is a limitation of this model?`, [c[1], ...c[2]]), worked: `${c[1]}\nSo the model does not work for every value of the variable` };
        },
        function roundedAnswer(rng) {
            const S = share(rng, 'round'), b = S && S.a + ri(rng, 1, 7), v = S && S.k / b;
            return !S || Number.isInteger(round(v, 6)) || onEdge(v, 1) ? null : { clue: `${S.of}. When $${S.x} = ${S.a}$, $${S.y} = ${S.at(S.a)}$. Find $${S.y}$ when $${S.x} = ${b}$, to 1 decimal place.`, answer: v.toFixed(1), answerDisplay: `$${v.toFixed(1)}$`, worked: `$k = ${S.at(S.a)} \\times ${S.a} = ${S.k}$\n$${law(S)}$\n$\\frac{${S.k}}{${b}} ${eq(v, round(v, 1))} ${shown(v, 1)}$` };
        },
        function neverZero(rng) {
            const k = rc(rng, [12, 24, 36, 60]), who = pickName(rng);
            return { ...mcq(rng, `${who} says that the graph of $y = \\frac{${k}}{x}$ reaches the x-axis if $x$ is large enough. Why is this wrong?`, [`$${k}$ divided by any number is never $0$`, 'The graph crosses the x-axis at $0$', `The graph stops at $x = ${k}$`, 'The graph is a straight line']), worked: `When $x = ${100 * k}$, $y = \\frac{${k}}{${thin(100 * k)}} = 0.01$\n$y$ gets closer and closer to $0$, but it never equals $0$` };
        },
        function fromGraph(rng) {
            const [k, x, X] = rc(rng, [[12, 3, 24], [12, 4, 30], [12, 2, 48], [8, 2, 16], [8, 4, 32], [6, 2, 12], [6, 3, 24], [12, 6, 60]]);
            return { clue: `The graph shows $y = \\frac{k}{x}$. Use the point where $x = ${x}$ to find $k$, then find $y$ when $x = ${X}$.`, ...amount(k / X), worked: `When $x = ${x}$, $y = ${k / x}$\n$k = ${x} \\times ${k / x} = ${k}$\n$y = \\frac{${k}}{${X}} = ${k / X}$`, diagram: hyper(k, k === 12 ? 12 : 8) };
        },
    ],
};

export const CURVES_2 = { quadratic: QUADRATIC, reciprocal: RECIPROCAL };
