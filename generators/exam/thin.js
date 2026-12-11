// =============================================================
// generators/exam/thin.js — exclusive Stage 5 options for four outcomes that
// had too few question forms:
//   Linear Relationships        graph-gradient-intercept   (MA5-LIN-C-02)
//   Trigonometry                elevation-depression       (MA5-TRG-C-02)
//   Algebraic Indices           alg-negative-evaluate      (MA5-IND-P-01)
//   Variation & Rates of Change rate-graphs                (MA5-RAT-P-02)
// Every variant chooses its answer first and builds the clue from it, so answers
// are exact (or rounded as the clue states). Each fn retries internally, so an
// exclusive option always produces a question at Easy, Medium and Hard.
// =============================================================

import { ri, rc, mcq, fixedHU } from '../genUtils.js';
import { _linearHelpers } from './linear.js';

const { fracTex, fracPlain, lineTex, linePlain } = _linearHelpers;
const RAD = Math.PI / 180;
const tanD = (deg) => Math.tan(deg * RAD);
// true when x sits so close to a half-unit that rounding is ambiguous
const onTie = (x) => Math.abs(x - Math.floor(x) - 0.5) < 0.02;
const attempt = (make, tries = 60) => {
    for (let i = 0; i < tries; i++) { const q = make(i); if (q) return q; }
    return null;
};
const nonZero = (rng, lo, hi) => { let v; do { v = ri(rng, lo, hi); } while (v === 0); return v; };
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
// Lead-in phrases: the line and grid clues carry no numbers, so these keep the wording varied
// (identical clue strings are dropped from a worksheet).
const PREFIXES = ['', 'Use the grid. ', 'Study the diagram. ', 'Refer to the graph. '];

// ── Linear Relationships / graph-gradient-intercept ─────────────────────────────
const LINE_WIN = { xMin: -6, xMax: 6, yMin: -8, yMax: 8 };
// Easy: gradients whose rise and run both read cleanly off the grid
const EASY_SLOPES = [[1, 1], [2, 1], [3, 1], [-1, 1], [-2, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2]];
// Medium: fractional and negative gradients (reduced fractions, or whole numbers)
const MED_SLOPES = [[1, 2], [-1, 2], [3, 2], [-3, 2], [1, 3], [-1, 3], [2, 3], [-2, 3],
    [1, 4], [-1, 4], [3, 4], [-3, 4], [-2, 1], [-3, 1]];
