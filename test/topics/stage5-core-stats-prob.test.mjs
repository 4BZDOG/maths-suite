// =============================================================
// test/topics/stage5-core-stats-prob.test.mjs
// Stage 5 Core additions: Statistics "scatter" (MA5-DAT-C-02) and
// Probability "replacement" (MA5-PRO-C-01). For each op x difficulty,
// ~80 questions are generated and every answer is recomputed from the
// clue text alone (counts, points, line of best fit), never from generator
// internals. The clues must not mention the correlation coefficient r.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { answerWord, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS as PROBABILITY } from '../../generators/exam/probability.js';

// Tree diagrams of a bag are read again in chance-pictures.test.mjs.
keepVariantsOf('Probability', PROBABILITY);

const COUNT = 80;
const SEEDS = [11, 4242, 90210];

function genOp(topic, key, difficulty, seed) {
    const realError = console.error;
    console.error = () => {};
    try {
        return generateMathsQuestions({
            subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty,
            count: COUNT, seed, stage: 'Stage 5', includePath: false,
        });
    } finally {
        console.error = realError;
    }
}

function allQs(topic, key, difficulty) {
    return SEEDS.flatMap(seed => genOp(topic, key, difficulty, seed));
}

// ---------- shared helpers ----------
const optionText = (clue) => Object.fromEntries(
    [...clue.matchAll(/^\(([A-D])\) (.*)$/gm)].map(m => [m[1], m[2].trim()]));

// Parse "\frac{a}{b}" (with dollars) or a plain integer into [num, den].
function parseFrac(s) {
    const m = s.match(/\\frac\{(-?\d+)\}\{(\d+)\}/);
    if (m) return [Number(m[1]), Number(m[2])];
    return [Number(s.replace(/[^\d-]/g, '')), 1];
}
const sameFrac = (a, b) => a[0] * b[1] === b[0] * a[1];

// ---------- Probability: replacement ----------
const BAG_RE = /contains \$(\d+)\$ counters: \$(\d+)\$ ([a-z]+), \$(\d+)\$ ([a-z]+) and \$(\d+)\$ ([a-z]+)\./;

function replacementExpected(clue) {
    const m = clue.match(BAG_RE);
    assert.ok(m, `bag not parsed: ${clue}`);
    const T = Number(m[1]);
    const counts = { [m[3]]: Number(m[2]), [m[5]]: Number(m[4]), [m[7]]: Number(m[6]) };
    const noRep = /not put back|without replacement/.test(clue);
    // Probability of a colour sequence: draws = [colour, colour, ...]
    const seqP = (cols) => {
        let num = 1, den = 1, left = T;
        const remaining = { ...counts };
        for (const c of cols) {
            num *= remaining[c];
            den *= left;
            if (noRep) { remaining[c] -= 1; left -= 1; }
        }
        return [num, den];
    };
    let fm;
    if ((fm = clue.match(/Find P\(both ([a-z]+)\)/))) return { kind: 'frac', v: seqP([fm[1], fm[1]]), noRep };
    if ((fm = clue.match(/Find P\(([a-z]+) then ([a-z]+)\)/))) return { kind: 'frac', v: seqP([fm[1], fm[2]]), noRep };
    if ((fm = clue.match(/one ([a-z]+) and one ([a-z]+), in either order/))) {
        const a = seqP([fm[1], fm[2]]), b = seqP([fm[2], fm[1]]);
        return { kind: 'frac', v: [a[0] + b[0], a[1]], noRep, sum: [a, b] };
    }
    if ((fm = clue.match(/Find P\(at least one ([a-z]+)\)/))) {
        // Complement: P(no c1 on either draw) uses only the counters that are not c1.
        const nonC1 = T - counts[fm[1]];
        const T2 = noRep ? T - 1 : T;
        const none = [nonC1 * (noRep ? nonC1 - 1 : nonC1), T * T2];
        return { kind: 'frac', v: [none[1] - none[0], none[1]], noRep };
    }
    if (/independent or dependent/.test(clue)) {
        return { kind: 'indep', independent: !noRep };
    }
    throw new Error(`unrecognised replacement clue: ${clue}`);
}

