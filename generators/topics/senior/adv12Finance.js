// generators/topics/senior/adv12Finance.js — Year 12 Advanced, Financial mathematics (MAV-12-08).
// Annuities and loans are worked as geometric series, which is what sets this course apart from Standard.
//   Easy   — one step of the model, one value from a formula
//   Medium — a series to add, a payment to find
//   Hard   — show the formula for A_n, find how long, change part-way

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, merged, n, only, onEdge, say, step, inCents } from '../../shared/senior.js';
import { cents, interest, paid, payable, toCent } from '../../shared/finance.js';
import { INVEST_2 } from './std12Invest.js';
import { ANNUITIES_2 } from './std12Annuities.js';
import { LOANS_2 } from './std12Loans.js';

const GOALS = ['a house deposit', 'a car', 'a trip', 'a boat', 'a new kitchen', 'retirement', 'university fees', 'a caravan'];
const PER = ['quarterly', 'monthly', 'half-yearly', 'yearly'];
/** An annuity or a loan: R per period at rate r a period for N periods, with q = 1 + r. */
function terms(rng, key, lo = 2, hi = 12) {
    const Q = interest(rng, `adv12 ${key}`, PER), years = ri(rng, lo, hi), N = Q.per * years, r = Q.r, q = round(1 + r, 6);
    return { ...Q, years, N, r, q, who: pickName(rng), goal: rcFresh(rng, GOALS, `adv12 goal ${key}`), R: step(rng, Q.per > 4 ? 100 : 500, Q.per > 4 ? 900 : 5000, 100) };
}
const rateOf = (T) => `${n(T.p)}% p.a., compounding ${T.each}`;
const gs = (T) => `\\frac{${T.q}^{${T.N}} - 1}{${T.r}}`;

const GROWTH = {
    Easy: [
        function asSequence(rng) {
            const P = step(rng, 1000, 20000, 500), p = rc(rng, [3, 4, 5, 6, 8, 10]), q = round(1 + p / 100, 2);
            return { clue: `${cash(P)} earns ${n(p)}% p.a., compounding yearly. The values at the end of each year form a geometric sequence. Find its common ratio and its first term.`, ...say(`$r = ${q}$, $a = ${cashTex(round(P * q, 2))}$`), worked: `Each year the value is multiplied by $1 + ${p / 100} = ${q}$. After one year: $${P} \\times ${q} = ${cashTex(round(P * q, 2))}$` };
        },
    ],
    Medium: [
        function yearsByLogs(rng) {
            const m = rc(rng, [2, 3]), p = rc(rng, [3, 4, 5, 6, 7, 8, 9]), q = round(1 + p / 100, 2), v = Math.log(m) / Math.log(q), N = Math.ceil(v);
            return v - Math.floor(v) < 0.03 || N - v < 0.03 ? null : { clue: `${cash(step(rng, 1000, 30000, 500))} is invested at ${n(p)}% p.a., compounding yearly. Use logarithms to find the first whole number of years after which it has at least ${m === 2 ? 'doubled' : 'tripled'}.`, ...amount(N, ' years'), worked: `$${q}^n \\ge ${m}$, so $n \\ge \\frac{\\ln ${m}}{\\ln ${q}}$, which is about $${v.toFixed(2)}$. So $n = ${N}$` };
        },
    ],
    Hard: [
        function rateNeeded(rng) {
            const y = ri(rng, 4, 15), m = rc(rng, [1.5, 2, 2.5, 3]), v = (m ** (1 / y) - 1) * 100, r = round(v, 2), P = step(rng, 2000, 20000, 2000);
            return onEdge(v, 2) ? null : { clue: `What yearly compound rate turns ${cash(P)} into ${cash(P * m)} in ${n(y)} years? Give it as a percentage to 2 decimal places.`, ...amount(r, '%'), worked: `$(1 + r)^{${y}} = ${m}$\n$1 + r = \\sqrt[${y}]{${m}} \\approx ${round(m ** (1 / y), 6)}$\nThe rate is $${r}$%` };
        },
        function continuousLimit(rng) {
            const P = step(rng, 1000, 20000, 1000), p = rc(rng, [4, 5, 6, 8, 10]), A = P * (1 + p / 100), B = P * (1 + p / 36500) ** 365, d = cents(B) - cents(A);
            return !payable(A, B) ? null : { clue: `${cash(P)} is invested for one year at ${n(p)}% p.a. How much more interest does it earn compounding daily than compounding yearly? Use $365$ days, and round each value to the nearest cent.`, ...cashAnswer(cents(d)), worked: `Yearly: $${P} \\times ${1 + p / 100} ${toCent(A)}$\nDaily: $${P} \\times \\left(1 + \\frac{${p / 100}}{365}\\right)^{365} ${toCent(B)}$\n$${inCents(B)} - ${inCents(A)} = ${cashTex(cents(d))}$` };
        },
    ],
};

