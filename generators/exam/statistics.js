// generators/exam/statistics.js — exam-style Statistics variants (see ./index.js).
//   distribution-shape   Shape of a distribution (skew): histogram / dot plot (Easy),
//                        five-number summary, stem-and-leaf and mean-vs-median (Medium),
//                        spread of two sets and skew statements (Hard).
//   frequency-histogram  Reading a column graph of whole-number counts (Easy), a frequency table with an fx column
//                        (Medium), and medians / means from a table or column graph (Hard). Counts are ungrouped
//                        discrete data, so they use gapped columns (`gapped: true`), never touching bars.
// Each generator builds its data first, then derives the answer from that data, so the
// diagram, the clue and the answer always agree.

import { ri, rc, mcq, fixedHU } from '../genUtils.js';

const SHAPES = ['positively skewed', 'negatively skewed', 'symmetrical', 'bimodal'];
const WHY_SHAPE = {
    'positively skewed': 'The long tail is on the right (higher scores), so the distribution is positively skewed.',
    'negatively skewed': 'The long tail is on the left (lower scores), so the distribution is negatively skewed.',
    symmetrical: 'The two halves are mirror images of each other, so the distribution is symmetrical.',
    bimodal: 'There are two separate peaks with a clear dip between them, so the distribution is bimodal.',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const sum = (a) => a.reduce((s, v) => s + v, 0);
const sgn = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
// Maths for a worked line: "=" when the shown value is exact, "\approx" when rounding changed it.
const eqOrApprox = (exact, shown) => (Math.abs(exact - Number(shown)) < 1e-9 ? '=' : '\\approx');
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
    const D = useDot ? 'dot plot' : 'column graph';
    const diagram = useDot
        ? { type: 'dot-plot', essential: true, counts: Object.fromEntries(f.map((c, i) => [lo + i, c])), lo: lo - 1, hi: lo + f.length }
        : { type: 'histogram', essential: true, gapped: true, bins: f.map((c, i) => ({ label: lo + i, freq: c })), xTitle: 'Score', yTitle: 'Frequency' };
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
// (a) five-number summary. Two measures must agree on the skew: the whiskers (lower =
// Q1 − min, upper = max − Q3) and the two parts of the box (lower = median − Q1, upper =
// Q3 − median). A longer upper whisker and a longer upper box part mean positive skew.
function shapeFiveNumber(rng) {
    const kind = rc(rng, ['positively skewed', 'negatively skewed', 'symmetrical']);
    const a = ri(rng, 3, 8), b = ri(rng, 4, 12), x = ri(rng, 3, 7), y = ri(rng, 3, 8);
    let LB = a, UB = a, LW = b, UW = b;             // LB = median−Q1, UB = Q3−median, LW = Q1−min, UW = max−Q3
    if (kind === 'positively skewed') { UB = a + x; UW = b + y; }
    else if (kind === 'negatively skewed') { LB = a + x; LW = b + y; }
    const min = ri(rng, 2, 20), q1 = min + LW, med = q1 + LB, q3 = med + UB, max = q3 + UW;
    // Both measures must give the same skew, or the summary is not a clean reading.
    const byWhiskers = sgn(UW - LW), byBox = sgn(UB - LB);
    if (byWhiskers !== byBox) return null;
    const answer = byWhiskers > 0 ? 'positively skewed' : byWhiskers < 0 ? 'negatively skewed' : 'symmetrical';
    if (answer !== kind) return null;
    const stem = rc(rng, [
        `A set of data has a minimum of $${min}$, lower quartile $${q1}$, median $${med}$, upper quartile $${q3}$ and maximum $${max}$. Is the distribution positively skewed, negatively skewed or symmetrical?`,
        `The five-number summary for a data set is $${min}$, $${q1}$, $${med}$, $${q3}$, $${max}$ (minimum, lower quartile, median, upper quartile, maximum). Describe the skew.`,
        `A box plot is drawn from these values: minimum $${min}$, $Q_1 = ${q1}$, median $${med}$, $Q_3 = ${q3}$, maximum $${max}$. What is the skew of the data?`,
        `The box plot of a data set has minimum $${min}$, $Q_1 = ${q1}$, median $${med}$, $Q_3 = ${q3}$ and maximum $${max}$. Is the data positively skewed, negatively skewed or symmetrical?`,
    ]);
    // Short enough for the two lines the PDF key prints.
    const worked = kind === 'symmetrical'
        ? `The whiskers ($${LW}$, $${UW}$) and box halves ($${LB}$, $${UB}$) are equal, so the data is symmetrical.`
        : kind === 'positively skewed'
            ? `Upper whisker $${UW} > ${LW}$ and upper box half $${UB} > ${LB}$: the tail is to the right, so positively skewed.`
            : `Lower whisker $${LW} > ${UW}$ and lower box half $${LB} > ${UB}$: the tail is to the left, so negatively skewed.`;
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
        'The column graph shows the scores of students on a test. Without calculating, is the mean greater than or less than the median?',
        'The column graph is skewed. Is the mean score greater than or less than the median score?',
        'Look at the column graph. Is the mean greater than or less than the median?',
    ]);
    return {
        clue, answer: ans, answerDisplay: ans,
        worked: kind === 'positively skewed'
            ? 'The long tail on the high side pulls the mean up, so the mean is greater than the median.'
            : 'The long tail on the low side pulls the mean down, so the mean is less than the median.',
        diagram: { type: 'histogram', essential: true, gapped: true, bins: f.map((c, i) => ({ label: lo + i, freq: c })), xTitle: 'Score', yTitle: 'Frequency' },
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
        `The column graph shows the scores for Set A. The scores for Set B are: $${list.join(', ')}$. Both sets have a mean of $${M}$. Without calculating, which set has the larger standard deviation?`,
        `Set A is shown in the column graph. Set B has the scores $${list.join(', ')}$. Both sets have a mean of $${M}$. Without doing any calculations, which set is more spread out (has the larger standard deviation)?`,
        `Compare the column graph for Set A with the scores of Set B: $${list.join(', ')}$. Both sets have a mean of $${M}$. Do not calculate. Which set has the larger standard deviation?`,
        `The column graph shows the scores for Set A. Set B has the scores $${list.join(', ')}$. Both sets have a mean of $${M}$. Without any calculation, which set has the larger standard deviation?`,
        `Set A is shown in the column graph and Set B has the scores $${list.join(', ')}$. Both sets have a mean of $${M}$. Without working anything out, which set is more spread out?`,
        `Use the column graph for Set A and the scores for Set B, $${list.join(', ')}$. Both sets have a mean of $${M}$. Without calculating, which set has the larger standard deviation?`,
    ]);
    return {
        clue, answer: ans, answerDisplay: ans,
        worked: `Both means are $${M}$. ${ans} has scores up to $2$ away from the mean, while the other set has none more than $1$ away, so ${ans} has the larger standard deviation.`,
        diagram: { type: 'histogram', essential: true, gapped: true, bins: hist.vals.map((v, i) => ({ label: v, freq: hist.f[i] })), xTitle: 'Score', yTitle: 'Frequency' },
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
        'The column graph shows a set of scores. Which statement about the distribution is correct?',
        'Look at the column graph. Which statement about its shape, mean and median is true?',
        'Which of these statements about the column graph is correct?',
        'Study the column graph. Which of these statements about its distribution is true?',
        'Which statement about the shape of the column graph, and its mean and median, is correct?',
        'Which of the following statements about the column graph is true?',
    ]);
    const q = mcq(rng, stem, [truth, ...picked]);
    return {
        ...q,
        worked: `${WHY_SHAPE[kind]} So the mean is ${REL[kind]} the median, and the correct statement is the one saying so.`,
        diagram: { type: 'histogram', essential: true, gapped: true, bins: f.map((c, i) => ({ label: lo + i, freq: c })), xTitle: 'Score', yTitle: 'Frequency' },
    };
}

