// =============================================================
// test/topics/finance-stage4-codes.test.mjs — Financial Maths, Stage 4 codes.
//
// David chose: discounts (Markup / Discount / Profit) and GST are Stage 4 content under
// MA4-FRC-C-01, and currency conversion is Stage 5 only. Stage 4 pools must not hold a
// Stage 5 outcome code. Regression: these three ops had no stage restriction and carried
// MA5-FIN-C-01, so they sat in the Stage 4 pool with a Stage 5 code.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS } from '../../generators/subOps.js';

const FIN = SUB_OPS['Financial Maths'];
const op = (key) => FIN.find((o) => o.key === key);

test('Financial Maths: discounts and GST are Stage 4 only, coded MA4-FRC-C-01', () => {
    for (const key of ['markup-profit', 'gst']) {
        const o = op(key);
        assert.ok(o, `${key} exists`);
        assert.deepEqual(o.stages, ['Stage 4'], `${key} stages`);
        assert.equal(o.outcome, 'MA4-FRC-C-01', `${key} outcome`);
    }
});

test('Financial Maths: currency conversion is Stage 5 only', () => {
    const o = op('currency');
    assert.deepEqual(o.stages, ['Stage 5'], 'currency stages');
    assert.equal(o.outcome, 'MA5-FIN-C-01', 'currency keeps its Stage 5 code');
});

test('Financial Maths: no op in the Stage 4 pool carries a Stage 5 outcome code', () => {
    const stage4Pool = FIN.filter((o) => !o.stages || o.stages.includes('Stage 4'));
    assert.ok(stage4Pool.length >= 2, 'Stage 4 pool has finance ops');
    for (const o of stage4Pool) {
        assert.ok(!/^MA5-/.test(o.outcome || ''), `${o.key} is in the Stage 4 pool with ${o.outcome}`);
    }
});
