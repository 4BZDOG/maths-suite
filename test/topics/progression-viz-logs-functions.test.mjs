// =============================================================
// test/topics/progression-viz-logs-functions.test.mjs
//
// Difficulty progression for the sub-ops rebuilt so Easy / Medium / Hard
// differ in kind (see difficulty-progression.test.mjs for the rule):
//   Data Classification: data-type, tally, graph-choice
//   Logarithms: laws
//   Functions: evaluate, domain-range, hyperbola, circle
//
// For each new branch this file recomputes the answer independently from
// the numbers in the clue (or from the drawn table, for tally), and checks
// that Easy and Hard share no clue shape (digits wildcarded, as the audit does).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, approxEqual, checkStructure, answerWord } from '../_helpers.mjs';

const SEEDS = 120;
const shapeOf = (c) => c.replace(/\d+(\.\d+)?/g, '#');

function collect(fn, topic, op, diff, seeds = SEEDS, count = 6) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        const qs = fn({ topic, difficulty: diff, count, seed, subOpsFilter: { [topic]: [op] } });
        for (const q of qs) { checkStructure(q, `${topic}/${op}/${diff}/seed${seed}`, assert); out.push({ q, seed }); }
    }
    assert.ok(out.length > 60, `${topic}/${op}/${diff}: only ${out.length} questions`);
    return out;
}

// Every (topic, op) changed here: which generator to use, and the question count it must produce.
const CHANGED = [
    ['Data Classification and Visualisation', 'data-type', gen],
    ['Data Classification and Visualisation', 'tally', gen],
    ['Data Classification and Visualisation', 'graph-choice', gen],
    ['Logarithms', 'laws', genStage5],
    ['Functions', 'evaluate', genStage5],
    ['Functions', 'domain-range', genStage5],
    ['Functions', 'hyperbola', genStage5],
    ['Functions', 'circle', genStage5],
];

// ---- shape separation and variety, every changed op -------------------
test('Progression: Easy and Hard share no clue shapes, and each has at least 4', () => {
    for (const [topic, op, fn] of CHANGED) {
        const shapes = {};
        for (const diff of ['Easy', 'Hard']) {
            shapes[diff] = new Set(collect(fn, topic, op, diff, 80).map(({ q }) => shapeOf(q.clue)));
            assert.ok(shapes[diff].size >= 4, `${op}/${diff}: only ${shapes[diff].size} shapes`);
        }
        const shared = [...shapes.Easy].filter(s => shapes.Hard.has(s));
        assert.equal(shared.length, 0, `${op}: Easy and Hard share shapes, e.g. ${shared[0]}`);
    }
});

// ---- helpers for recomputation -----------------------------------------
// evaluate a displayed linear/quadratic string (e.g. "2x + 3", "x^2 - 4x") at x
function evalAt(expr, x) {
    const e = String(expr).replace(/\s/g, '').replace(/\^/g, '**')
        .replace(/(\d)x/g, '$1*x').replace(/x/g, `(${x})`);
    return Function(`return (${e});`)();
}
// exact log_b(m) for integer powers of b
function intLog(m, b) {
    let k = 0, v = 1;
    while (v < m) { v *= b; k++; }
    assert.equal(v, m, `${m} is not a power of ${b}`);
    return k;
}
const sgnVal = (s) => (s === '-' ? -1 : 1);

// ---- Data Classification ----------------------------------------------
const CATEGORICAL = ['eye colour', 'brand of a car', 'favourite sport', 'postcode', 'type of pet',
    'jersey number', 'colour of a student', 'make of a family'];
const NUMERICAL_ANY = ['siblings', 'mass of a parcel', 'goals scored', 'time taken', 'height of a plant'];
const DISCRETE = ['number of siblings', 'number of goals', 'number of books', 'number of pets'];
const CONTINUOUS = ['mass of a parcel', 'time taken', 'height of a plant', 'temperature of a room'];
const keyOf = (clue, keys) => keys.find(k => clue.includes(k));

test('data-type: Easy and Medium classify categorical vs numerical; Hard discrete vs continuous', () => {
    let checked = 0;
    for (const diff of ['Easy', 'Medium']) {
        for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'data-type', diff)) {
            const k = keyOf(q.clue, [...CATEGORICAL, ...NUMERICAL_ANY]);
            assert.ok(k, `${diff}/seed${seed}: unknown item in ${q.clue}`);
            const want = CATEGORICAL.includes(k) ? 'categorical' : 'numerical';
            assert.equal(answerWord(q), want, `${diff}/seed${seed}: ${q.clue}`);
            checked++;
        }
    }
    for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'data-type', 'Hard')) {
        // Hard is two steps: categorical, or numerical and then discrete or continuous.
        const k = keyOf(q.clue, [...CATEGORICAL, ...DISCRETE, ...CONTINUOUS]);
        assert.ok(k, `Hard/seed${seed}: unknown item in ${q.clue}`);
        const want = CATEGORICAL.includes(k) ? 'categorical' : DISCRETE.includes(k) ? 'discrete' : 'continuous';
        assert.equal(answerWord(q), want, `Hard/seed${seed}: ${q.clue}`);
        checked++;
    }
    assert.ok(checked > 200, `only ${checked} data-type questions verified`);
});

