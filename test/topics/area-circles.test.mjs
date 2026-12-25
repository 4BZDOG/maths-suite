// Area → "Area of circles" must only ask for areas at every difficulty, while
// Geometry → "Circles" keeps its circumference and arc-length questions.
// (The Area topic runs the Geometry engine with areaOnly.) A circumference may be given.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const collect = (topic, difficulty) => {
    const out = [];
    for (let seed = 1; seed <= 60; seed++) {
        out.push(...generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: ['circles'] }, difficulty, count: 10, seed }));
    }
    return out;
};

for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    test(`Area / circles (${difficulty}): every question asks for an area`, () => {
        const qs = collect('Area', difficulty);
        assert.ok(qs.length >= 100, `only ${qs.length} questions`);
        for (const q of qs) {
            assert.ok(!/arc length|revolution/i.test(q.clue), `not an area question: ${q.clue}`);
            assert.ok(/²/.test(q.clue + q.answerDisplay) || /^\$\d/.test(q.answerDisplay), `not an area question: ${q.clue}`);
            if (q.diagram) assert.notEqual(q.diagram.missing, 'circumference', q.clue);
            if (q.diagram) assert.notEqual(q.diagram.missing, 'arc', q.clue);
        }
    });
}

test('Geometry / circles (Hard) still includes circumference and arc-length questions', () => {
    const clues = collect('Geometry', 'Hard').map(q => q.clue);
    assert.ok(clues.some(c => /circumference/i.test(c)), 'no circumference question');
    assert.ok(clues.some(c => /arc length/i.test(c)), 'no arc-length question');
});