for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    test(`Probability replacement (${difficulty}): every answer recomputes from the clue`, () => {
        const qs = allQs('Probability', 'replacement', difficulty);
        assert.ok(qs.length >= COUNT, `only ${qs.length} questions generated`);
        for (const q of qs) {
            assert.ok(!/\bcorrelation\b|\br\s*=/i.test(q.clue), `r mentioned: ${q.clue}`);
            const e = replacementExpected(q.clue);
            if (e.kind === 'indep') {
                const opts = optionText(q.clue);
                const letter = Object.keys(opts).find(k => opts[k].startsWith(e.independent ? 'Independent' : 'Dependent'));
                assert.equal(q.answer, letter, `dependence MCQ wrong: ${q.clue}`);
                assert.equal(Object.keys(opts).filter(k => opts[k].startsWith('Independent') === e.independent).length, 1,
                    `more than one correct option: ${q.clue}`);
            } else {
                assert.ok(sameFrac(parseFrac(q.answer), e.v),
                    `expected ${e.v} got ${q.answer} for: ${q.clue}`);
                const [n, d] = parseFrac(q.answer);
                const g = (a, b) => (b ? g(b, a % b) : a);
                assert.equal(g(n, d), 1, `answer not in simplest form: ${q.answer}`);
            }
            assert.match(q.worked || '', /\S/, 'missing worked line');
        }
    });
}

// Easy and Hard use with-replacement draws in different ways; Medium is without.
test('Probability replacement: Medium clues are all without replacement', () => {
    for (const q of allQs('Probability', 'replacement', 'Medium')) {
        assert.match(q.clue, /without replacement|not put back/);
    }
});

// ---------- Statistics: scatter ----------
function pearsonR(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    return sxy / Math.sqrt(sxx * syy);
}
// Thresholds from the spec: strong >= 0.8, moderate 0.5-0.8, weak < 0.5 (none below 0.2).
function classify(r) {
    const a = Math.abs(r);
    return a >= 0.8 ? 'strong' : a >= 0.5 ? 'moderate' : a >= 0.2 ? 'weak' : 'none';
}
const parsePts = (clue) => [...clue.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(m => [Number(m[1]), Number(m[2])]);
function lsSSE(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
    const b = sxy / sxx, a = my - b * mx;
    return pts.reduce((s, [x, y]) => s + (y - (a + b * x)) ** 2, 0);
}

for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    test(`Statistics scatter (${difficulty}): every answer recomputes from the clue`, () => {
        const qs = allQs('Statistics', 'scatter', difficulty);
        assert.ok(qs.length >= COUNT, `only ${qs.length} questions generated`);
        for (const q of qs) {
            assert.ok(!/\bcorrelation\b|\br\s*=|coefficient/i.test(q.clue), `r mentioned: ${q.clue}`);
            if (difficulty === 'Easy') checkEasy(q);
            else if (difficulty === 'Medium') checkMedium(q);
            else checkHard(q);
        }
    });
}

function checkEasy(q) {
    const opts = optionText(q.clue);
    if (/Which is the (in)?dependent variable\?|Name the (in)?dependent variable\.|axis of a scatter plot\?/.test(q.clue)) {
        let x, y, m;
        if ((m = q.clue.match(/the effect of (.*?) on (.*?)\. Which/))) [x, y] = [m[1], m[2]];
        else if ((m = q.clue.match(/plots (.*?) against (.*?) on a scatter plot/))) [y, x] = [m[1], m[2]];
        else if ((m = q.clue.match(/how (.*?) changes with (.*?)\. Which/))) [y, x] = [m[1], m[2]];
        assert.ok(m, `unparsed variable question: ${q.clue}`);
        const wantX = /independent variable|horizontal axis/.test(q.clue);
        assert.equal(answerWord(q), (wantX ? x : y).toLowerCase(), `wrong variable: ${q.clue}`);
        assert.ok(!/siblings|shoe size/.test(q.clue), `no cause and effect in: ${q.clue}`);
        return;
    }
    if (q.diagram) {
        const r = pearsonR(q.diagram.pts), label = classify(r), dir = r > 0 ? 'positive' : 'negative';
        assert.equal(opts[q.answer], `${label[0].toUpperCase()}${label.slice(1)} ${dir}`, `association wrong: ${JSON.stringify(q.diagram.pts)}`);
        assert.ok(q.diagram.essential, 'the plot carries the question');
        const same = Object.values(opts).filter(o => o.endsWith(dir));
        assert.equal(same.length, 1, `two options in the same direction: ${q.clue}`);
        return;
    }
    const phrase = q.clue.match(/the points (.*?)\. Which best/)[1];
    let expected;
    if (/show no pattern/.test(phrase)) expected = 'No association';
    else {
        const dir = /^rise/.test(phrase) ? 'positive' : 'negative';
        const strength = /very close/.test(phrase) ? 'Strong' : /some spread/.test(phrase) ? 'Moderate' : 'Weak';
        expected = `${strength} ${dir}`;
    }
    assert.equal(opts[q.answer], expected, `association wrong: ${q.clue}`);
}

