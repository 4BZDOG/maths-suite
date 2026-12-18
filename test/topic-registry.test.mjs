// The topic registry (generators/topics/index.js) is the one list of topics the
// dispatcher can generate. It must name exactly the topics in SUB_OPS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS } from '../generators/topics/index.js';
import { SUB_OPS } from '../generators/subOps.js';
import { ALL_SUBTOPICS } from '../generators/mathsQuestionGen.js';
import { ROUNDING_TOPICS } from '../generators/engine/postprocess.js';

const CATEGORIES = ['Number', 'Algebra', 'Geometry', 'Statistics', 'Probability', 'Financial Maths', 'Trigonometry'];

test('the registry and SUB_OPS name the same topics', () => {
    assert.deepEqual(Object.keys(TOPICS).sort(), Object.keys(SUB_OPS).sort());
});

test('ALL_SUBTOPICS follows the registry order', () => {
    assert.deepEqual(ALL_SUBTOPICS, Object.keys(TOPICS));
});

test('every topic has a generator and a known category', () => {
    for (const [name, t] of Object.entries(TOPICS)) {
        assert.equal(typeof t.generate, 'function', name);
        assert.ok(CATEGORIES.includes(t.category), `${name}: ${t.category}`);
    }
});

test('every rounding topic is a registry topic', () => {
    for (const t of ROUNDING_TOPICS) assert.ok(TOPICS[t], t);
});

test('every topic has one op entry per SUB_OPS key', () => {
    for (const [name, t] of Object.entries(TOPICS)) {
        assert.deepEqual(Object.keys(t.ops), SUB_OPS[name].map(op => op.key), name);
        for (const fn of Object.values(t.ops)) assert.equal(typeof fn, 'function', name);
    }
});
