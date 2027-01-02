// =============================================================
// core/marks.js — what a question is worth, and the room it gives a student to earn it.
//
// A Stage 6 question carries `marks`, as an HSC paper prints them: 1 for an objective question or
// a single fact, 2 or 3 for working in steps, 4 or 5 for a long question. marksFor() works them out
// from the question's own working, so a change to the working changes the marks with it; a kind
// that knows better returns `marks` itself. Earlier stages carry none: each question counts as 1
// and keeps the working lines of its difficulty.
// Pure: the preview, the PDF and the answer key all read it, so their totals agree.
// =============================================================
import { workedSegments } from './worked.js';

const OBJECTIVE = /\n\(A\) /;
const PART = /^\([a-e]\) /;

/**
 * Marks for a question with worked steps. A step is a line of the working as its author wrote it
 * (a sentence); `parts` is the same working cut at every "=", which tells a long calculation from a short one.
 */
export function marksFor(q, difficulty) {
    if (q.marks) return q.marks;
    if (OBJECTIVE.test(q.clue ?? '') || q.diagram?.type === 'choices') return 1;
    const parts = workedSegments(q.worked), steps = parts.filter(s => s.hard).length;
    if (difficulty === 'Easy') return steps >= 2 && parts.length >= 3 ? 2 : 1;
    if (difficulty === 'Medium') return parts.length < 2 ? 1 : steps >= 3 && parts.length >= 4 ? 3 : 2;
    return parts.length < 3 ? 2 : steps >= 4 || parts.length >= 7 ? 4 : 3;
}

/** What a question counts for: its marks, or 1 when it carries none. */
export const marksOf = (q) => q?.marks ?? 1;
/** What a list of questions is out of. */
export const totalMarks = (questions) => questions.reduce((sum, q) => sum + marksOf(q), 0);
/** "3 marks", or '' for a question that carries none. */
export const marksText = (q) => (q?.marks ? `${q.marks} mark${q.marks === 1 ? '' : 's'}` : '');

/** Working lines by marks. With the answer line, that is about 33 mm of room for 2 marks, 50 mm for 3, 65 mm for 4 and 73 mm for 5. */
const LINES_BY_MARKS = { 1: 1, 2: 2, 3: 4, 4: 6, 5: 7 };
const LINES_BY_DIFFICULTY = { Hard: 3, Medium: 2 };

/** How many working lines a question is given. One with `noWorking` has no working area. */
export function workingLines(q) {
    if (q.noWorking) return 0;
    if (q.partMarks && q.diagram) return q.marks;   // the diagram takes some of the room, so two such questions share a page
    return LINES_BY_MARKS[q.marks] ?? LINES_BY_DIFFICULTY[q.difficulty] ?? 1;
}

// ── Where each mark is earned ───────────────────────────────────────────────
// The worked answers tick the line that earns each mark, as a marker does. A tick travels with its
// line as one invisible character, so the code that joins and wraps lines carries it along.
export const TICK = '\u0013';
/** What a tick means, printed once on each page of worked answers. */
export const TICK_KEY = 'One mark. Accept other correct methods.';
/** How many marks a printed line earns. */
export const ticksOf = (row) => row.split(TICK).length - 1;
export const withoutTicks = (row) => row.replaceAll(TICK, '');

/**
 * A question's working as workedSegments() cuts it, with TICK at the end of the lines that earn its
 * marks: the line that finishes each step, the last line always among them. With more steps than
 * marks, a step in words alone or one that only announces the next ("So:"), and then the earliest, go without; with fewer, a mark goes to a line part-way.
 * Nothing is ticked on a question worth 1, or on one with no marks.
 */
export function markedSegments(q) {
    const segs = workedSegments(q.worked), marks = q.marks ?? 0;
    if (marks < 2 || !segs.length) return segs;
    const starts = segs.flatMap((s, i) => (PART.test(s.text) ? [i] : [])), by = q.partMarks;
    // A question in parts earns each part's marks on that part's own lines.
    const earn = by && starts.length === by.length
        ? by.flatMap((m, p) => earning(segs, starts[p], starts[p + 1] ?? segs.length, m))
        : earning(segs, 0, segs.length, marks);
    return segs.map((s, i) => {
        const ticks = TICK.repeat(earn.filter(e => e === i).length);
        return ticks ? { ...s, text: s.text + ticks, ...(s.join != null && { join: s.join + ticks }) } : s;
    });
}

