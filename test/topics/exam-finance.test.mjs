// =============================================================
// test/topics/exam-finance.test.mjs — verifies the exam-style Financial Maths
// variants in generators/exam/finance.js. Every answer is recomputed from the
// clue text (dollar amounts and plain numbers parsed back out of the maths) and,
// for the tax questions, from the tax table rows in the question's diagram.
// The generator's own answer is never trusted.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS, tieredCommission } from '../../generators/exam/finance.js';
import { generateMathsQuestions as generateRaw } from '../../generators/mathsQuestionGen.js';
import { cueClues } from '../_helpers.mjs';
// Clues are read through cueView (the cue markup is presentation only).
const generateMathsQuestions = (opts) => cueClues(generateRaw(opts));
import { mulberry32 } from '../../generators/genUtils.js';
import { TAX_YEAR } from '../../core/taxRates.js';

const SEEDS = 60;
const near = (a, b, tol = 0.005) => Math.abs(a - b) <= tol;
const round2 = (x) => Math.round(x * 100) / 100;

// ---- parsing helpers -----------------------------------------------------------
// Dollar amounts written as maths: $\$1\,234.50$ → 1234.5.
const moneys = (clue) => [...clue.matchAll(/\\\$([\d\\,]+(?:\.\d+)?)/g)]
    .map(m => Number(m[1].replace(/\\,/g, '')));
