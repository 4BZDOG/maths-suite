// =============================================================
// core/spectrum.js — the grade guide along the foot of each question page.
//
// A row of five arrows, one per grade, E to A. The arrows up to this page's level are filled, this
// page's own in black, and one sentence says what getting these questions right
// consistently points to. It is written for students and parents, so:
//   - it reads as a path: a filled arrow is a step reached, and the sentence looks up the scale;
//   - only C, B and A are lettered, so the Easy page shows two steps taken on the way to C and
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
// Early Stage 1 is added, it needs a guide without them, as Stages 1 and 2 have. Year 12 has a
// guide per course, on the HSC bands: see YEAR_12.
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
 * Stage 6, Year 11: graded A to E too, on NESA's scale for Preliminary courses, which has no
 * "expected standard" at C. Those words are left out.
 */
const YEAR_11_TEXT = Object.fromEntries(Object.entries(GRADE_TEXT).map(([band, t]) =>
    [band, { ...t, text: t.text.replace(', the expected standard,', '').replace(', the expected standard', '') }]));

const BANDS = ['2', '3', '4', '5', '6'], E_BANDS = ['E2', 'E3', 'E4'];

/** The guide Stage 6 prints without a Year 12 course: Year 11, on the grades A to E. */
export const YEAR_11_GUIDE = 'year-11';

/**
 * Year 12: each course on the scale its HSC examination reports, lettered throughout. NESA keeps
 * Band 1 and Band E1 for work below the minimum standard, so no page aims at either and neither has an arrow.
 * `here` is the bands a page covers; two pages can share one, because a band is wide. The words follow
 * NESA's performance band descriptions for each course (curriculum.nsw.edu.au, course standards, checked
 * January 2027): what is familiar or unfamiliar, how many steps, and where reasons count. Which page suits
 * which band is our estimate. `note` is a line for the teacher on the answer key.
 */
const YEAR_12_NOTE = "Bands are a guide to each page's level, not an HSC result.";
const YEAR_12 = {
    'std1-12': {
        scale: BANDS,
        here: { easy: ['2', '3'], medium: ['4'], hard: ['5', '6'] },
        note: 'Bands are a guide, for the optional HSC exam. School assessment in Standard 1 is graded A to E.',
        text: {
            easy:   { lead: 'Simple, familiar questions.', text: "Get these right consistently and you're ready for Band 4, or a C at school.", short: 'builds up to Band 4' },
            medium: { lead: 'Familiar questions that take more thought.', text: "Get these right consistently and you're at Band 4, or C to B at school.", short: 'is Band 4' },
            hard:   { lead: 'Several steps, some in new situations.', text: "Get these right consistently and you're working towards Band 6, or an A at school.", short: 'works towards Band 6' },
        },
    },
    'std2-12': {
        scale: BANDS,
        here: { easy: ['2', '3'], medium: ['4', '5'], hard: ['5', '6'] },
        note: YEAR_12_NOTE,
        text: {
            easy:   { lead: 'Simple, familiar questions.', text: "Get these right consistently and you're ready to step up to Band 4.", short: 'builds up to Band 4' },
            medium: { lead: 'Familiar and some new situations.', text: "Get these right consistently and you're at Band 4 or 5.", short: 'is Band 4 or 5' },
            hard:   { lead: 'Several steps in new situations, with reasons.', text: "Get these right consistently and you're working towards Band 6.", short: 'works towards Band 6' },
        },
    },
    'adv-12': {
        scale: BANDS,
        here: { easy: ['2', '3'], medium: ['4', '5'], hard: ['5', '6'] },
        note: YEAR_12_NOTE,
        text: {
            easy:   { lead: 'Core skills in familiar questions.', text: "Get these right consistently and you're ready to step up to Band 4.", short: 'builds up to Band 4' },
            medium: { lead: 'More steps, in familiar and new situations.', text: "Get these right consistently and you're at Band 4 or 5.", short: 'is Band 4 or 5' },
            hard:   { lead: 'Several ideas together, with reasons.', text: "Get these right consistently and you're working towards Band 6.", short: 'works towards Band 6' },
        },
    },
    'ext1-12': {
        scale: E_BANDS,
        here: { easy: ['E2'], medium: ['E2', 'E3'], hard: ['E3', 'E4'] },
        note: YEAR_12_NOTE,
        text: {
            easy:   { lead: 'Standard Extension 1 skills.', text: "Get these right consistently and you're ready to step up to Band E3.", short: 'builds up to Band E3' },
            medium: { lead: 'Several steps, in familiar and new situations.', text: "Get these right consistently and you're working towards Band E3.", short: 'works towards Band E3' },
            hard:   { lead: 'New situations, with full reasoning.', text: "Get these right consistently and you're working towards Band E4.", short: 'works towards Band E4' },
        },
    },
    'ext2-12': {
        scale: E_BANDS,
        here: { easy: ['E2'], medium: ['E3'], hard: ['E4'] },
        note: YEAR_12_NOTE,
        text: {
            easy:   { lead: 'Standard Extension 2 skills.', text: "Get these right consistently and you're ready to step up to Band E3.", short: 'builds up to Band E3' },
            medium: { lead: 'Complex problems and proofs in several steps.', text: "Get these right consistently and you're at Band E3.", short: 'is Band E3' },
            hard:   { lead: 'Insight, with full and concise proof.', text: "Get these right consistently and you're working towards Band E4.", short: 'works towards Band E4' },
        },
    },
};

