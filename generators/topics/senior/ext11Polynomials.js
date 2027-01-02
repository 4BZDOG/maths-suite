// generators/topics/senior/ext11Polynomials.js — Year 11 Extension 1, Polynomials (ME1-11-02).
//   Easy   — one fact: a degree, a zero, a remainder, a sum of zeroes
//   Medium — a division, an unknown coefficient, a graph to match or read
//   Hard   — factorise in full, or find several unknowns at once

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { at, coef, factor, factors, join, lin, pmul, poly, put, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const list = (v) => v.map(x => `$${x}$`).join(', ');
const expand = (a, zs) => zs.reduce((c, r) => pmul(c, [-r, 1]), [a]);
/** n different whole numbers that are not 0, in order. */
const zeroes = (rng, n, m) => { const s = new Set(); while (s.size < n) s.add(signed(rng, 1, m)); return [...s].sort((p, q) => p - q); };
/** A graph with its height scaled to fit, so only the zeroes and the shape can be read. */
// `intercept`: the y-intercept, marked on the curve at its true height, so the window grows instead of the curve shrinking.
function shape(a, z, { intercept, ...more } = {}) {
    const roots = z.map(([r]) => r), marked = intercept === undefined ? roots : [...roots, 0], lo = Math.min(...marked) - 1, hi = Math.max(...marked) + 1, f = (x) => z.reduce((v, [r, m = 1]) => v * (x - r) ** m, a);
    let top = 0; for (let x = lo + 0.8; x <= hi - 0.8; x += 0.05) top = Math.max(top, Math.abs(f(x)));
    if (intercept !== undefined) top = Math.max(top, Math.abs(f(0)));
    const unit = intercept === undefined ? 1 : top || 1;
    return { type: 'curves', essential: true, x: [lo, hi], y: [-1.5 * unit, 1.5 * unit], xStep: 1, W: Math.max(182, 22 * (hi - lo)), H: 130, yTicks: [], curves: [{ f: 'zeros', a: a / (intercept === undefined ? top || 1 : 1), z }], ...(intercept !== undefined && { points: [{ on: 0, x: 0, label: `(0, ${intercept})` }] }), ...more };
}
const ORDINAL = ['', 'single', 'double', 'triple'];

// ── Graphs and multiplicity ─────────────────────────────────────────────────────
export const POLY_GRAPHS = {
    Easy: [
        function degreeLeading(rng) {
            const n = ri(rng, 3, 6), c = Array(n + 1).fill(0); c[0] = signed(rng, 1, 9); c[1] = signed(rng, 1, 9); c[n - 1] = signed(rng, 1, 9); c[n] = rc(rng, [-4, -3, -2, 2, 3, 4, 5]);
            const shuffled = join(coef(c[0]), coef(c[n], `x^${n}`), coef(c[1], 'x'), coef(c[n - 1], `x^${n - 1}`)), deg = rng() < 0.5;
            return { clue: `What is the ${deg ? 'degree' : 'leading coefficient'} of $P(x) = ${shuffled}$?`, ...amount(deg ? n : c[n]), worked: `The term with the highest power is $${coef(c[n], `x^${n}`)}$, so the degree is $${n}$ and the leading coefficient is $${c[n]}$` };
        },
        function monic(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 9), 0, rc(rng, [1, 1, -1, 2, 3])], ok = c[3] === 1;
            return { clue: `Is $P(x) = ${poly(c)}$ a monic polynomial? Give a reason.`, ...say(ok ? 'Yes' : 'No'), worked: `The leading coefficient is $${c[3]}$. A monic polynomial has a leading coefficient of $1$` };
        },
        function isPolynomial(rng) {
            const k = ri(rng, 2, 9), [f, ok, w] = rcFresh(rng, [[`x^3 - ${k}x + 1`, true, 'Every power of $x$ is a whole number that is not negative'], [`x^2 + \\frac{${k}}{x}`, false, 'Dividing by $x$ gives a negative power'], [`\\sqrt{x} + ${k}`, false, '$\\sqrt{x}$ is $x^{\\frac{1}{2}}$, which is not a whole number power'], [`\\frac{x^4}{${k}} - x`, true, 'The coefficients can be fractions, and every power is a whole number'], [`2^x + ${k}x`, false, '$x$ is in an index'], [`${k}`, true, `A constant is a polynomial of degree $0$`], [`|x| - ${k}x^2`, false, 'An absolute value is not a power of $x$']], 'ext11 is poly');
            return { clue: `Is $${f}$ a polynomial?`, ...say(ok ? 'Yes' : 'No'), worked: w };
        },
        function endBehaviour(rng) {
            const n = ri(rng, 2, 5), a = rc(rng, [-3, -2, -1, 1, 2, 4]), right = rng() < 0.5, up = right ? a > 0 : (a > 0) === (n % 2 === 0), b = signed(rng, 1, 9);
            return { ...mcq(rng, `$P(x) = ${join(coef(a, `x^${n}`), coef(b, 'x'))}$. What happens to $P(x)$ as $x \\to ${right ? '' : '-'}\\infty$?`, up ? ['$P(x) \\to \\infty$', '$P(x) \\to -\\infty$', '$P(x) \\to 0$', `$P(x) \\to ${a}$`] : ['$P(x) \\to -\\infty$', '$P(x) \\to \\infty$', '$P(x) \\to 0$', `$P(x) \\to ${a}$`]), worked: `The leading term $${coef(a, `x^${n}`)}$ decides. The power is ${n % 2 ? 'odd' : 'even'} and the coefficient is ${a > 0 ? 'positive' : 'negative'}` };
        },
        function zeroAndMultiplicity(rng) {
            const [p, q] = zeroes(rng, 2, 7), m = rc(rng, [2, 3]), ask = rng() < 0.5;
            return { clue: `$P(x) = ${factor(p)}^${m}${factor(q)}$. ${ask ? `What is the multiplicity of the zero at $x = ${p}$?` : `At which zero does the graph ${m === 2 ? 'touch the $x$-axis without crossing it' : 'flatten out as it crosses the $x$-axis'}?`}`, ...(ask ? amount(m) : tex(`x = ${p}`)), worked: `$${factor(p)}$ is used $${m}$ times, so $x = ${p}$ is a ${ORDINAL[m]} zero. The graph ${m === 2 ? 'touches the axis there' : 'crosses there with a horizontal point of inflection'}` };
        },
    ],
    Medium: [
        function readZeros(rng) {
            const z = zeroes(rng, 3, 4), a = rc(rng, [1, -1]);
            return { clue: `The graph shows a cubic with a leading coefficient of $${a}$. Write its equation in factored form.`, ...tex(`y = ${factors(a, z)}`), worked: `It crosses the $x$-axis at $${z[0]}$, $${z[1]}$ and $${z[2]}$, and each crossing gives a factor. It goes ${a > 0 ? 'up' : 'down'} on the right, which fits $${a}$`, diagram: shape(a, z.map(r => [r])) };
        },
        function readMultiplicity(rng) {
            const [p, q] = zeroes(rng, 2, 4), a = rc(rng, [1, -1]), first = rng() < 0.5, [d, s] = first ? [p, q] : [q, p];
            return q - p < 2 ? null : { clue: `The graph shows a cubic. At which value of $x$ is there a double zero, and is the leading coefficient positive or negative?`, ...say(`$x = ${d}$, ${a > 0 ? 'positive' : 'negative'}`), worked: `The graph touches the axis at $x = ${d}$ and turns back, and it crosses at $x = ${s}$. On the right it goes ${a > 0 ? 'up' : 'down'}`, diagram: shape(a, [[d, 2], [s]]) };
        },
        function matchGraph(rng) {
            const [p, q] = zeroes(rng, 2, 3), a = rc(rng, [1, -1]), g = (k, z) => shape(k, z, { W: 100, H: 70, yTicks: undefined, numbers: false, grid: false });
            if (q - p < 2) return null;
            const o = fourChoices(rng, g(a, [[p, 2], [q]]), [g(-a, [[p, 2], [q]]), g(a, [[p], [q, 2]]), g(-a, [[p], [q, 2]])]);
            return { clue: `Which sketch shows $y = ${a < 0 ? '-' : ''}${factor(p)}^2${factor(q)}$?`, answer: o.answer, answerDisplay: o.answer, worked: `$x = ${p}$ is a double zero and is to the left of $x = ${q}$, so the graph touches there first. It goes ${a > 0 ? 'up' : 'down'} on the right`, diagram: o.diagram };
        },
        function sketchCubic(rng) {
            const z = zeroes(rng, 3, 3), a = rc(rng, [1, -1]), c = expand(a, z);
            return { clue: `Sketch $y = ${factors(a, z)}$, and state where it cuts each axis.`, ...say(`$x = ${z[0]}$, $${z[1]}$, $${z[2]}$; $y = ${c[0]}$`), worked: `Each factor gives a zero. At $x = 0$: $y = ${a < 0 ? '-' : ''}${[...z].map(r => `(${-r})`).join('')} = ${c[0]}$. It goes ${a > 0 ? 'up' : 'down'} on the right`, answerDiagram: shape(a, z.map(r => [r]), { intercept: c[0] }) };
        },
        function degreeOfProduct(rng) {
            const m = ri(rng, 2, 6), n = m + ri(rng, 1, 4), prod = rng() < 0.5;
            return { clue: `$P(x)$ has degree $${m}$ and $Q(x)$ has degree $${n}$. What is the degree of $P(x) ${prod ? '\\times' : '+'} Q(x)$?`, ...amount(prod ? m + n : n), worked: prod ? `Multiplying the leading terms adds the powers: $${m} + ${n} = ${m + n}$` : `The highest power, $x^{${n}}$, has nothing to cancel it, so the degree is $${n}$` };
        },
        function atMost(rng) {
            const n = ri(rng, 3, 9), odd = n % 2 === 1;
            return { clue: `A polynomial has degree $${n}$. What are the most and the fewest real zeroes it can have?`, ...say(`Most $${n}$, fewest $${odd ? 1 : 0}$`), worked: `Each zero gives a linear factor, so there are at most $${n}$. ${odd ? 'With an odd degree the ends go opposite ways, so it crosses at least $1$ time' : 'With an even degree both ends go the same way, so it can stay on one side, with $0$ zeroes'}` };
        },
    ],
    Hard: [
        function equationFromGraph(rng) {
            const [p, q] = zeroes(rng, 2, 4), k = rc(rng, [-3, -2, 2, 3]), m = rng() < 0.5, z = m ? [p, p, q] : [p, q, q], y0 = expand(k, z)[0];
            return q - p < 2 || Math.abs(y0) > 60 ? null : { clue: `The cubic in the graph cuts the $y$-axis at $${y0}$. Find its equation in factored form.`, ...tex(`y = ${factors(k, z)}`), worked: `It touches the axis at $x = ${m ? p : q}$ and crosses at $x = ${m ? q : p}$\nSo $y = a${factors(1, z)}$\nAt $x = 0$: $${y0} = a \\times ${br(expand(1, z)[0])}$, so $a = ${k}$`, diagram: shape(k, m ? [[p, 2], [q]] : [[p], [q, 2]]) };
        },
        function identicalPolynomials(rng) {
            const a = ri(rng, 2, 5), h = signed(rng, 1, 4), k = signed(rng, 1, 9), c = [a * h * h + k, -2 * a * h, a];
            return { clue: `$${poly(c)} = a(x - h)^2 + k$ for all $x$. Find $a$, $h$ and $k$.`, ...say(`$a = ${a}$, $h = ${h}$, $k = ${k}$`), worked: `The right side expands to $ax^2 - 2ahx + ah^2 + k$\nCompare $x^2$ and $x$: $a = ${a}$ and $-${2 * a}h = ${c[1]}$, so $h = ${h}$\nCompare constants: $${a * h * h} + k = ${c[0]}$, so $k = ${k}$` };
        },
        function findUnknownDegree(rng) {
            const p = signed(rng, 1, 4), [a, b, c] = [ri(rng, 1, 4), signed(rng, 1, 5), signed(rng, 1, 6)], e = pmul([-p, 1], [c, b, a]);
            return !e[1] || !e[2] ? null : { clue: `$${poly(e)} = ${factor(p)}(ax^2 + bx + c)$ for all $x$. Find $a$, $b$ and $c$.`, ...say(`$a = ${a}$, $b = ${b}$, $c = ${c}$`), worked: `Compare $x^3$: $a = ${a}$\nCompare constants: $${-p}c = ${e[0]}$, so $c = ${c}$`.replace(/\$1c/, '$$c').replace(/\$-1c/, '$$-c') + `\nCompare $x^2$: $b ${p > 0 ? '-' : '+'} ${Math.abs(p * a)} = ${e[2]}$, so $b = ${b}$` };
        },
        function quarticSketch(rng) {
            const [p, q] = zeroes(rng, 2, 3), a = rc(rng, [1, -1]), c = expand(a, [p, p, q, q]);
            return q - p < 2 ? null : { clue: `Sketch $y = ${factors(a, [p, p, q, q])}$. For which values of $x$ is $y ${a > 0 ? '\\le' : '\\ge'} 0$?`, ...say(`$x = ${p}$ and $x = ${q}$ only`), worked: `Both zeroes are double zeroes, so the graph touches the axis at each of them\nThe degree is $4$ and the leading coefficient is $${a}$, so both ends go ${a > 0 ? 'up' : 'down'}\nIt is $0$ at the two zeroes, and ${a > 0 ? 'above' : 'below'} the axis everywhere else, as at $(0, ${c[0]})$`, answerDiagram: shape(a, [[p, 2], [q, 2]], { intercept: c[0] }) };
        },
        function kForZeros(rng) {
            const p = ri(rng, 1, 5), sq = rng() < 0.5;
            return sq ? { clue: `For what values of $k$ does $P(x) = x(x^2 - ${2 * p}x + k)$ have three different real zeroes?`, ...say(`$k < ${p * p}$, $k \\ne 0$`), worked: `One zero is $x = 0$. The quadratic needs two more\n$(-${2 * p})^2 - 4k > 0$, so $4k < ${4 * p * p}$ and $k < ${p * p}$\nIf $k = 0$, the quadratic also has the zero $x = 0$, so leave that out` } : { clue: `For what value of $k$ does $P(x) = (x + ${p})(x^2 - ${2 * p}x + k)$ have a double zero at $x = ${p}$?`, ...tex(`k = ${p * p}`), worked: `The quadratic must be a perfect square with the zero $${p}$\n$(x - ${p})^2 = x^2 - ${2 * p}x + ${p * p}$\nSo $k = ${p * p}$, and $x = -${p}$ is a single zero` };
        },
        function tangentAtZero(rng) {
            const [p, q] = zeroes(rng, 2, 5), c = expand(1, [p, p, q]);
            return { clue: `The cubic $y = ${poly(c)}$ touches the $x$-axis at $x = ${p}$. Factorise it fully.`, ...tex(`y = ${factors(1, [p, p, q])}`), worked: `Touching means a double zero, so $${factor(p)}^2$ is a factor\n$${poly(c)} = ${factor(p)}^2(x - r)$\nConstants: $-${p * p}r = ${c[0]}$, so $r = ${q}$`.replace('$-1r', '$-r') };
        },
    ],
};

