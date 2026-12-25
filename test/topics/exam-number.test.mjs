// =============================================================
// test/topics/exam-number.test.mjs — verifies the exam-style Number variants
// in generators/exam/number.js. Every answer is recomputed from the clue text
// (numbers parsed back out of the maths), never trusted from the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/number.js';
import { mulberry32 } from '../../generators/genUtils.js';
import { keepVariantsOf } from '../_helpers.mjs';

// Questions read from a drawing are worked out again in fraction-pictures and percent-pictures.test.mjs.
keepVariantsOf('Fractions', EXAM_OPS);
keepVariantsOf('Percentages', EXAM_OPS);

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS_EXCL = 20;
const SEEDS_EXTRA = 60;

// ---- parsing helpers -----------------------------------------------------------
// Maths spans in a clue, with escaped \$ kept as "\$" inside the span.
function spans(clue) {
    const masked = clue.replace(/\\\$/g, '\u0001');
    return [...masked.matchAll(/\$([^$]*)\$/g)].map(m => m[1].replace(/\u0001/g, '\\$'));
}
// Evaluate a plain integer/decimal maths expression (with \times, \div, ^, brackets).
// Returns null when the expression is not purely arithmetic.
function evalExpr(raw) {
    let e = raw.replace(/\\\$/g, '').replace(/\\times/g, '*').replace(/\\div/g, '/')
        .replace(/\[/g, '(').replace(/\]/g, ')');
    if (/\\/.test(e)) return null;
    e = e.replace(/(\(-?\d+(?:\.\d+)?\)|\d+(?:\.\d+)?)\^\{?(\d+)\}?/g, '($1**$2)');
    if (!/^[\d+\-*/().\s]+$/.test(e)) return null;
    try {
        const v = Function(`"use strict"; return (${e});`)();
        return Number.isFinite(v) ? v : null;
    } catch { return null; }
}
// A fraction, mixed number, percentage or decimal written as in the papers.
function formVal(txt) {
    const t = txt.replace(/^\$|\$$/g, '').replace(/\\\$/g, '').trim();
    let m = t.match(/^(\d+)\\frac\{(\d+)\}\{(\d+)\}$/);
    if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
    m = t.match(/^\\frac\{(\d+)\}\{(\d+)\}$/);
    if (m) return Number(m[1]) / Number(m[2]);
    m = t.match(/^(-?\d+(?:\.\d+)?)\\%$/);
    if (m) return Number(m[1]) / 100;
    return Number(t);
}
const digits = (s) => Number(String(s).replace(/[^0-9.\-]/g, ''));
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const dpOf = (s) => (String(s).split('.')[1] || '').length;

