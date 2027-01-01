/**
 * Automatic worksheet title and subtitle: friendly names for what is ticked in
 * the generator menus. Pure (no DOM), so the naming rules are unit-tested in
 * test/auto-title.test.mjs.
 *
 * A title or subtitle counts as automatic while it is blank, holds a legacy
 * default, or still holds the last automatic value (kept in
 * state.settings.titleAutoValue / subAutoValue). Anything the teacher types
 * stops the automatic text; clearing the field hands it back.
 */

export const DEFAULT_TITLE = 'Maths quiz';

/** More topics than this in a title reads as "Mixed practice". */
export const MAX_TITLE_TOPICS = 3;
/** More skills than this in a subtitle reads as "Mixed skills". */
export const MAX_SUB_SKILLS = 3;

/** Legacy defaults (and the blank state) that still count as automatic. */
export const LEGACY_TITLE = /^maths quiz$/i;
export const LEGACY_SUBTITLE = /^stage [45] review$/i;

/** Friendly concept name for each topic (keys of SUB_OPS). */
export const TOPIC_NAMES = {
    'Integers': 'Integers',
    'Decimals': 'Decimals',
    'Rounding': 'Rounding',
    'Fractions': 'Fractions',
    'Percentages': 'Percentages',
    'Algebra': 'Algebra',
    'Geometry': 'Geometry',
    'Statistics': 'Statistics',
    'Financial Maths': 'Financial maths',
    'Trigonometry': 'Trigonometry',
    'Non-linear Relationships': 'Non-linear relationships',
    'Probability': 'Probability',
    'Ratios & Rates': 'Ratios and rates',
    'Indices': 'Indices',
    'Algebraic Indices': 'Algebraic indices',
    'Equations': 'Equations',
    'Linear Relationships': 'Linear relationships',
    'Properties of Geometrical Figures': 'Properties of shapes',
    'Variation & Rates of Change': 'Variation and rates of change',
    'Length': 'Length',
    'Area': 'Area',
    'Volume': 'Volume',
    'Time': 'Time',
    'Data Classification and Visualisation': 'Data types and displays',
    'Networks': 'Networks',
    'Polynomials': 'Polynomials',
    'Logarithms': 'Logarithms',
    'Functions': 'Functions',
    'Whole Numbers': 'Whole numbers',
    'Shapes and Area': 'Shapes and area',
    'Length and Perimeter': 'Length and perimeter',
    'Addition and Subtraction': 'Addition and subtraction',
    'Multiplication and Division': 'Multiplication and division',
    'Primary Fractions': 'Fractions',
    'Primary Data': 'Data',
    'Primary Chance': 'Chance',
    'Primary Time and Mass': 'Time and mass',
    'Primary 3D Shapes': '3D shapes',
    'Std 11 Formulas': 'Formulas and equations',
    'Std 11 Data': 'Data analysis',
    'Std 11 Earning': 'Earning money',
    'Std 11 Linear': 'Linear relationships',
    'Std 11 Managing': 'Managing money',
    'Std 11 Measurement': 'Applications of measurement',
    'Std 11 Networks': 'Networks, paths and trees',
    'Std 11 Time': 'Time and location',
    'Std 1 Bivariate': 'Bivariate data analysis',
    'Std 2 Bivariate': 'Bivariate data analysis',
    'Std 1 Algebra': 'Algebraic relationships',
    'Std 2 Algebra': 'Algebraic relationships',
    'Std 1 Ratios': 'Ratios and rates',
    'Std 2 Ratios': 'Ratios and rates',
    'Std 2 Flow': 'Network flow',
    'Std 2 Critical Path': 'Critical path analysis',
    'Std 1 Investment': 'Investment',
    'Std 1 Loans': 'Depreciation and loans',
    'Std 2 Investment': 'Investment and loans',
    'Std 2 Annuities': 'Annuities',
    'Std 1 Triangles': 'Right-angled triangles',
    'Std 2 Trigonometry': 'Trigonometry',
    'Std 1 Probability': 'Probability',
    'Std 2 Probability': 'Probability',
    'Std 2 Normal Distribution': 'The normal distribution',
    'Adv 11 Functions': 'Working with functions',
    'Adv 11 Trigonometry': 'Trigonometry and measure of angles',
    'Adv 11 Identities': 'Trigonometric identities and equations',
    'Adv 11 Differentiation': 'Introduction to differentiation',
    'Adv 11 Logarithms': 'Exponential and logarithmic functions',
    'Adv 11 Transformations': 'Graph transformations',
    'Adv 11 Probability': 'Probability and data',
    'Adv 12 Waves and Scales': 'Further graph transformations and modelling',
    'Adv 12 Series': 'Sequences and series',
    'Adv 12 Differentiation': 'Differential calculus',
    'Adv 12 Integration': 'Integral calculus',
    'Adv 12 Calculus Applications': 'Applications of calculus',
    'Adv 12 Random Variables': 'Random variables',
    'Adv 12 Finance': 'Financial mathematics',
    'Ext 11 Functions': 'Further work with functions',
    'Ext 11 Polynomials': 'Polynomials',
    'Ext 11 Trigonometry': 'Further trigonometry',
    'Ext 11 Counting': 'Permutations and combinations',
    'Ext 11 Binomial Theorem': 'The binomial theorem',
    'Ext 12 Proof by Induction': 'Proof by mathematical induction',
    'Ext 12 Vectors': 'Introduction to vectors',
    'Ext 12 Inverse Trigonometry': 'Inverse trigonometric functions',
    'Ext 12 Calculus Skills': 'Further calculus skills',
    'Ext 12 Applications of Calculus': 'Further applications of calculus',
    'Ext 12 Binomial Distribution': 'The binomial distribution and sampling distribution of the mean',
    'Ext 2 Proof': 'The nature of proof',
    'Ext 2 Vectors': 'Further work with vectors',
    'Ext 2 Complex Numbers': 'Introduction to complex numbers',
    'Ext 2 Integration': 'Further integration',
    'Ext 2 Mechanics': 'Applications of calculus to mechanics',
    "Pythagoras' Theorem": "Pythagoras' theorem",
};

