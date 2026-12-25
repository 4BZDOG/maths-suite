// =============================================================
// test/answer-units.test.mjs — answers and diagrams carry the right unit.
//
// From the Stage 4 worksheet review (three topics an export, five variations):
//   - a "which side" question answers with the side, not the bare word "hypotenuse"
//   - an area answer is in square units ("15.4 m²", never "15.4 m")
//   - a value read from data labelled with its unit ("times (s)") carries that unit
//   - a decimal word problem in kg, L, s or km/h carries its unit
//   - a diagram labels its lengths with the clue's unit ("l = 7 cm", not "l = 7")
// Every Stage 4 sub-topic is sampled at each difficulty, so a new template that
// slips is caught wherever it lands.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../generators/subOps.js';
import { settleAnswerUnit, settleDiagramUnit } from '../generators/engine/postprocess.js';

const plain = s => String(s ?? '').replace(/\$/g, '').trim();

let SAMPLE = null;
function stage4Sample() {
    if (SAMPLE) return SAMPLE;
    SAMPLE = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            if (!isSubOpAllowed(op, 'Stage 4', false, true)) continue;
            for (const difficulty of ['Easy', 'Medium', 'Hard']) {
                for (const seed of [1, 2, 3]) {
                    const qs = generateMathsQuestions({ subTopics: [topic], subOpsFilter: { [topic]: [op.key] },
                        difficulty, count: 12, seed, stage: 'Stage 4', includePath: false });
                    for (const q of qs) SAMPLE.push({ topic, op: op.key, difficulty, seed, q });
                }
            }
        }
    }
    return SAMPLE;
}
const where = ({ topic, op, difficulty, seed, q }) => `${topic} / ${op} / ${difficulty} / seed ${seed}: ${q.clue}`;

test('a "which side" question answers with the side, not a bare word', () => {
    const bad = stage4Sample().filter(({ q }) => /which side/i.test(q.clue)
        && !/\d|[A-Z]{2}/.test(String(q.answerDisplay ?? q.answer)));
    assert.deepEqual(bad.map(where), []);
});

test('Pythagoras\' theorem is written with spaces around + and =', () => {
    const eq = stage4Sample().filter(({ q }) => /State Pythagoras|Write Pythagoras|equation of Pythagoras/.test(q.clue));
    assert.ok(eq.length > 0);
    for (const s of eq) assert.equal(s.q.answerDisplay, '$a^2 + b^2 = c^2$', where(s));
});

test('an area answer is in square units', () => {
    // Questions that give an area and ask for a length are fine in linear units.
    const asksLength = /(length|width|side|radius|height|base|diameter|diagonal|perimeter|dimensions?|how far|how long)\b/i;
    const bad = stage4Sample().filter(({ q }) => {
        const ad = plain(q.answerDisplay ?? q.answer);
        if (!/\barea\b/i.test(q.clue) || !/\d\s*(cm|mm|m|km)$/.test(ad)) return false;
        return !asksLength.test(q.clue);
    });
    assert.deepEqual(bad.map(where), []);
});

test('a value read from data labelled with a unit carries that unit', () => {
    const bad = stage4Sample().filter(({ q }) => /\s\((s|mm|cm|m|kg|L|km\/h)\)/.test(q.clue)
        && !/how many/i.test(q.clue)
        && /^-?\d+(\.\d+)?$/.test(plain(q.answerDisplay ?? q.answer)));
    assert.deepEqual(bad.map(where), []);
    assert.equal(settleAnswerUnit('The times (s) are $31, 35, 40$. Find the median.', '35'), '35 s');
    assert.equal(settleAnswerUnit('The rainfall readings (mm) are $3, 4$. Find the range.', '1'), '1 mm');
    // "(s)" after a word is a plural, not seconds.
    assert.equal(settleAnswerUnit('Find the value(s) of $k$.', '3'), '3');
    // A count read from the data stays a count.
    assert.equal(settleAnswerUnit('The times (s) are $31, 35, 40$. How many are over 32?', '2'), '2');
});

test('decimal word problems carry their unit', () => {
    const bad = stage4Sample().filter(({ topic, q }) => topic === 'Decimals'
        && /\$\d[\d.]*\$ (kg|L|s|m|km)\b/.test(q.clue)
        && !/\\\$|how many/i.test(q.clue)
        && /^-?\d+(\.\d+)?$/.test(plain(q.answerDisplay ?? q.answer)));
    assert.deepEqual(bad.map(where), []);
});

test('a diagram labels its lengths with the clue\'s unit', () => {
    const LENGTH_DIAGRAMS = ['rectangle', 'right-triangle', 'triangle-area', 'circle', 'parallelogram', 'trapezium'];
    const bad = stage4Sample().filter(({ q }) => q.diagram && LENGTH_DIAGRAMS.includes(q.diagram.type)
        && !q.diagram.unit && !/\d (cm|mm|m|km)$/.test(String(q.diagram.base))   // mixed units: each label has its own
        && /\$\d[\d.]*\$ (cm|mm|m|km)\b/.test(q.clue));
    assert.deepEqual(bad.map(where), []);
    // One length unit (cm² counts as cm) sets it; two, or a unit already given, leave it.
    assert.equal(settleDiagramUnit({ type: 'rectangle' }, 'A rectangle is 7 cm by 3 cm. Find its area in cm².').unit, 'cm');
    assert.equal(settleDiagramUnit({ type: 'rectangle' }, 'A rectangle is 7 m by 30 cm.').unit, undefined);
    assert.equal(settleDiagramUnit({ type: 'circle', unit: 'mm' }, 'A circle of radius 3 cm.').unit, 'mm');
    assert.equal(settleDiagramUnit({ type: 'scatter' }, 'Heights in cm.').unit, undefined);
});

test('"data range" is a statistics term: a function has a range', () => {
    const bad = [];
    for (const difficulty of ['Easy', 'Medium', 'Hard']) for (const seed of [1, 2, 3, 4, 5, 6]) {
        const qs = generateMathsQuestions({ subTopics: ['Non-linear Relationships'], difficulty, count: 20, seed,
            stage: 'Stage 5', includePath: true });
        for (const q of qs) if (/data range/.test(q.clue)) bad.push(q.clue);
    }
    assert.deepEqual(bad, []);
});

test('a money answer shows its dollar sign', () => {
    const bad = [];
    for (const difficulty of ['Easy', 'Medium', 'Hard']) for (const seed of [1, 2, 3, 4, 5, 6]) {
        const qs = generateMathsQuestions({ subTopics: ['Financial Maths'], subOpsFilter: { 'Financial Maths': ['simple-vs-compound'] },
            difficulty, count: 12, seed, stage: 'Stage 5', includePath: true });
        for (const q of qs) {
            const d = String(q.answerDisplay ?? q.answer);
            // Every amount in the key is written with $: "SI = $160.00", "$6.61".
            const amounts = d.replace(/\d+\\%|\d+\s*(years?|%)/g, '').match(/(?:\\\$|^\$(?!\\))?\d+\.\d\d/g) || [];
            for (const a of amounts) if (!/\$/.test(a)) bad.push(`${q.clue} => ${d}`);
        }
    }
    assert.deepEqual(bad, []);
});