const HARD_SLOPES = [-3, -2, -1, 1, 2, 3];
const eqStr = (m, c) => `y = ${m === 1 ? '' : m === -1 ? '-' : m}x${c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`}`;

// Easy: read the gradient (rise over run) and the y-intercept straight off the grid.
function linEasy(rng) {
    const [n, d] = rc(rng, EASY_SLOPES);
    const c = nonZero(rng, -5, 5);
    const mT = fracTex(n, d), mP = fracPlain(n, d);
    const clue = rc(rng, PREFIXES) + rc(rng, [
        'The straight line shown on the grid crosses the $y$-axis at $c$. Read the gradient $m$ and the $y$-intercept $c$ from the graph.',
        'Use the graph to find the gradient $m$ and the $y$-intercept $c$ of the line.',
        'Find the gradient (rise over run) and the $y$-intercept of the line drawn on the grid. Write them as $m$ and $c$.',
        'State the values of $m$ and $c$ for the straight line shown, using the graph.',
        'Read the gradient $m$ and the $y$-intercept $c$ of the line from the grid.',
        'The line on the grid has the equation $y = mx + c$. Use the graph to find $m$ and $c$.',
    ]);
    return {
        clue,
        answer: `m=${mP}, c=${c}`,
        answerDisplay: `$m = ${mT}$, $c = ${c}$`,
        worked: `From the $y$-intercept, across $${d}$ and ${n > 0 ? 'up' : 'down'} $${Math.abs(n)}$ gives $m = ${mT}$; the line crosses the $y$-axis at $c = ${c}$.`,
        diagram: { type: 'line-graph', essential: true, ...LINE_WIN, lines: [{ m: n / d, c }], points: [] },
    };
}

// Medium: write y = mx + c for a line through two plotted points (neither on the y-axis).
function linMedium(rng) {
    const [n, d] = rc(rng, MED_SLOPES);
    const c = nonZero(rng, -4, 4);
    // steps s1, s2 are whole numbers, so x = d·s and y = n·s + c are integers
    const s1 = rc(rng, [-2, -1, 1, 2]), s2 = s1 + rc(rng, [1, 2]);
    const x1 = d * s1, x2 = d * s2;
    if (x2 === 0 || Math.abs(x1) > 8 || Math.abs(x2) > 8) return null;
    const y1 = n * s1 + c, y2 = n * s2 + c;
    if (Math.abs(y1) > 10 || Math.abs(y2) > 10) return null;
    const mT = fracTex(n, d);
    const clue = rc(rng, PREFIXES) + rc(rng, [
        'The straight line on the number plane passes through the two plotted points. Find its equation in the form $y = mx + c$.',
        'Write the equation of the line drawn on the number plane in the form $y = mx + c$.',
        'Use the two plotted points to write the equation of the line in the form $y = mx + c$. Give $m$ as a fraction where needed.',
        'Find the equation, in the form $y = mx + c$, of the line joining the two plotted points.',
        'A straight line is drawn through the two plotted points. State its equation in the form $y = mx + c$.',
        'Determine the gradient $m$ and the $y$-intercept $c$ of the line through the plotted points, and write the equation as $y = mx + c$.',
    ]);
    return {
        clue,
        answer: linePlain(n, d, c),
        answerDisplay: `$${lineTex(n, d, c)}$`,
        worked: `$m = ${y2 - y1 === n && x2 - x1 === d ? '' : `\\frac{${y2 - y1}}{${x2 - x1}} = `}${mT}$; substituting $(${x1}, ${y1})$ gives $c = ${y1} - (${mT})(${x1}) = ${c}$, so $${lineTex(n, d, c)}$`,
        diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, essential: true },
    };
}

// Hard (compare): two unlabelled-point lines A and B; which is steeper (larger |m|)?
function linHardSteeper(rng) {
    const m1 = rc(rng, HARD_SLOPES), m2 = rc(rng, HARD_SLOPES);
    if (Math.abs(m1) === Math.abs(m2)) return null;
    const c1 = ri(rng, -4, 4), c2 = ri(rng, -4, 4);
    const ans = Math.abs(m1) > Math.abs(m2) ? 'A' : 'B';
    const big = ans === 'A' ? m1 : m2, small = ans === 'A' ? m2 : m1;
    const clue = rc(rng, PREFIXES) + rc(rng, [
        'Lines $A$ and $B$ are drawn on the same grid. Which line is steeper?',
        'The grid shows two straight lines, $A$ and $B$. Which of them is steeper?',
        'Compare the two lines $A$ and $B$ drawn on the grid. Which is the steeper line?',
        'Look at lines $A$ and $B$ on the grid. Which line has the steeper slope?',
        'Which of the lines $A$ and $B$ is steeper?',
        'Two lines, $A$ and $B$, are plotted on the same axes. Which line rises or falls more steeply?',
    ]);
    return {
        clue,
        answer: ans,
        answerDisplay: `Line ${ans}`,
        worked: `Line A has gradient $${m1}$ and line B has gradient $${m2}$; $|${big}| > |${small}|$, so line ${ans} is steeper.`,
        diagram: {
            type: 'line-graph', essential: true, ...LINE_WIN,
            lines: [{ m: m1, c: c1, label: 'A' }, { m: m2, c: c2, label: 'B', color: 'm' }], points: [],
        },
    };
}

// Hard (cross): the point where lines A and B meet is a whole-number point.
function linHardCross(rng) {
    const m1 = rc(rng, HARD_SLOPES), m2 = rc(rng, HARD_SLOPES);
    if (m1 === m2) return null;
    const x0 = ri(rng, -3, 3), y0 = ri(rng, -4, 4);
    const c1 = y0 - m1 * x0, c2 = y0 - m2 * x0;
    if (Math.abs(c1) > 8 || Math.abs(c2) > 8) return null;
    const clue = rc(rng, PREFIXES) + rc(rng, [
        'Lines $A$ and $B$ are drawn on the grid. Give the coordinates of the point where they cross.',
        'The two straight lines $A$ and $B$ intersect. Find the coordinates of the point of intersection from the graph.',
        'Use the graph to find where line $A$ meets line $B$. Write your answer as a point $(x, y)$.',
        'Lines $A$ and $B$ are plotted. State the coordinates of the point where they meet.',
        'Read from the grid the point at which the lines $A$ and $B$ cross.',
        'Find the point of intersection of lines $A$ and $B$ shown on the number plane.',
    ]);
    return {
        clue,
        answer: `(${x0}, ${y0})`,
        answerDisplay: `$(${x0}, ${y0})$`,
        worked: `Set $${eqStr(m1, c1).slice(4)} = ${eqStr(m2, c2).slice(4)}$ to get $x = ${x0}$, so $y = ${y0}$; the lines cross at $(${x0}, ${y0})$.`,
        diagram: {
            type: 'line-graph', essential: true, ...LINE_WIN,
            lines: [{ m: m1, c: c1, label: 'A' }, { m: m2, c: c2, label: 'B', color: 'm' }], points: [],
        },
    };
}

// ── Trigonometry / elevation-depression ─────────────────────────────────────────
// Easy: height from an angle of elevation and a horizontal distance (tan).
function trigEasyHeight(rng) {
    const d = ri(rng, 12, 90), th = ri(rng, 15, 70);
    const h = d * tanD(th);
    if (onTie(h)) return null;
    const hi = Math.round(h);
    const clue = rc(rng, [
        `From a point $${d}$ m from the base of a flagpole, the angle of elevation to the top is $${th}$°. Find the height of the flagpole, to the nearest metre.`,
        `The angle of elevation of the top of a tower, from a point on level ground $${d}$ m from its base, is $${th}$°. Find the height of the tower, to the nearest metre.`,
        `A surveyor stands $${d}$ m from the foot of a cliff and measures the angle of elevation to its top as $${th}$°. Calculate the height of the cliff, correct to the nearest metre.`,
        `The angle of elevation to the top of a lighthouse, from a point $${d}$ m out from its base, is $${th}$°. How tall is the lighthouse? Give your answer to the nearest metre.`,
        `A billboard stands on level ground. From a point $${d}$ m away, the angle of elevation to its top is $${th}$°. Find the height of the billboard, to the nearest metre.`,
        `Find the height of a building, to the nearest metre, given that the angle of elevation of its top from a point $${d}$ m from its base is $${th}$°.`,
        `A flagpole stands on level ground. From a point $${d}$ m from its base, the angle of elevation of its top is $${th}$°. Find its height, to the nearest metre.`,
        `From $${d}$ m from the foot of a wall, the angle of elevation of the top of the wall is $${th}$°. Find the height of the wall, to the nearest metre.`,
        `A student measures the angle of elevation to the top of a tree as $${th}$° from a point $${d}$ m from its trunk. Calculate the height of the tree, correct to the nearest metre.`,
        `Find the height of a hill, to the nearest metre, if the angle of elevation of its summit from a point $${d}$ m away on level ground is $${th}$°.`,
        `At a point $${d}$ m from the bottom of a statue, the angle of elevation to the top is $${th}$°. How tall is the statue? Give your answer to the nearest metre.`,
        `The angle of elevation of the top of a column is $${th}$° from a point on the ground $${d}$ m from its base. Work out the height of the column, to the nearest metre.`,
    ]);
    return {
        clue,
        answer: String(hi),
        answerDisplay: `${hi} m`,
        worked: `$h = ${d}\\tan ${th}° \\approx ${fixedHU(h, 2)}$, so $h \\approx ${hi}$ m`,
        diagram: { type: 'scene', kind: 'elevation', unit: 'm', height: hi, dist: d, angle: th, missing: 'height' },
    };
}

// Medium (sin): a kite at height H on a taut string of length L; the angle of elevation from
// the holding point (ground level) to the nearest degree. sin θ = H / L.
function trigMedKite(rng) {
    const L = ri(rng, 20, 120), H = ri(rng, 5, L - 5);
    const th = Math.asin(H / L) / RAD;
    if (onTie(th) || th < 8) return null;
    const ans = Math.round(th);
    const clue = rc(rng, PREFIXES) + rc(rng, [
        `A kite is flying $${H}$ m above the ground on a string $${L}$ m long, held taut at ground level. Find the angle of elevation of the kite from the holding point, to the nearest degree.`,
        `A string $${L}$ m long holds a kite $${H}$ m above the ground. The string is held at ground level. What is the angle of elevation of the kite from the holding point? Give your answer to the nearest degree.`,
        `The string of a kite is $${L}$ m long and the kite is $${H}$ m above the ground. Calculate the angle the string makes with the ground, to the nearest degree.`,
    ]);
    return {
        clue,
        answer: `${ans}°`,
        answerDisplay: `${ans}°`,
        worked: `$\\sin\\theta = \\frac{${H}}{${L}}$, so $\\theta \\approx ${fixedHU(th, 2)}°$, which is ${ans}° to the nearest degree`,
        diagram: { type: 'right-triangle-trig', opp: H, adj: null, hyp: L, angle: null, missing: 'angle' },
    };
}

// Medium (tan): the angle of depression from the top of a lookout to a boat, nearest degree.
function trigMedDepression(rng) {
    const h = ri(rng, 10, 90), d = ri(rng, 10, 120);
    const th = Math.atan(h / d) / RAD;
    if (onTie(th) || th < 8 || th > 82) return null;
    const ans = Math.round(th);
    const clue = rc(rng, PREFIXES) + rc(rng, [
        `From the top of a $${h}$ m lookout, the angle of depression to a boat is measured. The boat is $${d}$ m from the base of the lookout, on level ground. Find the angle of depression, to the nearest degree.`,
        `A boat is $${d}$ m from the foot of a $${h}$ m cliff. Find the angle of depression from the top of the cliff to the boat, correct to the nearest degree.`,
    ]);
    return {
        clue,
        answer: `${ans}°`,
        answerDisplay: `${ans}°`,
        worked: `$\\tan\\theta = \\frac{${h}}{${d}}$, so $\\theta \\approx ${fixedHU(th, 2)}°$, which is ${ans}° to the nearest degree`,
        diagram: { type: 'scene', kind: 'depression', unit: 'm', height: h, dist: d, angle: ans, missing: 'angle' },
    };
}

// Hard (two steps): the observer's eyes are e m above the ground, so the height adds e.
function trigHardEye(rng) {
    const e = rc(rng, [1.5, 1.6, 1.7]), d = ri(rng, 10, 80), th = ri(rng, 15, 65);
    const rise = d * tanD(th), h = e + rise;
    if (onTie(h * 10)) return null;
    const hv = fixedHU(h, 1);
    const clue = rc(rng, [
        `A surveyor's eyes are $${e}$ m above the ground. She stands $${d}$ m from the base of a building and measures the angle of elevation of its top, from eye level, as $${th}$°. Find the height of the building, to 1 decimal place.`,
        `The eyes of an observer are $${e}$ m above level ground. The observer is $${d}$ m from a building and the angle of elevation to the top is $${th}$°. Calculate the height of the building (to 1 d.p.).`,
        `From eye level, $${e}$ m above the ground, the angle of elevation of the top of a tower is $${th}$° when measured from a point $${d}$ m away. Find the height of the tower, correct to 1 decimal place.`,
        `Eye level is $${e}$ m above the ground. From $${d}$ m away, the angle of elevation of a building's top is $${th}$°. Find the height of the building, to 1 d.p.`,
        `A person whose eyes are $${e}$ m above the ground stands $${d}$ m from a building. The angle of elevation of its top is $${th}$°. Calculate the height of the building (to 1 d.p.).`,
        `An observer, eyes $${e}$ m above level ground, looks at a tower $${d}$ m away. The angle of elevation to the top is $${th}$°. Give the height of the tower to 1 decimal place.`,
    ]);
    return {
        clue,
        answer: hv,
        answerDisplay: `${hv} m`,
        worked: `$h = ${e} + ${d}\\tan ${th}° \\approx ${e} + ${fixedHU(rise, 2)} = ${hv}$ m`,
        diagram: null,
    };
}

