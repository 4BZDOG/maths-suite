// Copy usage for the plan dashboard and the sidebar meter (payments/usage.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    weekKey, monthKey, windowResets, readLocalUsage, recordLocalExport,
    usageView, meterSentence, meterSheets, quotaBreakdown, readOverviewFirst, METER_SHEETS, yearlySaving,
} from '../payments/usage.js';
import { weekKey as wWeekKey, sydneyMonthKey, copyWindowResets } from '../stripe-worker/index.js';
import { COPY_ALLOWANCE, TIER } from '../payments/config.js';

// 10:00 Sydney on Thursday 17 December 2026 (AEDT, UTC+11).
const THU = new Date('2026-12-16T23:00:00Z');

test('the browser uses the same Sydney weeks and months as the worker', () => {
    const start = Date.parse('2026-01-01T00:00:00Z');
    for (let h = 0; h < 24 * 400; h += 7) {          // every 7 hours for 400 days, crossing DST both ways
        const d = new Date(start + h * 3600_000);
        assert.equal(weekKey(d), wWeekKey(d), d.toISOString());
        assert.equal(monthKey(d), sydneyMonthKey(d), d.toISOString());
        assert.deepEqual(windowResets(d), copyWindowResets(d), d.toISOString());
    }
});

test('the browser tally adds up within a window and restarts in a new one', () => {
    let raw = recordLocalExport(null, { copies: 3, worked: 3 }, THU);
    raw = recordLocalExport(raw, { copies: 2 }, THU);
    assert.deepEqual(readLocalUsage(raw, THU), { week: 5, month: 5, workedWeek: 3, workedMonth: 3 });

    const nextMonday = new Date('2026-12-20T14:00:00Z');   // Monday 21 Dec, 01:00 Sydney
    assert.deepEqual(readLocalUsage(raw, nextMonday), { week: 0, month: 5, workedWeek: 0, workedMonth: 3 });

    // A new month inside the same week: the month restarts, the week does not.
    const tue = new Date('2026-12-28T23:00:00Z');          // Tuesday 29 Dec, 10:00 Sydney
    const lateDec = recordLocalExport(null, { copies: 4, worked: 1 }, tue);
    const january = new Date('2026-12-31T14:00:00Z');      // Friday 1 Jan, 01:00 Sydney
    assert.deepEqual(readLocalUsage(lateDec, january), { week: 4, month: 0, workedWeek: 1, workedMonth: 0 });
});

test('a damaged tally reads as zero', () => {
    for (const raw of ['{', 'null', '{"week":{"key":"x","copies":-4}}', '[]']) {
        assert.deepEqual(readLocalUsage(raw, THU), { week: 0, month: 0, workedWeek: 0, workedMonth: 0 });
    }
});

test('admin has no limit, so the meter is hidden', () => {
    assert.deepEqual(usageView({ tier: TIER.ADMIN }), { capped: false, tier: TIER.ADMIN });
    assert.equal(meterSentence({ capped: false }).text, 'No worksheet limit on this plan.');
});

test('free plan: the meter draws used copies and this export on the allowance', () => {
    const v = usageView({ tier: TIER.FREE, local: { week: 1, month: 4, workedWeek: 0, workedMonth: 0 }, pending: 2, now: THU });
    assert.equal(v.source, 'browser');
    assert.equal(v.month.limit, COPY_ALLOWANCE[TIER.FREE].month);
    assert.equal(v.month.used, 4);
    assert.equal(v.month.leftAfter, 4);
    assert.equal(v.binding, 'month');   // 2 left this week after it, so the week does not stop it
    assert.equal(meterSentence(v).text, 'This export uses 2 from your quota, leaving 4 worksheets this month.');
});

test('the week decides when fewer copies are left this week than this month', () => {
    // Free: 5 a week, 10 a month. 4 used this week, 4 this month: 1 left this week.
    const v = usageView({ tier: TIER.FREE, local: { week: 4, month: 4 }, pending: 3, now: THU });
    assert.equal(v.binding, 'week');
    assert.equal(v.week.over, true);
    const s = meterSentence(v);
    assert.equal(s.tone, 'over');
    assert.equal(s.text, 'This export needs 3 from your quota, and 1 is left this week.');
});

test('an export that uses the last copies of the week says so', () => {
    const v = usageView({ tier: TIER.FREE, local: { week: 3, month: 3 }, pending: 2, now: THU });
    assert.equal(v.binding, 'week');
    assert.deepEqual(meterSentence(v), { text: 'This export uses 2 from your quota, leaving 0 worksheets this week.', tone: 'warn' });
});

test('a full allowance says when more copies arrive', () => {
    const v = usageView({ tier: TIER.FREE, local: { week: 2, month: 10 }, pending: 1, now: THU });
    const s = meterSentence(v);
    assert.equal(s.tone, 'over');
    assert.equal(s.text, 'You have used every worksheet this month. More arrive on Friday 1 January.');
});

