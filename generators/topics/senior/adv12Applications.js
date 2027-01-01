// generators/topics/senior/adv12Applications.js — Year 12 Advanced, Applications of calculus (MAV-12-06).
//   Easy   — one fact about concavity, one rate, one derivative of a displacement
//   Medium — a nature, an optimum with the function given, a constant to find
//   Hard   — build the function first, sketch with every feature, work from acceleration to displacement

import { mcq, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, eq, n, onEdge, say, thin } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { at, coef, dpoly, factors, ipoly, lin, poly, put, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const pt = (x, y) => `$(${x}, ${y})$`;
const plane = (curves, x, y, more = {}) => ({ type: 'curves', essential: true, x, y, W: 176, H: 132, curves, ...more });
/** x³ with stationary points at r and s (r + s even), scaled by k, and constant d. */
const cubic = (r, s, k = 1, d = 0) => [d, 3 * k * r * s, -3 * k * (r + s) / 2, k];

// ── Curve sketching with concavity ──────────────────────────────────────────────
export const CONCAVITY = {
    Easy: [
        function secondSign(rng) {
            const x = signed(rng, 1, 6), m = signed(rng, 1, 9);
            return { clue: `$f''(${x}) = ${m}$. Is the curve $y = f(x)$ concave up or concave down at $x = ${x}$?`, ...say(m > 0 ? 'Concave up' : 'Concave down'), worked: `$f''(${x})$ is ${m > 0 ? 'positive, so the gradient is increasing' : 'negative, so the gradient is decreasing'} there` };
        },
        function secondOfPolynomial(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 9), signed(rng, 1, 6), signed(rng, 1, 4)], d = dpoly(c);
            return { clue: `Find $\\frac{d^2y}{dx^2}$ for $y = ${poly(c)}$.`, ...tex(poly(dpoly(d))), worked: `$\\frac{dy}{dx} = ${poly(d)}$. Differentiate again: $${poly(dpoly(d))}$` };
        },
        function whichNature(rng) {
            const x = signed(rng, 1, 6), m = signed(rng, 1, 9), max = m < 0;
            return { clue: `$f'(${x}) = 0$ and $f''(${x}) = ${m}$. What kind of stationary point is at $x = ${x}$?`, ...say(`Local ${max ? 'maximum' : 'minimum'}`), worked: `The curve is level at $x = ${x}$ and concave ${max ? 'down' : 'up'}, so it is a local ${max ? 'maximum' : 'minimum'}` };
        },
        function readConcavity(rng) {
            const h = ri(rng, -2, 2), k = rc(rng, [0.25, 0.5, -0.25]), up = rng() < 0.5, c = cubic(h - 2, h + 2, k), v = at(c, h), C = [-v, ...c.slice(1)];
            return { clue: `The graph shows a cubic $y = f(x)$ with a point of inflection at $x = ${h}$. For what values of $x$ is it concave ${up ? 'up' : 'down'}?`, ...tex(`x ${up === k > 0 ? '>' : '<'} ${h}`), worked: `The curve bends ${up ? 'upwards, like a cup,' : 'downwards, like a cap,'} on the ${up === k > 0 ? 'right' : 'left'} of $x = ${h}$`, diagram: plane([{ f: 'poly', c: C }], [h - 5, h + 5], [-10, 10], { xStep: 1, points: [{ on: 0, x: h }] }) };
        },
        function constantConcavity(rng) {
            const a = signed(rng, 1, 7), b = signed(rng, 1, 9), c = signed(rng, 1, 9);
            return { clue: `Use the second derivative to show whether $y = ${poly([c, b, a])}$ is always concave up or always concave down.`, ...say(`Always concave ${a > 0 ? 'up' : 'down'}`), worked: `$\\frac{dy}{dx} = ${lin(2 * a, b)}$ and $\\frac{d^2y}{dx^2} = ${2 * a}$, which is ${a > 0 ? 'positive' : 'negative'} for every $x$` };
        },
        function signTable(rng) {
            const [f1, f2, a, w] = rcFresh(rng, [['>', '>', 'Increasing and concave up', 'rises and gets steeper'], ['>', '<', 'Increasing and concave down', 'rises and levels off'], ['<', '>', 'Decreasing and concave up', 'falls and levels off'], ['<', '<', 'Decreasing and concave down', 'falls and gets steeper']], 'adv12 sign table');
            return { ...mcq(rng, `On an interval, $f'(x) ${f1} 0$ and $f''(x) ${f2} 0$. Which describes $y = f(x)$ there?`, [a, ...['Increasing and concave up', 'Increasing and concave down', 'Decreasing and concave up', 'Decreasing and concave down'].filter(t => t !== a)]), worked: `The first derivative gives the direction and the second gives the bend. This curve ${w}` };
        },
    ],
    Medium: [
        function inflectionCubic(rng) {
            const h = signed(rng, 1, 4), a = rc(rng, [1, 2, -1]), c = [signed(rng, 1, 9), signed(rng, 1, 9), -3 * a * h, a], d2 = dpoly(dpoly(c));
            return { clue: `Find the point of inflection of $y = ${poly(c)}$.`, answer: `(${h},${at(c, h)})`, answerDisplay: pt(h, at(c, h)), worked: `$\\frac{d^2y}{dx^2} = ${poly(d2)}$, which is $0$ at $x = ${h}$ and changes sign there. $y = ${put(c, h)} = ${at(c, h)}$` };
        },
        function naturesCubic(rng) {
            const r = ri(rng, -4, 1), s = r + 2 * ri(rng, 1, 2), c = cubic(r, s, 1, signed(rng, 1, 6)), d2 = dpoly(dpoly(c));
            return !c[1] || !c[2] ? null : { clue: `$y = ${poly(c)}$ is stationary at $x = ${r}$ and $x = ${s}$. Use the second derivative to decide the nature of each point.`, ...say(`Maximum at $x = ${r}$, minimum at $x = ${s}$`), worked: `$\\frac{d^2y}{dx^2} = ${poly(d2)}$. At $x = ${r}$ it is $${at(d2, r)}$, which is negative. At $x = ${s}$ it is $${at(d2, s)}$, which is positive` };
        },
        function concaveWhere(rng) {
            const h = signed(rng, 1, 4), a = rc(rng, [1, 2, -1, -2]), c = [signed(rng, 1, 9), signed(rng, 1, 9), -3 * a * h, a], up = rng() < 0.5, d2 = dpoly(dpoly(c));
            return { clue: `Where is the curve $y = ${poly(c)}$ concave ${up ? 'up' : 'down'}?`, ...tex(`x ${up === a > 0 ? '>' : '<'} ${h}`), worked: `$\\frac{d^2y}{dx^2} = ${poly(d2)}$. This is ${up ? 'positive' : 'negative'} when $x ${up === a > 0 ? '>' : '<'} ${h}$` };
        },
        function matchSecond(rng) {
            const k = rc(rng, [0.25, -0.25]), g = (c) => ({ type: 'curves', essential: true, x: [-5, 5], y: [-5, 5], xStep: 1, yStep: 1, W: 100, H: 72, numbers: false, grid: false, curves: [{ f: 'poly', c }] }), o = fourChoices(rng, g([0, k * 4]), [g([0, -k * 4]), g([-2, 0, k * 2]), g([2, 0, -k * 2])]);
            return { clue: `$y = f(x)$ is a cubic with a point of inflection at the origin. It is concave ${k > 0 ? 'down for $x < 0$ and concave up for $x > 0$' : 'up for $x < 0$ and concave down for $x > 0$'}. Which sketch could show $y = f''(x)$?`, answer: o.answer, answerDisplay: o.answer, worked: `$f''(x)$ is ${k > 0 ? 'negative and then positive' : 'positive and then negative'}, and it is $0$ at the origin. For a cubic it is a straight line`, diagram: o.diagram };
        },
        function smoothJoin(rng) {
            const a = signed(rng, 1, 3), x = ri(rng, 1, 4), b = signed(rng, 1, 6), ok = rng() < 0.5, m = ok ? 2 * a * x : 2 * a * x + rc(rng, [-2, -1, 1, 2]), k = a * x * x + b - m * x;
            return !m ? null : { clue: `$f(x) = ${poly([b, 0, a])}$ for $x \\le ${x}$ and $f(x) = ${lin(m, k)}$ for $x > ${x}$. The two parts meet. Is $f(x)$ differentiable at $x = ${x}$?`, ...say(ok ? 'Yes' : 'No'), worked: `The gradient of the first part at $x = ${x}$ is $${2 * a} \\times ${x} = ${2 * a * x}$. The line has a gradient of $${m}$, which is ${ok ? 'the same, so the join is smooth' : 'different, so there is a corner'}` };
        },
        function fromTwoFacts(rng) {
            const a = 2 * signed(rng, 1, 4), x = signed(rng, 1, 4), m = -a * x, y = signed(rng, 1, 7);
            return { clue: `A curve has $\\frac{dy}{dx} = ${lin(a, m)}$, and it passes through $(0, ${y})$. Find its equation and the nature of its stationary point.`, ...say(`$y = ${poly([y, m, a / 2])}$, a ${a > 0 ? 'minimum' : 'maximum'}`), worked: `$y = ${poly([0, m, a / 2])} + C$, and $C = ${y}$. $\\frac{d^2y}{dx^2} = ${a}$, which is ${a > 0 ? 'positive' : 'negative'}, so the point at $x = ${x}$ is a ${a > 0 ? 'minimum' : 'maximum'}` };
        },
    ],
    Hard: [
        function fullSketch(rng) {
            const r = ri(rng, -3, 0), s = r + 2, k = rc(rng, [1, -1]), c = cubic(r, s, k, ri(rng, -2, 3)), h = r + 1, Y = [r, s, h].map(x => at(c, x)), lo = Math.min(...Y), hi = Math.max(...Y);
            return !c[1] && !c[2] ? null : { clue: `Sketch $y = ${poly(c)}$, showing its stationary points and its point of inflection.`, ...say(`Stationary at ${pt(r, Y[0])} and ${pt(s, Y[1])}, inflection at ${pt(h, Y[2])}`), worked: `$\\frac{dy}{dx} = ${factors(3 * k, [r, s])}$, which is $0$ at $x = ${r}$ and $x = ${s}$. There, $y = ${Y[0]}$ and $y = ${Y[1]}$\n$\\frac{d^2y}{dx^2} = ${poly(dpoly(dpoly(c)))}$: the ${k > 0 ? 'maximum' : 'minimum'} is at $x = ${r}$ and the ${k > 0 ? 'minimum' : 'maximum'} is at $x = ${s}$\nThe concavity changes at $x = ${h}$, where $y = ${Y[2]}$`, answerDiagram: plane([{ f: 'poly', c }], [Math.min(r - 2, -1), Math.max(s + 2, 1)], [Math.min(lo - 4, -2), Math.max(hi + 4, 2)], { points: [r, s, h].map(x => ({ on: 0, x })) }) };
        },
        function quarticInflections(rng) {
            const a = ri(rng, 1, 3), k = signed(rng, 1, 9), c = [k, 0, -6 * a * a, 0, 1], y = k - 5 * a ** 4;
            return { clue: `Find the points of inflection of $y = ${poly(c)}$, and where the curve is concave down.`, ...say(`${pt(-a, y)} and ${pt(a, y)}; $-${a} < x < ${a}$`), worked: `$\\frac{dy}{dx} = ${poly(dpoly(c))}$ and $\\frac{d^2y}{dx^2} = ${poly(dpoly(dpoly(c)))}$\n$12x^2 = ${12 * a * a}$ gives $x = \\pm ${a}$, where $y = ${a ** 4} - ${6 * a ** 4} ${k < 0 ? '-' : '+'} ${Math.abs(k)} = ${y}$\n$\\frac{d^2y}{dx^2}$ is negative between them` };
        },
        function unknownCubicInflection(rng) {
            const h = signed(rng, 1, 4), a = -3 * h, m = signed(rng, 1, 9), b = m - 3 * h * h - 2 * a * h;
            return { clue: `$y = x^3 + ax^2 + bx$ has a point of inflection at $x = ${h}$, where its gradient is $${m}$. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `$\\frac{dy}{dx} = 3x^2 + 2ax + b$ and $\\frac{d^2y}{dx^2} = 6x + 2a$\n$6 \\times ${br(h)} + 2a = 0$, so $a = ${a}$\n$${3 * h * h} ${2 * a * h < 0 ? '-' : '+'} ${Math.abs(2 * a * h)} + b = ${m}$, so $b = ${b}$` };
        },
        function notAnInflection(rng) {
            const h = signed(rng, 1, 7), k = signed(rng, 1, 9), p = `(x ${h > 0 ? '-' : '+'} ${Math.abs(h)})`;
            return { clue: `For $y = ${p}^4 ${k > 0 ? '+' : '-'} ${Math.abs(k)}$, show that $\\frac{d^2y}{dx^2} = 0$ at $x = ${h}$. Is it a point of inflection?`, ...say('No, it is a minimum'), worked: `$\\frac{dy}{dx} = 4${p}^3$ and $\\frac{d^2y}{dx^2} = 12${p}^2$, which is $0$ at $x = ${h}$\nA square is never negative, so the concavity does not change\n$\\frac{dy}{dx}$ goes from negative to positive, so $(${h}, ${k})$ is a minimum` };
        },
        function expInflection(rng) {
            const k = ri(rng, 1, 6);
            return { clue: `Find the stationary point and the point of inflection of $y = ${k === 1 ? '' : k}xe^{-x}$.`, ...say(`$\\left(1, \\frac{${k}}{e}\\right)$ and $\\left(2, \\frac{${2 * k}}{e^2}\\right)$`), worked: `$\\frac{dy}{dx} = ${k === 1 ? '' : k}e^{-x}(1 - x)$, which is $0$ at $x = 1$, where $y = \\frac{${k}}{e}$\n$\\frac{d^2y}{dx^2} = ${k === 1 ? '' : k}e^{-x}(x - 2)$, which changes sign at $x = 2$\nThere, $y = ${k} \\times 2e^{-2} = \\frac{${2 * k}}{e^2}$`, answerDiagram: plane([{ f: 'prod', p: [{ f: 'poly', c: [0, k] }, { f: 'exp', b: -1 }] }], [-1, 6], [-k, Math.max(1, k)], { points: [{ on: 0, x: 1 }, { on: 0, x: 2 }] }) };
        },
    ],
};

// ── Optimisation ────────────────────────────────────────────────────────────────
const PROFIT = [['A bakery', 'profit', 'cakes'], ['A potter', 'profit', 'bowls'], ['A kiosk', 'profit', 'snacks'], ['A printer', 'profit', 'posters'], ['A farm', 'profit', 'hampers']];
export const OPTIMISE = {
    Easy: [
        function bestQuadratic(rng) {
            const h = ri(rng, 3, 30), a = rc(rng, [1, 2, 3]), k = ri(rng, 10, 90), [who, what, items] = rcFresh(rng, PROFIT, 'adv12 profit');
            return { clue: `${who} makes a daily ${what} of $P = ${poly([k, 2 * a * h, -a])}$ dollars from $x$ ${items}. How many ${items} give the greatest ${what}?`, ...amount(h), worked: `$\\frac{dP}{dx} = ${2 * a * h} - ${2 * a}x$, which is $0$ when $x = ${h}$. $\\frac{d^2P}{dx^2} = -${2 * a}$, so this is a maximum` };
        },
        function bestHeight(rng) {
            const t = ri(rng, 2, 8), h0 = ri(rng, 1, 12), what = rcFresh(rng, ['A ball', 'A flare', 'A water rocket', 'A stone', 'A firework'], 'adv12 height');
            return { clue: `${what} is $h = ${poly([h0, 10 * t, -5], 't')}$ metres high after $t$ seconds. Use calculus to find its greatest height.`, ...amount(h0 + 5 * t * t, ' m'), worked: `$\\frac{dh}{dt} = ${10 * t} - 10t$, which is $0$ at $t = ${t}$. $h = ${put([h0, 10 * t, -5], t)} = ${h0 + 5 * t * t}$` };
        },
        function bestProductSum(rng) {
            const s = 2 * ri(rng, 4, 30), A = rcFresh(rng, [['Two numbers add to', 'product'], ['Two positive numbers have a sum of', 'product']], 'adv12 sumprod');
            return { clue: `${A[0]} $${s}$. Use calculus to find their greatest possible ${A[1]}.`, ...amount(s * s / 4), worked: `$P = x(${s} - x)$, and $\\frac{dP}{dx} = ${s} - 2x$, which is $0$ at $x = ${s / 2}$. $${s / 2} \\times ${s / 2} = ${thin(s * s / 4)}$` };
        },
        function endpointCheck(rng) {
            const h = ri(rng, 4, 9), b = ri(rng, 1, h - 1), c = [ri(rng, 1, 9), 2 * h, -1];
            return { clue: `Find the greatest value of $f(x) = ${poly(c)}$ for $0 \\le x \\le ${b}$.`, ...amount(at(c, b)), worked: `$f'(x) = ${2 * h} - 2x$ is positive for all $x < ${h}$, so the function only increases here. The greatest value is at the end: $f(${b}) = ${at(c, b)}$` };
        },
        function rectanglePen(rng) {
            const P = 4 * ri(rng, 5, 40), what = rcFresh(rng, ['garden bed', 'chook run', 'stage', 'paddock', 'playground'], 'adv12 pen');
            return { clue: `A rectangular ${what} has a perimeter of ${n(P)} m, so its area is $A = x(${P / 2} - x)$. What is its greatest area?`, ...amount(P * P / 16, ' m²'), worked: `$\\frac{dA}{dx} = ${P / 2} - 2x$, which is $0$ at $x = ${P / 4}$. $${P / 4} \\times ${P / 4} = ${thin(P * P / 16)}$` };
        },
        function squareOnly(rng) {
            const s = ri(rng, 3, 15), [u, what] = rcFresh(rng, [['m', 'room'], ['cm', 'card'], ['m', 'courtyard'], ['cm', 'tile']], 'adv12 least per');
            return { clue: `A rectangular ${what} has an area of ${n(s * s)} ${u}². Its perimeter is $P = 2x + \\frac{${2 * s * s}}{x}$. What value of $x$ gives the least perimeter?`, ...amount(s, ` ${u}`), worked: `$\\frac{dP}{dx} = 2 - \\frac{${2 * s * s}}{x^2}$, which is $0$ when $x^2 = ${s * s}$. So $x = ${s}$` };
        },
    ],
    Medium: [
        function fenceRiver(rng) {
            const x = ri(rng, 10, 60), L = 4 * x, by = rcFresh(rng, ['a river', 'a long wall', 'a cliff', 'a canal', 'a shed'], 'adv12 river');
            return { clue: `A farmer has ${n(L)} m of fencing for three sides of a rectangular paddock. The fourth side is ${by}. Find the greatest area.`, ...amount(2 * x * x, ' m²'), worked: `Let the two equal sides be $x$. $A = x(${L} - 2x)$ and $\\frac{dA}{dx} = ${L} - 4x$, so $x = ${x}$. $${x} \\times ${2 * x} = ${thin(2 * x * x)}$` };
        },
        function openBox(rng) {
            const s = ri(rng, 1, 8), L = 6 * s, m = rcFresh(rng, ['card', 'tin', 'plastic', 'steel'], 'adv12 box');
            return { clue: `Squares of side $x$ cm are cut from the corners of a ${n(L)} cm square of ${m}, and the sides are folded up. The volume is $V = x(${L} - 2x)^2$. Find $x$ for the greatest volume.`, ...amount(s, ' cm'), worked: `$\\frac{dV}{dx} = (${L} - 2x)^2 - 4x(${L} - 2x)$, which is $(${L} - 2x)(${L} - 6x)$. $x = ${3 * s}$ leaves no box, so $x = ${s}$` };
        },
        function travelCost(rng) {
            const v = 10 * ri(rng, 4, 9), a = rc(rng, [1, 2, 4]), k = a * v * v, who = rcFresh(rng, ['a truck', 'a ferry', 'a coach', 'a train'], 'adv12 cost');
            return { clue: `The cost of running ${who} at $v$ km/h is $C = ${coef(a, 'v')} + \\frac{${k}}{v}$ dollars. Find the speed for the least cost.`, ...amount(v, ' km/h'), worked: `$\\frac{dC}{dv} = ${a} - \\frac{${k}}{v^2}$, which is $0$ when $v^2 = ${v * v}$. $\\frac{d^2C}{dv^2} > 0$, so $v = ${v}$ is a minimum` };
        },
        function greatestAndLeast(rng) {
            const r = ri(rng, -2, 0), s = r + 2, c = cubic(r, s, 1, signed(rng, 1, 6)), b = s + ri(rng, 1, 2), V = [r, s, b].map(x => at(c, x)), hi = Math.max(...V), lo = Math.min(...V);
            return { clue: `Find the greatest and least values of $y = ${poly(c)}$ for $${r} \\le x \\le ${b}$.`, ...say(`Greatest $${hi}$, least $${lo}$`), worked: `$\\frac{dy}{dx} = ${factors(3, [r, s])}$. Check both stationary points and the ends: at $x = ${r}$, $${s}$ and $${b}$, $y = ${V[0]}$, $${V[1]}$ and $${V[2]}$` };
        },
        function expPeak(rng) {
            const k = ri(rng, 2, 9), a = 10 * ri(rng, 1, 9), what = rcFresh(rng, ['a medicine in the blood', 'caffeine in the blood', 'a dye in a stream'], 'adv12 peak');
            return { clue: `The concentration of ${what} is $C = ${a}te^{-\\frac{t}{${k}}}$ units after $t$ hours. When is it greatest?`, ...amount(k, ' hours'), worked: `$\\frac{dC}{dt} = ${a}e^{-\\frac{t}{${k}}}\\left(1 - \\frac{t}{${k}}\\right)$, which is $0$ when $t = ${k}$. It changes from positive to negative there` };
        },
        function trigRange(rng) {
            const a = ri(rng, 1, 7), [q, M, w] = rcFresh(rng, [['\\sin x + \\cos x', '\\sqrt{2}', '\\frac{\\pi}{4}'], ['\\sqrt{3}\\sin x + \\cos x', '2', '\\frac{\\pi}{3}'], ['\\sin x + \\sqrt{3}\\cos x', '2', '\\frac{\\pi}{6}']], 'adv12 trig range');
            const surd = M !== '2', A = surd ? (a === 1 ? '\\sqrt{2}' : `${a}\\sqrt{2}`) : String(2 * a);
            return { clue: `Find the exact greatest value of $y = ${a === 1 ? q : `${a}(${q})`}$ for $0 \\le x \\le \\frac{\\pi}{2}$.`, ...tex(A), worked: `$\\frac{dy}{dx} = 0$ gives $\\tan x = ${w === '\\frac{\\pi}{4}' ? 1 : w === '\\frac{\\pi}{3}' ? '\\sqrt{3}' : '\\frac{1}{\\sqrt{3}}'}$, so $x = ${w}$. There, $y = ${A}$\nThe ends are lower: at $x = 0$, $y = ${q.startsWith('\\sqrt{3}') ? a : q.includes('\\sqrt{3}') ? coef(a, '\\sqrt{3}') : a}$, and at $x = \\frac{\\pi}{2}$, $y = ${q.startsWith('\\sqrt{3}') ? coef(a, '\\sqrt{3}') : a}$` };
        },
    ],
    Hard: [
        function canLeast(rng) {
            const r = ri(rng, 2, 9), V = 2 * r ** 3, what = rcFresh(rng, ['A closed can', 'A closed cylindrical tank', 'A sealed cylinder'], 'adv12 can');
            return { clue: `${what} has a volume of $${V}\\pi$ cm³. Find the radius that gives the least surface area.`, ...amount(r, ' cm'), worked: `$\\pi r^2h = ${V}\\pi$, so $h = \\frac{${V}}{r^2}$ and $S = 2\\pi r^2 + \\frac{${2 * V}\\pi}{r}$\n$\\frac{dS}{dr} = 4\\pi r - \\frac{${2 * V}\\pi}{r^2}$, which is $0$ when $r^3 = ${V / 2}$\n$r = ${r}$, and $\\frac{d^2S}{dr^2} > 0$, so this is a minimum` };
        },
        function squareBaseBox(rng) {
            const s = 2 * ri(rng, 2, 10), V = s ** 3 / 2, h = s / 2;
            return { clue: `An open box with a square base holds ${n(V)} cm³. Find the dimensions that use the least material.`, ...say(`Base ${n(s)} cm by ${n(s)} cm, height ${n(h)} cm`), worked: `Base side $x$: $h = \\frac{${V}}{x^2}$, so $S = x^2 + \\frac{${4 * V}}{x}$\n$\\frac{dS}{dx} = 2x - \\frac{${4 * V}}{x^2}$, which is $0$ when $x^3 = ${2 * V}$\n$x = ${s}$ and $h = ${V} \\div ${s * s} = ${h}$` };
        },
        function underParabola(rng) {
            const a = ri(rng, 1, 5), k = 3 * a * a;
            return { clue: `A rectangle has its base on the $x$-axis and its top corners on $y = ${k} - x^2$. Find its greatest area.`, ...amount(4 * a ** 3, ' square units'), worked: `With corners at $x$ and $-x$, $A = 2x(${k} - x^2)$\n$\\frac{dA}{dx} = ${2 * k} - 6x^2$, which is $0$ when $x = ${a}$\n$${2 * a} \\times (${k} - ${a * a}) = ${4 * a ** 3}$`, diagram: plane([{ f: 'poly', c: [k, 0, -1] }], [-Math.ceil(Math.sqrt(k)) - 1, Math.ceil(Math.sqrt(k)) + 1], [-1, k + 2], { lines: [-1, 1].map(t => ({ from: [t * a, 0], to: [t * a, k - a * a], solid: true })).concat({ from: [-a, k - a * a], to: [a, k - a * a], solid: true }) }) };
        },
        function swimRun(rng) {
            const d = ri(rng, 1, 9) * 20;
            return { clue: `The point $(x, \\sqrt{x})$ on the curve $y = \\sqrt{x}$ is the closest one to $(${d / 20 + 0.5}, 0)$. Find it.`, ...tex(`(${d / 20}, ${Number.isInteger(Math.sqrt(d / 20)) ? Math.sqrt(d / 20) : `\\sqrt{${d / 20}}`})`), worked: `Use the square of the distance: $D = (x - ${d / 20 + 0.5})^2 + x$\n$\\frac{dD}{dx} = 2(x - ${d / 20 + 0.5}) + 1$, which is $0$ when $x = ${d / 20}$\n$\\frac{d^2D}{dx^2} = 2$, so this is a minimum, and $y = \\sqrt{${d / 20}}$${Number.isInteger(Math.sqrt(d / 20)) ? `, which is $${Math.sqrt(d / 20)}$` : ''}` };
        },
        function endpointOptimum(rng) {
            const L = 20 * ri(rng, 3, 9), cap = L / 4 - rc(rng, [2, 3, 4, 5]), A = cap * (L / 2 - cap);
            return { clue: `A rectangle is made with ${n(L)} m of rope, and its width can be at most ${n(cap)} m. Find its greatest area.`, ...amount(A, ' m²'), worked: `$A = x(${L / 2} - x)$ and $\\frac{dA}{dx} = ${L / 2} - 2x$, which is $0$ at $x = ${L / 4}$. That is too wide\nFor $x \\le ${cap}$ the area is still increasing, so the best is at the end, $x = ${cap}$\n$${cap} \\times ${L / 2 - cap} = ${thin(A)}$` };
        },
    ],
};

