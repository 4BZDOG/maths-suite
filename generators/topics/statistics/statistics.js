// =============================================================
// generators/topics/statistics/statistics.js
// Statistics: stem-and-leaf plots, and the generator of each other skill: averages.js (mean,
// median, mode, range), spread.js (quartiles, box plots, standard deviation), bivariate.js
// (lines of best fit as models) and scatter.js (association).
// =============================================================

import { rc, ri } from '../../genUtils.js';
import { contextFor, inUnits } from '../../shared/contexts.js';
import { pickOp } from '../../shared/opPicker.js';
import { genMeanMedian, genModeRange } from './averages.js';
import { genBivariate } from './bivariate.js';
import { _genScatter } from './scatter.js';
import { genBoxPlot, genFiveNumber, genIqr, genStdDev } from './spread.js';
import { number, percent } from '../../shared/answers.js';
import { RETRY, retry } from '../../shared/retry.js';

// Build a stem-and-leaf plot question (MA4-DAT-C-01). The full dataset is
// recoverable from the rendered plot. Easy reads one value off the plot, Medium uses
// the standard median/range/mode, and Hard adds a second step (part of the data, two
// summaries compared, or a percentage).
function _genStemLeaf(rng, diff) {
    return retry(() => _genStemLeafOnce(rng, diff), 31);
}

