// generators/topics/senior/ext12Inverse.js — Year 12 Extension 1, Inverse trigonometric functions (ME1-12-03).
//   Easy   — one exact value, one domain or range
//   Medium — a transformed graph, a triangle inside a composition
//   Hard   — a proof, an equation, a sum of two inverse values

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { say } from '../../shared/senior.js';
import { gcd, ratio } from '../../shared/lineTex.js';
import { coef, exact, join, lin, piTex, rad, surd, tex } from '../../shared/calcTex.js';

const NAMES = ['sin', 'cos', 'tan'];
const inv = (f, t = 'x') => `\\${f}^{-1}${t === 'x' ? ' x' : /^\\left/.test(t) ? t : /\\frac/.test(t) ? `\\left(${t}\\right)` : `(${t})`}`;
/** The angle, in degrees, that the inverse function gives for an exact value of f at d degrees. */
const principal = (f, d) => { const t = ((d % 360) + 360) % 360; return f === 'cos' ? (t > 180 ? 360 - t : t) : f === 'sin' ? (t <= 90 ? t : t < 270 ? 180 - t : t - 360) : (t < 90 ? t : t < 270 ? t - 180 : t - 360); };
const ANGLES = { sin: [-90, -60, -45, -30, 30, 45, 60, 90], cos: [0, 30, 45, 60, 90, 120, 135, 150, 180], tan: [-60, -45, -30, 30, 45, 60] };
const RANGE = { sin: '-\\frac{\\pi}{2} \\le y \\le \\frac{\\pi}{2}', cos: '0 \\le y \\le \\pi', tan: '-\\frac{\\pi}{2} < y < \\frac{\\pi}{2}' };
const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]];
const PI = Math.PI;
const WHERE = { sin: '$-\\frac{\\pi}{2}$ to $\\frac{\\pi}{2}$', cos: '$0$ to $\\pi$', tan: '$-\\frac{\\pi}{2}$ to $\\frac{\\pi}{2}$' };
const shift = (c) => (c ? ` ${c > 0 ? '+' : '-'} ${Math.abs(c)}` : '');
const FN = { sin: 'asin', cos: 'acos', tan: 'atan' };
const graph = (curves, x, y, more = {}) => ({ type: 'curves', essential: true, x, y, W: 176, H: 130, curves, ...more });
/** Heights named as multiples of π. */
const piTicks = (...q) => q.map(([p, d]) => ({ at: p * PI / d, s: p === 0 ? '0' : `${p === 1 ? '' : p === -1 ? '-' : p}π${d === 1 ? '' : `/${d}`}` }));

