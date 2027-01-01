// generators/topics/senior/std12Triangles.js — Year 12 Standard, right-angled triangles (MST-12-S1-04).
// Standard 2 takes some of these kinds in its own trigonometry topic (std12Trig.js, MST-12-S2-04).
//   Easy   — one side, one angle, one bearing
//   Medium — degrees and minutes, an unknown below the fraction line, a sentence to draw
//   Hard   — two triangles, or a length and then what it is needed for

import { mcq, pickName, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, onEdge, only, say, shown, step } from '../../shared/senior.js';
import { NEAREST, NONE, PLACES, agrees, angle, angleAnswer, atan, asin, acos, bearing, clearAngle, compassB, cos, degTex, fig, length, rightTriangle, sin, tan, theAngle, theSide, three, triangle, trueB, unitOf } from '../../shared/trig.js';
import { onBearing, triangleFrom } from '../../../core/figures.js';

const hyp = (a, b) => Math.sqrt(a * a + b * b);
const sq = (x) => round(x * x, 6);
/** Two sides that make a triangle worth drawing: neither angle under 20°. */
const legs = (rng, lo, hi, s = 1) => { const a = step(rng, lo, hi, s), b = step(rng, lo, hi, s); return a !== b && Math.min(a, b) / Math.max(a, b) > 0.37 ? [a, b] : null; };