// Hard (two steps, reverse): the distance from the observer, from the building height and the
// eye height: d = (H − e) / tan θ.
function trigHardDistance(rng) {
    const e = rc(rng, [1.5, 1.6]), H = ri(rng, 20, 90), th = ri(rng, 20, 65);
    const dd = (H - e) / tanD(th);
    if (onTie(dd)) return null;
    const di = Math.round(dd);
    const clue = rc(rng, [
        `The top of a $${H}$ m building is seen at an angle of elevation of $${th}$° from eye level. The observer's eyes are $${e}$ m above the ground. How far is the observer from the building, to the nearest metre?`,
        `An observer whose eyes are $${e}$ m above the ground sights the top of a $${H}$ m building at an angle of elevation of $${th}$°. Find the horizontal distance from the observer to the building, to the nearest metre.`,
        `A $${H}$ m tower is viewed from eye level, $${e}$ m above the ground, at an angle of elevation of $${th}$°. Calculate how far the observer stands from the tower, correct to the nearest metre.`,
        `A $${H}$ m building is seen at an angle of elevation of $${th}$° from eye level, $${e}$ m above the ground. Find the observer's horizontal distance from the building, to the nearest metre.`,
        `The observer's eyes are $${e}$ m above the ground. A $${H}$ m tower has an angle of elevation of $${th}$° from eye level. How far away is the observer, to the nearest metre?`,
        `Eyes $${e}$ m above the ground. A $${H}$ m tower is viewed at an angle of elevation of $${th}$°. Calculate the horizontal distance to the tower, correct to the nearest metre.`,
    ]);
    return {
        clue,
        answer: String(di),
        answerDisplay: `${di} m`,
        worked: `$d = \\frac{${H} - ${e}}{\\tan ${th}°} \\approx ${fixedHU(dd, 2)}$, so $d \\approx ${di}$ m`,
        diagram: null,
    };
}

