// =============================================================
// core/worked.js — Worked answers: a question's worked solution as the steps a
// teacher would write on the working lines.
//
// Every generated question carries `worked`: one string of working with inline
// $…$ maths, such as "$5p = -14 - 11 = -25$, so $p = -5$". The worked-answers
// copy (page type 'worked') writes it on the question's
// working lines. These helpers only split the string; the PDF and the preview
// measure and wrap the pieces themselves.
//
// Pure: no DOM, no jsPDF (unit-tested in test/worked.test.mjs).
// =============================================================
import { plainText } from './semanticMarkup.js';

const SHORT_LABEL = 24;   // characters

/**
 * Split a worked solution into segments at the points where working naturally
 * breaks. Splits happen only outside $…$ maths and outside brackets, so an
 * expression is never cut.
 *
 *   hard: true  — a new line always starts here (a new sentence, a ";", a line break).
 *   hard: false — a line may break here if the row is full (", so", ", then", ": ",
 *                 each "=" step of a chain, see verticalSteps). `join`, where set, is
 *                 the text that goes back on the line before when rows are joined.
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
        // A full stop that ends a sentence: followed by a space then a capital, maths or the next part, "(b) ".
        if (ch === '.' && /^\.\s+(?=["“(]?[A-Z$]|\([a-e]\) )/.test(rest) && !/\b(?:e\.g|i\.e|approx|cf)$/i.test(cur)) {
            cur += '.'; push(true); i += rest.match(/^\.\s+/)[0].length - 1; continue;
        }
        if (ch === ';' && /^;\s/.test(rest)) { push(true); i += 1; continue; }
        // ", so" / ", then" / ", which": keep the word, drop the comma.
        const soft = /^,\s+(?=(?:so|then|which|giving|and so)\b)/.exec(rest);
        if (soft) { push(false); i += soft[0].length - 1; continue; }
        // "label: maths": a long label may have a line to itself. A short one ("A:", "Month 1:") stays with its maths.
        if (ch === ':' && /^:\s+/.test(rest) && cur.trim().replace(/[$\\,]/g, '').length > SHORT_LABEL) {
            cur += ':'; push(false); i += rest.match(/^:\s+/)[0].length - 1; continue;
        }
        cur += ch;
    }
    push(true);
    // Each segment starts its own line, so the full stop that ended its sentence is
    // not needed ("$7x = 98$." reads as "$7x = 98$"); working is written without them.
    for (const seg of out) if (/(?:\$|[^.\s])\.$/.test(seg.text) && !/\b(?:e\.g|i\.e|etc|approx|[pad]\.[amp])\.$/i.test(seg.text)) seg.text = seg.text.slice(0, -1);
    return out.flatMap(verticalSteps);
}

// ── Vertical working ────────────────────────────────────────────────────────
// Working is written down the page, one step a line: "5p = −14 − 11 = −25" becomes
//     5p = −14 − 11
//     5p = −25
// and "3 × 6 × 6 − 9 = 108 − 9 = 99" becomes
//     3 × 6 × 6 − 9 = 108 − 9
//     = 99
// A chain is cut at each "=" (or "≈") after the first, outside braces and
// brackets. A short left side with a pronumeral or a name in it ("5p", "x + 6",
// "A", "Mean") is written again on each line; pure arithmetic gives the line a
// leading "=". Statements in one span are cut apart first: at ", \;", at a
// comma between two statements that each hold a relation ("Q_1 = 15, Q_3 = 35"),
// at "⇒" and at a colon ("Set x = 0: y = …"). Every new piece is soft, so a
// short working area can join them back up; each carries `join`, the text that
// goes back on the line before it.

/** Top-level (outside {} and ()) matches of a sticky regex in a maths string. */
function _cuts(math, re) {
    const out = [];
    let depth = 0;
    for (let i = 0; i < math.length; i++) {
        const ch = math[i];
        if (ch === '\\' && (math[i + 1] === '{' || math[i + 1] === '}')) { i++; continue; }
        if ('{('.includes(ch)) depth++;
        else if ('})'.includes(ch)) depth = Math.max(0, depth - 1);
        if (depth > 0) continue;
        re.lastIndex = i;
        const m = re.exec(math);
        if (m && m.index === i) { out.push({ at: i, len: m[0].length, op: m[1] }); i += m[0].length - 1; }
    }
    return out;
}

const _REL = /\s*(=|\\approx)(?![a-zA-Z])\s*/y;
// Statement breaks: ", \;"  "\; \text{and} \;"  "\Rightarrow"  ": "  and a bare ", " (kept only between relations).
const _BREAK = /\s*(,\s*\\;|\\;\s*\\text\{\s*and\s*\}\s*\\;|\\Rightarrow|:(?=\s)|,(?=\s))\s*/y;

