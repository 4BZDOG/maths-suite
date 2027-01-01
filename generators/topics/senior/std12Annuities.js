// generators/topics/senior/std12Annuities.js — Year 12 Standard 2, annuities (MST-12-S2-03).
// A contribution is always made at the end of its period, as in the syllabus. The interest-factor tables
// are worked out here, to 4 decimal places, and contributions are multiples of $100 so that a product
// with a factor is exact to the cent.
//   Easy   — one cell of a table, one factor
//   Medium — a rate for each period first, or a contribution to find
//   Hard   — three periods, or two calculations that depend on each other

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, say, shown, sheet, step, table, inCents } from '../../shared/senior.js';
import { cents, interest, isCents, ledger, nearCent, paid, payable, toCent } from '../../shared/finance.js';

const SAVERS = ['a house deposit', 'a car', 'an overseas trip', 'a boat', 'a kitchen renovation', 'retirement', 'university fees', 'a caravan'];
const goal = (rng, key) => rcFresh(rng, SAVERS, `s12 annuity goal ${key}`);
const lineOf = (x) => `$${x.start} + ${x.interest} + ${x.change} = ${cashTex(x.end)}$`;

// ── A table, period by period ───────────────────────────────────────────────────
/** `R` paid in at the end of each period, starting from nothing (or from `S`): { R, r, p, rows, each, unit }. */
function savings(rng, key, periods, S = 0) {
    const Q = interest(rng, key), R = step(rng, 200, Q.per > 4 ? 900 : 5000, 100), rows = ledger(S, Q.r, periods, () => R);
    return rows.every(x => x.clear) ? { ...Q, R, S, rows } : null;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const plan = (A, what) => `${cash(A.R)} is paid into an account for ${what} at the end of each ${A.unit}. Interest is ${n(A.p)}% p.a., compounding ${A.each}.`;
const headOf = (A, last = 'Paid in ($)') => [cap(A.unit), 'Start ($)', 'Interest ($)', last, 'End ($)'];
const BLANK = '\u00a0'.repeat(6);
const growth = (A, gap = () => null, last) => table(headOf(A, last), A.rows.map((x, i) => [String(i + 1), ...[x.start, x.interest, Math.abs(x.change), x.end].map((v, j) => gap(i, j) ?? String(v))]));
const MODEL = {
    Easy: [
        function interestCell(rng) {
            const A = savings(rng, 'interest cell', 2), x = A?.rows[1];
            return A && { clue: `The table shows an annuity that earns ${n(A.p)}% p.a., compounding ${A.each}. Find the missing interest${nearCent(x.start * A.r)}.`, ...paid(x.start * A.r), worked: `$r = ${round(A.p / 100, 4)}${A.per > 1 ? ` \\div ${A.per} = ${A.r}` : ''}$. $${x.start} \\times ${A.r} ${toCent(x.start * A.r)}$`, diagram: growth(A, (i, j) => (i === 1 && j === 1 ? '?' : i === 1 && j === 3 ? '–' : null)) };
        },
        function endCell(rng) {
            const A = savings(rng, 'end cell', 2), x = A?.rows[1];
            return A && { clue: 'The table shows an annuity. Find the missing balance.', ...cashAnswer(x.end), worked: lineOf(x), diagram: growth(A, (i, j) => (i === 1 && j === 3 ? '?' : null)) };
        },
        function paidIn(rng) {
            const A = savings(rng, 'paid in', 1), y = ri(rng, 2, 9);
            return A && { clue: `${plan(A, goal(rng, 'paid'))} How much is paid in altogether over ${n(y)} years?`, ...cashAnswer(A.R * A.per * y), worked: `There are $${A.per} \\times ${y} = ${A.per * y}$ payments. $${A.per * y} \\times ${A.R} = ${cashTex(A.R * A.per * y)}$` };
        },
        function firstBalance(rng) {
            const A = savings(rng, 'first', 1);
            return A && { clue: `${plan(A, goal(rng, 'first'))} The account starts with nothing in it. What is the balance at the end of the first ${A.unit}?`, ...cashAnswer(A.R), worked: `The payment is made at the end, so it has earned no interest yet: $0 + 0 + ${A.R} = ${cashTex(A.R)}$` };
        },
        function periodRate(rng) {
            const Q = interest(rng, 'annuity rate', ['half-yearly', 'quarterly', 'monthly']);
            return { clue: `An annuity earns ${n(Q.p)}% p.a., compounding ${Q.each}. Find the rate for one ${Q.unit}, as a percentage.`, ...amount(round(Q.p / Q.per, 4), '%'), worked: `$${Q.p} \\div ${Q.per} = ${round(Q.p / Q.per, 4)}$` };
        },
        function interestIsLeft(rng) {
            const A = savings(rng, 'left', 1), y = ri(rng, 3, 9);
            if (!A) return null;
            const inn = A.R * A.per * y, F = Math.round(A.R * ((1 + A.r) ** (A.per * y) - 1) / A.r);
            return { clue: `An annuity is worth ${cash(F)}. The contributions add up to ${cash(inn)}. How much interest has it earned?`, ...cashAnswer(F - inn), worked: `$${F} - ${inn} = ${cashTex(F - inn)}$` };
        },
    ],
    Medium: [
        function twoPeriods(rng) {
            const A = savings(rng, 'two', 2), x = A?.rows[1];
            return A && { clue: `${plan(A, goal(rng, 'two'))} The account starts with nothing in it. Find the balance after $2$ ${A.many}${nearCent(x.start * A.r)}.`, ...cashAnswer(x.end), worked: `After the first ${A.unit}: $${cashTex(A.R)}$. Interest: $${A.R} \\times ${A.r} ${toCent(x.start * A.r)}$. ${lineOf(x)}` };
        },
        function thirdRow(rng) {
            const A = savings(rng, 'third', 3), x = A?.rows[2];
            return A && { clue: `The table shows an annuity that earns ${n(A.p)}% p.a., compounding ${A.each}. Find the balance at the end of ${A.unit} $3$${nearCent(x.start * A.r)}.`, ...cashAnswer(x.end), worked: `Interest: $${x.start} \\times ${A.r} ${toCent(x.start * A.r)}$. ${lineOf(x)}`, diagram: growth(A, (i, j) => (i < 2 ? null : j === 3 ? '?' : j === 1 ? '–' : null)) };
        },
        function sheetCell(rng) {
            const A = savings(rng, 'sheet', 3), [a, b, c] = A?.rows ?? [];
            return A && { clue: `This spreadsheet models an annuity. Cell C6 holds the formula =B6*B1. What value does it show${nearCent(c.start * A.r)}?`, ...amount(c.interest), worked: `$${c.start} \\times ${A.r} ${eq(c.start * A.r, c.interest)} ${c.interest}$`, diagram: sheet(null, [['Rate', A.r, 'Payment', A.R, ''], ['', '', '', '', ''], [cap(A.unit), 'Start', 'Interest', 'Paid in', 'End'], ...[a, b].map((x, i) => [i + 1, x.start, x.interest, A.R, x.end]), [3, c.start, '?', A.R, '']]) };
        },
        function whichFormula(rng) {
            const A = savings(rng, 'formula', 2);
            return A && { ...mcq(rng, 'This spreadsheet models an annuity. Which formula in cell E5 gives the balance at the end of the second row?', ['=B5+C5+D5', '=B5+C5-D5', '=B5*C5+D5', '=B5+D5']), worked: 'The balance at the end is the start, plus the interest, plus the contribution', diagram: sheet(null, [['Rate', A.r, '', '', ''], ['', '', '', '', ''], [cap(A.unit), 'Start', 'Interest', 'Paid in', 'End'], ...A.rows.map((x, i) => [i + 1, x.start, x.interest, A.R, i ? '?' : x.end])]) };
        },
        function interestSoFar(rng) {
            const A = savings(rng, 'so far', 3), e = A?.rows[2];
            return A && { clue: 'The table shows an annuity. How much interest has it earned altogether?', ...cashAnswer(cents(e.end - 3 * A.R)), worked: `Paid in: $3 \\times ${A.R} = ${3 * A.R}$. Interest: $${e.end} - ${3 * A.R} = ${cashTex(cents(e.end - 3 * A.R))}$`, diagram: growth(A, (i, j) => (j === 1 ? '–' : null)) };
        },
        function findPayment(rng) {
            const A = savings(rng, 'payment', 3), x = A?.rows[2];
            return A && { clue: 'The table shows one row of an annuity. How much was paid in?', ...cashAnswer(A.R), worked: `$${x.end} - ${x.start} - ${x.interest} = ${cashTex(A.R)}$`, diagram: table(headOf(A), [['3', x.start, x.interest, '?', x.end].map(v => (v === '?' ? v : String(v)))]) };
        },
    ],
    Hard: [
        function threePeriods(rng) {
            const A = savings(rng, 'three', 3), e = A?.rows;
            return A && { clue: `${plan(A, goal(rng, 'three'))} Complete the table. What is the balance after $3$ ${A.many}? Round each amount to the nearest cent.`, ...cashAnswer(e[2].end), worked: `${cap(A.unit)} 1: $0 + 0 + ${A.R} = ${cashTex(e[0].end)}$\n${cap(A.unit)} 2: ${lineOf(e[1])}\n${cap(A.unit)} 3: ${lineOf(e[2])}`, diagram: growth(A, (i, j) => (i === 2 && j === 3 ? '?' : i ? BLANK : null)), answerDiagram: growth(A) };
        },
        function headStart(rng) {
            const S = 1000 * ri(rng, 2, 20), A = savings(rng, 'head start', 3, S), e = A?.rows;
            return A && { clue: `A savings account holds ${cash(S)}. At the end of each ${A.unit}, ${cash(A.R)} is added to it. Interest is ${n(A.p)}% p.a., compounding ${A.each}. Find the balance after $3$ ${A.many}. Round each amount to the nearest cent.`, ...cashAnswer(e[2].end), worked: e.map((x, i) => `${cap(A.unit)} ${i + 1}: ${lineOf(x)}`).join('\n') };
        },
        function drawDown(rng) {
            const Q = interest(rng, 'draw', ['yearly', 'half-yearly', 'quarterly']), S = 10000 * ri(rng, 12, 60), W = 500 * Math.round(S * rc(rng, [0.05, 0.06, 0.07]) / Q.per / 500), e = ledger(S, Q.r, 3, () => -W), name = pickName(rng);
            return W > S * Q.r && e.every(x => x.clear) ? { clue: `${name} retires with ${cash(S)} in superannuation. It earns ${n(Q.p)}% p.a., compounding ${Q.each}, and ${cash(W)} is withdrawn at the end of each ${Q.unit}. How much is left after $3$ ${Q.many}? Round each amount to the nearest cent.`, ...cashAnswer(e[2].end), worked: e.map((x, i) => `${cap(Q.unit)} ${i + 1}: $${x.start} + ${x.interest} - ${W} = ${cashTex(x.end)}$`).join('\n') } : null;
        },
        function findRate(rng) {
            const A = savings(rng, 'find rate', 2), x = A?.rows[1];
            return A && A.per > 1 && isCents(x.start * A.r) ? { clue: `The table shows an annuity with interest compounding ${A.each}. Find the yearly interest rate.`, ...amount(A.p, '% p.a.'), worked: `Rate for one ${A.unit}: $${x.interest} \\div ${x.start} = ${A.r}$\n$${A.r} \\times ${A.per} = ${round(A.p / 100, 4)}$\nThis is $${A.p}$% p.a.`, diagram: growth(A) } : null;
        },
        function biggerPayment(rng) {
            const A = savings(rng, 'bigger', 2), R2 = A && A.R + 100 * ri(rng, 1, 5), s = A?.rows[1].end, i = A && s * A.r;
            return A && payable(i) ? { clue: `${plan(A, goal(rng, 'bigger'))} After two payments, the payment goes up to ${cash(R2)}. Find the balance after $3$ ${A.many}. Round each amount to the nearest cent.`, ...cashAnswer(cents(s + cents(i) + R2)), worked: `After $2$ ${A.many}: ${lineOf(A.rows[1])}\nInterest: $${s} \\times ${A.r} ${toCent(i)}$\n$${s} + ${cents(i)} + ${R2} = ${cashTex(cents(s + cents(i) + R2))}$` } : null;
        },
    ],
};

// ── Interest-factor tables ──────────────────────────────────────────────────────
const f4 = (v) => v.toFixed(4);
const FACTOR = {
    future: (r, k) => ((1 + r) ** k - 1) / r,
    present: (r, k) => (1 - (1 + r) ** -k) / r,
};
const GRID = {
    yearly: { per: 1, unit: 'year', many: 'years', rates: [2, 3, 4, 5, 6, 7], ns: [[2, 4, 6, 8, 10], [5, 10, 15, 20, 25], [4, 5, 6, 7, 8], [3, 6, 9, 12, 15]] },
    'half-yearly': { per: 2, unit: 'half-year', many: 'half-years', rates: [1, 1.5, 2, 2.5, 3, 3.5], ns: [[2, 4, 6, 8, 10], [4, 8, 12, 16, 20]] },
    quarterly: { per: 4, unit: 'quarter', many: 'quarters', rates: [0.5, 0.75, 1, 1.25, 1.5, 2], ns: [[4, 8, 12, 16, 20], [8, 16, 24, 32, 40]] },
    monthly: { per: 12, unit: 'month', many: 'months', rates: [0.25, 0.5, 0.6, 0.75, 1], ns: [[12, 24, 36, 48, 60], [24, 48, 60, 72, 84]] },
};
/** A factor table and one factor from it: { rates, ns, at(i, j) the printed factor, i, j, f, p, K, years, R, diagram }. */
function factors(rng, key, type, only = Object.keys(GRID)) {
    const each = rcFresh(rng, only, `s12 factor ${key}`), G = GRID[each], a = ri(rng, 0, G.rates.length - 4), rates = G.rates.slice(a, a + 4), ns = rc(rng, G.ns);
    const i = ri(rng, 0, 4), j = ri(rng, 0, 3), at = (row, col) => round(FACTOR[type](rates[col] / 100, ns[row]), 4), K = ns[i];
    const R = step(rng, 100 * Math.ceil(12 / G.per), G.per > 4 ? 900 : G.per > 1 ? 4000 : 9000, 100);
    return { each, ...G, rates, ns, i, j, at, f: at(i, j), K, years: K / G.per, p: round(rates[j] * G.per, 4), r: round(rates[j] / 100, 6), R, diagram: table(['Periods', ...rates.map(r => `${r}%`)], ns.map((k, row) => [String(k), ...rates.map((_, col) => f4(at(row, col)))])) };
}
const COMPOUND = ['half-yearly', 'quarterly', 'monthly'];
const saves = (T) => `${cash(T.R)} is invested at the end of each ${T.unit} for ${T.years === 1 ? 'one year' : `${n(T.years)} years`}. Interest is ${n(T.p)}% p.a., compounding ${T.each}.`;
const look = (T) => (T.per === 1 ? `Row $${T.K}$, column $${T.p}$%: the factor is $${f4(T.f)}$` : `Rate: $${T.p} \\div ${T.per} = ${T.rates[T.j]}$%. Periods: $${T.years} \\times ${T.per} = ${T.K}$. Factor: $${f4(T.f)}$`);
const FUTURE_OF = 'The table gives the future value of an annuity of $1$ dollar a period.', PRESENT_OF = 'The table gives the present value of an annuity of $1$ dollar a period.';
const INTEREST_FACTORS = {
    Easy: [
        function readFactor(rng) {
            const T = factors(rng, 'read', rc(rng, ['future', 'present']));
            return { clue: `The table gives interest factors. Write down the factor for ${n(T.K)} periods at ${n(T.rates[T.j])}% per period.`, ...amount(f4(T.f)), worked: `Go along the row for $${T.K}$ to the column for $${T.rates[T.j]}$%: $${f4(T.f)}$`, diagram: T.diagram };
        },
        function futureYearly(rng) {
            const T = factors(rng, 'future', 'future', ['yearly']);
            return { clue: `${FUTURE_OF} ${saves(T)} Find the future value.`, ...cashAnswer(cents(T.R * T.f)), worked: `${look(T)}. $${T.R} \\times ${f4(T.f)} = ${cashTex(cents(T.R * T.f))}$`, diagram: T.diagram };
        },
        function presentYearly(rng) {
            const T = factors(rng, 'present', 'present', ['yearly']);
            return { clue: `${PRESENT_OF} An annuity pays ${cash(T.R)} at the end of each year for ${n(T.K)} years. Interest is ${n(T.p)}% p.a., compounding yearly. Find its present value.`, ...cashAnswer(cents(T.R * T.f)), worked: `${look(T)}. $${T.R} \\times ${f4(T.f)} = ${cashTex(cents(T.R * T.f))}$`, diagram: T.diagram };
        },
        function rowAndColumn(rng) {
            const T = factors(rng, 'row', 'future', COMPOUND);
            return { clue: `An annuity runs for ${T.years === 1 ? 'one year' : `${n(T.years)} years`} at ${n(T.p)}% p.a., compounding ${T.each}. Which rate for each period and how many periods would you look up in a factor table?`, ...say(`$${T.rates[T.j]}$% and $${T.K}$ periods`), worked: `Rate: $${T.p} \\div ${T.per} = ${T.rates[T.j]}$%. Periods: $${T.years} \\times ${T.per} = ${T.K}$` };
        },
        function givenFactor(rng) {
            const T = factors(rng, 'given', 'future');
            return { clue: `${cash(T.R)} is invested at the end of each ${T.unit} for ${n(T.K)} ${T.many}. The future value factor is ${n(f4(T.f))}. Find the future value.`, ...cashAnswer(cents(T.R * T.f)), worked: `$${T.R} \\times ${f4(T.f)} = ${cashTex(cents(T.R * T.f))}$` };
        },
    ],
    Medium: [
        function futureCompound(rng) {
            const T = factors(rng, 'future c', 'future', COMPOUND);
            return { clue: `${FUTURE_OF} ${saves(T)} Find the future value.`, ...cashAnswer(cents(T.R * T.f)), worked: `${look(T)}. $${T.R} \\times ${f4(T.f)} = ${cashTex(cents(T.R * T.f))}$`, diagram: T.diagram };
        },
        function loanAmount(rng) {
            const T = factors(rng, 'loan', 'present', COMPOUND), name = pickName(rng);
            return { clue: `${PRESENT_OF} ${name} can repay ${cash(T.R)} at the end of each ${T.unit} for ${T.years === 1 ? 'one year' : `${n(T.years)} years`}. Interest is ${n(T.p)}% p.a., compounding ${T.each}. How much can ${name} borrow?`, ...cashAnswer(cents(T.R * T.f)), worked: `${look(T)}. $${T.R} \\times ${f4(T.f)} = ${cashTex(cents(T.R * T.f))}$`, diagram: T.diagram };
        },
        function contribution(rng) {
            const T = factors(rng, 'goal', 'future'), F = 1000 * Math.round(T.R * T.f / 1000), v = F / T.f;
            return F > 0 && payable(v) ? { clue: `${FUTURE_OF} How much must be invested at the end of each ${T.unit} to have ${cash(F)} for ${goal(rng, 'c')} after ${T.years === 1 ? 'one year' : `${n(T.years)} years`}? Interest is ${n(T.p)}% p.a., compounding ${T.each}. Answer to the nearest cent.`, ...paid(v), worked: `${look(T)}. $${F} \\div ${f4(T.f)} ${toCent(v)}$`, diagram: T.diagram } : null;
        },
        function interestEarned(rng) {
            const T = factors(rng, 'earned', 'future', ['yearly', 'quarterly', 'monthly']), F = cents(T.R * T.f);
            return { clue: `${saves(T)} The future value factor is ${n(f4(T.f))}. How much interest is earned?`, ...cashAnswer(cents(F - T.R * T.K)), worked: `Future value: $${T.R} \\times ${f4(T.f)} = ${F}$. Paid in: $${T.R} \\times ${T.K} = ${T.R * T.K}$. $${F} - ${T.R * T.K} = ${cashTex(cents(F - T.R * T.K))}$` };
        },
        function findRate(rng) {
            const T = factors(rng, 'rate', 'future', ['yearly']), F = cents(T.R * T.f);
            return new Set(T.rates.map((_, c) => T.at(T.i, c))).size === 4 ? { clue: `${FUTURE_OF} ${cash(T.R)} is invested at the end of each year for ${n(T.K)} years and grows to ${cash(F)}. What is the yearly interest rate?`, ...amount(T.p, '% p.a.'), worked: `Factor: $${F} \\div ${T.R} = ${f4(T.f)}$. In the row for $${T.K}$, this is in the column for $${T.p}$%`, diagram: T.diagram } : null;
        },
        function spreadsheetValue(rng) {
            const T = factors(rng, 'fv sheet', 'future', COMPOUND);
            return { ...mcq(rng, `${saves(T)} Which calculation gives the future value?`, [`$${T.R} \\times$ the factor for $${T.K}$ periods at $${T.rates[T.j]}$%`, `$${T.R} \\times$ the factor for $${T.years}$ period${T.years === 1 ? '' : 's'} at $${T.p}$%`, `$${T.R} \\times$ the factor for $${T.K}$ periods at $${T.p}$%`, `$${T.R} \\times$ the factor for $${T.years}$ period${T.years === 1 ? '' : 's'} at $${T.rates[T.j]}$%`]), worked: `Rate for one ${T.unit}: $${T.p} \\div ${T.per} = ${T.rates[T.j]}$%. Periods: $${T.years} \\times ${T.per} = ${T.K}$` };
        },
    ],
    Hard: [
        function repayment(rng) {
            const T = factors(rng, 'repay', 'present', COMPOUND), L = 1000 * Math.round(T.R * T.f / 1000), v = L / T.f, tot = cents(cents(v) * T.K);
            return L > 1000 && payable(v) ? { clue: `${PRESENT_OF} A loan of ${cash(L)} is repaid at the end of each ${T.unit} for ${T.years === 1 ? 'one year' : `${n(T.years)} years`}. Interest is ${n(T.p)}% p.a., compounding ${T.each}. Find the repayment to the nearest cent, and use it to find the interest paid.`, ...say(`${cash(cents(v))} and ${cash(cents(tot - L))}`), worked: `${look(T)}\n$${L} \\div ${f4(T.f)} ${toCent(v)}$\n$${inCents(v)} \\times ${T.K} - ${L} = ${cashTex(cents(tot - L))}$`, diagram: T.diagram } : null;
        },
        function thenLeftAlone(rng) {
            const T = factors(rng, 'left', 'future', ['yearly']), F = cents(T.R * T.f), m = ri(rng, 2, 8), v = F * (1 + T.r) ** m;
            return payable(v) ? { clue: `${FUTURE_OF} ${saves(T)} No more is paid in, but the money stays in the account for another ${n(m)} years. What is it worth then, to the nearest cent?`, ...paid(v), worked: `${look(T)}\nAfter $${T.K}$ years: $${T.R} \\times ${f4(T.f)} = ${F}$\n$${F} \\times ${round(1 + T.r, 4)}^{${m}} ${toCent(v)}$`, diagram: T.diagram } : null;
        },
        function lumpAndAnnuity(rng) {
            const T = factors(rng, 'lump', 'future', ['yearly', 'half-yearly']), P = 1000 * ri(rng, 3, 20), F = cents(T.R * T.f), v = P * (1 + T.r) ** T.K;
            return payable(v) ? { clue: `${FUTURE_OF} An account opens with ${cash(P)}. After that, ${saves(T)} Find the final balance to the nearest cent.`, ...cashAnswer(cents(F + cents(v))), worked: `Annuity: $${T.R} \\times ${f4(T.f)} = ${F}$\nOpening amount: $${P} \\times ${round(1 + T.r, 5)}^{${T.K}} ${toCent(v)}$\n$${F} + ${cents(v)} = ${cashTex(cents(F + cents(v)))}$`, diagram: T.diagram } : null;
        },
        function howLong(rng) {
            const T = factors(rng, 'how long', 'future', ['yearly']), i = Math.max(1, T.i), a = T.at(i - 1, T.j), b = T.at(i, T.j), G = 500 * Math.round(T.R * (a + (b - a) * rc(rng, [0.3, 0.5, 0.7])) / 500), q = G / T.R;
            return q > a + 0.02 && q < b - 0.02 ? { clue: `${FUTURE_OF} ${cash(T.R)} is invested at the end of each year at ${n(T.p)}% p.a., compounding yearly. Which is the smallest number of years in the table that gives at least ${cash(G)}?`, ...amount(T.ns[i], ' years'), worked: `The factor has to be at least $${G} \\div ${T.R} ${eq(q, round(q, 4))} ${round(q, 4)}$\nIn the column for $${T.p}$%: $${f4(a)}$ is too small and $${f4(b)}$ is enough\nThis is the row for $${T.ns[i]}$ years`, diagram: T.diagram } : null;
        },
        function twoStages(rng) {
            const T = factors(rng, 'stages', 'future', COMPOUND), i2 = T.i > 0 ? T.i - 1 : 1, G2 = T.at(i2, T.j), hi = Math.max(T.i, i2), lo = Math.min(T.i, i2), A = cents(T.R * T.at(hi, T.j)), B = cents(T.R * T.at(lo, T.j)), extra = T.R * (T.ns[hi] - T.ns[lo]);
            return G2 && { clue: `${FUTURE_OF} ${cash(T.R)} is invested at the end of each ${T.unit} at ${n(T.p)}% p.a., compounding ${T.each}. How much does the balance grow between the end of year ${n(T.ns[lo] / T.per)} and the end of year ${n(T.ns[hi] / T.per)}, and how much of this is interest?`, ...say(`${cash(cents(A - B))}, and ${cash(cents(A - B - extra))} of it is interest`), worked: `$${T.R} \\times ${f4(T.at(hi, T.j))} = ${A}$ and $${T.R} \\times ${f4(T.at(lo, T.j))} = ${B}$\nGrowth: $${A} - ${B} = ${cents(A - B)}$\nPaid in: $${T.ns[hi] - T.ns[lo]} \\times ${T.R} = ${extra}$, so interest is $${cents(A - B)} - ${extra} = ${cashTex(cents(A - B - extra))}$`, diagram: T.diagram };
        },
    ],
};

// ── Decisions ───────────────────────────────────────────────────────────────────
const more = (a, b, x, y) => (a > b ? x : y);
const DECIDE = {
    Easy: [
        function lumpOrPayments(rng) {
            const T = factors(rng, 'lump or', 'present', ['yearly']), P = cents(T.R * T.f), L = 500 * Math.round(P * rc(rng, [0.85, 0.92, 1.08, 1.15]) / 500);
            return Math.abs(L - P) > P * 0.02 ? { clue: `A prize can be taken as ${cash(L)} now, or as ${cash(T.R)} at the end of each year for ${n(T.K)} years. The present value of the yearly payments is ${cash(P)}. Which choice is worth more, and by how much?`, ...say(`${more(L, P, 'The money now', 'The yearly payments')}, by ${cash(cents(Math.abs(L - P)))}`), worked: `Compare both values now: $${cents(Math.max(L, P))} - ${Math.min(L, P)} = ${cashTex(cents(Math.abs(L - P)))}$` } : null;
        },
        function paidInMore(rng) {
            const a = step(rng, 100, 500, 50), b = step(rng, 300, 1600, 100), y = ri(rng, 2, 8), A = a * 12 * y, B = b * 4 * y;
            return A !== B ? { clue: `Plan A takes ${cash(a)} each month. Plan B takes ${cash(b)} each quarter. Which plan takes more money over ${n(y)} years, and how much more?`, ...say(`Plan ${more(A, B, 'A', 'B')}, by ${cash(Math.abs(A - B))}`), worked: `A: $${a} \\times 12 \\times ${y} = ${A}$. B: $${b} \\times 4 \\times ${y} = ${B}$. $${Math.max(A, B)} - ${Math.min(A, B)} = ${cashTex(Math.abs(A - B))}$` } : null;
        },
        function meaning(rng) {
            const T = factors(rng, 'meaning', 'present', ['yearly']), P = cents(T.R * T.f);
            return { ...mcq(rng, `An annuity of ${cash(T.R)} a year for ${n(T.K)} years at ${n(T.p)}% p.a. has a present value of ${cash(P)}. What does this mean?`, [`Investing ${cash(P)} now at the same rate gives the same final amount`, `The annuity is worth ${cash(P)} after ${n(T.K)} years`, `The contributions add up to ${cash(P)}`, `The interest earned is ${cash(P)}`]), worked: 'The present value is the single amount, invested now, that grows to the same future value' };
        },
        function higherRate(rng) {
            const T = factors(rng, 'higher', 'future'), j = T.j === 3 ? 2 : T.j, a = T.at(T.i, j), b = T.at(T.i, j + 1);
            return T.K > 2 ? { clue: `The future value factor for ${n(T.K)} periods is ${n(f4(a))} at ${n(T.rates[j])}% and ${n(f4(b))} at ${n(T.rates[j + 1])}%. How much more does an annuity of ${cash(T.R)} a period grow to at the higher rate?`, ...cashAnswer(cents(cents(T.R * b) - cents(T.R * a))), worked: `$${T.R} \\times (${f4(b)} - ${f4(a)}) = ${T.R} \\times ${f4(b - a)} = ${cashTex(cents(T.R * (b - a)))}$` } : null;
        },
        function superShare(rng) {
            const S = step(rng, 52000, 120000, 1000), p = 12, name = pickName(rng);
            return { clue: `${name} earns ${cash(S)} a year. The employer pays an extra ${n(p)}% of this into superannuation, in equal amounts at the end of each quarter. How much is each payment?`, ...cashAnswer(cents(S * 0.03)), worked: `Yearly: $0.12 \\times ${S} = ${cents(S * 0.12)}$. Each quarter: $${cents(S * 0.12)} \\div 4 = ${cashTex(cents(S * 0.03))}$` };
        },
    ],
    Medium: [
        function singleSum(rng) {
            const T = factors(rng, 'single', 'future', ['yearly', 'half-yearly']), F = cents(T.R * T.f), v = F / (1 + T.r) ** T.K;
            return payable(v) && T.K > 1 ? { clue: `An annuity grows to ${cash(F)} after ${n(T.K)} ${T.many} at ${n(T.rates[T.j])}% per ${T.unit}. What single amount, invested now at the same rate, would grow to the same value? Answer to the nearest cent.`, ...paid(v), worked: `$${F} = P \\times ${round(1 + T.r, 5)}^{${T.K}}$, so $P = ${F} \\div ${round(1 + T.r, 5)}^{${T.K}} ${toCent(v)}$` } : null;
        },
        function prizeTable(rng) {
            const T = factors(rng, 'prize', 'present', ['yearly']), P = cents(T.R * T.f), L = 500 * Math.round(P * rc(rng, [0.85, 0.92, 1.08, 1.15]) / 500);
            return Math.abs(L - P) > P * 0.02 ? { clue: `${PRESENT_OF} A prize can be taken as ${cash(L)} now, or as ${cash(T.R)} at the end of each year for ${n(T.K)} years. Money earns ${n(T.p)}% p.a., compounding yearly. Which choice is worth more now, and by how much?`, ...say(`${more(L, P, 'The money now', 'The yearly payments')}, by ${cash(cents(Math.abs(L - P)))}`), worked: `Yearly payments: $${T.R} \\times ${f4(T.f)} = ${P}$. $${Math.max(L, P)} - ${Math.min(L, P)} = ${cashTex(cents(Math.abs(L - P)))}$`, diagram: T.diagram } : null;
        },
        function twoRates(rng) {
            const T = factors(rng, 'two rates', 'future', ['yearly']), j = Math.min(2, T.j), k = ri(rng, j + 1, 3), a = T.at(T.i, j), b = T.at(T.i, k);
            return { clue: `${FUTURE_OF} ${cash(T.R)} is invested at the end of each year for ${n(T.K)} years. How much more is it worth at ${n(T.rates[k])}% p.a. than at ${n(T.rates[j])}% p.a.?`, ...cashAnswer(cents(cents(T.R * b) - cents(T.R * a))), worked: `$${T.R} \\times ${f4(b)} = ${cents(T.R * b)}$ and $${T.R} \\times ${f4(a)} = ${cents(T.R * a)}$. $${cents(T.R * b)} - ${cents(T.R * a)} = ${cashTex(cents(cents(T.R * b) - cents(T.R * a)))}$`, diagram: T.diagram };
        },
        function dearerLoan(rng) {
            const T = factors(rng, 'dearer', 'present', ['monthly']), i = ri(rng, 0, 3), L = 1000 * ri(rng, 6, 30), a = L / T.at(i, T.j), b = L / T.at(i + 1, T.j), A = cents(cents(a) * T.ns[i]), B = cents(cents(b) * T.ns[i + 1]);
            return payable(a, b) ? { clue: `A loan of ${cash(L)} can be repaid with ${n(T.ns[i])} monthly payments of ${cash(cents(a))} or with ${n(T.ns[i + 1])} monthly payments of ${cash(cents(b))}. How much more does the longer loan cost altogether?`, ...cashAnswer(cents(B - A)), worked: `$${T.ns[i]} \\times ${inCents(a)} = ${A}$ and $${T.ns[i + 1]} \\times ${inCents(b)} = ${B}$. $${B} - ${A} = ${cashTex(cents(B - A))}$` } : null;
        },
        function superSalary(rng) {
            const T = factors(rng, 'super', 'future', ['yearly']), S = 2500 * ri(rng, 20, 44), c = S * 0.12, name = pickName(rng);
            return Number.isInteger(c / 100) && T.K >= 4 ? { clue: `${FUTURE_OF} ${name} earns ${cash(S)} a year. An amount equal to ${n(12)}% of this goes into superannuation at the end of each year for ${n(T.K)} years. Find its value at ${n(T.p)}% p.a., compounding yearly.`, ...cashAnswer(cents(c * T.f)), worked: `Each year: $0.12 \\times ${S} = ${c}$. ${look(T)}. $${c} \\times ${f4(T.f)} = ${cashTex(cents(c * T.f))}$`, diagram: T.diagram } : null;
        },
    ],
    Hard: [
        function sameAsSingle(rng) {
            const T = factors(rng, 'same', 'future', ['yearly', 'half-yearly']), F = cents(T.R * T.f), v = F / (1 + T.r) ** T.K;
            return payable(v) && T.K > 2 ? { clue: `${FUTURE_OF} ${saves(T)} What single amount, invested now at the same rate, would give the same final value? Answer to the nearest cent.`, ...paid(v), worked: `${look(T)}\nFuture value: $${T.R} \\times ${f4(T.f)} = ${F}$\n$P = ${F} \\div ${round(1 + T.r, 5)}^{${T.K}} ${toCent(v)}$`, diagram: T.diagram } : null;
        },
        function startEarly(rng) {
            const T = factors(rng, 'early', 'future', ['yearly']), F = cents(T.R * T.f), m = T.K, v = F * (1 + T.r) ** m, [a, b] = shuffled(rng, ['Ava', 'Ben', 'Mia', 'Leo', 'Zoe', 'Sam']);
            return payable(v) && T.K >= 4 && T.K <= 20 ? { clue: `${FUTURE_OF} ${a} invests ${cash(T.R)} at the end of each year for ${n(m)} years, then leaves the money for another ${n(m)} years. ${b} invests the same amount each year, but only for the second ${n(m)} years. Both earn ${n(T.p)}% p.a., compounding yearly. How much more does ${a} have at the end, to the nearest cent?`, ...cashAnswer(cents(cents(v) - F)), worked: `${b}: $${T.R} \\times ${f4(T.f)} = ${F}$\n${a}: $${F} \\times ${round(1 + T.r, 4)}^{${m}} ${toCent(v)}$\n$${inCents(v)} - ${F} = ${cashTex(cents(cents(v) - F))}$`, diagram: T.diagram } : null;
        },
        function annuityOrSum(rng) {
            const T = factors(rng, 'or sum', 'future', ['yearly']), F = cents(T.R * T.f), P = 500 * Math.round(T.R * FACTOR.present(T.r, T.K) * rc(rng, [0.9, 1.1]) / 500), v = P * (1 + T.r) ** T.K;
            return payable(v) && Math.abs(F - v) > F * 0.02 && T.K > 2 ? { clue: `${FUTURE_OF} Plan A invests ${cash(T.R)} at the end of each year. Plan B invests a single ${cash(P)} now. Both earn ${n(T.p)}% p.a., compounding yearly. Which plan is worth more after ${n(T.K)} years, and by how much, to the nearest cent?`, ...say(`Plan ${more(F, v, 'A', 'B')}, by ${cash(cents(Math.abs(F - cents(v))))}`), worked: `A: $${T.R} \\times ${f4(T.f)} = ${F}$\nB: $${P} \\times ${round(1 + T.r, 4)}^{${T.K}} ${toCent(v)}$\n$${Math.max(F, cents(v))} - ${Math.min(F, cents(v))} = ${cashTex(cents(Math.abs(F - cents(v))))}$`, diagram: T.diagram } : null;
        },
        function shorterLoan(rng) {
            const T = factors(rng, 'shorter', 'present', ['monthly']), i = ri(rng, 0, 3), L = 1000 * ri(rng, 6, 30), a = L / T.at(i, T.j), b = L / T.at(i + 1, T.j), A = cents(cents(a) * T.ns[i]), B = cents(cents(b) * T.ns[i + 1]);
            return payable(a, b) ? { clue: `${PRESENT_OF} A loan of ${cash(L)} charges ${n(T.p)}% p.a., compounding monthly. How much is saved in total by repaying it over ${n(T.ns[i])} months instead of ${n(T.ns[i + 1])} months? Round each repayment to the nearest cent.`, ...cashAnswer(cents(B - A)), worked: `$${L} \\div ${f4(T.at(i, T.j))} ${toCent(a)}$ and $${inCents(a)} \\times ${T.ns[i]} = ${A}$\n$${L} \\div ${f4(T.at(i + 1, T.j))} ${toCent(b)}$ and $${inCents(b)} \\times ${T.ns[i + 1]} = ${B}$\n$${B} - ${A} = ${cashTex(cents(B - A))}$`, diagram: T.diagram } : null;
        },
        function extraEachPeriod(rng) {
            const T = factors(rng, 'extra', 'future', COMPOUND), G = 1000 * Math.round(T.R * T.f * rc(rng, [1.1, 1.2, 1.3]) / 1000), v = G / T.f, d = cents(cents(v) - T.R);
            return payable(v) && d > 5 ? { clue: `${FUTURE_OF} ${pickName(rng)} plans to invest ${cash(T.R)} at the end of each ${T.unit} for ${T.years === 1 ? 'one year' : `${n(T.years)} years`}, at ${n(T.p)}% p.a., compounding ${T.each}. The goal is ${cash(G)}. How much extra is needed each ${T.unit}, to the nearest cent?`, ...cashAnswer(d), worked: `${look(T)}\nNeeded: $${G} \\div ${f4(T.f)} ${toCent(v)}$\n$${inCents(v)} - ${T.R} = ${cashTex(d)}$`, diagram: T.diagram } : null;
        },
    ],
};
// Further kinds: each level has six or more, as the plan asks
const MODEL_MORE = {
    Hard: [
        function rateCut(rng) {
            const Q = interest(rng, 'rate cut', ['yearly', 'half-yearly', 'quarterly']), R = step(rng, 200, Q.per > 2 ? 900 : 3000, 100), r2 = round(Q.r / 2, 6), p2 = round(Q.p / 2, 4);
            const e1 = R, i2 = cents(e1 * Q.r), e2 = cents(e1 + i2 + R), i3 = cents(e2 * r2), e3 = cents(e2 + i3 + R);
            return isCents(e1 * Q.r) && isCents(e2 * r2) && i2 > 0 && i3 > 0 ? { clue: `${cash(R)} is paid into an account at the end of each ${Q.unit}. For the first $2$ ${Q.many}, interest is ${n(Q.p)}% p.a., compounding ${Q.each}. After that the rate falls to ${n(p2)}% p.a., still compounding ${Q.each}. Find the balance at the end of $3$ ${Q.many}. Round each amount to the nearest cent.`, ...cashAnswer(e3), worked: `${cap(Q.unit)} 1: $0 + 0 + ${R} = ${cashTex(e1)}$\n${cap(Q.unit)} 2: interest $${e1} \\times ${Q.r} ${toCent(e1 * Q.r)}$, so $${e1} + ${i2} + ${R} = ${cashTex(e2)}$\n${cap(Q.unit)} 3: interest $${e2} \\times ${r2} ${toCent(e2 * r2)}$, so $${e2} + ${i3} + ${R} = ${cashTex(e3)}$` } : null;
        },
    ],
};
const FACTORS_MORE = {
    Easy: [
        function pickFactor(rng) {
            const type = rc(rng, ['future', 'present']), T = factors(rng, 'pick factor', type, ['yearly']), right = f4(T.f), W = [[T.i, (T.j + 1) % 4], [(T.i + 1) % 4, T.j], [T.i, (T.j + 2) % 4]].map(([i, j]) => f4(T.at(i, j)));
            return new Set([right, ...W]).size === 4 ? { ...mcq(rng, `${type === 'future' ? FUTURE_OF : PRESENT_OF} Which is the factor for ${n(T.K)} years at ${n(T.rates[T.j])}% p.a.?`, [right, ...W].map(x => `$${x}$`)), worked: `Go along the row for $${T.K}$ to the column for $${T.rates[T.j]}$%: $${right}$`, diagram: T.diagram } : null;
        },
    ],
    Hard: [
        function interestShare(rng) {
            const T = factors(rng, 'share', 'future', ['yearly']), F = cents(T.R * T.f), I = cents(F - T.R * T.K), pct = (I / F) * 100, P = round(pct, 1);
            return I > 0 && T.K > 2 ? { clue: `${FUTURE_OF} ${saves(T)} What percentage of the final balance is interest? Give your answer to $1$ decimal place.`, ...amount(P, '%'), worked: `Future value: $${T.R} \\times ${f4(T.f)} = ${F}$. Paid in: $${T.R} \\times ${T.K} = ${T.R * T.K}$.\nInterest: $${F} - ${T.R * T.K} = ${cashTex(I)}$\nShare: $${cents(I)} \\div ${F} \\times 100 ${eq(pct, P)} ${shown(pct, 1)}$%`, diagram: T.diagram } : null;
        },
    ],
};
const DECIDE_MORE = {
    Easy: [
        function doubledPayment(rng) {
            const T = factors(rng, 'doubled', 'future', ['yearly']), F = cents(T.R * T.f);
            return { clue: `${FUTURE_OF} An annuity pays ${cash(T.R)} at the end of each year for ${n(T.K)} years. Interest is ${n(T.p)}% p.a., compounding yearly. If the payment were doubled, how much more would the future value be?`, ...cashAnswer(F), worked: `Doubling the payment doubles the future value, so the extra is the same as the original: $${T.R} \\times ${f4(T.f)} = ${cashTex(F)}$`, diagram: T.diagram };
        },
    ],
    Medium: [
        function twoPlans(rng) {
            const T = factors(rng, 'two plans', 'future', ['yearly']), j = ri(rng, 0, 2), k = ri(rng, j + 1, 3), [ca, cb] = shuffled(rng, [j, k]), A = cents(T.R * T.at(T.i, ca)), B = cents(T.R * T.at(T.i, cb)), d = cents(Math.abs(A - B));
            return d > 0 ? { clue: `${FUTURE_OF} Plan A and plan B each pay ${cash(T.R)} at the end of each year for ${n(T.K)} years. Plan A earns ${n(T.rates[ca])}% p.a. and plan B earns ${n(T.rates[cb])}% p.a., both compounding yearly. Which plan is worth more after ${n(T.K)} years, and by how much?`, ...say(`${more(A, B, 'Plan A', 'Plan B')}, by ${cash(d)}`), worked: `Plan A: $${T.R} \\times ${f4(T.at(T.i, ca))} = ${cashTex(A)}$\nPlan B: $${T.R} \\times ${f4(T.at(T.i, cb))} = ${cashTex(B)}$\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${cashTex(d)}$`, diagram: T.diagram } : null;
        },
    ],
    Hard: [
        function compoundFrequency(rng) {
            const R = step(rng, 500, 3000, 100), K = ri(rng, 3, 10), p = rc(rng, [6, 8, 10, 12]), [yearly, quarterly] = shuffled(rng, ['A', 'B']), e = (1 + p / 400) ** 4 - 1, fy = FACTOR.future(p / 100, K), fq = FACTOR.future(e, K), Y = cents(R * fy), Q = cents(R * fq), d = cents(Q - Y);
            return d > 0 ? { clue: `${cash(R)} is paid into two accounts at the end of each year for ${n(K)} years. Account ${yearly} earns ${n(p)}% p.a., compounding yearly. Account ${quarterly} earns ${n(p)}% p.a., compounding quarterly. Which account has more at the end, and by how much? Round each balance to the nearest cent first.`, ...say(`Account ${quarterly}, by ${cash(d)}`), worked: `Yearly account: $${R} \\times \\frac{(1 + ${p / 100})^{${K}} - 1}{${p / 100}} ${toCent(R * fy)}$\nQuarterly rate for one year: $\\left(1 + \\frac{${p}}{400}\\right)^4 - 1 \\approx ${shown(e, 4)}$\nQuarterly account: $${R} \\times \\frac{(1 + ${shown(e, 4)})^{${K}} - 1}{${shown(e, 4)}} ${toCent(R * fq)}$\n$${Math.max(Y, Q)} - ${Math.min(Y, Q)} = ${cashTex(d)}$` } : null;
        },
    ],
};
export const ANNUITIES_2 = { model: merged(MODEL, MODEL_MORE), factors: merged(INTEREST_FACTORS, FACTORS_MORE), decide: merged(DECIDE, DECIDE_MORE) };
