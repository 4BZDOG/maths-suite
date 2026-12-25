// generators/exam/expressions.js — exam-style variants (see ./index.js for the contract):
// expanding, factorising and algebraic fractions (Algebra), modelled on the
// Year 9 Path question styles in y9-path-styles.md, sections 3A to 3C. Every
// template picks its answer first and builds the clue from it, so the numbers are
// always exact. Path content (monic / non-monic factorising, grouping, algebraic
// fractions with pronumeral denominators, x + 1/x identities) is attached only to
// Path ops; the expansion and numerical-denominator fraction styles are Core.
import { ri, rc, gcd, lcm, par, mcq, fixedHU } from '../genUtils.js';
import { EXAM_EXPAND_VERBS as EXPAND_VERBS, timesBr } from '../shared/algebra.js';

const sg = (k) => (k < 0 ? '-' : '+');            // sign that joins a term to what precedes it
const ab = Math.abs;
const nz = (rng, lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? -1 : 1);   // signed, non-zero
const FACTORISE_VERBS = ['Factorise:', 'Factorise fully:', 'Factorise completely:'];
const AF_VERBS = ['Simplify:', 'Simplify fully:', 'Simplify fully by factorising:', 'Simplify, factorising where possible:'];

// Polynomial in x as LaTeX from [[coef, power]] terms, highest power first (power 2, 1 or 0).
function xPoly(terms) {
    let out = '';
    for (const [c, pw] of terms) {
        if (c === 0) continue;
        const m = ab(c);
        const body = pw === 0 ? `${m}` : `${m === 1 ? '' : m}x${pw === 2 ? '^2' : ''}`;
        out = out === '' ? (c < 0 ? '-' : '') + body : out + (c < 0 ? ' - ' : ' + ') + body;
    }
    return out === '' ? '0' : out;
}
// Plain-text form of a LaTeX polynomial, as stored in the answer key: 2x²+7x-15.
const plainPoly = (tex) => tex.replace(/\^2/g, '²').replace(/ /g, '');
// "x + 3", "x - 2", or just "x" when k = 0.
const xLin = (k) => (k === 0 ? 'x' : `x ${sg(k)} ${ab(k)}`);
// Unsigned coefficient text for a term: 1 → "B", 2 → "2B".
const coefVar = (c, v) => (ab(c) === 1 ? v : `${ab(c)}${v}`);
// Signed multiple of m: 1 → "m", -1 → "-m", -3 → "-3m".
const mTerm = (c) => (c === 1 ? 'm' : c === -1 ? '-m' : `${c}m`);
// Up to n distinct items chosen at random (fewer if the pool is smaller).
function pickN(rng, arr, n) {
    const pool = arr.slice(), out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    return out;
}

// ---- 3A  Expanding binomials ----------------------------------------------------

// S1 (Easy, direct): (px + k1)(x + k2) with p = 2 or 3, e.g. (2x - 3)(x + 5) = 2x² + 7x - 15.
function _expandDirect(rng) {
    const p = rc(rng, [2, 3]);
    for (let t = 0; t < 50; t++) {
        const k1 = nz(rng, 1, 9), k2 = nz(rng, 1, 9);
        const mid = p * k2 + k1;
        if (mid === 0) continue;                  // the x-terms must not cancel
        const ans = xPoly([[p, 2], [mid, 1], [k1 * k2, 0]]);
        return { clue: `${rc(rng, EXPAND_VERBS)}\n$(${p}x ${sg(k1)} ${ab(k1)})(x ${sg(k2)} ${ab(k2)})$`,
            answer: plainPoly(ans), answerDisplay: `$${ans}$`,
            worked: `Multiply out: $${p}x^2 ${sg(p * k2)} ${ab(p * k2)}x ${sg(k1)} ${ab(k1)}x ${sg(k1 * k2)} ${ab(k1 * k2)} = ${ans}$` };
    }
    return null;
}

