// generators/exam/indices.js — exam-style variants (see ./index.js for the contract):
// scientific notation (Rounding), zero / negative / fractional indices (Indices,
// Algebraic Indices), surds (Algebra), indicial equations (Logarithms), modelled on
// the Year 9 Path assessment styles (docs spec: y9-path-styles, sections 1, 4A, 4B).
// Every fn returns null at a difficulty it does not cover, so the topic's own
// generator is used there. Exponents are written in LaTeX ($x^{-4}$, $10^{-4}$,
// $\sqrt{}$, $\sqrt[3]{}$); answers are plain text, as in the other exam modules.

import { ri, rc, gcd, mcq } from '../genUtils.js';

const pick = (rng, lo, hi) => ri(rng, lo, hi);
const fromTry = (fn, tries = 300) => { for (let i = 0; i < tries; i++) { const r = fn(i); if (r) return r; } return null; };

// Power of a letter in LaTeX (hides a unit exponent): ('x', 1) → 'x', ('x', 4) → 'x^{4}'.
const vp = (v, e) => (e === 1 ? v : `${v}^{${e}}`);
// Plain-text power for answers: ('x', 4) → 'x^4'.
const vpPlain = (v, e) => (e === 1 ? v : `${v}^${e}`);
// Exact decimal from an integer scaled by 10^e: decStr(45, -5) → '0.00045'. Returns a string.
function decStr(N, e) {
    let s = String(Math.abs(N));
    if (e >= 0) s += '0'.repeat(e);
    else {
        const k = -e;
        s = s.padStart(k + 1, '0');
        s = `${s.slice(0, s.length - k)}.${s.slice(s.length - k)}`;
        s = s.replace(/0+$/, '').replace(/\.$/, '');
    }
    return s;
}
// Coefficient in front of a surd: 1 is implicit.
const surdTerm = (c, r) => (c === 1 ? `\\sqrt{${r}}` : `${c}\\sqrt{${r}}`);

// ── Rounding / scientific notation (MA5-MAG-C-01) ─────────────────────────────
// A mantissa with one decimal place, 1.1 to 9.9: N / 10. Never a whole number.
function mantissaDigits(rng) {
    let N;
    do { N = pick(rng, 11, 99); } while (N % 10 === 0);
    return N;
}
// Value = (N / 10) × 10^E = N × 10^(E-1).

// S1 Easy: write a large or small number in scientific notation, or write one as a decimal.
function sciEasyDirections(rng) {
    if (rng() < 0.5) {
        const N = mantissaDigits(rng);
        const E = rng() < 0.5 ? pick(rng, 4, 9) : -pick(rng, 2, 7);
        const plain = decStr(N, E - 1), m = decStr(N, -1);
        return {
            clue: rc(rng, [
                `Write $${plain}$ in scientific notation.`,
                `Express $${plain}$ in scientific notation.`,
                `Write $${plain}$ in the form $a \\times 10^{n}$, where $1 \\le a < 10$.`,
                `Convert $${plain}$ to scientific notation.`,
                `Write the number $${plain}$ in scientific notation.`,
                `Express $${plain}$ in the form $a \\times 10^{n}$.`,
            ]),
            answer: `${m}e${E}`, answerDisplay: `$${m} \\times 10^{${E}}$`,
            worked: `$${plain} = ${m} \\times 10^{${E}}$`,
        };
    }
    // scientific → decimal; 6.2 × 10^8 and 2.8 × 10^-5 are the paper's own examples
    const PAPER = [[62, 8], [28, -5]];
    const [N, E] = rng() < 0.3 ? rc(rng, PAPER) : [mantissaDigits(rng), rng() < 0.5 ? pick(rng, 2, 9) : -pick(rng, 2, 7)];
    const plain = decStr(N, E - 1), m = decStr(N, -1);
    return {
        clue: rc(rng, [
            `Write $${m} \\times 10^{${E}}$ as a decimal.`,
            `Express $${m} \\times 10^{${E}}$ in decimal form.`,
            `Write $${m} \\times 10^{${E}}$ as an ordinary number.`,
            `Convert $${m} \\times 10^{${E}}$ to an ordinary (non-scientific) number.`,
            `Write $${m} \\times 10^{${E}}$ as a decimal number.`,
            `Express $${m} \\times 10^{${E}}$ without scientific notation.`,
        ]),
        answer: plain, answerDisplay: `$${plain}$`,
        worked: `$${m} \\times 10^{${E}} = ${plain}$`,
    };
}

