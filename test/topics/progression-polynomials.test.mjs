// =============================================================
// test/topics/progression-polynomials.test.mjs
//
// Polynomials (Stage 5 Path): degree, remainder theorem, factor theorem.
// Easy / Hard use different question kinds (see difficulty-progression.test.mjs
// for the rule), so for every sub-op below this file
//   1. recomputes each answer independently from the polynomial, divisor or
//      factor written in the clue (never from the generator's own helpers),
//   2. checks each question carries a one-line `worked` solution, and
//   3. asserts Easy and Hard share no clue shapes (digits replaced by #).
// Medium keeps the standard cubic skill and is covered by stage5-path-topics.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, approxEqual, checkStructure } from '../_helpers.mjs';

const SEEDS = 150;
const COUNT = 6;
const shapeOf = (c) => c.replace(/\d+(\.\d+)?/g, '#');

function collect(op, diff, seeds = SEEDS) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        const qs = genStage5({ topic: 'Polynomials', difficulty: diff, count: COUNT, seed,
            subOpsFilter: { Polynomials: [op] } });
        for (const q of qs) {
            checkStructure(q, `Polynomials/${op}/${diff}/seed${seed}`, assert);
            assert.ok(q.worked && !/\n/.test(q.worked), `${op}/${diff}/seed${seed}: worked line missing or multi-line for "${q.clue}"`);
            if (/^-?\d+$/.test(String(q.answer))) {
                assert.ok(q.worked.includes(String(q.answer)), `${op}/${diff}/seed${seed}: worked "${q.worked}" lacks answer ${q.answer}`);
            }
            out.push({ q, seed });
        }
    }
    assert.ok(out.length > 100, `Polynomials/${op}/${diff}: only ${out.length} questions`);
    return out;
}

// Expanded polynomial text ("2x^3 - x^2 + 5", "-x + 2", "x^2") → { power: coef }.
function parsePoly(s) {
    const t = String(s).replace(/\s+/g, '');
    const out = {};
    for (const term of t.match(/[+-]?[^+-]+/g)) {
        const m = term.match(/^([+-]?)(\d*)(x(?:\^(\d+))?)?$/);
        assert.ok(m && (m[2] !== '' || m[3]), `unparsed term "${term}" in "${s}"`);
        const sign = m[1] === '-' ? -1 : 1;
        const mag = m[2] === '' ? 1 : Number(m[2]);
        const pow = m[3] ? (m[4] ? Number(m[4]) : 1) : 0;
        out[pow] = (out[pow] || 0) + sign * mag;
    }
    return out;
}
const degOf = (p) => Math.max(0, ...Object.keys(p).filter(k => p[k] !== 0).map(Number));
const lcOf = (p) => p[degOf(p)] ?? 0;
const constOf = (p) => p[0] ?? 0;
const evalP = (p, x) => Object.entries(p).reduce((acc, [k, c]) => acc + c * x ** Number(k), 0);
function mulP(p, q) {
    const out = {};
    for (const [i, a] of Object.entries(p)) for (const [j, b] of Object.entries(q)) {
        const k = Number(i) + Number(j);
        out[k] = (out[k] || 0) + a * b;
    }
    return out;
}
// Divisor / factor "(x - a)" or "(x + n)" → a.
const rootOf = (sign, n) => (sign === '-' ? Number(n) : -Number(n));

