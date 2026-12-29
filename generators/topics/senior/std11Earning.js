// generators/topics/senior/std11Earning.js — Year 11 Standard, Earning money (MST-11-03): pay and
// penalty rates, commission and piecework, leave loading, tax tables, and refunds. The tax rates are
// this year's, from core/taxRates.js, and their table prints with every question that needs it.
//   Easy   — one rate, one step
//   Medium — two kinds of pay added, a tax table read, the Medicare levy
//   Hard   — compare two offers, work backwards, a pay slip to a refund

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { cash, cashAnswer, cashTex, amount, eq, n, onEdge, say, sheet, step, table } from '../../shared/senior.js';
import { MEDICARE_RATE, TAX_BRACKETS, TAX_ROWS, TAX_YEAR } from '../../../core/taxRates.js';
import { residentTax } from '../../exam/finance.js';

const cents = (v) => round(v, 2);
const CENT = ', to the nearest cent';
/** "= $x" or "≈ $x" for an amount rounded to the cent. */
const toCent = (v) => `${eq(v, cents(v))} ${cashTex(cents(v))}`;
/** Tells the student to round only when the amount does not come out to the cent. */
const near = (v) => (Math.abs(v - cents(v)) < 1e-9 ? '' : CENT);
const edge = (v) => onEdge(v, 2);

// ── Salaries, wages and penalty rates ───────────────────────────────────────────
const PERIODS = [['week', 52], ['fortnight', 26], ['month', 12]];
const JOBS = [['a barista', 25, 32], ['a shop assistant', 24, 31], ['a cleaner', 26, 34], ['a lifeguard', 27, 35], ['a carpenter', 38, 52], ['a nurse', 38, 55], ['an electrician', 42, 60], ['a chef', 30, 42], ['a receptionist', 27, 36]];
const TIMES = { '1.5': 'time-and-a-half', '2': 'double time', '2.5': 'double-time-and-a-half' };
function worker(rng) {
    const [job, lo, hi] = rcFresh(rng, JOBS, 's6 jobs');
    return { who: pickName(rng), job, r: step(rng, lo, hi, 0.5) };
}
const PAY = {
    Easy: [
        function perPeriod(rng) {
            const [p, k] = rcFresh(rng, PERIODS, 's6 periods'), S = step(rng, 52000, 118000, 100), v = S / k;
            if (edge(v)) return null;
            return { clue: `${rc(rng, ['A teacher', 'An accountant', 'A paramedic', 'A designer', 'An engineer'])} earns a salary of ${cash(S)} a year. Find the pay for each ${p}${near(v)}.`, ...cashAnswer(cents(v)), worked: `$${cashTex(S)} \\div ${k} ${toCent(v)}$` };
        },
        function yearly(rng) {
            const [p, k] = rcFresh(rng, PERIODS, 's6 yearly'), w = { week: [950, 2200], fortnight: [1900, 4400], month: [4200, 9500] }[p], a = step(rng, ...w, 10);
            return { clue: `${pickName(rng)} is paid ${cash(a)} a ${p}. What is the yearly salary?`, ...cashAnswer(a * k), worked: `$${cashTex(a)} \\times ${k} = ${cashTex(a * k)}$` };
        },
        function wage(rng) {
            const w = worker(rng), h = ri(rng, 12, 38), v = cents(w.r * h);
            return { clue: `${w.who} works as ${w.job} for ${cash(w.r)} an hour. Find the pay for ${n(h)} hours.`, ...cashAnswer(v), worked: `$${cashTex(w.r)} \\times ${h} = ${cashTex(v)}$` };
        },
        function penalty(rng) {
            const w = worker(rng), [day, m] = rc(rng, [['on Saturday, paid at time-and-a-half', 1.5], ['on Sunday, paid at double time', 2], ['on a public holiday, paid at double-time-and-a-half', 2.5]]), h = ri(rng, 3, 9), v = cents(w.r * m * h);
            return { clue: `The normal rate for ${w.job} is ${cash(w.r)} an hour. Find the pay for ${n(h)} hours ${day}.`, ...cashAnswer(v), worked: `$${h} \\times ${m} \\times ${cashTex(w.r)} = ${cashTex(v)}$` };
        },
        function penaltyRate(rng) {
            const w = worker(rng), p = rc(rng, [25, 50, 75, 100, 125, 150]), v = w.r * (1 + p / 100);
            if (Math.abs(v - cents(v)) > 1e-9) return null;
            return { clue: `${rc(rng, ['Night', 'Weekend', 'Holiday'])} work carries a penalty of ${n(p)}% on top of the normal rate of ${cash(w.r)} an hour. Find the hourly rate with the penalty.`, ...cashAnswer(cents(v)), worked: `$${cashTex(w.r)} \\times ${1 + p / 100} = ${cashTex(cents(v))}$` };
        },
        function hoursFor(rng) {
            const w = worker(rng), h = ri(rng, 12, 38), v = cents(w.r * h);
            return { clue: `At ${cash(w.r)} an hour, ${w.who} earned ${cash(v)} last week. How many hours is that?`, ...amount(h, ' hours'), worked: `$${v} \\div ${w.r} = ${h}$` };
        },
    ],
    Medium: [
        function overtime(rng) {
            const w = worker(rng), h = rc(rng, [35, 36, 38]), o = ri(rng, 2, 8), m = rc(rng, [1.5, 2]), a = w.r * h, b = w.r * m * o, v = cents(a + b);
            return { clue: `${w.who} works ${n(h + o)} hours in a week. The first ${n(h)} are paid at ${cash(w.r)} an hour and the rest at ${TIMES[m]}. Find the week's pay.`, ...cashAnswer(v), worked: `$${h} \\times ${cashTex(w.r)} = ${cashTex(cents(a))}$. $${o} \\times ${m} \\times ${cashTex(w.r)} = ${cashTex(cents(b))}$. The total is $${cashTex(v)}$` };
        },
        function roster(rng) {
            const w = worker(rng), hs = [ri(rng, 10, 24), ri(rng, 3, 8), ri(rng, 3, 7)], ms = [1, 1.5, 2], v = cents(w.r * hs.reduce((t, h, i) => t + h * ms[i], 0)), eqv = hs.reduce((t, h, i) => t + h * ms[i], 0);
            return { clue: `The table shows ${w.who}'s hours as ${w.job}. The normal rate is ${cash(w.r)} an hour. Find the total pay.`, ...cashAnswer(v), worked: `In normal hours: $${hs[0]} + 1.5 \\times ${hs[1]} + 2 \\times ${hs[2]} = ${eqv}$. $${eqv} \\times ${cashTex(w.r)} = ${cashTex(v)}$`, diagram: table(['Days', 'Hours', 'Rate'], [['Mon to Fri', hs[0], 'normal'], ['Saturday', hs[1], '1.5 times'], ['Sunday', hs[2], '2 times']]) };
        },
        function convert(rng) {
            const m = step(rng, 4200, 9600, 20), [p, k] = rc(rng, [['week', 52], ['fortnight', 26]]), v = 12 * m / k;
            if (edge(v)) return null;
            return { clue: `A monthly pay of ${cash(m)} is changed to a pay every ${p}, with the same yearly total. Find the new pay${near(v)}.`, ...cashAnswer(cents(v)), worked: `The yearly pay is $12 \\times ${cashTex(m)} = ${cashTex(12 * m)}$. $${cashTex(12 * m)} \\div ${k} ${toCent(v)}$` };
        },
        function allowance(rng) {
            const w = worker(rng), h = ri(rng, 20, 38), a = step(rng, 1.5, 4.5, 0.25), k = ri(rng, 6, h - 6), v = cents(w.r * h + a * k), what = rc(rng, ['working outdoors', 'working at heights', 'using dangerous chemicals', 'working in the cold room', 'being in charge']);
            return { clue: `${w.who} earns ${cash(w.r)} an hour, plus an allowance of ${cash(a)} an hour for ${what}. Of ${n(h)} hours worked, ${n(k)} earned the allowance. Find the total pay.`, ...cashAnswer(v), worked: `$${h} \\times ${cashTex(w.r)} = ${cashTex(cents(w.r * h))}$. $${k} \\times ${cashTex(a)} = ${cashTex(cents(a * k))}$. The total is $${cashTex(v)}$` };
        },
        function shift(rng) {
            const w = worker(rng), s = ri(rng, 6, 10), len = ri(rng, 6, 9), brk = rc(rng, [30, 45, 60]), hrs = len - brk / 60, v = w.r * hrs, clockOf = (h) => `${n(h > 12 ? h - 12 : h)} ${h < 12 ? 'am' : 'pm'}`;
            if (edge(v)) return null;
            return { clue: `A shift runs from ${clockOf(s)} to ${clockOf(s + len)}, with an unpaid break of ${n(brk)} minutes. Find the pay at ${cash(w.r)} an hour${near(v)}.`, ...cashAnswer(cents(v)), worked: `The paid time is $${len} - ${brk / 60} = ${hrs}$ hours. $${hrs} \\times ${cashTex(w.r)} ${toCent(v)}$` };
        },
        function sheetPay(rng) {
            const w = worker(rng), h = ri(rng, 20, 38), o = ri(rng, 2, 8), v = cents(w.r * (h + 1.5 * o));
            return { clue: `Cell B4 of this spreadsheet holds the formula =B1*(B2+1.5*B3). What value does B4 show?`, ...cashAnswer(v), worked: `$${w.r} \\times (${h} + 1.5 \\times ${o}) = ${w.r} \\times ${h + 1.5 * o} = ${v}$`, diagram: sheet(null, [['Rate ($ per hour)', w.r], ['Normal hours', h], ['Overtime hours', o], ['Pay ($)', '?']]) };
        },
    ],
    Hard: [
        function overtimeHours(rng) {
            const w = worker(rng), h = rc(rng, [35, 36, 38]), o = ri(rng, 2, 9), a = cents(w.r * h), x = cents(1.5 * w.r), v = cents(a + o * x);
            return { clue: `${w.who} is paid ${cash(w.r)} an hour for the first ${n(h)} hours each week and time-and-a-half after that. Last week's pay was ${cash(v)}. How many hours were worked in total?`, ...amount(h + o, ' hours'), worked: `The first ${n(h)} hours pay $${h} \\times ${w.r} = ${a}$\nThe overtime is $(${v} - ${a}) \\div ${x} = ${o}$ hours\n$${h} + ${o} = ${h + o}$` };
        },
        function offers(rng) {
            const S = step(rng, 62000, 98000, 1000), h = rc(rng, [35, 38, 40]), r = step(rng, 28, 52, 0.5), B = cents(52 * h * r), d = cents(Math.abs(S - B));
            if (d < 200 || d > 9000) return null;
            return { clue: `Job A pays a salary of ${cash(S)} a year. Job B pays ${cash(r)} an hour for ${n(h)} hours a week, ${n(52)} weeks a year. Which pays more, and by how much a year?`, ...say(`Job ${S > B ? 'A' : 'B'}, by ${cash(d)}`), worked: `Job B pays $52 \\times ${h} \\times ${r} = ${cashTex(B)}$\n$${cashTex(Math.max(S, B))} - ${cashTex(Math.min(S, B))} = ${cashTex(d)}$` };
        },
        function normalRate(rng) {
            const w = worker(rng), a = ri(rng, 18, 34), s = 2 * ri(rng, 2, 4), u = ri(rng, 2, 6), t = a + 1.5 * s + 2 * u, v = cents(w.r * t);
            return { clue: `${w.who} works ${n(a)} hours at the normal rate, ${n(s)} hours at time-and-a-half and ${n(u)} hours at double time, and earns ${cash(v)}. Find the normal hourly rate.`, ...cashAnswer(w.r), worked: `In normal hours: $${a} + 1.5 \\times ${s} + 2 \\times ${u} = ${t}$\n$${v} \\div ${t} = ${w.r}$` };
        },
        function rise(rng) {
            const r = step(rng, 26, 48, 0.5), p = rc(rng, [2, 2.5, 3, 3.5, 4, 5]), h = rc(rng, [35, 38]), v = r * p / 100 * h * 52;
            if (edge(v)) return null;
            return { clue: `A wage of ${cash(r)} an hour rises by ${n(p)}%. For a ${n(h)}-hour week, how much more is earned in a year of ${n(52)} weeks${near(v)}?`, ...cashAnswer(cents(v)), worked: `One year's pay is $${r} \\times ${h} \\times 52 = ${cashTex(cents(r * h * 52))}$\n$${round(p / 100, 4)} \\times ${cashTex(cents(r * h * 52))} ${toCent(v)}$` };
        },
        function mistake(rng) {
            const w = worker(rng), h = rc(rng, [35, 38]), o = ri(rng, 3, 8), right = cents(w.r * h + 1.5 * w.r * o), wrong = cents(1.5 * w.r * (h + o));
            return { clue: `${w.who} worked ${n(h + o)} hours at a normal rate of ${cash(w.r)}. Overtime, after ${n(h)} hours, is paid at time-and-a-half. ${w.who} works out ${cash(wrong)}, using the overtime rate for every hour. By how much is this too high?`, ...cashAnswer(cents(wrong - right)), worked: `The correct pay is $${h} \\times ${w.r} + ${o} \\times 1.5 \\times ${w.r} = ${cashTex(right)}$\n$${cashTex(wrong)} - ${cashTex(right)} = ${cashTex(cents(wrong - right))}$` };
        },
        function sundayWorth(rng) {
            const w = worker(rng), h = ri(rng, 4, 8), x = ri(rng, 2, 9), m = rc(rng, [1.5, 2, 2.5]), sun = cents(h * m * w.r), extra = cents(x * w.r), t = h * m + x;
            return { clue: `${w.who} earns ${cash(w.r)} an hour on weekdays and ${TIMES[m]} on Sundays. How many weekday hours pay ${cash(extra)} more than ${n(h)} hours on a Sunday?`, ...amount(t, ' hours'), worked: `Sunday pays $${h} \\times ${m} \\times ${w.r} = ${sun}$\nThe weekday pay is $${sun} + ${extra} = ${cents(sun + extra)}$\n$${cents(sun + extra)} \\div ${w.r} = ${t}$` };
        },
    ],
};