function shapeHard(rng) {
    return rng() < 0.5 ? shapeSpread(rng) : shapeStatements(rng);
}

// ── frequency-histogram ──────────────────────────────────────────────────────
// Each context gives a histogram or table its own x-axis title, value range and wording, so
// the clues differ by subject rather than by a filler sentence. `lo` is the range of the lowest
// value; `table(N)` opens a frequency table of N items; `atLeast(k)` asks how many reach k.
const FREQ_CONTEXTS = [
    {
        x: 'Number of children', lo: [0, 2], unit: 'families',
        intro: 'The column graph shows the number of children in each family on a street.',
        table: (N) => `The frequency table shows the number of children in $${N}$ families.`,
        atLeast: (k) => `How many families have at least $${k}$ children?`,
    },
    {
        x: 'Goals scored', lo: [0, 3], unit: 'matches',
        intro: 'The column graph shows the number of goals a team scored in each match this season.',
        table: (N) => `The frequency table shows the goals scored by a team in $${N}$ matches.`,
        atLeast: (k) => `In how many matches did the team score at least $${k}$ goals?`,
    },
    {
        x: 'Number of pets', lo: [0, 2], unit: 'households',
        intro: 'The column graph shows the number of pets owned by each household in a survey.',
        table: (N) => `The frequency table shows the number of pets owned by $${N}$ households.`,
        atLeast: (k) => `How many households own at least $${k}$ pets?`,
    },
    {
        x: 'Books read', lo: [1, 4], unit: 'students',
        intro: 'The column graph shows the number of books each student read over the holidays.',
        table: (N) => `The frequency table shows the number of books read by $${N}$ students over the holidays.`,
        atLeast: (k) => `How many students read at least $${k}$ books?`,
    },
    {
        x: 'Quiz score (out of 10)', lo: [2, 4], unit: 'students',
        intro: 'The column graph shows the quiz scores of a class. Each quiz was marked out of $10$.',
        table: (N) => `The frequency table shows the quiz scores of $${N}$ students.`,
        atLeast: (k) => `How many students scored at least $${k}$ out of 10?`,
    },
    {
        x: 'Number of siblings', lo: [0, 2], unit: 'students',
        intro: 'The column graph shows the number of brothers and sisters each student in a year group has.',
        table: (N) => `The frequency table shows the number of siblings that $${N}$ students have.`,
        atLeast: (k) => `How many students have at least $${k}$ siblings?`,
    },
    {
        x: 'Days absent', lo: [0, 3], unit: 'students',
        intro: 'The column graph shows the number of days each student was absent from school last term.',
        table: (N) => `The frequency table shows the days absent for $${N}$ students last term.`,
        atLeast: (k) => `How many students were absent for at least $${k}$ days?`,
    },
    {
        x: 'Age (years)', lo: [10, 13], unit: 'members',
        intro: 'The column graph shows the ages of the members of a sports club.',
        table: (N) => `The frequency table shows the ages of $${N}$ members of a sports club.`,
        atLeast: (k) => `How many members are at least $${k}$ years old?`,
    },
];