function _genStemLeafOnce(rng, diff) {
    const n = diff === 'Easy' ? ri(rng, 9, 12) : diff === 'Medium' ? 11 : rc(rng, [13, 15, 20, 25]);
    const hi = diff === 'Easy' ? 49 : 69;
    const data = Array.from({ length: n }, () => ri(rng, 10, hi)).sort((a, b) => a - b);
    const stems = {};
    // Every stem from the first to the last is on the plot, with or without leaves.
    for (let s = Math.floor(data[0] / 10); s <= Math.floor(data[n - 1] / 10); s++) stems[s] = [];
    for (const v of data) stems[Math.floor(v / 10)].push(v % 10);
    const stemKeys = Object.keys(stems).map(Number).sort((a, b) => a - b);
    // Plain-text rows (no LaTeX) so the plot renders identically in the HTML
    // preview and the PDF text converter.
    const k0 = stemKeys[0], leaf0 = stems[k0][0];
    if (Math.max(...stemKeys.map(k => stems[k].length)) > 9) return RETRY;
    const plot = {
        type: 'stem-leaf', essential: true,
        rows: stemKeys.map(s => ({ stem: s, leaves: stems[s] })),
        key: `${k0} | ${leaf0} = ${k0 * 10 + leaf0}`,
    };

    const median = n % 2 ? data[(n - 1) / 2] : (data[n / 2 - 1] + data[n / 2]) / 2;
    const range = data[n - 1] - data[0];
    // unique mode (rebuild on a tie so the answer is well defined)
    const counts = {};
    for (const v of data) counts[v] = (counts[v] || 0) + 1;
    const maxC = Math.max(...Object.values(counts));
    const modes = Object.keys(counts).filter(k => counts[k] === maxC).map(Number);

    const C = contextFor(rng, data);
    if (!C) return RETRY;
    const intro = `The stem-and-leaf plot shows ${C.what(n)}.`;
    const out = (clue, ans, worked) => ({ clue, ...(typeof ans === 'object' ? ans : inUnits(C, ans)), exact: true, worked, notes: 'Statistics', diagram: plot });

    if (diff === 'Easy') {
        // one direct step: read a count or an end value straight off the plot
        const k = rc(rng, ['count', 'min', 'max']);
        if (k === 'count') {
            const s0 = rc(rng, stemKeys), m = stems[s0].length;
            return out(`${intro} How many of the values are in the $${s0 * 10}$s?`, number(m), `Count the leaves on the row with stem $${s0}$: $${m}$.`);
        }
        if (k === 'min') return out(`${intro} What is the {{constraint:smallest}} value shown?`, data[0], `The first leaf on the top row gives the smallest value, $${data[0]}$.`);
        return out(`${intro} What is the {{constraint:largest}} value shown?`, data[n - 1], `The last leaf on the bottom row gives the largest value, $${data[n - 1]}$.`);
    }

    if (diff === 'Hard') {
        // an extra step: part of the data, two summaries compared, or a percentage
        const k = rc(rng, ['atLeast', 'rangeAtLeast', 'modeMedian', 'percent']);
        const T = 10 * ri(rng, 2, 5), sub = data.filter(v => v >= T);
        if (k === 'percent') {
            const p = 100 * sub.length / n;
            if (!Number.isInteger(p) || p < 10 || p > 90) return RETRY;
            return out(`${intro} What percentage of the values are at least $${T}$?`, percent(p), `$${sub.length}$ of the $${n}$ values are $${T}$ or more: $\\frac{${sub.length}}{${n}} \\times 100\\% = ${p}\\%$`);
        }
        if (k === 'atLeast') {
            if (sub.length < 3 || sub.length === n) return RETRY;
            const mid = sub.length / 2, md = sub.length % 2 ? sub[(sub.length - 1) / 2] : (sub[mid - 1] + sub[mid]) / 2, m = inUnits(C, md);
            return out(`${intro} How many of the values are at least $${T}$, and what is the {{concept:median}} of these?`,
                { answer: `${sub.length}, ${m.answer}`, answerDisplay: `$${sub.length}$ values, median ${m.answerDisplay}` },
                `Count the leaves from the stem $${T / 10}$ down: $${sub.length}$ values. The middle of these is $${md}$.`);
        }
        if (k === 'rangeAtLeast') {
            if (sub.length < 2 || sub.length === n) return RETRY;
            const r = sub[sub.length - 1] - sub[0];
            return out(`${intro} Work out the {{concept:data range}} of the values that are at least $${T}$.`, r,
                `Values of at least $${T}$ run from $${sub[0]}$ to $${sub[sub.length - 1]}$, so the range is $${sub[sub.length - 1]} - ${sub[0]} = ${r}$.`);
        }
        if (modes.length !== 1 || modes[0] === median) return RETRY;
        const [hi, lo] = [Math.max(modes[0], median), Math.min(modes[0], median)];
        return out(`${intro} Find the difference between the {{concept:mode}} and the {{concept:median}}.`, hi - lo,
            `Mode $= ${modes[0]}$ and median $= ${median}$, so the difference is $${hi} - ${lo} = ${hi - lo}$.`);
    }

    // Medium: the standard skill — median, range or mode
    const want = rc(rng, ['median', 'range', 'mode']);
    if (want === 'mode' && modes.length !== 1) return RETRY;
    const stem = `${intro} Find the {{concept:${want === 'range' ? 'data range' : want}}}.`;
    const ans = want === 'median' ? median : want === 'range' ? range : modes[0];
    const worked = want === 'median'
        ? `With $${n}$ ordered values, the median is the middle (${(n + 1) / 2}th) value $= ${median}$.`
        : want === 'range'
            ? `$\\text{range} = ${data[n - 1]} - ${data[0]} = ${range}$`
            : `The most frequent value is $${modes[0]}$ (appears $${maxC}$ times).`;
    return out(stem, ans, worked);
}

const OPS = {
    'mean-median': genMeanMedian, 'mode-range': genModeRange, iqr: genIqr, 'stem-leaf': _genStemLeaf,
    'five-number-summary': genFiveNumber, 'std-dev': genStdDev, 'box-plot': genBoxPlot, bivariate: genBivariate, scatter: _genScatter,
};

export function genStatistics(rng, diff, allowedOps) {
    const op = pickOp(rng, Object.keys(OPS).filter(k => allowedOps.includes(k)));
    return op ? OPS[op](rng, diff) : null;
}
