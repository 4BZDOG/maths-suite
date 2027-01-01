// =============================================================
// test/worked.test.mjs — the worked-answers copy (free on every plan).
//
// core/worked.js splits a question's worked solution into the steps a teacher
// writes on the working lines; the PDF export draws them, in ink, on a copy of
// each question page. These tests check the splitting, and that the PDF copy
// mirrors the student pages question for question, keeps its ink inside the
// columns, and is left out for the free plan.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { workedSegments, packWorkedRows, workedRowsForLines, workedAnswerText, WORKED_INK } from '../core/worked.js';
import { renderProblemSet } from '../renderers/problemSet.js';
import { FEATURE, FEATURE_META } from '../payments/config.js';
import { runExport } from './_pdfHarness.mjs';

const texts = (segs) => segs.map(s => s.text);

// ── Splitting ────────────────────────────────────────────────────────────────

test('worked segments: ", so" is a soft break and keeps its word', () => {
    const segs = workedSegments('$2n = 10 - 4 = 6$, so $n = 3$');
    assert.deepEqual(texts(segs), ['$2n = 10 - 4$', '$2n = 6$', 'so $n = 3$']);
    assert.deepEqual(segs.map(s => s.hard), [true, false, false]);
});

test('worked segments: a chain is written down the page, one "=" a line', () => {
    // A pronumeral on the left is written again; plain arithmetic gets a leading "=".
    assert.deepEqual(texts(workedSegments('$x + 6 = 39 \\div 3 = 13$')), ['$x + 6 = 39 \\div 3$', '$x + 6 = 13$']);
    assert.deepEqual(texts(workedSegments('$3 \\times 6 - 9 = 18 - 9 = 9$')), ['$3 \\times 6 - 9 = 18 - 9$', '$= 9$']);
    assert.deepEqual(texts(workedSegments('$A = \\pi r^2 \\approx 28.27$ cm²')), ['$A = \\pi r^2$', '$A \\approx 28.27$ cm²']);
    // Statements in one span, and side-by-side statements, each get a line.
    assert.deepEqual(texts(workedSegments('$Q_1 = 15, Q_3 = 35$')), ['$Q_1 = 15,$', '$Q_3 = 35$']);
    assert.deepEqual(texts(workedSegments('$\\sin\\theta = 0.8 \\Rightarrow \\theta = 53.1°$')), ['$\\sin\\theta = 0.8$', '$\\theta = 53.1°$']);
    assert.deepEqual(texts(workedSegments('$4t + 24 = 2t + 34$, $2t = 10$')), ['$4t + 24 = 2t + 34$,', '$2t = 10$']);
    // A list stays on its line; brackets and fractions are never cut.
    assert.deepEqual(texts(workedSegments('$-20$, $(-1)^2 = 1$, $3$')), ['$-20$, $(-1)^2 = 1$, $3$']);
    assert.equal(workedSegments('$\\frac{a = b}{c} = 2$').length, 1);
});

test('worked segments: a step joins back as it was written', () => {
    const segs = workedSegments('$x + 6 = 39 \\div 3 = 13$');
    assert.equal(segs[1].join, '$= 13$');
    assert.deepEqual(workedRowsForLines(segs, 1), ['$x + 6 = 39 \\div 3$ $= 13$']);
});

test('worked segments: sentences start new lines and lose the full stop after maths', () => {
    const segs = workedSegments('$7x + 15 = 113$. $7x = 113 - 15 = 98$. $x = 98 \\div 7 = 14$');
    assert.deepEqual(texts(segs), ['$7x + 15 = 113$', '$7x = 113 - 15$', '$7x = 98$', '$x = 98 \\div 7$', '$x = 14$']);
    assert.deepEqual(segs.map(s => s.hard), [true, true, false, true, false]);
});

