// What every question of a Stage 6 course must keep to, whatever its topic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { getTopicsForStage, getReviewTopics, getQuestionOutcomeCodes } from '../core/outcomes.js';
import { focusAreaForTopic } from '../core/focusAreas.js';
import { COURSES } from '../core/senior.js';
import { diagramProblems } from '../renderers/diagramCheck.js';
import { markedSegments, ticksOf } from '../core/marks.js';
import { plainText } from '../core/semanticMarkup.js';
import { DIFFS } from './_helpers.mjs';
import { numbersIn, workedProblems } from './_worked.mjs';
import { answerProblems, chainProblems } from './_tex.mjs';

const ODD = /undefined|NaN|Infinity|\[object|\$\$| {2}|\$1\$ (?:hours|days|months|tablets|people|drinks|weeks)\b/;
const make = (topic, op, difficulty) => Array.from({ length: 10 }, (_, i) => generateMathsQuestions({
    subTopics: [topic], subOpsFilter: { [topic]: [op] }, difficulty, count: 20, seed: 900 + i, stage: 'Stage 6',
})).flat();
/** A course's topics, without those it only reviews. */
export const ownTopics = (id) => { const review = getReviewTopics('Stage 6', id); return getTopicsForStage('Stage 6', id).filter(t => !review.includes(t)); };
const isChoice = (line) => /^\([A-D]\)/.test(line);

/** What is wrong with one question, as assertions. `algebra` also works each answer out again from the clue. */
function checkQuestion(q, at, algebra) {
    for (const text of [plainText(q.clue), q.answerDisplay, q.worked]) assert.ok(!ODD.test(text), at);
    assert.deepEqual(workedProblems(q.worked), [], at);
    assert.deepEqual(q.diagram ? diagramProblems(q.diagram) : [], [], at);
    assert.deepEqual(q.answerDiagram ? diagramProblems(q.answerDiagram) : [], [], at);
    assert.ok(q.clue.length <= (q.partMarks ? 500 : isChoice(q.answerDisplay) ? 460 : 420), `${q.clue.length} characters: ${at}`);
    if (q.partMarks) {
        assert.equal(q.partMarks.reduce((a, b) => a + b, 0), q.marks, at);
        assert.equal(q.guide.length, q.marks, `one line of the guide for each mark: ${at}`);
        assert.equal(markedSegments(q).reduce((t, s) => t + ticksOf(s.text), 0), q.marks, `one tick for each mark: ${at}`);
    }
    const judged = algebra ? answerProblems(q) : { bad: [], judged: false };
    assert.deepEqual(judged.bad, [], at);
    if (algebra) assert.deepEqual(chainProblems(q.worked), [], at);
    if (isChoice(q.answerDisplay)) {
        const options = q.clue.split('\n').filter(isChoice).map(line => line.slice(4));
        assert.equal(new Set(options).size, 4, `four different options: ${at}`);
        return;
    }
    if (judged.judged || /:|\bh\b/.test(q.answerDisplay)) return;   // worked out again above, or a clock time written another way in the working
    const known = new Set([...numbersIn(q.worked), ...numbersIn(q.clue)]);
    for (const v of numbersIn(q.answerDisplay)) assert.ok(known.has(v), `${v} is not in the working: ${at}`);
}

/** One test for each sub-topic of these courses, and one that their topics belong to no other course. */
export function checkCourses(ids, { algebra = false } = {}) {
    for (const topic of ids.flatMap(ownTopics)) {
        const row = focusAreaForTopic('Stage 6', topic);
        for (const [i, op] of SUB_OPS[topic].entries()) {
            test(`${topic}: ${op.label}, working that adds up and answers that follow from it`, () => {
                for (const d of DIFFS) {
                    for (const q of make(topic, op.key, d)) {
                        const at = `${d}: ${q.clue}\n  ${q.answerDisplay}\n  ${q.worked}`;
                        assert.deepEqual(getQuestionOutcomeCodes(q, 'Stage 6'), [row.subtopics[i].code], at);
                        checkQuestion(q, at, algebra);
                    }
                }
            });
        }
    }

    test(`the topics of ${ids.join(', ')} are their own`, () => {
        for (const mine of ids) {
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
}