// ── Commission, piecework and royalties ─────────────────────────────────────────
const SELLERS = [['a car dealer', 'cars', 40000, 180000], ['a jeweller', 'jewellery', 8000, 40000], ['a furniture store', 'furniture', 12000, 60000], ['a phone company', 'phones and plans', 10000, 50000], ['a travel agency', 'holidays', 20000, 90000]];
const PIECES = [['sewing shirts', 'shirt', 6, 14], ['delivering parcels', 'parcel', 3, 7], ['picking apples', 'bin', 38, 60], ['folding letters', 'box', 9, 20], ['fitting tyres', 'tyre', 8, 16], ['cleaning windows', 'window', 4, 9]];
const ROYALTIES = [['An author', 'a novel', 'copies', 18, 35], ['A songwriter', 'an album', 'copies', 12, 25], ['A photographer', 'a calendar', 'copies', 14, 28], ['An inventor', 'a kitchen tool', 'tools', 20, 60]];
const plural = (w) => (w === 'box' ? 'boxes' : `${w}s`);
/** Commission bands: p% of the first A, q% of the next B, then r% of the rest. */
const bands = (rng) => {
    const A = rc(rng, [10000, 20000, 50000]), p = rc(rng, [2, 3, 4]), q = p - rc(rng, [0.5, 1]);
    return { A, p, q, tableOf: table(['Sales', 'Commission'], [[`First $${String(A).replace(/000$/, ' 000')}`, `${p}%`], ['The rest', `${q}%`]]) };
};
const COMMISSION = {
    Easy: [
        function straight(rng) {
            const [who, what, lo, hi] = rcFresh(rng, SELLERS, 's6 sellers'), S = step(rng, lo, hi, 500), p = rc(rng, [1.5, 2, 2.5, 3, 4, 5]), v = cents(S * p / 100);
            return { clue: `A salesperson at ${who} earns ${n(p)}% commission. Find the commission on ${cash(S)} of ${what}.`, ...cashAnswer(v), worked: `$${round(p / 100, 4)} \\times ${cashTex(S)} = ${cashTex(v)}$` };
        },
        function piecework(rng) {
            const [job, thing, lo, hi] = rcFresh(rng, PIECES, 's6 pieces'), r = step(rng, lo, hi, 0.25), k = ri(rng, 18, 90), v = cents(r * k);
            return { clue: `${pickName(rng)} is paid ${cash(r)} for each ${thing} when ${job}. Find the pay for ${n(k)} ${plural(thing)}.`, ...cashAnswer(v), worked: `$${k} \\times ${cashTex(r)} = ${cashTex(v)}$` };
        },
        function royalty(rng) {
            const [who, what] = rcFresh(rng, ROYALTIES, 's6 royalties'), S = step(rng, 20000, 180000, 1000), p = rc(rng, [4, 5, 7.5, 8, 10, 12]), v = cents(S * p / 100);
            return { clue: `${who} is paid a royalty of ${n(p)}% of the sales of ${what}. Sales are ${cash(S)}. Find the royalty.`, ...cashAnswer(v), worked: `$${round(p / 100, 4)} \\times ${cashTex(S)} = ${cashTex(v)}$` };
        },
        function retainer(rng) {
            const [who, what, lo, hi] = rcFresh(rng, SELLERS, 's6 retainer'), R = step(rng, 400, 900, 50), S = step(rng, lo / 4, hi / 4, 500), p = rc(rng, [2, 3, 4, 5]), v = cents(R + S * p / 100);
            return { clue: `A salesperson at ${who} is paid ${cash(R)} a week plus ${n(p)}% of sales. Find the pay for a week with ${cash(S)} of ${what} sold.`, ...cashAnswer(v), worked: `$${R} + ${p / 100} \\times ${S} = ${R} + ${cents(S * p / 100)} = ${cashTex(v)}$` };
        },
        function pieceCount(rng) {
            const [job, thing, lo, hi] = rcFresh(rng, PIECES, 's6 piece count'), r = step(rng, lo, hi, 0.5), k = ri(rng, 18, 90), v = cents(r * k);
            return { clue: `At ${cash(r)} a ${thing}, how many ${plural(thing)} must be finished to earn ${cash(v)} from ${job}?`, ...amount(k), worked: `$${v} \\div ${r} = ${k}$` };
        },
        function commissionRate(rng) {
            const [who, , lo, hi] = rcFresh(rng, SELLERS, 's6 rate'), S = step(rng, lo, hi, 1000), p = rc(rng, [1.5, 2, 2.5, 3, 4, 5, 6]), v = S * p / 100;
            return { clue: `A commission of ${cash(v)} is paid on ${cash(S)} of sales at ${who}. What percentage is the commission?`, ...amount(p, '%'), worked: `$\\frac{${v}}{${S}} \\times 100 = ${p}$` };
        },
    ],
    Medium: [
        function twoBands(rng) {
            const b = bands(rng), S = b.A + step(rng, 5000, 90000, 1000), a = cents(b.A * b.p / 100), c = cents((S - b.A) * b.q / 100);
            return { clue: `The table shows how commission is paid. Find the commission on sales of ${cash(S)}.`, ...cashAnswer(cents(a + c)), worked: `$${b.p / 100} \\times ${b.A} = ${a}$. $${round(b.q / 100, 4)} \\times (${S} - ${b.A}) = ${c}$. The total is $${cashTex(cents(a + c))}$`, diagram: b.tableOf };
        },
        function above(rng) {
            const [who, , lo, hi] = rcFresh(rng, SELLERS, 's6 above'), R = step(rng, 500, 1100, 50), T = step(rng, 2000, 8000, 1000), S = T + step(rng, lo / 4, hi / 4, 500), p = rc(rng, [3, 4, 5, 6]), v = cents(R + (S - T) * p / 100);
            return { clue: `A salesperson at ${who} earns ${cash(R)} a week, plus ${n(p)}% of any sales above ${cash(T)}. Find the pay when sales are ${cash(S)}.`, ...cashAnswer(v), worked: `The sales above the target are $${S} - ${T} = ${S - T}$. $${R} + ${p / 100} \\times ${S - T} = ${cashTex(v)}$` };
        },
        function bonusPieces(rng) {
            const [job, thing, lo, hi] = rcFresh(rng, PIECES, 's6 bonus'), r = step(rng, lo, hi, 0.5), x = r + rc(rng, [0.5, 1, 1.5, 2]), T = 10 * ri(rng, 3, 6), k = T + ri(rng, 5, 30), v = cents(r * T + x * (k - T));
            return { clue: `${pickName(rng)} earns ${cash(r)} for each of the first ${n(T)} ${plural(thing)} and ${cash(x)} for each one after that. Find the pay for ${n(k)} ${plural(thing)} from ${job}.`, ...cashAnswer(v), worked: `$${T} \\times ${r} = ${cents(r * T)}$. $${k - T} \\times ${x} = ${cents(x * (k - T))}$. The total is $${cashTex(v)}$` };
        },
        function royaltyCopies(rng) {
            const [who, what, things, lo, hi] = rcFresh(rng, ROYALTIES, 's6 royalty copies'), price = ri(rng, lo, hi), k = step(rng, 1200, 9800, 100), p = rc(rng, [5, 8, 10, 12, 15]), v = cents(price * k * p / 100);
            return { clue: `${who} earns a royalty of ${n(p)}% on ${what} that sells for ${cash(price)}. Find the royalty when ${n(k)} ${things} are sold.`, ...cashAnswer(v), worked: `Sales are $${k} \\times ${price} = ${cashTex(k * price)}$. $${p / 100} \\times ${cashTex(k * price)} = ${cashTex(v)}$` };
        },
        function hourlyFromPieces(rng) {
            const [job, thing, lo, hi] = rcFresh(rng, PIECES, 's6 hourly pieces'), r = step(rng, lo, hi, 0.5), h = ri(rng, 4, 8), k = ri(rng, 14, 60), v = r * k / h;
            if (edge(v) || v < 24 || v > 90) return null;
            return { clue: `In ${n(h)} hours of ${job}, a worker finishes ${n(k)} ${plural(thing)} at ${cash(r)} each. What is this as an hourly rate${near(v)}?`, ...cashAnswer(cents(v)), worked: `$${k} \\times ${r} = ${cashTex(cents(r * k))}$. $${cents(r * k)} \\div ${h} ${toCent(v)}$` };
        },
        function soleTrader(rng) {
            const c = rcFresh(rng, [['A gardener', 'lawns', 45, 80], ['A dog walker', 'walks', 22, 35], ['A tutor', 'lessons', 50, 80], ['A mobile mechanic', 'services', 120, 220]], 's6 sole trader'), r = step(rng, c[2], c[3], 5), k = ri(rng, 9, 24), costs = [step(rng, 40, 120, 5), step(rng, 20, 90, 5)], v = r * k - costs[0] - costs[1];
            return { clue: `${c[0]} who works as a sole trader does ${n(k)} ${c[1]} in a week at ${cash(r)} each. Fuel costs ${cash(costs[0])} and supplies cost ${cash(costs[1])}. Find the income left after these costs.`, ...cashAnswer(v), worked: `$${k} \\times ${r} = ${k * r}$. $${k * r} - ${costs[0]} - ${costs[1]} = ${cashTex(v)}$` };
        },
    ],
    Hard: [
        function salesFor(rng) {
            const R = step(rng, 500, 900, 50), p = rc(rng, [2, 3, 4, 5]), S = step(rng, 6000, 30000, 500), v = cents(R + S * p / 100);
            return { clue: `A salesperson earns ${cash(R)} a week plus ${n(p)}% of sales. What sales are needed to earn ${cash(v)} in a week?`, ...cashAnswer(S), worked: `The commission is $${v} - ${R} = ${cents(v - R)}$\n$${cents(v - R)} \\div ${p / 100} = ${cashTex(S)}$` };
        },
        function backBands(rng) {
            const b = bands(rng), S = b.A + step(rng, 5000, 80000, 1000), a = cents(b.A * b.p / 100), v = cents(a + (S - b.A) * b.q / 100);
            return { clue: `The table shows how commission is paid. A commission of ${cash(v)} was earned. Find the sales.`, ...cashAnswer(S), worked: `The first part pays $${b.p / 100} \\times ${b.A} = ${a}$\nThe rest is $(${v} - ${a}) \\div ${round(b.q / 100, 4)} = ${S - b.A}$\n$${b.A} + ${S - b.A} = ${cashTex(S)}$`, diagram: b.tableOf };
        },
        function plans(rng) {
            const R = step(rng, 600, 1200, 50), p = rc(rng, [2, 3]), q = p + rc(rng, [2, 3, 4]), S = step(rng, 9000, 40000, 1000), a = cents(R + S * p / 100), b = cents(S * q / 100), d = cents(Math.abs(a - b));
            if (d < 20) return null;
            return { clue: `Plan A pays ${cash(R)} a week plus ${n(p)}% of sales. Plan B pays ${n(q)}% of sales only. Which plan pays more for sales of ${cash(S)}, and by how much?`, ...say(`Plan ${a > b ? 'A' : 'B'}, by ${cash(d)}`), worked: `Plan A pays $${R} + ${p / 100} \\times ${S} = ${cashTex(a)}$\nPlan B pays $${q / 100} \\times ${S} = ${cashTex(b)}$\n$${cashTex(Math.max(a, b))} - ${cashTex(Math.min(a, b))} = ${cashTex(d)}$` };
        },
        function breakEven(rng) {
            const p = rc(rng, [2, 3]), d = rc(rng, [2, 3, 4, 5]), q = p + d, S = step(rng, 8000, 40000, 1000), R = S * d / 100;
            if (!Number.isInteger(R) || R > 1500 || R < 300) return null;
            return { clue: `One job pays ${cash(R)} a week plus ${n(p)}% of sales. Another pays ${n(q)}% of sales only. For what weekly sales do they pay the same?`, ...cashAnswer(S), worked: `The second job pays an extra $${q}\\% - ${p}\\%$, which has to make up $${cashTex(R)}$\n$${R} \\div ${d / 100} = ${cashTex(S)}$` };
        },
        function threeBands(rng) {
            const A = rc(rng, [20000, 50000]), B = rc(rng, [30000, 50000]), [p, q, r] = rc(rng, [[4, 3, 2], [5, 3, 1], [3, 2, 1], [6, 4, 2]]), S = A + B + step(rng, 10000, 90000, 5000), x = [A * p / 100, B * q / 100, (S - A - B) * r / 100], sp = (v) => String(v).replace(/000$/, ' 000');
            return { clue: `An agent's commission is paid on a sliding scale. Find the commission on sales of ${cash(S)}.`, ...cashAnswer(x[0] + x[1] + x[2]), worked: `The bands pay $${p / 100} \\times ${A} = ${x[0]}$ and $${q / 100} \\times ${B} = ${x[1]}$\nThe rest pays $${r / 100} \\times ${S - A - B} = ${x[2]}$\nThe total is $${cashTex(x[0] + x[1] + x[2])}$`, diagram: table(['Sales', 'Commission'], [[`First $${sp(A)}`, `${p}%`], [`Next $${sp(B)}`, `${q}%`], ['The rest', `${r}%`]]) };
        },
        function pieceOrHour(rng) {
            const [job, thing, lo, hi] = rcFresh(rng, PIECES, 's6 piece or hour'), r = step(rng, lo, hi, 0.5), h = ri(rng, 5, 8), w = step(rng, 28, 40, 0.5), need = w * h / r, k = Math.ceil(need);
            if (Number.isInteger(need) || k < 6 || k > 120) return null;
            return { clue: `A worker can be paid ${cash(w)} an hour for ${n(h)} hours, or ${cash(r)} for each ${thing} from ${job}. What is the smallest number of ${plural(thing)} that pays more than the hourly rate?`, ...amount(k), worked: `The hours pay $${h} \\times ${w} = ${cashTex(cents(w * h))}$\n$${cents(w * h)} \\div ${r} ${eq(need, round(need, 2))} ${round(need, 2)}$, so ${n(k)} are needed` };
        },
    ],
};

