// =============================================================
// test/topics/exam-expressions.test.mjs — verifies the exam-style Year 9 Path
// styles in generators/exam/expressions.js (y9-path-styles.md, sections 3A to 3C).
// Every answer is recomputed from the clue text: the maths is parsed back out and
// evaluated at several points, and each stated answer must make the clue true.
// The generator's own answer is never trusted. Multiple-choice items are checked
// by evaluating every option and requiring exactly the keyed one to match.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/expressions.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32 } from '../../generators/genUtils.js';

const SEEDS = 120;
const PTS = [1.7, -2.6, 0.9, 3.3, -1.4, 2.2];   // non-integers: never a zero denominator for integer factors

// ---- parsing helpers --------------------------------------------------
function spans(clue) {
    return [...clue.matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
}
// Balanced {...} group starting at pos (s[pos] === '{'); returns [content, indexAfter].
function readGroup(s, pos) {
    let depth = 0;
    for (let i = pos; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}') { depth--; if (depth === 0) return [s.slice(pos + 1, i), i + 1]; }
    }
    throw new Error(`unbalanced braces: ${s}`);
}
// LaTeX maths (fractions, \times, \div, ^, ², implicit products) → JavaScript.
function toJs(expr) {
    let s = expr.replace(/\\\$/g, '').replace(/\$/g, '').replace(/\\left|\\right/g, '').replace(/\\dfrac/g, '\\frac');
    const fi = s.indexOf('\\frac');
    if (fi >= 0) {
        const [num, j] = readGroup(s, fi + 5);
        const [den, k] = readGroup(s, j);
        return toJs(`${s.slice(0, fi)}((${num})/(${den}))${s.slice(k)}`);
    }
    s = s.replace(/\\times/g, '*').replace(/\\div/g, '/').replace(/\s+/g, '')
        .replace(/²/g, '**2').replace(/\^/g, '**');
    s = s.replace(/(\d|[a-zA-Z]|\))(?=[a-zA-Z(])/g, '$1*');   // 2x → 2*x, x(…) → x*(…), ab → a*b
    if (!/^[0-9a-zA-Z+\-*/().]+$/.test(s)) throw new Error(`unsafe maths: ${expr}`);
    return s;
}
function evalJs(js, env) {
    return Function(...Object.keys(env), `"use strict"; return (${js});`)(...Object.values(env));
}
function lettersOf(js) {
    return [...new Set(js.match(/[a-zA-Z]/g) || [])];
}
// Value set for letter i at test point p; different letters use different points so
// two-variable identities are tested on several pairs.
function envFor(letters, p) {
    return Object.fromEntries(letters.map((l, i) => [l, PTS[(p + 3 * i) % PTS.length]]));
}
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
// True when the two maths expressions agree at every test point.
function sameAt(jsA, jsB) {
    const letters = [...new Set([...lettersOf(jsA), ...lettersOf(jsB)])];
    for (let p = 0; p < PTS.length; p++) {
        const env = envFor(letters, p);
        if (!near(evalJs(jsA, env), evalJs(jsB, env))) return false;
    }
    return true;
}
function assertSameAt(jsA, jsB, label) {
    assert.ok(sameAt(jsA, jsB), `${label}: ${jsA} ≠ ${jsB}`);
}
// Signed integer from a sign character and digits; an empty digit string means 1.
const signed = (sign, digits) => (sign === '-' ? -1 : 1) * (digits === '' || digits === undefined ? 1 : Number(digits));

