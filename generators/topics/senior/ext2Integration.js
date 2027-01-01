// generators/topics/senior/ext2Integration.js — Extension 2, Further integration (ME2-12-04).
//   Easy   — one formula, one decomposition, one use of a rule
//   Medium — choose the method and carry it through
//   Hard   — two methods together, a reduction formula, an equation from a t-formula

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { ratio } from '../../shared/lineTex.js';
import { coef, fr, join, lin, piTex, poly, pow, tex } from '../../shared/calcTex.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const C = (t) => tex(`${t} + C`);
const PROOF = say('Proof in the working');
const INT = (rng, t) => rcFresh(rng, [`Find $\\int ${t} \\, dx$.`, `Find the indefinite integral $\\int ${t} \\, dx$.`, `Find the integral $\\int ${t} \\, dx$.`], 'ext2 int ask');
const bar = (F, a, b) => `\\left[${F}\\right]_{${a}}^{${b}}`;
/** A rational multiple of some TeX: 2x, x/3, -(5/2)x. */
const k = (c, t) => { const [p, q] = fr(...[c].flat()); return q === 1 ? coef(p, t) : `${p < 0 ? '-' : ''}\\frac{${Math.abs(p)}}{${q}}${t}`; };
const L = (a, b = 0) => `\\ln|${lin(a, b)}|`;
const wrap = (n) => (n === 1 ? ' x' : ` ${n}x`);
const at = (t, a) => (a === 1 ? t : `\\frac{${t}}{${a}}`);
const inv = (f, top, a) => `\\${f}^{-1}${a === 1 ? (/^x$/.test(top) ? ' x' : `(${top})`) : `\\left(\\frac{${top}}{${a}}\\right)`}`;
const named = (name, f) => Object.defineProperty(f, 'name', { value: name });
const from = (list, key) => (rng) => { const [clue, a, worked] = rcFresh(rng, list, `ext2 i ${key}`); return { clue, ...(a ? tex(a) : PROOF), worked }; };

