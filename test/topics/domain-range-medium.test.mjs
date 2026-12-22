// =============================================================
// test/topics/domain-range-medium.test.mjs — Functions > Domain and range (Path), Medium.
//
// Easy finds one excluded value of 1/(x − h). Medium's reciprocal case is a step up: the
// denominator x² − m² must be factorised first, so the domain excludes both x = m and
// x = −m. Regression: the old Medium reciprocal repeated Easy's one-value form.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const TOPIC = 'Functions';
const SEEDS = 150;

function mediumQuestions() {
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = generateMathsQuestions({
            subTopic: TOPIC, difficulty: 'Medium', count: 8, seed, stage: 'Stage 5', includePath: true,
            subOpsFilter: { [TOPIC]: ['domain-range'] },
        });
        for (const q of qs) out.push({ seed, q });
    }
    return out;
}

test('Domain and range Medium: the reciprocal form excludes both zeros of x² − m²', () => {
    const reciprocal = mediumQuestions().filter(({ q }) => /\\dfrac\{1\}\{x\^2 - \d+\}/.test(q.clue));
    assert.ok(reciprocal.length > 20, `only ${reciprocal.length} Medium x² − m² domain questions`);
    for (const { seed, q } of reciprocal) {
        const sq = Number(q.clue.match(/\\dfrac\{1\}\{x\^2 - (\d+)\}/)[1]);
        const m = Math.sqrt(sq);
        assert.ok(Number.isInteger(m), `seed${seed}: constant ${sq} is not a square "${q.clue}"`);
        assert.equal(q.answer, `x≠-${m}, x≠${m}`, `seed${seed}: ${q.clue}`);
        assert.ok(/factorises/.test(q.worked), `seed${seed}: working should factorise "${q.worked}"`);
    }
});

test('Domain and range Medium: the reciprocal form is not the Easy single excluded value', () => {
    for (const { seed, q } of mediumQuestions()) {
        if (!/\\dfrac\{1\}\{/.test(q.clue)) continue;
        assert.ok(!/\\dfrac\{1\}\{x [+-] \d+\}/.test(q.clue), `seed${seed}: Easy-style single value at Medium "${q.clue}"`);
    }
});
