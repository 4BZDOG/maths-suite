// generators/topics/senior/adv12Series.js — Year 12 Advanced, Sequences and series (MAV-12-03).
//   Easy   — a term, a common difference or ratio, a short sum
//   Medium — a sum formula, a term number, a model
//   Hard   — two conditions, an inequality in n, a limiting sum with x in it

import { rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashTex, eq, onEdge, say, thin } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { fr, fval, lin, num, poly, tex } from '../../shared/calcTex.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const show = (L) => L.map(v => (Array.isArray(v) ? num(v) : String(v))).join(', ');
const terms = (k, f) => Array.from({ length: k }, (_, i) => f(i + 1));
const sigma = (from, to, body) => `\\sum_{k=${from}}^{${to}} ${body}`;
const sumOf = (L) => L.reduce((s, v) => s + v, 0);
const plus = (L) => L.map((v, i) => (i && v < 0 ? `- ${-v}` : i ? `+ ${v}` : v)).join(' ');

// ── Sequences and sigma notation ────────────────────────────────────────────────
export const SIGMA = {
    Easy: [
        function firstTerms(rng) {
            const [t, f] = rcFresh(rng, [[lin(ri(rng, 2, 6), 0, 'n'), null], ['n^2', (n) => n * n], ['2^n', (n) => 2 ** n], ['(-1)^n', (n) => (-1) ** n]], 'adv12 seq'), c = signed(rng, 1, 9), a = f ? null : Number(/^\d+/.exec(t)[0]), g = f ?? ((n) => a * n);
            return { clue: `Write the first four terms of the sequence $a_n = ${t} ${c < 0 ? '-' : '+'} ${Math.abs(c)}$.`, ...tex(show(terms(4, n => g(n) + c))), worked: `Put in $n = 1, 2, 3, 4$ to get $${show(terms(4, n => g(n) + c))}$. The first is $${f ? g(1) : `${a} \\times 1`} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${g(1) + c}$ and the fourth is $${f ? g(4) : `${a} \\times 4`} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${g(4) + c}$` };
        },
        function evaluateSigma(rng) {
            const a = ri(rng, 1, 5), c = signed(rng, 1, 6), lo = ri(rng, 1, 2), hi = lo + ri(rng, 3, 4), sq = rng() < 0.3, g = (k) => (sq ? k * k : a * k + c), L = terms(hi - lo + 1, i => g(i + lo - 1));
            return L.includes(0) ? null : { clue: `Evaluate $${sigma(lo, hi, sq ? 'k^2' : `(${lin(a, c, 'k')})`)}$.`, ...amount(sumOf(L)), worked: `$${plus(L)} = ${sumOf(L)}$` };
        },
        function partialSum(rng) {
            const L = terms(5, () => signed(rng, 1, 15)), n = ri(rng, 3, 4);
            return { clue: `A sequence begins $${show(L)}, \\ldots$ Find $S_${n}$.`, ...amount(sumOf(L.slice(0, n))), worked: `$S_${n}$ is the sum of the first $${n}$ terms: $${plus(L.slice(0, n))} = ${sumOf(L.slice(0, n))}$` };
        },
        function countTerms(rng) {
            const lo = ri(rng, 1, 9), hi = lo + ri(rng, 6, 40);
            return { clue: `How many terms are added in $${sigma(lo, hi, 'k^2')}$?`, ...amount(hi - lo + 1), worked: `$k$ takes every whole value from $${lo}$ to $${hi}$: $${hi} - ${lo} + 1 = ${hi - lo + 1}$` };
        },
        function termFromRule(rng) {
            const a = ri(rng, 2, 9), c = signed(rng, 1, 20), n = ri(rng, 10, 40);
            return { clue: `The $n$th term of a sequence is $a_n = ${lin(a, c, 'n')}$. Which term equals $${a * n + c}$?`, ...say(`Term number $${n}$`), worked: `$${lin(a, c, 'n')} = ${a * n + c}$, so $${a}n = ${a * n}$ and $n = ${n}$` };
        },
    ],
    Medium: [
        function writeSigma(rng) {
            const a = ri(rng, 2, 6), c = signed(rng, 1, 5), n = ri(rng, 6, 20), g = (k) => a * k + c;
            return terms(3, g).includes(0) ? null : { clue: `Write $${plus(terms(3, g))} + \\ldots + ${g(n)}$ in sigma notation, starting from $k = 1$.`, ...tex(sigma(1, n, `(${lin(a, c, 'k')})`)), worked: `The terms go up by $${a}$, so term $k$ is $${lin(a, c, 'k')}$. $${a}k ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${g(n)}$ gives $k = ${n}$` };
        },
        function termFromSums(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 6), n = ri(rng, 4, 12), S = (k) => a * k * k + b * k;
            return { clue: `The sum of the first $n$ terms of a sequence is $S_n = ${poly([0, b, a], 'n')}$. Find $a_{${n}}$.`, ...amount(S(n) - S(n - 1)), worked: `$a_{${n}}$ is $S_{${n}} - S_{${n - 1}}$: $${S(n)} - ${br(S(n - 1))} = ${S(n) - S(n - 1)}$` };
        },
        function splitSigma(rng) {
            const A = ri(rng, 10, 60), B = ri(rng, 10, 60), p = ri(rng, 2, 5), q = ri(rng, 2, 5), s = rng() < 0.5 ? 1 : -1;
            return { clue: `$${sigma(1, 20, 'a_k')} = ${A}$ and $${sigma(1, 20, 'b_k')} = ${B}$. Find $${sigma(1, 20, `(${p}a_k ${s > 0 ? '+' : '-'} ${q}b_k)`)}$.`, ...amount(p * A + s * q * B), worked: `Add the two parts separately and take out the constants: $${p} \\times ${A} ${s > 0 ? '+' : '-'} ${q} \\times ${B} = ${p * A + s * q * B}$` };
        },
        function constantInside(rng) {
            const n = ri(rng, 10, 50), c = ri(rng, 2, 9), S = ri(rng, 30, 200);
            return { clue: `If $${sigma(1, n, 'a_k')} = ${S}$, find $${sigma(1, n, `(a_k + ${c})`)}$.`, ...amount(S + n * c), worked: `The $${c}$ is added $${n}$ times: $${S} + ${n} \\times ${c} = ${S + n * c}$` };
        },
        function recursive(rng) {
            const a = ri(rng, 1, 6), m = rc(rng, [2, 3, -1, -2]), c = signed(rng, 1, 7), L = [a]; for (let i = 0; i < 3; i++) L.push(L[i] * m + c);
            return { clue: `A sequence has $a_1 = ${a}$ and $a_{n + 1} = ${m === -1 ? '-' : m}a_n ${c < 0 ? '-' : '+'} ${Math.abs(c)}$. Find $a_4$.`, ...amount(L[3]), worked: `$a_2 = ${m} \\times ${br(L[0])} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${L[1]}$. $a_3 = ${m} \\times ${br(L[1])} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${L[2]}$. $a_4 = ${m} \\times ${br(L[2])} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${L[3]}$` };
        },
    ],
    Hard: [
        function sumToTerm(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 7);
            return { clue: `The sum of the first $n$ terms of a sequence is $S_n = ${poly([0, b, a], 'n')}$. Find a formula for $a_n$ and show that the sequence is arithmetic.`, ...tex(`a_n = ${lin(2 * a, b - a, 'n')}`), worked: `$a_n = S_n - S_{n - 1}$, and $S_{n - 1} = ${poly([a - b, b - 2 * a, a], 'n')}$\n$a_n = ${lin(2 * a, b - a, 'n')}$\nEach term is $${2 * a}$ more than the one before, which is constant` };
        },
        function telescope(rng) {
            const n = ri(rng, 9, 99), m = rc(rng, [1, 1, 2]);
            return { clue: `Use $\\frac{${m === 1 ? 1 : m}}{k(k + ${m})} = \\frac{1}{k} - \\frac{1}{k + ${m}}$ to find the exact value of $${sigma(1, n, `\\frac{${m}}{k(k + ${m})}`)}$.`, ...tex(m === 1 ? ratio(n, n + 1) : ratio(3 * (n + 1) * (n + 2) - 2 * (2 * n + 3), 2 * (n + 1) * (n + 2))), worked: m === 1 ? `$\\left(1 - \\frac{1}{2}\\right) + \\left(\\frac{1}{2} - \\frac{1}{3}\\right) + \\ldots$\nEverything cancels except the first and last parts\n$1 - \\frac{1}{${n + 1}} = ${ratio(n, n + 1)}$` : `$\\left(1 - \\frac{1}{3}\\right) + \\left(\\frac{1}{2} - \\frac{1}{4}\\right) + \\left(\\frac{1}{3} - \\frac{1}{5}\\right) + \\ldots$\nThe first two fractions and the last two are left\n$1 + \\frac{1}{2} - \\frac{1}{${n + 1}} - \\frac{1}{${n + 2}} = ${ratio(3 * (n + 1) * (n + 2) - 2 * (2 * n + 3), 2 * (n + 1) * (n + 2))}$` };
        },
        function sigmaUnknown(rng) {
            const p = ri(rng, 2, 6), n = ri(rng, 4, 9), c = signed(rng, 1, 9), T = n * (n + 1) / 2;
            return { clue: `$${sigma(1, n, `(pk ${c < 0 ? '-' : '+'} ${Math.abs(c)})`)} = ${p * T + n * c}$. Find $p$.`, ...tex(`p = ${p}`), worked: `$1 + 2 + \\ldots + ${n}$ is $${T}$\n$${T}p ${c < 0 ? '-' : '+'} ${Math.abs(c)} \\times ${n} = ${p * T + n * c}$\n$${T}p = ${p * T}$, so $p = ${p}$` };
        },
        function shiftSigma(rng) {
            const n = ri(rng, 10, 30), a = ri(rng, 4, 8);
            return { clue: `$${sigma(1, n, 'k^2')} = ${n * (n + 1) * (2 * n + 1) / 6}$. Find $${sigma(a, n, 'k^2')}$.`, ...amount(n * (n + 1) * (2 * n + 1) / 6 - (a - 1) * a * (2 * a - 1) / 6), worked: `Take away the terms from $k = 1$ to $k = ${a - 1}$\n$${terms(a - 1, k => `${k}^2`).join(' + ')} = ${(a - 1) * a * (2 * a - 1) / 6}$\n$${n * (n + 1) * (2 * n + 1) / 6} - ${(a - 1) * a * (2 * a - 1) / 6} = ${n * (n + 1) * (2 * n + 1) / 6 - (a - 1) * a * (2 * a - 1) / 6}$` };
        },
    ],
};

