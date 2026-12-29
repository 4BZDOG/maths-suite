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
import { readClassSizes, rememberClassSize } from '../core/classSizes.js';
import { afterExportText, usageView } from '../payments/usage.js';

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

for (const pages of [['easy', 'medium', 'hard', 'key'], ['easy', 'hard', 'key', 'worked'], ['easy', 'blank']]) {
    for (const blankPageMode of ['off', 'odd', 'always']) {
        for (const workedPlacement of pages.includes('worked') ? ['each', 'end'] : ['each']) {
            test(`in turn: ${pages.join('+')}, padding ${blankPageMode}, worked ${workedPlacement}, 3 × 4 copies`, () => {
                const sc = { fixture: 'core', count: 3, each: 4, opts: optsOf(...pages), pageOrder: ALL, blankPageMode, workedPlacement };
                const together = runExport(sc);
                const turn = runExport({ ...sc, settings: { copiesInTurn: true } });
                state.generatedSets = turn.copies[0];
                const plan = planExport({ runs: planPreviewPages(jsPDF, state.settings).runs, copies: 3, each: 4, blankMode: blankPageMode, worked: workedPlan(state.settings, printedPagesOf(state.settings)) });
                const [a, b] = [together, turn].map(r => Array.from({ length: r.total }, (_, i) => textOf(r.doc, i + 1)));
                assert.equal(turn.total, plan.total, 'the overview counts the same pages');
                assert.deepEqual([...b].sort(), [...a].sort(), 'the same pages print, in another order');

                const pad = blankPageMode === 'always' || (blankPageMode === 'odd' && plan.perCopy % 2 === 1) ? 1 : 0;
                const copy = plan.perCopy + pad;
                const start = (round, set) => (round * 3 + set) * copy;
                for (let round = 0; round < 4; round++) for (let set = 0; set < 3; set++) for (let p = 0; p < plan.perCopy; p++) {
                    assert.equal(b[start(round, set) + p], a[set * (4 * copy + (plan.perAnswers ? plan.perAnswers + (plan.perAnswers % 2 && blankPageMode === 'odd' || blankPageMode === 'always' ? 1 : 0) : 0)) + p], `round ${round + 1}, worksheet ${set + 1}, page ${p + 1}`);
                }
                if (plan.perAnswers) assert.match(b[12 * copy], pages.includes('key') ? /ANSWER KEY|Answer key/ : /WORKED/i, 'the answers follow every copy');
            });
        }
    }
}

test('in turn changes nothing for one worksheet, or one copy of each', () => {
    for (const [count, each] of [[1, 3], [3, 1]]) {
        const sc = { fixture: 'core', count, each, blankPageMode: 'odd' };
        const [a, b] = [sc, { ...sc, settings: { copiesInTurn: true } }].map(s => { const r = runExport(s); return Array.from({ length: r.total }, (_, i) => textOf(r.doc, i + 1)); });
        assert.deepEqual(b, a, `${count} × ${each}`);
    }
});

test('the last class sizes are kept, the latest first', () => {
    assert.deepEqual(readClassSizes(null), []);
    assert.deepEqual(readClassSizes('nonsense'), []);
    assert.deepEqual(readClassSizes('[30, "28", 1, 30, 999, 24]'), [30, 24]);
    let raw = null;
    for (const n of [30, 28, 30, 24, 19]) raw = rememberClassSize(raw, n);
    assert.deepEqual(readClassSizes(raw), [19, 24, 30]);
});

test('after an export: what it used and what is left', () => {
    const now = new Date('2026-12-29T02:00:00Z');
    const say = (tier, week, month, units) => afterExportText(usageView({ tier, local: { week, month }, now }), units);
    assert.equal(say(TIER.PRO, 16, 40, 4), 'It used 4 of your quota, and 160 are left this month.');
    assert.equal(say(TIER.FREE, 4, 9, 1), 'It used 1 of your quota, and 1 is left this month.');
    assert.equal(say(TIER.FREE, 5, 5, 1), 'It used 1 of your quota, and none are left this week. More arrive on Monday 4 January.');
    assert.equal(say(TIER.ADMIN, 0, 0, 4), '');
});

test('the overview draws the worked pages the PDF prints, with its numbering', async () => {
    const { workedBands } = await import('../ui/overviewPages.js');
    assert.deepEqual(workedBands({ order: ['hard', 'easy'], visible: { easy: 8, medium: 6, hard: 4 }, startNum: { easy: 5, medium: 1, hard: 1 } }), [{ band: 'hard', start: 1 }, { band: 'easy', start: 5 }]);
    assert.deepEqual(workedBands({ order: [], visible: { easy: 8, medium: 6, hard: 4 }, startNum: { easy: 1, medium: 1, hard: 1 } }).map(b => b.start), [1, 9, 15], 'on its own it is the whole worksheet');
});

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
    assert.match(overviewGroups({ different: 3, each: 10, parts, inTurn: true })[0].note, /^Worksheets 1 to 3 in turn, 10 times over\./);
    assert.match(overviewGroups({ different: 3, each: 10, parts })[0].note, /^10 copies of each worksheet, one after the other\./);
    assert.equal(overviewGroups({ different: 1, each: 1, parts: parts.map(p => ({ ...p, place: 'copy' })) }).length, 1);

    const headings = (parts, each = 1) => overviewGroups({ different: 1, each, parts }).map(g => g.heading);
    const worked = { part: 'worked', name: 'Worked answers', pages: 3, place: 'apart' };
    assert.deepEqual(headings([...parts, worked], 30), ['For students', 'Answers for you']);
    assert.deepEqual(headings([...parts.map(p => ({ ...p, place: 'copy' })), worked]), ['The worksheet', 'Worked answers'], 'a key in the set is not called a student page');

    const plan = planExport({ runs: parts, each: 30, blankMode: 'odd' });
    assert.deepEqual(pagesText({ plan, blankMode: 'odd' }), ['121 pages in the PDF, 30 of them blank', '61 sheets of paper, printed on both sides']);
});