/**
 * Friendly names for sub-op labels that the generic cleanup in
 * friendlySubOpName() would leave clumsy, a symbol, or a bracketed aside.
 * Keyed by the exact label in SUB_OPS.
 */
export const SUB_OP_NAMES = {
    'Integrate sin² and cos²': 'Integrating squares of sine and cosine',
    'Nearest 10 / 100 / 1000': 'Rounding to the nearest 10, 100 or 1000',
    'Convert / order fractions, decimals, %': 'Converting and ordering fractions, decimals and percentages',
    'Reverse / % change': 'Reverse percentage change',
    'Solve x² = a': 'Square root equations',
    'Cubic equations ax³ = k': 'Cubic equations',
    'Direct variation  y = kx': 'Direct variation',
    'Inverse variation  y = k/x': 'Inverse variation',
    'Area (½ab sinC)': 'Area of a triangle using sine',
    'Find a side (SOHCAHTOA)': 'Find a side',
    'Bearings (true)': 'Bearings',
    'Identify graph type (incl. cubic, hyperbola, circle)': 'Identify graph type',
    'Equation of a line (incl. horizontal & vertical)': 'Equation of a line',
    'Plot points on y = mx + c': 'Plotting lines from equations',
    'Read m and c from a graph': 'Reading gradient and intercept from a graph',
    'Equation from gradient + point': 'Equation from gradient and point',
    'Area & volume ratios (k², k³)': 'Area and volume ratios',
    'Simultaneous equations (algebraic methods)': 'Simultaneous equations',
    'Simultaneous equations (graphs & word problems)': 'Simultaneous equations',
    'Simultaneous (line & curve)': 'Line and curve intersections',
    'Markup / Discount / Profit': 'Markup, discount and profit',
    'Compound (periods)': 'Compound interest periods',
    'Wages / overtime / loading': 'Wages, overtime and loading',
    'Speed / Distance / Time': 'Speed, distance and time',
    'With / without replacement': 'With or without replacement',
    'Finding the Hypotenuse': 'Finding the hypotenuse',
    'Solve log / index equations': 'Logarithm and index equations',
    'Circle (complete square)': 'Circle equations',
};

/** Words whose capital letter stays when a name is lowercased mid-sentence. */
const KEEP_CAPITAL = new Set(['Pythagoras', "Pythagoras'", 'Pythagorean', "Euler's", 'Eulerian', 'Venn', 'Medicare', 'PAYG', 'GST']);

/** Lowercase the first letter of a name, unless it is a proper noun or an acronym. */
function lowerFirstWord(s) {
    if (KEEP_CAPITAL.has(s.split(' ')[0]) || !/^[A-Z][a-z]/.test(s)) return s;
    return s[0].toLowerCase() + s.slice(1);
}

/** "a, b, c": commas only, so a name that already has "and" stays unambiguous. */
function joinList(items) {
    return items.join(', ');
}

/** Friendly name for a topic (a key of SUB_OPS). Unknown topics fall back to their own name. */
export function friendlyTopicName(topic) {
    return TOPIC_NAMES[topic] ?? topic.replace(/&/g, 'and');
}

