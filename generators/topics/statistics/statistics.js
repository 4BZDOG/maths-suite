// =============================================================
// generators/topics/statistics/statistics.js
// Statistics: summary statistics, stem-and-leaf plots, frequency tables
// and histograms (Stage 4 core), and the Stage 5 operations (quartiles,
// box plots, standard deviation, bivariate data, inquiry, skew).
// Scatter plots are in scatter.js, which only this topic uses.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3b).
// =============================================================

import { fixedHU, par, rc, ri, round } from '../../genUtils.js';
import { _filterTypes, _pickType } from '../../shared/opPicker.js';
import { _genScatter } from './scatter.js';

// Data contexts grouped by how they are collected, so the story always fits the data
// ("a nurse measures heart rates", never "a coach records prices"). Contexts whose values
// would be unrealistic at this generator's 1–30 range (heights, heart rates, reaction times,
// hours slept, step counts) are left out rather than clamped: the answers are computed from the raw values.
const DATA_MEASURED = ['temperatures (°C)', 'distances (m)', 'times (s)', 'weights (kg)', 'lengths (cm)', 'speeds (km/h)', 'rainfall (mm)', 'water usage (L)'];

const DATA_SCORED = ['scores', 'marks', 'test results', 'quiz results', 'results', 'goals scored', 'points earned'];

const DATA_COUNTED = ['ages', 'shoe sizes', 'sales figures', 'prices (in dollars)', 'values'];

const DATA_CONTEXTS = [...DATA_MEASURED, ...DATA_SCORED, ...DATA_COUNTED];

const DATA_INTRO = {
    measured: ['A scientist measures', 'A student measures', 'A technician records'],
    scored:   ['A teacher records', 'A coach records', 'A class records'],
    counted:  ['A survey collects', 'Students record', 'A shopkeeper records'],
};

const dataKind = (ctx) => DATA_MEASURED.includes(ctx) ? 'measured' : DATA_SCORED.includes(ctx) ? 'scored' : 'counted';

const dataIntro = (rng, ctx) => rc(rng, DATA_INTRO[dataKind(ctx)]);

