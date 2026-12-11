// =============================================================
// test/topics/exam-extension.test.mjs — verifies the A-grade extension
// variants in generators/exam/extension.js. Every answer is recomputed from
// the clue text (never trusted from the generator): the numbers are read from
// the clue, then the relationship the clue states is checked. Also checks that
// each variant is Hard-only, always yields a question at Hard, and names a
// real sub-op in SUB_OPS.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/extension.js';
import { SUB_OPS } from '../../generators/subOps.js';
import { mulberry32 } from '../../generators/genUtils.js';

const SEEDS = 120;

const spans = (clue) => [...clue.matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
// The answer's number after "=" (or the whole answer when it is only a number).
const ansNum = (answer) => {
    const m = /=(-?\d+)$/.exec(answer) || /^(-?\d+)$/.exec(answer);
    assert.ok(m, `no number in answer "${answer}"`);
    return Number(m[1]);
};
// Maths text → JS: "3x^2" → "3*x**2", "kx" → "k*x", spaces dropped.
const toJs = (s) => s.replace(/\s+/g, '').replace(/\^/g, '**').replace(/([0-9a-z)])(?=[a-z(])/g, '$1*');
// A coefficient captured as text: '' → 1, '-' → -1, otherwise the number.
const coefOf = (s) => (s === '' ? 1 : s === '-' ? -1 : Number(s));

const VERIFY = {
    // (x + p)(x + q) = x² + (p + q)x + pq; the clue gives p and pq, the answer is k = p + q.
    'Algebra/factorise': (clue, answer) => {
        const expr = spans(clue).find(s => s.startsWith('x^2'));
        const [, sc, cd] = /^x\^2 \+ kx ([+-]) (\d+)$/.exec(expr);
        const C = (sc === '-' ? -1 : 1) * Number(cd);
        const [, sp, pd] = /\(x ([+-]) (\d+)\)/.exec(clue);
        const P = (sp === '-' ? -1 : 1) * Number(pd);
        const k = ansNum(answer);
        const q = k - P;
        assert.ok(q !== 0 && P * q === C, `factor check failed: P=${P}, C=${C}, k=${k}`);
    },
    // k = M_y − m·M_x for the midpoint M of A and B.
    'Linear Relationships/midpoint': (clue, answer) => {
        const [, x1, y1] = /A\((-?\d+), (-?\d+)\)/.exec(clue).map(Number);
        const [, x2, y2] = /B\((-?\d+), (-?\d+)\)/.exec(clue).map(Number);
        const [, gm] = /y = (-?\d*)x \+ k/.exec(clue);
        const m = coefOf(gm);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        assert.equal(ansNum(answer), my - m * mx, `midpoint check failed for m=${m}`);
    },
    // log_b x − log_b(x − k) = n: substitute the answer back into the clue.
    'Logarithms/solve': (clue, answer) => {
        const [, b, k, n] = /\\log_\{(\d+)\} x - \\log_\{\d+\}\(x - (\d+)\) = (\d+)/.exec(clue).map(Number);
        const x = ansNum(answer);
        assert.ok(x > k, `x must exceed k (x=${x}, k=${k})`);
        const lhs = Math.log(x) / Math.log(b) - Math.log(x - k) / Math.log(b);
        assert.ok(Math.abs(lhs - n) < 1e-9, `log check failed: ${lhs} vs ${n}`);
    },
    // P(x) = x³ + ax² + kx + d. The clue gives the divisor (x − r) and either R or "is a factor" (R = 0).
    'Polynomials/remainder': (clue, answer) => verifyPolynomial(clue, answer),
    'Polynomials/factor-theorem': (clue, answer) => verifyPolynomial(clue, answer),
    // a(x + k) + s(x − c) = (a + s)x + (ak − sc). The clue gives the simplified result mx + T; check k against it.
    'Algebra/expand-simplify': (clue, answer) => {
        const expr = spans(clue).find(s => s.includes('(x + k)'));
        const res = spans(clue).find(s => /^-?\d+x/.test(s));
        const [, a, sg, sm, cg, cm] = /^(-?\d+)\(x \+ k\) ([+-]) (\d+)\(x ([+-]) (\d+)\)$/.exec(expr);
        const s = (sg === '-' ? -1 : 1) * Number(sm);
        const c = (cg === '-' ? 1 : -1) * Number(cm);   // "x - 4" means c = 4
        const [, m, tg, tm] = /^(-?\d+)x ([+-]) (\d+)$/.exec(res);
        const T = (tg === '-' ? -1 : 1) * Number(tm);
        const k = ansNum(answer);
        assert.equal(Number(a) + s, Number(m), 'x coefficient does not match the result');
        assert.equal(Number(a) * k - s * c, T, `constant check failed for k=${k}`);
    },
    // (x + k)(bx + c) has x-coefficient c + bk; the clue gives that coefficient.
    'Algebra/expand': (clue, answer) => {
        const expr = spans(clue).find(s => s.includes('(x + k)'));
        const [, bs, cg, cm] = /^\(x \+ k\)\((\d+)x ([+-]) (\d+)\)$/.exec(expr);
        const b = Number(bs);
        const c = (cg === '-' ? -1 : 1) * Number(cm);
        const [p] = spans(clue).filter(s => /^-?\d+$/.test(s)).map(Number);
        const k = ansNum(answer);
        assert.equal(c + b * k, p, `x-coefficient check failed for k=${k}`);
    },
    // kx + c1 − bx + c2 simplifies to (k − b)x + (c1 + c2); check k against the clue's result.
    'Algebra/terminology': (clue, answer) => {
        const expr = spans(clue).find(s => s.startsWith('kx'));
        const res = spans(clue).find(s => /^-?\d+x/.test(s));
        const [, c1g, c1m, bg, bm, c2g, c2m] = /^kx ([+-]) (\d+) ([+-]) (\d+)x ([+-]) (\d+)$/.exec(expr);
        const c1 = (c1g === '-' ? -1 : 1) * Number(c1m);
        const bc = (bg === '-' ? -1 : 1) * Number(bm);
        const c2 = (c2g === '-' ? -1 : 1) * Number(c2m);
        const [, m, tg, tm] = /^(-?\d+)x ([+-]) (\d+)$/.exec(res);
        const T = (tg === '-' ? -1 : 1) * Number(tm);
        const k = ansNum(answer);
        assert.equal(k + bc, Number(m), 'x coefficient does not match the result');
        assert.equal(c1 + c2, T, 'constant does not match the result');
    },
    // Two fair dice: the probability of the second event given sum ≥ T, recomputed by enumeration.
    'Probability/conditional': (clue, answer) => {
        const T = Number(/sum is at least (\d+)/.exec(clue)[1]);
        const phrase = /find the probability that (.*?)\. Give/.exec(clue)[1];
        const test = DICE_TESTS[phrase];
        assert.ok(test, `unknown event "${phrase}"`);
        let nA = 0;
        let nAB = 0;
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
            if (a + b >= T) { nA++; if (test(a, b)) nAB++; }
        }
        const g = gcd(nAB, nA);
        assert.equal(answer, `$\\frac{${nAB / g}}{${nA / g}}$`);
    },
    // n scores with mean M; with one more score the mean is M2, so the new score is (n+1)·M2 − n·M.
    'Statistics/mean-median': (clue, answer) => {
        const [, word, M] = /^(\w+) test scores have a mean of (\d+)\./.exec(clue);
        const M2 = Number(/becomes (\d+)\./.exec(clue)[1]);
        const n = WORDS[word];
        assert.ok(n, `unknown count "${word}"`);
        assert.equal(n * Number(M) + ansNum(answer), (n + 1) * M2);
    },
};

