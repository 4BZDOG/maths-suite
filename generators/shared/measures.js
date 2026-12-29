// generators/shared/measures.js — answers that are measurements: the value, its unit and the
// rounding the clue states. One rule for all of them: the clue asks for rounding only when the exact
// value needs it, and the working writes "=" or "≈" to match.

import { round } from '../genUtils.js';
import { eq, onEdge, shown, thin } from './senior.js';

const PLACES = ['the nearest whole number', '1 decimal place', '2 decimal places', '3 decimal places'];
const exact = (v, dp) => Math.abs(v - round(v, dp)) < 1e-9;

/** ", to 1 decimal place" when the value has to be rounded, and nothing when it is exact. */
export const near = (v, dp = 1) => (exact(v, dp) ? '' : `, to {{constraint:${PLACES[dp]}}}`);
/** The answer to `dp` places with its unit ("cm²", written as text after the number). */
export const measured = (v, dp = 1, unit = '') => ({ answer: shown(v, dp), answerDisplay: `$${thin(shown(v, dp))}$${unit && ` ${unit}`}` });
/** "= 12" or "\approx 12.6": the end of a line of working. */
export const is = (v, dp = 1) => `${eq(v, round(v, dp))} ${shown(v, dp)}`;
/** A value that can be asked for: not zero, and not on the edge between two rounded values. */
export const fair = (v, dp = 1) => v > 0 && !onEdge(v, dp);
/** A number in scientific notation with `figs` significant figures, or with only the figures it has. */
export function scientific(v, figs = 0) {
    const [m, e] = (figs ? v.toExponential(figs - 1) : Number(v.toPrecision(10)).toExponential()).split('e');
    return `${m} \\times 10^{${Number(e)}}`;
}
/** The same as an answer, with its unit. */
export const scientificAnswer = (v, unit = '', figs = 0) => ({ answer: scientific(v, figs).replace(' \\times ', 'x').replace(/[{}]/g, ''), answerDisplay: `$${scientific(v, figs)}$${unit && ` ${unit}`}` });
