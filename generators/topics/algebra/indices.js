// =============================================================
// generators/topics/algebra/indices.js
// Indices: powers and the index laws. Divisibility, primes, HCF and LCM are in factors.js.
// =============================================================

import { CALC_VERBS, rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';
import { divisibilityTest, hcfLcm, primeFactors } from './factors.js';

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
    if (op === 'divisibility') return divisibilityTest(rng, diff);
    if (op === 'primes') return primeFactors(rng, diff);
    if (op === 'hcf-lcm') return hcfLcm(rng, diff);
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
