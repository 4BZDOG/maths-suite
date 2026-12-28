// =============================================================
// core/exportPlan.js — how many pages an export makes, and which page is which.
//
// The PDF's own layout says how many pages each part of one set takes (`runs`, from
// planPreviewPages in pdf/pdfExport.js). This works out the rest: the copies, the blank
// sheets that duplex padding adds, and the parts that go to a PDF of their own. The export
// preview, the Blank tab and the preview's page numbers all read it, so they agree with
// the file. Pure; test/export-plan.test.mjs compares it with real exports.
// =============================================================

const BAND_PARTS = ['easy', 'medium', 'hard'];

/**
 * @param {object} o
 * @param {Array<{ part: string, pages: number }>} o.runs  one set's parts in print order
 *        ('formula', a band, 'blank', 'key', 'worked') and the pages each takes
 * @param {number} [o.copies]
 * @param {'off'|'odd'|'always'} [o.blankMode]  Blank page for duplex
 * @param {{ each: boolean, end: boolean, file: boolean }} [o.worked]  workedPlan()
 * @param {boolean} [o.keyFile]  the answer keys go to their own PDF (keyPlan().file)
 */
export function planExport({ runs, copies = 1, blankMode = 'off', worked = { each: true, end: false, file: false }, keyFile = false }) {
    const pagesOf = (part) => runs.filter(r => r.part === part).reduce((n, r) => n + r.pages, 0);
    const pads = (pages) => pages > 0 && (blankMode === 'always' || (blankMode === 'odd' && pages % 2 === 1));
    const inSet = runs.filter(r => !(r.part === 'worked' && !worked.each) && !(r.part === 'key' && keyFile));
    const perSet = inSet.reduce((n, r) => n + r.pages, 0);
    const workedPages = pagesOf('worked');
    const atEnd = worked.end ? workedPages : 0;

    // A blank sheet follows each set that something else follows: the next set, or the worked copies.
    const setPads = pads(perSet) ? copies - 1 + (worked.end ? 1 : 0) : 0;
    const workedPads = pads(atEnd) ? copies - 1 : 0;

    // The first page of each part, counted within its set as the footer prints it.
    const first = {};
    let next = 1;
    for (const r of inSet) { first[r.part] ??= next; next += r.pages; }

    return {
        perSet,
        blanks: setPads + workedPads,
        total: perSet * copies + atEnd * copies + setPads + workedPads,
        workedFile: worked.file ? workedPages * copies + (pads(workedPages) ? copies - 1 : 0) : 0,
        keyFile: keyFile ? pagesOf('key') * copies : 0,
        first,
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
        ? `Pages ${from}–${from + pages - 1} of ${plan.perSet}`
        : `Page ${from} of ${plan.perSet}`;
}
