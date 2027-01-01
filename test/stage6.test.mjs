// Stage 6: courses (core/senior.js), their focus areas and outcomes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { courseHasQuestions, openCourse, movedCourseNote } from '../core/openCourse.js';
import { COURSES, SENIOR_YEARS, DEFAULT_COURSE, courseInfo, isKnownCourse, validCourse, coursesForYear, courseForYear, courseTitle } from '../core/senior.js';
import { stageHasCourses, stageHasPath, STAGE_IDS } from '../core/stages.js';
import { splitSavedTicks, swapSharedTicks, validSharedTicks } from '../core/courseTicks.js';
import { focusAreasForStage } from '../core/focusAreas.js';
import { STAGE_OUTCOMES, STAGE_TOPICS, TOPIC_STRAND_MAP, getTopicsForStage, getReviewTopics, getTopicOutcomeCodes } from '../core/outcomes.js';
import { activeTopicsOf, sheetContents } from '../core/selection.js';
import { sourceLabel } from '../core/autoTitle.js';
import { snapshotFrom, restoreInto, snapshotsEqual } from '../core/historyCore.js';
import { sanitiseSelection } from '../core/savedSetups.js';
import { sanitizeImportedState } from '../core/state.js';

const OUTCOMES = STAGE_OUTCOMES['Stage 6'].outcomes;
const ROWS = focusAreasForStage('Stage 6');

test('only Stage 6 is split into courses', () => {
    assert.deepEqual(STAGE_IDS.filter(stageHasCourses), ['Stage 6']);
});

test('each year has its courses; Extension 2 is Year 12 only', () => {
    assert.deepEqual(SENIOR_YEARS.map(y => y.year), [11, 12]);
    assert.deepEqual(coursesForYear(11).map(c => c.name), ['Standard', 'Advanced', 'Extension 1', 'Numeracy', 'Life Skills']);
    assert.deepEqual(coursesForYear(12).map(c => c.name), ['Standard 1', 'Standard 2', 'Advanced', 'Extension 1', 'Extension 2', 'Numeracy', 'Life Skills']);
    assert.equal(new Set(COURSES.map(c => c.id)).size, COURSES.length);
});

test('course ids are validated and switching year keeps the subject', () => {
    assert.ok(isKnownCourse(DEFAULT_COURSE));
    assert.equal(validCourse('nope'), DEFAULT_COURSE);
    assert.equal(courseInfo('nope'), null);
    assert.equal(courseForYear('adv-11', 12), 'adv-12');
    assert.equal(courseForYear('std-11', 12), 'std2-12');
    assert.equal(courseForYear('std1-12', 11), 'std-11');
    assert.equal(courseForYear('ext2-12', 11), 'ext1-11');
    assert.equal(courseForYear('ls-12', 11), 'ls-11');
    assert.equal(courseForYear('num-11', 12), 'num-12');
    assert.equal(courseForYear('ext1-11', 11), 'ext1-11');
    assert.equal(courseTitle('std2-12'), 'Year 12 Mathematics Standard 2');
});

test('a course can be chosen once it has questions, and a closed one leads to the nearest open course', () => {
    for (const c of COURSES) {
        assert.equal(courseHasQuestions(c.id), getTopicsForStage('Stage 6', c.id).length > 0, c.id);
        const got = openCourse(c.id);
        assert.ok(courseHasQuestions(got), `${c.id} leads to ${got}`);
        assert.equal(courseInfo(got).year, c.year, `${c.id} keeps its year`);
        if (courseHasQuestions(c.id)) assert.equal(got, c.id);
        assert.equal(movedCourseNote(c.id, got) === '', got === c.id, c.id);
    }
    assert.equal(openCourse('num-12'), 'std2-12');
    assert.equal(openCourse('nope'), DEFAULT_COURSE);
    assert.equal(movedCourseNote('num-11', openCourse('num-11')), 'Year 11 Numeracy has no questions, so this is Standard.');
});

test('every course lists focus areas under each of its areas of study, and no other', () => {
    for (const c of COURSES) {
        const rows = focusAreasForStage('Stage 6', c.id);
        assert.deepEqual([...new Set(rows.map(r => r.strand))].sort(), [...c.areas].sort(), c.id);
    }
});

