// =============================================================
// test/topics/exam-algebra-core.test.mjs — verifies the Core algebraic
// fractions op (alg-fractions-core) and the exam-style variants of
// Algebra/expand and Equations/fractions, brackets and quadratic-square
// in generators/exam/algebra.js. Every answer is recomputed from the clue
// text (the generator's own answer is never trusted): expressions are
// evaluated at several points, and equations are solved by substitution.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/algebra.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 150;
const PTS = [1.9, -2.6, 0.7, 3.3];   // non-integers: never a zero denominator for integer brackets

// ---- parsing helpers ------------------------------------------------
function spans(clue) {
    return [...clue.matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
}
// Balanced {...} group starting at pos (s[pos] === '{'); returns [content, indexAfter].
function readGroup(s, pos) {
    let depth = 0;
    for (let i = pos; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}') { depth--; if (depth === 0) return [s.slice(pos + 1, i), i + 1]; }
    }
    throw new Error(`unbalanced braces: ${s}`);
}
// LaTeX-ish maths (fractions, \times, \div, ^, ², implicit products) → JS.
function toJs(expr) {
    let s = expr.replace(/\\\$/g, '');
    const fi = s.indexOf('\\frac');
    if (fi >= 0) {
        const [num, j] = readGroup(s, fi + 5);
        const [den, k] = readGroup(s, j);
        return toJs(`${s.slice(0, fi)}((${num})/(${den}))${s.slice(k)}`);
    }
    s = s.replace(/\\times/g, '*').replace(/\\div/g, '/').replace(/\s+/g, '')
        .replace(/²/g, '**2').replace(/\^/g, '**');
    s = s.replace(/(\d|\))(\(|[a-z])/g, '$1*$2');   // 2x → 2*x, 3( → 3*(, )( → )*(
    if (!/^[0-9a-z+\-*/().]+$/.test(s)) throw new Error(`unsafe maths: ${expr}`);
    return s;
}
// Evaluate JS maths with each letter bound to a value.
function evalJs(js, env) {
    return Function(...Object.keys(env), `"use strict"; return (${js});`)(...Object.values(env));
}
function lettersOf(js) {
    return [...new Set(js.match(/[a-z]/g) || [])];
}
function envFor(letters, p) {
    return Object.fromEntries(letters.map((l, i) => [l, PTS[(p + i) % PTS.length]]));
}
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
// Value of a stated answer that is a number, fraction or ±-free integer.
function parseNum(s) {
    const [n, d = '1'] = String(s).split('/');
    return Number(n) / Number(d);
}
// Every value agrees at each test point.
function assertSameAt(jsA, jsB, label) {
    const letters = [...new Set([...lettersOf(jsA), ...lettersOf(jsB)])];
    for (let p = 0; p < PTS.length; p++) {
        const env = envFor(letters, p);
        assert.ok(near(evalJs(jsA, env), evalJs(jsB, env)), `${label}: ${jsA} ≠ ${jsB} at ${JSON.stringify(env)}`);
    }
}
// The answer's fraction is in lowest terms: gcd of the denominator and every numerical coefficient is 1.
function isSimplest(ans) {
    if (!ans.includes('/')) return true;
    const i = ans.lastIndexOf('/');
    const d = Number(ans.slice(i + 1));
    const num = ans.slice(0, i).replace(/[()]/g, '');
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    let g = d;
    for (const term of num.split(/[+-]/).filter(Boolean)) {
        const m = term.match(/^\d+/);
        g = gcd(g, m ? Number(m[0]) : 1);
    }
    return g === 1;
}

