// =============================================================

// generators/mathsQuestionGen.js
// Local maths question generator — no API required.
// Produces clue bank entries for: integers, decimals, rounding,
// fractions, percentages, algebra, statistics, financial maths,
// geometry.
// =============================================================

import { SUB_OPS, isSubOpAllowed } from './subOps.js';
import {
    mulberry32, ri, rc, resetFresh, polyStr, par,
    CALC_VERBS, SOLVE_VERBS, gcd, lcm, simplify, mcq,
    eqChain, fixedHU
} from './genUtils.js';
import { aAn } from './genUtils.js';
import { EXAM_OPS, EXAM_SHARE } from './exam/index.js';
import { repeatKey } from './repeatKey.js';
import { finishQuestion, isPrintableAnswer } from './engine/postprocess.js';
import { questionFamily, createVarietyGuard } from './engine/variety.js';
import { ALGEBRA_VARS, SUBST_PAIRS, _linEqStr, _solveVerbsFor } from './shared/algebra.js';
import { _nearTie } from './shared/number.js';
import { _filterTypes, _pickType } from './shared/opPicker.js';
import { _surd, _surdStr } from './shared/surds.js';
import { genGeometry } from './topics/measurement/geometryEngine.js';
import { genDecimals } from './topics/number/decimals.js';
import { genFractions } from './topics/number/fractions.js';
import { genIntegers } from './topics/number/integers.js';
import { genPercentages } from './topics/number/percentages.js';
import { genRatiosRates } from './topics/number/ratiosRates.js';
import { genRounding } from './topics/number/rounding.js';
import { genDataViz } from './topics/statistics/dataViz.js';
import { genProbability } from './topics/statistics/probability.js';
import { genStatistics } from './topics/statistics/statistics.js';
import { genFinancial } from './topics/finance/financial.js';
import { genArea } from './topics/measurement/area.js';
import { genLength } from './topics/measurement/length.js';
import { genProperties } from './topics/measurement/properties.js';
import { genPythagoras } from './topics/measurement/pythagoras.js';
import { genTime } from './topics/measurement/time.js';
import { genTrigonometry } from './topics/measurement/trigonometry.js';
import { genVolume } from './topics/measurement/volume.js';


// SUB_OPS (selectable sub-operations per topic) lives in ./subOps.js and is
// re-exported here so existing importers keep working.
export { SUB_OPS };


// ============================================================
// ALGEBRA (Stage 4 core)
// ============================================================
function _genAlgebraCore(rng, diff, allowedOps) {
    const maps = {
        Easy:   { 'solve': [0, 1, 2] },
        Medium: { 'solve': [0, 1, 2, 3], 'substitution': [4] },
        Hard:   { 'solve': [0, 1, 2], 'substitution': [3] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 2 : diff === 'Medium' ? 4 : 3);
    if (type === -1) return null;

    const v = rc(rng, ALGEBRA_VARS);
    const solveVerb = rc(rng, _solveVerbsFor(v));

    if (diff === 'Easy') {
        if (type === 0) {
            const ans = ri(rng, 1, 25), a = ri(rng, 2, 30);
            // ~40% subtraction variant
            if (rng() < 0.4) {
                if (rng() < 0.35) {
                    const clue = rc(rng, [
                        `A number decreased by $${a}$ equals $${ans - a}$. Find the number.`,
                        `When $${a}$ is subtracted from a number, the result is $${ans - a}$. What is the number?`,
                        `A number minus $${a}$ gives $${ans - a}$. Find the number.`,
                    ]);
                    return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans - a} + ${a} = ${ans}$` };
                }
                return { clue: `${solveVerb}\n$${v} - ${a} = ${ans - a}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans - a} + ${a} = ${ans}$` };
            }
            if (rng() < 0.35) {
                const clue = rc(rng, [
                    `A number increased by $${a}$ equals $${ans + a}$. Find the number.`,
                    `When $${a}$ is added to a number, the result is $${ans + a}$. What is the number?`,
                    `A number plus $${a}$ gives $${ans + a}$. Find the number.`,
                    `Think of a number. Add $${a}$. The answer is $${ans + a}$. What is the number?`,
                ]);
                return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans + a} - ${a} = ${ans}$` };
            }
            return { clue: `${solveVerb}\n$${v} + ${a} = ${ans + a}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans + a} - ${a} = ${ans}$` };
        }
        if (type === 1) {
            const a = ri(rng, 2, 12), ans = ri(rng, 2, 15);
            if (rng() < 0.35) {
                const clue = rc(rng, [
                    `A number multiplied by $${a}$ gives $${a * ans}$. Find the number.`,
                    `When a number is multiplied by $${a}$, the result is $${a * ans}$. What is the number?`,
                    `$${a}$ times a number equals $${a * ans}$. Find the number.`,
                    `Think of a number. Multiply it by $${a}$. The answer is $${a * ans}$. What is the number?`,
                ]);
                return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${a * ans} \\div ${a} = ${ans}$` };
            }
            return { clue: `${solveVerb}\n$${a}${v} = ${a * ans}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${a * ans} \\div ${a} = ${ans}$` };
        }
        // type 2: simple two-step ax + b = c
        const a2 = ri(rng, 2, 4), ans2 = ri(rng, 1, 8), b2 = ri(rng, 1, 10);
        const worked = `$${a2}${v} = ${a2 * ans2 + b2} - ${b2} = ${a2 * ans2}$, so $${v} = ${ans2}$`;
        return { clue: `${solveVerb}\n$${a2}${v} + ${b2} = ${a2 * ans2 + b2}$`, answer: String(ans2), answerDisplay: `$${v} = ${ans2}$`, worked };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const a = ri(rng, 2, 9), ans = ri(rng, 2, 18), b = ri(rng, 3, 30);
            const worked = `$${a}${v} = ${a * ans + b} - ${b} = ${a * ans}$, so $${v} = ${ans}$`;
            return { clue: `${solveVerb}\n$${a}${v} + ${b} = ${a * ans + b}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked };
        }
        if (type === 1) {
            const a = ri(rng, 2, 9), ans = ri(rng, 2, 18), b = ri(rng, 3, 20);
            const worked = `$${a}${v} = ${a * ans - b} + ${b} = ${a * ans}$, so $${v} = ${ans}$`;
            return { clue: `${solveVerb}\n$${a}${v} - ${b} = ${a * ans - b}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked };
        }
        if (type === 2) {
            // variables on both sides (moderate coefficients)
            const ans = ri(rng, 1, 10);
            const a = ri(rng, 3, 7), c = ri(rng, 1, a - 1), b = ri(rng, 2, 20);
            const d = (a - c) * ans + b;
            return { clue: `${solveVerb}\n$${a}${v} + ${b} = ${c}${v} + ${d}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${a - c}${v} = ${d} - ${b} = ${d - b}$. $${v} = ${d - b} \\div ${a - c} = ${ans}$` };
        }
        if (type === 3) {
            // word-problem solve (linear)
            const a3 = ri(rng, 2, 8), ans3 = ri(rng, 2, 15), b3 = ri(rng, 1, 25);
            const R3 = a3 * ans3 + b3;
            const wp3 = rc(rng, [
                `A number is multiplied by $${a3}$ then $${b3}$ is added, giving $${R3}$. Find the number.`,
                `I think of a number, multiply it by $${a3}$, then add $${b3}$. The result is $${R3}$. What is the number?`,
                `When a number is multiplied by $${a3}$ and $${b3}$ is added, the answer is $${R3}$. Find the number.`,
            ]);
            return { clue: wp3, answer: String(ans3), answerDisplay: `$${v} = ${ans3}$`, worked: `$${a3}${v} + ${b3} = ${R3}$. $${a3}${v} = ${R3} - ${b3} = ${a3 * ans3}$. $${v} = ${a3 * ans3} \\div ${a3} = ${ans3}$` };
        }
        // type 4: substitution y = ax + b
        const [fv, iv] = rc(rng, SUBST_PAIRS);
        const a4 = ri(rng, 2, 8), b4 = ri(rng, 1, 15), n4 = ri(rng, 1, 10);
        const subVerb = rc(rng, [
            `If $${fv} = ${a4}${iv} + ${b4}$, find $${fv}$ when $${iv} = ${n4}$`,
            `Evaluate $${fv} = ${a4}${iv} + ${b4}$ when $${iv} = ${n4}$`,
            `Calculate $${fv}$ given $${fv} = ${a4}${iv} + ${b4}$ and $${iv} = ${n4}$`,
            `Substitute $${iv} = ${n4}$ into $${fv} = ${a4}${iv} + ${b4}$`,
            `Find the value of $${fv}$ if $${fv} = ${a4}${iv} + ${b4}$ and $${iv} = ${n4}$`,
        ]);
        return { clue: subVerb, answer: String(a4 * n4 + b4), worked: `$${fv} = ${a4}(${n4}) + ${b4} = ${a4 * n4} + ${b4} = ${a4 * n4 + b4}$` };
    }
    // Hard (Core, up to 3 steps): unknowns on both sides with brackets, a bracket
    // equation, or one algebraic fraction. Negative solutions come from the signs.
    if (type === 0) {
        // unknowns on both sides, with a bracket on the left: a(v + b) = cv + d
        const ans = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 12);
        const a = ri(rng, 3, 9), c = ri(rng, 1, a - 1), ab = ri(rng, 1, 8);
        const db = a * ab + (a - c) * ans;
        // A zero constant on the right is left out ("2m", not "2m + 0").
        const rhs = `${c}${v}${db === 0 ? '' : ` + ${db}`}`;
        return { clue: `${solveVerb}\n$${a}(${v} + ${ab}) = ${rhs}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${a}${v} + ${a * ab} = ${rhs}$. $${a - c}${v} = ${db === 0 ? `-${a * ab}` : `${db} - ${a * ab} = ${db - a * ab}`}$. $${v} = ${db - a * ab} \\div ${a - c} = ${ans}$` };
    }
    if (type === 1) {
        // bracket equation: a(v + b) = c
        const a1 = ri(rng, 2, 6), ans1 = ri(rng, 1, 10), b1 = ri(rng, 1, 8);
        const rhs = a1 * (ans1 + b1);
        return { clue: `${solveVerb}\n$${a1}(${v} + ${b1}) = ${rhs}$`, answer: String(ans1), answerDisplay: `$${v} = ${ans1}$`, worked: `$${v} + ${b1} = ${rhs} \\div ${a1} = ${ans1 + b1}$. $${v} = ${ans1 + b1} - ${b1} = ${ans1}$` };
    }
    if (type === 2) {
        // one algebraic fraction: (k v + b) / a = c, so k v = a c - b, then v = (a c - b) / k
        const k = ri(rng, 2, 5), a2 = ri(rng, 2, 6), ans2 = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 12);
        const c2 = ri(rng, -6, 10);
        const b2 = a2 * c2 - k * ans2;
        if (b2 === 0) return null;
        const bs = b2 < 0 ? `- ${-b2}` : `+ ${b2}`;
        const ac = a2 * c2;
        return { clue: `${solveVerb}\n$\\dfrac{${k}${v} ${bs}}{${a2}} = ${c2}$`, answer: String(ans2), answerDisplay: `$${v} = ${ans2}$`,
            worked: `Multiply by $${a2}$: $${k}${v} ${bs} = ${ac}$. Then $${k}${v} = ${ac} ${b2 < 0 ? `+ ${-b2}` : `- ${b2}`} = ${k * ans2}$, so $${v} = ${ans2}$` };
    }
    // type 3: quadratic substitution
    const [fv, iv] = rc(rng, SUBST_PAIRS);
    const a3 = ri(rng, 1, 4), b3 = ri(rng, 1, 15), n3 = ri(rng, 2, 6);
    const coeff = a3 === 1 ? '' : String(a3);
    const subVerb = rc(rng, [
        `If $${fv} = ${coeff}${iv}^2 + ${b3}$, find $${fv}$ when $${iv} = ${n3}$`,
        `Evaluate $${fv} = ${coeff}${iv}^2 + ${b3}$ when $${iv} = ${n3}$`,
        `Calculate $${fv}$ given $${fv} = ${coeff}${iv}^2 + ${b3}$ and $${iv} = ${n3}$`,
        `Substitute $${iv} = ${n3}$ into $${fv} = ${coeff}${iv}^2 + ${b3}$`,
    ]);
    return { clue: subVerb, answer: String(a3 * n3 * n3 + b3), worked: `$${fv} = ${coeff}(${n3})^2 + ${b3} = ${a3 * n3 * n3} + ${b3} = ${a3 * n3 * n3 + b3}$` };
}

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

// "(2x - 3)" style binomial: coefficient of the variable (1 is implicit) and a
// non-zero constant, with the sign spaced so it never prints as "+ -3".
function _binomStr(coef, v, k) {
    return `(${coef === 1 ? '' : coef}${v} ${k < 0 ? '-' : '+'} ${Math.abs(k)})`;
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
        if (b === 0) return _genCompleteSquare(rng, diff);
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
        if (D <= 0 || rad === 1 || gcd(k, a) !== 1) return _genCompleteSquare(rng, diff);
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
        let r1 = nz(1, 6), r2 = nz(1, 6);
        if (r1 === r2) r2 = -r2;
        const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
        const b = -(r1 + r2), c = r1 * r2;
        return {
            clue: `Use the quadratic formula to solve:\n$${eqn(1, b, c)} = 0$`,
            answer: `x=${lo},${hi}`,
            answerDisplay: `$x = ${lo}$ or $x = ${hi}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(1)(${c})}}{2} = \\dfrac{${-b} \\pm \\sqrt{${b * b - 4 * c}}}{2}$, so $x = ${lo}$ or $x = ${hi}$`,
        };
    }

    if (diff === 'Medium' && rng() < 0.5) {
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
        return {
            clue: `Use the quadratic formula to solve, giving exact answers:\n$${eqn(a, b, c)} = 0$`,
            answer: roots.key,
            answerDisplay: `$x = ${roots.tex}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(${a})(${c})}}{2(${a})} = \\dfrac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}} = \\dfrac{${-b} \\pm ${simpleSurd}}{${2 * a}} = ${roots.tex}$`,
        };
    }
    if (diff === 'Medium') {
        const a = ri(rng, 1, 3), b = nz(1, 9), c = nz(1, 8);
        if (!nonSquare(b * b - 4 * a * c)) return _genQuadFormula(rng, diff);
        return decimalQ(a, b, c, `Use the quadratic formula to solve, correct to 2 decimal places:\n$${eqn(a, b, c)} = 0$`)
            || _genQuadFormula(rng, diff);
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
        if (!nonSquare(b * b + 4 * a * c)) return _genQuadFormula(rng, diff);
        const q = decimalQ(a, -b, -c,
            `Rearrange, then use the quadratic formula to solve, correct to 2 decimal places:\n$${a === 1 ? '' : a}x^2 = ${polyStr([[b, 'x'], [c, '']])}$`);
        if (!q) return _genQuadFormula(rng, diff);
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
    if (!nonSquare(disc)) return _genQuadFormula(rng, diff);
    return decimalQ(a, b, c, clue) || _genQuadFormula(rng, diff);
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
        if (bad(d)) return _genSimultaneousNonlinear(rng, diff);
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
        if (hit.some(([x, y]) => _nearTie(x) || _nearTie(y))) return _genSimultaneousNonlinear(rng, diff);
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
    if (bad(d)) return _genSimultaneousNonlinear(rng, diff);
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
    if (hit.some(([x, y]) => _nearTie(x) || _nearTie(y))) return _genSimultaneousNonlinear(rng, diff);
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
            if (Math.abs(c1) > 9 || Math.abs(c2) > 9) return _genEquationsSimultaneous(rng, diff);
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
        worked: `Multiply the first equation by ${c} and the second by ${a}: $${a * c}x + ${b * c}y = ${P * c}$ and $${a * c}x - ${a * d}y = ${Q * a}$; subtract, so $x = ${x}$ and $y = ${y}$` };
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

function genEquations(rng, diff, allowedOps) {
    const ALL = ['one-step', 'two-step', 'both-sides', 'brackets', 'substitution',
                 'fractions', 'quadratic-square', 'inequalities', 'simultaneous',
                 'complete-square', 'quad-formula', 'simultaneous-nonlinear',
                 'change-subject', 'cubic-equations'];
    const pool = ALL.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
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
        const root = ri(rng, 2, diff === 'Easy' ? 9 : 12); // perfect square → exact ±root
        if (diff === 'Hard') {
            // a x² = c  →  x² = c/a  (choose a so c/a is a perfect square)
            const a = ri(rng, 2, 5);
            const c = a * root * root;
            return {
                clue: `${sv}\n$${a}${v}^2 = ${c}$`,
                answer: `±${root}`,
                answerDisplay: `$${v} = \\pm ${root}$`,
                worked: `$${v}^2 = \\dfrac{${c}}{${a}} = ${root * root}$, so $${v} = \\pm\\sqrt{${root * root}} = \\pm ${root}$`,
            };
        }
        const sq = root * root;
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
                worked: `Equal costs: $${aH}n + ${bH} = ${cH}n + ${dH}$, so ${aH - cH === 1 ? '' : `$${aH - cH}n = ${dH - bH}$, so `}$n = ${nH}$` };
        }
        const ans = ri(rng, 1, diff === 'Easy' ? 8 : 12);
        const a = ri(rng, 3, 9);
        const c = ri(rng, 1, a - 1);
        const b = ri(rng, 1, diff === 'Easy' ? 10 : 20);
        const d = (a - c) * ans + b;
        if (d === 0) return null; // avoid a "+ 0" RHS constant
        return { clue: `${sv}\n$${a}${v} + ${b} = ${c}${v} ${pm(d)}$`, answer: String(ans),
            answerDisplay: `$${v} = ${ans}$`,
            worked: `$${a - c}${v} = ${d} - ${b} = ${d - b}$, so $${v} = ${d - b} \\div ${a - c} = ${ans}$` };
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
        // Hard: a(x + b) = cx + d
        const a = ri(rng, 3, 6), ans = ri(rng, 1, 8), b = ri(rng, 1, 7);
        const c = ri(rng, 1, a - 1);
        const d = (a - c) * ans + a * b;
        return { clue: `${sv}\n$${a}(${v} + ${b}) = ${c}${v} + ${d}$`, answer: String(ans),
            answerDisplay: `$${v} = ${ans}$`,
            worked: `$${a}${v} + ${a * b} = ${c}${v} + ${d}$, $${a - c}${v} = ${d - a * b}$, so $${v} = ${ans}$` };
    }

    // -------- equations with substitution: sub known values into a
    //          formula / relationship, then solve for the unknown --------
    if (op === 'substitution') {
        if (diff === 'Easy') {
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
            if (rng() < 0.5) {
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
        // Hard
        if (rng() < 0.5) {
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


// ============================================================
// GEOMETRY
// ============================================================


// ============================================================
// === STAGE 5 GENERATORS ===
// ============================================================

// ---- Algebra Stage 5 operations ----------------------------
// Simultaneous equations (the Algebra and Equations topics share this generator).
// Easy: one direct step (add/subtract, substitution, or a single add).
// Medium: one equation must be multiplied before eliminating.
// Hard: both equations multiplied, fractional or rearranged forms, or a worded set-up
// (tickets, coins, ages) that must be written as two equations first.
function _genSimultaneous(rng, diff) {
    const cf = (n) => (n === 1 ? '' : n === -1 ? '-' : String(n));
    const sol = (x, y) => ({ answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$` });

    if (diff === 'Easy') {
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const t = ri(rng, 0, 3);
        if (t === 0) {
            const a = x + y, b = x - y;
            return { clue: `Solve:\n$x + y = ${a}$\n$x - y = ${b}$`, ...sol(x, y),
                worked: `Add the equations: $2x = ${a + b}$, so $x = ${x}$; then $y = ${a} - ${x} = ${y}$` };
        }
        if (t === 1) {
            // substitution: y is given as y = x + c, so one substitution gives x
            const yy = y > x ? y : x + 1, c = yy - x, a = x + yy;
            return { clue: `Solve:\n$y = x + ${c}$\n$x + y = ${a}$`, ...sol(x, yy),
                worked: `Substitute $y = x + ${c}$ into $x + y = ${a}$: $2x + ${c} = ${a}$, so $x = ${x}$ and $y = ${x} + ${c} = ${yy}$` };
        }
        if (t === 2) {
            // substitution: y is given as a number
            const m = rc(rng, [2, 3]), a = m * x + y;
            return { clue: `Solve:\n$${m}x + y = ${a}$\n$y = ${y}$`, ...sol(x, y),
                worked: `Substitute $y = ${y}$ into $${m}x + y = ${a}$: $${m}x = ${a - y}$, so $x = ${x}$` };
        }
        // a single add eliminates y directly
        const m = rc(rng, [2, 3]), b = m * x - y, a = x + y;
        return { clue: `Solve:\n$${m}x - y = ${b}$\n$x + y = ${a}$`, ...sol(x, y),
            worked: `Add the equations: $${m + 1}x = ${a + b}$, so $x = ${x}$; then $y = ${a} - ${x} = ${y}$` };
    }

    if (diff === 'Medium') {
        // one equation is multiplied by k so that the y-terms can be eliminated
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const k = rc(rng, [2, 3]), a = rc(rng, [1, 2, 3, 4, 5].filter(v => v !== k));
        const t = ri(rng, 0, 3);
        if (t <= 1) {
            // a x + k y = P with x + y = Q (the second equation is multiplied by k)
            const P = a * x + k * y, Q = x + y;
            const first = `$${cf(a)}x + ${k}y = ${P}$`, second = `$x + y = ${Q}$`;
            const clue = t === 0 ? `Solve:\n${first}\n${second}` : `Solve:\n${second}\n${first}`;
            return { clue, ...sol(x, y),
                worked: `Multiply $x + y = ${Q}$ by ${k}: $${k}x + ${k}y = ${k * Q}$; subtract from $${cf(a)}x + ${k}y = ${P}$: $${cf(a - k)}x = ${P - k * Q}$, so $x = ${x}$ and $y = ${Q} - ${x} = ${y}$` };
        }
        if (t === 2) {
            // a x - k y = P with x + y = Q (the second equation is multiplied by k, then added)
            const P = a * x - k * y, Q = x + y;
            return { clue: `Solve:\n$${cf(a)}x - ${k}y = ${P}$\n$x + y = ${Q}$`, ...sol(x, y),
                worked: `Multiply $x + y = ${Q}$ by ${k}: $${k}x + ${k}y = ${k * Q}$; add to $${cf(a)}x - ${k}y = ${P}$: $${cf(a + k)}x = ${P + k * Q}$, so $x = ${x}$ and $y = ${Q} - ${x} = ${y}$` };
        }
        // a x + y = P with x + k y = Q (the first equation is multiplied by k)
        const P = a * x + y, Q = x + k * y;
        return { clue: `Solve:\n$${cf(a)}x + y = ${P}$\n$x + ${k}y = ${Q}$`, ...sol(x, y),
            worked: `Multiply $${cf(a)}x + y = ${P}$ by ${k}: $${k * a}x + ${k}y = ${k * P}$; subtract $x + ${k}y = ${Q}$: $${k * a - 1}x = ${k * P - Q}$, so $x = ${x}$ and $y = ${P} - ${a}\\times${x} = ${y}$` };
    }

    // Hard
    const t = ri(rng, 0, 5);
    if (t === 0) {
        // both equations multiplied: a x + b y = P and c x + d y = Q with b ≠ d
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const a = ri(rng, 1, 5), c = ri(rng, 1, 5), b = rc(rng, [2, 3]), d = rc(rng, [3, 4, 5]);
        if (a * d === c * b) return _genSimultaneous(rng, diff);
        const P = a * x + b * y, Q = c * x + d * y;
        return { clue: `Solve:\n$${cf(a)}x + ${b}y = ${P}$\n$${cf(c)}x + ${d}y = ${Q}$`, ...sol(x, y),
            worked: `Multiply the first equation by ${d} and the second by ${b}: $${a * d}x + ${b * d}y = ${d * P}$ and $${c * b}x + ${b * d}y = ${b * Q}$; subtract: $${cf(a * d - c * b)}x = ${d * P - b * Q}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (t === 1) {
        // fractional coefficients: x/p + y/q = S and x + y = T with x = p u, y = q v
        const p = rc(rng, [2, 3, 4]), q = rc(rng, [2, 3, 4, 5].filter(v => v !== p));
        const u = ri(rng, 1, 6), v = ri(rng, 1, 6);
        const X = p * u, Y = q * v, S = u + v, T = X + Y;
        return { clue: `Solve:\n$\\dfrac{x}{${p}} + \\dfrac{y}{${q}} = ${S}$\n$x + y = ${T}$`, ...sol(X, Y),
            worked: `Multiply the first equation by ${p * q} to clear fractions: $${q}x + ${p}y = ${p * q * S}$; multiply the second by ${p} and subtract: $${cf(q - p)}x = ${p * q * S - p * T}$, so $x = ${X}$ and $y = ${T} - ${X} = ${Y}$` };
    }
    if (t === 2) {
        // rearranged: a x = y + P and c y = x + Q
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const a = rc(rng, [2, 3]), c = rc(rng, [2, 3]);
        const P = a * x - y, Q = c * y - x;
        if (P <= 0 || Q <= 0) return _genSimultaneous(rng, diff);
        return { clue: `Solve:\n$${a}x = y + ${P}$\n$${c}y = x + ${Q}$`, ...sol(x, y),
            worked: `Rearrange to $${a}x - y = ${P}$ and $-x + ${c}y = ${Q}$; multiply the first by ${c} and add: $${a * c - 1}x = ${c * P + Q}$, so $x = ${x}$ and $y = ${a}x - ${P} = ${y}$` };
    }
    if (t === 3) {
        // worded: tickets
        const [pA, pS] = rc(rng, [[12, 8], [15, 10], [10, 5], [18, 6]]);
        const xa = ri(rng, 2, 6), ys = ri(rng, 2, 6);
        const N = xa + ys, T = pA * xa + pS * ys;
        return { clue: `Adult tickets to a concert cost \\$${pA} and student tickets cost \\$${pS}. A total of ${N} tickets were sold for \\$${T}. Let $x$ be the number of adult tickets and $y$ the number of student tickets. Find $x$ and $y$.`, ...sol(xa, ys),
            worked: `Multiply $x + y = ${N}$ by ${pS}: $${pS}x + ${pS}y = ${pS * N}$; subtract from $${pA}x + ${pS}y = ${T}$: $${pA - pS}x = ${T - pS * N}$, so $x = ${xa}$ and $y = ${N} - ${xa} = ${ys}$` };
    }
    if (t === 4) {
        // worded: coins (x coins of c1 cents, y coins of c2 cents)
        const [c1, c2] = rc(rng, [[10, 20], [20, 50], [10, 50], [5, 20]]);
        const xa = ri(rng, 2, 7), ys = ri(rng, 2, 7);
        const N = xa + ys, V = c1 * xa + c2 * ys;
        return { clue: `A purse holds ${N} coins, all ${c1}-cent or ${c2}-cent coins, worth ${V} cents. Let $x$ be the number of ${c1}-cent coins and $y$ the number of ${c2}-cent coins. Find $x$ and $y$.`, ...sol(xa, ys),
            worked: `Multiply $x + y = ${N}$ by ${c1}: $${c1}x + ${c1}y = ${c1 * N}$; subtract from $${c1}x + ${c2}y = ${V}$: $${c2 - c1}y = ${V - c1 * N}$, so $y = ${ys}$ and $x = ${N} - ${ys} = ${xa}$` };
    }
    // worded: ages (x older, y younger); in N years x + N = 2(y + N), so x - 2y = N
    const yy = ri(rng, 3, 12), xx = 2 * yy + ri(rng, 1, 8);
    const S = xx + yy, N = xx - 2 * yy;
    return { clue: `The sum of two people's ages is ${S}. In ${N} ${N === 1 ? 'year' : 'years'}, the older person will be twice as old as the younger. Let $x$ be the older person's age and $y$ the younger person's age. Find $x$ and $y$.`, ...sol(xx, yy),
        worked: `The equations are $x + y = ${S}$ and $x - 2y = ${N}$; subtract: $3y = ${S - N}$, so $y = ${yy}$ and $x = ${S} - ${yy} = ${xx}$` };
}

// Lead-in wordings for the algebra clue types (the colon is added by each template).
const EXPAND_VERBS = ['Expand', 'Expand and simplify', 'Multiply out the brackets', 'Expand the brackets',
    'Remove the brackets and simplify', 'Use the distributive law to expand', 'Write without brackets', 'Expand the product'];
const FACTORISE_VERBS = ['Factorise', 'Factorise the expression', 'Factorise completely', 'Write in factorised form',
    'Factorise fully', 'Express in factorised form', 'Write as a product of factors', 'Fully factorise'];
const ALG_FRACTION_VERBS = ['Simplify', 'Simplify fully', 'Write as a single fraction in simplest form',
    'Simplify the algebraic fraction', 'Combine and simplify', 'Write in simplest form', 'Give as a single simplified fraction',
    'Express as a single fraction, simplified'];

// Linear expression k·x + e written in the house style: "x", "-x", "3x", "x + 4",
// "-x - 6", or just the constant when k = 0.
function _linearText(k, e) {
    if (k === 0) return String(e);
    const kx = k === 1 ? 'x' : k === -1 ? '-x' : `${k}x`;
    if (e === 0) return kx;
    return e > 0 ? `${kx} + ${e}` : `${kx} - ${-e}`;
}

function _genAlgebraOp(rng, diff, op) {
    const verb = rc(rng, EXPAND_VERBS) + ':';

    if (op === 'expand') {
        if (diff === 'Easy') {
            if (rng() < 0.4) {
                // perfect square (x + a)^2 = x² + 2a·x + a²
                const a = ri(rng, 1, 7), mid = 2 * a, last = a * a;
                return { clue: `${verb}\n$(x + ${a})^2$`, answer: `x²+${mid}x+${last}`, answerDisplay: `$x^2 + ${mid}x + ${last}$`,
                    worked: `$(x + ${a})(x + ${a}) = x^2 + ${a}x + ${a}x + ${last} = x^2 + ${mid}x + ${last}$` };
            }
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a + b, last = a * b;
            return { clue: `${verb}\n$(x + ${a})(x + ${b})$`, answer: `x²+${mid}x+${last}`, answerDisplay: `$x^2 + ${mid}x + ${last}$`,
                worked: `$x^2 + ${b}x + ${a}x + ${last} = x^2 + ${mid}x + ${last}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.4) {
                // difference of two squares (x + a)(x − a) = x² − a²
                const a = ri(rng, 2, 9);
                return { clue: `${verb}\n$(x + ${a})(x - ${a})$`, answer: `x²-${a * a}`, answerDisplay: `$x^2 - ${a * a}$`,
                    worked: `$x^2 - ${a}x + ${a}x - ${a * a} = x^2 - ${a * a}$` };
            }
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a - b, last = -a * b;
            const midPart  = mid === 0 ? '' : (mid > 0 ? `+${mid}x` : `${mid}x`);
            // Display signs always have a space on both sides: "x² - 2x - 15", never "x² -2x -15".
            const midDisp  = mid === 0 ? '' : (mid > 0 ? ` + ${mid}x` : ` - ${Math.abs(mid)}x`);
            const lStr = last >= 0 ? `+${last}` : `${last}`;
            const lDisp = last >= 0 ? ` + ${last}` : ` - ${Math.abs(last)}`;
            return { clue: `${verb}\n$(x + ${a})(x - ${b})$`, answer: `x²${midPart}${lStr}`, answerDisplay: `$x^2${midDisp}${lDisp}$`,
                worked: `$x^2 - ${b}x + ${a}x - ${a * b} = x^2${midDisp}${lDisp}$` };
        }
        // Hard: (ax + b)(cx + d) or a perfect square (ax + b)²
        if (rng() < 0.4) {
            const a = ri(rng, 2, 5), b = ri(rng, 1, 6);
            const lead = a * a, mid = 2 * a * b, last = b * b;
            return { clue: `${rc(rng, EXPAND_VERBS)}:\n$(${a}x + ${b})^2$`,
                answer: `${lead}x²+${mid}x+${last}`, answerDisplay: `$${lead}x^2 + ${mid}x + ${last}$`,
                worked: `$(${a}x + ${b})(${a}x + ${b}) = ${lead}x^2 + ${mid}x + ${last}$` };
        }
        const a = ri(rng, 2, 4), b = ri(rng, 1, 6), c = ri(rng, 2, 4), d = ri(rng, 1, 6);
        const lead = a * c, mid2 = a * d + b * c, last2 = b * d;
        const m2Str = mid2 >= 0 ? `+${mid2}` : `${mid2}`;
        const expandVerb = rc(rng, EXPAND_VERBS) + ':';
        // "8x^2 + 28x + 24": a space after the sign as well as before it (a bare "+28x" read as a typo)
        return { clue: `${expandVerb}\n$(${a}x + ${b})(${c}x + ${d})$`, answer: `${lead}x²${m2Str}x+${last2}`, answerDisplay: `$${lead}x^2 ${mid2 >= 0 ? '+' : '-'} ${Math.abs(mid2)}x + ${last2}$`,
            worked: `$${lead}x^2 + ${a * d}x + ${b * c}x + ${last2} = ${lead}x^2 + ${mid2}x + ${last2}$` };
    }

    if (op === 'factorise') {
        if (diff === 'Easy') {
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a + b, last = a * b;
            return { clue: `${rc(rng, FACTORISE_VERBS)}:\n$x^2 + ${mid}x + ${last}$`, answer: `(x+${a})(x+${b})`, answerDisplay: `$(x + ${a})(x + ${b})$`,
                worked: `Two numbers that multiply to $${last}$ and add to $${mid}$ are $${a}$ and $${b}$, so $(x + ${a})(x + ${b})$` };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            const fmv = rc(rng, FACTORISE_VERBS) + ':';
            if (type === 0) {
                // Perfect square
                const a = ri(rng, 2, 7);
                return { clue: `${fmv}\n$x^2 + ${2 * a}x + ${a * a}$`, answer: `(x+${a})²`, answerDisplay: `$(x + ${a})^2$`,
                    worked: `$${a} + ${a} = ${2 * a}$ and $${a} \\times ${a} = ${a * a}$, so $(x + ${a})^2$` };
            }
            if (type === 1) {
                // Trinomial with one negative: (x+a)(x-b) = x² + (a-b)x - ab
                const a = ri(rng, 2, 7), b = ri(rng, 1, a - 1 || 1);
                const mid = a - b;
                const mStr = mid > 0 ? `+ ${mid}` : mid < 0 ? `- ${Math.abs(mid)}` : '';
                return { clue: `${fmv}\n$x^2 ${mStr}x - ${a * b}$`, answer: `(x+${a})(x-${b})`, answerDisplay: `$(x + ${a})(x - ${b})$`,
                    worked: `Numbers that multiply to $-${a * b}$ and add to $${mid}$ are $${a}$ and $-${b}$, so $(x + ${a})(x - ${b})$` };
            }
            // Common factor: ax² + bx = x(ax + b)
            const cf = ri(rng, 2, 5), coeff = ri(rng, 1, 6);
            return { clue: `${fmv}\n$${cf}x^2 + ${cf * coeff}x$`, answer: `${cf}x(x+${coeff})`, answerDisplay: `$${cf}x(x + ${coeff})$`,
                worked: `Take out the common factor $${cf}x$: $${cf}x(x + ${coeff})$` };
        }
        // Hard
        const fv = rc(rng, ['Factorise:', 'Factorise fully:', 'Factorise the expression:', 'Write in factorised form:']);
        const type = ri(rng, 0, 1);
        if (type === 0) {
            // Difference of two squares with larger numbers
            const n = ri(rng, 3, 12);
            return { clue: `${fv}\n$x^2 - ${n * n}$`, answer: `(x+${n})(x-${n})`, answerDisplay: `$(x + ${n})(x - ${n})$`,
                worked: `Difference of two squares: $x^2 - ${n * n} = (x + ${n})(x - ${n})$` };
        }
        // Trinomial with two negative roots: (x-a)(x-b) = x² - (a+b)x + ab
        const a = ri(rng, 2, 8), b = ri(rng, 1, 7);
        if (a === b) return _genAlgebraOp(rng, diff, op);
        const mid = a + b, last = a * b;
        return { clue: `${fv}\n$x^2 - ${mid}x + ${last}$`, answer: `(x-${a})(x-${b})`, answerDisplay: `$(x - ${a})(x - ${b})$`,
            worked: `Two numbers that multiply to $${last}$ and add to $-${mid}$ are $-${a}$ and $-${b}$, so $(x - ${a})(x - ${b})$` };
    }

    // ---- non-monic trinomial factorisation: ax² + bx + c (a ≠ 1) ----
    // Easy: a = 2, all positive. Medium: a up to 4 with negatives. Hard: a up to 6,
    // negatives, and sometimes a common factor to take out first.
    if (op === 'factorise-nonmonic') {
        const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
        const PAIRS_M = [[2, 1], [3, 1], [4, 1], [2, 2]];
        const PAIRS_H = [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [3, 2]];
        const pair = diff === 'Easy' ? [2, 1] : rc(rng, diff === 'Medium' ? PAIRS_M : PAIRS_H);
        const [p, r] = pair;
        const q = diff === 'Easy' ? 2 * ri(rng, 0, 3) + 1 : nz(1, diff === 'Medium' ? 6 : 7);
        const s = diff === 'Easy' ? ri(rng, 1, 8) : nz(1, diff === 'Medium' ? 6 : 7);
        const k = diff === 'Hard' && rng() < 0.5 ? rc(rng, [2, 3]) : 1;
        const a = p * r * k, b = (p * s + q * r) * k, c = q * s * k;
        // both binomials must be fully factorised (no hidden common factor)
        if (b === 0 || gcd(p, Math.abs(q)) !== 1 || gcd(r, Math.abs(s)) !== 1) return _genAlgebraOp(rng, diff, op);
        const trinomial = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]);
        const f1 = _binomStr(p, 'x', q), f2 = _binomStr(r, 'x', s);
        const pre = k > 1 ? String(k) : '';
        if (diff === 'Hard' && k === 1) {
            // Hard: one factor is given and the other must be found (the factor is a check
            // of the trinomial's roots). Not the Medium "Factorise:" sentence.
            const phG = rc(rng, [
                `Factorise $${trinomial}$, given that $${f1}$ is one of its factors.`,
                `One factor of $${trinomial}$ is $${f1}$. Find the other factor and write the trinomial in factorised form.`,
                `Write $${trinomial}$ as a product of two binomials, given that $${f1}$ is a factor.`,
            ]);
            return { clue: phG, answer: `${f1}${f2}`.replace(/\s/g, ''), answerDisplay: `$${f1}${f2}$`,
                worked: `Other factor: $${trinomial} \\div ${f1} = ${f2}$, so $${trinomial} = ${f1}${f2}$` };
        }
        return { clue: `${k > 1 ? 'Factorise fully' : rc(rng, FACTORISE_VERBS)}:\n$${trinomial}$`,
            answer: `${pre}${f1}${f2}`.replace(/\s/g, ''), answerDisplay: `$${pre}${f1}${f2}$`,
            worked: k > 1
                ? `Take out the common factor $${k}$: $${k}(${polyStr([[p * r, 'x^2'], [b / k, 'x'], [q * s, '']])}) = ${pre}${f1}${f2}$`
                : `$${trinomial} = ${f1}${f2}$` };
    }

    // ---- factorise by grouping in pairs ----
    // Easy: xy + nx + my + mn with positive numbers. Medium: signed numbers and a
    // coefficient on x. Hard: coefficients on both pronumerals, the four terms
    // given out of order (rearrange first), or the cubic x³ + ax² + bx + ab.
    if (op === 'factorise-grouping') {
        const sgn = (k) => k < 0 ? `- ${-k}` : `+ ${k}`;
        const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
        if (diff === 'Hard' && rng() < 0.35) {
            const a = ri(rng, 1, 5) * (rng() < 0.5 ? 1 : -1);
            const b = ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
            const ab = a * b;
            // x³ + a x² + b x + ab = x²(x + a) + b(x + a) = (x + a)(x² + b)
            const cubic = `x^3 ${sgn(a)}x^2 ${sgn(b)}x ${sgn(ab)}`;
            const ans = `(x ${a < 0 ? '- ' + (-a) : '+ ' + a})(x^2 ${b < 0 ? '- ' + (-b) : '+ ' + b})`;
            return { clue: `Factorise by grouping:\n$${cubic}$`,
                answer: ans.replace(/\s/g, ''), answerDisplay: `$${ans}$`,
                worked: `$x^2(x ${sgn(a)}) + ${b}(x ${sgn(a)}) = ${ans}$` };
        }
        let a = 1, b = 1, m, n;
        if (diff === 'Easy') { m = ri(rng, 1, 6); n = ri(rng, 1, 6); }
        else {
            m = nz(1, 6); n = nz(1, 6);
            if (diff === 'Medium') { if (m > 0 && n > 0) n = -n; a = ri(rng, 1, 3); }
            else { a = ri(rng, 2, 3); b = ri(rng, 1, 3); }
        }
        // (ax + m)(by + n) = ab·xy + an·x + bm·y + mn
        if (gcd(a, Math.abs(m)) !== 1 || gcd(b, Math.abs(n)) !== 1) return _genAlgebraOp(rng, diff, op);
        let terms = [[a * b, 'xy'], [a * n, 'x'], [b * m, 'y'], [m * n, '']];
        if (diff === 'Hard') {
            terms = rng() < 0.5 ? [terms[1], terms[2], terms[0], terms[3]] : [terms[3], terms[0], terms[2], terms[1]];
        }
        const expr = polyStr(terms);
        const fy = _binomStr(b, 'y', n), fx = _binomStr(a, 'x', m);
        const ax = a === 1 ? 'x' : `${a}x`;
        const mm = Math.abs(m) === 1 ? '' : String(Math.abs(m));
        const ans = `${fx}${fy}`;
        return { clue: `${diff === 'Hard' ? 'Rearrange and factorise by grouping' : rc(rng, ['Factorise by grouping', 'Factorise the expression by grouping'])}:\n$${expr}$`,
            answer: ans.replace(/\s/g, ''), answerDisplay: `$${ans}$`,
            worked: `$${ax}${fy} ${m < 0 ? '-' : '+'} ${mm}${fy} = ${ans}$` };
    }

    // ---- algebraic fractions ----
    if (op === 'alg-fractions') {
        if (diff === 'Easy') {
            // c1·x/p + c2·x/q over a common denominator → (Nx)/D simplified
            const p = rc(rng, [2, 3, 4, 5]), q = rc(rng, [2, 3, 4, 5].filter(d => d !== p));
            const c1 = ri(rng, 1, 5), c2 = ri(rng, 1, 5);
            const L = lcm(p, q);
            const num = c1 * (L / p) + c2 * (L / q);
            const g = gcd(num, L);
            const n2 = num / g, d2 = L / g;
            const coef = n2 === 1 ? '' : String(n2);
            const ansDisp = d2 === 1 ? `${coef}x` : `\\frac{${coef}x}{${d2}}`;
            return { clue: `${rc(rng, ALG_FRACTION_VERBS)}:\n$\\frac{${c1}x}{${p}} + \\frac{${c2}x}{${q}}$`,
                answer: `${coef}x/${d2}`, answerDisplay: `$${ansDisp}$`,
                worked: `Common denominator $${L}$: $${eqChain(`\\frac{${c1 * (L / p)}x + ${c2 * (L / q)}x}{${L}}`, `\\frac{${num}x}{${L}}`, ansDisp)}$` };
        }
        if (diff === 'Medium') {
            // a/(x+m) - b/(x+n) → combined over (x+m)(x+n)
            const m = ri(rng, 1, 5), n = ri(rng, 1, 5);
            if (m === n) return _genAlgebraOp(rng, diff, op);
            const a = ri(rng, 2, 6), b = ri(rng, 2, 6);
            // a(x+n) − b(x+m) = (a−b)x + (an−bm). The collected numerator never shares
            // a factor with (x+m)(x+n) (substituting either root gives a(n−m) or b(n−m) ≠ 0),
            // so this is the simplest form.
            // A negative x-term with a positive constant reads better as "2 - x" than "-x + 2".
            const cx = a - b, c0 = a * n - b * m;
            const numExp = cx < 0 && c0 > 0
                ? `${c0} - ${cx === -1 ? '' : -cx}x`
                : _linearText(cx, c0);
            const den = `(x + ${m})(x + ${n})`;
            return { clue: `${rc(rng, ALG_FRACTION_VERBS)}:\n$\\frac{${a}}{x + ${m}} - \\frac{${b}}{x + ${n}}$`,
                answer: 'expression',
                answerDisplay: `$\\dfrac{${numExp}}{${den}}$`,
                worked: `Common denominator $${den}$: $\\dfrac{${a}(x + ${n}) - ${b}(x + ${m})}{${den}} = \\dfrac{${numExp}}{${den}}$` };
        }
        // Hard: simplify (x² − a²) / (x² + (a+b)x + ab) = (x−a)/(x+b)
        const a = ri(rng, 2, 6); let b = ri(rng, 1, 6);
        if (b === a) b = a + 1;
        return { clue: `${rc(rng, ['Simplify by factorising', 'Simplify fully by factorising', 'Factorise and simplify', 'Simplify, factorising where possible', 'Factorise the numerator and denominator, then simplify', 'Reduce to simplest form by factorising', 'Cancel common factors after factorising', 'Simplify by factorising, where possible'])}:\n$\\dfrac{x^2 - ${a * a}}{x^2 + ${a + b}x + ${a * b}}$`,
            answer: `(x-${a})/(x+${b})`, answerDisplay: `$\\dfrac{x - ${a}}{x + ${b}}$`,
            worked: `$\\dfrac{(x-${a})(x+${a})}{(x+${a})(x+${b})} = \\dfrac{x-${a}}{x+${b}}$` };
    }

    if (op === 'quadratic-solve') {
        const sv = rc(rng, SOLVE_VERBS);
        if (diff === 'Easy') {
            // x² = n² → x = ±n (n = 2..12), or x² + k = n² + k with k = 1..9 (one step to undo the
            // constant, then the root): 11 + 72 = 83 equations, each with six verbs.
            if (rng() < 0.4) {
                const n = ri(rng, 2, 12);
                return { clue: `${sv}\n$x^2 = ${n * n}$`, answer: `±${n}`, answerDisplay: `$x = \\pm ${n}$`,
                    worked: `Take the square root of both sides: $x = \\pm\\sqrt{${n * n}} = \\pm ${n}$` };
            }
            const n = ri(rng, 2, 9), k = ri(rng, 1, 9), m = n * n + k;
            return { clue: `${sv}\n$x^2 + ${k} = ${m}$`, answer: `±${n}`, answerDisplay: `$x = \\pm ${n}$`,
                worked: `Subtract $${k}$ from both sides: $x^2 = ${n * n}$, so $x = \\pm\\sqrt{${n * n}} = \\pm ${n}$` };
        }
        if (diff === 'Medium') {
            // (x-a)(x-b) = 0 where a,b > 0, a ≠ b
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            if (a === b) {
                const b2 = a + 1;
                const mid = -(a + b2), last = a * b2;
                return { clue: `${sv}\n$x^2 ${mid}x + ${last} = 0$`, answer: `x=${a},${b2}`, answerDisplay: `$x = ${a}$ or $x = ${b2}$`,
                    worked: `$(x - ${a})(x - ${b2}) = 0$, so $x = ${a}$ or $x = ${b2}$` };
            }
            const mid = -(a + b), last = a * b;
            const mStr = mid >= 0 ? `+ ${mid}` : `- ${Math.abs(mid)}`;
            return { clue: `${sv}\n$x^2 ${mStr}x + ${last} = 0$`, answer: `x=${a},${b}`, answerDisplay: `$x = ${a}$ or $x = ${b}$`,
                worked: `$(x - ${a})(x - ${b}) = 0$, so $x = ${a}$ or $x = ${b}$` };
        }
        // Hard: (x-a)(x+b) = 0, one negative root; mid = b-a (coeff of x in expansion)
        const a = ri(rng, 2, 6), b = ri(rng, 1, 5);
        if (a === b) return _genAlgebraOp(rng, diff, op);
        const mid = b - a, last = -a * b;
        const mStr = mid >= 0 ? `+ ${mid}` : `- ${Math.abs(mid)}`;
        const lStr = last >= 0 ? `+ ${last}` : `- ${Math.abs(last)}`;
        return { clue: `${sv}\n$x^2 ${mStr}x ${lStr} = 0$`, answer: `x=${a},-${b}`, answerDisplay: `$x = ${a}$ or $x = -${b}$`,
            worked: `$(x - ${a})(x + ${b}) = 0$, so $x = ${a}$ or $x = -${b}$` };
    }

    if (op === 'indices-laws') {
        const sv = rc(rng, CALC_VERBS);
        if (diff === 'Easy') {
            const base = ri(rng, 2, 6), m = ri(rng, 2, 4), n = ri(rng, 1, 3);
            const sum = m + n;
            const ans = Math.pow(base, sum);
            if (ans > 99999) return null;
            const prod = `$${base}^{${m}} \\times ${base}^{${n}}$`;
            // Half the verb-led wordings, half genuinely different frames.
            const clue = rng() < 0.5 ? `${sv}\n${prod}` : rc(rng, [
                `The product ${prod} has what value?`,
                `What number is equal to ${prod}?`,
                `Use the index laws to find the value of ${prod}.`,
                `Find the whole number equal to ${prod}.`,
                `Calculate the product ${prod} as a whole number.`,
                `Evaluate ${prod} by adding the indices first.`,
            ]);
            return { clue, answer: String(ans), answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                worked: `$${base}^{${m}+${n}} = ${base}^{${sum}} = ${ans}$` };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            if (type === 0) {
                const base = ri(rng, 2, 6), n2 = ri(rng, 2, 4), extra = ri(rng, 2, 4);
                const m2 = n2 + extra;
                return {
                    clue: rc(rng, [
                        `Simplify $${base}^{${m2}} \\div ${base}^{${n2}}$, writing your answer as a power of $${base}$.`,
                        `Write $${base}^{${m2}} \\div ${base}^{${n2}}$ as a single power of $${base}$.`,
                        `Simplify $${base}^{${m2}} \\div ${base}^{${n2}}$ and give your answer as a power of $${base}$.`,
                        `What is $${base}^{${m2}} \\div ${base}^{${n2}}$ as a single power of $${base}$?`,
                        `Find the power of $${base}$ equal to $${base}^{${m2}} \\div ${base}^{${n2}}$.`,
                        `Divide $${base}^{${m2}} \\div ${base}^{${n2}}$ and write the answer as a power of $${base}$.`,
                    ]),
                    answer: `${base}^${extra}`,
                    answerDisplay: `$${base}^{${extra}}$`,
                    worked: `Subtract the powers: $${base}^{${m2}-${n2}} = ${base}^{${extra}}$`,
                };
            }
            const base = ri(rng, 2, 5), m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const prod = m * n;
            return {
                clue: rc(rng, [
                    `Simplify $(${base}^{${m}})^{${n}}$, writing your answer as a power of $${base}$.`,
                    `Write $(${base}^{${m}})^{${n}}$ as a single power of $${base}$.`,
                    `Simplify $(${base}^{${m}})^{${n}}$ and give your answer as a power of $${base}$.`,
                    `What is $(${base}^{${m}})^{${n}}$ as a single power of $${base}$?`,
                    `Find the power of $${base}$ equal to $(${base}^{${m}})^{${n}}$.`,
                    `Work out $(${base}^{${m}})^{${n}}$ and give your answer as a single power of $${base}$.`,
                ]),
                answer: `${base}^${prod}`,
                answerDisplay: `$${base}^{${prod}}$`,
                worked: `Multiply the powers: $${base}^{${m} \\times ${n}} = ${base}^{${prod}}$`,
            };
        }
        // Hard: combined laws — a^m × a^n ÷ a^p
        const base = ri(rng, 2, 5);
        const m = ri(rng, 2, 5), n = ri(rng, 2, 4), p = ri(rng, 1, 3);
        const total = m + n - p;
        if (total < 1) return null;
        return {
            clue: rc(rng, [
                `Simplify $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$, writing your answer as a power of $${base}$.`,
                `Write $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a single power of $${base}$.`,
                `Simplify $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ and give your answer as a power of $${base}$.`,
                `Express $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a single power of $${base}$.`,
                `Combine $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ into one power of $${base}$.`,
                `Use the index laws to write $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a power of $${base}$.`,
                `Find a single index for $${base}$ equal to $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$.`,
                `What power of $${base}$ is equal to $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$?`,
                `Write $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a single power of $${base}$, with the indices added and subtracted.`,
                `Combine $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ into a single power of $${base}$.`,
                `Simplify the expression $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ and give the result as a power of $${base}$.`,
                `Work out the single power of $${base}$ equal to $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$.`,
            ]),
            answer: `${base}^${total}`,
            answerDisplay: `$${base}^{${total}}$`,
            worked: `$${base}^{${m}+${n}-${p}} = ${base}^{${total}}$`,
        };
    }

    // Graph reading lives in Equations / simultaneous; this option is algebraic methods only.
    if (op === 'simultaneous') return _genSimultaneous(rng, diff);

    if (op === 'surds-simplify') {
        const sv = rc(rng, ['Simplify:', 'Simplify the surd:', 'Write in simplest form:', 'Express in simplest surd form:',
            'Write in simplest surd form:', 'Simplify this surd:', 'Express as a simplified surd:', 'Write as a surd in simplest form:']);
        // Hard: rationalise the denominator  a/√n = a√n / n
        if (diff === 'Hard' && rng() < 0.4) {
            const n = rc(rng, [2, 3, 5, 7]);
            const a = rc(rng, [1, 2, 3, 4, 5, 6].filter(v => gcd(v, n) === 1));
            return { clue: `Rationalise the denominator:\n$\\dfrac{${a}}{\\sqrt{${n}}}$`,
                answer: `${a}√${n}/${n}`, answerDisplay: `$\\dfrac{${a}\\sqrt{${n}}}{${n}}$`,
                worked: `$\\dfrac{${a}}{\\sqrt{${n}}} \\times \\dfrac{\\sqrt{${n}}}{\\sqrt{${n}}} = \\dfrac{${a}\\sqrt{${n}}}{${n}}$` };
        }
        // Hard (the rest): work backwards, collect like surds after simplifying, or find a
        // student's error. Medium only ever simplifies a single surd.
        if (diff === 'Hard') {
            const hv = ri(rng, 0, 2);
            const k = ri(rng, 2, 6), n = rc(rng, [2, 3, 5, 6, 7, 10, 11]);
            if (hv === 0) {
                // Two outer coefficients on unsimplified surds: simplify each, then add.
                const c1 = ri(rng, 2, 3), c2 = ri(rng, 1, 3);
                const k2 = ri(rng, 1, 3), k1 = k2 + ri(rng, 1, 2);
                const A = k1 * k1 * n, B = k2 * k2 * n;
                const coef = c1 * k1 + c2 * k2;
                const ph = rc(rng, [
                    `Simplify each surd first, then collect like terms: $${c1}\\sqrt{${A}} + ${c2}\\sqrt{${B}}$.`,
                    `Write $${c1}\\sqrt{${A}} + ${c2}\\sqrt{${B}}$ in simplest surd form.`,
                ]);
                return { clue: ph, answer: `${coef}√${n}`, answerDisplay: `$${coef}\\sqrt{${n}}$`,
                    worked: `$${c1}\\sqrt{${A}} = ${c1 * k1}\\sqrt{${n}}$ and $${c2}\\sqrt{${B}} = ${c2 * k2}\\sqrt{${n}}$, so the total is $${coef}\\sqrt{${n}}$` };
            }
            if (hv === 1) {
                const k2 = ri(rng, 1, 3), k1 = k2 + ri(rng, 1, 3), minus = rng() < 0.4;
                const A = k1 * k1 * n, B = k2 * k2 * n;
                const coef = minus ? k1 - k2 : k1 + k2;
                const op2 = minus ? '-' : '+';
                const ph = rc(rng, [
                    `Simplify each surd, then collect like terms: $\\sqrt{${A}} ${op2} \\sqrt{${B}}$.`,
                    `Write $\\sqrt{${A}} ${op2} \\sqrt{${B}}$ in simplest surd form.`,
                ]);
                return { clue: ph, answer: `${coef}√${n}`, answerDisplay: `$${coef}\\sqrt{${n}}$`,
                    worked: `$\\sqrt{${A}} = ${k1}\\sqrt{${n}}$ and $\\sqrt{${B}} = ${k2}\\sqrt{${n}}$, so $${k1}\\sqrt{${n}} ${op2} ${k2}\\sqrt{${n}} = ${coef}\\sqrt{${n}}$` };
            }
            const wrongVal = k * n;
            const ph = rc(rng, [
                `A student wrote $\\sqrt{${k * k * n}} = ${wrongVal}$. Find the correct answer in simplest surd form.`,
                `Find the error in this working, then give the correct simplest surd: $\\sqrt{${k * k * n}} = ${wrongVal}$.`,
            ]);
            return { clue: ph, answer: `${k}√${n}`, answerDisplay: `$${k}\\sqrt{${n}}$`,
                worked: `$\\sqrt{${k * k * n}} = \\sqrt{${k}^2 \\times ${n}} = ${k}\\sqrt{${n}}$; the student multiplied instead of taking the square root of $${k}^2$` };
        }
        // Difficulty scaling: Easy k=2-3, Medium k=2-5, Hard k=3-7
        const [kLo, kHi, nPool] = diff === 'Easy'
            ? [2, 4, [2, 3, 5, 6, 7]]
            : diff === 'Medium'
            ? [2, 5, [2, 3, 5, 6, 7]]
            : [3, 7, [2, 3, 5, 6, 7, 10, 11]];
        const k = ri(rng, kLo, kHi), n = rc(rng, nPool), radicand = k * k * n;
        // Medium/Hard: sometimes carry an outer coefficient  c·√(k²n) = (c·k)√n
        if (diff !== 'Easy' && rng() < 0.4) {
            const c = ri(rng, 2, 4);
            return { clue: `${sv}\n$${c}\\sqrt{${radicand}}$`, answer: `${c * k}√${n}`, answerDisplay: `$${c * k}\\sqrt{${n}}$`,
                worked: `$${c}\\sqrt{${radicand}} = ${c} \\times ${k}\\sqrt{${n}} = ${c * k}\\sqrt{${n}}$` };
        }
        return { clue: `${sv}\n$\\sqrt{${radicand}}$`, answer: `${k}√${n}`, answerDisplay: `$${k}\\sqrt{${n}}$`,
            worked: `$\\sqrt{${radicand}} = \\sqrt{${k * k} \\times ${n}} = ${k}\\sqrt{${n}}$` };
    }

    if (op === 'surds-operate') {
        const sv = rc(rng, ['Simplify:', 'Evaluate:']);
        if (diff === 'Easy') {
            const k1 = ri(rng, 1, 5), k2 = ri(rng, 1, 5), n = rc(rng, [2, 3, 5, 6, 7]);
            const sum = k1 + k2;
            return { clue: `${sv}\n$${k1}\\sqrt{${n}} + ${k2}\\sqrt{${n}}$`, answer: `${sum}√${n}`, answerDisplay: `$${sum}\\sqrt{${n}}$`,
                worked: `Like surds: add the coefficients, $${k1} + ${k2} = ${sum}$, so $${sum}\\sqrt{${n}}$` };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const k1 = ri(rng, 2, 6), k2 = ri(rng, 1, k1 - 1 || 1), n = rc(rng, [2, 3, 5, 6, 7]);
            if (type === 0) {
                // Subtraction
                const diff2 = k1 - k2;
                return { clue: `${sv}\n$${k1}\\sqrt{${n}} - ${k2}\\sqrt{${n}}$`, answer: `${diff2}√${n}`, answerDisplay: `$${diff2}\\sqrt{${n}}$`,
                    worked: `Like surds: subtract the coefficients, $${k1} - ${k2} = ${diff2}$, so $${diff2}\\sqrt{${n}}$` };
            }
            // Multiplication
            const prod = k1 * k2 * n;
            return { clue: `${sv}\n$${k1}\\sqrt{${n}} \\times ${k2}\\sqrt{${n}}$`, answer: String(prod), answerDisplay: `$${prod}$`,
                worked: `$\\sqrt{${n}} \\times \\sqrt{${n}} = ${n}$, so $${k1} \\times ${k2} \\times ${n} = ${prod}$` };
        }
        // Hard: multiply surds with different radicands (simplify result)
        const k1 = ri(rng, 1, 4), k2 = ri(rng, 1, 4);
        const n1 = rc(rng, [2, 3, 5]), n2 = rc(rng, [2, 3, 5, 6]);
        const prod = k1 * k2;
        const radicand = n1 * n2;
        // Simplest form: pull the largest square factor out of the radical (k·√r = (k·sq)·√rad).
        const { k: sq, rad } = _surd(radicand);
        const outer = prod * sq;
        if (rad === 1) {
            return { clue: `${sv}\n$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}}$`, answer: String(outer), answerDisplay: `$${outer}$`,
                worked: `$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}} = ${prod}\\sqrt{${radicand}} = ${prod} \\times ${sq} = ${outer}$` };
        }
        const simplified = sq === 1
            ? `${prod === 1 ? '' : prod}\\sqrt{${radicand}}`
            : `${prod}\\sqrt{${radicand}} = ${prod} \\times ${sq}\\sqrt{${rad}} = ${outer}\\sqrt{${rad}}`;
        return { clue: `${sv}\n$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}}$`, answer: outer === 1 ? `√${rad}` : `${outer}√${rad}`,
            answerDisplay: outer === 1 ? `$\\sqrt{${rad}}$` : `$${outer}\\sqrt{${rad}}$`,
            worked: `$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}} = ${simplified}$` };
    }

    return null;
}

// ============================================================
// NEW ALGEBRA SUB-OPS — like terms, expand & simplify, factorise
// (HCF / common bracket), and writing expressions from words.
// Every answer is built constructively from the chosen coefficients,
// so it is correct by construction; the test suite re-checks each by
// substituting numbers into both the clue and the answer.
// ============================================================
const _ALG_VARS = ['x', 'y', 'a', 'b', 'm', 'n', 'p', 'k', 't'];
function _otherVar(rng, ...used) { let w; do { w = rc(rng, _ALG_VARS); } while (used.includes(w)); return w; }

// Format an ordered term list as a signed LaTeX string. Each term is
// { c: coefficient, v: variable string ('' for a constant, 'x', 'x^2', 'xy', …) }.
// Zero-coefficient terms are dropped; ±1 coefficients collapse (1x → x, -1x → -x).
function _polyLatex(terms) {
    let out = '';
    for (const { c, v } of terms) {
        if (c === 0) continue;
        const mag = Math.abs(c);
        const body = v === '' ? `${mag}` : (mag === 1 ? v : `${mag}${v}`);
        out += out === '' ? (c < 0 ? `-${body}` : body) : (c < 0 ? ` - ${body}` : ` + ${body}`);
    }
    return out === '' ? '0' : out;
}

// Sum an ordered term list by variable, drop zeros, and order canonically:
// squared terms first, then other variables alphabetically, constant last.
function _combineTerms(terms) {
    const m = new Map();
    for (const { c, v } of terms) m.set(v, (m.get(v) || 0) + c);
    const rank = v => (v === '' ? 2 : /\^2/.test(v) ? 0 : 1);
    return [...m.entries()].map(([v, c]) => ({ c, v }))
        .filter(t => t.c !== 0)
        .sort((a, b) => rank(a.v) - rank(b.v) || (a.v < b.v ? -1 : a.v > b.v ? 1 : 0));
}

// Build a {clue, answer, answerDisplay, worked} from a clue expression string
// and the fully simplified answer term list.
function _mkAlg(clueExpr, verb, answerTerms, worked) {
    const combined = _combineTerms(answerTerms);
    if (combined.length === 0) return null;          // everything cancelled — skip
    const ans = _polyLatex(combined);
    return {
        clue: `${verb}:\n$${clueExpr}$`,
        answer: ans.replace(/ /g, ''),
        answerDisplay: `$${ans}$`,
        worked: worked || `Collect like terms: $${_polyLatex(answerTerms)} = ${ans}$`,
    };
}

// Worked line for an expansion or collection: the expression, then its simplified form.
function _algWorked(lhs, terms) {
    return `$${lhs} = ${_polyLatex(_combineTerms(terms))}$`;
}

// ---- 1. Adding & subtracting like terms --------------------
function _genLikeTerms(rng, diff) {
    const v = rc(rng, _ALG_VARS);
    if (diff === 'Easy') {
        // a·v ± b·v with a positive result
        if (rng() < 0.5) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9);
            const t = [{ c: a, v }, { c: b, v }];
            return _mkAlg(_polyLatex(t), 'Simplify', t, _algWorked(_polyLatex(t), t));
        }
        const a = ri(rng, 6, 12), b = ri(rng, 1, a - 1);
        const t = [{ c: a, v }, { c: -b, v }];
        return _mkAlg(_polyLatex(t), 'Simplify', t, _algWorked(_polyLatex(t), t));
    }
    if (diff === 'Medium') {
        // two variables, four terms scrambled; later occurrences may be negative
        const w = _otherVar(rng, v);
        const a1 = ri(rng, 2, 8), b1 = ri(rng, 2, 8);
        const a2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        const b2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        if (a1 + a2 === 0 || b1 + b2 === 0) return null;     // keep both variables present
        const terms = [{ c: a1, v }, { c: b1, v: w }, { c: a2, v }, { c: b2, v: w }];
        return _mkAlg(_polyLatex(terms), 'Simplify', terms, _algWorked(_polyLatex(terms), terms));
    }
    // Hard: a quadratic-ish mix — v², v and a constant, scrambled
    const sq1 = ri(rng, 1, 4), sq2 = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
    const l1 = ri(rng, 2, 6), l2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
    const c1 = ri(rng, 1, 8), c2 = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
    if (sq1 + sq2 === 0) return null;                         // keep the v² term
    const sqv = `${v}^2`;
    const terms = [{ c: sq1, v: sqv }, { c: l1, v }, { c: c1, v: '' },
        { c: sq2, v: sqv }, { c: l2, v }, { c: c2, v: '' }];
    return _mkAlg(_polyLatex(terms), 'Simplify', terms, _algWorked(_polyLatex(terms), terms));
}

// ---- 2. Expand brackets and simplify -----------------------
function _genExpandSimplify(rng, diff) {
    if (diff === 'Easy') {
        // a(x ± b)
        const a = ri(rng, 2, 6), b = ri(rng, 1, 9), s = rng() < 0.5 ? 1 : -1;
        const clue = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s * b, v: '' }])})`;
        const terms = [{ c: a, v: 'x' }, { c: a * s * b, v: '' }];
        return _mkAlg(clue, rc(rng, ['Expand', 'Expand the brackets', 'Multiply out the brackets', 'Expand and simplify', 'Multiply out', 'Remove the brackets']), terms,
            `$${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s * b, v: '' }])}) = ${_polyLatex(terms)}$`);
    }
    if (diff === 'Medium') {
        const type = ri(rng, 0, 2);
        if (type === 0) {
            // a(bx ± c)
            const a = ri(rng, 2, 5), b = ri(rng, 2, 5), c = ri(rng, 1, 7), s = rng() < 0.5 ? 1 : -1;
            const clue = `${a}(${_polyLatex([{ c: b, v: 'x' }, { c: s * c, v: '' }])})`;
            const t = [{ c: a * b, v: 'x' }, { c: a * s * c, v: '' }];
            return _mkAlg(clue, rc(rng, ['Expand', 'Multiply out', 'Expand the brackets']), t, _algWorked(clue, t));
        }
        if (type === 1) {
            // x(x ± b)  → x² ± bx
            const b = ri(rng, 1, 9), s = rng() < 0.5 ? 1 : -1;
            const clue = `x(${_polyLatex([{ c: 1, v: 'x' }, { c: s * b, v: '' }])})`;
            const t = [{ c: 1, v: 'x^2' }, { c: s * b, v: 'x' }];
            return _mkAlg(clue, rc(rng, ['Expand', 'Multiply out', 'Expand the brackets']), t, _algWorked(clue, t));
        }
        // a(x ± b) ± c  (expand then collect the constant)
        const a = ri(rng, 2, 6), b = ri(rng, 1, 7), c = ri(rng, 1, 9);
        const s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1;
        const clue = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s1 * b, v: '' }])}) ${s2 > 0 ? '+' : '-'} ${c}`;
        const t = [{ c: a, v: 'x' }, { c: a * s1 * b, v: '' }, { c: s2 * c, v: '' }];
        return _mkAlg(clue, 'Expand and simplify', t, _algWorked(clue, t));
    }
    // Hard: a(x ± b) ± c(x ± d) → collect like terms
    const a = ri(rng, 2, 5), b = ri(rng, 1, 8), c = ri(rng, 2, 5), d = ri(rng, 1, 8);
    const s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1, sBracket = rng() < 0.5 ? 1 : -1;
    if (a + sBracket * c === 0) return null;                  // keep an x term in the answer
    const left = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s1 * b, v: '' }])})`;
    const right = `${c}(${_polyLatex([{ c: 1, v: 'x' }, { c: s2 * d, v: '' }])})`;
    const clue = `${left} ${sBracket > 0 ? '+' : '-'} ${right}`;
    const terms = [{ c: a, v: 'x' }, { c: a * s1 * b, v: '' },
        { c: sBracket * c, v: 'x' }, { c: sBracket * c * s2 * d, v: '' }];
    return _mkAlg(clue, 'Expand and simplify', terms, _algWorked(clue, terms));
}

// ---- 3. Factorise using the highest common factor ----------
// Builds the question by multiplying a factor (number, or number×variable)
// through a bracket whose terms are coprime, so the stated factor is exactly
// the HCF and the answer is guaranteed correct.
function _genFactoriseHCF(rng, diff) {
    const coprime = (...xs) => xs.reduce((g, x) => gcd(g, Math.abs(x)), 0) === 1;
    if (diff === 'Easy') {
        // h(px ± q),  gcd(p, q) = 1
        let p, q; do { p = ri(rng, 1, 6); q = ri(rng, 1, 9); } while (!coprime(p, q));
        const h = ri(rng, 2, 6), s = rng() < 0.5 ? 1 : -1;
        const clue = _polyLatex([{ c: h * p, v: 'x' }, { c: h * q * s, v: '' }]);
        const bracket = _polyLatex([{ c: p, v: 'x' }, { c: q * s, v: '' }]);
        return _mkFactorAns(clue, `${h}(${bracket})`,
            `$${h} \\text{ is the HCF}: \\; ${h}(${bracket})$`,
            rc(rng, ['Factorise', 'Factorise fully', 'Factorise the expression', 'Write in factorised form',
                'Factorise by taking out the HCF', 'Write with the HCF outside the bracket']));
    }
    if (diff === 'Medium') {
        // common variable factor: h·x(px ± q)  →  from h·p·x² ± h·q·x
        let p, q; do { p = ri(rng, 1, 5); q = ri(rng, 1, 8); } while (!coprime(p, q));
        const h = ri(rng, 1, 5), s = rng() < 0.5 ? 1 : -1;
        const clue = _polyLatex([{ c: h * p, v: 'x^2' }, { c: h * q * s, v: 'x' }]);
        const fac = `${h === 1 ? '' : h}x`;
        const bracket = _polyLatex([{ c: p, v: 'x' }, { c: q * s, v: '' }]);
        return _mkFactorAns(clue, `${fac}(${bracket})`,
            `$\\text{HCF} = ${fac}: \\; ${fac}(${bracket})$`,
            rc(rng, ['Factorise', 'Factorise fully', 'Write in factorised form']));
    }
    // Hard: three coprime terms with a numeric HCF: h(px ± qy ± r)
    let p, q, r; do { p = ri(rng, 1, 6); q = ri(rng, 1, 6); r = ri(rng, 1, 8); } while (!coprime(p, q, r));
    const h = ri(rng, 2, 7), s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1;
    const y = _otherVar(rng, 'x');
    const clue = _polyLatex([{ c: h * p, v: 'x' }, { c: h * q * s1, v: y }, { c: h * r * s2, v: '' }]);
    const bracket = _polyLatex([{ c: p, v: 'x' }, { c: q * s1, v: y }, { c: r * s2, v: '' }]);
    return _mkFactorAns(clue, `${h}(${bracket})`,
        `$\\text{HCF} = ${h}: \\; ${h}(${bracket})$`);
}

// ---- 4. Factorise a common bracket / by grouping -----------
function _genFactoriseBracket(rng, diff) {
    if (diff === 'Hard') {
        if (rng() < 0.5) {
            // Grouping with a coefficient: (px + m)(y + n)
            //   = p·xy + p·n·x + m·y + m·n
            const p = ri(rng, 2, 4);
            // (px + m) must have no common factor, or the answer is not fully factorised (3x − 6 is 3(x − 2)).
            let m = 0;
            do { m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1); } while (gcd(p, Math.abs(m)) !== 1);
            const n = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
            const clue = _polyLatex([{ c: p, v: 'xy' }, { c: p * n, v: 'x' }, { c: m, v: 'y' }, { c: m * n, v: '' }]);
            const ans = `(${_polyLatex([{ c: p, v: 'x' }, { c: m, v: '' }])})(${_polyLatex([{ c: 1, v: 'y' }, { c: n, v: '' }])})`;
            return _mkFactorAns(clue, ans, `$\\text{Group in pairs and factor}: \\; ${ans}$`);
        }
        // Grouping: (x + m)(y + n) = xy + n·x + m·y + m·n  (four terms)
        const x = 'x', y = 'y';
        const m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const n = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const clue = _polyLatex([{ c: 1, v: 'xy' }, { c: n, v: x }, { c: m, v: y }, { c: m * n, v: '' }]);
        const ans = `(${_polyLatex([{ c: 1, v: x }, { c: m, v: '' }])})(${_polyLatex([{ c: 1, v: y }, { c: n, v: '' }])})`;
        return _mkFactorAns(clue, ans,
            `$${x}(${_polyLatex([{ c: 1, v: y }, { c: n, v: '' }])}) ${m < 0 ? '-' : '+'} ${Math.abs(m)}(${_polyLatex([{ c: 1, v: y }, { c: n, v: '' }])}) = ${ans}$`);
    }
    const piece2 = (t, B) => `${t.v === '' ? Math.abs(t.c) : (t.c < 0 ? '-' : '') + (Math.abs(t.c) === 1 ? t.v : `${Math.abs(t.c)}${t.v}`)}(${B})`;
    if (diff === 'Medium' && rng() < 0.5) {
        // Three-term common bracket:  P(B) + Q(B) ± R(B) = (B)(P + Q ± R)
        const v2 = rc(rng, _ALG_VARS), v1 = _otherVar(rng, v2), v3 = _otherVar(rng, v1, v2);
        const nB = ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1);
        const B = _polyLatex([{ c: 1, v: v2 }, { c: nB, v: '' }]);
        const t1 = { c: 1, v: v1 }, t2 = { c: 1, v: v3 }, t3 = { c: ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1), v: '' };
        const clue = `${piece2(t1, B)} + ${piece2(t2, B)} ${t3.c < 0 ? '-' : '+'} ${piece2({ c: Math.abs(t3.c), v: '' }, B)}`;
        const ans = `(${B})(${_polyLatex([t1, t2, t3])})`;
        return _mkFactorAns(clue, ans, `$\\text{Common factor } (${B}): \\; ${ans}$`);
    }
    // Easy / Medium: a visible common bracket  P(B) ± Q(B) = (B)(P ± Q)
    const v2 = rc(rng, _ALG_VARS);
    const v1 = _otherVar(rng, v2);
    const nB = ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1);
    const B = _polyLatex([{ c: 1, v: v2 }, { c: nB, v: '' }]);
    // First multiplier is a variable; second is a constant (Easy) or another variable (Medium)
    const P = { c: 1, v: v1 };
    const Q = diff === 'Medium' && rng() < 0.5
        ? { c: 1, v: _otherVar(rng, v1, v2) }
        : { c: ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1), v: '' };
    const piece = (t) => `${t.v === '' ? Math.abs(t.c) : (t.c < 0 ? '-' : '') + (Math.abs(t.c) === 1 ? t.v : `${Math.abs(t.c)}${t.v}`)}(${B})`;
    const clue = `${piece(P)} ${Q.c < 0 ? '-' : '+'} ${piece({ c: Math.abs(Q.c), v: Q.v })}`;
    const ans = `(${B})(${_polyLatex([P, Q])})`;
    return _mkFactorAns(clue, ans, `$\\text{Common factor } (${B}): \\; ${ans}$`);
}

// Factorised answers are products of brackets, not a sum, so they use their own
// builder (the polynomial combiner would try to "simplify" them).
function _mkFactorAns(clueExpr, ansLatex, worked, verb = 'Factorise') {
    return {
        clue: `${verb}:\n$${clueExpr}$`,
        answer: ansLatex.replace(/ /g, ''),
        answerDisplay: `$${ansLatex}$`,
        ...(worked ? { worked } : {}),
    };
}

// ---- 6. Write an algebraic expression from words -----------
function _genWordExpression(rng, diff) {
    const v = rc(rng, _ALG_VARS);
    if (diff === 'Easy') {
        const n = ri(rng, 2, 12);
        const forms = [
            { c: `The sum of $${v}$ and $${n}$`,        a: _polyLatex([{ c: 1, v }, { c: n, v: '' }]), w: `Sum means add: $${v} + ${n}$` },
            { c: `$${n}$ more than $${v}$`,             a: _polyLatex([{ c: 1, v }, { c: n, v: '' }]), w: `More than means add: $${v} + ${n}$` },
            { c: `$${v}$ increased by $${n}$`,          a: _polyLatex([{ c: 1, v }, { c: n, v: '' }]), w: `Increased by means add: $${v} + ${n}$` },
            { c: `$${n}$ less than $${v}$`,             a: _polyLatex([{ c: 1, v }, { c: -n, v: '' }]), w: `"Less than" reverses the order: $${v} - ${n}$` },
            { c: `$${v}$ decreased by $${n}$`,          a: _polyLatex([{ c: 1, v }, { c: -n, v: '' }]), w: `Decreased by means subtract: $${v} - ${n}$` },
            { c: `The product of $${n}$ and $${v}$`,    a: _polyLatex([{ c: n, v }]), w: `Product means multiply: $${n}${v}$` },
            { c: `Twice the number $${v}$`,             a: _polyLatex([{ c: 2, v }]), w: `Twice means multiply by $2$: $2${v}$` },
            { c: `Half of $${v}$`,                      a: `\\frac{${v}}{2}`, w: `Half means divide by $2$: $\\frac{${v}}{2}$` },
        ];
        const f = rc(rng, forms);
        return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: _plainExpr(f.a), answerDisplay: `$${f.a}$`, worked: f.w };
    }
    if (diff === 'Medium') {
        const m = ri(rng, 2, 6), n = ri(rng, 2, 12);
        const forms = [
            { c: `$${n}$ more than $${m}$ times $${v}$`,                a: _polyLatex([{ c: m, v }, { c: n, v: '' }]), w: `Multiply first: $${m}${v}$, then add $${n}$` },
            { c: `$${n}$ less than the product of $${m}$ and $${v}$`,   a: _polyLatex([{ c: m, v }, { c: -n, v: '' }]), w: `Product first: $${m}${v}$, then take away $${n}$` },
            { c: `$${m}$ times $${v}$, then subtract $${n}$`,          a: _polyLatex([{ c: m, v }, { c: -n, v: '' }]), w: `Multiply first: $${m}${v}$, then subtract $${n}$` },
            { c: `The product of $${m}$ and $${v}$, increased by $${n}$`, a: _polyLatex([{ c: m, v }, { c: n, v: '' }]), w: `Product first: $${m}${v}$, then add $${n}$` },
        ];
        const f = rc(rng, forms);
        return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: f.a.replace(/ /g, ''), answerDisplay: `$${f.a}$`, worked: `${f.w}: $${f.a}$` };
    }
    // Hard: bracketed / fractional expressions
    const m = ri(rng, 2, 6), n = ri(rng, 2, 9);
    const sumStr = _polyLatex([{ c: 1, v }, { c: n, v: '' }]);
    const diffStr = _polyLatex([{ c: 1, v }, { c: -n, v: '' }]);
    const forms = [
        { c: `The product of $${m}$ and the sum of $${v}$ and $${n}$`,       a: `${m}(${sumStr})`, w: `Bracket the sum $(${sumStr})$, then multiply by $${m}$` },
        { c: `$${m}$ times the difference of $${v}$ and $${n}$`,             a: `${m}(${diffStr})`, w: `Bracket the difference $(${diffStr})$, then multiply by $${m}$` },
        { c: `The sum of $${v}$ and $${n}$, all divided by $${m}$`,          a: `\\frac{${sumStr}}{${m}}`, w: `Bracket the sum $(${sumStr})$ over $${m}$` },
    ];
    const f = rc(rng, forms);
    return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: _plainExpr(f.a), answerDisplay: `$${f.a}$`, worked: `${f.w}: $${f.a}$` };
}

// Plain-text form of a display expression for the `answer` field — strips spaces
// and turns \frac{p}{q} into (p)/q so no raw LaTeX command lands in `answer`.
function _plainExpr(s) {
    return s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/$2').replace(/ /g, '');
}


// ---- Identify graph type, Core (MA5-NLI-C-02): straight lines, parabolas and exponentials only ----
//   Easy:   name the type from its equation.
//   Medium: name the type from a table of values (constant first differences = straight line,
//           constant second differences = parabola, constant ratio = exponential).
//   Hard:   multiple choice on a feature of the graph or on the form of the equation.
const _GRAPH_HINT = {
    'straight line': '$mx + c$ form',
    parabola: '$x^2$ term',
    exponential: '$a^x$ form',
    hyperbola: '$xy = k$ form',
    cubic: '$x^3$ term',
    'square root': '$\\sqrt{x}$ form',
    circle: '$x^2 + y^2$ form',
};
const _article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

function _lineEq(m, c) {
    const mStr = m === 1 ? '' : m === -1 ? '-' : `${m}`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return `y = ${mStr}x${cStr}`;
}

function _quadEq(a, c) {
    const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return `y = ${aStr}x^2${cStr}`;
}

// n distinct items from arr, in random order (Fisher-Yates on the seeded rng).
function _pickN(rng, arr, n) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
}

function _identifyGraphCore(rng, diff) {
    if (diff === 'Easy') {
        const type = rc(rng, ['straight line', 'parabola', 'exponential']);
        let eq;
        if (type === 'straight line') eq = _lineEq(rc(rng, [1, -1, 2, -2, 3]), ri(rng, -5, 5));
        else if (type === 'parabola') eq = _quadEq(rc(rng, [1, -1, 2, -2]), ri(rng, -5, 5));
        else {
            const base = rc(rng, [2, 3, 4, 5, 10]);
            eq = rng() < 0.3 ? `y = ${base}^{-x}` : `y = ${base}^x`;
        }
        const ph = rng() < 0.25
            ? rc(rng, [
                `A scientist models data with $${eq}$. What type of relationship is this?`,
                `An engineer uses $${eq}$ to model a system. Classify the graph type.`,
                `The equation $${eq}$ describes a pattern. What type of curve is it?`,
            ])
            : rc(rng, [
                `Identify the type of graph represented by $${eq}$.`,
                `What type of curve does $${eq}$ represent?`,
                `Name the graph: $${eq}$.`,
                `Classify the relationship: $${eq}$.`,
            ]);
        // Name plus a reason, so the working area stays.
        const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
        return {
            clue: `${ph} Give a reason.`, answer: named, answerDisplay: named,
            worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}`,
        };
    }

    if (diff === 'Medium') {
        const type = rc(rng, ['straight line', 'parabola', 'exponential']);
        const x0 = rc(rng, [0, 0, 1]);
        const xs = [0, 1, 2, 3, 4].map(i => x0 + i);
        let ys, worked;
        if (type === 'straight line') {
            const m = rc(rng, [-3, -2, -1, 1, 2, 3, 4]), c = ri(rng, -6, 6);
            ys = xs.map(x => m * x + c);
            worked = `Each step in $x$ changes $y$ by $${m}$, so the first differences are constant → straight line`;
        } else if (type === 'parabola') {
            const a = rc(rng, [1, -1, 2, -2]), c = ri(rng, -6, 6);
            ys = xs.map(x => a * x * x + c);
            const d1 = ys.slice(1).map((y, i) => y - ys[i]);
            const d2 = d1.slice(1).map((d, i) => d - d1[i]);
            worked = `First differences ${d1.map(d => `$${d}$`).join(', ')} are not constant; second differences are all $${d2[0]}$ → parabola`;
        } else {
            // Growth or decay, with a varied starting value, so the same five
            // points rarely repeat on a page.
            const base = rc(rng, [2, 3]), k = rc(rng, [1, 2, 3, 5]);
            const decay = rng() < 0.4;
            const pows = xs.map((_, i) => k * base ** i);
            ys = decay ? pows.reverse() : pows;
            worked = decay
                ? `Each $y$ is $\\frac{1}{${base}}$ of the one before (constant ratio) → exponential`
                : `Each $y$ is $${base}$ times the one before (constant ratio) → exponential`;
        }
        // The points are written in the clue (not only in a diagram) so each question's text is unique.
        const pts = xs.map((x, i) => `$(${x}, ${ys[i]})$`).join(', ');
        const ph = rc(rng, [
            `These points all lie on one type of graph: ${pts}. Identify the type of graph.`,
            `Use these points from a table of values to identify the type of graph: ${pts}.`,
            `A table of values gives the points ${pts}. Which type of graph do they lie on?`,
            `Which type of graph passes through all of the points ${pts}?`,
            `The points ${pts} lie on a single graph. Name the type of graph.`,
            `Classify the graph that passes through every one of the points ${pts}.`,
        ]);
        return { clue: ph, answer: type, answerDisplay: type, worked };
    }

    // Hard: multiple choice on a feature of the graph or on the form of the equation.
    const variant = ri(rng, 0, 2);
    if (variant === 0) {
        // Only an exponential has the x-axis as an asymptote and a y-intercept of 1.
        const correct = rc(rng, ['y = 2^x', 'y = 3^x', 'y = 5^x', 'y = 2^{-x}', 'y = 3^{-x}', 'y = (\\frac{1}{2})^x']);
        const pick = _pickN(rng, ['y = x^2 + 1', 'y = 2x + 1', 'y = -x + 1', 'y = x^2 - 1'], 3);
        const stem = rc(rng, [
            'Which equation could describe a curve with a $y$-intercept of $1$ and the $x$-axis as an asymptote?',
            'Which equation has a graph that crosses the $y$-axis at $1$ and approaches the $x$-axis as an asymptote?',
        ]);
        const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: 'Only an exponential ($a^x$) has the $x$-axis as an asymptote; parabolas and lines do not' };
    }
    if (variant === 1) {
        // Only a parabola has a turning point.
        const correct = _quadEq(rc(rng, [1, -1, 2, -2]), ri(rng, -6, 6));
        const pool = ['y = 2^x', 'y = (\\frac{1}{2})^x', 'y = 3x + 2', 'y = -2x + 5', 'y = 10^{-x}'];
        const pick = _pickN(rng, pool, 3);
        const stem = rc(rng, [
            'Which equation describes a graph with a turning point?',
            'Which of these graphs has a maximum or minimum point?',
        ]);
        const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: 'Only a parabola ($ax^2 + c$) has a turning point; exponentials and lines do not' };
    }
    // Which equation is an exponential, including disguised forms with a negative exponent or a fraction base?
    const correct = rc(rng, ['y = 2^{-x}', 'y = (\\frac{1}{2})^x', 'y = 5^x', 'y = 10^{-x}', 'y = 4^x']);
    const pool = ['y = x^2 - 4', 'y = 5x + 2', 'y = x^2 + x', 'y = -3x + 1', 'y = 2x^2'];
    const pick = _pickN(rng, pool, 3);
    const stem = rc(rng, [
        'Which of these is an exponential equation?',
        'Which of these equations describes an exponential relationship?',
    ]);
    const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
    return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
        worked: 'An exponential has the variable in the power ($a^x$); the others are parabolas or straight lines' };
}

// ---- Identify graph type, Path (MA5-NLI-P-01): cubic, hyperbola, square root and circle,
//      with the Core types mixed in ----
function _identifyGraphPath(rng, diff) {
    // One equal share per graph type: Easy 4 types, Medium 5, Hard 7.
    const KINDS = ['parabola', 'exponential', 'hyperbola', 'straight line', 'cubic', 'square root', 'circle'];
    const type = rc(rng, KINDS.slice(0, diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 7));
    let eq;
    if (type === 'straight line') {
        eq = _lineEq(rc(rng, [1, -1, 2, -2, 3]), ri(rng, -5, 5));
    } else if (type === 'parabola') {
        const a = rc(rng, diff === 'Easy' ? [1, -1] : [1, -1, 2, -2, 3]);
        const c = ri(rng, -5, 5);
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
        if (rng() < 0.4 && diff !== 'Easy') {
            const h = ri(rng, -3, 3);
            const hPart = h > 0 ? `(x - ${h})` : h < 0 ? `(x + ${Math.abs(h)})` : 'x';
            eq = `y = ${aStr}${hPart}^2${cStr}`;
        } else {
            eq = `y = ${aStr}x^2${cStr}`;
        }
    } else if (type === 'exponential') {
        const base = rc(rng, [2, 3, 4, 5, 10]);
        const neg = rng() < 0.3;
        const coeff = diff === 'Hard' && rng() < 0.3 ? rc(rng, [-1, 2, -2]) : null;
        const expPart = neg ? `${base}^{-x}` : `${base}^x`;
        eq = coeff ? `y = ${coeff === -1 ? '-' : coeff}${expPart}` : `y = ${expPart}`;
    } else if (type === 'hyperbola') {
        const k = rc(rng, diff === 'Easy' ? [1, 2, 4, 6] : [-8, -5, -3, -2, 2, 3, 5, 8, 10, 12]);
        eq = `xy = ${k}`;
    } else if (type === 'cubic') {
        const a = rc(rng, [1, -1, 2]);
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        eq = `y = ${aStr}x^3`;
    } else if (type === 'circle') {
        eq = `x^2 + y^2 = ${rc(rng, [4, 9, 16, 25, 36])}`;
    } else {
        eq = rc(rng, ['y = \\sqrt{x}', 'y = -\\sqrt{x}', 'y = \\sqrt{x + 1}']);
    }
    if (diff === 'Hard') {
        // Hard: a claim to check. A student (or label) names the wrong graph type and the
        // answer is the correct type with a reason, so the Medium "identify the type" wording is not used.
        const wrong = rc(rng, KINDS.filter(k => k !== type));
        const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
        const phH = rc(rng, [
            `A student says the graph of $${eq}$ is a ${wrong} graph. Identify the correct type of graph and give a reason.`,
            `Correct this claim: "$${eq}$ is a ${wrong} graph." Name the correct type of graph and give a reason.`,
            `Someone labels the graph of $${eq}$ as a ${wrong} graph. Which type is it really? Give a reason.`,
        ]);
        return { clue: phH, answer: named, answerDisplay: named,
            worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}, not ${_article(wrong)} ${wrong}` };
    }
    const ph = rng() < 0.25
        ? rc(rng, [
            `A scientist models data with $${eq}$. What type of relationship is this?`,
            `An engineer uses $${eq}$ to model a system. Classify the graph type.`,
            `The equation $${eq}$ describes a pattern. What type of curve is it?`,
        ])
        : rc(rng, [
            `Identify the type of graph represented by $${eq}$.`,
            `What type of curve does $${eq}$ represent?`,
            `Name the graph: $${eq}$.`,
            `Classify the relationship: $${eq}$.`,
        ]);
    // Name plus a reason, so the working area stays.
    const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
    return { clue: `${ph} Give a reason.`, answer: named, answerDisplay: named,
        worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}` };
}

// ---- Exponential graphs (MA5-NLI-C-02, Core) ----------------------
// y = a^x and y = (1/a)^x only (k·a^x + c is Path). Facts taught: the
// y-intercept is always 1, the asymptote is y = 0, growth or decay by a
// base, table values, and doubling / tripling in context.
function _exponentialGraph(rng, diff) {
    if (diff === 'Easy') {
        const kind = rc(rng, ['yint', 'asym', 'trend', 'eval']);
        if (kind === 'eval') {
            const b = rc(rng, [2, 3]);
            const xv = rc(rng, [-2, -1, 0, 1, 2, 3]);
            const ph = rc(rng, [
                `Evaluate $y = ${b}^x$ when $x = ${xv}$.`,
                `For $y = ${b}^x$, find $y$ when $x = ${xv}$.`,
                `Find the value of $y$ on the graph of $y = ${b}^x$ when $x = ${xv}$.`,
            ]);
            if (xv < 0) {
                const d = Math.pow(b, -xv);
                return { clue: ph, answer: `1/${d}`, answerDisplay: `$y = \\frac{1}{${d}}$`,
                    worked: `$${b}^{${xv}} = \\frac{1}{${b}^{${-xv}}} = \\frac{1}{${d}}$` };
            }
            const v = Math.pow(b, xv);
            return { clue: ph, answer: String(v), answerDisplay: `$y = ${v}$`,
                worked: `$${b}^{${xv}} = ${v}$` };
        }
        const b = rc(rng, [2, 3, 4, 5, 10]);
        const flip = rng() < 0.5;
        const eqB = flip ? `y = \\left(\\frac{1}{${b}}\\right)^x` : `y = ${b}^x`;
        if (kind === 'yint') {
            return { clue: rc(rng, [
                `State the $y$-intercept of $${eqB}$.`,
                `Find the $y$-intercept of the graph of $${eqB}$.`,
            ]), answer: '1', answerDisplay: '$y = 1$',
                worked: 'Any base to the power $0$ is $1$, so the $y$-intercept is $1$' };
        }
        if (kind === 'asym') {
            return { clue: rc(rng, [
                `State the equation of the horizontal asymptote of $${eqB}$.`,
                `What is the horizontal asymptote of $${eqB}$?`,
                `Find the equation of the asymptote of $${eqB}$.`,
            ]), answer: 'y=0', answerDisplay: '$y = 0$',
                worked: 'The graph approaches the $x$-axis but never touches it, so the asymptote is $y = 0$' };
        }
        // trend: base above 1 rises; base 1/b (below 1) falls
        return { clue: rc(rng, [
            `Is $${eqB}$ increasing or decreasing?`,
            `State whether the graph of $${eqB}$ is increasing or decreasing.`,
            `As $x$ increases, does $${eqB}$ increase or decrease?`,
        ]), answer: flip ? 'decreasing' : 'increasing', answerDisplay: flip ? 'decreasing' : 'increasing',
            worked: flip ? `Base $\\frac{1}{${b}} < 1$, so $y$ falls as $x$ increases`
                         : `Base $${b} > 1$, so $y$ rises as $x$ increases` };
    }

    if (diff === 'Medium') {
        const kind = rc(rng, ['table', 'check', 'growth']);
        if (kind === 'table') {
            const b = rc(rng, [2, 3, 4, 5]);
            const x0 = rc(rng, [0, 1, 2]);
            const xs = [0, 1, 2, 3].map(i => x0 + i);
            const ys = xs.map(x => Math.pow(b, x));
            const miss = rc(rng, [1, 2, 3]);
            const row = ys.map((v, i) => (i === miss ? '?' : String(v))).join(', ');
            return { clue: rc(rng, [
                `Complete the table of values for $y = ${b}^x$. For $x = ${xs.join(', ')}$, the values of $y$ are $${row}$. Find the missing value of $y$.`,
                `The table shows $y = ${b}^x$ for $x = ${xs.join(', ')}$, with $y = ${row}$. What is the missing $y$-value?`,
            ]), answer: String(ys[miss]), answerDisplay: `$y = ${ys[miss]}$`,
                worked: `$${b}^{${xs[miss]}} = ${ys[miss]}$, so the missing $y$-value is $${ys[miss]}$` };
        }
        if (kind === 'check') {
            const b = rc(rng, [2, 3, 4, 5]);
            const x = rc(rng, [1, 2, 3, 4]);
            const bx = Math.pow(b, x);
            const on = rng() < 0.5;
            const y = on ? bx : bx + rc(rng, [1, -1, 2]);
            return { clue: rc(rng, [
                `Does the point $(${x}, ${y})$ lie on the graph of $y = ${b}^x$? Answer yes or no.`,
                `Is $(${x}, ${y})$ a point on $y = ${b}^x$? Answer yes or no.`,
            ]), answer: on ? 'Yes' : 'No', answerDisplay: on ? 'Yes' : 'No',
                worked: `$${b}^{${x}} = ${bx}$, ${on ? `which matches $y = ${y}$` : `which does not equal $${y}$`}` };
        }
        // growth in context: value after n whole periods
        const b = rc(rng, [2, 3]);
        const P = rc(rng, [5, 10, 20, 25, 50, 100]);
        let n = ri(rng, 2, 6);
        while (P * Math.pow(b, n) > 10000) n--;
        const A = P * Math.pow(b, n);
        const verb = b === 2 ? 'doubles' : 'triples';
        const unit = rc(rng, ['hour', 'day', 'year']);
        return { clue: rc(rng, [
            `A colony starts with $${P}$ bacteria and ${verb} every ${unit}. How many bacteria are there after $${n}$ ${unit}s?`,
            `A sample starts with $${P}$ cells and ${verb} each ${unit}. Find the number of cells after $${n}$ ${unit}s.`,
            `A quantity starts at $${P}$ and ${verb} every ${unit}. What is its value after $${n}$ ${unit}s?`,
        ]), answer: String(A), answerDisplay: `$${A}$`,
            worked: `$${P} \\times ${b}^{${n}} = ${A}$` };
    }

    // Hard: compare two curves, find where they meet, find the base from a point,
    // or find when a doubling (or tripling) quantity first exceeds a value.
    const kind = rc(rng, ['compare', 'meet', 'base', 'exceed']);
    if (kind === 'compare' || kind === 'meet') {
        const bases = [2, 3, 4, 5, 10];
        const a = rc(rng, bases);
        let b = rc(rng, bases);
        while (b === a) b = rc(rng, bases);
        const hi = Math.max(a, b), lo = Math.min(a, b);
        if (kind === 'compare') {
            return { clue: rc(rng, [
                `The curves $y = ${a}^x$ and $y = ${b}^x$ both pass through $(0, 1)$. For $x > 0$, which curve is steeper?`,
                `Both $y = ${a}^x$ and $y = ${b}^x$ pass through $(0, 1)$. Which curve rises more steeply for $x > 0$?`,
            ]), answer: `y=${hi}^x`, answerDisplay: `$y = ${hi}^x$`,
                worked: `For $x > 0$ the larger base grows faster, and $${hi} > ${lo}$` };
        }
        return { clue: rc(rng, [
            `Find the coordinates of the point where $y = ${a}^x$ and $y = ${b}^x$ intersect.`,
            `At what point do the graphs of $y = ${a}^x$ and $y = ${b}^x$ meet?`,
        ]), answer: '(0,1)', answerDisplay: '$(0, 1)$',
            worked: 'Both equal $1$ when $x = 0$, since any base to the power $0$ is $1$' };
    }
    if (kind === 'base') {
        const x = rc(rng, [2, 3]);
        const a = x === 2 ? ri(rng, 2, 10) : ri(rng, 2, 6);
        const Y = Math.pow(a, x);
        return { clue: rc(rng, [
            `The curve $y = a^x$ passes through $(${x}, ${Y})$. Find the value of $a$.`,
            `A curve of the form $y = a^x$ passes through $(${x}, ${Y})$. What is $a$?`,
        ]), answer: `a=${a}`, answerDisplay: `$a = ${a}$`,
            worked: `$a^{${x}} = ${Y}$, so $a = ${a}$` };
    }
    // exceed: first whole period at which the quantity is more than T
    const P = rc(rng, [2, 3, 4, 5, 6]);
    const b = rc(rng, [2, 3]);
    const T = rc(rng, [50, 100, 200, 500, 1000, 2000]);
    const unit = rc(rng, ['hour', 'day']);
    const verb = b === 2 ? 'doubles' : 'triples';
    let n = 1;
    while (P * Math.pow(b, n) <= T) n++;
    return { clue: rc(rng, [
        `A culture starts with $${P}$ cells and ${verb} every ${unit}. After how many whole ${unit}s does it first contain more than $${T}$ cells?`,
        `A quantity starts at $${P}$ and ${verb} each ${unit}. Find the smallest whole number of ${unit}s after which the quantity exceeds $${T}$.`,
        `The number of items starts at $${P}$ and ${verb} every ${unit}. How many whole ${unit}s pass before there are more than $${T}$ items?`,
    ]), answer: String(n), answerDisplay: `$${n}$`,
        worked: `$${P} \\times ${b}^{${n - 1}} = ${P * Math.pow(b, n - 1)} \\le ${T}$, but $${P} \\times ${b}^{${n}} = ${P * Math.pow(b, n)} > ${T}$, so $n = ${n}$` };
}

// ---- Non-linear Relationships (Stage 5 new topic) -----------
function genNonLinear(rng, diff, allowedOps) {
    const OPS = ['parabola-features', 'parabola-sketch', 'identify-graph', 'exponential-graph', 'identify-graph-path'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'parabola-features') {
        const hPool = diff === 'Easy' ? [-3, -2, -1, 1, 2, 3, 4] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
        const h = rc(rng, hPool);
        const kRange = diff === 'Easy' ? [-3, 4] : diff === 'Medium' ? [-5, 5] : [-8, 8];
        const k = ri(rng, kRange[0], kRange[1]);
        const xPart = `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})`;
        const kPart = k === 0 ? '' : (k > 0 ? ` + ${k}` : ` - ${Math.abs(k)}`);
        const eq = `${xPart}^2${kPart}`;
        if (diff === 'Easy') {
            const yInt = h * h + k;
            // Alternate between vertex and y-intercept questions
            if (rng() < 0.35) {
                const ph = rng() < 0.3
                    ? `The height of a ball is modelled by $h = ${eq}$ where $x$ is the horizontal distance. Find the $y$-intercept.`
                    : rc(rng, [
                        `Find the $y$-intercept of $y = ${eq}$.`,
                        `What is the $y$-intercept of the parabola $y = ${eq}$?`,
                    ]);
                return {
                    clue: ph, answer: String(yInt), answerDisplay: `$y = ${yInt}$`,
                    worked: `$y\\text{-int: set } x = 0: ${eqChain(`y = (0 ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart}`, `${h * h}${kPart}`, `${yInt}`)}$`,
                    diagram: { type: 'parabola', h, k, a: 1 },
                };
            }
            const ph = rng() < 0.3
                ? `A projectile follows the path $y = ${eq}$. What is the {{concept:turning point}}?`
                : rc(rng, [
                    `State the {{concept:vertex}} of the parabola $y = ${eq}$.`,
                    `Find the {{concept:vertex}} of $y = ${eq}$.`,
                    `What is the {{concept:turning point}} of $y = ${eq}$?`,
                ]);
            return {
                clue: ph, answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `$y = (x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} \\Rightarrow \\text{vertex} = (${h}, ${k})$`,
                diagram: { type: 'parabola', h, k, a: 1, hideVertexLabel: true },
            };
        }
        if (diff === 'Medium') {
            // Alternate between axis of symmetry, y-intercept, and x-intercepts (factored form)
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                const ph = rc(rng, [
                    `State the {{concept:axis of symmetry}} of $y = ${eq}$.`,
                    `Find the {{concept:axis of symmetry}} of the parabola $y = ${eq}$.`,
                ]);
                return {
                    clue: ph, answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
                    worked: `$y = (x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} \\Rightarrow x = ${h}$`,
                    diagram: { type: 'parabola', h, k, a: 1, hideVertexLabel: true },
                };
            }
            if (variant === 1) {
                const yInt = h * h + k;
                const ph = `Find the $y$-intercept of $y = ${eq}$.`;
                return {
                    clue: ph, answer: String(yInt), answerDisplay: `$y = ${yInt}$`,
                    worked: `$y\\text{-int: } y = (0 ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} = ${yInt}$`,
                    diagram: { type: 'parabola', h, k, a: 1 },
                };
            }
            // x-intercepts from factored form y = (x-r1)(x-r2)
            const r1 = ri(rng, -5, 5), r2 = ri(rng, -5, 5);
            if (r1 === r2) return genNonLinear(rng, diff, allowedOps);
            const r1Part = r1 > 0 ? `(x - ${r1})` : r1 < 0 ? `(x + ${Math.abs(r1)})` : 'x';
            const r2Part = r2 > 0 ? `(x - ${r2})` : r2 < 0 ? `(x + ${Math.abs(r2)})` : 'x';
            const ph = `Find the $x$-intercepts of $y = ${r1Part}${r2Part}$.`;
            const ans = r1 < r2 ? `x=${r1},x=${r2}` : `x=${r2},x=${r1}`;
            const disp = r1 < r2 ? `$x = ${r1}$ and $x = ${r2}$` : `$x = ${r2}$ and $x = ${r1}$`;
            return {
                clue: ph, answer: ans, answerDisplay: disp,
                worked: `$\\text{Set } y = 0: ${r1Part}${r2Part} = 0 \\Rightarrow x = ${r1} \\text{ or } x = ${r2}$`,
            };
        }
        // Hard: expanded form → find vertex or axis using x = -b/2a
        const a = rc(rng, [1, 1, 2, -1, -2]);
        const bCoeff = -2 * a * h, cCoeff = a * h * h + k;
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const bStr = bCoeff > 0 ? `+ ${bCoeff}x` : bCoeff < 0 ? `- ${Math.abs(bCoeff)}x` : '';
        const cStr = cCoeff === 0 ? '' : (cCoeff > 0 ? ` + ${cCoeff}` : ` - ${Math.abs(cCoeff)}`);
        const hp = h < 0 ? `(${h})` : `${h}`;   // bracket a negative vertex x-value: (−1)², never −1²
        if (rng() < 0.5) {
            const ph = `Find the {{concept:axis of symmetry}} of $y = ${aStr}x^2 ${bStr}${cStr}$ using $x = -\\dfrac{b}{2a}$.`;
            return {
                clue: ph, answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
                worked: `$x = -\\frac{${bCoeff}}{2 \\times ${a}} = -\\frac{${bCoeff}}{${2 * a}} = ${h}$`,
            };
        }
        const ph = `Find the {{concept:vertex}} of $y = ${aStr}x^2 ${bStr}${cStr}$ using $x = -\\dfrac{b}{2a}$.`;
        return {
            clue: ph, answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
            worked: `$x = -\\frac{${bCoeff}}{${2 * a}} = ${h}, \\; y = ${a === 1 ? '' : a + '\\times'}${hp}^2 ${bStr.replace('x', `\\times ${hp}`)}${cStr} = ${k}$`,
        };
    }

    if (op === 'parabola-sketch') {
        const aPool = diff === 'Easy' ? [1, -1] : diff === 'Medium' ? [1, -1, 2, -2] : [2, -2, 3, -3, 0.5, -0.5];
        const hPool = diff === 'Easy' ? [-3, -2, -1, 0, 1, 2, 3] : [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
        const [kLo, kHi] = diff === 'Easy' ? [-3, 5] : diff === 'Medium' ? [-6, 6] : [-8, 8];
        const a = rc(rng, aPool);
        const h2 = rc(rng, hPool);
        const k2 = a < 0 ? Math.max(0, ri(rng, kLo, kHi)) : ri(rng, kLo, kHi);
        const opens = a > 0 ? 'upward' : 'downward';
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const xPart = h2 === 0 ? 'x' : `(x ${h2 > 0 ? `- ${h2}` : `+ ${Math.abs(h2)}`})`;
        const kPart = k2 === 0 ? '' : (k2 > 0 ? ` + ${k2}` : ` - ${Math.abs(k2)}`);
        const eq = `${aStr}${xPart}^2${kPart}`;
        const yIntercept = a * h2 * h2 + k2;
        // y-intercept working substitutes x = 0 (not x = h): (0 - h)² for a shifted vertex
        const at0 = h2 === 0 ? '0' : `(0 ${h2 > 0 ? `- ${h2}` : `+ ${-h2}`})`;
        if (diff === 'Hard') {
            const ph = rc(rng, [
                `For $y = ${eq}$, state the vertex, direction it opens, and $y$-intercept.`,
                `Describe the key features of $y = ${eq}$: vertex, direction, and $y$-intercept.`,
                `For $y = ${eq}$, state the vertex, whether it has a maximum or minimum, and the $y$-intercept.`,
            ]);
            // The key answers every wording above: the turning point is a minimum when the
            // parabola opens upward (a > 0) and a maximum when it opens downward.
            const maxMin = a > 0 ? 'minimum' : 'maximum';
            const answerDisplay = `Vertex $(${h2}, ${k2})$, ${maxMin} (opens ${opens}), $y$-int $${yIntercept}$`;
            const answer = `(${h2},${k2}) ${maxMin} (opens ${opens}), y=${yIntercept}`;
            return { clue: ph, answer, answerDisplay, diagram: { type: 'parabola', h: h2, k: k2, a, hideVertexLabel: true },
                worked: `$\\text{Vertex } (${h2}, ${k2}), \\text{ opens ${opens} (${maxMin})}. \\text{Set } x = 0: y = ${a === 1 ? '' : a === -1 ? '-' : a + ' \\times '}${at0}^2${kPart} = ${yIntercept}$` };
        }
        const ph = rc(rng, [
            `For $y = ${eq}$, state the vertex and direction it opens.`,
            `State the vertex and concavity of $y = ${eq}$.`,
        ]);
        const answerDisplay = `Vertex $(${h2}, ${k2})$, opens ${opens}`;
        const answer = `(${h2},${k2})${opens[0].toUpperCase()}`;
        return { clue: ph, answer, answerDisplay, diagram: { type: 'parabola', h: h2, k: k2, a, hideVertexLabel: true }, worked: `Vertex $= (${h2}, ${k2})$, $a ${a > 0 ? '>' : '<'} 0$ so opens ${opens}` };
    }

    if (op === 'identify-graph') return _identifyGraphCore(rng, diff);
    if (op === 'identify-graph-path') return _identifyGraphPath(rng, diff);
    if (op === 'exponential-graph') return _exponentialGraph(rng, diff);

    return null;
}

// Worked line for a prime factorisation: the division ladder, or the count of
// divisions by each prime when the ladder would run past one printed line.
function _primeLadder(n, f, tex) {
    const steps = [];
    let m = n;
    for (const { p, e } of f) for (let i = 0; i < e; i++) { if (m !== p) steps.push(`${m} \\div ${p} = ${m / p}`); m /= p; }
    if (steps.length <= 4) return `$${steps.join(',\\ ')}$ (prime), so $${n} = ${tex}$`;
    const times = ['once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times'];
    return `Divide by ${f.map(({ p, e }) => `$${p}$ ${times[e - 1]}`).join(', ')}, so $${n} = ${tex}$`;
}


// ============================================================
// INDICES (Stage 4 introduces; Stage 5 adds zero + negative)
// ============================================================
// A product of powers of one base, written in index form when the value is above 1000:
// "Simplify … leaving your answer in index form", answer 5^8 (not 390 625).
function _indexFormProduct(base, exps, sum) {
    const clue = `Simplify $${exps.map(e => `${base}^{${e}}`).join(' \\times ')}$, leaving your answer in index form.`;
    return {
        clue,
        answer: `${base}^${sum}`,
        answerDisplay: `$${base}^{${sum}}$`,
        worked: `$${exps.map(e => `${base}^{${e}}`).join(' \\times ')} = ${base}^{${exps.join('+')}} = ${base}^{${sum}}$`,
    };
}
function genIndices(rng, diff, allowedOps) {
    const OPS = ['indices-evaluate', 'indices-multiply', 'indices-divide', 'indices-power',
                 'primes', 'hcf-lcm', 'divisibility',
                 'indices-zero', 'indices-fraction', 'indices-negative'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    const verb = rc(rng, CALC_VERBS);

    if (op === 'indices-evaluate') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 5), exp = ri(rng, 2, 4);
            const ans = Math.pow(base, exp);
            const expanded = Array(exp).fill(base).join(' \\times ');
            return {
                clue: rc(rng, [
                    `${verb}\n$${base}^{${exp}}$`,
                    `What is $${base}^{${exp}}$?`,
                    `Find the value of $${base}^{${exp}}$ in full.`,
                    `Raise $${base}$ to the power of $${exp}$. What is the answer?`,
                    `What is $${base}$ to the power of $${exp}$?`,
                    `Multiply $${base}$ by itself $${exp}$ times. What is the result?`,
                    `Write the value of $${base}^{${exp}}$ as a whole number.`,
                ]),
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${base}^{${exp}} = ${expanded} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const base = ri(rng, 3, 12), exp = ri(rng, 2, 3);
                const ans = Math.pow(base, exp);
                return {
                    clue: `${verb}\n$${base}^{${exp}}$`,
                    answer: String(ans),
                    answerDisplay: `$${ans}$`,
                    worked: `$${base}^{${exp}} = ${ans}$`,
                };
            }
            if (type === 1) {
                const n = ri(rng, 5, 15);
                return {
                    clue: `What is the square of $${n}$?`,
                    answer: String(n * n),
                    answerDisplay: `$${n * n}$`,
                    worked: `$${n}^2 = ${n} \\times ${n} = ${n * n}$`,
                };
            }
            const n = ri(rng, 3, 8);
            return {
                clue: `What is the cube of $${n}$?`,
                answer: String(n * n * n),
                answerDisplay: `$${n * n * n}$`,
                worked: `$${n}^3 = ${n} \\times ${n} \\times ${n} = ${n * n * n}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 2);
        if (type === 0) {
            const b1 = ri(rng, 2, 5), e1 = ri(rng, 2, 4);
            let b2 = ri(rng, 2, 5);
            if (b2 === b1) b2 = b1 < 5 ? b1 + 1 : 2;
            const e2 = ri(rng, 2, 3);
            const v1 = Math.pow(b1, e1), v2 = Math.pow(b2, e2);
            const ans = v1 * v2;
            if (ans > 999999) return null;
            return {
                clue: `${verb}\n$${b1}^{${e1}} \\times ${b2}^{${e2}}$`,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${b1}^{${e1}} \\times ${b2}^{${e2}} = ${v1} \\times ${v2} = ${ans}$`,
            };
        }
        if (type === 1) {
            // Two roots multiplied: a square root and a cube root of perfect powers (two steps).
            const r1 = ri(rng, 2, 9), r2 = ri(rng, 2, 5);
            const sq = r1 * r1, cube = r2 * r2 * r2, ans = r1 * r2;
            return {
                clue: `Evaluate $\\sqrt{${sq}} \\times \\sqrt[3]{${cube}}$`,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$\\sqrt{${sq}} = ${r1}$ and $\\sqrt[3]{${cube}} = ${r2}$, so $${r1} \\times ${r2} = ${ans}$`,
            };
        }
        // A square root divided by a cube root, which is a whole number (two steps).
        const kq = ri(rng, 2, 6), rc3 = ri(rng, 2, 4);
        const numRoot = kq * rc3, sqQ = numRoot * numRoot, cubeQ = rc3 * rc3 * rc3;
        return {
            clue: `Evaluate $\\sqrt{${sqQ}} \\div \\sqrt[3]{${cubeQ}}$`,
            answer: String(kq),
            answerDisplay: `$${kq}$`,
            worked: `$\\sqrt{${sqQ}} = ${numRoot}$ and $\\sqrt[3]{${cubeQ}} = ${rc3}$, so $${numRoot} \\div ${rc3} = ${kq}$`,
        };
    }

    if (op === 'indices-multiply') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 5);
            const m = ri(rng, 2, 3), n = ri(rng, 1, 2);
            const sum = m + n;
            const ans = Math.pow(base, sum);
            if (ans > 999999) return null;
            // Above 1000 the product is written in index form (5^8, not 390 625): "Simplify … in index form".
            if (ans > 1000) return _indexFormProduct(base, [m, n], sum);
            return {
                clue: rc(rng, [
                    `${verb}\n$${base}^{${m}} \\times ${base}^{${n}}$`,
                    `What is $${base}^{${m}} \\times ${base}^{${n}}$?`,
                    `Find the product $${base}^{${m}} \\times ${base}^{${n}}$.`,
                    `Find the whole-number value of $${base}^{${m}} \\times ${base}^{${n}}$.`,
                    `Evaluate $${base}^{${m}} \\times ${base}^{${n}}$, giving a whole number.`,
                    `Work out the value of $${base}^{${m}} \\times ${base}^{${n}}$.`,
                ]),
                answer: String(ans),
                answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m}+${n}} = ${base}^{${sum}} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const base = ri(rng, 2, 7);
                const m = ri(rng, 2, 5), n = ri(rng, 2, 4);
                const sum = m + n;
                const ans = Math.pow(base, sum);
                if (ans > 999999) return null;
                if (ans > 1000) return _indexFormProduct(base, [m, n], sum);
                return {
                    clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}}$`,
                    answer: String(ans),
                    answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                    worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m}+${n}} = ${base}^{${sum}} = ${ans}$`,
                };
            }
            if (type === 1) {
                const base = ri(rng, 2, 8);
                const m = ri(rng, 2, 5), n = ri(rng, 2, 4);
                const sum = m + n;
                return {
                    clue: `Simplify $${base}^{${m}} \\times ${base}^{${n}}$, writing your answer as a power of $${base}$.`,
                    answer: `${base}^${sum}`,
                    answerDisplay: `$${base}^{${sum}}$`,
                    worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m}+${n}} = ${base}^{${sum}}$`,
                };
            }
            const base = ri(rng, 2, 5);
            const m = ri(rng, 1, 3), n = ri(rng, 1, 3), p = ri(rng, 1, 3);
            const sum = m + n + p;
            const ans = Math.pow(base, sum);
            if (ans > 999999) return null;
            if (ans > 1000) return _indexFormProduct(base, [m, n, p], sum);
            return {
                clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}} \\times ${base}^{${p}}$`,
                answer: String(ans),
                answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                worked: `$${base}^{${m}} \\times ${base}^{${n}} \\times ${base}^{${p}} = ${base}^{${m}+${n}+${p}} = ${base}^{${sum}} = ${ans}$`,
            };
        }
        // Hard: each type needs one more step than the Easy product — a missing index found from
        // the index law, coefficients and indices combined, or the index law worked back from an area.
        const type = ri(rng, 0, 2);
        if (type === 0) {
            const base = ri(rng, 2, 6);
            const missing = ri(rng, 2, 5), n = ri(rng, 2, 5);
            const total = missing + n;
            const phMissing = rc(rng, [
                `Find the missing index: $${base}^{?} \\times ${base}^{${n}} = ${base}^{${total}}$`,
                `What index should replace the ? so that $${base}^{?} \\times ${base}^{${n}} = ${base}^{${total}}$?`,
                `Find the value of $?$ in $${base}^{?} \\times ${base}^{${n}} = ${base}^{${total}}$.`,
            ]);
            return {
                clue: phMissing,
                answer: String(missing),
                answerDisplay: `$${missing}$`,
                worked: `$? + ${n} = ${total}$, so $? = ${total} - ${n} = ${missing}$`,
            };
        }
        if (type === 1) {
            const base = ri(rng, 2, 5), c = ri(rng, 2, 6), d = ri(rng, 2, 6);
            const m = ri(rng, 1, 3), n = ri(rng, 1, 3);
            const s = m + n;
            const ans = c * d * Math.pow(base, s);
            if (ans > 999999) return null;
            const phCoef = rc(rng, [
                `${verb}\n$${c} \\times ${base}^{${m}} \\times ${d} \\times ${base}^{${n}}$`,
                `Evaluate $${c} \\times ${base}^{${m}} \\times ${d} \\times ${base}^{${n}}$.`,
            ]);
            return {
                clue: phCoef,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${c} \\times ${d} = ${c * d}$ and $${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${s}}$, so the value is $${c * d} \\times ${base}^{${s}} = ${ans}$`,
            };
        }
        // square side: the area is base^(2s) written as base^m × base^n, so the side is base^s
        const base = ri(rng, 2, 9), s = ri(rng, 2, 3);
        const m = ri(rng, 1, s), n = 2 * s - m;
        const side = Math.pow(base, s);
        const phSquare = rc(rng, [
            `A square has an area of $${base}^{${m}} \\times ${base}^{${n}}$ cm². Find its side length in cm.`,
            `A square tile has an area of $${base}^{${m}} \\times ${base}^{${n}}$ cm². What is the length of one side, in cm?`,
        ]);
        return {
            clue: phSquare,
            answer: String(side),
            answerDisplay: `$${side}$`,
            worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${2 * s}}$, so the side is $\\sqrt{${base}^{${2 * s}}} = ${base}^{${s}} = ${side}$ cm`,
        };
    }

    if (op === 'indices-divide') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 5);
            const n = ri(rng, 1, 2), extra = ri(rng, 1, 2);
            const m = n + extra;
            const ans = Math.pow(base, extra);
            if (ans > 999999) return null;
            return {
                clue: rc(rng, [
                    `${verb}\n$${base}^{${m}} \\div ${base}^{${n}}$`,
                    `What is $${base}^{${m}} \\div ${base}^{${n}}$?`,
                    `Find $${base}^{${m}} \\div ${base}^{${n}}$ as a whole number.`,
                    `Find the quotient $${base}^{${m}} \\div ${base}^{${n}}$.`,
                    `Evaluate $${base}^{${m}} \\div ${base}^{${n}}$, then write the answer as a whole number.`,
                    `Use the index law for division to find $${base}^{${m}} \\div ${base}^{${n}}$.`,
                    `Work out the quotient $${base}^{${m}} \\div ${base}^{${n}}$, giving a whole number.`,
                ]),
                answer: String(ans),
                answerDisplay: `$${base}^{${extra}} = ${ans}$`,
                worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${extra}} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const base = ri(rng, 2, 7);
            const n = ri(rng, 2, 4), extra = ri(rng, 2, 4);
            const m = n + extra;
            if (type === 0) {
                const ans = Math.pow(base, extra);
                if (ans > 999999) return null;
                return {
                    clue: `${verb}\n$${base}^{${m}} \\div ${base}^{${n}}$`,
                    answer: String(ans),
                    answerDisplay: `$${base}^{${extra}} = ${ans}$`,
                    worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${extra}} = ${ans}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `Simplify $${base}^{${m}} \\div ${base}^{${n}}$, writing your answer as a power of $${base}$.`,
                    `What single power of $${base}$ is equal to $${base}^{${m}} \\div ${base}^{${n}}$?`,
                    `Which power of $${base}$ equals $${base}^{${m}} \\div ${base}^{${n}}$?`,
                    `Subtract the indices to simplify $${base}^{${m}} \\div ${base}^{${n}}$, leaving a power of $${base}$.`,
                    `Simplify the quotient $${base}^{${m}} \\div ${base}^{${n}}$ using the index laws, as a power of $${base}$.`,
                    `Write $${base}^{${m}} \\div ${base}^{${n}}$ in index form, as a power of $${base}$.`,
                ]),
                answer: `${base}^${extra}`,
                answerDisplay: `$${base}^{${extra}}$`,
                worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${extra}}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 2);
        if (type === 0) {
            // Sam divides the indices instead of subtracting them: he writes a^k for a^(m - n).
            const base = ri(rng, 2, 5);
            const n = ri(rng, 2, 3), k = ri(rng, 2, 4);
            const m = n * k, correct = m - n;
            if (correct === k) return null;
            const ans = Math.pow(base, correct);
            if (ans > 999999) return null;
            const clue = rc(rng, [
                `Sam says $${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${k}}$. Explain his error, then give the correct answer as a number.`,
                `Sam divides ${base} to the power ${m} by ${base} to the power ${n} and gets ${base} to the power ${k}. Explain his mistake, then find the correct value.`,
                `Sam says $${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${k}}$. Identify his mistake and give the correct answer as a number.`,
                `Sam thinks $${base}^{${m}} \\div ${base}^{${n}}$ equals $${base}^{${k}}$. Explain the error and calculate the correct value.`,
                `Sam works out ${base} to the power ${m} divided by ${base} to the power ${n} and writes ${base} to the power ${k}. Find the mistake and the correct answer.`,
            ]);
            return {
                clue,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${correct}} = ${ans}$`,
            };
        }
        if (type === 1) {
            const base = ri(rng, 2, 6);
            const result = ri(rng, 1, 4), miss = ri(rng, 2, 5);
            const m = miss + result;
            return {
                clue: `Find the missing index: $${base}^{${m}} \\div ${base}^{?} = ${base}^{${result}}$`,
                answer: String(miss),
                answerDisplay: `$${miss}$`,
                worked: `$${m} - ? = ${result}$, so $? = ${m} - ${result} = ${miss}$`,
            };
        }
        // Combined multiply + divide
        const base = ri(rng, 2, 5);
        const m = ri(rng, 2, 4), n = ri(rng, 2, 4), p = ri(rng, 1, 3);
        const total = m + n - p;
        if (total < 1) return null;
        const ans = Math.pow(base, total);
        if (ans > 999999) return null;
        return {
            clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$`,
            answer: String(ans),
            answerDisplay: `$${base}^{${total}} = ${ans}$`,
            worked: `$${base}^{${m}+${n}-${p}} = ${base}^{${total}} = ${ans}$`,
        };
    }

    if (op === 'indices-power') {
        if (diff === 'Easy') {
            // 4 x 3 = 12 (base, m) pairs, so a page can hold 12 different questions.
            const base = ri(rng, 2, 5);
            const m = ri(rng, 2, 4), n = 2;
            const prod = m * n;
            const ans = Math.pow(base, prod);
            if (ans > 999999) return null;
            return {
                clue: rc(rng, [
                    `${verb}\n$(${base}^{${m}})^{${n}}$`,
                    `What is $(${base}^{${m}})^{${n}}$?`,
                    `Find the value of $(${base}^{${m}})^{${n}}$ as a whole number.`,
                    `What is the value of $(${base}^{${m}})^{${n}}$, written as a whole number?`,
                    `Find the numerical value of $(${base}^{${m}})^{${n}}$.`,
                    `Work out $(${base}^{${m}})^{${n}}$ by multiplying the indices.`,
                    `Evaluate $(${base}^{${m}})^{${n}}$, giving a whole number.`,
                ]),
                answer: String(ans),
                answerDisplay: `$${base}^{${prod}} = ${ans}$`,
                worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${prod}} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const base = ri(rng, 2, 5);
            const m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const prod = m * n;
            if (type === 0) {
                const ans = Math.pow(base, prod);
                if (ans > 999999) return null;
                return {
                    clue: `${verb}\n$(${base}^{${m}})^{${n}}$`,
                    answer: String(ans),
                    answerDisplay: `$${base}^{${prod}} = ${ans}$`,
                    worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${prod}} = ${ans}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `Simplify $(${base}^{${m}})^{${n}}$, writing your answer as a power of $${base}$.`,
                    `Write $(${base}^{${m}})^{${n}}$ as a single power of $${base}$.`,
                    `Which power of $${base}$ is equal to $(${base}^{${m}})^{${n}}$?`,
                    `Express $(${base}^{${m}})^{${n}}$ in index form, as a power of $${base}$.`,
                    `Multiply the indices in $(${base}^{${m}})^{${n}}$. Give your answer as a power of $${base}$.`,
                    `Simplify $(${base}^{${m}})^{${n}}$ using the power law, leaving a power of $${base}$.`,
                ]),
                answer: `${base}^${prod}`,
                answerDisplay: `$${base}^{${prod}}$`,
                worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${prod}}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 2);
        if (type === 0) {
            // Sam adds the indices instead of multiplying them: he writes a^(m + n) for a^(mn).
            const base = ri(rng, 2, 4);
            const m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const correct = m * n;
            if (correct === m + n) return null;
            const ans = Math.pow(base, correct);
            if (ans > 999999) return null;
            const clue = rc(rng, [
                `Sam says $(${base}^{${m}})^{${n}} = ${base}^{${m + n}}$. Explain his error, then give the correct answer as a number.`,
                `Sam works out $(${base}^{${m}})^{${n}}$ and says the answer is ${base} to the power ${m + n}. Explain the mistake and find the correct value.`,
                `Sam says $(${base}^{${m}})^{${n}} = ${base}^{${m + n}}$. Identify his mistake and give the correct answer as a number.`,
                `Sam claims that $(${base}^{${m}})^{${n}}$ equals ${base} to the power ${m + n}. Find the error and calculate the correct value.`,
                `Sam simplifies $(${base}^{${m}})^{${n}}$ and writes ${base} to the power ${m + n}. Explain the mistake, then find the correct answer.`,
            ]);
            return {
                clue,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${correct}} = ${ans}$`,
            };
        }
        if (type === 1) {
            const base = ri(rng, 2, 5);
            const missing = ri(rng, 2, 4), n = ri(rng, 2, 3);
            const prod = missing * n;
            return {
                clue: `Find the missing index: $(${base}^{?})^{${n}} = ${base}^{${prod}}$`,
                answer: String(missing),
                answerDisplay: `$${missing}$`,
                worked: `$? \\times ${n} = ${prod}$, so $? = ${prod} \\div ${n} = ${missing}$`,
            };
        }
        // Combined: (a^m)^n × a^p
        const base = ri(rng, 2, 4);
        const m = ri(rng, 2, 3), n = ri(rng, 2, 3), p = ri(rng, 1, 3);
        const total = m * n + p;
        const ans = Math.pow(base, total);
        if (ans > 999999) return null;
        return {
            clue: `${verb}\n$(${base}^{${m}})^{${n}} \\times ${base}^{${p}}$`,
            answer: String(ans),
            answerDisplay: `$${base}^{${total}} = ${ans}$`,
            worked: `$(${base}^{${m}})^{${n}} \\times ${base}^{${p}} = ${base}^{${m * n}} \\times ${base}^{${p}} = ${base}^{${m * n}+${p}} = ${base}^{${total}} = ${ans}$`,
        };
    }

    if (op === 'indices-zero') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 10);
            if (rng() < 0.5) {
                // zero index inside a product: a^0 × b = b
                const b2 = ri(rng, 2, 10);
                return { clue: `${verb}\n$${base}^0 \\times ${b2}$`, answer: String(b2), answerDisplay: `$${b2}$`,
                    worked: `$${base}^0 \\times ${b2} = 1 \\times ${b2} = ${b2}$` };
            }
            return { clue: `${verb}\n$${base}^0$`, answer: '1', answerDisplay: '$1$',
                worked: `Any non-zero number to the power $0$ equals $1$.` };
        }
        if (diff === 'Medium') {
            const base = ri(rng, 2, 20), extra = ri(rng, 1, 5);
            if (rng() < 0.5) {
                // two zero-index terms: a^0 + b^0 + k = 2 + k
                const b2 = ri(rng, 2, 20), ans = 2 + extra;
                return { clue: `${verb}\n$${base}^0 + ${b2}^0 + ${extra}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                    worked: `$1 + 1 + ${extra} = ${ans}$` };
            }
            const ans = 1 + extra;
            return { clue: `${verb}\n$${base}^0 + ${extra}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `$${base}^0 + ${extra} = 1 + ${extra} = ${ans}$` };
        }
        // Hard: a zero index and a negative index together, with a pronumeral to substitute
        // (x⁰ = 1 and x⁻ⁿ = 1/xⁿ), so the working is more than Medium's numeric zero index
        const hx = rc(rng, [2, 3, 4]), hm = ri(rng, 2, 6), ha = ri(rng, 2, 9);
        if (rng() < 0.5) {
            const coef = hm * hx * hx, ans = ha + hm;
            return { clue: `${verb}\n$${ha}x^0 + ${coef}x^{-2}$, when $x = ${hx}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `$${ha} \\times ${hx}^0 + ${coef} \\times ${hx}^{-2} = ${ha} \\times 1 + \\dfrac{${coef}}{${hx * hx}} = ${ha} + ${hm} = ${ans}$` };
        }
        const coef1 = hm * hx, ans1 = ha + hm;
        return { clue: `${verb}\n$${coef1}x^{-1} + ${ha}x^0$, when $x = ${hx}$`, answer: String(ans1), answerDisplay: `$${ans1}$`,
            worked: `$${coef1} \\times ${hx}^{-1} + ${ha} \\times ${hx}^0 = \\dfrac{${coef1}}{${hx}} + ${ha} \\times 1 = ${hm} + ${ha} = ${ans1}$` };
    }

    // ---- Number properties (MA4-IND-C-01): primes / HCF·LCM / divisibility ----
    if (op === 'primes') {
        // Trial-division prime factorisation → [{p, e}, …]
        const factorise = (n) => {
            const f = []; let m = n;
            for (let p = 2; p * p <= m; p++) {
                if (m % p === 0) { let e = 0; while (m % p === 0) { m /= p; e++; } f.push({ p, e }); }
            }
            if (m > 1) f.push({ p: m, e: 1 });
            return f;
        };
        const isPrime = (n) => n >= 2 && factorise(n).length === 1 && factorise(n)[0].e === 1;
        const idxForm = (f, sep) =>
            f.map(({ p, e }) => e === 1 ? `${p}` : `${p}${sep === 'tex' ? `^{${e}}` : `^${e}`}`)
             .join(sep === 'tex' ? ' \\times ' : '×');

        if (diff === 'Easy' && rng() < 0.5) {
            // classify prime vs composite
            const n = ri(rng, 2, 40);
            const prime = isPrime(n);
            const phPrime = rc(rng, [
                `Is $${n}$ a {{concept:prime}} or {{concept:composite}} number?`,
                `Is $${n}$ a prime or a composite number?`,
                `Is $${n}$ a {{concept:prime}} number or a {{concept:composite}} number?`,
                `Is $${n}$ a prime number, or is it composite?`,
                `Is $${n}$ a composite or a prime number?`,
                `Is $${n}$ a number that is prime, or one that is composite?`,
            ]);
            return {
                clue: phPrime,
                answer: prime ? 'prime' : 'composite',
                answerDisplay: prime ? 'prime' : 'composite',
                worked: prime
                    ? `$${n}$ has no factors other than $1$ and itself, so it is prime.`
                    : `$${n} = ${idxForm(factorise(n), 'tex')}$, so it has factors other than $1$ and itself — composite.`,
            };
        }
        if (diff === 'Easy') {
            // one direct step: the smallest prime factor of a small composite
            let n = ri(rng, 4, 60);
            while (isPrime(n)) n = ri(rng, 4, 60);
            const f = factorise(n);
            const sp = f[0].p;
            const phSmall = rc(rng, [
                `What is the {{concept:smallest prime factor}} of $${n}$?`,
                `Write down the smallest prime number that divides $${n}$.`,
                `Find the smallest prime factor of $${n}$.`,
                `What is the smallest prime number that divides $${n}$ exactly?`,
                `Find the smallest prime number that is a factor of $${n}$.`,
                `Which is the smallest prime that is a factor of $${n}$?`,
            ]);
            return {
                clue: phSmall,
                answer: String(sp),
                answerDisplay: `$${sp}$`,
                worked: `$${n} = ${idxForm(f, 'tex')}$, so the smallest prime factor is $${sp}$.`,
            };
        }
        if (diff === 'Hard') {
            // Hard: a second step after factorising — count the factors, or add the distinct primes
            let n = ri(rng, 120, 600);
            while (isPrime(n)) n = ri(rng, 120, 600);
            const f = factorise(n);
            if (rng() < 0.5) {
                const nf = f.reduce((s, { e }) => s * (e + 1), 1);
                const phCount = rc(rng, [
                    `How many {{constraint:factors}} does $${n}$ have, including $1$ and $${n}$?`,
                    `Find the total number of factors of $${n}$, counting $1$ and $${n}$.`,
                    `How many different positive whole numbers divide exactly into $${n}$?`,
                    `Find the total number of factors of $${n}$, including $1$ and the number itself.`,
                    `How many different positive whole numbers divide exactly into $${n}$, including $1$ and itself?`,
                    `Using the prime factorisation of $${n}$, find the total number of factors.`,
                ]);
                return {
                    clue: phCount,
                    answer: String(nf),
                    answerDisplay: `$${nf}$`,
                    worked: `$${n} = ${idxForm(f, 'tex')}$, so the number of factors is $${f.map(({ e }) => `(${e}+1)`).join(' \\times ')} = ${nf}$`,
                };
            }
            const sumP = f.reduce((s, { p }) => s + p, 0);
            const phSum = rc(rng, [
                `Find the sum of the distinct prime factors of $${n}$.`,
                `Add together the different prime numbers that divide $${n}$.`,
                `What is the total of the distinct prime factors of $${n}$?`,
                `What is the sum of the different prime numbers that divide $${n}$?`,
                `Find the total of the distinct primes that divide $${n}$.`,
                `Add up each distinct prime factor of $${n}$. What is the total?`,
            ]);
            return {
                clue: phSum,
                answer: String(sumP),
                answerDisplay: `$${sumP}$`,
                worked: `$${n} = ${idxForm(f, 'tex')}$, so the distinct primes add to $${eqChain(f.map(({ p }) => p).join(' + '), String(sumP))}$`,
            };
        }
        // prime factorisation in index form (Medium)
        const lo = 40, hi = 200;
        let n = ri(rng, lo, hi);
        while (isPrime(n)) n = ri(rng, lo, hi); // need a composite to factorise
        const f = factorise(n);
        // Index form only makes sense when some prime repeats (exponent ≥ 2); otherwise
        // ask for the plain product of the prime factors.
        const repeatedPrime = f.some(({ e }) => e >= 2);
        const phFactor = repeatedPrime
            ? rc(rng, [
                `Express $${n}$ as a product of its {{concept:prime factors}} (use index notation).`,
                `Express $${n}$ as a product of primes, using index notation.`,
                `Express $${n}$ in index form as a product of its prime factors.`,
                `Express $${n}$ as a product of prime numbers in index form.`,
                `Express $${n}$ as a product of prime factors, using index notation.`,
                `Write $${n}$ as a product of primes in index notation.`,
                `Express $${n}$ in index form, using its prime factors.`,
                `Write $${n}$ as a product of its prime factors, using index form.`,
                `What are the prime factors of $${n}$? Give your answer in index form.`,
            ])
            : rc(rng, [
                `Express $${n}$ as a product of its {{concept:prime factors}}.`,
                `Express $${n}$ as a product of primes.`,
                `Write $${n}$ as a product of prime numbers.`,
                `Express $${n}$ as the product of its prime factors, without using powers.`,
                `What are the prime factors of $${n}$? Write them as a product.`,
            ]);
        return {
            clue: phFactor,
            answer: idxForm(f, 'plain'),
            answerDisplay: `$${n} = ${idxForm(f, 'tex')}$`,
            worked: _primeLadder(n, f, idxForm(f, 'tex')),
        };
    }

    if (op === 'hcf-lcm') {
        if (diff === 'Hard') {
            // Hard: three numbers, a worded problem, or a reverse problem that needs one more step
            const g = ri(rng, 2, 12), m1 = ri(rng, 2, 9);
            let m2 = ri(rng, 2, 9);
            while (m2 === m1) m2 = ri(rng, 2, 9);
            let m3 = ri(rng, 2, 9);
            while (m3 === m1 || m3 === m2) m3 = ri(rng, 2, 9);
            const a = g * m1, b = g * m2, c = g * m3;
            const kind = ri(rng, 0, 4);
            if (kind === 0) {
                const H3 = gcd(gcd(a, b), c);
                return { clue: rc(rng, [`Find the {{concept:highest common factor}} (HCF) of $${a}$, $${b}$ and $${c}$.`,
                        `What is the HCF of $${a}$, $${b}$ and $${c}$?`,
                        `Find the largest number that divides exactly into $${a}$, $${b}$ and $${c}$.`]),
                    answer: String(H3), answerDisplay: `$${H3}$`,
                    worked: `$\\text{HCF}(${a}, ${b}, ${c}) = ${H3}$` };
            }
            if (kind === 1) {
                const L3 = lcm(lcm(a, b), c);
                return { clue: rc(rng, [`Find the {{concept:lowest common multiple}} (LCM) of $${a}$, $${b}$ and $${c}$.`,
                        `Work out the LCM of $${a}$, $${b}$ and $${c}$.`,
                        `What is the smallest number that is a multiple of $${a}$, $${b}$ and $${c}$?`]),
                    answer: String(L3), answerDisplay: `$${L3}$`,
                    worked: `$\\text{LCM}(${a}, ${b}, ${c}) = ${L3}$` };
            }
            if (kind === 2) {
                const Lb = lcm(a, b);
                return { clue: rc(rng, [`Two buses leave the depot every $${a}$ minutes and every $${b}$ minutes. After how many minutes will they next leave the depot together?`,
                        `Two ferries depart a wharf every $${a}$ minutes and every $${b}$ minutes. After how many minutes will they next depart together?`,
                        `Two trams run every $${a}$ minutes and every $${b}$ minutes. How many minutes pass before they next run together?`]),
                    answer: String(Lb), answerDisplay: `$${Lb}$`,
                    worked: `They leave together at multiples of both, so $\\text{LCM}(${a}, ${b}) = ${Lb}$ minutes` };
            }
            if (kind === 3) {
                const Hb = gcd(a, b);
                return { clue: rc(rng, [`A teacher has $${a}$ pencils and $${b}$ pens and wants to make as many identical packs as possible, using every pencil and every pen. What is the greatest number of packs?`,
                        `A coach has $${a}$ cones and $${b}$ balls to share into identical kits, using every cone and every ball. What is the greatest number of kits possible?`]),
                    answer: String(Hb), answerDisplay: `$${Hb}$`,
                    worked: `Each pack must share the same count, so $\\text{HCF}(${a}, ${b}) = ${Hb}$ packs` };
            }
            // reverse: HCF(a, x) = H and LCM(a, x) = L, so a × x = H × L and x = H × L ÷ a
            const Hr = gcd(a, b), Lr = lcm(a, b);
            return { clue: `The HCF of $${a}$ and an unknown number $x$ is $${Hr}$, and their LCM is $${Lr}$. Find $x$.`,
                answer: String(b), answerDisplay: `$${b}$`,
                worked: `$${a} \\times x = \\text{HCF} \\times \\text{LCM}$, so $x = \\frac{${Hr} \\times ${Lr}}{${a}} = ${b}$` };
        }
        // Numbers are built as g×m, g×n (g = a shared factor) so the HCF question is a real one;
        // an occasional coprime pair (Medium/Hard) keeps "HCF = 1" in the mix.
        const gMax = diff === 'Easy' ? 6 : diff === 'Medium' ? 9 : 12, mMax = diff === 'Easy' ? 5 : diff === 'Medium' ? 7 : 9;
        const distinct = (n0, taken) => { let n = n0; while (taken.includes(n)) n = ri(rng, 2, mMax); return n; };
        const g = ri(rng, 2, gMax);
        const m1 = ri(rng, 2, mMax), m2 = distinct(ri(rng, 2, mMax), [m1]);
        let a = g * m1, b = g * m2;
        if (diff !== 'Easy' && rng() < 0.12) { do { a = ri(rng, 6, 60); b = ri(rng, 6, 60); } while (gcd(a, b) !== 1); }
        const H = gcd(a, b), L = lcm(a, b);
        const wantHCF = rng() < 0.5;
        const phHCF = rc(rng, [
            `Find the {{concept:highest common factor}} (HCF) of $${a}$ and $${b}$.`,
            `What is the {{concept:highest common factor}} of $${a}$ and $${b}$?`,
            `Work out the highest common factor of $${a}$ and $${b}$.`,
            `Find the largest number that divides exactly into both $${a}$ and $${b}$.`,
            `Which is the largest whole number that is a factor of both $${a}$ and $${b}$?`,
            `What is the largest number that divides both $${a}$ and $${b}$ exactly?`,
        ]);
        const phLCM = rc(rng, [
            `Find the {{concept:lowest common multiple}} (LCM) of $${a}$ and $${b}$.`,
            `What is the {{concept:lowest common multiple}} of $${a}$ and $${b}$?`,
            `Work out the lowest common multiple of $${a}$ and $${b}$.`,
            `Find the smallest positive number that is a multiple of both $${a}$ and $${b}$.`,
            `What is the smallest number that is a multiple of both $${a}$ and $${b}$?`,
            `Find the smallest number that both $${a}$ and $${b}$ divide into exactly.`,
        ]);
        return wantHCF
            ? { clue: phHCF,
                answer: String(H), answerDisplay: `$${H}$`,
                worked: `$\\text{HCF}(${a}, ${b}) = ${H}$` }
            : { clue: phLCM,
                answer: String(L), answerDisplay: `$${L}$`,
                worked: `$\\text{LCM}(${a}, ${b}) = ${L}$` };
    }

    if (op === 'divisibility' && diff === 'Hard') {
        // Hard: reverse problem — one digit is missing; find the smallest digit that makes the number divisible.
        const d = rc(rng, [3, 4, 6, 8, 9]);
        for (let t = 0; t < 200; t++) {
            const len = ri(rng, 4, 5);
            const digits = [ri(rng, 1, 9)];
            for (let i = 1; i < len; i++) digits.push(ri(rng, 0, 9));
            const pos = ri(rng, 1, len - 1);          // blank is never the leading digit
            const build = (x) => digits.map((g, i) => (i === pos ? x : g)).join('');
            let x = -1;
            for (let v = 0; v <= 9 && x < 0; v++) if (Number(build(v)) % d === 0) x = v;
            if (x < 0) continue;
            const pat = digits.map((g, i) => (i === pos ? '?' : String(g))).join('');
            const full = build(x);
            const ph = rc(rng, [
                `Find the smallest digit that can replace the ? in $${pat}$ so that the number is divisible by $${d}$.`,
                `The number $${pat}$ has one missing digit (the ?). What is the smallest digit that makes the number divisible by $${d}$?`,
                `Find the smallest digit to put in place of the ? so that $${pat}$ is divisible by $${d}$.`,
                `Which is the smallest digit that can replace the ? in $${pat}$ to make it divisible by $${d}$?`,
                `Find the smallest digit to put in place of the ? in $${pat}$ so that the number is divisible by $${d}$.`,
                `Which digit should replace the ? in $${pat}$ to make it divisible by $${d}$? Give the smallest one.`,
                `A digit is missing from $${pat}$, where the ? stands. What is the smallest digit that makes the number divisible by $${d}$?`,
                `Find the smallest digit, in place of the ?, that makes $${pat}$ divisible by $${d}$.`,
            ]);
            return { clue: ph, answer: String(x), answerDisplay: String(x),
                worked: `$${full} = ${d} \\times ${Number(full) / d}$, so the smallest digit is $${x}$` };
        }
        return null;
    }

    if (op === 'divisibility') {
        const RULES = {
            2:  'the last digit is even',
            3:  'the digit sum is divisible by 3',
            4:  'the last two digits form a number divisible by 4',
            5:  'the last digit is 0 or 5',
            6:  'it is divisible by both 2 and 3',
            8:  'the last three digits form a number divisible by 8',
            9:  'the digit sum is divisible by 9',
            10: 'the last digit is 0',
        };
        const divisors = diff === 'Easy' ? [2, 5, 10] : diff === 'Medium' ? [2, 3, 4, 5, 9, 10] : [3, 4, 6, 8, 9];
        const d = rc(rng, divisors);
        const lo = diff === 'Easy' ? 20 : diff === 'Medium' ? 100 : 1000;
        const hi = diff === 'Easy' ? 200 : diff === 'Medium' ? 2000 : 99999;
        // Balance Yes and No: a uniform draw was divisible only 25-27% of the time at Easy/Medium.
        let n;
        if (rng() < 0.5) {
            n = d * ri(rng, Math.ceil(lo / d), Math.floor(hi / d));
        } else {
            do { n = ri(rng, lo, hi); } while (n % d === 0);
        }
        const yes = n % d === 0;
        const digitSum = String(n).split('').reduce((s, c) => s + Number(c), 0);
        let evidence = '';
        if (d === 3 || d === 9) evidence = ` (digit sum $= ${digitSum}$)`;
        const phDiv = rc(rng, [
            `Is $${n}$ divisible by $${d}$? Use a divisibility test (answer Yes or No).`,
            `Using a divisibility test, is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Without dividing, is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Without a calculator, is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Use a divisibility test: is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Check with a divisibility test whether $${n}$ is a multiple of $${d}$. Answer Yes or No.`,
            `Is $${n}$ exactly divisible by $${d}$? Use a divisibility test and answer Yes or No.`,
            `Is $${n}$ a multiple of $${d}$? Use a divisibility rule to answer Yes or No.`,
            `Decide whether $${n}$ is divisible by $${d}$, using a divisibility test. Answer Yes or No.`,
            `Is $${n}$ a multiple of $${d}$ with no remainder? Use a divisibility rule and answer Yes or No.`,
            `Is $${n}$ a whole-number multiple of $${d}$? Answer Yes or No.`,
            `Can $${n}$ be divided by $${d}$ with no remainder? Answer Yes or No.`,
        ]);
        return {
            clue: phDiv,
            answer: yes ? 'Yes' : 'No',
            answerDisplay: yes ? 'Yes' : 'No',
            worked: `A number is divisible by $${d}$ when ${RULES[d]}${evidence}. Therefore $${n}$ is ${yes ? '' : 'not '}divisible by $${d}$.`,
        };
    }

    // indices-fraction: a^(1/n) = ⁿ√a and a^(m/n); negative fractional on Hard
    if (op === 'indices-fraction') {
        // pools chosen so answers are exact integers
        const squares = [[4, 2], [9, 3], [16, 4], [25, 5], [36, 6], [49, 7], [64, 8], [100, 10]];
        const cubes = [[8, 2], [27, 3], [64, 4], [125, 5]];
        if (diff === 'Easy') {
            const useSq = rng() < 0.5;
            const [n, r] = rc(rng, useSq ? squares : cubes);
            const den = useSq ? 2 : 3;
            return { clue: `${verb}\n$${n}^{\\frac{1}{${den}}}$`, answer: String(r), answerDisplay: `$${r}$`,
                worked: `$${n}^{\\frac{1}{${den}}} = \\sqrt[${den}]{${n}} = ${r}$` };
        }
        // a^(m/n) = (ⁿ√a)^m
        const useSq = rng() < 0.5;
        const [n, r] = rc(rng, useSq ? squares : cubes);
        const den = useSq ? 2 : 3;
        // numerator never equals the denominator (8^(3/3) is just 8): 3/2 for roots, 2/3 or 4/3 for cube roots
        const num = useSq ? 3 : rc(rng, [2, 4]);
        const val = Math.pow(r, num);
        if (diff === 'Medium') {
            return { clue: `${verb}\n$${n}^{\\frac{${num}}{${den}}}$`, answer: String(val), answerDisplay: `$${val}$`,
                worked: `$${n}^{\\frac{${num}}{${den}}} = (\\sqrt[${den}]{${n}})^{${num}} = ${r}^{${num}} = ${val}$` };
        }
        // Hard: negative fractional → 1/val
        return { clue: `${verb}\n$${n}^{-\\frac{${num}}{${den}}}$`, answer: `1/${val}`, answerDisplay: `$\\frac{1}{${val}}$`,
            worked: `$${n}^{-\\frac{${num}}{${den}}} = \\frac{1}{(\\sqrt[${den}]{${n}})^{${num}}} = \\frac{1}{${val}}$` };
    }

    // indices-negative: a^(-n) = 1/a^n, plus reciprocal-base evaluation
    if (diff === 'Easy') {
        const base = ri(rng, 2, 9);   // 8 bases x 2 forms = 16 distinct questions
        if (rng() < 0.5) {
            // reciprocal base: (1/a)^(-1) = a
            return { clue: `${verb}\n$\\left(\\frac{1}{${base}}\\right)^{-1}$`, answer: String(base), answerDisplay: `$${base}$`,
                worked: `$\\left(\\frac{1}{${base}}\\right)^{-1} = ${base}$` };
        }
        return { clue: `${verb}\n$${base}^{-1}$`, answer: `1/${base}`, answerDisplay: `$\\frac{1}{${base}}$`,
            worked: `$${base}^{-1} = \\frac{1}{${base}}$` };
    }
    if (diff === 'Medium') {
        const base = ri(rng, 2, 5), n = ri(rng, 1, 3), denom = Math.pow(base, n);
        return { clue: `${verb}\n$${base}^{-${n}}$`, answer: `1/${denom}`, answerDisplay: `$\\frac{1}{${denom}}$`,
            worked: `$${base}^{-${n}} = \\frac{1}{${base}^${n}} = \\frac{1}{${denom}}$` };
    }
    // Hard: reciprocal-base power (1/a)^(-n) = a^n, or k ÷ a^(-n) = k·a^n
    const base = ri(rng, 2, 6), n = ri(rng, 2, 3), denom = Math.pow(base, n);
    if (rng() < 0.5) {
        return { clue: rc(rng, [
            `${verb}\n$\\left(\\frac{1}{${base}}\\right)^{-${n}}$`,
            `What is $\\left(\\frac{1}{${base}}\\right)^{-${n}}$?`,
            `Find the value of $\\left(\\frac{1}{${base}}\\right)^{-${n}}$ as a whole number.`,
            `Simplify $\\left(\\frac{1}{${base}}\\right)^{-${n}}$, giving a whole number.`,
            `Write $\\left(\\frac{1}{${base}}\\right)^{-${n}}$ as a whole number.`,
            `Evaluate $\\left(\\frac{1}{${base}}\\right)^{-${n}}$. Give your answer as a whole number.`,
        ]), answer: String(denom), answerDisplay: `$${denom}$`,
            worked: `$\\left(\\frac{1}{${base}}\\right)^{-${n}} = ${base}^{${n}} = ${denom}$` };
    }
    const k = ri(rng, 2, 5), ans = k * denom;
    return { clue: `Find the value of $${k} \\div ${base}^{-${n}}$`, answer: String(ans), answerDisplay: `$${ans}$`,
        worked: `$${k} \\div ${base}^{-${n}} = ${k} \\times ${base}^{${n}} = ${k} \\times ${denom} = ${ans}$` };
}

// ============================================================
// ALGEBRAIC INDICES — index laws applied to variable bases
// (x^3 × x^4 = x^7, (2m^3)^2 = 4m^6, a^0 = 1, x^-2 = 1/x^2 …)
// Core laws (multiply / divide / power / coefficients) are Stage 4 + 5;
// zero and negative indices are gated to Stage 5 in SUB_OPS.
// ============================================================
function genAlgebraicIndices(rng, diff, allowedOps) {
    const ALL = ['alg-multiply', 'alg-divide', 'alg-power',
                 'alg-coefficients', 'alg-zero', 'alg-fraction', 'alg-negative'];
    const pool = ALL.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    const VARS = ['a', 'b', 'd', 'k', 'm', 'n', 'p', 'x', 'y'];
    const v = rc(rng, VARS);
    const simp = rc(rng, ['Simplify:', 'Simplify the expression:', 'Simplify:']);

    // base^e formatter — e=1 collapses to the bare base, e=0 to "1".
    const P = (b, e) => e === 0 ? '1' : e === 1 ? b : `${b}^{${e}}`;
    // a second variable distinct from v (for two-pronumeral questions)
    const other = () => { let w = rc(rng, VARS); while (w === v) w = rc(rng, VARS); return w; };

    // -------- fractional indices on a variable base --------
    if (op === 'alg-fraction') {
        if (diff === 'Easy') {
            // x^(1/2) × x^(3/2) = x^2  (half-integer indices summing to an integer)
            const a = rc(rng, [1, 3, 5]), b = rc(rng, [1, 3, 5]), s = (a + b) / 2;   // odd/2 + odd/2: genuine halves that sum to a whole number
            return { clue: `${simp}\n$${v}^{\\frac{${a}}{2}} \\times ${v}^{\\frac{${b}}{2}}$`,
                answer: `${v}^${s}`, answerDisplay: `$${P(v, s)}$`,
                worked: `$${v}^{\\frac{${a}}{2}+\\frac{${b}}{2}} = ${v}^{\\frac{${a + b}}{2}} = ${P(v, s)}$` };
        }
        if (diff === 'Hard') {
            // negative fractional index: (k·x^p)^(−1/n) = 1 / (k'·x^(p/n)), k a perfect n-th power
            const hroots = [[2, [[4, 2], [9, 3], [16, 4], [25, 5]]], [3, [[8, 2], [27, 3], [64, 4]]]];
            const [hn, hpool] = rc(rng, hroots);
            const [hk, hkr] = rc(rng, hpool);
            const hp = hn * ri(rng, 1, 3), houtP = hp / hn;
            const hAns = houtP === 1 ? `1/(${hkr}${v})` : `1/(${hkr}${v}^${houtP})`;
            return { clue: `${simp}\n$(${hk}${P(v, hp)})^{-\\frac{1}{${hn}}}$`,
                answer: hAns, answerDisplay: `$\\dfrac{1}{${hkr}${P(v, houtP)}}$`,
                worked: `A negative index means the reciprocal: $(${hk}${P(v, hp)})^{-\\frac{1}{${hn}}} = \\dfrac{1}{(${hk}${P(v, hp)})^{\\frac{1}{${hn}}}} = \\dfrac{1}{${hkr}${P(v, houtP)}}$` };
        }
        // (k·x^p)^(1/n) where k is a perfect n-th power and p divisible by n (Medium)
        const roots = [[2, [[4, 2], [9, 3], [16, 4], [25, 5]]], [3, [[8, 2], [27, 3], [64, 4]]]];
        const [n, pool2] = rc(rng, roots);
        const [k, kr] = rc(rng, pool2);
        const p = n * ri(rng, 1, 3);
        const outP = p / n;
        return { clue: `${simp}\n$(${k}${P(v, p)})^{\\frac{1}{${n}}}$`,
            answer: `${kr}${v}^${outP}`, answerDisplay: `$${kr}${P(v, outP)}$`,
            worked: `$(${k})^{\\frac{1}{${n}}} = ${kr}$ and $(${P(v, p)})^{\\frac{1}{${n}}} = ${P(v, outP)}$, so $= ${kr}${P(v, outP)}$` };
    }

    // -------- multiply: x^m × x^n = x^(m+n) --------
    if (op === 'alg-multiply') {
        if (diff === 'Easy') {
            const m = ri(rng, 2, 5), n = ri(rng, 2, 5), s = m + n;
            return {
                clue: `${simp}\n$${P(v, m)} \\times ${P(v, n)}$`,
                answer: `${v}^${s}`,
                answerDisplay: `$${P(v, s)}$`,
                worked: `$${P(v, m)} \\times ${P(v, n)} = ${v}^{${m}+${n}} = ${P(v, s)}$`,
            };
        }
        if (diff === 'Medium') {
            const a = ri(rng, 2, 4), b = ri(rng, 2, 4), c = ri(rng, 2, 4), s = a + b + c;
            return {
                clue: `${simp}\n$${P(v, a)} \\times ${P(v, b)} \\times ${P(v, c)}$`,
                answer: `${v}^${s}`,
                answerDisplay: `$${P(v, s)}$`,
                worked: `$${v}^{${a}+${b}+${c}} = ${P(v, s)}$`,
            };
        }
        // Hard: two different pronumerals
        const w = other();
        const a1 = ri(rng, 2, 4), b1 = ri(rng, 2, 3), a2 = ri(rng, 2, 3), b2 = ri(rng, 2, 4);
        const sv = a1 + a2, sw = b1 + b2;
        return {
            clue: `${simp}\n$${P(v, a1)}${P(w, b1)} \\times ${P(v, a2)}${P(w, b2)}$`,
            answer: `${v}^${sv}${w}^${sw}`,
            answerDisplay: `$${P(v, sv)}${P(w, sw)}$`,
            worked: `$${P(v, a1)}${P(w, b1)} \\times ${P(v, a2)}${P(w, b2)} = ${P(v, sv)}${P(w, sw)}$`,
        };
    }

    // -------- divide: x^m ÷ x^n = x^(m-n) --------
    if (op === 'alg-divide') {
        if (diff === 'Easy') {
            const n = ri(rng, 2, 4), d = ri(rng, 2, 4), m = n + d; // m > n keeps result positive
            return {
                clue: `${simp}\n$${P(v, m)} \\div ${P(v, n)}$`,
                answer: `${v}^${d}`,
                answerDisplay: `$${P(v, d)}$`,
                worked: `$${P(v, m)} \\div ${P(v, n)} = ${v}^{${m}-${n}} = ${P(v, d)}$`,
            };
        }
        if (diff === 'Medium') {
            const n = ri(rng, 2, 5), d = ri(rng, 1, 4), m = n + d;
            return {
                clue: `${simp}\n$\\dfrac{${P(v, m)}}{${P(v, n)}}$`,
                answer: `${v}^${d}`,
                answerDisplay: `$${P(v, d)}$`,
                worked: `$\\frac{${P(v, m)}}{${P(v, n)}} = ${v}^{${m}-${n}} = ${P(v, d)}$`,
            };
        }
        // Hard: coefficients that divide evenly
        const c2 = ri(rng, 2, 5), q = ri(rng, 2, 6), c1 = c2 * q;
        const n = ri(rng, 1, 4), d = ri(rng, 1, 4), m = n + d;
        return {
            clue: `${simp}\n$\\dfrac{${c1}${P(v, m)}}{${c2}${P(v, n)}}$`,
            answer: `${q}${v}^${d}`,
            answerDisplay: `$${q}${P(v, d)}$`,
            worked: `$\\frac{${c1}}{${c2}} = ${q}$, $${v}^{${m}-${n}} = ${P(v, d)}$, so $${q}${P(v, d)}$`,
        };
    }

    // -------- power of a power: (x^m)^n = x^(mn) --------
    if (op === 'alg-power') {
        if (diff === 'Easy') {
            const m = ri(rng, 2, 4), n = ri(rng, 2, 3), p = m * n;
            return {
                clue: `${simp}\n$(${P(v, m)})^{${n}}$`,
                answer: `${v}^${p}`,
                answerDisplay: `$${P(v, p)}$`,
                worked: `$(${P(v, m)})^{${n}} = ${v}^{${m} \\times ${n}} = ${P(v, p)}$`,
            };
        }
        if (diff === 'Medium') {
            // two pronumerals inside the bracket
            const w = other();
            const a = ri(rng, 2, 3), b = ri(rng, 2, 3), n = ri(rng, 2, 3);
            return {
                clue: `${simp}\n$(${P(v, a)}${P(w, b)})^{${n}}$`,
                answer: `${v}^${a * n}${w}^${b * n}`,
                answerDisplay: `$${P(v, a * n)}${P(w, b * n)}$`,
                worked: `$(${P(v, a)}${P(w, b)})^{${n}} = ${P(v, a * n)}${P(w, b * n)}$`,
            };
        }
        // Hard: product of two raised powers
        const a = ri(rng, 2, 4), na = ri(rng, 2, 3), b = ri(rng, 2, 4), nb = ri(rng, 2, 3);
        const tot = a * na + b * nb;
        return {
            clue: `${simp}\n$(${P(v, a)})^{${na}} \\times (${P(v, b)})^{${nb}}$`,
            answer: `${v}^${tot}`,
            answerDisplay: `$${P(v, tot)}$`,
            worked: `$${v}^{${a * na}} \\times ${v}^{${b * nb}} = ${P(v, tot)}$`,
        };
    }

    // -------- coefficients combined with the index laws --------
    if (op === 'alg-coefficients') {
        if (diff === 'Easy') {
            // c1·x^m × c2·x^n = (c1·c2)·x^(m+n)
            const c1 = ri(rng, 2, 5), c2 = ri(rng, 2, 5);
            const m = ri(rng, 2, 4), n = ri(rng, 1, 3), s = m + n, c = c1 * c2;
            return {
                clue: `${simp}\n$${c1}${P(v, m)} \\times ${c2}${P(v, n)}$`,
                answer: `${c}${v}^${s}`,
                answerDisplay: `$${c}${P(v, s)}$`,
                worked: `$${c1} \\times ${c2} = ${c}$, $${P(v, m)} \\times ${P(v, n)} = ${P(v, s)}$, so $${c}${P(v, s)}$`,
            };
        }
        if (diff === 'Medium') {
            // (c·x^m)^n = c^n·x^(mn)
            const c = ri(rng, 2, 5), m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const cp = Math.pow(c, n), p = m * n;
            return {
                clue: `${simp}\n$(${c}${P(v, m)})^{${n}}$`,
                answer: `${cp}${v}^${p}`,
                answerDisplay: `$${cp}${P(v, p)}$`,
                worked: `$(${c}${P(v, m)})^{${n}} = ${c}^{${n}}${v}^{${m} \\times ${n}} = ${cp}${P(v, p)}$`,
            };
        }
        // Hard: (c·x^m)^n × x^p
        const c = ri(rng, 2, 4), m = ri(rng, 2, 3), n = ri(rng, 2, 3), p = ri(rng, 1, 4);
        const cp = Math.pow(c, n), tot = m * n + p;
        return {
            clue: `${simp}\n$(${c}${P(v, m)})^{${n}} \\times ${P(v, p)}$`,
            answer: `${cp}${v}^${tot}`,
            answerDisplay: `$${cp}${P(v, tot)}$`,
            worked: `$(${c}${P(v, m)})^{${n}} = ${cp}${P(v, m * n)}$, then $\\times ${P(v, p)} = ${cp}${P(v, tot)}$`,
        };
    }

    // -------- zero index (Stage 5): x^0 = 1 --------
    if (op === 'alg-zero') {
        if (diff === 'Easy') {
            // A letter or a number base: each base gives a different question.
            const base = rng() < 0.5 ? v : String(ri(rng, 2, 9));
            return {
                clue: `${simp}\n$${base}^{0}$`,
                answer: '1',
                answerDisplay: '$1$',
                worked: `Any non-zero base to the power $0$ equals $1$, so $${base}^0 = 1$.`,
            };
        }
        if (diff === 'Medium') {
            // c·x^0 = c
            const c = ri(rng, 2, 9);
            return {
                clue: `${simp}\n$${c}${v}^{0}$`,
                answer: String(c),
                answerDisplay: `$${c}$`,
                worked: `$${v}^0 = 1$, so $${c}${v}^0 = ${c} \\times 1 = ${c}$.`,
            };
        }
        // Hard: (c·x^m)^0 + k = 1 + k
        const k = ri(rng, 1, 8), c = ri(rng, 2, 6), m = ri(rng, 2, 4);
        return {
            clue: `${simp}\n$(${c}${P(v, m)})^{0} + ${k}$`,
            answer: String(1 + k),
            answerDisplay: `$${1 + k}$`,
            worked: `$(${c}${P(v, m)})^0 = 1$, so $1 + ${k} = ${1 + k}$.`,
        };
    }

    // -------- negative index (Stage 5): x^-n = 1/x^n --------
    if (op === 'alg-negative') {
        if (diff === 'Easy') {
            const n = ri(rng, 2, 4);
            return {
                clue: `Express $${v}^{-${n}}$ with a positive index.`,
                answer: `1/${v}^${n}`,
                answerDisplay: `$\\dfrac{1}{${P(v, n)}}$`,
                worked: `$${v}^{-${n}} = \\frac{1}{${P(v, n)}}$`,
            };
        }
        if (diff === 'Medium') {
            // c·x^-n = c / x^n
            const c = ri(rng, 2, 6), n = ri(rng, 2, 4);
            return {
                clue: `Write $${c}${v}^{-${n}}$ with a positive index.`,
                answer: `${c}/${v}^${n}`,
                answerDisplay: `$\\dfrac{${c}}{${P(v, n)}}$`,
                worked: `$${c}${v}^{-${n}} = \\frac{${c}}{${P(v, n)}}$`,
            };
        }
        // Hard: x^m ÷ x^n with m < n → negative index → unit fraction
        const m = ri(rng, 1, 3), extra = ri(rng, 2, 4), n = m + extra;
        return {
            clue: `${simp}\n$${P(v, m)} \\div ${P(v, n)}$`,
            answer: `1/${v}^${extra}`,
            answerDisplay: `$\\dfrac{1}{${P(v, extra)}}$`,
            worked: `$${v}^{${m}-${n}} = ${v}^{-${extra}} = \\frac{1}{${P(v, extra)}}$`,
        };
    }

    return null;
}

// ============================================================
// LINEAR RELATIONSHIPS (Cartesian-plane work)
// ============================================================

// ---- Linear relationships: line-equation formatting helpers ----
// Signed rational n/d as LaTeX, e.g. (-3, 4) → "-\frac{3}{4}".
function _ltxFrac(n, d) {
    const s = simplify(n, d);
    const sg = (s.n < 0) !== (s.d < 0) ? '-' : '';
    const an = Math.abs(s.n), ad = Math.abs(s.d);
    return ad === 1 ? `${sg}${an}` : `${sg}\\frac{${an}}{${ad}}`;
}
// y = (mn/md)x + (cn/cd) as LaTeX (constant omitted when zero).
function _lineTex(mn, md, cn, cd = 1) {
    const m = simplify(mn, md), c = simplify(cn, cd);
    const mTxt = m.d === 1 && Math.abs(m.n) === 1 ? (m.n < 0 ? '-' : '') : _ltxFrac(m.n, m.d);
    const cTxt = c.n === 0 ? '' : ` ${c.n < 0 ? '-' : '+'} ${_ltxFrac(Math.abs(c.n), c.d)}`;
    return `y = ${mTxt}x${cTxt}`;
}
// Plain-text answer key form with an integer intercept: y=(-3/4)x+2, y=2x-5.
function _linePlain(mn, md, c) {
    const m = simplify(mn, md);
    const mTxt = m.d === 1 ? (m.n === 1 ? '' : m.n === -1 ? '-' : String(m.n)) : `(${m.n}/${m.d})`;
    return `y=${mTxt}x${c === 0 ? '' : (c > 0 ? '+' : '-') + Math.abs(c)}`;
}
// Ax + By + C = 0 with integer coefficients ("1x" / "1y" never printed).
function _generalForm(A, B, C, normalise = false) {
    if (normalise) {
        const g = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C)) || 1;
        A /= g; B /= g; C /= g;
        if (A < 0 || (A === 0 && B < 0)) { A = -A; B = -B; C = -C; }
    }
    const cx = (k, v) => (Math.abs(k) === 1 ? '' : String(Math.abs(k))) + v;
    const tex = `${A < 0 ? '-' : ''}${cx(A, 'x')} ${B < 0 ? '-' : '+'} ${cx(B, 'y')}${C === 0 ? '' : ` ${C < 0 ? '-' : '+'} ${Math.abs(C)}`} = 0`;
    return { A, B, C, tex, plain: tex.replace(/ /g, '') };
}

// Equation of a line, Core (MA5-LIN-C-02): horizontal y = c, vertical x = k and
// y = mx + c. Point-gradient and two-point forms are Path (equation-from-gp) and are not used.
function _genLineEquation(rng, diff) {
    if (diff === 'Easy') {
        const kind = rc(rng, ['horiz', 'vert', 'classify', 'grad']);
        const x = ri(rng, -6, 6), y = ri(rng, -6, 6);
        if (kind === 'horiz') {
            return { clue: rc(rng, [
                `Find the equation of the horizontal line through $(${x}, ${y})$.`,
                `Write the equation of the line through $(${x}, ${y})$ that is parallel to the $x$-axis.`,
            ]), answer: `y=${y}`, answerDisplay: `$y = ${y}$`,
                worked: `A horizontal line keeps the same $y$-value, so $y = ${y}$` };
        }
        if (kind === 'vert') {
            return { clue: rc(rng, [
                `Find the equation of the vertical line through $(${x}, ${y})$.`,
                `Write the equation of the line through $(${x}, ${y})$ that is parallel to the $y$-axis.`,
            ]), answer: `x=${x}`, answerDisplay: `$x = ${x}$`,
                worked: `A vertical line keeps the same $x$-value, so $x = ${x}$` };
        }
        if (kind === 'classify') {
            const horiz = rng() < 0.5;
            const k = ri(rng, -6, 6);
            const eq = horiz ? `y = ${k}` : `x = ${k}`;
            return { clue: rc(rng, [
                `Is the line $${eq}$ horizontal or vertical?`,
                `State whether $${eq}$ is a horizontal or a vertical line.`,
            ]), answer: horiz ? 'horizontal' : 'vertical', answerDisplay: horiz ? 'horizontal' : 'vertical',
                noWorking: true, worked: horiz ? '$y = c$ has no $x$ term, so the line is horizontal'
                              : '$x = k$ has no $y$ term, so the line is vertical' };
        }
        // gradient of a horizontal line (0) or a vertical line (undefined)
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `What is the gradient of the line $y = ${y}$?`,
                `Find the gradient of the horizontal line $y = ${y}$.`,
            ]), answer: '0', answerDisplay: '$m = 0$',
                noWorking: true, worked: 'A horizontal line has no rise, so $m = 0$' };
        }
        return { clue: rc(rng, [
            `What is the gradient of the line $x = ${x}$?`,
            `Find the gradient of the vertical line $x = ${x}$.`,
        ]), answer: 'undefined', answerDisplay: '$\\text{undefined}$',
            noWorking: true, worked: 'A vertical line has no run, so its gradient is not defined' };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // write y = mx + c from a gradient (integer or fraction) and a y-intercept
            const [n, d] = rc(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2],
                                    [1, 3], [-1, 3], [2, 3], [-2, 3], [1, 4], [-1, 4], [3, 4], [-3, 4]]);
            const c = ri(rng, -6, 6);
            const gTxt = _ltxFrac(n, d);
            const tex = _lineTex(n, d, c);
            return { clue: rc(rng, [
                `A line has gradient $${gTxt}$ and $y$-intercept $${c}$. Write its equation in the form $y = mx + c$.`,
                `Find the equation of the line with gradient $${gTxt}$ and $y$-intercept $${c}$.`,
                `Write the equation of the straight line with gradient $${gTxt}$ that crosses the $y$-axis at $(0, ${c})$.`,
            ]), answer: _linePlain(n, d, c), answerDisplay: `$${tex}$`,
                worked: `$m = ${gTxt}$ and $c = ${c}$, so $${tex}$` };
        }
        // state m and c from y = c ± kx
        const k = rc(rng, [1, 2, 3, 4, 5, 6]);
        const c = rc(rng, [-7, -5, -4, -3, -2, -1, 2, 3, 4, 5, 6, 7]);
        const minus = rng() < 0.5;
        const m = minus ? -k : k;
        const kTxt = k === 1 ? '' : String(k);
        const eq = `y = ${c} ${minus ? '-' : '+'} ${kTxt}x`;
        const mStr = m === 1 ? '' : m === -1 ? '-' : String(m);
        return { clue: rc(rng, [
            `State the gradient and the $y$-intercept of $${eq}$.`,
            `For the line $${eq}$, write down the gradient $m$ and the $y$-intercept $c$.`,
            `Identify $m$ and $c$ in the equation $${eq}$.`,
        ]), answer: `m=${m}, c=${c}`, answerDisplay: `$m = ${m}$, $c = ${c}$`,
            worked: `Rewrite as $y = ${mStr}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}$: gradient $${m}$, $y$-intercept $${c}$` };
    }

    // Hard: from a graph (number plane, one plotted point on the y-axis) or from a description.
    const [n, d] = rc(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2],
                            [2, 3], [-2, 3], [1, 3], [-1, 3]]);
    const c = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const cy = c + n;
    const gTxt = _ltxFrac(n, d);
    const tex = _lineTex(n, d, c);
    const ans = _linePlain(n, d, c);
    if (rng() < 0.5) {
        return { clue: rc(rng, [
            `The diagram shows a straight line through two marked points, one of which lies on the $y$-axis. Find the equation of the line in the form $y = mx + c$.`,
            `Use the graph to find the equation of the line. Give your answer in the form $y = mx + c$.`,
            `A straight line passes through the two plotted points. Write its equation in the form $y = mx + c$.`,
        ]), answer: ans, answerDisplay: `$${tex}$`,
            worked: `$y$-intercept $c = ${c}$; rise $${n}$ over run $${d}$ gives $m = ${gTxt}$, so $${tex}$`,
            diagram: { type: 'number-plane', pts: [[0, c], [d, cy]], line: true, essential: true } };
    }
    return { clue: rc(rng, [
        `A line passes through $(0, ${c})$ and $(${d}, ${cy})$. Find its equation in the form $y = mx + c$.`,
        `Find the equation of the straight line that passes through $(0, ${c})$ and $(${d}, ${cy})$.`,
        `The line joins $(0, ${c})$ to $(${d}, ${cy})$. Write its equation as $y = mx + c$.`,
    ]), answer: ans, answerDisplay: `$${tex}$`,
        worked: `$c = ${c}$ from $(0, ${c})$; gradient $= \\frac{${cy} - (${c})}{${d} - 0} = ${gTxt}$, so $${tex}$` };
}

// Parallel / perpendicular lines (MA5-LIN-C-02). Each difficulty uses its own templates.
// Easy: parallel through a point (one step: same gradient, then c).
// Medium: perpendicular from a given gradient (negative reciprocal, then c).
// Hard: the perpendicular needs an extra step first: its gradient from two points,
// from general form ax + by + c = 0, or through the intersection of two lines.
function _genParallelPerp(rng, diff) {
    if (diff === 'Easy') {
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? 1 : -1);
        const c0 = ri(rng, -6, 6);
        const c = y1 - m * x1;
        const { full } = _linEqStr(m, c0);
        const { full: ansFull } = _linEqStr(m, c);
        const pt = `$(${x1}, ${y1})$`, given = `$y = ${full}$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:parallel}} to ${given} that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `A line passes through ${pt} and is {{concept:parallel}} to ${given}. Find its equation in the form $y = mx + c$.`,
            `Find the equation of the line through ${pt} that is {{concept:parallel}} to ${given}. Write it as $y = mx + c$.`,
            `Write, as $y = mx + c$, the line through ${pt} with the same gradient as ${given}.`,
        ]);
        return {
            clue,
            answer: `y=${ansFull}`, answerDisplay: `$y = ${ansFull}$`,
            worked: `Parallel ⇒ same gradient $${m}$. $c = ${y1} - (${m})(${x1}) = ${c}$, so $y = ${ansFull}$.`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // gradient given as a fraction; perpendicular gradient is the integer p
            const p = ri(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
            const givenGrad = p < 0 ? `\\frac{1}{${-p}}` : `-\\frac{1}{${p}}`;
            const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
            const c = y1 - p * x1;
            const { full: ansFull } = _linEqStr(p, c);
            const pt = `$(${x1}, ${y1})$`, g = `$${givenGrad}$`;
            const clue = rc(rng, [
                `A line has gradient ${g}. Find the equation of the line {{concept:perpendicular}} to it that passes through ${pt}, as $y = mx + c$.`,
                `Find the line {{concept:perpendicular}} to a line of gradient ${g} that passes through ${pt}. Give it as $y = mx + c$.`,
            ]);
            return {
                clue,
                answer: `y=${ansFull}`, answerDisplay: `$y = ${ansFull}$`,
                worked: `Perpendicular gradient $= ${p}$. $c = ${y1} - (${p})(${x1}) = ${c}$, so $y = ${ansFull}$.`,
            };
        }
        // given gradient is an integer m, so the perpendicular gradient is -1/m; x1 = m·k keeps c integer
        const m = ri(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
        const k = ri(rng, -3, 3) || 1, x1 = m * k, y1 = ri(rng, -8, 8);
        const c0 = ri(rng, -6, 6);
        const C = y1 + k;                       // c = y1 - (-1/m)(x1) = y1 + k
        const pn = m < 0 ? 1 : -1, pd = Math.abs(m);   // perpendicular gradient pn/pd = -1/m
        const { full } = _linEqStr(m, c0);
        const pt = `$(${x1}, ${y1})$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:perpendicular}} to $y = ${full}$ that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `A line through ${pt} is {{concept:perpendicular}} to $y = ${full}$. Find its equation in the form $y = mx + c$.`,
        ]);
        return {
            clue,
            answer: `${_linePlain(pn, pd, C)}`, answerDisplay: `$${_lineTex(pn, pd, C)}$`,
            worked: `Gradient of the given line $= ${m}$, so the perpendicular gradient is $${_ltxFrac(pn, pd)}$; $c = ${y1} - (${_ltxFrac(pn, pd)})(${x1}) = ${C}$, so $${_lineTex(pn, pd, C)}$.`,
        };
    }

    // Hard
    const t = ri(rng, 0, 2);
    if (t === 0) {
        // perpendicular to the line through two points: gradient dy/dx = -1/M
        const M = rc(rng, [-3, -2, -1, 1, 2, 3]), s = rc(rng, [1, 2]);
        const dy = s, dx = -M * s;
        const x1 = ri(rng, -5, 2), y1 = ri(rng, -6, 6);
        const x2 = x1 + dx, y2 = y1 + dy;
        const x3 = ri(rng, -5, 5), y3 = ri(rng, -6, 6);
        const C = y3 - M * x3;
        const { full } = _linEqStr(M, C);
        const pts = `$(${x1}, ${y1})$ and $(${x2}, ${y2})$`, through = `$(${x3}, ${y3})$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:perpendicular}} to the line through ${pts} that passes through ${through}. Give your answer as $y = mx + c$.`,
            `The line through ${pts} is drawn. Find the equation, as $y = mx + c$, of the line through ${through} that is {{concept:perpendicular}} to it.`,
        ]);
        return {
            clue,
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient of the given line $= \\frac{${y2} - (${y1})}{${x2} - (${x1})} = ${_ltxFrac(dy, dx)}$, so the perpendicular gradient is $${M}$; $c = ${y3} - (${M})(${x3}) = ${C}$, so $y = ${full}$.`,
        };
    }
    if (t === 1) {
        // perpendicular to a line in general form a x + (aM) y + c0 = 0, gradient -1/M
        const M = rc(rng, [-3, -2, -1, 1, 2, 3]), a = rc(rng, [1, 2, 3]);
        const c0 = ri(rng, -9, 9) || 4;
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
        const C = y1 - M * x1;
        const { full } = _linEqStr(M, C);
        const g = _generalForm(a, a * M, c0);
        const pt = `$(${x1}, ${y1})$`;
        const clue = rc(rng, [
            `Find the equation of the line {{concept:perpendicular}} to $${g.tex}$ that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `The line $${g.tex}$ is given. Find the equation of the line through ${pt} that is {{concept:perpendicular}} to it, as $y = mx + c$.`,
        ]);
        return {
            clue,
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient of $${g.tex}$ is $${_ltxFrac(-a, a * M)}$, so the perpendicular gradient is $${M}$; $c = ${y1} - (${M})(${x1}) = ${C}$, so $y = ${full}$.`,
        };
    }
    // perpendicular to y = m1 x + c1 through the intersection with y = m2 x + c2
    const m1 = rc(rng, [-2, -1, 1, 2]);
    const m2 = rc(rng, [-3, -2, -1, 1, 2, 3].filter(v => v !== m1));
    const k = ri(rng, -3, 3), X = m1 * k, Y = ri(rng, -6, 6);
    const c1 = Y - m1 * X, c2 = Y - m2 * X;
    if (Math.abs(c1) > 12 || Math.abs(c2) > 12 || c1 === 0 || c2 === 0) return _genParallelPerp(rng, diff);
    const C = Y + k;                          // perpendicular gradient -1/m1 through (X, Y): c = Y + X/m1
    const pn = m1 < 0 ? 1 : -1, pd = Math.abs(m1);
    const f1 = _linEqStr(m1, c1).full, f2 = _linEqStr(m2, c2).full;
    const clue = rc(rng, [
        `Line $L_1$ has equation $y = ${f1}$ and line $L_2$ has equation $y = ${f2}$. Find the equation of the line {{concept:perpendicular}} to $L_1$ that passes through the point where $L_1$ and $L_2$ intersect. Give your answer as $y = mx + c$.`,
        `The lines $y = ${f1}$ and $y = ${f2}$ meet at a point. Find the equation, as $y = mx + c$, of the line through that point that is {{concept:perpendicular}} to $y = ${f1}$.`,
    ]);
    return {
        clue,
        answer: `${_linePlain(pn, pd, C)}`, answerDisplay: `$${_lineTex(pn, pd, C)}$`,
        worked: `Equate $${f1} = ${f2}$ to get $x = ${X}$, then $y = ${Y}$; the perpendicular gradient is $${_ltxFrac(pn, pd)}$, so $c = ${Y}${k === 0 ? '' : ` ${k < 0 ? '-' : '+'} ${Math.abs(k)}`} = ${C}$, giving $${_lineTex(pn, pd, C)}$.`,
    };
}

function genLinear(rng, diff, allowedOps) {
    const OPS = ['plot-line', 'pattern-rule', 'gradient-two-points', 'midpoint', 'intercepts',
                 'distance', 'line-equation', 'equation-from-gp', 'parallel-perp', 'general-form'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'parallel-perp') return _genParallelPerp(rng, diff);
    if (op === 'line-equation') return _genLineEquation(rng, diff);

    // ---- general form Ax + By + C = 0 (MA5-LIN-C-01) ----
    // Easy: y = mx + c → general form; Medium: intercepts / rearrange to y = mx + c;
    // Hard: fractional and negative gradients in both directions.
    if (op === 'general-form') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 5), c = ri(rng, 1, 8) * (rng() < 0.5 ? 1 : -1);
            const g = _generalForm(m, -1, c);
            const { full } = _linEqStr(m, c);
            return { clue: rc(rng, [
                    `Rewrite $y = ${full}$ in the general form $ax + by + c = 0$.`,
                    `Write $y = ${full}$ in the form $ax + by + c = 0$.`,
                    `Express $y = ${full}$ in general form, $ax + by + c = 0$.`,
                    `Change $y = ${full}$ to the form $ax + by + c = 0$, using integer coefficients.`,
                    `Write the line $y = ${full}$ in general form, $ax + by + c = 0$.`,
                    `Rearrange $y = ${full}$ into the form $ax + by + c = 0$.`,
                    `Convert $y = ${full}$ to general form.`,
                    `Write the equation $y = ${full}$ with all terms on one side, in the form $ax + by + c = 0$.`,
                ]),
                answer: g.plain, answerDisplay: `$${g.tex}$`,
                worked: `Move every term to one side: $0 = ${m}x - y ${c < 0 ? '-' : '+'} ${Math.abs(c)}$, so $${g.tex}$.` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                let xInt = ri(rng, -6, 6); if (xInt === 0) xInt = 2;
                let yInt = ri(rng, -6, 6); if (yInt === 0) yInt = 3;
                // Line through (xInt,0) & (0,yInt): yInt·x + xInt·y − xInt·yInt = 0
                let A = yInt, B = xInt, C = -xInt * yInt;
                if (A < 0) { A = -A; B = -B; C = -C; }   // keep leading coeff positive
                const bSign = B < 0 ? `- ${-B}y` : `+ ${B}y`;
                const cSign = C < 0 ? `- ${-C}` : `+ ${C}`;
                const eqn = `${A}x ${bSign} ${cSign} = 0`;
                if (rng() < 0.5) {
                    return { clue: `Find the {{concept:x-intercept}} of the line $${eqn}$.`,
                        answer: String(xInt), answerDisplay: `$(${xInt}, 0)$`,
                        worked: `Set $y = 0$: $${A}x ${cSign} = 0 \\Rightarrow x = ${xInt}$.` };
                }
                return { clue: `Find the {{concept:y-intercept}} of the line $${eqn}$.`,
                    answer: String(yInt), answerDisplay: `$(0, ${yInt})$`,
                    worked: `Set $x = 0$: $${bSign} ${cSign} = 0 \\Rightarrow y = ${yInt}$.` };
            }
            // rearrange Ax ± y + C = 0 into y = mx + c (integer gradient, often negative)
            const A = ri(rng, 1, 6), B = rng() < 0.5 ? 1 : -1;
            const C = ri(rng, 1, 9) * (rng() < 0.5 ? 1 : -1);
            const g = _generalForm(A, B, C);
            const m = -A / B, c = -C / B;
            const { full } = _linEqStr(m, c);
            return { clue: `Rewrite $${g.tex}$ in the form $y = mx + c$.`,
                answer: `y=${_linEqStr(m, c).mStr}${_linEqStr(m, c).cStr.replace(/ /g, '')}`, answerDisplay: `$y = ${full}$`,
                worked: `Make $y$ the subject: $y = ${full}$.` };
        }
        // Hard
        if (rng() < 0.5) {
            // y = (p/q)x + c  (possibly fractional c) → integer general form
            let p = ri(rng, 1, 5) * (rng() < 0.5 ? 1 : -1), q = ri(rng, 2, 5);
            if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
            const fracC = rng() < 0.4;
            const cd = fracC ? rc(rng, [2, 3, 4]) : 1;
            const cn = fracC ? rc(rng, [1, 3, 5].filter(v => v % cd !== 0)) * (rng() < 0.5 ? 1 : -1) : ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
            const L = lcm(q, cd);
            const g = _generalForm(p * L / q, -L, cn * L / cd, true);
            const tex = _lineTex(p, q, cn, cd);
            return { clue: `Rewrite $${tex}$ in the general form $ax + by + c = 0$, where $a$, $b$ and $c$ are integers and $a$ is positive.`,
                answer: g.plain, answerDisplay: `$${g.tex}$`,
                worked: `Multiply both sides by $${L}$ to clear the fractions, then collect all terms on one side: $${g.tex}$.` };
        }
        // general form with a fractional gradient → y = mx + c
        let p = ri(rng, 1, 7) * (rng() < 0.5 ? 1 : -1), q = ri(rng, 2, 5);
        if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
        const c = ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
        const g = _generalForm(p, -q, q * c, true);       // p·x − q·y + q·c = 0
        return { clue: `Rewrite $${g.tex}$ in the form $y = mx + c$.`,
            answer: _linePlain(p, q, c), answerDisplay: `$${_lineTex(p, q, c)}$`,
            worked: `Make $y$ the subject: $${q}y = ${p}x ${c < 0 ? '-' : '+'} ${q * Math.abs(c)}$, so $${_lineTex(p, q, c)}$.` };
    }

    // ---- number-pattern rule  T = an + b  (MA4-LIN-C-01) ----
    if (op === 'pattern-rule') {
        const a = ri(rng, 2, diff === 'Easy' ? 4 : 6);            // common difference
        const b = diff === 'Easy' ? ri(rng, 0, 4) : ri(rng, -3, 6); // first-term offset
        const term = (n) => a * n + b;
        const fmtRule = (a === 1 ? 'n' : `${a}n`) + (b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`);
        const seq = [1, 2, 3, 4].map(term);
        // Easy: matchstick/toothpick context. Joined shapes share one side each time, so each new
        // shape adds (sides − 1) matchsticks and the first shape uses all its sides: T = (sides − 1)n + 1.
        // (Squares: 4, 7, 10, so T = 3n + 1.) The rule is fixed by the shape, not drawn at random.
        if (diff === 'Easy' && rng() < 0.5) {
            const [shape, sides] = rc(rng, [['squares', 4], ['triangles', 3], ['pentagons', 5], ['hexagons', 6], ['octagons', 8]]);
            const ma = sides - 1, mb = 1;
            const mTerm = (n) => ma * n + mb;
            const mRule = `${ma === 1 ? '' : ma}n + 1`;
            return {
                clue: rc(rng, [
                    `Joined ${shape} are made from matchsticks, each new shape sharing one side with the last. 1 shape uses $${mTerm(1)}$, 2 use $${mTerm(2)}$, 3 use $${mTerm(3)}$. Write a rule for the number of matchsticks $T$ for $n$ shapes.`,
                    `A row of ${shape} is built from matchsticks, each new one sharing a side with the previous one. Building $1$ uses $${mTerm(1)}$ matchsticks, $2$ use $${mTerm(2)}$ and $3$ use $${mTerm(3)}$. Find a rule for $T$, the number of matchsticks, in terms of $n$, the number of ${shape}.`,
                    `Matchsticks are used to make ${shape} in a line, where neighbouring shapes share one side. With $1$ shape there are $${mTerm(1)}$ matchsticks, with $2$ there are $${mTerm(2)}$, and with $3$ there are $${mTerm(3)}$. Give a rule for $T$ in terms of $n$.`,
                    `Linked ${shape} are built from matchsticks, sharing one side between neighbours. One shape uses $${mTerm(1)}$ matchsticks, two use $${mTerm(2)}$ and three use $${mTerm(3)}$. Write a rule for the number of matchsticks $T$ for $n$ shapes.`,
                    `How many matchsticks are needed for $n$ ${shape} joined in a row, if each new shape shares one side with the last? One shape needs $${mTerm(1)}$, two need $${mTerm(2)}$ and three need $${mTerm(3)}$. Find a rule for $T$.`,
                ]),
                answer: `T=${mRule}`,
                answerDisplay: `$T = ${mRule}$`,
                worked: `Each extra shape adds $${ma}$ matchsticks, so $T = ${mRule}$ (check: $n=1 \\Rightarrow ${mTerm(1)}$).`,
            };
        }
        if (diff === 'Hard') {
            // Hard works with the rule rather than just extending the pattern: which term
            // has a given value, is a value in the pattern (justify), the gap between two
            // terms, or a later term of the pattern.
            const seqTxt = `${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots`;
            const hv = ri(rng, 0, 3);
            if (hv === 0) {
                const k = ri(rng, 6, 20), V = term(k);
                return {
                    clue: rc(rng, [
                        `The $n$th term of a pattern is $T_n = ${fmtRule}$. Which term of the pattern has the value $${V}$?`,
                        `For the rule $T_n = ${fmtRule}$, find the position $n$ of the term whose value is $${V}$.`,
                        `A pattern has $n$th term $T_n = ${fmtRule}$. In which position does the value $${V}$ appear?`,
                        `Using $T_n = ${fmtRule}$, work out the value of $n$ that gives $T_n = ${V}$.`,
                    ]),
                    answer: String(k),
                    answerDisplay: `$n = ${k}$`,
                    worked: `$${V} = ${fmtRule}$, so $n = \\frac{${V - b}}{${a}} = ${k}$`,
                };
            }
            if (hv === 1) {
                const yes = rng() < 0.5;
                const V = yes ? term(ri(rng, 5, 15)) : (a >= 2 ? term(ri(rng, 5, 15)) + 1 : term(1) - 1);
                const isYes = yes || (V - b) / a >= 1 && Number.isInteger((V - b) / a);
                return {
                    clue: rc(rng, [
                        `Is $${V}$ a term of the pattern with $n$th term $T_n = ${fmtRule}$, for $n = 1, 2, 3, \\dots$? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                        `Using $T_n = ${fmtRule}$ with $n = 1, 2, 3, \\dots$, could $${V}$ be a term of the pattern? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                        `Does the rule $T_n = ${fmtRule}$ produce the value $${V}$ for some whole number $n \\geq 1$? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                        `Can $${V}$ be written as $T_n = ${fmtRule}$ for a whole number $n \\geq 1$? Answer {{constraint:Yes}} or {{constraint:No}}.`,
                    ]),
                    answer: isYes ? 'Yes' : 'No',
                    answerDisplay: isYes ? 'Yes' : 'No',
                    worked: `$${V} = ${fmtRule}$ gives $n = \\frac{${V - b}}{${a}}$, which ${isYes ? 'is a whole number of at least $1$, so Yes' : 'is not a whole number of at least $1$, so No'}`,
                };
            }
            if (hv === 2) {
                const p = ri(rng, 8, 20), q = ri(rng, 2, 7);
                return {
                    clue: rc(rng, [
                        `For the pattern $${seqTxt}$, find the difference between the term in position $${p}$ and the term in position $${q}$.`,
                        `In the pattern $${seqTxt}$, how much larger is the term in position $${p}$ than the term in position $${q}$?`,
                        `In the pattern $${seqTxt}$, by how much does the term in position $${p}$ exceed the term in position $${q}$?`,
                        `Find $T_{${p}} - T_{${q}}$ for the pattern $${seqTxt}$.`,
                    ]),
                    answer: String(a * (p - q)),
                    answerDisplay: `$${a * (p - q)}$`,
                    worked: `Common difference $= ${a}$, so $(T_{${p}} - T_{${q}}) = ${a} \\times (${p} - ${q}) = ${a * (p - q)}$`,
                };
            }
            const n = ri(rng, 8, 20);
            return {
                clue: rc(rng, [
                    `The pattern $${seqTxt}$ continues in the same way. What is term number $${n}$?`,
                    `The pattern $${seqTxt}$ carries on in the same way. Find the term in position $${n}$.`,
                    `Continuing the pattern $${seqTxt}$, what is the value of term $${n}$?`,
                ]),
                answer: String(term(n)),
                answerDisplay: `$${term(n)}$`,
                worked: `Rule: $T_n = ${fmtRule}$. $T_{${n}} = ${a} \\times ${n}${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`} = ${term(n)}$`,
            };
        }
        // Medium: the same sequence form, under lead-in sentences that Easy does not use. Easy's bare
        // wordings take most of the shapes Medium could draw, so these keep a Medium set full while
        // the no-repeat rule applies. The sequence tail stays in the form the tests parse.
        if (diff === 'Medium' && rng() < 0.5) {
            const seqTail = `$${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots$`;
            return {
                clue: rc(rng, [
                    `The first four terms of a pattern are ${seqTail}. Write a rule for the $n$th term.`,
                    `Here are the first four terms of a number pattern: ${seqTail}. Give a formula for the $n$th term.`,
                    `A number pattern begins ${seqTail}. Find a rule for the term in position $n$.`,
                    `The pattern ${seqTail} has its first term in position $1$. Write an expression for the term in position $n$.`,
                    `The terms in positions $1$ to $4$ of a pattern are ${seqTail}. Find a rule for the $n$th term.`,
                    `Continue the pattern ${seqTail} by finding a rule for its $n$th term.`,
                    `Write down a rule for the term in position $n$ of the pattern ${seqTail}.`,
                ]),
                answer: `T=${fmtRule}`,
                answerDisplay: `$T_n = ${fmtRule}$`,
                worked: `Common difference $= ${a}$, so $${eqChain('T_n', `${a}n${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`}`, fmtRule)}$`,
            };
        }
        return {
            clue: `${rc(rng, ['Write a rule for the $n$th term of the pattern', 'Find a rule for the $n$th term of the pattern',
                'Give a formula for the $n$th term of the pattern', 'Find the rule for the $n$th term of the number pattern', 'Find an expression for the $n$th term of the sequence', 'Write an expression for the $n$th term of this pattern', 'Give a formula for the $n$th term of this number pattern', 'Find the rule for the $n$th term of this sequence', 'Find a formula for the $n$th term of this pattern'])} $${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots$`,
            answer: `T=${fmtRule}`,
            answerDisplay: `$T_n = ${fmtRule}$`,
            worked: `Common difference $= ${a}$, so $${eqChain('T_n', `${a}n${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`}`, fmtRule)}$`,
        };
    }

    // Hard uses only the worded and reverse forms below, not the shared diagram sentences.
    if (op === 'plot-line' && diff !== 'Hard' && rng() < 0.45) {
        // Read a straight line drawn on a number plane (data lives in the graph).
        const mAbs = diff === 'Easy' ? ri(rng, 1, 2) : ri(rng, 1, 3);
        const m = diff === 'Easy' ? mAbs : mAbs * (rng() < 0.4 ? -1 : 1);
        const c = ri(rng, -3, 3);
        const k = Math.abs(m) >= 3 ? 1 : ri(rng, 1, 2);
        const line = { m, c };
        const win = { xMin: -5, xMax: 6, yMin: -8, yMax: 8 };
        const ptA = [0, c], ptB = [k, m * k + c];
        const kind = diff === 'Easy' ? rc(rng, ['gradient', 'intercept', 'read']) : rc(rng, ['gradient', 'intercept', 'read', 'equation']);
        const { full } = _linEqStr(m, c);
        if (kind === 'gradient') {
            return { clue: rc(rng, ['Find the {{concept:gradient}} of the line shown.', 'What is the {{concept:gradient}} of the straight line drawn on the number plane?']),
                answer: String(m), answerDisplay: `$${m}$`,
                worked: `Rise over run between $(${ptA}) $ and $(${ptB})$: $\\frac{${ptB[1] - ptA[1]}}{${k}} = ${m}$`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[ptA[0], ptA[1], 'coords'], [ptB[0], ptB[1], 'coords']] } };
        }
        if (kind === 'intercept') {
            return { clue: rc(rng, ['State the {{concept:y-intercept}} of the line shown.', 'Where does the line cross the $y$-axis? Give the $y$-intercept.']),
                answer: String(c), answerDisplay: `$${c}$`, worked: `The line crosses the $y$-axis at $y = ${c}$.`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [] } };
        }
        if (kind === 'read') {
            // Only an x whose point lies inside the drawn window (y from -8 to 8);
            // x = 1 always qualifies, since |m| <= 3 and |c| <= 3.
            const xr = rc(rng, [1, 2, 3].filter(x => Math.abs(m * x + c) <= 7)), yr = m * xr + c;
            return { clue: `Use the graph to find the value of $y$ when $x = ${xr}$.`,
                answer: String(yr), answerDisplay: `$y = ${yr}$`, worked: `Reading ${yr < 0 ? 'down' : 'up'} from $x = ${xr}$ to the line gives $y = ${yr}$.`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[xr, yr, undefined]] } };
        }
        return { clue: 'Write the equation of the line shown in the form $y = mx + c$.',
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient $m = ${m}$, $y$-intercept $c = ${c}$, so $y = ${full}$.`,
            diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[ptA[0], ptA[1], 'coords'], [ptB[0], ptB[1], 'coords']] } };
    }

    if (op === 'plot-line') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 3);
            const c = ri(rng, 0, 6);
            const x = ri(rng, 1, 5);
            const y = m * x + c;
            const { cStr, full } = _linEqStr(m, c);
            return {
                clue: rc(rng, [
                    `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                    `Substitute $x = ${x}$ into $y = ${full}$ to find $y$.`,
                    `For the line $y = ${full}$, what is $y$ when $x = ${x}$?`,
                    `Work out the value of $y$ when $x = ${x}$ on the line $y = ${full}$.`,
                ]),
                answer: String(y),
                answerDisplay: `$y = ${y}$`,
                worked: `$y = ${m}(${x})${cStr} = ${y}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const m = ri(rng, 1, 5) * (rng() < 0.4 ? -1 : 1);
            const c = ri(rng, -8, 8);
            const { cStr, full } = _linEqStr(m, c);
            if (type === 0) {
                const x = ri(rng, -4, 6);
                const y = m * x + c;
                return {
                    clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                    answer: String(y),
                    answerDisplay: `$y = ${y}$`,
                    worked: `$y = ${m}(${x})${cStr} = ${y}$`,
                };
            }
            // Inverse: find x given y
            const ans = ri(rng, -3, 5);
            const y = m * ans + c;
            return {
                clue: `Find $x$ when $y = ${y}$ for $y = ${full}$.`,
                answer: String(ans),
                answerDisplay: `$x = ${ans}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = ${ans}$`,
            };
        }
        // Hard: does point lie on line?
        const type = ri(rng, 0, 1);
        const m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const c = ri(rng, -10, 10);
        const { full, cStr } = _linEqStr(m, c);
        if (type === 0 && rng() < 0.5) {
            // Hard: a point with one coordinate missing, or the x-coordinate for a given height.
            const x = ri(rng, -5, 8);
            const y = m * x + c;
            if (rng() < 0.5) {
                return {
                    clue: rc(rng, [
                        `The point $(${x}, \\square)$ lies on the line $y = ${full}$. Find the missing $y$-coordinate.`,
                        `Find the missing $y$-coordinate of the point $(${x}, ?)$ that lies on $y = ${full}$.`,
                    ]),
                    answer: String(y),
                    answerDisplay: `$y = ${y}$`,
                    worked: `$y = ${m}(${x})${cStr} = ${y}$, so the point is $(${x}, ${y})$`,
                };
            }
            return {
                clue: rc(rng, [
                    `The line $y = ${full}$ passes through the point $(\\square, ${y})$. Find the missing $x$-coordinate.`,
                    `A point on $y = ${full}$ has $y$-coordinate $${y}$. Find its $x$-coordinate.`,
                ]),
                answer: String(x),
                answerDisplay: `$x = ${x}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$`,
            };
        }
        if (type === 0) {
            const x = ri(rng, -5, 8);
            const y = m * x + c;
            return {
                clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                answer: String(y),
                answerDisplay: `$y = ${y}$`,
                worked: `$y = ${m}(${x})${c === 0 ? '' : (c < 0 ? ` - ${-c}` : ` + ${c}`)} = ${y}$`,
            };
        }
        // Check if point lies on line
        const px = ri(rng, -4, 6);
        const onLine = rng() < 0.5;
        const py = onLine ? (m * px + c) : (m * px + c + ri(rng, 1, 4));
        return {
            clue: `Check by substitution whether $(${px}, ${py})$ lies on $y = ${full}$. Justify, then state {{constraint:Yes}} or {{constraint:No}}.`,
            answer: onLine ? 'Yes' : 'No',
            answerDisplay: onLine ? 'Yes' : 'No',
            worked: `$y = ${m}(${px})${c === 0 ? '' : (c < 0 ? ` - ${-c}` : ` + ${c}`)} = ${m * px + c}$. Since $${m * px + c}$ ${onLine ? 'matches' : 'does not match'} $${py}$, the answer is ${onLine ? 'Yes' : 'No'}.`,
        };
    }

    if (op === 'gradient-two-points') {
        if (diff === 'Easy') {
            const x1 = ri(rng, -3, 5), y1 = ri(rng, -3, 5);
            const dx = ri(rng, 1, 4);
            const m = ri(rng, 1, 4);
            const x2 = x1 + dx, y2 = y1 + m * dx;
            return {
                clue: rc(rng, [
                    `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Calculate the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Find the gradient of the line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find its gradient.`,
                    `Work out the gradient of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Determine the gradient of the line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `A straight line joins $(${x1}, ${y1})$ to $(${x2}, ${y2})$. Calculate its gradient.`,
                    `What is the gradient of the line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
                    `The points $(${x1}, ${y1})$ and $(${x2}, ${y2})$ lie on a straight line. What is its gradient?`,
                    `Use $(${x1}, ${y1})$ and $(${x2}, ${y2})$ to find the gradient of the line joining them.`,
                    `Rise over run: find the gradient of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Two points on a line are $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find the gradient of the line.`,
                    `The line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$ has what gradient?`,
                    `Find the gradient between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `State the gradient of the line joining $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                ]),
                answer: String(m),
                answerDisplay: `$m = ${m}$`,
                worked: `$m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type <= 1) {
                const x1 = ri(rng, -6, 6), y1 = ri(rng, -6, 6);
                const dx = ri(rng, 1, 6);
                const m = ri(rng, -4, 4) || 1;
                const x2 = x1 + dx, y2 = y1 + m * dx;
                if (type === 0) {
                    return {
                        clue: `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                        answer: String(m),
                        answerDisplay: `$m = ${m}$`,
                        worked: `$m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
                        diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
                    };
                }
                // Parallel: what gradient is parallel?
                return {
                    clue: `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is the gradient of any line {{concept:parallel}} to it?`,
                    answer: String(m),
                    answerDisplay: `$m = ${m}$`,
                    worked: `Gradient $= \\frac{${y2 - y1}}{${dx}} = ${m}$. Parallel lines have equal gradients.`,
                };
            }
            // Horizontal line (gradient 0)
            const y1 = ri(rng, -6, 6);
            const x1 = ri(rng, -5, 5), x2 = ri(rng, x1 + 1, x1 + 6);
            return {
                clue: `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y1})$.`,
                answer: '0',
                answerDisplay: `$m = 0$`,
                worked: `$m = \\frac{${y1} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{0}{${x2 - x1}} = 0$`,
            };
        }
        // Hard: work backwards from the gradient to a missing coordinate, or find a
        // perpendicular gradient (the Medium gradient sentence is not used here).
        const hv = ri(rng, 0, 2);
        if (hv === 0 || hv === 1) {
            const x1 = ri(rng, -8, 8), y1 = ri(rng, -8, 8);
            const dx = ri(rng, 1, 6);
            const m = ri(rng, -5, 5) || -2;
            const x2 = x1 + dx, y2 = y1 + m * dx;
            if (hv === 0) {
                return {
                    clue: rc(rng, [
                        `A line with gradient $${m}$ passes through $(${x1}, ${y1})$ and $(${x2}, ?)$. Find the missing $y$-coordinate.`,
                        `The line through $(${x1}, ${y1})$ has gradient $${m}$. Find the $y$-value of its point with $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$m = \\frac{y - ${par(y1)}}{${x2} - ${par(x1)}} = ${m}$, so $y - ${par(y1)} = ${m * dx}$ and $y = ${y2}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `A line with gradient $${m}$ passes through $(${x1}, ${y1})$ and $(?, ${y2})$. Find the missing $x$-coordinate.`,
                    `The line through $(${x1}, ${y1})$ has gradient $${m}$. Find the $x$-value of its point with $y = ${y2}$.`,
                ]),
                answer: String(x2),
                answerDisplay: `$x = ${x2}$`,
                worked: `$m = \\frac{${y2} - ${par(y1)}}{x - ${par(x1)}} = ${m}$, so $x - ${par(x1)} = ${dx}$ and $x = ${x2}$`,
            };
        }
        // Perpendicular gradient
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -5, 5);
        const dx = ri(rng, 1, 4);
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? -1 : 1);
        const x2 = x1 + dx, y2 = y1 + m * dx;
        const perpM = m === 1 ? -1 : m === -1 ? 1 : (Number.isInteger(-1 / m) ? -1 / m : null);
        if (perpM === null) {
            return {
                clue: `Find the {{concept:gradient}} of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                answer: String(m),
                answerDisplay: `$m = ${m}$`,
                worked: `$m = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
            };
        }
        return {
            clue: `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find the gradient of a line {{concept:perpendicular}} to it.`,
            answer: String(perpM),
            answerDisplay: `$m = ${perpM}$`,
            worked: `Original gradient $= ${m}$. Perpendicular gradient $= -\\frac{1}{${m}} = ${perpM}$.`,
        };
    }

    if (op === 'midpoint') {
        // A zero coordinate is left out of the sum ("\frac{14}{2}", not "\frac{14 + 0}{2}").
        const zsum = (a, b) => [a, b].filter(v => v !== 0).join(' + ') || '0';
        if (diff === 'Easy') {
            const x1 = ri(rng, 0, 8) * 2, y1 = ri(rng, 0, 8) * 2;
            const x2 = ri(rng, 0, 8) * 2, y2 = ri(rng, 0, 8) * 2;
            if (x1 === x2 && y1 === y2) return genLinear(rng, diff, allowedOps);
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            return {
                clue: rc(rng, [
                    `Find the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Calculate the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Determine the coordinates of the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Find the midpoint of the line segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Work out the midpoint of the segment joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `The points $(${x1}, ${y1})$ and $(${x2}, ${y2})$ are joined by a segment. Find its midpoint.`,
                    `Calculate the coordinates of the midpoint between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Find the point halfway between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                ]),
                answer: `(${mx},${my})`,
                answerDisplay: `$(${mx}, ${my})$`,
                worked: `$M = \\left(\\frac{${zsum(x1, x2)}}{2}, \\frac{${zsum(y1, y2)}}{2}\\right) = (${mx}, ${my})$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, mid: true },
            };
        }
        if (diff === 'Medium') {
            const x1 = ri(rng, -6, 6) * 2, y1 = ri(rng, -6, 6) * 2;
            const x2 = ri(rng, -6, 6) * 2, y2 = ri(rng, -6, 6) * 2;
            if (x1 === x2 && y1 === y2) return genLinear(rng, diff, allowedOps);
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            return {
                clue: `Find the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                answer: `(${mx},${my})`,
                answerDisplay: `$(${mx}, ${my})$`,
                worked: `$M = \\left(\\frac{${zsum(x1, x2)}}{2}, \\frac{${zsum(y1, y2)}}{2}\\right) = (${mx}, ${my})$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, mid: true },
            };
        }
        // Hard: find the other endpoint given midpoint and one endpoint
        const ax = ri(rng, -6, 6), ay = ri(rng, -6, 6);
        const mx = ri(rng, -4, 4), my = ri(rng, -4, 4);
        const bx = 2 * mx - ax, by = 2 * my - ay;
        return {
            clue: `The midpoint of $AB$ is $(${mx}, ${my})$. If $A = (${ax}, ${ay})$, find $B$.`,
            answer: `(${bx},${by})`,
            answerDisplay: `$(${bx}, ${by})$`,
            worked: `$B_x = 2(${mx})${ax === 0 ? '' : ` - ${par(ax)}`} = ${bx}$, $B_y = 2(${my})${ay === 0 ? '' : ` - ${par(ay)}`} = ${by}$`,
        };
    }

    if (op === 'intercepts') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 4) * (rng() < 0.3 ? -1 : 1);
            const c = ri(rng, -6, 8);
            const { full } = _linEqStr(m, c);
            return {
                clue: rc(rng, [
                    `What is the {{concept:y-intercept}} of the line $y = ${full}$?`,
                    `Find the $y$-intercept of the line $y = ${full}$.`,
                    `The line $y = ${full}$ crosses the $y$-axis at what value of $y$?`,
                    `Write down the $y$-intercept of $y = ${full}$.`,
                ]),
                answer: String(c),
                answerDisplay: `$${c}$`,
                worked: `The y-intercept is the constant term: $c = ${c}$`,
            };
        }
        if (diff === 'Medium') {
            // x-intercept: 0 = mx + c → x = −c/m. Ensure integer answer.
            const m = rc(rng, [1, -1, 2, -2, 3, -3, 4, -4, 5]);
            const ans = ri(rng, -5, 5) || 1;
            const c = -m * ans;
            const { full } = _linEqStr(m, c);
            return {
                clue: rc(rng, [
                    `Find the {{concept:x-intercept}} of the line $y = ${full}$.`,
                    `The line $y = ${full}$ crosses the $x$-axis at what value of $x$?`,
                    `Find the value of $x$ where the line $y = ${full}$ meets the $x$-axis.`,
                    `Where does $y = ${full}$ cut the $x$-axis? Give the $x$-coordinate.`,
                ]),
                answer: String(ans),
                answerDisplay: `$x = ${ans}$`,
                worked: `Set $y = 0$: $0 = ${m}x + ${c > 0 ? c : `(${c})`}$, so $x = ${ans}$`,
            };
        }
        // Hard: both intercepts, area of triangle with axes
        const m = rc(rng, [1, -1, 2, -2, 3, -3, 4, -4]);
        const xInt = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const c = -m * xInt;
        const yInt = c;
        const area = Math.abs(xInt * yInt) / 2;
        const { full } = _linEqStr(m, c);
        return {
            clue: rc(rng, [
                `The line $y = ${full}$ forms a triangle with the coordinate axes. Find the {{concept:area}} of this triangle.`,
                `A line with equation $y = ${full}$ meets both axes. Find the {{concept:area}} of the triangle it makes with the coordinate axes.`,
                `The line $y = ${full}$ cuts the axes at two points. Calculate the {{concept:area}} of the triangle formed with the origin.`,
            ]),
            answer: String(area),
            answerDisplay: `$${area}$ square units`,
            worked: `x-intercept $= ${xInt}$, y-intercept $= ${yInt}$. Area $= \\frac{1}{2} \\times |${xInt}| \\times |${yInt}| = ${area}$`,
            diagram: { type: 'number-plane', pts: [[xInt, 0], [0, yInt]], line: true, tri: true },
        };
    }

    // ---- distance between two points (MA5-LIN-C-01) ----
    // Easy: horizontal / vertical segments; Medium: integer answers (Pythagorean triples);
    // Hard: irrational distances as a simplest surd or a decimal.
    if (op === 'distance') {
        const sgn = () => (rng() < 0.5 ? 1 : -1);
        let x1, y1, x2, y2, tail = '', answer, answerDisplay, worked;
        if (diff === 'Easy') {
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            const len = ri(rng, 2, 9) * sgn();
            const horizontal = rng() < 0.5;
            x2 = horizontal ? x1 + len : x1; y2 = horizontal ? y1 : y1 + len;
            const d = Math.abs(len);
            answer = String(d); answerDisplay = `$d = ${d}$ units`;
            worked = horizontal
                ? `Both points have $y = ${y1}$, so $d = |${x2} - ${par(x1)}| = ${d}$`
                : `Both points have $x = ${x1}$, so $d = |${y2} - ${par(y1)}| = ${d}$`;
        } else if (diff === 'Medium') {
            const [a, b, c] = rc(rng, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]]);
            const [dx, dy] = rng() < 0.5 ? [a, b] : [b, a];
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            x2 = x1 + dx * sgn(); y2 = y1 + dy * sgn();
            answer = String(c); answerDisplay = `$d = ${c}$ units`;
            worked = `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${dx * dx + dy * dy}} = ${c}$`;
        } else {
            let dx, dy, n;
            do { dx = ri(rng, 1, 9); dy = ri(rng, 1, 9); n = dx * dx + dy * dy; } while (Number.isInteger(Math.sqrt(n)));
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            x2 = x1 + dx * sgn(); y2 = y1 + dy * sgn();
            const sub = `\\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${n}}`;
            if (rng() < 0.6) {
                const { k, rad } = _surd(n);
                tail = ' Leave your answer in simplest surd form.';
                answer = k === 1 ? `√${rad}` : `${k}√${rad}`;
                answerDisplay = `$d = ${_surdStr(k, rad)}$ units`;
                worked = `$d = ${sub}${k === 1 ? '' : ` = ${_surdStr(k, rad)}`}$`;
            } else {
                const d = Math.round(Math.sqrt(n) * 10) / 10;
                tail = ' Give your answer correct to 1 decimal place.';
                answer = String(d); answerDisplay = `$d \\approx ${d}$ units`;
                worked = `$d = ${sub} \\approx ${d}$`;
            }
        }
        const ptsTxt = `$(${x1}, ${y1})$ and $(${x2}, ${y2})$`;
        return {
            clue: diff === 'Medium' ? rc(rng, [
                `Find the distance between ${ptsTxt}.`,
                `Calculate the distance between ${ptsTxt}.`,
                `What is the distance between ${ptsTxt}?`,
                `Work out the length of the line segment joining ${ptsTxt}.`,
                `Find the distance from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
            ]) : `Find the distance between ${ptsTxt}.${tail}`,
            answer, answerDisplay, worked,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
        };
    }

    // ---- equation of a line from a gradient and a point (MA5-LIN-C-01) ----
    // Easy: y-intercept given; Medium: integer gradient and point; Hard: fractional gradient.
    if (diff === 'Easy') {
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? -1 : 1), c = ri(rng, 1, 8) * (rng() < 0.5 ? -1 : 1);
        const { full } = _linEqStr(m, c);
        return {
            clue: rc(rng, [
                `Find the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `Write the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `Determine the equation of the line that has gradient $${m}$ and $y$-intercept $${c}$.`,
                `Find the equation of the straight line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `A line has gradient $${m}$ and $y$-intercept $${c}$. Write its equation.`,
                `A line has gradient $${m}$ and crosses the $y$-axis at $${c}$. Find its equation.`,
                `A line has gradient $${m}$ and cuts the $y$-axis at $${c}$. Give its equation.`,
                `State the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
            ]),
            answer: _linePlain(m, 1, c), answerDisplay: `$y = ${full}$`,
            worked: `Use $y = mx + c$ with $m = ${m}$ and $c = ${c}$: $y = ${full}$`,
        };
    }
    if (diff === 'Hard') {
        let p = ri(rng, 1, 7) * (rng() < 0.5 ? -1 : 1), q = ri(rng, 2, 4);
        if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
        const k = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1), x1 = q * k, y1 = ri(rng, -8, 8);
        const c = y1 - p * k;
        const mTex = _ltxFrac(p, q);
        return {
            clue: `Find the equation of the line with gradient $${mTex}$ passing through $(${x1}, ${y1})$. Give your answer in the form $y = mx + c$.`,
            answer: _linePlain(p, q, c), answerDisplay: `$${_lineTex(p, q, c)}$`,
            worked: `$c = ${y1} - (${mTex})(${x1}) = ${y1} - ${par(p * k)} = ${c}$, so $${_lineTex(p, q, c)}$`,
        };
    }
    const m = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
    const x1 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1), y1 = ri(rng, -6, 6);
    const c = y1 - m * x1;
    const { full } = _linEqStr(m, c);
    return {
        clue: `Find the equation of the line with gradient $${m}$ passing through $(${x1}, ${y1})$.`,
        answer: _linePlain(m, 1, c),
        answerDisplay: `$y = ${full}$`,
        worked: `$${y1 === 0 ? 'y' : `y - ${par(y1)}`} = ${x1 === 0 ? `${m}x` : `${m}(x - ${par(x1)})`}$, so $y = ${full}$`,
    };
}


// ============================================================
// VARIATION & RATES OF CHANGE (Stage 5)
// Direct: y = kx ; Inverse: y = k/x
// ============================================================
// ============================================================
// RATES OF CHANGE & DISTANCE–TIME GRAPHS (Stage 5 Path, MA5-RAT-P-02)
// Speed is the gradient of a distance–time graph; a stationary section has zero
// gradient; a curve's rate is read from its successive differences.
// ============================================================
const _RATE_PHRASES = {
    iir: 'increasing at an increasing rate',
    idr: 'increasing at a decreasing rate',
    con: 'increasing at a constant rate',
    dec: 'decreasing at a constant rate',
};

function _genRatesChange(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Speed on one straight section of a journey graph (gradient = speed)
            const t1 = ri(rng, 1, 2), dt = ri(rng, 1, 2), t2 = t1 + dt;
            const v = rc(rng, [20, 40, 60]);
            const d1 = rc(rng, [20, 40]), d2 = d1 + v * dt;
            if (d2 > 120) return _genRatesChange(rng, diff);
            const dEnd = Math.min(120, d2 + rc(rng, [0, 20]));
            return {
                clue: rc(rng, [
                    `The distance–time graph shows a journey. Find the speed, in km/h, between $${t1}$ h and $${t2}$ h.`,
                    `The graph shows the distance travelled over time. Calculate the speed in km/h from $t = ${t1}$ h to $t = ${t2}$ h.`,
                    `Use the distance–time graph to find the average speed (km/h) on the section from $${t1}$ h to $${t2}$ h.`,
                ]),
                answer: String(v),
                answerDisplay: `${v} km/h`,
                worked: `Speed $=$ gradient $= \\frac{${d2} - ${d1}}{${t2} - ${t1}} = ${v}$ km/h.`,
                diagram: { type: 'distance-time', essential: true, xMax: 6, yMax: 120,
                    pts: [[0, 0], [t1, d1], [t2, d2], [6, dEnd]] },
            };
        }
        // Rate of change of a linear table of values
        const v = rc(rng, [2, 3, 4, 5, 6]), d0 = rc(rng, [0, 5, 10]);
        const rows = [0, 1, 2, 3, 4].map(t => [t, d0 + v * t]);
        const t1 = ri(rng, 0, 1), t2 = t1 + ri(rng, 2, 3);
        const rate = (d0 + v * t2 - (d0 + v * t1)) / (t2 - t1);
        return {
            clue: rc(rng, [
                `The table shows the distance, $d$ km, travelled after $t$ hours. Find the rate of change of distance, in km/h, from $t = ${t1}$ to $t = ${t2}$.`,
                `The table gives distance against time for a cyclist. Find the average rate of change of distance between $t = ${t1}$ h and $t = ${t2}$ h.`,
                `Using the table, calculate the gradient of the distance–time relationship between $t = ${t1}$ and $t = ${t2}$ (in km/h).`,
            ]),
            answer: String(rate),
            answerDisplay: `${rate} km/h`,
            worked: `Rate $= \\frac{\\Delta d}{\\Delta t} = \\frac{${d0 + v * t2} - ${d0 + v * t1}}{${t2} - ${t1}} = ${rate}$ km/h.`,
            diagram: { type: 'table', essential: true, head: ['Time (h)', 'Distance (km)'], rows },
        };
    }

    if (diff === 'Medium') {
        // A multi-stage journey: moving, stationary, faster section, moving slowly
        const a = ri(rng, 1, 2), st = ri(rng, 1, 2), b = a + st, m = ri(rng, 1, 2), c = b + m;
        // The last leg always moves, so the only stationary time is the stop at b
        const d1 = rc(rng, [20, 40, 60]), d2 = d1 + 20 * ri(rng, 1, 3), dEnd = d2 + 20 * ri(rng, 1, 2);
        if (dEnd > 120 || c >= 6) return _genRatesChange(rng, diff);
        const s1 = d1 / a, s3 = (d2 - d1) / m, s5 = (dEnd - d2) / (6 - c);
        const fastest = Math.max(s1, s3, s5);
        if ([s1, s3, s5].filter(s => s === fastest).length !== 1) return _genRatesChange(rng, diff);
        const pts = [[0, 0], [a, d1], [b, d1], [c, d2], [6, dEnd]];
        const diagram = { type: 'distance-time', essential: true, xMax: 6, yMax: 120, pts };
        const variant = rc(rng, ['avg', 'avg', 'stop', 'fast']);
        if (variant === 'avg') {
            const avg = fixedHU((dEnd / 6), 1);
            return {
                clue: rc(rng, [
                    `The graph shows a cyclist's journey covering $${dEnd}$ km in 6 hours. Find the average speed for the whole journey, in km/h (to 1 d.p.).`,
                    `A cyclist covers $${dEnd}$ km in 6 hours, as shown on the distance–time graph. Calculate the average speed over the whole journey, to 1 decimal place.`,
                ]),
                answer: avg, answerDisplay: `${avg} km/h`,
                worked: `Average speed $= \\frac{\\text{total distance}}{\\text{total time}} = \\frac{${dEnd}}{6} = ${avg}$ km/h.`,
                diagram,
            };
        }
        if (variant === 'stop') {
            return {
                clue: rc(rng, [
                    `The graph shows a cyclist's journey of $${dEnd}$ km. For how many hours was the cyclist stationary?`,
                    `Use the distance–time graph of the $${dEnd}$ km trip to find how many hours the cyclist did not move.`,
                ]),
                answer: String(st), answerDisplay: `${st} h`,
                worked: `The graph is horizontal from $t = ${a}$ h to $t = ${b}$ h, so the stop lasts ${st} h.`,
                diagram,
            };
        }
        const fast = Number.isInteger(fastest) ? String(fastest) : fixedHU(fastest, 1);
        return {
            clue: rc(rng, [
                `The distance–time graph shows a $${dEnd}$ km journey. Find the speed, in km/h, of the fastest section.`,
                `Find the greatest speed (km/h) reached during the $${dEnd}$ km journey shown on the distance–time graph.`,
            ]),
            answer: fast, answerDisplay: `${fast} km/h`,
            worked: `Section speeds: ${s1}, ${s3}, ${s5} km/h (stopped sections are 0), so the fastest is ${fast} km/h.`,
            diagram,
        };
    }

    // Hard: two travellers meet, or read the rate of change from a table of values
    if (rng() < 0.5) {
        // Sam leaves A at 10:00; Ben leaves B at 11:00 towards A. Meeting time tm (hours after 10:00).
        const v1 = rc(rng, [20, 30, 40, 50, 60]), v2 = rc(rng, [20, 30, 40]), tm = ri(rng, 2, 4);
        const D = v1 * tm + v2 * (tm - 1);
        const ask = rng() < 0.5;
        const lead = rc(rng, [`Towns $A$ and $B$ are $${D}$ km apart.`, `The distance from $A$ to $B$ is $${D}$ km.`]);
        const clue = `${lead} Sam leaves $A$ at 10:00 and cycles towards $B$ at $${v1}$ km/h. Ben leaves $B$ at 11:00 and rides towards $A$ at $${v2}$ km/h. ` +
            (ask ? `How far from $A$ do they meet, in km?` : `At what time (24-hour clock) do they meet?`);
        if (ask) {
            return {
                clue, answer: String(v1 * tm), answerDisplay: `${v1 * tm} km`,
                worked: `Sam's distance from $A$ is $${v1}t$ and Ben's is $${D} - ${v2}(t - 1)$. Equal when $t = ${tm}$, so they meet ${v1 * tm} km from $A$.`,
            };
        }
        const hh = String(10 + tm).padStart(2, '0') + ':00';
        return {
            clue, answer: hh, answerDisplay: hh,
            worked: `Equal distances from $A$ when $${v1}t = ${D} - ${v2}(t - 1)$, giving $t = ${tm}$, so they meet at ${hh}.`,
        };
    }
    // Table of values: which phrase describes how the quantity is increasing
    const kind = rc(rng, ['iir', 'idr', 'con']);
    const x = ri(rng, 1, 2), s = ri(rng, 1, 2);
    const diffs = kind === 'iir' ? [x, x + s, x + 2 * s, x + 3 * s]
        : kind === 'idr' ? [x + 3 * s, x + 2 * s, x + s, x]
        : [x + s, x + s, x + s, x + s];
    const vols = [0];
    for (const dv of diffs) vols.push(vols[vols.length - 1] + dv);
    const rows = vols.map((vv, t) => [t, vv]);
    const correct = _RATE_PHRASES[kind];
    const others = ['iir', 'idr', 'con', 'dec'].filter(k => k !== kind).map(k => _RATE_PHRASES[k]);
    const why = kind === 'iir' ? 'the increases get larger' : kind === 'idr' ? 'the increases get smaller' : 'the increases are the same';
    const q = mcq(rng, rc(rng, [
        'The table shows the volume, $V$ litres, of water in a tank after $t$ minutes. Which best describes how the volume is changing?',
        'The table gives the volume $V$ (litres) at time $t$ (minutes). Which statement describes how the volume is changing?',
        'Volume $V$ (litres) is recorded at each time $t$ (minutes) in the table. Describe how the volume is changing.',
        'Study the table of volume $V$ against time $t$. Which statement best describes the rate at which the volume is changing?',
    ]), [correct, ...others]);
    return {
        ...q,
        worked: `The increases between readings are ${diffs.join(', ')}: ${why}, so the volume is ${correct}.`,
        diagram: { type: 'table', essential: true, head: ['Time (min)', 'Volume (L)'], rows },
    };
}

function genVariation(rng, diff, allowedOps) {
    const OPS = ['direct-variation', 'inverse-variation', 'rates-of-change'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'rates-of-change') return _genRatesChange(rng, diff);

    if (op === 'direct-variation') {
        if (diff === 'Easy') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const k = ri(rng, 2, 6);
                const x1 = ri(rng, 2, 5), y1 = k * x1;
                let x2 = ri(rng, 2, 8); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y$ varies {{concept:directly}} with $x$. Given that $x = ${x1}$ when $y = ${y1}$, find $y$ when $x = ${x2}$.`,
                        `If $y \\propto x$ and $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
                };
            }
            if (type === 1) {
                const k = ri(rng, 2, 6);
                const x1 = ri(rng, 2, 6), y1 = k * x1;
                let x2f = ri(rng, 2, 8); if (x2f === x1) x2f = x1 + 1;
                const y2 = k * x2f;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                        `$y \\propto x$. If $y = ${y1}$ when $x = ${x1}$, what is $x$ when $y = ${y2}$?`,
                    ]),
                    answer: String(x2f),
                    answerDisplay: `$x = ${x2f}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $x = \\frac{${y2}}{${k}} = ${x2f}$`,
                };
            }
            const rate = ri(rng, 5, 12);
            const litres = ri(rng, 2, 8);
            const dist = rate * litres;
            return {
                clue: `A car uses fuel at a constant rate. It travels $${rate}$ km per litre. How far can it travel on $${litres}$ litres?`,
                answer: String(dist),
                answerDisplay: `$${dist}$ km`,
                worked: `$\\text{distance} = ${rate} \\times ${litres} = ${dist}$ km`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 3);
            if (type === 0) {
                const k = ri(rng, 3, 10);
                const x1 = ri(rng, 2, 8), y1 = k * x1;
                let x2 = ri(rng, 3, 12); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y \\propto x$. Given $y = ${y1}$ when $x = ${x1}$, calculate $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
                };
            }
            if (type === 1) {
                const k = ri(rng, 3, 8);
                const x1 = ri(rng, 2, 6), y1 = k * x1;
                let x2 = ri(rng, 3, 10); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `The cost $C$ varies directly with the number of items $n$. $${x1}$ items cost $\\$${y1}$. Find the cost of $${x2}$ items.`,
                        `The cost $C$ is directly proportional to the number of items $n$. If $${x1}$ items cost $\\$${y1}$, what do $${x2}$ items cost?`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$\\$${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. Cost $= ${k} \\times ${x2} = \\$${y2}$`,
                };
            }
            if (type === 2) {
                const k = ri(rng, 2, 5);
                const w1 = ri(rng, 3, 8), ext1 = k * w1;
                let w2 = ri(rng, 4, 12); if (w2 === w1) w2 = w1 + 1;
                const ext2 = k * w2;
                return {
                    clue: rc(rng, [
                        `A spring stretches in {{concept:direct proportion}} to the weight applied. ${aAn(w1) === 'an' ? 'An' : 'A'} $${w1}$ kg weight stretches it $${ext1}$ cm. How far does ${aAn(w2)} $${w2}$ kg weight stretch it?`,
                        `The extension of a spring is directly proportional to the load. ${aAn(w1) === 'an' ? 'An' : 'A'} $${w1}$ kg load produces an extension of $${ext1}$ cm. Find the extension caused by ${aAn(w2)} $${w2}$ kg load.`,
                    ]),
                    answer: String(ext2),
                    answerDisplay: `$${ext2}$ cm`,
                    worked: `$k = \\frac{${ext1}}{${w1}} = ${k}$. Extension $= ${k} \\times ${w2} = ${ext2}$ cm`,
                };
            }
            const k = ri(rng, 3, 10);
            const x1 = ri(rng, 2, 6), y1 = k * x1;
            let x2f = ri(rng, 3, 10); if (x2f === x1) x2f = x1 + 1;
            const y2 = k * x2f;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                    `$y \\propto x$. If $y = ${y1}$ when $x = ${x1}$, what is $x$ when $y = ${y2}$?`,
                ]),
                answer: String(x2f),
                answerDisplay: `$x = ${x2f}$`,
                worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $x = \\frac{${y2}}{${k}} = ${x2f}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 3);
        if (type === 0) {
            const k = ri(rng, 2, 8);
            const x1 = ri(rng, 2, 5), y1 = k * x1 * x1;
            let x2 = ri(rng, 2, 6); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2 * x2;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x^2$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y \\propto x^2$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                    `$y$ varies directly as the square of $x$. When $x = ${x1}$, $y = ${y1}$. Calculate $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$y = kx^2$. $k = \\frac{${y1}}{${x1}^2} = \\frac{${y1}}{${x1 * x1}} = ${k}$. $y = ${k} \\times ${x2}^2 = ${k} \\times ${x2 * x2} = ${y2}$`,
            };
        }
        if (type === 1) {
            const k = ri(rng, 4, 15);
            const x1 = ri(rng, 2, 6), y1 = k * x1;
            let x2 = ri(rng, 3, 10); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2;
            return {
                clue: rc(rng, [
                    `$y \\propto x$. When $x = ${x1}$, $y = ${y1}$. Find the {{concept:constant of proportionality}} $k$, then find $y$ when $x = ${x2}$.`,
                    `$y$ is directly proportional to $x$, with $y = ${y1}$ when $x = ${x1}$. Work out $k$, then find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$k = ${k},\\ y = ${y2}$`,
                worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
            };
        }
        if (type === 2) {
            const k = ri(rng, 1, 4);
            const x1 = ri(rng, 2, 4), y1 = k * x1 * x1 * x1;
            let x2 = ri(rng, 2, 5); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2 * x2 * x2;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x^3$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y \\propto x^3$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$y = kx^3$. $k = \\frac{${y1}}{${x1}^3} = \\frac{${y1}}{${x1 * x1 * x1}} = ${k}$. $y = ${k} \\times ${x2}^3 = ${k} \\times ${x2 * x2 * x2} = ${y2}$`,
            };
        }
        // type 3: y ∝ √x
        const k = rc(rng, [1, 4, 9, 16, 25]);
        const bases = [4, 9, 16, 25, 36, 49];
        const x1 = rc(rng, bases), y1 = k * Math.sqrt(x1);
        const x2 = rc(rng, bases.filter(b => b !== x1));
        const y2 = k * Math.sqrt(x2);
        if (!Number.isInteger(y1) || !Number.isInteger(y2)) return genVariation(rng, diff, allowedOps);
        return {
            clue: rc(rng, [
                `$y$ is {{concept:directly proportional}} to $\\sqrt{x}$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                `$y \\propto \\sqrt{x}$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
            ]),
            answer: String(y2),
            answerDisplay: `$y = ${y2}$`,
            worked: `$y = k\\sqrt{x}$. $k = \\frac{${y1}}{\\sqrt{${x1}}} = \\frac{${y1}}{${Math.sqrt(x1)}} = ${k}$. $y = ${k} \\times \\sqrt{${x2}} = ${k} \\times ${Math.sqrt(x2)} = ${y2}$`,
        };
    }

    // inverse-variation
    if (diff === 'Easy') {
        const type = ri(rng, 0, 1);
        const x1 = ri(rng, 2, 6), y1 = ri(rng, 2, 6);
        const k = x1 * y1;
        const divisors = [];
        for (let d = 2; d <= k; d++) if (k % d === 0 && d !== x1) divisors.push(d);
        if (divisors.length === 0) return genVariation(rng, diff, allowedOps);
        const x2 = rc(rng, divisors);
        const y2 = k / x2;
        if (type === 0) {
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y$ varies {{concept:inversely}} with $x$. Given that $x = ${x1}$ when $y = ${y1}$, find $y$ when $x = ${x2}$.`,
                    `If $y \\propto \\frac{1}{x}$ and $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$k = ${x1} \\times ${y1} = ${k}$. $y = \\frac{${k}}{${x2}} = ${y2}$`,
            };
        }
        const speed = ri(rng, 40, 80);
        const time = ri(rng, 2, 6);
        const dist = speed * time;
        const speed2Arr = [50, 60, 70, 80, 100].filter(s => s !== speed && dist % s === 0);
        if (speed2Arr.length === 0) return genVariation(rng, diff, allowedOps);
        const speed2 = rc(rng, speed2Arr);
        const time2 = dist / speed2;
        return {
            clue: rc(rng, [
                `A car travelling at $${speed}$ km/h takes $${time}$ hours for a journey. How long would the journey take at $${speed2}$ km/h?`,
                `A bus travelling at $${speed}$ km/h takes $${time}$ hours to complete a trip. Find the time the same trip would take at $${speed2}$ km/h.`,
                `A ferry sails at $${speed}$ km/h and needs $${time}$ hours for a crossing. How many hours would the crossing take at $${speed2}$ km/h?`,
            ]),
            answer: String(time2),
            answerDisplay: `$${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
            worked: `$\\text{distance} = ${speed} \\times ${time} = ${dist}$ km. $\\text{time} = \\frac{${dist}}{${speed2}} = ${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
        };
    }
    if (diff === 'Medium') {
        const type = ri(rng, 0, 3);
        if (type <= 1) {
            const x1 = ri(rng, 2, 8), y1 = ri(rng, 2, 8);
            const k = x1 * y1;
            const divisors = [];
            for (let d = 2; d <= k; d++) if (k % d === 0 && d !== x1) divisors.push(d);
            if (divisors.length === 0) return genVariation(rng, diff, allowedOps);
            const x2 = rc(rng, divisors);
            const y2 = k / x2;
            if (type === 0) {
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y \\propto \\frac{1}{x}$. Given $y = ${y1}$ when $x = ${x1}$, calculate $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = ${x1} \\times ${y1} = ${k}$. $y = \\frac{${k}}{${x2}} = ${y2}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `$${x1}$ workers can complete a job in $${y1}$ days. How many days would $${x2}$ workers take?`,
                    `A crew of $${x1}$ painters finishes a fence in $${y1}$ days. Working at the same rate, how many days would a crew of $${x2}$ painters need?`,
                    `It takes $${x1}$ pickers $${y1}$ days to harvest a field. If $${x2}$ pickers work at the same rate, how many days will the harvest take?`,
                ]),
                answer: String(y2),
                answerDisplay: `${y2} ${y2 === 1 ? 'day' : 'days'}`,
                worked: `$k = ${x1} \\times ${y1} = ${k}$. Days $= \\frac{${k}}{${x2}} = ${y2}$`,
            };
        }
        if (type === 2) {
            const speed1 = rc(rng, [40, 50, 60, 70, 80]);
            const time1 = ri(rng, 3, 8);
            const dist = speed1 * time1;
            const speed2Arr = [40, 50, 60, 80, 100, 120].filter(s => s !== speed1 && dist % s === 0);
            if (speed2Arr.length === 0) return genVariation(rng, diff, allowedOps);
            const speed2 = rc(rng, speed2Arr);
            const time2 = dist / speed2;
            return {
                clue: rc(rng, [
                    `A train travelling at $${speed1}$ km/h takes $${time1}$ hours. If the train travels at $${speed2}$ km/h instead, how long would the journey take?`,
                    `A coach covers a route at $${speed1}$ km/h in $${time1}$ hours. How long would the same trip take at $${speed2}$ km/h?`,
                ]),
                answer: String(time2),
                answerDisplay: `$${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
                worked: `$\\text{distance} = ${speed1} \\times ${time1} = ${dist}$ km. $\\text{time} = \\frac{${dist}}{${speed2}} = ${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
            };
        }
        // type 3: find x given y
        const x1 = ri(rng, 2, 8), y1 = ri(rng, 2, 8);
        const k = x1 * y1;
        const y2 = ri(rng, 2, 8);
        if (k % y2 !== 0 || y2 === y1) return genVariation(rng, diff, allowedOps);
        const x2 = k / y2;
        return {
            clue: `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
            answer: String(x2),
            answerDisplay: `$x = ${x2}$`,
            worked: `$k = ${x1} \\times ${y1} = ${k}$. $x = \\frac{${k}}{${y2}} = ${x2}$`,
        };
    }
    // Hard
    const hType = ri(rng, 0, 2);
    if (hType === 0) {
        const x1 = ri(rng, 2, 10), y1 = ri(rng, 2, 10);
        const k = x1 * y1;
        const y2 = ri(rng, 2, 8);
        if (k % y2 !== 0 || y2 === y1) return genVariation(rng, diff, allowedOps);
        const x2 = k / y2;
        return {
            clue: rc(rng, [
                `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                `$y \\propto \\frac{1}{x}$. Given $y = ${y1}$ when $x = ${x1}$, find $x$ when $y = ${y2}$.`,
            ]),
            answer: String(x2),
            answerDisplay: `$x = ${x2}$`,
            worked: `$k = ${x1} \\times ${y1} = ${k}$. $x = \\frac{${k}}{${y2}} = ${x2}$`,
        };
    }
    if (hType === 1) {
        // y ∝ 1/√x: choose the root s1 and y1 so that k = y1·s1 is a whole number
        const y1 = ri(rng, 2, 8), s1 = ri(rng, 2, 5);
        const k = y1 * s1;
        const sArr = [2, 3, 4, 5, 6, 8, 10].filter(s => s !== s1 && k % s === 0);
        if (sArr.length === 0) return genVariation(rng, diff, allowedOps);
        const s2 = rc(rng, sArr);
        const y2 = k / s2;
        return {
            clue: rc(rng, [
                `$y$ is {{concept:inversely proportional}} to $\\sqrt{x}$. When $x = ${s1 * s1}$, $y = ${y1}$. Find $y$ when $x = ${s2 * s2}$.`,
                `$y \\propto \\dfrac{1}{\\sqrt{x}}$. Given $y = ${y1}$ when $x = ${s1 * s1}$, find $y$ when $x = ${s2 * s2}$.`,
            ]),
            answer: String(y2),
            answerDisplay: `$y = ${y2}$`,
            worked: `$y = \\frac{k}{\\sqrt{x}}$. $k = ${y1} \\times \\sqrt{${s1 * s1}} = ${y1} \\times ${s1} = ${k}$. $y = \\frac{${k}}{\\sqrt{${s2 * s2}}} = \\frac{${k}}{${s2}} = ${y2}$`,
        };
    }
    // hType 2: y ∝ 1/x²
    const k = ri(rng, 10, 50);
    const x1Arr = [2, 3, 4, 5].filter(x => Number.isInteger(k / (x * x)));
    if (x1Arr.length === 0) return genVariation(rng, diff, allowedOps);
    const x1 = rc(rng, x1Arr);
    const y1 = k / (x1 * x1);
    const x2Arr = [2, 3, 4, 5, 6].filter(x => x !== x1 && Number.isInteger(k / (x * x)));
    if (x2Arr.length === 0) return genVariation(rng, diff, allowedOps);
    const x2 = rc(rng, x2Arr);
    const y2 = k / (x2 * x2);
    return {
        clue: rc(rng, [
            `$y$ is {{concept:inversely proportional}} to $x^2$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
            `$y \\propto \\frac{1}{x^2}$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
        ]),
        answer: String(y2),
        answerDisplay: `$y = ${y2}$`,
        worked: `$y = \\frac{k}{x^2}$. $k = ${y1} \\times ${x1}^2 = ${y1} \\times ${x1 * x1} = ${k}$. $y = \\frac{${k}}{${x2}^2} = \\frac{${k}}{${x2 * x2}} = ${y2}$`,
    };
}

// ---- Stage 5 Path: special products (MA5-ALG-P-02) -------------------------
// Easy: expand the identities in two pronumerals. Medium: the same identities
// with coefficients. Hard: factorise with them, or evaluate a square / product
// mentally (51², 49 × 51). Answers are built from the identity, so they are
// correct by construction.
function _genSpecialProducts(rng, diff) {
    const expandVerb = rc(rng, EXPAND_VERBS) + ':';
    const factVerb = rc(rng, FACTORISE_VERBS) + ':';
    const [u, w] = rc(rng, [['x', 'y'], ['a', 'b'], ['m', 'n'], ['p', 'q']]);
    const term = (c, v) => (c === 1 ? v : `${c}${v}`);   // "x^2", "9x^2", never "1x^2"
    if (diff === 'Easy') {
        const f = ri(rng, 0, 2);
        if (f === 0) return { clue: `${expandVerb}\n$(${u} + ${w})^2$`,
            answer: `${u}²+2${u}${w}+${w}²`, answerDisplay: `$${u}^2 + 2${u}${w} + ${w}^2$`,
            worked: `$(${u} + ${w})(${u} + ${w}) = ${u}^2 + ${u}${w} + ${u}${w} + ${w}^2 = ${u}^2 + 2${u}${w} + ${w}^2$` };
        if (f === 1) return { clue: `${expandVerb}\n$(${u} - ${w})^2$`,
            answer: `${u}²-2${u}${w}+${w}²`, answerDisplay: `$${u}^2 - 2${u}${w} + ${w}^2$`,
            worked: `$(${u} - ${w})(${u} - ${w}) = ${u}^2 - ${u}${w} - ${u}${w} + ${w}^2 = ${u}^2 - 2${u}${w} + ${w}^2$` };
        return { clue: `${expandVerb}\n$(${u} + ${w})(${u} - ${w})$`,
            answer: `${u}²-${w}²`, answerDisplay: `$${u}^2 - ${w}^2$`,
            worked: `$${u}^2 - ${u}${w} + ${u}${w} - ${w}^2 = ${u}^2 - ${w}^2$` };
    }
    if (diff === 'Medium') {
        // coefficients: (p u ± q w)² and (p u + q w)(p u − q w)
        const p = ri(rng, 2, 5), q = ri(rng, 2, 5);
        const A = `${p}${u}`, B = `${q}${w}`;
        const f = ri(rng, 0, 2);
        if (f === 0) return { clue: `${expandVerb}\n$(${A} - ${B})^2$`,
            answer: `${p * p}${u}²-${2 * p * q}${u}${w}+${q * q}${w}²`,
            answerDisplay: `$${p * p}${u}^2 - ${2 * p * q}${u}${w} + ${q * q}${w}^2$`,
            worked: `Use $(A - B)^2 = A^2 - 2AB + B^2$ with $A = ${A}$ and $B = ${B}$` };
        if (f === 1) return { clue: `${expandVerb}\n$(${A} + ${B})^2$`,
            answer: `${p * p}${u}²+${2 * p * q}${u}${w}+${q * q}${w}²`,
            answerDisplay: `$${p * p}${u}^2 + ${2 * p * q}${u}${w} + ${q * q}${w}^2$`,
            worked: `Use $(A + B)^2 = A^2 + 2AB + B^2$ with $A = ${A}$ and $B = ${B}$` };
        return { clue: `${expandVerb}\n$(${A} + ${B})(${A} - ${B})$`,
            answer: `${p * p}${u}²-${q * q}${w}²`, answerDisplay: `$${p * p}${u}^2 - ${q * q}${w}^2$`,
            worked: `Use $(A + B)(A - B) = A^2 - B^2$ with $A = ${A}$ and $B = ${B}$` };
    }
    // Hard: factorise with an identity, or evaluate mentally with one
    if (rng() < 0.5) {
        const f = ri(rng, 0, 2);
        if (f === 0) {
            // difference of two squares: 9x² − 25y² = (3x + 5y)(3x − 5y)
            const p = ri(rng, 1, 6), q = ri(rng, 1, 6);
            const P = term(p, u), Q = term(q, w);
            return { clue: `${factVerb}\n$${term(p * p, `${u}^2`)} - ${term(q * q, `${w}^2`)}$`,
                answer: `(${P}+${Q})(${P}-${Q})`, answerDisplay: `$(${P} + ${Q})(${P} - ${Q})$`,
                worked: `Difference of squares: $A^2 - B^2 = (A + B)(A - B)$ with $A = ${P}$ and $B = ${Q}$` };
        }
        if (f === 1) {
            // perfect square trinomial: x² + 10x + 25 = (x + 5)²
            const a = ri(rng, 2, 9);
            return { clue: `${factVerb}\n$${u}^2 + ${2 * a}${u} + ${a * a}$`,
                answer: `(${u}+${a})²`, answerDisplay: `$(${u} + ${a})^2$`,
                worked: `$${a} + ${a} = ${2 * a}$ and $${a} \\times ${a} = ${a * a}$, so $(${u} + ${a})^2$` };
        }
        // 4x² − 12xy + 9y² = (2x − 3y)²
        const p = ri(rng, 2, 5), q = ri(rng, 2, 5);
        return { clue: `${factVerb}\n$${p * p}${u}^2 - ${2 * p * q}${u}${w} + ${q * q}${w}^2$`,
            answer: `(${p}${u}-${q}${w})²`, answerDisplay: `$(${p}${u} - ${q}${w})^2$`,
            worked: `$${p}${u}$ and $${q}${w}$ are the roots of the square: $(${p}${u} - ${q}${w})^2$` };
    }
    // mental arithmetic: n = 10m ± d, so n² = (10m ± d)² and (10m − d)(10m + d) = 100m² − d²
    const B = 10 * ri(rng, 3, 9), d = ri(rng, 1, 3);
    if (rng() < 0.5) {
        const sg = rng() < 0.5 ? '+' : '-';
        const n = sg === '+' ? B + d : B - d;
        const mid = sg === '+' ? `+ ${2 * B * d}` : `- ${2 * B * d}`;
        return { clue: rc(rng, [`Evaluate $${n}^2$ mentally.`, `Find $${n}^2$ mentally, using a special product.`]),
            answer: String(n * n), answerDisplay: `$${n * n}$`,
            worked: `$${n}^2 = (${B} ${sg} ${d})^2 = ${B * B} ${mid} + ${d * d} = ${n * n}$` };
    }
    return { clue: rc(rng, [`Evaluate $${B - d} \\times ${B + d}$ mentally, using a special product.`, `Use a special product to find $${B - d} \\times ${B + d}$.`]),
        answer: String(B * B - d * d), answerDisplay: `$${B * B - d * d}$`,
        worked: `$(${B} - ${d})(${B} + ${d}) = ${B * B} - ${d * d} = ${B * B - d * d}$` };
}

// ---- Stage 5 Path: rationalising the denominator (MA5-IND-P-02) ------------
// Easy: a/√b. Medium: a/(b√c) and (a + √b)/√c. Hard: binomial denominators,
// k/(p ± √q) and k/(√a + √b), rationalised with the conjugate. Answers are in
// simplest form (common factors cancelled, radicands square-free).
const _SQFREE = [2, 3, 5, 6, 7, 10, 11, 13];
function _genSurdsRationalise(rng, diff) {
    const v = rc(rng, ['Rationalise the denominator:', 'Rationalise the denominator of:',
        'Write with a rational denominator:', 'Express with a rational denominator, in simplest form:',
        'Rationalise the denominator and simplify:', 'Simplify by rationalising the denominator:']);
    const coef = (c) => (c === 1 ? '' : String(c));
    const sqTeX = (c, r) => `${coef(c)}\\sqrt{${r}}`;
    const sqPlain = (c, r) => `${coef(c)}√${r}`;
    if (diff === 'Easy') {
        // a/√b = a√b/b, reduced
        const a = ri(rng, 1, 9), b = rc(rng, [2, 3, 5, 6, 7, 10, 11]);
        const g = gcd(a, b), num = a / g, den = b / g;
        const disp = den === 1 ? sqTeX(num, b) : `\\dfrac{${sqTeX(num, b)}}{${den}}`;
        return {
            clue: `${v}\n$\\dfrac{${a}}{\\sqrt{${b}}}$`,
            answer: den === 1 ? sqPlain(num, b) : `${sqPlain(num, b)}/${den}`,
            answerDisplay: `$${disp}$`,
            worked: `Multiply top and bottom by $\\sqrt{${b}}$: $\\dfrac{${a}\\sqrt{${b}}}{${b}} = ${disp}$`,
        };
    }
    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // a/(b√c) = a√c/(bc), reduced
            const a = ri(rng, 1, 9), b = ri(rng, 2, 6), c = rc(rng, [2, 3, 5, 6, 7, 10]);
            const g = gcd(a, b * c), num = a / g, den = (b * c) / g;
            const disp = den === 1 ? sqTeX(num, c) : `\\dfrac{${sqTeX(num, c)}}{${den}}`;
            return {
                clue: `${v}\n$\\dfrac{${a}}{${b}\\sqrt{${c}}}$`,
                answer: den === 1 ? sqPlain(num, c) : `${sqPlain(num, c)}/${den}`,
                answerDisplay: `$${disp}$`,
                worked: `Multiply top and bottom by $\\sqrt{${c}}$: $\\dfrac{${a}\\sqrt{${c}}}{${b} \\times ${c}} = ${disp}$`,
            };
        }
        // (a + √b)/√c = (a√c + √(bc))/c, with bc square-free
        const a = ri(rng, 1, 9), c = rc(rng, [2, 3, 5, 7]), b = rc(rng, [2, 3, 5, 7, 11].filter(x => x !== c));
        const disp = `\\dfrac{${sqTeX(a, c)} + \\sqrt{${b * c}}}{${c}}`;
        return {
            clue: `${v}\n$\\dfrac{${a} + \\sqrt{${b}}}{\\sqrt{${c}}}$`,
            answer: `(${sqPlain(a, c)}+√${b * c})/${c}`,
            answerDisplay: `$${disp}$`,
            worked: `Multiply top and bottom by $\\sqrt{${c}}$: $\\dfrac{${a}\\sqrt{${c}} + \\sqrt{${b}}\\sqrt{${c}}}{${c}} = ${disp}$`,
        };
    }
    if (rng() < 0.5) {
        // k/(p ± √q) → k(p ∓ √q)/(p² − q), reduced; p² > q keeps the denominator positive
        const p = rc(rng, [2, 3, 4, 5, 6]), q = rc(rng, _SQFREE.filter(x => x < p * p));
        const k = ri(rng, 1, 6), s = rng() < 0.5 ? 1 : -1;
        const sgn = s > 0 ? '+' : '-', conj = s > 0 ? '-' : '+';
        let A = k * p, B = -s * k, D = p * p - q;
        const g = gcd(gcd(Math.abs(A), Math.abs(B)), D);
        A /= g; B /= g; D /= g;
        const numTeX = `${A} ${B < 0 ? '-' : '+'} ${sqTeX(Math.abs(B), q)}`;
        const disp = D === 1 ? `$${numTeX}$` : `$\\dfrac{${numTeX}}{${D}}$`;
        const numPlain = `${A}${B < 0 ? '-' : '+'}${sqPlain(Math.abs(B), q)}`;
        return {
            clue: `${v}\n$\\dfrac{${k}}{${p} ${sgn} \\sqrt{${q}}}$`,
            answer: D === 1 ? numPlain : `(${numPlain})/${D}`,
            answerDisplay: disp,
            worked: `Multiply by the conjugate $${p} ${conj} \\sqrt{${q}}$: $\\dfrac{${k}(${p} ${conj} \\sqrt{${q}})}{${p * p} - ${q}} = ${disp.slice(1, -1)}$`,
        };
    }
    // k/(√a + √b) → k(√a − √b)/(a − b), reduced; a > b, both square-free
    const a = rc(rng, _SQFREE.slice(1)), b = rc(rng, _SQFREE.filter(x => x < a));
    const k = ri(rng, 1, 4);
    const D0 = a - b, g = gcd(k, D0), K = k / g, D = D0 / g;
    const numTeX = `${coef(K)}\\sqrt{${a}} - ${coef(K)}\\sqrt{${b}}`;
    const disp = D === 1 ? `$${numTeX}$` : `$\\dfrac{${numTeX}}{${D}}$`;
    return {
        clue: `${v}\n$\\dfrac{${k}}{\\sqrt{${a}} + \\sqrt{${b}}}$`,
        answer: D === 1 ? `${coef(K)}√${a}-${coef(K)}√${b}` : `(${coef(K)}√${a}-${coef(K)}√${b})/${D}`,
        answerDisplay: disp,
        worked: `Multiply by $\\sqrt{${a}} - \\sqrt{${b}}$, using $(a + b)(a - b) = a^2 - b^2$: denominator $${a} - ${b} = ${D0}$, so $${disp.slice(1, -1)}$`,
    };
}

// ---- Stage 5 wrappers for existing generators ---------------
// Each public function delegates S5-only ops to the Stage 5 helper,
// falling back to the original Stage 4 core for S4 ops.
function genAlgebra(rng, diff, allowedOps, opts = {}) {
    // Dedicated sub-ops, each with its own generator.
    const DEDICATED = {
        'like-terms':        () => _genLikeTerms(rng, diff),
        'expand-simplify':   () => _genExpandSimplify(rng, diff),
        'factorise-hcf':     () => _genFactoriseHCF(rng, diff),
        'factorise-bracket': () => _genFactoriseBracket(rng, diff),
        'word-expression':   () => _genWordExpression(rng, diff),
        'special-products':  () => _genSpecialProducts(rng, diff),
        'surds-rationalise': () => _genSurdsRationalise(rng, diff),
    };
    // Existing Stage 5 quadratic/index/surd ops routed through _genAlgebraOp.
    const S5_KEYS = ['expand', 'factorise', 'factorise-nonmonic', 'factorise-grouping', 'alg-fractions', 'quadratic-solve', 'indices-laws', 'simultaneous', 'surds-simplify', 'surds-operate'];

    // allowedOps is always the explicit list of stage-permitted keys. Build a
    // pool of generator thunks for everything the teacher has enabled, then pick
    // one (retrying a few times if a generator declines a degenerate case).
    const pool = [];
    for (const k of allowedOps) {
        if (DEDICATED[k]) pool.push(DEDICATED[k]);
        else if (S5_KEYS.includes(k)) pool.push(() => _genAlgebraOp(rng, diff, k));
    }
    const coreKeys = allowedOps.filter(k => k === 'solve' || k === 'substitution');
    if (coreKeys.length) pool.push(() => _genAlgebraCore(rng, diff, coreKeys));

    if (pool.length === 0) return _genAlgebraCore(rng, diff, allowedOps);
    for (let attempt = 0; attempt < 6; attempt++) {
        const q = rc(rng, pool)();
        if (q) return q;
    }
    return null;
}


// ============================================================
// DISPATCH table
// ============================================================
// ============================================================
// STAGE 5 PATH new topics: Networks, Polynomials, Logarithms,
// Functions. Every sub-op is pathway:'path' (see SUB_OPS), so they
// only generate when "Include Path content" is enabled.
// ============================================================

// ---- Networks: Euler's formula, degree sum, Eulerian trails ----
// Realise a degree sequence as a simple graph (Havel–Hakimi). Returns an edge
// list [[i,j],…] with vertex i having the requested degree, or null if the
// sequence is not graphical.
function _realiseGraph(deg) {
    const nodes = deg.map((d, i) => ({ d, i }));
    const edges = [];
    for (;;) {
        nodes.sort((a, b) => b.d - a.d);
        if (nodes[0].d === 0) return edges;
        const v = nodes[0], need = v.d;
        if (need > nodes.length - 1) return null;
        v.d = 0;
        for (let j = 1; j <= need; j++) {
            if (nodes[j].d <= 0) return null;
            nodes[j].d -= 1;
            edges.push([v.i, nodes[j].i]);
        }
    }
}
// True if the graph on n vertices with the given edges is connected.
function _graphConnected(n, edges) {
    if (n === 0) return false;
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]); const stack = [0];
    while (stack.length) { const v = stack.pop(); for (const w of adj[v]) if (!seen.has(w)) { seen.add(w); stack.push(w); } }
    return seen.size === n;
}
// Build a {type:'network'} diagram for a degree list, or undefined if the
// sequence can't be drawn as a connected simple graph.
function _networkDiagram(degrees) {
    const edges = _realiseGraph(degrees);
    if (!edges || !_graphConnected(degrees.length, edges)) return undefined;
    return { type: 'network', degrees: [...degrees], edges };
}

function genNetworks(rng, diff, allowedOps) {
    const OPS = ['euler', 'degree-sum', 'euler-trail'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'euler') {
        // V + F - E = 2 for a connected planar graph. A simple connected planar
        // graph with V >= 3 has V - 1 <= E <= 3V - 6 (K5 has 10 edges and is not
        // planar), so every drawn (V, E) pair must sit inside that band.
        const V = ri(rng, 4, diff === 'Easy' ? 7 : 10);
        const eLo = V - 1 + (diff === 'Easy' ? 1 : 2);
        const eHi = Math.min(V + (diff === 'Hard' ? 8 : 5), 3 * V - 6);
        const E = ri(rng, eLo, eHi);
        const F = 2 - V + E;
        // Hard rearranges the formula (find V or E); Easy and Medium find F.
        const ask = diff === 'Hard' ? rc(rng, ['V', 'E']) : 'F';
        // Each ask has several wordings (numbers stay in the same order, so the
        // clue still reads as V/E, E/F or V/F for each ask).
        if (ask === 'V') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${E}$ edges and $${F}$ faces. Use Euler's formula to find the number of {{concept:vertices}}.`,
                    `A connected planar network has $${E}$ edges and $${F}$ faces. Find the number of {{concept:vertices}}.`,
                    `For a connected planar graph with $${E}$ edges and $${F}$ faces, use Euler's formula to calculate the number of {{concept:vertices}}.`,
                    `A road map is drawn as a connected planar graph with $${E}$ edges and $${F}$ faces, counting the outside region. Find the number of {{concept:vertices}}.`,
                ]),
                answer: String(V), answerDisplay: `$${V}$`,
                worked: `$V = 2 - F + E = 2 - ${F} + ${E} = ${V}$` };
        }
        if (ask === 'E') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${V}$ vertices and $${F}$ faces. Use Euler's formula to find the number of {{concept:edges}}.`,
                    `A connected planar network has $${V}$ vertices and $${F}$ faces. Find the number of {{concept:edges}}.`,
                    `For a connected planar graph with $${V}$ vertices and $${F}$ faces, calculate the number of {{concept:edges}}.`,
                    `A connected planar graph has $${V}$ vertices and divides the plane into $${F}$ faces, counting the outside region. Find the number of {{concept:edges}}.`,
                ]),
                answer: String(E), answerDisplay: `$${E}$`,
                worked: `$E = V + F - 2 = ${V} + ${F} - 2 = ${E}$` };
        }
        return { clue: rc(rng, [
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Use Euler's formula $V + F - E = 2$ to find the number of {{concept:faces}}.`,
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}} it has.`,
                `Euler's formula links the vertices, faces and edges of a connected planar graph. A graph has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}}.`,
                `For a connected planar graph with $${V}$ vertices and $${E}$ edges, use $V + F - E = 2$ to find the number of {{concept:faces}}.`,
                `A planar graph is connected and has $${V}$ vertices and $${E}$ edges. Calculate the number of {{concept:faces}}.`,
                `A connected planar network has $${V}$ vertices and $${E}$ edges. Calculate how many {{concept:faces}} it has.`,
                `A connected planar graph with $${V}$ vertices and $${E}$ edges has how many {{concept:faces}}? Use Euler's formula.`,
            ]),
            answer: String(F), answerDisplay: `$${F}$`,
            worked: `$F = 2 - V + E = 2 - ${V} + ${E} = ${F}$` };
    }

    if (op === 'degree-sum') {
        // sum of degrees = 2 × edges (handshaking lemma)
        const n = diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 6;
        const degrees = Array.from({ length: n }, () => ri(rng, 1, 5));
        let sum = degrees.reduce((a, b) => a + b, 0);
        if (sum % 2 !== 0) { degrees[0] += 1; sum += 1; }   // even sum ⇒ whole edges
        // Easy gives the edge count directly (3-16 gives 14 distinct questions).
        const E = diff === 'Easy' ? ri(rng, 3, 16) : sum / 2;
        if (diff === 'Easy') {
            return { clue: rc(rng, [
                    `A network has $${E}$ edges. What is the {{concept:sum of the degrees}} of all its vertices?`,
                    `A network has $${E}$ edges. Find the {{concept:sum of the degrees}} of all its vertices.`,
                    `A network contains $${E}$ edges. What is the {{concept:sum of the degrees}} of its vertices?`,
                    `Each edge joins two vertices. A network has $${E}$ edges. What is the {{concept:sum of the degrees}} of all its vertices?`,
                    `Every edge contributes to two vertex degrees. A network has $${E}$ edges. Find the {{concept:sum of the degrees}} of its vertices.`,
                    `A network has $${E}$ edges. Add up the degree of every vertex. What is the {{concept:sum of the degrees}}?`,
                ]),
                answer: String(2 * E), answerDisplay: `$${2 * E}$`,
                worked: `Sum of degrees $= 2 \\times \\text{edges} = 2 \\times ${E} = ${2 * E}$` };
        }
        // The degree list is always written out (it is the data), so each question's
        // text is unique; the drawn network is a bonus when one can be realised.
        const dgm = _networkDiagram(degrees);
        const degList = degrees.join(', ');
        const clue = dgm
            ? rc(rng, [
                `The network drawn below has vertices with degrees $${degList}$. How many {{concept:edges}} does it have?`,
                `The network drawn below has vertex degrees $${degList}$. Find the number of {{concept:edges}}.`,
                `A network is drawn below. Its vertices have degrees $${degList}$. How many {{concept:edges}} does the network have?`,
                `Look at the network drawn below, whose vertex degrees are listed as $${degList}$. How many {{concept:edges}} does it have?`,
            ])
            : rc(rng, [
                `The vertices of a network have degrees $${degList}$. How many {{concept:edges}} does the network have?`,
                `A network has vertices of degrees $${degList}$. How many {{concept:edges}} does it have?`,
                `A network has vertex degrees $${degList}$. Find the number of {{concept:edges}}.`,
                `A network with degrees $${degList}$ has how many {{concept:edges}}?`,
            ]);
        return { clue, answer: String(E), answerDisplay: `$${E}$`,
            worked: `Edges $= \\tfrac{1}{2}\\sum\\deg = \\tfrac{1}{2}(${sum}) = ${E}$`, diagram: dgm };
    }

    if (diff === 'Hard') {
        // Hard is a different question from Medium's classification: how many edges
        // must be added so every vertex has even degree (an Eulerian circuit). Each
        // added edge fixes two odd vertices, so the answer is (odd vertices) / 2.
        const nH = ri(rng, 4, 6);
        const oddH = rc(rng, [2, 4]);
        const degH = [];
        for (let i = 0; i < nH; i++) degH.push(i < oddH ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
        for (let i = degH.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degH[i], degH[j]] = [degH[j], degH[i]]; }
        const addH = oddH / 2;
        const dgmH = _networkDiagram(degH);
        const listH = degH.join(', ');
        const clueH = dgmH
            ? rc(rng, [
                `The connected network drawn below has vertices of degree $${listH}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian circuit}}?`,
                `Look at the network drawn below, whose vertices have degrees $${listH}$. Find the fewest new edges needed to make every vertex even, so that an {{concept:Eulerian circuit}} exists.`,
            ])
            : rc(rng, [
                `A connected network has vertices of degree $${listH}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian circuit}}?`,
                `A connected network has vertices of degree $${listH}$. Find the fewest new edges needed to make every vertex even, so that an {{concept:Eulerian circuit}} exists.`,
            ]);
        return { clue: clueH, answer: String(addH), answerDisplay: `$${addH}$`,
            worked: `$${oddH}$ odd-degree vertices; each new edge joins two of them, so $\\tfrac{${oddH}}{2} = ${addH}$ edge${addH === 1 ? '' : 's'} must be added.`,
            diagram: dgmH };
    }

    // euler-trail: classify by the count of odd-degree vertices (Easy and Medium)
    const n = diff === 'Easy' ? 4 : ri(rng, 4, 6);
    const kind = rc(rng, ['circuit', 'trail', 'neither']);
    // build a degree list with the required number of odd-degree vertices
    const oddCount = kind === 'circuit' ? 0 : kind === 'trail' ? 2 : 4;
    const degrees = [];
    for (let i = 0; i < n; i++) degrees.push(i < oddCount ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
    // shuffle
    for (let i = degrees.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degrees[i], degrees[j]] = [degrees[j], degrees[i]]; }
    const odd = degrees.filter(d => d % 2 === 1).length;
    const ans = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
    // The degree list is always written out so each question's text is unique.
    const dgm = _networkDiagram(degrees);
    const degList = degrees.join(', ');
    const clue = dgm
        ? rc(rng, [
            `For the connected network drawn below, with vertices of degree $${degList}$, does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `The connected network drawn below has vertices of degree $${degList}$. Does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `Look at the connected network drawn below, whose vertices have degree $${degList}$. Is it an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `A connected network is drawn below, with vertices of degree $${degList}$. Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.`,
        ])
        : rc(rng, [
            `A connected network has vertices of degree $${degList}$. Does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `A connected network has vertices of degree $${degList}$. Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.`,
            `Consider a connected network with vertices of degree $${degList}$. Is it an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `For a connected network with vertices of degree $${degList}$, does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
        ]);
    return { clue, answer: ans, answerDisplay: ans,
        worked: `It has $${odd}$ odd-degree vertices ⇒ ${odd === 0 ? '0 odd ⇒ Eulerian circuit' : odd === 2 ? '2 odd ⇒ Eulerian trail' : 'more than 2 odd ⇒ neither'}.`,
        diagram: dgm };
}

// ---- Polynomials: degree, remainder theorem, factor theorem ----
function genPolynomials(rng, diff, allowedOps) {
    const OPS = ['degree', 'remainder', 'factor-theorem'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    // Clean term: drops zero terms and "1" coefficients on x-powers.
    const _term = (coef, suffix) => {
        if (coef === 0) return '';
        const sign = coef < 0 ? ' - ' : ' + ';
        const mag = Math.abs(coef);
        const num = (suffix && mag === 1) ? '' : mag;
        return `${sign}${num}${suffix}`;
    };
    const _poly = (a, b, c, d) => `${a === 1 ? '' : a === -1 ? '-' : a}x^3${_term(b, 'x^2')}${_term(c, 'x')}${_term(d, '')}`;
    // Easy and Hard have their own templates; Medium (the standard cubic
    // skill, below) keeps the original wording.
    // Expanded polynomial from coefficients, highest power first: [c_n, …, c_0].
    const _polyOf = (cs) => {
        const n = cs.length - 1;
        let s = '';
        cs.forEach((c, i) => {
            if (c === 0) return;
            const pw = n - i, mag = Math.abs(c);
            const body = pw === 0 ? `${mag}` : `${mag === 1 ? '' : mag}x${pw === 1 ? '' : `^${pw}`}`;
            s = s === '' ? (c < 0 ? `-${body}` : body) : `${s}${c < 0 ? ' - ' : ' + '}${body}`;
        });
        return s || '0';
    };
    const _at = (cs, x) => cs.reduce((acc, c) => acc * x + c, 0);
    const _nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const _sg = (v) => (v < 0 ? '-' : '+');
    const _co = (v) => (Math.abs(v) === 1 ? '' : `${Math.abs(v)}`);
    const _div = (r) => (r < 0 ? `(x + ${-r})` : `(x - ${r})`);   // divisor / factor for root r
    const _root = () => rc(rng, [-2, -1, 1, 2]);

    if (diff === 'Easy' && op === 'degree') {
        // Expanded quadratic or cubic with small coefficients: read off one feature.
        const n = rc(rng, [2, 3]);
        const cs = [ri(rng, 1, 3)];
        for (let i = 0; i < n; i++) cs.push(ri(rng, -5, 5));
        const pTxt = _polyOf(cs);
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? n : ask === 'leading coefficient' ? cs[0] : cs[cs.length - 1];
        const clue = rc(rng, {
            'degree': [
                `For $P(x) = ${pTxt}$, state the {{concept:degree}} of the polynomial.`,
                `Write down the {{concept:degree}} of $P(x) = ${pTxt}$.`,
            ],
            'leading coefficient': [
                `For $P(x) = ${pTxt}$, state the {{concept:leading coefficient}}.`,
                `Write down the {{concept:leading coefficient}} of $P(x) = ${pTxt}$.`,
            ],
            'constant term': [
                `For $P(x) = ${pTxt}$, state the {{concept:constant term}}.`,
                `Write down the {{concept:constant term}} of $P(x) = ${pTxt}$.`,
            ],
        }[ask]);
        const worked = ask === 'degree' ? `The highest power of $x$ is $x^{${n}}$, so the degree is $${n}$.`
            : ask === 'leading coefficient' ? `The coefficient of $x^{${n}}$ is $${cs[0]}$.`
            : `The term with no $x$ is $${cs[cs.length - 1]}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, noWorking: true, worked };
    }

    if (diff === 'Hard' && op === 'degree') {
        const kind = rc(rng, ['lc', 'const', 'pq-deg', 'pq-lc']);
        if (kind === 'lc' || kind === 'const') {
            // Expand (mx + n)(px² + q): the leading coefficient is m·p, the constant term n·q.
            const m = _nz(-3, 3), p = _nz(-3, 3), n = _nz(-6, 6), q = _nz(-6, 6);
            const lin = _polyOf([m, n]), quad = _polyOf([p, 0, q]);
            const isLc = kind === 'lc';
            const ans = isLc ? m * p : n * q;
            const clue = isLc
                ? rc(rng, [
                    `Expand $(${lin})(${quad})$. State the {{concept:leading coefficient}} of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the {{concept:leading coefficient}}?`,
                ])
                : rc(rng, [
                    `Expand $(${lin})(${quad})$. State the {{concept:constant term}} of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the {{concept:constant term}}?`,
                ]);
            const worked = isLc ? `Leading coefficient $= ${m} \\times ${p} = ${ans}$.`
                : `Constant term $= ${n} \\times ${q} = ${ans}$.`;
            return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
        }
        // Two given polynomials: deg(PQ) = deg P + deg Q, lc(PQ) = lc(P) × lc(Q).
        const isDeg = kind === 'pq-deg';
        const dp = rc(rng, [2, 3]), dq = rc(rng, [1, 2]);
        const Pc = [_nz(-3, 3), ...Array.from({ length: dp }, () => ri(rng, -5, 5))];
        const Qc = [_nz(-3, 3), ...Array.from({ length: dq }, () => ri(rng, -5, 5))];
        const pTxt = _polyOf(Pc), qTxt = _polyOf(Qc);
        const ans = isDeg ? dp + dq : Pc[0] * Qc[0];
        const clue = isDeg
            ? rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the {{concept:degree}} of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the {{concept:degree}} of the product $P(x)Q(x)$.`,
            ])
            : rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the {{concept:leading coefficient}} of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the {{concept:leading coefficient}} of $P(x)Q(x)$ without expanding.`,
            ]);
        const worked = isDeg ? `$\\deg(PQ) = \\deg P + \\deg Q = ${dp} + ${dq} = ${ans}$.`
            : `Leading coefficient $= ${Pc[0]} \\times ${Qc[0]} = ${ans}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
    }

    if (diff === 'Easy' && op === 'remainder') {
        // Monic quadratic divided by (x ∓ a) with a small: one substitution.
        const a = _root();
        const cs = [1, ri(rng, -5, 5), ri(rng, -6, 6)];
        const pTxt = _polyOf(cs);
        const rem = _at(cs, a);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `When $P(x) = ${pTxt}$ is divided by $${_div(a)}$, what is the remainder?`,
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$, using the remainder theorem.`,
        ]);
        return { clue, answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${a}) = ${rem}$.` };
    }

    if (diff === 'Hard' && op === 'remainder') {
        if (rng() < 0.5) {
            // Unknown coefficient k of x; the remainder is given, so solve for k.
            const a = _root();
            const b = _nz(-6, 6), d = _nz(-6, 6), K = _nz(-5, 5);
            const Z = a ** 3 + b * a * a + d;      // P(a) without the kx term
            const R = Z + K * a;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 + kx ${_sg(d)} ${Math.abs(d)}`;
            const clue = rc(rng, [
                `The remainder when $P(x) = ${pk}$ is divided by $${_div(a)}$ is $${R}$. Find the value of $k$.`,
                `When $P(x) = ${pk}$ is divided by $${_div(a)}$, the remainder is $${R}$. Find $k$.`,
                `Given that $P(x) = ${pk}$ leaves a remainder of $${R}$ when divided by $${_div(a)}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$${a}k = ${R} - (${Z}) = ${R - Z}$, so $k = ${K}$.` };
        }
        // Divide by (2x - e): P(x) = (2x - e)Q(x) + R, so the remainder is P(e/2) = R.
        const e = rc(rng, [1, -1]);
        const q2 = _nz(-3, 3), q1 = ri(rng, -4, 4), q0 = ri(rng, -4, 4), R = _nz(-5, 5);
        const cs = [2 * q2, 2 * q1 - e * q2, 2 * q0 - e * q1, R - e * q0];
        const div = `(2x ${_sg(-e)} 1)`;
        const pTxt = _polyOf(cs);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
        ]);
        return { clue, answer: String(R), answerDisplay: `$${R}$`,
            worked: `Remainder $= P\\left(\\tfrac{${e}}{2}\\right) = ${R}$.` };
    }

    if (diff === 'Easy' && op === 'factor-theorem') {
        // Monic quadratic: test (x - a) with a small; Yes/No from P(a) = 0.
        const a = _root();
        const b = ri(rng, -4, 4);
        const makeFactor = rng() < 0.5;
        let c = ri(rng, -5, 5);
        if (makeFactor) c = -(a * a + b * a);
        else if (a * a + b * a + c === 0) c += 1;
        const pTxt = _polyOf([1, b, c]);
        const Pa = _at([1, b, c], a);
        const clue = rc(rng, [
            `Test whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer Yes or No.`,
            `Is $${_div(a)}$ a factor of $P(x) = ${pTxt}$? Answer Yes or No.`,
            `Substitute to decide whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer Yes or No.`,
            `Does $${_div(a)}$ divide $P(x) = ${pTxt}$ exactly? Answer Yes or No.`,
        ]);
        const isFactor = Pa === 0;
        return { clue, answer: isFactor ? 'Yes' : 'No', answerDisplay: isFactor ? 'Yes' : 'No',
            worked: isFactor ? `$P(${a}) = 0$, so $${_div(a)}$ is a factor.`
                : `$P(${a}) = ${Pa} \\ne 0$, so $${_div(a)}$ is not a factor.` };
    }

    if (diff === 'Hard' && op === 'factor-theorem') {
        if (rng() < 0.5) {
            // Find k so that (x - a) is a factor: P(a) = Z + k = 0.
            const a = _root();
            const b = _nz(-4, 4), c = _nz(-4, 4);
            const Z = a ** 3 + b * a * a + c * a;
            const K = -Z;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 ${_sg(c)} ${_co(c)}x + k`;
            const clue = rc(rng, [
                `Find the value of $k$ so that $${_div(a)}$ is a factor of $P(x) = ${pk}$.`,
                `For $${_div(a)}$ to be a factor of $P(x) = ${pk}$, find $k$.`,
                `Given that $${_div(a)}$ is a factor of $P(x) = ${pk}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$P(${a}) = ${Z} + k = 0$, so $k = ${K}$.` };
        }
        // Cubic with three distinct non-zero integer roots: find every linear factor.
        const roots = [];
        while (roots.length < 3) { const r = _nz(-3, 3); if (!roots.includes(r)) roots.push(r); }
        roots.sort((x, y) => x - y);
        const [r1, r2, r3] = roots;
        const pTxt = _polyOf([1, -(r1 + r2 + r3), r1 * r2 + r1 * r3 + r2 * r3, -(r1 * r2 * r3)]);
        const ans = roots.map(r => _div(r)).join('');
        const clue = rc(rng, [
            `Find all the linear factors of $P(x) = ${pTxt}$.`,
            `Use the factor theorem to factorise $P(x) = ${pTxt}$ completely.`,
            `Factorise $P(x) = ${pTxt}$ fully into linear factors.`,
        ]);
        return { clue, answer: ans, answerDisplay: `$${ans}$`,
            worked: `$P(${r1}) = P(${r2}) = P(${r3}) = 0$, so $P(x) = ${ans}$.` };
    }

    // P(x) = ax³ + bx² + cx + d
    const a = ri(rng, 1, 4), b = ri(rng, -4, 4), c = ri(rng, -5, 5), d = ri(rng, -6, 6);
    const poly = _poly(a, b, c, d);
    const P = (x) => a * x ** 3 + b * x ** 2 + c * x + d;

    if (op === 'degree') {
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? 3 : ask === 'leading coefficient' ? a : d;
        return { clue: `For the polynomial $P(x) = ${poly}$, state the {{concept:${ask}}}.`,
            answer: String(ans), answerDisplay: `$${ans}$`,
            worked: ask === 'degree' ? `The highest power is $x^3$, so the degree is $3$.`
                : ask === 'leading coefficient' ? `The coefficient of the highest power is $${a}$.`
                : `The constant term is $${d}$.` };
    }

    if (op === 'remainder') {
        const k = ri(rng, -3, 3) || 2;
        const rem = P(k);
        const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
        return { clue: `Find the remainder when $P(x) = ${poly}$ is divided by $${div}$ (use the remainder theorem).`,
            answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${k}) = ${rem}$.` };
    }

    // factor-theorem: is (x-k) a factor?  (x-k) is a factor ⇔ P(k)=0
    const makeFactor = rng() < 0.5;
    let k = ri(rng, -3, 3) || 2, dd = d;
    if (makeFactor) {
        // adjust the constant so that P(k) = 0
        dd = d - P(k);
    }
    const Pk = a * k ** 3 + b * k ** 2 + c * k + dd;
    const poly2 = _poly(a, b, c, dd);
    const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
    return { clue: `Using the factor theorem, is $${div}$ a factor of $P(x) = ${poly2}$? Answer Yes or No.`,
        answer: Pk === 0 ? 'Yes' : 'No', answerDisplay: Pk === 0 ? 'Yes' : 'No',
        worked: Pk === 0
            ? `$P(${k}) = 0$, so $${div}$ is a factor.`
            : `$P(${k}) = ${Pk} \\ne 0$, so $${div}$ is not a factor.` };
}

// ---- Logarithms: evaluate, log laws, solve equations ----
// ---- Exponential equations using logs (MA5-LOG-P-01) ----
// Easy: isolate the power, then write x as a logarithm with an exact value.
// Medium: b^x = N, x to 1 d.p. (N is not a power of b). Hard: a·b^x = c, x to 2 d.p.
// (2^x = 10 is always possible). Rounded answers keep their trailing zeros.
function _genExpLogs(rng, diff) {
    if (diff === 'Easy') {
        const b = rc(rng, [2, 3, 5]), x = ri(rng, 2, 4), a = rc(rng, [2, 3, 4, 5]), k = ri(rng, 1, 9);
        const N = a * b ** x + k;
        return { clue: rc(rng, [
            `Solve for $x$: $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Find $x$ if $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Solve $${a}\\times ${b}^{x} + ${k} = ${N}$, writing $x$ as a logarithm where needed.`,
            `Find the exact value of $x$ if $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Determine $x$, given that $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Solve $${a}\\times ${b}^{x} + ${k} = ${N}$ exactly, using logarithms.`,
        ]),
            answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `$${a}\\times ${b}^{x} = ${N - k}$, so $${b}^{x} = ${b ** x}$ and $x = \\log_{${b}}(${b ** x}) = ${x}$` };
    }
    if (diff === 'Medium') {
        for (;;) {
            const b = rc(rng, [2, 3, 5]), N = ri(rng, 3, 80);
            let p = 1; while (p < N) p *= b;
            if (p === N) continue;                       // a power of b is an integer answer: Easy's job
            const x = Math.log(N) / Math.log(b), s = x * 10;
            if (Math.abs(s - Math.floor(s) - 0.5) < 0.01) continue;   // avoid a rounding tie
            return { clue: rc(rng, [
                `Solve $${b}^{x} = ${N}$, giving $x$ to 1 decimal place.`,
                `Find $x$ if $${b}^{x} = ${N}$. Give your answer to 1 d.p.`,
                `Solve for $x$: $${b}^{x} = ${N}$. Round your answer to 1 decimal place.`,
                `Determine $x$, given $${b}^{x} = ${N}$, to 1 d.p.`,
                `Solve $${b}^{x} = ${N}$, correct to 1 decimal place.`,
                `Find the value of $x$ when $${b}^{x} = ${N}$, rounded to 1 decimal place.`,
            ]),
                answer: fixedHU(x, 1), answerDisplay: `$x = ${fixedHU(x, 1)}$`,
                worked: `$x = \\dfrac{\\log ${N}}{\\log ${b}} = ${fixedHU(x, 1)}$ (1 d.p.)` };
        }
    }
    // Hard: a·b^x = c with a non-integer answer to 2 d.p.
    for (;;) {
        const literal = rng() < 0.25;                    // 2^x = 10 on a quarter of the draws
        const a = literal ? 1 : rc(rng, [1, 2, 3, 5]), b = literal ? 2 : rc(rng, [2, 3, 5, 10]);
        const c = literal ? 10 : ri(rng, 2, 90);
        const x = Math.log(c / a) / Math.log(b);
        const isInt = Math.abs(x - Math.round(x)) < 1e-9;
        const s = x * 100;
        if (isInt || Math.abs(s - Math.floor(s) - 0.5) < 0.01) continue;
        const lhs = a === 1 ? `${b}^{x}` : `${a}\\times ${b}^{x}`;
        return { clue: rc(rng, [
            `Solve $${lhs} = ${c}$ for $x$, giving your answer to 2 decimal places.`,
            `Find $x$ if $${lhs} = ${c}$. Give $x$ correct to 2 d.p.`,
            `Solve $${lhs} = ${c}$, rounding $x$ to 2 decimal places.`,
        ]),
            answer: fixedHU(x, 2), answerDisplay: `$x = ${fixedHU(x, 2)}$`,
            worked: a === 1
                ? `$${b}^{x} = ${c}$, so $x = \\dfrac{\\log ${c}}{\\log ${b}} = ${fixedHU(x, 2)}$ (2 d.p.)`
                : `$${b}^{x} = \\dfrac{${c}}{${a}}$, so $x = \\dfrac{\\log\\left(\\frac{${c}}{${a}}\\right)}{\\log ${b}} = ${fixedHU(x, 2)}$ (2 d.p.)` };
    }
}

function genLogarithms(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'laws', 'solve', 'exp-equations-logs'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'exp-equations-logs') return _genExpLogs(rng, diff);

    if (op === 'evaluate') {
        // Easy: nine bases x powers 2..4 x seven wordings = 189 questions (bases 2..10).
        const base = diff === 'Easy' ? rc(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]) : rc(rng, [2, 3, 5, 10]);
        const ev = rc(rng, ['Evaluate', 'Find the value of', 'Calculate', 'Determine']);
        if (diff === 'Hard') {
            // log_b(b^m) + log_c(c^-n)  → m - n
            const c2 = rc(rng, [2, 3, 5].filter(x => x !== base));
            const m = ri(rng, 2, 4), n = ri(rng, 1, 3);
            const X2 = `\\log_{${base}}(${base ** m}) + \\log_{${c2}}\\left(\\frac{1}{${c2 ** n}}\\right)`;
            return { clue: rc(rng, [`${ev} $${X2}$.`, `Work out $${X2}$.`, `What is the value of $${X2}$?`]),
                answer: String(m - n), answerDisplay: `$${m - n}$`,
                worked: `$\\log_{${base}}(${base ** m}) = ${m}$ and $\\log_{${c2}}(${c2}^{-${n}}) = -${n}$, sum $= ${m - n}$.` };
        }
        const m = ri(rng, 2, diff === 'Easy' ? 4 : 6);
        const neg = diff !== 'Easy' && rng() < 0.4;
        if (neg) {
            return { clue: `${ev} $\\log_{${base}}\\left(\\frac{1}{${base ** m}}\\right)$.`,
                answer: String(-m), answerDisplay: `$${-m}$`,
                worked: `$\\frac{1}{${base ** m}} = ${base}^{-${m}}$, so the value is $-${m}$.` };
        }
        const X1 = `\\log_{${base}}(${base ** m})`;
        return { clue: rc(rng, [`${ev} $${X1}$.`, `What is $${X1}$?`, `Write down the value of $${X1}$.`, `Work out $${X1}$.`,
                `State the value of $${X1}$.`, `Find $${X1}$.`, `Evaluate $${X1}$ without a calculator.`]),
            answer: String(m), answerDisplay: `$${m}$`,
            worked: `$${base}^{${m}} = ${base ** m}$, so $\\log_{${base}}(${base ** m}) = ${m}$.` };
    }

    if (op === 'laws' && diff === 'Easy') {
        // one direct step: the sum law with small powers of the base
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 2), j = ri(rng, 1, 2);
        const Ep = `\\log_{${base}}(${base ** i}) + \\log_{${base}}(${base ** j})`;
        return { clue: rc(rng, [`Evaluate $${Ep}$ using the log laws.`, `Use the log laws to evaluate $${Ep}$.`, `Find the value of $${Ep}$ using the log laws.`, `Simplify $${Ep}$ and evaluate.`,
                `Combine $${Ep}$ into one logarithm, then evaluate it.`, `Use the addition law to find the value of $${Ep}$.`]),
            answer: String(i + j), answerDisplay: `$${i + j}$`,
            worked: `$\\log_{${base}}(${base ** i} \\times ${base ** j}) = \\log_{${base}}(${base ** (i + j)}) = ${i + j}$.` };
    }
    if (op === 'laws' && diff === 'Hard') {
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 3), j = ri(rng, 1, 3);
        if (rng() < 0.5) {
            // power law first: c·log_b(b^i) = c·i, then the sum law
            const c = rc(rng, [2, 3]);
            const Hp = `${c}\\log_{${base}}(${base ** i}) + \\log_{${base}}(${base ** j})`;
            return { clue: rc(rng, [`Evaluate $${Hp}$.`, `Use the log laws to evaluate $${Hp}$.`, `Simplify and evaluate $${Hp}$.`, `Find the value of $${Hp}$.`]),
                answer: String(c * i + j), answerDisplay: `$${c * i + j}$`,
                worked: `$${c}\\log_{${base}}(${base ** i}) = ${c}\\log_{${base}}(${base}^{${i}}) = ${c * i}$, and $\\log_{${base}}(${base ** j}) = ${j}$, so the total is $${c * i + j}$.` };
        }
        // unknown in a different place: solve for the argument of the second log
        const Hu = `\\log_{${base}}(${base ** i}) + \\log_{${base}}(x) = ${i + j}`;
        return { clue: rc(rng, [`Solve for $x$: $${Hu}$.`, `Find $x$ if $${Hu}$.`, `Given $${Hu}$, find the value of $x$.`]),
            answer: String(base ** j), answerDisplay: `$x = ${base ** j}$`,
            worked: `$${i} + \\log_{${base}}(x) = ${i + j}$, so $\\log_{${base}}(x) = ${j}$ and $x = ${base}^{${j}} = ${base ** j}$.` };
    }
    if (op === 'laws') {
        // log_b(m) + log_b(n) = log_b(mn); choose so the product is a power of b → integer
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 3), j = ri(rng, 1, 3);
        const m = base ** i, n = base ** j;
        if (rng() < 0.5) {
            const Ep = `\\log_{${base}}(${m}) + \\log_{${base}}(${n})`;
            return { clue: rc(rng, [`Evaluate $${Ep}$ using the log laws.`, `Use the log laws to evaluate $${Ep}$.`, `Find the value of $${Ep}$ using the log laws.`, `Simplify $${Ep}$ and evaluate.`]),
                answer: String(i + j), answerDisplay: `$${i + j}$`,
                worked: `$\\log_{${base}}(${m} \\times ${n}) = \\log_{${base}}(${m * n}) = ${i + j}$.` };
        }
        const bigger = Math.max(i, j), smaller = Math.min(i, j);
        const Em = `\\log_{${base}}(${base ** bigger}) - \\log_{${base}}(${base ** smaller})`;
        return { clue: rc(rng, [`Evaluate $${Em}$ using the log laws.`, `Use the log laws to evaluate $${Em}$.`, `Find the value of $${Em}$ using the log laws.`, `Simplify $${Em}$ and evaluate.`]),
            answer: String(bigger - smaller), answerDisplay: `$${bigger - smaller}$`,
            worked: `$\\log_{${base}}\\left(\\frac{${base ** bigger}}{${base ** smaller}}\\right) = \\log_{${base}}(${base ** (bigger - smaller)}) = ${bigger - smaller}$.` };
    }

    // solve
    const base = rc(rng, [2, 3, 5]);
    if (diff === 'Hard') {
        // log_b(x) + log_b(x - k) = c  →  x(x - k) = b^c, so x and y = x - k are a factor pair of b^c with x > y ≥ 1
        const pool = [];
        for (const b of [2, 3, 5]) for (const c of [2, 3]) {
            const T = b ** c;
            for (let y = 1; y * y < T; y++) if (T % y === 0 && T / y - y <= 30) pool.push({ b, c, T, root: T / y, k: T / y - y });
        }
        const { b, c, T, root, k } = rc(rng, pool);
        const lhs = `\\log_{${b}}(x) + \\log_{${b}}(x - ${k}) = ${c}`;
        return { clue: rc(rng, [`Solve for $x$: $${lhs}$.`, `Solve $${lhs}$ for $x$.`, `Find $x$ if $${lhs}$.`, `Solve for $x$ given that $${lhs}$.`,
                `Find the value of $x$ if $${lhs}$.`, `Determine $x$, given $${lhs}$.`]),
            answer: String(root), answerDisplay: `$x = ${root}$`,
            worked: `$x(x - ${k}) = ${b}^{${c}} = ${T} \\Rightarrow x = ${root}$ (reject the negative root).` };
    }
    if (diff === 'Easy') {
        // exponential equation with a whole-number solution: b^x = b^k
        const x = ri(rng, 2, 5);
        return { clue: rc(rng, [`Solve for $x$: $${base}^x = ${base ** x}$.`, `Find $x$ if $${base}^x = ${base ** x}$.`, `Solve $${base}^x = ${base ** x}$ for $x$.`,
                `Solve the equation $${base}^x = ${base ** x}$.`, `Find the value of $x$ when $${base}^x = ${base ** x}$.`, `Determine $x$, given that $${base}^x = ${base ** x}$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `$${base}^x = ${base}^{${x}} \\Rightarrow x = ${x}$.` };
    }
    // Medium: a logarithm with a linear argument, log_b(ax + c) = n → write as an exponential first
    const a = rc(rng, [1, 2, 3]), x0 = ri(rng, 1, 6), n = rc(rng, [2, 3]);
    const N = base ** n, c = N - a * x0;
    if (c === 0) return genLogarithms(rng, diff, allowedOps);
    const arg = `${a === 1 ? '' : a}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
    return { clue: rc(rng, [`Solve for $x$: $\\log_{${base}}(${arg}) = ${n}$.`, `Find $x$ if $\\log_{${base}}(${arg}) = ${n}$.`, `Solve $\\log_{${base}}(${arg}) = ${n}$ for $x$.`,
            `Solve the equation $\\log_{${base}}(${arg}) = ${n}$.`, `Find the value of $x$ when $\\log_{${base}}(${arg}) = ${n}$.`, `Determine $x$, given that $\\log_{${base}}(${arg}) = ${n}$.`]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        worked: a === 1
            ? `$${arg} = ${base}^{${n}} = ${N}$, so $x = ${x0}$.`
            : `$${arg} = ${base}^{${n}} = ${N}$, so ${a === 1 ? '' : `$${a}x = ${N - c}$, so `}$x = ${x0}$.` };
}

// ---- Functions: notation, domain/range, circles, hyperbolas ----
// ---- Inverse & composite functions (MA5-FNC-P-01), linear f and g ----
// Easy: the inverse of one step, x + b or a·x (f⁻¹ undoes it). Medium: the inverse f⁻¹(x) of
// f(x) = ax + b, or f(g(k)) for a number k (two substitutions). Hard: f(g(x)) as a linear
// expression, or solve f(g(x)) = k for x.
function _genInverseComposite(rng, diff) {
    const sg = (k) => (k < 0 ? `- ${-k}` : `+ ${k}`);
    const nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const lin = (a, b) => polyStr([[a, 'x'], [b, '']]);
    if (diff === 'Easy') {
        const shift = rng() < 0.5, b = nz(-9, 9), a = ri(rng, 2, 9);
        const F = shift ? `x ${sg(b)}` : `${a}x`;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `Let $f(x) = ${F}$. Find the inverse function $f^{-1}(x)$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
            `Find the inverse of $f(x) = ${F}$.`,
        ]),
            answer: shift ? `x ${sg(-b)}` : `x/${a}`,
            answerDisplay: shift ? `$f^{-1}(x) = x ${sg(-b)}$` : `$f^{-1}(x) = \\dfrac{x}{${a}}$`,
            worked: shift ? `Let $y = x ${sg(b)}$, so $x = y ${sg(-b)}$, giving $f^{-1}(x) = x ${sg(-b)}$`
                          : `Let $y = ${a}x$, so $x = \\dfrac{y}{${a}}$, giving $f^{-1}(x) = \\dfrac{x}{${a}}$` };
    }
    if (diff === 'Medium' && rng() < 0.5) {
        const a = ri(rng, 1, 4), b = nz(-5, 5), c = ri(rng, 1, 4), d = nz(-5, 5), k = ri(rng, -3, 3);
        const F = lin(a, b), G = lin(c, d), gk = c * k + d, val = a * gk + b;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(${k}))$.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, evaluate $f(g(${k}))$.`,
            `Let $f(x) = ${F}$ and $g(x) = ${G}$. Find $f(g(${k}))$.`,
        ]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${gk}$, so $f(${gk}) = ${a}\\times(${gk}) ${sg(b)} = ${val}$` };
    }
    if (diff === 'Medium') {
        const a = rc(rng, [2, 3, 4, 5, 6]), b = nz(-9, 9), F = lin(a, b);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find the inverse function $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
        ]),
            answer: `(x ${sg(-b)})/${a}`, answerDisplay: `$f^{-1}(x) = \\dfrac{x ${sg(-b)}}{${a}}$`,
            worked: `Let $y = ${F}$. Swap to $x = ${a}y ${sg(b)}$, so $y = \\dfrac{x ${sg(-b)}}{${a}}$` };
    }
    const a = ri(rng, 1, 4), b = nz(-6, 6), c = ri(rng, 1, 4), d = nz(-6, 6);
    const F = lin(a, b), G = lin(c, d), K = a * d + b;
    if (rng() < 0.5) {
        const ans = polyStr([[a * c, 'x'], [K, '']]);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(x))$ in simplest form.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, write $f(g(x))$ as a linear expression.`,
            `Simplify $f(g(x))$ when $f(x) = ${F}$ and $g(x) = ${G}$.`,
        ]),
            answer: ans, answerDisplay: `$${ans}$`,
            worked: `$f(g(x)) = ${a}(${G}) ${sg(b)} = ${ans}$` };
    }
    // solve f(g(x)) = k for an integer x
    const x0 = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), kk = a * (c * x0 + d) + b;
    return { clue: rc(rng, [
        `If $f(x) = ${F}$ and $g(x) = ${G}$, solve $f(g(x)) = ${kk}$.`,
        `Given $f(x) = ${F}$ and $g(x) = ${G}$, find $x$ if $f(g(x)) = ${kk}$.`,
    ]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        // A zero constant is left out ("8x = -16", not "8x + 0 = -16").
        worked: `$${a * c}x${K === 0 ? '' : ` ${sg(K)}`} = ${kk}$, so ${a * c === 1 || K === 0 ? '' : `$${a * c}x = ${kk - K}$, so `}$x = ${x0}$` };
}

function genFunctions(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'inverse-composite', 'domain-range', 'circle', 'hyperbola'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    // A zero shift is no term at all: "x", never "x + 0".
    const sgn = (k) => k === 0 ? '' : k < 0 ? `- ${-k}` : `+ ${k}`;
    if (op === 'inverse-composite') return _genInverseComposite(rng, diff);

    if (op === 'evaluate' && diff === 'Easy') {
        // one direct step: substitute into a linear rule
        const a = ri(rng, 1, 4), b = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), k = ri(rng, -3, 3);
        const val = a * k + b, L = polyStr([[a, 'x'], [b, '']]);
        return { clue: rc(rng, [`If $f(x) = ${L}$, evaluate $f(${k})$.`, `Given $f(x) = ${L}$, find $f(${k})$.`,
                `Let $f(x) = ${L}$. Evaluate $f(${k})$.`, `Find $f(${k})$ when $f(x) = ${L}$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${a}(${k}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${val}$.` };
    }
    if (op === 'evaluate' && diff === 'Hard') {
        // composition f(g(k)) with g(x) = x²: square k, then substitute the result into a
        // quadratic f (a different skill from evaluating one quadratic at k)
        const a = rc(rng, [1, 2]), b = ri(rng, -3, 3), c = ri(rng, -3, 3), k = rc(rng, [-3, -2, -1, 1, 2, 3]);
        const Lf = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]), G = k * k;
        const val = a * G * G + b * G + c;
        return { clue: rc(rng, [`If $f(x) = ${Lf}$ and $g(x) = x^2$, evaluate $f(g(${k}))$.`, `Given $f(x) = ${Lf}$ and $g(x) = x^2$, find $f(g(${k}))$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${G}$, so $f(${G}) = ${a}(${G})^2${b === 0 ? '' : ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${G})`}${c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}`} = ${val}$.` };
    }
    if (op === 'evaluate') {
        const a = ri(rng, 1, 3), b = ri(rng, -4, 4), c = ri(rng, -5, 5);
        const k = ri(rng, -3, 3);
        const val = a * k * k + b * k + c;
        return { clue: `If $f(x) = ${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])}$, evaluate $f(${k})$.`,
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${polyStr([[a, `(${k})^2`], [b, `(${k})`], [c, '']])} = ${val}$.` };
    }

    if (op === 'domain-range' && diff === 'Easy') {
        // one direct step: the denominator cannot be zero. h = ±1..15 (30 values) x eight
        // wordings = 240 questions. (Range and root forms would clash with the Hard shapes.)
        const h = ri(rng, 1, 15) * (rng() < 0.5 ? -1 : 1);
        return { clue: rc(rng, [`State the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Write the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Give the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `State the set of allowed $x$-values for $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Determine the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Identify the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.` };
    }
    if (op === 'domain-range' && diff === 'Hard') {
        // an extra step: a vertical shift changes the range, or a root or a root in a
        // denominator restricts the domain
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), A = ri(rng, 1, 4);
        const sel = ri(rng, 0, 3);
        if (sel === 0) return { clue: `State the {{concept:range}} of $f(x) = \\dfrac{${A}}{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≠${k}`, answerDisplay: `$y \\ne ${k}$`,
            worked: `The horizontal asymptote is $y = ${k}$ and the graph never reaches it, so $y \\ne ${k}$.` };
        if (sel === 1) return { clue: `State the {{concept:range}} of $f(x) = \\sqrt{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≥${k}`, answerDisplay: `$y \\ge ${k}$`,
            worked: `The root is never negative, so the least value is $${k}$ (at $x = ${h}$): $y \\ge ${k}$.` };
        if (sel === 2) return { clue: `State the {{concept:domain}} of $f(x) = \\sqrt{x ${sgn(-h)}}$.`,
            answer: `x≥${h}`, answerDisplay: `$x \\ge ${h}$`,
            worked: `The expression under the root must be non-negative: $x ${sgn(-h)} \\ge 0$, so $x \\ge ${h}$.` };
        return { clue: `State the {{concept:domain}} of $f(x) = \\dfrac{1}{\\sqrt{x ${sgn(-h)}}}$.`,
            answer: `x>${h}`, answerDisplay: `$x > ${h}$`,
            worked: `The root is in the denominator, so it must be positive: $x ${sgn(-h)} > 0$, so $x > ${h}$.` };
    }
    if (op === 'domain-range') {
        const a = ri(rng, 2, 6);
        if (rng() < 0.5) {
            // y = √(a² − x²): domain −a ≤ x ≤ a, range 0 ≤ y ≤ a
            const wantRange = rng() < 0.5;
            const lead = wantRange
                ? rc(rng, ['State the {{concept:data range}} of', 'What is the {{concept:data range}} of', 'Find the {{concept:data range}} of'])
                : rc(rng, ['State the {{concept:domain}} of', 'What is the {{concept:domain}} of', 'Find the {{concept:domain}} of']);
            return { clue: `${lead} $f(x) = \\sqrt{${a * a} - x^2}$${lead.startsWith('What') ? '?' : '.'}`,
                answer: wantRange ? `0<=y<=${a}` : `-${a}<=x<=${a}`,
                answerDisplay: wantRange ? `$0 \\le y \\le ${a}$` : `$-${a} \\le x \\le ${a}$`,
                worked: wantRange ? `The semicircle reaches from $0$ up to $${a}$.` : `Need $${a * a} - x^2 \\ge 0 \\Rightarrow -${a} \\le x \\le ${a}$.`,
                diagram: { type: 'semicircle', a } };
        }
        // y = 1/(x − h): domain x ≠ h, range y ≠ 0
        const h = ri(rng, -4, 4);
        return { clue: rc(rng, [`State the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the {{concept:domain}} of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.`,
            diagram: { type: 'hyperbola', a: 1, h, k: 0 } };
    }

    if (op === 'circle' && diff === 'Easy') {
        // one direct step: read the centre, or take the root of r², from (x−h)²+(y−k)²=r²
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), r = ri(rng, 2, 6);
        const eq = `(x ${sgn(-h)})^2 + (y ${sgn(-k)})^2 = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: rc(rng, [`State the {{concept:centre}} of the circle $${eq}$.`, `Write down the centre of the circle $${eq}$.`]),
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `The equation is $(x - h)^2 + (y - k)^2 = r^2$, so the centre is $(${h}, ${k})$.` };
        }
        return { clue: rc(rng, [`Find the {{concept:radius}} of the circle $${eq}$.`, `What is the radius of the circle $${eq}$?`]),
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `$r^2 = ${r * r}$, so $r = \\sqrt{${r * r}} = ${r}$.` };
    }
    if (op === 'circle' && diff === 'Hard') {
        // an extra step: the constant F from centre and radius, or r² from a point on the circle
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4);
        if (rng() < 0.5) {
            const r = ri(rng, 2, 6), F = h * h + k * k - r * r;
            return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and radius $${r}$. Its equation is $x^2 + y^2 + Dx + Ey + F = 0$. Find $F$.`,
                    `The circle with centre $(${h}, ${k})$ and radius $${r}$ is written as $x^2 + y^2 + Dx + Ey + F = 0$. Find the value of $F$.`]),
                answer: String(F), answerDisplay: `$${F}$`,
                worked: `$F = h^2 + k^2 - r^2 = (${h})^2 + (${k})^2 - ${r * r} = ${F}$.` };
        }
        const dx = rc(rng, [-3, -2, -1, 1, 2, 3]), dy = ri(rng, -3, 3);
        const px = h + dx, py = k + dy, R2 = dx * dx + dy * dy;
        return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and passes through $(${px}, ${py})$. Find $r^2$.`,
                `The circle with centre $(${h}, ${k})$ passes through the point $(${px}, ${py})$. What is the value of $r^2$?`]),
            answer: String(R2), answerDisplay: `$${R2}$`,
            // A zero difference is left out of the working ("(1 - (1))^2" and "+ 0" are not written).
            worked: `$r^2 = ${[[px, h, dx], [py, k, dy]].filter(([, , d]) => d !== 0).map(([p0, c0]) => `(${p0}${c0 === 0 ? '' : ` - (${c0})`})^2`).join(' + ')} = ${[dx * dx, dy * dy].filter(v => v !== 0).join(' + ')} = ${R2}$.` };
    }
    if (op === 'circle') {
        // (x−h)² + (y−k)² = r² ⇒ x²+y²+Dx+Ey+F=0
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4), r = ri(rng, 2, 6);
        const D = -2 * h, E = -2 * k, F = h * h + k * k - r * r;
        const eqn = `${polyStr([[1, 'x^2'], [1, 'y^2'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
        const diagram = { type: 'coord-circle', h, k, r };
        // The clue asks for completing the square, so the working does it: each
        // (x² + Dx) becomes (x - h)² - h², and the constant moves across to r².
        // A zero centre coordinate is left out ("x^2", not "(x - 0)^2").
        const sqX = h === 0 ? 'x^2' : `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2`;
        const sqY = k === 0 ? 'y^2' : `(y ${k < 0 ? '+' : '-'} ${Math.abs(k)})^2`;
        const sq = `${sqX} + ${sqY} = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: `Find the {{concept:centre}} of the circle $${eqn}$ (complete the square).`,
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `Complete the square: $${sq}$, so the centre is $(${h}, ${k})$.`, diagram };
        }
        return { clue: `Find the {{concept:radius}} of the circle $${eqn}$ (complete the square).`,
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `Complete the square: $${sq}$, so $r = \\sqrt{${r * r}} = ${r}$.`, diagram };
    }

    if (op === 'hyperbola' && diff === 'Easy') {
        // one direct step: the vertical asymptote is where the denominator is zero
        const a = ri(rng, 1, 4), h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        return { clue: rc(rng, [`State the {{concept:vertical asymptote}} of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`,
                `What is the equation of the vertical asymptote of $y = \\dfrac{${a}}{x ${sgn(-h)}}$?`,
                `Find the {{concept:vertical asymptote}} of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`]),
            answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so the vertical asymptote is $x = ${h}$.` };
    }
    if (op === 'hyperbola' && diff === 'Hard') {
        // reverse: a point on the curve fixes the unknown a (substitute, then solve)
        const d = rc(rng, [-3, -2, -1, 1, 2, 3]), q = ri(rng, 1, 4);
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        const a = d * q, x0 = h + d, y0 = q + k;
        const body = `\\dfrac{a}{x ${sgn(-h)}} ${sgn(k)}`, pt = `(${x0}, ${y0})`;
        return { clue: rc(rng, [`The curve $y = ${body}$ passes through $${pt}$. Find $a$.`,
                `Find $a$ if $y = ${body}$ passes through $${pt}$.`,
                `The point $${pt}$ lies on $y = ${body}$. Find the value of $a$.`,
                `Given that $y = ${body}$ passes through $${pt}$, find $a$.`]),
            answer: String(a), answerDisplay: `$a = ${a}$`,
            worked: `Substitute $(${x0}, ${y0})$: $${y0} ${sgn(-k)} = \\dfrac{a}{${d}}$, so $a = ${q} \\times (${d}) = ${a}$.` };
    }
    // hyperbola y = a/(x − h) + k: asymptotes x = h, y = k
    const a = ri(rng, 1, 6), h = ri(rng, -4, 4), k = ri(rng, -4, 4);
    const wantV = rng() < 0.5;
    // A zero shift is left out ("y = 6/(x - 2)", not "+ 0"), and so is a zero h ("1/x").
    const denom = h === 0 ? 'x' : `x ${sgn(-h)}`;
    const body = `\\dfrac{${a}}{${denom}}${k === 0 ? '' : ` ${sgn(k)}`}`;
    return { clue: `State the {{concept:${wantV ? 'vertical' : 'horizontal'} asymptote}} of $y = ${body}$.`,
        answer: wantV ? `x=${h}` : `y=${k}`,
        answerDisplay: wantV ? `$x = ${h}$` : `$y = ${k}$`,
        worked: wantV ? `Vertical asymptote where the denominator is zero: $x = ${h}$.` : `Horizontal asymptote at the vertical shift: $y = ${k}$.`,
        diagram: { type: 'hyperbola', a, h, k } };
}

const GENERATORS = {
    'Integers':                 genIntegers,
    'Decimals':                 genDecimals,
    'Rounding':                 genRounding,
    'Fractions':                genFractions,
    'Percentages':              genPercentages,
    'Algebra':                  genAlgebra,
    'Geometry':                 genGeometry,
    'Statistics':               genStatistics,
    'Financial Maths':          genFinancial,
    'Trigonometry':             genTrigonometry,
    'Non-linear Relationships': genNonLinear,
    'Probability':              genProbability,
    'Ratios & Rates':           genRatiosRates,
    // 2022-syllabus focus areas (additive — see comment near SUB_OPS)
    'Indices':                          genIndices,
    'Algebraic Indices':                genAlgebraicIndices,
    'Equations':                        genEquations,
    'Linear Relationships':             genLinear,
    'Properties of Geometrical Figures': genProperties,
    'Variation & Rates of Change':      genVariation,
    // Measurement & Space focus areas (NESA structure). Area / Pythagoras
    // reuse the geometry engine; Length / Volume / Time are standalone.
    'Length':                           genLength,
    'Area':                             genArea,
    'Volume':                           genVolume,
    'Time':                             genTime,
    "Pythagoras' Theorem":              genPythagoras,
    // Statistics & Probability focus areas
    'Data Classification and Visualisation': genDataViz,
    // Stage 5 Path new topics
    'Networks':                 genNetworks,
    'Polynomials':              genPolynomials,
    'Logarithms':               genLogarithms,
    'Functions':                genFunctions,
};

// Map generator sub-topic → clue bank topic field
const TOPIC_MAP = {
    'Integers':                 'Number',
    'Decimals':                 'Number',
    'Rounding':                 'Number',
    'Fractions':                'Number',
    'Percentages':              'Number',
    'Algebra':                  'Algebra',
    'Geometry':                 'Geometry',
    'Statistics':               'Statistics',
    'Financial Maths':          'Financial Maths',
    'Trigonometry':             'Trigonometry',
    'Non-linear Relationships': 'Algebra',
    'Probability':              'Probability',
    'Ratios & Rates':           'Number',
    'Indices':                          'Algebra',
    'Algebraic Indices':                'Algebra',
    'Equations':                        'Algebra',
    'Linear Relationships':             'Algebra',
    'Properties of Geometrical Figures': 'Geometry',
    'Variation & Rates of Change':      'Algebra',
    'Length':                           'Geometry',
    'Area':                             'Geometry',
    'Volume':                           'Geometry',
    'Time':                             'Geometry',
    "Pythagoras' Theorem":              'Geometry',
    'Data Classification and Visualisation': 'Statistics',
    'Networks':                 'Algebra',
    'Polynomials':              'Algebra',
    'Logarithms':               'Algebra',
    'Functions':                'Algebra',
};


const ALL_SUBTOPICS = Object.keys(GENERATORS);

// Re-exported so callers keep importing it from here.
export { questionFamily };

/**
 * Generate maths questions.
 * @param {object} opts
 * @param {string}  opts.subTopic    - 'All' | any key of GENERATORS
 * @param {string}  opts.difficulty  - 'All' | 'Easy' | 'Medium' | 'Hard'
 * @param {number}  opts.count       - number of questions to generate
 * @param {number}  [opts.seed]      - optional seed (uses Date.now() if omitted)
 * @param {object}  [opts.subOpsFilter] - { topic: [allowedOpKeys] } or null for all
 * @param {string}  [opts.stage]     - 'Stage 4' | 'Stage 5' (default 'Stage 4')
 * @param {boolean} [opts.includePath] - include Stage 5 Path ops (default false)
 * @returns {Array} clue bank items
 */
export function generateMathsQuestions({ subTopic = 'All', subTopics = null, subOpsFilter = null, difficulty = 'All', count = 10, seed, showFormulas, stage = 'Stage 4', includePath = false, avoidKeys = null, avoidShapes = null, avoidFamilies = null } = {}) {
    const rng = mulberry32(seed != null ? seed : Date.now());
    resetFresh();   // context variety is per worksheet

    // subTopics array takes priority over subTopic string
    let subtopics;
    if (subTopics && subTopics.length > 0) {
        subtopics = subTopics.filter(t => GENERATORS[t]);
        if (subtopics.length === 0) subtopics = ALL_SUBTOPICS;
    } else {
        subtopics = subTopic === 'All' ? ALL_SUBTOPICS : [subTopic];
    }

    // Filter to topics that have at least one op available for the current stage.
    // Stage 4 review ops (Stage 5 only) count only when named in subOpsFilter.
    subtopics = subtopics.filter(t => {
        const ops = SUB_OPS[t];
        if (!ops) return false;
        const named = subOpsFilter?.[t] || [];
        return ops.some(op => isSubOpAllowed(op, stage, includePath, named.includes(op.key)));
    });

    const diffs = difficulty === 'All' ? ['Easy', 'Medium', 'Hard'] : [difficulty];

    // Build a balanced topic plan: cycle through shuffled topics so every
    // topic appears roughly equally — avoids 4× rounding with 0× algebra.
    function shuffled(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    const topicPlan = [];
    if (subtopics.length === 0) return Object.assign([], { _shapes: [], _keys: [], _families: [] });
    while (topicPlan.length < count) topicPlan.push(...shuffled(subtopics));

    const results = [];
    const seenClues = new Set();
    // Maths key + answer of each accepted question on this page. `avoidKeys` holds
    // the keys already printed elsewhere in the same export (other sets). That is a
    // preference, not a rule: a candidate that only collides with it is held in
    // `reserve` and used at the end if the pool runs short, so a small pool still
    // fills its page. A blank page is worse than a repeat across sets.
    const seenRepeatKeys = new Set();
    const batchKeys = new Set(avoidKeys || []);
    const reserve = [];
    // Variety floor (engine/variety.js): one question per template while the strict pass
    // lasts, then up to MAX_SAME_SHAPE per template so a small pool still fills its page.
    const variety = createVarietyGuard({ avoidShapes, avoidFamilies });
    const acceptedKeys = [];
    let attempts = 0;
    let planIdx = 0;
    const maxAttempts = count * 20;
    const strictUntil = count * 6;

    // Adds a candidate unless it repeats a question or a template already on this page.
    const acceptCandidate = ({ q, st, diff, pickedKey, ans, displayStr, rk }) => {
        if (seenClues.has(q.clue)) return false;
        if (rk != null && seenRepeatKeys.has(rk)) return false;
        if (!variety.admit(q.clue, pickedKey, attempts <= strictUntil)) return false;

        seenClues.add(q.clue);
        if (rk != null) { seenRepeatKeys.add(rk); acceptedKeys.push(rk); }
        results.push({
            id: 'gen_' + results.length + '_' + (seed || Date.now()),
            topic: st,                          // the topic the user selected (SUB_OPS key)
            category: TOPIC_MAP[st] || 'Number', // colour group for the sheet's topic pill
            difficulty: diff,
            clue: q.clue || '',
            answer: ans,
            answerDisplay: displayStr,
            notes: st,
            subOp: pickedKey,
            diagram: q.diagram || null,
            worked: q.worked || null,
            unit: q.unit || null,
            ...noWorkingField(q),
        });
        return true;
    };

    while (results.length < count && attempts < maxAttempts) {
        attempts++;
        // Advance planIdx on every attempt so a failing topic doesn't block the whole run
        const st = topicPlan[planIdx % topicPlan.length];
        planIdx++;
        const diff = rc(rng, diffs);
        const gen = GENERATORS[st];
        if (!gen) continue;

        // Compute stage-allowed keys for this topic. A Stage 4 review op is
        // allowed only when the caller names it in subOpsFilter.
        const userFilter = subOpsFilter?.[st] || null;
        const stageAllowedKeys = (SUB_OPS[st] || [])
            .filter(op => isSubOpAllowed(op, stage, includePath, !!userFilter?.includes(op.key)))
            .map(op => op.key);

        // Intersect with user's sub-op filter if present.
        // Always pass an explicit list (never null) so wrappers don't
        // mis-detect "no filter" as "S4-only" for Stage 5 topics.
        const allowedOps = userFilter
            ? userFilter.filter(k => stageAllowedKeys.includes(k))
            : stageAllowedKeys;
        if (allowedOps.length === 0) continue;

        let q = null;
        let pickedKey = null;
        try {
            // Pick one allowed op first, uniformly and in canonical (teaching)
            // order, so every ticked op gets a fair share of the page whatever
            // the generator's internal weighting, and tick order never changes
            // a seed's output. Then:
            // - exam-style variants (generators/exam/): an exclusive op (one the
            //   topic's own generator does not know) always routes to its exam
            //   generator; an extra variant of an existing op does so
            //   EXAM_SHARE of the time;
            // - otherwise the topic's own generator makes a question for that op;
            // - if it has nothing at this difficulty, the exam variant gets a
            //   second chance, so a difficulty only the exam module covers
            //   still fills the page.
            const key = rc(rng, stageAllowedKeys.filter(k => allowedOps.includes(k)));
            pickedKey = key;
            const entry = EXAM_OPS[st]?.[key] || null;
            let examTried = false;
            if (entry && (entry.exclusive || rng() < EXAM_SHARE)) { examTried = true; q = entry.fn(rng, diff, { stage }); }
            if (!q && !entry?.exclusive) q = gen(rng, diff, [key], { showFormulas, stage, includePath });
            if (!q && entry && !examTried) q = entry.fn(rng, diff, { stage });
        } catch (e) { console.error(e); continue; }
        if (!q) continue;
        // Rounding note, formula hint, tidy maths, punctuation, units (engine/postprocess.js).
        let ans, displayStr;
        ({ q, ans, displayStr } = finishQuestion(q, st, pickedKey, diff, showFormulas));
        if (!isPrintableAnswer(ans, displayStr)) continue;

        if (seenClues.has(q.clue)) continue;

        // Same maths and same answer as a question already on the page (e.g.
        // "Evaluate $5^0$" and "Find the value of $5^0$"): redraw. Bounded by
        // maxAttempts, so a small pool yields a shorter page instead of looping.
        const rk = repeatKey({ clue: q.clue, answer: ans, answerDisplay: displayStr, diagram: q.diagram });
        const cand = { q, st, diff, pickedKey, ans, displayStr, rk };
        // Printed elsewhere in the export: hold it back while fresh questions last.
        if (rk != null && batchKeys.has(rk) && !seenRepeatKeys.has(rk)) { reserve.push(cand); continue; }
        acceptCandidate(cand);
    }

    // The export's pool ran short: fill the page with held-back repeats (never twice on this page).
    for (const cand of reserve) {
        if (results.length >= count) break;
        acceptCandidate(cand);
    }

    results._requested = count;
    // The shapes and repeat keys this band used, so the next band of the set can avoid them.
    results._shapes = variety.shapes;
    results._keys = acceptedKeys;
    results._families = variety.families;
    results._failCount = count - results.length;
    return results;
}

/**
 * Carries a generator's `noWorking: true` flag onto the dispatcher's question
 * record. The field is spread in only when set, so other records are unchanged.
 * noWorking means the question needs no working area (PDF and preview).
 */
export function noWorkingField(q) {
    return q && q.noWorking ? { noWorking: true } : {};
}

export { ALL_SUBTOPICS };

/**
 * The three difficulty bands of one worksheet, built in turn. A later band avoids the maths
 * (repeat keys) and the clue templates (shapes) of the earlier bands, so no template repeats
 * across Easy, Medium and Hard. The preview and the PDF both build sets this way.
 */
export function generateSetBands({ count, seed, avoidKeys = null, ...opts }) {
    const gen = (difficulty, s, keys, shapes, families) =>
        generateMathsQuestions({ ...opts, difficulty, count, seed: s, avoidKeys: keys, avoidShapes: shapes, avoidFamilies: families });
    const easy = gen('Easy', seed, avoidKeys, null, null);
    const keysSoFar = [...(avoidKeys || []), ...easy._keys];
    const medium = gen('Medium', seed + 1, keysSoFar, easy._shapes, easy._families);
    const hard = gen('Hard', seed + 2, [...keysSoFar, ...medium._keys], [...easy._shapes, ...medium._shapes],
        [...easy._families, ...medium._families]);
    return { easy, medium, hard };
}
