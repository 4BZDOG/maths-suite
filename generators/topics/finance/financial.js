// =============================================================
// generators/topics/finance/financial.js
// Financial Maths: Stage 4 simple and compound interest, markups and GST,
// and the Stage 5 operations (depreciation, compounding periods, wages,
// commission, payment terms, simple versus compound, loans and buy now
// pay later).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3c).
// =============================================================

import { fixedHU, money, rc, ri, round } from '../../genUtils.js';
import { _filterTypes, _pickType, pickOp } from '../../shared/opPicker.js';
import { RETRY, retry } from '../../shared/retry.js';

// ============================================================
// FINANCIAL MATHS (Stage 4 core)
// ============================================================
// Half-up rounding of a money value to the cent. Float error can leave an exact
// half-cent a fraction low (15000 × 0.85³ = 9211.875 printed as 9211.87), so the
// value is cleaned to 12 significant figures before rounding.
function _money2(x) {
    return Math.round(Number((x * 100).toPrecision(12))) / 100;
}

// Exact compound amount in whole cents for principal P (whole dollars), rate r (%)
// and n years: A = P(1 + r/100)^n. Rounded half-up to the nearest cent ONCE, at the
// end (no intermediate rounding). Returns null on an exact half-cent tie so the
// generator never emits a value that float-based checks could round differently.
function _compoundCents(P, r, n) {
    const num = P * Math.pow(100 + r, n);   // cents = num / 100^(n-1)
    const den = Math.pow(100, n - 1);
    let q = Math.floor(num / den);
    while (q * den > num) q--;
    while ((q + 1) * den <= num) q++;
    const rem = num - q * den;
    if (2 * rem === den) return null;
    return rem * 2 > den ? q + 1 : q;
}

function _genFinancialCore(rng, diff, allowedOps, opts = {}) {
    return retry(() => _genFinancialCoreOnce(rng, diff, allowedOps, opts), 21);
}