// S2 Medium: find the power of ten k in a number written as a × 10^k.
function sciMediumK(rng) {
    const N = mantissaDigits(rng);
    const E = rng() < 0.5 ? pick(rng, 3, 9) : -pick(rng, 3, 8);
    const plain = decStr(N, E - 1), m = decStr(N, -1);
    return {
        clue: rc(rng, [
            `If $${plain}$ is written as $${m} \\times 10^{k}$, find $k$.`,
            `Find $k$ if $${plain} = ${m} \\times 10^{k}$.`,
            `$${plain}$ is written in scientific notation as $${m} \\times 10^{k}$. Find the value of $k$.`,
            `Write $${plain}$ in the form $${m} \\times 10^{k}$. What is $k$?`,
            `The number $${plain}$ is written as $${m} \\times 10^{k}$. Find $k$.`,
            `Determine $k$, given that $${plain} = ${m} \\times 10^{k}$.`,
        ]),
        answer: String(E), answerDisplay: `$k = ${E}$`,
        worked: `$${plain} = ${m} \\times 10^{${E}}$, so $k = ${E}$.`,
    };
}

// S3 Easy MC: which option is a number correctly written in scientific notation?
// Distractors are the usual misconceptions: a mantissa of 45 or 0.45, or a sign flip.
function sciMC(rng) {
    const N = mantissaDigits(rng), E = pick(rng, 2, 6);
    const plain = decStr(N, E - 1), m = decStr(N, -1);
    const q = mcq(rng, rc(rng, [
        `Which is $${plain}$ correctly written in scientific notation?`,
        `Which option correctly writes $${plain}$ in scientific notation?`,
        `Which of these is $${plain}$ in correct scientific notation?`,
        `Choose the correct scientific notation for $${plain}$.`,
        `Which expression is $${plain}$ written correctly in scientific notation?`,
        `Which one is $${plain}$ written in scientific notation?`,
    ]), [
        `$${m} \\times 10^{${E}}$`,
        `$${N} \\times 10^{${E - 1}}$`,
        `$${decStr(N, -2)} \\times 10^{${E + 1}}$`,
        `$${m} \\times 10^{${-E}}$`,
    ]);
    return {
        ...q,
        worked: `$${plain} = ${m} \\times 10^{${E}}$, and only one option has $1 \\le a < 10$ with this value.`,
    };
}

// S4 Hard: multiply or divide two numbers in scientific notation, answer to 2 s.f.
function sciHard(rng) {
    return fromTry(() => {
        const A = mantissaDigits(rng), B = mantissaDigits(rng);
        const e1 = pick(rng, 3, 8), e2 = (rng() < 0.5 ? -1 : 1) * pick(rng, 2, 6);
        const divide = rng() < 0.6;
        // the mantissa as the fraction num/den, and the power of ten
        let num = divide ? A : A * B, den = divide ? B : 100, E = divide ? e1 - e2 : e1 + e2;
        while (num >= 10 * den) { den *= 10; E += 1; }
        while (num < den) { num *= 10; E -= 1; }
        // round the mantissa to 1 d.p. (2 s.f.); a tie is redrawn so the rule is unambiguous
        const scaled = 10 * num;
        const q = Math.floor(scaled / den), rem = scaled - q * den;
        if (2 * rem === den) return null;
        let r = 2 * rem > den ? q + 1 : q;
        const exact = scaled === r * den;
        if (r >= 100) { r = 10; E += 1; }
        const mant = `${Math.floor(r / 10)}.${r % 10}`;
        const a = decStr(A, -1), b = decStr(B, -1);
        const opTex = divide ? '\\div' : '\\times';
        const lead = rc(rng, ['Calculate', 'Work out', 'Evaluate']);
        const tail = rc(rng, [
            'giving your answer in scientific notation, correct to 2 significant figures.',
            'and write your answer in scientific notation to 2 significant figures.',
        ]);
        const question = `${lead} $(${a} \\times 10^{${e1}}) ${opTex} (${b} \\times 10^{${e2}})$, ${tail}`;
        const sign = exact ? '=' : '\\approx';
        return {
            clue: question,
            answer: `${mant}e${E}`, answerDisplay: `$${mant} \\times 10^{${E}}$`,
            worked: `$(${a} \\times 10^{${e1}}) ${opTex} (${b} \\times 10^{${e2}}) ${sign} ${mant} \\times 10^{${E}}$`,
        };
    });
}

