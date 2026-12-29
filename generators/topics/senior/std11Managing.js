// generators/topics/senior/std11Managing.js — Year 11 Standard, Managing money (MST-11-04): prices with
// discounts, mark-ups and taxes, buying on terms, and the cost of a vehicle. Household bills and
// budgets are in std11Household.js. Every rate a question needs (stamp duty, VAT, exchange) is in it.
//   Easy   — one percentage or one total
//   Medium — two steps, or a percentage undone
//   Hard   — compare offers, or work back through two changes

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, n, onEdge, say, sheet, step, table } from '../../shared/senior.js';
import { BILLS, BUDGETS } from './std11Household.js';

const cents = (v) => round(v, 2);
const whole = (v) => Math.abs(v - cents(v)) < 1e-9;
const toCent = (v) => `${eq(v, cents(v))} ${cashTex(cents(v))}`;
const near = (v) => (whole(v) ? '' : ', to the nearest cent');
/** An amount of foreign money: whole, or two decimal places. */
const coins = (v) => n(whole(v) && Number.isInteger(cents(v)) ? cents(v) : cents(v).toFixed(2));
const pc = (p) => round(p / 100, 4);

// ── Discounts, mark-ups, GST and VAT ────────────────────────────────────────────
const GOODS = [['a jacket', 80, 240], ['a backpack', 90, 220], ['a tent', 160, 480], ['a bike', 400, 1400], ['a laptop', 800, 2200], ['a desk', 180, 600], ['a watch', 120, 500], ['a guitar', 250, 900], ['a set of headphones', 60, 380]];
const good = (rng, key, unit = 10) => { const [what, lo, hi] = rcFresh(rng, GOODS, `s6 ${key}`); return { what, p: step(rng, lo, hi, unit) }; };
const VAT = [['the United Kingdom', 'pounds', 20, 0.48, 0.54], ['Ireland', 'euros', 23, 0.55, 0.62], ['Germany', 'euros', 19, 0.55, 0.62], ['France', 'euros', 20, 0.55, 0.62], ['Spain', 'euros', 21, 0.55, 0.62]];
const PRICES = {
    Easy: [
        function salePrice(rng) {
            const g = good(rng, 'sale'), d = rc(rng, [10, 15, 20, 25, 30, 40]), v = cents(g.p * (1 - d / 100));
            return { clue: `The price of ${g.what} is ${cash(g.p)}. Find the sale price after a ${n(d)}% discount.`, ...cashAnswer(v), worked: `$${round(1 - d / 100, 2)} \\times ${cashTex(g.p)} = ${cashTex(v)}$` };
        },
        function saving(rng) {
            const g = good(rng, 'saving'), d = rc(rng, [5, 10, 12, 15, 20, 25, 35]), v = cents(g.p * d / 100);
            return { clue: `How much is saved when ${g.what} marked at ${cash(g.p)} is sold with ${n(d)}% off?`, ...cashAnswer(v), worked: `$${pc(d)} \\times ${cashTex(g.p)} = ${cashTex(v)}$` };
        },
        function markUp(rng) {
            const g = good(rng, 'mark up'), m = rc(rng, [20, 25, 30, 40, 50, 60, 80]), v = cents(g.p * (1 + m / 100));
            return { clue: `A shop buys ${g.what} for ${cash(g.p)} and marks it up by ${n(m)}%. Find the selling price.`, ...cashAnswer(v), worked: `$${round(1 + m / 100, 2)} \\times ${cashTex(g.p)} = ${cashTex(v)}$` };
        },
        function addGst(rng) {
            const g = good(rng, 'add gst', 5), v = cents(g.p * 1.1);
            return { clue: `Before GST, ${g.what} costs ${cash(g.p)}. GST is ${n(10)}%. Find the price with GST.`, ...cashAnswer(v), worked: `$1.1 \\times ${cashTex(g.p)} = ${cashTex(v)}$` };
        },
        function gstInside(rng) {
            const g = good(rng, 'gst inside'), p = 11 * Math.round(g.p / 11);
            return { clue: `The price of ${g.what} is ${cash(p)}, which includes ${n(10)}% GST. How much of the price is GST?`, ...cashAnswer(p / 11), worked: `GST is one eleventh of the price: $${cashTex(p)} \\div 11 = ${cashTex(p / 11)}$` };
        },
        function addVat(rng) {
            const [place, money, r] = rcFresh(rng, VAT, 's6 vat'), p = step(rng, 40, 400, 20), v = cents(p * (1 + r / 100));
            return { clue: `In ${place}, a tax called VAT adds ${n(r)}% to prices. Find the price, with VAT, of goods worth ${n(p)} ${money}.`, answer: String(v), answerDisplay: `${coins(v)} ${money}`, worked: `$${1 + r / 100} \\times ${p} = ${v}$` };
        },
        function percentOff(rng) {
            const g = good(rng, 'percent off', 20), d = rc(rng, [5, 10, 15, 20, 25, 30, 35, 40]), s = cents(g.p * d / 100);
            return { clue: `${g.what[0].toUpperCase() + g.what.slice(1)} marked at ${cash(g.p)} is sold for ${cash(cents(g.p - s))}. Find the percentage discount.`, ...amount(d, '%'), worked: `The saving is $${g.p} - ${cents(g.p - s)} = ${s}$. $\\frac{${s}}{${g.p}} \\times 100 = ${d}$` };
        },
    ],
    Medium: [
        function removeGst(rng) {
            const g = good(rng, 'remove gst'), p = 11 * Math.round(g.p / 11);
            return { clue: `The price of ${g.what} is ${cash(p)} with ${n(10)}% GST included. What was the price before GST was added?`, ...cashAnswer(cents(p / 1.1)), worked: `The price is $110\\%$ of the price before GST. $${cashTex(p)} \\div 1.1 = ${cashTex(round(p / 1.1, 2))}$` };
        },
        function twoDiscounts(rng) {
            const g = good(rng, 'two discounts', 20), a = rc(rng, [10, 20, 25, 30]), b = rc(rng, [5, 10, 15, 20]), x = cents(g.p * (1 - a / 100)), y = x * (1 - b / 100);
            if (onEdge(y, 2)) return null;
            return { clue: `${g.what[0].toUpperCase() + g.what.slice(1)} priced at ${cash(g.p)} is reduced by ${n(a)}%. Members then get another ${n(b)}% off the reduced price. What does a member pay${near(y)}?`, ...cashAnswer(cents(y)), worked: `$${round(1 - a / 100, 2)} \\times ${g.p} = ${x}$. $${round(1 - b / 100, 2)} \\times ${x} ${toCent(y)}$` };
        },
        function costPrice(rng) {
            const g = good(rng, 'cost price'), m = rc(rng, [20, 25, 40, 50, 60, 75]), S = cents(g.p * (1 + m / 100));
            return { clue: `A shop sells ${g.what} for ${cash(S)} after a mark-up of ${n(m)}% on the cost price. Find the cost price.`, ...cashAnswer(g.p), worked: `The selling price is $${100 + m}\\%$ of the cost. $${S} \\div ${round(1 + m / 100, 2)} = ${cashTex(g.p)}$` };
        },
        function original(rng) {
            const g = good(rng, 'original'), d = rc(rng, [10, 15, 20, 25, 30, 40]), S = cents(g.p * (1 - d / 100));
            return { clue: `After a discount of ${n(d)}%, ${g.what} costs ${cash(S)}. What was the original price?`, ...cashAnswer(g.p), worked: `The sale price is $${100 - d}\\%$ of the original. $${S} \\div ${round(1 - d / 100, 2)} = ${cashTex(g.p)}$` };
        },
        function beforeVat(rng) {
            const [place, money, r] = rcFresh(rng, VAT, 's6 before vat'), p = step(rng, 40, 400, 20), v = cents(p * (1 + r / 100));
            return { clue: `A price tag in ${place} shows ${coins(v)} ${money}, including VAT of ${n(r)}%. Find the price without VAT.`, ...amount(p, ` ${money}`), worked: `The tag is $${100 + r}\\%$ of the price without VAT. $${v} \\div ${1 + r / 100} = ${p}$` };
        },
        function profit(rng) {
            const g = good(rng, 'profit', 20), m = rc(rng, [10, 15, 20, 25, 35, 45, 55]), S = cents(g.p * (1 + m / 100));
            return { clue: `${pickName(rng)} buys ${g.what} for ${cash(g.p)} and sells it for ${cash(S)}. Find the profit as a percentage of the cost.`, ...amount(m, '%'), worked: `The profit is $${S} - ${g.p} = ${cents(S - g.p)}$. $\\frac{${cents(S - g.p)}}{${g.p}} \\times 100 = ${m}$` };
        },
        function receipt(rng) {
            const a = 10 * ri(rng, 3, 12), b = 10 * ri(rng, 2, 9), f = ri(rng, 8, 30), v = cents(1.1 * (a + b) + f);
            return { clue: `The table shows prices before GST. GST of ${n(10)}% is added to everything except the fresh food. Find the total to pay.`, ...cashAnswer(v), worked: `The taxed goods come to $${a} + ${b} = ${a + b}$. With GST, $1.1 \\times ${a + b} = ${cents(1.1 * (a + b))}$. $${cents(1.1 * (a + b))} + ${f} = ${cashTex(v)}$`, diagram: table(['Item', 'Price ($)'], [[rc(rng, ['Cookware', 'Toys', 'Stationery']), a], [rc(rng, ['Clothing', 'Batteries', 'Pet supplies']), b], ['Fresh food', f]]) };
        },
    ],
    Hard: [
        function singleDiscount(rng) {
            const a = rc(rng, [10, 20, 25, 30, 40]), b = rc(rng, [10, 15, 20, 25, 30]), k = round((1 - a / 100) * (1 - b / 100), 4);
            return { clue: `A ${rc(rng, ['jacket', 'tent', 'watch', 'lamp', 'chair'])} is reduced by ${n(a)}%, and then by a further ${n(b)}%. What single percentage discount gives the same final price?`, ...amount(round(100 - 100 * k, 2), '%'), worked: `What is left is $${round(1 - a / 100, 2)} \\times ${round(1 - b / 100, 2)} = ${k}$ of the price\n$1 - ${k} = ${round(1 - k, 4)}$, which is $${round(100 - 100 * k, 2)}\\%$` };
        },
        function markThenCut(rng) {
            const g = good(rng, 'mark then cut', 20), m = rc(rng, [40, 50, 60, 80, 100]), d = rc(rng, [10, 20, 25, 30]), S = cents(g.p * (1 + m / 100)), f = cents(S * (1 - d / 100)), v = cents(f - g.p);
            if (!whole(S * (1 - d / 100)) || Math.abs(v) < 2) return null;
            return { clue: `A shop buys ${g.what} for ${cash(g.p)}, marks it up by ${n(m)}%, then sells it at ${n(d)}% off. Find the profit or the loss.`, ...say(`${v > 0 ? 'Profit' : 'Loss'} of ${cash(Math.abs(v))}`), worked: `The marked price is $${1 + m / 100} \\times ${g.p} = ${S}$\nThe sale price is $${round(1 - d / 100, 2)} \\times ${S} = ${f}$\n$${Math.max(f, g.p)} - ${Math.min(f, g.p)} = ${Math.abs(v)}$` };
        },
        function overseas(rng) {
            const [place, money, r, lo, hi] = rcFresh(rng, VAT, 's6 overseas'), p = step(rng, 40, 400, 20), T = cents(p * (1 + r / 100)), k = step(rng, lo, hi, 0.01), v = p / k;
            if (onEdge(v, 2)) return null;
            return { clue: `In ${place}, a visitor buys a coat for ${coins(T)} ${money}, which includes ${n(r)}% VAT. The VAT is refunded at the airport. If one Australian dollar buys ${n(k)} ${money}, find the final cost in Australian dollars${near(v)}.`, ...cashAnswer(cents(v)), worked: `Without VAT the price is $${T} \\div ${1 + r / 100} = ${p}$\n$${p} \\div ${k} ${toCent(v)}$` };
        },
        function whichDeal(rng) {
            const p = step(rng, 12, 60, 2), k = rc(rng, [3, 4]), d = rc(rng, [15, 20, 30, 35, 40]), a = p * (k - 1), b = cents(p * k * (1 - d / 100));
            if (a === b) return null;
            return { clue: `T-shirts cost ${cash(p)} each. Shop A has "buy ${n(k)}, pay for ${n(k - 1)}". Shop B has ${n(d)}% off every shirt. Which is cheaper for ${n(k)} shirts, and by how much?`, ...say(`Shop ${a < b ? 'A' : 'B'}, by ${cash(cents(Math.abs(a - b)))}`), worked: `Shop A costs $${k - 1} \\times ${p} = ${a}$\nShop B costs $${round(1 - d / 100, 2)} \\times ${k} \\times ${p} = ${b}$\n$${Math.max(a, b)} - ${Math.min(a, b)} = ${cents(Math.abs(a - b))}$` };
        },
        function gstAfterSale(rng) {
            const g = good(rng, 'gst after sale'), p = 22 * Math.round(g.p / 22), d = rc(rng, [10, 20, 25, 30, 50]), S = cents(p * (1 - d / 100)), v = S / 11;
            if (!whole(v)) return null;
            return { clue: `The marked price of ${g.what} is ${cash(p)}, including ${n(10)}% GST. It is sold at ${n(d)}% off. How much GST is in the sale price?`, ...cashAnswer(cents(v)), worked: `The sale price is $${round(1 - d / 100, 2)} \\times ${p} = ${S}$\n$${S} \\div 11 = ${cashTex(cents(v))}$` };
        },
        function backThroughBoth(rng) {
            const g = good(rng, 'back through both'), m = rc(rng, [20, 25, 40, 50, 60]), x = cents(g.p * (1 + m / 100)), T = cents(x * 1.1);
            return { clue: `A shop marks up ${g.what} by ${n(m)}%, then adds ${n(10)}% GST. A customer pays ${cash(T)}. What did the shop pay for it?`, ...cashAnswer(g.p), worked: `Before GST the price was $${T} \\div 1.1 = ${x}$\n$${x} \\div ${round(1 + m / 100, 2)} = ${cashTex(g.p)}$` };
        },
    ],
};

