// =============================================================
// generators/shared/powers.js
// Powers and roots of whole numbers: how they are written in a clue and on a drawing, and the working for one.
// =============================================================

/** 2 to the power of 5, inside maths: 2^{5}. */
export const pow = (b, e) => `${b}^{${e}}`;
/** The same power as a product: 2 \times 2 \times 2 \times 2 \times 2. */
export const repeated = (b, e) => Array(e).fill(b).join(' \\times ');
/** A square root, or a cube root when n is 3. */
export const root = (N, n = 2) => (n === 3 ? `\\sqrt[3]{${N}}` : `\\sqrt{${N}}`);
/** "$3^{4} = 3 \times 3 \times 3 \times 3 = 81$" */
export const valueSteps = (b, e) => `$${pow(b, e)} = ${repeated(b, e)} = ${b ** e}$`;
/** "$\sqrt{49} = 7$, because $7 \times 7 = 49$" */
export const rootSteps = (r, n = 2) => `$${root(r ** n, n)} = ${r}$, because $${repeated(r, n)} = ${r ** n}$`;
const RAISED = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
/** A power as the label of a drawing: 2⁵. */
export const label = (b, e) => `${b}${[...String(e)].map(c => RAISED[c]).join('')}`;
