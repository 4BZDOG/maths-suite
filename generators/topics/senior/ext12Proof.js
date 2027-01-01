// generators/topics/senior/ext12Proof.js — Year 12 Extension 1, Proof by mathematical induction (ME1-12-01).
//   Easy   — one part of a proof: the base case, the assumption, the next term
//   Medium — the step from k to k + 1
//   Hard   — a whole proof, or a false one to take apart

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { ratio } from '../../shared/lineTex.js';
import { coef, lin, tex } from '../../shared/calcTex.js';

const PROOF = say('Proof in the working');
const signedTerm = (c) => `${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
const SO = (n) => `true for $n = ${n}$`;

// ── Sums ────────────────────────────────────────────────────────────────────────
// l: the series, t(k): its kth term, s(k): the sum, with k any letter or expression; v and S: their values;
// step: the working from n = k to n = k + 1.
const SUMS = [
    { l: '1 + 2 + 3 + \\ldots + n', t: (k) => k, s: (k) => `\\frac{${k}(${k} + 1)}{2}`, next: 'k + 1', goal: '\\frac{(k + 1)(k + 2)}{2}', v: (n) => n, step: ['\\frac{k(k + 1)}{2} + (k + 1)', '\\frac{k(k + 1) + 2(k + 1)}{2}'] },
    { l: '1 + 3 + 5 + \\ldots + (2n - 1)', s: (k) => `${k}^2`, next: '2k + 1', goal: '(k + 1)^2', v: (n) => 2 * n - 1, step: ['k^2 + (2k + 1)', 'k^2 + 2k + 1'] },
    { l: '2 + 4 + 6 + \\ldots + 2n', s: (k) => `${k}(${k} + 1)`, next: '2(k + 1)', goal: '(k + 1)(k + 2)', v: (n) => 2 * n, step: ['k(k + 1) + 2(k + 1)', '(k + 1)(k + 2)'] },
    { l: '1^2 + 2^2 + 3^2 + \\ldots + n^2', s: (k) => `\\frac{${k}(${k} + 1)(2${k} + 1)}{6}`, next: '(k + 1)^2', goal: '\\frac{(k + 1)(k + 2)(2k + 3)}{6}', v: (n) => n * n, step: ['\\frac{k(k + 1)(2k + 1)}{6} + (k + 1)^2', '\\frac{(k + 1)(2k^2 + 7k + 6)}{6}'], hard: true },
    { l: '1^3 + 2^3 + 3^3 + \\ldots + n^3', s: (k) => `\\frac{${k}^2(${k} + 1)^2}{4}`, next: '(k + 1)^3', goal: '\\frac{(k + 1)^2(k + 2)^2}{4}', v: (n) => n ** 3, step: ['\\frac{k^2(k + 1)^2}{4} + (k + 1)^3', '\\frac{(k + 1)^2(k^2 + 4k + 4)}{4}'], hard: true },
    { l: '1 \\times 2 + 2 \\times 3 + \\ldots + n(n + 1)', s: (k) => `\\frac{${k}(${k} + 1)(${k} + 2)}{3}`, next: '(k + 1)(k + 2)', goal: '\\frac{(k + 1)(k + 2)(k + 3)}{3}', v: (n) => n * (n + 1), step: ['\\frac{k(k + 1)(k + 2)}{3} + (k + 1)(k + 2)', '\\frac{k(k + 1)(k + 2) + 3(k + 1)(k + 2)}{3}'], hard: true },
    { l: '\\frac{1}{1 \\times 2} + \\frac{1}{2 \\times 3} + \\ldots + \\frac{1}{n(n + 1)}', s: (k) => `\\frac{${k}}{${k} + 1}`, next: '\\frac{1}{(k + 1)(k + 2)}', goal: '\\frac{k + 1}{k + 2}', v: (n) => [1, n * (n + 1)], step: ['\\frac{k}{k + 1} + \\frac{1}{(k + 1)(k + 2)}', '\\frac{k(k + 2) + 1}{(k + 1)(k + 2)}', '\\frac{(k + 1)^2}{(k + 1)(k + 2)}'], hard: true },
    { l: '1 \\times 1! + 2 \\times 2! + \\ldots + n \\times n!', s: (k) => `(${k} + 1)! - 1`, next: '(k + 1)(k + 1)!', goal: '(k + 2)! - 1', v: (n) => [1, 4, 18, 96][n - 1], step: ['(k + 1)! - 1 + (k + 1)(k + 1)!', '(k + 1)!(1 + k + 1) - 1'], hard: true },
];
const geometric = (r) => ({ l: `1 + ${r} + ${r}^2 + \\ldots + ${r}^{n - 1}`, s: (k) => (r === 2 ? `2^${k} - 1` : `\\frac{${r}^${k} - 1}{${r - 1}}`), next: `${r}^k`, goal: r === 2 ? '2^{k + 1} - 1' : `\\frac{${r}^{k + 1} - 1}{${r - 1}}`, v: (n) => r ** (n - 1), step: r === 2 ? ['2^k - 1 + 2^k', '2 \\times 2^k - 1'] : [`\\frac{${r}^k - 1}{${r - 1}} + ${r}^k`, `\\frac{${r}^k - 1 + ${r - 1} \\times ${r}^k}{${r - 1}}`] });
/** a + (a + d) + … with an even d, so that the sum is a product of whole expressions: n(hn + c). */
function arithmetic(h, c) {
    const a = h + c, d = 2 * h, q = (k) => lin(h, c, k);
    return { l: `${a} + ${a + d} + ${a + 2 * d} + \\ldots + (${lin(d, a - d, 'n')})`.replace(/\((\d*n)\)$/, '$1'), s: (k) => `${k}(${q(k)})`, next: lin(d, a, 'k'), goal: `(k + 1)(${lin(h, h + c, 'k')})`, v: (n) => a + (n - 1) * d, step: [`k(${q('k')}) + (${lin(d, a, 'k')})`, `${coef(h, 'k^2')} + ${2 * h + c}k + ${a}`] };
}
/** A statement to prove, fresh each time. */
function statement(rng, key, hard) {
    const kind = ri(rng, 0, hard ? 3 : 2);
    if (kind === 0) return geometric(ri(rng, 2, 7));
    if (kind === 1) return arithmetic(ri(rng, 1, 5), ri(rng, 1, 6));
    return rcFresh(rng, hard ? SUMS.filter(s => s.hard) : SUMS.filter(s => !s.hard), `ext12 sums ${key}`);
}
const val = (v) => (Array.isArray(v) ? ratio(...v) : String(v));
const first = (S, n) => Array.from({ length: n }, (_, i) => S.v(i + 1));
const total = (L) => (Array.isArray(L[0]) ? [L.length, L.length + 1] : L.reduce((a, b) => a + b, 0));
export const INDUCT_SUMS = {
    Easy: [
        function baseCase(rng) {
            const S = statement(rng, 'base', rng() < 0.5);
            return { clue: `Show that $${S.l} = ${S.s('n')}$ is ${SO(1)}.`, ...say(`Both sides are $${val(S.v(1))}$`), worked: `The left side is its first term, $${val(S.v(1))}$. The right side is $${S.s('1').replace(/(?<!\d)21(?= \+)/, '2')}$, which is also $${val(S.v(1))}$` };
        },
        function assumption(rng) {
            const S = statement(rng, 'assume', rng() < 0.4);
            return S.l.startsWith('\\frac') ? null : { clue: `To prove $${S.l} = ${S.s('n')}$ by induction, what do you assume for $n = k$?`, ...tex(`${S.l.replace(/n/g, 'k')} = ${S.s('k')}`), worked: 'Replace every $n$ by $k$, and assume that the result is true for that one whole number' };
        },
        function nextTerm(rng) {
            const S = statement(rng, 'next', rng() < 0.4);
            return { clue: `The series $${S.l}$ is known up to $n = k$. Which term do you add to reach $n = k + 1$?`, ...tex(S.next), worked: `Put $k + 1$ in place of $n$ in the last term, which gives $${S.next}$` };
        },
        function goal(rng) {
            const S = statement(rng, 'goal', rng() < 0.4);
            return { clue: `You are proving $${S.l} = ${S.s('n')}$. What should the right side be when $n = k + 1$?`, ...tex(S.goal), worked: `Replace $n$ by $k + 1$ in $${S.s('n')}$ and simplify: $${S.goal}$` };
        },
        function checkThree(rng) {
            const S = statement(rng, 'three', rng() < 0.3), n = ri(rng, 3, 4), L = first(S, n);
            return { clue: `Check that $${S.l} = ${S.s('n')}$ is ${SO(n)}.`, ...say(`Both sides are $${val(total(L))}$`), worked: `Left side: $${L.map(val).join(' + ')} = ${val(total(L))}$. Putting $n = ${n}$ in the right side also gives $${val(total(L))}$` };
        },
        function stepPurpose(rng) {
            const [q, a] = rcFresh(rng, [['What does the base case of an induction proof show?', 'The result is true for the first value of $n$'], ['What does the step of an induction proof show?', 'If the result is true for $n = k$, then it is true for $n = k + 1$'], ['What may you assume in the step of an induction proof?', 'The result is true for $n = k$'], ['What can you conclude once the base case and the step are both proved?', 'The result is true for every whole number from the first value on']], 'ext12 purpose'), all = ['The result is true for the first value of $n$', 'If the result is true for $n = k$, then it is true for $n = k + 1$', 'The result is true for $n = k$', 'The result is true for every whole number from the first value on'];
            return { ...mcq(rng, q, [a, ...all.filter(t => t !== a)]), worked: 'The base case starts the chain, and the step carries the result from each whole number to the next one' };
        },
    ],
    Medium: [
        function theStep(rng) {
            const S = statement(rng, 'step', false);
            return { clue: `Assume that $${S.l.replace(/n/g, 'k')} = ${S.s('k')}$. Prove that $${S.l} = ${S.s('n')}$ is then true for $n = k + 1$.`, ...PROOF, worked: `Add the next term, $${S.next}$: the sum is $${S.step[0]}$\n${S.step.slice(1).map(t => `$= ${t}$`).join('\n')}\n$= ${S.goal}$, which is the right side for $n = k + 1$`.replace(`$= ${S.goal}$\n$= ${S.goal}$`, `$= ${S.goal}$`) };
        },
        function simplifyStep(rng) {
            const S = statement(rng, 'simplify', rng() < 0.3);
            return { clue: `Write $${S.step[0]}$ in the form needed for $n = k + 1$.`, ...tex(S.goal), worked: `${S.step.slice(1).filter(t => t !== S.goal).map(t => `It equals $${t}$. `).join('')}This is $${S.goal}$` };
        },
        function usingSum(rng) {
            const S = statement(rng, 'use', false), n = ri(rng, 10, 15), L = first(S, n), big = total(L);
            return big > 99999 ? null : { clue: `It has been proved that $${S.l} = ${S.s('n')}$. Use it to add the first $${n}$ terms.`, ...amount(big), worked: `Put $n = ${n}$ in $${S.s('n')}$: $${String(big)}$` };
        },
        function wholeEasy(rng) {
            const S = rng() < 0.6 ? arithmetic(ri(rng, 1, 5), ri(rng, 1, 6)) : geometric(ri(rng, 2, 7));
            return { clue: `Prove by induction that $${S.l} = ${S.s('n')}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: both sides are $${val(S.v(1))}$. Assume that the sum to $k$ terms is $${S.s('k')}$\nSum to $k + 1$ terms: $${S.step[0]} = ${S.step[1]}$\n$= ${S.goal}$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$` };
        },
        function sigmaForm(rng) {
            const h = ri(rng, 1, 5), c = ri(rng, 1, 6), S = arithmetic(h, c), T = lin(2 * h, c - h, 'r');
            return { clue: `$\\displaystyle\\sum_{r = 1}^{n} (${T}) = n(${lin(h, c, 'n')})$. Write the term for $r = k + 1$, and the sum you want for $n = k + 1$.`.replace('\\displaystyle', ''), ...say(`$${S.next}$; $${S.goal}$`), worked: `Put $r = k + 1$ in $${T}$: $${S.next}$. Put $n = k + 1$ in $n(${lin(h, c, 'n')})$: $${S.goal}$` };
        },
    ],
    Hard: [
        function wholeProof(rng) {
            const S = rcFresh(rng, SUMS.filter(s => s.hard), 'ext12 whole');
            return { clue: `Prove by induction that $${S.l} = ${S.s('n')}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: both sides are $${val(S.v(1))}$. Assume that the sum to $k$ terms is $${S.s('k')}$\nAdd the next term: $${S.step[0]} = ${S.step.at(-1)}$\n$= ${S.goal}$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$` };
        },
        function startLater(rng) {
            const a = ri(rng, 2, 6), S = `\\frac{n(n + 1)}{2} - ${a * (a - 1) / 2}`;
            return { clue: `Prove by induction that $${a} + ${a + 1} + ${a + 2} + \\ldots + n = ${S}$ for $n \\ge ${a}$.`, ...PROOF, worked: `$n = ${a}$: the left side is $${a}$ and the right side is $${a * (a + 1) / 2} - ${a * (a - 1) / 2} = ${a}$. Assume it for $n = k$\nAdd $k + 1$: $\\frac{k(k + 1)}{2} - ${a * (a - 1) / 2} + (k + 1)$\n$= \\frac{(k + 1)(k + 2)}{2} - ${a * (a - 1) / 2}$, so it is true for $n = k + 1$, and by induction for all $n \\ge ${a}$` };
        },
        function findThenProve(rng) {
            const h = ri(rng, 1, 4), c = ri(rng, 1, 5), S = arithmetic(h, c), L = first(S, 2);
            return { clue: `$${S.l} = n(pn + q)$ for all $n \\ge 1$. Use $n = 1$ and $n = 2$ to find $p$ and $q$, then complete the step from $k$ to $k + 1$.`, ...say(`$p = ${h}$, $q = ${c}$`), worked: `$p + q = ${L[0]}$ and $2(2p + q) = ${L[0] + L[1]}$, so $p = ${h}$ and $q = ${c}$\n$${S.step[0]} = ${S.step[1]}$\n$= ${S.goal}$, which is the formula for $n = k + 1$` };
        },
        function productProof(rng) {
            const a = ri(rng, 2, 9);
            return rng() < 0.5 ? { clue: `Prove by induction that $${a} \\times 1 + ${a} \\times 2 + \\ldots + ${a}n = \\frac{${a}n(n + 1)}{2}$ for $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: both sides are $${a}$. Assume that the sum to $k$ terms is $\\frac{${a}k(k + 1)}{2}$\nAdd $${a}(k + 1)$: $\\frac{${a}k(k + 1) + ${2 * a}(k + 1)}{2}$\n$= \\frac{${a}(k + 1)(k + 2)}{2}$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$` } : { clue: `Prove by induction that $\\frac{1}{${a + 1}} + \\frac{1}{${a + 1}^2} + \\ldots + \\frac{1}{${a + 1}^n} = \\frac{1}{${a}}\\left(1 - \\frac{1}{${a + 1}^n}\\right)$ for $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: both sides are $\\frac{1}{${a + 1}}$. Assume it for $n = k$\nAdd $\\frac{1}{${a + 1}^{k + 1}}$: $\\frac{1}{${a}} - \\frac{${a + 1}}{${a} \\times ${a + 1}^{k + 1}} + \\frac{${a}}{${a} \\times ${a + 1}^{k + 1}}$\n$= \\frac{1}{${a}}\\left(1 - \\frac{1}{${a + 1}^{k + 1}}\\right)$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$` };
        },
        function weightedPowers(rng) {
            const k = ri(rng, 0, 1);
            return k ? { clue: 'Prove by induction that $1 \\times 2 + 2 \\times 2^2 + 3 \\times 2^3 + \\ldots + n \\times 2^n = (n - 1)2^{n + 1} + 2$ for $n \\ge 1$.', ...PROOF, worked: '$n = 1$: both sides are $2$. Assume that the sum to $k$ terms is $(k - 1)2^{k + 1} + 2$\nAdd $(k + 1)2^{k + 1}$: $(k - 1 + k + 1)2^{k + 1} + 2 = 2k \\times 2^{k + 1} + 2$\n$= k \\times 2^{k + 2} + 2$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$' } : { clue: 'Prove by induction that $1^2 + 3^2 + 5^2 + \\ldots + (2n - 1)^2 = \\frac{n(2n - 1)(2n + 1)}{3}$ for $n \\ge 1$.', ...PROOF, worked: '$n = 1$: both sides are $1$. Assume that the sum to $k$ terms is $\\frac{k(2k - 1)(2k + 1)}{3}$\nAdd $(2k + 1)^2$: $\\frac{(2k + 1)(2k^2 + 5k + 3)}{3}$\n$= \\frac{(k + 1)(2k + 1)(2k + 3)}{3}$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$' };
        },
    ],
};

// ── Divisibility ────────────────────────────────────────────────────────────────
/** m^n + c is divisible by d: m leaves 1 and c leaves −1 on division by d. */
function power(rng) { const d = ri(rng, 3, 9), m = d * ri(rng, 1, 2) + 1, c = rc(rng, [-1, d - 1, 2 * d - 1]); return { d, m, c, f: (n) => m ** n + c, t: (n) => `${m}^${/^\w$/.test(n) ? n : `{${n}}`} ${signedTerm(c)}` }; }
const DIV = [
    { t: 'n^3 + 2n', d: 3, one: 3, two: 12, diff: '3k^2 + 3k + 3', next: '(k + 1)^3 + 2(k + 1)' },
    { t: 'n^3 - n', d: 3, one: 0, two: 6, diff: '3k^2 + 3k', next: '(k + 1)^3 - (k + 1)' },
    { t: 'n^3 + 5n', d: 3, one: 6, two: 18, diff: '3k^2 + 3k + 6', next: '(k + 1)^3 + 5(k + 1)' },
    { t: 'n^2 + n', d: 2, one: 2, two: 6, diff: '2k + 2', next: '(k + 1)^2 + (k + 1)' },
    { t: 'n^2 + 3n', d: 2, one: 4, two: 10, diff: '2k + 4', next: '(k + 1)^2 + 3(k + 1)' },
    { t: 'n^3 - 4n + 6', d: 3, one: 3, two: 6, diff: '3k^2 + 3k - 3', next: '(k + 1)^3 - 4(k + 1) + 6' },
];
export const DIVISIBLE = {
    Easy: [
        function baseDiv(rng) {
            const p = rng() < 0.7 ? power(rng) : null, D = p ?? rcFresh(rng, DIV.filter(x => x.one), 'ext12 div base'), v = p ? p.f(1) : D.one;
            return { clue: `Show that $${p ? p.t('n') : D.t}$ is divisible by $${D.d}$ when $n = 1$.`, ...say(`$${v}$, which is $${D.d} \\times ${v / D.d}$`), worked: `Put $n = 1$: the value is $${v}$, and $${v} = ${D.d} \\times ${v / D.d}$` };
        },
        function writeAssumption(rng) {
            const p = power(rng);
            return { clue: `You are proving that $${p.t('n')}$ is divisible by $${p.d}$. Write the assumption for $n = k$ as an equation, using a whole number $M$.`, ...tex(`${p.t('k')} = ${p.d}M`), worked: `Divisible by $${p.d}$ means that it is $${p.d}$ times a whole number: $${p.t('k')} = ${p.d}M$` };
        },
        function splitPower(rng) {
            const m = ri(rng, 2, 12), two = rng() < 0.4;
            return { clue: `Write $${m}^{${two ? 'k + 2' : 'k + 1'}}$ as a number times $${m}^k$.`, ...tex(`${two ? m * m : m} \\times ${m}^k`), worked: two ? `Add indices: $${m}^k \\times ${m}^2$, and $${m}^2 = ${m * m}$` : `Add indices: $${m}^k \\times ${m}^1 = ${m} \\times ${m}^k$` };
        },
        function makeSubject(rng) {
            const p = power(rng);
            return { clue: `$${p.t('k')} = ${p.d}M$. Make $${p.m}^k$ the subject.`, ...tex(`${p.m}^k = ${p.d}M ${signedTerm(-p.c)}`), worked: `${p.c > 0 ? 'Take away' : 'Add'} $${Math.abs(p.c)}$ on both sides: $${p.m}^k = ${p.d}M ${signedTerm(-p.c)}$` };
        },
        function secondValue(rng) {
            const p = power(rng), n = ri(rng, 2, 3), v = p.f(n);
            return v > 9999 ? null : { clue: `Work out $${p.t('n')}$ for $n = ${n}$, and write it as a multiple of $${p.d}$.`, ...say(`$${v} = ${p.d} \\times ${v / p.d}$`), worked: `$${p.m}^${n} ${signedTerm(p.c)} = ${v}$, and $${v} \\div ${p.d} = ${v / p.d}$` };
        },
        function isMultiple(rng) {
            const d = ri(rng, 3, 9), a = d * ri(rng, 2, 5), ok = rng() < 0.5, b = d * ri(rng, 1, 4) + (ok ? 0 : ri(rng, 1, d - 1));
            return { clue: `$M$ is a whole number. Must $${a}M + ${b}$ be divisible by $${d}$? Give a reason.`, ...say(ok ? 'Yes' : 'No'), worked: ok ? `$${a}M + ${b} = ${d}(${a / d}M + ${b / d})$, which is $${d}$ times a whole number` : `$${a}M$ is a multiple of $${d}$, but $${b}$ is not, so the sum never is` };
        },
    ],
    Medium: [
        function stepPower(rng) {
            const p = power(rng), K = -p.c * (p.m - 1);
            return { clue: `Assume that $${p.t('k')} = ${p.d}M$. Show that $${p.t('k + 1')}$ is divisible by $${p.d}$.`, ...PROOF, worked: `$${p.t('k + 1')} = ${p.m} \\times ${p.m}^k ${signedTerm(p.c)}$, and $${p.m}^k = ${p.d}M ${signedTerm(-p.c)}$\n$${p.m}(${p.d}M ${signedTerm(-p.c)}) ${signedTerm(p.c)} = ${p.m * p.d}M ${signedTerm(K)}$\n$= ${p.d}(${p.m}M ${signedTerm(K / p.d)})$, a multiple of $${p.d}$` };
        },
        function provePower(rng) {
            const p = power(rng), K = -p.c * (p.m - 1);
            return { clue: `Prove by induction that $${p.t('n')}$ is divisible by $${p.d}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: $${p.m} ${signedTerm(p.c)} = ${p.f(1)}$, which is $${p.d} \\times ${p.f(1) / p.d}$. Assume that $${p.t('k')} = ${p.d}M$\n$${p.t('k + 1')} = ${p.m}(${p.d}M ${signedTerm(-p.c)}) ${signedTerm(p.c)}$\n$= ${p.d}(${p.m}M ${signedTerm(K / p.d)})$, so it is true for $n = k + 1$, and by induction for all $n \\ge 1$` };
        },
        function differencePoly(rng) {
            const D = rcFresh(rng, DIV, 'ext12 div diff');
            return { clue: `$f(n) = ${D.t}$. Expand and simplify $f(k + 1) - f(k)$, and say why it is divisible by $${D.d}$.`, ...say(`$${D.diff}$, every term is a multiple of $${D.d}$`), worked: `$f(k + 1) = ${D.next}$. Expand and take away $f(k)$: $${D.diff}$. Each coefficient is a multiple of $${D.d}$` };
        },
        function simplifyMultiple(rng) {
            const p = power(rng), K = -p.c * (p.m - 1);
            return { clue: `Write $${p.m}(${p.d}M ${signedTerm(-p.c)}) ${signedTerm(p.c)}$ as a multiple of $${p.d}$.`, ...tex(`${p.d}(${p.m}M ${signedTerm(K / p.d)})`), worked: `Expand: $${p.m * p.d}M ${signedTerm(-p.c * p.m)} ${signedTerm(p.c)} = ${p.m * p.d}M ${signedTerm(K)}$. Take out the factor $${p.d}$: $${p.d}(${p.m}M ${signedTerm(K / p.d)})$` };
        },
        function provePoly(rng) {
            const D = rcFresh(rng, DIV, 'ext12 div poly');
            return { clue: `Prove by induction that $${D.t}$ is divisible by $${D.d}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: the value is $${D.one}$, a multiple of $${D.d}$. Assume that $${D.t.replace(/n/g, 'k')} = ${D.d}M$\nThe next value is $${D.next} = (${D.t.replace(/n/g, 'k')}) + ${D.diff}$\n$= ${D.d}M + ${D.diff}$, a multiple of $${D.d}$. By induction it is true for all $n \\ge 1$` };
        },
        function highestFactor(rng) {
            const p = power(rng), a = p.f(1), b = p.f(2);
            return b > 9999 ? null : { clue: `Find the values of $${p.t('n')}$ for $n = 1$ and $n = 2$. What is the largest number that could divide every value?`, ...say(`$${a}$, $${b}$; $${gcd(a, b)}$`), worked: `$${p.m} ${signedTerm(p.c)} = ${a}$ and $${p.m ** 2} ${signedTerm(p.c)} = ${b}$. Their highest common factor is $${gcd(a, b)}$` };
        },
    ],
    Hard: [
        function twoPowers(rng) {
            const [f, d, v, l2, l3] = rcFresh(rng, [
                ['3^{2n + 1} + 2^{n + 2}', 7, '27 + 8 = 35', '9 \\times 3^{2k + 1} + 2 \\times 2^{k + 2} = 9(7M - 2^{k + 2}) + 2 \\times 2^{k + 2}', '63M - 7 \\times 2^{k + 2}'],
                ['3^{3n} + 2^{n + 2}', 5, '27 + 8 = 35', '27 \\times 3^{3k} + 2 \\times 2^{k + 2} = 27(5M - 2^{k + 2}) + 2 \\times 2^{k + 2}', '135M - 25 \\times 2^{k + 2}'],
                ['4^{n + 1} + 5^{2n - 1}', 21, '16 + 5 = 21', '4 \\times 4^{k + 1} + 25 \\times 5^{2k - 1} = 4(21M - 5^{2k - 1}) + 25 \\times 5^{2k - 1}', '84M + 21 \\times 5^{2k - 1}'],
                ['2^{n + 2} + 3^{2n + 1}', 7, '8 + 27 = 35', '2 \\times 2^{k + 2} + 9 \\times 3^{2k + 1} = 2(7M - 3^{2k + 1}) + 9 \\times 3^{2k + 1}', '14M + 7 \\times 3^{2k + 1}'],
                ['6^n + 4 \\times 11^n', 5, '6 + 44 = 50', '6 \\times 6^k + 44 \\times 11^k = 6(5M - 4 \\times 11^k) + 44 \\times 11^k', '30M + 20 \\times 11^k'],
            ], 'ext12 two powers');
            return { clue: `Prove by induction that $${f}$ is divisible by $${d}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: $${v}$, a multiple of $${d}$. Assume that $${f.replace(/n/g, 'k')} = ${d}M$\nFor $n = k + 1$: $${l2}$\n$= ${l3}$, a multiple of $${d}$. By induction it is true for all $n \\ge 1$` };
        },
        function powerAndLinear(rng) {
            const d = ri(rng, 2, 5), a = d + 1, sq = d * d;   // a^n − dn − 1 is divisible by d²
            return { clue: `Prove by induction that $${a}^n - ${d}n - 1$ is divisible by $${sq}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: the value is $0$, a multiple of $${sq}$. Assume that $${a}^k = ${sq}M + ${d}k + 1$\n$${a}^{k + 1} - ${d}(k + 1) - 1 = ${a}(${sq}M + ${d}k + 1) - ${d}k - ${d + 1}$\n$= ${a * sq}M + ${sq}k$, a multiple of $${sq}$. By induction it is true for all $n \\ge 1$` };
        },
        function oddOnly(rng) {
            const a = ri(rng, 2, 8), b = ri(rng, 1, 5), d = a + b;
            return a === b ? null : { clue: `Prove by induction that $${a}^n + ${b === 1 ? 1 : `${b}^n`}$ is divisible by $${d}$ for all odd whole numbers $n$.`, ...PROOF, worked: `$n = 1$: $${a} + ${b} = ${d}$. Assume that $${a}^k + ${b === 1 ? 1 : `${b}^k`} = ${d}M$ for an odd $k$. The next odd number is $k + 2$\n$${a}^{k + 2} + ${b === 1 ? 1 : `${b}^{k + 2}`} = ${a * a}(${d}M - ${b === 1 ? 1 : `${b}^k`}) + ${b === 1 ? 1 : `${b * b} \\times ${b}^k`}$\n$= ${a * a * d}M - ${Math.abs(a * a - b * b)}${b === 1 ? '' : ` \\times ${b}^k`}$, and $${Math.abs(a * a - b * b)} = ${d} \\times ${Math.abs(a - b)}$, so it is a multiple of $${d}$`.replace('M - ' + Math.abs(a * a - b * b), a > b ? `M - ${a * a - b * b}` : `M + ${b * b - a * a}`) };
        },
        function squareMinus(rng) {
            const a = ri(rng, 2, 9), d = a * a - 1;
            return { clue: `Prove by induction that $${a}^{2n} - 1$ is divisible by $${d}$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: $${a * a} - 1 = ${d}$. Assume that $${a}^{2k} = ${d}M + 1$\n$${a}^{2k + 2} - 1 = ${a * a}(${d}M + 1) - 1 = ${a * a * d}M + ${d}$\n$= ${d}(${a * a}M + 1)$, a multiple of $${d}$. By induction it is true for all $n \\ge 1$` };
        },
        function threeInARow(rng) {
            const a = ri(rng, 1, 4), k = rng() < 0.5;
            return k ? { clue: `Prove by induction that $n(n + 1)(n + 2)$ is divisible by $3$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: '$n = 1$: $1 \\times 2 \\times 3 = 6$, a multiple of $3$. Assume that $k(k + 1)(k + 2) = 3M$\n$(k + 1)(k + 2)(k + 3) = k(k + 1)(k + 2) + 3(k + 1)(k + 2)$\n$= 3M + 3(k + 1)(k + 2)$, a multiple of $3$. By induction it is true for all $n \\ge 1$' } : { clue: `Prove by induction that $n^3 + ${3 * a + 2}n$ is divisible by $3$ for all whole numbers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: $1 + ${3 * a + 2} = ${3 * a + 3}$, a multiple of $3$. Assume that $k^3 + ${3 * a + 2}k = 3M$\n$(k + 1)^3 + ${3 * a + 2}(k + 1) = (k^3 + ${3 * a + 2}k) + 3k^2 + 3k + ${3 * a + 3}$\n$= 3(M + k^2 + k + ${a + 1})$, a multiple of $3$. By induction it is true for all $n \\ge 1$` };
        },
        function findFactorProve(rng) {
            const p = power(rng), K = -p.c * (p.m - 1), g = gcd(p.f(1), p.f(2));
            return K % g ? null : { clue: `Work out $${p.t('n')}$ for $n = 1$ and $n = 2$ to find the largest number that could divide every value, and prove by induction that it does.`, ...amount(g), worked: `The first two values are $${p.f(1)}$ and $${p.f(2)}$, with highest common factor $${g}$. Assume that $${p.t('k')} = ${g}M$\n$${p.t('k + 1')} = ${p.m}(${g}M ${signedTerm(-p.c)}) ${signedTerm(p.c)}$\n$= ${g}(${p.m}M ${signedTerm(K / g)})$, so by induction $${g}$ divides every value` };
        },
    ],
};
function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }

