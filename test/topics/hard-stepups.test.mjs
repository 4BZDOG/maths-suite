// =============================================================
// test/topics/hard-stepups.test.mjs — Hard differs in kind from Medium.
//
// For each of nine options, Hard questions are generated over several seeds
// and every answer is recomputed from the numbers in the clue. Each option
// also has one assertion that Hard asks a different kind of question from
// Medium (a reverse problem, a comparison, a second step, a search), so a
// Hard level that only uses bigger numbers fails here.
//
// Rounded answers must state their rounding in the clue, and the answer must
// keep the stated number of decimal places (trailing zeros included).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions as generateRaw } from '../../generators/mathsQuestionGen.js';
import { cueClues } from '../_helpers.mjs';
// Clue text is read through cueView (cue markup is presentation only).
const generateMathsQuestions = (opts) => cueClues(generateRaw(opts));

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MIN_CHECKED = 40;

function make(topic, key, difficulty, stage = 'Stage 5') {
    const out = [];
    const realError = console.error;
    console.error = () => {};
    try {
        for (const seed of SEEDS) {
            const qs = generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [key] },
                difficulty, count: 12, seed, stage, includePath: true });
            out.push(...qs);
        }
    } finally {
        console.error = realError;
    }
    return out;
}

const nums = (re, clue) => [...clue.matchAll(re)].map(m => Number(m[1]));
const cashes = (clue) => nums(/\\\$(\d+(?:\.\d+)?)\$/g, clue);
const pcts = (clue) => nums(/(\d+)\\%/g, clue);
const years = (clue) => nums(/\$(\d+)\$ years?/g, clue)[0];
const sdOf = (xs) => {
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
};
const PERIODS = { monthly: 12, quarterly: 4, 'half-yearly': 2 };

// ---- recomputers: return the expected value, or undefined if the clue is not recognised ----

function oneStep(clue) {
    let m;
    if ((m = clue.match(/\\square (\\times|\\div|\+|-) (\d+) = (-?\d+)/))) {
        const [k, rhs] = [Number(m[2]), Number(m[3])];
        if (m[1] === '\\times') return rhs / k;
        if (m[1] === '\\div') return rhs * k;
        if (m[1] === '+') return rhs - k;
        return rhs + k;
    }
    if ((m = clue.match(/\$([a-z]) \+ (\d+) = (-?\d+)\$/))) return Number(m[3]) - Number(m[2]);
    if ((m = clue.match(/\$-(\d+)([a-z]) = (-?\d+)\$/))) return Number(m[3]) / -Number(m[1]);
    if ((m = clue.match(/A number \$([a-z])\$ is multiplied by \$-(\d+)\$ to give \$(-?\d+)\$/))) return Number(m[3]) / -Number(m[2]);
    if ((m = clue.match(/\$(-?\d+) = -(\d+)([a-z])\$/))) return Number(m[1]) / -Number(m[2]);
    if ((m = clue.match(/\$(-?\d+) = \\dfrac\{([a-z])\}\{(-?\d+)\}\$/))) return Number(m[1]) * Number(m[3]);
    return undefined;
}

function solve(clue) {
    let m;
    // a(v + b) = cv ± d  (unknowns on both sides, bracket on the left)
    // (a coefficient of 1 is printed without its digit, so the digit is optional)
    // (a constant of 0 on the right is not printed: "a(v + b) = cv")
    if ((m = clue.match(/\$(\d+)\(([a-z]) \+ (\d+)\) = (\d*)\2(?: ([+-]) (\d+))?\$/))) {
        const a = Number(m[1]), ab = Number(m[3]), c = m[4] === '' ? 1 : Number(m[4]);
        const db = m[5] ? (m[5] === '+' ? 1 : -1) * Number(m[6]) : 0;
        return (db - a * ab) / (a - c);
    }
    // a(v + b) = c
    if ((m = clue.match(/\$(\d+)\(([a-z]) \+ (\d+)\) = (\d+)\$/))) {
        return Number(m[4]) / Number(m[1]) - Number(m[3]);
    }
    // (kv ± b) / a = c
    if ((m = clue.match(/\\dfrac\{(\d+)([a-z]) ([+-]) (\d+)\}\{(\d+)\} = (-?\d+)\$/))) {
        const k = Number(m[1]), b = (m[3] === '+' ? 1 : -1) * Number(m[4]);
        return (Number(m[5]) * Number(m[6]) - b) / k;
    }
    return undefined;
}

