// =============================================================
// core/outcomes.js — NESA syllabus outcome data
//
// Structure is stage-keyed throughout so Stage 5, Early Stage 1,
// etc. can be added without touching existing Stage 4 data.
//
// Stage 5 codes, statements and Core/Path placement are the NESA
// Mathematics K–10 Syllabus (2022) focus areas, checked against the
// focus-area pages on 6 December 2026. Path = the Stage 5 Path focus areas
// (Stn / Adv / Ext pathways to Stage 6). The Stage 5 topic → code mapping is
// derived from the outcome tags in SUB_OPS (generators/subOps.js), so it
// cannot drift from the questions each option makes.
// =============================================================

import { SUB_OPS, subOpCodeIn } from '../generators/subOps.js';
import { PRIMARY_STAGE_OUTCOMES } from './outcomesPrimary.js';
import { SENIOR_STAGE_OUTCOMES } from './outcomesSenior.js';
import { SENIOR_FOCUS_AREAS } from './focusAreasSenior.js';
import { reviewStageOf, stageHasCourses } from './stages.js';
import { reviewCourseOf } from './senior.js';

export { DEFAULT_STAGE } from './stages.js';

// ---- Strand organisation (NESA K–10 Mathematics) ------------
// Stage 6 has no strands: core/senior.js lists each course's areas of study.
export const STRANDS = [
    'Number and Algebra',
    'Measurement and Space',
    'Statistics and Probability',
];

export const TOPIC_STRAND_MAP = {
    // Number and Algebra
    'Integers':                 'Number and Algebra',
    'Decimals':                 'Number and Algebra',
    'Rounding':                 'Number and Algebra',
    'Fractions':                'Number and Algebra',
    'Percentages':              'Number and Algebra',
    'Financial Maths':          'Number and Algebra',
    'Ratios & Rates':           'Number and Algebra',
    'Algebra':                  'Number and Algebra',
    'Indices':                  'Number and Algebra',
    'Algebraic Indices':        'Number and Algebra',
    'Equations':                'Number and Algebra',
    'Linear Relationships':     'Number and Algebra',
    'Non-linear Relationships': 'Number and Algebra',
    'Variation & Rates of Change': 'Number and Algebra',
    'Networks':                 'Number and Algebra',
    'Polynomials':              'Number and Algebra',
    'Logarithms':               'Number and Algebra',
    'Functions':                'Number and Algebra',
    // Measurement and Space
    'Length':                   'Measurement and Space',
    'Area':                     'Measurement and Space',
    'Volume':                   'Measurement and Space',
    'Time':                     'Measurement and Space',
    'Properties of Geometrical Figures': 'Measurement and Space',
    "Pythagoras' Theorem":      'Measurement and Space',
    'Trigonometry':             'Measurement and Space',
    'Geometry':                 'Measurement and Space',
    // Statistics and Probability
    'Data Classification and Visualisation': 'Statistics and Probability',
    'Statistics':               'Statistics and Probability',
    'Probability':              'Statistics and Probability',
    // Primary stages
    'Whole Numbers':            'Number and Algebra',
    'Shapes and Area':          'Measurement and Space',
    'Length and Perimeter':     'Measurement and Space',
    'Addition and Subtraction': 'Number and Algebra',
    'Multiplication and Division': 'Number and Algebra',
    'Primary Fractions':        'Number and Algebra',
    'Primary Data':             'Statistics and Probability',
    'Primary Chance':           'Statistics and Probability',
    'Primary Time and Mass': 'Measurement and Space',
    'Primary 3D Shapes': 'Measurement and Space',
    // Stage 6: the course's area of study (core/senior.js)
    ...Object.fromEntries(SENIOR_FOCUS_AREAS.filter(fa => fa.topic).map(fa => [fa.topic, fa.strand])),
};