/** The lines from `from` up to `to` that earn `marks`, as indices. */
function earning(segs, from, to, marks) {
    const own = Array.from({ length: to - from }, (_, i) => from + i), last = to - 1;
    const earn = own.filter(i => i === last || segs[i + 1].hard);
    const inWords = (i) => i !== last && (!segs[i].text.includes('$') || segs[i].text.endsWith(':'));
    while (earn.length > marks) earn.splice(Math.max(0, earn.findIndex(inWords)), 1);
    const spare = own.filter(i => !earn.includes(i) && !inWords(i));
    while (earn.length < marks && spare.length) earn.push(spare.pop());
    while (earn.length < marks) earn.push(last);
    return earn;
}

/**
 * A long question's marking guide in words, one line per mark: `guide` on the question, an entry for
 * each mark saying what earns it. The worked answers print it under the answer, beside the ticks above.
 */
export const guideOfMarks = (q) => (Array.isArray(q.guide) ? q.guide : []);

// ── Written marking criteria ────────────────────────────────────────────────
// A question worth 3 or more that has no written guide of its own gets one from its working, laid
// out as NESA marking guidelines are: full marks for the correct solution, and fewer for getting as
// far as each ticked line. The levels come from the ticks, so the two always agree.
export const CRITERIA_FROM = 3;
const LEAD_IN = /^(?:and so|so|then|which|giving)\s+/;
const marksWords = (n) => `${n} mark${n === 1 ? '' : 's'}`;
/** A line that only finishes the one above it ("…, which is still more") is read with that line. */
const wholeLine = (segs, at) => (at && /^(?:which|giving)\b/.test(segs[at].text) ? `${lineWords(segs[at - 1].text)}, ${withoutTicks(segs[at].text).replace(/[:.]$/, '')}` : lineWords(segs[at].text));
const lineWords = (text) => withoutTicks(text).trim().replace(PART, '').replace(LEAD_IN, '').replace(/^\$=\s*/, '$').replace(/[:.]$/, '');

/** The levels for the ticked lines of one question or part, highest first. */
function levels(segs, marks, label) {
    const ticked = segs.flatMap((s, i) => Array(ticksOf(s.text)).fill(i));   // one entry a mark, in order
    const out = [`${label}${marksWords(marks)}: correct solution, with working.`];
    for (let k = marks - 1, last = segs.length - 1; k >= 1; k--) {
        const at = ticked[k - 1];
        // The last line is the solution itself; a line that earns two marks is listed once, at the higher.
        if (at === undefined || at === last || at === ticked[k]) continue;
        out.push(`${label}${marksWords(k)}: gets as far as: ${wholeLine(segs, at)}`);
    }
    return out;
}

/** The levels of a 2 mark question, for the marking guidelines (the worked copy doesn't print them). */
export function shortCriteria(q) {
    return q.marks === 2 ? levels(markedSegments(q), 2, '') : [];
}

/** The written criteria of a question worth 3 or more that has no `guide`: one line per level. */
export function criteriaOfMarks(q) {
    if (!(q.marks >= CRITERIA_FROM) || guideOfMarks(q).length) return [];
    const segs = markedSegments(q);
    if (!segs.length) return [];
    const starts = segs.flatMap((s, i) => (PART.test(s.text) ? [i] : [])), by = q.partMarks;
    if (!by || starts.length !== by.length) return levels(segs, q.marks, '');
    return by.flatMap((m, p) => levels(segs.slice(starts[p], starts[p + 1] ?? segs.length), m, `(${'abcde'[p]}) `));
}

/**
 * What is printed under a question's working: its own guide (a tick a line, `tick: true`), or the
 * criteria worked out above. [] for a question worth fewer than 3 marks with no guide.
 */
export function guideLines(q) {
    const own = guideOfMarks(q);
    return own.length ? own.map(text => ({ text, tick: true })) : criteriaOfMarks(q).map(text => ({ text, tick: false }));
}