function _genFinancialCoreOnce(rng, diff, allowedOps, opts = {}) {
    const maps = {
        Easy:   { 'simple-interest': [0], 'gst': [1], 'markup-profit': [2], 'compound-interest': [3] },
        Medium: { 'markup-profit': [0, 2], 'simple-interest': [1], 'gst': [3], 'compound-interest': [4] },
        Hard:   { 'compound-interest': [0], 'markup-profit': [1], 'simple-interest': [2, 3], 'gst': [4] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered);
    if (type === -1) return null;

    if (diff === 'Easy') {
        // Further Easy kinds: two items with GST added, and profit in dollars.
        if (type === 1) {
            const g = rc(rng, ['gst-add', 'gst-two', 'gst-qty']);
            if (g === 'gst-two') return _finEasyMedMore(rng, g);
            if (g === 'gst-qty') return _finExtra(rng, g);
        }
        if (type === 2) {
            const k = rc(rng, ['sell', 'profit', 'profit-many', 'discount']);
            if (k === 'discount') return _finExtra(rng, k);
            if (k !== 'sell') return _finEasyMedMore(rng, k);
        }
        if (type === 0) {
            const P = ri(rng, 2, 20) * 100;
            const r = rc(rng, [5, 10]);
            const t = ri(rng, 1, 3);
            const I = P * r / 100 * t;
            const yrs = `$${t}$ year${t > 1 ? 's' : ''}`;
            const pf = { group: 'simple-interest', text: ' Use $I = Prn$.' };
            const ph = rc(rng, [
                `Calculate the {{concept:simple interest}} on $\\$${P}$ at $${r}\\%$ p.a. for ${yrs}.`,
                `Find the {{concept:simple interest}} earned on $\\$${P}$ invested at $${r}\\%$ per year for ${yrs}.`,
                `Determine the interest on $\\$${P}$ at $${r}\\%$ p.a. for ${yrs}.`,
            ]);
            const worked = `$I = Prn = ${P} \\times \\frac{${r}}{100} \\times ${t} = \\$${I}$`;
            return { formulaHint: pf, clue: ph, answer: String(I), answerDisplay: `$${money(I)}`, worked };
        }
        if (type === 1) {
            const price = ri(rng, 5, 50) * 10;
            const ph = rc(rng, [
                `Find the price after $10\\%$ GST is added to $\\$${price}$`,
                `Calculate the price including $10\\%$ GST for an item costing $\\$${price}$`,
                `A product costs $\\$${price}$ before GST. Find the total price including $10\\%$ GST.`,
                `Find the price of an item costing $\\$${price}$ once $10\\%$ GST is added.`,
                `What is the total cost of a $\\$${price}$ item after adding $10\\%$ GST?`,
                `Add $10\\%$ GST to $\\$${price}$. What is the final price?`,
                `Find the total price of a $\\$${price}$ item once $10\\%$ GST has been added.`,
                `What does a $\\$${price}$ item cost including $10\\%$ GST?`,
                `Work out the price of an item priced at $\\$${price}$ before GST, once $10\\%$ GST is added.`,
                `Find the final price after $10\\%$ GST is charged on $\\$${price}$.`,
                `A shop adds $10\\%$ GST to a $\\$${price}$ order. What is the total to pay?`,
                `Calculate the amount to pay for a $\\$${price}$ purchase after $10\\%$ GST is added.`,
            ]);
            const gstTotal = round(price * 1.1, 2);
            return { clue: ph, answer: String(gstTotal), answerDisplay: `$${money(gstTotal)}`, worked: `$\\$${price} \\times 1.1 = \\$${gstTotal}$` };
        }
        if (type === 3) {
            // compound interest over 2 years, whole-% rate, friendly principal.
            // Worked year by year: P is a multiple of 100, so year 1 is whole dollars
            // and year 2 is exact to the cent.
            const P = ri(rng, 2, 10) * 100, r = rc(rng, [5, 10]);
            const A1 = P * (100 + r) / 100;
            const A = round(_compoundCents(P, r, 2) / 100, 2);
            const pfE = { group: 'compound-interest', text: ' Use $A = P(1+r)^n$.' };
            const phE = rc(rng, [
                `Find the total amount after $\\$${P}$ is invested at $${r}\\%$ p.a. compound interest for $2$ years.`,
                `$\\$${P}$ is invested at $${r}\\%$ p.a. compounded yearly for $2$ years. Find the final value.`,
                `Calculate the final value of $\\$${P}$ compounded at $${r}\\%$ p.a. for $2$ years.`,
                `An amount of $\\$${P}$ earns $${r}\\%$ p.a. compound interest for $2$ years. What is the total amount at the end?`,
                `What is the total amount when $\\$${P}$ is invested at $${r}\\%$ p.a. compound interest for $2$ years?`,
                `Find the total amount on a $\\$${P}$ investment earning $${r}\\%$ p.a. compounded yearly for $2$ years.`,
                `A $\\$${P}$ investment earns $${r}\\%$ p.a. compound interest for $2$ years. Calculate its total amount.`,
            ]);
            return { formulaHint: pfE, clue: phE, answer: String(A), answerDisplay: `$${money(A)}`, worked: `$\\text{Year 1: } ${P} \\times ${1 + r / 100} = \\$${A1}\\; \\text{Year 2: } ${A1} \\times ${1 + r / 100} = \\$${money(A)}$` };
        }
        // type 2: markup → selling price (easy numbers)
        const cost2 = ri(rng, 2, 10) * 10;
        const pct2 = rc(rng, [10, 20, 25, 50]);
        const sell2 = cost2 + cost2 * pct2 / 100;
        const ph2 = rc(rng, [
            `An item costs $\\$${cost2}$. It is marked up by $${pct2}\\%$. Find the selling price.`,
            `Find the selling price of a $\\$${cost2}$ item after a $${pct2}\\%$ mark-up.`,
            `A shopkeeper buys an item for $\\$${cost2}$ and marks it up by $${pct2}\\%$ on cost. What is the selling price?`,
            `Calculate the selling price of an item costing $\\$${cost2}$ after a $${pct2}\\%$ mark-up.`,
            `An item costing $\\$${cost2}$ is marked up by $${pct2}\\%$. What is the selling price?`,
            `A $\\$${cost2}$ item is sold after a $${pct2}\\%$ mark-up is added to its cost. Determine the selling price.`,
            `What is the selling price of a product whose cost is $\\$${cost2}$, after a $${pct2}\\%$ mark-up?`,
            `The cost price of a product is $\\$${cost2}$. A mark-up of $${pct2}\\%$ is applied. Find the selling price.`,
        ]);
        return { clue: ph2, answer: String(sell2), answerDisplay: `$${money(sell2)}`, worked: `$\\$${cost2} \\times ${1 + pct2 / 100} = \\$${sell2}$` };
    }
    if (diff === 'Medium') {
        // Further Medium kinds: the percentage discount, and two GST-inclusive items.
        if (type === 2) {
            const m = rc(rng, ['base', 'pct-discount', 'profit-pct']);
            if (m === 'pct-discount') return _finEasyMedMore(rng, m);
            if (m === 'profit-pct') return _finExtra(rng, m);
        }
        if (type === 3) {
            const m = rc(rng, ['base', 'gst-two-pre', 'gst-qty-pre']);
            if (m === 'gst-two-pre') return _finEasyMedMore(rng, m);
            if (m === 'gst-qty-pre') return _finExtra(rng, m);
        }
        if (type === 0) {
            const cost = ri(rng, 5, 20) * 10;
            const pctProfit = rc(rng, [10, 20, 25, 50]);
            const sell = round(cost * (1 + pctProfit / 100), 2);
            if (!Number.isInteger(sell)) return RETRY;
            const ph = rc(rng, [
                `Find the selling price: cost $\\$${cost}$, mark-up $${pctProfit}\\%$ on cost`,
                `An item costs $\\$${cost}$. Calculate the selling price after a $${pctProfit}\\%$ mark-up on cost.`,
                `Determine the selling price of a $\\$${cost}$ item marked up by $${pctProfit}\\%$ on cost.`,
                `Find the selling price of a $\\$${cost}$ item after a $${pctProfit}\\%$ mark-up is added to its cost.`,
                `Calculate the selling price when a $${pctProfit}\\%$ mark-up on cost is added to a cost price of $\\$${cost}$.`,
                `A trader's cost price is $\\$${cost}$. Working out a $${pctProfit}\\%$ mark-up on cost gives the selling price. What is it?`,
                `Find the selling price after a $${pctProfit}\\%$ mark-up on a cost price of $\\$${cost}$.`,
                `Apply a mark-up of $${pctProfit}\\%$ on cost to a $\\$${cost}$ cost price. What is the selling price?`,
                `A product cost $\\$${cost}$ to buy. It is sold at a $${pctProfit}\\%$ mark-up on cost. Find the selling price.`,
            ]);
            return { clue: ph, answer: String(sell), answerDisplay: `$${money(sell)}`, worked: `$\\$${cost} \\times ${1 + pctProfit / 100} = \\$${sell}$` };
        }
        if (type === 1) {
            const P = ri(rng, 2, 12) * 1000, r = rc(rng, [4, 5, 6, 8, 10]), t = ri(rng, 1, 4);
            const I = P * r / 100 * t;
            const yrs = `$${t}$ year${t > 1 ? 's' : ''}`;
            const pf = { group: 'simple-interest', text: ' Use $I = Prn$.' };
            const ph = rc(rng, [
                `Calculate the {{concept:simple interest}} on $\\$${P}$ at $${r}\\%$ p.a. for ${yrs}.`,
                `Find the {{concept:simple interest}} earned on a $\\$${P}$ investment at $${r}\\%$ p.a. over ${yrs}.`,
                `Determine the interest on $\\$${P}$ at $${r}\\%$ per annum for ${yrs}.`,
            ]);
            const workedSI = `$I = Prn = ${P} \\times \\frac{${r}}{100} \\times ${t} = \\$${I}$`;
            return { formulaHint: pf, clue: ph, answer: String(I), answerDisplay: `$${money(I)}`, worked: workedSI };
        }
        if (type === 2) {
            // discount → sale price
            const orig = ri(rng, 4, 20) * 25;
            const pctOff = rc(rng, [10, 15, 20, 25, 30, 50]);
            const sale = round(orig * (1 - pctOff / 100), 2);
            if (!Number.isInteger(sale)) return RETRY;
            const ph = rc(rng, [
                `A $\\$${orig}$ item is discounted by $${pctOff}\\%$. Find the {{concept:sale price}}.`,
                `An item originally priced at $\\$${orig}$ is on sale at $${pctOff}\\%$ off. What is the sale price?`,
                `Calculate the sale price of a $\\$${orig}$ item after a $${pctOff}\\%$ discount.`,
            ]);
            return { clue: ph, answer: String(sale), answerDisplay: `$${money(sale)}`, worked: `$\\$${orig} \\times ${1 - pctOff / 100} = \\$${sale}$` };
        }
        if (type === 4) {
            // compound interest over 3–4 years at a low whole-% rate, cents answers.
            // Half the time ask for the total amount A; half the time the interest
            // earned I = A − P.
            const P = ri(rng, 2, 20) * 100, r = rc(rng, [2, 3, 4, 5, 6]), n = ri(rng, 3, 4);
            const cents = _compoundCents(P, r, n);
            if (cents === null) return RETRY;
            const A = round(cents / 100, 2);
            const I = round((cents - P * 100) / 100, 2);
            const pfM = { group: 'compound-interest', text: ' Use $A = P(1+r)^n$.' };
            if (rng() < 0.5) {
                const phA = rc(rng, [
                    `Calculate the total amount after compound interest: $\\$${P}$ at $${r}\\%$ p.a. for $${n}$ years.`,
                    `$\\$${P}$ is invested at $${r}\\%$ p.a. compound interest for $${n}$ years. Find the final value.`,
                    `Find the final value of $\\$${P}$ compounded at $${r}\\%$ p.a. for $${n}$ years.`,
                    `$\\$${P}$ is invested at $${r}\\%$ p.a. compounded yearly for $${n}$ years. Determine the total amount.`,
                    `A $\\$${P}$ deposit grows at $${r}\\%$ p.a. compound interest for $${n}$ years. What is the closing balance?`,
                    `Find the value of $\\$${P}$ invested for $${n}$ years at $${r}\\%$ p.a., compounded yearly.`,
                ]);
                return { formulaHint: pfM, clue: phA, answer: String(A), answerDisplay: `$${money(A)}`, worked: `$A = ${P} \\times ${1 + r / 100}^{${n}} = \\$${money(A)}$` };
            }
            const phI = rc(rng, [
                `Calculate the {{concept:interest earned}} on $\\$${P}$ invested at $${r}\\%$ p.a. compounded yearly for $${n}$ years.`,
                `How much {{concept:compound interest}} does $\\$${P}$ earn at $${r}\\%$ p.a. over $${n}$ years?`,
                `Find the {{concept:interest earned}} on $\\$${P}$ at $${r}\\%$ p.a. compound interest for $${n}$ years.`,
                `How much {{concept:compound interest}} does $\\$${P}$ build up at $${r}\\%$ p.a., compounded yearly, over $${n}$ years?`,
                `Work out the interest earned on $\\$${P}$ at $${r}\\%$ p.a., compounded yearly, for $${n}$ years.`,
            ]);
            return { formulaHint: pfM, clue: phI, answer: String(I), answerDisplay: `$${money(I)}`, worked: `$A = ${P} \\times ${1 + r / 100}^{${n}} = \\$${money(A)}\\; I = A - P = ${money(A)} - ${P} = \\$${money(I)}$` };
        }
        // type 3: GST-exclusive — find pre-GST price
        const gstInclusive = ri(rng, 5, 30) * 11;
        const preGst = round(gstInclusive / 1.1, 2);
        if (!Number.isInteger(preGst)) return RETRY;
        const ph3 = rc(rng, [
            `A price including $10\\%$ GST is $\\$${gstInclusive}$. Find the {{concept:pre-GST}} price.`,
            `An item costs $\\$${gstInclusive}$ including $10\\%$ GST. What was the price {{constraint:before}} GST?`,
            `The price including $10\\%$ GST is $\\$${gstInclusive}$. Calculate the pre-GST price.`,
            `An item costs $\\$${gstInclusive}$ including $10\\%$ GST. Find the {{concept:pre-GST}} price.`,
            `Work out the price {{constraint:before}} GST of an item costing $\\$${gstInclusive}$ including $10\\%$ GST.`,
            `What is the pre-GST price of an item that costs $\\$${gstInclusive}$ including $10\\%$ GST?`,
            `Find the pre-GST price of an item that costs $\\$${gstInclusive}$ with $10\\%$ GST included.`,
            `An invoice totals $\\$${gstInclusive}$ with $10\\%$ GST included. What is the pre-GST amount?`,
            `Remove the $10\\%$ GST from $\\$${gstInclusive}$ to find the pre-GST price.`,
            `A shop displays $\\$${gstInclusive}$ for an item with $10\\%$ GST included. Find its pre-GST price.`,
            `Find the pre-GST price of a product that costs $\\$${gstInclusive}$ including $10\\%$ GST.`,
            `The total cost of a service, with $10\\%$ GST included, is $\\$${gstInclusive}$. Find the pre-GST cost.`,
        ]);
        return { clue: ph3, answer: String(preGst), answerDisplay: `$${money(preGst)}`, worked: `$\\$${gstInclusive} \\div 1.1 = \\$${preGst}$` };
    }
    // Hard
    if (type === 4) return _finExtra(rng, rc(rng, ['disc-gst', 'gst-qty-disc']));
    if (type === 1) {
        const m = rc(rng, ['base', 'profit-reverse', 'markup-qty']);
        if (m === 'profit-reverse') return _finExtra(rng, m);
        if (m === 'markup-qty') return _finExtra(rng, m);
    }
    if (type === 0) {
        const pfH = { group: 'compound-interest', text: ' Use $A = P(1+r)^n$.' };
        if (rng() < 0.5) {
            // Reverse: the final amount is given, find the principal. P is a multiple of
            // 100, so A is exact to the cent for every rate / year pair below.
            const [r, t] = rc(rng, [[10, 2], [20, 2], [5, 2], [8, 2], [10, 3]]);
            const P = ri(rng, 2, 20) * 100;
            const A = round(P * Math.pow(1 + r / 100, t), 2);
            if (Math.abs(A * 100 - Math.round(A * 100)) > 1e-6) return RETRY;
            const yrsH = `$${t}$ years`;
            const ph = rc(rng, [
                `An investment earns $${r}\\%$ p.a. compound interest for ${yrsH}. Its total amount at the end is $\\$${money(A)}$. Find the {{concept:principal}} (the amount originally invested).`,
                `After ${yrsH} at $${r}\\%$ p.a. compound interest, an investment is worth $\\$${money(A)}$. Calculate the original amount invested.`,
                `$\\$${money(A)}$ is the total amount after ${yrsH} of compound interest at $${r}\\%$ p.a. Find the {{concept:principal}}.`,
                `What sum of money, invested at $${r}\\%$ p.a. compound interest for ${yrsH}, grows to $\\$${money(A)}$? Find the {{concept:principal}}.`,
                `A lump sum earns $${r}\\%$ p.a. compound interest over ${yrsH} and is then worth $\\$${money(A)}$. How much was originally invested?`,
            ]);
            return { formulaHint: pfH, clue: ph, answer: String(P), answerDisplay: `$${money(P)}`,
                worked: `$P = \\dfrac{A}{(1+r)^n} = \\dfrac{${money(A)}}{${1 + r / 100}^{${t}}} = \\$${money(P)}$` };
        }
        // Compare two accounts: the same principal and time at two rates, the difference in interest.
        const P = ri(rng, 2, 20) * 500, t = ri(rng, 2, 3);
        const [rHi, rLo] = rc(rng, [[10, 5], [8, 4], [10, 6], [6, 4]]);
        const cHi = _compoundCents(P, rHi, t), cLo = _compoundCents(P, rLo, t);
        if (cHi === null || cLo === null) return RETRY;
        const gap = round((cHi - cLo) / 100, 2);
        const ph = rc(rng, [
            `Account X pays $${rHi}\\%$ p.a. compound interest and Account Y pays $${rLo}\\%$ p.a. compound interest. Each account starts with $\\$${P}$ and is left for $${t}$ years. How much more interest does the better account earn? Give your answer to the nearest cent.`,
            `$\\$${P}$ is invested for $${t}$ years. Option 1 pays $${rHi}\\%$ p.a. compound interest and Option 2 pays $${rLo}\\%$ p.a. compound interest. Find the difference in the interest earned, to the nearest cent.`,
            `Two savers each invest $\\$${P}$ for $${t}$ years. Saver A earns $${rHi}\\%$ p.a. compound interest and Saver B earns $${rLo}\\%$ p.a. compound interest. How much more interest does Saver A earn than Saver B? Give your answer to the nearest cent.`,
            `A bank offers $${rHi}\\%$ p.a. or $${rLo}\\%$ p.a. compound interest on $\\$${P}$ held for $${t}$ years. Find how much extra interest the higher rate earns, to the nearest cent.`,
        ]);
        return { formulaHint: pfH, clue: ph, answer: money(gap), answerDisplay: `$${money(gap)}`,
            worked: `$A_1 = ${P}(1 + ${rHi / 100})^{${t}} = \\$${money(cHi / 100)}$; $A_2 = ${P}(1 + ${rLo / 100})^{${t}} = \\$${money(cLo / 100)}$; difference $= \\$${money(gap)}$` };
    }
    if (type === 1) {
        const kind = rc(rng, ['pct', 'reverse', 'markup-discount', 'bulk']);
        if (kind !== 'pct') return _markupHardMore(rng, kind);
        // percentage profit given cost and selling price
        const cost = ri(rng, 2, 15) * 100;
        const pct = rc(rng, [5, 10, 20, 25, 50]);
        const sell = round(cost + cost * pct / 100, 2);
        const ph = rc(rng, [
            `An item costs $\\$${cost}$ and sells for $\\$${sell}$. Calculate the {{concept:percentage profit}}.`,
            `Find the {{concept:percentage profit}}: cost $\\$${cost}$, selling price $\\$${sell}$.`,
            `Determine the profit percentage given a cost of $\\$${cost}$ and a selling price of $\\$${sell}$.`,
            `Work out the {{concept:percentage profit}} when an item costing $\\$${cost}$ sells for $\\$${sell}$.`,
            `A shop buys an item for $\\$${cost}$ and sells it for $\\$${sell}$. Calculate the profit percentage.`,
            `A shopkeeper pays $\\$${cost}$ for an item and sells it for $\\$${sell}$. Find the {{concept:percentage profit}}.`,
            `What is the {{concept:percentage profit}} on an item bought for $\\$${cost}$ and sold for $\\$${sell}$?`,
            `An item bought for $\\$${cost}$ is sold for $\\$${sell}$. What percentage profit was made on the cost?`,
            `Calculate the percentage profit on cost when a $\\$${cost}$ item is sold for $\\$${sell}$.`,
            `A $\\$${cost}$ cost price and a $\\$${sell}$ selling price give what percentage profit?`,
            `What percentage profit does a trader make, selling an item for $\\$${sell}$ after buying it for $\\$${cost}$?`,
            `Find the percentage profit on an item whose cost price is $\\$${cost}$ and whose selling price is $\\$${sell}$.`,
        ]);
        return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked: `$\\text{Profit} = \\$${sell} - \\$${cost} = \\$${sell - cost}$. $\\frac{${sell - cost}}{${cost}} \\times 100 = ${pct}\\%$` };
    }
    if (type === 2) {
        // simple interest with harder numbers and a wider rate pool
        // Multi-step: the total to repay or the total value (principal + simple interest),
        // so the clue is a loan or investment context, not the Medium "interest on" wording.
        const P = ri(rng, 2, 20) * 500, r = rc(rng, [4, 6, 7, 8, 12, 15]), t = ri(rng, 2, 5);
        const I = P * r / 100 * t;
        if (!Number.isInteger(I)) return RETRY;
        const total = P + I;
        const yrsT = `$${t}$ year${t > 1 ? 's' : ''}`;
        const pfT = { group: 'simple-interest', text: ' Use $I = Prn$ and add $P$.' };
        const phT = rc(rng, [
            `A loan of $\\$${P}$ charges $${r}\\%$ simple interest per year for ${yrsT}. Find the total amount to repay (principal plus interest).`,
            `Mia borrows $\\$${P}$ at $${r}\\%$ p.a. simple interest for ${yrsT}. How much must she repay altogether?`,
            `Find the total value of a $\\$${P}$ investment earning $${r}\\%$ p.a. simple interest over ${yrsT}.`,
            `$\\$${P}$ is borrowed for ${yrsT} at $${r}\\%$ p.a. simple interest. Calculate the total repayment.`,
            `A $\\$${P}$ loan with $${r}\\%$ p.a. simple interest runs for ${yrsT}. What is the total owed at the end?`,
            `Work out the {{constraint:total}} paid back on a $\\$${P}$ loan charging $${r}\\%$ p.a. simple interest over ${yrsT}.`,
            `A $\\$${P}$ investment earns $${r}\\%$ p.a. simple interest for ${yrsT}. What is its total value at the end?`,
            `Find the total owed on a $\\$${P}$ loan at $${r}\\%$ p.a. simple interest after ${yrsT}.`,
        ]);
        const workedT = `$I = Prn = ${P} \\times \\frac{${r}}{100} \\times ${t} = \\$${I}$; total $= ${P} + ${I} = \\$${total}$`;
        return { formulaHint: pfT, clue: phT, answer: String(total), answerDisplay: `$${money(total)}`, worked: workedT };
    }
    // type 3: inverse simple interest — find the rate or the time
    {
        const P = ri(rng, 2, 16) * 500, r = rc(rng, [4, 5, 6, 8, 10]), t = ri(rng, 2, 5);
        const I = P * r / 100 * t;
        if (!Number.isInteger(I)) return RETRY;
        const yrs = `$${t}$ year${t > 1 ? 's' : ''}`;
        if (rng() < 0.5) {
            // find the rate — clue carries no percentage so it is unambiguous
            const ph = rc(rng, [
                `An investment of $\\$${P}$ earns $\\$${I}$ {{concept:simple interest}} over ${yrs}. Find the annual interest {{concept:rate}}.`,
                `$\\$${P}$ earns $\\$${I}$ in {{concept:simple interest}} after ${yrs}. What is the annual {{concept:rate}}?`,
            ]);
            return { clue: ph, answer: String(r), answerDisplay: `${r}%`, worked: `$r = \\frac{${I}}{${P} \\times ${t}} \\times 100 = ${r}\\%$` };
        }
        // find the time — clue carries the rate but no "for N years" phrasing
        const ph = rc(rng, [
            `How many years will it take for $\\$${P}$ at $${r}\\%$ p.a. {{concept:simple interest}} to earn $\\$${I}$?`,
            `$\\$${P}$ is invested at $${r}\\%$ p.a. {{concept:simple interest}}. Find the time (in years) needed to earn $\\$${I}$.`,
        ]);
        return { clue: ph, answer: String(t), answerDisplay: `${t} years`, worked: `$n = \\frac{${I}}{${P} \\times ${r / 100}} = \\frac{${I}}{${P * r / 100}} = ${t}$ years` };
    }
}

