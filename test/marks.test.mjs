// test/marks.test.mjs — what a Stage 6 question is worth (core/marks.js): on the question, in the
// room it is given, and in every total of the preview and the PDF. Other stages keep one each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TICK, TICK_KEY, markedSegments, ticksOf, withoutTicks, marksFor, marksOf, marksText, totalMarks, workingLines } from '../core/marks.js';
import { getTopicsForStage, getReviewTopics } from '../core/outcomes.js';
import { renderProblemSet } from '../renderers/problemSet.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { workedSegments } from '../core/worked.js';
import { runExport } from './_pdfHarness.mjs';
import { long } from '../generators/shared/long.js';
import { ownTopics } from './_senior.mjs';

const COURSES = ['std-11', 'adv-11', 'ext1-11', 'std1-12', 'std2-12', 'adv-12', 'ext1-12', 'ext2-12'];
const own = c => { const old = new Set(getReviewTopics('Stage 6', c)); return getTopicsForStage('Stage 6', c).filter(t => !old.has(t)); };

test('marks follow the working: one for a fact or a choice, more for more steps', () => {
    const q = (worked, clue = 'Find $x$.') => ({ clue, worked });
    assert.equal(marksFor(q('$x = 3$'), 'Easy'), 1);
    assert.equal(marksFor(q('Divide.\n$x = 6 \\div 2 = 3$'), 'Easy'), 2);
    assert.equal(marksFor(q('$a = 1$\n$b = 2$\n$c = 3$'), 'Hard'), 3);
    assert.equal(marksFor(q('$a = 1$\n$b = 2$\n$c = 3$\n$d = 4$'), 'Hard'), 4);
    assert.equal(marksFor(q('$a = 1$\n$b = 2$\n$c = 3$', 'Which?\n(A) 1\n(B) 2\n(C) 3\n(D) 4'), 'Hard'), 1);
    assert.equal(marksFor({ ...q('$a = 1$'), marks: 5 }, 'Hard'), 5, 'a kind can say so itself');
});

test('an unmarked question counts as one and keeps its lines', () => {
    assert.deepEqual(['Easy', 'Medium', 'Hard'].map(difficulty => workingLines({ difficulty })), [1, 2, 3]);
    assert.equal(workingLines({ difficulty: 'Hard', marks: 4, noWorking: true }), 0);
    assert.equal(marksOf({}), 1);
    assert.equal(marksText({}), '');
    assert.equal(marksText({ marks: 1 }) + marksText({ marks: 3 }), '1 mark3 marks');
    const lines = [1, 2, 3, 4, 5].map(marks => workingLines({ marks }));
    assert.ok(lines.every((n, i) => n > (lines[i - 1] ?? 0)), 'each mark brings room');
});

test('every Stage 6 question carries marks; no other stage does', () => {
    for (const course of COURSES) for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        const qs = generateMathsQuestions({ subtopics: own(course), difficulty, count: 30, seed: 11, stage: 'Stage 6' });
        assert.ok(qs.length > 20 && qs.every(q => Number.isInteger(q.marks) && q.marks >= 1 && q.marks <= 5), `${course} ${difficulty}`);
        const mean = totalMarks(qs) / qs.length;
        assert.ok(difficulty === 'Easy' ? mean < 1.6 : difficulty === 'Hard' ? mean > 2.2 : mean > 1.3 && mean < 2.8, `${course} ${difficulty}: ${mean}`);
    }
    for (const stage of ['Stage 4', 'Stage 5']) assert.ok(generateMathsQuestions({ subtopics: ['Integers', 'Algebra'], difficulty: 'Hard', count: 8, seed: 3, stage, subOpsFilter: null }).every(q => !('marks' in q)));
});

test('the PDF prints each question\'s marks, and every total adds them', () => {
    for (const course of ['std1-12', 'ext2-12']) {
        const res = runExport({ generate: true, stage: 'Stage 6', course, seed: 4, topics: own(course), subOps: {}, opts: { easy: true, medium: true, hard: true, key: true } });
        const key = res.pages.at(-1);
        let all = 0;
        ['easy', 'medium', 'hard'].forEach((band, i) => {
            const page = res.pages[i], qs = res.copies[0][band].slice(0, page.q), out = totalMarks(qs);
            assert.deepEqual(page.text.filter(t => /^\d marks?$/.test(t)).sort(), qs.map(marksText).sort(), `${course} ${band}`);
            assert.ok(page.text.includes(`/ ${out}  =`), `${course} ${band}: out of ${out}`);
            assert.ok(key.text.includes(`/ ${out}`), `${course} ${band}: the key's column`);
            all += out;
        });
        assert.ok(key.text.includes(`/ ${all}  =`), `${course}: the key's total`);
    }
});

