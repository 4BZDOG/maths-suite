// generators/exam/spreadPictures.js — quartiles, five-number summaries, box plots and standard deviation read from a
// plot, a graph or a table (Statistics, Stage 5, MA5-DAT-C-01). Extra variants of four skills:
//   iqr                 — box plots, dot plots, stem-and-leaf plots, frequency tables and summaries with algebra
//   five-number-summary — the same displays, a line graph, a box plot with a mistake and a mean
//   box-plot            — percentages, chances and numbers of people in a part of the plot, outliers
//   std-dev             — tables, dot plots and column graphs, which set is more consistent, values near the mean

import { fixedHU, rc, ri, round, shuffled } from '../genUtils.js';
import { fraction, number, percent, word } from '../shared/answers.js';
import { contextFor, inUnits, twoPlaces } from '../shared/contexts.js';
import { columnData, columnGraph, countData, lineData, lineGraph } from '../shared/graphs.js';
import { firstOf } from '../shared/retry.js';
import { fiveOf, meanOf, ordered, quartersOf, sdOf, sum, times } from '../shared/summary.js';

const attempt = firstOf(400);
const list = (v) => ordered(v).join(', ');
const inOrder = (v) => `In order: $${list(v)}$. `;
const IQR = '{{concept:interquartile range}}', FIVE = '{{concept:five-number summary}}', SD = '{{concept:population standard deviation}}';
const PARTS = '(minimum, $Q_1$, median, $Q_3$ and maximum)';
const iqrWork = (q1, q3) => `$Q_1 = ${q1}$ and $Q_3 = ${q3}$, so $\\text{IQR} = ${q3} - ${q1} = ${q3 - q1}$`;
const asFive = (f) => ({ answer: f.join(', '), answerDisplay: `$${f.join(', ')}$` });
const two = (v) => fixedHU(v, 2);
const boxOf = (f, extra = {}) => ({ type: 'box-plot', essential: true, min: f[0], q1: f[1], med: f[2], q3: f[3], max: f[4], ...extra });
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ── The data ─────────────────────────────────────────────────────────────────
/** A stem-and-leaf plot of n values (or of the values given) that suit something everyday. */
function stem(rng, n, most = 69, values = times(n, () => ri(rng, 10, most))) {
    const v = ordered(values), C = contextFor(rng, v), from = Math.floor(v[0] / 10), to = Math.floor(v[v.length - 1] / 10);
    if (!C || to - from < 2) return null;
    const rows = times(to - from + 1, (i) => ({ stem: from + i, leaves: v.filter(x => Math.floor(x / 10) === from + i).map(x => x % 10) }));
    return Math.max(...rows.map(r => r.leaves.length)) > 8 ? null : { v, C, shown: C.what(v.length), plot: { type: 'stem-leaf', essential: true, rows, key: `${from} | ${rows[0].leaves[0]} = ${v[0]}` } };
}
/** Five different values with room between them for a box plot of n values. */
function box(rng, { n = 4 * ri(rng, 5, 30), wide = rng() < 0.5 } = {}) {
    const st = wide ? 5 : 1, f = [st * ri(rng, wide ? 1 : 3, wide ? 6 : 15)];
    for (let i = 0; i < 4; i++) f.push(f[i] + st * (wide ? ri(rng, 1, 3) : ri(rng, 2, 6)));
    const C = contextFor(rng, f);
    return C && { f, C, n, plot: boxOf(f) };
}
const HEAD = ['Minimum', 'Q1', 'Median', 'Q3', 'Maximum'];
const summaryTable = (cells) => ({ type: 'table', essential: true, rowHead: false, head: HEAD, rows: [cells] });
/** Where the quartiles sit among n values, in words. */
function placed(n) {
    const h = Math.floor(n / 2), at = (k) => (h % 2 ? `value $${k + (h + 1) / 2}$` : `halfway between values $${k + h / 2}$ and $${k + h / 2 + 1}$`);
    return { low: at(0), high: at(n - h), mid: n % 2 ? `value $${h + 1}$` : `halfway between values $${h}$ and $${h + 1}$` };
}
/** Two players with the same number of scores. */
const PAIRS = [['Ava', 'Ben'], ['Mia', 'Leo'], ['Zoe', 'Sam'], ['Ivy', 'Max'], ['Tia', 'Raj'], ['Kim', 'Dan']];
function pair(rng, n, near, far) {
    const names = rc(rng, PAIRS), m = ri(rng, 11, 20), one = (k) => {
        const v = times(n - 1, () => m + ri(rng, -k, k)), last = m * n - sum(v);
        return Math.abs(last - m) > k ? null : shuffled(rng, [...v, last]);
    };
    const v = shuffled(rng, [one(near), one(far)]);
    return v.includes(null) ? null : { names, v, m, table: { type: 'table', essential: true, rows: names.map((name, i) => [name, ...v[i]]) } };
}
const OF = ['the scores of two players in $5$ games', 'the scores of two students in $5$ quizzes', 'the points two players scored in $5$ rounds'];

