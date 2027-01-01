// =============================================================
// core/senior.js — the Stage 6 courses.
//
// Stage 6 is not one syllabus: Year 11 (Preliminary) and Year 12 (HSC) each
// have their own courses. The sidebar picks a year, then a course, and lists
// that course's focus areas (core/focusAreasSenior.js). `state.course` holds
// the pick; it only matters while Stage 6 is selected.
//
// `family` links the same subject across the two years, so switching year
// keeps the subject (Advanced stays Advanced). `areas` are the syllabus areas
// of study, in sidebar order: they are the headings Stage 6 uses in place of
// the K–10 strands. `reviews` is the earlier course whose topics this one lists
// as review, since its examination assumes them.
// =============================================================

export const SENIOR_YEARS = [
    { year: 11, label: 'Year 11', tag: 'Preliminary' },
    { year: 12, label: 'Year 12', tag: 'HSC' },
];

export const COURSES = [
    { id: 'std-11', year: 11, family: 'standard', name: 'Standard', fullName: 'Mathematics Standard',
        note: '2 units. The common course before Standard 1 or Standard 2.',
        areas: ['Algebra', 'Financial mathematics', 'Measurement', 'Networks', 'Statistics'] },
    { id: 'adv-11', year: 11, family: 'advanced', name: 'Advanced', fullName: 'Mathematics Advanced',
        note: '2 units. Calculus-based.',
        areas: ['Functions', 'Trigonometric functions', 'Exponential and logarithmic functions', 'Calculus', 'Statistical analysis'] },
    { id: 'ext1-11', year: 11, family: 'ext1', name: 'Extension 1', fullName: 'Mathematics Extension 1',
        note: '1 extra unit, studied with Advanced.',
        areas: ['Functions', 'Trigonometric functions', 'Combinatorics'] },
    { id: 'num-11', year: 11, family: 'numeracy', name: 'Numeracy', fullName: 'Numeracy (CEC)',
        note: '2 units. Content Endorsed Course: no HSC exam, no ATAR.',
        areas: ['Year 11 modules'] },
    { id: 'ls-11', year: 11, family: 'lifeskills', name: 'Life Skills', fullName: 'Mathematics Life Skills',
        note: '2 units, no ATAR. The same focus areas run across Years 11 and 12.',
        areas: ['Life Skills focus areas'] },

    { id: 'std1-12', year: 12, family: 'standard', reviews: 'std-11', name: 'Standard 1', fullName: 'Mathematics Standard 1',
        note: '2 units. HSC exam optional; needed for an ATAR.',
        areas: ['Algebra', 'Financial mathematics', 'Measurement', 'Statistics'] },
    { id: 'std2-12', year: 12, family: 'standard', reviews: 'std-11', name: 'Standard 2', fullName: 'Mathematics Standard 2',
        note: '2 units. HSC exam; counts towards the ATAR.',
        areas: ['Algebra', 'Financial mathematics', 'Measurement', 'Networks', 'Statistics'] },
    { id: 'adv-12', year: 12, family: 'advanced', reviews: 'adv-11', name: 'Advanced', fullName: 'Mathematics Advanced',
        note: '2 units. HSC exam; counts towards the ATAR.',
        areas: ['Functions', 'Sequences and series', 'Calculus', 'Statistical analysis', 'Financial mathematics'] },
    { id: 'ext1-12', year: 12, family: 'ext1', reviews: 'ext1-11', name: 'Extension 1', fullName: 'Mathematics Extension 1',
        note: '1 extra unit (3 in total), studied with Advanced.',
        areas: ['Proof', 'Vectors', 'Trigonometric functions', 'Calculus', 'Statistical analysis'] },
    { id: 'ext2-12', year: 12, family: 'ext2', name: 'Extension 2', fullName: 'Mathematics Extension 2',
        note: '1 extra unit (4 in total). Year 12 only, studied with Extension 1.',
        areas: ['Proof', 'Vectors', 'Complex numbers', 'Calculus', 'Mechanics'] },
    { id: 'num-12', year: 12, family: 'numeracy', name: 'Numeracy', fullName: 'Numeracy (CEC)',
        note: '2 units. Content Endorsed Course: no HSC exam, no ATAR.',
        areas: ['Year 12 modules'] },
    { id: 'ls-12', year: 12, family: 'lifeskills', name: 'Life Skills', fullName: 'Mathematics Life Skills',
        note: '2 units, no ATAR. The same focus areas run across Years 11 and 12.',
        areas: ['Life Skills focus areas'] },
];

/** The course a new or unreadable selection starts on. */
export const DEFAULT_COURSE = 'std-11';

/** The row for a course id, or null. */
export function courseInfo(id) {
    return COURSES.find(c => c.id === id) ?? null;
}

export function isKnownCourse(id) {
    return courseInfo(id) !== null;
}

/** A known course id, or the default (for saved or imported state). */
export function validCourse(id) {
    return isKnownCourse(id) ? id : DEFAULT_COURSE;
}

/** The earlier course whose topics this one offers as review, or null. */
export function reviewCourseOf(id) {
    return courseInfo(id)?.reviews ?? null;
}

export function coursesForYear(year) {
    return COURSES.filter(c => c.year === year);
}

/** "Year 11 Standard": the name a sheet prints in place of its stage. */
export function courseLabel(id) {
    const c = courseInfo(validCourse(id));
    return `Year ${c.year} ${c.name}`;
}

/** "Year 11 Mathematics Advanced". */
export function courseTitle(id) {
    const c = courseInfo(validCourse(id));
    return `Year ${c.year} ${c.fullName}`;
}

/**
 * The course to show after switching to `year` from `id`: the same family
 * there. Standard goes to Standard 2 in Year 12; Extension 2 has no Year 11
 * course, so it goes to Extension 1.
 */
export function courseForYear(id, year) {
    const from = courseInfo(validCourse(id));
    if (from.year === year) return from.id;
    if (from.family === 'standard') return year === 12 ? 'std2-12' : 'std-11';
    const family = from.family === 'ext2' ? 'ext1' : from.family;
    return coursesForYear(year).find(c => c.family === family)?.id ?? DEFAULT_COURSE;
}
