// =============================================================
// test/topics/stage5-fixes-algebra.test.mjs — regression checks for the Stage 5
// Number & Algebra review: topic tag, surds, quadratic formula, inverse variation,
// duplicate difficulty sets, ambiguous wording, worked lines and the Hard step-up.
// Answers are recomputed from the clue text, never from the generator's helpers.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, approxEqual } from '../_helpers.mjs';
import { SUB_OPS } from '../../generators/subOps.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const SEEDS = 150;
const STAGES = ['Stage 4', 'Stage 5'];

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const squareFree = (n) => { for (let d = 2; d * d <= n; d++) if (n % (d * d) === 0) return false; return true; };
const spansOf = (clue) => [...String(clue).matchAll(/\$([^$]+)\$/g)].map(m => m[1]);

// Questions for (topic, op, difficulty) over several seeds (no size assertion).
function sample(topic, op, diff, seeds = SEEDS, count = 6) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        for (const q of genStage5({ topic, difficulty: diff, count, seed, subOpsFilter: { [topic]: [op] } })) {
            out.push({ q, seed });
        }
    }
    return out;
}
// As sample(), but asserts the op produced a usable number of questions.
function collect(topic, op, diff, seeds = SEEDS, count = 6) {
    const out = sample(topic, op, diff, seeds, count);
    assert.ok(out.length > 50, `${topic}/${op}/${diff}: only ${out.length} questions`);
    return out;
}

// ---- 1. Topic tag ---------------------------------------------------------
test('Topic tag: every op of every topic is tagged with the topic the user selected', () => {
    let checked = 0;
    for (const topic of Object.keys(SUB_OPS)) {
        for (const op of SUB_OPS[topic]) {
            for (const stage of STAGES) {
                if (op.stages && !op.stages.includes(stage)) continue;
                for (const diff of DIFFS) {
                    const qs = generateMathsQuestions({ subTopic: topic, difficulty: diff, count: 4, seed: 7,
                        stage, includePath: true, subOpsFilter: { [topic]: [op.key] } });
                    for (const q of qs) {
                        assert.equal(q.topic, topic, `${stage}/${topic}/${op.key}/${diff}: tagged "${q.topic}"`);
                        assert.ok(q.category, `${topic}/${op.key}: missing colour category`);
                        checked++;
                    }
                }
            }
        }
    }
    assert.ok(checked > 1000, `only ${checked} questions checked`);
});

// ---- 2. Surds: every product answer in simplest form ----------------------
test('Surds (Algebra surds-operate): products are simplified with a square-free radicand', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (const { q } of sample('Algebra', 'surds-operate', diff, 120)) {
            const m = q.clue.match(/(\d+)\\sqrt\{(\d+)\} \\times (\d+)\\sqrt\{(\d+)\}/);
            if (!m) continue;
            const value = Number(m[1]) * Number(m[3]) * Math.sqrt(Number(m[2]) * Number(m[4]));
            const a = String(q.answer);
            const surd = a.match(/^(\d*)√(\d+)$/);   // "√6" is a bare surd (coefficient 1)
            if (surd) {
                const coef = surd[1] === '' ? 1 : Number(surd[1]);
                assert.ok(squareFree(Number(surd[2])), `not simplest: "${q.clue}" → ${a}`);
                assert.ok(approxEqual(coef * Math.sqrt(Number(surd[2])), value), `value: "${q.clue}" → ${a}`);
            } else {
                assert.ok(/^\d+$/.test(a), `bad answer "${a}" for "${q.clue}"`);
                assert.ok(approxEqual(Number(a), value), `value: "${q.clue}" → ${a}`);
            }
            checked++;
        }
    }
    assert.ok(checked > 60, `only ${checked} surd products checked`);
});

// ---- 3. Quadratic formula: reduced exact answers --------------------------
function quadFromClue(clue) {
    const span = spansOf(clue).find(s => /x\^2/.test(s));
    assert.ok(span, `no quadratic in "${clue}"`);
    const expr = span.replace(/\s*=\s*0\s*$/, '').replace(/\s+/g, '');
    let a = 0, b = 0, c = 0;
    const coef = (s) => (s === '' || s === '+' ? 1 : s === '-' ? -1 : Number(s));
    for (const t of expr.match(/[+-]?[^+-]+/g)) {
        if (/x\^2/.test(t)) a += coef(t.replace('x^2', ''));
        else if (/x/.test(t)) b += coef(t.replace('x', ''));
        else c += Number(t);
    }
    return { a, b, c };
}

