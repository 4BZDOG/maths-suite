// =============================================================
// core/stages.js — the NESA stages the suite knows about, in order.
//
// One row per stage. The stage selector in puzzle-suite.html has one radio per
// row, in this order (test/stages.test.mjs fails if they disagree), and every
// stage check in the app reads this table rather than naming a stage:
//   hasPath      the stage has the NESA 2022 Path focus areas (the "Include Path" switch)
//   reviewStage  the stage whose content this stage lists under "<stage> review"
//   hasCourses   the stage is split into courses (core/senior.js): the sidebar asks
//                for a year and a course, and lists that course's focus areas
// Whether a stage can make worksheets is not stored here: a stage is ready once
// STAGE_TOPICS (core/outcomes.js) lists at least one topic for it. Until then the
// sidebar shows its planned focus areas (core/focusAreas.js) greyed out. In a stage
// with courses the same goes for each course: getTopicsForStage(stage, course).
//
// To add a stage (Early Stage 1 …): add a row here, a radio in
// puzzle-suite.html, its outcomes in STAGE_OUTCOMES (core/outcomes.js), its
// focus areas in core/focusAreas.js, and notes in docs/stages/.
// =============================================================

export const STAGES = [
    { id: 'Stage 1', label: 'Stage 1', years: 'Yr 1–2', yearsLong: 'Years 1–2', codePrefix: 'MA1' },
    { id: 'Stage 2', label: 'Stage 2', years: 'Yr 3–4', yearsLong: 'Years 3–4', codePrefix: 'MA2' },
    { id: 'Stage 3', label: 'Stage 3', years: 'Yr 5–6', yearsLong: 'Years 5–6', codePrefix: 'MA3' },
    { id: 'Stage 4', label: 'Stage 4', years: 'Yr 7–8', yearsLong: 'Years 7–8', codePrefix: 'MA4' },
    { id: 'Stage 5', label: 'Stage 5', years: 'Yr 9–10', yearsLong: 'Years 9–10', codePrefix: 'MA5', hasPath: true, reviewStage: 'Stage 4' },
    // No codePrefix: each Stage 6 course has its own codes (MST-, MAV-, ME1- …).
    { id: 'Stage 6', label: 'Stage 6', years: 'Yr 11–12', yearsLong: 'Years 11–12', hasCourses: true },
];

/** The stage a new or unreadable selection starts on. */
export const DEFAULT_STAGE = 'Stage 4';

export const STAGE_IDS = STAGES.map(s => s.id);

/** The row for a stage id, or null. */
export function stageInfo(id) {
    return STAGES.find(s => s.id === id) ?? null;
}

/** True for a stage id in the table. */
export function isKnownStage(id) {
    return STAGE_IDS.includes(id);
}

/** A known stage id, or the default (for saved or imported state). */
export function validStage(id) {
    return isKnownStage(id) ? id : DEFAULT_STAGE;
}

/** True when the stage has the Path focus areas (and so the Include Path switch). */
export function stageHasPath(id) {
    return !!stageInfo(id)?.hasPath;
}

/** True when the stage is split into courses (core/senior.js). */
export function stageHasCourses(id) {
    return !!stageInfo(id)?.hasCourses;
}

/** The stage whose content this stage offers as review, or null. */
export function reviewStageOf(id) {
    return stageInfo(id)?.reviewStage ?? null;
}

/** Order of a stage in the table (lower stages first); -1 when unknown. */
export function stageRank(id) {
    return STAGE_IDS.indexOf(id);
}