test('worked segments: a long label ends at its colon, and a short one stays with its maths', () => {
    const segs = workedSegments('Lowest common denominator = $35$: $\\frac{15}{35} - \\frac{14}{35} = \\frac{1}{35}$');
    assert.deepEqual(texts(segs), ['Lowest common denominator = $35$:', '$\\frac{15}{35} - \\frac{14}{35} = \\frac{1}{35}$']);
    assert.equal(workedSegments('Month $1$: $400 \\times 1.01 = 404$').length, 1);
});

test('worked segments: never split inside maths or brackets', () => {
    const segs = workedSegments('$a, so b. C; d: e$ (x, so y. Z)');
    assert.equal(segs.length, 1);
    const prose = workedSegments('Hours of study is changed, so it goes on the horizontal axis.');
    assert.deepEqual(texts(prose), ['Hours of study is changed', 'so it goes on the horizontal axis']);
});

test('worked segments: an escaped dollar is not a maths delimiter', () => {
    const segs = workedSegments('Cost is \\$40, so the change is \\$10');
    assert.deepEqual(texts(segs), ['Cost is \\$40', 'so the change is \\$10']);
});

test('worked segments: empty or missing working gives no segments', () => {
    assert.deepEqual(workedSegments(null), []);
    assert.deepEqual(workedSegments('   '), []);
});

// ── Packing onto lines ───────────────────────────────────────────────────────

const len = (t) => t.length;
const chop = (t, w) => t.match(new RegExp(`.{1,${w}}`, 'g'));

test('pack rows: each step gets its own line when there are lines enough', () => {
    const segs = workedSegments('$2n = 6$, so $n = 3$');
    assert.deepEqual(packWorkedRows(segs, 40, len, chop, { maxRows: 2 }), ['$2n = 6$', 'so $n = 3$']);
});

test('pack rows: soft steps join the row before when lines run short', () => {
    const segs = workedSegments('$2n = 6$, so $n = 3$');
    assert.deepEqual(packWorkedRows(segs, 40, len, chop, { maxRows: 1 }), ['$2n = 6$ so $n = 3$']);
});

test('pack rows: a hard step always starts a row, and a long row is wrapped', () => {
    const segs = workedSegments('$a = 1$. $bbbbbbbbbbbb$');
    assert.deepEqual(packWorkedRows(segs, 8, len, chop, { maxRows: 1 }), ['$a = 1$', '$bbbbbbb', 'bbbbb$']);
});

// ── Answer line ──────────────────────────────────────────────────────────────

test('answer text: the display form, with a two-row answer on one line', () => {
    assert.equal(workedAnswerText({ answer: '3', answerDisplay: '$n = 3$' }), '$n = 3$');
    assert.equal(workedAnswerText({ answer: '19' }), '19');
    assert.equal(workedAnswerText({ answerDisplay: '$x = 2 \\\\ y = 3$' }), '$x = 2$, $y = 3$');
});

// ── Plan ─────────────────────────────────────────────────────────────────────

test('worked answers is free: no plan feature gates it', () => {
    assert.ok(!Object.values(FEATURE).includes('worked_answers'));
    assert.ok(!Object.values(FEATURE_META).some(m => /worked/i.test(m.label)));
});

// ── PDF ──────────────────────────────────────────────────────────────────────

const isInk = (b) => b.ink?.length === 3 && b.ink.every((v, i) => v === WORKED_INK[i]);
const isWorkedPage = (p) => p.text.includes('WORKED ANSWERS');
const STUDENT = { easy: true, medium: true, hard: true, key: false };

