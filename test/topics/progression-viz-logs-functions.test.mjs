// =============================================================
// test/topics/progression-viz-logs-functions.test.mjs
//
// Difficulty progression for the sub-ops rebuilt so Easy / Medium / Hard
// differ in kind (see difficulty-progression.test.mjs for the rule):
//   Data Classification: data-type, tally, graph-choice (answers: data-viz.test.mjs)
//   Logarithms: laws
//   Functions: evaluate, domain-range, hyperbola, circle
//
// For each new branch this file recomputes the answer independently from
// the numbers in the clue, and checks
// that Easy and Hard share no clue shape (digits wildcarded, as the audit does).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, approxEqual, checkStructure } from '../_helpers.mjs';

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
