// generators/topics/senior/std11Household.js — Year 11 Standard, Managing money (MST-11-04): electricity,
// water and gas bills, and budgets and savings. The rates are made up for each question and printed in it.
//   Easy   — one charge or one total
//   Medium — usage and supply charges together, a budget table, costs with different periods
//   Hard   — work back to the usage, compare two suppliers, mend a budget

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, n, onEdge, say, sheet, step, table } from '../../shared/senior.js';

const cents = (v) => round(v, 2);
const whole = (v) => Math.abs(v - cents(v)) < 1e-9;
const toCent = (v) => `${eq(v, cents(v))} ${cashTex(cents(v))}`;
const near = (v) => (whole(v) ? '' : ', to the nearest cent');

// ── Household bills ─────────────────────────────────────────────────────────────
const SUPPLY = {
    electricity: { unit: 'kWh', use: [400, 1500, 50], rate: [28, 42, 1], day: [90, 140, 5], inCents: true },
    gas: { unit: 'MJ', use: [2000, 9000, 500], rate: [3, 5, 0.5], day: [60, 95, 5], inCents: true },
    water: { unit: 'kL', use: [20, 70, 1], rate: [2.4, 2.9, 0.1], day: [], inCents: false },
};
const usage = (rng, key, kinds = ['electricity', 'gas']) => {
    const kind = rcFresh(rng, kinds, `s6 ${key}`), s = SUPPLY[kind], days = rc(rng, [88, 89, 90, 91, 92]);
    return { kind, unit: s.unit, U: step(rng, ...s.use), r: step(rng, ...s.rate), d: s.day.length ? step(rng, ...s.day) : 0, days };
};
export const BILLS = {
    Easy: [
        function meter(rng) {
            const s = usage(rng, 'meter', ['electricity', 'gas', 'water']), a = ri(rng, 1200, 48000);
            return { clue: `A ${s.kind === 'electricity' ? 'power' : s.kind} meter reads ${n(a)} ${s.unit} at the start of a bill and ${n(a + s.U)} ${s.unit} at the end. How much was used?`, ...amount(s.U, ` ${s.unit}`), worked: `$${a + s.U} - ${a} = ${s.U}$` };
        },
        function useCharge(rng) {
            const s = usage(rng, 'use charge'), v = cents(s.U * s.r / 100);
            return { clue: `A home uses ${n(s.U)} ${s.unit} of ${s.kind} at ${n(s.r)} cents per ${s.unit}. Find the usage charge in dollars.`, ...cashAnswer(v), worked: `$${s.U} \\times ${s.r} = ${cents(s.U * s.r)}$ cents, which is $${cashTex(v)}$` };
        },
        function supplyCharge(rng) {
            const s = usage(rng, 'supply charge'), v = cents(s.days * s.d / 100);
            return { clue: `The ${s.kind} supply charge is ${n(s.d)} cents a day. Find the charge for ${n(s.days)} days, in dollars.`, ...cashAnswer(v), worked: `$${s.days} \\times ${s.d} = ${s.days * s.d}$ cents, which is $${cashTex(v)}$` };
        },
        function waterUse(rng) {
            const s = usage(rng, 'water use', ['water']), v = cents(s.U * s.r);
            return { clue: `Water costs ${cash(s.r)} a kilolitre. Find the cost of ${n(s.U)} kL.`, ...cashAnswer(v), worked: `$${s.U} \\times ${s.r} = ${cashTex(v)}$` };
        },
        function average(rng) {
            const d = rc(rng, [30, 60, 90]), a = ri(rng, 9, 28), who = rc(rng, ['family', 'home', 'household', 'share house']);
            return { clue: `A ${who} uses ${n(a * d)} kWh of electricity in ${n(d)} days. Find the average use for each day.`, ...amount(a, ' kWh'), worked: `$${a * d} \\div ${d} = ${a}$` };
        },
        function addUp(rng) {
            const w = step(rng, 60, 180, 0.5), s = step(rng, 25, 60, 0.5), g = step(rng, 90, 190, 0.5), v = cents(w + s + g);
            return { clue: 'The table shows the parts of a water bill. Find the total.', ...cashAnswer(v), worked: `$${w} + ${s} + ${g} = ${cashTex(v)}$`, diagram: table(['Charge', 'Amount ($)'], [['Water usage', w], ['Water service', s], ['Sewerage service', g]]) };
        },
    ],
    Medium: [
        function wholeBill(rng) {
            const s = usage(rng, 'whole bill'), a = cents(s.U * s.r / 100), b = cents(s.days * s.d / 100);
            return { clue: `The table shows the charges on ${s.kind === 'electricity' ? 'an electricity' : 'a gas'} bill for ${n(s.days)} days. Find the total before GST.`, ...cashAnswer(cents(a + b)), worked: `Usage is $${s.U} \\times ${round(s.r / 100, 3)} = ${a}$. Supply is $${s.days} \\times ${s.d / 100} = ${b}$. The total is $${cashTex(cents(a + b))}$`, diagram: table(['Charge', 'Amount', 'Rate (cents)'], [[`Usage (${s.unit})`, s.U, s.r], ['Supply (days)', s.days, s.d]]) };
        },
        function billGst(rng) {
            const s = usage(rng, 'bill gst'), a = cents(s.U * s.r / 100), b = cents(s.days * s.d / 100), v = 1.1 * cents(a + b);
            if (onEdge(v, 2)) return null;
            return { clue: `A bill has a usage charge of ${cash(a)} and a supply charge of ${cash(b)}. GST of ${n(10)}% is added. Find the total${near(v)}.`, ...cashAnswer(cents(v)), worked: `$${a} + ${b} = ${cents(a + b)}$. $1.1 \\times ${cents(a + b)} ${toCent(v)}$` };
        },
        function twoStep(rng) {
            const a = 1000 * ri(rng, 2, 4), U = a + step(rng, 500, 4500, 100), r = step(rng, 4, 5.5, 0.5), q = r - rc(rng, [0.5, 1, 1.5]), x = cents(a * r / 100), y = cents((U - a) * q / 100);
            return { clue: `Gas costs ${n(r)} cents per MJ for the first ${n(a)} MJ and ${n(q)} cents per MJ after that. Find the charge for ${n(U)} MJ, in dollars.`, ...cashAnswer(cents(x + y)), worked: `$${a} \\times ${round(r / 100, 3)} = ${x}$. $(${U} - ${a}) \\times ${round(q / 100, 3)} = ${y}$. The total is $${cashTex(cents(x + y))}$` };
        },
        function solar(rng) {
            const U = step(rng, 500, 1200, 20), r = ri(rng, 28, 40), S = step(rng, 200, 900, 20), f = ri(rng, 4, 8), a = cents(U * r / 100), b = cents(S * f / 100), v = cents(a - b);
            return { clue: `A home buys ${n(U)} kWh at ${n(r)} cents each and sells ${n(S)} kWh from its solar panels at ${n(f)} cents each. Find the amount to pay, before other charges.`, ...cashAnswer(v), worked: `The power bought costs $${U} \\times ${r / 100} = ${a}$. The power sold earns $${S} \\times ${f / 100} = ${b}$. $${a} - ${b} = ${cashTex(v)}$` };
        },
        function onTime(rng) {
            const T = step(rng, 260, 640, 5), p = rc(rng, [3, 5, 8, 10, 12]), v = cents(T * (1 - p / 100));
            return { clue: `${rc(rng, ['An electricity', 'A gas', 'A water', 'An internet'])} bill of ${cash(T)} has ${n(p)}% taken off if it is paid on time. How much is paid on time?`, ...cashAnswer(v), worked: `$${round(1 - p / 100, 2)} \\times ${cashTex(T)} = ${cashTex(v)}$` };
        },
        function appliance(rng) {
            const c = rcFresh(rng, [['heater', 1.5, 2.4], ['air conditioner', 2, 4], ['oven', 2, 3.2], ['clothes dryer', 1.8, 2.6], ['pool pump', 0.8, 1.5]], 's6 appliance'), k = step(rng, c[1], c[2], 0.1), h = ri(rng, 2, 8), days = rc(rng, [7, 30, 90]), r = step(rng, 28, 40, 1), E = round(k * h * days, 1), v = E * r / 100;
            if (onEdge(v, 2)) return null;
            return { clue: `${/^[aeiou]/.test(c[0]) ? 'An' : 'A'} ${c[0]} uses ${n(k)} kWh of electricity each hour. It runs for ${n(h)} hours a day at ${n(r)} cents per kWh. Find the cost for ${n(days)} days${near(v)}.`, ...cashAnswer(cents(v)), worked: `It uses $${k} \\times ${h} \\times ${days} = ${E}$ kWh. $${E} \\times ${r / 100} ${toCent(v)}$` };
        },
        function sheetBill(rng) {
            const s = usage(rng, 'sheet bill', ['electricity']), v = cents(s.U * s.r / 100 + s.days * s.d / 100);
            return { clue: 'Cell B5 of this spreadsheet holds the formula =B1*B2+B3*B4. What value does B5 show?', ...cashAnswer(v), worked: `$${s.U} \\times ${s.r / 100} + ${s.days} \\times ${s.d / 100} = ${v}$`, diagram: sheet(null, [['Usage (kWh)', s.U], ['Rate ($ per kWh)', s.r / 100], ['Days', s.days], ['Supply ($ per day)', s.d / 100], ['Total ($)', '?']]) };
        },
    ],
    Hard: [
        function backToUse(rng) {
            const s = usage(rng, 'back to use'), b = cents(s.days * s.d / 100), T = cents(s.U * s.r / 100 + b);
            return { clue: `${s.kind === 'gas' ? 'A gas' : 'An electricity'} bill for ${n(s.days)} days is ${cash(T)}. The supply charge is ${n(s.d)} cents a day and the rate is ${n(s.r)} cents per ${s.unit}. How many ${s.unit} were used?`, ...amount(s.U, ` ${s.unit}`), worked: `Supply is $${s.days} \\times ${s.d / 100} = ${b}$\nUsage is $${T} - ${b} = ${cents(T - b)}$\n$${cents(T - b)} \\div ${round(s.r / 100, 3)} = ${s.U}$` };
        },
        function suppliers(rng) {
            const U = step(rng, 500, 1600, 100), d = 90, a = [step(rng, 28, 34, 1), step(rng, 110, 140, 5)], b = [a[0] + ri(rng, 1, 5), a[1] - 5 * ri(rng, 4, 10)], A = cents((U * a[0] + d * a[1]) / 100), B = cents((U * b[0] + d * b[1]) / 100);
            if (Math.abs(A - B) < 1) return null;
            return { clue: `The table shows the rates of two electricity companies. Which is cheaper for ${n(U)} kWh over ${n(d)} days, and by how much?`, ...say(`Company ${A < B ? 'A' : 'B'}, by ${cash(cents(Math.abs(A - B)))}`), worked: `Company A costs $${U} \\times ${a[0] / 100} + ${d} \\times ${a[1] / 100} = ${A}$\nCompany B costs $${U} \\times ${b[0] / 100} + ${d} \\times ${b[1] / 100} = ${B}$\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${cents(Math.abs(A - B))}$`, diagram: table(['Company', 'Cents per kWh', 'Cents per day'], [['A', ...a], ['B', ...b]]) };
        },
        function target(rng) {
            const s = usage(rng, 'target', ['electricity']), b = cents(s.days * s.d / 100), cut = 50 * ri(rng, 1, 4), T = cents((s.U - cut) * s.r / 100 + b);
            if (s.U - cut < 200) return null;
            return { clue: `A family used ${n(s.U)} kWh last quarter. Next quarter it wants the bill to be ${cash(T)}, with ${n(s.days)} days of supply at ${n(s.d)} cents and power at ${n(s.r)} cents per kWh. By how much must its use fall?`, ...amount(cut, ' kWh'), worked: `Supply is $${s.days} \\times ${s.d / 100} = ${b}$, which leaves $${T} - ${b} = ${cents(T - b)}$\n$${cents(T - b)} \\div ${s.r / 100} = ${s.U - cut}$ kWh\n$${s.U} - ${s.U - cut} = ${cut}$` };
        },
        function fullGas(rng) {
            const a = 1000 * ri(rng, 2, 4), U = a + step(rng, 500, 4500, 500), r = 5, q = rc(rng, [3, 4]), days = 90, d = step(rng, 60, 95, 5), x = cents(a * r / 100 + (U - a) * q / 100), y = cents(days * d / 100), v = 1.1 * (x + y);
            if (onEdge(v, 2)) return null;
            return { clue: `Gas costs ${n(r)} cents per MJ for the first ${n(a)} MJ and ${n(q)} cents after that, plus ${n(d)} cents a day. Find the bill for ${n(U)} MJ over ${n(days)} days, with ${n(10)}% GST added${near(v)}.`, ...cashAnswer(cents(v)), worked: `Usage is $${a} \\times ${r / 100} + ${U - a} \\times ${q / 100} = ${x}$\nSupply is $${days} \\times ${d / 100} = ${y}$\n$1.1 \\times (${x} + ${y}) ${toCent(v)}$` };
        },
        function percentRise(rng) {
            const b = step(rng, 200, 600, 20), p = rc(rng, [5, 10, 15, 20, 25, 30]), U = step(rng, 600, 1200, 100), T = cents(b * (1 + p / 100));
            return { clue: `Last winter a bill was ${cash(b)} for ${n(U)} kWh. This winter the use is the same, but the bill is ${cash(T)}. By what percentage has it risen, and by how much would four such bills rise?`, answer: `${p}%, ${cents(4 * (T - b))}`, answerDisplay: `$${p}$%, and ${cash(cents(4 * (T - b)))}`, worked: `The rise is $${T} - ${b} = ${cents(T - b)}$\n$\\frac{${cents(T - b)}}{${b}} \\times 100 = ${p}$\n$4 \\times ${cents(T - b)} = ${cashTex(cents(4 * (T - b)))}$` };
        },
        function lights(rng) {
            const k = ri(rng, 8, 20), h = ri(rng, 4, 6), r = step(rng, 28, 40, 1), a = 0.05, b = 0.01, E = round((a - b) * k * h * 365, 2), v = E * r / 100;
            if (onEdge(v, 2)) return null;
            return { clue: `A home swaps ${n(k)} old lights that use ${n(a)} kWh an hour for LED lights that use ${n(b)} kWh an hour. Each is on for ${n(h)} hours a day. At ${n(r)} cents per kWh, find the saving in ${n(365)} days${near(v)}.`, ...cashAnswer(cents(v)), worked: `Each hour saves $${k} \\times (${a} - ${b}) = ${round(k * (a - b), 2)}$ kWh\n$${round(k * (a - b), 2)} \\times ${h} \\times 365 = ${E}$ kWh\n$${E} \\times ${r / 100} ${toCent(v)}$` };
        },
        function wrongBill(rng) {
            const s = usage(rng, 'wrong bill', ['electricity']), a = ri(rng, 12000, 48000), right = cents(s.U * s.r / 100), wrongU = s.U + 100 * ri(rng, 1, 4), charged = cents(wrongU * s.r / 100);
            return { clue: `A power meter went from ${n(a)} kWh to ${n(a + s.U)} kWh. At ${n(s.r)} cents per kWh, the bill shows a usage charge of ${cash(charged)}. By how much has the home been overcharged?`, ...cashAnswer(cents(charged - right)), worked: `The use was $${a + s.U} - ${a} = ${s.U}$ kWh\nThe charge should be $${s.U} \\times ${s.r / 100} = ${right}$\n$${charged} - ${right} = ${cashTex(cents(charged - right))}$` };
        },
    ],
};