test('Quadratic formula (Equations): exact roots are fully reduced and solve the clue', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (const { q } of sample('Equations', 'quad-formula', diff, 200)) {
            const m = String(q.answer).match(/^\(?(-?\d+)±(\d+)√(\d+)\)?(?:\/(\d+))?$/);
            if (!m) continue;
            const P = Number(m[1]), K = Number(m[2]), R = Number(m[3]), D = m[4] ? Number(m[4]) : 1;
            assert.ok(squareFree(R), `radicand not square-free: ${q.answer}`);
            assert.equal(gcd(gcd(Math.abs(P), K), D), 1, `not fully reduced: "${q.clue}" → ${q.answer}`);
            assert.ok(!/\\dfrac\{[^}]*\}\{1\}/.test(q.answerDisplay), `denominator 1 kept: ${q.answerDisplay}`);
            const { a, b, c } = quadFromClue(q.clue);
            for (const sign of [1, -1]) {
                const r = (P + sign * K * Math.sqrt(R)) / D;
                assert.ok(approxEqual(a * r * r + b * r + c, 0, 1e-9), `root ${r} does not solve "${q.clue}"`);
            }
            checked++;
        }
    }
    assert.ok(checked > 20, `only ${checked} exact quadratic answers checked`);
});

// ---- 4. Inverse variation -------------------------------------------------
test('Variation (inverse-variation): every question at every difficulty is inverse variation', () => {
    for (const diff of DIFFS) {
        for (const { q } of collect('Variation & Rates of Change', 'inverse-variation', diff, 150)) {
            // explicit inverse wording, or a rate-time / workers-days context (speed × time, people × days constant)
            const explicit = /inverse|\\propto \\dfrac\{1\}|\\propto \\frac\{1\}/.test(q.clue);
            const context = /hours|days|km\/h|workers|pickers|painters|crew|journey|trip|ferry|bus|train|coach|car /.test(q.clue);
            assert.ok(explicit || context, `${diff}: not inverse variation: "${q.clue}"`);
            assert.ok(!/directly|\\propto x|\\propto x\^/.test(q.clue), `${diff}: direct wording: "${q.clue}"`);
        }
    }
});

test('Variation (inverse-variation Hard): the answer follows from the stated power law', () => {
    let checked = 0;
    for (const { q } of sample('Variation & Rates of Change', 'inverse-variation', 'Hard', 200)) {
        // only the "find y when x = Z" forms: y = k / x, k / x² or k / √x
        if (!/[Ff]ind \$y\$ when \$x = \d+\$/.test(q.clue)) continue;
        const X1 = Number(q.clue.match(/x = (\d+)\$/)[1]);
        const Y1 = Number(q.clue.match(/y = (\d+)\$/)[1]);
        const Z = [...q.clue.matchAll(/x = (\d+)\$/g)].pop()[1] * 1;
        let exp;
        if (/sqrt\{x\}/.test(q.clue)) exp = Y1 * Math.sqrt(X1) / Math.sqrt(Z);
        else if (/x\^2/.test(q.clue)) exp = Y1 * (X1 / Z) ** 2;
        else exp = Y1 * (X1 / Z);
        assert.ok(approxEqual(Number(q.answer), exp), `"${q.clue}" → ${q.answer} (expected ${exp})`);
        checked++;
    }
    assert.ok(checked > 10, `only ${checked} Hard find-y questions checked`);
});

// ---- 5. Duplicate difficulty sets -----------------------------------------
const clueSet = (topic, op, diff, seeds = [1, 2]) => {
    const s = new Set();
    for (const seed of seeds) {
        for (const q of genStage5({ topic, difficulty: diff, count: 12, seed, subOpsFilter: { [topic]: [op] } })) s.add(q.clue);
    }
    return s;
};
const sharedCount = (a, b) => [...a].filter(c => b.has(c)).length;

test('Duplicates: Algebraic Indices alg-fraction Medium and Hard share at most 2 clues', () => {
    assert.ok(sharedCount(clueSet('Algebraic Indices', 'alg-fraction', 'Medium'),
        clueSet('Algebraic Indices', 'alg-fraction', 'Hard')) <= 2);
});

test('Duplicates: Logarithms solve Easy and Medium share at most 2 clues', () => {
    assert.ok(sharedCount(clueSet('Logarithms', 'solve', 'Easy'),
        clueSet('Logarithms', 'solve', 'Medium')) <= 2);
});

test('Duplicates: Algebra and Equations simultaneous equations are different sets, every difficulty', () => {
    for (const diff of DIFFS) {
        const shared = sharedCount(clueSet('Algebra', 'simultaneous', diff, [1, 2, 3]),
            clueSet('Equations', 'simultaneous', diff, [1, 2, 3]));
        assert.ok(shared <= 2, `${diff}: ${shared} clues shared between Algebra and Equations`);
    }
});

test('Duplicates: Equations simultaneous Medium and Hard are different', () => {
    assert.ok(sharedCount(clueSet('Equations', 'simultaneous', 'Medium'),
        clueSet('Equations', 'simultaneous', 'Hard')) <= 2);
});

// ---- 6. Ambiguous wording -------------------------------------------------
test('Financial markup: no clue says "profit margin" (ambiguous between cost and selling price)', () => {
    for (const diff of DIFFS) {
        for (const { q } of collect('Financial Maths', 'markup-profit', diff, 120)) {
            assert.ok(!/profit margin/i.test(q.clue), `${diff}: ambiguous "${q.clue}"`);
        }
    }
});