// ---- Topics available per stage ----
// Topics are ordered to mirror the NESA Mathematics K–10 (2022) focus-area
// sequence within each strand. 'Geometry' is retained as an internal umbrella
// generator (used by the split Measurement & Space focus areas) but is not
// listed here, so it no longer appears as its own selector entry.
// In Stage 5, topics whose ops are all Stage 4 content (Integers, Decimals,
// Fractions, Percentages, Ratios & Rates, Length, Time, Pythagoras, Data
// Classification) are listed under "Stage 4 review" by the sidebar.
// Stage 6 takes its topics from the focus areas that name one (core/focusAreasSenior.js):
// the list here is every course's, and getTopicsForStage(stage, course) narrows it to one.
export const STAGE_TOPICS = {
    'Stage 1': ['Whole Numbers', 'Addition and Subtraction', 'Multiplication and Division', 'Length and Perimeter', 'Shapes and Area', 'Primary Data', 'Primary Chance', 'Primary Time and Mass', 'Primary 3D Shapes'],
    'Stage 2': ['Whole Numbers', 'Addition and Subtraction', 'Multiplication and Division', 'Primary Fractions', 'Length and Perimeter', 'Shapes and Area', 'Primary Data', 'Primary Chance', 'Primary Time and Mass', 'Primary 3D Shapes'],
    'Stage 3': ['Whole Numbers', 'Addition and Subtraction', 'Multiplication and Division', 'Primary Fractions', 'Length and Perimeter', 'Shapes and Area', 'Primary Data', 'Primary Chance', 'Primary Time and Mass', 'Primary 3D Shapes'],
    'Stage 4': [
        // Number and Algebra
        'Integers', 'Decimals', 'Rounding', 'Fractions', 'Percentages',
        'Financial Maths', 'Ratios & Rates',
        'Algebra', 'Indices', 'Equations', 'Linear Relationships',
        // Measurement and Space
        'Length', 'Area', 'Volume', 'Time',
        'Properties of Geometrical Figures', "Pythagoras' Theorem",
        // Statistics and Probability
        'Data Classification and Visualisation', 'Statistics', 'Probability',
    ],
    'Stage 5': [
        // Number and Algebra
        'Integers', 'Decimals', 'Rounding', 'Fractions', 'Percentages',
        'Financial Maths', 'Ratios & Rates',
        'Algebra', 'Indices', 'Algebraic Indices', 'Equations',
        'Linear Relationships', 'Non-linear Relationships', 'Variation & Rates of Change',
        // Measurement and Space
        'Length', 'Time', 'Area', 'Volume', 'Properties of Geometrical Figures',
        "Pythagoras' Theorem", 'Trigonometry',
        // Statistics and Probability
        'Data Classification and Visualisation', 'Statistics', 'Probability',
        // Stage 5 Path focus areas (shown only when Path content is enabled)
        'Networks', 'Polynomials', 'Logarithms', 'Functions',
    ],
    'Stage 6': SENIOR_FOCUS_AREAS.map(fa => fa.topic).filter(Boolean),
};

