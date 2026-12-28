// =============================================================
// core/functions.js — functions written as data.
//
// A Stage 6 question and its graph describe a function once, as a small plain object, and
// both read it here: the graph plots valueAt(), and the answer key takes its zeroes,
// turning points, gradients and areas from the same object. So the two can't disagree.
// The objects are plain JSON, because a question is saved and exported with its diagram.
//
//   { f:'poly', c:[c0, c1, c2] }                 c0 + c1 x + c2 x²  (constant term first)
//   { f:'zeros', a, z:[[r, m], …] }              a (x − r)^m …      (m defaults to 1)
//   { f:<name>, a, b, h, k }                     a·g(b(x − h)) + k, where g is
//        sin cos tan sec cosec cot asin acos atan exp ln log sqrt abs recip square cube
//        (exp and log also take `base`: exp without one is e, log without one is 10)
//   { f:'semicircle', r, h, k, lower }           half of (x − h)² + (y − k)² = r²
//   { f:'normal', mu, sigma }                    the normal density
//   { f:'integral-of', p, from }                 the area under p from `from` to x
//   { f:'logistic', C, A, r }                    C / (1 + A e^(−r x))
//   { f:'sum' | 'diff' | 'prod' | 'quot' | 'of', p:[f, g] }    f + g, f − g, f g, f / g, f(g(x))
//   { f:'recip-of' | 'abs-of' | 'even-of' | 'slope-of', p:f }  1/f(x), |f(x)|, f(|x|), f′(x)
//   { f:'pieces', p:[{ from, to, is:f }, …] }    from ≤ x < to (either end may be left out)
//
// DOM-free: used by the generators, the diagram builders and the tests.
// =============================================================

const TINY = 1e-9;

// ─── Series arithmetic ───────────────────────────────────────────────────────
// A function near x is held as its first few Taylor coefficients [f, f′, f″/2, …]. Every rule of
// differentiation is then ordinary multiplying and dividing of series, exact to rounding error.
const add = (u, v) => u.map((x, i) => x + v[i]);
const scale = (u, s) => u.map(x => x * s);
const mul = (u, v) => u.map((_, i) => { let t = 0; for (let j = 0; j <= i; j++) t += u[j] * v[i - j]; return t; });
const div = (u, v) => {
    const w = [];
    for (let i = 0; i < u.length; i++) { let t = u[i]; for (let j = 0; j < i; j++) t -= w[j] * v[i - j]; w.push(t / v[0]); }
    return w;
};
const constant = (c, n) => Array.from({ length: n + 1 }, (_, i) => (i ? 0 : c));
// g(u), from g's own Taylor coefficients at u[0].
function through(g, u) {
    const step = [0, ...u.slice(1)];
    let power = constant(1, u.length - 1), out = scale(power, 0);
    for (let i = 0; i < u.length; i++) { if (i) power = mul(power, step); out = add(out, scale(power, g[i])); }
    return out;
}
const FACT = [1, 1, 2, 6, 24, 120];
// Taylor coefficients at t of each basic function, up to order 4.
const BASIC = {
    sin: (t) => [Math.sin(t), Math.cos(t), -Math.sin(t) / 2, -Math.cos(t) / 6, Math.sin(t) / 24],
    cos: (t) => [Math.cos(t), -Math.sin(t), -Math.cos(t) / 2, Math.sin(t) / 6, Math.cos(t) / 24],
    exp: (t) => FACT.slice(0, 5).map(q => Math.exp(t) / q),
    ln: (t) => (t > 0 ? [Math.log(t), 1 / t, -1 / (2 * t ** 2), 1 / (3 * t ** 3), -1 / (4 * t ** 4)] : [NaN, NaN, NaN, NaN, NaN]),
    sqrt: (t) => (t >= 0 ? [1, 1 / 2, -1 / 8, 1 / 16, -5 / 128].map((q, i) => (i ? q * t ** (0.5 - i) : Math.sqrt(t))) : [NaN, NaN, NaN, NaN, NaN]),
    abs: (t) => (t === 0 ? [0, NaN, NaN, NaN, NaN] : [Math.abs(t), Math.sign(t), 0, 0, 0]),
    asin: (t) => {
        const q = 1 - t * t;
        return q < 0 ? [NaN, NaN, NaN, NaN, NaN] : [Math.asin(t), q ** -0.5, t / 2 * q ** -1.5, (1 + 2 * t * t) / 6 * q ** -2.5, t * (3 + 2 * t * t) / 8 * q ** -3.5];
    },
    atan: (t) => {
        const q = 1 + t * t;
        return [Math.atan(t), 1 / q, -t / q ** 2, (3 * t * t - 1) / (3 * q ** 3), t * (1 - t * t) / q ** 4];
    },
};
const one = (u) => constant(1, u.length - 1);
const G = {
    sin: (u) => through(BASIC.sin(u[0]), u), cos: (u) => through(BASIC.cos(u[0]), u),
    tan: (u) => div(G.sin(u), G.cos(u)), sec: (u) => div(one(u), G.cos(u)), cosec: (u) => div(one(u), G.sin(u)), cot: (u) => div(G.cos(u), G.sin(u)),
    asin: (u) => through(BASIC.asin(u[0]), u), atan: (u) => through(BASIC.atan(u[0]), u),
    acos: (u) => add(constant(Math.PI / 2, u.length - 1), scale(G.asin(u), -1)),
    exp: (u, base) => through(BASIC.exp(u[0] * (base ? Math.log(base) : 1)), base ? scale(u, Math.log(base)) : u),
    ln: (u) => through(BASIC.ln(u[0]), u), log: (u, base = 10) => scale(G.ln(u), 1 / Math.log(base)),
    sqrt: (u) => through(BASIC.sqrt(u[0]), u), abs: (u) => through(BASIC.abs(u[0]), u),
    recip: (u) => div(one(u), u), square: (u) => mul(u, u), cube: (u) => mul(u, mul(u, u)),
};
/** The names that take a, b, h and k. */
export const BASIC_NAMES = Object.keys(G);

