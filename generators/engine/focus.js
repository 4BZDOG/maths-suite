// =============================================================
// generators/engine/focus.js — the focus area a measurement question really teaches.
//
// A question's topic pill and outcome chip come from the sub-op that made it, but a few
// ops cross focus areas: Area's "area and perimeter" and "circles" ops also ask for a
// perimeter or the distance a wheel rolls (Length), and Length's unit conversions include
// square units and hectares (Area). measurementFocus() reads the clue and the printed
// answer and returns the pill and code for what is actually asked, or null to keep the
// op's own. The generated question itself is unchanged.
// =============================================================

// Asks for a length around or along something, not an area.
const LENGTH_ASK = /perimeter|circumference|fenc|boundary|total length|walls|edging|border|how far|distance|travels? further|turns|revolutions?|rotations?/i;
// A squared or area unit in the printed answer.
const AREA_UNIT = /²|\^\{?2\}?|\bha\b|hectares?/;
// A length unit in the printed answer (and no area or volume unit).
const LENGTH_UNIT = /(?:^|[^A-Za-z])(?:mm|cm|m|km|metres?)(?![A-Za-z²³^])/;

/**
 * @param {string} topic       the SUB_OPS topic key that made the question
 * @param {string|null} opOutcome  the op's own outcome code (MA4-… or MA5-…)
 * @param {string} clue
 * @param {string} display     the printed answer
 * @returns {{ badge: string, outcome: string } | null}
 */
export function measurementFocus(topic, opOutcome, clue, display) {
    const c = String(clue || '').replace(/\{\{[a-z]+:([^{}]*)\}\}/g, '$1');
    const d = String(display || '');
    if (topic === 'Area') {
        // A perimeter or a wheel's distance: Length. "Find the area of a rectangle with perimeter 42 cm"
        // keeps Area, because its answer is an area.
        if (LENGTH_ASK.test(c) && !AREA_UNIT.test(d) && LENGTH_UNIT.test(d)) {
            return { badge: 'Length', outcome: 'MA4-LEN-C-01' };
        }
        return null;
    }
    if (topic === 'Length') {
        // A conversion of square units or hectares: Area. A perimeter found from an area keeps Length.
        if (AREA_UNIT.test(d) && !LENGTH_ASK.test(c)) {
            return { badge: 'Area', outcome: /^MA5-/.test(opOutcome || '') ? 'MA5-ARE-C-01' : 'MA4-ARE-C-01' };
        }
        return null;
    }
    return null;
}
