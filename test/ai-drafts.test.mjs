// core/aiDrafts.js: which skills a request names, where kept drafts go on the
// worksheet (locked, so Generate keeps them), and what a refusal says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiSkillsFor, aiErrorMessage, placeDrafts } from '../core/aiDrafts.js';
import { isLockInScope, lockScopeOf } from '../core/locks.js';
import { SUB_OPS, isSubOpActive } from '../generators/subOps.js';
import { AI_MAX_SKILLS } from '../core/aiQuestions.js';

const draft = (n, extra = {}) => ({
    id: 'ai_' + String(n).padStart(8, '0'), topic: 'Integers', difficulty: 'Easy',
    clue: `Calculate $${n} + 1$.`, answer: String(n + 1), answerDisplay: String(n + 1),
    notes: 'Integers', subOp: 'add', worked: `$${n} + 1 = ${n + 1}$`, unit: null, diagram: null, source: 'ai',
    ...extra,
});

const q = n => ({ id: 'gen_' + n, topic: 'Integers', difficulty: 'Easy', clue: `Gen ${n}.`, answer: '1', notes: 'Integers', subOp: 'add' });

// ---- Skills ----------------------------------------------------

test('aiSkillsFor names the ticked skills of the ticked topics, at this stage', () => {
    const skills = aiSkillsFor({
        selectedTopics: { Integers: true, Fractions: false },
        selectedSubOps: { Integers: ['add', 'multiply'] },
        stage: 'Stage 4', includePath: false,
    });
    assert.deepEqual(skills, [{ topic: 'Integers', key: 'add' }, { topic: 'Integers', key: 'multiply' }]);
});

test('aiSkillsFor falls back to the default skills of a topic with no saved selection', () => {
    const skills = aiSkillsFor({ selectedTopics: { Integers: true }, selectedSubOps: {}, stage: 'Stage 4', includePath: false });
    assert.ok(skills.length > 0);
    assert.ok(skills.every(s => s.topic === 'Integers'));
});

test('aiSkillsFor leaves out a Stage 4 review skill in Stage 5', () => {
    const review = SUB_OPS.Integers.find(o => o.key === 'order-compare');
    const skills = aiSkillsFor({
        selectedTopics: { Integers: true }, selectedSubOps: { Integers: ['order-compare', 'add'] },
        stage: 'Stage 5', includePath: false,
    });
    assert.ok(review && !isSubOpActive(review, 'Stage 5', false));
    assert.ok(!skills.some(s => s.key === 'order-compare'));
});

test('aiSkillsFor caps the list at the request limit', () => {
    const many = {};
    for (const t of Object.keys(SUB_OPS)) many[t] = true;
    const skills = aiSkillsFor({ selectedTopics: many, selectedSubOps: {}, stage: 'Stage 5', includePath: true });
    assert.ok(skills.length <= AI_MAX_SKILLS);
});

test('aiSkillsFor is empty when no topic is ticked', () => {
    assert.deepEqual(aiSkillsFor({ selectedTopics: {}, selectedSubOps: {}, stage: 'Stage 4', includePath: false }), []);
});

// ---- Placing drafts ---------------------------------------------

test('placeDrafts replaces unlocked slots in order and leaves locked questions alone', () => {
    const sets = { easy: [q(1), { ...q(2), _locked: true, _lockScope: lockScopeOf({ stage: 'Stage 4', includePath: false }) }, q(3)], medium: [], hard: [] };
    const { sets: out, replaced, added } = placeDrafts(sets, 'Easy', [draft(10), draft(11)], { stage: 'Stage 4', includePath: false });
    assert.equal(replaced, 2);
    assert.equal(added, 0);
    assert.equal(out.easy[0].id, draft(10).id);
    assert.equal(out.easy[1].id, 'gen_2', 'the locked question stays');
    assert.equal(out.easy[2].id, draft(11).id);
});

test('placeDrafts adds the drafts left over to the end', () => {
    const sets = { easy: [q(1)], medium: [], hard: [] };
    const { sets: out, replaced, added } = placeDrafts(sets, 'Easy', [draft(10), draft(11), draft(12)], { stage: 'Stage 4', includePath: false });
    assert.equal(replaced, 1);
    assert.equal(added, 2);
    assert.equal(out.easy.length, 3);
});

test('placeDrafts works on an empty level and does not change its input', () => {
    const sets = { easy: [q(1)], medium: [], hard: [] };
    const before = JSON.stringify(sets);
    const { sets: out } = placeDrafts(sets, 'Medium', [draft(5, { difficulty: 'Medium' })], { stage: 'Stage 4', includePath: false });
    assert.equal(out.medium.length, 1);
    assert.equal(JSON.stringify(sets), before, 'the input sets are unchanged');
    assert.equal(out.easy, sets.easy, "the other levels are carried over as they are");
});

test('a placed draft is locked to the current scope and carries its category', () => {
    const { sets: out } = placeDrafts({ easy: [], medium: [], hard: [] }, 'Easy', [draft(3)], {
        stage: 'Stage 5', includePath: true, category: topic => `cat:${topic}`,
    });
    const placed = out.easy[0];
    assert.equal(placed._locked, true);
    assert.deepEqual(placed._lockScope, { stage: 'Stage 5', includePath: true });
    assert.equal(placed.category, 'cat:Integers');
    assert.equal(placed.source, 'ai', 'the draft keeps its source');
});

test('a placed draft survives Generate: the lock rules in core/locks.js keep it', () => {
    const { sets: out } = placeDrafts({ easy: [], medium: [], hard: [] }, 'Easy', [draft(3)], { stage: 'Stage 4', includePath: false });
    const ok = isLockInScope(out.easy[0], {
        topics: ['Integers'], stage: 'Stage 4', includePath: false, subOpsFor: () => ['add'],
    });
    assert.equal(ok, true);
    const other = isLockInScope(out.easy[0], {
        topics: ['Integers'], stage: 'Stage 5', includePath: false, subOpsFor: () => ['add'],
    });
    assert.equal(other, false, 'a change of stage clears it, as for any locked question');
});

// ---- Messages --------------------------------------------------

test('aiErrorMessage explains each refusal in plain words', () => {
    assert.match(aiErrorMessage(403, { error: 'pro_required' }), /Pro feature/);
    assert.match(aiErrorMessage(401, {}), /Sign in again/);
    assert.match(aiErrorMessage(429, { error: 'ai_limit', window: 'day' }), /today/);
    assert.match(aiErrorMessage(429, { error: 'ai_limit', window: 'month' }), /this month/);
    assert.match(aiErrorMessage(429, { error: 'budget_exhausted' }), /paused for this month/);
    assert.match(aiErrorMessage(503, { error: 'ai_unavailable' }), /not available yet/);
    assert.match(aiErrorMessage(504, {}), /too long/);
    assert.match(aiErrorMessage(502, { error: 'ai_provider_error' }), /did not answer/);
    assert.match(aiErrorMessage(0, { error: 'network' }), /did not answer/);
});
