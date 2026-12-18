// =============================================================
// core/worked.js — Worked answers: a question's worked solution as the steps a
// teacher would write on the working lines.
//
// Every generated question carries `worked`: one string of working with inline
// $…$ maths, such as "$5p = -14 - 11 = -25$, so $p = -5$". The worked-answers
// copy (a Pro page type, FEATURE.WORKED_ANSWERS) writes it on the question's
// working lines. These helpers only split the string; the PDF and the preview
// measure and wrap the pieces themselves.
//
// Pure: no DOM, no jsPDF (unit-tested in test/worked.test.mjs).
// =============================================================
import { plainText } from './semanticMarkup.js';

/**
 * Split a worked solution into segments at the points where working naturally
 * breaks. Splits happen only outside $…$ maths and outside brackets, so an
 * expression is never cut.
 *
 *   hard: true  — a new line always starts here (a new sentence, a ";", a line break).
 *   hard: false — a line may break here if the row is full (", so", ", then", ": ").
 *
 * The separator words stay with the text ("so", "then"; a colon ends the segment
 * before it), so joining the segments with a space reads as the original.
 *
 * @param {string} worked
 * @returns {Array<{ text: string, hard: boolean }>} the first segment's `hard` is true
 */
export function workedSegments(worked) {
    const src = plainText(String(worked ?? '')).replace(/\r/g, '').trim();
    if (!src) return [];
    const out = [];
    let cur = '', inMath = false, depth = 0, nextHard = true;
    const push = (hardAfter) => {
        const t = cur.trim();
        if (t) out.push({ text: t, hard: nextHard });
        cur = '';
        nextHard = hardAfter;
    };
    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        const rest = src.slice(i);
        // \$ is a literal dollar sign, not a maths delimiter.
        if (ch === '\\' && src[i + 1] === '$') { cur += '\\$'; i++; continue; }
        if (ch === '$') { inMath = !inMath; cur += ch; continue; }
        if (inMath) { cur += ch; continue; }
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
        if (depth > 0) { cur += ch; continue; }

        if (ch === '\n') { push(true); continue; }
        // A full stop that ends a sentence: followed by a space then a capital or maths.
        if (ch === '.' && /^\.\s+(?=[A-Z$])/.test(rest) && !/\b(?:e\.g|i\.e|approx|cf)$/i.test(cur)) {
            cur += '.'; push(true); i += rest.match(/^\.\s+/)[0].length - 1; continue;
        }
        if (ch === ';' && /^;\s/.test(rest)) { push(true); i += 1; continue; }
        // ", so" / ", then" / ", which": keep the word, drop the comma.
        const soft = /^,\s+(?=(?:so|then|which|giving|and so)\b)/.exec(rest);
        if (soft) { push(false); i += soft[0].length - 1; continue; }
        // "label: maths" — the colon ends the label.
        if (ch === ':' && /^:\s+/.test(rest) && cur.trim()) {
            cur += ':'; push(false); i += rest.match(/^:\s+/)[0].length - 1; continue;
        }
        cur += ch;
    }
    push(true);
    // Each segment starts its own line, so the full stop that ended its sentence is
    // not needed ("$7x = 98$." reads as "$7x = 98$"); working is written without them.
    for (const seg of out) if (/(?:\$|[^.\s])\.$/.test(seg.text) && !/\b(?:e\.g|i\.e|etc|approx)\.$/i.test(seg.text)) seg.text = seg.text.slice(0, -1);
    return out;
}

/**
 * Lay segments out as rows that fit `width`. When every segment can have its own
 * row within `maxRows` (the working lines there are), each step gets a line, the
 * way working is written. Otherwise rows are packed: a hard segment starts a new
 * row; a soft one joins the current row when it fits, else starts the next. A row
 * still wider than `width` is passed to `wrap(text, width)`, which returns its lines.
 *
 * `measure(text)` and `wrap(text, width)` work on the text as it will be drawn,
 * so callers convert each segment first (latexToText in the PDF).
 *
 * @param {Array<{ text: string, hard: boolean }>} segments  already converted for drawing
 * @param {number} width
 * @param {(t: string) => number} measure
 * @param {(t: string, w: number) => string[]} wrap
 * @returns {string[]}
 */
export function packWorkedRows(segments, width, measure, wrap, { maxRows = Infinity } = {}) {
    const fit = (rows) => rows.flatMap(r => (measure(r) <= width ? [r] : wrap(r, width)));
    const texts = segments.map(s => s.text.trim()).filter(Boolean);
    const spread = fit(texts);
    if (spread.length <= maxRows) return spread;
    const rows = [];
    let row = '';
    for (const seg of segments) {
        const t = seg.text.trim();
        if (!t) continue;
        if (row && !seg.hard && measure(`${row} ${t}`) <= width) { row = `${row} ${t}`; continue; }
        if (row) rows.push(row);
        row = t;
    }
    if (row) rows.push(row);
    return fit(rows);
}

/**
 * Steps for `lines` working lines when nothing can be measured (the HTML preview,
 * where the browser wraps each row): one step per line when they fit; otherwise
 * soft steps join the step before them, last first, until they fit or no soft
 * step is left. The result may still hold more rows than lines (the caller closes
 * them up).
 * @param {Array<{ text: string, hard: boolean }>} segments
 * @param {number} lines
 * @returns {string[]}
 */
export function workedRowsForLines(segments, lines) {
    const rows = segments.filter(s => s.text.trim()).map(s => ({ text: s.text.trim(), hard: s.hard }));
    for (let i = rows.length - 1; i > 0 && rows.length > lines; i--) {
        if (rows[i].hard) continue;
        rows[i - 1].text = `${rows[i - 1].text} ${rows[i].text}`;
        rows.splice(i, 1);
    }
    return rows.map(r => r.text);
}

/**
 * The answer as one line for the answer track: rows of a multi-line answer (a
 * simultaneous pair "x = 2 \\ y = 3") are joined with a comma.
 * @param {{ answerDisplay?: string, answer?: string }} q
 * @returns {string} raw (LaTeX) text
 */
export function workedAnswerText(q) {
    const raw = String(q?.answerDisplay || q?.answer || '');
    const rows = raw.split(/\n|\\\\/).map(r => r.trim()).filter(Boolean);
    if (rows.length <= 1) return raw.trim();
    // Each row may be its own $…$ span or the rows may share one.
    return rows.map(r => r.replace(/^\$|\$$/g, '')).map(r => `$${r}$`).join(', ');
}

/** Ink colour for worked answers: blue 700, 6.7:1 on white, so it prints dark on a greyscale laser. */
export const WORKED_INK = Object.freeze([29, 78, 216]);
export const WORKED_INK_HEX = '#1d4ed8';
