// renderers/htmlUtils.js — Shared HTML rendering utilities
import { parseMcqOptions, isMcqGrid, splitMathList } from './questionLayout.js';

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
// Mid-sentence imperative: catches clues like "A rectangle has...Determine its
// area." (verb after ". ") and "If y = 2x + 5, find y when x = 3" (lowercase
// verb after ", "). Allows either case so both styles are picked up.
const MID_IMPERATIVE_RE = new RegExp(
    `([.,]\\s+)(${IMPERATIVE_LIST}|${IMPERATIVE_LIST.toLowerCase()})\\b`
);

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

/** Find a mid-sentence imperative verb (after a "." sentence break).
 *  Returns { index, verb } where index is the start of the verb word
 *  in the original string, or null. */
export function detectMidVerb(s) {
    const m = s.match(MID_IMPERATIVE_RE);
    if (!m) return null;
    return { index: m.index + m[1].length, verb: m[2] };
}

/**
 * Return the clue with its leading (or mid-sentence) instruction verb wrapped
 * in **bold** markers, so PDF renderers that don't auto-detect the verb (e.g.
 * the stacked-fraction drawer) still emphasise it consistently with the inline
 * renderer and the HTML preview. No-op if the clue already starts with **.
 */
export function autoBoldVerb(clue) {
    let raw = clue || '';
    if (raw.startsWith('**')) return raw;
    const verb = detectVerb(raw);
    if (verb) return `**${verb}**${raw.slice(verb.length)}`;
    const mid = detectMidVerb(raw);
    if (mid) {
        return raw.slice(0, mid.index)
             + `**${mid.verb}**`
             + raw.slice(mid.index + mid.verb.length);
    }
    return raw;
}

// Apply our small markdown subset (**bold**, *italic*) to an already
// HTML-escaped string, while leaving any KaTeX math regions ($...$) untouched.
function applyMarkdownEmphasis(escaped) {
    // Split on math regions (preserves them as separate segments).
    const parts = escaped.split(/(\$[^$]+\$)/g);
    return parts.map(seg => {
        if (seg.startsWith('$') && seg.endsWith('$')) {
            // A long list of numbers in one span cannot wrap; one span per item can.
            const items = splitMathList(seg);
            return items ? items.join(', ') : seg;
        }
        return seg
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    }).join('');
}

/**
 * Format a single line of clue text (no \n handling).
 * Internal helper used by formatClue.
 */
function _formatOneLine(s) {
    const verb = detectVerb(s);
    if (verb) {
        const rest = s.slice(verb.length);
        return `<strong class="clue-verb">${applyMarkdownEmphasis(esc(verb))}</strong>${applyMarkdownEmphasis(esc(rest))}`;
    }
    const mid = detectMidVerb(s);
    if (mid) {
        const before = s.slice(0, mid.index);
        const after  = s.slice(mid.index + mid.verb.length);
        return applyMarkdownEmphasis(esc(before))
            + `<strong class="clue-verb">${esc(mid.verb)}</strong>`
            + applyMarkdownEmphasis(esc(after));
    }
    return applyMarkdownEmphasis(esc(s));
}

/**
 * Format a clue for HTML display.
 *  - Wraps a leading instruction verb (e.g. "Calculate: ") in <strong class="clue-verb">.
 *  - Supports a small markdown subset in the question body for emphasis:
 *      **word** → bold, *word* → italic.
 *  - Leaves $...$ math segments untouched so KaTeX still renders them.
 *  - Lines separated by \n render as block elements (equation on new line).
 */
export function formatClue(clue, { mcqGrid = true } = {}) {
    if (!clue) return '';
    const s = String(clue);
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
