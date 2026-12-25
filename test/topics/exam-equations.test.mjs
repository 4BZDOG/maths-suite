// =============================================================
// test/topics/exam-equations.test.mjs — verifies the Year 9 Path exam-style variants in
// generators/exam/equations.js (spec sections 5A and 5B) and the algebraic angle questions
// (Geometry / Properties of Geometrical Figures). Every answer is recomputed from the clue
// text (or the diagram labels), never trusted from the generator: equations are solved by
// evaluating the LaTeX sides, inequalities are checked at their boundary and either side of it,
// formulas are rearranged by substituting random values, and simultaneous prices are re-added.
// Also checks the Equations brackets / fractions polish in generators/exam/algebra.js.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/equations.js';
import { EXAM_OPS as ALGEBRA_OPS } from '../../generators/exam/algebra.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 120;

// ---- parsing and evaluation -----------------------------------------------------------
// Maths spans in a clue: the text between pairs of unescaped $ signs. "\$" is kept as "\$".
function spans(text) {
    const masked = text.replace(/\\\$/g, '\u0001');
    return [...masked.matchAll(/\$([^$]*)\$/g)].map(m => m[1].replace(/\u0001/g, '\\$'));
}
// The braces group starting at s[pos] === '{': returns [content, indexAfter].
function group(s, pos) {
    assert.equal(s[pos], '{', `expected a brace group in "${s}"`);
    let depth = 0;
    for (let i = pos; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}') { depth--; if (depth === 0) return [s.slice(pos + 1, i), i + 1]; }
    }
    throw new Error(`unbalanced braces: ${s}`);
}
// LaTeX maths used in the variants → a JavaScript expression.
function toJs(tex) {
    let s = tex.replace(/\\\$/g, '');
    for (let i = s.indexOf('\\frac'); i >= 0; i = s.indexOf('\\frac')) {
        const [num, j] = group(s, i + 5);
        const [den, k] = group(s, j);
        s = `${s.slice(0, i)}((${num})/(${den}))${s.slice(k)}`;
    }
    s = s.replace(/\\sqrt\{([^{}]*)\}/g, '\u0001($1)');
    s = s.replace(/\\times/g, '*').replace(/\\div/g, '/').replace(/\s+/g, '');
    s = s.replace(/\^\{?(\d)\}?/g, '**$1').replace(/²/g, '**2');
    s = s.replace(/([0-9a-zA-Z)])(?=[a-zA-Z(])/g, '$1*');        // 2x → 2*x, 3( → 3*(, ut → u*t
    s = s.replace(/\u0001/g, 'Math.sqrt');
    if (!/^[0-9a-zA-Z+\-*\/().\s]*$|Math\.sqrt/.test(s)) throw new Error(`unsafe maths: ${tex}`);
    return s;
}
// Letters a maths string uses as pronumerals (commands such as \frac are not letters here).
function lettersOf(tex) {
    return [...new Set((tex.replace(/\\[a-zA-Z]+/g, '').match(/[a-zA-Z]/g) || []))];
}
function evalTex(tex, env) {
    const names = Object.keys(env);
    return Function(...names, `"use strict"; return (${toJs(tex)});`)(...names.map(n => env[n]));
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
// Solve f(v) = 0 for a linear f (f is evaluated at 0 and 1).
function solveLinear(f) {
    const f0 = f(0), f1 = f(1), slope = f1 - f0;
    assert.notEqual(slope, 0, 'equation is linear with a non-zero coefficient');
    return -f0 / slope;
}
// A stated answer that is a whole number or a fraction n/d.
function parseNum(s) {
    const [n, d = '1'] = String(s).split('/');
    const v = Number(n) / Number(d);
    assert.ok(Number.isFinite(v), `numeric answer "${s}"`);
    return v;
}
// Relations used in inequality clues.
const REL_JS = { '\\geq': '>=', '\\leq': '<=', '>': '>', '<': '<', '≥': '>=', '≤': '<=' };
const holds = (op, a, b) => ({ '>=': a >= b, '<=': a <= b, '>': a > b, '<': a < b })[op];

// Every worked line must avoid "X = X": no maths span with identical sides.
function assertNoTautology(q) {
    for (const sp of spans(q.worked || '')) {
        const parts = sp.split('=');
        if (parts.length === 2) {
            assert.notEqual(parts[0].trim(), parts[1].trim(), `worked line repeats "${sp}": ${q.clue}`);
        }
    }
}
// A single multiple-choice question: four options with distinct values, one correct letter.
function optionsOf(q) {
    return [...q.clue.matchAll(/\(([A-D])\) \$([^$]*)\$/g)].map(m => ({ letter: m[1], tex: m[2] }));
}

// ---- verifiers ----------------------------------------------------------------------
// Linear equation with the pronumeral named in answerDisplay ("$x = 7$").
function verifyLinear(q, label) {
    const eqn = spans(q.clue).find(s => s.includes('='));
    assert.ok(eqn, `${label}: equation in clue "${q.clue}"`);
    const v = q.answerDisplay.match(/\$([a-z]) = /)[1];
    const [lhs, rhs] = eqn.split('=');
    const root = solveLinear(x => evalTex(lhs, { [v]: x }) - evalTex(rhs, { [v]: x }));
    assert.ok(near(root, parseNum(q.answer)), `${label}: "${q.clue}" solves to ${root}, not ${q.answer}`);
    assertNoTautology(q);
}

// (5A S2) reverse find k: "x = x0 solves (p x − k)/d = r".
function verifyFindK(q, label) {
    const x0 = Number(q.clue.match(/\$x = (-?\d+)\$/)[1]);
    const eqn = spans(q.clue).find(s => s.includes('=') && s.includes('k'));
    const [lhs, rhs] = eqn.split('=');
    const k = solveLinear(kv => evalTex(lhs, { x: x0, k: kv }) - evalTex(rhs, { x: x0, k: kv }));
    assert.ok(near(k, parseNum(q.answer)), `${label}: k from "${q.clue}" is ${k}, not ${q.answer}`);
    assertNoTautology(q);
}
// (5B S2) trapezium area: sides and area from the clue, height from the answer.
function verifyTrapezium(q, label) {
    const sides = [...q.clue.matchAll(/(\d+)\$ cm(?!²)/g)].map(m => Number(m[1]));
    const area = Number(q.clue.match(/(\d+)\$ cm²/)[1]);
    assert.equal(sides.length, 2, `${label}: two parallel sides in "${q.clue}"`);
    const h = parseNum(q.answer);
    assert.ok(near(((sides[0] + sides[1]) / 2) * h, area), `${label}: A = ½(a+b)h fails for "${q.clue}" → ${q.answer}`);
    assertNoTautology(q);
}
// (5B S2) v = u + at, find a.
function verifyVut(q, label) {
    const val = {};
    for (const m of q.clue.matchAll(/\b([uvt]) = (\d+)/g)) val[m[1]] = Number(m[2]);
    const a = parseNum(q.answer);
    assert.ok(near(val.v, val.u + a * val.t), `${label}: v = u + at fails for "${q.clue}" → a = ${q.answer}`);
    assertNoTautology(q);
}

// (5B S1) inequalities: the answer's boundary is where the clue's sides are equal, and the
// answer's direction holds at the points either side of it.
function verifyInequality(q, label) {
    const span = spans(q.clue).find(s => /\\geq|\\leq|[<>]/.test(s));
    assert.ok(span, `${label}: inequality in "${q.clue}"`);
    const relTex = span.match(/\\geq|\\leq|>|</)[0];
    const [lhs, rhs] = span.split(relTex);
    const op = REL_JS[relTex];
    const m = q.answer.match(/^x(≥|≤|>|<)(-?\d+)$/);
    assert.ok(m, `${label}: answer form "${q.answer}"`);
    const ansOp = REL_JS[m[1]], val = Number(m[2]);
    const orig = x => holds(op, evalTex(lhs, { x }), evalTex(rhs, { x }));
    assert.equal(orig(val), holds(ansOp, val, val), `${label}: boundary of "${q.clue}" → ${q.answer}`);
    for (const x of [val - 1, val + 1]) {
        assert.equal(orig(x), holds(ansOp, x, val), `${label}: direction at x=${x} for "${q.clue}" → ${q.answer}`);
    }
    assertNoTautology(q);
}

// (5B S3) change of subject, multiple choice. Substitute random positive values: the forward
// formula gives the left-hand pronumeral, and the correct option must return the target value.
function verifyChangeSubject(q, label, seed) {
    const stem = q.clue.split('\n')[0];
    const eqn = spans(stem).find(s => s.includes('='));
    const target = spans(stem).find(s => /^[a-z]$/.test(s));
    assert.ok(eqn && target, `${label}: formula and target in "${stem}"`);
    const [lhsTex, rhsTex] = eqn.split('=');
    const lhsVar = lhsTex.trim();
    const opts = optionsOf(q);
    assert.equal(opts.length, 4, `${label}: four options`);
    const correct = opts.find(o => o.letter === q.answer);
    assert.ok(correct, `${label}: answer letter present`);
    const rng = mulberry32(seed * 7919 + 13);
    const points = [];
    for (let p = 0; p < 3; p++) {
        const env = {};
        for (const v of lettersOf(eqn)) if (v !== lhsVar && v !== target) env[v] = 1 + Math.floor(rng() * 9);
        env[target] = 1 + Math.floor(rng() * 9);
        env[lhsVar] = evalTex(rhsTex, env);
        const want = env[target];
        const at = { ...env };
        delete at[target];
        const got = evalTex(correct.tex, at);
        assert.ok(near(got, want, 1e-9), `${label}: correct option gives ${got}, not ${want}, for "${q.clue}"`);
        points.push({ at, want });
    }
    // The correct option matches at every point; each wrong option must miss at least one point.
    for (const o of opts) {
        if (o === correct) continue;
        const matchesEverywhere = points.every(({ at, want }) => near(evalTex(o.tex, at), want, 1e-9));
        assert.ok(!matchesEverywhere, `${label}: wrong option ${o.letter} matches at every point: "${q.clue}"`);
    }
    assertNoTautology(q);
}

// (5B S4) simultaneous prices: x (strawberries) and y (blueberries), answer "x=…,y=…" to 2 d.p.
// Re-add each order: p1·x + q1·y must equal its stated cost.
function verifySimultaneous(q, label) {
    const pairs = [...q.clue.matchAll(/\$(\d+)\$ punnets? of strawberries and \$(\d+)\$ punnets? of blueberries/g)];
    const costs = [...q.clue.matchAll(/\$\\\$(\d+\.\d{2})\$/g)].map(m => Number(m[1]));
    assert.equal(pairs.length, 2, `${label}: two orders in "${q.clue}"`);
    assert.equal(costs.length, 2, `${label}: two costs in "${q.clue}"`);
    const m = q.answer.match(/^x=(\d+\.\d{2}),y=(\d+\.\d{2})$/);
    assert.ok(m, `${label}: money answer to 2 d.p. "${q.answer}"`);
    const x = Number(m[1]), y = Number(m[2]);
    pairs.forEach((p, i) => {
        const total = Number(p[1]) * x + Number(p[2]) * y;
        assert.ok(near(total, costs[i], 1e-9), `${label}: order ${i + 1} sums to ${total}, not ${costs[i]}, for "${q.clue}"`);
    });
    assert.equal(q.answerDisplay, `$x = ${m[1]},\\ y = ${m[2]}$`, `${label}: answerDisplay shows both prices to 2 d.p.`);
    assertNoTautology(q);
}

// Angle questions (5A S3). The clue names two expressions in one pronumeral; the diagram labels
// must show the same expressions; the answer is the solved value (MC) or the angle size (Hard).
function angleExprs(stem) {
    // "(5x + 17)" → "5x + 17"; "5(y + 9)" and "6x + 9" are kept as they are.
    return spans(stem).filter(s => /[a-z]/.test(s) && /\d/.test(s))
        .map(s => s.replace(/^\(([^()]*)\)$/, '$1').trim());
}
function verifyAngleMC(q, label) {
    const stem = q.clue.split('\n')[0];
    const [e1, e2] = [...new Set(angleExprs(stem))].slice(0, 2);
    const v = lettersOf(e1)[0];
    const root = solveLinear(x => evalTex(e1, { [v]: x }) - evalTex(e2, { [v]: x }));
    const opts = optionsOf(q);
    const correct = opts.find(o => o.letter === q.answer);
    assert.ok(correct && near(parseNum(correct.tex), root), `${label}: answer ${q.answer} is ${root} for "${stem}"`);
    const vals = opts.map(o => parseNum(o.tex));
    assert.equal(vals.filter(x => near(x, root)).length, 1, `${label}: only one option equals ${root}`);
    assert.equal(new Set(vals).size, 4, `${label}: options distinct`);
    const [l1, l2] = q.diagram.labels.map(l => l.replace(/°$/, ''));
    assert.ok(near(evalTex(l1, { [v]: root }), evalTex(e1, { [v]: root })), `${label}: diagram label 1 "${l1}"`);
    assert.ok(near(evalTex(l2, { [v]: root }), evalTex(e2, { [v]: root })), `${label}: diagram label 2 "${l2}"`);
    assert.ok(near(q.diagram.a, evalTex(e1, { [v]: root })), `${label}: diagram a is the first angle`);
    assertNoTautology(q);
}
function verifyCoInterior(q, label) {
    const stem = q.clue;
    const [e1, e2] = [...new Set(angleExprs(stem))].slice(0, 2);
    const v = lettersOf(e1)[0];
    const root = solveLinear(x => evalTex(e1, { [v]: x }) + evalTex(e2, { [v]: x }) - 180);
    assert.ok(near(parseNum(q.answer), evalTex(e1, { [v]: root })), `${label}: angle size "${q.answer}" for "${stem}"`);
    assert.ok(near(evalTex(e1, { [v]: root }) + evalTex(e2, { [v]: root }), 180), `${label}: co-interior sum 180`);
    const [l1, l2] = q.diagram.labels.map(l => l.replace(/°$/, ''));
    assert.ok(near(evalTex(l1, { [v]: root }), evalTex(e1, { [v]: root })), `${label}: label 1`);
    assert.ok(near(evalTex(l2, { [v]: root }), evalTex(e2, { [v]: root })), `${label}: label 2`);
    assertNoTautology(q);
}

// ---- the direct fns, every seed, every difficulty ----------------------------------------
const CASES = [
    // Medium: negative constants and solutions. Easy keeps every number positive (topics/algebra/equations.js).
    { topic: 'Equations', key: 'both-sides', diffs: ['Medium'], verify: verifyLinear, integer: true },
    // Easy: integer coefficient, positive solution. Hard: the fraction form, negative solution.
    { topic: 'Equations', key: 'two-step', diffs: ['Easy', 'Hard'], verify: verifyLinear, integer: true },
    { topic: 'Equations', key: 'fractions', diffs: ['Hard'], verify: verifyLinear, integer: false },
    { topic: 'Equations', key: 'inequalities', diffs: ['Medium'], verify: verifyInequality },
    { topic: 'Equations', key: 'change-subject', diffs: ['Medium'], verify: verifyChangeSubject },
    { topic: 'Equations', key: 'simultaneous', diffs: ['Hard'], verify: verifySimultaneous },
    { topic: 'Geometry', key: 'angles', diffs: ['Medium', 'Hard'], verify: null },
];

for (const c of CASES) {
    for (const diff of DIFFS) {
        const name = `${c.topic}/${c.key}/${diff}`;
        test(`${name}: variant answers recompute from the clue`, () => {
            const fn = EXAM_OPS[c.topic][c.key].fn;
            let produced = 0;
            for (let seed = 1; seed <= SEEDS; seed++) {
                const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
                if (!q) continue;
                produced++;
                const tag = `${name}/seed${seed}`;
                if (c.verify === null) {
                    // Angles: Medium is the MC alternate-angle form, Hard the co-interior size.
                    if (diff === 'Medium') verifyAngleMC(q, tag); else verifyCoInterior(q, tag);
                } else if (c.verify === verifyChangeSubject) {
                    c.verify(q, tag, seed);
                } else {
                    c.verify(q, tag);
                }
                if (c.integer) assert.match(q.answer, /^-?\d+$/, `${tag}: whole-number answer "${q.answer}"`);
            }
            if (c.diffs.includes(diff)) {
                assert.ok(produced > SEEDS / 2, `${name}: produced ${produced} of ${SEEDS}`);
            } else {
                assert.equal(produced, 0, `${name}: should return null at this difficulty`);
            }
        });
    }
}

// Two-step ladder: Easy has no fraction and a positive solution; Hard has the fraction form
// with a negative solution (Easy used to repeat the fraction form, which is harder than Hard's).
test('Equations two-step: Easy is integer with a positive solution; Hard is the fraction form, negative', () => {
    const fn = EXAM_OPS.Equations['two-step'].fn;
    for (let seed = 1; seed <= 200; seed++) {
        const e = fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' });
        assert.ok(!/frac/.test(e.clue), `seed${seed}: Easy has a fraction: ${e.clue}`);
        assert.ok(Number(e.answer) > 0, `seed${seed}: Easy answer not positive: ${e.clue}`);
        const h = fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(/frac/.test(h.clue), `seed${seed}: Hard lacks the fraction form: ${h.clue}`);
        assert.ok(Number(h.answer) < 0, `seed${seed}: Hard answer not negative: ${h.clue}`);
    }
});

// ---- substitution (5A S2, 5B S2): three families, all Medium ------------------------------
test('Equations substitution (Medium): reverse find-k, trapezium height and v = u + at all recompute', () => {
    const fn = EXAM_OPS.Equations.substitution.fn;
    assert.equal(fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    assert.equal(fn(mulberry32(1), 'Hard', { stage: 'Stage 5' }), null);
    const families = { k: 0, trapezium: 0, vut: 0 };
    for (let seed = 1; seed <= 300; seed++) {
        const q = fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        assert.ok(q, `seed${seed}: substitution variant must succeed`);
        if (/cm²/.test(q.clue)) { verifyTrapezium(q, `trap/seed${seed}`); families.trapezium++; }
        else if (/u \+ at/.test(q.clue)) { verifyVut(q, `vut/seed${seed}`); families.vut++; }
        else { verifyFindK(q, `k/seed${seed}`); families.k++; }
    }
    assert.ok(families.k > 40 && families.trapezium > 40 && families.vut > 40, `all families appear: ${JSON.stringify(families)}`);
});

// ---- Path content is Path-only: every variant is on a Path op or a Core op as specified --------
test('Equations Path variants (inequalities, change-subject, simultaneous) are wired to their Path ops', () => {
    for (const key of ['inequalities', 'change-subject', 'simultaneous']) {
        assert.ok(EXAM_OPS.Equations[key], `${key} variant exists`);
        assert.equal(EXAM_OPS.Equations[key].exclusive, false, `${key} is an extra variant`);
    }
});

// ---- wiring: the new variants are routed through generateMathsQuestions -------------------
test('Equations and angle variants fill pages through generateMathsQuestions', () => {
    const cases = [
        ['Equations', 'both-sides', 'Easy', 'Stage 5', false],
        ['Equations', 'both-sides', 'Medium', 'Stage 5', false],
        ['Equations', 'two-step', 'Easy', 'Stage 4', false],
        ['Equations', 'substitution', 'Medium', 'Stage 4', false],
        ['Equations', 'fractions', 'Hard', 'Stage 4', false],
        ['Equations', 'inequalities', 'Medium', 'Stage 5', true],
        ['Equations', 'change-subject', 'Medium', 'Stage 5', true],
        ['Equations', 'simultaneous', 'Hard', 'Stage 5', true],
        ['Geometry', 'angles', 'Medium', 'Stage 4', false],
        ['Properties of Geometrical Figures', 'angles', 'Hard', 'Stage 5', true],
    ];
    for (const [topic, key, diff, stage, includePath] of cases) {
        let pages = 0;
        for (let seed = 1; seed <= 20; seed++) {
            const qs = generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [key] },
                difficulty: diff, count: 12, seed, stage, includePath });
            assert.ok(qs.length >= 10, `${topic}/${key}/${diff}/seed${seed}: only ${qs.length} questions`);
            pages++;
        }
        assert.equal(pages, 20);
    }
});

