// =============================================================
// test/preview-plan.test.mjs — the preview shows the questions the PDF prints.
//
// The preview's page fit is the export's own layout (planPreviewPages in
// pdf/pdfExport.js). These tests check it against what the PDF then prints for
// the same sets: the band questions on each page, in order, with their numbers.
// The regression sweep (test/regression/sweep.mjs) does the same for generated
// exports; this file covers every fixture scenario and the rules around the plan.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { runExport, FIXTURE_KEYS } from './_pdfHarness.mjs';
import { SCENARIOS } from './_pdfScenarios.mjs';
import { previewFindings, pageRole } from './regression/checks.mjs';
import { planPreviewPages, printedPagesOf, registerCachedExportFont, createExportDoc } from '../pdf/pdfExport.js';
import { jsPDF } from 'jspdf';
import { state } from '../core/state.js';

test('every fixture scenario: the preview shows what the PDF prints', () => {
    for (const [name, sc] of Object.entries(SCENARIOS)) {
        const r = runExport({ ...sc, previewCheck: true });
        assert.ok(r.planned, `${name}: no plan was made`);
        const copy1 = r.pages.slice(0, r.copyPages[1] ?? r.pages.length);
        assert.deepEqual(previewFindings(copy1, r.planned), [], `${name}`);
    }
});

test('the plan matches the golden page fits (the preview shows the same counts the PDF prints)', () => {
    const r = runExport({ ...SCENARIOS['core 2 pages per band'], previewCheck: true });
    const { visible, startNum, printed } = r.planned;
    assert.deepEqual([...printed].sort(), ['easy', 'hard', 'medium']);
    // Easy runs over two pages (9 + 10), Medium and Hard over two each (8 + 8).
    assert.deepEqual([visible.easy, visible.medium, visible.hard], [19, 16, 16]);
    assert.deepEqual([startNum.easy, startNum.medium, startNum.hard], [1, 20, 36]);
});

test('planning twice gives the same page fit (the plan reorders, then keeps its order)', () => {
    const sc = SCENARIOS['stats dense 2col'];
    const sets = structuredClone(runExport({ ...sc }).copies[0]);
    state.generatedSets = sets;
    const first = planPreviewPages(jsPDF, state.settings);
    const orderAfterFirst = JSON.stringify(state.generatedSets);
    const second = planPreviewPages(jsPDF, state.settings);
    assert.deepEqual(second.visible, first.visible);
    assert.equal(JSON.stringify(state.generatedSets), orderAfterFirst);
    state.generatedSets = { easy: [], medium: [], hard: [] };
});

test('a band that does not print is planned as if it did, and the printed bands number on from one another', () => {
    const sc = SCENARIOS['core 2 pages per band'];
    const saved = { ...state.settings };
    const sets = structuredClone(runExport({ ...sc }).copies[0]);
    state.generatedSets = sets;
    state.settings = { ...state.settings, opts: { ...state.settings.opts, easy: false } };
    const plan = planPreviewPages(jsPDF, state.settings);
    assert.equal(plan.printed.has('easy'), false);
    assert.equal(plan.startNum.medium, 1, 'with Easy unticked, Medium is the first printed band');
    assert.ok(plan.visible.easy > 0, 'the unticked Easy band still shows its questions');
    state.settings = saved;
    state.generatedSets = { easy: [], medium: [], hard: [] };
});

test('a band moved to the top numbers from 1 in the PDF, and the preview shows the same numbers', () => {
    // Hard first, then Medium, then Easy: the sheet numbers its questions as they print.
    const r = runExport({ ...SCENARIOS['core key first order'], previewCheck: true });
    const copy1 = r.pages.slice(0, r.copyPages[1] ?? r.pages.length);
    const printed = copy1.filter(p => pageRole(p) === 'band').flatMap(p => p.labels);
    const expected = Array.from({ length: printed.length }, (_, k) => k + 1);
    assert.deepEqual(printed, expected, 'the PDF numbers the questions 1.. in print order');
    assert.deepEqual(r.planned.order, ['hard', 'medium', 'easy']);
    assert.equal(r.planned.startNum.hard, 1);
    assert.deepEqual(previewFindings(copy1, r.planned), []);
});

