// =============================================================
// generators/topics/statistics/statistics.js
// Statistics: stem-and-leaf plots (Stage 4) and the Stage 5 operations (five-number
// summary, box plots, standard deviation, bivariate data). Averages of a list are in
// averages.js, what the numbers are about in contexts.js, and scatter plots in scatter.js.
// =============================================================

import { fixedHU, par, rc, ri, round } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';
import { genIqr, genMeanMedian, genModeRange } from './averages.js';
import { contextFor, inUnits, told } from './contexts.js';
import { _genScatter } from './scatter.js';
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

function _genStatisticsS5Op(rng, diff, op) {
    // population standard deviation (MA5-DAT-C-01), to 2 d.p.
    if (op === 'std-dev') {
        const sdOf = (xs) => {
            const m = xs.reduce((a, b) => a + b, 0) / xs.length;
            return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
        };
        if (diff === 'Hard') {
            // Hard is a step beyond one data set: compare the spread of two sets, or see
            // that adding a constant to every value leaves the standard deviation unchanged.
            if (rng() < 0.5) {
                const A = Array.from({ length: 6 }, () => ri(rng, 2, 30));
                const B = Array.from({ length: 6 }, () => ri(rng, 2, 30));
                const gapSd = Math.abs(sdOf(A) - sdOf(B));
                if (gapSd < 0.05) return null;
                const dctx = contextFor(rng, [...A, ...B])?.of ?? 'scores';
                return { clue: `Set A and Set B show ${dctx}. Set A is $${A.join(', ')}$ and Set B is $${B.join(', ')}$. Find the difference between their population standard deviations, to 2 d.p.`,
                    answer: fixedHU(gapSd, 2), answerDisplay: `$${fixedHU(gapSd, 2)}$`,
                    worked: `$\\sigma_A = ${fixedHU(sdOf(A), 3)}$, $\\sigma_B = ${fixedHU(sdOf(B), 3)}$; difference $= ${fixedHU(gapSd, 2)}$` };
            }
            const C = Array.from({ length: 6 }, () => ri(rng, 2, 20));
            const addc = ri(rng, 2, 12);
            const sdC = sdOf(C);
            const dctx2 = contextFor(rng, [...C, ...C.map(v => v + addc)])?.of ?? 'scores';
            return { clue: `The ${dctx2} $${C.join(', ')}$ are each increased by $${addc}$. Find the {{concept:population standard deviation}} of the new values, to 2 d.p.`,
                answer: fixedHU(sdC, 2), answerDisplay: `$${fixedHU(sdC, 2)}$`,
                worked: `Adding $${addc}$ to every value shifts the mean by $${addc}$ but leaves the spread unchanged, so $\\sigma = ${fixedHU(sdC, 2)}$.` };
        }
        const n = diff === 'Easy' ? 5 : 6;
        const data = Array.from({ length: n }, () => ri(rng, 2, diff === 'Hard' ? 30 : 15));
        const mean = data.reduce((a, b) => a + b, 0) / n;
        const variance = data.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
        const sd = round(Math.sqrt(variance), 2);
        const sdTxt = fixedHU(sd, 2);
        const dctx = contextFor(rng, data)?.of ?? 'scores';
        return { clue: `Calculate the {{concept:population standard deviation}} of the ${dctx} $${data.join(', ')}$ (to 2 d.p.).`,
            answer: sdTxt, answerDisplay: `$${sdTxt}$`,
            worked: `Mean $= ${round(mean, 2)}$, variance $= ${round(variance, 2)}$, so $\\sigma = ${sdTxt}$ (population).` };
    }

    // box plots & the 1.5×IQR outlier rule (MA5-DAT-C-01)
    if (op === 'box-plot') {
        // Easy reads the summary straight off a drawn plot; Medium adds one step (range, IQR or
        // a fence from given quartiles); Hard adds a step beyond that (fences read off the plot,
        // an outlier test, or working back from a fence to Q3).
        if (diff === 'Easy' || (diff === 'Medium' && rng() < 0.5) || (diff === 'Hard' && rng() < 0.45)) {
            const big = diff !== 'Easy' && rng() < 0.5;
            const st = big ? 5 : 1;
            const mn = st * ri(rng, big ? 1 : 2, big ? 6 : 14);
            const q1v = mn + st * ri(rng, big ? 1 : 2, big ? 3 : 6);
            const medv = q1v + st * ri(rng, big ? 1 : 2, big ? 3 : 6);
            const q3v = medv + st * ri(rng, big ? 1 : 2, big ? 3 : 6);
            const mx = q3v + st * ri(rng, big ? 1 : 2, big ? 4 : 8);
            const ctx = rc(rng, ['the marks scored in a class test', 'the time (in minutes) students spent on homework', 'the heights (in cm) of plants in an experiment', 'the number of points scored by a team over a season']);
            const plot = { type: 'box-plot', essential: true, min: mn, q1: q1v, med: medv, q3: q3v, max: mx };
            const iqrv = q3v - q1v;
            const readAsks = [
                { q: 'Find the {{concept:median}}.', a: medv, w: `The median is the line inside the box: $${medv}$.` },
                { q: 'Find the {{concept:data range}}.', a: mx - mn, w: `$\\text{range} = ${mx} - ${mn} = ${mx - mn}$` },
                { q: 'State the {{concept:upper quartile}} ($Q_3$).', a: q3v, w: `$Q_3$ is the right-hand end of the box: $${q3v}$.` },
                { q: 'State the {{concept:lower quartile}} ($Q_1$).', a: q1v, w: `$Q_1$ is the left-hand end of the box: $${q1v}$.` },
            ];
            const stepAsks = [
                { q: 'Find the {{concept:data range}}.', a: mx - mn, w: `$\\text{range} = ${mx} - ${mn} = ${mx - mn}$` },
                { q: 'Find the {{concept:interquartile range (IQR)}}.', a: iqrv, w: `$\\text{IQR} = Q_3 - Q_1 = ${q3v} - ${q1v} = ${iqrv}$` },
            ];
            const fenceAsks = [
                { q: 'Calculate the {{concept:upper outlier fence}} using the $1.5 \\times \\text{IQR}$ rule.', a: q3v + 1.5 * iqrv, w: `IQR $= ${iqrv}$; upper fence $= ${q3v} + 1.5(${iqrv}) = ${q3v + 1.5 * iqrv}$` },
                { q: 'Calculate the {{concept:lower outlier fence}} using the $1.5 \\times \\text{IQR}$ rule.', a: q1v - 1.5 * iqrv, w: `IQR $= ${iqrv}$; lower fence $= ${q1v} - 1.5(${iqrv}) = ${q1v - 1.5 * iqrv}$` },
            ];
            const pick = rc(rng, diff === 'Easy' ? readAsks : diff === 'Medium' ? stepAsks : fenceAsks);
            return { clue: `The box plot summarises ${ctx}. ${pick.q}`, answer: String(pick.a), answerDisplay: `$${pick.a}$`, worked: pick.w, diagram: plot };
        }
        const q1 = ri(rng, 10, 40);
        const iqr = ri(rng, 8, 25);
        const q3 = q1 + iqr;
        const lower = q1 - 1.5 * iqr, upper = q3 + 1.5 * iqr;
        if (diff === 'Medium') {
            // compute one outlier fence from the given quartiles (IQR, then the fence)
            const wantUpper = rng() < 0.5;
            const ans = wantUpper ? upper : lower;
            return { clue: `A dataset has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Find the ${wantUpper ? 'upper' : 'lower'} outlier fence using the $1.5 \\times \\text{IQR}$ rule.`,
                answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `IQR $= ${q3} - ${q1} = ${iqr}$; ${wantUpper ? `upper $= ${q3} + 1.5(${iqr}) = ${upper}$` : `lower $= ${q1} - 1.5(${iqr}) = ${lower}$`}` };
        }
        if (rng() < 0.6) {
            // Hard: test a candidate value against the 1.5×IQR fences
            const outlier = rng() < 0.5;
            const value = outlier
                ? (rng() < 0.5 ? Math.round(lower - ri(rng, 1, 8)) : Math.round(upper + ri(rng, 1, 8)))
                : Math.round((q1 + q3) / 2 + ri(rng, -iqr / 2, iqr / 2));
            const isOut = value < lower || value > upper;
            return { clue: `A dataset has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Using the $1.5 \\times \\text{IQR}$ rule, is $${value}$ an {{concept:outlier}}? (Yes/No)`,
                answer: isOut ? 'Yes' : 'No', answerDisplay: isOut ? 'Yes' : 'No',
                worked: `IQR $= ${iqr}$; fences $[${lower}, ${upper}]$. $${value}$ is ${isOut ? 'outside' : 'inside'} ⇒ ${isOut ? 'outlier' : 'not an outlier'}.` };
        }
        // Hard, reverse: the IQR is 2.5 times the gap between the upper fence and Q1 (no Q3 given)
        const r1 = ri(rng, 10, 40), halfIqr = ri(rng, 3, 10), rIqr = 2 * halfIqr;
        const r3 = r1 + rIqr, rUpper = r3 + 1.5 * rIqr;
        return { clue: `A dataset has $Q_1 = ${r1}$, and its upper outlier fence is $${rUpper}$ using the $1.5 \\times \\text{IQR}$ rule. Find $Q_3$.`,
            answer: String(r3), answerDisplay: `$${r3}$`,
            worked: `$${rUpper} = Q_3 + 1.5(Q_3 - ${r1})$, so $${rUpper} - ${r1} = 2.5\\,\\text{IQR}$, IQR $= ${rIqr}$ and $Q_3 = ${r1} + ${rIqr} = ${r3}$` };
    }

    if (op === 'five-number-summary') {
        const n = diff === 'Easy' ? 8 : diff === 'Medium' ? 10 : 12;
        const hi = diff === 'Easy' ? 15 : diff === 'Medium' ? 25 : 40;
        const data = Array.from({ length: n }, () => ri(rng, 1, hi) * 2).sort((a, b) => a - b);
        const mid = Math.floor(n / 2);
        const lower = data.slice(0, mid);
        const upper = data.slice(n % 2 ? mid + 1 : mid);
        const medArr = n % 2 ? [data[mid]] : [data[mid - 1], data[mid]];
        const med = medArr.length === 1 ? medArr[0] : (medArr[0] + medArr[1]) / 2;
        const lMid = Math.floor(lower.length / 2);
        const q1 = lower.length % 2 ? lower[lMid] : (lower[lMid - 1] + lower[lMid]) / 2;
        const uMid = Math.floor(upper.length / 2);
        const q3 = upper.length % 2 ? upper[uMid] : (upper[uMid - 1] + upper[uMid]) / 2;
        const iqr = q3 - q1;
        if (iqr <= 0) return null;
        const choices = diff === 'Easy'
            ? ['Q1', 'Q3', 'median', 'min', 'max', 'range', 'five']
            : diff === 'Medium'
            ? ['Q1', 'Q3', 'median', 'IQR', 'min', 'max', 'range', 'five']
            : ['IQR', 'Q1', 'Q3', 'min', 'max', 'range', 'five'];
        const choice = rc(rng, choices);
        let ans, clueQ, wk;
        if (choice === 'five') {
            // The full summary, written in order: min, Q1, median, Q3, max.
            ans = `${data[0]}, ${q1}, ${med}, ${q3}, ${data[n - 1]}`;
            clueQ = 'Find the {{concept:five-number summary}} (minimum, Q1, median, Q3 and maximum)';
            wk = `Minimum $${data[0]}$, median $${med}$ and maximum $${data[n - 1]}$; $Q_1$ is the median of the lower half and $Q_3$ that of the upper half, giving $${ans}$.`;
        }
        else if (choice === 'Q1') { ans = q1; clueQ = 'Find Q1 (lower quartile)'; wk = `Lower half $${lower.join(', ')}$; its median $= ${q1}$, so $Q_1 = ${q1}$.`; }
        else if (choice === 'Q3') { ans = q3; clueQ = 'Find Q3 (upper quartile)'; wk = `Upper half $${upper.join(', ')}$; its median $= ${q3}$, so $Q_3 = ${q3}$.`; }
        else if (choice === 'median') { ans = med; clueQ = 'Find the {{concept:median}}'; wk = `Middle of the $${n}$ ordered values $${medArr.join(', ')}$, so median $= ${med}$.`; }
        else if (choice === 'IQR') { ans = iqr; clueQ = 'Find the interquartile range ({{concept:IQR}})'; wk = `$\\text{IQR} = Q_3 - Q_1 = ${q3} - ${q1} = ${iqr}$`; }
        else if (choice === 'min') { ans = data[0]; clueQ = 'Find the minimum value'; wk = `Smallest value in the ordered data: $${data[0]}$.`; }
        else if (choice === 'max') { ans = data[n - 1]; clueQ = 'Find the maximum value'; wk = `Largest value in the ordered data: $${data[n - 1]}$.`; }
        else { ans = data[n - 1] - data[0]; clueQ = 'Find the {{concept:data range}}'; wk = `$\\text{range} = ${data[n - 1]} - ${data[0]} = ${ans}$`; }
        const C = contextFor(rng, data), bare = `${clueQ} of: $${data.join(', ')}$`;
        const clue = C ? rc(rng, [bare, `${told(C, data)} ${clueQ}.`, `For the ${C.of} $${data.join(', ')}$, ${clueQ.replace(/^Find /, 'find ')}.`]) : bare;
        return { clue, answer: String(ans), worked: wk };
    }

    if (op === 'scatter') return _genScatter(rng, diff);
    if (op === 'bivariate') {
        // Line of best fit questions — operand ranges scale with difficulty.
        const [mHi, cLo, cHi, xHi] = diff === 'Easy'   ? [3, 0,   8,  6]
                                    : diff === 'Medium'  ? [5, -5, 12, 12]
                                    :                      [8, -10, 20, 20];
        const m = ri(rng, 1, mHi), c = ri(rng, cLo, cHi), x = ri(rng, 2, xHi);
        const y = m * x + c;
        const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);

        // Easy: predict y only. Medium/Hard also draw from reverse-prediction
        // and gradient/intercept interpretation for variety.
        const variant = diff === 'Easy' ? 0 : ri(rng, 0, 4);

        // Scatter plot with the fitted line drawn (supportive) — needs c >= 0 so the
        // first-quadrant axes show everything.
        const scatterFor = () => {
            if (c < 0) return undefined;
            const xs = [1, 2, 3, 4, 5, 6, 7, 8].slice(0, 7);
            const jit = Math.max(1, Math.ceil(m / 2));
            const pts = xs.map((px, i) => [px, Math.max(1, m * px + c + ((i * 5 + m) % 3 - 1) * jit)]);
            const xMaxP = Math.max(8, x + 1) + (Math.max(8, x + 1) % 2);
            return { type: 'scatter', pts, line: { m, c }, xMax: xMaxP, yMax: Math.ceil((m * xMaxP + c) * 1.05), xTitle: 'x', yTitle: 'y' };
        };

        if (diff === 'Hard') {
            // Hard works with the model rather than just reading it: a residual, a reverse
            // prediction, a change over several units, the gradient from two predictions,
            // or an error to find. None of these is a Medium sentence.
            const dStep = ri(rng, 2, 5);
            if (variant === 0) {
                const res = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
                const actual = y + res;
                return { clue: rc(rng, [
                    `A point with $x = ${x}$ has actual $y = ${actual}$. Using $y = ${m}x${cStr}$, find the {{concept:residual}} (actual minus predicted $y$).`,
                    `The line of best fit $y = ${m}x${cStr}$ predicts $y$ at $x = ${x}$. If the actual value is $y = ${actual}$, what is the residual?`,
                ]), answer: String(res), answerDisplay: `$${res}$`,
                    worked: `Predicted $y = ${m}(${x})${cStr} = ${y}$; residual $= ${actual} - ${y} = ${res}$` };
            }
            if (variant === 1) {
                const ph = rc(rng, [
                    `Using $y = ${m}x${cStr}$, what $x$-value gives a predicted $y$ of $${y}$?`,
                    `A model is $y = ${m}x${cStr}$. Work backwards: at what $x$ is the predicted $y$ equal to $${y}$?`,
                ]);
                return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
                    worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$` };
            }
            if (variant === 2) {
                const ph = rc(rng, [
                    `By how much does the predicted $y$ change when $x$ increases by $${dStep}$ units on $y = ${m}x${cStr}$?`,
                    `On the line of best fit $y = ${m}x${cStr}$, what is the change in predicted $y$ when $x$ goes up by $${dStep}$?`,
                ]);
                return { clue: ph, answer: String(m * dStep), answerDisplay: `$${m * dStep}$`,
                    worked: `Change $= ${m} \\times ${dStep} = ${m * dStep}$` };
            }
            if (variant === 3) {
                const x1 = ri(rng, 1, 6), x2 = x1 + dStep;
                const Y1 = m * x1 + c, Y2 = m * x2 + c;
                return { clue: `Predictions from a line of best fit give $y = ${Y1}$ when $x = ${x1}$ and $y = ${Y2}$ when $x = ${x2}$. Find the gradient of the line.`,
                    answer: String(m), answerDisplay: `$${m}$`,
                    worked: `Gradient $= \\frac{${Y2} - ${par(Y1)}}{${x2} - ${x1}} = \\frac{${Y2 - Y1}}{${dStep}} = ${m}$` };
            }
            // Error to find: a student's substitution is wrong.
            const err = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
            const wrong = y + err;
            return { clue: `A student substituted $x = ${x}$ into $y = ${m}x${cStr}$ and wrote $y = ${wrong}$. Find the correct predicted value of $y$.`,
                answer: String(y), answerDisplay: `$y = ${y}$`,
                worked: `Correct: $y = ${m}(${x})${cStr} = ${y}$, so the student's $${wrong}$ is wrong.` };
        }
        if (variant === 4) {
            // Describe the correlation shown on a scatter plot (data in the plot).
            const kind = rc(rng, ['positive', 'negative', 'none']);
            const base = [1, 2, 3, 4, 5, 6, 7, 8, 9];
            const pts = base.map((px, i) => {
                const wob = ((i * 7 + 3) % 5) - 2;
                if (kind === 'positive') return [px, Math.max(1, px + 1 + wob)];
                if (kind === 'negative') return [px, Math.max(1, 11 - px + wob)];
                return [px, 5 + ((i * 4 + 1) % 7) - 3 + (i % 2 ? 2 : -2)];
            });
            return { clue: rc(rng, ['What type of correlation does the scatter plot show?', 'Describe the relationship between $x$ and $y$ shown in the scatter plot (positive, negative or none).']),
                answer: kind, answerDisplay: kind,
                worked: kind === 'none' ? 'The points show no pattern: there is no correlation.' : `As $x$ increases, $y$ ${kind === 'positive' ? 'increases' : 'decreases'}: a ${kind} correlation.`,
                diagram: { type: 'scatter', essential: true, pts, xMax: 10, yMax: 14, xTitle: 'x', yTitle: 'y' } };
        }

        if (variant === 3) {
            // interpret the y-intercept (value of y when x = 0)
            const ph = rc(rng, [
                `A line of best fit is $y = ${m}x${cStr}$. What does the model predict for $y$ when $x = 0$ (the $y$-intercept)?`,
                `State the $y$-intercept of the line of best fit $y = ${m}x${cStr}$.`,
            ]);
            return { clue: ph, answer: String(c), answerDisplay: `$${c}$`,
                worked: `At $x = 0$, $y = ${m}(0)${cStr} = ${c}$.` };
        }
        if (variant === 1) {
            // Reverse: given y, find x. x is an integer by construction.
            const ph = rc(rng, [
                `A line of best fit is $y = ${m}x${cStr}$. Find $x$ when $y = ${y}$.`,
                `Using the line of best fit $y = ${m}x${cStr}$, find $x$ when $y = ${y}$.`,
                `For the line of best fit $y = ${m}x${cStr}$, what value of $x$ gives $y = ${y}$?`,
            ]);
            return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$`, diagram: scatterFor() };
        }
        if (variant === 2) {
            // Interpret the gradient as a rate of change.
            const ph = rc(rng, [
                `A line of best fit is $y = ${m}x${cStr}$. By how much does $y$ change for each $1$-unit increase in $x$?`,
                `The line of best fit is $y = ${m}x${cStr}$. State the gradient (the increase in $y$ per unit of $x$).`,
            ]);
            return { clue: ph, answer: String(m), answerDisplay: `$${m}$`,
                worked: `The gradient is $${m}$: $y$ increases by $${m}$ for each $1$-unit increase in $x$.` };
        }
        const ph = rc(rng, [
            `A line of best fit is $y = ${m}x${cStr}$. Predict $y$ when $x = ${x}$.`,
            `The equation of the line of best fit is $y = ${m}x${cStr}$. Find $y$ when $x = ${x}$.`,
            `Using $y = ${m}x${cStr}$, calculate the predicted value of $y$ for $x = ${x}$.`,
        ]);
        return { clue: ph, answer: String(y), answerDisplay: `$y = ${y}$`,
            worked: `$y = ${m}(${x})${cStr} = ${y}$`, diagram: scatterFor() };
    }
    return null;
}

const STAGE4_OPS = { 'mean-median': genMeanMedian, 'mode-range': genModeRange, 'iqr': genIqr, 'stem-leaf': _genStemLeaf };
const S5_KEYS = ['five-number-summary', 'std-dev', 'box-plot', 'bivariate', 'scatter'];

export function genStatistics(rng, diff, allowedOps) {
    const op = pickOp(rng, [...Object.keys(STAGE4_OPS), ...S5_KEYS].filter(k => allowedOps.includes(k)));
    if (!op) return null;
    return STAGE4_OPS[op] ? STAGE4_OPS[op](rng, diff) : _genStatisticsS5Op(rng, diff, op);
}
