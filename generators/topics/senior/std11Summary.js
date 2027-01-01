// generators/topics/senior/std11Summary.js — Year 11 Standard, Data analysis (MST-11-08), second half:
// measures of centre and spread, then quartiles, box plots and outliers. Sampling and displays are in
// std11Data.js. The standard deviation is the population one (σ), from a calculator.
//   Easy   — a short list, or values read straight from a plot
//   Medium — a frequency table, an unordered list, the 1.5 × IQR test
//   Hard   — the effect of an outlier, a missing value, comparing two groups

import { mcq, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, eq, n, onEdge, say, sheet, shown, table, thin, readOff } from '../../shared/senior.js';
import { fiveOf, meanOf, middle, ordered, quartersOf, rangeOf, sdOf, sum, times } from '../../shared/summary.js';
import { counts, list } from './std11Data.js';

const about = (v, dp) => `${eq(v, round(v, dp))} ${shown(v, dp)}`;
/** True when a value prints exactly to `dp` places. */
const exact = (v, dp) => Math.abs(v - round(v, dp)) < 1e-9;
const expand = (xs, f) => xs.flatMap((x, i) => times(f[i], () => x));
const freqTable = (c, f = c.f) => table([c.head, 'Frequency'], c.xs.map((x, i) => [x, f[i]]));
const dots = (xs, title) => {
    const seen = {};
    for (const x of xs) seen[x] = (seen[x] ?? 0) + 1;
    return { type: 'dot-plot', essential: true, counts: seen, lo: Math.min(...xs), hi: Math.max(...xs), title };
};

// ── Mean, median, mode, range and standard deviation ────────────────────────────
const LISTS = [
    ['The times of some phone calls, in minutes, are', 3, 28, ' min'], ['The ages of a family, in years, are', 4, 60, ' years'],
    ['The daily maximum temperatures, in °C, are', 17, 34, '°C'], ['A bowler\'s wickets each season are', 8, 36, ''],
    ['The masses of some parcels, in kilograms, are', 2, 19, ' kg'], ['A shop\'s daily sales of umbrellas are', 1, 24, ''],
    ['The marks of a study group are', 48, 95, ''], ['The distances run in a week, in kilometres, are', 3, 21, ' km'],
];
const drawList = (rng, size) => {
    const [text, lo, hi, unit] = rcFresh(rng, LISTS, 's6 lists');
    return { text, unit, xs: times(size, () => ri(rng, lo, hi)) };
};
const PAIRS = [['Asha', 'Ben'], ['Chloe', 'Dan'], ['Ella', 'Farid'], ['Grace', 'Hugo'], ['Isla', 'Jack'], ['Kim', 'Leo']];
const PAY = [['salaries at a small company, in thousands of dollars,', 'The owner earns far more than everyone else'], ['house prices in a street, in tens of thousands of dollars,', 'One house is far dearer than the rest'], ['waiting times at a clinic, in minutes,', 'One patient waited far longer than the rest'], ['donations to a charity, in dollars,', 'One donation is far larger than the rest']];
const GROUPED = [['Mark', 40], ['Age (years)', 10], ['Time (min)', 0], ['Score', 50]];

