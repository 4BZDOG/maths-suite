// =============================================================
// test/topics/exam-datasets.test.mjs — exam-style data-set variants
// (generators/exam/datasets.js). Every answer is recomputed from the diagram
// data and the clue text; the generator's own answer is never trusted.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions as generateRaw } from '../../generators/mathsQuestionGen.js';
import { cueClues, cueView } from '../_helpers.mjs';
// Clue text is read through cueView (cue markup is presentation only).
const generateMathsQuestions = (opts) => cueClues(generateRaw(opts));
import { EXAM_OPS } from '../../generators/exam/datasets.js';
import { mulberry32 } from '../../generators/genUtils.js';
import { VALID_DIAGRAMS } from '../_helpers.mjs';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 150;
const close = (a, b, tol = 1e-9) => Math.abs(Number(a) - Number(b)) <= tol;

// ── independent recomputation helpers ────────────────────────────────────────
const medianOf = (s) => { const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
// Quartiles as the generator defines them: medians of the two halves, median excluded when n is odd.
function fiveNumber(s) {
    const n = s.length, h = Math.floor(n / 2);
    return { min: s[0], q1: medianOf(s.slice(0, h)), med: medianOf(s), q3: medianOf(s.slice(n - h)), max: s[n - 1] };
}
function modeOf(s) {
    const c = {};
    for (const v of s) c[v] = (c[v] || 0) + 1;
    const top = Math.max(...Object.values(c));
    const modes = Object.keys(c).filter(k => c[k] === top).map(Number);
    return { mode: modes.length === 1 && top > 1 ? modes[0] : null, top };
}
// Decode a stem-leaf-b2b diagram back into the two groups of scores.
function decodeB2B(d) {
    const L = [], R = [];
    for (const r of d.rows) {
        assert.ok(Array.isArray(r.left) && Array.isArray(r.right), 'leaf arrays present');
        for (const x of r.left) { assert.ok(x >= 0 && x <= 9, 'leaf is a digit'); L.push(r.stem * 10 + x); }
        for (const x of r.right) { assert.ok(x >= 0 && x <= 9, 'leaf is a digit'); R.push(r.stem * 10 + x); }
        // leaves are ascending, so the smallest sits next to the stem
        assert.deepEqual([...r.left].sort((a, b) => a - b), r.left, 'left leaves ascending');
        assert.deepEqual([...r.right].sort((a, b) => a - b), r.right, 'right leaves ascending');
    }
    const asc = (a, b) => a - b;
    return { A: d.leftTitle, B: d.rightTitle, L: L.sort(asc), R: R.sort(asc) };
}
function groupOf(g, name) {
    if (name === g.A) return g.L;
    if (name === g.B) return g.R;
    throw new Error(`unknown group "${name}"`);
}
const plotOf = (d, name) => {
    const p = d.plots.find(x => x.label === name);
    assert.ok(p, `plot for "${name}" exists`);
    return p;
};
function assertPlotOrder(p) {
    assert.ok(p.min <= p.q1 && p.q1 <= p.med && p.med <= p.q3 && p.q3 <= p.max, `five-number order ${JSON.stringify(p)}`);
}
// Statement truth from the drawn plots (used to check the Hard "Which statement is true?").
function evalStatement(text, d) {
    let m = text.match(/^The scores for (?:the )?(.+?) have a (higher|greater) (median|IQR|range) than (?:the )?(.+?)\.$/);
    if (m) {
        const [, X, , what, Y] = m;
        const val = (p) => (what === 'median' ? p.med : what === 'IQR' ? p.q3 - p.q1 : p.max - p.min);
        return val(plotOf(d, X)) > val(plotOf(d, Y));
    }
    m = text.match(/^The scores for (?:the )?(.+?) are (positively|negatively) skewed\.$/);
    if (m) {
        const p = plotOf(d, m[1]);
        const sk = (p.q3 - p.med) - (p.med - p.q1);
        return m[2] === 'positively' ? sk > 0 : sk < 0;
    }
    return undefined;
}

// Every number, operator and "=" in a worked line sits inside $…$, so the printed key
// never shows bare maths (e.g. "Q_1 = 39" as plain text).
function assertWorkedWrapped(worked, ctx) {
    // Group names such as "Year 10" or "Class 8A" are words, not maths, so they are removed first.
    const outside = String(worked).replace(/\$[^$]*\$/g, '').replace(/\b(Class \d+[AB]|Year \d+)\b/g, '');
    assert.doesNotMatch(outside, /[0-9]/, `digit outside $…$ in worked line "${worked}" (${ctx})`);
    assert.doesNotMatch(outside, /[=×÷+≈]|\\times|\\div|\\approx/, `operator outside $…$ in worked line "${worked}" (${ctx})`);
}

// Generate directly through the module's fn for every seed and difficulty.
function sweep(key, diff, seeds = SEEDS) {
    const out = [];
    for (let s = 1; s <= seeds; s++) {
        const q = EXAM_OPS.Statistics[key].fn(mulberry32(s), diff, { stage: 'Stage 5' });
        if (q) {
            assert.ok(q.worked, `seed${s} ${diff}: worked line`);
            assertWorkedWrapped(q.worked, `seed${s} ${diff} "${q.clue}"`);
            out.push({ seed: s, q });
        }
    }
    return out;
}

// ── compare-data ─────────────────────────────────────────────────────────────
test('compare-data is an exclusive Statistics op', () => {
    assert.equal(EXAM_OPS.Statistics['compare-data'].exclusive, true);
});

test('compare-data Easy: counts, extremes and modes recompute from the back-to-back plot', () => {
    let checked = 0;
    for (const { seed, q } of sweep('compare-data', 'Easy')) {
        assert.equal(q.diagram.type, 'stem-leaf-b2b', `seed${seed}: diagram type`);
        assert.ok(VALID_DIAGRAMS.has(q.diagram.type), 'diagram type is registered');
        const g = decodeB2B(q.diagram);
        const ctx = `seed${seed} "${q.clue}"`;
        let m;
        if ((m = q.clue.match(/How many more scores (?:are there|were recorded) for (?:the )?(.+?) than for (?:the )?(.+?)\?/))) {
            const diff = groupOf(g, m[1]).length - groupOf(g, m[2]).length;
            assert.ok(diff > 0, `${ctx}: first named group is the larger`);
            assert.equal(Number(q.answer), diff, ctx);
        } else if ((m = q.clue.match(/(?:highest|largest) score for (?:the )?(.+?)[?.]/))) {
            assert.equal(Number(q.answer), Math.max(...groupOf(g, m[1])), ctx);
        } else if ((m = q.clue.match(/(?:lowest|smallest) score for (?:the )?(.+?)[?.]/))) {
            assert.equal(Number(q.answer), Math.min(...groupOf(g, m[1])), ctx);
        } else if ((m = q.clue.match(/(?:mode for|most common score for) (?:the )?(.+?)[?.]/))) {
            const { mode } = modeOf(groupOf(g, m[1]));
            assert.ok(mode !== null, `${ctx}: mode unique`);
            assert.equal(Number(q.answer), mode, ctx);
        } else {
            assert.fail(`${ctx}: unparsed Easy clue`);
        }
        checked++;
    }
    assert.ok(checked >= 100, `only ${checked} Easy answers checked`);
});

test('compare-data Medium: median, range, IQR and higher median recompute', () => {
    let checked = 0;
    for (const { seed, q } of sweep('compare-data', 'Medium')) {
        const ctx = `seed${seed} "${q.clue}"`;
        let m;
        if (q.diagram.type === 'stem-leaf-b2b') {
            const g = decodeB2B(q.diagram);
            if ((m = q.clue.match(/median score for (?:the )?(.+?)[?.]/))) {
                assert.ok(close(Number(q.answer), medianOf(groupOf(g, m[1]))), ctx);
            } else if ((m = q.clue.match(/range of the scores for (?:the )?(.+?)[?.]/))) {
                const s = groupOf(g, m[1]);
                assert.ok(close(Number(q.answer), s[s.length - 1] - s[0]), ctx);
            } else assert.fail(`${ctx}: unparsed Medium b2b clue`);
        } else {
            assert.equal(q.diagram.type, 'box-plots', ctx);
            const d = q.diagram;
            d.plots.forEach(assertPlotOrder);
            if ((m = q.clue.match(/IQR\)? for (?:the )?(.+?)\./))) {
                const p = plotOf(d, m[1]);
                assert.ok(close(Number(q.answer), p.q3 - p.q1), ctx);
            } else if ((m = q.clue.match(/Which of the two has the higher median/))) {
                const [a, b] = d.plots;
                const hi = a.med > b.med ? a.label : b.label;
                assert.notEqual(a.med, b.med, `${ctx}: medians differ`);
                assert.equal(q.answer, hi, ctx);
            } else assert.fail(`${ctx}: unparsed Medium box-plot clue`);
        }
        checked++;
    }
    assert.ok(checked >= 100, `only ${checked} Medium answers checked`);
});

