// generators/shared/expressions.js — expressions with letters: adding, multiplying and writing them.
// An expression is its coefficients by power: { 'x^2': 3, x: 2, '': 5 } is 3x² + 2x + 5.
// `tex()` writes one for a clue, `say()` for a drawing, and `worth()` gives its value.

import { rcFresh } from '../genUtils.js';
import { polyTex } from './algebra.js';

const degree = (v) => [...v.matchAll(/[a-z](?:\^(\d))?/g)].reduce((t, m) => t + Number(m[1] || 1), 0);
export const terms = (e) => Object.entries(e).filter(([, c]) => c).map(([v, c]) => ({ v, c }))
    .sort((p, q) => degree(q.v) - degree(p.v) || (p.v < q.v ? -1 : 1));
export const tex = (e) => polyTex(terms(e)) || '0';
/** The expression as a drawing writes it: 3x² − 2x. */
export const say = (e) => tex(e).replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/-/g, '−');
export const plus = (...list) => list.reduce((out, e) => { for (const [v, c] of Object.entries(e)) out[v] = (out[v] || 0) + c; return out; }, {});
export const by = (e, k) => Object.fromEntries(Object.entries(e).map(([v, c]) => [v, c * k]));
export const less = (a, b) => plus(a, by(b, -1));
/** What the expression is worth when its letters have the values in `at`. */
export const worth = (e, at) => Object.entries(e).reduce((t, [v, c]) => t + c * [...v.matchAll(/([a-z])(?:\^(\d))?/g)].reduce((p, m) => p * at[m[1]] ** Number(m[2] || 1), 1), 0);
export const expr = (e) => ({ answer: tex(e).replace(/\^2/g, '²').replace(/\^3/g, '³'), answerDisplay: `$${tex(e)}$` });
/** An answer written in LaTeX that is not a plain sum of terms, such as 3(x + 2). */
export const written = (s) => ({ answer: s.replace(/\\frac\{(.+?)\}\{(.+?)\}/, (_, a, b) => `${/ /.test(a) ? `(${a})` : a}/${b}`).replace(/\^2/g, '²'), answerDisplay: `$${s}$` });
export const many = (e) => terms(e).length > 1;
export const inBr = (e) => (many(e) ? `(${tex(e)})` : tex(e));
/** A length for a drawing with its unit: x cm, (x + 3) cm. */
export const long = (e, u) => `${many(e) ? `(${say(e)})` : say(e)} ${u}`;
/** An angle for a drawing; the degree sign is put on by the drawing. */
export const turn = (e) => (many(e) ? `(${say(e)})` : say(e));
export const signed = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
export const op = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);

// Letters: none that is also the unit (m) or looks like a 1 or a 0.
const LETTERS = ['x', 'a', 'n', 'y', 'k', 'p', 'w', 't'];
export const letter = (rng) => rcFresh(rng, LETTERS, 'algebra letter');
const PAIRS = [['x', 'y'], ['a', 'b'], ['p', 'q'], ['k', 'n'], ['b', 'h'], ['c', 'd']];
export const pair = (rng) => rcFresh(rng, PAIRS, 'algebra letters');

/** The product of two expressions. */
export const times = (a, b) => {
    const out = {};
    for (const [u, c] of Object.entries(a)) for (const [v, d] of Object.entries(b)) {
        const pow = {};
        for (const m of `${u}${v}`.matchAll(/([a-z])(?:\^(\d))?/g)) pow[m[1]] = (pow[m[1]] || 0) + Number(m[2] || 1);
        const key = Object.keys(pow).sort().map(k => (pow[k] > 1 ? `${k}^${pow[k]}` : k)).join('');
        out[key] = (out[key] || 0) + c * d;
    }
    return out;
};
/** A number or an expression times a bracket: 3(x + 2). */
export const product = (k, E) => `${typeof k === 'object' ? tex(k) : k}(${tex(E)})`;