// ---- Full outcome definitions per stage ---------------------
export const STAGE_OUTCOMES = {
    ...PRIMARY_STAGE_OUTCOMES,
    ...SENIOR_STAGE_OUTCOMES,
    'Stage 4': {
        label: 'Stage 4',
        years: 'Year 7–8',
        outcomes: [
            {
                code: 'MAO-WM-01',
                contentLabel: 'Working mathematically',
                statement: 'develops understanding and fluency in mathematics through exploring and connecting mathematical concepts, choosing and applying mathematical techniques to solve problems, and communicating their thinking and reasoning coherently and clearly',
                appliesAll: true,
            },
            {
                code: 'MA4-INT-C-01',
                contentLabel: 'Computation with integers',
                statement: 'compares, orders and calculates with integers to solve problems',
            },
            {
                code: 'MA4-FRC-C-01',
                contentLabel: 'Fractions, decimals and percentages',
                statement: 'represents and operates with fractions, decimals and percentages to solve problems',
            },
            {
                code: 'MA4-ALG-C-01',
                contentLabel: 'Algebraic techniques',
                statement: 'generalises number properties to operate with algebraic expressions including expansion and factorisation',
            },
            {
                code: 'MA4-EQU-C-01',
                contentLabel: 'Equations',
                statement: 'solves linear equations of up to 2 steps and quadratic equations of the form ax² = c',
            },
            {
                code: 'MA4-LIN-C-01',
                contentLabel: 'Linear relationships',
                statement: 'creates and displays number patterns and finds graphical solutions to problems involving linear relationships',
            },
            {
                code: 'MA4-ARE-C-01',
                contentLabel: 'Area',
                statement: 'applies knowledge of area and composite area involving triangles, quadrilaterals and circles to solve problems',
            },
            {
                code: 'MA4-GEO-C-01',
                contentLabel: 'Properties of geometrical figures',
                statement: 'identifies and applies the properties of triangles and quadrilaterals to solve problems',
            },
            {
                code: 'MA4-ANG-C-01',
                contentLabel: 'Angle relationships',
                statement: 'applies angle relationships to solve problems, including those related to transversals on sets of parallel lines',
            },
            {
                code: 'MA4-PYT-C-01',
                contentLabel: "Right-angled triangles (Pythagoras' theorem)",
                statement: "applies Pythagoras' theorem to solve problems in various contexts",
            },
            {
                code: 'MA4-LEN-C-01',
                contentLabel: 'Length',
                statement: 'applies knowledge of the perimeter of plane shapes and the circumference of circles to solve problems',
            },
            {
                code: 'MA4-VOL-C-01',
                contentLabel: 'Volume',
                statement: 'applies knowledge of volume and capacity to solve problems involving right prisms and cylinders',
            },
            {
                code: 'MA4-DAT-C-01',
                contentLabel: 'Data classification and visualisation',
                statement: 'classifies and displays data using a variety of graphical representations',
            },
            {
                code: 'MA4-DAT-C-02',
                contentLabel: 'Data analysis',
                statement: 'analyses simple datasets using measures of centre, range and shape of the data',
            },
            {
                code: 'MA4-RAT-C-01',
                contentLabel: 'Ratios and rates',
                statement: 'solves problems involving ratios and rates, and analyses distance–time graphs',
            },
            {
                code: 'MA4-PRO-C-01',
                contentLabel: 'Probability',
                statement: 'solves problems involving the probabilities of simple chance experiments',
            },
            {
                code: 'MA4-IND-C-01',
                contentLabel: 'Indices',
                statement: 'operates with primes and roots, positive-integer and zero indices involving numerical bases and establishes the relevant index laws',
            },
            // No time or trigonometry outcome: time is Stage 3 content (offered here
            // as review, with no code) and trigonometry starts at MA5-TRG-C-01.
        ],
    },
    'Stage 5': {
        label: 'Stage 5',
        years: 'Year 9–10',
        outcomes: [
            {
                code: 'MAO-WM-01',
                contentLabel: 'Working mathematically',
                statement: 'develops understanding and fluency in mathematics through exploring and connecting mathematical concepts, choosing and applying mathematical techniques to solve problems, and communicating their thinking and reasoning coherently and clearly',
                appliesAll: true,
            },
            // ---- Core focus areas ----
            {
                code: 'MA5-FIN-C-01',
                contentLabel: 'Financial mathematics A',
                statement: 'solves financial problems involving simple interest, earning money and spending money',
            },
            {
                code: 'MA5-FIN-C-02',
                contentLabel: 'Financial mathematics B',
                statement: 'solves financial problems involving compound interest and depreciation',
            },
            {
                code: 'MA5-MAG-C-01',
                contentLabel: 'Numbers of any magnitude',
                statement: 'solves measurement problems by using scientific notation to represent numbers and rounding to a given number of significant figures',
            },
            {
                code: 'MA5-ALG-C-01',
                contentLabel: 'Algebraic techniques A',
                statement: 'simplifies algebraic fractions with numerical denominators and expands algebraic expressions',
            },
            {
                code: 'MA5-IND-C-01',
                contentLabel: 'Indices A',
                statement: 'simplifies algebraic expressions involving positive-integer and zero indices, and establishes the meaning of negative indices for numerical bases',
            },
            {
                code: 'MA5-EQU-C-01',
                contentLabel: 'Equations A',
                statement: 'solves linear equations of up to 3 steps, limited to one algebraic fraction',
            },
            {
                code: 'MA5-LIN-C-01',
                contentLabel: 'Linear relationships A',
                statement: 'determines the midpoint, gradient and length of an interval, and graphs linear relationships, with and without digital tools',
            },
            {
                code: 'MA5-LIN-C-02',
                contentLabel: 'Linear relationships B',
                statement: 'graphs and interprets linear relationships using the gradient/slope-intercept form',
            },
            {
                code: 'MA5-NLI-C-01',
                contentLabel: 'Non-linear relationships A',
                statement: 'identifies connections between algebraic and graphical representations of quadratic and exponential relationships in various contexts',
            },
            {
                code: 'MA5-NLI-C-02',
                contentLabel: 'Non-linear relationships B',
                statement: 'identifies and compares features of parabolas and exponential curves in various contexts',
            },
            {
                code: 'MA5-TRG-C-01',
                contentLabel: 'Trigonometry A',
                statement: 'applies trigonometric ratios to solve right-angled triangle problems',
            },
            {
                code: 'MA5-TRG-C-02',
                contentLabel: 'Trigonometry B',
                statement: 'applies trigonometry to solve problems, including bearings and angles of elevation and depression',
            },
            {
                code: 'MA5-ARE-C-01',
                contentLabel: 'Area and surface area A',
                statement: 'solves problems involving the surface area of right prisms and practical problems involving the area of composite shapes and solids',
            },
            {
                code: 'MA5-VOL-C-01',
                contentLabel: 'Volume A',
                statement: 'solves problems involving the volume of composite solids consisting of right prisms and cylinders',
            },
            {
                code: 'MA5-GEO-C-01',
                contentLabel: 'Properties of geometrical figures A',
                statement: 'identifies and applies the properties of similar figures and scale drawings to solve problems',
            },
            {
                code: 'MA5-DAT-C-01',
                contentLabel: 'Data analysis A',
                statement: 'compares and analyses datasets using summary statistics and graphical representations',
            },
            {
                code: 'MA5-DAT-C-02',
                contentLabel: 'Data analysis B',
                statement: 'displays and interprets datasets involving bivariate data',
            },
            {
                code: 'MA5-PRO-C-01',
                contentLabel: 'Probability A',
                statement: 'solves problems involving probabilities in multistage chance experiments and simulations',
            },
            // ---- Path focus areas (shown only when "Include Path content" is on) ----
            {
                code: 'MA5-ALG-P-01',
                contentLabel: 'Algebraic techniques B',
                statement: 'simplifies algebraic fractions involving indices, and expands and factorises algebraic expressions',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-ALG-P-02',
                contentLabel: 'Algebraic techniques C',
                statement: 'selects and applies appropriate algebraic techniques to operate with algebraic fractions, and expands, factorises and simplifies algebraic expressions',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-IND-P-01',
                contentLabel: 'Indices B',
                statement: 'applies the index laws to operate with algebraic expressions involving negative-integer indices',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-IND-P-02',
                contentLabel: 'Indices C',
                statement: 'describes and performs operations with surds and fractional indices',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-EQU-P-01',
                contentLabel: 'Equations B',
                statement: 'solves monic quadratic equations, linear inequalities and cubic equations of the form ax³ = k',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-EQU-P-02',
                contentLabel: 'Equations C',
                statement: 'solves linear equations of more than 3 steps, monic and non-monic quadratic equations, and linear simultaneous equations',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-LIN-P-01',
                contentLabel: 'Linear relationships C',
                statement: 'describes and applies transformations, the midpoint, gradient/slope and distance formulas, and equations of lines to solve problems',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-NLI-P-01',
                contentLabel: 'Non-linear relationships C',
                statement: 'interprets and compares non-linear relationships and their transformations, both algebraically and graphically',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-RAT-P-01',
                contentLabel: 'Variation and rates of change A',
                statement: 'identifies and solves problems involving direct and inverse variation and their graphical representations',
                pathway: 'path', pathTags: ['Stn', 'Adv'],
            },
            {
                code: 'MA5-RAT-P-02',
                contentLabel: 'Variation and rates of change B',
                statement: 'analyses and constructs graphs relating to rates of change',
                pathway: 'path', pathTags: ['Stn', 'Adv'],
            },
            {
                code: 'MA5-POL-P-01',
                contentLabel: 'Polynomials',
                statement: 'defines, operates with and graphs polynomials and applies the factor and remainder theorems to solve problems',
                pathway: 'path', pathTags: ['Adv', 'Ext'],
            },
            {
                code: 'MA5-LOG-P-01',
                contentLabel: 'Logarithms',
                statement: 'establishes and applies the laws of logarithms to solve problems',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-FNC-P-01',
                contentLabel: 'Functions and other graphs',
                statement: 'uses function notation to describe and graph functions of one variable and graphs inequalities in one and 2 variables',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-TRG-P-01',
                contentLabel: 'Trigonometry C',
                statement: 'applies Pythagoras’ theorem and trigonometry to solve 3-dimensional problems and applies the sine, cosine and area rules to solve 2-dimensional problems, including bearings',
                pathway: 'path', pathTags: ['Stn', 'Adv'],
            },
            {
                code: 'MA5-TRG-P-02',
                contentLabel: 'Trigonometry D',
                statement: 'establishes and applies the properties of trigonometric functions and finds solutions to trigonometric equations',
                pathway: 'path', pathTags: ['Adv'],
            },
            {
                code: 'MA5-ARE-P-01',
                contentLabel: 'Area and surface area B',
                statement: 'applies knowledge of the surface area of right pyramids and cones, spheres and composite solids to solve problems',
                pathway: 'path', pathTags: ['Stn', 'Adv'],
            },
            {
                code: 'MA5-VOL-P-01',
                contentLabel: 'Volume B',
                statement: 'applies knowledge of the volume of right pyramids, cones and spheres to solve problems involving related composite solids',
                pathway: 'path', pathTags: ['Stn', 'Adv'],
            },
            {
                code: 'MA5-GEO-P-01',
                contentLabel: 'Properties of geometrical figures B',
                statement: 'establishes conditions for congruent triangles and similar triangles and solves problems relating to properties of similar figures and plane shapes',
                pathway: 'path', pathTags: ['Ext'],
            },
            {
                code: 'MA5-GEO-P-02',
                contentLabel: 'Properties of geometrical figures C',
                statement: 'constructs proofs involving congruent triangles and similar triangles and proves properties of plane shapes',
                pathway: 'path', pathTags: ['Ext'],
            },
            {
                code: 'MA5-CIR-P-01',
                contentLabel: 'Circle geometry',
                statement: 'applies deductive reasoning to prove circle theorems and solve related problems',
                pathway: 'path', pathTags: ['Ext'],
            },
            {
                code: 'MA5-NET-P-01',
                contentLabel: 'Introduction to networks',
                statement: 'solves problems involving the characteristics of graphs/networks, planar graphs and Eulerian trails and circuits',
                pathway: 'path', pathTags: ['Stn'],
            },
            {
                code: 'MA5-DAT-P-01',
                contentLabel: 'Data analysis C',
                statement: 'plans, conducts and reviews a statistical inquiry into a question of interest',
                pathway: 'path', pathTags: ['Stn', 'Adv'],
            },
            {
                code: 'MA5-PRO-P-01',
                contentLabel: 'Probability B',
                statement: 'solves problems involving Venn diagrams, 2-way tables and conditional probability',
                pathway: 'path', pathTags: ['Adv'],
            },
        ],
    },
};

