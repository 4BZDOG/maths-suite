// generators/topics/senior/ext12Long.js — Year 12 Extension 1, long questions: several parts on one situation,
// worth 3 to 5 marks, with a marking guide (generators/shared/long.js). year12.js adds them to their sub-topics.

import { rc, rcFresh, ri, round } from '../../genUtils.js';
import { n, onEdge } from '../../shared/senior.js';
import { coef, join } from '../../shared/calcTex.js';
import { gcd, ratio } from '../../shared/lineTex.js';
import { long } from '../../shared/long.js';

const M = (t) => `$${t}$`;
const v = (t) => `\\utilde{${t}}`;

// ── Proof by induction ──────────────────────────────────────────────────────────
/** 1/(p(p+a)) + 1/((p+a)(p+2a)) + … = n/(p(an+p)): the proof, the limit, and the sum of a later stretch. */
export function sumAndLimit(rng) {
    const a = ri(rng, 2, 6), p = rcFresh(rng, [1, 2, 3, 4], 'ext long telescope');
    if (gcd(a, p) > 1) return null;
    const term = (k) => `\\frac{1}{${p + a * (k - 1)} \\times ${p + a * k}}`, lin = (x, c) => `${a}${x} + ${c}`, last = `\\frac{1}{(${a}n ${p - a < 0 ? '-' : '+'} ${Math.abs(p - a)})(${lin('n', p)})}`, right = (x) => (p === 1 ? `\\frac{${x}}{${lin(x, p)}}` : `\\frac{${x}}{${p}(${lin(x, p)})}`);
    if (p === a) return null;
    const under = (x) => (p === 1 ? x : `${p}(${x})`);
    return long(`Let $S_n = ${term(1)} + ${term(2)} + \\ldots + ${last}$.`, [
        [`Prove by induction that $S_n = ${right('n')}$ for all integers $n \\ge 1$.`, null, [`For $n = 1$ both sides are $\\frac{1}{${p * (p + a)}}$`, `Assume it is true for $n = k$. Then $S_{k + 1} = ${right('k')} + \\frac{1}{(${lin('k', p)})(${lin('k', a + p)})}$`, `The top over the common bottom is $k(${lin('k', a + p)}) + ${p} = (${lin('k', p)})(k + 1)$, so $S_{k + 1} = \\frac{k + 1}{${under(lin('k', a + p))}}$, as needed`], ['Proves the case $n = 1$', 'Uses the assumption for $n = k$ in $S_{k + 1}$', 'Completes the algebra for $n = k + 1$']],
        ['Find the limit of $S_n$ as $n \\to \\infty$.', `$\\frac{1}{${a * p}}$`, [`Divide the top and the bottom by $n$: $\\frac{1}{${under(`${a} + \\frac{${p}}{n}`)}}$ approaches $\\frac{1}{${a * p}}$`], ['Finds the limit']],
        ['Find a single fraction for $S_{2n} - S_n$.', `$\\frac{n}{(${2 * a}n + ${p})(${lin('n', p)})}$`, [`$\\frac{2n}{${under(`${2 * a}n + ${p}`)}} - ${right('n')} = \\frac{n}{(${2 * a}n + ${p})(${lin('n', p)})}$`], ['Subtracts the two sums and simplifies']],
    ]);
}
/** An inductive step that works for a formula that is false. */
export function noBaseCase(rng) {
    const a = ri(rng, 1, 5), b = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1), c = ri(rng, 1, 9), t = (r) => a * (2 * r - 1) + b, sq = (x) => join(coef(a, `${x}^2`), coef(b, x));
    if (t(1) <= 0 || b - a === 0) return null;
    return long(`A student claims that $${t(1)} + ${t(2)} + ${t(3)} + \\ldots + (${join(coef(2 * a, 'n'), b - a)}) = ${sq('n')} + ${c}$ for all integers $n \\ge 1$.`, [
        ['Show that if the claim is true for $n = k$, then it is true for $n = k + 1$.', null, [`The sum to $k + 1$ terms would be $${sq('k')} + ${c} + (${join(coef(2 * a, 'k'), a + b)})$`, `$${sq('(k + 1)')} + ${c}$ expands to the same expression, so the step works`], ['Adds the next term to the assumed sum', 'Shows that it matches the formula for $k + 1$']],
        ['Explain why the claim is still false.', 'It fails for $n = 1$', [`For $n = 1$ the left side is $${t(1)}$ and the right side is $${t(1) + c}$, so there is no first case for the step to start from`], ['Shows that the case $n = 1$ fails']],
        ['Change the right side to make the claim true.', `$${sq('n')}$`, [`$${sq('n')}$ gives $${t(1)}$ when $n = 1$, and the step still works`], ['Gives a formula that passes both parts']],
    ]);
}
export function stepOfTwo(rng) {
    const d = rcFresh(rng, [5, 6, 7, 8, 9, 10, 11, 12], 'ext long step'), a = d - 1;
    return long(`Let $P(n)$ be the statement that $${a}^n + 1$ is divisible by $${d}$. A student proves $P(1)$, and proves that if $P(k)$ is true then $P(k + 2)$ is true. The student concludes that $P(n)$ is true for all $n \\ge 1$.`, [
        ['For which values of $n$ has the student proved $P(n)$?', 'Odd values only', ['Starting at $1$ and going up by $2$ reaches $1$, $3$, $5$ and so on, so only odd values are proved'], ['Says that only odd values are reached']],
        ['What else would the student have to prove to reach this conclusion?', '$P(2)$', ['$P(2)$ would start the chain $2$, $4$, $6$ and so on'], ['Names the second starting case']],
        ['Show that this can\'t be done.', null, [`$${a}^2 + 1 = ${a * a + 1}$, which leaves a remainder of $2$ when it is divided by $${d}$, so $P(2)$ is false`], ['Shows that $P(2)$ is false']],
    ]);
}

