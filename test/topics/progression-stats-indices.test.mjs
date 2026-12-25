// =============================================================
// test/topics/progression-stats-indices.test.mjs — Easy / Medium / Hard
// progression for Statistics (box-plot, stem-leaf), Indices (primes,
// hcf-lcm, indices-multiply) and Data Classification and Visualisation
// (dot-plot-read).
//
// For every sub-op below:
//   1. Easy and Hard share no clue shape (digits replaced by #), and each
//      of them has at least 4 distinct shapes;
//   2. every answer is RECOMPUTED here from the numbers in the clue text or
//      from the plotted data (never from the generator's helpers), for each
//      branch of the generator;
//   3. every branch of the generator is actually exercised across the seeds.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, checkStructure, approxEqual, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS as STATISTICS } from '../../generators/exam/statistics.js';

// Questions read from a drawing are worked out again in spread-pictures.test.mjs.
keepVariantsOf('Statistics', STATISTICS);

const SEEDS = 200;
const COUNT = 6;
const shapeOf = (c) => c.replace(/\d+(\.\d+)?/g, '#');

function collect(topic, op, diff) {
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = genStage5({ topic, difficulty: diff, count: COUNT, seed, subOpsFilter: { [topic]: [op] } });
        for (const q of qs) { checkStructure(q, `${topic}/${op}/${diff}/seed${seed}`, assert); out.push(q); }
    }
    assert.ok(out.length > 300, `${topic}/${op}/${diff}: only ${out.length} questions`);
    return out;
}

// number helpers (independent of the generator)
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const lcm = (a, b) => (a / gcd(a, b)) * b;
const numsIn = (s) => [...s.matchAll(/\$(\d+)\$/g)].map(m => Number(m[1]));
const divisors = (n) => { const out = []; for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d); return out; };
const isPrimeN = (n) => n >= 2 && divisors(n).length === 2;
const primesOf = (n) => divisors(n).filter(isPrimeN);
const modeOf = (vals) => {
    const c = new Map();
    for (const v of vals) c.set(v, (c.get(v) || 0) + 1);
    const mx = Math.max(...c.values());
    const ms = [...c].filter(([, k]) => k === mx).map(([v]) => v);
    return ms.length === 1 ? ms[0] : null;
};
const expandCounts = (counts) => {
    const vals = [];
    for (const [v, k] of Object.entries(counts)) for (let i = 0; i < k; i++) vals.push(Number(v));
    return vals.sort((a, b) => a - b);
};
const stemVals = (g) => g.rows.flatMap(r => r.leaves.map(l => r.stem * 10 + l)).sort((a, b) => a - b);

// ------------------------------------------------------------------
// Statistics / box-plot
// ------------------------------------------------------------------
function checkBox(q, diff) {
    const c = q.clue, a = Number(q.answer), L = `box-plot ${diff}: ${c}`;
    if (q.diagram) {
        const g = q.diagram;
        assert.equal(g.type, 'box-plot', L);
        assert.ok(g.min < g.q1 && g.q1 < g.med && g.med < g.q3 && g.q3 < g.max, `${L}: not ordered`);
        const iqr = g.q3 - g.q1;
        if (/interquartile range/.test(c)) { assert.equal(a, iqr, L); return 'IQR'; }
        if (/\*?median\*?/.test(c)) { assert.equal(a, g.med, L); return 'median'; }
        if (/\*?range\*?/.test(c)) { assert.equal(a, g.max - g.min, L); return 'range'; }
        if (/upper quartile/.test(c)) { assert.equal(a, g.q3, L); return 'Q3'; }
        if (/lower quartile/.test(c)) { assert.equal(a, g.q1, L); return 'Q1'; }
        if (/upper outlier fence/.test(c)) { assert.equal(a, g.q3 + 1.5 * iqr, L); return 'fence-upper-plot'; }
        if (/lower outlier fence/.test(c)) { assert.equal(a, g.q1 - 1.5 * iqr, L); return 'fence-lower-plot'; }
        assert.fail(`${L}: unrecognised plot question`);
    }
    const q1 = Number(c.match(/Q_1 = (\d+)\$/)[1]);
    let m = c.match(/is \$(-?\d+)\$ an \*outlier\*/);
    if (m) {
        const q3 = Number(c.match(/Q_3 = (\d+)\$/)[1]), iqr = q3 - q1, v = Number(m[1]);
        const isOut = v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr;
        assert.equal(q.answer, isOut ? 'Yes' : 'No', L);
        return 'outlier';
    }
    m = c.match(/upper outlier fence is \$(\d+)\$/);
    if (m) {
        // reverse: fence U = Q3 + 1.5 (Q3 - Q1) must hold for the answered Q3
        const U = Number(m[1]);
        assert.ok(approxEqual(U, a + 1.5 * (a - q1)), `${L}: fence does not match Q3 = ${a}`);
        return 'reverse';
    }
    if (/Find the \*?upper\*? outlier fence/.test(c)) {
        const q3 = Number(c.match(/Q_3 = (\d+)\$/)[1]);
        assert.equal(a, q3 + 1.5 * (q3 - q1), L);
        return 'fence-upper';
    }
    if (/Find the \*?lower\*? outlier fence/.test(c)) {
        const q3 = Number(c.match(/Q_3 = (\d+)\$/)[1]);
        assert.equal(a, q1 - 1.5 * (q3 - q1), L);
        return 'fence-lower';
    }
    assert.fail(`${L}: unrecognised question`);
}

