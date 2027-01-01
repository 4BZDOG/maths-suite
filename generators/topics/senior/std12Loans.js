// generators/topics/senior/std12Loans.js — Year 12 Standard, depreciation, reducing-balance loans and
// credit cards (MST-12-S1-03, MST-12-S2-02). The formulas are the ones on the NESA reference sheet:
// S = V0 - Dn and S = V0(1 - r)^n. Loan tables round each amount to the cent, as a bank does.
//   Easy   — one use of a formula, one cell of a table
//   Medium — a rate or time to find, two periods of a loan, a card bill
//   Hard   — compare two models, extra repayments, the whole cost of borrowing

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, onEdge, say, sheet, step, table, inCents } from '../../shared/senior.js';
import { cents, isCents, ledger, nearCent, paid, payable, toCent } from '../../shared/finance.js';

const THINGS = [['a laptop', 1200, 3600, 100], ['a delivery van', 28000, 60000, 1000], ['a photocopier', 3000, 12000, 500], ['a tractor', 40000, 120000, 5000], ['a coffee machine', 2000, 9000, 500], ['a food truck', 45000, 95000, 5000], ['a camera', 1500, 6000, 100], ['a ride-on mower', 3000, 9000, 500], ['an espresso cart', 12000, 30000, 1000], ['a 3D printer', 1800, 7500, 100]];
const thing = (rng, key) => { const [name, a, b, s] = rcFresh(rng, THINGS, `s12 thing ${key}`); return { name, V: step(rng, a, b, s), Name: name[0].toUpperCase() + name.slice(1) }; };
/** A yearly fall that leaves something after `y` years: between 8% and 18% of the price, in round dollars. */
const fall = (rng, V, y) => { const s = V >= 10000 ? 500 : 50, D = Math.max(s, Math.round(V * (0.07 + 0.11 * rng()) / s) * s); return V - D * y > V * 0.05 ? D : null; };

