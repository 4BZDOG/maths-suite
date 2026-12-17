// =============================================================
// generators/engine/variety.js
// The variety rules that stop one page (and one set of three bands) repeating
// a question template. Pure: no rng. Moved unchanged from
// generators/mathsQuestionGen.js (refactor step 1).
// =============================================================

// Formulas that one question family covers however the clue is worded: the temperature
// formula appears as a substitution ("use F = 9C/5 + 32 to find ...") and as a rearrangement.
const FORMULA_FAMILIES = [
    { id: 'formula:temperature', re: /\\frac\{9C\}\{5\}|\\dfrac\{9\}\{5\}C/ },
];

/**
 * The question family of a clue, used to stop one question type repeating within a set. A
 * named formula is one family. Otherwise the family is the first six words of the clue, with
 * each maths span kept as its shape (digits wildcarded): the same wording with new numbers is
 * one family, while "Solve $\sin\theta = 0.5$" and "Solve $2\sin\theta + 1 = 0.5$" differ.
 */
export function questionFamily(clue) {
    const c = String(clue || '');
    const formula = FORMULA_FAMILIES.find((f) => f.re.test(c));
    if (formula) return formula.id;
    return c.replace(/\$([^$]*)\$/g, (_, m) => ' ' + m.replace(/\d+(\.\d+)?/g, '#').replace(/\s+/g, '') + ' ')
        .replace(/\d+(\.\d+)?/g, '#').split(/\s+/).filter(Boolean).slice(0, 6)
        .map((t) => t.toLowerCase().replace(/[.,:;?!]+$/, '')).join(' ');
}

/** A clue's shape: the clue with its digits wildcarded (and \square as □). */
export function clueShape(clue) {
    return clue.replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');
}

/**
 * The same sub-op with the same numbers is the same question at another tier (a sphere of
 * radius 12 at Easy and again at Medium). Such a pair is a repeat even when the wording differs.
 * Null when the clue has no numbers.
 */
export function dataKey(opKey, clue) {
    const numbers = (clue.match(/\d+(?:\.\d+)?/g) || []).join(',');
    return numbers ? `data:${opKey}:${numbers}` : null;
}

// Once the strict pass is over, up to this many questions of one shape may fill a page.
export const MAX_SAME_SHAPE = 3;

/**
 * Variety floor for one page. A "shape" is the clue with its digits wildcarded. While `strict`,
 * a page takes one question per shape and per family (or data key), and a shape or family
 * already used by an earlier band of the same set (avoidShapes / avoidFamilies) is skipped,
 * so a worksheet does not repeat a template. After that, up to MAX_SAME_SHAPE per shape may
 * fill the page, so a small pool (one sub-op, few templates) still reaches a full page.
 *
 * admit(clue, opKey, strict) records and returns true when the page can take the clue, and
 * returns false (recording nothing) otherwise. `shapes` and `families` list what was admitted,
 * in order, for the next band to avoid.
 */
export function createVarietyGuard({ avoidShapes = null, avoidFamilies = null } = {}) {
    const priorShapes = new Set(avoidShapes || []);
    const priorFamilies = new Set(avoidFamilies || []);
    const shapeCount = {};
    const familyUsed = new Set();
    const shapes = [];
    const families = [];
    const taken = (k) => k != null && (familyUsed.has(k) || priorFamilies.has(k));
    function admit(clue, opKey, strict) {
        const shape = clueShape(clue);
        const used = shapeCount[shape] || 0;
        const family = questionFamily(clue);
        const dk = dataKey(opKey, clue);
        if (strict && (taken(family) || taken(dk))) return false;
        if (priorShapes.has(shape) || (strict ? used > 0 : used >= MAX_SAME_SHAPE)) return false;
        shapeCount[shape] = used + 1;
        shapes.push(shape);
        familyUsed.add(family);
        families.push(family);
        if (dk) { familyUsed.add(dk); families.push(dk); }
        return true;
    }
    return { admit, shapes, families };
}
