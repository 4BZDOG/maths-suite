// generators/shared/inequalities.js — the four signs, and how a set of values is written and worked out.
// Used by the questions in topics/algebra/inequalities.js and the pictures in exam/inequalityPictures.js.

import { signed, tex } from './expressions.js';

export const TEX = { '<': '<', '>': '>', '≤': '\\leq', '≥': '\\geq' };
export const SIGNS = Object.keys(TEX);
export const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
/** True for the signs that point to larger numbers. */
export const up = (r) => r === '>' || r === '≥';
export const strict = (r) => r === '<' || r === '>';

/** "2x + 3 \leq 11": the left side is an expression or already LaTeX. */
export const claim = (l, r, n) => `${typeof l === 'object' ? tex(l) : l} ${TEX[r]} ${typeof n === 'object' ? tex(n) : n}`;
export const oneEnd = (v, r, n) => ({ answer: `${v}${r}${n}`, answerDisplay: `$${claim(v, r, n)}$` });
export const twoEnds = (a, r, v, s, b) => ({ answer: `${a}${r}${v}${s}${b}`, answerDisplay: `$${a} ${TEX[r]} ${v} ${TEX[s]} ${b}$` });

/** The working for av + b r c. Dividing by a negative number turns the sign around. */
export function undo(v, a, b, r, c) {
    const left = c - b, x = left / a, line = { [v]: a, '': b };
    if (a < 0) return `${b > 0 ? `Subtract $${b}$` : `Add $${-b}$`}: $${claim({ [v]: a }, r, left)}$. Dividing by $${a}$ reverses the sign, so $${claim(v, FLIP[r], x)}$`;
    if (!b) return a === 1 ? `$${claim(v, r, x)}$` : `$${claim(line, r, c)}$, so $${claim(v, r, x)}$`;
    return a === 1 ? `$${claim(line, r, c)}$, so $${v} ${TEX[r]} ${c} ${signed(-b)} = ${x}$` : `$${claim(line, r, c)}$, so $${claim({ [v]: a }, r, left)}$ and $${claim(v, r, x)}$`;
}
