// generators/exam/datasets.js — exam-style variants (see ./index.js for the contract):
// comparing data sets (back-to-back stem-and-leaf, parallel box plots), the group-join
// mean change and the even-count stem-and-leaf, modelled on the school's Year 9 / 10
// Core assessment tasks.
//
// Quartile convention (shared with test/topics/exam-datasets.test.mjs): Q1 and Q3 are
// the medians of the lower and upper halves; when n is odd the median is left out of
// both halves.

import { ri, rc, mcq, round, fixedHU } from '../genUtils.js';
import { signOf as sgn, eqOrApprox } from '../shared/number.js';
import { fiveOf, middle } from '../shared/summary.js';

// Group names read after "the" with no "group" following them: "the Class 9A", "the Year 10",
// "the boys". Keep them to about 8 characters: box-plot labels sit on the left of the plot and
// a longer label pushes the canvas past its 340 px limit (test/diagrams.test.mjs).
// "the boys", but "Class 9B" and "Year 10" (no article before a class or year name).
const the = (g) => (/^(Class|Year) /.test(g) ? g : `the ${g}`);
const PAIRS = [['Class 8A', 'Class 8B'], ['Class 9A', 'Class 9B'], ['Year 9', 'Year 10'], ['boys', 'girls']];
const INTROS = [
    'The back-to-back stem-and-leaf plot shows the scores for two groups.',
    'The back-to-back stem-and-leaf plot compares the test scores of two groups.',
    'The back-to-back stem-and-leaf plot below shows the scores of two groups.',
];

const pickPair = (rng) => { const p = rc(rng, PAIRS); return rng() < 0.5 ? p : [p[1], p[0]]; };
const sortedSample = (rng, n, lo, hi) => {
    const v = [];
    for (let i = 0; i < n; i++) v.push(ri(rng, lo, hi));
    return v.sort((a, b) => a - b);
};
export function fiveNum(s) {
    const [min, q1, med, q3, max] = fiveOf(s);
    return { min, q1, med, q3, max };
}
const iqrOf = (s) => { const f = fiveNum(s); return f.q3 - f.q1; };
const rangeOf = (s) => s[s.length - 1] - s[0];
// The one value occurring most often, or null when the top count is tied or 1.
function uniqueMode(s) {
    const c = new Map();
    for (const v of s) c.set(v, (c.get(v) || 0) + 1);
    let best = 0, modes = [];
    for (const [v, k] of c) {
        if (k > best) { best = k; modes = [v]; } else if (k === best) modes.push(v);
    }
    return modes.length === 1 && best > 1 ? modes[0] : null;
}
// Back-to-back plot: left leaves run right-to-left from the stem; every stem in range is shown.
function b2bDiagram(A, B, L, R) {
    const all = [...L, ...R];
    const s0 = Math.floor(Math.min(...all) / 10), s1 = Math.floor(Math.max(...all) / 10);
    const rows = [];
    for (let s = s0; s <= s1; s++) {
        rows.push({
            stem: s,
            left: L.filter(v => Math.floor(v / 10) === s).map(v => v % 10),
            right: R.filter(v => Math.floor(v / 10) === s).map(v => v % 10),
        });
    }
    const v0 = Math.min(...all);
    return {
        type: 'stem-leaf-b2b', essential: true, rows, leftTitle: A, rightTitle: B,
        key: `${Math.floor(v0 / 10)} | ${v0 % 10} = ${v0}`,
    };
}
function boxPlotsDiagram(A, B, L, R) {
    return { type: 'box-plots', essential: true, plots: [{ label: A, ...fiveNum(L) }, { label: B, ...fiveNum(R) }] };
}

