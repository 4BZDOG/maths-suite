// =============================================================
// test/ac-filter.test.mjs — the AC code picker's pure helpers (core/acFilter.js).
// The AC codes are checked against core/acara.js's own mapping, so a change to
// the mapping shows up here as well as in test/acara.test.mjs.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { acCodesForOps, acCodesOfOp, opMatchesAc, acDescriptor } from '../core/acFilter.js';
import { acCodesFor, AC_DESCRIPTORS } from '../core/acara.js';

test('acCodesForOps: the sorted, unique union of the ops’ AC codes', () => {
    const ops = [{ outcome: 'MA4-FRC-C-01' }, { outcome: 'MA4-FRC-C-01' }, { outcome: 'MA4-IND-C-01' }];
    const codes = acCodesForOps(ops);
    const expected = [...new Set([...acCodesFor('MA4-FRC-C-01'), ...acCodesFor('MA4-IND-C-01')])].sort();
    assert.deepEqual(codes, expected);
    assert.ok(codes.length > 0, 'a coded outcome yields AC codes');
    assert.deepEqual([...codes].sort(), codes, 'sorted');
    assert.equal(new Set(codes).size, codes.length, 'no duplicates');
});

test('acCodesForOps: an uncoded or missing outcome contributes nothing', () => {
    assert.deepEqual(acCodesForOps([{ outcome: null }, {}]), []);
    assert.deepEqual(acCodesForOps([]), []);
});

test('opMatchesAc: an empty selection matches every question type', () => {
    assert.equal(opMatchesAc({ outcome: 'MA4-FRC-C-01' }, new Set()), true);
    assert.equal(opMatchesAc({ outcome: null }, new Set()), true);
});

test('opMatchesAc: an op matches when it teaches at least one selected code', () => {
    const code = acCodesFor('MA4-FRC-C-01')[0];
    assert.ok(code, 'fixture outcome has an AC code');
    assert.equal(opMatchesAc({ outcome: 'MA4-FRC-C-01' }, new Set([code])), true);
    assert.equal(opMatchesAc({ outcome: 'MA4-FRC-C-01' }, new Set(['AC9NOT00'])), false);
});

test('opMatchesAc: an uncoded op never matches a non-empty selection', () => {
    assert.equal(opMatchesAc({ outcome: null }, new Set([acCodesFor('MA4-FRC-C-01')[0]])), false);
});

test('acDescriptor: the descriptor text for a known code, empty for an unknown one', () => {
    const known = Object.keys(AC_DESCRIPTORS)[0];
    assert.equal(acDescriptor(known), AC_DESCRIPTORS[known].text);
    assert.equal(acDescriptor('AC9NOT00'), '');
});

// A Stage 4 row must not list Year 9 or 10 AC codes that come from a Stage 5 tag on a
// both-stage op (Algebra's expand-simplify is MA4-ALG-C-01 on Stage 4 sheets, MA5-ALG-C-01 on Stage 5).
import { SUB_OPS, subOpCodeIn } from '../generators/subOps.js';
import { getTopicOutcomeCodes } from '../core/outcomes.js';
const YEAR_9_10 = /^AC9M(9|10)/;

test('Stage 4 sidebar: a both-stage op shows the Stage 4 AC codes, never Year 9 or 10 codes', () => {
    const op = SUB_OPS.Algebra.find(o => o.key === 'expand-simplify');
    assert.equal(subOpCodeIn(op, 'Stage 5'), 'MA5-ALG-C-01', 'the op carries a Stage 5 code for Stage 5 sheets');
    const shown = acCodesOfOp(op, { topic: 'Algebra', stage: 'Stage 4' });
    assert.deepEqual(shown.filter(c => YEAR_9_10.test(c)), []);
    assert.deepEqual(shown, [...new Set(acCodesFor('MA4-ALG-C-01'))].sort(), 'the op shows its own Stage 4 code');
});

test('Stage 4 sidebar: the topic AC picker lists only the codes its Stage 4 outcomes map to', () => {
    for (const topic of ['Algebra', 'Equations', 'Geometry', 'Area', 'Volume', 'Statistics', 'Financial Maths', 'Algebraic Indices', 'Linear Relationships']) {
        const ops = SUB_OPS[topic].filter(o => !o.stages || o.stages.includes('Stage 4'));
        const codes = acCodesForOps(ops, { topic, stage: 'Stage 4' });
        const stage4 = new Set(getTopicOutcomeCodes(topic, 'Stage 4').flatMap(c => acCodesFor(c)));
        assert.deepEqual(codes.filter(c => !stage4.has(c)), [], `${topic}: ${codes.join(' ')}`);
    }
});

test('Stage 5 sidebar: an op keeps its own Stage 5 codes', () => {
    const op = SUB_OPS.Algebra.find(o => o.key === 'expand-simplify');
    assert.deepEqual(acCodesOfOp(op, { topic: 'Algebra', stage: 'Stage 5' }), [...new Set(acCodesFor(subOpCodeIn(op, 'Stage 5')))].sort());
});
