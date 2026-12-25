// =============================================================
// test/topics/answer-recompute.test.mjs — independent answer recomputation.
//
// Parses the numbers and the operation out of each generated clue, recomputes
// the result with exact integer arithmetic (fractions) or scaled arithmetic
// (percentages), and compares to the generator's answer — not just structure.
//
//  - Fractions Hard multiply-divide (and Medium multiply, same sub-op key)
//  - Percentages increase-decrease (Easy / Medium / Hard)
//
// Rounding significant figures is already recomputed in rounding.test.mjs.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS as NUMBER } from '../../generators/exam/number.js';

// Questions read from a drawing are worked out again in fraction-pictures and percent-pictures.test.mjs.
keepVariantsOf('Fractions', NUMBER);
keepVariantsOf('Percentages', NUMBER);

const SEEDS = 300;

// ---------------- Fractions ----------------------------------
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };

// Parse "$\frac{n}{d}$", "$a\frac{n}{d}$" (mixed) or "$n$" into [num, den].
function parseFractionAnswer(ans) {
    const mixed = ans.match(/\$(\d+)\\frac\{(\d+)\}\{(\d+)\}\$/);
    if (mixed) { const [w, n, d] = mixed.slice(1).map(Number); return [w * d + n, d]; }
    const frac = ans.match(/\$\\frac\{(\d+)\}\{(\d+)\}\$/);
    if (frac) return [Number(frac[1]), Number(frac[2])];
    const whole = ans.match(/^\$?(\d+)\$?$/);
    if (whole) return [Number(whole[1]), 1];
    return null;
}

const DIV_WORDS = /\\div|÷|\bDivide\b|\bquotient\b|\bdivided\b|How many pieces|How many .* fit|cut into|go into|\\square|of a number is|product of two/i;
const MUL_WORDS = /\bMultiply\b|\\times|\bproduct\b|\bof them\b|\bWhat fraction\b|\barea\b|\bof the\b/i;

