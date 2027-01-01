// ============================================================
// SUB_OPS metadata — the selectable sub-operations of each topic.
//
// Each entry: { key, label, group?, stages?, pathway?, outcome, pathTags? }
//   key      - stable id persisted in localStorage / exported .json configs
//              and consumed by the generators. NEVER rename a key.
//   label    - text shown in the sidebar (safe to reword).
//   group    - optional sub-heading shown in the sidebar panel. Members of a
//              group must be contiguous within their topic's list.
//   stages   - which stages include this op. Omitted = Stage 4 and Stage 5
//              (DEFAULT_OP_STAGES), never a stage added later: an op for
//              Stage 2 or 3 names its stages.
//              ['Stage 5'] = Stage 5 content only.
//              ['Stage 4'] = Stage 4 content only. In Stage 5 these are shown
//              in a "Stage 4 review" group, unticked by default, and generate
//              only when ticked explicitly (see isSubOpAllowed()).
//   pathway  - 'path' IFF the op's outcome is a Path focus area (its code
//              contains '-P-'). Path = the NESA 2022 Stage 5 Path focus areas
//              (Standard / Advanced / Extension pathways to Stage 6), shown
//              behind the "Include Path content" switch. Omit for Core.
//   outcome  - the NESA focus-area code the op teaches (one string). Stage 5
//              ops use MA5-…; Stage 4 review ops use MA4-…. Must exist in the
//              matching stage list in core/outcomes.js (tested).
//   note     - a line printed in the top margin of any sheet with the op on it
//              (sourceLabel() in core/autoTitle.js)
//   pathTags - Path ops only: the Stage 6 pathways the focus area serves,
//              from the 2022 syllabus: 'Stn' (Standard), 'Adv' (Advanced),
//              'Ext' (Extension). Kept for a future split of the switch.
//
// ORDER IS MEANINGFUL: within each topic, ops follow the NESA K-10 teaching
// sequence. The sidebar renders three tiers under the topic: Core ops (in this
// order), then the Path ops under a "Path" divider, then Stage 4 review ops
// under a "Stage 4 review" divider (Stage 5 only).
//
// Note: generateMathsQuestions() hands each generator the allowed keys in this
// order, and Algebra builds its pick pool from that list. Reordering therefore
// changes which question a given seed yields for Algebra only (see
// test/subops.test.mjs, which pins correctness rather than seed output).
//
// Outcome tags are judged from what each generator actually produces (sampled
// at Easy / Medium / Hard). Where one op mixes Core and Path content, it is
// tagged by its majority content and listed in the review notes, pending a
// split (generator bodies are not changed here).
// ============================================================
import { reviewStageOf } from '../core/stages.js';

/** The stages an op with no `stages` list is offered in. */
export const DEFAULT_OP_STAGES = Object.freeze(['Stage 4', 'Stage 5']);

const ADVICE_NOTE = 'Alcohol and dosage questions are maths exercises, not advice';