// ── Budgets and savings ─────────────────────────────────────────────────────────
const FIXED = ['Rent', 'Car registration', 'A loan repayment', 'Home insurance'];
const CHANGING = ['Eating out', 'Movie tickets', 'New clothes', 'Weekend trips'];
const SPLIT = [['Rent', 25, 40], ['Food', 12, 20], ['Transport', 6, 12], ['Bills', 6, 12], ['Fun', 5, 12]];
/** A weekly budget: income, and five expenses that come to less than it. */
function budget(rng) {
    const I = step(rng, 900, 1600, 50), items = SPLIT.map(([name, lo, hi]) => [name, 5 * Math.round(I * ri(rng, lo, hi) / 500)]), spent = items.reduce((t, [, v]) => t + v, 0);
    return spent < I ? { I, items, spent, left: I - spent } : null;
}
export const BUDGETS = {
    Easy: [
        function leftOver(rng) {
            const b = budget(rng);
            return b && { clue: `${pickName(rng)} earns ${cash(b.I)} a week and spends ${cash(b.spent)}. How much can be saved each week?`, ...cashAnswer(b.left), worked: `$${b.I} - ${b.spent} = ${cashTex(b.left)}$` };
        },
        function addSpending(rng) {
            const b = budget(rng);
            return b && { clue: 'The table shows a weekly budget. Find the total of the expenses.', ...cashAnswer(b.spent), worked: `$${b.items.map(i => i[1]).join(' + ')} = ${cashTex(b.spent)}$`, diagram: table(['Expense', 'Amount ($)'], b.items) };
        },
        function fixedOrNot(rng) {
            const fixed = rng() < 0.5, right = rcFresh(rng, fixed ? FIXED : CHANGING, `s6 ${fixed ? 'fixed' : 'changing'}`), others = shuffled(rng, fixed ? CHANGING : FIXED).slice(0, 3);
            return { ...mcq(rng, fixed ? 'Which of these is a fixed expense?' : 'Which of these is easiest to cut from a budget?', [right, ...others]), worked: fixed ? 'A fixed expense is the same amount each time and has to be paid' : 'The others are fixed expenses that have to be paid' };
        },
        function howLong(rng) {
            const w = step(rng, 25, 180, 5), k = ri(rng, 8, 40), what = rcFresh(rng, ['a holiday', 'a surfboard', 'a phone', 'driving lessons', 'a concert trip', 'a computer'], 's6 how long');
            return { clue: `${pickName(rng)} saves ${cash(w)} a week for ${what} that costs ${cash(w * k)}. How many weeks will it take?`, ...amount(k, ' weeks'), worked: `$${w * k} \\div ${w} = ${k}$` };
        },
        function emergency(rng) {
            const m = step(rng, 1800, 4800, 50), k = ri(rng, 3, 6);
            return { clue: `An emergency fund should cover ${n(k)} months of living costs. Find the target when living costs are ${cash(m)} a month.`, ...cashAnswer(k * m), worked: `$${k} \\times ${m} = ${cashTex(k * m)}$` };
        },
        function toYear(rng) {
            const [p, k] = rc(rng, [['week', 52], ['fortnight', 26], ['month', 12]]), v = step(rng, 20, 420, 5), what = rcFresh(rng, ['groceries', 'phone and internet', 'public transport', 'streaming and games', 'health insurance'], 's6 to year');
            return { clue: `A budget sets aside ${cash(v)} a ${p} for ${what}. How much is this in a year?`, ...cashAnswer(v * k), worked: `$${v} \\times ${k} = ${cashTex(v * k)}$` };
        },
    ],
    Medium: [
        function missingItem(rng) {
            const b = budget(rng), i = ri(rng, 0, 4);
            return b && { clue: `In this weekly budget, the income is ${cash(b.I)} and ${cash(b.left)} is saved. Find the missing amount.`, ...cashAnswer(b.items[i][1]), worked: `The expenses are $${b.I} - ${b.left} = ${b.spent}$. $${b.spent} - (${b.items.filter((_, j) => j !== i).map(x => x[1]).join(' + ')}) = ${cashTex(b.items[i][1])}$`, diagram: table(['Expense', 'Amount ($)'], b.items.map(([name, v], j) => [name, j === i ? '?' : v])) };
        },
        function share(rng) {
            const I = step(rng, 800, 2000, 100), p = rc(rng, [15, 20, 25, 30, 35, 40]), what = rcFresh(rng, ['rent', 'food', 'transport', 'savings', 'a car loan'], 's6 share');
            return { clue: `A person who earns ${cash(I)} a week puts ${cash(I * p / 100)} towards ${what}. What percentage of the income is this?`, ...amount(p, '%'), worked: `$\\frac{${I * p / 100}}{${I}} \\times 100 = ${p}$` };
        },
        function perWeek(rng) {
            const r = 52 * step(rng, 6, 14, 1), q = 13 * step(rng, 18, 40, 2), m = step(rng, 15, 80, 5), v = r / 52 + q / 13 + m;
            return { clue: `Bills come in at different times: registration of ${cash(r)} a year, electricity of ${cash(q)} every ${n(13)} weeks and transport of ${cash(m)} a week. How much should be set aside each week?`, ...cashAnswer(v), worked: `$${r} \\div 52 = ${r / 52}$. $${q} \\div 13 = ${q / 13}$. $${r / 52} + ${q / 13} + ${m} = ${cashTex(v)}$` };
        },
        function fundRange(rng) {
            const w = step(rng, 480, 1100, 20), y = 52 * w;
            return { clue: `Experts suggest an emergency fund of ${n(3)} to ${n(6)} months of living costs. Living costs are ${cash(w)} a week. Find the smallest fund they suggest, using ${n(52)} weeks in a year.`, ...cashAnswer(y / 4), worked: `One year costs $52 \\times ${w} = ${y}$. Three months is a quarter of a year: $${y} \\div 4 = ${cashTex(y / 4)}$` };
        },
        function headStart(rng) {
            const s = step(rng, 200, 1500, 50), w = step(rng, 40, 160, 10), k = ri(rng, 9, 30), T = s + w * k;
            return { clue: `${pickName(rng)} has ${cash(s)} and saves ${cash(w)} a week. How many weeks will it take to reach ${cash(T)}?`, ...amount(k, ' weeks'), worked: `The amount still needed is $${T} - ${s} = ${T - s}$. $${T - s} \\div ${w} = ${k}$` };
        },
        function sheetBudget(rng) {
            const b = budget(rng);
            return b && { clue: 'Cell B5 of this spreadsheet holds the formula =B1-SUM(B2:B4). What value does B5 show?', ...cashAnswer(b.I - b.items[0][1] - b.items[1][1] - b.items[2][1]), worked: `$${b.I} - (${b.items.slice(0, 3).map(x => x[1]).join(' + ')}) = ${b.I - b.items[0][1] - b.items[1][1] - b.items[2][1]}$`, diagram: sheet(null, [['Income ($)', b.I], ...b.items.slice(0, 3).map(([name, v]) => [`${name} ($)`, v]), ['Left ($)', '?']]) };
        },
        function sectorBudget(rng) {
            const I = step(rng, 800, 1800, 100), p = rc(rng, [[35, 20, 15, 10, 20], [30, 25, 15, 10, 20], [40, 15, 15, 10, 20], [30, 20, 10, 15, 25]]), names = ['Rent', 'Food', 'Transport', 'Bills', 'Other'], [i, j] = rc(rng, [[0, 1], [0, 2], [1, 3], [4, 3]]);
            return { clue: `The sector graph shows how ${cash(I)} is spent each week. How much more goes to "${names[i]}" than to "${names[j]}"?`, ...cashAnswer(I * (p[i] - p[j]) / 100), worked: `The difference is $${p[i]} - ${p[j]} = ${p[i] - p[j]}$ per cent. $${round((p[i] - p[j]) / 100, 2)} \\times ${I} = ${cashTex(I * (p[i] - p[j]) / 100)}$`, diagram: { type: 'sector-graph', essential: true, parts: names.map((name, k) => ({ name, share: p[k], s: `${p[k]}%` })) } };
        },
    ],
    Hard: [
        function mend(rng) {
            const I = step(rng, 900, 1500, 50), over = 5 * ri(rng, 4, 18), save = 10 * ri(rng, 2, 8), E = over + save + 5 * ri(rng, 4, 20), p = 100 * (over + save) / E;
            if (!Number.isInteger(p)) return null;
            return { clue: `${pickName(rng)} earns ${cash(I)} a week but spends ${cash(I + over)}, including ${cash(E)} on entertainment. By what percentage must the entertainment spending fall so that ${cash(save)} a week is saved?`, ...amount(p, '%'), worked: `The spending has to fall by $${over} + ${save} = ${over + save}$\n$\\frac{${over + save}}{${E}} \\times 100 = ${p}$` };
        },
        function yearBudget(rng) {
            const w = step(rng, 950, 1600, 10), rent = step(rng, 320, 520, 10), food = step(rng, 120, 220, 10), q = step(rng, 280, 460, 20), car = step(rng, 1200, 2400, 100), v = 52 * (w - rent - food) - 4 * q - car;
            if (v < 500) return null;
            return { clue: `The table shows a person's income and expenses. How much is left at the end of the year?`, ...cashAnswer(v), worked: `The weekly items leave $52 \\times (${w} - ${rent} - ${food}) = ${52 * (w - rent - food)}$\nThe others cost $4 \\times ${q} + ${car} = ${4 * q + car}$\n$${52 * (w - rent - food)} - ${4 * q + car} = ${cashTex(v)}$`, diagram: table(['Item', 'Amount ($)', 'How often'], [['Income', w, 'weekly'], ['Rent', rent, 'weekly'], ['Food', food, 'weekly'], ['Power', q, 'quarterly'], ['Car', car, 'yearly']]) };
        },
        function rule503020(rng) {
            const I = step(rng, 900, 1800, 50), needs = Math.round(I * rc(rng, [0.55, 0.6, 0.65]) / 5) * 5, d = needs - I / 2;
            if (d <= 0) return null;
            return { clue: `One guide is to spend ${n(50)}% of income on needs, ${n(30)}% on wants and save ${n(20)}%. ${pickName(rng)} earns ${cash(I)} a week, spends ${cash(needs)} on needs and still saves ${n(20)}%. How much less than the guide is left for wants?`, ...cashAnswer(d), worked: `The guide allows $0.3 \\times ${I} = ${cents(0.3 * I)}$ for wants\nWhat is left is $${I} - ${needs} - 0.2 \\times ${I} = ${cents(I - needs - 0.2 * I)}$\n$${cents(0.3 * I)} - ${cents(I - needs - 0.2 * I)} = ${cashTex(cents(d))}$` };
        },
        function fundTime(rng) {
            const m = step(rng, 1800, 3600, 100), k = ri(rng, 3, 6), s = 100 * ri(rng, 5, 20), w = step(rng, 60, 180, 10), need = k * m - s, q = need / w, v = Math.ceil(q);
            if (Number.isInteger(q)) return null;
            return { clue: `${pickName(rng)} wants an emergency fund of ${n(k)} months of living costs, at ${cash(m)} a month. With ${cash(s)} saved already and ${cash(w)} more each week, how many weeks will it take?`, ...amount(v, ' weeks'), worked: `The target is $${k} \\times ${m} = ${k * m}$\nThe amount still needed is $${k * m} - ${s} = ${need}$\n$${need} \\div ${w} ${eq(q, round(q, 2))} ${round(q, 2)}$, so ${n(v)} weeks` };
        },
        function smallHabit(rng) {
            const c = step(rng, 4.5, 7, 0.5), home = step(rng, 0.5, 1.5, 0.25), k = ri(rng, 4, 7), wks = rc(rng, [48, 50, 52]), v = cents((c - home) * k * wks);
            return { clue: `${pickName(rng)} buys ${n(k)} coffees a week at ${cash(c)} each. Made at home, each would cost ${cash(home)}. How much would this save in ${n(wks)} weeks?`, ...cashAnswer(v), worked: `Each coffee saves $${c} - ${home} = ${cents(c - home)}$\nEach week saves $${k} \\times ${cents(c - home)} = ${cents(k * (c - home))}$\n$${wks} \\times ${cents(k * (c - home))} = ${cashTex(v)}$` };
        },
        function extraHours(rng) {
            const r = ri(rng, 24, 40), h = ri(rng, 2, 6), wks = rc(rng, [10, 12, 15, 20]), now = step(rng, 40, 120, 10), T = wks * (now + h * r);
            return { clue: `${pickName(rng)} needs ${cash(T)} in ${n(wks)} weeks and can save ${cash(now)} a week now. Extra work pays ${cash(r)} an hour after tax. How many extra hours a week are needed?`, ...amount(h, ' hours'), worked: `The saving needed is $${T} \\div ${wks} = ${now + h * r}$ a week\nThe extra is $${now + h * r} - ${now} = ${h * r}$\n$${h * r} \\div ${r} = ${h}$` };
        },
    ],
};
