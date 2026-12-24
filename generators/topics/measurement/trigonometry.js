// =============================================================
// generators/topics/measurement/trigonometry.js
// Trigonometry (Stage 5): ratios, unknown sides and angles, exact values,
// the unit circle and trigonometric graphs.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { fixedHU, gcd, lcm, rc, ri, round } from '../../genUtils.js';
import { _algTerm } from '../../shared/algebra.js';
import { _geoUnit } from '../../shared/measurement.js';
import { _nearTie } from '../../shared/number.js';
import { _surd } from '../../shared/surds.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Trigonometry (Stage 5 new topic) -----------------------
const TRIG_TRIPLES = [
    { a: 3, b: 4, c: 5 }, { a: 5, b: 12, c: 13 }, { a: 6, b: 8, c: 10 },
    { a: 8, b: 15, c: 17 }, { a: 9, b: 12, c: 15 }, { a: 7, b: 24, c: 25 },
    { a: 9, b: 40, c: 41 }, { a: 12, b: 35, c: 37 }, { a: 15, b: 20, c: 25 },
];

// ---- Exact trigonometric values -----------------------------------------
// Exact arithmetic over {1, √2, √3, √6} with rational coefficients, so
// expressions such as sin 45° × cos 30° + tan 60° simplify exactly.
const _qn = (n, d = 1) => { const g = gcd(Math.abs(n), Math.abs(d)) || 1; const sg = d < 0 ? -1 : 1; return [sg * n / g, Math.abs(d) / g]; };

const _qadd = (p, q) => _qn(p[0] * q[1] + q[0] * p[1], p[1] * q[1]);

const _qmul = (p, q) => _qn(p[0] * q[0], p[1] * q[1]);

const _EV_BASES = [1, 2, 3, 6];

function _ev(map) {
    const r = {};
    for (const k of _EV_BASES) r[k] = map[k] || [0, 1];
    return r;
}

const _evAdd = (u, v) => { const r = _ev({}); for (const k of _EV_BASES) r[k] = _qadd(u[k], v[k]); return r; };

const _evScale = (u, n) => { const r = _ev({}); for (const k of _EV_BASES) r[k] = _qmul(u[k], [n, 1]); return r; };

function _evMul(u, v) {
    const r = _ev({});
    for (const a of _EV_BASES) for (const b of _EV_BASES) {
        if (u[a][0] === 0 || v[b][0] === 0) continue;
        const { k, rad } = _surd(a * b);
        r[rad] = _qadd(r[rad], _qmul(_qmul(u[a], v[b]), [k, 1]));
    }
    return r;
}

// divide by a single-term value r√n:  1 / (r√n) = √n / (r·n)
function _evDiv(u, v) {
    const n = _EV_BASES.find(k => v[k][0] !== 0);
    const inv = _ev({ [n]: _qn(v[n][1], v[n][0] * n) });
    return _evMul(u, inv);
}

function _evFmt(u, tex) {
    const bases = _EV_BASES.filter(k => u[k][0] !== 0);
    if (!bases.length) return '0';
    let D = 1;
    for (const k of bases) D = lcm(D, u[k][1]);
    const rt = (k, n) => {
        const m = Math.abs(n);
        if (k === 1) return String(m);
        const r = tex ? `\\sqrt{${k}}` : `√${k}`;
        return m === 1 ? r : `${m}${r}`;
    };
    let num = '';
    bases.forEach((k, i) => {
        const n = u[k][0] * (D / u[k][1]);
        num += i === 0 ? `${n < 0 ? '-' : ''}${rt(k, n)}` : ` ${n < 0 ? '-' : '+'} ${rt(k, n)}`;
    });
    if (D === 1) return num;
    if (bases.length === 1) {
        const k = bases[0], n = u[k][0] * (D / u[k][1]);
        return tex ? `${n < 0 ? '-' : ''}\\frac{${rt(k, n)}}{${D}}` : `${n < 0 ? '-' : ''}${rt(k, n)}/${D}`;
    }
    return tex ? `\\frac{${num}}{${D}}` : `(${num})/${D}`.replace(/\s/g, '');
}

// sin / cos / tan of 30°, 45°, 60° (and their obtuse partners by reflection)
const _EX_ACUTE = {
    sin: { 30: _ev({ 1: [1, 2] }), 45: _ev({ 2: [1, 2] }), 60: _ev({ 3: [1, 2] }) },
    cos: { 30: _ev({ 3: [1, 2] }), 45: _ev({ 2: [1, 2] }), 60: _ev({ 1: [1, 2] }) },
    tan: { 30: _ev({ 3: [1, 3] }), 45: _ev({ 1: [1, 1] }), 60: _ev({ 3: [1, 1] }) },
};

function _exactTrig(f, ang) {
    if (ang <= 90) return _EX_ACUTE[f][ang];
    const base = _EX_ACUTE[f][180 - ang];
    return f === 'sin' ? base : _evScale(base, -1);
}

// How a recalled ratio is usually written when it is the *given* in an equation
const _EX_RATIO_TEX = {
    sin: { 30: '\\frac{1}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{\\sqrt{3}}{2}' },
    cos: { 30: '\\frac{\\sqrt{3}}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{1}{2}' },
    tan: { 30: '\\frac{1}{\\sqrt{3}}', 45: '1', 60: '\\sqrt{3}' },
};

// k·f(θ) = ±rhs forms for "rearrange first" equations
const _EX_REARR = {
    sin: { 30: ['2', '1'], 45: ['\\sqrt{2}', '1'], 60: ['2', '\\sqrt{3}'] },
    cos: { 30: ['2', '\\sqrt{3}'], 45: ['\\sqrt{2}', '1'], 60: ['2', '1'] },
    tan: { 30: ['\\sqrt{3}', '1'], 45: ['', '1'], 60: ['', '\\sqrt{3}'] },
};

// All solutions in [0°, 360°] of f θ = ±ratio with acute reference angle alpha
function _trigSolutions(f, neg, alpha) {
    const q = {
        sin: neg ? [180 + alpha, 360 - alpha] : [alpha, 180 - alpha],
        cos: neg ? [180 - alpha, 180 + alpha] : [alpha, 360 - alpha],
        tan: neg ? [180 - alpha, 360 - alpha] : [alpha, 180 + alpha],
    };
    return q[f].slice().sort((a, b) => a - b);
}

const _toRad = (d) => d * Math.PI / 180;

const _toDeg = (r) => r * 180 / Math.PI;

// ============================================================
// UNIT CIRCLE & TRIG GRAPHS (Stage 5 Path, MA5-TRG-P-02)
//   Easy   — coordinates on the unit circle, or the sign of a ratio in a quadrant
//   Medium — features of y = a sin x + c and y = a cos x + c for 0° ≤ x ≤ 360°
//   Hard   — the x-values where a sine or cosine graph meets a horizontal line
// ============================================================
function _trigQuadrant(th) { return th < 90 ? 1 : th < 180 ? 2 : th < 270 ? 3 : 4; }

function _genTrigGraphs(rng, diff) {
    return retry(() => _genTrigGraphsOnce(rng, diff), 100);
}

function _genTrigGraphsOnce(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // The point on the unit circle at 0°, 90°, 180°, 270°, 360° is (cos θ, sin θ)
            const th = rc(rng, [0, 90, 180, 270, 360]);
            const axis = rc(rng, ['x', 'y']);
            const rad = th * Math.PI / 180;
            const val = Math.round(axis === 'x' ? Math.cos(rad) : Math.sin(rad)) || 0;
            return {
                clue: rc(rng, [
                    `A point $P$ lies on the unit circle at angle $${th}$° measured anticlockwise from the positive $x$-axis. Find the $${axis}$-coordinate of $P$.`,
                    `The unit circle has centre $O$. Point $P$ is at $${th}$° anticlockwise from the positive $x$-axis. What is the $${axis}$-coordinate of $P$?`,
                ]),
                answer: String(val),
                answerDisplay: `$${val}$`,
                worked: `$P = (\\cos ${th}°, \\sin ${th}°)$, so the ${axis}-coordinate is ${val}.`,
            };
        }
        // Sign of a trig ratio from the quadrant (θ is never a multiple of 90°)
        const th = ri(rng, 91, 359);
        if (th % 90 === 0) return RETRY;
        const f = rc(rng, ['sin', 'cos', 'tan']);
        const rad = th * Math.PI / 180;
        const v = f === 'sin' ? Math.sin(rad) : f === 'cos' ? Math.cos(rad) : Math.tan(rad);
        const sgn = v > 0 ? 'positive' : 'negative';
        return {
            clue: rc(rng, [
                `State whether $\\${f} ${th}$° is positive or negative.`,
                `Is $\\${f} ${th}$° positive or negative?`,
            ]),
            answer: sgn,
            answerDisplay: sgn.charAt(0).toUpperCase() + sgn.slice(1),
            noWorking: true,
            worked: `${th}° lies in quadrant ${_trigQuadrant(th)}, where $\\${f}$ is ${sgn}.`,
        };
    }

    if (diff === 'Medium') {
        const f = rc(rng, ['sin', 'cos']);
        const a = ri(rng, 2, 6), c = ri(rng, -4, 4);
        const fn = `$y = ${a}\\${f} x${_algTerm(c)}$`;
        const ff = `$y = \\${f} x$`;
        const fam = rc(rng, ['max', 'min', 'xmax', 'xmin', 'xint', 'amp']);
        const dom = '$0° \\le x \\le 360°$';
        if (fam === 'max') {
            return {
                clue: rc(rng, [`Find the maximum value of ${fn} for ${dom}.`, `State the greatest value of ${fn} for ${dom}.`]),
                answer: String(a + c), answerDisplay: `${a + c}`,
                worked: `The largest value of $\\${f} x$ is $1$, so the largest $y$ is $${a} \\times 1${c ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : ''} = ${a + c}$.`,
            };
        }
        if (fam === 'min') {
            return {
                clue: rc(rng, [`Find the minimum value of ${fn} for ${dom}.`, `State the least value of ${fn} for ${dom}.`]),
                answer: String(c - a), answerDisplay: `${c - a}`,
                worked: `The smallest value of $\\${f} x$ is $-1$, so the smallest $y$ is $${a} \\times (-1)${c ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : ''} = ${c - a}$.`,
            };
        }
        if (fam === 'xmax' || fam === 'xmin') {
            const hi = fam === 'xmax';
            const ans = f === 'sin' ? (hi ? 90 : 270) : (hi ? 0 : 180);
            return {
                clue: rc(rng, [
                    `For ${dom}, find the smallest value of $x$ at which ${fn} reaches its ${hi ? 'maximum' : 'minimum'} value.`,
                    `On ${dom}, at what value of $x$ does ${fn} first reach its ${hi ? 'greatest' : 'least'} value?`,
                ]),
                answer: String(ans), answerDisplay: `$${ans}$°`,
                worked: `$\\${f} x$ is ${hi ? 'largest' : 'smallest'} at $x = ${ans}°$ in this range.`,
            };
        }
        if (fam === 'xint') {
            const n = f === 'sin' ? 3 : 2;
            return {
                clue: rc(rng, [
                    `How many $x$-intercepts does ${ff} have for ${dom}?`,
                    `Count the points where ${ff} crosses the $x$-axis for ${dom}.`,
                ]),
                answer: String(n), answerDisplay: `${n}`,
                worked: f === 'sin' ? `Sine is zero at $0°$, $180°$ and $360°$, so there are ${n} intercepts.` : `Cosine is zero at $90°$ and $270°$, so there are ${n} intercepts.`,
            };
        }
        return {
            clue: rc(rng, [`State the amplitude of ${fn}.`, `What is the amplitude of ${fn}?`]),
            answer: String(a), answerDisplay: `${a}`,
            worked: `The amplitude of $a\\${f} x + c$ is $|a| = ${a}$; the shift $c$ does not change it.`,
        };
    }

    // Hard: solve f(x) = k on the graph for 0° ≤ x ≤ 360° (two solutions)
    const f = rc(rng, ['sin', 'cos']);
    const neg = rng() < 0.5;
    let rhs, sols, alphaTxt;
    if (rng() < 0.4) {
        const alpha = rc(rng, [30, 45, 60]);
        sols = _trigSolutions(f, neg, alpha);
        rhs = `${neg ? '-' : ''}${_EX_RATIO_TEX[f][alpha]}`;
        alphaTxt = `${alpha}`;
    } else {
        const v = ri(rng, 10, 95) / 100;
        const alpha = _toDeg(f === 'sin' ? Math.asin(v) : Math.acos(v));
        if (Math.abs(alpha - Math.floor(alpha) - 0.5) < 0.05) return RETRY;
        sols = _trigSolutions(f, neg, alpha).map(x => Math.round(x));
        rhs = `${neg ? '-' : ''}${v}`;
        alphaTxt = `${round(alpha, 1)}`;
    }
    return {
        clue: rc(rng, [
            `The graph of $y = \\${f} x$ for $0° \\le x \\le 360°$ meets the line $y = ${rhs}$ at two points. Find the $x$-coordinate of each point, smaller first, to the nearest degree.`,
            `Solve $\\${f} x = ${rhs}$ for $0° \\le x \\le 360°$, giving both answers to the nearest degree.`,
        ]),
        answer: sols.join(','),
        answerDisplay: `$x = ${sols.join('°, ')}°$`,
        worked: `The reference angle is $${alphaTxt}°$. Using symmetry of the ${f} graph, $x = ${sols.join('°$ and $x = ')}°$.`,
    };
}

