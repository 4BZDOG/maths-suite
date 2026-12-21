// =============================================================
// test/worked-fit.test.mjs — the worked-answers copy keeps each band on as many pages as
// the student sheet used (no page holding one leftover question), and the dotted answer
// leader stops before the inked answer.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';

// Easy questions whose working and answers are long enough that the worked copy's ink
// makes each item taller than on the student sheet.
function longWorked(n) {
    return Array.from({ length: n }, (_, i) => ({
        id: `w${i}`, topic: 'Statistics', notes: 'Statistics', difficulty: 'Easy', diagram: null, unit: null,
        clue: `The values are $${i + 2}, ${i + 4}, ${i + 9}$ and $${i + 1}$. Find the mean.`,
        answer: String(i + 4), answerDisplay: `Categorical: a postcode is a label for place ${i}.`,
        worked: `Add the values: $${i + 2} + ${i + 4} + ${i + 9} + ${i + 1} = ${4 * i + 16}$. There are $4$ values, so divide the total by four. The mean is $${4 * i + 16} \\div 4 = ${i + 4}$, which is the answer.`,
    }));
}

test('the worked copy of a one-page band stays on one page', () => {
    let compared = 0;
    for (const n of [8, 9, 10]) {
        const r = runExport({
            sets: { easy: longWorked(n), medium: [], hard: [] },
            opts: { easy: true, medium: false, hard: false, key: false, worked: true },
            pageOrder: ['easy', 'worked'],
        });
        const isWorked = (p) => p.text.some(t => /WORKED ANSWERS/.test(t));
        const studentPages = r.pages.filter(p => !isWorked(p) && p.q > 0).length;
        const workedPages = r.pages.filter(isWorked).length;
        if (studentPages !== 1) continue;   // the student band itself ran over: nothing to compare
        compared++;
        assert.equal(workedPages, 1, `${n} questions: the worked copy took ${workedPages} pages`);
        assert.equal(r.pages.filter(isWorked).reduce((a, p) => a + p.q, 0), r.pages.find(p => !isWorked(p)).q, `${n} questions: every question is on the worked page`);
    }
    assert.ok(compared >= 2, `only ${compared} one-page bands compared`);
});

test('the dotted answer leader ends before the inked answer', () => {
    const r = runExport({
        sets: { easy: longWorked(4), medium: [], hard: [] },
        opts: { easy: true, medium: false, hard: false, key: false, worked: true },
        pageOrder: ['easy', 'worked'],
    });
    const page = r.pages.find(p => p.text.some(t => /WORKED ANSWERS/.test(t)));
    const answers = page.boxes.filter(b => /place \d\./.test(b.s));
    assert.ok(answers.length > 0, 'the inked answers are drawn');
    const dotted = page.lines.filter(l => l.dash.length > 0 && Math.abs(l.y1 - l.y2) < 0.01);
    for (const a of answers) {
        const base = a.y + a.h;    // roughly the text's foot
        const under = dotted.filter(l => l.y1 > a.y && l.y1 - base < 3 && Math.min(l.x1, l.x2) < a.x + a.w && Math.max(l.x1, l.x2) > a.x + 0.5);
        assert.equal(under.length, 0, `dots run under "${a.s}"`);
    }
});
