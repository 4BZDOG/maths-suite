// generators/topics/algebra/quadratics.js — solving quadratic equations by factorising (MA5-EQU-P-02), for Algebra:
// quadratic-solve. Easy takes a square root or uses factors that are given. Medium factorises x² + bx + c, with
// solutions of either sign. Hard tidies the equation up first, factorises ax² + bx + c, or builds the equation.
// The two solutions are always written from the smaller to the larger.

import { gcd, rc, ri } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { fracTex } from '../../shared/answers.js';
import { nonZero } from '../../shared/number.js';
import { signed, tex, times } from '../../shared/expressions.js';

const attempt = firstOf(200);
const BOTH = ['Solve:', 'Solve for $x$:', 'Find both solutions:', 'Find both values of $x$:', 'Solve this quadratic equation:'];
const FACTORS = [...BOTH, 'Solve by factorising:', 'Factorise, then solve:'];
const ask = (rng, body, leads = FACTORS) => `${rc(rng, leads)}\n$${body}$`;
const quad = (a, b, c) => ({ 'x^2': a, x: b, '': c });
/** The factor that is zero at p/q: x − 3, x, 2x + 1. */
const factor = (p, q = 1) => ({ x: q, '': -p });
const br = (p, q = 1) => (p ? `(${tex(factor(p, q))})` : tex(factor(0, q)));
/** (x + 3)(x − 5), with a factor of x in front. */
const factored = (r, s) => (r === 0 ? br(r) + br(s) : s === 0 ? br(s) + br(r) : br(r) + br(s));

const plusMinus = (n) => ({ answer: `±${n}`, answerDisplay: `$x = \\pm ${n}$` });
const plain = (p, q = 1) => (q === 1 ? String(p) : `${p}/${q}`);
/** Both solutions, each a number or [numerator, denominator]. */
function pair(...roots) {
    const [r, s] = roots.map(n => [n].flat()).sort((m, n) => m[0] / (m[1] || 1) - n[0] / (n[1] || 1));
    return { answer: `x=${plain(...r)},${plain(...s)}`, answerDisplay: `$x = ${fracTex(r[0], r[1] || 1)}$ or $x = ${fracTex(s[0], s[1] || 1)}$` };
}
const so = (...roots) => `so ${pair(...roots).answerDisplay}`;
const rootOf = (n) => `$x = \\pm\\sqrt{${n * n}} = \\pm ${n}$`;
/** Which two numbers factorise x² − (r + s)x + rs. */
const numbers = (r, s) => `$${-r}$ and $${-s}$ multiply to $${r * s}$ and add to $${-r - s}$`;
/** Two whole-number solutions that are neither equal nor opposite. */
function mixed(rng, lo = -9, hi = 9) {
    const r = nonZero(rng, lo, hi), s = nonZero(rng, lo, hi);
    return r === s || r === -s ? null : [r, s];
}

