// rcFresh(): no repeats within one pool until it runs out, and the memory belongs
// to the rng it is given, so one call's picks never depend on what ran before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, rcFresh } from '../generators/genUtils.js';

const POOL = ['a', 'b', 'c', 'd', 'e'];
const picks = (rng, n, key = 'pool') => Array.from({ length: n }, () => rcFresh(rng, POOL, key));

test('rcFresh: no item repeats until the pool is used up', () => {
    const got = picks(mulberry32(7), POOL.length);
    assert.equal(new Set(got).size, POOL.length);
});

test('rcFresh: the same seed gives the same picks, whatever ran before', () => {
    const first = picks(mulberry32(42), 8);
    // Use the same pool key heavily with other rngs in between.
    picks(mulberry32(1), 3);
    picks(mulberry32(2), 4);
    assert.deepEqual(picks(mulberry32(42), 8), first);
});

test('rcFresh: each rng keeps its own memory', () => {
    const r1 = mulberry32(5), r2 = mulberry32(5);
    const a = picks(r1, 2);
    const b = picks(r2, 2);
    assert.deepEqual(a, b);
    // r1 carries on from its own two picks, not r2's.
    const rest = picks(r1, 3);
    assert.equal(new Set([...a, ...rest]).size, POOL.length);
});