// ── Leave loading ───────────────────────────────────────────────────────────────
const LOAD = 0.175;
const LOADING = {
    Easy: [
        function loadingOnly(rng) {
            const P = step(rng, 2800, 7600, 80);
            return { clue: `${pickName(rng)}'s normal pay for ${n(4)} weeks of leave is ${cash(P)}. Find the leave loading of ${n(17.5)}%.`, ...cashAnswer(cents(LOAD * P)), worked: `$0.175 \\times ${cashTex(P)} = ${cashTex(cents(LOAD * P))}$` };
        },
        function normalPay(rng) {
            const w = step(rng, 840, 1960, 10), k = ri(rng, 2, 4);
            return { clue: `Leave loading is worked out on ${n(k)} weeks of normal pay. ${pickName(rng)} earns ${cash(w)} a week. What amount is the loading a percentage of?`, ...cashAnswer(w * k), worked: `$${k} \\times ${cashTex(w)} = ${cashTex(w * k)}$` };
        },
        function totalLeave(rng) {
            const P = step(rng, 2800, 7600, 40), L = cents(LOAD * P);
            return { clue: `The normal pay for a holiday is ${cash(P)}, and the leave loading is ${cash(L)}. Find the total holiday pay.`, ...cashAnswer(cents(P + L)), worked: `$${cashTex(P)} + ${cashTex(L)} = ${cashTex(cents(P + L))}$` };
        },
        function oneStep(rng) {
            const P = step(rng, 1600, 7600, 80), v = cents(1.175 * P);
            return { clue: `Holiday pay is normal pay plus ${n(17.5)}% loading. Find the holiday pay when normal pay is ${cash(P)}.`, ...cashAnswer(v), worked: `$1.175 \\times ${cashTex(P)} = ${cashTex(v)}$` };
        },
        function otherRate(rng) {
            const p = rc(rng, [10, 15, 20, 25]), P = step(rng, 2000, 6000, 100), v = cents(p * P / 100);
            return { clue: `A company pays leave loading of ${n(p)}%. Find the loading on ${cash(P)} of normal pay.`, ...cashAnswer(v), worked: `$${p / 100} \\times ${cashTex(P)} = ${cashTex(v)}$` };
        },
        function meaning(rng) {
            const w = step(rng, 900, 1900, 20);
            return { ...mcq(rng, `${pickName(rng)} earns ${cash(w)} a week and gets ${n(17.5)}% leave loading for ${n(4)} weeks of leave. Which calculation gives the loading only?`, [`$0.175 \\times 4 \\times ${w}$`, `$1.175 \\times 4 \\times ${w}$`, `$0.175 \\times 52 \\times ${w}$`, `$17.5 \\times 4 \\times ${w}$`]), worked: `The loading is $17.5\\%$ of ${n(4)} weeks' pay: $0.175 \\times 4 \\times ${w} = ${cashTex(cents(0.7 * w))}$` };
        },
    ],
    Medium: [
        function fromWeekly(rng) {
            const w = step(rng, 840, 1960, 20), v = cents(LOAD * 4 * w);
            return { clue: `${pickName(rng)} earns ${cash(w)} a week. Find the ${n(17.5)}% leave loading for ${n(4)} weeks of leave.`, ...cashAnswer(v), worked: `The normal pay is $4 \\times ${w} = ${4 * w}$. $0.175 \\times ${4 * w} = ${cashTex(v)}$` };
        },
        function fromHourly(rng) {
            const w = worker(rng), h = rc(rng, [35, 38, 40]), k = ri(rng, 2, 4), P = cents(w.r * h * k), v = P * LOAD;
            if (edge(v)) return null;
            return { clue: `${w.who} works ${n(h)} hours a week at ${cash(w.r)} an hour. Find the ${n(17.5)}% leave loading for ${n(k)} weeks of leave${near(v)}.`, ...cashAnswer(cents(v)), worked: `The normal pay is $${k} \\times ${h} \\times ${w.r} = ${P}$. $0.175 \\times ${P} ${toCent(v)}$` };
        },
        function holidayTotal(rng) {
            const w = step(rng, 840, 1960, 20), k = ri(rng, 2, 4), v = cents(1.175 * k * w);
            return { clue: `Find the total pay for ${n(k)} weeks of leave, with ${n(17.5)}% loading, for someone who earns ${cash(w)} a week.`, ...cashAnswer(v), worked: `The normal pay is $${k} \\times ${w} = ${k * w}$. $1.175 \\times ${k * w} = ${cashTex(v)}$` };
        },
        function fromSalary(rng) {
            const w = step(rng, 1000, 2400, 20), S = 52 * w, v = cents(LOAD * 4 * w);
            return { clue: `${rc(rng, ['A librarian', 'An analyst', 'A technician', 'A manager'])} has a salary of ${cash(S)}. Find the ${n(17.5)}% loading on ${n(4)} weeks of leave. Use ${n(52)} weeks in a year.`, ...cashAnswer(v), worked: `The normal pay for 4 weeks is $${S} \\div 52 \\times 4 = ${4 * w}$. $0.175 \\times ${4 * w} = ${cashTex(v)}$` };
        },
        function overtimeLeft(rng) {
            const w = worker(rng), h = rc(rng, [35, 38]), o = ri(rng, 3, 8), P = cents(4 * h * w.r), v = P * LOAD;
            if (edge(v)) return null;
            return { clue: `${w.who} usually works ${n(h)} normal hours and ${n(o)} overtime hours a week. Leave loading of ${n(17.5)}% is paid on normal hours only, at ${cash(w.r)} an hour. Find the loading for ${n(4)} weeks${near(v)}.`, ...cashAnswer(cents(v)), worked: `Leave out the overtime: $4 \\times ${h} \\times ${w.r} = ${P}$. $0.175 \\times ${P} ${toCent(v)}$` };
        },
        function sheetLoading(rng) {
            const w = step(rng, 840, 1960, 20), k = ri(rng, 2, 4), v = cents(LOAD * k * w);
            return { clue: 'Cell B4 of this spreadsheet holds the formula =B1*B2*B3/100. What value does B4 show?', ...cashAnswer(v), worked: `$${w} \\times ${k} \\times 17.5 \\div 100 = ${v}$`, diagram: sheet(null, [['Weekly pay ($)', w], ['Weeks of leave', k], ['Loading (%)', 17.5], ['Loading ($)', '?']]) };
        },
    ],
    Hard: [
        function backToWeekly(rng) {
            const w = step(rng, 840, 1960, 20), L = cents(0.7 * w);
            return { clue: `The ${n(17.5)}% leave loading on ${n(4)} weeks of normal pay is ${cash(L)}. Find the normal weekly pay.`, ...cashAnswer(w), worked: `Four weeks' pay is $${L} \\div 0.175 = ${4 * w}$\n$${4 * w} \\div 4 = ${cashTex(w)}$` };
        },
        function backFromTotal(rng) {
            const w = step(rng, 800, 1960, 40), k = ri(rng, 2, 4), T = cents(1.175 * k * w);
            return { clue: `For ${n(k)} weeks of leave, ${pickName(rng)} is paid ${cash(T)}, including ${n(17.5)}% loading. Find the normal weekly pay.`, ...cashAnswer(w), worked: `The total is $117.5\\%$ of normal pay\n$${T} \\div 1.175 = ${k * w}$\n$${k * w} \\div ${k} = ${cashTex(w)}$` };
        },
        function backToHourly(rng) {
            const r = step(rng, 24, 50, 1), h = rc(rng, [35, 40]), L = cents(LOAD * 4 * h * r);
            return { clue: `A worker on ${n(h)} hours a week is paid ${cash(L)} in leave loading for ${n(4)} weeks, at ${n(17.5)}%. Find the hourly rate.`, ...cashAnswer(r), worked: `Four weeks' pay is $${L} \\div 0.175 = ${4 * h * r}$\n$${4 * h * r} \\div (4 \\times ${h}) = ${cashTex(r)}$` };
        },
        function yearTotal(rng) {
            const w = step(rng, 840, 1960, 20), v = cents(52 * w + 0.7 * w);
            return { clue: `${pickName(rng)} earns ${cash(w)} a week for ${n(52)} weeks. This includes ${n(4)} weeks of leave, which also earns ${n(17.5)}% loading. Find the total pay for the year.`, ...cashAnswer(v), worked: `The normal pay is $52 \\times ${w} = ${52 * w}$\nThe loading is $0.175 \\times 4 \\times ${w} = ${cents(0.7 * w)}$\n$${52 * w} + ${cents(0.7 * w)} = ${cashTex(v)}$` };
        },
        function isEnough(rng) {
            const w = step(rng, 840, 1960, 20), k = ri(rng, 2, 4), T = cents(1.175 * k * w), trip = Math.round(T / 50) * 50 + rc(rng, [-1, 1]) * step(rng, 50, 400, 50), d = cents(T - trip);
            return { clue: `A ${n(k)}-week trip costs ${cash(trip)}. ${pickName(rng)} earns ${cash(w)} a week and gets ${n(17.5)}% leave loading. Is the leave pay enough for the trip? State the difference.`, ...say(`${d > 0 ? 'Yes, with' : 'No, short by'} ${cash(Math.abs(d))}${d > 0 ? ' left' : ''}`), worked: `The leave pay is $1.175 \\times ${k} \\times ${w} = ${cashTex(T)}$\n$${cashTex(Math.max(T, trip))} - ${cashTex(Math.min(T, trip))} = ${cashTex(Math.abs(d))}$` };
        },
        function rateFrom(rng) {
            const w = step(rng, 900, 1900, 100), p = rc(rng, [12.5, 15, 17.5, 20, 22.5]), T = cents(4 * w * (1 + p / 100));
            return { clue: `A person earning ${cash(w)} a week receives ${cash(T)} for ${n(4)} weeks of leave. What percentage is the leave loading?`, ...amount(p, '%'), worked: `The loading is $${T} - 4 \\times ${w} = ${cents(T - 4 * w)}$\n$\\frac{${cents(T - 4 * w)}}{${4 * w}} \\times 100 = ${p}$` };
        },
    ],
};

