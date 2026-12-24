// =============================================================
// core/outcomesPrimary.js — NESA Stage 2 and Stage 3 outcomes
// (Mathematics K–10 Syllabus, 2022). Spread into STAGE_OUTCOMES by
// core/outcomes.js, in the same shape as the Stage 4 and Stage 5 entries.
//
// Sources, checked December 2026:
//   Stage 2: the statements on the syllabus outcomes page
//            (curriculum.nsw.edu.au, Mathematics K–10 (2022), Outcomes tab).
//   Stage 3: that page did not load its Stage 3 rows, so the statements come
//            from two published alignment documents that quote them (3P
//            Learning's NSW Stage 3 alignment and Mathletics' Year 6 scope and
//            sequence), which agree word for word. Check them against the
//            syllabus page when the first Stage 3 generator is built.
// Codes have no Core/Path letter in Stages 2 and 3 (MA2-RN-01, not MA2-RN-C-01).
// `focusArea` is the focus area's name: each focus area is taught in two parts,
// A and B, which share these codes.
// =============================================================

const WORKING_MATHEMATICALLY = {
    code: 'MAO-WM-01',
    contentLabel: 'Working mathematically',
    statement: 'develops understanding and fluency in mathematics through exploring and connecting mathematical concepts, choosing and applying mathematical techniques to solve problems, and communicating their thinking and reasoning coherently and clearly',
    appliesAll: true,
};

