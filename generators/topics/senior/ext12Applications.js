// generators/topics/senior/ext12Applications.js — Year 12 Extension 1, Further applications of calculus (ME1-12-05).
//   Easy   — read it off, one step
//   Medium — set up the integral, the chain rule or the equation, then finish it
//   Hard   — two regions or solids, a model in context, constants to find

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { at, coef, dpoly, factors, fr, ipoly, join, lin, num, piTex, pmul, poly, pow, put, tex, graphName } from '../../shared/calcTex.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const P = (...c) => ({ f: 'poly', c });
const bar = (F, a, b) => `\\left[${F}\\right]_{${a}}^{${b}}`;
const expand = (...roots) => roots.reduce((c, r) => pmul(c, [-r, 1]), [1]);
const units = (p, q = 1) => tex(`${ratio(p, q)} \\text{ square units}`);
const cubic = (p, q = 1) => tex(`${piTex(p, q)} \\text{ cubic units}`);
const show = (roots) => factors(1, roots);   // (x - a)²(x + b)

// ── Multiplicity ────────────────────────────────────────────────────────────────
const graphOf = (roots, a = 1, crossing = false) => {   // a curve through its zeroes, with room for the turns
    const c = expand(...roots).map(v => v * a), lo = Math.min(...roots), hi = Math.max(...roots), xs = Array.from({ length: 81 }, (_, i) => lo + (hi - lo) * i / 80), ys = xs.map(x => at(c, x)), m = Math.max(...ys.map(Math.abs), 1);
    return { type: 'curves', essential: true, x: [lo - 1.5, hi + 1.5], y: [-1.5 * m, 1.5 * m], W: 176, H: 130, curves: [{ f: 'poly', c }], xTicks: [...new Set(roots)].filter(r => r).map(r => ({ at: r, s: String(r).replace('-', '−') })), yTicks: crossing && Math.abs(c[0]) > 0.15 * m && Math.abs(c[0]) < 1.4 * m ? [{ at: c[0], s: String(c[0]) }] : [] };
};
export const MULTIPLICITY = {
    Easy: [
        function readMultiplicity(rng) {
            const a = signed(rng, 1, 6), b = signed(rng, 1, 6), m = ri(rng, 2, 4); if (a === b) return null;
            return { clue: `$P(x) = (${lin(1, -a)})^${m}(${lin(1, -b)})$. What is the multiplicity of the zero $x = ${a}$?`, ...amount(m), worked: `The factor $(${lin(1, -a)})$ has the power $${m}$` };
        },
        function derivativeMultiplicity(rng) {
            const a = signed(rng, 1, 8), m = ri(rng, 2, 6);
            return { clue: `$x = ${a}$ is a zero of multiplicity $${m}$ of $P(x)$. What is its multiplicity as a zero of $P'(x)$?`, ...amount(m - 1), worked: `Differentiating lowers the multiplicity by one: $${m} - 1 = ${m - 1}$` };
        },
        function touchOrCross(rng) {
            const a = signed(rng, 1, 6), m = ri(rng, 1, 4), v = m === 1 ? 'It crosses the axis and is not flat there' : m % 2 ? 'It crosses the axis and is flat there' : 'It touches the axis and turns back';
            return { ...mcq(rng, `$P(x)$ has a zero of multiplicity $${m}$ at $x = ${a}$. How does its graph meet the $x$-axis there?`, [v, 'It crosses the axis and is not flat there', 'It crosses the axis and is flat there', 'It touches the axis and turns back', 'It does not meet the axis'].filter((t, i, l) => l.indexOf(t) === i)), worked: m === 1 ? 'The sign changes at a single zero, and the gradient is not $0$' : `$${m}$ is ${m % 2 ? 'odd, so the sign changes' : 'even, so the sign stays the same'}. It is more than $1$, so the gradient is $0$` };
        },
        function fromGraph(rng) {
            const a = ri(rng, -3, 1), b = a + ri(rng, 2, 3), flip = rc(rng, [0, 1]), d = flip ? b : a, s = flip ? a : b;
            return { clue: 'The graph of a cubic polynomial is shown. Which of its zeroes is a double zero?', ...tex(`x = ${d}`), worked: `The curve touches the axis at $x = ${d}$ and crosses it at $x = ${s}$. It touches at a zero of even multiplicity`, diagram: graphOf([d, d, s]) };
        },
        function checkDouble(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 5); if (a === b) return null;
            const c = expand(a, a, b), d = dpoly(c);
            return { clue: `$P(x) = ${poly(c)}$ has $P(${a}) = 0$. Find $P'(${a})$, and say what it shows about the zero.`, ...say(`$0$, so $x = ${a}$ is a zero of multiplicity at least $2$`), worked: `$P'(x) = ${poly(d)}$. $${put(d, a)} = 0$`.replace(/\$([^$]*) = 0\$$/, (_, t) => `$${t} = 0$`) };
        },
    ],
    Medium: [
        function factorise(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 5); if (a === b) return null;
            const c = expand(a, a, b);
            return { clue: `$P(x) = ${poly(c)}$ has a double zero at $x = ${a}$. Factorise $P(x)$.`, ...tex(show([a, a, b])), worked: `$(${lin(1, -a)})^2 = ${poly(expand(a, a))}$ is a factor\nThe constant terms give the other factor: $${c[0]} \\div ${a * a} = ${-b}$, so it is $(${lin(1, -b)})$` };
        },
        function findDouble(rng) {
            const a = signed(rng, 1, 4), b = a + signed(rng, 1, 2) * 3; if (!b) return null;   // P′ has whole-number zeroes
            const c = expand(a, a, b), d = dpoly(c), o = (a + 2 * b) / 3;
            if (o % 1) return null;
            return { clue: `$P(x) = ${poly(c)}$ has a double zero. Use $P'(x)$ to find it.`, ...tex(`x = ${a}`), worked: `$P'(x) = ${poly(d)}$, which is $${factors(3, [a, o])}$\nThe double zero is a zero of both. $P(${a}) = 0$, and $P(${o}) = ${at(c, o)}$, so it is $x = ${a}$` };
        },
        function findConstants(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 4); if (a === b) return null;
            const c = expand(a, a, b), p = c[2], q = c[1], r = c[0]; if (!q || !p || p === 1 || q === 1) return null;
            return { clue: `$P(x) = ${join('x^3', coef(p, 'x^2'), 'bx', 'c')}$ has a double zero at $x = ${a}$. Find $b$ and $c$.`, ...say(`$b = ${q}$ and $c = ${r}$`), worked: `$P'(${a}) = 0$: $${join(3 * a * a, 2 * p * a)} + b = 0$, so $b = ${q}$\n$P(${a}) = 0$: $${join(a ** 3, p * a * a, q * a)} + c = 0$, so $c = ${r}$` };
        },
        function sketchRule(rng) {
            const a = signed(rng, 1, 3), b = a + signed(rng, 2, 3), t = rc(rng, ['touches', 'flat']), k = t === 'touches' ? 2 : 3, r = [...Array(k).fill(a), b], c = expand(...r);
            return !b || a === b ? null : { clue: `Sketch $y = ${show(r)}$, showing where it meets the $x$-axis.`, ...say(`${t === 'touches' ? 'Touches' : 'Crosses flat'} at $x = ${a}$, crosses at $x = ${b}$`), worked: `$x = ${a}$ has multiplicity $${k}$, so the curve ${t === 'touches' ? 'touches the axis there' : 'flattens as it crosses there'}. $x = ${b}$ is a single zero. The $y$-intercept is $${c[0]}$`, answerDiagram: graphOf(r, 1, true) };
        },
        function whichEquation(rng) {
            const a = ri(rng, -3, 0), b = a + ri(rng, 2, 3), d = rc(rng, [a, b]), s = d === a ? b : a, good = show([d, d, s]);
            return { ...mcq(rng, 'Which equation could match this graph?', [good, show([s, s, d]), show([d, s]), show([d, d, d, s])].map(t => `$y = ${t}$`)), worked: `The curve touches the axis at $x = ${d}$, a double zero, and crosses it at $x = ${s}$: $y = ${good}$`, diagram: graphOf([d, d, s]) };
        },
    ],
    Hard: [
        function tripleZero(rng) {
            const a = signed(rng, 1, 3), b = signed(rng, 1, 5); if (a === b) return null;
            const c = expand(a, a, a, b), d2 = dpoly(dpoly(c)), o = (a + b) / 2;
            if (o % 1 || !c[3]) return null;
            return { clue: `$P(x) = ${poly(c)}$ has a triple zero. Find it, and factorise $P(x)$.`, ...tex(show([a, a, a, b])), worked: `$P''(x) = ${poly(d2)}$, which is $${factors(12, [a, o])}$\n$P(${o}) = ${at(c, o)}$, so that is not it. $P(${a}) = 0$ and $P'(${a}) = 0$ as well, so it is $x = ${a}$\n$${c[0]} \\div ${br(-(a ** 3))} = ${-b}$, so the other factor is $(${lin(1, -b)})$` };
        },
        function equationWithK(rng) {
            const t = ri(rng, 1, 5), k = 2 * t ** 3;
            return { clue: `$x^3 - ${3 * t * t}x + k = 0$ has a double root, and $k > 0$. Find $k$.`, ...tex(`k = ${k}`), worked: `Let $P(x) = x^3 - ${3 * t * t}x + k$. $P'(x) = 3x^2 - ${3 * t * t}$, so $x = ${t}$ or $x = -${t}$\nAt $x = ${t}$: $${t ** 3} - ${3 * t ** 3} + k = 0$, so $k = ${k}$\nAt $x = -${t}$: $k = -${k}$, which is not positive` };
        },
        function prove(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext12 mult proof');
            return [{ clue: 'Prove that if $x = a$ is a double zero of $P(x)$, then $P\'(a) = 0$.', ...say('Proof in the working'), worked: 'Write $P(x) = (x - a)^2Q(x)$\n$P\'(x) = 2(x - a)Q(x) + (x - a)^2Q\'(x)$\nBoth terms have the factor $(x - a)$, so $P\'(a) = 0$' },
                { clue: 'Prove that if $P(a) = 0$ and $P\'(a) = 0$, then $(x - a)^2$ is a factor of $P(x)$.', ...say('Proof in the working'), worked: '$P(a) = 0$, so $P(x) = (x - a)Q(x)$ by the factor theorem\n$P\'(x) = Q(x) + (x - a)Q\'(x)$, so $P\'(a) = Q(a)$, and $Q(a) = 0$\nThen $(x - a)$ is a factor of $Q(x)$, so $(x - a)^2$ is a factor of $P(x)$' },
                { clue: 'Prove that if $x = a$ is a zero of multiplicity $n \\ge 2$ of $P(x)$, with $P(x) = (x - a)^nQ(x)$ and $Q(a) \\ne 0$, then it has multiplicity $n - 1$ as a zero of $P\'(x)$.', ...say('Proof in the working'), worked: '$P\'(x) = n(x - a)^{n-1}Q(x) + (x - a)^nQ\'(x)$\n$P\'(x) = (x - a)^{n-1}R(x)$, where $R(x) = nQ(x) + (x - a)Q\'(x)$\n$R(a) = nQ(a)$, which is not $0$, so the multiplicity is exactly $n - 1$' }][k];
        },
        function quarticTouch(rng) {
            const a = ri(rng, 1, 4), b = -ri(rng, 1, 4), s = a + b, p = a * b, c = expand(a, a, b, b);
            return { clue: `$P(x) = ${poly(c)}$ has two double zeroes. Find them.`, ...say(`$x = ${b}$ and $x = ${a}$`), worked: `$P(x) = (x^2 + px + q)^2$ for some $p$ and $q$\nThe $x^3$ term gives $2p = ${c[3]}$, so $p = ${-s}$. ${s ? `The $x$ term gives $2pq = ${c[1]}$` : `The $x^2$ term gives $2q = ${c[2]}$`}, so $q = ${p}$\n$${poly([p, -s, 1])} = ${show([a, b].sort((x, y) => x - y))}$, so $x = ${b}$ and $x = ${a}$` };
        },
        function twoConditions(rng) {
            const a = signed(rng, 1, 3), b = signed(rng, 1, 4), k = ri(rng, 2, 4), c = expand(a, a, b).map(v => v * k); if (a === b) return null;
            return { clue: `A cubic $P(x)$ has a double zero at $x = ${a}$, a single zero at $x = ${b}$, and $P(0) = ${c[0]}$. Find $P(x)$ in factored form.`, ...tex(`P(x) = ${factors(k, [a, a, b])}`), worked: `$P(x) = k${show([a, a, b])}$\n$P(0) = k \\times ${a * a} \\times ${br(-b)}$, which is $${c[0]}$\n$k = ${c[0]} \\div ${br(-b * a * a)}$, so $k = ${k}$` };
        },
    ],
};

