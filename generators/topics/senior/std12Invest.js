// generators/topics/senior/std12Invest.js — Year 12 Standard, investment (MST-12-S1-02, MST-12-S2-02):
// simple interest, compound interest, comparing investments, and shares for Standard 2.
// Every rate and price is made up for its question. Both formulas are the ones on the NESA reference sheet:
// I = Prn and FV = PV(1 + r)^n.
//   Easy   — one use of a formula, one value from a graph or table
//   Medium — a rate or time to change first, compounding more often than once a year
//   Hard   — work back to the start or the rate, compare two choices

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, onEdge, only, say, sheet, shown, step, table, inCents } from '../../shared/senior.js';
import { cents, interest, isCents, ledger, nearCent, paid, payable, toCent } from '../../shared/finance.js';

const WHERE = ['a term deposit', 'a savings account', 'a bond', 'an investment fund', 'a building society account'];
const put = (rng, key) => ({ who: pickName(rng), where: rcFresh(rng, WHERE, `s12 where ${key}`), P: 500 * ri(rng, 3, 60) });
const years = (y) => (y === 1 ? 'one year' : `${n(y)} years`);
const grow = (P, r, k) => P * (1 + r) ** k;
const power = (P, r, k) => `${P} \\times ${round(1 + r, 6)}^{${k}}`;

// ── Simple interest ─────────────────────────────────────────────────────────────
const SIMPLE = {
    Easy: [
        function interestOnly(rng) {
            const { who, where, P } = put(rng, 'simple'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 9), v = cents(P * p / 100 * y);
            return { clue: `${who} puts ${cash(P)} in ${where} that pays ${n(p)}% p.a. simple interest. Find the interest after ${n(y)} years.`, ...cashAnswer(v), worked: `$I = Prn = ${P} \\times ${round(p / 100, 4)} \\times ${y} = ${cashTex(v)}$` };
        },
        function total(rng) {
            const { who, where, P } = put(rng, 'simple total'), I = 10 * ri(rng, 8, 300);
            return I < P ? { clue: `${who} invests ${cash(P)} in ${where} and earns ${cash(I)} in simple interest. What is the investment worth now?`, ...cashAnswer(P + I), worked: `$${P} + ${I} = ${cashTex(P + I)}$` } : null;
        },
        function oneYear(rng) {
            const { P } = put(rng, 'one'), p = step(rng, 2, 8, 0.5), v = cents(P * p / 100);
            return { clue: `Find the simple interest on ${cash(P)} at ${n(p)}% p.a. for one year.`, ...cashAnswer(v), worked: `$${P} \\times ${round(p / 100, 4)} = ${cashTex(v)}$` };
        },
        function readGraph(rng) {
            const s = rc(rng, [50, 100, 200]), y = ri(rng, 2, 8), g = s * rc(rng, [1, 2]) / 2, top = Math.ceil(8 * g / s) * s;
            return Number.isInteger(g * y / s) ? { clue: 'The graph shows the simple interest earned by an investment. How much interest is earned in the first ' + `${n(y)} years?`, ...cashAnswer(g * y), worked: `Go up from $${y}$ years to the line, then across to $${cashTex(g * y)}$`, diagram: { type: 'distance-time', essential: true, xMax: 8, xStep: 1, yMax: top, yStep: s, xTitle: 'Time (years)', yTitle: 'Interest ($)', pts: [[0, 0], [8, 8 * g]] } } : null;
        },
        function whichShape(rng) {
            const { P } = put(rng, 'shape'), p = step(rng, 2, 8, 0.5);
            return { ...mcq(rng, `${cash(P)} earns ${n(p)}% p.a. simple interest. What does a graph of the interest against time look like?`, ['A straight line through the origin', 'A curve that gets steeper', 'A horizontal line', 'A straight line that goes down']), worked: 'There is no interest at the start, so the graph begins at the origin. The same amount is added every year, so it is a straight line' };
        },
    ],
    Medium: [
        function months(rng) {
            const { who, where, P } = put(rng, 'months'), p = step(rng, 2.4, 8.4, 0.6), m = rc(rng, [3, 4, 6, 8, 9, 15, 18]), v = P * p / 100 * m / 12;
            return payable(v) ? { clue: `${who} puts ${cash(P)} in ${where} at ${n(p)}% p.a. simple interest for ${n(m)} months. Find the interest${nearCent(v)}.`, ...paid(v), worked: `$${m}$ months is $\\frac{${m}}{12}$ of a year. $${P} \\times ${round(p / 100, 4)} \\times \\frac{${m}}{12} ${toCent(v)}$` } : null;
        },
        function days(rng) {
            const { who, where, P } = put(rng, 'days'), p = step(rng, 2, 6, 0.5), d = ri(rng, 30, 200), v = P * p / 100 * d / 365;
            return payable(v) ? { clue: `${who} puts ${cash(P)} in ${where} at ${n(p)}% p.a. simple interest for ${n(d)} days. Find the interest${nearCent(v)}. Use $365$ days in a year.`, ...paid(v), worked: `$${P} \\times ${round(p / 100, 4)} \\times \\frac{${d}}{365} ${toCent(v)}$` } : null;
        },
        function finalAmount(rng) {
            const { who, where, P } = put(rng, 'final'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 8), I = cents(P * p / 100 * y);
            return { clue: `${who} invests ${cash(P)} in ${where} at ${n(p)}% p.a. simple interest. What is it worth after ${n(y)} years?`, ...cashAnswer(cents(P + I)), worked: `$I = ${P} \\times ${round(p / 100, 4)} \\times ${y} = ${cashTex(I)}$. $${P} + ${I} = ${cashTex(cents(P + I))}$` };
        },
        function findRate(rng) {
            const { P } = put(rng, 'rate'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 8), I = cents(P * p / 100 * y);
            return { clue: `${cash(P)} earns ${cash(I)} in simple interest in ${n(y)} years. Find the yearly rate of interest.`, ...amount(p, '% p.a.'), worked: `$r = \\frac{I}{Pn} = \\frac{${I}}{${P} \\times ${y}} = ${round(p / 100, 4)}$, which is $${p}$%` };
        },
        function findTime(rng) {
            const { P } = put(rng, 'time'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 12), I = cents(P * p / 100 * y);
            return { clue: `How many years does it take for ${cash(P)} to earn ${cash(I)} at ${n(p)}% p.a. simple interest?`, ...amount(y, ' years'), worked: `$n = \\frac{I}{Pr} = \\frac{${I}}{${P} \\times ${round(p / 100, 4)}} = ${y}$` };
        },
        function sheetLine(rng) {
            const { P } = put(rng, 'sheet'), p = rc(rng, [2, 3, 4, 5, 6]), I = P * p / 100, k = ri(rng, 3, 5);
            return { clue: `This spreadsheet adds simple interest at ${n(p)}% p.a. each year. Cell C5 holds the formula =A5*C4. What value does it show when A5 is $${k}$?`, ...amount(cents(I * k)), worked: `$${k} \\times ${inCents(I)} = ${cents(I * k)}$`, diagram: sheet(null, [['Principal ($)', P, ''], ['Rate', p / 100, ''], ['Year', '', 'Interest ($)'], [1, '', cents(I)], [k, '', '?']]) };
        },
    ],
    Hard: [
        function findPrincipal(rng) {
            const { who, P } = put(rng, 'principal'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 8), I = cents(P * p / 100 * y);
            return { clue: `${who} earns ${cash(I)} in simple interest over ${n(y)} years at ${n(p)}% p.a. How much was invested?`, ...cashAnswer(P), worked: `$I = Prn$, so $P = \\frac{I}{rn}$\n$rn = ${round(p / 100, 4)} \\times ${y} = ${round(p * y / 100, 4)}$\n$P = \\frac{${I}}{${round(p * y / 100, 4)}} = ${cashTex(P)}$` };
        },
        function rateFromTotal(rng) {
            const { who, P } = put(rng, 'rate total'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 8), I = cents(P * p / 100 * y);
            return { clue: `${who} invests ${cash(P)} at simple interest. After ${n(y)} years it is worth ${cash(cents(P + I))}. Find the yearly rate of interest.`, ...amount(p, '% p.a.'), worked: `Interest: $${cents(P + I)} - ${P} = ${I}$\nFor each year: $${I} \\div ${y} = ${cents(I / y)}$\n$\\frac{${cents(I / y)}}{${P}} \\times 100 = ${p}$%` };
        },
        function twoRates(rng) {
            const { who, P } = put(rng, 'two rates'), p = step(rng, 2, 4.5, 0.5), q = p + step(rng, 0.5, 2, 0.5), a = ri(rng, 1, 4), b = ri(rng, 1, 4), v = cents(P * (p * a + q * b) / 100);
            return { clue: `${who} invests ${cash(P)} at simple interest. The rate is ${n(p)}% p.a. for ${years(a)}, then ${n(q)}% p.a. for ${years(b)}. Find the total interest.`, ...cashAnswer(v), worked: `First: $${P} \\times ${round(p / 100, 4)} \\times ${a} = ${cents(P * p * a / 100)}$\nThen: $${P} \\times ${round(q / 100, 4)} \\times ${b} = ${cents(P * q * b / 100)}$\n$${cents(P * p * a / 100)} + ${cents(P * q * b / 100)} = ${cashTex(v)}$` };
        },
        function goal(rng) {
            const { who, P } = put(rng, 'goal'), p = rc(rng, [2, 2.5, 4, 5, 6, 8]), y = P * p / 100, need = 50 * ri(rng, 10, 120), t = need / y, k = Math.ceil(t);
            return k > 1 && k < 15 && !Number.isInteger(t) ? { clue: `${who} has ${cash(P)} invested at ${n(p)}% p.a. simple interest. The interest is paid once a year. After how many years is there at least ${cash(need)} in interest?`, ...amount(k, ' years'), worked: `Interest for a year: $${P} \\times ${p / 100} = ${cents(y)}$\n$${need} \\div ${cents(y)} ${eq(t, round(t, 2))} ${round(t, 2)}$\nThe interest is paid at the end of each year, so $${k}$ years` } : null;
        },
        function splitMoney(rng) {
            const { who } = put(rng, 'split'), a = 1000 * ri(rng, 2, 15), b = 1000 * ri(rng, 2, 15), p = step(rng, 2, 4, 0.5), q = p + step(rng, 0.5, 3, 0.5), v = cents((a * p + b * q) / 100), e = v / (a + b) * 100;
            return a !== b && !onEdge(e, 2) ? { clue: `${who} invests ${cash(a)} at ${n(p)}% p.a. and ${cash(b)} at ${n(q)}% p.a., both at simple interest. What single rate on the whole amount would earn the same interest in a year, to 2 decimal places?`, answer: shown(e, 2), answerDisplay: `$${shown(e, 2)}$% p.a.`, worked: `Interest: $${a} \\times ${round(p / 100, 4)} + ${b} \\times ${round(q / 100, 4)} = ${v}$\nWhole amount: $${a} + ${b} = ${a + b}$\n$\\frac{${v}}{${a + b}} \\times 100 ${eq(e, round(e, 2))} ${shown(e, 2)}$%` } : null;
        },
    ],
};

