// =============================================================
// test/pdf-column-fill.test.mjs — a question with a tall picture leaves no hole at the foot of the left
// column. When it has to go to the top of the right column, the next question that fits the room left
// moves up in front of it (_pullFittingQuestion in pdf/pdfExport.js).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';

const short = (n) => ({ id: `s${n}`, topic: 'Integers', difficulty: 'Medium', clue: `Calculate $${10 + n} \\times 6$`, answer: String(6 * (10 + n)), worked: '', notes: '' });
const tall = { ...short(50), id: 'tall', clue: 'What percentage of the large square is shaded?', answer: '36', answerDisplay: '$36\\%$', diagram: { type: 'fraction', kind: 'grid', shaded: 36, essential: true } };
const sheet = (before) => {
    const medium = [...Array.from({ length: before }, (_, i) => short(i)), tall, ...Array.from({ length: 8 }, (_, i) => short(20 + i))];
    return { ids: () => medium.map(q => q.id), ...runExport({ fixture: 'core', sets: { easy: [], medium, hard: [] }, opts: { easy: false, medium: true, hard: false, key: false } }) };
};

test('one tall picture costs a page the same room wherever it stands in the list', () => {
    const counts = [1, 2, 3, 4, 5].map(n => sheet(n).pages[0].q);
    assert.deepEqual(counts, [7, 7, 7, 7, 7]);
});

test('a short question fills the foot of the left column, and the tall one follows it', () => {
    const { ids, total } = sheet(3);
    assert.equal(total, 1);
    assert.deepEqual(ids().slice(0, 6), ['s0', 's1', 's2', 's20', 'tall', 's21']);
});
