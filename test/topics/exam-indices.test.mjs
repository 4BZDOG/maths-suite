// =============================================================
// test/topics/exam-indices.test.mjs — verifies the exam-style variants in
// generators/exam/indices.js (scientific notation, zero / negative / fractional
// indices, surds, indicial equations). Every answer is recomputed from the clue
// text: the maths in each $…$ span is converted from LaTeX to a JS expression and
// evaluated at sample values; the generator's answer is never trusted.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_OPS } from '../../generators/exam/indices.js';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { mulberry32, dropRepeatedSteps } from '../../generators/genUtils.js';
import { latexToText } from '../../pdf/pdfHelpers.js';

const SEEDS = 80;
const LETTER_NAMES = ['a', 'b', 'k', 'm', 'p', 'q', 'x', 'y'];

// ---- LaTeX → JS evaluator (only the forms these generators write) -----------
function readGroup(s, i) {
    let depth = 0;
    for (let j = i; j < s.length; j++) {
        if (s[j] === '{') depth++;
        else if (s[j] === '}') { depth--; if (depth === 0) return [s.slice(i + 1, j), j + 1]; }
    }
    throw new Error(`unbalanced braces in "${s}"`);
}
function toJs(s) {
    // a ÷ b: the divisor is the whole right-hand side (no further division in these clues)
    const div = s.indexOf('\\div');
    if (div >= 0) return `((${toJs(s.slice(0, div))})/(${toJs(s.slice(div + 4))}))`;
    let out = '';
    let i = 0;
    while (i < s.length) {
        if (s.startsWith('\\left', i)) { i += 5; continue; }
        if (s.startsWith('\\right', i)) { i += 6; continue; }
        if (s.startsWith('\\dfrac', i) || s.startsWith('\\frac', i)) {
            i += s.startsWith('\\dfrac', i) ? 6 : 5;
            const [num, i1] = readGroup(s, i);
            const [den, i2] = readGroup(s, i1);
            out += `((${toJs(num)})/(${toJs(den)}))`;
            i = i2;
            continue;
        }
        if (s.startsWith('\\sqrt', i)) {
            i += 5;
            if (s[i] === '[') {
                const end = s.indexOf(']', i);
                const n = s.slice(i + 1, end);
                const [x, i1] = readGroup(s, end + 1);
                out += `((${toJs(x)})**(1/(${n})))`;
                i = i1;
            } else {
                const [x, i1] = readGroup(s, i);
                out += `SQRT(${toJs(x)})`;
                i = i1;
            }
            continue;
        }
        if (s.startsWith('\\times', i)) { out += '*'; i += 6; continue; }
        if (s.startsWith('\\div', i)) { out += '/'; i += 4; continue; }
        if (s[i] === '^') {
            i++;
            let exp;
            if (s[i] === '{') { const [x, i1] = readGroup(s, i); exp = toJs(x); i = i1; } else { exp = s[i]; i++; }
            out += `**(${exp})`;
            continue;
        }
        if (s[i] === '{' || s[i] === '}' || s[i] === ' ') { i++; continue; }
        out += s[i];
        i++;
    }
    // implicit multiplication: 3x, 2(x+1), pq, 16SQRT(2), x(…)
    return out.replace(/(\d|\)|[a-z])(?=[a-z(]|SQRT\()/g, '$1*');
}
function evalTex(tex, env = {}) {
    const names = Object.keys(env);
    const js = toJs(tex);
    const fn = Function('SQRT', ...names, `return (${js});`);
    return fn(Math.sqrt, ...names.map(n => env[n]));
}
// An env giving every letter the same value (or a value per letter).
const envAll = (v) => Object.fromEntries(LETTER_NAMES.map(n => [n, v]));
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
// Maths spans in a clue ($…$ with no escaped dollars in these generators).
const spans = (clue) => [...clue.matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
// The "(A) $…$" option lines of a multiple-choice clue.
function mcOptions(clue) {
    const lines = clue.split('\n');
    assert.equal(lines.length, 5, `MC has stem + four option lines: "${clue}"`);
    return [...lines.slice(1).join(' ').matchAll(/\(([A-D])\) \$([^$]*)\$/g)].map(m => ({ letter: m[1], tex: m[2] }));
}
// The two sides of the equation in a clue, with the k / x value substituted.
function equationSides(clue) {
    const eq = spans(clue).find(s => s.includes('='));
    assert.ok(eq, `clue has an equation span: "${clue}"`);
    const [l, r] = eq.split('=');
    return [l, r];
}
function squarefree(n) {
    for (let d = 2; d * d <= n; d++) if (n % (d * d) === 0) return false;
    return true;
}
const plainAns = (s) => s.replace(/\$/g, '');
const DIFFS = ['Easy', 'Medium', 'Hard'];
const RUNS =(fn, diff, seeds = SEEDS) => {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        const q = fn(mulberry32(seed * 7919 + 13), diff, { stage: 'Stage 5' });
        if (q) out.push(q);
    }
    return out;
};
const entry = (topic, key) => EXAM_OPS[topic][key];

// Every op produces well-formed questions and at least 12 distinct questions and
// 6 clue wordings at each difficulty it covers.
const COVERAGE = [
    ['Rounding', 'sci-notation', ['Easy', 'Medium', 'Hard']],
    ['Indices', 'indices-negative', ['Easy', 'Medium']],
    ['Indices', 'indices-zero', ['Easy', 'Medium']],
    ['Indices', 'indices-fraction', ['Hard']],
    ['Algebraic Indices', 'alg-coefficients', ['Easy']],
    ['Algebraic Indices', 'alg-divide', ['Medium']],
    ['Algebraic Indices', 'alg-power', ['Medium']],
    ['Algebraic Indices', 'alg-zero', ['Easy']],
    ['Algebraic Indices', 'alg-negative', ['Easy', 'Hard']],
    ['Algebraic Indices', 'alg-fraction', ['Medium']],
    ['Algebra', 'surds-simplify', ['Medium']],
    ['Algebra', 'surds-operate', ['Hard']],
    ['Logarithms', 'solve', ['Hard']],
];

test('every new variant: well-formed, ≥12 distinct questions and ≥6 wordings per difficulty', () => {
    for (const [topic, key, diffs] of COVERAGE) {
        for (const diff of diffs) {
            const qs = RUNS(entry(topic, key).fn, diff, 240);
            const tag = `${topic}/${key}/${diff}`;
            assert.ok(qs.length >= 200, `${tag}: most seeds produce a question (${qs.length})`);
            for (const q of qs) {
                assert.equal(typeof q.clue, 'string', tag);
                assert.equal(typeof q.answer, 'string', `${tag} answer`);
                assert.ok(q.answerDisplay, `${tag} answerDisplay`);
                assert.ok(q.worked && q.worked.length > 0, `${tag} worked line: "${q.clue}"`);
                assert.equal(dropRepeatedSteps(q.worked), q.worked, `${tag} worked has no "X = X": ${q.worked}`);
                assert.doesNotMatch(q.clue, /\\[a-zA-Z]+\s*\{\s*\}/, `${tag} stray empty command`);
            }
            const distinct = new Set(qs.map(q => q.clue + '|' + q.answer));
            assert.ok(distinct.size >= 12, `${tag}: ${distinct.size} distinct questions`);
            const shapes = new Set(qs.map(q => q.clue.replace(/\d+(\.\d+)?/g, '#')));
            assert.ok(shapes.size >= 6, `${tag}: ${shapes.size} clue wordings`);
        }
    }
});

test('every new variant renders through latexToText with no raw LaTeX left', () => {
    for (const [topic, key, diffs] of COVERAGE) {
        for (const diff of diffs) {
            for (const q of RUNS(entry(topic, key).fn, diff, 40)) {
                for (const field of [q.clue, q.answer, q.answerDisplay, q.worked]) {
                    const out = latexToText(String(field));
                    assert.doesNotMatch(out, /\\[a-zA-Z]+/, `${topic}/${key}: "${out}" from "${field}"`);
                }
            }
        }
    }
});

// ---- Rounding: scientific notation --------------------------------------------
test('Rounding sci-notation Easy: decimal ↔ scientific notation, recomputed from the clue', () => {
    let dec2sci = 0, sci2dec = 0, mc = 0;
    for (const q of RUNS(entry('Rounding', 'sci-notation').fn, 'Easy')) {
        if (q.clue.includes('(A) ')) {
            mc++;
            const [stem] = spans(q.clue);
            const plain = Number(stem);
            assert.ok(Number.isFinite(plain), `MC stem is a plain number: "${q.clue}"`);
            const valid = mcOptions(q.clue).filter(o => {
                const m = o.tex.match(/^(\d+(?:\.\d+)?) \\times 10\^\{(-?\d+)\}$/);
                if (!m) return false;
                const mant = Number(m[1]), e = Number(m[2]);
                return mant >= 1 && mant < 10 && /^\d(\.\d)?$/.test(m[1]) && near(mant * 10 ** e, plain, 1e-9);
            });
            assert.equal(valid.length, 1, `exactly one option is correct standard form: "${q.clue}"`);
            assert.equal(valid[0].letter, q.answer, `answer letter matches: "${q.clue}"`);
        } else if (/^\d+(\.\d+)?$/.test(spans(q.clue)[0])) {
            dec2sci++;
            const plain = Number(spans(q.clue)[0]);
            const m = q.answer.match(/^(\d)\.(\d)e(-?\d+)$/);
            assert.ok(m, `answer is a one-decimal mantissa in standard form: "${q.answer}"`);
            assert.ok(near(Number(`${m[1]}.${m[2]}`) * 10 ** Number(m[3]), plain, 1e-12), `value matches: "${q.clue}" → "${q.answer}"`);
        } else {
            sci2dec++;
            const [mant, exp] = spans(q.clue)[0].match(/^(\d+(?:\.\d+)?) \\times 10\^\{(-?\d+)\}$/).slice(1);
            const value = Number(mant) * 10 ** Number(exp);
            assert.ok(near(Number(q.answer), value, 1e-12), `decimal answer equals ${mant}×10^${exp}: "${q.answer}"`);
            assert.doesNotMatch(q.answer, /[e\\]/, 'plain decimal, no exponent');
        }
    }
    assert.ok(dec2sci > 0 && sci2dec > 0 && mc > 0, `all three Easy forms appear (${dec2sci}/${sci2dec}/${mc})`);
});

test('Rounding sci-notation Medium: k recomputed as the power of ten', () => {
    for (const q of RUNS(entry('Rounding', 'sci-notation').fn, 'Medium')) {
        // "If $plain$ is written as $m \times 10^{k}$" or "$plain = m \times 10^{k}$"
        const kSpan = spans(q.clue).find(s => s.includes('\\times 10^{k}'));
        assert.ok(kSpan, `k span: "${q.clue}"`);
        const [plainTex, mk] = kSpan.includes('=')
            ? kSpan.split('=').map(s => s.trim())
            : [spans(q.clue)[0], kSpan.trim()];
        const m = mk.match(/^(\d+(?:\.\d+)?) \\times 10\^\{k\}$/);
        assert.ok(m, `k form: "${mk}"`);
        const k = Number(q.answer);
        assert.ok(Number.isInteger(k), `k integer: ${q.answer}`);
        assert.ok(near(Number(plainTex), Number(m[1]) * 10 ** k, 1e-12), `plain = m × 10^k: "${q.clue}" k=${k}`);
        assert.ok(Number(m[1]) >= 1 && Number(m[1]) < 10, `mantissa in [1,10): "${q.clue}"`);
    }
});

test('Rounding sci-notation Hard: product or quotient to 2 s.f., rounding and ≈ recomputed', () => {
    let approxCount = 0, exactCount = 0, divides = 0;
    for (const q of RUNS(entry('Rounding', 'sci-notation').fn, 'Hard', 160)) {
        const m = q.clue.match(/\(([\d.]+) \\times 10\^\{(-?\d+)\}\) (\\div|\\times) \(([\d.]+) \\times 10\^\{(-?\d+)\}\)/);
        assert.ok(m, `Hard clue has two scientific-notation factors: "${q.clue}"`);
        const a = Number(m[1]), e1 = Number(m[2]), op = m[3], b = Number(m[4]), e2 = Number(m[5]);
        const exact = (op === '\\div' ? a / b : a * b) * 10 ** (op === '\\div' ? e1 - e2 : e1 + e2);
        if (op === '\\div') divides++;
        const am = q.answer.match(/^(\d)\.(\d)e(-?\d+)$/);
        assert.ok(am, `answer is a one-decimal mantissa: "${q.answer}"`);
        const mant = Number(`${am[1]}.${am[2]}`), E = Number(am[3]);
        assert.ok(mant >= 1 && mant < 10, `mantissa in [1,10): ${q.answer}`);
        // 2 s.f. means the nearest 0.1 to the exact mantissa (exact mantissa = exact / 10^E)
        const exactMant = exact / 10 ** E;
        assert.ok(Math.abs(mant - exactMant) <= 0.05 + 1e-9, `2 s.f. rounding of ${exactMant} is ${mant}: "${q.clue}"`);
        const isExact = Math.abs(mant - exactMant) < 1e-9;
        if (isExact) { exactCount++; assert.doesNotMatch(q.worked, /\\approx/, `exact result, no ≈: ${q.worked}`); }
        else { approxCount++; assert.match(q.worked, /\\approx/, `rounded result shows ≈: ${q.worked}`); }
    }
    assert.ok(approxCount > 0 && exactCount > 0 && divides > 0, 'both rounded and exact results, and divisions, occur');
});

// ---- Indices: negative and zero ------------------------------------------------------------
test('Indices indices-negative Easy: fraction, decimal and MC forms recomputed', () => {
    for (const q of RUNS(entry('Indices', 'indices-negative').fn, 'Easy', 160)) {
        if (q.clue.includes('(A) ')) {
            const [stem] = spans(q.clue);
            const target = evalTex(stem, envAll(0));
            const hits = mcOptions(q.clue).filter(o => near(evalTex(o.tex, envAll(0)), target));
            assert.equal(hits.length, 1, `one correct MC option: "${q.clue}"`);
            assert.equal(hits[0].letter, q.answer, `answer letter: "${q.clue}"`);
        } else {
            const [stem] = spans(q.clue);
            assert.match(stem, /\^\{-\d\}$/, `negative index stem: "${stem}"`);
            const target = evalTex(stem, envAll(0));
            assert.ok(near(evalTex(q.answer, envAll(0)), target, 1e-12), `answer ${q.answer} equals ${stem}`);
        }
    }
});

test('Indices indices-negative Medium: k recomputed from the equation', () => {
    for (const q of RUNS(entry('Indices', 'indices-negative').fn, 'Medium')) {
        const k = Number(q.answer);
        assert.ok(Number.isInteger(k) && k < 0, `negative integer k: ${q.answer}`);
        const [l, r] = equationSides(q.clue);
        assert.ok(near(evalTex(l, { k }), evalTex(r, { k }), 1e-12), `both sides equal at k=${k}: "${q.clue}"`);
    }
});

test('Indices indices-zero Easy MC: zero-index value recomputed; the correct option is the only match', () => {
    for (const q of RUNS(entry('Indices', 'indices-zero').fn, 'Easy')) {
        const [stem] = spans(q.clue);
        const target = evalTex(stem, envAll(0));
        const hits = mcOptions(q.clue).filter(o => near(evalTex(o.tex, envAll(0)), target));
        assert.equal(hits.length, 1, `one correct option: "${q.clue}"`);
        assert.equal(hits[0].letter, q.answer, `answer letter: "${q.clue}"`);
    }
});

test('Indices indices-zero Medium: k = 0 recomputed from the identity', () => {
    for (const q of RUNS(entry('Indices', 'indices-zero').fn, 'Medium')) {
        const [l, r] = equationSides(q.clue);
        assert.equal(Number(q.answer), 0, `k = 0: ${q.answer}`);
        assert.ok(near(evalTex(l, { k: 0 }), evalTex(r, { k: 0 }), 1e-12), `identity holds at k=0: "${q.clue}"`);
    }
});

test('Indices indices-fraction Hard: which of two large powers is larger, by BigInt comparison', () => {
    for (const q of RUNS(entry('Indices', 'indices-fraction').fn, 'Hard')) {
        const terms = spans(q.clue).filter(s => /^\d+\^\{\d+\}$/.test(s));
        assert.equal(terms.length, 2, `two powers in the clue: "${q.clue}"`);
        const parsed = terms.map(t => { const [, p, n] = t.match(/^(\d+)\^\{(\d+)\}$/); return { t, base: BigInt(p), N: Number(n), v: BigInt(p) ** BigInt(n) }; });
        const bigger = parsed[0].v > parsed[1].v ? parsed[0] : parsed[1];
        assert.equal(plainAns(q.answer), bigger.t, `larger power recomputed: "${q.clue}"`);
        assert.notEqual(parsed[0].v, parsed[1].v);
    }
});

// ---- Algebraic indices ----------------------------------------------------------------------
test('Algebraic Indices alg-coefficients Easy: product of two terms simplified, equal at sample values', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-coefficients').fn, 'Easy')) {
        // Either "$a \times b$" or "the product of $a$ and $b$": two factors either way.
        const found = [...q.clue.matchAll(/\$(.+?)\$/g)].map(m => m[1]);
        const factors = found.length === 2 ? found : found[0].split('\\times').map(s => s.trim());
        const expr = factors.join(' × ');
        assert.equal(factors.length, 2, `two terms: "${q.clue}"`);
        for (const v of [1.7, 2.5, -1.3]) {
            const lhs = factors.reduce((acc, f) => acc * evalTex(f, envAll(v)), 1);
            assert.ok(near(lhs, evalTex(q.answer, envAll(v)), 1e-9), `"${expr}" = "${q.answer}" at ${v}`);
        }
        assert.match(q.answer, /^\d+[a-z]\^\d+$/, `single term with positive index: ${q.answer}`);
    }
});

