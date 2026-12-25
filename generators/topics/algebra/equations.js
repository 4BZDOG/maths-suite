// =============================================================
// generators/topics/algebra/equations.js
// Equations: linear, quadratic (factorising, completing the square,
// the quadratic formula), simultaneous, cubic and literal equations.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3e).
// =============================================================

import { eqChain, fixedHU, gcd, polyStr, rc, ri } from '../../genUtils.js';
import { ALGEBRA_VARS, SUBST_PAIRS, _linEqStr, _solveVerbsFor, bothSidesWorked } from '../../shared/algebra.js';
import { _nearTie } from '../../shared/number.js';
import { _surd, _surdStr } from '../../shared/surds.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

// ============================================================
// EQUATIONS — granular linear-equation types (NESA Equations
// focus area: MA4-EQU-C-01 / MA5-EQU-C-01). Breaks the broad
// "solve" skill into one-step / two-step / both-sides / brackets,
// adds fraction equations (Stage 5), and a "substitution" type
// where known values are substituted into a formula or
// relationship and the remaining unknown is then solved for.
// ============================================================

// Plain-text surd for answer keys: "√15" and "2√15" (never "1√15").
function _surdPlain(k, rad) {
    return k === 1 ? `√${rad}` : `${k}√${rad}`;
}

// Roots (p ± k√rad)/a in fully reduced form: divide p, k and a by their common gcd,
// then drop a denominator of 1. Returns the answer key string and the LaTeX.
// Requires a > 0 and rad square-free (so √rad is already in simplest form).
function _surdRoots(p, k, rad, a) {
    const g = gcd(gcd(Math.abs(p), k), a);
    const P = p / g, K = k / g, A = a / g;
    const surd = _surdStr(K, rad);
    const key = A === 1 ? `${P}±${K}√${rad}` : `(${P}±${K}√${rad})/${A}`;
    const tex = A === 1
        ? (P === 0 ? `\\pm ${surd}` : `${P} \\pm ${surd}`)
        : `\\dfrac{${P === 0 ? '' : `${P} `}\\pm ${surd}}{${A}}`;
    return { key, tex };
}

// Number to exactly 2 d.p. without a negative zero ("-0.00").
function _n2(v) { return fixedHU((Math.abs(v) < 0.005 ? 0 : Math.round(v * 100) / 100), 2); }

// Real roots of ax² + bx + c = 0 in ascending order.
function _quadRoots(a, b, c) {
    const d = b * b - 4 * a * c;
    if (d < 0) return [];
    if (d === 0) return [-b / (2 * a)];
    const sq = Math.sqrt(d);
    return [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].sort((x, y) => x - y);
}

const _pointStr = (x, y) => `(${x},${y})`;

// Completing the square (MA5-EQU / Stage 5.2–5.3).
//   Easy   — complete the square on x² + bx (even b)
//   Medium — write x² + bx + c as (x + p)² + q, or solve with integer roots
//   Hard   — a ≠ 1 (form a(x + p)² + q, or solve), or monic with surd roots
function _genCompleteSquare(rng, diff) {
    return retry(() => _genCompleteSquareOnce(rng, diff), 100);
}

function _genCompleteSquareOnce(rng, diff) {
    const sgn = (k) => `${k < 0 ? '-' : '+'} ${Math.abs(k)}`;
    // A zero constant is left out of a working line ("2(x - 2)^2 - 8", not "+ 0").
    const cTerm = (k) => (k === 0 ? '' : ` ${sgn(k)}`);
    const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
    const sqForm = (a, p, q) => `${a === 1 ? '' : a}(x ${sgn(p)})^2 ${sgn(q)}`;
    const sqAns = (a, p, q) => `${a === 1 ? '' : a}(x${p < 0 ? '-' : '+'}${Math.abs(p)})^2${q < 0 ? '-' : '+'}${Math.abs(q)}`;

    if (diff === 'Easy') {
        // Half the x-coefficient runs over ±1 to ±15 (30 values) and eight wordings: 240 questions.
        const half = ri(rng, 1, 15) * (rng() < 0.75 ? 1 : -1);
        const b = 2 * half;
        const sq = half * half;
        return {
            clue: rc(rng, [
                `Complete the square:\n$x^2 ${sgn(b)}x$`,
                `Complete the square of $x^2 ${sgn(b)}x$.`,
                `Complete the square for $x^2 ${sgn(b)}x$.`,
                `Complete the square of the expression $x^2 ${sgn(b)}x$.`,
                `Complete the square, giving $x^2 ${sgn(b)}x$ in completed square form.`,
                `Complete the square and express $x^2 ${sgn(b)}x$ as a single squared term plus a constant.`,
                `Complete the square of $x^2 ${sgn(b)}x$ in full.`,
                `Complete the square for the expression $x^2 ${sgn(b)}x$ and state the result.`,
            ]),
            answer: `(x${half < 0 ? '-' : '+'}${Math.abs(half)})^2-${sq}`,
            answerDisplay: `$(x ${sgn(half)})^2 - ${sq}$`,
            worked: `Half of $${b}$ is $${half}$, so $x^2 ${sgn(b)}x = (x ${sgn(half)})^2 - ${sq}$`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // x² + bx + c written as (x + p)² + q
            const p = nz(1, 6);
            const b = 2 * p;
            let c = ri(rng, -9, 9);
            if (c === p * p) c += 1;
            const q = c - p * p;
            return {
                clue: `Write $${polyStr([[1, 'x^2'], [b, 'x'], [c, '']])}$ in the form $(x + p)^2 + q$.`,
                answer: sqAns(1, p, q),
                answerDisplay: `$${sqForm(1, p, q)}$`,
                worked: `$x^2 ${sgn(b)}x ${cTerm(c)} = (x ${sgn(p)})^2 - ${p * p} ${cTerm(c)} = ${sqForm(1, p, q)}$`,
            };
        }
        // solve by completing the square, integer roots (b even)
        const r1 = ri(rng, -7, 3), r2 = r1 + 2 * ri(rng, 1, 4);
        const b = -(r1 + r2), c = r1 * r2;
        if (b === 0) return RETRY;
        const p = b / 2, k = (r2 - r1) / 2;
        return {
            clue: `Solve by completing the square:\n$${polyStr([[1, 'x^2'], [b, 'x'], [c, '']])} = 0$`,
            answer: `x=${r1},${r2}`,
            answerDisplay: `$x = ${r1}$ or $x = ${r2}$`,
            // With no constant term, p² is already k², so the square is written once.
            worked: `$(x ${sgn(p)})^2 = ${c === 0 ? `${k * k}` : `${p * p} ${cTerm(-c)} = ${k * k}`} \\Rightarrow x ${sgn(p)} = \\pm ${k} \\Rightarrow x = ${r1}, ${r2}$`,
        };
    }

    // Hard
    const v = rng();
    if (v < 0.34) {
        // a(x + p)² + q for a ≠ 1
        const a = ri(rng, 2, 4), p = nz(1, 5);
        const b = 2 * a * p;
        let c = ri(rng, -9, 9);
        if (c === a * p * p) c += 1;
        const q = c - a * p * p;
        return {
            clue: `Write $${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])}$ in the form $a(x + p)^2 + q$.`,
            answer: sqAns(a, p, q),
            answerDisplay: `$${sqForm(a, p, q)}$`,
            worked: `$${a}(x^2 ${sgn(2 * p)}x) ${cTerm(c)} = ${a}(x ${sgn(p)})^2 - ${a * p * p} ${cTerm(c)} = ${sqForm(a, p, q)}$`,
        };
    }
    if (v < 0.67) {
        // non-monic equation: divide through by a, complete the square, surd roots
        const a = rc(rng, [2, 3]), p = nz(1, 4);
        const b = 2 * a * p;
        const c = nz(1, 8);
        const D = a * p * p - c;                     // a(x + p)² = D
        const { k, rad } = _surd(a * D);
        if (D <= 0 || rad === 1 || gcd(k, a) !== 1) return RETRY;
        const num = -p * a;
        return {
            clue: `Solve by completing the square, leaving your answer in simplest surd form:\n$${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])} = 0$`,
            answer: `(${num} ± ${_surdPlain(k, rad)})/${a}`,
            answerDisplay: `$x = \\dfrac{${num} \\pm ${_surdStr(k, rad)}}{${a}}$`,
            worked: `Divide by $${a}$ and complete the square: $(x ${sgn(p)})^2 = \\dfrac{${D}}{${a}}$, so $x = ${-p} \\pm \\dfrac{\\sqrt{${a * D}}}{${a}} = \\dfrac{${num} \\pm ${_surdStr(k, rad)}}{${a}}$`,
        };
    }
    // monic with surd roots: x² + bx + c = 0, b even
    const half = ri(rng, 1, 6);
    const b = 2 * half;
    let c, disc;
    do { c = ri(rng, -8, half * half - 1); disc = half * half - c; }
    while (disc <= 0 || Number.isInteger(Math.sqrt(disc)));
    const { k, rad } = _surd(disc);
    const bStr = `+ ${b}`, cStr = c < 0 ? `- ${-c}` : `+ ${c}`;
    return {
        clue: `Solve by completing the square, leaving your answer in simplest surd form:\n$x^2 ${bStr}x ${cStr} = 0$`,
        answer: `-${half} ± ${_surdPlain(k, rad)}`,
        answerDisplay: `$x = -${half} \\pm ${_surdStr(k, rad)}$`,
        worked: `$(x + ${half})^2 = ${half * half} - (${c}) = ${disc}$, so $${eqChain('x', `-${half} \\pm \\sqrt{${disc}}`, `-${half} \\pm ${_surdStr(k, rad)}`)}$`,
    };
}

// Quadratic formula (Stage 5.2–5.3).
//   Easy   — a = 1, integer roots
//   Medium — exact surd answers, or decimals to 2 d.p.
//   Hard   — discriminant and number of solutions, rearrange first, or
//            "solve or state no real solutions" with a > 1
function _genQuadFormula(rng, diff) {
    return retry(() => _genQuadFormulaOnce(rng, diff), 100);
}

