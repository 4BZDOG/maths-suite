// =============================================================
// test/locks.test.mjs — locked questions survive a regenerate only in scope.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockScopeOf, isLockInScope, locksIn, carryLocks } from '../core/locks.js';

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

// Undo and Redo: the locks noted with a selection come back with it.
const q = (topic, extra = {}) => ({ topic, ...extra });
const locked = (topic) => q(topic, { _locked: true, _lockScope: lockScopeOf(now) });
const fresh = () => ({ easy: [q('Geometry'), q('Geometry'), q('Geometry')], medium: [], hard: [] });
const ctx = { ...now, subOpsFor: () => [] };

test('a cleared lock goes back to its own slot on Undo', () => {
    const lock = locked('Algebra');
    const old = { ...fresh(), easy: [q('Algebra'), lock, q('Algebra')] };
    const noted = locksIn(old);
    const without = fresh();
    assert.equal(carryLocks(without, old, { ...ctx, topics: ['Geometry'] }), 1);
    assert.ok(!without.easy.includes(lock));
    const back = fresh();
    assert.equal(carryLocks(back, without, ctx, noted), 0);
    assert.equal(back.easy[1], lock);
});

test('a returning lock never replaces another lock, and is not added twice', () => {
    const a = locked('Algebra'), b = locked('Geometry');
    const noted = [{ band: 'easy', index: 2, q: a }];
    const sets = fresh();
    carryLocks(sets, { easy: [q('Geometry'), q('Geometry'), b] }, ctx, noted);
    assert.deepEqual(sets.easy.map(x => x === a ? 'a' : x === b ? 'b' : '-'), ['a', '-', 'b']);
    const again = fresh();
    carryLocks(again, sets, ctx, noted);
    assert.equal(again.easy.filter(x => x === a).length, 1);
});

test('a question unlocked since, or still out of scope, does not come back', () => {
    const lock = locked('Algebra');
    const noted = [{ band: 'easy', index: 0, q: lock }];
    const sets = fresh();
    carryLocks(sets, fresh(), { ...ctx, topics: ['Geometry'] }, noted);
    assert.ok(!sets.easy.includes(lock));
    lock._locked = false;
    carryLocks(sets, fresh(), ctx, noted);
    assert.ok(!sets.easy.includes(lock));
});
