// generators/topics/senior/ext11Functions.js — Year 11 Extension 1, Further work with functions (ME1-11-01).
//   Easy   — one fact: a reciprocal, a reflected part, one inverse, one inequality
//   Medium — a graph to match or read, a domain to restrict, a parameter to remove
//   Hard   — two ideas together: where a curve meets its inverse, an inequality with an unknown in the denominator

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { coef, factor, factors, join, lin, poly, surd, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const pt = (x, y) => `$(${x}, ${y})$`;
const plane = (curves, more = {}) => ({ type: 'curves', essential: true, x: [-6, 6], y: [-5, 5], xStep: 1, yStep: 1, W: 222, H: 148, curves, ...more });
const small = (curves, more = {}) => plane(curves, { W: 100, H: 74, numbers: false, grid: false, ...more });
const shift = (c) => (c ? ` ${c > 0 ? '+' : '-'} ${Math.abs(c)}` : '');

// ── Graphical relationships ─────────────────────────────────────────────────────
export const GRAPH_LINKS = {
    Easy: [
        function reciprocalPoint(rng) {
            const x = signed(rng, 1, 7), y = rc(rng, [2, 3, 4, 5, -2, -3, -4, 1, -1]);
            return { clue: `The graph of $y = f(x)$ passes through ${pt(x, y)}. Which point is on $y = \\frac{1}{f(x)}$?`, ...tex(`\\left(${x}, ${ratio(1, y)}\\right)`.replace(/\\left\(([^\\]*)\\right\)/, '($1)')), worked: `The $x$-value stays the same, and the height becomes $1 \\div ${br(y)} = ${ratio(1, y)}$` };
        },
        function reciprocalAsymptote(rng) {
            const r = signed(rng, 1, 7), s = signed(rng, 1, 7), one = rng() < 0.5;
            return !one && (r === s) ? null : one ? { clue: `Write the equation of the vertical asymptote of $y = \\frac{1}{${lin(1, -r)}}$.`, ...tex(`x = ${r}`), worked: `The denominator is $0$ when $x = ${r}$, and the function has no value there` } : { clue: `$y = f(x)$ is a parabola that cuts the $x$-axis at $${Math.min(r, s)}$ and $${Math.max(r, s)}$. What are the vertical asymptotes of $y = \\frac{1}{f(x)}$?`, ...say(`$x = ${Math.min(r, s)}$ and $x = ${Math.max(r, s)}$`), worked: `Where $f(x) = 0$, the reciprocal has no value, so the zeroes $${Math.min(r, s)}$ and $${Math.max(r, s)}$ become vertical asymptotes` };
        },
        function absolutePoint(rng) {
            const x = signed(rng, 1, 7), y = signed(rng, 1, 7), out = rng() < 0.5;
            return out ? { clue: `${pt(x, y)} is on the graph of $y = f(x)$. Which point must be on $y = |f(x)|$?`, ...tex(`(${x}, ${Math.abs(y)})`), worked: `The height becomes its size: $|${y}| = ${Math.abs(y)}$. The $x$-value does not change` } : { clue: `${pt(Math.abs(x), y)} is on the graph of $y = f(x)$. Which other point must be on $y = f(|x|)$?`, ...tex(`(-${Math.abs(x)}, ${y})`), worked: `$|-${Math.abs(x)}| = ${Math.abs(x)}$, so the height at $x = -${Math.abs(x)}$ is also $${y}$` };
        },
        function addHeights(rng) {
            const x = signed(rng, 1, 6), p = signed(rng, 1, 9), q = signed(rng, 1, 9), plus = rng() < 0.5, v = plus ? p + q : p - q;
            return { clue: `$f(${x}) = ${p}$ and $g(${x}) = ${q}$. Find the height of $y = f(x) ${plus ? '+' : '-'} g(x)$ at $x = ${x}$.`, ...amount(v), worked: `${plus ? 'Add' : 'Subtract'} the heights: $${p} ${plus ? '+' : '-'} ${br(q)} = ${v}$` };
        },
        function whichPart(rng) {
            const [q, a, w] = rcFresh(rng, [['y = |f(x)|', 'The parts below the $x$-axis are reflected in it', 'A negative height becomes positive, and the other heights stay the same'], ['y = f(|x|)', 'The part for $x \\ge 0$ is kept and reflected in the $y$-axis', 'A negative $x$ gives the same height as the matching positive $x$'], ['y = -f(x)', 'The whole graph is reflected in the $x$-axis', 'Every height changes sign'], ['y = f(-x)', 'The whole graph is reflected in the $y$-axis', 'Every $x$-value changes sign']], 'ext11 part');
            return { ...mcq(rng, `How is the graph of $${q}$ made from the graph of $y = f(x)$?`, [a, ...['The parts below the $x$-axis are reflected in it', 'The part for $x \\ge 0$ is kept and reflected in the $y$-axis', 'The whole graph is reflected in the $x$-axis', 'The whole graph is reflected in the $y$-axis'].filter(t => t !== a)]), worked: w };
        },
        function trigPeriod(rng) {
            const [f, p, a, w] = rcFresh(rng, [['\\sec x', '2\\pi', '\\frac{\\pi}{2}', '\\cos'], ['\\operatorname{cosec} x', '2\\pi', '\\pi', '\\sin'], ['\\cot x', '\\pi', '\\pi', '\\tan']], 'ext11 rec trig'), per = rng() < 0.5;
            return per ? { clue: `What is the period of $y = ${f}$, in radians?`, ...tex(p), worked: `It is $\\frac{1}{${w} x}$, so it repeats as often as $${w} x$ does, every $${p}$` } : { clue: `Write the equation of the vertical asymptote of $y = ${f}$ with the smallest positive value of $x$.`, ...tex(`x = ${a}`), worked: `$${f}$ is $\\frac{1}{${w} x}$. $${w} x = 0$ first at $x = ${a}$` };
        },
    ],
    Medium: [
        function matchReciprocal(rng) {
            const r = ri(rng, 1, 3), a = rc(rng, [1, -1]), f = { f: 'zeros', a, z: [[-r], [r]] }, g = (c) => small([c], { asymptotes: true });
            const o = fourChoices(rng, g({ f: 'recip-of', p: f }), [g({ f: 'recip-of', p: { f: 'zeros', a: -a, z: [[-r], [r]] } }), small([f]), g({ f: 'recip-of', p: { f: 'square', a, k: a * r * r } })]);
            return { clue: `$f(x) = ${a < 0 ? `${r * r} - x^2` : `x^2 - ${r * r}`}$. Which sketch shows $y = \\frac{1}{f(x)}$?`, answer: o.answer, answerDisplay: o.answer, worked: `$f(x) = 0$ at $x = \\pm ${r}$, so there are two vertical asymptotes. $f(0) = ${-a * r * r}$, so the middle part is ${a > 0 ? 'below' : 'above'} the axis`, diagram: o.diagram };
        },
        function absoluteQuadratic(rng) {
            const r = ri(rng, 1, 3), a = rc(rng, [1, -1]), h = ri(rng, -1, 1), f = { f: 'zeros', a, z: [[h - r], [h + r]] };
            return r > 2 ? null : { clue: `The graph shows $y = f(x)$. Sketch $y = |f(x)|$ and give the coordinates of its turning point.`, ...tex(`(${h}, ${r * r})`), worked: `Reflect the part below the $x$-axis. The turning point at $(${h}, ${-a * r * r})$ ${a > 0 ? `moves to $(${h}, ${r * r})$` : `is already above the axis, so it stays at $(${h}, ${r * r})$`}`, diagram: plane([f], { essential: true }), answerDiagram: plane([{ f: 'abs-of', p: f }, { ...f, dash: true, color: 'm' }]) };
        },
        function evenVersion(rng) {
            const a = signed(rng, 1, 3), b = signed(rng, 1, 4);
            return { clue: `Write $y = f(|x|)$ without an absolute value sign for $x < 0$, if $f(x) = ${lin(a, b)}$.`, ...tex(`y = ${lin(-a, b)}`), worked: `For $x < 0$, $|x| = -x$. Replace $x$ by $-x$ in $${lin(a, b)}$`, answerDiagram: plane([{ f: 'even-of', p: { f: 'poly', c: [b, a] } }]) };
        },
        function domainOfSum(rng) {
            const a = ri(rng, -6, 1), b = a + ri(rng, 3, 8) || 1, q = rng() < 0.5, [s1, s2] = [`\\sqrt{x${shift(-a)}}`, `\\sqrt{${b} - x}`];
            return { clue: `$f(x) = ${s1}$ and $g(x) = ${s2}$. Find the domain of $y = f(x) ${q ? '+' : '-'} g(x)$.`, ...tex(`${a} \\le x \\le ${b}`), worked: `$f(x)$ needs $x \\ge ${a}$ and $g(x)$ needs $x \\le ${b}$. Both must have a value, so $x$ is in both` };
        },
        function horizontalAsymptote(rng) {
            const k = rc(rng, [2, 3, 4, 5, -2, -3, -4]), b = ri(rng, 2, 5);
            return { clue: `$y = f(x)$ gets closer and closer to $y = ${k}$ as $x \\to \\infty$. What does $y = \\frac{${b === 2 ? 1 : b}}{f(x)}$ get closer to?`, ...tex(`y = ${ratio(b === 2 ? 1 : b, k)}`), worked: `The heights of $f(x)$ approach $${k}$, so the new heights approach $${b === 2 ? 1 : b} \\div ${br(k)} = ${ratio(b === 2 ? 1 : b, k)}$` };
        },
        function readReciprocalMax(rng) {
            const h = signed(rng, 1, 4), k = ri(rng, 2, 9), a = rc(rng, [1, 2, 3]);
            return { clue: `Find the coordinates of the highest point of $y = \\frac{1}{${a === 1 ? '' : a}(x${shift(-h)})^2 + ${k}}$.`, ...tex(`\\left(${h}, \\frac{1}{${k}}\\right)`), worked: `The fraction is greatest when its denominator is least. That is at $x = ${h}$, where the denominator is $${k}$` };
        },
    ],
    Hard: [
        function reciprocalRange(rng) {
            const h = signed(rng, 1, 5), k = ri(rng, 1, 6), c = [h * h + k, -2 * h, 1];
            return { clue: `Complete the square to find the range of $y = \\frac{1}{${poly(c)}}$.`, ...tex(`0 < y \\le ${ratio(1, k)}`), worked: `$${poly(c)} = ${factor(h)}^2 + ${k}$\nThe denominator is at least $${k}$ and can be as large as you like\nSo $y$ is greatest at $${ratio(1, k)}$ and stays above $0$` };
        },
        function solveAbsGraph(rng) {
            const r = ri(rng, 2, 4), k = ri(rng, 1, r * r - 1), A = r * r + k, B = r * r - k, sA = surd(1, A), sB = surd(1, B);
            return { clue: `How many solutions does $|x^2 - ${r * r}| = ${k}$ have? Find them exactly.`, ...say(`Four: $x = \\pm ${sA}$, $\\pm ${sB}$`), worked: `$y = |x^2 - ${r * r}|$ has a peak of $${r * r}$ at $x = 0$, and $${k} < ${r * r}$, so the line cuts it four times\n$x^2 - ${r * r} = ${k}$ gives $x^2 = ${A}$, and $x = \\pm ${sA}$\n$x^2 - ${r * r} = -${k}$ gives $x^2 = ${B}$, and $x = \\pm ${sB}$`, answerDiagram: plane([{ f: 'abs-of', p: { f: 'poly', c: [-r * r, 0, 1] } }, { f: 'poly', c: [k], color: 'm' }], { x: [-r - 2, r + 2], y: [0, r * r + 4], yStep: undefined }) };
        },
        function kForThree(rng) {
            const r = ri(rng, 1, 9);
            return { clue: `For what value of $k$ does $|x^2 - ${r}| = k$ have exactly three solutions? For what values of $k$ does it have exactly two?`, ...say(`$k = ${r}$; $k = 0$ or $k > ${r}$`), worked: `The graph of $y = |x^2 - ${r}|$ touches the $x$-axis at two points and has a peak at $(0, ${r})$\nA line at the peak meets it three times\nA line above the peak, or the axis itself, meets it twice` };
        },
        function buildFunction(rng) {
            const r = signed(rng, 1, 6), s = signed(rng, 1, 6), k = rc(rng, [1, 2, 3, 4]), m = ratio(k, r * s);
            return r === s || r + s === 0 ? null : { clue: `$y = \\frac{k}{f(x)}$ has vertical asymptotes $x = ${Math.min(r, s)}$ and $x = ${Math.max(r, s)}$, where $f(x)$ is a monic quadratic. It cuts the $y$-axis at $${m}$. Find $f(x)$ and $k$.`, ...say(`$f(x) = ${poly([r * s, -r - s, 1])}$, $k = ${k}$`), worked: `The asymptotes are the zeroes of $f(x)$: $f(x) = ${factors(1, [r, s])}$, which is $${poly([r * s, -r - s, 1])}$\n$f(0) = ${r * s}$, so the curve cuts the axis at $\\frac{k}{${r * s}}$\nThis is $${m}$, so $k = ${k}$` };
        },
        function sumOfTwo(rng) {
            const a = ri(rng, 1, 9);
            return { clue: `$y = x + \\frac{${a * a}}{x}$ is the sum of $y = x$ and $y = \\frac{${a * a}}{x}$. Show that $y \\ge ${2 * a}$ for $x > 0$, and name both asymptotes.`, ...say('$x = 0$ and $y = x$'), worked: `$x + \\frac{${a * a}}{x} - ${2 * a}$ is $\\frac{(x - ${a})^2}{x}$, which is never negative for $x > 0$\nAs $x \\to 0$, $\\frac{${a * a}}{x}$ grows without limit, so $x = 0$ is an asymptote\nAs $x \\to \\infty$, $\\frac{${a * a}}{x} \\to 0$, so the curve approaches $y = x$` };
        },
    ],
};

// ── Inverse functions ───────────────────────────────────────────────────────────
export const INVERSES = {
    Easy: [
        function inverseLinear(rng) {
            const a = ri(rng, 2, 8), b = signed(rng, 1, 9);
            return { clue: `Find $f^{-1}(x)$ if $f(x) = ${lin(a, b)}$.`, ...tex(`f^{-1}(x) = \\frac{x${shift(-b)}}{${a}}`), worked: `Swap $x$ and $y$: $x = ${lin(a, b, 'y')}$. Make $y$ the subject: $${a}y = x${shift(-b)}$` };
        },
        function swapPoint(rng) {
            const a = signed(rng, 1, 9), b = signed(rng, 1, 9);
            return a === b ? null : { clue: `$f(${a}) = ${b}$, and $f(x)$ is one-to-one. What is $f^{-1}(${b})$?`, ...amount(a), worked: `The inverse undoes the function, so it takes $${b}$ back to $${a}$` };
        },
        function oneToOne(rng) {
            const [f, ok, w] = rcFresh(rng, [['x^2', false, '$2$ and $-2$ give the same value'], ['x^3', true, 'Each height is reached only once'], ['|x|', false, '$1$ and $-1$ give the same value'], ['2^x', true, 'The graph always rises, so each height is reached only once'], ['\\sin x', false, 'The wave reaches each height many times'], ['5 - 2x', true, 'The graph always falls, so each height is reached only once'], ['x^4 + 1', false, '$1$ and $-1$ give the same value'], ['\\sqrt{x}', true, 'The graph always rises, so each height is reached only once']], 'ext11 one to one');
            return { clue: `Is $f(x) = ${f}$ one-to-one? Use the horizontal line test.`, ...say(ok ? 'Yes' : 'No'), worked: ok ? `${w}, and no horizontal line meets it twice` : `${w}, so a horizontal line meets the graph more than once` };
        },
        function domainSwap(rng) {
            const a = ri(rng, -5, 3), b = a + ri(rng, 2, 8), c = ri(rng, -8, 3), d = c + ri(rng, 2, 9), dom = rng() < 0.5;
            return { clue: `A one-to-one function $f$ has domain $${a} \\le x \\le ${b}$ and range $${c} \\le y \\le ${d}$. What is the ${dom ? 'domain' : 'range'} of $f^{-1}$?`, ...tex(dom ? `${c} \\le x \\le ${d}` : `${a} \\le y \\le ${b}`), worked: `The inverse swaps the two: the ${dom ? 'domain' : 'range'} of $f^{-1}$ is the ${dom ? 'range' : 'domain'} of $f$` };
        },
        function mirrorLine(rng) {
            const a = signed(rng, 1, 9), b = signed(rng, 1, 9), k = ri(rng, 0, 1);
            return a === b ? null : k ? { clue: `${pt(a, b)} is reflected in the line $y = x$. What are its new coordinates?`, ...tex(`(${b}, ${a})`), worked: `A reflection in $y = x$ swaps the two coordinates, $${a}$ and $${b}$` } : { clue: `The graph of $f$ cuts the $y$-axis at $${b}$. Where does the graph of $f^{-1}$ cut the $x$-axis?`, ...tex(`x = ${b}`), worked: `$(0, ${b})$ is on $f$, so $(${b}, 0)$ is on $f^{-1}$` };
        },
    ],
    Medium: [
        function inverseRational(rng) {
            const a = signed(rng, 1, 6), k = ri(rng, 1, 9), c = signed(rng, 1, 6);
            return { clue: `Find $f^{-1}(x)$ if $f(x) = \\frac{${k}}{x${shift(-a)}}${shift(c)}$.`, ...tex(`f^{-1}(x) = \\frac{${k}}{x${shift(-c)}}${shift(a)}`), worked: `Swap: $x = \\frac{${k}}{y${shift(-a)}}${shift(c)}$. Then $y${shift(-a)} = \\frac{${k}}{x${shift(-c)}}$, and ${a > 0 ? 'add' : 'take away'} $${Math.abs(a)}$` };
        },
        function restrictQuadratic(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 7), c = [h * h + k, -2 * h, 1];
            return { clue: `Find the largest domain of the form $x \\ge a$ on which $f(x) = ${poly(c)}$ has an inverse function.`, ...tex(`x \\ge ${h}`), worked: `The axis of symmetry is $x = ${h}$. To the right of it the graph only rises, so it is one-to-one there` };
        },
        function inverseRoot(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 9);
            return { clue: `$f(x) = \\sqrt{${lin(a, b)}}$. Find $f^{-1}(x)$ and state its domain.`, ...say(`$f^{-1}(x) = ${a === 1 ? `x^2${shift(-b)}` : `\\frac{x^2${shift(-b)}}{${a}}`}$, $x \\ge 0$`), worked: `Swap and square: $x^2 = ${lin(a, b, 'y')}$. The range of $f$ is $y \\ge 0$, so the domain of $f^{-1}$ is $x \\ge 0$` };
        },
        function inverseExpLog(rng) {
            const a = signed(rng, 1, 6), c = signed(rng, 1, 7), ex = rng() < 0.5;
            return ex ? { clue: `Find the inverse function of $f(x) = e^{x${shift(a)}}${shift(c)}$.`, ...tex(`f^{-1}(x) = \\ln(x${shift(-c)})${shift(-a)}`), worked: `Swap: $x${shift(-c)} = e^{y${shift(a)}}$. Take logarithms: $y${shift(a)} = \\ln(x${shift(-c)})$, so $y = \\ln(x${shift(-c)})${shift(-a)}$. This is $f^{-1}(x)$` } : { clue: `Find the inverse function of $f(x) = \\ln(x${shift(a)})${shift(c)}$.`, ...tex(`f^{-1}(x) = e^{x${shift(-c)}}${shift(-a)}`), worked: `Swap: $x${shift(-c)} = \\ln(y${shift(a)})$. So $y = e^{x${shift(-c)}}${shift(-a)}$, which is $f^{-1}(x)$` };
        },
        function checkInverse(rng) {
            const a = ri(rng, 2, 9), b = signed(rng, 1, 9), ok = rng() < 0.5, g = ok ? `\\frac{x${shift(-b)}}{${a}}` : `\\frac{x}{${a}}${shift(-b)}`;
            return { clue: `$f(x) = ${lin(a, b)}$ and $g(x) = ${g}$. Find $f(g(x))$, and say whether $g$ is the inverse of $f$.`, ...say(ok ? '$x$; yes' : `$${join('x', -a * b + b)}$; no`), worked: ok ? `$${a} \\times ${g}${shift(b)}$ is $x${shift(-b)}${shift(b)}$, which is $x$` : `$${a}\\left(${g}\\right)${shift(b)}$ is $x${shift(-a * b)}${shift(b)}$, and $${-a * b} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${-a * b + b}$. This is not $x$` };
        },
        function sketchInverse(rng) {
            const a = rc(rng, [2, 3]), b = rc(rng, [-3, -2, 0, 1, 2]);
            return { clue: `The graph shows $y = f(x)$. Sketch $y = f^{-1}(x)$ on the same axes, and give its $x$-intercept.`, ...tex(`x = ${1 + b}`), worked: `Reflect the graph in the line $y = x$. $(0, ${1 + b})$ on $f$ becomes $(${1 + b}, 0)$ on $f^{-1}$`, diagram: plane([{ f: 'exp', base: a, k: b }]), answerDiagram: plane([{ f: 'exp', base: a, k: b }, { f: 'log', base: a, h: b, color: 'm' }, { f: 'poly', c: [0, 1], color: 'm', dash: true }]) };
        },
    ],
    Hard: [
        function inverseQuadratic(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 7), up = rng() < 0.5, c = [h * h + k, -2 * h, 1];
            return { clue: `$f(x) = ${poly(c)}$ for $x ${up ? '\\ge' : '\\le'} ${h}$. Find $f^{-1}(x)$ and its domain.`, ...say(`$f^{-1}(x) = ${h} ${up ? '+' : '-'} \\sqrt{x${shift(-k)}}$, $x \\ge ${k}$`), worked: `$f(x) = ${factor(h)}^2${shift(k)}$. Swap: $x${shift(-k)} = (y${shift(-h)})^2$\n$y${shift(-h)} = \\pm\\sqrt{x${shift(-k)}}$, and $y ${up ? '\\ge' : '\\le'} ${h}$ means the ${up ? 'positive' : 'negative'} root\nThe range of $f$ is $y \\ge ${k}$, so this is the domain of $f^{-1}$` };
        },
        function meetsInverse(rng) {
            const q = ri(rng, 2, 7), p = -ri(rng, 1, 7), c = [p * q, 1 - p - q, 1], h = (p + q - 1) / 2;   // f(x) = x at p, q; increasing for x >= h
            return q < h ? null : { clue: `$f(x) = ${poly(c)}$ for $x \\ge ${ratio(p + q - 1, 2)}$. Where does the graph of $f$ meet the graph of $f^{-1}$?`, ...(p >= h ? say(`${pt(p, p)} and ${pt(q, q)}`) : tex(`(${q}, ${q})`)), worked: `$f$ is increasing here, so the curves meet on the line $y = x$\n$${poly(c)} = x$ gives $${poly([c[0], c[1] - 1, 1])} = 0$\n$x = ${p}$ or $x = ${q}$, and ${p >= h ? 'both are' : `only $x = ${q}$ is`} in the domain` };
        },
        function selfInverse(rng) {
            const a = signed(rng, 1, 9), b = signed(rng, 1, 9);
            return a * a + b === 0 ? null : { clue: `Show that $f(x) = \\frac{${lin(a, b)}}{x${shift(-a)}}$ is its own inverse.`, ...say('$f^{-1}(x) = f(x)$'), worked: `Swap: $x(y${shift(-a)}) = ${lin(a, b, 'y')}$\n$xy ${a < 0 ? `+ ${coef(-a, 'y')}` : `- ${coef(a, 'y')}`} = ${lin(a, b)}$, so $y(x${shift(-a)}) = ${lin(a, b)}$\n$y = \\frac{${lin(a, b)}}{x${shift(-a)}}$, so $f^{-1}(x) = f(x)$` };
        },
        function inverseFraction(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 7), c = signed(rng, 1, 7);
            return a * -c === b ? null : { clue: `Find $f^{-1}(x)$ if $f(x) = \\frac{${lin(a, b)}}{x${shift(c)}}$, and state the domain of $f^{-1}$.`, ...say(`$f^{-1}(x) = \\frac{${join(coef(-c, 'x'), b)}}{x - ${a}}$, $x \\ne ${a}$`), worked: `Swap: $x(y${shift(c)}) = ${lin(a, b, 'y')}$\nCollect $y$: $y(x - ${a}) = ${join(coef(-c, 'x'), b)}$\nDivide. The denominator can't be $0$, so $x \\ne ${a}$` };
        },
        function valueWithoutFormula(rng) {
            const x = ri(rng, 1, 3), b = ri(rng, 1, 5), c = signed(rng, 1, 9), y = x ** 3 + b * x + c;
            return { clue: `$f(x) = x^3 + ${coef(b, 'x')}${shift(c)}$ is one-to-one. Find $f^{-1}(${y})$.`, ...amount(x), worked: `$f^{-1}(${y}) = k$ means $f(k) = ${y}$\n$k^3 + ${coef(b, 'k')} = ${y - c}$. Try whole numbers\n$${x}^3 + ${b} \\times ${x} = ${y - c}$, so $k = ${x}$, and there is no other because $f$ is one-to-one` };
        },
    ],
};