// ---- Equations brackets / fractions polish (generators/exam/algebra.js) --------------------
test('Equations brackets and fractions (Hard): exact answers, integers or denominators of 4 or less', () => {
    for (const key of ['brackets', 'fractions']) {
        const fn = ALGEBRA_OPS.Equations[key].fn;
        let produced = 0, fractional = 0;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
            if (!q) continue;
            produced++;
            const label = `${key}/Hard/seed${seed}`;
            verifyLinear(q, label);
            const d = Number(String(q.answer).split('/')[1] ?? '1');
            assert.ok(d <= 4, `${label}: denominator ${d} in "${q.answer}" for "${q.clue}"`);
            if (d !== 1) fractional++;
            // The worked line shows the key steps, not a bare "x = x".
            assert.match(q.worked, /(Multiply by|Expand)/, `${label}: worked shows the key step "${q.worked}"`);
            // Degenerate: both sides are not 0 at the solution.
            const eqn = spans(q.clue).find(s => s.includes('='));
            const [lhs, rhs] = eqn.split('=');
            const v = q.answerDisplay.match(/\$([a-z]) = /)[1];
            const x = parseNum(q.answer);
            assert.ok(!(near(evalTex(lhs, { [v]: x }), 0) && near(evalTex(rhs, { [v]: x }), 0)), `${label}: both sides 0`);
        }
        assert.equal(produced, SEEDS, `${key}: every seed produces a question`);
        assert.ok(fractional > 0, `${key}: a simple-fraction answer appears`);
    }
});

// ---- null at the wrong difficulty for the polish variants -----------------------------------
test('Equations brackets / fractions variants stay Hard-only', () => {
    for (const key of ['brackets', 'fractions']) {
        for (const diff of ['Easy', 'Medium']) {
            assert.equal(ALGEBRA_OPS.Equations[key].fn(mulberry32(1), diff, { stage: 'Stage 5' }), null, `${key}/${diff}`);
        }
    }
});
