// generators/topics/senior/adv11Transform.js — Year 11 Advanced, Graph transformations (MAV-11-03).
// Trigonometric functions are left out: the syllabus keeps those for Year 12.
//   Easy   — one transformation
//   Medium — read one from a graph or a rule, or two that don't affect each other
//   Hard   — an order that matters, an unknown to find, a circle in general form

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { br, pt, ratio } from '../../shared/lineTex.js';
import { coef, join, lin, num, poly, root, surd, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const inside = (h, x = 'x') => (h ? `(${lin(1, -h, x)})` : x);
const tail = (k) => (k ? ` ${k > 0 ? '+' : '-'} ${Math.abs(k)}` : '');
// name for core/functions.js, its rule in terms of what goes in, and the words for it
const SHAPES = {
    square: { t: (u) => `${u}^2` }, cube: { t: (u) => `${u}^3` }, abs: { t: (u) => `|${u.replace(/^\((.*)\)$/, '$1')}|` },
    sqrt: { t: (u) => `\\sqrt{${u.replace(/^\((.*)\)$/, '$1')}}` }, recip: { t: (u) => `\\frac{1}{${u.replace(/^\((.*)\)$/, '$1')}}` },
    exp: { t: (u) => `2^{${u.replace(/^\((.*)\)$/, '$1')}}`.replace('{x}', 'x') },
};
const KEYS = Object.keys(SHAPES), rule = (f, h = 0, k = 0) => SHAPES[f].t(inside(h)) + tail(k);
const fnOf = (f, more = {}) => ({ f, ...(f === 'exp' ? { base: 2 } : {}), ...more });
const plane = (curves, more = {}) => ({ type: 'curves', essential: true, x: [-6, 6], y: [-5, 5], xStep: 1, yStep: 1, W: 182, H: 148, curves, ...more });
const shiftWords = (h, k) => [h ? `${Math.abs(h)} ${Math.abs(h) === 1 ? 'unit' : 'units'} ${h > 0 ? 'right' : 'left'}` : '', k ? `${Math.abs(k)} ${Math.abs(k) === 1 ? 'unit' : 'units'} ${k > 0 ? 'up' : 'down'}` : ''].filter(Boolean).map(s => s.replace(/^\d+/, '$$$&$$')).join(' and ');
const units = (v) => `$${v}$ ${v === 1 ? 'unit' : 'units'}`;

// ── Reflections and translations ────────────────────────────────────────────────
export const MOVES = {
    Easy: [
        function writeShifted(rng) {
            const f = rc(rng, KEYS), side = rng() < 0.5, h = side ? signed(rng, 1, 7) : 0, k = side ? 0 : signed(rng, 1, 7);
            return { clue: `The graph of $y = ${rule(f)}$ is moved ${shiftWords(h, k)}. Write the new equation.`, ...tex(`y = ${rule(f, h, k)}`), worked: side ? `A move ${h > 0 ? 'right' : 'left'} replaces $x$ by $${lin(1, -h)}$` : `A move ${k > 0 ? 'up' : 'down'} ${k > 0 ? 'adds' : 'takes'} $${Math.abs(k)}$ ${k > 0 ? 'to' : 'from'} every $y$-value` };
        },
        function describeShift(rng) {
            const f = rc(rng, KEYS), side = rng() < 0.6, h = side ? signed(rng, 1, 8) : 0, k = side ? 0 : signed(rng, 1, 8);
            return { clue: `Describe how to move the graph of $y = ${rule(f)}$ to get $y = ${rule(f, h, k)}$.`, ...say(`Translate ${shiftWords(h, k)}`), worked: side ? `$x$ has become $${lin(1, -h)}$, which moves the graph ${h > 0 ? 'right' : 'left'}` : `Every $y$-value is $${Math.abs(k)}$ ${k > 0 ? 'greater' : 'less'}` };
        },
        function pointMoves(rng) {
            const x = signed(rng, 1, 7), y = signed(rng, 1, 7), [t, X, Y, w] = rcFresh(rng, [[(a, b) => `y = f(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})`, (a) => x + a, () => y, (a) => `moves the graph ${Math.abs(a)} ${a > 0 ? 'right' : 'left'}`], [(a) => `y = f(x) ${a < 0 ? '-' : '+'} ${Math.abs(a)}`, () => x, (a) => y + a, (a) => `moves the graph ${Math.abs(a)} ${a > 0 ? 'up' : 'down'}`], [() => 'y = -f(x)', () => x, () => -y, () => 'reflects the graph in the $x$-axis'], [() => 'y = f(-x)', () => -x, () => y, () => 'reflects the graph in the $y$-axis']], 'adv pt move'), a = signed(rng, 1, 6);
            return { clue: `The point ${pt(x, y)} is on $y = f(x)$. Which point must be on $${t(a)}$?`, answer: `(${X(a)},${Y(a)})`, answerDisplay: pt(X(a), Y(a)), worked: `This ${w(a).replace(/graph (\d+)/, 'graph $$$1$$')}, so ${pt(x, y)} goes to ${pt(X(a), Y(a))}` };
        },
        function reflectRule(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 7), signed(rng, 1, 4), rc(rng, [0, 1, -1, 2])], ax = rng() < 0.5, d = ax ? c.map(v => -v) : c.map((v, i) => (i % 2 ? -v : v));
            return { clue: `$y = ${poly(c)}$ is reflected in the $${ax ? 'x' : 'y'}$-axis. Write the equation of the image.`, ...tex(`y = ${poly(d.map(v => v || 0))}`), worked: ax ? 'Reflecting in the $x$-axis changes the sign of every $y$-value: $y = -f(x)$' : 'Reflecting in the $y$-axis replaces $x$ by $-x$: only the odd powers change sign' };
        },
        function whichAxis(rng) {
            const [a, b, ax] = rcFresh(rng, [['\\sqrt{x}', '\\sqrt{-x}', 'y'], ['\\sqrt{x}', '-\\sqrt{x}', 'x'], ['2^x', '2^{-x}', 'y'], ['3^x', '-3^x', 'x'], ['x^2', '-x^2', 'x'], ['|x|', '-|x|', 'x'], ['e^x', 'e^{-x}', 'y'], ['\\ln x', '-\\ln x', 'x'], ['\\ln x', '\\ln(-x)', 'y'], ['(x - 2)^2', '(-x - 2)^2', 'y'], ['x^2 + x', 'x^2 - x', 'y'], ['x^3 + 1', '-x^3 - 1', 'x']], 'adv axis');
            return { clue: `In which axis is $y = ${a}$ reflected to give $y = ${b}$?`, ...say(`The $${ax}$-axis`), worked: ax === 'x' ? 'Every $y$-value has changed sign, so the graph is turned over in the $x$-axis' : '$x$ has been replaced by $-x$, so the graph is turned over in the $y$-axis' };
        },
    ],
    Medium: [
        function bothShifts(rng) {
            const f = rc(rng, KEYS), h = signed(rng, 1, 6), k = signed(rng, 1, 6), back = rng() < 0.4;
            return back ? { clue: `Describe the translation that takes $y = ${rule(f)}$ to $y = ${rule(f, h, k)}$.`, ...say(shiftWords(h, k)), worked: `$x$ has become $${lin(1, -h)}$: ${h > 0 ? 'right' : 'left'} $${Math.abs(h)}$. Then $${Math.abs(k)}$ is ${k > 0 ? 'added' : 'taken away'}: ${k > 0 ? 'up' : 'down'} $${Math.abs(k)}$` } : { clue: `Write the equation when $y = ${rule(f)}$ is moved ${shiftWords(h, k)}.`, ...tex(`y = ${rule(f, h, k)}`), worked: `Replace $x$ by $${lin(1, -h)}$, then ${k > 0 ? 'add' : 'take away'} $${Math.abs(k)}$` };
        },
        function fromGraph(rng) {
            const f = rc(rng, ['square', 'abs', 'recip']), h = signed(rng, 1, 3), k = signed(rng, 1, 2);
            return { clue: `The graph of $y = ${rule(f)}$ has been moved without turning it. Write the equation of the graph shown.`, ...tex(`y = ${rule(f, h, k)}`), worked: f === 'recip' ? `The asymptotes have moved from the axes to $x = ${h}$ and $y = ${k}$, so the move is ${shiftWords(h, k)}` : `The vertex has moved from $(0, 0)$ to ${pt(h, k)}, so the move is ${shiftWords(h, k)}`, diagram: plane([fnOf(f, { h, k })], { asymptotes: true }) };
        },
        function quadraticShift(rng) {
            const b = signed(rng, 1, 6), c = signed(rng, 1, 9), h = signed(rng, 1, 4), k = rc(rng, [0, signed(rng, 1, 5)]), d = [h * h - b * h + c + k, b - 2 * h, 1];
            return { clue: `The graph of $y = ${poly([c, b, 1])}$ is moved ${shiftWords(h, k)}. Write the new equation in the form $y = ax^2 + bx + c$.`, ...tex(`y = ${poly(d)}`), worked: `$y = ${inside(h)}^2 ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${inside(h)} ${c + k < 0 ? '-' : '+'} ${Math.abs(c + k)}$. Expand: $${poly([h * h, -2 * h, 1])} ${b < 0 ? '-' : '+'} ${lin(Math.abs(b), -Math.abs(b) * h)} ${c + k < 0 ? '-' : '+'} ${Math.abs(c + k)}$, then collect like terms to get $${poly(d)}$`.replace(/ \+ 0(?=\$)/g, '') };
        },
        function domainMoves(rng) {
            const a = ri(rng, -6, 2), b = a + ri(rng, 3, 7), h = signed(rng, 1, 5), k = signed(rng, 1, 5), d = rng() < 0.5;
            return { clue: `$f(x)$ has ${d ? 'domain' : 'range'} $[${a}, ${b}]$. What is the ${d ? 'domain' : 'range'} of $y = f(x ${h < 0 ? '+' : '-'} ${Math.abs(h)}) ${k < 0 ? '-' : '+'} ${Math.abs(k)}$?`, ...tex(d ? `[${a + h}, ${b + h}]` : `[${a + k}, ${b + k}]`), worked: d ? `The graph moves ${shiftWords(h, 0)}: $${a} ${h < 0 ? '-' : '+'} ${Math.abs(h)} = ${a + h}$ and $${b} ${h < 0 ? '-' : '+'} ${Math.abs(h)} = ${b + h}$. The vertical move does not change the domain` : `The graph moves ${shiftWords(0, k)}: $${a} ${k < 0 ? '-' : '+'} ${Math.abs(k)} = ${a + k}$ and $${b} ${k < 0 ? '-' : '+'} ${Math.abs(k)} = ${b + k}$. The horizontal move does not change the range` };
        },
        function whichReflect(rng) {
            const g = (f) => ({ type: 'curves', essential: true, x: [-4, 4], y: [-4, 4], xStep: 1, yStep: 1, W: 96, H: 72, numbers: false, grid: false, curves: [f] }), h = rc(rng, [1, 2]), base = { f: 'sqrt', h: -h }, opts = [base, { f: 'sqrt', b: -1, h }, { f: 'sqrt', a: -1, h: -h }, { f: 'sqrt', a: -1, b: -1, h }], i = ri(rng, 1, 3), T = [null, 'f(-x)', '-f(x)', '-f(-x)'], o = fourChoices(rng, g(opts[i]), opts.filter((_, j) => j !== i).map(g));
            return { clue: `$f(x) = \\sqrt{${lin(1, h)}}$ starts on the $x$-axis to the left of the origin and rises to the right. Which sketch shows $y = ${T[i]}$?`, answer: o.answer, answerDisplay: o.answer, worked: [null, '$f(-x)$ is a reflection in the $y$-axis', '$-f(x)$ is a reflection in the $x$-axis', '$-f(-x)$ is a reflection in both axes'][i], diagram: o.diagram };
        },
    ],
    Hard: [
        function orderMatters(rng) {
            const c = signed(rng, 1, 7), f = rc(rng, ['square', 'abs', 'sqrt', 'exp']);
            return { clue: `$y = ${rule(f)}$ is moved ${shiftWords(0, c)} and then reflected in the $x$-axis. Another copy is reflected first and then moved ${shiftWords(0, c)}. Write both equations.`, ...say(`$y = -${rule(f)}${tail(-c)}$; $y = -${rule(f)}${tail(c)}$`), worked: `Move, then reflect: $y = -(${rule(f)}${tail(c)})$\nThis is $y = -${rule(f)}${tail(-c)}$\nReflect, then move: $y = -${rule(f)}${tail(c)}$` };
        },
        function reflectAndShift(rng) {
            const h = ri(rng, 1, 6), f = rc(rng, ['sqrt', 'ln', 'exp']), t = (u) => (f === 'sqrt' ? `\\sqrt{${u}}` : f === 'ln' ? `\\ln(${u})` : `e^{${u}}`), t0 = f === 'sqrt' ? '\\sqrt{x}' : f === 'ln' ? '\\ln x' : 'e^x';
            return { clue: `$y = ${t0}$ is reflected in the $y$-axis and then moved ${units(h)} right. Find the new equation${f === 'exp' ? ' and its $y$-intercept' : ' and its domain'}.`, ...say(f === 'exp' ? `$y = ${t(`${h} - x`)}$, $y$-intercept $e^{${h}}$`.replace('e^{1}', 'e') : `$y = ${t(`${h} - x`)}$, $x ${f === 'ln' ? '<' : '\\le'} ${h}$`), worked: `Reflect: replace $x$ by $-x$ to get $y = ${t('-x')}$\nMove right: replace $x$ by $x - ${h}$, and $-(x - ${h}) = ${h} - x$\n${f === 'exp' ? `At $x = 0$, $y = ${h === 1 ? 'e' : `e^${h}`}$` : `$${h} - x ${f === 'ln' ? '>' : '\\ge'} 0$, so $x ${f === 'ln' ? '<' : '\\le'} ${h}$`}` };
        },
        function findShift(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 6), a = rc(rng, [1, 2, -1]), b = -2 * a * h, c = a * h * h + k;
            return { clue: `The graph of $y = ${coef(a, 'x^2')}$ is moved to become $y = ${poly([c, b, a])}$. Describe the translation.`, ...say(shiftWords(h, k)), worked: `Complete the square: $y = ${coef(a, `${inside(h)}^2`)}${tail(k)}$\nThe vertex moves from $(0, 0)$ to ${pt(h, k)}\nSo the move is ${shiftWords(h, k)}` };
        },
        function throughPoint(rng) {
            const f = rc(rng, ['square', 'cube', 'exp']), h = signed(rng, 1, 4), x = h + ri(rng, 1, 2), v = { square: (u) => u * u, cube: (u) => u ** 3, exp: (u) => 2 ** u }[f], k = signed(rng, 1, 6), y = v(x - h) + k;
            return { clue: `$y = ${rule(f)}$ is moved ${shiftWords(h, 0)} and then up $k$ units. The image passes through ${pt(x, y)}. Find $k$ and the new equation.`, ...say(`$k = ${k}$, $y = ${rule(f, h, k)}$`), worked: `The equation is $y = ${rule(f, h)} + k$\nAt $x = ${x}$: $${y} = ${v(x - h)} + k$\n$k = ${k}$` };
        },
        function symmetryCheck(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 6), even = rng() < 0.5, c = even ? [b, 0, a, 0, 1] : [0, b, 0, a];
            return { clue: `Show that reflecting $y = ${poly(c)}$ in the $y$-axis ${even ? 'leaves it unchanged' : 'gives the same graph as reflecting it in the $x$-axis'}. What type of function is it?`, ...say(even ? 'Even' : 'Odd'), worked: `In the $y$-axis: $f(-x) = ${poly(c.map((v, i) => (i % 2 ? -v : v) || 0))}$\n${even ? 'This is $f(x)$ again' : `In the $x$-axis: $-f(x) = ${poly(c.map(v => -v || 0))}$, which is the same`}\n${even ? '$f(-x) = f(x)$, so it is even' : '$f(-x) = -f(x)$, so it is odd'}` };
        },
    ],
};