// ── Indices: negative and zero index (MA5-IND-C-01) ──────────────────────────
// Indices / negative index, Easy: write b^-n as a fraction or 10^-n as a decimal, or pick the MC answer.
function indicesNegEasy(rng) {
    if (rng() < 0.6) {
        const b = rc(rng, [2, 3, 4, 5, 6, 7]), n = pick(rng, 2, 4), den = b ** n;
        return {
            clue: rc(rng, [
                `Write $${b}^{-${n}}$ as a fraction.`,
                `Express $${b}^{-${n}}$ as a fraction in simplest form.`,
                `Write $${b}^{-${n}}$ as a single fraction.`,
                `Convert $${b}^{-${n}}$ to a fraction.`,
                `Express $${b}^{-${n}}$ as a fraction.`,
                `Write $${b}^{-${n}}$ as a fraction with a positive index.`,
            ]),
            answer: `1/${den}`, answerDisplay: `$\\dfrac{1}{${den}}$`,
            worked: `$${b}^{-${n}} = \\dfrac{1}{${b}^{${n}}} = \\dfrac{1}{${den}}$`,
        };
    }
    if (rng() < 0.5) {
        const n = pick(rng, 2, 5), dec = decStr(1, -n);
        return {
            clue: rc(rng, [
                `Write $10^{-${n}}$ as a decimal.`,
                `Express $10^{-${n}}$ as a decimal.`,
                `Write $10^{-${n}}$ as an ordinary decimal number.`,
                `Convert $10^{-${n}}$ to a decimal.`,
                `Write $10^{-${n}}$ in decimal form.`,
                `Express $10^{-${n}}$ as a decimal number.`,
            ]),
            answer: dec, answerDisplay: `$${dec}$`,
            worked: `$10^{-${n}} = \\dfrac{1}{10^{${n}}} = ${dec}$`,
        };
    }
    // S3 Easy MC: which is b^-n as a fraction (sign and reciprocal misconceptions)
    const b = rc(rng, [2, 3, 4, 5]), n = pick(rng, 2, 3), den = b ** n;
    const q = mcq(rng, rc(rng, [
        `Which is $${b}^{-${n}}$ written as a fraction?`,
        `Which is $${b}^{-${n}}$ as a fraction?`,
        `Which fraction equals $${b}^{-${n}}$?`,
        `Which is the same as $${b}^{-${n}}$?`,
        `Which expression is equal to $${b}^{-${n}}$?`,
        `Which of these equals $${b}^{-${n}}$?`,
    ]), [
        `$\\frac{1}{${den}}$`, `$-${den}$`, `$${den}$`, `$-\\frac{1}{${den}}$`,
    ]);
    return {
        ...q,
        worked: `$${b}^{-${n}} = \\dfrac{1}{${b}^{${n}}} = \\dfrac{1}{${den}}$, so the answer is option (${q.answer}).`,
    };
}

// Indices / negative index, Medium: S2 find k in b^k = 1 / b^n.
function indicesNegMedium(rng) {
    const b = rc(rng, [2, 3, 4, 5, 6, 7, 10]), n = pick(rng, 2, 5), k = -n, den = b ** n;
    return {
        clue: rc(rng, [
            `Find $k$ if $${b}^{k} = \\dfrac{1}{${den}}$.`,
            `Find $k$ if $\\dfrac{1}{${den}} = ${b}^{k}$.`,
            `Given that $${b}^{k} = \\dfrac{1}{${den}}$, find $k$.`,
            `Find the value of $k$ when $${b}^{k} = \\dfrac{1}{${den}}$.`,
            `Determine $k$, given $${b}^{k} = \\dfrac{1}{${den}}$.`,
            `Solve for $k$ in $${b}^{k} = \\dfrac{1}{${den}}$.`,
        ]),
        answer: String(k), answerDisplay: `$k = ${k}$`,
        worked: `$\\dfrac{1}{${den}} = ${b}^{-${n}}$, so $k = ${k}$.`,
    };
}