// ── Definitions and exact values ────────────────────────────────────────────────
export const INV_VALUES = {
    Easy: [
        function value(rng) {
            const f = rc(rng, NAMES), d = rc(rng, ANGLES[f]), v = exact(f, d);
            return { clue: `Find the exact value of $${inv(f, v)}$, in radians.`, ...tex(rad(d)), worked: `Find the angle from ${WHERE[f]} with $\\${f}$ equal to $${v}$: it is $${rad(d)}$` };
        },
        function domainRange(rng) {
            const f = rc(rng, NAMES), dom = f !== 'tan' && rng() < 0.5;
            return { clue: `Write the ${dom ? 'domain' : 'range'} of $y = ${inv(f)}$.`, ...tex(dom ? '-1 \\le x \\le 1' : RANGE[f]), worked: dom ? `$\\${f}$ only takes values from $-1$ to $1$, and these are the inputs of its inverse` : `It is the part of the domain of $\\${f} x$ that was kept to make the function one-to-one, from ${WHERE[f]}` };
        },
        function defined(rng) {
            const f = rc(rng, NAMES), [p, q] = rc(rng, [[1, 3], [3, 2], [-5, 4], [2, 1], [-2, 3], [-1, 1], [4, 5], [7, 3]]), ok = f === 'tan' || Math.abs(p / q) <= 1;
            return { clue: `Does $${inv(f, ratio(p, q))}$ have a value?`, ...say(ok ? 'Yes' : 'No'), worked: f === 'tan' ? '$\\tan$ takes every value, so its inverse accepts any number' : `The input must be from $-1$ to $1$, and $${ratio(p, q)}$ is ${ok ? '' : 'not '}in that interval` };
        },
        function restriction(rng) {
            const f = rc(rng, NAMES), all = { sin: '$-\\frac{\\pi}{2} \\le x \\le \\frac{\\pi}{2}$', cos: '$0 \\le x \\le \\pi$', tan: '$-\\frac{\\pi}{2} < x < \\frac{\\pi}{2}$' };
            return { ...mcq(rng, `To which domain is $y = \\${f} x$ restricted to define $${inv(f)}$?`, [all[f], ...Object.values(all).filter(t => t !== all[f]), '$0 \\le x \\le 2\\pi$']), worked: `On this interval $\\${f} x$ is one-to-one and still takes ${f === 'tan' ? 'every real value' : 'every value from $-1$ to $1$'}` };
        },
        function negative(rng) {
            const f = rc(rng, NAMES), [v, w] = { sin: [`-${inv('sin')}`, 'The sine function is odd, and so is its inverse'], cos: [`\\pi - ${inv('cos')}`, '$\\cos(\\pi - \\theta) = -\\cos\\theta$'], tan: [`-${inv('tan')}`, 'The tangent function is odd, and so is its inverse'] }[f];
            return { clue: `Write $${inv(f, '-x')}$ in terms of $${inv(f)}$.`, ...tex(v), worked: `${w}, so $${inv(f, '-x')}$ is $${v}$` };
        },
        function oddEven(rng) {
            const f = rc(rng, NAMES);
            return { clue: `Is $y = ${inv(f)}$ odd, even or neither?`, ...say(f === 'cos' ? 'Neither' : 'Odd'), worked: f === 'cos' ? '$\\cos^{-1}(-x) = \\pi - \\cos^{-1} x$, which is neither $\\cos^{-1} x$ nor its opposite' : `$${inv(f, '-x')} = -${inv(f)}$, so the graph has point symmetry about the origin` };
        },
    ],
    Medium: [
        function sumOfValues(rng) {
            const f = rc(rng, NAMES), g = rc(rng, NAMES), a = rc(rng, ANGLES[f].filter(Boolean)), b = rc(rng, ANGLES[g].filter(Boolean)), s = rc(rng, [1, -1]), t = a + s * b;
            return !t ? null : { clue: `Find the exact value of $${inv(f, exact(f, a))} ${s > 0 ? '+' : '-'} ${inv(g, exact(g, b))}$.`, ...tex(rad(t)), worked: `The two angles are $${rad(a)}$ and $${rad(b)}$. ${s > 0 ? 'Their sum' : 'The first less the second'} is $${rad(t)}$` };
        },
        function outsideRange(rng) {
            const f = rc(rng, NAMES), d = rc(rng, [120, 135, 150, 210, 225, 240, 300, 315, 330].filter(t => principal(f, t) !== t)), p = principal(f, d);
            return { clue: `Find the exact value of $${inv(f, `\\${f}${rad(d)}`)}$.`, ...tex(rad(p)), worked: `$${rad(d)}$ is outside the range of $${inv(f)}$. $\\${f}${rad(d)} = ${exact(f, d)}$, and the angle from ${WHERE[f]} with this value is $${rad(p)}$` };
        },
        function complementary(rng) {
            const [a, c] = [ri(rng, 1, 8), 9], r = ratio(a, c), [q, v, w] = rcFresh(rng, [[`${inv('sin', r)} + ${inv('cos', r)}`, '\\frac{\\pi}{2}', '$\\sin^{-1} x + \\cos^{-1} x = \\frac{\\pi}{2}$ for every $x$ from $-1$ to $1$'], [`${inv('sin', r)} + ${inv('sin', `-${r}`)}`, '0', '$\\sin^{-1}(-x) = -\\sin^{-1} x$, so the two cancel'], [`${inv('cos', r)} + ${inv('cos', `-${r}`)}`, '\\pi', '$\\cos^{-1}(-x) = \\pi - \\cos^{-1} x$'], [`${inv('tan', r)} + ${inv('tan', `-${r}`)}`, '0', '$\\tan^{-1}(-x) = -\\tan^{-1} x$, so the two cancel']], 'ext12 comp');
            return { clue: `Without a calculator, find the exact value of $${q}$.`, ...tex(v), worked: `${w}. The answer is $${v}$` };
        },
        function ofInverse(rng) {
            const f = rc(rng, NAMES), g = NAMES.filter(x => x !== f)[ri(rng, 0, 1)], d = rc(rng, ANGLES[f].filter(t => t && exact(g, t) != null)), v = exact(g, d);
            return { clue: `Find the exact value of $\\${g}\\left(${inv(f, exact(f, d))}\\right)$.`, ...tex(v), worked: `$${inv(f, exact(f, d))} = ${rad(d)}$, and $\\${g}$ of this is $${v}$` };
        },
        function functionOf(rng) {
            const k = ri(rng, 2, 9), f = rc(rng, ['sin', 'cos']);
            return { clue: `For which values of $x$ is $${inv(f, `${k}x`)}$ defined?`, ...tex(`-\\frac{1}{${k}} \\le x \\le \\frac{1}{${k}}`), worked: `The input must satisfy $-1 \\le ${k}x \\le 1$. Divide by $${k}$` };
        },
        function decimalAngle(rng) {
            const f = rc(rng, NAMES), v = Math.round((f === 'tan' ? 0.4 + rng() * 3 : 0.1 + rng() * 0.8) * 100) / 100, s = f === 'sin' ? 1 : rc(rng, [1, 1, -1]), t = { sin: Math.asin, cos: Math.acos, tan: Math.atan }[f](s * v), m = Math.abs(t * 100) % 1;
            return Math.abs(m - 0.5) < 0.05 ? null : { clue: `Find $${inv(f, `${s * v}`)}$ in radians, to two decimal places.`, answer: t.toFixed(2), answerDisplay: `$${t.toFixed(2)}$`, worked: `Set the calculator to radians: $${inv(f, `${s * v}`)} \\approx ${t.toFixed(2)}$${f === 'cos' && s < 0 ? '. A negative input gives an angle past $\\frac{\\pi}{2}$' : ''}` };
        },
    ],
    Hard: [
        function provePair(rng) {
            const k = rcFresh(rng, [0, 1, 2, 3], 'ext12 inv proof');
            return [{ clue: 'Prove that $\\sin^{-1} x + \\cos^{-1} x = \\frac{\\pi}{2}$ for $-1 \\le x \\le 1$.', ...say('Proof in the working'), worked: 'Let $\\theta = \\sin^{-1} x$, so $x = \\sin\\theta = \\cos\\left(\\frac{\\pi}{2} - \\theta\\right)$\n$-\\frac{\\pi}{2} \\le \\theta \\le \\frac{\\pi}{2}$, so $0 \\le \\frac{\\pi}{2} - \\theta \\le \\pi$, which is the range of $\\cos^{-1}$\nSo $\\cos^{-1} x = \\frac{\\pi}{2} - \\theta$, and the sum is $\\frac{\\pi}{2}$' },
                { clue: 'Prove that $\\cos^{-1}(-x) = \\pi - \\cos^{-1} x$ for $-1 \\le x \\le 1$.', ...say('Proof in the working'), worked: 'Let $\\theta = \\cos^{-1} x$, so $x = \\cos\\theta$ and $0 \\le \\theta \\le \\pi$\n$-x = -\\cos\\theta = \\cos(\\pi - \\theta)$\n$0 \\le \\pi - \\theta \\le \\pi$, so $\\cos^{-1}(-x) = \\pi - \\theta$, which is the result' },
                { clue: 'Prove that $\\tan^{-1}(-x) = -\\tan^{-1} x$ for all $x$.', ...say('Proof in the working'), worked: 'Let $\\theta = \\tan^{-1} x$, so $x = \\tan\\theta$ and $-\\frac{\\pi}{2} < \\theta < \\frac{\\pi}{2}$\n$-x = -\\tan\\theta = \\tan(-\\theta)$\n$-\\theta$ is in the same interval, so $\\tan^{-1}(-x) = -\\theta$, which is the result' },
                { clue: 'Prove that $\\tan^{-1} x + \\tan^{-1}\\frac{1}{x} = \\frac{\\pi}{2}$ for $x > 0$.', ...say('Proof in the working'), worked: 'Let $\\theta = \\tan^{-1} x$, so $x = \\tan\\theta$ and $0 < \\theta < \\frac{\\pi}{2}$\n$\\frac{1}{x} = \\cot\\theta = \\tan\\left(\\frac{\\pi}{2} - \\theta\\right)$\nThis angle is also between $0$ and $\\frac{\\pi}{2}$, so $\\tan^{-1}\\frac{1}{x} = \\frac{\\pi}{2} - \\theta$' }][k];
        },
        function tanSum(rng) {
            const q = ri(rng, 2, 9), p = ri(rng, 1, q - 1), [a, b, c, d] = [p, q, q - p, q + p];
            return gcd(p, q) > 1 ? null : { clue: `Show that $${inv('tan', ratio(p, q))} + ${inv('tan', ratio(c, d))} = \\frac{\\pi}{4}$.`, ...say('Proof in the working'), worked: `Use $\\tan(\\alpha + \\beta)$ with $\\tan\\alpha = ${ratio(a, b)}$ and $\\tan\\beta = ${ratio(c, d)}$\nTop: $${ratio(a, b)} + ${ratio(c, d)} = ${ratio(a * d + b * c, b * d)}$. Bottom: $1 - ${ratio(a * c, b * d)} = ${ratio(b * d - a * c, b * d)}$\nThey are equal, so $\\tan(\\alpha + \\beta) = 1$. Both angles are acute, so the sum is $\\frac{\\pi}{4}$` };
        },
        function sumAsInverse(rng) {
            const [a, b, c] = rc(rng, TRIPLES.slice(0, 4)), [p, q, r] = rc(rng, TRIPLES.slice(2)), v = a * q + b * p, w = b * q - a * p;
            return c === r || w <= 0 ? null : { clue: `Write $${inv('sin', ratio(a, c))} + ${inv('sin', ratio(p, r))}$ in the form $${inv('sin', 'k').replace('(k)', ' k')}$.`, ...tex(inv('sin', ratio(v, c * r))), worked: `Let the angles be $\\alpha$ and $\\beta$: $\\cos\\alpha = ${ratio(b, c)}$ and $\\cos\\beta = ${ratio(q, r)}$\n$\\sin(\\alpha + \\beta) = \\frac{${a} \\times ${q} + ${b} \\times ${p}}{${c * r}} = ${ratio(v, c * r)}$\n$\\cos(\\alpha + \\beta) = ${ratio(w, c * r)}$ is positive, so the sum is acute and equals $${inv('sin', ratio(v, c * r))}$` };
        },
        function doubleInverse(rng) {
            const [a, b, c] = rc(rng, TRIPLES), f = rc(rng, ['sin', 'cos']), v = f === 'sin' ? [2 * a * b, c * c] : [b * b - a * a, c * c];
            return { clue: `Find the exact value of $\\${f}\\left(2${inv('sin', ratio(a, c))}\\right)$.`, ...tex(ratio(...v)), worked: `Let $\\theta = ${inv('sin', ratio(a, c))}$, so $\\sin\\theta = ${ratio(a, c)}$ and $\\cos\\theta = ${ratio(b, c)}$\n${f === 'sin' ? '$\\sin 2\\theta$ is $2\\sin\\theta\\cos\\theta$' : '$\\cos 2\\theta$ is $\\cos^2\\theta - \\sin^2\\theta$'}\n$${f === 'sin' ? `2 \\times ${ratio(a, c)} \\times ${ratio(b, c)}` : `${ratio(b * b, c * c)} - ${ratio(a * a, c * c)}`} = ${ratio(...v)}$` };
        },
        function differenceTan(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 1, a - 1), t = [a - b, 1 + a * b];
            return { clue: `Write $${inv('tan', a)} - ${inv('tan', b)}$ as a single inverse tangent.`.replace(/\((\d)\)/g, ' $1'), ...tex(inv('tan', ratio(...t))), worked: `Let the angles be $\\alpha$ and $\\beta$, with $\\tan\\alpha = ${a}$ and $\\tan\\beta = ${b}$\n$\\tan(\\alpha - \\beta) = \\frac{${a} - ${b}}{1 + ${a} \\times ${b}} = ${ratio(...t)}$\nBoth angles are acute, so their difference is $${inv('tan', ratio(...t))}$` };
        },
    ],
};