// ── Easy: read the back-to-back plot ─────────────────────────────────────────
function compareEasy(rng) {
    const [A, B] = pickPair(rng);
    const L = sortedSample(rng, ri(rng, 8, 12), 10, 49);
    const R = sortedSample(rng, ri(rng, 8, 12), 10, 49);
    const intro = rc(rng, INTROS);
    const diagram = b2bDiagram(A, B, L, R);
    const kind = rc(rng, ['diff', 'max', 'min', 'mode']);
    if (kind === 'diff') {
        if (L.length === R.length) return null;
        const big = L.length > R.length ? A : B, small = big === A ? B : A;
        const nb = Math.max(L.length, R.length), ns = Math.min(L.length, R.length);
        const d = nb - ns;
        const q = rc(rng, [
            `How many more scores are there for ${the(big)} than for ${the(small)}?`,
            `How many more scores were recorded for ${the(big)} than for ${the(small)}?`,
        ]);
        return {
            clue: `${intro} ${q}`, answer: String(d), answerDisplay: `$${d}$`,
            worked: `$${nb} - ${ns} = ${d}$, as there are $${nb}$ scores for ${the(big)} and $${ns}$ for ${the(small)}.`,
            diagram,
        };
    }
    const g = rng() < 0.5 ? A : B;
    const vals = g === A ? L : R;
    if (kind === 'max') {
        const v = vals[vals.length - 1];
        return {
            clue: `${intro} ${rc(rng, [`What is the highest score for ${the(g)}?`, `Find the largest score for ${the(g)}.`])}`,
            answer: String(v), answerDisplay: `$${v}$`,
            worked: `The highest score for ${the(g)} is $${v}$.`, diagram,
        };
    }
    if (kind === 'min') {
        const v = vals[0];
        return {
            clue: `${intro} ${rc(rng, [`What is the lowest score for ${the(g)}?`, `Find the smallest score for ${the(g)}.`])}`,
            answer: String(v), answerDisplay: `$${v}$`,
            worked: `The lowest score for ${the(g)} is $${v}$.`, diagram,
        };
    }
    const mode = uniqueMode(vals);
    if (mode == null) return null;
    return {
        clue: `${intro} ${rc(rng, [`What is the mode for ${the(g)}?`, `Find the most common score for ${the(g)}.`])}`,
        answer: String(mode), answerDisplay: `$${mode}$`,
        worked: `$${mode}$ appears more often than any other score for ${the(g)}.`, diagram,
    };
}

// ── Medium: median or range of one side; IQR and medians from parallel box plots ──
function compareMedium(rng) {
    const [A, B] = pickPair(rng);
    const kind = rc(rng, ['median', 'range', 'iqr', 'higher']);
    const L = sortedSample(rng, ri(rng, 10, 14), 10, 59);
    const R = sortedSample(rng, ri(rng, 10, 14), 10, 59);
    const intro = rc(rng, INTROS);
    if (kind === 'higher') {
        const mA = middle(L), mB = middle(R);
        if (mA === mB) return null;
        const hi = mA > mB ? A : B;
        return {
            clue: `The parallel box plots compare the scores of ${the(A)} and ${the(B)}. ${rc(rng, ['Which of the two has the higher median?', 'Which of the two has the higher median score?'])}`,
            answer: hi, answerDisplay: hi,
            worked: `The medians are $${mA}$ for ${the(A)} and $${mB}$ for ${the(B)}, so the higher median belongs to ${the(hi)}.`,
            diagram: boxPlotsDiagram(A, B, L, R),
        };
    }
    const g = rng() < 0.5 ? A : B;
    const vals = g === A ? L : R;
    if (kind === 'iqr') {
        const f = fiveNum(vals), v = f.q3 - f.q1;
        return {
            clue: `The parallel box plots show the scores of ${the(A)} and ${the(B)}. ${rc(rng, [`Find the interquartile range (IQR) for ${the(g)}.`, `Use the box plots to find the IQR for ${the(g)}.`])}`,
            answer: String(v), answerDisplay: `$${v}$`,
            worked: `IQR $= Q_3 - Q_1 = ${f.q3} - ${f.q1} = ${v}$`,
            diagram: boxPlotsDiagram(A, B, L, R),
        };
    }
    if (kind === 'range') {
        const v = rangeOf(vals);
        return {
            clue: `${intro} ${rc(rng, [`What is the range of the scores for ${the(g)}?`, `Find the range of the scores for ${the(g)}.`])}`,
            answer: String(v), answerDisplay: `$${v}$`,
            worked: `range $= ${vals[vals.length - 1]} - ${vals[0]} = ${v}$`,
            diagram: b2bDiagram(A, B, L, R),
        };
    }
    const m = middle(vals), n = vals.length;
    const workedMed = n % 2
        ? `$${n}$ scores, so the median is the score in position $${(n + 1) / 2}$: $${m}$`
        : `$${n}$ scores, so the median is the average of the scores in positions $${n / 2}$ and $${n / 2 + 1}$: $(${vals[n / 2 - 1]} + ${vals[n / 2]}) \\div 2 = ${m}$`;
    return {
        clue: `${intro} ${rc(rng, [`Find the median score for ${the(g)}.`, `What is the median score for ${the(g)}?`])}`,
        answer: String(m), answerDisplay: `$${m}$`,
        worked: workedMed, diagram: b2bDiagram(A, B, L, R),
    };
}