// ------------------------------------------------------------------
// Statistics / stem-leaf
// ------------------------------------------------------------------
function checkStem(q, diff) {
    const c = q.clue, a = Number(q.answer), L = `stem-leaf ${diff}: ${c}`;
    assert.equal(q.diagram.type, 'stem-leaf', L);
    const vals = stemVals(q.diagram), n = vals.length;
    const half = (v) => (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2);
    let m = c.match(/How many of the values are in the \$(\d+)\$s\?/);
    if (m) { assert.equal(a, vals.filter(v => Math.floor(v / 10) * 10 === Number(m[1])).length, L); return 'count'; }
    if (/\*smallest\* value/.test(c)) { assert.equal(a, vals[0], L); return 'min'; }
    if (/\*largest\* value/.test(c)) { assert.equal(a, vals[n - 1], L); return 'max'; }
    m = c.match(/What percentage of the values are at least \$(\d+)\$\?/);
    if (m) { assert.equal(a, 100 * vals.filter(v => v >= Number(m[1])).length / n, L); return 'percent'; }
    m = c.match(/Work out the \*data range\* of the values that are at least \$(\d+)\$/);
    if (m) {
        const sub = vals.filter(v => v >= Number(m[1]));
        assert.ok(sub.length >= 2, L);
        assert.equal(a, sub[sub.length - 1] - sub[0], L);
        return 'rangeAtLeast';
    }
    m = c.match(/How many of the values are at least \$(\d+)\$, and what is the \*median\* of these\?/);
    if (m) {
        const sub = vals.filter(v => v >= Number(m[1]));
        assert.ok(sub.length >= 3, L);
        assert.deepEqual(String(q.answer).split(', ').map(Number), [sub.length, half(sub)], L);
        return 'atLeastMedian';
    }
    if (/(?:difference between|far apart are) the \*mode\* and the \*median\*/.test(c)) {
        const mo = modeOf(vals);
        assert.notEqual(mo, null, `${L}: mode not unique`);
        // an even count of scores has a median that is the average of the two middle values
        const med = n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2;
        assert.equal(a, Math.abs(mo - med), L);
        return 'modeMedian';
    }
    if (/Find the \*median\*\./.test(c)) {
        const med = n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2;
        assert.equal(a, med, L);
        return 'median';
    }
    if (/Find the \*data range\*\./.test(c)) { assert.equal(a, vals[n - 1] - vals[0], L); return 'range'; }
    if (/Find the \*mode\*\./.test(c)) {
        const mo = modeOf(vals);
        assert.notEqual(mo, null, `${L}: mode not unique`);
        assert.equal(a, mo, L);
        return 'mode';
    }
    assert.fail(`${L}: unrecognised question`);
}