// ── Pythagoras' theorem ─────────────────────────────────────────────────────────
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [6, 8, 10], [9, 12, 15], [12, 16, 20], [9, 40, 41], [12, 35, 37], [15, 20, 25], [10, 24, 26]];
const PYTHAGORAS = {
    Easy: [
        function hypotenuse(rng) {
            const [u, lo, hi] = unitOf(rng), L = legs(rng, lo, hi), c = L && length(hyp(...L), 1, ` ${u}`);
            return c && { clue: `Find the length of the hypotenuse, ${PLACES(1)}.`, ...c.out, worked: `$c^2 = ${L[0]}^2 + ${L[1]}^2 = ${sq(L[0]) + sq(L[1])}$, so $c = \\sqrt{${sq(L[0]) + sq(L[1])}} ${c.tex}$`, diagram: rightTriangle(rng, L[0], L[1], { adj: 'len', opp: 'len', hyp: '?' }, { unit: u, names: NONE }) };
        },
        function shorterSide(rng) {
            const [u, lo, hi] = unitOf(rng), a = ri(rng, lo, hi), c = a + ri(rng, 2, Math.max(3, a)), v = Math.sqrt(c * c - a * a), b = length(v, 1, ` ${u}`);
            return b && Math.min(a, v) / Math.max(a, v) > 0.37 ? { clue: theSide(rng), ...b.out, worked: `$b^2 = ${c}^2 - ${a}^2 = ${c * c - a * a}$, so $b = \\sqrt{${c * c - a * a}} ${b.tex}$`, diagram: rightTriangle(rng, a, v, { adj: 'len', opp: '?', hyp: 'len' }, { unit: u, names: NONE }) } : null;
        },
        function isItRight(rng) {
            const [a, b, c0] = rcFresh(rng, TRIPLES, 's12 pyth triple'), yes = rng() < 0.5, c = yes ? c0 : c0 + rc(rng, [-1, 1]);
            return c > b && a + b > c ? { clue: `A triangle has sides of ${n(a)} cm, ${n(b)} cm and ${n(c)} cm. Is it right-angled?`, ...say(yes ? 'Yes' : 'No'), worked: `$${a}^2 + ${b}^2 = ${a * a + b * b}$ and $${c}^2 = ${c * c}$. These are ${yes ? 'equal, so it is' : 'different, so it is not'} right-angled` } : null;
        },
        function ladder(rng) {
            const L = step(rng, 3, 8, 0.5), d = step(rng, 0.8, 2.2, 0.1), h = length(Math.sqrt(L * L - d * d), 1, ' m');
            return h && d / L < 0.4 ? { clue: `A ladder ${n(L)} m long leans against a wall. Its foot is ${n(d)} m from the wall. How high up the wall does it reach, ${PLACES(1)}?`, ...h.out, worked: `$h = \\sqrt{${L}^2 - ${d}^2} = \\sqrt{${round(L * L - d * d, 4)}} ${h.tex}$` } : null;
        },
        function screen(rng) {
            const [what, u, a, b, r] = rcFresh(rng, [['television screen', 'cm', 90, 160, 0.56], ['laptop screen', 'cm', 28, 38, 0.6], ['soccer field', 'm', 90, 110, 0.65], ['rectangular paddock', 'm', 120, 400, 0.7], ['basketball court', 'm', 24, 30, 0.54], ['garden bed', 'm', 3, 9, 0.6]], 's12 pyth rect'), w = ri(rng, a, b), h = Math.round(w * r) + ri(rng, -1, 1), d = length(hyp(w, h), 1, ` ${u}`);
            return d && { clue: `A ${what} is ${n(w)} ${u} long and ${n(h)} ${u} wide. Find the length of its diagonal, ${PLACES(1)}.`, ...d.out, worked: `$d = \\sqrt{${w}^2 + ${h}^2} = \\sqrt{${w * w + h * h}} ${d.tex}$` };
        },
        function whichEquation(rng) {
            const a = ri(rng, 5, 20), c = a + ri(rng, 3, 15);
            return { ...mcq(rng, `The hypotenuse of a right-angled triangle is ${n(c)} m and another side is ${n(a)} m. Which equation gives the third side $x$?`, [`$x^2 = ${c}^2 - ${a}^2$`, `$x^2 = ${c}^2 + ${a}^2$`, `$x = ${c} - ${a}$`, `$x^2 = ${a}^2 - ${c}^2$`]), worked: `The squares of the two shorter sides add to the square of the hypotenuse: $x^2 + ${a}^2 = ${c}^2$` };
        },
    ],
    Medium: [
        function roof(rng) {
            const w = 2 * step(rng, 2, 7, 0.5), s = step(rng, w / 2 + 0.5, w / 2 + 3, 0.5), v = Math.sqrt(s * s - w * w / 4), h = length(v, 2, ' m');
            return h && v / w > 0.22 && v / w < 1.2 ? { clue: `The end of a roof is an isosceles triangle. Find its height, ${PLACES(2)}.`, ...h.out, worked: `Half of the base is $${w} \\div 2 = ${w / 2}$. $h = \\sqrt{${s}^2 - ${w / 2}^2} = \\sqrt{${round(s * s - w * w / 4, 4)}} ${h.tex}$`, diagram: fig({ pts: { A: [0, 0], B: [w, 0], C: [w / 2, v], D: [w / 2, 0] }, unit: 'm', shapes: [['A', 'B', 'C']], segs: [{ of: 'CD', dash: true, label: '?' }, { of: 'AC', label: 'len', ticks: 1 }, { of: 'BC', ticks: 1 }], angles: [{ at: 'D', from: 'B', to: 'C', right: true }], dims: [{ of: 'AB' }], names: { ...NONE, D: null } }) } : null;
        },
        function shortCut(rng) {
            const L = legs(rng, 40, 300, 10), d = L && length(hyp(...L), 0), s = d && L[0] + L[1] - d.v;
            return d && { clue: `Two paths run along the edges of a rectangular park that is ${n(L[0])} m by ${n(L[1])} m. How much shorter is it to walk straight across from corner to corner, to the nearest metre?`, ...amount(s, ' m'), worked: `Across: $\\sqrt{${L[0]}^2 + ${L[1]}^2} = \\sqrt{${sq(L[0]) + sq(L[1])}} ${d.tex}$. $${L[0]} + ${L[1]} - ${d.s} = ${s}$` };
        },
        function gateBrace(rng) {
            const w = step(rng, 2.4, 4.8, 0.2), h = step(rng, 1.2, 2, 0.1), L = length(hyp(w, h), 2), p = rc(rng, [8.5, 12, 14.5, 18, 22.5]), v = L && round(L.v * p, 2);
            return L && !onEdge(L.v * p, 2) ? { clue: `A gate ${n(w)} m wide and ${n(h)} m high needs a steel brace along one diagonal. Steel costs ${cash(p)} a metre. Find the cost, rounding the length to $2$ decimal places first.`, ...cashAnswer(v), worked: `$\\sqrt{${w}^2 + ${h}^2} = \\sqrt{${round(w * w + h * h, 4)}} ${L.tex}$ m. $${L.s} \\times ${p} ${Math.abs(L.v * p - v) < 1e-9 ? '=' : '\\approx'} ${cashTex(v)}$` } : null;
        },
        function throughDoor(rng) {
            const w = step(rng, 0.76, 0.92, 0.02), h = step(rng, 2, 2.1, 0.02), d = hyp(w, h), x = round(d + rc(rng, [-0.06, -0.04, 0.04, 0.06]), 2), yes = x < d, L = length(d, 2);
            return L && Math.abs(x - d) > 0.02 ? { clue: `A doorway is ${n(w)} m wide and ${n(h)} m high. Will a square sheet of plywood with sides of ${n(x)} m fit through it on an angle?`, ...say(yes ? 'Yes' : 'No'), worked: `The diagonal of the doorway is $\\sqrt{${w}^2 + ${h}^2} ${L.tex}$ m. This is ${yes ? 'more' : 'less'} than $${x}$ m, so it ${yes ? 'fits' : 'does not fit'}` } : null;
        },
        function perimeter(rng) {
            const [u, lo, hi] = unitOf(rng), a = ri(rng, lo, hi), c = a + ri(rng, 2, Math.max(3, a)), v = Math.sqrt(c * c - a * a), b = length(v, 1), P = b && round(a + c + b.v, 1);
            return b && Math.min(a, v) / Math.max(a, v) > 0.37 ? { clue: `Find the perimeter of this triangle, ${PLACES(1)}.`, ...amount(shown(P, 1), ` ${u}`), worked: `Third side: $\\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} ${b.tex}$. $${a} + ${c} + ${b.s} = ${shown(P, 1)}$`, diagram: rightTriangle(rng, a, v, { adj: 'len', hyp: 'len' }, { unit: u, names: NONE }) } : null;
        },
        function apart(rng) {
            const t = ri(rng, 2, 4), L = legs(rng, 8, 30), D = L && L.map(v => v * t), d = L && length(hyp(...D), 1, ' km'), [a, b] = rc(rng, [['north', 'east'], ['south', 'west'], ['north', 'west'], ['south', 'east']]), what = rcFresh(rng, ['cyclists', 'boats', 'yachts', 'riders'], 's12 pyth apart');
            return d && { clue: `Two ${what} leave the same point. One travels ${a} at ${n(L[0])} km/h and the other ${b} at ${n(L[1])} km/h. How far apart are they after ${n(t)} hours, ${PLACES(1)}?`, ...d.out, worked: `Distances: $${L[0]} \\times ${t} = ${D[0]}$ km and $${L[1]} \\times ${t} = ${D[1]}$ km. $\\sqrt{${D[0]}^2 + ${D[1]}^2} ${d.tex}$` };
        },
    ],
    Hard: [
        function sharedSide(rng) {
            const h = ri(rng, 6, 20), a = ri(rng, 4, 20), b = ri(rng, 4, 20), c = Math.sqrt(h * h + a * a), C = length(c, 1), v = Math.sqrt(h * h + b * b);
            if (!C || a === b || h / Math.max(a, b) < 0.45 || h / Math.min(a, b) > 3) return null;
            const h2 = C.v * C.v - a * a, x = length(Math.sqrt(h2 + b * b), 1, ' m');                   // from the length that is printed
            return x && agrees(q => q, v, x.v, 0) ? { clue: `Two cables hold up a pole. Find the length of the cable marked ?, ${PLACES(1)}.`, ...x.out, worked: `Height of the pole: $h^2 = ${C.s}^2 - ${a}^2 = ${round(h2, 4)}$\n$x^2 = ${round(h2, 4)} + ${b}^2 = ${round(h2 + b * b, 4)}$\n$x = \\sqrt{${round(h2 + b * b, 4)}} ${x.tex}$`, diagram: fig({ pts: { A: [-a, 0], B: [b, 0], D: [0, 0], C: [0, Math.sqrt(h2)] }, unit: 'm', shapes: [['A', 'B', 'C']], segs: ['CD', { of: 'AC', label: 'len' }, { of: 'BC', label: '?' }], angles: [{ at: 'D', from: 'B', to: 'C', right: true }], dims: [{ of: 'AD' }, { of: 'BD' }], names: { ...NONE, D: null } }) } : null;
        },
        function trapezium(rng) {
            const h = ri(rng, 6, 18), t = ri(rng, 8, 24), e = ri(rng, 4, 16), s = length(hyp(h, e), 1), P = s && round(2 * t + e + h + s.v, 1), p = rc(rng, [12, 15, 18, 25]);
            return s && e / h > 0.35 && e / h < 2 ? { clue: `This paddock is a trapezium with two right angles. Fencing costs ${cash(p)} a metre. Find the cost of fencing it, rounding the unknown side to $1$ decimal place first.`, ...cashAnswer(round(P * p, 2)), worked: `Unknown side: $\\sqrt{${h}^2 + (${t + e} - ${t})^2} = \\sqrt{${h * h + e * e}} ${s.tex}$ m\nPerimeter: $${t} + ${h} + ${t + e} + ${s.s} = ${shown(P, 1)}$ m\n$${shown(P, 1)} \\times ${p} = ${cashTex(round(P * p, 2))}$`, diagram: fig({ pts: { A: [0, 0], B: [t + e, 0], C: [t, h], D: [0, h] }, unit: 'm', shapes: [['A', 'B', 'C', 'D']], segs: [{ of: 'AB', label: 'len' }, { of: 'CD', label: 'len' }, { of: 'AD', label: 'len' }], angles: [{ at: 'A', from: 'B', to: 'D', right: true }, { at: 'D', from: 'A', to: 'C', right: true }], names: { ...NONE, D: null } }) } : null;
        },
        function twoBuildings(rng) {
            const a = ri(rng, 18, 45), b = a - ri(rng, 6, 14), d = ri(rng, 12, 40), c = length(hyp(a - b, d), 1), k = ri(rng, 4, 9), T = c && round(c.v * k, 1);
            return c && { clue: `Two buildings are ${n(a)} m and ${n(b)} m high and stand ${n(d)} m apart on level ground. ${n(k)} equal cables join the tops of the buildings. Find the total length of cable, rounding each cable to $1$ decimal place first.`, ...amount(shown(T, 1), ' m'), worked: `Difference in height: $${a} - ${b} = ${a - b}$ m\nEach cable: $\\sqrt{${a - b}^2 + ${d}^2} = \\sqrt{${(a - b) ** 2 + d * d}} ${c.tex}$ m\n$${k} \\times ${c.s} = ${shown(T, 1)}$` };
        },
        function slidingLadder(rng) {
            const [a, h, L] = rc(rng, [[0.7, 2.4, 2.5], [1.5, 3.6, 3.9], [1, 2.4, 2.6], [1.4, 4.8, 5], [1.6, 3, 3.4], [2, 4.8, 5.2], [1.2, 3.5, 3.7]]), x = step(rng, 0.2, 0.8, 0.1), e = round(a + x, 1), h2 = length(Math.sqrt(L * L - e * e), 2), d = h2 && round(h - h2.v, 2);
            return h2 && d > 0.05 ? { clue: `A ladder ${n(L)} m long leans against a wall with its foot ${n(a)} m from the wall. The foot slides ${n(x)} m further out. How far does the top slide down, ${PLACES(2)}?`, ...amount(shown(d, 2), ' m'), worked: `First height: $\\sqrt{${L}^2 - ${a}^2} = ${h}$ m\nNew height: $\\sqrt{${L}^2 - ${e}^2} ${h2.tex}$ m\n$${h} - ${h2.s} = ${shown(d, 2)}$ m` } : null;
        },
        function squareFromDiagonal(rng) {
            const d = ri(rng, 7, 60), x = Math.sqrt(d * d / 2), X = length(x, 2), P = X && length(4 * X.v, 1, ' cm');
            return P && agrees(q => 4 * q, x, X.v, 1) ? { clue: `The diagonal of a square is ${n(d)} cm long. Find the perimeter of the square, ${PLACES(1)}.`, ...P.out, worked: `$x^2 + x^2 = ${d}^2$, so $x^2 = ${d * d} \\div 2 = ${d * d / 2}$\n$x = \\sqrt{${d * d / 2}} ${X.tex}$ cm\n$4 \\times ${X.s} ${P.tex}$` } : null;
        },
        function isoscelesArea(rng) {
            const w = 2 * ri(rng, 4, 14), s = w / 2 + ri(rng, 2, 12), v = Math.sqrt(s * s - w * w / 4), h = length(v, 2), A = h && round(w * h.v / 2, 1);
            return h && v / w > 0.3 && v / w < 1.3 && !onEdge(w * h.v / 2, 1) && agrees(q => w * q / 2, v, h.v, 1) ? { clue: `Find the area of this isosceles triangle, ${PLACES(1)}.`, ...amount(shown(A, 1), ' cm²'), worked: `Half of the base is $${w} \\div 2 = ${w / 2}$\n$h = \\sqrt{${s}^2 - ${w / 2}^2} = \\sqrt{${s * s - w * w / 4}} ${h.tex}$\n$A = \\frac{1}{2} \\times ${w} \\times ${h.s} ${Math.abs(w * h.v / 2 - A) < 1e-9 ? '=' : '\\approx'} ${shown(A, 1)}$`, diagram: fig({ pts: { A: [0, 0], B: [w, 0], C: [w / 2, v] }, unit: 'cm', shapes: [['A', 'B', 'C']], segs: [{ of: 'AC', label: 'len', ticks: 1 }, { of: 'BC', ticks: 1 }, { of: 'AB', label: 'len' }], names: NONE }) } : null;
        },
    ],
};