// ── Algebraic Indices / alg-negative-evaluate ───────────────────────────────────
const VARS = ['a', 'b', 'x', 'y', 'm', 'p'];
const vp = (v, e) => (e === 1 ? v : `${v}^{${e}}`);
const vpPlain = (v, e) => (e === 1 ? v : `${v}^${e}`);
const pickTwo = (rng) => { const a = rc(rng, VARS); let b; do { b = rc(rng, VARS); } while (b === a); return [a, b]; };
// Build a result with positive indices: coefficient num/den, then [variable, exponent] terms.
// Negative exponents go to the denominator. Plain form "a^6/(4b^4)" (parsed by the tests), TeX too.
function buildAnswer(cn, cd, terms) {
    const numF = [], denF = [], numT = [], denT = [];
    if (cn !== 1) { numF.push(String(cn)); numT.push(String(cn)); }
    if (cd !== 1) { denF.push(String(cd)); denT.push(String(cd)); }
    for (const [v, E] of terms) {
        if (E > 0) { numF.push(vpPlain(v, E)); numT.push(vp(v, E)); }
        else if (E < 0) { denF.push(vpPlain(v, -E)); denT.push(vp(v, -E)); }
    }
    const num = numF.join('') || '1', numTex = numT.join('') || '1';
    if (!denF.length) return { plain: num, tex: numTex };
    return { plain: `${num}/(${denF.join('')})`, tex: `\\dfrac{${numTex}}{${denT.join('')}}` };
}

