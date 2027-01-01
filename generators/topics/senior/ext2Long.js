// generators/topics/senior/ext2Long.js — Extension 2, long questions: several parts that build on each other,
// worth 4 or 5 marks, with a marking guide (generators/shared/long.js). year12.js adds them to their sub-topics.

import { rc, rcFresh, ri } from '../../genUtils.js';
import { coef, join, piTex, surd } from '../../shared/calcTex.js';
import { ratio } from '../../shared/lineTex.js';
import { long } from '../../shared/long.js';
import { dotOf } from '../../../core/vectors.js';
import { sketch } from './ext2Complex.js';

const u = (t) => `\\utilde{${t}}`;
const ijk = (v) => join(v.map((x, i) => coef(x, u('ijk'[i]))));
const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);

// ── Proof ───────────────────────────────────────────────────────────────────────
// [m, the smallest n with n² a multiple of m and n not]
const SQUARES = [[4, 2], [8, 4], [9, 3], [12, 6], [16, 4], [18, 6], [20, 10], [25, 5], [27, 9], [32, 8]];
export function statementAndConverse(rng) {
    const [m, c] = rcFresh(rng, SQUARES, 'ext2 long statement');
    return long(`Consider this statement about an integer $n$: "If $n^2$ is a multiple of $${m}$, then $n$ is a multiple of $${m}$."`, [
        ['Write its contrapositive.', `If $n$ is not a multiple of $${m}$, then $n^2$ is not a multiple of $${m}$`, ['Negate both parts and swap them'], ['Writes the contrapositive']],
        ['Write its converse, and prove that the converse is true.', `If $n$ is a multiple of $${m}$, then $n^2$ is a multiple of $${m}$`, ['Swap the two parts', `If $n = ${m}k$, then $n^2 = ${m}(${m}k^2)$, which is a multiple of $${m}$`], ['Writes the converse', 'Proves it']],
        ['Is the statement itself true? Justify your answer.', 'No', [`$n = ${c}$ is a counterexample: $${c}^2 = ${c * c}$ is a multiple of $${m}$, but $${c}$ is not`], ['Gives a counterexample']],
    ]);
}
// [the statement in symbols, in words, its negation in symbols, whether it is true, why]
const QUANTIFIED = [
    ['\\forall x \\in \\mathbb{R}, \\exists y \\in \\mathbb{R}, x + y = 0', 'Every real number has another real number that adds to it to make $0$', '\\exists x \\in \\mathbb{R}, \\forall y \\in \\mathbb{R}, x + y \\ne 0', true, 'For any $x$, choose $y = -x$'],
    ['\\exists y \\in \\mathbb{R}, \\forall x \\in \\mathbb{R}, x + y = 0', 'There is one real number that makes $0$ when it is added to any real number', '\\forall y \\in \\mathbb{R}, \\exists x \\in \\mathbb{R}, x + y \\ne 0', false, 'For any $y$, the choice $x = 1 - y$ gives $x + y = 1$'],
    ['\\forall n \\in \\mathbb{Z}, \\exists m \\in \\mathbb{Z}, m > n', 'For every integer there is a larger integer', '\\exists n \\in \\mathbb{Z}, \\forall m \\in \\mathbb{Z}, m \\le n', true, 'For any $n$, choose $m = n + 1$'],
    ['\\exists m \\in \\mathbb{Z}, \\forall n \\in \\mathbb{Z}, m > n', 'There is an integer that is larger than every integer', '\\forall m \\in \\mathbb{Z}, \\exists n \\in \\mathbb{Z}, m \\le n', false, 'For any $m$, the choice $n = m$ gives $m \\le n$'],
    ['\\forall x \\in \\mathbb{R}, \\exists y \\in \\mathbb{R}, xy = 1', 'Every real number has a real number that multiplies it to make $1$', '\\exists x \\in \\mathbb{R}, \\forall y \\in \\mathbb{R}, xy \\ne 1', false, '$x = 0$ gives $xy = 0$ for every $y$'],
    ['\\exists x \\in \\mathbb{R}, \\forall y \\in \\mathbb{R}, xy = x', 'There is a real number that stays the same when it is multiplied by any real number', '\\forall x \\in \\mathbb{R}, \\exists y \\in \\mathbb{R}, xy \\ne x', true, 'Choose $x = 0$. Then $xy = 0$ for every $y$, which is $x$'],
    ['\\forall x \\in \\mathbb{R}, \\exists y \\in \\mathbb{R}, y^2 = x', 'Every real number is the square of a real number', '\\exists x \\in \\mathbb{R}, \\forall y \\in \\mathbb{R}, y^2 \\ne x', false, '$x = -1$ is not the square of any real number'],
];
export function quantified(rng) {
    const [s, words, not, yes, why] = rcFresh(rng, QUANTIFIED, 'ext2 long quantified');
    return long(`Consider the statement $${s}$.`, [
        ['Write the statement in words.', words, ['Read $\\forall$ as "for all" and $\\exists$ as "there exists", in the order they are written'], ['Writes the statement with the quantifiers in order']],
        ['Write its negation in symbols.', `$${not}$`, ['Each $\\forall$ becomes $\\exists$, each $\\exists$ becomes $\\forall$, and the last part is negated'], ['Changes both quantifiers and the last part']],
        ['Is the statement true or false? Prove your answer.', yes ? 'True' : 'False', [yes ? 'It is true' : 'It is false, because its negation is true', why], ['Decides correctly', 'Gives a proof']],
    ]);
}
export function irrationalPair(rng) {
    const p = rcFresh(rng, [2, 3, 5, 7, 11, 13], 'ext2 long root'), a = ri(rng, 1, 9), b = ri(rng, 2, 9);
    return long(`You may use this fact: if $${p}$ divides $n^2$, then $${p}$ divides $n$.`, [
        [`Prove by contradiction that $\\sqrt{${p}}$ is irrational.`, null, [`Suppose that $\\sqrt{${p}} = \\frac{m}{n}$, where $m$ and $n$ are integers with no common factor`, `Then $m^2 = ${p}n^2$, so $${p}$ divides $m$. Let $m = ${p}k$`, `Then $n^2 = ${p}k^2$, so $${p}$ divides $n$ as well, which contradicts "no common factor"`], ['Sets up the contradiction', `Shows that $${p}$ divides $m$`, `Shows that $${p}$ divides $n$, and states the contradiction`]],
        [`Hence prove that $${a} + ${b}\\sqrt{${p}}$ is irrational.`, null, [`Suppose that $${a} + ${b}\\sqrt{${p}} = r$, where $r$ is rational. Then $\\sqrt{${p}} = \\frac{r - ${a}}{${b}}$`, 'The right side is rational, which contradicts the first part'], ['Assumes it is rational and isolates the root', 'States the contradiction']],
    ]);
}
export function leastByMeans(rng) {
    const k = ri(rng, 2, 9), a = ri(rng, 1, 9), s = k * k;
    return long('Let $p$ and $q$ be positive real numbers.', [
        ['Prove that $\\frac{p + q}{2} \\ge \\sqrt{pq}$.', null, ['$(\\sqrt{p} - \\sqrt{q})^2 \\ge 0$, so $p + q - 2\\sqrt{pq} \\ge 0$, which gives the result'], ['Starts from a square and expands it']],
        [`Hence show that $x + \\frac{${s}}{x} \\ge ${2 * k}$ for $x > 0$, and find when they are equal.`, `Equal when $x = ${k}$`, [`With $p = x$ and $q = \\frac{${s}}{x}$, $pq = ${s}$, so $x + \\frac{${s}}{x} \\ge 2\\sqrt{${s}}$, which is $${2 * k}$`, `They are equal when $x = \\frac{${s}}{x}$, so $x = ${k}$`], ['Chooses $p$ and $q$', 'Finds the case of equality']],
        [`Hence find the least value of $\\frac{x^2 + ${coef(a, 'x')} + ${s}}{x}$ for $x > 0$.`, `$${2 * k + a}$`, [`The fraction is $x + \\frac{${s}}{x} + ${a}$`, `Its least value is $${2 * k} + ${a} = ${2 * k + a}$`], ['Divides each term by $x$', 'Uses the second part']],
    ]);
}