// ── Sides and angles with trigonometry ──────────────────────────────────────────
const RATIO = { sin: ['opp', 'hyp', sin, asin], cos: ['adj', 'hyp', cos, acos], tan: ['opp', 'adj', tan, atan] };
const WORDS = { opp: 'opposite', adj: 'adjacent', hyp: 'hypotenuse' };
/** The sides of a right-angled triangle from the angle θ and one of them. */
const sidesFrom = (th, k, v) => { const h = k === 'hyp' ? v : k === 'opp' ? v / sin(th) : v / cos(th); return { hyp: h, opp: h * sin(th), adj: h * cos(th) }; };
/** Find the side above (or below) the line in sin, cos or tan. */
function sideKind(rng, { minutes, below }) {
    const f = rc(rng, below ? ['sin', 'cos', 'tan'] : ['sin', 'cos', 'tan', 'tan']), [top, bottom, F] = RATIO[f], th = angle(rng, 24, 64, minutes), [u, lo, hi] = unitOf(rng), k = ri(rng, lo, hi);
    const S = sidesFrom(th, below ? top : bottom, k), x = length(below ? k / F(th) : k * F(th), 1, ` ${u}`), show = { A: minutes ? 'min' : 'deg', [below ? top : bottom]: 'len', [below ? bottom : top]: '?' };
    return x && { clue: theSide(rng), ...x.out, worked: below ? `$\\${f} ${degTex(th)} = \\frac{${k}}{x}$, so $x = \\frac{${k}}{\\${f} ${degTex(th)}} ${x.tex}$` : `$\\${f} ${degTex(th)} = \\frac{x}{${k}}$, so $x = ${k} \\times \\${f} ${degTex(th)} ${x.tex}$`, diagram: rightTriangle(rng, S.adj, S.opp, show, { unit: u, names: NONE }) };
}
function angleKind(rng, minutes) {
    const f = rc(rng, ['sin', 'cos', 'tan']), [top, bottom, , inv] = RATIO[f], [u, lo, hi] = unitOf(rng), b = ri(rng, lo, hi), a = f === 'tan' ? ri(rng, lo, hi) : ri(rng, Math.ceil(b * 0.4), b - 1), th = inv(a / b);
    if (th < 22 || th > 66 || !clearAngle(th, minutes)) return null;
    const S = sidesFrom(th, bottom, b), A = angleAnswer(th, minutes);
    return { clue: theAngle(rng, minutes), ...A.out, worked: `$\\${f} \\theta = \\frac{${a}}{${b}}$, so $\\theta = \\${f}^{-1}\\left(\\frac{${a}}{${b}}\\right) ${A.eq} ${A.tex}$`, diagram: rightTriangle(rng, S.adj, S.opp, { A: 'θ', [top]: 'len', [bottom]: 'len' }, { unit: u, names: NONE }) };
}
const TRIG = {
    Easy: [
        function findSide(rng) { return sideKind(rng, {}); },
        function findAngle(rng) { return angleKind(rng, false); },
        function whichRatio(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), [top, bottom] = RATIO[f], th = ri(rng, 26, 62), k = ri(rng, 6, 30), S = sidesFrom(th, bottom, k);
            return { ...mcq(rng, 'Which equation can be used to find $x$?', [`$\\${f} ${th}^\\circ = \\frac{x}{${k}}$`, ...Object.keys(RATIO).filter(g => g !== f).map(g => `$\\${g} ${th}^\\circ = \\frac{x}{${k}}$`), `$\\${f} ${th}^\\circ = \\frac{${k}}{x}$`]), worked: `The sides are the ${WORDS[top]} and the ${WORDS[bottom]}, so use $\\${f} \\theta = \\frac{\\text{${WORDS[top]}}}{\\text{${WORDS[bottom]}}}$`, diagram: rightTriangle(rng, S.adj, S.opp, { A: 'deg', [top]: 'x', [bottom]: 'len' }, { unit: 'm', names: NONE }) };
        },
        function toMinutes(rng) {
            const d = ri(rng, 12, 84), m = ri(rng, 4, 56), dec = round(d + m / 60 + (rng() - 0.5) * 0.004, 3), v = Math.round((dec - d) * 60);
            return onEdge((dec - d) * 60, 0) ? null : { clue: `A calculator shows an angle of $${dec}^\\circ$. Write it in degrees and minutes, to the nearest minute.`, ...angleAnswer(dec, true).out, worked: `$${round(dec - d, 3)} \\times 60 ${eq(round(dec - d, 3) * 60, v)} ${v}$ minutes, so the angle is $${degTex(d + v / 60)}$` };
        },
        function fromRatio(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), v = step(rng, 0.2, f === 'tan' ? 2.4 : 0.95, 0.05), th = RATIO[f][3](v), A = angleAnswer(th);
            return clearAngle(th) && A.eq !== '=' ? { clue: `Find the acute angle $\\theta$ if $\\${f} \\theta = ${v}$, ${NEAREST(false)}.`, ...A.out, worked: `$\\theta = \\${f}^{-1}(${v}) ${A.eq} ${A.tex}$` } : null;
        },
        function ratioOf(rng) {
            const [a, b, c] = rcFresh(rng, TRIPLES.filter(t => t[0] / t[1] > 0.4), 's12 trig ratio'), f = rc(rng, ['sin', 'cos', 'tan']), L = { opp: a, adj: b, hyp: c }, [top, bottom] = RATIO[f];
            return { clue: `Write $\\${f} \\theta$ as a fraction.`, answer: `${L[top]}/${L[bottom]}`, answerDisplay: `$\\frac{${L[top]}}{${L[bottom]}}$`, worked: `$\\${f} \\theta = \\frac{\\text{${WORDS[top]}}}{\\text{${WORDS[bottom]}}} = \\frac{${L[top]}}{${L[bottom]}}$`, diagram: rightTriangle(rng, b, a, { A: 'θ', opp: 'len', adj: 'len', hyp: 'len' }, { unit: '', names: NONE }) };
        },
    ],
    Medium: [
        function sideWithMinutes(rng) { return sideKind(rng, { minutes: true }); },
        function sideBelow(rng) { return sideKind(rng, { below: true, minutes: rng() < 0.5 }); },
        function angleToMinute(rng) { return angleKind(rng, true); },
        function guyWire(rng) {
            const h = step(rng, 6, 30, 0.5), th = angle(rng, 48, 70, true), L = length(h / sin(th), 1, ' m');
            return L && { clue: `A wire runs from the top of a mast ${n(h)} m high to the ground. It makes an angle of $${degTex(th)}$ with the ground. Find the length of the wire, ${PLACES(1)}.`, ...L.out, worked: `$\\sin ${degTex(th)} = \\frac{${h}}{x}$, so $x = \\frac{${h}}{\\sin ${degTex(th)}} ${L.tex}$` };
        },
        function ramp(rng) {
            const r = step(rng, 0.3, 1.4, 0.05), d = step(rng, 4, 16, 0.5), th = atan(r / d), A = angleAnswer(th, true);
            return th > 3 && clearAngle(th, true) ? { clue: `A ramp rises ${n(r)} m over a horizontal distance of ${n(d)} m. Find the angle it makes with the ground, ${NEAREST(true)}.`, ...A.out, worked: `$\\theta = \\tan^{-1}\\left(\\frac{${r}}{${d}}\\right) ${A.eq} ${A.tex}$` } : null;
        },
        function ladderAngle(rng) {
            const L = step(rng, 3, 7, 0.5), d = step(rng, 0.6, 2, 0.1), th = acos(d / L), A = angleAnswer(th), ok = A.v >= 70 && A.v <= 80;
            return clearAngle(th) && th > 58 && th < 85 ? { clue: `A ladder ${n(L)} m long leans against a wall with its foot ${n(d)} m from the wall. It is safe when its angle with the ground is from $70^\\circ$ to $80^\\circ$. Find its angle, ${NEAREST(false)}. Is it safe?`, ...say(`$${A.tex}$, ${ok ? 'yes' : 'no'}`), worked: `$\\theta = \\cos^{-1}\\left(\\frac{${d}}{${L}}\\right) ${A.eq} ${A.tex}$. This is ${ok ? 'between' : 'not between'} $70^\\circ$ and $80^\\circ$` } : null;
        },
        function bothAngles(rng) {
            const L = legs(rng, 5, 24), th = L && atan(L[1] / L[0]), A = L && angleAnswer(Math.min(th, 90 - th)), [o, a] = L ? [Math.min(...L), Math.max(...L)] : [];
            return L && clearAngle(th) ? { clue: `Find the size of the smallest angle in this triangle, ${NEAREST(false)}.`, ...A.out, worked: `The smallest angle is opposite the shortest side. $\\theta = \\tan^{-1}\\left(\\frac{${o}}{${a}}\\right) ${A.eq} ${A.tex}$`, diagram: rightTriangle(rng, L[0], L[1], { adj: 'len', opp: 'len' }, { unit: 'cm', names: NONE }) } : null;
        },
    ],
    Hard: [
        function twoTriangles(rng) {
            const a = ri(rng, 8, 30), A = ri(rng, 35, 62), h = a * tan(A), H = length(h, 2), b = ri(rng, 8, 40), th = H && atan(H.v / b), B = H && angleAnswer(th);
            return H && a !== b && th > 25 && th < 68 && clearAngle(th) && agrees(q => atan(q / b), h, H.v, 0) ? { clue: `Find the size of the angle marked θ, ${NEAREST(false)}.`, ...B.out, worked: `Shared side: $h = ${a} \\times \\tan ${A}^\\circ ${H.tex}$ m\n$\\tan \\theta = \\frac{${H.s}}{${b}}$\n$\\theta = \\tan^{-1}\\left(\\frac{${H.s}}{${b}}\\right) ${B.eq} ${B.tex}$`, diagram: fig({ pts: { A: [-a, 0], B: [b, 0], D: [0, 0], C: [0, h] }, unit: 'm', shapes: [['A', 'B', 'C']], segs: ['CD'], angles: [{ at: 'D', from: 'B', to: 'C', right: true }, { at: 'A', from: 'B', to: 'C' }, { at: 'B', from: 'A', to: 'C', label: 'θ' }], dims: [{ of: 'AD' }, { of: 'BD' }], names: { ...NONE, D: null } }) } : null;
        },
        function isosceles(rng) {
            const s = ri(rng, 6, 30), V = 2 * ri(rng, 22, 55), x = s * sin(V / 2), X = length(x, 2), b = X && length(2 * X.v, 1, ' cm');
            return b && agrees(q => 2 * q, x, X.v, 1) ? { clue: `Find the base of this isosceles triangle, ${PLACES(1)}.`, ...b.out, worked: `Cut it in half to make a right angle: $${V}^\\circ \\div 2 = ${V / 2}^\\circ$\nHalf of the base: $${s} \\times \\sin ${V / 2}^\\circ ${X.tex}$\n$2 \\times ${X.s} ${b.tex}$`, diagram: triangle(rng, triangleFrom({ a: s, b: s, C: V }), { a: 'len', b: 'len', c: '?', C: 'deg' }, { unit: 'cm', names: NONE }) } : null;
        },
        function perimeter(rng) {
            const h = ri(rng, 10, 60), th = ri(rng, 26, 64), a = length(h * cos(th), 1), o = length(h * sin(th), 1), P = a && o && round(h + a.v + o.v, 1);
            return a && o && { clue: `Find the perimeter of this triangle, rounding each side to $1$ decimal place.`, ...amount(shown(P, 1), ' m'), worked: `$${h} \\times \\cos ${th}^\\circ ${a.tex}$\n$${h} \\times \\sin ${th}^\\circ ${o.tex}$\n$${h} + ${a.s} + ${o.s} = ${shown(P, 1)}$`, diagram: rightTriangle(rng, h * cos(th), h * sin(th), { A: 'deg', hyp: 'len' }, { unit: 'm', names: NONE }) };
        },
        function areaOf(rng) {
            const a = ri(rng, 6, 40), th = angle(rng, 28, 62, true), o = a * tan(th), O = length(o, 2), v = O && a * O.v / 2;
            return O && !onEdge(v, 0) && agrees(q => a * q / 2, o, O.v, 0) ? { clue: 'Find the area of this triangle, to the nearest square metre.', ...amount(Math.round(v), ' m²'), worked: `Height: $\\tan ${degTex(th)} = \\frac{h}{${a}}$\n$h = ${a} \\times \\tan ${degTex(th)} ${O.tex}$\n$A = \\frac{1}{2} \\times ${a} \\times ${O.s} ${eq(v, Math.round(v))} ${Math.round(v)}$`, diagram: rightTriangle(rng, a, o, { A: 'min', adj: 'len' }, { unit: 'm', names: NONE }) } : null;
        },
        function twoSlopes(rng) {
            const p = 50 * ri(rng, 4, 20), q = 50 * ri(rng, 4, 20), a = ri(rng, 5, 16), b = ri(rng, 5, 16), x = length(p * sin(a), 1), y = length(q * sin(b), 1), v = x && y && round(x.v + y.v, 1);
            return v && a !== b && p !== q && !Number.isInteger(v) && !onEdge(v, 0) && Math.round(v) === Math.round(p * sin(a) + q * sin(b)) ? { clue: `${pickName(rng)} walks ${n(p)} m up a track that slopes at $${a}^\\circ$, then ${n(q)} m up a track that slopes at $${b}^\\circ$. How much height is gained altogether, to the nearest metre?`, ...amount(Math.round(v), ' m'), worked: `First track: $${p} \\times \\sin ${a}^\\circ ${x.tex}$ m\nSecond track: $${q} \\times \\sin ${b}^\\circ ${y.tex}$ m\n$${x.s} + ${y.s} \\approx ${Math.round(v)}$ m` } : null;
        },
        function diagonals(rng) {
            const L = legs(rng, 5, 24), [l, w] = L ? [Math.max(...L), Math.min(...L)] : [], th = L && atan(w / l), a = L && atan(l / w).toFixed(2), v = L && Math.round(2 * th);
            return L && !onEdge(2 * th, 0) && !Number.isInteger(round(180 - 2 * a, 6)) && v < 85 ? { clue: `The diagonals of a rectangle ${n(l)} cm by ${n(w)} cm are drawn. Find the acute angle between them, ${NEAREST(false)}.`, answer: `${v}°`, answerDisplay: `$${v}^\\circ$`, worked: `Angle between a diagonal and the shorter side: $\\tan^{-1}\\left(\\frac{${l}}{${w}}\\right) \\approx ${a}^\\circ$\nThe diagonals cut each other in half, so they make an isosceles triangle on the shorter side\nIts third angle is $180^\\circ - 2 \\times ${a}^\\circ \\approx ${v}^\\circ$` } : null;
        },
    ],
};