// Further Stage 4 kinds. Each has its own maths (a quantity, a second percentage, a
// reverse step), so the variety guard counts it as a new kind and a band of ten mixes enough.
function _finExtra(rng, kind) {
    if (kind === 'gst-qty') {
        const n = rc(rng, [2, 3, 4, 5]), P = ri(rng, 2, 20) * 5;
        const item = rc(rng, [['cap', 'caps'], ['book', 'books'], ['lamp', 'lamps'], ['meal', 'meals']]);
        const total = round(n * P * 1.1, 2);
        return { clue: rc(rng, [
            `Each ${item[0]} costs $\\$${P}$ before GST. Find the total cost of $${n}$ ${item[1]} including $10\\%$ GST.`,
            `Before GST, $${n}$ ${item[1]} cost $\\$${P}$ each. What is the total to pay once $10\\%$ GST is added?`,
            `A shop sells $${n}$ ${item[1]} at $\\$${P}$ each plus $10\\%$ GST. Find the total price.`,
        ]), answer: String(total), answerDisplay: `$${money(total)}`,
            worked: `$${n} \\times \\$${P} = \\$${n * P}$, then $\\$${n * P} \\times 1.1 = \\$${money(total)}$` };
    }
    if (kind === 'discount') {
        // a quantity and a percentage off the total: the maths differs from a single-item sale
        const n = rc(rng, [2, 3, 4, 5]), P = ri(rng, 2, 40) * 5, r = rc(rng, [10, 20, 25, 50]);
        const save = round(n * P * r / 100, 2);
        return { clue: rc(rng, [
            `$${n}$ identical items cost $\\$${P}$ each. The total is marked $${r}\\%$ off. How much is saved?`,
            `A shop sells $${n}$ items at $\\$${P}$ each and takes $${r}\\%$ off the total. Find the discount in dollars.`,
            `Find the saving when $${n}$ items priced at $\\$${P}$ each are sold at $${r}\\%$ off the total.`,
        ]), answer: String(save), answerDisplay: `$${money(save)}`,
            worked: `Total $= ${n} \\times \\$${P} = \\$${n * P}$, and the discount is $${r}\\%$ of $\\$${n * P} = \\$${money(save)}$` };
    }
    if (kind === 'profit-pct') {
        const C = ri(rng, 2, 20) * 20, pct = rc(rng, [10, 20, 25, 50]), S = C * (100 + pct) / 100;
        return { clue: rc(rng, [
            `A shop buys an item for $\\$${C}$ and sells it for $\\$${S}$. Find the profit as a percentage of the cost price.`,
            `An item costs $\\$${C}$ and is sold for $\\$${S}$. What is the percentage profit, based on the cost price?`,
            `A trader pays $\\$${C}$ for a product and sells it for $\\$${S}$. Calculate the profit as a percentage of the cost.`,
        ]), answer: String(pct), answerDisplay: `$${pct}\\%$`,
            worked: `Profit $= \\$${S} - \\$${C} = \\$${S - C}$, so the profit is $\\dfrac{${S - C}}{${C}} \\times 100 = ${pct}\\%$ of the cost price` };
    }
    if (kind === 'gst-qty-pre') {
        const n = rc(rng, [2, 3, 4]), u = ri(rng, 2, 20) * 10, T = n * u * 11 / 10;
        return { clue: rc(rng, [
            `${n} identical items cost $\\$${T}$ in total, including $10\\%$ GST. Find the price of one item before GST.`,
            `A total of $\\$${T}$ is paid for ${n} items, including $10\\%$ GST. What is the pre-GST price of one item?`,
            `${n} identical items come to $\\$${T}$ with $10\\%$ GST included. Find the cost of one item before GST.`,
        ]), answer: String(u), answerDisplay: `$${money(u)}`,
            worked: `$\\$${T} \\div 1.1 = \\$${n * u}$, then $\\$${n * u} \\div ${n} = \\$${u}$` };
    }
    if (kind === 'gst-qty-disc') {
        // n items before GST, a percentage off the total, then GST on the reduced total
        const n = rc(rng, [2, 3, 4, 5]), P = ri(rng, 2, 20) * 10, d = rc(rng, [10, 20, 25]);
        const pre = round(n * P * (100 - d) / 100, 2), total = round(pre * 1.1, 2);
        return { clue: rc(rng, [
            `$${n}$ identical items cost $\\$${P}$ each before GST. The total is then reduced by $${d}\\%$. Find the final amount to pay, including $10\\%$ GST.`,
            `A shop sells $${n}$ items at $\\$${P}$ each plus GST. It takes $${d}\\%$ off the total. What is the final price, including $10\\%$ GST?`,
            `Find the total to pay, including $10\\%$ GST, for $${n}$ items priced at $\\$${P}$ each before GST, after a $${d}\\%$ discount on the total.`,
        ]), answer: money(total), answerDisplay: `$${money(total)}`,
            worked: `Total before GST $= ${n} \\times \\$${P} = \\$${n * P}$; after $${d}\\%$ off, $\\$${money(pre)}$; then $\\$${money(pre)} \\times 1.1 = \\$${money(total)}$` };
    }
    if (kind === 'disc-gst') {
        const P = ri(rng, 2, 40) * 10, d = rc(rng, [10, 20, 25]);
        const sale = round(P * (100 - d) / 100, 2), final = round(sale * 1.1, 2);
        return { clue: rc(rng, [
            `A $\\$${P}$ item is reduced by $${d}\\%$. Find the final price, including $10\\%$ GST.`,
            `An item priced at $\\$${P}$ is discounted by $${d}\\%$. What is the total to pay, including $10\\%$ GST?`,
            `A shop takes $${d}\\%$ off a $\\$${P}$ product. Find the final price, including $10\\%$ GST.`,
        ]), answer: money(final), answerDisplay: `$${money(final)}`,
            worked: `Sale price $= \\$${P} \\times \\dfrac{${100 - d}}{100} = \\$${money(sale)}$; then $\\$${money(sale)} \\times 1.1 = \\$${money(final)}$` };
    }
    if (kind === 'markup-qty') {
        // n items marked up by a percentage: the total selling price of all of them
        const n = rc(rng, [2, 3, 4, 5]), C = ri(rng, 2, 20) * 20, m = rc(rng, [10, 20, 25, 50]);
        const each = C * (100 + m) / 100, total = n * each;
        return { clue: rc(rng, [
            `A shop buys $${n}$ identical items for $\\$${C}$ each and marks every one up by $${m}\\%$ on cost. Find the total selling price of all $${n}$ items.`,
            `Each of $${n}$ items costs $\\$${C}$. The shop adds $${m}\\%$ to the cost of every item and sells them all. What is the total income?`,
            `A retailer marks up $${n}$ items costing $\\$${C}$ each by $${m}\\%$. Find the total amount received for all $${n}$ items.`,
        ]), answer: String(total), answerDisplay: `$${money(total)}`,
            worked: `Each item sells for $\\$${C} \\times \\dfrac{${100 + m}}{100} = \\$${money(each)}$, so $${n} \\times \\$${money(each)} = \\$${money(total)}$` };
    }
    // profit-reverse: the cost price from the selling price and a percentage profit on cost
    const C = ri(rng, 2, 20) * 20, pct = rc(rng, [10, 20, 25, 50]), S = C * (100 + pct) / 100;
    return { clue: rc(rng, [
        `An item is sold for $\\$${S}$, making a profit of $${pct}\\%$ on its cost price. Find the cost price.`,
        `A trader sells a product for $\\$${S}$ and makes a $${pct}\\%$ profit on the cost. What was the cost price?`,
        `After a $${pct}\\%$ profit on the cost price, an item sells for $\\$${S}$. Find the original cost.`,
    ]), answer: String(C), answerDisplay: `$${money(C)}`,
        worked: `Sale price $= \\dfrac{${100 + pct}}{100} \\times$ cost, so cost $= \\$${S} \\div \\dfrac{${100 + pct}}{100} = \\$${C}$` };
}

// Easy and Medium, further kinds. 'gst-two': two pre-GST prices, the total with GST.
// 'profit': profit in dollars. 'profit-many': profit on several items bought and sold
// at unit prices. 'pct-discount': the percentage off from an old and a sale price.
// 'gst-two-pre': two GST-inclusive prices, the total before GST.
function _finEasyMedMore(rng, kind) {
    const [x, y] = rc(rng, [['cap', 'scarf'], ['book', 'pen set'], ['lamp', 'globe'], ['meal', 'drink']]);
    if (kind === 'gst-two') {
        const a = ri(rng, 2, 20) * 10, b = ri(rng, 1, 10) * 10, tot = (a + b) * 11 / 10;
        return { clue: rc(rng, [
            `A ${x} costs $\\$${a}$ and a ${y} costs $\\$${b}$, before GST. Find the total price including $10\\%$ GST.`,
            `Before GST, a ${x} is $\\$${a}$ and a ${y} is $\\$${b}$. What is the total cost once $10\\%$ GST is added?`,
        ]), answer: String(tot), answerDisplay: `$${money(tot)}`,
            worked: `$\\$${a} + \\$${b} = \\$${a + b}$, then $\\$${a + b} \\times 1.1 = \\$${tot}$` };
    }
    if (kind === 'profit') {
        const c = ri(rng, 2, 20) * 5, s = c + ri(rng, 1, 10) * 5;
        return { clue: rc(rng, [
            `A shop buys a ${x} for $\\$${c}$ and sells it for $\\$${s}$. How much profit does it make?`,
            `A ${x} that cost the shop $\\$${c}$ is sold for $\\$${s}$. Find the profit.`,
        ]), answer: String(s - c), answerDisplay: `$${money(s - c)}`,
            worked: `Profit $=$ selling price $-$ cost price $= \\$${s} - \\$${c} = \\$${s - c}$` };
    }
    if (kind === 'profit-many') {
        const n = ri(rng, 3, 12), c = ri(rng, 2, 9), s = c + ri(rng, 1, 5);
        return { clue: rc(rng, [
            `Tom buys $${n}$ ${x}s for $\\$${c}$ each and sells them all for $\\$${s}$ each. Find his total profit.`,
            `A stall buys $${n}$ ${x}s at $\\$${c}$ each and sells every one for $\\$${s}$. What is the total profit?`,
        ]), answer: String(n * (s - c)), answerDisplay: `$${money(n * (s - c))}`,
            worked: `Profit on one $= \\$${s} - \\$${c} = \\$${s - c}$, so the total is $${n} \\times \\$${s - c} = \\$${n * (s - c)}$` };
    }
    if (kind === 'pct-discount') {
        const orig = ri(rng, 2, 20) * 20, pct = rc(rng, [10, 20, 25, 30, 40, 50]), sale = orig * (100 - pct) / 100;
        return { clue: rc(rng, [
            `A ${x} marked at $\\$${orig}$ is on sale for $\\$${sale}$. What percentage discount is this?`,
            `The price of a ${x} drops from $\\$${orig}$ to $\\$${sale}$ in a sale. Find the percentage discount.`,
        ]), answer: String(pct), answerDisplay: `${pct}%`,
            worked: `Discount $= \\$${orig} - \\$${sale} = \\$${orig - sale}$, and $\\frac{${orig - sale}}{${orig}} \\times 100 = ${pct}\\%$` };
    }
    // gst-two-pre
    const a = 11 * ri(rng, 2, 30), b = 11 * ri(rng, 1, 15), pre = (a + b) / 1.1;
    return { clue: rc(rng, [
        `A ${x} costs $\\$${a}$ and a ${y} costs $\\$${b}$, both including $10\\%$ GST. What is the total price before GST?`,
        `Including $10\\%$ GST, a ${x} is $\\$${a}$ and a ${y} is $\\$${b}$. Find their total price before GST.`,
    ]), answer: String(Math.round(pre)), answerDisplay: `$${money(Math.round(pre))}`,
        worked: `$\\$${a} + \\$${b} = \\$${a + b}$ including GST, then $\\$${a + b} \\div 1.1 = \\$${Math.round(pre)}$` };
}

