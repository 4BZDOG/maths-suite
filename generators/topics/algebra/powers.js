// =============================================================
// generators/topics/algebra/powers.js
// The written questions on powers, square and cube roots, and the zero index (Indices, Stage 4; zero index also Stage 5).
//   Easy   — the meaning of the notation: one power, one root or one zero index
//   Medium — two steps: a power inside an expression, a root between two whole numbers, brackets and a zero index
//   Hard   — work backwards, compare several values, explain a mistake or use a pattern
// Kinds in a Medium5 or Hard5 list use pronumerals or negative indices, so they are for Stage 5 only.
// =============================================================
import { mcq, pickName, rc, ri, shuffled } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { dollars, fraction, number } from '../../shared/answers.js';
import { groupLong } from '../../shared/number.js';
import { forStage } from '../../shared/growingPatterns.js';
import { andList, listed } from '../../shared/factors.js';
import { pow, repeated, root, rootSteps, valueSteps } from '../../shared/powers.js';

const attempt = firstOf(400);
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const signed = (n) => (n < 0 ? `(${n})` : `${n}`);
/** A power with a value that a student can work out by hand. */
const power = (rng, { bases = [2, 10], index = [2, 4], most = 1000 } = {}) => { const b = ri(rng, ...bases), e = ri(rng, ...index), v = b ** e; return v <= most ? { b, e, v } : null; };
/** An answer that is a power and its value: "$2^{6} = 64$". */
const powerAnswer = (b, e) => ({ answer: String(b ** e), answerDisplay: `$${pow(b, e)} = ${groupLong(b ** e)}$` });
/** Several expressions to put in order, when their values are all different and not already in order. */
const inOrder = (items) => { const sorted = [...items].sort((a, b) => a.v - b.v); return new Set(items.map(i => i.v)).size === items.length && sorted.some((s, i) => s !== items[i]) ? sorted : null; };
const orderAnswer = (sorted) => ({ answer: sorted.map(i => i.plain).join(', '), answerDisplay: sorted.map(i => `$${i.tex}$`).join(', ') });
const P = (b, e) => ({ tex: pow(b, e), plain: `${b}^${e}`, v: b ** e });
const TO_ORDER = range(2, 10).flatMap(b => range(2, 6).map(e => P(b, e))).filter(p => p.v > 15 && p.v < 300);

// ── Powers ───────────────────────────────────────────────────────────────────
// Something that multiplies by the same number each time, and how many there are after n times.
const GROWS = [
    { b: 2, says: 'A cell splits into $2$ cells every hour.', ask: (n) => `How many cells are there $${n}$ hours after there was one cell?`, n: [4, 9] },
    { b: 2, says: 'A sheet of paper is folded in half again and again.', ask: (n) => `How many layers are there after $${n}$ folds?`, n: [3, 6] },
    { b: 3, says: 'On day $1$, a message is sent to $3$ people. Each day, everyone who got it the day before sends it to $3$ new people.', ask: (n) => `How many people get it on day $${n}$?`, n: [3, 6] },
    { b: 4, says: 'One square is cut into $4$ equal squares. Then every piece is cut into $4$ equal squares, and so on.', ask: (n) => `How many squares are there after $${n}$ rounds of cutting?`, n: [3, 5] },
    { b: 5, says: 'A plant has $5$ branches. Each branch has $5$ stems, each stem has $5$ twigs and each twig has $5$ leaves.', ask: () => 'How many leaves are there?', n: [4, 4] },
    { b: 10, says: 'Each code uses the digits $0$ to $9$, and digits can repeat.', ask: (n) => `How many codes have $${n}$ digits?`, n: [3, 6] },
];
const LAST = { 2: [2, 4, 8, 6], 3: [3, 9, 7, 1], 7: [7, 9, 3, 1], 8: [8, 4, 2, 6], 4: [4, 6], 9: [9, 1] };