// ── Compound interest ───────────────────────────────────────────────────────────
const RISES = [['A rare coin', 'worth', 300, 4000, 50], ['A block of land', 'valued at', 200000, 700000, 10000], ['A painting', 'worth', 800, 20000, 100], ['A vintage guitar', 'worth', 1000, 9000, 100], ['A unit', 'valued at', 400000, 900000, 10000]];
const COSTS = [['A loaf of bread', 3, 7, 0.2], ['A movie ticket', 16, 26, 0.5], ['A haircut', 30, 65, 1], ['A bus ticket', 3, 6, 0.1], ['A cup of coffee', 4, 6.5, 0.1], ['A school excursion', 60, 180, 5]];
const COMPOUND = {
    Easy: [
        function futureValue(rng) {
            const { who, P } = put(rng, 'fv'), { p, r } = interest(rng, 'fv', ['yearly']), k = ri(rng, 2, 9), v = grow(P, r, k);
            return payable(v) ? { clue: `${who} invests ${cash(P)} at ${n(p)}% p.a., compounded yearly. Use $FV = PV(1 + r)^n$ to find its value after ${n(k)} years${nearCent(v)}.`, ...paid(v), worked: `$FV = ${power(P, r, k)} ${toCent(v)}$` } : null;
        },
        function rateForPeriod(rng) {
            const Q = interest(rng, 'per', ['half-yearly', 'quarterly', 'monthly']);
            return { clue: `Interest of ${n(Q.p)}% p.a. is compounded ${Q.each}. Find the rate for each ${Q.unit}, as a percentage.`, ...amount(round(Q.r * 100, 4), '%'), worked: `There are $${Q.per}$ ${Q.many} in a year. $${Q.p} \\div ${Q.per} = ${round(Q.r * 100, 4)}$` };
        },
        function periodsIn(rng) {
            const Q = interest(rng, 'count', ['half-yearly', 'quarterly', 'monthly']), y = ri(rng, 2, 12);
            return { clue: `An investment is compounded ${Q.each} for ${n(y)} years. How many times is interest added?`, ...amount(Q.per * y), worked: `$${Q.per} \\times ${y} = ${Q.per * y}$` };
        },
        function interestFromValue(rng) {
            const { P } = put(rng, 'less'), { p, r } = interest(rng, 'less', ['yearly']), k = ri(rng, 2, 8), v = cents(grow(P, r, k));
            return { clue: `${cash(P)} invested at ${n(p)}% p.a. compound interest grows to ${cash(v)} in ${n(k)} years. How much interest is earned?`, ...cashAnswer(cents(v - P)), worked: `$${v} - ${P} = ${cashTex(cents(v - P))}$` };
        },
        function twoYearTable(rng) {
            const P = 1000 * ri(rng, 1, 20), p = rc(rng, [2, 3, 4, 5, 6, 8, 10]), L = ledger(P, p / 100, 2, () => 0), miss = rc(rng, ['interest', 'end']);
            return { clue: `The table shows ${cash(P)} growing at ${n(p)}% p.a., compounded yearly. Find the missing value.`, ...cashAnswer(L[1][miss]), worked: miss === 'interest' ? `$${L[1].start} \\times ${p / 100} = ${cashTex(L[1].interest)}$` : `$${L[1].start} + ${L[1].interest} = ${cashTex(L[1].end)}$`, diagram: table(['Year', 'Start ($)', 'Interest ($)', 'End ($)'], L.map((x, i) => [i + 1, x.start, i && miss === 'interest' ? '?' : x.interest, i ? (miss === 'end' ? '?' : '') : x.end])) };
        },
    ],
    Medium: [
        function moreOften(rng) {
            const { who, P } = put(rng, 'often'), Q = interest(rng, 'often', ['half-yearly', 'quarterly', 'monthly']), y = ri(rng, 2, 8), k = Q.per * y, v = grow(P, Q.r, k);
            return payable(v) ? { clue: `${who} invests ${cash(P)} at ${n(Q.p)}% p.a., compounded ${Q.each}. Find its value after ${n(y)} years${nearCent(v)}.`, ...paid(v), worked: `$r = ${round(Q.p / 100, 4)} \\div ${Q.per} = ${Q.r}$ and $n = ${Q.per} \\times ${y} = ${k}$. $FV = ${power(P, Q.r, k)} ${toCent(v)}$` } : null;
        },
        function interestEarned(rng) {
            const { who, P } = put(rng, 'earned'), Q = interest(rng, 'earned', ['yearly', 'quarterly', 'monthly']), y = ri(rng, 2, 6), k = Q.per * y, v = grow(P, Q.r, k);
            return payable(v) ? { clue: `${who} invests ${cash(P)} at ${n(Q.p)}% p.a., compounded ${Q.each}, for ${n(y)} years. How much interest is earned${nearCent(v)}?`, ...paid(cents(v) - P), worked: `$FV = ${power(P, Q.r, k)} ${toCent(v)}$. $${inCents(v)} - ${P} = ${cashTex(cents(cents(v) - P))}$` } : null;
        },
        function appreciation(rng) {
            const [what, is, a, b, s] = rcFresh(rng, RISES, 's12 rises'), P = step(rng, a, b, s), p = step(rng, 2, 8, 0.5), k = ri(rng, 2, 9), v = grow(P, p / 100, k);
            return onEdge(v, 0) ? null : { clue: `${what} is ${is} ${cash(P)}. Its value rises by ${n(p)}% each year. Find its value after ${n(k)} years, to the nearest dollar.`, ...cashAnswer(Math.round(v)), worked: `$${power(P, p / 100, k)} ${eq(v, Math.round(v))} ${cashTex(Math.round(v))}$` };
        },
        function inflation(rng) {
            const [what, a, b, s] = rcFresh(rng, COSTS, 's12 costs'), P = step(rng, a, b, s), p = step(rng, 2, 5, 0.5), k = ri(rng, 3, 15), v = grow(P, p / 100, k);
            return payable(v) ? { clue: `${what} costs ${cash(P)}. If prices rise by ${n(p)}% each year, what will it cost in ${n(k)} years${nearCent(v)}?`, ...paid(v), worked: `$${power(P, p / 100, k)} ${toCent(v)}$` } : null;
        },
        function readCurve(rng) {
            const base = rc(rng, [1000, 2000, 4000]), y = ri(rng, 1, 2) * 10;
            return { clue: 'The graph shows the value of an investment with compound interest. How much interest is earned in the first ' + `${n(y)} years?`, ...cashAnswer(base * 2 ** (y / 10) - base), worked: `At $${y}$ years the value is $${cashTex(base * 2 ** (y / 10))}$, and at the start it is $${cashTex(base)}$. $${base * 2 ** (y / 10)} - ${base} = ${base * 2 ** (y / 10) - base}$`, diagram: { type: 'curves', essential: true, x: [0, 24], y: [0, 5 * base], xStep: 4 + 1, yStep: base, xTitle: 'Time (years)', yTitle: 'Value ($)', curves: [{ f: 'exp', base: 2, a: base, b: 0.1 }] } };
        },
    ],
    Hard: [
        function presentValue(rng) {
            const { who } = put(rng, 'pv'), F = 1000 * ri(rng, 5, 60), Q = interest(rng, 'pv', ['yearly', 'half-yearly', 'quarterly', 'monthly']), y = ri(rng, 2, 8), k = Q.per * y, v = F / (1 + Q.r) ** k;
            return payable(v) ? { clue: `${who} wants to have ${cash(F)} in ${n(y)} years. How much should be invested now at ${n(Q.p)}% p.a., compounded ${Q.each}, to the nearest cent?`, ...paid(v), worked: `$r = ${Q.r}$ for each ${Q.unit}, and $n = ${k}$\n$${F} = PV \\times ${round(1 + Q.r, 6)}^{${k}}$\n$PV = \\frac{${F}}{${round(1 + Q.r, 6)}^{${k}}} ${toCent(v)}$` } : null;
        },
        function findRate(rng) {
            const { P } = put(rng, 'find rate'), p = step(rng, 2, 9, 0.5), k = rc(rng, [2, 2, 3]), F = cents(grow(P, p / 100, k)), got = ((F / P) ** (1 / k) - 1) * 100, exact = isCents(grow(P, p / 100, k)), is = exact ? '=' : '\\approx';
            return Math.abs(got - p) < 0.002 ? { clue: `${cash(P)} grows to ${cash(F)} in ${n(k)} years with interest compounded yearly. Find the yearly rate${exact ? '' : ', as a percentage to 1 decimal place'}.`, answer: exact ? String(p) : p.toFixed(1), answerDisplay: `$${exact ? p : p.toFixed(1)}$% p.a.`, worked: `$(1 + r)^${k} = \\frac{${F}}{${P}}$\n$1 + r = \\sqrt${k === 3 ? '[3]' : ''}{\\frac{${F}}{${P}}} ${is} ${round(1 + p / 100, 3)}$\nSo $r ${is} ${round(p / 100, 3)}$, which is $${exact ? p : p.toFixed(1)}$%` } : null;
        },
        function howLong(rng) {
            const P = 1000 * ri(rng, 2, 20), p = rc(rng, [4, 5, 6, 7, 8, 9, 10]), k = ri(rng, 4, 12), a = grow(P, p / 100, k - 1), b = grow(P, p / 100, k), T = Math.ceil((a + (b - a) * 0.4) / 100) * 100;
            return T > a + 5 && T < b - 5 ? { clue: `${cash(P)} is invested at ${n(p)}% p.a., compounded yearly. After how many whole years is it first worth more than ${cash(T)}?`, ...amount(k, ' years'), worked: `Try values of $n$ in $${P} \\times ${1 + p / 100}^n$\n$${power(P, p / 100, k - 1)} ${toCent(a)}$, which is too small\n$${power(P, p / 100, k)} ${toCent(b)}$, so $${k}$ years` } : null;
        },
        function versusSimple(rng) {
            const { P } = put(rng, 'versus'), p = step(rng, 3, 8, 0.5), k = ri(rng, 3, 9), S = cents(P * p / 100 * k), v = grow(P, p / 100, k), d = cents(cents(v) - P - S);
            return payable(v) && d > 1 ? { clue: `${cash(P)} is invested for ${n(k)} years at ${n(p)}% p.a. How much more is earned with interest compounded yearly than with simple interest${nearCent(v)}?`, ...cashAnswer(d), worked: `Simple: $${P} \\times ${round(p / 100, 4)} \\times ${k} = ${cashTex(S)}$\nCompound: $${power(P, p / 100, k)} - ${P} ${eq(v, cents(v))} ${cashTex(cents(cents(v) - P))}$\n$${cents(cents(v) - P)} - ${S} = ${cashTex(d)}$` } : null;
        },
        function changeRate(rng) {
            const { who, P } = put(rng, 'change'), p = step(rng, 2, 4, 0.5), q = p + step(rng, 0.5, 2, 0.5), a = ri(rng, 2, 4), b = ri(rng, 2, 4), v = P * (1 + p / 100) ** a * (1 + q / 100) ** b;
            return payable(v) ? { clue: `${who} invests ${cash(P)} at ${n(p)}% p.a. for ${n(a)} years, then at ${n(q)}% p.a. for ${n(b)} more years. Interest is compounded yearly. Find the final value${nearCent(v)}.`, ...paid(v), worked: `The first ${a} years multiply it by $${round(1 + p / 100, 4)}^${a}$\nThe next ${b} years multiply it by $${round(1 + q / 100, 4)}^${b}$\n$${P} \\times ${round(1 + p / 100, 4)}^${a} \\times ${round(1 + q / 100, 4)}^${b} ${toCent(v)}$`.replace(/first (\d) years/, 'first $$$1$$ years').replace(/next (\d) years/, 'next $$$1$$ years') } : null;
        },
        function changePeriod(rng) {
            const { P } = put(rng, 'period'), Q = interest(rng, 'period', ['quarterly', 'monthly']), y = ri(rng, 3, 10), a = grow(P, Q.p / 100, y), b = grow(P, Q.r, Q.per * y), d = cents(cents(b) - cents(a));
            return payable(a, b) ? { clue: `${cash(P)} is invested for ${n(y)} years at ${n(Q.p)}% p.a. How much more is it worth if interest is compounded ${Q.each} instead of yearly, to the nearest cent?`, ...cashAnswer(d), worked: `Yearly: $${power(P, Q.p / 100, y)} ${toCent(a)}$\n${Q.each[0].toUpperCase()}${Q.each.slice(1)}: $${power(P, Q.r, Q.per * y)} ${toCent(b)}$\n$${inCents(b)} - ${inCents(a)} = ${cashTex(d)}$` } : null;
        },
    ],
};

