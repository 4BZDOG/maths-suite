// =============================================================
// test/topics/stage5-core-graphs-finance.test.mjs
// Stage 5 Core additions: exponential graphs (Non-linear), equation of a
// line (Linear) and simple vs compound interest (Financial Maths).
// For every new op x difficulty, ~84 questions are generated and each answer
// is recomputed from the clue text (or, for the line read from a graph, from
// the diagram's plotted points). Every clue must also fill a worksheet page.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = [1, 2, 3, 4, 5, 6, 7].map(i => i * 7919);
const PAGE = 12;

function genOp(topic, key, difficulty) {
    const realError = console.error;
    console.error = () => {};
    try {
        return SEEDS.flatMap(seed => generateMathsQuestions({
            subTopic: topic, subOpsFilter: { [topic]: [key] },
            difficulty, count: PAGE, seed, stage: 'Stage 5', includePath: false,
        }));
    } finally {
        console.error = realError;
    }
}

// ---- rational helpers for line equations ----------------------------------
const eqRat = (a, b) => a.n * b.d === b.n * a.d;
function rat(n, d) { const g = gcd(Math.abs(n), Math.abs(d)); const s = d < 0 ? -1 : 1; return { n: s * n / g, d: Math.abs(d) / g }; }
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

// "y=(-2/3)x-3", "y=-3x", "y=x+3", "y=(1/2)x-2" → { m, c }
function parseLineAnswer(ans) {
    const mm = ans.match(/^y=(?:\((-?\d+)\/(\d+)\)|(-?\d*))x(?:([+-]\d+))?$/);
    if (!mm) return null;
    let m;
    if (mm[1] !== undefined) m = rat(Number(mm[1]), Number(mm[2]));
    else if (mm[3] === '' ) m = rat(1, 1);
    else if (mm[3] === '-') m = rat(-1, 1);
    else m = rat(Number(mm[3]), 1);
    return { m, c: mm[4] ? Number(mm[4]) : 0 };
}

// Gradient text from a clue: "-\frac{3}{4}", "3", "-2"
function parseGradient(txt) {
    const f = txt.match(/^(-?)\\frac\{(\d+)\}\{(\d+)\}$/);
    if (f) return rat((f[1] ? -1 : 1) * Number(f[2]), Number(f[3]));
    return rat(Number(txt), 1);
}

// ---- financial helpers (integer cents, half-up once at the end) -----------
// Compound amount in cents for principal P (dollars), rate r (%), n years.
function compoundCents(P, r, n) {
    const num = P * Math.pow(100 + r, n);
    const den = Math.pow(100, n - 1);
    return Math.floor((2 * num + den) / (2 * den));
}
const toCents = (s) => Math.round(parseFloat(s) * 100);
const firstDollar = (c) => Number(c.match(/\\\$(\d+)/)[1]);
const pcts = (c) => [...c.matchAll(/(\d+)\\%/g)].map(m => Number(m[1]));
const years = (c) => Number(c.match(/\$(\d+)\$ years/)[1]);