// ── Elevation, depression and bearings ──────────────────────────────────────────
const TALL = [['tree', 8, 35], ['tower', 25, 90], ['flagpole', 6, 15], ['building', 20, 80], ['cliff', 20, 90], ['lighthouse', 15, 45], ['wind turbine', 60, 110]];
const [N, E, S, W] = ['north', 'east', 'south', 'west'];
const PLACES_AT = [['A', 'B'], ['P', 'Q'], ['X', 'Y'], ['K', 'L']];
/** Two points with a north line at each one named. */
const leg = (b, names, more = {}) => fig({ pts: { A: [0, 0], B: onBearing([0, 0], 10, b) }, segs: ['AB'], dots: ['A', 'B'], north: ['A'], names: { A: names[0], B: names[1] }, ...more });
const PRACTICAL = {
    Easy: [
        function height(rng) {
            const [what, lo, hi] = rcFresh(rng, TALL, 's12 trig tall'), th = ri(rng, 24, 62), d = Math.round(ri(rng, lo, hi) / tan(th)), h = length(d * tan(th), 1, ' m');
            return h && d > 4 ? { clue: `From a point on level ground ${n(d)} m from the foot of a ${what}, the angle of elevation of its top is $${th}^\\circ$. Find the height of the ${what}, ${PLACES(1)}.`, ...h.out, worked: `$\\tan ${th}^\\circ = \\frac{h}{${d}}$, so $h = ${d} \\times \\tan ${th}^\\circ ${h.tex}$` } : null;
        },
        function depressionAngle(rng) {
            const th = ri(rng, 14, 58), h = ri(rng, 20, 60), d = h / tan(th);
            return { clue: 'The dashed line is horizontal. What is the angle of depression of the boat B from the top of the cliff T?', answer: `${th}°`, answerDisplay: `$${th}^\\circ$`, worked: `The horizontal lines are parallel, so the alternate angles are equal: $${th}^\\circ$`, diagram: fig({ pts: { T: [0, h], B: [d, 0], F: [0, 0], H: [Math.min(d, h * 1.4), h] }, shapes: [['F', 'B', 'T']], segs: [{ of: 'TH', dash: true }], angles: [{ at: 'F', from: 'B', to: 'T', right: true }, { at: 'B', from: 'F', to: 'T' }, { at: 'T', from: 'H', to: 'B', label: '?' }], names: { F: null, H: null } }) };
        },
        function trueToCompass(rng) {
            const b = bearing(rng);
            return { clue: `Write the true bearing ${trueB(b)} as a compass bearing.`, ...say(compassB(b)), worked: b < 90 ? `It is between north and east, $${b}^\\circ$ from north` : b < 180 ? `It is $180^\\circ - ${b}^\\circ = ${180 - b}^\\circ$ from south, towards east` : b < 270 ? `It is $${b}^\\circ - 180^\\circ = ${b - 180}^\\circ$ from south, towards west` : `It is $360^\\circ - ${b}^\\circ = ${360 - b}^\\circ$ from north, towards west` };
        },
        function compassToTrue(rng) {
            const b = bearing(rng);
            return { clue: `Write the compass bearing ${compassB(b)} as a true bearing.`, ...say(trueB(b)), worked: b < 90 ? `It is $${b}^\\circ$ clockwise from north, written with three figures: ${trueB(b)}` : b < 180 ? `Clockwise from north: $180^\\circ - ${180 - b}^\\circ = ${b}^\\circ$` : b < 270 ? `Clockwise from north: $180^\\circ + ${b - 180}^\\circ = ${b}^\\circ$` : `Clockwise from north: $360^\\circ - ${360 - b}^\\circ = ${b}^\\circ$` };
        },
        function readBearing(rng) {
            const b = 270 + ri(rng, 22, 68), east = rng() < 0.5, B = east ? 180 - (b - 270) : b, names = rc(rng, PLACES_AT);
            const d = east ? leg(B, names, { pts: { A: [0, 0], B: onBearing([0, 0], 10, B), S: [0, -5] }, segs: ['AB', { of: 'AS', dash: true }], names: { A: names[0], B: names[1], S: null }, angles: [{ at: 'A', from: 'S', to: 'B' }] }) : leg(B, names, { angles: [{ at: 'A', from: 'N', to: 'B' }] });
            return { clue: `Write the true bearing of ${names[1]} from ${names[0]}.`, ...say(trueB(B)), worked: east ? `Measure clockwise from north: $180^\\circ - ${180 - B}^\\circ = ${B}^\\circ$` : `Measure clockwise from north: $360^\\circ - ${360 - B}^\\circ = ${B}^\\circ$`, diagram: d };
        },
        function backBearing(rng) {
            const b = bearing(rng), names = rc(rng, PLACES_AT);
            return { clue: `The bearing of ${names[1]} from ${names[0]} is ${trueB(b)}. Find the bearing of ${names[0]} from ${names[1]}.`, ...say(trueB(b + 180)), worked: `The opposite direction is $180^\\circ$ away: $${b}^\\circ ${b < 180 ? '+' : '-'} 180^\\circ = ${three(b + 180) * 1}^\\circ$, which is ${trueB(b + 180)}` };
        },
    ],
    Medium: [
        function shadow(rng) {
            const [what, lo, hi] = rcFresh(rng, TALL, 's12 trig shadow'), h = ri(rng, lo, hi), d = Math.round(h * rc(rng, [0.7, 0.9, 1.3, 1.6, 2])), th = atan(h / d), A = angleAnswer(th, true);
            return clearAngle(th, true) ? { clue: `A ${what} ${n(h)} m high casts a shadow ${n(d)} m long. Find the angle of elevation of the sun, ${NEAREST(true)}.`, ...A.out, worked: `$\\tan \\theta = \\frac{${h}}{${d}}$, so $\\theta = \\tan^{-1}\\left(\\frac{${h}}{${d}}\\right) ${A.eq} ${A.tex}$` } : null;
        },
        function eyeLevel(rng) {
            const [what, lo, hi] = rcFresh(rng, TALL.filter(t => t[1] < 26), 's12 trig eye'), e = step(rng, 1.5, 1.8, 0.05), th = angle(rng, 22, 55, true), d = Math.round(ri(rng, lo, hi) / tan(th)), x = length(d * tan(th), 1), H = x && round(x.v + e, 2), v = H && round(H, 1), name = pickName(rng);
            return x && d > 5 && !onEdge(d * tan(th) + e, 1) && round(d * tan(th) + e, 1) === v && !onEdge(H, 1) ? { clue: `${name} stands ${n(d)} m from a ${what} on level ground. The angle of elevation of its top from eye level, ${n(e)} m above the ground, is $${degTex(th)}$. Find the height of the ${what}, ${PLACES(1)}.`, ...amount(shown(v, 1), ' m'), worked: `Above eye level: $${d} \\times \\tan ${degTex(th)} ${x.tex}$. $${x.s} + ${e} ${Math.abs(H - v) < 1e-9 ? '=' : '\\approx'} ${shown(v, 1)}$` } : null;
        },
        function boatFromCliff(rng) {
            const h = ri(rng, 25, 120), th = angle(rng, 12, 40, true), d = length(h / tan(th), 0, ' m');
            return d && { clue: `From the top of a cliff ${n(h)} m high, the angle of depression of a boat is $${degTex(th)}$. How far is the boat from the foot of the cliff, to the nearest metre?`, ...d.out, worked: `$\\tan ${degTex(th)} = \\frac{${h}}{d}$, so $d = \\frac{${h}}{\\tan ${degTex(th)}} ${d.tex}$` };
        },
        function howFarEast(rng) {
            const b = bearing(rng), d = ri(rng, 12, 90), a = b < 90 ? b : b < 180 ? 180 - b : b < 270 ? b - 180 : 360 - b, ns = b < 90 || b > 270 ? N : S, ew = b < 180 ? E : W, y = rng() < 0.5, x = length(d * (y ? cos(a) : sin(a)), 1, ' km'), what = rcFresh(rng, ['ship', 'plane', 'yacht', 'helicopter'], 's12 bearing craft');
            return x && { clue: `A ${what} travels ${n(d)} km on a bearing of ${trueB(b)}. How far ${y ? ns : ew} of its starting point is it, ${PLACES(1)}?`, ...x.out, worked: `The path makes an angle of $${a}^\\circ$ with the ${ns} direction. $${d} \\times \\${y ? 'cos' : 'sin'} ${a}^\\circ ${x.tex}$`, diagram: leg(b, ['A', 'B'], { pts: { A: [0, 0], B: onBearing([0, 0], d, b) }, unit: 'km', segs: [{ of: 'AB', label: 'len' }], angles: [{ at: 'A', from: 'N', to: 'B', turn: -1 }] }) };
        },
        function bearingOfFinish(rng) {
            const L = legs(rng, 5, 40), ns = rc(rng, [N, S]), ew = rc(rng, [E, W]), th = L && atan(L[1] / L[0]), t = L && Math.round(th), b = ns === N ? (ew === E ? t : 360 - t) : (ew === E ? 180 - t : 180 + t), name = pickName(rng);
            return L && clearAngle(th) ? { clue: `${name} rides ${n(L[0])} km ${ns} and then ${n(L[1])} km ${ew}. Find the true bearing of the finish from the start, ${NEAREST(false)}.`, ...say(trueB(b)), worked: `Angle from ${ns}: $\\tan^{-1}\\left(\\frac{${L[1]}}{${L[0]}}\\right) \\approx ${t}^\\circ$. ${ns === N && ew === E ? `The bearing is ${trueB(b)}` : `$${ns === N ? 360 : 180}^\\circ ${(ns === S && ew === W) ? '+' : '-'} ${t}^\\circ = ${b}^\\circ$`}` } : null;
        },
        function depressionTo(rng) {
            const h = ri(rng, 20, 90), d = ri(rng, 30, 200), th = atan(h / d), A = angleAnswer(th, true), from = rcFresh(rng, ['lookout', 'lighthouse', 'tower', 'balcony'], 's12 depression from');
            return th > 10 && clearAngle(th, true) ? { clue: `A car is parked ${n(d)} m from the foot of a ${from}. Find its angle of depression from a point ${n(h)} m up the ${from}, ${NEAREST(true)}.`, ...A.out, worked: `The angle of depression equals the angle of elevation from the car. $\\theta = \\tan^{-1}\\left(\\frac{${h}}{${d}}\\right) ${A.eq} ${A.tex}$` } : null;
        },
    ],
    Hard: [
        function onTop(rng) {
            const d = ri(rng, 20, 60), a = ri(rng, 28, 48), b = a + ri(rng, 5, 12), lo = length(d * tan(a), 2), hi = length(d * tan(b), 2), v = lo && hi && round(hi.v - lo.v, 2), x = v && round(v, 1);
            return x && !onEdge(v, 1) && x === round(d * (tan(b) - tan(a)), 1) ? { clue: `A flagpole stands on top of a building. From a point ${n(d)} m from the building, the angles of elevation of the bottom and top of the flagpole are $${a}^\\circ$ and $${b}^\\circ$. Find the height of the flagpole, ${PLACES(1)}.`, ...amount(shown(x, 1), ' m'), worked: `Top: $${d} \\times \\tan ${b}^\\circ ${hi.tex}$\nBottom: $${d} \\times \\tan ${a}^\\circ ${lo.tex}$\n$${hi.s} - ${lo.s} = ${shown(v, 2)}$, which is $${shown(x, 1)}$ m to 1 decimal place` } : null;
        },
        function twoBoats(rng) {
            const h = ri(rng, 40, 120), a = ri(rng, 32, 55), b = a - ri(rng, 9, 18), p = length(h / tan(a), 1), q = length(h / tan(b), 1), v = p && q && round(q.v - p.v, 1);
            return v && !onEdge(v, 0) && Math.round(v) === Math.round(h / tan(b) - h / tan(a)) ? { clue: `From the top of a cliff ${n(h)} m high, the angles of depression of two boats in a line with the cliff are $${a}^\\circ$ and $${b}^\\circ$. How far apart are the boats, to the nearest metre?`, ...amount(Math.round(v), ' m'), worked: `Nearer boat: $\\frac{${h}}{\\tan ${a}^\\circ} ${p.tex}$ m\nFurther boat: $\\frac{${h}}{\\tan ${b}^\\circ} ${q.tex}$ m\n$${q.s} - ${p.s} ${Number.isInteger(v) ? '=' : '\\approx'} ${Math.round(v)}$ m` } : null;
        },
        function wayHome(rng) {
            const L = legs(rng, 5, 40), ns = rc(rng, [N, S]), ew = rc(rng, [E, W]), th = L && atan(L[1] / L[0]), t = L && Math.round(th), out = ns === N ? (ew === E ? t : 360 - t) : (ew === E ? 180 - t : 180 + t), d = L && length(hyp(...L), 1);
            return d && clearAngle(th) ? { clue: `A boat sails ${n(L[0])} km ${ns} and then ${n(L[1])} km ${ew}. Find the distance, ${PLACES(1)}, and the true bearing, ${NEAREST(false)}, that take it straight back to the start.`, ...say(`$${d.s}$ km on a bearing of ${trueB(out + 180)}`), worked: `Distance: $\\sqrt{${L[0]}^2 + ${L[1]}^2} ${d.tex}$ km\nAngle from the ${ns} line: $\\tan^{-1}\\left(\\frac{${L[1]}}{${L[0]}}\\right) \\approx ${t}^\\circ$\nThe way back points ${ns === N ? S : N} and ${ew === E ? W : E}: ${compassB(out + 180)}, which is ${trueB(out + 180)}` } : null;
        },
        function rightAngleTurn(rng) {
            const b = bearing(rng), turn = rc(rng, [90, -90]), L = legs(rng, 6, 40), d = L && length(hyp(...L), 1, ' km'), P = [0, 0], Q = L && onBearing(P, L[0], b), R = L && onBearing(Q, L[1], b + turn);
            return d && { clue: `A plane flies ${n(L[0])} km from P to Q on a bearing of ${trueB(b)}, then ${n(L[1])} km from Q to R on a bearing of ${trueB(b + turn)}. Show that the angle at Q is a right angle, and find how far R is from P, ${PLACES(1)}.`, ...d.out, worked: `The bearing back from Q to P is ${trueB(b + 180)}\nThe bearings from Q differ by $90^\\circ$, so the angle at Q is a right angle\n$PR = \\sqrt{${L[0]}^2 + ${L[1]}^2} ${d.tex}$ km`, diagram: fig({ pts: { P, Q, R }, unit: 'km', segs: [{ of: 'PQ', label: 'len' }, { of: 'QR', label: 'len' }, { of: 'PR', dash: true }], north: ['P', 'Q'], dots: ['P', 'Q', 'R'] }) };
        },
        function climb(rng) {
            const v = 10 * ri(rng, 24, 48), th = angle(rng, 5, 12, true), t = rc(rng, [2, 3, 5, 6]), d = v * t / 60, h = length(d * sin(th) * 1000, 0, ' m');
            return Number.isInteger(d) && h ? { clue: `A plane climbs in a straight line at $${degTex(th)}$ to the horizontal, at a speed of ${n(v)} km/h. How many metres does it climb in ${n(t)} minutes, to the nearest metre?`, answer: h.s, answerDisplay: `${n(h.s)} m`, worked: `Distance flown: $${v} \\times \\frac{${t}}{60} = ${d}$ km, which is $${d * 1000}$ m\n$\\sin ${degTex(th)} = \\frac{h}{${d * 1000}}$\n$h = ${d * 1000} \\times \\sin ${degTex(th)} ${h.tex}$` } : null;
        },
        function twoLegs(rng) {
            const a = ri(rng, 12, 70), b = ri(rng, 12, 70), p = ri(rng, 10, 50), q = ri(rng, 10, 50), x = length(p * cos(a), 2), y = length(q * cos(b), 2), v = x && y && round(x.v + y.v, 2), r = v && round(v, 1);
            return r && a !== b && !onEdge(v, 1) && r === round(p * cos(a) + q * cos(b), 1) ? { clue: `A ship sails ${n(p)} km on a bearing of ${trueB(a)}, then ${n(q)} km on a bearing of ${trueB(360 - b)}. How far north of its starting point is it, ${PLACES(1)}?`, ...amount(shown(r, 1), ' km'), worked: `First leg: $${p} \\times \\cos ${a}^\\circ ${x.tex}$ km north\nSecond leg: $360^\\circ - ${360 - b}^\\circ = ${b}^\\circ$ from north, so $${q} \\times \\cos ${b}^\\circ ${y.tex}$ km north\n$${x.s} + ${y.s} = ${shown(v, 2)}$, which is $${shown(r, 1)}$ km to 1 decimal place` } : null;
        },
    ],
};
/** Standard 2 meets these ideas again, without the simplest of them. */
export const RIGHT_2 = merged(
    only(PYTHAGORAS, 'roof', 'gateBrace', 'sharedSide', 'slidingLadder'),
    only(TRIG, 'findSide', 'findAngle', 'toMinutes', 'whichRatio', 'sideWithMinutes', 'sideBelow', 'angleToMinute', 'twoTriangles', 'isosceles'),
    only(PRACTICAL, 'height', 'depressionAngle', 'shadow', 'eyeLevel', 'boatFromCliff', 'onTop', 'twoBoats', 'climb'),
);
export const TRIANGLES_1 = { pythagoras: PYTHAGORAS, trig: TRIG, practical: PRACTICAL };
