// =============================================================
// test/topics/exam-statistics.test.mjs — verifies the exam-style Statistics
// variants in generators/exam/statistics.js (distribution-shape and
// frequency-histogram). Every answer is recomputed from the diagram data
// (histogram bins, dot-plot counts, stem-and-leaf rows, box-plot numbers,
// frequency-table rows) and from the numbers printed in the clue, using
// independent code here, never trusted from the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions as generateRaw } from '../../generators/mathsQuestionGen.js';
import { cueClues } from '../_helpers.mjs';
// Clues are read through cueView (the cue markup is presentation only).
const generateMathsQuestions = (opts) => cueClues(generateRaw(opts));
import { EXAM_OPS } from '../../generators/exam/statistics.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 60;
const SHAPES = ['positively skewed', 'negatively skewed', 'symmetrical', 'bimodal'];

// ---- independent recomputation ---------------------------------------------------
const sum = (a) => a.reduce((s, v) => s + v, 0);

// Expanded, sorted list of scores from frequencies f over values lo, lo+1, …
function expand(f, lo) {
    const xs = [];
    f.forEach((c, i) => { for (let k = 0; k < c; k++) xs.push(lo + i); });
    return xs.sort((a, b) => a - b);
}
const meanOfList = (xs) => sum(xs) / xs.length;
function medianOfList(xs) {
    const n = xs.length;
    return n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2;
}
const sdOfList = (xs) => {
    const m = meanOfList(xs);
    return Math.sqrt(sum(xs.map(x => (x - m) ** 2)) / xs.length);
};

// Shape of a set of frequencies (histogram bins, dot-plot counts or stem counts).
function classifyCounts(f, lo) {
    const peaks = [];
    for (let i = 0; i < f.length; i++) {
        const l = i > 0 ? f[i - 1] : 0, r = i < f.length - 1 ? f[i + 1] : 0;
        if (f[i] > 0 && f[i] >= l && f[i] >= r) peaks.push(i);
    }
    for (const i of peaks) for (const j of peaks) {
        if (j < i + 2) continue;
        const valley = Math.min(...f.slice(i + 1, j));
        if (Math.min(f[i], f[j]) - valley >= 2) return 'bimodal';
    }
    const xs = expand(f, lo);
    const d = meanOfList(xs) - medianOfList(xs);
    if (Math.abs(d) < 1e-9) return 'symmetrical';
    if (d >= 0.3) return 'positively skewed';
    if (d <= -0.3) return 'negatively skewed';
    return null;
}

function dotFreq(counts) {
    const keys = Object.keys(counts).map(Number).sort((a, b) => a - b);
    const lo = keys[0], hi = keys[keys.length - 1];
    const f = [];
    for (let v = lo; v <= hi; v++) f.push(counts[v] || 0);
    return { lo, f };
}
const histFreq = (bins) => ({ lo: bins[0].label, f: bins.map(b => b.freq) });

// Multiple-choice options from the clue: "(A) text" lines.
function optionsOf(q) {
    return [...q.clue.matchAll(/^\(([A-D])\) (.+)$/gm)].map(m => ({ letter: m[1], text: m[2].trim() }));
}
function correctOption(q) {
    const opts = optionsOf(q);
    assert.equal(opts.length, 4, `four options: "${q.clue}"`);
    assert.equal(new Set(opts.map(o => o.text)).size, 4, `options distinct: "${q.clue}"`);
    const correct = opts.find(o => o.letter === q.answer);
    assert.ok(correct, `answer letter present: "${q.clue}"`);
    return { opts, correct: correct.text };
}

// Numbers in $…$ spans of a clue.
const spansOf = (clue) => [...clue.matchAll(/\$([^$]+)\$/g)].map(m => m[1]);

// Every number, operator and "=" in a worked line sits inside $…$, so the printed key
// never shows bare maths (e.g. "Q_1 = 3" as plain text).
function assertWorkedWrapped(worked, ctx) {
    const outside = worked.replace(/\$[^$]*\$/g, '');
    assert.doesNotMatch(outside, /[0-9]/, `digit outside $…$ in worked line "${worked}" (${ctx})`);
    assert.doesNotMatch(outside, /[=×÷+≈]|\\times|\\div|\\approx/, `operator outside $…$ in worked line "${worked}" (${ctx})`);
}

