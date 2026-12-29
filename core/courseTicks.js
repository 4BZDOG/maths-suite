// core/courseTicks.js — ticks for the topics that two Stage 6 courses both list.
//
// Year 12 Standard lists the Year 11 topics as review (`reviews` in core/senior.js). A topic has
// one tick in the state, so each course's own ticks for the shared topics are put aside here when
// it is left and given back on return. st.sharedTicks: { [course]: { [topic]: [ticked, question types] } }.

import { getReviewTopics, getTopicsForStage } from './outcomes.js';
import { reviewCourseOf, isKnownCourse } from './senior.js';

const STAGE = 'Stage 6';

/** Moves st (selectedTopics, selectedSubOps, sharedTicks) from one course's shared ticks to another's. */
export function swapSharedTicks(st, from, to) {
    const was = new Set(getTopicsForStage(STAGE, from)), is = new Set(getTopicsForStage(STAGE, to));
    const shared = new Set([from, to].flatMap(c => getReviewTopics(STAGE, c)));
    st.sharedTicks ??= {};
    for (const t of shared) {
        if (was.has(t)) (st.sharedTicks[from] ??= {})[t] = [st.selectedTopics[t] ?? null, st.selectedSubOps[t] ?? null];
        if (!is.has(t)) continue;
        // On a first visit the review starts unticked: an explicit empty list, because no list means
        // the default, every question type. A course that lists the topic as its own keeps what is there.
        const kept = st.sharedTicks[to]?.[t] ?? (reviewCourseOf(to) ? [false, []] : null);
        if (!kept) continue;
        for (const [store, v] of [[st.selectedTopics, kept[0]], [st.selectedSubOps, kept[1]]]) {
            if (v == null) delete store[t]; else store[t] = v;
        }
    }
    return st;
}

/** A saved session from before courses listed review topics: its Year 11 ticks were Year 11's own. */
export function splitSavedTicks(saved) {
    const earlier = reviewCourseOf(saved.course);
    if (!earlier || saved.sharedTicks) return saved;
    return swapSharedTicks({ ...saved, selectedTopics: { ...saved.selectedTopics }, selectedSubOps: { ...saved.selectedSubOps } }, earlier, saved.course);
}

/** sharedTicks as read from storage, with anything malformed left out. */
export function validSharedTicks(raw) {
    const out = {};
    for (const [course, topics] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
        if (!isKnownCourse(course) || !topics || typeof topics !== 'object') continue;
        out[course] = Object.fromEntries(Object.entries(topics).filter(([, v]) => Array.isArray(v) && v.length === 2 && (v[1] === null || Array.isArray(v[1]))));
    }
    return out;
}