test("the account's count, when the worker answers, wins over the browser tally", () => {
    const status = {
        unlimited: false, tier: 'pro',
        used: { week: 12, month: 50 },
        remaining: { week: 48, month: 150 },
        resetsOn: { week: '2026-12-21', month: '2027-01-01' },
        worked: { used: { week: 2, month: 7 }, limit: null },
    };
    const v = usageView({ tier: TIER.PRO, status, local: { week: 99, month: 99 }, pending: 0, now: THU });
    assert.equal(v.source, 'account');
    assert.equal(v.month.used, 50);
    assert.equal(v.month.limit, 200);
    assert.deepEqual(v.worked, { week: 2, month: 7 });
    assert.equal(meterSentence(v).text, '150 worksheets left this month. The count restarts on Friday 1 January.');
});

test('the count turns amber with a fifth or less left', () => {
    const at = (month, pending = 0) => usageView({ tier: TIER.PRO, local: { week: 0, month }, pending, now: THU }).month.low;
    assert.equal(at(159), false);
    assert.equal(at(160), true);
    assert.equal(at(150, 10), true, 'this export counts');
});

test('the meter: one sheet for each worksheet, or equal shares of a big allowance', () => {
    const free = meterSheets({ used: 3, limit: 5, pending: 1 });
    assert.deepEqual(free, [1, 1, 1, 0, 0].map((used, i) => ({ used, pending: i === 3 ? 1 : 0 })));

    const pro = meterSheets({ used: 37, limit: 200, pending: 4 });   // 20 sheets of 10
    assert.equal(pro.length, METER_SHEETS);
    assert.deepEqual(pro[3], { used: 0.7, pending: 1 - 0.7 });
    assert.ok(Math.abs(pro[4].pending - 0.1) < 1e-9);
    for (const w of [{ used: 190, limit: 200, pending: 50 }, { used: 80, limit: 60, pending: 0 }, { used: 0, limit: 60, pending: 0 }]) {
        const filled = meterSheets(w).reduce((n, s) => n + s.used + s.pending, 0);
        assert.ok(Math.abs(filled - Math.min(1, (w.used + w.pending) / w.limit) * METER_SHEETS) < 1e-9, JSON.stringify(w));
    }
});

test('an export adds up in lines, and copies say what they save', () => {
    assert.deepEqual(quotaBreakdown(1, 1), { units: 1, lines: [{ text: '1 worksheet', units: 1 }], saving: '' });
    assert.deepEqual(quotaBreakdown(5, 1).lines, [{ text: '5 different worksheets', units: 5 }]);
    assert.deepEqual(quotaBreakdown(1, 30), {
        units: 4,
        lines: [{ text: '1 worksheet', units: 1 }, { text: '29 extra copies (every 10 use 1)', units: 3 }],
        saving: '30 different worksheets would use 30.',
    });
    assert.equal(quotaBreakdown(1, 2).saving, '', 'no saving on a pair');
});

test('the overview opens first unless the teacher turned that off', () => {
    for (const raw of [null, '', '{no', '{}', '{"first":true}']) assert.equal(readOverviewFirst(raw), true, String(raw));
    assert.equal(readOverviewFirst('{"first":false}'), false);
});

test('the yearly saving comes from the prices in the config', () => {
    assert.equal(yearlySaving({ monthly: { amount: 8 }, yearly: { amount: 49 } }), 47);
    assert.equal(yearlySaving({ monthly: { amount: 5 }, yearly: { amount: 80 } }), 0);
    assert.equal(yearlySaving({ monthly: { amount: 8 } }), 0);
});

test('plan table labels are in sentence case', async () => {
    const { sentenceCase } = await import('../ui/planDashboard.js');
    assert.equal(sentenceCase('Two-Page Mode'), 'Two-page mode');
    assert.equal(sentenceCase('Bulk Export'), 'Bulk export');
    assert.equal(sentenceCase('Import CSV'), 'Import CSV');
});

test('the Free offer names what Pro adds, from the config', async () => {
    const { proOfferText, proFeatures } = await import('../ui/planDashboard.js');
    const keys = proFeatures().map(f => f.key);
    assert.ok(!keys.includes('ai_generation'), 'AI generation is listed only once AI_CONFIG.enabled is on');
    assert.ok(!keys.includes('bulk_export'), 'bulk export is free while testing, so it is not a Pro extra');
    assert.equal(proOfferText(),
        `Pro gives you ${COPY_ALLOWANCE[TIER.PRO].week} worksheets a week and ${COPY_ALLOWANCE[TIER.PRO].month} a month, class copies of one worksheet, every curriculum preset, your choice of font, two pages per difficulty and more saved setups.`);
});