// ── Interquartile range ──────────────────────────────────────────────────────
const iqr = {
    Easy: [
        function fromBox(rng) {
            const D = box(rng);
            if (!D) return null;
            const [, q1, , q3] = D.f;
            return {
                clue: rc(rng, [`The box plot shows ${D.C.what(D.n)}. Find the ${IQR}.`, `Use the box plot to find the ${IQR}. It shows ${D.C.what(D.n)}.`]),
                ...inUnits(D.C, q3 - q1), worked: `The box runs from $Q_1 = ${q1}$ to $Q_3 = ${q3}$: $\\text{IQR} = ${q3} - ${q1} = ${q3 - q1}$`, diagram: D.plot,
            };
        },
        function fromSummary(rng) {
            const D = box(rng);
            if (!D) return null;
            const [, q1, , q3] = D.f;
            return {
                clue: rc(rng, [`The table summarises ${D.C.what(D.n)}. Find the ${IQR}.`, `This table is a summary of ${D.C.what(D.n)}. What is the ${IQR}?`]),
                ...inUnits(D.C, q3 - q1), worked: iqrWork(q1, q3), diagram: summaryTable(D.f),
            };
        },
        function fromFewDots(rng) {
            const D = countData(rng, [7, 7], { k: ri(rng, 5, 7), least: 0, most: 3 });
            if (!D) return null;
            const [q1, q3] = quartersOf(D.all);
            return q3 > q1 && { clue: `The dot plot shows ${D.shown}. Find the ${IQR}.`, ...number(q3 - q1), worked: `${inOrder(D.all)}${iqrWork(q1, q3)}`, diagram: D.plot };
        },
    ],
    Medium: [
        function fromDots(rng) {
            const D = countData(rng, [8, 14], { k: ri(rng, 5, 7), least: 0, most: 4 });
            if (!D) return null;
            const [q1, q3] = quartersOf(D.all);
            return q3 > q1 && {
                clue: rc(rng, [`The dot plot shows ${D.shown}. Work out the ${IQR}.`, `Find the ${IQR} of the data in the dot plot. It shows ${D.shown}.`]),
                ...number(q3 - q1), worked: `${inOrder(D.all)}${iqrWork(q1, q3)}`, diagram: D.plot,
            };
        },
        function fromStem(rng) {
            const D = stem(rng, rc(rng, [9, 10, 11, 12]), 59);
            if (!D) return null;
            const [q1, q3] = quartersOf(D.v), n = D.v.length, h = Math.floor(n / 2);
            return q3 > q1 && {
                clue: rc(rng, [`The stem-and-leaf plot shows ${D.shown}. Find the ${IQR}.`, `Use the stem-and-leaf plot to find the ${IQR}. It shows ${D.shown}.`]),
                ...inUnits(D.C, q3 - q1), worked: `Each half has $${h}$ values. The median of the lower half is $Q_1 = ${q1}$ and of the upper half is $Q_3 = ${q3}$, so $\\text{IQR} = ${q3} - ${q1} = ${q3 - q1}$`, diagram: D.plot,
            };
        },
        function twoBoxes(rng) {
            const A = box(rng, { wide: true }), B = box(rng, { wide: true });
            if (!A || !B) return null;
            const C = contextFor(rng, [...A.f, ...B.f]), names = rc(rng, [['Group P', 'Group Q'], ['Set P', 'Set Q']]), g = [A.f[3] - A.f[1], B.f[3] - B.f[1]], i = g[0] > g[1] ? 0 : 1, d = Math.abs(g[0] - g[1]);
            if (!C || d === 0) return null;
            return {
                clue: `The box plots compare the ${C.of} of two sets of data. How much greater is the ${IQR} of ${names[i]} than that of ${names[1 - i]}?`,
                ...inUnits(C, d), worked: `${names[0]}: $${A.f[3]} - ${A.f[1]} = ${g[0]}$. ${names[1]}: $${B.f[3]} - ${B.f[1]} = ${g[1]}$. The difference is $${g[i]} - ${g[1 - i]} = ${d}$`,
                diagram: { type: 'box-plots', essential: true, plots: [A, B].map((D, k) => ({ label: names[k], min: D.f[0], q1: D.f[1], med: D.f[2], q3: D.f[3], max: D.f[4] })) },
            };
        },
        function quartileMissing(rng) {
            const D = box(rng);
            if (!D) return null;
            const [, q1, , q3] = D.f, low = rng() < 0.5, cells = D.f.map((v, i) => (i === (low ? 1 : 3) ? { q: true } : v)), gap = q3 - q1;
            return {
                clue: `The table summarises ${D.C.what(D.n)}. The ${IQR} is ${inUnits(D.C, gap).answerDisplay}. Find the missing quartile.`,
                ...inUnits(D.C, low ? q1 : q3), worked: low ? `$Q_1 = Q_3 - \\text{IQR} = ${q3} - ${gap} = ${q1}$` : `$Q_3 = Q_1 + \\text{IQR} = ${q1} + ${gap} = ${q3}$`, diagram: summaryTable(cells),
            };
        },
    ],
    Hard: [
        function fromTable(rng) {
            const D = countData(rng, [18, 40], { most: 11 });
            if (!D) return null;
            const [q1, q3] = quartersOf(D.all), P = placed(D.N);
            return q3 > q1 && {
                clue: rc(rng, [`The frequency table shows ${D.shown}. Find the ${IQR}.`, `Work out the ${IQR} from this frequency table. It shows ${D.shown}.`]),
                ...number(q3 - q1), worked: `$Q_1$ is ${P.low}, which is $${q1}$. $Q_3$ is ${P.high}, which is $${q3}$. $\\text{IQR} = ${q3} - ${q1} = ${q3 - q1}$`, diagram: D.table(),
            };
        },
        // the summary in terms of x
        function inTermsOfX(rng) {
            const x = ri(rng, 4, 12), a = ri(rng, 1, 6), k = rc(rng, [2, 3]), b = ri(rng, 1, 6), low = x + a, high = k * x + b, md = 2 * x + rc(rng, [0, 1, 2]), gap = high - low, more = md - 2 * x;
            if (!(low < md && md < high) || gap < 3) return null;
            const mn = ri(rng, 1, low - 1), mx = high + ri(rng, 2, 9);
            return {
                clue: `The table is a summary of a set of data. The ${IQR} is $${gap}$. Find $x$ and the {{concept:median}}.`,
                answer: `${x}, ${md}`, answerDisplay: `$x = ${x}$, median $${md}$`,
                worked: `$(${k}x + ${b}) - (x + ${a}) = ${gap}$, so $${k === 2 ? '' : k - 1}x = ${gap + a - b}$ and $x = ${x}$. The median is $2 \\times ${x}${more ? ` + ${more}` : ''} = ${md}$`,
                diagram: summaryTable([mn, `x + ${a}`, more ? `2x + ${more}` : '2x', `${k}x + ${b}`, mx]),
            };
        },
        function largestRemoved(rng) {
            const D = stem(rng, rc(rng, [9, 10, 11, 12]));
            if (!D) return null;
            const left = D.v.slice(0, -1), [q1, q3] = quartersOf(left), [a, b] = quartersOf(D.v), big = D.v[D.v.length - 1];
            if (q3 - q1 === b - a || big === left[left.length - 1]) return null;
            return {
                clue: `The stem-and-leaf plot shows ${D.shown}. The largest value is a mistake and is removed. Find the ${IQR} of the other values.`,
                ...inUnits(D.C, q3 - q1), worked: `Without $${big}$ there are $${left.length}$ values: $${left.join(', ')}$. ${iqrWork(q1, q3)}`, diagram: D.plot,
            };
        },
        function countBeyond(rng) {
            const D = countData(rng, [10, 16], { k: ri(rng, 6, 8), least: 0, most: 4 });
            if (!D) return null;
            const [q1, q3] = quartersOf(D.all), up = rng() < 0.5, k = D.all.filter(v => (up ? v > q3 : v < q1)).length, p = 100 * k / D.N;
            if (k < 2 || !Number.isInteger(p)) return null;
            return {
                clue: `The dot plot shows ${D.shown}. What percentage of the values are ${up ? 'greater than the {{concept:upper quartile}}' : 'less than the {{concept:lower quartile}}'}?`,
                ...percent(p), worked: `${inOrder(D.all)}$Q_${up ? 3 : 1} = ${up ? q3 : q1}$, and $${k}$ of the $${D.N}$ values are ${up ? 'greater' : 'less'}: $\\frac{${k}}{${D.N}} \\times 100\\% = ${p}\\%$`, diagram: D.plot,
            };
        },
    ],
};

