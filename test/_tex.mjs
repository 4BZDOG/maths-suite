// test/_tex.mjs — LaTeX with letters in it, as a function to work out, so that the tests can compare a
// question with its answer: the derivative printed for "Differentiate …" against a numerical one, a solution
// against its equation, a simplified expression against the one it came from.

const NAMES = { pi: Math.PI };
const FN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: (x) => 1 / Math.cos(x), cosec: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x),
    ln: Math.log, exp: Math.exp, log: Math.log10,
};
const INV = { sin: Math.asin, cos: Math.acos, tan: Math.atan };
const GREEK = ['theta', 'alpha', 'beta', 'lambda', 'mu', 'sigma', 'phi', 'omega'];

/** The function (env) => value that `tex` stands for, or null when it holds something that is not a plain expression. */
export function compile(tex) {
    let s = String(tex).replace(/(\d)\\,(?=\d{3}(?!\d))/g, '$1').replace(/\\left|\\right|\\!/g, '').replace(/\\[,;: ]/g, ' ').replace(/\\operatorname\{(\w+)\}/g, '\\$1 ').replace(/\\[dt]frac/g, '\\frac')
        .replace(/\\lvert|\\rvert|\\vert/g, '|').replace(/\\cdot|\\times/g, '*').replace(/\\div/g, '/').replace(/−/g, '-');
    let i = 0;
    const fail = () => { throw new Error('not an expression'); };
    const ws = () => { while (/\s/.test(s[i] ?? '')) i++; };
    const peek = () => { ws(); return s[i]; };
    const word = () => { const m = /^\\([a-zA-Z]+)/.exec(s.slice(i)); return m ? m[1] : null; };
    const group = () => { ws(); if (s[i] === '{') { i++; const v = sum('}'); if (peek() !== '}') fail(); i++; return v; } return single(); };
    const single = () => { ws(); if (/\d/.test(s[i])) { const c = +s[i++]; return () => c; } return atom(); };
    function sum() {
        let c = peek(), neg = false;
        if (c === '-' || c === '+') { neg = c === '-'; i++; }
        let v = product(); if (neg) { const u = v; v = (e) => -u(e); }
        for (;;) {
            c = peek();
            if (c !== '+' && c !== '-') return v;
            i++; const a = v, b = product(); v = c === '+' ? (e) => a(e) + b(e) : (e) => a(e) - b(e);
        }
    }
    function product() {
        let v = power();
        for (;;) {
            const c = peek();
            if (c === '*' || c === '/') { i++; const neg = peek() === '-' && !!++i; const a = v, b = power(), k = neg ? -1 : 1; v = c === '*' ? (e) => a(e) * b(e) * k : (e) => a(e) / b(e) * k; continue; }
            if (c === undefined || /[)}\]+\-=,|<>]/.test(c)) return v;
            const a = v, b = power(); v = (e) => a(e) * b(e);
        }
    }
    function power() {
        const base = atom();
        if (peek() === '^') { i++; const p = group(); return raise(base, p); }
        return base;
    }
    const raise = (b, p) => (e) => { const x = b(e), n = p(e); if (x < 0 && !Number.isInteger(n)) { const q = Math.round(1 / (n % 1)); return q % 2 ? -((-x) ** n) * (Math.round(n * q) % 2 ? 1 : -1) : NaN; } return x ** n; };
    function atom() {
        const c = peek();
        if (c === undefined) fail();
        if (/[\d.]/.test(c)) { const m = /^\d*(?:\.\d+)?/.exec(s.slice(i)); i += m[0].length; if (!m[0]) fail(); const v = +m[0]; return () => v; }
        if (c === '(' || c === '[') { i++; const v = sum(); if (peek() !== (c === '(' ? ')' : ']')) fail(); i++; return v; }
        if (c === '{') return group();
        if (c === '|') { i++; const v = sum(); if (peek() !== '|') fail(); i++; return (e) => Math.abs(v(e)); }
        if (/[a-zA-Z]/.test(c)) { i++; if (s[i] === "'" || peek() === '_') fail(); return c === 'e' ? () => Math.E : (e) => (c in e ? e[c] : NaN); }
        const w = word();
        if (!w) fail();
        i += w.length + 1;
        if (w === 'frac') { const a = group(), b = group(); return (e) => a(e) / b(e); }
        if (w === 'sqrt') { let n = null; if (peek() === '[') { i++; n = sum(); if (peek() !== ']') fail(); i++; } const a = group(); return n ? raise(a, (e) => 1 / n(e)) : (e) => Math.sqrt(a(e)); }
        if (w in NAMES) return () => NAMES[w];
        if (GREEK.includes(w)) return (e) => (w in e ? e[w] : NaN);
        if (!(w in FN)) fail();
        let f = FN[w], n = null;
        if (w === 'log' && peek() === '_') { i++; const b = group(); f = (x, e) => Math.log(x) / Math.log(b(e)); }
        if (peek() === '^') { i++; const p = group(); if (p({}) === -1) f = INV[w] ?? fail(); else n = p; }
        const a = argument();
        return n ? (e) => f(a(e), e) ** n(e) : (e) => f(a(e), e);
    }
    // sin 2x, sin(2x + 1), ln x, sin\frac{x}{2}: numbers, letters, powers and fractions up to the next sign or function.
    function argument() {
        if (peek() === '(' || peek() === '|' || peek() === '[') return atom();
        let v = power();
        for (;;) {
            const c = peek(), w = word();
            if (c !== undefined && (/[a-zA-Z0-9]/.test(c) || (w && (w === 'frac' || w === 'pi' || w === 'sqrt' || GREEK.includes(w))))) { const a = v, b = power(); v = (e) => a(e) * b(e); continue; }
            return v;
        }
    }
    try { const v = sum(); return peek() === undefined ? v : null; } catch { return null; }
}

