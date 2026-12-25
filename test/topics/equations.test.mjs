// =============================================================
// test/topics/equations.test.mjs — verifier for the "Equations"
// topic (granular linear-equation types + substitution).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, checkStructure, approxEqual } from '../_helpers.mjs';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { lettersOf, maths, value } from '../_drawings.mjs';

const TOPIC = 'Equations';
// Ops whose clue is a literal equation we can back-substitute into.
const SOLVE_OPS = ['one-step', 'two-step', 'both-sides', 'brackets', 'fractions'];

// Substitute the stated solution back into the equation embedded in the clue
// and return {L, R} — the numeric value of each side. Returns null if the clue
// has no single-equation span (e.g. worded substitution questions).
function evalEquation(clue, answerVal) {
    const spans = [...clue.matchAll(/\$([^$]+)\$/g)].map(m => m[1]);
    const eqn = spans.find(s => s.includes('='));
    if (!eqn) return null;
    // variable = first bare letter once LaTeX commands (\dfrac, \times, …) are gone
    const varLetter = (eqn.replace(/\\[a-z]+/g, ' ').match(/[a-z]/) || [])[0];
    if (!varLetter) return null;

    const toJs = (side) => {
        let s = side;
        s = s.replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, '(($1)/($2))');
        s = s.replace(/\\times/g, '*').replace(/\\div/g, '/');
        s = s.replace(new RegExp(varLetter, 'g'), `(${answerVal})`);
        s = s.replace(/(\d)\s*\(/g, '$1*('); // implicit multiplication: 3( → 3*(
        return s;
    };
    const [lhs, rhs] = eqn.split('=');
    try {
        const L = Function(`"use strict"; return (${toJs(lhs)});`)();
        const R = Function(`"use strict"; return (${toJs(rhs)});`)();
        return Number.isFinite(L) && Number.isFinite(R) ? { L, R } : null;
    } catch { return null; }
}

// ---- structural floor across both stages -----------------------
test('Equations: structurally valid at every difficulty', () => {
    for (const diff of DIFFS) {
        let total = 0;
        for (let seed = 1; seed <= 60; seed++) {
            const qs = genStage5({ topic: TOPIC, difficulty: diff, count: 8, seed });
            total += qs.length;
            for (const q of qs) checkStructure(q, `${TOPIC}/${diff}/seed${seed}`, assert);
        }
        assert.ok(total >= 60, `${diff}: only ${total} questions across 60 seeds`);
    }
});

// ---- the stated solution actually satisfies the equation -------
test('Equations: solve-type solutions satisfy the equation', () => {
    let checked = 0;
    for (const op of SOLVE_OPS) {
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= 60; seed++) {
                const qs = genStage5({ topic: TOPIC, difficulty: diff, count: 6, seed,
                    subOpsFilter: { [TOPIC]: [op] } });
                for (const q of qs) {
                    const ev = evalEquation(q.clue, Number(q.answer));
                    if (!ev) continue;
                    assert.ok(approxEqual(ev.L, ev.R),
                        `${op}/${diff}/seed${seed}: "${q.clue}" with ${q.answer} → L=${ev.L}, R=${ev.R}`);
                    checked++;
                }
            }
        }
    }
    assert.ok(checked > 200, `only ${checked} solve equations back-checked`);
});