// ── Dilations ───────────────────────────────────────────────────────────────────
export const DILATIONS = {
    Easy: [
        function pointDilate(rng) {
            const k = ri(rng, 2, 5), up = rng() < 0.5, x = k * signed(rng, 1, 4), y = signed(rng, 1, 7);
            return { clue: `The point ${pt(x, y)} is on $y = f(x)$. Which point must be on $y = ${up ? `${k}f(x)` : `f(${k}x)`}$?`, answer: up ? `(${x},${k * y})` : `(${x / k},${y})`, answerDisplay: up ? pt(x, k * y) : pt(x / k, y), worked: up ? `Every $y$-value is multiplied by $${k}$: $${k} \\times ${br(y)} = ${k * y}$` : `Every $x$-value is divided by $${k}$: $${br(x)} \\div ${k} = ${x / k}$`.replace(/\((-?\d+)\) \\div/, '$1 \\div') };
        },
        function writeVertical(rng) {
            const f = rc(rng, KEYS), k = ri(rng, 2, 7), e = f === 'recip' ? `\\frac{${k}}{x}` : f === 'exp' ? `${k} \\times 2^x` : `${k}${rule(f)}`;
            return { clue: `$y = ${rule(f)}$ is dilated vertically by a factor of $${k}$. Write the new equation.`, ...tex(`y = ${e}`), worked: `Each point moves to $${k}$ times its distance from the $x$-axis, so multiply the rule by $${k}$` };
        },
        function horizontalFactor(rng) {
            const k = ri(rng, 2, 6), fract = rng() < 0.5;
            return { clue: `What is the horizontal dilation factor that takes $y = f(x)$ to $y = f(${fract ? `\\frac{x}{${k}}` : `${k}x`})$?`, ...tex(fract ? String(k) : `\\frac{1}{${k}}`), worked: fract ? `To give the same value, $x$ has to be $${k}$ times as large, so the graph is stretched by a factor of $${k}$` : `To give the same value, $x$ only has to be $\\frac{1}{${k}}$ as large, so the graph is squeezed by a factor of $\\frac{1}{${k}}$` };
        },
        function writeHorizontal(rng) {
            const k = ri(rng, 2, 5), [t, v] = rcFresh(rng, [['x^2', `\\left(\\frac{x}{${k}}\\right)^2`], ['\\sqrt{x}', `\\sqrt{\\frac{x}{${k}}}`], ['|x - 1|', `\\left|\\frac{x}{${k}} - 1\\right|`], ['e^x', `e^{\\frac{x}{${k}}}`], ['x^3', `\\left(\\frac{x}{${k}}\\right)^3`], ['\\ln x', `\\ln\\left(\\frac{x}{${k}}\\right)`]], 'adv hdil');
            return { clue: `$y = ${t}$ is dilated horizontally by a factor of $${k}$. Write the new equation.`, ...tex(`y = ${v}`), worked: `Replace $x$ by $\\frac{x}{${k}}$` };
        },
        function interceptsAfter(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 4), k = ri(rng, 2, 4), side = rng() < 0.5;
            return a === b ? null : { clue: `$y = f(x)$ has $x$-intercepts at $${k * a}$ and $${k * b}$. Where are the $x$-intercepts of $y = ${side ? `f(${k}x)` : `${k}f(x)`}$?`, ...say(side ? `$${a}$ and $${b}$` : `$${k * a}$ and $${k * b}$`), worked: side ? `A horizontal squeeze divides each $x$-value by $${k}$: $${k * a} \\div ${k} = ${a}$ and $${k * b} \\div ${k} = ${b}$` : `A vertical stretch keeps each point of the $x$-axis where it is, because $${k} \\times 0 = 0$` };
        },
    ],
    Medium: [
        function vertexAfter(rng) {
            const h = signed(rng, 1, 4), k = signed(rng, 1, 5), m = ri(rng, 2, 4), up = rng() < 0.5;
            return { clue: `The parabola $y = ${inside(up ? h : m * h)}^2${tail(k)}$ is dilated ${up ? 'vertically' : 'horizontally'} by a factor of $${up ? m : `\\frac{1}{${m}}`}$. Find its new vertex and equation.`, ...say(up ? `${pt(h, m * k)}, $y = ${m}${inside(h)}^2${tail(m * k)}$` : `${pt(h, k)}, $y = (${lin(m, -m * h)})^2${tail(k)}$`), worked: up ? `The vertex ${pt(h, k)} moves to ${pt(h, m * k)}. Multiply the whole rule by $${m}$: $${m}(${inside(h)}^2${tail(k)})$` : `The vertex ${pt(m * h, k)} moves to ${pt(h, k)}. Replace $x$ by $${m}x$: $(${lin(m, -m * h)})^2${tail(k)}$` };
        },
        function factorFromPoint(rng) {
            const [f, v] = rc(rng, [['x^2', (x) => x * x], ['x^3', (x) => x ** 3], ['|x|', Math.abs], ['\\sqrt{x}', Math.sqrt]]), x = f === '\\sqrt{x}' ? rc(rng, [1, 4, 9, 16]) : ri(rng, 1, 4), a = rc(rng, [2, 3, 4, 5, -2, -3]);
            return { clue: `The graph of $y = a${f}$ passes through ${pt(x, a * v(x))}. Find $a$.`, ...tex(`a = ${a}`), worked: `$${a * v(x)} = a \\times ${v(x)}$, so $a = ${a}$` };
        },
        function sameAs(rng) {
            const [q, a, w] = rcFresh(rng, [['y = (2x)^2', '4', '$(2x)^2 = 4x^2$'], ['y = (3x)^2', '9', '$(3x)^2 = 9x^2$'], ['y = (2x)^3', '8', '$(2x)^3 = 8x^3$'], ['y = |5x|', '5', '$|5x| = 5|x|$'], ['y = \\sqrt{4x}', '2', '$\\sqrt{4x} = 2\\sqrt{x}$'], ['y = \\sqrt{9x}', '3', '$\\sqrt{9x} = 3\\sqrt{x}$'], ['y = \\frac{1}{4x}', '\\frac{1}{4}', '$\\frac{1}{4x} = \\frac{1}{4} \\times \\frac{1}{x}$'], ['y = \\sqrt{25x}', '5', '$\\sqrt{25x} = 5\\sqrt{x}$'], ['y = |3x|', '3', '$|3x| = 3|x|$']], 'adv same dil');
            return { clue: `$${q}$ is a horizontal dilation of a simpler graph. What vertical dilation factor gives the same graph?`, ...tex(a), worked: `${w}, so it is also a vertical dilation by a factor of $${a}$` };
        },
        function dilateGraph(rng) {
            const f = rc(rng, ['square', 'abs']), a = rc(rng, f === 'abs' ? [2, 3, 0.5, 4] : [2, 3, 0.5, 4, 5]), x = a === 0.5 ? 2 : 1, y = a * (f === 'square' ? x * x : x);
            return { clue: `The dashed graph is $y = ${rule(f)}$. Write the equation of the other graph, a vertical dilation of it.`, ...tex(`y = ${a === 0.5 ? '\\frac{1}{2}' : a}${rule(f)}`), worked: `At $x = ${x}$, the height is $${y}$ and not $${f === 'square' ? x * x : x}$, so the factor is $${a === 0.5 ? '\\frac{1}{2}' : a}$`, diagram: plane([fnOf(f, { dash: true }), fnOf(f, { a })], { x: [-4, 4], y: [-1, 7], points: [{ on: 1, x, label: 'coords' }] }) };
        },
        function domainDilate(rng) {
            const k = ri(rng, 2, 4), a = k * ri(rng, -4, 0), b = k * ri(rng, 1, 5), c = ri(rng, -6, 0), d = ri(rng, 1, 8), m = ri(rng, 2, 5);
            return { clue: `$f(x)$ has domain $[${a}, ${b}]$ and range $[${c}, ${d}]$. Find the domain and range of $y = ${m}f(${k}x)$.`, ...say(`Domain $[${a / k}, ${b / k}]$, range $[${m * c || 0}, ${m * d}]$`), worked: `Divide each $x$-value by $${k}$: $${a / k}$ and $${b / k}$. Multiply each $y$-value by $${m}$: $${m * c || 0}$ and $${m * d}$` };
        },
    ],
    Hard: [
        function areaScale(rng) {
            const A = ri(rng, 4, 20), m = ri(rng, 2, 5), k = ri(rng, 2, 5), v = A * m / k;
            return !Number.isInteger(v) || m === k ? null : { clue: `The region between $y = f(x)$ and the $x$-axis has an area of $${A}$ square units. What is the area of the matching region for $y = ${m}f(${k}x)$?`, ...amount(v, ' square units'), worked: `Heights are multiplied by $${m}$\nWidths are divided by $${k}$\n$${A} \\times ${m} \\div ${k} = ${v}$` };
        },
        function twoWays(rng) {
            const p = ri(rng, 1, 6), m = 2 ** p;
            return { clue: `Show that a vertical dilation of $y = 2^x$ by a factor of $${m}$ is the same as a translation, and describe it.`, ...say(`${p === 1 ? '$1$ unit' : `$${p}$ units`} left`), worked: `$y = ${m} \\times 2^x$\n$${m} = 2^${p}$, so $y = 2^{x + ${p}}$\n$x$ has become $x + ${p}$, which moves the graph left` };
        },
        function unknownFactors(rng) {
            const a = rc(rng, [2, 3, -2]), c = signed(rng, 1, 6), x1 = 1, x2 = rc(rng, [2, 3]);
            return { clue: `$y = x^2$ is dilated vertically by a factor of $a$ and then moved up $c$ units. The image passes through ${pt(x1, a + c)} and ${pt(x2, a * x2 * x2 + c)}. Find $a$ and $c$.`, ...say(`$a = ${a}$, $c = ${c}$`), worked: `$y = ax^2 + c$, so $a + c = ${a + c}$ and $${x2 * x2}a + c = ${a * x2 * x2 + c}$\nSubtract: $${x2 * x2 - 1}a = ${a * (x2 * x2 - 1)}$\n$a = ${a}$ and $c = ${c}$` };
        },
        function circleToEllipseNo(rng) {
            const r = ri(rng, 2, 6), m = ri(rng, 2, 4);
            return { clue: `The semicircle $y = \\sqrt{${r * r} - x^2}$ is enlarged from the origin by a factor of $${m}$ in both directions. Show that the image is a semicircle, and find its equation.`, ...tex(`y = \\sqrt{${(r * m) ** 2} - x^2}`), worked: `$\\frac{y}{${m}} = \\sqrt{${r * r} - \\left(\\frac{x}{${m}}\\right)^2}$\n$y = \\sqrt{${m * m} \\times ${r * r} - x^2} = \\sqrt{${(r * m) ** 2} - x^2}$\nThe radius is now $${r * m}$` };
        },
        function gradientScale(rng) {
            const g = signed(rng, 1, 6), m = ri(rng, 2, 4), k = ri(rng, 2, 4), x = k * ri(rng, 1, 4);
            return { clue: `The tangent to $y = f(x)$ at $x = ${x}$ has gradient $${g}$. Find the gradient of $y = ${m}f(${k}x)$ at $x = ${x / k}$.`, ...amount(g * m * k), worked: `The vertical dilation makes each rise $${m}$ times as large\nThe horizontal one makes each run $\\frac{1}{${k}}$ as long, so the gradient is $${k}$ times as steep\n$${g} \\times ${m} \\times ${k} = ${g * m * k}$` };
        },
    ],
};

