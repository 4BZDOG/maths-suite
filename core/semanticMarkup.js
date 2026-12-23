// =============================================================
// core/semanticMarkup.js — explicit semantic markup for question prompts.
//
// Two tags replace ad hoc bold and regex keyword colouring:
//   {{concept:percentage decrease}}   the mathematical concept or operation the
//                                     question tests (ideally a formula-sheet card title)
//   {{constraint:to 2 d.p.}}          a negation, rounding or form requirement, or a
//                                     multi-step qualifier the answer must respect
//
// Difficulty fades the tags, so the cue weakens as the question gets harder:
//   Easy    both shown
//   Medium  concept plain, constraint shown
//   Hard    neither shown
//
// Maths keywords and directive terms (core/keywords.js) are bold at Easy and
// Medium, and plain at Hard. promptSegments() adds them to the plain text.
//
// Pure (no DOM, no jsPDF): the preview, the PDF and the tests share it.
// =============================================================
import { boldKeywords } from './keywords.js';

export const CONCEPT = 'concept';
export const CONSTRAINT = 'constraint';
const PLAIN = 'plain';
export const MAX_TAGS_PER_QUESTION = 2;
export const MAX_SPAN_WORDS = 4;
export const MAX_SPAN_SHARE = 0.3;
// The share limit only counts once a prompt has two tags. One tag is at most
// MAX_SPAN_WORDS words, which is never too much bold, and on a short prompt
// ("Round $3.456$ to 2 d.p.") that one cue is the one most worth showing.
export const SHARE_LIMIT_FROM_TAGS = 2;

const TAG_RE = /\{\{([a-z]*):([^{}]*)\}\}/g;

/**
 * Split a prompt into plain and tagged segments.
 * Returns [{ text, kind }] where kind is 'plain', 'concept' or 'constraint'.
 * Throws on malformed markup (unclosed, nested, or an unknown kind).
 */
export function parseSemantic(text) {
    // Only "{{" can open markup. A "}}" may close LaTeX (\sqrt{2}}), so it is not counted.
    const s = String(text ?? '');

    const segments = [];
    let last = 0;
    for (const m of s.matchAll(TAG_RE)) {
        const [whole, kind, body] = m;
        if (kind !== CONCEPT && kind !== CONSTRAINT) throw new Error(`unknown tag "${kind}" in "${s}"`);
        if (body.trim() === '') throw new Error(`empty {{${kind}:}} in "${s}"`);
        if (m.index > last) segments.push({ text: s.slice(last, m.index), kind: 'plain' });
        segments.push({ text: body, kind });
        last = m.index + whole.length;
    }
    if (last < s.length) segments.push({ text: s.slice(last), kind: 'plain' });
    // An opener left outside a well-formed tag is unclosed or nested markup.
    if (segments.some(seg => seg.kind === 'plain' && seg.text.includes('{{'))) {
        throw new Error(`unclosed or nested {{ in "${s}"`);
    }
    return segments;
}

/** The prompt with every tag removed and its text kept: what a reader sees with no styling. */
export function plainText(text) {
    return parseSemantic(text).map(seg => seg.text).join('');
}