test('Algebraic Indices alg-divide Medium: k recomputed from the quotient identity', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-divide').fn, 'Medium')) {
        const k = Number(q.answer);
        const [l, r] = equationSides(q.clue);
        for (const v of [1.7, 2.5]) {
            assert.ok(near(evalTex(l, { ...envAll(v), k }), evalTex(r, { ...envAll(v), k }), 1e-9), `identity at k=${k}: "${q.clue}"`);
        }
    }
});

test('Algebraic Indices alg-power Medium: k recomputed from (c x^k)^p × x^m = c^p x^(pk+m)', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-power').fn, 'Medium')) {
        const k = Number(q.answer);
        const [l, r] = equationSides(q.clue);
        for (const v of [1.3, 2.2]) {
            assert.ok(near(evalTex(l, { ...envAll(v), k }), evalTex(r, { ...envAll(v), k }), 1e-9), `identity at k=${k}: "${q.clue}"`);
        }
    }
});

test('Algebraic Indices alg-zero Easy MC: 3x^0 + (3x)^0 = c + 1 for x ≠ 0, one correct option', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-zero').fn, 'Easy')) {
        const expr = spans(q.clue).find(s => !s.includes('\\neq'));
        assert.ok(expr, `expression span: "${q.clue}"`);
        for (const v of [2, 0.5, -3]) {
            const value = evalTex(expr, envAll(v));
            const hits = mcOptions(q.clue).filter(o => near(evalTex(o.tex, envAll(v)), value));
            assert.equal(hits.length, 1, `one option equals ${value} at x=${v}: "${q.clue}"`);
            assert.equal(hits[0].letter, q.answer, `answer letter: "${q.clue}"`);
        }
    }
});