function compoundInterest(clue) {
    const c = cashes(clue), p = pcts(clue), t = years(clue);
    // exam-style variants (generators/exam/finance.js): whole years to exceed a target,
    // and the annual rate from the present and future values (1 d.p.)
    if (/whole number of years|whole years|complete years/.test(clue) && c.length >= 2 && p.length >= 1) {
        for (let n = 1; n < 60; n++) if (c[0] * Math.pow(1 + p[0] / 100, n) > c[1]) return n;
        return undefined;
    }
    if (/interest rate|rate per annum/.test(clue) && p.length === 0 && c.length === 2 && t !== undefined) {
        return Math.round((Math.pow(c[1] / c[0], 1 / t) - 1) * 1000) / 10;
    }
    if (c.length === 0 || p.length === 0 || t === undefined) return undefined;
    if (/principal|original|sum of money|lump sum/i.test(clue)) {
        return c[0] / Math.pow(1 + p[0] / 100, t);                       // P = A / (1 + r)^n
    }
    // comparison of two rates on the same principal: difference in the interest
    if (p.length < 2) return undefined;
    const P = c[0];
    return Math.abs(P * Math.pow(1 + p[0] / 100, t) - P * Math.pow(1 + p[1] / 100, t));
}

function compoundPeriod(clue) {
    const p = pcts(clue), c = cashes(clue), t = years(clue);
    const perWord = clue.match(/(monthly|quarterly|half-yearly)/);
    if (/compounding period/.test(clue)) {
        return p[0] / PERIODS[clue.match(/(quarterly|half-yearly)/)[1]];   // rate per period
    }
    if (/principal/.test(clue)) {
        const n = PERIODS[perWord[1]];
        return c[0] / Math.pow(1 + p[0] / (100 * n), n * t);
    }
    const all = [...clue.matchAll(/compounded (monthly|quarterly|half-yearly)/g)];
    const n = PERIODS[all[all.length - 1][1]];
    return c[0] * Math.pow(1 + p[0] / (100 * n), n * t) - c[0] * Math.pow(1 + p[0] / 100, t);
}

function depreciation(clue) {
    const c = cashes(clue), p = pcts(clue);
    if (/whole/.test(clue)) {
        const P1 = c[0], r = p[0], X = c[c.length - 1];
        for (let n = 1; n <= 20; n++) if (P1 * Math.pow(1 - r / 100, n) < X) return n;
        return undefined;
    }
    return c[0] / Math.pow(1 - p[0] / 100, years(clue));               // original value
}

function gst(clue) {
    const c = cashes(clue);
    if (/printer costs/.test(clue)) return (c[0] + c[1]) / 11;
    // a percentage off first (one item, or n items on their total), then 10% GST
    const off = clue.match(/(?:reduced by|discounted by|takes|after a) \$(\d+)\\%\$/);
    if (/GST/.test(clue) && off) {
        const n = Number((clue.match(/\$(\d+)\$ (?:identical )?items/) || [0, 1])[1]);
        const price = Number((clue.match(/\\\$(\d+)\$/) || [])[1]);
        return n * price * (1 - Number(off[1]) / 100) * 1.1;
    }
    if (/reduced by/.test(clue)) return (c[0] - c[1]) / 1.1;
    if (/of \$10\\%\$ GST|is \$10\\%\$ GST/.test(clue)) return 11 * c[0];
    return undefined;
}