// ── Payment options and buying on terms ─────────────────────────────────────────
const BIG = [['a television', 900, 2600], ['a lounge', 1200, 3600], ['a fridge', 1100, 3200], ['a washing machine', 700, 1800], ['a computer', 1200, 3400], ['a bed', 800, 2600], ['a ride-on mower', 2400, 5200]];
const big = (rng, key, unit = 50) => { const [what, lo, hi] = rcFresh(rng, BIG, `s6 ${key}`); return { what, P: step(rng, lo, hi, unit) }; };
const EVERY = [['week', 'weekly', 52], ['fortnight', 'fortnightly', 26], ['month', 'monthly', 12]];
/** Terms for a big buy: a deposit, then k payments that add up to more than the cash price. */
function deal(rng, key) {
    const g = big(rng, key), dp = rc(rng, [10, 20, 25]), D = g.P * dp / 100, [every, each, per] = rc(rng, EVERY), years = rc(rng, [1, 2]), k = per * years, R = Math.ceil((g.P - D) * (1 + rc(rng, [0.08, 0.12, 0.16, 0.2]) * years) / k);
    if (!Number.isInteger(D)) return null;
    return { ...g, dp, D, every, each, k, years, R, paid: k * R, T: D + k * R, extra: D + k * R - g.P };
}
const TERMS = {
    Easy: [
        function totalPaid(rng) {
            const d = deal(rng, 'total paid');
            return d && { clue: `${d.what[0].toUpperCase() + d.what.slice(1)} is bought with a deposit of ${cash(d.D)} and ${n(d.k)} ${d.each} payments of ${cash(d.R)}. Find the total cost.`, ...cashAnswer(d.T), worked: `$${d.D} + ${d.k} \\times ${d.R} = ${d.D} + ${d.paid} = ${cashTex(d.T)}$` };
        },
        function deposit(rng) {
            const g = big(rng, 'deposit'), p = rc(rng, [5, 10, 15, 20, 25]), v = cents(g.P * p / 100);
            return { clue: `The cash price of ${g.what} is ${cash(g.P)}. A buyer on terms pays a deposit of ${n(p)}%. How much is the deposit?`, ...cashAnswer(v), worked: `$${pc(p)} \\times ${cashTex(g.P)} = ${cashTex(v)}$` };
        },
        function balance(rng) {
            const g = big(rng, 'balance'), D = step(rng, 100, 500, 25);
            return { clue: `A buyer pays a deposit of ${cash(D)} on ${g.what} priced at ${cash(g.P)}. How much is left to pay, before any interest?`, ...cashAnswer(g.P - D), worked: `$${cashTex(g.P)} - ${cashTex(D)} = ${cashTex(g.P - D)}$` };
        },
        function interestPaid(rng) {
            const d = deal(rng, 'interest paid');
            return d && { clue: `On terms, ${d.what} costs ${cash(d.T)} altogether. The cash price is ${cash(d.P)}. How much extra is paid by buying on terms?`, ...cashAnswer(d.extra), worked: `$${cashTex(d.T)} - ${cashTex(d.P)} = ${cashTex(d.extra)}$` };
        },
        function fourPayments(rng) {
            const v = step(rng, 18, 95, 0.5);
            return { clue: `A buy now, pay later plan splits a price of ${cash(cents(4 * v))} into ${n(4)} equal payments with no interest. Find each payment.`, ...cashAnswer(v), worked: `$${cashTex(cents(4 * v))} \\div 4 = ${cashTex(v)}$` };
        },
        function lateFees(rng) {
            const p = step(rng, 80, 400, 10), f = step(rng, 5, 15, 1), k = ri(rng, 2, 4);
            return { clue: `A buy now, pay later plan charges ${cash(f)} for each late payment. ${pickName(rng)} buys goods for ${cash(p)} and pays late ${n(k)} times. Find the total cost.`, ...cashAnswer(p + k * f), worked: `$${p} + ${k} \\times ${f} = ${cashTex(p + k * f)}$` };
        },
    ],
    Medium: [
        function percentDeposit(rng) {
            const d = deal(rng, 'percent deposit');
            return d && { clue: `The cash price of ${d.what} is ${cash(d.P)}. Terms are ${n(d.dp)}% deposit, then ${n(d.k)} ${d.each} payments of ${cash(d.R)}. Find the total cost on terms.`, ...cashAnswer(d.T), worked: `The deposit is $${pc(d.dp)} \\times ${d.P} = ${d.D}$. $${d.D} + ${d.k} \\times ${d.R} = ${cashTex(d.T)}$` };
        },
        function extraCost(rng) {
            const d = deal(rng, 'extra cost');
            return d && { clue: `${d.what[0].toUpperCase() + d.what.slice(1)} costs ${cash(d.P)} in cash, or a deposit of ${cash(d.D)} and ${n(d.k)} ${d.each} payments of ${cash(d.R)}. How much more is paid on terms?`, ...cashAnswer(d.extra), worked: `On terms, $${d.D} + ${d.k} \\times ${d.R} = ${d.T}$. $${d.T} - ${d.P} = ${cashTex(d.extra)}$` };
        },
        function flatInterest(rng) {
            const g = big(rng, 'flat interest', 100), D = step(rng, 100, 500, 100), r = rc(rng, [8, 9, 10, 12, 15]), y = rc(rng, [2, 3]), B = g.P - D, I = B * r * y / 100;
            return { clue: `A buyer pays ${cash(D)} deposit on ${g.what} priced at ${cash(g.P)}. Interest of ${n(r)}% a year is charged on the balance for ${n(y)} years, at a flat rate. Find the interest.`, ...cashAnswer(I), worked: `The balance is $${g.P} - ${D} = ${B}$. $${pc(r)} \\times ${B} \\times ${y} = ${cashTex(I)}$` };
        },
        function eachPayment(rng) {
            const B = step(rng, 900, 3600, 100), r = rc(rng, [8, 10, 12, 15]), y = rc(rng, [1, 2]), I = B * r * y / 100, k = 12 * y, v = (B + I) / k;
            if (onEdge(v, 2)) return null;
            return { clue: `A balance of ${cash(B)}, plus ${cash(I)} of interest, is repaid in equal monthly payments over ${n(y)} ${y === 1 ? 'year' : 'years'}. Find each payment${near(v)}.`, ...cashAnswer(cents(v)), worked: `The amount owing is $${B} + ${I} = ${B + I}$. $${B + I} \\div ${k} ${toCent(v)}$` };
        },
        function planFees(rng) {
            const v = step(rng, 25, 90, 5), f = step(rng, 6, 10, 1), k = ri(rng, 3, 8), late = step(rng, 10, 15, 1);
            return { clue: `A buy now, pay later account costs ${cash(f)} a month plus ${cash(late)} for a late payment. ${pickName(rng)} makes ${n(4)} payments of ${cash(v)}, one of them late, and keeps the account for ${n(k)} months. Find the total cost.`, ...cashAnswer(4 * v + k * f + late), worked: `The payments are $4 \\times ${v} = ${4 * v}$. The fees are $${k} \\times ${f} + ${late} = ${k * f + late}$. The total is $${cashTex(4 * v + k * f + late)}$` };
        },
        function percentExtra(rng) {
            const P = step(rng, 800, 3200, 200), p = rc(rng, [5, 8, 12, 15, 18, 20, 24, 30]), T = P * (1 + p / 100);
            return { clue: `The cash price of ${rcFresh(rng, BIG, 's6 percent extra')[0]} is ${cash(P)}. On terms it costs ${cash(cents(T))} altogether. What percentage of the cash price is the extra cost?`, ...amount(p, '%'), worked: `The extra cost is $${cents(T)} - ${P} = ${cents(T - P)}$. $\\frac{${cents(T - P)}}{${P}} \\times 100 = ${p}$` };
        },
        function sheetTerms(rng) {
            const d = deal(rng, 'sheet terms');
            return d && { clue: 'Cell B4 of this spreadsheet holds the formula =B1+B2*B3. What value does B4 show?', ...cashAnswer(d.T), worked: `$${d.D} + ${d.k} \\times ${d.R} = ${d.T}$`, diagram: sheet(null, [['Deposit ($)', d.D], ['Number of payments', d.k], ['Each payment ($)', d.R], ['Total cost ($)', '?']]) };
        },
    ],
    Hard: [
        function findPayment(rng) {
            const d = deal(rng, 'find payment');
            return d && { clue: `On terms, ${d.what} costs ${cash(d.extra)} more than its cash price of ${cash(d.P)}. The deposit is ${cash(d.D)}, and the rest is paid in ${n(d.k)} equal ${d.each} payments. Find each payment.`, ...cashAnswer(d.R), worked: `The total is $${d.P} + ${d.extra} = ${d.T}$\nAfter the deposit, $${d.T} - ${d.D} = ${d.paid}$\n$${d.paid} \\div ${d.k} = ${cashTex(d.R)}$` };
        },
        function twoOffers(rng) {
            const g = big(rng, 'two offers', 100), D = 100 * ri(rng, 1, 4), a = Math.ceil((g.P - D) * 1.12 / 12), b = Math.ceil(g.P * rc(rng, [1.1, 1.18, 1.25]) / 104), A = D + 12 * a, B = 104 * b;
            if (Math.abs(A - B) < 10) return null;
            return { clue: `Shop A sells ${g.what} for ${cash(D)} deposit and ${n(12)} monthly payments of ${cash(a)}. Shop B asks for no deposit and ${n(104)} weekly payments of ${cash(b)}. Which costs less, and by how much?`, ...say(`Shop ${A < B ? 'A' : 'B'}, by ${cash(Math.abs(A - B))}`), worked: `Shop A costs $${D} + 12 \\times ${a} = ${A}$\nShop B costs $104 \\times ${b} = ${B}$\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${Math.abs(A - B)}$` };
        },
        function flatRate(rng) {
            const B = step(rng, 1000, 4000, 200), r = rc(rng, [6, 8, 9, 10, 12, 14, 15]), y = rc(rng, [2, 3]), I = B * r * y / 100, D = step(rng, 100, 500, 50);
            return { clue: `${rcFresh(rng, BIG, 's6 flat rate')[0].replace(/^a/, 'A')} priced at ${cash(B + D)} is bought with ${cash(D)} deposit. Over ${n(y)} years the buyer pays ${cash(B + I)} more. What yearly flat rate of interest is charged on the balance?`, ...amount(r, '%'), worked: `The balance is $${B + D} - ${D} = ${B}$, and the interest is $${B + I} - ${B} = ${I}$\nEach year's interest is $${I} \\div ${y} = ${I / y}$\n$\\frac{${I / y}}{${B}} \\times 100 = ${r}$` };
        },
        function fullTerms(rng) {
            const g = big(rng, 'full terms', 100), dp = rc(rng, [10, 20, 25]), r = rc(rng, [8, 10, 12]), y = rc(rng, [1, 2, 3]), D = g.P * dp / 100, B = g.P - D, I = cents(B * r * y / 100), k = 12 * y, v = (B + I) / k;
            if (onEdge(v, 2)) return null;
            return { clue: `The price of ${g.what} is ${cash(g.P)}. Terms are ${n(dp)}% deposit, with ${n(r)}% a year flat interest on the balance, repaid monthly over ${n(y)} ${y === 1 ? 'year' : 'years'}. Find each monthly payment${near(v)}.`, ...cashAnswer(cents(v)), worked: `The balance is $${g.P} - ${pc(dp)} \\times ${g.P} = ${B}$\nThe interest is $${pc(r)} \\times ${B} \\times ${y} = ${I}$\n$(${B} + ${I}) \\div ${k} ${toCent(v)}$` };
        },
        function saveInstead(rng) {
            const d = deal(rng, 'save instead');
            if (!d || d.every === 'month') return null;
            const k = Math.ceil((d.P - d.D) / d.R);
            if (d.k - k < 3) return null;
            return { clue: `A buyer could pay ${cash(d.D)} deposit and ${n(d.k)} ${d.each} payments of ${cash(d.R)} for ${d.what}, or keep the ${cash(d.D)} and save ${cash(d.R)} a ${d.every} until the cash price of ${cash(d.P)} is reached. How many ${d.every}s of saving does it take?`, ...amount(k, ` ${d.every}s`), worked: `The amount to save is $${d.P} - ${d.D} = ${d.P - d.D}$\n$${d.P - d.D} \\div ${d.R} ${eq((d.P - d.D) / d.R, round((d.P - d.D) / d.R, 2))} ${round((d.P - d.D) / d.R, 2)}$\nRound up to ${n(k)}` };
        },
        function bestReason(rng) {
            const d = deal(rng, 'best reason');
            return d && { ...mcq(rng, `${d.what[0].toUpperCase() + d.what.slice(1)} costs ${cash(d.P)} in cash, or ${cash(d.D)} deposit and ${n(d.k)} ${d.each} payments of ${cash(d.R)}. Which statement is correct?`, [`Terms cost ${cash(d.extra)} more, but spread the cost over time`, `Terms are cheaper, as each payment is only ${cash(d.R)}`, `Terms cost ${cash(d.paid)} more than paying cash`, 'Both ways cost the same in the end']), worked: `On terms, the total is $${d.D} + ${d.k} \\times ${d.R} = ${d.T}$\n$${d.T} - ${d.P} = ${d.extra}$` };
        },
    ],
};

