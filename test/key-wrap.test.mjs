// =============================================================
// test/key-wrap.test.mjs — answer-key lines never split a number or a bracket.
//
// jsPDF's splitTextToSize cuts a word wider than the line by character, so
// "-14.6" printed as "-1" / "4.6" in a narrow key column, and it breaks
// "(4 ± 2√19)/6" inside the brackets. wrapMathsLines breaks only outside brackets,
// except inside a bracketed reason in words that is wider than the line.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { wrapMathsLines } from '../pdf/pdfExport.js';

const doc = new jsPDF({ unit: 'mm', format: 'a4' });
doc.setFont('helvetica', 'bold');
doc.setFontSize(8);

const balanced = (s) => {
    let d = 0;
    for (const ch of s) { if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; if (d < 0) return false; }
    return d === 0;
};

test('a signed decimal is never split, even in a column narrower than it', () => {
    assert.deepEqual(doc.splitTextToSize('-14.6', 4), ['-1', '4.6'], 'jsPDF cuts it: the bug being fixed');
    assert.deepEqual(wrapMathsLines(doc, '-14.6', 4), ['-14.6']);
    assert.deepEqual(wrapMathsLines(doc, '−14.6', 4), ['−14.6']);
});

test('a bracketed surd stays whole when it fits', () => {
    assert.deepEqual(wrapMathsLines(doc, '(4 ± 2√19)/6', 30), ['(4 ± 2√19)/6']);
});

test('a bracketed surd is never broken inside its brackets', () => {
    const lines = wrapMathsLines(doc, 'x = (4 ± 2√19)/6 or x = (4 ∓ 2√19)/6', 14);
    assert.ok(lines.length > 1, 'the long answer does wrap');
    for (const line of lines) assert.ok(balanced(line), `unbalanced line: ${line}`);
    assert.equal(lines.join(' '), 'x = (4 ± 2√19)/6 or x = (4 ∓ 2√19)/6');
});

test('lines are packed greedily and keep every word', () => {
    const lines = wrapMathsLines(doc, 'x = -14.6 or x = 3 or x = 7', 12);
    assert.equal(lines.join(' '), 'x = -14.6 or x = 3 or x = 7');
    for (const line of lines) assert.ok(doc.getTextWidth(line) <= 12 || !line.includes(' '));
});

test('a bracketed reason in words wraps when it is wider than the line', () => {
    const text = '105° (opposite angles of a cyclic quad sum to 180°)';
    const lines = wrapMathsLines(doc, text, 50);
    assert.equal(lines.join(' '), text);
    for (const line of lines) assert.ok(doc.getTextWidth(line) <= 50, `too wide: ${line}`);
});
