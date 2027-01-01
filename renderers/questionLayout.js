// =============================================================
// renderers/questionLayout.js — pure layout helpers shared by the HTML
// preview, the answer key and the PDF export. No DOM, no jsPDF.
// =============================================================
// Three decisions live here so the preview and the PDF agree:
//   1. Multiple choice: a clue ending in four "(A) … (D) …" lines (as built by
//      genUtils.mcq) is laid out as a 2×2 grid when every option is short.
//   2. Answer key: a comma-list answer is split into separate maths spans (so
//      KaTeX can break between them), and a long answer gets its own
//      full-width line under the clue instead of a narrow marking rail.
//   3. Finished drawings: how tall each one is on the answer key, so that a key
//      with many of them still fits its one page.

const OPTION_LINE = /^\(([A-D])\) (.*)$/;
const LETTERS = 'ABCD';

// Options at most this many plain-text characters may share a row of the grid.
export const MCQ_GRID_MAX_CHARS = 18;
// Answers longer than this (plain text) take their own full-width key line.
export const KEY_LONG_ANSWER_CHARS = 14;

/**
 * The height, in mm, each finished drawing (a question's `answerDiagram`) gets on the answer key. Each band has
 * its own column, and the fullest one decides. The key's own scale is applied on top.
 * @param {{ easy?: object[], medium?: object[], hard?: object[] }} sets the questions on the key
 */
export function keyDrawingMM(sets) {
    const room = [sets.easy, sets.medium, sets.hard].filter(qs => qs?.some(q => q.answerDiagram))
        .map(qs => (225 - 10 * qs.length) / qs.filter(q => q.answerDiagram).length);
    return Math.max(21, Math.min(34, ...room));
}

/**
 * The finished drawing of a question that asks for a sketch and gives nothing to draw on: the sheet leaves an
 * empty box of its size, and the worked copy shows it there. null for every other question.
 */
export function sketchOf(item) {
    return item?.answerDiagram && !item.diagram && /\b(?:sketch|draw|drawing)\b/i.test(item.clue || '') ? item.answerDiagram : null;
}

/**
 * Split an MCQ clue into its stem and four options. Returns null unless the
 * clue's last four lines are exactly "(A) …", "(B) …", "(C) …", "(D) …".
 * @param {string} clue
 * @returns {{ stem: string, options: { letter: string, text: string }[] } | null}
 */
export function parseMcqOptions(clue) {
    if (typeof clue !== 'string' || !clue.includes('\n')) return null;
    const lines = clue.split('\n');
    // Two to four trailing "(A) …" lines, lettered in order from A
    // (multiple choice with two or three options is allowed: "(A) Discrete (B) Continuous").
    let n = 0;
    while (n < 4 && n < lines.length - 1 && OPTION_LINE.test(lines[lines.length - 1 - n].trim())) n++;
    if (n < 2) return null;
    const options = [];
    for (let i = 0; i < n; i++) {
        const m = lines[lines.length - n + i].trim().match(OPTION_LINE);
        if (m[1] !== LETTERS[i]) return null;
        options.push({ letter: m[1], text: m[2] });
    }
    const stem = lines.slice(0, -n).join('\n');
    if (!stem.trim()) return null;
    return { stem, options };
}

/**
 * Plain-text length of a maths-bearing string: $ delimiters, LaTeX commands,
 * grouping braces and ** emphasis markers are dropped, so "$\frac{3}{4}$" counts
 * as 3 and "$45\%$" as 3.
 */
export function plainLength(text) {
    return String(text ?? '')
        .replace(/\*/g, '')
        .replace(/\\\$/g, '')
        .replace(/\$/g, '')
        .replace(/\\[a-zA-Z]+/g, '')
        .replace(/[{}\\^_]/g, '')
        .trim().length;
}

/**
 * True when the parsed options should be laid out as a 2×2 grid: all four
 * options are short enough to share a row.
 */
export function isMcqGrid(parsed) {
    return !!parsed && parsed.options.every(o => plainLength(o.text) <= MCQ_GRID_MAX_CHARS);
}

/**
 * Split a single "$…$" answer holding a top-level comma list into one maths
 * span per item: "$a, b, c$" → ["$a$", "$b$", "$c$"]. Commas inside braces or
 * brackets (e.g. "\frac{1,2}", the point "(2, 5)") are not split, and nor is
 * the "\," thousands space ("12\,500"). Returns null when the answer is not a
 * single maths span with at least two top-level items.
 * @param {string} answer
 * @returns {string[] | null}
 */
export function splitAnswerList(answer) {
    const m = String(answer ?? '').match(/^\$([^$]+)\$$/);
    if (!m) return null;
    const parts = [];
    let depth = 0, cur = '';
    // A backslash and the character after it are one token, so "\," is not a comma.
    for (const ch of m[1].match(/\\[\s\S]|[\s\S]/g)) {
        if (/^(\\\{|[{([])$/.test(ch)) depth++;
        else if (/^(\\\}|[})\]])$/.test(ch)) depth--;
        if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
        else cur += ch;
    }
    parts.push(cur.trim());
    if (parts.length < 2 || parts.some(p => !p)) return null;
    return parts.map(p => `$${p}$`);
}

// One item of a plain number list: an optionally signed number (digits, a
// decimal point or a "\," digit group), or a "?" placeholder.
const PLAIN_LIST_ITEM = /^[-−+]?(?:\d|\\,|\.|\?)+$/;

/**
 * Split a clue's maths span holding a list of plain numbers or "?" placeholders
 * into one maths span per item, so KaTeX can break the line between items:
 * "$-10.1, 27.2, ?$" → ["$-10.1$", "$27.2$", "$?$"]. Only a comma followed by
 * whitespace separates items, so a thousands separator ("$1,000$") is left
 * alone, as is any span holding words, operators or other symbols.
 * @param {string} span  a single "$…$" maths span
 * @returns {string[] | null}
 */
export function splitMathList(span) {
    const m = String(span ?? '').match(/^\$([^$]+)\$$/);
    if (!m) return null;
    const items = m[1].trim().split(/,\s+/).map(s => s.trim());
    if (items.length < 2 || items.some(s => !PLAIN_LIST_ITEM.test(s))) return null;
    return items.map(s => `$${s}$`);
}

/** True when a key answer is long enough to take its own full-width line. */
export function isLongKeyAnswer(answer) {
    return plainLength(answer) > KEY_LONG_ANSWER_CHARS;
}