test('compare-data Hard: spread (range and IQR agree), outlier and the true statement recompute', () => {
    const seen = { spread: 0, outlier: 0, statement: 0 };
    for (const { seed, q } of sweep('compare-data', 'Hard', 120)) {
        const ctx = `seed${seed} "${q.clue}"`;
        if (q.diagram.type === 'stem-leaf-b2b' && /greater spread|more spread out/.test(q.clue)) {
            const g = decodeB2B(q.diagram);
            const a = { range: g.L.at(-1) - g.L[0], iqr: fiveNumber(g.L).q3 - fiveNumber(g.L).q1 };
            const b = { range: g.R.at(-1) - g.R[0], iqr: fiveNumber(g.R).q3 - fiveNumber(g.R).q1 };
            const w = a.range > b.range ? g.A : g.B;
            assert.ok((a.range > b.range) === (a.iqr > b.iqr), `${ctx}: range and IQR agree`);
            assert.equal(q.answer, w, ctx);
            const wv = w === g.A ? a : b;
            assert.match(q.answerDisplay, new RegExp(`range ${wv.range}, IQR ${wv.iqr}\\)`), ctx);
            seen.spread++;
        } else if (q.diagram.type === 'stem-leaf-b2b') {
            const m = q.clue.match(/scores for (?:the )?([^.$]+?) include one outlier/);
            assert.ok(m, `${ctx}: outlier group named`);
            const g = decodeB2B(q.diagram);
            const s = groupOf(g, m[1]);
            const f = fiveNumber(s), iqr = f.q3 - f.q1;
            const lo = f.q1 - 1.5 * iqr, hi = f.q3 + 1.5 * iqr;
            const out = s.filter(v => v < lo || v > hi);
            assert.equal(out.length, 1, `${ctx}: exactly one outlier (${out})`);
            assert.equal(Number(q.answer), out[0], ctx);
            seen.outlier++;
        } else {
            assert.equal(q.diagram.type, 'box-plots', ctx);
            const d = q.diagram;
            d.plots.forEach(assertPlotOrder);
            for (const p of d.plots) {
                const sk = (p.q3 - p.med) - (p.med - p.q1), wh = (p.max - p.med) - (p.med - p.min);
                assert.ok(sk !== 0 && Math.sign(sk) === Math.sign(wh), `${ctx}: skew unambiguous`);
            }
            const opts = [...q.clue.matchAll(/^\(([A-D])\) (.+)$/gm)];
            assert.equal(opts.length, 4, `${ctx}: four options`);
            const truths = opts.filter(o => evalStatement(o[2], d) === true).map(o => o[1]);
            const known = opts.every(o => evalStatement(o[2], d) !== undefined);
            assert.ok(known, `${ctx}: every option parsed`);
            assert.deepEqual(truths, [q.answer], `${ctx}: exactly the keyed option is true`);
            seen.statement++;
        }
    }
    assert.ok(seen.spread >= 10 && seen.outlier >= 10 && seen.statement >= 10, `coverage ${JSON.stringify(seen)}`);
});