test('tally: Easy reads one row; Medium combines two rows; Hard finds a hidden tally from the total', () => {
    let checked = 0;
    for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'tally', 'Easy')) {
        const rows = q.diagram.rows;
        const row = rows.find(r => new RegExp(`\\b${r[0]}\\b`).test(q.clue));
        assert.ok(row, `Easy/seed${seed}: no row named in ${q.clue}`);
        assert.equal(Number(q.answer), row[1].tally, `Easy/seed${seed}: ${q.clue}`);
        checked++;
    }
    for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'tally', 'Medium')) {
        // Category names are plain text in the clue now; take them in the order the clue names them.
        const names = q.diagram.rows.map(r => r[0]).filter(nm => new RegExp(`\\b${nm}\\b`).test(q.clue))
            .sort((x, y) => q.clue.indexOf(x) - q.clue.indexOf(y));
        assert.equal(names.length, 2, `Medium/seed${seed}: ${q.clue}`);
        const val = (nm) => q.diagram.rows.find(r => r[0] === nm)[1].tally;
        const [a, b] = [val(names[0]), val(names[1])];
        const want = /total|combined/.test(q.clue) ? a + b : a - b;
        assert.ok(want >= 1 || /total|combined/.test(q.clue), `Medium/seed${seed}: non-positive difference`);
        assert.equal(Number(q.answer), want, `Medium/seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'tally', 'Hard')) {
        const total = Number(q.clue.match(/(?:shows|had) \$(\d+)\$ responses/)?.[1]);
        assert.ok(Number.isFinite(total), `Hard/seed${seed}: no total in ${q.clue}`);
        const hidden = q.diagram.rows.filter(r => r.some(c => c && c.q));
        assert.equal(hidden.length, 1, `Hard/seed${seed}: one hidden tally expected`);
        const known = q.diagram.rows.reduce((s, r) => s + (r[1] && r[1].tally != null ? r[1].tally : 0), 0);
        assert.equal(Number(q.answer), total - known, `Hard/seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} tally questions verified`);
});

test('graph-choice: Easy names the graph for a familiar purpose; Hard matches the multiple-choice option to the purpose', () => {
    const EASY = [
        ['favourite colours', 'column graph'], ['number of pets owned', 'column graph'],
        ['temperature changes over a day', 'line graph'], ['plant’s height measured each week', 'line graph'],
        ['percentage of students in each house team', 'sector (pie) graph'], ['share of a budget', 'sector (pie) graph'],
    ];
    // Hard is two steps: first decide what kind of data it is, then choose the display.
    const HARD = [
        ['masses of $40$ parcels', 'histogram'], ['siblings each of $30$ students', 'column graph'],
        ['share of $200$ votes', 'sector (pie) graph'], ['temperature, recorded every hour', 'line graph'],
        ['times, in seconds, of $12$ runners', 'dot plot'], ['books sold in each of five genres', 'column graph'],
    ];
    let checked = 0;
    for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'graph-choice', 'Easy')) {
        const hit = EASY.find(([p]) => q.clue.includes(p));
        assert.ok(hit, `Easy/seed${seed}: no purpose in ${q.clue}`);
        assert.equal(answerWord(q), hit[1], `Easy/seed${seed}: ${q.clue}`);
        checked++;
    }
    for (const { q, seed } of collect(gen, 'Data Classification and Visualisation', 'graph-choice', 'Hard')) {
        const hit = HARD.find(([p]) => q.clue.includes(p));
        assert.ok(hit, `Hard/seed${seed}: no purpose in ${q.clue}`);
        const opts = Object.fromEntries([...q.clue.matchAll(/^\(([A-D])\) (.+)$/gm)].map(m => [m[1], m[2]]));
        assert.equal(Object.keys(opts).length, 4, `Hard/seed${seed}: four options expected`);
        assert.equal(opts[q.answer], hit[1], `Hard/seed${seed}: ${q.clue} → ${q.answer}`);
        assert.ok(new Set(Object.values(opts)).size === 4, `Hard/seed${seed}: duplicate options`);
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} graph-choice questions verified`);
});