// ── Hard: spread from range and IQR; outlier by the 1.5 × IQR rule; true statement ──
function spreadHard(rng) {
    const [A, B] = pickPair(rng);
    const L = sortedSample(rng, ri(rng, 11, 15), 10, 69);
    const R = sortedSample(rng, ri(rng, 11, 15), 10, 69);
    const a = { range: rangeOf(L), iqr: iqrOf(L) }, b = { range: rangeOf(R), iqr: iqrOf(R) };
    if (a.range === b.range || a.iqr === b.iqr) return null;
    if ((a.range > b.range) !== (a.iqr > b.iqr)) return null;   // range and IQR must agree
    const w = a.range > b.range ? A : B, wv = w === A ? a : b;
    return {
        clue: `${rc(rng, INTROS)} Find the range and the interquartile range (IQR) of each group. ${rc(rng, ['Which of the two has the greater spread?', 'Which of the two is more spread out?'])}`,
        answer: w, answerDisplay: `${w} (range ${wv.range}, IQR ${wv.iqr})`,
        worked: `${A}: range $${a.range}$, IQR $${a.iqr}$. ${B}: range $${b.range}$, IQR $${b.iqr}$. The greater range and IQR belong to ${the(w)}.`,
        diagram: b2bDiagram(A, B, L, R),
    };
}

function outlierHard(rng) {
    const [A, B] = pickPair(rng);
    const g = rng() < 0.5 ? A : B;
    const base = sortedSample(rng, ri(rng, 9, 13), 25, 60);
    const o = ri(rng, 85, 99);
    const vals = [...base, o].sort((x, y) => x - y);
    const f = fiveNum(vals), iqr = f.q3 - f.q1;
    const hi = f.q3 + 1.5 * iqr, lo = f.q1 - 1.5 * iqr;
    if (!(o > hi) || vals.filter(v => v > hi || v < lo).length !== 1) return null;
    const other = sortedSample(rng, ri(rng, 10, 14), 10, 60);
    const L = g === A ? vals : other, R = g === A ? other : vals;
    return {
        clue: `${rc(rng, INTROS)} Using the $1.5 \\times \\text{IQR}$ rule, the scores for ${the(g)} include one outlier. ${rc(rng, ['Find the outlier.', `What is the value of the outlier for ${the(g)}?`])}`,
        answer: String(o), answerDisplay: `$${o}$`,
        worked: `$Q_1 = ${f.q1}$, $Q_3 = ${f.q3}$ and $\\text{IQR} = ${iqr}$. The upper fence is $Q_3 + 1.5 \\times \\text{IQR} = ${f.q3} + 1.5 \\times ${iqr} = ${hi}$, and only $${o}$ lies above it.`,
        diagram: b2bDiagram(A, B, L, R),
    };
}

