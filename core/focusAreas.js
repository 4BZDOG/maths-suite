// =============================================================
// core/focusAreas.js — the NESA focus areas the sidebar lists for a stage
// before their questions exist.
//
// The sidebar shows two kinds of row under each strand:
//   - live topics: STAGE_TOPICS (core/outcomes.js), with SUB_OPS and a
//     generator; ticking one puts questions on the sheet;
//   - planned focus areas: the rows below. They show greyed out and cannot be
//     ticked, with their outcome codes and the sub-topics they will cover, so
//     a teacher can see the whole syllabus and what has no questions.
//
// Each planned focus area:
//   id         stable id ('s2-rn'): used for DOM ids and in docs/stages/
//   name       the syllabus focus-area name (parts A and B share it)
//   strand     one of STRANDS (core/outcomes.js)
//   codes      the outcome codes it teaches (each in STAGE_OUTCOMES[stage])
//   subtopics  [{ label, code, ops? }]: the content groups a generator will cover,
//              in teaching order; the planned question types for each are in
//              docs/stages/stage-N.md under the same heading. `ops` names the
//              topic's sub-ops that already make it; a sub-topic without them
//              shows greyed out under the live topic until it is built
//   topic      the live topic key that now generates this focus area, or null.
//              Set it when a generator lands; the row then leaves the planned
//              list (plannedFocusAreas), the topic shows instead under the focus
//              area's name, and its unbuilt sub-topics stay listed greyed out.
//
// Stage 6 rows live in core/focusAreasSenior.js; each also names its `courses`,
// and its `strand` is an area of study from core/senior.js.
//
// The sub-topics were drafted from the syllabus content groups of each focus
// area. Parts A and B are not split here: which part each sub-topic belongs to
// is to be checked on the focus-area page when its generator is built.
// =============================================================

import { SENIOR_FOCUS_AREAS } from './focusAreasSenior.js';

const NA = 'Number and Algebra';
const MS = 'Measurement and Space';
const SP = 'Statistics and Probability';