// ---- Topic key → display name + outcome codes ---------------
// Stage 4 codes are listed here. Stage 5 codes are NOT typed in: they are
// derived below from each op's `outcome` tag in SUB_OPS, so the topic map and
// the generated questions cannot disagree. Keys match the generator's
// topic registry keys (generators/topics/index.js). Each entry's `outcomes` is stage-keyed.
export const TOPIC_OUTCOME_MAP = {
    'Integers': {
        displayName: 'Computation with Integers',
        outcomes: { 'Stage 4': ['MA4-INT-C-01'] },
    },
    'Decimals': {
        displayName: 'Decimals',
        outcomes: { 'Stage 4': ['MA4-FRC-C-01'] },
    },
    'Rounding': {
        displayName: 'Rounding',
        outcomes: { 'Stage 4': ['MA4-FRC-C-01'] },
    },
    'Fractions': {
        displayName: 'Fractions',
        outcomes: { 'Stage 4': ['MA4-FRC-C-01'] },
    },
    'Percentages': {
        displayName: 'Percentages',
        outcomes: { 'Stage 4': ['MA4-FRC-C-01'] },
    },
    'Algebra': {
        displayName: 'Algebraic Techniques',
        outcomes: {
            // No MA4-LIN-C-01: no Algebra template teaches linear relationships
            // (those live under Linear Relationships).
            'Stage 4': ['MA4-ALG-C-01', 'MA4-EQU-C-01'],
        },
    },
    'Geometry': {
        displayName: 'Measurement & Geometry',
        outcomes: {
            'Stage 4': ['MA4-ARE-C-01', 'MA4-GEO-C-01', 'MA4-ANG-C-01', 'MA4-PYT-C-01', 'MA4-LEN-C-01'],
        },
    },
    'Statistics': {
        displayName: 'Data Analysis',
        outcomes: {
            'Stage 4': ['MA4-DAT-C-01', 'MA4-DAT-C-02'],
        },
    },
    'Financial Maths': {
        displayName: 'Financial Mathematics',
        outcomes: {
            'Stage 4': ['MA4-FRC-C-01'],
        },
    },
    'Probability': {
        displayName: 'Probability',
        outcomes: {
            'Stage 4': ['MA4-PRO-C-01'],
        },
    },
    'Ratios & Rates': {
        displayName: 'Ratios & Rates',
        outcomes: {
            'Stage 4': ['MA4-RAT-C-01'],
        },
    },
    // Stage 5 only topics
    'Trigonometry': {
        displayName: 'Right-Angled Triangles (Trigonometry)',
        outcomes: {
        },
    },
    'Non-linear Relationships': {
        displayName: 'Non-linear Relationships',
        outcomes: {},
    },
    // ── 2022-syllabus focus areas (added in the alignment pass) ──────────
    'Indices': {
        displayName: 'Indices',
        outcomes: {
            'Stage 4': ['MA4-IND-C-01'],
        },
    },
    'Algebraic Indices': {
        displayName: 'Algebraic Indices',
        outcomes: {
            // Index laws applied to algebraic (pronumeral) bases. Shares the
            // Indices outcome codes — MA4 establishes the laws, MA5 extends to
            // integer/zero indices and algebraic simplification.
            'Stage 4': ['MA4-IND-C-01'],
        },
    },
    'Equations': {
        displayName: 'Equations',
        outcomes: {
            // NESA Equations focus area — granular linear-equation solving,
            // including substitution into formulas. MA4 covers up-to-2-step
            // linear equations; MA5 extends to multi-step and fraction forms.
            'Stage 4': ['MA4-EQU-C-01'],
        },
    },
    'Linear Relationships': {
        displayName: 'Linear Relationships',
        outcomes: {
            'Stage 4': ['MA4-LIN-C-01'],
        },
    },
    'Properties of Geometrical Figures': {
        displayName: 'Properties of Geometrical Figures',
        outcomes: {
            // Stage 4: angle relationships and basic figure properties.
            'Stage 4': ['MA4-GEO-C-01', 'MA4-ANG-C-01'],
        },
    },
    // ── Measurement & Space focus areas (split from the Geometry umbrella) ──
    'Length': {
        displayName: 'Length',
        outcomes: {
            'Stage 4': ['MA4-LEN-C-01'],
        },
    },
    'Area': {
        displayName: 'Area and Surface Area',
        outcomes: {
            'Stage 4': ['MA4-ARE-C-01'],
        },
    },
    'Volume': {
        displayName: 'Volume',
        outcomes: {
            'Stage 4': ['MA4-VOL-C-01'],
        },
    },
    'Time': {
        displayName: 'Time',
        // Stage 3 content: no Stage 4 or 5 outcome (getQuestionOutcomeCodes prints MA3-NSM-02).
        outcomes: {
            'Stage 4': [],
        },
    },
    "Pythagoras' Theorem": {
        displayName: "Pythagoras' Theorem",
        outcomes: {
            'Stage 4': ['MA4-PYT-C-01'],
        },
    },
    'Data Classification and Visualisation': {
        displayName: 'Data Classification and Visualisation',
        outcomes: {
            'Stage 4': ['MA4-DAT-C-01'],
        },
    },
    'Variation & Rates of Change': {
        displayName: 'Variation & Rates of Change',
        outcomes: {},
    },
    // ── Stage 5 Path new topics ──────────────────────────────────────────
    'Networks': {
        displayName: 'Networks',
        outcomes: {},
    },
    'Polynomials': {
        displayName: 'Polynomials',
        outcomes: {},
    },
    'Logarithms': {
        displayName: 'Logarithms',
        outcomes: {},
    },
    'Functions': {
        displayName: 'Functions and Graphs',
        outcomes: {},
    },
};