// ------------------------------------------------------------------
// Indices / primes
// ------------------------------------------------------------------
function checkPrimes(q, diff) {
    const c = q.clue, a = q.answer, L = `primes ${diff}: ${c}`;
    if (/^Is \$\d+\$ a/.test(c)) {
        const n = numsIn(c)[0];
        assert.equal(a, isPrimeN(n) ? 'prime' : 'composite', L);
        return 'classify';
    }
    if (/smallest prime/.test(c)) {
        const n = numsIn(c)[0];
        assert.equal(Number(a), primesOf(n)[0], L);
        return 'smallest';
    }
    if (/(?:Express|Write) \$|^What are the prime factors of \$/.test(c)) {
        const n = numsIn(c)[0];
        let product = 1;
        for (const tok of String(a).split('×')) {
            const [p, e = '1'] = tok.split('^');
            assert.ok(isPrimeN(Number(p)), `${L}: ${p} is not prime`);
            product *= Number(p) ** Number(e);
        }
        assert.equal(product, n, L);
        return 'index';
    }
    if (/\*factors\*|total number of factors|different positive whole numbers/.test(c)) {
        const n = numsIn(c)[0];
        assert.equal(Number(a), divisors(n).length, L);
        return 'factors';
    }
    if (/distinct|different prime numbers/.test(c)) {
        const n = numsIn(c)[0];
        assert.equal(Number(a), primesOf(n).reduce((s, p) => s + p, 0), L);
        return 'distinctSum';
    }
    assert.fail(`${L}: unrecognised question`);
}

// ------------------------------------------------------------------
// Indices / hcf-lcm
// ------------------------------------------------------------------
function checkHcf(q) {
    const c = q.clue, a = Number(q.answer), n = numsIn(c), L = `hcf-lcm: ${c}`;
    // Widened for the reworded questions ("largest number that divides…", "smallest number that is a multiple of…").
    const isHcf = /highest common factor|^What is the HCF of|largest (?:whole )?number (?:that )?(?:divides|is a factor)/;
    const isLcm = /lowest common multiple|^Work out the LCM of|smallest (?:positive )?number (?:that is a multiple of|that both)/;
    if (isHcf.test(c) && n.length === 2) {
        assert.equal(a, gcd(n[0], n[1]), L);
        return 'hcf2';
    }
    if (isLcm.test(c) && n.length === 2) {
        assert.equal(a, lcm(n[0], n[1]), L);
        return 'lcm2';
    }
    if (isHcf.test(c) && n.length === 3) {
        assert.equal(a, gcd(gcd(n[0], n[1]), n[2]), L);
        return 'hcf3';
    }
    if (isLcm.test(c) && n.length === 3) {
        assert.equal(a, lcm(lcm(n[0], n[1]), n[2]), L);
        return 'lcm3';
    }
    if (/every \$/.test(c)) {
        assert.equal(a, lcm(n[0], n[1]), L);
        return 'bus';
    }
    if (/identical (?:packs|kits)/.test(c)) {
        assert.equal(a, gcd(n[0], n[1]), L);
        return 'packs';
    }
    if (/unknown number/.test(c)) {
        // reverse: HCF(a, x) = H and LCM(a, x) = L must hold for the answered x
        const [known, H, Lc] = n;
        assert.equal(gcd(known, a), H, L);
        assert.equal(lcm(known, a), Lc, L);
        return 'reverse';
    }
    assert.fail(`${L}: unrecognised question`);
}

