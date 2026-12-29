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
    // The note may carry its highlight: "to {{constraint:the nearest cent}}."
    if (!/to (?:\{\{constraint:)?the nearest cent(?:\}\})?\./.test(q.clue)) return null;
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
    // A class names its ends in its label, or in from and to when it is labelled by its centre.
    const grouped = diagram.bins.some(b => b.to != null || /\d\s*[–-]\s*-?\d/.test(String(b.label)));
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

// ---- Stage 1 and 2 items the sweep now checks -------------------------------------
const gcdAll = (xs) => xs.reduce((x, y) => (y ? gcdAll([y, x % y]) : Math.abs(x)));
const maths = (s) => [...String(s).replace(/\\\$/g, '\u0001').matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
/** Text with the maths spans removed (escaped currency is masked first). */
const outsideMaths = (s) => String(s).replace(/\\\$/g, '\u0001').replace(/\$[^$]*\$/g, ' ');

/** A value in a maths span: an integer, a decimal, a fraction or a mixed number. */
function mathsValue(s) {
    const t = String(s).replace(/\\text\{[^}]*\}/g, '').replace(/\s+/g, '');
    let m = /^(\d+)\\frac\{(\d+)\}\{(\d+)\}$/.exec(t);
    if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
    m = /^\\frac\{(\d+)\}\{(\d+)\}$/.exec(t);
    if (m) return Number(m[1]) / Number(m[2]);
    m = /^(\d+(?:\.\d+)?)$/.exec(t);
    return m ? Number(m[1]) : null;
}

// L-shaped garden: the six sides must split into a horizontal and a vertical triple, each with
// two sides adding to the third (the L's outer edges are then the perimeter's two halves).
export function lShapeProblem(clue, answer = null) {
    const m = /L-shaped[^$]*sides of length \$([^$]*)\$/i.exec(String(clue));
    if (!m) return null;
    const v = m[1].split(',').map(s => Number(s.replace(/\\text.*$/, '').trim()));
    if (v.length !== 6 || v.some(x => !Number.isFinite(x) || x <= 0)) return `L-shape does not list six positive sides (${m[1]})`;
    const hasPair = (t) => v[t[0]] + v[t[1]] === v[t[2]] || v[t[0]] + v[t[2]] === v[t[1]] || v[t[1]] + v[t[2]] === v[t[0]];
    const triples = [];
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) triples.push([a, b, c]);
    const fits = triples.some(h => hasPair(h) && hasPair([0, 1, 2, 3, 4, 5].filter(i => !h.includes(i))));
    if (!fits) return `sides ${m[1]} do not split into an L (horizontal and vertical edges)`;
    const sum = v.reduce((x, y) => x + y, 0), shown = answer == null ? null : mathsValue(String(answer).replace(/\$/g, ''));
    if (shown !== null && shown !== sum) return `perimeter ${answer} is not the sum of the sides (${sum})`;
    return null;
}

// Rope cut into pieces: each piece must be shorter than the rope it comes from.
export function ropePieceProblem(clue, answer = null) {
    const c = String(clue);
    const rope = /\brope\b[^$]*\$([^$]*)\$/i.exec(c);
    if (!rope) return null;
    const total = mathsValue(rope[1]);
    if (total === null) return null;
    const piece = /pieces? of \$([^$]*)\$/i.exec(c);
    const pv = piece ? mathsValue(piece[1]) : null;
    if (pv !== null && pv >= total) return `piece ${piece[1]} is not shorter than the rope (${rope[1]})`;
    if (answer != null && /each piece|length of each/i.test(c)) {
        const parts = maths(`$${String(answer).replace(/\$/g, '')}$`).join(' ').match(/\d+(?:\.\d+)?/g) || [];
        if (parts.some(x => Number(x) >= total)) return `a piece of ${answer} is not shorter than the rope (${rope[1]})`;
    }
    return null;
}