// S3 (Easy, multiple choice): the expansion of (x ± a)², with the usual misconceptions as wrong options.
function _expandSquareMC(rng) {
    const a = ri(rng, 2, 6), s = rc(rng, [-1, 1]);
    const m = 2 * s * a, c = a * a;
    const correct = xPoly([[1, 2], [m, 1], [c, 0]]);
    const wrong = [
        xPoly([[1, 2], [-c, 0]]),              // difference of squares
        xPoly([[1, 2], [c, 0]]),               // middle term missing
        xPoly([[1, 2], [m / 2, 1], [c, 0]]),   // middle term halved
        xPoly([[1, 2], [-m, 1], [c, 0]]),      // middle term sign flipped
    ];
    const options = [`$${correct}$`, ...pickN(rng, wrong, 3).map(w => `$${w}$`)];
    const q = mcq(rng, `Which is the expansion of $(x ${sg(s)} ${a})^2$?`, options);
    return { ...q, worked: `$(x ${sg(s)} ${a})(x ${sg(s)} ${a}) = x^2 ${sg(s)} ${a}x ${sg(s)} ${a}x + ${c} = ${correct}$` };
}

// S2 (Medium, reverse): (x + a)(x - c) = x² + m x + b; find the hidden a and b.
function _expandReverse(rng) {
    const c = ri(rng, 2, 9);
    let a;
    do { a = nz(rng, 1, 9); } while (a === c);   // a = c would make the x-term vanish
    const mid = a - c, b = -a * c;
    return { clue: `Find $a$ and $b$ if\n$(x + a)(x - ${c}) = x^2 ${sg(mid)} ${ab(mid) === 1 ? '' : ab(mid)}x + b$`,
        answer: `a = ${a}, b = ${b}`, answerDisplay: `$a = ${a}$ and $b = ${b}$`,
        worked: `Expanding gives $x^2 + (a - ${c})x - ${c}a$, so $a - ${c} = ${mid}$ gives $a = ${a}$, and $b = -${c} \\times ${par(a)} = ${b}$` };
}

// Easy is one product of two brackets. The squared binomial (a perfect square, with a middle
// term to get right) is a Medium step, so it moves up with the reverse form.
function _genExpandCore(rng, diff) {
    if (diff === 'Easy') return _expandDirect(rng);
    if (diff === 'Medium') return rng() < 0.5 ? _expandReverse(rng) : _expandSquareMC(rng);
    return null;
}

// S4 (Hard, Path): x + 1/x = k, so x² + 1/x² = k² - 2 and x³ + 1/x³ = k³ - 3k.
function _reciprocalPowerSum(rng, diff) {
    if (diff !== 'Hard') return null;
    const k = ri(rng, 2, 9), cube = rng() < 0.5;
    const pw = cube ? 3 : 2;
    const ans = cube ? k ** 3 - 3 * k : k * k - 2;
    return { clue: `Given that $x + \\frac{1}{x} = ${k}$, find the value of $x^${pw} + \\frac{1}{x^${pw}}$.`,
        answer: String(ans), answerDisplay: `$${ans}$`,
        worked: cube
            ? `$\\left(x + \\frac{1}{x}\\right)^3 = x^3 + 3x + \\frac{3}{x} + \\frac{1}{x^3}$, so $x^3 + \\frac{1}{x^3} = ${k}^3 - 3 \\times ${k} = ${ans}$`
            : `$\\left(x + \\frac{1}{x}\\right)^2 = x^2 + 2 + \\frac{1}{x^2}$, so $x^2 + \\frac{1}{x^2} = ${k}^2 - 2 = ${ans}$` };
}

// ---- 3B  Factorising quadratics and grouping -----------------------------------

// Monic reverse (Path, Medium): (x - p)(x + m) = x² + k x + C; find the missing k and m.
function _genFactoriseMonicReverse(rng, diff) {
    if (diff !== 'Medium') return null;
    for (let t = 0; t < 50; t++) {
        const p = nz(rng, 1, 6), m = nz(rng, 1, 8);
        const k = m - p, C = -p * m;
        if (k === 0 || m === p) continue;          // no x-term or no ambiguity
        return { clue: `Find $k$ and $m$ if\n$(x ${sg(-p)} ${ab(p)})(x + m) = x^2 + kx ${sg(C)} ${ab(C)}$`,
            answer: `k = ${k}, m = ${m}`, answerDisplay: `$k = ${k}$ and $m = ${m}$`,
            worked: `Comparing constant terms, $${C} = ${mTerm(-p)}$, so $m = ${m}$; comparing $x$ terms, $k = ${m} ${sg(-p)} ${ab(p)} = ${k}$` };
    }
    return null;
}

