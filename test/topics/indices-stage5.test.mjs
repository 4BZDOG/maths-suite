// =============================================================
// test/topics/indices-stage5.test.mjs — Stage 5 Indices verifiers.
//
// Evaluates the index expression in the clue independently (applying the
// zero-index, negative-index and reciprocal-base rules) and compares to the
// generator's answer.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, approxEqual } from '../_helpers.mjs';

// Evaluate an index expression: B^n, B^{-n}, B^{0}, (c·B)^{0}, fractions and × ÷.
function exprValue(raw) {
    let e = raw
        .replace(/\\left|\\right/g, '')
        .replace(/\\dfrac/g, '\\frac')
        .replace(/\\times/g, '*')
        .replace(/\\div/g, '/')
        .replace(/\^\{(-?\d+)\}/g, '**($1)')                                      // B^{n}, B^{-n}, B^{0}
        .replace(/\^(-?\d+)/g, '**($1)')                                          // B^n (unbraced)
        .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))')                 // fractions
        .replace(/\s+/g, '');
    if (!/^[0-9+\-*/().]+$/.test(e)) throw new Error(`unsafe expr: ${e}`);
    return Function(`"use strict"; return (${e});`)();
}
function clueValue(clue) {
    const spans = [...clue.matchAll(/\$([^$]+)\$/g)].map(s => s[1]);
    let e = spans.find(s => /\^/.test(s)) || spans[0];
    // pronumeral clues ("3x^0 + 12x^{-2}, when $x = 2$"): substitute x first
    const xAt = clue.match(/when \$x = (\d+)\$/);
    if (xAt) {
        e = e.replace(/(\d+)x\^\{-(\d+)\}/g, (_, c, n) => `(${c}/(${xAt[1]}**${n}))`)
            .replace(/(\d+)x\^0/g, (_, c) => c);
    }
    // "a x^0 + (b y)^0, where x and y are not zero": each power of zero is 1
    if (/are not zero/.test(clue)) {
        e = e.replace(/(\d+)[a-z]\^0/g, (_, c) => c).replace(/\((\d+)[a-z]\)\^0/g, '1');
    }
    return exprValue(e);
}
// An answer as a number: "1/64", "3", "-4", "\frac{1}{4}" (multiple-choice option text).
function answerValue(a) {
    const s = String(a).replace(/\$/g, '').replace(/\\d?frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)');
    const f = s.match(/^1\/(\d+)$/);
    if (f) return 1 / Number(f[1]);
    if (/^\d+\^\{-?\d+\}$/.test(s)) return exprValue(s);      // a power answer, e.g. 3^{-2}
    return /^[-0-9./()]+$/.test(s) ? Function(`"use strict"; return (${s});`)() : Number(a);
}
// Exam-style multiple choice (generators/exam/indices.js): the answer is the option letter.
function optionText(q) {
    const m = q.clue.match(new RegExp(`\\(${q.answer}\\) \\$([^$]*)\\$`));
    assert.ok(m, `answer letter has an option: "${q.clue}"`);
    return m[1];
}
// Exam-style identity "Find k if $b^{k} = …$": both sides agree at k = the answer.
function identityHolds(clue, answer) {
    const eq = [...clue.matchAll(/\$([^$]+)\$/g)].map(s => s[1]).find(s => s.includes('=') && /\bk\b/.test(s));
    if (!eq) return null;
    const k = Number(answer);
    const [l, r] = eq.split('=');
    const at = (side) => exprValue(side.replace(/\^\{k\}/g, `^{${k}}`));
    return approxEqual(at(l), at(r));
}

test('Indices (Stage 5) zero & negative: recomputed value matches answer', () => {
    let checked = 0;
    for (const sub of ['indices-zero', 'indices-negative']) {
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= 150; seed++) {
                const qs = genStage5({ topic: 'Indices', difficulty: diff, count: 6, seed,
                    subOpsFilter: { Indices: [sub] } });
                for (const q of qs) {
                    const label = `${sub}/${diff}/seed${seed}: "${q.clue}" → ${q.answer}`;
                    if (q.clue.includes('\n(A) ')) {
                        // multiple choice: the answer letter's option has the stem's value
                        assert.ok(approxEqual(clueValue(q.clue), answerValue(optionText(q))), label);
                    } else if (/\$(\d+)\^n = /.test(q.clue)) {
                        // "Find n if b^n = 1/b^k": b to the answer equals the right-hand side
                        const [, b, rhs] = q.clue.match(/\$(\d+)\^n = ([^$]+)\$/);
                        assert.ok(approxEqual(Number(b) ** Number(q.answer), exprValue(rhs)), label);
                    } else if (identityHolds(q.clue, q.answer) !== null) {
                        // "Find k if …": both sides of the identity agree at k = answer
                        assert.ok(identityHolds(q.clue, q.answer), label);
                    } else {
                        assert.ok(approxEqual(clueValue(q.clue), answerValue(q.answer)), label);
                    }
                    checked++;
                }
            }
        }
    }
    assert.ok(checked > 200, `only ${checked} indices questions verified`);
});