// Markup Hard, further kinds: the cost price from a marked-up selling price, the profit
// after a markup then a discount, and the percentage profit on a bulk purchase.
function _markupHardMore(rng, kind) {
    const item = rc(rng, ['jacket', 'lamp', 'backpack', 'pair of boots', 'watch']);
    if (kind === 'reverse') {
        const cost = ri(rng, 2, 30) * 20;
        const pct = rc(rng, [20, 25, 30, 40, 50, 60]);
        const sell = cost * (100 + pct) / 100;
        const clue = rc(rng, [
            `A shop sells a ${item} for $\\$${sell}$. This price includes a $${pct}\\%$ markup on the cost price. Find the cost price.`,
            `After a $${pct}\\%$ markup on cost, a ${item} sells for $\\$${sell}$. What did the ${item} cost the shop?`,
            `A retailer adds $${pct}\\%$ to the cost price of a ${item} and sells it for $\\$${sell}$. Find the cost price.`,
        ]);
        return { clue, answer: String(cost), answerDisplay: `$${money(cost)}`,
            worked: `Selling price $= ${100 + pct}\\%$ of cost, so cost $= \\$${sell} \\div ${(100 + pct) / 100} = \\$${cost}$` };
    }
    if (kind === 'markup-discount') {
        const cost = ri(rng, 2, 20) * 20;
        const [m, d] = rc(rng, [[25, 10], [40, 10], [50, 20], [50, 25], [60, 25], [80, 20], [100, 25]]);
        const marked = cost * (100 + m) / 100;
        const final = round(marked * (100 - d) / 100, 2);
        const profit = round(final - cost, 2);
        const clue = rc(rng, [
            `A shop buys a ${item} for $\\$${cost}$, marks it up by $${m}\\%$, then sells it at a $${d}\\%$ discount. Find the profit.`,
            `A ${item} costs a retailer $\\$${cost}$. The retailer adds a $${m}\\%$ markup, then offers $${d}\\%$ off the marked price. How much profit is made?`,
            `A ${item} bought for $\\$${cost}$ is marked up $${m}\\%$ and later sold with a $${d}\\%$ discount. Calculate the profit.`,
        ]);
        return { clue, answer: money(profit), answerDisplay: `$${money(profit)}`,
            worked: `Marked price $= ${cost} \\times ${(100 + m) / 100} = \\$${marked}$; sale price $= ${marked} \\times ${(100 - d) / 100} = \\$${money(final)}$; profit $= ${money(final)} - ${cost} = \\$${money(profit)}$` };
    }
    // bulk: buy n items for one total, sell each at a set price
    const n = rc(rng, [20, 24, 30, 40, 50]);
    const c = rc(rng, [4, 8, 12, 16, 20]);
    const pct = rc(rng, [25, 50, 75]);
    const each = c * (100 + pct) / 100;
    const things = rc(rng, ['caps', 'mugs', 'T-shirts', 'notebooks']);
    const clue = rc(rng, [
        `A trader buys $${n}$ ${things} for $\\$${n * c}$ altogether and sells every one for $\\$${each}$. Find the {{concept:percentage profit}}.`,
        `A stall pays $\\$${n * c}$ for $${n}$ ${things} and sells each for $\\$${each}$. What percentage profit is made on the cost?`,
    ]);
    return { clue, answer: String(pct), answerDisplay: `${pct}%`,
        worked: `Cost of one $= ${n * c} \\div ${n} = \\$${c}$; profit on one $= ${each} - ${c} = \\$${each - c}$; $\\frac{${each - c}}{${c}} \\times 100 = ${pct}\\%$` };
}

// ---- Financial Stage 5 operations ---------------------------
// ---- Simple vs compound interest (MA5-FIN-C-02, Core, up to 3 years) ----
// Simple interest P·r·n; compound value by repeated multiplication, rounded to the
// cent once (_compoundCents). Easy: both for 2 years. Medium: the gap, or which of
// two options earns more. Hard: the first whole year compound overtakes a higher
// simple rate, or which of two offers is better over n years.
function _simpleVsCompound(rng, diff) {
    const cents = (x) => money(x / 100);
    if (diff === 'Easy') {
        const P = ri(rng, 2, 20) * 100;
        const r = rc(rng, [4, 5, 8, 10]);
        const A2 = _compoundCents(P, r, 2);
        if (A2 === null) return null;
        const siC = P * r * 2;
        const ciC = A2 - P * 100;
        return { clue: rc(rng, [
            `$\\$${P}$ is invested at $${r}\\%$ p.a. for $2$ years. Find the {{concept:simple interest}} and the {{concept:compound interest}} (compounded yearly).`,
            `Calculate the simple interest and the yearly compound interest earned on $\\$${P}$ invested at $${r}\\%$ p.a. for $2$ years.`,
            `Compare the simple and compound interest on $\\$${P}$ at $${r}\\%$ p.a. over $2$ years. Find both amounts of interest.`,
            `A $\\$${P}$ deposit earns $${r}\\%$ p.a. for $2$ years. Find the {{concept:simple interest}}, then the {{concept:compound interest}} if interest is compounded yearly.`,
            `Find the simple interest and the compound interest (compounded yearly) on $\\$${P}$ at $${r}\\%$ p.a. for $2$ years.`,
            `What interest does $\\$${P}$ earn over $2$ years at $${r}\\%$ p.a.: simple interest, and then compound interest compounded yearly?`,
            `Work out the simple interest and the compound interest (compounded yearly) earned by $\\$${P}$ invested for $2$ years at $${r}\\%$ p.a.`,
            `A savings account pays $${r}\\%$ p.a. On a $\\$${P}$ deposit left for $2$ years, find the simple interest and the yearly compound interest.`,
            `Tara puts $\\$${P}$ into an account paying $${r}\\%$ p.a. for $2$ years. Find the simple interest, then the compound interest if it is compounded yearly.`,
            `Find how much simple interest and how much yearly compound interest $\\$${P}$ earns in $2$ years when the rate is $${r}\\%$ p.a.`,
            `Over $2$ years, $\\$${P}$ earns interest at $${r}\\%$ p.a. Find the simple interest, and the compound interest compounded yearly.`,
            `Compare two ways of earning on $\\$${P}$ at $${r}\\%$ p.a. for $2$ years: find the simple interest, and the compound interest compounded yearly.`,
            `An investment of $\\$${P}$ grows at $${r}\\%$ p.a. for $2$ years. Find its simple interest and its compound interest (compounded yearly).`,
        ]), answer: `SI=${cents(siC)}, CI=${cents(ciC)}`,
            answerDisplay: `$\\text{SI} = \\$${cents(siC)}, \\; \\text{CI} = \\$${cents(ciC)}$`,
            worked: `$SI = ${P} \\times \\frac{${r}}{100} \\times 2 = ${cents(siC)}$; $CI = ${P}\\left(1 + \\frac{${r}}{100}\\right)^2 - ${P} = ${cents(ciC)}$` };
    }
    if (diff === 'Medium') {
        const P = ri(rng, 2, 20) * 100;
        const r = rc(rng, [3, 4, 5, 6, 8, 10, 12]);
        const n = rc(rng, [2, 3]);
        const A = _compoundCents(P, r, n);
        if (A === null) return null;
        const siC = P * r * n;
        if (rng() < 0.5) {
            // the gap between compound and simple interest
            const gap = (A - P * 100) - siC;
            return { clue: rc(rng, [
                `$\\$${P}$ is invested at $${r}\\%$ p.a. for $${n}$ years. Find the difference between the compound interest (compounded yearly) and the simple interest. Give your answer to the nearest cent.`,
                `How much more interest does $\\$${P}$ earn over $${n}$ years at $${r}\\%$ p.a. compounded yearly than with simple interest? Round to the nearest cent.`,
                `Find the difference between yearly compound interest and simple interest on $\\$${P}$ at $${r}\\%$ p.a. over $${n}$ years. Give the answer to the nearest cent.`,
                `Find how much more interest yearly compounding earns than simple interest on $\\$${P}$ at $${r}\\%$ p.a. for $${n}$ years. Round to the nearest cent.`,
                `Calculate the extra interest from compounding yearly, rather than paying simple interest, on $\\$${P}$ at $${r}\\%$ p.a. for $${n}$ years. Give the answer to the nearest cent.`,
                `For $\\$${P}$ invested at $${r}\\%$ p.a. over $${n}$ years, find the compound interest minus the simple interest (compounded yearly). Round to the nearest cent.`,
            ]), answer: cents(gap), answerDisplay: `$\\$${cents(gap)}$`,
                worked: `Compound: $${P}\\left(1 + \\frac{${r}}{100}\\right)^{${n}} = \\$${cents(A)}$; simple: $${P} \\times \\frac{${r}}{100} \\times ${n} = \\$${cents(siC)}$; difference $= \\$${cents(gap)}$` };
        }
        // which option earns more: A simple at rA, B compound at rB (same principal and period)
        const rates = [4, 5, 6, 8, 10];
        const rA = rc(rng, rates);
        let rB = rc(rng, rates);
        while (rB === rA) rB = rc(rng, rates);
        const simpleTotal = P * 100 + P * rA * n;
        const compoundTotal = _compoundCents(P, rB, n);
        if (compoundTotal === null || compoundTotal === simpleTotal) return null;
        const d = Math.abs(compoundTotal - simpleTotal);
        const w = compoundTotal > simpleTotal ? 'B' : 'A';
        return { clue: rc(rng, [
            `Option A pays simple interest at $${rA}\\%$ p.a. and Option B pays compound interest at $${rB}\\%$ p.a., compounded yearly. Each option starts with $\\$${P}$ and runs for $${n}$ years. Which option earns more, and by how much? Round to the nearest cent.`,
            `Two investments of $\\$${P}$ run for $${n}$ years. Option A earns simple interest at $${rA}\\%$ p.a.; Option B earns compound interest at $${rB}\\%$ p.a. Which option earns more, and by how much? Round to the nearest cent.`,
            `Which earns more interest over $${n}$ years on $\\$${P}$: Option A, simple interest at $${rA}\\%$ p.a., or Option B, compound interest at $${rB}\\%$ p.a. (compounded yearly)? Give the difference to the nearest cent.`,
            `Option A is simple interest at $${rA}\\%$ p.a. and Option B is compound interest at $${rB}\\%$ p.a. (compounded yearly). Both start with $\\$${P}$ and last $${n}$ years. Which option earns more, and by how much? Round to the nearest cent.`,
            `Option A pays simple interest at $${rA}\\%$ p.a. Option B pays compound interest at $${rB}\\%$ p.a., compounded yearly. Each is held for $${n}$ years on a $\\$${P}$ deposit. Which is better, and by how much? Round to the nearest cent.`,
            `Which earns more on $\\$${P}$ over $${n}$ years? Option A pays simple interest at $${rA}\\%$ p.a., and Option B pays compound interest at $${rB}\\%$ p.a., compounded yearly. Give the difference to the nearest cent.`,
        ]), answer: `Option ${w}, ${cents(d)}`,
            answerDisplay: `$\\text{Option ${w}}, \\$${cents(d)}$`,
            worked: `A: $${P} + ${P} \\times \\frac{${rA}}{100} \\times ${n} = \\$${cents(simpleTotal)}$; B: $${P}\\left(1 + \\frac{${rB}}{100}\\right)^{${n}} = \\$${cents(compoundTotal)}$; difference $= \\$${cents(d)}$` };
    }
    // Hard
    if (rng() < 0.5) {
        // first whole year in which compound interest (rC, yearly) exceeds simple interest (rS > rC)
        let found = null;
        for (let tries = 0; tries < 80 && !found; tries++) {
            // compound grows exponentially, so it only overtakes a simple rate a little
            // above it: a compound rate of 8–15% against a simple rate 1–4 points higher
            const rC = rc(rng, [8, 10, 12, 15]);
            const rS = rC + ri(rng, 1, 4);
            const P = ri(rng, 1, 10) * 100;
            for (let yr = 1; yr <= 10; yr++) {
                const A = _compoundCents(P, rC, yr);
                if (A === null) break;
                if (A - P * 100 > P * rS * yr) {
                    if (yr >= 2) found = { rS, rC, P, yr };
                    break;
                }
            }
        }
        if (!found) return null;
        const { rS, rC, P, yr } = found;
        const ciPrev = _compoundCents(P, rC, yr - 1) - P * 100;
        const ciCur = _compoundCents(P, rC, yr) - P * 100;
        return { clue: rc(rng, [
            `Option A pays simple interest at $${rS}\\%$ p.a. Option B pays compound interest at $${rC}\\%$ p.a., compounded yearly. Both start with $\\$${P}$. After how many whole years does Option B first earn more interest than Option A?`,
            `An account pays $${rS}\\%$ p.a. simple interest, and another pays $${rC}\\%$ p.a. compound interest (compounded yearly). Each starts with $\\$${P}$. After how many whole years does the compound account first earn more interest?`,
            `A $\\$${P}$ investment earns simple interest at $${rS}\\%$ p.a., while a rival earns compound interest at $${rC}\\%$ p.a., compounded yearly. Find the smallest whole number of years for which the rival earns more interest.`,
            `A simple interest account pays $${rS}\\%$ p.a., while a compound account pays $${rC}\\%$ p.a. (compounded yearly). Both start with $\\$${P}$. In how many whole years does the compound account first earn more interest?`,
            `Two accounts each hold $\\$${P}$: one earns simple interest at $${rS}\\%$ p.a. and the other earns compound interest at $${rC}\\%$ p.a., compounded yearly. Find the first whole number of years after which the compound account has earned more interest.`,
            `Simple interest at $${rS}\\%$ p.a. is compared with yearly compound interest at $${rC}\\%$ p.a. on $\\$${P}$. After how many whole years does the compound interest first exceed the simple interest?`,
        ]), answer: String(yr), answerDisplay: `$${yr}$`,
            worked: `After ${yr - 1} year${yr - 1 > 1 ? 's' : ''}: CI $= \\$${cents(ciPrev)}$ < SI $= \\$${cents(P * rS * (yr - 1))}$; after ${yr} years: CI $= \\$${cents(ciCur)}$ > SI $= \\$${cents(P * rS * yr)}$` };
    }
    // which of two offers is better over n years (simple at rS vs yearly compound at rC), and by how much
    const n = rc(rng, [4, 5, 6, 8, 10]);
    const rS = rc(rng, [4, 5, 6, 8]);
    const rC = rc(rng, [3, 4, 5, 6, 7]);
    const P = ri(rng, 2, 20) * 100;
    const A = _compoundCents(P, rC, n);
    if (A === null) return null;
    const simpleTotal = P * 100 + P * rS * n;
    if (A === simpleTotal) return null;
    const d = Math.abs(A - simpleTotal);
    const label = A > simpleTotal ? 'Compound' : 'Simple';
    return { clue: rc(rng, [
        `Offer 1 pays simple interest at $${rS}\\%$ p.a. Offer 2 pays compound interest at $${rC}\\%$ p.a., compounded yearly. Each starts with $\\$${P}$. Over $${n}$ years, which offer is better, and by how much? Round to the nearest cent.`,
        `Compare two offers on $\\$${P}$ for $${n}$ years: simple interest at $${rS}\\%$ p.a., or yearly compound interest at $${rC}\\%$ p.a. Which is better and by how much? Give the answer to the nearest cent.`,
        `A bank offers $${rS}\\%$ p.a. simple interest, and a second bank offers $${rC}\\%$ p.a. compounded yearly. For a $\\$${P}$ deposit held for $${n}$ years, which bank gives more, and by how much? Round to the nearest cent.`,
        `Simple interest at $${rS}\\%$ p.a. or compound interest at $${rC}\\%$ p.a. (compounded yearly)? A $\\$${P}$ deposit is held for $${n}$ years. Which gives the greater return, and by how much? Round to the nearest cent.`,
        `A $\\$${P}$ deposit is held for $${n}$ years. One account pays simple interest at $${rS}\\%$ p.a.; another pays compound interest at $${rC}\\%$ p.a., compounded yearly. Which account pays more, and by how much? Round to the nearest cent.`,
        `Find which is the better investment for $\\$${P}$ held over $${n}$ years, and by how much: simple interest at $${rS}\\%$ p.a., or compound interest at $${rC}\\%$ p.a. compounded yearly. Round to the nearest cent.`,
    ]), answer: `${label} offer, ${cents(d)}`,
        answerDisplay: `$\\text{${label} offer}, \\$${cents(d)}$`,
        worked: `Simple: $${P} + ${P} \\times \\frac{${rS}}{100} \\times ${n} = \\$${cents(simpleTotal)}$; compound: $${P}\\left(1 + \\frac{${rC}}{100}\\right)^{${n}} = \\$${cents(A)}$; difference $= \\$${cents(d)}$` };
}