const kinds = {
    Easy: [
        function squareIs(rng) {
            const n = ri(rng, 2, 15);
            return { clue: ask(rng, `x^2 = ${n * n}`, BOTH), ...plusMinus(n), worked: `Take the square root of both sides: ${rootOf(n)}` };
        },
        function squareAnd(rng) {
            const n = ri(rng, 2, 12), k = nonZero(rng, -12, 15), m = n * n + k;
            return m >= 0 ? {
                clue: ask(rng, `x^2 ${signed(k)} = ${m}`, BOTH), ...plusMinus(n),
                worked: `${k > 0 ? `Subtract $${k}$ from` : `Add $${-k}$ to`} both sides: $x^2 = ${n * n}$, so ${rootOf(n)}`,
            } : null;
        },
        function manySquares(rng) {
            const n = ri(rng, 2, 10), a = ri(rng, 2, 6);
            return { clue: ask(rng, `${a}x^2 = ${a * n * n}`, BOTH), ...plusMinus(n), worked: `Divide both sides by $${a}$: $x^2 = ${n * n}$, so ${rootOf(n)}` };
        },
        function givenFactors(rng) {
            const m = mixed(rng);
            if (!m) return null;
            const [r, s] = m;
            return { clue: ask(rng, `${factored(r, s)} = 0`, BOTH), ...pair(r, s), worked: `One factor is zero: $${tex(factor(r))} = 0$ or $${tex(factor(s))} = 0$, ${so(r, s)}` };
        },
        function takenOut(rng) {
            const r = nonZero(rng, -12, 12);
            return { clue: ask(rng, `${factored(0, r)} = 0`, BOTH), ...pair(0, r), worked: `One factor is zero: $x = 0$ or $${tex(factor(r))} = 0$, ${so(0, r)}` };
        },
        function squareInWords(rng) {
            const n = ri(rng, 3, 15), k = ri(rng, 1, 20), more = rng() < 0.6;
            return {
                clue: more ? `Think of a number $x$, square it and add $${k}$. The answer is $${n * n + k}$. ${rc(rng, ['What are the two possible numbers?', 'Find both values of $x$.'])}` : `The square of a number $x$ is $${n * n}$. ${rc(rng, ['What are the two possible numbers?', 'Find both values of $x$.'])}`,
                ...plusMinus(n), worked: `${more ? `$x^2 + ${k} = ${n * n + k}$, so $x^2 = ${n * n}$` : `$x^2 = ${n * n}$`} and ${rootOf(n)}`,
            };
        },
    ],
    Medium: [
        function monic(rng) {
            const m = mixed(rng);
            if (!m) return null;
            const [r, s] = m;
            return { clue: ask(rng, `${tex(quad(1, -r - s, r * s))} = 0`), ...pair(r, s), worked: `${numbers(r, s)}, so $${factored(r, s)} = 0$, ${so(r, s)}` };
        },
        function commonLetter(rng) {
            const r = nonZero(rng, -12, 12), across = rng() < 0.4;
            return {
                clue: ask(rng, across ? `x^2 = ${tex({ x: r })}` : `${tex(quad(1, -r, 0))} = 0`, across ? BOTH : FACTORS), ...pair(0, r),
                worked: `${across ? `$${tex(quad(1, -r, 0))} = 0$, so ` : ''}$${factored(0, r)} = 0$, ${so(0, r)}`,
            };
        },
        function perfectSquare(rng) {
            const r = nonZero(rng, -9, 9);
            return {
                clue: ask(rng, `${tex(quad(1, -2 * r, r * r))} = 0`, ['Solve:', 'Solve for $x$:', 'Solve by factorising:', 'Factorise, then solve:']), answer: `x=${r}`, answerDisplay: `$x = ${r}$`,
                worked: `$${br(r)}^2 = 0$, so $x = ${r}$ is the only solution`,
            };
        },
        function squaredBracket(rng) {
            const a = nonZero(rng, -9, 9), n = ri(rng, 2, 9);
            return {
                clue: ask(rng, `${br(-a)}^2 = ${n * n}`, BOTH), ...pair(-a - n, -a + n),
                worked: `$${tex(factor(-a))} = \\pm ${n}$, so $x = ${-a} + ${n} = ${-a + n}$ or $x = ${-a} - ${n} = ${-a - n}$`,
            };
        },
        function otherNumber(rng) {
            const m = mixed(rng);
            if (!m) return null;
            const [r, s] = m;
            return {
                clue: `One solution of $${tex(quad(1, -r - s, r * s))} = 0$ is $x = ${r}$. ${rc(rng, ['Find the other solution.', 'What is the other solution?'])}`, answer: `x=${s}`, answerDisplay: `$x = ${s}$`,
                worked: `$${br(r)}$ is a factor, and $${tex(quad(1, -r - s, r * s))} = ${factored(r, s)}$, so the other solution is $x = ${s}$`,
            };
        },
    ],
    Hard: [
        function commonFactor(rng) {
            const m = mixed(rng, -8, 8), k = ri(rng, 2, 5);
            if (!m) return null;
            const [r, s] = m;
            return {
                clue: ask(rng, `${tex(quad(k, -k * (r + s), k * r * s))} = 0`), ...pair(r, s),
                worked: `Divide every term by $${k}$: $${tex(quad(1, -r - s, r * s))} = 0$, so $${factored(r, s)} = 0$, ${so(r, s)}`,
            };
        },
        function leadingNumber(rng) {
            const q = ri(rng, 2, 5), p = nonZero(rng, -7, 7), s = nonZero(rng, -6, 6);
            if (gcd(Math.abs(p), q) !== 1) return null;
            const E = times(factor(p, q), factor(s)), mid = [-q * s, -p];
            return {
                clue: ask(rng, `${tex(E)} = 0`), ...pair([p, q], s),
                worked: `Split the middle term: $${tex({ 'x^2': q, x: mid[0] })} ${mid[1] < 0 ? '-' : '+'} ${Math.abs(mid[1]) === 1 ? '' : Math.abs(mid[1])}x ${signed(p * s)} = 0$, so $${br(p, q)}${br(s)} = 0$, ${so([p, q], s)}`,
            };
        },
        function gathered(rng) {
            const m = mixed(rng);
            if (!m) return null;
            const [r, s] = m, b = r + s, c = -r * s, form = ri(rng, 0, 2), e = nonZero(rng, -6, 6), d = nonZero(rng, -9, 9);
            if (form === 2 && (e === b || d === -c || b - e === 0)) return null;
            const body = form === 0 ? `x^2 = ${tex({ x: b, '': c })}` : form === 1 ? `${tex({ 'x^2': 1, x: -b })} = ${c}` : `${tex(quad(1, -b + e, -c + d))} = ${tex({ x: e, '': d })}`;
            return { clue: ask(rng, body, [...BOTH, 'Rearrange, then solve:']), ...pair(r, s), worked: `Bring every term to one side: $${tex(quad(1, -b, -c))} = 0$, so $${factored(r, s)} = 0$, ${so(r, s)}` };
        },
        function bracketsFirst(rng) {
            const m = mixed(rng), a = ri(rng, 0, 6), b = nonZero(rng, -8, 8);
            if (!m || a === b) return null;
            // (x + a)(x + b) = k has the solutions r and s
            const [r, s] = m, k = a * b - r * s;
            if (a + b !== -r - s || !k || Math.abs(k) > 60) return null;
            return {
                clue: ask(rng, `${factored(-a, -b)} = ${k}`, [...BOTH, 'Expand, then solve:']), ...pair(r, s),
                worked: `Expand and bring every term to one side: $${tex(quad(1, a + b, r * s))} = 0$, so $${factored(r, s)} = 0$, ${so(r, s)}`,
            };
        },
        function underneath(rng) {
            const m = mixed(rng);
            if (!m) return null;
            const [r, s] = m, b = -r - s, c = -r * s;
            return {
                clue: ask(rng, `${tex({ x: 1, '': b })} = ${c < 0 ? '-' : ''}\\dfrac{${Math.abs(c)}}{x}`, BOTH), ...pair(r, s),
                worked: `Multiply both sides by $x$: $${tex(quad(1, b, 0))} = ${c}$, so $${tex(quad(1, b, -c))} = 0$ and $${factored(r, s)} = 0$, ${so(r, s)}`,
            };
        },
        function missingNumber(rng) {
            const m = mixed(rng), end = rng() < 0.5;
            if (!m) return null;
            const [r, s] = m, k = end ? r * s : -r - s;
            return {
                clue: `One solution of $${end ? `${tex(quad(1, -r - s, 0))} + k` : `x^2 + kx ${signed(r * s)}`} = 0$ is $x = ${r}$. Find $k$ and the other solution.`,
                answer: `k=${k},x=${s}`, answerDisplay: `$k = ${k}$ and $x = ${s}$`,
                worked: `Put $x = ${r}$ in: $${end ? `${r * r} ${signed((-r - s) * r)} + k = 0$` : `${r * r} ${r < 0 ? '-' : '+'} ${Math.abs(r) === 1 ? '' : Math.abs(r)}k ${signed(r * s)} = 0$`}, so $k = ${k}$. Then $${factored(r, s)} = 0$, so the other solution is $x = ${s}$`,
            };
        },
        function numberStory(rng) {
            const m = mixed(rng, -12, 12);
            if (!m) return null;
            const [r, s] = m, b = r + s, c = -r * s;
            if (b < 2 || c < 4 || c > 99) return null;
            const many = b === 2 ? 'twice the number' : `$${b}$ times the number`;
            return {
                clue: `The square of a number $x$ is $${c}$ more than ${many}. ${rc(rng, ['Find both possible values of $x$.', 'Write a quadratic equation and find the two possible numbers.'])}`, ...pair(r, s),
                worked: `$x^2 = ${b}x + ${c}$, so $${tex(quad(1, -b, -c))} = 0$ and $${factored(r, s)} = 0$, ${so(r, s)}`,
            };
        },
        function neighbours(rng) {
            const n = ri(rng, 3, 14), gap = rc(rng, [1, 1, 2, 2, 3]), P = n * (n + gap);
            const what = gap === 1 ? 'consecutive integers' : gap === 2 ? (n % 2 ? 'consecutive odd integers' : 'consecutive even integers') : `integers that differ by $${gap}$`;
            return {
                clue: `The product of two ${what} is $${P}$. ${rc(rng, ['Let $x$ be the smaller integer. Find both possible values of $x$.', 'Find the two possible values of the smaller integer, $x$.'])}`, ...pair(-n - gap, n),
                worked: `$x(x + ${gap}) = ${P}$, so $${tex(quad(1, gap, -P))} = 0$ and $${factored(-n - gap, n)} = 0$, ${so(-n - gap, n)}`,
            };
        },
    ],
};
export function quadraticSolve(rng, diff) {
    const make = rc(rng, kinds[diff] || kinds.Medium);
    return attempt(() => make(rng));
}