// ── Compare investments: Standard 1 ─────────────────────────────────────────────
/** A straight line for simple interest and a curve for compound interest that meet at year `t`. */
function race(rng) {
    const b = rc(rng, [400, 1000, 2000, 4000, 10000]), t = rc(rng, [10, 20]), k = 0.05;   // doubles every 20 years
    const m = (b * 2 ** (k * t) - b) / t;
    return { b, t, m, diagram: { type: 'curves', essential: true, x: [0, 30], y: [0, 3 * b], xStep: 5, yStep: b / 2, xTitle: 'Time (years)', yTitle: 'Value ($)', curves: [{ f: 'poly', c: [b, m], label: 'A' }, { f: 'exp', base: 2, a: b, b: k, label: 'B' }] } };
}
const COMPARE = {
    Easy: [
        function betterRate(rng) {
            const [a, b, c] = shuffled(rng, [3.1, 3.25, 3.4, 3.65, 3.8, 4.05, 4.2, 4.35, 4.5]).slice(0, 3), P = 1000 * ri(rng, 2, 30), m = Math.max(a, b, c), nm = ['Bank A', 'Bank B', 'Bank C'][[a, b, c].indexOf(m)];
            return { clue: `The table shows yearly rates for the same kind of account. Which bank pays the most on ${cash(P)}?`, ...say(nm), worked: `The highest rate is $${m}$%, at ${nm}`, diagram: table(['Bank', 'Rate p.a.'], [['Bank A', `${a}%`], ['Bank B', `${b}%`], ['Bank C', `${c}%`]]) };
        },
        function whichCurve(rng) {
            const R = race(rng), simple = rng() < 0.5;
            return { clue: `One of these investments earns simple interest and the other compound interest. Which one earns ${simple ? 'simple' : 'compound'} interest?`, ...say(simple ? 'A' : 'B'), worked: 'Simple interest gives a straight line. Compound interest gives a curve that gets steeper', diagram: R.diagram };
        },
        function crossing(rng) {
            const R = race(rng);
            return { clue: 'The graph shows the values of two investments. After how many years are they worth the same again?', ...amount(R.t, ' years'), worked: `The graphs start together and cross again at $${R.t}$ years`, diagram: R.diagram };
        },
        function oneYearGap(rng) {
            const P = 1000 * ri(rng, 2, 40), p = step(rng, 2, 4, 0.5), q = p + step(rng, 0.5, 2, 0.5), d = cents(P * (q - p) / 100);
            return { clue: `One account pays ${n(p)}% p.a. and another pays ${n(q)}% p.a. How much more interest does the second pay on ${cash(P)} in a year?`, ...cashAnswer(d), worked: `The rates differ by $${q} - ${p} = ${round(q - p, 2)}$%. $${P} \\times ${round((q - p) / 100, 4)} = ${cashTex(d)}$` };
        },
        function moreOften(rng) {
            const p = step(rng, 3, 7, 0.5), P = 1000 * ri(rng, 2, 30);
            return { ...mcq(rng, `${cash(P)} is invested at ${n(p)}% p.a. for some years. Which gives the most?`, ['Interest compounded monthly', 'Interest compounded quarterly', 'Interest compounded yearly', 'Simple interest']), worked: 'The more often interest is added, the sooner it starts to earn interest itself' };
        },
    ],
    Medium: [
        function betterAt(rng) {
            const R = race(rng), t = rc(rng, [5, 15, 25].filter(x => Math.abs(x - R.t) >= 5));
            return { clue: `The graph shows the values of two investments. Which is worth more after ${n(t)} years?`, ...say(t < R.t ? 'A' : 'B'), worked: `The graphs cross at $${R.t}$ years. ${t < R.t ? 'Before that, the line for A is higher' : 'After that, the curve for B is higher'}`, diagram: R.diagram };
        },
        function depositOrSavings(rng) {
            const P = 1000 * ri(rng, 3, 40), p = step(rng, 3, 5, 0.25), q = round(p + rc(rng, [-1, -0.75, -0.5]), 2), d = cents(P * p / 100 - P * q / 100);
            return { clue: `${pickName(rng)} has ${cash(P)}. A term deposit pays ${n(p)}% p.a. but locks the money away for a year. A savings account pays ${n(q)}% p.a. and allows withdrawals. How much interest is given up in a year by choosing the savings account?`, ...cashAnswer(d), worked: `Term deposit: $${P} \\times ${round(p / 100, 4)} = ${cents(P * p / 100)}$. Savings account: $${P} \\times ${round(q / 100, 4)} = ${cents(P * q / 100)}$. The difference is $${cashTex(d)}$` };
        },
        function bonusRate(rng) {
            const P = 1000 * ri(rng, 3, 30), b = step(rng, 0.5, 2, 0.5), e = step(rng, 2, 4, 0.5), m = ri(rng, 1, 5), v = P * ((12 - m) * (b + e) + m * b) / 1200;
            return payable(v) ? { clue: `An account pays ${n(b)}% p.a., plus a bonus of ${n(e)}% p.a. in any month without a withdrawal. ${cash(P)} is in it for a year, and the bonus is lost in ${m === 1 ? 'one month' : `${n(m)} months`}. Find the simple interest${nearCent(v)}.`, ...paid(v), worked: `The base rate gives $${P} \\times ${b / 100} = ${cents(P * b / 100)}$. The bonus gives $${P} \\times ${e / 100} \\times \\frac{${12 - m}}{12} ${toCent(P * e / 100 * (12 - m) / 12)}$. $${cents(P * b / 100)} + ${cents(P * e / 100 * (12 - m) / 12)} = ${cashTex(cents(v))}$` } : null;
        },
        function sheetCompare(rng) {
            const P = 1000 * ri(rng, 2, 20), p = rc(rng, [4, 5, 6, 8]), S = [1, 2, 3].map(k => P + P * p / 100 * k), C = ledger(P, p / 100, 3, () => 0).map(x => x.end), d = cents(C[2] - S[2]);
            return { clue: 'The spreadsheet compares simple and compound interest at the same rate. How much more is the compound investment worth after ' + `${n(3)} years?`, ...cashAnswer(d), worked: `$${C[2]} - ${S[2]} = ${cashTex(d)}$`, diagram: sheet(null, [['Year', 'Simple ($)', 'Compound ($)'], [0, P, P], ...[0, 1, 2].map(i => [i + 1, S[i], C[i]])]) };
        },
        function simpleOrCompound(rng) {
            const P = 1000 * ri(rng, 2, 25), q = rc(rng, [3, 4, 5]), p = q + 0.5, k = rc(rng, [2, 3, 4, 8, 10]), S = cents(P * (1 + p / 100 * k)), v = grow(P, q / 100, k), c = cents(v);
            return payable(v) && Math.abs(S - c) > 5 ? { clue: `${cash(P)} is invested for ${n(k)} years. Option A pays ${n(p)}% p.a. simple interest. Option B pays ${n(q)}% p.a., compounded yearly. Which is worth more at the end?`, ...say(`Option ${S > c ? 'A' : 'B'}`), worked: `A: $${P} + ${P} \\times ${p / 100} \\times ${k} = ${cashTex(S)}$. B: $${power(P, q / 100, k)} ${toCent(v)}$` } : null;
        },
    ],
    Hard: [
        function byHowMuch(rng) {
            const P = 1000 * ri(rng, 2, 25), Q = interest(rng, 'cmp', ['quarterly', 'monthly']), q = round(Q.p + rc(rng, [0.1, 0.2, 0.3]), 1), y = ri(rng, 3, 8), a = grow(P, Q.r, Q.per * y), b = grow(P, q / 100, y), A = cents(a), B = cents(b);
            return payable(a, b) && Math.abs(A - B) > 2 ? { clue: `${cash(P)} is invested for ${n(y)} years. Account A pays ${n(Q.p)}% p.a., compounded ${Q.each}. Account B pays ${n(q)}% p.a., compounded yearly. Which is worth more, and by how much, to the nearest cent?`, ...say(`${A > B ? 'A' : 'B'}, by ${cash(cents(Math.abs(A - B)))}`), worked: `A: $${power(P, Q.r, Q.per * y)} ${toCent(a)}$\nB: $${power(P, q / 100, y)} ${toCent(b)}$\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${cashTex(cents(Math.abs(A - B)))}$` } : null;
        },
        function realGrowth(rng) {
            const P = 1000 * ri(rng, 5, 40), p = step(rng, 3, 7, 0.5), i = step(rng, 2, 4, 0.5), y = ri(rng, 4, 10), a = grow(P, p / 100, y), b = grow(P, i / 100, y);
            return payable(a, b) && Math.abs(p - i) >= 1 ? { clue: `${cash(P)} is invested at ${n(p)}% p.a., compounded yearly. Prices rise by ${n(i)}% each year. After ${n(y)} years, does the investment buy more or less than ${cash(P)} buys today? Give the difference in dollars, to the nearest cent.`, ...say(`${a > b ? 'More' : 'Less'}, by ${cash(cents(Math.abs(cents(a) - cents(b))))}`), worked: `Investment: $${power(P, p / 100, y)} ${toCent(a)}$\nWhat costs $${cashTex(P)}$ now will cost $${power(P, i / 100, y)} ${toCent(b)}$\n$${cents(Math.max(a, b))} - ${cents(Math.min(a, b))} = ${cashTex(cents(Math.abs(cents(a) - cents(b))))}$` } : null;
        },
        function withFee(rng) {
            const P = 1000 * ri(rng, 5, 40), p = step(rng, 3, 5, 0.25), q = round(p + rc(rng, [0.25, 0.5, 0.75]), 2), f = rc(rng, [2, 3, 4, 5, 8]), a = cents(P * p / 100), b = cents(P * q / 100 - 12 * f);
            return Math.abs(a - b) >= 1 ? { clue: `${cash(P)} is invested for a year at simple interest. Account A pays ${n(p)}% p.a. with no fees. Account B pays ${n(q)}% p.a. with a fee of ${cash(f)} a month. Which gives more after fees, and by how much?`, ...say(`${a > b ? 'A' : 'B'}, by ${cash(cents(Math.abs(a - b)))}`), worked: `A: $${P} \\times ${round(p / 100, 4)} = ${cashTex(a)}$\nB: $${P} \\times ${round(q / 100, 4)} - 12 \\times ${f} = ${b < 0 ? `-\\$${Math.abs(b)}` : cashTex(b)}$\nThe difference is $${cashTex(cents(Math.abs(a - b)))}$` } : null;
        },
        function breakEarly(rng) {
            const P = 1000 * ri(rng, 5, 40), p = rc(rng, [3.6, 4.2, 4.8, 5.4]), m = rc(rng, [4, 5, 6, 7, 8, 9]), cut = rc(rng, [20, 25, 40, 50]), full = P * p / 100 * m / 12, v = full * (1 - cut / 100);
            return isCents(full) && payable(v) ? { clue: `${cash(P)} is in a term deposit at ${n(p)}% p.a. simple interest. It is taken out early, after ${n(m)} months, so ${n(cut)}% of the interest earned is lost. How much interest is kept${nearCent(v)}?`, ...paid(v), worked: `Interest for $${m}$ months: $${P} \\times ${round(p / 100, 4)} \\times \\frac{${m}}{12} = ${cashTex(cents(full))}$\n$${100 - cut}$% of it is kept\n$${1 - cut / 100} \\times ${inCents(full)} ${toCent(v)}$` } : null;
        },
        function reachFirst(rng) {
            const P = 1000 * ri(rng, 4, 20), p = rc(rng, [5, 6, 8]), q = p - 1, T = P * 1.25, a = 25 / p, k = (() => { let j = 0; while (grow(P, q / 100, j) < T) j++; return j; })();
            return Math.ceil(a) !== k ? { clue: `${pickName(rng)} wants ${cash(P)} to grow to at least ${cash(T)}. Account A pays ${n(p)}% p.a. simple interest at the end of each year. Account B pays ${n(q)}% p.a., compounded yearly. Which reaches the goal first?`, ...say(Math.ceil(a) < k ? 'A' : 'B'), worked: `A earns $${P} \\times ${p / 100} = ${P * p / 100}$ a year, and needs $${T - P} \\div ${P * p / 100} ${eq(a, round(a, 2))} ${round(a, 2)}$, so $${Math.ceil(a)}$ years\nB after $${k - 1}$ years: $${power(P, q / 100, k - 1)} ${toCent(grow(P, q / 100, k - 1))}$\nB after $${k}$ years: $${power(P, q / 100, k)} ${toCent(grow(P, q / 100, k))}$` } : null;
        },
    ],
};

