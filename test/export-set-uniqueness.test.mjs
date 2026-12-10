// =============================================================
// test/export-set-uniqueness.test.mjs — template uniqueness across the sets of one export.
//
// A bulk export prints several sets for the same class. The same template with the same
// numbers (e.g. "circle, r = 11" or "wheel, diameter …") should not appear on two sets.
// createQuestionSets() takes the repeat keys of earlier sets (`avoidKeys`), and the
// dispatcher skips any candidate whose key is already in that list.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../core/state.js';
import { createQuestionSets } from '../pdf/pdfExport.js';
import { repeatKey } from '../generators/repeatKey.js';

const keyOf = q => repeatKey({ clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, diagram: q.diagram });

function withTopics(topics, fn) {
    const saved = { selectedTopics: state.selectedTopics, selectedSubOps: state.selectedSubOps, stage: state.stage, includePath: state.includePath };
    state.selectedTopics = Object.fromEntries(topics.map(t => [t, true]));
    state.selectedSubOps = {};
    state.stage = 'Stage 4';
    state.includePath = false;
    try { return fn(); } finally { Object.assign(state, saved); }
}

test('sets in one export do not repeat a template with the same numbers', () => {
    withTopics(['Geometry', 'Statistics', 'Integers'], () => {
        const used = new Set();
        const repeats = [];
        for (let i = 0; i < 6; i++) {
            const sets = createQuestionSets(state.settings, 1 + i * 1_000_000, used);
            const mine = new Set();
            for (const band of ['easy', 'medium', 'hard']) {
                for (const q of sets[band] || []) {
                    const k = keyOf(q);
                    if (k == null) continue;
                    if (used.has(k)) repeats.push(`set ${i + 1} ${band}: ${q.clue.slice(0, 70)}`);
                    mine.add(k);
                }
            }
            for (const k of mine) used.add(k);
        }
        assert.deepEqual(repeats, [], `templates repeated across sets (${repeats.length})`);
    });
});

test('without avoidKeys, sets are generated independently (the guard is what removes repeats)', () => {
    withTopics(['Geometry', 'Statistics', 'Integers'], () => {
        // Smoke check that createQuestionSets still works with no avoid list.
        const sets = createQuestionSets(state.settings, 5, null);
        assert.ok(sets && (sets.easy.length + sets.medium.length + sets.hard.length) > 0, 'sets generated');
    });
});
