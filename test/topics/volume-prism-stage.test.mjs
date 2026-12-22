// =============================================================
// test/topics/volume-prism-stage.test.mjs — the two-block composite prism is Stage 5 only.
// Stage 4 Hard prisms use the reverse (missing height) form; Stage 5 keeps the composite.
// Fails on the old code, where Stage 4 Hard prisms included two-block composites (about 45% of them).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5 } from '../_helpers.mjs';

const TWO_BLOCKS = /two rectangular blocks|two blocks|shared width|common width|share a width/;

test('Stage 4 Hard prism never asks for a two-block composite solid', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
        for (const q of gen({ topic: 'Volume', difficulty: 'Hard', count: 12, seed, subOpsFilter: { Volume: ['prism'] } })) {
            checked++;
            assert.ok(!TWO_BLOCKS.test(q.clue), `seed ${seed}: two-block composite on Stage 4: ${q.clue}`);
        }
    }
    assert.ok(checked > 300, `only ${checked} Stage 4 questions checked`);
});

test('Stage 5 Hard prism still includes the two-block composite', () => {
    let found = 0;
    for (let seed = 1; seed <= 40; seed++) {
        for (const q of genStage5({ topic: 'Volume', difficulty: 'Hard', count: 12, seed, subOpsFilter: { Volume: ['prism'] } })) {
            if (TWO_BLOCKS.test(q.clue)) found++;
        }
    }
    assert.ok(found > 0, 'no two-block composite on Stage 5 (Stage 5 content was removed)');
});