const WORDS = { Three: 3, Four: 4, Five: 5, Six: 6 };
const DICE_TESTS = {
    'both dice show even numbers': (a, b) => a % 2 === 0 && b % 2 === 0,
    'at least one die shows a 6': (a, b) => a === 6 || b === 6,
    'the two dice show different numbers': (a, b) => a !== b,
};
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

function verifyPolynomial(clue, answer) {
    const P = spans(clue).find(s => s.includes('x^3')).replace(/^P\(x\) = /, '');
    const divisor = spans(clue).find(s => /^\(x [+-] \d+\)$/.test(s));
    const [, sd, rd] = /^\(x ([+-]) (\d+)\)$/.exec(divisor);
    const r = -((sd === '-' ? -1 : 1) * Number(rd));   // (x − r): the divisor's constant is −r
    const remainder = /remainder is \$(-?\d+)\$/.exec(clue);
    const R = remainder ? Number(remainder[1]) : 0;     // factor clues: P(r) = 0
    const k = ansNum(answer);
    const value = Function('x', 'k', `"use strict"; return ${toJs(P)};`)(r, k);
    assert.equal(value, R, `P(${r}) with k=${k} gave ${value}, expected ${R}`);
}

for (const [topic, ops] of Object.entries(EXAM_OPS)) {
    for (const [key, entry] of Object.entries(ops)) {
        const label = `${topic} / ${key}`;

        test(`${label}: names a real sub-op`, () => {
            const subOps = SUB_OPS[topic] || [];
            assert.ok(subOps.some(o => o.key === key), `${label} is not in SUB_OPS`);
        });

        test(`${label}: Hard only, answers recomputed from the clue`, () => {
            const verify = VERIFY[`${topic}/${key}`];
            assert.ok(verify, `no verifier for ${label}`);
            const clues = new Set();
            for (let s = 1; s <= SEEDS; s++) {
                assert.equal(entry.fn(mulberry32(s), 'Easy', { stage: 'Stage 5' }), null, `${label} gave an Easy question`);
                assert.equal(entry.fn(mulberry32(s), 'Medium', { stage: 'Stage 5' }), null, `${label} gave a Medium question`);
                const q = entry.fn(mulberry32(s), 'Hard', { stage: 'Stage 5' });
                assert.ok(q, `${label} gave no Hard question for seed ${s}`);
                assert.ok(typeof q.worked === 'string' && q.worked.length > 0, `${label} has no worked line`);
                verify(q.clue, q.answer);
                clues.add(q.clue);
            }
            assert.ok(clues.size >= 5, `${label} has only ${clues.size} distinct clues in ${SEEDS} seeds`);
        });
    }
}
