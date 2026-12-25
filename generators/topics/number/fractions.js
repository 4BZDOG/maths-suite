// =============================================================
// generators/topics/number/fractions.js
// Fractions: simplifying and converting, fractions of amounts, and the
// four operations.
// =============================================================

import { CALC_VERBS, coprimeNum, eqChain, fixedHU, fracStr, gcd, lcm, pickName, rc, rcFresh, ri, round, shuffled, simplify } from '../../genUtils.js';
import { mixedTex } from '../../shared/answers.js';
import { _unitFor, scenesFor } from '../../shared/number.js';
import { _filterTypes, _pickType } from '../../shared/opPicker.js';
import { RETRY, retry } from '../../shared/retry.js';

// ── "Fraction of an amount" scenes ───────────────────────────────────────────
// Each scene gives { c: clue, u: noun for the answer line } and the sizes it suits: a pizza has 6 to
// 12 slices, a class 18 to 30 students. W runs from 6 to 150, and at least three scenes fit any size.
function fractionOfScene(rng, W, num, den) {
    const f = `$\\frac{${num}}{${den}}$`, n = pickName(rng);
    return rcFresh(rng, scenesFor(W, [
        [18, 30, { c: `A class has $${W}$ students. ${f} of them play sport. How many students play sport?`, u: 'students' }],
        [6, 100, { c: `There are $${W}$ marbles in a bag. ${f} of them are red. How many red marbles are there?`, u: 'red marbles' }],
        [6, 12, { c: `A pizza has $${W}$ slices. ${f} of the pizza is eaten. How many slices is that?`, u: 'slices' }],
        [6, 150, { c: `${n} has $${W}$ stickers and gives ${f} of them to a friend. How many stickers does ${n} give away?`, u: 'stickers' }],
        [20, 150, { c: `A farm has $${W}$ animals. ${f} of them are cows. How many cows are there?`, u: 'cows' }],
        [6, 50, { c: `A bag holds $${W}$ lollies. ${n} eats ${f} of them. How many lollies does ${n} eat?`, u: 'lollies' }],
        [30, 150, { c: `A classroom has $${W}$ books. ${f} of them are fiction. How many fiction books is that?`, u: 'books' }],
        [20, 150, { c: `A tank holds $${W}$ litres of water and ${f} of it is used. How many litres are used?`, u: 'litres' }],
        [6, 24, { c: `A team plays $${W}$ games and wins ${f} of them. How many games does the team win?`, u: 'games' }],
        [10, 80, { c: `${n} has $${W}$ pages to read and reads ${f} of them before dinner. How many pages is that?`, u: 'pages' }],
        [40, 150, { c: `$${W}$ people are on a train. ${f} of them get off at the first stop. How many people get off?`, u: 'people' }],
    ]), 'frac-of-scenes');
}

// ============================================================
// FRACTIONS — answers are always integers or simple decimals
// ============================================================
// Easy add / subtract wordings: the calc-verb form, or a question frame, around one maths span.
function _easyFracSumClue(rng, calcVerb, span) {
    return rng() < 0.5 ? `${calcVerb} ${span}` : rc(rng, [
        `What is ${span}?`,
        `Find the sum of ${span}.`,
        `What is the total of ${span}?`,
        `Give the value of ${span}.`,
        `Evaluate ${span}.`,
        `Find ${span}.`,
    ]);
}

export function genFractions(rng, diff, allowedOps) {
    return retry(() => genFractionsOnce(rng, diff, allowedOps), 21);
}

