// test/stages.test.mjs — the stage table (core/stages.js), the planned focus
// areas of the stages with no generators yet (core/focusAreas.js), and the
// notes for them (docs/stages/). These hold the pieces of a stage together, so
// adding Stage 1 or Stage 6 later fails here until every piece is in place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { STAGES, STAGE_IDS, DEFAULT_STAGE, stageInfo, isKnownStage, validStage, stageHasPath, reviewStageOf, stageRank, stageHasCourses } from '../core/stages.js';
import { FOCUS_AREAS, focusAreasForStage, plannedFocusAreas, focusAreaForTopic, unbuiltSubtopics } from '../core/focusAreas.js';
import { STAGE_OUTCOMES, STAGE_TOPICS, STRANDS, DEFAULT_STAGE as OUTCOMES_DEFAULT, findOutcome, getOutcomesForTopics, getTopicOutcomeCodes } from '../core/outcomes.js';
import { NESA_TO_AC } from '../core/acara.js';
import { SUB_OPS, DEFAULT_OP_STAGES, isSubOpActive, isReviewOp, defaultSubOpKeys, subOpTiers } from '../generators/subOps.js';
import { sanitiseSelection } from '../core/savedSetups.js';
import { presetsForStage } from '../core/presets.js';
import { activeTopicsOf } from '../core/selection.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const html = readFileSync(join(root, 'puzzle-suite.html'), 'utf8');