// ── Graphs and transformations ──────────────────────────────────────────────────
/** k·f⁻¹(b x) + c·π/2, with its domain and range. */
function wave(rng, o = {}) {
    const f = o.f ?? rc(rng, NAMES), k = o.k ?? ri(rng, 1, 4), b = o.b ?? ri(rng, 1, 5), h = o.h ?? 0, ends = { sin: [-1, 1], cos: [0, 2], tan: [-1, 1] }[f];
    const inside = b === 1 ? lin(1, -h) : `${b}x`, y = coef(k, inv(f, inside));
    return { f, k, b, h, y, lo: [k * ends[0], 2], hi: [k * ends[1], 2], dom: [[-1 + h * b, b], [1 + h * b, b]] };
}
const rangeTex = (w, c = 0) => { const s = w.f === 'tan' ? '<' : '\\le', e = ([p, q]) => piTex(p + c * q, q); return `${e(w.lo)} ${s} y ${s} ${e(w.hi)}`; };
const domTex = (w) => `${ratio(...w.dom[0])} \\le x \\le ${ratio(...w.dom[1])}`;
export const INV_GRAPHS = {
    Easy: [
        function nameGraph(rng) {
            const f = rc(rng, NAMES), y = f === 'cos' ? [0, 1.1 * PI] : [-0.65 * PI, 0.65 * PI], ticks = f === 'cos' ? piTicks([1, 2], [1, 1]) : piTicks([-1, 2], [1, 2]);
            return { ...mcq(rng, 'Which function does the graph show?', [f, ...NAMES.filter(g => g !== f)].map(g => `$y = ${inv(g)}$`).concat([`$y = \\${f} x$`])), worked: { sin: 'It rises from $(-1, -\\frac{\\pi}{2})$ to $(1, \\frac{\\pi}{2})$ through the origin', cos: 'It falls from $(-1, \\pi)$ to $(1, 0)$', tan: 'It rises through the origin and approaches $y = \\pm\\frac{\\pi}{2}$' }[f], diagram: graph([{ f: FN[f] }], f === 'tan' ? [-5, 5] : [-1.5, 1.5], y, { yTicks: ticks, xStep: f === 'tan' ? undefined : 1, ...(f === 'tan' ? { lines: [{ y: PI / 2 }, { y: -PI / 2 }] } : {}) }) };
        },
        function endPoints(rng) {
            const f = rc(rng, ['sin', 'cos']), x = rc(rng, [-1, 0, 1]), d = f === 'sin' ? 90 * x : 90 - 90 * x;
            return { clue: `Write the coordinates of the point on $y = ${inv(f)}$ where $x = ${x}$.`, ...tex(`\\left(${x}, ${rad(d)}\\right)`), worked: `$${inv(f, `${x}`)} = ${rad(d)}$` };
        },
        function asymptote(rng) {
            const k = ri(rng, 1, 6), c = rc(rng, [0, 0, 1]);
            return { clue: `Write the equations of the asymptotes of $y = ${join(coef(k, inv('tan')), c ? '\\pi' : '')}$.`, ...say(`$y = ${piTex(k + 2 * c, 2)}$, $y = ${piTex(-k + 2 * c, 2)}$`), worked: `$${inv('tan')}$ approaches $\\pm\\frac{\\pi}{2}$${k > 1 ? `. Multiply by $${k}$: $\\pm${piTex(k, 2)}$` : ''}${c ? '. Then add $\\pi$' : ''}. The lines are $y = ${piTex(k + 2 * c, 2)}$ and $y = ${piTex(-k + 2 * c, 2)}$` };
        },
        function stretchRange(rng) {
            const w = wave(rng, { k: ri(rng, 2, 6), b: 1 });
            return { clue: `Find the range of $y = ${w.y}$.`, ...tex(rangeTex(w)), worked: `The range of $${inv(w.f)}$ is $${RANGE[w.f]}$. Multiply both ends by $${w.k}$: $${rangeTex(w)}$` };
        },
        function stretchDomain(rng) {
            const w = wave(rng, { f: rc(rng, ['sin', 'cos']), b: ri(rng, 2, 9), k: 1 });
            return { clue: `Find the domain of $y = ${w.y}$.`, ...tex(domTex(w)), worked: `The input must be from $-1$ to $1$: $-1 \\le ${w.b}x \\le 1$. Divide by $${w.b}$` };
        },
        function movedGraph(rng) {
            const f = rc(rng, NAMES), h = ri(rng, 1, 5) * rc(rng, [1, -1]), up = rng() < 0.4;
            return up ? { clue: `The graph of $y = ${inv(f)}$ is moved up $\\frac{\\pi}{2}$ units. Write its new equation.`, ...tex(`y = ${inv(f)} + \\frac{\\pi}{2}`), worked: 'Moving up adds to the whole function' } : { clue: `The graph of $y = ${inv(f)}$ is moved $${Math.abs(h)}$ ${Math.abs(h) === 1 ? 'unit' : 'units'} ${h > 0 ? 'right' : 'left'}. Write its new equation.`, ...tex(`y = ${inv(f, `x${shift(-h)}`)}`), worked: `Moving ${h > 0 ? 'right' : 'left'} replaces $x$ by $x${shift(-h)}$` };
        },
    ],
    Medium: [
        function bothEnds(rng) {
            const w = wave(rng, { f: rc(rng, ['sin', 'cos']), k: ri(rng, 2, 5), b: ri(rng, 2, 6) });
            return { clue: `State the domain and range of $y = ${w.y}$.`, ...say(`$${domTex(w)}$; $${rangeTex(w)}$`), worked: `$-1 \\le ${w.b}x \\le 1$ gives the domain. Multiply $${RANGE[w.f]}$ by $${w.k}$ for the range: $${rangeTex(w)}$` };
        },
        function shiftedDomain(rng) {
            const w = wave(rng, { f: rc(rng, ['sin', 'cos']), k: ri(rng, 1, 3), b: 1, h: ri(rng, 1, 6) * rc(rng, [1, -1]) });
            return { clue: `State the domain and range of $y = ${w.y}$.`, ...say(`$${domTex(w)}$; $${rangeTex(w)}$`), worked: `$-1 \\le ${lin(1, -w.h)} \\le 1$, so $${domTex(w)}$. ${w.k === 1 ? `The range is that of $${inv(w.f)}$` : `The range of $${inv(w.f)}$ is multiplied by $${w.k}$`}: $${rangeTex(w)}$` };
        },
        function sketch(rng) {
            const w = wave(rng, { f: rc(rng, ['sin', 'cos']), k: rc(rng, [1, 2, 3]), b: rc(rng, [1, 2]) }), cosW = w.f === 'cos', top = w.k * (cosW ? 1 : 0.5) * PI, x1 = 1 / w.b;
            return w.k === 1 && w.b === 1 ? null : { clue: `Sketch $y = ${w.y}$, and give the coordinates of its two end points.`, ...say(cosW ? `$\\left(-${ratio(1, w.b)}, ${piTex(w.k)}\\right)$, $\\left(${ratio(1, w.b)}, 0\\right)$` : `$\\left(-${ratio(1, w.b)}, ${piTex(-w.k, 2)}\\right)$, $\\left(${ratio(1, w.b)}, ${piTex(w.k, 2)}\\right)$`), worked: `The ends are where the input is $\\pm 1$, at $x = \\pm ${ratio(1, w.b)}$. The heights there are ${cosW ? `$${w.k} \\times \\pi$ and $0$` : `$\\pm ${w.k} \\times \\frac{\\pi}{2}$`}`, answerDiagram: graph([{ f: FN[w.f], a: w.k, b: w.b }], [-1.5 * x1, 1.5 * x1], cosW ? [0, 1.1 * top] : [-1.2 * top, 1.2 * top], { xTicks: w.b === 1 ? [{ at: -1, s: '-1' }, { at: 1, s: '1' }] : [{ at: -0.5, s: '-1/2' }, { at: 0.5, s: '1/2' }], yTicks: cosW ? piTicks([w.k, 1]) : piTicks([-w.k, 2], [w.k, 2]) }) };
        },
        function findRule(rng) {
            const f = rc(rng, ['sin', 'cos']), k = ri(rng, 2, 5), b = ri(rng, 2, 5), w = wave(rng, { f, k, b });
            return { clue: `$y = a${inv(f, 'bx')}$, with $a$ and $b$ positive, has domain $${domTex(w)}$ and range $${rangeTex(w)}$. Find $a$ and $b$.`, ...say(`$a = ${k}$, $b = ${b}$`), worked: `The domain ends at $\\frac{1}{b} = ${ratio(1, b)}$, so $b = ${b}$. The range of $${inv(f)}$ is multiplied by $a$, and $${piTex(k, f === 'cos' ? 1 : 2)}$ is $${k}$ times $${f === 'cos' ? '\\pi' : '\\frac{\\pi}{2}'}$` };
        },
        function reflectIt(rng) {
            const f = rc(rng, NAMES), inY = rng() < 0.5;
            return { clue: `The graph of $y = ${inv(f)}$ is reflected in the ${inY ? '$y$' : '$x$'}-axis. Write the new equation and its range.`, ...say(`$y = ${inY ? inv(f, '-x') : `-${inv(f)}`}$; $${inY ? RANGE[f] : f === 'cos' ? '-\\pi \\le y \\le 0' : RANGE[f]}$`), worked: inY ? `Replace $x$ by $-x$. The heights are the same ones in the other order, so the range is still $${RANGE[f]}$` : 'Every height changes sign, so the ends of the range change sign and swap: $' + (f === 'cos' ? '-\\pi \\le y \\le 0' : RANGE[f]) + '$' };
        },
    ],
    Hard: [
        function fullTransform(rng) {
            const f = rc(rng, ['sin', 'cos']), k = ri(rng, 2, 4), h = ri(rng, 1, 5) * rc(rng, [1, -1]), b = ri(rng, 2, 4), c = rc(rng, [1, -1]), w = { ...wave(rng, { f, k, b }), dom: [[h - b, 1], [h + b, 1]] };
            return { clue: `Find the domain and range of $y = ${k}${inv(f, `\\frac{x${shift(-h)}}{${b}}`)} ${c > 0 ? '+' : '-'} \\pi$.`, ...say(`$${domTex(w)}$; $${rangeTex(w, c)}$`), worked: `Domain: $-1 \\le \\frac{x${shift(-h)}}{${b}} \\le 1$, so $-${b} \\le x${shift(-h)} \\le ${b}$\nAdd $${h}$: $${h - b} \\le x \\le ${h + b}$`.replace(/Add \$-(\d+)\$/, 'Take away $$$1$$') + `\nRange: multiply $${RANGE[f]}$ by $${k}$, then ${c > 0 ? 'add' : 'take away'} $\\pi$: $${rangeTex(w, c)}$` };
        },
        function inverseOf(rng) {
            const k = ri(rng, 2, 5), b = ri(rng, 2, 5), f = rc(rng, ['sin', 'cos']);
            return { clue: `$f(x) = ${k}${inv(f, `${b}x`)}$. Find $f^{-1}(x)$ and its domain.`, ...say(`$f^{-1}(x) = \\frac{1}{${b}}\\${f}\\frac{x}{${k}}$; $${rangeTex(wave(rng, { f, k, b })).replace('y', 'x')}$`), worked: `Swap: $x = ${k}${inv(f, `${b}y`)}$, so $\\frac{x}{${k}} = ${inv(f, `${b}y`)}$\n$${b}y = \\${f}\\frac{x}{${k}}$, so $y = \\frac{1}{${b}}\\${f}\\frac{x}{${k}}$\nIts domain is the range of $f$: $${RANGE[f]}$ multiplied by $${k}$` };
        },
        function domainQuadratic(rng) {
            const c = ri(rng, 2, 9), f = rc(rng, ['sin', 'cos']), [lo, hi] = [c - 1, c + 1];
            return { clue: `Find the domain of $y = ${inv(f, `x^2 - ${c}`)}$.`, ...say(`$-${surd(1, hi)} \\le x \\le -${surd(1, lo)}$ or $${surd(1, lo)} \\le x \\le ${surd(1, hi)}$`), worked: `The input must satisfy $-1 \\le x^2 - ${c} \\le 1$\nSo $${lo} \\le x^2 \\le ${hi}$\n$x$ is between $${surd(1, lo)}$ and $${surd(1, hi)}$, or between their opposites` };
        },
        function solveGraph(rng) {
            const k = ri(rng, 2, 6), f = rc(rng, ['sin', 'cos']), d = rc(rng, ANGLES[f].filter(t => t && t !== 90 && t !== -90 && t !== 180)), b = ri(rng, 2, 5), v = exact(f, d), ans = v.includes('sqrt{2}') ? `${v.startsWith('-') ? '-' : ''}\\frac{1}{${b}\\sqrt{2}}` : v.replace(/\}\{2\}$/, `}{${2 * b}}`);
            return { clue: `Where does $y = ${k}${inv(f, `${b}x`)}$ meet the line $y = ${piTex(k * d, 180)}$?`, ...tex(`x = ${ans}`), worked: `Divide by $${k}$: $${inv(f, `${b}x`)} = ${rad(d)}$\n$${b}x = \\${f}${d < 0 ? `\\left(${rad(d)}\\right)` : rad(d)} = ${v}$\n$x = ${ans}$` };
        },
        function kValues(rng) {
            const k = ri(rng, 2, 6), f = rc(rng, ['sin', 'cos', 'tan']), w = wave(rng, { f, k, b: 1 });
            return { clue: `For which values of $c$ does $${k}${inv(f)} = c$ have a solution? Solve it for $c = ${piTex(k, 4)}$.`, ...say(`$${rangeTex(w).replace('y', 'c')}$; $x = ${exact(f, 45)}$`), worked: `$c$ must be in the range of $y = ${k}${inv(f)}$, which is $${RANGE[f]}$ multiplied by $${k}$\n$${inv(f)} = ${piTex(k, 4)} \\div ${k} = \\frac{\\pi}{4}$\n$x = \\${f}\\frac{\\pi}{4} = ${exact(f, 45)}$` };
        },
    ],
};