test('compare-data reaches the page through generateMathsQuestions at every difficulty', () => {
    for (const difficulty of DIFFS) {
        let total = 0;
        for (let seed = 1; seed <= 10; seed++) {
            const qs = generateMathsQuestions({
                subTopic: 'Statistics', subOpsFilter: { Statistics: ['compare-data'] },
                difficulty, count: 12, seed, stage: 'Stage 5', includePath: true,
            });
            total += qs.length;
            for (const q of qs) assert.ok(q.clue && q.answer, `${difficulty}/seed${seed}: empty clue or answer`);
        }
        assert.ok(total >= 60, `${difficulty}: only ${total} compare-data questions generated`);
    }
});

// ── mean-median variant (Hard) ───────────────────────────────────────────────
test('mean-median change variant: Hard only; joins and leaves recompute', () => {
    const entry = EXAM_OPS.Statistics['mean-median'];
    assert.equal(entry.exclusive, false);
    assert.equal(entry.fn(mulberry32(1), 'Easy', {}), null);
    assert.equal(entry.fn(mulberry32(1), 'Medium', {}), null);
    let joins = 0, leaves = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const q = entry.fn(mulberry32(seed), 'Hard', {});
        if (!q) continue;
        assertWorkedWrapped(q.worked, `seed${seed} "${q.clue}"`);
        let m = q.clue.match(/(?:class|group) of (\d+) children has a mean mass of (\d+) kg\. (\d+) (?:new |more )children join[^.]*?becomes (\d+) kg/);
        if (m) {
            const [n, m1, k, m2] = m.slice(1).map(Number);
            const expected = ((n + k) * m2 - n * m1) / k;
            assert.ok(close(Number(q.answer), expected, 0.05), `seed${seed}: ${q.answer} vs ${expected} | ${q.clue}`);
            assert.ok(Math.abs(expected * 10 - Math.round(expected * 10)) < 1e-9, 'exact or 1 d.p.');
            // Realistic masses: children 15–45 kg, for the old mean, the new mean and the new children.
            for (const v of [m1, m2, expected]) assert.ok(v >= 15 && v <= 45, `seed${seed}: ${v} kg is a child's mass | ${q.clue}`);
            joins++;
            continue;
        }
        m = q.clue.match(/(?:group|students) of (\d+) students has a mean score of (\d+) marks\. One student who scored (\d+) marks leaves|mean score of (\d+) students is (\d+) marks\. A student who scored (\d+) marks leaves/);
        assert.ok(m, `seed${seed}: unparsed "${q.clue}"`);
        const nums = m.slice(1).filter(x => x !== undefined).map(Number);
        const [n, mean, L] = nums;
        const expected = Math.round(((n * mean - L) / (n - 1)) * 10) / 10;
        assert.ok(close(Number(q.answer), expected, 1e-9), `seed${seed}: ${q.answer} vs ${expected} | ${q.clue}`);
        // Test marks stay in 0–100.
        for (const v of [mean, L, expected]) assert.ok(v >= 0 && v <= 100, `seed${seed}: ${v} marks | ${q.clue}`);
        leaves++;
    }
    assert.ok(joins >= 20 && leaves >= 20, `joins ${joins}, leaves ${leaves}`);
});