function runs(key, diff) {
    const out = [];
    for (let s = 1; s <= SEEDS; s++) {
        const rng = mulberry32(s * 7919 + diff.length * 31 + key.length);
        const q = EXAM_OPS.Statistics[key].fn(rng, diff, { stage: 'Stage 5' });
        assert.ok(q, `${key} ${diff} seed ${s} returns a question`);
        assert.ok(q.worked && q.worked.length > 0, `${key} ${diff} seed ${s} has a worked line`);
        assertWorkedWrapped(q.worked, `${key} ${diff} seed ${s}`);
        out.push(q);
    }
    return out;
}

// ---- distribution-shape ------------------------------------------------------------
test('distribution-shape Easy: the plotted data has the shape named by the correct option', () => {
    for (const q of runs('distribution-shape', 'Easy')) {
        const { opts, correct } = correctOption(q);
        assert.deepEqual([...opts.map(o => o.text)].sort(), [...SHAPES].sort(), `four shape words: "${q.clue}"`);
        const data = q.diagram.type === 'dot-plot' ? dotFreq(q.diagram.counts) : histFreq(q.diagram.bins);
        assert.equal(classifyCounts(data.f, data.lo), correct, `shape of plotted data: "${q.clue}"`);
    }
});

test('distribution-shape Medium: five-number summary skew matches the whiskers', () => {
    let checked = 0;
    for (const q of runs('distribution-shape', 'Medium')) {
        if (q.diagram?.type !== 'box-plot') continue;
        checked++;
        const { min, q1, med, q3, max } = q.diagram;
        // Two measures must agree: the whiskers (min to Q1 against Q3 to max) and the box
        // (Q1 to median against median to Q3). A longer upper part means positive skew.
        const sign = (d) => (d === 0 ? 0 : d > 0 ? 1 : -1);
        const byWhiskers = sign((max - q3) - (q1 - min)), byBox = sign((q3 - med) - (med - q1));
        assert.equal(byWhiskers, byBox, `whiskers and box give the same skew: "${q.clue}"`);
        const want = { '0': 'symmetrical', '1': 'positively skewed', '-1': 'negatively skewed' }[byWhiskers];
        assert.equal(q.answer, want, `skew from five-number summary: "${q.clue}"`);
        assert.match(q.worked, /whisker/, `worked line names the whiskers: "${q.worked}"`);
        assert.ok(['positively skewed', 'negatively skewed', 'symmetrical'].includes(q.answer));
        // The clue prints the same five numbers.
        const nums = spansOf(q.clue).join(' ');
        for (const v of [min, q1, med, q3, max]) assert.ok(new RegExp(`(^|[^0-9])${v}([^0-9]|$)`).test(nums), `clue shows ${v}: "${q.clue}"`);
    }
    assert.ok(checked > 0, 'five-number summary variant appears in the sample');
});

test('distribution-shape Medium: stem-and-leaf shape from the stem counts', () => {
    let checked = 0;
    for (const q of runs('distribution-shape', 'Medium')) {
        if (q.diagram?.type !== 'stem-leaf') continue;
        checked++;
        const stems = q.diagram.rows.map(r => r.stem);
        for (let i = 1; i < stems.length; i++) assert.equal(stems[i], stems[i - 1] + 1, `stems consecutive: "${q.clue}"`);
        const f = q.diagram.rows.map(r => r.leaves.length);
        assert.ok(f.every(c => c >= 1), 'no empty stems');
        const { correct } = correctOption(q);
        assert.equal(classifyCounts(f, stems[0]), correct, `shape of stem counts: "${q.clue}"`);
    }
    assert.ok(checked > 0, 'stem-and-leaf variant appears in the sample');
});

test('distribution-shape Medium: mean greater or less than median on a skewed histogram', () => {
    let checked = 0;
    for (const q of runs('distribution-shape', 'Medium')) {
        if (q.diagram?.type !== 'histogram') continue;
        checked++;
        const xs = expand(q.diagram.bins.map(b => b.freq), q.diagram.bins[0].label);
        const d = meanOfList(xs) - medianOfList(xs);
        assert.ok(Math.abs(d) >= 0.3, `skewed histogram: "${q.clue}"`);
        assert.equal(q.answer, d > 0 ? 'greater than' : 'less than', `mean vs median: "${q.clue}"`);
    }
    assert.ok(checked > 0, 'mean-vs-median variant appears in the sample');
});