// Non-monic (Path), three styles. Medium: c(x - p)(x + p), a common factor then a difference of squares.
function _nonmonicDiffSquares(rng) {
    const c = rc(rng, [2, 3, 4, 5]), p = ri(rng, 2, 9);
    return { clue: `${rc(rng, FACTORISE_VERBS)}\n$${c}x^2 - ${c * p * p}$`,
        answer: `${c}(x-${p})(x+${p})`, answerDisplay: `$${c}(x - ${p})(x + ${p})$`,
        worked: `Take out the common factor $${c}$: $${c}x^2 - ${c * p * p} = ${c}(x^2 - ${p * p}) = ${c}(x - ${p})(x + ${p})$` };
}

// Hard reverse: px² + kx + C = (px - r)(x + m); find k and m, given the first factor.
function _nonmonicReverse(rng) {
    for (let t = 0; t < 50; t++) {
        const p = rc(rng, [2, 3]), r = ri(rng, 1, 6), m = nz(rng, 1, 6);
        const k = p * m - r, C = -r * m;
        if (k === 0 || gcd(p, r) > 1) continue;       // (3x - 6) is not a factorised bracket
        return { clue: `Find $k$ and $m$ if\n$${p}x^2 + kx ${sg(C)} ${ab(C)} = (${p}x - ${r})(x + m)$`,
            answer: `k = ${k}, m = ${m}`, answerDisplay: `$k = ${k}$ and $m = ${m}$`,
            worked: `Comparing constant terms, $${C} = ${mTerm(-r)}$, so $m = ${m}$; comparing $x$ terms, $k = ${p} \\times ${par(m)} - ${r} = ${k}$` };
    }
    return null;
}

// Hard, multi-step (Path): the area is factorised to find the other side, then the perimeter.
function _nonmonicRectangle(rng) {
    for (let t = 0; t < 50; t++) {
        const p = rc(rng, [2, 3, 4]), q = rc(rng, [1, 2, 3]);   // other side px - r, given side qx + s
        const r = ri(rng, 1, 6), s = ri(rng, 1, 7);
        const mid = p * s - q * r;
        if (mid === 0) continue;
        const area = xPoly([[p * q, 2], [mid, 1], [-r * s, 0]]);
        const perim = xPoly([[2 * (p + q), 1], [2 * (s - r), 0]]);
        const given = `${q === 1 ? '' : q}x ${sg(s)} ${ab(s)}`, other = `${p === 1 ? '' : p}x ${sg(-r)} ${r}`;
        return { clue: `The area of a rectangle is $${area}$ cm². One side is $(${given})$ cm. Find the perimeter of the rectangle in simplest form.`,
            answer: plainPoly(perim), answerDisplay: `$${perim}$ cm`,
            worked: `Divide the area by $(${given})$ to get the other side, $(${other})$, so the perimeter is $2(${given} + ${other}) = ${perim}$` };
    }
    return null;
}

function _genNonmonic(rng, diff) {
    if (diff === 'Medium') return _nonmonicDiffSquares(rng);
    if (diff === 'Hard') return rng() < 0.5 ? _nonmonicReverse(rng) : _nonmonicRectangle(rng);
    return null;
}

// Grouping (Path, Medium, multiple choice): ab + na + mb + mn = (a + m)(b + n); the wrong options
// are the usual sign and pairing mistakes. Options are de-duplicated by their values.
function _genGroupingMC(rng, diff) {
    if (diff !== 'Medium') return null;
    for (let t = 0; t < 50; t++) {
        const m = nz(rng, 1, 6), n = nz(rng, 1, 6);
        const term = (c, v) => `${ab(c) === 1 ? '' : ab(c)}${v}`;
        const expr = `ab ${sg(n)} ${term(n, 'a')} ${sg(m)} ${term(m, 'b')} ${sg(m * n)} ${ab(m * n)}`;
        const val = (x, y) => (x + m) * (y + n);   // correct, as values for the de-duplication
        const sig = (f) => [1, 2, 3].map(x => [1, 2].map(y => f(x, y)).join(',')).join(';');
        const correct = `(a ${sg(m)} ${ab(m)})(b ${sg(n)} ${ab(n)})`;
        const candidates = [
            [`(a ${sg(-m)} ${ab(m)})(b ${sg(-n)} ${ab(n)})`, (x, y) => (x - m) * (y - n)],
            [`(a ${sg(m)} ${ab(m)})(b ${sg(-n)} ${ab(n)})`, (x, y) => (x + m) * (y - n)],
            [`a(b ${sg(n)} ${ab(n)}) ${sg(m)} ${ab(m) === 1 ? '' : ab(m)}(b ${sg(-n)} ${ab(n)})`, (x, y) => x * (y + n) + m * (y - n)],
            [`(a ${sg(n)} ${ab(n)})(b ${sg(m)} ${ab(m)})`, (x, y) => (x + n) * (y + m)],
        ];
        const seen = new Set([sig(val)]);
        const distinct = candidates.filter(([, f]) => {
            const s = sig(f);
            if (seen.has(s)) return false;
            seen.add(s);
            return true;
        });
        if (distinct.length < 3) continue;
        const picks = pickN(rng, distinct, 3).map(([tex]) => `$${tex}$`);
        const q = mcq(rng, `Which is the factorised form of $${expr}$?`, [`$${correct}$`, ...picks]);
        return { ...q, worked: `Group as $a(b ${sg(n)} ${ab(n)}) ${sg(m)} ${ab(m) === 1 ? '' : ab(m)}(b ${sg(n)} ${ab(n)})$, so the common bracket gives $${correct}$` };
    }
    return null;
}