// ------------------------------------------------------------------
// Indices / indices-multiply
// ------------------------------------------------------------------
function checkIndexMul(q, diff) {
    const c = q.clue, raw = String(q.answer), a = Number(raw), L = `indices-multiply ${diff}: ${c}`;
    // Index-form answer (products above 1000): 5^{3} × 5^{2} → 5^5, the powers must share a base and add.
    if (/leaving your answer (?:\*|\{\{constraint:)?in index form/.test(c) && /^\d+\^\d+$/.test(raw)) {
        const span = c.match(/\$([^$]*)\$/)[1];
        const powers = [...span.matchAll(/(\d+)\^\{(\d+)\}/g)].map(x => [Number(x[1]), Number(x[2])]);
        const base = powers[0][0];
        assert.ok(powers.every(([b]) => b === base), L);
        assert.equal(Number(raw.split('^')[0]), base, L);
        assert.equal(Number(raw.split('^')[1]), powers.reduce((t, [, e]) => t + e, 0), L);
        return 'index-form';
    }
    let m = c.match(/\$(\d+)\^\{(\d+)\} \\times (\d+)\^\{(\d+)\}\$/);
    if (m && /writing your answer as a power/.test(c)) {
        assert.equal(Number(m[1]), Number(m[3]), L);
        assert.equal(raw, `${m[1]}^${Number(m[2]) + Number(m[4])}`, L);
        return 'simplify';
    }
    m = c.match(/\$(\d+)\^\{\?\} \\times (\d+)\^\{(\d+)\} = (\d+)\^\{(\d+)\}\$/);
    if (m) {
        const base = Number(m[1]);
        assert.equal(Number(m[2]), base, L);
        assert.equal(Number(m[4]), base, L);
        assert.equal(base ** a * base ** Number(m[3]), base ** Number(m[5]), L);
        return 'missing';
    }
    m = c.match(/\$(\d+)\^\{(\d+)\} \\times (\d+)\^\{(\d+)\}\$ cm/);
    if (m) {
        assert.equal(Number(m[1]), Number(m[3]), L);
        const area = Number(m[1]) ** Number(m[2]) * Number(m[3]) ** Number(m[4]);
        assert.equal(a * a, area, L);
        return 'square';
    }
    m = c.match(/\$(\d+)\^\{(\d+)\} \\times (\d+)\^\{(\d+)\}\$/);
    if (m && !/\\times \d+ \\times/.test(c)) {
        assert.equal(Number(m[1]), Number(m[3]), L);
        assert.equal(a, Number(m[1]) ** (Number(m[2]) + Number(m[4])), L);
        return 'product';
    }
    const span = c.match(/\$([^$]*\\times[^$]*)\$/);
    assert.ok(span, `${L}: no expression`);
    // evaluate the product term by term: plain coefficients and powers b^{k}
    const terms = span[1].split('\\times').map(s => s.trim());
    let value = 1;
    for (const t of terms) {
        const pw = t.match(/^(\d+)\^\{(\d+)\}$/);
        value *= pw ? Number(pw[1]) ** Number(pw[2]) : Number(t);
    }
    assert.equal(a, value, L);
    return 'coef';
}

// ------------------------------------------------------------------
// Data Classification and Visualisation / dot-plot-read
// ------------------------------------------------------------------
function checkDot(q, diff) {
    const c = q.clue, a = Number(q.answer), L = `dot-plot ${diff}: ${c}`;
    assert.equal(q.diagram.type, 'dot-plot', L);
    const vals = expandCounts(q.diagram.counts), n = vals.length;
    const cnt = (v) => vals.filter(x => x === v).length;
    if (/shown in total/.test(c)) { assert.equal(a, n, L); return 'total'; }
    if (/What is the range\?/.test(c)) { assert.equal(a, vals[n - 1] - vals[0], L); return 'range'; }
    let m = c.match(/equal to \$(-?\d+)\$/);
    if (m) { assert.equal(a, cnt(Number(m[1])), L); return 'count'; }
    m = c.match(/\*greater than\* \$(-?\d+)\$/);
    if (m) { assert.equal(a, vals.filter(x => x > Number(m[1])).length, L); return 'more'; }
    if (/What is the mode\?/.test(c)) {
        const mo = modeOf(vals);
        assert.notEqual(mo, null, L);
        assert.equal(a, mo, L);
        return 'mode';
    }
    if (/\*largest\* value/.test(c)) { assert.equal(a, vals[n - 1], L); return 'max'; }
    if (/\*mean\*/.test(c)) {
        assert.match(q.answer, /^\d+\.\d$/, `${L}: not to 1 d.p.`);
        const sum = vals.reduce((s, x) => s + x, 0);
        assert.ok(Math.abs(a - sum / n) <= 0.05 + 1e-9, `${L}: mean ${sum / n}`);
        return 'mean';
    }
    if (/\*sum\*/.test(c)) { assert.equal(a, vals.reduce((s, x) => s + x, 0), L); return 'sum'; }
    m = c.match(/have the value \$(-?\d+)\$ than have the value \$(-?\d+)\$/);
    if (m) {
        assert.equal(a, cnt(Number(m[1])) - cnt(Number(m[2])), L);
        assert.ok(a > 0, `${L}: non-positive gap`);
        return 'diff';
    }
    assert.fail(`${L}: unrecognised question`);
}

// ------------------------------------------------------------------
// Shared driver: shape separation + recomputation + branch coverage
// ------------------------------------------------------------------
function progression({ topic, op, check, expected }) {
    const shapesBy = {};
    for (const diff of ['Easy', 'Medium', 'Hard']) {
        const shapes = new Set();
        const labels = new Set();
        for (const q of collect(topic, op, diff)) {
            shapes.add(shapeOf(q.clue));
            labels.add(check(q, diff));
        }
        shapesBy[diff] = shapes;
        for (const want of expected[diff]) {
            assert.ok(labels.has(want), `${topic} / ${op} / ${diff}: branch "${want}" never generated`);
        }
    }
    for (const diff of ['Easy', 'Hard']) {
        assert.ok(shapesBy[diff].size >= 4, `${op} / ${diff}: only ${shapesBy[diff].size} distinct shapes`);
    }
    const shared = [...shapesBy.Easy].filter(s => shapesBy.Hard.has(s));
    assert.deepEqual(shared, [], `${op}: Easy and Hard share ${shared.length} clue shape(s): ${shared.slice(0, 3).join(' || ')}`);
}

const STATS = 'Statistics';
const INDICES = 'Indices';
const DATA = 'Data Classification and Visualisation';

test('Statistics / box-plot: Easy reads the plot, Medium adds a step, Hard adds a further step', () => {
    progression({
        topic: STATS, op: 'box-plot',
        check: checkBox,
        expected: {
            Easy: ['median', 'range', 'Q3', 'Q1'],
            Medium: ['IQR', 'fence-upper', 'fence-lower'],
            Hard: ['fence-upper-plot', 'fence-lower-plot', 'outlier', 'reverse'],
        },
    });
});

test('Statistics / stem-leaf: Easy one read-off, Medium standard summary, Hard filtered or combined step', () => {
    progression({
        topic: STATS, op: 'stem-leaf',
        check: checkStem,
        expected: {
            Easy: ['count', 'min', 'max'],
            Medium: ['median', 'range', 'mode'],
            Hard: ['atLeastMedian', 'rangeAtLeast', 'modeMedian', 'percent'],
        },
    });
});

test('Indices / primes: Easy classify or smallest factor, Medium index form, Hard factor count or distinct-prime sum', () => {
    progression({
        topic: INDICES, op: 'primes',
        check: checkPrimes,
        expected: {
            Easy: ['classify', 'smallest'],
            Medium: ['index'],
            Hard: ['factors', 'distinctSum'],
        },
    });
});

test('Indices / hcf-lcm: Hard uses three numbers, worked contexts and a reverse problem', () => {
    progression({
        topic: INDICES, op: 'hcf-lcm',
        check: (q) => checkHcf(q),
        expected: {
            Easy: ['hcf2', 'lcm2'],
            Medium: ['hcf2', 'lcm2'],
            Hard: ['hcf3', 'lcm3', 'bus', 'packs', 'reverse'],
        },
    });
});

test('Indices / indices-multiply: Hard needs a missing index, combined coefficients, or the square root of a power', () => {
    progression({
        topic: INDICES, op: 'indices-multiply',
        check: checkIndexMul,
        expected: {
            Easy: ['product'],
            Medium: ['simplify'],
            Hard: ['missing', 'coef', 'square'],
        },
    });
});

test('Data Classification and Visualisation / dot-plot-read: Easy reads, Medium standard, Hard calculates', () => {
    progression({
        topic: DATA, op: 'dot-plot-read',
        check: checkDot,
        expected: {
            Easy: ['total', 'count', 'max'],
            Medium: ['mode', 'range', 'more', 'diff'],
            Hard: ['mean', 'sum'],
        },
    });
});