// ── Straight-line depreciation ──────────────────────────────────────────────────
const line = (V, D, top) => { const s = V >= 40000 ? 10000 : V >= 10000 ? 5000 : V >= 4000 ? 1000 : 500; return { type: 'distance-time', essential: true, xMax: top, xStep: 1, yMax: Math.ceil(V / s) * s, yStep: s, xTitle: 'Time (years)', yTitle: 'Value ($)', pts: [[0, V], [top, V - D * top]] }; };
/** A value and a yearly fall that both sit on gridlines. */
const onGrid = (rng) => { const s = rc(rng, [500, 1000, 5000]), V = s * ri(rng, 5, 8), D = s * rc(rng, [0.5, 1]), top = Math.min(8, V / D); return { V, D, top, s }; };
const STRAIGHT = {
    Easy: [
        function salvage(rng) {
            const { V, Name } = thing(rng, 'salvage'), y = ri(rng, 2, 7), D = fall(rng, V, y);
            return D && { clue: `${Name} is bought for ${cash(V)} and loses ${cash(D)} in value each year. Find its salvage value after ${n(y)} years.`, ...cashAnswer(V - D * y), worked: `$S = V_0 - Dn = ${V} - ${D} \\times ${y} = ${cashTex(V - D * y)}$` };
        },
        function lost(rng) {
            const { V, name } = thing(rng, 'lost'), y = ri(rng, 2, 8), D = fall(rng, V, y);
            return D && { clue: `The value of ${name} falls by ${cash(D)} a year. How much value does it lose in ${n(y)} years?`, ...cashAnswer(D * y), worked: `$${D} \\times ${y} = ${cashTex(D * y)}$` };
        },
        function readStart(rng) {
            const G = onGrid(rng), d = line(G.V, G.D, G.top);
            return { clue: 'The graph shows the value of a machine as it depreciates. What did the machine cost when it was new?', ...cashAnswer(G.V), worked: `The line meets the vertical axis at $${cashTex(G.V)}$`, diagram: d };
        },
        function readLater(rng) {
            const G = onGrid(rng), y = rc(rng, [2, 4, 6].filter(t => t <= G.top && G.D * t % G.s === 0)), v = G.V - G.D * y;
            return y ? { clue: `The graph shows the value of a machine as it depreciates. What is it worth after ${n(y)} years?`, ...cashAnswer(v), worked: `Go up from $${y}$ years to the line, then across to $${cashTex(v)}$`, diagram: line(G.V, G.D, G.top) } : null;
        },
        function yearly(rng) {
            const { V, Name } = thing(rng, 'yearly'), y = ri(rng, 2, 8), D = fall(rng, V, y);
            return D && { clue: `${Name} costs ${cash(V)} and is worth ${cash(V - D * y)} after ${n(y)} years of straight-line depreciation. How much value does it lose each year?`, ...cashAnswer(D), worked: `$(${V} - ${V - D * y}) \\div ${y} = ${cashTex(D)}$` };
        },
    ],
    Medium: [
        function howLong(rng) {
            const { V, Name } = thing(rng, 'long'), y = ri(rng, 3, 8), D = fall(rng, V, y);
            return D && { clue: `${Name} is bought for ${cash(V)} and depreciates by ${cash(D)} each year. After how many years is it worth ${cash(V - D * y)}?`, ...amount(y, ' years'), worked: `It has lost $${V} - ${V - D * y} = ${D * y}$. $${D * y} \\div ${D} = ${y}$` };
        },
        function fromPercent(rng) {
            const { V, Name } = thing(rng, 'percent'), p = rc(rng, [5, 8, 10, 12, 15]), y = ri(rng, 2, 6), v = V - V * p / 100 * y;
            return { clue: `${Name} is bought for ${cash(V)}. Each year it loses ${n(p)}% of its original value. Find its value after ${n(y)} years.`, ...cashAnswer(cents(v)), worked: `Each year it loses $${p / 100} \\times ${V} = ${cents(V * p / 100)}$. $${V} - ${cents(V * p / 100)} \\times ${y} = ${cashTex(cents(v))}$` };
        },
        function equation(rng) {
            const { V, Name } = thing(rng, 'equation'), D = fall(rng, V, 5);
            return D && { ...mcq(rng, `${Name} costs ${cash(V)} and depreciates by ${cash(D)} each year. Which equation gives its salvage value $S$ after $n$ years?`, [`$S = ${V} - ${D}n$`, `$S = ${V} + ${D}n$`, `$S = ${D} - ${V}n$`, `$S = ${V} \\times ${D}^n$`]), worked: `It starts at $${V}$ and falls by the same amount, $${D}$, each year` };
        },
        function gradient(rng) {
            const G = onGrid(rng);
            return { clue: 'The graph shows the value of a machine as it depreciates. By how much does its value fall each year?', ...cashAnswer(G.D), worked: `In $2$ years it falls from $${cashTex(G.V)}$ to $${cashTex(G.V - 2 * G.D)}$. $(${G.V} - ${G.V - 2 * G.D}) \\div 2 = ${G.D}$`, diagram: line(G.V, G.D, G.top) };
        },
        function sheetCell(rng) {
            const { V } = thing(rng, 'sheet'), D = fall(rng, V, 4);
            return D && { clue: 'This spreadsheet shows straight-line depreciation. Cell B6 holds the formula =B5-B1. What value does it show?', ...amount(V - 3 * D), worked: `$${V - 2 * D} - ${D} = ${V - 3 * D}$`, diagram: sheet(null, [['Loss each year ($)', D], ['Year', 'Value ($)'], [0, V], [1, V - D], [2, V - 2 * D], [3, '?']]) };
        },
    ],
    Hard: [
        function originalCost(rng) {
            const { V, Name } = thing(rng, 'original'), y = ri(rng, 3, 7), D = fall(rng, V, y);
            return D && { clue: `${Name} loses ${cash(D)} in value each year. After ${n(y)} years it is worth ${cash(V - D * y)}. What percentage of its original price is that, to 1 decimal place?`, ...((v) => ({ answer: v.toFixed(1).replace(/\.0$/, ''), answerDisplay: `$${v.toFixed(1).replace(/\.0$/, '')}$%` }))((V - D * y) / V * 100), worked: `Lost: $${D} \\times ${y} = ${D * y}$\nOriginal price: $${V - D * y} + ${D * y} = ${V}$\n$\\frac{${V - D * y}}{${V}} \\times 100 ${eq((V - D * y) / V * 100, round((V - D * y) / V * 100, 1))} ${((V - D * y) / V * 100).toFixed(1).replace(/\.0$/, '')}$`, _edge: onEdge((V - D * y) / V * 100, 1) };
        },
        function twoPoints(rng) {
            const { V, Name } = thing(rng, 'points'), a = ri(rng, 1, 3), b = a + ri(rng, 2, 4), D = fall(rng, V, b);
            return D && { clue: `${Name} depreciates by the same amount each year. It is worth ${cash(V - D * a)} after ${a === 1 ? 'one year' : `${n(a)} years`} and ${cash(V - D * b)} after ${n(b)} years. What did it cost when it was new?`, ...cashAnswer(V), worked: `From year $${a}$ to year $${b}$ it loses $${V - D * a} - ${V - D * b} = ${D * (b - a)}$\nEach year: $${D * (b - a)} \\div ${b - a} = ${D}$\n$${V - D * a} + ${D} \\times ${a} = ${cashTex(V)}$` };
        },
        function replaceWhen(rng) {
            const { V, Name } = thing(rng, 'replace'), k = ri(rng, 3, 8), D = fall(rng, V, k), T = D && V - D * k + Math.round(D * rc(rng, [0.3, 0.5, 0.7]) / 10) * 10;
            return D ? { clue: `${Name} is bought for ${cash(V)} and depreciates by ${cash(D)} each year. It will be replaced at the end of the first year in which its value is below ${cash(T)}. After how many years is that?`, ...amount(k, ' years'), worked: `It has to lose more than $${V} - ${T} = ${V - T}$\n$${V - T} \\div ${D} ${eq((V - T) / D, round((V - T) / D, 2))} ${round((V - T) / D, 2)}$\nRound up to $${k}$ years` } : null;
        },
        function perKilometre(rng) {
            const V = 1000 * ri(rng, 28, 60), c = rc(rng, [0.12, 0.15, 0.18, 0.2, 0.25]), K = 1000 * ri(rng, 12, 30), y = ri(rng, 2, 4), v = cents(V - c * K * y);
            return v > V * 0.15 ? { clue: `A company car costs ${cash(V)}. It loses ${cash(c)} in value for each kilometre and is driven ${n(K)} km a year. Find its value after ${n(y)} years.`, ...cashAnswer(v), worked: `Each year it loses $${c.toFixed(2)} \\times ${K} = ${cents(c * K)}$\nIn $${y}$ years: $${cents(c * K)} \\times ${y} = ${cents(c * K * y)}$\n$${V} - ${cents(c * K * y)} = ${cashTex(v)}$` } : null;
        },
        function twoMachines(rng) {
            const s = 500, a = s * ri(rng, 10, 24), t = ri(rng, 2, 5), d = rc(rng, [100, 200, 250, 300]), D2 = 100 * ri(rng, 4, 9), D1 = D2 + d, b = a - d * t;
            return a - D1 * t > 0 ? { clue: `Machine A costs ${cash(a)} and loses ${cash(D1)} a year. Machine B costs ${cash(b)} and loses ${cash(D2)} a year. After how many years are they worth the same, and what is that value?`, ...say(`${n(t)} years, ${cash(a - D1 * t)}`), worked: `The gap is $${a} - ${b} = ${a - b}$ and closes by $${D1} - ${D2} = ${d}$ a year\n$${a - b} \\div ${d} = ${t}$ years\n$${a} - ${D1} \\times ${t} = ${cashTex(a - D1 * t)}$` } : null;
        },
    ],
};