// Plain whole numbers in maths spans: "$38$ hours" → 38 (not "$2\%$" or "$P = 2500$").
const plains = (clue) => [...clue.matchAll(/(?<!\\)\$(\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
// Percentage written as maths: "$6\%$" → 6.
const pctOf = (clue) => { const m = clue.match(/\$(\d+(?:\.\d+)?)\\%\$/); return m ? Number(m[1]) : null; };
// Every percentage in a clue, in order.
const pcts = (clue) => [...clue.matchAll(/\$(\d+(?:\.\d+)?)\\%\$/g)].map(m => Number(m[1]));
const mcOptions = (q) => {
    const lines = q.clue.split('\n');
    assert.equal(lines.length, 5, `MC clue has a stem and four option lines: "${q.clue}"`);
    return lines.slice(1).map(l => {
        const m = l.match(/^\(([A-D])\) (.*)$/);
        assert.ok(m, `MC option line well formed: "${l}"`);
        return { letter: m[1], text: m[2] };
    });
};
// Evaluate an arithmetic option written as maths, e.g. "$\$24 \times 2 \times 3$" → 144.
// Only digits, operators and brackets are accepted, so nothing else can run.
function evalMaths(text) {
    const expr = text.replace(/^\$|\$$/g, '').replace(/\\\$/g, '')
        .replace(/\\times/g, '*').replace(/\\div/g, '/');
    assert.match(expr, /^[\d\s.+\-*/()]+$/, `evaluable option: "${text}"`);
    return new Function(`return (${expr});`)();
}

// The resident tax table, read back from the question's diagram rows. Each band's label is the
// ATO label; the cents apply "per $1 over" the figure just below the band (18 200, 45 000, …).
const ATO_LABELS = ['0 – 18 200', '18 201 – 45 000', '45 001 – 135 000', '135 001 – 190 000', '190 001 and over'];
function bracketsFrom(diagram) {
    assert.equal(diagram.type, 'table');
    assert.equal(diagram.essential, true, 'tax table is essential');
    assert.equal(diagram.head.length, 3);
    assert.ok(diagram.title.endsWith(TAX_YEAR), 'the table names its financial year');
    assert.deepEqual(diagram.rows.map(r => r[0]), ATO_LABELS, 'ATO band labels');
    const digits = (s) => Number(String(s).replace(/ /g, ''));
    return diagram.rows.map(([range, base, cents]) => {
        const lower = digits(range.match(/^(\d[\d ]*)/)[1]);
        const thr = lower === 0 ? 0 : lower - 1;
        return { thr, base: digits(base), rate: digits(cents) / 100 };
    });
}
// Tax read from the table: the bracket with the largest threshold below the income.
function taxFromTable(brackets, x) {
    let b = { thr: 0, base: 0, rate: 0 };
    for (const c of brackets) if (c.thr < x && c.thr >= b.thr) b = c;
    return round2(b.base + b.rate * (x - b.thr));
}
// Band number of an income (0 for the nil band): how many thresholds it sits above.
const bandIndex = (brackets, x) => brackets.filter(c => c.thr < x).length;
// Hours paid under tiered overtime: 35 h at r, next 4 h at 1.5r, then 2r.
function tierHours(P, r) {
    const t1 = 35 * r, t2 = t1 + 6 * r;
    if (P <= t1) return P / r;
    if (P <= t2) return 35 + (P - t1) / (1.5 * r);
    return 39 + (P - t2) / (2 * r);
}

// Run an op's fn directly over seeds and difficulties.
function runOp(key, diff, { allowNull = false } = {}) {
    const entry = EXAM_OPS['Financial Maths'][key];
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = entry.fn(mulberry32(seed), diff, { stage: 'Stage 5' });
        if (q === null) { assert.ok(allowNull, `${key}/${diff} returned null for seed ${seed}`); continue; }
        out.push(q);
    }
    return out;
}

// ---- income-types ---------------------------------------------------------------
test('income-types Easy: wage or piecework × count, or an income-type multiple choice', () => {
    for (const q of runOp('income-types', 'Easy')) {
        if (q.answer.length === 1 && /^[A-D]$/.test(q.answer)) {
            const opts = mcOptions(q);
            const correct = opts.find(o => o.letter === q.answer);
            assert.ok(correct, `MC answer letter present: "${q.clue}"`);
            assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `));
            assert.equal(new Set(opts.map(o => o.text)).size, 4, `MC options distinct: "${q.clue}"`);
            const stem = q.clue.split('\n')[0];
            const scenarioType = /per year|fixed salary|yearly salary/.test(stem) ? 'Salary'
                : /earns \$\d+\\%\$|\\%\$ of/.test(stem) ? 'Commission'
                : /every hour worked|per hour for shifts|[Ff]or each hour/.test(stem) ? 'Hourly wage'
                : 'Piecework';
            assert.equal(correct.text, scenarioType, `MC correct type for "${stem}"`);
        } else {
            const [rate] = moneys(q.clue);
            const [count] = plains(q.clue);
            assert.ok(near(Number(q.answer), Math.round(rate * count * 100) / 100), `wage/piecework: "${q.clue}" → ${q.answer}`);
            assert.match(q.answerDisplay, /^\$\d+\.\d{2}$/, 'money answer has 2 d.p.');
        }
    }
});

test('income-types Medium: salary per week / fortnight / month, unit rate, proportional piecework', () => {
    for (const q of runOp('income-types', 'Medium')) {
        if (/salary/.test(q.clue)) {
            const [S] = moneys(q.clue);
            const word = ['week', 'fortnight', 'month'].find(w => q.clue.includes(w));
            const div = { week: 52, fortnight: 26, month: 12 }[word];
            assert.ok(div, `salary period found: "${q.clue}"`);
            assert.ok(near(Number(q.answer), Math.round(S / div * 100) / 100), `salary/${word}: "${q.clue}" → ${q.answer}`);
        } else if (/cars/.test(q.clue)) {
            const [P, T] = moneys(q.clue);
            const [n] = plains(q.clue);
            const unit = P / n;
            assert.equal(Number(q.answer) * unit, T, `piecework: "${q.clue}" → ${q.answer}`);
            assert.ok(Number.isInteger(Number(q.answer)));
            assert.equal(q.answerDisplay, `$${q.answer}$ cars`);
        } else {
            const [E] = moneys(q.clue);
            const [h] = plains(q.clue);
            assert.ok(near(Number(q.answer), Math.round(E / h * 100) / 100), `unit rate: "${q.clue}" → ${q.answer}`);
        }
    }
});

test('income-types Hard: compare two jobs, items with a base wage, fortnight to weekly', () => {
    for (const q of runOp('income-types', 'Hard')) {
        if (/^Job [AB]$/.test(q.answer)) {
            const money = moneys(q.clue);
            const salaryJob = /salary of/.test(q.clue);
            let A, B;
            if (salaryJob) {
                const [S, r] = money;
                const h = plains(q.clue)[0];
                A = S / 52; B = r * h;
            } else {
                const [p, r] = money;
                const [items, h] = plains(q.clue);
                A = p * items; B = r * h;
            }
            const winner = A > B ? 'Job A' : 'Job B';
            assert.equal(q.answer, winner, `winner in "${q.clue}"`);
            const diff = Math.round(Math.abs(A - B) * 100) / 100;
            assert.equal(q.answerDisplay, `${winner}, by $${diff.toFixed(2)}`, `difference: "${q.clue}"`);
        } else if (/items/.test(q.answerDisplay)) {
            const money = moneys(q.clue);
            const T = Math.max(...money);
            const p = Math.min(...money.filter(v => v !== T));
            const base = money.find(v => v !== T && v !== p);
            const n = Number(q.answer);
            assert.ok(near(base + p * n, T, 0.001), `items: "${q.clue}" → ${q.answer}`);
        } else {
            const [F] = moneys(q.clue);
            assert.ok(near(Number(q.answer), Math.round(F * 26 / 52 * 100) / 100), `fortnight to week: "${q.clue}" → ${q.answer}`);
        }
    }
});

// ---- income-tax -----------------------------------------------------------------
test('income-tax: the table is attached only to questions that read it', () => {
    for (const q of runOp('income-tax', 'Easy')) {
        assert.equal(q.diagram, undefined, `Easy tax question has no table: "${q.clue}"`);
    }
    for (const q of runOp('income-tax', 'Medium')) {
        const medicareOnly = /Medicare/.test(q.clue) && !/\btax\b|income tax/.test(q.clue);
        if (medicareOnly) {
            assert.equal(q.diagram, undefined, `Medicare-only question has no table: "${q.clue}"`);
        } else {
            bracketsFrom(q.diagram);
        }
    }
    for (const q of runOp('income-tax', 'Hard')) {
        bracketsFrom(q.diagram);
    }
});

test('income-tax Easy: gross annual pay, taxable income and Medicare levy', () => {
    for (const q of runOp('income-tax', 'Easy')) {
        const money = moneys(q.clue);
        if (/per hour/.test(q.clue)) {
            const [rate] = money;
            const [h] = plains(q.clue);
            assert.ok(near(Number(q.answer), Math.round(rate * h * 52 * 100) / 100), `gross: "${q.clue}" → ${q.answer}`);
        } else if (/deductions/.test(q.clue)) {
            const [G, D] = money;
            assert.equal(Number(q.answer), G - D, `taxable income: "${q.clue}"`);
        } else {
            const [T] = money;
            assert.ok(T >= 35000, `levy only on taxable income of at least $35 000: "${q.clue}"`);
            assert.ok(near(Number(q.answer), Math.round(T * 0.02 * 100) / 100), `levy: "${q.clue}" → ${q.answer}`);
            assert.ok(q.clue.includes('$2\\%$'), 'levy rate stated in the clue');
        }
    }
});

test('income-tax Medium: table tax (generic and bracket) and the Medicare levy', () => {
    for (const q of runOp('income-tax', 'Medium')) {
        const [T] = moneys(q.clue);
        if (/Medicare/.test(q.clue) && !/\btax\b|income tax/.test(q.clue)) {
            assert.ok(T >= 35000, `levy on at least $35 000: "${q.clue}"`);
            assert.ok(near(Number(q.answer), round2(T * 0.02)), `levy: "${q.clue}" → ${q.answer}`);
        } else {
            const brackets = bracketsFrom(q.diagram);
            assert.ok(near(Number(q.answer), taxFromTable(brackets, T)), `tax on $${T}: "${q.clue}" → ${q.answer}`);
            if (/bracket/.test(q.clue)) {
                assert.ok(T >= 45001 && T <= 135000, `bracket clue sits in the $45 001 – 135 000 band: "${q.clue}"`);
            }
        }
        assert.match(q.answerDisplay, /^\$\d+\.\d{2}$/);
    }
});

test('income-tax Hard: refund or owing, tax plus Medicare, income from tax, and share of an increase', () => {
    for (const q of runOp('income-tax', 'Hard')) {
        const brackets = bracketsFrom(q.diagram);
        const money = moneys(q.clue);
        if (/refund|owes/.test(q.answer)) {
            // PAYG withheld (the smaller amount) against tax on the taxable income (the larger).
            const T = Math.max(...money);
            const W = Math.min(...money);
            const n = /fortnight/.test(q.clue) ? 26 : 52;
            const balance = round2(W * n - taxFromTable(brackets, T));
            const expected = balance > 0 ? `refund of $${balance.toFixed(2)}` : `owes $${(-balance).toFixed(2)}`;
            assert.equal(q.answer, expected, `refund/owing: "${q.clue}"`);
        } else if (/between/.test(q.clue)) {
            // Income from a tax payable: the first figure is the tax; the taxable income lies in the
            // $45 001 – 135 000 band, where tax = base + 30c per $1 over $45 000.
            const [X] = money;
            const T = 45000 + (X - brackets[2].base) / 0.30;
            assert.ok(near(Number(q.answer), round2(T)), `income from tax: "${q.clue}" → ${q.answer}`);
            assert.ok(Number(q.answer) >= 45001 && Number(q.answer) <= 135000, 'income in the stated band');
            assert.ok(near(taxFromTable(brackets, Number(q.answer)), X), 'the table gives the stated tax');
        } else if (money.length === 1) {
            const [T] = money;
            assert.ok(T >= 35000, `levy on at least $35 000: "${q.clue}"`);
            const total = round2(taxFromTable(brackets, T) + 0.02 * T);
            assert.ok(near(Number(q.answer), total), `tax + Medicare: "${q.clue}" → ${q.answer}`);
        } else {
            const [a, b] = money;
            const O = Math.min(a, b), N = Math.max(a, b);
            assert.notEqual(bandIndex(brackets, O), bandIndex(brackets, N), `the two incomes are in different brackets: "${q.clue}"`);
            const extra = taxFromTable(brackets, N) - taxFromTable(brackets, O);
            const pct = Math.round(extra / (N - O) * 1000) / 10;
            assert.equal(q.answer, pct.toFixed(1), `share of increase: "${q.clue}"`);
            assert.equal(q.answerDisplay, `$${pct.toFixed(1)}\\%$`);
        }
    }
});

// ---- non-exclusive variants -----------------------------------------------------
test('wages Easy: time-and-a-half pay (Path 2A S1) and annual leave loading (2B S1)', () => {
    for (const q of runOp('wages', 'Easy')) {
        if (/[Ll]eave/.test(q.clue)) {
            const [W] = moneys(q.clue);
            const [L] = plains(q.clue);
            const p = pctOf(q.clue);
            assert.ok(near(Number(q.answer), round2(W * L * p / 100)), `leave loading: "${q.clue}" → ${q.answer}`);
        } else {
            const [r] = moneys(q.clue);
            const [n, t] = plains(q.clue);
            assert.ok(near(Number(q.answer), round2(r * n + 1.5 * r * t)), `time-and-a-half: "${q.clue}" → ${q.answer}`);
        }
        assert.match(q.answerDisplay, /^\$\d+\.\d{2}$/);
    }
});

test('wages Medium: double time, mixed-rate week, normal rate from pay (2A S2) and MC expression (2A S3)', () => {
    for (const q of runOp('wages', 'Medium')) {
        if (q.clue.includes('\n')) {
            // MC: exactly one option evaluates to the double-time pay, and it is the keyed letter.
            const stem = q.clue.split('\n')[0];
            const [r] = moneys(stem);
            const [h] = plains(stem);
            const opts = mcOptions(q);
            const matches = opts.filter(o => near(evalMaths(o.text), round2(2 * r * h)));
            assert.equal(matches.length, 1, `one option gives the pay: "${q.clue}"`);
            assert.equal(matches[0].letter, q.answer, `keyed letter matches: "${q.clue}"`);
        } else if (/time-and-a-half/.test(q.clue) && !/double time/.test(q.clue)) {
            // Normal rate from the week's total pay: total = r × (n + 1.5t).
            const [P] = moneys(q.clue);
            const [n, t] = plains(q.clue);
            const r = Number(q.answer);
            assert.ok(near(r * (n + 1.5 * t), P, 0.005), `rate × equivalent hours = pay: "${q.clue}" → ${q.answer}`);
            assert.match(q.answerDisplay, /^\$\d+\.\d{2}$/);
        } else if (/normal hours and|ordinary hours/.test(q.clue)) {
            const [r] = moneys(q.clue);
            const [n, d] = plains(q.clue);
            assert.ok(near(Number(q.answer), round2(r * n + 2 * r * d)), `wage mix: "${q.clue}"`);
        } else {
            const [r] = moneys(q.clue);
            const [h] = plains(q.clue);
            assert.ok(near(Number(q.answer), round2(2 * r * h)), `double time: "${q.clue}"`);
        }
    }
});

test('wages Hard: three-way week, and hours from pay under tiered overtime (2A S4)', () => {
    for (const q of runOp('wages', 'Hard')) {
        if (/first \$35\$ hours/.test(q.clue)) {
            const [r, P] = moneys(q.clue);
            const H = tierHours(P, r);
            assert.ok(near(Number(q.answer), H, 0.005), `tiered hours: "${q.clue}" → ${q.answer} (expected ${H})`);
            assert.ok(Number.isInteger(Number(q.answer) * 4), 'answer is a whole number of quarter hours');
            assert.match(q.answerDisplay, /\(\d+ hours \d+ minutes\)$/, 'hours and minutes given');
        } else {
            const [r] = moneys(q.clue);
            const [n, t, d] = plains(q.clue);
            assert.ok(near(Number(q.answer), round2(r * n + 1.5 * r * t + 2 * r * d)), `three-way week: "${q.clue}"`);
        }
    }
});

test('commission variant: sliding scale (Medium, usually crossing $2000), base plus tiers, commission-alone and retainer net pay (Hard)', () => {
    assert.equal(tieredCommission(1000), 60);
    assert.equal(tieredCommission(2500), 120 + 17.5);
    assert.equal(tieredCommission(5300), 120 + 35 + 46);
    assert.equal(runOp('commission', 'Easy', { allowNull: true }).length, 0, 'no Easy commission variant');
    const medium = runOp('commission', 'Medium');
    for (const q of medium) {
        const S = moneys(q.clue).at(-1);
        assert.ok(near(Number(q.answer), tieredCommission(S)), `tiered commission on $${S}: "${q.clue}"`);
    }
    const crossing = medium.filter(q => moneys(q.clue).at(-1) > 2000).length / medium.length;
    assert.ok(crossing >= 0.6, `most Medium sales cross the $2000 boundary (${crossing.toFixed(2)})`);
    for (const q of runOp('commission', 'Hard')) {
        const money = moneys(q.clue);
        if (/retainer/.test(q.clue)) {
            // Retainer R, commission above threshold T on sales S at c%, PAYG q% of gross.
            const [R, T, S] = money;
            const [c, qp] = pcts(q.clue);
            assert.ok(S > T, 'sales are above the threshold');
            const gross = R + c / 100 * (S - T);
            assert.ok(near(Number(q.answer), round2(gross - gross * qp / 100)), `net pay: "${q.clue}" → ${q.answer}`);
            assert.match(q.answerDisplay, /^\$\d+\.\d{2}$/);
        } else {
            const S = Number(q.answer);
            assert.ok(S > 2000, `Hard reverse sales cross the $2000 boundary: "${q.clue}"`);
            // Base plus tiered commission quotes five dollar amounts (base, three tier limits, target);
            // commission alone quotes four.
            if (money.length === 5) {
                const base = money[0], T = money.at(-1);
                assert.ok(near(base + tieredCommission(S), T), `sales for total pay: "${q.clue}"`);
            } else {
                const C = money[0];
                assert.ok(near(tieredCommission(S), C), `sales for commission: "${q.clue}"`);
            }
        }
    }
});

test('simple-interest variant: pronumeral meaning (Easy), months and principal and MC months (Medium)', () => {
    const MEANING = {
        P: 'the principal (the amount invested)',
        r: 'the interest rate per year, as a decimal',
        n: 'the time in years',
        I: 'the simple interest earned',
    };
    for (const q of runOp('simple-interest', 'Easy')) {
        const ask = q.clue.match(/\$([PrnI])\$ (?:represent|stand|mean)/)[1];
        const P = Number(q.clue.match(/\$P = (\d+)\$/)[1]);
        const r = Number(q.clue.match(/\$r = ([\d.]+)\$/)[1]);
        const n = Number(q.clue.match(/\$n = (\d+)\$/)[1]);
        assert.ok(P >= 200 && r > 0 && n >= 2, 'example values in range');
        const opts = mcOptions(q);
        const correct = opts.find(o => o.letter === q.answer);
        assert.equal(correct.text, MEANING[ask], `meaning of ${ask}: "${q.clue}"`);
        assert.equal(new Set(opts.map(o => o.text)).size, 4);
    }
    for (const q of runOp('simple-interest', 'Medium')) {
        if (q.clue.includes('\n')) {
            // MC months: the keyed expression is the only one equal to P × r% × months ÷ 12.
            const stem = q.clue.split('\n')[0];
            const [P] = moneys(stem);
            const r = pctOf(stem);
            const [m] = plains(stem);
            const interest = P * r / 100 * m / 12;
            const opts = mcOptions(q);
            const matches = opts.filter(o => near(evalMaths(o.text), interest, 0.0001));
            assert.equal(matches.length, 1, `one option gives the interest: "${q.clue}"`);
            assert.equal(matches[0].letter, q.answer, `keyed letter matches: "${q.clue}"`);
        } else if (/years/.test(q.clue)) {
            // Principal: I = P × r% × n, so P = I ÷ (r% × n).
            const [I] = moneys(q.clue);
            const r = pctOf(q.clue);
            const [n] = plains(q.clue);
            const P = I / (r / 100 * n);
            assert.ok(near(Number(q.answer), round2(P)), `principal: "${q.clue}" → ${q.answer}`);
            assert.ok(Number.isInteger(Number(q.answer)), 'principal is a whole number of dollars');
        } else {
            const [P] = moneys(q.clue);
            const r = pctOf(q.clue);
            const [m] = plains(q.clue);
            assert.ok(near(Number(q.answer), round2(P * r / 100 * m / 12)), `interest over ${m} months: "${q.clue}"`);
        }
    }
    assert.equal(runOp('simple-interest', 'Hard', { allowNull: true }).length, 0, 'no Hard simple-interest variant');
});

test('compound-interest variant: whole years to exceed a target, and the annual rate (Hard only)', () => {
    assert.equal(runOp('compound-interest', 'Easy', { allowNull: true }).length, 0);
    assert.equal(runOp('compound-interest', 'Medium', { allowNull: true }).length, 0);
    for (const q of runOp('compound-interest', 'Hard')) {
        const [P, X] = moneys(q.clue);
        const r = pctOf(q.clue);
        if (r !== null && /exceed|beyond|more than/.test(q.clue)) {
            let n = 0, A = P;
            while (n < 60) { n++; A = P * Math.pow(1 + r / 100, n); if (A > X) break; }
            assert.equal(Number(q.answer), n, `first whole year above target: "${q.clue}"`);
            assert.ok(A > X && P * Math.pow(1 + r / 100, n - 1) <= X, 'n is the first year above the target');
        } else {
            const [, FV] = moneys(q.clue);
            const n = plains(q.clue)[0];
            const rate = Math.round(((Math.pow(FV / P, 1 / n) - 1) * 100) * 10) / 10;
            assert.equal(q.answer, rate.toFixed(1), `annual rate: "${q.clue}"`);
        }
    }
});

// ---- integration: the full generator runs the new ops -----------------------------
test('generateMathsQuestions routes the new Financial Maths ops without errors', () => {
    const qs = generateMathsQuestions({
        subTopics: ['Financial Maths'], count: 12, seed: 7, stage: 'Stage 5', includePath: true,
        subOpsFilter: { 'Financial Maths': ['income-tax', 'income-types'] },
    });
    assert.ok(qs.length >= 10, `page filled: ${qs.length}`);
    for (const q of qs) {
        assert.ok(q.clue && q.answer, 'question has clue and answer');
    }
});