// ── Related rates ───────────────────────────────────────────────────────────────
export const RATES = {
    Easy: [
        function chain(rng) {
            const [y, x] = rcFresh(rng, [['V', 'r'], ['A', 'r'], ['V', 'h'], ['A', 'x'], ['S', 'r'], ['P', 'V']], 'ext12 rr let'), a = ri(rng, 2, 12), b = signed(rng, 2, 9);
            return { clue: `$\\frac{d${y}}{d${x}} = ${a}$ and $\\frac{d${x}}{dt} = ${b}$. Find $\\frac{d${y}}{dt}$.`, ...amount(a * b), worked: `$\\frac{d${y}}{dt} = \\frac{d${y}}{d${x}} \\times \\frac{d${x}}{dt}$: $${a} \\times ${br(b)} = ${a * b}$` };
        },
        function chainBack(rng) {
            const [y, x] = rcFresh(rng, [['V', 'r'], ['A', 'r'], ['V', 'h'], ['A', 'x'], ['S', 'r']], 'ext12 rr back'), a = ri(rng, 2, 12), b = ri(rng, 2, 9);
            return { clue: `$\\frac{d${y}}{d${x}} = ${a}$ and $\\frac{d${y}}{dt} = ${a * b}$. Find $\\frac{d${x}}{dt}$.`, ...amount(b), worked: `$\\frac{d${x}}{dt} = \\frac{d${y}}{dt} \\div \\frac{d${y}}{d${x}}$: $${a * b} \\div ${a} = ${b}$` };
        },
        function squareArea(rng) {
            const x = ri(rng, 3, 15), r = ri(rng, 2, 6);
            return { clue: `The side of a square grows at $${r}$ cm/s. How fast is its area growing when the side is $${x}$ cm?`, ...amount(2 * x * r, ' cm²/s'), worked: `$A = x^2$, so $\\frac{dA}{dt} = 2x \\times \\frac{dx}{dt}$: $2 \\times ${x} \\times ${r} = ${2 * x * r}$ cm²/s` };
        },
        function circleArea(rng) {
            const x = ri(rng, 2, 15), r = ri(rng, 1, 5), what = rcFresh(rng, ['ripple on a pond', 'circular oil spill', 'circular ink stain', 'circular fire front'], 'ext12 rr circle');
            return { clue: `The radius of a ${what} grows at $${r}$ m/s. Find the exact rate of change of its area when the radius is $${x}$ m.`, ...tex(`${piTex(2 * x * r)} \\text{ m²/s}`), worked: `$A = \\pi r^2$, so $\\frac{dA}{dt} = 2\\pi r \\times \\frac{dr}{dt}$: $2\\pi \\times ${x} \\times ${r} = ${piTex(2 * x * r)}$ m²/s` };
        },
        function setUp(rng) {
            const [is, v, w] = rcFresh(rng, [['a sphere of radius $r$', '4\\pi r^2', 'V = \\frac{4}{3}\\pi r^3'], ['a cube of side $x$', '3x^2', 'V = x^3'], ['a hemisphere of radius $r$', '2\\pi r^2', 'V = \\frac{2}{3}\\pi r^3']], 'ext12 rr set'), x = /cube/.test(is) ? 'x' : 'r';
            return { clue: `For ${is}, write $\\frac{dV}{dt}$ in terms of $${x}$ and $\\frac{d${x}}{dt}$.`, ...tex(`${v}\\frac{d${x}}{dt}`), worked: `$${w}$, so $\\frac{dV}{d${x}} = ${v}$. Then use the chain rule` };
        },
    ],
    Medium: [
        function sphereIn(rng) {
            const r = ri(rng, 2, 10), k = ri(rng, 1, 6), v = 4 * k, what = rcFresh(rng, ['A spherical balloon', 'A spherical bubble', 'A spherical weather balloon'], 'ext12 rr sph'), rate = fr(k, r * r);
            return { clue: `${what} is filled at $${v}\\pi$ cm³/s. Find the rate at which its radius is growing when the radius is $${r}$ cm.`, ...tex(`${num(rate)} \\text{ cm/s}`), worked: `$V = \\frac{4}{3}\\pi r^3$, so $\\frac{dV}{dr} = 4\\pi r^2$, which is $${4 * r * r}\\pi$ at $r = ${r}$\n$\\frac{dr}{dt} = ${v}\\pi \\div ${4 * r * r}\\pi$, which is $${num(rate)}$ cm/s` };
        },
        function cubeMelts(rng) {
            const x = ri(rng, 2, 10), k = ri(rng, 1, 5), v = 3 * k * x;
            return { clue: `An ice cube melts so that its volume falls by $${v}$ cm³ per minute, and it stays a cube. How fast is its side shrinking when the side is $${x}$ cm?`, ...tex(`${ratio(k, x)} \\text{ cm/min}`), worked: `$V = x^3$, so $\\frac{dV}{dx} = 3x^2$, which is $${3 * x * x}$ at $x = ${x}$\n$\\frac{dx}{dt} = -${v} \\div ${3 * x * x}$, so the side shrinks at $${ratio(k, x)}$ cm/min` };
        },
        function surfaceArea(rng) {
            const r = ri(rng, 2, 12), k = ri(rng, 1, 5);
            return { clue: `The radius of a sphere grows at $${k}$ mm/s. Find the exact rate of change of its surface area when the radius is $${r}$ mm.`, ...tex(`${8 * r * k}\\pi \\text{ mm²/s}`), worked: `$S = 4\\pi r^2$, so $\\frac{dS}{dr} = 8\\pi r$, which is $${8 * r}\\pi$ at $r = ${r}$\n$\\frac{dS}{dt}$ is $${8 * r}\\pi \\times ${k} = ${8 * r * k}\\pi$ mm²/s` };
        },
        function triangleArea(rng) {
            const x = 2 * ri(rng, 2, 9), k = ri(rng, 1, 5);
            return { clue: `The sides of an equilateral triangle grow at $${k}$ cm/s. Find the exact rate of change of its area when each side is $${x}$ cm.`, ...tex(`${coef(x * k / 2, '\\sqrt{3}')} \\text{ cm²/s}`), worked: `$A = \\frac{\\sqrt{3}}{4}x^2$, so $\\frac{dA}{dx} = \\frac{\\sqrt{3}}{2}x$, which is $${coef(x / 2, '\\sqrt{3}')}$ at $x = ${x}$\nMultiply by $\\frac{dx}{dt} = ${k}$: $${coef(x * k / 2, '\\sqrt{3}')}$ cm²/s` };
        },
        function pointOnCurve(rng) {
            const x = signed(rng, 1, 5), k = ri(rng, 2, 6), a = ri(rng, 1, 4);
            return { clue: `A point moves along $y = ${coef(a, 'x^2')}$ so that $\\frac{dx}{dt} = ${k}$. Find $\\frac{dy}{dt}$ when $x = ${x}$.`, ...amount(2 * a * x * k), worked: `$\\frac{dy}{dx} = ${2 * a}x$, which is $${2 * a * x}$ at $x = ${x}$\n$\\frac{dy}{dt}$ is $${2 * a * x} \\times ${k} = ${2 * a * x * k}$` };
        },
        function coolingValue(rng) {
            const P0 = rc(rng, [18, 20, 22, 24, 25]), A = 5 * ri(rng, 8, 15), h = rc(rng, [0.05, 0.1, 0.2]), t = rc(rng, [5, 10, 15]), v = P0 + A * Math.exp(-h * t);
            return { clue: `A drink cools so that $\\frac{dT}{dt} = -${h}(T - ${P0})$, where $T$ is in °C and $t$ in minutes. It starts at $${P0 + A}$°C. Find its temperature after $${t}$ minutes, to one decimal place.`, ...say(`$${v.toFixed(1)}$°C`), worked: `$T = ${P0} + Ae^{-${h}t}$. At $t = 0$, $A = ${P0 + A} - ${P0}$, which is $${A}$\nAt $t = ${t}$: $${P0} + ${A}e^{-${+(h * t).toFixed(2)}} \\approx ${v.toFixed(1)}$°C` };
        },
    ],
    Hard: [
        function coneFill(rng) {
            const [R, H] = rc(rng, [[3, 6], [4, 8], [5, 10], [3, 9], [4, 12], [6, 12]]), q = H / R, h = q * ri(rng, 1, R - 1), k = ri(rng, 1, 4), v = k, rate = fr(k * q * q, h * h);   // V = πh³/(3q²)
            return { clue: `Water runs into a cone of radius $${R}$ cm and height $${H}$ cm, point down, at $${v === 1 ? '' : v}\\pi$ cm³/s. Find how fast the depth is rising when it is $${h}$ cm.`, ...tex(`${num(rate)} \\text{ cm/s}`), worked: `By similar triangles $r = \\frac{h}{${q}}$, so $V = \\frac{\\pi h^3}{${3 * q * q}}$\n$\\frac{dV}{dh} = \\frac{\\pi h^2}{${q * q}}$, which is $${piTex(h * h, q * q)}$ at $h = ${h}$\n$\\frac{dh}{dt} = ${v === 1 ? '' : v}\\pi \\div ${piTex(h * h, q * q)}$, which is $${num(rate)}$ cm/s`, diagram: { type: 'round-solid', essential: true, unit: 'cm', parts: [{ kind: 'cone', r: R, h: H, down: true }], water: { depth: h, label: 'h' } } };
        },
        function ladder(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]), [x, y] = rc(rng, [[a, b], [b, a]]), k = ri(rng, 1, 3), v = ratio(x * k, y);
            return { clue: `A $${c}$ m ladder leans on a wall. Its foot slides away from the wall at $${k}$ m/s. How fast is the top sliding down when the foot is $${x}$ m from the wall?`, ...tex(`${v} \\text{ m/s}`), worked: `$y = \\sqrt{${c * c} - x^2}$, so $\\frac{dy}{dx} = -\\frac{x}{\\sqrt{${c * c} - x^2}}$\nAt $x = ${x}$ this is $-${ratio(x, y)}$\n$\\frac{dy}{dt} = -${ratio(x, y)} \\times ${k}$, so the top slides down at $${v}$ m/s` };
        },
        function sphereSurface(rng) {
            const r = ri(rng, 2, 12), k = ri(rng, 1, 8);   // dV/dt = kπ → dS/dt = 2kπ/r
            return { clue: `The volume of a sphere grows at $${k === 1 ? '' : k}\\pi$ cm³/s. How fast is its surface area growing when the radius is $${r}$ cm?`, ...tex(`${piTex(2 * k, r)} \\text{ cm²/s}`), worked: `$\\frac{dV}{dr} = 4\\pi r^2$ gives $\\frac{dr}{dt} = ${k === 1 ? '' : k}\\pi \\div ${4 * r * r}\\pi$, which is $${ratio(k, 4 * r * r)}$\n$S = 4\\pi r^2$, so $\\frac{dS}{dr} = 8\\pi r$, which is $${8 * r}\\pi$\n$\\frac{dS}{dt}$ is $${8 * r}\\pi \\times ${ratio(k, 4 * r * r)} = ${piTex(2 * k, r)}$ cm²/s` };
        },
        function angleRate(rng) {
            const d = 50 * ri(rng, 1, 6), k = ri(rng, 2, 9), [g, s, w] = rc(rng, [[1, [1, 2], '\\frac{\\pi}{4}'], [3, [1, 4], '\\frac{\\pi}{3}']]), v = ratio(k * s[0], d * s[1]);
            return { clue: `A drone rises straight up at $${k}$ m/s from a point $${d}$ m from an observer on level ground. Find the rate of change of the angle of elevation $\\theta$, in radians per second, when $\\theta = ${w}$.`, ...tex(`${v} \\text{ radians per second}`), worked: `$h = ${d}\\tan\\theta$, so $\\frac{dh}{d\\theta} = ${d}\\sec^2\\theta$\nAt $\\theta = ${w}$, $\\sec^2\\theta = ${1 + g}$, so $\\frac{dh}{d\\theta} = ${d * (1 + g)}$\n$\\frac{d\\theta}{dt} = ${k} \\div ${d * (1 + g)}$, which is $${v}$` };
        },
        function findCoolingK(rng) {
            const P0 = rc(rng, [20, 22, 25]), A = 20 * ri(rng, 2, 4), m = rc(rng, [0.5, 0.25, 0.75]), t = rc(rng, [5, 8, 10, 12]), B = A * m, k = Math.log(1 / m) / t, t2 = 2 * t, v = P0 + A * m * m;
            return { clue: `A metal bar cools in a room at $${P0}$°C, with $\\frac{dT}{dt} = k(${P0} - T)$. It falls from $${P0 + A}$°C to $${P0 + B}$°C in $${t}$ minutes. Find $k$ to three decimal places, and the temperature after $${t2}$ minutes.`, ...say(`$k \\approx ${k.toFixed(3)}$, and $${+v.toFixed(2)}$°C`), worked: `$T = ${P0} + ${A}e^{-kt}$\n$${A}e^{-${t}k} = ${B}$, so $e^{-${t}k} = ${m}$ and $k = -\\frac{1}{${t}}\\ln ${m} \\approx ${k.toFixed(3)}$\n$e^{-${t2}k} = ${m}^2$, so $T = ${P0} + ${A} \\times ${m * m} = ${+v.toFixed(2)}$°C` };
        },
        function troughFill(rng) {
            const L = ri(rng, 2, 6), h = rc(rng, [0.2, 0.4, 0.5]), k = ri(rng, 1, 4);
            return { clue: `A trough is $${L}$ m long. Its ends are triangles whose width is always twice the depth. Water runs in at $${k}$ m³ per minute. How fast is the depth $h$ rising when it is $${h}$ m?`, ...tex(`${ratio(k * 10, Math.round(20 * L * h))} \\text{ m/min}`), worked: `$V = \\frac{1}{2} \\times 2h \\times h \\times ${L}$, which is $${L}h^2$\n$\\frac{dV}{dh} = ${2 * L}h$, which is $${+(2 * L * h).toFixed(2)}$ at $h = ${h}$\n$\\frac{dh}{dt} = ${k} \\div ${+(2 * L * h).toFixed(2)}$, which is $${ratio(k * 10, Math.round(20 * L * h))}$ m/min` };
        },
    ],
};