// ── Declining-balance depreciation ──────────────────────────────────────────────
const keep = (V, p, k) => V * (1 - p / 100) ** k;
const base = (p) => round(1 - p / 100, 4);
const DROPS = [10, 12, 12.5, 15, 18, 20, 22.5, 25, 30];
const DECLINING = {
    Easy: [
        function salvage(rng) {
            const { V, Name } = thing(rng, 'declining'), p = rc(rng, DROPS), y = ri(rng, 2, 7), v = keep(V, p, y);
            return payable(v) ? { clue: `${Name} is bought for ${cash(V)} and depreciates at ${n(p)}% p.a. by the declining-balance method. Use $S = V_{0}(1 - r)^n$ to find its value after ${n(y)} years${nearCent(v)}.`, ...paid(v), worked: `$S = ${V} \\times ${base(p)}^{${y}} ${toCent(v)}$` } : null;
        },
        function oneYear(rng) {
            const { V, Name } = thing(rng, 'one year'), p = rc(rng, [10, 12, 15, 20, 25, 30]);
            return { clue: `${Name} worth ${cash(V)} depreciates by ${n(p)}% in a year. What is it worth at the end of the year?`, ...paid(keep(V, p, 1)), worked: `$${V} \\times ${base(p)} = ${cashTex(cents(keep(V, p, 1)))}$` };
        },
        function multiplier(rng) {
            const p = rc(rng, DROPS);
            return { clue: `A car depreciates at ${n(p)}% p.a. By what number is its value multiplied each year?`, ...amount(base(p)), worked: `$1 - ${round(p / 100, 4)} = ${base(p)}$` };
        },
        function rateOf(rng) {
            const p = rc(rng, DROPS), { V } = thing(rng, 'rate of');
            return { clue: `The value of a machine after $n$ years is $S = ${V} \\times ${base(p)}^n$ dollars. What is the yearly rate of depreciation?`, ...amount(p, '%'), worked: `$1 - ${base(p)} = ${round(p / 100, 4)}$, which is $${p}$%` };
        },
        function readCurve(rng) {
            const V = rc(rng, [8000, 16000, 24000, 32000, 40000]), y = rc(rng, [3, 6]);
            return { clue: `The graph shows the value of a machine as it depreciates. What is it worth after ${n(y)} years?`, ...cashAnswer(V / 2 ** (y / 3)), worked: `Go up from $${y}$ years to the curve, then across to $${cashTex(V / 2 ** (y / 3))}$`, diagram: { type: 'curves', essential: true, x: [0, 9], y: [0, V], xStep: 1, yStep: V / 8, xTitle: 'Time (years)', yTitle: 'Value ($)', curves: [{ f: 'exp', base: 0.5, a: V, b: 1 / 3 }] } };
        },
    ],
    Medium: [
        function amountLost(rng) {
            const { V, Name } = thing(rng, 'amount lost'), p = rc(rng, DROPS), y = ri(rng, 2, 6), v = keep(V, p, y);
            return payable(v) ? { clue: `${Name} costs ${cash(V)} and depreciates at ${n(p)}% p.a. by the declining-balance method. How much value does it lose in ${n(y)} years${nearCent(v)}?`, ...cashAnswer(cents(V - cents(v))), worked: `$S = ${V} \\times ${base(p)}^{${y}} ${toCent(v)}$. $${V} - ${inCents(v)} = ${cashTex(cents(V - cents(v)))}$` } : null;
        },
        function secondYear(rng) {
            const { V, Name } = thing(rng, 'second'), p = rc(rng, [10, 15, 20, 25, 30]), a = cents(keep(V, p, 1)), d = cents(a * p / 100);
            return { clue: `${Name} costs ${cash(V)} and depreciates at ${n(p)}% p.a. by the declining-balance method. How much value does it lose in the second year?`, ...cashAnswer(d), worked: `After one year it is worth $${V} \\times ${base(p)} = ${a}$. $${p / 100} \\times ${a} = ${cashTex(d)}$` };
        },
        function sheetTable(rng) {
            const V = 1600 * ri(rng, 3, 30), p = rc(rng, [10, 20, 25, 30]), v = [0, 1, 2].map(k => cents(keep(V, p, k)));
            return { clue: `This spreadsheet shows declining-balance depreciation at ${n(p)}% p.a. Cell B6 holds the formula =B5*(1-B1). What value does it show?`, ...amount(cents(v[2] * base(p))), worked: `$${v[2]} \\times (1 - ${p / 100}) = ${cents(v[2] * base(p))}$`, diagram: sheet(null, [['Rate', p / 100], ['Year', 'Value ($)'], ...v.map((x, i) => [i, x]), [3, '?']]) };
        },
        function whichModel(rng) {
            const V = 1000 * ri(rng, 5, 50), p = rc(rng, [10, 20, 25]), yes = rng() < 0.5, v = [0, 1, 2, 3].map(k => cents(yes ? keep(V, p, k) : V - V * p / 100 * k));
            return { clue: 'The table shows the value of a machine. Is this straight-line or declining-balance depreciation?', ...say(yes ? 'Declining-balance' : 'Straight-line'), worked: yes ? `Each value is $${base(p)}$ times the one before, so it falls by $${p}$% each year` : `It falls by the same amount, $${cashTex(cents(V * p / 100))}$, every year`, diagram: table(['Year', 0, 1, 2, 3], [['Value ($)', ...v]]) };
        },
        function percentLeft(rng) {
            const p = rc(rng, [10, 15, 20, 25, 30]), y = ri(rng, 2, 6), v = base(p) ** y * 100;
            return onEdge(v, 0) ? null : { clue: `Equipment depreciates at ${n(p)}% p.a. by the declining-balance method. What percentage of its value is left after ${n(y)} years, to the nearest whole number?`, ...amount(Math.round(v), '%'), worked: `$${base(p)}^{${y}} \\times 100 ${eq(v, Math.round(v))} ${Math.round(v)}$` };
        },
    ],
    Hard: [
        function originalPrice(rng) {
            const { V, Name } = thing(rng, 'original price'), p = rc(rng, [10, 20, 25, 30]), y = ri(rng, 2, 3), S = cents(keep(V, p, y));
            return isCents(keep(V, p, y)) ? { clue: `${Name} depreciates at ${n(p)}% p.a. by the declining-balance method. After ${n(y)} years it is worth ${cash(S)}. What did it cost?`, ...cashAnswer(V), worked: `$${S} = V_0 \\times ${base(p)}^${y}$\n$${base(p)}^${y} = ${round(base(p) ** y, 6)}$\n$V_0 = ${S} \\div ${round(base(p) ** y, 6)} = ${cashTex(V)}$` } : null;
        },
        function compareMethods(rng) {
            const { V, Name } = thing(rng, 'methods'), p = rc(rng, [20, 25, 30]), q = rc(rng, [10, 12, 15]), y = ri(rng, 2, 5), a = cents(V - V * q / 100 * y), b = keep(V, p, y), d = cents(Math.abs(a - cents(b)));
            return payable(b) && a > 0 && d > V * 0.01 ? { clue: `${Name} costs ${cash(V)}. By the straight-line method it loses ${cash(cents(V * q / 100))} a year. By the declining-balance method it loses ${n(p)}% p.a. Which method gives the greater value after ${n(y)} years, and by how much${nearCent(b)}?`, ...say(`${a > b ? 'Straight-line' : 'Declining-balance'}, by ${cash(d)}`), worked: `Straight-line: $${V} - ${cents(V * q / 100)} \\times ${y} = ${cashTex(a)}$\nDeclining-balance: $${V} \\times ${base(p)}^{${y}} ${toCent(b)}$\n$${Math.max(a, cents(b))} - ${Math.min(a, cents(b))} = ${cashTex(d)}$` } : null;
        },
        function findRate(rng) {
            const { V, Name } = thing(rng, 'find rate'), p = rc(rng, [10, 15, 20, 25, 30, 40]), S = cents(keep(V, p, 2));
            return isCents(keep(V, p, 2)) ? { clue: `${Name} costs ${cash(V)}. After $2$ years of declining-balance depreciation it is worth ${cash(S)}. Find the yearly rate of depreciation.`, ...amount(p, '%'), worked: `$(1 - r)^2 = \\frac{${S}}{${V}} = ${round(S / V, 6)}$\n$1 - r = \\sqrt{${round(S / V, 6)}} = ${base(p)}$\n$r = 1 - ${base(p)} = ${p / 100}$, which is $${p}$%` } : null;
        },
        function belowValue(rng) {
            const { V, Name } = thing(rng, 'below'), p = rc(rng, [15, 20, 25, 30]), k = ri(rng, 3, 7), a = keep(V, p, k - 1), b = keep(V, p, k), s = V > 10000 ? 500 : 50, T = Math.round((b + (a - b) * 0.5) / s) * s;
            return T > b * 1.01 && T < a * 0.99 ? { clue: `${Name} is bought for ${cash(V)} and depreciates at ${n(p)}% p.a. by the declining-balance method. After how many whole years is it first worth less than ${cash(T)}?`, ...amount(k, ' years'), worked: `Try values of $n$ in $${V} \\times ${base(p)}^n$\n$${V} \\times ${base(p)}^{${k - 1}} ${toCent(a)}$, which is still more\n$${V} \\times ${base(p)}^{${k}} ${toCent(b)}$, so $${k}$ years` } : null;
        },
        function twoRates(rng) {
            const V = 1000 * ri(rng, 22, 60), p = rc(rng, [20, 22, 25]), q = rc(rng, [10, 12, 15]), k = ri(rng, 2, 5), v = V * base(p) * base(q) ** k;
            return payable(v) ? { clue: `A new car costs ${cash(V)}. It loses ${n(p)}% of its value in the first year and ${n(q)}% in each year after that. Find its value after ${n(k + 1)} years${nearCent(v)}.`, ...paid(v), worked: `First year: $${V} \\times ${base(p)} = ${cents(V * base(p))}$\nThere are $${k}$ more years at $${q}$%\n$${cents(V * base(p))} \\times ${base(q)}^${k} ${toCent(v)}$` } : null;
        },
    ],
};