test('distribution-shape Hard: the set with the larger standard deviation is the wider one, means equal', () => {
    let spread = 0, statements = 0;
    for (const q of runs('distribution-shape', 'Hard')) {
        if (q.diagram?.type === 'histogram' && /Set B/.test(q.clue) && /standard deviation|spread out/.test(q.clue) && !/statement/.test(q.clue)) {
            spread++;
            assert.doesNotMatch(q.clue, /average/, `NESA wording: mean, not average: "${q.clue}"`);
            assert.match(q.clue, /a mean of \$\d+\$/, `equal means stated as a mean: "${q.clue}"`);
            const spans = spansOf(q.clue);
            const listSpan = spans.find(s => s.includes(','));
            const M = Number(spans.find(s => !s.includes(',')));
            const listXs = listSpan.split(',').map(s => Number(s.trim()));
            const histXs = expand(q.diagram.bins.map(b => b.freq), q.diagram.bins[0].label);
            assert.equal(meanOfList(histXs), M, `Set A mean is ${M}: "${q.clue}"`);
            assert.equal(meanOfList(listXs), M, `Set B mean is ${M}: "${q.clue}"`);
            const sdA = sdOfList(histXs), sdB = sdOfList(listXs);
            assert.notEqual(sdA, sdB, `standard deviations differ: "${q.clue}"`);
            assert.equal(q.answer, sdA > sdB ? 'Set A' : 'Set B', `larger SD: "${q.clue}"`);
        } else if (q.diagram?.type === 'histogram') {
            statements++;
            const { opts, correct } = correctOption(q);
            const xs = expand(q.diagram.bins.map(b => b.freq), q.diagram.bins[0].label);
            const skew = classifyCounts(q.diagram.bins.map(b => b.freq), q.diagram.bins[0].label);
            const d = meanOfList(xs) - medianOfList(xs);
            const rel = Math.abs(d) < 1e-9 ? 'equal to' : d > 0 ? 'greater than' : 'less than';
            const truths = opts.filter(o => {
                const m = o.text.match(/^The distribution is (.+) and the mean is (.+) the median\.$/);
                assert.ok(m, `statement wording: "${o.text}"`);
                return m[1] === skew && m[2] === rel;
            });
            assert.equal(truths.length, 1, `exactly one true statement: "${q.clue}"`);
            assert.equal(truths[0].text, correct, `correct statement is the true one: "${q.clue}"`);
        }
    }
    assert.ok(spread > 0 && statements > 0, 'both Hard variants appear in the sample');
});

// ---- frequency-histogram -----------------------------------------------------------
test('frequency-histogram Easy: mode, range, total and "at least" read from the histogram', () => {
    const seen = new Set();
    for (const q of runs('frequency-histogram', 'Easy')) {
        const labels = q.diagram.bins.map(b => b.label), f = q.diagram.bins.map(b => b.freq);
        const top = Math.max(...f);
        let want;
        if (/mode/.test(q.clue)) {
            assert.equal(f.filter(v => v === top).length, 1, `unique mode: "${q.clue}"`);
            want = labels[f.indexOf(top)]; seen.add('mode');
        } else if (/range/.test(q.clue)) {
            want = labels[labels.length - 1] - labels[0]; seen.add('range');
        } else if (/altogether|total number/.test(q.clue)) {
            want = sum(f); seen.add('total');
        } else {
            const k = Number(spansOf(q.clue).pop());
            assert.ok(Number.isFinite(k), `threshold in clue: "${q.clue}"`);
            want = sum(f.filter((_, i) => labels[i] >= k)); seen.add('atleast');
        }
        assert.equal(q.answer, String(want), `histogram reading: "${q.clue}"`);
    }
    assert.equal(seen.size, 4, 'all four Easy question types appear in the sample');
});