test('the stage table has unique ids in teaching order, and the default is one of them', () => {
    assert.deepEqual(STAGE_IDS, ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6']);
    assert.equal(new Set(STAGE_IDS).size, STAGE_IDS.length);
    assert.ok(isKnownStage(DEFAULT_STAGE));
    assert.equal(OUTCOMES_DEFAULT, DEFAULT_STAGE, 'core/outcomes.js re-exports the same default');
    for (const s of STAGES) {
        assert.match(s.years, /^Yr \d+–\d+$/, `${s.id} years`);
        // A stage with courses has a prefix per course instead (test/stage6.test.mjs).
        if (!s.hasCourses) assert.match(s.codePrefix, /^MA\d$/, `${s.id} code prefix`);
    }
});

test('the stage selector has one radio per stage, in the table order', () => {
    const radios = [...html.matchAll(/name="stage-selector" value="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(radios, STAGE_IDS);
    for (const s of STAGES) {
        assert.ok(html.includes(`onchange="setStage('${s.id}')"`), `${s.id} radio calls setStage`);
        assert.ok(html.includes(`${s.label} <span class="stage-years">${s.years}</span>`), `${s.id} button shows its years`);
    }
});

test('stage helpers: lookups, validation, Path and review', () => {
    assert.equal(stageInfo('Stage 3').yearsLong, 'Years 5–6');
    assert.equal(stageInfo('Stage 9'), null);
    assert.equal(validStage('Stage 2'), 'Stage 2');
    assert.equal(validStage('Stage 9'), DEFAULT_STAGE);
    assert.equal(validStage(undefined), DEFAULT_STAGE);
    assert.deepEqual(STAGE_IDS.filter(stageHasPath), ['Stage 5']);
    assert.equal(reviewStageOf('Stage 5'), 'Stage 4');
    assert.equal(reviewStageOf('Stage 2'), null);
    assert.ok(stageRank('Stage 2') < stageRank('Stage 3') && stageRank('Stage 3') < stageRank('Stage 4'));
});

test('every stage has outcomes, a topic list and NESA_TO_AC entries for its codes', () => {
    for (const s of STAGE_IDS) {
        assert.ok(STAGE_OUTCOMES[s], `${s} has outcomes`);
        assert.ok(Array.isArray(STAGE_TOPICS[s]), `${s} has a STAGE_TOPICS entry`);
        assert.ok(STAGE_OUTCOMES[s].outcomes.some(o => o.code === 'MAO-WM-01' && o.appliesAll), `${s} lists Working mathematically`);
        for (const o of STAGE_OUTCOMES[s].outcomes) {
            assert.ok(Object.hasOwn(NESA_TO_AC, o.code), `${o.code} has an AC entry`);
            if (o.code !== 'MAO-WM-01' && !stageHasCourses(s)) assert.ok(o.code.startsWith(stageInfo(s).codePrefix + '-'), `${o.code} belongs to ${s}`);
            assert.ok(o.statement.length > 20 && o.statement === o.statement.trim(), `${o.code} statement`);
            assert.ok(o.contentLabel, `${o.code} has a content label`);
        }
    }
});

test('Stage 1 has the 16 NESA outcomes, Stage 2 the 20 and Stage 3 the 21, each in a focus area', () => {
    const codes = s => STAGE_OUTCOMES[s].outcomes.filter(o => !o.appliesAll).map(o => o.code);
    assert.equal(codes('Stage 1').length, 16);
    assert.equal(codes('Stage 2').length, 20);
    assert.equal(codes('Stage 3').length, 21);
    for (const s of ['Stage 1', 'Stage 2', 'Stage 3']) {
        for (const o of STAGE_OUTCOMES[s].outcomes.filter(x => !x.appliesAll)) {
            assert.match(o.code, /^MA[1-3]-(RWN|CSQ|FG|RN|AR|MR|PF|RQF|GM|2DS|3DS|NSM|DATA|CHAN)-0\d$/, o.code);
            assert.ok(o.focusArea, `${o.code} names its focus area`);
        }
    }
});

test('focus areas: unique ids, a strand, known codes, every outcome covered, sub-topics tagged', () => {
    // Stage 6 files its focus areas by course: test/stage6.test.mjs holds them.
    for (const stage of Object.keys(FOCUS_AREAS).filter(s => !stageHasCourses(s))) {
        assert.ok(isKnownStage(stage), `${stage} is in the stage table`);
        const areas = focusAreasForStage(stage);
        assert.equal(new Set(areas.map(a => a.id)).size, areas.length, `${stage} ids are unique`);
        const covered = new Set();
        for (const fa of areas) {
            assert.match(fa.id, /^s\d-[a-z0-9]+$/, fa.id);
            assert.ok(STRANDS.includes(fa.strand), `${fa.id} strand`);
            assert.ok(fa.codes.length > 0, `${fa.id} has codes`);
            for (const c of fa.codes) {
                const o = STAGE_OUTCOMES[stage].outcomes.find(x => x.code === c);
                assert.ok(o, `${fa.id}: ${c} is a ${stage} outcome`);
                assert.equal(o.focusArea, fa.name, `${c} is filed under ${fa.name}`);
                covered.add(c);
            }
            assert.ok(fa.subtopics.length >= 3, `${fa.id} lists its sub-topics`);
            for (const st of fa.subtopics) {
                assert.ok(fa.codes.includes(st.code), `${fa.id}: "${st.label}" uses one of its codes`);
                assert.ok(st.label.length > 3 && !/[<>]/.test(st.label), `${fa.id}: "${st.label}"`);
            }
            for (const c of fa.codes) assert.ok(fa.subtopics.some(st => st.code === c), `${fa.id}: ${c} has a sub-topic`);
            if (fa.topic) assert.ok(STAGE_TOPICS[stage].includes(fa.topic), `${fa.id} links to a live ${stage} topic`);
        }
        const all = STAGE_OUTCOMES[stage].outcomes.filter(o => !o.appliesAll).map(o => o.code);
        assert.deepEqual(all.filter(c => !covered.has(c)), [], `${stage}: every outcome sits in a focus area`);
    }
});

test('a stage with no live topics lists planned focus areas, so the sidebar is never empty', () => {
    for (const s of STAGE_IDS) {
        if (STAGE_TOPICS[s].length === 0) assert.ok(plannedFocusAreas(s).length > 0, `${s} shows planned focus areas`);
    }
    // Five topics now answer five focus areas in each primary stage.
    assert.equal(plannedFocusAreas('Stage 1').length, 0);
    assert.equal(plannedFocusAreas('Stage 2').length, 0);
    assert.equal(plannedFocusAreas('Stage 3').length, 0);
    assert.deepEqual(plannedFocusAreas('Stage 4'), []);
});

test('the notes in docs/stages/ have a section for every focus area and every sub-topic', () => {
    for (const stage of Object.keys(FOCUS_AREAS)) {
        const file = join(root, 'docs', 'stages', `stage-${stage.split(' ')[1]}.md`);
        assert.ok(existsSync(file), `${file} exists`);
        const md = readFileSync(file, 'utf8');
        for (const fa of focusAreasForStage(stage)) {
            assert.ok(md.includes(`\n## ${fa.id}: ${fa.name}\n`), `${stage} notes: section for ${fa.id}`);
            const section = md.slice(md.indexOf(`## ${fa.id}:`)).split(/\n## /)[0];
            for (const st of fa.subtopics) assert.ok(section.includes(`\n### ${st.label}\n`), `${fa.id} notes: "${st.label}"`);
        }
    }
});

test('a primary stage offers only its own topics\' question types, and none is review there', () => {
    assert.deepEqual([...DEFAULT_OP_STAGES], ['Stage 4', 'Stage 5']);
    for (const stage of ['Stage 1', 'Stage 2', 'Stage 3']) {
        for (const [topic, ops] of Object.entries(SUB_OPS)) {
            if (STAGE_TOPICS[stage].includes(topic)) continue;
            for (const op of ops) {
                assert.equal(isSubOpActive(op, stage, true), false, `${topic}/${op.key} is not offered in ${stage}`);
                assert.equal(isReviewOp(op, stage), false, `${topic}/${op.key} is not review in ${stage}`);
            }
            assert.deepEqual(defaultSubOpKeys(topic, stage, false), [], `${topic} ticks nothing in ${stage}`);
            assert.deepEqual(subOpTiers(topic, stage, true), { core: [], path: [], review: [] });
        }
    }
});

test('review content: Stage 5 still sees Stage 4 review ops and outcomes', () => {
    const review = Object.values(SUB_OPS).flat().filter(op => isReviewOp(op, 'Stage 5'));
    assert.ok(review.length > 20, 'Stage 4 ops show as review in Stage 5');
    assert.ok(review.every(op => op.stages.includes('Stage 4') && !op.stages.includes('Stage 5')));
    assert.equal(findOutcome('MA4-INT-C-01', 'Stage 5')?.review, true);
    assert.equal(findOutcome('MA4-INT-C-01', 'Stage 3'), null, 'Stage 3 has no review stage');
    assert.equal(findOutcome('MA3-RN-01', 'Stage 3')?.focusArea, 'Represents numbers');
    assert.ok(getOutcomesForTopics(['Integers'], 'Stage 5').some(o => o.code === 'MA4-INT-C-01' && o.review));
});

test('a stage with no topics puts nothing on the sheet, even with Stage 4 topics still ticked', () => {
    const st = { stage: 'Stage 2', includePath: false, selectedTopics: { Integers: true, Fractions: true }, selectedSubOps: {}, selectedOutcomes: {} };
    assert.deepEqual(activeTopicsOf(st), []);
    assert.deepEqual(activeTopicsOf({ ...st, stage: 'Stage 4' }), ['Integers', 'Fractions']);
});

test('saved setups accept Stages 1 to 3, with their codes, and still refuse an unknown stage', () => {
    const base = { selectedTopics: {}, selectedSubOps: {}, selectedOutcomes: { 'MA1-RWN-01': true, 'MA2-RN-01': true, 'MA3-2DS-03': false }, includePath: true };
    const s2 = sanitiseSelection({ ...base, stage: 'Stage 2' });
    assert.ok(s2, 'Stage 2 setup is kept');
    assert.equal(s2.includePath, false, 'Path is a Stage 5 switch');
    assert.deepEqual(s2.selectedOutcomes, { 'MA1-RWN-01': true, 'MA2-RN-01': true, 'MA3-2DS-03': false });
    assert.equal(sanitiseSelection({ ...base, stage: 'Stage 9' }), null);
});

test('Stages 1 to 3 have no curriculum presets yet', () => {
    assert.deepEqual(presetsForStage('Stage 1'), []);
    assert.deepEqual(presetsForStage('Stage 2'), []);
    assert.deepEqual(presetsForStage('Stage 3'), []);
    assert.ok(presetsForStage('Stage 4').length > 0);
});

test('an imported config keeps a known stage and drops an unknown one', async () => {
    const { sanitizeImportedState } = await import('../core/state.js');
    assert.equal(sanitizeImportedState({ stage: 'Stage 3', settings: {} }).stage, 'Stage 3');
    assert.equal(sanitizeImportedState({ stage: 'Stage 9', settings: {} }).stage, undefined);
    assert.equal(sanitizeImportedState({ stage: '<img src=x>', settings: {} }).stage, undefined);
});

test('the empty preview says a mapped stage is coming soon, and asks for topics elsewhere', async () => {
    const { renderProblemSet } = await import('../renderers/problemSet.js');
    const box = { innerHTML: '' };
    renderProblemSet(box, [], { stage: 'Stage 9' }, 'Easy');
    assert.match(box.innerHTML, /Stage 9 questions are coming soon/);
    renderProblemSet(box, [], { stage: 'Stage 4' }, 'Easy');
    assert.match(box.innerHTML, /Select topics and click Generate/);
});

test('a built focus area names a live topic whose question types make its sub-topics, in that stage', () => {
    for (const stage of Object.keys(FOCUS_AREAS)) {
        for (const fa of focusAreasForStage(stage).filter(f => f.topic)) {
            assert.ok(STAGE_TOPICS[stage].includes(fa.topic), `${fa.id}: ${fa.topic} is a ${stage} topic`);
            assert.equal(focusAreaForTopic(stage, fa.topic), fa, `${fa.id}: one focus area per topic in ${stage}`);
            const ops = SUB_OPS[fa.topic] || [];
            const built = fa.subtopics.filter(st => st.ops?.length);
            assert.ok(built.length > 0, `${fa.id}: at least one sub-topic is built`);
            for (const st of built) {
                for (const key of st.ops) {
                    const op = ops.find(o => o.key === key);
                    assert.ok(op, `${fa.id}: "${st.label}" names ${key}, an op of ${fa.topic}`);
                    assert.ok(isSubOpActive(op, stage, false), `${fa.id}: ${key} is offered in ${stage}`);
                }
            }
            // Every op the topic offers in this stage makes at least one listed sub-topic.
            for (const op of ops.filter(o => isSubOpActive(o, stage, false))) {
                assert.ok(built.some(st => st.ops.includes(op.key)), `${fa.id}: ${op.key} is listed under a sub-topic`);
            }
            for (const code of getTopicOutcomeCodes(fa.topic, stage)) assert.ok(fa.codes.includes(code), `${fa.id}: ${code} is one of its codes`);
            assert.ok(unbuiltSubtopics(fa).every(st => !st.ops), `${fa.id}: unbuilt sub-topics have no ops`);
        }
    }
});