test('Fractions multiply-divide: recomputed result matches (Medium + Hard)', () => {
    let checked = 0, unambiguous = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = gen({ topic: 'Fractions', difficulty: diff, count: 8, seed,
                subOpsFilter: { Fractions: ['multiply-divide'] } });
            for (const q of qs) {
                const fr = [...q.clue.matchAll(/(\d*)\\frac\{(\d+)\}\{(\d+)\}/g)].map(m => [Number(m[1] || 0) * Number(m[3]) + Number(m[2]), Number(m[3])]);
                if (fr.length !== 2) continue;
                const [[a, b], [c, d]] = fr;
                // Whole pieces: a rope cut into full pieces gives the whole part of the quotient.
                if (/full pieces/.test(q.clue)) {
                    assert.equal(Number(q.answer), Math.floor((a * d) / (b * c)), `whole pieces — ${q.clue} → ${q.answer}`);
                    continue;
                }
                const ans = parseFractionAnswer(q.answer);
                const label = `${diff}/seed${seed}: "${q.clue}" → ${q.answer}`;
                assert.ok(ans, `unparseable answer — ${label}`);
                const [an, ad] = ans;

                const mulN = a * c, mulD = b * d;      // (a/b)(c/d)
                const divN = a * d, divD = b * c;      // (a/b) / (c/d)
                // "How many c/d L servings can be poured from a/b L?" and a missing factor put the divisor first.
                const reversed = /servings can be poured from|go into|\\square|of a number is/.test(q.clue);
                const isMul = an * mulD === mulN * ad;
                const isDiv = reversed ? an * divN === divD * ad : an * divD === divN * ad;
                assert.ok(isMul || isDiv, `answer is neither the product nor the quotient — ${label}`);

                const saysDiv = DIV_WORDS.test(q.clue), saysMul = MUL_WORDS.test(q.clue) && !saysDiv;
                if (saysDiv !== saysMul) {
                    unambiguous++;
                    if (saysDiv) assert.ok(isDiv, `clue says divide but answer is not the quotient — ${label}`);
                    else         assert.ok(isMul, `clue says multiply but answer is not the product — ${label}`);
                }
                // Simplest form.
                assert.equal(gcd(an, ad), 1, `answer not in simplest form — ${label}`);
                // The worked solution must end at the same value.
                const lastFrac = [...q.worked.matchAll(/(\d*)\\frac\{(\d+)\}\{(\d+)\}/g)].pop();
                assert.ok(lastFrac, `worked has no fraction — ${label}`);
                const [w, n, d2] = lastFrac.slice(1).map(Number);
                assert.equal((w * d2 + n) * ad, an * d2, `worked ends elsewhere — ${label}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 500, `only ${checked} fraction multiply/divide questions verified`);
    assert.ok(unambiguous > checked * 0.8, `operation inferable for only ${unambiguous}/${checked} questions`);
});

test('Fractions multiply-divide: Medium multiplies, Hard divides (reciprocal in working)', () => {
    for (let seed = 1; seed <= 60; seed++) {
        for (const q of gen({ topic: 'Fractions', difficulty: 'Medium', count: 8, seed,
            subOpsFilter: { Fractions: ['multiply-divide'] } })) {
            assert.doesNotMatch(q.worked, /\\times \\frac/, `Medium should not divide: ${q.clue}`);
        }
        for (const q of gen({ topic: 'Fractions', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { Fractions: ['multiply-divide'] } })) {
            if (/full pieces/.test(q.clue)) continue;   // the whole-piece rope divides, and shows ÷
            assert.match(q.worked, /\\times \\frac/, `Hard should divide via reciprocal: ${q.clue}`);
        }
    }
});

// ---------------- Percentages --------------------------------
const INC = /increas|mark(?:ed)? up|\brise|\brais|\bgrow|\bgain/i;
const DEC = /decreas|reduc|discount|\bdrop|\bfall|\bcut\b|\blower/i;

// Round to 6 dp to absorb binary float noise in the comparison only.
const r6 = x => Math.round(x * 1e6) / 1e6;

function firstAmount(clue) {
    // "$40$", "$\$40$", "$1200$" — a number inside $…$ with no % sign.
    const m = clue.match(/\$\\?\$?(\d+(?:\.\d+)?)\$/);
    return m ? Number(m[1]) : null;
}

// Pull every (direction, percent) in order of appearance.
function changesIn(clue) {
    const out = [];
    const re = /(increas\w*|decreas\w*|reduc\w*|rais\w*|rise\w*|rises|discount\w*|mark\w*\s+up|marked\s+up)[^$%]*?\$(\d+(?:\.\d+)?)\\%\$/gi;
    for (const m of clue.matchAll(re)) {
        const word = m[1];
        out.push({ dir: DEC.test(word) ? -1 : INC.test(word) ? 1 : 0, pct: Number(m[2]) });
    }
    return out;
}

test('Percentages increase-decrease: recomputed result matches (all difficulties)', () => {
    let checked = 0;
    const kinds = { single: 0, sequential: 0, overall: 0 };
    for (const diff of ['Easy', 'Medium', 'Hard']) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const qs = gen({ topic: 'Percentages', difficulty: diff, count: 8, seed,
                subOpsFilter: { Percentages: ['increase-decrease'] } });
            for (const q of qs) {
                const label = `${diff}/seed${seed}: "${q.clue}" → ${q.answer} (${q.worked})`;
                let expected;
                if (/overall percentage/.test(q.clue)) {
                    const up = [...q.clue.matchAll(/\b(up|down) by \$(\d+)\\%\$/g)];
                    assert.equal(up.length, 2, label);
                    expected = Math.abs(up.reduce((v, c) => v * (100 + (c[1] === 'up' ? 1 : -1) * c[2]) / 100, 100) - 100);
                    kinds.overall++;
                } else {
                    const start = firstAmount(q.clue);
                    const ch = changesIn(q.clue);
                    if (start === null || ch.length === 0 || ch.some(c => c.dir === 0)) continue;
                    expected = ch.reduce((v, c) => v * (100 + c.dir * c.pct) / 100, start);
                    kinds[ch.length > 1 ? 'sequential' : 'single']++;
                }
                assert.ok(Math.abs(Number(q.answer) - expected) < 1e-6,
                    `wrong answer (expected ${r6(expected)}) — ${label}`);
                // Display value (what is printed on the key) must agree too.
                const disp = Number(String(q.answerDisplay).split(' (')[0].replace(/[$,\\%]/g, ''));
                assert.ok(Math.abs(disp - expected) < 1e-6, `wrong display (expected ${r6(expected)}) — ${label}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 800, `only ${checked} percentage change questions verified`);
    assert.ok(kinds.single > 0 && kinds.sequential > 0 && kinds.overall > 0, JSON.stringify(kinds));
});

// Regression: an unrounded float product (100 * 1.1) used to be printed to students.
test('Percentages increase-decrease Medium: answer text has no float artefacts', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Percentages', difficulty: 'Medium', count: 8, seed,
            subOpsFilter: { Percentages: ['increase-decrease'] } })) {
            assert.doesNotMatch(`${q.answer} ${q.answerDisplay} ${q.worked}`, /\d\.\d{6,}/,
                `float artefact in: ${q.clue} → ${q.answer}`);
        }
    }
});