// ---- Logarithms: laws ----------------------------------------------------
test('Logarithms laws: Easy sum of two logs; Hard power law and unknown argument', () => {
    let checked = 0;
    for (const { q, seed } of collect(genStage5, 'Logarithms', 'laws', 'Easy')) {
        const m = q.clue.match(/\\log_\{(\d+)\}\((\d+)\) \+ \\log_\{\d+\}\((\d+)\)/);
        assert.ok(m, `Easy/seed${seed}: ${q.clue}`);
        const b = +m[1];
        assert.equal(Number(q.answer), intLog(+m[2], b) + intLog(+m[3], b), `Easy/seed${seed}: ${q.clue}`);
        checked++;
    }
    for (const { q, seed } of collect(genStage5, 'Logarithms', 'laws', 'Hard')) {
        let m = q.clue.match(/(\d)\\log_\{(\d+)\}\((\d+)\) \+ \\log_\{\d+\}\((\d+)\)/);
        if (m) {
            const [c, b] = [+m[1], +m[2]];
            assert.equal(Number(q.answer), c * intLog(+m[3], b) + intLog(+m[4], b), `Hard power/seed${seed}: ${q.clue}`);
        } else {
            m = q.clue.match(/\\log_\{(\d+)\}\((\d+)\) \+ \\log_\{\d+\}\(x\) = (\d+)/);
            assert.ok(m, `Hard/seed${seed}: ${q.clue}`);
            const b = +m[1];
            // x = b^(K - log_b(m))
            assert.equal(Number(q.answer), b ** (+m[3] - intLog(+m[2], b)), `Hard unknown/seed${seed}: ${q.clue}`);
        }
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} log-law questions verified`);
});

// ---- Functions: evaluate ---------------------------------------------------
test('Functions evaluate: Easy linear substitution; Hard composite and inverse substitution', () => {
    let checked = 0;
    for (const { q, seed } of collect(genStage5, 'Functions', 'evaluate', 'Easy')) {
        const L = q.clue.match(/f\(x\) = ([^$]+)\$/)[1];
        const k = Number(q.clue.match(/f\((-?\d+)\)/)[1]);
        assert.equal(Number(q.answer), evalAt(L, k), `Easy/seed${seed}: ${q.clue}`);
        checked++;
    }
    for (const { q, seed } of collect(genStage5, 'Functions', 'evaluate', 'Hard')) {
        let m = q.clue.match(/f\(x\) = ([^$]+)\$ and \$g\(x\) = x\^2\$, (?:evaluate|find) \$f\(g\((-?\d+)\)\)\$/);
        if (m) {
            const k = Number(m[2]);
            assert.equal(Number(q.answer), evalAt(m[1], k * k), `Hard composite/seed${seed}: ${q.clue}`);
        } else {
            m = q.clue.match(/f\(x\) = ([^$]+)\$, find \$x\$ when \$f\(x\) = (-?\d+)\$|Given \$f\(x\) = ([^$]+)\$, solve \$f\(x\) = (-?\d+)\$/);
            assert.ok(m, `Hard/seed${seed}: ${q.clue}`);
            const L = m[1] || m[3], v = Number(m[2] || m[4]);
            assert.equal(evalAt(L, Number(q.answer)), v, `Hard inverse/seed${seed}: ${q.clue} → ${q.answer}`);
        }
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} evaluate questions verified`);
});

// ---- Functions: domain-range --------------------------------------------------
test('Functions domain-range: Easy excluded value; Hard range and domain with shifts and roots', () => {
    let checked = 0;
    for (const { q, seed } of collect(genStage5, 'Functions', 'domain-range', 'Easy')) {
        const m = q.clue.match(/\\dfrac\{1\}\{x ([+-]) (\d+)\}/);
        assert.ok(m, `Easy/seed${seed}: ${q.clue}`);
        assert.equal(q.answer, `x≠${-sgnVal(m[1]) * Number(m[2])}`, `Easy/seed${seed}: ${q.clue}`);
        checked++;
    }
    for (const { q, seed } of collect(genStage5, 'Functions', 'domain-range', 'Hard')) {
        let m;
        if ((m = q.clue.match(/State the \*range\* of \$f\(x\) = \\dfrac\{\d+\}\{x ([+-]) (\d+)\} ([+-]) (\d+)\$/))) {
            const k = sgnVal(m[3]) * Number(m[4]);
            assert.equal(q.answer, `y≠${k}`, `Hard range/seed${seed}: ${q.clue}`);
        } else if ((m = q.clue.match(/State the \*range\* of \$f\(x\) = \\sqrt\{x ([+-]) (\d+)\} ([+-]) (\d+)\$/))) {
            const k = sgnVal(m[3]) * Number(m[4]);
            assert.equal(q.answer, `y≥${k}`, `Hard root range/seed${seed}: ${q.clue}`);
        } else if ((m = q.clue.match(/State the \*domain\* of \$f\(x\) = \\sqrt\{x ([+-]) (\d+)\}\$/))) {
            assert.equal(q.answer, `x≥${-sgnVal(m[1]) * Number(m[2])}`, `Hard root domain/seed${seed}: ${q.clue}`);
        } else {
            m = q.clue.match(/\\dfrac\{1\}\{\\sqrt\{x ([+-]) (\d+)\}\}/);
            assert.ok(m, `Hard/seed${seed}: ${q.clue}`);
            assert.equal(q.answer, `x>${-sgnVal(m[1]) * Number(m[2])}`, `Hard root denominator/seed${seed}: ${q.clue}`);
        }
        checked++;
    }
    assert.ok(checked > 100, `only ${checked} domain-range questions verified`);
});