// ── Products to sums, and the t-formulas ────────────────────────────────────────
const product = (f, g, m, n) => {   // the sum form of f(mx) g(nx), as [[coefficient, function, multiple], [..]]
    if (f === 'cos' && g === 'cos') return [[1, 'cos', m - n], [1, 'cos', m + n]];
    if (f === 'sin' && g === 'sin') return [[1, 'cos', m - n], [-1, 'cos', m + n]];
    return f === 'sin' ? [[1, 'sin', m + n], [1, 'sin', m - n]] : [[1, 'sin', m + n], [-1, 'sin', m - n]];
};
const RULE = { coscos: '\\cos A\\cos B = \\frac{1}{2}[\\cos(A - B) + \\cos(A + B)]', sinsin: '\\sin A\\sin B = \\frac{1}{2}[\\cos(A - B) - \\cos(A + B)]', sincos: '\\sin A\\cos B = \\frac{1}{2}[\\sin(A + B) + \\sin(A - B)]', cossin: '\\cos A\\sin B = \\frac{1}{2}[\\sin(A + B) - \\sin(A - B)]' };
const sumTex = (s, c = [1, 2]) => join(...s.map(([v, f, n]) => k([v * c[0], c[1]], `\\${f}${wrap(n)}`)));
const pair = (rng) => { const n = ri(rng, 1, 5), m = n + ri(rng, 1, 5), f = rc(rng, ['sin', 'cos']), g = rc(rng, ['sin', 'cos']); return { m, n, f, g, s: product(f, g, m, n), rule: RULE[f + g], t: `\\${f}${wrap(m)}\\${g}${wrap(n)}` }; };
export const PRODUCTS = {
    Easy: [
        function toSum(rng) {
            const P = pair(rng);
            return { clue: `Write $${P.t}$ as a sum or difference.`, ...tex(sumTex(P.s)), worked: `Use $${P.rule}$ with $A = ${lin(P.m, 0)}$ and $B = ${lin(P.n, 0)}$. $${P.m} - ${P.n} = ${P.m - P.n}$ and $${P.m} + ${P.n} = ${P.m + P.n}$` };
        },
        function whichRule(rng) {
            const [f, g] = rcFresh(rng, [['cos', 'cos'], ['sin', 'sin'], ['sin', 'cos'], ['cos', 'sin']], 'ext2 which rule'), o = Object.fromEntries(Object.entries(RULE).map(([key, v]) => [key, v.split(' = ')[1]]));
            return { ...mcq(rng, `Which expression is equal to $\\${f} A\\${g} B$?`, [o[f + g], ...Object.entries(o).filter(([key]) => key !== f + g).map(e => e[1])].map(t => `$${t}$`)), worked: f === g ? 'Expand $\\cos(A - B)$ and $\\cos(A + B)$, and add or subtract them' : 'Expand $\\sin(A + B)$ and $\\sin(A - B)$, and add or subtract them' };
        },
        function tValues(rng) {
            const [p, q] = rcFresh(rng, [[1, 2], [1, 3], [2, 1], [3, 1], [2, 3], [3, 2], [1, 4], [1, 5], [3, 4]], 'ext2 t val'), f = rc(rng, ['sin', 'cos', 'tan']), v = { sin: [2 * p * q, p * p + q * q], cos: [q * q - p * p, p * p + q * q], tan: [2 * p * q, q * q - p * p] }[f];
            return { clue: `$t = \\tan\\frac{A}{2} = ${ratio(p, q)}$. Find the exact value of $\\${f} A$.`, ...tex(ratio(...v)), worked: `$\\${f} A = ${{ sin: '\\frac{2t}{1 + t^2}', cos: '\\frac{1 - t^2}{1 + t^2}', tan: '\\frac{2t}{1 - t^2}' }[f]}$. Put $t = ${ratio(p, q)}$: the value is $${ratio(...v)}$` };
        },
        function valueBySum(rng) {
            const [c, a, w] = rcFresh(rng, [['\\cos 75^\\circ\\cos 15^\\circ', '\\frac{1}{4}', '\\frac{1}{2}(\\cos 60^\\circ + \\cos 90^\\circ)'], ['\\sin 75^\\circ\\sin 15^\\circ', '\\frac{1}{4}', '\\frac{1}{2}(\\cos 60^\\circ - \\cos 90^\\circ)'], ['\\sin 75^\\circ\\cos 15^\\circ', '\\frac{2 + \\sqrt{3}}{4}', '\\frac{1}{2}(\\sin 90^\\circ + \\sin 60^\\circ)'], ['\\cos 75^\\circ\\sin 15^\\circ', '\\frac{2 - \\sqrt{3}}{4}', '\\frac{1}{2}(\\sin 90^\\circ - \\sin 60^\\circ)'], ['\\sin 105^\\circ\\cos 45^\\circ', '\\frac{1 + \\sqrt{3}}{4}', '\\frac{1}{2}(\\sin 150^\\circ + \\sin 60^\\circ)'], ['\\cos 105^\\circ\\cos 15^\\circ', '-\\frac{1}{4}', '\\frac{1}{2}(\\cos 90^\\circ + \\cos 120^\\circ)']], 'ext2 by sum');
            return { clue: `Write $${c}$ as a sum or difference to find its exact value.`, ...tex(a), worked: `It equals $${w}$, which is $${a}$` };
        },
        function integrateSum(rng) {
            const P = pair(rng), s = P.s.map(([v, f, n]) => [v, f, n]);
            return { clue: `$${P.t} = ${sumTex(s)}$. Use this to find $\\int ${P.t} \\, dx$.`, ...C(join(...s.map(([v, f, n]) => k([f === 'cos' ? v : -v, 2 * n], `\\${f === 'cos' ? 'sin' : 'cos'}${wrap(n)}`)))), worked: `Integrate each term, and divide by the multiple of $x$: $2 \\times ${s[0][2]} = ${2 * s[0][2]}$ and $2 \\times ${s[1][2]} = ${2 * s[1][2]}$` };
        },
    ],
    Medium: [
        function integrateProduct(rng) {
            const P = pair(rng), c = ri(rng, 1, 4), F = join(...P.s.map(([v, f, n]) => k([(f === 'cos' ? v : -v) * c, 2 * n], `\\${f === 'cos' ? 'sin' : 'cos'}${wrap(n)}`)));
            return { clue: INT(rng, `${c === 1 ? '' : c}${P.t}`), ...C(F), worked: `$${P.t} = ${sumTex(P.s)}$\nIntegrate each term${c > 1 ? ` and multiply by $${c}$` : ''}: $${F} + C$` };
        },
        function orthogonal(rng) {
            const P = pair(rng); if (P.f !== P.g) return null;
            return { clue: `Evaluate $\\int_0^{\\pi} ${P.t} \\, dx$.`, ...amount(0), worked: `The integral is $\\left[${join(...P.s.map(([v, , n]) => k([v, 2 * n], `\\sin${wrap(n)}`)))}\\right]_0^{\\pi}$\nThe sine of a whole multiple of $\\pi$ is $0$, so the value is $0$` };
        },
        function tEquation(rng) {
            const [a, b, c, sol] = rcFresh(rng, [[1, 1, 1, '0, \\frac{\\pi}{2}, 2\\pi'], [1, -1, 1, '\\frac{\\pi}{2}, \\pi'], [1, 1, -1, '\\pi, \\frac{3\\pi}{2}'], [1, -1, -1, '0, \\frac{3\\pi}{2}, 2\\pi']], 'ext2 t eq'), pi = a * Math.sin(Math.PI) + b * Math.cos(Math.PI) - c;
            const t = { '1,1,1': ['2t + 1 - t^2 = 1 + t^2', '2t(1 - t) = 0', 't = 0 \\text{ or } t = 1'], '1,-1,1': ['2t - 1 + t^2 = 1 + t^2', '2t = 2', 't = 1'], '1,1,-1': ['2t + 1 - t^2 = -1 - t^2', '2t = -2', 't = -1'], '1,-1,-1': ['2t - 1 + t^2 = -1 - t^2', '2t(1 + t) = 0', 't = 0 \\text{ or } t = -1'] }[`${a},${b},${c}`];
            return { clue: `Use $t = \\tan\\frac{x}{2}$ to solve $${join('\\sin x', coef(b, '\\cos x'))} = ${c}$ for $0 \\le x \\le 2\\pi$.`, ...tex(`x = ${sol}`), worked: `Multiply by $1 + t^2$: $${t[0]}$, so $${t[1]}$ and $${t[2]}$\nThe formulas leave out $x = \\pi$, so test it: $${join('\\sin \\pi', coef(b, '\\cos \\pi'))}$ is $${-b}$, ${Math.abs(pi) < 1e-9 ? 'which makes $x = \\pi$ a solution' : 'so it is not a solution'}. Solutions: $${sol}$` };
        },
        function productEquation(rng) {
            const [l, s, sol] = rcFresh(rng, [['\\cos 2x\\cos x = \\frac{1}{2}\\cos 3x', '\\frac{1}{2}(\\cos x + \\cos 3x) = \\frac{1}{2}\\cos 3x$, so $\\cos x = 0', '\\frac{\\pi}{2}'], ['\\sin 3x\\sin x = \\frac{1}{2}\\cos 2x', '\\frac{1}{2}(\\cos 2x - \\cos 4x) = \\frac{1}{2}\\cos 2x$, so $\\cos 4x = 0', '\\frac{\\pi}{8}, \\frac{3\\pi}{8}, \\frac{5\\pi}{8}, \\frac{7\\pi}{8}'], ['\\sin 2x\\cos x = \\frac{1}{2}\\sin 3x', '\\frac{1}{2}(\\sin 3x + \\sin x) = \\frac{1}{2}\\sin 3x$, so $\\sin x = 0', '0, \\pi'], ['\\cos 3x\\cos x = \\frac{1}{2}\\cos 4x', '\\frac{1}{2}(\\cos 2x + \\cos 4x) = \\frac{1}{2}\\cos 4x$, so $\\cos 2x = 0', '\\frac{\\pi}{4}, \\frac{3\\pi}{4}'], ['\\sin 2x\\sin x = -\\frac{1}{2}\\cos 3x', '\\frac{1}{2}(\\cos x - \\cos 3x) = -\\frac{1}{2}\\cos 3x$, so $\\cos x = 0', '\\frac{\\pi}{2}']], 'ext2 prod eq');
            return { clue: `Solve $${l}$ for $0 \\le x \\le \\pi$.`, ...tex(`x = ${sol}`), worked: `Write the product as a sum: $${s}$\nIn this domain the solutions are $x = ${sol}$` };
        },
        named('identity', from([
            ['Prove that $2\\cos 3x\\cos x - \\cos 4x = \\cos 2x$.', null, '$2\\cos 3x\\cos x = \\cos 2x + \\cos 4x$\nTake away $\\cos 4x$, which leaves $\\cos 2x$'],
            ['Prove that $4\\sin x\\sin 2x\\sin 3x = \\sin 2x + \\sin 4x - \\sin 6x$.', null, '$2\\sin 3x\\sin x = \\cos 2x - \\cos 4x$, so the left side is $2\\sin 2x\\cos 2x - 2\\sin 2x\\cos 4x$\nThe first product is $\\sin 4x$, and the second is $\\sin 6x - \\sin 2x$. Subtract'],
            ['Prove that $\\frac{1 - \\cos A}{\\sin A} = \\tan\\frac{A}{2}$, using $t = \\tan\\frac{A}{2}$.', null, '$1 - \\cos A = 1 - \\frac{1 - t^2}{1 + t^2}$, which is $\\frac{2t^2}{1 + t^2}$\nDivide by $\\sin A = \\frac{2t}{1 + t^2}$: the result is $t$'],
            ['Use $t = \\tan\\frac{A}{2}$ to prove that $\\frac{1 + \\sin A + \\cos A}{1 + \\sin A - \\cos A} = \\cot\\frac{A}{2}$.', null, 'Multiply top and bottom by $1 + t^2$. The top is $1 + t^2 + 2t + 1 - t^2$, which is $2(1 + t)$\nThe bottom is $1 + t^2 + 2t - 1 + t^2$, which is $2t(1 + t)$. The quotient is $\\frac{1}{t}$'],
            ['Use $t = \\tan\\frac{A}{2}$ to prove that $\\operatorname{cosec} A + \\cot A = \\cot\\frac{A}{2}$.', null, 'The left side is $\\frac{1 + t^2}{2t} + \\frac{1 - t^2}{2t}$\nThis is $\\frac{2}{2t}$, which is $\\frac{1}{t}$'],
        ], 'trig ident')),
    ],
    Hard: [
        function definiteProduct(rng) {
            const [l, a, w] = rcFresh(rng, [['\\int_0^{\\frac{\\pi}{4}} \\sin 3x\\sin x \\, dx', '\\frac{1}{4}', ['\\frac{1}{2}(\\cos 2x - \\cos 4x)', '\\frac{1}{4}\\sin 2x - \\frac{1}{8}\\sin 4x', '\\frac{\\pi}{4}', '\\frac{1}{4} \\times 1 - \\frac{1}{8} \\times 0']], ['\\int_0^{\\frac{\\pi}{2}} \\sin 2x\\cos x \\, dx', '\\frac{2}{3}', ['\\frac{1}{2}(\\sin 3x + \\sin x)', '-\\frac{1}{6}\\cos 3x - \\frac{1}{2}\\cos x', '\\frac{\\pi}{2}', '\\frac{1}{6} + \\frac{1}{2}']], ['\\int_0^{\\frac{\\pi}{6}} \\cos 2x\\cos x \\, dx', '\\frac{5}{12}', ['\\frac{1}{2}(\\cos x + \\cos 3x)', '\\frac{1}{2}\\sin x + \\frac{1}{6}\\sin 3x', '\\frac{\\pi}{6}', '\\frac{1}{4} + \\frac{1}{6}']], ['\\int_0^{\\frac{\\pi}{2}} \\cos 2x\\sin x \\, dx', '-\\frac{1}{3}', ['\\frac{1}{2}(\\sin 3x - \\sin x)', '-\\frac{1}{6}\\cos 3x + \\frac{1}{2}\\cos x', '\\frac{\\pi}{2}', '0 - \\left(-\\frac{1}{6} + \\frac{1}{2}\\right)']], ['\\int_0^{\\frac{\\pi}{4}} \\cos 3x\\cos x \\, dx', '\\frac{1}{4}', ['\\frac{1}{2}(\\cos 2x + \\cos 4x)', '\\frac{1}{4}\\sin 2x + \\frac{1}{8}\\sin 4x', '\\frac{\\pi}{4}', '\\frac{1}{4} \\times 1 + \\frac{1}{8} \\times 0']]], 'ext2 def prod');
            return { clue: `Evaluate $${l}$.`, ...tex(a), worked: `The product is $${w[0]}$\n$${bar(w[1], 0, w[2])}$\n$${w[3]} = ${a}$` };
        },
        function tQuadratic(rng) {
            const [p, q, s] = rcFresh(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17]], 'ext2 t quad');   // p sin x + q cos x = s: one solution t = p/(s+q)
            const t = ratio(p, s + q), x = 2 * Math.atan(p / (s + q));
            return { clue: `Use $t = \\tan\\frac{x}{2}$ to solve $${p}\\sin x + ${q}\\cos x = ${s}$ for $0 \\le x \\le 2\\pi$, to two decimal places.`, ...tex(`x \\approx ${x.toFixed(2)}`), worked: `$${2 * p}t + ${q}(1 - t^2) = ${s}(1 + t^2)$, so $${s + q}t^2 - ${2 * p}t + ${s - q} = 0$\nThis has one root, $t = ${t}$, since $${2 * p}^2 - 4 \\times ${s + q} \\times ${s - q} = 0$\n$\\frac{x}{2} = \\tan^{-1}\\left(${t}\\right)$, so $x \\approx ${x.toFixed(2)}$. $x = \\pi$ gives $-${q}$, so it is not a solution` };
        },
        function sumEquation(rng) {
            const [l, w, sol] = rcFresh(rng, [['\\sin 3x + \\sin x = 0', ['2\\sin 2x\\cos x = 0', '\\sin 2x = 0$ or $\\cos x = 0'], '0, \\frac{\\pi}{2}, \\pi'], ['\\cos 3x + \\cos x = 0', ['2\\cos 2x\\cos x = 0', '\\cos 2x = 0$ or $\\cos x = 0'], '\\frac{\\pi}{4}, \\frac{\\pi}{2}, \\frac{3\\pi}{4}'], ['\\sin 3x - \\sin x = 0', ['2\\cos 2x\\sin x = 0', '\\cos 2x = 0$ or $\\sin x = 0'], '0, \\frac{\\pi}{4}, \\frac{3\\pi}{4}, \\pi'], ['\\cos x - \\cos 3x = 0', ['2\\sin 2x\\sin x = 0', '\\sin 2x = 0$ or $\\sin x = 0'], '0, \\frac{\\pi}{2}, \\pi'], ['\\cos 5x + \\cos x = 0', ['2\\cos 3x\\cos 2x = 0', '\\cos 3x = 0$ or $\\cos 2x = 0'], '\\frac{\\pi}{6}, \\frac{\\pi}{4}, \\frac{\\pi}{2}, \\frac{3\\pi}{4}, \\frac{5\\pi}{6}']], 'ext2 sum eq');
            return { clue: `Write the left side as a product to solve $${l}$ for $0 \\le x \\le \\pi$.`, ...tex(`x = ${sol}`), worked: `Use the product formulas backwards: $${w[0]}$\nSo $${w[1]}$\n$x = ${sol}$` };
        },
        function proveProduct(rng) {
            return { ...rcFresh(rng, [
                { clue: 'Use the expansions of $\\cos(A - B)$ and $\\cos(A + B)$ to prove that $\\sin A\\sin B = \\frac{1}{2}[\\cos(A - B) - \\cos(A + B)]$.', worked: '$\\cos(A - B) = \\cos A\\cos B + \\sin A\\sin B$\n$\\cos(A + B) = \\cos A\\cos B - \\sin A\\sin B$\nSubtract: the difference is $2\\sin A\\sin B$. Divide by $2$' },
                { clue: 'Let $t = \\tan\\frac{A}{2}$. Prove that $\\sin A = \\frac{2t}{1 + t^2}$.', worked: '$\\sin A = 2\\sin\\frac{A}{2}\\cos\\frac{A}{2}$, which is $2\\tan\\frac{A}{2}\\cos^2\\frac{A}{2}$\n$\\cos^2\\frac{A}{2} = \\frac{1}{\\sec^2\\frac{A}{2}}$, which is $\\frac{1}{1 + t^2}$\nSo $\\sin A = \\frac{2t}{1 + t^2}$' },
                { clue: 'Let $t = \\tan\\frac{A}{2}$. Prove that $\\cos A = \\frac{1 - t^2}{1 + t^2}$.', worked: '$\\cos A = \\cos^2\\frac{A}{2} - \\sin^2\\frac{A}{2}$, which is $\\cos^2\\frac{A}{2}(1 - t^2)$\n$\\cos^2\\frac{A}{2} = \\frac{1}{\\sec^2\\frac{A}{2}}$, which is $\\frac{1}{1 + t^2}$\nSo $\\cos A = \\frac{1 - t^2}{1 + t^2}$' },
                { clue: '$m$ and $n$ are different positive integers. Prove that $\\int_0^{2\\pi} \\sin mx\\sin nx \\, dx = 0$.', worked: '$\\sin mx\\sin nx = \\frac{1}{2}[\\cos(m - n)x - \\cos(m + n)x]$\nThe integral is $\\frac{1}{2}\\left[\\frac{\\sin(m - n)x}{m - n} - \\frac{\\sin(m + n)x}{m + n}\\right]_0^{2\\pi}$\n$m \\ne n$, so $m - n$ is not $0$. Both are whole numbers, so every sine is $0$ at both limits' },
            ], 'ext2 prod proof'), ...PROOF };
        },
    ],
};

