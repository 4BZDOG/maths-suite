// =============================================================
// test/regression/rules.mjs — the output rules the regression sweep enforces.
//
// Pure predicates only (no jsPDF, no DOM), so the sweep and the generator
// tests can share one definition of each rule.
// =============================================================

// ---- "Give your answer to the nearest cent." ----------------------------------
// The note is for decimal-currency answers only (AUD, USD, NZD, EUR, or a dollar
// sign in the maths). It must not appear on stem-and-leaf scores, distances in
// km, yen or pence (GBP), or exact statistics (median, mode, range).
const CENT_CURRENCY = /AUD|USD|NZD|EUR|\\\$/;
const NO_CENTS = /JPY|GBP|¥/;
const EXACT_STAT = /\b(median|mode|range)\b/;

/** A reason the "nearest cent" note is wrong for this question, or null when it is right or absent. */
export function centNoteProblem(q) {
    if (!/to the nearest cent\./.test(q.clue)) return null;
    // The answer's own currency decides it (a conversion from GBP to AUD is still cents).
    const ans = q.answerDisplay || '';
    const money = /\\\$/.test(q.clue) || CENT_CURRENCY.test(ans);
    if (!money) return 'no currency';
    if (NO_CENTS.test(ans)) return 'non-cent currency';
    if (EXACT_STAT.test(q.clue)) return 'exact statistic';
    return null;
}

// ---- Template shape --------------------------------------------------------------
// The generator's "shape" of a clue: digits wildcarded (mirrors the dispatcher in
// generators/mathsQuestionGen.js, which allows at most MAX_SAME_SHAPE per band).
export function shapeKey(clue) {
    return String(clue).replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');
}

// ---- Raw tokens ------------------------------------------------------------------
// Markup or notation that should never reach a printed or on-screen page.
export const RAW_TOKENS = [
    { id: 'cue-markup',     re: /\{\{|\}\}/,                               why: 'semantic cue markup {{…}} printed' },
    { id: 'latex-leak',     re: /\\[a-zA-Z]{2,}/,                          why: 'LaTeX command printed as text' },
    { id: 'bold-marker',    re: /\*\*/,                                    why: 'bold marker ** printed' },
    { id: 'html-tag',       re: /<\/?(?:b|i|u|em|strong|span|sup|sub|div|p)\b[^>]*>/i, why: 'HTML tag printed as text' },
    { id: 'raw-subscript',  re: /(?<![A-Za-z\\])[A-Za-z]_\d/,              why: 'raw underscore subscript (Q_1)' },
    { id: 'plus-zero',      re: /\+ 0(?![.\d])/,                           why: 'a "+ 0" term' },
    { id: 'missing-space-x', re: /\S×/,                                    why: 'no space before × (4× 5)' },
];

/** The ids of every raw-token pattern found in `text`. */
export function rawTokenIds(text) {
    const s = String(text);
    return RAW_TOKENS.filter(t => t.re.test(s)).map(t => t.id);
}

/** Visible text of an HTML string (tags removed, entities left alone). */
export function htmlText(html) {
    return String(html).replace(/<[^>]*>/g, ' ');
}

// ---- Triangles ---------------------------------------------------------------------
// A triangle with sides a, b and c exists only when each side is shorter than the
// other two added together. Checked on the diagram data the figure is drawn from.
export function triangleProblem(diagram) {
    if (!diagram) return null;
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    if (diagram.type === 'general-triangle') {
        const s = diagram.sides || {};
        const [a, b, c] = [num(s.a), num(s.b), num(s.c)];
        if (a == null || b == null || c == null) return null;
        if (a <= 0 || b <= 0 || c <= 0) return `side not positive (${a}, ${b}, ${c})`;
        if (!(a + b > c && a + c > b && b + c > a)) return `triangle inequality fails for sides ${a}, ${b}, ${c}`;
    }
    if (diagram.type === 'right-triangle') {
        const [a, b, c] = [num(diagram.a), num(diagram.b), num(diagram.c)];
        if (a == null || b == null || c == null) return null;
        if (!(c > a && c > b && a > 0 && b > 0)) return `hypotenuse not the longest side (${a}, ${b}, ${c})`;
    }
    return null;
}