function _genQuadFormulaOnce(rng, diff) {
    const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
    const eqn = (a, b, c) => polyStr([[a, 'x^2'], [b, 'x'], [c, '']]);
    const decimalQ = (a, b, c, clue) => {
        const [lo, hi] = _quadRoots(a, b, c);
        if (_nearTie(lo) || _nearTie(hi)) return null;
        const sl = _n2(lo), sh = _n2(hi);
        return {
            clue,
            answer: `x=${sl},${sh}`,
            answerDisplay: `$x \\approx ${sl}$ or $x \\approx ${sh}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(${a})(${c})}}{2(${a})} = \\dfrac{${-b} \\pm \\sqrt{${b * b - 4 * a * c}}}{${2 * a}}$, so $x \\approx ${sl}$ or $x \\approx ${sh}$`,
        };
    };
    const nonSquare = (d) => d > 0 && !Number.isInteger(Math.sqrt(d));

    if (diff === 'Easy') {
        // Integer roots, a = 1. Five kinds: solve, solve after rearranging,
        // name a, b and c, find the other root, find the larger or smaller root.
        let r1 = nz(1, 6), r2 = nz(1, 6);
        if (r1 === r2) r2 = -r2;
        const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
        const b = -(r1 + r2), c = r1 * r2;
        const formula = `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(1)(${c})}}{2} = \\dfrac{${-b} \\pm \\sqrt{${b * b - 4 * c}}}{2}$`;
        const v = rng();
        if (v < 0.3) {
            return {
                clue: rc(rng, [
                    `Use the quadratic formula to solve:\n$${eqn(1, b, c)} = 0$`,
                    `Solve $${eqn(1, b, c)} = 0$ using the quadratic formula.`,
                    `Use the quadratic formula to find both solutions of $${eqn(1, b, c)} = 0$.`,
                    `Apply the quadratic formula to solve $${eqn(1, b, c)} = 0$.`,
                ]),
                answer: `x=${lo},${hi}`,
                answerDisplay: `$x = ${lo}$ or $x = ${hi}$`,
                worked: `${formula}, so $x = ${lo}$ or $x = ${hi}$`,
            };
        }
        if (v < 0.5) {
            // not yet equal to zero: every term moves to the left first
            if (b === 0) return RETRY;
            const eq = rng() < 0.5
                ? `x^2 = ${polyStr([[-b, 'x'], [-c, '']])}`
                : `${polyStr([[1, 'x^2'], [c, '']])} = ${polyStr([[-b, 'x']])}`;
            return {
                clue: rc(rng, [
                    `Write $${eq}$ in the form $ax^2 + bx + c = 0$, then solve it using the quadratic formula.`,
                    `Use the quadratic formula to solve $${eq}$.`,
                    `Rearrange $${eq}$ so that one side is zero, then use the quadratic formula to solve it.`,
                ]),
                answer: `x=${lo},${hi}`,
                answerDisplay: `$x = ${lo}$ or $x = ${hi}$`,
                worked: `$${eqn(1, b, c)} = 0$, so ${formula}, so $x = ${lo}$ or $x = ${hi}$`,
            };
        }
        if (v < 0.7) {
            // name the coefficients: a may be 2, 3 or negative here
            const a = rc(rng, [1, 1, 2, 3, -1, -2]);
            const bb = nz(1, 9), cc = nz(1, 9);
            return {
                clue: rc(rng, [
                    `To solve $${eqn(a, bb, cc)} = 0$ with the quadratic formula, what values of $a$, $b$ and $c$ do you substitute?`,
                    `For the equation $${eqn(a, bb, cc)} = 0$, write down $a$, $b$ and $c$ as used in the quadratic formula.`,
                    `The equation $${eqn(a, bb, cc)} = 0$ is solved with $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. What are $a$, $b$ and $c$?`,
                ]),
                answer: `a=${a},b=${bb},c=${cc}`,
                answerDisplay: `$a = ${a}$, $b = ${bb}$, $c = ${cc}$`,
                worked: `Match $${eqn(a, bb, cc)} = 0$ to $ax^2 + bx + c = 0$, keeping each sign: $a = ${a}$, $b = ${bb}$, $c = ${cc}$`,
            };
        }
        if (v < 0.85) {
            // one root is given: find the other
            const known = rng() < 0.5 ? lo : hi, other = known === lo ? hi : lo;
            return {
                clue: rc(rng, [
                    `One solution of $${eqn(1, b, c)} = 0$ is $x = ${known}$. Use the quadratic formula to find the other solution.`,
                    `The equation $${eqn(1, b, c)} = 0$ has $x = ${known}$ as one solution. Find the other solution using the quadratic formula.`,
                    `Use the quadratic formula on $${eqn(1, b, c)} = 0$. Given that one solution is $x = ${known}$, find the second solution.`,
                ]),
                answer: `x=${other}`,
                answerDisplay: `$x = ${other}$`,
                worked: `${formula}, so $x = ${lo}$ or $x = ${hi}$. The other solution is $x = ${other}$`,
            };
        }
        // only the larger (or smaller) root
        const big = rng() < 0.5, want = big ? hi : lo, word = big ? 'larger' : 'smaller';
        return {
            clue: rc(rng, [
                `Use the quadratic formula to find the {{constraint:${word}}} solution of $${eqn(1, b, c)} = 0$.`,
                `Solve $${eqn(1, b, c)} = 0$ with the quadratic formula and give only the {{constraint:${word}}} solution.`,
            ]),
            answer: `x=${want}`,
            answerDisplay: `$x = ${want}$`,
            worked: `${formula}, so $x = ${lo}$ or $x = ${hi}$. The ${word} solution is $x = ${want}$`,
        };
    }

    // Medium: four kinds. Exact surd answers, answers to 2 decimal places,
    // expand the brackets first, or only the positive solution.
    const mv = diff === 'Medium' ? rng() : 1;
    if (mv < 0.35) {
        // exact answers in surd form
        const a = ri(rng, 1, 3);
        let b, c, disc, guard = 0;
        do {
            b = ri(rng, -7, 7);
            c = ri(rng, -6, 6);
            disc = b * b - 4 * a * c;
            guard++;
        } while ((disc <= 0 || Number.isInteger(Math.sqrt(disc))) && guard < 60);
        if (disc <= 0 || Number.isInteger(Math.sqrt(disc))) { b = 5; c = -2; disc = b * b - 4 * a * c; }
        const { k, rad } = _surd(disc);
        const roots = _surdRoots(-b, k, rad, 2 * a);
        // working: √disc → k√rad (simplest surd), then cancel the common factor
        const simpleSurd = k === 1 ? `\\sqrt{${rad}}` : `${k}\\sqrt{${rad}}`;
        const eq = `$${eqn(a, b, c)} = 0$`;
        return {
            clue: rc(rng, [
                `Use the quadratic formula to solve, giving exact answers:\n${eq}`,
                `Solve ${eq} using the quadratic formula. Leave your answers in simplest surd form.`,
                `Find the {{constraint:exact}} solutions of ${eq} using the quadratic formula.`,
                `Use the quadratic formula to solve ${eq}. Write the solutions as simplified surds.`,
            ]),
            answer: roots.key,
            answerDisplay: `$x = ${roots.tex}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(${a})(${c})}}{2(${a})} = \\dfrac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}} = \\dfrac{${-b} \\pm ${simpleSurd}}{${2 * a}} = ${roots.tex}$`,
        };
    }
    if (mv < 0.65) {
        const a = ri(rng, 1, 3), b = nz(1, 9), c = nz(1, 8);
        if (!nonSquare(b * b - 4 * a * c)) return RETRY;
        const eq = `$${eqn(a, b, c)} = 0$`;
        return decimalQ(a, b, c, rc(rng, [
            `Use the quadratic formula to solve, correct to 2 decimal places:\n${eq}`,
            `Solve ${eq} with the quadratic formula. Give both answers correct to 2 decimal places.`,
            `Use the quadratic formula to find both solutions of ${eq}, correct to 2 decimal places.`,
            `Apply the quadratic formula to ${eq}. Round each solution correct to 2 decimal places.`,
        ])) || RETRY;
    }
    if (mv < 0.85) {
        // brackets first: x(x + p) = q or (x + p)(x + q) = r, then the formula
        const fac = (p) => `(x ${p < 0 ? '-' : '+'} ${Math.abs(p)})`;
        let lhs, b, c;
        if (rng() < 0.5) {
            const p = nz(1, 7), q = nz(2, 12);
            lhs = `x${fac(p)} = ${q}`; b = p; c = -q;
        } else {
            const p = nz(1, 6), q = nz(1, 6), r = nz(2, 12);
            if (p === q) return RETRY;
            lhs = `${fac(p)}${fac(q)} = ${r}`; b = p + q; c = p * q - r;
        }
        if (!nonSquare(b * b - 4 * c)) return RETRY;
        const q = decimalQ(1, b, c, rc(rng, [
            `Expand the brackets, then use the quadratic formula to solve, correct to 2 decimal places:\n$${lhs}$`,
            `Solve $${lhs}$ using the quadratic formula. Expand first and give your answers correct to 2 decimal places.`,
            `Expand and write $${lhs}$ in the form $ax^2 + bx + c = 0$. Then solve it with the quadratic formula, correct to 2 decimal places.`,
        ]));
        if (!q) return RETRY;
        q.worked = `Expand and make one side zero: $${eqn(1, b, c)} = 0$. ` + q.worked;
        return q;
    }
    if (diff === 'Medium') {
        // c/a < 0, so one solution is positive and one is negative
        const a = ri(rng, 1, 3), b = nz(1, 7), c = -ri(rng, 1, 9);
        const disc = b * b - 4 * a * c;
        if (!nonSquare(disc)) return RETRY;
        const [lo, hi] = _quadRoots(a, b, c);
        if (_nearTie(hi)) return RETRY;
        const sh = _n2(hi), sl = _n2(lo);
        const eq = `$${eqn(a, b, c)} = 0$`;
        return {
            clue: rc(rng, [
                `Use the quadratic formula to find the {{constraint:positive}} solution of ${eq}, correct to 2 decimal places.`,
                `The equation ${eq} has one positive and one negative solution. Use the quadratic formula to find the {{constraint:positive}} one, correct to 2 decimal places.`,
                `Solve ${eq} with the quadratic formula and give only the {{constraint:positive}} solution, correct to 2 decimal places.`,
            ]),
            answer: `x=${sh}`,
            answerDisplay: `$x \\approx ${sh}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(${a})(${c})}}{2(${a})} = \\dfrac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}}$, so $x \\approx ${sh}$ or $x \\approx ${sl}$. The positive solution is $x \\approx ${sh}$`,
        };
    }

    // Hard
    const v = rng();
    if (v < 0.34) {
        // discriminant and the number of real solutions
        const kind = rc(rng, ['none', 'one', 'two']);
        let a, b, c;
        if (kind === 'one') {
            const kk = ri(rng, 1, 2), u = ri(rng, 1, 3), w = ri(rng, 1, 3);
            a = kk * u * u; c = kk * w * w; b = 2 * kk * u * w * (rng() < 0.5 ? 1 : -1);
        } else {
            let guard = 0;
            do {
                a = ri(rng, 1, 4) * (rng() < 0.7 ? 1 : -1); b = nz(1, 9); c = nz(1, 8); guard++;
            } while (guard < 60 && (kind === 'none' ? b * b - 4 * a * c >= 0 : b * b - 4 * a * c <= 0));
        }
        const disc = b * b - 4 * a * c;
        const n = disc < 0 ? 'no real solutions' : disc === 0 ? 'one real solution' : 'two real solutions';
        const bp = b < 0 ? `(${b})` : `${b}`, cp = c < 0 ? `(${c})` : `${c}`;
        return {
            clue: `Calculate the discriminant of $${eqn(a, b, c)} = 0$ and state how many real solutions it has.`,
            answer: `${disc}, ${n}`,
            answerDisplay: `$\\Delta = ${disc}$, so ${n}`,
            worked: `$\\Delta = b^2 - 4ac = ${bp}^2 - 4(${a})(${cp}) = ${disc}$. ${disc < 0 ? 'Negative' : disc === 0 ? 'Zero' : 'Positive'} discriminant: ${n}.`,
        };
    }
    if (v < 0.67) {
        // rearrange to ax² + bx + c = 0 first:  a x² = b x + c  →  a x² − b x − c = 0
        const a = ri(rng, 1, 3), b = nz(1, 6), c = nz(1, 8);
        if (!nonSquare(b * b + 4 * a * c)) return RETRY;
        const q = decimalQ(a, -b, -c,
            `Rearrange, then use the quadratic formula to solve, correct to 2 decimal places:\n$${a === 1 ? '' : a}x^2 = ${polyStr([[b, 'x'], [c, '']])}$`);
        if (!q) return RETRY;
        q.worked = `$${eqn(a, -b, -c)} = 0$. ` + q.worked;
        return q;
    }
    // solve, or state that there are no real solutions
    const a = ri(rng, 2, 5), b = nz(1, 9), c = nz(1, 9);
    const disc = b * b - 4 * a * c;
    const clue = `Solve $${eqn(a, b, c)} = 0$ using the quadratic formula, correct to 2 decimal places. If there are no real solutions, say so.`;
    if (disc < 0) {
        return { clue, answer: 'no real solutions', answerDisplay: 'No real solutions',
            worked: `$\\Delta = (${b})^2 - 4(${a})(${c}) = ${disc} < 0$, so there are no real solutions.` };
    }
    if (!nonSquare(disc)) return RETRY;
    return decimalQ(a, b, c, clue) || RETRY;
}