test('PDF: the worked copy repeats each question page with the same questions', () => {
    const r = runExport({ generate: true, seed: 7, opts: { ...STUDENT, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'worked'] });
    const student = r.pages.filter(p => !isWorkedPage(p));
    const worked  = r.pages.filter(isWorkedPage);
    assert.equal(worked.length, student.length, 'one worked page per question page');
    assert.deepEqual(worked.map(p => p.q), student.map(p => p.q), 'same questions per page');
    assert.deepEqual(worked.map(p => p.last), student.map(p => p.last), 'same numbering');
    for (const p of worked) {
        assert.ok(p.boxes.filter(isInk).length >= p.q, 'working and answers in ink on every worked page');
        assert.ok(!p.text.some(t => /^Name/.test(t)), 'no Name / Class / Date on the teacher copy');
    }
    for (const p of student) assert.equal(p.boxes.filter(isInk).length, 0, 'no ink on the student pages');
});

test('PDF: worked ink stays inside the page margins', () => {
    for (const settings of [{}, { paperSize: 'letter' }, { cols: 1 }, { scale: 1.2 }]) {
        const r = runExport({ generate: true, seed: 3, opts: { ...STUDENT, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'worked'], ...settings });
        const W = r.doc.internal.pageSize.getWidth(), H = r.doc.internal.pageSize.getHeight();
        for (const p of r.pages.filter(isWorkedPage)) {
            for (const b of p.boxes.filter(isInk)) {
                assert.ok(b.x >= 9.9 && b.x + b.w <= W - 9.9, `ink "${b.s}" runs past the side margin (${JSON.stringify(settings)})`);
                assert.ok(b.y >= 9.9 && b.y + b.h <= H - 9.9, `ink "${b.s}" runs past the top or bottom (${JSON.stringify(settings)})`);
            }
        }
    }
});

test('PDF: the worked copy alone is the whole worksheet, numbered from 1', () => {
    const r = runExport({ generate: true, seed: 11, opts: { easy: false, medium: false, hard: false, key: false, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'worked'] });
    assert.ok(r.total >= 3);
    assert.ok(r.pages.every(isWorkedPage));
    const shown = r.pages.reduce((t, p) => t + p.q, 0);
    assert.equal(Math.max(...r.pages.map(p => p.last)), shown, 'numbers run 1..n with no gaps');
});

test('PDF: the free plan gets the worked copy', () => {
    const r = runExport({ generate: true, seed: 5, opts: { ...STUDENT, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'worked'] });
    assert.ok(r.pages.some(isWorkedPage));
});

// ── Preview ──────────────────────────────────────────────────────────────────

test('preview rows: one step per line, soft steps join when lines run short', () => {
    const segs = workedSegments('$2n = 10 - 4 = 6$, so $n = 3$');
    assert.deepEqual(workedRowsForLines(segs, 3), ['$2n = 10 - 4$', '$2n = 6$', 'so $n = 3$']);
    assert.deepEqual(workedRowsForLines(segs, 2), ['$2n = 10 - 4$', '$2n = 6$ so $n = 3$']);
    assert.deepEqual(workedRowsForLines(segs, 1), ['$2n = 10 - 4$ $= 6$ so $n = 3$']);
    const hard = workedSegments('$a = 1$. $b = 2$. $c = 3$');
    assert.equal(workedRowsForLines(hard, 1).length, 3, 'hard steps stay apart; the caller closes them up');
});

