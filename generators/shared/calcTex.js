// generators/shared/calcTex.js — the TeX of the algebra and calculus that the Advanced and Extension topics share.
// Coefficients are whole numbers or fractions written [p, q]; every builder drops a 1, a 0 and a double sign.

import { ratio, gcd } from './lineTex.js';

/** A fraction as [p, q] in lowest terms, q > 0. */
export const fr = (p, q = 1) => { const g = gcd(p, q) * Math.sign(q) || 1; return [p / g, q / g]; };
const pq = (c) => (Array.isArray(c) ? fr(...c) : fr(c, 1));
export const fmul = (a, b) => { const [p, q] = pq(a), [r, s] = pq(b); return fr(p * r, q * s); };
export const fadd = (a, b) => { const [p, q] = pq(a), [r, s] = pq(b); return fr(p * s + r * q, q * s); };
export const fval = (c) => { const [p, q] = pq(c); return p / q; };
/** A number or fraction: 3, -\frac{2}{5}. */
export const num = (c) => ratio(...pq(c));
/** num(), in brackets when it is negative. */
export const brq = (c) => (fval(c) < 0 ? `(${num(c)})` : num(c));
/** c times body: 3x^2, -x^2, \frac{1}{2}x; '' when c is 0. With no body, the number. */
export const coef = (c, body = '') => {
    const v = fval(c); if (!v) return '';
    if (!body) return num(c);
    return v === 1 ? body : v === -1 ? `-${body}` : `${num(c)}${/^\d/.test(body) ? ' \\times ' : ''}${body}`;
};
/** Terms joined with their own signs: ['2x', '-3'] → 2x - 3. */
export const join = (...terms) => terms.flat().filter(t => t !== '' && t != null).map(String).filter(t => t !== '0').reduce((s, t) => (!s ? t : /^-/.test(t) ? `${s} - ${t.slice(1)}` : `${s} + ${t}`), '') || '0';
/** x^n as it is written: '' for 0, x for 1. */
export const pow = (n, x = 'x') => (fval(n) === 0 ? '' : fval(n) === 1 ? x : `${x}^${/^\d$/.test(num(n)) ? num(n) : `{${num(n)}}`}`);
/** A polynomial from its coefficients, constant first: [-3, 0, 2] → 2x^2 - 3. */
export const poly = (c, x = 'x') => join(c.map((k, i) => coef(k, pow(i, x)) ).map((t, i) => (i || t ? t : '')).reverse());
export const dpoly = (c) => (c.length > 1 ? c.slice(1).map((k, i) => fmul(k, i + 1)).map(f => (f[1] === 1 ? f[0] : f)) : [0]);
/** The primitive of a polynomial, with no constant. */
export const ipoly = (c) => [0, ...c.map((k, i) => fmul(k, [1, i + 1])).map(f => (f[1] === 1 ? f[0] : f))];
export const at = (c, x) => c.reduceRight((s, k) => s * x + fval(k), 0);
/** a polynomial with a number put in: 2(3)^2 - 5(3) + 1, for a line of working. */
export const put = (c, x) => join(c.map((k, i) => (i === 0 ? coef(k) : !fval(k) ? '' : `${num(k) === '1' ? '' : num(k) === '-1' ? '-' : num(k)}(${x})${i > 1 ? `^${i}` : ''}`)).reverse());
export const pmul = (a, b) => { const out = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { out[i + j] += x * y; })); return out; };
/** ax + b */
export const lin = (a, b, x = 'x') => poly([b, a], x);
/** (x - r), or x when r is 0. */
export const factor = (r, x = 'x') => (r === 0 ? x : `(${lin(1, -r, x)})`);
/** A product of factors a(x - r)(x - s)…, a repeated one as a power. */
export function factors(a, roots, x = 'x') {
    const n = new Map(); [...roots].sort((p, q) => (p === 0 ? -1 : q === 0 ? 1 : q - p)).forEach(r => n.set(r, (n.get(r) ?? 0) + 1));
    return coef(a, [...n].map(([r, k]) => factor(r, x) + (k > 1 ? `^${k}` : '')).join(''));
}
/** a + b as a top over a bottom, in lowest terms is up to the caller. */
export const over = (top, bottom) => (bottom === '1' || bottom === 1 ? String(top) : /^-[^ ]*$/.test(top) ? `-\\frac{${String(top).slice(1)}}{${bottom}}` : `\\frac{${top}}{${bottom}}`);
/** √n simplified, as [outside, inside]. */
export const root = (n) => { let k = Math.floor(Math.sqrt(n)); while (k > 1 && n % (k * k)) k--; return [k, n / (k * k)]; };
/** c√n in simplest form. */
export const surd = (c, n) => { const [k, m] = root(n), f = fmul(c, k); return m === 1 ? num(f) : /frac/.test(num(f)) ? over(coef(f[0], `\\sqrt{${m}}`), f[1]) : coef(f, `\\sqrt{${m}}`); };
/** p/q of π: \frac{3\pi}{4}, -\pi, 0. */
export const piTex = (p, q = 1) => { const [a, b] = fr(p, q); return !a ? '0' : over(coef(a, '\\pi'), b); };
/** Brackets round an argument that is more than one term or starts with a fraction. */
export const arg = (t) => (/[+\-]/.test(t.slice(1)) || /^-/.test(t) ? `(${t})` : ` ${t}`);
/** f of something: \sin 2x, \ln(x + 1), and e to it. */
export const fn = (name, t) => (name === 'exp' ? `e^{${t}}` : `\\${name}${/\\frac/.test(t) ? `\\left(${t}\\right)` : arg(t)}`);
/** Two or more answers: x = 2 or x = -3. */
export const roots = (list, x = 'x') => ({ answer: list.join(','), answerDisplay: list.map(r => `$${x} = ${r}$`).join(' or ') });
export const tex = (t) => ({ answer: String(t).replace(/\s+/g, ''), answerDisplay: `$${t}$` });
export const distinct = (...v) => new Set(v.map(String)).size === v.length;

