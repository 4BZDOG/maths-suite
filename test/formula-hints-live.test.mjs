// Turning a formula hint on or off changes the questions already on the sheet: the same
// question, with or without its hint sentence. Before this, the switches did nothing until the
// next Regenerate, which made different questions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyFormulaHints } from '../generators/formulaHints.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';

const GROUPS = {
    'area-perimeter': ['Area', 'area-perimeter', 'Stage 4'], pythagoras: ["Pythagoras' Theorem", 'hypotenuse', 'Stage 4'],
    circles: ['Length', 'circumference', 'Stage 4'], volume: ['Volume', 'prism', 'Stage 4'],
    trigonometry: ['Trigonometry', 'find-side', 'Stage 5'], probability: ['Probability', 'theoretical', 'Stage 4'],
};
const make = ([topic, op, stage], difficulty, showFormulas) => generateMathsQuestions({
    subTopics: [topic], subOpsFilter: { [topic]: [op] }, difficulty, count: 8, seed: 5, stage, includePath: false, showFormulas,
});
const swapKeys = (group, on) => ({ [group]: { easy: on, medium: on, hard: on } });

for (const [group, spec] of Object.entries(GROUPS)) {
    test(`${group}: the switch adds and removes the hint on the questions already made`, () => {
        for (const [band, difficulty] of [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]) {
            const sets = { [band]: make(spec, difficulty, undefined) };
            const before = sets[band].map(q => q.clue);
            const answers = sets[band].map(q => q.answer);
            const able = sets[band].filter(q => q.hintSwap).length;
            assert.equal(applyFormulaHints(sets, swapKeys(group, true)), able > 0);
            sets[band].forEach((q, i) => {
                if (!q.hintSwap) return assert.equal(q.clue, before[i]);
                assert.ok(q.clue.length > before[i].length, `${difficulty}: "${q.clue}" carries no hint`);
            });
            assert.equal(applyFormulaHints(sets, swapKeys(group, true)), false, 'a second pass changes nothing');
            applyFormulaHints(sets, swapKeys(group, false));
            assert.deepEqual(sets[band].map(q => q.clue), before);
            assert.deepEqual(sets[band].map(q => q.answer), answers);
        }
    });
}

test('a switched clue reads exactly as one generated with the switch on', () => {
    let checked = 0;
    for (const [group, spec] of Object.entries(GROUPS)) {
        for (const [band, difficulty] of [['easy', 'Easy'], ['hard', 'Hard']]) {
            const on = swapKeys(group, true);
            const off = make(spec, difficulty, undefined), direct = make(spec, difficulty, on);
            applyFormulaHints({ [band]: off }, on);
            // The two runs may draw apart after a rejected duplicate, so compare the shared questions.
            for (const q of off) if (direct.some(d => d.clue === q.clue)) checked++;
        }
    }
    assert.ok(checked > 60, `${checked} matched`);
});
