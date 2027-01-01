/**
 * What the current selection puts on a sheet: the topics that generate questions, and the
 * stage and skills behind them. Pure (reads the state it is given, no DOM), and shared by the
 * preview, the automatic title and the PDF, so all three describe the same questions.
 */
import { ALL_SUBTOPICS, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { defaultSubOpKeys, isReviewOp, isSubOpActive, isSubOpAllowed } from '../generators/subOps.js';
import { STAGE_TOPICS, getReviewTopics, getTopicsForStage, getTopicsForOutcomeCodes } from './outcomes.js';
import { courseInfo, courseLabel, reviewCourseOf } from './senior.js';
import { YEAR_11_GUIDE, hasCourseGuide } from './spectrum.js';
import { DEFAULT_STAGE, stageHasCourses } from './stages.js';

/** Ticked topics that the outcome filter (if any) lets through. */
export function tickedTopicsOf(st) {
    const ticked = Object.keys(st.selectedTopics).filter(t => st.selectedTopics[t]);
    const codes = Object.keys(st.selectedOutcomes ?? {}).filter(c => st.selectedOutcomes[c]);
    if (codes.length === 0) return ticked;
    const outcomeTopics = new Set(getTopicsForOutcomeCodes(codes, st.stage));
    return ticked.filter(t => outcomeTopics.has(t));
}

const OFFERED_TOPICS = new Set(Object.values(STAGE_TOPICS).flat());

/**
 * The ticked topics (see tickedTopicsOf) that belong to this stage (and course), in menu order.
 * Ticks kept for another stage or course don't count. A topic in no menu ('Geometry', the
 * internal umbrella) belongs to every stage.
 */
export function activeTopicsOf(st) {
    const stageTopics = new Set(getTopicsForStage(st.stage, st.course));
    const ticked = new Set(tickedTopicsOf(st));
    return ALL_SUBTOPICS.filter(t => ticked.has(t) && (stageTopics.has(t) || !OFFERED_TOPICS.has(t)));
}

/** What a Year 12 sheet adds to its course when it holds topics from the Year 11 course: ": Year 11 review". */
function reviewLabel(course, topics) {
    const earlier = reviewCourseOf(course), review = new Set(earlier ? getReviewTopics('Stage 6', course) : []), held = topics.filter(t => review.has(t)).length;
    if (!held) return '';
    return `${held === topics.length ? ':' : ' with'} Year ${courseInfo(earlier).year} review`;
}

/**
 * Which guide the foot of the sheet prints (spectrumLayout() in core/spectrum.js): the stage's, or in
 * Stage 6 the course's. Year 12 is on the HSC bands, except a sheet made only of Year 11 review topics,
 * which keeps the Year 11 grades.
 * @param {string[]} [topics]  the topics it is for (the sheet's, unless one topic is asked about)
 */
export function guideOf(st, topics = activeTopicsOf(st)) {
    const stage = st.stage ?? DEFAULT_STAGE;
    if (!stageHasCourses(stage)) return stage;
    const review = new Set(getReviewTopics(stage, st.course));
    const allReview = topics.length > 0 && topics.every(t => review.has(t));
    return hasCourseGuide(st.course) && !allReview ? st.course : YEAR_11_GUIDE;
}

/**
 * The topics, skills and stage flags of the sheet. Only skills that generate count: a Path
 * skill ticked while the Path switch is off, for example, is not on the sheet, and nor is a
 * topic left with no such skill.
 * `name` is what the sheet calls the stage: "Stage 5", or the course in a stage with courses ("Year 11 Standard").
 * @returns {{ stage: string, name: string, topics: string[], subOpLabels: string[], notes: string[], reviewOnly: boolean, hasPath: boolean, hasCore: boolean }}
 */
export function sheetContents(st) {
    const { stage, includePath } = st;
    const opsOf = (t) => {
        const keys = st.selectedSubOps?.[t] ?? defaultSubOpKeys(t, stage, includePath);
        return keys.map(k => SUB_OPS[t]?.find(op => op.key === k))
            .filter(op => op && isSubOpAllowed(op, stage, includePath, true));
    };
    const active = activeTopicsOf(st).map(t => [t, opsOf(t)]);
    const ops = active.flatMap(([, list]) => list);
    return {
        stage,
        name: stageHasCourses(stage) ? courseLabel(st.course) + reviewLabel(st.course, active.filter(([, list]) => list.length).map(([t]) => t)) : stage,
        topics: active.filter(([, list]) => list.length > 0).map(([t]) => t),
        subOpLabels: ops.map(op => op.label),
        notes: [...new Set(ops.map(op => op.note).filter(Boolean))],
        reviewOnly: ops.length > 0 && ops.every(op => isReviewOp(op, stage)),
        hasPath: ops.some(op => op.pathway === 'path' && isSubOpActive(op, stage, includePath)),
        hasCore: ops.some(op => op.pathway !== 'path'),
    };
}