function stdDev(clue) {
    const sets = [...clue.matchAll(/\$([\d, ]+)\$/g)].map(m => m[1].split(',').map(Number));
    if (/Set A/.test(clue)) return Math.abs(sdOf(sets[0]) - sdOf(sets[1]));
    if (/increased by/.test(clue)) return sdOf(sets[0]);
    if (/multiplied by/.test(clue)) return Number(clue.match(/multiplied by \$(\d+)\$/)[1]) * sdOf(sets[0]);
    if (/have a mean of/.test(clue)) {
        const v = clue.match(/five values \$([^$]+)\$/)[1].split(', '), known = v.filter(x => x !== 'x').map(Number), m = Number(clue.match(/mean of \$(\d+)\$/)[1]);
        return sdOf([...known, 5 * m - known.reduce((t, x) => t + x, 0)]);
    }
    return undefined;
}

function surfaceArea(clue) {
    const S = Number((clue.match(/\$([\d.]+)\$ cm²/) || [])[1]);
    if (Number.isNaN(S)) return undefined;
    const r = clue.match(/radius \$(\d+)\$ cm/);
    if (r) return S / (2 * Math.PI * Number(r[1])) - Number(r[1]);     // cylinder height
    const [l, w] = [...clue.matchAll(/\$(\d+)\$ cm(?!²)/g)].map(m => Number(m[1]));
    return (S - 2 * l * w) / (2 * (l + w));                            // prism height
}

function findSide(clue) {
    // angle in decimal degrees, or in degrees and minutes ($55$°$43$′, exam variants)
    const dm = clue.match(/\$(\d+)\$°\$(\d+)\$′/);
    const th = dm ? Number(dm[1]) + Number(dm[2]) / 60 : Number((clue.match(/angle of \$([\d.]+)\$°/) || [])[1]);
    const side = Number((clue.match(/\$(\d+)\$ (?:m|cm|mm|km)\b/) || [])[1]);
    const rad = th * Math.PI / 180;
    if (/\*area\*/.test(clue)) return 0.5 * side * side * Math.sin(rad) * Math.cos(rad);
    if (/opposite side/.test(clue)) return side / Math.sin(rad);
    if (/adjacent side/.test(clue)) return side / Math.cos(rad);
    if (/ladder/.test(clue)) return side * Math.cos(rad);   // exam: foot of a ladder at a degrees-minutes angle
    return undefined;
}

// Rounding rule: a decimal answer must state its rounding, and keep those decimal places.
function roundingError(q) {
    if (!/\./.test(String(q.answer))) return null;
    const dpM = q.clue.match(/(\d) (?:decimal places?|d\.p\.)/);
    const dp = dpM ? Number(dpM[1]) : /nearest cent/.test(q.clue) ? 2 : null;
    if (dp === null) return `decimal answer without a stated rounding: "${q.clue}"`;
    const got = String(q.answer).split('.')[1].length;
    if (got !== dp) return `answer "${q.answer}" should have ${dp} d.p.: "${q.clue}"`;
    return null;
}

// Recompute every Hard answer. `tol` is the allowed gap, covering rounding in the clue.
function verifyAll(label, qs, recompute, tol) {
    assert.ok(qs.length >= MIN_CHECKED, `${label}: only ${qs.length} Hard questions generated`);
    const bad = [];
    for (const q of qs) {
        const expected = recompute(q.clue);
        if (expected === undefined) { bad.push(`unrecognised clue: "${q.clue}"`); continue; }
        if (!(Math.abs(Number(q.answer) - expected) <= tol)) {
            bad.push(`answer ${q.answer} vs recomputed ${expected.toFixed(4)}: "${q.clue}"`);
        }
        const r = roundingError(q);
        if (r) bad.push(r);
    }
    assert.deepEqual(bad, [], `${label}: ${bad.length} problem(s)`);
}