export const FOCUS_AREAS = {
    'Stage 1': [
        { id: 's1-rwn', name: 'Representing whole numbers', strand: NA, codes: ['MA1-RWN-01', 'MA1-RWN-02'], topic: 'Whole Numbers', subtopics: [
            { label: 'Count forwards and backwards from any number', code: 'MA1-RWN-01', ops: ['order-compare'] },
            { label: 'Numbers before and after; odd and even', code: 'MA1-RWN-01', ops: ['order-compare'] },
            { label: 'Tens and ones, and hundreds', code: 'MA1-RWN-01', ops: ['place-value'] },
            { label: 'Order numbers on a number line', code: 'MA1-RWN-01', ops: ['order-compare'] },
            { label: 'Partition numbers to 1000', code: 'MA1-RWN-02', ops: ['partition'] },
            { label: 'Estimate to the nearest ten', code: 'MA1-RWN-02', ops: ['rounding'] },
        ] },
        { id: 's1-csq', name: 'Combining and separating quantities', strand: NA, codes: ['MA1-CSQ-01'], topic: 'Addition and Subtraction', subtopics: [
            { label: 'Number bonds to 10 and 20', code: 'MA1-CSQ-01', ops: ['mental'] },
            { label: 'Count on and back to add and subtract', code: 'MA1-CSQ-01', ops: ['mental'] },
            { label: 'Related addition and subtraction facts', code: 'MA1-CSQ-01', ops: ['missing'] },
            { label: 'Partition numbers to solve problems', code: 'MA1-CSQ-01', ops: ['problems'] },
            { label: 'Missing numbers in addition and subtraction', code: 'MA1-CSQ-01', ops: ['missing'] },
        ] },
        { id: 's1-fg', name: 'Forming groups', strand: NA, codes: ['MA1-FG-01'], topic: 'Multiplication and Division', subtopics: [
            { label: 'Skip count by 2s, 5s and 10s', code: 'MA1-FG-01', ops: ['groups'] },
            { label: 'Equal groups and arrays', code: 'MA1-FG-01', ops: ['groups'] },
            { label: 'Repeated addition', code: 'MA1-FG-01', ops: ['groups'] },
            { label: 'Sharing and grouping', code: 'MA1-FG-01', ops: ['divide'] },
        ] },
        { id: 's1-gm', name: 'Geometric measure', strand: MS, codes: ['MA1-GM-01', 'MA1-GM-02', 'MA1-GM-03'], topic: 'Length and Perimeter', subtopics: [
            { label: 'Describe positions and give directions', code: 'MA1-GM-01', ops: ['position'] },
            { label: 'Length with informal units', code: 'MA1-GM-02', ops: ['length'] },
            { label: 'Length in metres and centimetres', code: 'MA1-GM-02', ops: ['length'] },
            { label: 'Halves, quarters and eighths of a length', code: 'MA1-GM-03', ops: ['fraction-length'] },
        ] },
        { id: 's1-2ds', name: 'Two-dimensional spatial structure', strand: MS, codes: ['MA1-2DS-01', 'MA1-2DS-02'], topic: 'Shapes and Area', subtopics: [
            { label: 'Name and describe two-dimensional shapes', code: 'MA1-2DS-01', ops: ['shape-features'] },
            { label: 'Sides, vertices and quadrilaterals', code: 'MA1-2DS-01', ops: ['shape-features'] },
            { label: 'Area with informal units in rows and columns', code: 'MA1-2DS-02', ops: ['area'] },
        ] },
        { id: 's1-3ds', name: 'Three-dimensional spatial structure', strand: MS, codes: ['MA1-3DS-01', 'MA1-3DS-02'], topic: 'Primary 3D Shapes', subtopics: [
            { label: 'Name and describe three-dimensional objects', code: 'MA1-3DS-01', ops: ['objects'] },
            { label: 'Capacity with informal units', code: 'MA1-3DS-02', ops: ['capacity'] },
            { label: 'Volume by counting blocks', code: 'MA1-3DS-02', ops: ['volume'] },
        ] },
        { id: 's1-nsm', name: 'Non-spatial measure', strand: MS, codes: ['MA1-NSM-01', 'MA1-NSM-02'], topic: 'Primary Time and Mass', subtopics: [
            { label: 'Compare and measure mass with informal units', code: 'MA1-NSM-01', ops: ['mass'] },
            { label: 'Half-hour and quarter-hour time', code: 'MA1-NSM-02', ops: ['clock-time'] },
            { label: 'Order durations; days, weeks and months', code: 'MA1-NSM-02', ops: ['time-units'] },
        ] },
        { id: 's1-data', name: 'Data', strand: SP, codes: ['MA1-DATA-01', 'MA1-DATA-02'], topic: 'Primary Data', subtopics: [
            { label: 'Gather and sort data', code: 'MA1-DATA-01', ops: ['sort-tally'] },
            { label: 'Lists, tables and picture graphs', code: 'MA1-DATA-01', ops: ['sort-tally', 'picture-graph'] },
            { label: 'Describe and interpret data displays', code: 'MA1-DATA-02', ops: ['picture-graph'] },
        ] },
        { id: 's1-chan', name: 'Chance', strand: SP, codes: ['MA1-CHAN-01'], topic: 'Primary Chance', subtopics: [
            { label: 'Chance in everyday events', code: 'MA1-CHAN-01', ops: ['chance-words'] },
            { label: 'Will happen, might happen, will not happen', code: 'MA1-CHAN-01', ops: ['chance-words'] },
            { label: 'Possible and impossible outcomes', code: 'MA1-CHAN-01', ops: ['chance-words'] },
        ] },
    ],
    'Stage 2': [
        { id: 's2-rn', name: 'Representing numbers using place value', strand: NA, codes: ['MA2-RN-01', 'MA2-RN-02'], topic: 'Whole Numbers', subtopics: [
            { label: 'Read, write and order numbers to tens of thousands', code: 'MA2-RN-01', ops: ['place-value', 'order-compare'] },
            { label: 'Partition and regroup numbers using place value', code: 'MA2-RN-01', ops: ['partition'] },
            { label: 'Round numbers to the nearest 10, 100 or 1000', code: 'MA2-RN-01', ops: ['rounding'] },
            { label: 'Tenths and hundredths as decimals', code: 'MA2-RN-02', ops: ['decimals'] },
            { label: 'Compare and order decimals to 2 places', code: 'MA2-RN-02', ops: ['decimals'] },
        ] },
        { id: 's2-ar', name: 'Additive relations', strand: NA, codes: ['MA2-AR-01', 'MA2-AR-02'], topic: 'Addition and Subtraction', subtopics: [
            { label: 'Mental strategies for adding and subtracting', code: 'MA2-AR-01', ops: ['mental'] },
            { label: 'Written strategies with 2- and 3-digit numbers', code: 'MA2-AR-01', ops: ['written'] },
            { label: 'Estimate and check answers', code: 'MA2-AR-01', ops: ['problems'] },
            { label: 'Addition and subtraction with money', code: 'MA2-AR-01', ops: ['problems'] },
            { label: 'Missing numbers in number sentences', code: 'MA2-AR-02', ops: ['missing'] },
        ] },
        { id: 's2-mr', name: 'Multiplicative relations', strand: NA, codes: ['MA2-MR-01', 'MA2-MR-02'], topic: 'Multiplication and Division', subtopics: [
            { label: 'Multiplication facts to 10 × 10', code: 'MA2-MR-01', ops: ['facts'] },
            { label: 'Arrays, equal groups and multiples', code: 'MA2-MR-01', ops: ['groups'] },
            { label: 'Division as sharing and grouping, with remainders', code: 'MA2-MR-01', ops: ['divide'] },
            { label: 'Multiply 2-digit numbers by 1-digit numbers', code: 'MA2-MR-01', ops: ['multiply'] },
            { label: 'Missing numbers in multiplication and division', code: 'MA2-MR-02', ops: ['facts'] },
        ] },
        { id: 's2-pf', name: 'Partitioned fractions', strand: NA, codes: ['MA2-PF-01'], topic: 'Primary Fractions', subtopics: [
            { label: 'Halves, quarters and eighths', code: 'MA2-PF-01', ops: ['parts', 'fraction-of'] },
            { label: 'Thirds, sixths, fifths and tenths', code: 'MA2-PF-01', ops: ['parts'] },
            { label: 'Fractions on a number line', code: 'MA2-PF-01', ops: ['frac-line'] },
            { label: 'Equivalent fractions', code: 'MA2-PF-01', ops: ['equivalent'] },
            { label: 'Fractions greater than one', code: 'MA2-PF-01', ops: ['mixed'] },
        ] },
        { id: 's2-gm', name: 'Geometric measure', strand: MS, codes: ['MA2-GM-01', 'MA2-GM-02', 'MA2-GM-03'], topic: 'Length and Perimeter', subtopics: [
            { label: 'Grid maps, directions and routes', code: 'MA2-GM-01', ops: ['position'] },
            { label: 'Length in metres, centimetres and millimetres', code: 'MA2-GM-02', ops: ['length'] },
            { label: 'Perimeter', code: 'MA2-GM-02', ops: ['perimeter'] },
            { label: 'Angles compared with a right angle', code: 'MA2-GM-03', ops: ['angles'] },
        ] },
        { id: 's2-2ds', name: 'Two-dimensional spatial structure', strand: MS, codes: ['MA2-2DS-01', 'MA2-2DS-02', 'MA2-2DS-03'], topic: 'Shapes and Area', subtopics: [
            { label: 'Features of two-dimensional shapes', code: 'MA2-2DS-01', ops: ['shape-features'] },
            { label: 'Symmetry', code: 'MA2-2DS-01', ops: ['symmetry'] },
            { label: 'Combine, split and move shapes', code: 'MA2-2DS-02', ops: ['transform'] },
            { label: 'Area in square centimetres and square metres', code: 'MA2-2DS-03', ops: ['area'] },
        ] },
        { id: 's2-3ds', name: 'Three-dimensional spatial structure', strand: MS, codes: ['MA2-3DS-01', 'MA2-3DS-02'], topic: 'Primary 3D Shapes', subtopics: [
            { label: 'Prisms, pyramids and their nets', code: 'MA2-3DS-01', ops: ['objects', 'nets'] },
            { label: 'Capacity in litres and millilitres', code: 'MA2-3DS-02', ops: ['capacity'] },
            { label: 'Volume in cubic centimetres', code: 'MA2-3DS-02', ops: ['volume'] },
        ] },
        { id: 's2-nsm', name: 'Non-spatial measure', strand: MS, codes: ['MA2-NSM-01', 'MA2-NSM-02'], topic: 'Primary Time and Mass', subtopics: [
            { label: 'Mass in kilograms and grams', code: 'MA2-NSM-01', ops: ['mass'] },
            { label: 'Analog and digital time', code: 'MA2-NSM-02', ops: ['clock-time'] },
            { label: 'Units of time and calendars', code: 'MA2-NSM-02', ops: ['time-units'] },
        ] },
        { id: 's2-data', name: 'Data', strand: SP, codes: ['MA2-DATA-01', 'MA2-DATA-02'], topic: 'Primary Data', subtopics: [
            { label: 'Collect and record data', code: 'MA2-DATA-01', ops: ['sort-tally'] },
            { label: 'Column graphs and dot plots with a given scale', code: 'MA2-DATA-01', ops: ['column-graph', 'dot-plot'] },
            { label: 'Read and interpret tables and graphs', code: 'MA2-DATA-02', ops: ['interpret', 'picture-graph'] },
        ] },
        { id: 's2-chan', name: 'Chance', strand: SP, codes: ['MA2-CHAN-01'], topic: 'Primary Chance', subtopics: [
            { label: 'Language of chance', code: 'MA2-CHAN-01', ops: ['chance-words'] },
            { label: 'List the outcomes of an experiment', code: 'MA2-CHAN-01', ops: ['outcomes'] },
            { label: 'Record and compare results of chance experiments', code: 'MA2-CHAN-01', ops: ['experiments'] },
        ] },
    ],
    'Stage 3': [
        { id: 's3-rn', name: 'Represents numbers', strand: NA, codes: ['MA3-RN-01', 'MA3-RN-02', 'MA3-RN-03'], topic: 'Whole Numbers', subtopics: [
            { label: 'Numbers in the millions and billions', code: 'MA3-RN-01', ops: ['place-value', 'order-compare', 'partition'] },
            { label: 'Round numbers to a given place', code: 'MA3-RN-01', ops: ['rounding'] },
            { label: 'Primes, composites, squares and factors', code: 'MA3-RN-01', ops: ['factors'] },
            { label: 'Negative numbers on a number line', code: 'MA3-RN-01', ops: ['negatives'] },
            { label: 'Decimals to thousandths: place value, compare and order', code: 'MA3-RN-02', ops: ['decimals'] },
            { label: 'Benchmark percentages, fractions and decimals', code: 'MA3-RN-03', ops: ['percentages'] },
            { label: 'Percentage of a quantity', code: 'MA3-RN-03', ops: ['percentages'] },
        ] },
        { id: 's3-ar', name: 'Additive relations', strand: NA, codes: ['MA3-AR-01'], topic: 'Addition and Subtraction', subtopics: [
            { label: 'Add and subtract whole numbers', code: 'MA3-AR-01', ops: ['mental', 'written', 'missing'] },
            { label: 'Add and subtract decimals', code: 'MA3-AR-01', ops: ['decimals'] },
            { label: 'Estimate and check, including money problems', code: 'MA3-AR-01', ops: ['problems'] },
        ] },
        { id: 's3-mr', name: 'Multiplicative relations', strand: NA, codes: ['MA3-MR-01', 'MA3-MR-02'], topic: 'Multiplication and Division', subtopics: [
            { label: 'Multiply by 1- and 2-digit numbers', code: 'MA3-MR-01', ops: ['multiply'] },
            { label: 'Divide by 1-digit numbers, with remainders', code: 'MA3-MR-01', ops: ['divide'] },
            { label: 'Multiply and divide decimals by 10, 100 and 1000', code: 'MA3-MR-01', ops: ['decimals-x'] },
            { label: 'Multiply decimals by whole numbers', code: 'MA3-MR-01', ops: ['decimals-x'] },
            { label: 'Order of operations', code: 'MA3-MR-02', ops: ['order-ops'] },
            { label: 'Complete number sentences', code: 'MA3-MR-02', ops: ['facts'] },
        ] },
        { id: 's3-rqf', name: 'Representing quantity fractions', strand: NA, codes: ['MA3-RQF-01', 'MA3-RQF-02'], topic: 'Primary Fractions', subtopics: [
            { label: 'Compare and order fractions', code: 'MA3-RQF-01', ops: ['compare', 'frac-line', 'equivalent'] },
            { label: 'Mixed numerals and improper fractions', code: 'MA3-RQF-01', ops: ['mixed'] },
            { label: 'Add and subtract fractions with related denominators', code: 'MA3-RQF-01', ops: ['add-sub'] },
            { label: 'Fractions of measures and quantities', code: 'MA3-RQF-02', ops: ['fraction-of'] },
        ] },
        { id: 's3-gm', name: 'Geometric measure', strand: MS, codes: ['MA3-GM-01', 'MA3-GM-02', 'MA3-GM-03'], topic: 'Length and Perimeter', subtopics: [
            { label: 'Points on the coordinate plane', code: 'MA3-GM-01', ops: ['position'] },
            { label: 'Length, distance and converting units', code: 'MA3-GM-02', ops: ['length'] },
            { label: 'Perimeter', code: 'MA3-GM-02', ops: ['perimeter'] },
            { label: 'Measure and construct angles', code: 'MA3-GM-03', ops: ['angles'] },
            { label: 'Angles on a straight line and at a point', code: 'MA3-GM-03', ops: ['angles'] },
        ] },
        { id: 's3-2ds', name: 'Two-dimensional spatial structure', strand: MS, codes: ['MA3-2DS-01', 'MA3-2DS-02', 'MA3-2DS-03'], topic: 'Shapes and Area', subtopics: [
            { label: 'Classify triangles and quadrilaterals', code: 'MA3-2DS-01', ops: ['shape-features'] },
            { label: 'Area of rectangles', code: 'MA3-2DS-02', ops: ['area'] },
            { label: 'Area of parallelograms and triangles', code: 'MA3-2DS-03', ops: ['area-triangles'] },
        ] },
        { id: 's3-3ds', name: 'Three-dimensional spatial structure', strand: MS, codes: ['MA3-3DS-01', 'MA3-3DS-02'], topic: 'Primary 3D Shapes', subtopics: [
            { label: 'Prisms, pyramids, nets and views', code: 'MA3-3DS-01', ops: ['objects', 'nets'] },
            { label: 'Volume of rectangular prisms', code: 'MA3-3DS-02', ops: ['volume'] },
            { label: 'Volume and capacity: cubic centimetres and millilitres', code: 'MA3-3DS-02', ops: ['capacity'] },
        ] },
        { id: 's3-nsm', name: 'Non-spatial measure', strand: MS, codes: ['MA3-NSM-01', 'MA3-NSM-02'], topic: 'Primary Time and Mass', subtopics: [
            { label: 'Mass in grams, kilograms and tonnes', code: 'MA3-NSM-01', ops: ['mass'] },
            { label: '12- and 24-hour time', code: 'MA3-NSM-02', ops: ['time-24'] },
            { label: 'Duration and timetables', code: 'MA3-NSM-02', ops: ['duration'] },
        ] },
        { id: 's3-data', name: 'Data', strand: SP, codes: ['MA3-DATA-01', 'MA3-DATA-02'], topic: 'Primary Data', subtopics: [
            { label: 'Graphs with many-to-one scales', code: 'MA3-DATA-01', ops: ['column-graph', 'picture-graph'] },
            { label: 'Line graphs and timelines', code: 'MA3-DATA-02', ops: ['line-graph'] },
            { label: 'Interpret and compare data displays', code: 'MA3-DATA-02', ops: ['interpret', 'dot-plot'] },
        ] },
        { id: 's3-chan', name: 'Chance', strand: SP, codes: ['MA3-CHAN-01'], topic: 'Primary Chance', subtopics: [
            { label: 'Outcomes and the probability scale from 0 to 1', code: 'MA3-CHAN-01', ops: ['chance-words', 'outcomes'] },
            { label: 'Probability as a fraction, decimal or percentage', code: 'MA3-CHAN-01', ops: ['probability'] },
            { label: 'Expected and observed results', code: 'MA3-CHAN-01', ops: ['experiments'] },
        ] },
    ],
    'Stage 6': SENIOR_FOCUS_AREAS,
};

/**
 * Every focus area listed for a stage (planned or built). `course` narrows a
 * stage with courses (Stage 6) to one of them; rows without `courses` always pass.
 */
export function focusAreasForStage(stage, course) {
    const rows = FOCUS_AREAS[stage] ?? [];
    return course ? rows.filter(fa => !fa.courses || fa.courses.includes(course)) : rows;
}

/** The stage's focus area that a live topic answers, or null. */
export function focusAreaForTopic(stage, topic) {
    return focusAreasForStage(stage).find(fa => fa.topic === topic) ?? null;
}

/** The sub-topics of a built focus area that no sub-op makes yet. */
export function unbuiltSubtopics(fa) {
    return fa ? fa.subtopics.filter(st => !st.ops?.length) : [];
}

/** The focus areas of a stage that have no generator yet: shown greyed out in the sidebar. */
export function plannedFocusAreas(stage, course) {
    return focusAreasForStage(stage, course).filter(fa => !fa.topic);
}