// ---- alg-fractions-core ---------------------------------------------
// Multiple-choice form (Medium variant): the stem's fraction equals the keyed option, and
// the keyed option is in lowest terms (the x-coefficient, constant and denominator are coprime).
function verifyCoreMC(q, label) {
    const lines = q.clue.split('\n');
    const first = lines.findIndex(l => l.startsWith('(A) '));       // the stem is everything before the options
    const stem = spans(lines.slice(0, first).join('\n'))[0];
    const opts = [...lines.slice(first).join('\n').matchAll(/\(([A-D])\) \$([^$]*)\$/g)].map(m => ({ letter: m[1], tex: m[2] }));
    assert.equal(opts.length, 4, `${label}: four options "${q.clue}"`);
    const correct = opts.find(o => o.letter === q.answer);
    assert.ok(correct, `${label}: answer letter is an option "${q.clue}"`);
    assertSameAt(toJs(stem), toJs(correct.tex), `${label}: keyed option equals the stem "${q.clue}"`);
    for (const o of opts) {
        if (o !== correct) assert.ok(!sameAtPts(toJs(stem), toJs(o.tex)), `${label}: distractor ${o.letter} differs "${q.clue}"`);
    }
    // every option is one fraction in lowest terms, so its form does not give the answer away
    for (const { tex } of opts) {
        const m = tex.match(/^-?\\frac\{([^{}()]+)\}\{(\d+)\}$/);
        assert.ok(m, `${label}: option form "${tex}"`);
        const parts = m[1].replace(/ /g, '').split(/(?=[+-])/).filter(Boolean).map(t => (/\d/.test(t) ? Number(t.match(/\d+/)[0]) : 1));
        assert.equal([...parts, Number(m[2])].reduce(gcdInt), 1, `${label}: option in lowest terms "${tex}"`);
        assert.ok(!/^-/.test(m[1]), `${label}: a numerator does not start with a minus sign "${tex}"`);
    }
}
function gcdInt(a, b) { return b === 0 ? a : gcdInt(b, a % b); }
function sameAtPts(jsA, jsB) {
    const letters = [...new Set([...lettersOf(jsA), ...lettersOf(jsB)])];
    for (let p = 0; p < PTS.length; p++) {
        const env = envFor(letters, p);
        if (!near(evalJs(jsA, env), evalJs(jsB, env))) return false;
    }
    return true;
}

function verifyCore(q, diff, label) {
    assert.ok(!/\+ -|- -/.test(q.clue), `${label}: no doubled sign "${q.clue}"`);
    if (/\n\(A\) /.test(q.clue)) { verifyCoreMC(q, label); return; }
    if (q.clue.includes('\\square')) {
        // Fill-in: each box is the numerator over the common denominator.
        const span = spans(q.clue)[0];
        const [lhs, rhs] = span.split(' = ');
        const L = Number(rhs.match(/\\square\}\{(\d+)\}/)[1]);
        const parts = q.answer.split(', ');
        assert.equal(parts.length, 3, `${label}: three parts "${q.answer}"`);
        const terms = lhs.split(' + ').map(toJs);
        const boxes = parts.slice(0, 2).map(toJs);
        const total = toJs(parts[2]);
        const letters = [...new Set(terms.flatMap(lettersOf))];
        for (let p = 0; p < PTS.length; p++) {
            const env = envFor(letters, p);
            terms.forEach((t, i) => assert.ok(near(evalJs(t, env), evalJs(boxes[i], env) / L), `${label}: box ${i + 1} "${q.clue}"`));
            assert.ok(near(evalJs(total, env), terms.reduce((s, t) => s + evalJs(t, env), 0)), `${label}: total "${q.clue}"`);
        }
        assert.ok(isSimplest(parts[2]), `${label}: sum simplest "${q.answer}"`);
        return;
    }
    const expr = spans(q.clue).pop();
    const js = toJs(expr);
    assertSameAt(js, toJs(q.answer), `${label}: "${q.clue}" → ${q.answer}`);
    assert.ok(isSimplest(q.answer), `${label}: answer simplest "${q.answer}"`);
    assertSameAt(toJs(q.answerDisplay.replace(/^\$|\$$/g, '')), toJs(q.answer), `${label}: display matches answer "${q.answerDisplay}"`);
    // Difficulty kind: Easy has no products or quotients and no brackets.
    if (diff === 'Easy') assert.ok(!/\\times|\\div|\(/.test(q.clue), `${label}: Easy kind "${q.clue}"`);
    if (diff === 'Medium') assert.ok(!/\(/.test(q.clue), `${label}: Medium kind "${q.clue}"`);
    if (diff === 'Hard') assert.ok(/\(|\+|-/.test(expr), `${label}: Hard kind "${q.clue}"`);
}

test('alg-fractions-core: every clue simplifies to the stated answer, at every difficulty', () => {
    const e = EXAM_OPS.Algebra['alg-fractions-core'];
    assert.ok(e.exclusive, 'alg-fractions-core is an exclusive op');
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = e.fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assert.ok(q, `${diff}/seed${seed}: must succeed (exclusive op)`);
            verifyCore(q, diff, `${diff}/seed${seed}`);
            checked++;
        }
    }
    assert.ok(checked === DIFFS.length * SEEDS);
});

