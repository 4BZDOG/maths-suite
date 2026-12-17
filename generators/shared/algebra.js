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
