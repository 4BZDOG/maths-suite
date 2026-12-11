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

// ---- Grammar and format (testing skill, Stage 2) ----------------------------------
// "a" before a number whose first sound is a vowel: eight, eleven, eighteen, eighty, eight hundred.
const A_BEFORE_VOWEL_NUMBER = /\ba \$?(?:8|11|18|80|800)\b/i;
export function articleProblem(clue) {
    const m = A_BEFORE_VOWEL_NUMBER.exec(String(clue));
    return m ? `"${m[0]}" should be "an…"` : null;
}

// Sharing in a ratio: the answer is a quantity per person, not a colon ratio, and the
// ratio itself is in simplest form with unequal parts.
const SHARE_WORD = /\b(share|shares|shared|sharing|divide|divided|split)\b/i;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export function ratioShareProblem(q) {
    const clue = String(q.clue).replace(/\$/g, ''), ans = String(q.answerDisplay ?? '').replace(/\$/g, '');
    if (!SHARE_WORD.test(clue) || !/in the ratio/i.test(clue)) return null;
    if (/\d\s*:\s*\d/.test(ans)) return `ratio printed as the answer "${ans}" (give each share)`;
    // Every part of the ratio after "in the ratio", e.g. "4 : 8 : 8" (not just the first two).
    const r = /(\d+(?:\s*:\s*\d+)+)/.exec(clue.slice(clue.search(/in the ratio/i)));
    if (!r) return null;
    const parts = r[1].split(':').map((s) => Number(s.trim()));
    if (parts.every((p) => p === parts[0])) return `equal ratio parts ${parts.join(' : ')}`;
    if (parts.reduce(gcd) !== 1) return `ratio ${parts.join(' : ')} is not in simplest form`;
    return null;
}

// Matchsticks: a k-sided shape uses k matchsticks, and each shape added beside the last
// shares one side, so n shapes use (k − 1)n + 1. "1 square = 6" is never right.
const POLYGON_SIDES = { triangles: 3, squares: 4, pentagons: 5, hexagons: 6, octagons: 8 };
export function matchstickProblem(q) {
    const clue = String(q.clue);
    if (!/matchstick/i.test(clue)) return null;
    const shape = /Joined (\w+)/i.exec(clue);
    const k = shape && POLYGON_SIDES[shape[1].toLowerCase()];
    if (!k) return null;
    const first = /1 shape uses \$?(\d+)/.exec(clue), second = /2 use \$?(\d+)/.exec(clue);
    if (first && Number(first[1]) !== k) return `1 ${shape[1]} shape uses ${first[1]} matchsticks, not ${k}`;
    if (second && Number(second[1]) !== 2 * k - 1) return `2 shapes use ${second[1]} matchsticks, not ${2 * k - 1}`;
    const ans = String(q.answerDisplay ?? '');
    if (ans && !new RegExp(`T\\s*=\\s*${k - 1}n\\s*\\+\\s*1`).test(ans)) return `rule "${ans}" should be T = ${k - 1}n + 1`;
    return null;
}

// Histograms: discrete counts are a column graph with gaps; grouped intervals are a histogram with none.
export function histogramProblem(diagram) {
    if (!diagram || diagram.type !== 'histogram' || !Array.isArray(diagram.bins)) return null;
    const grouped = diagram.bins.some(b => /\d\s*[–-]\s*-?\d/.test(String(b.label)));
    if (!grouped && !diagram.gapped) return 'discrete counts drawn as a histogram (no gaps)';
    if (grouped && diagram.gapped) return 'grouped intervals drawn as a column graph (with gaps)';
    return null;
}

// Maths delimiters: an odd number of $ means one is missing, and a $ placed inside a number
// ("60$,000") means a span was cut in the wrong place. An escaped \$ is currency, not a delimiter.
export function splitDelimiterProblem(clue) {
    const s = String(clue).replace(/\\\$/g, '');
    if ((s.match(/\$/g) || []).length % 2) return 'unpaired $ (a maths delimiter is missing)';
    if (/\d\$[,.]\d/.test(s)) return 'a $ placed inside a number (e.g. "60$,000")';
    return null;
}
