// =============================================================
// test/topics/stage5-path-algebra.test.mjs — verifiers for the Stage 5 Path
// algebra sub-ops added in this change:
//   Equations: change-subject (MA5-EQU-P-02), cubic-equations (MA5-EQU-P-01)
//   Algebra:   special-products (MA5-ALG-P-02), surds-rationalise (MA5-IND-P-02)
// Every answer is recomputed from its clue, not trusted: formulas are
// checked by substituting random values, cubic roots by cubing them, and
// expansions / rationalised forms by evaluating both sides numerically.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, checkStructure } from '../_helpers.mjs';
import { mulberry32 } from '../../generators/genUtils.js';

const PER_DIFF = 80;                     // target questions per op × difficulty
const SEEDS = Array.from({ length: 10 }, (_, i) => (i + 1) * 104729);

const NEW = [
    ['Equations', 'change-subject'],
    ['Equations', 'cubic-equations'],
    ['Algebra', 'special-products'],
    ['Algebra', 'surds-rationalise'],
];

// ---- tiny LaTeX evaluator for the forms these generators emit --------------
// Supports \dfrac{}{}, \frac{}{}, \sqrt{}, \pi, \times, \div, ^, implicit
// multiplication, and single-letter variables taken from `env`.
function groupAt(s, p) {
    // s[p] must be '{'; returns [inner text, index just after the matching '}']
    if (s[p] !== '{') throw new Error(`expected { at ${p} in "${s}"`);
    let depth = 0;
    for (let i = p; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}' && --depth === 0) return [s.slice(p + 1, i), i + 1];
    }
    throw new Error(`unbalanced braces in "${s}"`);
}
function texToJs(s) {
    let out = '';
    for (let i = 0; i < s.length;) {
        const frac = s.startsWith('\\dfrac', i) ? 6 : s.startsWith('\\frac', i) ? 5 : 0;
        if (frac) {
            const [num, j] = groupAt(s, s.indexOf('{', i));
            const [den, k] = groupAt(s, s.indexOf('{', j));
            out += `((${texToJs(num)})/(${texToJs(den)}))`;
            i = k; continue;
        }
        if (s.startsWith('\\sqrt', i)) {
            const [inner, j] = groupAt(s, s.indexOf('{', i));
            out += `#(${texToJs(inner)})`; i = j; continue;
        }
        if (s.startsWith('\\pi', i)) { out += '@'; i += 3; continue; }
        if (s.startsWith('\\times', i)) { out += '*'; i += 6; continue; }
        if (s.startsWith('\\div', i)) { out += '/'; i += 4; continue; }
        if (s[i] === '\\') throw new Error(`unsupported TeX in "${s}"`);
        out += s[i]; i++;
    }
    return out;
}
function evalTex(tex, env = {}) {
    const toks = (texToJs(tex).match(/\d+(?:\.\d+)?|[A-Za-z]|[@#^()+\-*\/]/g) || []);
    const out = [];
    let prev = false;            // does the previous token end an operand?
    for (const t of toks) {
        if (/^\d/.test(t) || /^[A-Za-z]$/.test(t) || t === '@') {
            if (prev) out.push('*');
            out.push(t === '@' ? 'Math.PI' : /^[A-Za-z]$/.test(t) ? `env.${t}` : t);
            prev = true;
        } else if (t === '#') {
            if (prev) out.push('*');
            out.push('Math.sqrt'); prev = false;
        } else if (t === '(') {
            if (prev) out.push('*');
            out.push('('); prev = false;
        } else if (t === ')') { out.push(')'); prev = true; }
        else if (t === '^') { out.push('**'); prev = false; }
        else { out.push(t); prev = false; }
    }
    const v = new Function('env', `"use strict"; return (${out.join(' ')});`)(env);
    return v;
}
const close = (a, b) => Number.isFinite(a) && Number.isFinite(b)
    && Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const spansOf = (s) => [...String(s).matchAll(/\$([^$]+)\$/g)].map(m => m[1]);
const stripDollars = (s) => String(s).replace(/^\$|\$$/g, '');
// A multiple-choice question: the stem, then one "(A) …" line per option.
const isMultipleChoice = (q) => /\n\(A\) /.test(q.clue);
// The printed text of the correct option of a multiple-choice question, e.g. "2(s - ut)/t^2".
const correctOption = (q) => {
    const m = q.clue.match(new RegExp(`\\n\\(${q.answer}\\) \\$([^$]*)\\$`));
    assert.ok(m, `correct option ${q.answer} is printed: "${q.clue}"`);
    return m[1];
};
const letters = (tex) => [...new Set(tex.replace(/\\[a-zA-Z]+/g, '').match(/[A-Za-z]/g) || [])];
// Random positive values for every letter in the given TeX strings. Non-integer
// values make accidental division by zero (or equal coefficients) very unlikely.
function randomEnv(rng, texes) {
    const env = {};
    for (const t of texes) for (const c of letters(t)) env[c] = 1.5 + rng() * 8;
    return env;
}
function generate(topic, key, diff, seeds = SEEDS) {
    const out = [];
    for (const seed of seeds) {
        out.push(...genStage5({ topic, difficulty: diff, count: 12, seed, subOpsFilter: { [topic]: [key] } }));
    }
    return out;
}

// ---- structure, count, wording -------------------------------------------
test('new Stage 5 Path algebra sub-ops: structurally valid, ~80 per difficulty, one-line working', () => {
    for (const [topic, key] of NEW) {
        for (const diff of DIFFS) {
            const qs = generate(topic, key, diff);
            const label = `${topic}/${key}/${diff}`;
            assert.ok(qs.length >= PER_DIFF, `${label}: only ${qs.length} questions generated`);
            for (const q of qs) {
                checkStructure(q, label, assert);
                assert.equal(q.subOp, key, `${label}: wrong subOp tag`);
                assert.equal(q.difficulty, diff, `${label}: wrong difficulty tag`);
                assert.ok(q.worked && !q.worked.includes('\n'), `${label}: missing one-line worked: "${q.clue}"`);
                // never put the answer in the question
                // (surds-rationalise rewrites the clue's own surd, e.g. 7/√7 = √7, so it is
                // checked by value in its own test instead). A multiple-choice question prints
                // its correct option by design, so there the stem (before the options) is checked.
                if (key !== 'surds-rationalise') {
                    const stem = isMultipleChoice(q) ? q.clue.split('\n')[0] : q.clue;
                    assert.ok(!stem.includes(stripDollars(q.answerDisplay)) || stripDollars(q.answerDisplay).length < 3,
                        `${label}: answer appears in clue "${q.clue}"`);
                }
            }
        }
    }
});

// ---- change of subject: substitute random values -----------------------
test('change-subject: the rearranged formula holds for random values', () => {
    const rng = mulberry32(99);
    for (const diff of DIFFS) {
        let checked = 0;
        for (const q of generate('Equations', 'change-subject', diff)) {
            const spans = spansOf(q.clue);
            const formula = spans.find(s => s.includes('='));
            const subject = spans.find(s => /^[A-Za-z]$/.test(s));
            assert.ok(formula && subject, `${diff}: cannot parse "${q.clue}"`);
            // Free answers read "a = …"; multiple choice gives the right-hand side as the correct option.
            let rhs;
            if (isMultipleChoice(q)) {
                rhs = correctOption(q);
            } else {
                const [lhs, r] = stripDollars(q.answerDisplay).split(' = ');
                assert.equal(lhs.trim(), subject, `${diff}: answer subject ≠ asked subject in "${q.clue}"`);
                rhs = r;
            }
            assert.ok(!letters(rhs).includes(subject), `${diff}: subject appears on the right in "${q.answerDisplay}"`);
            const [L, R] = formula.split('=').map(s => s.trim());
            for (let trial = 0; trial < 4; trial++) {
                const env = randomEnv(rng, [formula, rhs]);
                const value = evalTex(rhs, env);
                if (!Number.isFinite(value)) continue;
                const env2 = { ...env, [subject]: value };
                assert.ok(close(evalTex(L, env2), evalTex(R, env2)),
                    `${diff}: "${q.clue}" → ${q.answerDisplay} fails at ${JSON.stringify(env)}`);
                checked++;
            }
        }
        assert.ok(checked > 100, `${diff}: only ${checked} substitutions checked`);
    }
});

// ---- cubic equations: cube the answer ----------------------------------
test('cubic-equations: the stated root satisfies the equation (exact or to 2 d.p.)', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (const q of generate('Equations', 'cubic-equations', diff)) {
            const label = `${diff}: "${q.clue}" → ${q.answer}`;
            const x = Number(String(q.answer).replace(/^x=/, ''));
            assert.ok(Number.isFinite(x), `${label}: non-numeric answer`);
            if (diff === 'Easy') {
                const k = Number(q.clue.match(/\$x\^3 = (-?\d+)\$/)[1]);
                assert.equal(x ** 3, k, label);
                assert.ok(Number.isInteger(x), label);
            } else if (diff === 'Medium') {
                const m = q.clue.match(/\$(-?\d+)x\^3(?: ([+-]) (\d+))? = (-?\d+)\$/);
                assert.ok(m, `${label}: unparsed`);
                const a = Number(m[1]), b = m[3] ? (m[2] === '+' ? 1 : -1) * Number(m[3]) : 0, c = Number(m[4]);
                assert.equal(a * x ** 3 + b, c, label);
                assert.ok(Number.isInteger(x), label);
            } else {
                const volume = q.clue.match(/volume of \$(\d+)\\text/);
                if (!volume) assert.ok(/^x=-?\d+\.\d{2}$/.test(q.answer), `${label}: not 2 d.p. (trailing zeros kept)`);
                const shifted = q.clue.match(/\(x ([+-]) (\d+)\)\^3 = (\d+)/);
                const plain = q.clue.match(/\$x\^3 = (\d+)\$/);
                let root;
                if (volume) root = Math.cbrt(Number(volume[1]));
                else if (shifted) root = (shifted[1] === '-' ? 1 : -1) * Number(shifted[2]) + Math.cbrt(Number(shifted[3]));
                else root = Math.cbrt(Number(plain[1]));
                const xv = volume ? Number(q.answer) : x;
                // the stated value must be the true root rounded to 2 d.p.
                assert.ok(Math.abs(xv - root) <= 0.005 + 1e-9, `${label}: true root ${root}`);
                if (volume) assert.ok(/^\d+\.\d{2}$/.test(q.answer), `${label}: volume not 2 d.p.`);
            }
            checked++;
        }
    }
    assert.ok(checked > 100, `only ${checked} cubic questions checked`);
});

// ---- special products: both sides agree numerically --------------------
test('special-products: clue and answer agree for random values of the pronumerals', () => {
    const rng = mulberry32(7);
    for (const diff of DIFFS) {
        let checked = 0;
        for (const q of generate('Algebra', 'special-products', diff, [...SEEDS, ...SEEDS.map(s => s + 1), ...SEEDS.map(s => s + 2)])) {
            if (q.diagram) continue;   // read from its drawing: product-pictures.test.mjs
            if (/Given that/.test(q.clue)) {
                // exam variant: x + 1/x = k fixes x, so check the value at a real x satisfying it
                const k = Number(q.clue.match(/= (\d+)\$/)[1]), pw = Number(q.clue.match(/\$x\^(\d) \+/)[1]);
                const x0 = (k + Math.sqrt(k * k - 4)) / 2;
                assert.ok(close(x0 ** pw + x0 ** -pw, Number(q.answer)), `${diff}: "${q.clue}" → ${q.answerDisplay}`);
                checked++;
                continue;
            }
            const clueExpr = spansOf(q.clue)[0];
            const ansExpr = stripDollars(q.answerDisplay);
            assert.ok(clueExpr, `${diff}: no clue maths in "${q.clue}"`);
            if (!letters(clueExpr).length) {
                // mental arithmetic: the two numbers must agree exactly
                assert.ok(close(evalTex(clueExpr), evalTex(ansExpr)), `${diff}: "${q.clue}" → ${q.answerDisplay}`);
            } else {
                for (let trial = 0; trial < 4; trial++) {
                    const env = randomEnv(rng, [clueExpr, ansExpr]);
                    assert.ok(close(evalTex(clueExpr, env), evalTex(ansExpr, env)),
                        `${diff}: "${q.clue}" → ${q.answerDisplay} at ${JSON.stringify(env)}`);
                }
            }
            // a factorised answer is fully factorised: no bracket keeps a common factor
            for (const [, inner] of q.answerDisplay.matchAll(/\(([^()]+)\)/g)) {
                const cs = [...inner.matchAll(/(?:^|[+-] )(\d*)[a-z]/g)].map(m => (m[1] === '' ? 1 : +m[1]));
                const g = cs.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0);
                assert.ok(cs.length < 2 || g === 1, `${diff}: bracket (${inner}) has a common factor in "${q.clue}"`);
            }
            checked++;
        }
        assert.ok(checked > 100, `${diff}: only ${checked} special-products questions checked`);
    }
});