function statementHard(rng) {
    const [A, B] = pickPair(rng);
    const L = sortedSample(rng, ri(rng, 11, 15), 10, 69);
    const R = sortedSample(rng, ri(rng, 11, 15), 10, 69);
    const fa = fiveNum(L), fb = fiveNum(R);
    if (fa.med === fb.med) return null;
    // Skew read from the box (median position) must agree with the whiskers, so every
    // statement is unambiguous.
    const skA = sgn((fa.q3 - fa.med) - (fa.med - fa.q1)), wA = sgn((fa.max - fa.med) - (fa.med - fa.min));
    const skB = sgn((fb.q3 - fb.med) - (fb.med - fb.q1)), wB = sgn((fb.max - fb.med) - (fb.med - fb.min));
    if (skA === 0 || skA !== wA || skB === 0 || skB !== wB) return null;
    const ia = fa.q3 - fa.q1, ib = fb.q3 - fb.q1, ra = rangeOf(L), rb = rangeOf(R);
    const cands = [
        [`The scores for ${the(A)} have a higher median than ${the(B)}.`, fa.med > fb.med],
        [`The scores for ${the(B)} have a higher median than ${the(A)}.`, fb.med > fa.med],
        [`The scores for ${the(A)} have a greater IQR than ${the(B)}.`, ia > ib],
        [`The scores for ${the(B)} have a greater IQR than ${the(A)}.`, ib > ia],
        [`The scores for ${the(A)} have a greater range than ${the(B)}.`, ra > rb],
        [`The scores for ${the(B)} have a greater range than ${the(A)}.`, rb > ra],
        [`The scores for ${the(A)} are positively skewed.`, skA > 0],
        [`The scores for ${the(A)} are negatively skewed.`, skA < 0],
        [`The scores for ${the(B)} are positively skewed.`, skB > 0],
        [`The scores for ${the(B)} are negatively skewed.`, skB < 0],
    ];
    const trues = cands.filter(c => c[1]), falses = cands.filter(c => !c[1]);
    if (trues.length < 1 || falses.length < 3) return null;
    const correct = rc(rng, trues);
    const wrong = [];
    const pool = [...falses];
    while (wrong.length < 3) wrong.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    const word = (s) => (s > 0 ? 'positive' : 'negative');
    const shapes = skA === skB
        ? `the scores for both ${the(A)} and ${the(B)} are ${word(skA)}ly skewed`
        : `the scores for ${the(A)} are ${word(skA)}ly skewed while the scores for ${the(B)} are ${word(skB)}ly skewed`;
    const q = mcq(rng, `The parallel box plots compare the scores of ${the(A)} and ${the(B)}. Which statement is true?`,
        [correct[0], ...wrong.map(w => w[0])]);
    return {
        clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay,
        worked: `${correct[0]} The medians are $${fa.med}$ and $${fb.med}$, the IQRs are $${ia}$ and $${ib}$, and ${shapes}.`,
        diagram: boxPlotsDiagram(A, B, L, R),
    };
}

function compareHard(rng) {
    const kind = rc(rng, ['spread', 'outlier', 'statement']);
    if (kind === 'spread') return spreadHard(rng);
    if (kind === 'outlier') return outlierHard(rng);
    return statementHard(rng);
}

// Exclusive op 'compare-data' (Statistics, Stage 5): retries internally so every difficulty succeeds.
function compareData(rng, diff) {
    const make = diff === 'Easy' ? compareEasy : diff === 'Medium' ? compareMedium : compareHard;
    for (let t = 0; t < 80; t++) {
        const q = make(rng, diff);
        if (q) return q;
    }
    return null;
}

// Extra variant of 'mean-median' (Hard only): mean change when a group joins or a member leaves.
function meanChange(rng, diff) {
    if (diff !== 'Hard') return null;
    if (rng() < 0.5) {
        // Children's masses stay in 15–45 kg. The new children's mean J is chosen so the new
        // mean m2 is a whole number of kilograms, which keeps the answer exact.
        const n = ri(rng, 10, 20), k = rc(rng, [2, 4, 5, 10]), m1 = ri(rng, 20, 40);
        const options = [];
        for (let J = 15; J <= 45; J++) {
            const num = n * m1 + k * J;
            if (num % (n + k) === 0 && num / (n + k) !== m1) options.push(J);
        }
        if (!options.length) return null;
        const J = rc(rng, options), m2 = (n * m1 + k * J) / (n + k);
        const q = rc(rng, [
            `A class of ${n} children has a mean mass of ${m1} kg. ${k} new children join the class and the mean becomes ${m2} kg. Find the mean mass of the new children, in kg.`,
            `A group of ${n} children has a mean mass of ${m1} kg. ${k} more children join and the mean of the combined group becomes ${m2} kg. Find the mean mass of ${the(k)} new children, in kg.`,
        ]);
        return {
            clue: q, answer: String(J), answerDisplay: `$${J}$ kg`,
            worked: `Total after $= ${n + k} \\times ${m2} = ${(n + k) * m2}$ kg; total before $= ${n} \\times ${m1} = ${n * m1}$ kg; new children $= ${(n + k) * m2} - ${n * m1} = ${k * J}$ kg; mean $= ${k * J} \\div ${k} = ${J}$ kg.`,
        };
    }
    // Test marks stay in 0–100.
    const n = ri(rng, 10, 20), m = ri(rng, 20, 60), L = ri(rng, 10, 60);
    if (L === m) return null;
    const exact = (n * m - L) / (n - 1);
    const v = round(exact, 1);
    const ans = fixedHU(v, 1);
    const q = rc(rng, [
        `A group of ${n} students has a mean score of ${m} marks. One student who scored ${L} marks leaves the group. Find the mean score of the remaining students, correct to 1 decimal place.`,
        `The mean score of ${n} students is ${m} marks. A student who scored ${L} marks leaves. Find the mean score of the students who remain, correct to 1 decimal place.`,
    ]);
    return {
        clue: q, answer: ans, answerDisplay: `$${ans}$`,
        worked: `Total before $= ${n} \\times ${m} = ${n * m}$; remaining total $= ${n * m} - ${L} = ${n * m - L}$; mean $= ${n * m - L} \\div ${n - 1} ${eqOrApprox(exact, ans)} ${ans}$.`,
    };
}