test('the preview shows the marks, the same lines and the same total', () => {
    const box = { innerHTML: '', querySelectorAll: () => [] };
    const qs = [{ clue: 'A', difficulty: 'Hard', marks: 4 }, { clue: 'B', difficulty: 'Hard', marks: 1 }];
    renderProblemSet(box, qs, {}, 'Hard');
    assert.equal((box.innerHTML.match(/class="problem-working-line"/g) || []).length, workingLines(qs[0]) + workingLines(qs[1]));
    assert.match(box.innerHTML, /problem-marks">4 marks</);
    assert.match(box.innerHTML, /\/ <strong>5<\/strong>/);
});

test('the worked answers tick one line for each mark, and the student sheet ticks none', () => {
    const q = (worked, marks) => ({ worked, marks });
    const earned = (x) => markedSegments(x).map(s => ticksOf(s.text));
    assert.deepEqual(earned(q('$a = 1$\n$b = 2$\n$c = 3$', 3)), [1, 1, 1]);
    assert.deepEqual(earned(q('Set it up\n$a = 1$\n$b = 2$\n$c = 3$', 3)), [0, 1, 1, 1], 'a step in words goes without first');
    assert.deepEqual(earned(q('$x = 1$', 1)), [0], 'nothing to tell apart in one mark');
    assert.deepEqual(earned({ worked: '$a = 1$\n$b = 2$' }), [0, 0], 'no marks, no ticks');
    for (const course of COURSES) for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        for (const x of generateMathsQuestions({ subtopics: own(course), difficulty, count: 30, seed: 5, stage: 'Stage 6' })) {
            if (x.marks < 2) continue;
            const at = earned(x);
            assert.equal(at.reduce((a, b) => a + b, 0), x.marks, `${x.marks} marks: ${x.worked}`);
            assert.ok(at.at(-1) >= 1, 'the last line finishes the question');
            assert.ok(!x.guide || x.guide.length === x.marks, `a guide has one line per mark: ${x.clue}`);
            assert.equal(withoutTicks(markedSegments(x).map(s => s.text).join('|')), workedSegments(x.worked).map(s => s.text).join('|'), 'the words are untouched');
        }
    }
    const res = runExport({ generate: true, stage: 'Stage 6', course: 'adv-12', seed: 4, topics: own('adv-12'), subOps: {}, opts: { easy: true, medium: true, hard: true, key: true, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'key', 'worked'] });
    res.pages.forEach((p, i) => assert.ok(!p.text.some(t => t.includes(TICK)), `page ${i + 1} prints no stray character`));
    assert.equal(res.pages.filter(p => p.text.includes(TICK_KEY)).length, 3, 'the key to the ticks is on the worked pages only');
});

test('each part of a long question earns its own marks', () => {
    const q = long('A stem.', [['Find $x$.', '$x = 2$', ['$2x = 4$', '$x = 2$'], ['Starts', 'Finishes']], ['Show it.', null, ['It is even'], ['Shows it']]]);
    assert.equal(q.marks, 3);
    assert.match(q.clue, /\n\(a\) Find \$x\$\. \(2\u00a0marks\)\n\(b\) Show it\. \(1\u00a0mark\)$/);
    assert.deepEqual(markedSegments(q).map(s => ticksOf(s.text)), [1, 1, 1]);
    assert.deepEqual(q.guide, ['(a) Starts', '(a) Finishes', '(b) Shows it']);
});

test('a Hard sheet for a Year 12 topic has a long question among its first two', () => {
    for (const course of ['std1-12', 'std2-12', 'adv-12', 'ext1-12', 'ext2-12']) {
        const subTopics = ownTopics(course);
        for (const seed of [1, 2, 3]) {
            const list = generateMathsQuestions({ subTopics, difficulty: 'Hard', count: 20, seed, stage: 'Stage 6' });
            assert.ok(list.slice(0, 2).some(q => q.partMarks && q.marks >= 3), `${course}, seed ${seed}`);
        }
    }
});