const _hasRel = (s) => _cuts(s, _REL).length > 0;

/**
 * A left side to write again on each line: a short one with a pronumeral or a
 * name in it ("5p", "x + 6", "A", "Mean"), the way an equation is solved down the
 * page. Pure arithmetic ("3 × 6 − 9") gets a leading "=" instead.
 */
function _repeatable(lhs) {
    // Brackets on the left are an expression being worked on ("(2x + 4)(4x + 3)"), not a value.
    if (/\\times|\\div|\\frac|\\sqrt|\\cdot|[()]/.test(lhs)) return false;
    const plain = lhs.replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\(?:square|pi|theta|alpha|beta)\b/g, 'x')
        .replace(/\\[a-zA-Z]+/g, '').replace(/[{}\s]/g, '');
    if (!plain || plain.length > 12) return false;
    return /[a-zA-Z]/.test(plain);
}

/** Split a maths string into statements: [{ s, sep }] where sep is the break before s. */
function _statements(math) {
    const parts = [];
    let start = 0;
    for (const c of _cuts(math, _BREAK)) {
        parts.push({ s: math.slice(start, c.at), next: c.op });
        start = c.at + c.len;
    }
    parts.push({ s: math.slice(start), next: null });
    // A bare comma or a colon only breaks between statements that both hold a relation
    // (a list "2, 4, 6" or "\text{HCF}: 4" stays whole); otherwise glue the parts back.
    const out = [{ s: parts[0].s, sep: null }];
    for (let k = 1; k < parts.length; k++) {
        const sep = parts[k - 1].next;
        const strong = sep !== ',' && sep !== ':';
        const prev = out[out.length - 1];
        if (strong || (_hasRel(prev.s) && _hasRel(parts[k].s))) out.push({ s: parts[k].s, sep });
        else prev.s = `${prev.s}${sep === ':' ? ':' : ','} ${parts[k].s}`;
    }
    return out.map(st => ({ ...st, s: st.s.trim() })).filter(st => st.s);
}

/** One maths string as its vertical lines: [{ math, join }] (join null on the first). */
function _verticalMath(math) {
    const lines = [];
    for (const st of _statements(math)) {
        if (lines.length) {
            // The break before this statement: a comma or colon ends the line before; ⇒ goes in the join.
            if (st.sep === ':' ) lines[lines.length - 1].math += ':';
            else if (st.sep && st.sep.startsWith(',')) lines[lines.length - 1].math += ',';
        }
        const rel = _cuts(st.s, _REL);
        const pre = !lines.length ? null : (st.sep === '\\Rightarrow' ? '\\Rightarrow ' : '');
        if (rel.length < 2) { lines.push({ math: st.s, join: pre === null ? null : `${pre}${st.s}` }); continue; }
        const lhs = st.s.slice(0, rel[0].at).trim();
        const repeat = _repeatable(lhs);
        for (let k = 0; k < rel.length; k++) {
            const end = k + 1 < rel.length ? rel[k + 1].at : st.s.length;
            const rhs = st.s.slice(rel[k].at + rel[k].len, end).trim();
            const op = rel[k].op;
            if (k === 0) { const m = `${lhs} ${op} ${rhs}`; lines.push({ math: m, join: pre === null ? null : `${pre}${m}` }); continue; }
            lines.push({ math: repeat ? `${lhs} ${op} ${rhs}` : `${op} ${rhs}`, join: `${op} ${rhs}` });
        }
    }
    return lines;
}

/**
 * Cut one segment's maths into vertical steps (see above). Two spans that each
 * hold a relation and sit side by side ("$4t + 24 = 2t + 34$, $2t = 10$") are
 * cut apart too: the comma ends the first line.
 */