// ── Compositions and equations ──────────────────────────────────────────────────
const root1 = (a) => (a === 1 ? '\\sqrt{1 - x^2}' : `\\sqrt{1 - ${a * a}x^2}`);
export const INV_COMPOSE = {
    Easy: [
        function undo(rng) {
            const f = rc(rng, NAMES), q = ri(rng, 2, 9), p = ri(rng, 1, q - 1) * rc(rng, [1, -1]), v = ratio(p, q);
            return { clue: `Evaluate $\\${f}\\left(${inv(f, v)}\\right)$.`, ...tex(v), worked: `$\\${f}$ undoes its inverse for every ${f === 'tan' ? 'number' : 'input from $-1$ to $1$'}, so the value is $${v}$` };
        },
        function undoInside(rng) {
            const f = rc(rng, NAMES), d = rc(rng, [20, 25, 36, 50, 54, 72].concat(f === 'cos' ? [100, 120, 140] : [-20, -36, -60]));
            return { clue: `Evaluate $${inv(f, d < 0 ? `\\${f}\\left(${rad(d)}\\right)` : `\\${f}${rad(d)}`)}$.`, ...tex(rad(d)), worked: `$${rad(d)}$ is in the range of $${inv(f)}$, from ${WHERE[f]}, so the two functions undo each other` };
        },
        function whenTrue(rng) {
            const f = rc(rng, NAMES), out = rng() < 0.5;
            return { clue: out ? `For which values of $x$ is $\\${f}(${inv(f)}) = x$?` : `For which values of $x$ is $${inv(f, `\\${f} x`)} = x$?`, ...(out ? (f === 'tan' ? say('All real $x$') : tex('-1 \\le x \\le 1')) : tex(RANGE[f].replace('y', 'x'))), worked: out ? `It is true wherever $${inv(f)}$ is defined${f === 'tan' ? '' : ', which is from $-1$ to $1$'}` : `$x$ has to be an angle that $${inv(f)}$ can give, from ${WHERE[f]}` };
        },
        function triangle(rng) {
            const [a, b, c] = rc(rng, TRIPLES), [f, g, v, w] = rc(rng, [['sin', 'cos', [b, c], [a, c]], ['cos', 'sin', [b, c], [a, c]], ['sin', 'tan', [a, b], [a, c]], ['tan', 'sin', [a, c], [a, b]], ['cos', 'tan', [b, a], [a, c]], ['tan', 'cos', [b, c], [a, b]]]);
            return { clue: `Find the exact value of $\\${g}\\left(${inv(f, ratio(...w))}\\right)$.`, ...tex(ratio(...v)), worked: `Draw a right-angled triangle with an angle whose $\\${f}$ is $${ratio(...w)}$. Its sides are $${a}$, $${b}$ and $${c}$, so $\\${g}$ is $${ratio(...v)}$` };
        },
        function simpleEquation(rng) {
            const f = rc(rng, NAMES), d = rc(rng, ANGLES[f].filter(Boolean)), v = exact(f, d);
            return v == null ? null : { clue: `Solve $${inv(f)} = ${rad(d)}$.`, ...tex(`x = ${v}`), worked: `Take $\\${f}$ of both sides: $x = \\${f}${d < 0 ? `\\left(${rad(d)}\\right)` : rad(d)} = ${v}$` };
        },
    ],
    Medium: [
        function asAlgebra(rng) {
            const a = ri(rng, 1, 5), t = a === 1 ? 'x' : `${a}x`, sqr = a === 1 ? 'x^2' : `${a * a}x^2`, [q, v, w] = rcFresh(rng, [[`\\cos\\left(${inv('sin', t)}\\right)`, root1(a), `$\\sin\\theta = ${t}$ and $\\cos\\theta \\ge 0$, so $\\cos\\theta = \\sqrt{1 - \\sin^2\\theta}$`], [`\\sin\\left(${inv('cos', t)}\\right)`, root1(a), `$\\cos\\theta = ${t}$ and $\\sin\\theta \\ge 0$, so $\\sin\\theta = \\sqrt{1 - \\cos^2\\theta}$`], [`\\tan\\left(${inv('sin', t)}\\right)`, `\\frac{${t}}{${root1(a)}}`, `$\\sin\\theta = ${t}$ and $\\cos\\theta = ${root1(a)}$. Divide`], [`\\cos\\left(${inv('tan', t)}\\right)`, `\\frac{1}{\\sqrt{1 + ${sqr}}}`, `$\\tan\\theta = ${t}$, and $\\sec^2\\theta = 1 + \\tan^2\\theta$`], [`\\sin\\left(${inv('tan', t)}\\right)`, `\\frac{${t}}{\\sqrt{1 + ${sqr}}}`, `$\\tan\\theta = ${t}$: a triangle with sides $${t}$, $1$ and $\\sqrt{1 + ${sqr}}$`]], 'ext12 alg');
            return { clue: `Write $${q}$ as an algebraic expression in $x$.`, ...tex(v), worked: `Let $\\theta$ be the angle inside. ${w}. This gives $${v}$` };
        },
        function negativeInput(rng) {
            const [a, b, c] = rc(rng, TRIPLES), [f, g, v, w] = rc(rng, [['sin', 'cos', [b, c], [-a, c]], ['cos', 'sin', [b, c], [-a, c]], ['cos', 'tan', [-b, a], [-a, c]], ['sin', 'tan', [-a, b], [-a, c]], ['tan', 'sin', [-a, c], [-a, b]], ['tan', 'cos', [b, c], [-a, b]]]);
            return { clue: `Find the exact value of $\\${g}\\left(${inv(f, ratio(...w))}\\right)$.`, ...tex(ratio(...v)), worked: `The angle is in the ${f === 'cos' ? 'second' : 'fourth'} quadrant, where $\\${g}$ is ${v[0] * v[1] < 0 ? 'negative' : 'positive'}. A triangle with sides $${a}$, $${b}$ and $${c}$ gives $${ratio(...v)}$` };
        },
        function outOfRange(rng) {
            const f = rc(rng, NAMES), d = rc(rng, [140, 160, 200, 220, 260, 280, 320, 340, 400].filter(t => principal(f, t) !== t)), p = principal(f, d);
            return { clue: `Simplify $${inv(f, `\\${f}${rad(d)}`)}$.`, ...tex(rad(p)), worked: `$${rad(d)}$ is not from ${WHERE[f]}. $\\${f}${p < 0 ? `\\left(${rad(p)}\\right)` : rad(p)}$ has the same value, and $${rad(p)}$ is in that interval` };
        },
        function scaledEquation(rng) {
            const f = rc(rng, NAMES), k = ri(rng, 2, 6), d = rc(rng, ANGLES[f].filter(t => t && exact(f, t) != null)), v = exact(f, d);
            return { clue: `Solve $${k}${inv(f)} = ${piTex(k * d, 180)}$.`, ...tex(`x = ${v}`), worked: `Divide by $${k}$: $${inv(f)} = ${rad(d)}$. So $x = \\${f}${d < 0 ? `\\left(${rad(d)}\\right)` : rad(d)} = ${v}$` };
        },
        function innerLinear(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 2, 5), d = f === 'sin' ? rc(rng, [30, -30, 90, -90]) : rc(rng, [60, 120, 180]), v = { 30: [1, 2], '-30': [-1, 2], 90: [1, 1], '-90': [-1, 1], 60: [1, 2], 120: [-1, 2], 180: [-1, 1] }[d], b = ri(rng, 1, 5) * rc(rng, [1, -1]);
            return { clue: `Solve $${inv(f, lin(a, b))} = ${rad(d)}$.`, ...tex(`x = ${ratio(v[0] - b * v[1], v[1] * a)}`), worked: `$${lin(a, b)} = ${ratio(...v)}$, so $${a}x = ${ratio(v[0] - b * v[1], v[1])}$ and $x = ${ratio(v[0] - b * v[1], v[1] * a)}$` };
        },
    ],
    Hard: [
        function sumWithX(rng) {
            const t = rc(rng, [30, -30, 45, -45, 60, -60]), k = ri(rng, 2, 4), rhs = (k - 1) * t + 90;   // k sin⁻¹x + cos⁻¹x = (k − 1) sin⁻¹x + π/2
            return !rhs ? null : { clue: `Solve $${k}${inv('sin')} + ${inv('cos')} = ${rad(rhs)}$.`, ...tex(`x = ${exact('sin', t)}`), worked: `$${inv('sin')} + ${inv('cos')} = \\frac{\\pi}{2}$, so $${k === 2 ? '' : k - 1}${inv('sin')} + \\frac{\\pi}{2} = ${rad(rhs)}$\n$${k === 2 ? '' : k - 1}${inv('sin')} = ${rad(rhs - 90)}$, so $${inv('sin')} = ${rad(t)}$\n$x = ${exact('sin', t)}$` };
        },
        function differenceEquation(rng) {
            const t = rc(rng, [30, 45, 60, -30, -45, -60]), D = t - (90 - t);   // sin⁻¹x − cos⁻¹x
            return !D ? null : { clue: `Solve $${inv('sin')} - ${inv('cos')} = ${rad(D)}$.`, ...tex(`x = ${exact('sin', t)}`), worked: `Replace $${inv('cos')}$ by $\\frac{\\pi}{2} - ${inv('sin')}$\n$2${inv('sin')} = ${rad(D)} + \\frac{\\pi}{2}$, which is $${rad(D + 90)}$\n$${inv('sin')} = ${rad(t)}$, so $x = ${exact('sin', t)}$` };
        },
        function tanEquation(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, a + 1, 7), s = a + b, p = a * b, D = s * s + 4 * p, r = Math.sqrt(D);   // tan⁻¹(ax) + tan⁻¹(bx) = π/4
            return !Number.isInteger(r) ? null : { clue: `Solve $${inv('tan', coef(a, 'x'))} + ${inv('tan', `${b}x`)} = \\frac{\\pi}{4}$.`, ...tex(`x = ${ratio(r - s, 2 * p)}`), worked: `Take $\\tan$ of both sides: $\\frac{${s}x}{1 - ${p}x^2} = 1$\n$${p}x^2 + ${s}x - 1 = 0$, so $x = ${ratio(r - s, 2 * p)}$ or $x = ${ratio(-r - s, 2 * p)}$\nThe sum is positive, so $x > 0$ and $x = ${ratio(r - s, 2 * p)}$` };
        },
        function compoundValue(rng) {
            const [a, b, c] = rc(rng, TRIPLES), [p, q, r] = rc(rng, TRIPLES), f = rc(rng, ['sin', 'cos']), s = rc(rng, [1, -1]), v = f === 'sin' ? a * p + s * b * q : b * p - s * a * q;   // α = sin⁻¹(a/c), β = cos⁻¹(p/r)
            return !v || c === r ? null : { clue: `Find the exact value of $\\${f}\\left(${inv('sin', ratio(a, c))} ${s > 0 ? '+' : '-'} ${inv('cos', ratio(p, r))}\\right)$.`, ...tex(ratio(v, c * r)), worked: `Let the angles be $\\alpha$ and $\\beta$: $\\cos\\alpha = ${ratio(b, c)}$ and $\\sin\\beta = ${ratio(q, r)}$\nExpand $\\${f}(\\alpha ${s > 0 ? '+' : '-'} \\beta)$\n$\\frac{${f === 'sin' ? `${a} \\times ${p} ${s > 0 ? '+' : '-'} ${b} \\times ${q}` : `${b} \\times ${p} ${s > 0 ? '-' : '+'} ${a} \\times ${q}`}}{${c * r}} = ${ratio(v, c * r)}$` };
        },
        function describeComposite(rng) {
            const [q, x, y] = rcFresh(rng, [['\\sin^{-1}(\\sin x)', '\\frac{\\pi}{2} \\le x \\le \\frac{3\\pi}{2}', '\\pi - x'], ['\\cos^{-1}(\\cos x)', '\\pi \\le x \\le 2\\pi', '2\\pi - x'], ['\\tan^{-1}(\\tan x)', '\\frac{\\pi}{2} < x < \\frac{3\\pi}{2}', 'x - \\pi'], ['\\cos^{-1}(\\cos x)', '-\\pi \\le x \\le 0', '-x']], 'ext12 composite'), f = /\\(sin|cos|tan)/.exec(q)[1];
            return { clue: `For $${x}$, write $${q}$ without any trigonometric functions.`, ...tex(y), worked: `The result must be an angle from ${WHERE[f]} with the same $\\${f}$ as $x$\n$\\${f}(${y}) = \\${f} x$\nFor $${x}$, $${y}$ is in that interval, so this is the answer` };
        },
        function halfAngleInverse(rng) {
            const [a, b, c] = rc(rng, TRIPLES), t = [a, c + b];
            return { clue: `Show that $${inv('tan', ratio(...t))} = \\frac{1}{2}${inv('sin', ratio(a, c))}$.`, ...say('Proof in the working'), worked: `Let $\\theta = ${inv('tan', ratio(...t))}$, so $\\tan\\theta = ${ratio(...t)}$\n$\\sin 2\\theta$ is $\\frac{2\\tan\\theta}{1 + \\tan^2\\theta}$, which equals $${ratio(2 * t[0] * t[1], t[0] ** 2 + t[1] ** 2)}$\n$0 < 2\\theta ${t[0] <= t[1] ? '\\le \\frac{\\pi}{2}' : '< \\pi'}$, so $2\\theta = ${inv('sin', ratio(a, c))}$, and halving gives the result` };
        },
    ],
};
