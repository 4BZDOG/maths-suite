// Difficulty step-ups from the Stage 4/5 worksheet review: questions that read a tier too easy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS as NUMBER } from '../../generators/exam/number.js';
import { keepVariantsOf } from '../_helpers.mjs';

// Questions read from a drawing are worked out again in fraction-pictures.test.mjs.
keepVariantsOf('Fractions', NUMBER);

function sample(topic, difficulty, op, stage = 'Stage 4', seeds = 30) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        out.push(...generateMathsQuestions({
            subTopic: topic, subOpsFilter: op ? { [topic]: [op] } : null, difficulty,
            count: 10, seed, stage, includePath: stage === 'Stage 5',
        }));
    }
    return out;
}

test('Ratios Medium speed, distance and time never use a 1-hour trip or a 1-hour answer', () => {
    const qs = sample('Ratios & Rates', 'Medium', 'speed');
    const plain = qs.filter((q) => /travels|drives|cycles|walks|runs|flies|jogs/i.test(q.clue));
    assert.ok(plain.length > 10, `expected speed questions, got ${plain.length}`);
    for (const q of plain) {
        assert.doesNotMatch(q.clue, /\$1\$ hours?\b/, q.clue);
        assert.doesNotMatch(String(q.answerDisplay), /^\$?1\$? h/, `${q.clue} → ${q.answerDisplay}`);
    }
});

test('Fractions Hard "fraction of" needs a unit conversion', () => {
    const qs = sample('Fractions', 'Hard', 'fraction-of').filter((q) => /fraction of/i.test(q.clue) && !/Increase|Decrease/.test(q.clue));
    assert.ok(qs.length > 10, `expected fraction-of questions, got ${qs.length}`);
    const UNIT = /(hours?|minutes|days?|kilograms?|grams|metres?|centimetres|litres?|millilitres|dollars?|cents)/g;
    for (const q of qs) {
        const units = new Set((q.clue.match(UNIT) || []).map((u) => u.replace(/s$/, '')));
        assert.ok(units.size >= 2, `one unit only: ${q.clue}`);
        assert.doesNotMatch(q.clue, /Of the \$\d+\$/, q.clue);
    }
});

test('Decimals Hard largest/smallest options sit close together', () => {
    const qs = sample('Decimals', 'Hard', 'place-value').filter((q) => /Which is the (largest|smallest)/.test(q.clue));
    assert.ok(qs.length > 5, `expected ordering questions, got ${qs.length}`);
    for (const q of qs) {
        const vals = [...q.clue.matchAll(/\(([A-D])\) \$([\d.]+)\$/g)].map((m) => Number(m[2]));
        assert.equal(vals.length, 4, q.clue);
        assert.ok(Math.max(...vals) - Math.min(...vals) < 0.2, `options too far apart: ${q.clue}`);
    }
});

test('Indices Medium zero index is more than "a^0 + k"', () => {
    for (const stage of ['Stage 5']) {
        const qs = sample('Indices', 'Medium', 'indices-zero', stage, 15);
        assert.ok(qs.length > 10);
        for (const q of qs) {
            assert.doesNotMatch(q.clue, /\$\d+\^\{0\} \+ \d+\$/, q.clue);
            assert.doesNotMatch(q.clue, /\$\d+\^\{0\} \+ \d+\^\{0\} \+ \d+\$/, q.clue);
        }
    }
});

test('Algebraic Indices Medium multiply carries coefficients', () => {
    const qs = sample('Algebraic Indices', 'Medium', 'alg-multiply', 'Stage 5')
        .filter((q) => /\\times [a-z]\^\{\d+\}/.test(q.clue) && /\^\{\d+\} \\times .*\^\{\d+\} \\times/.test(q.clue));
    assert.ok(qs.length > 5, `expected three-factor products, got ${qs.length}`);
    for (const q of qs) assert.match(q.clue, /\$\d+[a-z]\^\{\d+\} \\times/, q.clue);
});

test('Algebra Hard expand-and-simplify always subtracts the second bracket', () => {
    const qs = sample('Algebra', 'Hard', 'expand-simplify').filter((q) => /^Expand and simplify:\s*\$\d+\(x/.test(q.clue));
    assert.ok(qs.length > 5, `expected two-bracket questions, got ${qs.length}`);
    for (const q of qs) assert.match(q.clue, /\) - \d+\(x/, q.clue);
});

test('Data Hard missing frequency is found from a percentage, not total minus the rest', () => {
    const qs = sample('Data Classification and Visualisation', 'Hard', 'frequency-total').filter((q) => /missing/.test(q.clue));
    assert.ok(qs.length > 5, `expected missing-frequency questions, got ${qs.length}`);
    for (const q of qs) {
        const pc = Number(q.clue.match(/\$(\d+)\\%\$/)[1]);
        const known = q.diagram.rows.filter((r) => r[1] !== '?').reduce((a, r) => a + Number(r[1]), 0);
        const miss = Number(q.answer);
        assert.equal(miss * 100, (known + miss) * pc, q.clue);
        assert.doesNotMatch(q.clue, /total number of responses/i, q.clue);
    }
});