// Indices / zero index, Easy MC: 3 × 7^0 + (3 × 7)^0 (the zero-index misconceptions).
function indicesZeroMC(rng) {
    const c = pick(rng, 2, 9), b = rc(rng, [2, 3, 5, 7]);
    const correct = c + 1;
    const expr = `${c} \\times ${b}^{0} + (${c} \\times ${b})^{0}`;
    const q = mcq(rng, rc(rng, [
        `Which is the value of $${expr}$?`,
        `Which is equal to $${expr}$?`,
        `Which option is the value of $${expr}$?`,
        `Which is the correct value of $${expr}$?`,
        `Evaluate $${expr}$. Which is the answer?`,
        `Which of these is $${expr}$?`,
    ]), [
        `$${correct}$`, `$${c * b + c}$`, `$0$`, `$2$`,
    ]);
    return {
        ...q,
        worked: `$${b}^{0} = 1$ and $(${c} \\times ${b})^{0} = 1$, so the value is $${c} \\times 1 + 1 = ${correct}$.`,
    };
}

// Indices / zero index, Medium: S2 find k in an identity that needs a zero index.
function indicesZeroMedium(rng) {
    const b = rc(rng, [2, 3, 5, 7]), m = pick(rng, 2, 6);
    const eq = rng() < 0.5
        ? `\\dfrac{${b}^{${m}}}{${b}^{${m}}} = ${b}^{k}`
        : `${b}^{${m}} \\times ${b}^{k} = ${b}^{${m}}`;
    return {
        clue: rc(rng, [
            `Find $k$ if $${eq}$.`,
            `Given that $${eq}$, find $k$.`,
            `Find $k$ so that $${eq}$.`,
            `Determine $k$ if $${eq}$.`,
            `Find the value of $k$ for which $${eq}$.`,
            `If $${eq}$, what is the value of $k$?`,
        ]),
        answer: '0', answerDisplay: '$k = 0$',
        worked: `$${b}^{${m}} \\div ${b}^{${m}} = 1 = ${b}^{0}$, so $k = 0$.`,
    };
}

// ── Algebraic indices (MA5-IND-C-01, MA5-IND-P-01 / P-02) ────────────────────
const LETTERS = ['a', 'x', 'y', 'm', 'p'];

// alg-coefficients, Easy S1: multiply two single terms with coefficients, e.g. 2a^3 × 4a^2 = 8a^5.
// (Division with coefficients was the Easy form; it looked harder than Medium's power of a product.)
function algCoefficientsEasy(rng) {
    const v = rc(rng, LETTERS);
    const c1 = pick(rng, 2, 6), c2 = pick(rng, 2, 6);
    const n = pick(rng, 1, 4), m = pick(rng, 1, 4);
    const left = `${c1}${vp(v, n)}`, right = `${c2}${vp(v, m)}`;
    const c = c1 * c2, e = n + m;
    return {
        clue: rc(rng, [
            `Simplify $${left} \\times ${right}$.`,
            `Find the product of $${left}$ and $${right}$, in simplest form.`,
            `Write $${left} \\times ${right}$ in simplest form.`,
            `Simplify $${left} \\times ${right}$, giving a single term.`,
        ]),
        answer: `${c}${vpPlain(v, e)}`, answerDisplay: `$${c}${vp(v, e)}$`,
        worked: `$${c1} \\times ${c2} = ${c}$ and $${vp(v, n)} \\times ${vp(v, m)} = ${vp(v, e)}$ (add the indices), so the answer is $${c}${vp(v, e)}$.`,
    };
}

// alg-divide, Medium S2: find k in a quotient identity, e.g. 12x^9 ÷ 3x^k = 4x^3, k = 6.
function algDivideMedium(rng) {
    const v = rc(rng, LETTERS);
    const c2 = pick(rng, 2, 5), q = pick(rng, 2, 6), c1 = c2 * q;
    const n = pick(rng, 1, 4), k = pick(rng, 2, 6), m = n + k;
    const id = `${c1}${vp(v, m)} \\div ${c2}${v}^{k} = ${q}${vp(v, n)}`;
    return {
        clue: rc(rng, [
            `Find $k$ if $${id}$.`,
            `Find $k$ if $\\dfrac{${c1}${vp(v, m)}}{${c2}${v}^{k}} = ${q}${vp(v, n)}$.`,
            `Given that $${id}$, find $k$.`,
            `Find the value of $k$ if $${id}$.`,
            `Determine $k$, given $${id}$.`,
            `Find $k$ so that $${id}$.`,
        ]),
        answer: String(k), answerDisplay: `$k = ${k}$`,
        worked: `$${c1} \\div ${c2} = ${q}$ and $${vp(v, m)} \\div ${v}^{k} = ${v}^{${m}-k}$, so $${v}^{${m}-k} = ${vp(v, n)}$ and $k = ${k}$.`,
    };
}