test('preview: the worked view writes the steps on the lines and the answer on its line', () => {
    const box = { innerHTML: '' };
    const q = { clue: 'Solve: $2n + 4 = 10$', answer: '3', answerDisplay: '$n = 3$', difficulty: 'Medium', topic: 'Algebra', worked: '$2n = 10 - 4 = 6$, so $n = 3$' };
    renderProblemSet(box, [q], { previewWorked: true }, 'Medium', 1);
    assert.equal((box.innerHTML.match(/class="problem-worked-row/g) || []).length, 2);
    assert.match(box.innerHTML, /problem-worked-answer[^>]*>\$n = 3\$/);
    renderProblemSet(box, [q], {}, 'Medium', 1);
    assert.doesNotMatch(box.innerHTML, /problem-worked/, 'no ink unless the view is on');
});

test('preview: more steps than lines close up in the same space', () => {
    const box = { innerHTML: '' };
    const q = { clue: 'Solve', answer: '14', difficulty: 'Easy', topic: 'Algebra', worked: '$7x + 15 = 113$. $7x = 98$. $x = 14$' };
    renderProblemSet(box, [q], { previewWorked: true }, 'Easy', 1);
    assert.match(box.innerHTML, /problem-working-closed" style="--worked-lines:1;--worked-rows:3"/);
});

// ---- worked steps a teacher would write -----------------------
test('worked steps: no divide-by-1 step, both amounts compared, expansion shown', async () => {
    const { generateMathsQuestions } = await import('../generators/mathsQuestionGen.js');
    const qs = (topic, op, difficulty) => {
        const out = [];
        for (let seed = 1; seed <= 40; seed++) {
            out.push(...generateMathsQuestions({ subTopics: [topic], subOpsFilter: { [topic]: [op] },
                difficulty, count: 6, seed, stage: 'Stage 5', includePath: true }));
        }
        return out;
    };
    for (const q of qs('Algebra', 'solve', 'Hard')) {
        assert.ok(!/\\div 1 =/.test(q.worked), `divides by 1: ${q.worked}`);
    }
    const cmp = qs('Percentages', 'find-pct', 'Hard').filter(q => /larger|greater/.test(q.clue));
    assert.ok(cmp.length > 0, 'no comparison questions generated');
    for (const q of cmp) {
        assert.equal((q.worked.match(/\\frac/g) || []).length, 2, `one amount only: ${q.worked}`);
    }
    const exp = qs('Algebra', 'expand-simplify', 'Hard');
    assert.ok(exp.some(q => /collect like terms/.test(q.worked)), 'expansion step missing');
});

// ── Where the worked copy goes ───────────────────────────────────────────────

const placeSc = (workedPlacement, count = 2) => ({ generate: true, seed: 9, count, workedPlacement,
    opts: { ...STUDENT, key: true, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'key', 'worked'] });

test('PDF placement: after all sets puts every set\'s worked copy after the last set', () => {
    const each = runExport(placeSc('each'));
    const end  = runExport(placeSc('end'));
    assert.equal(end.total, each.total, 'same pages, in another order');
    const firstWorked = end.pages.findIndex(isWorkedPage);
    assert.ok(firstWorked > 0);
    assert.ok(end.pages.slice(firstWorked).every(isWorkedPage), 'nothing but worked pages after the first one');
    assert.deepEqual(end.pages.filter(isWorkedPage).map(p => p.q), each.pages.filter(isWorkedPage).map(p => p.q));
    assert.equal(end.worked, null, 'no second file');
});

test('PDF placement: a separate PDF holds the worked copies; the main PDF has none', () => {
    const each = runExport(placeSc('each'));
    const file = runExport(placeSc('file'));
    assert.ok(!file.pages.some(isWorkedPage));
    assert.equal(file.total, each.total - each.pages.filter(isWorkedPage).length);
    assert.ok(file.worked && file.worked.total === each.pages.filter(isWorkedPage).length);
    assert.ok(file.worked.pages.every(p => p.text.includes('WORKED ANSWERS')));
    assert.deepEqual(file.worked.pages.map(p => p.q), each.pages.filter(isWorkedPage).map(p => p.q));
});

test('PDF placement: both after all sets and a separate PDF', () => {
    const r = runExport(placeSc('end-file'));
    const inMain = r.pages.filter(isWorkedPage).length;
    assert.ok(inMain > 0 && r.worked?.total === inMain);
});

test('PDF placement: with only the worked page ticked, the worked copy is the PDF itself', () => {
    const r = runExport({ generate: true, seed: 4, workedPlacement: 'file',
        opts: { easy: false, medium: false, hard: false, key: false, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'worked'] });
    assert.ok(r.total > 0 && r.pages.every(isWorkedPage));
    assert.equal(r.worked, null);
});
