// =============================================================
// generators/shared/measurement.js
// Measurement helpers shared by Geometry, Area, Properties of Geometrical
// Figures, Trigonometry and Pythagoras' Theorem.
// Moved unchanged from mathsQuestionGen.js (refactor step 2).
// =============================================================

// Pick measurement unit appropriate to the magnitude.
// val ≤ 10 → mm (tiny), ≤ 100 → cm (classroom), ≤ 1000 → m (room/field), else km
export function _geoUnit(maxVal) {
    if (maxVal <= 10) return 'mm';
    if (maxVal <= 100) return 'cm';
    if (maxVal <= 999) return 'm';
    return 'km';
}

export const EASY_TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25],
    [15, 20, 25], [10, 24, 26], [18, 24, 30], [20, 21, 29], [21, 28, 35], [16, 30, 34]];

// Degrees to radians (shared by the exam trigonometry modules, refactor step 8).
export const RAD = Math.PI / 180;