test('every focus area names known courses and real outcomes', () => {
    assert.equal(new Set(ROWS.map(r => r.id)).size, ROWS.length);
    const codes = new Set(OUTCOMES.map(o => o.code));
    for (const fa of ROWS) {
        assert.match(fa.id, /^s6-[a-z0-9-]+$/);
        assert.ok(fa.courses.length && fa.courses.every(isKnownCourse), `${fa.id} courses`);
        for (const code of fa.codes) assert.ok(codes.has(code), `${fa.id}: ${code}`);
        assert.ok(fa.subtopics.length >= 3, `${fa.id} sub-topics`);
        for (const st of fa.subtopics) assert.ok(fa.codes.includes(st.code), `${fa.id}: ${st.label}`);
        for (const code of fa.codes) assert.ok(fa.subtopics.some(st => st.code === code), `${fa.id}: ${code} has a sub-topic`);
    }
});

test('every Stage 6 outcome is taught by a focus area, apart from those that run across them', () => {
    const taught = new Set(ROWS.flatMap(r => r.codes));
    for (const o of OUTCOMES) {
        assert.ok(o.contentLabel && o.statement.length > 20, o.code);
        if (!o.appliesAll && !o.general) assert.ok(taught.has(o.code), `${o.code} is in a focus area`);
    }
});

test('a Stage 6 topic shows only in the courses whose focus area names it, or that review it', () => {
    assert.equal(stageHasPath('Stage 6'), false);
    assert.equal(new Set(STAGE_TOPICS['Stage 6']).size, STAGE_TOPICS['Stage 6'].length);
    for (const c of COURSES) {
        const live = ROWS.filter(fa => fa.topic && fa.courses.includes(c.id));
        assert.deepEqual(getTopicsForStage('Stage 6', c.id), [...live.map(fa => fa.topic), ...getReviewTopics('Stage 6', c.id)], c.id);
        for (const fa of live) {
            assert.equal(TOPIC_STRAND_MAP[fa.topic], fa.strand, fa.topic);
            assert.deepEqual(getTopicOutcomeCodes(fa.topic, 'Stage 6'), fa.codes, `${fa.topic} codes`);
        }
    }
    assert.deepEqual(getTopicsForStage('Stage 4', 'std-11'), STAGE_TOPICS['Stage 4'], 'a course means nothing to another stage');
});

test('the ticks of another course or stage put nothing on the sheet', () => {
    const topic = getTopicsForStage('Stage 6', 'std-11')[0];
    const st = { stage: 'Stage 6', course: 'std-11', includePath: false, selectedTopics: { [topic]: true, Integers: true }, selectedSubOps: {}, selectedOutcomes: {} };
    assert.deepEqual(activeTopicsOf(st), [topic]);
    assert.deepEqual(activeTopicsOf({ ...st, course: 'adv-11' }).filter(t => t === topic), []);
    assert.deepEqual(activeTopicsOf({ ...st, stage: 'Stage 4' }), ['Integers']);
    assert.equal(sheetContents(st).name, 'Year 11 Standard');
    assert.match(sourceLabel(sheetContents(st)), /^Year 11 Standard · /);
    // A Year 12 sheet says when its topics come from Year 11.
    const y12 = (topics) => sheetContents({ ...st, course: 'std2-12', selectedTopics: Object.fromEntries(topics.map(t => [t, true])) }).name;
    assert.equal(y12(['Std 11 Formulas']), 'Year 12 Standard 2: Year 11 review');
    assert.equal(y12(['Std 11 Formulas', 'Std 2 Algebra']), 'Year 12 Standard 2 with Year 11 review');
    assert.equal(y12(['Std 2 Algebra']), 'Year 12 Standard 2');
});

test('a Year 12 course lists the Year 11 topics as review, on one sheet with its own', () => {
    for (const [course, before, name] of [['std1-12', 'std-11', 'Standard'], ['std2-12', 'std-11', 'Standard'], ['adv-12', 'adv-11', 'Advanced'], ['ext1-12', 'ext1-11', 'Extension 1']]) {
        const year11 = getTopicsForStage('Stage 6', before);
        assert.deepEqual(getReviewTopics('Stage 6', course), year11, course);
        const own = getTopicsForStage('Stage 6', course)[0];
        const st = { stage: 'Stage 6', course, includePath: false, selectedTopics: { [own]: true, [year11[0]]: true }, selectedSubOps: {}, selectedOutcomes: {} };
        assert.deepEqual(sheetContents(st).topics.sort(), [own, year11[0]].sort(), course);
        assert.match(sheetContents(st).name, new RegExp(`^Year 12 ${name}`));
    }
    for (const c of ['std-11', 'adv-11', 'num-12']) assert.deepEqual(getReviewTopics('Stage 6', c), [], c);
    assert.deepEqual(getReviewTopics('Stage 4', 'std2-12'), [], 'a course means nothing to another stage');
});