// Read a column graph of integer values: mode, range, total frequency, or how many reach at least k.
function freqEasy(rng) {
    const ctx = rc(rng, FREQ_CONTEXTS);
    const n = ri(rng, 5, 7), lo = ri(rng, ctx.lo[0], ctx.lo[1]);
    const f = Array.from({ length: n }, (_, i) => ((i === 0 || i === n - 1) ? ri(rng, 1, 4) : ri(rng, 0, 9)));
    const top = Math.max(...f);
    if (f.filter(v => v === top).length !== 1) return null;
    const bins = f.map((c, i) => ({ label: lo + i, freq: c }));
    const diagram = { type: 'histogram', essential: true, gapped: true, bins, xTitle: ctx.x, yTitle: 'Frequency' };
    const kind = rc(rng, ['mode', 'range', 'total', 'atleast']);
    if (kind === 'mode') {
        const mode = lo + f.indexOf(top);
        return {
            clue: `${ctx.intro} ${rc(rng, ['What is the mode?', 'Use the column graph to find the mode.'])}`,
            answer: String(mode), diagram,
            worked: `The tallest column is at $${mode}$, so the mode is $${mode}$.`,
        };
    }
    if (kind === 'range') {
        const range = n - 1;
        return {
            clue: `${ctx.intro} ${rc(rng, ['What is the range?', 'Use the column graph to find the range.'])}`,
            answer: String(range), diagram,
            worked: `The lowest value is $${lo}$ and the highest is $${lo + n - 1}$, so the range is $${lo + n - 1}${lo === 0 ? '' : ` - ${lo} = ${range}`}$.`,
        };
    }
    if (kind === 'total') {
        const N = sum(f);
        return {
            clue: `${ctx.intro} ${rc(rng, [`How many ${ctx.unit} are there altogether?`, `Use the column graph to find the total number of ${ctx.unit}.`])}`,
            answer: String(N), diagram,
            worked: `Add the column heights: $${f.filter(v => v !== 0).join(' + ')} = ${N}$ ${ctx.unit}.`,
        };
    }
    const k = lo + ri(rng, 2, n - 2);
    const atLeast = sum(f.filter((_, i) => lo + i >= k));
    return {
        clue: `${ctx.intro} ${rc(rng, [ctx.atLeast(k), `Use the column graph to find how many ${ctx.unit} have $${k}$ or more.`])}`,
        answer: String(atLeast), diagram,
        worked: `Add the columns from $${k}$ upwards: $${f.filter((_, i) => lo + i >= k && f[i] !== 0).join(' + ')} = ${atLeast}$.`,
    };
}