// ── Vectors ─────────────────────────────────────────────────────────────────────
export function closestToOrigin(rng) {
    const d = [signed(rng, 1, 3), signed(rng, 1, 3), signed(rng, 1, 3)], P = [signed(rng, 1, 5), signed(rng, 1, 5), 0], z = -(P[0] * d[0] + P[1] * d[1]) / d[2], t = signed(rng, 1, 3);
    if (!Number.isInteger(z) || !z || Math.abs(z) > 6) return null;
    P[2] = z; const A = P.map((x, i) => x - t * d[i]), D = dotOf(d, d), B = 2 * dotOf(A, d), C = dotOf(A, A), q = join(coef(D, '\\lambda^2'), coef(B, '\\lambda'), C), dist = surd(1, dotOf(P, P));
    if (A.some(x => !x)) return null;
    return long(`The line $\\ell$ has equation $${u('r')} = ${ijk(A)} + \\lambda(${ijk(d)})$.`, [
        [`Show that $|${u('r')}|^2 = ${q}$.`, null, [`$|${u('r')}|^2 = ${C} + 2\\lambda(${B / 2}) + ${D}\\lambda^2$, from $|${u('a')}|^2 = ${C}$, $${u('a')} \\cdot ${u('d')} = ${B / 2}$ and $|${u('d')}|^2 = ${D}$`], ['Expands the dot product']],
        ['Hence find the point $P$ on $\\ell$ that is closest to the origin.', `$(${P.join(', ')})$`, [`The quadratic is least at $\\lambda = -\\frac{${B}}{2 \\times ${D}} = ${t}$`, `This gives $P(${P.join(', ')})$`], ['Finds the value of the parameter', 'Finds the point']],
        ['Show that $OP$ is perpendicular to $\\ell$.', null, [`The direction of $OP$ is $${ijk(P)}$: $${P.map((x, i) => `${x < 0 && i ? `(${x})` : x} \\times ${d[i] < 0 ? `(${d[i]})` : d[i]}`).join(' + ')} = 0$, so the dot product with the direction of $\\ell$ is $0$`], ['Shows that the dot product is zero']],
        [`For which values of $R$ does the sphere $|${u('r')}| = R$ meet $\\ell$ in two points?`, `$R > ${dist}$`, [`The least distance is $OP = ${dist}$, so the sphere cuts the line twice when $R > ${dist}$`], ['Compares the radius with the least distance']],
    ]);
}