const has = (qs, re) => qs.some(q => re.test(q.clue));
const none = (qs, re) => !qs.some(q => re.test(q.clue));
// Questions read from a drawing have their own test (equation-pictures.test.mjs).
const written = (qs) => qs.filter(q => !q.diagram);

// ---- Equations / one-step ------------------------------------------------
test('Equations one-step Hard: answers recompute, and the unknown is on the right or the coefficient is negative', () => {
    const hard = written(make('Equations', 'one-step', 'Hard'));
    verifyAll('one-step Hard', hard, oneStep, 1e-9);
    const medium = written(make('Equations', 'one-step', 'Medium'));
    assert.ok(has(hard, /\$-?\d+ = -?\d*[a-z]\$|\\dfrac\{[a-z]\}\{-\d+\}/), 'Hard one-step has an unknown on the right or a negative coefficient');
    assert.ok(none(medium, /\$-?\d+ = -?\d*[a-z]\$|\\dfrac\{[a-z]\}\{-\d+\}/), 'Medium one-step never does');
});

// ---- Algebra / solve ----------------------------------------------------
test('Algebra solve Hard: answers recompute; brackets on both sides and one algebraic fraction', () => {
    const hard = written(make('Algebra', 'solve', 'Hard'));
    verifyAll('solve Hard', hard, solve, 1e-9);
    const medium = written(make('Algebra', 'solve', 'Medium'));
    assert.ok(has(hard, /\(\w \+ \d+\) = \d*[a-z] [+-] \d+/), 'Hard has unknowns on both sides with a bracket');
    assert.ok(has(hard, /\\dfrac\{\d[a-z] [+-] \d+\}\{\d+\}/), 'Hard has one algebraic fraction');
    assert.ok(none(medium, /\(|\\dfrac/), 'Medium solve has no brackets or fractions');
});

// ---- Financial Maths / compound-interest ----------------------------------
test('Financial compound-interest Hard: recomputes principal and comparison answers, and asks for a principal or a comparison', () => {
    const hard = make('Financial Maths', 'compound-interest', 'Hard');
    verifyAll('compound-interest Hard', hard, compoundInterest, 0.011);
    const medium = make('Financial Maths', 'compound-interest', 'Medium');
    assert.ok(has(hard, /principal|original amount|sum of money/i), 'Hard asks for the principal');
    assert.ok(has(hard, /difference|how much more/i), 'Hard compares two rates');
    assert.ok(none(medium, /principal|sum of money|difference|how much more/i), 'Medium has neither');
});

// ---- Financial Maths / compound-period -----------------------------------
test('Financial compound-period Hard: recomputes principal and yearly-vs-periodic answers', () => {
    const hard = make('Financial Maths', 'compound-period', 'Hard');
    verifyAll('compound-period Hard', hard, compoundPeriod, 0.011);
    const medium = make('Financial Maths', 'compound-period', 'Medium');
    // The rate per period alone is one division: an Easy question, not a Hard one.
    assert.ok(none(hard, /per compounding period|each compounding period/), 'Hard does not ask for the rate per period alone');
    assert.ok(has(make('Financial Maths', 'compound-period', 'Easy'), /compounding period/), 'Easy asks for the rate per compounding period');
    assert.ok(has(hard, /principal/), 'Hard asks for the principal from a quarterly or monthly amount');
    assert.ok(has(hard, /yearly/) && has(hard, /rather than yearly|compounded yearly with/), 'Hard compares yearly with more frequent compounding');
    assert.ok(none(medium, /compounding period|principal|rather than yearly|compounded yearly with/), 'Medium is only the forward amount');
});

// ---- Financial Maths / depreciation --------------------------------------
test('Financial depreciation Hard: recomputes the original value and the first whole year below a threshold', () => {
    const hard = make('Financial Maths', 'depreciation', 'Hard');
    verifyAll('depreciation Hard', hard, depreciation, 0.011);
    const medium = make('Financial Maths', 'depreciation', 'Medium');
    assert.ok(has(hard, /original|purchase price|bought for/), 'Hard asks for the original value');
    assert.ok(has(hard, /whole/), 'Hard asks for the first whole year below a value');
    assert.ok(none(medium, /whole/), 'Medium never asks for a year threshold');
});

// ---- Financial Maths / gst -----------------------------------------------
test('Financial gst Hard: recomputes GST from a two-item total and the pre-GST price after a reduction', () => {
    const hard = make('Financial Maths', 'gst', 'Hard');
    verifyAll('gst Hard', hard, gst, 0.011);
    const medium = make('Financial Maths', 'gst', 'Medium');
    assert.ok(hard.every(q => /including/.test(q.clue)), 'every Hard GST clue says "including"');
    assert.ok(has(hard, /pre-GST/), 'Hard asks for a pre-GST price');
    assert.ok(has(hard, /printer costs/), 'Hard has a two-item GST total');
    assert.ok(has(hard, /reduced by/), 'Hard has a GST-inclusive reduction');
    assert.ok(none(medium, /printer costs|reduced by/), 'Medium is a single item');
});

// ---- Statistics / std-dev ------------------------------------------------
test('Statistics std-dev Hard: recomputes the spread difference and the unchanged spread after adding a constant', () => {
    const hard = make('Statistics', 'std-dev', 'Hard').filter(q => !q.diagram);   // drawings: spread-pictures.test.mjs
    verifyAll('std-dev Hard', hard, stdDev, 0.011);
    const medium = make('Statistics', 'std-dev', 'Medium').filter(q => !q.diagram);
    assert.ok(has(hard, /Set A/), 'Hard compares two data sets');
    assert.ok(has(hard, /increased by/), 'Hard adds a constant to every value');
    assert.ok(none(medium, /Set A|increased by/), 'Medium is one data set');
});

// ---- Geometry / surface-area ---------------------------------------------
// Exam-style surface-area variants (generators/exam/measurement.js) ask for a total surface
// area, not a missing height; they are verified in test/topics/exam-measurement-core.test.mjs
// and test/topics/exam-mensuration.test.mjs (open-pool paint and litres questions).
const EXAM_SA = /half-cylinder|isosceles|right-angled|no lid|open at the top|with no top|open cylindrical|cylindrical pool|litre/;
const heightOnly = (qs) => qs.filter(q => !EXAM_SA.test(q.clue));
test('Geometry surface-area Hard: recomputes missing heights from a given surface area', () => {
    const hard = make('Geometry', 'surface-area', 'Hard');
    verifyAll('surface-area Hard', heightOnly(hard), surfaceArea, 0.0501);
    const medium = make('Geometry', 'surface-area', 'Medium');
    assert.ok(heightOnly(hard).every(q => /height/.test(q.clue)), 'every Hard surface-area clue asks for a height');
    assert.ok(has(hard, /radius/), 'Hard includes a cylinder');
    assert.ok(none(heightOnly(medium), /height of|its height|the height/), 'Medium never asks for a height');
});

// ---- Trigonometry / find-side --------------------------------------------
test('Trigonometry find-side Hard: recomputes two-step areas and hypotenuses with the unknown as the denominator', () => {
    const hard = make('Trigonometry', 'find-side', 'Hard');
    verifyAll('find-side Hard', hard, findSide, 0.0501);
    const medium = make('Trigonometry', 'find-side', 'Medium');
    assert.ok(hard.every(q => /1 decimal place|1 d\.p\./.test(q.clue)), 'every Hard find-side clue states its rounding');
    assert.ok(has(hard, /\*area\*/), 'Hard asks for an area (two steps)');
    assert.ok(has(hard, /Find the \*hypotenuse\*/), 'Hard finds a hypotenuse as a quotient');
    assert.ok(none(medium, /area|1 decimal place/), 'Medium asks only for a side');
});
