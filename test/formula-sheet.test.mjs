// =============================================================
// test/formula-sheet.test.mjs — the formula reference sheet is data-driven.
//
// - every sub-op has an explicit entry (cards, or [] for none)
// - every card an op names exists, and every card is named by at least one op
// - the sheet for a set holds exactly the cards its questions need
// - the percentage card uses the "p% of x" form
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS } from '../generators/subOps.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import {
    FORMULA_CARDS, SUB_OP_FORMULAS, formulaCardsFor, formulaIdsFor,
} from '../core/formulaSheet.js';

test('every sub-op has an explicit formula entry (cards or none)', () => {
    const missing = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            const entry = SUB_OP_FORMULAS[topic]?.[op.key];
            if (!Array.isArray(entry)) missing.push(`${topic} / ${op.key}`);
        }
    }
    assert.deepEqual(missing, [], 'sub-ops with no formula entry');
});

test('every card an op names exists, and every card is used', () => {
    const named = new Set();
    for (const [topic, byOp] of Object.entries(SUB_OP_FORMULAS)) {
        for (const [key, ids] of Object.entries(byOp)) {
            for (const id of ids) {
                assert.ok(FORMULA_CARDS[id], `${topic} / ${key} names unknown card "${id}"`);
                named.add(id);
            }
        }
    }
    const unused = Object.keys(FORMULA_CARDS).filter(id => !named.has(id));
    assert.deepEqual(unused, [], 'cards no sub-op uses');
});

test('no op names a card under a topic that is not in SUB_OPS', () => {
    for (const topic of Object.keys(SUB_OP_FORMULAS)) {
        assert.ok(SUB_OPS[topic], `formula table topic "${topic}" is not a SUB_OPS topic`);
    }
});

test('percentage card uses the p% form', () => {
    const card = FORMULA_CARDS['percentage-of'];
    assert.ok(card.formulas.includes('p% of x = (p ÷ 100) × x'), 'card text');
});

test('formulaCardsFor returns the union of the set’s cards in catalogue order', () => {
    const qs = [
        { topic: 'Percentages', subOp: 'increase-decrease' },
        { topic: 'Percentages', subOp: 'find-pct' },
        { topic: 'Statistics', subOp: 'mean-median' },
        { topic: 'Statistics', subOp: 'mean-median' },
    ];
    const ids = formulaCardsFor(qs).map(c => c.id);
    assert.deepEqual(ids, ['percentage-of', 'percentage-increase', 'percentage-decrease', 'mean', 'median']);
});

test('a set with only no-formula ops gets no sheet', () => {
    const qs = [{ topic: 'Integers', subOp: 'add' }, { topic: 'Time', subOp: 'convert' }];
    assert.deepEqual(formulaCardsFor(qs), []);
    assert.deepEqual(formulaIdsFor({ topic: 'Integers', subOp: 'unknown-op' }), []);
});

test('questions from the generator carry a sub-op key the table knows', () => {
    const topics = ['Integers', 'Percentages', 'Algebra', 'Geometry', 'Statistics', 'Ratios & Rates', 'Indices'];
    for (const topic of topics) {
        const qs = generateMathsQuestions({ subTopic: topic, difficulty: 'Medium', count: 12, seed: 7, stage: 'Stage 4', includePath: false });
        for (const q of qs) {
            assert.ok(q.subOp, `${topic}: question has no subOp (${q.clue.slice(0, 60)})`);
            assert.ok(Array.isArray(SUB_OP_FORMULAS[q.topic]?.[q.subOp]), `${q.topic} / ${q.subOp} has no formula entry`);
        }
    }
});

test('a find-percentage set gets only the percentage card', () => {
    const qs = generateMathsQuestions({
        subTopic: 'Percentages', difficulty: 'Easy', count: 8, seed: 3,
        subOpsFilter: { Percentages: ['find-pct'] }, stage: 'Stage 4', includePath: false,
    });
    assert.ok(qs.length > 0, 'questions generated');
    assert.ok(qs.every(q => q.subOp === 'find-pct'), 'only find-pct questions');
    const ids = formulaCardsFor(qs).map(c => c.id);
    assert.deepEqual(ids, ['percentage-of']);
});