// ── Five-number summary ──────────────────────────────────────────────────────
const NAMED = ['minimum', '$Q_1$', 'median', '$Q_3$', 'maximum'];
const halves = (n) => `Each half has $${Math.floor(n / 2)}$ values. `;
const fiveNumber = {
    Easy: [
        function readBox(rng) {
            const D = box(rng);
            return D && {
                clue: rc(rng, [`The box plot shows ${D.C.what(D.n)}. Write the ${FIVE} ${PARTS}.`, `Write the ${FIVE} ${PARTS} shown by the box plot. It is for ${D.C.what(D.n)}.`]),
                ...asFive(D.f), worked: `Read the ends of the whiskers, the ends of the box and the line inside it: $${D.f.join(', ')}$.`, diagram: D.plot,
            };
        },
        function fewDots(rng) {
            const D = countData(rng, [7, 8], { k: ri(rng, 5, 8), least: 0, most: 3 });
            if (!D) return null;
            const f = fiveOf(D.all);
            return new Set(f).size === 5 && { clue: `The dot plot shows ${D.shown}. Write the ${FIVE} ${PARTS}.`, ...asFive(f), worked: `${inOrder(D.all)}${halves(D.N)}The summary is $${f.join(', ')}$.`, diagram: D.plot };
        },
        function shortStem(rng) {
            const D = stem(rng, rc(rng, [7, 8]), 49);
            if (!D) return null;
            const f = fiveOf(D.v);
            return { clue: `The stem-and-leaf plot shows ${D.shown}. Write the ${FIVE} ${PARTS}.`, ...asFive(f), worked: `${inOrder(D.v)}${halves(D.v.length)}The summary is $${f.join(', ')}$.`, diagram: D.plot };
        },
    ],
    Medium: [
        function dots(rng) {
            const D = countData(rng, [9, 14], { k: ri(rng, 6, 8), least: 0, most: 4 });
            if (!D) return null;
            const f = fiveOf(D.all);
            return new Set(f).size === 5 && {
                clue: rc(rng, [`Find the ${FIVE} for this dot plot. It shows ${D.shown}.`, `The dot plot shows ${D.shown}. What is the ${FIVE}?`]),
                ...asFive(f), worked: `${inOrder(D.all)}${halves(D.N)}The summary is $${f.join(', ')}$.`, diagram: D.plot,
            };
        },
        function stemPlot(rng) {
            const D = stem(rng, ri(rng, 11, 15));
            if (!D) return null;
            const f = fiveOf(D.v);
            return {
                clue: rc(rng, [`Find the ${FIVE} for this stem-and-leaf plot. It shows ${D.shown}.`, `The stem-and-leaf plot shows ${D.shown}. What is the ${FIVE}?`]),
                ...asFive(f), worked: `${halves(D.v.length)}The median of the lower half is $${f[1]}$ and of the upper half is $${f[3]}$. The summary is $${f.join(', ')}$.`, diagram: D.plot,
            };
        },
        function readings(rng) {
            const D = lineData(rng);
            if (!D) return null;
            const f = fiveOf(D.v);
            return new Set(f).size === 5 && {
                clue: `The line graph shows ${D.shows}. List the $${D.v.length}$ readings in order, then find their ${FIVE}.`,
                ...asFive(f), worked: `${inOrder(D.v)}${halves(D.v.length)}The summary is $${f.join(', ')}$.`, diagram: lineGraph(D),
            };
        },
    ],
    Hard: [
        function table(rng) {
            const D = countData(rng, [18, 40], { k: ri(rng, 5, 6), most: 10 });
            if (!D || (D.k === 6 && D.title.length > 12)) return null;   // six columns and a long title are too wide
            const f = fiveOf(D.all), P = placed(D.N);
            return new Set(f).size >= 4 && {
                clue: rc(rng, [`The frequency table shows ${D.shown}. Find the ${FIVE}.`, `Find the ${FIVE} from the frequency table. It shows ${D.shown}.`]),
                ...asFive(f), worked: `$Q_1$ is ${P.low}, the median is ${P.mid} and $Q_3$ is ${P.high}. The summary is $${f.join(', ')}$.`, diagram: D.table(),
            };
        },
        // the box plot has one value wrong
        function mistake(rng) {
            const v = times(rc(rng, [9, 10, 11]), () => ri(rng, 5, 45)), f = fiveOf(v), i = ri(rng, 1, 3), C = contextFor(rng, v), wrong = f[i] + rc(rng, [-4, -3, 3, 4]);
            if (!C || !f.every(Number.isInteger) || Math.min(...f.slice(1).map((x, k) => x - f[k])) < 2 || wrong <= f[i - 1] || wrong >= f[i + 1]) return null;
            return {
                clue: `${cap(C.what(v.length))} were $${v.join(', ')}$. The box plot has one mistake. Which of $Q_1$, the median and $Q_3$ is wrong, and what should it be?`,
                answer: `${['Q1', 'median', 'Q3'][i - 1]}, ${f[i]}`, answerDisplay: `${NAMED[i]}, ${inUnits(C, f[i]).answerDisplay}`,
                worked: `${inOrder(v)}The summary is $${f.join(', ')}$. The plot shows ${NAMED[i]} at $${wrong}$, but it should be $${f[i]}$.`, diagram: boxOf(f.map((x, k) => (k === i ? wrong : x))),
            };
        },
        // with seven values, the plot shows five of them
        function meanOfSeven(rng) {
            const D = box(rng, { n: 7 });
            if (!D) return null;
            const [, q1, m, q3] = D.f, a = ri(rng, q1, m), b = ri(rng, m, q3), all = [...D.f, a, b], mean = meanOf(all);
            if (a === m || b === m || !Number.isInteger(mean)) return null;
            return {
                clue: `The box plot shows ${D.C.what(7)}. The two values that it does not show are $${a}$ and $${b}$. Find the {{concept:mean}} of all $7$ values.`,
                ...inUnits(D.C, mean), worked: `With $7$ values, $Q_1$, the median and $Q_3$ are values in the list. The total is $${ordered(all).join(' + ')} = ${7 * mean}$, so the mean is $${7 * mean} \\div 7 = ${mean}$`, diagram: D.plot,
            };
        },
    ],
};