test('an answer key placed first prints first, and lists the questions that print', () => {
    const opts = { easy: true, medium: true, hard: true, key: true };
    const r = runExport({ ...SCENARIOS['core 2 pages per band'], opts, pageOrder: ['key', 'hard', 'medium', 'easy'] });
    const isKey = p => p.text.some(t => /ANSWER KEY/.test(t));
    const printed = r.pages.filter(p => pageRole(p) === 'band').flatMap(p => p.labels);
    const keyNums = new Set(r.pages.filter(isKey).flatMap(p => p.text)
        .map(t => t.trim()).filter(t => /^\d+\.$/.test(t)).map(t => parseInt(t, 10)));
    for (let n = 1; n <= printed.length; n++) assert.ok(keyNums.has(n), `the key lists question ${n}`);
    assert.ok(Math.max(...keyNums) <= printed.length, 'the key lists no question that does not print');
    assert.ok(isKey(r.pages[0]), 'the key is the first page');
    assert.deepEqual(r.pages.slice(1).filter(p => pageRole(p) === 'band').flatMap(p => p.labels)[0], 1,
        'the question pages follow, numbered from the first band printed');
});

test('a worked copy placed first prints first, with the questions that follow it', () => {
    const opts = { easy: true, medium: true, hard: true, key: true, worked: true };
    const r = runExport({ ...SCENARIOS['core 2 pages per band'], opts, pageOrder: ['worked', 'hard', 'medium', 'easy', 'key'] });
    const isWorked = p => p.text.some(t => /WORKED ANSWERS/.test(t));
    const bandPages = r.pages.filter(p => pageRole(p) === 'band');
    const workedCount = bandPages.filter(isWorked).length;
    assert.ok(workedCount > 0 && isWorked(r.pages[0]), 'the worked copy is the first page');
    assert.deepEqual(bandPages.slice(0, workedCount).flatMap(p => p.labels),
        bandPages.slice(workedCount).flatMap(p => p.labels), 'the worked copy repeats the questions that follow');
});

test('a worked copy placed before its questions repeats them in print order, with the same numbers', () => {
    const opts = { easy: true, medium: true, hard: true, key: true, worked: true };
    for (const pageOrder of [['worked', 'hard', 'medium', 'easy', 'key'], ['easy', 'worked', 'medium', 'hard', 'key']]) {
        const r = runExport({ ...SCENARIOS['core 2 pages per band'], opts, pageOrder });
        const isWorked = p => p.text.some(t => /WORKED ANSWERS/.test(t));
        const bandPages = r.pages.filter(p => pageRole(p) === 'band');
        const student = bandPages.filter(p => !isWorked(p)).flatMap(p => p.labels);
        const worked = bandPages.filter(isWorked).flatMap(p => p.labels);
        assert.ok(student.length > 0, `${pageOrder.join('>')}: the sheet prints questions`);
        assert.deepEqual(worked, student, `${pageOrder.join('>')}: the worked copy follows the sheet`);
    }
});

test('printedPagesOf follows Print Options in page order', () => {
    const cfg = { pageOrder: ['hard', 'easy', 'medium', 'key'], opts: { easy: true, medium: false, hard: true, key: true } };
    assert.deepEqual(printedPagesOf(cfg), ['hard', 'easy', 'key']);
});

test('without the face in the cache the sheet is planned in the standard font', () => {
    const doc = createExportDoc(jsPDF, { paperSize: 'a4' });
    assert.equal(registerCachedExportFont(doc, { font: "'Lora', serif" }), 'helvetica');
});

test('previewFindings: a mismatch names both lists; an agreement finds nothing', () => {
    const page = (labels, text = []) => ({ text, labels, boxes: [], lines: [] });
    const planned = { visible: { easy: 2, medium: 1, hard: 0 }, startNum: { easy: 1, medium: 3, hard: 4 }, printed: new Set(['easy', 'medium', 'hard']) };
    assert.deepEqual(previewFindings([page([1, 2]), page([3])], planned), []);
    const found = previewFindings([page([1, 2]), page([3, 4])], planned);
    assert.equal(found.length, 1);
    assert.equal(found[0].check, 'preview-mismatch');
    assert.match(found[0].detail, /preview shows 3 questions \(1,2,3\); the PDF prints 4 \(1,2,3,4\)/);
    assert.deepEqual(previewFindings([page([1])], null), [], 'no plan, nothing to compare');
    assert.ok(FIXTURE_KEYS.length > 0);
});
