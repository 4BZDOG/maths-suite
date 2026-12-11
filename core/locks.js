// =============================================================
// core/locks.js — which locked questions may survive a regenerate.
//
// A locked question keeps its slot when the worksheet is regenerated. It is kept
// only while it still matches the current selection: same stage and Path switch
// as when it was locked, its topic still ticked, and its skill still ticked.
// Anything else is cleared, so a Stage 4 question cannot reappear under Stage 5.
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
