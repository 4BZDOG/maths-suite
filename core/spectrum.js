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
//
// Grade profiles are the short form of the A–E general descriptors for Stage 4
// and Stage 5 (NSW K–10 Mathematics Syllabus, 2022): how a question at that
// grade is set and what the student has to do. The footer is one row, so each
// profile is a few words.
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

/** Grade letter → what a question at that grade looks like, per stage. */
export const GRADE_PROFILES = {
    'Stage 4': {
        A: 'unfamiliar, multi-step',
        B: 'applied, two-step',
        C: 'routine, familiar',
        D: 'scaffolded, single-step',
        E: 'guided, recognition',
    },
    'Stage 5': {
        A: 'synthesis, abstract',
        B: 'multi-step, applied',
        C: 'core routine',
        D: 'direct formula',
        E: 'identification',
    },
};

/**
 * The stops each band covers, left to right. Easy runs E → D, Medium C → B,
 * Hard A. Hard has no closing stop: its track runs on past A as an open,
 * dashed end, so the scale heads towards A without claiming that grade.
 */
const BAND_STOPS = {
    easy:   [{ grade: 'E', word: GRADE_WORDS.E }, { grade: 'D', word: GRADE_WORDS.D }],
    medium: [{ grade: 'C', word: GRADE_WORDS.C }, { grade: 'B', word: GRADE_WORDS.B }],
    hard:   [{ grade: 'A', word: GRADE_WORDS.A }],
};

/**
 * Stop positions across one page's track, as fractions of its width. Each label
 * is written to the right of its stop, so the second stop sits far enough along
 * that its label fits before the right margin.
 */
const STOP_AT = [0.12, 0.6];

/**
 * Where the Hard stop (Extensive) sits: the middle of the last column of the
 * question grid, as a fraction of the track. Two columns put it in the right-hand
 * column (its middle is past the centre gutter, about 76% across); one column
 * puts it in the middle of the page. Its ring and label are centred there as one
 * unit, so the label is not clipped by the right-hand arrow.
 */
const LAST_COLUMN_CENTRE = { 1: 0.5, 2: 0.76 };

/**
 * Layout for one question page's spectrum.
 *
 * `presentBands` lists the difficulties that have questions in this worksheet.
 * A page joins to its neighbour only when a neighbour in the scale (a lower or
 * higher difficulty) is present, so a worksheet with only Easy questions shows
 * a closed E → D track with no arrows. `stage` picks the grade profiles, and
 * `cols` (1 or 2) places the Hard stop in the last column of the question grid.
 *
 * Each stop carries `word` (the grade descriptor, printed bold), `profile` (printed
 * after it) and `label`, the two together, e.g. "Sound: routine, familiar". `at` is
 * the stop's place along the track; `centred` means the ring and label are centred
 * on `at` rather than starting at it.
 *
 * `openEnd` is true for the top band (Hard): the track trails on past its last
 * stop with a dashed line and an open arrowhead, not a closing tick.
 *
 * @param {'easy'|'medium'|'hard'} band
 * @param {string[]} presentBands
 * @param {'Stage 4'|'Stage 5'} [stage='Stage 4']
 * @param {1|2} [cols=2]
 *
 * @returns {{ band: string, stops: {grade: string, word: string, profile: string,
 *             label: string, at: number, centred: boolean}[], joinLeft: boolean,
 *             joinRight: boolean, openEnd: boolean } | null}
 */
export function spectrumLayout(band, presentBands = [], stage = 'Stage 4', cols = 2) {
    const i = SPECTRUM_BANDS.indexOf(band);
    if (i < 0) return null;
    const present = new Set(presentBands);
    const profiles = GRADE_PROFILES[stage] ?? GRADE_PROFILES['Stage 4'];
    const isHard = band === 'hard';
    return {
        band,
        stops: BAND_STOPS[band].map((s, k) => {
            const profile = profiles[s.grade];
            return {
                ...s,
                profile,
                label: `${s.word}: ${profile}`,
                at: isHard ? (LAST_COLUMN_CENTRE[cols] ?? LAST_COLUMN_CENTRE[2]) : STOP_AT[k],
                centred: isHard,
            };
        }),
        joinLeft:  SPECTRUM_BANDS.slice(0, i).some(b => present.has(b)),
        joinRight: SPECTRUM_BANDS.slice(i + 1).some(b => present.has(b)),
        openEnd:   i === SPECTRUM_BANDS.length - 1,
    };
}

/** Plain-text description for screen readers, e.g. "Difficulty spectrum: E Elementary (guided, recognition) to D Basic (scaffolded, single-step)". */
export function spectrumLabel(layout) {
    if (!layout) return '';
    const parts = layout.stops.map(s => `${s.grade} ${s.word} (${s.profile})`);
    const tail = layout.openEnd ? ', heading towards A, not guaranteed' : '';
    return `Difficulty spectrum: ${parts.join(' to ')}${tail}`;
}

const BAND_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/**
 * Grade label for a question type in the sidebar. Every question type uses the same
 * three difficulty bands, so the label is one shared model. `text` reads e.g.
 * "E–D · C–B · towards A"; `title` gives each band's stops and profiles for hover.
 *
 * @param {'Stage 4'|'Stage 5'} [stage='Stage 4']
 * @returns {{ text: string, title: string }}
 */
export function gradeBandChip(stage = 'Stage 4') {
    const layouts = SPECTRUM_BANDS.map(band => spectrumLayout(band, [], stage));
    const text = layouts
        .map(l => (l.openEnd ? `towards ${l.stops.map(s => s.grade).join('')}` : l.stops.map(s => s.grade).join('–')))
        .join(' · ');
    const title = layouts
        .map(l => {
            const stops = l.stops.map(s => `${s.grade} ${s.word} (${s.profile})`).join(' to ');
            const tail = l.openEnd ? ', heading towards A, not guaranteed' : '';
            return `${BAND_NAMES[l.band]}: ${stops}${tail}`;
        })
        .join('\n');
    return { text, title };
}