// ── Rates of change, growth and decay ───────────────────────────────────────────
// [what, letter, unit, growing?, time]
const GROW = [['The number of bacteria in a dish', 'N', ' bacteria', true, 'hours'], ['The population of a town', 'P', ' people', true, 'years'], ['The mass of a radioactive sample', 'M', ' g', false, 'years'], ['The number of fish in a dam', 'N', ' fish', true, 'months'], ['The mass of a drug in the body', 'M', ' mg', false, 'hours'], ['The pressure in a tyre', 'P', ' kPa', false, 'hours']];
const law = (rng, key) => { const [what, L, u, up, time] = rcFresh(rng, GROW, `adv12 law ${key}`), k = rc(rng, [0.02, 0.03, 0.04, 0.05, 0.08, 0.1, 0.12, 0.2]), A = !/bacteria|people|fish/.test(u) ? 10 * ri(rng, 4, 40) : 100 * ri(rng, 2, 60); return { what, L, u, up, time, k, A, s: up ? k : -k, f: `${A}e^{${up ? '' : '-'}${k}t}` }; };
export const RATES_12 = {
    Easy: [
        function initialAmount(rng) {
            const G = law(rng, 'start');
            return { clue: `${G.what} after $t$ ${G.time} is $${G.L} = ${G.f}$. What is it at the start?`, ...amount(G.A, G.u), worked: `At $t = 0$, $e^0 = 1$, so $${G.L} = ${thin(G.A)}$` };
        },
        function rateFromAmount(rng) {
            const G = law(rng, 'rate'), N = 50 * ri(rng, 2, 40), v = round(G.k * N, 4);
            return { clue: `${G.what} changes so that $\\frac{d${G.L}}{dt} = ${G.s}${G.L}$, with $t$ in ${G.time}. What is the rate of change when $${G.L} = ${N}$?`, ...amount(round(G.s * N, 4), `${G.u} per ${G.time.slice(0, -1)}`), worked: `$${G.s} \\times ${N} = ${G.up ? v : -v}$` };
        },
        function whichSolution(rng) {
            const G = law(rng, 'which'), L = G.L;
            return { ...mcq(rng, `$\\frac{d${L}}{dt} = ${G.s}${L}$ and $${L} = ${G.A}$ when $t = 0$. Which formula gives $${L}$?`, [`$${L} = ${G.f}$`, `$${L} = ${G.A}e^{${G.up ? '-' : ''}${G.k}t}$`, `$${L} = ${G.k}e^{${G.A}t}$`, `$${L} = ${G.A} ${G.up ? '+' : '-'} ${G.k}t$`]), worked: `The solution of $\\frac{dQ}{dt} = kQ$ is $Q = Ae^{kt}$, with $A = ${G.A}$ and $k = ${G.s}$` };
        },
        function rateAtTime(rng) {
            const c = [ri(rng, 1, 90), signed(rng, 1, 9), rc(rng, [0, 1, -1, 2]), rc(rng, [1, 2, -1])], t = ri(rng, 1, 4), d = dpoly(c), [what, L, u, tm] = rcFresh(rng, [['The volume of water in a tank', 'V', 'L', 'minutes'], ['The area of an oil slick', 'A', 'm²', 'hours'], ['The mass of a crystal', 'M', 'g', 'days'], ['The temperature of an oven', 'T', '°C', 'minutes']], 'adv12 rate at');
            return { clue: `${what} is $${L} = ${poly(c, 't')}$ ${u} after $t$ ${tm}. How fast is it changing at $t = ${t}$?`, ...amount(at(d, t), ` ${u} per ${tm.slice(0, -1)}`), worked: `$\\frac{d${L}}{dt} = ${poly(d, 't')}$. At $t = ${t}$ this is $${at(d, t)}$` };
        },
        function growOrDecay(rng) {
            const G = law(rng, 'gord');
            return { clue: `${G.what} satisfies $\\frac{d${G.L}}{dt} = ${G.s}${G.L}$. Is it growing or decaying, and by what continuous percentage rate per ${G.time.slice(0, -1)}?`, ...say(`${G.up ? 'Growing' : 'Decaying'}, at $${round(G.k * 100, 2)}$%`), worked: `$k = ${G.s}$ is ${G.up ? 'positive' : 'negative'}, and $${G.k} \\times 100 = ${round(G.k * 100, 2)}$` };
        },
    ],
    Medium: [
        function amountAtTime(rng) {
            const G = law(rng, 'amount'), t = ri(rng, 2, 15), v = G.A * Math.exp(G.s * t), r = Math.round(v);
            return onEdge(v, 0) ? null : { clue: `${G.what} after $t$ ${G.time} is $${G.L} = ${G.f}$. Find its value after ${n(t)} ${G.time}, to the nearest whole number.`, ...amount(r, G.u), worked: `$${G.A} \\times e^{${round(G.s * t, 4)}} ${eq(v, r)} ${thin(r)}$` };
        },
        function timeToDouble(rng) {
            const G = law(rng, 'double'), m = rc(rng, [2, 3, 4, 5]), v = Math.log(m) / G.k, r = round(v, 1);
            return onEdge(v, 1) ? null : { clue: `${G.what} after $t$ ${G.time} is $${G.L} = ${G.f}$. How long does it take to ${G.up ? `become ${m === 2 ? 'double' : m === 3 ? 'three times' : m === 4 ? 'four times' : 'five times'} its starting value` : `fall to $${ratio(1, m)}$ of its starting value`}? Answer to 1 decimal place.`, ...amount(r, ` ${G.time}`), worked: `$e^{${G.s}t} = ${G.up ? m : ratio(1, m)}$, so $${G.k}t = \\ln ${m}$ and $t = \\frac{\\ln ${m}}{${G.k}} \\approx ${r.toFixed(1)}$` };
        },
        function integrateRate(rng) {
            const a = 2 * signed(rng, 1, 4), b = ri(rng, 5, 30), V0 = 10 * ri(rng, 2, 30), t = ri(rng, 2, 6), F = [V0, b, a / 2], [what, L, u, tm] = rcFresh(rng, [['The volume of water in a tank', 'V', 'L', 'minutes'], ['The mass of grain in a silo', 'M', 't', 'hours'], ['The height of a plant', 'H', 'mm', 'days'], ['The charge in a battery', 'Q', 'units', 'minutes']], 'adv12 int rate');
            return at(F, t) <= 0 ? null : { clue: `${what} changes at $\\frac{d${L}}{dt} = ${lin(a, b, 't')}$ ${u} per ${tm.slice(0, -1)}. It starts at ${n(V0)} ${u}. Find it after ${n(t)} ${tm}.`, ...amount(at(F, t), ` ${u}`), worked: `$${L} = ${poly([0, b, a / 2], 't')} + C$, and $C = ${V0}$. At $t = ${t}$: $${put(F, t)} = ${at(F, t)}$` };
        },
        function showLaw(rng) {
            const G = law(rng, 'show');
            return { clue: `Show that $${G.L} = ${G.f}$ satisfies $\\frac{d${G.L}}{dt} = ${G.s}${G.L}$, and state the value of $${G.L}$ when $t = 0$.`, ...amount(G.A), worked: `$\\frac{d${G.L}}{dt} = ${G.s} \\times ${G.f}$, and $${G.f}$ is $${G.L}$. At $t = 0$, $${G.L} = ${G.A}$, since $e^0 = 1$` };
        },
        function emptyTank(rng) {
            const T = ri(rng, 5, 30), k = rc(rng, [1, 2, 3, 5]), t = ri(rng, 1, T - 2);
            return { clue: `A tank drains so that $V = ${k === 1 ? '' : k}(${T} - t)^2$ litres after $t$ minutes. How fast is it draining at $t = ${t}$, and when is it empty?`, ...say(`${n(2 * k * (T - t))} L/min; $t = ${T}$ minutes`), worked: `$\\frac{dV}{dt} = -${2 * k}(${T} - t)$. At $t = ${t}$: $-${2 * k} \\times ${T - t} = -${2 * k * (T - t)}$. $V = 0$ when $t = ${T}$` };
        },
    ],
    Hard: [
        function findKFromValue(rng) {
            const G = law(rng, 'findk'), t = ri(rng, 3, 12), B = G.up ? Math.round(G.A * rc(rng, [1.5, 2, 2.5, 3])) : G.A * rc(rng, [0.5, 0.6, 0.8]), k = Math.log(B / G.A) / t, T = t * ri(rng, 2, 3), v = G.A * (B / G.A) ** (T / t), r = Math.round(v);
            return !Number.isInteger(B) || onEdge(k, 4) || onEdge(v, 0) ? null : { clue: `${G.what} follows $${G.L} = Ae^{kt}$. It is ${n(G.A)}${G.u} at the start and ${n(B)}${G.u} after ${n(t)} ${G.time}. Find $k$ to 4 decimal places, and the value after ${n(T)} ${G.time} to the nearest whole number.`, ...say(`$k \\approx ${k.toFixed(4)}$; ${n(r)}${G.u}`), worked: `$${G.A}e^{${t}k} = ${B}$, so $e^{${t}k} = ${round(B / G.A, 4)}$\n$k = \\frac{\\ln ${round(B / G.A, 4)}}{${t}} \\approx ${k.toFixed(4)}$\n$${G.A}e^{${T}k}$ is $${G.A} \\times ${round(B / G.A, 4)}^${T / t} ${eq(v, r)} ${thin(r)}$` };
        },
        function halfLife(rng) {
            const h = rc(rng, [5, 6, 8, 12, 20, 25, 30, 40]), p = rc(rng, [10, 20, 30, 40]), v = Math.log(100 / p) * h / Math.log(2), r = round(v, 1), what = rcFresh(rng, ['A radioactive isotope', 'A medicine', 'A tracer'], 'adv12 half'), tm = what === 'A medicine' ? 'hours' : 'days';
            return onEdge(v, 1) ? null : { clue: `${what} decays as $M = Ae^{-kt}$ and has a half-life of ${n(h)} ${tm}. How long is it until $${p}$% is left? Answer to 1 decimal place.`, ...amount(r, ` ${tm}`), worked: `$e^{-${h}k} = \\frac{1}{2}$, so $k = \\frac{\\ln 2}{${h}}$\n$e^{-kt} = ${p / 100}$, so $kt = -\\ln ${p / 100}$\n$t = \\frac{-${h} \\times \\ln ${p / 100}}{\\ln 2} \\approx ${r.toFixed(1)}$` };
        },
        function whenRate(rng) {
            const A = 100 * ri(rng, 2, 20), k = rc(rng, [0.05, 0.1, 0.2]), R = A * k * rc(rng, [2, 3, 4]), v = Math.log(R / (A * k)) / k, r = round(v, 1);
            return onEdge(v, 1) ? null : { clue: `A population is $P = ${A}e^{${k}t}$ after $t$ years. When is it growing at ${n(R)} per year? Answer to 1 decimal place.`, ...amount(r, ' years'), worked: `$\\frac{dP}{dt} = ${round(A * k, 2)}e^{${k}t}$\n$e^{${k}t} = ${R} \\div ${round(A * k, 2)} = ${R / (A * k)}$\n$t = \\frac{\\ln ${R / (A * k)}}{${k}} \\approx ${r.toFixed(1)}$` };
        },
        function rateFlows(rng) {
            const a = 2 * ri(rng, 1, 4), T = ri(rng, 3, 9), b = a * T, V0 = ri(rng, 5, 60), M = V0 + b * T - a / 2 * T * T, what = rcFresh(rng, ['Water flows into a dam', 'Gas flows into a balloon', 'Grain runs into a bin'], 'adv12 flows'), u = what.startsWith('Grain') ? 'kg' : 'L';
            return { clue: `${what} at $\\frac{dV}{dt} = ${b} - ${a}t$ ${u} per minute. There is ${n(V0)} ${u} at the start. What is the greatest amount it holds?`, ...amount(M, ` ${u}`), worked: `The amount increases until $\\frac{dV}{dt} = 0$, at $t = ${T}$\n$V = ${b}t - ${coef(a / 2, 't^2')} + C$, and $C = ${V0}$\n$${b} \\times ${T} - ${a / 2 === 1 ? '' : `${a / 2} \\times `}${T}^2 + ${V0} = ${M}$` };
        },
        function twoPopulations(rng) {
            const A = 100 * ri(rng, 2, 20), m = rc(rng, [2, 3, 4, 5]), k1 = rc(rng, [0.05, 0.06, 0.08, 0.1]), k2 = rc(rng, [0.01, 0.02, 0.03]), v = Math.log(m) / (k1 - k2), r = round(v, 1), [p, q] = rcFresh(rng, [['two towns', 'P'], ['two colonies of ants', 'N'], ['two species of fish', 'N']], 'adv12 two pops');
            return onEdge(v, 1) ? null : { clue: `The sizes of ${p} after $t$ years are $${A}e^{${k1}t}$ and $${m * A}e^{${k2}t}$. When are they equal? Answer to 1 decimal place.`.replace('$N$', q), ...amount(r, ' years'), worked: `$${A}e^{${k1}t} = ${m * A}e^{${k2}t}$\nDivide by $${A}e^{${k2}t}$: $e^{${round(k1 - k2, 3)}t} = ${m}$\n$t = \\frac{\\ln ${m}}{${round(k1 - k2, 3)}} \\approx ${r.toFixed(1)}$` };
        },
    ],
};

