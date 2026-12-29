// =============================================================
// generators/repeatKey.js — detects the same maths asked twice on one page.
//
// A question's "maths key" is every $...$ span in its clue, whitespace
// removed and joined with '|'. A question with no maths span but a diagram
// uses the diagram's data (labels stripped). Two questions repeat when they
// share a non-empty maths key AND the same answer. For multiple choice the
// answer is the correct option's text (not the letter), so "(B) 12" and
// "(D) 12" in different option orders count as the same answer.
//
// Used by generateMathsQuestions() to reject repeats while building a page,
// and by test/topics/page-repeats.test.mjs to check the finished pages.
// =============================================================

const MCQ_RE = /\n\([A-D]\) /;
const LABEL_KEY_RE = /label|text|title/i;

function stripLabels(value) {
    if (Array.isArray(value)) return value.map(stripLabels);
    if (value && typeof value === 'object') {
        const out = {};
        for (const k of Object.keys(value).sort()) {
            if (LABEL_KEY_RE.test(k)) continue;
            out[k] = stripLabels(value[k]);
        }
        return out;
    }
    return value;
}

/** Maths key of a question-like object ({clue, diagram}); '' when it has none. */
export function mathsKey(q) {
    const clue = String(q.clue || '');
    const spans = [...clue.matchAll(/\$([^$]*)\$/g)].map(m => m[1].replace(/\s+/g, ''));
    if (spans.length) return spans.join('|');
    // Four drawings to choose from are the same question in any order.
    if (q.diagram?.type === 'choices') return q.diagram.options.map(o => JSON.stringify(stripLabels(o))).sort().join('|');
    if (q.diagram) return JSON.stringify(stripLabels(q.diagram));
    return '';
}

/** Answer identity: the answer, or the correct option's text or drawing for multiple choice. */
export function answerIdentity(q) {
    if (MCQ_RE.test(String(q.clue || ''))) {
        return 'mcq:' + String(q.answerDisplay || '').replace(/^\([A-D]\)\s*/, '');
    }
    if (q.diagram?.type === 'choices') return 'pic:' + JSON.stringify(stripLabels(q.diagram.options['ABCD'.indexOf(q.answer)]));
    return String(q.answer);
}

/** Repeat key (maths key + answer), or null when the question has no maths to compare. */
export function repeatKey(q) {
    const key = mathsKey(q);
    return key ? key + '\u0001' + answerIdentity(q) : null;
}
