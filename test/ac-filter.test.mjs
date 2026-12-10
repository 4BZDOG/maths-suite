// =============================================================
// test/ac-filter.test.mjs — the AC code picker's pure helpers (core/acFilter.js).
// The AC codes are checked against core/acara.js's own mapping, so a change to
// the mapping shows up here as well as in test/acara.test.mjs.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { acCodesForOps, opMatchesAc, acDescriptor } from '../core/acFilter.js';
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
