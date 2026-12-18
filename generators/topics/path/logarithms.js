// =============================================================
// generators/topics/path/logarithms.js
// Logarithms: evaluating, log laws, solving log equations and
// exponential equations.
// Every sub-op is Stage 5 Path content (pathway: 'path' in SUB_OPS).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3f).
// =============================================================

import { fixedHU, rc, ri } from '../../genUtils.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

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
        for (let tries = 0; tries < 100; tries++) {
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
        return RETRY;
    }
    // Hard: a·b^x = c with a non-integer answer to 2 d.p.
    for (let tries = 0; tries < 100; tries++) {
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
    return RETRY;
}

export function genLogarithms(rng, diff, allowedOps) {
    return retry(() => genLogarithmsOnce(rng, diff, allowedOps), 100);
}

function genLogarithmsOnce(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'laws', 'solve', 'exp-equations-logs'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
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
    if (c === 0) return RETRY;
    const arg = `${a === 1 ? '' : a}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
    return { clue: rc(rng, [`Solve for $x$: $\\log_{${base}}(${arg}) = ${n}$.`, `Find $x$ if $\\log_{${base}}(${arg}) = ${n}$.`, `Solve $\\log_{${base}}(${arg}) = ${n}$ for $x$.`,
            `Solve the equation $\\log_{${base}}(${arg}) = ${n}$.`, `Find the value of $x$ when $\\log_{${base}}(${arg}) = ${n}$.`, `Determine $x$, given that $\\log_{${base}}(${arg}) = ${n}$.`]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        worked: a === 1
            ? `$${arg} = ${base}^{${n}} = ${N}$, so $x = ${x0}$.`
            : `$${arg} = ${base}^{${n}} = ${N}$, so ${a === 1 ? '' : `$${a}x = ${N - c}$, so `}$x = ${x0}$.` };
}