// Stage 5 outcome codes per topic, taken from the op tags. Stage 5 codes come
// first; Stage 4 review codes (for Stage 4-only ops) follow, and are shown in
// Stage 5 with a review flag by getOutcomesForTopics().
for (const topic of Object.keys(SUB_OPS)) {
    const entry = TOPIC_OUTCOME_MAP[topic] ?? (TOPIC_OUTCOME_MAP[topic] = { displayName: topic, outcomes: {} });
    const codes = [];
    for (const op of SUB_OPS[topic]) {
        const code = subOpCodeIn(op, 'Stage 5');
        if (code && !codes.includes(code)) codes.push(code);
    }
    const s5 = codes.filter(c => c.startsWith('MA5-'));
    const review = codes.filter(c => c.startsWith('MA4-') && !s5.includes(c));
    entry.outcomes['Stage 5'] = [...s5, ...review];
}

// Stages 1 to 3 and 6: each topic's codes come from its ops' tags too (subOpCodeIn per stage).
for (const stage of ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 6']) {
    for (const topic of STAGE_TOPICS[stage]) {
        const entry = TOPIC_OUTCOME_MAP[topic] ?? (TOPIC_OUTCOME_MAP[topic] = { displayName: topic, outcomes: {} });
        const codes = [];
        for (const op of SUB_OPS[topic] || []) {
            if (!op.stages?.includes(stage)) continue;
            const code = subOpCodeIn(op, stage);
            if (code && !codes.includes(code)) codes.push(code);
        }
        entry.outcomes[stage] = codes;
    }
}

