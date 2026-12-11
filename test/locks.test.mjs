// =============================================================
// test/locks.test.mjs — locked questions survive a regenerate only in scope.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockScopeOf, isLockInScope } from '../core/locks.js';

const base = { topic: 'Algebra', subOp: 'expand', _locked: true, _lockScope: lockScopeOf({ stage: 'Stage 5', includePath: true }) };
const now = { topics: ['Algebra', 'Geometry'], stage: 'Stage 5', includePath: true, subOpsFor: () => ['expand', 'factorise'] };

test('a lock made in the current scope is kept', () => {
    assert.equal(isLockInScope(base, now), true);
});

test('a lock is cleared when the stage changes', () => {
    assert.equal(isLockInScope(base, { ...now, stage: 'Stage 4' }), false);
});

test('a lock is cleared when the Path switch changes', () => {
    assert.equal(isLockInScope(base, { ...now, includePath: false }), false);
});

test('a lock is cleared when its topic is no longer selected', () => {
    assert.equal(isLockInScope(base, { ...now, topics: ['Geometry'] }), false);
});

test('a lock is cleared when its skill is unticked', () => {
    assert.equal(isLockInScope(base, { ...now, subOpsFor: () => ['factorise'] }), false);
});

test('a lock from an older version (no recorded scope) is cleared', () => {
    const legacy = { topic: 'Algebra', subOp: 'expand', _locked: true };
    assert.equal(isLockInScope(legacy, now), false);
});

test('a question with no skill key is kept while its topic is selected', () => {
    const noOp = { ...base, subOp: undefined };
    assert.equal(isLockInScope(noOp, now), true);
});

test('lockScopeOf normalises Path to a boolean', () => {
    assert.deepEqual(lockScopeOf({ stage: 'Stage 4', includePath: undefined }), { stage: 'Stage 4', includePath: false });
});