// ── Areas between curves and volumes ────────────────────────────────────────────
const solid = (of, on, extra = {}) => { const ys = [0, 0.25, 0.5, 0.75, 1].map(t => at(of.c, on[0] + (on[1] - on[0]) * t)), m = Math.max(...ys.map(Math.abs)); return { type: 'revolution', of, on, x: [Math.min(0, on[0]), on[1] + (on[1] - on[0]) * 0.25], y: [-m * 1.2, m * 1.2], W: 176, H: 130, xTicks: on.filter(v => v).map(v => ({ at: v, s: String(v) })), yTicks: [], ...extra }; };
/** ∫ of a whole-number polynomial, as [p, q]. */
const area = (c, a, b) => { const F = ipoly(c).map(v => fr(...[v].flat())), D = F.reduce((d, [, q]) => d * q, 1), v = (x) => F.reduce((s, [p, q], i) => s + p * (D / q) * x ** i, 0); return fr(v(b) - v(a), D); };
export const AREA_VOLUME = {
    Easy: [
        function volumeLine(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 5), v = [a * a * b ** 3, 3];
            return { clue: `The line $y = ${coef(a, 'x')}$ from $x = 0$ to $x = ${b}$ is rotated about the $x$-axis. Find the exact volume.`, ...cubic(...v), worked: `$V = \\pi\\int_0^{${b}} ${coef(a * a, 'x^2')}\\,dx$: $\\pi${bar(a * a === 1 ? '\\frac{x^3}{3}' : a * a % 3 ? `\\frac{${a * a}x^3}{3}` : coef(a * a / 3, 'x^3'), 0, b)} = ${piTex(...v)}$`, answerDiagram: solid(P(0, a), [0, b]) };
        },
        function volumeRoot(rng) {
            const a = ri(rng, 1, 6), b = ri(rng, 1, 6), v = [a * b * b, 2];
            return { clue: `The curve $y = \\sqrt{${coef(a, 'x')}}$ from $x = 0$ to $x = ${b}$ is rotated about the $x$-axis. Find the exact volume.`, ...cubic(...v), worked: `$y^2 = ${coef(a, 'x')}$, so $V = \\pi\\int_0^{${b}} ${coef(a, 'x')}\\,dx$: $${ratio(a, 2) === '1' ? '' : ratio(a, 2)}\\pi \\times ${b * b} = ${piTex(...v)}$` };
        },
        function setUpVolume(rng) {
            const a = ri(rng, 0, 2), b = a + ri(rng, 1, 4), [y, y2] = rcFresh(rng, [['x^2', 'x^4'], ['x^3', 'x^6'], ['e^x', 'e^{2x}'], ['\\sqrt{x}', 'x'], ['2x', '4x^2'], ['x + 1', '(x + 1)^2'], ['3x^2', '9x^4']], 'ext12 vol set');
            return { clue: `Write the integral for the volume when $y = ${y}$, from $x = ${a}$ to $x = ${b}$, is rotated about the $x$-axis.`, ...tex(`V = \\pi\\int_{${a}}^{${b}} ${y2}\\,dx`), worked: `$V = \\pi\\int y^2\\,dx$, and $y^2 = ${y2}$` };
        },
        function setUpArea(rng) {
            const k = ri(rng, 1, 8), x = `${k}`, kk = rc(rng, [0, 1]);
            return kk ? { clue: `The curves $y = x^2$ and $y = ${coef(k, 'x')}$ meet at $x = 0$ and $x = ${x}$. Write the integral for the area between them.`, ...tex(`\\int_0^{${x}} (${coef(k, 'x')} - x^2)\\,dx`), worked: `Between the crossings the line is above the curve, so take top minus bottom: $${coef(k, 'x')} - x^2$` } : { clue: `The curves $y = x^2$ and $y = ${k * k}$ meet at $x = -${k}$ and $x = ${k}$. Write the integral for the area between them.`, ...tex(`\\int_{-${k}}^{${k}} (${k * k} - x^2)\\,dx`), worked: `Between the crossings the line is above the curve, so take top minus bottom: $${k * k} - x^2$` };
        },
        function volumeConstant(rng) {
            const r = ri(rng, 2, 8), h = ri(rng, 2, 9);
            return { clue: `The line $y = ${r}$ from $x = 0$ to $x = ${h}$ is rotated about the $x$-axis. Name the solid, and find its exact volume.`, ...say(`Cylinder, $${piTex(r * r * h)}$ cubic units`), worked: `$V = \\pi\\int_0^{${h}} ${r}^2\\,dx$: $\\pi \\times ${r * r} \\times ${h} = ${piTex(r * r * h)}$. It is a cylinder of radius $${r}$ and height $${h}$` };
        },
        function findCrossings(rng) {
            const a = ri(rng, -4, 1), b = a + ri(rng, 2, 5), [m, c] = [a + b, -a * b];
            return { clue: `The area between $y = x^2$ and $y = ${lin(m, c)}$ is $\\int_a^b (${poly([c, m, -1])})\\,dx$. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `The limits are where the graphs meet. $x^2 = ${lin(m, c)}$ gives $${poly([-c, -m, 1])} = 0$, which is $${show([a, b])} = 0$` };
        },
    ],
    Medium: [
        function curveAndLine(rng) {
            const a = ri(rng, -3, 0), b = a + ri(rng, 2, 4), m = a + b, c = -a * b, v = fr((b - a) ** 3, 6), lo = Math.min(a * a, b * b, 0), hi = Math.max(a * a, b * b);
            return { clue: `Find the area between $y = x^2$ and $y = ${lin(m, c)}$.`, ...units(...v), worked: `$${poly([-c, -m, 1])} = 0$ gives $x = ${a}$ and $x = ${b}$. The line is above the curve\n$\\int_{${a}}^{${b}} (${poly([c, m, -1])})\\,dx = ${num(v)}$`, answerDiagram: { type: 'curves', essential: true, x: [Math.min(a, 0) - 0.8, b + 0.8], y: [lo - 1, hi + 2], W: 176, H: 130, curves: [{ f: 'poly', c: [0, 0, 1], label: 'y = x²' }, { f: 'poly', c: [c, m], color: 'm', label: graphName([c, m]) }], shade: [{ on: 1, and: 0, x: [a, b] }], xTicks: [a, b].filter(x => x).map(x => ({ at: x, s: String(x).replace('-', '−') })) } };
        },
        function aboutY(rng) {
            const k = ri(rng, 1, 5), b = ri(rng, 1, 6), v = [b * b, 2 * k];
            return { clue: `The curve $y = ${coef(k, 'x^2')}$ from $y = 0$ to $y = ${b}$ is rotated about the $y$-axis. Find the exact volume.`, ...cubic(...v), worked: `$x^2 = ${k === 1 ? 'y' : `\\frac{y}{${k}}`}$, so $V = \\pi\\int_0^{${b}} ${k === 1 ? 'y' : `\\frac{y}{${k}}`}\\,dy$\n$\\pi${bar(`\\frac{y^2}{${2 * k}}`, 0, b)} = ${piTex(...v)}$` };
        },
        function volumeParabola(rng) {
            const a = ri(rng, 1, 3), b = ri(rng, 1, 3), v = [a * a * b ** 5, 5];
            return { clue: `The region under $y = ${coef(a, 'x^2')}$ from $x = 0$ to $x = ${b}$ is rotated about the $x$-axis. Find the exact volume.`, ...cubic(...v), worked: `$V = \\pi\\int_0^{${b}} ${coef(a * a, 'x^4')}\\,dx$\n$\\pi${bar(a === 1 ? '\\frac{x^5}{5}' : `\\frac{${a * a}x^5}{5}`, 0, b)} = ${piTex(...v)}$`, answerDiagram: solid(P(0, 0, a), [0, b]) };
        },
        function volumeExp(rng) {
            const k = ri(rng, 1, 4), b = ri(rng, 1, 4), h = ratio(1, 2 * k);
            return { clue: `The region under $y = e^{${coef(k, 'x')}}$ from $x = 0$ to $x = ${b}$ is rotated about the $x$-axis. Find the exact volume.`, ...tex(`${piTex(1, 2 * k)}(e^{${2 * k * b}} - 1) \\text{ cubic units}`), worked: `$y^2 = e^{${2 * k}x}$, so $V = \\pi\\int_0^{${b}} e^{${2 * k}x}\\,dx$\n$\\pi \\times ${h}${bar(`e^{${2 * k}x}`, 0, b)} = ${piTex(1, 2 * k)}(e^{${2 * k * b}} - 1)$` };
        },
        function volumeReciprocal(rng) {
            const k = ri(rng, 1, 6), a = ri(rng, 1, 3), b = a * ri(rng, 2, 4), v = fr(k * k * (b - a), a * b);
            return { clue: `The curve $y = \\frac{${k}}{x}$ from $x = ${a}$ to $x = ${b}$ is rotated about the $x$-axis. Find the exact volume.`, ...cubic(...v), worked: `$V = \\pi\\int_{${a}}^{${b}} \\frac{${k * k}}{x^2}\\,dx$\n$\\pi${bar(`-\\frac{${k * k}}{x}`, a, b)}$ is $\\pi\\left(-${ratio(k * k, b)} + ${ratio(k * k, a)}\\right) = ${piTex(...v)}$` };
        },
        function trigArea(rng) {
            const k = ri(rng, 1, 6), on = rc(rng, [0, 1]);
            return on ? { clue: `Find the exact area between $y = ${coef(k, '\\cos x')}$ and $y = ${coef(k, '\\sin x')}$ from $x = 0$ to $x = \\frac{\\pi}{4}$.`, ...tex(`${k === 1 ? '\\sqrt{2} - 1' : `${k}(\\sqrt{2} - 1)`} \\text{ square units}`), worked: `The cosine is above the sine here\n$${k === 1 ? '' : k}${bar('\\sin x + \\cos x', 0, '\\frac{\\pi}{4}')}$ is $${k === 1 ? '' : k}\\left(\\frac{1}{\\sqrt{2}} + \\frac{1}{\\sqrt{2}} - 1\\right)$, which is $${k === 1 ? '\\sqrt{2} - 1' : `${k}(\\sqrt{2} - 1)`}$` } : { clue: `Find the exact area between $y = ${coef(k, '\\sin x')}$ and $y = ${coef(k, '\\cos x')}$ from $x = \\frac{\\pi}{4}$ to $x = \\frac{5\\pi}{4}$.`, ...tex(`${coef(2 * k, '\\sqrt{2}')} \\text{ square units}`), worked: `The sine is above the cosine here\n$${k === 1 ? '' : k}${bar('-\\cos x - \\sin x', '\\frac{\\pi}{4}', '\\frac{5\\pi}{4}')}$ is $${k === 1 ? '' : k}(\\sqrt{2} + \\sqrt{2})$, which is $${coef(2 * k, '\\sqrt{2}')}$` };
        },
    ],
    Hard: [
        function twoParabolas(rng) {
            const a = ri(rng, -2, 0), b = a + ri(rng, 2, 4), p = ri(rng, 1, 2), q = ri(rng, 1, 2), s = p + q, B = ri(rng, -2, 2), C = ri(rng, -2, 4), up = [C, B, p], d = [-a * b * s, (a + b) * s, -s], dn = up.map((v, i) => v + d[i]), v = fr(s * (b - a) ** 3, 6);
            return { clue: `Find the area between $y = ${poly(up)}$ and $y = ${poly(dn)}$.`, ...units(...v), worked: `They meet where $${poly(d.map(t => -t))} = 0$, at $x = ${a}$ and $x = ${b}$\nThe second curve is above: area $= \\int_{${a}}^{${b}} (${poly(d)})\\,dx$\n$${bar(poly(ipoly(d)), a, b)} = ${num(v)}$` };
        },
        function washer(rng) {
            const k = ri(rng, 1, 4), v = [2 * k ** 5, 15];
            return { clue: `The region between $y = ${coef(k, 'x')}$ and $y = x^2$ is rotated about the $x$-axis. Find the exact volume.`, ...cubic(...v), worked: `They meet at $x = 0$ and $x = ${k}$, with the line outside\n$V = \\pi\\int_0^{${k}} (${coef(k * k, 'x^2')} - x^4)\\,dx$\n$\\pi${bar(`${k * k === 1 ? '\\frac{x^3}{3}' : k * k % 3 ? `\\frac{${k * k}x^3}{3}` : coef(k * k / 3, 'x^3')} - \\frac{x^5}{5}`, 0, k)} = ${piTex(...v)}$`, answerDiagram: solid(P(0, k), [0, k], { inner: P(0, 0, 1) }) };
        },
        function washerAboutY(rng) {
            const k = ri(rng, 1, 5), v = [k ** 4, 6];   // between y = x² and y = kx about y: ∫0^{k²} (y - y²/k²) dy = k⁴/2 - k⁴/3
            return { clue: `The region between $y = x^2$ and $y = ${coef(k, 'x')}$ is rotated about the $y$-axis. Find the exact volume.`, ...cubic(...v), worked: `They meet at $y = 0$ and $y = ${k * k}$. The outer curve has $x^2 = y$ and the inner has $x^2 = ${k === 1 ? 'y^2' : `\\frac{y^2}{${k * k}}`}$\n$V = \\pi\\int_0^{${k * k}} \\left(y - ${k === 1 ? 'y^2' : `\\frac{y^2}{${k * k}}`}\\right)dy$\n$\\pi${bar(`\\frac{y^2}{2} - \\frac{y^3}{${3 * k * k}}`, 0, k * k)} = ${piTex(...v)}$` };
        },
        function proveFormula(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext12 vol proof');
            return [{ clue: 'Rotate $y = \\sqrt{r^2 - x^2}$ about the $x$-axis to prove that a sphere of radius $r$ has volume $\\frac{4}{3}\\pi r^3$.', ...say('Proof in the working'), worked: '$V = \\pi\\int_{-r}^{r} (r^2 - x^2)\\,dx$\n$\\pi\\left[r^2x - \\frac{x^3}{3}\\right]_{-r}^{r}$ is $\\pi\\left(\\frac{2r^3}{3} + \\frac{2r^3}{3}\\right)$\nThis is $\\frac{4}{3}\\pi r^3$' },
                { clue: 'Rotate $y = \\frac{r}{h}x$ about the $x$-axis to prove that a cone of radius $r$ and height $h$ has volume $\\frac{1}{3}\\pi r^2h$.', ...say('Proof in the working'), worked: '$V = \\pi\\int_0^h \\frac{r^2}{h^2}x^2\\,dx$\n$\\frac{\\pi r^2}{h^2}\\left[\\frac{x^3}{3}\\right]_0^h$ is $\\frac{\\pi r^2}{h^2} \\times \\frac{h^3}{3}$\nThis is $\\frac{1}{3}\\pi r^2h$' },
                { clue: 'Water fills a hemispherical bowl of radius $r$ to a depth $h$. Use the circle $x^2 + y^2 = r^2$ to prove that its volume is $\\pi\\left(rh^2 - \\frac{h^3}{3}\\right)$.', ...say('Proof in the working'), worked: 'Rotate about the $y$-axis, from $y = -r$ to $y = -r + h$: $V = \\pi\\int_{-r}^{-r + h} (r^2 - y^2)\\,dy$\nLet $u = y + r$. Then $r^2 - y^2 = 2ru - u^2$, and $u$ goes from $0$ to $h$\n$\\pi\\left[ru^2 - \\frac{u^3}{3}\\right]_0^h$ is $\\pi\\left(rh^2 - \\frac{h^3}{3}\\right)$' }][k];
        },
        function unknownLimitVolume(rng) {
            const a = ri(rng, 1, 5), k = ri(rng, 2, 7), v = [a * k * k, 2];
            return { clue: `The region under $y = \\sqrt{${coef(a, 'x')}}$ from $x = 0$ to $x = k$ is rotated about the $x$-axis. The volume is $${piTex(...v)}$ cubic units. Find $k$.`, ...tex(`k = ${k}`), worked: `$V = \\pi\\int_0^k ${coef(a, 'x')}\\,dx$, which is $\\frac{${a === 1 ? '' : a}\\pi k^2}{2}$\n$\\frac{${a === 1 ? '' : a}\\pi k^2}{2} = ${piTex(...v)}$, so $k^2 = ${k * k}$\n$k > 0$, so $k = ${k}$` };
        },
        function vase(rng) {
            const a = ri(rng, 1, 3), h = ri(rng, 2, 6), b = ri(rng, 1, 5), v = area([b, a], 0, h);
            return { clue: `A vase is made by rotating $x^2 = ${join(coef(a, 'y'), b)}$, from $y = 0$ to $y = ${h}$, about the $y$-axis. Lengths are in cm. Find its exact volume and its capacity to the nearest mL.`, ...say(`$${piTex(...v)}$ cm³, about $${Math.round(Math.PI * v[0] / v[1])}$ mL`), worked: `$V = \\pi\\int_0^{${h}} (${join(coef(a, 'y'), b)})\\,dy$\n$\\pi${bar(poly(ipoly([b, a]), 'y'), 0, h)} = ${piTex(...v)}$ cm³\n$1$ cm³ holds $1$ mL: $${piTex(...v)} \\approx ${Math.round(Math.PI * v[0] / v[1])}$` };
        },
    ],
};

// ── Differential equations ──────────────────────────────────────────────────────
const FIELDS = [
    { eq: 'x', dx: P(0, 1), why: 'The slope is $0$ down the $y$-axis and depends only on $x$' },
    { eq: '-x', dx: P(0, -1), why: 'The slope is $0$ down the $y$-axis and falls as $x$ grows' },
    { eq: 'y', dy: P(0, 1), why: 'The slope is $0$ along the $x$-axis and depends only on $y$' },
    { eq: '-y', dy: P(0, -1), why: 'The slope is $0$ along the $x$-axis, negative above it and positive below it' },
    { eq: 'xy', dx: P(0, 1), dy: P(0, 1), why: 'The slope is $0$ on both axes and positive in the first quadrant' },
    { eq: '-xy', dx: P(0, -1), dy: P(0, 1), why: 'The slope is $0$ on both axes and negative in the first quadrant' },
    { eq: 'x^2', dx: P(0, 0, 1), why: 'The slope depends only on $x$, and it is never negative' },
    { eq: 'y(2 - y)', dy: P(0, 2, -1), why: 'The slope is $0$ along $y = 0$ and $y = 2$, and depends only on $y$' },
];
const field = (F, more = {}) => ({ type: 'slope-field', essential: true, x: [-3, 3], y: [-3, 3], W: 170, H: 170, ...(F.dx ? { dx: F.dx } : {}), ...(F.dy ? { dy: F.dy } : {}), ...more });
export const DIFF_EQ = {
    Easy: [
        function order(rng) {
            const [e, v] = rcFresh(rng, [['\\frac{dy}{dx} = 3xy', 1], ["y'' + 4y = 0", 2], ['\\frac{d^2y}{dx^2} = \\left(\\frac{dy}{dx}\\right)^3', 2], ["y' = x^2 + y^2", 1], ["y''' - y' = x", 3], ['\\left(\\frac{dy}{dx}\\right)^2 = 1 - y^2', 1], ['\\frac{d^3y}{dx^3} + y^4 = 0', 3]], 'ext12 de order');
            return { clue: `What is the order of the differential equation $${e}$?`, ...amount(v), worked: `The highest derivative in it is the ${['', 'first', 'second', 'third'][v]}, so the order is $${v}$` };
        },
        function direct(rng) {
            const a = ri(rng, 1, 5), b = signed(rng, 1, 9), x0 = ri(rng, 0, 2), y0 = signed(rng, 1, 9), F = [0, b, a], c = y0 - at(F, x0);
            return { clue: `Solve $\\frac{dy}{dx} = ${lin(2 * a, b)}$, given that $y = ${y0}$ when $x = ${x0}$.`, ...tex(`y = ${poly([c, b, a])}`), worked: `Integrate: $y = ${poly(F)} + C$. At $x = ${x0}$: $${at(F, x0)} + C = ${y0}$, so $C = ${c}$` };
        },
        function exponential(rng) {
            const k = signed(rng, 2, 9), A = ri(rng, 2, 9);
            return { clue: `Solve $\\frac{dy}{dx} = ${k}y$, given that $y = ${A}$ when $x = 0$.`, ...tex(`y = ${A}e^{${k}x}`), worked: `The solution of $\\frac{dy}{dx} = ky$ is $y = Ae^{kx}$. Here $k = ${k}$, and $A = ${A}$ from $x = 0$` };
        },
        function verify(rng) {
            const k = ri(rng, 2, 9), f = rc(rng, [0, 1]);
            return f ? { ...mcq(rng, `Which function satisfies $\\frac{dy}{dx} = ${k}y$?`, [`$y = e^{${k}x}$`, `$y = ${k}e^x$`, `$y = e^{-${k}x}$`, `$y = x^${k}$`]), worked: `The derivative of $e^{${k}x}$ is $${k}e^{${k}x}$, which is $${k}y$` } : { ...mcq(rng, `Which function satisfies $\\frac{d^2y}{dx^2} = -${k * k}y$?`, [`$y = \\sin ${k}x$`, `$y = e^{${k}x}$`, `$y = \\sin ${k * k}x$`, `$y = x^${k}$`]), worked: `Differentiating $\\sin ${k}x$ twice gives $-${k}^2\\sin ${k}x$, and $${k}^2 = ${k * k}$` };
        },
        function slopeAtPoint(rng) {
            const [e, f] = rcFresh(rng, [['x + y', (x, y) => x + y], ['xy', (x, y) => x * y], ['x - 2y', (x, y) => x - 2 * y], ['x^2 - y', (x, y) => x * x - y], ['y(3 - x)', (x, y) => y * (3 - x)]], 'ext12 de slope'), x = signed(rng, 1, 5), y = signed(rng, 1, 5), v = f(x, y);
            return { clue: `A slope field is drawn for $\\frac{dy}{dx} = ${e}$. What is the slope of its line at $(${x}, ${y})$?`, ...amount(v), worked: `Put $x = ${x}$ and $y = ${y}$ into $${e}$. The slope is $${v}$` };
        },
        function constantSolution(rng) {
            const k = ri(rng, 2, 9), a = signed(rng, 1, 9);
            return { clue: `Find the constant solution of $\\frac{dy}{dx} = ${k}(y ${a < 0 ? '+' : '-'} ${Math.abs(a)})$.`, ...tex(`y = ${a}`), worked: `A constant has $\\frac{dy}{dx} = 0$, so $y ${a < 0 ? '+' : '-'} ${Math.abs(a)} = 0$ and $y = ${a}$` };
        },
    ],
    Medium: [
        function matchField(rng) {
            const F = rcFresh(rng, FIELDS, 'ext12 de field'), rest = FIELDS.filter(g => g !== F).sort(() => rng() - 0.5).slice(0, 3);
            return { ...mcq(rng, 'Which differential equation has this slope field?', [F, ...rest].map(g => `$\\frac{dy}{dx} = ${g.eq}$`)), worked: F.why, diagram: field(F) };
        },
        function sketchSolution(rng) {
            const F = rcFresh(rng, FIELDS.slice(0, 6), 'ext12 de sketch'), [x0, y0] = rc(rng, [[0, 1], [0, -1], [0, 2], [0, -2]]);
            return { clue: `This is the slope field of $\\frac{dy}{dx} = ${F.eq}$. Sketch the solution curve through $(${x0}, ${y0})$.`, ...say('Curve drawn on the field'), worked: `Start at $(${x0}, ${y0})$ and follow the lines in both directions, staying parallel to those nearby`, diagram: field(F), answerDiagram: field(F, { solutions: [[x0, y0]] }) };
        },
        function shifted(rng) {
            const a = signed(rng, 1, 9), k = signed(rng, 1, 5), A = signed(rng, 1, 9), s = (t) => `${t} ${a < 0 ? '+' : '-'} ${Math.abs(a)}`;
            return { clue: `Solve $\\frac{dy}{dx} = ${k === 1 ? s('y') : coef(k, `(${s('y')})`)}$, given that $y = ${a + A}$ when $x = 0$.`, ...tex(`y = ${join(a, coef(A, `e^{${coef(k, 'x')}}`))}`), worked: `$\\int \\frac{1}{${s('y')}}\\,dy = ${coef(k, 'x')} + C$, so $\\ln|${s('y')}| = ${coef(k, 'x')} + C$\n$${s('y')} = Ae^{${coef(k, 'x')}}$. At $x = 0$, $A = ${s(a + A)}$, which is $${A}$` };
        },
        function separable(rng) {
            const k = ri(rng, 1, 5), A = ri(rng, 2, 9), n = ri(rng, 1, 2);   // y' = (n+1)k x^n y
            return { clue: `Solve $\\frac{dy}{dx} = ${coef((n + 1) * k, pow(n))}y$, given that $y = ${A}$ when $x = 0$.`, ...tex(`y = ${A}e^{${coef(k, pow(n + 1))}}`), worked: `$\\int \\frac{1}{y}\\,dy = \\int ${coef((n + 1) * k, pow(n))}\\,dx$, so $\\ln|y| = ${coef(k, pow(n + 1))} + C$\n$y = Ae^{${coef(k, pow(n + 1))}}$, and $A = ${A}$ from $x = 0$` };
        },
        function squareY(rng) {
            const c = ri(rng, 1, 5), k = ri(rng, 1, 4), K = 2 * ri(rng, 1, 4);
            return rc(rng, [0, 1]) ? { clue: `Solve $\\frac{dy}{dx} = ${k === 1 ? '' : k}y^2$, given that $y = ${ratio(1, c)}$ when $x = 0$.`, ...tex(`y = \\frac{1}{${c} - ${coef(k, 'x')}}`), worked: `$\\int y^{-2}\\,dy = ${coef(k, 'x')} + C$, so $-\\frac{1}{y} = ${coef(k, 'x')} + C$\nAt $x = 0$, $C = -${c}$, so $\\frac{1}{y} = ${c} - ${coef(k, 'x')}$` } : { clue: `Solve $\\frac{dy}{dx} = \\frac{${K}x}{y}$, given that $y = ${c}$ when $x = 0$.`, ...tex(`y = \\sqrt{${K}x^2 + ${c * c}}`), worked: `$\\int y\\,dy = \\int ${K}x\\,dx$, so $y^2 = ${K}x^2 + C$\nAt $x = 0$, $C = ${c * c}$. $y > 0$ there, so take the positive root` };
        },
        function checkSolution(rng) {
            const a = ri(rng, 2, 4), b = ri(rng, 1, 3), m = [a, -b], s = a - b, p = -a * b;
            return { clue: `Find the two values of $k$ for which $y = e^{kx}$ satisfies $${join('y\'\'', coef(-s, "y'"), coef(p, 'y'))} = 0$.`, ...say(`$k = ${m[1]}$ and $k = ${m[0]}$`), worked: `$y' = ke^{kx}$ and $y'' = k^2e^{kx}$\nDivide by $e^{kx}$: $${join('k^2', coef(-s, 'k'), p)} = 0$, which is $(k ${b < 0 ? '-' : '+'} ${b})(k - ${a}) = 0$` };
        },
    ],
    Hard: [
        function logistic(rng) {
            const A = rc(rng, [2, 3, 4, 5, 9]), N = rc(rng, [100, 200, 500, 1000]) * 1, n0 = N / (A + 1); if (n0 % 1) return null;
            const k = rc(rng, [0.1, 0.2, 0.3, 0.5]), t = ri(rng, 3, 9), v = Math.round(N / (1 + A * Math.exp(-k * t))), what = rcFresh(rng, ['fish in a lake', 'rabbits on an island', 'people with a virus in a town', 'koalas in a reserve'], 'ext12 de logi');
            return { clue: `The number of ${what} is modelled by $N = \\frac{${N}}{1 + Ae^{-${k}t}}$, with $N = ${n0}$ at $t = 0$. Find $A$, the number when $t = ${t}$, and the limit of $N$.`, ...say(`$A = ${A}$, $N \\approx ${v}$, limit $${N}$`), worked: `$t = 0$: $\\frac{${N}}{1 + A} = ${n0}$, so $1 + A = ${A + 1}$ and $A = ${A}$\n$t = ${t}$: $N = \\frac{${N}}{1 + ${A}e^{-${+(k * t).toFixed(1)}}} \\approx ${v}$\nAs $t$ grows the exponential goes to $0$, so $N$ approaches $${N}$`, answerDiagram: { type: 'curves', essential: true, x: [0, 30], y: [0, N * 1.2], W: 176, H: 120, curves: [{ f: 'logistic', A, r: k, C: N }], xTicks: [{ at: 10, s: '10' }, { at: 20, s: '20' }], yTicks: [{ at: N, s: String(N) }] } };
        },
        function logisticSolve(rng) {
            const a = ri(rng, 2, 6), A = ri(rng, 1, 5);   // y' = y(a - y), y(0) = a/(1+A)
            return { clue: `Use $\\frac{1}{y(${a} - y)} = \\frac{1}{${a}}\\left(\\frac{1}{y} + \\frac{1}{${a} - y}\\right)$ to solve $\\frac{dy}{dx} = y(${a} - y)$, given $y(0) = ${ratio(a, A + 1)}$.`, ...tex(`y = \\frac{${a}}{1 + ${A === 1 ? '' : A}e^{-${a}x}}`), worked: `$\\frac{1}{${a}}\\left(\\ln y - \\ln(${a} - y)\\right) = x + C$, for $0 < y < ${a}$\n$\\frac{${a} - y}{y} = Be^{-${a}x}$. At $x = 0$, $B = ${A}$\n$\\frac{${a}}{y} = 1 + ${A === 1 ? '' : A}e^{-${a}x}$, and the reciprocal gives $y$` };
        },
        function tanSolution(rng) {
            const k = rc(rng, [0, 1]), a = ri(rng, 1, 5);
            return k ? { clue: `Solve $\\frac{dy}{dx} = ${a * a} + y^2$, given that $y = 0$ when $x = 0$.`, ...tex(`y = ${coef(a, `\\tan ${coef(a, 'x')}`)}`), worked: `$\\int \\frac{1}{${a * a} + y^2}\\,dy = x + C$\n${a === 1 ? '$\\tan^{-1} y = x + C$' : `$\\frac{1}{${a}}\\tan^{-1}\\frac{y}{${a}} = x + C$`}, and $C = 0$ from $x = 0$\n${a === 1 ? '$y = \\tan x$' : `$\\frac{y}{${a}} = \\tan ${a}x$, so $y = ${a}\\tan ${a}x$`}` } : { clue: `Solve $\\frac{dy}{dx} = ${coef(2 * a, 'x')}(1 + y^2)$, given that $y = 0$ when $x = 0$.`, ...tex(`y = \\tan(${coef(a, 'x^2')})`), worked: `$\\int \\frac{1}{1 + y^2}\\,dy = \\int ${2 * a}x\\,dx$\n$\\tan^{-1} y = ${coef(a, 'x^2')} + C$\n$C = 0$ from $x = 0$, so $y = \\tan(${coef(a, 'x^2')})$` };
        },
        function mixing(rng) {
            const V = rc(rng, [100, 200, 500]), r = rc(rng, [5, 10, 20]), c = ri(rng, 2, 6), t = rc(rng, [10, 20, 30]), lim = V * c, k = r / V, v = lim * (1 - Math.exp(-k * t));
            return { clue: `A tank holds $${V}$ L of fresh water. Brine with $${c}$ g of salt per litre runs in at $${r}$ L/min, and the mixture runs out at the same rate. The salt $S$ g satisfies $\\frac{dS}{dt} = ${r * c} - ${k}S$. Find $S$ after $${t}$ minutes, to the nearest gram.`, ...amount(Math.round(v), ' g'), worked: `Write it as $\\frac{dS}{dt} = -${k}(S - ${lim})$, so $S = ${lim} + Ae^{-${k}t}$\n$S = 0$ at $t = 0$, so $A = -${lim}$\n$S = ${lim}(1 - e^{-${+(k * t).toFixed(3)}}) \\approx ${Math.round(v)}$ g` };
        },
        function trigSeparable(rng) {
            const k = ri(rng, 1, 5), A = ri(rng, 2, 9), f = rc(rng, ['cos', 'sin']);
            return { clue: `Solve $\\frac{dy}{dx} = ${k === 1 ? '' : k}y\\${f} x$, given that $y = ${A}$ when $x = ${f === 'cos' ? '0' : '\\frac{\\pi}{2}'}$.`, ...tex(f === 'cos' ? `y = ${A}e^{${coef(k, '\\sin x')}}` : `y = ${A}e^{-${coef(k, '\\cos x')}}`), worked: `$\\int \\frac{1}{y}\\,dy = \\int ${k === 1 ? '' : k}\\${f} x\\,dx$\n$\\ln|y| = ${f === 'cos' ? coef(k, '\\sin x') : `-${coef(k, '\\cos x')}`} + C$, so $y = Be^{${f === 'cos' ? coef(k, '\\sin x') : `-${coef(k, '\\cos x')}`}}$\n${f === 'cos' ? '$\\sin 0 = 0$' : '$\\cos\\frac{\\pi}{2} = 0$'}, so $B = ${A}$` };
        },
    ],
};