const EVALUATE = {
    Easy: [
        function value(rng) {
            const p = power(rng);
            return p ? { clue: rc(rng, [`What is the value of $${pow(p.b, p.e)}$?`, `Evaluate $${pow(p.b, p.e)}$.`, `Work out $${pow(p.b, p.e)}$.`]), ...number(p.v), worked: valueSteps(p.b, p.e) } : null;
        },
        function toIndex(rng) {
            const b = ri(rng, 2, 12), e = ri(rng, 3, 7);
            return { clue: rc(rng, [`Write $${repeated(b, e)}$ in index form.`, `Use an index to write $${repeated(b, e)}$ in a shorter way.`]), answer: `${b}^${e}`, answerDisplay: `$${pow(b, e)}$`, worked: `There are $${e}$ factors of $${b}$, so it is $${pow(b, e)}$` };
        },
        function expand(rng) {
            const b = ri(rng, 2, 12), e = ri(rng, 3, 6);
            return { clue: `Write $${pow(b, e)}$ as a product without an index.`, answer: Array(e).fill(b).join(' × '), answerDisplay: `$${repeated(b, e)}$`, worked: `The index is $${e}$, so there are $${e}$ factors of $${b}$: $${repeated(b, e)}$` };
        },
        function baseAndIndex(rng) {
            const b = ri(rng, 2, 12), e = ri(rng, 2, 9);
            return b === e ? null : { clue: `Which number is the base and which is the index in $${pow(b, e)}$?`, answer: `base ${b}, index ${e}`, answerDisplay: `base $${b}$, index $${e}$`, worked: `The base is the number that is multiplied, $${b}$. The index says how many times it is used, $${e}$` };
        },
        function squared(rng) {
            const cube = rng() < 0.4, b = cube ? ri(rng, 2, 6) : ri(rng, 3, 12), e = cube ? 3 : 2;
            return { clue: rc(rng, [`What is $${b}$ ${cube ? 'cubed' : 'squared'}?`, `What is the ${cube ? 'cube' : 'square'} of $${b}$?`]), ...number(b ** e), worked: valueSteps(b, e) };
        },
        function ofTen(rng) {
            const e = ri(rng, 2, 7), v = groupLong(10 ** e);
            return rng() < 0.5 ? { clue: `Write $${pow(10, e)}$ as an ordinary number.`, ...number(10 ** e), worked: `$${pow(10, e)}$ is a $1$ followed by $${e}$ zeros, $${v}$` } : { clue: `Write $${v}$ as a power of $10$.`, answer: `10^${e}`, answerDisplay: `$${pow(10, e)}$`, worked: `$${v}$ has $${e}$ zeros after the $1$, so it is $${pow(10, e)}$` };
        },
        function inWords(rng) {
            const p = power(rng, { bases: [2, 6], index: [3, 5], most: 700 });
            return p ? { clue: `Write "$${p.b}$ to the power of $${p.e}$" in index form, then find its value.`, ...powerAnswer(p.b, p.e), worked: valueSteps(p.b, p.e) } : null;
        },
    ],
    Medium: [
        function inside(rng) {
            const p = power(rng, { bases: [2, 9], index: [2, 4], most: 130 }), q = power(rng, { bases: [2, 6], index: [2, 3], most: 130 }), k = ri(rng, 2, 9);
            if (!p || !q || p.b === q.b) return null;
            const A = pow(p.b, p.e), B = pow(q.b, q.e);
            const [tex, v, step] = rc(rng, [
                [`${k} \\times ${A}`, k * p.v, `${k} \\times ${p.v}`], [`${k} + ${A}`, k + p.v, `${k} + ${p.v}`], [`${A} - ${B}`, p.v - q.v, `${p.v} - ${q.v}`],
                [`${A} + ${B}`, p.v + q.v, `${p.v} + ${q.v}`], [`${A} \\times ${B}`, p.v * q.v, `${p.v} \\times ${q.v}`], [`${100 * Math.ceil(p.v / 100)} - ${A}`, 100 * Math.ceil(p.v / 100) - p.v, `${100 * Math.ceil(p.v / 100)} - ${p.v}`],
            ]);
            return v > 0 && v < 2000 ? { clue: rc(rng, [`Evaluate $${tex}$.`, `What is the value of $${tex}$?`]), ...number(v), worked: `Work out ${tex.includes(A) && tex.includes(B) ? 'the powers' : 'the power'} first: $${step} = ${v}$` } : null;
        },
        function bracket(rng) {
            const a = ri(rng, 2, 12), b = ri(rng, 1, 9), minus = rng() < 0.5, c = minus ? a - b : a + b, e = ri(rng, 2, 4);
            return c > 1 && c ** e <= 1000 && a !== b ? { clue: `Evaluate $(${a} ${minus ? '-' : '+'} ${b})^{${e}}$.`, ...number(c ** e), worked: `The brackets come first: $${pow(c, e)} = ${repeated(c, e)} = ${c ** e}$` } : null;
        },
        function asPower(rng) {
            const p = power(rng, { bases: [2, 10], index: [2, 7], most: 1024 });
            return p && p.v > 15 ? { clue: rc(rng, [`Write $${p.v}$ as a power of $${p.b}$.`, `Which power of $${p.b}$ is equal to $${p.v}$?`]), answer: `${p.b}^${p.e}`, answerDisplay: `$${pow(p.b, p.e)}$`, worked: `$${repeated(p.b, p.e)} = ${p.v}$, so $${p.v} = ${pow(p.b, p.e)}$` } : null;
        },
        function larger(rng) {
            const a = ri(rng, 2, 7), b = ri(rng, 2, 7), x = a ** b, y = b ** a;
            if (a === b || x === y || Math.max(x, y) > 2200) return null;
            const [B, E] = x > y ? [a, b] : [b, a];
            return { clue: `Which is larger, $${pow(a, b)}$ or $${pow(b, a)}$? Give a reason.`, answer: `${B}^${E}`, answerDisplay: `$${pow(B, E)}$, because $${Math.max(x, y)} > ${Math.min(x, y)}$`, worked: `$${pow(a, b)} = ${x}$ and $${pow(b, a)} = ${y}$, so $${pow(B, E)}$ is larger` };
        },
        function missingBase(rng) {
            const p = power(rng, { bases: [2, 10], index: [3, 5], most: 1024 });
            return p ? { clue: `What whole number belongs in the box to make $\\square^{${p.e}} = ${p.v}$ true?`, ...number(p.b), worked: `$${repeated(p.b, p.e)} = ${p.v}$, so the base is $${p.b}$` } : null;
        },
        function missingIndex(rng) {
            const p = power(rng, { bases: [2, 10], index: [3, 8], most: 6600 });
            return p ? { clue: `Find the value of $n$ if $${p.b}^{n} = ${groupLong(p.v)}$.`, ...{ answer: String(p.e), answerDisplay: `$n = ${p.e}$` }, worked: `Multiply by $${p.b}$ until you reach $${groupLong(p.v)}$: $${repeated(p.b, p.e)} = ${groupLong(p.v)}$, so $n = ${p.e}$` } : null;
        },
        function grows(rng) {
            const G = rc(rng, GROWS), n = ri(rng, ...G.n);
            return { clue: `${G.says} ${G.ask(n)} Write your answer as a power and as a number.`, ...powerAnswer(G.b, n), worked: `Multiply by $${G.b}$ each time. There are $${n}$ factors of $${G.b}$, so it is $${pow(G.b, n)} = ${groupLong(G.b ** n)}$` };
        },
        function negative(rng) {
            const b = ri(rng, 2, 10), e = ri(rng, 2, 4), v = b ** e, odd = e % 2;
            if (v > 1000) return null;
            return rng() < 0.65 ? { clue: rc(rng, [`Evaluate $(-${b})^{${e}}$.`, `What is the value of $(-${b})^{${e}}$?`]), ...number(odd ? -v : v), worked: `$(-${b})^{${e}} = ${Array(e).fill(`(-${b})`).join(' \\times ')} = ${odd ? -v : v}$. An ${odd ? 'odd' : 'even'} number of negative factors gives a ${odd ? 'negative' : 'positive'} number` }
                : { clue: `Evaluate $-${b}^{${e}}$.`, ...number(-v), worked: `The index applies only to $${b}$: $-${b}^{${e}} = -(${repeated(b, e)}) = -${v}$` };
        },
    ],
    Hard: [
        function steps(rng) {
            const [a, b, c] = [ri(rng, 2, 6), ri(rng, 2, 6), ri(rng, 2, 5)], [m, n] = [ri(rng, 2, 4), ri(rng, 2, 3)], A = a ** m, B = b ** n, k = ri(rng, 2, 9);
            if (a === b || A > 260 || B > 220) return null;
            const [tex, v, step] = rc(rng, [
                [`\\dfrac{${pow(a, m)} + ${k}}{${pow(b, n)}}`, (A + k) / B, `\\dfrac{${A} + ${k}}{${B}} = \\dfrac{${A + k}}{${B}}`],
                [`(${pow(a, m)} - ${k})^{2} \\div ${c}`, (A - k) ** 2 / c, `(${A} - ${k})^{2} \\div ${c} = ${A - k}^{2} \\div ${c}`],
                [`${k} \\times ${pow(a, m)} - ${pow(b, n)}`, k * A - B, `${k} \\times ${A} - ${B} = ${k * A} - ${B}`],
                [`${pow(a, m)} + ${k} \\times ${pow(b, n)} - ${c}`, A + k * B - c, `${A} + ${k} \\times ${B} - ${c} = ${A} + ${k * B} - ${c}`],
            ]);
            return Number.isInteger(v) && v > 1 && v < 1500 ? { clue: rc(rng, [`Evaluate $${tex}$.`, `Work out $${tex}$. Show each step.`]), ...number(v), worked: `$${step} = ${v}$` } : null;
        },
        function signs(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 2, 6), m = ri(rng, 2, 3), n = ri(rng, 2, 3), A = (-a) ** m, B = b ** n;
            const [tex, v, step] = rc(rng, [
                [`(-${a})^{${m}} + ${pow(b, n)}`, A + B, `${A} + ${B}`], [`(-${a})^{${m}} - ${pow(b, n)}`, A - B, `${A} - ${B}`],
                [`-${a}^{2} + (-${b})^{2}`, -a * a + b * b, `-${a * a} + ${b * b}`], [`(-${a})^{${m}} \\times (-${b})^{${n}}`, A * (-b) ** n, `${A} \\times ${signed((-b) ** n)}`],
            ]);
            return a !== b && Math.abs(v) < 1500 && v !== 0 ? { clue: `Evaluate $${tex}$.`, ...number(v), worked: `$${tex} = ${step} = ${v}$` } : null;
        },
        function lastDigit(rng) {
            const b = Number(rc(rng, Object.keys(LAST))), c = LAST[b], n = ri(rng, 11, 60), d = c[(n - 1) % c.length], left = n % c.length;
            return { clue: `The powers $${pow(b, 1)}$, $${pow(b, 2)}$, $${pow(b, 3)}$ and so on end in the digits $${[0, 1, 2, 3, 4, 5].map(i => c[i % c.length]).join(', ')}, \\dots$ What is the last digit of $${pow(b, n)}$?`, ...number(d), worked: `The last digits repeat every $${c.length}$ powers. $${n} = ${c.length} \\times ${Math.floor(n / c.length)}${left ? ` + ${left}` : ''}$, so $${pow(b, n)}$ ends like $${pow(b, left || c.length)}$, in $${d}$` };
        },
        function workBack(rng) {
            const p = power(rng, { bases: [2, 6], index: [2, 6], most: 750 }), k = ri(rng, 2, 9);
            if (!p) return null;
            const [eq, step] = rc(rng, [[`${p.b}^{n} + ${k} = ${p.v + k}`, `${p.b}^{n} = ${p.v + k} - ${k} = ${p.v}`], [`${k} \\times ${p.b}^{n} = ${k * p.v}`, `${p.b}^{n} = ${k * p.v} \\div ${k} = ${p.v}`], [`${p.v + 10 * k} - ${p.b}^{n} = ${10 * k}`, `${p.b}^{n} = ${p.v + 10 * k} - ${10 * k} = ${p.v}`]]);
            return p.b !== k && k * p.v < 3000 ? { clue: rc(rng, [`Find the value of $n$ if $${eq}$.`, `What value of $n$ makes $${eq}$ true?`]), answer: String(p.e), answerDisplay: `$n = ${p.e}$`, worked: `$${step}$, and $${pow(p.b, p.e)} = ${p.v}$, so $n = ${p.e}$` } : null;
        },
        function order(rng) {
            const items = shuffled(rng, TO_ORDER).slice(0, 4), sorted = inOrder(items);
            return sorted ? { clue: rc(rng, [`Write ${andList(items.map(i => i.tex))} in order, smallest first.`, `Put ${andList(items.map(i => i.tex))} in order from smallest to largest.`]), ...orderAnswer(sorted), worked: `$${items.map(i => `${i.tex} = ${i.v}`).join('$, $')}$` } : null;
        },
        function mistake(rng) {
            const b = ri(rng, 2, 9), e = ri(rng, 3, 5), v = b ** e;
            return v <= 1000 && b !== e ? { clue: `${pickName(rng)} says that $${pow(b, e)} = ${b * e}$. What mistake have they made? Find the correct value.`, answer: String(v), answerDisplay: `They worked out $${b} \\times ${e}$; $${pow(b, e)} = ${v}$`, worked: `$${pow(b, e)}$ means $${repeated(b, e)} = ${v}$, not $${b} \\times ${e} = ${b * e}$` } : null;
        },
        function altogether(rng) {
            const b = ri(rng, 2, 5), n = ri(rng, 3, 5), t = range(1, n).map(i => b ** i), total = t.reduce((x, y) => x + y);
            return total < 1500 ? { clue: `In round $1$ of a chain letter, one person writes to $${b}$ people. In each later round, everyone who has just had a letter writes to $${b}$ new people. How many letters are sent altogether in the first $${n}$ rounds?`, ...number(total), worked: `$${range(1, n).map(i => pow(b, i)).join(' + ')} = ${t.join(' + ')} = ${total}$` } : null;
        },
        function firstOver(rng) {
            const b = ri(rng, 2, 9), top = rc(rng, [100, 200, 300, 500, 600, 1000, 2000]), e = range(1, 12).find(k => b ** k > top);
            return b ** e < 9000 && b ** (e - 1) !== top ? { clue: `What is the smallest power of $${b}$ that is greater than $${groupLong(top)}$? Write it in index form and as a number.`, ...powerAnswer(b, e), worked: `$${pow(b, e - 1)} = ${groupLong(b ** (e - 1))}$ is too small, and $${pow(b, e)} = ${groupLong(b ** e)}$` } : null;
        },
    ],
};