const ANNUITY = {
    Easy: [
        function seriesTerms(rng) {
            const T = terms(rng, 'terms');
            return { ...mcq(rng, `${cash(T.R)} is paid at the end of each ${T.unit} into an account that earns ${n(round(T.r * 100, 4))}% per ${T.unit}. Which series gives its value after $3$ ${T.many}?`, [`$${T.R} + ${T.R} \\times ${T.q} + ${T.R} \\times ${T.q}^2$`, `$${T.R} \\times ${T.q} + ${T.R} \\times ${T.q}^2 + ${T.R} \\times ${T.q}^3$`, `$3 \\times ${T.R} \\times ${T.q}^3$`, `$${T.R} + ${T.R} \\times ${T.r} + ${T.R} \\times ${T.r}^2$`]), worked: `The last payment has just been made, the one before it has earned interest once, and the first has earned it twice` };
        },
        function oneContribution(rng) {
            const T = terms(rng, 'one', 1, 5), k = ri(rng, 1, Math.min(8, T.N)), v = T.R * T.q ** k;
            return !payable(v) ? null : { clue: `${T.who} pays ${cash(T.R)} into an account for ${T.goal}. It earns ${n(round(T.r * 100, 4))}% per ${T.unit}. What is this one payment worth after ${k === 1 ? `one ${T.unit}` : `${n(k)} ${T.many}`}?`, ...paid(v), worked: `$${T.R} \\times ${T.q}^{${k}} ${toCent(v)}$` };
        },
    ],
    Medium: [
        function futureSeries(rng) {
            const T = terms(rng, 'future'), v = T.R * (T.q ** T.N - 1) / T.r;
            return !payable(v) ? null : { clue: `${T.who} saves for ${T.goal} by paying ${cash(T.R)} at the end of each ${T.unit} for ${n(T.years)} years, at ${rateOf(T)}. Use a geometric series to find the final value.`, ...paid(v), worked: `$${T.r === round(T.p / 100, 6) ? `n = ${T.N}$` : `r = ${T.p / 100} \\div ${T.per} = ${T.r}$ and $n = ${T.per} \\times ${T.years} = ${T.N}$`}\nThe series has $a = ${T.R}$ and common ratio $${T.q}$\n$${T.R} \\times ${gs(T)} ${toCent(v)}$` };
        },
        function startOfPeriod(rng) {
            const T = terms(rng, 'due', 2, 6), v = T.R * T.q * (T.q ** T.N - 1) / T.r;
            return !payable(v) ? null : { clue: `${cash(T.R)} is paid in at the start of each ${T.unit} for ${n(T.years)} years. The account earns ${n(round(T.r * 100, 4))}% per ${T.unit}. Find its value at the end.`, ...paid(v), worked: `Every payment earns interest at least once, so the first term is $${T.R} \\times ${T.q}$\nWith $n = ${T.N}$: $${T.R} \\times ${T.q} \\times ${gs(T)} ${toCent(v)}$` };
        },
        function paymentForGoal(rng) {
            const T = terms(rng, 'goalpay'), F = step(rng, 10000, 90000, 5000), v = F * T.r / (T.q ** T.N - 1);
            return !payable(v) ? null : { clue: `${T.who} wants ${cash(F)} for ${T.goal} in ${n(T.years)} years. What payment at the end of each ${T.unit} is needed at ${rateOf(T)}?`, ...paid(v), worked: `With $n = ${T.N}$ and a common ratio of $${T.q}$: $M \\times ${gs(T)} = ${F}$. So $M = ${F} \\times \\frac{${T.r}}{${T.q}^{${T.N}} - 1} ${toCent(v)}$` };
        },
    ],
    Hard: [
        function showAnnuity(rng) {
            const T = terms(rng, 'show', 3, 10), F = T.R * (T.q ** T.N - 1) / T.r, K = round(T.R / T.r, 2);
            return !Number.isInteger(K) || !payable(F) ? null : { clue: `${cash(T.R)} is paid in at the end of each ${T.unit}, and the account earns ${n(round(T.r * 100, 4))}% per ${T.unit}. Show that its value after $n$ ${T.many} is $${K}(${T.q}^n - 1)$, and find the value after ${n(T.years)} years.`, ...paid(F), worked: `$A_n = ${T.R}(1 + ${T.q} + ${T.q}^2 + \\ldots + ${T.q}^{n - 1})$\nThis is a geometric series, and $${T.R} \\div ${T.r} = ${K}$\n$n = ${T.N}$: $${K} \\times (${T.q}^{${T.N}} - 1) ${toCent(F)}$` };
        },
        function howManyPayments(rng) {
            const T = terms(rng, 'howmany'), F = T.R * ri(rng, 10, 40), x = 1 + F * T.r / T.R, v = Math.log(x) / Math.log(T.q), N = Math.ceil(v);
            return v - Math.floor(v) < 0.03 || N - v < 0.03 ? null : { clue: `${T.who} pays ${cash(T.R)} at the end of each ${T.unit} into an account that earns ${n(round(T.r * 100, 4))}% per ${T.unit}. How many payments are needed for it to reach ${cash(F)}?`, ...amount(N), worked: `$${T.R} \\times \\frac{${T.q}^n - 1}{${T.r}} \\ge ${F}$\n$${T.q}^n \\ge ${round(x, 6)}$\n$n \\ge \\frac{\\ln ${round(x, 6)}}{\\ln ${T.q}}$, which is about $${v.toFixed(2)}$, so $n = ${N}$` };
        },
        function stopThenLeave(rng) {
            const T = terms(rng, 'stop', 2, 8), y = ri(rng, 2, 8), v = T.R * (T.q ** T.N - 1) / T.r, w = v * T.q ** (T.per * y);
            return !payable(v, w) ? null : { clue: `${cash(T.R)} is paid in at the end of each ${T.unit} for ${n(T.years)} years, at ${rateOf(T)}. The payments then stop, and the money is left for ${n(y)} more years. Find the final value.`, ...paid(w), worked: `After ${n(T.years)} years: $${T.R} \\times ${gs(T)} ${toCent(v)}$\nThen it compounds for $${T.per} \\times ${y} = ${T.per * y}$ more ${T.many}\n$${T.R} \\times ${gs(T)} \\times ${T.q}^{${T.per * y}} ${toCent(w)}$` };
        },
        function drawDownSeries(rng) {
            const T = terms(rng, 'draw', 5, 20), P = step(rng, 100000, 900000, 50000), v = P * T.q ** T.N * T.r / (T.q ** T.N - 1);
            return !payable(v) ? null : { clue: `${T.who} retires with ${cash(P)}, which earns ${rateOf(T)}. Equal amounts are taken out at the end of each ${T.unit}, and the money lasts ${n(T.years)} years. How much is each one?`, ...paid(v), worked: `$n = ${T.N}$: $A_{${T.N}} = ${P} \\times ${T.q}^{${T.N}} - M \\times ${gs(T)}$\nThe money has run out, so $A_{${T.N}} = 0$\n$M = \\frac{${P} \\times ${T.q}^{${T.N}} \\times ${T.r}}{${T.q}^{${T.N}} - 1} ${toCent(v)}$` };
        },
    ],
};