/** Words in the plain text (split on spaces; maths spans count as one word). */
function wordCount(s) {
    return s.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Check one prompt against the markup rules. Returns a list of problem strings
 * (empty when the prompt is clean):
 *   - malformed markup (unclosed, nested, unknown kind, empty tag)
 *   - more than MAX_TAGS_PER_QUESTION tags
 *   - a tagged span longer than MAX_SPAN_WORDS words
 *   - with two or more tags, tagged words making up MAX_SPAN_SHARE or more of the prompt
 */
export function validateSemantic(text) {
    let segments;
    try {
        segments = parseSemantic(text);
    } catch (e) {
        return [e.message];
    }
    const problems = [];
    const tagged = segments.filter(seg => seg.kind !== 'plain');
    if (tagged.length > MAX_TAGS_PER_QUESTION) {
        problems.push(`${tagged.length} tags (max ${MAX_TAGS_PER_QUESTION})`);
    }
    for (const seg of tagged) {
        const n = wordCount(seg.text);
        if (n > MAX_SPAN_WORDS) problems.push(`span "${seg.text}" is ${n} words (max ${MAX_SPAN_WORDS})`);
    }
    const total = wordCount(plainText(text));
    const taggedWords = tagged.reduce((sum, seg) => sum + wordCount(seg.text), 0);
    if (tagged.length >= SHARE_LIMIT_FROM_TAGS && total > 0 && taggedWords / total >= MAX_SPAN_SHARE) {
        problems.push(`tagged words are ${Math.round(100 * taggedWords / total)}% of the prompt (max ${Math.round(100 * MAX_SPAN_SHARE)}%)`);
    }
    return problems;
}

/**
 * The segments to show at a difficulty, with tags kept only where they are still
 * shown. A tag that fades comes back as a plain segment with its text.
 */
// Teacher switch ("Highlight Concepts & Constraints", Formulas & Hints). Off turns
// every cue into plain text, in the preview and the PDF alike. Set from the
// settings at render and export time (setCuesShown); on by default.
let cuesShown = true;
export function setCuesShown(on) { cuesShown = !!on; }

export function fadeForDifficulty(text, difficulty) {
    const showConcept = cuesShown && difficulty === 'Easy';
    const showConstraint = cuesShown && (difficulty === 'Easy' || difficulty === 'Medium');
    return parseSemantic(text).map(seg => {
        if (seg.kind === CONCEPT && !showConcept) return { text: seg.text, kind: 'plain' };
        if (seg.kind === CONSTRAINT && !showConstraint) return { text: seg.text, kind: 'plain' };
        return seg;
    });
}

/**
 * Keywords are bold at Easy and Medium, and plain at Hard (David's call, PR #323
 * follow-up). Change the Hard test here to bring them back there. Follows the
 * Highlight Concepts & Constraints switch, so turning that off turns this off too.
 */
function keywordsShown(difficulty) { return cuesShown && difficulty !== 'Hard'; }

/**
 * The prompt's segments at a difficulty. Plain text has its keywords marked **…**
 * (see core/keywords.js) unless `keywords` is false, as for an answer, working line
 * or key summary, which print plain. Cue segments keep their kind and text.
 */
export function promptSegments(text, difficulty, { keywords = true } = {}) {
    return fadeForDifficulty(text, difficulty).map(seg =>
        seg.kind === PLAIN && keywords && keywordsShown(difficulty) ? { text: boldKeywords(seg.text), kind: PLAIN } : seg);
}

/**
 * HTML for a prompt at a difficulty. `esc` escapes text for HTML (pass the
 * renderer's esc()). Concept spans use `sem-concept`; constraint spans use
 * `sem-constraint` on a <strong>; keywords use <strong>.
 */
export function semanticHtml(text, difficulty, esc) {
    return promptSegments(text, difficulty).map(seg => {
        const body = esc(seg.text);
        if (seg.kind === CONCEPT) return `<span class="sem-concept">${body}</span>`;
        if (seg.kind === CONSTRAINT) return `<strong class="sem-constraint">${body}</strong>`;
        return body.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    }).join('');
}

/**
 * The prompt in the PDF's emphasis form, at a difficulty. Cues and keywords both
 * become **…** (bold). Other text is unchanged.
 */
export function pdfMarkup(text, difficulty) {
    const s = String(text ?? '');
    if (!s.includes('{{')) return keywordsShown(difficulty) ? boldKeywords(s) : s;
    let segs;
    try { segs = promptSegments(s, difficulty); } catch { return s; }
    return segs.map(seg => (seg.kind === PLAIN ? seg.text : '**' + seg.text + '**')).join('');
}
