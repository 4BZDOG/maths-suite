// renderers/htmlUtils.js — Shared HTML rendering utilities
import { parseMcqOptions, isMcqGrid, splitMathList } from './questionLayout.js';
import { promptSegments } from '../core/semanticMarkup.js';
import { MATHS_SPAN_RE } from '../core/keywords.js';

export function esc(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Escape a string for safe embedding inside a single-quoted JS string literal
// within an inline HTML event-handler attribute, e.g. onclick="fn('${escJsAttr(x)}')".
// esc() alone is NOT sufficient here — it never escapes apostrophes, so a value
// containing one (e.g. a topic name like "Pythagoras' Theorem") terminates the
// JS string literal early and throws "SyntaxError: missing ) after argument
// list" on every click, silently breaking the handler (see main.js's _jsAttr,
// which fixed the same bug for the topic-toggle checkboxes).
export function escJsAttr(str) {
    return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// Two-stage verb detection so emphasis is consistent across clue styles:
//   1. VERB_PHRASE_RE — short prefix terminated by ": " (e.g. "Calculate:",
//      "Find $x$:"). Excludes '*' so we never collide with inline italics.
//   2. IMPERATIVE_RE  — fallback: the leading imperative word alone
//      (e.g. "Find the area of a rectangle..." → bold just "Find").
const VERB_PHRASE_RE = /^([A-Za-z][^:.*]{0,50}:\s)/;
// Imperative verbs we recognise as the leading verb of a clue (rendered bold
// in the preview and PDF). Includes the NESA Mathematics K-10 (2022) syllabus
// voice — Apply / Construct / Graph / Interpret / Investigate / Justify /
// Plot / Represent / Sketch / Verify — added in the 2025 refresh.
const IMPERATIVE_LIST = 'Apply|Approximate|Calculate|Classify|Compare|Compute|Construct|Convert|Decrease|Demonstrate|Describe|Determine|Divide|Estimate|Evaluate|Expand|Explain|Express|Factorise|Find|Graph|How many|How much|Identify|Increase|Interpret|Investigate|Justify|Label|List|Model|Order|Plot|Predict|Recognise|Reduce|Represent|Round|Share|Show|Simplify|Sketch|Solve|Split|State|Substitute|Use|Verify|What is|Work out|Write';
const IMPERATIVE_RE  = new RegExp(`^(${IMPERATIVE_LIST})\\b`);
export function detectVerb(s) {
    const m1 = s.match(VERB_PHRASE_RE);
    // Reject a match that splits a $...$ math region (odd count of $ in prefix),
    // e.g. "Write $20 : 10$ ..." — bolding that prefix would break KaTeX.
    // An escaped \$ is a literal dollar, not a delimiter, so it is not counted:
    // "Write the ratio $\$2 : 200$" must not bold up to the colon inside the maths.
    if (m1 && (m1[1].replace(/\\\$/g, '').match(/\$/g) || []).length % 2 === 0) return m1[1];
    const m2 = s.match(IMPERATIVE_RE);
    if (m2) return m2[1];
    return null;
}



// Apply our small markdown subset (**bold**, *italic*) to an already
// HTML-escaped string, while leaving any KaTeX math regions ($...$) untouched.
function applyMarkdownEmphasis(escaped) {
    // Split on math regions (preserves them as separate segments).
    const parts = escaped.split(new RegExp(`(${MATHS_SPAN_RE.source})`, 'g'));
    return parts.map(seg => {
        if (seg.startsWith('$') && seg.endsWith('$')) {
            // A long list of numbers in one span cannot wrap; one span per item can.
            const items = splitMathList(seg);
            return items ? items.join(', ') : seg;
        }
        return seg
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[^*\w)\]])\*([^*\s][^*]*?)\*(?![*\w(])/g, '$1<em>$2</em>');
    }).join('');
}

/**
 * Format a single line of clue text (no \n handling).
 * Internal helper used by formatClue.
 */
function _formatOneLine(s) {
    return applyMarkdownEmphasis(esc(s));
}

/**
 * Format a clue for HTML display.
 *  - Draws {{concept:…}} and {{constraint:…}} cues for this difficulty (core/semanticMarkup.js).
 *  - Does not colour command verbs by keyword.
 *  - Supports a small markdown subset in the question body for emphasis:
 *      **word** → bold, *word* → italic.
 *  - Leaves $...$ math segments untouched so KaTeX still renders them.
 *  - Lines separated by \n render as block elements (equation on new line).
 */
export function formatClue(clue, { mcqGrid = true, difficulty = 'Easy', keywords = true } = {}) {
    if (!clue) return '';
    const s = semanticSentinels(String(clue), difficulty, { keywords });
    return restoreSemantic(_formatClueSentinels(s, mcqGrid));
}

/** Private sentinels: escaping and emphasis leave them alone, then restoreSemantic() turns them into tags. */
const SEM = { conceptOpen: '\u0002', conceptClose: '\u0003', constraintOpen: '\u0004', constraintClose: '\u0005' };

/**
 * Replace {{concept:…}} / {{constraint:…}} with sentinels, keeping only the tags
 * still shown at this difficulty, and mark the keywords of plain text **…**
 * (core/semanticMarkup.js). Malformed markup is left as written, so
 * test/semantic-markup.test.mjs can flag it.
 */
export function semanticSentinels(text, difficulty, { keywords = true } = {}) {
    let segs;
    try { segs = promptSegments(text, difficulty, { keywords }); } catch { return text; }
    return segs.map(seg => {
        if (seg.kind === 'concept') return SEM.conceptOpen + seg.text + SEM.conceptClose;
        if (seg.kind === 'constraint') return SEM.constraintOpen + seg.text + SEM.constraintClose;
        return seg.text;
    }).join('');
}

/** Turn the sentinels into the HTML spans the preview styles (.sem-concept, .sem-constraint). */
export function restoreSemantic(html) {
    return html
        .replace(/\u0002/g, '<span class="sem-concept">').replace(/\u0003/g, '</span>')
        .replace(/\u0004/g, '<strong class="sem-constraint">').replace(/\u0005/g, '</strong>');
}

function _formatClueSentinels(s, mcqGrid) {
    const nlIdx = s.indexOf('\n');
    if (nlIdx !== -1) {
        // Short multiple-choice options share a 2×2 grid (A B / C D).
        const parsed = mcqGrid ? parseMcqOptions(s) : null;
        if (parsed && mcqGrid) {
            const cls = isMcqGrid(parsed) ? 'clue-options clue-options--grid' : 'clue-options clue-options--list';
            return _formatOneLine(parsed.stem)
                + `<div class="${cls}">`
                + parsed.options.map(o => `<span class="clue-opt">(${o.letter})&nbsp;${applyMarkdownEmphasis(esc(o.text))}</span>`).join('')
                + '</div>';
        }
        const stem = s.slice(0, nlIdx);
        const eqs  = s.slice(nlIdx + 1).split('\n');
        return _formatOneLine(stem)
            + eqs.map(eq => `<span class="clue-newline">${applyMarkdownEmphasis(esc(eq.trim()))}</span>`).join('');
    }
    return _formatOneLine(s);
}