// ---- 3C  Algebraic fractions ----------------------------------------------------

// Simplify (Path, Medium): (x² - c²)/(x² + (c + q)x + cq) = (x - c)/(x + q) by cancelling (x + c).
function _afSimplify(rng) {
    for (let t = 0; t < 50; t++) {
        const c = ri(rng, 1, 6), q = ri(rng, -6, 6);
        if (q === -c) continue;                   // would leave (x - c)/(x - c) style common factors
        const num = xPoly([[1, 2], [-c * c, 0]]);
        const den = xPoly([[1, 2], [c + q, 1], [c * q, 0]]);
        const dq = xLin(q);
        return { clue: `${rc(rng, AF_VERBS)}\n$\\dfrac{${num}}{${den}}$`,
            answer: `(x-${c})/(${dq.replace(/ /g, '')})`,
            answerDisplay: `$\\dfrac{${xLin(-c)}}{${dq}}$`,
            worked: `$\\dfrac{(x ${sg(-c)} ${c})(x ${sg(c)} ${c})}{(x ${sg(c)} ${c})(${dq})}$, cancel $(x ${sg(c)} ${c})$ to get $\\dfrac{${xLin(-c)}}{${dq}}$` };
    }
    return null;
}

// Reverse (Path, Hard): A/(x + al) + B/(x - be) = (Nx + M)/((x + al)(x - be)); find A and B.
function _afPartial(rng) {
    for (let t = 0; t < 50; t++) {
        const al = ri(rng, 1, 4), be = ri(rng, 1, 4);
        const A = nz(rng, 1, 5), B = nz(rng, 1, 5);
        const N = A + B;
        if (N === 0) continue;
        const M = B * al - A * be;                // numerator A(x - be) + B(x + al)
        const dens = `(x ${sg(al)} ${al})(x ${sg(-be)} ${be})`;
        const cB = coefVar(al, 'B'), cA = coefVar(be, 'A');
        return { clue: `Find $A$ and $B$ if\n$\\dfrac{A}{x ${sg(al)} ${al}} + \\dfrac{B}{x ${sg(-be)} ${be}} = \\dfrac{${xPoly([[N, 1], [M, 0]])}}{${dens}}$`,
            answer: `A = ${A}, B = ${B}`, answerDisplay: `$A = ${A}$ and $B = ${B}$`,
            worked: `Multiply through by $${dens}$: $A(x ${sg(-be)} ${be}) + B(x ${sg(al)} ${al}) = (A + B)x + (${cB} - ${cA})$, so $A + B = ${N}$ and $${cB} - ${cA} = ${M}$, giving $A = ${A}$ and $B = ${B}$` };
    }
    return null;
}

// Multi-step (Path, Hard): (x² - cx)/(x² - c²) × (x + c)/(kx) + j/k, which cancels to (1 + j)/k.
function _afMultiStep(rng) {
    const c = ri(rng, 2, 6), k = rc(rng, [3, 4, 5, 6, 7]), j = ri(rng, 1, k - 2);
    const total = 1 + j;
    const g = gcd(total, k);
    const n = total / g, d = k / g;
    const disp = d === 1 ? `${n}` : `\\frac{${n}}{${d}}`;
    return { clue: `Simplify fully:\n$\\dfrac{x^2 - ${c}x}{x^2 - ${c * c}} \\times \\dfrac{x ${sg(c)} ${c}}{${k}x} + \\dfrac{${j}}{${k}}$`,
        answer: `${n}/${d}`, answerDisplay: `$${disp}$`,
        worked: `$\\dfrac{x(x - ${c})}{(x - ${c})(x + ${c})} \\times \\dfrac{x + ${c}}{${k}x} = \\dfrac{1}{${k}}$, then $\\dfrac{1}{${k}} + \\dfrac{${j}}{${k}} = \\dfrac{${total}}{${k}}$${g !== 1 ? `, which simplifies to $${disp}$` : ''}` };
}

