// =============================================================
// generators/shared/number.js
// Small number and wording helpers used by more than one topic.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 2).
// =============================================================

// Exact decimal string for an integer scaled by 10^dp (e.g. (1388, 2) → "13.88").
// Integer digits only, so no float error. `strip` drops trailing zeros ("3.50" → "3.5").
export function scaledDecimal(n, dp, strip = false) {
    const digits = String(Math.abs(n)).padStart(dp + 1, '0');
    let out = dp ? `${digits.slice(0, -dp)}.${digits.slice(-dp)}` : digits;
    if (strip && dp) out = out.replace(/\.?0+$/, '');
    return (n < 0 ? '-' : '') + out;
}

// True when a value sits close enough to a rounding boundary that a student's
// answer could legitimately differ by 0.01 (keeps 2 d.p. answers unambiguous).
export function _nearTie(v, dp = 2) {
    const f = Math.abs(v) * Math.pow(10, dp);
    return Math.abs((f - Math.floor(f)) - 0.5) < 0.04;
}

// A scene's unit agrees with the answer: "1 student", "3 students", "1 lolly".
export const _unitFor = (n, u) => (Number(n) === 1 ? u.replace(/ies$/, 'y').replace(/s$/, '') : u);