// ------------------------------------------------------------------
// 1. Degree: Easy reads one feature; Hard works through a product
// ------------------------------------------------------------------
test('Polynomials degree Easy: degree / leading coefficient / constant term of an expanded polynomial', () => {
    let checked = 0;
    for (const { q, seed } of collect('degree', 'Easy')) {
        const p = parsePoly(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
        let exp;
        if (/\*degree\*/.test(q.clue)) exp = degOf(p);
        else if (/\*leading coefficient\*/.test(q.clue)) exp = lcOf(p);
        else if (/\*constant term\*/.test(q.clue)) exp = constOf(p);
        else assert.fail(`Easy degree: unknown ask in "${q.clue}"`);
        assert.equal(Number(q.answer), exp, `seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    assert.ok(checked > 100);
});

test('Polynomials degree Hard: expanded products and P(x)Q(x) are recomputed', () => {
    const kinds = new Set();
    let checked = 0;
    for (const { q, seed } of collect('degree', 'Hard')) {
        let product;
        if (/Q\(x\)/.test(q.clue)) {
            const m = q.clue.match(/P\(x\) = ([^$]+)\$ and \$Q\(x\) = ([^$]+)\$/);
            assert.ok(m, `seed${seed}: unparsed P, Q in "${q.clue}"`);
            const P = parsePoly(m[1]), Q = parsePoly(m[2]);
            product = mulP(P, Q);
            assert.equal(degOf(product), degOf(P) + degOf(Q), `seed${seed}: deg(PQ) identity`);
            kinds.add('pq');
        } else {
            const m = q.clue.match(/\$\(([^()]+)\)\(([^()]+)\)\$/);
            assert.ok(m, `seed${seed}: unparsed product "${q.clue}"`);
            product = mulP(parsePoly(m[1]), parsePoly(m[2]));
            kinds.add('expand');
        }
        let exp;
        if (/\*leading coefficient\*/.test(q.clue)) exp = lcOf(product);
        else if (/\*constant term\*/.test(q.clue)) exp = constOf(product);
        else if (/\*degree\*/.test(q.clue)) exp = degOf(product);
        else assert.fail(`Hard degree: unknown ask in "${q.clue}"`);
        assert.equal(Number(q.answer), exp, `seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    assert.deepEqual([...kinds].sort(), ['expand', 'pq']);
    assert.ok(checked > 100);
});

// ------------------------------------------------------------------
// 2. Remainder: Easy substitutes into a monic quadratic; Hard solves for k
//    or divides by (2x ∓ 1)
// ------------------------------------------------------------------
test('Polynomials remainder Easy: monic quadratic divided by (x ∓ a) with small a', () => {
    let checked = 0;
    for (const { q, seed } of collect('remainder', 'Easy')) {
        const dm = q.clue.match(/divided by \$\(x ([+-]) (\d+)\)\$/);
        assert.ok(dm, `seed${seed}: unparsed divisor in "${q.clue}"`);
        const a = rootOf(dm[1], dm[2]);
        const p = parsePoly(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
        assert.equal(Number(q.answer), evalP(p, a), `seed${seed}: ${q.clue} → ${q.answer}`);
        checked++;
    }
    assert.ok(checked > 100);
});

test('Polynomials remainder Hard: unknown k from a given remainder, and division by (2x ∓ 1)', () => {
    const kinds = new Set();
    let checked = 0;
    for (const { q, seed } of collect('remainder', 'Hard')) {
        if (/kx/.test(q.clue)) {
            kinds.add('find-k');
            const m = q.clue.match(/P\(x\) = x\^3 ([+-]) (\d*)x\^2 \+ kx ([+-]) (\d+)\$/);
            const dm = q.clue.match(/\$\(x ([+-]) (\d+)\)\$/);
            const R = Number(q.clue.match(/\$(-?\d+)\$/)[1]);
            assert.ok(m && dm, `seed${seed}: unparsed "${q.clue}"`);
            const b = (m[1] === '-' ? -1 : 1) * Number(m[2] || 1);
            const d = (m[3] === '-' ? -1 : 1) * Number(m[4]);
            const a = rootOf(dm[1], dm[2]);
            const K = (R - (a ** 3 + b * a * a + d)) / a;
            assert.equal(Number(q.answer), K, `seed${seed}: ${q.clue} → ${q.answer}`);
        } else {
            kinds.add('half-divisor');
            const dm = q.clue.match(/\$\(2x ([+-]) 1\)\$/);
            const pm = q.clue.match(/P\(x\) = ([^$]+)\$/);
            assert.ok(dm && pm, `seed${seed}: unparsed "${q.clue}"`);
            const root = (dm[1] === '-' ? 1 : -1) / 2;     // (2x - 1) has root 1/2; (2x + 1) has -1/2
            const value = evalP(parsePoly(pm[1]), root);
            assert.ok(approxEqual(Number(q.answer), value, 1e-9), `seed${seed}: ${q.clue} → ${q.answer} (P(${root})=${value})`);
        }
        checked++;
    }
    assert.deepEqual([...kinds].sort(), ['find-k', 'half-divisor']);
    assert.ok(checked > 100);
});

// ------------------------------------------------------------------
// 3. Factor theorem: Easy yes/no test with a monic quadratic; Hard finds k,
//    or every linear factor of a cubic with integer roots
// ------------------------------------------------------------------
test('Polynomials factor-theorem Easy: Yes/No from P(a) = 0 for a monic quadratic', () => {
    let yes = 0, no = 0;
    for (const { q, seed } of collect('factor-theorem', 'Easy')) {
        const dm = q.clue.match(/\$\(x ([+-]) (\d+)\)\$/);
        assert.ok(dm, `seed${seed}: unparsed divisor in "${q.clue}"`);
        const a = rootOf(dm[1], dm[2]);
        const p = parsePoly(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
        const exp = evalP(p, a) === 0 ? 'Yes' : 'No';
        assert.equal(q.answer, exp, `seed${seed}: ${q.clue} (P(${a})=${evalP(p, a)})`);
        if (exp === 'Yes') yes++; else no++;
    }
    assert.ok(yes > 20 && no > 20, `Yes ${yes} / No ${no}: both answers should occur`);
});

test('Polynomials factor-theorem Hard: k so that (x - a) is a factor, and all linear factors', () => {
    const kinds = new Set();
    let checked = 0;
    for (const { q, seed } of collect('factor-theorem', 'Hard')) {
        if (/\+ k\$/.test(q.clue)) {
            kinds.add('find-k');
            const m = q.clue.match(/P\(x\) = x\^3 ([+-]) (\d*)x\^2 ([+-]) (\d*)x \+ k\$/);
            const dm = q.clue.match(/\$\(x ([+-]) (\d+)\)\$/);
            assert.ok(m && dm, `seed${seed}: unparsed "${q.clue}"`);
            const b = (m[1] === '-' ? -1 : 1) * Number(m[2] || 1);
            const c = (m[3] === '-' ? -1 : 1) * Number(m[4] || 1);
            const a = rootOf(dm[1], dm[2]);
            // P(a) = a³ + b·a² + c·a + k = 0
            assert.equal(Number(q.answer), 0 - (a ** 3 + b * a * a + c * a), `seed${seed}: ${q.clue} → ${q.answer}`);
        } else {
            kinds.add('all-linear');
            const p = parsePoly(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
            const roots = [];
            for (let r = -10; r <= 10; r++) if (r !== 0 && evalP(p, r) === 0) roots.push(r);
            assert.equal(roots.length, 3, `seed${seed}: expected three integer roots for "${q.clue}"`);
            const exp = roots.map(r => (r < 0 ? `(x + ${-r})` : `(x - ${r})`)).join('');
            assert.equal(q.answer, exp, `seed${seed}: ${q.clue}`);
        }
        checked++;
    }
    assert.deepEqual([...kinds].sort(), ['all-linear', 'find-k']);
    assert.ok(checked > 100);
});

// ------------------------------------------------------------------
// 4. Easy and Hard share no clue shapes, and each has at least 4 shapes
// ------------------------------------------------------------------
test('Polynomials: Easy and Hard use disjoint clue shapes for every sub-op', () => {
    for (const op of ['degree', 'remainder', 'factor-theorem']) {
        const shapes = {};
        for (const diff of ['Easy', 'Hard']) {
            shapes[diff] = new Set(collect(op, diff, 60).map(({ q }) => shapeOf(q.clue)));
            assert.ok(shapes[diff].size >= 4, `${op}/${diff}: only ${shapes[diff].size} clue shapes`);
        }
        const shared = [...shapes.Easy].filter(s => shapes.Hard.has(s));
        assert.deepEqual(shared, [], `${op}: Easy and Hard share shapes e.g. ${shared[0]}`);
    }
});