// ── Square and cube roots ────────────────────────────────────────────────────
// Two numbers that add up to a square number.
const SUMS = [[9, 16], [36, 64], [25, 144], [64, 225], [16, 33], [5, 20], [7, 18], [12, 24], [30, 34], [40, 60], [19, 30], [51, 70]];
/** Two whole numbers next to each other that the root of N is between. */
const between = (N, n) => { const k = Math.floor(N ** (1 / n) + 1e-9); return [k, k + 1]; };
const notWhole = (rng, lo, hi, n) => { const N = ri(rng, lo, hi), [k, m] = between(N, n); return k ** n === N || m ** n === N ? null : { N, k, m }; };

const ROOTS = {
    Easy: [
        function value(rng) {
            const cube = rng() < 0.35, r = cube ? rc(rng, [1, 2, 3, 4, 5, 10]) : ri(rng, 2, 12), n = cube ? 3 : 2;
            return { clue: rc(rng, [`What is $${root(r ** n, n)}$?`, `Evaluate $${root(r ** n, n)}$.`]), ...number(r), worked: rootSteps(r, n) };
        },
        function inWords(rng) {
            const cube = rng() < 0.4, r = cube ? rc(rng, [2, 3, 4, 5, 10]) : ri(rng, 3, 12), n = cube ? 3 : 2, N = r ** n;
            return { clue: rc(rng, [`What is the ${cube ? 'cube' : 'square'} root of $${groupLong(N)}$?`, cube ? `Which number, cubed, gives $${groupLong(N)}$?` : `Which positive number, multiplied by itself, gives $${N}$?`]), ...number(r), worked: rootSteps(r, n) };
        },
        function reverse(rng) {
            const cube = rng() < 0.4, r = cube ? ri(rng, 4, 12) : ri(rng, 11, 30), n = cube ? 3 : 2, N = groupLong(r ** n);
            return { clue: `$${pow(r, n)} = ${N}$. What is $${root(N, n)}$?`, ...number(r), worked: `Finding a ${cube ? 'cube' : 'square'} root undoes ${cube ? 'cubing' : 'squaring'}, so $${root(N, n)} = ${r}$` };
        },
        function which(rng) {
            const cube = rng() < 0.4, n = cube ? 3 : 2, r = cube ? ri(rng, 2, 5) : ri(rng, 4, 12), wrong = shuffled(rng, range(Math.max(5, r ** n - 25), r ** n + 25)).filter(N => !Number.isInteger(Math.sqrt(N)) && Math.round(Math.cbrt(N)) ** 3 !== N).slice(0, 3);
            return { clue: `Which one of the numbers ${andList([r ** n, ...wrong].sort((a, b) => a - b))} is a ${cube ? 'cube' : 'square'} number?`, ...number(r ** n), worked: `$${r ** n} = ${repeated(r, n)}$` };
        },
        function listSquares(rng) {
            const lo = 5 * ri(rng, 0, 14) + rc(rng, [0, 2, 3]), hi = lo + rc(rng, [30, 40, 50, 60]), v = range(1, 13).map(k => k * k).filter(N => N > lo && N < hi);
            return v.length > 1 && v.length < 6 && ![lo, hi].some(N => Number.isInteger(Math.sqrt(N))) ? { clue: `List the square numbers between $${lo}$ and $${hi}$.`, ...listed(v), worked: `$${v.map(N => `${Math.sqrt(N)}^{2} = ${N}`).join('$, $')}$` } : null;
        },
        function side(rng) {
            const cube = rng() < 0.4, r = cube ? ri(rng, 2, 5) : ri(rng, 3, 12), n = cube ? 3 : 2, u = rc(rng, ['cm', 'm', 'mm']);
            return { clue: cube ? `A cube has a volume of $${r ** 3}$ ${u}³. How long is each edge?` : `A square has an area of $${r ** 2}$ ${u}². How long is each side?`, ...number(r, ` ${u}`), worked: `$${root(r ** n, n)} = ${r}$, because $${repeated(r, n)} = ${r ** n}$` };
        },
    ],
    Medium: [
        function twoWholes(rng) {
            const cube = rng() < 0.35, n = cube ? 3 : 2, B = notWhole(rng, cube ? 9 : 5, cube ? 200 : 150, n);
            return B ? { clue: rc(rng, [`Between which two consecutive whole numbers is $${root(B.N, n)}$?`, `$${root(B.N, n)}$ is not a whole number. Which two consecutive whole numbers is it between?`]), answer: `${B.k} and ${B.m}`, answerDisplay: `$${B.k}$ and $${B.m}$`, worked: `$${pow(B.k, n)} = ${B.k ** n}$ and $${pow(B.m, n)} = ${B.m ** n}$, and $${B.N}$ is between them` } : null;
        },
        function closest(rng) {
            const B = notWhole(rng, 5, 150, 2), low = B && B.N - B.k ** 2 < B.m ** 2 - B.N;
            return B ? { clue: rc(rng, [`Which whole number is closest to $${root(B.N)}$?`, `Estimate $${root(B.N)}$ to the nearest whole number.`]), ...number(low ? B.k : B.m), worked: `$${pow(B.k, 2)} = ${B.k ** 2}$ and $${pow(B.m, 2)} = ${B.m ** 2}$. $${B.N}$ is closer to $${low ? B.k ** 2 : B.m ** 2}$, so the closest whole number is $${low ? B.k : B.m}$` } : null;
        },
        function twoRoots(rng) {
            const a = ri(rng, 3, 12), b = ri(rng, 2, 10), c = ri(rng, 2, 5), k = ri(rng, 2, 9);
            const [tex, v, step] = rc(rng, [
                [`${root(a * a)} + ${root(b * b)}`, a + b, `${a} + ${b}`], [`${root(a * a)} - ${root(c ** 3, 3)}`, a - c, `${a} - ${c}`], [`${k}${root(a * a)}`, k * a, `${k} \\times ${a}`],
                [`${root(a * a)} \\times ${root(c ** 3, 3)}`, a * c, `${a} \\times ${c}`], [`${root(a * a)} + ${pow(c, 2)}`, a + c * c, `${a} + ${c * c}`], [`${k} + ${root(c ** 3, 3)}`, k + c, `${k} + ${c}`],
            ]);
            return v > 0 && a !== b ? { clue: rc(rng, [`Evaluate $${tex}$.`, `What is the value of $${tex}$?`]), ...number(v), worked: `$${tex} = ${step} = ${v}$` } : null;
        },
        function underOne(rng) {
            const [a, b] = rc(rng, SUMS), sum = Math.sqrt(a + b), r = ri(rng, 2, 11), d = ri(rng, 3, 40);
            return rng() < 0.6 ? { clue: `Evaluate $\\sqrt{${a} + ${b}}$.`, ...number(sum), worked: `Add first: $\\sqrt{${a} + ${b}} = ${root(a + b)} = ${sum}$` }
                : { clue: `Evaluate $\\sqrt{${r * r + d} - ${d}}$.`, ...number(r), worked: `Subtract first: $\\sqrt{${r * r + d} - ${d}} = ${root(r * r)} = ${r}$` };
        },
        function product(rng) {
            const a = ri(rng, 2, 10), b = ri(rng, 2, 10);
            return a !== b && a * b > 11 ? { clue: rc(rng, [`Find $\\sqrt{${a * a} \\times ${b * b}}$ without multiplying first.`, `Use $${root(a * a)}$ and $${root(b * b)}$ to find $\\sqrt{${a * a} \\times ${b * b}}$.`]), ...number(a * b), worked: `$\\sqrt{${a * a} \\times ${b * b}} = ${root(a * a)} \\times ${root(b * b)} = ${a} \\times ${b} = ${a * b}$` } : null;
        },
        function larger(rng) {
            const k = ri(rng, 3, 12), N = k * k + rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), up = N > k * k;
            return { clue: `Which is larger, $${root(N)}$ or $${k}$? Give a reason.`, answer: up ? `√${N}` : String(k), answerDisplay: `$${up ? root(N) : k}$, because $${pow(k, 2)} = ${k * k}$`, worked: `$${k} = ${root(k * k)}$, and $${N}$ is ${up ? 'greater' : 'less'} than $${k * k}$` };
        },
        function around(rng) {
            const s = ri(rng, 4, 30), what = s < 12 ? rc(rng, ['photo', 'tile', 'napkin']) : rc(rng, ['paddock', 'garden', 'courtyard']), u = s < 12 ? 'cm' : 'm';
            return { clue: `A square ${what} has an area of $${s * s}$ ${u}². What is its perimeter?`, ...number(4 * s, ` ${u}`), worked: `Each side is $${root(s * s)} = ${s}$ ${u}, and $4 \\times ${s} = ${4 * s}$ ${u}` };
        },
    ],
    Hard: [
        function fromFactors(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, 4, 12), n = rng() < 0.65 ? 2 : 3, N = (a * b) ** n;
            return a !== b && a * b > 12 && N < 80000 ? { clue: `$${groupLong(N)} = ${pow(a, n)} \\times ${pow(b, n)}$. Use this to find $${root(groupLong(N), n)}$.`, ...number(a * b), worked: `$${root(`${pow(a, n)} \\times ${pow(b, n)}`, n)} = ${a} \\times ${b} = ${a * b}$` } : null;
        },
        function oneDecimal(rng) {
            const t = ri(rng, 21, 98), lo = t / 10, hi = (t + 1) / 10, N = Math.floor(lo * lo + 1e-9) + 1, A = (t * t) / 100, B = ((t + 1) ** 2) / 100;
            if (t % 10 === 0 || (t + 1) % 10 === 0 || N <= A || N >= B) return null;
            const low = 100 * N < (t + 0.5) ** 2;
            return Math.abs(2 * N - A - B) > 0.1 ? { clue: `$${lo}^{2} = ${A}$ and $${hi}^{2} = ${B}$. Use these to write $${root(N)}$ correct to one decimal place.`, ...number(low ? lo : hi), worked: `$${N}$ is closer to $${low ? A : B}$ than to $${low ? B : A}$, so $${root(N)} \\approx ${low ? lo : hi}$` } : null;
        },
        function howMany(rng) {
            const x = notWhole(rng, 5, 60, 2), y = notWhole(rng, 70, 170, 2);
            if (!x || !y || y.k <= x.m) return null;
            const all = range(x.m, y.k), list = all.length < 6 && rng() < 0.5, where = `$${root(x.N)}$ is between $${x.k}$ and $${x.m}$, and $${root(y.N)}$ is between $${y.k}$ and $${y.m}$. The whole numbers are $${all.join(', ')}$`;
            return list ? { clue: `List every whole number between $${root(x.N)}$ and $${root(y.N)}$.`, ...listed(all), worked: where } : { clue: `How many whole numbers are between $${root(x.N)}$ and $${root(y.N)}$?`, ...number(all.length), worked: `${where}, so there are $${all.length}$` };
        },
        function order(rng) {
            const x = notWhole(rng, 20, 120, 2), c = ri(rng, 3, 10), w = ri(rng, 4, 11), items = x && [{ tex: root(x.N), plain: `√${x.N}`, v: Math.sqrt(x.N) }, { tex: root(groupLong(c ** 3), 3), plain: `∛${c ** 3}`, v: c }, { tex: String(w), plain: String(w), v: w }, rc(rng, [P(2, 3), P(3, 2), { tex: root(144), plain: '√144', v: 12 }, { tex: root(49), plain: '√49', v: 7 }])], list = items && shuffled(rng, items), sorted = list && inOrder(list);
            return sorted ? { clue: `Write ${andList(list.map(i => i.tex))} in order, smallest first.`, ...orderAnswer(sorted), worked: `${list.filter(i => i.tex !== i.plain && Number.isInteger(i.v)).map(i => `$${i.tex} = ${i.v}$`).join(', ')}, and $${root(x.N)}$ is between $${x.k}$ and $${x.m}$` } : null;
        },
        function claim(rng) {
            const times = rng() < 0.5, [a, b] = times ? [ri(rng, 2, 9), ri(rng, 2, 9)] : rc(rng, [[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [12, 16], [7, 24]]), A = a * a, B = b * b, sum = Math.sqrt(A + B);
            if (a === b) return null;
            return times ? { clue: `${pickName(rng)} says that $\\sqrt{${A} \\times ${B}}$ is equal to $${root(A)} \\times ${root(B)}$. Is this correct? Give a reason.`, answer: 'Yes', answerDisplay: `Yes: both are $${a * b}$`, worked: `$\\sqrt{${A} \\times ${B}} = ${root(A * B)} = ${a * b}$ and $${root(A)} \\times ${root(B)} = ${a} \\times ${b} = ${a * b}$` }
                : { clue: `${pickName(rng)} says that $\\sqrt{${A} + ${B}}$ is equal to $${root(A)} + ${root(B)}$. Is this correct? Give a reason.`, answer: 'No', answerDisplay: `No: $\\sqrt{${A + B}} = ${sum}$, but $${a} + ${b} = ${a + b}$`, worked: `$\\sqrt{${A} + ${B}} = ${root(A + B)} = ${sum}$, but $${root(A)} + ${root(B)} = ${a} + ${b} = ${a + b}$` };
        },
        function steps(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 2, 5), c = ri(rng, 2, 4), [x, y] = rc(rng, [[3, 4], [6, 8], [5, 12]]), z = Math.sqrt(x * x + y * y), q = a * b;
            const [tex, v, step] = rc(rng, [
                [`${root(q * q)} \\div ${root(b ** 3, 3)} + ${pow(c, 3)}`, a + c ** 3, `${q} \\div ${b} + ${c ** 3} = ${a} + ${c ** 3}`], [`\\sqrt{${pow(x, 2)} + ${pow(y, 2)}} \\times ${root(b ** 3, 3)}`, z * b, `\\sqrt{${z * z}} \\times ${b} = ${z} \\times ${b}`],
                [`${a}${root(q * q)} - ${pow(c, 2)}`, a * q - c * c, `${a} \\times ${q} - ${c * c} = ${a * q} - ${c * c}`], [`${root(q * q)} + ${c}${root(b ** 3, 3)}`, q + c * b, `${q} + ${c} \\times ${b} = ${q} + ${c * b}`],
            ]);
            return v > 1 ? { clue: rc(rng, [`Evaluate $${tex}$.`, `Work out $${tex}$. Show each step.`]), ...number(v), worked: `$${step} = ${v}$` } : null;
        },
        function workBack(rng) {
            const r = ri(rng, 3, 12), k = ri(rng, 2, 9), m = ri(rng, 2, 5), cube = rng() < 0.3 && r < 7, n = cube ? 3 : 2;
            const [eq, N, step] = rc(rng, [[`${root('n', n)} + ${k} = ${r + k}`, r ** n, `${root('n', n)} = ${r}`], [`${m}${root('n', n)} = ${m * r}`, r ** n, `${root('n', n)} = ${m * r} \\div ${m} = ${r}`], [`${root(`n + ${k}`, n)} = ${r}`, r ** n - k, `n + ${k} = ${pow(r, n)} = ${r ** n}`]]);
            return N > 0 ? { clue: `Find the value of $n$ if $${eq}$.`, answer: String(N), answerDisplay: `$n = ${N}$`, worked: `$${step}$, so $n = ${eq.includes(`n + ${k}`) ? `${r ** n} - ${k}` : pow(r, n)} = ${N}$` } : null;
        },
        function cubeFace(rng) {
            const s = ri(rng, 2, 12);
            return { clue: `Each face of a cube has an area of $${s * s}$ cm². What is the volume of the cube?`, ...number(s ** 3, ' cm³'), worked: `Each edge is $${root(s * s)} = ${s}$ cm, so the volume is $${pow(s, 3)} = ${s ** 3}$ cm³` };
        },
        function fence(rng) {
            const s = ri(rng, 9, 30), price = rc(rng, [15, 20, 25, 30, 40]);
            return { clue: `A square garden has an area of $${s * s}$ m². Fencing costs $\\$${price}$ a metre. How much does it cost to fence all four sides?`, ...dollars(4 * s * price), worked: `Each side is $${root(s * s)} = ${s}$ m, so the perimeter is $${4 * s}$ m. $${4 * s} \\times \\$${price} = \\$${groupLong(4 * s * price)}$` };
        },
    ],
};

