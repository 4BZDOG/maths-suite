// =============================================================
// generators/topics/statistics/spread.js
// Quartiles, five-number summaries, box plots and standard deviation from a list of numbers (MA5-DAT-C-01).
//   Easy   — a short list that is already in order, or one value read from a box plot
//   Medium — a list to put in order first, or one calculation more
//   Hard   — a value missing, added or removed, two sets compared, or the outlier rule
// The same skills read from a graph or a table are in generators/exam/spreadPictures.js.
// =============================================================
import { fixedHU, rc, ri, round, shuffled } from '../../genUtils.js';
import { contextFor, inUnits, told, ask, twoPlaces, CHANGES } from '../../shared/contexts.js';
import { number } from '../../shared/answers.js';
import { firstOf } from '../../shared/retry.js';
import { fiveOf, meanOf, ordered, quartersOf, rangeOf, sdOf, sum, times } from '../../shared/summary.js';

const attempt = firstOf(200);
const different = (rng, n, lo, hi) => {
    const v = new Set();
    while (v.size < n) v.add(ri(rng, lo, hi));
    return [...v];
};
const list = (v) => v.join(', ');
const inOrder = (v) => `In order: $${list(ordered(v))}$. `;
const IQR = '\\text{IQR}';
/** "Q_1 = 8, Q_3 = 14 and IQR = 14 - 8 = 6". */
const iqrWork = (q1, q3) => `$Q_1 = ${q1},\\; Q_3 = ${q3},\\; ${IQR} = ${q3} - ${q1} = ${round(q3 - q1, 1)}$`;
const from = (rng, kinds) => attempt(() => rc(rng, kinds)(rng));

// ── Interquartile range ──────────────────────────────────────────────────────
const NAMES = ['{{concept:interquartile range}}', '{{concept:IQR}}'];
function plainIqr(rng, data, inWords) {
    const [q1, q3] = quartersOf(data), gap = round(q3 - q1, 1);
    if (gap <= 0) return null;
    const { clue, C } = ask(rng, data, rc(rng, NAMES), { verb: rc(rng, ['Find', 'Calculate']) });
    return { clue, ...inUnits(C, gap), worked: `${inWords ? inOrder(data) : ''}${iqrWork(q1, q3)}` };
}
const iqrHard = [
    // decimals, some below zero
    function changes(rng) {
        const C = rc(rng, CHANGES), data = times(rc(rng, [9, 10, 11]), () => round(ri(rng, C.lo * 10, C.hi * 10) / 10, 1)), [q1, q3] = quartersOf(data).map(v => round(v, 2));
        if (Math.min(...data) >= 0 || q3 - q1 < 1) return null;
        const minus = q1 < 0 ? `${q3} - (${q1})` : `${q3} - ${q1}`, gap = round(q3 - q1, 2);
        return { clue: `${told(C, data)} Find the {{concept:interquartile range}}.`, ...inUnits(C, gap), worked: `${inOrder(data)}$Q_1 = ${q1},\\; Q_3 = ${q3},\\; ${IQR} = ${minus} = ${gap}$` };
    },
    // one more value joins the list
    function oneMore(rng) {
        const data = different(rng, rc(rng, [7, 8, 9]), 5, 60), C = contextFor(rng, data), v = ri(rng, 5, 60), all = [...data, v], [q1, q3] = quartersOf(all);
        if (!C || !contextFor(rng, all) || data.includes(v) || q3 - q1 <= 0 || v < C.lo || v > C.hi) return null;
        const [a, b] = quartersOf(data);
        if (a === q1 && b === q3) return null;
        return { clue: `${told(C, data)} One more value, $${v}$, is added. Find the new {{concept:interquartile range}}.`, ...inUnits(C, q3 - q1), worked: `${inOrder(all)}${iqrWork(q1, q3)}` };
    },
    // a value missing from an ordered list
    function missing(rng) {
        const data = ordered(different(rng, 8, 4, 60)), [q1, q3] = quartersOf(data), low = rng() < 0.5, i = low ? rc(rng, [1, 2]) : rc(rng, [5, 6]), j = low ? 3 - i : 11 - i;
        const Q = low ? q1 : q3, other = low ? q3 : q1, gap = q3 - q1, sub = low ? 1 : 3;
        return {
            clue: rc(rng, [
                `In order, eight values are $${list(data.map((v, k) => (k === i ? 'x' : v)))}$. The {{concept:interquartile range}} is $${gap}$. Find $x$.`,
                `The $8$ values $${list(data.map((v, k) => (k === i ? 'x' : v)))}$ are in order and have an {{concept:interquartile range}} of $${gap}$. What is the value of $x$?`,
            ]),
            answer: String(data[i]), answerDisplay: `$x = ${data[i]}$`,
            worked: `$Q_{${4 - sub}} = ${other}$, so $Q_{${sub}} = ${other} ${low ? '-' : '+'} ${gap} = ${Q}$. Then $\\frac{x + ${data[j]}}{2} = ${Q}$, so $x = ${2 * Q} - ${data[j]} = ${data[i]}$`,
        };
    },
    // the range and the interquartile range compared
    function rangeAgainst(rng) {
        const data = different(rng, rc(rng, [9, 10, 11]), 3, 70), C = contextFor(rng, data), [q1, q3] = quartersOf(data), r = rangeOf(data), gap = q3 - q1, lo = Math.min(...data);
        if (!C || r - gap < 5) return null;
        return {
            clue: rc(rng, [`${told(C, data)} How much greater is the {{concept:data range}} than the {{concept:interquartile range}}?`, `${told(C, data)} Find the difference between the {{concept:data range}} and the {{concept:interquartile range}}.`]),
            ...inUnits(C, r - gap), worked: `${inOrder(data)}Range $= ${lo + r} - ${lo} = ${r}$ and $${IQR} = ${q3} - ${q1} = ${gap}$, so the difference is $${r} - ${gap} = ${r - gap}$`,
        };
    },
];
export function genIqr(rng, diff) {
    const q = attempt(() => (diff === 'Easy' ? plainIqr(rng, ordered(different(rng, 7, 1, 40)), false)
        : diff === 'Medium' ? plainIqr(rng, times(8, () => ri(rng, 3, 45)), true) : rc(rng, iqrHard)(rng)));
    return q && { ...q, exact: true };
}

