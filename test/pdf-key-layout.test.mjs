// =============================================================
// test/pdf-key-layout.test.mjs — answer key and mean notation in the PDF.
//
//  - x̄ (\overline{x}) is drawn as a letter with a rule over it, not as the text "x-bar".
//  - The answer key prints every worked solution in full: no two-line cap, no ellipsis.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { drawSup, measureSup } from '../pdf/pdfHelpers.js';
import { runExport, FIXTURE_KEYS } from './_pdfHarness.mjs';

test('mean notation: x̄ is one barred letter, drawn with a rule (no "x-bar" text)', () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const texts = [];
    const lines = [];
    const origText = doc.text.bind(doc);
    const origLine = doc.line.bind(doc);
    doc.text = (t, ...rest) => { texts.push(String(t)); return origText(t, ...rest); };
    doc.line = (...args) => { lines.push(args); return origLine(...args); };
    drawSup(doc, 'x̄ = sum ÷ n', 20, 30, 9);
    assert.ok(!texts.join('').includes('-bar'), `texts: ${JSON.stringify(texts)}`);
    assert.equal(texts[0], 'x', 'the letter is drawn on its own');
    assert.ok(lines.length >= 1, 'a rule is drawn over the letter');
    const [x1, y1, x2, y2] = lines[0];
    assert.equal(y1, y2, 'the rule is horizontal');
    assert.ok(y1 < 30 && y1 > 30 - 9 * 0.3528, 'the rule sits just above the capital height');
    assert.ok(x1 >= 20 && x2 <= 20 + doc.getTextWidth('x') + 0.5, 'the rule spans the letter only');
    // Width used for layout matches what is drawn.
    assert.ok(Math.abs(measureSup(doc, 'x̄ = sum ÷ n', 9) - doc.getTextWidth('x = sum ÷ n')) < 0.6);
});

test('answer key: worked solutions are printed in full (no ellipsis, no two-line cap)', () => {
    const fixture = FIXTURE_KEYS[0];
    const out = runExport({ fixture, count: 10, settings: { keyShowWorked: true }, outcomesHeader: false });
    const keyText = out.pages.map(p => p.text.join(' ')).find(t => /ANSWER KEY/.test(t)) || '';
    assert.ok(keyText.length > 0, 'the key page was drawn');
    assert.ok(!keyText.includes('…'), 'no ellipsis cuts a clue or worked solution short');
});

test('answer key: a comma keeps two equations apart on one line', () => {
    const q = { id: 'pair', topic: 'Algebra', difficulty: 'Easy', clue: 'Solve simultaneously:\n$x + y = 7$\n$x - y = 1$', answer: 'x=4,y=3', answerDisplay: '$x = 4,\\ y = 3$', worked: 'Add the two equations: $2x = 8$, so $x = 4$ and $y = 3$', notes: '' };
    const out = runExport({ fixture: 'core', topics: ['Algebra'], stage: 'Stage 5', sets: { easy: [q], medium: [], hard: [] } });
    const keyText = out.pages.map(p => p.text.join(' ')).find(t => /ANSWER KEY/.test(t)).replace(/\s+/g, ' ');
    assert.match(keyText, /x \+ y = 7, x - y = 1/);
});

test('answer key: a formula on its own line ends its sentence before the next one', () => {
    const q = { id: 'stop', topic: 'Algebra', difficulty: 'Easy', clue: 'A series has\n$r = 3$\nFind its ratio.', answer: '3', answerDisplay: '$3$', worked: 'The ratio is $r = 3$', notes: '' };
    const out = runExport({ fixture: 'core', topics: ['Algebra'], stage: 'Stage 5', sets: { easy: [q], medium: [], hard: [] } });
    const keyText = out.pages.map(p => p.text.join(' ')).find(t => /ANSWER KEY/.test(t)).replace(/\s+/g, ' ');
    assert.match(keyText, /r = 3\. Find its ratio/);
});