// ---- Helper functions ----------------------------------------

/** Returns the UI display name for a topic key, or the key itself as fallback. */
export function getTopicDisplayName(topicKey) {
    return TOPIC_OUTCOME_MAP[topicKey]?.displayName ?? topicKey;
}

/**
 * Returns topic keys available for a given stage. In a stage with courses (Stage 6), `course`
 * keeps the topics of that course's focus areas, then those of the earlier course it reviews;
 * without it every course's topics come back.
 */
export function getTopicsForStage(stage, course) {
    const topics = STAGE_TOPICS[stage] ?? [];
    if (!course || !stageHasCourses(stage)) return topics;
    return [...topics.filter(t => _courseTopics(course).has(t)), ...getReviewTopics(stage, course)];
}
const _courseTopics = (course) => new Set(SENIOR_FOCUS_AREAS.filter(fa => fa.courses.includes(course)).map(fa => fa.topic));

/** The topics a course lists as review: those of the course before it (Year 11 Standard, for Standard 1 and 2). */
export function getReviewTopics(stage, course) {
    const earlier = stageHasCourses(stage) && reviewCourseOf(course);
    if (!earlier) return [];
    const theirs = _courseTopics(earlier);
    return (STAGE_TOPICS[stage] ?? []).filter(t => theirs.has(t));
}