// ── frequency-histogram: Medium ──────────────────────────────────────────────
// Frequency table with an fx column; some fx cells are missing. Ask the total of fx or the mean.
function freqMediumBase(rng, ctx) {
    const n = ri(rng, 4, 6), lo = ri(rng, ctx.lo[0], ctx.lo[1]);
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
    const diagram = { type: 'table', essential: true, head: [`${ctx.x} (x)`, 'Frequency (f)', 'fx'], rows };
    const mean = fixedHU((S / N), 1);
    if (askMean) {
        return {
            clue: rc(rng, [
                'Some fx values are missing from the table. Find the mean, correct to 1 decimal place.',
                'Complete the fx column, then find the mean correct to 1 decimal place.',
                'Some of the fx values are missing. Use the table to find the mean, correct to 1 decimal place.',
                'Use the table to find the mean. Give your answer correct to 1 decimal place.',
            ]),
            answer: mean, diagram,
            worked: `Each missing fx is the value $\\times$ frequency, so the total of fx is $${S}$ and the total frequency is $${N}$. Mean $= ${S} \\div ${N} ${eqOrApprox(S / N, mean)} ${mean}$.`,
        };
    }
    return {
        clue: rc(rng, [
            'Some fx values are missing. Find the total of the fx column.',
            'Complete the fx column, then find the total of the fx column.',
            'Use the table to find the total of the fx column.',
        ]),
        answer: String(S), diagram,
        worked: `Each missing fx is the value $\\times$ frequency. Adding every fx value gives a total of $${S}$.`,
    };
}

// Each frequency table opens with its own context sentence, so two tables with the same
// numbers still read as different questions.
function freqMedium(rng) {
    const ctx = rc(rng, FREQ_CONTEXTS);
    const r = freqMediumBase(rng, ctx);
    if (!r) return null;
    const N = sum(r.diagram.rows.map(row => Number(row[1])));
    return { ...r, clue: `${ctx.table(N)} ${r.clue}` };
}

// ── frequency-histogram: Hard ────────────────────────────────────────────────
// Frequencies for a median question. Odd N; or even N where the two middle scores are equal;
// or (about half the even totals) the two middle scores are different adjacent scores, so the
// median is their average, such as 6.5. A split means a running total hits N / 2 exactly.
function freqHardMedianTable(rng, n) {
    const wantOdd = rng() < 0.5;
    const wantSplit = !wantOdd && rng() < 0.5;
    return fromTry(() => {
        const f = Array.from({ length: n }, () => ri(rng, 1, 8));
        const N = sum(f);
        if ((N % 2 === 1) !== wantOdd) return null;
        if (wantOdd) return f;
        const split = f.some((_, i) => i < n - 1 && sum(f.slice(0, i + 1)) === N / 2);
        return split === wantSplit ? f : null;
    });
}

// Median from a frequency table or histogram, or the mean from a histogram to 1 d.p.
function freqHard(rng) {
    const kind = rc(rng, ['median-table', 'median-hist', 'mean-hist']);
    const n = ri(rng, 4, 7), lo = ri(rng, 1, 6);
    const bins = (f) => f.map((c, i) => ({ label: lo + i, freq: c }));
    if (kind === 'mean-hist') {
        const f = Array.from({ length: n }, () => ri(rng, 1, 8));
        const { N, S, mean } = moments(f, lo);
        if (meanTie(S, N)) return null;
        const shown = fixedHU(mean, 1);
        return {
            clue: rc(rng, [
                'The column graph shows the scores of a group of students. Find the mean score, correct to 1 decimal place.',
                'Use the column graph to find the mean score. Give your answer correct to 1 decimal place.',
                'Work out the mean score from the column graph, correct to 1 decimal place.',
                'Find the mean score shown in the column graph, rounded to 1 decimal place.',
            ]),
            answer: shown,
            diagram: { type: 'histogram', essential: true, gapped: true, bins: bins(f), xTitle: 'Score', yTitle: 'Frequency' },
            worked: `The total of score $\\times$ frequency is $${S}$ and the total frequency is $${N}$, so the mean $= ${S} \\div ${N} ${eqOrApprox(S / N, shown)} ${shown}$.`,
        };
    }
    const f = freqHardMedianTable(rng, n);
    if (!f) return null;
    const N = sum(f);
    const m = medianOf(f, lo);
    const worked = N % 2
        ? `There are $${N}$ scores, so the median is score number $${(N + 1) / 2}$. Adding the frequencies, the cumulative count first reaches that position at score $${m}$.`
        : `There are $${N}$ scores, so the median is the average of the scores in positions $${N / 2}$ and $${N / 2 + 1}$. These are $${scoreAt(f, lo, N / 2)}$ and $${scoreAt(f, lo, N / 2 + 1)}$, so the median is $\\frac{${scoreAt(f, lo, N / 2)} + ${scoreAt(f, lo, N / 2 + 1)}}{2} = ${m}$.`;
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
            'The column graph shows the scores of a group of students on a test. Find the median score.',
            'Use the column graph to find the median score.',
            'Find the median of the scores shown in the column graph.',
            'Using the column graph, find the middle score (the median).',
        ]),
        answer: String(m),
        diagram: { type: 'histogram', essential: true, gapped: true, bins: bins(f), xTitle: 'Score', yTitle: 'Frequency' },
        worked,
    };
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
