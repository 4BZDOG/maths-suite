// core/vectors.js
// Vectors in two and three dimensions, and complex numbers, written once as data for the drawing and
// the answer key. Vectors are named and combined in words a question can print:
//
//   const defs = { a: [3, 1], b: [1, 2] };
//   vectorOf(defs, 'a + 2b')      → [5, 5]
//   vectorOf(defs, 'proj a on b') → the projection of a onto b
//
// A complex number is [real, imaginary]. Nothing here draws or touches the DOM.

export const plus = (u, v) => u.map((x, i) => x + v[i]);
export const minus = (u, v) => u.map((x, i) => x - v[i]);
export const times = (k, u) => u.map(x => k * x);
export const dotOf = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
export const lengthOf = (u) => Math.hypot(...u);
/** The angle between two vectors, in degrees. */
export const angleBetween = (u, v) => Math.acos(Math.max(-1, Math.min(1, dotOf(u, v) / lengthOf(u) / lengthOf(v)))) * 180 / Math.PI;
/** The projection of u onto v. */
export const projection = (u, v) => times(dotOf(u, v) / dotOf(v, v), v);
export const crossOf = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

/** The vector an expression names: 'a', '-b', 'a + 2b', '0.5a - b', 'proj a on b', 'O' or components. */
export function vectorOf(defs, e) {
    if (Array.isArray(e)) return e;
    const zero = () => times(0, Object.values(defs)[0] ?? [0, 0]), p = String(e).match(/^proj (\w+) on (\w+)$/);
    if (p) return projection(vectorOf(defs, p[1]), vectorOf(defs, p[2]));
    if (e === 'O' || e === '0') return zero();
    const s = String(e).replace(/\s+/g, '').replace(/−/g, '-'), terms = s.match(/[+-]?(\d*\.?\d+)?[A-Za-z]\w*/g);
    if (!terms || terms.join('') !== s) throw new TypeError(`core/vectors.js: can't read "${e}"`);
    return terms.reduce((sum, t) => {
        const [, sign, k, name] = t.match(/^([+-]?)(\d*\.?\d+)?([A-Za-z]\w*)$/);
        if (!defs[name]) throw new TypeError(`core/vectors.js: no vector called "${name}"`);
        return plus(sum, times((sign === '-' ? -1 : 1) * Number(k ?? 1), defs[name]));
    }, zero());
}

/** How two lines in space (a point and a direction each) lie: 'same', 'parallel', 'meet' or 'skew', with where they meet. */
export function linesInSpace([p, u], [q, v]) {
    const n = crossOf(u, v), w = minus(q, p), tiny = 1e-9;
    if (lengthOf(n) < tiny) return { kind: lengthOf(crossOf(w, u)) < tiny ? 'same' : 'parallel' };
    if (Math.abs(dotOf(w, n)) > tiny * lengthOf(n)) return { kind: 'skew' };
    return { kind: 'meet', at: plus(p, times(dotOf(crossOf(w, v), n) / dotOf(n, n), u)) };
}

// ─── Complex numbers ──────────────────────────────────────────────────────────
export const cTimes = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
export const fromPolar = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
/** The principal argument, in (−π, π]. */
export const argOf = ([x, y]) => { const t = Math.atan2(y, x); return t <= -Math.PI ? Math.PI : t; };
/** The n solutions of wⁿ = z, by increasing argument from the principal root. */
export const rootsOf = (z, n) => Array.from({ length: n }, (_, k) => fromPolar(lengthOf(z) ** (1 / n), (argOf(z) + 2 * Math.PI * k) / n));

/**
 * A condition on z, as data. op is '=' '<' '<=' '>' or '>='.
 *   { mod: c, op, r }              |z − c| op r
 *   { arg: c, is: t }              arg(z − c) = t           { arg: c, from, to, open? }  from ≤ arg(z − c) ≤ to
 *   { re: v, op }  { im: v, op }   the real or imaginary part
 *   { closer: c, than: d, op }     |z − c| op |z − d|
 * Returns how far z is inside the condition: positive inside, 0 on the boundary, negative outside.
 */
export function insideBy(c, z) {
    const signed = (left, right) => (c.op === '=' ? -Math.abs(left - right) : c.op[0] === '<' ? right - left : left - right);
    if (c.mod) return signed(lengthOf(minus(z, c.mod)), c.r);
    if (c.re != null) return signed(z[0], c.re);
    if (c.im != null) return signed(z[1], c.im);
    if (c.closer) return signed(lengthOf(minus(z, c.closer)), lengthOf(minus(z, c.than)));
    if (c.arg) {
        const t = argOf(minus(z, c.arg));
        return c.is != null ? -Math.abs(t - c.is) : Math.min(t - c.from, c.to - t);
    }
    throw new TypeError('core/vectors.js: not a condition on z');
}
/** Whether z satisfies a condition. */
export const satisfies = (c, z) => { const d = insideBy(c, z); return c.op === '<' || c.op === '>' || c.open ? d > 1e-9 : d >= -1e-9; };
/** A boundary that is not part of the region is drawn dashed. */
export const isStrict = (c) => c.op === '<' || c.op === '>' || !!c.open;
