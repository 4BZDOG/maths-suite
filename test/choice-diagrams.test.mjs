// =============================================================
// test/choice-diagrams.test.mjs — questions whose four answers are drawings (type 'choices'), and
// questions a student answers by drawing (`answerDiagram`): the finished drawing goes on the answer key
// and the worked copy, and never on the student's sheet.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims, describeDiagram, printScale } from '../renderers/diagramPrims.js';
import { alike } from '../renderers/diagramChoices.js';
import { diagramProblems, questionProblems } from '../renderers/diagramCheck.js';
import { keyDrawingMM } from '../renderers/questionLayout.js';
import { renderDiagramSVG } from '../renderers/diagramSVG.js';
import { renderProblemSet } from '../renderers/problemSet.js';
import { renderKeys } from '../renderers/keys.js';
import { repeatKey } from '../generators/repeatKey.js';
import { mulberry32 } from '../generators/genUtils.js';
import { fourChoices } from '../core/choices.js';
import { CHOICE_SAMPLES, DRAWING_SAMPLES } from '../tools/diagram-samples-choices.mjs';
import { runExport } from './_pdfHarness.mjs';

const texts = (p) => p.items.filter(it => it.t === 'text');
const xs = (it) => (it.pts ? it.pts.map(q => q[0]) : it.t === 'circle' ? [it.cx - it.r, it.cx + it.r] : []), ys = (it) => (it.pts ? it.pts.map(q => q[1]) : it.t === 'circle' ? [it.cy - it.r, it.cy + it.r] : []);

test('fourChoices keeps the right drawing under its letter, and uses all four letters', () => {
    const [, { options }] = CHOICE_SAMPLES[0], count = { A: 0, B: 0, C: 0, D: 0 };
    for (let seed = 1; seed <= 400; seed++) {
        const { diagram, answer } = fourChoices(mulberry32(seed), options[0], options.slice(1));
        assert.equal(diagram.options['ABCD'.indexOf(answer)], options[0]);
        assert.equal(new Set(diagram.options).size, 4);
        count[answer]++;
    }
    for (const [letter, n] of Object.entries(count)) assert.ok(n > 70, `${letter} is right ${n} times in 400`);
});

test('the four drawings are lettered in order, apart from each other, and large enough to read', () => {
    for (const [name, d] of CHOICE_SAMPLES) {
        assert.deepEqual(diagramProblems(d), [], name);
        const p = buildPrims(d), k = printScale(d, p, 79), keys = texts(p).filter(it => it.size === 11.5);
        assert.deepEqual(keys.map(it => it.s), ['A', 'B', 'C', 'D'], name);
        assert.ok(p.w <= 340 && p.h <= 290 && p.h * k <= 84.01 && k >= 0.28, `${name}: ${p.w} by ${p.h} at ${k.toFixed(2)} mm`);
        for (const it of texts(p)) assert.ok(it.size * k * 2.835 >= 5.8, `${name}: "${it.s}" prints at ${(it.size * k * 2.835).toFixed(1)} pt`);
        // Each drawing stays in its own quarter (or its own row).
        const across = keys[1].y === keys[0].y, midX = across ? keys[1].x - 1 : Infinity, tops = across ? [0, keys[2].y - 12] : keys.map((q, i) => (i ? (q.y + keys[i - 1].y) / 2 : 0));
        for (const it of p.items) {
            const x = xs(it), y = ys(it); if (!x.length) continue;
            assert.ok(Math.max(...x) < midX || Math.min(...x) > midX, `${name}: a drawing runs from one side to the other`);
            const row = (v) => tops.filter(t => v >= t - 0.5).length;
            assert.equal(row(Math.min(...y)), row(Math.max(...y)), `${name}: a drawing runs from one row to the next`);
        }
    }
});

