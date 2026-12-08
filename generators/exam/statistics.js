// generators/exam/statistics.js — exam-style Statistics variants (see ./index.js).
//   distribution-shape   Shape of a distribution (skew): histogram / dot plot (Easy),
//                        five-number summary, stem-and-leaf and mean-vs-median (Medium),
//                        spread of two sets and skew statements (Hard).
//   frequency-histogram  Reading a histogram (Easy), a frequency table with an fx column
//                        (Medium), and medians / means from a table or histogram (Hard).
// Each generator builds its data first, then derives the answer from that data, so the
// diagram, the clue and the answer always agree.

import { ri, rc, mcq } from '../genUtils.js';

const SHAPES = ['positively skewed', 'negatively skewed', 'symmetrical', 'bimodal'];
const WHY_SHAPE = {
    'positively skewed': 'The long tail is on the right (higher scores), so the distribution is positively skewed.',
    'negatively skewed': 'The long tail is on the left (lower scores), so the distribution is negatively skewed.',
    symmetrical: 'The two halves are mirror images of each other, so the distribution is symmetrical.',
    bimodal: 'There are two separate peaks with a clear dip between them, so the distribution is bimodal.',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const sum = (a) => a.reduce((s, v) => s + v, 0);
const fromTry = (fn, tries = 200) => { for (let i = 0; i < tries; i++) { const r = fn(i); if (r) return r; } return null; };

// Frequencies f over the consecutive values lo, lo+1, … → total N, sum of value × frequency S, mean.
function moments(f, lo) {
    const N = sum(f);
    const S = f.reduce((s, c, i) => s + (lo + i) * c, 0);
    return { N, S, mean: S / N };
}
// The score at 1-based position `pos` in the ordered list of scores.
function scoreAt(f, lo, pos) {
    let c = 0;
    for (let i = 0; i < f.length; i++) { c += f[i]; if (c >= pos) return lo + i; }
    return null;
}
// Median: the middle score (average of the two middle scores when N is even).
function medianOf(f, lo) {
    const N = sum(f);
    return N % 2 ? scoreAt(f, lo, (N + 1) / 2) : (scoreAt(f, lo, N / 2) + scoreAt(f, lo, N / 2 + 1)) / 2;
}
// True when S/N lies exactly halfway between two tenths, so rounding to 1 d.p. is ambiguous.
const meanTie = (S, N) => (20 * S) % N === 0 && ((20 * S) / N) % 2 === 1;

// Shape of frequencies f over values lo.. (also used for stem counts).
// Bimodal: two peaks with a dip of at least 2 below the lower peak.
// Otherwise the skew from mean − median: 0 is symmetrical, ≥ 0.3 positive, ≤ −0.3 negative.
function shapeOf(f, lo) {
    const peaks = [];
    f.forEach((c, i) => {
        const l = i > 0 ? f[i - 1] : 0, r = i < f.length - 1 ? f[i + 1] : 0;
        if (c > 0 && c >= l && c >= r) peaks.push(i);
    });
    for (let a = 0; a < peaks.length; a++) {
        for (let b = a + 1; b < peaks.length; b++) {
            const i = peaks[a], j = peaks[b];
            if (j < i + 2) continue;
            const valley = Math.min(...f.slice(i + 1, j));
            if (Math.min(f[i], f[j]) - valley >= 2) return 'bimodal';
        }
    }
    const d = moments(f, lo).mean - medianOf(f, lo);
    if (Math.abs(d) < 1e-9) return 'symmetrical';
    if (d >= 0.3) return 'positively skewed';
    if (d <= -0.3) return 'negatively skewed';
    return null;
}

// Random frequencies with the requested shape (validated by shapeOf at the call site).
function genFreq(rng, kind) {
    if (kind === 'symmetrical') {
        const n = rc(rng, [5, 7]), c = (n - 1) / 2, s = ri(rng, 1, 2);
        const p = ri(rng, c * s + 2, c * s + 8);
        return Array.from({ length: n }, (_, i) => p - Math.abs(i - c) * s);
    }
    if (kind === 'bimodal') {
        const n = ri(rng, 7, 9);
        const f = Array.from({ length: n }, () => (rng() < 0.3 ? 2 : 1));
        f[1] = ri(rng, 5, 8);
        f[n - 2 - (rng() < 0.5 ? 1 : 0)] = ri(rng, 5, 8);
        return f;
    }
    // Skewed: a small start, a peak near the low end and a long tail to the high end.
    const n = ri(rng, 6, 8);
    const f = [ri(rng, 1, 3), ri(rng, 9, 12)];
    for (let i = 2; i < n; i++) f.push(Math.max(1, f[i - 1] - ri(rng, 1, 3)));
    return kind === 'negatively skewed' ? f.reverse() : f;
}
const skewedFreq = (rng, kind) => fromTry(() => { const g = genFreq(rng, kind); return shapeOf(g, 0) === kind ? g : null; });

// ── distribution-shape: Easy ─────────────────────────────────────────────────
// Histogram or dot plot of genuinely shaped data; four shape words, one correct.
function shapeEasy(rng) {
    const kind = rc(rng, SHAPES);
    const f = skewedFreq(rng, kind);
    if (!f) return null;
    const lo = ri(rng, 1, 5);
    const useDot = rng() < 0.5;
    const D = useDot ? 'dot plot' : 'histogram';
    const diagram = useDot
        ? { type: 'dot-plot', essential: true, counts: Object.fromEntries(f.map((c, i) => [lo + i, c])), lo: lo - 1, hi: lo + f.length }
        : { type: 'histogram', essential: true, bins: f.map((c, i) => ({ label: lo + i, freq: c })), xTitle: 'Score', yTitle: 'Frequency' };
    const stem = rc(rng, [
        `The ${D} shows the scores of a group of students. Which word best describes the shape of the distribution?`,
        `Look at the ${D}. Which word best describes the shape of the distribution?`,
        `Which description best fits the distribution shown in the ${D}?`,
        `Which of these best describes the shape of the data in the ${D}?`,
        `The ${D} shows how often each score occurred. What is the shape of the distribution?`,
        `Use the ${D} to choose the word that describes the shape of the distribution.`,
    ]);
    const q = mcq(rng, stem, [kind, ...SHAPES.filter(s => s !== kind)]);
    return { ...q, diagram, worked: WHY_SHAPE[kind] };
}

// ── distribution-shape: Medium ───────────────────────────────────────────────
// (a) five-number summary: compare the two whiskers and the quartile gaps.
function shapeFiveNumber(rng) {
    const kind = rc(rng, ['positively skewed', 'negatively skewed', 'symmetrical']);
    const a = ri(rng, 3, 8), b = ri(rng, 4, 12), x = ri(rng, 3, 7), y = ri(rng, 3, 8);
    let LR = a, UL = a, LL = b, UR = b;             // LR = median−Q1, UL = Q3−median, LL = Q1−min, UR = max−Q3
    if (kind === 'positively skewed') { UL = a + x; UR = b + y; }
    else if (kind === 'negatively skewed') { LR = a + x; LL = b + y; }
    const min = ri(rng, 2, 20), q1 = min + LL, med = q1 + LR, q3 = med + UL, max = q3 + UR;
    const stem = rc(rng, [
        `A set of data has a minimum of $${min}$, lower quartile $${q1}$, median $${med}$, upper quartile $${q3}$ and maximum $${max}$. Is the distribution positively skewed, negatively skewed or symmetrical?`,
        `The five-number summary for a data set is $${min}$, $${q1}$, $${med}$, $${q3}$, $${max}$ (minimum, lower quartile, median, upper quartile, maximum). Describe the skew.`,
        `A box plot is drawn from these values: minimum $${min}$, $Q_1 = ${q1}$, median $${med}$, $Q_3 = ${q3}$, maximum $${max}$. What is the skew of the data?`,
    ]);
    const upper = max - med, lower = med - min;
    const worked = kind === 'symmetrical'
        ? `The two whiskers are equal ($${upper}$ and $${lower}$), so the data is symmetrical.`
        : kind === 'positively skewed'
            ? `The upper whisker is longer ($${upper}$ against $${lower}$), so the data is positively skewed.`
            : `The lower whisker is longer ($${lower}$ against $${upper}$), so the data is negatively skewed.`;
    return {
        clue: stem, answer: kind, answerDisplay: kind, worked,
        diagram: { type: 'box-plot', min, q1, med, q3, max },
    };
}

// (b) stem-and-leaf plot: the counts on each stem give the shape (multiple choice).
function shapeStemLeaf(rng) {
    const kind = rc(rng, SHAPES);
    const n = kind === 'bimodal' ? ri(rng, 7, 8) : ri(rng, 6, 8);
    const f = fromTry(() => { const g = genFreq(rng, kind); return g.length === n && shapeOf(g, 0) === kind ? g : null; });
    if (!f) return null;
    const s0 = ri(rng, 1, 10 - f.length);
    const rows = f.map((c, i) => ({ stem: s0 + i, leaves: Array.from({ length: c }, () => ri(rng, 0, 9)).sort((p, q) => p - q) }));
    const first = rows[0].leaves[0];
    const diagram = { type: 'stem-leaf', essential: true, rows, key: `${s0} | ${first} = ${s0 * 10 + first}` };
    const stem = rc(rng, [
        'The stem-and-leaf plot shows the ages of people at a community event. Which word best describes the shape of the distribution?',
        'Look at the stem-and-leaf plot. Which description best fits the distribution of the data?',
        'The stem-and-leaf plot below shows a set of data. What is the shape of the distribution?',
    ]);
    const q = mcq(rng, stem, [kind, ...SHAPES.filter(s => s !== kind)]);
    const WHY = {
        'positively skewed': 'Most leaves are on the low stems and the tail runs to the high stems, so it is positively skewed.',
        'negatively skewed': 'Most leaves are on the high stems and the tail runs to the low stems, so it is negatively skewed.',
        symmetrical: 'The counts on the stems are mirror images either side of the middle, so it is symmetrical.',
        bimodal: 'Two groups of leaves are separated by a dip in the counts, so it is bimodal.',
    };
    return { ...q, diagram, worked: WHY[kind] };
}

// (c) skewed histogram: is the mean greater or less than the median?
function shapeMeanMedian(rng) {
    const kind = rc(rng, ['positively skewed', 'negatively skewed']);
    const f = skewedFreq(rng, kind);
    if (!f) return null;
    const lo = ri(rng, 1, 5);
    const ans = kind === 'positively skewed' ? 'greater than' : 'less than';
    const clue = rc(rng, [
        'The histogram shows the scores of students on a test. Without calculating, is the mean greater than or less than the median?',
        'The histogram is skewed. Is the mean score greater than or less than the median score?',
        'Look at the histogram. Is the mean greater than or less than the median?',
    ]);
    return {
        clue, answer: ans, answerDisplay: ans,
        worked: kind === 'positively skewed'
            ? 'The long tail on the high side pulls the mean up, so the mean is greater than the median.'
            : 'The long tail on the low side pulls the mean down, so the mean is less than the median.',
        diagram: { type: 'histogram', essential: true, bins: f.map((c, i) => ({ label: lo + i, freq: c })), xTitle: 'Score', yTitle: 'Frequency' },
    };
}

function shapeMedium(rng) {
    const k = rng();
    if (k < 0.34) return shapeFiveNumber(rng);
    if (k < 0.67) return shapeStemLeaf(rng);
    return shapeMeanMedian(rng);
}

// ── distribution-shape: Hard ─────────────────────────────────────────────────
const sdOf = (vals, f) => {
    const N = sum(f), m = vals.reduce((s, v, i) => s + v * f[i], 0) / N;
    return Math.sqrt(vals.reduce((s, v, i) => s + (v - m) ** 2 * f[i], 0) / N);
};

// Two sets with the same mean; one is a histogram, the other a list. Which has the larger SD?
function shapeSpread(rng) {
    const M = ri(rng, 5, 8), N = rc(rng, [10, 12]);
    const a = ri(rng, 1, (N - 2) / 2);
    const narrow = { vals: [M - 1, M, M + 1], f: [a, N - 2 * a, a] };
    const c = ri(rng, 1, 2), x = ri(rng, 1, 3), e = N - 2 * c - 2 * x;
    if (e < 1) return null;
    const wide = { vals: [M - 2, M - 1, M, M + 1, M + 2], f: [c, x, e, x, c] };
    if (sdOf(wide.vals, wide.f) < sdOf(narrow.vals, narrow.f) * 1.4) return null;
    const histWide = rng() < 0.5;
    const hist = histWide ? wide : narrow, other = histWide ? narrow : wide;
    const list = other.vals.flatMap((v, i) => Array(other.f[i]).fill(v));
    const ans = histWide ? 'Set A' : 'Set B';
    const clue = rc(rng, [
        `The histogram shows the scores for Set A. The scores for Set B are: $${list.join(', ')}$. Both sets have an average of $${M}$. Without calculating, which set has the larger standard deviation?`,
        `Set A is shown in the histogram. Set B has the scores $${list.join(', ')}$. Both sets have an average of $${M}$. Without doing any calculations, which set is more spread out (has the larger standard deviation)?`,
        `Compare the histogram for Set A with the scores of Set B: $${list.join(', ')}$. Both sets have an average of $${M}$. Do not calculate. Which set has the larger standard deviation?`,
    ]);
    return {
        clue, answer: ans, answerDisplay: ans,
        worked: `Both means are $${M}$. ${ans} has scores up to $2$ away from the mean, while the other set is at most $1$ away, so ${ans} has the larger standard deviation.`,
        diagram: { type: 'histogram', essential: true, bins: hist.vals.map((v, i) => ({ label: v, freq: hist.f[i] })), xTitle: 'Score', yTitle: 'Frequency' },
    };
}

// Statement multiple choice: skew shape × mean-vs-median; exactly one statement is true.
function shapeStatements(rng) {
    const kind = rc(rng, ['positively skewed', 'negatively skewed', 'symmetrical']);
    const f = skewedFreq(rng, kind);
    if (!f) return null;
    const lo = ri(rng, 1, 4);
    const REL = { 'positively skewed': 'greater than', 'negatively skewed': 'less than', symmetrical: 'equal to' };
    const SK = ['positively skewed', 'negatively skewed', 'symmetrical'];
    const RL = ['greater than', 'less than', 'equal to'];
    const text = (s, r) => `The distribution is ${s} and the mean is ${r} the median.`;
    const truth = text(kind, REL[kind]);
    const wrongs = [];
    for (const s of SK) for (const r of RL) if (!(s === kind && r === REL[kind])) wrongs.push(text(s, r));
    const picked = [];
    while (picked.length < 3) { const w = rc(rng, wrongs); if (!picked.includes(w)) picked.push(w); }
    const stem = rc(rng, [
        'The histogram shows a set of scores. Which statement about the distribution is correct?',
        'Look at the histogram. Which statement about its shape, mean and median is true?',
        'Which of these statements about the histogram is correct?',
    ]);
    const q = mcq(rng, stem, [truth, ...picked]);
    return {
        ...q,
        worked: `${WHY_SHAPE[kind]} So the mean is ${REL[kind]} the median, and the correct statement is the one saying so.`,
        diagram: { type: 'histogram', essential: true, bins: f.map((c, i) => ({ label: lo + i, freq: c })), xTitle: 'Score', yTitle: 'Frequency' },
    };
}

function shapeHard(rng) {
    return rng() < 0.5 ? shapeSpread(rng) : shapeStatements(rng);
}

// ── frequency-histogram: Easy ────────────────────────────────────────────────
// Read a histogram of integer scores: mode, range, total frequency, or how many scored at least k.
function freqEasyBase(rng) {
    const n = ri(rng, 5, 7), lo = ri(rng, 1, 5);
    const f = Array.from({ length: n }, (_, i) => ((i === 0 || i === n - 1) ? ri(rng, 1, 4) : ri(rng, 0, 9)));
    const top = Math.max(...f);
    if (f.filter(v => v === top).length !== 1) return null;
    const bins = f.map((c, i) => ({ label: lo + i, freq: c }));
    const diagram = { type: 'histogram', essential: true, bins, xTitle: 'Score', yTitle: 'Frequency' };
    const kind = rc(rng, ['mode', 'range', 'total', 'atleast']);
    if (kind === 'mode') {
        const mode = lo + f.indexOf(top);
        return {
            clue: rc(rng, ['The histogram shows the scores of students on a quiz. What is the mode score?', 'Use the histogram to find the mode of the scores.']),
            answer: String(mode), diagram,
            worked: `The tallest column is at score $${mode}$, so the mode is $${mode}$.`,
        };
    }
    if (kind === 'range') {
        const range = n - 1;
        return {
            clue: rc(rng, ['The histogram shows the scores of students on a quiz. What is the range of the scores?', 'Use the histogram to find the range of the scores.']),
            answer: String(range), diagram,
            worked: `The lowest score is $${lo}$ and the highest is $${lo + n - 1}$, so the range is $${lo + n - 1} - ${lo} = ${range}$.`,
        };
    }
    if (kind === 'total') {
        const N = sum(f);
        return {
            clue: rc(rng, ['The histogram shows the scores of students on a quiz. How many students are there altogether?', 'Use the histogram to find the total number of students.']),
            answer: String(N), diagram,
            worked: `Add the column heights: $${f.join(' + ')} = ${N}$ students.`,
        };
    }
    const k = lo + ri(rng, 2, n - 2);
    const atLeast = sum(f.filter((_, i) => lo + i >= k));
    return {
        clue: rc(rng, [`The histogram shows the scores of students on a quiz. How many students scored at least $${k}$?`, `Use the histogram to find how many students scored $${k}$ or more.`]),
        answer: String(atLeast), diagram,
        worked: `Add the columns for scores $${k}$ and above: $${f.filter((_, i) => lo + i >= k).join(' + ')} = ${atLeast}$.`,
    };
}

// ── frequency-histogram: Medium ──────────────────────────────────────────────
// Frequency table with an fx column; some fx cells are missing. Ask the total of fx or the mean.
function freqMediumBase(rng) {
    const n = ri(rng, 4, 6), lo = ri(rng, 1, 4);
    const f = Array.from({ length: n }, () => ri(rng, 1, 9));
    const { N, S } = moments(f, lo);
    const askMean = rng() < 0.5;
    if (askMean && meanTie(S, N)) return null;
    const k = ri(rng, 1, Math.max(1, n - 2));
    const hide = new Set();
    while (hide.size < k) hide.add(ri(rng, 0, n - 1));
    const rows = f.map((c, i) => {
        const fx = (lo + i) * c;
        return [String(lo + i), String(c), hide.has(i) ? { q: true } : String(fx)];
    });
    const diagram = { type: 'table', essential: true, head: ['Score (x)', 'Frequency (f)', 'fx'], rows };
    const mean = (S / N).toFixed(1);
    if (askMean) {
        return {
            clue: rc(rng, [
                'The table shows the scores of some students on a quiz. Some fx values are missing. Find the mean score, correct to 1 decimal place.',
                'Complete the fx column, then find the mean score correct to 1 decimal place.',
                'Some of the fx values are missing from the table. Use the table to find the mean score, correct to 1 decimal place.',
                'Use the table to find the mean score. Give your answer correct to 1 decimal place.',
            ]),
            answer: mean, diagram,
            worked: `The missing fx values are score $\\times$ frequency, so the total of fx is $${S}$ and the total frequency is $${N}$. Mean $= ${S} \\div ${N} = ${mean}$.`,
        };
    }
    return {
        clue: rc(rng, [
            'The table shows the scores of some students on a quiz. Some fx values are missing. Find the total of the fx column.',
            'Complete the fx column, then find the total of the fx column.',
            'Use the table to find the total of the fx column.',
        ]),
        answer: String(S), diagram,
        worked: `Each missing fx is score $\\times$ frequency. Adding every fx value gives a total of $${S}$.`,
    };
}

// ── frequency-histogram: Hard ────────────────────────────────────────────────
// Median from a frequency table or histogram (cumulative position, even N included), or
// the mean from a histogram to 1 d.p.
function freqHard(rng) {
    const kind = rc(rng, ['median-table', 'median-hist', 'mean-hist']);
    const n = ri(rng, 4, 7), lo = ri(rng, 1, 6);
    const f = Array.from({ length: n }, () => ri(rng, 1, 8));
    const bins = () => f.map((c, i) => ({ label: lo + i, freq: c }));
    if (kind === 'mean-hist') {
        const { N, S, mean } = moments(f, lo);
        if (meanTie(S, N)) return null;
        return {
            clue: rc(rng, [
                'The histogram shows the scores of a group of students. Find the mean score, correct to 1 decimal place.',
                'Use the histogram to find the mean score. Give your answer correct to 1 decimal place.',
                'Work out the mean score from the histogram, correct to 1 decimal place.',
            ]),
            answer: mean.toFixed(1),
            diagram: { type: 'histogram', essential: true, bins: bins(), xTitle: 'Score', yTitle: 'Frequency' },
            worked: `Total of score $\\times$ frequency $= ${S}$ and $N = ${N}$, so the mean $= ${S} \\div ${N} = ${mean.toFixed(1)}$.`,
        };
    }
    // Even or odd N chosen by nudging the last frequency.
    if ((sum(f) % 2 === 0) !== (rng() < 0.5)) f[n - 1] += 1;
    const N = sum(f);
    const m = medianOf(f, lo);
    const worked = N % 2
        ? `There are $${N}$ scores, so the median is score number $${(N + 1) / 2}$. Adding the frequencies, the cumulative count first reaches that position at score $${m}$.`
        : `There are $${N}$ scores, so the median is the average of scores number $${N / 2}$ and $${N / 2 + 1}$. These are $${scoreAt(f, lo, N / 2)}$ and $${scoreAt(f, lo, N / 2 + 1)}$, so the median is $\\frac{${scoreAt(f, lo, N / 2)} + ${scoreAt(f, lo, N / 2 + 1)}}{2} = ${m}$`;
    if (kind === 'median-table') {
        return {
            clue: rc(rng, [
                'The table shows the scores of a group of students on a test. Find the median score.',
                'Use the frequency table to find the median score.',
                'Work out the median score of the students in the table.',
                'The frequency table shows how many students scored each mark. What is the median score?',
            ]),
            answer: String(m),
            diagram: { type: 'table', essential: true, head: ['Score', 'Frequency'], rows: f.map((c, i) => [String(lo + i), String(c)]) },
            worked,
        };
    }
    return {
        clue: rc(rng, [
            'The histogram shows the scores of a group of students on a test. Find the median score.',
            'Use the histogram to find the median score.',
            'Find the median of the scores shown in the histogram.',
        ]),
        answer: String(m),
        diagram: { type: 'histogram', essential: true, bins: bins(), xTitle: 'Score', yTitle: 'Frequency' },
        worked,
    };
}

// Each clue gets a lead sentence carrying its own numbers. Without it, identical
// wordings (no numbers) would repeat on a page and the dispatcher would drop them.
function freqEasy(rng) {
    const r = freqEasyBase(rng);
    if (!r) return null;
    return { ...r, clue: `Scores on this quiz start at $${r.diagram.bins[0].label}$. ${r.clue}` };
}
function freqMedium(rng) {
    const r = freqMediumBase(rng);
    if (!r) return null;
    const N = sum(r.diagram.rows.map(row => Number(row[1])));
    return { ...r, clue: `The table has $${N}$ students in total. ${r.clue}` };
}

// ── Dispatch ──────────────────────────────────────────────────────────────────
function distributionShape(rng, diff) {
    return fromTry(() => {
        if (diff === 'Easy') return shapeEasy(rng);
        if (diff === 'Medium') return shapeMedium(rng);
        return shapeHard(rng);
    }, 50);
}

function frequencyHistogram(rng, diff) {
    return fromTry(() => {
        if (diff === 'Easy') return freqEasy(rng);
        if (diff === 'Medium') return freqMedium(rng);
        return freqHard(rng);
    }, 50);
}

export const EXAM_OPS = {
    'Statistics': {
        'distribution-shape': { fn: (rng, diff) => distributionShape(rng, diff), exclusive: true },
        'frequency-histogram': { fn: (rng, diff) => frequencyHistogram(rng, diff), exclusive: true },
    },
};
