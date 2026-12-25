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
/** a / b in simplest form as it is written inside maths, with a minus sign in front: -\frac{3}{2}, or 4 for 8/2. */
export const fracTex = (a, b) => {
    const g = gcd(Math.abs(a), b), n = Math.abs(a) / g, d = b / g;
    return `${a < 0 ? '-' : ''}${d === 1 ? n : `\\frac{${n}}{${d}}`}`;
};
/** a / b as it is written inside maths: 3/4 as a fraction, 7/4 as a mixed number, 8/4 as 2. */
export const mixedTex = (a, b) => {
    const g = gcd(a, b), n = a / g, d = b / g, whole = Math.floor(n / d), rest = n - whole * d;
    return `${whole || !rest ? whole : ''}${rest ? `\\frac{${rest}}{${d}}` : ''}`;
};
/** a / b in simplest form, as a mixed number once it passes 1, with a unit if there is one. */
export const mixed = (a, b, unit = '') => {
    const g = gcd(a, b);
    return { answer: b === g ? String(a / g) : `${a / g}/${b / g}`, answerDisplay: `$${mixedTex(a, b)}$${unit}` };
};
/** a to b, in simplest form. */
export const ratio = (a, b) => { const g = gcd(a, b); return { answer: `${a / g}:${b / g}`, answerDisplay: `$${a / g}:${b / g}$` }; };