// ── Exact trigonometric values ──────────────────────────────────────────────────
const R2 = '\\sqrt{2}', R3 = '\\sqrt{3}', SIN = { 0: '0', 30: '\\frac{1}{2}', 45: `\\frac{1}{${R2}}`, 60: `\\frac{${R3}}{2}`, 90: '1' }, TAN = { 0: '0', 30: `\\frac{1}{${R3}}`, 45: '1', 60: R3, 90: null };
const COSEC = { 0: null, 30: '2', 45: R2, 60: `\\frac{2}{${R3}}`, 90: '1' };
/** The acute angle that an angle in degrees makes with the x-axis. */
export const related = (d) => { const t = ((d % 180) + 180) % 180; return Math.min(t, 180 - t); };
/** sin, cos, tan, sec, cosec or cot of a multiple of 30° or 45°, as TeX; null where there is no value. */
export function exact(f, d) {
    const a = related(d), t = d * Math.PI / 180, s = Math.sin(t) < -1e-9, c = Math.cos(t) < -1e-9, v = { sin: SIN[a], cos: SIN[90 - a], tan: TAN[a], cosec: COSEC[a], sec: COSEC[90 - a], cot: TAN[90 - a] }[f];
    if (v == null) return null;
    const minus = { sin: s, cosec: s, cos: c, sec: c, tan: s !== c, cot: s !== c }[f];
    return minus && v !== '0' ? `-${v}` : v;
}
/** An angle of d degrees as a multiple of π. */
export const rad = (d) => piTex(d, 180);
/** A function of an angle: \sin\frac{\pi}{6}, \operatorname{cosec}45^\circ. */
export const trig = (f, t) => `${f === 'cosec' ? '\\operatorname{cosec}' : `\\${f}`}${/^(?:\\|\d*$|[a-z])/.test(t) ? (/^[a-z]/.test(t) ? ` ${t}` : t) : arg(t)}`;
/** A quadrant, 1 to 4, for an angle in degrees. */
export const quadrant = (d) => Math.floor((((d % 360) + 360) % 360) / 90) + 1;
export const EXACT_ANGLES = [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
/** Every angle from lo to hi (degrees) whose sin, cos or tan is the given exact TeX value. */
export const solutions = (f, v, lo = 0, hi = 360) => { const out = []; for (let d = lo; d <= hi; d += 15) if ((d % 30 === 0 || d % 45 === 0) && exact(f, d) === v) out.push(d); return out; };