test('Algebraic Indices alg-negative Easy: positive-index form equal to the clue at sample values', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-negative').fn, 'Easy')) {
        const [expr] = spans(q.clue);
        assert.match(expr, /\^\{-\d\}/, `negative index: "${expr}"`);
        for (const v of [1.5, 2.5]) {
            assert.ok(near(evalTex(expr, envAll(v)), evalTex(q.answer, envAll(v)), 1e-9), `"${expr}" = "${q.answer}" at ${v}`);
        }
        assert.doesNotMatch(q.answer, /\^-/, 'no negative index in the answer');
    }
});

test('Algebraic Indices alg-negative Hard: (p/q)^n ÷ p^s q^-t equals p^A/q^B with positive indices', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-negative').fn, 'Hard')) {
        const [expr] = spans(q.clue).filter(s => s.includes('\\left'));
        assert.ok(expr, `expression span: "${q.clue}"`);
        for (const [p, qq] of [[2, 3], [1.5, 0.5], [3, 7]]) {
            const env = { ...envAll(0), p, q: qq, x: p, y: qq, a: p, b: qq, m: p, k: qq };
            assert.ok(near(evalTex(expr, env), evalTex(q.answer, env), 1e-9), `"${expr}" = "${q.answer}" at p=${p}, q=${qq}`);
        }
        assert.doesNotMatch(q.answer, /\^-|\/.*\//, `positive indices, one fraction bar: ${q.answer}`);
    }
});