// ── Combined transformations ────────────────────────────────────────────────────
export const COMBINED = {
    Easy: [
        function listSteps(rng) {
            const a = ri(rng, 2, 6), h = signed(rng, 1, 6), k = rng() < 0.5;
            return { clue: `Describe the two transformations that take $y = x^2$ to $y = ${k ? `${a}x^2${tail(h)}` : `${a}${inside(h)}^2`}$.`, ...say(`Vertical dilation by $${a}$, then ${k ? shiftWords(0, h) : shiftWords(h, 0)}`), worked: `Multiplying by $${a}$ stretches the graph away from the $x$-axis. ${k ? `Then $${Math.abs(h)}$ is ${h > 0 ? 'added' : 'taken away'}` : `$x$ has become $${lin(1, -h)}$`}` };
        },
        function trackPoint(rng) {
            const x = signed(rng, 1, 5), y = signed(rng, 1, 5), a = rc(rng, [2, 3, -1, -2]), k = signed(rng, 1, 6);
            return { clue: `${pt(x, y)} is on $y = f(x)$. Find the matching point on $y = ${a === -1 ? '-' : a}f(x)${tail(k)}$.`, answer: `(${x},${a * y + k})`, answerDisplay: pt(x, a * y + k), worked: `$${a} \\times ${br(y)}${tail(k)} = ${a * y + k}$, and $x$ stays the same` };
        },
        function vertexForm(rng) {
            const a = rc(rng, [2, 3, 4, -1, -2, -3]), h = signed(rng, 1, 7), k = signed(rng, 1, 9), f = rng() < 0.6;
            return { clue: `State the vertex of $y = ${coef(a, f ? `${inside(h)}^2` : `|${lin(1, -h)}|`)}${tail(k)}$, and whether it is a maximum or a minimum.`, ...say(`${pt(h, k)}, ${a > 0 ? 'minimum' : 'maximum'}`), worked: `The graph of $y = ${f ? 'x^2' : '|x|'}$ has moved ${shiftWords(h, k)}${a < 0 ? ', and the minus sign turns it over' : ''}` };
        },
        function matchWords(rng) {
            const a = ri(rng, 2, 4), h = ri(rng, 1, 6), k = ri(rng, 1, 6), R = (s, t) => `$y = ${a}f(x ${s} ${h}) ${t} ${k}$`, i = ri(rng, 0, 3), S = [['-', '+'], ['+', '+'], ['-', '-'], ['+', '-']], W = ['right', 'left'], U = S[i];
            return { ...mcq(rng, `$y = f(x)$ is stretched vertically by a factor of $${a}$, then moved ${units(h)} ${W[U[0] === '-' ? 0 : 1]} and ${units(k)} ${U[1] === '+' ? 'up' : 'down'}. What is the new rule?`, [R(...U), ...S.filter((_, j) => j !== i).map(s => R(...s))]), worked: `$x ${U[0]} ${h}$ inside moves the graph ${W[U[0] === '-' ? 0 : 1]}. $${U[1]} ${k}$ outside moves it ${U[1] === '+' ? 'up' : 'down'}` };
        },
        function asymptotesMoved(rng) {
            const a = rc(rng, [1, 2, 3, -1, -2]), h = signed(rng, 1, 6), k = signed(rng, 1, 6);
            return { clue: `State the equations of the asymptotes of $y = ${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${lin(1, -h)}}${tail(k)}$.`, ...say(`$x = ${h}$ and $y = ${k}$`), worked: `The asymptotes of $y = \\frac{1}{x}$ are the axes, and the graph has moved ${shiftWords(h, k)}` };
        },
    ],
    Medium: [
        function threeSteps(rng) {
            const [f, t] = rcFresh(rng, [['x^2', (u) => `${u}^2`], ['x^3', (u) => `${u}^3`], ['|x|', (u) => `|${u.replace(/[()]/g, '')}|`], ['\\sqrt{x}', (u) => `\\sqrt{${u.replace(/[()]/g, '')}}`]], 'adv three'), a = rc(rng, [2, 3, 4]), h = signed(rng, 1, 5), k = signed(rng, 1, 6);
            return { clue: `$y = ${f}$ is dilated vertically by a factor of $${a}$, reflected in the $x$-axis, and then moved ${shiftWords(h, k)}. Write the new equation.`, ...tex(`y = -${a}${t(inside(h))}${tail(k)}`), worked: `Dilate: $y = ${a}${f}$. Reflect: $y = -${a}${f}$. Then replace $x$ by $${lin(1, -h)}$ and ${k > 0 ? 'add' : 'take away'} $${Math.abs(k)}$` };
        },
        function graphRule(rng) {
            const f = rc(rng, ['square', 'abs']), a = rc(rng, [-1, 2, -2, 0.5]), h = signed(rng, 1, 3), k = signed(rng, 1, 3), x = h + (a === 0.5 ? 2 : 1), y = a * (f === 'square' ? (x - h) ** 2 : x - h) + k;
            return Math.abs(y) > 5 ? null : { clue: `The graph has the rule $y = ${f === 'square' ? 'a(x - h)^2' : 'a|x - h|'} + k$. Find $a$, $h$ and $k$.`, ...say(`$a = ${num([a * 2, 2])}$, $h = ${h}$, $k = ${k}$`), worked: `The vertex is ${pt(h, k)}, so $h = ${h}$ and $k = ${k}$. At ${pt(x, y)}: $${y} = a \\times ${f === 'square' ? (x - h) ** 2 : x - h} ${k < 0 ? '-' : '+'} ${Math.abs(k)}$, so $a = ${num([a * 2, 2])}$`, diagram: plane([fnOf(f, { a, h, k })], { points: [{ on: 0, x: h, label: 'coords' }, { on: 0, x, label: 'coords' }] }) };
        },
        function insideBoth(rng) {
            const b = ri(rng, 2, 4), c = b * signed(rng, 1, 4), f = rc(rng, [['\\sqrt{', '}', '\\sqrt{x}'], ['|', '|', '|x|'], ['e^{', '}', 'e^x']]);
            return { clue: `$y = ${f[0]}${lin(b, c)}${f[1]}$ comes from $y = ${f[2]}$. First it is dilated horizontally by a factor of $\\frac{1}{${b}}$. How far, and which way, is it then moved?`, ...say(shiftWords(-c / b, 0)), worked: `$${lin(b, c)} = ${b}(${lin(1, c / b)})$, so after the dilation $x$ is replaced by $${lin(1, c / b)}$` };
        },
        function pointThroughAll(rng) {
            const b = ri(rng, 2, 3), h = signed(rng, 1, 4), a = rc(rng, [2, 3, -2]), k = signed(rng, 1, 5), X = b * signed(rng, 1, 3), y = signed(rng, 1, 4);
            return { clue: `${pt(X, y)} is on $y = f(x)$. Find the matching point on $y = ${a}f(${b}${inside(h)})${tail(k)}$.`, answer: `(${X / b + h},${a * y + k})`, answerDisplay: pt(X / b + h, a * y + k), worked: `$${b}${inside(h)} = ${X}$ gives $x = ${X / b + h}$. $y = ${a} \\times ${br(y)}${tail(k)} = ${a * y + k}$` };
        },
        function completeSquare(rng) {
            const a = rc(rng, [2, 3, -1, -2]), h = signed(rng, 1, 4), k = signed(rng, 1, 6), c = [a * h * h + k, -2 * a * h, a];
            return { clue: `Write $y = ${poly(c)}$ in the form $y = a(x - h)^2 + k$. Hence state its vertex.`, ...say(`$y = ${coef(a, `${inside(h)}^2`)}${tail(k)}$, ${pt(h, k)}`), worked: `$${coef(a, `(${poly([0, -2 * h, 1])})`)}${tail(c[0])} = ${coef(a, `(${inside(h)}^2 - ${h * h})`)}${tail(c[0])}$, and $${-a * h * h}${tail(c[0])} = ${k}$` };
        },
    ],
    Hard: [
        function bothOrders(rng) {
            const a = ri(rng, 2, 4), c = ri(rng, 1, 6), f = rc(rng, ['x^2', '|x|', '\\sqrt{x}']);
            return { clue: `$y = ${f}$ is moved up ${units(c)} and then dilated vertically by a factor of $${a}$. How much higher is the result than if the dilation came first?`, ...amount(a * c - c, a * c - c === 1 ? ' unit' : ' units'), worked: `Move, then dilate: $y = ${a}(${f} + ${c})$, or $y = ${a}${f} + ${a * c}$\nDilate, then move: $y = ${a}${f} + ${c}$\n$${a * c} - ${c} = ${a * c - c}$` };
        },
        function undoThem(rng) {
            const a = ri(rng, 2, 4), h = signed(rng, 1, 4), k = signed(rng, 1, 6);
            return { clue: `A graph is dilated vertically by a factor of $${a}$ and then moved ${shiftWords(h, k)}. The result is $y = ${a}x^2$. Find the equation of the original graph.`, ...tex(`y = ${inside(-h)}^2 ${k > 0 ? '-' : '+'} ${ratio(Math.abs(k), a)}`), worked: `Undo the move: ${shiftWords(-h, -k)} gives $y = ${a}${inside(-h)}^2${tail(-k)}$\nUndo the dilation: divide by $${a}$\n$y = ${inside(-h)}^2 ${k > 0 ? '-' : '+'} ${ratio(Math.abs(k), a)}$` };
        },
        function reciprocalForm(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 4), a = signed(rng, 1, 7), b = a - k * h;
            return !b ? null : { clue: `Write $y = \\frac{${lin(k, b)}}{${lin(1, -h)}}$ in the form $y = \\frac{a}{x - h} + k$, and state its asymptotes.`, ...say(`$y = ${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${lin(1, -h)}}${tail(k)}$, $x = ${h}$, $y = ${k}$`), worked: `$${lin(k, b)} = ${coef(k, `(${lin(1, -h)})`)}${tail(a)}$\nDivide each part by $${lin(1, -h)}$\n$y = ${k} ${a < 0 ? '-' : '+'} \\frac{${Math.abs(a)}}{${lin(1, -h)}}$` };
        },
        function sketchCombined(rng) {
            const f = rc(rng, ['square', 'abs']), a = rc(rng, [-1, -2]), h = signed(rng, 1, 2), m = f === 'square' ? rc(rng, [1, 2]) : ri(rng, 1, 2), k = -a * (f === 'square' ? m * m : m);
            return k > 4 ? null : { clue: `Sketch $y = ${coef(a, f === 'square' ? `${inside(h)}^2` : `|${lin(1, -h)}|`)} + ${k}$, showing the vertex and the $x$-intercepts.`, ...say(`Vertex ${pt(h, k)}, $x$-intercepts $${h - m}$ and $${h + m}$`), worked: `The vertex has moved to ${pt(h, k)}, and the minus sign turns the graph over\n$y = 0$ when $${f === 'square' ? `${inside(h)}^2` : `|${lin(1, -h)}|`} = ${f === 'square' ? m * m : m}$\n$${lin(1, -h)} = \\pm ${m}$, so $x = ${h - m}$ or $x = ${h + m}$`, answerDiagram: plane([fnOf(f, { a, h, k })], { points: [{ on: 0, x: h, label: 'coords' }, { on: 0, find: 'zeroes', label: 'x' }] }) };
        },
        function solveBySketch(rng) {
            const a = ri(rng, 2, 3), h = signed(rng, 1, 4), d = ri(rng, 1, 3), k = -a * d, c = ri(rng, 1, 3) * a;
            return { clue: `$y = |x|$ is stretched vertically by a factor of $${a}$ and moved ${shiftWords(h, k)}. For what values of $x$ is the image at the height $y = ${c + k}$?`, ...say(`$x = ${h - c / a}$ or $x = ${h + c / a}$`), worked: `$y = ${a}|${lin(1, -h)}|${tail(k)}$\n$${a}|${lin(1, -h)}| = ${c}$, so $|${lin(1, -h)}| = ${c / a}$\n$x = ${h} \\pm ${c / a}$, so $x = ${h - c / a}$ or $x = ${h + c / a}$` };
        },
    ],
};