// alg-power, Medium S2: find k in (c x^k)^p × x^m = c^p x^(pk+m), e.g. (2x^k)^3 × x^4 = 8x^19, k = 5.
function algPowerMedium(rng) {
    const v = rc(rng, LETTERS);
    const p = rc(rng, [2, 3]), c = rc(rng, [2, 3]), k = pick(rng, 2, 6), mm = pick(rng, 1, 6);
    const total = p * k + mm, cp = c ** p;
    const id = `(${c}${v}^{k})^{${p}} \\times ${vp(v, mm)} = ${cp}${vp(v, total)}`;
    return {
        clue: rc(rng, [
            `Find $k$ if $${id}$.`,
            `Given that $${id}$, find $k$.`,
            `Find the value of $k$ for which $${id}$.`,
            `Determine $k$ if $${id}$.`,
            `Find $k$ so that $${id}$.`,
            `If $${id}$, what is the value of $k$?`,
        ]),
        answer: String(k), answerDisplay: `$k = ${k}$`,
        worked: `$(${c}${v}^{k})^{${p}} = ${cp}${v}^{${p}k}$, so $${cp}${v}^{${p}k} \\times ${vp(v, mm)} = ${cp}${vp(v, total)}$ and $k = ${k}$.`,
    };
}

// alg-zero, Easy S3 MC: 3x^0 + (3x)^0 with x ≠ 0 (the zero-index misconceptions).
function algZeroMC(rng) {
    const v = rc(rng, ['x', 'a', 'y', 'm']), c = pick(rng, 2, 9);
    const correct = c + 1;
    const expr = `${c}${v}^{0} + (${c}${v})^{0}`;
    const q = mcq(rng, rc(rng, [
        `Given $${v} \\neq 0$, which is the value of $${expr}$?`,
        `Given $${v} \\neq 0$, which is equal to $${expr}$?`,
        `Assuming $${v} \\neq 0$, which is the value of $${expr}$?`,
        `Given $${v} \\neq 0$, which option is the value of $${expr}$?`,
        `Given $${v} \\neq 0$, which is the correct value of $${expr}$?`,
        `Given $${v} \\neq 0$, evaluate $${expr}$. Which is the answer?`,
    ]), [
        `$${correct}$`, `$1$`, `$2$`, `$${2 * c}$`,
    ]);
    return {
        ...q,
        worked: `$${v}^{0} = 1$, so $${c}${v}^{0} = ${c}$ and $(${c}${v})^{0} = 1$, giving $${c} + 1 = ${correct}$.`,
    };
}

// alg-negative, Easy S1 (Path): write c x^-n with positive indices, e.g. 3x^-4 = 3/x^4.
function algNegativeEasy(rng) {
    const v = rc(rng, LETTERS), c = pick(rng, 2, 9), n = pick(rng, 2, 5);
    return {
        clue: rc(rng, [
            `Write $${c}${v}^{-${n}}$ with positive indices.`,
            `Express $${c}${v}^{-${n}}$ with a positive index.`,
            `Write $${c}${v}^{-${n}}$ using positive indices only.`,
            `Rewrite $${c}${v}^{-${n}}$ with positive indices.`,
            `Write $${c}${v}^{-${n}}$ as a fraction with a positive index.`,
            `Simplify $${c}${v}^{-${n}}$, writing the answer with positive indices.`,
        ]),
        answer: `${c}/${vpPlain(v, n)}`, answerDisplay: `$\\dfrac{${c}}{${vp(v, n)}}$`,
        worked: `$${c}${v}^{-${n}} = \\dfrac{${c}}{${v}^{${n}}}$`,
    };
}