test('Algebraic Indices alg-fraction Medium MC: fractional index of a root recomputed at sample values', () => {
    for (const q of RUNS(entry('Algebraic Indices', 'alg-fraction').fn, 'Medium')) {
        const [stem] = spans(q.clue);
        for (const v of [2.7, 1.3]) {
            const target = evalTex(stem, envAll(v));
            const hits = mcOptions(q.clue).filter(o => near(evalTex(o.tex, envAll(v)), target, 1e-9));
            assert.equal(hits.length, 1, `one option equals the root at ${v}: "${q.clue}"`);
            assert.equal(hits[0].letter, q.answer, `answer letter: "${q.clue}"`);
        }
    }
});

// ---- Algebra surds and Logarithms ------------------------------------------------------------
test('Algebra surds-simplify Medium: the simplified surd equals the expression; radicand square-free', () => {
    for (const q of RUNS(entry('Algebra', 'surds-simplify').fn, 'Medium')) {
        const [expr] = spans(q.clue);
        const ans = q.answer.match(/^(\d+)√(\d+)$/);
        assert.ok(ans, `answer is a·√r in plain text: "${q.answer}"`);
        assert.ok(near(evalTex(expr), Number(ans[1]) * Math.sqrt(Number(ans[2]))), `"${expr}" = "${q.answer}"`);
        assert.ok(ans[1] !== '1' && squarefree(Number(ans[2])), `coefficient ≥ 2 and square-free radicand: "${q.answer}"`);
    }
});

