// =============================================================
// test/topics/stage5-final-gaps.test.mjs
// Recomputes every answer of the Stage 5 gap ops from the clue text alone:
//   Financial Maths  loans-bnpl
//   Logarithms       exp-equations-logs
//   Functions        inverse-composite
//   Volume           composite-removed
// Each clue is parsed with a kind-specific reader, the maths is redone, and the
// generated answer must agree. Rounded answers must state their rounding and
// keep their trailing zeros.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { DIFFS } from '../_helpers.mjs';

const SEEDS = [101, 202, 303, 404, 505, 606, 707, 808, 909, 1010];
const PER_SEED = 30;

function collect(topic, key, difficulty, includePath) {
    const out = [];
    for (const seed of SEEDS) {
        out.push(...generateMathsQuestions({
            subTopics: [topic], subOpsFilter: { [topic]: [key] }, difficulty,
            count: PER_SEED, seed, stage: 'Stage 5', includePath,
        }));
    }
    return out;
}

// Every $\$n$ dollar amount in the clue, in order.
const dollars = (clue) => [...clue.matchAll(/\\\$(\d+)/g)].map(m => Number(m[1]));
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

// Linear function text "ax + b", "x - 4", "2x" → [a, b].
function readLinear(text) {
    const m = String(text).trim().match(/^(-?\d*)x(?: ([+-]) (\d+))?$/);
    assert.ok(m, `not a linear expression: ${text}`);
    const a = m[1] === '' ? 1 : m[1] === '-' ? -1 : Number(m[1]);
    const b = m[2] ? (m[2] === '-' ? -1 : 1) * Number(m[3]) : 0;
    return [a, b];
}

// ---- Financial: loans-bnpl ------------------------------------------------
function checkLoan(q, difficulty) {
    const c = q.clue;
    const ans = Number(q.answer);
    if (difficulty === 'Easy') {
        const [P] = dollars(c);
        if (/fee/.test(c)) {
            const fee = dollars(c)[1];
            assert.ok(near(ans, P + 4 * fee), `BNPL total: ${c} → ${q.answer}`);
        } else {
            assert.ok(near(ans, P / 4), `BNPL instalment: ${c} → ${q.answer}`);
        }
        return;
    }
    if (difficulty === 'Medium') {
        if (/cash/.test(c)) {
            const [C, D, M, F] = dollars(c);
            assert.ok(near(ans, D + 12 * M + F - C), `cash vs plan: ${c} → ${q.answer}`);
            return;
        }
        const [P] = dollars(c);
        const r = Number(c.match(/(\d+)\\%/)[1]);
        const nRep = c.match(/in \$(\d+)\$ equal monthly/);
        const t = nRep ? Number(nRep[1]) / 12 : Number(c.match(/\$(\d+)\$ years?/)[1]);
        const I = P * r * t / 100;
        if (/nearest cent/.test(c)) {
            const expect = Math.round((P + I) * 100 / (12 * t)) / 100;
            assert.ok(near(ans, expect, 1e-9), `monthly: ${c} → ${q.answer}`);
            assert.match(q.answerDisplay, /\.\d\d$/, 'monthly repayment keeps two decimal places');
            assert.match(c, /nearest cent/, 'rounding is stated');
        } else if (/total amount repaid|total repaid/.test(c)) {
            assert.ok(near(ans, P + I), `total repaid: ${c} → ${q.answer}`);
        } else {
            assert.ok(near(ans, I), `interest: ${c} → ${q.answer}`);
        }
        return;
    }
    // Hard
    if (/late fee/.test(c)) {
        const [P, L] = dollars(c);
        const r = Number(c.match(/(\d+)\\%/)[1]);
        const m = Number(c.match(/\$(\d+)\$ months/)[1]);
        const I = P * r * m / 1200;
        assert.ok(near(ans, L - I), `late fee vs card: ${c} → ${q.answer}`);
        return;
    }
    // flat rate from equal monthly repayments
    const [P, M] = dollars(c);
    const n = Number((c.match(/in \$(\d+)\$ equal monthly/) || c.match(/with \$(\d+)\$ repayments/))[1]);
    const t = n / 12;
    const rate = (n * M - P) * 100 / (P * t);
    assert.ok(near(ans, rate, 1e-9), `flat rate: ${c} → ${q.answer}`);
    assert.match(q.answerDisplay, /%/, 'rate shown as a percentage');
}

