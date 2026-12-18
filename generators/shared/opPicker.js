// =============================================================
// generators/shared/opPicker.js
// The older per-generator type pick: a map of sub-op key -> internal
// question-type indices. Shared by the topics that still pick this way.
// Moved from generators/mathsQuestionGen.js (refactor step 2); the
// unused null-allowedOps path went in step 5.
// =============================================================

import { rc } from '../genUtils.js';

// Helper: the internal question types that the allowed sub-ops map to.
// allowedOps is always an array (the dispatcher passes [key]); the result
// may be empty, and then _pickType() returns -1.
export function _filterTypes(typeMap, allowedOps) {
    const types = [];
    for (const [key, indices] of Object.entries(typeMap)) {
        if (allowedOps.includes(key)) types.push(...indices);
    }
    return types; // may be empty → generator should return null
}

// Helper: pick one of the filtered types, or -1 when there are none.
export function _pickType(rng, filtered) {
    if (filtered.length === 0) return -1; // signals "nothing available"
    return pickOp(rng, filtered);
}

// Pick one of a list of sub-ops (or question types), drawing a random number
// only when there is a real choice. The dispatcher asks for one sub-op at a
// time, so a list of one is the usual case and costs no draw (step 6b).
export function pickOp(rng, list) {
    return list.length === 1 ? list[0] : rc(rng, list);
}
