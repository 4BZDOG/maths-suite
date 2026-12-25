// =============================================================
// test/topics/algebra-stage5.test.mjs — Stage 5 Algebra verifiers.
//
// `expand` answers are verified by evaluating both the factored clue and the
// expanded answer polynomial at several x-values and asserting equality —
// robust to every product form (binomial, perfect square, difference of
// squares, two-coefficient).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, approxEqual } from '../_helpers.mjs';

function toJs(e) {
    const s = e.replace(/\s+/g, '')
        .replace(/\)\(/g, ')*(')      // (..)(..) → (..)*(..)
        .replace(/²/g, '**2')
        .replace(/\^/g, '**')
        .replace(/(\d)x/g, '$1*x');   // 2x → 2*x
    if (!/^[0-9x+\-*/().]+$/.test(s)) throw new Error(`unsafe expr: ${e}`);
    return s;
}
function evalAt(e, x) { return Function('x', `"use strict"; return (${toJs(e)});`)(x); }

test('Algebra (Stage 5) expand: factored clue equals expanded answer', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: 'Algebra', difficulty: diff, count: 6, seed,
                subOpsFilter: { Algebra: ['expand'] } });
            for (const q of qs) {
                if (q.diagram) continue;   // read from its drawing: product-pictures.test.mjs
                // exam variant (reverse): the stated a and b make (x + a)(x - c) equal the right-hand side
                const rev = q.clue.match(/\$\(x \+ a\)\(x - (\d+)\) = ([^$]+)\$/);
                if (rev) {
                    const [A, B] = q.answer.match(/-?\d+/g).map(Number);
                    for (const x of [-2, -1, 2, 3, 5]) {
                        assert.ok(approxEqual(evalAt(`(x + ${A})(x - ${rev[1]})`, x), evalAt(rev[2].replace(/\bb\b/, `(${B})`), x)),
                            `${diff}/seed${seed}: ${q.clue} with a=${A}, b=${B}`);
                    }
                    checked++;
                    continue;
                }
                // exam variant (reverse, find k): the stated x-coefficient must equal the expansion with k = answer
                const revK = q.clue.match(/\$\(x \+ k\)\((\d+)x ([+-]) (\d+)\)\$/);
                if (revK) {
                    const k = Number(q.answer.replace(/^k=/, ''));
                    const b = Number(revK[1]);
                    const c = (revK[2] === '-' ? -1 : 1) * Number(revK[3]);
                    const p = Number([...q.clue.matchAll(/\$(-?\d+)\$/g)].pop()[1]);
                    for (const x of [-2, -1, 2, 3, 5]) {
                        assert.ok(approxEqual(evalAt(`(x + ${k})(${b}x + ${c})`, x), b * x * x + p * x + k * c),
                            `${diff}/seed${seed}: ${q.clue} with k=${k}`);
                    }
                    checked++;
                    continue;
                }
                const m = q.clue.match(/\$([^$]+)\$/);
                if (!m) continue;
                // exam variant (multiple choice): the keyed option is the expansion
                const keyed = /^[A-D]$/.test(q.answer) ? q.clue.match(new RegExp(`\\(${q.answer}\\) \\$([^$]+)\\$`))[1] : q.answer;
                const clue = m[1], ans = keyed;
                for (const x of [-2, -1, 2, 3, 5]) {
                    assert.ok(approxEqual(evalAt(clue, x), evalAt(ans, x)),
                        `${diff}/seed${seed}: ${clue} ≠ ${ans} at x=${x}`);
                }
                checked++;
            }
        }
    }
    assert.ok(checked > 150, `only ${checked} expand questions verified`);
});