// Easy: a bracketed base with a negative index, e.g. (2x)^{-3} = 1/(8x^3), (x/3)^{-2} = 9/x^2.
function negEasy(rng) {
    const v = rc(rng, VARS), c = ri(rng, 2, 5), k = rc(rng, [1, 2, 3]);
    const ck = c ** k;
    const fraction = rng() < 0.5;
    const tex = fraction ? `\\left(\\dfrac{${v}}{${c}}\\right)^{-${k}}` : `(${c}${v})^{-${k}}`;
    const ans = fraction ? buildAnswer(ck, 1, [[v, -k]]) : buildAnswer(1, ck, [[v, -k]]);
    const clue = rc(rng, [
        `Write $${tex}$ with positive indices.`,
        `Express $${tex}$ using a positive index.`,
        `Rewrite $${tex}$ as a fraction with positive indices.`,
        `Simplify $${tex}$, giving your answer with positive indices.`,
        `Write $${tex}$ with positive indices only.`,
        `Use index laws to write $${tex}$ with positive indices.`,
    ]);
    const worked = fraction
        ? `$\\left(\\dfrac{${v}}{${c}}\\right)^{-${k}} = \\left(\\dfrac{${c}}{${v}}\\right)^{${k}} = ${ans.tex}$`
        : `$(${c}${v})^{-${k}} = \\dfrac{1}{${k > 1 ? `(${c}${v})^{${k}}` : `${c}${v}`}} = ${ans.tex}$`;
    return { clue, answer: ans.plain, answerDisplay: `$${ans.tex}$`, worked };
}

// Medium: a power of a product with negative indices inside, e.g. (2a^{-3}b^{2})^{-2} = a^6/(4b^4).
function negMediumPower(rng) {
    const [v, w] = pickTwo(rng);
    const c = rc(rng, [2, 3]);
    const p = nonZero(rng, -4, 4), q = nonZero(rng, -4, 4);
    if (p > 0 && q > 0) return null;
    const k = rc(rng, [-3, -2, 2, 3]);
    const cn = k > 0 ? c ** k : 1, cd = k < 0 ? c ** -k : 1;
    const ans = buildAnswer(cn, cd, [[v, p * k], [w, q * k]]);
    const tex = `(${c}${vp(v, p)}${vp(w, q)})^{${k}}`;
    const clue = rc(rng, [
        `Simplify $${tex}$, giving your answer with positive indices.`,
        `Write $${tex}$ as a single fraction with positive indices.`,
        `Express $${tex}$ in simplest form, using positive indices only.`,
        `Use index laws to simplify $${tex}$. Write the answer with positive indices.`,
    ]);
    return {
        clue,
        answer: ans.plain,
        answerDisplay: `$${ans.tex}$`,
        worked: `Raise each factor to the power $${k}$: $${c}^{${k}} = ${k < 0 ? `\\frac{1}{${cd}}` : cn}$, $${v}^{${p * k}}$ and $${w}^{${q * k}}$, giving $${ans.tex}$`,
    };
}

// Medium: a quotient of two monomials with negative indices, e.g. (3x^{-2}y)/(y^{-4}x) = 3y^5/x^3.
function negMediumQuotient(rng) {
    const [v, w] = pickTwo(rng);
    const c = rc(rng, [2, 3, 4, 6]);
    const p1 = nonZero(rng, -4, 4), q1 = nonZero(rng, -4, 4), p2 = nonZero(rng, -4, 4), q2 = nonZero(rng, -4, 4);
    if (![p1, q1, p2, q2].some(e => e < 0)) return null;
    const Ev = p1 - p2, Ew = q1 - q2;
    if (Ev === 0 && Ew === 0) return null;
    const tex = `\\dfrac{${c}${vp(v, p1)}${vp(w, q1)}}{${vp(w, q2)}${vp(v, p2)}}`;
    const ans = buildAnswer(c, 1, [[v, Ev], [w, Ew]]);
    const clue = rc(rng, [
        `Simplify $${tex}$, giving your answer with positive indices.`,
        `Write $${tex}$ in simplest form. Use positive indices only.`,
        `Express $${tex}$ as a single fraction with positive indices.`,
        `Find $${tex}$, writing the result with positive indices.`,
    ]);
    return {
        clue,
        answer: ans.plain,
        answerDisplay: `$${ans.tex}$`,
        worked: `Subtract the indices in the denominator from those in the numerator: $${v}^{${p1} - ${p2 < 0 ? `(${p2})` : p2}} = ${v}^{${Ev}}$ and $${w}^{${q1} - ${q2 < 0 ? `(${q2})` : q2}} = ${w}^{${Ew}}$, so $${ans.tex}$`,
    };
}

// Rational value of c·b1^p·b2^q (b1, b2 non-zero integers) as [num, den] with den > 0, reduced.
function ratValue(c, b1, p, b2, q) {
    const pw = (b, e) => (e >= 0 ? [b ** e, 1] : [1, b ** -e]);
    const [n1, d1] = pw(b1, p), [n2, d2] = pw(b2, q);
    let num = c * n1 * n2, den = d1 * d2;
    if (den < 0) { num = -num; den = -den; }
    const g = gcd(num, den);
    return [num / g, den / g];
}
const ratTex = ([n, d]) => (d === 1 ? String(n) : n < 0 ? `-\\dfrac{${-n}}{${d}}` : `\\dfrac{${n}}{${d}}`);
const ratPlain = ([n, d]) => (d === 1 ? String(n) : `${n}/${d}`);