// Simultaneous equations with a curve (Stage 5.2–5.3): a line with a parabola
// y = x² + q or with a circle x² + y² = r².
//   Easy   — y = x² with positive integer roots (x-values), or a circle cut by x = k / y = k
//   Medium — both intersection points (integer), parabola or circle with an oblique line
//   Hard   — tangent (one point), no real solution, or non-integer points to 2 d.p.
const _CIRCLE_RADII = [5, 10, 13, 15, 17, 25];

function _latticePoints(r) {
    const pts = [];
    for (let x = -r; x <= r; x++) {
        const y2 = r * r - x * x, y = Math.round(Math.sqrt(y2));
        if (y * y === y2) { pts.push([x, y]); if (y !== 0) pts.push([x, -y]); }
    }
    return pts;
}

function _genSimultaneousNonlinear(rng, diff) {
    return retry(() => _genSimultaneousNonlinearOnce(rng, diff), 100);
}

function _genSimultaneousNonlinearOnce(rng, diff) {
    const lineStr = (m, c) => polyStr([[m, 'x'], [c, '']]);
    const ptsAns = (pts) => pts.map(([x, y]) => _pointStr(x, y)).join(',');
    const ptsDisp = (pts) => pts.map(([x, y]) => `(${x}, ${y})`).join(' and ');
    const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
    const parab = (q) => `y = x^2${q === 0 ? '' : q < 0 ? ` - ${-q}` : ` + ${q}`}`;
    const sg = (k) => `${k < 0 ? '-' : '+'} ${Math.abs(k)}`;
    // A zero term is left out ("x^2 - x", never "x^2 - x + 0").
    const quadTxt = (A, B, C) => `${A === 1 ? '' : A}x^2${B === 0 ? '' : ` ${B < 0 ? '-' : '+'} ${Math.abs(B) === 1 ? '' : Math.abs(B)}x`}${C === 0 ? '' : ` ${sg(C)}`}`;

    // circle cut by an axis-parallel line with integer points
    const axisCircle = () => {
        const r = rc(rng, _CIRCLE_RADII);
        const pts = _latticePoints(r).filter(([x, y]) => x !== 0 && y !== 0);
        const [x0, y0] = rc(rng, pts);
        const vertical = rng() < 0.5;
        const hit = vertical ? [[x0, y0], [x0, -y0]].sort((a, b) => a[1] - b[1])
            : [[x0, y0], [-x0, y0]].sort((a, b) => a[0] - b[0]);
        return {
            clue: `${rc(rng, ['Solve simultaneously to find the points of intersection', 'Solve these equations simultaneously to find the points of intersection',
                'Find where the circle and line meet by solving simultaneously', 'Solve simultaneously to find the coordinates of the intersection points'])}:\n$x^2 + y^2 = ${r * r}$\n$${vertical ? `x = ${x0}` : `y = ${y0}`}$`,
            answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
            worked: vertical
                ? `Substitute $x = ${x0}$: $y^2 = ${r * r} - ${x0 * x0} = ${y0 * y0}$, so $y = \\pm ${Math.abs(y0)}$.`
                : `Substitute $y = ${y0}$: $x^2 = ${r * r} - ${y0 * y0} = ${x0 * x0}$, so $x = \\pm ${Math.abs(x0)}$.`,
        };
    };

    if (diff === 'Easy') {
        if (rng() < 0.5) return axisCircle();
        let r1 = ri(rng, 1, 5), r2 = ri(rng, 1, 5);
        if (r1 === r2) r2 = r1 % 5 + 1;
        const m = r1 + r2, c = -r1 * r2;
        const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
        const line = lineStr(m, c);
        return {
            clue: `${rc(rng, ['Solve simultaneously, finding the $x$-coordinates of the intersection points', 'Solve these equations simultaneously and give the $x$-coordinates of the intersection points',
                'Find the $x$-coordinates where the parabola meets the line, solving simultaneously', 'Solve simultaneously for the $x$-values where the curve and line meet'])}:\n$y = x^2$\n$y = ${line}$`,
            answer: `x=${lo},${hi}`,
            answerDisplay: `$x = ${lo}$ or $x = ${hi}$`,
            worked: `$x^2 = ${line} \\Rightarrow x^2 - ${m}x${c === 0 ? '' : ` + ${-c}`} = 0 \\Rightarrow (x - ${lo})(x - ${hi}) = 0$`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.55) {
            // parabola y = x² + q and a line through two integer points
            const q = ri(rng, -5, 5);
            let r1 = ri(rng, -4, 4), r2 = ri(rng, -4, 4);
            if (r1 === r2) r2 = r1 === 4 ? -4 : r1 + 1;
            const m = r1 + r2, n = q - r1 * r2;
            const hit = [r1, r2].sort((a, b) => a - b).map(x => [x, x * x + q]);
            return {
                clue: `Solve simultaneously to find both points of intersection:\n$${parab(q)}$\n$y = ${lineStr(m, n)}$`,
                answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
                worked: `$x^2${q === 0 ? '' : ` ${sg(q)}`} = ${lineStr(m, n)}$ gives $${quadTxt(1, -m, q - n)} = 0$, so $x = ${hit[0][0]}$ or $x = ${hit[1][0]}$; substitute to find $y$.`,
            };
        }
        // circle and an oblique line through two lattice points
        for (let t = 0; t < 40; t++) {
            const r = rc(rng, _CIRCLE_RADII);
            const pts = _latticePoints(r);
            const P = rc(rng, pts), Q = rc(rng, pts);
            if (P[0] === Q[0]) continue;
            const dy = Q[1] - P[1], dx = Q[0] - P[0];
            if (dy % dx !== 0) continue;
            const m = dy / dx, c = P[1] - m * P[0];
            if (m === 0 || Math.abs(m) > 4 || Math.abs(c) > 12) continue;
            const hit = [P, Q].sort((a, b) => a[0] - b[0]);
            return {
                clue: `Solve simultaneously to find both points of intersection:\n$x^2 + y^2 = ${r * r}$\n$y = ${lineStr(m, c)}$`,
                answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
                worked: `Substitute $y = ${lineStr(m, c)}$ into $x^2 + y^2 = ${r * r}$ and solve the quadratic in $x$: $x = ${hit[0][0]}$ or $x = ${hit[1][0]}$.`,
            };
        }
        return axisCircle();
    }

    // Hard
    const v = rng();
    if (v < 0.25) {
        if (rng() < 0.7) {
            // tangent line to the parabola y = x² + q
            const t = ri(rng, -4, 4), q = ri(rng, -4, 4);
            const m = 2 * t, n = q - t * t;
            const hit = [[t, t * t + q]];
            return {
                clue: `The line $y = ${lineStr(m, n)}$ touches the parabola $${parab(q)}$ at exactly one point. Find the point of contact.`,
                answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
                worked: `$x^2${q === 0 ? '' : ` ${sg(q)}`} = ${lineStr(m, n)}$ gives $${quadTxt(1, -m, q - n)} = 0$, which is $${t === 0 ? 'x^2' : `(x ${t < 0 ? '+' : '-'} ${Math.abs(t)})^2`} = 0$, so $x = ${t}$ is a repeated root.`,
            };
        }
        // horizontal / vertical tangent to a circle
        const r = ri(rng, 2, 9), sign = rng() < 0.5 ? 1 : -1;
        const vertical = rng() < 0.5;
        const hit = vertical ? [[sign * r, 0]] : [[0, sign * r]];
        return {
            clue: `The line $${vertical ? 'x' : 'y'} = ${sign * r}$ touches the circle $x^2 + y^2 = ${r * r}$ at exactly one point. Find the point of contact.`,
            answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
            worked: `Substitute: $${vertical ? 'y' : 'x'}^2 = ${r * r} - ${r * r} = 0$, so $${vertical ? 'y' : 'x'} = 0$.`,
        };
    }
    const noRoots = v < 0.5;
    const useCircle = rng() < 0.45;
    const bad = (d) => (noRoots ? d >= 0 : (d <= 0 || Number.isInteger(Math.sqrt(d))));
    if (!useCircle) {
        const q = ri(rng, -4, 4);
        let m, n, d, guard = 0;
        do { m = ri(rng, -6, 6); n = ri(rng, -6, 6); d = m * m - 4 * (q - n); guard++; }
        while (guard < 80 && bad(d));
        if (bad(d)) return RETRY;
        const lineEq = `y = ${lineStr(m, n)}`;
        if (noRoots) {
            return {
                clue: `Solve simultaneously, or state that there is no real solution:\n$${parab(q)}$\n$${lineEq}$`,
                answer: 'no real solutions', answerDisplay: 'No real solutions',
                worked: `$${quadTxt(1, -m, q - n)} = 0$ has $\\Delta = ${d} < 0$, so the line and parabola never meet.`,
            };
        }
        const xs = _quadRoots(1, -m, q - n);
        const hit = xs.map(x => [x, m * x + n]);
        if (hit.some(([x, y]) => _nearTie(x) || _nearTie(y))) return RETRY;
        return {
            clue: `Solve simultaneously, giving the points of intersection correct to 2 decimal places:\n$${parab(q)}$\n$${lineEq}$`,
            answer: hit.map(([x, y]) => _pointStr(_n2(x), _n2(y))).join(','),
            answerDisplay: `$${hit.map(([x, y]) => `(${_n2(x)}, ${_n2(y)})`).join(' and ')}$`,
            worked: `$${quadTxt(1, -m, q - n)} = 0$ gives $x \\approx ${_n2(xs[0])}$ or $x \\approx ${_n2(xs[1])}$; substitute into the line to find $y$.`,
        };
    }
    // circle x² + y² = r² and y = mx + c
    const r = ri(rng, 3, 8);
    let m, c, A, B, C, d, guard = 0;
    do {
        m = rc(rng, [1, -1, 2, -2, 3]); c = nz(1, 9);
        A = 1 + m * m; B = 2 * m * c; C = c * c - r * r; d = B * B - 4 * A * C; guard++;
    } while (guard < 80 && bad(d));
    if (bad(d)) return RETRY;
    const lineEq = `y = ${lineStr(m, c)}`;
    if (noRoots) {
        return {
            clue: `Solve simultaneously, or state that there is no real solution:\n$x^2 + y^2 = ${r * r}$\n$${lineEq}$`,
            answer: 'no real solutions', answerDisplay: 'No real solutions',
            worked: `Substituting gives $${quadTxt(A, B, C)} = 0$ with $\\Delta = ${d} < 0$, so the line misses the circle.`,
        };
    }
    const xs = _quadRoots(A, B, C);
    const hit = xs.map(x => [x, m * x + c]);
    if (hit.some(([x, y]) => _nearTie(x) || _nearTie(y))) return RETRY;
    return {
        clue: `Solve simultaneously, giving the points of intersection correct to 2 decimal places:\n$x^2 + y^2 = ${r * r}$\n$${lineEq}$`,
        answer: hit.map(([x, y]) => _pointStr(_n2(x), _n2(y))).join(','),
        answerDisplay: `$${hit.map(([x, y]) => `(${_n2(x)}, ${_n2(y)})`).join(' and ')}$`,
        worked: `Substituting gives $${quadTxt(A, B, C)} = 0$, so $x \\approx ${_n2(xs[0])}$ or $x \\approx ${_n2(xs[1])}$; substitute into the line to find $y$.`,
    };
}

