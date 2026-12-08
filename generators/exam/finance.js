// generators/exam/finance.js — exam-style Financial Maths variants (see ./index.js for the contract).
// Earning money (salary, piecework, wages, commission), resident income tax and the Medicare
// levy, and interest variants, modelled on the school's Year 9 / Year 10 Core assessment tasks.

import { ri, rc, pickName, round, money, mcq } from '../genUtils.js';

// Whole amounts are written without thousands separators in clues (as the other money clues are),
// so every dollar figure reads as one number.
const grp = (n) => String(n);
// A dollar amount inside a clue, as maths: $\$24.50$, $\$52\,000$.
const mon = (n) => `$\\$${Number.isInteger(n) ? grp(n) : money(n)}$`;

// ── Resident tax table (no financial year named) ──────────────────────────────
// Brackets as printed in the table. Tax = base + rate × (income − threshold).
const BRACKETS = [
    { from: 18201, base: 0, thr: 18200, rate: 0.16 },
    { from: 45001, base: 4288, thr: 45000, rate: 0.30 },
    { from: 135001, base: 31288, thr: 135000, rate: 0.37 },
    { from: 190001, base: 51638, thr: 190000, rate: 0.45 },
];
// Three columns keep the table within the diagram canvas: tax = base tax + cents per $1 over
// the lower end of the band (the cents apply to each dollar above that lower figure).
const TAX_ROWS = [
    ['0 to 18 200', '0', '0'],
    ['18 200 to 45 000', '0', '16'],
    ['45 000 to 135 000', '4 288', '30'],
    ['135 000 to 190 000', '31 288', '37'],
    ['190 000 and over', '51 638', '45'],
];
const taxTable = () => ({
    type: 'table', essential: true,
    head: ['Taxable income ($)', 'Base tax', 'Cents per $1 over'],
    rows: TAX_ROWS.map(r => [...r]),
});
function bracketOf(x) {
    let b = null;
    for (const c of BRACKETS) if (x >= c.from) b = c;
    return b;
}
// Income tax on a whole-dollar taxable income (exact to the cent).
export function residentTax(x) {
    if (x <= 18200) return 0;
    const b = bracketOf(x);
    return round(b.base + b.rate * (x - b.thr), 2);
}
const medicare = (x) => round(0.02 * x, 2);
const taxWorked = (x) => {
    if (x <= 18200) return `$${x}$ is in the nil band, so the tax is $\\$0$`;
    const b = bracketOf(x);
    return `$${b.base} + ${money(b.rate)} \\times (${x} - ${b.thr}) = \\$${money(residentTax(x))}$`;
};

// ── income-types (exclusive, both stages) ─────────────────────────────────────
// Easy: wage × hours, piecework × items, or identify the income type (MC).
// Medium: annual salary → week / fortnight / month; hourly rate from earnings;
//         proportional piecework. Hard: compare two jobs; items with a base wage;
//         fortnightly pay → weekly pay through the annual salary.

const INCOME_TYPES = ['Hourly wage', 'Salary', 'Commission', 'Piecework'];
function incomeScenario(rng, n) {
    const k = ri(rng, 0, 3);
    if (k === 0) {
        const r = rc(rng, [18.5, 21, 22.5, 24, 26.5, 28, 30.5]);
        return { type: 'Hourly wage', text: rc(rng, [
            `${n} is paid ${mon(r)} for every hour worked at a bakery.`,
            `${n} is paid ${mon(r)} per hour for shifts at a bakery.`,
            `For each hour ${n} spends stocking shelves, ${n} is paid ${mon(r)}.`,
        ]) };
    }
    if (k === 1) {
        const S = rc(rng, [48000, 52000, 56500, 61000, 65000, 72000]);
        return { type: 'Salary', text: rc(rng, [
            `${n} has a fixed salary of ${mon(S)} per year, paid in equal fortnightly amounts whatever hours are worked.`,
            `${n} is employed on a yearly salary of ${mon(S)}, paid every fortnight.`,
        ]) };
    }
    if (k === 2) {
        const p = rc(rng, [2, 3, 4, 5, 8, 10]);
        return { type: 'Commission', text: rc(rng, [
            `${n} earns $${p}\\%$ of the value of every car sold at a dealership.`,
            `${n} receives $${p}\\%$ of the sales made at a car yard, and no other pay.`,
        ]) };
    }
    const r = rc(rng, [2.5, 3.75, 4.2, 5, 6.5]);
    return { type: 'Piecework', text: rc(rng, [
        `${n} is paid ${mon(r)} for every bag of apples picked on a farm.`,
        `On a farm, ${n} is paid ${mon(r)} for each bag of apples picked.`,
    ]) };
}