// A decimal in the bold answer keeps its places in the working: 3.20 must not end as 3.2.
export function decimalMismatchProblem(answer, worked) {
    const finals = [...String(worked ?? '').matchAll(/\d+\.\d+/g)];
    if (!finals.length) return null;
    const last = finals[finals.length - 1][0], lastValue = Number(last);
    for (const [s] of String(answer ?? '').matchAll(/\d+\.\d+/g)) {
        if (Number(s) === lastValue && s.split('.')[1].length > last.split('.')[1].length) {
            return `working ends ${last} but the answer is ${s}`;
        }
    }
    return null;
}

// Precision: a whole-number answer does not need "correct to N decimal places" when the working
// is exact; a rounded answer must show the places asked for.
export function precisionProblem(clue, answer, worked) {
    const dp = /correct to \$?(\d+)\$? (?:decimal places?|d\.?\s?p\.?)/i.exec(String(clue));
    if (!dp) return null;
    const need = Number(dp[1]);
    const a = String(answer ?? '').replace(/\\text\{[^}]*\}/g, '').replace(/\$/g, '');
    const m = /-?\d+(?:\.(\d+))?/.exec(a);
    if (!m) return null;
    const rounded = /≈|\\approx|√/.test(String(worked ?? ''));
    if (!m[1] && !rounded) return `asks for ${need} decimal place${need === 1 ? '' : 's'} but the exact answer is ${m[0]}`;
    if (rounded && (m[1] ? m[1].length : 0) < need) return `asks for ${need} decimal place${need === 1 ? '' : 's'} but the answer ${m[0]} shows fewer`;
    return null;
}

// Factorised answers: no bracket may keep a common factor, e.g. (4x + 2) should be 2(2x + 1).
export function factorisationProblem(answer) {
    const a = String(answer ?? '').replace(/\$/g, '');
    if (!/[a-z]/i.test(a)) return null;
    for (const m of a.matchAll(/\(([^()]*)\)/g)) {
        const inner = m[1];
        if (!/[a-z]/i.test(inner) || inner.includes(',')) continue;   // a coordinate is not a bracket
        // A bracketed amount before its unit, "(810 − 9π) cm³", is a quantity, not a factorisation.
        const after = a.slice(m.index + m[0].length);
        if (/^\s*\\text\{/.test(after)) continue;
        // So is a length or an angle in brackets of its own, "(18 − 2x) cm" and "(180 − 4a)°".
        if (m.index === 0 && /^\s*(?:°|(?:mm|cm|km|m)[²³]?$)/.test(after)) continue;
        const terms = inner.replace(/\s+/g, '').split(/(?=[+\-−])/).filter(Boolean);
        const coefs = terms.map(t => { const d = /^[+\-−]?(\d*)/.exec(t)[1]; return d === '' ? 1 : Number(d); });
        if (coefs.length >= 2 && gcdAll(coefs) > 1) return `bracket (${inner}) still has a common factor ${gcdAll(coefs)}`;
    }
    return null;
}

// Working: the defects named in the testing skill, plus a repeated "= x = x".
export function workingProblem(clue, worked) {
    const w = String(worked ?? '');
    if (/\(\(\w\)2\)\^2/.test(w)) return 'broken circle formula ((D)2)^2';
    if (/--\s*\d/.test(w)) return 'double minus without brackets (--10)';
    const rep = /=\s*([^=]+?)\s*=\s*\1(?![\w.])/.exec(w.replace(/\s+/g, ' '));
    if (rep) return `repeated value "${rep[0]}"`;
    const plain = outsideMaths(w) + ' ' + outsideMaths(clue);
    if (/\bpi\b/.test(plain)) return 'pi typed as the word "pi" (use π)';
    if (/\bx1\b|\bQ_1\b|\bQ_3\b|\\_/.test(plain)) return 'raw placeholder (x1, Q_1 or \\_) printed outside the maths';
    return null;
}

// Cue markup: at most two semantic tags per prompt, each four words or fewer.
export function cueProblem(clue) {
    const tags = [...String(clue).matchAll(/\{\{(?:concept|constraint):([^}]*)\}\}/g)];
    if (tags.length > 2) return `${tags.length} cue tags (at most 2)`;
    const long = tags.find(t => t[1].trim().split(/\s+/).length > 4);
    return long ? `cue "${long[1]}" is longer than four words` : null;
}