// ── Substitution and completing the square ──────────────────────────────────────
export const SUBST_2 = {
    Easy: [
        function squareDenominator(rng) {
            const h = signed(rng, 1, 7), a = ri(rng, 1, 8);
            return { clue: `Write $${poly([h * h + a * a, 2 * h, 1])}$ in the form $(x + h)^2 + a^2$, with $a > 0$.`, ...tex(`(${lin(1, h)})^2 + ${a}^2`), worked: `Half of $${2 * h}$ is $${h}$, and $${h * h + a * a} - ${h * h} = ${a * a}$, which is $${a}^2$` };
        },
        function divideFirst(rng) {
            const a = signed(rng, 1, 7), b = signed(rng, 1, 7); if (a === b) return null;
            return { clue: INT(rng, `\\frac{${lin(1, b)}}{${lin(1, a)}}`), ...C(join('x', k(b - a, L(1, a)))), worked: `$\\frac{${lin(1, b)}}{${lin(1, a)}} = 1 ${b - a < 0 ? '-' : '+'} \\frac{${Math.abs(b - a)}}{${lin(1, a)}}$. Integrate each term` };
        },
        function topIsDerivative(rng) {
            const b = signed(rng, 1, 8), c = ri(rng, 1, 9), m = ri(rng, 1, 4), D = b * b - 4 * c;
            return { clue: INT(rng, `\\frac{${m === 1 ? lin(2, b) : `${m}(${lin(2, b)})`}}{${poly([c, b, 1])}}`), ...C(k(m, D < 0 ? `\\ln(${poly([c, b, 1])})` : `\\ln|${poly([c, b, 1])}|`)), worked: `The derivative of $${poly([c, b, 1])}$ is $${lin(2, b)}$, so this has the form $\\frac{f'(x)}{f(x)}$` };
        },
        function powersOfTrig(rng) {
            const n = ri(rng, 2, 7), f = rc(rng, ['sin', 'cos', 'tan']);
            return { clue: INT(rng, { sin: `\\sin^${n} x\\cos x`, cos: `\\cos^${n} x\\sin x`, tan: `\\tan^${n} x\\sec^2 x` }[f]), ...C(`${f === 'cos' ? '-' : ''}\\frac{1}{${n + 1}}\\${f}^${n + 1} x`), worked: `Let $u = \\${f} x$, so $du = ${{ sin: '\\cos x', cos: '-\\sin x', tan: '\\sec^2 x' }[f]}\\,dx$. It becomes $${f === 'cos' ? '-' : ''}\\int u^${n}\\,du$, and $${n} + 1 = ${n + 1}$` };
        },
        function chooseSub(rng) {
            const [q, v, bad, w] = rcFresh(rng, [['x\\sqrt{x + 3}', 'u = x + 3', ['u = x\\sqrt{x}', 'u = 3x', 'x = \\sin u'], 'It makes the root $\\sqrt{u}$, and $x$ becomes $u - 3$'], ['\\frac{1}{x\\ln x}', 'u = \\ln x', ['u = x', 'u = \\frac{1}{x^2}', 'u = e^x'], 'The derivative of $\\ln x$ is $\\frac{1}{x}$, which is the other factor'], ['\\sqrt{9 - x^2}', 'x = 3\\sin u', ['u = 9 - x^2', 'x = 3\\tan u', 'u = \\sqrt{x}'], 'The root becomes $3\\cos u$'], ['\\frac{e^x}{1 + e^{2x}}', 'u = e^x', ['u = 1 + e^{2x}', 'u = e^{2x}', 'u = x^2'], 'The top becomes $du$, and the bottom $1 + u^2$'], ['\\frac{1}{1 + \\sqrt{x}}', 'u = \\sqrt{x}', ['u = x', 'u = \\frac{1}{x}', 'x = \\sin u'], 'The bottom becomes $1 + u$, and $dx = 2u\\,du$']], 'ext2 choose');
            return { ...mcq(rng, `Which substitution is best for $\\int ${q} \\, dx$?`, [v, ...bad].map(t => `$${t}$`)), worked: w };
        },
    ],
    Medium: [
        function arctanSquare(rng) {
            const h = signed(rng, 1, 6), a = ri(rng, 1, 6), m = ri(rng, 1, 6);
            return { clue: INT(rng, `\\frac{${m}}{${poly([h * h + a * a, 2 * h, 1])}}`), ...C(k([m, a], inv('tan', lin(1, h), a))), worked: `$${poly([h * h + a * a, 2 * h, 1])} = (${lin(1, h)})^2 + ${a}^2$\nIt has the standard form with $a = ${a}$: $${k([m, a], inv('tan', lin(1, h), a))} + C$` };
        },
        function arcsinSquare(rng) {
            const h = signed(rng, 1, 5), a = ri(rng, Math.abs(h), 8), c = a * a - h * h;
            return { clue: INT(rng, `\\frac{1}{\\sqrt{${join(c || '', coef(2 * h, 'x'), '-x^2')}}}`), ...C(inv('sin', lin(1, -h), a)), worked: `$${join(c || '', coef(2 * h, 'x'), '-x^2')} = ${a * a} - (${lin(1, -h)})^2$\nIt has the standard form with $a = ${a}$: $${inv('sin', lin(1, -h), a)} + C$` };
        },
        function improper(rng) {
            const a = signed(rng, 1, 5), q = [signed(rng, 1, 6), ri(rng, 1, 4) * 2], R = signed(rng, 1, 8), top = [q[0] * a + R, q[1] * a + q[0], q[1]];   // (q1 x + q0)(x + a) + R
            return !top[0] || !top[1] ? null : { clue: INT(rng, `\\frac{${poly(top)}}{${lin(1, a)}}`), ...C(join(poly([0, q[0], q[1] / 2]), k(R, L(1, a)))), worked: `Divide: $${poly(top)} = (${lin(1, a)})(${lin(q[1], q[0])}) ${R < 0 ? '-' : '+'} ${Math.abs(R)}$\nIntegrate $${lin(q[1], q[0])} ${R < 0 ? '-' : '+'} \\frac{${Math.abs(R)}}{${lin(1, a)}}$ term by term` };
        },
        function rootSub(rng) {
            const a = ri(rng, 1, 6);
            return { clue: `Find $\\int \\frac{1}{${a} + \\sqrt{x}} \\, dx$.`, ...C(`2\\sqrt{x} - ${2 * a}\\ln(${a} + \\sqrt{x})`), worked: `Let $u = \\sqrt{x}$, so $x = u^2$ and $dx = 2u\\,du$. It becomes $\\int \\frac{2u}{${a} + u}\\,du$\n$\\frac{2u}{${a} + u} = 2 - \\frac{${2 * a}}{${a} + u}$. Integrate and put $u = \\sqrt{x}$ back` };
        },
        function oddPowers(rng) {
            const s = rc(rng, [1, 0]), n = rc(rng, [2, 4]), [f, g] = s ? ['cos', 'sin'] : ['sin', 'cos'];
            return { clue: INT(rng, `\\${f}^3 x\\${g}^${n} x`), ...C(s ? `\\frac{1}{${n + 1}}\\sin^${n + 1} x - \\frac{1}{${n + 3}}\\sin^${n + 3} x` : `-\\frac{1}{${n + 1}}\\cos^${n + 1} x + \\frac{1}{${n + 3}}\\cos^${n + 3} x`), worked: `$\\${f}^3 x = (1 - \\${g}^2 x)\\${f} x$. Let $u = \\${g} x$, so $du = ${s ? '' : '-'}\\${f} x\\,dx$\nIt becomes $${s ? '' : '-'}\\int (u^${n} - u^${n + 2})\\,du$. Integrate and put $u = \\${g} x$ back` };
        },
    ],
    Hard: [
        function splitTop(rng) {
            const h = signed(rng, 1, 4), a = ri(rng, 1, 5), m = ri(rng, 1, 3), c = signed(rng, 1, 9), rest = c - m * 2 * h; if (!rest) return null;   // (2m x + c)
            const B = poly([h * h + a * a, 2 * h, 1]);
            return { clue: INT(rng, `\\frac{${lin(2 * m, c)}}{${B}}`), ...C(join(k(m, `\\ln(${B})`), k([rest, a], inv('tan', lin(1, h), a)))), worked: `The derivative of the bottom is $${lin(2, 2 * h)}$, and $${lin(2 * m, c)} = ${m === 1 ? '' : m}(${lin(2, 2 * h)}) ${rest < 0 ? '-' : '+'} ${Math.abs(rest)}$\nThe first part gives $${k(m, `\\ln(${B})`)}$\n$${B} = (${lin(1, h)})^2 + ${a}^2$, so the second gives $${k([rest, a], inv('tan', lin(1, h), a))}$` };
        },
        function circleSub(rng) {
            const a = ri(rng, 1, 6), A = a * a;
            return { clue: `Use $x = ${coef(a, '\\sin\\theta')}$ to find $\\int \\sqrt{${A} - x^2} \\, dx$.`, ...C(`${k([A, 2], inv('sin', 'x', a))} + \\frac{x}{2}\\sqrt{${A} - x^2}`), worked: `$dx = ${coef(a, '\\cos\\theta')}\\,d\\theta$, so it becomes $\\int ${coef(A, '\\cos^2\\theta')}\\,d\\theta$, which is $${k([A, 2], '\\left(\\theta + \\frac{1}{2}\\sin 2\\theta\\right)')}$\n$\\frac{1}{2}\\sin 2\\theta = \\sin\\theta\\cos\\theta$, and $\\sin\\theta = ${at('x', a)}$, $\\cos\\theta = ${at(`\\sqrt{${A} - x^2}`, a)}$\nSo the answer is $${k([A, 2], inv('sin', 'x', a))} + \\frac{x}{2}\\sqrt{${A} - x^2} + C$` };
        },
        function tanSub(rng) {
            const a = ri(rng, 1, 5), A = a * a;
            return { clue: `Use $x = ${coef(a, '\\tan\\theta')}$ to find $\\int \\frac{1}{(x^2 + ${A})^{\\frac{3}{2}}} \\, dx$.`, ...C(A === 1 ? '\\frac{x}{\\sqrt{x^2 + 1}}' : `\\frac{x}{${A}\\sqrt{x^2 + ${A}}}`), worked: `$dx = ${coef(a, '\\sec^2\\theta')}\\,d\\theta$, and $(x^2 + ${A})^{\\frac{3}{2}} = ${coef(a ** 3, '\\sec^3\\theta')}$\nIt becomes $${A === 1 ? '' : `\\frac{1}{${A}}`}\\int \\cos\\theta\\,d\\theta$, which is $${A === 1 ? '' : `\\frac{1}{${A}}`}\\sin\\theta + C$\n$\\tan\\theta = ${at('x', a)}$ gives $\\sin\\theta = \\frac{x}{\\sqrt{x^2 + ${A}}}$` };
        },
        function symmetry(rng) {
            const [c, a, w] = rcFresh(rng, [['\\int_0^{\\frac{\\pi}{2}} \\frac{\\sin x}{\\sin x + \\cos x} \\, dx', '\\frac{\\pi}{4}', ['\\int_0^{\\frac{\\pi}{2}} \\frac{\\cos x}{\\cos x + \\sin x}\\,dx', '\\frac{\\pi}{2}']], ['\\int_0^1 \\frac{\\sqrt{x}}{\\sqrt{x} + \\sqrt{1 - x}} \\, dx', '\\frac{1}{2}', ['\\int_0^1 \\frac{\\sqrt{1 - x}}{\\sqrt{1 - x} + \\sqrt{x}}\\,dx', '1']], ['\\int_0^{\\frac{\\pi}{2}} \\frac{\\cos^3 x}{\\sin^3 x + \\cos^3 x} \\, dx', '\\frac{\\pi}{4}', ['\\int_0^{\\frac{\\pi}{2}} \\frac{\\sin^3 x}{\\cos^3 x + \\sin^3 x}\\,dx', '\\frac{\\pi}{2}']], ['\\int_0^4 \\frac{x^2}{x^2 + (4 - x)^2} \\, dx', '2', ['\\int_0^4 \\frac{(4 - x)^2}{(4 - x)^2 + x^2}\\,dx', '4']]], 'ext2 symmetry');
            return { clue: `Use $\\int_0^a f(x)\\,dx = \\int_0^a f(a - x)\\,dx$ to evaluate $I = ${c}$.`, ...tex(a), worked: `Replace $x$ by $a - x$: $I = ${w[0]}$\nAdd the two forms: the fractions add to $1$, so $2I = ${w[1]}$\n$I = ${a}$` };
        },
        function proveReflection(rng) {
            return { ...rcFresh(rng, [
                { clue: 'Use a substitution to prove that $\\int_0^a f(x)\\,dx = \\int_0^a f(a - x)\\,dx$.', worked: 'Let $u = a - x$ in the right side, so $du = -dx$. The limits $0$ and $a$ become $a$ and $0$\nIt is $-\\int_a^0 f(u)\\,du$, which is $\\int_0^a f(u)\\,du$\nThe letter in a definite integral does not matter, so this is $\\int_0^a f(x)\\,dx$' },
                { clue: '$f$ is an odd function. Use a substitution to prove that $\\int_{-a}^a f(x)\\,dx = 0$.', worked: 'Let $u = -x$ in $I = \\int_{-a}^a f(x)\\,dx$, so $du = -dx$ and the limits swap\n$I = \\int_{-a}^a f(-u)\\,du$, and $f(-u) = -f(u)$, so $I = -I$\nSo $2I = 0$ and $I = 0$' },
            ], 'ext2 refl proof'), ...PROOF };
        },
    ],
};

