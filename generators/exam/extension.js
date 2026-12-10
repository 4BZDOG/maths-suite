// =============================================================
// generators/exam/extension.js — A-grade extension variants (Hard only).
//
// The NESA "A" descriptor (Extensive) asks for unfamiliar, multi-step and
// synthesis work: finding an unknown parameter, reversing a step, or joining
// two ideas. Each variant here is an extra Hard form of an existing sub-op
// (non-exclusive, so the topic's own generator still produces most Hard
// questions). Every variant returns null below Hard, so Easy and Medium are
// unchanged, and a null falls back to the topic's own generator.
//
// Each answer is exact: it is chosen first and the clue is built from it.
// Clue numbers are written so a reader can recompute the answer; see
// test/topics/exam-extension.test.mjs.
// =============================================================

import { ri, rc, gcd, fracStr } from '../genUtils.js';

const HARD = 'Hard';
const attempt = (make, tries = 60) => {
    for (let i = 0; i < tries; i++) { const q = make(i); if (q) return q; }
    return null;
};
const nz = (rng, lo, hi) => { let v; do { v = ri(rng, lo, hi); } while (v === 0); return v; };
// Signed text after a term: 3 → " + 3", -3 → " - 3".
const plus = (n) => (n < 0 ? ` - ${-n}` : ` + ${n}`);
// Term with a numeric coefficient, e.g. (4, 'x^2') → " + 4x^2"; (-1, 'x') → " - x"; (5, '') → " + 5".
const term = (c, v) => {
    const ab = Math.abs(c) === 1 && v ? '' : String(Math.abs(c));
    return c < 0 ? ` - ${ab}${v}` : ` + ${ab}${v}`;
};

// Hard-only wrapper: builds a question with `make(rng)` and retries on null.
const hardOnly = (make) => (rng, diff) => (diff === HARD ? attempt(() => make(rng)) : null);

// ── Algebra / factorise ───────────────────────────────────────────────────────
// (x + p)(x + q) = x² + (p + q)x + pq. Given one factor (x + p) and the constant pq, find k.
function factoriseK(rng) {
    const p = nz(rng, -7, 7);
    const q = nz(rng, -7, 7);
    const k = p + q;
    const c = p * q;
    if (k === 0) return null;
    const cText = c < 0 ? ` - ${-c}` : ` + ${c}`;
    const clue = rc(rng, [
        `The expression $x^2 + kx${cText}$ has $(x${plus(p)})$ as a factor. Find the value of $k$.`,
        `$x^2 + kx${cText}$ can be written as $(x${plus(p)})$ multiplied by another linear factor. Find $k$.`,
    ]);
    return {
        clue,
        answer: `k=${k}`,
        answerDisplay: `$k = ${k}$`,
        worked: `The other factor is $(x${plus(q)})$, since $${p}\\times ${q} = ${c}$ and $${p} + ${q} = ${k}$.`,
    };
}

// ── Linear Relationships / midpoint ───────────────────────────────────────────
// y = mx + k passes through the midpoint M of A and B, so k = M_y − m·M_x.
function midpointK(rng) {
    const m = nz(rng, -3, 3);
    const x1 = ri(rng, -6, 8);
    const x2 = ri(rng, -6, 8);
    const y1 = ri(rng, -6, 8);
    const y2 = ri(rng, -6, 8);
    if ((x1 + x2) % 2 !== 0 || (y1 + y2) % 2 !== 0) return null;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const k = my - m * mx;
    if (k === 0) return null;
    const mText = m === 1 ? '' : m === -1 ? '-' : String(m);
    const clue = rc(rng, [
        `The line $y = ${mText}x + k$ passes through the midpoint of $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$. Find the value of $k$.`,
        `The midpoint of $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$ lies on the line $y = ${mText}x + k$. Find $k$.`,
    ]);
    return {
        clue,
        answer: `k=${k}`,
        answerDisplay: `$k = ${k}$`,
        worked: `The midpoint is $(${mx}, ${my})$. Substituting gives $${my} = ${m}\\times ${mx} + k$, so $k = ${k}$.`,
    };
}