test('Indices primes: index form is asked only when some prime repeats', () => {
    let repeatedIndex = 0;
    for (const diff of DIFFS) {
        for (const { q } of sample('Indices', 'primes', diff, 150)) {
            const asksIndex = /(?:in|using|use) (?:\{\{constraint:)?index form/i.test(q.clue) && !/is written \*?in index form/.test(q.clue);
            const repeats = /\^/.test(q.answer);
            if (asksIndex) assert.ok(repeats, `index form with no repeated prime: "${q.clue}" → ${q.answer}`);
            if (!repeats) assert.ok(!asksIndex, `index wording with distinct primes: "${q.clue}"`);
            if (asksIndex && repeats) repeatedIndex++;
        }
    }
    assert.ok(repeatedIndex > 0, 'no index-form prime questions were generated');
});

// ---- 7. Worked lines ------------------------------------------------------
test('Worked: parabola-sketch Hard y-intercept substitutes x = 0', () => {
    let checked = 0;
    for (const { q } of collect('Non-linear Relationships', 'parabola-sketch', 'Hard', 150)) {
        const yInt = q.answer.match(/y=(-?[\d.]+)$/);
        assert.ok(yInt, `answer has no y-intercept: ${q.answer}`);
        assert.match(q.worked, /x = 0/, `worked line does not set x = 0: ${q.worked}`);
        assert.ok(q.worked.endsWith(`= ${yInt[1]}$`), `worked ends wrongly: ${q.worked}`);
        checked++;
    }
    assert.ok(checked > 40, `only ${checked} parabola-sketch Hard questions checked`);
});

test('Worked: parabola-features Hard never writes a negative base squared as −n²', () => {
    for (const { q } of collect('Non-linear Relationships', 'parabola-features', 'Hard', 150)) {
        assert.ok(!/(^|[\s=$+\\])-\d+\^2/.test(q.worked), `"−n^2" in worked: ${q.worked}`);
    }
});

test('Worked: identify-graph uses "an" before a vowel', () => {
    for (const diff of DIFFS) {
        for (const { q } of collect('Non-linear Relationships', 'identify-graph', diff, 80)) {
            assert.ok(!/\ba exponential/.test(q.worked), `article: ${q.worked}`);
            // Easy names the type with "indicates an exponential"; Medium and Hard use other working.
            if (q.answer === 'exponential' && /indicates/.test(q.worked)) assert.match(q.worked, /indicates an exponential/);
        }
    }
});

test('Worked: no "appears 1 times" or "In 1 years" in any Algebra or Equations question', () => {
    for (const diff of DIFFS) {
        for (const topic of ['Algebra', 'Algebraic Indices']) {
            for (const op of SUB_OPS[topic].map(o => o.key)) {
                for (const { q } of sample(topic, op, diff, 60)) {
                    assert.ok(!/appears 1 times/.test(q.worked || ''), `"${q.worked}"`);
                    assert.ok(!/In 1 years/.test(`${q.clue} ${q.worked || ''}`), `"${q.clue}"`);
                }
            }
        }
        for (const op of SUB_OPS.Equations.map(o => o.key)) {
            for (const { q } of sample('Equations', op, diff, 40)) {
                assert.ok(!/In 1 years/.test(`${q.clue} ${q.worked || ''}`), `"${q.clue}"`);
            }
        }
    }
});

// ---- 8. Hard step-up ------------------------------------------------------
test('Hard step-up: Functions evaluate Hard is a composition f(g(k))', () => {
    for (const { q } of collect('Functions', 'evaluate', 'Hard', 100)) {
        assert.match(q.clue, /f\(g\(-?\d+\)\)/, `Hard is not a composition: "${q.clue}"`);
    }
});

test('Hard step-up: Indices indices-zero Hard combines zero and negative indices', () => {
    const qs = collect('Indices', 'indices-zero', 'Hard', 100).map(({ q }) => q);
    for (const q of qs) {
        assert.match(q.clue, /\^0/, `no zero index: "${q.clue}"`);
        assert.match(q.clue, /\^\{-\d+\}/, `no negative index: "${q.clue}"`);
    }
    assert.ok(qs.some((q) => /x\^0/.test(q.clue)), 'some Hard clues put the zero index on a pronumeral');
});

// ---- Logarithms kind by difficulty ----------------------------------------
test('Logarithms solve: Easy is an exponential equation; Medium is a logarithm equation', () => {
    for (const { q } of collect('Logarithms', 'solve', 'Easy', 60)) assert.ok(!/\\log/.test(q.clue), q.clue);
    for (const { q } of collect('Logarithms', 'solve', 'Medium', 60)) assert.match(q.clue, /\\log/, q.clue);
});

// ---- Algebraic Indices alg-fraction Hard kind -----------------------------
test('Algebraic Indices alg-fraction Hard: a negative fractional index gives a reciprocal', () => {
    for (const { q } of collect('Algebraic Indices', 'alg-fraction', 'Hard', 60)) {
        assert.match(q.clue, /\^\{-\\frac\{1\}\{\d+\}\}/, q.clue);
        assert.match(q.answer, /^1\//, q.answer);
    }
});