// ── Partial fractions ───────────────────────────────────────────────────────────
const two = (rng) => { const a = signed(rng, 1, 6), b = signed(rng, 1, 6), A = signed(rng, 1, 5), B = signed(rng, 1, 5); return a === b ? null : { a, b, A, B, top: [A * b + B * a, A + B] }; };   // A/(x+a) + B/(x+b)
const parts = (A, a, B, b) => `\\frac{${A}}{${lin(1, a)}} ${B < 0 ? '-' : '+'} \\frac{${Math.abs(B)}}{${lin(1, b)}}`.replace(/^\\frac\{-(\d+)\}/, '-\\frac{$1}');
const whole = (t) => (t[1] ? lin(t[1], t[0]) : String(t[0]));
export const PARTIAL = {
    Easy: [
        function decompose(rng) {
            const P = two(rng); if (!P || !P.top[0]) return null; const { a, b, A, B, top } = P;
            return { clue: `Find $A$ and $B$ if $\\frac{${whole(top)}}{(${lin(1, a)})(${lin(1, b)})} = \\frac{A}{${lin(1, a)}} + \\frac{B}{${lin(1, b)}}$.`, ...say(`$A = ${A}$ and $B = ${B}$`), worked: `$${whole(top)} = A(${lin(1, b)}) + B(${lin(1, a)})$. Put $x = ${-a}$: $${top[1] * -a + top[0]} = ${b - a === 1 ? '' : b - a === -1 ? '-' : b - a}A$, so $A = ${A}$. Put $x = ${-b}$: $${top[1] * -b + top[0]} = ${a - b === 1 ? '' : a - b === -1 ? '-' : a - b}B$, so $B = ${B}$` };
        },
        function addBack(rng) {
            const P = two(rng); if (!P || !P.top[0]) return null; const { a, b, A, B, top } = P;
            return { clue: `Write $${parts(A, a, B, b)}$ as a single fraction.`, ...tex(`\\frac{${whole(top)}}{(${lin(1, a)})(${lin(1, b)})}`), worked: `The top is $${coef(A, `(${lin(1, b)})`)} ${B < 0 ? '-' : '+'} ${coef(Math.abs(B), `(${lin(1, a)})`)}$, which is $${whole(top)}$` };
        },
        function integrateSplit(rng) {
            const P = two(rng); if (!P || !P.top[0]) return null; const { a, b, A, B, top } = P;
            return { clue: `$\\frac{${whole(top)}}{(${lin(1, a)})(${lin(1, b)})} = ${parts(A, a, B, b)}$. Use this to integrate the left side.`, ...C(join(k(A, L(1, a)), k(B, L(1, b)))), worked: `Each term is a multiple of $\\frac{1}{x + c}$, whose integral is $\\ln|x + c|$` };
        },
        function theForm(rng) {
            const a = ri(rng, 1, 6), b = ri(rng, 1, 6), [q, v, w] = rcFresh(rng, [[`\\frac{1}{(x - ${a})(x + ${b})}`, `\\frac{A}{x - ${a}} + \\frac{B}{x + ${b}}`, 'Two different linear factors need one constant each'], [`\\frac{x}{(x + ${a})^2}`, `\\frac{A}{x + ${a}} + \\frac{B}{(x + ${a})^2}`, 'A squared factor needs a term for each power'], [`\\frac{1}{x(x^2 + ${b})}`, `\\frac{A}{x} + \\frac{Bx + C}{x^2 + ${b}}`, 'A quadratic factor that does not factorise needs a linear top']], 'ext2 pf form');
            return { clue: `Write the form of the partial fractions for $${q}$, with unknown constants. Do not find them.`, ...tex(v), worked: w };
        },
        function differenceSquares(rng) {
            const a = ri(rng, 1, 9), m = ri(rng, 1, 4);
            return { clue: `Write $\\frac{${2 * a * m}}{x^2 - ${a * a}}$ in partial fractions.`, ...tex(`\\frac{${m}}{x - ${a}} - \\frac{${m}}{x + ${a}}`), worked: `$${2 * a * m} = A(x + ${a}) + B(x - ${a})$. $x = ${a}$ gives $${2 * a * m} = ${2 * a}A$, so $A = ${m}$. $x = -${a}$ gives $B = -${m}$` };
        },
    ],
    Medium: [
        function integrateTwo(rng) {
            const P = two(rng); if (!P || !P.top[0]) return null; const { a, b, A, B, top } = P, den = poly([a * b, a + b, 1]);
            return { clue: INT(rng, `\\frac{${whole(top)}}{${den}}`), ...C(join(k(A, L(1, a)), k(B, L(1, b)))), worked: `$${den} = (${lin(1, a)})(${lin(1, b)})$, and $${whole(top)} = A(${lin(1, b)}) + B(${lin(1, a)})$\n$x = ${-a}$ gives $A = ${A}$, and $x = ${-b}$ gives $B = ${B}$. Integrate $${parts(A, a, B, b)}$` };
        },
        function repeated(rng) {
            const a = signed(rng, 1, 6), A = ri(rng, 1, 5), B = signed(rng, 1, 7), c = A * a + B; if (!c) return null;
            return { clue: INT(rng, `\\frac{${lin(A, c)}}{(${lin(1, a)})^2}`), ...C(join(k(A, L(1, a)), `${B > 0 ? '-' : ''}\\frac{${Math.abs(B)}}{${lin(1, a)}}`)), worked: `$${lin(A, c)} = ${A === 1 ? '' : A}(${lin(1, a)}) ${B < 0 ? '-' : '+'} ${Math.abs(B)}$\nIntegrate $\\frac{${A}}{${lin(1, a)}} ${B < 0 ? '-' : '+'} \\frac{${Math.abs(B)}}{(${lin(1, a)})^2}$: the second term gives $${B > 0 ? '-' : ''}\\frac{${Math.abs(B)}}{${lin(1, a)}}$` };
        },
        function definiteTwo(rng) {
            const a = ri(rng, 1, 5), d = ri(rng, 1, 4), b = a + d, m = ri(rng, 1, 4), hi = ri(rng, 1, 5), v = fr((hi + a) * b, (hi + b) * a);   // m d/((x+a)(x+b)) = m/(x+a) - m/(x+b)
            return { clue: `Evaluate $\\int_0^{${hi}} \\frac{${m * d}}{(x + ${a})(x + ${b})} \\, dx$.`, ...tex(`${m === 1 ? '' : m}\\ln ${v[1] === 1 ? v[0] : `\\frac{${v[0]}}{${v[1]}}`}`), worked: `The integrand is $\\frac{${m}}{x + ${a}} - \\frac{${m}}{x + ${b}}$, so the integral is $${m === 1 ? '' : m}${bar(`\\ln\\frac{x + ${a}}{x + ${b}}`, 0, hi)}$\n$${m === 1 ? '' : m}\\left(\\ln\\frac{${hi + a}}{${hi + b}} - \\ln\\frac{${a}}{${b}}\\right) = ${m === 1 ? '' : m}\\ln ${v[1] === 1 ? v[0] : `\\frac{${v[0]}}{${v[1]}}`}$` };
        },
        function threeLinear(rng) {
            const a = ri(rng, 1, 4), [A, B, D] = [signed(rng, 1, 3), signed(rng, 1, 3), signed(rng, 1, 3)];   // A/x + B/(x-a) + D/(x+a)
            const top = [-A * a * a, (B - D) * a, A + B + D]; if (!top[2]) return null;
            return { clue: `Write $\\frac{${poly(top)}}{x(x - ${a})(x + ${a})}$ in partial fractions.`, ...tex(`${A < 0 ? '-' : ''}\\frac{${Math.abs(A)}}{x} ${B < 0 ? '-' : '+'} \\frac{${Math.abs(B)}}{x - ${a}} ${D < 0 ? '-' : '+'} \\frac{${Math.abs(D)}}{x + ${a}}`), worked: `$${poly(top)} = A(x - ${a})(x + ${a}) + Bx(x + ${a}) + Cx(x - ${a})$\n$x = 0$ gives $A = ${A}$, $x = ${a}$ gives $B = ${B}$, and $x = -${a}$ gives $C = ${D}$` };
        },
        function irreducible(rng) {
            const a = ri(rng, 1, 4), A = signed(rng, 1, 4), B = signed(rng, 1, 4), D = signed(rng, 1, 5), top = [A * a * a, D, A + B]; if (!top[2]) return null;   // A/x + (Bx+D)/(x²+a²)
            return { clue: `Find $A$, $B$ and $C$ if $\\frac{${poly(top)}}{x(x^2 + ${a * a})} = \\frac{A}{x} + \\frac{Bx + C}{x^2 + ${a * a}}$.`, ...say(`$A = ${A}$, $B = ${B}$, $C = ${D}$`), worked: `$${poly(top)} = A(x^2 + ${a * a}) + (Bx + C)x$. $x = 0$ gives $${top[0]} = ${a === 1 ? '' : a * a}A$, so $A = ${A}$\nThe $x^2$ terms give $A + B = ${top[2]}$, so $B = ${B}$. The $x$ terms give $C = ${D}$` };
        },
    ],
    Hard: [
        function integrateIrreducible(rng) {
            const a = ri(rng, 1, 4), A = signed(rng, 1, 4), B = 2 * signed(rng, 1, 2), D = signed(rng, 1, 5), c = signed(rng, 1, 3), top = [A * a * a + c * D, B * c + D, A + B]; if (!top[0] || !top[1] || !top[2]) return null;   // A/(x+c) + (Bx+D)/(x²+a²)
            return { clue: INT(rng, `\\frac{${poly(top)}}{(${lin(1, c)})(x^2 + ${a * a})}`), ...C(join(k(A, L(1, c)), k([B, 2], `\\ln(x^2 + ${a * a})`), k([D, a], inv('tan', 'x', a)))), worked: `$${poly(top)} = A(x^2 + ${a * a}) + (Bx + C)(${lin(1, c)})$. $x = ${-c}$ gives $A = ${A}$\nThe $x^2$ terms and the constants give $B = ${B}$ and $C = ${D}$\nIntegrate $${A < 0 ? '-' : ''}\\frac{${Math.abs(A)}}{${lin(1, c)}} ${B < 0 ? '-' : '+'} \\frac{${Math.abs(B)}x}{x^2 + ${a * a}} ${D < 0 ? '-' : '+'} \\frac{${Math.abs(D)}}{x^2 + ${a * a}}$` };
        },
        function improperFraction(rng) {
            const P = two(rng), q = ri(rng, 1, 3) * 2; if (!P || !P.top[0]) return null; const { a, b, A, B, top } = P, den = [a * b, a + b, 1], big = [top[0], q * den[0] + top[1], q * den[1], q]; if (!big[1] || !big[2] || !den[1]) return null;   // qx + split
            return { clue: INT(rng, `\\frac{${poly(big)}}{${poly(den)}}`), ...C(join(coef(q / 2, 'x^2'), k(A, L(1, a)), k(B, L(1, b)))), worked: `Divide first: the quotient is $${coef(q, 'x')}$ and the remainder is $${whole(top)}$\n$\\frac{${whole(top)}}{(${lin(1, a)})(${lin(1, b)})} = ${parts(A, a, B, b)}$\nIntegrate each term` };
        },
        function repeatedAndLinear(rng) {
            const a = signed(rng, 1, 3), A = signed(rng, 1, 3), B = signed(rng, 1, 3), D = signed(rng, 1, 4), top = [A * a * a, 2 * a * A + a * B + D, A + B];   // A/x + B/(x+a) + D/(x+a)²
            if (!top[1] || !top[2]) return null;
            return { clue: INT(rng, `\\frac{${poly(top)}}{x(${lin(1, a)})^2}`), ...C(join(k(A, '\\ln|x|'), k(B, L(1, a)), `${D > 0 ? '-' : ''}\\frac{${Math.abs(D)}}{${lin(1, a)}}`)), worked: `$${poly(top)} = A(${lin(1, a)})^2 + Bx(${lin(1, a)}) + Cx$. $x = 0$ gives $A = ${A}$, and $x = ${-a}$ gives $C = ${D}$\nThe $x^2$ terms give $A + B = ${top[2]}$, so $B = ${B}$\nIntegrate $${A < 0 ? '-' : ''}\\frac{${Math.abs(A)}}{x} ${B < 0 ? '-' : '+'} \\frac{${Math.abs(B)}}{${lin(1, a)}} ${D < 0 ? '-' : '+'} \\frac{${Math.abs(D)}}{(${lin(1, a)})^2}$` };
        },
        function afterSubstitution(rng) {
            const a = ri(rng, 1, 5), b = a + ri(rng, 1, 4), d = b - a;
            return { clue: `Use $u = e^x$ to find $\\int \\frac{${d}e^x}{(e^x + ${a})(e^x + ${b})} \\, dx$.`, ...C(`\\ln\\left(\\frac{e^x + ${a}}{e^x + ${b}}\\right)`), worked: `$du = e^x\\,dx$, so it becomes $\\int \\frac{${d}}{(u + ${a})(u + ${b})}\\,du$\n$\\frac{${d}}{(u + ${a})(u + ${b})} = \\frac{1}{u + ${a}} - \\frac{1}{u + ${b}}$\nIntegrate: $\\ln(u + ${a}) - \\ln(u + ${b}) + C$, with $u = e^x$` };
        },
        function quarticBottom(rng) {
            const a = ri(rng, 1, 4), b = a + ri(rng, 1, 3), d = b * b - a * a;   // d/((x²+a²)(x²+b²))
            return { clue: INT(rng, `\\frac{${d}}{(x^2 + ${a * a})(x^2 + ${b * b})}`), ...C(join(k([1, a], inv('tan', 'x', a)), k([-1, b], inv('tan', 'x', b)))), worked: `Treat it as partial fractions in $x^2$: $\\frac{1}{x^2 + ${a * a}} - \\frac{1}{x^2 + ${b * b}}$, since $${b * b} - ${a * a} = ${d}$\nEach term gives an inverse tangent: $${k([1, a], inv('tan', 'x', a))}$ and $${k([1, b], inv('tan', 'x', b))}$` };
        },
    ],
};

