// Worksheet review: wording that leaves a question open (an unstated GST rate, a graph that two answers fit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

test('every GST question states the GST rate', () => {
    let seen = 0;
    for (const stage of ['Stage 4', 'Stage 5']) {
        for (const difficulty of ['Easy', 'Medium', 'Hard']) {
            for (let seed = 1; seed <= 40; seed++) {
                const qs = generateMathsQuestions({ subTopic: 'Financial Maths', difficulty, count: 10, seed,
                    stage, includePath: stage === 'Stage 5' });
                for (const q of qs.filter((x) => /GST/.test(x.clue))) {
                    seen++;
                    assert.match(q.clue, /\$\d+\\%\$ GST/, q.clue);
                }
            }
        }
    }
    assert.ok(seen > 50, `only ${seen} GST questions sampled`);
});

test('graph-choice clues say whether the data is compared or split into parts of a whole', () => {
    let seen = 0;
    for (const difficulty of ['Easy', 'Medium']) {
        for (let seed = 1; seed <= 40; seed++) {
            const qs = generateMathsQuestions({ subTopic: 'Data Classification and Visualisation',
                subOpsFilter: { 'Data Classification and Visualisation': ['graph-choice'] }, difficulty, count: 10, seed, stage: 'Stage 4' });
            for (const q of qs.filter(x => !x.diagram)) {   // a drawn graph is only named
                const key = String(q.answerDisplay);
                if (/Column graph/.test(key)) { seen++; assert.match(q.clue, /compared/, q.clue); }
                if (/Sector/.test(key)) { seen++; assert.match(q.clue, /part of|share of|split between/, q.clue); }
            }
        }
    }
    assert.ok(seen > 40, `only ${seen} column or sector questions sampled`);
});