const inPiece = (x, { from = -Infinity, to = Infinity }) => x >= from && x < to;
// Taylor coefficients of a function at x, up to order n.
function series(s, x, n) {
    const { f } = s, X = [x, 1, 0, 0, 0].slice(0, n + 1);
    if (f === 'poly') return s.c.reduceRight((acc, c) => add(mul(acc, X), constant(c, n)), constant(0, n));
    if (f === 'zeros') return s.z.reduce((acc, [r, m = 1]) => { for (let i = 0; i < m; i++) acc = mul(acc, add(X, constant(-r, n))); return acc; }, constant(s.a ?? 1, n));
    if (f in G) {
        const { a = 1, b = 1, h = 0, k = 0 } = s;
        return add(scale(G[f](scale(add(X, constant(-h, n)), b), s.base), a), constant(k, n));
    }
    if (f === 'semicircle') {
        const d = add(X, constant(-(s.h ?? 0), n));
        return add(scale(G.sqrt(add(constant(s.r ** 2, n), scale(mul(d, d), -1))), s.lower ? -1 : 1), constant(s.k ?? 0, n));
    }
    if (f === 'normal') {
        const z = scale(add(X, constant(-s.mu, n)), 1 / s.sigma);
        return scale(G.exp(scale(mul(z, z), -0.5)), 1 / (s.sigma * Math.sqrt(2 * Math.PI)));
    }
    if (f === 'logistic') return div(constant(s.C, n), add(one(X), scale(G.exp(scale(X, -s.r)), s.A)));
    if (f === 'sum') return add(series(s.p[0], x, n), series(s.p[1], x, n));
    if (f === 'diff') return add(series(s.p[0], x, n), scale(series(s.p[1], x, n), -1));
    if (f === 'prod') return mul(series(s.p[0], x, n), series(s.p[1], x, n));
    if (f === 'quot') return div(series(s.p[0], x, n), series(s.p[1], x, n));
    if (f === 'of') {
        const u = series(s.p[1], x, n);
        return through(series(s.p[0], u[0], n), u);
    }
    if (f === 'recip-of') return div(constant(1, n), series(s.p, x, n));
    if (f === 'abs-of') return G.abs(series(s.p, x, n));
    if (f === 'even-of') return x >= 0 ? series(s.p, x, n) : series(s.p, -x, n).map((c, i) => (i % 2 ? -c : c));
    if (f === 'slope-of') { const u = series(s.p, x, n + 1); return u.slice(1).map((c, i) => c * (i + 1)); }
    if (f === 'integral-of') return [integralOf(s.p, s.from ?? 0, x), ...(n ? series(s.p, x, n - 1).map((c, i) => c / (i + 1)) : [])];
    if (f === 'pieces') { const p = s.p.find(q => inPiece(x, q)); return p ? series(p.is, x, n) : constant(NaN, n); }
    throw new TypeError(`core/functions.js: no function called "${f}"`);
}

