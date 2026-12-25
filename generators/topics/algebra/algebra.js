// =============================================================
// generators/topics/algebra/algebra.js
// Algebra: like terms, expanding, factorising, algebraic fractions,
// word expressions, special products, simultaneous equations and
// surds.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3e).
// =============================================================

import { CALC_VERBS, SOLVE_VERBS, eqChain, gcd, lcm, polyStr, rc, ri } from '../../genUtils.js';
import { ALGEBRA_VARS, SUBST_PAIRS, _solveVerbsFor, bothSidesWorked } from '../../shared/algebra.js';
import { _filterTypes, _pickType, pickOp } from '../../shared/opPicker.js';
import { _surd } from '../../shared/surds.js';
import { RETRY, retry } from '../../shared/retry.js';

// ============================================================
// ALGEBRA (Stage 4 core)
// ============================================================
function _genAlgebraCore(rng, diff, allowedOps, stage) {
    // Stage 4 (two steps at most): the both-sides and three-step fraction types are Stage 5 only.
    const s4 = stage === 'Stage 4';
    const maps = {
        Easy:   { 'solve': [0, 1, 2] },
        Medium: s4 ? { 'solve': [0, 1, 3], 'substitution': [4] } : { 'solve': [0, 1, 2, 3], 'substitution': [4] },
        Hard:   s4 ? { 'solve': [1, 5], 'substitution': [3] } : { 'solve': [0, 1, 2], 'substitution': [3] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered);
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
                    return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `Let the number be $${v}$: $${v} - ${a} = ${ans - a}$, so $${v} = ${ans - a} + ${a} = ${ans}$` };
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
                return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `Let the number be $${v}$: $${v} + ${a} = ${ans + a}$, so $${v} = ${ans + a} - ${a} = ${ans}$` };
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
                return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `Let the number be $${v}$: $${a}${v} = ${a * ans}$, so $${v} = ${a * ans} \\div ${a} = ${ans}$` };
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
            return { clue: `${solveVerb}\n$${a}${v} + ${b} = ${c}${v} + ${d}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: bothSidesWorked(v, a, b, c, d) };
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
        return { clue: `${solveVerb}\n$${a}(${v} + ${ab}) = ${rhs}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `Expand: $${a}${v} + ${a * ab} = ${rhs}$, then ${bothSidesWorked(v, a, a * ab, c, db)}` };
    }
    if (type === 1) {
        // bracket equation: a(v + b) = c
        const a1 = ri(rng, 2, 6), ans1 = ri(rng, 1, 10), b1 = ri(rng, 1, 8);
        const rhs = a1 * (ans1 + b1);
        return { clue: `${solveVerb}\n$${a1}(${v} + ${b1}) = ${rhs}$`, answer: String(ans1), answerDisplay: `$${v} = ${ans1}$`, worked: `$${v} + ${b1} = ${rhs} \\div ${a1} = ${ans1 + b1}$. $${v} = ${ans1 + b1} - ${b1} = ${ans1}$` };
    }
    if (type === 5) {
        // Stage 4 (two steps at most): a negative fraction of the unknown, -v/a + b = c, so v = a(b - c)
        const a5 = ri(rng, 2, 6), m5 = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 9), c5 = ri(rng, 1, 12);
        const b5 = c5 + m5;
        if (b5 === 0) return null;
        const bs5 = b5 < 0 ? `- ${-b5}` : `+ ${b5}`;
        const xs5 = a5 * m5;
        return { clue: `${solveVerb}\n$-\\dfrac{${v}}{${a5}} ${bs5} = ${c5}$`, answer: String(xs5), answerDisplay: `$${v} = ${xs5}$`,
            worked: `$-\\dfrac{${v}}{${a5}} = ${c5 - b5}$, so $\\dfrac{${v}}{${a5}} = ${m5}$ and $${v} = ${a5} \\times ${m5 < 0 ? `(${m5})` : m5} = ${xs5}$` };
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

// "(2x - 3)" style binomial: coefficient of the variable (1 is implicit) and a
// non-zero constant, with the sign spaced so it never prints as "+ -3".
function _binomStr(coef, v, k) {
    return `(${coef === 1 ? '' : coef}${v} ${k < 0 ? '-' : '+'} ${Math.abs(k)})`;
}

// ---- Algebra Stage 5 operations ----------------------------
// Simultaneous equations (the Algebra and Equations topics share this generator).
// Easy: one direct step (add/subtract, substitution, or a single add).
// Medium: one equation must be multiplied before eliminating.
// Hard: both equations multiplied, fractional or rearranged forms, or a worded set-up
// (tickets, coins, ages) that must be written as two equations first.
function _genSimultaneous(rng, diff) {
    return retry(() => _genSimultaneousOnce(rng, diff), 100);
}

