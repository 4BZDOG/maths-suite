// =============================================================
// generators/topics/number/decimals.js
// Decimals: place value and ordering, and the four operations.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3a).
// =============================================================

import { CALC_VERBS, DIV_VERBS, fixedHU, money, moneyAnswer, rc, ri, round } from '../../genUtils.js';
import { scaledDecimal } from '../../shared/number.js';
import { _filterTypes, _pickType } from '../../shared/opPicker.js';
import { RETRY, retry } from '../../shared/retry.js';

// ============================================================
// DECIMALS
// ============================================================
export function genDecimals(rng, diff, allowedOps) {
    return retry(() => genDecimalsOnce(rng, diff, allowedOps), 21);
}

function genDecimalsOnce(rng, diff, allowedOps) {
    // type → sub-op mapping per difficulty
    const maps = {
        Easy:   { 'add-subtract': [0, 3], 'multiply-divide': [1, 2] },
        Medium: { 'add-subtract': [0, 1, 3], 'multiply-divide': [2, 4] },
        Hard:   { 'multiply-divide': [1, 3, 4], 'add-subtract': [0, 2] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered);
    if (type === -1) return null;

    if (diff === 'Easy') {
        if (type === 0) {
            const twoDigit = rng() < 0.4;
            const a = twoDigit ? ri(rng, 11, 99) / 10 : ri(rng, 1, 9) / 10;
            const b = twoDigit ? ri(rng, 11, 99) / 10 : ri(rng, 1, 9) / 10;
            const ans = round(a + b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `Sarah runs $${a}$ km on Monday and $${b}$ km on Tuesday. How far did she run in total?`,
                    `A jug holds $${a}$ L of water. $${b}$ L more is added. How much water is in the jug?`,
                    `Tom spends $\\$${money(a)}$ on a snack and $\\$${money(b)}$ on a drink. How much did he spend altogether?`,
                    `A plant is $${a}$ m tall and grows another $${b}$ m. What is its new height?`,
                    `Mia walks $${a}$ km, then $${b}$ km more. How far has she walked in total?`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans), worked: `$${a} + ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} + ${b}$`,
                `Add $${a}$ to $${b}$`,
                `Find the sum of $${a}$ and $${b}$`,
                `What is $${a} + ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} + ${b} = ${ans}$` };
        }
        // type 3: decimal subtraction
        if (type === 3) {
            const twoDigit3 = rng() < 0.4;
            const a = twoDigit3 ? ri(rng, 30, 99) / 10 : ri(rng, 3, 9) / 10;
            const b = twoDigit3 ? ri(rng, 10, Math.round(a * 10) - 1) / 10 : ri(rng, 1, Math.round(a * 10) - 1) / 10;
            const bR = round(b, 1);
            const ans = round(a - b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A bottle holds $${a}$ L of juice. $${bR}$ L is poured out. How much remains?`,
                    `A ribbon is $${a}$ m long. A piece of $${bR}$ m is cut off. What length is left?`,
                    `Sam has $\\$${money(a)}$ and spends $\\$${money(bR)}$. How much money is left?`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans), worked: `$${a} - ${bR} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} - ${bR}$`,
                `Subtract $${bR}$ from $${a}$`,
                `Find the difference between $${a}$ and $${bR}$`,
                `What is $${a} - ${bR}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} - ${bR} = ${ans}$` };
        }
        if (type === 1) {
            const a = ri(rng, 1, 9) / 10, b = ri(rng, 2, 9);
            const ans = round(a * b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A bottle holds $${a}$ L. How much do $${b}$ bottles hold?`,
                    `One ribbon is $${a}$ m long. What is the total length of $${b}$ ribbons?`,
                    `A snack costs $\\$${money(a)}$. Find the cost of $${b}$ snacks.`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans), worked: `$${a} \\times ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} \\times ${b}$`,
                `Multiply $${a}$ by $${b}$`,
                `Find the product of $${a}$ and $${b}$`,
                `What is $${a} \\times ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} \\times ${b} = ${ans}$` };
        }
        // type 2: simple division (whole ÷ integer → 1-dp result)
        const b2 = ri(rng, 2, 9);
        const ans2 = ri(rng, 1, 9) / 10;
        const dividend = round(b2 * ans2, 2);
        const ph2 = rc(rng, [
            `${rc(rng, DIV_VERBS)} $${dividend} \\div ${b2}$`,
            `Divide $${dividend}$ by $${b2}$`,
            `What is $${dividend}$ divided by $${b2}$?`,
            `Find the quotient of $${dividend}$ and $${b2}$`,
        ]);
        return { clue: ph2, answer: String(ans2), worked: `$${dividend} \\div ${b2} = ${ans2}$` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            // two-decimal-place addition (a genuine step up from one-dp Easy)
            const a = ri(rng, 105, 999) / 100, b = ri(rng, 105, 999) / 100;
            const ans = round(a + b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A recipe needs $${a}$ kg of flour and $${b}$ kg of sugar. What is the total mass of ingredients?`,
                    `On Monday a shop sold $${a}$ kg of cheese and on Tuesday $${b}$ kg. Find the total sales.`,
                    `Two lengths of timber measure $${a}$ m and $${b}$ m. What is their combined length?`,
                ]);
                return { clue: ctx, answer: String(ans), worked: `$${a} + ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} + ${b}$`,
                `Add $${a}$ to $${b}$`,
                `Find the sum of $${a}$ and $${b}$`,
                `What is $${a} + ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} + ${b} = ${ans}$` };
        }
        if (type === 1) {
            // two-decimal-place subtraction
            const a = ri(rng, 205, 999) / 100, b = ri(rng, 105, Math.floor(a * 100) - 5) / 100;
            const ans = round(a - b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A water tank holds $${a}$ L. $${b}$ L is used. How much remains?`,
                    `A plank is $${a}$ m long. A piece of $${b}$ m is cut off. What length is left?`,
                    `A bag weighs $${a}$ kg. After removing $${b}$ kg of contents, what is the new mass?`,
                ]);
                return { clue: ctx, answer: String(ans), worked: `$${a} - ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} - ${b}$`,
                `Subtract $${b}$ from $${a}$`,
                `Find the difference of $${a}$ and $${b}$`,
                `What is $${a} - ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} - ${b} = ${ans}$` };
        }
        if (type === 2) {
            // two-decimal-place number × small integer (exact, harder than 1dp×1dp)
            const a = ri(rng, 105, 999) / 100, b = ri(rng, 3, 12);
            const ansM = round(a * b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A piece of fabric costs $\\$${money(a)}$ per metre. Find the cost of $${b}$ metres.`,
                    `Each bag weighs $${a}$ kg. What is the total mass of $${b}$ bags?`,
                    `A car uses $${a}$ L of fuel on each trip. How much fuel is used in $${b}$ trips?`,
                ]);
                return { clue: ctx, answer: String(ansM), ...moneyAnswer(ctx, ansM), worked: `$${a} \\times ${b} = ${ansM}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} \\times ${b}$`,
                `Multiply $${a}$ by $${b}$`,
                `Find the product of $${a}$ and $${b}$`,
                `What is $${a} \\times ${b}$?`,
            ]);
            return { clue: ph, answer: String(ansM), worked: `$${a} \\times ${b} = ${ansM}$` };
        }
        if (type === 4) {
            // Medium division with exact terminating answers, built from scaled integers.
            if (rng() < 0.6) {
                // decimal ÷ whole number: a 2 d.p. quotient A/100 times b gives a 2 d.p. dividend.
                const A = ri(rng, 105, 999), b = ri(rng, 2, 9);
                const dvStr = scaledDecimal(A * b, 2);     // e.g. 13.88
                const ansStr = scaledDecimal(A, 2, true);  // e.g. 3.47 (or 3.5)
                if (rng() < 0.3) {
                    const ctx = rc(rng, [
                        `A rope of $${dvStr}$ m is cut into $${b}$ equal pieces. How long is each piece?`,
                        `$${b}$ friends share $\\$${money(A * b / 100)}$ equally. How much does each friend receive?`,
                        `A jug holds $${dvStr}$ L and is poured equally into $${b}$ bottles. How much goes in each bottle?`,
                    ]);
                    return { clue: ctx, answer: ansStr, ...moneyAnswer(ctx, A / 100), worked: `$${dvStr} \\div ${b} = ${ansStr}$` };
                }
                const ph = rc(rng, [
                    `${rc(rng, DIV_VERBS)} $${dvStr} \\div ${b}$`,
                    `Divide $${dvStr}$ by $${b}$`,
                    `What is $${dvStr} \\div ${b}$?`,
                    `Find the quotient of $${dvStr}$ and $${b}$`,
                ]);
                return { clue: ph, answer: ansStr, worked: `$${dvStr} \\div ${b} = ${ansStr}$` };
            }
            // decimal ÷ 0.1 … 0.9 or 0.01: the dividend is q × divisor, so the quotient q is a whole number.
            const DIVISORS = [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [1, 2]];
            const [dn, ddp] = rc(rng, DIVISORS);     // divisor = dn / 10^ddp
            const q = ri(rng, 2, 40);
            const dvStr = scaledDecimal(q * dn, ddp);  // e.g. 4.8, 0.37
            const dStr = scaledDecimal(dn, ddp);       // e.g. 0.4, 0.01
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `How many pieces of $${dStr}$ m can be cut from a $${dvStr}$ m rope?`,
                    `A rope of $${dvStr}$ m is cut into pieces of $${dStr}$ m. How many pieces are there?`,
                    `How many $${dStr}$ L portions can be filled from $${dvStr}$ L of juice?`,
                ]);
                return { clue: ctx, answer: String(q), worked: `$${dvStr} \\div ${dStr} = ${q}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, DIV_VERBS)} $${dvStr} \\div ${dStr}$`,
                `Divide $${dvStr}$ by $${dStr}$`,
                `What is $${dvStr} \\div ${dStr}$?`,
                `Find the quotient of $${dvStr}$ and $${dStr}$`,
            ]);
            return { clue: ph, answer: String(q), worked: `$${dvStr} \\div ${dStr} = ${q}$` };
        }
        // type 3: money-context addition
        const dollars1 = ri(rng, 1, 49);
        const cents1   = rc(rng, [25, 50, 75, 0]);
        const dollars2 = ri(rng, 1, 49);
        const cents2   = rc(rng, [25, 50, 75, 0]);
        const p1 = dollars1 + cents1 / 100;
        const p2 = dollars2 + cents2 / 100;
        const total = round(p1 + p2, 2);
        const ph3 = rc(rng, [
            `A shopper buys items costing $\\$${fixedHU(p1, 2)}$ and $\\$${fixedHU(p2, 2)}$. Find the {{constraint:total}}.`,
            `Add $\\$${fixedHU(p1, 2)}$ and $\\$${fixedHU(p2, 2)}$`,
            `What is the total cost of items priced $\\$${fixedHU(p1, 2)}$ and $\\$${fixedHU(p2, 2)}$?`,
        ]);
        return { clue: ph3, answer: String(total), answerDisplay: `$${fixedHU(total, 2)}`, worked: `$${fixedHU(p1, 2)} + ${fixedHU(p2, 2)} = ${fixedHU(total, 2)}$` };
    }
    // Hard
    if (type === 0) {
        // three-number two-decimal-place addition (single span → harder mental arithmetic)
        const a = ri(rng, 105, 999) / 100, b = ri(rng, 105, 999) / 100, c = ri(rng, 105, 999) / 100;
        const ans = round(a + b + c, 2);
        if (rng() < 0.25) {
            const [ctx, unit] = rc(rng, [
                [`Three parcels weigh $${a}$ kg, $${b}$ kg and $${c}$ kg. Find the total mass.`, 'kg'],
                [`A painter buys $${a}$ L, $${b}$ L and $${c}$ L of paint. How much paint in total?`, 'L'],
                [`Three runners complete times of $${a}$ s, $${b}$ s and $${c}$ s. Find the combined time.`, 's'],
            ]);
            return { clue: ctx, answer: String(ans), answerDisplay: `$${ans}$ ${unit}`, worked: `$${a} + ${b} + ${c} = ${ans}$` };
        }
        const ph = rc(rng, [
            `${rc(rng, CALC_VERBS)} $${a} + ${b} + ${c}$`,
            `Find the sum of $${a}$, $${b}$ and $${c}$`,
            `What is $${a} + ${b} + ${c}$?`,
        ]);
        return { clue: ph, answer: String(ans), worked: `$${a} + ${b} + ${c} = ${ans}$` };
    }
    if (type === 1) {
        // division giving a non-terminating quotient — round to 2 decimal places
        const a = ri(rng, 25, 99) / 10, b = ri(rng, 12, 39) / 10;
        const ans = round(a / b, 2);
        if (rng() < 0.25) {
            // Each context divides two measured quantities, so the answer is a measurement
            // (never a count of sections or recipes, which would have to be whole).
            const [ctx, unit] = rc(rng, [
                [`A rectangular tile has an area of $${a}$ m² and a width of $${b}$ m. Find its length, correct to {{constraint:2 decimal places}}.`, 'm'],
                [`A rope is $${a}$ m long, which is $${b}$ times the length of a second rope. How long is the second rope, correct to {{constraint:2 decimal places}}?`, 'm'],
                [`A journey of $${a}$ km takes $${b}$ hours. Find the average speed in km/h, correct to {{constraint:2 decimal places}}.`, 'km/h'],
            ]);
            return { clue: ctx, answer: String(ans), answerDisplay: `$${ans}$ ${unit}`, worked: `$${a} \\div ${b} = ${ans}$` };
        }
        const ph = rc(rng, [
            `Calculate $${a} \\div ${b}$, giving your answer to {{constraint:2 decimal places}}.`,
            `Divide $${a}$ by $${b}$ and round the answer to {{constraint:2 decimal places}}.`,
            `Find $${a} \\div ${b}$ correct to {{constraint:2 decimal places}}.`,
        ]);
        return { clue: ph, answer: String(ans), worked: `$${a} \\div ${b} = ${ans}$` };
    }
    if (type === 2) {
        // Hard decimal subtraction: a missing addend, how much more, or Sam's error to explain.
        const a = ri(rng, 101, 999) / 100, b = ri(rng, 100, Math.floor(a * 100) - 1) / 100;
        const diffH2 = round(a - b, 2);
        const k2 = rng();
        if (k2 < 0.3) {
            const sumH2 = round(a + b, 2);
            return { clue: `The box hides a decimal. Find it: $${a} + \\square = ${sumH2}$`, answer: String(b),
                worked: `$${sumH2} - ${a} = ${b}$` };
        }
        if (k2 < 0.65) {
            const ctx = rc(rng, [
                `How much more is $${a}$ kg than $${b}$ kg?`,
                `A rope is $${a}$ m long and a second rope is $${b}$ m. By how many metres is the first rope longer?`,
            ]);
            return { clue: ctx, answer: String(diffH2), worked: `$${a} - ${b} = ${diffH2}$` };
        }
        const wrongH2 = round(diffH2 + 0.1, 2);
        return {
            clue: `Sam says $${a} - ${b} = ${wrongH2}$. Explain his error, then give the correct answer.`,
            answer: String(diffH2),
            answerDisplay: `$${diffH2}$ (Sam's answer is 0.1 too large)`,
            worked: `Sam's answer is $0.1$ too large: $${a} - ${b} = ${diffH2}$`,
        };
    }
    if (type === 4) {
        // two-decimal-place number × small integer (exact, larger operands)
        const a = ri(rng, 105, 999) / 100, b = ri(rng, 4, 15);
        const ansH4 = round(a * b, 2);
        if (rng() < 0.25) {
            const ctx = rc(rng, [
                `A plumber charges $\\$${money(a)}$ per minute. Find the cost for $${b}$ minutes of work.`,
                `Each tile is $${a}$ m wide. What is the total width of $${b}$ tiles?`,
                `A jogger runs $${a}$ km each lap. How far in $${b}$ laps?`,
            ]);
            return { clue: ctx, answer: String(ansH4), ...moneyAnswer(ctx, ansH4), worked: `$${a} \\times ${b} = ${ansH4}$` };
        }
        const ph = rc(rng, [
            `${rc(rng, CALC_VERBS)} $${a} \\times ${b}$`,
            `Multiply $${a}$ by $${b}$`,
            `Find the product of $${a}$ and $${b}$`,
            `What is $${a} \\times ${b}$?`,
        ]);
        return { clue: ph, answer: String(ansH4), worked: `$${a} \\times ${b} = ${ansH4}$` };
    }
    // type 3: measurement-cost multiply — ensure len has a decimal part
    const lenTenths = ri(rng, 11, 99);
    if (lenTenths % 10 === 0) return RETRY;
    const len = lenTenths / 10;
    const rate = ri(rng, 2, 15);
    const cost3 = round(len * rate, 2);
    const { unit: unit3, item: item3 } = rc(rng, [
        { unit: 'metre', item: 'fabric' },
        { unit: 'kilogram', item: 'fruit' },
        { unit: 'litre', item: 'paint' },
    ]);
    const ph3h = rc(rng, [
        `$${len}$ ${unit3}s of ${item3} cost $\\$${rate}$ per ${unit3}. Find the total cost.`,
        `Calculate the cost of $${len}$ ${unit3}s of ${item3} at $\\$${rate}$ per ${unit3}.`,
        `Find the total cost of $${len}$ ${unit3}s of ${item3} at $\\$${rate}$ per ${unit3}.`,
    ]);
    return { clue: ph3h, answer: String(cost3), answerDisplay: `$${money(cost3)}`, worked: `$${len} \\times ${rate} = ${cost3}$` };
}
