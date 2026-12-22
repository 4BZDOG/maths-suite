// =============================================================
// test/topics/stage4-codes-clear.test.mjs — Stage 4 sheets carry Stage 4 codes.
//
// Clear cases: each op's content is covered by a Stage 4 statement, so Stage 4 sheets show
// the Stage 4 code and Stage 5 sheets keep their Stage 5 code (outcomeByStage). The ops in
// PENDING still carry a Stage 5 code on Stage 4 sheets because their content goes beyond the
// Stage 4 statement; David decides them. This test pins that list: when an op is fixed,
// remove it from PENDING in the same PR.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS, isSubOpActive, subOpCodeIn } from '../../generators/subOps.js';

const CLEAR = [
    ['Algebra', 'expand-simplify', 'MA4-ALG-C-01', 'MA5-ALG-C-01'],
    ['Statistics', 'frequency-histogram', 'MA4-DAT-C-01', 'MA5-DAT-C-01'],
    ['Area', 'area-perimeter', 'MA4-ARE-C-01', 'MA5-ARE-C-01'],
    ['Area', 'circles', 'MA4-ARE-C-01', 'MA5-ARE-C-01'],
    ['Volume', 'capacity', 'MA4-VOL-C-01', 'MA5-VOL-C-01'],
    ['Volume', 'cylinder', 'MA4-VOL-C-01', 'MA5-VOL-C-01'],
    ['Volume', 'prism', 'MA4-VOL-C-01', 'MA5-VOL-C-01'],
    ['Linear Relationships', 'intercepts', 'MA4-LIN-C-01', 'MA5-LIN-C-01'],
    ['Linear Relationships', 'linear-models', 'MA4-LIN-C-01', 'MA5-LIN-C-01'],
    ['Geometry', 'area-perimeter', 'MA4-ARE-C-01', 'MA5-ARE-C-01'],
    ['Geometry', 'circles', 'MA4-ARE-C-01', 'MA5-ARE-C-01'],
    ['Equations', 'brackets', 'MA4-EQU-C-01', 'MA5-EQU-C-01'],
    ['Equations', 'fractions', 'MA4-EQU-C-01', 'MA5-EQU-C-01'],
    ['Equations', 'substitution', 'MA4-EQU-C-01', 'MA5-EQU-C-01'],
    ['Equations', 'word-problems', 'MA4-EQU-C-01', 'MA5-EQU-C-01'],
    ['Algebra', 'solve', 'MA4-EQU-C-01', 'MA5-EQU-C-01'],
];

// Pending David's decision (see the header). Keys are SUB_OPS topic/op. Empty: the Volume
// prism moved to CLEAR once NESA's Stage 4 lesson confirmed MA4-VOL-C-01 covers right prisms.
const PENDING = [];

const opOf = (topic, key) => SUB_OPS[topic].find((o) => o.key === key);

for (const [topic, key, s4, s5] of CLEAR) {
    test(`${topic} / ${key}: Stage 4 sheets show ${s4}, Stage 5 sheets keep ${s5}`, () => {
        const o = opOf(topic, key);
        assert.ok(o, `${topic}/${key} exists`);
        assert.equal(subOpCodeIn(o, 'Stage 4'), s4, 'Stage 4 code');
        assert.equal(subOpCodeIn(o, 'Stage 5'), s5, 'Stage 5 code');
    });
}

test('Geometry surface area is Stage 5 content (surface area of prisms), so it is not in the Stage 4 pool', () => {
    const o = opOf('Geometry', 'surface-area');
    assert.deepEqual(o.stages, ['Stage 5']);
    assert.equal(subOpCodeIn(o, 'Stage 5'), 'MA5-ARE-C-01');
    assert.ok(!isSubOpActive(o, 'Stage 4', false), 'not offered on Stage 4');
});

test('Stage 4 pool: the only ops still carrying a Stage 5 code are the pending ones', () => {
    const found = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const o of ops) {
            if (isSubOpActive(o, 'Stage 4', false) && /^MA5-/.test(subOpCodeIn(o, 'Stage 4') || '')) found.push([topic, o.key]);
        }
    }
    const norm = (pairs) => pairs.map((p) => p.join('/')).sort().join(', ');
    assert.equal(norm(found), norm(PENDING), 'update PENDING when an op is fixed');
});
