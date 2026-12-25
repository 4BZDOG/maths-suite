// =============================================================
// generators/shared/answers.js
// The answer pair of a question, { answer, answerDisplay }, for the common kinds of answer.
// =============================================================
import { gcd, money } from '../genUtils.js';
import { groupThin } from './number.js';

export const number = (v, unit = '') => ({ answer: String(v), answerDisplay: `$${groupThin(v)}$${unit}` });
export const word = (s) => ({ answer: s, answerDisplay: s });
/** A price: whole dollars without cents, anything else to the cent. */
export const dollars = (v) => {
    const whole = Number.isInteger(v);
    return { answer: whole ? String(v) : money(v), answerDisplay: `$\\$${whole ? groupThin(v) : money(v)}$` };
};
export const percent = (v) => ({ answer: String(v), answerDisplay: `$${v}\\%$` });
export const degrees = (v) => ({ answer: String(v), answerDisplay: `$${v}$°` });
/** a out of b, in simplest form. */
export const fraction = (a, b) => { const g = gcd(a, b); return { answer: `${a / g}/${b / g}`, answerDisplay: `$\\frac{${a / g}}{${b / g}}$` }; };
/** a to b, in simplest form. */
export const ratio = (a, b) => { const g = gcd(a, b); return { answer: `${a / g}:${b / g}`, answerDisplay: `$${a / g}:${b / g}$` }; };