// Hard (evaluate): substitute given values into a term with negative indices.
function negHardEvaluate(rng) {
    const [v, w] = pickTwo(rng);
    const c = rc(rng, [1, 2, 3, 4, 6]);
    const p = nonZero(rng, -3, 3), q = nonZero(rng, -3, 3);
    if (p > 0 && q > 0) return null;
    const xv = rc(rng, [2, 3, 4, -2, -3]), yv = rc(rng, [2, 3, -2, -3, -4]);
    const r = ratValue(c, xv, p, yv, q);
    const expr = `${c === 1 ? '' : c}${vp(v, p)}${vp(w, q)}`;
    const clue = rc(rng, [
        `Evaluate $${expr}$ when $${v} = ${xv}$ and $${w} = ${yv}$. Give your answer in simplest form.`,
        `Find the value of $${expr}$ given that $${v} = ${xv}$ and $${w} = ${yv}$.`,
        `If $${v} = ${xv}$ and $${w} = ${yv}$, evaluate $${expr}$, giving your answer as a fraction in simplest form if necessary.`,
        `Calculate $${expr}$ for $${v} = ${xv}$ and $${w} = ${yv}$.`,
        `Substitute $${v} = ${xv}$ and $${w} = ${yv}$ into $${expr}$ and simplify.`,
        `Work out the value of $${expr}$ when $${v} = ${xv}$ and $${w} = ${yv}$. Leave your answer as a fraction if it is not a whole number.`,
    ]);
    return {
        clue,
        answer: ratPlain(r),
        answerDisplay: `$${ratTex(r)}$`,
        worked: `$${c === 1 ? '' : c}(${xv})^{${p}}(${yv})^{${q}} = ${ratTex(r)}$`,
    };
}

// Hard (multiple choice): which expression is the simplified form with positive indices?
// The three distractors are the usual slips (sign of an index, subtracting indices, adding the
// coefficients, wrong sign on the other index); each must differ in value from the answer.
function negHardMC(rng) {
    const [v, w] = pickTwo(rng);
    const c1 = rc(rng, [2, 3, 4]), c2 = rc(rng, [2, 3, 6]);
    const p1 = nonZero(rng, -4, 4), p2 = nonZero(rng, -4, 4), q = nonZero(rng, -4, 4);
    const Ev = p1 + p2, Ew = q;
    if (Ev === 0 && Ew === 0) return null;
    const coef = c1 * c2;
    const correct = buildAnswer(coef, 1, [[v, Ev], [w, Ew]]);
    const slips = [
        buildAnswer(coef, 1, [[v, -Ev], [w, Ew]]),
        buildAnswer(coef, 1, [[v, p1 - p2], [w, Ew]]),
        buildAnswer(c1 + c2, 1, [[v, Ev], [w, Ew]]),
        buildAnswer(coef, 1, [[v, Ev], [w, -Ew]]),
    ];
    // value of an answer string at v = 2, w = 3 (plain form), to keep distractors distinct
    const at = (plain) => {
        const [top, bot] = plain.includes('/') ? plain.split('/') : [plain, '1'];
        const val = (s) => [...s.replace(/[()]/g, '').matchAll(/(\d+)|([a-z])(?:\^(\d+))?/g)]
            .reduce((acc, m) => acc * (m[1] ? Number(m[1]) : (m[2] === v ? 2 : 3) ** Number(m[3] || 1)), 1);
        return val(top) / val(bot);
    };
    const cv = at(correct.plain);
    const wrong = slips.filter(s => Math.abs(at(s.plain) - cv) > 1e-9);
    const uniq = [...new Map(wrong.map(s => [s.plain, s])).values()];
    if (uniq.length < 3) return null;
    const three = [];
    const order = uniq.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (const s of order) { if (three.length < 3 && !three.some(t => t.plain === s.plain)) three.push(s); }
    if (three.length < 3) return null;
    const expr = `${c1}${vp(v, p1)} \\times ${c2}${vp(w, q)} \\times ${vp(v, p2)}`;
    const q2 = mcq(rng, `Which expression is equal to $${expr}$ when all indices are written positive?`,
        [`$${correct.tex}$`, ...three.map(s => `$${s.tex}$`)]);
    return {
        ...q2,
        worked: `Multiply the numbers to get $${coef}$; the powers of $${v}$ add to $${Ev}$ and those of $${w}$ to $${Ew}$, so $${correct.tex}$`,
    };
}