// alg-negative, Hard S4 (Path): (p/q)^n ÷ p^s q^-t with positive indices, e.g. (p/q)^3 ÷ pq^-2 = p^2/q.
function algNegativeHard(rng) {
    const [p, q] = rc(rng, [['p', 'q'], ['x', 'y'], ['a', 'b'], ['m', 'k']]);
    const n = pick(rng, 2, 4), s = pick(rng, 1, n - 1), t = pick(rng, 1, n - 1);
    const A = n - s, B = n - t;             // result p^A / q^B, both positive
    const clue = `$\\left(\\dfrac{${p}}{${q}}\\right)^{${n}} \\div ${vp(p, s)} ${q}^{-${t}}$`;
    return {
        clue: rc(rng, [
            `Simplify ${clue}, giving your answer with positive indices.`,
            `Express ${clue} with positive indices only.`,
            `Simplify ${clue}. Write your answer with positive indices.`,
            `Use index laws to simplify ${clue}, writing the result with positive indices.`,
            `Write ${clue} as a single fraction with positive indices.`,
            `Find ${clue} in simplest form, using positive indices.`,
        ]),
        answer: `${vpPlain(p, A)}/${vpPlain(q, B)}`,
        answerDisplay: `$\\dfrac{${vp(p, A)}}{${vp(q, B)}}$`,
        worked: `$${vp(p, A)}${q}^{-${B}} = \\dfrac{${vp(p, A)}}{${vp(q, B)}}$`,
    };
}

// alg-fraction, Medium S3 MC (Path): which is 1 / ⁿ√(x^m) with a fractional index.
function algFractionMC(rng) {
    const v = rc(rng, LETTERS);
    const n = rc(rng, [3, 3, 4]);
    const m = rc(rng, n === 3 ? [2, 4, 5, 7] : [3, 5, 7]);
    const stem = `$\\dfrac{1}{\\sqrt[${n}]{${v}^{${m}}}}$`;
    const q = mcq(rng, rc(rng, [
        `Which is ${stem} written with a fractional index?`,
        `Which is ${stem} written using a fractional index?`,
        `Which expression is ${stem} with a fractional index?`,
        `Which is ${stem} in index form?`,
        `Write ${stem} with a fractional index. Which option is correct?`,
        `Which is ${stem} written as a power of ${v}?`,
    ]), [
        `$${v}^{-\\frac{${m}}{${n}}}$`,
        `$${v}^{\\frac{${m}}{${n}}}$`,
        `$${v}^{-\\frac{${n}}{${m}}}$`,
        `$${v}^{\\frac{${n}}{${m}}}$`,
    ]);
    return {
        ...q,
        worked: `$\\dfrac{1}{\\sqrt[${n}]{${v}^{${m}}}} = ${v}^{-\\frac{${m}}{${n}}}$, so the answer is option (${q.answer}).`,
    };
}

// ── Indices, fractional and comparison (MA5-IND-P-02, Path) ──────────────────
// [p1, s1, p2, s2]: p1^(s1·k) and p2^(s2·k). The bases p1^s1 and p2^s2 differ, so the
// same power k makes the comparison direct: 3^75 = 27^25 > 16^25 = 2^100.
const LARGER_PAIRS = [[3, 3, 2, 4], [2, 5, 5, 2], [5, 3, 2, 7], [3, 2, 2, 3]];
// Hard: which is larger, 3^75 or 2^100 (write both with a common index).
function indicesLargerHard(rng) {
    const [p1, s1, p2, s2] = rc(rng, LARGER_PAIRS);
    const k = rc(rng, [5, 10, 15, 20, 25]);
    const N1 = s1 * k, N2 = s2 * k;
    const B1 = p1 ** s1, B2 = p2 ** s2;
    if (B1 === B2) return null;
    const left = { p: p1, N: N1, B: B1 }, right = { p: p2, N: N2, B: B2 };
    const [L, R] = rng() < 0.5 ? [left, right] : [right, left];
    const big = B1 > B2 ? left : right, small = big === left ? right : left;
    const term = (t) => `${t.p}^{${t.N}}`;
    return {
        clue: rc(rng, [
            `Which is larger, $${term(L)}$ or $${term(R)}$?`,
            `Which is larger: $${term(L)}$ or $${term(R)}$?`,
            `Decide which is greater, $${term(L)}$ or $${term(R)}$.`,
            `Compare $${term(L)}$ and $${term(R)}$. Which is the larger number?`,
            `Which number is larger, $${term(L)}$ or $${term(R)}$?`,
            `State which is larger, $${term(L)}$ or $${term(R)}$.`,
        ]),
        answer: `$${term(big)}$`, answerDisplay: `$${term(big)}$`,
        worked: `$${term(left)} = (${left.B})^{${k}}$ and $${term(right)} = (${right.B})^{${k}}$; since $${big.B} > ${small.B}$, $${term(big)}$ is larger.`,
    };
}