const THINGS = [['a home', 300000, 900000, 50000, 15, 30], ['a car', 10000, 60000, 5000, 3, 7], ['a boat', 20000, 90000, 5000, 4, 10], ['a shop', 100000, 400000, 20000, 8, 15], ['a caravan', 20000, 80000, 5000, 4, 8], ['solar panels', 6000, 20000, 1000, 3, 6]];
function loan(rng, key) {
    const [what, a, b, s, lo, hi] = rcFresh(rng, THINGS, `adv12 loan ${key}`), P = step(rng, a, b, s), p = rc(rng, [4.8, 6, 7.2, 8.4, 9, 9.6, 12]), r = round(p / 1200, 6), years = ri(rng, lo, hi), N = 12 * years, q = round(1 + r, 6), exact = P * q ** N * r / (q ** N - 1);
    return { what, P, p, r, q, years, N, exact, M: Math.ceil(exact / 10) * 10, who: pickName(rng) };
}
const LOAN = {
    Easy: [
        function firstRepayment(rng) {
            const L = loan(rng, 'first'), v = L.P * L.q - L.M;
            return !payable(v) ? null : { clue: `A loan of ${cash(L.P)} for ${L.what} is charged ${n(round(L.r * 100, 4))}% a month. Each monthly repayment is ${cash(L.M)}. Find $A_1$, the amount owing after the first repayment.`, ...paid(v), worked: `$A_1 = ${L.P} \\times ${L.q} - ${L.M} ${toCent(v)}$` };
        },
        function whichRecurrence(rng) {
            const L = loan(rng, 'recur');
            return { ...mcq(rng, `A loan for ${L.what} is charged ${n(round(L.r * 100, 4))}% a month, and ${cash(L.M)} is repaid at the end of each month. Which rule links one month's balance to the next?`, [`$A_{n + 1} = ${L.q}A_n - ${L.M}$`, `$A_{n + 1} = ${L.q}(A_n + ${L.M})$`, `$A_{n + 1} = ${L.r}A_n - ${L.M}$`, `$A_{n + 1} = ${L.q}A_n + ${L.M}$`]), worked: `The balance grows by a factor of $1 + ${L.r} = ${L.q}$, and then $${L.M}$ is taken off` };
        },
    ],
    Medium: [
        function repaymentSeries(rng) {
            const L = loan(rng, 'repay');
            return !payable(L.exact) ? null : { clue: `${L.who} borrows ${cash(L.P)} for ${L.what} at ${n(L.p)}% p.a., charged monthly, and repays it in equal monthly amounts over ${n(L.years)} years. Find the monthly repayment.`, ...paid(L.exact), worked: `$r = ${L.r}$ and $n = ${L.N}$. The balance is $0$ after the last one: $${L.P} \\times ${L.q}^{${L.N}} = M \\times \\frac{${L.q}^{${L.N}} - 1}{${L.r}}$. So $M ${toCent(L.exact)}$` };
        },
        function balanceAfter(rng) {
            const L = loan(rng, 'after'), y = ri(rng, 1, L.years - 1), k = 12 * y, v = L.P * L.q ** k - L.M * (L.q ** k - 1) / L.r;
            return !payable(v) ? null : { clue: `${L.who} borrows ${cash(L.P)} for ${L.what} at ${n(L.p)}% p.a., charged monthly, and repays ${cash(L.M)} a month. How much is owing after ${y === 1 ? 'one year' : `${n(y)} years`}?`, ...paid(v), worked: `$r = ${L.r}$ and $n = ${k}$: $A_{${k}} = ${L.P} \\times ${L.q}^{${k}} - ${L.M} \\times \\frac{${L.q}^{${k}} - 1}{${L.r}} ${toCent(v)}$` };
        },
        function totalInterestPaid(rng) {
            const L = loan(rng, 'interest'), M = cents(L.exact), T = cents(M * L.N), I = cents(T - L.P);
            return !payable(L.exact) ? null : { clue: `A loan of ${cash(L.P)} for ${L.what} is repaid over ${n(L.years)} years with monthly repayments of ${cash(M)}. How much interest is paid in total?`, ...cashAnswer(I), worked: `There are $12 \\times ${L.years} = ${L.N}$ repayments: $${L.N} \\times ${M} = ${cashTex(T)}$. Take away the loan: $${T} - ${L.P} = ${cashTex(I)}$` };
        },
    ],
    Hard: [
        function showBalance(rng) {
            const L = loan(rng, 'show'), K = round(L.M / L.r, 4);
            return !Number.isInteger(K) ? null : { clue: `${cash(L.P)} is borrowed at ${n(round(L.r * 100, 4))}% a month and ${cash(L.M)} is repaid each month. Show that the amount owing after $n$ months is $A_n = ${K} - ${K - L.P} \\times ${L.q}^n$.`, ...say('Proof in the working'), worked: `$A_n = ${L.P} \\times ${L.q}^n - ${L.M}(1 + ${L.q} + \\ldots + ${L.q}^{n - 1})$\nThe series adds to $\\frac{${L.q}^n - 1}{${L.r}}$, and $${L.M} \\div ${L.r} = ${K}$\n$${L.P} - ${K} = -${K - L.P}$, so $A_n = ${K} - ${K - L.P} \\times ${L.q}^n$` };
        },
        function monthsToRepay(rng) {
            const L = loan(rng, 'months'), M = Math.ceil(L.M * rc(rng, [1.1, 1.2, 1.3]) / 50) * 50, x = M / (M - L.P * L.r), v = Math.log(x) / Math.log(L.q), N = Math.ceil(v);
            return v - Math.floor(v) < 0.04 || N - v < 0.04 ? null : { clue: `${L.who} owes ${cash(L.P)} on ${L.what} at ${n(round(L.r * 100, 4))}% a month, and repays ${cash(M)} at the end of each month. How many repayments are made, with the last one smaller?`, ...amount(N), worked: `$${L.P} \\times ${L.q}^n = ${M} \\times \\frac{${L.q}^n - 1}{${L.r}}$\n$${L.q}^n(${M} - ${round(L.P * L.r, 4)}) = ${M}$\n$n = \\frac{\\ln ${M} - \\ln ${round(M - L.P * L.r, 4)}}{\\ln ${L.q}} \\approx ${v.toFixed(2)}$, so there are $${N}$` };
        },
        function interestFreeStart(rng) {
            const L = loan(rng, 'free'), k = rc(rng, [3, 6, 12]), P2 = L.P - k * L.M, N = L.N - k;
            if (P2 <= 0) return null;
            const v = P2 * L.q ** N * L.r / (L.q ** N - 1);
            return !payable(v) ? null : { clue: `${cash(L.P)} is borrowed for ${L.what}, to be repaid over ${n(L.years)} years. The first ${n(k)} months are free of interest, with repayments of ${cash(L.M)}. Interest is then ${n(round(L.r * 100, 4))}% a month. What equal repayment clears the rest on time?`, ...paid(v), worked: `After the interest-free time: $${L.P} - ${k} \\times ${L.M} = ${P2}$\n$${L.N} - ${k} = ${N}$ repayments are left\n$M = \\frac{${P2} \\times ${L.q}^{${N}} \\times ${L.r}}{${L.q}^{${N}} - 1} ${toCent(v)}$` };
        },
        function shorterTerm(rng) {
            const L = loan(rng, 'short'), y = L.years - ri(rng, 1, Math.max(1, Math.floor(L.years / 3))), f = (Y) => L.P * L.q ** (12 * Y) * L.r / (L.q ** (12 * Y) - 1), a = f(L.years), b = f(y), I = Math.round(cents(a) * L.N - cents(b) * 12 * y);
            return !payable(a, b) ? null : { clue: `${cash(L.P)} is borrowed for ${L.what} at ${n(L.p)}% p.a., charged monthly. How much less is paid in total if it is repaid over ${n(y)} years in place of ${n(L.years)}? Round each repayment to the nearest cent, and the answer to the nearest dollar.`, ...cashAnswer(I), worked: `$M = \\frac{${L.P} \\times ${L.q}^n \\times ${L.r}}{${L.q}^n - 1}$. With $n = ${L.N}$, $M ${toCent(a)}$, and $${L.N} \\times ${inCents(a)} = ${cashTex(cents(cents(a) * L.N))}$\nWith $n = ${12 * y}$, $M ${toCent(b)}$, and $${12 * y} \\times ${inCents(b)} = ${cashTex(cents(cents(b) * 12 * y))}$\nThe difference is $${cashTex(I)}$` };
        },
    ],
};
export const FINANCE_A = {
    compound: merged(GROWTH, only(INVEST_2.interest, 'futureValue', 'rateForPeriod', 'periodsIn', 'moreOften', 'interestEarned', 'inflation', 'appreciation', 'presentValue', 'findRate', 'howLong', 'changePeriod')),
    annuities: merged(ANNUITY, only(ANNUITIES_2.model, 'interestCell', 'endCell', 'twoPeriods', 'sheetCell')),
    loans: merged(LOAN, only(LOANS_2.loans, 'monthInterest', 'endBalance', 'totalRepaid', 'monthlyRate', 'tableCell', 'severalMonths')),
};
