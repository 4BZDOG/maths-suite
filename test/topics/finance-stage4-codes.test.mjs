// =============================================================
// test/topics/finance-stage4-codes.test.mjs — Financial Maths outcome codes by stage.
//
// David chose: discounts (Markup / Discount / Profit) and GST are Stage 4 content under
// MA4-FRC-C-01, and currency conversion is Stage 5 only. Discounts and GST stay on Stage 5
// sheets under their Stage 5 code, MA5-FIN-C-01, as they were before. Stage 4 pools must not
// hold a Stage 5 outcome code.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS, isSubOpActive, subOpCodeIn } from '../../generators/subOps.js';
import { getQuestionOutcomeCodes } from '../../core/outcomes.js';

const FIN = SUB_OPS['Financial Maths'];
const op = (key) => FIN.find((o) => o.key === key);

test('Financial Maths: discounts and GST carry MA4-FRC-C-01 in Stage 4 and MA5-FIN-C-01 in Stage 5', () => {
    for (const key of ['markup-profit', 'gst']) {
        const o = op(key);
        assert.ok(o, `${key} exists`);
        assert.equal(subOpCodeIn(o, 'Stage 4'), 'MA4-FRC-C-01', `${key} Stage 4 code`);
        assert.equal(subOpCodeIn(o, 'Stage 5'), 'MA5-FIN-C-01', `${key} Stage 5 code`);
    }
});

test('Financial Maths: discounts and GST are offered on both Stage 4 and Stage 5 sheets', () => {
    for (const key of ['markup-profit', 'gst']) {
        assert.ok(isSubOpActive(op(key), 'Stage 4', false), `${key} is offered on Stage 4`);
        assert.ok(isSubOpActive(op(key), 'Stage 5', false), `${key} is offered on Stage 5`);
    }
});

test('Financial Maths: currency conversion is Stage 5 only', () => {
    const o = op('currency');
    assert.deepEqual(o.stages, ['Stage 5'], 'currency stages');
    assert.equal(o.outcome, 'MA5-FIN-C-01', 'currency keeps its Stage 5 code');
});

test('Financial Maths: no op in the Stage 4 pool carries a Stage 5 outcome code', () => {
    const stage4Pool = FIN.filter((o) => isSubOpActive(o, 'Stage 4', false));
    assert.ok(stage4Pool.length >= 2, 'Stage 4 pool has finance ops');
    for (const o of stage4Pool) {
        const code = subOpCodeIn(o, 'Stage 4') || '';
        assert.ok(!/^MA5-/.test(code), `${o.key} is in the Stage 4 pool with ${code}`);
    }
});

test('Financial Maths: question chips follow the stage (GST reads MA4 on Stage 4, MA5 on Stage 5)', () => {
    const q = { notes: 'Financial Maths', subOp: 'gst' };
    assert.deepEqual(getQuestionOutcomeCodes(q, 'Stage 4'), ['MA4-FRC-C-01']);
    assert.deepEqual(getQuestionOutcomeCodes(q, 'Stage 5'), ['MA5-FIN-C-01']);
});