// ── Division, remainder and factor theorems ─────────────────────────────────────
export const DIVISION = {
    Easy: [
        function remainder(rng) {
            const r = signed(rng, 1, 3), c = [signed(rng, 1, 9), signed(rng, 1, 6), signed(rng, 0, 4) || 2, 1], v = at(c, r);
            return { clue: `Find the remainder when $P(x) = ${poly(c)}$ is divided by $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$.`, ...amount(v), worked: `By the remainder theorem it is $P(${r}) = ${put(c, r)} = ${v}$` };
        },
        function isFactor(rng) {
            const r = signed(rng, 1, 3), ok = rng() < 0.5, q = [signed(rng, 1, 5), signed(rng, 1, 4), 1], c = pmul([-r, 1], q); if (!ok) c[0] += signed(rng, 1, 4);
            const v = at(c, r);
            return !c[1] || !c[0] ? null : { clue: `Is $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$ a factor of $P(x) = ${poly(c)}$?`, ...say(ok ? 'Yes' : 'No'), worked: `$P(${r}) = ${put(c, r)} = ${v}$. ${ok ? 'The remainder is $0$, so it is a factor' : 'The remainder is not $0$, so it is not a factor'}` };
        },
        function whichValue(rng) {
            const a = ri(rng, 2, 5), b = signed(rng, 1, 7), r = ratio(-b, a), plain = rng() < 0.5, k = signed(rng, 1, 9);
            return plain ? { clue: `$P(${k}) = 0$. Write one linear factor of the polynomial $P(x)$.`, ...tex(`x ${k > 0 ? '-' : '+'} ${Math.abs(k)}`), worked: `By the factor theorem, $P(${k}) = 0$ means that $x - ${br(k)}$ is a factor` } : { clue: `Which value of $x$ do you substitute into $P(x)$ to find the remainder on division by $${lin(a, b)}$?`, ...tex(`x = ${r}`), worked: `Solve $${lin(a, b)} = 0$: $${a}x = ${-b}$, so $x = ${r}$` };
        },
        function identityForm(rng) {
            const r = signed(rng, 1, 5), q = [signed(rng, 1, 6), 1], R = signed(rng, 1, 9), c = pmul([-r, 1], q); c[0] += R;
            return !c[0] || !c[1] ? null : { clue: `$${poly(c)} = ${factor(r)}(${poly(q)}) ${R > 0 ? '+' : '-'} ${Math.abs(R)}$. Name the quotient and the remainder when $${poly(c)}$ is divided by $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$.`, ...say(`$${poly(q)}$, remainder $${R}$`), worked: `$P(x) = A(x)Q(x) + R(x)$, with $A(x) = x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$. So $Q(x) = ${poly(q)}$ and $R(x) = ${R}$` };
        },
        function degreeOfRemainder(rng) {
            const n = ri(rng, 4, 9), m = ri(rng, 2, n - 2), q = rng() < 0.5;
            return { clue: `A polynomial of degree $${n}$ is divided by one of degree $${m}$. What is the ${q ? 'degree of the quotient' : 'greatest possible degree of the remainder'}?`, ...amount(q ? n - m : m - 1), worked: q ? `Dividing the leading terms takes the powers away: $${n} - ${m} = ${n - m}$` : `The remainder always has a smaller degree than the divisor: $${m} - 1 = ${m - 1}$` };
        },
    ],
    Medium: [
        function longDivision(rng) {
            const r = signed(rng, 1, 4), q = [signed(rng, 1, 6), signed(rng, 1, 5), rc(rng, [1, 1, 2, 3])], R = signed(rng, 1, 9), c = pmul([-r, 1], q); c[0] += R;
            return !c[0] ? null : { clue: `Divide $${poly(c)}$ by $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$. Write the result in the form $P(x) = A(x)Q(x) + R$.`, ...tex(`${factor(r)}(${poly(q)}) ${R > 0 ? '+' : '-'} ${Math.abs(R)}`), worked: `The quotient starts with $${coef(q[2], 'x^2')}$, then $${coef(q[1], 'x')}$, then $${q[0]}$. Check: $P(${r}) = ${put(c, r)} = ${R}$` };
        },
        function findK(rng) {
            const r = signed(rng, 1, 3), k = signed(rng, 2, 9), R = rc(rng, [0, 0, signed(rng, 1, 9)]), b = signed(rng, 1, 5), c0 = R - r ** 3 - b * r * r - k * r;
            return !c0 ? null : { clue: `$P(x) = ${join('x^3', coef(b, 'x^2'), 'kx', c0)}$ ${R === 0 ? `has $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$ as a factor` : `leaves a remainder of $${R}$ when divided by $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$`}. Find $k$.`, ...tex(`k = ${k}`), worked: `$P(${r}) = ${R}$, so $${join(coef(r, 'k'), r ** 3 + b * r * r + c0)} = ${R}$. This gives $${coef(r, 'k')} = ${r * k}$, and $k = ${k}$` };
        },
        function factoriseQuotient(rng) {
            const [p, q, r] = zeroes(rng, 3, 5), c = expand(1, [p, q, r]), g = rc(rng, [p, q, r]), o = [p, q, r].filter(v => v !== g);
            return !c[1] || !c[2] ? null : { clue: `$x ${g > 0 ? '-' : '+'} ${Math.abs(g)}$ is a factor of $P(x) = ${poly(c)}$. Factorise $P(x)$ fully.`, ...tex(factors(1, [p, q, r])), worked: `Divide by the factor: $P(x) = ${factor(g)}(${poly(expand(1, o))})$. Then factorise the quadratic: $${poly(expand(1, o))} = ${factors(1, o)}$` };
        },
        function missingTerm(rng) {
            const r = signed(rng, 2, 5), q = [r * r, r, 1];
            return { clue: `Divide $x^3 ${r > 0 ? '-' : '+'} ${Math.abs(r ** 3)}$ by $x ${r > 0 ? '-' : '+'} ${Math.abs(r)}$.`, ...tex(poly(q)), worked: `Write the missing terms as $0x^2$ and $0x$. $P(${r}) = ${br(r)}^3 - ${br(r ** 3)} = 0$, so there is no remainder. Check the constant: $${-r} \\times ${r * r} = ${-(r ** 3)}$` };
        },
        function remainderFraction(rng) {
            const a = 2, b = rc(rng, [1, -1, 3, -3]), h = -b / a, c = [signed(rng, 1, 6), signed(rng, 1, 5), 2 * signed(rng, 1, 3), 4], v = at(c, h);
            return !Number.isInteger(v * 2) ? null : { clue: `Find the remainder when $${poly(c)}$ is divided by $${lin(a, b)}$.`, ...tex(ratio(v * 2, 2)), worked: `$${lin(a, b)} = 0$ at $x = ${ratio(-b, a)}$. The remainder is $P\\left(${ratio(-b, a)}\\right) = ${join(ratio(4 * (-b) ** 3, 8), ratio(c[2] * b * b, 4), ratio(-c[1] * b, 2), c[0])} = ${ratio(v * 2, 2)}$` };
        },
    ],
    Hard: [
        function solveCubic(rng) {
            const z = zeroes(rng, 3, 5), c = expand(1, z), t = [...z].sort((p, q) => Math.abs(p) - Math.abs(q) || q - p)[0], o = z.filter(v => v !== t);
            return !c[1] || !c[2] ? null : { clue: `Use the factor theorem to solve $${poly(c)} = 0$.`, ...say(z.map(v => `$x = ${v}$`).join(', ')), worked: `Try factors of $${Math.abs(c[0])}$: $P(${t}) = ${put(c, t)} = 0$\nDivide by $x ${t > 0 ? '-' : '+'} ${Math.abs(t)}$: $${factor(t)}(${poly(expand(1, o))}) = 0$\n$${factors(1, z)} = 0$` };
        },
        function twoUnknowns(rng) {
            const [p, q, r] = zeroes(rng, 3, 4), c = expand(1, [p, q, r]), [a, b, k] = [c[2], c[1], c[0]];
            return p + q === 0 ? null : { clue: `$x ${p > 0 ? '-' : '+'} ${Math.abs(p)}$ and $x ${q > 0 ? '-' : '+'} ${Math.abs(q)}$ are both factors of $P(x) = ${join('x^3', 'ax^2', 'bx', k)}$. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `$P(${p}) = 0$: $${join(coef(p * p, 'a'), coef(p, 'b'))} = ${-(p ** 3) - k}$\n$P(${q}) = 0$: $${join(coef(q * q, 'a'), coef(q, 'b'))} = ${-(q ** 3) - k}$\nSolve together: $a = ${a}$ and $b = ${b}$` };
        },
        function quadraticDivisor(rng) {
            const [p, q] = zeroes(rng, 2, 4), m = signed(rng, 1, 5), c = signed(rng, 1, 7), P = m * p + c, Q = m * q + c;
            return { clue: `$P(${p}) = ${P}$ and $P(${q}) = ${Q}$. Find the remainder when $P(x)$ is divided by $${factors(1, [p, q])}$.`, ...tex(lin(m, c)), worked: `The divisor has degree $2$, so the remainder is $ax + b$, and $P(x) = ${factors(1, [p, q])}Q(x) + ax + b$\nAt the zeroes of the divisor: $${join(coef(p, 'a'), 'b')} = ${P}$ and $${join(coef(q, 'a'), 'b')} = ${Q}$\nTake one from the other: $${coef(q - p, 'a')} = ${Q - P}$, so $a = ${m}$ and $b = ${c}$` };
        },
        function factoriseLeading(rng) {
            const a = rc(rng, [2, 3]), s = rc(rng, [1, -1]), [p, q] = zeroes(rng, 2, 4), c = pmul(expand(1, [p, q]), [s, a]), quad = pmul([-q, 1], [s, a]);
            return Math.abs(p) > 2 || !c[1] || !c[2] || !quad[1] ? null : { clue: `Factorise $P(x) = ${poly(c)}$ fully.`, ...tex(`${factors(1, [p, q])}(${lin(a, s)})`), worked: `$P(${p}) = ${put(c, p)} = 0$, so $x ${p > 0 ? '-' : '+'} ${Math.abs(p)}$ is a factor\nDivide: $P(x) = ${factor(p)}(${poly(quad)})$\n$${poly(quad)} = ${factor(q)}(${lin(a, s)})$` };
        },
        function divideByQuadratic(rng) {
            const d = [signed(rng, 1, 4), signed(rng, 1, 3), 1], q = [signed(rng, 1, 5), 1], R = [signed(rng, 1, 6), signed(rng, 1, 4)], c = pmul(d, q); c[0] += R[0]; c[1] += R[1];
            return !c[0] || !c[1] ? null : { clue: `Find the quotient and remainder when $${poly(c)}$ is divided by $${poly(d)}$.`, ...say(`$${poly(q)}$, remainder $${poly(R)}$`), worked: `$x^3 \\div x^2$ gives $x$. Take away $x(${poly(d)})$\nThis leaves $${poly([c[0], c[1] - d[0], q[0]])}$, so the next term is $${q[0]}$\nTake away $${q[0] === 1 ? '' : q[0] === -1 ? '-' : q[0]}(${poly(d)})$. This leaves $${poly(R)}$` };
        },
    ],
};

// ── Sums and products of zeroes ─────────────────────────────────────────────────
const AB = ['\\alpha', '\\beta', '\\gamma', '\\delta'];
const names = (n) => `$${AB.slice(0, n - 1).join('$, $')}$ and $${AB[n - 1]}$`;
const total = (n) => AB.slice(0, n).join(' + ');
export const ZEROES = {
    Easy: [
        function sumOrProduct(rng) {
            const n = ri(rng, 2, 4), a = rc(rng, [1, 1, 2, 3]), c = [...Array(n).keys()].map(() => signed(rng, 1, 9)); c.push(a);
            const s = rng() < 0.5, v = s ? [-c[n - 1], a] : [(n % 2 ? -1 : 1) * c[0], a];
            return { clue: `${names(n)} are the zeroes of $${poly(c)}$. Find $${s ? total(n) : AB.slice(0, n).join('')}$.`, ...tex(ratio(...v)), worked: s ? `The sum of the zeroes is $-\\frac{b}{a}$: $-\\frac{${c[n - 1]}}{${a}} = ${ratio(...v)}$` : `The product of the zeroes of a ${['', '', 'quadratic', 'cubic', 'quartic'][n]} is $${n % 2 ? '-' : ''}\\frac{${'  cde'[n]}}{a}$: $${n % 2 ? '-' : ''}\\frac{${c[0]}}{${a}} = ${ratio(...v)}$` };
        },
        function pairs(rng) {
            const a = rc(rng, [1, 1, 2, 4]), c = [signed(rng, 1, 9), signed(rng, 1, 9), signed(rng, 1, 9), a];
            return { clue: `$\\alpha$, $\\beta$ and $\\gamma$ are the zeroes of $${poly(c)}$. Find $\\alpha\\beta + \\beta\\gamma + \\gamma\\alpha$.`, ...tex(ratio(c[1], a)), worked: `The sum of the products in pairs is $\\frac{c}{a}$: $\\frac{${c[1]}}{${a}} = ${ratio(c[1], a)}$` };
        },
        function thirdZero(rng) {
            const [p, q, r] = zeroes(rng, 3, 8), s = p + q + r;
            return !s ? null : { clue: `The zeroes of a monic cubic have a sum of $${s}$. Two of them are $${p}$ and $${q}$. Find the third.`, ...amount(r), worked: `$${s} - ${br(p)} - ${br(q)} = ${r}$` };
        },
        function formQuadratic(rng) {
            const s = signed(rng, 1, 9), p = signed(rng, 1, 12);
            return { clue: `Write the monic quadratic whose zeroes have a sum of $${s}$ and a product of $${p}$.`, ...tex(poly([p, -s, 1])), worked: `It is $x^2 - (\\alpha + \\beta)x + \\alpha\\beta$, so the coefficient of $x$ is $-${br(s)} = ${-s}$ and the constant is $${p}$` };
        },
        function oneTerm(rng) {
            const p = signed(rng, 1, 9), q = signed(rng, 1, 9), [f, v, w] = rcFresh(rng, [['\\frac{1}{\\alpha} + \\frac{1}{\\beta}', ratio(p, q), `it is $\\frac{\\alpha + \\beta}{\\alpha\\beta} = ${ratio(p, q)}$`], ['(\\alpha + \\beta)^2', String(p * p), `$${br(p)}^2 = ${p * p}$`], ['2\\alpha + 2\\beta', String(2 * p), `$2 \\times ${br(p)} = ${2 * p}$`], ['\\alpha^2\\beta + \\alpha\\beta^2', String(p * q), `it is $\\alpha\\beta(\\alpha + \\beta)$: $${br(q)} \\times ${br(p)} = ${p * q}$`]], 'ext11 sym');
            return { clue: `$\\alpha + \\beta = ${p}$ and $\\alpha\\beta = ${q}$. Find $${f}$.`, ...tex(v), worked: `Write it with the sum and the product: ${w}` };
        },
    ],
    Medium: [
        function sumOfSquares(rng) {
            const b = signed(rng, 1, 9), c = signed(rng, 1, 9), cubic = rng() < 0.5, d = signed(rng, 1, 9);
            return { clue: `The zeroes of $${poly(cubic ? [d, c, b, 1] : [c, b, 1])}$ are ${names(cubic ? 3 : 2)}. Find $${cubic ? '\\alpha^2 + \\beta^2 + \\gamma^2' : '\\alpha^2 + \\beta^2'}$.`, ...amount(b * b - 2 * c), worked: `It is the square of the sum, less twice the ${cubic ? 'products in pairs' : 'product'}: $${br(-b)}^2 - 2 \\times ${br(c)} = ${b * b - 2 * c}$` };
        },
        function reciprocals(rng) {
            const [d, c, b] = [signed(rng, 1, 9), signed(rng, 1, 9), signed(rng, 1, 9)];
            return { clue: `$\\alpha$, $\\beta$ and $\\gamma$ are the zeroes of $${poly([d, c, b, 1])}$. Find $\\frac{1}{\\alpha} + \\frac{1}{\\beta} + \\frac{1}{\\gamma}$.`, ...tex(ratio(-c, d)), worked: `Put over one denominator: $\\frac{\\alpha\\beta + \\beta\\gamma + \\gamma\\alpha}{\\alpha\\beta\\gamma}$. The top is $${c}$ and the bottom is $${-d}$, which gives $${ratio(-c, d)}$` };
        },
        function oneZeroKnown(rng) {
            const [p, q, r] = zeroes(rng, 3, 6), c = expand(1, [p, q, r]);
            return !c[2] || !c[1] || q + r === 0 || q * r === 0 ? null : { clue: `One zero of $${poly(c)}$ is $${p}$. Use the sum and product of the zeroes to find the other two.`, ...say(`$${q}$ and $${r}$`), worked: `The sum is $${-c[2]}$, so the others add to $${-c[2] - p}$. The product is $${-c[0]}$, so they multiply to $${-c[0]} \\div ${br(p)} = ${q * r}$. They are $${q}$ and $${r}$` };
        },
        function buildCubic(rng) {
            const [s, t, p] = [signed(rng, 1, 7), signed(rng, 1, 9), signed(rng, 1, 9)];
            return { clue: `A monic cubic has zeroes with $${total(3)} = ${s}$, $\\alpha\\beta + \\beta\\gamma + \\gamma\\alpha = ${t}$ and $\\alpha\\beta\\gamma = ${p}$. Write the cubic.`, ...tex(poly([-p, t, -s, 1])), worked: `$(x - \\alpha)(x - \\beta)(x - \\gamma)$ expands to $x^3$ with alternating signs: the coefficient of $x^2$ is $-${br(s)} = ${-s}$, of $x$ is $${t}$, and the constant is ${p < 0 ? `$-${br(p)} = ${-p}$` : `$-${p}$`}` };
        },
        function shiftedProduct(rng) {
            const b = signed(rng, 1, 7), c = signed(rng, 1, 9), k = ri(rng, 1, 4), v = c - b * k + k * k;
            return { clue: `$\\alpha$ and $\\beta$ are the zeroes of $${poly([c, b, 1])}$. Find $(\\alpha + ${k})(\\beta + ${k})$.`, ...amount(v), worked: `Expand: $\\alpha\\beta + ${k === 1 ? '' : k}(\\alpha + \\beta) + ${k * k}$. This is $${c} + ${k} \\times ${br(-b)} + ${k * k} = ${v}$` };
        },
    ],
    Hard: [
        function doubleZero(rng) {
            const [p, q] = zeroes(rng, 2, 4), swap = rng() < 0.5, [d, s] = swap ? [q, p] : [p, q], c = expand(1, [d, d, s]), B = -c[2];
            return !c[1] || 2 * d + s === 0 ? null : { clue: `$${join('x^3', coef(c[2], 'x^2'), coef(c[1], 'x'), 'k')}$ has a double zero at $x = ${d}$. Find the other zero and $k$.`, ...say(`$x = ${s}$, $k = ${c[0]}$`), worked: `The zeroes are $${d}$, $${d}$ and $\\beta$, with sum $${B}$\n$\\beta = ${B} - 2 \\times ${br(d)} = ${s}$\n$k$ is the opposite of the product: $-(${d} \\times ${br(d)} \\times ${br(s)}) = ${c[0]}$` };
        },
        function oppositeZeros(rng) {
            const p = ri(rng, 1, 6), r = signed(rng, 1, 7), c = expand(1, [p, -p, r]);
            return { clue: `Two zeroes of $${join('x^3', coef(c[2], 'x^2'), 'bx', c[0])}$ are opposites. Find all three zeroes and $b$.`, ...say(`$\\pm ${p}$, $${r}$; $b = ${c[1]}$`), worked: `Call them $\\alpha$, $-\\alpha$ and $\\beta$. The sum is $\\beta = ${r}$\nProduct: $-\\alpha^2 \\times ${br(r)} = ${-c[0]}$, so $\\alpha^2 = ${p * p}$ and $\\alpha = \\pm ${p}$\n$b$ is the sum of the products in pairs, $-\\alpha^2$, so $b = ${c[1]}$` };
        },
        function arithmeticZeros(rng) {
            const m = signed(rng, 1, 4), d = ri(rng, 1, 5), z = [m - d, m, m + d], c = expand(1, z);
            return !z.every(Boolean) || !c[1] ? null : { clue: `The zeroes of $${poly(c)}$ form an arithmetic sequence. Find them.`, ...say(list(z)), worked: `Call them $m - d$, $m$ and $m + d$. The sum is $3m = ${3 * m}$, so $m = ${m}$\nThe product is $${m === 1 ? '' : m === -1 ? '-' : m}(${m * m} - d^2) = ${-c[0]}$, so $d^2 = ${d * d}$\n$d = ${d}$ gives $${z[0]}$, $${z[1]}$ and $${z[2]}$` };
        },
        function newEquation(rng) {
            const b = signed(rng, 1, 7), c = signed(rng, 1, 7), k = ri(rng, 2, 4), sq = rng() < 0.4, S = b * b - 2 * c;
            return sq ? (!S ? null : { clue: `$\\alpha$ and $\\beta$ are the zeroes of $${poly([c, b, 1])}$. Find a monic quadratic with zeroes $\\alpha^2$ and $\\beta^2$.`, ...tex(poly([c * c, -S, 1])), worked: `$\\alpha + \\beta = ${-b}$ and $\\alpha\\beta = ${c}$\nNew sum: $${br(-b)}^2 - 2 \\times ${br(c)} = ${S}$. New product: $${br(c)}^2 = ${c * c}$\nIt is $x^2 - (\\text{sum})x + \\text{product}$, which is $${poly([c * c, -S, 1])}$` }) : { clue: `$\\alpha$ and $\\beta$ are the zeroes of $${poly([c, b, 1])}$. Find a monic quadratic with zeroes $${k}\\alpha$ and $${k}\\beta$.`, ...tex(poly([k * k * c, k * b, 1])), worked: `$\\alpha + \\beta = ${-b}$ and $\\alpha\\beta = ${c}$\nNew sum: $${k} \\times ${br(-b)} = ${-k * b}$. New product: $${k}^2 \\times ${br(c)} = ${k * k * c}$\nIt is $x^2 - (\\text{sum})x + \\text{product}$, which is $${poly([k * k * c, k * b, 1])}$` };
        },
        function quarticZeros(rng) {
            const p = ri(rng, 1, 3), r = signed(rng, 1, 5), s = signed(rng, 1, 5), z = [p, -p, r, s], c = expand(1, z);
            return r === s || r + s === 0 || Math.abs(r) === p || Math.abs(s) === p || !c[1] || !c[2] ? null : { clue: `Two zeroes of $${poly(c)}$ are $${p}$ and $-${p}$. Find the other two.`, ...say(`$${Math.min(r, s)}$ and $${Math.max(r, s)}$`), worked: `The sum of all four is $${-c[3]}$, so the others add to $${r + s}$\nThe product of all four is $${c[0]}$, so they multiply to $${c[0]} \\div (-${p * p}) = ${r * s}$\nThey are $${Math.min(r, s)}$ and $${Math.max(r, s)}$` };
        },
    ],
};