// ── Variation & Rates of Change / rate-graphs ───────────────────────────────────
// Easy: a distance–time graph with a stop; read the stationary interval or the fastest one.
function ratesEasyJourney(rng) {
    const t1 = rc(rng, [1, 2]), t2 = t1 + rc(rng, [1, 2]), t3 = t2 + rc(rng, [1, 2]);
    if (t3 >= 6) return null;
    const s1 = rc(rng, [20, 30, 40]), s3 = rc(rng, [10, 20, 30, 40, 50, 60]), s4 = rc(rng, [10, 20, 30, 40, 50]);
    const d1 = s1 * t1, d3 = d1 + s3 * (t3 - t2), d4 = d3 + s4 * (6 - t3);
    if (d4 > 120) return null;
    const speeds = [s1, s3, s4], top = Math.max(...speeds);
    if (speeds.filter(s => s === top).length !== 1) return null;
    const legs = [[0, t1], [t2, t3], [t3, 6]];
    const [fa, fb] = legs[speeds.indexOf(top)];
    const pts = [[0, 0], [t1, d1], [t2, d1], [t3, d3], [6, d4]];
    const pick = rng() < 0.5 ? 'stop' : 'fast';
    const pair = pick === 'stop' ? [t1, t2] : [fa, fb];
    const clue = pick === 'stop'
        ? rc(rng, [
            'The distance–time graph shows a cyclist\'s ride. Between which two times was the cyclist stationary?',
            'Use the distance–time graph to find the time interval during which the cyclist stopped.',
            'For which interval of time was the cyclist not moving? Give the start and end times.',
            'Between which two times is the graph horizontal?',
            'During which time interval did the cyclist stop?',
            'Read the distance–time graph and state the two times between which the cyclist was stationary.',
        ])
        : rc(rng, [
            'Between which two times was the cyclist travelling fastest?',
            'Use the distance–time graph to find the time interval during which the cyclist was moving at the greatest speed.',
            'On the distance–time graph, between which two times is the steepest section?',
            'During which time interval was the cyclist going fastest?',
            'Read the distance–time graph and state the two times between which the speed was greatest.',
            'Between which two times did the cyclist reach the highest speed?',
        ]);
    const worked = pick === 'stop'
        ? `The graph is horizontal from $${t1}$ h to $${t2}$ h (distance stays at ${d1} km), so the cyclist was stationary from ${t1} h to ${t2} h.`
        : `Speeds: ${s1}, ${s3} and ${s4} km/h (stopped sections are 0); the steepest section is from ${fa} h to ${fb} h at ${top} km/h.`;
    return {
        clue,
        answer: `${pair[0]} h to ${pair[1]} h`,
        answerDisplay: `$${pair[0]}$ h to $${pair[1]}$ h`,
        worked,
        diagram: { type: 'distance-time', essential: true, xMax: 6, yMax: 120, pts },
    };
}

// Medium: average rate of change (L/min) over an interval of a volume table, to 1 d.p.
function ratesMediumTank(rng) {
    const rates = [0, 1, 2, 3].map(() => rc(rng, [2, 3, 4, 5, 6, 8]));
    if (new Set(rates).size < 2) return null;
    const rows = [[0, 0]];
    let V = 0;
    rates.forEach((r, k) => { V += 4 * r; rows.push([4 * (k + 1), V]); });
    const span = rc(rng, [1, 2]), k0 = ri(rng, 0, 3 - span + 1);
    const ta = rows[k0][0], tb = rows[k0 + span][0];
    const Va = rows[k0][1], Vb = rows[k0 + span][1];
    const rate = (Vb - Va) / (tb - ta);
    const ans = fixedHU(rate, 1);
    const clue = rc(rng, [
        `The table shows the volume of water, $V$ litres, in a tank after $t$ minutes. Find the average rate at which the volume increased from $t = ${ta}$ to $t = ${tb}$, in L/min (to 1 d.p.).`,
        `A tank is filling. Using the table, calculate the average rate of increase of the volume, in litres per minute, between $t = ${ta}$ min and $t = ${tb}$ min. Give your answer to 1 decimal place.`,
        `The volume of water in a tank, $V$ L, after $t$ minutes is given in the table. Find the rate of change of volume from $t = ${ta}$ to $t = ${tb}$ (L/min, to 1 d.p.).`,
        `Find the average rate of filling, in L/min, of the tank shown in the table between $${ta}$ and $${tb}$ minutes. Give one decimal place.`,
        `The table gives the water volume at various times. Calculate the gradient of the volume–time relationship between $t = ${ta}$ and $t = ${tb}$, in L/min (1 d.p.).`,
        `How fast was the tank filling, on average, from minute ${ta} to minute ${tb}? Give the rate in L/min to 1 decimal place, using the table.`,
    ]);
    return {
        clue,
        answer: ans,
        answerDisplay: `${ans} L/min`,
        worked: `Rate $= \\frac{${Vb} - ${Va}}{${tb} - ${ta}} = \\frac{${Vb - Va}}{${tb - ta}} = ${ans}$ L/min`,
        diagram: { type: 'table', essential: true, head: ['Time (min)', 'Volume (L)'], rows },
    };
}