/**
 * Returns the array of outcome code strings for a topic key in a given stage.
 * @param {string} topicKey
 * @param {string} stage  - e.g. 'Stage 4'
 * @returns {string[]}
 */
export function getTopicOutcomeCodes(topicKey, stage = 'Stage 4') {
    return TOPIC_OUTCOME_MAP[topicKey]?.outcomes?.[stage] ?? [];
}

/**
 * Returns the outcome object for a code as seen from `stage`. A Stage 4 code
 * shown in Stage 5 (a review op) resolves to the Stage 4 entry with
 * `review: true`. Returns null for an unknown code.
 */
export function findOutcome(code, stage = 'Stage 4') {
    const own = STAGE_OUTCOMES[stage]?.outcomes.find(o => o.code === code);
    if (own) return own;
    const reviewStage = reviewStageOf(stage);
    if (reviewStage) {
        const earlier = STAGE_OUTCOMES[reviewStage]?.outcomes.find(o => o.code === code);
        if (earlier) return { ...earlier, review: true };
    }
    return null;
}

/**
 * The outcome codes one sub-op's questions print in `stage`: the op's own code when that stage
 * lists it, else the topic's codes for that stage (the rule getQuestionOutcomeCodes follows).
 * A Stage 5 code on a both-stage op therefore never reaches the Stage 4 sidebar.
 * @param {string} topic  - SUB_OPS key
 * @param {{ outcome?: string|null }} op
 * @param {string} stage  - e.g. 'Stage 4'
 * @returns {string[]}
 */