// Equations / simultaneous: set in contexts (the Algebra option keeps the bare pairs of
// equations, so the two sets differ). Each kind keeps the clue shape the progression
// tests parse: Easy = two linear equations, Medium = one equation multiplied first,
// Hard = a worded set-up or a rearrangement / two-way multiplication.
function _genEquationsSimultaneous(rng, diff) {
    return retry(() => _genEquationsSimultaneousOnce(rng, diff), 100);
}

function _genEquationsSimultaneousOnce(rng, diff) {
    const sol = (x, y) => ({ answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$` });
    const sgn = (k) => (k < 0 ? `- ${-k}` : `+ ${k}`);

    if (diff === 'Easy') {
        if (rng() < 0.3) {
            // graphical: read the intersection of two plotted lines
            const x = ri(rng, -4, 4), y = ri(rng, -4, 4);
            const SL = [-3, -2, -1, 1, 2, 3];
            const m1 = rc(rng, SL);
            let m2 = rc(rng, SL); if (m1 === m2) m2 = -m1;
            const c1 = y - m1 * x, c2 = y - m2 * x;
            if (Math.abs(c1) > 9 || Math.abs(c2) > 9) return RETRY;
            const e1 = _linEqStr(m1, c1).full, e2 = _linEqStr(m2, c2).full;
            return { clue: `The lines $y = ${e1}$ and $y = ${e2}$ are plotted on the grid. Read the point where they meet to solve the pair of equations.`,
                answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$`,
                worked: `The lines cross at $(${x}, ${y})$, so $x = ${x}$ and $y = ${y}$.`,
                diagram: { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8,
                    lines: [{ m: m1, c: c1, label: `y = ${e1}` }, { m: m2, c: c2, label: `y = ${e2}`, color: 'm' }], points: [[x, y, undefined]] } };
        }
        if (rng() < 0.5) {
            // Each equation has a meaning in the story: the pair costs $a altogether (x + y)
            // and a muffin costs $b more than a scone (x - y).
            const x = ri(rng, 2, 9), y = ri(rng, 1, x - 1), a = x + y, b = x - y;
            const lead = rc(rng, [
                `A café sells muffins for $x$ dollars and scones for $y$ dollars. A muffin and a scone together cost $\\$${a}$, and a muffin costs $\\$${b}$ more than a scone. Find both prices:`,
                `A muffin costs $x$ dollars and a scone costs $y$ dollars. Together they cost $\\$${a}$, and the muffin costs $\\$${b}$ more than the scone. Solve for both prices:`,
            ]);
            return { clue: `${lead}\n$x + y = ${a}$\n$x - y = ${b}$`, ...sol(x, y),
                worked: `Add the equations: $2x = ${a + b}$, so $x = ${x}$; then $y = ${a} - ${x} = ${y}$` };
        }
        const x = ri(rng, 1, 8), c = ri(rng, 1, 6), y = x + c, a = x + y;
        // Both equations mean something here: there are c more of the second kind than the first,
        // and a in total.
        const lead = rc(rng, [
            `A garden has $x$ rose bushes and $y$ tulip bushes. There are $${c}$ more tulip bushes than rose bushes, and $${a}$ bushes altogether. Solve for $x$ and $y$:`,
            `A class has $x$ boys and $y$ girls. There are $${c}$ more girls than boys, and $${a}$ students altogether. Find the number of each:`,
        ]);
        return { clue: `${lead}\n$y = x ${sgn(c)}$\n$x + y = ${a}$`, ...sol(x, y),
            worked: `Substitute $y = x ${sgn(c)}$ into $x + y = ${a}$: $2x ${sgn(c)} = ${a}$, so $x = ${x}$ and $y = ${x} ${sgn(c)} = ${y}$` };
    }

    if (diff === 'Medium') {
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const k = rc(rng, [2, 3]), a = rc(rng, [1, 2, 4, 5].filter(v => v !== k));
        const P = a * x + k * y, Q = x + y;
        // No story here: the equations are abstract, so the clue just asks for the solution.
        const lead = rc(rng, [
            'Solve these simultaneous equations:',
            'Solve simultaneously:',
            'Find $x$ and $y$ by solving these equations together:',
        ]);
        const first = `$${a === 1 ? '' : a}x + ${k}y = ${P}$`, second = `$x + y = ${Q}$`;
        const eqs = rng() < 0.5 ? `${second}\n${first}` : `${first}\n${second}`;
        return { clue: `${lead}\n${eqs}`, ...sol(x, y),
            worked: `Multiply $x + y = ${Q}$ by ${k}: $${k}x + ${k}y = ${k * Q}$; subtract from the first: $${a - k}x = ${P - k * Q}$, so $x = ${x}$ and $y = ${y}$` };
    }

    // Hard: one of six set-ups
    const kind = ri(rng, 0, 5);
    if (kind === 0) {
        const x = ri(rng, 2, 12), y = ri(rng, 2, 12);
        const pA = rc(rng, [6, 8, 10, 12]), pS = rc(rng, [3, 4, 5]), N = x + y, T = pA * x + pS * y;
        return { clue: `Adult tickets cost \\$${pA} and child tickets cost \\$${pS}. A total of ${N} tickets were sold for \\$${T}. Find the number of adult tickets, $x$, and child tickets, $y$.`,
            ...sol(x, y), worked: `$x + y = ${N}$ and $${pA}x + ${pS}y = ${T}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 1) {
        const x = ri(rng, 2, 9), y = ri(rng, 2, 9), N = x + y, V = 5 * x + 10 * y;
        return { clue: `A purse holds ${N} coins, all of them 5 cent or 10 cent coins, worth ${V} cents in total. Find $x$, the number of 5 cent coins, and $y$, the number of 10 cent coins.`,
            ...sol(x, y), worked: `$x + y = ${N}$ and $5x + 10y = ${V}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 2) {
        const y = ri(rng, 4, 15), N = ri(rng, 1, 6), x = 2 * y + N, S = x + y;
        return { clue: `The sum of their ages is ${S}. In ${N} ${N === 1 ? 'year' : 'years'}, the older person will be twice as old as the younger. Let $x$ be the older person's age and $y$ the younger person's age. Find $x$ and $y$.`,
            ...sol(x, y), worked: `$x + y = ${S}$ and $x - 2y = ${N}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 3) {
        const [a, b, L] = rc(rng, [[2, 3, 6], [3, 4, 12], [2, 5, 10]]);
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8), p = (L / a) * x + (L / b) * y, S = x + y;
        return { clue: `Solve simultaneously:\n$\\dfrac{x}{${a}} + \\dfrac{y}{${b}} = \\dfrac{${p}}{${L}}$\n$x + y = ${S}$`,
            ...sol(x, y), worked: `Multiply by ${L}: $${L / a}x + ${L / b}y = ${p}$ with $x + y = ${S}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 4) {
        const x = ri(rng, 2, 6), m = rc(rng, [2, 3]), a = ri(rng, 1, m * x - 1), y = m * x - a, S = x + y;
        return { clue: `Solve simultaneously:\n$y + ${a} = ${m}x$\n$x + y = ${S}$`,
            ...sol(x, y), worked: `Rearrange the first equation to $y = ${m}x ${sgn(-a)}$, then substitute into $x + y = ${S}$: $${m + 1}x ${sgn(-a)} = ${S}$, so $x = ${x}$ and $y = ${y}$` };
    }
    const x = ri(rng, 1, 6), y = ri(rng, 1, 6);
    const a = rc(rng, [2, 3, 4]), c = rc(rng, [2, 3]), b = rc(rng, [1, 2, 3]), d = rc(rng, [1, 2, 3]);
    const P = a * x + b * y, Q = c * x - d * y;
    return { clue: `Solve:\n$${a}x + ${b}y = ${P}$\n$${c}x - ${d}y = ${Q}$`, ...sol(x, y),
        worked: `Multiply the first equation by ${c} and the second by ${a}: $${a * c}x + ${b * c}y = ${P * c}$ and $${a * c}x - ${a * d}y = ${Q * a}$, then subtract: $${b * c + a * d}y = ${P * c - Q * a}$, so $y = ${y}$, then substitute into the first: $${a}x + ${b}(${y}) = ${P}$, so $${a}x = ${a * x}$ and $x = ${x}$` };
}

// ---- Stage 5 Path: change of subject (MA5-EQU-P-02) ----------------------
// Each formula carries its own rearrangement, so the answer is correct by
// construction; test/topics/stage5-path-algebra.test.mjs substitutes numbers
// into the clue and the answer to confirm it.
function _genChangeSubject(rng, diff) {
    const phrase = (v, f) => rc(rng, [
        `Make $${v}$ the subject of $${f}$.`,
        `Rearrange $${f}$ to make $${v}$ the subject.`,
        `Change the subject of $${f}$ to $${v}$.`,
        `Make $${v}$ the subject of the formula $${f}$.`,
        `Rearrange $${f}$ to give $${v}$ as the subject.`,
        `Express $${v}$ in terms of the other letters, given $${f}$.`,
    ]);
    const sgn = (n) => (n < 0 ? '-' : '+');
    // t: { v: subject, f: formula TeX, a: plain answer, d: TeX of the right-hand side, w: working }
    let t;
    if (diff === 'Easy') {
        // one operation. The numeric templates take k = 2..15 (56 formulas on top of the 7 fixed ones).
        const k = ri(rng, 2, 15);
        const numeric = [
            { v: 's', f: `T = ${k}s`, a: `s=T/${k}`, d: `\\dfrac{T}{${k}}`, w: `Divide both sides by $${k}$` },
            { v: 'x', f: `y = x + ${k}`, a: `x=y-${k}`, d: `y - ${k}`, w: `Subtract $${k}$ from both sides` },
            { v: 'x', f: `y = x - ${k}`, a: `x=y+${k}`, d: `y + ${k}`, w: `Add $${k}$ to both sides` },
            { v: 'x', f: `y = ${k}x`, a: `x=y/${k}`, d: `\\dfrac{y}{${k}}`, w: `Divide both sides by $${k}$` },
        ];
        t = rc(rng, [
            ...numeric,
            { v: 'r', f: 'C = 2\\pi r', a: 'r=C/(2π)', d: '\\dfrac{C}{2\\pi}', w: 'Divide both sides by $2\\pi$' },
            { v: 'u', f: 'v = u + at', a: 'u=v-at', d: 'v - at', w: 'Subtract $at$ from both sides' },
            { v: 'w', f: 'A = lw', a: 'w=A/l', d: '\\dfrac{A}{l}', w: 'Divide both sides by $l$' },
            { v: 'R', f: 'V = IR', a: 'R=V/I', d: '\\dfrac{V}{I}', w: 'Divide both sides by $I$' },
            { v: 'm', f: 'F = ma', a: 'm=F/a', d: '\\dfrac{F}{a}', w: 'Divide both sides by $a$' },
            { v: 'c', f: 'y = mx + c', a: 'c=y-mx', d: 'y - mx', w: 'Subtract $mx$ from both sides' },
            { v: 'x', f: `y = \\dfrac{x}{${k}}`, a: `x=${k}y`, d: `${k}y`, w: `Multiply both sides by $${k}$` },
        ]);
    } else if (diff === 'Medium') {
        // two steps, including a squared or square-rooted variable
        const p = ri(rng, 2, 9), q = ri(rng, 1, 12) * (rng() < 0.5 ? -1 : 1);
        const step = q > 0 ? `Subtract $${q}$ from both sides` : `Add $${-q}$ to both sides`;
        t = rc(rng, [
            { v: 'x', f: `y = ${p}x ${sgn(q)} ${Math.abs(q)}`, a: `x=(y${q > 0 ? '-' : '+'}${Math.abs(q)})/${p}`,
                d: `\\dfrac{y ${q > 0 ? '-' : '+'} ${Math.abs(q)}}{${p}}`, w: `${step}, then divide both sides by $${p}$` },
            { v: 'r', f: 'A = \\pi r^2', a: 'r=√(A/π)', d: '\\sqrt{\\dfrac{A}{\\pi}}', w: 'Divide both sides by $\\pi$, then take the square root' },
            { v: 'v', f: 'E = \\dfrac{1}{2}mv^2', a: 'v=√(2E/m)', d: '\\sqrt{\\dfrac{2E}{m}}', w: 'Multiply by $2$ and divide by $m$, then take the square root' },
            { v: 's', f: 'v^2 = u^2 + 2as', a: 's=(v^2-u^2)/(2a)', d: '\\dfrac{v^2 - u^2}{2a}', w: 'Subtract $u^2$, then divide by $2a$' },
            { v: 'h', f: 'V = \\pi r^2 h', a: 'h=V/(πr²)', d: '\\dfrac{V}{\\pi r^2}', w: 'Divide both sides by $\\pi r^2$' },
            { v: 'C', f: 'F = \\dfrac{9}{5}C + 32', a: 'C=5(F-32)/9', d: '\\dfrac{5(F - 32)}{9}', w: 'Subtract $32$, then multiply by $\\dfrac{5}{9}$' },
            { v: 'r', f: 'S = 4\\pi r^2', a: 'r=√(S/(4π))', d: '\\sqrt{\\dfrac{S}{4\\pi}}', w: 'Divide by $4\\pi$, then take the square root' },
            { v: 'h', f: 'A = \\dfrac{1}{2}(a + b)h', a: 'h=2A/(a+b)', d: '\\dfrac{2A}{a + b}', w: 'Multiply by $2$, then divide by $a + b$' },
        ]);
    } else {
        // Hard: the subject appears twice, or sits in a fraction
        const a = ri(rng, 1, 6), b = ri(rng, 1, 6), m = ri(rng, 1, 6), kk = ri(rng, 2, 6);
        const bY = b === 1 ? 'y' : `${b}y`, mY = m === 1 ? 'y' : `${m}y`;
        const twice = rng() < 0.5
            ? { A: 'a', B: 'b', C: 'c', D: 'd' } : { A: 'p', B: 'q', C: 'm', D: 'n' };
        t = rc(rng, [
            { v: 'x', f: `y = \\dfrac{x + ${a}}{x - ${b}}`, a: `x=(${bY}+${a})/(y-1)`, d: `\\dfrac{${bY} + ${a}}{y - 1}`,
                w: `Cross-multiply: $y(x - ${b}) = x + ${a}$, so $x(y - 1) = ${bY} + ${a}$` },
            { v: 'x', f: `${twice.A}x + ${twice.B} = ${twice.C}x + ${twice.D}`, a: `x=(${twice.D}-${twice.B})/(${twice.A}-${twice.C})`,
                d: `\\dfrac{${twice.D} - ${twice.B}}{${twice.A} - ${twice.C}}`,
                w: `Collect the $x$ terms: $(${twice.A} - ${twice.C})x = ${twice.D} - ${twice.B}$` },
            { v: 'c', f: 'a = \\dfrac{b + c}{d}', a: 'c=ad-b', d: 'ad - b', w: 'Multiply both sides by $d$, then subtract $b$' },
            { v: 'a', f: 's = ut + \\dfrac{1}{2}at^2', a: 'a=2(s-ut)/t^2', d: '\\dfrac{2(s - ut)}{t^2}',
                w: 'Subtract $ut$, then multiply by $2$ and divide by $t^2$' },
            { v: 'v', f: '\\dfrac{1}{f} = \\dfrac{1}{u} + \\dfrac{1}{v}', a: 'v=uf/(u-f)', d: '\\dfrac{uf}{u - f}',
                w: 'Combine the right side: $\\dfrac{1}{v} = \\dfrac{u - f}{uf}$, then invert' },
            { v: 'x', f: `y = \\dfrac{${kk}x}{x + ${m}}`, a: `x=${m}y/(${kk}-y)`, d: `\\dfrac{${mY}}{${kk} - y}`,
                w: `Cross-multiply: $y(x + ${m}) = ${kk}x$, so $x(${kk} - y) = ${mY}$` },
        ]);
    }
    return {
        clue: phrase(t.v, t.f),
        answer: t.a,
        answerDisplay: `$${t.v} = ${t.d}$`,
        worked: `${t.w}, so $${t.v} = ${t.d}$`,
    };
}

// ---- Stage 5 Path: cubic equations ax³ = k (MA5-EQU-P-01) ------------------
function _genCubic(rng, diff) {
    const sv = rc(rng, _solveVerbsFor('x'));
    if (diff === 'Easy') {
        // x³ = k, perfect cubes including negatives
        const n = rc(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
        const k = n * n * n;
        return { clue: `${sv}\n$x^3 = ${k}$`, answer: `x=${n}`, answerDisplay: `$x = ${n}$`,
            worked: `$(${n})^3 = ${k}$, so $x = ${n}$` };
    }
    if (diff === 'Medium') {
        // a x³ = k or a x³ + b = c, integer answers
        const a = rc(rng, [2, 3, 4, 5, 6, -2, -3, -4]);
        const n = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        const b = rng() < 0.5 ? 0 : rc(rng, [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9]);
        const cube = n * n * n, rhs = a * cube + b;
        const lhs = b === 0 ? `${a}x^3` : `${a}x^3 ${b < 0 ? '-' : '+'} ${Math.abs(b)}`;
        const aTex = a < 0 ? `(${a})` : `${a}`;
        return { clue: `${sv}\n$${lhs} = ${rhs}$`, answer: `x=${n}`, answerDisplay: `$x = ${n}$`,
            worked: b === 0
                ? `$x^3 = ${rhs} \\div ${aTex} = ${cube}$, so $x = ${n}$`
                : `$${a}x^3 = ${rhs} ${b > 0 ? '-' : '+'} ${Math.abs(b)} = ${a * cube}$, so $x^3 = ${cube}$ and $x = ${n}$` };
    }
    // Hard: non-perfect cube to 2 d.p. (trailing zeros kept), (x - p)³ = k, or a cube's side from its volume
    const kind = ri(rng, 0, 2);
    const roundable = (v) => !_nearTie(v);
    if (kind === 2) {
        let k = null;
        for (let i = 0; i < 60 && k == null; i++) {
            const c = ri(rng, 2, 999), r = Math.cbrt(c);
            if (Math.round(r) ** 3 !== c && r >= 1.5 && roundable(r)) k = c;
        }
        if (k == null) return null;
        const s = fixedHU(Math.cbrt(k), 2);
        return { clue: `A cube has a volume of $${k}\\text{ cm}^3$. Find its side length, correct to 2 decimal places.`,
            answer: s, answerDisplay: `$${s}\\text{ cm}$`,
            worked: `Side $= \\sqrt[3]{${k}} \\approx ${s}$ cm` };
    }
    if (kind === 1) {
        const p = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        let k = null, total = null;
        for (let i = 0; i < 60 && k == null; i++) {
            const c = ri(rng, 2, 500), r = Math.cbrt(c);
            if (Math.round(r) ** 3 !== c && roundable(p + r)) { k = c; total = p + r; }
        }
        if (k == null) return null;
        const s = fixedHU(total, 2);
        return { clue: `${sv}\n$(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})^3 = ${k}$\nGive your answer correct to 2 decimal places.`,
            answer: `x=${s}`, answerDisplay: `$x \\approx ${s}$`,
            worked: `$x = ${p} + \\sqrt[3]{${k}} \\approx ${s}$` };
    }
    let k = null;
    for (let i = 0; i < 60 && k == null; i++) {
        const c = ri(rng, 2, 999), r = Math.cbrt(c);
        if (Math.round(r) ** 3 !== c && r >= 1.5 && roundable(r)) k = c;
    }
    if (k == null) return null;
    const s = fixedHU(Math.cbrt(k), 2);
    return { clue: `${sv}\n$x^3 = ${k}$\nGive your answer correct to 2 decimal places.`,
        answer: `x=${s}`, answerDisplay: `$x \\approx ${s}$`,
        worked: `$x = \\sqrt[3]{${k}} \\approx ${s}$` };
}

// Hard substitution: the formula gives a negative value, has the letter in a bracket or taken away, or its
// result is needed for a second question. Each takes at most two steps to solve (Stage 4).
const HARD_FORMULAS = [
    function braking(rng) {
        const a = -ri(rng, 2, 6), t = ri(rng, 2, 6), v = ri(rng, 0, 12), u = v - a * t;
        return {
            clue: rc(rng, [
                `A car brakes from $u = ${u}$ m/s to $v = ${v}$ m/s in $t = ${t}$ seconds. Use $v = u + at$ to find $a$.`,
                `Using $v = u + at$, find $a$ when $u = ${u}$, $v = ${v}$ and $t = ${t}$.`,
            ]),
            answer: String(a), answerDisplay: `$a = ${a}$`,
            worked: `$${v} = ${u} + ${t}a$, so $${t}a = ${v - u}$ and $a = ${a}$, which is negative because the speed goes down`,
        };
    },
    function angleSum(rng) {
        const n = ri(rng, 5, 20), S = 180 * (n - 2);
        return {
            clue: rc(rng, [
                `The angles of a polygon with $n$ sides add to $S = 180(n - 2)$ degrees. Find $n$ when $S = ${S}$.`,
                `How many sides does a polygon have when its angles add to $${S}$°? Use $S = 180(n - 2)$.`,
            ]),
            answer: String(n), answerDisplay: `$n = ${n}$`,
            worked: `$${S} = 180(n - 2)$, so $n - 2 = ${n - 2}$ and $n = ${n}$`,
        };
    },
    function burningDown(rng) {
        const r = ri(rng, 2, 4), t = ri(rng, 2, 8), h = ri(rng, 0, 9), H = h + r * t;
        return {
            clue: h ? `The height of a burning candle is $h = ${H} - ${r}t$ cm after $t$ hours. After how many hours is it $${h}$ cm tall?`
                : `A candle is $h = ${H} - ${r}t$ cm tall after $t$ hours. How many hours does it take to burn out?`,
            answer: String(t), answerDisplay: `$${t}$ hours`,
            worked: `$${h} = ${H} - ${r}t$, so $-${r}t = ${h - H}$ and $t = ${t}$ hours`,
        };
    },
    function moreGuests(rng) {
        const rate = ri(rng, 8, 25), fee = 5 * ri(rng, 8, 40), n = ri(rng, 10, 30), k = ri(rng, 3, 15), [lo, hi] = [rate * n + fee, rate * (n + k) + fee];
        return {
            clue: rc(rng, [
                `A party for $n$ guests costs $C = ${rate}n + ${fee}$ dollars. How many more guests can come for $\\$${hi}$ than for $\\$${lo}$?`,
                `The cost of printing $n$ shirts is $C = ${rate}n + ${fee}$ dollars. Find $n$ for a cost of $\\$${lo}$ and for a cost of $\\$${hi}$. What is the difference?`,
            ]),
            answer: String(k), answerDisplay: `$${k}$`,
            worked: `$${rate}n + ${fee} = ${hi}$ gives $n = ${n + k}$, and $${rate}n + ${fee} = ${lo}$ gives $n = ${n}$. The difference is $${n + k} - ${n} = ${k}$`,
        };
    },
    function thenArea(rng) {
        const w = ri(rng, 3, 12), l = w + ri(rng, 1, 10), P = 2 * (l + w);
        return {
            clue: rc(rng, [
                `A rectangle is $l = ${l}$ cm long and its perimeter is $${P}$ cm. Use $P = 2(l + w)$ to find $w$, then find its area.`,
                `Use $P = 2(l + w)$ to find the width of a rectangle with $P = ${P}$ cm and $l = ${l}$ cm. What is the area of the rectangle?`,
            ]),
            answer: `w = ${w}, area = ${l * w}`, answerDisplay: `$w = ${w}$, area $${l * w}$ cm²`,
            worked: `$${P} = 2(${l} + w)$, so $${l} + w = ${P / 2}$ and $w = ${w}$. The area is $${l} \\times ${w} = ${l * w}$ cm²`,
        };
    },
];
// Three steps, so Stage 5 only: a parallel side of a trapezium from its area.
function trapeziumSide(rng) {
    const h = 2 * ri(rng, 2, 7), a = ri(rng, 3, 15), b = ri(rng, 3, 15), A = h / 2 * (a + b);
    if (a === b) return null;
    return {
        clue: rc(rng, [
            `A trapezium has an area of $${A}$ cm² and a height of $${h}$ cm. One parallel side is $b = ${b}$ cm. Use $A = \\frac{1}{2}(a + b)h$ to find the other, $a$.`,
            `Using $A = \\frac{1}{2}(a + b)h$, find $a$ when $A = ${A}$, $b = ${b}$ and $h = ${h}$.`,
        ]),
        answer: String(a), answerDisplay: `$a = ${a}$`,
        worked: `$${A} = \\frac{1}{2}(a + ${b}) \\times ${h}$, so $${h / 2}(a + ${b}) = ${A}$, $a + ${b} = ${a + b}$ and $a = ${a}$`,
    };
}

export function genEquations(rng, diff, allowedOps, ctx) {
    const ALL = ['one-step', 'two-step', 'both-sides', 'brackets', 'substitution',
                 'fractions', 'quadratic-square', 'inequalities', 'simultaneous',
                 'complete-square', 'quad-formula', 'simultaneous-nonlinear',
                 'change-subject', 'cubic-equations'];
    const pool = ALL.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    // simultaneous equations in context (Algebra keeps the bare pairs)
    if (op === 'simultaneous') return _genEquationsSimultaneous(rng, diff);
    if (op === 'complete-square') return _genCompleteSquare(rng, diff);
    if (op === 'quad-formula') return _genQuadFormula(rng, diff);
    if (op === 'simultaneous-nonlinear') return _genSimultaneousNonlinear(rng, diff);
    if (op === 'change-subject') return _genChangeSubject(rng, diff);
    if (op === 'cubic-equations') return _genCubic(rng, diff);
    const v = rc(rng, ALGEBRA_VARS);
    const sv = rc(rng, _solveVerbsFor(v));
    // render "+ n" / "- |n|" so a negative constant never prints as "+ -5"
    const pm = (n) => n < 0 ? `- ${-n}` : `+ ${n}`;

    // -------- quadratic of the form x² = a  (MA4-EQU-C-01: ax² = c) --------
    if (op === 'quadratic-square') {
        if (diff === 'Hard') {
            // a x² = c with both perfect squares, so each root is a fraction in lowest terms
            const p = ri(rng, 1, 10), q = ri(rng, 2, 9);
            if (gcd(p, q) !== 1) return null;
            const a = q * q, c = p * p;
            return {
                clue: `${sv}\n$${a}${v}^2 = ${c}$`,
                answer: `±${p}/${q}`,
                answerDisplay: `$${v} = \\pm \\frac{${p}}{${q}}$`,
                worked: `$${v}^2 = \\frac{${c}}{${a}}$, so $${v} = \\pm\\sqrt{\\frac{${c}}{${a}}} = \\pm \\frac{${p}}{${q}}$`,
            };
        }
        const root = ri(rng, 2, 12), sq = root * root; // perfect square → exact ±root
        if (diff === 'Medium') {
            const a = ri(rng, 2, 6);
            return {
                clue: `${sv}\n$${a}${v}^2 = ${a * sq}$`,
                answer: `±${root}`,
                answerDisplay: `$${v} = \\pm ${root}$`,
                worked: `$${v}^2 = ${a * sq} \\div ${a} = ${sq}$, so $${v} = \\pm\\sqrt{${sq}} = \\pm ${root}$`,
            };
        }
        return {
            clue: `${sv}\n$${v}^2 = ${sq}$`,
            answer: `±${root}`,
            answerDisplay: `$${v} = \\pm ${root}$`,
            worked: `$${v} = \\pm\\sqrt{${sq}} = \\pm ${root}$ (a positive and a negative root)`,
        };
    }

    // -------- one-step:  x + a = b,  ax = b,  x/a = b --------
    if (op === 'one-step') {
        if (diff === 'Easy') {
            const ans = ri(rng, 1, 20), a = ri(rng, 1, 15);
            if (rng() < 0.5) {
                return { clue: `${sv}\n$${v} + ${a} = ${ans + a}$`, answer: String(ans),
                    answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans + a} - ${a} = ${ans}$` };
            }
            return { clue: `${sv}\n$${v} - ${a} = ${ans - a}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans - a} + ${a} = ${ans}$` };
        }
        if (diff === 'Medium') {
            const ans = ri(rng, 2, 12), a = ri(rng, 2, 9);
            if (rng() < 0.5) {
                return { clue: `${sv}\n$${a}${v} = ${a * ans}$`, answer: String(ans),
                    answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${a * ans} \\div ${a} = ${ans}$` };
            }
            return { clue: `${sv}\n$\\dfrac{${v}}{${a}} = ${ans}$`, answer: String(a * ans),
                answerDisplay: `$${v} = ${a * ans}$`, worked: `$${v} = ${ans} \\times ${a} = ${a * ans}$` };
        }
        // Hard: the unknown is on the right, or the coefficient is negative, so
        // the answer can be negative. Forms: x + a = b (negative answer),
        // -ax = b, b = -ax (unknown on the right) and b = x / a (a negative
        // answer from a division on the right).
        const ans = ri(rng, 1, 12), a = ri(rng, 2, 9);
        const form = ri(rng, 0, 3);
        if (form === 0) {
            return { clue: `${sv}\n$${v} + ${a} = ${a - ans}$`, answer: String(-ans),
                answerDisplay: `$${v} = ${-ans}$`, worked: `$${v} = ${a - ans} - ${a} = ${-ans}$` };
        }
        if (form === 1) {
            // worded: a number multiplied by a negative gives a positive result
            return { clue: `${sv}\nA number $${v}$ is multiplied by $-${a}$ to give $${a * ans}$.`, answer: String(-ans),
                answerDisplay: `$${v} = ${-ans}$`,
                worked: `$-${a}${v} = ${a * ans}$, so $${v} = ${a * ans} \\div (-${a}) = ${-ans}$` };
        }
        if (form === 2) {
            // unknown on the right: the constant is first, with a negative coefficient
            return { clue: `${sv}\n$${-a * ans} = -${a}${v}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${-a * ans} \\div (-${a}) = ${ans}$` };
        }
        // unknown on the right of a division by a negative number
        return { clue: `${sv}\n$${-ans} = \\dfrac{${v}}{${-a}}$`, answer: String(-ans * -a),
            answerDisplay: `$${v} = ${-ans * -a}$`, worked: `$${v} = ${-ans} \\times (-${a}) = ${-ans * -a}$` };
    }

    // -------- two-step:  ax + b = c,  x/a + b = c --------
    if (op === 'two-step') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 5), ans = ri(rng, 1, 10), b = ri(rng, 1, 12);
            return { clue: `${sv}\n$${a}${v} + ${b} = ${a * ans + b}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${a}${v} = ${a * ans + b} - ${b} = ${a * ans}$, so $${v} = ${ans}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                const a = ri(rng, 2, 8), ans = ri(rng, 2, 12), b = ri(rng, 2, 20);
                return { clue: `${sv}\n$${a}${v} - ${b} = ${a * ans - b}$`, answer: String(ans),
                    answerDisplay: `$${v} = ${ans}$`,
                    worked: `$${a}${v} = ${a * ans - b} + ${b} = ${a * ans}$, so $${v} = ${ans}$` };
            }
            // x/a + b = c
            const a = ri(rng, 2, 6), t = ri(rng, 2, 9), b = ri(rng, 1, 12);
            const x = a * t, c = t + b;
            return { clue: `${sv}\n$\\dfrac{${v}}{${a}} + ${b} = ${c}$`, answer: String(x),
                answerDisplay: `$${v} = ${x}$`,
                worked: `$\\frac{${v}}{${a}} = ${c} - ${b} = ${t}$, so $${v} = ${t} \\times ${a} = ${x}$` };
        }
        // Hard: ax + b = c with a negative solution
        const a = ri(rng, 3, 9), ans = ri(rng, 1, 10), b = ri(rng, 5, 30);
        const rhs = a * (-ans) + b;
        return { clue: `${sv}\n$${a}${v} + ${b} = ${rhs}$`, answer: String(-ans),
            answerDisplay: `$${v} = ${-ans}$`,
            worked: `$${a}${v} = ${rhs} - ${b} = ${a * (-ans)}$, so $${v} = ${-ans}$` };
    }

    // -------- variables on both sides:  ax + b = cx + d --------
    if (op === 'both-sides') {
        if (diff === 'Hard') {
            // Hard: form the equation from a worded comparison of two costs, then solve it
            // for a positive whole number of units (the Medium "Solve for x" sentence is not used).
            const aH = ri(rng, 3, 9), cH = ri(rng, 1, aH - 1), bH = ri(rng, 1, 20);
            const nH = ri(rng, 2, 12), dH = (aH - cH) * nH + bH;
            const phH = rc(rng, [
                `A gym charges a $\\$${bH}$ joining fee plus $\\$${aH}$ per visit. Another gym charges $\\$${dH}$ plus $\\$${cH}$ per visit. After how many visits do the two gyms cost the same?`,
                `Plan A costs $\\$${bH}$ to join plus $\\$${aH}$ per month. Plan B costs $\\$${dH}$ to join plus $\\$${cH}$ per month. For how many months do the two plans cost the same?`,
                `Taxi A charges a $\\$${bH}$ flagfall plus $\\$${aH}$ per km. Taxi B charges $\\$${dH}$ plus $\\$${cH}$ per km. How many km gives the same fare?`,
                `Two printers have costs $\\$${bH} + \\$${aH}n$ and $\\$${dH} + \\$${cH}n$ for $n$ pages. For how many pages are the costs equal?`,
                `A mobile plan costs $\\$${bH}$ setup plus $\\$${aH}$ each week, and a rival plan costs $\\$${dH}$ setup plus $\\$${cH}$ each week. After how many weeks are their totals equal?`,
                `Cost A is $${aH}n + ${bH}$ dollars and cost B is $${cH}n + ${dH}$ dollars, where $n$ is the number of items. Find $n$ when the costs are equal.`,
                `Gym A charges a $\\$${bH}$ joining fee and $\\$${aH}$ per visit. Gym B charges a $\\$${dH}$ joining fee and $\\$${cH}$ per visit. How many visits make the total cost the same at both gyms?`,
                `A phone company charges a $\\$${bH}$ connection fee and $\\$${aH}$ per gigabyte. A second company charges a $\\$${dH}$ connection fee and $\\$${cH}$ per gigabyte. After how many gigabytes do the two companies charge the same amount?`,
                `A pottery class costs $\\$${bH}$ to enrol plus $\\$${aH}$ per session. A rival class costs $\\$${dH}$ to enrol plus $\\$${cH}$ per session. After how many sessions do the two classes cost the same?`,
                `Hire firm X charges a $\\$${bH}$ fee plus $\\$${aH}$ per day. Firm Y charges $\\$${dH}$ plus $\\$${cH}$ per day. How many days give the same total cost?`,
                `A dance studio charges $\\$${bH}$ to join and $\\$${aH}$ per lesson. A second studio charges $\\$${dH}$ to join and $\\$${cH}$ per lesson. After how many lessons do both studios cost the same?`,
            ]);
            return { clue: phH, answer: String(nH), answerDisplay: `$${nH}$`,
                worked: `Equal costs: $${aH}n + ${bH} = ${cH}n + ${dH}$, then ${bothSidesWorked('n', aH, bH, cH, dH)}` };
        }
        const ans = ri(rng, 1, diff === 'Easy' ? 8 : 12);
        const a = ri(rng, 3, 9);
        const c = ri(rng, 1, a - 1);
        const b = ri(rng, 1, diff === 'Easy' ? 10 : 20);
        const d = (a - c) * ans + b;
        if (d === 0) return null; // avoid a "+ 0" RHS constant
        return { clue: `${sv}\n$${a}${v} + ${b} = ${c}${v} ${pm(d)}$`, answer: String(ans),
            answerDisplay: `$${v} = ${ans}$`,
            worked: bothSidesWorked(v, a, b, c, d) };
    }

    // -------- brackets:  a(x + b) = c  (Hard adds both sides) --------
    if (op === 'brackets') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 6), ans = ri(rng, 1, 9), b = ri(rng, 1, 8);
            const rhs = a * (ans + b);
            return { clue: `${sv}\n$${a}(${v} + ${b}) = ${rhs}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${v} + ${b} = ${rhs} \\div ${a} = ${ans + b}$, so $${v} = ${ans}$` };
        }
        if (diff === 'Medium') {
            const a = ri(rng, 2, 7), ans = ri(rng, 2, 10), b = ri(rng, 1, 6);
            const rhs = a * (ans - b);
            return { clue: `${sv}\n$${a}(${v} - ${b}) = ${rhs}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${v} - ${b} = ${rhs} \\div ${a} = ${ans - b}$, so $${v} = ${ans}$` };
        }
        if (ctx?.stage === 'Stage 4') {
            // Stage 4 (two steps at most): a negative factor outside the bracket, so the
            // answer takes one division and one subtraction.
            const a = ri(rng, 2, 6), ans = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 12), b = ri(rng, 1, 8);
            const rhs = -a * (ans + b);
            if (rhs === 0) return null;
            return { clue: `${sv}\n$-${a}(${v} + ${b}) = ${rhs}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${v} + ${b} = ${rhs} \\div (-${a}) = ${ans + b}$, so $${v} = ${ans}$` };
        }
        // Hard: a(x + b) = cx + d
        const a = ri(rng, 3, 6), ans = ri(rng, 1, 8), b = ri(rng, 1, 7);
        const c = ri(rng, 1, a - 1);
        const d = (a - c) * ans + a * b;
        return { clue: `${sv}\n$${a}(${v} + ${b}) = ${c}${v} + ${d}$`, answer: String(ans),
            answerDisplay: `$${v} = ${ans}$`,
            worked: `Expand: $${a}${v} + ${a * b} = ${c}${v} + ${d}$, then ${bothSidesWorked(v, a, a * b, c, d)}` };
    }

    // -------- equations with substitution: sub known values into a
    //          formula / relationship, then solve for the unknown --------
    if (op === 'substitution') {
        if (diff === 'Easy') {
            if (rng() < 0.3) {
                // d = s t, solve for s
                const s = ri(rng, 2, 9), t = ri(rng, 2, 12), d = s * t;
                return {
                    clue: rc(rng, [
                        `Using $d = st$ (distance = speed × time), find $s$ when $d = ${d}$ and $t = ${t}$.`,
                        `Using $d = st$, find $s$ when $d = ${d}$ and $t = ${t}$.`,
                        `Given $d = st$ (distance = speed × time), find $s$ when $d = ${d}$ and $t = ${t}$.`,
                        `Use $d = st$ to find the speed $s$ when $d = ${d}$ and $t = ${t}$.`,
                        `Find the speed $s$ in $d = st$ when $d = ${d}$ and $t = ${t}$.`,
                        `Given $d = st$, find $s$ if the distance $d = ${d}$ and the time $t = ${t}$.`,
                    ]),
                    answer: String(s), answerDisplay: `$s = ${s}$`,
                    worked: `$${d} = s \\times ${t}$, so $s = ${d} \\div ${t} = ${s}$`,
                };
            }
            const [fv, iv] = rc(rng, SUBST_PAIRS);
            const a = ri(rng, 2, 6), x = ri(rng, 1, 9), b = ri(rng, 1, 12);
            const y = a * x + b;
            const clue = rc(rng, [
                `Given $${fv} = ${a}${iv} + ${b}$, find $${iv}$ when $${fv} = ${y}$.`,
                `If $${fv} = ${a}${iv} + ${b}$ and $${fv} = ${y}$, find $${iv}$.`,
                `Substitute $${fv} = ${y}$ into $${fv} = ${a}${iv} + ${b}$ and solve for $${iv}$.`,
            ]);
            return { clue, answer: String(x), answerDisplay: `$${iv} = ${x}$`,
                worked: `$${y} = ${a}${iv} + ${b}$, $${a}${iv} = ${y - b}$, so $${iv} = ${x}$` };
        }
        if (diff === 'Medium') {
            const kind = rng();
            if (kind < 0.33) {
                // A = 1/2 b h, solve for h (b chosen even → integer answer)
                const b = ri(rng, 1, 7) * 2, h = ri(rng, 2, 12);
                const A = b * h / 2;
                return {
                    clue: rc(rng, [
                        `The area of a triangle is $A = \\dfrac{1}{2}bh$. Find $h$ when $A = ${A}$ and $b = ${b}$.`,
                        `Using $A = \\dfrac{1}{2}bh$, find $h$ when $A = ${A}$ and $b = ${b}$.`,
                        `Given $A = \\dfrac{1}{2}bh$, find $h$ when $A = ${A}$ and $b = ${b}$.`,
                        `The area of a triangle is given by $A = \\dfrac{1}{2}bh$. Find $h$ when $A = ${A}$ and $b = ${b}$.`,
                        `A triangle has area $A = ${A}$ and base $b = ${b}$. Using $A = \\dfrac{1}{2}bh$, find its height $h$.`,
                        `Using $A = \\dfrac{1}{2}bh$ with $A = ${A}$ and $b = ${b}$, find the height $h$ of the triangle.`,
                    ]),
                    answer: String(h), answerDisplay: `$h = ${h}$`,
                    worked: `$${A} = \\frac{1}{2}(${b})h = ${b / 2}h$, so $h = ${A} \\div ${b / 2} = ${h}$`,
                };
            }
            if (kind < 0.66) {
                // v = u + at, solve for a
                const u = ri(rng, 1, 12), a = ri(rng, 2, 8), t = ri(rng, 2, 9);
                const vv = u + a * t;
                return {
                    clue: rc(rng, [
                        `Using $v = u + at$, find $a$ when $v = ${vv}$, $u = ${u}$ and $t = ${t}$.`,
                        `Given $v = u + at$, find $a$ when $v = ${vv}$, $u = ${u}$ and $t = ${t}$.`,
                        `If $v = u + at$, $v = ${vv}$, $u = ${u}$ and $t = ${t}$, find $a$.`,
                        `Find $a$ in $v = u + at$ when $v = ${vv}$, $u = ${u}$ and $t = ${t}$.`,
                    ]),
                    answer: String(a), answerDisplay: `$a = ${a}$`,
                    worked: `$${vv} = ${u} + ${t}a$, $${t}a = ${vv - u}$, so $a = ${a}$`,
                };
            }
            // P = 2(l + w), solve for l
            let l = ri(rng, 2, 15), w = ri(rng, 1, 12);
            if (w > l) [l, w] = [w, l];   // length >= width
            const P = 2 * (l + w);
            return {
                clue: rc(rng, [
                    `A rectangle has perimeter $P = 2(l + w)$. Find $l$ when $P = ${P}$ and $w = ${w}$.`,
                    `The perimeter of a rectangle is given by $P = 2(l + w)$. Find $l$ when $P = ${P}$ and $w = ${w}$.`,
                    `Using $P = 2(l + w)$, find $l$ when $P = ${P}$ and $w = ${w}$.`,
                ]),
                answer: String(l), answerDisplay: `$l = ${l}$`,
                worked: `$${P} = 2(l + ${w})$, $l + ${w} = ${P / 2}$, so $l = ${l}$`,
            };
        }
        return rc(rng, ctx?.stage === 'Stage 4' ? HARD_FORMULAS : [...HARD_FORMULAS, trapeziumSide])(rng);
    }

    // -------- equations with fractions (Stage 5) --------
    if (op === 'fractions') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 6), t = ri(rng, 2, 9), b = ri(rng, 1, 10);
            const x = a * t, c = t + b;
            return { clue: `${sv}\n$\\dfrac{${v}}{${a}} + ${b} = ${c}$`, answer: String(x),
                answerDisplay: `$${v} = ${x}$`,
                worked: `$\\frac{${v}}{${a}} = ${c} - ${b} = ${t}$, so $${v} = ${t} \\times ${a} = ${x}$` };
        }
        if (diff === 'Medium') {
            const b = ri(rng, 2, 6), c = ri(rng, 2, 9), a = ri(rng, 1, 10);
            const x = b * c - a;
            return { clue: `${sv}\n$\\dfrac{${v} + ${a}}{${b}} = ${c}$`, answer: String(x),
                answerDisplay: `$${v} = ${x}$`,
                worked: `$${v} + ${a} = ${c} \\times ${b} = ${b * c}$, so $${v} = ${b * c} - ${a} = ${x}$` };
        }
        if (ctx?.stage === 'Stage 4') {
            // Stage 4 (two steps at most): a negative fraction of x, -x/a + b = c, so
            // x = a(b - c): subtract b, then multiply by -a.
            const a = ri(rng, 2, 6), m = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 9), c = ri(rng, 1, 12);
            const b = c + m;
            if (b === 0) return null;
            const bs = b < 0 ? `- ${-b}` : `+ ${b}`;
            const xs = a * m;
            return { clue: `${sv}\n$-\\dfrac{${v}}{${a}} ${bs} = ${c}$`, answer: String(xs),
                answerDisplay: `$${v} = ${xs}$`,
                worked: `$-\\dfrac{${v}}{${a}} = ${c - b}$, so $\\dfrac{${v}}{${a}} = ${m}$ and $${v} = ${a} \\times ${m < 0 ? `(${m})` : m} = ${xs}$` };
        }
        // Hard: (ax + b)/c = d
        const aa = ri(rng, 2, 5), cc = ri(rng, 2, 5), x = ri(rng, 2, 8), d = ri(rng, 2, 9);
        const b = cc * d - aa * x;
        if (b < 1) return null; // keep the constant positive; engine retries
        return { clue: `${sv}\n$\\dfrac{${aa}${v} + ${b}}{${cc}} = ${d}$`, answer: String(x),
            answerDisplay: `$${v} = ${x}$`,
            worked: `$${aa}${v} + ${b} = ${cc} \\times ${d} = ${cc * d}$, $${aa}${v} = ${cc * d - b}$, so $${v} = ${x}$` };
    }

    // -------- linear inequalities (Stage 5) --------
    if (op === 'inequalities') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 6), x = ri(rng, 1, 9), b = ri(rng, 1, 12);
            const c = a * x + b;
            const lt = rng() < 0.5, sign = lt ? '<' : '>';
            return { clue: `${rc(rng, ['Solve the inequality:', 'Solve:'])}\n$${a}${v} + ${b} ${sign} ${c}$`,
                answer: `${v}${sign}${x}`, answerDisplay: `$${v} ${sign} ${x}$`,
                worked: `$${a}${v} ${sign} ${c} - ${b} = ${c - b}$, so $${v} ${sign} ${x}$` };
        }
        if (diff === 'Medium') {
            const a = ri(rng, 2, 6), x = ri(rng, 1, 9), b = ri(rng, 1, 12);
            if (rng() < 0.5) {
                // subtraction: a·v − b </> c
                const c = a * x - b;
                const lt = rng() < 0.5, sign = lt ? '<' : '>';
                return { clue: `Solve:\n$${a}${v} - ${b} ${sign} ${c}$`,
                    answer: `${v}${sign}${x}`, answerDisplay: `$${v} ${sign} ${x}$`,
                    worked: `$${a}${v} ${sign} ${c} + ${b} = ${c + b}$, so $${v} ${sign} ${x}$` };
            }
            // dividing by a negative reverses the inequality: −a·v + b </> c
            const c = -a * x + b;
            const lt = rng() < 0.5, sign = lt ? '<' : '>', flip = lt ? '>' : '<';
            return { clue: `Solve:\n$-${a}${v} + ${b} ${sign} ${c}$`,
                answer: `${v}${flip}${x}`, answerDisplay: `$${v} ${flip} ${x}$`,
                worked: `$-${a}${v} ${sign} ${c - b}$; dividing by $-${a}$ reverses the sign, so $${v} ${flip} ${x}$` };
        }
        // Hard: compound inequality  lo < a·v + b < hi
        const a = ri(rng, 2, 5), b = ri(rng, 1, 8);
        const xl = ri(rng, 1, 5), xh = xl + ri(rng, 2, 5);
        const lo = a * xl + b, hi = a * xh + b;
        return { clue: `Solve the inequality:\n$${lo} < ${a}${v} + ${b} < ${hi}$`,
            answer: `${xl}<${v}<${xh}`, answerDisplay: `$${xl} < ${v} < ${xh}$`,
            worked: `Subtract ${b}: $${lo - b} < ${a}${v} < ${hi - b}$; divide by ${a}: $${xl} < ${v} < ${xh}$` };
    }

    return null;
}