// ---- Logarithms: exp-equations-logs ---------------------------------------
function checkExpLogs(q, difficulty) {
    const c = q.clue;
    const ans = Number(q.answer);
    if (difficulty === 'Easy') {
        const m = c.match(/(\d+)\\times (\d+)\^\{x\} \+ (\d+) = (\d+)/);
        const [a, b, k, N] = m.slice(1).map(Number);
        const x = Math.log((N - k) / a) / Math.log(b);
        assert.ok(near(ans, x, 1e-9), `Easy exp: ${c} → ${q.answer}`);
        assert.ok(Number.isInteger(ans), 'Easy answer is exact');
        return;
    }
    if (difficulty === 'Medium') {
        const m = c.match(/\$(\d+)\^\{x\} = (\d+)\$/);
        const b = Number(m[1]), N = Number(m[2]);
        const x = Math.log(N) / Math.log(b);
        assert.equal(q.answer, x.toFixed(1), `Medium exp: ${c}`);
        assert.match(q.answer, /\.\d$/, 'one decimal place kept');
        assert.match(c, /1 (decimal place|d\.p\.)/, 'rounding stated');
        return;
    }
    const m = c.match(/(?:(\d+)\\times )?(\d+)\^\{x\} = (\d+)/);
    const a = m[1] ? Number(m[1]) : 1, b = Number(m[2]), cc = Number(m[3]);
    const x = Math.log(cc / a) / Math.log(b);
    assert.equal(q.answer, x.toFixed(2), `Hard exp: ${c}`);
    assert.match(q.answer, /\.\d\d$/, 'two decimal places kept (trailing zeros)');
    assert.match(c, /2 (decimal places|d\.p\.)/, 'rounding stated');
}