// Build a stem-and-leaf plot question (MA4-DAT-C-01). The full dataset is
// recoverable from the rendered plot, and an odd count keeps the median exact.
// Easy reads one value off the plot, Medium uses the standard median/range/mode,
// and Hard adds a second step (a filtered count or range, or two summaries combined).
function _genStemLeaf(rng, diff, _depth = 0) {
    if (_depth > 30) return null;
    const n = diff === 'Easy' ? 9 : diff === 'Medium' ? 11 : 13;
    const hi = diff === 'Easy' ? 49 : 69;
    const data = Array.from({ length: n }, () => ri(rng, 10, hi)).sort((a, b) => a - b);
    const stems = {};
    for (const v of data) { const s = Math.floor(v / 10); (stems[s] ||= []).push(v % 10); }
    const stemKeys = Object.keys(stems).map(Number).sort((a, b) => a - b);
    // Plain-text rows (no LaTeX) so the plot renders identically in the HTML
    // preview and the PDF text converter.
    const k0 = stemKeys[0], leaf0 = stems[k0][0];
    const plot = {
        type: 'stem-leaf', essential: true,
        rows: stemKeys.map(s => ({ stem: s, leaves: stems[s] })),
        key: `${k0} | ${leaf0} = ${k0 * 10 + leaf0}`,
    };

    const median = data[(n - 1) / 2];
    const range = data[n - 1] - data[0];
    // unique mode (rebuild on a tie so the answer is well defined)
    const counts = {};
    for (const v of data) counts[v] = (counts[v] || 0) + 1;
    const maxC = Math.max(...Object.values(counts));
    const modes = Object.keys(counts).filter(k => counts[k] === maxC).map(Number);

    const ctx = rc(rng, DATA_CONTEXTS);
    const intro = `The stem-and-leaf plot shows ${ctx}.`;
    // A price plot prints its answers with a dollar sign, as the mean/median items do.
    const out = (clue, ans, worked) => ({ clue, answer: String(ans), answerDisplay: intro.includes('prices') ? `$\\$${ans}$` : `$${ans}$`, worked, notes: 'Statistics', diagram: plot });

    if (diff === 'Easy') {
        // one direct step: read a count or an end value straight off the plot
        const k = rc(rng, ['count', 'min', 'max']);
        if (k === 'count') return out(`${intro} How many data values are shown in the plot?`, n, `Count every leaf on the plot: $${n}$ values.`);
        if (k === 'min') return out(`${intro} What is the {{constraint:smallest}} value shown?`, data[0], `The first leaf on the top row gives the smallest value, $${data[0]}$.`);
        return out(`${intro} What is the {{constraint:largest}} value shown?`, data[n - 1], `The last leaf on the bottom row gives the largest value, $${data[n - 1]}$.`);
    }

    if (diff === 'Hard') {
        // an extra step: a filtered count, the range of a filtered subset, or two summaries combined
        const k = rc(rng, ['atLeast', 'rangeAtLeast', 'modeMedian']);
        const T = 10 * ri(rng, 2, 5);
        if (k === 'atLeast') {
            // Two steps: count the values from T upwards, then find the median of those values.
            // (Counting the leaves alone was a one-step item, too easy for Hard.)
            const sub = data.filter(v => v >= T);
            if (sub.length < 3) return _genStemLeaf(rng, diff, _depth + 1);
            const mid = sub.length / 2;
            const subMed = sub.length % 2 ? sub[(sub.length - 1) / 2] : (sub[mid - 1] + sub[mid]) / 2;
            if (!Number.isInteger(subMed)) return _genStemLeaf(rng, diff, _depth + 1);
            return out(`${intro} Add the number of data values that are at least $${T}$ and the {{concept:median}} of those values.`,
                sub.length + subMed,
                `Count the values from $${T}$ upwards: $${sub.length}$. Their median is $${subMed}$, so $${sub.length} + ${subMed} = ${sub.length + subMed}$.`);
        }
        if (k === 'rangeAtLeast') {
            const sub = data.filter(v => v >= T);
            if (sub.length < 2) return _genStemLeaf(rng, diff, _depth + 1);
            const r = sub[sub.length - 1] - sub[0];
            return out(`${intro} Work out the {{concept:data range}} of the data values that are at least $${T}$.`, r,
                `Values $\\geq ${T}$ run from $${sub[0]}$ to $${sub[sub.length - 1]}$, so the range is $${sub[sub.length - 1]} - ${sub[0]} = ${r}$.`);
        }
        if (modes.length !== 1) return _genStemLeaf(rng, diff, _depth + 1);
        return out(`${intro} Add the {{concept:mode}} and the {{concept:median}}.`, modes[0] + median,
            `Mode $= ${modes[0]}$ and median $= ${median}$, so $${modes[0]} + ${median} = ${modes[0] + median}$.`);
    }

    // Medium: the standard skill — median, range or mode
    const want = rc(rng, ['median', 'range', 'mode']);
    if (want === 'mode' && modes.length !== 1) return _genStemLeaf(rng, diff, _depth + 1);
    const stem = `${intro} Find the {{concept:${want === 'range' ? 'data range' : want}}}.`;
    const ans = want === 'median' ? median : want === 'range' ? range : modes[0];
    const worked = want === 'median'
        ? `With $${n}$ ordered values, the median is the middle (${(n + 1) / 2}th) value $= ${median}$.`
        : want === 'range'
            ? `$\\text{range} = ${data[n - 1]} - ${data[0]} = ${range}$`
            : `The most frequent value is $${modes[0]}$ (appears $${maxC}$ times).`;
    return out(stem, ans, worked);
}

// ============================================================
// STATISTICS (Stage 4 core)
// ============================================================
// Wrapper: a money data set ("prices (in dollars)") prints its answer with a dollar sign,
// so the key reads $10, not 10. The raw builder records the context in opts.dataUnit.
function _genStatisticsCore(rng, diff, allowedOps, _depth = 0, opts = {}) {
    const q = _genStatisticsCoreRaw(rng, diff, allowedOps, _depth, opts);
    if (!q || !opts.dataUnit || q.answerDisplay) return q;
    return { ...q, answerDisplay: `$\\$${q.answer}$` };
}