// ── Reducing-balance loans ──────────────────────────────────────────────────────
const LOANS = [['a car', 8000, 30000, 1000, [6, 7.2, 8.4, 9], [24, 60]], ['a home', 300000, 700000, 10000, [4.8, 5.4, 6], [300, 360]], ['a motorbike', 5000, 15000, 500, [7.2, 8.4, 9.6], [24, 48]], ['a kitchen renovation', 15000, 50000, 1000, [6, 7.2, 8.4], [48, 84]], ['a caravan', 20000, 60000, 1000, [7.2, 8.4, 9], [60, 84]]];
/** A loan with monthly payments: { P, p, r, R (a payment that pays it off), rows of the table }. */
function loan(rng, key, months) {
    const [what, a, b, s, ps, [m1, m2]] = rcFresh(rng, LOANS, `s12 loan ${key}`), P = step(rng, a, b, s), p = rc(rng, ps), r = round(p / 1200, 6), T = 12 * ri(rng, m1 / 12, m2 / 12);
    const R = Math.ceil(P * r / (1 - (1 + r) ** -T) / 10) * 10, rows = ledger(P, r, months, () => -R);
    return rows.every(x => x.clear) ? { what, P, p, r, R, T, rows } : null;
}
const HEAD = ['Month', 'Start ($)', 'Interest ($)', 'Payment ($)', 'End ($)'];
/** The table of a loan with some cells left out: gap(row, column) says what to print there instead. */
const loanTable = (L, gap = () => null, head = HEAD) => table(head, L.rows.map((x, i) => [String(i + 1), ...[x.start, x.interest, -x.change, x.end].map((v, j) => gap(i, j) ?? String(v))]));
const BLANK = '\u00a0'.repeat(6);
const LOAN = (most) => ({
    Easy: [
        function monthInterest(rng) {
            const L = loan(rng, 'interest', 1);
            return L && { clue: `The balance of a loan for ${L.what} is ${cash(L.P)}. Interest is ${n(L.p)}% p.a., charged monthly. Find the interest for one month${nearCent(L.P * L.r)}.`, ...paid(L.P * L.r), worked: `$r = ${round(L.p / 100, 4)} \\div 12 = ${L.r}$. $${L.P} \\times ${L.r} ${toCent(L.P * L.r)}$` };
        },
        function endBalance(rng) {
            const L = loan(rng, 'end', 1), x = L?.rows[0];
            return L && { clue: `A loan starts a month at ${cash(L.P)}. Interest of ${cash(x.interest)} is added, then a payment of ${cash(L.R)} is made. What is owed at the end of the month?`, ...cashAnswer(x.end), worked: `$${L.P} + ${x.interest} - ${L.R} = ${cashTex(x.end)}$` };
        },
        function totalRepaid(rng) {
            const L = loan(rng, 'total', 1);
            return L && { clue: `A loan for ${L.what} is repaid with ${n(L.T)} monthly payments of ${cash(L.R)}. How much is paid altogether?`, ...cashAnswer(L.T * L.R), worked: `$${L.T} \\times ${L.R} = ${cashTex(L.T * L.R)}$` };
        },
        function monthlyRate(rng) {
            const L = loan(rng, 'rate', 1);
            return L && { clue: `A loan charges ${n(L.p)}% p.a., added monthly. Find the rate for one month, as a percentage.`, ...amount(round(L.p / 12, 4), '%'), worked: `$${L.p} \\div 12 = ${round(L.p / 12, 4)}$` };
        },
        function offThePrincipal(rng) {
            const L = loan(rng, 'principal', 1), x = L?.rows[0];
            return L && x.interest < L.R ? { clue: `A payment of ${cash(L.R)} is made on a loan. Interest for the month is ${cash(x.interest)}. By how much does the payment reduce what is owed?`, ...cashAnswer(cents(L.R - x.interest)), worked: `$${L.R} - ${x.interest} = ${cashTex(cents(L.R - x.interest))}$` } : null;
        },
    ],
    Medium: [
        function tableCell(rng) {
            const L = loan(rng, 'cell', 2), j = rc(rng, [1, 3]), x = L?.rows[1];
            return L && { clue: `The table shows a loan at ${n(L.p)}% p.a. with interest charged monthly. Find the missing value.`, ...cashAnswer(j === 1 ? x.interest : x.end), worked: j === 1 ? `$${x.start} \\times ${L.r} ${toCent(x.start * L.r)}$` : `$${x.start} + ${x.interest} - ${L.R} = ${cashTex(x.end)}$`, diagram: loanTable(L, (i, k) => (i === 1 && k === j ? '?' : i === 1 && j === 1 && k === 3 ? '' : null)) };
        },
        function twoMonths(rng) {
            const L = loan(rng, 'two', 2), [a, b] = L?.rows ?? [];
            return L && { clue: `A loan of ${cash(L.P)} for ${L.what} is charged ${n(L.p)}% p.a., added monthly. Payments of ${cash(L.R)} are made at the end of each month. How much is owed after $2$ months? Round each amount to the nearest cent.`, ...cashAnswer(b.end), worked: `Month 1: $${L.P} + ${a.interest} - ${L.R} = ${a.end}$. Month 2: $${a.end} + ${b.interest} - ${L.R} = ${cashTex(b.end)}$` };
        },
        function interestOverLife(rng) {
            const L = loan(rng, 'life', 1);
            return L && L.T * L.R > L.P ? { clue: `A loan of ${cash(L.P)} for ${L.what} is repaid with ${n(L.T)} monthly payments of ${cash(L.R)}. How much interest is paid?`, ...cashAnswer(L.T * L.R - L.P), worked: `$${L.T} \\times ${L.R} = ${L.T * L.R}$. $${L.T * L.R} - ${L.P} = ${cashTex(L.T * L.R - L.P)}$` } : null;
        },
        function sheetFormula(rng) {
            const L = loan(rng, 'sheet', 2), x = L?.rows[1];
            return L && { clue: `This spreadsheet shows a loan. Cell E5 holds the formula =B5+C5-D5. What value does it show?`, ...amount(x.end), worked: `$${x.start} + ${x.interest} - ${L.R} = ${x.end}$`, diagram: sheet(null, [['Rate', L.r, '', '', ''], ['', '', '', '', ''], ['Month', 'Start', 'Interest', 'Payment', 'End'], ...L.rows.map((q, i) => [i + 1, q.start, q.interest, L.R, i ? '?' : q.end])].slice(0)) };
        },
        function whyMore(rng) {
            const L = loan(rng, 'why', 1);
            return L && { ...mcq(rng, `In each month of a reducing-balance loan, the payment stays the same but the interest gets smaller. Why?`, ['Interest is charged on what is still owed, which is falling', 'The interest rate falls each month', 'The bank rounds the interest down', 'The payments get larger']), worked: 'Each payment is more than the interest, so the balance falls and so does the interest on it' };
        },
        function dearestLoan(rng) {
            const P = 1000 * ri(rng, 10, 40), a = ri(rng, 3, 4), b = a + ri(rng, 1, 3), f = (y, p) => Math.ceil(P * p / 1200 / (1 - (1 + p / 1200) ** (-12 * y)) / 5) * 5, A = f(a, 7.2), B = f(b, 7.2);
            return { clue: `A loan of ${cash(P)} can be repaid with ${n(12 * a)} monthly payments of ${cash(A)} or ${n(12 * b)} monthly payments of ${cash(B)}. How much more does the longer loan cost altogether?`, ...cashAnswer(12 * b * B - 12 * a * A), worked: `$${12 * a} \\times ${A} = ${12 * a * A}$ and $${12 * b} \\times ${B} = ${12 * b * B}$. $${12 * b * B} - ${12 * a * A} = ${cashTex(12 * b * B - 12 * a * A)}$` };
        },
    ],
    Hard: [
        function severalMonths(rng) {
            const L = loan(rng, 'several', most), e = L?.rows;
            return L && { clue: `A loan of ${cash(L.P)} is charged ${n(L.p)}% p.a., added monthly, and ${cash(L.R)} is repaid at the end of each month. Complete the table. What is owed after ${n(most)} months? Round each amount to the nearest cent.`, ...cashAnswer(e.at(-1).end), worked: e.map(x => `$${x.start} + ${x.interest} - ${L.R} = ${cashTex(x.end)}$`).join('\n'), diagram: loanTable(L, (i, j) => (i === most - 1 && j === 3 ? '?' : i || j === 1 || j === 3 ? BLANK : null)), answerDiagram: loanTable(L) };
        },
        function lumpSum(rng) {
            const L = loan(rng, 'lump', 1), X = L && 100 * ri(rng, 3, 20);
            if (!L || X > L.P / 4) return null;
            const a = L.rows[0], s = cents(a.end - X), i = s * L.r, e = cents(s + cents(i) - L.R);
            return payable(i) ? { clue: `A loan of ${cash(L.P)} is charged ${n(L.p)}% p.a., added monthly, with payments of ${cash(L.R)} at the end of each month. An extra ${cash(X)} is paid with the first payment. How much is owed after $2$ months? Round each amount to the nearest cent.`, ...cashAnswer(e), worked: `Month 1: $${L.P} + ${a.interest} - ${L.R} - ${X} = ${s}$\nInterest for month 2: $${s} \\times ${L.r} ${toCent(i)}$\n$${s} + ${inCents(i)} - ${L.R} = ${cashTex(e)}$` } : null;
        },
        function interestSaved(rng) {
            const L = loan(rng, 'saved', 1), y = L && ri(rng, 1, 4), R2 = L && L.R + 10 * ri(rng, 4, 20), T2 = L && L.T - 12 * y, d = L && L.T * L.R - T2 * R2;
            return L && T2 > 11 && d > 100 ? { clue: `A loan of ${cash(L.P)} is repaid with ${n(L.T)} monthly payments of ${cash(L.R)}. If ${cash(R2)} is paid each month instead, it takes ${n(T2)} payments. How much interest is saved?`, ...cashAnswer(d), worked: `First plan: $${L.T} \\times ${L.R} = ${cashTex(L.T * L.R)}$\nSecond plan: $${T2} \\times ${R2} = ${cashTex(T2 * R2)}$\nThe amount borrowed is the same, so $${L.T * L.R} - ${T2 * R2} = ${cashTex(d)}$ is saved` } : null;
        },
        function findRate(rng) {
            const L = loan(rng, 'find rate', 1), x = L?.rows[0];
            return L && isCents(L.P * L.r) ? { clue: `The table shows the first month of a loan with interest charged monthly. Find the yearly interest rate.`, ...amount(L.p, '% p.a.'), worked: `Rate for a month: $${x.interest} \\div ${L.P} = ${L.r}$\n$${L.r} \\times 12 = ${round(L.p / 100, 4)}$\nThis is $${L.p}$%`, diagram: loanTable(L) } : null;
        },
        function interestInTwo(rng) {
            const L = loan(rng, 'interest two', 2), [a, b] = L?.rows ?? [];
            return L && { clue: `A loan of ${cash(L.P)} is charged ${n(L.p)}% p.a., added monthly. Payments of ${cash(L.R)} are made at the end of each month. In total, how much of the first two payments goes to interest? Round each month's interest to the nearest cent.`, ...cashAnswer(cents(a.interest + b.interest)), worked: `Month 1 interest: $${L.P} \\times ${L.r} ${toCent(L.P * L.r)}$, which leaves $${L.P} + ${a.interest} - ${L.R} = ${cashTex(a.end)}$\nMonth 2 interest: $${a.end} \\times ${L.r} ${toCent(a.end * L.r)}$\n$${a.interest} + ${b.interest} = ${cashTex(cents(a.interest + b.interest))}$` };
        },
        function payLater(rng) {
            const what = rcFresh(rng, ['shoes', 'a phone', 'a bike', 'a jacket', 'a games console'], 's12 bnpl'), P = 20 * ri(rng, 8, 40), k = 4, f = rc(rng, [7, 8, 10]), m = ri(rng, 1, 3), a = rc(rng, [4.95, 6, 7.5]), v = cents(P + f * m + a * 2);
            return { clue: `${pickName(rng)} buys ${what} for ${cash(P)} on a buy now, pay later plan with ${n(k)} equal payments. The plan costs ${cash(a)} a month for $2$ months, and each late payment costs ${cash(f)}. If ${m === 1 ? 'one payment is' : `${n(m)} payments are`} late, what percentage is added to the price, to 1 decimal place?`, ...((x) => ({ answer: x.toFixed(1).replace(/\.0$/, ''), answerDisplay: `$${x.toFixed(1).replace(/\.0$/, '')}$%` }))((v - P) / P * 100), worked: `Fees: $2 \\times ${a} + ${m} \\times ${f} = ${cents(v - P)}$\nThe price is $${P}$\n$\\frac{${cents(v - P)}}{${P}} \\times 100 ${eq((v - P) / P * 100, round((v - P) / P * 100, 1))} ${((v - P) / P * 100).toFixed(1).replace(/\.0$/, '')}$`, _edge: onEdge((v - P) / P * 100, 1) };
        },
    ],
});