// ── The zero index ───────────────────────────────────────────────────────────
const ZERO = {
    Easy: [
        function one(rng) {
            const b = ri(rng, 2, 99);
            return { clue: rc(rng, [`What is $${b}^{0}$?`, `Evaluate $${b}^{0}$.`]), ...number(1), worked: 'Any number except $0$ to the power of $0$ is $1$' };
        },
        function beside(rng) {
            const a = ri(rng, 2, 12), b = ri(rng, 2, 12);
            const [tex, v, step] = rc(rng, [[`${a} \\times ${b}^{0}`, a, `${a} \\times 1`], [`${a} + ${b}^{0}`, a + 1, `${a} + 1`], [`${b}^{0} \\times ${a}`, a, `1 \\times ${a}`], [`${a} - ${b}^{0}`, a - 1, `${a} - 1`]]);
            return a !== b ? { clue: rc(rng, [`Evaluate $${tex}$.`, `What is the value of $${tex}$?`]), ...number(v), worked: `$${b}^{0} = 1$, so $${step} = ${v}$` } : null;
        },
        function pattern(rng) {
            const b = ri(rng, 2, 10);
            return { clue: rc(rng, [`$${b}^{3} = ${b ** 3}$, $${b}^{2} = ${b * b}$ and $${b}^{1} = ${b}$. Follow the pattern to find $${b}^{0}$.`, `The numbers $${groupLong(b ** 4)}, ${b ** 3}, ${b * b}, ${b}$ are $${b}^{4}, ${b}^{3}, ${b}^{2}, ${b}^{1}$. What comes next, and which power of $${b}$ is it?`]), answer: '1', answerDisplay: `$1$ ($${b}^{0} = 1$)`, worked: `Divide by $${b}$ each time: $${b} \\div ${b} = 1$, so $${b}^{0} = 1$` };
        },
        function quotient(rng) {
            const b = ri(rng, 2, 12), e = ri(rng, 2, 8);
            return { clue: `Write $${pow(b, e)} \\div ${pow(b, e)}$ as a power of $${b}$, then find its value.`, answer: '1', answerDisplay: `$${b}^{0} = 1$`, worked: `Subtract the indices: $${b}^{${e} - ${e}} = ${b}^{0}$. A number divided by itself is $1$` };
        },
        function choose(rng) {
            const b = ri(rng, 3, 12);
            return { ...mcq(rng, rc(rng, ['Which of these is equal to $1$?', 'Which one has a value of $1$?']), [`$${b}^{0}$`, `$${b}^{1}$`, `$${b} \\times 0$`, `$0^{${b}}$`]), worked: `$${b}^{0} = 1$, $${b}^{1} = ${b}$, and the other two are $0$` };
        },
        function two(rng) {
            const a = ri(rng, 2, 15), b = ri(rng, 2, 15), e = ri(rng, 1, 2), c = ri(rng, 2, 9);
            const [tex, v, step] = rc(rng, [[`${a}^{0} + ${b}^{0}`, 2, '1 + 1'], [`${a}^{0} + ${pow(c, e)}`, 1 + c ** e, `1 + ${c ** e}`], [`${pow(c, 2)} \\times ${a}^{0}`, c * c, `${c * c} \\times 1`]]);
            return a !== b && a !== c ? { clue: `Evaluate $${tex}$.`, ...number(v), worked: `$${step} = ${v}$, because $${a}^{0} = 1$` } : null;
        },
    ],
    Medium: [
        function brackets(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 6);
            const [tex, v, step] = rc(rng, [[`(${a} \\times ${b})^{0} + ${c}`, 1 + c, `1 + ${c}`], [`${a} \\times ${b}^{0} + ${pow(c, 2)}`, a + c * c, `${a} \\times 1 + ${c * c}`], [`(${a} + ${b})^{0} \\times ${pow(c, 2)}`, c * c, `1 \\times ${c * c}`], [`${pow(c, 3)} - ${a} \\times ${b}^{0}`, c ** 3 - a, `${c ** 3} - ${a} \\times 1`], [`(${a}^{0} + ${b}) \\times ${c}`, (1 + b) * c, `(1 + ${b}) \\times ${c}`]]);
            return v > 1 && a !== b ? { clue: rc(rng, [`Evaluate $${tex}$.`, `Find the value of $${tex}$.`]), ...number(v), worked: `$${step} = ${v}$` } : null;
        },
        function whichValue(rng) {
            const c = ri(rng, 3, 9), b = ri(rng, 2, 9);
            return b !== c ? { ...mcq(rng, `What is the value of $${c} \\times ${b}^{0} + (${c} \\times ${b})^{0}$?`, [`$${c + 1}$`, `$${c * b + 1}$`, '$2$', '$0$']), worked: `$${b}^{0} = 1$ and $(${c} \\times ${b})^{0} = 1$, so the value is $${c} \\times 1 + 1 = ${c + 1}$` } : null;
        },
        function difference(rng) {
            const a = ri(rng, 3, 15), b = ri(rng, 2, 12);
            return a !== b ? { clue: rc(rng, [`What is the difference between $${a} \\times ${b}^{0}$ and $(${a} \\times ${b})^{0}$?`, `How much larger is $${a} \\times ${b}^{0}$ than $(${a} \\times ${b})^{0}$?`]), ...number(a - 1), worked: `$${a} \\times ${b}^{0} = ${a} \\times 1 = ${a}$ and $(${a} \\times ${b})^{0} = 1$, so the difference is $${a - 1}$` } : null;
        },
        function combine(rng) {
            const b = ri(rng, 2, 9), m = ri(rng, 2, 6), n = ri(rng, 2, 6);
            return m !== n ? { clue: rc(rng, [`Evaluate $\\dfrac{${pow(b, m)} \\times ${pow(b, n)}}{${pow(b, m + n)}}$.`, `Simplify $${pow(b, m)} \\times ${pow(b, n)} \\div ${pow(b, m + n)}$, then find its value.`]), ...number(1), worked: `$${pow(b, m)} \\times ${pow(b, n)} = ${pow(b, m + n)}$, and $${pow(b, m + n)} \\div ${pow(b, m + n)} = ${b}^{0} = 1$` } : null;
        },
        function findIndex(rng) {
            const b = ri(rng, 2, 9), m = ri(rng, 2, 8), k = ri(rng, 2, 9);
            const [eq, step, n = 0] = rc(rng, [[`${b}^{n} = 1`, `Only $${b}^{0}$ is equal to $1$`], [`${pow(b, m)} \\times ${b}^{n} = ${pow(b, m)}`, `$${m} + n = ${m}$`], [`${k} \\times ${b}^{n} = ${k}`, `$${b}^{n} = ${k} \\div ${k} = 1$`],
                [`\\dfrac{${pow(b, m)}}{${pow(b, m)}} = ${b}^{n}`, `$n = ${m} - ${m}$`], [`${pow(b, m)} \\div ${b}^{n} = 1`, `$1 = ${b}^{0}$, and $${m} - n = 0$`, m], [`\\dfrac{${b}^{n}}{${pow(b, m)}} = 1`, `$1 = ${b}^{0}$, and $n - ${m} = 0$`, m]]);
            return { clue: rc(rng, [`Find the value of $n$ if $${eq}$.`, `What value of $n$ makes $${eq}$ true?`]), answer: String(n), answerDisplay: `$n = ${n}$`, worked: `${step}, so $n = ${n}$` };
        },
        function largest(rng) {
            const a = ri(rng, 3, 12), b = ri(rng, 2, 12), c = ri(rng, 2, 4), k = ri(rng, 2, 9);
            const E = shuffled(rng, [[`${a} \\times ${b}^{0}`, a, `${a} \\times 1`], [`(${a} \\times ${b})^{0}`, 1], [`${a}^{0} + ${b}^{0}`, 2, '1 + 1'], [`${pow(c, 2)} - ${b}^{0}`, c * c - 1, `${c * c} - 1`], [`${k} + ${a}^{0}`, k + 1, `${k} + 1`]]).slice(0, 3), top = [...E].sort((x, y) => y[1] - x[1])[0];
            return a !== b && new Set(E.map(e => e[1])).size === 3 ? { clue: `Which has the largest value: $${E[0][0]}$, $${E[1][0]}$ or $${E[2][0]}$?`, answer: top[0], answerDisplay: `$${top[0]}$`, worked: `The values are ${andList(E.map(([, v, step]) => (step ? `${step} = ${v}` : v)))}, so the largest is $${top[0]}$` } : null;
        },
        function reason(rng) {
            const b = ri(rng, 2, 12), e = ri(rng, 2, 6);
            return { clue: `${pickName(rng)} thinks that $${b}^{0} = 0$. Use $${pow(b, e)} \\div ${pow(b, e)}$ to explain why this is wrong, and give the correct value.`, answer: '1', answerDisplay: `$1$: $${pow(b, e)} \\div ${pow(b, e)} = ${b}^{0}$, and a number divided by itself is $1$`, worked: `Subtracting the indices gives $${b}^{${e} - ${e}} = ${b}^{0}$, and a number divided by itself is $1$, so $${b}^{0} = 1$` };
        },
    ],
    Medium5: [
        function pronumeral(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9), [x, y] = rc(rng, [['x', 'y'], ['a', 'b'], ['m', 'n'], ['p', 'q']]);
            const [tex, v, step] = rc(rng, [[`${a}${x}^{0} + (${b}${y})^{0}`, a + 1, `${a} \\times 1 + 1`], [`(${a}${x})^{0} + ${b}`, b + 1, `1 + ${b}`], [`${a}${x}^{0} \\times ${b}${y}^{0}`, a * b, `${a} \\times ${b}`], [`${a}${x}^{0} - (${b}${x})^{0}`, a - 1, `${a} \\times 1 - 1`]]);
            return { clue: `Simplify $${tex}$, where ${tex.includes(y) ? `$${x}$ and $${y}$ are` : `$${x}$ is`} not zero.`, ...number(v), worked: `The index applies only to what it is attached to: $${step} = ${v}$` };
        },
    ],
    Hard: [
        function steps(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 5), d = ri(rng, 2, 3), k = ri(rng, 2, 12);
            const [tex, v, step] = rc(rng, [
                [`\\dfrac{${a}^{0} + ${k} \\times ${b}^{0}}{${c}}`, (1 + k) / c, `\\dfrac{1 + ${k}}{${c}} = \\dfrac{${1 + k}}{${c}}`], [`(${a}^{0} + ${c})^{${d}}`, (1 + c) ** d, `(1 + ${c})^{${d}} = ${pow(1 + c, d)}`],
                [`(${pow(a, 3)})^{0} \\times ${pow(c, 2)} + ${b}^{0}`, c * c + 1, `1 \\times ${c * c} + 1`], [`${k} \\times (${a}^{0} + ${pow(c, 2)}) - ${b}^{0}`, k * (1 + c * c) - 1, `${k} \\times ${1 + c * c} - 1 = ${k * (1 + c * c)} - 1`],
            ]);
            return Number.isInteger(v) && v > 1 && a !== b ? { clue: rc(rng, [`Evaluate $${tex}$.`, `Work out $${tex}$. Show each step.`]), ...number(v), worked: `$${step} = ${v}$` } : null;
        },
        function indexForOne(rng) {
            const b = ri(rng, 2, 9), m = ri(rng, 2, 7), n = ri(rng, 2, 7), k = ri(rng, 2, 9);
            const [eq, v, step] = rc(rng, [[`${pow(b, m)} \\times ${pow(b, n)} \\div ${b}^{n} = 1`, m + n, `${m} + ${n} - n = 0`], [`${k} \\times ${b}^{n} + ${m} = ${k + m}`, 0, `${b}^{n} = 1`], [`${pow(b, m + n)} \\div ${b}^{n} = ${pow(b, m)} \\times ${b}^{0}`, n, `${m + n} - n = ${m}`]]);
            return m !== n && b !== k ? { clue: rc(rng, [`Find the value of $n$ if $${eq}$.`, `What value of $n$ makes $${eq}$ true?`]), answer: String(v), answerDisplay: `$n = ${v}$`, worked: `$${step}$, so $n = ${v}$` } : null;
        },
        function mistake(rng) {
            const a = ri(rng, 2, 12), b = ri(rng, 2, 9);
            return a !== b && a * b > 5 ? { clue: `${pickName(rng)} writes $${a} \\times ${b}^{0} = ${a * b}^{0} = 1$. What is the mistake? Find the correct value.`, answer: String(a), answerDisplay: `The index applies only to $${b}$; the value is $${a}$`, worked: `$${b}^{0} = 1$, so $${a} \\times ${b}^{0} = ${a} \\times 1 = ${a}$` } : null;
        },
        function cancel(rng) {
            const b = ri(rng, 2, 9), m = ri(rng, 2, 6), n = ri(rng, 2, 6), c = ri(rng, 2, 9), e = ri(rng, 2, 3), minus = rng() < 0.4, v = minus ? c ** e - 1 : c ** e + 1;
            return m !== n && b !== c ? { clue: `Evaluate $${minus ? `${pow(c, e)} - ` : ''}\\dfrac{${pow(b, m)} \\times ${pow(b, n)}}{${pow(b, m + n)}}${minus ? '' : ` + ${pow(c, e)}`}$.`, ...number(v), worked: `The fraction is $${b}^{0} = 1$ and $${pow(c, e)} = ${c ** e}$, so the value is $${minus ? `${c ** e} - 1` : `1 + ${c ** e}`} = ${v}$` } : null;
        },
        function order(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 4), items = shuffled(rng, [{ tex: `${a} \\times ${b}^{0}`, plain: `${a} × ${b}^0`, v: a }, { tex: `(${a} \\times ${b})^{0}`, plain: `(${a} × ${b})^0`, v: 1 }, { tex: `${a}^{0} + ${b}^{0}`, plain: `${a}^0 + ${b}^0`, v: 2 }, { tex: `${pow(c, 2)} + ${b}^{0}`, plain: `${c}^2 + ${b}^0`, v: c * c + 1 }]), sorted = inOrder(items);
            return sorted && a !== b ? { clue: `Write $${items.map(i => i.tex).join('$, $')}$ in order, smallest first.`, ...orderAnswer(sorted), worked: `$${items.map(i => `${i.tex} = ${i.v}`).join('$, $')}$` } : null;
        },
        function total(rng) {
            const b = ri(rng, 2, 6), n = ri(rng, 2, 5), t = range(0, n).map(i => b ** i), s = t.reduce((x, y) => x + y);
            return s < 1500 ? { clue: `Work out $${range(0, n).map(i => `${b}^{${i}}`).join(' + ')}$.`, ...number(s), worked: `$${t.join(' + ')} = ${s}$` } : null;
        },
    ],
    Hard5: [
        function withNegative(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 5), k = ri(rng, 1, 3), c = b * k;
            return rng() < 0.5 ? { clue: `Evaluate $\\dfrac{${a}^{0} + ${b}^{-1}}{${c}^{-1}}$.`, ...number(k * (b + 1)), worked: `Dividing by $${c}^{-1}$ multiplies by $${c}$: $\\left(1 + \\dfrac{1}{${b}}\\right) \\times ${c} = ${c} + ${k} = ${k * (b + 1)}$` }
                : { clue: `Write $${a}^{0} + ${b}^{-${k}}$ as an improper fraction.`, ...fraction(b ** k + 1, b ** k), worked: `$${a}^{0} = 1$ and $${b}^{-${k}} = \\dfrac{1}{${b ** k}}$, so the sum is $\\dfrac{${b ** k + 1}}{${b ** k}}$` };
        },
        function cancelled(rng) {
            const p = ri(rng, 2, 6), q = ri(rng, 2, 9), m = ri(rng, 2, 6), n = ri(rng, 1, 4), x = rc(rng, ['x', 'a', 'm', 'y']), t = (e) => (e === 1 ? x : `${x}^{${e}}`);
            return { clue: rc(rng, [`Simplify $\\dfrac{${p * q}${t(m)} \\times ${t(n)}}{${p}${t(m + n)}}$.`, `Simplify $${p * q}${t(m + n)} \\div ${p}${t(m + n)}$, where $${x}$ is not zero.`]), ...number(q), worked: `$${p * q} \\div ${p} = ${q}$ and $${t(m + n)} \\div ${t(m + n)} = ${x}^{0} = 1$, so the answer is $${q}$` };
        },
    ],
};

const from = (table) => (rng, diff, stage) => { const kind = rc(rng, forStage(table, diff, stage)), q = attempt(() => kind(rng)); return q && { ...q, exact: true }; };
/** Indices: indices-evaluate, roots and indices-zero. */
export const evaluatePower = from(EVALUATE);
export const roots = from(ROOTS);
export const zeroIndex = from(ZERO);
