// =============================================================
// test/topics/exam-linear.test.mjs — verifies the exam-style Linear Relationships
// variants in generators/exam/linear.js. Every answer is recomputed from the clue
// text (coordinates, gradients and intercepts parsed back out of the maths), never
// trusted from the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/linear.js';
import { mulberry32, dropRepeatedSteps } from '../../generators/genUtils.js';
import { checkStructure, gen } from '../_helpers.mjs';

const SEEDS = 80;
const near = (a, b) => Math.abs(a - b) < 1e-9;

// ---- parsing helpers -----------------------------------------------------------
// Coordinate pairs "(x, y)" in clue order.
const pairs = (clue) => [...clue.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(m => [Number(m[1]), Number(m[2])]);
// Maths spans in clue order (escaped \$ removed).
const mathSpans = (clue) => [...clue.replace(/\\\$/g, '').matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
// "y = -\frac{1}{2}x + 4" or "y=2x-3" → { m, c } (rational m as a number)
function parseLine(t) {
    const s = t.replace(/\s+/g, '').replace(/^y=/, '');
    const m = s.match(/^(-?)(?:\\frac\{(\d+)\}\{(\d+)\}|(\d*))x(?:([+-])(\d+))?$/);
    assert.ok(m, `unparsable line "${t}"`);
    const sg = m[1] === '-' ? -1 : 1;
    const mm = m[2] ? (sg * Number(m[2])) / Number(m[3]) : sg * (m[4] === '' ? 1 : Number(m[4]));
    const cc = m[5] ? (m[5] === '-' ? -1 : 1) * Number(m[6]) : 0;
    return { m: mm, c: cc };
}
// Answer-key form "y=(5/6)x+5", "y=-x-3", "y=4x" → { m, c }
function parseAnswerLine(a) {
    const m = a.match(/^y=(?:\((-?\d+)\/(\d+)\)|(-?\d*))x(?:([+-]\d+))?$/);
    assert.ok(m, `unparsable answer "${a}"`);
    if (m[1] !== undefined) return { m: Number(m[1]) / Number(m[2]), c: m[4] ? Number(m[4]) : 0 };
    const mm = m[3] === '' ? 1 : m[3] === '-' ? -1 : Number(m[3]);
    return { m: mm, c: m[4] ? Number(m[4]) : 0 };
}
// A plain answer-key fraction: "5/3", "-1/2", "4".
const ratPlain = (s) => { const [n, d] = String(s).split('/').map(Number); return d ? n / d : n; };

// ---- per-key verifiers (clue → error string or null) ---------------------------------
const VERIFY = {
    // Easy: midpoint of two given points, answer "(mx,my)".
    'midpoint/Easy': (q) => {
        const [[x1, y1], [x2, y2]] = pairs(q.clue);
        const want = `(${(x1 + x2) / 2},${(y1 + y2) / 2})`;
        return q.answer === want ? null : `expected ${want}`;
    },
    // Medium: midpoint and one end given; the other end is 2M - A. Either order of the two pairs may come first.
    'midpoint/Medium': (q) => {
        const [p0, p1] = pairs(q.clue);
        const cands = [[p0, p1], [p1, p0]].map(([M, A]) => `(${2 * M[0] - A[0]},${2 * M[1] - A[1]})`);
        return cands.includes(q.answer) ? null : `expected one of ${cands.join(' or ')}`;
    },
    // Easy: distance between two points; the answer must be whole and equal the Pythagorean length.
    'distance/Easy': (q) => {
        const [[x1, y1], [x2, y2]] = pairs(q.clue);
        const d = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        if (!Number.isInteger(d)) return `distance ${d} is not whole`;
        if (!near(Number(q.answer), d)) return `expected ${d}`;
        const pts = q.diagram && q.diagram.pts;
        return JSON.stringify(pts) === JSON.stringify([[x1, y1], [x2, y2]]) ? null : 'diagram points differ from clue';
    },
    // Easy MC: the parallel line through the point; exactly one option is it, and the letter points at it.
    'parallel-perp/Easy': (q) => {
        const lines = mathSpans(q.clue);
        const given = parseLine(lines.find(s => /^y\s*=/.test(s)));
        const [[px, py]] = pairs(q.clue);
        const want = py - given.m * px;
        const opts = [...q.clue.matchAll(/^\(([A-D])\) \$([^$]*)\$$/gm)].map(m => ({ letter: m[1], line: parseLine(m[2]) }));
        if (opts.length !== 4) return 'MC needs four options';
        const right = opts.filter(o => near(o.line.m, given.m) && near(o.line.c, want));
        if (right.length !== 1) return `expected exactly one option with m=${given.m}, c=${want}`;
        return right[0].letter === q.answer ? null : `expected ${right[0].letter}`;
    },
    // Medium: c = py - m·px, where (px, py) lies on y = mx + c and on the second line ax + by = k.
    'line-equation/Medium': (q) => {
        const [px, py] = pairs(q.clue)[0];
        const yf = mathSpans(q.clue).find(s => /^y = (-?)(\d*)x \+ c$/.test(s));
        const ym = yf.match(/^y = (-?)(\d*)x \+ c$/);
        const m = (ym[2] === '' ? 1 : Number(ym[2])) * (ym[1] === '-' ? -1 : 1);
        const lhs = mathSpans(q.clue).find(s => /^(-?)(\d*)x \+ (\d*)y = -?\d+$/.test(s));
        const lm = lhs.match(/^(-?)(\d*)x \+ (\d*)y = (-?\d+)$/);
        const a = (lm[1] === '-' ? -1 : 1) * (lm[2] === '' ? 1 : Number(lm[2]));
        const b = lm[3] === '' ? 1 : Number(lm[3]);
        if (a * px + b * py !== Number(lm[4])) return 'the point is not on the second line';
        const want = py - m * px;
        return q.answer === String(want) ? null : `expected c=${want}`;
    },
    // Hard: line through (p, 0) and (0, c): y = (-c/p)x + c, area |pc|/2.
    'line-equation/Hard': (q) => {
        const pts = pairs(q.clue);
        const xInt = pts.find(([, y]) => y === 0), yInt = pts.find(([x]) => x === 0);
        if (!xInt || !yInt) return 'clue has no x- and y-intercept points';
        const p = xInt[0], c = yInt[1];
        const line = parseAnswerLine(q.answer);
        if (!near(line.m, -c / p)) return `gradient ${line.m} ≠ ${-c / p}`;
        if (!near(line.c, c)) return `intercept ${line.c} ≠ ${c}`;
        const area = Math.abs(p * c) / 2;
        const shown = q.answerDisplay.match(/area \$(\\frac\{(\d+)\}\{2\}|\d+)\$/);
        assert.ok(shown, `area shown: ${q.answerDisplay}`);
        const shownVal = shown[2] ? Number(shown[2]) / 2 : Number(shown[1]);
        if (!near(shownVal, area)) return `area ${shownVal} ≠ ${area}`;
        const d = q.diagram;
        return d && d.pts.some(([x, y]) => x === 0 && y === c) && d.pts.some(([x, y]) => x === p && y === 0)
            ? null : 'diagram points differ';
    },
    // Easy: substitute a decimal price into s = A - Bd.
    'linear-models/Easy': (q) => {
        const [, A, B] = q.clue.match(/\$s = (\d+) - (\d+)d\$/).map(Number);
        const d = Number(q.clue.match(/\$d = ([\d.]+)\$/)[1]);
        return Number(q.answer) === A - B * d ? null : `expected ${A - B * d}`;
    },
    // Medium MC: the correct option gives the negative stall count and says it cannot be negative.
    'linear-models/Medium': (q) => {
        const [, A, B] = q.clue.match(/\$s = (\d+) - (\d+)d\$/).map(Number);
        const d0 = Number(q.clue.match(/\$d = (\d+)\$/)[1]);
        const s0 = A - B * d0;
        assert.ok(s0 < 0, `the stall count is negative: ${s0}`);
        const opts = [...q.clue.matchAll(/^\(([A-D])\) \$s = (-?\d+)\$, (.*)$/gm)]
            .map(m => ({ letter: m[1], v: Number(m[2]), why: m[3] }));
        assert.equal(opts.length, 4, 'four options');
        const right = opts.filter(o => o.v === s0 && /cannot be negative/.test(o.why));
        if (right.length !== 1) return `expected one option s = ${s0} with the negative reason`;
        return right[0].letter === q.answer ? null : `expected ${right[0].letter}`;
    },
    // Hard: both intercepts of two lines, in clue order; fractions are exact.
    'intercepts/Hard': (q) => {
        const lines = mathSpans(q.clue).filter(s => /^y\s*=/.test(s)).map(parseLine);
        assert.equal(lines.length, 2, 'two lines in the clue');
        const groups = q.answer.split(';');
        if (groups.length !== 2) return 'expected two groups';
        for (let i = 0; i < 2; i++) {
            const { m, c } = lines[i];
            const [xs, ys] = groups[i].match(/\((.+?),0\),\(0,(-?\d+)\)/).slice(1);
            if (!near(ratPlain(xs), -c / m)) return `line ${i + 1} x-intercept ${xs} ≠ ${-c / m}`;
            if (!near(Number(ys), c)) return `line ${i + 1} y-intercept ${ys} ≠ ${c}`;
        }
        return null;
    },
};

// Routes a question to its verifier by key and difficulty.
function verify(key, diff, q) {
    const fn = VERIFY[`${key}/${diff}`];
    assert.ok(fn, `no verifier for ${key}/${diff}`);
    assert.equal(typeof q.answer, 'string', 'answer is a string');
    assert.ok(q.worked && q.worked.trim().length > 0, `worked line present: ${q.clue}`);
    assert.equal(dropRepeatedSteps(q.worked), q.worked, `no repeated step in worked: ${q.worked}`);
    const err = fn(q);
    assert.equal(err, null, `${key}/${diff}: ${err} :: ${q.clue} => ${q.answer}`);
}

// The variant table: which key and difficulty each fn is assigned to.
const SUPPORTED = {
    midpoint: ['Easy', 'Medium'],
    distance: ['Easy'],
    'parallel-perp': ['Easy'],
    'line-equation': ['Medium', 'Hard'],
    'linear-models': ['Easy', 'Medium'],
    intercepts: ['Hard'],
};
const T = EXAM_OPS['Linear Relationships'];

test('linear exam variants: every key is wired and only at its assigned difficulties', () => {
    assert.deepEqual(Object.keys(T).sort(), Object.keys(SUPPORTED).sort());
    for (const [key, supported] of Object.entries(SUPPORTED)) {
        assert.equal(T[key].exclusive, false, `${key} is an extra variant, not exclusive`);
        for (const diff of ['Easy', 'Medium', 'Hard']) {
            let produced = 0;
            for (let seed = 1; seed <= SEEDS; seed++) {
                const q = T[key].fn(mulberry32(seed), diff, {});
                if (q) produced++;
            }
            if (supported.includes(diff)) {
                assert.ok(produced >= SEEDS / 2, `${key}/${diff}: only ${produced}/${SEEDS} produced`);
            } else {
                assert.equal(produced, 0, `${key}/${diff}: should be null at this difficulty`);
            }
        }
    }
});

for (const [key, supported] of Object.entries(SUPPORTED)) {
    for (const diff of supported) {
        test(`exam Linear Relationships / ${key} / ${diff}: answers recompute from the clue`, () => {
            let verified = 0;
            for (let seed = 1; seed <= 200; seed++) {
                const q = T[key].fn(mulberry32(seed), diff, {});
                if (!q) continue;
                verify(key, diff, q);
                verified++;
            }
            assert.ok(verified >= 100, `${key}/${diff}: only ${verified} verified`);
        });
    }
}

// Every new op × difficulty also runs through the generator's own pipeline and structure check.
for (const [key, supported] of Object.entries(SUPPORTED)) {
    for (const diff of supported) {
        test(`exam Linear Relationships / ${key} / ${diff}: generated questions pass the structure check`, () => {
            for (let seed = 1; seed <= 12; seed++) {
                const qs = gen({ topic: 'Linear Relationships', difficulty: diff, count: 8, seed, subOpsFilter: { 'Linear Relationships': [key] } });
                for (const q of qs) checkStructure(q, `${key}/${diff}/seed${seed}`, assert);
            }
        });
    }
}