// ── Logarithms (MA5-LOG-P-01): indicial equations with a common base ─────────
// Hard S4: P1^(u·x) × P2^(x+d) = P3 where P1, P2, P3 are powers of p, e.g. 3^(2x) × 27^(x+1) = 81, x = 1/5.
function indicialEquationHard(rng) {
    return fromTry(() => {
        const p = rc(rng, [2, 3, 5]), a = rc(rng, [1, 2]), b = rc(rng, [2, 3]);
        const u = rc(rng, [1, 2, 3]), d = rc(rng, [0, 1, 2]), e = pick(rng, 2, 4);
        const coef = a * u + b, num = e - b * d;      // (a·u + b)·x + b·d = e
        if (num <= 0) return null;
        const g = gcd(num, coef), N = num / g, D = coef / g;
        if (D > 12) return null;
        const P1 = p ** a, P2 = p ** b, P3 = p ** e;
        const ux = u === 1 ? 'x' : `${u}x`, ex2 = d ? `x+${d}` : 'x';
        const ansTex = D === 1 ? `${N}` : `\\dfrac{${N}}{${D}}`;
        const eq = `${P1}^{${ux}} \\times ${P2}^{${ex2}} = ${P3}`;
        return {
            clue: rc(rng, [
                `Solve for $x$: $${eq}$.`,
                `Find $x$ if $${eq}$.`,
                `Solve $${eq}$ for $x$.`,
                `Find the value of $x$ if $${eq}$.`,
                `Solve the equation $${eq}$.`,
                `Determine $x$, given that $${eq}$.`,
            ]),
            answer: D === 1 ? `${N}` : `${N}/${D}`,
            answerDisplay: `$x = ${ansTex}$`,
            worked: `Write both sides as powers of $${p}$: $${p}^{${coef}x${d ? `+${b * d}` : ''}} = ${p}^{${e}}$, so ${coef === 1 ? '' : `$${coef}x = ${num}$, so `}$x = ${ansTex}$.`,
        };
    });
}

// ── Algebra: surds (MA5-IND-P-02, Path) ──────────────────────────────────────
const SQUAREFREE = [2, 3, 5, 6, 7, 10, 11];

// surds-simplify, Medium S1: add and subtract surds in simplest form, e.g. √32 + 3√72 − 2√18 = 16√2.
function surdsSimplifyMedium(rng) {
    return fromTry(() => {
        const r = rc(rng, SQUAREFREE);
        const u1 = pick(rng, 2, 5), u2 = pick(rng, 2, 5), u3 = pick(rng, 2, 5);
        const c1 = pick(rng, 1, 3), c2 = pick(rng, 1, 3), c3 = pick(rng, 1, 3);
        if (new Set([u1, u2, u3]).size < 3) return null; // three different surds, so none cancels or merges by sight
        const T = c1 * u1 + c2 * u2 - c3 * u3;      // coefficient of √r after simplifying
        if (T <= 0) return null;
        const R1 = u1 * u1 * r, R2 = u2 * u2 * r, R3 = u3 * u3 * r;
        const expr = `${surdTerm(c1, R1)} + ${surdTerm(c2, R2)} - ${surdTerm(c3, R3)}`;
        if (T < 2) return null;                      // a coefficient of 1 is left implicit: keep the answer as a·√r
        const ans = surdTerm(T, r);
        return {
            clue: rc(rng, [
                `Simplify $${expr}$, giving your answer in simplest surd form.`,
                `Simplify $${expr}$. Write your answer as a single simplified surd.`,
                `Write $${expr}$ in simplest form.`,
                `Find $${expr}$, giving the answer in simplest form.`,
                `Simplify $${expr}$ by writing each surd in simplest form first.`,
                `Express $${expr}$ as a single surd in simplest form.`,
            ]),
            answer: `${T}√${r}`, answerDisplay: `$${ans}$`,
            worked: `$\\sqrt{${R1}} = ${surdTerm(u1, r)}$, $\\sqrt{${R2}} = ${surdTerm(u2, r)}$ and $\\sqrt{${R3}} = ${surdTerm(u3, r)}$, so the total is $${ans}$.`,
        };
    });
}