// ── Five-number summary ──────────────────────────────────────────────────────
const FIVE = '{{concept:five-number summary}}';
const PARTS = '(minimum, $Q_1$, median, $Q_3$ and maximum)';
const summaryWork = ([a, q1, m, q3, b]) => `Minimum $${a}$, median $${m}$ and maximum $${b}$; $Q_1$ is the median of the lower half and $Q_3$ that of the upper half, giving $${a}, ${q1}, ${m}, ${q3}, ${b}$.`;
const asFive = (f) => ({ answer: f.join(', '), answerDisplay: `$${f.join(', ')}$` });

function onePart(rng, data, parts) {
    const s = ordered(data), n = s.length, f = fiveOf(s), h = Math.floor(n / 2), [a, q1, m, q3, b] = f;
    if (q3 <= q1) return null;
    const part = rc(rng, parts), sorting = data.some((v, i) => v !== s[i]) ? inOrder(data) : '';
    const P = {
        five: { want: `the ${FIVE} ${PARTS}`, w: summaryWork(f) },
        Q1: { want: 'the {{concept:lower quartile}} ($Q_1$)', v: q1, w: `The lower half is $${list(s.slice(0, h))}$ and its median is $Q_1 = ${q1}$` },
        Q3: { want: 'the {{concept:upper quartile}} ($Q_3$)', v: q3, w: `The upper half is $${list(s.slice(-h))}$ and its median is $Q_3 = ${q3}$` },
        median: { want: 'the {{concept:median}}', v: m, w: n % 2 ? `The middle of the $${n}$ values is value number $${h + 1}$, so the median $= ${m}$` : `The middle two of the $${n}$ values are $${s[h - 1]}$ and $${s[h]}$, so the median $= ${m}$` },
        range: { want: 'the {{concept:data range}}', v: b - a, w: `The largest value less the smallest: range $= ${b} - ${a} = ${b - a}$` },
        IQR: { want: 'the {{concept:interquartile range}}', v: q3 - q1, w: iqrWork(q1, q3) },
    }[part];
    const C = contextFor(rng, data), l = `$${list(data)}$`;
    const plain = !C || rng() < 0.35, clue = plain ? rc(rng, [`Find ${P.want} of: ${l}.`, `For the values ${l}, find ${P.want}.`]) : rc(rng, [`${told(C, data)} Find ${P.want}.`, `For the ${C.of} ${l}, find ${P.want}.`]);
    return { clue, ...(part === 'five' ? asFive(f) : inUnits(plain ? null : C, P.v)), worked: `${sorting}${P.w}` };
}
const fiveHard = [
    // a longer list to put in order
    (rng) => onePart(rng, times(rc(rng, [11, 12, 13]), () => ri(rng, 3, 70)), ['five']),
    // one value joins the list
    function oneMore(rng) {
        const data = ordered(different(rng, rc(rng, [7, 8, 9]), 5, 60)), v = ri(rng, 5, 60), all = [...data, v], f = fiveOf(all), C = contextFor(rng, all);
        if (!C || data.includes(v)) return null;
        return { clue: `${told(C, data)} One more value, $${v}$, is added. Write the new ${FIVE}.`, ...asFive(f), worked: `${inOrder(all)}The new summary is $${f.join(', ')}$.` };
    },
    // two values missing from an ordered list
    function twoMissing(rng) {
        const data = ordered(different(rng, 8, 4, 60)), [q1, q3] = quartersOf(data), i = rc(rng, [1, 2]), j = rc(rng, [5, 6]), [u, v] = [data[3 - i], data[11 - j]];
        const shown = data.map((x, k) => (k === i ? 'a' : k === j ? 'b' : x));
        return {
            clue: rc(rng, [`In order, eight values are $${list(shown)}$. Find $a$ and $b$ if $Q_1 = ${q1}$ and $Q_3 = ${q3}$.`, `The values $${list(shown)}$ are in order, with $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Find $a$ and $b$.`]),
            answer: `${data[i]}, ${data[j]}`, answerDisplay: `$a = ${data[i]}$, $b = ${data[j]}$`,
            worked: `$Q_1$ is halfway between the $2$nd and $3$rd values: $a = 2 \\times ${q1} - ${u} = ${data[i]}$. $Q_3$ is halfway between the $6$th and $7$th: $b = 2 \\times ${q3} - ${v} = ${data[j]}$, giving $${data[i]}, ${data[j]}$.`,
        };
    },
    // the two values a summary does not show, from the mean
    function hiddenPair(rng) {
        const data = ordered(different(rng, 7, 3, 45)), f = fiveOf(data), m = meanOf(data), t = data[2] + data[4];
        if (!Number.isInteger(m)) return null;
        return {
            clue: `Seven values have a minimum of $${f[0]}$, $Q_1 = ${f[1]}$, a median of $${f[2]}$, $Q_3 = ${f[3]}$ and a maximum of $${f[4]}$. Their mean is $${m}$. Find the sum of the other two values.`,
            ...number(t), worked: `With $7$ values, each of the five is one of the values. The total is $7 \\times ${m} = ${7 * m}$ and the five add to $${sum(f)}$, so the other two add to $${7 * m} - ${sum(f)} = ${t}$`,
        };
    },
];
export function genFiveNumber(rng, diff) {
    const q = attempt(() => (diff === 'Easy' ? onePart(rng, ordered(times(rc(rng, [7, 8]), () => ri(rng, 2, 32))), ['Q1', 'Q3', 'median', 'range', 'five', 'five'])
        : diff === 'Medium' ? onePart(rng, times(rc(rng, [9, 10]), () => ri(rng, 4, 50)), ['Q1', 'Q3', 'IQR', 'five', 'five']) : rc(rng, fiveHard)(rng)));
    return q && { ...q, exact: true };
}