// ── Parametric equations ────────────────────────────────────────────────────────
export const PARAMETRIC = {
    Easy: [
        function pointAt(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 6), t = signed(rng, 1, 4), q = rc(rng, [1, 2]);
            return { clue: `A curve has $x = ${lin(a, b, 't')}$ and $y = ${q === 1 ? '' : q}t^2$. Find the point where $t = ${t}$.`, ...tex(`(${a * t + b}, ${q * t * t})`), worked: `$x = ${a === 1 ? '' : `${a} \\times `}${br(t)}${shift(b)} = ${a * t + b}$ and $y = ${q === 1 ? '' : `${q} \\times `}${br(t)}^2 = ${q * t * t}$` };
        },
        function lineParam(rng) {
            const a = signed(rng, 1, 6), m = ri(rng, 2, 6), b = signed(rng, 1, 6);
            return { clue: `Find the Cartesian equation of $x = t${shift(a)}$, $y = ${lin(m, b, 't')}$.`, ...tex(`y = ${lin(m, b - a * m)}`), worked: `$t = x${shift(-a)}$, so $y = ${m}(x${shift(-a)})${shift(b)}$. Expand: $${-a * m}${shift(b)} = ${b - a * m}$` };
        },
        function circleParam(rng) {
            const r = ri(rng, 2, 12), which = rng() < 0.5;
            return which ? { clue: `What is the Cartesian equation of $x = ${r}\\cos\\theta$, $y = ${r}\\sin\\theta$?`, ...tex(`x^2 + y^2 = ${r * r}`), worked: `$x^2 + y^2$ is $${r}^2(\\cos^2\\theta + \\sin^2\\theta)$, and $${r}^2 = ${r * r}$` } : { clue: `Write the circle $x^2 + y^2 = ${r * r}$ in parametric form, using $\\theta$.`, ...say(`$x = ${r}\\cos\\theta$, $y = ${r}\\sin\\theta$`), worked: `The radius is $\\sqrt{${r * r}} = ${r}$` };
        },
        function parabolaParam(rng) {
            const a = ri(rng, 1, 6);
            return { clue: `Find the Cartesian equation of $x = ${2 * a}t$, $y = ${coef(a, 't^2')}$.`, ...tex(`x^2 = ${4 * a}y`), worked: `$x^2 = ${4 * a * a}t^2$, and $${4 * a * a}t^2 = ${4 * a} \\times ${coef(a, 't^2')}$, which is $${4 * a}y$` };
        },
        function whichCurve(rng) {
            const k = ri(rng, 2, 9), [x, y, a, w] = rcFresh(rng, [[`${k}\\cos\\theta`, `${k}\\sin\\theta`, 'A circle', 'Square and add, and the parameter goes'], ['t', `t^2 - ${k}`, 'A parabola', `Put $t = x$ in $y$: $y = x^2 - ${k}$`], [`t + ${k}`, `3t - ${k}`, 'A straight line', 'Both are linear in $t$'], [`${k}t`, `${k}t^2`, 'A parabola', '$y$ is a multiple of $x^2$'], [`${k} - t`, `2t`, 'A straight line', 'Both are linear in $t$']], 'ext11 which curve');
            return { clue: `What type of curve has the parametric equations $x = ${x}$, $y = ${y}$?`, ...say(a), worked: w };
        },
    ],
    Medium: [
        function quadraticParam(rng) {
            const a = signed(rng, 1, 5), b = signed(rng, 1, 5), c = [a * a + b, -2 * a, 1];
            return { clue: `Find the Cartesian equation of $x = t${shift(a)}$, $y = t^2${shift(b)}$, in the form $y = x^2 + px + q$.`, ...tex(`y = ${poly(c)}`), worked: `$t = x${shift(-a)}$, so $y = (x${shift(-a)})^2${shift(b)}$. Expand: $y = ${poly([a * a, -2 * a, 1])}${shift(b)}$, and $${a * a}${shift(b)} = ${a * a + b}$` };
        },
        function circleCentre(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 6), r = ri(rng, 2, 7);
            return { clue: `A circle has $x = ${h} + ${r}\\cos\\theta$ and $y = ${k} + ${r}\\sin\\theta$. Find its centre, its radius and its Cartesian equation.`, ...say(`${pt(h, k)}, $${r}$; $(x${shift(-h)})^2 + (y${shift(-k)})^2 = ${r * r}$`), worked: `$x${shift(-h)} = ${r}\\cos\\theta$ and $y${shift(-k)} = ${r}\\sin\\theta$. Square and add: $${r}^2 = ${r * r}$` };
        },
        function lineToParam(rng) {
            const m = signed(rng, 2, 6), b = signed(rng, 1, 7), a = signed(rng, 1, 5);
            return { clue: `The line $y = ${lin(m, b)}$ is written with $x = t${shift(a)}$. Find $y$ in terms of $t$.`, ...tex(`y = ${lin(m, m * a + b, 't')}`), worked: `$y = ${m}(t${shift(a)})${shift(b)}$. Expand: $${m * a}${shift(b)} = ${m * a + b}$` };
        },
        function parameterFromPoint(rng) {
            const a = ri(rng, 1, 5), t = signed(rng, 1, 6);
            return { clue: `${pt(2 * a * t, a * t * t)} is on the parabola $x = ${2 * a}t$, $y = ${coef(a, 't^2')}$. What is the value of $t$ there?`, ...tex(`t = ${t}`), worked: `$${2 * a}t = ${2 * a * t}$, so $t = ${t}$. Check in $y$: $${a === 1 ? '' : `${a} \\times `}${br(t)}^2 = ${a * t * t}$` };
        },
        function restrictedParam(rng) {
            const k = signed(rng, 1, 7);
            return { clue: `A curve has $x = \\sqrt{t}$ and $y = t${shift(k)}$ for $t \\ge 0$. Find its Cartesian equation, with any restriction on $x$.`, ...say(`$y = x^2${shift(k)}$, $x \\ge 0$`), worked: `$t = x^2$, so $y = x^2${shift(k)}$. A square root is never negative, so only the right half of the parabola is drawn` };
        },
        function trigParabola(rng) {
            const k = ri(rng, 2, 8);
            return { clue: `Eliminate $\\theta$ from $x = ${k}\\cos\\theta$ and $y = \\sin^2\\theta$.`, ...tex(`y = 1 - \\frac{x^2}{${k * k}}`), worked: `$\\cos\\theta = \\frac{x}{${k}}$, and $\\sin^2\\theta = 1 - \\cos^2\\theta$. $${k}^2 = ${k * k}$` };
        },
    ],
    Hard: [
        function meetsLine(rng) {
            const p = signed(rng, 1, 5), q = signed(rng, 1, 5), m = p + q, b = -p * q;   // (t, t^2) meets y = mx + b
            return p >= q || !m ? null : { clue: `The curve $x = t$, $y = t^2$ meets the line $y = ${lin(m, b)}$ at two points. Find the values of $t$ and the distance between the points.`, ...say(`$t = ${p}$, $${q}$; $${surd(1, (q - p) ** 2 * (1 + m * m))}$`), worked: `$t^2 = ${lin(m, b, 't')}$, so $${factors(1, [p, q], 't')} = 0$\nThe points are $(${p}, ${p * p})$ and $(${q}, ${q * q})$\n$\\sqrt{${q - p}^2 + ${br(q * q - p * p)}^2} = ${surd(1, (q - p) ** 2 * (1 + m * m))}$` };
        },
        function chordGradient(rng) {
            const a = ri(rng, 1, 5);
            return { clue: `$P$ and $Q$ are the points on $x = ${2 * a}t$, $y = ${coef(a, 't^2')}$ where $t = p$ and $t = q$. Show that the gradient of $PQ$ is $\\frac{p + q}{2}$, and find the equation of the chord.`, ...tex(`y = \\frac{p + q}{2}x - ${a === 1 ? '' : a}pq`), worked: `$\\frac{${a === 1 ? '' : a}(p^2 - q^2)}{${2 * a}(p - q)}$ is $\\frac{(p - q)(p + q)}{2(p - q)}$, and $p - q$ cancels\n$y - ${a === 1 ? '' : a}p^2 = \\frac{p + q}{2}(x - ${2 * a}p)$\nExpand: the $p^2$ terms cancel, which leaves $-${a === 1 ? '' : a}pq$` };
        },
        function twoCircleArcs(rng) {
            const r = ri(rng, 2, 9), [lo, hi, a, w] = rcFresh(rng, [['0', '\\pi', 'y \\ge 0', 'The sine of these angles is not negative, so it is the top half'], ['\\frac{\\pi}{2}', '\\frac{3\\pi}{2}', 'x \\le 0', 'The cosine of these angles is not positive, so it is the left half'], ['\\pi', '2\\pi', 'y \\le 0', 'The sine of these angles is not positive, so it is the bottom half']], 'ext11 arcs');
            return { clue: `$x = ${r}\\cos\\theta$ and $y = ${r}\\sin\\theta$ for $${lo} \\le \\theta \\le ${hi}$. Write the Cartesian equation with its restriction, and find the exact length of the curve.`, ...say(`$x^2 + y^2 = ${r * r}$, $${a}$; $${coef(r, '\\pi')}$`), worked: `Square and add: $x^2 + y^2 = ${r}^2(\\cos^2\\theta + \\sin^2\\theta)$, and $${r}^2 = ${r * r}$\n${w}: $${a}$\nHalf of $2\\pi \\times ${r}$ is $${coef(r, '\\pi')}$` };
        },
        function crossesAxes(rng) {
            const a = ri(rng, 1, 5), b = ri(rng, 1, 5);
            return a === b ? null : { clue: `A curve has $x = t^2 - ${b * b}$ and $y = t${shift(a)}$. Find where it crosses each axis, and its Cartesian equation.`, ...say(`$x = ${a * a - b * b}$; $y = ${a - b}$, $${a + b}$; $x = (y${shift(-a)})^2 - ${b * b}$`), worked: `$y = 0$ at $t = -${a}$: $x = ${a * a} - ${b * b} = ${a * a - b * b}$\n$x = 0$ at $t = \\pm ${b}$: $y = ${a - b}$ and $y = ${a + b}$\n$t = y - ${a}$, so $x = (y - ${a})^2 - ${b * b}$` };
        },
        function projectilePath(rng) {
            const u = ri(rng, 2, 9), v = 5 * ri(rng, 1, 6);
            return v === u ? null : { clue: `A ball is at $x = ${u}t$, $y = ${v}t - 5t^2$ metres after $t$ seconds. Find the equation of its path, and how far it travels horizontally before it lands.`, ...say(`$y = ${ratio(v, u)}x - ${ratio(5, u * u)}x^2$; $${u * v / 5}$ m`), worked: `$t = \\frac{x}{${u}}$, so $y = ${ratio(v, u)}x - ${ratio(5, u * u)}x^2$\n$y = 0$ when $5t(${v / 5} - t) = 0$, so it lands at $t = ${v / 5}$\n$x = ${u} \\times ${v / 5} = ${u * v / 5}$` };
        },
    ],
};

