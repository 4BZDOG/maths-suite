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
    return LINES_BY_MARKS[q.marks] ?? LINES_BY_DIFFICULTY[q.difficulty] ?? 1;
}
