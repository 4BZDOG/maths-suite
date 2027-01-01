// =============================================================
// core/openCourse.js — which Stage 6 courses can be chosen.
//
// A course can be chosen once one of its focus areas names a topic (core/focusAreasSenior.js),
// so it opens by itself when its first questions are registered. Until then the picker shows
// it greyed out, and a saved or imported choice of it lands on the nearest course that is open.
// =============================================================

import { courseInfo, courseForYear, courseLabel, coursesForYear, isKnownCourse, DEFAULT_COURSE } from './senior.js';
import { focusAreasForStage } from './focusAreas.js';

/** True when at least one focus area of the course makes questions. */
export function courseHasQuestions(id) {
    return focusAreasForStage('Stage 6', id).some(fa => fa.topic);
}

// Where a student of a closed course would look first: the course below it, in the same year.
const BELOW = { ext2: ['ext1', 'advanced'], ext1: ['advanced'] };

/** `id` when it can be chosen, else the nearest open course of its year (Standard at the last). */
export function openCourse(id) {
    if (!isKnownCourse(id)) return DEFAULT_COURSE;
    if (courseHasQuestions(id)) return id;
    const { year, family } = courseInfo(id), here = coursesForYear(year).filter(c => courseHasQuestions(c.id));
    const below = (BELOW[family] ?? []).map(f => here.find(c => c.family === f)).find(Boolean);
    return below?.id ?? courseForYear(DEFAULT_COURSE, year);
}

/** Why the course on screen is not the one asked for, or '' when it is. */
export function movedCourseNote(asked, got) {
    return isKnownCourse(asked) && asked !== got ? `${courseLabel(asked)} has no questions, so this is ${courseInfo(got).name}.` : '';
}
