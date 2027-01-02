// Written marking criteria and the "Programmatically checked" note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criteriaOfMarks, guideLines, shortCriteria } from '../core/marks.js';
import { checkedNote } from '../core/checked.js';

const three = { marks: 3, worked: 'First: $2 \\times 3 = 6$. Second: $4 \\times 5 = 20$. $6 + 20 = 26$' };

test('a question worth 3 gets one level per mark, highest first', () => {
    const lines = criteriaOfMarks(three);
    assert.equal(lines.length, 3);
    assert.match(lines[0], /^3 marks: correct solution/);
    assert.match(lines[1], /^2 marks: gets as far as: .*20/);
    assert.match(lines[2], /^1 mark: gets as far as: .*6/);
});

test('questions under 3 marks and those with their own guide get no written criteria', () => {
    assert.deepEqual(criteriaOfMarks({ ...three, marks: 2 }), []);
    assert.equal(shortCriteria({ ...three, marks: 2 }).length, 2);
    const own = { ...three, guide: ['a', 'b', 'c'] };
    assert.deepEqual(criteriaOfMarks(own), []);
    assert.deepEqual(guideLines(own).map(l => l.tick), [true, true, true]);
});

test('the checked note names the sheet and is left off AI drafts', () => {
    assert.match(checkedNote([three], '1A2B3C4D'), /^Programmatically checked · Sheet ID 1A2B3C4D\./);
    assert.doesNotMatch(checkedNote([three]), /Sheet ID|NESA/);
    assert.equal(checkedNote([{ ...three, source: 'ai' }], 'X'), '');
});