// Extra variant of 'stem-leaf' (Medium / Hard): an ordered plot of an EVEN number of scores.
function stemLeafEven(rng, diff) {
    if (diff === 'Easy') return null;
    const n = diff === 'Medium' ? rc(rng, [18, 20]) : rc(rng, [22, 24]);
    // Hard needs a unique mode, so one score is repeated three times and the rest are drawn at random.
    const data = sortedSample(rng, n - 3, 10, 59);
    const designed = ri(rng, 10, 59);
    data.push(designed, designed, designed);
    data.sort((x, y) => x - y);
    const h = n / 2, a = data[h - 1], b = data[h];
    const m = (a + b) / 2;
    let mode = null;
    if (diff === 'Hard') { mode = uniqueMode(data); if (mode == null || mode === m) return null; }
    const stems = {};
    for (let s = Math.floor(data[0] / 10); s <= Math.floor(data[n - 1] / 10); s++) stems[s] = [];
    for (const v of data) stems[Math.floor(v / 10)].push(v % 10);
    const keys = Object.keys(stems).map(Number).sort((x, y) => x - y);
    const k0 = keys[0];
    const plot = {
        type: 'stem-leaf', essential: true,
        rows: keys.map(s => ({ stem: s, leaves: stems[s] })),
        key: `${k0} | ${stems[k0][0]} = ${k0 * 10 + stems[k0][0]}`,
    };
    if (diff === 'Medium') {
        return {
            clue: rc(rng, [`The stem-and-leaf plot shows ${n} test scores of a class. Find the {{concept:median}}.`, `The ordered stem-and-leaf plot shows ${n} scores. Find the {{concept:median}}.`]),
            answer: String(m), answerDisplay: `$${m}$`,
            worked: `The middle scores are $${a}$ and $${b}$, so the median is $(${a} + ${b}) \\div 2 = ${m}$.`,
            diagram: plot,
        };
    }
    return {
        clue: rc(rng, [`The stem-and-leaf plot shows ${n} test scores of a class. Find the difference between the {{concept:mode}} and the {{concept:median}}.`, `The ordered stem-and-leaf plot shows ${n} scores. How far apart are the {{concept:mode}} and the {{concept:median}}?`]),
        answer: String(Math.abs(mode - m)), answerDisplay: `$${Math.abs(mode - m)}$`,
        worked: `Mode $= ${mode}$; median $= (${a} + ${b}) \\div 2 = ${m}$; difference $= ${Math.max(mode, m)} - ${Math.min(mode, m)} = ${Math.abs(mode - m)}$.`,
        diagram: plot,
    };
}

export const EXAM_OPS = {
    Statistics: {
        'compare-data': { fn: compareData, exclusive: true },
        'mean-median': { fn: meanChange, exclusive: false },
        'stem-leaf': { fn: stemLeafEven, exclusive: false },
    },
};
