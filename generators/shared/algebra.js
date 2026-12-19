// =============================================================
// generators/shared/algebra.js
// Pronumerals, solve verbs and expression strings shared by the algebra
// and geometry topics. Moved unchanged from mathsQuestionGen.js (step 2).
// =============================================================

export const ALGEBRA_VARS = ['x', 'n', 'm', 'k', 'p', 't'];

export function _solveVerbsFor(v) {
    return [
        `Solve:`,
        `Find $${v}$:`,
        `Determine $${v}$:`,
        `Calculate $${v}$:`,
        `Find the value of $${v}$:`,
        `Solve for $${v}$:`,
        `What is $${v}$?`,
    ];
}

// Pairs [dependent, independent] for substitution questions
export const SUBST_PAIRS = [['y', 'x'], ['A', 't'], ['P', 'n'], ['C', 'm'], ['V', 'r'], ['h', 't'], ['d', 'n']];

export function _linEqStr(m, c) {
    const mStr = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return { mStr, cStr, full: `${mStr}${cStr}` };
}

// Algebra helpers for the Hard angle questions: a term "+ 5" / "- 5" / "" for a constant c.
export function _algTerm(c) { return c === 0 ? '' : (c < 0 ? ` - ${-c}` : ` + ${c}`); }

// Expression p·x + k written as it appears inside brackets, e.g. "2x + 10", "x - 5", "3x".
export function _algExpr(p, k) { return `${p === 1 ? 'x' : `${p}x`}${_algTerm(k)}`; }

// ── Shared by the exam modules (refactor step 8) ─────────────────────────────
// Expand verbs for the exam-style algebra questions (they end in a colon).
export const EXAM_EXPAND_VERBS = ['Expand and simplify:', 'Expand:', 'Multiply out:', 'Expand the brackets:'];

// Terms [{ c, v }] as LaTeX: drops zero terms and a coefficient of 1, signs between terms.
export function polyTex(terms) {
    let out = '';
    for (const { c, v } of terms) {
        if (c === 0) continue;
        const mag = Math.abs(c);
        const body = v === '' ? `${mag}` : (mag === 1 ? v : `${mag}${v}`);
        out += out === '' ? (c < 0 ? `-${body}` : body) : (c < 0 ? ` - ${body}` : ` + ${body}`);
    }
    return out;
}

// One signed term n·v as LaTeX ("-x", "3x", "-5").
export function numTex(n, v) {
    const m = Math.abs(n);
    const body = v === '' ? String(m) : m === 1 ? v : `${m}${v}`;
    return (n < 0 ? '-' : '') + body;
}

// k(inner), dropping a multiplier of 1.
export const timesBr = (k, inner) => (k === 1 ? `(${inner})` : `${k}(${inner})`);
// A power v^e in LaTeX, and in plain text; the index 1 is left off.
export const powTex = (v, e) => (e === 1 ? v : `${v}^{${e}}`);
export const powPlain = (v, e) => (e === 1 ? v : `${v}^${e}`);

// "k v" as a term: 1 and −1 are left off ("n", "-n"), as a student writes them.
const _coefVar = (k, v) => (k === 1 ? v : k === -1 ? `-${v}` : `${k}${v}`);

/**
 * Worked steps for a·v + b = c·v + d (a > c), written the way it is solved down
 * the page: the v terms to one side and the numbers to the other, then collect,
 * then divide. Each step is its own line on the worked copy (core/worked.js).
 *   "$5n - 3n = 26 - 16$, so $2n = 10$, so $n = 5$"
 */
export function bothSidesWorked(v, a, b, c, d) {
    const k = a - c, r = d - b;
    const nums = d === 0 ? `${-b}` : `${d} ${b < 0 ? '+' : '-'} ${Math.abs(b)}`;
    const move = `$${_coefVar(a, v)} - ${_coefVar(c, v)} = ${nums}$`;
    if (k === 1) return `${move}, so $${v} = ${r}$`;
    return `${move}, so $${_coefVar(k, v)} = ${r}$, so $${v} = ${r / k}$`;
}