// ── Box plots ────────────────────────────────────────────────────────────────
// Parts of a box plot: the words for them, and the number of quarters of the data they hold.
const parts = (f, say) => [
    [`more than ${say(f[3])}`, 1, `$${f[3]}$ is $Q_3$, and one quarter of the values are above it`],
    [`less than ${say(f[1])}`, 1, `$${f[1]}$ is $Q_1$, and one quarter of the values are below it`],
    [`more than ${say(f[2])}`, 2, `$${f[2]}$ is the median, and half of the values are above it`],
    [`more than ${say(f[1])}`, 3, `$${f[1]}$ is $Q_1$, and three quarters of the values are above it`],
    [`less than ${say(f[3])}`, 3, `$${f[3]}$ is $Q_3$, and three quarters of the values are below it`],
    [`between ${say(f[1])} and ${say(f[3])}`, 2, `The box runs from $Q_1 = ${f[1]}$ to $Q_3 = ${f[3]}$, and it holds half of the values`],
    [`between ${say(f[1])} and ${say(f[2])}`, 1, `$${f[1]}$ is $Q_1$ and $${f[2]}$ is the median, and one quarter of the values are between them`],
];
const boxPlot = {
    Easy: [
        function inTheBox(rng) {
            const D = box(rng);
            if (!D) return null;
            const i = ri(rng, 1, 3), what = ['', 'left-hand end of the box', 'line inside the box', 'right-hand end of the box'][i], name = ['', 'the {{concept:lower quartile}}', 'the {{concept:median}}', 'the {{concept:upper quartile}}'][i];
            return { clue: `The box plot shows ${D.C.what(D.n)}. What is ${name}?`, ...inUnits(D.C, D.f[i]), worked: `Read the ${what}: $${D.f[i]}$.`, diagram: D.plot };
        },
        function tallest(rng) {
            const D = box(rng);
            if (!D) return null;
            const up = rng() < 0.5;
            return { clue: `The box plot shows ${D.C.what(D.n)}. What is the ${up ? 'greatest' : 'smallest'} value?`, ...inUnits(D.C, D.f[up ? 4 : 0]), worked: `The ${up ? 'right' : 'left'}-hand whisker ends at $${D.f[up ? 4 : 0]}$.`, diagram: D.plot };
        },
    ],
    Medium: [
        function percentIn(rng) {
            const D = box(rng);
            if (!D) return null;
            const [words, k, why] = rc(rng, parts(D.f, (v) => inUnits(D.C, v).answerDisplay));
            return { clue: `The box plot shows ${D.C.what(D.n)}. About what percentage of the values are ${words}?`, ...percent(25 * k), worked: `${why}, so the answer is $${25 * k}\\%$`, diagram: D.plot };
        },
        function chanceIn(rng) {
            const D = box(rng);
            if (!D) return null;
            const [words, k, why] = rc(rng, parts(D.f, (v) => inUnits(D.C, v).answerDisplay));
            return { clue: `The box plot shows ${D.C.what(D.n)}. One value is chosen at random. Estimate the probability that it is ${words}.`, ...fraction(k, 4), worked: `${why}: ${k === 2 ? '$\\frac{2}{4} = \\frac{1}{2}$' : `the probability is $\\frac{${k}}{4}$`}`, diagram: D.plot };
        },
    ],
    Hard: [
        function countIn(rng) {
            const D = box(rng);
            if (!D) return null;
            const [words, k, why] = rc(rng, parts(D.f, (v) => inUnits(D.C, v).answerDisplay));
            return { clue: `The box plot shows ${D.C.what(D.n)}. About how many of the values are ${words}?`, ...number(D.n * k / 4), worked: `${why}: $${k === 1 ? '\\frac{1}{4}' : k === 2 ? '\\frac{1}{2}' : '\\frac{3}{4}'} \\times ${D.n} = ${D.n * k / 4}$`, diagram: D.plot };
        },
        // the largest value of a stem-and-leaf plot against the fence
        function testLargest(rng) {
            const from = ri(rng, 10, 28), D = stem(rng, 0, 0, [...times(ri(rng, 8, 12), () => from + ri(rng, 0, 20)), ri(rng, 40, 79)]);
            if (!D) return null;
            const [q1, q3] = quartersOf(D.v), gap = q3 - q1, fence = q3 + 1.5 * gap, big = D.v[D.v.length - 1], out = big > fence;
            if (gap < 4 || Math.abs(big - fence) < 1 || Math.abs(big - fence) > 9) return null;
            return {
                clue: `The stem-and-leaf plot shows ${D.shown}. By the $1.5 \\times \\text{IQR}$ rule, is the largest value an {{concept:outlier}}? Give a reason.`,
                answer: out ? 'Yes' : 'No', answerDisplay: `${out ? 'Yes' : 'No'} (the upper fence is $${fence}$)`,
                worked: `$Q_1 = ${q1}$, $Q_3 = ${q3}$ and IQR $= ${gap}$. The upper fence is $${q3} + 1.5 \\times ${gap} = ${fence}$, and $${big}$ is ${out ? 'above' : 'below'} it, so the answer is ${out ? 'Yes' : 'No'}.`, diagram: D.plot,
            };
        },
        function beyondFence(rng) {
            const D = box(rng);
            if (!D) return null;
            const [a, q1, m, q3, b] = D.f, gap = q3 - q1, fence = q3 + 1.5 * gap, o = Math.ceil(fence) + ri(rng, 2, 9);
            if (gap % 2 || b > fence || !contextFor(rng, [a, o]) || o > D.C.hi || o - a > D.C.spread) return null;
            return {
                clue: `The box plot shows ${D.C.what(D.n)}, with an {{concept:outlier}} at $${o}$. How far is the outlier above the upper fence, $Q_3 + 1.5 \\times \\text{IQR}$?`,
                ...inUnits(D.C, o - fence), worked: `IQR $= ${q3} - ${q1} = ${gap}$, so the fence is $${q3} + 1.5 \\times ${gap} = ${fence}$. The outlier is $${o} - ${fence} = ${o - fence}$ above it.`, diagram: boxOf([a, q1, m, q3, b], { outliers: [o] }),
            };
        },
    ],
};

