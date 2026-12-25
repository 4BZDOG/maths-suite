// =============================================================
// test/topics/exam-polish-number.test.mjs — polish pass on generators/exam/number.js.
//
//  1. Percentages reverse-change (Medium): the clue names "increase" or "decrease"
//     from the direction of b against a, so the answer is never negative.
//  2. Percentages increase-decrease (Hard): the money answer carries a maths-form
//     dollar sign and cents, "$\$1234.50$", never a stray "$" that opens maths.
//  3. Every \frac{n}{d} printed in a clue is in simplest form (gcd(n, d) = 1).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS } from '../../generators/exam/index.js';
import { EXAM_OPS as NUMBER } from '../../generators/exam/number.js';
import { mulberry32, gcd } from '../../generators/genUtils.js';

// Questions read from a drawing are worked out again in fraction-pictures and percent-pictures.test.mjs.
keepVariantsOf('Fractions', NUMBER);
keepVariantsOf('Percentages', NUMBER);

const SEEDS = Array.from({ length: 40 }, (_, i) => (i + 1) * 4801);
const COUNT = 12;
const FRAC = /\\frac\{(\d+)\}\{(\d+)\}/g;

// Full generator pipeline for one sub-op (Stage 4), over the seeds above.
function run(topic, key, difficulty) {
    const out = [];
    for (const seed of SEEDS) {
        for (const q of gen({ topic, difficulty, count: COUNT, seed, subOpsFilter: { [topic]: [key] } })) out.push(q);
    }
    return out;
}

// Exam variant called directly (the layer that owns these ops), over the same seeds.
function runExam(topic, key, difficulty) {
    const out = [];
    for (const seed of SEEDS) {
        for (let i = 0; i < COUNT; i++) {
            const q = EXAM_OPS[topic][key].fn(mulberry32(seed * 97 + i), difficulty, {});
            if (q) out.push(q);
        }
    }
    return out;
}

// Dollar amounts in "from $\$a$ to $\$b$".
const FROM_TO = /from \$\\\$(\d+)\$ to \$\\\$(\d+)\$/;

test('Percentages reverse-change Medium: answers are never negative and the clue names the direction', () => {
    const qs = run('Percentages', 'reverse-change', 'Medium');
    const wordings = { increase: new Set(), decrease: new Set() };
    let withPct = 0;
    for (const q of qs) {
        const where = `"${q.clue}" → ${q.answer}`;
        assert.doesNotMatch(q.clue, /percentage change/, `legacy "percentage change" wording — ${where}`);
        if (!/percentage/.test(q.clue)) continue;
        withPct++;
        const dir = q.clue.match(/percentage (increase|decrease) from/);
        assert.ok(dir, `percentage clue must say increase or decrease — ${where}`);
        assert.ok(Number(q.answer) >= 0 && !q.answer.startsWith('-'), `negative answer — ${where}`);
        const m = q.clue.match(FROM_TO);
        assert.ok(m, `no "from $a to $b" amounts — ${where}`);
        const a = Number(m[1]), b = Number(m[2]);
        assert.equal(dir[1] === 'increase', b > a, `direction does not match b against a — ${where}`);
        const exact = (Math.abs(b - a) * 100) / a;
        assert.ok(Math.abs(Number(q.answer) - exact) < 0.05 + 1e-9, `wrong percentage (expected ${exact}) — ${where}`);
        if (/decimal place/.test(q.clue)) {
            assert.ok(/\./.test(q.answer), `rounded clue but whole answer — ${where}`);
        } else {
            assert.ok(Number.isInteger(exact), `missing "decimal place" tail for a non-integer answer — ${where}`);
        }
        const verb = q.clue.split(' from ')[0];
        wordings[dir[1]].add(verb);
    }
    assert.ok(withPct > 100, `expected many percentage clues, saw ${withPct}`);
    assert.ok(wordings.increase.size >= 4, `only ${wordings.increase.size} increase wordings`);
    assert.ok(wordings.decrease.size >= 4, `only ${wordings.decrease.size} decrease wordings`);
});

test('Percentages increase-decrease Hard: every money answer is "$\\$" + 2 d.p. in maths form', () => {
    const qs = run('Percentages', 'increase-decrease', 'Hard');
    const chained = qs.filter(q => /increases by .* then decreases/.test(q.clue));
    assert.ok(chained.length > 20, `expected many chained-change clues, saw ${chained.length}`);
    for (const q of chained) {
        const where = `"${q.clue}" → ${q.answerDisplay}`;
        assert.ok(q.answerDisplay.includes('\\$'), `answerDisplay has no \\$ — ${where}`);
        assert.match(q.answerDisplay, /^\$\\\$\d+\.\d{2}\$$/, `not "$\\$" + 2 d.p. in maths form — ${where}`);
        assert.match(q.answer, /^\d+\.\d{2}$/, `answer not 2 d.p. — ${where}`);
        assert.equal(q.answerDisplay, `$\\$${q.answer}$`, `display does not match answer — ${where}`);
    }
});

test('Percentages fdp-convert-order Easy: every clue fraction is in simplest form', () => {
    let fractions = 0;
    for (const q of run('Percentages', 'fdp-convert-order', 'Easy')) {
        for (const m of q.clue.matchAll(FRAC)) {
            fractions++;
            assert.equal(gcd(+m[1], +m[2]), 1, `unsimplified fraction ${m[0]} — "${q.clue}"`);
        }
    }
    assert.ok(fractions > 50, `expected many fraction clues at Easy, saw ${fractions}`);
});

// Every exam fraction op, at every difficulty, prints only simplest-form fractions in its clues. The one
// exception is a Hard equivalent fraction with a box: its first fraction has to be simplified by the student.
const FRACTION_OPS = [
    ['Percentages', 'fdp-convert-order'],
    ['Fractions', 'simplify-convert'],
    ['Fractions', 'fraction-of'],
    ['Fractions', 'multiply-divide'],
];
for (const [topic, key] of FRACTION_OPS) {
    for (const diff of DIFFS) {
        test(`${topic} ${key} ${diff}: every \\frac{n}{d} in a clue has gcd(n, d) = 1`, () => {
            for (const q of runExam(topic, key, diff)) {
                if (diff === 'Hard' && /\\square/.test(q.clue)) continue;
                for (const m of q.clue.matchAll(FRAC)) {
                    assert.equal(gcd(+m[1], +m[2]), 1, `unsimplified fraction ${m[0]} — "${q.clue}"`);
                }
            }
        });
    }
}
