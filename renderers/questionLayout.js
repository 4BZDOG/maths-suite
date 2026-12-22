// =============================================================
// renderers/questionLayout.js — pure layout helpers shared by the HTML
// preview, the answer key and the PDF export. No DOM, no jsPDF.
// =============================================================
// Two decisions live here so the preview and the PDF agree:
//   1. Multiple choice: a clue ending in four "(A) … (D) …" lines (as built by
//      genUtils.mcq) is laid out as a 2×2 grid when every option is short.
//   2. Answer key: a comma-list answer is split into separate maths spans (so
//      KaTeX can break between them), and a long answer gets its own
//      full-width line under the clue instead of a narrow marking rail.

const OPTION_LINE = /^\(([A-D])\) (.*)$/;
const LETTERS = 'ABCD';

// Options at most this many plain-text characters may share a row of the grid.
export const MCQ_GRID_MAX_CHARS = 18;
// Answers longer than this (plain text) take their own full-width key line.
export const KEY_LONG_ANSWER_CHARS = 14;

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
 * Plain-text length of a maths-bearing string: $ delimiters, LaTeX commands
 * and grouping braces are dropped, so "$\frac{3}{4}$" counts as 3 and
 * "$45\%$" as 3.
 */
export function plainLength(text) {
    return String(text ?? '')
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
 * span per item: "$a, b, c$" → ["$a$", "$b$", "$c$"]. Commas inside braces
 * (e.g. "\frac{1,2}") are not split. Returns null when the answer is not a
 * single maths span with at least two top-level items.
 * @param {string} answer
 * @returns {string[] | null}
 */
export function splitAnswerList(answer) {
    const m = String(answer ?? '').match(/^\$([^$]+)\$$/);
    if (!m) return null;
    const parts = [];
    let depth = 0, cur = '';
    for (const ch of m[1]) {
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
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


/**
 * The order in which a band's questions are placed on its pages, and how many fit. This is
 * the PDF's rule (_pullFittingQuestion and _placeItem): when a question is too tall for the room
 * left, the first later question that fits moves up to its place; when none fits, the next page
 * starts. The placed questions come first in placement order, then the rest in their original order.
 *
 * heights: each question's height. capacities: one entry per page, the height of a column on that
 * page (the page's room below its head). cols: 1 or 2 columns per page, the left one filled first.
 * Returns { order, placed }: order is the indices in their new order, placed how many fit.
 */
export function placementOrder(heights, { cols = 1, capacities }) {
    const remaining = heights.map((_, i) => i);
    const order = [];
    let page = 0;
    let colY = [0, 0];
    let col = 0;
    const fitsHere = (h) => {
        const c = capacities[page];
        return cols === 2
            ? colY[col] + h <= c || (col === 0 && colY[1] + h <= c)
            : colY[0] + h <= c;
    };
    const emptyPage = () => colY[0] === 0 && colY[1] === 0;
    while (remaining.length && page < capacities.length) {
        let pick = 0;
        if (!fitsHere(heights[remaining[0]])) {
            pick = remaining.findIndex((idx, p) => p > 0 && fitsHere(heights[idx]));
            if (pick < 0) {
                if (!emptyPage()) { page++; colY = [0, 0]; col = 0; continue; }
                pick = 0;   // too tall even for an empty page: placed anyway, as the PDF does
            }
        }
        const [idx] = remaining.splice(pick, 1);
        const h = heights[idx];
        if (cols === 2) {
            if (colY[col] + h > capacities[page]) col = 1;   // the left column is full: the right one
            colY[col] += h;
        } else {
            colY[0] += h;
        }
        order.push(idx);
    }
    return { order: [...order, ...remaining], placed: order.length };
}
