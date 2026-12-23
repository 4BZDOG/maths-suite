// =============================================================
// core/keywords.js — maths keywords and directive terms in question prompts,
// printed in bold so a student can see what the question asks for.
//
// Unlike the {{concept}} and {{constraint}} cues (core/semanticMarkup.js), which
// fade as the difficulty rises, these words are bold at Easy and Medium, and plain
// at Hard. The gate is in core/semanticMarkup.js. The preview and the PDF both get
// them from boldKeywords(), so they match.
//
// Matching is whole-word and case-insensitive, with a plural "s" allowed. It
// skips $…$ maths and anything already marked **…**. Longer phrases win over
// their parts ("surface area" is one bold run, not "area" alone). The lists are
// the only place to change which words are bold.
// =============================================================

/** Directive terms: what the student is asked to do. */
export const DIRECTIVE_TERMS = [
    'Add', 'Calculate', 'Compare', 'Complete', 'Construct', 'Convert', 'Describe',
    'Determine', 'Divide', 'Draw', 'Estimate', 'Evaluate', 'Expand', 'Explain', 'Express',
    'Factorise', 'Find', 'Graph', 'Identify', 'Interpret', 'Justify', 'List', 'Measure',
    'Multiply', 'Plot', 'Round', 'Show', 'Simplify', 'Sketch', 'Solve', 'State',
    'Substitute', 'Subtract', 'Verify', 'Work out', 'Write',
];

/** Maths keywords: what the question is about. Bare "multiple" is left out (it reads as an adjective in prompts). */
export const MATHS_KEYWORDS = [
    'Angle', 'Area', 'Average', 'Capacity', 'Circumference', 'Decimal', 'Diameter',
    'Difference', 'Discount', 'Distance', 'Duration', 'Equation', 'Expression', 'Factor',
    'Fraction', 'Gradient', 'Height', 'Highest common factor', 'Hypotenuse', 'Intercept',
    'Interest', 'Length', 'Loss', 'Lowest common multiple', 'Mass', 'Mean', 'Median', 'Mode',
    'Percentage', 'Percentage decrease', 'Percentage increase', 'Perimeter', 'Principal',
    'Probability', 'Product', 'Profit', 'Quotient', 'Radius', 'Range', 'Rate', 'Ratio',
    'Sector', 'Side', 'Size', 'Speed', 'Sum', 'Surface area', 'Volume', 'Width',
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TERMS = [...DIRECTIVE_TERMS, ...MATHS_KEYWORDS]
    .sort((a, b) => b.length - a.length);
const KEYWORD_RE = new RegExp(`(?<![A-Za-z])(?:${TERMS.map(escapeRe).join('|')})s?(?![A-Za-z])`, 'gi');
// A $…$ maths span: its opening $ is not escaped, and an escaped \$ inside it is a
// dollar sign, not the closing delimiter ("$\$7500$" is one span).
export const MATHS_SPAN_RE = /(?<!\\)\$(?:\\.|[^$\\])+\$/;
// Maths spans and existing bold runs are split out and left as they are.
const PROTECTED_RE = new RegExp(`(${MATHS_SPAN_RE.source}|\\*\\*[^*]*\\*\\*)`, 'g');

/**
 * The prose with each keyword wrapped in **…** (the emphasis form the preview and
 * the PDF both draw as bold). Text inside $…$ and existing **…** is unchanged.
 */
export function boldKeywords(prose) {
    const s = String(prose ?? '');
    return s.split(PROTECTED_RE)
        .map((part, i) => (i % 2 === 1 ? part : part.replace(KEYWORD_RE, '**$&**')))
        .join('');
}