// ── Integration by parts ────────────────────────────────────────────────────────
const E = (a) => `e^{${a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`}}`.replace('e^{x}', 'e^x');
export const BY_PARTS = {
    Easy: [
        function xExp(rng) {
            const a = signed(rng, 1, 5), m = ri(rng, 1, 4);
            return { clue: INT(rng, `${coef(m, 'x')}${E(a)}`), ...C(join(k([m, a], `x${E(a)}`), k([-m, a * a], E(a)))), worked: `Let $u = ${coef(m, 'x')}$ and $\\frac{dv}{dx} = ${E(a)}$\n$\\frac{du}{dx} = ${m}$ and $v = ${k([1, a], E(a))}$\n$uv - \\int v\\frac{du}{dx}\\,dx$ gives the two terms` };
        },
        function xTrig(rng) {
            const a = ri(rng, 1, 5), f = rc(rng, ['sin', 'cos']), t = (g) => `\\${g}${wrap(a)}`;
            return { clue: INT(rng, `x${t(f)}`), ...C(f === 'sin' ? join(k([-1, a], `x${t('cos')}`), k([1, a * a], t('sin'))) : join(k([1, a], `x${t('sin')}`), k([1, a * a], t('cos')))), worked: `Let $u = x$ and $\\frac{dv}{dx} = ${t(f)}$\n$\\frac{du}{dx} = 1$ and $v = ${f === 'sin' ? k([-1, a], t('cos')) : k([1, a], t('sin'))}$\n$uv - \\int v\\frac{du}{dx}\\,dx$ gives the two terms` };
        },
        function chooseU(rng) {
            const [q, v, bad, w] = rcFresh(rng, [['x^2\\ln x', 'u = \\ln x', ['u = x^2', 'u = x^2\\ln x', 'u = x'], '$\\ln x$ is simple to differentiate and hard to integrate'], ['xe^{3x}', 'u = x', ['u = e^{3x}', 'u = 3x', 'u = xe^{3x}'], 'Its derivative is $1$, which makes the new integral simpler'], ['x\\tan^{-1} x', 'u = \\tan^{-1} x', ['u = x', 'u = x\\tan^{-1} x', 'u = x^2'], 'The inverse tangent is simple to differentiate and hard to integrate'], ['x^2\\cos x', 'u = x^2', ['u = \\cos x', 'u = \\sin x', 'u = x^2\\cos x'], 'Each derivative lowers the power of $x$'], ['\\sin^{-1} x', 'u = \\sin^{-1} x', ['u = x', 'u = 1', 'u = \\cos x'], 'Use $\\frac{dv}{dx} = 1$ with it']], 'ext2 choose u');
            return { ...mcq(rng, `Which choice of $u$ is best for finding $\\int ${q} \\, dx$ by parts?`, [v, ...bad].map(t => `$${t}$`)), worked: w };
        },
        function powerLog(rng) {
            const n = ri(rng, 1, 6);
            return { clue: INT(rng, `${pow(n)}\\ln x`), ...C(`\\frac{x^${n + 1}}{${n + 1}}\\ln x - \\frac{x^${n + 1}}{${(n + 1) ** 2}}`), worked: `Let $u = \\ln x$ and $\\frac{dv}{dx} = ${pow(n)}$\n$\\frac{du}{dx} = \\frac{1}{x}$ and $v = \\frac{x^${n + 1}}{${n + 1}}$\n$\\frac{x^${n + 1}}{${n + 1}}\\ln x - \\int \\frac{x^${n}}{${n + 1}}\\,dx$, and $${n + 1}^2 = ${(n + 1) ** 2}$`.replace(/x\^1(?!\d)/g, 'x') };
        },
        function logAlone(rng) {
            const a = ri(rng, 1, 9);
            return { clue: `Use integration by parts with $u = \\ln ${coef(a, 'x')}$ to find $\\int \\ln ${coef(a, 'x')} \\, dx$.`, ...C(`x\\ln ${coef(a, 'x')} - x`), worked: `Take $\\frac{dv}{dx} = 1$, so $v = x$, and $\\frac{du}{dx} = \\frac{1}{x}$. Then $x\\ln ${coef(a, 'x')} - \\int 1\\,dx$` };
        },
    ],
    Medium: [
        function squareExp(rng) {
            const a = signed(rng, 1, 3);
            return { clue: INT(rng, `x^2${E(a)}`), ...C(join(k([1, a], `x^2${E(a)}`), k([-2, a * a], `x${E(a)}`), k([2, a ** 3], E(a)))), worked: `By parts with $u = x^2$: $${k([1, a], `x^2${E(a)}`)} - \\int ${k([2, a], `x${E(a)}`)}\\,dx$\nBy parts again with $u = x$: $\\int x${E(a)}\\,dx = ${join(k([1, a], `x${E(a)}`), k([-1, a * a], E(a)))}$` };
        },
        function squareTrig(rng) {
            const s = rc(rng, [1, 0]);
            return { clue: INT(rng, s ? 'x^2\\sin x' : 'x^2\\cos x'), ...C(s ? '-x^2\\cos x + 2x\\sin x + 2\\cos x' : 'x^2\\sin x + 2x\\cos x - 2\\sin x'), worked: s ? 'By parts with $u = x^2$: $-x^2\\cos x + \\int 2x\\cos x\\,dx$\nBy parts again with $u = 2x$: $\\int 2x\\cos x\\,dx = 2x\\sin x + 2\\cos x$' : 'By parts with $u = x^2$: $x^2\\sin x - \\int 2x\\sin x\\,dx$\nBy parts again with $u = 2x$: $\\int 2x\\sin x\\,dx = -2x\\cos x + 2\\sin x$' };
        },
        function definiteParts(rng) {
            const [c, a, w] = rcFresh(rng, [['\\int_0^1 xe^x \\, dx', '1', ['xe^x - e^x', 0, 1, '0 - (-1)']], ['\\int_1^e \\ln x \\, dx', '1', ['x\\ln x - x', 1, 'e', '(e - e) - (0 - 1)']], ['\\int_0^{\\pi} x\\sin x \\, dx', '\\pi', ['-x\\cos x + \\sin x', 0, '\\pi', '-\\pi\\cos \\pi + \\sin \\pi']], ['\\int_0^{\\frac{\\pi}{2}} x\\cos x \\, dx', '\\frac{\\pi}{2} - 1', ['x\\sin x + \\cos x', 0, '\\frac{\\pi}{2}', '\\frac{\\pi}{2}\\sin\\frac{\\pi}{2} - \\cos 0']], ['\\int_1^e x\\ln x \\, dx', '\\frac{e^2 + 1}{4}', ['\\frac{x^2}{2}\\ln x - \\frac{x^2}{4}', 1, 'e', '\\left(\\frac{e^2}{2} - \\frac{e^2}{4}\\right) - \\left(0 - \\frac{1}{4}\\right)']], ['\\int_0^1 xe^{-x} \\, dx', '1 - \\frac{2}{e}', ['-xe^{-x} - e^{-x}', 0, 1, '-\\frac{2}{e} - (-1)']]], 'ext2 def parts');
            return { clue: `Evaluate $${c}$.`, ...tex(a), worked: `Integrate by parts: $${bar(w[0], w[1], w[2])}$\n$${w[3]} = ${a}$` };
        },
        function inverseTrig(rng) {
            const [c, a, w] = rcFresh(rng, [['\\tan^{-1} x', 'x\\tan^{-1} x - \\frac{1}{2}\\ln(1 + x^2)', 'u = \\tan^{-1} x$ and $\\frac{dv}{dx} = 1$: $x\\tan^{-1} x - \\int \\frac{x}{1 + x^2}\\,dx$\nThe last integral is $\\frac{1}{2}\\ln(1 + x^2)'], ['\\sin^{-1} x', 'x\\sin^{-1} x + \\sqrt{1 - x^2}', 'u = \\sin^{-1} x$ and $\\frac{dv}{dx} = 1$: $x\\sin^{-1} x - \\int \\frac{x}{\\sqrt{1 - x^2}}\\,dx$\nThe last integral is $-\\sqrt{1 - x^2}'], ['x\\tan^{-1} x', '\\frac{1}{2}(x^2 + 1)\\tan^{-1} x - \\frac{x}{2}', 'u = \\tan^{-1} x$ and $\\frac{dv}{dx} = x$: $\\frac{x^2}{2}\\tan^{-1} x - \\frac{1}{2}\\int \\frac{x^2}{1 + x^2}\\,dx$\n$\\frac{x^2}{1 + x^2} = 1 - \\frac{1}{1 + x^2}$, which gives $x - \\tan^{-1} x'], ['(\\ln x)^2', 'x(\\ln x)^2 - 2x\\ln x + 2x', 'u = (\\ln x)^2$ and $\\frac{dv}{dx} = 1$: $x(\\ln x)^2 - \\int 2\\ln x\\,dx$\nBy parts again: $\\int 2\\ln x\\,dx = 2x\\ln x - 2x']], 'ext2 inv parts');
            return { clue: INT(rng, c), ...C(a), worked: `Let $${w}$` };
        },
        function linearExp(rng) {
            const a = signed(rng, 1, 4), p = ri(rng, 2, 6), q = signed(rng, 1, 7);
            return { clue: INT(rng, `(${lin(p, q)})${E(a)}`), ...C(join(k([1, a], `(${lin(p, q)})${E(a)}`), k([-p, a * a], E(a)))), worked: `Let $u = ${lin(p, q)}$ and $\\frac{dv}{dx} = ${E(a)}$, so $\\frac{du}{dx} = ${p}$ and $v = ${k([1, a], E(a))}$\n$uv - \\int v\\frac{du}{dx}\\,dx$: the second part is $${k([p, a], `\\int ${E(a)}\\,dx`)}$, which is $${k([p, a * a], E(a))}$` };
        },
    ],
    Hard: [
        function cyclic(rng) {
            const a = ri(rng, 1, 3), b = ri(rng, 1, 4), f = rc(rng, ['sin', 'cos']), m = a * a + b * b, s = `\\sin${wrap(b)}`, c = `\\cos${wrap(b)}`;
            return { clue: INT(rng, `${E(a)}\\${f}${wrap(b)}`), ...C(`\\frac{1}{${m}}${E(a)}(${f === 'sin' ? join(coef(a, s), coef(-b, c)) : join(coef(a, c), coef(b, s))})`), worked: `Let the integral be $I$. By parts twice, with $u = \\${f}${wrap(b)}$ and then $u = \\${f === 'sin' ? 'cos' : 'sin'}${wrap(b)}$, $I$ comes back on the right\n$I = ${f === 'sin' ? join(k([1, a], `${E(a)}${s}`), k([-b, a * a], `${E(a)}${c}`)) : join(k([1, a], `${E(a)}${c}`), k([b, a * a], `${E(a)}${s}`))} - ${k([b * b, a * a], 'I')}$\nCollect $I$${a > 1 ? ` and multiply by $${a * a}$` : ''}: $${m}I = ${E(a)}(${f === 'sin' ? join(coef(a, s), coef(-b, c)) : join(coef(a, c), coef(b, s))})$` };
        },
        named('reductionProof', from([
            ['$I_n = \\int_0^1 x^ne^x \\, dx$. Prove that $I_n = e - nI_{n - 1}$ for integers $n \\ge 1$.', null, 'By parts: $u = x^n$ and $\\frac{dv}{dx} = e^x$, so $\\frac{du}{dx} = nx^{n - 1}$ and $v = e^x$\n$I_n = \\left[x^ne^x\\right]_0^1 - n\\int_0^1 x^{n - 1}e^x\\,dx$\nThe bracket is $e$ and the last integral is $I_{n - 1}$'],
            ['$I_n = \\int_0^{\\frac{\\pi}{2}} \\sin^n x \\, dx$. Prove that $I_n = \\frac{n - 1}{n}I_{n - 2}$ for integers $n \\ge 2$.', null, 'By parts with $u = \\sin^{n - 1} x$ and $\\frac{dv}{dx} = \\sin x$: the bracket is $0$, and $I_n = (n - 1)\\int_0^{\\frac{\\pi}{2}} \\sin^{n - 2} x\\cos^2 x\\,dx$\n$\\cos^2 x = 1 - \\sin^2 x$ gives $I_n = (n - 1)I_{n - 2} - (n - 1)I_n$\nSo $nI_n = (n - 1)I_{n - 2}$'],
            ['$I_n = \\int_0^{\\frac{\\pi}{4}} \\tan^n x \\, dx$. Prove that $I_n + I_{n - 2} = \\frac{1}{n - 1}$ for integers $n \\ge 2$.', null, '$I_n + I_{n - 2} = \\int_0^{\\frac{\\pi}{4}} \\tan^{n - 2} x(\\tan^2 x + 1)\\,dx$\n$\\tan^2 x + 1 = \\sec^2 x$, the derivative of $\\tan x$\nSo it is $\\left[\\frac{\\tan^{n - 1} x}{n - 1}\\right]_0^{\\frac{\\pi}{4}}$, which is $\\frac{1}{n - 1}$'],
            ['$I_n = \\int_1^e (\\ln x)^n \\, dx$. Prove that $I_n = e - nI_{n - 1}$ for integers $n \\ge 1$.', null, 'By parts with $u = (\\ln x)^n$ and $v = x$, so $\\frac{du}{dx} = \\frac{n(\\ln x)^{n - 1}}{x}$\n$I_n = \\left[x(\\ln x)^n\\right]_1^e - n\\int_1^e (\\ln x)^{n - 1}\\,dx$\nThe bracket is $e$ and the last integral is $I_{n - 1}$'],
        ], 'reduction proof')),
        function reductionUse(rng) {
            const [c, a, w] = rcFresh(rng, [['$I_n = \\int_0^{\\frac{\\pi}{2}} \\sin^n x \\, dx$ and $I_n = \\frac{n - 1}{n}I_{n - 2}$. Find $I_4$.', '\\frac{3\\pi}{16}', '$I_0 = \\int_0^{\\frac{\\pi}{2}} 1\\,dx$, which is $\\frac{\\pi}{2}$\n$I_2 = \\frac{1}{2} \\times \\frac{\\pi}{2}$, which is $\\frac{\\pi}{4}$\n$\\frac{3}{4} \\times \\frac{\\pi}{4} = \\frac{3\\pi}{16}$'], ['$I_n = \\int_0^{\\frac{\\pi}{2}} \\sin^n x \\, dx$ and $I_n = \\frac{n - 1}{n}I_{n - 2}$. Find $I_5$.', '\\frac{8}{15}', '$I_1 = \\int_0^{\\frac{\\pi}{2}} \\sin x\\,dx$, which is $1$\n$I_3 = \\frac{2}{3}$\n$\\frac{4}{5} \\times \\frac{2}{3} = \\frac{8}{15}$'], ['$I_n = \\int_0^1 x^ne^x \\, dx$ and $I_n = e - nI_{n - 1}$. Find $I_3$.', '6 - 2e', '$I_0 = e - 1$\n$I_1 = e - (e - 1)$, which is $1$, and $I_2 = e - 2$\n$I_3 = e - 3(e - 2)$, which is $6 - 2e$'], ['$I_n = \\int_0^{\\frac{\\pi}{4}} \\tan^n x \\, dx$ and $I_n = \\frac{1}{n - 1} - I_{n - 2}$. Find $I_4$.', '\\frac{\\pi}{4} - \\frac{2}{3}', '$I_0 = \\frac{\\pi}{4}$\n$I_2 = 1 - \\frac{\\pi}{4}$\n$I_4 = \\frac{1}{3} - \\left(1 - \\frac{\\pi}{4}\\right)$, which is $\\frac{\\pi}{4} - \\frac{2}{3}$'], ['$I_n = \\int_1^e (\\ln x)^n \\, dx$ and $I_n = e - nI_{n - 1}$. Find $I_3$.', '6 - 2e', '$I_0 = e - 1$\n$I_1 = e - (e - 1)$, which is $1$, and $I_2 = e - 2$\n$I_3 = e - 3(e - 2)$, which is $6 - 2e$']], 'ext2 reduction use');
            return { clue: c, ...tex(a), worked: w };
        },
        function volumeParts(rng) {
            const a = ri(rng, 1, 3);
            return rng() < 0.5 ? { clue: `The region under $y = \\sqrt{x}e^{${coef(a, 'x')}}$ from $x = 0$ to $x = 1$ is rotated about the $x$-axis. Find the exact volume.`, ...tex(`${piTex(1, 4 * a * a)}(${2 * a - 1 === 1 ? '' : 2 * a - 1}e^{${2 * a}} + 1)`), worked: `$V = \\pi\\int_0^1 xe^{${2 * a}x}\\,dx$\n$\\pi${bar(`\\frac{xe^{${2 * a}x}}{${2 * a}} - \\frac{e^{${2 * a}x}}{${4 * a * a}}`, 0, 1)}$\nPut in the limits over the denominator $${4 * a * a}$: $${piTex(1, 4 * a * a)}(${2 * a - 1 === 1 ? '' : 2 * a - 1}e^{${2 * a}} + 1)$` } : { clue: 'The region under $y = \\ln x$ from $x = 1$ to $x = e$ is rotated about the $x$-axis. Find the exact volume.', ...tex('\\pi(e - 2)'), worked: '$V = \\pi\\int_1^e (\\ln x)^2\\,dx$\nBy parts twice: $\\pi\\left[x(\\ln x)^2 - 2x\\ln x + 2x\\right]_1^e$\n$\\pi((e - 2e + 2e) - 2)$, which is $\\pi(e - 2)$' };
        },
        function partsThenSub(rng) {
            const [c, a, w] = rcFresh(rng, [['\\int e^{\\sqrt{x}} \\, dx', '2\\sqrt{x}e^{\\sqrt{x}} - 2e^{\\sqrt{x}}', 'Let $u = \\sqrt{x}$, so $dx = 2u\\,du$, and it becomes $\\int 2ue^u\\,du$\nBy parts: $2ue^u - 2e^u + C$\nPut $u = \\sqrt{x}$ back'], ['\\int x^3e^{x^2} \\, dx', '\\frac{1}{2}(x^2 - 1)e^{x^2}', 'Let $u = x^2$, so $du = 2x\\,dx$, and it becomes $\\frac{1}{2}\\int ue^u\\,du$\nBy parts: $\\frac{1}{2}(ue^u - e^u) + C$\nPut $u = x^2$ back'], ['\\int \\sin(\\ln x) \\, dx', '\\frac{x}{2}(\\sin(\\ln x) - \\cos(\\ln x))', 'Let $I$ be the integral. By parts with $v = x$: $I = x\\sin(\\ln x) - \\int \\cos(\\ln x)\\,dx$\nBy parts again: $\\int \\cos(\\ln x)\\,dx = x\\cos(\\ln x) + I$\nSo $2I = x\\sin(\\ln x) - x\\cos(\\ln x)$'], ['\\int x\\sec^2 x \\, dx', 'x\\tan x + \\ln|\\cos x|', 'By parts with $u = x$ and $v = \\tan x$: $x\\tan x - \\int \\tan x\\,dx$\n$\\tan x = \\frac{\\sin x}{\\cos x}$, and its integral is $-\\ln|\\cos x|$\nSo the answer is $x\\tan x + \\ln|\\cos x| + C$']], 'ext2 parts sub');
            return { clue: `Find $${c}$.`, ...C(a), worked: w };
        },
    ],
};