// ── The cost of a vehicle ───────────────────────────────────────────────────────
const COVER = [
    ['Compulsory third party (CTP)', 'people who are hurt in a crash', 'It has to be held before a car can be registered'],
    ['Third party property', 'damage to other people\'s cars and property only', 'It does not repair the driver\'s own car'],
    ['Comprehensive', 'damage to the driver\'s own car and to other people\'s property', 'It is the widest cover'],
];
/** Duty of $3 for each $100 up to $45 000, then $5 for each $100: the rule is printed in the question. */
const duty = (P) => (P <= 45000 ? 3 * P / 100 : 1350 + 5 * (P - 45000) / 100);
const VEHICLE = {
    Easy: [
        function stampDuty(rng) {
            const P = step(rng, 6000, 44000, 100);
            return { clue: `Stamp duty on a car is ${cash(3)} for every ${cash(100)} of its price. Find the stamp duty on a car that costs ${cash(P)}.`, ...cashAnswer(duty(P)), worked: `$${P} \\div 100 \\times 3 = ${cashTex(duty(P))}$` };
        },
        function onRoad(rng) {
            const P = step(rng, 8000, 38000, 500), D = duty(P), t = ri(rng, 32, 44), r = ri(rng, 360, 620), c = ri(rng, 420, 780);
            return { clue: 'The table shows the costs of putting a car on the road. Find the total.', ...cashAnswer(P + D + t + r + c), worked: `$${P} + ${D} + ${t} + ${r} + ${c} = ${cashTex(P + D + t + r + c)}$`, diagram: table(['Item', 'Cost ($)'], [['Price', P], ['Stamp duty', D], ['Transfer fee', t], ['Registration', r], ['CTP insurance', c]]) };
        },
        function fuel(rng) {
            const L = step(rng, 28, 62, 1), p = step(rng, 1.65, 2.35, 0.05), v = cents(L * p);
            return { clue: `Petrol costs ${cash(p)} a litre. Find the cost of ${n(L)} L.`, ...cashAnswer(v), worked: `$${L} \\times ${p} = ${cashTex(v)}$` };
        },
        function cover(rng) {
            const [name, what, why] = rcFresh(rng, COVER, 's6 cover');
            return { ...mcq(rng, `Which type of car insurance pays for ${what}?`, [name, ...COVER.filter(c => c[0] !== name).map(c => c[0]), 'Extended warranty']), worked: `${name} insurance. ${why}` };
        },
        function perWeek(rng) {
            const w = step(rng, 60, 240, 5), Y = 52 * w;
            return { clue: `It costs ${cash(Y)} a year to run a car. How much is this a week?`, ...cashAnswer(w), worked: `$${cashTex(Y)} \\div 52 = ${cashTex(w)}$` };
        },
        function loanTotal(rng) {
            const k = 12 * ri(rng, 3, 7), R = step(rng, 240, 780, 10);
            return { clue: `A car loan is repaid with ${n(k)} monthly payments of ${cash(R)}. Find the total repaid.`, ...cashAnswer(k * R), worked: `$${k} \\times ${R} = ${cashTex(k * R)}$` };
        },
    ],
    Medium: [
        function bigDuty(rng) {
            const P = step(rng, 46000, 98000, 500);
            return { clue: `Stamp duty on a car is ${cash(1350)}, plus ${cash(5)} for every ${cash(100)} of the price above ${cash(45000)}. Find the stamp duty on a car that costs ${cash(P)}.`, ...cashAnswer(duty(P)), worked: `The part above is $${P} - 45000 = ${P - 45000}$. $1350 + ${P - 45000} \\div 100 \\times 5 = ${cashTex(duty(P))}$` };
        },
        function tripFuel(rng) {
            const c = step(rng, 5, 12, 0.5), d = step(rng, 200, 900, 50), p = step(rng, 1.7, 2.3, 0.05), L = c * d / 100, v = L * p;
            if (onEdge(v, 2)) return null;
            return { clue: `A car uses ${n(c)} L of petrol for every ${n(100)} km. Petrol costs ${cash(p)} a litre. Find the cost of petrol for ${n(d)} km${near(v)}.`, ...cashAnswer(cents(v)), worked: `The trip uses $${d} \\div 100 \\times ${c} = ${round(L, 3)}$ L. $${round(L, 3)} \\times ${p} ${toCent(v)}$` };
        },
        function yearly(rng) {
            const f = step(rng, 35, 95, 5), r = step(rng, 380, 620, 10), i = step(rng, 700, 1600, 20), s = step(rng, 180, 420, 10), v = 52 * f + r + i + 2 * s;
            return { clue: 'The table shows the running costs of a car. Find the total for a year.', ...cashAnswer(v), worked: `Fuel is $52 \\times ${f} = ${52 * f}$ and services are $2 \\times ${s} = ${2 * s}$. $${52 * f} + ${2 * s} + ${r} + ${i} = ${cashTex(v)}$`, diagram: table(['Item', 'Cost ($)', 'How often'], [['Fuel', f, 'weekly'], ['Service', s, 'twice a year'], ['Registration', r, 'yearly'], ['Insurance', i, 'yearly']]) };
        },
        function perKilometre(rng) {
            const d = 1000 * ri(rng, 8, 20), c = ri(rng, 32, 78), Y = d * c / 100;
            return { clue: `A car costs ${cash(Y)} to run in a year and travels ${n(d)} km. Find the cost for each kilometre, in cents.`, ...amount(c, ' cents'), worked: `$${Y} \\div ${d} = ${c / 100}$ dollars, which is ${n(c)} cents` };
        },
        function loanInterest(rng) {
            const P = step(rng, 12000, 38000, 1000), D = step(rng, 1000, 5000, 500), y = ri(rng, 3, 6), k = 12 * y, R = Math.ceil((P - D) * (1 + 0.05 * y) / k), I = k * R - (P - D);
            return { clue: `A car costs ${cash(P)}. The buyer pays ${cash(D)} and borrows the rest, repaying ${cash(R)} a month for ${n(y)} years. How much interest is paid?`, ...cashAnswer(I), worked: `The loan is $${P} - ${D} = ${P - D}$. The repayments are $${k} \\times ${R} = ${k * R}$. $${k * R} - ${P - D} = ${cashTex(I)}$` };
        },
        function sheetCar(rng) {
            const f = step(rng, 35, 95, 5), r = step(rng, 380, 620, 10), i = step(rng, 700, 1600, 20);
            return { clue: 'Cell B4 of this spreadsheet holds the formula =52*B1+B2+B3. What value does B4 show?', ...cashAnswer(52 * f + r + i), worked: `$52 \\times ${f} + ${r} + ${i} = ${52 * f + r + i}$`, diagram: sheet(null, [['Fuel each week ($)', f], ['Registration ($)', r], ['Insurance ($)', i], ['Cost for a year ($)', '?']]) };
        },
        function monthlyShare(rng) {
            const m = step(rng, 150, 420, 5), r = 12 * step(rng, 30, 55, 5), i = 12 * step(rng, 60, 130, 5);
            return { clue: `Registration costs ${cash(r)} and insurance costs ${cash(i)} a year. The loan payment is ${cash(m)} a month. Find the total cost for each month.`, ...cashAnswer(m + (r + i) / 12), worked: `$(${r} + ${i}) \\div 12 = ${(r + i) / 12}$. $${(r + i) / 12} + ${m} = ${cashTex(m + (r + i) / 12)}$` };
        },
    ],
    Hard: [
        function priceFromDuty(rng) {
            const P = step(rng, 47000, 96000, 500), S = duty(P);
            return { clue: `Stamp duty on a car is ${cash(1350)}, plus ${cash(5)} for every ${cash(100)} of the price above ${cash(45000)}. The duty on a car was ${cash(S)}. Find its price.`, ...cashAnswer(P), worked: `The duty on the part above is $${S} - 1350 = ${S - 1350}$\nThat part is $${S - 1350} \\div 5 \\times 100 = ${P - 45000}$\n$45000 + ${P - 45000} = ${cashTex(P)}$` };
        },
        function twoCars(rng) {
            const d = 1000 * ri(rng, 10, 20), p = step(rng, 1.7, 2.3, 0.1), a = ri(rng, 9, 12), b = step(rng, 4, 6, 0.5), A = cents(d / 100 * a * p), B = cents(d / 100 * b * p);
            return { clue: `A petrol car uses ${n(a)} L per ${n(100)} km and a hybrid uses ${n(b)} L per ${n(100)} km. Petrol costs ${cash(p)} a litre. How much does the hybrid save in fuel over ${n(d)} km?`, ...cashAnswer(cents(A - B)), worked: `The hybrid saves $${a} - ${b} = ${a - b}$ L every $100$ km\n$${d} \\div 100 \\times ${a - b} = ${d / 100 * (a - b)}$ L\n$${d / 100 * (a - b)} \\times ${p} = ${cashTex(cents(A - B))}$` };
        },
        function paysBack(rng) {
            const s = step(rng, 600, 1500, 50), y = ri(rng, 3, 8), extra = s * y - 50 * ri(rng, 1, Math.floor(s / 50) - 1);
            return { clue: `A hybrid costs ${cash(extra)} more than the petrol model, but saves ${cash(s)} a year in fuel. In which year does the saving first cover the extra cost?`, answer: String(y), answerDisplay: `Year ${n(y)}`, worked: `$${extra} \\div ${s} ${eq(extra / s, round(extra / s, 2))} ${round(extra / s, 2)}$\nAfter ${n(y - 1)} years the saving is $${s * (y - 1)}$, and after ${n(y)} years it is $${s * y}$` };
        },
        function firstYear(rng) {
            const P = step(rng, 12000, 40000, 1000), D = duty(P), r = step(rng, 380, 620, 10), i = step(rng, 700, 1600, 20), f = step(rng, 35, 90, 5), v = P + D + r + i + 52 * f;
            return { clue: `A car costs ${cash(P)}. Stamp duty is ${cash(3)} for every ${cash(100)}, registration is ${cash(r)}, insurance is ${cash(i)} and fuel is ${cash(f)} a week. Find the total cost in the first year.`, ...cashAnswer(v), worked: `Stamp duty is $${P} \\div 100 \\times 3 = ${D}$\nFuel is $52 \\times ${f} = ${52 * f}$\n$${P} + ${D} + ${r} + ${i} + ${52 * f} = ${cashTex(v)}$` };
        },
        function howFar(rng) {
            const c = rc(rng, [5, 6, 8, 10, 12]), p = step(rng, 1.8, 2.2, 0.1), d = 50 * ri(rng, 6, 18), L = c * d / 100, B = cents(L * p);
            return { clue: `A car uses ${n(c)} L per ${n(100)} km, and petrol costs ${cash(p)} a litre. How far can it go on ${cash(B)} of petrol?`, ...amount(d, ' km'), worked: `The money buys $${B} \\div ${p} = ${round(L, 2)}$ L\n$${round(L, 2)} \\div ${c} \\times 100 = ${d}$` };
        },
        function loanChoice(rng) {
            const B = step(rng, 10000, 30000, 1000), a = Math.ceil(B * 1.18 / 36), b = Math.ceil(B * 1.32 / 60), A = 36 * a, C = 60 * b;
            return { clue: `A loan of ${cash(B)} can be repaid at ${cash(a)} a month for ${n(3)} years, or ${cash(b)} a month for ${n(5)} years. How much more does the longer loan cost altogether?`, ...cashAnswer(C - A), worked: `Three years costs $36 \\times ${a} = ${A}$\nFive years costs $60 \\times ${b} = ${C}$\n$${C} - ${A} = ${cashTex(C - A)}$` };
        },
        function weeklyAll(rng) {
            const R = step(rng, 260, 620, 20), f = step(rng, 40, 90, 5), w = step(rng, 30, 60, 1), y = 52 * w, v = 12 * R / 52 + f + w;
            if (onEdge(v, 2)) return null;
            return { clue: `A car loan costs ${cash(R)} a month, registration and insurance cost ${cash(y)} a year, and fuel costs ${cash(f)} a week. Find the total cost each week${near(v)}.`, ...cashAnswer(cents(v)), worked: `The loan and yearly costs are $12 \\times ${R} + ${y} = ${12 * R + y}$ a year\n$${12 * R + y} \\div 52 ${toCent((12 * R + y) / 52)}$\nAdd the fuel: $${cashTex(cents((12 * R + y) / 52))} + ${cashTex(f)} = ${cashTex(cents(v))}$` };
        },
    ],
};

export const MANAGING_KINDS = { prices: PRICES, terms: TERMS, vehicle: VEHICLE, bills: BILLS, budgets: BUDGETS };