// ── Shares and dividends: Standard 2 ────────────────────────────────────────────
const FIRMS = ['a mining company', 'a bank', 'a supermarket chain', 'an airline', 'a solar company', 'a shipping company', 'a software company', 'a phone company'];
const firm = (rng, key) => ({ firm: rcFresh(rng, FIRMS, `s12 firm ${key}`), N: 50 * ri(rng, 4, 60), price: step(rng, 2, 48, 0.05) });
const SHARES = {
    Easy: [
        function costOf(rng) {
            const { firm: f, N, price } = firm(rng, 'cost');
            return { clue: `Find the cost of ${n(N)} shares in ${f} at ${cash(price)} each, before brokerage.`, ...paid(N * price), worked: `$${N} \\times ${price.toFixed(2)} = ${cashTex(cents(N * price))}$` };
        },
        function dividendTotal(rng) {
            const { firm: f, N } = firm(rng, 'div'), d = step(rng, 0.05, 1.8, 0.05);
            return { clue: `${pickName(rng)} owns ${n(N)} shares in ${f}. It pays a dividend of ${cash(d)} for each share. How much is received?`, ...paid(N * d), worked: `$${N} \\times ${d.toFixed(2)} = ${cashTex(cents(N * d))}$` };
        },
        function yieldOf(rng) {
            const price = rc(rng, [2, 4, 5, 8, 10, 12.5, 16, 20, 25, 40]), y = step(rng, 2, 8, 0.5), d = round(price * y / 100, 4);
            return isCents(d) ? { clue: `A share costs ${cash(price)} and pays a yearly dividend of ${cash(d)}. Find its dividend yield.`, ...amount(y, '%'), worked: `$\\frac{${d.toFixed(2)}}{${price}} \\times 100 = ${y}$` } : null;
        },
        function profitEach(rng) {
            const { price } = firm(rng, 'each'), q = cents(price + step(rng, -1.5, 4, 0.05)), d = cents(Math.abs(q - price));
            return d > 0 && q > 0 ? { clue: `A share is bought for ${cash(price)} and sold for ${cash(q)}. What is the profit or loss on each share?`, ...say(`A ${q > price ? 'profit' : 'loss'} of ${cash(d)}`), worked: `$${Math.max(price, q).toFixed(2)} - ${Math.min(price, q).toFixed(2)} = ${cashTex(d)}$` } : null;
        },
        function readPrice(rng) {
            const G = priceGraph(rng), i = ri(rng, 0, 5);
            return { clue: `The graph shows the price of a share. What was its price in ${LONG[i]}?`, ...cashAnswer(G.v[i]), worked: `Go up from ${MONTHS[i]} to the line, then across to $${cashTex(G.v[i])}$`, diagram: G.diagram };
        },
    ],
    Medium: [
        function withBrokerage(rng) {
            const { firm: f, N, price } = firm(rng, 'brokerage'), b = rc(rng, [9.5, 14.95, 19.95, 25, 29.95]), v = cents(N * price + b);
            return { clue: `${pickName(rng)} buys ${n(N)} shares in ${f} at ${cash(price)} each and pays ${cash(b)} in brokerage. Find the total cost.`, ...cashAnswer(v), worked: `$${N} \\times ${price.toFixed(2)} + ${b} = ${cashTex(v)}$` };
        },
        function dividendFromYield(rng) {
            const { N } = firm(rng, 'from yield'), price = step(rng, 4, 40, 0.5), y = step(rng, 2, 7, 0.5), v = N * price * y / 100;
            return payable(v) ? { clue: `A company's shares cost ${cash(price)} and have a dividend yield of ${n(y)}%. Find the yearly dividend on ${n(N)} shares${nearCent(v)}.`, ...paid(v), worked: `The shares are worth $${N} \\times ${price} = ${cents(N * price)}$. $${round(y / 100, 4)} \\times ${cents(N * price)} ${toCent(v)}$` } : null;
        },
        function yieldRounded(rng) {
            const price = step(rng, 3, 45, 0.05), d = step(rng, 0.08, 2.2, 0.02), y = d / price * 100;
            return y > 1.5 && y < 9 && !onEdge(y, 1) ? { clue: `A share has a market price of ${cash(price)} and pays a yearly dividend of ${cash(d)}. Find the dividend yield, to 1 decimal place.`, answer: shown(y, 1), answerDisplay: `$${shown(y, 1)}$%`, worked: `$\\frac{${d.toFixed(2)}}{${price.toFixed(2)}} \\times 100 ${eq(y, round(y, 1))} ${shown(y, 1)}$` } : null;
        },
        function priceChange(rng) {
            const G = priceGraph(rng), [i, j] = shuffled(rng, [0, 1, 2, 3, 4, 5]).slice(0, 2).sort((a, b) => a - b), N = 50 * ri(rng, 2, 20), d = cents(N * (G.v[j] - G.v[i]));
            return d ? { clue: `The graph shows the price of a share. ${pickName(rng)} buys ${n(N)} shares in ${LONG[i]} and sells them in ${LONG[j]}. Find the profit or loss, leaving out brokerage.`, ...say(`A ${d > 0 ? 'profit' : 'loss'} of ${cash(Math.abs(d))}`), worked: `The price goes from $${cashTex(G.v[i])}$ to $${cashTex(G.v[j])}$, a change of $${cashTex(cents(Math.abs(G.v[j] - G.v[i])))}$. $${N} \\times ${cents(Math.abs(G.v[j] - G.v[i]))} = ${cashTex(Math.abs(d))}$`, diagram: G.diagram } : null;
        },
        function percentRise(rng) {
            const price = rc(rng, [2, 4, 5, 8, 10, 12.5, 20, 25, 40]), p = ri(rng, 3, 45) * rc(rng, [-1, 1]), q = round(price * (1 + p / 100), 4);
            return isCents(q) ? { clue: `A share price changes from ${cash(price)} to ${cash(q)}. Find the percentage increase or decrease.`, ...say(`${p > 0 ? 'An increase' : 'A decrease'} of $${Math.abs(p)}$%`), worked: `$\\frac{${cents(Math.abs(q - price))}}{${price}} \\times 100 = ${Math.abs(p)}$` } : null;
        },
    ],
    Hard: [
        function profitAfterCosts(rng) {
            const { firm: f, N, price } = firm(rng, 'profit'), q = cents(price + step(rng, -1.5, 4, 0.05)), b = rc(rng, [9.5, 14.95, 19.95, 25]), A = cents(N * price + b), B = cents(N * q - b), d = cents(B - A);
            return q > 1 && Math.abs(d) > 5 ? { clue: `${pickName(rng)} buys ${n(N)} shares in ${f} at ${cash(price)} each and later sells them at ${cash(q)} each. Brokerage is ${cash(b)} on each trade. Find the profit or loss.`, ...say(`A ${d > 0 ? 'profit' : 'loss'} of ${cash(Math.abs(d))}`), worked: `Paid: $${N} \\times ${price.toFixed(2)} + ${b} = ${cashTex(A)}$\nReceived: $${N} \\times ${q.toFixed(2)} - ${b} = ${cashTex(B)}$\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${cashTex(Math.abs(d))}$` } : null;
        },
        function priceFromYield(rng) {
            const y = rc(rng, [2, 2.5, 4, 5, 8]), price = step(rng, 4, 48, 0.5), N = 50 * ri(rng, 4, 40), D = N * price * y / 100;
            return isCents(D) ? { clue: `${n(N)} shares pay a yearly dividend of ${cash(cents(D))} in total. The dividend yield is ${n(y)}%. Find the market price of one share.`, ...cashAnswer(price), worked: `Dividend for one share: $${cents(D)} \\div ${N} = ${round(D / N, 4)}$\n$${round(D / N, 4)}$ is $${y}$% of the price\n$${round(D / N, 4)} \\div ${y / 100} = ${cashTex(price)}$` } : null;
        },
        function compareYields(rng) {
            const a = step(rng, 4, 40, 0.5), b = step(rng, 4, 40, 0.5), c = step(rng, 0.1, 2, 0.05), d = step(rng, 0.1, 2, 0.05), x = c / a * 100, y = d / b * 100;
            return [x, y].every(v => v > 2 && v < 8 && !onEdge(v, 2)) && Math.abs(x - y) > 0.2 ? { clue: `Share A costs ${cash(a)} and pays a yearly dividend of ${cash(c)}. Share B costs ${cash(b)} and pays ${cash(d)}. Which has the higher dividend yield? Give both yields to 2 decimal places.`, ...say(`${x > y ? 'A' : 'B'} ($${shown(Math.max(x, y), 2)}$% against $${shown(Math.min(x, y), 2)}$%)`), worked: `A: $\\frac{${c.toFixed(2)}}{${a}} \\times 100 ${eq(x, round(x, 2))} ${shown(x, 2)}$\nB: $\\frac{${d.toFixed(2)}}{${b}} \\times 100 ${eq(y, round(y, 2))} ${shown(y, 2)}$\nShare ${x > y ? 'A' : 'B'} has the higher yield` } : null;
        },
        function totalReturn(rng) {
            const { N } = firm(rng, 'return'), a = step(rng, 4, 30, 0.5), b = round(a + step(rng, 0.5, 5, 0.5), 2), d = step(rng, 0.1, 1.2, 0.1), g = cents(N * (b - a)), D = cents(N * d), T = cents(g + D), p = T / (N * a) * 100;
            return !onEdge(p, 1) && p < 40 ? { clue: `${pickName(rng)} buys ${n(N)} shares at ${cash(a)}. A year later they are worth ${cash(b)} each, and a dividend of ${cash(d)} for each share has been paid. Find the total gain as a percentage of the cost, to 1 decimal place.`, answer: shown(p, 1), answerDisplay: `$${shown(p, 1)}$%`, worked: `Rise in value: $${N} \\times (${b} - ${a}) = ${g}$. Dividend: $${N} \\times ${d} = ${D}$\nTotal gain: $${g} + ${D} = ${T}$. Cost: $${N} \\times ${a} = ${cents(N * a)}$\n$\\frac{${T}}{${cents(N * a)}} \\times 100 ${eq(p, round(p, 1))} ${shown(p, 1)}$` } : null;
        },
        function sharesOrBank(rng) {
            const M = 1000 * ri(rng, 4, 30), price = rc(rng, [2, 4, 5, 8, 10, 20]), y = step(rng, 2, 7, 0.5), p = step(rng, 2, 6, 0.5), a = cents(M * y / 100), b = cents(M * p / 100);
            return y !== p ? { clue: `${pickName(rng)} has ${cash(M)}. Shares at ${cash(price)} pay a yearly dividend of ${cash(round(price * y / 100, 4))} each. A bank pays ${n(p)}% p.a. Which gives the greater income in a year, and by how much, leaving out any change in the share price?`, ...say(`The ${a > b ? 'shares' : 'bank'}, by ${cash(cents(Math.abs(a - b)))}`), worked: `Shares: $${M} \\div ${price} = ${M / price}$, which pay $${M / price} \\times ${round(price * y / 100, 4)} = ${cashTex(a)}$\nBank: $${M} \\times ${round(p / 100, 4)} = ${cashTex(b)}$\nThe difference is $${cashTex(cents(Math.abs(a - b)))}$` } : null;
        },
    ],
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], LONG = ['January', 'February', 'March', 'April', 'May', 'June'];
function priceGraph(rng) {
    const from = 2 * ri(rng, 1, 10), v = [from + 2 * ri(rng, 1, 3) / 2];
    while (v.length < 6) { const s = rc(rng, [-1, -0.5, 0.5, 1, 1.5]), x = v.at(-1) + s; v.push(x > from && x <= from + 5 ? x : v.at(-1) - s); }
    return { v, diagram: { type: 'data-graph', essential: true, kind: 'line', points: v.map((y, i) => ({ x: MONTHS[i], v: y })), from, top: from + 6, step: 1, minor: true, yTitle: 'Price ($)' } };
}