function verticalSteps(seg) {
    const text = seg.text;
    // The $…$ spans (a \$ is a literal dollar).
    const spans = [];
    for (let i = 0, open = -1; i < text.length; i++) {
        if (text[i] === '\\' && text[i + 1] === '$') { i++; continue; }
        if (text[i] !== '$') continue;
        if (open < 0) open = i; else { spans.push([open, i]); open = -1; }
    }
    const pieces = [];          // { text, join }
    // allRel: every span on the current line holds a relation (not a list such as "$-20$, $1$").
    let cur = { text: '', join: null }, last = 0, prevRel = false, allRel = true, prevMath = '';
    const add = (s) => { cur.text += s; if (cur.join !== null) cur.join += s; };
    for (const [a, b] of spans) {
        const math = text.slice(a + 1, b);
        const before = text.slice(last, a);
        const rel = _hasRel(math);
        // "$…=…$, $…=…$" or "$…=…$ and $…=…$": a new line for the second statement.
        const sepM = /^(,)?\s*(and\s+)?$/.exec(before);
        // "$x = 0$ and $x = 2$" is one statement: two values of the same letter stay together.
        const pair = sepM && !sepM[1] && /^((?:[a-zA-Z]|\\theta)) = [^=]{1,16}$/.exec(math);
        const twoValues = !!pair && new RegExp(`(?:^|[^a-zA-Z\\\\])${pair[1].replace('\\', '\\\\')} = [^=]{1,16}$`).test(prevMath);
        prevMath = math;
        if (prevRel && rel && allRel && sepM && (sepM[1] || sepM[2]) && cur.text && !twoValues) {
            if (sepM[1]) cur.text += ',';
            pieces.push(cur);
            cur = { text: '', join: before.trimStart() };
            if (sepM[1]) cur.join = cur.join.replace(/^,\s*/, '');
            const joinStart = cur.join;
            const lines = _verticalMath(math);
            lines.forEach((ln, k) => {
                if (k === 0) { cur.text = `$${ln.math}$`; cur.join = `${joinStart}$${ln.math}$`; return; }
                pieces.push(cur);
                cur = { text: `$${ln.math}$`, join: `$${ln.join}$` };
            });
            last = b + 1; prevRel = rel;
            continue;
        }
        prevRel = rel;
        if (!rel) allRel = false;
        const lines = _verticalMath(math);
        if (lines.length < 2) { add(text.slice(last, b + 1)); last = b + 1; continue; }
        lines.forEach((ln, k) => {
            if (k === 0) { add(`${before}$${ln.math}$`); return; }
            pieces.push(cur);
            cur = { text: `$${ln.math}$`, join: `$${ln.join}$` };
        });
        last = b + 1;
    }
    if (!pieces.length) return [seg];
    add(text.slice(last));
    pieces.push(cur);
    return pieces.map((p, k) => (k === 0
        ? { text: p.text.trim(), hard: seg.hard }
        : { text: p.text.trim(), hard: false, join: (p.join ?? p.text).trim() }));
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
// A step that ends a statement with a comma ("Q₁ = 8,") keeps it when the next step is
// written after it on the same row; its `join` form drops the comma for the end of a row.
function _keepComma(join, text) {
    return /,\$$/.test(text) && !/,\$$/.test(join) ? join.replace(/\$$/, ',$') : join;
}

export function packWorkedRows(segments, width, measure, wrap, { maxRows = Infinity } = {}) {
    const fit = (rows) => rows.flatMap(r => (measure(r) <= width ? [r] : wrap(r, width)));
    const texts = segments.map(s => s.text.trim()).filter(Boolean);
    const spread = fit(texts);
    if (spread.length <= maxRows) return spread;
    const rows = [];
    let row = '', lastText = '';
    for (const seg of segments) {
        const t = seg.text.trim();
        if (!t) continue;
        const j = (seg.join ?? t).trim();
        const head = row ? _keepComma(row, lastText) : row;
        if (row && !seg.hard && measure(`${head} ${j}`) <= width) { row = `${head} ${j}`; lastText = t; continue; }
        if (row) rows.push(row);
        row = t;
        lastText = t;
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
    const rows = segments.filter(s => s.text.trim()).map(s => ({ text: s.text.trim(), hard: s.hard, join: (s.join ?? s.text).trim() }));
    for (let i = rows.length - 1; i > 0 && rows.length > lines; i--) {
        if (rows[i].hard) continue;
        rows[i - 1].join = `${_keepComma(rows[i - 1].join, rows[i - 1].text)} ${rows[i].join}`;
        rows[i - 1].text = `${rows[i - 1].text} ${rows[i].join}`;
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
    if (q?.partMarks) return 'See each part above';   // the working of each part ends on its answer
    const raw = String(q?.answerDisplay || q?.answer || '');
    const rows = raw.split(/\n|\\\\/).map(r => r.trim()).filter(Boolean);
    if (rows.length <= 1) return raw.trim();
    // Each row may be its own $…$ span or the rows may share one.
    return rows.map(r => r.replace(/^\$|\$$/g, '')).map(r => `$${r}$`).join(', ');
}

/** Ink colour for worked answers: blue 700, 6.7:1 on white, so it prints dark on a greyscale laser. */
export const WORKED_INK = Object.freeze([29, 78, 216]);
export const WORKED_INK_HEX = '#1d4ed8';