const C = {
    add: ([a, b], [c, d]) => [a + c, b + d], neg: ([a, b]) => [-a, -b], mul: ([a, b], [c, d]) => [a * c - b * d, a * d + b * c],
    div: ([a, b], [c, d]) => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; },
    pow: (x, n) => { const r = Math.hypot(...x) ** n, t = Math.atan2(x[1], x[0]) * n; return [r * Math.cos(t), r * Math.sin(t)]; },
};
/** The value of an expression in i and z as [real, imaginary], or null when it holds anything else. */
export function complexValue(tex, z = null) {
    let s = String(tex).replace(/(\d)\\,(?=\d{3}(?!\d))/g, '$1').replace(/\\left|\\right/g, '').replace(/\\[,;: ]/g, ' ').replace(/\\[dt]frac/g, '\\frac').replace(/\\times/g, '*').replace(/\\pi/g, 'P').replace(/\\frac/g, 'F').replace(/\\sqrt/g, 'R').replace(/\\cos/g, 'K').replace(/\\sin/g, 'S').replace(/\s+/g, '');
    if (/\\/.test(s)) return null;
    let i = 0;
    const need = (c) => { if (s[i++] !== c) throw new Error('not complex arithmetic'); };
    const group = () => { if (s[i] === '{') { i++; const v = sum(); need('}'); return v; } return atom(); };
    const sum = () => { let neg = s[i] === '-'; if (neg) i++; let v = product(); if (neg) v = C.neg(v); while (s[i] === '+' || s[i] === '-') { neg = s[i++] === '-'; const b = product(); v = C.add(v, neg ? C.neg(b) : b); } return v; };
    const product = () => { let v = power(); while (i < s.length && !/[+\-)}|]/.test(s[i])) { if (s[i] === '*') i++; v = C.mul(v, power()); } return v; };
    const power = () => { const b = atom(); if (s[i] !== '^') return b; i++; const [n] = /\d/.test(s[i]) ? [+s[i++]] : group(); return Number.isInteger(n) && Math.abs(n) < 7 ? Array(Math.abs(n)).fill(b).reduce((p, x) => (n > 0 ? C.mul(p, x) : C.div(p, x)), [1, 0]) : C.pow(b, n); };
    const atom = () => {
        const c = s[i], m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
        if (m) { i += m[0].length; return [+m[0], 0]; }
        i++;
        if (c === 'i') return [0, 1];
        if (c === 'z' && z) return z;
        if (c === 'P') return [Math.PI, 0];
        if (c === '(') { const v = sum(); need(')'); return v; }
        if (c === '|') { const v = sum(); need('|'); return [Math.hypot(...v), 0]; }
        if (c === 'F') return C.div(group(), group());
        if (c === 'R') return C.pow(group(), 0.5);
        if (c === 'K' || c === 'S') { const [t] = s[i] === 'F' || s[i] === '(' || s[i] === 'P' ? atom() : product(); return [c === 'K' ? Math.cos(t) : Math.sin(t), 0]; }
        throw new Error('not complex arithmetic');
    };
    try { const v = sum(); return i === s.length && v.every(Number.isFinite) ? v : null; } catch { return null; }
}
const nearC = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 1e-6 * Math.max(1, Math.hypot(...p), Math.hypot(...q));
const bothSigns = (t) => (/\\pm/.test(t) ? [t.replace(/\\pm/g, '+').replace(/^\+|([({])\+/g, '$1'), t.replace(/\\pm/g, '-')] : [t]);
/** Judges a question about complex numbers: a value from its expression, or roots put back in the equation. */
function complexProblems(clue, ans, no) {
    const sp = spans(clue), verdict = (ok, why) => ({ bad: ok ? [] : [why], judged: true });
    const eqn = splitEq(sp[0] ?? '');
    if (/^Solve \$/.test(clue) && eqn && /z/.test(sp[0]) && !/overline/.test(sp[0])) {
        const shown = /as a product/.test(clue) ? [] : ans.flatMap(a => bothSigns(a.replace(/^z\s*=/, ''))), rs = shown.map(a => complexValue(a));
        if (!rs.length || rs.some(r => !r)) return no;
        const at = (r) => [complexValue(eqn[0], r), complexValue(eqn[1], r)];
        if (rs.some(r => at(r).some(v => !v))) return no;
        return verdict(rs.every(r => nearC(...at(r))), 'complex root');
    }
    if (/^Factorise/.test(clue)) { const t = [0.3, 0.7], a = complexValue(sp[0], t), b = complexValue(ans[0], t); return a && b ? verdict(nearC(a, b), 'complex factors') : no; }
    if (/^Find the two square roots/.test(clue)) { const r = complexValue(bothSigns(ans[0])[0]), v = complexValue(sp[0]); return r && v ? verdict(nearC(C.mul(r, r), v), 'square root') : no; }
    if (/^(?:Simplify|Expand|Write \$|Use de Moivre|Find \$|Find the exact value of \$)/.test(clue) && !/exact value of \$\\|in terms of/.test(clue) && !eqn) {
        const a = complexValue(sp[0]), b = complexValue(ans[0]); return a && b ? verdict(nearC(a, b), 'complex value') : no;
    }
    return no;
}

const POINTS = [0.37, 0.83, 1.29, 1.71, 2.43, -0.61, -1.37, 3.19];
const env = (x, k = 0) => Object.fromEntries([...'abcdfghijklmnopqrstuvwxyzABCDFGHIKLMNPQRSTUVWXYZ', ...GREEK].map((c, j) => [c, x + (k ? 0.173 * ((j * 7) % 11) * k : 0)]));
const near = (p, q, tol = 1e-6) => Math.abs(p - q) <= tol * Math.max(1, Math.abs(p), Math.abs(q));

/** True when two expressions agree wherever both have a value; null when that can't be judged. */
export function same(t1, t2) {
    const f = typeof t1 === 'function' ? t1 : compile(t1), g = typeof t2 === 'function' ? t2 : compile(t2);
    if (!f || !g) return null;
    const rooted = /\^\{[^{}]*\\frac|\\sqrt|\\ln|\\log/.test(`${t1}${t2}`);
    let n = 0;
    for (const k of [0, 1, 0.6]) for (const x of POINTS) {
        const p = f(env(x, k)), q = g(env(x, k));
        if (!Number.isFinite(p) || !Number.isFinite(q)) continue;
        if (!near(p, q)) { if (x < 0 && rooted) continue; return false; }   // x^{2/3} and roots: for positive letters only
        n++;
    }
    return n ? true : null;
}
/** Cuts a statement at its inequality signs: ['-3', '<', 'x', '<=', '2']. */
const cutSigns = (t) => t.replace(/\\left|\\right/g, '').split(/(<|>|\\leq?(?![a-z])|\\geq?(?![a-z]))/).map(p => p.replace(/^\\l.*/, '<=').replace(/^\\g.*/, '>=').trim());
const HOLDS = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
/** A chain of inequalities as a test of one letter, or null. */
export function condition(t) {
    const parts = cutSigns(t); if (parts.length < 3) return null;
    const fs = parts.map((p, i) => (i % 2 ? HOLDS[p] : compile(p)));
    return fs.some(f => !f) ? null : (e) => { for (let i = 1; i < fs.length; i += 2) if (!fs[i](fs[i - 1](e), fs[i + 1](e))) return false; return true; };
}
/** The derivative of a compiled expression in one letter, by differences. */
export const slope = (f, v = 'x') => (e) => { const h = 1e-4, at = (d) => f({ ...e, [v]: e[v] + d }); return (8 * (at(h) - at(-h)) - (at(2 * h) - at(-2 * h))) / (12 * h); };
/** True when two functions agree to the accuracy of differences. */
export function sameSlope(f, g) {
    let n = 0;
    for (const x of POINTS) { const p = f(env(x)), q = g(env(x)); if (!Number.isFinite(p) || !Number.isFinite(q)) continue; if (!near(p, q, 1e-5)) { if (Math.abs(p) > 50) continue; return false; } n++; }
    return n ? true : null;
}
/** A definite integral by Simpson's rule. */
export function integral(f, a, b, v = 'x', n = 2000) {
    let t = 0; const w = (b - a) / n;
    for (let j = 0; j <= n; j++) t += f({ ...env(0), [v]: a + j * w }) * (j === 0 || j === n ? 1 : j % 2 ? 4 : 2);
    return t * w / 3;
}

const spans = (t) => [...String(t).matchAll(/(?<!\\)\$((?:\\.|[^$\\])*)\$/g)].map(m => m[1].trim());
const INT = /^\\int(?:_(\{(?:[^{}]|\{[^{}]*\})*\}|\w)\^(\{(?:[^{}]|\{[^{}]*\})*\}|\w|\([^()]*\)))?\s*(.*?)\s*(?:\\,)?\s*(d(?:[a-z]|\\theta))$/;
const limit = (t) => compile(t.replace(/^\{|\}$/g, ''))?.({});
const splitEq = (t) => { let d = 0; for (let i = 0; i < t.length; i++) { if ('{('.includes(t[i])) d++; if ('})'.includes(t[i])) d--; if (!d && t[i] === '=') return [t.slice(0, i), t.slice(i + 1)]; } return null; };

/**
 * What is wrong with an answer, for the clues whose answer can be worked out from their own words:
 * simplify and its relations, differentiate, integrate, evaluate and solve. [] when it is right or can't be judged;
 * `judged` says which.
 */
export function answerProblems(q) {
    const clue = q.clue.replace(/\{\{\w+:([^}]*)\}\}/g, '$1').trim(), first = spans(clue)[0], ans = spans(q.answerDisplay);
    if (!first || !ans.length || /^\([A-D]\)/.test(q.answerDisplay)) return { bad: [], judged: false };
    const hence = /(?:Hence|Use it to) find (\$\\int.*\$)\.$/.exec(clue);   // the answer is to the second part
    if (hence && !/^Find \$\\int/.test(clue)) return answerProblems({ ...q, clue: `Find ${hence[1]}.` });
    const no = { bad: [], judged: false };
    if (/(?<![a-zA-Z\\])[iz](?![a-zA-Z])/.test(spans(clue).map(t => t.replace(/\\[a-zA-Z]+(?:\{[a-zA-Z]+\})?/g, ' ')).join(' ')) && !/utilde/.test(clue)) return complexProblems(clue, ans, no);
    const verdict = (ok, why) => (ok === null ? no : { bad: ok ? [] : [why], judged: true });
    const I = INT.exec(first);
    if (I && !/estimate/.test(clue) && /^(?:Find|Evaluate|Calculate|Work out|Integrate|Use)/.test(clue)) {
        const f = compile(I[3].replace(/\\,$/, '')), v = I[4] === 'd\\theta' ? 'theta' : I[4][1];
        if (!f) return no;
        if (I[1]) { const a = compile(ans[0]), lo = limit(I[1]), hi = limit(I[2]); return a && Number.isFinite(lo) && Number.isFinite(hi) ? verdict(near(integral(f, lo, hi, v), a({}), /decimal|signific/.test(clue) ? 6e-3 : 1e-5), 'integral') : no; }
        const F = compile(ans[0].replace(/\+ [Cc]$/, '')); return F ? verdict(sameSlope(slope(F, v), f), 'primitive') : no;
    }
    const d = /^(?:Differentiate|Find the derivative of|Find \$f'\(x\)\$ if|Find \$\\frac\{dy\}\{dx\}\$ if)/.exec(clue);
    if (d) {
        const t = (/^Find \$/.test(clue) ? spans(clue)[1] : first), rhs = splitEq(t)?.[1] ?? t, f = compile(rhs), g = compile(splitEq(ans[0])?.[1] ?? ans[0]), v = /^(?:[a-zA-Z]|f\((\w)\))\s*=/.test(t) && /t/.test(rhs) && !/x/.test(rhs) ? 't' : 'x';
        return f && g ? verdict(sameSlope(slope(f, v), g), 'derivative') : no;
    }
    const de = /^\\frac\{dy\}\{dx\}\s*=(.*)$/.exec(first) ?? /solve \$\\frac\{dy\}\{dx\}\s*=([^$]*)\$/.exec(clue);
    if (de) {   // the answer's own gradient is the right-hand side, and it passes through the given point
        const f = compile(de[1]), y = compile(splitEq(ans[0])?.[1] ?? ''), [Y, X] = (/given that \$y = ([^$]*)\$ when \$x = ([^$]*)\$/.exec(clue) ?? []).slice(1).map(t => compile(t)?.({}));
        if (!/^Solve|to solve/.test(clue) || !f || !y) return no;
        const along = sameSlope(slope(y), (e) => f({ ...e, y: y(e) }));
        return verdict(along && (Y === undefined || near(y({ x: X }), Y)), 'differential equation');
    }
    if (/^Solve/.test(clue) && splitEq(first) && !/[<>]|\\[lg]e/.test(first) && !/^Solve[^$]*\$[^$]*\$ and/.test(clue)) {
        const [l, r] = splitEq(first), f = compile(l), g = compile(r);
        const roots = ans.flatMap(a => a.split(/,|\\text\{ or \}/)).map(a => splitEq(a)?.[1] ?? a).map(compile);
        if (!f || !g || roots.some(t => !t)) return no;
        const v = /\\theta/.test(first) ? 'theta' : (/[a-zA-Z]/.exec(first.replace(/\\[a-zA-Z]+/g, ' ').replace(/e(?=\^)/g, '')) || ['x'])[0];
        const deg = /\^\\circ|°/.test(q.answerDisplay + clue) ? Math.PI / 180 : 1, tol = /decimal|signific|nearest/.test(clue) ? 2e-2 : 1e-6;
        if (deg !== 1) return no;
        return verdict(roots.every(t => { const e = { ...env(0), [v]: t({}) }; return near(f(e), g(e), tol); }), 'solution');
    }
    if (/^Solve|^For what values|^State the domain|^Find the domain/.test(clue) && condition(ans[0]) && !/relation|range|for \$0/.test(clue)) {
        const v = (/[a-zA-Z]/.exec(ans[0].replace(/\\[a-zA-Z]+/g, '')) || [])[0], any = ans.map(condition);
        let want = /^Solve/.test(clue) ? condition(first) : null;
        const f = /domain/.test(clue) && compile(splitEq(first)?.[1] ?? '');
        if (f) want = (e) => Number.isFinite(f(e));
        if (!want || any.some(c => !c) || !v) return no;
        for (let x = -30.013; x < 30; x += 0.057) { const e = { ...env(0.5), [v]: x }; if (want(e) !== any.some(c => c(e))) return { bad: [`inequality at ${x.toFixed(2)}`], judged: true }; }
        return { bad: [], judged: true };
    }
    if (/^(?:Simplify|Expand|Factorise|Rationalise|Evaluate|Find the (?:exact )?value of \$|Write \$|Express \$|Convert)/.test(clue) && !splitEq(first) && !/ when \$|acute|Use it/.test(clue)) return verdict(same(first, splitEq(ans[0])?.[1] ?? ans[0]), 'value');
    return no;
}

const lettered = (t) => /[a-zA-Z]/.test(t.replace(/\\(?:theta|alpha|beta)/g, 'x').replace(/\\[a-zA-Z]+/g, '').replace(/e(?![a-zA-Z])/g, ''));
/** Steps of a chain "A = B = C" that are not equal: every side after the first must be the same expression as the next. */
export function chainProblems(worked) {
    const bad = [];
    for (const m of spans(worked.replace(/(\d)\\,(?=\d)/g, '$1'))) {
        const sides = []; let rest = m, cut;
        while ((cut = splitEq(rest))) { sides.push(cut[0]); rest = cut[1]; }
        sides.push(rest);
        for (let i = 1; i < sides.length - 1; i++) if (lettered(sides[i]) === lettered(sides[i + 1]) && same(sides[i], sides[i + 1]) === false) bad.push(`${sides[i].trim()} = ${sides[i + 1].trim()}`);
    }
    return bad;
}
