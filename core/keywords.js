// =============================================================
// core/keywords.js — maths keywords and directive terms in question prompts,
// printed in bold so a student can see what the question asks for.
//
// Unlike the {{concept}} and {{constraint}} cues (core/semanticMarkup.js), which
// fade as the difficulty rises, these words are bold at Easy and Medium, and plain
// at Hard. The gate is in core/semanticMarkup.js. The preview and the PDF both get
// them from boldKeywords(), so they match.
//
// Matching is whole-word and case-insensitive, and a maths keyword may take a
// plural "s". It skips $…$ maths and anything already marked **…**. Longer phrases
// win over their parts ("surface area" is one bold run, not "area" alone). The lists
// are the only place to change which words are bold.
//
// A directive term is bold only where it tells the student what to do: "Graph the
// line" and "expand and simplify", not "the line graph shows" or "a round table"
// (isInstruction()). A keyword joined to maths by a hyphen ("$x$-intercept") stays plain, because
// bold would mark only half of the word.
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
    'Angle', 'Area', 'Average', 'Five-number summary', 'Interquartile range', 'Lower quartile', 'Standard deviation', 'Upper quartile', 'Capacity', 'Circumference', 'Common factor', 'Decimal', 'Diameter',
    'Difference', 'Discount', 'Distance', 'Duration', 'Equation', 'Expression', 'Factor', 'Factor tree',
    'Fraction', 'Gradient', 'Height', 'Highest common factor', 'Hypotenuse', 'Intercept',
    'Interest', 'Length', 'Loss', 'Lowest common multiple', 'Mass', 'Mean', 'Median', 'Mode',
    'Percentage', 'Percentage decrease', 'Percentage increase', 'Perimeter', 'Prime factor', 'Principal',
    'Probability', 'Product', 'Profit', 'Quotient', 'Radius', 'Range', 'Rate', 'Ratio',
    'Sector', 'Side', 'Size', 'Speed', 'Sum', 'Surface area', 'Volume', 'Width',
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const anyOf = (terms) => [...terms].sort((a, b) => b.length - a.length).map(escapeRe).join('|');
const KEYWORD_RE = new RegExp(`(?<![A-Za-z])(?:(${anyOf(DIRECTIVE_TERMS)})|(?:${anyOf(MATHS_KEYWORDS)})s?)(?![A-Za-z])`, 'gi');
/** The words that can come straight before an instruction: "expand and simplify", "then find". */
const LEADS_IN = /(?<![A-Za-z])(?:and|then|or|so|to|fully|hence|now|next|also|first)$/i;
// A $…$ maths span: its opening $ is not escaped, and an escaped \$ inside it is a
// dollar sign, not the closing delimiter ("$\$7500$" is one span).
export const MATHS_SPAN_RE = /(?<!\\)\$(?:\\.|[^$\\])+\$/;
// Maths spans and existing bold runs are split out and left as they are.
const PROTECTED_RE = new RegExp(`(${MATHS_SPAN_RE.source}|\\*\\*[^*]*\\*\\*)`, 'g');

/**
 * Whether the directive term `word`, which follows `before`, is an instruction. A
 * capital starts one. In lower case it follows punctuation or a word that leads into
 * it; after any other word it is a noun or a description ("the graph", "marks show").
 */
function isInstruction(word, before) {
    if (/^[A-Z]/.test(word)) return true;
    const text = before.trimEnd();
    return /[.,;:?!(—–]$/.test(text) || LEADS_IN.test(text);
}

/**
 * The prose with each keyword wrapped in **…** (the emphasis form the preview and
 * the PDF both draw as bold). Text inside $…$ and existing **…** is unchanged.
 */
export function boldKeywords(prose) {
    const s = String(prose ?? '');
    return s.split(PROTECTED_RE)
        .map((part, i) => (i % 2 === 1 ? part : part.replace(KEYWORD_RE, (term, directive, at) => {
            if (i > 1 && /^-$/.test(part.slice(0, at))) return term;   // half of a word such as "$x$-intercept"
            const first = i === 0 && at === 0;
            return !directive || first || isInstruction(term, part.slice(0, at)) ? `**${term}**` : term;
        })))
        .join('');
}