// ── Standard deviation ───────────────────────────────────────────────────────
const SD = '{{concept:population standard deviation}}';
const two = (v) => fixedHU(v, 2);
/** The mean, the variance and the standard deviation in one line. */
const sdWork = (v) => `mean $= ${round(meanOf(v), 2)}$, variance $= ${round(sdOf(v) ** 2, 2)}$, so $\\sigma = ${two(sdOf(v))}$`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const sdKinds = {
    Easy: [
        function short(rng) {
            const v = times(5, () => ri(rng, 2, 15)), C = contextFor(rng, v), s = `$${list(v)}$`;
            if (!C || sdOf(v) < 0.5) return null;
            const bare = rng() < 0.4;
            return {
                clue: bare ? rc(rng, [`Calculate the ${SD} of ${s}, to 2 d.p.`, `Use a calculator to find the ${SD} of ${s}, to 2 d.p.`])
                    : rc(rng, [`Calculate the ${SD} of the ${C.of} ${s}, to 2 d.p.`, `${told(C, v)} Find the ${SD}, to 2 d.p.`, `${told(C, v)} Use a calculator to find the ${SD}, to 2 d.p.`]),
                ...twoPlaces(bare ? null : C, sdOf(v)), worked: cap(`${sdWork(v)}.`),
            };
        },
        // no calculation: the list that is more spread out
        function moreSpread(rng) {
            const m = ri(rng, 10, 20), near = [m - 1, m, m, m, m + 1], w = ri(rng, 5, 9), far = shuffled(rng, [m - w, m - w + 2, m, m + w - 2, m + w]), first = rng() < 0.5;
            const [P, Q] = rc(rng, [['Team P', 'Team Q'], ['Class P', 'Class Q'], ['Group P', 'Group Q']]), a = shuffled(rng, near);
            return {
                clue: rc(rng, [`${P} scored $${list(first ? far : a)}$ and ${Q} scored $${list(first ? a : far)}$. Without calculating, which set of scores has the larger {{concept:standard deviation}}?`,
                    `The scores of ${P} were $${list(first ? far : a)}$. The scores of ${Q} were $${list(first ? a : far)}$. Which scores have the larger {{concept:standard deviation}}? Do not calculate it.`]),
                answer: first ? P : Q, answerDisplay: first ? P : Q, worked: `Both sets have a mean of $${m}$. The scores of ${first ? P : Q} are further from the mean, so they have the larger standard deviation.`,
            };
        },
    ],
    Medium: [
        // the frequencies are in the sentence
        function inWords(rng) {
            const lo = ri(rng, 3, 6), f = times(3, () => ri(rng, 2, 7)), at = [lo, lo + ri(rng, 1, 2), lo + 4], v = at.flatMap((x, i) => times(f[i], () => x)), G = rc(rng, [['students', 'scored', 'in a quiz', 'scores'], ['families', 'have', 'pets', 'numbers of pets'], ['teams', 'won', 'games', 'numbers of wins']]);
            const part = (i) => `$${f[i]}$ ${i ? '' : `${G[0]} `}${G[1]} $${at[i]}$`;
            return {
                clue: rc(rng, [`${part(0)} ${G[2]}, ${part(1)} and ${part(2)}. Find the ${SD} of the ${G[3]}, to 2 d.p.`, `In a group of $${v.length}$ ${G[0]}, ${part(0).replace(`${G[0]} `, '')} ${G[2]}, ${part(1)} and ${part(2)}. What is the ${SD} of the ${G[3]}, to 2 d.p.?`]),
                ...twoPlaces(null, sdOf(v)), worked: `There are $${v.length}$ values: ${sdWork(v)}.`,
            };
        },
        function longer(rng) {
            const v = times(rc(rng, [7, 8, 9]), () => ri(rng, 3, 40)), C = contextFor(rng, v);
            if (!C) return null;
            return { clue: rc(rng, [`${told(C, v)} How spread out are they? Give the ${SD}, to 2 d.p.`, `For these ${C.of}, find $\\sigma$, the ${SD}, to 2 d.p.: $${list(v)}$.`]), ...twoPlaces(C, sdOf(v)), worked: cap(`${sdWork(v)}.`) };
        },
        // the squares of the distances are given
        function fromVariance(rng) {
            const v = times(5, () => ri(rng, 3, 25)), C = contextFor(rng, v), m = meanOf(v), t = sum(v.map(x => (x - m) ** 2));
            if (!C || !Number.isInteger(m) || t === 0) return null;
            return {
                clue: `${told(C, v)} The mean is $${m}$. Square each value's distance from the mean and add the squares. Use this total to find the ${SD}, to 2 d.p.`,
                ...twoPlaces(C, sdOf(v)), worked: `The squares are $${list(v.map(x => (x - m) ** 2))}$, with a total of $${t}$, so $\\sigma = \\sqrt{\\frac{${t}}{5}} \\approx ${two(sdOf(v))}$`,
            };
        },
    ],
    Hard: [
        function twoSets(rng) {
            const A = times(6, () => ri(rng, 2, 30)), B = times(6, () => ri(rng, 2, 30)), C = contextFor(rng, [...A, ...B]), gap = Math.abs(sdOf(A) - sdOf(B));
            if (!C || gap < 0.5) return null;
            return {
                clue: `Set A and Set B show ${C.of}. Set A is $${list(A)}$ and Set B is $${list(B)}$. Find the difference between their population standard deviations, to 2 d.p.`,
                ...twoPlaces(C, gap), worked: `$\\sigma_A = ${fixedHU(sdOf(A), 3)}$, $\\sigma_B = ${fixedHU(sdOf(B), 3)}$; difference $= ${two(gap)}$`,
            };
        },
        function shifted(rng) {
            const v = times(6, () => ri(rng, 2, 20)), k = ri(rng, 2, 12), C = contextFor(rng, [...v, ...v.map(x => x + k)]);
            if (!C) return null;
            return {
                clue: rc(rng, [`The ${C.of} $${list(v)}$ are each increased by $${k}$. Find the ${SD} of the new values, to 2 d.p.`, `Each of the ${C.of} $${list(v)}$ is increased by $${k}$. What is the ${SD} now, to 2 d.p.?`]),
                ...twoPlaces(C, sdOf(v)), worked: `Adding $${k}$ to every value moves the mean by $${k}$ but leaves the spread unchanged, so $\\sigma = ${two(sdOf(v))}$.`,
            };
        },
        function scaled(rng) {
            const v = times(5, () => ri(rng, 2, 20)), k = ri(rng, 2, 5), s = sdOf(v);
            // the working rounds to 3 places, and has to give the same answer
            if (s < 1 || two(k * Number(fixedHU(s, 3))) !== two(k * s)) return null;
            return {
                clue: rc(rng, [`Each of the values $${list(v)}$ is multiplied by $${k}$. Find the ${SD} of the new values, to 2 d.p.`, `The scores $${list(v)}$ are all multiplied by $${k}$. What is the ${SD} of the new scores, to 2 d.p.?`]),
                answer: two(k * s), answerDisplay: `$${two(k * s)}$`, worked: `Every distance from the mean is multiplied by $${k}$, so $\\sigma = ${k} \\times ${fixedHU(s, 3)} = ${two(k * s)}$`,
            };
        },
        function missing(rng) {
            const v = different(rng, 5, 3, 30), m = meanOf(v), i = ri(rng, 0, 4);
            if (!Number.isInteger(m)) return null;
            const known = v.filter((_, k) => k !== i);
            return {
                clue: `The five values $${list(v.map((x, k) => (k === i ? 'x' : x)))}$ have a mean of $${m}$. Work out $x$ to find the ${SD} of the five values, to 2 d.p.`,
                ...twoPlaces(null, sdOf(v)), worked: `$x = 5 \\times ${m} - ${sum(known)} = ${v[i]}$. The five values then have $\\sigma = ${two(sdOf(v))}$`,
            };
        },
    ],
};
export const genStdDev = (rng, diff) => from(rng, sdKinds[diff] ?? sdKinds.Medium);

