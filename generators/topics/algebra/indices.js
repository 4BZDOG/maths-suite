// =============================================================
// generators/topics/algebra/indices.js
// Indices: index laws, prime factors in index form, scientific
// notation and surds.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3e).
// =============================================================

import { CALC_VERBS, eqChain, gcd, lcm, rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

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

// indices-negative Hard, further kinds. 'frac': (a/b)^(-n) = (b/a)^n. 'sum': a^(-1) + b^(-1)
// as one fraction. 'solve': find n in a^n = 1/a^k. 'write': 1/a^k as a power with a negative index.
function _negIndexHardMore(rng, kind, verb) {
    const g = (x, y) => (y === 0 ? x : g(y, x % y));
    if (kind === 'frac') {
        const [a, b] = rc(rng, [[2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3], [3, 5], [5, 3]]);
        const n = rc(rng, [2, 2, 3]);
        const num = b ** n, den = a ** n;
        return { clue: `${verb}\n$\\left(\\frac{${a}}{${b}}\\right)^{-${n}}$`, answer: `${num}/${den}`, answerDisplay: `$\\frac{${num}}{${den}}$`,
            worked: `$\\left(\\frac{${a}}{${b}}\\right)^{-${n}} = \\left(\\frac{${b}}{${a}}\\right)^{${n}} = \\frac{${num}}{${den}}$` };
    }
    if (kind === 'sum') {
        const [a, b] = rc(rng, [[2, 3], [2, 5], [3, 4], [2, 6], [4, 6], [3, 5], [4, 5], [2, 7]]);
        let num = a + b, den = a * b;
        const d = g(num, den);
        num /= d; den /= d;
        return { clue: `${verb}\n$${a}^{-1} + ${b}^{-1}$`, answer: `${num}/${den}`, answerDisplay: `$\\frac{${num}}{${den}}$`,
            worked: `$${a}^{-1} + ${b}^{-1} = \\frac{1}{${a}} + \\frac{1}{${b}} = \\frac{${b} + ${a}}{${a * b}} = \\frac{${num}}{${den}}$` };
    }
    const [base, k] = rc(rng, [[2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4], [4, 2], [4, 3], [5, 2], [5, 3], [10, 2], [10, 3]]);
    const pow = base ** k;
    if (kind === 'solve') {
        return { clue: rc(rng, [
            `Find the value of $n$ if $${base}^n = \\frac{1}{${pow}}$.`,
            `Solve $${base}^n = \\frac{1}{${pow}}$ for $n$.`,
        ]), answer: String(-k), answerDisplay: `$n = -${k}$`,
            worked: `$\\frac{1}{${pow}} = \\frac{1}{${base}^{${k}}} = ${base}^{-${k}}$, so $n = -${k}$` };
    }
    // write as a power
    return { clue: rc(rng, [
        `Write $\\frac{1}{${pow}}$ as a power of $${base}$.`,
        `Express $\\frac{1}{${pow}}$ as a power of $${base}$ with a negative index.`,
    ]), answer: `${base}^{-${k}}`, answerDisplay: `$${base}^{-${k}}$`,
        worked: `$\\frac{1}{${pow}} = \\frac{1}{${base}^{${k}}} = ${base}^{-${k}}$` };
}

export function genIndices(rng, diff, allowedOps) {
    const OPS = ['indices-evaluate', 'indices-multiply', 'indices-divide', 'indices-power',
                 'primes', 'hcf-lcm', 'divisibility',
                 'indices-zero', 'indices-fraction', 'indices-negative'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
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
                    `Multiply $${exp}$ factors of $${base}$ together. What is the result?`,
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
                answerDisplay: `$${ans}$ (subtract the indices, don't divide)`,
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
                answerDisplay: `$${ans}$ (multiply the indices, don't add)`,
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
            // A step up from Easy's a^0 × b: the zero index sits beside a coefficient or a
            // bracket, so the student decides what the power applies to.
            const base = ri(rng, 2, 20), a = ri(rng, 2, 9);
            if (rng() < 0.5) {
                // a × b^0 + c^2 = a + c²
                const c = ri(rng, 2, 6), ans = a + c * c;
                return { clue: `${verb}\n$${a} \\times ${base}^0 + ${c}^2$`, answer: String(ans), answerDisplay: `$${ans}$`,
                    worked: `$${a} \\times 1 + ${c * c} = ${ans}$` };
            }
            // a x^0 + (b y)^0 = a + 1: the power applies to x alone, then to the whole bracket
            const b = ri(rng, 2, 9), ans = a + 1;
            return { clue: `${verb}\n$${a}x^0 + (${b}y)^0$, where $x$ and $y$ are not zero`, answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `$${a}x^0 = ${a} \\times 1 = ${a}$ and $(${b}y)^0 = 1$, so the total is $${ans}$` };
        }
        // Hard: a zero index and a negative index together, with a pronumeral to substitute
        // (x⁰ = 1 and x⁻ⁿ = 1/xⁿ), so the working is more than Medium's numeric zero index
        const hx = rc(rng, [2, 3, 4]), hm = ri(rng, 2, 6), ha = ri(rng, 2, 9);
        const kindZ = rng();
        if (kindZ < 1 / 3) {
            // A fraction built from a zero and two negative indices: (a⁰ + b⁻¹) ÷ c⁻¹ = c(1 + 1/b)
            const b = ri(rng, 2, 5), k = ri(rng, 1, 3), c = b * k, a = ri(rng, 2, 9), ans = k * (b + 1);
            return { clue: `${verb}\n$\\dfrac{${a}^0 + ${b}^{-1}}{${c}^{-1}}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `$${a}^0 = 1$, $${b}^{-1} = \\dfrac{1}{${b}}$ and dividing by $${c}^{-1}$ multiplies by $${c}$: $\\left(1 + \\dfrac{1}{${b}}\\right) \\times ${c} = ${c} + ${k} = ${ans}$` };
        }
        if (kindZ < 2 / 3) {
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
            `Is $${n}$ divisible by $${d}$? Use a divisibility test. Answer yes or no.`,
            `Using a divisibility test, is $${n}$ divisible by $${d}$? Answer yes or no.`,
            `Without dividing, is $${n}$ divisible by $${d}$? Answer yes or no.`,
            `Without a calculator, is $${n}$ divisible by $${d}$? Answer yes or no.`,
            `Use a divisibility test: is $${n}$ divisible by $${d}$? Answer yes or no.`,
            `Check with a divisibility test whether $${n}$ is a multiple of $${d}$. Answer yes or no.`,
            `Is $${n}$ exactly divisible by $${d}$? Use a divisibility test and answer yes or no.`,
            `Is $${n}$ a multiple of $${d}$? Use a divisibility rule to answer yes or no.`,
            `Decide whether $${n}$ is divisible by $${d}$, using a divisibility test. Answer yes or no.`,
            `Is $${n}$ a multiple of $${d}$ with no remainder? Use a divisibility rule and answer yes or no.`,
            `Is $${n}$ a whole-number multiple of $${d}$? Answer yes or no.`,
            `Can $${n}$ be divided by $${d}$ with no remainder? Answer yes or no.`,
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
    // Hard: reciprocal-base power (1/a)^(-n) = a^n, or k ÷ a^(-n) = k·a^n, or one of the
    // further kinds in _negIndexHardMore (fraction base, a sum, an unknown index, write as a power)
    const kindN = rc(rng, ['recip', 'divide', 'frac', 'sum', 'solve', 'write']);
    if (kindN !== 'recip' && kindN !== 'divide') return _negIndexHardMore(rng, kindN, verb);
    const base = ri(rng, 2, 6), n = ri(rng, 2, 3), denom = Math.pow(base, n);
    if (kindN === 'recip') {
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