// ── Further kinds: each level has six or more, as the plan asks (the Standard 2 tables read these too) ──
const SIMPLE_MORE = {
    Easy: [
        function perYear(rng) {
            const { who, where, P } = put(rng, 'per year'), p = step(rng, 2, 8, 0.5), y = ri(rng, 2, 9), each = P * p / 100;
            return isCents(each) ? { clue: `${who} puts ${cash(P)} in ${where} that pays ${n(p)}% p.a. simple interest. The interest after ${n(y)} years is ${cash(cents(each * y))}. How much interest is earned each year?`, ...paid(each), worked: `$${cents(each * y)} \\div ${y} = ${cashTex(cents(each))}$` } : null;
        },
    ],
    Hard: [
        function reinvest(rng) {
            const { who, P } = put(rng, 'reinvest'), p = step(rng, 2, 6, 0.5), a = ri(rng, 2, 4), b = ri(rng, 2, 4), I = cents(P * p / 100 * a), Q = cents(P + I), rawJ = Q * p / 100 * b, J = cents(rawJ), v = cents(Q + J);
            return payable(I, J) ? { clue: `${who} invests ${cash(P)} at ${n(p)}% p.a. simple interest for ${n(a)} years. The whole amount is then reinvested at the same rate of simple interest for ${n(b)} more years. Find the final value${nearCent(v)}.`, ...paid(v), worked: `After ${a} years: $${P} \\times ${round(p / 100, 4)} \\times ${a} = ${cashTex(I)}$, so $${P} + ${I} = ${cashTex(Q)}$\nFor ${b} more years: $${Q} \\times ${round(p / 100, 4)} \\times ${b} ${toCent(rawJ)}$\n$${Q} + ${J} ${toCent(v)}$` } : null;
        },
    ],
};
const COMPOUND_MORE = {
    Easy: [
        function firstYearInterest(rng) {
            const { who, P } = put(rng, 'first year'), p = step(rng, 2, 8, 0.5), v = P * p / 100;
            return payable(v) ? { clue: `${who} invests ${cash(P)} at ${n(p)}% p.a., compounded yearly. How much interest is earned in the first year${nearCent(v)}?`, ...paid(v), worked: `$${P} \\times ${round(p / 100, 4)} ${toCent(v)}$` } : null;
        },
    ],
    Medium: [
        function growthRate(rng) {
            const P = rc(rng, [500, 800, 1000, 2000]), p = rc(rng, [2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15]), V = P * (1 + p / 100);
            return isCents(V) ? { clue: `${cash(P)} is invested for one year with interest compounded yearly. It is worth ${cash(cents(V))} at the end. Find the yearly interest rate, as a percentage.`, ...amount(p, '% p.a.'), worked: `$r = \\frac{${cents(V)}}{${P}} - 1 = ${round(V / P - 1, 4)}$, which is $${p}$%` } : null;
        },
    ],
    Hard: [
        function thirdYear(rng) {
            const { who, P } = put(rng, 'third year'), p = step(rng, 2, 8, 0.5), rawA = grow(P, p / 100, 2), rawV = grow(P, p / 100, 3), a = cents(rawA), v = cents(rawV), d = cents(v - a);
            return payable(a, v) ? { clue: `${who} invests ${cash(P)} at ${n(p)}% p.a., compounded yearly. How much interest is earned in the third year alone${nearCent(v)}?`, ...paid(d), worked: `After $2$ years: $${power(P, p / 100, 2)} ${toCent(rawA)}$\nAfter $3$ years: $${power(P, p / 100, 3)} ${toCent(rawV)}$\n$${v} - ${a} = ${cashTex(d)}$` } : null;
        },
    ],
};
const COMPARE_MORE = {
    Easy: [
        function equalAfterOne(rng) {
            const P = 1000 * ri(rng, 2, 30), p = step(rng, 3, 8, 0.5);
            return { ...mcq(rng, `${cash(P)} is invested for one year at ${n(p)}% p.a. Option A pays simple interest, and option B pays interest compounded yearly. Which is worth more at the end of the year?`, ['They are worth the same', 'Option A, with simple interest', 'Option B, with compound interest', 'It depends on the amount invested']), worked: 'Compounding adds interest only once in a year, so both options earn the same interest' };
        },
    ],
    Medium: [
        function twoYearGap(rng) {
            const { who, P } = put(rng, 'two year gap'), p = rc(rng, [3, 4, 5, 6, 8]), r = p / 100, S = cents(P * r * 2), rawV = grow(P, r, 2), v = cents(rawV), C = cents(v - P), d = cents(C - S);
            return d > 0 ? { clue: `${who} invests ${cash(P)} for 2 years at ${n(p)}% p.a. How much more interest is earned with interest compounded yearly than with simple interest?`, ...cashAnswer(d), worked: `Simple: $${P} \\times ${round(r, 4)} \\times 2 = ${cashTex(S)}$\nCompound: $${power(P, r, 2)} ${toCent(rawV)}$. The interest is $${v} - ${P} = ${cashTex(C)}$\n$${C} - ${S} = ${cashTex(d)}$` } : null;
        },
    ],
    Hard: [
        function sameInterest(rng) {
            const { who, P } = put(rng, 'same interest'), p = rc(rng, [4, 5, 6, 8, 9]), exact = 100 * ((1 + 3 * p / 100) ** (1 / 3) - 1), t = shown(exact, 2);
            return onEdge(exact, 2) ? null : { clue: `${who} can invest ${cash(P)} for 3 years at ${n(p)}% p.a. simple interest, or at a rate compounded yearly. What compound rate gives the same interest? Give the answer as a percentage to 2 decimal places.`, answer: t, answerDisplay: `$${t}$% p.a.`, worked: `Compound interest must match simple interest, so $(1 + r)^3 - 1 = 3 \\times ${round(p / 100, 4)}$\n$(1 + r)^3 = ${round(1 + 3 * p / 100, 4)}$\n$1 + r ${eq(exact, round(exact, 2))} ${round(1 + exact / 100, 4)}$, so $r ${eq(exact, round(exact, 2))} ${t}$%` };
        },
    ],
};
const SHARES_MORE = {
    Easy: [
        function wholeShares(rng) {
            const M = 100 * ri(rng, 20, 400), price = rc(rng, [2, 4, 5, 8, 10, 20, 25]), x = M / price, q = Math.floor(x);
            return { clue: `${pickName(rng)} has ${cash(M)} to spend on shares that cost ${cash(price)} each, before brokerage. How many whole shares can be bought?`, ...amount(q, ' shares'), worked: `$${M} \\div ${price} = ${round(x, 2)}$, so ${q} whole shares can be bought` };
        },
    ],
    Medium: [
        function dividendEach(rng) {
            const { firm: f, N } = firm(rng, 'dividend each'), d = step(rng, 0.05, 1.8, 0.05), D = cents(N * d);
            return { clue: `${n(N)} shares in ${f} receive a total dividend of ${cash(D)}. How much dividend is paid on each share?`, ...cashAnswer(d), worked: `$${D} \\div ${N} = ${d.toFixed(2)}$` };
        },
    ],
    Hard: [
        function breakEvenSale(rng) {
            const { firm: f, N, price } = firm(rng, 'break even'), b = rc(rng, [10, 20]), A = cents(N * price + b), v = cents((A + b) / N);
            return isCents((A + b) / N) && v > price ? { clue: `${pickName(rng)} buys ${n(N)} shares in ${f} at ${cash(price)} each. Brokerage of ${cash(b)} is charged on the purchase and again on the sale. What price must each share be sold for to break even?`, ...cashAnswer(v), worked: `Paid: $${N} \\times ${price.toFixed(2)} + ${b} = ${cashTex(A)}$\nThe sale must bring in $${cashTex(cents(A + b))}$ to cover the sale brokerage too\n$${cashTex(cents(A + b))} \\div ${N} = ${cashTex(v)}$` } : null;
        },
    ],
};
const COMPOUND_1 = merged(COMPOUND, COMPOUND_MORE);
export const INVEST_1 = {
    simple: merged(SIMPLE, SIMPLE_MORE),
    compound: only(COMPOUND_1, ...Object.values(COMPOUND_1).flat().map(k => k.name).filter(x => x !== 'changePeriod')),
    compare: merged(COMPARE, COMPARE_MORE),
};
export const INVEST_2 = {
    interest: merged(only(SIMPLE, 'interestOnly', 'readGraph', 'days', 'findRate', 'findPrincipal', 'rateFromTotal'), only(COMPOUND, 'futureValue', 'rateForPeriod', 'periodsIn', 'twoYearTable', 'moreOften', 'interestEarned', 'inflation', 'appreciation', 'presentValue', 'findRate', 'howLong', 'versusSimple', 'changePeriod')),
    shares: merged(SHARES, SHARES_MORE),
};
