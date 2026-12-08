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
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 60;
const near = (a, b, tol = 0.005) => Math.abs(a - b) <= tol;

// ---- parsing helpers -----------------------------------------------------------
// Dollar amounts written as maths: $\$1\,234.50$ → 1234.5.
const moneys = (clue) => [...clue.matchAll(/\\\$([\d\\,]+(?:\.\d+)?)/g)]
    .map(m => Number(m[1].replace(/\\,/g, '')));
// Plain whole numbers in maths spans: "$38$ hours" → 38 (not "$2\%$" or "$P = 2500$").
const plains = (clue) => [...clue.matchAll(/(?<!\\)\$(\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
// Percentage written as maths: "$6\%$" → 6.
const pctOf = (clue) => { const m = clue.match(/\$(\d+(?:\.\d+)?)\\%\$/); return m ? Number(m[1]) : null; };
const mcOptions = (q) => {
    const lines = q.clue.split('\n');
    assert.equal(lines.length, 5, `MC clue has a stem and four option lines: "${q.clue}"`);
    return lines.slice(1).map(l => {
        const m = l.match(/^\(([A-D])\) (.*)$/);
        assert.ok(m, `MC option line well formed: "${l}"`);
        return { letter: m[1], text: m[2] };
    });
};

// The resident tax table, read back from the question's diagram rows: each row is
// a band (its lower end is the first figure), a base tax and cents per $1 over that lower end.
function bracketsFrom(diagram) {
    assert.equal(diagram.type, 'table');
    assert.equal(diagram.essential, true, 'tax table is essential');
    assert.equal(diagram.head.length, 3);
    const digits = (s) => Number(String(s).replace(/ /g, ''));
    return diagram.rows.map(([range, base, cents]) => {
        const lower = digits(range.match(/^(\d[\d ]*)/)[1]);
        return { thr: lower, base: digits(base), rate: digits(cents) / 100 };
    });
}
// Tax read from the table: the bracket with the largest threshold below the income.
function taxFromTable(brackets, x) {
    let b = { thr: 0, base: 0, rate: 0 };
    for (const c of brackets) if (c.thr < x && c.thr >= b.thr) b = c;
    return Math.round((b.base + b.rate * (x - b.thr)) * 100) / 100;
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
test('income-tax: every question carries the essential tax table', () => {
    for (const diff of DIFFS) {
        for (const q of runOp('income-tax', diff)) {
            bracketsFrom(q.diagram);
        }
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
            assert.ok(near(Number(q.answer), Math.round(T * 0.02 * 100) / 100), `levy: "${q.clue}" → ${q.answer}`);
            assert.ok(q.clue.includes('$2\\%$'), 'levy rate stated in the clue');
        }
    }
});

test('income-tax Medium: tax payable recomputed from the table rows', () => {
    for (const q of runOp('income-tax', 'Medium')) {
        const [T] = moneys(q.clue);
        const brackets = bracketsFrom(q.diagram);
        assert.ok(near(Number(q.answer), taxFromTable(brackets, T)), `tax on $${T}: "${q.clue}" → ${q.answer}`);
        assert.match(q.answerDisplay, /^\$\d+\.\d{2}$/);
    }
});

test('income-tax Hard: refund or owing, tax plus Medicare, and share of an income increase', () => {
    for (const q of runOp('income-tax', 'Hard')) {
        const brackets = bracketsFrom(q.diagram);
        const money = moneys(q.clue);
        if (/refund|owes/.test(q.answer)) {
            // PAYG withheld (the smaller amount) against tax on the taxable income (the larger).
            const T = Math.max(...money);
            const W = Math.min(...money);
            const n = /fortnight/.test(q.clue) ? 26 : 52;
            const balance = Math.round((W * n - taxFromTable(brackets, T)) * 100) / 100;
            const expected = balance > 0 ? `refund of $${balance.toFixed(2)}` : `owes $${(-balance).toFixed(2)}`;
            assert.equal(q.answer, expected, `refund/owing: "${q.clue}"`);
        } else if (money.length === 1) {
            const [T] = money;
            const total = Math.round((taxFromTable(brackets, T) + 0.02 * T) * 100) / 100;
            assert.ok(near(Number(q.answer), total), `tax + Medicare: "${q.clue}" → ${q.answer}`);
        } else {
            const [a, b] = money;
            const O = Math.min(a, b), N = Math.max(a, b);
            const extra = taxFromTable(brackets, N) - taxFromTable(brackets, O);
            const pct = Math.round(extra / (N - O) * 1000) / 10;
            assert.equal(q.answer, pct.toFixed(1), `share of increase: "${q.clue}"`);
            assert.equal(q.answerDisplay, `$${pct.toFixed(1)}\\%$`);
        }
    }
});

// ---- non-exclusive variants -----------------------------------------------------
test('wages variant: double time (Medium) and mixed-rate week (Hard)', () => {
    assert.equal(runOp('wages', 'Easy', { allowNull: true }).length, 0, 'no Easy wages variant');
    for (const q of runOp('wages', 'Medium')) {
        if (/normal hours and|ordinary hours|ordinary hours in a week/.test(q.clue)) {
            const [r] = moneys(q.clue);
            const [n, d] = plains(q.clue);
            assert.ok(near(Number(q.answer), Math.round((r * n + 2 * r * d) * 100) / 100), `wage mix: "${q.clue}"`);
        } else {
            const [r] = moneys(q.clue);
            const [h] = plains(q.clue);
            assert.ok(near(Number(q.answer), Math.round(2 * r * h * 100) / 100), `double time: "${q.clue}"`);
        }
    }
    for (const q of runOp('wages', 'Hard')) {
        const [r] = moneys(q.clue);
        const [n, t, d] = plains(q.clue);
        assert.ok(near(Number(q.answer), Math.round((r * n + 1.5 * r * t + 2 * r * d) * 100) / 100), `three-way week: "${q.clue}"`);
    }
});

test('commission variant: sliding scale (Medium) and base plus tiers / commission-alone (Hard)', () => {
    assert.equal(tieredCommission(1000), 60);
    assert.equal(tieredCommission(2500), 120 + 17.5);
    assert.equal(tieredCommission(5300), 120 + 35 + 46);
    assert.equal(runOp('commission', 'Easy', { allowNull: true }).length, 0, 'no Easy commission variant');
    for (const q of runOp('commission', 'Medium')) {
        const S = moneys(q.clue).at(-1);
        assert.ok(near(Number(q.answer), tieredCommission(S)), `tiered commission on $${S}: "${q.clue}"`);
    }
    for (const q of runOp('commission', 'Hard')) {
        const money = moneys(q.clue);
        const S = Number(q.answer);
        // Base plus tiers quotes five dollar amounts (base, three tier limits, target); commission alone quotes four.
        if (money.length === 5) {
            const base = money[0], T = money.at(-1);
            assert.ok(near(base + tieredCommission(S), T), `sales for total pay: "${q.clue}"`);
        } else {
            const C = money[0];
            assert.ok(near(tieredCommission(S), C), `sales for commission: "${q.clue}"`);
        }
    }
});

test('simple-interest variant: pronumeral meaning (Easy) and months (Medium)', () => {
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
        const [P] = moneys(q.clue);
        const r = pctOf(q.clue);
        const [m] = plains(q.clue);
        assert.ok(near(Number(q.answer), Math.round(P * r / 100 * m / 12 * 100) / 100), `interest over ${m} months: "${q.clue}"`);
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