// ── Vectors ─────────────────────────────────────────────────────────────────────
export function collinearPoints(rng) {
    const [m, k] = rcFresh(rng, [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [3, 4], [3, 5], [4, 5]], 'ext long collinear'), s = k + m, mix = join(coef(k, v('a')), coef(m, v('b')));
    return long(`$OACB$ is a parallelogram with $\\overrightarrow{OA} = ${v('a')}$ and $\\overrightarrow{OB} = ${v('b')}$. The point $X$ divides $AB$ so that $AX : XB = ${m} : ${k}$. The point $D$ lies on $AC$ with $\\overrightarrow{AD} = ${ratio(m, k)}\\overrightarrow{AC}$.`, [
        [`Show that $\\overrightarrow{OX} = \\frac{1}{${s}}(${mix})$.`, null, [`$\\overrightarrow{AB} = ${v('b')} - ${v('a')}$, and $AX$ is $\\frac{${m}}{${s}}$ of it`, `$\\overrightarrow{OX} = ${v('a')} + \\frac{${m}}{${s}}(${v('b')} - ${v('a')})$, which is $\\frac{1}{${s}}(${mix})$`], ['Uses the ratio on $AB$', 'Adds the vectors from $O$ and simplifies']],
        [`Write $\\overrightarrow{OD}$ in terms of $${v('a')}$ and $${v('b')}$.`, `$${v('a')} + ${ratio(m, k)}${v('b')}$`, [`$\\overrightarrow{AC} = ${v('b')}$, so $\\overrightarrow{OD} = ${v('a')} + ${ratio(m, k)}${v('b')}$`], ['Uses the parallel side $AC$']],
        ['Show that $O$, $X$ and $D$ are collinear, and find $OX : XD$.', `$${k} : ${m}$`, [`$\\overrightarrow{OD} = \\frac{1}{${k}}(${mix})$, so $\\overrightarrow{OX} = \\frac{${k}}{${s}}\\overrightarrow{OD}$, and both start at $O$`, `$OX$ is $\\frac{${k}}{${s}}$ of $OD$, so $XD$ is $\\frac{${m}}{${s}}$ of it, and the ratio is $${k} : ${m}$`], ['Writes one vector as a multiple of the other', 'Finds the ratio']],
    ]);
}

// ── Inverse trigonometric functions and calculus ────────────────────────────────
export function constantPieces(rng) {
    const a = ri(rng, 2, 9), s = a * a;
    return long(`Let $f(x) = \\tan^{-1}\\frac{x}{${a}} + \\tan^{-1}\\frac{${a}}{x}$ for $x \\ne 0$.`, [
        ['Show that $f\'(x) = 0$ for all $x \\ne 0$.', null, [`The first term has derivative $\\frac{${a}}{${s} + x^2}$`, `The second has derivative $-\\frac{${a}}{x^2} \\div \\left(1 + \\frac{${s}}{x^2}\\right)$, which is $-\\frac{${a}}{x^2 + ${s}}$, so they add to $0$`], ['Differentiates the first term', 'Differentiates the second term with the chain rule, and adds']],
        ['Find the value of $f(x)$ for $x > 0$.', '$\\frac{\\pi}{2}$', [`$f$ is constant for $x > 0$, and $f(${a}) = 2\\tan^{-1} 1$, which is $\\frac{\\pi}{2}$`], ['Uses one positive value of $x$']],
        ['Find the value of $f(x)$ for $x < 0$, and explain why it can be different.', '$-\\frac{\\pi}{2}$', [`$f(-${a}) = 2\\tan^{-1}(-1)$, which is $-\\frac{\\pi}{2}$`, '$f$ is not defined at $x = 0$, so its graph is in two separate pieces, and a zero derivative makes each piece constant on its own'], ['Uses one negative value of $x$', 'Explains that the domain is in two pieces']],
    ]);
}

