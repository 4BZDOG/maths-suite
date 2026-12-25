// =============================================================
// generators/shared/summary.js
// Summaries of a list of numbers. Quartiles leave the middle value out of both halves when the list has an odd
// length, and the standard deviation is the population one, as Stage 5 uses them.
// =============================================================

export const sum = (list) => list.reduce((t, v) => t + v, 0);
export const ordered = (list) => [...list].sort((a, b) => a - b);
export const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const meanOf = (list) => sum(list) / list.length;
export const rangeOf = (list) => Math.max(...list) - Math.min(...list);

/** The middle value, or halfway between the middle two. */
export function middle(list) {
    const s = ordered(list), h = s.length / 2;
    return Number.isInteger(h) ? (s[h - 1] + s[h]) / 2 : s[Math.floor(h)];
}
/** The lower and upper quartile. */
export function quartersOf(list) {
    const s = ordered(list), h = Math.floor(s.length / 2);
    return [middle(s.slice(0, h)), middle(s.slice(-h))];
}
/** Minimum, lower quartile, median, upper quartile and maximum. */
export function fiveOf(list) {
    const s = ordered(list), [q1, q3] = quartersOf(s);
    return [s[0], q1, middle(s), q3, s[s.length - 1]];
}
export function sdOf(list) {
    const m = meanOf(list);
    return Math.sqrt(sum(list.map(v => (v - m) ** 2)) / list.length);
}