// Hard (multiple choice): the depth of water in a container filled at a constant rate.
// Narrow at the top gives a steepening graph; wide at the top gives a flattening graph.
const DEPTH_TEXT = {
    straight: 'The depth rises at a steady rate, so the graph is a straight line.',
    steep: 'The depth rises slowly at first and then faster, so the graph gets steeper.',
    flat: 'The depth rises quickly at first and then more slowly, so the graph gets flatter.',
    none: 'The depth does not change, so the graph is horizontal.',
};
function ratesHardContainer(rng) {
    const shape = rc(rng, ['straight', 'steep', 'flat']);
    const r = rc(rng, [2, 3, 4, 5, 6]);
    const w = ri(rng, 8, 20), w2 = ri(rng, 4, w - 3);
    const shapeText = {
        straight: `The container has the same width, $${w}$ cm, at the top and at the bottom.`,
        steep: `The container is $${w}$ cm wide at the bottom and $${w2}$ cm wide at the top.`,
        flat: `The container is $${w2}$ cm wide at the bottom and $${w}$ cm wide at the top.`,
    }[shape];
    const stem = rc(rng, [
        `Water is poured into an empty container at a constant rate of $${r}$ L/min. `,
        `A tap fills an empty container at a steady $${r}$ L/min. `,
        `Water flows into an empty container at $${r}$ litres per minute. `,
    ]);
    const cat = ['straight', 'steep', 'flat', 'none'];
    const order = [shape, ...cat.filter(c => c !== shape && c !== 'none').slice(0, 2), 'none'];
    const q = mcq(rng, `${stem}${shapeText} Which description matches the graph of the depth of water against time?`,
        order.map(k => DEPTH_TEXT[k]));
    const why = {
        straight: 'Equal widths mean the depth rises at a constant rate, so the graph is a straight line.',
        steep: 'The container narrows towards the top, so each extra litre raises the depth more: the graph gets steeper.',
        flat: 'The container widens towards the top, so each extra litre raises the depth less: the graph gets flatter.',
    }[shape];
    return { ...q, worked: why };
}

// Hard (instantaneous): the gradient of a tangent given two of its points.
function ratesHardTangent(rng) {
    const a = ri(rng, 3, 6), m = rc(rng, [1, 2, 3, 4, 5, 6]);
    const y0 = ri(rng, 2 * m + 2, 30);
    const y1 = y0 - 2 * m, y2 = y0 + m;
    const clue = rc(rng, [
        `A distance–time curve shows distance $d$ m against time $t$ s. The tangent to the curve at $t = ${a}$ passes through $(${a - 2}, ${y1})$ and $(${a + 1}, ${y2})$. Find the instantaneous speed at $t = ${a}$, in m/s.`,
        `The graph of distance (m) against time (s) has a tangent at $t = ${a}$. The tangent passes through the points $(${a - 2}, ${y1})$ and $(${a + 1}, ${y2})$. Find the instantaneous rate of change of distance at $t = ${a}$.`,
        `On a distance–time graph, the tangent drawn at $t = ${a}$ s goes through $(${a - 2}, ${y1})$ and $(${a + 1}, ${y2})$. Estimate the speed at $t = ${a}$ s, in m/s.`,
        `A tangent touches a distance–time curve at $t = ${a}$. Two points on the tangent are $(${a - 2}, ${y1})$ and $(${a + 1}, ${y2})$. What is the instantaneous speed at $t = ${a}$?`,
        `Find the gradient of the tangent to the distance–time curve at $t = ${a}$, given that it passes through $(${a - 2}, ${y1})$ and $(${a + 1}, ${y2})$. Give the units.`,
        `The tangent at $t = ${a}$ on a distance–time graph contains the points $(${a - 2}, ${y1})$ and $(${a + 1}, ${y2})$. Calculate the instantaneous speed (m/s).`,
    ]);
    return {
        clue,
        answer: String(m),
        answerDisplay: `${m} m/s`,
        worked: `Gradient of the tangent $= \\frac{${y2} - ${y1}}{${a + 1} - ${a - 2}} = \\frac{${3 * m}}{3} = ${m}$ m/s`,
        diagram: null,
    };
}

// ── EXAM_OPS ────────────────────────────────────────────────────────────────────
export const EXAM_OPS = {
    'Linear Relationships': {
        'graph-gradient-intercept': {
            fn(rng, diff) {
                if (diff === 'Easy') return attempt(() => linEasy(rng));
                if (diff === 'Medium') return attempt(() => linMedium(rng));
                return attempt(() => (rng() < 0.5 ? linHardSteeper(rng) : linHardCross(rng)));
            },
            exclusive: true,
        },
    },
    'Trigonometry': {
        'elevation-depression': {
            fn(rng, diff) {
                if (diff === 'Easy') return attempt(() => trigEasyHeight(rng));
                if (diff === 'Medium') return attempt(() => (rng() < 0.5 ? trigMedKite(rng) : trigMedDepression(rng)));
                return attempt(() => (rng() < 0.5 ? trigHardEye(rng) : trigHardDistance(rng)));
            },
            exclusive: true,
        },
    },
    'Algebraic Indices': {
        'alg-negative-evaluate': {
            fn(rng, diff) {
                if (diff === 'Easy') return attempt(() => negEasy(rng));
                if (diff === 'Medium') return attempt(() => (rng() < 0.5 ? negMediumPower(rng) : negMediumQuotient(rng)));
                return attempt(() => (rng() < 0.5 ? negHardEvaluate(rng) : negHardMC(rng)));
            },
            exclusive: true,
        },
    },
    'Variation & Rates of Change': {
        'rate-graphs': {
            fn(rng, diff) {
                if (diff === 'Easy') return attempt(() => ratesEasyJourney(rng));
                if (diff === 'Medium') return attempt(() => ratesMediumTank(rng));
                return attempt(() => (rng() < 0.5 ? ratesHardContainer(rng) : ratesHardTangent(rng)));
            },
            exclusive: true,
        },
    },
};