const CENTRE = {
    Easy: [
        function mean(rng) {
            const d = drawList(rng, ri(rng, 5, 7)), m = meanOf(d.xs);
            if (!exact(m, 1)) return null;
            return { clue: `${d.text} ${list(d.xs)}. ${rc(rng, ['Find the mean.', 'Calculate the mean.'])}`, ...amount(round(m, 1), d.unit), worked: `$\\frac{${d.xs.join(' + ')}}{${d.xs.length}} = \\frac{${sum(d.xs)}}{${d.xs.length}} = ${round(m, 1)}$` };
        },
        function median(rng) {
            const d = drawList(rng, rc(rng, [6, 7, 8, 9])), s = ordered(d.xs), h = s.length / 2, m = middle(s);
            if (s.join() === d.xs.join()) return null;
            return { clue: `${d.text} ${list(d.xs)}. Find the median.`, ...amount(m, d.unit), worked: `In order: ${list(s)}. ${Number.isInteger(h) ? `$\\frac{${s[h - 1]} + ${s[h]}}{2} = ${m}$` : `The middle value is ${n(m)}`}` };
        },
        function range(rng) {
            const d = drawList(rng, rc(rng, [6, 7, 8])), hi = Math.max(...d.xs), lo = Math.min(...d.xs);
            return { clue: `${d.text} ${list(d.xs)}. Find the range.`, ...amount(hi - lo, d.unit), worked: `$${hi} - ${lo} = ${hi - lo}$` };
        },
        function deviation(rng) {
            const d = drawList(rng, 5), s = sdOf(d.xs);
            if (onEdge(s, 1)) return null;
            return { clue: `${d.text} ${list(d.xs)}. Use a calculator to find the standard deviation, $\\sigma$, to one decimal place.`, ...amount(shown(s, 1), d.unit), worked: `Enter the ${n(5)} values and read $\\sigma_x ${about(s, 1)}$` };
        },
        function modes(rng) {
            const two = rng() < 0.5, c = counts(rng, 6), [i, j] = rc(rng, [[1, 4], [0, 3], [1, 5], [2, 5]]), top = ri(rng, 5, 6), f = c.xs.map(() => ri(rng, 1, 3));
            f[i] = top; if (two) f[j] = top;
            return { clue: `The dot plot shows ${c.text}. State the mode, and say whether the data is unimodal or bimodal.`, ...say(two ? `$${c.xs[i]}$ and $${c.xs[j]}$, bimodal` : `$${c.xs[i]}$, unimodal`), worked: two ? `The tallest columns are at ${n(c.xs[i])} and ${n(c.xs[j])}, so there are two modes` : `The tallest column is at ${n(c.xs[i])}, so there is one mode`, diagram: { type: 'dot-plot', essential: true, counts: Object.fromEntries(c.xs.map((x, k) => [x, f[k]])), lo: c.xs[0], hi: c.xs[5], title: c.head } };
        },
        function total(rng) {
            const k = ri(rng, 6, 30), m = ri(rng, 20, 160) / 2, t = k * m;
            if (!Number.isInteger(t)) return null;
            return { clue: `The mean ${rc(rng, ['mass of', 'age of', 'score of'])} ${n(k)} ${rc(rng, ['players', 'members', 'students'])} is ${n(m)}. Find the total of the ${n(k)} values.`, ...amount(t), worked: `$${k} \\times ${m} = ${thin(t)}$` };
        },
        function plotMean(rng) {
            const c = counts(rng), f = c.f.map(v => Math.ceil(v / 2)), N = sum(f), t = sum(c.xs.map((x, i) => x * f[i])), m = t / N;
            if (!exact(m, 1)) return null;
            return { clue: `The dot plot shows ${c.text}. Find the mean.`, ...amount(round(m, 1)), worked: `$\\frac{${c.xs.map((x, i) => `${x} \\times ${f[i]}`).join(' + ')}}{${N}} = \\frac{${t}}{${N}} = ${round(m, 1)}$`, diagram: dots(expand(c.xs, f), c.head) };
        },
    ],
    Medium: [
        function tableMean(rng) {
            const c = counts(rng), N = sum(c.f), t = sum(c.xs.map((x, i) => x * c.f[i])), m = t / N;
            if (onEdge(m, 2)) return null;
            return { clue: `The table shows ${c.text}. Find the mean, to two decimal places if needed.`, ...amount(shown(m, 2)), worked: `$\\frac{${c.xs.map((x, i) => `${x} \\times ${c.f[i]}`).join(' + ')}}{${N}} = \\frac{${t}}{${N}} ${about(m, 2)}$`, diagram: freqTable(c) };
        },
        function tableDeviation(rng) {
            const c = counts(rng), s = sdOf(expand(c.xs, c.f));
            if (onEdge(s, 2)) return null;
            return { clue: `The table shows ${c.text}. Use a calculator to find the standard deviation, $\\sigma$, to two decimal places.`, ...amount(shown(s, 2)), worked: `Enter each value with its frequency, ${n(sum(c.f))} scores in all: $\\sigma_x ${about(s, 2)}$`, diagram: freqTable(c) };
        },
        function tableMedian(rng) {
            const c = counts(rng), xs = expand(c.xs, c.f), N = xs.length, m = middle(xs);
            return { clue: `The table shows ${c.text}. Find the median.`, ...amount(m), worked: `There are ${n(N)} scores, so the median is ${N % 2 ? `score number ${n((N + 1) / 2)}` : `halfway between scores ${n(N / 2)} and ${n(N / 2 + 1)}`}: ${n(m)}`, diagram: freqTable(c) };
        },
        function missingScore(rng) {
            const k = ri(rng, 5, 7), xs = times(k, () => ri(rng, 6, 30)), m = meanOf(xs), known = xs.slice(1);
            if (!Number.isInteger(m)) return null;
            return { clue: `The mean of ${n(k)} scores is ${n(m)}. All but one of them are ${list(known)}. Find the missing score.`, ...amount(xs[0]), worked: `The total is $${k} \\times ${m} = ${k * m}$, and $${k * m} - ${sum(known)} = ${xs[0]}$` };
        },
        function groupedMean(rng) {
            const [title, lo] = rcFresh(rng, GROUPED, 's6 grouped'), f = times(4, () => ri(rng, 2, 9)), mids = times(4, i => lo + 10 * i + 4.5), N = sum(f), t = sum(mids.map((x, i) => x * f[i])), m = t / N;
            if (onEdge(m, 1)) return null;
            return { clue: 'Use the class centres to estimate the mean of the grouped data, to one decimal place.', ...amount(shown(m, 1)), worked: `The class centres are ${list(mids)}. $\\frac{${mids.map((x, i) => `${x} \\times ${f[i]}`).join(' + ')}}{${N}} = \\frac{${t}}{${N}} ${about(m, 1)}$`, diagram: table([title, 'Frequency'], mids.map((x, i) => [`${x - 4.5}–${x + 4.5}`, f[i]])) };
        },
        function spreadsheet(rng) {
            const xs = times(5, () => ri(rng, 4, 40)), [f, what, v] = rc(rng, [['=AVERAGE(B2:B6)', 'the mean', meanOf(xs)], ['=MEDIAN(B2:B6)', 'the median', middle(xs)], ['=MAX(B2:B6)-MIN(B2:B6)', 'the range', rangeOf(xs)]]);
            const how = what === 'the mean' ? `$\\frac{${xs.join(' + ')}}{5} = ${v}$` : what === 'the median' ? `in order, ${list(ordered(xs))}, the middle one is ${n(v)}` : `$${Math.max(...xs)} - ${Math.min(...xs)} = ${v}$`;
            return { clue: `What value does the formula ${f} give in this spreadsheet?`, ...amount(v), worked: `The formula finds ${what} of cells B2 to B6: ${how}`, diagram: sheet(['Day', rc(rng, ['Sales', 'Visitors', 'Calls', 'Orders'])], xs.map((x, i) => [['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i], x])) };
        },
        function consistent(rng) {
            const [a, b] = rcFresh(rng, PAIRS, 's6 pairs'), ma = ri(rng, 50, 80), mb = ma + ri(rng, -3, 3), sa = ri(rng, 20, 90) / 10, sb = ri(rng, 20, 90) / 10;
            if (Math.abs(sa - sb) < 1) return null;
            return { clue: `Over a season, ${a}'s ${rc(rng, ['golf scores', 'netball points', 'quiz marks'])} have a mean of ${n(ma)} and a standard deviation of ${n(sa)}. ${b}'s have a mean of ${n(mb)} and a standard deviation of ${n(sb)}. Who is more consistent?`, ...say(sa < sb ? a : b), worked: `The smaller standard deviation means less spread: $${Math.min(sa, sb)} < ${Math.max(sa, sb)}$` };
        },
        function plotDeviation(rng) {
            const c = counts(rng), f = c.f.map(v => Math.ceil(v / 2)), s = sdOf(expand(c.xs, f));
            if (onEdge(s, 1)) return null;
            return { clue: `The dot plot shows ${c.text}. Find the range and the standard deviation, $\\sigma$, to one decimal place.`, answer: `${rangeOf(c.xs)}, ${shown(s, 1)}`, answerDisplay: `Range ${n(rangeOf(c.xs))}, $\\sigma ${about(s, 1)}$`, worked: `$${c.xs.at(-1)} - ${c.xs[0]} = ${rangeOf(c.xs)}$. From a calculator, $\\sigma_x ${about(s, 1)}$`, diagram: dots(expand(c.xs, f), c.head) };
        },
    ],
    Hard: [
        function bestMeasure(rng) {
            const [what, why] = rcFresh(rng, PAY, 's6 best measure'), base = ri(rng, 40, 70), xs = [...times(6, () => base + ri(rng, 0, 14)), base * 4 + ri(rng, 0, 40)];
            return { ...mcq(rng, `The ${what} are ${list(ordered(xs))}. Which measure of centre is best, and why?`, ['The median, as it is not affected by the outlier', 'The mean, as it uses every value', 'The mode, as it is the largest value', 'The range, as it includes the outlier']), worked: `${why}. The mean is $${round(meanOf(xs), 1)}$, higher than all but one value\nThe median is $${middle(xs)}$, which is typical` };
        },
        function withoutOutlier(rng) {
            const k = rc(rng, [5, 6, 8]), xs = times(k, () => ri(rng, 10, 24)), out = ri(rng, 55, 95), m1 = meanOf([...xs, out]), m2 = meanOf(xs);
            if (!exact(m1, 1) || !exact(m2, 1)) return null;
            return { clue: `A set of scores is ${list([...xs, out])}. By how much does the mean fall if the outlier is removed?`, ...amount(round(m1 - m2, 1)), worked: `With ${n(out)}, $\\frac{${sum(xs) + out}}{${k + 1}} = ${round(m1, 1)}$\nWithout it, $\\frac{${sum(xs)}}{${k}} = ${round(m2, 1)}$\n$${round(m1, 1)} - ${round(m2, 1)} = ${round(m1 - m2, 1)}$` };
        },
        function nextScore(rng) {
            const k = ri(rng, 4, 11), m = ri(rng, 12, 60), up = ri(rng, 1, 3), v = (k + 1) * (m + up) - k * m;
            const c = rcFresh(rng, [['A batter', 'innings', 'runs'], ['A player', 'games', 'points'], ['A student', 'tests', 'marks'], ['A driver', 'trips', 'km']], 's6 next');
            return { clue: `${c[0]} has a mean of ${n(m)} ${c[2]} after ${n(k)} ${c[1]}. After one more, the mean is ${n(m + up)}. How many ${c[2]} came from the last one?`, ...amount(v, ` ${c[2]}`), worked: `The total was $${k} \\times ${m} = ${k * m}$\nThe total is now $${k + 1} \\times ${m + up} = ${(k + 1) * (m + up)}$\n$${(k + 1) * (m + up)} - ${k * m} = ${v}$` };
        },
        function combined(rng) {
            const a = ri(rng, 8, 24), b = ri(rng, 8, 24), ma = ri(rng, 50, 80), mb = ri(rng, 50, 80), m = (a * ma + b * mb) / (a + b);
            if (a === b || Math.abs(ma - mb) < 4 || !exact(m, 1)) return null;
            return { clue: `One class of ${n(a)} students has a mean mark of ${n(ma)}. Another class of ${n(b)} has a mean mark of ${n(mb)}. Find the mean mark of all the students.`, ...amount(round(m, 1)), worked: `$${a} \\times ${ma} + ${b} \\times ${mb} = ${thin(a * ma + b * mb)}$ marks in total\n$${a} + ${b} = ${a + b}$ students\n$\\frac{${thin(a * ma + b * mb)}}{${a + b}} = ${round(m, 1)}$` };
        },
        function compare(rng) {
            const [a, b] = rcFresh(rng, [['Year 9', 'Year 11'], ['Boxes A', 'Boxes B'], ['Morning', 'Evening'], ['Team 1', 'Team 2'], ['Shop P', 'Shop Q']], 's6 compare'), what = rc(rng, ['times', 'scores', 'masses', 'sales']);
            const ma = ri(rng, 40, 80), mb = ma + rc(rng, [-1, 1]) * ri(rng, 4, 12), sa = ri(rng, 3, 14), sb = ri(rng, 3, 14);
            if (Math.abs(sa - sb) < 2) return null;
            const higher = ma > mb, spread = sa > sb, line = (h, s) => `${a}: ${h ? 'higher' : 'lower'} on average and ${s ? 'more' : 'less'} spread out`;
            return { ...mcq(rng, `The table compares two sets of ${what}. Which statement is correct?`, [line(higher, spread), line(!higher, spread), line(higher, !spread), line(!higher, !spread)]), worked: `The means give the average, and $${ma} ${higher ? '>' : '<'} ${mb}$\nThe standard deviations give the spread, and $${sa} ${spread ? '>' : '<'} ${sb}$`, diagram: table(['', 'Mean', 'Standard deviation'], [[a, ma, sa], [b, mb, sb]]) };
        },
        function unknownFrequency(rng) {
            const c = counts(rng, 4), i = ri(rng, 1, 3), N = sum(c.f), t = sum(c.xs.map((x, j) => x * c.f[j])), m = t / N, k = c.f[i], x = c.xs[i], N0 = N - k, t0 = t - x * k;
            if (!exact(m, 1) || Math.abs(x - m) < 0.05) return null;
            const mm = round(m, 1), left = round(m * N0, 1), gap = round(x - m, 1);
            return { clue: `The table shows ${c.text}. The mean is ${n(mm)}. Find the missing frequency, $k$.`, ...amount(k), worked: `$${t0} + ${x === 1 ? '' : x}k = ${mm}(${N0} + k)$\n${gap > 0 ? `$${gap === 1 ? '' : gap}k = ${round(left - t0, 1)}$` : `$${gap === -1 ? '' : -gap}k = ${round(t0 - left, 1)}$`}\n$k = ${k}$`, diagram: table([c.head, 'Frequency'], c.xs.map((v, j) => [v, j === i ? { b: true, s: 'k' } : c.f[j]])) };
        },
        function deviationFalls(rng) {
            const xs = times(6, () => ri(rng, 12, 26)), out = ri(rng, 50, 80), s1 = sdOf([...xs, out]), s2 = sdOf(xs), a = round(s1, 1), b = round(s2, 1);
            if (onEdge(s1, 1) || onEdge(s2, 1) || onEdge(s1 - s2, 0) || Math.round(a - b) !== Math.round(s1 - s2)) return null;
            const d = Math.round(s1 - s2);
            return { clue: `For the scores ${list([...xs, out])}, by how much does the standard deviation, $\\sigma$, fall when ${n(out)} is left out? Answer to the nearest whole number.`, ...amount(d), worked: `With ${n(out)}, $\\sigma_x ${about(s1, 1)}$\nWithout it, $\\sigma_x ${about(s2, 1)}$\n$${shown(s1, 1)} - ${shown(s2, 1)} ${eq(a - b, d)} ${d}$` };
        },
    ],
};

// ── Quartiles, box plots and outliers ───────────────────────────────────────────
const PLOTS = [['Mark', 30, 5], ['Age (years)', 5, 5], ['Time (min)', 10, 5], ['Height (cm)', 140, 5], ['Mass (kg)', 40, 5], ['Daily sales', 10, 10]];
/** Five values for a box plot, all on a gridline or halfway between two. */
function plot(rng) {
    const [title, lo, u] = rcFresh(rng, PLOTS, 's6 plots'), gaps = times(4, () => ri(rng, 1, 4)), at = (k) => lo + u * k;
    const s = ri(rng, 1, 3), v = [s, s + gaps[0], s + gaps[0] + gaps[1], s + gaps[0] + gaps[1] + gaps[2], s + sum(gaps)].map(at);
    return { title, five: v, diagram: { type: 'box-plot', essential: true, min: v[0], q1: v[1], med: v[2], q3: v[3], max: v[4], lo: lo, hi: v[4] + u, title } };
}
/** Two plots on one scale. */
function twoPlots(rng) {
    const labels = rcFresh(rng, [['Class A', 'Class B'], ['Team 1', 'Team 2'], ['Shop P', 'Shop Q'], ['Men', 'Women'], ['Bus', 'Train']], 's6 two plots');
    const five = labels.map(() => { const g = times(4, () => 5 * ri(rng, 1, 3)), s = 5 * ri(rng, 2, 5); return times(5, i => s + sum(g.slice(0, i))); });
    const all = five.flat(), what = rc(rng, labels[0] === 'Bus' ? ['travel times, in minutes,'] : labels[0].startsWith('Shop') ? ['daily sales'] : ['scores', 'ages']);
    return { labels, five, what, diagram: { type: 'box-plots', essential: true, plots: labels.map((label, i) => ({ label, min: five[i][0], q1: five[i][1], med: five[i][2], q3: five[i][3], max: five[i][4] })), lo: Math.min(...all) - 5, hi: Math.max(...all) + 5 } };
}
const FIVE = ['minimum', 'lower quartile', 'median', 'upper quartile', 'maximum'];

const BOX = {
    Easy: [
        function readPlot(rng) {
            const p = plot(rng), i = ri(rng, 0, 4);
            return { clue: `${rc(rng, ['What is the', 'Read the'])} ${FIVE[i]} from the box plot${rng() < 0.5 ? '.' : ', using the scale.'}`.replace(/^(What.*)\.$/, '$1?'), ...readOff(p.five[i], p.title), worked: `The ${FIVE[i]} is ${['the left end of the whisker', 'the left side of the box', 'the line inside the box', 'the right side of the box', 'the right end of the whisker'][i]}: ${n(p.five[i])}`, diagram: p.diagram };
        },
        function plotIqr(rng) {
            const p = plot(rng), [, q1, , q3] = p.five;
            return { clue: 'Find the interquartile range from the box plot.', ...readOff(q3 - q1, p.title), worked: `$Q_3 - Q_1 = ${q3} - ${q1} = ${q3 - q1}$`, diagram: p.diagram };
        },
        function plotRange(rng) {
            const p = plot(rng);
            return { clue: 'Find the range of the data in the box plot.', ...readOff(p.five[4] - p.five[0], p.title), worked: `$${p.five[4]} - ${p.five[0]} = ${p.five[4] - p.five[0]}$`, diagram: p.diagram };
        },
        function iqrFrom(rng) {
            const q1 = ri(rng, 12, 60) / 2, d = ri(rng, 6, 40) / 2;
            return { clue: `A set of ${rc(rng, ['scores', 'ages', 'masses', 'prices'])} has a lower quartile of ${n(q1)} and an upper quartile of ${n(q1 + d)}. Find the interquartile range.`, ...amount(d), worked: `$${q1 + d} - ${q1} = ${d}$` };
        },
        function orderedQuartile(rng) {
            const s = ordered(times(rc(rng, [7, 8, 10, 11]), () => ri(rng, 3, 40))), upper = rng() < 0.5, [q1, q3] = quartersOf(s), h = Math.floor(s.length / 2), half = upper ? s.slice(-h) : s.slice(0, h), v = upper ? q3 : q1;
            return { clue: `These ${rc(rng, ['scores', 'values'])} are in order: ${list(s)}. Find the ${upper ? 'upper' : 'lower'} quartile.`, ...amount(v), worked: `It is the median of the ${upper ? 'upper' : 'lower'} half, ${list(half)}: ${n(v)}` };
        },
        function quarterOf(rng) {
            const N = 4 * ri(rng, 10, 60), above = rng() < 0.5, [q, part, text] = rc(rng, [['the lower quartile', above ? 0.75 : 0.25, above], ['the median', 0.5, above], ['the upper quartile', above ? 0.25 : 0.75, above]]);
            return { clue: `A box plot shows the marks of ${n(N)} students, who all have different marks. About how many are ${text ? 'above' : 'below'} ${q}?`, ...amount(N * part), worked: `$${part * 100}\\%$ of them are ${text ? 'above' : 'below'} it: $${part} \\times ${N} = ${N * part}$` };
        },
        function percentBetween(rng) {
            const [i, j] = rcFresh(rng, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4]], 's6 between');
            return { clue: `About what percentage of the data lies between the ${FIVE[i]} and the ${FIVE[j]}?`, ...amount(25 * (j - i), '%'), worked: `The five-number summary cuts the data into quarters of $25\\%$: $${j - i} \\times 25 = ${25 * (j - i)}$` };
        },
    ],
    Medium: [
        function fiveNumbers(rng) {
            const d = drawList(rng, rc(rng, [7, 8, 9, 10, 11])), s = ordered(d.xs), five = fiveOf(s);
            return { clue: `${d.text} ${list(d.xs)}. Find the five-number summary.`, answer: five.join(', '), answerDisplay: list(five), worked: `In order: ${list(s)}. The minimum is ${n(five[0])}, $Q_1 = ${five[1]}$, the median is ${n(five[2])}, $Q_3 = ${five[3]}$ and the maximum is ${n(five[4])}` };
        },
        function listIqr(rng) {
            const d = drawList(rng, rc(rng, [8, 9, 10, 11])), s = ordered(d.xs), [q1, q3] = quartersOf(s);
            return { clue: `${d.text} ${list(d.xs)}. Calculate the interquartile range.`, ...amount(q3 - q1, d.unit), worked: `In order: ${list(s)}. $Q_3 - Q_1 = ${q3} - ${q1} = ${q3 - q1}$` };
        },
        function fence(rng) {
            const q1 = ri(rng, 20, 60), d = 2 * ri(rng, 3, 12), up = rng() < 0.5, v = up ? q1 + d + 1.5 * d : q1 - 1.5 * d;
            if (v < 0) return null;
            return { clue: `A data set has $Q_1 = ${q1}$ and $Q_3 = ${q1 + d}$. ${up ? 'Above' : 'Below'} what value is a score an outlier?`, ...amount(v), worked: `The IQR is $${q1 + d} - ${q1} = ${d}$. $${up ? `${q1 + d} + 1.5 \\times ${d}` : `${q1} - 1.5 \\times ${d}`} = ${v}$` };
        },
        function isOutlier(rng) {
            const q1 = ri(rng, 20, 60), d = 2 * ri(rng, 3, 12), f = q1 + d + 1.5 * d, yes = rng() < 0.5, x = f + (yes ? ri(rng, 1, 5) : -ri(rng, 1, 5));
            return { clue: `The ${rc(rng, ['times', 'marks', 'ages', 'prices'])} in a survey have a lower quartile of ${n(q1)} and an upper quartile of ${n(q1 + d)}. Is a value of ${n(x)} an outlier?`, ...say(yes ? 'Yes' : 'No'), worked: `The upper limit is $${q1 + d} + 1.5 \\times ${d} = ${f}$, and $${x} ${yes ? '>' : '<'} ${f}$` };
        },
        function plotOutlier(rng) {
            const p = plot(rng), [, q1, , q3] = p.five, d = q3 - q1, f = q3 + 1.5 * d;
            if (!Number.isInteger(f)) return null;
            return { clue: 'Use the box plot to find the smallest whole number that would be an outlier above the box.', ...readOff(f + 1, p.title), worked: `The IQR is $${q3} - ${q1} = ${d}$. $${q3} + 1.5 \\times ${d} = ${f}$, so the first whole number above it is ${n(f + 1)}`, diagram: p.diagram };
        },
        function dotIqr(rng) {
            const c = counts(rng, 6), xs = expand(c.xs, c.f.map(v => Math.ceil(v / 2))), [q1, q3] = quartersOf(xs);
            if (xs.length % 2 || q1 === q3) return null;
            return { clue: `The dot plot shows ${c.text}. Find the interquartile range.`, ...amount(q3 - q1), worked: `Each half has ${n(xs.length / 2)} dots, so $Q_1 = ${q1}$ and $Q_3 = ${q3}$. $${q3} - ${q1} = ${q3 - q1}$`, diagram: dots(xs, c.head) };
        },
        function plotCount(rng) {
            const p = plot(rng), N = 4 * ri(rng, 10, 50), i = ri(rng, 1, 3), above = rng() < 0.5, q = above ? 4 - i : i;
            return { clue: `The box plot shows the results of ${n(N)} people. About how many are ${above ? 'above' : 'below'} ${n(p.five[i])}?`, ...amount(N * q / 4), worked: `${n(p.five[i])} is the ${FIVE[i]}, so $${25 * q}\\%$ are ${above ? 'above' : 'below'} it. $${q / 4} \\times ${N} = ${N * q / 4}$`, diagram: p.diagram };
        },
    ],
    Hard: [
        function findOutliers(rng) {
            const base = ri(rng, 20, 45), xs = ordered([...times(9, () => base + ri(rng, 0, 12)), base + ri(rng, 20, 45)]), [q1, q3] = quartersOf(xs), d = q3 - q1, hi = q3 + 1.5 * d, lo = q1 - 1.5 * d, out = xs.filter(x => x > hi || x < lo);
            if (out.length !== 1 || out[0] !== xs[9] || d < 3) return null;
            return { clue: `Use the $1.5 \\times$ IQR rule to find the outlier in these scores: ${list(xs)}.`, ...amount(out[0]), worked: `$Q_1 = ${q1}$, $Q_3 = ${q3}$, and the IQR is $${q3} - ${q1} = ${d}$\n$${q3} + 1.5 \\times ${d} = ${hi}$\n$${out[0]} > ${hi}$, so ${n(out[0])} is an outlier` };
        },
        function backToQ1(rng) {
            const q1 = ri(rng, 20, 60), d = 2 * ri(rng, 3, 12), q3 = q1 + d, f = q3 + 1.5 * d;
            return { clue: `For a data set, any score above ${n(f)} is an outlier, and the upper quartile is ${n(q3)}. Find the lower quartile.`, ...amount(q1), worked: `$1.5 \\times$ IQR is $${f} - ${q3} = ${f - q3}$\nThe IQR is $${f - q3} \\div 1.5 = ${d}$\n$${q3} - ${d} = ${q1}$` };
        },
        function compareIqr(rng) {
            const t = twoPlots(rng), d = t.five.map(f => f[3] - f[1]);
            if (d[0] === d[1]) return null;
            const i = d[0] > d[1] ? 0 : 1;
            return { clue: `The box plots show two sets of ${t.what.replace(/,$/, '')}. Which has the larger interquartile range, and by how much?`, ...say(`${t.labels[i]}, by $${Math.abs(d[0] - d[1])}$`), worked: `For ${t.labels[0]}, $${t.five[0][3]} - ${t.five[0][1]} = ${d[0]}$\nFor ${t.labels[1]}, $${t.five[1][3]} - ${t.five[1][1]} = ${d[1]}$\n$${Math.max(...d)} - ${Math.min(...d)} = ${Math.abs(d[0] - d[1])}$`, diagram: t.diagram };
        },
        function comparePlots(rng) {
            const t = twoPlots(rng), [a, b] = t.five, [A, B] = t.labels, ia = a[3] - a[1], ib = b[3] - b[1];
            if (a[2] === b[2] || ia === ib) return null;
            const hi = a[2] > b[2], sp = ia > ib, line = (h, s) => `${A} has the ${h ? 'higher' : 'lower'} median and the ${s ? 'larger' : 'smaller'} IQR`;
            return { ...mcq(rng, `Compare the two sets of ${t.what.replace(/,$/, '')}. Which statement is true?`, [line(hi, sp), line(!hi, sp), line(hi, !sp), line(!hi, !sp)]), worked: `The medians are $${a[2]}$ for ${A} and $${b[2]}$ for ${B}\nThe IQRs are $${ia}$ and $${ib}$`, diagram: t.diagram };
        },
        function bothAbove(rng) {
            const t = twoPlots(rng), i = ri(rng, 1, 3), v = t.five[0][i], j = t.five[1].indexOf(v), N = 4 * ri(rng, 5, 25), M = 4 * ri(rng, 5, 25);
            if (j < 1 || j > 3 || (i === j) || N === M) return null;
            const p = (4 - i) / 4, q = (4 - j) / 4;
            return { clue: `The box plots show ${n(N)} results for ${t.labels[0]} and ${n(M)} for ${t.labels[1]}. About how many results are above ${n(v)} altogether?`, ...amount(p * N + q * M), worked: `For ${t.labels[0]}, $${p} \\times ${N} = ${p * N}$\nFor ${t.labels[1]}, $${q} \\times ${M} = ${q * M}$\n$${p * N} + ${q * M} = ${p * N + q * M}$`, diagram: t.diagram };
        },
        function outlierEffect(rng) {
            const base = ri(rng, 10, 30), xs = ordered(times(8, () => base + ri(rng, 0, 14))), out = base + ri(rng, 40, 70), all = [...xs, out], r = rangeOf(xs), [q1, q3] = quartersOf(xs), [p1, p3] = quartersOf(all), ask = rng() < 0.5;
            if (p3 - p1 === q3 - q1) return null;
            const d = ask ? rangeOf(all) - r : Math.abs(p3 - p1 - (q3 - q1));
            if (!ask && p3 - p1 < q3 - q1) return null;
            return { clue: `A set of scores is ${list(all)}. If the ${n(out)} is removed, by how much does the ${ask ? 'range' : 'interquartile range'} fall?`, ...amount(d), worked: ask ? `With it, $${out} - ${xs[0]} = ${out - xs[0]}$\nWithout it, $${xs[7]} - ${xs[0]} = ${r}$\n$${out - xs[0]} - ${r} = ${d}$` : `With it, $${p3} - ${p1} = ${p3 - p1}$\nWithout it, $${q3} - ${q1} = ${q3 - q1}$\n$${p3 - p1} - ${q3 - q1} = ${d}$` };
        },
        function whichSpread(rng) {
            const c = rcFresh(rng, [['house prices', 'one mansion'], ['incomes in a town', 'one very rich resident'], ['phone bills in a street, in dollars,', 'one business'], ['times in a fun run', 'one injured walker'], ['daily rainfall in a month', 'one severe storm']], 's6 which spread'), five = fiveOf([...times(7, () => ri(rng, 20, 50)), ri(rng, 120, 200)]);
            return { ...mcq(rng, `The ${c[0]} have a range of ${n(five[4] - five[0])} and an interquartile range of ${n(five[3] - five[1])}. The data includes ${c[1]}. Which measure of spread describes it better?`, ['The IQR, as it ignores the extreme values', 'The range, as it uses every value', 'The range, as it is the larger number', 'Neither, as both ignore the outlier']), worked: `The outlier stretches the range. The IQR measures only the middle $50\\%$ of the data` };
        },
    ],
};

export const SUMMARY_KINDS = { centre: CENTRE, quartiles: BOX };
