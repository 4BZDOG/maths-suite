// =============================================================
// generators/shared/opPicker.js
// The older per-generator type pick: a map of sub-op key -> internal
// question-type indices. Shared by the topics that still pick this way.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 2).
// =============================================================

import { rc, ri } from '../genUtils.js';

// Helper: filter a types array.
// Returns null when no filter (use original logic),
// or an array (possibly empty) when filter is active.
export function _filterTypes(typeMap, allowedOps) {
    if (!allowedOps) return null; // null = use original ri() logic
    const types = [];
    for (const [key, indices] of Object.entries(typeMap)) {
        if (allowedOps.includes(key)) types.push(...indices);
    }
    return types; // may be empty → generator should return null
}

// Helper: pick from filtered types or fall back to ri()
export function _pickType(rng, filtered, max) {
    if (Array.isArray(filtered) && filtered.length === 0) return -1; // signals "nothing available"
    return filtered ? rc(rng, filtered) : ri(rng, 0, max);
}