// ── Taxable income and tax tables ───────────────────────────────────────────────
const taxTable = () => ({ ...table(['Taxable income ($)', 'Base tax', 'Cents per $1 over'], TAX_ROWS.map(r => [...r])), title: `Resident tax rates ${TAX_YEAR}` });
const bandOf = (x) => TAX_BRACKETS.filter(b => x >= b.from).at(-1);
/** The tax-table line for an income: base + rate × (income − threshold) = tax. */
const taxSum = (x) => { const b = bandOf(x); return `$${b.base} + ${round(b.rate, 2)} \\times (${x} - ${b.thr}) = ${cashTex(residentTax(x))}$`; };
/** A taxable income whose tax is a whole number of dollars, in the middle bands that wages fall in. */
const incomeOf = (rng, lo = 46000, hi = 188000) => step(rng, lo, hi, 100);
const levy = (x) => cents(MEDICARE_RATE * x);
/** "$38000$ above $45000$": how far an income is into its band. */
const over = (x) => { const b = bandOf(x); return `$${x - b.thr}$ above $${b.thr}$`; };
/** The tax and the Medicare levy on an income, in one line. */
const taxAndLevy = (x) => { const b = bandOf(x); return `$${b.base} + ${round(b.rate, 2)} \\times ${x - b.thr} + ${MEDICARE_RATE} \\times ${x} = ${cents(residentTax(x) + levy(x))}$`; };
const LEVY = round(MEDICARE_RATE * 100, 1);
const DEDUCTIONS = [
    ['A nurse', 'uniforms that must be worn at work', ['lunch bought during a shift', 'the daily train to work', 'a gym membership for general fitness']],
    ['A builder', 'tools used on building sites', ['everyday jeans worn on site', 'coffee bought before work', 'the drive from home to the site office']],
    ['A teacher', 'books bought for lessons', ['suits worn to school', 'the bus to school each day', 'child care during school hours']],
    ['A courier', 'fuel for delivering parcels', ['lunch between deliveries', 'the drive from home to the depot', 'a new television']],
    ['An accountant', 'the yearly fee for a professional licence', ['a suit for the office', 'the train to the office', 'a haircut']],
];
const TAX = {
    Easy: [
        function taxable(rng) {
            const G = step(rng, 48000, 140000, 50), D = step(rng, 250, 3800, 10);
            return { clue: `${pickName(rng)} has a gross income of ${cash(G)} and allowable deductions of ${cash(D)}. Find the taxable income.`, ...cashAnswer(G - D), worked: `$${cashTex(G)} - ${cashTex(D)} = ${cashTex(G - D)}$` };
        },
        function medicare(rng) {
            const x = incomeOf(rng);
            return { clue: `The Medicare levy is ${n(LEVY)}% of taxable income. Find the levy on a taxable income of ${cash(x)}.`, ...cashAnswer(levy(x)), worked: `$${MEDICARE_RATE} \\times ${cashTex(x)} = ${cashTex(levy(x))}$` };
        },
        function deduction(rng) {
            const [who, right, wrong] = rcFresh(rng, DEDUCTIONS, 's6 deductions'), cap = (s) => s[0].toUpperCase() + s.slice(1);
            return { ...mcq(rng, `${who} pays for each of these. Which one is an allowable tax deduction?`, [right, ...wrong].map(cap)), worked: `A deduction has to be spent to earn the income. The others are private costs` };
        },
        function whichBand(rng) {
            const x = incomeOf(rng, 19000, 230000), b = bandOf(x);
            return { clue: `Use the tax table. How many cents of tax are paid on each extra dollar by someone with a taxable income of ${cash(x)}?`, ...amount(Math.round(b.rate * 100), ' cents'), worked: `The income is above $${cashTex(b.thr)}$, in the band taxed at ${n(Math.round(b.rate * 100))} cents`, diagram: taxTable() };
        },
        function addIncome(rng) {
            const S = step(rng, 48000, 98000, 100), i = step(rng, 120, 950, 10), r = step(rng, 200, 4000, 50), what = rc(rng, [['bank interest', 'dividends'], ['bank interest', 'rent received'], ['a bonus', 'bank interest']]);
            return { clue: `In a year ${pickName(rng)} earns a salary of ${cash(S)}, ${what[0]} of ${cash(i)} and ${what[1]} of ${cash(r)}. Find the gross income.`, ...cashAnswer(S + i + r), worked: `$${S} + ${i} + ${r} = ${cashTex(S + i + r)}$` };
        },
        function netIncome(rng) {
            const x = incomeOf(rng, 50000, 130000), t = residentTax(x), m = levy(x), v = cents(x - t - m);
            return { clue: `On an income of ${cash(x)}, ${pickName(rng)} pays ${cash(t)} in tax and a Medicare levy of ${cash(m)}. How much is left?`, ...cashAnswer(v), worked: `$${x} - ${t} - ${m} = ${cashTex(v)}$` };
        },
    ],
    Medium: [
        function taxOn(rng) {
            const x = incomeOf(rng);
            return { clue: `Use the tax table to find the tax on a taxable income of ${cash(x)}.`, ...cashAnswer(residentTax(x)), worked: taxSum(x), diagram: taxTable() };
        },
        function taxAfterDeductions(rng) {
            const x = incomeOf(rng, 50000, 130000), D = step(rng, 300, 3600, 50);
            return { clue: `${pickName(rng)} earns ${cash(x + D)} and has ${cash(D)} of allowable deductions. Use the tax table to find the tax payable.`, ...cashAnswer(residentTax(x)), worked: `The taxable income is $${x + D} - ${D} = ${x}$. ${taxSum(x)}`, diagram: taxTable() };
        },
        function taxAndLevy(rng) {
            const x = incomeOf(rng), t = residentTax(x), m = levy(x);
            return { clue: `Find the total of the tax and the ${n(LEVY)}% Medicare levy on a taxable income of ${cash(x)}.`, ...cashAnswer(cents(t + m)), worked: `${taxSum(x)}. $${MEDICARE_RATE} \\times ${x} = ${cashTex(m)}$. The total is $${cashTex(cents(t + m))}$`, diagram: taxTable() };
        },
        function takeHome(rng) {
            const x = incomeOf(rng, 50000, 130000), t = residentTax(x);
            return { clue: `A taxable income is ${cash(x)}. Use the tax table to find the income left after tax. Leave out the Medicare levy.`, ...cashAnswer(cents(x - t)), worked: `${taxSum(x)}. $${x} - ${t} = ${cashTex(cents(x - t))}$`, diagram: taxTable() };
        },
        function weeklyTax(rng) {
            const x = incomeOf(rng, 50000, 130000), t = residentTax(x), [p, k] = rc(rng, [['week', 52], ['fortnight', 26], ['month', 12]]), v = t / k;
            if (edge(v)) return null;
            return { clue: `Use the tax table to find how much tax is taken from each ${p}'s pay on a taxable income of ${cash(x)}. Answer to the nearest cent.`, ...cashAnswer(cents(v)), worked: `${taxSum(x)}. $${t} \\div ${k} ${toCent(v)}$`, diagram: taxTable() };
        },
        function sheetTax(rng) {
            const b = TAX_BRACKETS[1], x = incomeOf(rng, 46000, 134000), t = residentTax(x);
            return { clue: `Cell B2 of this spreadsheet holds =${b.base}+${b.rate}*(B1-${b.thr}). Cell B4 holds =B2+B3. What value does B4 show?`, ...cashAnswer(cents(t + levy(x))), worked: `B2 is $${b.base} + ${b.rate} \\times (${x} - ${b.thr}) = ${t}$. $${t} + ${levy(x)} = ${cents(t + levy(x))}$`, diagram: sheet(null, [['Taxable income ($)', x], ['Income tax ($)', ''], ['Medicare levy ($)', levy(x)], ['Total ($)', '?']]) };
        },
    ],
    Hard: [
        function raise(rng) {
            const x = incomeOf(rng, 50000, 180000), d = step(rng, 1000, 6000, 500), b = bandOf(x), keep = cents(d * (1 - b.rate - MEDICARE_RATE));
            if (bandOf(x + d) !== b) return null;
            return { clue: `${pickName(rng)}'s taxable income rises from ${cash(x)} to ${cash(x + d)}. How much of the rise is kept after tax and the ${n(LEVY)}% Medicare levy?`, ...cashAnswer(keep), worked: `Tax and levy take $${round(b.rate, 2)} + ${MEDICARE_RATE} = ${round(b.rate + MEDICARE_RATE, 2)}$ of each dollar\n$${d} \\times ${round(b.rate + MEDICARE_RATE, 2)} = ${cents(d * (b.rate + MEDICARE_RATE))}$\n$${d} - ${cents(d * (b.rate + MEDICARE_RATE))} = ${cashTex(keep)}$`, diagram: taxTable() };
        },
        function backToIncome(rng) {
            const x = incomeOf(rng, 47000, 186000), b = bandOf(x), t = residentTax(x);
            return { clue: `The tax on a taxable income is ${cash(t)}. Use the tax table to find the taxable income.`, ...cashAnswer(x), worked: `The base tax just below this is $${cashTex(b.base)}$, for $${cashTex(b.thr)}$\n$(${t} - ${b.base}) \\div ${round(b.rate, 2)} = ${x - b.thr}$\n$${b.thr} + ${x - b.thr} = ${cashTex(x)}$`, diagram: taxTable() };
        },
        function percentOfIncome(rng) {
            const x = incomeOf(rng, 50000, 186000), t = residentTax(x), p = 100 * t / x;
            if (onEdge(p, 1)) return null;
            return { clue: `What percentage of a taxable income of ${cash(x)} is paid in tax? Leave out the Medicare levy, and answer to one decimal place.`, answer: p.toFixed(1), answerDisplay: `$${p.toFixed(1)}$%`, worked: `${taxSum(x)}\n$\\frac{${t}}{${x}} \\times 100 ${eq(p, round(p, 1))} ${p.toFixed(1)}$`, diagram: taxTable() };
        },
        function crossBand(rng) {
            const b = rc(rng, TAX_BRACKETS.slice(2)), a = b.thr - step(rng, 1000, 4000, 500), z = b.thr + step(rng, 1000, 5000, 500), lo = bandOf(a), v = cents(residentTax(z) - residentTax(a));
            return { clue: `A promotion lifts a taxable income from ${cash(a)} to ${cash(z)}. How much more tax is paid? Leave out the Medicare levy.`, ...cashAnswer(v), worked: `Up to $${cashTex(b.thr)}$, the extra tax is $${round(lo.rate, 2)} \\times ${b.thr - a} = ${cents(lo.rate * (b.thr - a))}$\nAbove it, the extra tax is $${round(b.rate, 2)} \\times ${z - b.thr} = ${cents(b.rate * (z - b.thr))}$\n$${cents(lo.rate * (b.thr - a))} + ${cents(b.rate * (z - b.thr))} = ${cashTex(v)}$`, diagram: taxTable() };
        },
        function savedByDeduction(rng) {
            const x = incomeOf(rng, 52000, 185000), D = step(rng, 200, 3000, 100), b = bandOf(x), v = cents(D * (b.rate + MEDICARE_RATE));
            if (bandOf(x - D) !== b) return null;
            return { clue: `${pickName(rng)} has a taxable income of ${cash(x)}, then finds another ${cash(D)} of allowable deductions. By how much do the tax and the ${n(LEVY)}% Medicare levy fall altogether?`, ...cashAnswer(v), worked: `Each dollar deducted saves ${n(Math.round(b.rate * 100))} cents of tax and ${n(LEVY)} cents of levy\n$${D} \\times ${round(b.rate + MEDICARE_RATE, 2)} = ${cashTex(v)}$`, diagram: taxTable() };
        },
        function trueOrNot(rng) {
            const b = rc(rng, TAX_BRACKETS.slice(1)), [lo] = [TAX_BRACKETS[TAX_BRACKETS.indexOf(b) - 1]], c = (v) => Math.round(v * 100);
            return { ...mcq(rng, `${pickName(rng)} turns down a pay rise that would take a taxable income from just under ${cash(b.thr)} to just over it, saying "I would take home less". Which statement is correct?`, [`Only the dollars above ${cash(b.thr)} are taxed at $${c(b.rate)}$ cents`, `All of the income would be taxed at $${c(b.rate)}$ cents`, `The tax would stay the same`, `Every dollar would be taxed at $${c(lo.rate)}$ cents`]), worked: `The higher rate applies only to the part of the income above $${cashTex(b.thr)}$, so a pay rise always leaves more`, diagram: taxTable() };
        },
    ],
};