// ── stem-leaf variant (Medium / Hard, even number of scores) ─────────────────
test('stem-leaf even-count variant: median (average of the two middle scores) and mode recompute', () => {
    const entry = EXAM_OPS.Statistics['stem-leaf'];
    assert.equal(entry.fn(mulberry32(1), 'Easy', {}), null);
    let med = 0, hard = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 120; seed++) {
            const q = entry.fn(mulberry32(seed), diff, {});
            if (!q) continue;
            assertWorkedWrapped(q.worked, `seed${seed} ${diff} "${q.clue}"`);
            assert.equal(q.diagram.type, 'stem-leaf');
            const vals = [];
            let prev = -1;
            for (const r of q.diagram.rows) {
                assert.ok(r.stem > prev, 'stems ascending'); prev = r.stem;
                assert.deepEqual([...r.leaves].sort((a, b) => a - b), r.leaves, 'leaves ascending');
                for (const l of r.leaves) vals.push(r.stem * 10 + l);
            }
            const n = Number(q.clue.match(/shows (\d+)|shows (\d+) scores/)?.[1] || q.clue.match(/shows (\d+)/)?.[1]);
            assert.equal(vals.length, n, `seed${seed}: ${vals.length} scores vs clue ${n}`);
            assert.equal(n % 2, 0, 'even number of scores');
            const sorted = vals.sort((a, b) => a - b);
            const expectedMed = medianOf(sorted);
            if (diff === 'Medium') {
                assert.ok(close(Number(q.answer), expectedMed), `seed${seed}: ${q.answer} vs ${expectedMed}`);
                med++;
            } else {
                const { mode } = modeOf(sorted);
                assert.ok(mode !== null, 'mode unique');
                assert.ok(/(?:difference between|far apart are) the \*mode\* and the \*median\*/.test(cueView(q.clue)), `seed${seed}: Hard wording`);
                assert.ok(close(Number(q.answer), Math.abs(mode - expectedMed)), `seed${seed}: ${q.answer} vs ${mode} and ${expectedMed}`);
                hard++;
            }
        }
    }
    assert.ok(med >= 30 && hard >= 30, `medium ${med}, hard ${hard}`);
});

test('compare-data Hard: the working only contrasts two shapes that differ', () => {
    const seen = { same: 0, different: 0 };
    for (const { seed, q } of sweep('compare-data', 'Hard', 600)) {
        const m = q.worked.match(/are (positively|negatively) skewed while .* are (positively|negatively) skewed\./);
        if (m) {
            assert.notEqual(m[1], m[2], `seed${seed}: "${q.worked}"`);
            seen.different++;
        } else if (/skewed\.$/.test(q.worked) && /the scores for both /.test(q.worked)) seen.same++;
        else assert.doesNotMatch(q.worked, /IQRs are .*skewed/, `seed${seed}: unrecognised wording "${q.worked}"`);
    }
    assert.ok(seen.same >= 10 && seen.different >= 10, `coverage ${JSON.stringify(seen)}`);
});
