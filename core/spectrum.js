// =============================================================
// core/spectrum.js — the grade guide along the foot of each question page.
//
// Five rising steps, one per grade, E to A. The steps up to this page's level are filled, this
// page's own steps in black, and one sentence says what getting these questions right
// consistently points to. It is written for students and parents, so:
//   - it reads as a climb: a filled step is one reached, and the sentence looks up the scale;
//   - only C, B and A are lettered, so the Easy page shows two steps climbed on the way to C and
//     not an E and a D (the sidebar's hover text gives the teacher both letters);
//   - it never says one worksheet earns a grade ("consistently", "working towards A");
//   - each page stands alone, whichever pages print and in whatever order.
// Pure data (no DOM, no jsPDF), so the preview and the PDF print the same thing.
//
// Sources. Grades: NESA Common Grade Scale, Years 1 to 10 (arc.nesa.nsw.edu.au
// /go/7-8/common-grade-scale; curriculum.nsw.edu.au, reporting and using grades), where A is
// applying skills "to new situations". "The expected standard" for C, and familiar, new and
// complex situations for C, B and A, are the wording of the NSW Department of Education's
// sample primary school report. Stage 5 grades climb the same way (familiar, then unfamiliar,
// multi-step problems), so Stages 3 to 5 share one wording. Kindergarten has no grades: if
// Early Stage 1 is added, it needs a guide without them, as Stages 1 and 2 have.
// =============================================================

export const SPECTRUM_BANDS = ['easy', 'medium', 'hard'];

const GRADE_STEPS = ['E', 'D', 'C', 'B', 'A'];
const LETTERED = ['C', 'B', 'A'];

/** The steps each difficulty covers. */
const BAND_GRADES = { easy: ['E', 'D'], medium: ['C', 'B'], hard: ['A'] };

/**
 * Stages 3 to 5: the footer's sentence after the steps (`lead` is its bold opening), and the
 * sidebar's `short` form of it.
 */
const GRADE_TEXT = {
    easy:   {
        lead: 'Simple, familiar questions.',
        text: "Get these right consistently and you're ready to step up to C, the expected standard.",
        short: 'builds up to C',
    },
    medium: {
        lead: 'Familiar questions that take more thought.',
        text: "Get these right consistently and you're at C, the expected standard, or above.",
        short: 'is C or above',
    },
    hard:   {
        lead: 'Harder questions in new situations.',
        text: "Get these right consistently and you're working towards A.",
        short: 'works towards A',
    },
};

/** Stages 1 and 2: three steps with no letters, in words for a child and a parent to read together. */
const YOUNG_TEXT = {
    easy:   {
        lead: 'A good place to start.',
        text: "When you can do these every time, you're ready for something trickier.",
        short: 'is a good place to start',
    },
    medium: {
        lead: 'The main skills to learn.',
        text: "When you can do these every time, you're on track for your year.",
        short: 'covers the main skills',
    },
    hard:   {
        lead: 'A challenge.',
        text: "When you can do these every time, you're going further than expected.",
        short: 'is a challenge',
    },
};
const YOUNG_STAGES = ['Stage 1', 'Stage 2'];

/**
 * One question page's guide. A step's `state` is 'here' (this page's level), 'done' (below
 * it) or 'next' (above it); its `label` is the letter printed on it, or ''. `grades` is what
 * this page covers (none for Stages 1 and 2).
 *
 * @param {'easy'|'medium'|'hard'} band
 * @param {string} [stage='Stage 4']
 * @returns {{ band: string, grades: string[], steps: {label: string, state: string}[], lead: string, text: string, short: string } | null}
 */
export function spectrumLayout(band, stage = 'Stage 4') {
    const at = SPECTRUM_BANDS.indexOf(band);
    if (at < 0) return null;
    const young = YOUNG_STAGES.includes(stage);
    const scale = young ? SPECTRUM_BANDS : GRADE_STEPS;
    const here = young ? [band] : BAND_GRADES[band];
    const first = scale.indexOf(here[0]);
    const { lead, text, short } = (young ? YOUNG_TEXT : GRADE_TEXT)[band];
    return {
        band,
        grades: young ? [] : here,
        steps: scale.map((step, i) => ({
            label: LETTERED.includes(step) ? step : '',
            state: here.includes(step) ? 'here' : i < first ? 'done' : 'next',
        })),
        lead,
        text,
        short,
    };
}

/** Height of step `i` of `n`, as a fraction of the tallest: the steps rise from left to right. */
export function stepHeight(i, n) {
    return 0.6 + 0.4 * (i / (n - 1));
}

/** Plain-text description for screen readers. */
export function spectrumLabel(layout) {
    if (!layout) return '';
    const here = layout.steps.flatMap((s, i) => (s.state === 'here' ? [i + 1] : []));
    return `Step${here.length > 1 ? 's' : ''} ${here.join(' and ')} of ${layout.steps.length}. ${layout.lead} ${layout.text}`;
}

const BAND_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/**
 * The sidebar's line above a topic's question types, in the footer's words. `text` reads
 * "Easy builds up to C, Medium is C or above, Hard works towards A"; `title` gives the
 * footer's full sentence for each difficulty, for hover.
 */
export function difficultyLine(stage = 'Stage 4') {
    const layouts = SPECTRUM_BANDS.map(band => spectrumLayout(band, stage));
    return {
        text: layouts.map(l => `${BAND_NAMES[l.band]} ${l.short}`).join(', '),
        title: layouts.map(l =>
            `${BAND_NAMES[l.band]}${l.grades.length ? ` (${l.grades.join(' and ')})` : ''}: ${l.lead} ${l.text}`).join('\n'),
    };
}
