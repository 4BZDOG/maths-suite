// Copies of the same worksheet (Pro): what they cost, what prints, and the page counts that the
// Output tab and the print overview show.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { state } from '../core/state.js';
import { TIER, FEATURE, FEATURE_MIN_TIER, SAME_COPIES, quotaUnits } from '../payments/config.js';
import { requestedSameCopies } from '../payments/access.js';
import { planExport, pageNumberText, splitForCopies } from '../core/exportPlan.js';
import { planPreviewPages, printedPagesOf, workedPlan, keyPlan } from '../pdf/pdfExport.js';
import { runExport } from './_pdfHarness.mjs';

const store = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: k => store.get(k) ?? null, setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); },
} });
const setTier = tier => store.set('puzzleSuiteSession_v1', JSON.stringify({ tier, featureOverrides: null }));
beforeEach(() => store.clear());
afterEach(() => store.clear());

test('a copy uses less of the quota than a different worksheet, and never nothing', () => {
    assert.equal(quotaUnits(1), 1);
    assert.equal(quotaUnits(7), 7, 'different worksheets count in full');
    assert.equal(quotaUnits(1, 2), 2);
    assert.equal(quotaUnits(1, 11), 2, `${SAME_COPIES.PER_UNIT} extra copies use 1`);
    assert.equal(quotaUnits(1, 12), 3);
    assert.equal(quotaUnits(1, 30), 4, 'a class set of 30');
    assert.equal(quotaUnits(3, 10), 6, 'extra copies of all the worksheets are added up first');
    for (let n = 1; n <= 10; n++) for (let each = 2; each <= 20; each++) {
        assert.ok(quotaUnits(n, each) > n && quotaUnits(n, each) <= n * each, `${n} × ${each}`);
    }
});

test('class copies are on Pro: other plans print one of each, and one PDF has a most', () => {
    assert.equal(FEATURE_MIN_TIER[FEATURE.SAME_COPIES], TIER.PRO);
    setTier(TIER.FREE);
    assert.equal(requestedSameCopies(30), 1);
    setTier(TIER.PRO);
    assert.equal(requestedSameCopies(30), 30);
    for (const raw of [undefined, '', '0', 'abc', -3]) assert.equal(requestedSameCopies(raw), 1, String(raw));
    assert.equal(requestedSameCopies(999), SAME_COPIES.MAX_SHEETS);
    assert.equal(requestedSameCopies(999, 4), SAME_COPIES.MAX_SHEETS / 4);
    assert.equal(requestedSameCopies(5, SAME_COPIES.MAX_SHEETS + 1), 1);
});

test('the answers print once, after the copies, and one copy leaves Page Order alone', () => {
    const order = ['key', 'easy', 'worked', 'hard'];
    assert.deepEqual(splitForCopies(order, 1), { student: order, answers: [] });
    assert.deepEqual(splitForCopies(order, 2), { student: ['easy', 'hard'], answers: ['key', 'worked'] });
    assert.deepEqual(splitForCopies(['key'], 5), { student: ['key'], answers: [] }, 'answers alone are what repeats');
});

const ALL = ['key', 'easy', 'medium', 'hard', 'blank', 'worked'];   // the key first, to prove it moves
const optsOf = (...on) => Object.fromEntries(ALL.map(p => [p, on.includes(p)]));
const textOf = (doc, n) => doc.internal.pages[n].filter(l => /Tj|TJ/.test(l)).join('\n');