const real = (v) => (Number.isFinite(v) ? v : NaN);
/** f(x), or NaN where the function has no value. */
export const valueAt = (s, x) => real(series(s, x, 0)[0]);
/** f′(x), or NaN where there is no gradient. */
export const slopeAt = (s, x) => real(series(s, x, 1)[1]);
/** f″(x). */
export const bendAt = (s, x) => real(2 * series(s, x, 2)[2]);

// ─── Zeroes, turning points and crossings ────────────────────────────────────
const tidy = (x) => { const r = Math.round(x * 1e6) / 1e6; return Math.abs(r - x) < 1e-7 ? (r === 0 ? 0 : r) : x; };
// Where g changes sign or touches zero between a and b. `dg` finds the touches.
function solve(g, a, b, dg, n = 1200) {
    const out = [], hit = (x) => { const t = tidy(x); if (!out.some(o => Math.abs(o - t) < (b - a) * 1e-6)) out.push(t); };
    const bisect = (fn, p, q) => {
        let fp = fn(p);
        for (let i = 0; i < 80; i++) { const m = (p + q) / 2, fm = fn(m); if (fm === 0) return m; if (fp * fm < 0) q = m; else { p = m; fp = fm; } }
        return (p + q) / 2;
    };
    const xs = Array.from({ length: n + 1 }, (_, i) => (i === n ? b : a + (b - a) * i / n)), ys = xs.map(g);
    const size = Math.max(...ys.filter(Number.isFinite).map(Math.abs).sort((p, q) => p - q).slice(0, Math.ceil(n / 2)), 1e-6);
    for (let i = 0; i <= n; i++) {
        if (Math.abs(ys[i]) < size * TINY) { hit(xs[i]); continue; }
        if (!i || !(ys[i - 1] * ys[i] < 0) || Math.abs(ys[i - 1]) < size * TINY) continue;
        const x = bisect(g, xs[i - 1], xs[i]);
        if (Math.abs(g(x)) < Math.max(Math.abs(ys[i - 1]), Math.abs(ys[i]))) hit(x);   // a jump through an asymptote is no zero
    }
    if (dg) for (let i = 1; i <= n; i++) {
        const [p, q] = [dg(xs[i - 1]), dg(xs[i])];
        if (!(p * q < 0)) continue;
        const x = bisect(dg, xs[i - 1], xs[i]);
        if (Math.abs(g(x)) < size * 1e-7) hit(x);
    }
    return out.sort((p, q) => p - q);
}
/** The zeroes of f from a to b, in order. */
export const zeroesOf = (s, a, b) => solve(x => valueAt(s, x), a, b, x => slopeAt(s, x));
/** The stationary points of f from a to b: [{ x, y, kind:'max' | 'min' | 'inflection' }]. */
export function stationaryOf(s, a, b) {
    return solve(x => slopeAt(s, x), a, b, x => bendAt(s, x)).map(x => {
        const e = (b - a) * 1e-4, l = slopeAt(s, x - e), r = slopeAt(s, x + e);
        return { x, y: tidy(valueAt(s, x)), kind: l > 0 && r < 0 ? 'max' : l < 0 && r > 0 ? 'min' : 'inflection' };
    });
}
/** The points of inflection of f from a to b, where the concavity changes: [{ x, y }]. */
export function inflectionsOf(s, a, b) {
    const e = (b - a) * 1e-4;
    return solve(x => bendAt(s, x), a, b).filter(x => bendAt(s, x - e) * bendAt(s, x + e) < 0).map(x => ({ x, y: tidy(valueAt(s, x)) }));
}
/** Where two functions meet from a to b: [{ x, y }]. */
export function crossingsOf(s, t, a, b) {
    return zeroesOf({ f: 'diff', p: [s, t] }, a, b).map(x => ({ x, y: tidy(valueAt(s, x)) }));
}
/** The asymptotes of f seen from a to b: { x:[…], y:[…] }, as numbers. */
export function asymptotesOf(s, a, b) {
    const { h = 0, k = 0, b: q = 1 } = s, none = { x: [], y: [] };
    const every = (first, gap) => { const out = []; for (let n = Math.ceil((a - first) / gap - TINY); first + n * gap <= b + TINY; n++) out.push(tidy(first + n * gap)); return out; };
    const turn = Math.PI / Math.abs(q);
    if (s.f === 'tan' || s.f === 'sec') return { x: every(h + turn / 2, turn), y: [] };
    if (s.f === 'cot' || s.f === 'cosec') return { x: every(h, turn), y: [] };
    if (s.f === 'recip') return { x: h >= a && h <= b ? [h] : [], y: [k] };
    if (s.f === 'exp') return { x: [], y: [k] };
    if (s.f === 'ln' || s.f === 'log') return { x: h >= a && h <= b ? [h] : [], y: [] };
    if (s.f === 'atan') return { x: [], y: [k - (s.a ?? 1) * Math.PI / 2, k + (s.a ?? 1) * Math.PI / 2].sort((p, r) => p - r) };
    if (s.f === 'logistic') return { x: [], y: [0, s.C] };
    if (s.f === 'recip-of') return { x: zeroesOf(s.p, a, b), y: farValue(s) };
    if (s.f === 'quot') return { x: zeroesOf(s.p[1], a, b).filter(x => Math.abs(valueAt(s.p[0], x)) > 1e-7), y: farValue(s) };
    return none;
}
// The value a function settles to a long way out, on either side, when there is one.
function farValue(s) {
    const ends = [1, -1].map(d => [1e5, 1e6].map(x => valueAt(s, d * x))).filter(([p, q]) => Number.isFinite(p) && Math.abs(p - q) < 1e-3).map(([, q]) => Math.round(q * 1e3) / 1e3 || 0);
    return [...new Set(ends)];
}