// Hard division with a second idea: a mixed number, a missing factor, or two operations in one calculation.
function hardDivide(rng) {
    const proper = (lo, hi) => { const d = ri(rng, lo, hi); return [coprimeNum(rng, d), d]; };
    const F = ([n, d]) => `\\frac{${n}}{${d}}`, simple = (n, d) => { const f = simplify(n, d); return [f.n, f.d]; };
    const [b, c] = [proper(2, 8), proper(2, 8)], k = rng();
    // The last step of the working: a chain of equal fractions, ending on the answer as a mixed number.
    const end = (n, d) => { const f = simple(n, d); return [F([n, d]), ...(f[1] > 1 && f[1] !== d ? [F(f)] : []), ...(f[0] > f[1] ? [mixedTex(n, d)] : [])].join(' = '); };
    const done = (clue, n, d, worked) => {
        const f = simple(n, d);
        return f[1] > 40 || f[0] > 60 ? RETRY : { clue, answer: fracStr(n, d), answerDisplay: `$${mixedTex(n, d)}$`, worked };
    };
    if (k < 0.4) {
        const w = ri(rng, 1, 4), a = [w * b[1] + b[0], b[1]];
        return done(rc(rng, [
            `Calculate $${mixedTex(...a)} \\div ${F(c)}$. Give your answer in simplest form.`,
            `Divide $${mixedTex(...a)}$ by $${F(c)}$.`,
            `How many times does $${F(c)}$ go into $${mixedTex(...a)}$? Give your answer in simplest form.`,
        ]), a[0] * c[1], a[1] * c[0], `$${mixedTex(...a)} = ${F(a)}$, so $${F(a)} \\times ${F([c[1], c[0]])} = ${end(a[0] * c[1], a[1] * c[0])}$`);
    }
    if (k < 0.65) {
        if (b[0] * c[1] === c[0] * b[1]) return RETRY;
        return done(rc(rng, [
            `Find the missing fraction: $${F(c)} \\times \\square = ${F(b)}$`,
            `$${F(c)}$ of a number is $${F(b)}$. What is the number?`,
            `The product of two numbers is $${F(b)}$. One of them is $${F(c)}$. Find the other.`,
        ]), b[0] * c[1], b[1] * c[0], `Divide: $${F(b)} \\div ${F(c)} = ${F(b)} \\times ${F([c[1], c[0]])} = ${end(b[0] * c[1], b[1] * c[0])}$`);
    }
    const a = proper(2, 6);
    if ([a, b].some(f => f[0] === c[0] && f[1] === c[1])) return RETRY;
    if (k < 0.85) {
        return done(rc(rng, [
            `Evaluate $${F(a)} \\times ${F(b)} \\div ${F(c)}$.`,
            `Work out $${F(a)} \\times ${F(b)} \\div ${F(c)}$ in simplest form.`,
        ]), a[0] * b[0] * c[1], a[1] * b[1] * c[0], `$${F(a)} \\times ${F(b)} \\times ${F([c[1], c[0]])} = ${end(a[0] * b[0] * c[1], a[1] * b[1] * c[0])}$`);
    }
    const q = simple(b[0] * c[1], b[1] * c[0]), l = lcm(a[1], q[1]);
    if (q[1] === 1 || l > 40) return RETRY;
    return done(rc(rng, [
        `Use the order of operations to find $${F(a)} + ${F(b)} \\div ${F(c)}$.`,
        `Evaluate $${F(a)} + ${F(b)} \\div ${F(c)}$.`,
    ]), a[0] * q[1] + q[0] * a[1], a[1] * q[1],
    `Divide first: $${F(b)} \\times ${F([c[1], c[0]])} = ${F(q)}$. Then $${F(a)} + ${F(q)} = ${F([a[0] * l / a[1], l])} + ${F([q[0] * l / q[1], l])} = ${end(a[0] * l / a[1] + q[0] * l / q[1], l)}$`);
}