test('alg-fractions-core: routed through generateMathsQuestions and fills a page', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 40; seed++) {
            const qs = generateMathsQuestions({ subTopic: 'Algebra', difficulty: diff, count: 6, seed,
                stage: 'Stage 5', includePath: false, subOpsFilter: { Algebra: ['alg-fractions-core'] } });
            for (const q of qs) {
                if (q.diagram) continue;   // read from its drawing: product-pictures.test.mjs
                verifyCore(q, diff, `${diff}/seed${seed}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 150, `only ${checked} routed questions verified`);
});

test('alg-fractions-core: Easy fill-in boxes and binomial numerators appear at their levels', () => {
    const e = EXAM_OPS.Algebra['alg-fractions-core'];
    let fill = 0, divide = 0, binomial = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const easy = e.fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' });
        if (easy.clue.includes('\\square')) fill++;
        const hard = e.fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        if (/\\frac\{[^}]*[+-][^}]*\}\{\d+\}/.test(hard.clue)) binomial++;
        const med = e.fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        if (med.clue.includes('\\div')) divide++;
    }
    assert.ok(fill > 10, `Easy fill-in variant seen ${fill} times`);
    assert.ok(divide > 10, `Medium divide variant seen ${divide} times`);
    assert.ok(binomial > 10, `Hard binomial-numerator variant seen ${binomial} times`);
});

// ---- Algebra / expand (variant) ---------------------------------------
test('Algebra expand variant: Easy returns null; Medium/Hard factors multiply to the answer', () => {
    const e = EXAM_OPS.Algebra.expand;
    assert.equal(e.exclusive, false);
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = e.fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assert.ok(q, `${diff}/seed${seed}: expand variant must succeed`);
            const inner = spans(q.clue)[0].slice(1, -1).split(')(');
            assert.equal(inner.length, 2, `two factors: "${q.clue}"`);
            const product = `(${toJs(inner[0])})*(${toJs(inner[1])})`;
            assertSameAt(product, toJs(q.answer), `${diff}/seed${seed}: "${q.clue}" → ${q.answer}`);
            if (diff === 'Hard') {
                // leading coefficient above 1: the x² coefficient in the answer
                const lead = q.answer.match(/^(-?\d*)x²/);
                const c = lead[1] === '' || lead[1] === '-' ? Number(`${lead[1]}1`) : Number(lead[1]);
                assert.ok(Math.abs(c) > 1, `Hard leading coefficient above 1: "${q.answer}"`);
            }
            checked++;
        }
    }
    assert.equal(checked, 2 * SEEDS);
});

// ---- Equations variants ------------------------------------------------
// Solve the single equation in the clue by substitution: the stated value must make
// both sides equal, and (for a linear equation) be the only solution.
function verifySolution(q, label) {
    const eqn = spans(q.clue).find(s => s.includes('='));
    assert.ok(eqn, `${label}: has an equation "${q.clue}"`);
    const [lhs, rhs] = eqn.split('=');
    const v = q.answerDisplay.match(/\$([a-z]) = /)[1];
    const L = toJs(lhs), R = toJs(rhs);
    const f = (x) => evalJs(`(${L})-(${R})`, { [v]: x });
    if (/^±/.test(q.answer)) {
        const r = Number(q.answer.slice(1));
        assert.ok(near(f(r), 0) && near(f(-r), 0), `${label}: ±${r} solves "${q.clue}"`);
        return;
    }
    const x = parseNum(q.answer);
    assert.ok(Number.isFinite(x), `${label}: numeric answer "${q.answer}"`);
    assert.ok(Math.abs(f(x)) <= 1e-9, `${label}: substituting ${q.answer} into "${q.clue}" gives ${f(x)}`);
    const slope = f(1) - f(0);
    assert.notEqual(slope, 0, `${label}: linear equation "${q.clue}"`);
    assert.ok(near(-f(0) / slope, x), `${label}: unique solution of "${q.clue}" is ${-f(0) / slope}, not ${q.answer}`);
}

test('Equations fractions variant (Hard): solutions satisfy the equation and are unique', () => {
    const e = EXAM_OPS.Equations.fractions;
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 5' }), null);
    assert.equal(e.fn(mulberry32(1), 'Medium', { stage: 'Stage 5' }), null);
    let sum = 0, eachSide = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(q, `Hard/seed${seed}: fractions variant must succeed`);
        verifySolution(q, `Hard/seed${seed}`);
        if (/\\frac\{[a-z]\}/.test(q.clue)) sum++; else eachSide++;
    }
    assert.ok(sum > 20 && eachSide > 20, `both fraction forms appear (${sum} sum, ${eachSide} each side)`);
});

test('Equations brackets variant (Hard): expands both brackets and solves exactly', () => {
    const e = EXAM_OPS.Equations.brackets;
    assert.equal(e.fn(mulberry32(1), 'Medium', { stage: 'Stage 5' }), null);
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = e.fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        assert.ok(q, `Hard/seed${seed}: brackets variant must succeed`);
        assert.ok(/\)\s-\s\d?\(/.test(q.clue), `subtracted bracket: "${q.clue}"`);
        verifySolution(q, `Hard/seed${seed}`);
    }
});

test('Equations quadratic-square variant (Medium/Hard): ax² = c, and what it asks for', () => {
    const e = EXAM_OPS.Equations['quadratic-square'];
    assert.equal(e.fn(mulberry32(1), 'Easy', { stage: 'Stage 4' }), null);
    const kinds = { Medium: new Set(), Hard: new Set() };
    for (const diff of ['Medium', 'Hard']) for (let seed = 1; seed <= SEEDS * 2; seed++) {
        const q = e.fn(mulberry32(seed), diff, { stage: 'Stage 4' });
        if (!q) continue;                       // a root too close to a rounding boundary: the topic's own question is used
        const label = `${diff}/seed${seed}: ${q.clue} → ${q.answer}`;
        if (/square of a number/.test(q.clue)) {
            const k = { Twice: 2, Three: 3, Four: 4, Five: 5, Six: 6 }[q.clue.match(/^\w+/)[0]], c = Number(spans(q.clue)[0]), roots = q.answer.split(' and ').map(Number);
            assert.deepEqual(roots.map(x => k * x * x), [c, c], label);
            assert.equal(roots[0], -roots[1], label);
            kinds[diff].add('story');
        } else if (/solutions? does|two solutions, one/.test(q.clue)) {
            const [a, c] = spans(q.clue)[0].match(/^(\d+)x\^2 = (-?\d+)$/).slice(1).map(Number);
            assert.equal(parseInt(q.answer, 10), c / a > 0 ? 2 : 0, label);
            kinds[diff].add(c > 0 ? 'two' : 'none');
        } else if (/other solution/.test(q.clue)) {
            const a = Number(q.clue.match(/\$(\d+)x\^2 = c\$/)[1]), x = Number(q.clue.match(/\$x = (-?\d+)\$/)[1]), [, c, other] = q.answer.match(/^c = (\d+), x = (-?\d+)$/).map(Number);
            assert.equal(c, a * x * x, label);
            assert.equal(other, -x, label);
            kinds[diff].add('constant');
        } else {
            assert.match(q.answer, /^±\d+(?:\.\d)?$/, label);
            if (/decimal place/.test(q.clue)) {
                const [a, c] = q.clue.match(/\$(\d+)x\^2 = (\d+)\$/).slice(1).map(Number);
                assert.equal(q.answer, `±${Math.sqrt(c / a).toFixed(1)}`, label);
                kinds[diff].add('rounded');
            } else {
                verifySolution(q, label);
                kinds[diff].add(/frac/.test(q.clue) ? 'fraction' : 'reversed');
            }
        }
    }
    assert.deepEqual([...kinds.Medium].sort(), ['fraction', 'none', 'reversed', 'two']);
    assert.deepEqual([...kinds.Hard].sort(), ['constant', 'fraction', 'rounded', 'story']);
});

// ---- alg-fractions-core polish: reduced givens, and no "simplifies to" when nothing changed ----
// Numerical coefficients of a numerator: the outside factor of a(x + b), else each term's digits (1 when bare).
const coefsOf = (num) => {
    const outside = num.match(/^(\d+)\(/);
    if (outside) return [Number(outside[1])];
    return num.split(/(?=[+-])/).map(t => Number(t.match(/^[+-]?\s*(\d*)/)[1] || 1));
};
test('alg-fractions-core: every given fraction is in lowest terms (coefficient coprime with its denominator)', () => {
    const e = EXAM_OPS.Algebra['alg-fractions-core'];
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = e.fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            const fracs = [...q.clue.matchAll(/\\frac\{([^{}]*)\}\{(\d+)\}/g)];
            for (const [, num, denS] of fracs) {
                const den = Number(denS);
                assert.notEqual(den, 1, `${diff}/seed${seed}: no fraction over 1 in "${q.clue}"`);
                const coefs = coefsOf(num);
                const allDivisible = coefs.every(c => c % den === 0);
                if (coefs.length === 1 || !allDivisible || fracs.length > 1) {
                    // every numerical coefficient shares no factor with the denominator
                    const common = coefs.reduce((acc, c) => gcdInt(acc, c), 0);
                    assert.equal(gcdInt(common, den), 1, `${diff}/seed${seed}: \\frac{${num}}{${den}} is unreduced in "${q.clue}"`);
                } else {
                    // divide every term of one numerator by its denominator: (6x + 4y)/2 is the skill itself
                    assert.equal(fracs.length, 1, `${diff}/seed${seed}: only the single divide-every-term fraction "${q.clue}"`);
                }
                checked++;
            }
        }
    }
    assert.ok(checked > 300, `${checked} given fractions checked`);
});

test('alg-fractions-core: a worked line says "simplifies to" only when the fraction changed', () => {
    const e = EXAM_OPS.Algebra['alg-fractions-core'];
    let clauses = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = e.fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            // "$\frac{N}{D}$, which simplifies to $\frac{N2}{D2}$": the clause must change the fraction
            const m = q.worked.match(/\$\\frac\{([^{}]+)\}\{(\d+)\}\$, which simplifies to \$\\frac\{([^{}]+)\}\{(\d+)\}\$/);
            if (m) {
                clauses++;
                assert.ok(!(m[1] === m[3] && m[2] === m[4]), `${diff}/seed${seed}: "${q.worked}"`);
            }
            // a Hard binomial shows the expansion before the collected fraction
            if (diff === 'Hard' && /Put both over/.test(q.worked)) assert.match(q.worked, /\\frac\{.*\(.*\).*\}\{\d+\} = /, q.worked);
        }
    }
    assert.ok(clauses > 20, `${clauses} "simplifies to" clauses checked`);
});