// ---- Functions: inverse-composite -----------------------------------------
function checkInverseComposite(q, difficulty) {
    const c = q.clue;
    if (difficulty === 'Easy') {
        // One step: undo a shift (f(x) = x ± b, inverse x ∓ b) or a multiple (f(x) = ax, inverse x/a).
        const shift = c.match(/f\(x\) = x ([+-]) (\d+)\$/), multiple = c.match(/f\(x\) = (\d+)x\$/);
        assert.ok(shift || multiple, `easy inverse form: ${c}`);
        if (shift) {
            const b = (shift[1] === '+' ? 1 : -1) * Number(shift[2]);
            assert.equal(q.answer, `x ${b > 0 ? '-' : '+'} ${Math.abs(b)}`, `easy shift inverse: ${c}`);
        } else {
            assert.equal(q.answer, `x/${multiple[1]}`, `easy multiple inverse: ${c}`);
        }
        return;
    }
    if (difficulty === 'Medium') {
        if (/f\(g\(/.test(c)) {
            // Medium composite: f(g(k)) for a number k (two substitutions).
            const m = c.match(/f\(x\) = (.+?)\$ and \$g\(x\) = (.+?)\$/);
            const [a, b] = readLinear(m[1]), [cc, d] = readLinear(m[2]);
            const k = Number(c.match(/f\(g\((-?\d+)\)\)/)[1]);
            assert.ok(near(Number(q.answer), a * (cc * k + d) + b), `Medium composite: ${c} → ${q.answer}`);
            return;
        }
        const [a, b] = readLinear(c.match(/f\(x\) = (.+?)\$/)[1]);
        const m = String(q.answer).match(/^\(x ([+-]) (\d+)\)\/(\d+)$/);
        assert.ok(m, `inverse form: ${q.answer}`);
        const B = (m[1] === '-' ? 1 : -1) * Number(m[2]), A = Number(m[3]);
        assert.equal(A, a, 'inverse divides by the gradient');
        assert.equal(B, b, 'inverse removes the intercept');
        // f(f⁻¹(x)) = x at a test point
        const x0 = 7;
        assert.ok(near(a * ((x0 - B) / A) + b, x0), `inverse check: ${c}`);
        return;
    }
    const [a, b] = readLinear(c.match(/f\(x\) = (.+?)\$/)[1]);
    const [cc, d] = readLinear(c.match(/g\(x\) = (.+?)\$/)[1]);
    const fg = (x) => a * (cc * x + d) + b;
    if (/f\(g\(x\)\) = -?\d+\$/.test(c)) {
        const k = Number(c.match(/f\(g\(x\)\) = (-?\d+)\$/)[1]);
        assert.ok(near(fg(Number(q.answer)), k), `solve f(g(x)) = k: ${c} → ${q.answer}`);
        assert.ok(Number.isInteger(Number(q.answer)), 'integer solution');
        return;
    }
    // f(g(x)) as an expression: compare the answer with the composition at test points
    const [pa, pb] = readLinear(q.answer);
    for (const x of [-3, 0, 2, 5]) assert.ok(near(pa * x + pb, fg(x)), `expression at x=${x}: ${c} → ${q.answer}`);
}

// ---- Volume: composite-removed --------------------------------------------
function checkCompositeRemoved(q, difficulty) {
    const c = q.clue;
    // Exam-style Hard variant (generators/exam/mensuration.js): "$a$ cm by $b$ cm by $h$ cm",
    // a hole of radius r along the h edge, remaining volume (N − Mπ) cm³ with M = h r².
    const solid = c.match(/\$(\d+)\$ cm by \$(\d+)\$ cm by \$(\d+)\$ cm/);
    if (solid) {
        assert.equal(difficulty, 'Hard', `exam variant is Hard only: ${c}`);
        const [a, b, h] = solid.slice(1).map(Number);
        const m = c.match(/\$\(([\d\\,]+) - (\d+)\\pi\)\$ cm³/);
        assert.ok(m, `remaining volume is (N − Mπ) cm³: ${c}`);
        assert.equal(Number(m[1].replace(/\\,/g, '')), a * b * h, `cuboid volume: ${c}`);
        const r = Number(q.answer);
        assert.equal(Number(m[2]), r * r * h, `Hard radius: ${c} → ${q.answer}`);
        assert.match(q.answerDisplay, /^\$r = \d+\\text\{ cm\}\$$/, `Hard radius key says "r = n cm": ${q.answerDisplay}`);
        assert.ok(2 * r <= Math.min(a, b) - 2, `radius hole fits the base with walls: ${c}`);
        return;
    }
    // Medium hollow cylinder: V = π(R² − r²)h
    const pipe = c.match(/outer radius \$(\d+)\\text\{ cm\}\$, inner radius \$(\d+)\\text\{ cm\}\$ and length \$(\d+)\\text\{ cm\}\$/);
    if (pipe) {
        assert.equal(difficulty, 'Medium', `pipe is Medium: ${c}`);
        const [R, r, h] = pipe.slice(1).map(Number);
        assert.ok(r < R, `inner radius is smaller: ${c}`);
        const k = (R * R - r * r) * h;
        if (/in terms of/.test(c)) assert.equal(q.answer, `${k}π`, `pipe exact: ${c}`);
        else {
            assert.ok(near(Number(q.answer), k * Math.PI, 0.05), `pipe 1 d.p.: ${c} → ${q.answer}`);
            assert.match(q.answer, /\.\d$/, 'one decimal place kept');
            assert.match(c, /1 (decimal place|d\.p\.)/, 'rounding stated');
        }
        return;
    }
    // every clue names the three dimensions, and the hole is "length $l … and width $w"
    const box = c.match(/length \$(\d+)\\text\{ cm\}\$, width \$(\d+)\\text\{ cm\}\$ and height \$(\d+)\\text\{ cm\}\$/);
    assert.ok(box, `dimensions named (length, width, height): ${c}`);
    const [L, W, H] = box.slice(1).map(Number);
    const hole = c.match(/length \$(\d+)\\text\{ cm\}\$ and width \$(?:(\d+)\\text\{ cm\}\$)?/);
    if (difficulty === 'Easy') {
        const [l, w] = [Number(hole[1]), Number(hole[2])];
        assert.equal(q.answer, String(L * W * H - l * w * H), `Easy remaining: ${c}`);
        assert.ok(l <= L - 2 && w <= W - 2, `hole leaves walls: ${c}`);
        return;
    }
    if (difficulty === 'Medium' && /triangular/.test(c)) {
        // a groove of triangular cross-section along the length: V = LWH − ½btL
        const [b, t] = c.match(/base \$(\d+)\\text\{ cm\}\$ and height \$(\d+)\\text\{ cm\}\$/).slice(1).map(Number);
        assert.ok(b <= W - 2 && t <= H - 2, `groove leaves walls: ${c}`);
        assert.equal(q.answer, String(L * W * H - (b * t / 2) * L), `Medium groove: ${c}`);
        return;
    }
    if (difficulty === 'Medium') {
        const r = Number(c.match(/radius \$(\d+)/)[1]);
        const k = r * r * H, Vc = L * W * H;
        if (/in terms of/.test(c)) {
            assert.equal(q.answer, `${Vc} - ${k}π`, `Medium exact: ${c}`);
        } else {
            assert.ok(near(Number(q.answer), Vc - k * Math.PI, 0.05), `Medium 1 d.p.: ${c} → ${q.answer}`);
            assert.match(q.answer, /\.\d$/, 'one decimal place kept');
            assert.match(c, /1 (decimal place|d\.p\.)/, 'rounding stated');
        }
        return;
    }
    // Hard
    if (/\\pi/.test(c)) {
        const m = c.match(/\$(\d+) - (\d+)\\pi/);
        const k = Number(m[2]);
        assert.equal(k, Number(q.answer) ** 2 * H, `Hard radius: ${c} → ${q.answer}`);
        assert.match(q.answerDisplay, /^\$r = \d+\\text\{ cm\}\$$/, `Hard radius key says "r = n cm": ${q.answerDisplay}`);
        assert.ok(Number(q.answer) * 2 <= Math.min(L, W) - 2, `radius hole fits the base with walls: ${c}`);
        return;
    }
    const l = Number(hole[1]);
    const R = Number(c.match(/(?:remaining volume is|remains is|leaving a volume of|volume left is) \$(\d+)/)[1]);
    const w = Number(q.answer);
    assert.equal(R, H * (L * W - l * w), `Hard width: ${c} → ${q.answer}`);
    assert.match(q.answerDisplay, /^\$w = \d+\\text\{ cm\}\$$/, `Hard width key says "w = n cm": ${q.answerDisplay}`);
}

const CHECKS = {
    'Financial Maths|loans-bnpl': checkLoan,
    'Logarithms|exp-equations-logs': checkExpLogs,
    'Functions|inverse-composite': checkInverseComposite,
    'Volume|composite-removed': checkCompositeRemoved,
};
const PATH = { 'Logarithms|exp-equations-logs': true, 'Functions|inverse-composite': true };

for (const [id, check] of Object.entries(CHECKS)) {
    const [topic, key] = id.split('|');
    for (const difficulty of DIFFS) {
        test(`${topic} / ${key} / ${difficulty}: every answer recomputes from its clue`, () => {
            const qs = collect(topic, key, difficulty, !!PATH[id]);
            assert.ok(qs.length >= 60, `enough questions (got ${qs.length})`);
            for (const q of qs) {
                assert.equal(q.subOp, key);
                assert.equal(q.difficulty, difficulty);
                assert.ok(q.worked && !/\n/.test(q.worked), 'one-line worked solution');
                check(q, difficulty);
            }
        });
    }
}