test('the answer to a choice of drawings is a letter, and the drawings always print', () => {
    const { diagram, answer } = fourChoices(mulberry32(3), CHOICE_SAMPLES[0][1].options[0], CHOICE_SAMPLES[0][1].options.slice(1));
    assert.deepEqual(questionProblems({ diagram, answer }), []);
    assert.match(questionProblems({ diagram, answer: '$y = 1 - 2x^2$' }).join(), /the answer is the letter/);
    assert.match(questionProblems({ diagram: { ...diagram, essential: false }, answer }).join(), /are essential/);
});

test('charts that are compared share their axis', () => {
    const find = (n) => CHOICE_SAMPLES.find(([s]) => s === n)[1].options;
    assert.equal(new Set(alike(find('four histograms')).map(o => o.top)).size, 1);
    const plots = alike(find('four box plots'));
    assert.equal(new Set(plots.map(o => `${o.lo} ${o.hi}`)).size, 1);
    for (const o of plots) assert.ok(o.lo < o.min && o.hi > o.max);
});

test('options that can not be told apart, or not read, are caught', () => {
    const [a, b, c, d] = CHOICE_SAMPLES[0][1].options, says = (options, re) => assert.match(diagramProblems({ type: 'choices', options }).join('; '), re);
    says([a, b, c, { ...a }], /A and D are the same drawing/);
    says([a, b, c], /3 drawings, not four/);
    says([a, b, c, { type: 'choices', options: [a, b, c, d] }], /option D is itself a set/);
    says([a, b, c, { ...d, fns: [] }], /D: nothing in the drawing uses "fns"/);
    const sets = (n) => ({ type: 'venn', labels: ['Swims', 'Runs'], total: 60, regions: { a: 14 + n, ab: 9, b: 21, out: 16 - n } });
    says([0, 1, 2, 3].map(sets), /too small to read/);
});

test('a box plot out of order, or off its number line, is caught', () => {
    const good = { type: 'box-plot', min: 4, q1: 12, med: 20, q3: 26, max: 38 }, says = (more, re) => assert.match(diagramProblems({ ...good, ...more }).join('; '), re);
    assert.deepEqual(diagramProblems({ ...good, outliers: [70] }), []);
    says({ q1: 21 }, /not in order/);
    says({ outliers: [30] }, /an outlier sits on/);
    says({ lo: 5, hi: 40 }, /runs off/);
});

test('a screen reader hears what is in each drawing', () => {
    const d = CHOICE_SAMPLES.find(([n]) => n === 'four histograms')[1], s = describeDiagram(d, buildPrims(d));
    for (const l of 'ABCD') assert.match(s, new RegExp(`${l}: histogram`));
});

test('the same four drawings in another order are a repeat, and another right answer is not', () => {
    const clue = 'Which graph shows a parabola that opens downwards?', [a, b, c, d] = CHOICE_SAMPLES[0][1].options, q = (options, answer) => repeatKey({ clue, answer, diagram: { type: 'choices', options } });
    assert.equal(q([a, b, c, d], 'A'), q([d, c, b, a], 'D'));
    assert.notEqual(q([a, b, c, d], 'A'), q([a, b, c, d], 'B'));
    assert.notEqual(q([a, b, c, d], 'A'), q([a, b, c, { ...d, curves: [{ f: 'poly', c: [1, 1] }] }], 'A'));
});

// ── Questions answered by drawing ────────────────────────────────────────────
const drawingQ = (difficulty, i) => {
    const [name, diagram, answerDiagram] = DRAWING_SAMPLES[i % DRAWING_SAMPLES.length];
    return { id: `${difficulty}${i}`, topic: 'Statistics', category: 'Statistics', difficulty, clue: `Draw this one: ${name}, number ${i + 1}.`, answer: 'As drawn', answerDisplay: 'As drawn', notes: 'Statistics', subOp: 'bivariate', diagram, answerDiagram, worked: 'Read each value from the table.' };
};
const SETS = { easy: [0, 1].map(i => drawingQ('Easy', i)), medium: [2, 3].map(i => drawingQ('Medium', i)), hard: [4, 1].map(i => drawingQ('Hard', i)) };
const page = () => ({ innerHTML: '', querySelectorAll: () => [], querySelector: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {} } });