// Multiple choice: four distinct options, the answer letter marks the right one.
function checkMC(q, rule) {
    const lines = q.clue.split('\n');
    assert.equal(lines.length, 5, `MC clue has a stem and four option lines: "${q.clue}"`);
    const opts = [...lines.slice(1).join(' ').matchAll(/\(([A-D])\) \$([^$]*)\$/g)].map(m => ({ letter: m[1], expr: m[2] }));
    assert.equal(opts.length, 4, `MC has four options: "${q.clue}"`);
    assert.equal(new Set(opts.map(o => o.expr)).size, 4, `MC options distinct: "${q.clue}"`);
    const correct = opts.find(o => o.letter === q.answer);
    assert.ok(correct, `MC answer letter ${q.answer} present: "${q.clue}"`);
    assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `), `MC answerDisplay matches letter: "${q.answerDisplay}"`);
    const vals = opts.map(o => formVal(`$${o.expr}$`));
    const cv = formVal(`$${correct.expr}$`);
    if (rule === 'smallest') {
        assert.ok(vals.every(v => v >= cv) && vals.filter(v => v === cv).length === 1, `correct option is the smallest: "${q.clue}"`);
    } else if (rule === 'largest') {
        assert.ok(vals.every(v => v <= cv) && vals.filter(v => v === cv).length === 1, `correct option is the largest: "${q.clue}"`);
    } else if (rule === 'improper') {
        const others = opts.filter(o => o !== correct);
        assert.ok(cv > 1, `correct option is improper: "${q.clue}"`);
        assert.ok(others.every(o => formVal(`$${o.expr}$`) < 1), `other options are proper: "${q.clue}"`);
    }
}

// Ordering lists ("Write from smallest to largest: $a, b, c$").
function checkOrder(q) {
    const m = q.clue.match(/(?:Write from|Order these decimals from) (smallest to largest|largest to smallest):/);
    assert.ok(m, `ordering clue wording: "${q.clue}"`);
    const items = spans(q.clue)[0].split(', ');
    const vals = items.map(t => evalExpr(t) ?? formVal(`$${t}$`));
    assert.ok(vals.every(Number.isFinite), `ordering items evaluate: "${q.clue}"`);
    assert.equal(new Set(vals).size, vals.length, `ordering items distinct: "${q.clue}"`);
    const idx = items.map((_, i) => i).sort((a, b) => (m[1] === 'smallest to largest' ? vals[a] - vals[b] : vals[b] - vals[a]));
    assert.equal(q.answer, `$${idx.map(i => items[i]).join(', ')}$`, `ordering answer: "${q.clue}"`);
}

// Ordering of fraction / decimal / percentage forms ("Write in ascending order: ...").
function checkFormOrder(q) {
    const list = spans(q.clue);
    const vals = list.map(formVal);
    assert.equal(new Set(vals.map(v => v.toFixed(9))).size, vals.length, `form ordering has no ties: "${q.clue}"`);
    const down = /descending|largest first|largest to smallest/.test(q.clue);
    const idx = list.map((_, i) => i).sort((a, b) => (down ? vals[b] - vals[a] : vals[a] - vals[b]));
    assert.notDeepEqual(idx, list.map((_, i) => i), `the clue is already in order: "${q.clue}"`);
    assert.equal(q.answer, `$${idx.map(i => list[i].replace(/^\$|\$$/g, '')).join(', ')}$`, `form ordering answer: "${q.clue}"`);
}

// ---- per-key verifiers ---------------------------------------------------------
const VERIFY = {
    'Integers/order-compare': (q) => {
        if (q.clue.startsWith('Write < or > between')) {
            const m = q.clue.match(/between \$(-?\d+)\$ and \$(-?\d+)\$/);
            assert.ok(m, `compare clue parses: "${q.clue}"`);
            const a = Number(m[1]), b = Number(m[2]);
            const sign = a < b ? '<' : '>';
            assert.notEqual(a, b, `compare values differ: "${q.clue}"`);
            assert.equal(q.answer, sign, `compare answer: "${q.clue}"`);
            assert.equal(q.answerDisplay, `$${a} ${sign} ${b}$`, `compare display: "${q.clue}"`);
            return;
        }
        checkOrder(q);
    },
    'Integers/directed-context': (q, diff) => {
        const n = Number(spans(q.clue).map(s => s.match(/\d+/)).find(Boolean)[0]);
        if (diff === 'Easy') {
            const neg = /loss|going down|spending|below|drop|withdrawal/.test(q.clue);
            // A gain is shown with its sign: +7, not 7.
            assert.equal(q.answer, neg ? String(-n) : `+${n}`, `directed answer: "${q.clue}"`);
            return;
        }
        if (diff === 'Medium') {
            const sp = spans(q.clue);
            if (/submarine/.test(q.clue)) {
                assert.equal(q.answer, String(evalExpr(sp[0]) - digits(sp[1])), `submarine: "${q.clue}"`);
            } else if (/lift/.test(q.clue)) {
                assert.equal(q.answer, String(digits(sp[0]) + digits(sp[1])), `lift: "${q.clue}"`);
            } else if (/temperature/.test(q.clue)) {
                const start = digits(sp[0]), end = digits(sp[1]);
                assert.equal(q.answer, String(end - start), `temperature: "${q.clue}"`);
            } else {
                assert.match(q.clue, /helmet/, `medium directed context: "${q.clue}"`);
                assert.equal(q.answer, String(digits(sp[0]) - Math.abs(digits(sp[1]))), `helmet: "${q.clue}"`);
            }
            return;
        }
        const sp = spans(q.clue);
        if (/test has/.test(q.clue)) {
            const [qs, p, mm] = [digits(sp[0]), digits(sp[1]), Math.abs(digits(sp[2]))];
            if (/How many points/.test(q.clue)) {
                const w = digits(sp[3]);
                assert.equal(q.answer, String((qs - w) * p - w * mm), `test score: "${q.clue}"`);
            } else {
                const c = Number(q.answer), total = digits(sp[3]);
                assert.equal(c * p - (qs - c) * mm, total, `test reverse: "${q.clue}"`);
            }
            return;
        }
        assert.match(q.clue, /mountain/, `hard directed context: "${q.clue}"`);
        assert.equal(q.answer, String(digits(sp[0]) - digits(sp[1])), `mountain/trench: "${q.clue}"`);
    },
    'Integers/subtract': (q) => {
        const v = evalExpr(spans(q.clue).pop());
        assert.ok(v !== null, `subtract clue evaluates: "${q.clue}"`);
        assert.equal(Number(q.answer), v, `subtract answer: "${q.clue}"`);
    },
    'Integers/divide': (q) => {
        const v = evalExpr(spans(q.clue).pop());
        assert.ok(v !== null, `divide clue evaluates: "${q.clue}"`);
        assert.equal(Number(q.answer), v, `divide answer: "${q.clue}"`);
    },
    'Integers/bodmas': (q) => {
        const v = evalExpr(spans(q.clue).pop());
        assert.ok(v !== null, `bodmas clue evaluates: "${q.clue}"`);
        assert.equal(Number(q.answer), v, `bodmas answer: "${q.clue}"`);
    },
    'Decimals/place-value': (q) => {
        if (q.clue.includes('(A)')) return checkMC(q, /smallest/.test(q.clue) ? 'smallest' : 'largest');
        if (/^(Write from|Order these decimals from)/.test(q.clue)) return checkOrder(q);
        const unit = q.clue.match(/Write \$(\d+)\$ (tenths?|hundredths?) (?:\{\{constraint:)?as a decimal/);
        if (unit) {
            const k = unit[2].startsWith('tenth') ? 10 : 100;
            assert.equal(unit[2].endsWith('s'), unit[1] !== '1', `singular for one: ${q.clue}`);
            assert.ok(near(Number(q.answer), Number(unit[1]) / k, 1e-12), `unit decimal: "${q.clue}"`);
            return;
        }
        // Hard wordings: counting units of a place, adding hundredths, the halfway decimal.
        const count = q.clue.match(/^How many (thousandths|hundredths) (?:are in|make up|would you need to make) \$([\d.]+)\$\?/);
        if (count) {
            const k = count[1] === 'thousandths' ? 1000 : 100;
            assert.ok(near(Number(q.answer), Number(count[2]) * k, 1e-9), `unit count: "${q.clue}"`);
            return;
        }
        const plus = q.clue.match(/^What is \$([\d.]+)\$ plus \$(\d+)\$ hundredths\?/);
        if (plus) {
            assert.ok(near(Number(q.answer), Number(plus[1]) + Number(plus[2]) / 100, 1e-9), `add hundredths: "${q.clue}"`);
            return;
        }
        const addTo = q.clue.match(/^Add \$(\d+)\$ hundredths to \$([\d.]+)\$\./);
        if (addTo) {
            assert.ok(near(Number(q.answer), Number(addTo[2]) + Number(addTo[1]) / 100, 1e-9), `add hundredths: "${q.clue}"`);
            return;
        }
        const half = q.clue.match(/halfway between \$([\d.]+)\$ and \$([\d.]+)\$/);
        if (half) {
            assert.ok(near(Number(q.answer), (Number(half[1]) + Number(half[2])) / 2, 1e-9), `halfway: "${q.clue}"`);
            return;
        }
        const names = { 2: 'hundreds', 1: 'tens', 0: 'ones', '-1': 'tenths', '-2': 'hundredths', '-3': 'thousandths' };
        const sp = spans(q.clue);
        // "In the number $N$, ..." gives the number first; the other wordings give the digit first.
        const reversed = q.clue.startsWith('In the number');
        const d = reversed ? sp[1] : sp[0];
        const N = reversed ? sp[0] : sp[1];
        const dot = N.indexOf('.');
        const hits = [...N].map((c, i) => (c === d && i !== dot ? i : -1)).filter(i => i >= 0);
        assert.equal(hits.length, 1, `digit occurs once: "${q.clue}"`);
        const i = hits[0];
        const pos = i < dot ? dot - 1 - i : -(i - dot);
        if (/place value|which place/.test(q.clue)) {
            assert.equal(q.answer, names[pos], `place name: "${q.clue}"`);
            return;
        }
        assert.ok(near(Number(q.answer), Number(d) * 10 ** pos, 1e-12), `place value: "${q.clue}"`);
    },
    'Decimals/multiply-divide': (q) => {
        if (q.clue.includes('per ') || q.clue.includes('in total')) {
            if (/per /.test(q.clue)) {
                const price = Number(q.clue.match(/\\\$([\d.]+)\$ per/)[1]);
                const qty = Number(q.clue.match(/\$(\d+)\$ \w+\./)[1]);
                assert.ok(near(Number(q.answer), Math.round(price * qty * 100) / 100, 0.005), `unit cost total: "${q.clue}"`);
            } else {
                const qty = Number(q.clue.match(/\$(\d+)\$ \w+s of/)[1]);
                const cost = Number(q.clue.match(/\\\$([\d.]+)\$ in total/)[1]);
                assert.ok(near(Number(q.answer), Math.round((cost / qty) * 100) / 100, 0.005), `unit cost one: "${q.clue}"`);
            }
            return;
        }
        const v = evalExpr(spans(q.clue).pop());
        assert.ok(v !== null, `decimal clue evaluates: "${q.clue}"`);
        assert.ok(near(Number(q.answer), v, 1e-9 * Math.max(1, Math.abs(v))), `decimal answer: "${q.clue}" → ${q.answer} vs ${v}`);
    },
    'Fractions/simplify-convert': (q) => {
        if (q.clue.includes('(A)')) return checkMC(q, 'improper');
        const m = q.clue.match(/\\frac\{(\d+)\}\{(\d+)\} = \\frac\{(\d+|\\square)\}\{(\d+|\\square)\}/);
        assert.ok(m, `equivalent fraction clue: "${q.clue}"`);
        const n = Number(m[1]), d = Number(m[2]);
        if (m[3] === '\\square') {
            assert.equal(Number(q.answer) * d, n * Number(m[4]), `numerator box: "${q.clue}"`);
        } else {
            assert.equal(n * Number(q.answer), Number(m[3]) * d, `denominator box: "${q.clue}"`);
        }
    },
    'Fractions/fraction-of': (q) => {
        const sp = spans(q.clue);
        if (/Decrease|Increase/.test(q.clue)) {
            const X = digits(sp[0]), f = formVal(`$${sp[1]}$`);
            const exp = /Decrease/.test(q.clue) ? X * (1 - f) : X * (1 + f);
            assert.ok(near(Number(q.answer), exp, 1e-9), `fraction change: "${q.clue}"`);
            return;
        }
        // "Write $7$ as a fraction of $49$" names the part first.
        let [X, Y] = /as a fraction of/.test(q.clue) ? [Number(sp[1]), Number(sp[0])] : [Number(sp[0]), Number(sp[1])];
        // Hard converts units first: the worked line opens "$2$ hours $= 120$ minutes".
        const conv = String(q.worked || '').match(/^\$(\d+)\$ [a-z]+ \$= (\d+)\$ [a-z]+/);
        if (conv) {
            const whole = Number(conv[1]);
            const rest = sp.map(Number);
            rest.splice(rest.indexOf(whole), 1);
            X = Number(conv[2]); Y = rest[0];
        }
        const fm = q.answer.match(/^\$\\frac\{(\d+)\}\{(\d+)\}\$$/);
        if (fm) {
            const p = Number(fm[1]), r = Number(fm[2]);
            assert.ok(near(p / r, Y / X, 1e-12), `fraction of: "${q.clue}"`);
            const g = (a, b) => (b ? g(b, a % b) : a);
            assert.equal(g(p, r), 1, `simplest form: "${q.answer}"`);
        } else {
            assert.ok(near(Number(q.answer), Y / X, 1e-12), `fraction of integer: "${q.clue}"`);
        }
    },
    'Fractions/multiply-divide': (q) => {
        const m = q.clue.match(/\\frac\{(\d+)\}\{(\d+)\} \\times (\d+)/) || q.clue.match(/(\d+) \\times \\frac\{(\d+)\}\{(\d+)\}/);
        assert.ok(m, `whole x fraction clue: "${q.clue}"`);
        const [n, d, w] = m[0].startsWith('\\frac') ? [+m[1], +m[2], +m[3]] : [+m[2], +m[3], +m[1]];
        assert.ok(near(formVal(q.answer), (n * w) / d, 1e-9), `whole x fraction: "${q.clue}"`);
    },
    'Percentages/fdp-convert-order': (q) => {
        if (/in (?:asc|desc)ending order|in order|these numbers from/.test(q.clue)) return checkFormOrder(q);
        if (/(?:as|to) a percentage|^What percentage is/.test(q.clue)) {
            const v = formVal(`$${spans(q.clue)[0]}$`) * 100;
            assert.ok(near(Number(q.answer), Math.round(v * 1e6) / 1e6, 1e-6), `to percentage: "${q.clue}"`);
            return;
        }
        assert.match(q.clue, /(?:as|to) a decimal/, `fdp clue: "${q.clue}"`);
        const p = Number(spans(q.clue)[0].replace(/\\%/, ''));
        assert.ok(near(Number(q.answer), p / 100, 1e-12), `percent to decimal: "${q.clue}"`);
    },
    'Percentages/reverse-change': (q) => {
        const sp = spans(q.clue);
        const rounded = /decimal place/.test(q.clue);
        const tol = rounded ? 0.05 : 1e-9;
        if (/percentage (?:increase|decrease) from/.test(q.clue)) {
            const a = digits(sp[0]), b = digits(sp[1]);
            assert.ok(near(Number(q.answer), (Math.abs(b - a) / a) * 100, tol), `percentage change: "${q.clue}"`);
            assert.ok(Number(q.answer) >= 0, `negative percentage: "${q.clue}" → ${q.answer}`);
        } else if (/marked at/.test(q.clue)) {
            const mk = digits(sp[0]), s = digits(sp[1]);
            assert.ok(near(Number(q.answer), ((mk - s) / mk) * 100, tol), `discount: "${q.clue}"`);
        } else {
            const p = digits(sp[0]), s = digits(sp[1]);
            assert.ok(near(Number(q.answer) * (1 - p / 100), s, 1e-6), `original price: "${q.clue}"`);
        }
        if (rounded) assert.ok(dpOf(q.answer) <= 1, `1 dp answer: "${q.answer}"`);
    },
    'Percentages/increase-decrease': (q) => {
        const sp = spans(q.clue);
        const P = digits(sp[0]), u = digits(sp[1]), d = digits(sp[2]);
        assert.ok(near(Number(q.answer), P * (1 + u / 100) * (1 - d / 100), 0.005), `successive change: "${q.clue}"`);
    },
    'Financial Maths/currency': (q) => {
        if (/GST/.test(q.clue)) {
            const incl = Number(q.clue.match(/costs \$\\\$([\d.]+)\$ NZD/)[1]);
            const r2 = Number(q.clue.match(/= \\\$([\d.]+)\$ AUD/)[1]);
            assert.ok(near(Number(q.answer), (incl / 1.15) * r2, 0.005 + 1e-6), `NZD to AUD: "${q.clue}"`);
            return;
        }
        const rates = [...q.clue.matchAll(/\$\\\$1\$ AUD \$= (?:\\\$)?([\d.]+)\$ [A-Z]{3}/g)].map(m => Number(m[1]));
        const rate = rates[0];
        if (/(?:the rest|what is left) back/.test(q.clue)) {
            // Round trip: AUD out at the first rate, spend, the rest back at the second rate.
            const amt = Number(q.clue.match(/changes \$\\\$(\d+)\$ AUD/)[1]);
            const spent = Number(q.clue.match(/spend(?:s|ing) \$(?:\\\$)?([\d.]+)\$/)[1]);
            assert.equal(rates.length, 2, `two rates: "${q.clue}"`);
            assert.ok(rates[1] > rates[0], `the return rate gives less back: "${q.clue}"`);
            assert.ok(near(Number(q.answer), (amt * rate - spent) / rates[1], 0.005 + 1e-9), `round trip: "${q.clue}"`);
            return;
        }
        if (/overseas/.test(q.clue)) {
            // Local AUD price against an overseas price converted at the rate.
            const aud = Number(q.clue.match(/\$\\\$(\d+)\$ AUD/)[1]);
            const f = Number(q.clue.match(/(?:and|or) \$(?:\\\$)?([\d.]+)\$ [A-Z]{3}/)[1]);
            assert.ok(near(Number(q.answer), Math.abs(aud - f / rate), 0.005 + 1e-9), `price comparison: "${q.clue}"`);
            assert.ok(Number(q.answer) >= 5, `a clear price gap: "${q.clue}"`);
            return;
        }
        if (/on sale/.test(q.clue)) {
            const P = Number(q.clue.match(/marked at \$\\\$(\d+)\$ AUD/)[1]);
            const d = Number(q.clue.match(/(\d+)\\%\$ off/)[1]);
            assert.ok(near(Number(q.answer), (P * (100 - d) / 100) * rate, 0.005 + 1e-9), `sale price: "${q.clue}"`);
            return;
        }
        if (/fee of/.test(q.clue)) {
            // AUD out at the rate, less a flat fee in the foreign currency.
            const amt = Number(q.clue.match(/(?:changes|converts) \$\\\$(\d+)\$ AUD/)[1]);
            const fee = Number(q.clue.match(/fee of \$(?:\\\$)?([\d.]+)\$/)[1]);
            assert.ok(near(Number(q.answer), amt * rate - fee, 0.005 + 1e-9), `currency less a fee: "${q.clue}"`);
            return;
        }
        const fwd = q.clue.match(/Convert \$\\\$(\d+)\$ AUD|is \$\\\$(\d+)\$ AUD worth/);
        if (fwd) {
            const amt = Number(fwd[1] || fwd[2]);
            assert.ok(near(Number(q.answer), amt * rate, 0.005 + 1e-9), `AUD to foreign: "${q.clue}"`);
            return;
        }
        const back = q.clue.match(/(?:Convert|Find the AUD value of) \$(?:\\\$)?(\d+)\$ [A-Z]{3}/);
        assert.ok(back, `foreign to AUD wording: "${q.clue}"`);
        assert.ok(near(Number(q.answer), Number(back[1]) / rate, 0.005 + 1e-9), `foreign to AUD: "${q.clue}"`);
        assert.ok(dpOf(q.answer) <= 2, `cents: "${q.answer}"`);
    },
    'Financial Maths/gst': (q) => {
        const sp = spans(q.clue);
        // dollar amounts only (the "10%" GST span is not a price)
        const cash = [...q.clue.matchAll(/\\\$(\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
        if (/printer costs/.test(q.clue)) {
            // two GST-inclusive items: the GST in the total is (sum) ÷ 11
            assert.ok(near(Number(q.answer), (cash[0] + cash[1]) / 11, 1e-9), `GST pair: "${q.clue}"`);
            return;
        }
        if (/of \$10\\%\$ GST|is \$10\\%\$ GST/.test(q.clue)) {
            // the GST component is given: the inclusive price is 11 times it
            assert.ok(near(Number(q.answer), 11 * cash[0], 1e-9), `GST component given: "${q.clue}"`);
            return;
        }
        if (/is reduced by/.test(q.clue)) {
            // GST-inclusive sale price (marked − reduction), then the pre-GST price ÷ 1.1
            assert.ok(near(Number(q.answer), (cash[0] - cash[1]) / 1.1, 1e-9), `GST sale: "${q.clue}"`);
            return;
        }
        const incl = digits(sp[0]);
        if (/excluding GST/.test(q.clue)) assert.ok(near(Number(q.answer), incl / 1.1, 1e-9), `ex GST: "${q.clue}"`);
        else assert.ok(near(Number(q.answer), incl / 11, 1e-9), `GST component: "${q.clue}"`);
    },
    'Indices/indices-evaluate': (q) => {
        const v = evalExpr(spans(q.clue).pop());
        assert.ok(v !== null, `index clue evaluates: "${q.clue}"`);
        assert.equal(Number(q.answer), v, `index answer: "${q.clue}"`);
    },
};

// Routes a question to its verifier. The "Write ..." forms of several keys share one entry.
function verify(topic, key, q, diff) {
    const fn = VERIFY[`${topic}/${key}`];
    assert.ok(fn, `no verifier for ${topic}/${key}`);
    assert.equal(typeof q.answer, 'string', `answer is a string: ${JSON.stringify(q)}`);
    assert.ok(q.answer.length > 0 && !/NaN|undefined|null/.test(q.answer), `answer sane: "${q.answer}"`);
    fn(q, diff);
}

// ---- exclusive keys: through generateMathsQuestions, every difficulty -----------
const EXCLUSIVE = [];
for (const [topic, ops] of Object.entries(EXAM_OPS)) {
    for (const [key, entry] of Object.entries(ops)) if (entry.exclusive) EXCLUSIVE.push([topic, key]);
}

for (const [topic, key] of EXCLUSIVE) {
    for (const diff of DIFFS) {
        test(`${topic} / ${key} / ${diff}: exclusive variant always generates and verifies`, () => {
            let total = 0;
            for (let seed = 1; seed <= SEEDS_EXCL; seed++) {
                const qs = generateMathsQuestions({
                    subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty: diff,
                    count: 10, seed, stage: key === 'currency' ? 'Stage 5' : 'Stage 4', includePath: true,
                });
                assert.ok(qs.length > 0, `${topic}/${key}/${diff}/seed${seed}: no questions`);
                for (const q of qs) {
                    verify(topic, key, q, diff);
                    total++;
                }
            }
            assert.ok(total >= SEEDS_EXCL * 2, `${topic}/${key}/${diff}: only ${total} questions verified`);
        });
    }
}

// ---- extra variants: fn called directly over many seeds ------------------------
const EXTRA_COVERAGE = {
    'Integers/subtract': ['Easy', 'Medium', 'Hard'],
    'Integers/divide': ['Easy', 'Medium', 'Hard'],
    'Integers/bodmas': ['Easy', 'Medium', 'Hard'],
    'Decimals/multiply-divide': ['Easy', 'Medium', 'Hard'],
    'Fractions/simplify-convert': ['Easy', 'Medium', 'Hard'],
    'Fractions/fraction-of': ['Medium', 'Hard'],
    'Fractions/multiply-divide': ['Easy'],
    'Percentages/reverse-change': ['Medium', 'Hard'],
    'Percentages/increase-decrease': ['Hard'],
    'Financial Maths/gst': ['Hard'],
    'Indices/indices-evaluate': ['Medium', 'Hard'],
};

for (const [id, supported] of Object.entries(EXTRA_COVERAGE)) {
    const [topic, key] = id.split('/').length === 2 ? [id.split('/')[0], id.split('/')[1]] : [];
    const realTopic = id.startsWith('Financial') ? 'Financial Maths' : id.startsWith('Indices') ? 'Indices' : topic;
    const realKey = id.startsWith('Financial') ? 'gst' : id.startsWith('Indices') ? 'indices-evaluate' : key;
    for (const diff of DIFFS) {
        test(`${realTopic} / ${realKey} / ${diff}: extra variant answers verify over many seeds`, () => {
            const fn = EXAM_OPS[realTopic][realKey].fn;
            let produced = 0;
            for (let seed = 1; seed <= SEEDS_EXTRA; seed++) {
                const q = fn(mulberry32(seed), diff, {});
                if (!q) continue;
                produced++;
                verify(realTopic, realKey, q, diff);
            }
            if (supported.includes(diff)) {
                assert.ok(produced > 0, `${realTopic}/${realKey}/${diff}: extra variant never produced a question`);
            } else {
                assert.equal(produced, 0, `${realTopic}/${realKey}/${diff}: should return null at this difficulty`);
            }
        });
    }
}

// ---- multiple choice: the answer letter always points at the correct option -------
test('MC variants: letters point at the correct option and options are distinct', () => {
    let checked = 0;
    for (const [topic, key, rule] of [['Decimals', 'place-value', null], ['Fractions', 'simplify-convert', 'improper']]) {
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= 200; seed++) {
                const qs = generateMathsQuestions({
                    subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty: diff,
                    count: 6, seed, stage: 'Stage 4',
                });
                for (const q of qs) if (q.clue.includes('(A)')) { checkMC(q, rule ?? (/smallest/.test(q.clue) ? 'smallest' : 'largest')); checked++; }
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} MC questions checked`);
});