for (const pages of [['easy', 'medium', 'hard', 'key'], ['easy', 'hard', 'key', 'worked'], ['easy', 'blank'], ['key']]) {
    for (const blankPageMode of ['off', 'odd', 'always']) {
        for (const workedPlacement of pages.includes('worked') ? ['each', 'end', 'file'] : ['each']) {
            for (const [count, each] of [[1, 2], [1, 4], [2, 3]]) {
                test(`${pages.join('+')}, padding ${blankPageMode}, worked ${workedPlacement}, ${count} × ${each} copies`, () => {
                    const r = runExport({ fixture: 'core', count, each, opts: optsOf(...pages), pageOrder: ALL, blankPageMode, workedPlacement, showFormulaSheet: true });
                    const cfg = state.settings;
                    state.generatedSets = r.copies[0];
                    const printed = printedPagesOf(cfg);
                    const plan = planExport({ runs: planPreviewPages(jsPDF, cfg).runs, copies: count, each, blankMode: blankPageMode, worked: workedPlan(cfg, printed), keyFile: keyPlan(cfg, printed).file });
                    assert.equal(plan.total, r.total);
                    // Copy 2 is copy 1, page for page.
                    const pad = blankPageMode === 'always' || (blankPageMode === 'odd' && plan.perCopy % 2 === 1) ? 1 : 0;
                    for (let k = 1; k < each; k++) for (let p = 1; p <= plan.perCopy; p++) {
                        assert.equal(textOf(r.doc, p + k * (plan.perCopy + pad)), textOf(r.doc, p), `copy ${k + 1}, page ${p}`);
                    }
                    if (plan.perAnswers) {
                        const at = each * (plan.perCopy + pad) + 1;
                        assert.match(textOf(r.doc, at), pages.includes('key') ? /ANSWER KEY|Answer key/ : /WORKED/i, 'the answers follow the copies');
                        assert.doesNotMatch(textOf(r.doc, 1), /Answer key|ANSWER KEY/, 'the first page is a student page');
                    }
                });
            }
        }
    }
}

test('page numbers restart for the answers, as the foot of each page prints them', () => {
    const runs = [{ part: 'key', pages: 1 }, { part: 'easy', pages: 1 }, { part: 'medium', pages: 2 }];
    const plan = planExport({ runs, each: 30 });
    assert.equal(plan.total, 91);
    assert.equal(pageNumberText(plan, 'easy'), 'Page 1 of 3');
    assert.equal(pageNumberText(plan, 'medium'), 'Pages 2–3 of 3');
    assert.equal(pageNumberText(plan, 'key'), 'Page 1 of 1');
});

test('the overview says what prints, how many times, and what stays with the teacher', async () => {
    const { overviewGroups, jobTitle, pagesText } = await import('../ui/printOverview.js');
    const parts = [
        { part: 'easy', name: 'Easy', pages: 1, place: 'copy' }, { part: 'hard', name: 'Hard', pages: 2, place: 'copy' },
        { part: 'key', name: 'Answer key', pages: 1, place: 'once' },
    ];
    assert.equal(jobTitle({ different: 1, each: 1 }), '1 worksheet');
    assert.equal(jobTitle({ different: 1, each: 30 }), '30 copies of 1 worksheet');
    assert.equal(jobTitle({ different: 3, each: 10 }), '10 copies of each of 3 worksheets');
    const [students, answers] = overviewGroups({ different: 1, each: 30, parts });
    assert.equal(students.times, 30);
    assert.equal(students.note, 'Every copy has the same questions. 3 pages each.');
    assert.deepEqual([answers.times, answers.parts.length], [1, 1]);
    assert.equal(overviewGroups({ different: 1, each: 1, parts: parts.map(p => ({ ...p, place: 'copy' })) }).length, 1);

    const headings = (parts, each = 1) => overviewGroups({ different: 1, each, parts }).map(g => g.heading);
    const worked = { part: 'worked', name: 'Worked answers', pages: 3, place: 'apart' };
    assert.deepEqual(headings([...parts, worked], 30), ['For students', 'Answers for you']);
    assert.deepEqual(headings([...parts.map(p => ({ ...p, place: 'copy' })), worked]), ['The worksheet', 'Worked answers'], 'a key in the set is not called a student page');

    const plan = planExport({ runs: parts, each: 30, blankMode: 'odd' });
    assert.deepEqual(pagesText({ plan, blankMode: 'odd' }), ['121 pages in the PDF, 30 of them blank', '61 sheets of paper, printed on both sides']);
});
