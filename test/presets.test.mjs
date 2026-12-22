// Curriculum presets (core/presets.js): every preset must resolve to real
// question types at its own stage, stay inside the stage and Path rules, and
// generate questions. Pure logic only, so it runs under plain Node.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    CURRICULUM_PRESETS, PRESET_STAGES, findPreset, presetGroup, presetOps,
    presetSelection, presetSummary, presetFocusAreas,
} from '../core/presets.js';
import { SUB_OPS, isSubOpActive, isReviewOp, defaultSubOpKeys, subOpCodeIn } from '../generators/subOps.js';
import { STAGE_TOPICS, STAGE_OUTCOMES, findOutcome } from '../core/outcomes.js';
import { ALL_SUBTOPICS, generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { restoreInto, snapshotFrom, snapshotsEqual } from '../core/historyCore.js';
import { FEATURE, FEATURE_MIN_TIER, FEATURE_META, TIER, TIER_FEATURES, GROUPS } from '../payments/config.js';

const opsOf = p => Object.entries(presetOps(p)).flatMap(([t, keys]) =>
    keys.map(k => ({ topic: t, op: SUB_OPS[t].find(o => o.key === k) })));

describe('preset definitions', () => {
    test('ids and labels are unique and non-empty', () => {
        const ids = CURRICULUM_PRESETS.map(p => p.id);
        assert.equal(new Set(ids).size, ids.length, 'duplicate preset id');
        // Labels must be unique within a picker group (the group heading tells Stage 4 from Stage 5).
        for (const group of ['Stage 4', 'Stage 5 Core', 'Stage 5 Path']) {
            const labels = CURRICULUM_PRESETS.filter(p => presetGroup(p) === group).map(p => p.label);
            assert.equal(new Set(labels).size, labels.length, `duplicate label in ${group}`);
        }
        for (const p of CURRICULUM_PRESETS) {
            assert.match(p.id, /^[a-z0-9-]+$/, p.id);
            assert.ok(p.label.length > 0, p.id);
        }
    });

    test('stage is Stage 4 or Stage 5, and only Stage 5 presets are Path presets', () => {
        for (const p of CURRICULUM_PRESETS) {
            assert.ok(PRESET_STAGES.includes(p.stage), `${p.id} stage ${p.stage}`);
            if (p.path) assert.equal(p.stage, 'Stage 5', p.id);
        }
    });

    test('every declared code is a real focus area for the preset stage', () => {
        for (const p of CURRICULUM_PRESETS) {
            assert.ok(p.codes.length > 0, p.id);
            for (const code of p.codes) {
                const outcome = findOutcome(code, p.stage);
                assert.ok(outcome && !outcome.review, `${p.id}: ${code} is not a ${p.stage} focus area`);
                assert.ok(STAGE_OUTCOMES[p.stage].outcomes.some(o => o.code === code), `${p.id}: ${code}`);
            }
        }
    });

    test('every preset turns on at least one question type', () => {
        for (const p of CURRICULUM_PRESETS) {
            assert.ok(opsOf(p).length > 0, `${p.id} selects nothing`);
            for (const code of p.codes) {
                const taught = STAGE_TOPICS[p.stage]
                    .flatMap(t => SUB_OPS[t] ?? [])
                    .some(op => subOpCodeIn(op, p.stage) === code && isSubOpActive(op, p.stage, !!p.path));
                assert.ok(taught, `${p.id}: no question type at ${p.stage} teaches ${code}`);
            }
        }
    });

    test('presetGroup places every preset in one of the picker groups', () => {
        for (const p of CURRICULUM_PRESETS) {
            assert.ok(['Stage 4', 'Stage 5 Core', 'Stage 5 Path'].includes(presetGroup(p)), p.id);
        }
        assert.equal(findPreset('no-such-preset'), null);
        assert.equal(findPreset('s4-integers').stage, 'Stage 4');
    });
});

describe('stage and Path rules', () => {
    test('Stage 4 presets select only Stage 4 question types, and no Stage 5 focus area', () => {
        for (const p of CURRICULUM_PRESETS.filter(q => q.stage === 'Stage 4')) {
            for (const { topic, op } of opsOf(p)) {
                assert.ok(STAGE_TOPICS['Stage 4'].includes(topic), `${p.id}: ${topic} is not a Stage 4 topic`);
                assert.ok(isSubOpActive(op, 'Stage 4', false), `${p.id}: ${op.key} is not active in Stage 4`);
                assert.ok(!op.stages || op.stages.includes('Stage 4'), `${p.id}: ${op.key} is Stage 5 only`);
                assert.ok(subOpCodeIn(op, 'Stage 4').startsWith('MA4-'), `${p.id}: ${op.key} teaches ${subOpCodeIn(op, 'Stage 4')}`);
            }
        }
    });

    test('Stage 5 Core presets select only Core question types, never Path or Stage 4 review ops', () => {
        for (const p of CURRICULUM_PRESETS.filter(q => q.stage === 'Stage 5' && !q.path)) {
            for (const { topic, op } of opsOf(p)) {
                assert.ok(STAGE_TOPICS['Stage 5'].includes(topic), `${p.id}: ${topic}`);
                assert.notEqual(op.pathway, 'path', `${p.id}: ${op.key} is a Path op`);
                assert.ok(!isReviewOp(op, 'Stage 5'), `${p.id}: ${op.key} is a Stage 4 review op`);
                assert.match(subOpCodeIn(op, 'Stage 5'), /^MA5-[A-Z]{3}-C-\d{2}$/, `${p.id}: ${op.key} teaches ${subOpCodeIn(op, 'Stage 5')}`);
            }
        }
    });

    test('Path presets use only -P- focus areas and switch Path content on', () => {
        for (const p of CURRICULUM_PRESETS.filter(q => q.path)) {
            for (const code of p.codes) assert.match(code, /^MA5-[A-Z]{3}-P-\d{2}$/, `${p.id}: ${code}`);
            for (const { op } of opsOf(p)) assert.equal(op.pathway, 'path', `${p.id}: ${op.key} is not a Path op`);
            assert.equal(presetSelection(p).includePath, true, p.id);
        }
    });

    test('a Core preset never switches Path content on', () => {
        for (const p of CURRICULUM_PRESETS.filter(q => !q.path)) {
            assert.equal(presetSelection(p).includePath, false, p.id);
        }
    });
});

describe('presetSelection', () => {
    test('covers every topic, with only known topics and op keys', () => {
        for (const p of CURRICULUM_PRESETS) {
            const sel = presetSelection(p);
            assert.deepEqual(Object.keys(sel.selectedTopics).sort(), [...ALL_SUBTOPICS].sort(), p.id);
            assert.equal(sel.stage, p.stage);
            assert.deepEqual(sel.selectedOutcomes, {});
            for (const [topic, keys] of Object.entries(sel.selectedSubOps)) {
                assert.ok(SUB_OPS[topic], `${p.id}: unknown topic ${topic}`);
                for (const k of keys) assert.ok(SUB_OPS[topic].some(o => o.key === k), `${p.id}: ${topic}/${k}`);
            }
        }
    });

    test('a topic is on exactly when the preset has question types for it', () => {
        for (const p of CURRICULUM_PRESETS) {
            const sel = presetSelection(p);
            const picked = presetOps(p);
            for (const t of ALL_SUBTOPICS) {
                assert.equal(sel.selectedTopics[t], !!picked[t], `${p.id}: ${t}`);
            }
        }
    });

    test('sub-op lists are stored only when they differ from the stage default', () => {
        for (const p of CURRICULUM_PRESETS) {
            const sel = presetSelection(p);
            for (const [topic, keys] of Object.entries(sel.selectedSubOps)) {
                const defaults = defaultSubOpKeys(topic, p.stage, !!p.path);
                const same = keys.length === defaults.length && defaults.every(k => keys.includes(k));
                assert.ok(!same, `${p.id}: ${topic} stored a list equal to the default`);
            }
        }
    });

    test('a selection survives the same restore undo and saved setups use', () => {
        for (const p of CURRICULUM_PRESETS) {
            const sel = presetSelection(p);
            const fake = { selectedTopics: {}, selectedSubOps: {}, stage: 'Stage 4', includePath: false,
                selectedOutcomes: { 'MA4-INT-C-01': true }, questionsPerSet: 2 };
            restoreInto(fake, { ...sel, questionsPerSet: 2 });
            assert.equal(fake.stage, p.stage, p.id);
            assert.equal(fake.includePath, !!p.path, p.id);
            assert.deepEqual(fake.selectedOutcomes, {}, `${p.id}: outcome filter not cleared`);
            assert.equal(fake.questionsPerSet, 2, `${p.id}: pages per difficulty changed`);
            assert.ok(snapshotsEqual(snapshotFrom(fake), { ...sel, questionsPerSet: 2 }), `${p.id}: restore changed the selection`);
        }
    });

    test('presetSummary counts match presetOps', () => {
        for (const p of CURRICULUM_PRESETS) {
            const s = presetSummary(p);
            const picked = presetOps(p);
            assert.deepEqual(s.topics, ALL_SUBTOPICS.filter(t => picked[t]), p.id);
            assert.equal(s.questionTypes, Object.values(picked).reduce((n, k) => n + k.length, 0), p.id);
        }
    });

    test('presetFocusAreas names every code', () => {
        for (const p of CURRICULUM_PRESETS) {
            const areas = presetFocusAreas(p);
            assert.deepEqual(areas.map(a => a.code), p.codes, p.id);
            for (const a of areas) assert.notEqual(a.name, a.code, `${p.id}: ${a.code} has no focus-area name`);
        }
    });
});

describe('presets generate questions', () => {
    test('every preset makes questions for each difficulty, all from its own topics', () => {
        for (const p of CURRICULUM_PRESETS) {
            const sel = presetSelection(p);
            const topics = ALL_SUBTOPICS.filter(t => sel.selectedTopics[t]);
            const subOpsFilter = presetOps(p);
            for (const difficulty of ['Easy', 'Medium', 'Hard']) {
                const qs = generateMathsQuestions({
                    subTopics: topics, subOpsFilter, difficulty, count: 12, seed: 20261222,
                    stage: p.stage, includePath: !!p.path,
                });
                assert.ok(qs.length >= 10, `${p.id} ${difficulty}: only ${qs.length} questions`);
                for (const q of qs) assert.ok(topics.includes(q.topic), `${p.id}: ${q.topic}`);
            }
        }
    });
});

describe('curriculum presets gate (payments/config.js)', () => {
    test('is a Pro feature, shown on the Plan table and in the access panel groups', () => {
        assert.equal(FEATURE.CURRICULUM_PRESETS, 'curriculum_presets');
        assert.equal(FEATURE_MIN_TIER[FEATURE.CURRICULUM_PRESETS], TIER.PRO);
        assert.ok(FEATURE_META[FEATURE.CURRICULUM_PRESETS].label);
        assert.ok(!TIER_FEATURES[TIER.FREE].has(FEATURE.CURRICULUM_PRESETS));
        assert.ok(TIER_FEATURES[TIER.PRO].has(FEATURE.CURRICULUM_PRESETS));
        assert.ok(GROUPS.school.features.has(FEATURE.CURRICULUM_PRESETS));
    });
});
