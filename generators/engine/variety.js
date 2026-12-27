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
// The people in word problems: "Finn says …" and "Amira says …" are one question.
const NAMES = /\b(?:Ava|Leo|Isla|Kai|Mia|Ravi|Zoe|Finn|Noor|Jack|Amira|Tom|Ana|Ben|Zara|Sam|Alex|Maya)\b/g;
const anyName = (s) => String(s || '').replace(NAMES, 'Name');

export function questionFamily(clue) {
    const c = anyName(clue);
    const formula = FORMULA_FAMILIES.find((f) => f.re.test(c));
    if (formula) return formula.id;
    return c.replace(/\$([^$]*)\$/g, (_, m) => ' ' + m.replace(/\d+(\.\d+)?/g, '#').replace(/\s+/g, '') + ' ')
        .replace(/\d+(\.\d+)?/g, '#').split(/\s+/).filter(Boolean).slice(0, 6)
        .map((t) => t.toLowerCase().replace(/[.,:;?!]+$/, '')).join(' ');
}

/** A clue's shape: the clue with its digits wildcarded (and \square as □). */
export function clueShape(clue) {
    return anyName(clue).replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');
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

/**
 * A question's template whatever its wording: the sub-op, the shapes of its maths spans (sorted,
 * digits wildcarded), the shape of its answer and its diagram type. "A tank holds $9000\text{ cm}^3$.
 * How many litres?" and "Convert $4000\text{ cm}^3$ into litres" are one template; the family
 * (first six words) tells them apart, so a page could print the same question five ways.
 */
export function templateSig(opKey, clue, answer, diagram) {
    // Numbers (with their sign) and single-letter pronumerals are wildcarded ($x^{3}$ and
    // $a^{-5}$ are one shape).
    const wild = (s) => String(s ?? '').replace(/-?\d+(\.\d+)?/g, '#')
        .replace(/(?<![\\A-Za-z])[A-Za-z](?![A-Za-z])/g, 'v').replace(/\s+/g, '');
    const spans = (String(clue || '').match(/\$(?:\\.|[^\\$])*\$/g) || []).map(wild).sort().join('|');
    // The answer's form only: its words (units, currency codes, "discrete") do not count.
    const form = wild(answer).replace(/[A-Za-z]+/g, '');
    const kind = diagram ? (diagram.type || diagram.kind || 'diagram') : '';
    return `sig:${opKey}:${spans}:${form}:${kind}`;
}

// Once the strict pass is over, up to this many questions of one shape may fill a page.
export const MAX_SAME_SHAPE = 3;
// In the middle pass, up to this many questions of one template (templateSig) may share a page.
export const MAX_SAME_TEMPLATE = 2;

/**
 * Variety floor for one page. A "shape" is the clue with its digits wildcarded. While `strict`,
 * a page takes one question per shape and per family (or data key), and a shape or family
 * already used by an earlier band of the same set (avoidShapes / avoidFamilies) is skipped,
 * so a worksheet does not repeat a template. After that, up to MAX_SAME_SHAPE per shape may
 * fill the page, so a small pool (one sub-op, few templates) still reaches a full page.
 *
 * admit(clue, opKey, strict, sig) records and returns true when the page can take the clue, and
 * returns false (recording nothing) otherwise. `shapes` and `families` list what was admitted,
 * in order, for the next band to avoid. With a template signature (templateSig), the strict pass
 * also takes one question per template, and `strict === 'mid'` (the pass after it) takes up to
 * MAX_SAME_TEMPLATE per template before the page falls back to the shape limit alone.
 */
// A printed page shows the first questions of a band (up to about ten). spreadPage() orders the
// band so that, in any run of PAGE_WINDOW questions, each sub-op, template (templateSig) and
// worded answer ("Parabola: it has the x² term.") appears once, and at most two are "Sam says …
// explain his error" questions, as far as the band's other questions allow. It only reorders:
// the band holds the same questions.
export const PAGE_WINDOW = 10;
const ERROR_SPOT = /\b(?:says|claims|writes|thinks|works out)\b.*\b(?:Explain|error|mistake|wrong)\b/i;

/** The spreading keys of one question: [{ key, cap }]. */
export function spreadKeys(q) {
    const keys = [{ key: `op:${q.topic}|${q.subOp}`, cap: 1 },
        { key: templateSig(q.subOp, q.clue, q.answerDisplay ?? q.answer, q.diagram), cap: 1 }];
    if (ERROR_SPOT.test(String(q.clue || ''))) keys.push({ key: 'error-spotting', cap: 2 });
    // A worded answer outside the maths (two or more words): the same one means the same idea.
    const words = String(q.answerDisplay ?? '').replace(/\$[^$]*\$/g, ' ').match(/[A-Za-z]{2,}/g) || [];
    if (words.length >= 2) keys.push({ key: `ans:${q.subOp}:${String(q.answerDisplay).trim()}`, cap: 1 });
    return keys;
}

/**
 * Reorder a band so each window of PAGE_WINDOW questions keeps to the caps in spreadKeys().
 * Greedy and stable: at each place the first remaining question that breaks no cap is taken;
 * when every one breaks a cap, the first that breaks them least (a small pool still fills its page).
 */
export function spreadPage(items, window = PAGE_WINDOW) {
    const pending = items.map((q) => ({ q, keys: spreadKeys(q) }));
    const out = [];
    while (pending.length) {
        const recent = out.slice(-(window - 1));
        const count = (k) => recent.reduce((n, r) => n + (r.keys.some(x => x.key === k) ? 1 : 0), 0);
        let best = 0, bestOver = Infinity;
        for (let i = 0; i < pending.length && bestOver > 0; i++) {
            const over = pending[i].keys.reduce((n, { key, cap }) => n + Math.max(0, count(key) - cap + 1), 0);
            if (over < bestOver) { best = i; bestOver = over; }
        }
        out.push(pending.splice(best, 1)[0]);
    }
    return out.map(r => r.q);
}

export function createVarietyGuard({ avoidShapes = null, avoidFamilies = null } = {}) {
    const priorShapes = new Set(avoidShapes || []);
    const priorFamilies = new Set(avoidFamilies || []);
    const shapeCount = {};
    const familyUsed = new Set();
    const sigCount = {};
    const shapes = [];
    const families = [];
    const taken = (k) => k != null && (familyUsed.has(k) || priorFamilies.has(k));
    // `idea` is what a question tests when two wordings test the same thing ("A shape has 6
    // straight sides" and "I have 6 sides … what am I?"): one per set while the page can fill.
    function admit(clue, opKey, strict, sig = null, idea = null) {
        const shape = clueShape(clue);
        const used = shapeCount[shape] || 0;
        const family = questionFamily(clue);
        const dk = dataKey(opKey, clue);
        const sigUsed = sig ? (sigCount[sig] || 0) : 0;
        if (strict && taken(idea)) return false;
        if (strict === true && (taken(family) || taken(dk) || (sig && (sigUsed > 0 || priorFamilies.has(sig))))) return false;
        if (strict === 'mid' && sigUsed >= MAX_SAME_TEMPLATE) return false;
        if (priorShapes.has(shape) || (strict === true ? used > 0 : used >= MAX_SAME_SHAPE)) return false;
        shapeCount[shape] = used + 1;
        if (sig) { sigCount[sig] = sigUsed + 1; if (sigUsed === 0) families.push(sig); }
        shapes.push(shape);
        familyUsed.add(family);
        families.push(family);
        if (dk) { familyUsed.add(dk); families.push(dk); }
        if (idea) { familyUsed.add(idea); families.push(idea); }
        return true;
    }
    return { admit, shapes, families };
}