// ── Complex numbers ─────────────────────────────────────────────────────────────
export function rootsOfOne(rng) {
    const k = rcFresh(rng, [5, 7, 9, 3, 11], 'ext2 long roots'), m = (k - 1) / 2, cosines = Array.from({ length: m }, (_, i) => `\\cos\\frac{${2 * (i + 1)}\\pi}{${k}}`), sum = m > 3 ? `${cosines[0]} + ${cosines[1]} + \\ldots + ${cosines.at(-1)}` : cosines.join(' + ');
    const dots = k > 3 ? '1 + \\omega + \\omega^2 + \\ldots + ' + `\\omega^{${k - 1}}` : '1 + \\omega + \\omega^2', product = k > 3 ? `(1 - \\omega)(1 - \\omega^2) \\ldots (1 - \\omega^{${k - 1}})` : '(1 - \\omega)(1 - \\omega^2)';
    return long(`Let $\\omega = \\cos\\frac{2\\pi}{${k}} + i\\sin\\frac{2\\pi}{${k}}$.`, [
        [`Show that $${dots} = 0$.`, null, [`By de Moivre's theorem $\\omega^{${k}} = 1$, so $(\\omega - 1)(${dots}) = 0$, and $\\omega \\ne 1$`], [`Uses $\\omega^{${k}} = 1$ and $\\omega \\ne 1$`]],
        [`Hence show that $${sum} = -\\frac{1}{2}$.`, null, [`The powers of $\\omega$ other than $1$ come in conjugate pairs, and each pair adds to $2\\cos\\frac{2r\\pi}{${k}}$`, `So $1 + 2\\left(${sum}\\right) = 0$, which gives the result`], ['Pairs the conjugate roots', 'Completes the sum']],
        [`Show that $${product} = ${k}$.`, null, [`$z^{${k - 1}} + ${k > 3 ? '\\ldots + ' : ''}z + 1 = (z - \\omega)(z - \\omega^2)${k > 3 ? ` \\ldots (z - \\omega^{${k - 1}})` : ''}$`.replace('z^{2}', 'z^2'), `Let $z = 1$: each of the $${k}$ terms on the left is $1$, so the product is $${k}$`], ['Factorises with the roots', 'Substitutes $z = 1$']],
    ]);
}
export function furthestOnCircle(rng) {
    const [a, b, c] = rcFresh(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]], 'ext2 long circle'), r = ri(rng, 1, c - 2), sa = ratio(r, c);
    if (r >= Math.min(a, b) && rng() < 0.7) return null;
    return long(`The complex number $z$ satisfies $|z - (${a} + ${b}i)| = ${r}$.`, [
        ['Describe the curve that $z$ lies on.', `A circle, centre $${a} + ${b}i$, radius $${r}$`, [`$z$ is always $${r}$ from $${a} + ${b}i$, so it lies on a circle`], ['Gives the centre and the radius']],
        ['Find the greatest and least values of $|z|$.', `$${c + r}$ and $${c - r}$`, [`The centre is $\\sqrt{${a}^2 + ${b}^2} = ${c}$ from the origin`, `The line from $O$ through the centre meets the circle at $${c} + ${r} = ${c + r}$ and $${c} - ${r} = ${c - r}$`], ['Finds the distance to the centre', 'Adds and subtracts the radius']],
        [`Show that the greatest value of $\\operatorname{Arg}(z)$ is $\\tan^{-1}${ratio(b, a)} + \\sin^{-1}${sa}$.`, null, [`The centre has argument $\\tan^{-1}${ratio(b, a)}$`, `The argument is greatest where a line from $O$ is a tangent. The radius there is perpendicular to it, so the extra angle $\\theta$ has $\\sin\\theta = ${sa}$`], ['Finds the argument of the centre', 'Uses the right angle at the tangent']],
    ], Math.max(a, b) + r < 10 ? { answerDiagram: sketch(Math.max(a, b) + r + 1, { loci: [{ mod: [a, b], op: '=', r }] }) } : {});
}

