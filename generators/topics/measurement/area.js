// =============================================================
// generators/topics/measurement/area.js
// Area: the Geometry engine with areaOnly set, so every question asks for an
// area or uses one (perimeters and circumferences belong to Length).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { genGeometry } from './geometryEngine.js';

export function genArea(rng, diff, allowedOps, opts = {}) {
    return genGeometry(rng, diff, allowedOps, { ...opts, areaOnly: true });
}