function _genFinancialS5Op(rng, diff, op) {
    if (!op) op = diff === 'Hard' ? 'compound-period' : 'depreciation';
    if (op === 'simple-vs-compound') return _simpleVsCompound(rng, diff);
    if (op === 'loans-bnpl') return _genLoansBnpl(rng, diff);

    // ---- Earning money: wages, overtime, holiday loading (MA5-FIN-C-01) ----
    if (op === 'wages') {
        const rate = ri(rng, 36, 60) / 2;       // $18.00–$30.00 per hour, .0 or .5
        if (diff === 'Easy') {
            const hrs = ri(rng, 20, 40);
            const pay = round(rate * hrs, 2);
            const phWE = rc(rng, [
                `An employee works $${hrs}$ hours at $\\$${money(rate)}$ per hour. Calculate the weekly gross wage.`,
                `A worker is paid $\\$${money(rate)}$ per hour and works $${hrs}$ hours in a week. Find the gross weekly wage.`,
                `Find the gross weekly pay for an employee who works $${hrs}$ hours at $\\$${money(rate)}$ per hour.`,
                `Calculate the gross wage for a week in which an employee works $${hrs}$ hours at $\\$${money(rate)}$ per hour.`,
                `In one week, an employee works $${hrs}$ hours at $\\$${money(rate)}$ per hour. What is the gross pay?`,
                `Work out the gross pay for a week of $${hrs}$ hours at $\\$${money(rate)}$ per hour.`,
                `An employee earns $\\$${money(rate)}$ per hour and works $${hrs}$ hours this week. What is their gross pay?`,
            ]);
            return { clue: phWE,
                answer: String(pay), answerDisplay: `$${money(pay)}`,
                worked: `$${hrs} \\times ${money(rate)} = \\$${money(pay)}$` };
        }
        if (diff === 'Medium') {
            const normal = ri(rng, 30, 38), ot = ri(rng, 2, 8);
            const pay = round(rate * normal + rate * 1.5 * ot, 2);
            const phWM = rc(rng, [
                `An employee works $${normal}$ normal hours at $\\$${money(rate)}$ per hour, plus $${ot}$ hours of overtime at {{concept:time-and-a-half}}. Find the total weekly pay.`,
                `A worker earns $\\$${money(rate)}$ per hour for $${normal}$ normal hours and $${ot}$ hours of overtime at {{concept:time-and-a-half}}. Calculate the total weekly pay.`,
                `In a week, an employee works $${normal}$ ordinary hours at $\\$${money(rate)}$ per hour and $${ot}$ overtime hours at time-and-a-half. What is the total pay?`,
                `Find the total weekly wage of an employee paid $\\$${money(rate)}$ per hour for $${normal}$ normal hours plus $${ot}$ hours of overtime at {{concept:time-and-a-half}}.`,
                `This week an employee works $${normal}$ normal hours at $\\$${money(rate)}$ per hour and $${ot}$ hours of overtime at {{concept:time-and-a-half}}. Find the total pay.`,
                `Calculate the total pay for an employee with $${normal}$ ordinary hours at $\\$${money(rate)}$ per hour and $${ot}$ overtime hours paid at {{concept:time-and-a-half}}.`,
                `Find the total weekly pay when $${normal}$ normal hours at $\\$${money(rate)}$ per hour are combined with $${ot}$ hours of overtime at {{concept:time-and-a-half}}.`,
            ]);
            return { clue: phWM,
                answer: String(pay), answerDisplay: `$${money(pay)}`,
                worked: `$${normal}\\times${money(rate)} + ${ot}\\times${money(rate)}\\times1.5 = \\$${money(pay)}$` };
        }
        // Hard: holiday loading of 17.5% over a number of weeks
        const weekly = ri(rng, 18, 30) * 50;    // $900–$1500
        const weeks = ri(rng, 2, 4);
        const pay = round(weekly * weeks * 1.175, 2);
        const phWH = rc(rng, [
            `A worker's normal pay is $\\$${weekly}$ per week. For a $${weeks}$-week holiday they receive their normal pay plus a {{concept:holiday loading}} of $17.5\\%$. Calculate the total holiday gross pay.`,
            `A worker's normal pay is $\\$${weekly}$ per week. Over a $${weeks}$-week holiday they receive normal pay plus a {{concept:holiday loading}} of $17.5\\%$. Find the total gross holiday pay.`,
            `During a $${weeks}$-week holiday, a worker earns $\\$${weekly}$ per week and receives a {{concept:holiday loading}} of $17.5\\%$ on top. What is the total holiday gross pay?`,
            `Over a $${weeks}$-week holiday, a worker's normal pay of $\\$${weekly}$ per week is increased by a {{concept:holiday loading}} of $17.5\\%$. Determine the total gross pay.`,
            `A worker takes a $${weeks}$-week holiday on normal pay of $\\$${weekly}$ per week, plus a {{concept:holiday loading}} of $17.5\\%$. Find the total gross holiday pay.`,
            `Calculate the total gross holiday pay for $${weeks}$ weeks at $\\$${weekly}$ per week, with a {{concept:holiday loading}} of $17.5\\%$ added.`,
            `A worker's normal weekly pay is $\\$${weekly}$. They take $${weeks}$ weeks' holiday, receiving a {{concept:holiday loading}} of $17.5\\%$ on top of normal pay. Calculate the total gross pay for the holiday.`,
        ]);
        return { clue: phWH,
            answer: String(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${weekly}\\times${weeks}\\times1.175 = \\$${money(pay)}$` };
    }

    // ---- Commission (MA5-FIN-C-01): Easy fixed % of sales → Medium base + commission /
    // commission over a threshold → Hard working backwards (sales needed, rate) or net of PAYG tax.
    if (op === 'commission') {
        const rate = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
        if (diff === 'Easy') {
            const sales = ri(rng, 4, 40) * 500;
            const comm = round(sales * rate / 100, 2);
            const phCE = rc(rng, [
                `A salesperson earns $${rate}\\%$ commission on sales of $\\$${sales}$. Calculate the commission.`,
                `Find the commission earned by a salesperson who receives $${rate}\\%$ commission on sales of $\\$${sales}$.`,
                `At $${rate}\\%$ commission, a salesperson makes sales of $\\$${sales}$. Find the commission earned.`,
                `Work out the commission at $${rate}\\%$ on sales of $\\$${sales}$.`,
                `A salesperson's sales total $\\$${sales}$. They are paid $${rate}\\%$ commission on these sales. What is the commission?`,
                `What commission does a salesperson earn at $${rate}\\%$ on sales of $\\$${sales}$?`,
                `Calculate the amount of commission earned on sales of $\\$${sales}$ at a rate of $${rate}\\%$.`,
                `A salesperson's commission is $${rate}\\%$ of sales. Sales totalled $\\$${sales}$. Find the commission.`,
                `Find how much a salesperson earns in commission at $${rate}\\%$ on sales of $\\$${sales}$.`,
                `A sales assistant is paid $${rate}\\%$ commission. Their sales for the week were $\\$${sales}$. How much commission is earned?`,
                `Calculate the commission on $\\$${sales}$ worth of sales when the commission rate is $${rate}\\%$.`,
                `Find the commission payable on sales of $\\$${sales}$ at $${rate}\\%$ commission.`,
            ]);
            return { clue: phCE,
                answer: String(comm), answerDisplay: `$${money(comm)}`,
                worked: `$${sales} \\times \\frac{${rate}}{100} = \\$${money(comm)}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                const base = ri(rng, 4, 12) * 100, sales = ri(rng, 4, 40) * 500;
                const comm = round(sales * rate / 100, 2), pay = round(base + comm, 2);
                const phCB = rc(rng, [
                    `A salesperson is paid a base salary of $\\$${base}$ per week plus $${rate}\\%$ commission on sales. In one week the sales were $\\$${sales}$. Calculate the total earnings for the week.`,
                    `A salesperson receives a base salary of $\\$${base}$ per week plus $${rate}\\%$ commission on sales. Last week's sales were $\\$${sales}$. Find the total earnings for the week.`,
                    `Each week a salesperson earns a base salary of $\\$${base}$, plus $${rate}\\%$ commission on sales. If sales were $\\$${sales}$ in one week, what were the total earnings?`,
                ]);
                return { clue: phCB,
                    answer: String(pay), answerDisplay: `$${money(pay)}`,
                    worked: `Commission $= ${sales} \\times \\frac{${rate}}{100} = \\$${money(comm)}$; total $= ${base} + ${money(comm)} = \\$${money(pay)}$` };
            }
            const thr = ri(rng, 4, 10) * 1000, sales = thr + ri(rng, 2, 20) * 500;
            const comm = round((sales - thr) * rate / 100, 2);
            const phCT = rc(rng, [
                `A salesperson earns $${rate}\\%$ commission on all sales above $\\$${thr}$. Sales for the month were $\\$${sales}$. Calculate the commission earned.`,
                `Commission of $${rate}\\%$ is paid on all sales above $\\$${thr}$. Sales for the month totalled $\\$${sales}$. Find the commission earned.`,
                `A salesperson is paid $${rate}\\%$ commission on sales above $\\$${thr}$. In a month they sold $\\$${sales}$. How much commission do they earn?`,
                `Commission at $${rate}\\%$ is paid only on sales above $\\$${thr}$. Sales for the month were $\\$${sales}$. How much commission is earned?`,
                `A salesperson's commission is $${rate}\\%$ on the part of sales above $\\$${thr}$. Monthly sales were $\\$${sales}$. Find the commission.`,
                `Commission at $${rate}\\%$ is paid on sales above $\\$${thr}$, and the month's sales were $\\$${sales}$. Calculate the commission.`,
            ]);
            return { clue: phCT,
                answer: String(comm), answerDisplay: `$${money(comm)}`,
                worked: `Sales above $\\$${thr}$: $${sales} - ${thr} = \\$${sales - thr}$; commission $= ${sales - thr} \\times \\frac{${rate}}{100} = \\$${money(comm)}$` };
        }
        // Hard
        const r = rng();
        if (r < 0.3) {
            // find the sales needed to reach a target weekly income
            const base = ri(rng, 4, 12) * 100, sales = ri(rng, 4, 40) * 500;
            const target = round(base + sales * rate / 100, 2);
            return { clue: rc(rng, [
                `A salesperson is paid a base salary of $\\$${base}$ per week plus $${rate}\\%$ commission on sales. How much must they sell in a week to earn a total of $\\$${money(target)}$?`,
                `Each week a salesperson has a base salary of $\\$${base}$ plus $${rate}\\%$ commission on sales. Find the sales needed in one week for total earnings of $\\$${money(target)}$.`,
            ]),
                answer: String(sales), answerDisplay: `$${money(sales)}`,
                worked: `Commission needed $= ${money(target)} - ${base} = \\$${money(target - base)}$; sales $= ${money(target - base)} \\div \\frac{${rate}}{100} = \\$${money(sales)}$` };
        }
        if (r < 0.55) {
            // find the commission rate from earnings
            const sales = ri(rng, 4, 40) * 500, pct = rc(rng, [2.5, 3.5, 4, 5, 7.5, 12.5, 15]);
            const comm = round(sales * pct / 100, 2);
            return { clue: rc(rng, [
                `A salesperson earned $\\$${money(comm)}$ in commission on sales of $\\$${sales}$. Calculate the rate of commission as a percentage of sales.`,
                `A salesperson earned $\\$${money(comm)}$ in commission on sales of $\\$${sales}$. What percentage rate of commission was paid?`,
            ]),
                answer: String(pct), answerDisplay: `$${pct}\\%$`,
                worked: `Rate $= \\frac{${money(comm)}}{${sales}} \\times 100 = ${pct}\\%$` };
        }
        if (r < 0.8) {
            // commission only on sales above a threshold: find the total sales
            const thr = ri(rng, 4, 10) * 1000, extra = ri(rng, 2, 20) * 500, sales = thr + extra;
            const comm = round(extra * rate / 100, 2);
            return { clue: rc(rng, [
                `A salesperson earns $${rate}\\%$ commission on all sales above $\\$${thr}$. In one month the commission earned was $\\$${money(comm)}$. Calculate the total sales for the month.`,
                `Commission of $${rate}\\%$ is paid only on sales above $\\$${thr}$. In one month the commission earned was $\\$${money(comm)}$. What were the total sales for that month?`,
            ]),
                answer: String(sales), answerDisplay: `$${money(sales)}`,
                worked: `Sales above $\\$${thr}$ $= ${money(comm)} \\div \\frac{${rate}}{100} = \\$${extra}$; total sales $= ${thr} + ${extra} = \\$${sales}$` };
        }
        // commission then flat PAYG tax → net
        const sales = ri(rng, 4, 40) * 500, comm = round(sales * rate / 100, 2);
        const tax = rc(rng, [10, 15, 20, 25]);
        const net = round(comm * (1 - tax / 100), 2);
        return { clue: `A salesperson earns $${rate}\\%$ commission on $\\$${sales}$ of sales, then pays a flat $${tax}\\%$ PAYG tax on that commission. Calculate the net income from the commission.`,
            answer: String(net), answerDisplay: `$${money(net)}`,
            worked: `Commission $= \\$${money(comm)}$; net $= ${money(comm)} \\times (1 - ${tax / 100}) = \\$${money(net)}$` };
    }

    // ---- Term payments / hire purchase (MA5-FIN-C-01): deposit + instalments ----
    if (op === 'term-payments') {
        const item = rc(rng, ['A television', 'A laptop', 'A lounge suite', 'A washing machine', 'A bicycle']);
        const cash = ri(rng, 6, 40) * 100;       // cash price
        const weekly = rng() < 0.4;
        const per = weekly ? 'weekly' : 'monthly';
        const n = weekly ? rc(rng, [26, 39, 52]) : rc(rng, [12, 18, 24, 36]);
        // a sensible instalment: the balance plus a modest charge, spread over n payments, rounded to $5
        const mkInst = (deposit, count) => {
            const bal = cash - deposit;
            let i = Math.max(5, Math.round(bal * (1 + ri(rng, 5, 25) / 100) / count / 5) * 5);
            while (deposit + i * count <= cash) i += 5;       // terms always cost more than cash
            return i;
        };
        if (diff === 'Easy') {
            const depPct = rc(rng, [10, 20, 25]);
            const deposit = round(cash * depPct / 100, 2);
            const inst = mkInst(deposit, n);
            const total = round(deposit + inst * n, 2);
            return { clue: rc(rng, [
                `${item} can be bought on terms with a deposit of $\\$${money(deposit)}$ and $${n}$ ${per} payments of $\\$${inst}$. Calculate the total cost on terms.`,
                `${item} is available on terms: a deposit of $\\$${money(deposit)}$, then $${n}$ ${per} payments of $\\$${inst}$. What is the total cost on terms?`,
            ]),
                answer: String(total), answerDisplay: `$${money(total)}`,
                worked: `Payments $= ${n} \\times ${inst} = \\$${n * inst}$; total $= ${money(deposit)} + ${n * inst} = \\$${money(total)}$` };
        }
        if (diff === 'Medium') {
            const r = rng();
            if (r < 0.5) {
                // extra cost compared with paying cash
                const depPct = rc(rng, [10, 15, 20, 25]);
                const deposit = round(cash * depPct / 100, 2);
                const inst = mkInst(deposit, n);
                const total = round(deposit + inst * n, 2);
                const extra = round(total - cash, 2);
                return { clue: `${item} has a cash price of $\\$${cash}$. On terms, the buyer pays a $${depPct}\\%$ deposit and $${n}$ ${per} payments of $\\$${inst}$. Calculate how much more the buyer pays on terms than the cash price.`,
                    answer: String(extra), answerDisplay: `$${money(extra)}`,
                    worked: `Deposit $= \\$${money(deposit)}$; total on terms $= ${money(deposit)} + ${n} \\times ${inst} = \\$${money(total)}$; extra $= ${money(total)} - ${cash} = \\$${money(extra)}$` };
            }
            // find each instalment from the terms price
            const depPct = rc(rng, [10, 15, 20, 25]);
            const deposit = round(cash * depPct / 100, 2);
            const inst = mkInst(deposit, n);
            const total = round(deposit + inst * n, 2);
            return { clue: `${item} has a terms price of $\\$${money(total)}$, which includes a deposit of $\\$${money(deposit)}$. The balance is paid in $${n}$ equal ${per} instalments. Calculate the amount of each instalment.`,
                answer: String(inst), answerDisplay: `$${money(inst)}`,
                worked: `Balance $= ${money(total)} - ${money(deposit)} = \\$${money(total - deposit)}$; instalment $= ${money(total - deposit)} \\div ${n} = \\$${money(inst)}$` };
        }
        // Hard
        const r = rng();
        const months = rc(rng, [12, 18, 24, 36]);
        if (r < 0.4) {
            // equivalent flat interest rate per annum on the balance financed
            const depPct = rc(rng, [10, 15, 20, 25]);
            const deposit = round(cash * depPct / 100, 2);
            const inst = mkInst(deposit, months);
            const total = round(deposit + inst * months, 2);
            const balance = round(cash - deposit, 2);
            const interest = round(total - cash, 2);
            const flat = round(interest / balance / (months / 12) * 100, 2);
            const years = months / 12;
            return { clue: `${item} with a cash price of $\\$${cash}$ is bought with a $${depPct}\\%$ deposit and $${months}$ monthly payments of $\\$${inst}$. Calculate the equivalent {{concept:flat interest rate}} per annum charged on the balance, to 2 d.p.`,
                answer: String(flat), answerDisplay: `$${flat}\\%$`,
                worked: `Balance $=\\$${money(balance)}$, interest $=\\$${money(interest)}$; flat rate $=\\frac{${money(interest)}}{${money(balance)}\\times${years}}\\times100 = ${flat}\\%$` };
        }
        if (r < 0.75) {
            // monthly instalment when simple interest is charged on the balance
            const depPct = rc(rng, [10, 20, 25]), ir = rc(rng, [6, 8, 10, 12, 15]), yrs = rc(rng, [1, 2, 3]);
            const deposit = round(cash * depPct / 100, 2), balance = round(cash - deposit, 2);
            const repay = balance * (1 + ir * yrs / 100);
            const inst = round(repay / (12 * yrs), 2);
            return { clue: `${item} has a cash price of $\\$${cash}$. A buyer pays a $${depPct}\\%$ deposit, then repays the balance plus simple interest at $${ir}\\%$ p.a. over $${yrs}$ ${yrs === 1 ? 'year' : 'years'} in equal monthly instalments. Calculate the monthly instalment, to the nearest cent.`,
                answer: String(inst), answerDisplay: `$${money(inst)}`,
                worked: `Balance $= \\$${money(balance)}$; repayment $= ${money(balance)} \\times (1 + ${ir / 100} \\times ${yrs}) = \\$${money(repay)}$; instalment $= ${money(repay)} \\div ${12 * yrs} = \\$${money(inst)}$` };
        }
        // find the deposit as a percentage of the cash price
        const depPct = rc(rng, [10, 15, 20, 25, 30]);
        const deposit = round(cash * depPct / 100, 2);
        const inst = mkInst(deposit, n);
        const total = round(deposit + inst * n, 2);
        return { clue: `${item} has a cash price of $\\$${cash}$. On terms, the buyer pays a deposit and $${n}$ ${per} payments of $\\$${inst}$, a total of $\\$${money(total)}$. Calculate the deposit as a percentage of the cash price.`,
            answer: String(depPct), answerDisplay: `$${depPct}\\%$`,
            worked: `Payments $= ${n} \\times ${inst} = \\$${n * inst}$; deposit $= ${money(total)} - ${n * inst} = \\$${money(deposit)}$; $\\frac{${money(deposit)}}{${cash}} \\times 100 = ${depPct}\\%$` };
    }

    if (op === 'depreciation') {
        const P = ri(rng, 3, 25) * 1000, r = rc(rng, [5, 8, 10, 12, 15, 20, 25]), t = ri(rng, 1, diff === 'Hard' ? 5 : 3);
        if (diff === 'Easy') {
            // Straight-line: annual loss = P × r%
            const annualLoss = P * r / 100;
            const ph = rc(rng, [
                `A car worth $\\$${P}$ depreciates at $${r}\\%$ per year (straight-line). Find the {{concept:annual depreciation}}.`,
                `Using straight-line depreciation, find the annual loss on $\\$${P}$ at $${r}\\%$ p.a.`,
                `Calculate the yearly straight-line depreciation on a $\\$${P}$ item that loses $${r}\\%$ of its value each year.`,
                `A $\\$${P}$ asset depreciates by $${r}\\%$ per year using the straight-line method. How much does it lose each year?`,
                `Find the amount of depreciation per year on $\\$${P}$ at $${r}\\%$ p.a. (straight-line).`,
                `What is the yearly loss in value of a $\\$${P}$ item that depreciates by $${r}\\%$ each year, using straight-line depreciation?`,
                `Determine the annual depreciation of an asset bought for $\\$${P}$, using a straight-line rate of $${r}\\%$ per year.`,
                `An item bought for $\\$${P}$ loses $${r}\\%$ of its original value each year (straight-line). Find the yearly depreciation.`,
                `Find the straight-line depreciation for one year on an asset worth $\\$${P}$, with a rate of $${r}\\%$ p.a.`,
                `A $\\$${P}$ machine is depreciated by $${r}\\%$ a year on a straight-line basis. What is the amount of depreciation each year?`,
                `What is the yearly straight-line depreciation on equipment purchased for $\\$${P}$ at a rate of $${r}\\%$ p.a.?`,
                `Calculate the annual loss in value of a $\\$${P}$ asset that depreciates at $${r}\\%$ per year, using straight-line depreciation.`,
            ]);
            return { clue: ph, answer: String(annualLoss), answerDisplay: `$${money(annualLoss)}`,
                worked: `$\\$${P} \\times ${r}\\% = \\$${money(annualLoss)}$` };
        }
        if (diff === 'Hard') {
            // Working backwards and searching, both reducing balance (Core, MA5-FIN-C-02).
            if (rng() < 0.5) {
                // Find the original value from the value after t years. P is chosen so the
                // value is exact to the cent for each rate / year pair.
                const [rr, tt] = rc(rng, [[10, 2], [20, 2], [10, 3], [20, 3]]);
                const P0 = tt === 2 ? ri(rng, 2, 30) * 100 : ri(rng, 2, 20) * 1000;
                const V0 = _money2(P0 * Math.pow(1 - rr / 100, tt));
                if (Math.abs(V0 * 100 - Math.round(V0 * 100)) > 1e-6) return null;
                const ph0 = rc(rng, [
                    `A machine depreciates at $${rr}\\%$ p.a. (reducing balance). After $${tt}$ years its value is $\\$${money(V0)}$. Find its original value.`,
                    `An asset loses $${rr}\\%$ of its value each year (reducing balance). Its value after $${tt}$ years is $\\$${money(V0)}$. What was its original price?`,
                    `Find the purchase price of a vehicle that depreciates at $${rr}\\%$ p.a. on a reducing-balance basis, if its value after $${tt}$ years is $\\$${money(V0)}$.`,
                    `A piece of equipment depreciates at $${rr}\\%$ p.a. (reducing balance). Its value after $${tt}$ years is $\\$${money(V0)}$. Calculate the price it was bought for.`,
                    `A van depreciates at $${rr}\\%$ p.a. (reducing balance). After $${tt}$ years its value is $\\$${money(V0)}$. Find its purchase price.`,
                    `A tractor loses $${rr}\\%$ of its value each year on a reducing-balance basis. After $${tt}$ years it is worth $\\$${money(V0)}$. What did it cost when new?`,
                    `Working backwards, find the price an asset was bought for, given that it depreciates at $${rr}\\%$ p.a. (reducing balance) and is worth $\\$${money(V0)}$ after $${tt}$ years.`,
                ]);
                return { clue: ph0, answer: String(P0), answerDisplay: `$${money(P0)}`,
                    worked: `$P = \\dfrac{V}{(1 - r)^n} = \\dfrac{${money(V0)}}{${1 - rr / 100}^{${tt}}} = \\$${money(P0)}$` };
            }
            // The first whole number of years after which the value is below a threshold X
            const rS = rc(rng, [10, 15, 20, 25]), P1 = ri(rng, 3, 25) * 1000;
            const vals = [];
            for (let n = 0; n <= 8; n++) vals.push(P1 * Math.pow(1 - rS / 100, n));
            // the threshold sits midway between the values after kS-1 and kS years, so the
            // first year below it is kS (both values are at least $40 apart)
            const kS = ri(rng, 2, 6);
            const X = Math.round((vals[kS - 1] + vals[kS]) / 2);
            const ph1 = rc(rng, [
                `A vehicle worth $\\$${P1}$ depreciates by $${rS}\\%$ p.a. (reducing balance). After how many whole years will its value first be less than $\\$${X}$?`,
                `A machine bought for $\\$${P1}$ loses $${rS}\\%$ of its value each year (reducing balance). Find the first whole number of years after which its value is below $\\$${X}$.`,
                `An item costing $\\$${P1}$ depreciates by $${rS}\\%$ each year on a reducing-balance basis. How many whole years pass before its value drops below $\\$${X}$?`,
                `A trailer worth $\\$${P1}$ depreciates by $${rS}\\%$ p.a. (reducing balance). In how many whole years will its value first fall below $\\$${X}$?`,
                `An asset bought for $\\$${P1}$ loses $${rS}\\%$ of its value each year (reducing balance). Find the first whole number of years in which its value drops below $\\$${X}$.`,
            ]);
            const steps = vals.slice(1, kS + 1).map((v, i) => `V_{${i + 1}} = ${money(v)}`).join(',\\; ');
            return { clue: ph1, answer: String(kS), answerDisplay: `${kS} years`,
                worked: `$${steps}$; the first value below $\\$${X}$ is after ${kS} years` };
        }
        if (diff === 'Medium' && rng() < 0.5) {
            // Straight-line book value after t years: V = P − (P·r%)·t
            const annualLoss = P * r / 100, V = P - annualLoss * t;
            const ph = rc(rng, [
                `A vehicle worth $\\$${P}$ depreciates by $${r}\\%$ of its original value each year (straight-line). Find its value after $${t}$ year${t > 1 ? 's' : ''}.`,
                `Using straight-line depreciation at $${r}\\%$ p.a. of the original price, find the value of a $\\$${P}$ asset after $${t}$ year${t > 1 ? 's' : ''}.`,
            ]);
            return { clue: ph, answer: String(V), answerDisplay: `$${money(V)}`,
                worked: `$\\$${P} - ${t} \\times \\$${money(annualLoss)} = \\$${money(V)}$` };
        }
        // Reducing balance: V = P(1-r/100)^t
        const V = _money2(P * Math.pow(1 - r / 100, t));
        const ph = rc(rng, [
            `A machine worth $\\$${P}$ depreciates at $${r}\\%$ p.a. (reducing balance). Find its value after $${t}$ year${t > 1 ? 's' : ''}.`,
            `Using $V = P(1 - r)^n$, find the value of $\\$${P}$ after $${t}$ year${t > 1 ? 's' : ''} at $${r}\\%$ p.a. depreciation.`,
            `A piece of equipment costing $\\$${P}$ loses $${r}\\%$ of its value each year (reducing balance). What is its value after $${t}$ year${t > 1 ? 's' : ''}?`,
            `Find the resale value after $${t}$ year${t > 1 ? 's' : ''} of a $\\$${P}$ vehicle that depreciates at $${r}\\%$ p.a. on a reducing-balance basis.`,
        ]);
        return { clue: ph, answer: String(V), answerDisplay: `$${money(V)}`,
            worked: `$\\$${P} \\times (1 - ${r / 100})^{${t}} = \\$${money(V)}$` };
    }

    // compound-period: compounding more than once per year
    if (diff === 'Hard') {
        // Hard works with the compounding period over several steps: the principal from a
        // quarterly / monthly final amount, or the gain on yearly compounding (Core,
        // MA5-FIN-C-02). The rate per period alone is one division, so it is an Easy question.
        const kindH = rng();
        if (kindH < 0.5) {
            // the principal from the final amount (the factor is applied with the period count)
            const nH = rc(rng, [4, 12]), rH = rc(rng, [4, 8, 12]), tH = rc(rng, [1, 2]);
            const factor = Math.pow(1 + rH / (100 * nH), nH * tH);
            const PH = ri(rng, 2, 20) * 500;
            const AH = round(PH * factor, 2);
            const perH = nH === 4 ? 'quarterly' : 'monthly';
            const phPH = rc(rng, [
                `An investment earns $${rH}\\%$ p.a., compounded ${perH}. After $${tH}$ year${tH > 1 ? 's' : ''} its total value is $\\$${money(AH)}$. Find the original {{concept:principal}}, to the nearest cent.`,
                `$\\$${money(AH)}$ is the total value after $${tH}$ year${tH > 1 ? 's' : ''} of an investment earning $${rH}\\%$ p.a. compounded ${perH}. Calculate the {{concept:principal}}, to the nearest cent.`,
            ]);
            const PHans = round(AH / factor, 2);
            return { clue: phPH, answer: money(PHans), answerDisplay: `$${money(PHans)}`,
                worked: `$${nH * tH}$ periods: $P = \\dfrac{${money(AH)}}{\\left(1 + \\frac{${rH}}{${100 * nH}}\\right)^{${nH * tH}}} = \\$${money(PHans)}$` };
        }
        // the extra amount from compounding nH times a year instead of yearly
        const nH = rc(rng, [2, 4, 12]), rH = rc(rng, [6, 8, 10, 12]), tH = ri(rng, 1, 3);
        const PH = ri(rng, 2, 20) * 1000;
        const perH = nH === 2 ? 'half-yearly' : nH === 4 ? 'quarterly' : 'monthly';
        const yearly = PH * Math.pow(1 + rH / 100, tH);
        const periodic = PH * Math.pow(1 + rH / (100 * nH), nH * tH);
        const gapH = round(periodic - yearly, 2);
        const phG = rc(rng, [
            `$\\$${PH}$ is invested at $${rH}\\%$ p.a. for $${tH}$ year${tH > 1 ? 's' : ''}. How much more is it worth if the interest is compounded ${perH} rather than yearly? Give your answer to the nearest cent.`,
            `Compare $\\$${PH}$ invested for $${tH}$ year${tH > 1 ? 's' : ''} at $${rH}\\%$ p.a. compounded yearly with the same investment compounded ${perH}. What is the difference in the final values, to the nearest cent?`,
        ]);
        return { clue: phG, answer: money(gapH), answerDisplay: `$${money(gapH)}`,
            worked: `Yearly: $${PH}(1 + ${rH / 100})^{${tH}}$; ${perH}: $${PH}\\left(1 + \\frac{${rH}}{${100 * nH}}\\right)^{${nH * tH}}$; difference $= \\$${money(gapH)}$` };
    }
    if (diff === 'Easy' && rng() < 0.3) {
        // rate per period: the annual rate divided by the periods per year
        const nE = rc(rng, [2, 4]);
        const rE = nE === 2 ? rc(rng, [4, 6, 8, 10, 12]) : rc(rng, [4, 8, 12, 16, 20]);
        const perE = nE === 2 ? 'half-yearly' : 'quarterly';
        const phRP = rc(rng, [
            `An investment earns $${rE}\\%$ p.a., compounded ${perE}. What is the interest rate {{concept:per compounding period}}? Give your answer as a percentage.`,
            `Interest of $${rE}\\%$ per year is compounded ${perE}. Find the rate charged in each compounding period, as a percentage.`,
        ]);
        return { clue: phRP, answer: String(rE / nE), answerDisplay: `${rE / nE}%`,
            worked: `$\\frac{${rE}}{${nE}} = ${rE / nE}\\%$ per period` };
    }
    const [P2Lo, P2Hi, nPerPool, t2Hi] =
        diff === 'Easy'   ? [1, 5,  [2, 4],     1] :
                            [2, 10, [2, 4, 12], 2];
    const P2 = ri(rng, P2Lo, P2Hi) * 1000;
    const rAnnual = rc(rng, [4, 5, 6, 8, 10, 12]);
    const nPer = rc(rng, nPerPool);
    const periodLabel = nPer === 2 ? 'half-yearly' : nPer === 4 ? 'quarterly' : 'monthly';
    const t2 = ri(rng, 1, t2Hi);
    const A = _money2(P2 * Math.pow(1 + rAnnual / 100 / nPer, nPer * t2));
    const ph = rc(rng, [
        `$\\$${P2}$ is invested at $${rAnnual}\\%$ p.a. compounded ${periodLabel} for $${t2}$ year${t2 > 1 ? 's' : ''}. Find the total amount.`,
        `Find the future value of $\\$${P2}$ compounded ${periodLabel} at $${rAnnual}\\%$ p.a. over $${t2}$ year${t2 > 1 ? 's' : ''}.`,
        `What is the future value of $\\$${P2}$ invested at $${rAnnual}\\%$ p.a., compounded ${periodLabel} over $${t2}$ year${t2 > 1 ? 's' : ''}?`,
        `A $\\$${P2}$ investment earns $${rAnnual}\\%$ p.a. compounded ${periodLabel}. Calculate its total value after $${t2}$ year${t2 > 1 ? 's' : ''}.`,
    ]);
    return { clue: ph, answer: String(A), answerDisplay: `$${money(A)}`,
        worked: `$\\$${P2} \\times \\left(1 + \\frac{${rAnnual}}{${100 * nPer}}\\right)^{${nPer * t2}} = \\$${money(A)}$` };
}

