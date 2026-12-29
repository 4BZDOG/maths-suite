// =============================================================
// core/exportPlan.js — how many pages an export makes, and which page is which.
//
// The PDF's own layout says how many pages each part of one set takes (`runs`, from
// planPreviewPages in pdf/pdfExport.js). This works out the rest: the different worksheets,
// the copies of each one, the blank sheets that duplex padding adds, and the parts that go to a
// PDF of their own. The export preview, the print overview, the Blank tab and the preview's page
// numbers all read it, so they agree with the file. Pure; test/export-plan.test.mjs compares it
// with real exports.
// =============================================================

const BAND_PARTS = ['easy', 'medium', 'hard'];
/** The parts a teacher keeps: with copies of the same worksheet they print once, after the copies. */
export const ANSWER_PARTS = ['key', 'worked'];

/**
 * The order one set prints its parts in when it is printed `each` times: what the students get
 * first (that part repeats), then the answers. One copy keeps the Page Order as it is, and so do
 * pages with nothing for students or no answers.
 * @param {string[]} parts  the parts in Page Order
 * @param {number} each
 * @returns {{ student: string[], answers: string[] }}  `answers` is empty when the set prints as one
 */
export function splitForCopies(parts, each) {
    const answers = parts.filter(p => ANSWER_PARTS.includes(p));
    if (each <= 1 || !answers.length || answers.length === parts.length) return { student: [...parts], answers: [] };
    return { student: parts.filter(p => !ANSWER_PARTS.includes(p)), answers };
}

/**
 * @param {object} o
 * @param {Array<{ part: string, pages: number }>} o.runs  one set's parts in print order
 *        ('formula', a band, 'blank', 'key', 'worked') and the pages each takes
 * @param {number} [o.copies]  different worksheets
 * @param {number} [o.each]    copies of each one
 * @param {'off'|'odd'|'always'} [o.blankMode]  Blank page for duplex
 * @param {{ each: boolean, end: boolean, file: boolean }} [o.worked]  workedPlan()
 * @param {boolean} [o.keyFile]  the answer keys go to their own PDF (keyPlan().file)
 */
export function planExport({ runs, copies = 1, each = 1, blankMode = 'off', worked = { each: true, end: false, file: false }, keyFile = false }) {
    const pagesOf = (part) => runs.filter(r => r.part === part).reduce((n, r) => n + r.pages, 0);
    const pads = (pages) => pages > 0 && (blankMode === 'always' || (blankMode === 'odd' && pages % 2 === 1));
    const inSet = runs.filter(r => !(r.part === 'worked' && !worked.each) && !(r.part === 'key' && keyFile));
    const { answers } = splitForCopies(inSet.map(r => r.part), each);
    const groups = [inSet.filter(r => !answers.includes(r.part)), inSet.filter(r => answers.includes(r.part))];
    const [perCopy, perAnswers] = groups.map(g => g.reduce((n, r) => n + r.pages, 0));
    const workedPages = pagesOf('worked');
    const atEnd = worked.end ? workedPages : 0;

    // A blank sheet follows each copy that something else follows: another copy, its answers, the
    // next set, or the worked copies.
    const last = worked.end ? 0 : 1;   // the very last piece has nothing after it
    const copyPads = pads(perCopy) ? copies * each - (perAnswers ? 0 : last) : 0;
    const answerPads = pads(perAnswers) ? copies - last : 0;
    const workedPads = pads(atEnd) ? copies - 1 : 0;

    // The first page of each part, counted within its copy (or its answers) as the footer prints it.
    const first = {}, of = {};
    groups.forEach((group, g) => {
        let next = 1;
        for (const r of group) { first[r.part] ??= next; of[r.part] = g ? perAnswers : perCopy; next += r.pages; }
    });

    const blanks = copyPads + answerPads + workedPads;
    const total = (perCopy * each + perAnswers + atEnd) * copies + blanks;
    const workedFile = worked.file ? workedPages * copies + (pads(workedPages) ? copies - 1 : 0) : 0;
    const keyFilePages = keyFile ? pagesOf('key') * copies : 0;
    return {
        perSet: perCopy + perAnswers,
        perCopy,
        perAnswers,
        blanks,
        total,
        workedFile,
        keyFile: keyFilePages,
        allFiles: total + workedFile + keyFilePages,
        first,
        of,
        pagesOf,
    };
}

/** The footer's page text for one part: "Page 2 of 6", "Pages 2–3 of 6", or '' when it does not print. */
export function pageNumberText(plan, part, keyFile = false) {
    const pages = plan.pagesOf(part);
    if (!pages) return '';
    if (part === 'key' && keyFile) return `Page 1 of ${pages}`;
    const from = plan.first[part];
    if (!from) return '';
    return pages > 1 && BAND_PARTS.includes(part)
        ? `Pages ${from}–${from + pages - 1} of ${plan.of[part]}`
        : `Page ${from} of ${plan.of[part]}`;
}
