// =============================================================
// core/minus.js — a true minus sign (U+2212) where a hyphen stands for one.
// The PDF's maths text and the lettering of every diagram, on screen and in print, use it.
// =============================================================

/**
 * "-3", "5 - 2" and "(-4)" with true minus signs. A hyphen counts as a minus when it starts
 * the text or follows a space, a bracket or an operator, and something stands right after it
 * or a space does, so a hyphenated word ("x-intercept", "24-hour") stays as it is.
 */
export function trueMinus(t) {
    return String(t).replace(/(^|[\s(\[=+×÷,:<>≤≥≠≈])-(?=[\s\d.(√πA-Za-zθ$])/g, '$1−');
}
