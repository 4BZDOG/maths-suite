// generators/shared/lineTex.js — the TeX of straight lines and points, for the Stage 6 topics.

/** " + 3", " - 3" or nothing. */
export const plus = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`);
/** A number after an operation sign: negatives go in brackets. */
export const br = (v) => (v < 0 ? `(${v})` : String(v));
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A gradient p/q in lowest terms as TeX: 3, -2, \frac{1}{2}, -\frac{2}{3}. */
export const ratio = (p, q = 1) => {
    const g = gcd(p, q) * Math.sign(q), a = p / g, b = q / g;
    return b === 1 ? String(a) : `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${b}}`;
};
/** mx + c, with m = p/q. */
export const expr = (p, c, q = 1, x = 'x') => { const m = ratio(p, q); return `${m === '1' ? '' : m === '-1' ? '-' : m}${x}${plus(c)}`; };
export const eqn = (p, c, q = 1) => `y = ${expr(p, c, q)}`;
export const pt = (x, y) => `$(${x}, ${y})$`;
export const pointAnswer = (x, y) => ({ answer: `(${x},${y})`, answerDisplay: pt(x, y) });