test('a topic two courses list is ticked in each on its own', () => {
    const t = getReviewTopics('Stage 6', 'std2-12')[0], own = getTopicsForStage('Stage 6', 'std2-12')[0];
    const st = { course: 'std-11', selectedTopics: { [t]: true, [own]: true }, selectedSubOps: { [t]: ['speed'] }, sharedTicks: {} };
    swapSharedTicks(st, 'std-11', 'std2-12');
    assert.deepEqual([st.selectedTopics[t], st.selectedSubOps[t], st.selectedTopics[own]], [false, [], true], 'review starts unticked');
    st.selectedTopics[t] = true; st.selectedSubOps[t] = ['bac'];
    st.sharedTicks = validSharedTicks(JSON.parse(JSON.stringify(st.sharedTicks)));   // a reload
    swapSharedTicks(st, 'std2-12', 'std-11');
    assert.deepEqual([st.selectedTopics[t], st.selectedSubOps[t]], [true, ['speed']], 'Year 11 as it was');
    swapSharedTicks(st, 'std-11', 'std2-12');
    assert.deepEqual([st.selectedTopics[t], st.selectedSubOps[t]], [true, ['bac']], 'Year 12 as it was');

    const old = splitSavedTicks({ course: 'std1-12', selectedTopics: { [t]: true }, selectedSubOps: {} });
    assert.deepEqual([old.selectedTopics[t], old.sharedTicks['std-11'][t]], [false, [true, null]], 'a session saved before this');
    assert.deepEqual(validSharedTicks({ nope: {}, 'std-11': { a: 1, b: [true, null] } }), { 'std-11': { b: [true, null] } });
});

test('a sheet with alcohol or dosage questions says that they are exercises', () => {
    const st = { stage: 'Stage 6', course: 'std-11', includePath: false, selectedTopics: { 'Std 11 Formulas': true }, selectedOutcomes: {} };
    const head = (ops) => sourceLabel(sheetContents({ ...st, selectedSubOps: { 'Std 11 Formulas': ops } }));
    assert.match(head(['bac']), /exercises, not advice$/);
    assert.match(head(['medication', 'speed']), /exercises, not advice$/);
    assert.doesNotMatch(head(['speed']), /advice/);
    assert.doesNotMatch(sourceLabel(sheetContents({ ...st, selectedSubOps: {} }), 60), /advice/, 'the footer has no room for it');
});

test('the course is part of undo, saved setups and imported config', () => {
    const st = { selectedTopics: {}, selectedSubOps: {}, selectedOutcomes: {}, questionsPerSet: 1, stage: 'Stage 6', course: 'ext2-12', includePath: false };
    const snap = snapshotFrom(st);
    assert.equal(snap.course, 'ext2-12');
    assert.ok(!snapshotsEqual(snap, { ...snap, course: 'adv-12' }));
    const other = { ...st, selectedTopics: {}, selectedOutcomes: {}, course: 'adv-11' };
    restoreInto(other, snap);
    assert.equal(other.course, 'ext2-12');

    assert.equal(sanitiseSelection({ stage: 'Stage 6', selectedTopics: {}, course: 'ls-12' }).course, 'ls-12');
    assert.equal(sanitiseSelection({ stage: 'Stage 4', selectedTopics: {}, course: 'ls-12' }).course, undefined);

    assert.equal(sanitizeImportedState({ stage: 'Stage 6', course: 'num-11' }).course, 'num-11');
    assert.equal(sanitizeImportedState({ stage: 'Stage 6', course: '<b>' }).course, undefined);
});

test('the sidebar has both year radios', () => {
    const html = readFileSync(new URL('../puzzle-suite.html', import.meta.url), 'utf8');
    for (const y of SENIOR_YEARS) {
        assert.match(html, new RegExp(`name="course-year" value="${y.year}"[^>]*>\\s*<span>${y.label} <span class="stage-years">${y.tag}</span></span>`));
    }
});