function _genAlgFractionsPath(rng, diff) {
    if (diff === 'Medium') return _afSimplify(rng);
    if (diff === 'Hard') return rng() < 0.5 ? _afPartial(rng) : _afMultiStep(rng);
    return null;
}

/** (mx + c)/d in lowest terms: 13 - x rather than -x + 13, and one minus sign in front rather than two on top. */
function oneFraction(m, c, d) {
    const g = gcd(gcd(ab(m), ab(c)), d), flip = m < 0 && c <= 0 ? -1 : 1, ends = [[flip * m / g, 1], [flip * c / g, 0]];
    const top = xPoly(flip * m < 0 ? ends.reverse() : ends);
    return `${flip < 0 ? '-' : ''}\\frac{${top}}{${d / g}}`;
}
// Core, multiple choice (Medium): (x + a)/p - (x + b)/q over the common denominator L, numerical denominators only.
function _genAlgFracCoreMC(rng, diff) {
    if (diff !== 'Medium') return null;
    for (let t = 0; t < 100; t++) {
        const p = rc(rng, [2, 3, 4, 6]), q = rc(rng, [2, 3, 4, 6]);
        if (p === q) continue;
        const a = nz(rng, 1, 6), b = nz(rng, 1, 6);
        const L = lcm(p, q), Lp = L / p, Lq = L / q;
        const al = Lp - Lq, be = Lp * a - Lq * b;
        if (be === 0 || gcd(gcd(ab(al), ab(be)), L) !== 1) continue;   // the correct option must be in lowest terms
        const X = (k) => `x ${sg(k)} ${ab(k)}`;
        const TB = (k, s) => timesBr(k, s);
        const correct = oneFraction(al, be, L);
        // the usual slips, each worked through to a single fraction so that the form does not give the answer away
        const candidates = [
            [Lp - Lq, Lp * a + Lq * b, L],      // the minus sign not carried through the second bracket
            [Lp - 1, Lp * a - b, L],            // second numerator not multiplied
            [Lp + Lq, Lp * a + Lq * b, L],      // added instead of subtracted
            [al, be, p * q],                    // denominators multiplied, numerators over the lowest one
        ].filter(([m, c, d]) => m && gcd(gcd(ab(m), ab(c)), d) < d).map(([m, c, d]) => [oneFraction(m, c, d), (x) => (m * x + c) / d]);
        const sig = (f) => [1, 2, 3].map(x => fixedHU(f(x), 9)).join(',');
        const seen = new Set([sig((x) => (al * x + be) / L)]);
        const distinct = candidates.filter(([, f]) => {
            const s = sig(f);
            if (seen.has(s)) return false;
            seen.add(s);
            return true;
        });
        if (distinct.length < 3) continue;
        const picks = pickN(rng, distinct, 3).map(([tex]) => `$${tex}$`);
        // The fraction stands on its own line under the verb, as in the other fraction clues.
        const stem = `${rc(rng, ['Write as a single fraction in simplest form:', 'Simplify fully:'])}\n$\\frac{${X(a)}}{${p}} - \\frac{${X(b)}}{${q}}$`;
        const q2 = mcq(rng, stem, [`$${correct}$`, ...picks]);
        return { ...q2, worked: `Common denominator $${L}$: $\\frac{${TB(Lp, X(a))} - ${TB(Lq, X(b))}}{${L}} = ${correct}$` };
    }
    return null;
}

export const EXAM_OPS = {
    'Algebra': {
        'expand':              { fn: _genExpandCore, exclusive: false },
        'special-products':    { fn: _reciprocalPowerSum, exclusive: false },
        'factorise':           { fn: _genFactoriseMonicReverse, exclusive: false },
        'factorise-nonmonic':  { fn: _genNonmonic, exclusive: false },
        'factorise-grouping':  { fn: _genGroupingMC, exclusive: false },
        'alg-fractions':       { fn: _genAlgFractionsPath, exclusive: false },
        'alg-fractions-core':  { fn: _genAlgFracCoreMC, exclusive: false },
    },
};