// ---- quadratic ax² = c : both roots satisfy the equation in the clue -------------
test('Equations quadratic-square: every root satisfies the equation, which has the form ax² = c', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 150; seed++) {
            const qs = generateMathsQuestions({
                subTopic: TOPIC, difficulty: diff, count: 8, seed, stage: 'Stage 4',
                subOpsFilter: { [TOPIC]: ['quadratic-square'] },
            });
            for (const q of qs) {
                const eq = maths(q.clue).find(m => /\^2/.test(m) && /=/.test(m)), label = `${diff}/seed${seed}: ${q.clue} → ${q.answer}`;
                if (q.diagram || !eq) continue;
                // MA4-EQU-C-01 stops at ax² = c: x² is on one side, and nothing is added to it
                assert.ok(!/[+]|(?<=[\w}] )- /.test(eq) && eq.split('^2').length === 2, `${label}: not ax² = c`);
                const [l, r] = eq.split(' = '), v = lettersOf(eq).find(k => k !== 'c');
                const roots = String(q.answer).match(/^±(\d+(?:\.\d+)?)(?:\/(\d+))?$/);
                if (!roots) continue;
                const x = Number(roots[1]) / Number(roots[2] || 1), slack = /decimal place/.test(q.clue) ? 0.05 : 1e-9;
                for (const at of [x, -x]) {
                    const [L, Rt] = [l, r].map(s => value(s, { [v]: at })), slope = Math.abs(value(l, { [v]: 1 }) - value(r, { [v]: 1 }) - value(l, { [v]: 0 }) + value(r, { [v]: 0 }));
                    assert.ok(Math.abs(L - Rt) <= slack * slope * (2 * x + slack) + 1e-9, `${label}: ${L} is not ${Rt}`);
                }
                checked++;
            }
        }
    }
    assert.ok(checked > 1000, `only ${checked} quadratic-square questions verified`);
});

// ---- substitution: the values in the clue and the answer make the formula true -------
test('Equations: substitution answers make the formula in the clue true', () => {
    const counts = { Easy: 0, Medium: 0, Hard: 0 };
    let negative = 0;
    for (const diff of DIFFS) for (const stage of ['Stage 4', 'Stage 5']) {
        for (let seed = 1; seed <= 50; seed++) {
            const qs = generateMathsQuestions({ subTopic: TOPIC, difficulty: diff, count: 6, seed, stage, subOpsFilter: { [TOPIC]: ['substitution'] } });
            for (const q of qs) {
                const label = `${stage}/${diff}/seed${seed}: ${q.clue} → ${q.answer}`, spans = maths(q.clue);
                const formula = spans.find(m => /^[A-Za-z] = .*[a-z]/.test(m) && lettersOf(m.split(' = ')[1]).length);
                if (q.diagram || !formula) continue;
                const [f, rule] = formula.split(' = '), given = Object.fromEntries(spans.map(m => m.match(/^([A-Za-z]) = (-?\d+)$/)).filter(Boolean).map(m => [m[1], Number(m[2])]));
                const small = (s) => s.replace(/[A-Z]/g, c => ({ F: 'f', C: 'c' }[c] || c)), dollars = spans.filter(m => /^\\\$\d+$/.test(m)).map(m => Number(m.slice(2)));
                counts[diff]++;
                if (dollars.length === 2) {
                    // two totals: how far apart are the two values of n?
                    const per = value(rule, { n: 1 }) - value(rule, { n: 0 });
                    assert.equal(Number(q.answer), Math.abs(dollars[0] - dollars[1]) / per, label);
                    continue;
                }
                const parts = String(q.answer).match(/^([a-z]) = (\d+), area = (\d+)$/), asked = q.answerDisplay.match(/\$([A-Za-z]) = /)?.[1] || lettersOf(rule)[0], x = parts ? Number(parts[2]) : Number(q.answer);
                const said = Object.fromEntries([['h', /height of \$(\d+)\$/], ['A', /area of \$(\d+)\$/]].map(([k, re]) => [k, q.clue.match(re)]).filter(([, m]) => m).map(([k, m]) => [k, Number(m[1])]));
                const all = { ...said, ...given, [asked]: x };
                if (/parallel sides/.test(q.clue)) {
                    // a trapezium whose measurements are given in words
                    const [p, r, A] = spans.filter(m => /^\d+$/.test(m)).map(Number).sort((m, n) => m - n);
                    assert.equal((p + r) / 2 * x, A, label);
                    continue;
                }
                if (!(f in all)) all[f] = /burn out/.test(q.clue) ? 0 : Number(spans.find(m => /^\d+$/.test(m) && (f !== 'P' || new RegExp(`perimeter is \\$${m}\\$`).test(q.clue))));
                const at = Object.fromEntries(Object.entries(all).map(([k, n]) => [small(k), n]));
                assert.ok(Math.abs(value(small(rule), at) - all[f]) < 1e-9, `${label}: ${formula} is not true`);
                if (parts) assert.equal(Number(parts[3]), all.l * all.w, label);
                if (x < 0) negative++;
            }
        }
    }
    for (const [diff, n] of Object.entries(counts)) assert.ok(n > 100, `only ${n} ${diff} questions checked`);
    assert.ok(negative > 5, 'Hard has negative answers');
});
test('Equations substitution: Hard no longer asks for one division', () => {
    for (let seed = 1; seed <= 60; seed++) {
        const qs = generateMathsQuestions({ subTopic: TOPIC, difficulty: 'Hard', count: 12, seed, stage: 'Stage 4', subOpsFilter: { [TOPIC]: ['substitution'] } });
        for (const q of qs) assert.ok(!/d = st|\$A = \\d?frac\{1\}\{2\}bh\$[^?]*find \$h\$ when/.test(q.clue), q.clue);
    }
});