test('a finished drawing lies over the one on the sheet', () => {
    for (const [name, diagram, answerDiagram] of DRAWING_SAMPLES) assert.deepEqual(questionProblems({ diagram, answerDiagram }), [], name);
    const [, blank, done] = DRAWING_SAMPLES[1], says = (q, re) => assert.match(questionProblems(q).join('; '), re);
    says({ diagram: blank, answerDiagram: blank }, /the same as the one in the question/);
    says({ answerDiagram: done }, /needs an essential diagram/);
    says({ diagram: { ...blank, essential: false }, answerDiagram: done }, /needs an essential diagram/);
    says({ diagram: blank, answerDiagram: { ...done, W: 120 } }, /the finished drawing is \d+ by \d+, not/);
    says({ diagram: blank, answerDiagram: { ...done, points: [{ x: 1, y: 2, label: '(1, 3)' }] } }, /finished drawing: /);
});

test('the PDF prints the finished drawing on the key and the worked copy, not on the sheet', () => {
    const { pages } = runExport({ sets: SETS, opts: { easy: true, medium: true, hard: true, key: true, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'key', 'worked'] });
    // "(1, -4)" is the turning point, which only the finished parabola shows: once at Easy and once at Hard.
    const has = pages.map(p => p.text.filter(s => s.replace(/−/g, '-') === '(1, -4)').length), isKey = pages.map(p => p.text.some(s => /ANSWER KEY/i.test(s))), isWorked = pages.map(p => p.text.some(s => /WORKED ANSWERS/i.test(s)));
    const sum = (want) => has.reduce((t, n, i) => t + (want(i) ? n : 0), 0);
    assert.equal(sum(i => isKey[i]), 2, `on the key: ${has}`);
    assert.equal(sum(i => isWorked[i]), 2, `on the worked copy: ${has}`);
    assert.equal(sum(i => !isKey[i] && !isWorked[i]), 0, `on the sheet: ${has}`);
});

test('a key full of drawings still fits its page', () => {
    const many = Object.fromEntries(['easy', 'medium', 'hard'].map(b => [b, Array.from({ length: 8 }, (_, i) => drawingQ(b[0].toUpperCase() + b.slice(1), i))]));
    assert.equal(keyDrawingMM(SETS), 34);
    assert.ok(keyDrawingMM(many) < 34 && keyDrawingMM(many) >= 16);
    const { pages } = runExport({ sets: many, questionsPerSet: 2 }), keys = pages.filter(p => p.text.some(s => /ANSWER KEY/i.test(s)));
    assert.equal(keys.length, 1);
    const printed = pages.filter(p => !keys.includes(p)).reduce((t, p) => t + p.q, 0), listed = keys[0].text.filter(s => s === 'As drawn' || s === 'drawn').length;
    assert.ok(printed >= 10 && listed === printed, `${listed} answers for ${printed} questions`);
    for (const b of keys[0].boxes) assert.ok(b.y + b.h <= 297, `"${b.s}" runs off the key`);
});

test('the preview shows the same: the finished drawing on the key and with Worked on', () => {
    const settings = { showDiagrams: false }, key = page(), sheet = page(), worked = page(), turning = />\(1, [-−]4\)</;
    renderKeys(key, SETS, settings);
    renderProblemSet(sheet, SETS.easy, settings);
    renderProblemSet(worked, SETS.easy, { ...settings, previewWorked: true });
    assert.equal([...key.innerHTML.matchAll(/class="key-drawing"/g)].length, 6);
    assert.match(key.innerHTML, turning);
    assert.match(worked.innerHTML, turning);
    assert.ok(sheet.innerHTML.includes('<svg') && !turning.test(sheet.innerHTML), 'the sheet gives the answer away');
    const mm = (svg) => Number(svg.match(/--print-w:([\d.]+)mm/)[1]), [, , done] = DRAWING_SAMPLES[1];
    assert.ok(mm(renderDiagramSVG(done, 20)) < mm(renderDiagramSVG(done)));
});