// ── Credit cards ────────────────────────────────────────────────────────────────
const SHOPS = ['Groceries', 'Fuel', 'Clothing', 'Phone bill', 'Cinema', 'Hardware', 'Cafe', 'Pharmacy', 'Books', 'Pet food'];
const RATES = [13.99, 17.99, 18.5, 19.99, 20.99, 21.9];
const daily = (p) => `\\frac{${round(p / 100, 6)}}{365}`;
const owing = (P, p, d) => P * (1 + p / 36500) ** d;
const statement = (rng, k) => shuffled(rng, SHOPS).slice(0, k).map(s => [s, cents(step(rng, 12, 240, 0.05))]);
const CARDS = {
    Easy: [
        function totalSpent(rng) {
            const S = statement(rng, 4), v = cents(S.reduce((a, x) => a + x[1], 0));
            return { clue: 'The table shows the purchases on a credit card statement. Find the total.', ...cashAnswer(v), worked: `$${S.map(x => x[1]).join(' + ')} = ${cashTex(v)}$`, diagram: table(['Purchase', 'Amount ($)'], S.map(([a, b]) => [a, b.toFixed(2)])) };
        },
        function dailyRate(rng) {
            const p = rc(rng, RATES), v = p / 365;
            return onEdge(v, 4) ? null : { clue: `A credit card charges ${n(p)}% p.a. Find the daily rate, as a percentage to 4 decimal places. Use $365$ days in a year.`, answer: v.toFixed(4), answerDisplay: `$${v.toFixed(4)}$%`, worked: `$${p} \\div 365 ${eq(v, round(v, 4))} ${v.toFixed(4)}$` };
        },
        function interestFree(rng) {
            const d = ri(rng, 3, 25), free = rc(rng, [44, 45, 55]), k = ri(rng, d + 1, 30);
            return { clue: `A credit card has up to ${n(free)} days interest free, counted from the first day of the statement period. ${pickName(rng)} buys something when ${n(k)} of those days have passed. How many interest-free days are left?`, ...amount(free - k, ' days'), worked: `$${free} - ${k} = ${free - k}$` };
        },
        function newBalance(rng) {
            const b = step(rng, 200, 2400, 0.05), s = step(rng, 80, 900, 0.05), r = 10 * ri(rng, 5, 18), i = step(rng, 3, 38, 0.05), v = cents(b + s + i - r);
            return r < b ? { clue: `A card statement shows an opening balance of ${cash(cents(b))}, purchases of ${cash(cents(s))}, interest of ${cash(cents(i))} and a payment of ${cash(r)}. Find the closing balance.`, ...cashAnswer(v), worked: `$${cents(b)} + ${cents(s)} + ${inCents(i)} - ${r} = ${cashTex(v)}$` } : null;
        },
        function whenFree(rng) {
            const p = rc(rng, RATES);
            return { ...mcq(rng, `A credit card charges ${n(p)}% p.a. and has an interest-free period. When is no interest charged on purchases?`, ['When the whole balance is paid by the due date', 'When the minimum payment is made on time', 'In the first year of the card', 'When less than half of the limit is used']), worked: 'The interest-free period only helps when nothing is left owing after the due date' };
        },
    ],
    Medium: [
        function minimumPayment(rng) {
            const b = 10 * ri(rng, 20, 400), p = rc(rng, [2, 2.5, 3]), f = rc(rng, [20, 25, 30]), v = cents(b * p / 100);
            return { clue: `The minimum payment on a credit card is ${n(p)}% of the balance or ${cash(f)}, whichever is greater. Find the minimum payment on a balance of ${cash(b)}.`, ...cashAnswer(Math.max(v, f)), worked: `$${p / 100} \\times ${b} = ${cashTex(v)}$, which is ${v > f ? 'more' : v < f ? 'less' : 'the same'} than $${cashTex(f)}$. Pay $${cashTex(Math.max(v, f))}$`.replace('the same than', 'the same as') };
        },
        function compoundDays(rng) {
            const P = step(rng, 200, 4000, 10), p = rc(rng, RATES), d = ri(rng, 12, 60), v = owing(P, p, d);
            return payable(v) ? { clue: `${cash(P)} is owed on a credit card that charges ${n(p)}% p.a., compounded daily. How much is owed after ${n(d)} days, to the nearest cent? Use $365$ days in a year.`, ...paid(v), worked: `$${P} \\times \\left(1 + ${daily(p)}\\right)^{${d}} ${toCent(v)}$` } : null;
        },
        function interestDays(rng) {
            const P = step(rng, 200, 4000, 10), p = rc(rng, RATES), d = ri(rng, 12, 45), v = owing(P, p, d);
            return payable(v) ? { clue: `A purchase of ${cash(P)} on a credit card is paid off after ${n(d)} days. Interest of ${n(p)}% p.a. is compounded daily from the day of purchase. How much interest is charged, to the nearest cent? Use $365$ days in a year.`, ...paid(cents(v) - P), worked: `Owed: $${P} \\times \\left(1 + ${daily(p)}\\right)^{${d}} ${toCent(v)}$. $${inCents(v)} - ${P} = ${cashTex(cents(cents(v) - P))}$` } : null;
        },
        function cashAdvance(rng) {
            const P = 50 * ri(rng, 2, 20), f = rc(rng, [2, 2.5, 3]), i = cents(step(rng, 1.5, 12, 0.05)), v = cents(P * (1 + f / 100) + i);
            return { clue: `${pickName(rng)} takes ${cash(P)} in cash from a credit card. The fee is ${n(f)}% of the amount, and ${cash(i)} in interest is charged before it is paid back. Find the total repaid.`, ...cashAnswer(v), worked: `The fee is $${f / 100} \\times ${P} = ${cents(P * f / 100)}$. $${P} + ${cents(P * f / 100)} + ${i} = ${cashTex(v)}$` };
        },
        function utilised(rng) {
            const L = 1000 * ri(rng, 2, 12), b = 50 * ri(rng, 6, 30), s = 10 * ri(rng, 5, 60), r = 10 * ri(rng, 5, 30);
            return b + s - r < L && r < b ? { clue: `A credit card has a limit of ${cash(L)} and a balance of ${cash(b)}. After a payment of ${cash(r)} and purchases of ${cash(s)}, how much credit is still available?`, ...cashAnswer(L - b + r - s), worked: `The balance is $${b} - ${r} + ${s} = ${b - r + s}$. $${L} - ${b - r + s} = ${cashTex(L - b + r - s)}$` } : null;
        },
    ],
    Hard: [
        function cardOrLoan(rng) {
            const P = 500 * ri(rng, 4, 16), p = rc(rng, RATES), q = rc(rng, [7.2, 8.4, 9.6]), f = rc(rng, [50, 80, 100]), a = owing(P, p, 365), b = P * (1 + q / 1200) ** 12, A = cents(cents(a) - P), B = cents(cents(b) - P + f);
            return payable(a, b) && Math.abs(A - B) > 5 ? { clue: `${pickName(rng)} needs ${cash(P)} for a year and will pay it all back at the end. A credit card charges ${n(p)}% p.a., compounded daily ($365$ days). A personal loan charges ${n(q)}% p.a., compounded monthly, plus a fee of ${cash(f)}. Which costs less, and by how much, to the nearest cent?`, ...say(`The ${A < B ? 'card' : 'loan'}, by ${cash(cents(Math.abs(A - B)))}`), worked: `Card: $${P} \\times \\left(1 + ${daily(p)}\\right)^{365} - ${P} \\approx ${cashTex(A)}$\nLoan: $${P} \\times ${round(1 + q / 1200, 6)}^{12} - ${P} + ${f} \\approx ${cashTex(B)}$\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${cashTex(cents(Math.abs(A - B)))}$` } : null;
        },
        function partPayment(rng) {
            const P = step(rng, 600, 4000, 10), p = rc(rng, RATES), d = ri(rng, 20, 31), e = ri(rng, 20, 31), v = owing(P, p, d), X = 50 * ri(rng, 3, 10), w = owing(cents(cents(v) - X), p, e);
            return payable(v, w) && X < P / 2 ? { clue: `${cash(P)} is owed on a card that charges ${n(p)}% p.a., compounded daily ($365$ days in a year). After ${n(d)} days, ${cash(X)} is paid. How much is owed ${n(e)} days after that? Round each amount to the nearest cent.`, ...paid(w), worked: `After $${d}$ days: $${P} \\times \\left(1 + ${daily(p)}\\right)^{${d}} ${toCent(v)}$\nAfter the payment: $${inCents(v)} - ${X} = ${cents(cents(v) - X)}$\n$${cents(cents(v) - X)} \\times \\left(1 + ${daily(p)}\\right)^{${e}} ${toCent(w)}$` } : null;
        },
        function countTheDays(rng) {
            const [m, len, next] = rc(rng, [['March', 31, 'April'], ['April', 30, 'May'], ['June', 30, 'July'], ['August', 31, 'September'], ['October', 31, 'November']]), a = ri(rng, 4, 24), b = ri(rng, 3, 25), d = len - a + b, P = step(rng, 200, 3000, 10), p = rc(rng, RATES), v = owing(P, p, d);
            return payable(v) ? { clue: `A purchase of ${cash(P)} is made on $${a}$ ${m} and paid off on $${b}$ ${next}. The card charges ${n(p)}% p.a., compounded daily ($365$ days in a year). Count the day of purchase but not the day of payment. How much is paid, to the nearest cent?`, ...paid(v), worked: `Days in ${m}: $${len} - ${a} + 1 = ${len - a + 1}$. Days in ${next}: $${b - 1}$\nTotal: $${len - a + 1} + ${b - 1} = ${d}$ days\n$${P} \\times \\left(1 + ${daily(p)}\\right)^{${d}} ${toCent(v)}$` } : null;
        },
        function minimumTrap(rng) {
            const b = 100 * ri(rng, 10, 50), p = rc(rng, [18, 19.8, 21, 21.6]), i = cents(b * p / 1200), m = Math.ceil(i / 5) * 5 + 5 * ri(rng, 1, 4);
            return isCents(b * p / 1200) ? { clue: `${cash(b)} is owed on a credit card. This month's interest is ${n(p)}% p.a. for one-twelfth of a year. The minimum payment is ${cash(m)}. What percentage of the payment goes to interest, to the nearest whole number?`, ...amount(Math.round(i / m * 100), '%'), worked: `Interest: $${b} \\times ${round(p / 100, 4)} \\div 12 = ${cashTex(i)}$\nThe payment is $${cashTex(m)}$\n$\\frac{${i}}{${m}} \\times 100 ${eq(i / m * 100, Math.round(i / m * 100))} ${Math.round(i / m * 100)}$`, _edge: onEdge(i / m * 100, 0) } : null;
        },
        function wholeStatement(rng) {
            const S = statement(rng, 3), o = 50 * ri(rng, 4, 20), i = cents(step(rng, 4, 20, 0.05)), r = 50 * ri(rng, 2, 4), t = cents(S.reduce((a, x) => a + x[1], 0)), c = cents(o + t + i - r), v = c * 0.03;
            return r < o && payable(v) ? { clue: `The table shows a credit card statement. The minimum payment is ${n(3)}% of the closing balance. Find the minimum payment${nearCent(v)}.`, ...paid(v), worked: `Purchases: $${S.map(x => x[1]).join(' + ')} = ${t}$\nClosing balance: $${o} + ${t} + ${i} - ${r} = ${c}$\n$0.03 \\times ${c} ${toCent(v)}$`, diagram: table(['Item', 'Amount ($)'], [['Opening balance', o.toFixed(2)], ...S.map(([a, b]) => [a, b.toFixed(2)]), ['Interest', i.toFixed(2)], ['Payment received', r.toFixed(2)]]) } : null;
        },
    ],
};