// ---- Inequalities: recompute the solution boundary independently ----
test('Equations: linear-inequality solutions match recomputed boundaries', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: TOPIC, difficulty: diff, count: 6, seed,
                subOpsFilter: { [TOPIC]: ['inequalities'] } });
            for (const q of qs) {
                const eqn = [...q.clue.matchAll(/\$([^$]+)\$/g)].map(m => m[1])
                    .find(s => /[<>]/.test(s));
                if (!eqn) continue;
                const a = String(q.answer), L = `${diff}/seed${seed}: "${eqn}" → ${a}`;
                let m;
                // compound:  lo < a·v + b < hi
                if ((m = eqn.match(/^(\d+) < (\d+)([a-z]) \+ (\d+) < (\d+)$/))) {
                    const [, lo, ac, v, b, hi] = m;
                    assert.equal(a, `${(lo - b) / ac}<${v}<${(hi - b) / ac}`, L);
                    checked++; continue;
                }
                // sign-flip:  −a·v + b </> c   →  v flips
                if ((m = eqn.match(/^-(\d+)([a-z]) \+ (\d+) ([<>]) (-?\d+)$/))) {
                    const [, ac, v, b, sign, c] = m;
                    const flip = sign === '<' ? '>' : '<';
                    assert.equal(a, `${v}${flip}${(b - c) / ac}`, L);
                    checked++; continue;
                }
                // subtraction:  a·v − b </> c
                if ((m = eqn.match(/^(\d+)([a-z]) - (\d+) ([<>]) (-?\d+)$/))) {
                    const [, ac, v, b, sign, c] = m;
                    assert.equal(a, `${v}${sign}${(Number(c) + Number(b)) / ac}`, L);
                    checked++; continue;
                }
                // addition:  a·v + b </> c
                if ((m = eqn.match(/^(\d+)([a-z]) \+ (\d+) ([<>]) (-?\d+)$/))) {
                    const [, ac, v, b, sign, c] = m;
                    assert.equal(a, `${v}${sign}${(c - b) / ac}`, L);
                    checked++; continue;
                }
            }
        }
    }
    assert.ok(checked > 150, `only ${checked} inequality questions verified`);
});

// ---- Stage gating: inequalities & simultaneous are Stage 5 only ----
test('Equations: inequalities & simultaneous are Stage 5 only', () => {
    for (let seed = 1; seed <= 40; seed++) {
        const qs = generateMathsQuestions({
            subTopic: TOPIC, difficulty: 'All', count: 10, seed, stage: 'Stage 4',
            subOpsFilter: { [TOPIC]: ['inequalities', 'simultaneous'] },
        });
        assert.equal(qs.length, 0,
            `Stage 4 produced inequalities/simultaneous at seed ${seed}`);
    }
});
