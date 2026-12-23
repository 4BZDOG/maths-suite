/**
 * What the current selection puts on a sheet: the topics that generate questions, and the
 * stage and skills behind them. Pure (reads the state it is given, no DOM), and shared by the
 * preview, the automatic title and the PDF, so all three describe the same questions.
 */
import { ALL_SUBTOPICS, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { defaultSubOpKeys, isReviewOp, isSubOpActive, isSubOpAllowed } from '../generators/subOps.js';
import { getTopicsForStage, getTopicsForOutcomeCodes } from './outcomes.js';

/** Ticked topics that the outcome filter (if any) lets through. */
export function tickedTopicsOf(st) {
    const ticked = Object.keys(st.selectedTopics).filter(t => st.selectedTopics[t]);
    const codes = Object.keys(st.selectedOutcomes ?? {}).filter(c => st.selectedOutcomes[c]);
    if (codes.length === 0) return ticked;
    const outcomeTopics = new Set(getTopicsForOutcomeCodes(codes, st.stage));
    return ticked.filter(t => outcomeTopics.has(t));
}

/** The ticked topics (see tickedTopicsOf) that the stage's menu offers, in menu order. */
export function activeTopicsOf(st) {
    const stageTopics = new Set(getTopicsForStage(st.stage));
    const ticked = new Set(tickedTopicsOf(st));
    return ALL_SUBTOPICS.filter(t => ticked.has(t) && stageTopics.has(t));
}

/**
 * The topics, skills and stage flags of the sheet. Only skills that generate count: a Path
 * skill ticked while the Path switch is off, for example, is not on the sheet, and nor is a
 * topic left with no such skill.
 * @returns {{ stage: string, topics: string[], subOpLabels: string[], reviewOnly: boolean, hasPath: boolean, hasCore: boolean }}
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
        topics: active.filter(([, list]) => list.length > 0).map(([t]) => t),
        subOpLabels: ops.map(op => op.label),
        reviewOnly: ops.length > 0 && ops.every(op => isReviewOp(op, stage)),
        hasPath: ops.some(op => op.pathway === 'path' && isSubOpActive(op, stage, includePath)),
        hasCore: ops.some(op => op.pathway !== 'path'),
    };
}
