// =============================================================
// generators/topics/number/percentages.js
// Percentages: converting between fractions, decimals and percentages,
// percentages of amounts, increase and decrease, reverse and % change.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3a).
// =============================================================

import { money, moneyAnswer, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { _unitFor } from '../../shared/number.js';
import { _filterTypes, _pickType } from '../../shared/opPicker.js';
import { RETRY, retry } from '../../shared/retry.js';

function percentOfScene(rng, p, W) {
    const n = pickName(rng);
    return rcFresh(rng, [
        { c: `$${p}\\%$ of a class of $${W}$ students passed the test. How many students passed?`, u: 'students' },
        { c: `A bag has $${W}$ marbles and $${p}\\%$ of them are blue. How many blue marbles are there?`, u: 'blue marbles' },
        { c: `${n} answered $${p}\\%$ of the $${W}$ questions on a quiz correctly. How many questions is that?`, u: 'questions' },
        { c: `A tank holds $${W}$ litres and is $${p}\\%$ full. How many litres of water are in the tank?`, u: 'litres' },
        { c: `A town has $${W}$ residents and $${p}\\%$ of them are under 18. How many residents is that?`, u: 'residents' },
        { c: `A school has $${W}$ students and $${p}\\%$ walk to school. How many students walk?`, u: 'students' },
        { c: `${n} has read $${p}\\%$ of a $${W}$-page book. How many pages has ${n} read?`, u: 'pages' },
        { c: `A basketball player takes $${W}$ shots and $${p}\\%$ go in. How many shots go in?`, u: 'shots' },
    ], 'pct-of-scenes');
}

// ============================================================
// PERCENTAGES
// ============================================================
export function genPercentages(rng, diff, allowedOps) {
    return retry(() => genPercentagesOnce(rng, diff, allowedOps), 26);
}

function genPercentagesOnce(rng, diff, allowedOps) {
    const maps = {
        Easy:   { 'find-pct': [0, 2], 'increase-decrease': [1], 'reverse-change': [3] },
        Medium: { 'find-pct': [0, 2], 'increase-decrease': [1, 3] },
        Hard:   { 'reverse-change': [0, 1], 'find-pct': [2], 'increase-decrease': [3, 4] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);

    if (diff === 'Easy') {
        const typeE = _pickType(rng, filtered);
        if (typeE === -1) return null;
        if (typeE === 2 && rng() < 0.35) {
            const shaded = ri(rng, 5, 95);
            return { clue: rc(rng, ['What percentage of the grid is shaded?', 'The hundred-square is partly shaded. What {{concept:percentage}} is shaded?']),
                answer: String(shaded), answerDisplay: `${shaded}%`,
                worked: `$${shaded}$ of the $100$ squares are shaded, so $${shaded}\\%$.`,
                diagram: { type: 'fraction', essential: true, kind: 'grid', shaded } };
        }
        if (typeE === 2) {
            // express "a out of b" as a percentage (b divides 100 → clean %)
            const b = rc(rng, [4, 5, 10, 20, 25, 50, 100]);
            const a = ri(rng, 1, b - 1);
            const pct = a * (100 / b);
            const ph = rc(rng, [
                `What percentage is $${a}$ out of $${b}$?`,
                `Express $${a}$ out of $${b}$ as a percentage`,
                `A student scored $${a}$ out of $${b}$. What percentage is this?`,
                `In a test, $${a}$ of $${b}$ questions were correct. What percentage is that?`,
            ]);
            const worked = `$\\frac{${a}}{${b}} \\times 100 = ${pct}\\%$`;
            return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked };
        }
        if (typeE === 0) {
            const pct = rc(rng, [10, 20, 25, 50, 75]);
            const denominators = { 10: 10, 20: 5, 25: 4, 50: 2, 75: 4 };
            const mult = denominators[pct] || 10;
            const whole = ri(rng, 1, 20) * mult;
            const ans = Math.round((pct / 100) * whole);
            if (whole >= 8 && rng() < 0.4) {
                const sc = percentOfScene(rng, pct, whole);
                return { clue: sc.c, answer: String(ans), answerDisplay: `${ans} ${_unitFor(ans, sc.u)}`, unit: sc.u, worked: `$\\frac{${pct}}{100} \\times ${whole} = ${ans}$` };
            }
            const ph = rc(rng, [
                `Find $${pct}\\%$ of $${whole}$`,
                `Calculate $${pct}\\%$ of $${whole}$`,
                `Determine $${pct}\\%$ of $${whole}$`,
                `What is $${pct}\\%$ of $${whole}$?`,
                `Work out what $${pct}\\%$ of $${whole}$ is.`,
                `Evaluate $${pct}\\%$ of $${whole}$.`,
                `A discount of $${pct}\\%$ is applied to $\\$${whole}$. Find the discount amount.`,
                `$${pct}\\%$ of a class of $${whole}$ students passed. How many students passed?`,
            ]);
            const worked = `$\\frac{${pct}}{100} \\times ${whole} = ${ans}$`;
            return { clue: ph, answer: String(ans), answerDisplay: String(ans), ...moneyAnswer(ph, ans), worked };
        }
        if (typeE === 3) {
            // Reverse change, Easy: find the whole from a friendly percentage, or find a
            // percentage increase/decrease between two whole-number amounts (exact answers).
            if (rng() < 0.5) {
                // pct × (100 / pct) gives a whole number; `part` is then exactly the answer's pct share.
                const pctR = rc(rng, [10, 20, 25, 50]);
                const partR = ri(rng, 2, 20);
                const wholeR = partR * (100 / pctR);     // 10%: ×10, 20%: ×5, 25%: ×4, 50%: ×2
                const phR = rc(rng, [
                    `$${pctR}\\%$ of a number is $${partR}$. What is the number?`,
                    `$${pctR}\\%$ of a number is $${partR}$. Find the number.`,
                    `Find the number if $${pctR}\\%$ of it is $${partR}$.`,
                    `Taking $${pctR}\\%$ of a number gives $${partR}$. What is the original number?`,
                ]);
                return {
                    clue: phR,
                    answer: String(wholeR),
                    answerDisplay: String(wholeR),
                    worked: `$${partR} \\div \\frac{${pctR}}{100} = ${wholeR}$`,
                };
            }
            // Percentage increase or decrease from a friendly pair (old is a multiple of 20,
            // so old × pct / 100 is a whole number and the percentage is the answer).
            const pctC = rc(rng, [10, 20, 25, 50]);
            const oldC = 20 * ri(rng, 1, 5);
            const changeC = (oldC / 20) * (pctC / 5);     // = oldC × pctC / 100, exact
            const up = rng() < 0.5;
            const newC = up ? oldC + changeC : oldC - changeC;
            const worked = up
                ? `$\\frac{${newC} - ${oldC}}{${oldC}} \\times 100 = ${pctC}\\%$`
                : `$\\frac{${oldC} - ${newC}}{${oldC}} \\times 100 = ${pctC}\\%$`;
            const phC = up
                ? rc(rng, [
                    `A price rose from $\\$${oldC}$ to $\\$${newC}$. Find the percentage increase.`,
                    `The cost of a ticket went up from $\\$${oldC}$ to $\\$${newC}$. What is the percentage increase?`,
                    `A bike's price increased from $\\$${oldC}$ to $\\$${newC}$. Calculate the percentage increase.`,
                    `The number of students grew from $${oldC}$ to $${newC}$. What is the percentage increase?`,
                    `A plant grew from $${oldC}$ cm to $${newC}$ cm. Find the percentage increase.`,
                ])
                : rc(rng, [
                    `A price fell from $\\$${oldC}$ to $\\$${newC}$. Find the percentage decrease.`,
                    `The cost of a jacket dropped from $\\$${oldC}$ to $\\$${newC}$. What is the percentage decrease?`,
                    `A tank's water level fell from $${oldC}$ L to $${newC}$ L. Calculate the percentage decrease.`,
                    `The attendance dropped from $${oldC}$ to $${newC}$. Find the percentage decrease.`,
                    `A bag of rice went from $${oldC}$ kg to $${newC}$ kg. Find the percentage decrease.`,
                ]);
            return { clue: phC, answer: String(pctC), answerDisplay: `${pctC}%`, worked };
        }
        // typeE 1: sale-price after discount OR price increase
        if (rng() < 0.4) {
            // price increase variant (adds variety)
            const pctUp = rc(rng, [10, 20, 25, 50]);
            const denomUp = { 10: 10, 20: 5, 25: 4, 50: 2 };
            const wholeUp = ri(rng, 1, 20) * (denomUp[pctUp] || 10);
            const incAns = Math.round(wholeUp * (1 + pctUp / 100));
            const phUp = rc(rng, [
                `A $\\$${wholeUp}$ item is marked up by $${pctUp}\\%$. Find the new price.`,
                `Increase $\\$${wholeUp}$ by $${pctUp}\\%$.`,
                `A price of $\\$${wholeUp}$ rises by $${pctUp}\\%$. What is the new price?`,
                `A $\\$${wholeUp}$ item is marked up by $${pctUp}\\%$. What is its new price?`,
                `An item costing $\\$${wholeUp}$ is marked up by $${pctUp}\\%$. Find its new price.`,
                `Increase the price of $\\$${wholeUp}$ by $${pctUp}\\%$. What is the new price?`,
            ]);
            const incAmt = Math.round(wholeUp * pctUp / 100);
            return { clue: phUp, answer: String(incAns), answerDisplay: `$${money(incAns)}`, worked: `$${pctUp}\\%$ of $${wholeUp} = ${incAmt}$, so $${wholeUp} + ${incAmt} = ${incAns}$` };
        }
        const pctD = rc(rng, [10, 20, 25, 50]);
        const denomD = { 10: 10, 20: 5, 25: 4, 50: 2 };
        const wholeD = ri(rng, 1, 20) * (denomD[pctD] || 10);
        const saleAns = Math.round(wholeD * (1 - pctD / 100));
        const phD = rc(rng, [
            `A $\\$${wholeD}$ item is reduced by $${pctD}\\%$. Find the {{concept:sale price}}.`,
            `Calculate the price after a $${pctD}\\%$ discount on $\\$${wholeD}$.`,
            `A discount of $${pctD}\\%$ is applied to $\\$${wholeD}$. What is the final price?`,
            `A $\\$${wholeD}$ item is reduced by $${pctD}\\%$. What is its sale price?`,
            `A $\\$${wholeD}$ item is discounted by $${pctD}\\%$. Find the {{concept:sale price}}.`,
            `Reduce $\\$${wholeD}$ by $${pctD}\\%$. What is the sale price?`,
        ]);
        const discAmtE = Math.round(wholeD * pctD / 100);
        return { clue: phD, answer: String(saleAns), answerDisplay: `$${money(saleAns)}`, worked: `$${pctD}\\%$ of $${wholeD} = ${discAmtE}$, so $${wholeD} - ${discAmtE} = ${saleAns}$` };
    }
    if (diff === 'Medium') {
        const type = _pickType(rng, filtered);
        if (type === -1) return null;
        if (type === 0) {
            const pct = rc(rng, [5, 10, 15, 20, 30, 35, 40, 60, 65, 70, 80]);
            const candidates = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 250, 300, 400, 500];
            for (let i = 0; i < 25; i++) {
                const whole = rc(rng, candidates);
                const ans = (pct / 100) * whole;
                if (Number.isInteger(ans)) {
                    if (rng() < 0.35) {
                        const sc = percentOfScene(rng, pct, whole);
                        return { clue: sc.c, answer: String(ans), answerDisplay: `${ans} ${_unitFor(ans, sc.u)}`, unit: sc.u, worked: `$${pct}\\% \\times ${whole} = \\frac{${pct}}{100} \\times ${whole} = ${ans}$` };
                    }
                    const ph = rc(rng, [
                        `Find $${pct}\\%$ of $${whole}$`,
                        `Calculate $${pct}\\%$ of $${whole}$`,
                        `Determine $${pct}\\%$ of $${whole}$`,
                        `What is $${pct}\\%$ of $${whole}$?`,
                        `Work out $${pct}\\%$ of $${whole}$.`,
                        `Evaluate $${pct}\\%$ of $${whole}$.`,
                    ]);
                    const worked = `$${pct}\\% \\times ${whole} = \\frac{${pct}}{100} \\times ${whole} = ${ans}$`;
                    return { clue: ph, answer: String(ans), worked };
                }
            }
            return RETRY;
        }
        if (type === 1) {
            // multiples of 20 guarantee integer results for the percentage pool
            const orig = ri(rng, 1, 20) * 20;
            const pct = rc(rng, [5, 10, 15, 20, 25, 40, 50]);
            const ans = Math.round(orig * (100 + pct)) / 100;
            const ctx = rc(rng, ['price', 'value', 'amount', 'score', 'population', 'membership']);
            const ph = rc(rng, [
                `Increase $${orig}$ by $${pct}\\%$`,
                `A ${ctx} of $${orig}$ is increased by $${pct}\\%$. Find the new ${ctx}.`,
                `Calculate the result of increasing $${orig}$ by $${pct}\\%$`,
                `A price of $\\$${orig}$ increases by $${pct}\\%$. Find the new price.`,
                `A score of $${orig}$ is raised by $${pct}\\%$. What is the new score?`,
            ]);
            const multiplier = (100 + pct) / 100;
            const worked = `$${orig} \\times ${multiplier} = ${ans}$`;
            return { clue: ph, answer: String(ans), ...moneyAnswer(ph, ans), worked };
        }
        if (type === 2) {
            const b = rc(rng, [8, 10, 16, 20, 25, 40, 50, 100]);
            const a = ri(rng, 1, b - 1);
            const ans = (a / b) * 100;
            if (!Number.isInteger(ans)) return RETRY;
            const ph = rc(rng, [
                `Express $${a}$ out of $${b}$ as a percentage`,
                `Write $${a}$ out of $${b}$ as a percentage`,
                `$${a}$ out of $${b}$ — calculate the percentage`,
                `What percentage is $${a}$ of $${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), answerDisplay: `${ans}%`, worked: `$\\frac{${a}}{${b}} \\times 100 = ${ans}\\%$` };
        }
        // type 3: decrease/discount — multiples of 20 guarantee integer results
        const origDec = ri(rng, 1, 20) * 20;
        const pctDec = rc(rng, [5, 10, 15, 20, 25, 40, 50]);
        const ansDec = Math.round(origDec * (100 - pctDec)) / 100;
        const ctxDec = rc(rng, ['price', 'salary', 'value', 'cost', 'attendance']);
        // Money contexts carry a dollar sign; attendance is a head count.
        const ctxAmt = ctxDec === 'attendance' ? `$${origDec}$` : `$\\$${origDec}$`;
        const phDec = rc(rng, [
            `Decrease $${origDec}$ by $${pctDec}\\%$`,
            `${ctxDec === 'attendance' ? 'An' : 'A'} ${ctxDec} of ${ctxAmt} is reduced by $${pctDec}\\%$. Find the new ${ctxDec}.`,
            `A $\\$${origDec}$ item is discounted by $${pctDec}\\%$. Find the {{concept:sale price}}.`,
            `Calculate the result of decreasing $${origDec}$ by $${pctDec}\\%$`,
        ]);
        const multDec = (100 - pctDec) / 100;
        return { clue: phDec, answer: String(ansDec), ...moneyAnswer(phDec, ansDec), worked: `$${origDec} \\times ${multDec} = ${ansDec}$` };
    }
    // Hard
    const type = _pickType(rng, filtered);
    if (type === -1) return null;
    if (type === 0) {
        // reverse a percentage increase: find the original
        const orig = ri(rng, 5, 20) * 20;
        const pct = rc(rng, [10, 20, 25, 50]);
        const final = round(orig * (1 + pct / 100), 2);
        const ph = rc(rng, [
            `After a $${pct}\\%$ increase the value is $${final}$. Find the original.`,
            `A quantity increases by $${pct}\\%$ to become $${final}$. Determine the original value.`,
            `The result after a $${pct}\\%$ increase is $${final}$. Calculate the original amount.`,
        ]);
        const multRev = 1 + pct / 100;
        return { clue: ph, answer: String(orig), worked: `$${final} \\div ${multRev} = ${orig}$` };
    }
    if (type === 1) {
        // percentage change given before and after (increase or decrease)
        const orig = ri(rng, 4, 20) * 25;
        const pct = rc(rng, [10, 20, 25, 40, 50]);
        const goUp = rng() < 0.5;
        const newVal = round(orig * (goUp ? 1 + pct / 100 : 1 - pct / 100), 2);
        if (!Number.isInteger(newVal) || newVal <= 0) return RETRY;
        const ph = goUp
            ? rc(rng, [
                `A price rises from $\\$${orig}$ to $\\$${newVal}$. What is the {{concept:percentage increase}}?`,
                `Calculate the {{concept:percentage increase}} from $\\$${orig}$ to $\\$${newVal}$.`,
              ])
            : rc(rng, [
                `A price falls from $\\$${orig}$ to $\\$${newVal}$. What is the {{concept:percentage decrease}}?`,
                `Calculate the {{concept:percentage decrease}} from $\\$${orig}$ to $\\$${newVal}$.`,
              ]);
        const change = Math.abs(newVal - orig);
        return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked: `$\\frac{${change}}{${orig}} \\times 100 = ${pct}\\%$` };
    }
    if (type === 2) {
        // Hard percentages of amounts: a percentage of a percentage, which of two amounts is greater,
        // Sam's error to explain, and a decimal rate on a money amount.
        const k = rng();
        if (k < 0.3) {
            const a = rc(rng, [10, 20, 25, 30, 40, 50, 60, 75]), b = rc(rng, [10, 20, 25, 40, 50, 60, 80]);
            const N = rc(rng, [1000, 2000, 4000, 5000, 8000]);
            const mid = (b / 100) * N, ans = (a / 100) * mid;
            if (!Number.isInteger(ans)) return RETRY;
            const clue = rc(rng, [
                `Find $${a}\\%$ of $${b}\\%$ of $${N}$`,
                `Calculate $${a}\\%$ of $${b}\\%$ of $${N}$`,
                `Work out $${a}\\%$ of $${b}\\%$ of $${N}$`,
                `Find the value of $${a}\\%$ of $${b}\\%$ of $${N}$`,
            ]);
            return { clue, answer: String(ans), worked: `$\\frac{${b}}{100} \\times ${N} = ${mid}$, then $\\frac{${a}}{100} \\times ${mid} = ${ans}$` };
        }
        if (k < 0.55) {
            const p1 = rc(rng, [5, 15, 25, 35, 40, 45, 60, 65, 75, 85]), w1 = rc(rng, [200, 400, 600, 800, 1000]);
            const p2 = rc(rng, [5, 15, 25, 35, 40, 45, 60, 65, 75, 85]), w2 = rc(rng, [200, 400, 600, 800, 1000]);
            const v1 = (p1 * w1) / 100, v2 = (p2 * w2) / 100;
            if (v1 === v2) return RETRY;
            // Work out both amounts, smaller first, so the worked answer ends on the larger one.
            const [[pS, wS, vS], [pG, wG, vG]] = v1 > v2
                ? [[p2, w2, v2], [p1, w1, v1]] : [[p1, w1, v1], [p2, w2, v2]];
            const clue = rc(rng, [
                `Which is greater: $${p1}\\%$ of $${w1}$ or $${p2}\\%$ of $${w2}$? Give the greater amount.`,
                `Find the larger amount, $${p1}\\%$ of $${w1}$ or $${p2}\\%$ of $${w2}$.`,
                `Which amount is larger: $${p1}\\%$ of $${w1}$ or $${p2}\\%$ of $${w2}$? Give the larger amount.`,
                `Give the greater of these two amounts: $${p1}\\%$ of $${w1}$ or $${p2}\\%$ of $${w2}$.`,
            ]);
            return { clue, answer: String(vG), worked: `$\\frac{${pS}}{100} \\times ${wS} = ${vS}$, which is less than $\\frac{${pG}}{100} \\times ${wG} = ${vG}$` };
        }
        if (k < 0.75) {
            const p = rc(rng, [20, 30, 40, 60, 70, 80]), w = rc(rng, [200, 300, 350, 400, 500, 600]);
            const ans = (p * w) / 100;
            const clue = rc(rng, [
                `Sam says $${p}\\%$ of $${w}$ is $${w / 10}$. Explain his error, then find the correct value.`,
                `Sam works out $${p}\\%$ of $${w}$ as $${w / 10}$. Explain the mistake and give the correct value.`,
                `Sam finds $${p}\\%$ of $${w}$ to be $${w / 10}$. Explain his error, then find the correct value.`,
            ]);
            return { clue, answer: String(ans), answerDisplay: `$${ans}$ (Sam found 10%, not ${p}%)`, worked: `Sam found $10\\%$ of $${w}$ instead: $\\frac{${p}}{100} \\times ${w} = ${ans}$` };
        }
        const r = rc(rng, [0.5, 1.5, 2.5, 3.5, 7.5, 12.5]), P = rc(rng, [400, 600, 800, 1200, 2000]);
        const ansR = Math.round((r * P) / 100 * 100) / 100;
        if (!Number.isInteger(ansR)) return RETRY;
        const clueR = `A bank pays interest of $${r}\\%$ per year on $\\$${P}$. How much interest is earned in one year?`;
        return { clue: clueR, answer: String(ansR), ...moneyAnswer(clueR, ansR, { whole: true }),
            worked: `$\\frac{${r}}{100} \\times ${P} = ${ansR}$` };
    }
    if (type === 3) {
        // successive percentage change — multi-step
        const orig = ri(rng, 2, 10) * 100;
        const p1 = rc(rng, [10, 20, 25, 50]);
        const p2 = rc(rng, [10, 20, 25, 50]);
        const dir1 = rng() < 0.5 ? 'increased' : 'decreased';
        const dir2 = rng() < 0.5 ? 'increased' : 'decreased';
        const afterFirst = dir1 === 'increased' ? orig * (1 + p1 / 100) : orig * (1 - p1 / 100);
        const final = dir2 === 'increased' ? afterFirst * (1 + p2 / 100) : afterFirst * (1 - p2 / 100);
        if (!Number.isInteger(final) || final <= 0) return RETRY;
        const ph = rc(rng, [
            `A value of $${orig}$ is ${dir1} by $${p1}\\%$, then ${dir2} by $${p2}\\%$. Find the final value.`,
            `Starting at $${orig}$, a quantity is ${dir1} by $${p1}\\%$ and then ${dir2} by $${p2}\\%$. What is the final amount?`,
        ]);
        return { clue: ph, answer: String(final), worked: `$${orig} \\to ${afterFirst} \\to ${final}$` };
    }
    // type 4: percentage of a percentage (cascading)
    const pct1 = rc(rng, [10, 20, 25, 50]);
    const whole = ri(rng, 4, 20) * 100;
    const partial = (pct1 / 100) * whole;
    const pct2 = rc(rng, [10, 20, 25, 50]);
    const ans2 = (pct2 / 100) * partial;
    if (!Number.isInteger(ans2)) return RETRY;
    const ph = rc(rng, [
        `Find $${pct2}\\%$ of $${pct1}\\%$ of $${whole}$`,
        `Calculate $${pct2}\\%$ of $${pct1}\\%$ of $${whole}$`,
        `Determine $${pct2}\\%$ of $${pct1}\\%$ of $${whole}$`,
    ]);
    return { clue: ph, answer: String(ans2), worked: `$${pct1}\\% \\text{ of } ${whole} = ${partial}$, then $${pct2}\\% \\text{ of } ${partial} = ${ans2}$` };
}