export function genTrigonometry(rng, diff, allowedOps) {
    return retry(() => genTrigonometryOnce(rng, diff, allowedOps), 100);
}

function genTrigonometryOnce(rng, diff, allowedOps) {
    const OPS = ['find-side', 'find-angle', 'applications', 'sine-rule', 'cosine-rule',
                 'area-rule', 'exact-values', 'trig-equations', 'trig-3d', 'obtuse-angles', 'bearings',
                 'trig-graphs'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    if (op === 'trig-graphs') return _genTrigGraphs(rng, diff);

    // ---- Sine rule (MA5-TRG-C-02) ----
    //   Easy   — two angles and a side: find a side
    //   Medium — two sides and a non-included angle (opposite the longer side): find an angle
    //   Hard   — the ambiguous case (two possible angles), or a side after finding the third angle
    if (op === 'sine-rule') {
        if (diff === 'Medium') {
            const A = ri(rng, 30, 100), a = ri(rng, 9, 20), b = ri(rng, 5, a - 2);
            const B = _toDeg(Math.asin(b * Math.sin(_toRad(A)) / a));   // b < a: B is acute and unique
            if (_nearTie(B, 1)) return RETRY;
            const B1 = round(B, 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Use the {{concept:sine rule}} to find $\\angle B$ (to 1 d.p.).`,
                `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Use the {{concept:sine rule}} to find $\\angle B$ (to 1 d.p.).`,
                `Using the sine rule, find $\\angle B$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°.`,
                `In triangle ABC, $\\angle A = ${A}$°, $a = ${a}$ cm and $b = ${b}$ cm. Use the {{concept:sine rule}} to find $\\angle B$ (to 1 d.p.).`,
                `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Apply the {{concept:sine rule}} and find $\\angle B$ (to 1 d.p.).`,
                `Two sides of a triangle are $a = ${a}$ cm and $b = ${b}$ cm, with $\\angle A = ${A}$°. Use the sine rule to find $\\angle B$ (to 1 d.p.).`,
            ]);
            return { clue: ph,
                answer: String(B1), answerDisplay: `${B1}°`,
                worked: `$\\sin B = \\frac{${b}\\sin ${A}°}{${a}} \\Rightarrow B = ${B1}°$`,
                diagram: { type: 'general-triangle', sides: { a, b }, angles: { A, B: '?' } } };
        }
        if (diff === 'Hard') {
            if (rng() < 0.6) {
                // ambiguous case: A acute, a < b, b·sin A < a
                for (let t = 0; t < 40; t++) {
                    const A = ri(rng, 25, 50), a = ri(rng, 7, 14), b = ri(rng, a + 1, a + 8);
                    const sinB = b * Math.sin(_toRad(A)) / a;
                    if (sinB >= 0.97) continue;
                    const B1 = _toDeg(Math.asin(sinB)), B2 = 180 - B1;
                    if (_nearTie(B1, 1) || A + B2 >= 180) continue;
                    const r1 = round(B1, 1), r2 = round(B2, 1);
                    const ph = rc(rng, [
                        `In triangle ABC, $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Find the {{constraint:two possible}} sizes of $\\angle B$ (to 1 d.p.).`,
                        `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. There are {{constraint:two possible}} sizes for $\\angle B$: find both (to 1 d.p.).`,
                        `Using the sine rule, find the {{constraint:two possible}} sizes of $\\angle B$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°.`,
                    ]);
                    return { clue: ph,
                        answer: `${r1},${r2}`, answerDisplay: `$\\angle B = ${r1}°$ or $\\angle B = ${r2}°$`,
                        worked: `$\\sin B = \\frac{${b}\\sin ${A}°}{${a}}$ gives $B = ${r1}°$ or $B = 180° - ${r1}° = ${r2}°$ (both fit, since $${A}° + ${r2}° < 180°$).`,
                        diagram: { type: 'general-triangle', sides: { a, b }, angles: { A, B: '?' } } };
                }
            }
            // two angles given: find the third, then use the sine rule
            const B = ri(rng, 30, 80), C = ri(rng, 30, 80), a = ri(rng, 6, 20);
            const A3 = 180 - B - C;
            if (A3 < 20) return RETRY;
            const b = round(a * Math.sin(_toRad(B)) / Math.sin(_toRad(A3)), 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $\\angle B = ${B}$° and $\\angle C = ${C}$°. Find side $b$ (to 1 d.p.).`,
                `Triangle ABC has $a = ${a}$ cm, $\\angle B = ${B}$° and $\\angle C = ${C}$°. Use the {{concept:sine rule}} to find side $b$ (to 1 d.p.).`,
                `Using the sine rule, find side $b$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $\\angle B = ${B}$° and $\\angle C = ${C}$°.`,
                `A triangle has $\\angle B = ${B}$°, $\\angle C = ${C}$° and side $a = ${a}$ cm opposite $\\angle A$. Find side $b$ (to 1 d.p.).`,
            ]);
            return { clue: ph,
                answer: String(b), answerDisplay: `${b} cm`,
                worked: `$\\angle A = 180° - ${B}° - ${C}° = ${A3}°$, so $b = \\frac{${a}\\sin ${B}°}{\\sin ${A3}°} = ${b}$ cm`,
                diagram: { type: 'general-triangle', sides: { a }, angles: { B, C }, missing: 'b' } };
        }
        const A = rc(rng, [30, 40, 45, 50, 60, 70]);
        const B = rc(rng, [35, 40, 50, 55, 65, 75].filter(x => x + A < 170));
        const a = ri(rng, 6, 20);
        const b = round(a * Math.sin(B * Math.PI / 180) / Math.sin(A * Math.PI / 180), 1);
        const ph = rc(rng, [
            `In a triangle, $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Use the {{concept:sine rule}} to find side $b$ (to 1 d.p.).`,
            `Triangle ABC has $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Using the {{concept:sine rule}}, find side $b$ (to 1 d.p.).`,
            `Using the sine rule, find side $b$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°.`,
            `A triangle has $\\angle A = ${A}$° and $\\angle B = ${B}$°, with side $a = ${a}$ cm opposite $\\angle A$. Find side $b$ (to 1 d.p.) by the {{concept:sine rule}}.`,
            `Triangle ABC has $\\angle A = ${A}$°, $\\angle B = ${B}$° and $a = ${a}$ cm. Use the {{concept:sine rule}} to find side $b$ (to 1 d.p.).`,
            `Two angles of a triangle are $\\angle A = ${A}$° and $\\angle B = ${B}$°. The side opposite $\\angle A$ is $a = ${a}$ cm. Using the sine rule, find side $b$ (to 1 d.p.).`,
            `Using the sine rule, find side $b$ (to 1 d.p.) when $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°.`,
        ]);
        return { clue: ph,
            answer: String(b), answerDisplay: `${b} cm`,
            worked: `$b = \\frac{${a}\\sin ${B}°}{\\sin ${A}°} = ${b}$ cm`,
            diagram: { type: 'general-triangle', sides: { a }, angles: { A, B }, missing: 'b' } };
    }

    // ---- Cosine rule ----
    //   Easy   — two sides and the included acute angle: find the third side
    //   Medium — the same with any included angle, or the largest angle from three sides
    //   Hard   — any named angle from three sides, or side then angle (cosine then sine rule)
    if (op === 'cosine-rule') {
        const sasSide = (Cs) => {
            const a = ri(rng, diff === 'Easy' ? 5 : 6, diff === 'Easy' ? 12 : 16);
            const b = ri(rng, diff === 'Easy' ? 5 : 6, diff === 'Easy' ? 12 : 16);
            const C = rc(rng, Cs);
            const c = round(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C * Math.PI / 180)), 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and the included angle $C = ${C}$°. Use the {{concept:cosine rule}} to find side $c$ (to 1 d.p.).`,
                `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $C = ${C}$°, where $C$ is the included angle. Use the {{concept:cosine rule}} to find side $c$ (to 1 d.p.).`,
                `Two sides of a triangle are $a = ${a}$ cm and $b = ${b}$ cm, enclosing an angle $C = ${C}$°. Use the {{concept:cosine rule}} to find side $c$ (to 1 d.p.).`,
                `Using the cosine rule, find side $c$ (to 1 d.p.) in a triangle with $a = ${a}$ cm, $b = ${b}$ cm and included angle $C = ${C}$°.`,
                `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle C = ${C}$° (the included angle). Use the cosine rule to find side $c$ (to 1 d.p.).`,
                `Sides $a = ${a}$ cm and $b = ${b}$ cm meet at an angle of $\\angle C = ${C}$°. Apply the cosine rule to find side $c$ (to 1 d.p.).`,
                `The included angle between sides $a = ${a}$ cm and $b = ${b}$ cm is $\\angle C = ${C}$°. Use the cosine rule: find side $c$ (to 1 d.p.).`,
            ]);
            return { clue: ph,
                answer: String(c), answerDisplay: `${c} cm`,
                worked: `$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${C}° \\Rightarrow c = ${c}$ cm`,
                diagram: { type: 'general-triangle', sides: { a, b }, angles: { C }, missing: 'c' } };
        };
        if (diff === 'Easy') return sasSide([35, 40, 50, 55, 60, 70, 75]);
        if (diff === 'Medium' && rng() < 0.6) return sasSide([40, 55, 70, 95, 110, 120, 125]);
        if (diff === 'Medium') {
            // find the largest angle from 3 sides (opposite the longest side)
            let x = ri(rng, 5, 9), y = ri(rng, 9, 12), z = ri(rng, 12, 16);
            if (x + y <= z) z = x + y - 1;
            const cosZ = (x * x + y * y - z * z) / (2 * x * y);
            const Z = round(Math.acos(cosZ) * 180 / Math.PI, 0);
            const ph = rc(rng, [
                `A triangle has sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Use the {{concept:cosine rule}} to find the {{constraint:largest}} angle (to the nearest degree).`,
                `A triangle has sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Calculate the {{constraint:largest}} angle, to the nearest degree.`,
                `A triangle has sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Using the cosine rule, find the size of its {{constraint:largest}} angle (to the nearest degree).`,
            ]);
            return { clue: ph,
                answer: String(Z), answerDisplay: `${Z}°`,
                worked: `$\\cos\\theta = \\frac{${x}^2 + ${y}^2 - ${z}^2}{2(${x})(${y})} \\Rightarrow \\theta = ${Z}°$` };
        }
        // Hard
        if (rng() < 0.6) {
            for (let t = 0; t < 40; t++) {
                const a = ri(rng, 5, 18), b = ri(rng, 5, 18), c = ri(rng, 5, 18);
                if (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1) continue;
                const want = rc(rng, ['A', 'B', 'C']);
                const [p, q, r] = want === 'A' ? [b, c, a] : want === 'B' ? [a, c, b] : [a, b, c];
                const cosX = (p * p + q * q - r * r) / (2 * p * q);
                if (Math.abs(cosX) > 0.95) continue;
                const X = _toDeg(Math.acos(cosX));
                if (_nearTie(X, 1)) continue;
                const X1 = round(X, 1);
                const cl3 = rc(rng, [
                    `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Use the {{concept:cosine rule}} to find $\\angle ${want}$ (to 1 d.p.).`,
                    `Using the cosine rule, find $\\angle ${want}$ (to 1 d.p.) in a triangle with $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm.`,
                ]);
                return { clue: cl3,
                    answer: String(X1), answerDisplay: `${X1}°`,
                    worked: `$\\cos ${want} = \\frac{${p}^2 + ${q}^2 - ${r}^2}{2(${p})(${q})} \\Rightarrow ${want} = ${X1}°$`,
                    diagram: { type: 'general-triangle', sides: { a, b, c }, angles: { [want]: '?' } } };
            }
        }
        // two steps: cosine rule for the third side, then the sine rule for the smaller angle
        for (let t = 0; t < 40; t++) {
            const a = ri(rng, 6, 16), b = ri(rng, 6, 16), C = rc(rng, [40, 55, 70, 100, 110, 120]);
            if (a === b) continue;
            const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(_toRad(C)));
            const small = a < b ? 'A' : 'B', sSide = Math.min(a, b);
            const X = _toDeg(Math.asin(sSide * Math.sin(_toRad(C)) / c));
            if (_nearTie(X, 1)) continue;
            const X1 = round(X, 1);
            const cl2 = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and the included angle $C = ${C}$°. Find $\\angle ${small}$ (to 1 d.p.) by first finding side $c$.`,
                `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $C = ${C}$° (the included angle). Find $\\angle ${small}$ (to 1 d.p.) by first finding side $c$.`,
            ]);
            return { clue: cl2,
                answer: String(X1), answerDisplay: `${X1}°`,
                worked: `$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${C}° \\Rightarrow c = ${round(c, 2)}$ cm, then $\\sin ${small} = \\frac{${sSide}\\sin ${C}°}{c} \\Rightarrow ${small} = ${X1}°$`,
                diagram: { type: 'general-triangle', sides: { a, b }, angles: { C, [small]: '?' } } };
        }
        return sasSide([100, 110, 120]);
    }

    // ---- Area rule: A = ½·a·b·sin C ----
    //   Easy   — acute included angle
    //   Medium — any included angle (including obtuse)
    //   Hard   — find the acute angle from the area, or the area from three sides
    if (op === 'area-rule') {
        if (diff === 'Hard') {
            if (rng() < 0.5) {
                const a = ri(rng, 8, 20), b = ri(rng, 8, 20), C = ri(rng, 20, 80);
                const area = round(0.5 * a * b * Math.sin(_toRad(C)), 1);
                const X = _toDeg(Math.asin(2 * area / (a * b)));
                if (2 * area / (a * b) > 0.98 || _nearTie(X, 1)) return RETRY;
                const X1 = round(X, 1);
                const ph = rc(rng, [
                    `A triangle has an area of $${area}$ cm². Two of its sides, $${a}$ cm and $${b}$ cm, enclose an {{concept:acute}} angle $C$. Find $C$ (to 1 d.p.).`,
                    `A triangle has an area of $${area}$ cm². Its sides, $${a}$ cm and $${b}$ cm, enclose an {{concept:acute}} angle $C$. Find $C$ (to 1 d.p.).`,
                    `A triangle with an area of $${area}$ cm² has sides, $${a}$ cm and $${b}$ cm, which enclose an {{concept:acute}} angle $C$. Calculate $C$ (to 1 d.p.).`,
                    `A triangle has an area of $${area}$ cm². The sides, $${a}$ cm and $${b}$ cm, enclose an {{concept:acute}} angle $C$. Calculate $C$ (to 1 d.p.).`,
                ]);
                return { clue: ph,
                    answer: String(X1), answerDisplay: `${X1}°`,
                    worked: `$${area} = \\tfrac{1}{2}(${a})(${b})\\sin C \\Rightarrow \\sin C = \\frac{${2 * area}}{${a * b}} \\Rightarrow C = ${X1}°$`,
                    diagram: { type: 'general-triangle', sides: { a, b }, angles: { C: '?' } } };
            }
            for (let t = 0; t < 40; t++) {
                const a = ri(rng, 6, 16), b = ri(rng, 6, 16), c = ri(rng, 6, 16);
                if (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1) continue;
                const cosC = (a * a + b * b - c * c) / (2 * a * b);
                if (Math.abs(cosC) > 0.9) continue;
                const C = _toDeg(Math.acos(cosC));
                const area = round(0.5 * a * b * Math.sin(_toRad(C)), 1);
                const ph = rc(rng, [
                    `A triangle has sides $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Use the cosine rule to find $\\angle C$, then find the area of the triangle (to 1 d.p.).`,
                    `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Find its area (to 1 d.p.), using the cosine rule to find $\\angle C$ first.`,
                    `A triangle has side lengths $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Calculate its area (to 1 d.p.).`,
                ]);
                return { clue: ph,
                    answer: String(area), answerDisplay: `${area} cm²`,
                    worked: `$\\cos C = \\frac{${a}^2 + ${b}^2 - ${c}^2}{2(${a})(${b})} \\Rightarrow C = ${round(C, 1)}°$, so $A = \\tfrac{1}{2}(${a})(${b})\\sin C = ${area}$ cm²`,
                    diagram: { type: 'general-triangle', sides: { a, b, c }, angles: {} } };
            }
        }
        const a = ri(rng, 6, 18), b = ri(rng, 6, 18);
        const C = rc(rng, diff === 'Easy' ? [30, 40, 48, 55, 70] : diff === 'Medium' ? [100, 110, 120, 135, 55, 70] : [100, 110, 120, 135]);
        const area = round(0.5 * a * b * Math.sin(C * Math.PI / 180), 1);
        const ph = rc(rng, [
            `Find the area of a triangle with sides $${a}$ cm and $${b}$ cm and an included angle of $${C}$° (to 1 d.p.).`,
            `A triangle has sides $${a}$ cm and $${b}$ cm with an included angle of $${C}$°. Find its area (to 1 d.p.).`,
            `Calculate the area of a triangle in which the sides $${a}$ cm and $${b}$ cm enclose an included angle of $${C}$° (to 1 d.p.).`,
            `Find the area (to 1 d.p.) of a triangle with sides $${a}$ cm and $${b}$ cm and an included angle of $${C}$°.`,
            `Calculate the area (to 1 d.p.) of a triangle whose sides $${a}$ cm and $${b}$ cm enclose an included angle of $${C}$°.`,
            `A triangle has sides $${a}$ cm and $${b}$ cm, with an included angle of $${C}$°. Determine its area, correct to 1 d.p.`,
            `What is the area (to 1 d.p.) of a triangle with sides $${a}$ cm and $${b}$ cm and an included angle of $${C}$°?`,
            `A triangle with sides $${a}$ cm and $${b}$ cm encloses an included angle of $${C}$°. Calculate the area of the triangle (to 1 d.p.).`,
        ]);
        return { clue: ph,
            answer: String(area), answerDisplay: `${area} cm²`,
            worked: `$A = \\tfrac{1}{2}(${a})(${b})\\sin ${C}° = ${area}$ cm²`,
            diagram: { type: 'general-triangle', sides: { a, b }, angles: { C } } };
    }

    // ---- Exact trig values (30°, 45°, 60° and their obtuse partners) ----
    //   Easy   — recall sin, cos or tan of 30°, 45° or 60°
    //   Medium — evaluate sums / differences such as sin 30° + cos 60°
    //   Hard   — products, squares, quotients (rationalise), obtuse angles, or find θ
    if (op === 'exact-values') {
        const FN = ['sin', 'cos', 'tan'];
        const ACUTE = [30, 45, 60];
        const t = (c, f, ang, sq) => `${c > 1 ? c : ''}\\${f}${sq ? '^2' : ''} ${ang}°`;
        // An exact ratio in brackets, ready to substitute: \left(\frac{\sqrt{3}}{2}\right).
        const E = (f, ang) => `\\left(${_evFmt(_exactTrig(f, ang), true)}\\right)`;
        // subTex: the expression with each ratio's exact value put in, the line a
        // student writes between the question and the answer.
        const done = (exprTex, v, intro, subTex) => ({
            clue: `${intro} $${exprTex}$.`,
            answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
            worked: subTex ? `$${exprTex} = ${subTex} = ${_evFmt(v, true)}$` : `$${exprTex} = ${_evFmt(v, true)}$`,
        });
        if (diff === 'Easy') {
            // Acute angles only: a coefficient of 1 to 4 on the exact ratio of 30°, 45° or 60°
            // gives 9 x 4 = 36 expressions in six wordings. Finding an angle from its ratio is
            // Hard only (it was the Easy inverse, which repeated the Hard question).
            const f = rc(rng, FN), ang = rc(rng, ACUTE), c = rc(rng, [1, 2, 3, 4]);
            const v = _evScale(_exactTrig(f, ang), c);
            const ph = rc(rng, [
                `Write the {{concept:exact value}} of $${t(c, f, ang)}$.`,
                `State the {{concept:exact value}} of $${t(c, f, ang)}$.`,
                `Find the {{concept:exact value}} of $${t(c, f, ang)}$.`,
                `Give the {{concept:exact value}} of $${t(c, f, ang)}$.`,
                `Determine the {{concept:exact value}} of $${t(c, f, ang)}$.`,
                `Evaluate $${t(c, f, ang)}$ exactly.`,
            ]);
            return { clue: ph,
                answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
                worked: `$${t(c, f, ang)} = ${_evFmt(v, true)}$ (from the 30°–60°–90° and 45°–45°–90° triangles).` };
        }
        if (diff === 'Medium') {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const c1 = rc(rng, [1, 1, 2, 3]), c2 = rc(rng, [1, 1, 2, 3]);
            const minus = rng() < 0.5;
            if (f1 === f2 && a1 === a2) return RETRY;
            const v = _evAdd(_evScale(_exactTrig(f1, a1), c1), _evScale(_exactTrig(f2, a2), minus ? -c2 : c2));
            return done(`${t(c1, f1, a1)} ${minus ? '-' : '+'} ${t(c2, f2, a2)}`, v, 'Find the {{concept:exact value}} of',
                `${c1 > 1 ? c1 : ''}${E(f1, a1)} ${minus ? '-' : '+'} ${c2 > 1 ? c2 : ''}${E(f2, a2)}`);
        }
        const w = rng();
        if (w < 0.15) {
            const f = rc(rng, FN), ang = rc(rng, [120, 135, 150]);
            const v = _exactTrig(f, ang);
            return { clue: `Write the {{concept:exact value}} of $\\${f} ${ang}°$.`,
                answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
                worked: `$\\${f} ${ang}° = ${f === 'sin' ? '' : '-'}\\${f} ${180 - ang}° = ${_evFmt(v, true)}$` };
        }
        if (w < 0.30) {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const v = _evMul(_exactTrig(f1, a1), _exactTrig(f2, a2));
            return done(`\\${f1} ${a1}° \\times \\${f2} ${a2}°`, v, 'Find the {{concept:exact value}} of',
                `${E(f1, a1)} \\times ${E(f2, a2)}`);
        }
        if (w < 0.50) {
            const [f1, f2, f3, f4] = [0, 1, 2, 3].map(() => rc(rng, FN));
            const [a1, a2, a3, a4] = [0, 1, 2, 3].map(() => rc(rng, ACUTE));
            const minus = rng() < 0.5;
            const p = _evMul(_exactTrig(f1, a1), _exactTrig(f2, a2));
            const q = _evMul(_exactTrig(f3, a3), _exactTrig(f4, a4));
            const v = _evAdd(p, minus ? _evScale(q, -1) : q);
            return done(`\\${f1} ${a1}° \\times \\${f2} ${a2}° ${minus ? '-' : '+'} \\${f3} ${a3}° \\times \\${f4} ${a4}°`, v, 'Find the {{concept:exact value}} of',
                `${E(f1, a1)}${E(f2, a2)} ${minus ? '-' : '+'} ${E(f3, a3)}${E(f4, a4)} = ${_evFmt(p, true)} ${minus ? '-' : '+'} ${_evFmt(q, true)}`);
        }
        if (w < 0.65) {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const minus = rng() < 0.5;
            const e1 = _exactTrig(f1, a1), e2 = _exactTrig(f2, a2);
            const v = _evAdd(_evMul(e1, e1), minus ? _evScale(_evMul(e2, e2), -1) : _evMul(e2, e2));
            return done(`${t(1, f1, a1, true)} ${minus ? '-' : '+'} ${t(1, f2, a2, true)}`, v, 'Find the {{concept:exact value}} of',
                `${E(f1, a1)}^2 ${minus ? '-' : '+'} ${E(f2, a2)}^2 = ${_evFmt(_evMul(e1, e1), true)} ${minus ? '-' : '+'} ${_evFmt(_evMul(e2, e2), true)}`);
        }
        if (w < 0.80) {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const v = _evDiv(_exactTrig(f1, a1), _exactTrig(f2, a2));
            return { clue: `Evaluate $\\dfrac{\\${f1} ${a1}°}{\\${f2} ${a2}°}$, leaving your answer with a {{constraint:rationalised}} denominator.`,
                answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
                worked: `$\\dfrac{\\${f1} ${a1}°}{\\${f2} ${a2}°} = ${_evFmt(v, true)}$` };
        }
        // Hard: a negative ratio, so the sign and the quadrant give the angle. Sine is
        // negative in the third quadrant, so θ = 180° + the acute angle.
        const ang = rc(rng, ACUTE);
        const vNeg = _evScale(_exactTrig('sin', ang), -1);
        return { clue: `If $\\sin\\theta = ${_evFmt(vNeg, true)}$ and $180° < \\theta < 270°$, find $\\theta$.`,
            answer: String(180 + ang), answerDisplay: `$${180 + ang}$°`,
            worked: `$\\sin ${ang}° = ${_evFmt(_exactTrig('sin', ang), true)}$, and sine is negative in the third quadrant, so $\\theta = 180° + ${ang}° = ${180 + ang}°$.` };
    }

    // ---- Trig equations (Stage 5.3 Path) ----
    //   Easy   — acute solutions 0°–90° (exact ratios or calculator values)
    //   Medium — obtuse solutions 0°–180°, or both quadrants 0°–360° (positive ratio)
    //   Hard   — 0°–360° with negative ratios (two solutions), including rearranging first
    if (op === 'trig-equations') {
        if (diff === 'Hard' && rng() < 0.8) {
            // Hard: rearrange first (a constant to move, then divide by the coefficient),
            // so the ratio is not visible in the clue; the answers are all angles in 0°–360°.
            const [f2, alpha2, R2] = rc(rng, [['sin', 30, 0.5], ['cos', 60, 0.5], ['tan', 45, 1]]);
            const p2 = f2 === 'tan' ? rc(rng, [2, 3]) : 2;
            const k2 = rc(rng, [-5, -3, -1, 1, 3, 5]);
            const rhs2 = p2 * -R2 + k2;
            const sols2 = _trigSolutions(f2, true, alpha2).filter(x => x <= 360);
            if (sols2.length > 0) {
                const lhs2 = `${p2}\\${f2}\\theta ${k2 < 0 ? '-' : '+'} ${Math.abs(k2)}`;
                return { clue: `Solve $${lhs2} = ${rhs2}$ for $0° \\le \\theta \\le 360°$.`,
                    answer: sols2.join(','), answerDisplay: `$\\theta = ${sols2.join('°, ')}°$`,
                    worked: `Rearrange: $\\${f2}\\theta = \\frac{${rhs2 - k2}}{${p2}} = ${-R2}$. The reference angle is $${alpha2}°$ and the ratio is negative, so $\\theta = ${sols2.join('°, ')}°$.` };
            }
        }
        const f = rc(rng, ['sin', 'cos', 'tan']);
        const domain = diff === 'Easy' ? 90 : diff === 'Medium' ? (rng() < 0.5 ? 180 : 360) : 360;
        const neg = diff === 'Hard' ? true : diff === 'Medium' && domain === 180 && f !== 'sin' && rng() < 0.5;
        const exact = diff === 'Easy' ? rng() < 0.5 : diff === 'Medium' ? rng() < 0.6 : rng() < 0.65;
        let alpha, rhs, lhs = `\\${f}\\theta`;
        const sign = neg ? '-' : '';
        if (exact) {
            alpha = rc(rng, [30, 45, 60]);
            if (diff === 'Hard' && rng() < 0.5) {
                const [coef, mag] = _EX_REARR[f][alpha];
                lhs = `${coef}\\${f}\\theta`;
                rhs = `${sign}${mag}`;
            } else {
                rhs = `${sign}${_EX_RATIO_TEX[f][alpha]}`;
            }
        } else {
            const v = f === 'tan' ? ri(rng, 2, 40) / 10 : ri(rng, 10, 95) / 100;
            alpha = _toDeg(f === 'sin' ? Math.asin(v) : f === 'cos' ? Math.acos(v) : Math.atan(v));
            rhs = `${sign}${v}`;
        }
        const sols = _trigSolutions(f, neg, alpha).filter(x => x <= domain);
        const shown = exact ? sols : sols.map(x => round(x, 1));
        if (!exact && (_nearTie(alpha, 1) || shown.length === 0)) return RETRY;
        if (shown.length === 0) return RETRY;
        const refTxt = exact ? `${alpha}°` : `${round(alpha, 1)}°`;
        return { clue: `Solve $${lhs} = ${rhs}$ for $0° \\le \\theta \\le ${domain}°$.`,
            answer: shown.join(','), answerDisplay: `$\\theta = ${shown.join('°, ')}°$`,
            worked: `The reference angle is $${refTxt}$. ${neg ? 'The ratio is negative' : 'The ratio is positive'}, so $\\theta = ${shown.join('°, ')}°$ in $0° \\le \\theta \\le ${domain}°$.` };
    }

    // ---- 3D trig: angle a cuboid body diagonal makes with the base ----
    if (op === 'trig-3d' && diff === 'Easy') {
        // Easy: the base diagonal is given, so the only step is tan(θ) = h / base diagonal.
        const [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]);
        const h = ri(rng, 3, 12);
        const angle = round(Math.atan2(h, c) * 180 / Math.PI, 0);
        const ph = rc(rng, [
            `A cuboid has a base diagonal of $${c}$ cm and a height of $${h}$ cm. Find the angle the body diagonal makes with the base (to the nearest degree).`,
            `A rectangular box has a diagonal across its base of $${c}$ cm and a height of $${h}$ cm. Find the angle between the body diagonal and the base, to the nearest degree.`,
            `The base diagonal of a cuboid is $${c}$ cm and its height is $${h}$ cm. Calculate the angle the body diagonal makes with the base, correct to the nearest degree.`,
            `A storage box has a base diagonal of $${c}$ cm and is $${h}$ cm high. What angle does a straight rod from one bottom corner to the opposite top corner make with the base? Give your answer to the nearest degree.`,
            `The base diagonal of a cuboid measures $${c}$ cm and the cuboid is $${h}$ cm tall. Find the angle the body diagonal makes with the base, to the nearest degree.`,
            `A cuboid's diagonal across its base is $${c}$ cm long and its height is $${h}$ cm. Calculate, to the nearest degree, the angle the body diagonal makes with the base.`,
        ]);
        return { clue: ph,
            answer: String(angle), answerDisplay: `${angle}°`,
            worked: `$\\theta = \\tan^{-1}\\frac{${h}}{${c}} = ${angle}°$`,
            diagram: { type: 'cuboid-diag', unit: 'cm', l: a, w: b, h, baseDiag: c } };
    }

    if (op === 'trig-3d' && diff === 'Hard') {
        // Hard: base dimensions and the body diagonal are given. The height is unknown:
        // find the base diagonal, then the height from the body diagonal, then the angle.
        // Boxes whose base diagonal, height and body diagonal are all whole numbers. Boxes are
        // grouped by answer and one answer is picked at random first, so the old base-triple
        // list (which gave "67" in 44% of answers) cannot dominate: each answer is capped near 1/19.
        const byAngle = new Map();
        for (let l0 = 2; l0 <= 60; l0++) for (let w0 = l0; w0 <= 60; w0++) {
            const B0 = Math.sqrt(l0 * l0 + w0 * w0);
            if (!Number.isInteger(B0)) continue;
            for (let h0 = 2; h0 <= 120; h0++) {
                const D0 = Math.sqrt(B0 * B0 + h0 * h0);
                if (!Number.isInteger(D0)) continue;
                const ang0 = round(Math.atan2(h0, B0) * 180 / Math.PI, 0);
                if (!byAngle.has(ang0)) byAngle.set(ang0, []);
                byAngle.get(ang0).push([l0, w0, h0, D0]);
            }
        }
        const [l, w, h, D] = rc(rng, rc(rng, [...byAngle.values()]));
        const B = Math.sqrt(l * l + w * w);
        const angle = round(Math.atan2(h, B) * 180 / Math.PI, 0);
        const ph = rc(rng, [
            `A cuboid has a base of $${l}$ cm by $${w}$ cm and a body diagonal of $${D}$ cm. Find the angle the body diagonal makes with the base, to the nearest degree.`,
            `A rectangular box measures $${l}$ cm by $${w}$ cm across its base, and its longest internal diagonal is $${D}$ cm. Find the angle between that diagonal and the base (to the nearest degree).`,
            `The base of a cuboid is $${l}$ cm by $${w}$ cm and its body diagonal is $${D}$ cm long. Calculate the angle the body diagonal makes with the base, correct to the nearest degree.`,
            `A cuboid has base dimensions $${l}$ cm and $${w}$ cm and a body diagonal of length $${D}$ cm. What angle does the body diagonal make with the base? Give your answer to the nearest degree.`,
            `A storage crate has a rectangular base, $${l}$ cm by $${w}$ cm. Its longest internal diagonal is $${D}$ cm. Work out the angle this diagonal makes with the base, to the nearest degree.`,
            `A cuboid with a $${l}$ cm by $${w}$ cm base has a body diagonal of $${D}$ cm. Determine, correct to the nearest degree, the angle between the body diagonal and the base.`,
        ]);
        return { clue: ph,
            answer: String(angle), answerDisplay: `${angle}°`,
            worked: `Base diagonal $= \\sqrt{${l}^2 + ${w}^2} = ${B}$. Height $h = \\sqrt{${D}^2 - ${l}^2 - ${w}^2} = ${h}$. $\\theta = \\tan^{-1}\\frac{${h}}{${B}} = ${angle}°$`,
            diagram: null };
    }

    if (op === 'trig-3d') {
        const l = ri(rng, 4, 12), w = ri(rng, 3, 10), h = ri(rng, 3, 10);
        const base = Math.sqrt(l * l + w * w);
        const angle = round(Math.atan2(h, base) * 180 / Math.PI, 0);
        const dims = `$${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$`;
        const ph = rc(rng, [
            `A cuboid measures ${dims}. Find the angle the body diagonal makes with the base (to the nearest degree).`,
            `A rectangular box has dimensions ${dims}. Find the angle between the body diagonal and the base, to the nearest degree.`,
            `A cuboid has dimensions ${dims}. Calculate the angle that the diagonal from one bottom corner to the opposite top corner makes with the base (to the nearest degree).`,
            `A storage box is a cuboid, ${dims}. What angle does a straight rod from one bottom corner to the opposite top corner make with the base? Give your answer to the nearest degree.`,
            `A cuboid has dimensions ${dims}. Find the angle that the longest internal diagonal makes with the base, correct to the nearest degree.`,
            `A cuboid is ${dims} in size. Determine the angle between its longest internal diagonal and the base, to the nearest degree.`,
            `Consider a cuboid with dimensions ${dims}. What is the angle of elevation of its body diagonal above the base? Give your answer to the nearest degree.`,
        ]);
        return { clue: ph,
            answer: String(angle), answerDisplay: `${angle}°`,
            worked: `Base diagonal $= \\sqrt{${l}^2 + ${w}^2} = ${round(base, 2)}$. $\\theta = \\tan^{-1}\\frac{${h}}{${round(base, 2)}} = ${angle}°$`,
            diagram: { type: 'cuboid-diag', unit: 'cm', l, w, h } };
    }

    if (op === 'find-side') {
        const triple = rc(rng, TRIG_TRIPLES);
        const scale = diff === 'Easy' ? ri(rng, 1, 3) : diff === 'Medium' ? ri(rng, 2, 7) : ri(rng, 3, 10);
        const angle2 = round(Math.atan2(triple.a, triple.b) * 180 / Math.PI, 1);
        if (diff === 'Hard') {
            // Hard: a two-step area from the hypotenuse, or the hypotenuse with the unknown
            // as the denominator (opposite ÷ sin θ, adjacent ÷ cos θ). Answers to 1 d.p.
            const th = angle2 * Math.PI / 180;
            if (rng() < 0.5) {
                const hyp3 = triple.c * scale, u3 = _geoUnit(hyp3);
                const opp3 = hyp3 * Math.sin(th), adj3 = hyp3 * Math.cos(th);
                const area3 = fixedHU((0.5 * opp3 * adj3), 1);
                return {
                    clue: rc(rng, [
                        `A right-angled triangle has hypotenuse $${hyp3}$ ${u3} and an angle of $${angle2}$°. Find its {{concept:area}}, correct to 1 decimal place.`,
                        `A right-angled triangle has hypotenuse $${hyp3}$ ${u3} and an angle of $${angle2}$°. Calculate its {{concept:area}}, correct to 1 decimal place.`,
                    ]),
                    answer: area3, answerDisplay: `${area3} ${u3}²`,
                    worked: `$\\text{opp} = ${hyp3}\\sin(${angle2}°) \\approx ${fixedHU(opp3, 2)}$, $\\text{adj} = ${hyp3}\\cos(${angle2}°) \\approx ${fixedHU(adj3, 2)}$; $A = \\frac{1}{2} \\times \\text{opp} \\times \\text{adj} \\approx ${area3}$ ${u3}²`,
                };
            }
            if (rng() < 0.5) {
                const opp3 = triple.a * scale, u3 = _geoUnit(triple.c * scale);
                const hyp3 = fixedHU((opp3 / Math.sin(th)), 1);
                return {
                    clue: rc(rng, [
                        `A right-angled triangle has opposite side $${opp3}$ ${u3} and an angle of $${angle2}$°. Find the {{concept:hypotenuse}}, correct to 1 decimal place.`,
                        `A right-angled triangle has opposite side $${opp3}$ ${u3} and an angle of $${angle2}$°. Calculate the {{concept:hypotenuse}}, correct to 1 decimal place.`,
                    ]),
                    answer: hyp3, answerDisplay: `${hyp3} ${u3}`,
                    worked: `$\\text{hyp} = \\frac{${opp3}}{\\sin(${angle2}°)} \\approx ${hyp3}$ ${u3}`,
                };
            }
            const adj3 = triple.b * scale, u3 = _geoUnit(triple.c * scale);
            const hyp4 = fixedHU((adj3 / Math.cos(th)), 1);
            return {
                clue: rc(rng, [
                    `A right-angled triangle has adjacent side $${adj3}$ ${u3} and an angle of $${angle2}$°. Find the {{concept:hypotenuse}}, correct to 1 decimal place.`,
                    `A right-angled triangle has adjacent side $${adj3}$ ${u3} and an angle of $${angle2}$°. Calculate the {{concept:hypotenuse}}, correct to 1 decimal place.`,
                ]),
                answer: hyp4, answerDisplay: `${hyp4} ${u3}`,
                worked: `$\\text{hyp} = \\frac{${adj3}}{\\cos(${angle2}°)} \\approx ${hyp4}$ ${u3}`,
            };
        }
        // Find-hypotenuse variant (Medium/Hard, 25%)
        if (diff !== 'Easy' && rng() < 0.25) {
            const opp2 = triple.a * scale, hyp2 = triple.c * scale;
            const u2 = _geoUnit(hyp2);
            const clue = rc(rng, [
                `Find the {{concept:hypotenuse}} of a right triangle with opposite side $${opp2}$ ${u2} and angle $${angle2}$°.`,
                `A right-angled triangle has opposite side $${opp2}$ ${u2} and angle $${angle2}$°. Calculate the {{concept:hypotenuse}}.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(hyp2), answerDisplay: `${hyp2} ${u2}`,
                worked: `$\\text{hyp} = \\frac{${opp2}}{\\sin(${angle2}°)} \\approx ${hyp2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: null, hyp: hyp2, angle: angle2, missing: 'hyp' },
            };
        }
        const choice = rc(rng, ['sin', 'cos', 'tan']);
        if (choice === 'sin') {
            const hyp2 = triple.c * scale, opp2 = triple.a * scale;
            const u2 = _geoUnit(hyp2);
            const clue = rc(rng, [
                `Find the opposite side of a right triangle with hypotenuse $${hyp2}$ ${u2} and angle $${angle2}$°.`,
                `A right-angled triangle has hypotenuse $${hyp2}$ ${u2} and an angle of $${angle2}$°. Find the opposite side.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(opp2), answerDisplay: `${opp2} ${u2}`,
                worked: `$\\text{opp} = ${hyp2} \\times \\sin(${angle2}°) \\approx ${opp2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: null, hyp: hyp2, angle: angle2, missing: 'opp' },
            };
        }
        if (choice === 'cos') {
            const hyp2 = triple.c * scale, adj2 = triple.b * scale;
            const u2 = _geoUnit(hyp2);
            const clue = rc(rng, [
                `Find the {{concept:adjacent}} side of a right triangle with hypotenuse $${hyp2}$ ${u2} and angle $${angle2}$°.`,
                `A right-angled triangle has hypotenuse $${hyp2}$ ${u2} and an angle of $${angle2}$°. Calculate the {{concept:adjacent}} side.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(adj2), answerDisplay: `${adj2} ${u2}`,
                worked: `$\\text{adj} = ${hyp2} \\times \\cos(${angle2}°) \\approx ${adj2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: null, adj: adj2, hyp: hyp2, angle: angle2, missing: 'adj' },
            };
        }
        // tan: find opp from adj, or find adj from opp
        const opp2 = triple.a * scale, adj2 = triple.b * scale;
        const u2 = _geoUnit(Math.max(opp2, adj2));
        if (diff !== 'Easy' && rng() < 0.4) {
            const clue = rc(rng, [
                `Find the {{concept:adjacent}} side of a right triangle with opposite $${opp2}$ ${u2} and angle $${angle2}$°.`,
                `A right triangle has opposite side $${opp2}$ ${u2} and angle $${angle2}$°. Find the {{concept:adjacent}} side.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(adj2), answerDisplay: `${adj2} ${u2}`,
                worked: `$\\text{adj} = \\frac{${opp2}}{\\tan(${angle2}°)} \\approx ${adj2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: adj2, hyp: null, angle: angle2, missing: 'adj' },
            };
        }
        // Easy names the ratio in half the wordings so the tan method is explicit at the first band.
        const clue = rc(rng, diff === 'Easy' ? [
            `Find the opposite side of a right triangle with adjacent $${adj2}$ ${u2} and angle $${angle2}$°.`,
            `A right triangle has adjacent side $${adj2}$ ${u2} and angle $${angle2}$°. Calculate the opposite side.`,
            `Using tangent, find the opposite side of a right triangle with adjacent $${adj2}$ ${u2} and angle $${angle2}$°.`,
            `A right-angled triangle has an adjacent side of $${adj2}$ ${u2} and an angle of $${angle2}$°. Use $\\tan$ to find the opposite side.`,
        ] : [
            `Find the opposite side of a right triangle with adjacent $${adj2}$ ${u2} and angle $${angle2}$°.`,
            `A right triangle has adjacent side $${adj2}$ ${u2} and angle $${angle2}$°. Calculate the opposite side.`,
        ]);
        return {
            clue: _toNearestWhole(clue), answer: String(opp2), answerDisplay: `${opp2} ${u2}`,
            worked: `$\\text{opp} = ${adj2} \\times \\tan(${angle2}°) \\approx ${opp2}$`,
            diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: adj2, hyp: null, angle: angle2, missing: 'opp' },
        };
    }

    if (op === 'find-angle') {
        // Hard: a step up in kind from the direct ratio questions below
        if (diff === 'Hard') {
            const hk = rng();
            if (hk < 0.35) {
                // two-step: half the apex triangle (tan), then double it
                const t = rc(rng, TRIG_TRIPLES), k = ri(rng, 1, 2);
                const base = 2 * t.a * k, height = t.b * k;
                const apex = round(2 * Math.atan2(t.a * k, height) * 180 / Math.PI, 1);
                const u = _geoUnit(height);
                const ph = rc(rng, [
                    `An isosceles triangle has a base of $${base}$ ${u} and a perpendicular height of $${height}$ ${u}. Find the apex angle $\\theta$ (to 1 d.p.).`,
                    `The base of an isosceles triangle is $${base}$ ${u} long and its perpendicular height is $${height}$ ${u}. Calculate the angle $\\theta$ at the apex (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: `${apex}°`, answerDisplay: `$\\theta = ${apex}$°`,
                    worked: `$\\tan\\left(\\frac{\\theta}{2}\\right) =\\frac{${base / 2}}{${height}} \\Rightarrow \\theta = 2\\tan^{-1}\\left(\\frac{${base / 2}}{${height}}\\right) = ${apex}°$`,
                    diagram: null,
                };
            }
            if (hk < 0.6) {
                // context: angle of elevation of the sun from a shadow (one triangle, hidden in words)
                const t = rc(rng, TRIG_TRIPLES), k = ri(rng, 1, 3);
                const h = t.a * k, d = t.b * k;
                const theta = round(Math.atan2(h, d) * 180 / Math.PI, 1);
                const ph = rc(rng, [
                    `A $${h}$ m tall tree casts a shadow $${d}$ m long on level ground. Find the angle of elevation of the sun, $\\theta$ (to 1 d.p.).`,
                    `At one time of day, a $${h}$ m pole casts a shadow $${d}$ m long. Calculate the angle of elevation of the sun, $\\theta$ (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: `${theta}°`, answerDisplay: `$\\theta = ${theta}$°`,
                    worked: `$\\tan\\theta = \\frac{${h}}{${d}} \\Rightarrow \\theta = ${theta}°$`,
                    diagram: { type: 'scene', unit: 'm', kind: 'elevation', height: h, dist: d, angle: theta, missing: 'angle' },
                };
            }
            // two-step: the unseen leg by Pythagoras, then the angle opposite it
            const t = rc(rng, TRIG_TRIPLES), k = ri(rng, 1, 3);
            const a = t.a * k, b = t.b * k, c = t.c * k;
            const theta = round(Math.asin(b / c) * 180 / Math.PI, 1);
            const u = _geoUnit(c);
            const ph = rc(rng, [
                `A right-angled triangle has hypotenuse $${c}$ ${u} and a shorter leg of $${a}$ ${u}. Find the angle $\\theta$ opposite the longer leg (to 1 d.p.).`,
                `In a right triangle the hypotenuse is $${c}$ ${u} and one leg is $${a}$ ${u}. Find the angle $\\theta$ opposite the unknown leg (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: `${theta}°`, answerDisplay: `$\\theta = ${theta}$°`,
                worked: `$b = \\sqrt{${c}^2 - ${a}^2} = ${b}$ ${u}. $\\sin\\theta = \\frac{${b}}{${c}} \\Rightarrow \\theta = ${theta}°$`,
                // θ sits between the given leg (adj) and the hypotenuse; the unseen leg is not labelled
                diagram: { type: 'right-triangle-trig', unit: _geoUnit(c), opp: null, adj: a, hyp: c, angle: null, missing: 'angle' },
            };
        }
        // Easy/Medium sides. The 3-4-5 family gives 36.9° for every ratio (it was ~45% of answers),
        // so sides come from a wider set of Pythagorean triples (and doubles) or from non-triple
        // integers. Only the two sides the chosen ratio names are drawn.
        const ratio = rc(rng, diff === 'Easy' ? ['tan', 'sin'] : ['tan', 'sin', 'cos']);
        const FA_TRIPLES = [
            { a: 3, b: 4, c: 5 }, { a: 5, b: 12, c: 13 }, { a: 8, b: 15, c: 17 }, { a: 7, b: 24, c: 25 },
            { a: 20, b: 21, c: 29 }, { a: 9, b: 40, c: 41 }, { a: 12, b: 35, c: 37 },
        ];
        const ft = rc(rng, FA_TRIPLES);
        const fk = rng() < 0.5 && ft.c * 2 <= 40 ? 2 : 1;
        const fromTriple = rng() < 0.4;
        const lim = diff === 'Easy' ? 12 : 20;
        let opp, adj, hyp;
        if (ratio === 'tan') {
            opp = fromTriple ? ft.a * fk : ri(rng, 2, lim);
            adj = fromTriple ? ft.b * fk : ri(rng, 2, lim);
        } else {
            hyp = fromTriple ? ft.c * fk : ri(rng, 5, lim + 5);
            const leg = fromTriple ? (ratio === 'sin' ? ft.a : ft.b) * fk : ri(rng, 2, hyp - 1);
            if (ratio === 'sin') opp = leg; else adj = leg;
        }
        const u = _geoUnit(ratio === 'tan' ? Math.max(opp, adj) : hyp);
        let theta, ph, ratioStr;
        if (ratio === 'tan') {
            theta = round(Math.atan2(opp, adj) * 180 / Math.PI, 1);
            ratioStr = `\\frac{${opp}}{${adj}}`;
            // "smaller angle" is only the angle opposite the shorter leg when opp < adj
            ph = rc(rng, [
                `Find the angle $\\theta$ in a right triangle with opposite $${opp}$ ${u} and adjacent $${adj}$ ${u}.`,
                `Calculate the angle $\\theta$ given opposite $= ${opp}$ ${u} and adjacent $= ${adj}$ ${u} in a right triangle.`,
                ...(opp < adj ? [`A right triangle has legs $${opp}$ ${u} and $${adj}$ ${u}. Find the smaller angle $\\theta$.`] : []),
            ]);
        } else if (ratio === 'sin') {
            theta = round(Math.asin(opp / hyp) * 180 / Math.PI, 1);
            ratioStr = `\\frac{${opp}}{${hyp}}`;
            ph = rc(rng, [
                `Find angle $\\theta$ in a right triangle with opposite $${opp}$ ${u} and hypotenuse $${hyp}$ ${u}.`,
                `A right triangle has opposite side $${opp}$ ${u} and hypotenuse $${hyp}$ ${u}. Calculate $\\theta$.`,
            ]);
        } else {
            theta = round(Math.acos(adj / hyp) * 180 / Math.PI, 1);
            ratioStr = `\\frac{${adj}}{${hyp}}`;
            ph = rc(rng, [
                `Find angle $\\theta$ in a right triangle with adjacent $${adj}$ ${u} and hypotenuse $${hyp}$ ${u}.`,
                `A right triangle has adjacent side $${adj}$ ${u} and hypotenuse $${hyp}$ ${u}. Calculate $\\theta$.`,
            ]);
        }
        // Always show one decimal place (68.96° is "69.0°", not "69°").
        const shown = fixedHU(theta, 1);
        return {
            clue: ph.replace(/([.?])$/, ' (to 1 d.p.)$1'), answer: `${theta}°`, answerDisplay: `$\\theta = ${shown}$°`,
            worked: `$\\${ratio}(\\theta) = ${ratioStr} \\Rightarrow \\theta = ${shown}°$`,
            diagram: { type: 'right-triangle-trig', unit: _geoUnit(ratio === 'tan' ? Math.max(opp, adj) : hyp), opp: ratio === 'cos' ? null : opp, adj: ratio === 'sin' ? null : adj, hyp: ratio === 'tan' ? null : hyp, angle: theta, missing: 'angle' },
        };
    }

    if (op === 'applications') {
        const triple = rc(rng, TRIG_TRIPLES);
        const scale = diff === 'Easy' ? ri(rng, 1, 4) : diff === 'Medium' ? ri(rng, 3, 8) : ri(rng, 5, 12);
        const height = triple.a * scale, dist = triple.b * scale;
        const angle = round(Math.atan2(height, dist) * 180 / Math.PI, 1);
        // Hard: two right triangles (two viewing points, or a boat that has moved) or a reverse
        // question (find the height/distance). Never falls through to the shared scene list below.
        if (diff === 'Hard') {
            const hk = rng();
            if (hk < 0.35) {
                // two points d m apart on a line with the tower: h = d / (cot α − cot β), α < β
                const d = rc(rng, [20, 25, 30, 40, 50, 60]);
                const al = rc(rng, [20, 25, 30, 35, 40]);
                const be = al + rc(rng, [10, 15, 20, 25]);
                const cot = (x) => 1 / Math.tan(x * Math.PI / 180);
                const hh = round(d / (cot(al) - cot(be)), 1);
                if (!(hh >= 5 && hh <= 200)) return RETRY;
                const ph = rc(rng, [
                    `A person walks $${d}$ m directly towards a tower. The {{concept:angle of elevation}} to the top changes from $${al}$° to $${be}$°. Find the height of the tower (to 1 d.p.).`,
                    `Walking $${d}$ m straight towards a tower changes the {{concept:angle of elevation}} to its top from $${al}$° to $${be}$°. Calculate the tower's height (to 1 d.p.).`,
                    `Two points, $${d}$ m apart and on the same line as the base of a tower, have angles of elevation $${al}$° (far point) and $${be}$° (near point) to the top. Find the height (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(hh), answerDisplay: `${hh} m`,
                    worked: `$d = h(\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}) \\Rightarrow h = \\frac{${d}}{\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}} = ${hh}$ m`,
                    diagram: null,
                };
            }
            if (hk < 0.7) {
                // the boat has sailed towards the cliff: d = h(cot α − cot β), α < β
                const h = rc(rng, [20, 25, 30, 40, 50, 60]);
                const al = rc(rng, [20, 25, 30, 35]);
                const be = al + rc(rng, [10, 15, 20, 25]);
                const cot = (x) => 1 / Math.tan(x * Math.PI / 180);
                const dd = round(h * (cot(al) - cot(be)), 1);
                if (!(dd >= 5 && dd <= 300)) return RETRY;
                const ph = rc(rng, [
                    `From the top of a cliff $${h}$ m high, the {{concept:angle of depression}} to a boat is $${al}$°. After the boat sails directly towards the cliff, the angle of depression is $${be}$°. How far did the boat sail (to 1 d.p.)?`,
                    `A lookout is $${h}$ m above sea level. A boat has an {{concept:angle of depression}} of $${al}$°. It then sails straight towards the lookout until the angle of depression is $${be}$°. Find the distance sailed (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(dd), answerDisplay: `${dd} m`,
                    worked: `$d = h(\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}) = ${h}(\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}) = ${dd}$ m`,
                    diagram: null,
                };
            }
            // reverse: the height or distance is the unknown
            // The key works from the angle as printed (rounded to 1 d.p.), not from the exact
            // triangle, so the answer is rounded to the nearest metre and the clue says so.
            const tanShown = Math.tan(angle * Math.PI / 180);
            if (rng() < 0.5) {
                const hReal = Math.round(dist * tanShown);
                const ph = rc(rng, [
                    `From a point $${dist}$ m away from a tower, the {{concept:angle of elevation}} to the top is $${angle}$°. Find the height of the tower, to the nearest metre.`,
                    `A surveyor stands $${dist}$ m from a building. The {{concept:angle of elevation}} to the roof is $${angle}$°. How tall is the building, to the nearest metre?`,
                ]);
                return {
                    clue: ph, answer: String(hReal), answerDisplay: `${hReal} m`,
                    worked: `$h = ${dist} \\times \\tan(${angle}°) \\approx ${hReal}$ m`,
                    diagram: { type: 'scene', unit: 'm', kind: 'elevation', height, dist, angle, missing: 'height' },
                };
            }
            const dReal = Math.round(height / tanShown);
            const ph = `A tree is $${height}$ m tall. The {{concept:angle of elevation}} from a point on the ground to the top is $${angle}$°. How far is the point from the base, to the nearest metre?`;
            return {
                clue: ph, answer: String(dReal), answerDisplay: `${dReal} m`,
                worked: `$d = \\frac{${height}}{\\tan(${angle}°)} \\approx ${dReal}$ m`,
                diagram: { type: 'scene', unit: 'm', kind: 'elevation', height, dist, angle, missing: 'dist' },
            };
        }
        const scenes = [
            ['ladder', `A ladder leans against a wall. The base is $${dist}$ m from the wall and the ladder reaches $${height}$ m up the wall. Find the angle the ladder makes with the ground.`],
            ['elevation', `From a point $${dist}$ m away from a building, the {{concept:angle of elevation}} to the top is measured. If the building is $${height}$ m tall, find the angle of elevation.`],
            ['depression', `From the top of a cliff $${height}$ m high, the {{concept:angle of depression}} to a boat $${dist}$ m offshore is measured. Find the angle of depression.`],
            ['drone', `A drone flies at a height of $${height}$ m and spots a marker $${dist}$ m away on the ground. Find the {{concept:angle of depression}} from the drone to the marker.`],
            ['ramp', `A ramp rises $${height}$ m over a horizontal distance of $${dist}$ m. Find the angle the ramp makes with the ground.`],
            ['wire', `A guy wire supports a pole $${height}$ m tall. It is anchored $${dist}$ m from the base. Find the angle the wire makes with the ground.`],
            ['ladder', `A ladder rests against a vertical wall. Its foot is $${dist}$ m from the wall, and its top is $${height}$ m up the wall. Calculate the angle between the ladder and the ground.`],
            ['elevation', `Standing $${dist}$ m from the foot of a building, you look up at its top. The building is $${height}$ m tall. Calculate the {{concept:angle of elevation}} to the top.`],
            ['depression', `A lookout is $${height}$ m above the sea. A boat is $${dist}$ m from the foot of the lookout tower. Find the {{concept:angle of depression}} from the lookout to the boat.`],
            ['drone', `A drone hovers $${height}$ m above a field. A marker lies $${dist}$ m away along the ground. Calculate the {{concept:angle of depression}} from the drone to the marker.`],
            ['ramp', `A skate ramp rises $${height}$ m across a horizontal base of $${dist}$ m. Find the angle of the ramp to the ground.`],
            ['wire', `A tent pole is $${height}$ m tall. A rope is fixed to its top and pegged $${dist}$ m from its base. Find the angle between the rope and the ground.`],
        ];
        const [sceneKind, ph] = rc(rng, scenes);
        return {
            clue: ph.replace(/([.?])$/, ' (to 1 d.p.)$1'), answer: `${angle}°`, answerDisplay: `${angle}°`,
            worked: `$\\tan(\\theta) = \\frac{${height}}{${dist}} \\Rightarrow \\theta = ${angle}°$`,
            diagram: { type: 'scene', unit: 'm', kind: sceneKind, height, dist, angle, missing: 'angle' },
        };
    }

    if (op === 'obtuse-angles') {
        // Hard: the ambiguous case, or a triangle with an obtuse included angle (area / cosine rule).
        // Shares no templates with Easy (sine rule, acute angles) or Medium (acute area).
        if (diff === 'Hard') {
            const hk = rng();
            if (hk < 0.4) {
                // a < b: sin B = b sin A / a has an acute and an obtuse solution; the obtuse one
                // is valid when A is less than the acute value
                const A = rc(rng, [20, 25, 30, 35, 40]);
                const a = ri(rng, 6, 12), b = ri(rng, a + 2, a + 10);
                const s = b * Math.sin(A * Math.PI / 180) / a;
                if (s >= 1) return RETRY;
                const acute = round(Math.asin(s) * 180 / Math.PI, 1);
                if (A >= acute) return RETRY;
                const Bo = round(180 - acute, 1);
                const ph = rc(rng, [
                    `In triangle ABC, $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. There are two possible values for $\\angle B$. Find the {{concept:obtuse}} value of $\\angle B$ (to 1 d.p.).`,
                    `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Use the {{concept:sine rule}} to find the obtuse angle $B$ (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(Bo), answerDisplay: `${Bo}°`,
                    worked: `$\\sin B = \\frac{${b}\\sin ${A}°}{${a}} = ${round(s, 4)} \\Rightarrow B = 180° - ${acute}° = ${Bo}°$`,
                    diagram: { type: 'general-triangle', sides: { a, b }, angles: { A, B: '?' }, obtuse: 'B' },
                };
            }
            if (hk < 0.7) {
                // area with an obtuse included angle
                const a2 = ri(rng, 5, 20), b2 = ri(rng, 5, 20);
                const C = rc(rng, [100, 110, 120, 125, 135, 150]);
                const area = round(0.5 * a2 * b2 * Math.sin(C * Math.PI / 180), 1);
                const ph = rc(rng, [
                    `A triangle has sides $a = ${a2}$ cm and $b = ${b2}$ cm enclosing an {{concept:obtuse}} angle $C = ${C}$°. Find its area (to 1 d.p.).`,
                    `Find the area of a triangle with $a = ${a2}$ cm, $b = ${b2}$ cm and an obtuse included angle $C = ${C}$° (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(area), answerDisplay: `${area} cm²`,
                    worked: `$A = \\tfrac{1}{2}ab\\sin C = \\tfrac{1}{2}(${a2})(${b2})\\sin(${C}°) = ${area}$ cm²`,
                    diagram: { type: 'general-triangle', sides: { a: a2, b: b2 }, angles: { C } },
                };
            }
            // cosine rule with an obtuse included angle
            const aV = ri(rng, 6, 20), bV = ri(rng, 5, 16);
            const C = rc(rng, [100, 110, 120, 135]);
            const c = round(Math.sqrt(aV * aV + bV * bV - 2 * aV * bV * Math.cos(C * Math.PI / 180)), 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${aV}$ cm, $b = ${bV}$ cm and the {{concept:obtuse}} included angle $C = ${C}$°. Use the {{concept:cosine rule}} to find side $c$ (to 1 d.p.).`,
                `Using the cosine rule: $a = ${aV}$ cm, $b = ${bV}$ cm and $\\angle C = ${C}$° (obtuse). Find $c$ (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: String(c), answerDisplay: `${c} cm`,
                worked: `$c^2 = ${aV}^2 + ${bV}^2 - 2(${aV})(${bV})\\cos(${C}°) \\Rightarrow c = ${c}$ cm`,
                diagram: { type: 'general-triangle', sides: { a: aV, b: bV }, angles: { C }, missing: 'c' },
            };
        }
        // Easy and Medium: every question has an OBTUSE angle (B, or the included angle C
        // in the area branch), with A acute so that A + B < 180.
        const aAngles = diff === 'Easy' ? [20, 25, 30, 35, 40] : [25, 30, 35, 40, 45, 50];
        const A = rc(rng, aAngles);
        const aVal = diff === 'Easy' ? ri(rng, 4, 10) : ri(rng, 5, 15);
        // Medium: area of a triangle  A = ½·a·b·sin C  (obtuse included angle, sin C = sin(180° − C))
        if (diff === 'Medium' && rng() < 0.35) {
            const a2 = ri(rng, 5, 14), b2 = ri(rng, 5, 14);
            const C = rc(rng, [100, 110, 120, 125, 135]);
            const area = round(0.5 * a2 * b2 * Math.sin(C * Math.PI / 180), 1);
            const ph = rc(rng, [
                `A triangle has sides $a = ${a2}$ cm and $b = ${b2}$ cm with an {{concept:obtuse}} included angle $C = ${C}$°. Find its area (to 1 d.p.).`,
                `Find the area of a triangle with $a = ${a2}$ cm, $b = ${b2}$ cm and obtuse included angle $C = ${C}$° (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: String(area), answerDisplay: `${area} cm²`,
                worked: `$A = \\tfrac{1}{2}ab\\sin C = \\tfrac{1}{2}(${a2})(${b2})\\sin(${C}°) = ${area}$ cm²`,
                diagram: { type: 'general-triangle', sides: { a: a2, b: b2 }, angles: { C } },
            };
        }
        const bAngles = diff === 'Easy' ? [100, 110, 120, 130] : [100, 105, 110, 115, 120, 125];
        const B = rc(rng, bAngles);
        if (A + B >= 180) return null;
        const b = round(aVal * Math.sin(B * Math.PI / 180) / Math.sin(A * Math.PI / 180), 1);
        if (b < 1 || b > 40) return null;
        const phSine = rc(rng, [
            `In a triangle, $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Use the {{concept:sine rule}} to find side $b$.`,
            `Using the sine rule: $a = ${aVal}$ cm, $A = ${A}$°, $B = ${B}$°. Find $b$.`,
            `A triangle has $\\angle A = ${A}$°, $\\angle B = ${B}$° and side $a = ${aVal}$ cm. Calculate $b$ using the {{concept:sine rule}}.`,
            `Find side $b$ in a triangle with $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°, using the {{concept:sine rule}}.`,
            `Triangle ABC has $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Use the {{concept:sine rule}} to calculate side $b$.`,
            `Given $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°, use the sine rule to find side $b$.`,
            `A triangle has side $a = ${aVal}$ cm opposite $\\angle A = ${A}$°, and $\\angle B = ${B}$°. Find side $b$ using the sine rule.`,
        ]);
        return {
            clue: phSine.replace(/([.?])$/, ' (to 1 d.p.)$1'), answer: String(b), answerDisplay: `${b} cm`,
            worked: `$\\frac{b}{\\sin(${B}°)} = \\frac{${aVal}}{\\sin(${A}°)} \\Rightarrow b = ${b}$ cm`,
            diagram: { type: 'general-triangle', sides: { a: aVal }, angles: { A, B }, missing: 'b' },
        };
    }

    if (op === 'bearings') {
        // Hard: two legs NOT at right angles. Interior angle at the turn is 180° − |t|: the cosine
        // rule gives the distance from the start, then the sine rule gives the bearing of the finish.
        if (diff === 'Hard') {
            const p3 = (n) => String(n).padStart(3, '0');
            const d1 = rc(rng, [40, 50, 60, 70, 80, 90, 100, 120]);
            const d2 = rc(rng, [20, 30, 40, 50, 60]);
            if (d2 >= d1) return RETRY;
            const b1 = rc(rng, [20, 40, 60, 110, 130, 150, 200, 220, 240, 290, 310, 330]);
            const turn = rc(rng, [60, 70, 80, 100, 110, 120]) * (rng() < 0.5 ? 1 : -1);
            const b2 = (b1 + turn + 360) % 360;
            const ab = Math.abs(turn);
            const AE = Math.sqrt(d1 * d1 + d2 * d2 - 2 * d1 * d2 * Math.cos((180 - ab) * Math.PI / 180));
            const phi = round(Math.asin(d2 * Math.sin(ab * Math.PI / 180) / AE) * 180 / Math.PI, 1);
            const ex = d1 * Math.sin(b1 * Math.PI / 180) + d2 * Math.sin(b2 * Math.PI / 180);
            const ny = d1 * Math.cos(b1 * Math.PI / 180) + d2 * Math.cos(b2 * Math.PI / 180);
            const brg = (Math.atan2(ex, ny) * 180 / Math.PI + 360) % 360;
            if (Math.abs(brg % 1 - 0.5) < 0.05) return RETRY;
            const legs = [{ bearing: b1, dist: d1 }, { bearing: b2, dist: d2 }];
            const sgn = turn > 0 ? '+' : '-';
            const ang = 180 - ab;
            if (rng() < 0.5) {
                const fin = Math.round(brg);
                const ph = rc(rng, [
                    `A hiker walks $${d1}$ km on a bearing of $${p3(b1)}$°T, then $${d2}$ km on a bearing of $${p3(b2)}$°T. Find the bearing of the hiker from the starting point (to the nearest degree).`,
                    `A yacht sails $${d1}$ km on a bearing of $${p3(b1)}$°T and then $${d2}$ km on a bearing of $${p3(b2)}$°T. Calculate the bearing of the yacht from its starting point (to the nearest degree).`,
                    `From a starting point, a drone flies $${d1}$ km on a bearing of $${p3(b1)}$°T, then $${d2}$ km on a bearing of $${p3(b2)}$°T. Find the bearing of the drone from the starting point, to the nearest degree.`,
                ]);
                return {
                    clue: ph, answer: `${p3(fin)}°`, answerDisplay: `${p3(fin)}°T`,
                    worked: `$AE^2 = ${d1}^2 + ${d2}^2 - 2(${d1})(${d2})\\cos(${ang}°) \\Rightarrow AE = ${round(AE, 1)}$ km; $\\frac{\\sin\\theta}{${d2}} = \\frac{\\sin(${ang}°)}{${round(AE, 1)}} \\Rightarrow \\theta = ${phi}°$; bearing $= ${b1} ${sgn} ${phi} \\approx ${fin}°$`,
                    diagram: { type: 'bearing', legs, names: ['Start', 'B', 'End'] },
                };
            }
            const ph = rc(rng, [
                `A hiker walks $${d1}$ km on a bearing of $${p3(b1)}$°T and then $${d2}$ km on a bearing of $${p3(b2)}$°T. How far is the hiker from the starting point (to 1 d.p.)?`,
                `A ship sails $${d1}$ km on a bearing of $${p3(b1)}$°T, then sails $${d2}$ km on a bearing of $${p3(b2)}$°T. Find the straight-line distance from the port to the ship (to 1 d.p.).`,
                `A cyclist rides $${d1}$ km on a bearing of $${p3(b1)}$°T and then $${d2}$ km on a bearing of $${p3(b2)}$°T. Calculate the direct distance back to the start (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: String(round(AE, 1)), answerDisplay: `${round(AE, 1)} km`,
                worked: `$AE^2 = ${d1}^2 + ${d2}^2 - 2(${d1})(${d2})\\cos(${ang}°) \\Rightarrow AE = ${round(AE, 1)}$ km`,
                diagram: { type: 'bearing', legs, names: ['Start', 'B', 'End'], closing: true },
            };
        }
        const dist = diff === 'Easy' ? ri(rng, 2, 10) * 10 : ri(rng, 3, 20) * 10;
        const bearingPool = diff === 'Easy'
            ? [30, 45, 60, 120, 150, 210, 240, 300, 315, 330]
            : [20, 30, 40, 45, 55, 60, 70, 110, 120, 135, 150, 160, 200, 210, 225, 240, 250, 290, 300, 310, 315, 330, 340];
        const bearing = rc(rng, bearingPool);
        const pad3 = (n) => String(n).padStart(3, '0');
        const variant = rng();
        if (variant < 0.22) {
            // back bearing: bearing of A from B given the bearing of B from A
            const back = (bearing + 180) % 360;
            const [nA, nB] = rc(rng, [['A', 'B'], ['P', 'Q'], ['X', 'Y']]);
            return {
                clue: rc(rng, [
                    `The bearing of ${nB} from ${nA} is $${pad3(bearing)}$°T. Find the bearing of ${nA} from ${nB}.`,
                    `${nB} is on a bearing of $${pad3(bearing)}$°T from ${nA}. What is the return (back) bearing from ${nB} to ${nA}?`,
                ]),
                answer: `${pad3(back)}°`, answerDisplay: `${pad3(back)}°T`,
                worked: `${bearing < 180 ? `$${bearing} + 180 = ${back}$` : `$${bearing} - 180 = ${back}$`}, so the bearing of ${nA} from ${nB} is $${pad3(back)}$°T.`,
                diagram: { type: 'bearing', legs: [{ bearing }], names: [nA, nB], back: true },
            };
        }
        if (diff !== 'Easy' && variant < 0.45) {
            // two perpendicular legs → straight-line distance by Pythagoras
            const [ta, tb, tc] = rc(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]]);
            const k = ri(rng, 1, diff === 'Hard' ? 8 : 4) * (diff === 'Hard' ? 5 : 10);
            const d1 = ta * k, d2 = tb * k, total = tc * k;
            const turn = rng() < 0.5 ? 90 : -90;
            const b2 = (bearing + turn + 360) % 360;
            const veh = total <= 50 ? rc(rng, ['A hiker', 'A cyclist', 'A boat']) : rc(rng, ['A ship', 'A yacht', 'A plane']);
            return {
                clue: `${veh} travels $${d1}$ km on a bearing of $${pad3(bearing)}$°T, then turns and travels $${d2}$ km on a bearing of $${pad3(b2)}$°T. How far is it from its starting point?`,
                answer: String(total), answerDisplay: `${total} km`,
                worked: `The two legs are at right angles, so $d = \\sqrt{${d1}^2 + ${d2}^2} = ${total}$ km.`,
                diagram: { type: 'bearing', legs: [{ bearing, dist: d1 }, { bearing: b2, dist: d2 }], names: ['Start', 'B', 'End'], closing: true },
            };
        }
        const radians = bearing * Math.PI / 180;
        const eastward = round(dist * Math.sin(radians), 1);
        const northward = round(dist * Math.cos(radians), 1);
        const bStr = pad3(bearing);
        if (rng() < 0.5) {
            // The question asks for a distance and a direction, so the key states both.
            const ps = [
                [`A ship travels $${dist}$ km on a bearing of $${bStr}$°T. How far east or west of its starting point is it?`, ['Port', 'Ship']],
                [`From port, a vessel sails $${dist}$ km on a bearing of $${bStr}$°T. How far east or west of the port is the vessel?`, ['Port', 'Vessel']],
                [`A hiker walks $${dist}$ km on a bearing of $${bStr}$°T from the start. How far east or west of the start is the hiker?`, ['Start', 'Hiker']],
            ];
            const [ph, names] = rc(rng, ps);
            const absE = Math.abs(eastward);
            const dir = eastward >= 0 ? 'east' : 'west';
            return {
                clue: `${ph} Give the distance to 1 decimal place and the direction.`, answer: String(absE), answerDisplay: `${fixedHU(absE, 1)} km ${dir}`,
                worked: `$\\text{E/W} = ${dist} \\times \\sin(${bearing}°) = ${fixedHU(absE, 1)}$ km ${dir}`,
                diagram: { type: 'bearing', legs: [{ bearing, dist }], names, ask: 'east' },
            };
        }
        const ps = [
            [`A ship travels $${dist}$ km on a bearing of $${bStr}$°T. How far north or south of its starting point is it?`, ['Port', 'Ship']],
            [`An aircraft flies $${dist}$ km on a bearing of $${bStr}$°T from an airport. How far north or south of the airport is the plane?`, ['Airport', 'Plane']],
            [`A cyclist rides $${dist}$ km on a bearing of $${bStr}$°T from the start. How far north or south of the start is the cyclist?`, ['Start', 'Cyclist']],
        ];
        const [ph, names] = rc(rng, ps);
        const absN = Math.abs(northward);
        const dir = northward >= 0 ? 'north' : 'south';
        return {
            clue: `${ph} Give the distance to 1 decimal place and the direction.`, answer: String(absN), answerDisplay: `${fixedHU(absN, 1)} km ${dir}`,
            worked: `$\\text{N/S} = ${dist} \\times \\cos(${bearing}°) = ${fixedHU(absN, 1)}$ km ${dir}`,
            diagram: { type: 'bearing', legs: [{ bearing, dist }], names, ask: 'north' },
        };
    }

    return null;
}

// Trig side questions use a Pythagorean triple with the angle rounded to 1 d.p., so the
// side they ask for is the exact length rounded to a whole number: say so in the clue.
// (The general stated-rounding note is added in engine/postprocess.js.)
function _toNearestWhole(clue) {
    const base = clue.replace(/\s+$/, '');
    return `${/[.?!:]$/.test(base) ? base : base + '.'} Give your answer to the nearest whole number.`;
}
