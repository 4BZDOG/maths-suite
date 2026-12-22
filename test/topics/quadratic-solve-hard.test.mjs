// =============================================================
// test/topics/quadratic-solve-hard.test.mjs — Algebra > Solve quadratics, Hard.
//
// Hard is two steps: divide out a common factor, then factorise. Medium is monic with
// two positive roots, so a Hard clue must have a leading coefficient above 1, every
// coefficient must share it, and its roots must have mixed signs (one negative).
// Regression: the old Hard clue was monic (x^2 ± mx ± l = 0), the same method as Medium.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const TOPIC = 'Algebra';
const SEEDS = 150;

function hardQuestions() {
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = generateMathsQuestions({
            subTopic: TOPIC, difficulty: 'Hard', count: 8, seed, stage: 'Stage 5', includePath: true,
            subOpsFilter: { [TOPIC]: ['quadratic-solve'] },
        });
        for (const q of qs) out.push({ seed, q });
    }
    return out;
}

test('Solve quadratics Hard: every clue has a common factor k above 1 to divide out first', () => {
    const items = hardQuestions();
    assert.ok(items.length > 200, `only ${items.length} Hard questions generated`);
    for (const { seed, q } of items) {
        const m = q.clue.match(/\$(\d+)x\^2 ([+-]) (\d+)x ([+-]) (\d+) = 0\$/);
        assert.ok(m, `seed${seed}: not a scaled quadratic "${q.clue}"`);
        const k = Number(m[1]);
        assert.ok(k >= 2, `seed${seed}: leading coefficient ${k} must be above 1 "${q.clue}"`);
        const cMid = Number(m[2] + m[3]), cLast = Number(m[4] + m[5]);
        assert.ok(cMid % k === 0, `seed${seed}: x-term not divisible by ${k} "${q.clue}"`);
        assert.ok(cLast % k === 0, `seed${seed}: constant not divisible by ${k} "${q.clue}"`);
    }
});

test('Solve quadratics Hard: the stated roots satisfy the scaled equation and have mixed signs', () => {
    for (const { seed, q } of hardQuestions()) {
        const m = q.clue.match(/\$(\d+)x\^2 ([+-]) (\d+)x ([+-]) (\d+) = 0\$/);
        const A = Number(m[1]), B = Number(m[2] + m[3]), C = Number(m[4] + m[5]);
        const [r1, r2] = q.answer.replace(/^x=/, '').split(',').map(Number);
        for (const r of [r1, r2]) {
            assert.ok(Math.abs(A * r * r + B * r + C) < 1e-9, `seed${seed}: ${r} is not a root of "${q.clue}"`);
        }
        assert.ok(r1 * r2 < 0, `seed${seed}: roots must have mixed signs, got ${q.answer} for "${q.clue}"`);
    }
});

test('Solve quadratics Hard: the working divides first, and writes a coefficient of 1 without the digit', () => {
    for (const { seed, q } of hardQuestions()) {
        assert.ok(/^Divide every term by \$\d+\$: \$x\^2/.test(q.worked), `seed${seed}: working "${q.worked}"`);
        assert.ok(!/[+-] 1x\b/.test(q.worked), `seed${seed}: coefficient 1 printed as "1x" in "${q.worked}"`);
    }
});