function _genStatisticsCoreRaw(rng, diff, allowedOps, _depth = 0, opts = {}) {
    if (_depth > 30) return null;
    const maps = {
        Easy:   { 'mean-median': [0, 1], 'mode-range': [2, 3], 'iqr': [4], 'stem-leaf': [6] },
        Medium: { 'mode-range': [0, 1], 'mean-median': [2, 3, 4], 'iqr': [5], 'stem-leaf': [6] },
        Hard:   { 'iqr': [0], 'mean-median': [1, 2, 3, 5], 'mode-range': [4], 'stem-leaf': [6] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 4 : diff === 'Medium' ? 4 : 5);
    if (type === -1) return null;
    // stem-and-leaf plot (MA4-DAT-C-01) — handled before the per-difficulty
    // branches since it shares one builder across Easy/Medium/Hard.
    if (type === 6) return _genStemLeaf(rng, diff, _depth);

    const ctx = rc(rng, DATA_CONTEXTS);
    opts.dataUnit = ctx.startsWith('prices') ? '$' : null;
    // Real-world narrative wrappers (30% chance per question)
    const STAT_STORIES = {
        mean: [
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Find the {{concept:mean}}.`,
            (data, ctx) => `The ${ctx} for a week are $${data.join(', ')}$. Calculate the {{concept:mean}}.`,
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. What is the {{concept:mean}}?`,
            (data, ctx) => `In a class survey, the ${ctx} collected were $${data.join(', ')}$. Find the {{concept:mean}}.`,
        ],
        median: [
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Find the {{concept:median}}.`,
            (data, ctx) => `During a week, the ${ctx} were $${data.join(', ')}$. What is the {{concept:median}}?`,
            (data, ctx) => `The ${ctx} measured in a study are $${data.join(', ')}$. Find the {{concept:median}}.`,
        ],
        mode: [
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Find the {{concept:mode}}.`,
            (data, ctx) => `The ${ctx} collected were $${data.join(', ')}$. What is the {{concept:mode}}?`,
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Identify the {{concept:mode}}.`,
        ],
        range: [
            (data, ctx) => `The ${ctx} recorded over several days are $${data.join(', ')}$. Find the {{concept:data range}}.`,
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Calculate the {{concept:data range}}.`,
            (data, ctx) => `During an experiment the ${ctx} were $${data.join(', ')}$. What is the {{concept:data range}}?`,
        ],
    };
    if (diff === 'Easy') {
        if (type === 0) {
            const n = ri(rng, 3, 5);
            const meanV = ri(rng, 2, 12);
            const spread = Math.max(1, meanV - 1);
            const others = Array.from({ length: n - 1 }, () => meanV + ri(rng, -spread, spread));
            const last = meanV * n - others.reduce((a, b) => a + b, 0);
            if (last < 1 || last > 25) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const data = [...others, last].sort((a, b) => a - b);
            const fOn = opts.showFormulas?.['mean-median']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $\\overline{x} = \\text{sum} \\div n$.' : '';
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mean).call(null, data, ctx) + pf
                : rc(rng, [
                    `Find the {{concept:mean}} of: $${data.join(', ')}$.${pf}`,
                    `Calculate the {{concept:mean}} of these ${ctx}: $${data.join(', ')}$.${pf}`,
                    `Determine the {{concept:mean}} of: $${data.join(', ')}$.${pf}`,
                    `What is the {{concept:mean}} of $${data.join(', ')}$?${pf}`,
                    `The ${ctx} recorded are $${data.join(', ')}$. Find the {{concept:mean}}.${pf}`,
                ]);
            const sum = data.reduce((a, b) => a + b, 0);
            return { clue: ph, answer: String(meanV), worked: `$\\text{mean} = (${sum}) \\div ${n} = ${meanV}$` };
        }
        if (type === 1) {
            const n = (ri(rng, 2, 4) * 2) - 1;
            const data = Array.from({ length: n }, () => ri(rng, 1, 30)).sort((a, b) => a - b);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.median).call(null, data, ctx)
                : rc(rng, [
                    `Find the {{concept:median}} of: $${data.join(', ')}$`,
                    `State the {{concept:median}} of these ${ctx}: $${data.join(', ')}$`,
                    `Determine the {{concept:median}} of: $${data.join(', ')}$`,
                    `What is the {{concept:median}} of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the {{concept:median}}.`,
                ]);
            return { clue: ph, answer: String(data[Math.floor(n / 2)]), worked: `$\\text{median: middle of } ${n} \\text{ values} = ${data[Math.floor(n / 2)]}$` };
        }
        if (type === 2) {
            const mode = ri(rng, 1, 10);
            const others = [];
            while (others.length < 3) {
                const v = ri(rng, 1, 15);
                if (v !== mode && !others.includes(v)) others.push(v);
            }
            const data = [...others, mode, mode].sort((a, b) => a - b);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mode).call(null, data, ctx)
                : rc(rng, [
                    `Find the {{concept:mode}} of: $${data.join(', ')}$`,
                    `State the {{concept:mode}} of these ${ctx}: $${data.join(', ')}$`,
                    `Identify the {{concept:mode}} of: $${data.join(', ')}$`,
                    `What is the {{concept:mode}} of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the {{concept:mode}}.`,
                ]);
            return { clue: ph, answer: String(mode), worked: `$\\text{mode} = ${mode} \\text{ (appears most often)}$` };
        }
        if (type === 4) {
            // interquartile range on a small ordered set of 7 values. Odd count, so
            // Q1 and Q3 are whole data values: the median is excluded from both
            // halves (same convention as test/topics/statistics.test.mjs quartiles()).
            const pool4 = new Set();
            while (pool4.size < 7) pool4.add(ri(rng, 1, 20));
            const data4 = [...pool4].sort((a, b) => a - b);
            const lower4 = data4.slice(0, 3), upper4 = data4.slice(4);
            const q1e = lower4[1], q3e = upper4[1];
            const iqrE = q3e - q1e;
            const phE = rc(rng, [
                `Find the {{concept:interquartile range}} of: $${data4.join(', ')}$`,
                `Calculate the {{concept:IQR}} of these ${ctx}: $${data4.join(', ')}$`,
                `Determine the {{concept:interquartile range}} of: $${data4.join(', ')}$`,
                `The ${ctx} are $${data4.join(', ')}$. Find the {{concept:IQR}}.`,
            ]);
            return { clue: phE, answer: String(iqrE), worked: `$Q_1 = ${q1e},\\; Q_3 = ${q3e},\\; \\text{IQR} = ${q3e} - ${q1e} = ${iqrE}$` };
        }
        // type 3: range — small integer dataset
        const n3 = ri(rng, 4, 6);
        const data3 = Array.from({ length: n3 }, () => ri(rng, 1, 20));
        const range3 = Math.max(...data3) - Math.min(...data3);
        const ph3 = rng() < 0.3
            ? rc(rng, STAT_STORIES.range).call(null, data3, ctx)
            : rc(rng, [
                `Find the {{concept:data range}} of: $${data3.join(', ')}$`,
                `Calculate the {{concept:data range}} of these ${ctx}: $${data3.join(', ')}$`,
                `What is the {{concept:data range}} of $${data3.join(', ')}$?`,
                `The ${ctx} are $${data3.join(', ')}$. Find the {{concept:data range}}.`,
            ]);
        return { clue: ph3, answer: String(range3), worked: `$\\text{range} = ${Math.max(...data3)} - ${Math.min(...data3)} = ${range3}$` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const n = ri(rng, 5, 8);
            const data = Array.from({ length: n }, () => ri(rng, 1, 50));
            const range = Math.max(...data) - Math.min(...data);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.range).call(null, data, ctx)
                : rc(rng, [
                    `Find the {{concept:data range}} of: $${data.join(', ')}$`,
                    `Calculate the {{concept:data range}} of these ${ctx}: $${data.join(', ')}$`,
                    `Determine the {{concept:data range}} of: $${data.join(', ')}$`,
                    `What is the {{concept:data range}} of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the {{concept:data range}}.`,
                ]);
            return { clue: ph, answer: String(range), worked: `$\\text{range} = ${Math.max(...data)} - ${Math.min(...data)} = ${range}$` };
        }
        if (type === 1) {
            const mode = ri(rng, 1, 20);
            const usedVals = new Set([mode]);
            const nOthers = ri(rng, 4, 6);
            const others = Array.from({ length: nOthers }, () => {
                let v; do { v = ri(rng, 1, 30); } while (usedVals.has(v)); usedVals.add(v); return v;
            });
            const reps = ri(rng, 2, 3);
            const data = [...others, ...Array(reps).fill(mode)].sort((a, b) => a - b);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mode).call(null, data, ctx)
                : rc(rng, [
                    `Identify the {{concept:mode}} of: $${data.join(', ')}$`,
                    `State the {{concept:mode}} of these ${ctx}: $${data.join(', ')}$`,
                    `Find the {{concept:mode}} of: $${data.join(', ')}$`,
                    `What is the {{concept:mode}} of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the {{concept:mode}}.`,
                ]);
            return { clue: ph, answer: String(mode), worked: `$\\text{mode} = ${mode} \\text{ (appears most often)}$` };
        }
        if (type === 2) {
            const n = ri(rng, 5, 8);
            const meanV = ri(rng, 5, 30);
            const offset = Math.max(1, Math.floor(meanV / n));
            const others = Array.from({ length: n - 1 }, () => meanV + ri(rng, -offset, offset));
            const last = meanV * n - others.reduce((a, b) => a + b, 0);
            if (last < 1 || last > 50) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const data = [...others, last].sort((a, b) => a - b);
            const fOn2 = opts.showFormulas?.['mean-median']?.[diff.toLowerCase()];
            const pf2 = fOn2 ? ' Use $\\overline{x} = \\text{sum} \\div n$.' : '';
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mean).call(null, data, ctx) + pf2
                : rc(rng, [
                    `Calculate the {{concept:mean}} of: $${data.join(', ')}$.${pf2}`,
                    `Find the {{concept:mean}} of these ${ctx}: $${data.join(', ')}$.${pf2}`,
                    `Determine the {{concept:mean}} of: $${data.join(', ')}$.${pf2}`,
                    `The ${ctx} are $${data.join(', ')}$. Calculate the {{concept:mean}}.${pf2}`,
                ]);
            const sum = data.reduce((a, b) => a + b, 0);
            return { clue: ph, answer: String(meanV), worked: `$\\text{mean} = (${sum}) \\div ${n} = ${meanV}$` };
        }
        if (type === 3) {
            // find missing value given mean
            const n3 = ri(rng, 4, 6);
            const mean3 = ri(rng, 5, 25);
            const spread3 = Math.max(2, Math.floor(mean3 * 0.5));
            const target3 = mean3 * n3;
            const known3 = Array.from({ length: n3 - 1 }, () => mean3 + ri(rng, -spread3, spread3));
            const missing3 = target3 - known3.reduce((a, b) => a + b, 0);
            if (missing3 < 1 || missing3 > 50) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const display3 = [...known3, '?'].join(', ');
            const fOn3 = opts.showFormulas?.['mean-median']?.[diff.toLowerCase()];
            const pf3 = fOn3 ? ' Use $\\overline{x} = \\text{sum} \\div n$.' : '';
            const ph3 = rng() < 0.3
                ? rc(rng, [
                    `${dataIntro(rng, ctx)} ${ctx} of $${known3.join(', ')}$ and one more value is missing. The {{concept:mean}} is $${mean3}$. Find the missing value.${pf3}`,
                    ...(dataKind(ctx) === 'scored' ? [`In ${n3} tests, ${n3 - 1} results are $${known3.join(', ')}$. The {{concept:mean}} is $${mean3}$. What is the missing result?${pf3}`] : []),
                ])
                : rc(rng, [
                    `The {{concept:mean}} of $${display3}$ is $${mean3}$. Find the missing value.${pf3}`,
                    `${n3} ${ctx} have a {{concept:mean}} of $${mean3}$. ${n3 - 1} are $${known3.join(', ')}$. Find the missing value.${pf3}`,
                    `Find the missing number if the {{concept:mean}} of $${display3}$ is $${mean3}$.${pf3}`,
                    `The {{concept:mean}} of these values is $${mean3}$: $${display3}$. What is the missing value?${pf3}`,
                ]);
            return { clue: ph3, answer: String(missing3), worked: `$\\text{missing} = ${mean3} \\times ${n3} - (${known3.join(' + ')}) = ${missing3}$` };
        }
        if (type === 5) {
            // interquartile range on an 8-value set (clean odd-length halves)
            const data = Array.from({ length: 8 }, () => ri(rng, 1, 25)).sort((a, b) => a - b);
            const lower = data.slice(0, 4), upper = data.slice(4);
            const q1 = (lower[1] + lower[2]) / 2, q3 = (upper[1] + upper[2]) / 2;
            const iqr = q3 - q1;
            if (iqr <= 0) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const ph = rc(rng, [
                `Find the {{concept:interquartile range}} of: $${data.join(', ')}$`,
                `Calculate the {{concept:IQR}} of these ${ctx}: $${data.join(', ')}$`,
                `The ${ctx} are $${data.join(', ')}$. Find the {{concept:interquartile range}}.`,
            ]);
            return { clue: ph, answer: String(iqr), worked: `$Q_1 = ${q1},\\; Q_3 = ${q3},\\; \\text{IQR} = ${q3} - ${q1} = ${iqr}$` };
        }
        // type 4: median of even-count dataset (requires averaging middle two)
        const n4 = rc(rng, [6, 8]);
        const data4 = Array.from({ length: n4 }, () => ri(rng, 1, 20) * 2).sort((a, b) => a - b);
        const med4 = (data4[n4 / 2 - 1] + data4[n4 / 2]) / 2;
        const ph4 = rng() < 0.3
            ? rc(rng, STAT_STORIES.median).call(null, data4, ctx)
            : rc(rng, [
                `Find the {{concept:median}} of: $${data4.join(', ')}$`,
                `Calculate the {{concept:median}} of these ${ctx}: $${data4.join(', ')}$`,
                `Determine the {{concept:median}} of: $${data4.join(', ')}$`,
            `The ${ctx} are $${data4.join(', ')}$. Find the {{concept:median}}.`,
        ]);
        return { clue: ph4, answer: String(med4), worked: `$\\text{median} = (${data4[n4/2-1]} + ${data4[n4/2]}) \\div 2 = ${med4}$` };
    }
    // Hard
    if (type === 0) {
        const n0 = rc(rng, [10, 12]);
        const data = Array.from({ length: n0 }, () => ri(rng, 1, 25) * 2).sort((a, b) => a - b);
        const half = Math.floor(n0 / 2);
        const lower = data.slice(0, half);
        const upper = data.slice(half);
        const q1 = lower.length % 2 ? lower[Math.floor(lower.length / 2)] : (lower[lower.length / 2 - 1] + lower[lower.length / 2]) / 2;
        const q3 = upper.length % 2 ? upper[Math.floor(upper.length / 2)] : (upper[upper.length / 2 - 1] + upper[upper.length / 2]) / 2;
        const iqr = q3 - q1;
        if (iqr <= 0) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const ph = rng() < 0.3
            ? rc(rng, [
                `A class of ${n0} students recorded ${ctx} of $${data.join(', ')}$. Find the {{concept:interquartile range}}.`,
                `In a study, the ${ctx} were $${data.join(', ')}$. Calculate the {{concept:IQR}}.`,
            ])
            : rc(rng, [
                `Find the {{concept:interquartile range}} of: $${data.join(', ')}$`,
                `Calculate the {{concept:IQR}} of these ${ctx}: $${data.join(', ')}$`,
                `Determine the {{concept:interquartile range}} of: $${data.join(', ')}$`,
                `The ${ctx} are $${data.join(', ')}$. Find the {{concept:IQR}}.`,
            ]);
        return { clue: ph, answer: String(iqr), worked: `$Q_1 = ${q1}, Q_3 = ${q3}, \\text{IQR} = ${q3} - ${q1} = ${iqr}$` };
    }
    if (type === 1) {
        const n = rc(rng, [8, 10]);
        const data = Array.from({ length: n }, () => ri(rng, 1, 25) * 2).sort((a, b) => a - b);
        const med = (data[n / 2 - 1] + data[n / 2]) / 2;
        const ph = rng() < 0.3
            ? rc(rng, STAT_STORIES.median).call(null, data, ctx)
            : rc(rng, [
                `Find the {{concept:median}} of: $${data.join(', ')}$`,
                `Calculate the {{concept:median}} of these ${ctx}: $${data.join(', ')}$`,
                `Determine the {{concept:median}} of: $${data.join(', ')}$`,
                `The ${ctx} are $${data.join(', ')}$. Find the {{concept:median}}.`,
            ]);
        return { clue: ph, answer: String(med), worked: `$\\text{median} = (${data[n/2-1]} + ${data[n/2]}) \\div 2 = ${med}$` };
    }
    if (type === 2) {
        // find missing value given mean (harder dataset)
        const n2 = ri(rng, 6, 8);
        const mean2 = ri(rng, 15, 40);
        const spread2 = Math.floor(mean2 * 0.5);
        const target2 = mean2 * n2;
        const known2 = Array.from({ length: n2 - 1 }, () => mean2 + ri(rng, -spread2, spread2));
        const missing2 = target2 - known2.reduce((a, b) => a + b, 0);
        if (missing2 < 1 || missing2 > 80) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const display2 = [...known2, '?'].join(', ');
        const ph2 = rng() < 0.3
            ? rc(rng, [
                `A team records ${ctx} of $${known2.join(', ')}$ and one missing result. The {{concept:mean}} is $${mean2}$. Find the missing value.`,
                `In ${n2} experiments, ${n2 - 1} ${ctx} are $${known2.join(', ')}$. The {{concept:mean}} is $${mean2}$. Find the missing value.`,
            ])
            : rc(rng, [
                `The {{concept:mean}} of $${display2}$ is $${mean2}$. Find the missing value.`,
                `Find the missing value if the {{concept:mean}} of $${display2}$ is $${mean2}$.`,
                `The {{concept:mean}} of these ${ctx} is $${mean2}$: $${display2}$. What is the missing value?`,
                `Determine the missing value given that the {{concept:mean}} of $${display2}$ is $${mean2}$.`,
            ]);
        return { clue: ph2, answer: String(missing2), worked: `$\\text{missing} = ${mean2} \\times ${n2} - (${known2.join(' + ')}) = ${missing2}$` };
    }
    if (type === 3) {
        // effect on mean: "a value is added, find the new mean"
        const n3 = ri(rng, 5, 7);
        const meanV = ri(rng, 8, 25);
        const spread = Math.max(2, Math.floor(meanV * 0.4));
        const others = Array.from({ length: n3 - 1 }, () => meanV + ri(rng, -spread, spread));
        const last = meanV * n3 - others.reduce((a, b) => a + b, 0);
        if (last < 1 || last > 50) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const data = [...others, last].sort((a, b) => a - b);
        const extra = ri(rng, meanV + 3, meanV + 15);
        const newSum = data.reduce((a, b) => a + b, 0) + extra;
        const newMean = newSum / (n3 + 1);
        if (!Number.isInteger(newMean)) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const ph3 = rc(rng, [
            `The ${ctx} are $${data.join(', ')}$. A new value of $${extra}$ is added. Find the new {{concept:mean}}.`,
            `Given the data $${data.join(', ')}$, a value of $${extra}$ is added. Calculate the new {{concept:mean}}.`,
            `The {{concept:mean}} of $${data.join(', ')}$ changes when $${extra}$ is included. Find the new {{concept:mean}}.`,
        ]);
        return { clue: ph3, answer: String(newMean), worked: `$\\text{new sum} = ${newSum}, \\text{new mean} = ${newSum} \\div ${n3+1} = ${newMean}$` };
    }
    if (type === 4) {
        // Hard mode/range key: half the time ask for the range of an unsorted,
        // larger set with negatives and tenths (values held as integer tenths so
        // max − min is exact). On Hard the other half is a two-step mode and range (below).
        if (rng() < 0.5) {
            const nR = ri(rng, 9, 11);
            const pool = new Set();
            while (pool.size < nR) pool.add(ri(rng, -150, 300));   // −15.0 to 30.0
            const tenths = [...pool];
            for (let i = tenths.length - 1; i > 0; i--) {          // shuffle: unsorted
                const j = Math.floor(rng() * (i + 1));
                [tenths[i], tenths[j]] = [tenths[j], tenths[i]];
            }
            const fmtT = t => fixedHU((t / 10), 1);
            const shownR = tenths.map(fmtT).join(', ');
            const maxT = Math.max(...tenths), minT = Math.min(...tenths);
            const rangeT = maxT - minT;
            const rctx = rc(rng, ['daily temperature readings', 'weekly changes in a share price', 'daily changes in a river level']);
            const phR = rc(rng, [
                `Find the {{concept:data range}} of: $${shownR}$`,
                `Calculate the {{concept:data range}} of these ${rctx}: $${shownR}$`,
                `Determine the {{concept:data range}} of: $${shownR}$`,
                `The ${rctx} recorded are $${shownR}$. What is the {{concept:data range}}?`,
                `During a trial, the ${rctx} were $${shownR}$. Calculate the {{concept:data range}}.`,
            ]);
            return { clue: phR, answer: fixedHU((rangeT / 10), 1), worked: `$\\text{range} = ${fmtT(maxT)} - (${fmtT(minT)}) = ${fixedHU((rangeT / 10), 1)}$` };
        }
        // mode with larger dataset
        const mode4 = ri(rng, 5, 30);
        const usedVals4 = new Set([mode4]);
        const nOthers4 = ri(rng, 6, 8);
        const others4 = Array.from({ length: nOthers4 }, () => {
            let v; do { v = ri(rng, 1, 40); } while (usedVals4.has(v)); usedVals4.add(v); return v;
        });
        const reps4 = 3;
        const data4 = [...others4, ...Array(reps4).fill(mode4)].sort((a, b) => a - b);
        if (diff === 'Hard') {
            // Hard: two steps on an unsorted list. Count the repeats to find the mode, then
            // subtract the lowest value from the highest for the range.
            const shuffled4 = [...data4];
            for (let i = shuffled4.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                [shuffled4[i], shuffled4[j]] = [shuffled4[j], shuffled4[i]];
            }
            const range4 = data4[data4.length - 1] - data4[0];
            const phM = rc(rng, [
                `Find the {{concept:mode}} and the {{concept:data range}} of: $${shuffled4.join(', ')}$`,
                `The ${ctx} are $${shuffled4.join(', ')}$. Find the {{concept:mode}} and the {{concept:data range}}.`,
                `What are the {{concept:mode}} and the {{concept:data range}} of $${shuffled4.join(', ')}$?`,
                `Identify the {{concept:mode}} of these ${ctx}: $${shuffled4.join(', ')}$, then calculate the {{concept:data range}}.`,
            ]);
            return { clue: phM, answer: `${mode4}, ${range4}`, answerDisplay: `mode $${mode4}$, range $${range4}$`,
                worked: `$\\text{mode} = ${mode4}$ (appears three times, the most often); $\\text{range} = ${data4[data4.length - 1]} - ${data4[0]} = ${range4}$` };
        }
        const ph4 = rc(rng, [
            `Find the {{concept:mode}} of: $${data4.join(', ')}$`,
            `Identify the {{concept:mode}} of these ${ctx}: $${data4.join(', ')}$`,
            `What is the {{concept:mode}} of $${data4.join(', ')}$?`,
            `The ${ctx} are $${data4.join(', ')}$. Find the {{concept:mode}}.`,
        ]);
        return { clue: ph4, answer: String(mode4), worked: `$\\text{mode} = ${mode4} \\text{ (appears most often)}$` };
    }
    // type 5: mean from a frequency table  (mean = Σfx ÷ Σf), integer mean only
    const k = ri(rng, 3, 4);
    const vals5 = [];
    while (vals5.length < k) { const v = ri(rng, 1, 8); if (!vals5.includes(v)) vals5.push(v); }
    vals5.sort((a, b) => a - b);
    const freqs5 = Array.from({ length: k }, () => ri(rng, 1, 6));
    const sumF = freqs5.reduce((a, b) => a + b, 0);
    const sumFX = vals5.reduce((s, v, i) => s + v * freqs5[i], 0);
    if (sumFX % sumF !== 0) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
    const mean5 = sumFX / sumF;
    return {
        clue: `A frequency table shows the values $${vals5.join(', ')}$ occurring with frequencies $${freqs5.join(', ')}$ respectively. Find the {{concept:mean}}.`,
        answer: String(mean5), answerDisplay: String(mean5),
        worked: `$\\overline{x} = \\dfrac{${vals5.map((v, i) => `${v}\\times${freqs5[i]}`).join(' + ')}}{${freqs5.join(' + ')}} = \\dfrac{${sumFX}}{${sumF}} = ${mean5}$`,
    };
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
                const dctx = rc(rng, DATA_CONTEXTS);
                return { clue: `Set A and Set B show ${dctx}. Set A is $${A.join(', ')}$ and Set B is $${B.join(', ')}$. Find the difference between their population standard deviations, to 2 d.p.`,
                    answer: fixedHU(gapSd, 2), answerDisplay: `$${fixedHU(gapSd, 2)}$`,
                    worked: `$\\sigma_A = ${fixedHU(sdOf(A), 3)}$, $\\sigma_B = ${fixedHU(sdOf(B), 3)}$; difference $= ${fixedHU(gapSd, 2)}$` };
            }
            const C = Array.from({ length: 6 }, () => ri(rng, 2, 20));
            const addc = ri(rng, 2, 12);
            const sdC = sdOf(C);
            const dctx2 = rc(rng, DATA_CONTEXTS);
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
        const dctx = rc(rng, DATA_CONTEXTS);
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
        const dctx = rc(rng, DATA_CONTEXTS);
        const clue = rc(rng, [
            `${clueQ} of: $${data.join(', ')}$`,
            `A survey recorded ${dctx} of $${data.join(', ')}$. ${clueQ}.`,
            `For the ${dctx} $${data.join(', ')}$, ${clueQ.replace(/^Find /, 'find ')}.`,
        ]);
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

export function genStatistics(rng, diff, allowedOps, opts = {}, _depth = 0) {
    const S5_KEYS = ['five-number-summary', 'std-dev', 'box-plot', 'bivariate', 'scatter'];
    const s5Active = S5_KEYS.filter(k => allowedOps && allowedOps.includes(k));
    const s4Active = ['mean-median', 'mode-range', 'iqr'].filter(k => !allowedOps || allowedOps.includes(k));
    if (s5Active.length > 0 && (!s4Active.length || rng() < 0.5)) {
        return _genStatisticsS5Op(rng, diff, rc(rng, s5Active));
    }
    return _genStatisticsCore(rng, diff, allowedOps, _depth, opts);
}