// ─── Areas ───────────────────────────────────────────────────────────────────
/** The definite integral of f from a to b (exact for a polynomial, to about 10 figures otherwise). */
export function integralOf(s, a, b) {
    if (s.f === 'poly') { const F = (x) => s.c.reduceRight((acc, c, i) => acc * x + c / (i + 1), 0) * x; return F(b) - F(a); }
    const g = (x) => valueAt(s, x);
    const simpson = (p, fp, q, fq, m, fm, whole, eps, depth) => {
        const l = (p + m) / 2, r = (m + q) / 2, fl = g(l), fr = g(r);
        const L = (m - p) / 6 * (fp + 4 * fl + fm), R = (q - m) / 6 * (fm + 4 * fr + fq);
        if (depth <= 0 || Math.abs(L + R - whole) < 15 * eps) return L + R + (L + R - whole) / 15;
        return simpson(p, fp, m, fm, l, fl, L, eps / 2, depth - 1) + simpson(m, fm, q, fq, r, fr, R, eps / 2, depth - 1);
    };
    let total = 0;
    const n = 16, w = (b - a) / n;
    for (let i = 0; i < n; i++) {
        const p = a + i * w, q = p + w, m = p + w / 2, [fp, fm, fq] = [g(p), g(m), g(q)];
        total += simpson(p, fp, q, fq, m, fm, w / 6 * (fp + 4 * fm + fq), 1e-12, 30);
    }
    return total;
}
/** The area between f and g (the x-axis when g is left out) from a to b, never negative. */
export function areaBetween(s, t, a, b) {
    const d = t ? { f: 'diff', p: [s, t] } : s, cuts = [a, ...zeroesOf(d, a, b).filter(x => x > a + TINY && x < b - TINY), b];
    return cuts.slice(1).reduce((sum, x, i) => sum + Math.abs(integralOf(d, cuts[i], x)), 0);
}
/** The trapezoidal rule with n strips. */
export function trapezoidal(s, a, b, n) {
    const w = (b - a) / n;
    let t = (valueAt(s, a) + valueAt(s, b)) / 2;
    for (let i = 1; i < n; i++) t += valueAt(s, a + i * w);
    return t * w;
}
/** The volume when the part of f from a to b turns about the x-axis. */
export const volumeAboutX = (s, a, b) => Math.PI * integralOf({ f: 'prod', p: [s, s] }, a, b);