// ── Inequalities ────────────────────────────────────────────────────────────────
const flip = { '<': '>', '>': '<', '\\le': '\\ge', '\\ge': '\\le' };
const sign = (rng) => rc(rng, Object.keys(flip));
const strict = (s) => s === '<' || s === '>', up = (s) => s === '>' || s === '\\ge';
const lt = (s) => (strict(s) ? '<' : '\\le'), gt = (s) => (strict(s) ? '>' : '\\ge');
/** Between p and q, or outside them, as display text; `only` leaves out an end where the function has no value. */
const between = (p, q, a = '<', b = '<') => `$${p} ${a} x ${b} ${q}$`;
const outside = (p, q, a = '<', b = '>') => `$x ${a} ${p}$ or $x ${b} ${q}$`;
export const INEQUALITIES_X = {
    Easy: [
        function absLess(rng) {
            const k = ri(rng, 1, 9), a = signed(rng, 1, 7), s = sign(rng);
            return { clue: `Solve $|x${shift(-a)}| ${s} ${k}$.`, ...say(up(s) ? outside(a - k, a + k, lt(s), gt(s)) : between(a - k, a + k, lt(s), lt(s))), worked: `The distance from $x$ to $${a}$ is ${up(s) ? 'more' : 'less'} than ${strict(s) ? '' : 'or equal to '}$${k}$. The ends are $${a} - ${k} = ${a - k}$ and $${a} + ${k} = ${a + k}$` };
        },
        function absPlain(rng) {
            const k = ri(rng, 2, 15), s = sign(rng), m = ri(rng, 2, 5);
            return { clue: `Solve $|${m}x| ${s} ${m * k}$.`, ...say(up(s) ? outside(-k, k, lt(s), gt(s)) : between(-k, k, lt(s), lt(s))), worked: `Divide by $${m}$: $|x| ${s} ${k}$, so the distance from $0$ is ${up(s) ? 'more' : 'less'} than ${strict(s) ? '' : 'or equal to '}$${k}$` };
        },
        function cubicSign(rng) {
            const [p, q, r] = [ri(rng, -6, -2), ri(rng, -1, 1), ri(rng, 2, 6)], x = rc(rng, [p - 1, r + 1, q + 1, p + 1].filter(v => ![p, q, r].includes(v))), v = (x - p) * (x - q) * (x - r);
            return { clue: `$P(x) = ${factors(1, [p, q, r])}$. Is $P(x)$ positive or negative at $x = ${x}$?`, ...say(v > 0 ? 'Positive' : 'Negative'), worked: `The three factors are $${[p, q, r].map(t => x - t).sort((m, n) => m - n).join('$, $')}$. Their product is $${v}$` };
        },
        function denominatorZero(rng) {
            const a = signed(rng, 1, 9), k = ri(rng, 2, 9);
            return { clue: `Which value of $x$ can never be in the solution of $\\frac{${k}}{x${shift(-a)}} ${rc(rng, ['\\ge', '\\le'])} 1$?`, ...tex(`x = ${a}`), worked: `The denominator would be $0$ at $x = ${a}$, so the fraction has no value there` };
        },
        function fractionSign(rng) {
            const a = signed(rng, 1, 9), k = ri(rng, 1, 9), s = rc(rng, ['<', '>']);
            return { clue: `Solve $\\frac{${k}}{x${shift(-a)}} ${s} 0$.`, ...tex(`x ${s} ${a}`), worked: `The top is positive, so the fraction is ${s === '>' ? 'positive' : 'negative'} when $x${shift(-a)} ${s} 0$` };
        },
    ],
    Medium: [
        function absLinear(rng) {
            const a = ri(rng, 2, 5), p = ri(rng, -6, 3), q = p + 2 * ri(rng, 1, 4), b = -a * (p + q) / 2, k = a * (q - p) / 2, s = sign(rng);
            return !b ? null : { clue: `Solve $|${lin(a, b)}| ${s} ${k}$.`, ...say(up(s) ? outside(p, q, lt(s), gt(s)) : between(p, q, lt(s), lt(s))), worked: up(s) ? `$${lin(a, b)} ${gt(s)} ${k}$ or $${lin(a, b)} ${lt(s)} -${k}$. So $${a}x ${gt(s)} ${k - b}$ or $${a}x ${lt(s)} ${-k - b}$` : `$-${k} ${lt(s)} ${lin(a, b)} ${lt(s)} ${k}$. ${b > 0 ? 'Take away' : 'Add'} $${Math.abs(b)}$: $${-k - b} ${lt(s)} ${a}x ${lt(s)} ${k - b}$. Divide by $${a}$` };
        },
        function cubicFactored(rng) {
            const p = ri(rng, -6, -1), q = p + ri(rng, 1, 4), r = q + ri(rng, 1, 5), s = sign(rng), a = up(s) ? `${between(p, q, lt(s), lt(s))} or $x ${gt(s)} ${r}$` : `$x ${lt(s)} ${p}$ or ${between(q, r, lt(s), lt(s))}`;
            return { clue: `Solve $${factors(1, [p, q, r])} ${s} 0$.`, ...say(a), worked: `The cubic is $0$ at $${p}$, $${q}$ and $${r}$, and rises on the whole. It is ${up(s) ? 'above' : 'below'} the axis ${up(s) ? `between $${p}$ and $${q}$, and after $${r}$` : `before $${p}$, and between $${q}$ and $${r}$`}` };
        },
        function linearFraction(rng) {
            const a = signed(rng, 1, 7), k = ri(rng, 1, 5), m = ri(rng, 1, 6), s = rc(rng, ['\\le', '\\ge', '<', '>']), e = a + m;   // mk/(x - a) s k
            return { clue: `Solve $\\frac{${m * k}}{x${shift(-a)}} ${s} ${k}$.`, ...say(up(s) ? between(a, e, '<', lt(s)) : `$x < ${a}$ or $x ${gt(s)} ${e}$`), worked: `Multiply by $(x${shift(-a)})^2$: $${m * k}(x${shift(-a)}) ${s} ${k === 1 ? '' : k}(x${shift(-a)})^2$. This gives $(x${shift(-a)})(x${shift(-e)}) ${flip[s]} 0$, and $x \\ne ${a}$` };
        },
        function repeatedCubic(rng) {
            const p = signed(rng, 1, 5), q = signed(rng, 1, 6), s = rc(rng, ['<', '>']);
            return p === q ? null : { clue: `Solve $(x${shift(-p)})^2(x${shift(-q)}) ${s} 0$.`, ...say(s === '>' ? (p > q ? `$x > ${q}$, $x \\ne ${p}$` : `$x > ${q}$`) : p < q ? `$x < ${q}$, $x \\ne ${p}$` : `$x < ${q}$`), worked: `The square is never negative, so the sign comes from $x${shift(-q)}$. At $x = ${p}$ the product is $0$${(s === '>') === p > q ? ', so leave that value out' : ', which the answer already leaves out'}` };
        },
        function fractionZero(rng) {
            const p = ri(rng, -7, 3), q = p + ri(rng, 1, 7), s = sign(rng), top = rng() < 0.5, [n, d] = top ? [p, q] : [q, p];
            return { clue: `Solve $\\frac{x${shift(-n)}}{x${shift(-d)}} ${s} 0$.`, ...say(up(s) ? outside(p, q, top ? lt(s) : '<', top ? '>' : gt(s)) : between(p, q, top ? lt(s) : '<', top ? '<' : lt(s))), worked: `The fraction has the same sign as $(x${shift(-n)})(x${shift(-d)})$, which is ${up(s) ? 'positive outside' : 'negative between'} $${p}$ and $${q}$. $x = ${d}$ is never included${strict(s) ? '' : `, but $x = ${n}$ is`}` };
        },
    ],
    Hard: [
        function fractionOneSide(rng) {
            const d = signed(rng, 1, 6), k = ri(rng, 2, 4), e = d + signed(rng, 1, 6), s = rc(rng, ['\\le', '\\ge']);   // (x + c)/(x - d) against k, equal at e
            const c = k * (e - d) - e, lo = Math.min(d, e), hi = Math.max(d, e), ge = s === '\\ge';   // difference = (1 - k)(x - e)/(x - d)
            return { clue: `Solve $\\frac{x${shift(c)}}{x${shift(-d)}} ${s} ${k}$.`, ...say(ge ? between(lo, hi, lo === d ? '<' : '\\le', hi === d ? '<' : '\\le') : outside(lo, hi, lo === d ? '<' : '\\le', hi === d ? '>' : '\\ge')), worked: `Take $${k}$ from both sides: $\\frac{x${shift(c)} - ${k}(x${shift(-d)})}{x${shift(-d)}} ${s} 0$\nThe top is $${lin(1 - k, c + k * d)}$, so $\\frac{${k === 2 ? '' : k - 1}(x${shift(-e)})}{x${shift(-d)}} ${flip[s]} 0$\nThis is ${ge ? 'between' : 'outside'} $${lo}$ and $${hi}$, without $x = ${d}$` };
        },
        function fractionWithX(rng) {
            const p = ri(rng, -6, -1), q = ri(rng, 1, 6), s = rc(rng, ['<', '>']), b = p + q, c = -p * q;   // x < b + c/x  => (x - p)(x - q)/x
            return !b ? null : { clue: `Solve $x ${s} ${b} + \\frac{${c}}{x}$.`, ...say(s === '<' ? `$x < ${p}$ or ${between(0, q)}` : `${between(p, 0)} or $x > ${q}$`), worked: `Bring to one side: $\\frac{${poly([-c, -b, 1])}}{x} ${s} 0$\n$\\frac{${factors(1, [p, q])}}{x} ${s} 0$, with changes of sign at $${p}$, $0$ and $${q}$\nFor large $x$ it is positive, and the sign alternates from there` };
        },
        function absTwoSides(rng) {
            const a = signed(rng, 1, 6), b = a + 2 * signed(rng, 1, 4), m = (a + b) / 2, s = rc(rng, ['<', '>']);
            return !b ? null : { clue: `Solve $|x${shift(-a)}| ${s} |x${shift(-b)}|$.`, ...tex(`x ${(s === '<') === a < b ? '<' : '>'} ${m}`), worked: `$x$ must be ${s === '<' ? 'closer to' : 'further from'} $${a}$ than ${s === '<' ? 'to' : 'from'} $${b}$\nThe point halfway is $\\frac{${a} + ${br(b)}}{2} = ${m}$\n$${a}$ is to the ${a < b ? 'left' : 'right'} of it` };
        },
        function expandedCubic(rng) {
            const p = ri(rng, -4, -1), q = ri(rng, 1, 4), s = rc(rng, ['\\le', '\\ge']), c = [0, p * q, -p - q, 1];
            return !c[2] ? null : { clue: `Factorise $${poly(c)}$, and hence solve $${poly(c)} ${s} 0$.`, ...say(s === '\\ge' ? `${between(p, 0, '\\le', '\\le')} or $x \\ge ${q}$` : `$x \\le ${p}$ or ${between(0, q, '\\le', '\\le')}`), worked: `Take out $x$: $x(${poly([p * q, -p - q, 1])})$\n$x(x${shift(-p)})(x${shift(-q)})$ is $0$ at $${p}$, $0$ and $${q}$\nThe cubic is positive for large $x$, and its sign changes at each zero` };
        },
        function absGraphical(rng) {
            const m = ri(rng, 2, 3), a = ri(rng, 1, 5);
            return { clue: `Solve $|x - ${a}| < ${m}x$.`, ...tex(`x > ${ratio(a, m + 1)}`), worked: `$${m}x$ must be positive, so $x > 0$\nFor $0 < x < ${a}$: $${a} - x < ${m}x$, so $x > ${ratio(a, m + 1)}$\nFor $x \\ge ${a}$: $x - ${a} < ${m}x$ is always true`, answerDiagram: plane([{ f: 'abs', h: a }, { f: 'poly', c: [0, m], color: 'm' }], { x: [-2, 6], y: [-1, 6] }) };
        },
    ],
};