// ---- Functions: hyperbola -------------------------------------------------------
test('Functions hyperbola: Easy vertical asymptote; Hard unknown a from a point on the curve', () => {
    let checked = 0;
    for (const { q, seed } of collect(genStage5, 'Functions', 'hyperbola', 'Easy')) {
        const m = q.clue.match(/\\dfrac\{\d+\}\{x ([+-]) (\d+)\}\$/);
        assert.ok(m, `Easy/seed${seed}: ${q.clue}`);
        assert.equal(q.answer, `x=${-sgnVal(m[1]) * Number(m[2])}`, `Easy/seed${seed}: ${q.clue}`);
        checked++;
    }
    for (const { q, seed } of collect(genStage5, 'Functions', 'hyperbola', 'Hard')) {
        const m = q.clue.match(/\\dfrac\{a\}\{x ([+-]) (\d+)\} ([+-]) (\d+)\$/);
        const pt = q.clue.match(/\((-?\d+), (-?\d+)\)/);
        assert.ok(m && pt, `Hard/seed${seed}: ${q.clue}`);
        const h = -sgnVal(m[1]) * Number(m[2]), k = sgnVal(m[3]) * Number(m[4]);
        const x0 = Number(pt[1]), y0 = Number(pt[2]), a = Number(q.answer);
        assert.ok(approxEqual(a / (x0 - h) + k, y0), `Hard/seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} hyperbola questions verified`);
});

// ---- Functions: circle ----------------------------------------------------------
test('Functions circle: Easy centre / radius from (x-h)^2+(y-k)^2=r^2; Hard F and r^2', () => {
    let checked = 0;
    for (const { q, seed } of collect(genStage5, 'Functions', 'circle', 'Easy')) {
        const m = q.clue.match(/\(x ([+-]) (\d+)\)\^2 \+ \(y ([+-]) (\d+)\)\^2 = (\d+)/);
        assert.ok(m, `Easy/seed${seed}: ${q.clue}`);
        const h = -sgnVal(m[1]) * Number(m[2]), k = -sgnVal(m[3]) * Number(m[4]), R = Number(m[5]);
        if (/\*?centre\*?/.test(q.clue)) assert.equal(q.answer, `(${h},${k})`, `Easy centre/seed${seed}: ${q.clue}`);
        else assert.ok(approxEqual(Number(q.answer) ** 2, R), `Easy radius/seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    for (const { q, seed } of collect(genStage5, 'Functions', 'circle', 'Hard')) {
        const c = q.clue.match(/centre \$\((-?\d+), (-?\d+)\)\$/);
        assert.ok(c, `Hard/seed${seed}: ${q.clue}`);
        const h = Number(c[1]), k = Number(c[2]);
        const r = q.clue.match(/radius \$(\d+)\$/);
        if (r) {
            assert.equal(Number(q.answer), h * h + k * k - Number(r[1]) ** 2, `Hard F/seed${seed}: ${q.clue}`);
        } else {
            const p = q.clue.match(/\((-?\d+), (-?\d+)\)\$?\.?\s*(?:Find|What)/) || q.clue.match(/point \$\((-?\d+), (-?\d+)\)\$/);
            assert.ok(p, `Hard r^2/seed${seed}: ${q.clue}`);
            const px = Number(p[1]), py = Number(p[2]);
            assert.equal(Number(q.answer), (px - h) ** 2 + (py - k) ** 2, `Hard r^2/seed${seed}: ${q.clue}`);
        }
        checked++;
    }
    assert.ok(checked > 150, `only ${checked} circle questions verified`);
});