export const PRIMARY_STAGE_OUTCOMES = {
    'Stage 2': {
        label: 'Stage 2',
        years: 'Year 3–4',
        outcomes: [
            WORKING_MATHEMATICALLY,
            { code: 'MA2-RN-01', focusArea: 'Representing numbers using place value', contentLabel: 'Place value: whole numbers',
                statement: 'applies an understanding of place value and the role of zero to represent numbers to at least tens of thousands' },
            { code: 'MA2-RN-02', focusArea: 'Representing numbers using place value', contentLabel: 'Place value: decimals',
                statement: 'represents and compares decimals up to 2 decimal places using place value' },
            { code: 'MA2-AR-01', focusArea: 'Additive relations', contentLabel: 'Addition and subtraction strategies',
                statement: 'selects and uses mental and written strategies for addition and subtraction involving 2- and 3-digit numbers' },
            { code: 'MA2-AR-02', focusArea: 'Additive relations', contentLabel: 'Addition and subtraction number sentences',
                statement: 'completes number sentences involving addition and subtraction by finding missing values' },
            { code: 'MA2-MR-01', focusArea: 'Multiplicative relations', contentLabel: 'Multiplication and division to 10 × 10',
                statement: 'represents and uses the structure of multiplicative relations to 10 × 10 to solve problems' },
            { code: 'MA2-MR-02', focusArea: 'Multiplicative relations', contentLabel: 'Multiplication and division number sentences',
                statement: 'completes number sentences involving multiplication and division by finding missing values' },
            { code: 'MA2-PF-01', focusArea: 'Partitioned fractions', contentLabel: 'Partitioned fractions',
                statement: 'represents and compares halves, quarters, thirds and fifths as lengths on a number line and their related fractions formed by halving (eighths, sixths and tenths)' },
            { code: 'MA2-GM-01', focusArea: 'Geometric measure', contentLabel: 'Position: grid maps and directions',
                statement: 'uses grid maps and directional language to locate positions and follow routes' },
            { code: 'MA2-GM-02', focusArea: 'Geometric measure', contentLabel: 'Length',
                statement: 'measures and estimates lengths in metres, centimetres and millimetres' },
            { code: 'MA2-GM-03', focusArea: 'Geometric measure', contentLabel: 'Angles',
                statement: 'identifies angles and classifies them by comparing to a right angle' },
            { code: 'MA2-2DS-01', focusArea: 'Two-dimensional spatial structure', contentLabel: 'Two-dimensional shapes',
                statement: 'compares two-dimensional shapes and describes their features' },
            { code: 'MA2-2DS-02', focusArea: 'Two-dimensional spatial structure', contentLabel: 'Combining and splitting shapes',
                statement: 'performs transformations by combining and splitting two-dimensional shapes' },
            { code: 'MA2-2DS-03', focusArea: 'Two-dimensional spatial structure', contentLabel: 'Area',
                statement: 'estimates, measures and compares areas using square centimetres and square metres' },
            { code: 'MA2-3DS-01', focusArea: 'Three-dimensional spatial structure', contentLabel: 'Three-dimensional objects and nets',
                statement: 'makes and sketches models and nets of three-dimensional objects including prisms and pyramids' },
            { code: 'MA2-3DS-02', focusArea: 'Three-dimensional spatial structure', contentLabel: 'Capacity and volume',
                statement: 'estimates, measures and compares capacities (internal volumes) using litres, millilitres and volumes using cubic centimetres' },
            { code: 'MA2-NSM-01', focusArea: 'Non-spatial measure', contentLabel: 'Mass',
                statement: 'estimates, measures and compares the masses of objects using kilograms and grams' },
            { code: 'MA2-NSM-02', focusArea: 'Non-spatial measure', contentLabel: 'Time',
                statement: 'represents and interprets analog and digital time in hours, minutes and seconds' },
            { code: 'MA2-DATA-01', focusArea: 'Data', contentLabel: 'Collecting data and making graphs',
                statement: 'collects discrete data and constructs graphs using a given scale' },
            { code: 'MA2-DATA-02', focusArea: 'Data', contentLabel: 'Interpreting data',
                statement: 'interprets data in tables, dot plots and column graphs' },
            { code: 'MA2-CHAN-01', focusArea: 'Chance', contentLabel: 'Chance',
                statement: 'records and compares the results of chance experiments' },
        ],
    },
    'Stage 3': {
        label: 'Stage 3',
        years: 'Year 5–6',
        outcomes: [
            WORKING_MATHEMATICALLY,
            { code: 'MA3-RN-01', focusArea: 'Represents numbers', contentLabel: 'Whole numbers and their properties',
                statement: 'applies an understanding of place value and the role of zero to represent the properties of numbers' },
            { code: 'MA3-RN-02', focusArea: 'Represents numbers', contentLabel: 'Decimals to 3 places',
                statement: 'compares and orders decimals up to 3 decimal places' },
            { code: 'MA3-RN-03', focusArea: 'Represents numbers', contentLabel: 'Percentages',
                statement: 'determines percentages of quantities, and finds equivalent fractions and decimals for benchmark percentage values' },
            { code: 'MA3-AR-01', focusArea: 'Additive relations', contentLabel: 'Addition and subtraction',
                statement: 'selects and applies appropriate strategies to solve addition and subtraction problems' },
            { code: 'MA3-MR-01', focusArea: 'Multiplicative relations', contentLabel: 'Multiplication and division',
                statement: 'selects and applies appropriate strategies to solve multiplication and division problems' },
            { code: 'MA3-MR-02', focusArea: 'Multiplicative relations', contentLabel: 'Number sentences and order of operations',
                statement: 'constructs and completes number sentences involving multiplicative relations, applying the order of operations to calculations' },
            { code: 'MA3-RQF-01', focusArea: 'Representing quantity fractions', contentLabel: 'Comparing and ordering fractions',
                statement: 'compares and orders fractions with denominators of 2, 3, 4, 5, 6, 8 and 10' },
            { code: 'MA3-RQF-02', focusArea: 'Representing quantity fractions', contentLabel: 'Fractions of quantities',
                statement: 'determines 1/2, 1/4, 1/5 and 1/10 of measures and quantities' },
            { code: 'MA3-GM-01', focusArea: 'Geometric measure', contentLabel: 'Position: the coordinate plane',
                statement: 'locates and describes points on a coordinate plane' },
            { code: 'MA3-GM-02', focusArea: 'Geometric measure', contentLabel: 'Length and perimeter',
                statement: 'selects and uses the appropriate unit and device to measure lengths and distances including perimeters' },
            { code: 'MA3-GM-03', focusArea: 'Geometric measure', contentLabel: 'Angles',
                statement: 'measures and constructs angles, and identifies the relationships between angles on a straight line and angles at a point' },
            { code: 'MA3-2DS-01', focusArea: 'Two-dimensional spatial structure', contentLabel: 'Classifying two-dimensional shapes',
                statement: 'investigates and classifies two-dimensional shapes, including triangles and quadrilaterals based on their properties' },
            { code: 'MA3-2DS-02', focusArea: 'Two-dimensional spatial structure', contentLabel: 'Area of rectangles',
                statement: 'selects and uses the appropriate unit to calculate areas, including areas of rectangles' },
            { code: 'MA3-2DS-03', focusArea: 'Two-dimensional spatial structure', contentLabel: 'Area of parallelograms and triangles',
                statement: 'combines, splits and rearranges shapes to determine the area of parallelograms and triangles' },
            { code: 'MA3-3DS-01', focusArea: 'Three-dimensional spatial structure', contentLabel: 'Prisms and pyramids',
                statement: 'visualises, sketches and constructs three-dimensional objects, including prisms and pyramids, making connections to two-dimensional representations' },
            { code: 'MA3-3DS-02', focusArea: 'Three-dimensional spatial structure', contentLabel: 'Volume and capacity',
                statement: 'selects and uses the appropriate unit to estimate, measure and calculate volumes and capacities' },
            { code: 'MA3-NSM-01', focusArea: 'Non-spatial measure', contentLabel: 'Mass',
                statement: 'selects and uses the appropriate unit and device to measure the masses of objects' },
            { code: 'MA3-NSM-02', focusArea: 'Non-spatial measure', contentLabel: 'Time and duration',
                statement: 'measures and compares duration, using 12- and 24-hour time and am and pm notation' },
            { code: 'MA3-DATA-01', focusArea: 'Data', contentLabel: 'Graphs with many-to-one scales',
                statement: 'constructs graphs using many-to-one scales' },
            { code: 'MA3-DATA-02', focusArea: 'Data', contentLabel: 'Interpreting data displays',
                statement: 'interprets data displays, including timelines and line graphs' },
            { code: 'MA3-CHAN-01', focusArea: 'Chance', contentLabel: 'Chance',
                statement: 'conducts chance experiments and quantifies the probability' },
        ],
    },
};