/** Friendly name for a sub-op label: no symbols, slashes or ampersands. */
export function friendlySubOpName(label) {
    if (SUB_OP_NAMES[label]) return SUB_OP_NAMES[label];
    return label
        .replace(/\s*\([+\-−×÷]\)/g, '')      // "Add (+)" → "Add"
        // "Add / Subtract" → "Add and subtract"; "Tax & Medicare" keeps Medicare
        .replace(/\s+[/&]\s+(\S+)/g, (_, word) => ` and ${lowerFirstWord(word)}`)
        .replace(/\s{2,}/g, ' ')
        .trim();
}

/**
 * Title from the selected topics (SUB_OPS keys, in generation order).
 * @param {string[]} topics
 */
export function autoTitle(topics) {
    const names = topics.map(friendlyTopicName);
    if (names.length === 0) return DEFAULT_TITLE;
    if (names.length > MAX_TITLE_TOPICS) return 'Mixed practice';
    return joinList(names.map((n, i) => (i === 0 ? n : lowerFirstWord(n))));
}

/**
 * The stage part of the subtitle, from what the sheet actually contains.
 * A Path skill is named only when a Path question is on the sheet, so the
 * subtitle never says "Stage 5" over Path content or "Path" over Core-only
 * content: "Stage 5 Core + Path" when both are present, "Stage 5 Path" when
 * only Path is, and plain "Stage 5" otherwise. `reviewOnly` is set when every
 * ticked skill is a Stage 4 review skill shown in Stage 5 ("Stage 4 review").
 * @param {{ stage: string, name?: string, reviewOnly?: boolean, hasPath?: boolean, hasCore?: boolean }} o
 *        `name` replaces the stage where the sheet has a better one ("Year 11 Standard")
 */
export function stageSubtitle({ stage, name = stage, reviewOnly = false, hasPath = false, hasCore = true }) {
    if (reviewOnly) return 'Stage 4 review';
    if (!hasPath) return name;
    return hasCore ? `${stage} Core + Path` : `${stage} Path`;
}

/**
 * Subtitle: the stage part (see stageSubtitle) then the selected sub-op labels.
 * Pass only the skills that generate questions, so the names match the sheet.
 * @param {{ stage: string, subOpLabels?: string[], reviewOnly?: boolean, hasPath?: boolean, hasCore?: boolean }} o
 */
export function autoSubtitle({ stage, name, subOpLabels = [], reviewOnly = false, hasPath = false, hasCore = true }) {
    const stageText = stageSubtitle({ stage, name, reviewOnly, hasPath, hasCore });
    const skills = [...new Set(subOpLabels.map(friendlySubOpName))].map(lowerFirstWord);
    if (skills.length === 0) return stageText;
    if (skills.length > MAX_SUB_SKILLS) return `${stageText} · Mixed skills`;
    return `${stageText} · ${joinList(skills)}`;
}

/** Longest source label at the top of a page and in its footer, in characters (see sourceLabel). */
export const SOURCE_HEAD_CHARS = 110;
export const SOURCE_FOOT_CHARS = 60;

/**
 * Where a set came from: the stage and its topics, e.g. "Stage 4 · Integers, fractions, ratios
 * and rates". A list longer than `maxChars` keeps its first topics and counts the rest
 * ("Stage 4 · Integers, fractions + 6 more"). '' when no topic is on the sheet.
 * `contents.notes` follow the topics where there is room for them (the top margin, not the footer).
 * @param {{ stage: string, topics?: string[], notes?: string[], reviewOnly?: boolean, hasPath?: boolean, hasCore?: boolean }} contents
 * @param {number} [maxChars]
 */
export function sourceLabel(contents, maxChars = SOURCE_HEAD_CHARS) {
    const names = (contents.topics ?? []).map(friendlyTopicName).map((n, i) => (i === 0 ? n : lowerFirstWord(n)));
    if (names.length === 0) return '';
    const label = (n) => `${stageSubtitle(contents)} · ${joinList(names.slice(0, n))}`
        + (n < names.length ? ` + ${names.length - n} more` : '');
    const notes = maxChars >= SOURCE_HEAD_CHARS ? (contents.notes ?? []).map(t => ` · ${t}`).join('') : '';
    let shown = names.length;
    while (shown > 1 && (label(shown) + notes).length > maxChars) shown--;
    return label(shown) + notes;
}

/**
 * True when a title or subtitle field still holds automatic text, so a new
 * selection may replace it.
 * @param {string} value      current field text
 * @param {string} lastAuto   the last automatic value written for this field
 * @param {RegExp} legacy     legacy defaults that also count as automatic
 */
export function isAutomatic(value, lastAuto, legacy) {
    const v = (value ?? '').trim();
    return v === '' || v === (lastAuto ?? '') || legacy.test(v);
}