// ── Standard deviation ───────────────────────────────────────────────────────
const sdWork = (v) => `mean $= ${round(meanOf(v), 2)}$ and variance $= ${round(sdOf(v) ** 2, 2)}$, so $\\sigma = ${two(sdOf(v))}$`;
const sdAnswer = (v) => ({ answer: two(v), answerDisplay: `$${two(v)}$` });
const stdDev = {
    Easy: [
        function moreSpread(rng) {
            const D = pair(rng, 5, 2, 9);
            if (!D) return null;
            const s = D.v.map(sdOf), i = s[0] > s[1] ? 0 : 1;
            if (s[i] < 2.5 * s[1 - i]) return null;
            return {
                clue: `The table shows ${rc(rng, OF)}. Both have a mean of $${D.m}$. Without calculating, whose scores have the larger {{concept:standard deviation}}?`,
                ...word(D.names[i]), worked: `The scores of ${D.names[i]} are further from the mean of $${D.m}$ (from $${Math.min(...D.v[i])}$ to $${Math.max(...D.v[i])}$), so they have the larger standard deviation: ${D.names[i]}.`, diagram: D.table,
            };
        },
        function fewDots(rng) {
            const D = countData(rng, [5, 8], { k: ri(rng, 5, 7), least: 0, most: 3 });
            return D && { clue: `The dot plot shows ${D.shown}. Use a calculator to find the ${SD}, to 2 d.p.`, ...sdAnswer(sdOf(D.all)), worked: `The values are $${list(D.all)}$, with ${sdWork(D.all)}.`, diagram: D.plot };
        },
        function columns(rng) {
            const D = columnData(rng);
            return D && { clue: `The column graph shows ${D.shows}. Find the ${SD} of the $${D.v.length}$ values, to 2 d.p.`, ...sdAnswer(sdOf(D.v)), worked: `The values are $${D.v.join(', ')}$, with ${sdWork(D.v)}.`, diagram: columnGraph(D) };
        },
    ],
    Medium: [
        function table(rng) {
            const D = countData(rng, [12, 30], { k: 5, most: 9 });
            return D && {
                clue: rc(rng, [`The frequency table shows ${D.shown}. Find the ${SD}, to 2 d.p.`, `Use the frequency table to find the ${SD}, to 2 d.p. It shows ${D.shown}.`]),
                ...sdAnswer(sdOf(D.all)), worked: `Enter each value with its frequency: ${sdWork(D.all)}.`, diagram: D.table(),
            };
        },
        function consistent(rng) {
            const D = pair(rng, 5, 4, 7);
            if (!D) return null;
            const s = D.v.map(sdOf), i = s[0] < s[1] ? 0 : 1;
            if (s[1 - i] - s[i] < 0.8) return null;
            return {
                clue: `The table shows ${rc(rng, OF)}. Find each ${SD}, to 2 d.p., and say who is more consistent.`,
                answer: `${D.names[i]}, ${two(s[0])}, ${two(s[1])}`, answerDisplay: `${D.names[i]} (${D.names[0]} $${two(s[0])}$, ${D.names[1]} $${two(s[1])}$)`,
                worked: `${D.names[0]}: $\\sigma = ${two(s[0])}$. ${D.names[1]}: $\\sigma = ${two(s[1])}$. The smaller standard deviation is more consistent: ${D.names[i]}.`, diagram: D.table,
            };
        },
        function stemPlot(rng) {
            const D = stem(rng, ri(rng, 8, 11), 49);
            if (!D) return null;
            return {
                clue: `The stem-and-leaf plot shows ${D.shown}. Find the ${SD}, to 2 d.p.`, ...twoPlaces(D.C, sdOf(D.v)),
                worked: `The $${D.v.length}$ values have ${sdWork(D.v)}.`, diagram: D.plot,
            };
        },
    ],
    Hard: [
        function nearMean(rng) {
            const D = countData(rng, [10, 25], { k: ri(rng, 5, 7), least: 1, most: 7 });
            if (!D) return null;
            const m = meanOf(D.all), s = sdOf(D.all), lo = m - s, hi = m + s, k = D.all.filter(v => v > lo && v < hi).length;
            if (!Number.isInteger(round(m * 10, 6)) || D.all.some(v => Math.min(Math.abs(v - lo), Math.abs(v - hi)) < 0.05)) return null;
            const p = 100 * k / D.N, share = Number.isInteger(p) && rng() < 0.6;
            return {
                clue: `The dot plot shows ${D.shown}. ${share ? 'What percentage' : 'How many'} of the values are within one {{concept:population standard deviation}} of the mean?`,
                ...(share ? percent(p) : number(k)),
                worked: `Mean $= ${round(m, 1)}$ and $\\sigma = ${two(s)}$, so count from $${round(m, 1)} - ${two(s)} = ${two(round(m, 1) - Number(two(s)))}$ to $${round(m, 1)} + ${two(s)} = ${two(round(m, 1) + Number(two(s)))}$: $${k}$ values.${share ? ` $\\frac{${k}}{${D.N}} \\times 100\\% = ${p}\\%$` : ''}`, diagram: D.plot,
            };
        },
        // marks out of 20 turned into percentages
        function asPercentages(rng) {
            const names = ['A', 'B', 'C', 'D', 'E', 'F'], v = names.map(() => ri(rng, 7, 19)), top = rc(rng, [20, 25]), k = 100 / top, s = sdOf(v);
            if (new Set(v).size < 5 || two(k * Number(fixedHU(s, 3))) !== two(k * s)) return null;
            return {
                clue: `The table shows the marks of six students in a test out of $${top}$. Each mark is changed to a percentage. Find the ${SD} of the percentages, to 2 d.p.`,
                ...sdAnswer(k * s), worked: `Each mark is multiplied by $${k}$, and so is the standard deviation: $${k} \\times ${fixedHU(s, 3)} = ${two(k * s)}$`,
                diagram: { type: 'table', essential: true, head: ['Student', ...names], rows: [['Mark', ...v]] },
            };
        },
        function outlierRemoved(rng) {
            const D = countData(rng, [8, 14], { k: 8, least: 0, most: 4 });
            if (!D) return null;
            const s = ordered(D.all), big = s[s.length - 1], left = s.slice(0, -1);
            if (big - s[s.length - 2] < 2) return null;
            const a = sdOf(s), b = sdOf(left), d = Number(two(a)) - Number(two(b));
            if (two(d) !== two(a - b) || a - b < 0.2) return null;
            return {
                clue: `The dot plot shows ${D.shown}. By how much does the {{concept:standard deviation}} fall if the largest value is removed? Use population standard deviations, to 2 d.p.`,
                ...sdAnswer(a - b), worked: `With all $${s.length}$ values, $\\sigma = ${two(a)}$. Without $${big}$, $\\sigma = ${two(b)}$. The fall is $${two(a)} - ${two(b)} = ${two(d)}$`, diagram: D.plot,
            };
        },
    ],
};

// Easy, Medium and Hard for one skill. The kind is drawn first and then tried again until it works, so every kind gets
// its fair share.
const from = (skill) => ({
    exclusive: false,
    fn: (rng, diff) => {
        const kind = rc(rng, skill[diff] ?? skill.Medium), q = attempt(() => kind(rng));
        return q && { ...q, exact: true };
    },
});

export const EXAM_OPS = {
    Statistics: { iqr: from(iqr), 'five-number-summary': from(fiveNumber), 'box-plot': from(boxPlot), 'std-dev': from(stdDev) },
};