function genFractionsOnce(rng, diff, allowedOps) {
    const maps = {
        Easy:   { 'fraction-of': [0, 3], 'add-subtract': [1], 'simplify-convert': [2] },
        Medium: { 'add-subtract': [0], 'multiply-divide': [1], 'simplify-convert': [2, 3, 4] },
        Hard:   { 'multiply-divide': [0], 'add-subtract': [1], 'simplify-convert': [2] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered);
    if (type === -1) return null;

    const calcVerb = rc(rng, CALC_VERBS);
    if (diff === 'Easy') {
        if (type === 0) {
            const den = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
            const num = coprimeNum(rng, den);
            const whole = den * ri(rng, 3, 15);
            const ans = (num * whole) / den;
            // 35% chance real-world context. Pair each clue with its noun so the
            // worksheet answer line and answer key can show the unit (e.g.
            // "12 students") instead of a bare number.
            if (rng() < 0.4) {
                const wp = fractionOfScene(rng, whole, num, den);
                return { clue: wp.c, answer: String(ans), answerDisplay: `${ans} ${_unitFor(ans, wp.u)}`, unit: wp.u, worked: `$\\frac{${num}}{${den}} \\times ${whole} = ${ans}$` };
            }
            const ph = rc(rng, [
                `Find $\\frac{${num}}{${den}}$ of $${whole}$`,
                `Calculate $\\frac{${num}}{${den}}$ of $${whole}$`,
                `Determine $\\frac{${num}}{${den}}$ of $${whole}$`,
                `What is $\\frac{${num}}{${den}}$ of $${whole}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$\\frac{${num}}{${den}} \\times ${whole} = ${ans}$` };
        }
        if (type === 1) {
            // ~40% unlike-denominator pairs where one divides the other
            if (rng() < 0.4) {
                const pairs = [[2, 4], [2, 6], [2, 8], [2, 10], [3, 6], [3, 9], [3, 12], [4, 8], [4, 12], [5, 10]];
                const [sd, ld] = rc(rng, pairs);
                const n1 = coprimeNum(rng, sd), n2 = coprimeNum(rng, ld);
                const e1 = n1 * (ld / sd), sumNum = e1 + n2;
                const { n: sn1, d: sd1 } = simplify(sumNum, ld);
                const ans = sd1 === 1 ? String(sn1) : `$\\frac{${sn1}}{${sd1}}$`;
                const inlineAns1 = sd1 === 1 ? String(sn1) : `\\frac{${sn1}}{${sd1}}`;
                const worked = `$${eqChain(`\\frac{${e1}}{${ld}} + \\frac{${n2}}{${ld}}`, `\\frac{${sumNum}}{${ld}}`, inlineAns1)}$`;
                return { clue: _easyFracSumClue(rng, calcVerb, `$\\frac{${n1}}{${sd}} + \\frac{${n2}}{${ld}}$`), answer: ans, worked };
            }
            const den = rc(rng, [3, 4, 5, 6, 8, 10, 12]);
            const n1 = ri(rng, 1, den - 2), n2 = ri(rng, 1, den - n1 - 1);
            const { n: sn1, d: sd1 } = simplify(n1 + n2, den);
            const ans = sd1 === 1 ? String(sn1) : `$\\frac{${sn1}}{${sd1}}$`;
            const inlineAns1 = sd1 === 1 ? String(sn1) : `\\frac{${sn1}}{${sd1}}`;
            const worked = `$${eqChain(`\\frac{${n1}}{${den}} + \\frac{${n2}}{${den}}`, `\\frac{${n1+n2}}{${den}}`, inlineAns1)}$`;
            return { clue: _easyFracSumClue(rng, calcVerb, `$\\frac{${n1}}{${den}} + \\frac{${n2}}{${den}}$`), answer: ans, worked };
        }
        if (type === 2) {
            const den = rc(rng, [4, 6, 8, 9, 10, 12, 14, 15, 18, 20]);
            // Pick a factor that truly divides den (guarantees GCD > 1 after reduction)
            const divisors = [];
            for (let f = 2; f <= den / 2; f++) { if (den % f === 0) divisors.push(f); }
            if (divisors.length === 0) return RETRY;
            const factor = rc(rng, divisors);
            const maxMult = den / factor;
            if (maxMult < 2) return RETRY;
            // k in [1, maxMult-1] ensures num < den (no n/n trivial case)
            const num = factor * ri(rng, 1, maxMult - 1);
            const ans = fracStr(num, den);
            if (den <= 12 && rng() < 0.4) {
                // Shaded fraction model: name the fraction, then simplify.
                const g0 = gcd(num, den);
                const inl = (den / g0) === 1 ? String(num / g0) : `\\frac{${num / g0}}{${den / g0}}`;
                return { clue: rc(rng, ['What fraction of the shape is shaded? Write your answer in {{constraint:simplest form}}.', 'Write the shaded part as a fraction in {{constraint:lowest terms}}.']),
                    answer: ans, worked: `$\\frac{${num}}{${den}} = \\frac{${num}\\div${g0}}{${den}\\div${g0}} = ${inl}$`,
                    diagram: { type: 'fraction', essential: true, kind: rc(rng, ['bar', 'pie']), parts: den, shaded: num } };
            }
            const ph = rc(rng, [
                `Simplify $\\frac{${num}}{${den}}$`,
                `Write $\\frac{${num}}{${den}}$ in its {{constraint:simplest form}}`,
                `Express $\\frac{${num}}{${den}}$ in {{constraint:lowest terms}}`,
                `Reduce $\\frac{${num}}{${den}}$ to its {{constraint:simplest form}}`,
            ]);
            const g = gcd(num, den);
            const inlineSimp = (den/g) === 1 ? String(num/g) : `\\frac{${num/g}}{${den/g}}`;
            return { clue: ph, answer: ans, worked: `$\\frac{${num}}{${den}} = \\frac{${num}\\div${g}}{${den}\\div${g}} = ${inlineSimp}$` };
        }
        // type 3: fraction-of with real-world context
        const den3 = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
        const num3 = coprimeNum(rng, den3);
        const whole3 = den3 * ri(rng, 3, 15);
        const ans3 = (num3 * whole3) / den3;
        const wp3 = fractionOfScene(rng, whole3, num3, den3);
        return { clue: wp3.c, answer: String(ans3), answerDisplay: `${ans3} ${_unitFor(ans3, wp3.u)}`, unit: wp3.u, worked: `$\\frac{${num3}}{${den3}} \\times ${whole3} = ${ans3}$` };
    }

    if (diff === 'Medium') {
        if (type === 0) {
            const d1 = rc(rng, [2, 3, 4, 5, 6, 7]), d2 = rc(rng, [3, 4, 5, 6, 7, 8]);
            const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
            const l = lcm(d1, d2);
            const e1 = n1 * (l / d1), e2 = n2 * (l / d2);
            // ~30% subtraction
            if (rng() < 0.3 && e1 !== e2) {
                const [bigE, smE] = e1 > e2 ? [e1, e2] : [e2, e1];
                const [bigN, bigD, smN, smD] = e1 > e2 ? [n1, d1, n2, d2] : [n2, d2, n1, d1];
                const { n: sn2, d: sd2 } = simplify(bigE - smE, l);
                const ans = sd2 === 1 ? String(sn2) : `$\\frac{${sn2}}{${sd2}}$`;
                const inlineAns2 = sd2 === 1 ? String(sn2) : `\\frac{${sn2}}{${sd2}}`;
                const worked = `LCD $= ${l}$: $${eqChain(`\\frac{${bigE}}{${l}} - \\frac{${smE}}{${l}}`, `\\frac{${bigE-smE}}{${l}}`, inlineAns2)}$`;
                if (rng() < 0.25) {
                    const [big, small] = [`$\\frac{${bigN}}{${bigD}}$`, `$\\frac{${smN}}{${smD}}$`];
                    const [clue, unit] = rc(rng, [
                        [`A tank is ${big} full. Then ${small} of a full tank is drained. What fraction of the tank is still full?`, ''],
                        [`A ribbon is ${big} m long. ${small} m is cut off. What length is left?`, ' m'],
                        [`There is ${big} of a cake left. Jake eats a piece that is ${small} of the whole cake. How much of the cake remains?`, ''],
                    ]);
                    return { clue, answer: ans, answerDisplay: `$${inlineAns2}$${unit}`, worked };
                }
                return { clue: `${calcVerb} $\\frac{${bigN}}{${bigD}} - \\frac{${smN}}{${smD}}$`, answer: ans, worked };
            }
            const { n: sn2, d: sd2 } = simplify(e1 + e2, l);
            const ans = sd2 === 1 ? String(sn2) : `$\\frac{${sn2}}{${sd2}}$`;
            const inlineAns2 = sd2 === 1 ? String(sn2) : `\\frac{${sn2}}{${sd2}}`;
            const worked = `LCD $= ${l}$: $${eqChain(`\\frac{${e1}}{${l}} + \\frac{${e2}}{${l}}`, `\\frac{${e1+e2}}{${l}}`, inlineAns2)}$`;
            if (rng() < 0.25) {
                // A container holds at most one whole, so its wording is used only when the two parts
                // sum to 1 or less (3/4 + 1/3 = 13/12 is physically impossible).
                const fitsContainer = e1 + e2 <= l;
                const [clue, unit] = rc(rng, [
                    [`A recipe uses $\\frac{${n1}}{${d1}}$ cup of sugar and $\\frac{${n2}}{${d2}}$ cup of flour. How much is used in total?`, e1 + e2 > l ? ' cups' : ' cup'],
                    [`Sam walks $\\frac{${n1}}{${d1}}$ km then another $\\frac{${n2}}{${d2}}$ km. What is the total distance?`, ' km'],
                    ...(fitsContainer ? [[`A container is $\\frac{${n1}}{${d1}}$ full. Another $\\frac{${n2}}{${d2}}$ is added. What fraction is now full?`, '']] : []),
                ]);
                const past1 = e1 + e2 > l && sd2 > 1 && `$${inlineAns2} = ${mixedTex(sn2, sd2)}$`;
                return { clue, answer: ans, answerDisplay: `$${mixedTex(sn2, sd2)}$${unit}`, worked: past1 ? `${worked}, and ${past1}` : worked };
            }
            return { clue: `${calcVerb} $\\frac{${n1}}{${d1}} + \\frac{${n2}}{${d2}}$`, answer: ans, worked };
        }
        if (type === 1) {
            const d1 = ri(rng, 2, 10), n1 = coprimeNum(rng, d1);
            const d2 = ri(rng, 2, 10), n2 = coprimeNum(rng, d2);
            const ans = fracStr(n1 * n2, d1 * d2);
            const { n: _mn, d: _md } = simplify(n1 * n2, d1 * d2);
            const _inlineMul = _md === 1 ? String(_mn) : `\\frac{${_mn}}{${_md}}`;
            if (rng() < 0.25) {
                const [clue, unit] = rc(rng, [
                    [`A sheet of paper is $\\frac{${n1}}{${d1}}$ m wide and $\\frac{${n2}}{${d2}}$ m long. What is its area?`, ' m²'],
                    [`A recipe needs $\\frac{${n1}}{${d1}}$ of a cup of milk. You are making $\\frac{${n2}}{${d2}}$ of the recipe. How much milk do you need?`, ' cup'],
                    [`$\\frac{${n1}}{${d1}}$ of the students at a school are girls, and $\\frac{${n2}}{${d2}}$ of the girls play sport. What fraction of all the students are girls who play sport?`, ''],
                ]);
                return { clue, answer: ans, answerDisplay: `$${_inlineMul}$${unit}`, worked: `$${eqChain(`\\frac{${n1} \\times ${n2}}{${d1} \\times ${d2}}`, `\\frac{${n1*n2}}{${d1*d2}}`, _inlineMul)}$` };
            }
            const ph = rc(rng, [
                `${calcVerb} $\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}$`,
                `Multiply $\\frac{${n1}}{${d1}}$ by $\\frac{${n2}}{${d2}}$`,
                `Find the product of $\\frac{${n1}}{${d1}}$ and $\\frac{${n2}}{${d2}}$`,
                `What is $\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}$?`,
            ]);
            return { clue: ph, answer: ans, worked: `$${eqChain(`\\frac{${n1} \\times ${n2}}{${d1} \\times ${d2}}`, `\\frac{${n1*n2}}{${d1*d2}}`, _inlineMul)}$` };
        }
        if (type === 2) {
            // ~35% mixed number → improper fraction variant
            if (rng() < 0.35) {
                const denC = rc(rng, [2, 3, 4, 5, 6, 8]);
                const wholeC = ri(rng, 1, 6);
                const numC = coprimeNum(rng, denC);
                const improperAns = wholeC * denC + numC;
                const ph = rc(rng, [
                    `Convert $${wholeC}\\frac{${numC}}{${denC}}$ to an {{constraint:improper fraction}}`,
                    `Write $${wholeC}\\frac{${numC}}{${denC}}$ as an {{constraint:improper fraction}}`,
                    `Express $${wholeC}\\frac{${numC}}{${denC}}$ as an {{constraint:improper fraction}}`,
                ]);
                return { clue: ph, answer: `$\\frac{${improperAns}}{${denC}}$`, worked: `$${wholeC} \\times ${denC} + ${numC} = ${improperAns}$` };
            }
            const den = rc(rng, [2, 4, 5, 8, 10, 20, 25]);
            const num = ri(rng, 1, den - 1);
            const ans = round(num / den, 4);
            const ph = rc(rng, [
                `Convert $\\frac{${num}}{${den}}$ to a {{constraint:decimal}}`,
                `Express $\\frac{${num}}{${den}}$ as a {{constraint:decimal}}`,
                `Write $\\frac{${num}}{${den}}$ as a {{constraint:decimal number}}`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${num} \\div ${den} = ${ans}$` };
        }
        if (type === 4) {
            // fraction → percentage (denominators that divide 100 → clean %)
            const den = rc(rng, [2, 4, 5, 10, 20, 25, 50]);
            const num = ri(rng, 1, den - 1);
            const pct = num * (100 / den);
            const ph = rc(rng, [
                `Convert $\\frac{${num}}{${den}}$ to a {{concept:percentage}}`,
                `Express $\\frac{${num}}{${den}}$ as a {{concept:percentage}}`,
                `Write $\\frac{${num}}{${den}}$ as a {{concept:percentage}}`,
            ]);
            return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked: `$\\frac{${num}}{${den}} \\times 100 = ${pct}\\%$` };
        }
        // type 3: improper fraction → mixed number
        const denM = rc(rng, [2, 3, 4, 5, 6, 7, 8, 10]);
        const wholeM = ri(rng, 2, 8);
        const numRem = coprimeNum(rng, denM);
        const improper = wholeM * denM + numRem;
        const ph3 = rc(rng, [
            `Write $\\frac{${improper}}{${denM}}$ as a {{constraint:mixed number}}`,
            `Convert $\\frac{${improper}}{${denM}}$ to a {{constraint:mixed number}}`,
            `Express $\\frac{${improper}}{${denM}}$ as a {{constraint:mixed number}}`,
        ]);
        return { clue: ph3, answer: `${wholeM} ${numRem}/${denM}`, answerDisplay: `$${mixedTex(improper, denM)}$`, worked: `$${improper} \\div ${denM} = ${wholeM}$ remainder $${numRem}$` };
    }

    // Hard
    if (type === 0 && rng() < 0.55) return hardDivide(rng);
    if (type === 0) {
        // Build coprime fractions directly: pick d, then pick n from coprime candidates
        const d1 = ri(rng, 3, 12);
        const cops1 = Array.from({ length: d1 - 1 }, (_, i) => i + 1).filter(n => gcd(n, d1) === 1);
        const n1 = rc(rng, cops1);
        const d2 = ri(rng, 3, 12);
        const cops2 = Array.from({ length: d2 - 1 }, (_, i) => i + 1).filter(n => gcd(n, d2) === 1);
        const n2 = rc(rng, cops2);
        const ans = fracStr(n1 * d2, d1 * n2);
        const { n: _dn, d: _dd } = simplify(n1 * d2, d1 * n2);
        const _inlineDiv = _dd === 1 ? String(_dn) : `\\frac{${_dn}}{${_dd}}`;
        if (rng() < 0.2) {
            // Whole pieces only: a rope cut into pieces gives a whole number of pieces, so the
            // answer is the whole part of the quotient (3/5 ÷ 1/4 = 12/5 gives 2 full pieces).
            // The piece must be shorter than the rope (quotient above 1): a piece as long as the rope is not a cut.
            const num = n1 * d2, den = d1 * n2, whole = Math.floor(num / den);
            if (whole >= 1 && num > den) {
                const rn = num - whole * den, g = gcd(rn, den) || 1;
                const mixed = rn === 0 ? `${whole}` : `${whole}\\frac{${rn / g}}{${den / g}}`;
                return { clue: `A rope $\\frac{${n1}}{${d1}}$ m long is cut into full pieces of $\\frac{${n2}}{${d2}}$ m. How many full pieces can be cut?`,
                    answer: String(whole),
                    worked: `$\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}} = \\frac{${num}}{${den}} = ${mixed}$, so ${whole} full ${whole === 1 ? 'piece' : 'pieces'}` };
            }
        }
        const ph = rc(rng, [
            `${calcVerb} $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$`,
            `Divide $\\frac{${n1}}{${d1}}$ by $\\frac{${n2}}{${d2}}$`,
            `Find the quotient of $\\frac{${n1}}{${d1}}$ and $\\frac{${n2}}{${d2}}$`,
            `What is $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$?`,
            `Work out $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$ as a fraction in simplest form.`,
            `Find $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$ and give the answer in simplest form.`,
        ]);
        return { clue: ph, answer: ans, worked: `$${eqChain(`\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}}`, `\\frac{${n1*d2}}{${d1*n2}}`, _inlineDiv)}$` };
    }
    if (type === 1) {
        // Hard add-subtract: a missing fraction, Sam's error to explain, or how much more one person ate.
        const dPoolH = [3, 4, 5, 6, 7, 8, 9, 10, 12];
        const dA = rc(rng, dPoolH), dB = rc(rng, dPoolH.filter(d => d !== dA));
        const nA = coprimeNum(rng, dA), nB = coprimeNum(rng, dB);
        if (nA * dB === nB * dA) return RETRY;
        const [nBig, dBig, nSm, dSm] = nA * dB > nB * dA ? [nA, dA, nB, dB] : [nB, dB, nA, dA];
        const numH = nBig * dSm - nSm * dBig, denH = dBig * dSm;
        const sH = simplify(numH, denH);
        const inlH = sH.d === 1 ? String(sH.n) : `\\frac{${sH.n}}{${sH.d}}`;
        const ansH = fracStr(numH, denH);
        const bigS = `\\frac{${nBig}}{${dBig}}`, smS = `\\frac{${nSm}}{${dSm}}`;
        // Over the lowest common denominator, then subtract the tops: one step a line.
        const lcdH = lcm(dBig, dSm), tBig = nBig * (lcdH / dBig), tSm = nSm * (lcdH / dSm);
        const overH = `\\frac{${tBig}}{${lcdH}} - \\frac{${tSm}}{${lcdH}} = \\frac{${tBig - tSm}}{${lcdH}}`;
        const subH = `$${bigS} - ${smS} = ${overH}${(tBig - tSm) / lcdH === sH.n / sH.d && sH.d === lcdH ? '' : ` = ${inlH}`}$`;
        const kH = rng();
        if (kH < 0.3) {
            const clue = rc(rng, [
                `The box hides a fraction. Find it: $${smS} + \\square = ${bigS}$`,
                `Find the missing fraction: $${smS} + \\square = ${bigS}$`,
                `Find the fraction that completes this sum: $${smS} + \\square = ${bigS}$`,
                `Complete this sum: $${smS} + \\square = ${bigS}$`,
            ]);
            return { clue, answer: ansH, worked: subH };
        }
        if (kH < 0.65 && nBig > nSm && dBig > dSm) {
            // Sam subtracts the tops and the bottoms; his fraction is not the true difference.
            const wrongTop = nBig - nSm, wrongBottom = dBig - dSm;
            const clue = rc(rng, [
                `Sam says $${bigS} - ${smS} = \\frac{${wrongTop}}{${wrongBottom}}$. Explain the error, then give the correct answer.`,
                `Sam works out $${bigS} - ${smS}$ as $\\frac{${wrongTop}}{${wrongBottom}}$. Explain the mistake and find the correct answer.`,
                `Sam gets $\\frac{${wrongTop}}{${wrongBottom}}$ for $${bigS} - ${smS}$. Explain the error and find the correct difference.`,
                `Sam's working gives $${bigS} - ${smS} = \\frac{${wrongTop}}{${wrongBottom}}$. Explain what went wrong, then give the right answer.`,
            ]);
            return { clue, answer: ansH, answerDisplay: `$${inlH}$ (Sam subtracted the numerators and the denominators)`, worked: `Subtract over the common denominator $${lcdH}$: ${subH}` };
        }
        // Two shares of one pizza can't pass a whole; distances can.
        const [clue, unit] = tBig + tSm <= lcdH
            ? rc(rng, [
                [`Ali eats $${bigS}$ of a pizza and Ben eats $${smS}$ of it. How much more did Ali eat than Ben?`, ' of the pizza'],
                [`Ali eats $${bigS}$ of a cake and Ben eats $${smS}$ of it. How much more of the cake did Ali eat?`, ' of the cake'],
                [`Ali eats $${bigS}$ of a pie and Ben eats $${smS}$ of it. What is the difference between their amounts?`, ' of the pie'],
                [`How much more pizza did Ali eat than Ben, if Ali ate $${bigS}$ and Ben ate $${smS}$ of the same pizza?`, ' of the pizza'],
            ])
            : rc(rng, [
                [`Ali walks $${bigS}$ km and Ben walks $${smS}$ km. How much further does Ali walk?`, ' km'],
                [`One plank is $${bigS}$ m long and another is $${smS}$ m long. What is the difference between their lengths?`, ' m'],
                [`Two jugs hold $${smS}$ L and $${bigS}$ L of water. How much more water is in the second jug?`, ' L'],
            ]);
        return { clue, answer: ansH, answerDisplay: `$${inlH}$${unit}`, worked: `Common denominator $${lcdH}$: ${subH}` };
    }
    // type 2 (Hard): compare two fractions as percentages, order three fractions by their
    // percentages, or write a mixed number as a decimal correct to 2 d.p.
    const H2_DENS = [2, 4, 5, 8, 10, 20, 25, 50];   // percentages of these are exact
    const kind2 = rng();
    if (kind2 < 0.4) {
        const d1 = rc(rng, H2_DENS), d2 = rc(rng, H2_DENS);
        const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
        const p1 = n1 * 100 / d1, p2 = n2 * 100 / d2;
        if (p1 === p2) return RETRY;
        const [nL, dL, pL] = p1 > p2 ? [n1, d1, p1] : [n2, d2, p2];
        const [nA, dA, nB, dB] = [n1, d1, n2, d2];
        const clue = rc(rng, [
            `Which is larger, $\\frac{${nA}}{${dA}}$ or $\\frac{${nB}}{${dB}}$? Give the larger one as a percentage.`,
            `Which fraction is greater, $\\frac{${nA}}{${dA}}$ or $\\frac{${nB}}{${dB}}$? Write the greater one as a percentage.`,
        ]);
        return { clue, answer: String(pL), answerDisplay: `${pL}%`,
            worked: `$\\frac{${nL}}{${dL}} \\times 100 = ${pL}$` };
    }
    if (kind2 < 0.7) {
        const fr = [];
        while (fr.length < 3) {
            const d = rc(rng, H2_DENS), n = coprimeNum(rng, d);
            if (fr.some(f => f.p === n * 100 / d)) continue;
            fr.push({ n, d, p: n * 100 / d });
        }
        const show = (fs) => fs.map(f => `\\frac{${f.n}}{${f.d}}`).join(', ');
        fr.sort((x, y) => x.p - y.p);
        const list = show(fr), mixedUp = show(shuffled(rng, fr));
        if (mixedUp === list) return RETRY;
        const clue = rc(rng, [
            `Order these fractions from smallest to largest: $${mixedUp}$`,
            `Arrange $${mixedUp}$ in order, smallest first.`,
        ]);
        return { clue, answer: `$${list}$`, answerDisplay: `$${list}$`,
            worked: `As percentages: ${fr.map(f => `${f.p}%`).join(', ')}` };
    }
    const w = ri(rng, 1, 9), den = rc(rng, [3, 4, 6, 7, 9, 11, 12]), num = coprimeNum(rng, den);
    const val = w + num / den;
    const ans2 = fixedHU(val, 2);
    const clue = rc(rng, [
        `Convert $${w}\\frac{${num}}{${den}}$ to a decimal, correct to 2 decimal places.`,
        `Write $${w}\\frac{${num}}{${den}}$ as a decimal rounded to 2 d.p.`,
    ]);
    return { clue, answer: ans2, answerDisplay: `$${ans2}$`,
        worked: `$${w}\\frac{${num}}{${den}} \\approx ${ans2}$` };
}
