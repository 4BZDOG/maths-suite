// =============================================================
// generators/topics/measurement/area.js
// Area: the Geometry engine with an area-only circle option
// (circumference belongs to Length).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { genGeometry } from './geometryEngine.js';

// "Area" topic: same engine as Geometry, but its circle option is area-only (circumference belongs to Length).
export function genArea(rng, diff, allowedOps, opts = {}) {
    return genGeometry(rng, diff, allowedOps, { ...opts, circleOnly: 'area' });
}
