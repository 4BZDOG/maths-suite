// =============================================================
// core/locks.js — which locked questions may survive a regenerate.
//
// A locked question keeps its slot when the worksheet is regenerated. It is kept
// only while it still matches the current selection: same stage and Path switch
// as when it was locked, its topic still ticked, and its skill still ticked.
// Anything else is cleared, so a Stage 4 question cannot reappear under Stage 5.
// Undo and Redo bring a cleared lock back with the selection it belongs to: the
// history keeps each selection's locks (core/history.js).
// =============================================================

/** The scope a question was locked under, stored on the question as `_lockScope`. */
export function lockScopeOf({ stage, includePath }) {
    return { stage, includePath: !!includePath };
}

/**
 * True when a locked question still belongs to the current selection.
 * `subOpsFor(topic)` returns the ticked skill keys for that topic.
 * A lock with no recorded scope (made by an older version) is not kept.
 */
export function isLockInScope(q, { topics, stage, includePath, subOpsFor }) {
    const scope = q && q._lockScope;
    if (!scope) return false;
    if (scope.stage !== stage || scope.includePath !== !!includePath) return false;
    if (!topics.includes(q.topic)) return false;
    if (q.subOp && !subOpsFor(q.topic).includes(q.subOp)) return false;
    return true;
}

const BANDS = ['easy', 'medium', 'hard'];

/** The locked questions of `sets`, each with its place: [{ band, index, q }]. */
export function locksIn(sets) {
    return BANDS.flatMap(band => (sets?.[band] || [])
        .map((q, index) => ({ band, index, q }))
        .filter(({ q }) => q?._locked));
}

/**
 * Put the locked questions into freshly generated `sets` (changed in place). The locks of
 * `oldSets` keep their slots while they are in scope. `returning` holds the locks noted with
 * the selection Undo or Redo came back to: each goes to its old slot, or the next free one,
 * unless it is already on the sheet or has been unlocked since.
 * @returns {number} how many locks of `oldSets` were cleared
 */
export function carryLocks(sets, oldSets, ctx, returning = []) {
    let cleared = 0;
    for (const { band, index, q } of locksIn(oldSets)) {
        if (!sets[band]?.[index]) continue;
        if (isLockInScope(q, ctx)) sets[band][index] = q;
        else cleared++;
    }
    for (const { band, index, q } of returning) {
        const list = sets[band] || [];
        if (!q._locked || list.includes(q) || !isLockInScope(q, ctx)) continue;
        const free = (item, i) => i >= index && !item._locked;
        const slot = list.some(free) ? list.findIndex(free) : list.findIndex(item => !item._locked);
        if (slot >= 0) list[slot] = q;
    }
    return cleared;
}