/** Kinds that mark a value on a rounding edge are drawn again. */
const clean = (T) => Object.fromEntries(Object.entries(T).map(([d, list]) => [d, list.map(k => ({ [k.name]: (rng) => { const q = k(rng); if (!q || q._edge) return null; delete q._edge; return q; } })[k.name])]));
// ── Further kinds: each level has six or more, as the plan asks (both courses use these tables) ──
const STRAIGHT_MORE = {
    Easy: [
        function zeroYears(rng) {
            const { Name } = thing(rng, 'zero'), D = rc(rng, [500, 1000, 2000]), k = ri(rng, 4, 9), V = D * k;
            return { clue: `${Name} costs ${cash(V)} and loses ${cash(D)} in value each year, in a straight line. After how many years is it worth nothing?`, ...amount(k, ' years'), worked: `$${V} \\div ${D} = ${k}$` };
        },
    ],
    Medium: [
        function percentLoss(rng) {
            const k = rc(rng, [4, 5, 8, 10]), p = round(100 / k, 2);
            return { clue: `${pickName(rng)} buys a machine that depreciates in a straight line to nothing over ${n(k)} years. What percentage of its cost does it lose each year?`, ...amount(p, '%'), worked: `$100 \\div ${k} = ${p}$` };
        },
    ],
    Hard: [
        function whenZero(rng) {
            const { Name } = thing(rng, 'zero two'), D = rc(rng, [500, 1000, 2000]), k = ri(rng, 7, 10), V = D * k, a = ri(rng, 1, 3), b = a + ri(rng, 1, 3);
            return { clue: `${Name} depreciates in a straight line. It is worth ${cash(V - D * a)} after ${a === 1 ? 'one year' : `${n(a)} years`} and ${cash(V - D * b)} after ${n(b)} years. After how many years will it be worth nothing?`, ...amount(k, ' years'), worked: `From year $${a}$ to year $${b}$ it loses $${V - D * a} - ${V - D * b} = ${D * (b - a)}$\nEach year: $${D * (b - a)} \\div ${b - a} = ${D}$\n$${V - D * a} \\div ${D} = ${k - a}$ more years, so $${a} + ${k - a} = ${k}$` };
        },
    ],
};
const DECLINING_MORE = {
    Easy: [
        function firstLoss(rng) {
            const { V, Name } = thing(rng, 'first loss'), p = rc(rng, [10, 12.5, 15, 20, 25]), d = V * p / 100;
            return payable(d) ? { clue: `${Name} costs ${cash(V)} and depreciates at ${n(p)}% p.a. by the declining-balance method. How much value does it lose in the first year?`, ...paid(d), worked: `$${V} \\times ${round(p / 100, 4)} ${toCent(d)}$` } : null;
        },
    ],
    Medium: [
        function costFromYearOne(rng) {
            const { V, Name } = thing(rng, 'year one cost'), p = rc(rng, [10, 15, 20, 25]), A = keep(V, p, 1);
            return isCents(A) ? { clue: `${Name} depreciates at ${n(p)}% p.a. by the declining-balance method. After one year it is worth ${cash(A)}. What did it cost?`, ...cashAnswer(V), worked: `$${A} \\div ${base(p)} = ${cashTex(V)}$` } : null;
        },
    ],
    Hard: [
        function changeMethod(rng) {
            const { V, Name } = thing(rng, 'change method'), p = rc(rng, [10, 20, 25]), s = V > 10000 ? 500 : 50, D = s * ri(rng, 1, 3), v2 = keep(V, p, 2), v = cents(v2 - 2 * D);
            return payable(v) && v2 - 2 * D > V * 0.05 ? { clue: `${Name} costs ${cash(V)}. For the first 2 years it depreciates at ${n(p)}% p.a. by the declining-balance method. After that it loses ${cash(D)} a year in a straight line. What is it worth after ${n(4)} years${nearCent(v)}?`, ...paid(v), worked: `After 2 years: $${V} \\times ${base(p)}^{2} ${toCent(v2)}$\nThen $2 \\times ${D} = ${2 * D}$ is lost\n$${inCents(v2)} - ${2 * D} ${toCent(v)}$` } : null;
        },
    ],
};
const LOAN_MORE = {
    Easy: [
        function yearsOfLoan(rng) {
            const L = loan(rng, 'years', 1);
            return L && { clue: `A loan for ${L.what} is repaid with ${n(L.T)} monthly payments. How many years does the loan last?`, ...amount(L.T / 12, ' years'), worked: `$${L.T} \\div 12 = ${L.T / 12}$` };
        },
    ],
};
const CARDS_MORE = {
    Easy: [
        function usedPercent(rng) {
            const L = 1000 * ri(rng, 2, 10), k = rc(rng, [10, 20, 25, 40, 50]), b = L * k / 100;
            return { clue: `A credit card has a limit of ${cash(L)} and a balance of ${cash(b)}. What percentage of the limit is used?`, ...amount(k, '%'), worked: `$${b} \\div ${L} \\times 100 = ${k}$` };
        },
    ],
    Medium: [
        function monthlyCharge(rng) {
            const b = 100 * ri(rng, 5, 60), p = rc(rng, [12, 18, 19.8, 21]), i = cents(b * p / 1200), r = 50 * ri(rng, 1, 4);
            return r < b ? { clue: `${cash(b)} is owed on a card at ${n(p)}% p.a., charged monthly. A payment of ${cash(r)} is made after the interest is added. What is owed now?`, ...cashAnswer(cents(b + i - r)), worked: `Interest: $${b} \\times ${round(p / 1200, 6)} = ${cashTex(i)}$\n$${b} + ${i} - ${r} = ${cashTex(cents(b + i - r))}$` } : null;
        },
    ],
    Hard: [
        function minimumReverse(rng) {
            const C = 100 * ri(rng, 10, 90), M = 3 * C / 100;
            return { clue: `A credit card's minimum payment is the greater of ${n(3)}% of the closing balance and ${cash(25)}. The minimum payment is ${cash(M)}. What is the closing balance?`, ...cashAnswer(C), worked: `$${M}$ is more than $\\$25$, so the percentage rule applies\n$${M} \\div 0.03 = ${cashTex(C)}$` };
        },
    ],
};
const STRAIGHT_ALL = merged(STRAIGHT, STRAIGHT_MORE), DECLINING_ALL = merged(DECLINING, DECLINING_MORE), CARDS_ALL = merged(CARDS, CARDS_MORE);
const LOAN_ALL = (most) => merged(LOAN(most), LOAN_MORE);

export const LOANS_1 = { straight: clean(STRAIGHT_ALL), declining: DECLINING_ALL, loans: clean(LOAN_ALL(3)), cards: clean(CARDS_ALL) };
export const LOANS_2 = { depreciation: clean(merged(STRAIGHT_ALL, DECLINING_ALL)), loans: clean(LOAN_ALL(4)), cards: clean(CARDS_ALL) };
