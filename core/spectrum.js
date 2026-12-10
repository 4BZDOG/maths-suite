// =============================================================
// core/spectrum.js — the difficulty spectrum printed along the foot of each
// question page.
//
// One scale runs from Easy to Hard. Each difficulty band owns a stretch of it,
// and the stretches join page to page: the Easy page runs off its right edge
// with an arrow, and the Medium page picks the line up at its left edge.
// Pure data and layout (no DOM, no jsPDF), so the preview and the PDF draw the
// same thing.
//
// Grade words are the NESA Common Grade Scale descriptors: the adjective in
// each grade's sentence ("a sound knowledge and understanding of the main
// areas of content", "an extensive knowledge and understanding of the
// content", and so on). Source: NESA Common Grade Scale, arc.nesa.nsw.edu.au
// /go/7-8/common-grade-scale and curriculum.nsw.edu.au (reporting and using
// grades). Change GRADE_WORDS here if a school uses a different scale.
// =============================================================

export const SPECTRUM_BANDS = ['easy', 'medium', 'hard'];

/** NESA Common Grade Scale: grade letter → descriptor word. */
export const GRADE_WORDS = {
    E: 'Elementary',
    D: 'Basic',
    C: 'Sound',
    B: 'Thorough',
    A: 'Extensive',
};

/**
 * The stops each band covers, left to right. Easy runs E → D, Medium C → B,
 * Hard A → Hard. A stop with no grade (the end of the scale) is the word itself.
 */
const BAND_STOPS = {
    easy:   [{ grade: 'E', word: GRADE_WORDS.E }, { grade: 'D', word: GRADE_WORDS.D }],
    medium: [{ grade: 'C', word: GRADE_WORDS.C }, { grade: 'B', word: GRADE_WORDS.B }],
    hard:   [{ grade: 'A', word: GRADE_WORDS.A }, { grade: null,  word: 'Hard' }],
};

/** Stop positions across one page's track, as fractions of its width. */
const STOP_AT = [0.25, 0.75];

/**
 * Layout for one question page's spectrum.
 *
 * `presentBands` lists the difficulties that have questions in this worksheet.
 * A page joins to its neighbour only when a neighbour in the scale (a lower or
 * higher difficulty) is present, so a worksheet with only Easy questions shows
 * a closed E → D track with no arrows.
 *
 * @param {'easy'|'medium'|'hard'} band
 * @param {string[]} presentBands
 * @returns {{ band: string, stops: {grade: string|null, word: string, at: number}[],
 *             joinLeft: boolean, joinRight: boolean } | null}
 */
export function spectrumLayout(band, presentBands = []) {
    const i = SPECTRUM_BANDS.indexOf(band);
    if (i < 0) return null;
    const present = new Set(presentBands);
    return {
        band,
        stops: BAND_STOPS[band].map((s, k) => ({ ...s, at: STOP_AT[k] })),
        joinLeft:  SPECTRUM_BANDS.slice(0, i).some(b => present.has(b)),
        joinRight: SPECTRUM_BANDS.slice(i + 1).some(b => present.has(b)),
    };
}

/** Plain-text description for screen readers, e.g. "Difficulty spectrum: E Elementary to D Basic". */
export function spectrumLabel(layout) {
    if (!layout) return '';
    const parts = layout.stops.map(s => (s.grade ? `${s.grade} ${s.word}` : s.word));
    return `Difficulty spectrum: ${parts.join(' to ')}`;
}
