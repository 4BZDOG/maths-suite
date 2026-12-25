// =============================================================
// generators/shared/number.js
// Small number and wording helpers used by more than one topic.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 2).
// =============================================================

import { ri } from '../genUtils.js';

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

// ── Shared by the exam modules (refactor step 8) ─────────────────────────────
// Random sign: -1 or +1 (one rng() call).
export const randomSign = (rng) => (rng() < 0.5 ? -1 : 1);
// Sign of a number: -1, 0 or 1.
export const signOf = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
// A random integer from lo to hi that isn't 0 (draws again on 0).
export const nonZero = (rng, lo, hi) => { let v; do { v = ri(rng, lo, hi); } while (v === 0); return v; };
// Digits grouped in threes with a LaTeX thin space: 12345 → "12\,345".
export const groupThin = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
// The same, but only for numbers of five digits or more (7000, 12\,500), as NESA papers print them.
export const groupLong = (n) => (String(n).includes('.') || Math.abs(n) < 10000 ? String(n) : groupThin(n));
// "=" when the shown value is exact, "\approx" when it was rounded.
export const eqOrApprox = (exact, shown) => (Math.abs(exact - Number(shown)) < 1e-9 ? '=' : '\\approx');
// True when x is within 0.02 of a half (x.5), where rounding is a near tie.
export const nearHalf = (x) => Math.abs(x - Math.floor(x) - 0.5) < 0.02;
// Capitalise the first letter of a word or sentence.
export const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** The scenes of [lo, hi, scene] rows that suit an amount: a class has 18 to 30 students, not 90. */
export const scenesFor = (n, rows) => rows.filter(([lo, hi]) => n >= lo && n <= hi).map(([, , scene]) => scene);