// ---- Loans & buy now pay later (MA5-FIN-C-01) ----
// Easy: four equal fortnightly instalments, with or without a fixed fee on each.
// Medium: flat-rate loans (I = Prn, total repaid, monthly repayment to the cent) and a
// cash-versus-plan comparison. Hard: a missed-payment late fee against credit-card simple
// interest, or the flat rate found from the repayments.
function _genLoansBnpl(rng, diff) {
    if (diff === 'Easy') {
        const P = 4 * ri(rng, 20, 100);                 // $80–$400: each instalment is whole dollars
        const inst = P / 4;
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `A $\\$${P}$ purchase is paid for with buy now pay later in $4$ equal fortnightly instalments. Find the amount of each instalment.`,
                `Buy now pay later splits a $\\$${P}$ purchase into $4$ equal fortnightly instalments. What is each instalment?`,
                `An item costing $\\$${P}$ is paid off in $4$ equal fortnightly instalments. Calculate the size of each instalment.`,
                `A $\\$${P}$ item is bought with buy now pay later and paid back in $4$ equal fortnightly instalments. Work out one instalment.`,
                `Split a $\\$${P}$ purchase into $4$ equal fortnightly payments. How much is each payment?`,
                `Four equal fortnightly instalments pay for a $\\$${P}$ item. Find the amount of one instalment.`,
            ]),
                answer: String(inst), answerDisplay: `$${money(inst)}`,
                worked: `$\\$${P} \\div 4 = \\$${money(inst)}$ per instalment` };
        }
        const fee = ri(rng, 2, 10), total = P + 4 * fee;
        return { clue: rc(rng, [
            `A $\\$${P}$ purchase is paid with buy now pay later in $4$ equal fortnightly instalments. Each instalment includes a fixed fee of $\\$${fee}$. Find the total amount paid.`,
            `Buy now pay later costs $\\$${P}$ for an item, paid in $4$ instalments, each with a $\\$${fee}$ fee. What is the total amount paid?`,
            `An item priced at $\\$${P}$ is bought in $4$ fortnightly instalments, each with a fixed fee of $\\$${fee}$ added. Calculate the total paid.`,
            `A buy now pay later plan on a $\\$${P}$ item has $4$ fortnightly instalments, each carrying a $\\$${fee}$ fee. How much is paid altogether?`,
            `Find the total cost of a $\\$${P}$ purchase paid in $4$ fortnightly instalments with a $\\$${fee}$ fee on each one.`,
            `A $\\$${P}$ purchase is spread over $4$ fortnightly instalments. Each instalment has a fixed fee of $\\$${fee}$. What is the total amount to pay?`,
        ]),
            answer: String(total), answerDisplay: `$${money(total)}`,
            worked: `Fees $= 4 \\times \\$${fee} = \\$${4 * fee}$, so the total is $\\$${P} + \\$${4 * fee} = \\$${money(total)}$` };
    }
    if (diff === 'Medium') {
        const kind = rng();
        if (kind < 0.75) {
            // flat-rate loan: P is a multiple of $100, so the interest is whole dollars
            const P = 100 * ri(rng, 5, 60), r = ri(rng, 4, 12), t = rc(rng, [1, 2, 3, 4, 5]);
            const I = P * r * t / 100, total = P + I, n = 12 * t;
            const sub = rng();
            if (sub < 0.25) {
                return { clue: rc(rng, [
                    `A $\\$${P}$ loan is charged flat-rate interest of $${r}\\%$ per annum for $${t}$ year${t === 1 ? '' : 's'}. Find the total interest paid.`,
                    `Find the total interest on a $\\$${P}$ flat-rate loan at $${r}\\%$ per annum over $${t}$ year${t === 1 ? '' : 's'}.`,
                    `A flat-rate loan of $\\$${P}$ runs for $${t}$ year${t === 1 ? '' : 's'} at $${r}\\%$ per annum. How much interest is charged?`,
                ]),
                    answer: String(I), answerDisplay: `$${money(I)}`,
                    worked: `$I = Prn = ${P} \\times ${r}\\% \\times ${t} = \\$${money(I)}$` };
            }
            if (sub < 0.5) {
                return { clue: rc(rng, [
                    `A $\\$${P}$ loan at a flat rate of $${r}\\%$ per annum runs for $${t}$ year${t === 1 ? '' : 's'}. Find the total amount repaid.`,
                    `Find the total repaid on a $\\$${P}$ flat-rate loan at $${r}\\%$ per annum over $${t}$ year${t === 1 ? '' : 's'}.`,
                ]),
                    answer: String(total), answerDisplay: `$${money(total)}`,
                    worked: `$I = ${P} \\times ${r}\\% \\times ${t} = \\$${money(I)}$, so the total repaid is $\\$${P} + \\$${money(I)} = \\$${money(total)}$` };
            }
            if (sub < 0.75) {
                const monthly = Math.round(total * 100 / n) / 100;
                return { clue: rc(rng, [
                    `A $\\$${P}$ flat-rate loan at $${r}\\%$ per annum is repaid in $${n}$ equal monthly repayments. Find each repayment, rounded to the nearest cent.`,
                    `Find the monthly repayment on a $\\$${P}$ loan charged $${r}\\%$ flat per annum over $${t}$ year${t === 1 ? '' : 's'}. Round to the nearest cent.`,
                ]),
                    answer: String(monthly), answerDisplay: `$${money(monthly)}`,
                    worked: `Total repaid $= \\$${money(total)}$, so $\\$${money(total)} \\div ${n} = \\$${fixedHU((total / n), 4)}$, rounded to $\\$${money(monthly)}$` };
            }
        }
        // cash price against a payment plan with a deposit, monthly payments and a fee
        const C = 10 * ri(rng, 30, 200), D = 10 * ri(rng, 3, 15);
        const M = Math.ceil((C - D) / 12) + ri(rng, 10, 30), F = rc(rng, [50, 75, 99, 120, 150]);
        const planTotal = D + 12 * M + F, extra = planTotal - C;
        return { clue: rc(rng, [
            `A television costs $\\$${C}$ cash. A payment plan asks for a deposit of $\\$${D}$, then $12$ monthly payments of $\\$${M}$, plus a one-off plan fee of $\\$${F}$. How much more does the plan cost than paying cash?`,
            `Paying cash for an item costs $\\$${C}$. Instead, a plan requires a $\\$${D}$ deposit, $12$ monthly payments of $\\$${M}$ and a $\\$${F}$ fee. Find how much extra the plan costs.`,
        ]),
            answer: String(extra), answerDisplay: `$${money(extra)}`,
            worked: `Plan total $= ${D} + 12 \\times ${M} + ${F} = \\$${planTotal}$, and $${planTotal} - ${C} = \\$${money(extra)}$ more` };
    }
    // Hard
    if (rng() < 0.5) {
        // BNPL with one late fee, against a credit card at simple interest. Price is a multiple of
        // $200 and the rate a multiple of 6%, so the card interest is whole dollars.
        const j = ri(rng, 1, 10), P = 200 * j, r = rc(rng, [12, 18, 24]), m = rc(rng, [3, 6]);
        const I = j * r * m / 6, L = I + ri(rng, 5, 30);
        return { clue: rc(rng, [
            `An item priced at $\\$${P}$ is bought with buy now pay later in $4$ equal instalments. One instalment is paid late, so a late fee of $\\$${L}$ is charged. The alternative is a credit card charging $${r}\\%$ simple interest per annum on the price for $${m}$ months. How much more does the buy now pay later option cost than the credit card (beyond the price)?`,
            `Buy now pay later on a $\\$${P}$ item includes a $\\$${L}$ late fee for one missed instalment. A credit card at $${r}\\%$ simple interest per annum for $${m}$ months would charge interest on the $\\$${P}$ price. Find how much more the buy now pay later option costs.`,
            `A $\\$${P}$ item can be bought with buy now pay later in $4$ equal instalments, with a $\\$${L}$ late fee if one instalment is paid late. A credit card charges $${r}\\%$ simple interest per annum for $${m}$ months on the price. How much more does buy now pay later, with the late fee, cost than the credit card?`,
            `Compare buy now pay later on a $\\$${P}$ item, which includes a $\\$${L}$ late fee for one late instalment, with a credit card at $${r}\\%$ simple interest per annum over $${m}$ months. Find how much more buy now pay later costs.`,
            `Which costs more beyond the price of a $\\$${P}$ item: buy now pay later with one $\\$${L}$ late fee, or a credit card at $${r}\\%$ simple interest per annum for $${m}$ months? Give the difference.`,
        ]),
            answer: String(L - I), answerDisplay: `$${money(L - I)}`,
            worked: `Card interest $= \\$${P} \\times ${r}\\% \\times \\frac{${m}}{12} = \\$${I}$, and the late fee is $\\$${L}$, so the difference is $\\$${L} - \\$${I} = \\$${money(L - I)}$` };
    }
    // flat rate from repayments: P = 1200qt, so the monthly repayment is q(100 + tr) (whole dollars)
    const q = ri(rng, 1, 5), t = rc(rng, [1, 2]), r = ri(rng, 3, 15);
    const P = 1200 * q * t, n = 12 * t, M = q * (100 + t * r);
    return { clue: rc(rng, [
        `A flat-rate loan of $\\$${P}$ is repaid over ${t === 1 ? '1 year' : '2 years'} in $${n}$ equal monthly repayments of $\\$${M}$. Find the flat interest rate per annum.`,
        `A $\\$${P}$ loan is repaid in $${n}$ equal monthly repayments of $\\$${M}$ over ${t === 1 ? '1 year' : '2 years'}. Find the flat rate of interest per annum.`,
        `Each monthly repayment on a flat-rate loan of $\\$${P}$ is $\\$${M}$, with $${n}$ repayments in total. What is the flat interest rate per annum?`,
        `Flat-rate loan repayments: a $\\$${P}$ loan is paid off over ${t === 1 ? '1 year' : '2 years'} in $${n}$ equal monthly repayments of $\\$${M}$. What flat rate per annum is being charged?`,
        `A loan of $\\$${P}$ is charged flat-rate interest and repaid over ${t === 1 ? '1 year' : '2 years'} in $${n}$ equal monthly repayments of $\\$${M}$. Work out the flat rate of interest per annum.`,
        `A flat-rate loan of $\\$${P}$ is repaid over ${t === 1 ? '1 year' : '2 years'} with $${n}$ repayments of $\\$${M}$ each. Find the flat interest rate per annum.`,
        `Repaying $\\$${P}$ over ${t === 1 ? '1 year' : '2 years'} in $${n}$ equal monthly repayments of $\\$${M}$ is a flat-rate loan. What is the flat interest rate per annum?`,
    ]),
        answer: String(r), answerDisplay: `$${r}\\%$`,
        worked: `Total repaid $= ${n} \\times \\$${M} = \\$${M * n}$, so $I = \\$${M * n - P}$ and $r = \\dfrac{${M * n - P} \\times 100}{${P} \\times ${t}} = ${r}\\%$` };
}

export function genFinancial(rng, diff, allowedOps, opts = {}) {
    const S5_KEYS = ['depreciation', 'compound-period', 'wages', 'commission', 'term-payments', 'simple-vs-compound', 'loans-bnpl'];
    const s5Active = S5_KEYS.filter(k => allowedOps.includes(k));
    const s4Active = ['simple-interest', 'compound-interest', 'markup-profit', 'gst'].filter(k => allowedOps.includes(k));
    if (s5Active.length > 0 && (!s4Active.length || rng() < 0.5)) {
        return _genFinancialS5Op(rng, diff, pickOp(rng, s5Active));
    }
    return _genFinancialCore(rng, diff, allowedOps, opts);
}
