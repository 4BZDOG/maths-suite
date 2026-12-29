// Mathematics Standard, Years 11 and 12: what every one of its topics must keep to, whatever the question.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../../generators/mathsQuestionGen.js';
import { getTopicsForStage, getReviewTopics, getQuestionOutcomeCodes } from '../../core/outcomes.js';
import { focusAreaForTopic } from '../../core/focusAreas.js';
import { COURSES } from '../../core/senior.js';
import { diagramProblems } from '../../renderers/diagramCheck.js';
import { plainText } from '../../core/semanticMarkup.js';
import { DIFFS } from '../_helpers.mjs';
import { numbersIn, workedProblems } from '../_worked.mjs';

const ODD = /undefined|NaN|Infinity|\[object|\$\$| {2}|\$1\$ (?:hours|days|months|tablets|people|drinks|weeks)\b/;
const make = (topic, op, difficulty) => Array.from({ length: 10 }, (_, i) => generateMathsQuestions({
    subTopics: [topic], subOpsFilter: { [topic]: [op] }, difficulty, count: 20, seed: 900 + i, stage: 'Stage 6',
})).flat();
const COURSE_IDS = ['std-11', 'std1-12', 'std2-12'];
const ownTopics = (id) => { const review = getReviewTopics('Stage 6', id); return getTopicsForStage('Stage 6', id).filter(t => !review.includes(t)); };
const isChoice = (line) => /^\([A-D]\)/.test(line);

for (const topic of COURSE_IDS.flatMap(ownTopics)) {
    const codes = focusAreaForTopic('Stage 6', topic).codes;
    for (const op of SUB_OPS[topic]) {
        test(`${topic}: ${op.label}, working that adds up and answers that follow from it`, () => {
            for (const d of DIFFS) {
                for (const q of make(topic, op.key, d)) {
                    const at = `${d}: ${q.clue}\n  ${q.answerDisplay}\n  ${q.worked}`;
                    assert.deepEqual(getQuestionOutcomeCodes(q, 'Stage 6'), codes, at);
                    for (const text of [plainText(q.clue), q.answerDisplay, q.worked]) assert.ok(!ODD.test(text), at);
                    assert.deepEqual(workedProblems(q.worked), [], at);
                    assert.deepEqual(q.diagram ? diagramProblems(q.diagram) : [], [], at);
                    assert.ok(q.clue.length <= 420, `${q.clue.length} characters: ${at}`);
                    if (isChoice(q.answerDisplay)) {
                        const options = q.clue.split('\n').filter(isChoice).map(line => line.slice(4));
                        assert.equal(new Set(options).size, 4, `four different options: ${at}`);
                        continue;
                    }
                    if (/:|\bh\b/.test(q.answerDisplay)) continue;   // a clock time or a duration, written another way in the working
                    const known = new Set([...numbersIn(q.worked), ...numbersIn(q.clue)]);
                    for (const v of numbersIn(q.answerDisplay)) assert.ok(known.has(v), `${v} is not in the working: ${at}`);
                }
            }
        });
    }
}

test('the topics of a Standard course are its own', () => {
    for (const mine of COURSE_IDS) {
        const own = ownTopics(mine);
        assert.ok(own.length > 0, mine);
        for (const { id } of COURSES) {
            if (id !== mine) assert.deepEqual(ownTopics(id).filter(t => own.includes(t)), [], `${mine} in ${id}`);
        }
        for (const stage of ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5']) {
            assert.deepEqual(getTopicsForStage(stage).filter(t => own.includes(t)), [], stage);
        }
    }
});