test('frequency-histogram Medium: fx column completed, then total fx or mean to 1 d.p.', () => {
    let means = 0, totals = 0;
    for (const q of runs('frequency-histogram', 'Medium')) {
        const rows = q.diagram.rows;
        const xs = rows.map(r => Number(r[0])), fs = rows.map(r => Number(r[1]));
        const S = sum(xs.map((x, i) => x * fs[i])), N = sum(fs);
        rows.forEach((r, i) => {
            if (typeof r[2] === 'string') assert.equal(Number(r[2]), xs[i] * fs[i], `visible fx matches x × f: "${q.clue}"`);
        });
        if (/mean/.test(q.clue)) {
            means++;
            assert.match(q.answer, /^\d+\.\d$/, `mean given to 1 d.p.: "${q.clue}"`);
            assert.equal(q.answer, (Math.round((S / N) * 10) / 10).toFixed(1), `mean: "${q.clue}"`);
        } else {
            totals++;
            assert.match(q.clue, /total of the fx/, `total clue wording: "${q.clue}"`);
            assert.equal(q.answer, String(S), `total fx: "${q.clue}"`);
        }
    }
    assert.ok(means > 0 && totals > 0, 'both Medium question types appear in the sample');
});

test('frequency-histogram Easy and Medium: varied contexts with matching axis titles, no filler lead', () => {
    const easyTitles = new Set(), mediumTitles = new Set();
    for (const q of runs('frequency-histogram', 'Easy')) {
        easyTitles.add(q.diagram.xTitle);
        assert.doesNotMatch(q.clue, /start at|students in total/, `no filler lead: "${q.clue}"`);
    }
    for (const q of runs('frequency-histogram', 'Medium')) {
        mediumTitles.add(q.diagram.head[0].replace(/ \(x\)$/, ''));
        assert.doesNotMatch(q.clue, /students in total|The table has/, `no filler lead: "${q.clue}"`);
        assert.match(q.clue, /^The frequency table shows /, `table context first: "${q.clue}"`);
    }
    assert.ok(easyTitles.size >= 8, `at least 8 Easy contexts, got ${easyTitles.size}`);
    assert.ok(mediumTitles.size >= 8, `at least 8 Medium contexts, got ${mediumTitles.size}`);
});

test('frequency-histogram Hard: median from a table or histogram, mean from a histogram', () => {
    let medians = 0, evenN = 0, means = 0, splitMedians = 0;
    for (const q of runs('frequency-histogram', 'Hard')) {
        if (/mean/.test(q.clue)) {
            means++;
            const xs = expand(q.diagram.bins.map(b => b.freq), q.diagram.bins[0].label);
            assert.equal(q.answer, meanOfList(xs).toFixed(1), `mean from histogram: "${q.clue}"`);
            continue;
        }
        medians++;
        let xs;
        if (q.diagram.type === 'table') {
            const lo = Number(q.diagram.rows[0][0]);
            xs = expand(q.diagram.rows.map(r => r[1]), lo);
        } else {
            xs = expand(q.diagram.bins.map(b => b.freq), q.diagram.bins[0].label);
        }
        if (xs.length % 2 === 0) evenN++;
        const median = medianOfList(xs);
        assert.equal(q.answer, String(median), `median: "${q.clue}"`);
        // Even total whose two middle scores differ, so the median is a half-value such as 6.5.
        if (!Number.isInteger(median)) {
            splitMedians++;
            assert.equal(xs.length % 2, 0, `split median needs an even total: "${q.clue}"`);
            assert.equal(Math.abs(xs[xs.length / 2 - 1] - xs[xs.length / 2]), 1, `adjacent middle scores: "${q.clue}"`);
        }
    }
    assert.ok(medians > 0 && means > 0, 'both Hard question types appear in the sample');
    assert.ok(evenN > 0, 'some medians come from an even total (average of two scores)');
    assert.ok(splitMedians >= 5, `medians from two different middle scores: ${splitMedians}`);
});

// ---- Integration through the dispatcher --------------------------------------------
test('both exclusive ops fill a page through generateMathsQuestions at every difficulty', () => {
    for (const subOp of ['distribution-shape', 'frequency-histogram']) {
        for (const diff of DIFFS) {
            const qs = generateMathsQuestions({
                subTopic: 'Statistics', subOpsFilter: { Statistics: [subOp] }, difficulty: diff,
                count: 12, seed: 4242, stage: 'Stage 5', includePath: true,
            });
            assert.ok(qs.length >= 10, `${subOp} ${diff} fills ≥10 of 12 (got ${qs.length})`);
            for (const q of qs) assert.ok(q.worked, `${subOp} ${diff} question has a worked line`);
        }
    }
});