// surds-operate, Hard S2 (Path): find k in √k + c√r = d√r, e.g. √k + 2√5 = 5√5 gives k = 45.
function surdsOperateHard(rng) {
    const r = rc(rng, [2, 3, 5, 6, 7]), d = pick(rng, 3, 7), c = pick(rng, 1, d - 2); // d - c >= 2: k = r is trivial
    const g = d - c, k = g * g * r;
    const id = `\\sqrt{k} + ${surdTerm(c, r)} = ${surdTerm(d, r)}`;
    return {
        clue: rc(rng, [
            `Find $k$ if $${id}$.`,
            `Given that $${id}$, find $k$.`,
            `Find the value of $k$ for which $${id}$.`,
            `Determine $k$ if $${id}$.`,
            `Find $k$ so that $${id}$.`,
            `If $${id}$, what is $k$?`,
        ]),
        answer: String(k), answerDisplay: `$k = ${k}$`,
        worked: `$\\sqrt{k} = (${d} - ${c})\\sqrt{${r}} = ${g}\\sqrt{${r}}$, so $k = ${g}^{2} \\times ${r} = ${k}$.`,
    };
}

// ── Export ───────────────────────────────────────────────────────────────────
const easyOr = (rng, a, b) => (rng() < 0.5 ? a(rng) : b(rng));

export const EXAM_OPS = {
    'Rounding': {
        'sci-notation': {
            fn(rng, diff) {
                if (diff === 'Easy') return easyOr(rng, sciEasyDirections, sciMC);
                if (diff === 'Medium') return sciMediumK(rng);
                return sciHard(rng);
            },
            exclusive: false,
        },
    },
    'Indices': {
        'indices-negative': {
            fn(rng, diff) {
                if (diff === 'Easy') return indicesNegEasy(rng);
                if (diff === 'Medium') return indicesNegMedium(rng);
                return null;
            },
            exclusive: false,
        },
        'indices-zero': {
            fn(rng, diff) {
                if (diff === 'Easy') return indicesZeroMC(rng);
                if (diff === 'Medium') return indicesZeroMedium(rng);
                return null;
            },
            exclusive: false,
        },
        'indices-fraction': {
            fn(rng, diff) { return diff === 'Hard' ? indicesLargerHard(rng) : null; },
            exclusive: false,
        },
    },
    'Algebraic Indices': {
        'alg-coefficients': {
            fn(rng, diff) { return diff === 'Easy' ? algCoefficientsEasy(rng) : null; },
            exclusive: false,
        },
        'alg-divide': {
            fn(rng, diff) { return diff === 'Medium' ? algDivideMedium(rng) : null; },
            exclusive: false,
        },
        'alg-power': {
            fn(rng, diff) { return diff === 'Medium' ? algPowerMedium(rng) : null; },
            exclusive: false,
        },
        'alg-zero': {
            fn(rng, diff) { return diff === 'Easy' ? algZeroMC(rng) : null; },
            exclusive: false,
        },
        'alg-negative': {
            fn(rng, diff) {
                if (diff === 'Easy') return algNegativeEasy(rng);
                if (diff === 'Hard') return algNegativeHard(rng);
                return null;
            },
            exclusive: false,
        },
        'alg-fraction': {
            fn(rng, diff) { return diff === 'Medium' ? algFractionMC(rng) : null; },
            exclusive: false,
        },
    },
    'Algebra': {
        'surds-simplify': {
            fn(rng, diff) { return diff === 'Medium' ? surdsSimplifyMedium(rng) : null; },
            exclusive: false,
        },
        'surds-operate': {
            fn(rng, diff) { return diff === 'Hard' ? surdsOperateHard(rng) : null; },
            exclusive: false,
        },
    },
    'Logarithms': {
        'solve': {
            fn(rng, diff) { return diff === 'Hard' ? indicialEquationHard(rng) : null; },
            exclusive: false,
        },
    },
};