function checkMedium(q) {
    if (/line of best fit/.test(q.clue)) {
        const m = q.clue.match(/y = (-?\d+)x \+ (\d+)\$/);
        const [a, b] = q.clue.match(/ranged from \$(\d+)\$ to \$(\d+)\$/).slice(1).map(Number);
        const p = Number(q.clue.match(/when \$x = (\d+)\$/)[1]);
        const slope = Number(m[1]), c = Number(m[2]);
        const y = slope * p + c;
        const kind = p >= a && p <= b ? 'interpolation' : 'extrapolation';
        assert.equal(q.answer, `y = ${y}; ${kind}`, `prediction wrong: ${q.clue}`);
        return;
    }
    const pts = parsePts(q.clue);
    const r = pearsonR(pts);
    const label = classify(r);
    const dir = r > 0 ? 'positive' : 'negative';
    assert.notEqual(label, 'none', `Medium data has no association: ${q.clue}`);
    assert.equal(q.answer, `${label[0].toUpperCase()}${label.slice(1)} ${dir}`, `association wrong: ${q.clue}`);
    assert.ok(q.diagram && q.diagram.type === 'scatter', 'Medium association question has no scatter diagram');
    assert.deepEqual(q.diagram.pts, pts, 'diagram points differ from the clue table');
}

function checkHard(q) {
    if (/Is this prediction reliable|judge how reliable/.test(q.clue)) {
        const [a, b] = q.clue.match(/between \$(\d+)\$ and \$(\d+)\$|ranged from \$(\d+)\$ to \$(\d+)\$/).slice(1).filter(Boolean).map(Number);
        const p = Number(q.clue.match(/when \$x = (\d+)\$/)[1]);
        const inside = p >= a && p <= b;
        const prefix = inside ? 'More reliable: interpolation' : 'Less reliable: extrapolation';
        assert.ok(q.answer.startsWith(prefix), `reliability wrong (p=${p}, ${a}..${b}): ${q.answer}`);
        return;
    }
    if (/Identify the outlier/.test(q.clue)) {
        const pts = parsePts(q.clue);
        const sse = pts.map((_, k) => lsSSE(pts.filter((_, j) => j !== k)));
        const best = sse.indexOf(Math.min(...sse));
        const others = sse.filter((_, k) => k !== best);
        assert.ok(sse[best] * 4 <= Math.min(...others), `no clear outlier: ${q.clue}`);
        assert.equal(q.answer, `(${pts[best][0]}, ${pts[best][1]})`, `outlier wrong: ${q.clue}`);
        return;
    }
    // Choose the description.
    const pts = parsePts(q.clue);
    const xs = pts.map(p => p[0]);
    const consecutive = xs.every((x, i) => x === i + 1);
    let expected;
    if (consecutive && pts.length >= 3) {
        const d2 = pts.slice(2).map((p, i) => p[1] - 2 * pts[i + 1][1] + pts[i][1]);
        // Linear data give zero second differences only when noise-free; curved data
        // (y = x^2 + c) always have second difference 2.
        if (d2.every(v => v === 2)) expected = 'Non-linear, positive';
    }
    if (!expected) {
        const r = pearsonR(pts);
        const label = classify(r);
        assert.notEqual(label, 'none', `no association: ${q.clue}`);
        expected = `${label[0].toUpperCase()}${label.slice(1)}, ${r > 0 ? 'positive' : 'negative'}, linear`;
    }
    const opts = optionText(q.clue);
    assert.equal(opts[q.answer], expected, `description wrong: ${q.clue}`);
    assert.ok(q.diagram && q.diagram.type === 'scatter', 'Hard description question has no scatter diagram');
}
