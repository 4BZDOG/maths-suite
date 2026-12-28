// The export preview's page count is the count of the real file: the formula sheet, two-page
// bands, duplex padding and the worked copies after the sets are all in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { state } from '../core/state.js';
import { planExport, pageNumberText } from '../core/exportPlan.js';
import { planPreviewPages, printedPagesOf, workedPlan, keyPlan } from '../pdf/pdfExport.js';
import { runExport } from './_pdfHarness.mjs';

const ALL = ['easy', 'medium', 'hard', 'blank', 'key', 'worked'];
const optsOf = (...on) => Object.fromEntries(ALL.map(p => [p, on.includes(p)]));

for (const pages of [['easy', 'medium', 'hard', 'key'], ['easy', 'medium', 'hard', 'key', 'worked'], ['easy', 'hard', 'blank', 'worked'], ['worked'], ['key']]) {
    for (const blankPageMode of ['off', 'odd', 'always']) {
        for (const workedPlacement of pages.includes('worked') ? ['each', 'end', 'file', 'end-file'] : ['each']) {
            for (const count of [1, 3]) {
                test(`${pages.join('+')}, padding ${blankPageMode}, worked ${workedPlacement}, ${count} copies`, () => {
                    const r = runExport({ fixture: 'core', count, opts: optsOf(...pages), pageOrder: ALL, blankPageMode, workedPlacement, showFormulaSheet: true });
                    const cfg = state.settings;
                    state.generatedSets = r.copies[0];
                    const layout = planPreviewPages(jsPDF, cfg);
                    const printed = printedPagesOf(cfg);
                    const plan = planExport({ runs: layout.runs, copies: count, blankMode: blankPageMode, worked: workedPlan(cfg, printed), keyFile: keyPlan(cfg, printed).file });
                    assert.equal(plan.total, r.total);
                    if (r.worked) assert.equal(plan.workedFile, r.worked.total);
                });
            }
        }
    }
}

test('two pages per difficulty are numbered as a run, and the key counts on from them', () => {
    const runs = [{ part: 'formula', pages: 1 }, { part: 'easy', pages: 2 }, { part: 'medium', pages: 2 }, { part: 'key', pages: 1 }];
    const plan = planExport({ runs });
    assert.equal(pageNumberText(plan, 'easy'), 'Pages 2–3 of 6');
    assert.equal(pageNumberText(plan, 'key'), 'Page 6 of 6');
    assert.equal(pageNumberText(plan, 'hard'), '', 'a page that does not print has no number');
    const apart = planExport({ runs, copies: 4, keyFile: true });
    assert.equal(apart.perSet, 5);
    assert.equal(apart.keyFile, 4);
    assert.equal(pageNumberText(apart, 'key', true), 'Page 1 of 1');
});