// ── Box plots and the outlier rule ───────────────────────────────────────────
const RULE = 'using the $1.5 \\times \\text{IQR}$ rule';
/** Five different values with room between them, about something they suit. */
function boxData(rng, wide) {
    const st = wide ? 5 : 1, [a, b] = wide ? [1, 3] : [2, 6], f = [st * ri(rng, wide ? 1 : 2, wide ? 6 : 14)];
    for (let i = 0; i < 4; i++) f.push(f[i] + st * ri(rng, a, i === 3 ? b + 1 : b));
    const C = contextFor(rng, f);
    return C && { f, C, n: 4 * ri(rng, 5, 30), plot: { type: 'box-plot', essential: true, min: f[0], q1: f[1], med: f[2], q3: f[3], max: f[4] } };
}
function fromPlot(rng, level) {
    const D = boxData(rng, level !== 'Easy' && rng() < 0.5);
    if (!D) return null;
    const [a, q1, m, q3, b] = D.f, gap = q3 - q1;
    const asks = {
        Easy: [
            ['Find the {{concept:median}}.', m, `The median is the line inside the box: $${m}$.`],
            ['Find the {{concept:data range}}.', b - a, `$\\text{range} = ${b} - ${a} = ${b - a}$`],
            ['State the {{concept:upper quartile}} ($Q_3$).', q3, `$Q_3$ is the right-hand end of the box: $${q3}$.`],
            ['State the {{concept:lower quartile}} ($Q_1$).', q1, `$Q_1$ is the left-hand end of the box: $${q1}$.`],
        ],
        Medium: [['Find the {{concept:interquartile range (IQR)}}.', gap, `$\\text{IQR} = Q_3 - Q_1 = ${q3} - ${q1} = ${gap}$`]],
        Hard: [
            [`Calculate the {{concept:upper outlier fence}} ${RULE}.`, q3 + 1.5 * gap, `IQR $= ${gap}$; upper fence $= ${q3} + 1.5 \\times ${gap} = ${q3 + 1.5 * gap}$`],
            [`Calculate the {{concept:lower outlier fence}} ${RULE}.`, q1 - 1.5 * gap, `IQR $= ${gap}$; lower fence $= ${q1} - 1.5 \\times ${gap} = ${q1 - 1.5 * gap}$`],
        ],
    }[level];
    const [q, v, worked] = rc(rng, asks);
    if (v < 0) return null;
    return { clue: `The box plot summarises ${D.C.what(D.n)}. ${q}`, ...inUnits(D.C, v), worked, diagram: D.plot };
}
/** Quartiles with an even gap, so the fences are whole numbers. */
function quarters(rng) {
    const q1 = ri(rng, 20, 45), gap = 2 * ri(rng, 3, 8), q3 = q1 + gap;
    return { q1, gap, q3, lower: q1 - 1.5 * gap, upper: q3 + 1.5 * gap };
}
const boxKinds = {
    Easy: [(rng) => fromPlot(rng, 'Easy')],
    Medium: [
        (rng) => fromPlot(rng, 'Medium'),
        function fence(rng) {
            const { q1, q3, gap, lower, upper } = quarters(rng), up = rng() < 0.5, v = up ? upper : lower;
            return {
                clue: rc(rng, [`A data set has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Find the ${up ? 'upper' : 'lower'} outlier fence ${RULE}.`, `For a set of data, $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Find the ${up ? 'upper' : 'lower'} outlier fence ${RULE}.`]),
                ...number(v), worked: `IQR $= ${q3} - ${q1} = ${gap}$; ${up ? `upper fence $= ${q3} + 1.5 \\times ${gap} = ${v}$` : `lower fence $= ${q1} - 1.5 \\times ${gap} = ${v}$`}`,
            };
        },
    ],
    Hard: [
        (rng) => fromPlot(rng, 'Hard'),
        function test(rng) {
            const { q1, q3, gap, lower, upper } = quarters(rng), out = rng() < 0.5, high = rng() < 0.5;
            const v = high ? upper + (out ? 1 : -1) * ri(rng, 1, 5) : lower - (out ? 1 : -1) * ri(rng, 1, 5);
            if (v < 0) return null;
            return {
                clue: `A data set has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. By the $1.5 \\times \\text{IQR}$ rule, is $${v}$ an {{concept:outlier}}? Give a reason.`,
                answer: out ? 'Yes' : 'No', answerDisplay: `${out ? 'Yes' : 'No'} (the ${high ? 'upper' : 'lower'} fence is $${high ? upper : lower}$)`,
                worked: `IQR $= ${gap}$; ${high ? `upper fence $= ${q3} + 1.5 \\times ${gap} = ${upper}$` : `lower fence $= ${q1} - 1.5 \\times ${gap} = ${lower}$`}. $${v}$ is ${out ? 'beyond' : 'inside'} the fence, so the answer is ${out ? 'Yes' : 'No'}.`,
            };
        },
        function backwards(rng) {
            const { q1, q3, gap, upper } = quarters(rng);
            return {
                clue: `A data set has $Q_1 = ${q1}$, and its upper outlier fence is $${upper}$ ${RULE}. Find $Q_3$.`,
                answer: String(q3), answerDisplay: `$${q3}$`, worked: `The fence is $2.5$ IQRs above $Q_1$: $${upper} - ${q1} = ${upper - q1}$, so IQR $= ${upper - q1} \\div 2.5 = ${gap}$ and $Q_3 = ${q1} + ${gap} = ${q3}$`,
            };
        },
    ],
};
export function genBoxPlot(rng, diff) {
    const q = from(rng, boxKinds[diff] ?? boxKinds.Medium);
    return q && { ...q, exact: true };
}