// ── Differential equations ──────────────────────────────────────────────────────
const COOLING = [['A cup of tea', 'a room', 84, 96, 18, 24], ['A cake', 'a kitchen', 120, 180, 20, 26], ['A metal bar', 'a workshop', 150, 300, 15, 25], ['A bowl of soup', 'a café', 76, 90, 18, 24], ['A glass dish', 'a laboratory', 100, 220, 18, 22], ['A hot pie', 'a bakery', 90, 140, 20, 28]];
export function coolingLaw(rng) {
    const [what, where, lo, hi, r0, r1] = rcFresh(rng, COOLING, 'ext long cool'), A = ri(rng, r0, r1), [p, q] = rc(rng, [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5]]), t1 = rc(rng, [4, 5, 6, 8, 10]), Bs = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i - A).filter(b => b % q === 0), B = rc(rng, Bs), T1 = A + B * p / q, k = Math.log(q / p) / t1, T2 = A + 5 * ri(rng, 1, Math.floor(B / 15)), t = Math.log(B / (T2 - A)) / k, ln = (x, y) => (/^\d+$/.test(ratio(x, y)) ? `\\ln ${ratio(x, y)}` : `\\ln${ratio(x, y)}`);
    if (T2 >= T1 || onEdge(t, 0) || t < t1 + 2 || B / (T2 - A) > 12) return null;
    return long(`${what} at $${A + B}$°C is left in ${where} at $${A}$°C. Its temperature $T$°C after $t$ minutes satisfies $\\frac{dT}{dt} = -k(T - ${A})$. After $${t1}$ minutes it is at $${T1}$°C.`, [
        [`Show that $T = ${A} + Be^{-kt}$ satisfies the differential equation.`, null, [`$\\frac{dT}{dt} = -kBe^{-kt}$, and $Be^{-kt} = T - ${A}$, so $\\frac{dT}{dt} = -k(T - ${A})$`], ['Differentiates and substitutes']],
        ['Find $B$ and the exact value of $k$.', `$B = ${B}$, $k = \\frac{1}{${t1}}${ln(q, p)}$`, [`At $t = 0$, $${A} + B = ${A + B}$, so $B = ${B}$`, `$${B}e^{-${t1}k} = ${T1 - A}$, so $e^{${t1}k} = ${ratio(q, p)}$ and $k = \\frac{1}{${t1}}${ln(q, p)}$`], ['Finds $B$', 'Finds $k$ with logarithms']],
        [`After how many minutes does it reach $${T2}$°C, to the nearest minute?`, M(Math.round(t)), [`$e^{kt} = ${ratio(B, T2 - A)}$, so $t = \\frac{1}{k}${ln(B, T2 - A)}$, which is about ${M(Math.round(t))}`], ['Solves for $t$']],
        ['What happens to $T$ as $t \\to \\infty$? Explain this in the situation.', `It approaches $${A}$°C`, [`$e^{-kt}$ approaches $0$, so $T$ approaches $${A}$°C, the temperature around it`], ['Gives the limit and what it means']],
    ]);
}

// ── Sample proportions ──────────────────────────────────────────────────────────
const POLLS = [['voters', 'support a new park'], ['students', 'walk to school'], ['customers', 'pay with a phone'], ['seeds', 'germinate'], ['drivers', 'own an electric car'], ['households', 'have solar panels'], ['phones', 'need a repair in the first year']];
const SPREADS = [[0.2, 400, 0.02], [0.5, 100, 0.05], [0.1, 900, 0.01], [0.5, 400, 0.025], [0.2, 100, 0.04], [0.8, 100, 0.04], [0.9, 100, 0.03], [0.1, 100, 0.03], [0.5, 2500, 0.01], [0.4, 600, 0.02], [0.6, 150, 0.04], [0.2, 1600, 0.01], [0.6, 600, 0.02]];
export function sampleClaim(rng) {
    const [who, what] = rcFresh(rng, POLLS, 'ext long poll'), [p, N, s] = rc(rng, SPREADS), [z, tail] = rc(rng, [[1, 16], [2, 2.5]]), up = rng() < 0.5, x = round(p + (up ? z : -z) * s, 4);
    return long(`It is claimed that $${round(100 * p, 2)}\\%$ of ${who} ${what}. A random sample of ${n(N)} ${who} is taken, and $\\hat{p}$ is the proportion in the sample.`, [
        ['If the claim is true, find the mean and standard deviation of $\\hat{p}$.', `$${p}$ and $${s}$`, [`The mean is $p = ${p}$`, `The standard deviation is $\\sqrt{\\frac{${p} \\times ${round(1 - p, 2)}}{${N}}} = ${s}$`], ['Gives the mean', 'Finds the standard deviation']],
        ['Explain why $\\hat{p}$ is approximately normal.', 'The sample is large', [`$np = ${round(N * p, 2)}$ and $n(1 - p) = ${round(N * (1 - p), 2)}$ are both large`], ['Refers to the size of $np$ and $n(1 - p)$']],
        [`In the sample, $\\hat{p} = ${x}$. About what percentage of samples would be this ${up ? 'high or higher' : 'low or lower'}? What does this suggest about the claim?`, `About $${tail}\\%$`, [`$z = \\frac{${x} - ${p}}{${s}} = ${up ? z : -z}$, so the tail is $(100 - ${z === 1 ? 68 : 95}) \\div 2 = ${tail}$ percent`, z === 1 ? 'This is not unusual, so the sample gives little reason to doubt the claim' : 'This would be unusual, so the sample gives some reason to doubt the claim'], ['Finds the percentage in the tail', 'Links how unusual it is to the claim']],
    ]);
}