// ── False proofs ────────────────────────────────────────────────────────────────
/** [claim, the lines of the proof, the wrong line, why, a counterexample] */
const FALSE = [
    ['All numbers $n^2 + n + 11$ with $n \\ge 1$ are prime', ['$n = 1$ gives $13$, which is prime', '$n = 2$, $3$ and $4$ give $17$, $23$ and $31$, which are prime', 'The pattern continues, so it is true for all $n$'], 3, 'Checking some values is not a proof: there is no step from $k$ to $k + 1$', '$n = 10$ gives $121 = 11 \\times 11$'],
    ['$n^2 \\ge 2n$ for all $n \\ge 1$', ['Assume that $k^2 \\ge 2k$', '$(k + 1)^2 = k^2 + 2k + 1 \\ge 2k + 2k + 1$', 'This is at least $2(k + 1)$, so it is true for all $n \\ge 1$'], 3, 'There is no base case, so the chain never starts', '$n = 1$ gives $1 \\ge 2$, which is false'],
    ['$1 + 2 + \\ldots + n = \\frac{n(n + 1)}{2} + 1$', ['Assume it for $n = k$', 'Add $k + 1$: $\\frac{k(k + 1)}{2} + 1 + (k + 1) = \\frac{(k + 1)(k + 2)}{2} + 1$', 'So it is true for all $n \\ge 1$'], 3, 'There is no base case', '$n = 1$ gives $1$ on the left and $2$ on the right'],
    ['$2^n > n^2$ for all $n \\ge 1$', ['$n = 1$: $2 > 1$', 'Assume that $2^k > k^2$. Then $2^{k + 1} > 2k^2$', '$2k^2 \\ge (k + 1)^2$ for all $k \\ge 1$, so it is true for all $n \\ge 1$'], 3, '$2k^2 \\ge (k + 1)^2$ is false for $k = 1$ and $k = 2$', '$n = 2$ gives $4 > 4$, which is false'],
    ['$n^3 + 2$ is divisible by $3$ for all $n \\ge 1$', ['$n = 1$: $1 + 2 = 3$', 'Assume that $k^3 + 2 = 3M$', '$(k + 1)^3 + 2 = k^3 + 1 + 2 = 3M + 1$, so it is divisible by $3$'], 3, '$(k + 1)^3$ is not $k^3 + 1$, and $3M + 1$ is not a multiple of $3$', '$n = 2$ gives $10$'],
    ['$3^n$ is even for all $n \\ge 1$', ['Assume that $3^k$ is even', '$3^{k + 1} = 3 \\times 3^k$, and $3$ times an even number is even', 'So $3^n$ is even for all $n \\ge 1$'], 3, 'There is no base case', '$n = 1$ gives $3$, which is odd'],
    ['$5^n + 1$ is divisible by $6$ for all $n \\ge 1$', ['$n = 1$: $5 + 1 = 6$', 'Assume that $5^k + 1 = 6M$', '$5^{k + 1} + 1 = 5(5^k + 1) = 30M$, so it is divisible by $6$'], 3, '$5(5^k + 1)$ is $5^{k + 1} + 5$, not $5^{k + 1} + 1$', '$n = 2$ gives $26$'],
];
const lineList = (L) => L.map((t, i) => `Line ${i + 1}: ${t}`).join('\n');
export const FALSE_PROOFS = {
    Easy: [
        function baseFails(rng) {
            const c = ri(rng, 1, 9), h = ri(rng, 1, 4), S = arithmetic(h, ri(rng, 1, 4)), a = S.v(1);
            return { clue: `Is $${S.l} = ${S.s('n')} + ${c}$ ${SO(1)}? Show both sides.`, ...say(`No: $${a}$ and $${a + c}$`), worked: `The left side is $${a}$. The right side is $${a} + ${c} = ${a + c}$, so the base case fails` };
        },
        function baseDivFails(rng) {
            const d = ri(rng, 3, 9), m = d + 1, ok = rng() < 0.4, c = ok ? d - 1 : rc(rng, [...Array(d - 2).keys()].map(i => i + 1));
            return { clue: `Is the base case, $n = 1$, true for the statement "$${m}^n + ${c}$ is divisible by $${d}$"?`, ...say(ok ? 'Yes' : 'No'), worked: `$${m} + ${c} = ${m + c}$, which is ${ok ? '' : 'not '}a multiple of $${d}$` };
        },
        function missingPart(rng) {
            const [d, a] = rcFresh(rng, [['checks $n = 1$, $n = 2$ and $n = 3$, then says "so it is true for all $n$"', 'The step from $k$ to $k + 1$'], ['assumes the result for $n = k$, proves it for $n = k + 1$, then says "so it is true for all $n$"', 'The base case'], ['proves the result for $n = 1$, then shows that it is true for $n = k + 1$ by assuming it for $n = k + 1$', 'A step that uses only the case $n = k$']], 'ext12 missing'), all = ['The step from $k$ to $k + 1$', 'The base case', 'A step that uses only the case $n = k$', 'Nothing, the proof is complete'];
            return { ...mcq(rng, `A student ${d}. What is missing from the proof?`, [a, ...all.filter(t => t !== a)]), worked: 'A proof by induction needs a base case, and a step that starts from $n = k$ alone and reaches $n = k + 1$' };
        },
        function counterexample(rng) {
            const [s, v] = rcFresh(rng, [['$n^2 > n$ for all whole numbers $n \\ge 1$', '$n = 1$, since $1 > 1$ is false'], ['$2^n + 1$ is prime for all $n \\ge 1$', '$n = 3$, since $2^3 + 1 = 9$'], ['$n! > 2^n$ for all $n \\ge 1$', '$n = 1$, since $1 > 2$ is false'], ['$n^2 + 1$ is even for all $n \\ge 1$', '$n = 2$, since $2^2 + 1 = 5$'], ['$3n < n^2$ for all $n \\ge 1$', '$n = 1$, since $3 < 1$ is false'], ['$n^2 + 2n$ is divisible by $3$ for all $n \\ge 1$', '$n = 2$, since $2^2 + 4 = 8$']], 'ext12 counter');
            return { clue: `Show that this statement is false: ${s}.`, ...say(v.split(', since')[0]), worked: `One value is enough: ${v}` };
        },
        function checkStepOnly(rng) {
            const d = ri(rng, 3, 9), m = d + 1, c = ri(rng, 1, d - 2);
            return { clue: `If $${m}^k + ${c}$ is divisible by $${d}$, then so is $${m}^{k + 1} + ${c}$. Does this prove that $${m}^n + ${c}$ is divisible by $${d}$ for all $n \\ge 1$?`, ...say('No'), worked: `There is no base case. For $n = 1$ the value is $${m + c}$, which is not a multiple of $${d}$` };
        },
    ],
    Medium: [
        function whichLine(rng) {
            const [s, L, k, why] = rcFresh(rng, FALSE, 'ext12 false line');
            return { clue: `This proof is wrong. Claim: ${s}.\n${lineList(L)}\nExplain the error.`, ...say(why), worked: `The error shows in line $${k}$. ${why}` };
        },
        function stepButFalse(rng) {
            const h = ri(rng, 1, 4), c = ri(rng, 1, 5), e = ri(rng, 1, 9), S = arithmetic(h, c);
            return { clue: `A student proves that if $${S.l} = ${S.s('n')} + ${e}$ is true for $n = k$, then it is true for $n = k + 1$. Why is the statement still false?`, ...say('The base case fails'), worked: `For $n = 1$ the left side is $${S.v(1)}$ and the right side is $${S.v(1)} + ${e} = ${S.v(1) + e}$. The step is correct, but it has nowhere to start` };
        },
        function repairStart(rng) {
            const [s, v, w] = rcFresh(rng, [['$2^n > n^2$', 5, '$32 > 25$, but $n = 2$, $3$ and $4$ fail'], ['$n! > 2^n$', 4, '$24 > 16$, but $n = 1$, $2$ and $3$ fail'], ['$n^2 > 2n + 1$', 3, '$9 > 7$, but $n = 1$ and $2$ fail'], ['$3^n > 4n + 1$', 3, '$27 > 13$, but $n = 1$ and $2$ fail'], ['$2^n > 2n + 1$', 3, '$8 > 7$, but $n = 1$ and $2$ fail'], ['$n^2 > 4n$', 5, '$25 > 20$, but $n = 1$ to $4$ fail']], 'ext12 repair');
            return { clue: `The statement ${s} is false for some small whole numbers. From which value of $n$ on is it always true?`, ...tex(`n = ${v}`), worked: `At $n = ${v}$: ${w}. So the base case should be $n = ${v}$` };
        },
        function wrongAlgebra(rng) {
            const m = ri(rng, 3, 9), c = ri(rng, 2, 9);
            return { clue: `In an induction proof a student writes $${m}^{k + 1} + ${c} = ${m}(${m}^k + ${c})$. Correct the right side.`, ...tex(`${m}(${m}^k + ${c}) - ${(m - 1) * c}`), worked: `$${m}(${m}^k + ${c}) = ${m}^{k + 1} + ${m * c}$, which is too big by $${m * c} - ${c} = ${(m - 1) * c}$, so take that away` };
        },
        function assumedGoal(rng) {
            const S = statement(rng, 'goal false', false);
            return { clue: `To prove $${S.l} = ${S.s('n')}$, a student writes "Assume that it is true for all $n$. Then it is true for $n = k + 1$." What is wrong?`, ...say('It assumes what it is meant to prove'), worked: 'The assumption may cover only one value, $n = k$. The case $n = k + 1$ has to be worked out from it by adding the next term' };
        },
    ],
    Hard: [
        function lineAndCounter(rng) {
            const [s, L, , why, ex] = rcFresh(rng, FALSE, 'ext12 false both');
            return { clue: `Claim: ${s}.\n${lineList(L)}\nFind the error, and give a value of $n$ that shows the claim is false.`, ...say(ex.split(' gives')[0]), worked: `${why}\n${ex}` };
        },
        function sameHorses() {
            return { clue: 'Claim: in any group of $n$ horses, all have the same colour.\nLine 1: True for $n = 1$.\nLine 2: Assume it for $k$ horses. Take $k + 1$ horses. Leave out the first, and the rest match. Leave out the last, and the rest match.\nLine 3: The two groups share a horse, so all $k + 1$ match.\nFind the error.', ...say('Line $3$ fails for $k = 1$'), worked: 'With $k + 1 = 2$ horses, each group has one horse in it\nThe two groups have no horse in common, so nothing links their colours\nThe step from $n = 1$ to $n = 2$ fails, and every later case depends on it' };
        },
        function fixConstant(rng) {
            const h = ri(rng, 1, 4), c = ri(rng, 1, 5), S = arithmetic(h, c);
            return { clue: `The step from $k$ to $k + 1$ works for $${S.l} = ${S.s('n')} + c$, whatever the value of $c$. Show this, and find the value of $c$ that makes the statement true.`, ...tex('c = 0'), worked: `Add the next term: $${S.step[0]} + c$\n$= ${S.goal} + c$, which is the formula for $n = k + 1$\n$n = 1$: $${S.v(1)} = ${S.v(1)} + c$, so $c = 0$` };
        },
        function fixDivisor(rng) {
            const d = ri(rng, 4, 9), m = d + 1;
            return { clue: `If $${m}^k + c$ is divisible by $${d}$, then so is $${m}^{k + 1} + c$. Show this, and find the values of $c$ from $0$ to $${d}$ that make $${m}^n + c$ divisible by $${d}$ for all $n \\ge 1$.`, ...tex(`c = ${d - 1}`), worked: `$${m}^{k + 1} + c = ${m}(${m}^k + c) - ${d}c$\nBoth parts are multiples of $${d}$, whatever $c$ is\n$n = 1$: $${m} + c$ must be a multiple of $${d}$, and $${m} + ${d - 1} = ${2 * d}$, so $c = ${d - 1}$` };
        },
        function everyOther(rng) {
            const a = ri(rng, 2, 7), d = a + 1;
            return { clue: `A student shows that $${a}^n + 1$ is divisible by $${d}$ for $n = 1$, and that if it is true for $n = k$ then it is true for $n = k + 2$. For which $n$ is the result proved? Is it true for $n = 2$?`, ...say((a * a + 1) % d ? 'Odd $n$ only; no' : 'Odd $n$ only; yes'), worked: `Starting at $1$ and going up by $2$ reaches $1$, $3$, $5$ and so on\nEven values of $n$ are never reached\n$n = 2$: $${a}^2 + 1 = ${a * a + 1}$, which is ${(a * a + 1) % d ? 'not ' : ''}a multiple of $${d}$` };
        },
    ],
};
