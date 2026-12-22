// =============================================================
// test/regression/page-fill.test.mjs — a band page must not hold a single question while a
// shorter question later in the band would fit beside it. Before the fix, path seed 15
// (Statistics, Stage 5 Path, two pages per band) printed one Hard question on its first
// page, because the next question was too tall for the room left.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { planFor, runPlan } from './sweep.mjs';

test('path seed 15: no band page is left with one question (the Hard band used to be)', () => {
    const { findings } = runPlan(planFor('path', 15));
    const near = findings.filter(f => f.check === 'near-empty-page');
    assert.deepEqual(near.map(f => f.where), []);
});