// ── Integration ─────────────────────────────────────────────────────────────────
/** ∫₁ᵉ (ln x)ⁿ and ∫₀¹ xⁿeˣ: I_n = e − nI_{n−1}, as [coefficient of e, number]. */
const ladder = (k) => (k === 0 ? [1, -1] : ladder(k - 1).map((x, i) => (i ? 0 : 1) - k * x));
const eTex = ([p, q]) => (p > 0 ? join(coef(p, 'e'), q) : join(q, coef(p, 'e')));
export function reductionLadder(rng) {
    const kind = rcFresh(rng, ['power', 'log', 'sine', 'tan'], 'ext2 long ladder');
    if (kind === 'power' || kind === 'log') {
        const k = ri(rng, 2, 4), log = kind === 'log', steps = Array.from({ length: k }, (_, i) => `$I_{${i + 1}} = e - ${i + 1 === 1 ? '' : `${i + 1}(`}${i ? eTex(ladder(i)) : '(e - 1)'}${i ? ')' : ''} = ${eTex(ladder(i + 1))}$`);
        return long(`Let $I_n = ${log ? '\\int_1^e (\\ln x)^n\\,dx' : '\\int_0^1 x^n e^x\\,dx'}$ for integers $n \\ge 0$.`, [
            ['Show that $I_n = e - nI_{n - 1}$ for $n \\ge 1$.', null, log ? ['By parts with $u = (\\ln x)^n$ and $v = x$: $I_n = \\left[x(\\ln x)^n\\right]_1^e - \\int_1^e n(\\ln x)^{n - 1}\\,dx$', 'The bracket is $e - 0$, so $I_n = e - nI_{n - 1}$'] : ['By parts with $u = x^n$ and $v = e^x$: $I_n = \\left[x^n e^x\\right]_0^1 - \\int_0^1 nx^{n - 1}e^x\\,dx$', 'The bracket is $e - 0$, so $I_n = e - nI_{n - 1}$'], ['Integrates by parts', 'Evaluates the bracket']],
            ['Find $I_0$.', '$e - 1$', [log ? '$I_0 = \\int_1^e 1\\,dx$, which is $e - 1$' : '$I_0 = \\int_0^1 e^x\\,dx$, which is $e - 1$'], ['Finds the first value']],
            [`Hence find the exact value of $${log ? `\\int_1^e (\\ln x)^${k}\\,dx` : `\\int_0^1 x^${k} e^x\\,dx`}$.`, `$${eTex(ladder(k))}$`, [steps.slice(0, -1).join(', then ') || steps[0], steps.at(-1)], ['Uses the relation more than once', 'Finds the exact value']],
        ]);
    }
    if (kind === 'sine') {
        const k = ri(rng, 4, 7), even = k % 2 === 0, tops = [], bottoms = []; for (let i = k; i > 1; i -= 2) { tops.push(i - 1); bottoms.push(i); }
        const p = tops.reduce((x, y) => x * y, 1), q = bottoms.reduce((x, y) => x * y, 1), val = even ? piTex(p, 2 * q) : ratio(p, q), chain = tops.map((t, i) => `\\frac{${t}}{${bottoms[i]}}`).join(' \\times '), f = rng() < 0.5 ? 'sin' : 'cos', g = f === 'sin' ? 'cos' : 'sin';
        return long(`Let $I_n = \\int_0^{\\frac{\\pi}{2}} \\${f}^n x\\,dx$ for integers $n \\ge 0$.`, [
            ['Show that $nI_n = (n - 1)I_{n - 2}$ for $n \\ge 2$.', null, [`By parts on $\\${f}^{n - 1}x \\times \\${f} x$: the bracket is $0$ and $I_n = (n - 1)\\int_0^{\\frac{\\pi}{2}} \\${f}^{n - 2}x \\${g}^2 x\\,dx$`, `With $\\${g}^2 x = 1 - \\${f}^2 x$, $I_n = (n - 1)(I_{n - 2} - I_n)$, which gives the result`], ['Integrates by parts', 'Uses the identity and collects $I_n$']],
            [`Find $I_${even ? 0 : 1}$.`, even ? '$\\frac{\\pi}{2}$' : '$1$', [even ? '$I_0 = \\int_0^{\\frac{\\pi}{2}} 1\\,dx$, which is $\\frac{\\pi}{2}$' : `$I_1 = \\int_0^{\\frac{\\pi}{2}} \\${f} x\\,dx$, which is $1$`], ['Finds the first value']],
            [`Hence find the exact value of $\\int_0^{\\frac{\\pi}{2}} \\${f}^${k} x\\,dx$.`, `$${val}$`, [`$I_${k} = ${chain} \\times I_${even ? 0 : 1}$`, `This is $${val}$`], ['Uses the relation more than once', 'Finds the exact value']],
        ]);
    }
    const k = rc(rng, [4, 6, 3, 5]), even = k % 2 === 0, sign = Math.floor(k / 2) % 2 ? -1 : 1; let p = 0, q = 1;
    for (let i = k, s = 1; i >= 2; i -= 2, s = -s) { p = p * (i - 1) + s * q; q *= i - 1; }
    const start = even ? '\\frac{\\pi}{4}' : '\\frac{1}{2}\\ln 2', num = ratio(p, q), val = sign > 0 ? `${start} ${p < 0 ? '-' : '+'} ${num.replace('-', '')}` : `${num} - ${start}`, line = []; for (let i = k, s = ''; i >= 2; i -= 2) { line.push(`${s}${i === 2 ? '1' : `\\frac{1}{${i - 1}}`}`); s = s === ' - ' ? ' + ' : ' - '; }
    return long('Let $I_n = \\int_0^{\\frac{\\pi}{4}} \\tan^n x\\,dx$ for integers $n \\ge 0$.', [
        ['Show that $I_n + I_{n - 2} = \\frac{1}{n - 1}$ for $n \\ge 2$.', null, ['$\\tan^n x + \\tan^{n - 2}x = \\tan^{n - 2}x\\,(\\tan^2 x + 1)$, which is $\\tan^{n - 2}x \\sec^2 x$', 'Its integral is $\\left[\\frac{\\tan^{n - 1}x}{n - 1}\\right]_0^{\\frac{\\pi}{4}}$, which is $\\frac{1}{n - 1}$'], ['Factorises and uses the identity', 'Integrates']],
        [`Find $I_${even ? 0 : 1}$.`, `$${start}$`, [even ? '$I_0 = \\int_0^{\\frac{\\pi}{4}} 1\\,dx$, which is $\\frac{\\pi}{4}$' : '$I_1 = \\left[-\\ln(\\cos x)\\right]_0^{\\frac{\\pi}{4}}$, which is $\\frac{1}{2}\\ln 2$'], ['Finds the first value']],
        [`Hence find the exact value of $\\int_0^{\\frac{\\pi}{4}} \\tan^${k} x\\,dx$.`, `$${val}$`, [`$I_${k} = ${line.join('')} ${sign > 0 ? '+' : '-'} I_${even ? 0 : 1}$`, `This is $${val}$`], ['Uses the relation more than once', 'Finds the exact value']],
    ]);
}

// ── Mechanics ───────────────────────────────────────────────────────────────────
const FALLERS = ['A skydiver', 'A parcel', 'A hailstone', 'A ball', 'A leaf', 'A weather sensor'];
export function towardsTerminal(rng) {
    const k = rc(rng, [0.1, 0.2, 0.25, 0.4, 0.5, 2, 2.5]), V = Math.round(10 / k), [p, q] = rc(rng, [[1, 2], [3, 4], [2, 3], [4, 5], [9, 10]]), K = k === 0.25 ? '\\frac{t}{4}' : `${k}t`;
    return long(`${rcFresh(rng, FALLERS, 'ext2 long fall')} falls from rest. After $t$ seconds its speed is $v$ m/s, and $\\frac{dv}{dt} = 10 - ${k}v$.`, [
        ['Find the terminal speed.', `$${V}$ m/s`, [`At the terminal speed $10 - ${k}v = 0$, so $v = 10 \\div ${k} = ${V}$`], ['Sets the acceleration to zero']],
        [`Show that $v = ${V}\\left(1 - e^{-${K}}\\right)$.`, null, [`$\\frac{dv}{dt} = ${k}(${V} - v)$, so $\\int \\frac{dv}{${V} - v} = \\int ${k}\\,dt$ and $-\\ln(${V} - v) = ${k}t + C$`, `$v = 0$ at $t = 0$ gives $C = -\\ln ${V}$`, `So $\\ln\\frac{${V}}{${V} - v} = ${k}t$, and $${V} - v = ${V}e^{-${K}}$, which gives the result`], ['Separates the variables and integrates', 'Uses the starting speed', 'Makes $v$ the subject']],
        [`Find the exact time taken to reach $\\frac{${p}}{${q}}$ of the terminal speed.`, `$${ratio(...frac(1, k))}\\ln ${q / (q - p)}$ seconds`.replace('$1\\ln', '$\\ln'), [`$e^{-${K}} = \\frac{1}{${q / (q - p)}}$, so $t = ${ratio(...frac(1, k))}\\ln ${q / (q - p)}$`.replace('t = 1\\ln', 't = \\ln')], ['Solves for the time']],
    ]);
}
const frac = (a, k) => [a * 100, Math.round(k * 100)];