export function opOutcomeCodesIn(topic, op, stage) {
    const code = subOpCodeIn(op, stage);
    if (code && findOutcome(code, stage)) return [code];
    return getTopicOutcomeCodes(topic, stage);
}

/**
 * Outcome codes to print on one generated question: the outcome of the
 * sub-op that made it (item.notes = topic key, item.subOp = op key) when that
 * code is valid for `stage`, else the topic's codes.
 * @param {{ notes?: string, subOp?: string }} item
 * @param {string} stage
 * @returns {string[]}
 */
export function getQuestionOutcomeCodes(item, stage = 'Stage 4') {
    const op = item?.subOp ? (SUB_OPS[item.notes] || []).find(o => o.key === item.subOp) : null;
    let code = subOpCodeIn(op, stage);
    // A frequency table or stem-and-leaf plot asked for its mean, median, mode or range tests the
    // summary statistic (DAT-C-02), not the display (DAT-C-01).
    if (item?.notes === 'Statistics' && code === 'MA4-DAT-C-01' && /\b(mean|median|mode|modal|range)\b/i.test(String(item.clue || ''))) code = 'MA4-DAT-C-02';
    if (code && findOutcome(code, stage)) return [code];
    // Stage 4 has no time outcome: 24-hour time and elapsed time are Stage 3 work met again, so
    // they carry the Stage 3 code. Time zones go beyond Stage 3 and print none.
    if ((stage === 'Stage 4' || stage === 'Stage 5') && item?.notes === 'Time' && (item.subOp === 'convert' || item.subOp === 'duration')) return ['MA3-NSM-02'];
    return item?.notes ? getTopicOutcomeCodes(item.notes, stage) : [];
}

/**
 * Returns topic keys (from TOPIC_OUTCOME_MAP) that are covered by any of
 * the given outcome codes. Used to derive active topics from outcome selection.
 *
 * @param {string[]} outcomeCodes - e.g. ['MA4-INT-C-01', 'MA4-FRC-C-01']
 * @param {string}   stage        - e.g. 'Stage 4'
 * @returns {string[]} topic keys, e.g. ['Integers', 'Decimals', 'Fractions', ...]
 */
export function getTopicsForOutcomeCodes(outcomeCodes, stage = 'Stage 4') {
    if (!outcomeCodes || outcomeCodes.length === 0) return [];
    const codeSet = new Set(outcomeCodes);
    return Object.keys(TOPIC_OUTCOME_MAP).filter(topicKey => {
        const codes = TOPIC_OUTCOME_MAP[topicKey]?.outcomes?.[stage] ?? [];
        return codes.some(c => codeSet.has(c));
    });
}

/**
 * Returns all unique outcome objects (from STAGE_OUTCOMES) that are covered
 * by the given active topic keys.  Always includes appliesAll outcomes.
 * Path-only outcomes are excluded unless includePath is true. In Stage 5,
 * Stage 4 review codes covered by the active topics follow, flagged
 * `review: true`.
 *
 * @param {string[]} activeTopicKeys - e.g. ['Integers', 'Algebra']
 * @param {string}   stage           - e.g. 'Stage 4'
 * @param {boolean}  includePath     - whether to include Stage 5 Path outcomes
 * @returns {{ code, contentLabel, statement, appliesAll?, pathway?, review? }[]}
 */
export function getOutcomesForTopics(activeTopicKeys, stage = 'Stage 4', includePath = false) {
    const stageData = STAGE_OUTCOMES[stage];
    if (!stageData) return [];

    const coveredCodes = new Set();
    for (const key of activeTopicKeys) {
        for (const code of getTopicOutcomeCodes(key, stage)) {
            coveredCodes.add(code);
        }
    }

    const own = stageData.outcomes.filter(o =>
        (o.appliesAll || coveredCodes.has(o.code)) &&
        (o.pathway !== 'path' || includePath)
    );
    const reviewStage = reviewStageOf(stage);
    if (!reviewStage) return own;

    const ownCodes = new Set(own.map(o => o.code));
    const review = STAGE_OUTCOMES[reviewStage].outcomes
        .filter(o => !o.appliesAll && coveredCodes.has(o.code) && !ownCodes.has(o.code))
        .map(o => ({ ...o, review: true }));
    return [...own, ...review];
}