/** The ending of 21st, 22nd, 23rd, 24th. */
const suffix = (n) => (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

// ── Arithmetic sequences and series ─────────────────────────────────────────────
export const AP = {
    Easy: [
        function nthTerm(rng) {
            const a = signed(rng, 1, 20), d = signed(rng, 2, 9), n = ri(rng, 10, 50);
            return { clue: `Find the $${n}$${suffix(n)} term of the arithmetic sequence $${show([a, a + d, a + 2 * d])}, \\ldots$`, ...amount(a + (n - 1) * d), worked: `$a = ${a}$ and $d = ${d}$. $${a} + (${n} - 1) \\times ${br(d)} = ${a + (n - 1) * d}$` };
        },
        function isIt(rng) {
            const a = signed(rng, 1, 12), d = signed(rng, 2, 8), yes = rng() < 0.5, L = terms(4, i => a + (i - 1) * d); if (!yes) L[3] += rc(rng, [1, -1, 2]);
            return { clue: `Is $${show(L)}$ an arithmetic sequence? Give a reason.`, ...say(yes ? 'Yes' : 'No'), worked: `The differences are $${L[1] - L[0]}$, $${L[2] - L[1]}$ and $${L[3] - L[2]}$, which are ${yes ? '' : 'not '}all the same` };
        },
        function sumGiven(rng) {
            const a = ri(rng, 1, 20), d = ri(rng, 1, 8), n = ri(rng, 8, 30), l = a + (n - 1) * d;
            return { clue: `An arithmetic series has $${n}$ terms. The first is $${a}$ and the last is $${l}$. Find its sum.`, ...amount(n * (a + l) / 2), worked: `$S_n = \\frac{n}{2}(a + l)$: $\\frac{${n}}{2} \\times (${a} + ${l}) = ${n * (a + l) / 2}$` };
        },
        function formulaFor(rng) {
            const a = signed(rng, 1, 15), d = signed(rng, 2, 9);
            return { clue: `Find a formula for the $n$th term of $${show([a, a + d, a + 2 * d])}, \\ldots$`, ...tex(`a_n = ${lin(d, a - d, 'n')}`), worked: `$a = ${a}$ and $d = ${d}$. $a_n = ${a} + (n - 1) \\times ${br(d)}$. Expand: the constant is $${a} - ${br(d)} = ${a - d}$` };
        },
        function commonDifference(rng) {
            const a = signed(rng, 1, 20), d = signed(rng, 2, 9), n = ri(rng, 5, 12);
            return { clue: `An arithmetic sequence has $a_1 = ${a}$ and $a_{${n}} = ${a + (n - 1) * d}$. Find the common difference.`, ...amount(d), worked: `There are $${n - 1}$ steps: $\\frac{${a + (n - 1) * d} - ${br(a)}}{${n - 1}} = ${d}$` };
        },
    ],
    Medium: [
        function sumFormula(rng) {
            const a = signed(rng, 1, 15), d = signed(rng, 2, 7), n = ri(rng, 12, 40), S = n * (2 * a + (n - 1) * d) / 2;
            return { clue: `Find the sum of the first $${n}$ terms of $${show([a, a + d, a + 2 * d])}, \\ldots$`, ...amount(S), worked: `$S_n = \\frac{n}{2}[2a + (n - 1)d]$ with $a = ${a}$ and $d = ${d}$: $\\frac{${n}}{2} \\times (2 \\times ${br(a)} + ${n - 1} \\times ${br(d)}) = ${S}$` };
        },
        function twoTerms(rng) {
            const a = signed(rng, 1, 15), d = signed(rng, 2, 8), m = ri(rng, 3, 6), n = m + ri(rng, 3, 8), T = (k) => a + (k - 1) * d;
            return !T(m) || !T(n) ? null : { clue: `The $${m}$${suffix(m)} term of an arithmetic sequence is $${T(m)}$ and the $${n}$${suffix(n)} term is $${T(n)}$. Find $a$ and $d$.`, ...say(`$a = ${a}$, $d = ${d}$`), worked: `$${n - m}d = ${T(n)} - ${br(T(m))} = ${T(n) - T(m)}$, so $d = ${d}$. $a = ${T(m)} - ${m - 1} \\times ${br(d)} = ${a}$` };
        },
        function howManyTerms(rng) {
            const a = ri(rng, 1, 30), d = signed(rng, 2, 9), n = ri(rng, 12, 45), l = a + (n - 1) * d;
            return { clue: `How many terms are in the arithmetic sequence $${show([a, a + d, a + 2 * d])}, \\ldots, ${l}$?`, ...amount(n), worked: `$${a} + (n - 1) \\times ${br(d)} = ${l}$, so $n - 1 = ${n - 1}$ and $n = ${n}$` };
        },
        function savingsPlan(rng) {
            const a = 5 * ri(rng, 4, 20), d = 5 * ri(rng, 1, 6), n = ri(rng, 10, 24), [w, t] = rcFresh(rng, [['Asha saves', 'month'], ['Ben puts aside', 'week'], ['Chloe saves', 'fortnight'], ['Dan banks', 'week']], 'adv12 ap save'), S = n * (2 * a + (n - 1) * d) / 2;
            return { clue: `${w} $${cashTex(a)}$ in the first ${t} and $${cashTex(d)}$ more each ${t} than the one before. How much is saved altogether in $${n}$ ${t}s?`, answer: String(S), answerDisplay: cash(S), worked: `An arithmetic series with $a = ${a}$ and $d = ${d}$: $\\frac{${n}}{2} \\times (2 \\times ${a} + ${n - 1} \\times ${d}) = ${S}$` };
        },
        function rowsOfSeats(rng) {
            const a = ri(rng, 10, 24), d = ri(rng, 1, 4), n = ri(rng, 12, 30), l = a + (n - 1) * d;
            return { clue: `A theatre has $${n}$ rows. The front row has $${a}$ seats, and each row has $${d}$ more than the row in front. How many seats are in the back row, and in the theatre?`, ...say(`$${l}$ and $${n * (a + l) / 2}$`), worked: `Back row: $${a} + ${n - 1} \\times ${d} = ${l}$. Total: $\\frac{${n}}{2} \\times (${a} + ${l}) = ${n * (a + l) / 2}$` };
        },
        function middleTerm(rng) {
            const x = ri(rng, 2, 9), p = ri(rng, 2, 4), c1 = signed(rng, 1, 5), c2 = signed(rng, 1, 5), A = x + c1, B = p * x + c2, C = 2 * B - A, q = p + 1, r = C - q * x;
            return !r || 2 * p === q + 1 ? null : { clue: `$${lin(1, c1)}$, $${lin(p, c2)}$ and $${lin(q, r)}$ are consecutive terms of an arithmetic sequence. Find $x$.`, ...tex(`x = ${x}`), worked: `Twice the middle term equals the sum of the others: $2(${lin(p, c2)}) = ${lin(1, c1)} + ${lin(q, r)}$. $${lin(2 * p, 2 * c2)} = ${lin(q + 1, c1 + r)}$, so $x = ${x}$` };
        },
    ],
    Hard: [
        function sumFirstExceeds(rng) {
            const a = ri(rng, 1, 12), d = ri(rng, 2, 7), T = 100 * ri(rng, 3, 20), S = (n) => n * (2 * a + (n - 1) * d) / 2; let n = 1; while (S(n) <= T) n++;
            return S(n - 1) === T ? null : { clue: `How many terms of $${a} + ${a + d} + ${a + 2 * d} + \\ldots$ are needed for the sum to be more than $${T}$?`, ...amount(n), worked: `$\\frac{n}{2}[2 \\times ${a} + (n - 1) \\times ${d}] > ${T}$, so $${poly([0, 2 * a - d, d], 'n')} > ${2 * T}$\nThe quadratic formula gives $n > ${round((d - 2 * a + Math.sqrt((2 * a - d) ** 2 + 8 * d * T)) / (2 * d), 2)}$ or so\nSo $n = ${n}$: the sums are $S_{${n - 1}} = ${S(n - 1)}$ and $S_{${n}} = ${S(n)}$` };
        },
        function termAndSum(rng) {
            const a = signed(rng, 1, 12), d = signed(rng, 2, 7), m = ri(rng, 4, 9), n = 2 * ri(rng, 4, 10), T = a + (m - 1) * d, S = n / 2 * (2 * a + (n - 1) * d);
            return { clue: `An arithmetic series has $a_{${m}} = ${T}$ and $S_{${n}} = ${S}$. Find the first term and the common difference.`, ...say(`$a = ${a}$, $d = ${d}$`), worked: `$a + ${m - 1}d = ${T}$\n$${n / 2}(2a + ${n - 1}d) = ${S}$, so $2a + ${n - 1}d = ${S / (n / 2)}$\nTwice the first from the second: $${n - 1 - 2 * (m - 1)}d = ${S / (n / 2) - 2 * T}$, so $d = ${d}$ and $a = ${a}$`.replace(/\$(-?)1d/, '$$$1d').replace(/\$0d = 0\$/, '$0 = 0$') };
        },
        function multiplesSum(rng) {
            const k = ri(rng, 3, 9), lo = 100 * ri(rng, 1, 3), hi = lo + 100 * ri(rng, 1, 4), a = Math.ceil(lo / k) * k, l = Math.floor(hi / k) * k, n = (l - a) / k + 1;
            return { clue: `Find the sum of all multiples of $${k}$ from $${lo}$ to $${hi}$.`, ...amount(n * (a + l) / 2), worked: `The first is $${a}$ and the last is $${l}$\nNumber of terms: $\\frac{${l} - ${a}}{${k}} + 1 = ${n}$\n$\\frac{${n}}{2} \\times (${a} + ${l}) = ${n * (a + l) / 2}$` };
        },
        function firstNegative(rng) {
            const a = ri(rng, 40, 150), d = ri(rng, 3, 9), n = Math.floor(a / d) + 2, T = (k) => a - (k - 1) * d, N = n, S = (k) => k * (2 * a - (k - 1) * d) / 2;
            return a % d === 0 ? null : { clue: `Which is the first negative term of $${show([a, a - d, a - 2 * d])}, \\ldots$? Find the greatest value of $S_n$.`, ...say(`$a_{${N}} = ${T(N)}$, greatest sum $${S(N - 1)}$`), worked: `$${a} - ${d}(n - 1) < 0$ when $n - 1 > ${round(a / d, 2)}$, so $n = ${N}$\n$a_{${N}} = ${a} - ${d} \\times ${N - 1} = ${T(N)}$\nThe sum grows while the terms are positive: $S_{${N - 1}} = ${S(N - 1)}$`.replace(`> ${round(a / d, 2)}`, `> ${ratio(a, d)}`) };
        },
        function partOfSeries(rng) {
            const a = signed(rng, 1, 12), d = ri(rng, 2, 7), m = ri(rng, 5, 12), n = m + ri(rng, 6, 15), S = (k) => k * (2 * a + (k - 1) * d) / 2;
            return S(m) === 0 ? null : { clue: `An arithmetic sequence has $a = ${a}$ and $d = ${d}$. Find the sum of the terms from $a_{${m + 1}}$ to $a_{${n}}$.`, ...amount(S(n) - S(m)), worked: `Take $S_{${m}}$ away from $S_{${n}}$\n$S_{${n}} = ${S(n)}$ and $S_{${m}} = ${S(m)}$\n$${S(n)} - ${br(S(m))} = ${S(n) - S(m)}$` };
        },
        function logRows(rng) {
            const b = ri(rng, 12, 30), n = ri(rng, 5, b - 4), S = n * (2 * b - n + 1) / 2;
            return { clue: `Logs are stacked with $${b}$ in the bottom row and one fewer in each row above. There are $${S}$ logs. How many rows are there?`, ...amount(n), worked: `$\\frac{n}{2}[2 \\times ${b} - (n - 1)] = ${S}$, so $n^2 - ${2 * b + 1}n + ${2 * S} = 0$\n$(n - ${n})(n - ${2 * b + 1 - n}) = 0$\nA stack can't have more than $${b}$ rows, so $n = ${n}$` };
        },
    ],
};

// ── Geometric sequences and series ──────────────────────────────────────────────
const RATIOS = [2, 3, -2, [1, 2], [1, 3], -3, [3, 2], [2, 3], [-1, 2]];
const rTex = (r) => (/frac/.test(num(r)) ? `\\left(${num(r)}\\right)` : fval(r) < 0 ? `(${num(r)})` : num(r));
export const GP = {
    Easy: [
        function nthTermG(rng) {
            const r = rc(rng, [2, 3, -2, -3, 4]), a = ri(rng, 1, 6), n = ri(rng, 5, r === 2 || r === -2 ? 10 : 7);
            return { clue: `Find the $${n}$th term of the geometric sequence $${show([a, a * r, a * r * r])}, \\ldots$`, ...amount(a * r ** (n - 1)), worked: `$a = ${a}$ and $r = ${r}$. $${a} \\times ${br(r)}^{${n - 1}} = ${a * r ** (n - 1)}$` };
        },
        function commonRatio(rng) {
            const r = rc(rng, RATIOS), [p, q] = Array.isArray(r) ? r : [r, 1], a = q * q * ri(rng, 1, 6), L = [a, a * p / q, a * p * p / (q * q)];
            return { clue: `Find the common ratio of $${show(L)}, \\ldots$`, ...tex(num(r)), worked: `Divide a term by the one before it: $\\frac{${L[1]}}{${L[0]}} = ${num(r)}$` };
        },
        function kindOf(rng) {
            const t = ri(rng, 0, 2), a = ri(rng, 2, 6), d = ri(rng, 2, 5), L = t === 0 ? terms(4, i => a + (i - 1) * d) : t === 1 ? terms(4, i => a * d ** (i - 1)) : terms(4, i => a * i * i);
            return { clue: `Is $${show(L)}, \\ldots$ arithmetic, geometric or neither?`, ...say(['Arithmetic', 'Geometric', 'Neither'][t]), worked: [`Each term is $${d}$ more than the last`, `Each term is $${d}$ times the last`, `The differences $${L[1] - L[0]}$ and $${L[2] - L[1]}$ are not equal, and neither are the ratios $${ratio(L[1], L[0])}$ and $${ratio(L[2], L[1])}$`][t] };
        },
        function sumG(rng) {
            const r = rc(rng, [2, 3, 4]), a = ri(rng, 1, 6), n = ri(rng, 5, r === 2 ? 10 : 7), S = a * (r ** n - 1) / (r - 1);
            return { clue: `Find the sum of the first $${n}$ terms of $${a} + ${a * r} + ${a * r * r} + \\ldots$`, ...amount(S), worked: `$S_n = \\frac{a(r^n - 1)}{r - 1}$: $\\frac{${a} \\times (${r}^{${n}} - 1)}{${r} - 1} = ${S}$` };
        },
        function growthTerm(rng) {
            const a = 100 * ri(rng, 2, 9), r = rc(rng, [1.1, 1.2, 1.5, 0.8, 0.9, 0.5]), n = 3, v = round(a * r ** n, 4), w = rcFresh(rng, [['A colony of', 'bees'], ['A page has', 'readers'], ['A lake holds', 'fish'], ['A plant makes', 'parts']], 'adv12 gp grow');
            return { clue: `${w[0]} $${a}$ ${w[1]}. Each week the number is $${r}$ times the week before. Find the number after $${n}$ weeks, to the nearest whole number.`.replace('A colony of', 'A colony has'), ...amount(Math.round(v)), worked: `$${a} \\times ${r}^${n} ${eq(v, Math.round(v))} ${Math.round(v)}$` };
        },
    ],
    Medium: [
        function sumFraction(rng) {
            const r = rc(rng, [[1, 2], [1, 3], [-1, 2], [2, 3]]), n = ri(rng, 4, 6), a = ri(rng, 1, 5) * r[1] ** 2, [p, q] = r, top = q ** n - p ** n, S = fr(a * top, q ** (n - 1) * (q - p));
            return { clue: `Find the exact sum of the first $${n}$ terms of $${plus([a, a * p / q, a * p * p / (q * q)])} + \\ldots$`, ...tex(num(S)), worked: `$a = ${a}$, $r = ${num(r)}$ and $S_n = \\frac{a(1 - r^n)}{1 - r}$. $\\frac{${a} \\times \\left(1 - ${rTex(r)}^${n}\\right)}{1 - ${rTex(r)}} = ${num(S)}$` };
        },
        function whichTermG(rng) {
            const r = rc(rng, [2, 3, 5]), a = ri(rng, 1, 7), n = ri(rng, 5, r === 2 ? 12 : 7);
            return { clue: `Which term of $${show([a, a * r, a * r * r])}, \\ldots$ is $${thin(a * r ** (n - 1))}$?`, ...say(`Term number $${n}$`), worked: `$${a === 1 ? '' : `${a} \\times `}${r}^{n - 1} = ${a * r ** (n - 1)}$, so $${r}^{n - 1} = ${r ** (n - 1)}$. $n - 1 = ${n - 1}$, and $n = ${n}$` };
        },
        function twoTermsG(rng) {
            const r = rc(rng, [2, 3, -2, -3]), a = ri(rng, 1, 7), m = ri(rng, 2, 3), n = m + 3;
            return { clue: `A geometric sequence has $a_${m} = ${a * r ** (m - 1)}$ and $a_${n} = ${a * r ** (n - 1)}$. Find $a$ and $r$.`, ...say(`$a = ${a}$, $r = ${r}$`), worked: `$r^3 = \\frac{${a * r ** (n - 1)}}{${a * r ** (m - 1)}} = ${r ** 3}$, so $r = ${r}$. $a = ${a * r ** (m - 1)} \\div ${m === 2 ? br(r) : r ** 2} = ${a}$` };
        },
        function depreciate(rng) {
            const V = 1000 * ri(rng, 12, 60), p = rc(rng, [10, 15, 20, 25]), n = ri(rng, 3, 7), v = V * (1 - p / 100) ** n, w = rcFresh(rng, ['A car', 'A tractor', 'A printer', 'A boat', 'A van'], 'adv12 gp car');
            return onEdge(v, 0) ? null : { clue: `${w} costs $${cashTex(V)}$ and loses $${p}$% of its value each year. Find its value after $${n}$ years, to the nearest dollar.`, answer: String(Math.round(v)), answerDisplay: cash(Math.round(v)), worked: `A geometric sequence with $r = 1 - ${p / 100} = ${1 - p / 100}$: $${V} \\times ${1 - p / 100}^${n} ${eq(v, Math.round(v))} ${Math.round(v)}$` };
        },
        function geometricMean(rng) {
            const r = ri(rng, 2, 4), x = r * ri(rng, 1, 5), a = x / r, b = x * r;
            return { clue: `$${a}$, $x$ and $${b}$ are consecutive terms of a geometric sequence. Find the possible values of $x$.`, ...tex(`x = \\pm ${x}`), worked: `$\\frac{x}{${a}} = \\frac{${b}}{x}$, so $x^2 = ${a * b}$ and $x = \\pm ${x}$` };
        },
        function bouncing(rng) {
            const h = rc(rng, [2, 3, 4, 5, 8]), p = rc(rng, [60, 70, 75, 80, 50]), n = ri(rng, 3, 5), v = h * (p / 100) ** n;
            return onEdge(v, 2) ? null : { clue: `A ball is dropped from $${h}$ m. Each bounce reaches $${p}$% of the height before. How high is bounce number $${n}$, to the nearest centimetre?`, ...amount(round(v, 2).toFixed(2), ' m'), worked: `$${h} \\times ${p / 100}^${n} ${eq(v, round(v, 2))} ${eq(v, round(v, 2)) === '=' ? round(v, 2) : round(v, 2).toFixed(2)}$` };
        },
    ],
    Hard: [
        function firstOver(rng) {
            const a = ri(rng, 2, 9), r = rc(rng, [1.5, 2, 3, 1.2]), T = 1000 * ri(rng, 1, 50), x = Math.log(T / a) / Math.log(r) + 1, n = Math.ceil(x);
            return Math.abs(x - Math.round(x)) < 0.02 ? null : { clue: `A geometric sequence has $a = ${a}$ and $r = ${r}$. Which is the first term greater than $${thin(T)}$?`, ...say(`Term number $${n}$`), worked: `$${a} \\times ${r}^{n - 1} > ${T}$\n$n - 1 > \\frac{\\ln ${ratio(T, a).includes('frac') ? `\\left(${ratio(T, a)}\\right)` : T / a}}{\\ln ${r}} \\approx ${(x - 1).toFixed(2)}$\n$n > ${x.toFixed(2)}$, so $n = ${n}$` };
        },
        function sumUnknownN(rng) {
            const r = rc(rng, [2, 3]), a = ri(rng, 1, 6), n = ri(rng, 6, r === 2 ? 11 : 8), S = a * (r ** n - 1) / (r - 1);
            return { clue: `The sum of the first $n$ terms of $${a} + ${a * r} + ${a * r * r} + \\ldots$ is $${thin(S)}$. Find $n$.`, ...tex(`n = ${n}`), worked: `$\\frac{${a}(${r}^n - 1)}{${r - 1}} = ${S}$\n$${r}^n = ${r ** n}$\n$${r ** n} = ${r}^{${n}}$, so $n = ${n}$`.replace(/\{1\(/, '{(') };
        },
        function apAndGp(rng) {
            const [a, d, r] = rc(rng, [[2, 6, 4], [1, 4, 5], [3, 6, 3], [1, 2, 3], [4, 8, 3], [2, 2, 2], [5, 10, 3], [3, 12, 5]]);   // a, a+d, and a+kd geometric: (a+d)^2 = a(a+kd)
            const g = a * r, h = a * r * r, k = (h - a) / d;
            return a + d !== g || !Number.isInteger(k) ? null : { clue: `The first, second and $${k + 1}$${suffix(k + 1)} terms of an arithmetic sequence with first term $${a}$ form a geometric sequence. The common difference is not $0$. Find it.`, ...tex(`d = ${d}`), worked: `$(${a} + d)^2 = ${a}(${a} + ${k}d)$\n$d^2 + ${2 * a}d = ${a * k}d$\n$d$ is not $0$, so $d = ${a * k} - ${2 * a} = ${d}$`.replace('= 1(1 +', '= (1 +') };
        },
        function ratioFromSums(rng) {
            const r = rc(rng, [2, 3, 4, 5, -2, -3]), a = ri(rng, 1, 6), S2 = a * (1 + r), S4 = S2 * (1 + r * r);
            return { clue: `The sum of the first two terms of a geometric series is $${S2}$, and the sum of the first four terms is $${S4}$. Find the two possible common ratios.`, ...say(`$r = ${Math.abs(r)}$ or $r = -${Math.abs(r)}$`), worked: `$S_2 = a(1 + r)$ and $S_4 = a(1 + r)(1 + r^2)$\nDivide: $1 + r^2 = ${S4} \\div ${S2 < 0 ? `(${S2})` : S2} = ${1 + r * r}$\n$r^2 = ${r * r}$, so $r = ${Math.abs(r)}$ or $r = -${Math.abs(r)}$` };
        },
        function proveIdentity(rng) {
            const n = ri(rng, 4, 8), x = ri(rng, 2, 4);
            return { clue: `Use the sum of a geometric series to show that $x^${n} - 1 = (x - 1)(x^${n - 1} + \\ldots + x + 1)$ for $x \\ne 1$. Hence write $${x}^${n} - 1$ as a product of two factors, each greater than ${x === 2 ? '$0$' : '$1$'}.`, ...tex(`${x - 1} \\times ${(x ** n - 1) / (x - 1)}`), worked: `$1 + x + \\ldots + x^${n - 1}$ has $a = 1$, $r = x$ and $${n}$ terms\nIts sum is $\\frac{x^${n} - 1}{x - 1}$, and multiplying by $x - 1$ gives the result\n$${x}^${n} - 1 = ${x ** n - 1} = ${x - 1} \\times ${(x ** n - 1) / (x - 1)}$` };
        },
    ],
};

// ── Limiting sums ───────────────────────────────────────────────────────────────
const SMALL = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [-1, 2], [-1, 3], [-2, 3], [-1, 4]];
const limitOf = (a, [p, q]) => fr(a * q, q - p);
export const LIMITS = {
    Easy: [
        function hasLimit(rng) {
            const r = rc(rng, [...SMALL, 2, -1, [3, 2], [-3, 2], 1.05, 0.95, -0.9]), v = Array.isArray(r) ? r[0] / r[1] : r, yes = Math.abs(v) < 1;
            return { clue: `A geometric series has $r = ${Array.isArray(r) ? num(r) : r}$. Does it have a limiting sum?`, ...say(yes ? 'Yes' : 'No'), worked: `There is a limiting sum only when $|r| < 1$, and here $|r|$ is ${yes ? 'less than $1$' : 'not less than $1$'}` };
        },
        function limitFrom(rng) {
            const r = rc(rng, SMALL), a = ri(rng, 1, 12), S = limitOf(a, r);
            return { clue: `Find the limiting sum of a geometric series with $a = ${a}$ and $r = ${num(r)}$.`, ...tex(num(S)), worked: `$S = \\frac{a}{1 - r}$: $1 - ${r[0] < 0 ? `\\left(${num(r)}\\right)` : num(r)} = ${num(fr(r[1] - r[0], r[1]))}$, and $${a} \\div ${num(fr(r[1] - r[0], r[1]))} = ${num(S)}$` };
        },
        function limitSeries(rng) {
            const r = rc(rng, SMALL), [p, q] = r, a = q * q * ri(rng, 1, 4), L = [a, a * p / q, a * p * p / (q * q)], S = limitOf(a, r);
            return { clue: `Find the limiting sum of $${plus(L)} ${p < 0 ? '-' : '+'} \\ldots$`, ...tex(num(S)), worked: `$a = ${a}$ and $r = ${num(r)}$. $\\frac{${a}}{1 - ${p < 0 ? `\\left(${num(r)}\\right)` : num(r)}} = ${num(S)}$` };
        },
        function getsCloser(rng) {
            const q = ri(rng, 2, 9), a = ri(rng, 2, 9);
            return { clue: `For the sequence $a_n = ${a} \\times \\left(\\frac{1}{${q}}\\right)^{n - 1}$, what value does $a_n$ approach as $n$ gets very large?`, ...amount(0), worked: `Each term is $\\frac{1}{${q}}$ of the one before, so the terms get closer and closer to $0$` };
        },
    ],
    Medium: [
        function recurring(rng) {
            const two = rng() < 0.5, d = two ? ri(rng, 12, 98) : ri(rng, 1, 8), q = two ? 99 : 9;
            return d % 11 === 0 && two ? null : { clue: `Write $0.${two ? `\\dot{${String(d)[0]}}\\dot{${String(d)[1]}}` : `\\dot{${d}}`}$ as the limiting sum of a geometric series, and hence as a fraction.`, ...tex(ratio(d, q)), worked: `It is $${two ? `\\frac{${d}}{100} + \\frac{${d}}{10000}` : `\\frac{${d}}{10} + \\frac{${d}}{100}`} + \\ldots$, with $r = \\frac{1}{${two ? 100 : 10}}$. $\\frac{${d}}{${two ? 100 : 10}} \\div \\frac{${q}}{${two ? 100 : 10}} = ${ratio(d, q)}$` };
        },
        function findFirst(rng) {
            const r = rc(rng, SMALL), a = ri(rng, 1, 20), S = limitOf(a, r);
            return { clue: `A geometric series has a limiting sum of $${num(S)}$ and $r = ${num(r)}$. Find the first term.`, ...amount(a), worked: `$a = S(1 - r)$: $${num(S)} \\times ${num(fr(r[1] - r[0], r[1]))} = ${a}$` };
        },
        function findRatio(rng) {
            const r = rc(rng, SMALL), a = (r[1] - r[0]) * ri(rng, 1, 5), S = a * r[1] / (r[1] - r[0]);
            return { clue: `A geometric series has first term $${a}$ and limiting sum $${S}$. Find the common ratio.`, ...tex(num(r)), worked: `$\\frac{${a}}{1 - r} = ${S}$, so $1 - r = ${ratio(a, S)}$ and $r = ${num(r)}$` };
        },
        function ballTravel(rng) {
            const [p, q] = rc(rng, [[1, 2], [3, 4], [2, 3], [3, 5], [4, 5]]), h = q * ri(rng, 1, 3), D = h + 2 * h * p / (q - p);
            return !Number.isInteger(D) ? null : { clue: `A ball is dropped from $${h}$ m and always bounces to $\\frac{${p}}{${q}}$ of its last height. How far does it travel before it stops?`, ...amount(D, ' m'), worked: `After the first $${h}$ m, each bounce goes up and down. Up: $\\frac{${h * p / q}}{1 - \\frac{${p}}{${q}}} = ${h * p / (q - p)}$. Total: $${h} + 2 \\times ${h * p / (q - p)} = ${D}$` };
        },
        function valuesOfX(rng) {
            const b = ri(rng, 2, 6), two = rng() < 0.5;
            return two ? { clue: `For what values of $x$ does $1 + ${b}x + ${b * b}x^2 + \\ldots$ have a limiting sum?`, ...tex(`-\\frac{1}{${b}} < x < \\frac{1}{${b}}`), worked: `$r = ${b}x$, so $-1 < ${b}x < 1$. Divide by $${b}$` } : { clue: `For what values of $x$ does $1 + (x - ${b}) + (x - ${b})^2 + \\ldots$ have a limiting sum?`, ...tex(`${b - 1} < x < ${b + 1}`), worked: `$r = x - ${b}$, so $-1 < x - ${b} < 1$. Add $${b}$ to each part: $-1 + ${b} = ${b - 1}$ and $1 + ${b} = ${b + 1}$` };
        },
    ],
    Hard: [
        function withinOf(rng) {
            const q = rc(rng, [2, 3, 4]), a = ri(rng, 1, 9) * (q - 1), S = a * q / (q - 1), e = rc(rng, [0.01, 0.001]), x = Math.log(S / e) / Math.log(q), n = Math.ceil(x);
            return Math.abs(x - Math.round(x)) < 0.02 ? null : { clue: `A geometric series has $a = ${a}$ and $r = \\frac{1}{${q}}$. How many terms are needed for the sum to be within $${e}$ of the limiting sum?`, ...amount(n), worked: `Limiting sum: $${a} \\div ${ratio(q - 1, q)} = ${S}$. The difference from $S_n$ is $${S}\\left(\\frac{1}{${q}}\\right)^n$\n$${S}\\left(\\frac{1}{${q}}\\right)^n < ${e}$, so $${q}^n > ${round(S / e, 0)}$\n$n > \\frac{\\ln ${round(S / e, 0)}}{\\ln ${q}} \\approx ${x.toFixed(2)}$, so $n = ${n}$` };
        },
        function sumAndSecond(rng) {
            const [p, q] = rc(rng, [[1, 4], [1, 3], [2, 5], [1, 5], [3, 8]]), k = ri(rng, 1, 3), S = q * q * k, a = S * (q - p) / q, b = a * p / q;   // a second = S r(1-r)
            const r2 = [q - p, q];
            return !Number.isInteger(b) ? null : { clue: `A geometric series has a second term of $${b}$ and a limiting sum of $${S}$. Find the two possible values of $r$.`, ...say(`$r = ${num([p, q])}$ or $r = ${num(r2)}$`), worked: `$ar = ${b}$ and $a = ${S}(1 - r)$, so $${S}r(1 - r) = ${b}$\n$${S}r^2 - ${S}r + ${b} = 0$, or $${poly([p * (q - p), -q * q, q * q], 'r')} = 0$\n$${factorsQ(q, p)} = 0$, so $r = ${num([p, q])}$ or $r = ${num(r2)}$` };
        },
        function trigSeries(rng) {
            const [f, g, w] = rcFresh(rng, [['\\sin^2 x', '\\sec^2 x', '1 - \\sin^2 x = \\cos^2 x'], ['\\cos^2 x', '\\operatorname{cosec}^2 x', '1 - \\cos^2 x = \\sin^2 x'], ['-\\tan^2 x', '\\cos^2 x', '1 + \\tan^2 x = \\sec^2 x']], 'adv12 trig gp');
            return { clue: `$0 < x < \\frac{\\pi}{4}$. Show that the limiting sum of $1 ${f[0] === '-' ? '-' : '+'} ${f.replace('-', '')} + ${f.replace('-', '').replace('^2', '^4')} ${f[0] === '-' ? '-' : '+'} \\ldots$ exists, and find it in simplest form.`, ...tex(g), worked: `$r = ${f}$, and $|r| < 1$ for these values of $x$\nThe limiting sum is $\\frac{1}{1 ${f[0] === '-' ? '+' : '-'} ${f.replace('-', '')}}$\n$${w}$, so the sum is $${g}$` };
        },
        function squaresInside(rng) {
            const s = 2 * ri(rng, 2, 10);
            return { clue: `A square has sides of $${s}$ cm. The midpoints of its sides are joined to make a second square, and so on forever. Find the sum of the areas of all the squares, and the exact sum of their perimeters.`, ...say(`$${2 * s * s}$ cm², $${4 * s}(2 + \\sqrt{2})$ cm`), worked: `Areas: $a = ${s * s}$ and $r = \\frac{1}{2}$, so the sum is $${s * s} \\div \\frac{1}{2} = ${2 * s * s}$\nPerimeters: $a = ${4 * s}$ and $r = \\frac{1}{\\sqrt{2}}$\nSum: $\\frac{${4 * s}}{1 - \\frac{1}{\\sqrt{2}}} = ${4 * s}(2 + \\sqrt{2})$` };
        },
    ],
};
function factorsQ(q, p) { return `(${lin(q, -p, 'r')})(${lin(q, p - q, 'r')})`; }