/** True when a guide has words of its own for this Year 12 course. */
export const hasCourseGuide = (course) => Object.hasOwn(YEAR_12, course);

/** The answer key's line about the bands, or '' for a guide on grades or on none. */
export const guideNote = (guide) => YEAR_12[guide]?.note ?? '';

/** The scale a guide climbs: its steps, which of them are lettered, the ones each page covers, and the words. */
function _schemeOf(guide) {
    if (hasCourseGuide(guide)) return { ...YEAR_12[guide], lettered: YEAR_12[guide].scale, grades: true };
    if (YOUNG_STAGES.includes(guide)) return { scale: SPECTRUM_BANDS, lettered: [], here: { easy: ['easy'], medium: ['medium'], hard: ['hard'] }, text: YOUNG_TEXT, grades: false };
    return { scale: GRADE_STEPS, lettered: LETTERED, here: BAND_GRADES, text: [YEAR_11_GUIDE, 'Stage 6'].includes(guide) ? YEAR_11_TEXT : GRADE_TEXT, grades: true };
}

/**
 * One question page's guide. A step's `state` is 'here' (this page's level), 'done' (below
 * it) or 'next' (above it); its `label` is the letter printed on it, or ''. `grades` is what
 * this page covers (none for Stages 1 and 2).
 *
 * @param {'easy'|'medium'|'hard'} band
 * @param {string} [guide='Stage 4']  a stage, or for Stage 6 YEAR_11_GUIDE or a Year 12 course id: guideOf() in core/selection.js
 * @returns {{ band: string, grades: string[], steps: {label: string, state: string}[], lead: string, text: string, short: string } | null}
 */
export function spectrumLayout(band, guide = 'Stage 4') {
    if (!SPECTRUM_BANDS.includes(band)) return null;
    const scheme = _schemeOf(guide);
    const here = scheme.here[band];
    const first = scheme.scale.indexOf(here[0]);
    const { lead, text, short } = scheme.text[band];
    return {
        band,
        grades: scheme.grades ? here : [],
        steps: scheme.scale.map((step, i) => ({
            label: scheme.lettered.includes(step) ? step : '',
            state: here.includes(step) ? 'here' : i < first ? 'done' : 'next',
        })),
        lead,
        text,
        short,
    };
}

/** Height (mm) of the guide's arrows, and the outline they are drawn with. */
export const GUIDE_H = 5;
export const GUIDE_STROKE = 0.3;
/** Height (mm) of a 7.5 pt capital, the size of the letters and the sentence: both centre on the arrows. */
export const GUIDE_CAP = 1.9;
const NOTCH = 1.5;           // how far each arrow's point reaches (mm)
const ARROW_GAP = 0.8;       // between one arrow and the next (mm)
const ARROW_W = { plain: 3.8, lettered: 6, young: 6.6 };

/**
 * The scale as a row of arrows, in mm from its top left corner: the PDF and the page both
 * draw these points. The first arrow starts square, on the page margin. A lettered arrow is
 * wider than the two before C, and `cx` is where its letter centres.
 * @returns {{ width: number, arrows: {points: number[][], cx: number, label: string, state: string}[] }}
 */
export function guideArrows(steps) {
    const inset = GUIDE_STROKE / 2, top = inset, foot = GUIDE_H - inset, mid = GUIDE_H / 2;
    const lettered = steps.some(s => s.label);
    let x = inset;
    const arrows = steps.map((s, i) => {
        const w = s.label ? ARROW_W.lettered : lettered ? ARROW_W.plain : ARROW_W.young;
        const points = [[x, top], [x + w, top], [x + w + NOTCH, mid], [x + w, foot], [x, foot]];
        if (i > 0) points.push([x + NOTCH, mid]);
        const cx = x + (w + NOTCH) / 2;
        x += w + ARROW_GAP + GUIDE_STROKE;
        return { points, cx, label: s.label, state: s.state };
    });
    return { width: x - ARROW_GAP - GUIDE_STROKE + NOTCH + inset, arrows };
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
export function difficultyLine(guide = 'Stage 4') {
    const layouts = SPECTRUM_BANDS.map(band => spectrumLayout(band, guide));
    const covers = l => hasCourseGuide(guide)
        ? ` (Band${l.grades.length > 1 ? 's' : ''} ${l.grades.join(' and ')})`
        : l.grades.length ? ` (${l.grades.join(' and ')})` : '';
    return {
        text: layouts.map(l => `${BAND_NAMES[l.band]} ${l.short}`).join(', '),
        title: [...layouts.map(l => `${BAND_NAMES[l.band]}${covers(l)}: ${l.lead} ${l.text}`), guideNote(guide)].filter(Boolean).join('\n'),
    };
}