// ---- per-op verifiers: return null when correct, else a message -----------
function verifyExponential(q, diff) {
    const c = q.clue;
    if (diff === 'Easy') {
        if (/when \$x = /.test(c)) {
            const b = Number(c.match(/y = (\d+)\^x/)[1]);
            const xv = Number(c.match(/\$x = (-?\d+)\$/)[1]);
            const want = xv < 0 ? `1/${Math.pow(b, -xv)}` : String(Math.pow(b, xv));
            return q.answer === want ? null : `expected ${want}`;
        }
        if (/-intercept/.test(c)) return q.answer === '1' ? null : 'y-intercept of a^x is always 1';
        if (/asymptote/.test(c)) return q.answer === 'y=0' ? null : 'asymptote of a^x is y = 0';
        // trend
        const flipped = /\\left\(\\frac\{1\}/.test(c);
        const b = flipped ? Number(c.match(/\\frac\{1\}\{(\d+)\}/)[1]) : Number(c.match(/y = (\d+)\^x/)[1]);
        const want = (flipped || b < 1) ? 'decreasing' : 'increasing';
        return q.answer === want ? null : `expected ${want}`;
    }
    if (diff === 'Medium') {
        if (/Complete the table|missing/.test(c)) {
            const b = Number(c.match(/y = (\d+)\^x/)[1]);
            const xs = c.match(/\$x = ([\d, ]+)\$/)[1].split(', ').map(Number);
            const seg = c.match(/\$([^$]*\?[^$]*)\$/)[1].replace(/^y = /, '').split(', ');
            const idx = seg.indexOf('?');
            for (let j = 0; j < xs.length; j++) {
                if (j !== idx && Number(seg[j]) !== Math.pow(b, xs[j])) return 'table row inconsistent';
            }
            const want = String(Math.pow(b, xs[idx]));
            return q.answer === want ? null : `expected ${want}`;
        }
        if (/Answer (\{\{constraint:)?yes or no/.test(c)) {
            const b = Number(c.match(/y = (\d+)\^x/)[1]);
            const [x, y] = c.match(/\((\d+), (\d+)\)/).slice(1).map(Number);
            const want = Math.pow(b, x) === y ? 'Yes' : 'No';
            return q.answer === want ? null : `expected ${want}`;
        }
        // growth in context
        const P = Number(c.match(/starts (?:with|at) \$(\d+)\$/)[1]);
        const b = /doubles/.test(c) ? 2 : 3;
        const n = Number(c.match(/after \$(\d+)\$/)[1]);
        const want = String(P * Math.pow(b, n));
        return q.answer === want ? null : `expected ${want}`;
    }
    // Hard
    if (/steeper|steeply/.test(c)) {
        const [a, b] = [...c.matchAll(/y = (\d+)\^x/g)].map(m => Number(m[1]));
        const want = `y=${Math.max(a, b)}^x`;
        return q.answer === want ? null : `expected ${want}`;
    }
    if (/intersect|meet/.test(c)) {
        return q.answer === '(0,1)' ? null : 'curves a^x and b^x meet at (0, 1)';
    }
    if (/Find the value of \$a\$|What is \$a\$/.test(c)) {
        const [x, Y] = c.match(/\((\d+), (\d+)\)/).slice(1).map(Number);
        const a = Math.round(Math.pow(Y, 1 / x));
        if (Math.pow(a, x) !== Y) return 'no integer base for this point';
        return q.answer === `a=${a}` ? null : `expected a=${a}`;
    }
    // exceed: first whole period with more than T
    const P = Number(c.match(/starts (?:with|at) \$(\d+)\$/)[1]);
    const T = Number(c.match(/(?:exceeds|than) \$(\d+)\$/)[1]);
    const b = /doubles/.test(c) ? 2 : 3;
    let n = 1;
    while (P * Math.pow(b, n) <= T) n++;
    return q.answer === String(n) ? null : `expected ${n}`;
}

function verifyLine(q, diff) {
    const c = q.clue;
    // Medium: the lines y = mx + c and ax + by = k meet at (px, py); c = py - m·px (substitution only).
    const ic = c.match(/y = (-?)(\d*)x \+ c\$/);
    if (ic) {
        const [px, py] = [...c.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(m => [Number(m[1]), Number(m[2])])[0];
        const m = (ic[2] === '' ? 1 : Number(ic[2])) * (ic[1] === '-' ? -1 : 1);
        const want = py - m * px;
        return q.answer === String(want) ? null : `expected c=${want}`;
    }
    if (q.diagram) {
        const [[x0, y0], [x1, y1]] = q.diagram.pts;
        if (x0 !== 0) return 'diagram has no y-intercept point';
        const m = rat(y1 - y0, x1);
        const got = parseLineAnswer(q.answer);
        return got && eqRat(got.m, m) && got.c === y0 ? null : `expected m=${m.n}/${m.d}, c=${y0}`;
    }
    const pts = [...c.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(m => [Number(m[1]), Number(m[2])]);
    if (pts.length >= 2) {
        const [[x0, y0], [x1, y1]] = pts;
        if (x0 !== 0) return 'description has no y-intercept point';
        const m = rat(y1 - y0, x1 - x0);
        const got = parseLineAnswer(q.answer);
        return got && eqRat(got.m, m) && got.c === y0 ? null : `expected m=${m.n}/${m.d}, c=${y0}`;
    }
    const read = c.match(/\$y = (-?\d+) ([+-]) (\d*)x\$/);
    if (read) {
        const k = read[3] === '' ? 1 : Number(read[3]);
        const m = read[2] === '-' ? -k : k;
        const want = `m=${m}, c=${Number(read[1])}`;
        return q.answer === want ? null : `expected ${want}`;
    }
    if (/gradient \$/.test(c)) {
        const g = c.match(/gradient \$([^$]+)\$/)[1];
        const cy = c.match(/intercept \$(-?\d+)\$/) || c.match(/\(0, (-?\d+)\)/);
        const got = parseLineAnswer(q.answer);
        const m = parseGradient(g);
        return got && eqRat(got.m, m) && got.c === Number(cy[1]) ? null : `expected gradient ${g}, c=${cy[1]}`;
    }
    if (/gradient of/.test(c)) {
        const want = /\$y = /.test(c) ? '0' : 'undefined';
        return q.answer === want ? null : `expected ${want}`;
    }
    if (/horizontal or (a )?vertical/.test(c)) {
        const want = /\$y = /.test(c) ? 'horizontal' : 'vertical';
        return q.answer === want ? null : `expected ${want}`;
    }
    const [x, y] = pts[0];
    if (/vertical|\$y\$-axis/.test(c)) return q.answer === `x=${x}` ? null : `expected x=${x}`;
    return q.answer === `y=${y}` ? null : `expected y=${y}`;
}

function verifyFinance(q, diff) {
    const c = q.clue;
    const P = firstDollar(c);
    if (diff === 'Easy') {
        const r = pcts(c)[0];
        const siC = P * r * 2;
        const ciC = compoundCents(P, r, 2) - P * 100;
        const m = q.answer.match(/SI=([\d.]+), CI=([\d.]+)/);
        if (!m) return 'answer not in SI/CI form';
        return toCents(m[1]) === siC && toCents(m[2]) === ciC ? null : `expected SI=${siC / 100}, CI=${ciC / 100}`;
    }
    if (diff === 'Medium') {
        const n = years(c);
        if (!/Which/.test(c)) {
            const r = pcts(c)[0];
            const gap = (compoundCents(P, r, n) - P * 100) - P * r * n;
            return toCents(q.answer) === gap ? null : `expected ${gap / 100}`;
        }
        const rA = Number(c.match(/Option A[^$]*\$(\d+)\\%\$/)[1]);
        const rB = Number(c.match(/Option B[^$]*\$(\d+)\\%\$/)[1]);
        const simpleC = P * 100 + P * rA * n;
        const compC = compoundCents(P, rB, n);
        const w = compC > simpleC ? 'B' : 'A';
        const d = Math.abs(compC - simpleC);
        const m = q.answer.match(/^Option ([AB]), ([\d.]+)$/);
        return m && m[1] === w && toCents(m[2]) === d ? null : `expected Option ${w}, ${d / 100}`;
    }
    if (/whole years|whole number of years/.test(c)) {
        const [rS, rC] = pcts(c);
        let want = null;
        for (let yr = 1; yr <= 10 && want === null; yr++) {
            if (compoundCents(P, rC, yr) - P * 100 > P * rS * yr) want = yr;
        }
        return want !== null && q.answer === String(want) ? null : `expected ${want}`;
    }
    const [rS, rC] = pcts(c);
    const n = years(c);
    const simpleC = P * 100 + P * rS * n;
    const A = compoundCents(P, rC, n);
    const label = A > simpleC ? 'Compound' : 'Simple';
    const d = Math.abs(A - simpleC);
    const m = q.answer.match(/^(Simple|Compound) offer, ([\d.]+)$/);
    return m && m[1] === label && toCents(m[2]) === d ? null : `expected ${label} offer, ${d / 100}`;
}

const OPS = [
    { topic: 'Non-linear Relationships', key: 'exponential-graph', verify: verifyExponential },
    { topic: 'Linear Relationships', key: 'line-equation', verify: verifyLine },
    { topic: 'Financial Maths', key: 'simple-vs-compound', verify: verifyFinance },
];

for (const { topic, key, verify } of OPS) {
    for (const diff of DIFFS) {
        test(`${topic} / ${key} / ${diff}: every answer recomputes from its clue`, () => {
            const qs = genOp(topic, key, diff);
            assert.ok(qs.length >= SEEDS.length * PAGE * 0.9, `only ${qs.length} questions`);
            const bad = [];
            for (const q of qs) {
                assert.equal(q.difficulty, diff);
                assert.ok(q.worked && q.worked.trim().length > 0, `no worked line: ${q.clue}`);
                const err = verify(q, diff);
                if (err) bad.push(`${err} :: ${q.clue} => ${q.answer}`);
            }
            assert.equal(bad.length, 0, `${bad.length} wrong answer(s):\n  ${bad.slice(0, 5).join('\n  ')}`);
        });

        test(`${topic} / ${key} / ${diff}: each page fills at least 10 of ${PAGE}`, () => {
            for (const seed of SEEDS) {
                const realError = console.error;
                console.error = () => {};
                let n;
                try {
                    n = generateMathsQuestions({
                        subTopic: topic, subOpsFilter: { [topic]: [key] },
                        difficulty: diff, count: PAGE, seed, stage: 'Stage 5', includePath: false,
                    }).length;
                } finally {
                    console.error = realError;
                }
                assert.ok(n >= 10, `seed ${seed}: only ${n} of ${PAGE}`);
            }
        });
    }
}