// ── Refund or amount owing ──────────────────────────────────────────────────────
/** An income with its tax and levy, and tax withheld that misses the total by a few hundred dollars. */
function taxReturn(rng, lo = 50000, hi = 130000) {
    const x = incomeOf(rng, lo, hi), t = residentTax(x), m = levy(x), due = cents(t + m), gap = step(rng, 120, 1900, 10), refund = rng() < 0.6, held = Math.round(due) + (refund ? gap : -gap), d = cents(Math.abs(held - due));
    return { x, t, m, due, held, refund, d };
}
const outcome = (r, v = r.d) => say(`${r.refund ? 'Refund' : 'Owing'}, ${cash(v)}`);
const REFUND = {
    Easy: [
        function compare(rng) {
            const r = taxReturn(rng);
            return { clue: `${pickName(rng)}'s tax and Medicare levy for the year come to ${cash(r.due)}. The tax already taken from pay is ${cash(r.held)}. Find the refund or the amount owing.`, ...outcome(r), worked: `${r.refund ? 'More was paid than needed' : 'Less was paid than needed'}: $${Math.max(r.held, r.due)} - ${Math.min(r.held, r.due)} = ${cashTex(r.d)}$` };
        },
        function withheldYear(rng) {
            const [p, k] = rcFresh(rng, [['week', 52], ['fortnight', 26], ['month', 12]], 's6 withheld'), w = step(rng, ...{ 52: [180, 620], 26: [380, 1250], 12: [820, 2700] }[k], 5);
            return { clue: `${cash(w)} of tax is taken from each ${p}'s pay. How much tax is this in a year?`, ...cashAnswer(w * k), worked: `$${w} \\times ${k} = ${cashTex(w * k)}$` };
        },
        function dueTotal(rng) {
            const x = incomeOf(rng, 50000, 130000), t = residentTax(x), m = levy(x);
            return { clue: `The tax on an income is ${cash(t)} and the Medicare levy is ${cash(m)}. What is the total to be paid for the year?`, ...cashAnswer(cents(t + m)), worked: `$${t} + ${m} = ${cashTex(cents(t + m))}$` };
        },
        function whichWay(rng) {
            const r = taxReturn(rng);
            return { clue: `The tax payable for a year is ${cash(r.due)}, and ${cash(r.held)} has been withheld by the employer. Will there be a refund, or is more tax owed?`, ...say(r.refund ? 'A refund' : 'More tax is owed'), worked: `$${r.held} ${r.refund ? '>' : '<'} ${r.due}$, so ${r.refund ? 'too much' : 'not enough'} tax was withheld` };
        },
        function netPay(rng) {
            const g = step(rng, 1200, 2600, 10), t = step(rng, 180, 520, 2), s = step(rng, 20, 90, 5), what = rc(rng, ['union fees', 'health insurance', 'a gym membership', 'extra superannuation']);
            return { clue: `A pay slip shows gross pay of ${cash(g)}, tax of ${cash(t)} and ${what} of ${cash(s)}. Find the net pay.`, ...cashAnswer(g - t - s), worked: `$${g} - ${t} - ${s} = ${cashTex(g - t - s)}$` };
        },
        function heldFrom(rng) {
            const r = taxReturn(rng);
            if (!r.refund) return null;
            return { clue: `A tax refund of ${cash(r.d)} is paid when the tax payable is ${cash(r.due)}. How much tax was withheld during the year?`, ...cashAnswer(r.held), worked: `$${r.due} + ${r.d} = ${cashTex(r.held)}$` };
        },
    ],
    Medium: [
        function weeklyHeld(rng) {
            const x = incomeOf(rng, 50000, 130000), due = cents(residentTax(x) + levy(x)), [p, k] = rc(rng, [['week', 52], ['fortnight', 26]]), w = Math.round(due / k) + rc(rng, [-1, 1]) * ri(rng, 2, 18), held = w * k, d = cents(Math.abs(held - due));
            return { clue: `An employer withholds ${cash(w)} of tax each ${p}. The tax and Medicare levy for the year are ${cash(due)}. Find the refund or the amount owing.`, ...say(`${held > due ? 'Refund' : 'Owing'}, ${cash(d)}`), worked: `The tax withheld is $${w} \\times ${k} = ${held}$. $${Math.max(held, due)} - ${Math.min(held, due)} = ${cashTex(d)}$` };
        },
        function taxOnly(rng) {
            const x = incomeOf(rng, 50000, 130000), t = residentTax(x), refund = rng() < 0.6, held = t + (refund ? 1 : -1) * step(rng, 150, 1900, 10);
            return { clue: `On a taxable income of ${cash(x)}, ${cash(held)} of tax was withheld. Use the tax table to find the refund or the amount owing. Leave out the Medicare levy.`, ...say(`${refund ? 'Refund' : 'Owing'}, ${cash(Math.abs(held - t))}`), worked: `${taxSum(x)}. $${Math.max(held, t)} - ${Math.min(held, t)} = ${cashTex(Math.abs(held - t))}$`, diagram: taxTable() };
        },
        function levyToo(rng) {
            const r = taxReturn(rng);
            return { clue: `On a taxable income of ${cash(r.x)}, the tax is ${cash(r.t)} and the Medicare levy is ${n(LEVY)}%. ${cash(r.held)} was withheld. Find the refund or the amount owing.`, ...outcome(r), worked: `The levy is $${MEDICARE_RATE} \\times ${r.x} = ${r.m}$, so the total is $${r.t} + ${r.m} = ${r.due}$. $${Math.max(r.held, r.due)} - ${Math.min(r.held, r.due)} = ${cashTex(r.d)}$` };
        },
        function slip(rng) {
            const w = worker(rng), h = rc(rng, [35, 38]), g = cents(w.r * h), t = Math.round(g * rc(rng, [0.15, 0.18, 0.2])), s = step(rng, 15, 60, 5), v = cents(g - t - s);
            return { clue: `The table is part of ${w.who}'s weekly pay slip. Find the net pay.`, ...cashAnswer(v), worked: `Gross pay is $${h} \\times ${w.r} = ${g}$. $${g} - ${t} - ${s} = ${cashTex(v)}$`, diagram: table(['Pay slip', ''], [['Hours', h], ['Rate ($)', w.r], ['Tax ($)', t], ['Union fees ($)', s], ['Net pay ($)', '?']]) };
        },
        function percentHeld(rng) {
            const g = step(rng, 1200, 3200, 50), p = rc(rng, [16, 18, 20, 22, 24, 25, 28]), v = g * p / 100;
            return { clue: `Of a gross pay of ${cash(g)}, ${cash(v)} goes in tax. What percentage of the gross pay is this?`, ...amount(p, '%'), worked: `$\\frac{${v}}{${g}} \\times 100 = ${p}$` };
        },
        function sheetRefund(rng) {
            const r = taxReturn(rng);
            if (!r.refund) return null;
            return { clue: 'Cell B4 of this spreadsheet holds the formula =B3-(B1+B2). What value does B4 show?', ...cashAnswer(r.d), worked: `$${r.held} - (${r.t} + ${r.m}) = ${r.held} - ${r.due} = ${r.d}$`, diagram: sheet(null, [['Income tax ($)', r.t], ['Medicare levy ($)', r.m], ['Tax withheld ($)', r.held], ['Refund ($)', '?']]) };
        },
    ],
    Hard: [
        function fullReturn(rng) {
            const r = taxReturn(rng), D = step(rng, 300, 2900, 100);
            return { clue: `${pickName(rng)} earned ${cash(r.x + D)}, with ${cash(D)} of allowable deductions. ${cash(r.held)} was withheld. Allowing for the ${n(LEVY)}% Medicare levy, find the refund or the amount owing.`, ...outcome(r), worked: `The taxable income of $${r.x}$ is ${over(r.x)}\n${taxAndLevy(r.x)}\n$${Math.max(r.held, r.due)} - ${Math.min(r.held, r.due)} = ${cashTex(r.d)}$`, diagram: taxTable() };
        },
        function slipToRefund(rng) {
            const w = step(rng, 1000, 2500, 50), x = 52 * w, t = residentTax(x), due = cents(t + levy(x)), h = Math.ceil(due / 52) + ri(rng, 2, 20), d = cents(52 * h - due);
            return { clue: `A weekly pay slip shows gross pay of ${cash(w)} and tax of ${cash(h)}. If every week of the year is the same and there are no deductions, find the tax refund. Include the ${n(LEVY)}% Medicare levy.`, ...cashAnswer(d), worked: `The yearly income of $${x}$ is ${over(x)}\n${taxAndLevy(x)}\n$52 \\times ${h} - ${due} = ${cashTex(d)}$`, diagram: taxTable() };
        },
        function deductionsFrom(rng) {
            const x = incomeOf(rng, 52000, 128000), D = step(rng, 500, 4000, 100), b = bandOf(x), t0 = residentTax(x + D), v = cents(D * b.rate);
            if (bandOf(x + D) !== b) return null;
            return { clue: `Without deductions, ${pickName(rng)} would pay ${cash(t0)} of income tax on ${cash(x + D)}. After claiming deductions, the tax falls by ${cash(v)}. Use the tax table to find the total of the deductions.`, ...cashAnswer(D), worked: `Each dollar deducted saves ${n(Math.round(b.rate * 100))} cents of tax\n$${v} \\div ${round(b.rate, 2)} = ${cashTex(D)}$`, diagram: taxTable() };
        },
        function perPay(rng) {
            const r = taxReturn(rng), k = 26;
            if (r.refund) return null;
            const v = r.d / k;
            if (edge(v)) return null;
            return { clue: `The total tax and levy for a year were ${cash(r.due)}, but only ${cash(r.held)} was withheld. How much more should have been taken from each fortnight's pay${near(v)}?`, ...cashAnswer(cents(v)), worked: `The amount owing is $${r.due} - ${r.held} = ${r.d}$\n$${r.d} \\div ${k} ${toCent(v)}$` };
        },
        function twoJobs(rng) {
            const a = step(rng, 46000, 78000, 100), b = step(rng, 6000, 16000, 100), x = a + b, t = residentTax(x), held = residentTax(a) + Math.round(b * 0.15), d = cents(t - held);
            if (d < 100 || !Number.isInteger(residentTax(a))) return null;
            return { clue: `${pickName(rng)} earns ${cash(a)} from one job and ${cash(b)} from another. The two employers withhold ${cash(held)} altogether. Leaving out the Medicare levy, how much more tax is owed?`, ...cashAnswer(d), worked: `The total income is $${a} + ${b} = ${x}$\nThe tax is ${taxSum(x)}\n$${t} - ${held} = ${cashTex(d)}$`, diagram: taxTable() };
        },
        function whyOwing(rng) {
            const c = rcFresh(rng, [
                ['has a second job, and neither employer knows about the other', 'Each employer taxes its pay as if it were the only income'],
                ['earns bank interest during the year that no tax is taken from', 'The interest is income, but no tax was withheld on it'],
                ['runs a small business on weekends as a sole trader', 'No employer withholds tax from the business income'],
                ['rents out a unit and makes a profit', 'The rent is income, but no tax was withheld on it'],
            ], 's6 why owing'), who = pickName(rng);
            return { ...mcq(rng, `${who} has tax withheld from a salary, and also ${c[0]}. Why might ${who} owe tax at the end of the year?`, [c[1], 'Deductions raise the taxable income', 'The Medicare levy is refunded each year', 'A salary is not part of taxable income']), worked: `${c[1]}, so the total withheld is less than the tax payable` };
        },
    ],
};

export const EARNING_KINDS = { pay: PAY, commission: COMMISSION, loading: LOADING, tax: TAX, refund: REFUND };