function incomeEasy(rng) {
    const k = ri(rng, 0, 2);
    const n = pickName(rng);
    if (k === 0) {
        const r = rc(rng, [18.5, 21, 22.5, 24.5, 26, 28.5, 30]);
        const h = ri(rng, 12, 38);
        const pay = round(r * h, 2);
        const lead = rc(rng, [
            `${n} is paid ${mon(r)} per hour and works $${h}$ hours in a week. Find ${n}'s gross pay for the week.`,
            `Find the gross weekly pay of an employee who works $${h}$ hours at ${mon(r)} per hour.`,
            `At ${mon(r)} per hour, ${n} works $${h}$ hours this week. What is the gross pay?`,
            `Calculate the gross wage for a week of $${h}$ hours at ${mon(r)} per hour.`,
            `${n} earns ${mon(r)} for each hour worked. Work out the pay for $${h}$ hours in one week.`,
            `Work out the gross pay for ${n}, who is paid ${mon(r)} per hour and works $${h}$ hours.`,
        ]);
        return {
            clue: lead, answer: money(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${h} \\times ${money(r)} = \\$${money(pay)}$`,
        };
    }
    if (k === 1) {
        const r = rc(rng, [0.75, 1.25, 2.5, 3.75, 4.5, 6.25, 12.5]);
        const items = ri(rng, 15, 90);
        const pay = round(r * items, 2);
        const lead = rc(rng, [
            `${n} is paid ${mon(r)} per dog walked. Find the pay for $${items}$ dogs walked.`,
            `A dog walker is paid ${mon(r)} for each dog walked. How much is earned for $${items}$ dogs?`,
            `Calculate the piecework pay for walking $${items}$ dogs at ${mon(r)} per dog.`,
            `${n} earns ${mon(r)} for every dog walked. Work out the total pay for $${items}$ walks.`,
            `Find the total earnings of a worker paid ${mon(r)} per walk who completes $${items}$ walks.`,
            `At ${mon(r)} per dog walked, what does ${n} earn for $${items}$ dogs?`,
        ]);
        return {
            clue: lead, answer: money(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${items} \\times ${money(r)} = \\$${money(pay)}$`,
        };
    }
    // Identify the income type from a short scenario (multiple choice).
    const sc = incomeScenario(rng, n);
    const others = INCOME_TYPES.filter(t => t !== sc.type);
    const stem = `${sc.text} ${rc(rng, [
        'What type of income is this?',
        'Which income type is described?',
        'Identify the type of income described.',
    ])}`;
    const q = mcq(rng, stem, [sc.type, ...others]);
    return { ...q, worked: `This is ${sc.type.toLowerCase()}, so option ${q.answer} is correct` };
}

function incomeMedium(rng) {
    const k = ri(rng, 0, 2);
    if (k === 0) {
        const S = ri(rng, 40, 140) * 1000 + rc(rng, [0, 500, 250]);
        const [period, div] = rc(rng, [['week', 52], ['fortnight', 26], ['month', 12]]);
        const pay = round(S / div, 2);
        const lead = rc(rng, [
            `Jordan's annual salary is ${mon(S)}. Find Jordan's gross pay per ${period}, to the nearest cent.`,
            `An employee earns a salary of ${mon(S)} per year. Calculate the gross pay per ${period}, to the nearest cent.`,
            `Divide the yearly salary of ${mon(S)} to find the gross pay for one ${period}. Give the answer to the nearest cent.`,
            `A salary of ${mon(S)} per year is paid evenly over the year. Find the amount paid each ${period}, to the nearest cent.`,
            `Find the gross amount paid per ${period} to a worker whose salary is ${mon(S)} a year.`,
            `What is the gross ${period}ly pay for a salary of ${mon(S)} per year? Answer to the nearest cent.`,
        ]);
        return {
            clue: lead, answer: money(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${grp(S)} \\div ${div} = \\$${money(pay)}$`,
        };
    }
    if (k === 1) {
        const E = ri(rng, 120, 900);
        const h = rc(rng, [4, 5, 6, 8, 10, 12, 15, 16, 20]);
        const rate = round(E / h, 2);
        const lead = rc(rng, [
            `Sam earned ${mon(E)} for working $${h}$ hours. Find Sam's pay per hour, to the nearest cent.`,
            `A tutor is paid ${mon(E)} for $${h}$ hours of work. What is the hourly rate, to the nearest cent?`,
            `${mon(E)} was earned in $${h}$ hours. Calculate the earnings per hour, to the nearest cent.`,
            `Find the unit rate of pay per hour for a worker who earns ${mon(E)} in $${h}$ hours.`,
        ]);
        return {
            clue: lead, answer: money(rate), answerDisplay: `$${money(rate)}`,
            worked: `$${grp(E)} \\div ${h} = \\$${money(rate)}$ per hour`,
        };
    }
    // Proportional piecework: the pay for n jobs gives the pay per job.
    const unit = rc(rng, [12.5, 15, 16.5, 18, 22.5, 25, 27.5]);
    const n = ri(rng, 2, 6);
    const P = round(unit * n, 2);
    const k2 = ri(rng, 8, 24);
    const T = round(unit * k2, 2);
    const lead = rc(rng, [
        `A car washer is paid ${mon(P)} for washing $${n}$ cars. How many cars must be washed to earn ${mon(T)}?`,
        `A cleaner earns ${mon(P)} for $${n}$ cars washed. How many cars are needed for total earnings of ${mon(T)}?`,
        `For washing $${n}$ cars, a worker is paid ${mon(P)}. Find the number of cars washed to earn ${mon(T)}.`,
        `At the same rate, $${n}$ cars earn ${mon(P)}. How many cars earn ${mon(T)}?`,
    ]);
    return {
        clue: lead, answer: String(k2), answerDisplay: `$${k2}$ cars`,
        worked: `$\\$${money(unit)}$ per car: $\\$${money(T)} \\div \\$${money(unit)} = ${k2}$ cars`,
    };
}

function incomeHard(rng) {
    const k = ri(rng, 0, 3);
    if (k <= 1) {
        // Compare two jobs for one week and state the difference.
        const salary = k === 0;
        const h = rc(rng, [35, 36, 38, 40]);
        const r = rc(rng, [24.5, 26, 27.5, 29, 31.5, 33]);
        let A, B, aText, aWorked;
        if (salary) {
            const S = rc(rng, [52000, 58500, 61000, 65000, 70000, 74000, 78000]);
            A = round(S / 52, 2); B = round(r * h, 2);
            aText = `Job A pays a salary of ${mon(S)} per year.`;
            aWorked = `Job A: $${grp(S)} \\div 52 = \\$${money(A)}$`;
        } else {
            const p = rc(rng, [3.5, 4, 4.5, 5.25, 6, 7.5]);
            const items = ri(rng, 40, 120);
            A = round(p * items, 2); B = round(r * h, 2);
            aText = `Job A pays ${mon(p)} for each item packed, and $${items}$ items are packed in a week.`;
            aWorked = `Job A: $${items} \\times ${money(p)} = \\$${money(A)}$`;
        }
        if (A === B) return incomeHard(rng);
        const winner = A > B ? 'Job A' : 'Job B';
        const diff = round(Math.abs(A - B), 2);
        const bText = `Job B pays ${mon(r)} per hour for $${h}$ hours each week.`;
        const lead = rc(rng, [
            `${aText} ${bText} Which job pays more each week, and by how much?`,
            `${aText} ${bText} Find which job earns more in a week and the difference, to the nearest cent.`,
            `Compare two jobs. ${aText} ${bText} State which job pays more per week and the amount of the difference.`,
        ]);
        return {
            clue: lead, answer: winner, answerDisplay: `${winner}, by $${money(diff)}`,
            worked: `${aWorked}; Job B: $${h} \\times ${money(r)} = \\$${money(B)}$; difference $= \\$${money(diff)}$`,
        };
    }
    if (k === 2) {
        // Items needed to reach a target weekly pay with a base wage.
        const base = rc(rng, [100, 150, 200, 250, 300]);
        const p = rc(rng, [0.5, 1.25, 2, 2.5, 4]);
        const n = ri(rng, 20, 90);
        const T = round(base + p * n, 2);
        const lead = rc(rng, [
            `A worker is paid a base wage of ${mon(base)} for the week plus ${mon(p)} for each item packed. How many items must be packed to earn ${mon(T)} in the week?`,
            `Each week a packer receives ${mon(base)} plus ${mon(p)} per item. Find the number of items needed for a weekly total of ${mon(T)}.`,
            `A weekly pay of ${mon(T)} comes from a base of ${mon(base)} and ${mon(p)} for each item packed. How many items were packed?`,
            `Packing earns a base of ${mon(base)} a week and ${mon(p)} for every item. How many items give total pay of ${mon(T)}?`,
        ]);
        return {
            clue: lead, answer: String(n), answerDisplay: `$${n}$ items`,
            worked: `$\\$${money(T)} - \\$${money(base)} = \\$${money(round(T - base, 2))}$; $\\$${money(round(T - base, 2))} \\div \\$${money(p)} = ${n}$ items`,
        };
    }
    // Fortnightly pay → annual salary → weekly pay.
    const F = ri(rng, 15, 40) * 100 + rc(rng, [0, 50]);
    const W = round(F * 26 / 52, 2);
    const lead = rc(rng, [
        `Priya is paid ${mon(F)} every fortnight. Find Priya's weekly pay, working through the annual salary first.`,
        `A salary paid fortnightly at ${mon(F)} is first converted to a yearly figure. What is the weekly pay?`,
        `An employee receives ${mon(F)} each fortnight. Calculate the equivalent weekly pay, to the nearest cent.`,
    ]);
    return {
        clue: lead, answer: money(W), answerDisplay: `$${money(W)}`,
        worked: `$${grp(F)} \\times 26 = \\$${grp(F * 26)}$ a year; $${grp(F * 26)} \\div 52 = \\$${money(W)}$`,
    };
}

function incomeTypes(rng, diff) {
    if (diff === 'Easy') return incomeEasy(rng);
    if (diff === 'Medium') return incomeMedium(rng);
    return incomeHard(rng);
}

// ── income-tax (exclusive, Stage 5) ────────────────────────────────────────────
// Each question carries the resident tax table as an essential table diagram.

function taxEasy(rng) {
    const k = ri(rng, 0, 2);
    if (k === 0) {
        const rate = rc(rng, [24.5, 26, 27.5, 29, 31.5, 33, 35.5]);
        const h = rc(rng, [36, 38, 40]);
        const G = round(rate * h * 52, 2);
        const lead = rc(rng, [
            `A worker is paid ${mon(rate)} per hour and works $${h}$ hours a week for $52$ weeks. Find the gross annual pay.`,
            `Find the gross annual pay of an employee earning ${mon(rate)} per hour for $${h}$ hours each week.`,
            `${mon(rate)} per hour for $${h}$ hours a week, every week of the year. What is the gross annual pay?`,
        ]);
        return {
            clue: lead, answer: money(G), answerDisplay: `$${money(G)}`,
            worked: `$${h} \\times ${money(rate)} \\times 52 = \\$${money(G)}$`,
            diagram: taxTable(),
        };
    }
    if (k === 1) {
        const G = ri(rng, 30, 140) * 1000;
        const D = rc(rng, [250, 400, 600, 1200, 1500]);
        const T = G - D;
        const lead = rc(rng, [
            `Gross annual pay is ${mon(G)}. Work-related deductions of ${mon(D)} are claimed. Find the taxable income.`,
            `A worker earns ${mon(G)} a year and claims deductions of ${mon(D)}. What is the taxable income?`,
            `Taxable income equals gross pay minus deductions. Find the taxable income for gross pay of ${mon(G)} and deductions of ${mon(D)}.`,
        ]);
        return {
            clue: lead, answer: String(T), answerDisplay: `$${money(T)}`,
            worked: `$${grp(G)} - ${grp(D)} = \\$${grp(T)}$`,
            diagram: taxTable(),
        };
    }
    const T = ri(rng, 20, 180) * 500 + ri(rng, 0, 499);
    const L = medicare(T);
    const lead = rc(rng, [
        `Find the Medicare levy, at $2\\%$ of taxable income, on a taxable income of ${mon(T)}.`,
        `The Medicare levy is $2\\%$ of taxable income. Calculate the levy on a taxable income of ${mon(T)}.`,
        `What is the Medicare levy payable on a taxable income of ${mon(T)}, at $2\\%$?`,
    ]);
    return {
        clue: lead, answer: money(L), answerDisplay: `$${money(L)}`,
        worked: `$${grp(T)} \\times 0.02 = \\$${money(L)}$`,
        diagram: taxTable(),
    };
}

function taxMedium(rng) {
    const T = ri(rng, 18201, 200000);
    const tax = residentTax(T);
    const lead = rc(rng, [
        `Use the tax table to find the tax payable on a taxable income of ${mon(T)}. Give the answer in dollars and cents.`,
        `Using the tax table, calculate the income tax on a taxable income of ${mon(T)}, to the nearest cent.`,
        `Find the tax payable on a taxable income of ${mon(T)}, using the tax table.`,
        `From the tax table, work out the tax on taxable income of ${mon(T)}. Answer to 2 decimal places.`,
        `Work out the income tax on taxable income of ${mon(T)}, using the tax table. Round to the nearest cent.`,
        `Using the tax table, find the income tax payable when taxable income is ${mon(T)}.`,
    ]);
    return {
        clue: lead, answer: money(tax), answerDisplay: `$${money(tax)}`,
        worked: taxWorked(T),
        diagram: taxTable(),
    };
}

function taxHard(rng) {
    const k = ri(rng, 0, 2);
    if (k === 0) {
        // Refund or amount owing, given PAYG tax withheld each week or fortnight.
        const T = ri(rng, 18201, 200000);
        const tax = residentTax(T);
        const weekly = rng() < 0.5;
        const n = weekly ? 52 : 26;
        const period = weekly ? 'week' : 'fortnight';
        let W = Math.max(1, Math.round(tax / n) + ri(rng, -40, 40));
        let balance = round(W * n - tax, 2);
        if (balance === 0) { W += 1; balance = round(W * n - tax, 2); }
        const outcome = balance > 0 ? `refund of $${money(balance)}` : `owes $${money(-balance)}`;
        const lead = rc(rng, [
            `A worker's taxable income is ${mon(T)} for the year. PAYG tax of ${mon(W)} is withheld each ${period}. Using the tax table, find the refund or the amount owing for the year.`,
            `PAYG tax of ${mon(W)} is taken from each ${period}'s pay. The taxable income is ${mon(T)} a year. Use the tax table to find whether a refund or a payment is due.`,
            `Each ${period}, ${mon(W)} is withheld as PAYG tax. Taxable income for the year is ${mon(T)}. Find the amount refunded or owing, using the tax table.`,
        ]);
        return {
            clue: lead, answer: outcome, answerDisplay: outcome,
            worked: `PAYG withheld $= ${n} \\times ${grp(W)} = \\$${grp(W * n)}$; tax payable ${taxWorked(T)}; ${balance > 0 ? 'refund' : 'amount owing'} $= \\$${money(Math.abs(balance))}$`,
            diagram: taxTable(),
        };
    }
    if (k === 1) {
        // Income tax plus Medicare levy.
        const T = ri(rng, 18201, 200000);
        const total = round(residentTax(T) + medicare(T), 2);
        const lead = rc(rng, [
            `Find the total of the income tax and the Medicare levy (at $2\\%$) on a taxable income of ${mon(T)}.`,
            `A taxable income of ${mon(T)} is taxed using the tax table, and a Medicare levy of $2\\%$ is added. What is the total?`,
            `Calculate the combined income tax and Medicare levy on taxable income of ${mon(T)}.`,
        ]);
        return {
            clue: lead, answer: money(total), answerDisplay: `$${money(total)}`,
            worked: `${taxWorked(T)}; Medicare $= \\$${money(medicare(T))}$; total $= \\$${money(total)}$`,
            diagram: taxTable(),
        };
    }
    // Share of an income increase paid as extra tax.
    const O = ri(rng, 25, 120) * 1000;
    const N = O + ri(rng, 5, 60) * 1000;
    const extra = round(residentTax(N) - residentTax(O), 2);
    const pct = Math.round((extra / (N - O)) * 1000) / 10;
    const lead = rc(rng, [
        `A worker's taxable income rises from ${mon(O)} to ${mon(N)}. Using the tax table, what percentage of the increase is paid as extra tax? Give the answer to 1 decimal place.`,
        `Taxable income increases from ${mon(O)} to ${mon(N)}. From the tax table, find the percentage of the extra income that is paid in tax, to 1 decimal place.`,
        `When income rises from ${mon(O)} to ${mon(N)}, what percentage of the increase goes to extra income tax? Use the tax table and give 1 decimal place.`,
    ]);
    return {
        clue: lead, answer: pct.toFixed(1), answerDisplay: `$${pct.toFixed(1)}\\%$`,
        worked: `Extra tax $= \\$${money(residentTax(N))} - \\$${money(residentTax(O))} = \\$${money(extra)}$; increase $= \\$${grp(N - O)}$; $\\frac{${money(extra)}}{${grp(N - O)}} \\times 100 = ${pct.toFixed(1)}\\%$`,
        diagram: taxTable(),
    };
}

function incomeTax(rng, diff) {
    if (diff === 'Easy') return taxEasy(rng);
    if (diff === 'Medium') return taxMedium(rng);
    return taxHard(rng);
}

// ── wages (non-exclusive, Medium and Hard): double time and mixed-rate weeks ──
function wagesVariant(rng, diff) {
    if (diff === 'Medium') {
        const r = rc(rng, [20, 21.5, 24, 25.5, 27, 28.5, 30]);
        if (rng() < 0.5) {
            const h = ri(rng, 2, 8);
            const pay = round(2 * r * h, 2);
            const lead = rc(rng, [
                `An employee is paid ${mon(r)} per hour. Work on a public holiday is paid at *double time*. Find the pay for $${h}$ hours of holiday work.`,
                `Hours worked on a public holiday are paid at *double time*. At ${mon(r)} per hour, find the pay for $${h}$ hours.`,
                `A worker earning ${mon(r)} per hour is paid *double time* for $${h}$ hours on a holiday. Calculate the total pay for those hours.`,
                `Find the pay for $${h}$ hours at *double time*, where the ordinary rate is ${mon(r)} per hour.`,
                `${mon(r)} per hour is the ordinary rate. What is the pay for $${h}$ hours worked at *double time*?`,
            ]);
            return {
                clue: lead, answer: money(pay), answerDisplay: `$${money(pay)}`,
                worked: `$${h} \\times 2 \\times ${money(r)} = \\$${money(pay)}$`,
            };
        }
        const n = ri(rng, 30, 38), d = ri(rng, 2, 6);
        const pay = round(r * n + 2 * r * d, 2);
        const lead = rc(rng, [
            `In a week an employee works $${n}$ normal hours and $${d}$ hours at *double time*. Normal pay is ${mon(r)} per hour. Find the total weekly pay.`,
            `A worker with $${n}$ ordinary hours in a week, at ${mon(r)} per hour, is also paid double the rate for $${d}$ hours. Find the total weekly pay.`,
            `This week: $${n}$ ordinary hours at ${mon(r)} per hour, and $${d}$ hours at *double time*. Find the total pay.`,
            `Find the total weekly wage for $${n}$ normal hours and $${d}$ hours at *double time*, with a rate of ${mon(r)} per hour.`,
        ]);
        return {
            clue: lead, answer: money(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${n} \\times ${money(r)} + ${d} \\times 2 \\times ${money(r)} = \\$${money(pay)}$`,
        };
    }
    if (diff === 'Hard') {
        const r = rc(rng, [20, 21.5, 24, 25.5, 27, 28.5, 30]);
        const n = ri(rng, 30, 38), t = ri(rng, 2, 6), d = ri(rng, 2, 4);
        const pay = round(r * n + 1.5 * r * t + 2 * r * d, 2);
        const lead = rc(rng, [
            `In a week an employee works $${n}$ normal hours, $${t}$ hours at *time-and-a-half* and $${d}$ hours at *double time*. The normal rate is ${mon(r)} per hour. Find the total weekly pay.`,
            `A worker's normal rate is ${mon(r)} per hour. This week they worked $${n}$ ordinary hours, $${t}$ hours at *time-and-a-half* and $${d}$ hours at *double time*. Calculate the total pay.`,
            `Find the total pay for a week of $${n}$ normal hours, $${t}$ hours at *time-and-a-half* and $${d}$ hours at *double time*, when the rate is ${mon(r)} per hour.`,
            `Calculate the gross weekly wage: $${n}$ ordinary hours, $${t}$ overtime hours at *time-and-a-half* and $${d}$ holiday hours at *double time*, at ${mon(r)} per hour.`,
        ]);
        return {
            clue: lead, answer: money(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${n} \\times ${money(r)} + ${t} \\times 1.5 \\times ${money(r)} + ${d} \\times 2 \\times ${money(r)} = \\$${money(pay)}$`,
        };
    }
    return null;
}

// ── commission (non-exclusive, Medium and Hard): sliding (tiered) scale ───────
// 6% on the first $2000, 3.5% on the next $1000, 2% on sales above $3000.
export function tieredCommission(S) {
    const a = Math.min(S, 2000) * 0.06;
    const b = Math.max(0, Math.min(S, 3000) - 2000) * 0.035;
    const c = Math.max(0, S - 3000) * 0.02;
    return round(a + b + c, 2);
}
// Worked tier lines for a sales figure S (each tier's amount and commission).
function steps(S) {
    const t1 = Math.min(S, 2000), t2 = Math.min(Math.max(S - 2000, 0), 1000), t3 = Math.max(S - 3000, 0);
    const out = [`$6\\%$ of $\\$${t1}$ $= \\$${money(t1 * 0.06)}$`];
    if (t2 > 0) out.push(`$3.5\\%$ of $\\$${t2}$ $= \\$${money(t2 * 0.035)}$`);
    if (t3 > 0) out.push(`$2\\%$ of $\\$${t3}$ $= \\$${money(t3 * 0.02)}$`);
    return out;
}
const TIER_TEXT ='a sliding scale of $6\\%$ on the first $\\$2000$ of sales, $3.5\\%$ on the next $\\$1000$, and $2\\%$ on sales above $\\$3000$';
function commissionVariant(rng, diff) {
    if (diff === 'Medium') {
        const S = ri(rng, 10, 60) * 100;
        const C = tieredCommission(S);
        const lead = rc(rng, [
            `A salesperson is paid commission on ${TIER_TEXT}. Sales for the week were ${mon(S)}. Calculate the commission.`,
            `Commission is paid on ${TIER_TEXT}. Find the commission on total sales of ${mon(S)}.`,
            `A car salesperson earns ${TIER_TEXT}. For a week with sales of ${mon(S)}, what is the commission?`,
        ]);
        return {
            clue: lead, answer: money(C), answerDisplay: `$${money(C)}`,
            worked: `${steps(S).join('; ')}; total $= \\$${money(C)}$`,
        };
    }
    if (diff === 'Hard') {
        const base = ri(rng, 4, 12) * 100;
        const S = ri(rng, 10, 60) * 100;
        if (rng() < 0.5) {
            // Base wage plus tiered commission: find the sales needed for a total pay.
            const T = round(base + tieredCommission(S), 2);
            const lead = rc(rng, [
                `A salesperson has a base wage of ${mon(base)} per week plus commission on ${TIER_TEXT}. Find the sales needed in a week to earn a total of ${mon(T)}.`,
                `Each week a salesperson receives ${mon(base)} plus commission on ${TIER_TEXT}. How much must be sold for total weekly pay of ${mon(T)}?`,
                `Weekly pay is a base of ${mon(base)} and commission on ${TIER_TEXT}. Find the sales for a week in which the total pay is ${mon(T)}.`,
            ]);
            return {
                clue: lead, answer: String(S), answerDisplay: `$${money(S)}`,
                worked: `Commission needed: $\\$${money(round(T - base, 2))}$; sales of $\\$${grp(S)}$ earn this under the tiers`,
            };
        }
        // Commission alone: find the sales that gave a commission.
        const C = tieredCommission(S);
        const lead = rc(rng, [
            `A salesperson earned ${mon(C)} in commission on ${TIER_TEXT}. Find the total sales.`,
            `Commission of ${mon(C)} was paid under ${TIER_TEXT}. Calculate the sales that produced this commission.`,
        ]);
        return {
            clue: lead, answer: String(S), answerDisplay: `$${money(S)}`,
            worked: `Tiers on sales of $\\$${grp(S)}$: ${steps(S).join('; ')}; total $= \\$${money(C)}$, so the sales are $\\$${grp(S)}$`,
        };
    }
    return null;
}

// ── simple-interest (non-exclusive): Easy pronumeral MC, Medium months ─────────
const SI_ASK = {
    P: { right: 'the principal (the amount invested)', wrong: ['the interest earned', 'the time in years', 'the rate as a decimal'] },
    r: { right: 'the interest rate per year, as a decimal', wrong: ['the principal (the amount invested)', 'the interest earned', 'the time in years'] },
    n: { right: 'the time in years', wrong: ['the principal (the amount invested)', 'the interest earned', 'the rate as a decimal'] },
    I: { right: 'the simple interest earned', wrong: ['the principal (the amount invested)', 'the rate as a decimal', 'the time in years'] },
};
function simpleVariant(rng, diff) {
    if (diff === 'Easy') {
        const ask = rc(rng, ['P', 'r', 'n', 'I']);
        const P = ri(rng, 2, 40) * 100, r = rc(rng, [0.04, 0.05, 0.06, 0.075, 0.08]), n = ri(rng, 2, 9);
        const stem = rc(rng, [
            `In the formula $I = Prn$, with $P = ${P}$, $r = ${r}$ and $n = ${n}$, what does $${ask}$ represent?`,
            `Simple interest is given by $I = Prn$. In this formula, $P = ${P}$, $r = ${r}$ and $n = ${n}$. What does $${ask}$ stand for?`,
            `Look at $I = Prn$ where $P = ${P}$, $r = ${r}$ and $n = ${n}$. What does the pronumeral $${ask}$ mean?`,
        ]);
        const q = mcq(rng, stem, [SI_ASK[ask].right, ...SI_ASK[ask].wrong]);
        return { ...q, worked: `In $I = Prn$, $${ask}$ is ${SI_ASK[ask].right}, so option ${q.answer}` };
    }
    if (diff === 'Medium') {
        const P = ri(rng, 2, 30) * 500;
        const r = rc(rng, [4, 5, 6, 7, 8, 9, 10, 12]);
        const m = rc(rng, [3, 4, 6, 8, 9, 10, 15, 18, 20, 21, 30]);
        const I = round(P * r / 100 * m / 12, 2);
        const lead = rc(rng, [
            `Find the *simple interest* earned on ${mon(P)} invested at $${r}\\%$ per annum for $${m}$ months.`,
            `${mon(P)} is invested at $${r}\\%$ p.a. simple interest for $${m}$ months. Calculate the interest, to the nearest cent.`,
            `Determine the simple interest on ${mon(P)} at $${r}\\%$ per annum over a period of $${m}$ months.`,
            `A loan of ${mon(P)} earns simple interest at $${r}\\%$ per annum for $${m}$ months. What interest is earned?`,
            `Calculate the interest on ${mon(P)} at $${r}\\%$ p.a. simple interest for $${m}$ months. Give the answer to the nearest cent.`,
        ]);
        return {
            clue: lead, answer: money(I), answerDisplay: `$${money(I)}`,
            worked: `$I = Prn = ${grp(P)} \\times \\frac{${r}}{100} \\times \\frac{${m}}{12} = \\$${money(I)}$`,
        };
    }
    return null;
}

// ── compound-interest (non-exclusive, Hard only) ───────────────────────────────
function compoundVariant(rng, diff) {
    if (diff !== 'Hard') return null;
    if (rng() < 0.5) {
        // Trial and error: the first whole number of years for the value to exceed a target.
        const P = ri(rng, 10, 90) * 500;
        const r = rc(rng, [3, 4, 5, 6, 8, 10, 12]);
        const T = P * rc(rng, [1.5, 2, 2.5, 3, 4]);
        let n = 0, A = P;
        while (n < 60) {
            n++;
            A = P * Math.pow(1 + r / 100, n);
            if (A > T) break;
        }
        const lead = rc(rng, [
            `${mon(P)} is invested at $${r}\\%$ per annum, compounded annually. How many whole years will it take for the value to exceed ${mon(T)}?`,
            `An amount of ${mon(P)} earns $${r}\\%$ p.a. compounded yearly. Find the first whole number of years after which the balance is more than ${mon(T)}.`,
            `Using compound interest at $${r}\\%$ per annum, how many complete years are needed for ${mon(P)} to grow beyond ${mon(T)}?`,
        ]);
        return {
            clue: lead, answer: String(n), answerDisplay: `$${n}$ years`,
            worked: `Trial and error: $${grp(P)} \\times (1 + ${r / 100})^{${n}} = \\$${money(A)}$, the first value above $\\$${grp(T)}$, so $n = ${n}$`,
        };
    }
    // Find the annual rate from the present and future values.
    const P = ri(rng, 4, 40) * 500;
    const n = ri(rng, 2, 10);
    const r = rc(rng, [2.5, 3.5, 4, 4.5, 5.5, 6, 7.5, 8.5, 9]);
    const FV = round(P * Math.pow(1 + r / 100, n), 2);
    const rate = Math.round(((Math.pow(FV / P, 1 / n) - 1) * 100) * 10) / 10;
    const lead = rc(rng, [
        `${mon(P)} grows to ${mon(FV)} after $${n}$ years with interest compounded annually. Find the annual interest rate as a percentage, correct to 1 decimal place.`,
        `An investment of ${mon(P)} has a value of ${mon(FV)} after $${n}$ years, compounded yearly. Calculate the interest rate per annum to 1 decimal place.`,
        `Find the rate per annum, to 1 decimal place, that turns ${mon(P)} into ${mon(FV)} in $${n}$ years of compound interest.`,
    ]);
    return {
        clue: lead, answer: rate.toFixed(1), answerDisplay: `$${rate.toFixed(1)}\\%$`,
        worked: `$\\$${money(FV)} \\div \\$${grp(P)} = (1 + r)^{${n}}$, so $r = ${rate.toFixed(1)}\\%$`,
    };
}

export const EXAM_OPS = {
    'Financial Maths': {
        'income-types': { fn: (rng, diff) => incomeTypes(rng, diff), exclusive: true },
        'income-tax': { fn: (rng, diff) => incomeTax(rng, diff), exclusive: true },
        'wages': { fn: (rng, diff) => wagesVariant(rng, diff), exclusive: false },
        'commission': { fn: (rng, diff) => commissionVariant(rng, diff), exclusive: false },
        'simple-interest': { fn: (rng, diff) => simpleVariant(rng, diff), exclusive: false },
        'compound-interest': { fn: (rng, diff) => compoundVariant(rng, diff), exclusive: false },
    },
};
