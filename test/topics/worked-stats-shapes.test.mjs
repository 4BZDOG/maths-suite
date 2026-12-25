// =============================================================
// test/topics/worked-stats-shapes.test.mjs
// Every question of Statistics / five-number-summary (all difficulties)
// and Properties of Geometrical Figures / classify-shapes (Hard) carries a
// non-empty `worked` solution that agrees with its answer.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS } from '../_helpers.mjs';

const SEEDS = [1, 2, 3, 4, 5];

function checkWorked(q, label) {
    assert.ok(typeof q.worked === 'string' && q.worked.trim().length > 0, `${label}: missing worked (${q.clue})`);
    assert.ok(!/undefined|NaN/.test(q.worked), `${label}: bad worked "${q.worked}"`);
}

test('five-number-summary: every question has a worked solution matching its answer', () => {
    for (const diff of DIFFS) {
        for (const seed of SEEDS) {
            const qs = genStage5({ topic: 'Statistics', difficulty: diff, count: 20, seed,
                subOpsFilter: { Statistics: ['five-number-summary'] } });
            assert.ok(qs.length > 0, `no questions for ${diff} seed ${seed}`);
            for (const q of qs) {
                const label = `five-number-summary ${diff} seed ${seed}`;
                checkWorked(q, label);
                if (/mistake|find \$a\$ and \$b\$/i.test(q.clue)) continue;   // the answer names a part or two letters
                const eqs = [...q.worked.matchAll(/=\s*(-?\d+(?:\.\d+)?)\s*\$/g)];
                if (eqs.length) {
                    assert.equal(eqs[eqs.length - 1][1], String(q.answer), `${label}: worked "${q.worked}" vs answer ${q.answer}`);
                } else {
                    assert.ok(q.worked.includes(`$${q.answer}$`), `${label}: worked "${q.worked}" lacks answer ${q.answer}`);
                }
            }
        }
    }
});

test('classify-shapes (Hard): every question has a worked solution naming its answer', () => {
    for (const seed of SEEDS) {
        const qs = genStage5({ topic: 'Properties of Geometrical Figures', difficulty: 'Hard', count: 20, seed,
            subOpsFilter: { 'Properties of Geometrical Figures': ['classify-shapes'] } });
        assert.ok(qs.length > 0, `no questions for seed ${seed}`);
        for (const q of qs) {
            const label = `classify-shapes Hard seed ${seed}`;
            checkWorked(q, label);
            // Multiple-choice answers are letters; the worked line must name the same letter.
            assert.match(q.answer, /^[ABCD]$/, `${label}: unexpected answer ${q.answer}`);
            const named = q.worked.includes(`(${q.answer})`);
            assert.ok(named, `${label}: worked "${q.worked}" does not name (${q.answer})`);
        }
    }
});