function _genSimultaneousOnce(rng, diff) {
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
        if (a * d === c * b) return RETRY;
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
        if (P <= 0 || Q <= 0) return RETRY;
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
    return retry(() => _genAlgebraOpOnce(rng, diff, op), 100);
}

function _genAlgebraOpOnce(rng, diff, op) {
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
                worked: `$(x + ${a})(x + ${b}) = x^2 + ${b}x + ${a}x + ${last} = x^2 + ${mid}x + ${last}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.4) {
                // difference of two squares (x + a)(x − a) = x² − a²
                const a = ri(rng, 2, 9);
                return { clue: `${verb}\n$(x + ${a})(x - ${a})$`, answer: `x²-${a * a}`, answerDisplay: `$x^2 - ${a * a}$`,
                    worked: `$(x + ${a})(x - ${a}) = x^2 - ${a}x + ${a}x - ${a * a} = x^2 - ${a * a}$` };
            }
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a - b, last = -a * b;
            const midPart  = mid === 0 ? '' : (mid > 0 ? `+${mid}x` : `${mid}x`);
            // Display signs always have a space on both sides: "x² - 2x - 15", never "x² -2x -15".
            const midDisp  = mid === 0 ? '' : (mid > 0 ? ` + ${mid}x` : ` - ${Math.abs(mid)}x`);
            const lStr = last >= 0 ? `+${last}` : `${last}`;
            const lDisp = last >= 0 ? ` + ${last}` : ` - ${Math.abs(last)}`;
            return { clue: `${verb}\n$(x + ${a})(x - ${b})$`, answer: `x²${midPart}${lStr}`, answerDisplay: `$x^2${midDisp}${lDisp}$`,
                worked: `$(x + ${a})(x - ${b}) = x^2 - ${b}x + ${a}x - ${a * b} = x^2${midDisp}${lDisp}$` };
        }
        // Hard: (ax + b)(cx + d) or a perfect square (ax + b)²
        if (rng() < 0.4) {
            const a = ri(rng, 2, 5), b = ri(rng, 1, 6);
            const lead = a * a, mid = 2 * a * b, last = b * b;
            return { clue: `${rc(rng, EXPAND_VERBS)}:\n$(${a}x + ${b})^2$`,
                answer: `${lead}x²+${mid}x+${last}`, answerDisplay: `$${lead}x^2 + ${mid}x + ${last}$`,
                worked: `$(${a}x + ${b})^2 = (${a}x + ${b})(${a}x + ${b}) = ${lead}x^2 + ${a * b}x + ${a * b}x + ${last} = ${lead}x^2 + ${mid}x + ${last}$` };
        }
        const a = ri(rng, 2, 4), b = ri(rng, 1, 6), c = ri(rng, 2, 4), d = ri(rng, 1, 6);
        const lead = a * c, mid2 = a * d + b * c, last2 = b * d;
        const m2Str = mid2 >= 0 ? `+${mid2}` : `${mid2}`;
        const expandVerb = rc(rng, EXPAND_VERBS) + ':';
        // "8x^2 + 28x + 24": a space after the sign as well as before it (a bare "+28x" read as a typo)
        return { clue: `${expandVerb}\n$(${a}x + ${b})(${c}x + ${d})$`, answer: `${lead}x²${m2Str}x+${last2}`, answerDisplay: `$${lead}x^2 ${mid2 >= 0 ? '+' : '-'} ${Math.abs(mid2)}x + ${last2}$`,
            worked: `$(${a}x + ${b})(${c}x + ${d}) = ${lead}x^2 + ${a * d}x + ${b * c}x + ${last2} = ${lead}x^2 + ${mid2}x + ${last2}$` };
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
        if (a === b) return RETRY;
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
        if (b === 0 || gcd(p, Math.abs(q)) !== 1 || gcd(r, Math.abs(s)) !== 1) return RETRY;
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
                : `Split the middle term: $${polyStr([[a, 'x^2'], [p * s, 'x'], [q * r, 'x'], [c, '']])} = ${p}x${f2} ${q < 0 ? '-' : '+'} ${Math.abs(q) === 1 ? '' : Math.abs(q)}${f2} = ${f1}${f2}$` };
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
        if (gcd(a, Math.abs(m)) !== 1 || gcd(b, Math.abs(n)) !== 1) return RETRY;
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
            if (gcd(c1, p) > 1 || gcd(c2, q) > 1) return RETRY;   // never 5x/5, or 2x/4 for x/2
            const over = (c, d) => `\\frac{${c === 1 ? '' : c}x}{${d}}`;
            const L = lcm(p, q);
            const num = c1 * (L / p) + c2 * (L / q);
            const g = gcd(num, L);
            const n2 = num / g, d2 = L / g;
            const coef = n2 === 1 ? '' : String(n2);
            const ansDisp = d2 === 1 ? `${coef}x` : `\\frac{${coef}x}{${d2}}`;
            return { clue: `${rc(rng, ALG_FRACTION_VERBS)}:\n$${over(c1, p)} + ${over(c2, q)}$`,
                answer: d2 === 1 ? `${coef}x` : `${coef}x/${d2}`, answerDisplay: `$${ansDisp}$`,
                worked: `Common denominator $${L}$: $${eqChain(`\\frac{${c1 * (L / p)}x + ${c2 * (L / q)}x}{${L}}`, `\\frac{${num}x}{${L}}`, ansDisp)}$` };
        }
        if (diff === 'Medium') {
            // a/(x+m) - b/(x+n) → combined over (x+m)(x+n)
            const m = ri(rng, 1, 5), n = ri(rng, 1, 5);
            if (m === n) return RETRY;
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
                answer: `(${numExp})/(${den})`,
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
        // Hard, two steps: divide out a common factor k (2 or 3), then factorise (x-a)(x+b) = 0,
        // which has one negative root. Medium is monic with two positive roots, so a Hard clue
        // always has a leading coefficient above 1. Monic mid = b-a, last = -ab, then scaled by k.
        const a = ri(rng, 2, 6), b = ri(rng, 1, 5);
        if (a === b) return RETRY;
        const k = rc(rng, [2, 3]);
        const mid = b - a, last = -a * b;
        const cMid = k * mid, cLast = k * last;
        const mStr = cMid >= 0 ? `+ ${cMid}` : `- ${Math.abs(cMid)}`;
        const lStr = cLast >= 0 ? `+ ${cLast}` : `- ${Math.abs(cLast)}`;
        // monic form for the working; a coefficient of 1 is written without the digit
        const monicX = mid === 0 ? '' : ` ${mid > 0 ? '+' : '-'} ${Math.abs(mid) === 1 ? '' : Math.abs(mid)}x`;
        const monic = `x^2${monicX} ${last >= 0 ? '+' : '-'} ${Math.abs(last)}`;
        return { clue: `${sv}\n$${k}x^2 ${mStr}x ${lStr} = 0$`, answer: `x=${a},-${b}`, answerDisplay: `$x = ${a}$ or $x = -${b}$`,
            worked: `Divide every term by $${k}$: $${monic} = 0$, so $(x - ${a})(x + ${b}) = 0$, so $x = ${a}$ or $x = -${b}$` };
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
            return { clue: ph, answer: `${k}√${n}`, answerDisplay: `$${k}\\sqrt{${n}}$ (the square root of ${k * k} is ${k})`,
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

// Like terms gathered side by side before they are added ("4m^2 - 3m^2 + 5m - 4m + 8 - 3"),
// the line a student writes between the question and the answer.
function _groupWorked(lhs, terms) {
    const order = [];
    for (const t of terms) if (t.c !== 0 && !order.includes(t.v)) order.push(t.v);
    const grouped = _polyLatex(order.flatMap(v => terms.filter(t => t.v === v)));
    const collected = _polyLatex(_combineTerms(terms));
    return grouped === lhs || grouped === collected
        ? `$${lhs} = ${collected}$`
        : `$${lhs} = ${grouped} = ${collected}$`;
}

// Expand, then collect: shows the multiplied-out brackets before the like terms
// are gathered, so the worked answer has the step a student actually writes.
function _expandWorked(lhs, terms) {
    const expanded = _polyLatex(terms);
    const collected = _polyLatex(_combineTerms(terms));
    return expanded === collected
        ? `$${lhs} = ${collected}$`
        : `$${lhs} = ${expanded}$, then collect like terms: $${collected}$`;
}

// ---- 1. Adding & subtracting like terms --------------------
function _genLikeTerms(rng, diff) {
    const v = rc(rng, _ALG_VARS);
    if (diff === 'Easy') {
        // a·v ± b·v with a positive result
        if (rng() < 0.5) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9);
            const t = [{ c: a, v }, { c: b, v }];
            return _mkAlg(_polyLatex(t), 'Simplify', t, _groupWorked(_polyLatex(t), t));
        }
        const a = ri(rng, 6, 12), b = ri(rng, 1, a - 1);
        const t = [{ c: a, v }, { c: -b, v }];
        return _mkAlg(_polyLatex(t), 'Simplify', t, _groupWorked(_polyLatex(t), t));
    }
    if (diff === 'Medium') {
        // two variables, four terms scrambled; later occurrences may be negative
        const w = _otherVar(rng, v);
        const a1 = ri(rng, 2, 8), b1 = ri(rng, 2, 8);
        const a2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        const b2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        if (a1 + a2 === 0 || b1 + b2 === 0) return null;     // keep both variables present
        const terms = [{ c: a1, v }, { c: b1, v: w }, { c: a2, v }, { c: b2, v: w }];
        return _mkAlg(_polyLatex(terms), 'Simplify', terms, _groupWorked(_polyLatex(terms), terms));
    }
    // Hard: a quadratic-ish mix — v², v and a constant, scrambled
    const sq1 = ri(rng, 1, 4), sq2 = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
    const l1 = ri(rng, 2, 6), l2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
    const c1 = ri(rng, 1, 8), c2 = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
    if (sq1 + sq2 === 0) return null;                         // keep the v² term
    const sqv = `${v}^2`;
    const terms = [{ c: sq1, v: sqv }, { c: l1, v }, { c: c1, v: '' },
        { c: sq2, v: sqv }, { c: l2, v }, { c: c2, v: '' }];
    return _mkAlg(_polyLatex(terms), 'Simplify', terms, _groupWorked(_polyLatex(terms), terms));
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
        return _mkAlg(clue, 'Expand and simplify', t, _expandWorked(clue, t));
    }
    // Hard: a(x ± b) - c(x ± d) → collect like terms. The second bracket is always
    // subtracted, so the student carries the minus through it ("+ c(x ± d)" is a Medium step).
    const a = ri(rng, 2, 5), b = ri(rng, 1, 8), c = ri(rng, 2, 5), d = ri(rng, 1, 8);
    const s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1, sBracket = -1;
    if (a + sBracket * c === 0) return null;                  // keep an x term in the answer
    const left = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s1 * b, v: '' }])})`;
    const right = `${c}(${_polyLatex([{ c: 1, v: 'x' }, { c: s2 * d, v: '' }])})`;
    const clue = `${left} ${sBracket > 0 ? '+' : '-'} ${right}`;
    const terms = [{ c: a, v: 'x' }, { c: a * s1 * b, v: '' },
        { c: sBracket * c, v: 'x' }, { c: sBracket * c * s2 * d, v: '' }];
    return _mkAlg(clue, 'Expand and simplify', terms, _expandWorked(clue, terms));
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
            // Each pair's common factor first, then the shared bracket: the two lines a student writes.
            const yb = _polyLatex([{ c: 1, v: 'y' }, { c: n, v: '' }]);
            const pairs = `${p}x(${yb}) ${m < 0 ? '-' : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}(${yb})`;
            return _mkFactorAns(clue, ans, `Factor each pair: $${clue} = ${pairs}$, then take out $(${yb})$: $${ans}$`);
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

// ---- Stage 5 Path: special products (MA5-ALG-P-02) -------------------------
// Easy: expand the identities in two pronumerals. Medium: the same identities
// with coefficients. Hard: factorise with them, or evaluate a square / product
// mentally (51², 49 × 51). Answers are built from the identity, so they are
// correct by construction.
// Coefficient pairs 1–6 with no common factor, for factorising with an identity.
const COPRIME_PAIRS = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (gcd(a, b) === 1) COPRIME_PAIRS.push([a, b]);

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
            // difference of two squares: 9x² − 25y² = (3x + 5y)(3x − 5y). p and q
            // share no factor, so the brackets are fully factorised (not 36p² − 36q²).
            const [p, q] = rc(rng, COPRIME_PAIRS);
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
        // 4x² − 12xy + 9y² = (2x − 3y)², again with p and q sharing no factor
        const [p, q] = rc(rng, COPRIME_PAIRS.filter(([a, b]) => a >= 2 && a <= 5 && b >= 2 && b <= 5));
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
export function genAlgebra(rng, diff, allowedOps, opts = {}) {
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
    if (coreKeys.length) pool.push(() => _genAlgebraCore(rng, diff, coreKeys, opts?.stage));

    if (pool.length === 0) return _genAlgebraCore(rng, diff, allowedOps, opts?.stage);
    for (let attempt = 0; attempt < 6; attempt++) {
        const q = pickOp(rng, pool)();
        if (q) return q;
    }
    return null;
}