// ── Motion in a straight line ───────────────────────────────────────────────────
const P = 'A particle moves in a straight line';
export const MOTION_12 = {
    Easy: [
        function accelerationOf(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 9), signed(rng, 1, 6), rc(rng, [1, 2, -1])], t = ri(rng, 1, 4), a = dpoly(dpoly(c));
            return { clue: `${P} with $x = ${poly(c, 't')}$ metres after $t$ seconds. Find its acceleration at $t = ${t}$.`, ...amount(at(a, t), ' m/s²'), worked: `$v = ${poly(dpoly(c), 't')}$ and $a = ${poly(a, 't')}$. At $t = ${t}$: $${put(a, t)} = ${at(a, t)}$` };
        },
        function velocityFromAcc(rng) {
            const a = signed(rng, 2, 9), u = signed(rng, 1, 12), t = ri(rng, 2, 6);
            return { clue: `${P} with an acceleration of $${a}$ m/s² and an initial velocity of $${u}$ m/s. Find its velocity after $${t}$ seconds.`, ...amount(a * t + u, ' m/s'), worked: `$v = \\int ${a} \\, dt$, so $v = ${coef(a, 't')} + C$, with $C = ${u}$. $${put([u, a], t)} = ${a * t + u}$` };
        },
        function displacementFromV(rng) {
            const c = [signed(rng, 1, 7), 2 * signed(rng, 1, 4)], x0 = signed(rng, 1, 9), F = ipoly(c), full = [x0, ...F.slice(1)];
            return { clue: `${P} with velocity $v = ${poly(c, 't')}$ m/s. It starts at $x = ${x0}$. Find $x$ in terms of $t$.`, ...tex(`x = ${poly(full, 't')}`), worked: `Integrate: $x = ${poly(F, 't')} + C$. At $t = 0$, $x = ${x0}$, so $C = ${x0}$` };
        },
        function directionNow(rng) {
            const t = ri(rng, 1, 5), v = signed(rng, 1, 9), a = signed(rng, 1, 9), up = v * a > 0;
            return { clue: `At $t = ${t}$ seconds a particle has $v = ${v}$ m/s and $a = ${a}$ m/s². Is it moving left or right, and is it speeding up or slowing down?`, ...say(`${v > 0 ? 'Right' : 'Left'}, ${up ? 'speeding up' : 'slowing down'}`), worked: `The velocity is ${v > 0 ? 'positive' : 'negative'}. The velocity and the acceleration have ${up ? 'the same sign' : 'opposite signs'}` };
        },
        function trigVelocity(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 5), f = rc(rng, ['sin', 'cos']);
            return { clue: `${P} with $x = ${a}\\${f} ${b}t$ metres. Find its velocity at time $t$.`, ...tex(`v = ${f === 'sin' ? `${a * b}\\cos ${b}t` : `-${a * b}\\sin ${b}t`}`), worked: `$v = \\frac{dx}{dt}$. Chain rule: $${a} \\times ${b} = ${a * b}$${f === 'cos' ? ', and the derivative of cosine is negative sine' : ''}` };
        },
    ],
    Medium: [
        function atRest(rng) {
            const r = ri(rng, 1, 4), s = r + 2 * ri(rng, 1, 2), c = cubic(r, s, 1, ri(rng, 0, 9));
            return { clue: `${P} with $x = ${poly(c, 't')}$ metres. When is it at rest, and where is it each time?`, ...say(`$t = ${r}$ at $x = ${at(c, r)}$, $t = ${s}$ at $x = ${at(c, s)}$`), worked: `$v = ${poly(dpoly(c), 't')}$, which factorises to $${factors(3, [r, s], 't')}$. So $v = 0$ at $t = ${r}$ and $t = ${s}$. Substitute: $x = ${at(c, r)}$ and $x = ${at(c, s)}$` };
        },
        function twoIntegrals(rng) {
            const a = 6 * rc(rng, [1, -1, 2]), u = signed(rng, 1, 8), x0 = signed(rng, 1, 9);
            return { clue: `${P} with $a = ${coef(a, 't')}$ m/s². At $t = 0$, $v = ${u}$ m/s and $x = ${x0}$ m. Find $x$ in terms of $t$.`, ...tex(`x = ${poly([x0, u, 0, a / 6], 't')}`), worked: `$v = ${coef(a / 2, 't^2')} + C$, with $C = ${u}$. Then $x = ${poly([0, u, 0, a / 6], 't')} + D$, with $D = ${x0}$` };
        },
        function changeInPosition(rng) {
            const c = [ri(rng, 1, 9), 2 * ri(rng, 1, 4)], p = ri(rng, 0, 2), q = p + ri(rng, 2, 3), F = ipoly(c), v = at(F, q) - at(F, p);
            return { clue: `${P} with velocity $v = ${poly(c, 't')}$ m/s. How far does it travel from $t = ${p}$ to $t = ${q}$?`, ...amount(v, ' m'), worked: `$v$ is positive, so the distance is $\\int_{${p}}^{${q}} (${poly(c, 't')}) \\, dt$, which is $\\left[${poly(F, 't')}\\right]_{${p}}^{${q}}$: $${at(F, q)}${p ? ` - ${at(F, p)}` : ''} = ${v}$` };
        },
        function expMotion(rng) {
            const A = ri(rng, 2, 20), k = ri(rng, 1, 4), e = `e^{-${k === 1 ? '' : k}t}`;
            return { clue: `${P} with velocity $v = ${A * k}${e}$ m/s, starting at the origin. Find $x$ and its limiting value.`, ...say(`$x = ${A} - ${A}${e}$, limit $${A}$ m`), worked: `$x = -${A}${e} + C$. At $t = 0$, $x = 0$, so $C = ${A}$. As $t \\to \\infty$, $${e} \\to 0$` };
        },
        function trigMotion(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 1, 5), c = ri(rng, 0, 6);
            return { clue: `${P} with $x = ${c ? `${c} + ` : ''}${a}\\cos ${coef(b, 't')}$ metres. Find when it is first at rest after $t = 0$, and its position then.`, ...say(`$t = ${b === 1 ? '\\pi' : `\\frac{\\pi}{${b}}`}$, $x = ${c - a}$`), worked: `$v = -${a * b === 1 ? '' : a * b}\\sin ${coef(b, 't')}$, which is $0$ when $${coef(b, 't')} = \\pi$. There, $x = ${c ? `${c} - ${a}` : `-${a}`}${c ? ` = ${c - a}` : ''}$` };
        },
    ],
    Hard: [
        function totalDistance(rng) {
            const T = ri(rng, 1, 4), a = 2 * ri(rng, 1, 3), b = T + ri(rng, 1, 4), d1 = a / 2 * T * T, d2 = a / 2 * (b - T) ** 2;
            return { clue: `${P} with velocity $v = ${lin(a, -a * T, 't')}$ m/s. Find the total distance travelled in the first ${n(b)} seconds.`, ...amount(d1 + d2, ' m'), worked: `$v = 0$ at $t = ${T}$, so the particle turns there\n$\\int_0^{${T}} v \\, dt = -${d1}$ and $\\int_{${T}}^{${b}} v \\, dt = ${d2}$\n$${d1} + ${d2} = ${d1 + d2}$` };
        },
        function greatestSpeed(rng) {
            const T = ri(rng, 2, 8), k = rc(rng, [3, 6]), v0 = ri(rng, 0, 9), M = v0 + k * T * T / 2;   // a = k(T - t)
            return { clue: `${P} with $a = ${k * T} - ${k}t$ m/s², and $v = ${v0}$ m/s at $t = 0$. Find its greatest velocity.`, ...amount(M, ' m/s'), worked: `The velocity is greatest when $a = 0$, at $t = ${T}$\n$v = ${k * T}t - \\frac{${k}}{2}t^2 + C$, with $C = ${v0}$\n$${k * T * T} - ${k * T * T / 2}${v0 ? ` + ${v0}` : ''} = ${M}$` };
        },
        function thrownUp(rng) {
            const t = ri(rng, 1, 5), u = 10 * t, h = 5 * ri(rng, 1, 16), T = (u + Math.sqrt(u * u + 20 * h)) / 10;
            return !Number.isInteger(T) ? null : { clue: `A stone is thrown upwards at ${n(u)} m/s from a height of ${n(h)} m. Take $a = -10$ m/s². Find its greatest height and when it lands.`, ...say(`${n(h + 5 * t * t)} m; $t = ${T}$ s`), worked: `$v = ${u} - 10t$ and $x = ${h} + ${u}t - 5t^2$\n$v = 0$ at $t = ${t}$, where $x = ${h + 5 * t * t}$\n$x = 0$ when $-5${factors(1, [T, -h / 5 / T], 't')} = 0$, so $t = ${T}$` };
        },
        function twoParticles(rng) {
            const T = ri(rng, 2, 7), v = ri(rng, 2, 9), g = rc(rng, [1, 2, 3]), s = g * T * T - v * T;
            return s <= 0 ? null : { clue: `Particle A has $x = ${s} + ${v}t$. Particle B starts at the origin at rest, with $a = ${2 * g}$ m/s². When does B catch A, and how fast is B going then?`, ...say(`$t = ${T}$ s, ${n(2 * g * T)} m/s`), worked: `For B, $v = ${2 * g}t$ and $x = ${coef(g, 't^2')}$\n$${poly([-s, -v, g], 't')} = 0$, and the positive solution is $t = ${T}$\n$v = ${2 * g} \\times ${T} = ${2 * g * T}$` };
        },
        function catchConstant(rng) {
            const T = ri(rng, 2, 6), a = 2 * ri(rng, 1, 4), u = -ri(rng, 1, 9), x0 = -(a / 2 * T * T + u * T);
            return { clue: `${P} with $a = ${a}$ m/s² and an initial velocity of $${u}$ m/s. It passes through the origin at $t = ${T}$. Where did it start?`, ...amount(x0, ' m'), worked: `$v = ${lin(a, u, 't')}$\n$x = ${poly([0, u, a / 2], 't')} + C$\n$x = 0$ at $t = ${T}$: $${a / 2 * T * T + u * T} + C = 0$, so $C = ${x0}$` };
        },
        function accGraph(rng) {
            const a = ri(rng, 1, 4), T = ri(rng, 2, 5), q = T + ri(rng, 2, 5), V = a * T, D = V * T / 2 + V * (q - T);
            return { clue: `The graph shows a particle's velocity, in m/s, against time in seconds. Find its acceleration at $t = 1$ and the distance it travels.`, ...say(`${n(a)} m/s²; ${n(D)} m`), worked: `The gradient of the first part is $${V} \\div ${T} = ${a}$\nThe distance is the area under the graph\n$\\frac{1}{2} \\times ${T} \\times ${V} + ${q - T} \\times ${V} = ${D}$`, diagram: plane([{ f: 'poly', c: [0, a], from: 0, to: T }, { f: 'poly', c: [V], from: T, to: q }], [0, q + 1], [0, V + Math.max(1, Math.ceil(V / 4))], { xTitle: 't', yTitle: 'v', xStep: 1 }) };
        },
    ],
};
