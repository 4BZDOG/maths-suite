// Stage 6: courses (core/senior.js), their focus areas and outcomes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSES, SENIOR_YEARS, DEFAULT_COURSE, courseInfo, isKnownCourse, validCourse, coursesForYear, courseForYear, courseTitle } from '../core/senior.js';
import { stageHasCourses, stageHasPath, STAGE_IDS } from '../core/stages.js';
import { focusAreasForStage, plannedFocusAreas } from '../core/focusAreas.js';
import { STAGE_OUTCOMES, STAGE_TOPICS } from '../core/outcomes.js';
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

test('every course lists focus areas under each of its areas of study, and no other', () => {
    for (const c of COURSES) {
        const rows = plannedFocusAreas('Stage 6', c.id);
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

test('a Stage 6 topic needs course filtering before it is added', () => {
    // STAGE_TOPICS is per stage: a live topic here would show in every course.
    // Make getTopicsForStage() and _strandGroups() course-aware, then update this.
    assert.deepEqual(STAGE_TOPICS['Stage 6'], []);
    assert.equal(stageHasPath('Stage 6'), false);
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