test('Algebra surds-operate Hard: k recomputed from √k + c√r = d√r', () => {
    for (const q of RUNS(entry('Algebra', 'surds-operate').fn, 'Hard')) {
        const k = Number(q.answer);
        assert.ok(Number.isInteger(k) && k > 0, `k positive integer: ${q.answer}`);
        const [l, r] = equationSides(q.clue);
        assert.ok(near(evalTex(l, { k }), evalTex(r, { k }), 1e-9), `identity at k=${k}: "${q.clue}"`);
    }
});

test('Logarithms solve Hard: indicial equation with a common base, x recomputed from the equation', () => {
    for (const q of RUNS(entry('Logarithms', 'solve').fn, 'Hard')) {
        const [l, r] = equationSides(q.clue);
        const x = evalTex(q.answer);
        assert.ok(near(evalTex(l, { x }), evalTex(r, { x }), 1e-9), `both sides equal at x=${q.answer}: "${q.clue}"`);
    }
});

// ---- Integration: the variants reach the generator at the right difficulty ------------------
test('generateMathsQuestions fills pages for the topics these variants extend', () => {
    const cases = [
        ['Rounding', 'Stage 5'], ['Indices', 'Stage 5'], ['Algebraic Indices', 'Stage 5'],
        ['Algebra', 'Stage 5'], ['Logarithms', 'Stage 5'],
    ];
    for (const [topic, stage] of cases) {
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= 8; seed++) {
                const qs = generateMathsQuestions({ subTopic: topic, difficulty: diff, count: 12, seed, stage, includePath: true });
                assert.ok(qs.length >= 10, `${topic}/${diff} seed ${seed}: ${qs.length} questions`);
                for (const q of qs) assert.ok(q.clue && q.answer !== undefined, `${topic}/${diff}: well-formed`);
            }
        }
    }
});