// ── Circles by completing the square ────────────────────────────────────────────
const sq = (h, x) => (h ? `${inside(h, x)}^2` : `${x}^2`);
const centreForm = (h, k, R) => `${sq(h, 'x')} + ${sq(k, 'y')} = ${R}`;
const general = (h, k, c) => `${join('x^2', coef(-2 * h, 'x'), 'y^2', coef(-2 * k, 'y'), c)} = 0`;
export const CIRCLE_FORM = {
    Easy: [
        function readCentre(rng) {
            const h = signed(rng, 0, 8) || 0, k = signed(rng, 1, 8), r = ri(rng, 2, 12);
            return { clue: `State the centre and radius of $${centreForm(h, k, r * r)}$.`, ...say(`${pt(h, k)}, radius $${r}$`), worked: `Compare with $(x - a)^2 + (y - b)^2 = r^2$: $a = ${h}$, $b = ${k}$ and $r = \\sqrt{${r * r}} = ${r}$` };
        },
        function writeCircle(rng) {
            const h = signed(rng, 1, 7), k = signed(rng, 0, 7) || 0, r = ri(rng, 2, 11);
            return { clue: `Write the equation of the circle with centre ${pt(h, k)} and radius $${r}$.`, ...tex(centreForm(h, k, r * r)), worked: `$(x - a)^2 + (y - b)^2 = r^2$, and $${r}^2 = ${r * r}$` };
        },
        function moveCircle(rng) {
            const r = ri(rng, 2, 10), h = signed(rng, 1, 6), k = signed(rng, 1, 6);
            return { clue: `The circle $x^2 + y^2 = ${r * r}$ is moved ${shiftWords(h, k)}. Write its new equation.`, ...tex(centreForm(h, k, r * r)), worked: `Replace $x$ by $${lin(1, -h)}$ and $y$ by $${lin(1, -k, 'y')}$` };
        },
        function halfAndSquare(rng) {
            const h = signed(rng, 1, 10);
            return { clue: `What number must be added to $${poly([0, -2 * h, 1])}$ to make a perfect square? Write the square.`, ...say(`$${h * h}$, $${sq(h, 'x')}$`), worked: `Halve the coefficient of $x$ and square it: $${br(-h)}^2 = ${h * h}$` };
        },
        function readCircleGraph(rng) {
            const h = signed(rng, 1, 2), k = signed(rng, 1, 2), r = ri(rng, 2, 3);
            return { clue: 'Write the equation of this circle.', ...tex(centreForm(h, k, r * r)), worked: `The centre is ${pt(h, k)} and the radius is $${r}$, so $r^2 = ${r * r}$`, diagram: plane([], { square: true, x: [-5, 5], y: [-5, 5], W: 148, circles: [{ h, k, r }], points: [{ x: h, y: k }] }) };
        },
    ],
    Medium: [
        function fromGeneral(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 6), r = ri(rng, 2, 9), c = h * h + k * k - r * r;
            return !c ? null : { clue: `Find the centre and radius of $${general(h, k, c)}$.`, ...say(`${pt(h, k)}, radius $${r}$`), worked: `Complete both squares: $${sq(h, 'x')} + ${sq(k, 'y')} = ${-c} + ${h * h} + ${k * k} = ${r * r}$, so $r = ${r}$` };
        },
        function oneSquare(rng) {
            const h = signed(rng, 1, 8), r = ri(rng, 2, 11), c = h * h - r * r, v = rng() < 0.5;
            return !c ? null : { clue: `Write $${v ? general(h, 0, c) : general(0, h, c)}$ in the form $(x - a)^2 + (y - b)^2 = r^2$.`, ...tex(v ? centreForm(h, 0, r * r) : centreForm(0, h, r * r)), worked: `Half of $${-2 * h}$ is $${-h}$. Add $${br(-h)}^2 = ${h * h}$ to both sides: the right side becomes $${-c} + ${h * h} = ${r * r}$` };
        },
        function surdRadius(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 5), R = rc(rng, [8, 12, 18, 20, 24, 27, 28, 32, 45, 50]), c = h * h + k * k - R, [o, i] = root(R);
            return !c ? null : { clue: `Find the exact radius of the circle $${general(h, k, c)}$.`, ...tex(surd(1, R)), worked: `$${sq(h, 'x')} + ${sq(k, 'y')} = ${-c} + ${h * h} + ${k * k} = ${R}$. $r = \\sqrt{${R}} = ${o}\\sqrt{${i}}$` };
        },
        function isOn(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 5), [a, b, r] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [4, 3, 5]]), d = rc(rng, [0, 0, 1, -1]), x = h + a, y = k + b + d, D = a * a + (b + d) ** 2;
            return { clue: `Is ${pt(x, y)} inside, on or outside the circle $${centreForm(h, k, r * r)}$?`, ...say(D === r * r ? 'On the circle' : D > r * r ? 'Outside' : 'Inside'), worked: `$${a}^2 + ${b + d}^2 = ${D}$, ${D === r * r ? `which equals $${r * r}$` : `which is ${D > r * r ? 'more' : 'less'} than $${r * r}$`}` };
        },
        function diameterEnds(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 5), a = ri(rng, 1, 5), b = ri(rng, 1, 5);
            return { clue: `The ends of a diameter of a circle are ${pt(h - a, k - b)} and ${pt(h + a, k + b)}. Find the equation of the circle.`, ...tex(centreForm(h, k, a * a + b * b)), worked: `The centre is the midpoint, ${pt(h, k)}. $r^2 = ${a}^2 + ${b}^2 = ${a * a + b * b}$` };
        },
    ],
    Hard: [
        function circleAxes(rng) {
            const K = ri(rng, 1, 5), [a, b, R] = rc(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13]]), c = K * K + b * b - R * R;
            return !c ? null : { clue: `Find where the circle $${general(K, b, c)}$ cuts the $x$-axis.`, ...say(`$x = ${K - a}$ and $x = ${K + a}$`), worked: `$${sq(K, 'x')} + ${sq(b, 'y')} = ${R * R}$\nAt $y = 0$: $${sq(K, 'x')} = ${R * R} - ${b * b} = ${a * a}$\n$x = ${K} \\pm ${a}$, so $x = ${K - a}$ or $x = ${K + a}$` };
        },
        function touchesAxis(rng) {
            const h = signed(rng, 1, 7), k = signed(rng, 1, 7), onX = rng() < 0.5, r = Math.abs(onX ? k : h), c = h * h + k * k - r * r;
            return { clue: `A circle with centre ${pt(h, k)} just touches the $${onX ? 'x' : 'y'}$-axis. Write its equation in the form $x^2 + y^2 + ax + by + c = 0$.`, ...tex(`${join('x^2', 'y^2', coef(-2 * h, 'x'), coef(-2 * k, 'y'), c)} = 0`), worked: `The radius is the distance to the axis, $${r}$\n$${centreForm(h, k, r * r)}$\nExpand: $2 \\times ${br(-h)} = ${-2 * h}$, $2 \\times ${br(-k)} = ${-2 * k}$ and the constant is $${h * h} + ${k * k} - ${r * r} = ${c}$` };
        },
        function isItACircle(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 5), S = h * h + k * k;
            return { clue: `For what values of $c$ is $${join('x^2', 'y^2', coef(-2 * h, 'x'), coef(-2 * k, 'y'))} + c = 0$ the equation of a circle?`, ...tex(`c < ${S}`), worked: `$${sq(h, 'x')} + ${sq(k, 'y')} = ${S} - c$\nThe right side is $r^2$, which must be positive\n$${S} - c > 0$, so $c < ${S}$` };
        },
        function moveToOrigin(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 6), r = ri(rng, 2, 9), c = h * h + k * k - r * r;
            return !c ? null : { clue: `What translation takes the circle $${general(h, k, c)}$ to one with its centre at the origin? Write the equation of the image.`, ...say(`${shiftWords(-h, -k)}; $x^2 + y^2 = ${r * r}$`), worked: `$${sq(h, 'x')} + ${sq(k, 'y')} = ${-c} + ${h * h} + ${k * k} = ${r * r}$\nThe centre is ${pt(h, k)}\nMove it ${shiftWords(-h, -k)}` };
        },
        function twoCircles(rng) {
            const [a, b, d] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10]]), r = ri(rng, 1, d - 1), s = rc(rng, [d - r, d - r + 1, d - r - 1]), h = ri(rng, -3, 3), k = ri(rng, -3, 3);
            return s < 1 || Math.abs(r - s) >= d ? null : { clue: `Do the circles $${centreForm(h, k, r * r)}$ and $${centreForm(h + a, k + b, s * s)}$ touch, cross or not meet?`, ...say(s === d - r ? 'They touch' : s > d - r ? 'They cross' : 'They do not meet'), worked: `Distance between the centres: $\\sqrt{${a}^2 + ${b}^2} = ${d}$\nSum of the radii: $${r} + ${s} = ${r + s}$\n${s === d - r ? 'The two are equal' : `The distance is ${s > d - r ? 'less' : 'more'} than the sum`}` };
        },
    ],
};