export const SUB_OPS = {
    'Integers': [
        { key: 'order-compare', label: 'Order / compare integers', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'add',      label: 'Add (+)', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'subtract', label: 'Subtract (−)', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'multiply', label: 'Multiply (×)', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'divide',   label: 'Divide (÷)', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'bodmas',   label: 'BODMAS', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'directed-context', label: 'Directed numbers in context', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
    ],
    'Decimals': [
        { key: 'place-value',    label: 'Place value / order decimals', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'add-subtract',   label: 'Add / Subtract', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'multiply-divide', label: 'Multiply / Divide', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
    ],
    'Rounding': [
        { key: 'nearest',        label: 'Nearest 10 / 100 / 1000', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'decimal-places', label: 'Decimal places', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'sig-figs',       label: 'Significant figures', stages: ['Stage 5'], outcome: 'MA5-MAG-C-01' },
        { key: 'sci-notation',     label: 'Scientific notation',  stages: ['Stage 5'], outcome: 'MA5-MAG-C-01' },
        { key: 'measurement-error', label: 'Measurement error / limits', stages: ['Stage 5'], outcome: 'MA5-MAG-C-01' },
    ],
    'Fractions': [
        { key: 'simplify-convert', label: 'Simplify / Convert', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'fraction-of',     label: 'Fraction of amount', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'add-subtract',    label: 'Add / Subtract', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'multiply-divide', label: 'Multiply / Divide', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
    ],
    'Percentages': [
        { key: 'fdp-convert-order', label: 'Convert / order fractions, decimals, %', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'find-pct',        label: 'Find percentage', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'increase-decrease', label: 'Increase / Decrease', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
        { key: 'reverse-change',  label: 'Reverse / % change', stages: ['Stage 4'], outcome: 'MA4-FRC-C-01' },
    ],
    'Algebra': [
        { key: 'terminology',     label: 'Terms, coefficients, constants', group: 'Forming and evaluating', stages: ['Stage 4'], outcome: 'MA4-ALG-C-01' },
        { key: 'word-expression', label: 'Expression from words',  group: 'Forming and evaluating', stages: ['Stage 4'], outcome: 'MA4-ALG-C-01' },
        { key: 'substitution',    label: 'Substitution',           group: 'Forming and evaluating', stages: ['Stage 4'], outcome: 'MA4-ALG-C-01' },
        { key: 'like-terms',      label: 'Add / subtract like terms', group: 'Simplifying', stages: ['Stage 4'], outcome: 'MA4-ALG-C-01' },
        { key: 'multiply-terms',  label: 'Multiply / divide terms', group: 'Simplifying', stages: ['Stage 4'], outcome: 'MA4-ALG-C-01' },
        { key: 'indices-laws',    label: 'Index laws',             group: 'Simplifying', stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'expand-simplify', label: 'Expand and simplify',    group: 'Expanding', outcome: 'MA4-ALG-C-01', outcomeByStage: { 'Stage 5': 'MA5-ALG-C-01' } },
        { key: 'expand',          label: 'Expand expressions',     group: 'Expanding', stages: ['Stage 5'], outcome: 'MA5-ALG-C-01' },
        { key: 'special-products', label: 'Special products', group: 'Expanding', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ALG-P-02', pathTags: ['Adv'] },
        { key: 'alg-fractions-core', label: 'Algebraic fractions (numerical denominators)', group: 'Algebraic fractions (Core)', stages: ['Stage 5'], outcome: 'MA5-ALG-C-01' },
        { key: 'factorise-hcf',   label: 'Factorise (HCF)',        group: 'Factorising', stages: ['Stage 4'], outcome: 'MA4-ALG-C-01' },
        { key: 'factorise-bracket', label: 'Factorise (common bracket)', group: 'Factorising', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ALG-P-01', pathTags: ['Adv'] },
        { key: 'factorise-grouping', label: 'Factorise (grouping)', group: 'Factorising', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ALG-P-02', pathTags: ['Adv'] },
        { key: 'factorise',       label: 'Factorise (monic quadratics)', group: 'Factorising', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ALG-P-01', pathTags: ['Adv'] },
        { key: 'factorise-nonmonic', label: 'Factorise (non-monic)', group: 'Factorising', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ALG-P-02', pathTags: ['Adv'] },
        { key: 'alg-fractions',   label: 'Algebraic fractions',    group: 'Algebraic fractions', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ALG-P-01', pathTags: ['Adv'] },
        { key: 'solve',           label: 'Solve equations',        group: 'Equations', outcome: 'MA4-EQU-C-01', outcomeByStage: { 'Stage 5': 'MA5-EQU-C-01' } },
        { key: 'quadratic-solve', label: 'Solve quadratics',       group: 'Equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'simultaneous',   label: 'Simultaneous equations (algebraic methods)', group: 'Equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'surds-simplify', label: 'Simplify surds',         group: 'Surds', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-02', pathTags: ['Adv'] },
        { key: 'surds-operate',  label: 'Add / Multiply surds',   group: 'Surds', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-02', pathTags: ['Adv'] },
        { key: 'surds-rationalise', label: 'Rationalise the denominator', group: 'Surds', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-02', pathTags: ['Adv'] },
    ],
    'Geometry': [
        { key: 'angles',            label: 'Angles', stages: ['Stage 4'], outcome: 'MA4-ANG-C-01' },
        { key: 'area-perimeter',    label: 'Area / Perimeter', outcome: 'MA4-ARE-C-01', outcomeByStage: { 'Stage 5': 'MA5-ARE-C-01' } },
        { key: 'circles',           label: 'Circles', outcome: 'MA4-ARE-C-01', outcomeByStage: { 'Stage 5': 'MA5-ARE-C-01' } },
        { key: 'pythagoras',        label: 'Pythagoras', stages: ['Stage 4'], outcome: 'MA4-PYT-C-01' },
        { key: 'surface-area',      label: 'Surface area', stages: ['Stage 5'], outcome: 'MA5-ARE-C-01' },
        { key: 'composite-volume',  label: 'Composite volume',       stages: ['Stage 5'], outcome: 'MA5-VOL-C-01' },
        { key: 'similar-triangles', label: 'Similar triangles',      stages: ['Stage 5'], outcome: 'MA5-GEO-C-01' },
    ],
    'Statistics': [
        { key: 'mode-range',  label: 'Mode / Range',        group: 'Centre and display', stages: ['Stage 4'], outcome: 'MA4-DAT-C-02' },
        { key: 'mean-median', label: 'Mean / Median',       group: 'Centre and display', stages: ['Stage 4'], outcome: 'MA4-DAT-C-02' },
        { key: 'stem-leaf',   label: 'Stem-and-leaf plot',  group: 'Centre and display', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'frequency-histogram', label: 'Frequency tables & histograms', group: 'Centre and display', outcome: 'MA4-DAT-C-01', outcomeByStage: { 'Stage 5': 'MA5-DAT-C-01' } },
        { key: 'iqr',         label: 'Interquartile range', group: 'Spread and quartiles', stages: ['Stage 5'], outcome: 'MA5-DAT-C-01' },
        // Stage 5
        { key: 'five-number-summary', label: 'Five-number summary', group: 'Spread and quartiles', stages: ['Stage 5'], outcome: 'MA5-DAT-C-01' },
        { key: 'box-plot',            label: 'Box plots / outliers', group: 'Spread and quartiles', stages: ['Stage 5'], outcome: 'MA5-DAT-C-01' },
        { key: 'std-dev',             label: 'Standard deviation',  group: 'Spread and quartiles', stages: ['Stage 5'], outcome: 'MA5-DAT-C-01' },
        { key: 'compare-data',        label: 'Comparing data sets', group: 'Spread and quartiles', stages: ['Stage 5'], outcome: 'MA5-DAT-C-01' },
        { key: 'bivariate',           label: 'Bivariate data',      group: 'Bivariate data', stages: ['Stage 5'], outcome: 'MA5-DAT-C-02' },
        { key: 'scatter',            label: 'Scatter plots & association', group: 'Bivariate data', stages: ['Stage 5'], outcome: 'MA5-DAT-C-02' },
        { key: 'line-of-best-fit',   label: 'Line of best fit & predictions', group: 'Bivariate data', stages: ['Stage 5'], outcome: 'MA5-DAT-C-02' },
        { key: 'statistical-inquiry', label: 'Statistical inquiry: sampling & bias', group: 'Statistical inquiry', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-DAT-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'distribution-shape', label: 'Shape of a distribution (skew)', group: 'Shape of distributions', stages: ['Stage 5'], outcome: 'MA5-DAT-C-01' },
    ],
    'Financial Maths': [
        // Discounts, GST and profit: MA4-FRC-C-01 on Stage 4 sheets, MA5-FIN-C-01 on Stage 5 sheets
        // (outcomeByStage). Currency conversion is in no Stage 4 source, so it stays Stage 5 only.
        { key: 'markup-profit',     label: 'Markup / Discount / Profit', group: 'Buying and selling', outcome: 'MA4-FRC-C-01', outcomeByStage: { 'Stage 5': 'MA5-FIN-C-01' } },
        { key: 'gst',               label: 'GST',                        group: 'Buying and selling', outcome: 'MA4-FRC-C-01', outcomeByStage: { 'Stage 5': 'MA5-FIN-C-01' } },
        { key: 'currency',          label: 'Currency conversion',        group: 'Buying and selling', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'income-types',    label: 'Salary, piecework & income types', group: 'Earning', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'wages',           label: 'Wages / overtime / loading', group: 'Earning', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'commission',      label: 'Commission / PAYG tax',      group: 'Earning', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'income-tax',      label: 'Taxable income, tax & Medicare levy', group: 'Earning', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'simple-interest',   label: 'Simple interest',          group: 'Interest', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'compound-interest', label: 'Compound interest',        group: 'Interest', stages: ['Stage 5'], outcome: 'MA5-FIN-C-02' },
        { key: 'simple-vs-compound', label: 'Simple vs compound interest', group: 'Interest', stages: ['Stage 5'], outcome: 'MA5-FIN-C-02' },
        { key: 'compound-period', label: 'Compound (periods)',         group: 'Interest', stages: ['Stage 5'], outcome: 'MA5-FIN-C-02' },
        { key: 'depreciation',    label: 'Depreciation',               group: 'Depreciation and loans', stages: ['Stage 5'], outcome: 'MA5-FIN-C-02' },
        { key: 'term-payments',   label: 'Term payments',              group: 'Depreciation and loans', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
        { key: 'loans-bnpl',      label: 'Loans & buy now pay later',  group: 'Depreciation and loans', stages: ['Stage 5'], outcome: 'MA5-FIN-C-01' },
    ],
    // Right-Angled Triangles — trig intro (Stage 4) extending to applications
    // (angles of elevation/depression) and non-right triangles (Stage 5 Path)
    'Trigonometry': [
        { key: 'trig-ratios',  label: 'Write trig ratios',       group: 'Right-angled triangles', stages: ['Stage 5'], outcome: 'MA5-TRG-C-01' },
        { key: 'find-side',    label: 'Find a side (SOHCAHTOA)', group: 'Right-angled triangles', stages: ['Stage 5'], outcome: 'MA5-TRG-C-01' },
        { key: 'find-angle',   label: 'Find an angle',           group: 'Right-angled triangles', stages: ['Stage 5'], outcome: 'MA5-TRG-C-01' },
        { key: 'applications', label: 'Elevation / depression',  group: 'Right-angled triangles', stages: ['Stage 5'], outcome: 'MA5-TRG-C-02' },
        { key: 'exact-values', label: 'Exact values',            group: 'Right-angled triangles', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-02', pathTags: ['Adv'] },
        { key: 'sine-rule',    label: 'Sine rule',               group: 'Non-right-angled triangles', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'cosine-rule',  label: 'Cosine rule',             group: 'Non-right-angled triangles', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'area-rule',    label: 'Area (½ab sinC)',         group: 'Non-right-angled triangles', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-01', pathTags: ['Stn', 'Adv'] },
        // Applications: right-angled bearings are Core; the non-right items
        // (Hard) are Path. Mixed op, tagged by majority (see review notes).
        { key: 'elevation-depression', label: 'Angles of elevation & depression', group: 'Applications', stages: ['Stage 5'], outcome: 'MA5-TRG-C-02' },
        { key: 'bearings',      label: 'Bearings (true)',   group: 'Applications', stages: ['Stage 5'], outcome: 'MA5-TRG-C-02' },
        { key: 'trig-3d',       label: '3D trigonometry',   group: 'Applications', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'obtuse-angles', label: 'Obtuse angles',     group: 'Trigonometric functions', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-02', pathTags: ['Adv'] },
        { key: 'trig-equations', label: 'Trig equations',   group: 'Trigonometric functions', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-02', pathTags: ['Adv'] },
        { key: 'trig-graphs',   label: 'Unit circle & trig graphs', group: 'Trigonometric functions', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-TRG-P-02', pathTags: ['Adv'] },
    ],
    'Non-linear Relationships': [
        { key: 'parabola-features', label: 'Parabola: features',    stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-NLI-P-01', pathTags: ['Adv'] },
        // Core, MA5-NLI-C-01: tables ↔ equations, exponential models, graphs ↔ equations (generators/exam/nonlinear.js).
        { key: 'table-equation', label: 'Tables of values & equations', stages: ['Stage 5'], outcome: 'MA5-NLI-C-01' },
        { key: 'growth-decay',   label: 'Exponential growth & decay',   stages: ['Stage 5'], outcome: 'MA5-NLI-C-01' },
        { key: 'match-graph',    label: 'Match graphs & equations',     stages: ['Stage 5'], outcome: 'MA5-NLI-C-01' },
        // Core: straight line, parabola and exponential only.
        { key: 'identify-graph',    label: 'Identify graph type',   stages: ['Stage 5'], outcome: 'MA5-NLI-C-02' },
        { key: 'exponential-graph', label: 'Exponential graphs', stages: ['Stage 5'], outcome: 'MA5-NLI-C-02' },
        // Path: the wider set (cubic, hyperbola, square root, circle) with the Core types mixed in.
        { key: 'identify-graph-path', label: 'Identify graph type (incl. cubic, hyperbola, circle)', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-NLI-P-01', pathTags: ['Adv'] },
        { key: 'parabola-sketch',   label: 'Parabola: sketch',      stages: ['Stage 5'], outcome: 'MA5-NLI-C-02' },
    ],
    'Probability': [
        { key: 'theoretical',   label: 'Theoretical probability', stages: ['Stage 4'], outcome: 'MA4-PRO-C-01' },
        { key: 'experimental',  label: 'Experimental / relative frequency', stages: ['Stage 4'], outcome: 'MA4-PRO-C-01' },
        { key: 'complementary', label: 'Complementary events', stages: ['Stage 4'], outcome: 'MA4-PRO-C-01' },
        { key: 'multi-event',   label: 'Multi-event / Mutually exclusive', stages: ['Stage 5'], outcome: 'MA5-PRO-C-01' },
        { key: 'replacement',   label: 'With / without replacement', stages: ['Stage 5'], outcome: 'MA5-PRO-C-01' },
        { key: 'tree-grid',     label: 'Tree diagrams & sample-space grids', stages: ['Stage 5'], outcome: 'MA5-PRO-C-01' },
        { key: 'venn',          label: 'Venn diagrams',           stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-PRO-P-01', pathTags: ['Adv'] },
        { key: 'two-way',       label: 'Two-way tables',          stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-PRO-P-01', pathTags: ['Adv'] },
        { key: 'conditional',   label: 'Conditional probability', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-PRO-P-01', pathTags: ['Adv'] },
    ],
    'Ratios & Rates': [
        { key: 'simplify',     label: 'Simplify a ratio',            group: 'Ratios', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'equivalent',   label: 'Equivalent ratios',           group: 'Ratios', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'unit-ratio',   label: 'Ratios with unit conversion', group: 'Ratios', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'divide-ratio', label: 'Divide in a ratio',           group: 'Ratios', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'map-scale',    label: 'Map scales',                  group: 'Ratios', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'unit-rate',    label: 'Unit rate',                   group: 'Rates', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'speed',        label: 'Speed / Distance / Time',     group: 'Rates', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
        { key: 'distance-time-graph', label: 'Distance–time graphs', group: 'Rates', stages: ['Stage 4'], outcome: 'MA4-RAT-C-01' },
    ],
    // ─── 2022-syllabus focus areas added as standalone topics ───────────
    // These mirror the NESA Mathematics K-10 (2022) focus areas that aren't
    // discoverable inside the Algebra / Geometry umbrellas. Existing users
    // who already had Algebra/Geometry selected keep those — the new topics
    // are purely additive.
    'Indices': [
        { key: 'divisibility',     label: 'Divisibility tests',           group: 'Factors and primes', stages: ['Stage 4'], outcome: 'MA4-INT-C-01' },
        { key: 'primes',           label: 'Primes / prime factorisation', group: 'Factors and primes', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'hcf-lcm',          label: 'HCF and LCM',                  group: 'Factors and primes', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'indices-evaluate', label: 'Evaluate a power',             group: 'Index notation and laws', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'roots',            label: 'Square and cube roots',        group: 'Index notation and laws', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'indices-multiply', label: 'Multiply (same base)',         group: 'Index notation and laws', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'indices-divide',   label: 'Divide (same base)',           group: 'Index notation and laws', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'indices-power',    label: 'Power of a power',             group: 'Index notation and laws', stages: ['Stage 4'], outcome: 'MA4-IND-C-01' },
        { key: 'indices-zero',     label: 'Zero index',       group: 'Extended indices', outcome: 'MA4-IND-C-01', outcomeByStage: { 'Stage 5': 'MA5-IND-C-01' } },
        { key: 'indices-negative', label: 'Negative index',   group: 'Extended indices', stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'indices-fraction', label: 'Fractional index', group: 'Extended indices', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-02', pathTags: ['Adv'] },
    ],
    'Algebraic Indices': [
        { key: 'alg-multiply',     label: 'Multiply (same base)', stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'alg-divide',       label: 'Divide (same base)', stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'alg-power',        label: 'Power of a power', stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'alg-coefficients', label: 'With coefficients', stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'alg-zero',         label: 'Zero index',     stages: ['Stage 5'], outcome: 'MA5-IND-C-01' },
        { key: 'alg-negative',     label: 'Negative index', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-01', pathTags: ['Adv'] },
        { key: 'alg-negative-evaluate', label: 'Negative indices: simplify & evaluate', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-01', pathTags: ['Adv'] },
        { key: 'alg-fraction',     label: 'Fractional index', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-IND-P-02', pathTags: ['Adv'] },
    ],
    'Equations': [
        { key: 'one-step',     label: 'One-step',                group: 'Linear equations', stages: ['Stage 4'], outcome: 'MA4-EQU-C-01' },
        { key: 'two-step',     label: 'Two-step',                group: 'Linear equations', stages: ['Stage 4'], outcome: 'MA4-EQU-C-01' },
        { key: 'brackets',     label: 'With brackets',           group: 'Linear equations', outcome: 'MA4-EQU-C-01', outcomeByStage: { 'Stage 5': 'MA5-EQU-C-01' } },
        { key: 'both-sides',   label: 'Variables on both sides', group: 'Linear equations', stages: ['Stage 5'], outcome: 'MA5-EQU-C-01' },
        { key: 'fractions',    label: 'With fractions',          group: 'Linear equations', outcome: 'MA4-EQU-C-01', outcomeByStage: { 'Stage 5': 'MA5-EQU-C-01' } },
        // Mixed: simple substitution (Core) and change of subject (Path).
        // Kept Core: Path-tagging would hide the Stage 4 substitution ops
        // when Path is off. Listed in the review notes for a later split.
        { key: 'substitution', label: 'With substitution',       group: 'Linear equations', outcome: 'MA4-EQU-C-01', outcomeByStage: { 'Stage 5': 'MA5-EQU-C-01' } },
        { key: 'word-problems', label: 'Form and solve (worded)', group: 'Linear equations', outcome: 'MA4-EQU-C-01', outcomeByStage: { 'Stage 5': 'MA5-EQU-C-01' } },
        // Stage 5: Equations and Inequalities
        { key: 'inequalities', label: 'Linear inequalities',     group: 'Inequalities', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-01', pathTags: ['Adv'] },
        { key: 'simultaneous', label: 'Simultaneous equations (graphs & word problems)',  group: 'Simultaneous equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'quadratic-square', label: 'Solve x² = a',        group: 'Quadratic equations', stages: ['Stage 4'], outcome: 'MA4-EQU-C-01' },
        { key: 'complete-square', label: 'Completing the square', group: 'Quadratic equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'quad-formula',    label: 'Quadratic formula',     group: 'Quadratic equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'simultaneous-nonlinear', label: 'Simultaneous (line & curve)', group: 'Line and curve', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'change-subject', label: 'Change the subject', group: 'Changing the subject', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-02', pathTags: ['Adv'] },
        { key: 'cubic-equations', label: 'Cubic equations ax³ = k', group: 'Cubic equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-EQU-P-01', pathTags: ['Adv'] },
    ],
    'Linear Relationships': [
        { key: 'pattern-rule',      label: 'Number pattern rule',        group: 'Graphing lines', stages: ['Stage 4'], outcome: 'MA4-LIN-C-01' },
        { key: 'plot-line',         label: 'Plot points on y = mx + c',  group: 'Graphing lines', stages: ['Stage 5'], outcome: 'MA5-LIN-C-01' },
        { key: 'intercepts',        label: 'Find intercepts',            group: 'Graphing lines', outcome: 'MA4-LIN-C-01', outcomeByStage: { 'Stage 5': 'MA5-LIN-C-01' } },
        { key: 'linear-models',     label: 'Linear models in context',   group: 'Graphing lines', outcome: 'MA4-LIN-C-01', outcomeByStage: { 'Stage 5': 'MA5-LIN-C-01' } },
        { key: 'gradient-two-points', label: 'Gradient from two points', group: 'Coordinate geometry', stages: ['Stage 5'], outcome: 'MA5-LIN-C-01' },
        { key: 'midpoint',          label: 'Midpoint of two points',     group: 'Coordinate geometry', stages: ['Stage 5'], outcome: 'MA5-LIN-C-01' },
        { key: 'distance',          label: 'Distance between points',    group: 'Coordinate geometry', stages: ['Stage 5'], outcome: 'MA5-LIN-C-01' },
        // Mixed: gradient-intercept (Core) and point-gradient (Path). Majority Path.
        { key: 'line-equation', label: 'Equation of a line (incl. horizontal & vertical)', group: 'Equations of lines', stages: ['Stage 5'], outcome: 'MA5-LIN-C-02' },
        { key: 'graph-gradient-intercept', label: 'Read m and c from a graph', group: 'Equations of lines', stages: ['Stage 5'], outcome: 'MA5-LIN-C-02' },
        { key: 'equation-from-gp',  label: 'Equation from gradient + point', group: 'Equations of lines', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-LIN-P-01', pathTags: ['Adv'] },
        { key: 'general-form',      label: 'General form & intercepts',  group: 'Equations of lines', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-LIN-P-01', pathTags: ['Adv'] },
        { key: 'parallel-perp',     label: 'Parallel / perpendicular lines', group: 'Equations of lines', stages: ['Stage 5'], outcome: 'MA5-LIN-C-02' },
    ],
    'Properties of Geometrical Figures': [
        { key: 'angles',            label: 'Angle relationships', stages: ['Stage 4'], outcome: 'MA4-ANG-C-01' },
        { key: 'classify-shapes',   label: 'Classify triangles / quadrilaterals', stages: ['Stage 4'], outcome: 'MA4-GEO-C-01' },
        { key: 'quad-properties',   label: 'Quadrilateral properties', stages: ['Stage 4'], outcome: 'MA4-GEO-C-01' },
        { key: 'angle-sums',        label: 'Angle sums of triangles & quadrilaterals', stages: ['Stage 4'], outcome: 'MA4-GEO-C-01' },
        { key: 'exterior-angle',    label: 'Exterior angle of a triangle', stages: ['Stage 4'], outcome: 'MA4-GEO-C-01' },
        { key: 'angle-pairs',       label: 'Naming angle pairs (parallel lines)', stages: ['Stage 4'], outcome: 'MA4-ANG-C-01' },
        { key: 'congruent-tests',   label: 'Congruence tests', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-GEO-P-01', pathTags: ['Ext'] },
        { key: 'proof-reasons',     label: 'Geometric proofs: missing reasons', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-GEO-P-02', pathTags: ['Ext'] },
        { key: 'similar-ratio',     label: 'Similarity scale factor', stages: ['Stage 5'], outcome: 'MA5-GEO-C-01' },
        { key: 'similar-area-volume', label: 'Area & volume ratios (k², k³)', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-GEO-P-01', pathTags: ['Ext'] },
        { key: 'circle-geometry',   label: 'Circle geometry', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-CIR-P-01', pathTags: ['Ext'] },
        { key: 'circle-reasons',    label: 'Circle theorems: angles & reasons', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-CIR-P-01', pathTags: ['Ext'] },
    ],
    'Variation & Rates of Change': [
        { key: 'direct-variation',   label: 'Direct variation  y = kx', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-RAT-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'inverse-variation',  label: 'Inverse variation  y = k/x', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-RAT-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'rates-of-change',    label: 'Rates of change & distance–time graphs', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-RAT-P-02', pathTags: ['Stn', 'Adv'] },
        { key: 'rate-graphs',        label: 'Constructing & interpreting rate graphs', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-RAT-P-02', pathTags: ['Stn', 'Adv'] },
    ],
    // ─── Measurement & Space focus areas (NESA structure) ───────────────
    'Length': [
        { key: 'unit-convert',  label: 'Unit conversion', stages: ['Stage 4'], outcome: 'MA4-LEN-C-01' },
        { key: 'perimeter',     label: 'Perimeter', stages: ['Stage 4'], outcome: 'MA4-LEN-C-01' },
        { key: 'circumference', label: 'Circumference', stages: ['Stage 4'], outcome: 'MA4-LEN-C-01' },
        { key: 'composite-perimeter', label: 'Perimeter of compound shapes', stages: ['Stage 4'], outcome: 'MA4-LEN-C-01' },
    ],
    'Area': [
        { key: 'area-perimeter', label: 'Area of plane shapes', outcome: 'MA4-ARE-C-01', outcomeByStage: { 'Stage 5': 'MA5-ARE-C-01' } },
        { key: 'circles',        label: 'Area of circles', outcome: 'MA4-ARE-C-01', outcomeByStage: { 'Stage 5': 'MA5-ARE-C-01' } },
        { key: 'composite-area', label: 'Area of compound shapes', outcome: 'MA4-ARE-C-01', outcomeByStage: { 'Stage 5': 'MA5-ARE-C-01' } },
        { key: 'area-units',     label: 'Area unit conversion', stages: ['Stage 4'], outcome: 'MA4-ARE-C-01' },
        { key: 'nets',           label: 'Nets of solids', stages: ['Stage 5'], outcome: 'MA5-ARE-C-01' },
        { key: 'surface-area',   label: 'Surface area', stages: ['Stage 5'], outcome: 'MA5-ARE-C-01' },
        { key: 'surface-area-path', label: 'Surface area: pyramids, cones & spheres', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-ARE-P-01', pathTags: ['Stn', 'Adv'] },
    ],
    'Volume': [
        { key: 'views',    label: 'Views of solids', stages: ['Stage 4'], outcome: 'MA4-VOL-C-01' },
        { key: 'prism',    label: 'Prisms', outcome: 'MA4-VOL-C-01', outcomeByStage: { 'Stage 5': 'MA5-VOL-C-01' } },
        { key: 'capacity', label: 'Volume / Capacity', outcome: 'MA4-VOL-C-01', outcomeByStage: { 'Stage 5': 'MA5-VOL-C-01' } },
        { key: 'cylinder', label: 'Cylinders', outcome: 'MA4-VOL-C-01', outcomeByStage: { 'Stage 5': 'MA5-VOL-C-01' } },
        { key: 'composite-removed', label: 'Composite solids (part removed)', stages: ['Stage 5'], outcome: 'MA5-VOL-C-01' },
        { key: 'pyramid',  label: 'Pyramids', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-VOL-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'cone',     label: 'Cones', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-VOL-P-01', pathTags: ['Stn', 'Adv'] },
        { key: 'sphere',   label: 'Spheres', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-VOL-P-01', pathTags: ['Stn', 'Adv'] },
    ],
    'Time': [
        { key: 'convert',  label: '24-hour time', stages: ['Stage 4'], outcome: null },
        { key: 'duration', label: 'Elapsed time', stages: ['Stage 4'], outcome: null },
        { key: 'zones',    label: 'Time zones', stages: ['Stage 4'], outcome: null },
    ],
    "Pythagoras' Theorem": [
        { key: 'identify',    label: 'Identify & define the theorem', stages: ['Stage 4'], outcome: 'MA4-PYT-C-01' },
        { key: 'hypotenuse',  label: 'Finding the Hypotenuse', stages: ['Stage 4'], outcome: 'MA4-PYT-C-01' },
        { key: 'short-side',  label: 'Finding a short side', stages: ['Stage 4'], outcome: 'MA4-PYT-C-01' },
        { key: 'triads',      label: 'Prove Pythagorean triads', stages: ['Stage 4'], outcome: 'MA4-PYT-C-01' },
    ],
    // ─── Statistics & Probability focus areas (NESA structure) ──────────
    'Data Classification and Visualisation': [
        { key: 'data-type',       label: 'Categorical / numerical', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'tally',           label: 'Tally charts', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'frequency-total', label: 'Frequency tables', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'dot-plot-read',   label: 'Read a dot plot', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'column-line',     label: 'Column and line graphs', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'sector-divided',  label: 'Sector and divided bar graphs', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
        { key: 'graph-choice',    label: 'Choosing a display', stages: ['Stage 4'], outcome: 'MA4-DAT-C-01' },
    ],
    // ─── Stage 5 Path focus areas with no Core counterpart (all Stage 5, Path) ──
    'Networks': [
        { key: 'degree-sum',  label: 'Degree / edges',   stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-NET-P-01', pathTags: ['Stn'] },
        { key: 'euler-trail', label: 'Eulerian trails',  stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-NET-P-01', pathTags: ['Stn'] },
        { key: 'euler',       label: "Euler's formula",  stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-NET-P-01', pathTags: ['Stn'] },
    ],
    'Polynomials': [
        { key: 'degree',         label: 'Degree / coefficients', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-POL-P-01', pathTags: ['Adv', 'Ext'] },
        { key: 'remainder',      label: 'Remainder theorem',     stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-POL-P-01', pathTags: ['Adv', 'Ext'] },
        { key: 'factor-theorem', label: 'Factor theorem',        stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-POL-P-01', pathTags: ['Adv', 'Ext'] },
    ],
    'Logarithms': [
        { key: 'evaluate', label: 'Evaluate logarithms', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-LOG-P-01', pathTags: ['Adv'] },
        { key: 'laws',     label: 'Logarithm laws',      stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-LOG-P-01', pathTags: ['Adv'] },
        { key: 'solve',    label: 'Solve log / index equations', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-LOG-P-01', pathTags: ['Adv'] },
        { key: 'exp-equations-logs', label: 'Exponential equations using logs', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-LOG-P-01', pathTags: ['Adv'] },
    ],
    'Functions': [
        { key: 'evaluate',     label: 'Function notation',   stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-FNC-P-01', pathTags: ['Adv'] },
        { key: 'inverse-composite', label: 'Inverse & composite functions', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-FNC-P-01', pathTags: ['Adv'] },
        { key: 'domain-range', label: 'Domain & range',      stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-FNC-P-01', pathTags: ['Adv'] },
        { key: 'hyperbola',    label: 'Hyperbola asymptotes', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-FNC-P-01', pathTags: ['Adv'] },
        { key: 'circle',       label: 'Circle (complete square)', stages: ['Stage 5'], pathway: 'path', outcome: 'MA5-FNC-P-01', pathTags: ['Adv'] },
    ],
    // ─── Primary stages (Stages 1 to 3): one op serves every stage it names, with numbers
    // sized by the stage (generators/shared/primary.js); outcomeByStage gives each stage's code.
    'Whole Numbers': [
        { key: 'place-value',   label: 'Place value',               stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-RWN-01', outcomeByStage: { 'Stage 2': 'MA2-RN-01', 'Stage 3': 'MA3-RN-01' } },
        { key: 'order-compare', label: 'Order and compare numbers', stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-RWN-01', outcomeByStage: { 'Stage 2': 'MA2-RN-01', 'Stage 3': 'MA3-RN-01' } },
        { key: 'partition',     label: 'Partition and regroup',     stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-RWN-02', outcomeByStage: { 'Stage 2': 'MA2-RN-01', 'Stage 3': 'MA3-RN-01' } },
        { key: 'rounding',      label: 'Rounding and estimating',   stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-RWN-02', outcomeByStage: { 'Stage 2': 'MA2-RN-01', 'Stage 3': 'MA3-RN-01' } },
        { key: 'decimals',      label: 'Decimals',                  stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-RN-02', outcomeByStage: { 'Stage 3': 'MA3-RN-02' } },
        { key: 'factors',       label: 'Factors, primes and squares', stages: ['Stage 3'], outcome: 'MA3-RN-01' },
        { key: 'negatives',     label: 'Negative numbers',          stages: ['Stage 3'], outcome: 'MA3-RN-01' },
        { key: 'percentages',   label: 'Percentages',               stages: ['Stage 3'], outcome: 'MA3-RN-03' },
    ],
    'Shapes and Area': [
        { key: 'shape-features', label: 'Name and describe shapes',             stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-2DS-01', outcomeByStage: { 'Stage 2': 'MA2-2DS-01', 'Stage 3': 'MA3-2DS-01' } },
        { key: 'symmetry',       label: 'Lines of symmetry',                    stages: ['Stage 2'], outcome: 'MA2-2DS-01' },
        { key: 'area',           label: 'Area',                                 stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-2DS-02', outcomeByStage: { 'Stage 2': 'MA2-2DS-03', 'Stage 3': 'MA3-2DS-02' } },
        { key: 'area-triangles', label: 'Area of parallelograms and triangles', stages: ['Stage 3'], outcome: 'MA3-2DS-03' },
        { key: 'transform',      label: 'Slides, flips and turns',              stages: ['Stage 2'], outcome: 'MA2-2DS-02' },
    ],
    'Length and Perimeter': [
        { key: 'length',    label: 'Measure, compare and convert lengths', stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-GM-02', outcomeByStage: { 'Stage 2': 'MA2-GM-02', 'Stage 3': 'MA3-GM-02' } },
        { key: 'perimeter', label: 'Perimeter',                            stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-GM-02', outcomeByStage: { 'Stage 3': 'MA3-GM-02' } },
        { key: 'fraction-length', label: 'Halves, quarters and eighths of a length', stages: ['Stage 1'], outcome: 'MA1-GM-03' },
        { key: 'position',  label: 'Position, grid maps and coordinates',  stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-GM-01', outcomeByStage: { 'Stage 2': 'MA2-GM-01', 'Stage 3': 'MA3-GM-01' } },
        { key: 'angles',    label: 'Angles',                               stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-GM-03', outcomeByStage: { 'Stage 3': 'MA3-GM-03' } },
    ],
    'Addition and Subtraction': [
        { key: 'mental',   label: 'Number bonds and mental strategies', stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-CSQ-01', outcomeByStage: { 'Stage 2': 'MA2-AR-01', 'Stage 3': 'MA3-AR-01' } },
        { key: 'written',  label: 'Written methods',                    stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-AR-01', outcomeByStage: { 'Stage 3': 'MA3-AR-01' } },
        { key: 'missing',  label: 'Missing numbers and fact families',  stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-CSQ-01', outcomeByStage: { 'Stage 2': 'MA2-AR-02', 'Stage 3': 'MA3-AR-01' } },
        { key: 'problems', label: 'Word problems, money and estimating', stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-CSQ-01', outcomeByStage: { 'Stage 2': 'MA2-AR-01', 'Stage 3': 'MA3-AR-01' } },
        { key: 'decimals', label: 'Add and subtract decimals',          stages: ['Stage 3'], outcome: 'MA3-AR-01' },
    ],
    'Multiplication and Division': [
        { key: 'groups',     label: 'Equal groups, arrays and skip counting', stages: ['Stage 1', 'Stage 2'], outcome: 'MA1-FG-01', outcomeByStage: { 'Stage 2': 'MA2-MR-01' } },
        { key: 'facts',      label: 'Facts and missing numbers',              stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-MR-01', outcomeByStage: { 'Stage 3': 'MA3-MR-02' } },
        { key: 'divide',     label: 'Sharing, grouping and remainders',       stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-FG-01', outcomeByStage: { 'Stage 2': 'MA2-MR-01', 'Stage 3': 'MA3-MR-01' } },
        { key: 'multiply',   label: 'Written multiplication',                 stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-MR-01', outcomeByStage: { 'Stage 3': 'MA3-MR-01' } },
        { key: 'decimals-x', label: 'Multiply and divide decimals',           stages: ['Stage 3'], outcome: 'MA3-MR-01' },
        { key: 'order-ops',  label: 'Order of operations',                    stages: ['Stage 3'], outcome: 'MA3-MR-02' },
    ],
    'Primary 3D Shapes': [
        { key: 'objects',  label: 'Objects, faces, edges and vertices', stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-3DS-01', outcomeByStage: { 'Stage 2': 'MA2-3DS-01', 'Stage 3': 'MA3-3DS-01' } },
        { key: 'nets',     label: 'Nets and views',                     stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-3DS-01', outcomeByStage: { 'Stage 3': 'MA3-3DS-01' } },
        { key: 'capacity', label: 'Capacity',                           stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-3DS-02', outcomeByStage: { 'Stage 2': 'MA2-3DS-02', 'Stage 3': 'MA3-3DS-02' } },
        { key: 'volume',   label: 'Volume',                             stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-3DS-02', outcomeByStage: { 'Stage 2': 'MA2-3DS-02', 'Stage 3': 'MA3-3DS-02' } },
    ],
    'Primary Time and Mass': [
        { key: 'mass',       label: 'Mass',                           stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-NSM-01', outcomeByStage: { 'Stage 2': 'MA2-NSM-01', 'Stage 3': 'MA3-NSM-01' } },
        { key: 'clock-time', label: 'Telling the time',               stages: ['Stage 1', 'Stage 2'], outcome: 'MA1-NSM-02', outcomeByStage: { 'Stage 2': 'MA2-NSM-02' } },
        { key: 'time-units', label: 'Units of time and calendars',    stages: ['Stage 1', 'Stage 2'], outcome: 'MA1-NSM-02', outcomeByStage: { 'Stage 2': 'MA2-NSM-02' } },
        { key: 'time-24',    label: '12- and 24-hour time',           stages: ['Stage 3'], outcome: 'MA3-NSM-02' },
        { key: 'duration',   label: 'Duration and timetables',        stages: ['Stage 3'], outcome: 'MA3-NSM-02' },
    ],
    'Primary Chance': [
        { key: 'chance-words', label: 'Describe chance',                     stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-CHAN-01', outcomeByStage: { 'Stage 2': 'MA2-CHAN-01', 'Stage 3': 'MA3-CHAN-01' } },
        { key: 'outcomes',     label: 'List outcomes',                       stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-CHAN-01', outcomeByStage: { 'Stage 3': 'MA3-CHAN-01' } },
        { key: 'experiments',  label: 'Chance experiments: expected and observed', stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-CHAN-01', outcomeByStage: { 'Stage 3': 'MA3-CHAN-01' } },
        { key: 'probability',  label: 'Probability as a fraction, decimal or percentage', stages: ['Stage 3'], outcome: 'MA3-CHAN-01' },
    ],
    'Primary Data': [
        { key: 'sort-tally',    label: 'Sort, tally and record',          stages: ['Stage 1', 'Stage 2'], outcome: 'MA1-DATA-01', outcomeByStage: { 'Stage 2': 'MA2-DATA-01' } },
        { key: 'picture-graph', label: 'Picture graphs',                  stages: ['Stage 1', 'Stage 2', 'Stage 3'], outcome: 'MA1-DATA-02', outcomeByStage: { 'Stage 2': 'MA2-DATA-02', 'Stage 3': 'MA3-DATA-01' } },
        { key: 'column-graph',  label: 'Column graphs',                   stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-DATA-01', outcomeByStage: { 'Stage 3': 'MA3-DATA-01' } },
        { key: 'dot-plot',      label: 'Dot plots',                       stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-DATA-01', outcomeByStage: { 'Stage 3': 'MA3-DATA-02' } },
        { key: 'line-graph',    label: 'Line graphs and timelines',       stages: ['Stage 3'], outcome: 'MA3-DATA-02' },
        { key: 'interpret',     label: 'Read and question data displays', stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-DATA-02', outcomeByStage: { 'Stage 3': 'MA3-DATA-02' } },
    ],
    'Primary Fractions': [
        { key: 'parts',       label: 'Parts of a whole and of a collection', stages: ['Stage 2'], outcome: 'MA2-PF-01' },
        { key: 'frac-line',   label: 'Fractions on a number line',          stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-PF-01', outcomeByStage: { 'Stage 3': 'MA3-RQF-01' } },
        { key: 'equivalent',  label: 'Equivalent fractions',                stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-PF-01', outcomeByStage: { 'Stage 3': 'MA3-RQF-01' } },
        { key: 'mixed',       label: 'Fractions greater than one',          stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-PF-01', outcomeByStage: { 'Stage 3': 'MA3-RQF-01' } },
        { key: 'compare',     label: 'Compare and order fractions',         stages: ['Stage 3'], outcome: 'MA3-RQF-01' },
        { key: 'add-sub',     label: 'Add and subtract fractions',          stages: ['Stage 3'], outcome: 'MA3-RQF-01' },
        { key: 'fraction-of', label: 'Fractions of collections and quantities', stages: ['Stage 2', 'Stage 3'], outcome: 'MA2-PF-01', outcomeByStage: { 'Stage 3': 'MA3-RQF-02' } },
    ],
    // Stage 6: one topic per focus area (core/focusAreasSenior.js), offered only in its own course.
    'Std 11 Formulas': [
        { key: 'substitute', label: 'Substitute into formulas',          stages: ['Stage 6'], outcome: 'MST-11-01' },
        { key: 'speed',      label: 'Speed and stopping distance',       stages: ['Stage 6'], outcome: 'MST-11-01' },
        { key: 'bac',        label: 'Blood alcohol content',             stages: ['Stage 6'], outcome: 'MST-11-01', note: ADVICE_NOTE },
        { key: 'medication', label: 'Medication dosage',                 stages: ['Stage 6'], outcome: 'MST-11-01', note: ADVICE_NOTE },
        { key: 'subject',    label: 'Change the subject of a formula',   stages: ['Stage 6'], outcome: 'MST-11-01' },
        { key: 'worded',     label: 'Equations from words',              stages: ['Stage 6'], outcome: 'MST-11-01' },
    ],
    'Std 11 Data': [
        { key: 'sampling',   label: 'Sampling, surveys and data types',  stages: ['Stage 6'], outcome: 'MST-11-08' },
        { key: 'displays',   label: 'Tables and graphs of data',         stages: ['Stage 6'], outcome: 'MST-11-08' },
        { key: 'centre',     label: 'Mean, median and standard deviation', stages: ['Stage 6'], outcome: 'MST-11-08' },
        { key: 'quartiles',  label: 'Quartiles, box plots and outliers', stages: ['Stage 6'], outcome: 'MST-11-08' },
    ],
    'Std 11 Earning': [
        { key: 'pay',        label: 'Salaries, wages and penalty rates', stages: ['Stage 6'], outcome: 'MST-11-03' },
        { key: 'commission', label: 'Commission, piecework and royalties', stages: ['Stage 6'], outcome: 'MST-11-03' },
        { key: 'loading',    label: 'Leave loading',                     stages: ['Stage 6'], outcome: 'MST-11-03' },
        { key: 'tax',        label: 'Taxable income and tax tables',     stages: ['Stage 6'], outcome: 'MST-11-03' },
        { key: 'refund',     label: 'Tax refunds and amounts owing',     stages: ['Stage 6'], outcome: 'MST-11-03' },
    ],
    'Std 11 Linear': [
        { key: 'gradient', label: 'Gradient and y-intercept', stages: ['Stage 6'], outcome: 'MST-11-02' },
        { key: 'graphing', label: 'Graph straight lines', stages: ['Stage 6'], outcome: 'MST-11-02' },
        { key: 'models', label: 'Linear models in context', stages: ['Stage 6'], outcome: 'MST-11-02' },
        { key: 'variation', label: 'Direct variation', stages: ['Stage 6'], outcome: 'MST-11-02' },
    ],
    'Std 11 Managing': [
        { key: 'prices', label: 'Discounts, mark-ups, GST and VAT', stages: ['Stage 6'], outcome: 'MST-11-04' },
        { key: 'terms', label: 'Buying on terms', stages: ['Stage 6'], outcome: 'MST-11-04' },
        { key: 'vehicle', label: 'The cost of a vehicle', stages: ['Stage 6'], outcome: 'MST-11-04' },
        { key: 'bills', label: 'Household bills', stages: ['Stage 6'], outcome: 'MST-11-04' },
        { key: 'budgets', label: 'Budgets and savings', stages: ['Stage 6'], outcome: 'MST-11-04' },
    ],
    'Std 11 Measurement': [
        { key: 'units', label: 'Units and scientific notation', stages: ['Stage 6'], outcome: 'MST-11-05' },
        { key: 'area', label: 'Perimeter and area', stages: ['Stage 6'], outcome: 'MST-11-05' },
        { key: 'surface', label: 'Surface area', stages: ['Stage 6'], outcome: 'MST-11-05' },
        { key: 'volume', label: 'Volume and capacity', stages: ['Stage 6'], outcome: 'MST-11-05' },
        { key: 'trapezoidal', label: 'The trapezoidal rule', stages: ['Stage 6'], outcome: 'MST-11-05' },
    ],
    'Std 11 Networks': [
        { key: 'terms', label: 'Network terms and diagrams', stages: ['Stage 6'], outcome: 'MST-11-07' },
        { key: 'shortest', label: 'Shortest paths', stages: ['Stage 6'], outcome: 'MST-11-07' },
        { key: 'spanning', label: 'Minimum spanning trees', stages: ['Stage 6'], outcome: 'MST-11-07' },
    ],
    'Std 11 Time': [
        { key: 'elapsed', label: '24-hour and elapsed time', stages: ['Stage 6'], outcome: 'MST-11-06' },
        { key: 'location', label: 'Latitude and longitude', stages: ['Stage 6'], outcome: 'MST-11-06' },
        { key: 'zones', label: 'Time zones and UTC', stages: ['Stage 6'], outcome: 'MST-11-06' },
    ],
    'Std 1 Bivariate': [
        { key: 'variables', label: 'Bivariate data and variables', stages: ['Stage 6'], outcome: 'MST-12-S1-06' },
        { key: 'scatter', label: 'Scatter plots and association', stages: ['Stage 6'], outcome: 'MST-12-S1-06' },
        { key: 'fit', label: 'Lines of best fit and predictions', stages: ['Stage 6'], outcome: 'MST-12-S1-06' },
    ],
    'Std 2 Bivariate': [
        { key: 'scatter', label: 'Scatter plots and association', stages: ['Stage 6'], outcome: 'MST-12-S2-08' },
        { key: 'pearson', label: 'Pearson’s correlation coefficient', stages: ['Stage 6'], outcome: 'MST-12-S2-08' },
        { key: 'regression', label: 'Least-squares regression line', stages: ['Stage 6'], outcome: 'MST-12-S2-08' },
    ],
    'Std 1 Algebra': [
        { key: 'simultaneous', label: 'Simultaneous equations by graphing', stages: ['Stage 6'], outcome: 'MST-12-S1-01' },
        { key: 'breakeven', label: 'Break-even analysis', stages: ['Stage 6'], outcome: 'MST-12-S1-01' },
        { key: 'practical', label: 'Graphs of practical situations', stages: ['Stage 6'], outcome: 'MST-12-S1-01' },
    ],
    'Std 2 Algebra': [
        { key: 'simultaneous', label: 'Simultaneous linear equations', stages: ['Stage 6'], outcome: 'MST-12-S2-01' },
        { key: 'exponential', label: 'Exponential relationships', stages: ['Stage 6'], outcome: 'MST-12-S2-01' },
        { key: 'quadratic', label: 'Quadratic relationships', stages: ['Stage 6'], outcome: 'MST-12-S2-01' },
        { key: 'reciprocal', label: 'Reciprocal relationships', stages: ['Stage 6'], outcome: 'MST-12-S2-01' },
    ],
    'Std 1 Ratios': [
        { key: 'ratio', label: 'Ratios and dividing a quantity', stages: ['Stage 6'], outcome: 'MST-12-S1-05' },
        { key: 'scale', label: 'Scale drawings, maps and plans', stages: ['Stage 6'], outcome: 'MST-12-S1-05' },
        { key: 'rates', label: 'Rates and best buys', stages: ['Stage 6'], outcome: 'MST-12-S1-05' },
        { key: 'speed', label: 'Speed and fuel consumption', stages: ['Stage 6'], outcome: 'MST-12-S1-05' },
    ],
    'Std 2 Ratios': [
        { key: 'ratio', label: 'Ratios and dividing a quantity', stages: ['Stage 6'], outcome: 'MST-12-S2-05' },
        { key: 'scale', label: 'Scale drawings, plans and rainfall', stages: ['Stage 6'], outcome: 'MST-12-S2-05' },
        { key: 'rates', label: 'Rates and best buys', stages: ['Stage 6'], outcome: 'MST-12-S2-05' },
        { key: 'speed', label: 'Speed, fuel and energy', stages: ['Stage 6'], outcome: 'MST-12-S2-05' },
    ],
    'Std 2 Flow': [
        { key: 'terms', label: 'Flow networks and terms', stages: ['Stage 6'], outcome: 'MST-12-S2-06' },
        { key: 'maximum', label: 'Maximum flow and minimum cut', stages: ['Stage 6'], outcome: 'MST-12-S2-06' },
        { key: 'capacity', label: 'Capacity changes and demand', stages: ['Stage 6'], outcome: 'MST-12-S2-06' },
    ],
    'Std 2 Critical Path': [
        { key: 'project', label: 'Precedence tables and networks', stages: ['Stage 6'], outcome: 'MST-12-S2-07' },
        { key: 'starts', label: 'Earliest and latest starting times', stages: ['Stage 6'], outcome: 'MST-12-S2-07' },
        { key: 'critical', label: 'Float and critical path', stages: ['Stage 6'], outcome: 'MST-12-S2-07' },
    ],
    'Std 1 Investment': [
        { key: 'simple', label: 'Simple interest', stages: ['Stage 6'], outcome: 'MST-12-S1-02' },
        { key: 'compound', label: 'Compound interest', stages: ['Stage 6'], outcome: 'MST-12-S1-02' },
        { key: 'compare', label: 'Compare investments', stages: ['Stage 6'], outcome: 'MST-12-S1-02' },
    ],
    'Std 1 Loans': [
        { key: 'straight', label: 'Straight-line depreciation', stages: ['Stage 6'], outcome: 'MST-12-S1-03' },
        { key: 'declining', label: 'Declining-balance depreciation', stages: ['Stage 6'], outcome: 'MST-12-S1-03' },
        { key: 'loans', label: 'Reducing-balance loans', stages: ['Stage 6'], outcome: 'MST-12-S1-03' },
        { key: 'cards', label: 'Credit cards', stages: ['Stage 6'], outcome: 'MST-12-S1-03' },
    ],
    'Std 2 Investment': [
        { key: 'interest', label: 'Simple and compound interest', stages: ['Stage 6'], outcome: 'MST-12-S2-02' },
        { key: 'shares', label: 'Shares and dividends', stages: ['Stage 6'], outcome: 'MST-12-S2-02' },
        { key: 'depreciation', label: 'Depreciation', stages: ['Stage 6'], outcome: 'MST-12-S2-02' },
        { key: 'loans', label: 'Reducing-balance loans', stages: ['Stage 6'], outcome: 'MST-12-S2-02' },
        { key: 'cards', label: 'Credit cards', stages: ['Stage 6'], outcome: 'MST-12-S2-02' },
    ],
    'Std 2 Annuities': [
        { key: 'model', label: 'Model an annuity in a table', stages: ['Stage 6'], outcome: 'MST-12-S2-03' },
        { key: 'factors', label: 'Interest-factor tables', stages: ['Stage 6'], outcome: 'MST-12-S2-03' },
        { key: 'decide', label: 'Compare annuity decisions', stages: ['Stage 6'], outcome: 'MST-12-S2-03' },
    ],
    'Std 1 Triangles': [
        { key: 'pythagoras', label: "Pythagoras' theorem", stages: ['Stage 6'], outcome: 'MST-12-S1-04' },
        { key: 'trig', label: 'Sides and angles with trigonometry', stages: ['Stage 6'], outcome: 'MST-12-S1-04' },
        { key: 'practical', label: 'Elevation, depression and bearings', stages: ['Stage 6'], outcome: 'MST-12-S1-04' },
    ],
    'Std 2 Trigonometry': [
        { key: 'right', label: 'Right-angled triangles', stages: ['Stage 6'], outcome: 'MST-12-S2-04' },
        { key: 'sine', label: 'Sine rule', stages: ['Stage 6'], outcome: 'MST-12-S2-04' },
        { key: 'cosine', label: 'Cosine rule', stages: ['Stage 6'], outcome: 'MST-12-S2-04' },
        { key: 'area', label: 'Area of a triangle', stages: ['Stage 6'], outcome: 'MST-12-S2-04' },
        { key: 'bearings', label: 'Bearings and compass surveys', stages: ['Stage 6'], outcome: 'MST-12-S2-04' },
    ],
    'Std 1 Probability': [
        { key: 'simple', label: 'Sample spaces and simple events', stages: ['Stage 6'], outcome: 'MST-12-S1-07' },
        { key: 'two-stage', label: 'Two-stage events', stages: ['Stage 6'], outcome: 'MST-12-S1-07' },
        { key: 'frequency', label: 'Relative and expected frequency', stages: ['Stage 6'], outcome: 'MST-12-S1-07' },
    ],
    'Std 2 Probability': [
        { key: 'multistage', label: 'Multistage events and tree diagrams', stages: ['Stage 6'], outcome: 'MST-12-S2-09' },
        { key: 'tables', label: 'Two-way tables and Venn diagrams', stages: ['Stage 6'], outcome: 'MST-12-S2-09' },
        { key: 'frequency', label: 'Relative and expected frequency', stages: ['Stage 6'], outcome: 'MST-12-S2-09' },
    ],
    'Std 2 Normal Distribution': [
        { key: 'features', label: 'Features of normally distributed data', stages: ['Stage 6'], outcome: 'MST-12-S2-10' },
        { key: 'z', label: 'z-scores', stages: ['Stage 6'], outcome: 'MST-12-S2-10' },
        { key: 'rule', label: 'The 68–95–99.7 rule', stages: ['Stage 6'], outcome: 'MST-12-S2-10' },
    ],
    'Adv 11 Functions': [
        { key: 'indices', label: 'Index laws and surds', stages: ['Stage 6'], outcome: 'MAV-11-01' },
        { key: 'quadratics', label: 'Quadratic equations and the discriminant', stages: ['Stage 6'], outcome: 'MAV-11-01' },
        { key: 'functions', label: 'Functions, notation, domain and range', stages: ['Stage 6'], outcome: 'MAV-11-02' },
        { key: 'lines', label: 'Linear functions and inequalities', stages: ['Stage 6'], outcome: 'MAV-11-02' },
        { key: 'curves', label: 'Quadratic, cubic and reciprocal functions', stages: ['Stage 6'], outcome: 'MAV-11-02' },
        { key: 'circles', label: 'Circles and semicircles', stages: ['Stage 6'], outcome: 'MAV-11-02' },
        { key: 'types', label: 'Even, odd, composite, piecewise and absolute value', stages: ['Stage 6'], outcome: 'MAV-11-02' },
        { key: 'models', label: 'Modelling and variation', stages: ['Stage 6'], outcome: 'MAV-11-02' },
    ],
    'Adv 11 Trigonometry': [
        { key: 'exact', label: 'Exact values and right-angled triangles', stages: ['Stage 6'], outcome: 'MAV-11-04' },
        { key: 'any', label: 'Angles of any magnitude', stages: ['Stage 6'], outcome: 'MAV-11-04' },
        { key: 'rules', label: 'Sine rule, cosine rule and area', stages: ['Stage 6'], outcome: 'MAV-11-04' },
        { key: 'radians', label: 'Radians, arc length and sector area', stages: ['Stage 6'], outcome: 'MAV-11-04' },
        { key: 'graphs', label: 'Graphs of sin, cos and tan', stages: ['Stage 6'], outcome: 'MAV-11-04' },
    ],
    'Adv 11 Identities': [
        { key: 'identities', label: 'Reciprocal, quotient and Pythagorean identities', stages: ['Stage 6'], outcome: 'MAV-11-05' },
        { key: 'prove', label: 'Prove identities', stages: ['Stage 6'], outcome: 'MAV-11-05' },
        { key: 'equations', label: 'Solve trigonometric equations', stages: ['Stage 6'], outcome: 'MAV-11-05' },
    ],
    'Adv 11 Differentiation': [
        { key: 'principles', label: 'Rates of change and first principles', stages: ['Stage 6'], outcome: 'MAV-11-06' },
        { key: 'rules', label: 'Power, product, quotient and chain rules', stages: ['Stage 6'], outcome: 'MAV-11-06' },
        { key: 'tangents', label: 'Tangents and normals', stages: ['Stage 6'], outcome: 'MAV-11-06' },
        { key: 'stationary', label: 'Stationary points and graphs of the derivative', stages: ['Stage 6'], outcome: 'MAV-11-06' },
        { key: 'motion', label: 'Velocity and other rates', stages: ['Stage 6'], outcome: 'MAV-11-06' },
    ],
    'Adv 11 Logarithms': [
        { key: 'laws', label: 'Logarithm laws and change of base', stages: ['Stage 6'], outcome: 'MAV-11-07' },
        { key: 'equations', label: 'Exponential and logarithmic equations', stages: ['Stage 6'], outcome: 'MAV-11-07' },
        { key: 'exp-graphs', label: 'Graphs of exponential functions and e', stages: ['Stage 6'], outcome: 'MAV-11-08' },
        { key: 'log-graphs', label: 'Graphs of logarithmic functions', stages: ['Stage 6'], outcome: 'MAV-11-08' },
    ],
    'Adv 11 Transformations': [
        { key: 'moves', label: 'Reflections and translations', stages: ['Stage 6'], outcome: 'MAV-11-03' },
        { key: 'dilations', label: 'Dilations', stages: ['Stage 6'], outcome: 'MAV-11-03' },
        { key: 'combined', label: 'Combined transformations', stages: ['Stage 6'], outcome: 'MAV-11-03' },
        { key: 'circles', label: 'Circles by completing the square', stages: ['Stage 6'], outcome: 'MAV-11-03' },
    ],
    'Adv 11 Probability': [
        { key: 'sets', label: 'Sets and Venn diagrams', stages: ['Stage 6'], outcome: 'MAV-11-09' },
        { key: 'conditional', label: 'Addition rule and conditional probability', stages: ['Stage 6'], outcome: 'MAV-11-09' },
        { key: 'random', label: 'Random variables and data types', stages: ['Stage 6'], outcome: 'MAV-11-10' },
        { key: 'summary', label: 'Displays and summary statistics', stages: ['Stage 6'], outcome: 'MAV-11-10' },
    ],
    'Adv 12 Waves and Scales': [
        { key: 'waves', label: 'Transformations of trigonometric graphs', stages: ['Stage 6'], outcome: 'MAV-12-01' },
        { key: 'solve', label: 'Solve trigonometric problems graphically', stages: ['Stage 6'], outcome: 'MAV-12-01' },
        { key: 'periodic', label: 'Model periodic phenomena', stages: ['Stage 6'], outcome: 'MAV-12-02' },
        { key: 'scales', label: 'Logarithmic scales', stages: ['Stage 6'], outcome: 'MAV-12-02' },
    ],
    'Adv 12 Series': [
        { key: 'sigma', label: 'Sequences and sigma notation', stages: ['Stage 6'], outcome: 'MAV-12-03' },
        { key: 'arithmetic', label: 'Arithmetic sequences and series', stages: ['Stage 6'], outcome: 'MAV-12-03' },
        { key: 'geometric', label: 'Geometric sequences and series', stages: ['Stage 6'], outcome: 'MAV-12-03' },
        { key: 'limits', label: 'Limiting sums', stages: ['Stage 6'], outcome: 'MAV-12-03' },
    ],
    'Adv 12 Differentiation': [
        { key: 'exponential', label: 'Differentiate exponential functions', stages: ['Stage 6'], outcome: 'MAV-12-04' },
        { key: 'logarithmic', label: 'Differentiate logarithmic functions', stages: ['Stage 6'], outcome: 'MAV-12-04' },
        { key: 'trig', label: 'Differentiate trigonometric functions', stages: ['Stage 6'], outcome: 'MAV-12-04' },
        { key: 'mixed', label: 'Combine the differentiation rules', stages: ['Stage 6'], outcome: 'MAV-12-04' },
    ],
    'Adv 12 Integration': [
        { key: 'primitives', label: 'Primitive functions and indefinite integrals', stages: ['Stage 6'], outcome: 'MAV-12-05' },
        { key: 'definite', label: 'Definite integrals and the fundamental theorem', stages: ['Stage 6'], outcome: 'MAV-12-05' },
        { key: 'functions', label: 'Integrals of exponential, reciprocal and trigonometric functions', stages: ['Stage 6'], outcome: 'MAV-12-05' },
        { key: 'areas', label: 'Areas under and between curves', stages: ['Stage 6'], outcome: 'MAV-12-05' },
    ],
    'Adv 12 Calculus Applications': [
        { key: 'concavity', label: 'Curve sketching with concavity', stages: ['Stage 6'], outcome: 'MAV-12-06' },
        { key: 'optimise', label: 'Optimisation', stages: ['Stage 6'], outcome: 'MAV-12-06' },
        { key: 'rates', label: 'Rates of change, growth and decay', stages: ['Stage 6'], outcome: 'MAV-12-06' },
        { key: 'motion', label: 'Motion in a straight line', stages: ['Stage 6'], outcome: 'MAV-12-06' },
    ],
    'Adv 12 Random Variables': [
        { key: 'discrete', label: 'Discrete probability distributions', stages: ['Stage 6'], outcome: 'MAV-12-07' },
        { key: 'continuous', label: 'Continuous random variables', stages: ['Stage 6'], outcome: 'MAV-12-07' },
        { key: 'normal', label: 'The normal distribution and z-scores', stages: ['Stage 6'], outcome: 'MAV-12-07' },
    ],
    'Adv 12 Finance': [
        { key: 'compound', label: 'Compound interest and investments', stages: ['Stage 6'], outcome: 'MAV-12-08' },
        { key: 'annuities', label: 'Annuities', stages: ['Stage 6'], outcome: 'MAV-12-08' },
        { key: 'loans', label: 'Reducing-balance loans', stages: ['Stage 6'], outcome: 'MAV-12-08' },
    ],
    'Ext 11 Functions': [
        { key: 'graphs', label: 'Graphical relationships between functions', stages: ['Stage 6'], outcome: 'ME1-11-01' },
        { key: 'inverse', label: 'Inverse functions', stages: ['Stage 6'], outcome: 'ME1-11-01' },
        { key: 'parametric', label: 'Parametric equations', stages: ['Stage 6'], outcome: 'ME1-11-01' },
        { key: 'inequalities', label: 'Inequalities', stages: ['Stage 6'], outcome: 'ME1-11-01' },
    ],
    'Ext 11 Polynomials': [
        { key: 'graphs', label: 'Polynomial graphs and multiplicity', stages: ['Stage 6'], outcome: 'ME1-11-02' },
        { key: 'theorems', label: 'Division, remainder and factor theorems', stages: ['Stage 6'], outcome: 'ME1-11-02' },
        { key: 'zeroes', label: 'Sums and products of zeroes', stages: ['Stage 6'], outcome: 'ME1-11-02' },
    ],
    'Ext 11 Trigonometry': [
        { key: 'space', label: 'Three-dimensional trigonometry', stages: ['Stage 6'], outcome: 'ME1-11-03' },
        { key: 'compound', label: 'Compound and double angle identities', stages: ['Stage 6'], outcome: 'ME1-11-03' },
        { key: 'equations', label: 'Further trigonometric equations', stages: ['Stage 6'], outcome: 'ME1-11-03' },
    ],
    'Ext 11 Counting': [
        { key: 'factorial', label: 'Factorials and the multiplication principle', stages: ['Stage 6'], outcome: 'ME1-11-04' },
        { key: 'permutations', label: 'Permutations', stages: ['Stage 6'], outcome: 'ME1-11-04' },
        { key: 'combinations', label: 'Combinations', stages: ['Stage 6'], outcome: 'ME1-11-04' },
        { key: 'probability', label: 'Probability using counting', stages: ['Stage 6'], outcome: 'ME1-11-04' },
    ],
    'Ext 11 Binomial Theorem': [
        { key: 'expand', label: "Pascal's triangle and expansions", stages: ['Stage 6'], outcome: 'ME1-11-05' },
        { key: 'term', label: 'Find a particular term or coefficient', stages: ['Stage 6'], outcome: 'ME1-11-05' },
        { key: 'identities', label: 'Prove binomial identities', stages: ['Stage 6'], outcome: 'ME1-11-05' },
    ],
    'Ext 12 Proof by Induction': [
        { key: 'sums', label: 'Prove sums by induction', stages: ['Stage 6'], outcome: 'ME1-12-01' },
        { key: 'multiples', label: 'Prove divisibility by induction', stages: ['Stage 6'], outcome: 'ME1-12-01' },
        { key: 'errors', label: 'Find the error in a false proof', stages: ['Stage 6'], outcome: 'ME1-12-01' },
    ],
    'Ext 12 Vectors': [
        { key: 'notation', label: 'Vector notation in two and three dimensions', stages: ['Stage 6'], outcome: 'ME1-12-02' },
        { key: 'combine', label: 'Add, subtract and scale vectors', stages: ['Stage 6'], outcome: 'ME1-12-02' },
        { key: 'scalar', label: 'Scalar product and projections', stages: ['Stage 6'], outcome: 'ME1-12-02' },
        { key: 'motion', label: 'Motion and projectiles', stages: ['Stage 6'], outcome: 'ME1-12-02' },
    ],
    'Ext 12 Inverse Trigonometry': [
        { key: 'values', label: 'Definitions and exact values', stages: ['Stage 6'], outcome: 'ME1-12-03' },
        { key: 'graphs', label: 'Graphs and transformations', stages: ['Stage 6'], outcome: 'ME1-12-03' },
        { key: 'compose', label: 'Compositions and equations', stages: ['Stage 6'], outcome: 'ME1-12-03' },
    ],
    'Ext 12 Calculus Skills': [
        { key: 'derivatives', label: 'Derivatives of inverse and parametric functions', stages: ['Stage 6'], outcome: 'ME1-12-04' },
        { key: 'substitution', label: 'Integration by substitution', stages: ['Stage 6'], outcome: 'ME1-12-04' },
        { key: 'inverse', label: 'Integrals giving inverse trigonometric functions', stages: ['Stage 6'], outcome: 'ME1-12-04' },
        { key: 'squares', label: 'Integrate sin² and cos²', stages: ['Stage 6'], outcome: 'ME1-12-04' },
    ],
    'Ext 12 Applications of Calculus': [
        { key: 'multiplicity', label: 'Multiplicity of polynomial zeroes', stages: ['Stage 6'], outcome: 'ME1-12-05' },
        { key: 'rates', label: 'Related rates of change', stages: ['Stage 6'], outcome: 'ME1-12-05' },
        { key: 'volumes', label: 'Areas between curves and volumes of revolution', stages: ['Stage 6'], outcome: 'ME1-12-05' },
        { key: 'equations', label: 'Differential equations', stages: ['Stage 6'], outcome: 'ME1-12-05' },
    ],
    'Ext 12 Binomial Distribution': [
        { key: 'binomial', label: 'Bernoulli and binomial distributions', stages: ['Stage 6'], outcome: 'ME1-12-06' },
        { key: 'sampling', label: 'Sampling distribution of the mean', stages: ['Stage 6'], outcome: 'ME1-12-06' },
        { key: 'clt', label: 'The central limit theorem', stages: ['Stage 6'], outcome: 'ME1-12-06' },
    ],
    'Ext 2 Proof': [
        { key: 'language', label: 'Language and notation of proof', stages: ['Stage 6'], outcome: 'ME2-12-01' },
        { key: 'methods', label: 'Direct proof, contradiction and counterexample', stages: ['Stage 6'], outcome: 'ME2-12-01' },
        { key: 'inequality', label: 'Inequality proofs', stages: ['Stage 6'], outcome: 'ME2-12-01' },
        { key: 'induction', label: 'Further mathematical induction', stages: ['Stage 6'], outcome: 'ME2-12-01' },
    ],
    'Ext 2 Vectors': [
        { key: 'lines', label: 'Vector equations of lines and curves', stages: ['Stage 6'], outcome: 'ME2-12-02' },
        { key: 'spheres', label: 'Circles and spheres', stages: ['Stage 6'], outcome: 'ME2-12-02' },
        { key: 'geometry', label: 'Geometric proofs with vectors', stages: ['Stage 6'], outcome: 'ME2-12-02' },
    ],
    'Ext 2 Complex Numbers': [
        { key: 'arithmetic', label: 'Arithmetic with complex numbers', stages: ['Stage 6'], outcome: 'ME2-12-03' },
        { key: 'polar', label: 'Modulus, argument and polar form', stages: ['Stage 6'], outcome: 'ME2-12-03' },
        { key: 'equations', label: 'Equations with complex roots', stages: ['Stage 6'], outcome: 'ME2-12-03' },
        { key: 'powers', label: "De Moivre's theorem and roots", stages: ['Stage 6'], outcome: 'ME2-12-03' },
        { key: 'loci', label: 'Lines, curves and regions', stages: ['Stage 6'], outcome: 'ME2-12-03' },
    ],
    'Ext 2 Integration': [
        { key: 'products', label: 'Trigonometric products and t-formulas', stages: ['Stage 6'], outcome: 'ME2-12-04' },
        { key: 'substitution', label: 'Substitution and completing the square', stages: ['Stage 6'], outcome: 'ME2-12-04' },
        { key: 'partial', label: 'Partial fractions', stages: ['Stage 6'], outcome: 'ME2-12-04' },
        { key: 'parts', label: 'Integration by parts and reduction formulas', stages: ['Stage 6'], outcome: 'ME2-12-04' },
    ],
    'Ext 2 Mechanics': [
        { key: 'forces', label: 'Forces and motion in a straight line', stages: ['Stage 6'], outcome: 'ME2-12-05' },
        { key: 'harmonic', label: 'Simple harmonic motion', stages: ['Stage 6'], outcome: 'ME2-12-05' },
        { key: 'smooth', label: 'Motion without resistance', stages: ['Stage 6'], outcome: 'ME2-12-05' },
        { key: 'resisted', label: 'Resisted motion', stages: ['Stage 6'], outcome: 'ME2-12-05' },
        { key: 'projectiles', label: 'Projectiles with resistance', stages: ['Stage 6'], outcome: 'ME2-12-05' },
    ],
};

/** True when the op is Stage 4 content only (no Stage 5 focus area covers it). */
export function isStage4Only(op) {
    return !!op.stages && op.stages.includes('Stage 4') && !op.stages.includes('Stage 5');
}

/**
 * The NESA code an op teaches on sheets for `stage`: its `outcomeByStage` entry when it has one
 * (an op taught under a different code in each stage), else its `outcome`.
 */
export function subOpCodeIn(op, stage) {
    return op?.outcomeByStage?.[stage] ?? op?.outcome ?? null;
}

/**
 * True when the op is a Stage 4 review op as seen from `stage`: Stage 4 only
 * content shown in Stage 5 under "Stage 4 review" (unticked by default).
 */
export function isReviewOp(op, stage) {
    const earlier = reviewStageOf(stage);
    return !!earlier && !!op.stages && op.stages.includes(earlier) && !op.stages.includes(stage);
}

/** True when `op` is offered for the given stage / Path setting (review ops excluded). */
export function isSubOpActive(op, stage, includePath) {
    return (op.stages ?? DEFAULT_OP_STAGES).includes(stage) &&
           (op.pathway !== 'path' || !!includePath);
}

/**
 * True when the op may generate. Review ops (Stage 4 only, seen from Stage 5)
 * generate only when the caller names them explicitly (`explicit`).
 */
export function isSubOpAllowed(op, stage, includePath, explicit = false) {
    return isSubOpActive(op, stage, includePath) || (!!explicit && isReviewOp(op, stage));
}

/** The ops of `topic` available for the stage / Path setting, in teaching order (review ops excluded). */
export function activeSubOps(topic, stage, includePath) {
    return (SUB_OPS[topic] || []).filter(op => isSubOpActive(op, stage, includePath));
}

/**
 * The sidebar tiers of `topic` for a stage / Path setting:
 * { core, path, review } — each a teaching-ordered op list. `review` is only
 * non-empty in Stage 5.
 */
export function subOpTiers(topic, stage, includePath) {
    const ops = SUB_OPS[topic] || [];
    return {
        core:   ops.filter(op => isSubOpActive(op, stage, includePath) && op.pathway !== 'path'),
        path:   ops.filter(op => isSubOpActive(op, stage, includePath) && op.pathway === 'path'),
        review: ops.filter(op => isReviewOp(op, stage)),
    };
}

/** True when every op of `topic` is Stage 4 content only (e.g. Integers, Decimals). */
export function isReviewOnlyTopic(topic) {
    const ops = SUB_OPS[topic] || [];
    return ops.length > 0 && ops.every(isStage4Only);
}

/**
 * Keys ticked by default when a topic is selected: its active Core and Path
 * ops; review ops are unticked. A topic with no active non-review ops (e.g.
 * Integers in Stage 5) ticks its review ops, since they are all it can make.
 */
export function defaultSubOpKeys(topic, stage, includePath) {
    const { core, path, review } = subOpTiers(topic, stage, includePath);
    const keys = [...core, ...path].map(op => op.key);
    if (keys.length === 0) return review.map(op => op.key);
    return keys;
}

/**
 * Split an ordered op list into consecutive runs sharing a `group`.
 * Returns [{ group: string|null, ops: [...] }]. Ungrouped ops form
 * `group: null` runs, so a topic with no group metadata yields one run.
 */
export function groupSubOps(ops) {
    const runs = [];
    for (const op of ops) {
        const g = op.group || null;
        const last = runs[runs.length - 1];
        if (last && last.group === g) last.ops.push(op);
        else runs.push({ group: g, ops: [op] });
    }
    return runs;
}