// ---- rationalising: same value, rational denominator, simplest form -----
test('surds-rationalise: same value as the clue, with a rational denominator', () => {
    for (const diff of DIFFS) {
        let checked = 0;
        for (const q of generate('Algebra', 'surds-rationalise', diff)) {
            const label = `${diff}: "${q.clue}" → ${q.answerDisplay}`;
            const clueExpr = spansOf(q.clue)[0];
            const ansExpr = stripDollars(q.answerDisplay);
            assert.ok(close(evalTex(clueExpr), evalTex(ansExpr)), `${label}: values differ`);
            // a \dfrac must have an integer denominator (no surd below the line)
            if (ansExpr.startsWith('\\dfrac')) {
                assert.ok(/\}\{\d+\}$/.test(ansExpr), `${label}: denominator not rational`);
            }
            assert.ok(!/\\sqrt\{\d+\}\s*\/|\}\{[^}]*\\sqrt/.test(ansExpr), `${label}: surd in denominator`);
            // simplest form: no square factor left under any radical
            for (const r of ansExpr.matchAll(/\\sqrt\{(\d+)\}/g)) {
                const n = Number(r[1]);
                for (let f = 2; f * f <= n; f++) assert.ok(n % (f * f) !== 0, `${label}: √${n} not square-free`);
            }
            checked++;
        }
        assert.ok(checked > 100, `${diff}: only ${checked} rationalising questions checked`);
    }
});