// ---- multiple choice ----------------------------------------------------
// Options (A)–(D) on lines 2–5 of the clue; the stem is line 1.
// The stem is every line before "(A)"; it may be one line or a verb and a fraction.
function optionsOf(q) {
    const lines = q.clue.split('\n');
    const first = lines.findIndex(l => l.startsWith('(A) '));
    assert.ok(first > 0, `MC clue has a stem and options: "${q.clue}"`);
    assert.equal(lines.length - first, 4, `four option lines: "${q.clue}"`);
    const stem = lines.slice(0, first).join('\n');
    const opts = [...lines.slice(first).join('\n').matchAll(/\(([A-D])\) \$([^$]*)\$/g)].map(m => ({ letter: m[1], tex: m[2] }));
    assert.equal(opts.length, 4, `four options: "${q.clue}"`);
    assert.equal(new Set(opts.map(o => o.tex)).size, 4, `options distinct: "${q.clue}"`);
    return { stem, opts };
}
// The keyed option matches the stem and no other option does.
function verifyMC(q, label) {
    const { stem, opts } = optionsOf(q);
    const target = toJs(spans(stem)[0]);
    const correct = opts.find(o => o.letter === q.answer);
    assert.ok(correct, `${label}: answer letter ${q.answer} is an option`);
    assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `), `${label}: answerDisplay names the letter`);
    assertSameAt(target, toJs(correct.tex), `${label}: keyed option matches the stem "${q.clue}"`);
    for (const o of opts) {
        if (o === correct) continue;
        assert.ok(!sameAt(target, toJs(o.tex)), `${label}: distractor ${o.letter} must differ from the stem "${q.clue}"`);
    }
    return correct;
}

// ---- 3A  expand (Easy direct, Easy MC, Medium reverse) --------------------
function verifyExpand(q, label) {
    if (/Which is the expansion/.test(q.clue)) {
        verifyMC(q, label);
        return;
    }
    if (/Find \$a\$ and \$b\$ if/.test(q.clue)) {
        const m = q.answer.match(/^a = (-?\d+), b = (-?\d+)$/);
        assert.ok(m, `${label}: answer form "${q.answer}"`);
        const A = Number(m[1]), B = Number(m[2]);
        const [lhsTex, rhsTex] = spans(q.clue).find(s => s.includes(' = ')).split(' = ');
        // identity in x with the stated a and b
        for (const x of PTS) {
            const env = { x, a: A, b: B };
            assert.ok(near(evalJs(toJs(lhsTex), env), evalJs(toJs(rhsTex), env)), `${label}: a=${A}, b=${B} solves "${q.clue}"`);
        }
        // recompute the hidden values from the coefficients of the clue
        const c = Number(lhsTex.match(/\(x - (\d+)\)$/)[1]);
        const mm = rhsTex.match(/x\^2 ([+-]) (\d*)x/);
        const mid = signed(mm[1], mm[2]);
        assert.equal(A - c, mid, `${label}: x-coefficient gives a - ${c} = ${mid}`);
        assert.equal(B, -A * c, `${label}: constant gives b = -${c}a`);
        return;
    }
    const expr = spans(q.clue)[0];
    assertSameAt(toJs(expr), toJs(q.answerDisplay), `${label}: "${q.clue}" → ${q.answerDisplay}`);
    assert.equal(q.answer, q.answerDisplay.replace(/^\$|\$$/g, '').replace(/\^2/g, '²').replace(/ /g, ''), `${label}: plain answer`);
    assert.ok(/\(\d?x [+-] \d+\)\(x [+-] \d+\)/.test(expr), `${label}: direct form "${expr}"`);
}

// ---- 3A  special-products (Hard, Path): x + 1/x = k --------------------------
function verifySpecial(q, label) {
    const k = Number(q.clue.match(/= (\d+)\$/)[1]);
    const pw = Number(q.clue.match(/find the value of \$x\^(\d) \+/)[1]);
    const x0 = (k + Math.sqrt(k * k - 4)) / 2;          // a real x with x + 1/x = k
    assert.ok(near(x0 + 1 / x0, k), `${label}: x0 satisfies the clue`);
    const value = x0 ** pw + x0 ** -pw;
    assert.ok(Math.abs(value - Number(q.answer)) < 1e-6, `${label}: x^${pw} + 1/x^${pw} = ${value}, not ${q.answer} (k=${k})`);
    assert.ok(Number.isInteger(Number(q.answer)), `${label}: integer answer`);
}

// ---- 3B  factorise (monic reverse, Medium) and non-monic (Medium, Hard) ----------
function verifyMonicReverse(q, label) {
    // "(x - p)(x + m) = x^2 + kx + C" with the unknown k and m
    const expr = spans(q.clue).find(s => s.includes('='));
    const pm = expr.match(/^\(x ([+-]) (\d+)\)\(x \+ m\) = x\^2 \+ kx ([+-]) (\d+)$/);
    assert.ok(pm, `${label}: clue form "${expr}"`);
    const p = -signed(pm[1], pm[2]), C = signed(pm[3], pm[4]);   // the factor is (x - p)
    const K = Number(q.answer.match(/k = (-?\d+)/)[1]), M = Number(q.answer.match(/m = (-?\d+)/)[1]);
    for (const x of PTS) {
        const lhs = (x - p) * (x + M), rhs = x * x + K * x + C;
        assert.ok(near(lhs, rhs), `${label}: k=${K}, m=${M} solves "${q.clue}"`);
    }
    assert.equal(C, -p * M, `${label}: constant term gives -p m = C`);
    assert.equal(K, M - p, `${label}: x-term gives k = m - p`);
}

function verifyNonmonic(q, label) {
    if (/rectangle/.test(q.clue)) {
        const [area] = spans(q.clue);
        const side = spans(q.clue)[1];
        const perimTex = spans(q.answerDisplay)[0];
        const A = toJs(area), S = toJs(side), P = toJs(perimTex);
        // the width is the area divided by the given side: linear, and the perimeter is twice the sum
        for (const x of PTS) {
            const env = { x };
            const width = evalJs(A, env) / evalJs(S, env);
            assert.ok(near(2 * (width + evalJs(S, env)), evalJs(P, env)), `${label}: perimeter at x=${x} for "${q.clue}"`);
        }
        const W = (x) => evalJs(A, { x }) / evalJs(S, { x });
        assert.ok(near(W(0) + W(2), 2 * W(1)), `${label}: width is linear "${q.clue}"`);
        return;
    }
    if (/Find \$k\$ and \$m\$ if/.test(q.clue)) {
        const expr = spans(q.clue).find(s => s.includes('='));
        const mm = expr.match(/^(\d+)x\^2 \+ kx ([+-]) (\d+) = \((\d+)x ([+-]) (\d+)\)\(x \+ m\)$/);
        assert.ok(mm, `${label}: clue form "${expr}"`);
        const lead = Number(mm[1]), C = signed(mm[2], mm[3]);
        const r = -signed(mm[5], mm[6]);                         // the factor is (px - r)
        const K = Number(q.answer.match(/k = (-?\d+)/)[1]), M = Number(q.answer.match(/m = (-?\d+)/)[1]);
        for (const x of PTS) {
            assert.ok(near(lead * x * x + K * x + C, (mm[4] * x - r) * (x + M)), `${label}: k=${K}, m=${M} solves "${q.clue}"`);
        }
        assert.equal(C, -r * M, `${label}: constant gives m = -C/r`);
        assert.equal(K, lead * M - r, `${label}: x-term gives k = pm - r`);
        return;
    }
    // c x² - d, factorise fully
    const [expr] = spans(q.clue);
    const mm = expr.match(/^(\d+)x\^2 - (\d+)$/);
    assert.ok(mm, `${label}: clue form "${expr}"`);
    const c = Number(mm[1]), d = Number(mm[2]);
    assertSameAt(toJs(expr), toJs(q.answerDisplay), `${label}: "${q.clue}" → ${q.answerDisplay}`);
    const fac = q.answer.match(/^(\d+)\(x-(\d+)\)\(x\+(\d+)\)$/);
    assert.ok(fac, `${label}: fully factorised form "${q.answer}"`);
    assert.equal(Number(fac[1]), c, `${label}: outside factor is ${c}`);
    assert.equal(Number(fac[2]), Number(fac[3]), `${label}: difference of squares`);
    assert.equal(c * Number(fac[2]) ** 2, d, `${label}: c p² = ${d}`);
}

// ---- 3B  grouping (Medium, multiple choice) ------------------------------------
function verifyGrouping(q, label) {
    const correct = verifyMC(q, label);
    // the expression is ab + na + mb + mn for the numbers in the clue
    const expr = spans(q.clue.split('\n')[0])[0];
    const mm = expr.match(/^ab ([+-]) (\d*)a ([+-]) (\d*)b ([+-]) (\d+)$/);
    assert.ok(mm, `${label}: grouping clue "${expr}"`);
    const n = signed(mm[1], mm[2]), m = signed(mm[3], mm[4]);
    assert.equal(signed(mm[5], mm[6]), m * n, `${label}: constant is mn`);
    assert.ok(correct.tex === `(a ${m < 0 ? '-' : '+'} ${Math.abs(m)})(b ${n < 0 ? '-' : '+'} ${Math.abs(n)})`, `${label}: keyed factorisation (a + m)(b + n)`);
}

// ---- 3C  algebraic fractions (Path) -----------------------------------------
function verifyAlgFractions(q, label) {
    if (/\\dfrac\{A\}/.test(q.clue)) {
        const d1 = q.clue.match(/\\dfrac\{A\}\{x ([+-]) (\d+)\}/);
        const d2 = q.clue.match(/\\dfrac\{B\}\{x ([+-]) (\d+)\}/);
        const num = q.clue.match(/\\dfrac\{(-?)(\d*)x(?: ([+-]) (\d+))?\}\{\(x/);
        const al = signed(d1[1], d1[2]), be = -signed(d2[1], d2[2]);
        const N = signed(num[1] || '+', num[2]), M = num[3] ? signed(num[3], num[4]) : 0;
        // A/(x + al) + B/(x − be) has numerator A(x − be) + B(x + al) = (A + B)x + (al·B − be·A)
        const A = (N * al - M) / (al + be), B = N - A;
        assert.equal(q.answer, `A = ${A}, B = ${B}`, `${label}: solved A and B from the clue "${q.clue}"`);
        const [lhs, rhs] = spans(q.clue).find(s => s.includes(' = ')).split(' = ');
        for (const x of PTS) {
            const env = { x, A, B };
            assert.ok(near(evalJs(toJs(lhs), env), evalJs(toJs(rhs), env)), `${label}: A=${A}, B=${B} at x=${x}`);
        }
        return;
    }
    if (/\\dfrac\{x\^2 - \d+x\}/.test(q.clue)) {
        const expr = spans(q.clue)[0];
        assertSameAt(toJs(expr), toJs(q.answerDisplay), `${label}: "${q.clue}" → ${q.answerDisplay}`);
        return;
    }
    // (x² - c²)/(x² + (c + q)x + cq) = (x - c)/(x + q)
    const expr = spans(q.clue)[0];
    assertSameAt(toJs(expr), toJs(q.answerDisplay), `${label}: "${q.clue}" → ${q.answerDisplay}`);
    const ansM = q.answerDisplay.match(/\\dfrac\{x ([+-]) (\d+)\}\{(x(?: ([+-]) (\d+))?)\}/);
    assert.ok(ansM, `${label}: answer is (x - c)/(x + q): "${q.answerDisplay}"`);
    const rootNum = -signed(ansM[1], ansM[2]);
    const rootDen = ansM[4] ? -signed(ansM[4], ansM[5]) : 0;
    assert.notEqual(rootNum, rootDen, `${label}: the answer is fully cancelled "${q.answerDisplay}"`);
}

const gcdOf = (a, b) => (b === 0 ? a : gcdOf(b, a % b));
function verifyAlgFracCoreMC(q, label) {
    verifyMC(q, label);
    const stem = spans(optionsOf(q).stem)[0];
    const sm = stem.match(/^\\frac\{x ([+-]) (\d+)\}\{(\d+)\} - \\frac\{x ([+-]) (\d+)\}\{(\d+)\}$/);
    assert.ok(sm, `${label}: stem form "${stem}"`);
    // every option is one fraction in lowest terms, so its form does not give the answer away
    for (const { tex } of optionsOf(q).opts) {
        const m = tex.match(/^-?\\frac\{([^{}()]+)\}\{(\d+)\}$/);
        assert.ok(m, `${label}: option form "${tex}"`);
        const parts = m[1].replace(/ /g, '').split(/(?=[+-])/).filter(Boolean).map(t => (/\d/.test(t) ? Number(t.match(/\d+/)[0]) : 1));
        assert.equal([...parts, Number(m[2])].reduce(gcdOf), 1, `${label}: option in lowest terms "${tex}"`);
        assert.ok(!/^-/.test(m[1]), `${label}: a numerator does not start with a minus sign "${tex}"`);
    }
}

// ---- tests ----------------------------------------------------------------------
test('expand (Easy direct): the factorised clue expands to the stated answer', () => {
    const e = EXAM_OPS.Algebra.expand;
    let direct = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' });
        assert.ok(q, `Easy/seed${seed} must succeed`);
        if (/Which is the expansion/.test(q.clue)) continue;
        verifyExpand(q, `Easy/seed${seed}`);
        direct++;
    }
    assert.ok(direct > 40, `direct Easy expansions seen ${direct} times`);
});

test('expand (Easy): no squared-binomial multiple choice, which is a Medium step', () => {
    // Regression: Easy used to give the (x ± a)² multiple choice half the time.
    const e = EXAM_OPS.Algebra.expand;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' });
        assert.ok(q, `Easy/seed${seed} must succeed`);
        assert.ok(!/Which is the expansion/.test(q.clue), `Easy/seed${seed} is a squared-binomial multiple choice: ${q.clue}`);
    }
});

test('expand (Medium multiple choice): exactly the keyed expansion matches (x ± a)²', () => {
    const e = EXAM_OPS.Algebra.expand;
    let mc = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        if (!/Which is the expansion/.test(q.clue)) continue;
        verifyExpand(q, `Medium/seed${seed}`);
        mc++;
    }
    assert.ok(mc > 40, `MC expansions seen ${mc} times`);
});

test('expand (Medium reverse): the stated a and b make the identity hold, and are unique', () => {
    const e = EXAM_OPS.Algebra.expand;
    assert.equal(e.fn(mulberry32(1), 'Hard', { stage: 'Stage 5' }), null, 'no Hard variant from this style');
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(q, `Medium/seed${seed} must succeed`);
        verifyExpand(q, `Medium/seed${seed}`);
    }
});

test('special-products (Hard, x + 1/x): x² + 1/x² and x³ + 1/x³ from the stated sum', () => {
    const e = EXAM_OPS.Algebra['special-products'];
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    assert.equal(e.fn(mulberry32(1), 'Medium', { stage: 'Stage 5' }), null);
    let squares = 0, cubes = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(q, `Hard/seed${seed} must succeed`);
        verifySpecial(q, `Hard/seed${seed}`);
        if (/\^3/.test(q.clue)) cubes++; else squares++;
    }
    assert.ok(squares > 20 && cubes > 20, `both powers appear (${squares} squares, ${cubes} cubes)`);
});

test('factorise (monic reverse, Medium): the stated k and m expand to the clue', () => {
    const e = EXAM_OPS.Algebra.factorise;
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    assert.equal(e.fn(mulberry32(1), 'Hard', { stage: 'Stage 5' }), null);
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(q, `Medium/seed${seed} must succeed`);
        verifyMonicReverse(q, `Medium/seed${seed}`);
    }
});

test('factorise-nonmonic: difference of squares (Medium), reverse and rectangle (Hard)', () => {
    const e = EXAM_OPS.Algebra['factorise-nonmonic'];
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    let reverse = 0, rectangle = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const m = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(m, `Medium/seed${seed} must succeed`);
        verifyNonmonic(m, `Medium/seed${seed}`);
        const h = e.fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(h, `Hard/seed${seed} must succeed`);
        verifyNonmonic(h, `Hard/seed${seed}`);
        if (/rectangle/.test(h.clue)) rectangle++; else reverse++;
    }
    assert.ok(reverse > 20 && rectangle > 20, `both Hard styles appear (${reverse} reverse, ${rectangle} rectangle)`);
});

test('factorise-grouping (Medium, multiple choice): only the keyed factorisation matches', () => {
    const e = EXAM_OPS.Algebra['factorise-grouping'];
    assert.equal(e.fn(mulberry32(1), 'Hard', { stage: 'Stage 5' }), null);
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(q, `Medium/seed${seed} must succeed`);
        verifyGrouping(q, `Medium/seed${seed}`);
    }
});

test('alg-fractions (Path): cancelling (Medium); partial fractions and the multi-step sum (Hard)', () => {
    const e = EXAM_OPS.Algebra['alg-fractions'];
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    let partial = 0, multi = 0, cancel = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const m = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(m, `Medium/seed${seed} must succeed`);
        verifyAlgFractions(m, `Medium/seed${seed}`);
        cancel++;
        const h = e.fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(h, `Hard/seed${seed} must succeed`);
        verifyAlgFractions(h, `Hard/seed${seed}`);
        if (/\\dfrac\{A\}/.test(h.clue)) partial++; else multi++;
    }
    assert.ok(cancel === SEEDS && partial > 20 && multi > 20, `all Path styles appear (${partial} partial, ${multi} multi-step)`);
});

test('alg-fractions-core (Medium, multiple choice): numerical denominators, keyed option in lowest terms', () => {
    const e = EXAM_OPS.Algebra['alg-fractions-core'];
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    assert.equal(e.fn(mulberry32(1), 'Hard', { stage: 'Stage 5' }), null);
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(q, `Medium/seed${seed} must succeed`);
        verifyAlgFracCoreMC(q, `Medium/seed${seed}`);
    }
});

// Exact clue signatures of each style, so routed questions from the topic's own
// generator are never sent to these verifiers.
const SIGNATURES = [
    ['expand', ['Easy', 'Medium'], false, [
        [/Which is the expansion of \$\(x [+-] \d+\)\^2\$/, 'mc'],
        [/^[^\n]*\n\$\(\d+x [+-] \d+\)\(x [+-] \d+\)\$$/, 'direct'],
        [/Find \$a\$ and \$b\$ if\n\$\(x \+ a\)/, 'expand'],
    ]],
    ['special-products', ['Hard'], true, [[/Given that \$x \+ \\frac\{1\}\{x\} = \d+\$/, 'special']]],
    ['factorise', ['Medium'], true, [[/Find \$k\$ and \$m\$ if\n\$\(x [+-] \d+\)\(x \+ m\)/, 'monic']]],
    ['factorise-nonmonic', ['Medium', 'Hard'], true, [
        [/^The area of a rectangle is/, 'nonmonic'],
        [/Find \$k\$ and \$m\$ if\n\$\d+x\^2 \+ kx/, 'nonmonic'],
        [/^Factorise[^\n]*\n\$\d+x\^2 - \d+\$$/, 'nonmonic'],
    ]],
    ['factorise-grouping', ['Medium'], true, [[/Which is the factorised form of \$ab/, 'mc']]],
    ['alg-fractions', ['Medium', 'Hard'], true, [
        [/Find \$A\$ and \$B\$ if/, 'af'],
        [/Simplify fully:\n\$\\dfrac\{x\^2 - \d+x\}\{x\^2 - \d+\} \\times/, 'af'],
        [/\n\$\\dfrac\{x\^2 - \d+\}\{x\^2 [+-] \d*x(?: [+-] \d+)?\}\$$/, 'af'],
    ]],
    ['alg-fractions-core', ['Medium'], false, [[/\n\$\\frac\{x [+-] \d+\}\{\d+\} - \\frac\{x [+-] \d+\}\{\d+\}\$\n\(A\) /, 'core']]],
];

test('routed through generateMathsQuestions: questions in these styles verify, and each style appears', () => {
    for (const [key, diffs, path, sigs] of SIGNATURES) {
        for (const diff of diffs) {
            const seen = new Set();
            for (let seed = 1; seed <= 40; seed++) {
                const qs = generateMathsQuestions({ subTopic: 'Algebra', difficulty: diff, count: 12, seed,
                    stage: 'Stage 5', includePath: path, subOpsFilter: { Algebra: [key] } });
                for (const q of qs) {
                    const hit = sigs.find(([re]) => re.test(q.clue));
                    if (!hit) continue;
                    const label = `${key}/${diff}/seed${seed}`;
                    const kind = hit[1];
                    seen.add(kind);
                    if (kind === 'mc') verifyMC(q, label);
                    else if (kind === 'direct' || kind === 'expand') verifyExpand(q, label);
                    else if (kind === 'special') verifySpecial(q, label);
                    else if (kind === 'monic') verifyMonicReverse(q, label);
                    else if (kind === 'nonmonic') verifyNonmonic(q, label);
                    else if (kind === 'af') verifyAlgFractions(q, label);
                    else if (kind === 'core') verifyAlgFracCoreMC(q, label);
                }
            }
            assert.ok(seen.size > 0, `${key} ${diff}: routed questions in these styles appear`);
        }
    }
});