// ── Logarithms / solve ────────────────────────────────────────────────────────
// log_b x − log_b(x − k) = n. With B = bⁿ and x = Bt, x − k = t, so k = (B − 1)t.
const LOG_CASES = [[2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [10, 1]];
function logSolve(rng) {
    const [b, n] = rc(rng, LOG_CASES);
    const B = b ** n;
    const t = ri(rng, 1, 3);
    const x = B * t;
    const k = (B - 1) * t;
    return {
        clue: `Solve $\\log_{${b}} x - \\log_{${b}}(x - ${k}) = ${n}$, given that $x > ${k}$.`,
        answer: `x=${x}`,
        answerDisplay: `$x = ${x}$`,
        worked: `Combine the logs: $\\log_{${b}}\\dfrac{x}{x - ${k}} = ${n}$, so $\\dfrac{x}{x - ${k}} = ${B}$ and $x = ${x}$.`,
    };
}

// ── Polynomials / remainder and factor theorem ────────────────────────────────
// Remainder mode: P(x) = x³ + ax² + kx + d, with R = P(r) given; find k.
// Factor mode: P(x) = x³ + ax² + cx + k, with (x − r) a factor; then k = −(r³ + ar² + cr).
function polyK(rng, mode) {
    const r = nz(rng, -3, 3);
    const a = nz(rng, -4, 4);
    const divisor = `(x${plus(-r)})`;
    if (mode === 'factor') {
        const c = nz(rng, -6, 6);
        const k = -(r * r * r + a * r * r + c * r);
        if (k === 0) return null;
        const P = `x^3${term(a, 'x^2')}${term(c, 'x')} + k`;
        return {
            clue: `Let $P(x) = ${P}$. Given that $${divisor}$ is a factor of $P(x)$, find the value of $k$.`,
            answer: `${k}`,
            answerDisplay: `$k = ${k}$`,
            worked: `Substitute $x = ${r}$ and set $P(${r}) = 0$: $${r * r * r + a * r * r + c * r} + k = 0$, so $k = ${k}$.`,
        };
    }
    const d = nz(rng, -9, 9);
    const k = nz(rng, -6, 6);
    const R = r * r * r + a * r * r + k * r + d;
    if (R === 0) return null;
    const P = `x^3${term(a, 'x^2')} + kx${term(d, '')}`;
    return {
        clue: `Let $P(x) = ${P}$. When $P(x)$ is divided by $${divisor}$, the remainder is $${R}$. Find the value of $k$.`,
        answer: `${k}`,
        answerDisplay: `$k = ${k}$`,
        worked: `Substitute $x = ${r}$ into $P(x)$ and set the result equal to $${R}$. This gives $k = ${k}$.`,
    };
}

// ── Probability / conditional (two dice) ──────────────────────────────────────
const DICE_SUM = [7, 8, 9, 10];
const DICE_SECOND = [
    { text: 'both dice show even numbers', test: (a, b) => a % 2 === 0 && b % 2 === 0 },
    { text: 'at least one die shows a 6', test: (a, b) => a === 6 || b === 6 },
    { text: 'the two dice show different numbers', test: (a, b) => a !== b },
];
function diceConditional(rng) {
    const T = rc(rng, DICE_SUM);
    const second = rc(rng, DICE_SECOND);
    let nA = 0;
    let nAB = 0;
    for (let a = 1; a <= 6; a++) {
        for (let b = 1; b <= 6; b++) {
            if (a + b >= T) {
                nA++;
                if (second.test(a, b)) nAB++;
            }
        }
    }
    if (nAB === 0) return null;
    const g = gcd(nAB, nA);
    const num = nAB / g;
    const den = nA / g;
    if (den === 1) return null;
    return {
        clue: `Two fair six-sided dice are rolled. Given that the sum is at least ${T}, find the probability that ${second.text}. Give your answer as a fraction in simplest form.`,
        answer: fracStr(num, den),
        answerDisplay: fracStr(num, den),
        worked: `The sum is at least ${T} in ${nA} outcomes, and ${nAB} of those also have ${second.text}, so the probability is $\\dfrac{${num}}{${den}}$.`,
    };
}

// ── Statistics / mean-median (missing value) ──────────────────────────────────
// n scores have mean M. Adding one score makes the mean of n + 1 scores M2, so the new score is (n + 1)M2 − nM.
const WORD_N = { 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six' };
function meanNewScore(rng) {
    const n = rc(rng, [3, 4, 5, 6]);
    const M = ri(rng, 10, 40);
    const M2 = M + rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const x = (n + 1) * M2 - n * M;
    if (x < 0 || x > 100) return null;
    return {
        clue: `${WORD_N[n]} test scores have a mean of ${M}. A new score is added, and the mean of all ${n + 1} scores becomes ${M2}. Find the new score.`,
        answer: `${x}`,
        answerDisplay: `$${x}$`,
        worked: `The ${n + 1} scores total $${n + 1}\\times ${M2} = ${(n + 1) * M2}$, and the first ${n} total $${n}\\times ${M} = ${n * M}$, so the new score is $${x}$.`,
    };
}

export const EXAM_OPS = {
    'Algebra': {
        factorise: { fn: hardOnly(factoriseK), exclusive: false },
    },
    'Linear Relationships': {
        'midpoint': { fn: hardOnly(midpointK), exclusive: false },
    },
    'Logarithms': {
        solve: { fn: hardOnly(logSolve), exclusive: false },
    },
    'Polynomials': {
        remainder: { fn: hardOnly((rng) => polyK(rng, 'remainder')), exclusive: false },
        'factor-theorem': { fn: hardOnly((rng) => polyK(rng, 'factor')), exclusive: false },
    },
    'Probability': {
        conditional: { fn: hardOnly(diceConditional), exclusive: false },
    },
    'Statistics': {
        'mean-median': { fn: hardOnly(meanNewScore), exclusive: false },
    },
};
