// generators/topics/senior/std12Trig.js — Year 12 Standard 2, trigonometry (MST-12-S2-04).
// The sine rule, the cosine rule, the area rule, and bearings and compass surveys. Right-angled
// triangles come from std12Triangles.js. The syllabus leaves out the ambiguous case, so a question
// whose sine-rule angle is obtuse says so. Each drawing is built from the measurements in the question.
//   Easy   — one rule, whole degrees
//   Medium — degrees and minutes, the rule turned round, a sentence to draw
//   Hard   — two steps: a third angle or side first, or two triangles

import { mcq, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, onEdge, only, say, shown } from '../../shared/senior.js';
import { NEAREST, NONE, PLACES, acos, agrees, angle, angleAnswer, asin, bearing, clearAngle, compassB, cos, degTex, fig, length, sin, theAngle, theSide, triangle, trueB, unitOf } from '../../shared/trig.js';
import { distance, onBearing, triangleFrom } from '../../../core/figures.js';
import { RIGHT_2, TRIANGLES_1 } from './std12Triangles.js';

const ROT = [['a', 'b', 'c'], ['b', 'c', 'a'], ['c', 'a', 'b']], up = (k) => k.toUpperCase();
/** Not too thin to label: every angle at least 24°. */
const roomy = (...angles) => angles.every(x => x >= 24);
const lab = (minutes) => (minutes ? 'min' : 'deg');
const both = (T) => ({ a: distance(T.B, T.C), b: distance(T.A, T.C), c: distance(T.A, T.B) });

// ── The sine rule ───────────────────────────────────────────────────────────────
/** a and two angles A and B, with b to find. Returns the figure's names for them, turned round at random. */
function sineSide(rng, { minutes, third }) {
    const A = angle(rng, 32, third ? 80 : 78, minutes), B = angle(rng, 30, 110, minutes), C = 180 - A - B, [u, lo, hi] = unitOf(rng), a = ri(rng, lo, hi);
    if (!roomy(A, B, C) || Math.abs(A - B) < 4) return null;
    const x = length(a * sin(B) / sin(A), 1, ` ${u}`), T = triangleFrom({ a, A, B });
    if (!x) return null;
    const show = { a: 'len', b: '?', B: lab(minutes), ...(third ? { C: lab(minutes) } : { A: lab(minutes) }) };
    const line = `$\\frac{x}{\\sin ${degTex(B)}} = \\frac{${a}}{\\sin ${degTex(A)}}$, so $x = \\frac{${a} \\times \\sin ${degTex(B)}}{\\sin ${degTex(A)}} ${x.tex}$`;
    return { clue: theSide(rng), ...x.out, worked: third ? `Angle opposite the known side: $180^\\circ - ${degTex(B)} - ${degTex(C)} = ${degTex(A)}$. ${line}` : line, diagram: triangle(rng, T, show, { unit: u, names: NONE }) };
}
/** a, b and A, with B to find: acute, or obtuse and the question says so. */
function sineAngle(rng, { minutes, obtuse }) {
    const [u, lo, hi] = unitOf(rng), b = ri(rng, lo + 2, hi), a = ri(rng, Math.ceil(b * 0.4), b + (obtuse ? -1 : 6)), A = ri(rng, 24, obtuse ? 48 : 75), s = b * sin(A) / a;
    if (s > 0.97 || s < 0.35) return null;
    const acute = asin(s), B = obtuse ? 180 - acute : acute, C = 180 - A - B;
    if (!roomy(A, B, C) || !clearAngle(acute, minutes)) return null;
    const P = angleAnswer(acute, minutes), Q = angleAnswer(B, minutes), T = triangleFrom({ a, b, A, obtuse });
    return { clue: `The angle marked θ is ${obtuse ? 'obtuse' : 'acute'}. Find its size, ${NEAREST(minutes)}.`, ...Q.out, worked: `$\\frac{\\sin \\theta}{${b}} = \\frac{\\sin ${A}^\\circ}{${a}}$, so $\\sin \\theta = \\frac{${b} \\times \\sin ${A}^\\circ}{${a}} ${eq(s, round(s, 4))} ${shown(s, 4)}$. ${obtuse ? `The acute angle is $${P.tex}$, so $\\theta = 180^\\circ - ${P.tex} = ${Q.tex}$` : `$\\theta = ${P.tex}$`}`, diagram: triangle(rng, T, { a: 'len', b: 'len', A: 'deg', B: 'θ' }, { unit: u, names: NONE }) };
}
const SINE = {
    Easy: [
        function findSide(rng) { return sineSide(rng, {}); },
        function whichRule(rng) {
            const A = ri(rng, 34, 74), B = ri(rng, 34, 74), a = ri(rng, 6, 30), T = triangleFrom({ a, A, B });
            return roomy(180 - A - B) && A !== B ? { ...mcq(rng, 'Which equation can be used to find $x$?', [`$\\frac{x}{\\sin ${B}^\\circ} = \\frac{${a}}{\\sin ${A}^\\circ}$`, `$\\frac{x}{\\sin ${A}^\\circ} = \\frac{${a}}{\\sin ${B}^\\circ}$`, `$x = ${a} \\times \\sin ${B}^\\circ$`, `$\\frac{x}{${B}} = \\frac{${a}}{${A}}$`]), worked: `Each side goes with the angle opposite it: $x$ with $${B}^\\circ$ and $${a}$ with $${A}^\\circ$`, diagram: triangle(rng, T, { a: 'len', b: 'x', A: 'deg', B: 'deg' }, { unit: 'm', names: NONE }) } : null;
        },
        function named(rng) {
            const [p, q] = rc(rng, ROT), A = ri(rng, 32, 80), B = ri(rng, 32, 80), v = ri(rng, 6, 40), x = length(v * sin(B) / sin(A), 1);
            return x && A !== B && A + B < 156 ? { clue: `In triangle $ABC$, angle $${up(p)} = ${A}^\\circ$, angle $${up(q)} = ${B}^\\circ$ and $${p} = ${v}$. Find $${q}$, ${PLACES(1)}.`, ...x.out, worked: `$\\frac{${q}}{\\sin ${B}^\\circ} = \\frac{${v}}{\\sin ${A}^\\circ}$, so $${q} = \\frac{${v} \\times \\sin ${B}^\\circ}{\\sin ${A}^\\circ} ${x.tex}$` } : null;
        },
        function whichParts(rng) {
            const [f, why] = rcFresh(rng, [['two angles and the side opposite one of them', 'The sine rule'], ['two sides and the angle opposite one of them', 'The sine rule'], ['all three sides', 'The cosine rule'], ['two sides and the angle between them', 'The cosine rule'], ['two angles and any side', 'The sine rule']], 's12 trig rule');
            return { clue: `In a triangle with no right angle, you know ${f}. Which rule would you use first to find another part, the sine rule or the cosine rule?`, ...say(why), worked: why.includes('cosine') ? 'No side is known together with the angle opposite it, so the sine rule can\'t start' : 'A side is known, or can be paired, with the angle opposite it' };
        },
        function sineOfAngle(rng) {
            const b = ri(rng, 6, 20), a = b + ri(rng, 1, 10), A = ri(rng, 35, 80), s = b * sin(A) / a, B = angleAnswer(asin(s));
            return clearAngle(asin(s)) && asin(s) > 20 && B.eq !== '=' && Math.abs(asin(round(s, 4)) - asin(s)) < 0.02 ? { clue: `The sine rule gives $\\sin B = \\frac{${b} \\times \\sin ${A}^\\circ}{${a}}$, where $B$ is acute. Find $B$, ${NEAREST(false)}.`, ...B.out, worked: `$\\sin B ${eq(s, round(s, 4))} ${shown(s, 4)}$, so $B = ${B.tex}$` } : null;
        },
    ],
    Medium: [
        function sideWithMinutes(rng) { return sineSide(rng, { minutes: true }); },
        function thirdAngle(rng) { return sineSide(rng, { third: true }); },
        function acuteAngle(rng) { return sineAngle(rng, { minutes: rng() < 0.5 }); },
        function obtuseAngle(rng) { return sineAngle(rng, { obtuse: true }); },
        function namedAngle(rng) {
            const [p, q] = rc(rng, ROT), b = ri(rng, 6, 30), a = b + ri(rng, 1, 12), A = ri(rng, 40, 110), s = b * sin(A) / a, t = asin(s), P = angleAnswer(t);
            return clearAngle(t) && t > 15 && 180 - A - t > 15 ? { clue: `In triangle $ABC$, $${p} = ${a}$, $${q} = ${b}$ and angle $${up(p)} = ${A}^\\circ$. Angle $${up(q)}$ is acute. Find angle $${up(q)}$, ${NEAREST(false)}.`, ...P.out, worked: `$\\sin ${up(q)} = \\frac{${b} \\times \\sin ${A}^\\circ}{${a}} ${eq(s, round(s, 4))} ${shown(s, 4)}$, so $${up(q)} = ${P.tex}$` } : null;
        },
        function acrossRiver(rng) {
            const A = ri(rng, 48, 78), B = ri(rng, 48, 78), C = 180 - A - B, d = 5 * ri(rng, 8, 40), x = length(d * sin(B) / sin(C), 0, ' m');
            return x && A !== B && roomy(C) ? { clue: `Two surveyors stand ${n(d)} m apart at A and B on one bank of a river. A tree is at C on the other bank. Angle CAB is $${A}^\\circ$ and angle CBA is $${B}^\\circ$. Find the distance from A to the tree, to the nearest metre.`, ...x.out, worked: `Angle C is $180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$. $AC = \\frac{${d} \\times \\sin ${B}^\\circ}{\\sin ${C}^\\circ} ${x.tex}$ m` } : null;
        },
    ],
    Hard: [
        function towerFromTwo(rng) {
            const a = ri(rng, 26, 40), b = a + ri(rng, 12, 24), d = 5 * ri(rng, 6, 24), t = d * sin(a) / sin(b - a), T = length(t, 2), h = T && length(T.v * sin(b), 1, ' m');
            return h && agrees(q => q * sin(b), t, T.v, 1) ? { clue: `From A, the angle of elevation of the top of a tower is $${a}^\\circ$. From B, ${n(d)} m closer, it is $${b}^\\circ$. Find the height of the tower, ${PLACES(1)}.`, ...h.out, worked: `Angle ATB: $${b}^\\circ - ${a}^\\circ = ${b - a}^\\circ$\n$BT = \\frac{${d} \\times \\sin ${a}^\\circ}{\\sin ${b - a}^\\circ} ${T.tex}$ m\n$h = ${T.s} \\times \\sin ${b}^\\circ ${h.tex}$ m`, diagram: fig({ pts: { A: [0, 0], B: [d, 0], F: [d + t * cos(b), 0], T: [d + t * cos(b), t * sin(b)] }, unit: 'm', shapes: [['A', 'F', 'T']], segs: ['BT', { of: 'AB', label: 'len' }, { of: 'FT', label: 'h' }], angles: [{ at: 'A', from: 'F', to: 'T' }, { at: 'B', from: 'F', to: 'T' }, { at: 'F', from: 'A', to: 'T', right: true }], names: { F: null } }) } : null;
        },
        function perimeter(rng) {
            const A = ri(rng, 34, 80), B = ri(rng, 34, 80), C = 180 - A - B, c = ri(rng, 20, 120), a = length(c * sin(A) / sin(C), 1), b = length(c * sin(B) / sin(C), 1), P = a && b && round(a.v + b.v + c, 1), T = roomy(C) && triangleFrom({ c, A, B });
            return P && T && A !== B ? { clue: `Find the perimeter of this block of land, rounding each side to $1$ decimal place.`, ...amount(shown(P, 1), ' m'), worked: `Third angle: $180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$\nSides: $\\frac{${c} \\times \\sin ${A}^\\circ}{\\sin ${C}^\\circ} ${a.tex}$ and $\\frac{${c} \\times \\sin ${B}^\\circ}{\\sin ${C}^\\circ} ${b.tex}$\n$${c} + ${a.s} + ${b.s} = ${shown(P, 1)}$ m`, diagram: triangle(rng, T, { c: 'len', A: 'deg', B: 'deg' }, { unit: 'm', names: NONE }) } : null;
        },
        function angleThenSide(rng) {
            const [u, lo, hi] = unitOf(rng), a = ri(rng, lo + 4, hi), b = ri(rng, lo, a - 1), A = ri(rng, 50, 105), s = b * sin(A) / a, B0 = asin(s), B = Math.round(B0), C = 180 - A - B, x = length(a * sin(C) / sin(A), 1, ` ${u}`), T = triangleFrom({ a, b, A });
            return x && T && roomy(B, C) && clearAngle(B0) && Math.abs(both(T).c - x.v) < 0.012 * x.v ? { clue: `The angle marked θ is acute. Find θ ${NEAREST(false)}, and use it to find the side marked $x$, ${PLACES(1)}.`, ...say(`$\\theta = ${B}^\\circ$, $x = ${x.s}$ ${u}`), worked: `$\\sin \\theta = \\frac{${b} \\times \\sin ${A}^\\circ}{${a}} ${eq(s, round(s, 4))} ${shown(s, 4)}$, so $\\theta = ${B}^\\circ$\nThird angle: $180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$\n$x = \\frac{${a} \\times \\sin ${C}^\\circ}{\\sin ${A}^\\circ} ${x.tex}$`, diagram: triangle(rng, T, { a: 'len', b: 'len', c: 'x', A: 'deg', B: 'θ' }, { unit: u, names: NONE }) } : null;
        },
        function onSlope(rng) {
            const s = ri(rng, 8, 18), e = s + ri(rng, 14, 32), d = ri(rng, 15, 60), h = length(d * sin(e - s) / sin(90 - e), 1, ' m'), what = rcFresh(rng, ['tree', 'pole', 'mast', 'tower'], 's12 sine slope');
            return h && { clue: `A vertical ${what} stands on a hill that slopes at $${s}^\\circ$ to the horizontal. From a point ${n(d)} m down the slope, the angle of elevation of its top is $${e}^\\circ$. Find the height of the ${what}, ${PLACES(1)}.`, ...h.out, worked: `Angle between the slope and the line of sight: $${e}^\\circ - ${s}^\\circ = ${e - s}^\\circ$\nAngle at the top: $90^\\circ - ${e}^\\circ = ${90 - e}^\\circ$\n$h = \\frac{${d} \\times \\sin ${e - s}^\\circ}{\\sin ${90 - e}^\\circ} ${h.tex}$ m` };
        },
        function whoIsCloser(rng) {
            const A = ri(rng, 34, 82), B = ri(rng, 34, 82), C = 180 - A - B, d = 10 * ri(rng, 8, 60), nearA = A > B, x = length(d * sin(Math.min(A, B)) / sin(C), 0), [p, q] = rcFresh(rng, [['Ava', 'Ben'], ['Mia', 'Leo'], ['Zoe', 'Sam'], ['Ruby', 'Kai']], 's12 sine closer');
            return x && Math.abs(A - B) > 5 && C > 20 ? { clue: `${p} and ${q} stand ${n(d)} m apart on a straight beach and see the same buoy. The line to the buoy makes an angle of $${A}^\\circ$ with the beach at ${p} and $${B}^\\circ$ at ${q}. Who is closer to the buoy, and how far away is it from them, to the nearest metre?`, ...say(`${nearA ? p : q}, $${x.s}$ m`), worked: `The shorter side is opposite the smaller angle, so ${nearA ? p : q} is closer\nAngle at the buoy: $180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$\n$\\frac{${d} \\times \\sin ${Math.min(A, B)}^\\circ}{\\sin ${C}^\\circ} ${x.tex}$ m` } : null;
        },
        function widthOfRiver(rng) {
            const A = ri(rng, 42, 72), B = ri(rng, 42, 72), C = 180 - A - B, d = 5 * ri(rng, 8, 36), t = d * sin(B) / sin(C), X = length(t, 2), w = X && length(X.v * sin(A), 1, ' m');
            return w && A !== B && roomy(C) && agrees(q => q * sin(A), t, X.v, 1) ? { clue: `A and B are on one bank of a straight river and C is directly on the other bank. Find the width of the river, ${PLACES(1)}.`, ...w.out, worked: `Angle C: $180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$\n$AC = \\frac{${d} \\times \\sin ${B}^\\circ}{\\sin ${C}^\\circ} ${X.tex}$ m\n$w = ${X.s} \\times \\sin ${A}^\\circ ${w.tex}$ m`, diagram: fig({ pts: { A: [0, 0], B: [d, 0], C: [t * cos(A), t * sin(A)], D: [t * cos(A), 0] }, unit: 'm', shapes: [['A', 'B', 'C']], segs: [{ of: 'CD', dash: true, label: 'w' }], angles: [{ at: 'A', from: 'B', to: 'C' }, { at: 'B', from: 'A', to: 'C' }, { at: 'D', from: 'B', to: 'C', right: true }], dims: [{ of: 'AB' }], names: { D: null } }) } : null;
        },
    ],
};

// ── The cosine rule ─────────────────────────────────────────────────────────────
/** The square of the side opposite the angle between a and b, and its working. */
const third = (a, b, C) => { const v = a * a + b * b - 2 * a * b * cos(C); return { v, x: Math.sqrt(v), tex: `${a}^2 + ${b}^2 - 2 \\times ${a} \\times ${b} \\times \\cos ${degTex(C)}` }; };
function cosineSide(rng, { minutes, obtuse }) {
    const [u, lo, hi] = unitOf(rng), a = ri(rng, lo, hi), b = ri(rng, lo, hi), C = obtuse ? angle(rng, 95, 128, minutes) : angle(rng, 32, 85, minutes), Q = third(a, b, C), x = length(Q.x, 1, ` ${u}`), T = triangleFrom({ a, b, C });
    if (!x || a === b || !T || Math.min(a, b) / Math.max(a, b) < 0.45) return null;
    return { clue: theSide(rng), ...x.out, worked: `$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so $x ${x.tex}$`, diagram: triangle(rng, T, { a: 'len', b: 'len', c: '?', C: lab(minutes) }, { unit: u, names: NONE }) };
}
/** Three sides with the angle opposite c: its cosine as a fraction and the angle itself. */
function cosineOf(a, b, c) { const top = a * a + b * b - c * c, C = acos(top / (2 * a * b)); return { top, bottom: 2 * a * b, C, tex: `\\frac{${a}^2 + ${b}^2 - ${c}^2}{2 \\times ${a} \\times ${b}}`, frac: `\\frac{${top}}{${2 * a * b}}` }; }
function threeSides(rng, u = unitOf(rng)) {
    const s = [0, 1, 2].map(() => ri(rng, u[1], u[2])).sort((p, q) => p - q);
    return new Set(s).size === 3 && s[0] + s[1] > s[2] * 1.12 && s[0] / s[2] > 0.42 ? [...s, u[0]] : null;
}
function cosineAngle(rng, minutes) {
    const S = threeSides(rng); if (!S) return null;
    const [c, a, b] = [S[0], S[1], S[2]], K = cosineOf(a, b, c), P = angleAnswer(K.C, minutes);
    return K.C >= 24 && clearAngle(K.C, minutes) && P.eq !== '=' ? { clue: theAngle(rng, minutes), ...P.out, worked: `$\\cos \\theta = ${K.tex} = ${K.frac}$, so $\\theta ${P.eq} ${P.tex}$`, diagram: triangle(rng, triangleFrom({ a, b, c }), { a: 'len', b: 'len', c: 'len', C: 'θ' }, { unit: S[3], names: NONE }) } : null;
}
const COSINE = {
    Easy: [
        function findSide(rng) { return cosineSide(rng, {}); },
        function findAngle(rng) { return cosineAngle(rng, false); },
        function whichRule(rng) {
            const a = ri(rng, 5, 20), b = ri(rng, 5, 20), C = ri(rng, 35, 85), T = triangleFrom({ a, b, C });
            return a !== b && Math.min(a, b) / Math.max(a, b) > 0.45 ? { ...mcq(rng, 'Which equation can be used to find $x$?', [`$x^2 = ${a}^2 + ${b}^2 - 2 \\times ${a} \\times ${b} \\times \\cos ${C}^\\circ$`, `$x^2 = ${a}^2 + ${b}^2 + 2 \\times ${a} \\times ${b} \\times \\cos ${C}^\\circ$`, `$x^2 = ${a}^2 + ${b}^2 - 2 \\times ${a} \\times ${b} \\times \\sin ${C}^\\circ$`, `$x^2 = ${a}^2 + ${b}^2$`]), worked: 'Two sides and the angle between them are known, so use the cosine rule', diagram: triangle(rng, T, { a: 'len', b: 'len', c: 'x', C: 'deg' }, { unit: 'm', names: NONE }) } : null;
        },
        function squareOf(rng) {
            const a = ri(rng, 4, 15), b = ri(rng, 4, 15), C = ri(rng, 30, 85), Q = third(a, b, C), v = length(Q.v, 1);
            return v && a !== b ? { clue: `In triangle $ABC$, $a = ${a}$, $b = ${b}$ and angle $C = ${C}^\\circ$. Use the cosine rule to find $c^2$, ${PLACES(1)}.`, ...v.out, worked: `$c^2 = ${Q.tex} ${v.tex}$` } : null;
        },
        function atNinety(rng) {
            const [p, q, r] = rc(rng, ROT);
            return { ...mcq(rng, `In triangle $ABC$, angle $${up(r)}$ is $90^\\circ$. What does the cosine rule for $${r}^2$ become?`, [`$${r}^2 = ${p}^2 + ${q}^2$`, `$${r}^2 = ${p}^2 + ${q}^2 - 2${p}${q}$`, `$${r}^2 = ${p}^2 - ${q}^2$`, `$${r}^2 = 2${p}${q}$`]), worked: `$\\cos 90^\\circ = 0$, so the last part of the rule is zero and Pythagoras' theorem is left` };
        },
        function cosFraction(rng) {
            const S = threeSides(rng, ['cm', 4, 16]); if (!S) return null;
            const [c, a, b] = S, K = cosineOf(a, b, c), v = K.top / K.bottom;
            return onEdge(v, 3) || eq(v, round(v, 3)) === '=' ? null : { clue: `A triangle has sides of ${n(a)} cm, ${n(b)} cm and ${n(c)} cm. The angle $C$ is opposite the ${n(c)} cm side. Find $\\cos C$, ${PLACES(3)}.`, ...amount(shown(v, 3)), worked: `$\\cos C = ${K.tex} = ${K.frac} \\approx ${shown(v, 3)}$` };
        },
    ],
    Medium: [
        function sideWithMinutes(rng) { return cosineSide(rng, { minutes: true }); },
        function sideObtuse(rng) { return cosineSide(rng, { obtuse: true, minutes: rng() < 0.4 }); },
        function angleToMinute(rng) { return cosineAngle(rng, true); },
        function largestAngle(rng) {
            const S = threeSides(rng); if (!S) return null;
            const [a, b, c, u] = S, K = cosineOf(a, b, c), P = angleAnswer(K.C);
            return clearAngle(K.C) && Math.abs(K.C - 90) > 1 ? { clue: `A triangle has sides of ${n(b)} ${u}, ${n(c)} ${u} and ${n(a)} ${u}. Find the size of its largest angle, ${NEAREST(false)}.`, ...P.out, worked: `The largest angle is opposite the ${n(c)} ${u} side. $\\cos \\theta = ${K.tex} = ${K.frac}$, so $\\theta ${P.eq} ${P.tex}$` } : null;
        },
        function acrossLake(rng) {
            const a = 5 * ri(rng, 12, 60), b = 5 * ri(rng, 12, 60), C = ri(rng, 50, 125), Q = third(a, b, C), x = length(Q.x, 0, ' m'), what = rcFresh(rng, ['lake', 'dam', 'swamp', 'quarry'], 's12 cosine across');
            return x && a !== b && Math.abs(C - 90) > 3 ? { clue: `From a point P, it is ${n(a)} m to one end of a ${what} and ${n(b)} m to the other end. The angle between these lines is $${C}^\\circ$. Find the length of the ${what}, to the nearest metre.`, ...x.out, worked: `$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 1))} ${shown(Q.v, 1)}$, so $x ${x.tex}$` } : null;
        },
    ],
    Hard: [
        function fencing(rng) {
            const a = ri(rng, 30, 140), b = ri(rng, 30, 140), C = ri(rng, 48, 125), Q = third(a, b, C), x = length(Q.x, 1), P = x && round(a + b + x.v, 1), k = rc(rng, [18, 24, 32, 45]);
            return x && a !== b && Math.min(a, b) / Math.max(a, b) > 0.45 ? { clue: `Fencing for this paddock costs ${cash(k)} a metre. Find the total cost, rounding the unknown side to $1$ decimal place first.`, ...cashAnswer(round(P * k, 2)), worked: `$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so $x ${x.tex}$\nPerimeter: $${a} + ${b} + ${x.s} = ${shown(P, 1)}$ m\n$${shown(P, 1)} \\times ${k} = ${cashTex(round(P * k, 2))}$`, diagram: triangle(rng, triangleFrom({ a, b, C }), { a: 'len', b: 'len', C: 'deg' }, { unit: 'm', names: NONE }) } : null;
        },
        function smallestAngle(rng) {
            const S = threeSides(rng); if (!S) return null;
            const [c, a, b, u] = S, K = cosineOf(a, b, c), P = angleAnswer(K.C, true);
            return K.C > 20 && clearAngle(K.C, true) ? { clue: `The sides of a triangle are ${n(b)} ${u}, ${n(c)} ${u} and ${n(a)} ${u}. Which side is opposite the smallest angle? Find that angle, ${NEAREST(true)}.`, ...say(`The ${n(c)} ${u} side, $${P.tex}$`), worked: `The smallest angle is opposite the shortest side, ${n(c)} ${u}\n$\\cos \\theta = ${K.tex} = ${K.frac}$\n$\\theta = \\cos^{-1}\\left(${K.frac}\\right) ${P.eq} ${P.tex}$` } : null;
        },
        function sharedDiagonal(rng) {
            const a = ri(rng, 8, 30), b = ri(rng, 8, 30), D = ri(rng, 70, 115), Q = third(a, b, D), x = length(Q.x, 1), c = ri(rng, 10, 34), d = ri(rng, 10, 34);
            if (!x || a === b || c === d || c + d < x.v * 1.15 || Math.abs(c - d) > x.v * 0.7 || Math.min(a, b) / Math.max(a, b) < 0.5) return null;
            const v = (c * c + d * d - x.v ** 2) / (2 * c * d), B = acos(v), P = angleAnswer(B), T = triangleFrom({ a: c, b: Q.x, c: d }), U = triangleFrom({ a: b, b: Q.x, c: a });
            if (B < 40 || B > 120 || !clearAngle(B) || Math.round(acos((c * c + d * d - Q.v) / (2 * c * d))) !== P.v || !T || !U) return null;
            const pts = joined(Q.x, T, U);
            return { clue: `Find the size of the angle at B in this block of land, ${NEAREST(false)}. Find AC to $1$ decimal place first.`, ...P.out, worked: `$AC^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so $AC ${x.tex}$ m\n$\\cos B = \\frac{${d}^2 + ${c}^2 - ${x.s}^2}{2 \\times ${d} \\times ${c}} ${eq(v, round(v, 4))} ${shown(v, 4)}$\nAngle B is $${P.tex}$`, diagram: fig({ pts, unit: 'm', shapes: [['A', 'B', 'C', 'D']], segs: [{ of: 'AC', dash: true }, { of: 'AB', label: 'len' }, { of: 'BC', label: 'len' }, { of: 'CD', label: 'len' }, { of: 'AD', label: 'len' }], angles: [{ at: 'D', from: 'A', to: 'C' }, { at: 'B', from: 'A', to: 'C', label: '?' }] }) };
        },
        function parallelogram(rng) {
            const a = ri(rng, 8, 30), b = ri(rng, 8, 30), A = ri(rng, 48, 78), Q = third(a, b, 180 - A), x = length(Q.x, 1, ' cm');
            return x && a !== b && Math.min(a, b) / Math.max(a, b) > 0.45 ? { clue: `Find the length of the longer diagonal of this parallelogram, ${PLACES(1)}.`, ...x.out, worked: `The angle next to $${A}^\\circ$ is $180^\\circ - ${A}^\\circ = ${180 - A}^\\circ$\n$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$\n$x ${x.tex}$`, diagram: fig({ pts: { A: [0, 0], B: [b, 0], C: [b + a * cos(A), a * sin(A)], D: [a * cos(A), a * sin(A)] }, unit: 'cm', shapes: [['A', 'B', 'C', 'D']], segs: [{ of: 'AB', label: 'len', arrows: 1 }, { of: 'CD', arrows: 1 }, { of: 'AD', label: 'len', arrows: 2 }, { of: 'BC', arrows: 2 }, { of: 'AC', dash: true }].map(s => (s.of === 'CD' ? { ...s, of: 'DC' } : s)), angles: [{ at: 'A', from: 'B', to: 'D' }], names: { ...NONE, D: null } }) } : null;
        },
    ],
};
/** Two triangles on either side of AC, from their own corners: B above and D below. */
function joined(AC, T, U) {
    const put = (P, sign) => { const o = P.A, u = [(P.C[0] - o[0]) / AC, (P.C[1] - o[1]) / AC], w = [P.B[0] - o[0], P.B[1] - o[1]]; return [w[0] * u[0] + w[1] * u[1], sign * Math.abs(w[0] * u[1] - w[1] * u[0])]; };
    return { A: [0, 0], C: [AC, 0], B: put(T, 1), D: put(U, -1) };
}

// ── The area rule ───────────────────────────────────────────────────────────────
const SQ = { cm: 'cm²', m: 'm²', mm: 'mm²', km: 'km²' };
function areaKind(rng, { minutes, obtuse }) {
    const [u, lo, hi] = unitOf(rng), a = ri(rng, lo, hi), b = ri(rng, lo, hi), C = obtuse ? angle(rng, 96, 135, minutes) : angle(rng, 32, 84, minutes), A = length(a * b * sin(C) / 2, 1, ` ${SQ[u]}`), T = triangleFrom({ a, b, C });
    return A && a !== b && Math.min(a, b) / Math.max(a, b) > 0.45 ? { clue: `Find the area of this triangle, ${PLACES(1)}.`, ...A.out, worked: `$A = \\frac{1}{2}ab \\sin C = \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${degTex(C)} ${A.tex}$`, diagram: triangle(rng, T, { a: 'len', b: 'len', C: lab(minutes) }, { unit: u, names: NONE }) } : null;
}
const AREA = {
    Easy: [
        function findArea(rng) { return areaKind(rng, {}); },
        function areaObtuse(rng) { return areaKind(rng, { obtuse: true }); },
        function whichExpression(rng) {
            const a = ri(rng, 5, 20), b = ri(rng, 5, 20), C = ri(rng, 35, 84), T = triangleFrom({ a, b, C });
            return a !== b && Math.min(a, b) / Math.max(a, b) > 0.45 ? { ...mcq(rng, 'Which expression gives the area of this triangle?', [`$\\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${C}^\\circ$`, `$\\frac{1}{2} \\times ${a} \\times ${b} \\times \\cos ${C}^\\circ$`, `$\\frac{1}{2} \\times ${a} \\times ${b}$`, `$${a} \\times ${b} \\times \\sin ${C}^\\circ$`]), worked: 'The angle is between the two known sides, so use $\\frac{1}{2}ab \\sin C$', diagram: triangle(rng, T, { a: 'len', b: 'len', C: 'deg' }, { unit: 'm', names: NONE }) } : null;
        },
        function named(rng) {
            const [p, q, r] = rc(rng, ROT), a = ri(rng, 5, 24), b = ri(rng, 5, 24), C = ri(rng, 30, 140), A = length(a * b * sin(C) / 2, 1);
            return A && a !== b ? { clue: `In triangle $ABC$, $${p} = ${a}$, $${q} = ${b}$ and angle $${up(r)} = ${C}^\\circ$. Find its area, ${PLACES(1)}.`, answer: A.s, answerDisplay: `$${A.s}$ square units`, worked: `$A = \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${C}^\\circ ${A.tex}$` } : null;
        },
        function whichAngle(rng) {
            const [p, q, r] = rc(rng, ROT);
            return { ...mcq(rng, `The lengths $${p}$ and $${q}$ of triangle $ABC$ are known. Which other measurement gives the area from $\\frac{1}{2}ab \\sin C$ straight away?`, [`Angle $${up(r)}$`, `Angle $${up(p)}$`, `Angle $${up(q)}$`, 'The perimeter']), worked: `The angle has to be the one between the two sides. Sides $${p}$ and $${q}$ meet at $${up(r)}$` };
        },
    ],
    Medium: [
        function areaMinutes(rng) { return areaKind(rng, { minutes: true, obtuse: rng() < 0.4 }); },
        function sideFromArea(rng) {
            const a = ri(rng, 8, 40), C = ri(rng, 32, 125), b0 = ri(rng, 8, 40), A = Math.round(a * b0 * sin(C) / 2), x = length(2 * A / (a * sin(C)), 1, ' m');
            return x && Math.abs(C - 90) > 3 ? { clue: `A triangular garden has an area of ${n(A)} m². One side is ${n(a)} m long and makes an angle of $${C}^\\circ$ with a second side. Find the length of the second side, ${PLACES(1)}.`, ...x.out, worked: `$${A} = \\frac{1}{2} \\times ${a} \\times x \\times \\sin ${C}^\\circ$, so $x = \\frac{2 \\times ${A}}{${a} \\times \\sin ${C}^\\circ} ${x.tex}$` } : null;
        },
        function turf(rng) {
            const a = ri(rng, 8, 30), b = ri(rng, 8, 30), C = ri(rng, 40, 130), A = length(a * b * sin(C) / 2, 0), k = rc(rng, [9, 12, 14, 18]);
            return A && a !== b && Math.abs(C - 90) > 3 ? { clue: `Two sides of a triangular lawn are ${n(a)} m and ${n(b)} m, with an angle of $${C}^\\circ$ between them. Turf costs ${cash(k)} a square metre. Find the cost, rounding the area to the nearest square metre first.`, ...cashAnswer(A.v * k), worked: `$A = \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${C}^\\circ ${A.tex}$ m². $${A.s} \\times ${k} = ${cashTex(A.v * k)}$` } : null;
        },
        function parallelogram(rng) {
            const a = ri(rng, 8, 30), b = ri(rng, 8, 30), A = ri(rng, 42, 78), x = length(a * b * sin(A), 1, ' cm²');
            return x && a !== b && Math.min(a, b) / Math.max(a, b) > 0.45 ? { clue: `A diagonal cuts a parallelogram into two equal triangles. Find the area of this parallelogram, ${PLACES(1)}.`, ...x.out, worked: `$2 \\times \\frac{1}{2} \\times ${b} \\times ${a} \\times \\sin ${A}^\\circ ${x.tex}$`, diagram: fig({ pts: { A: [0, 0], B: [b, 0], C: [b + a * cos(A), a * sin(A)], D: [a * cos(A), a * sin(A)] }, unit: 'cm', shapes: [['A', 'B', 'C', 'D']], segs: [{ of: 'AB', label: 'len', arrows: 1 }, { of: 'DC', arrows: 1 }, { of: 'AD', label: 'len', arrows: 2 }, { of: 'BC', arrows: 2 }, { of: 'BD', dash: true }], angles: [{ at: 'A', from: 'B', to: 'D' }], names: { ...NONE, D: null } }) } : null;
        },
        function equilateral(rng) {
            const s = ri(rng, 5, 40), A = length(s * s * sin(60) / 2, 1, ' cm²'), what = rcFresh(rng, ['tile', 'road sign', 'piece of glass', 'pennant'], 's12 area equal');
            return A && { clue: `A ${what} is an equilateral triangle with sides of ${n(s)} cm. Find its area, ${PLACES(1)}.`, ...A.out, worked: `Each angle is $60^\\circ$. $A = \\frac{1}{2} \\times ${s} \\times ${s} \\times \\sin 60^\\circ ${A.tex}$` };
        },
    ],
    Hard: [
        function threeSidesArea(rng) {
            const S = threeSides(rng, ['m', 8, 50]); if (!S) return null;
            const [c, a, b] = S, K = cosineOf(a, b, c), C = Math.round(K.C * 60) / 60, A = a * b * sin(C) / 2;
            return K.C > 24 && clearAngle(K.C, true) && !onEdge(A, 0) && Math.round(A) === Math.round(a * b * sin(K.C) / 2) && eq(A, Math.round(A)) !== '=' ? { clue: `Find the size of the angle marked θ, ${NEAREST(true)}, and use it to find the area of the triangle to the nearest square metre.`, ...say(`$${degTex(C)}$ and $${Math.round(A)}$ m²`), worked: `$\\cos \\theta = ${K.tex} = ${K.frac}$\n$\\theta = \\cos^{-1}\\left(${K.frac}\\right) \\approx ${degTex(C)}$\n$A = \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${degTex(C)} \\approx ${Math.round(A)}$`, diagram: triangle(rng, triangleFrom({ a, b, c }), { a: 'len', b: 'len', c: 'len', C: 'θ' }, { unit: 'm', names: NONE }) } : null;
        },
        function angleFromArea(rng) {
            const a = ri(rng, 8, 30), b = ri(rng, 8, 30), obt = rng() < 0.5, C0 = obt ? ri(rng, 105, 145) : ri(rng, 30, 75), A = Math.round(a * b * sin(C0) / 2), s = 2 * A / (a * b), t = s < 1 ? asin(s) : 0, P = t && angleAnswer(t), v = t && (obt ? 180 - P.v : P.v);
            return t && s < 0.98 && a !== b && clearAngle(t) ? { clue: `A triangle has an area of ${n(A)} cm². Two of its sides are ${n(a)} cm and ${n(b)} cm, and the angle between them is ${obt ? 'obtuse' : 'acute'}. Find that angle, ${NEAREST(false)}.`, answer: `${v}°`, answerDisplay: `$${v}^\\circ$`, worked: `$${A} = \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin C$\n$\\sin C = \\frac{2 \\times ${A}}{${a} \\times ${b}} ${eq(s, round(s, 4))} ${shown(s, 4)}$\n${obt ? `The acute angle is $${P.tex}$, so $C = 180^\\circ - ${P.tex} = ${v}^\\circ$` : `$C = ${P.tex}$`}` } : null;
        },
        function twoParts(rng) {
            const e = ri(rng, 12, 40), a = ri(rng, 10, 40), b = ri(rng, 10, 40), p = ri(rng, 32, 75), q = ri(rng, 32, 75), X = length(e * a * sin(p) / 2, 1), Y = length(e * b * sin(q) / 2, 1), v = X && Y && round(X.v + Y.v, 1);
            if (!v || a === b || p === q || p + q > 150 || onEdge(v, 0) || Number.isInteger(v) || Math.max(e, a, b) / Math.min(e, a, b) > 2.2) return null;
            const V = Math.round((e * a * sin(p) + e * b * sin(q)) / 2);
            return V === Math.round(v) ? { clue: 'A straight fence cuts this paddock into two triangles. Find the area of the whole paddock, to the nearest square metre.', ...amount(V, ' m²'), worked: `$\\frac{1}{2} \\times ${a} \\times ${e} \\times \\sin ${p}^\\circ ${X.tex}$ m²\n$\\frac{1}{2} \\times ${b} \\times ${e} \\times \\sin ${q}^\\circ ${Y.tex}$ m²\n$${X.s} + ${Y.s} \\approx ${V}$ m²`, diagram: fig({ pts: { A: [0, 0], C: [e, 0], B: [a * cos(p), a * sin(p)], D: [b * cos(q), -b * sin(q)] }, unit: 'm', shapes: [['A', 'B', 'C', 'D']], segs: [{ of: 'AC', dash: true, label: 'len' }, { of: 'AB', label: 'len' }, { of: 'AD', label: 'len' }], angles: [{ at: 'A', from: 'B', to: 'C' }, { at: 'A', from: 'C', to: 'D' }], names: { ...NONE, D: null } }) } : null;
        },
        function regularShape(rng) {
            const [name, k] = rcFresh(rng, [['pentagon', 5], ['hexagon', 6], ['octagon', 8], ['decagon', 10], ['12-sided shape', 12]], 's12 area regular'), r = ri(rng, 4, 24), t = r * r * sin(360 / k) / 2, X = length(t, 2), v = X && X.v * k;
            return X && !onEdge(v, 0) && Math.round(v) === Math.round(t * k) && !Number.isInteger(v) ? { clue: `A regular ${name} is made of ${n(k)} equal triangles that meet at its centre. Each corner is ${n(r)} cm from the centre. Find its area, to the nearest square centimetre.`, ...amount(Math.round(v), ' cm²'), worked: `Angle at the centre: $360^\\circ \\div ${k} = ${360 / k}^\\circ$\nEach triangle: $\\frac{1}{2} \\times ${r} \\times ${r} \\times \\sin ${360 / k}^\\circ ${X.tex}$ cm²\n$${k} \\times ${X.s} \\approx ${Math.round(v)}$ cm²` } : null;
        },
    ],
};

// ── Bearings and compass surveys ────────────────────────────────────────────────
/** A block of land measured from a point inside it: 3 to 5 corners, no gap near 180° and none too narrow. */
function survey(rng, count) {
    const gaps = []; let left = 360;
    for (let i = 0; i < count - 1; i++) { const g = ri(rng, count > 3 ? 48 : 80, count > 4 ? 90 : count > 3 ? 118 : 145); gaps.push(g); left -= g; }
    if (left < 45 || left > 148) return null;
    let b = ri(rng, 8, 60); const at = [b, ...gaps.map(g => (b += g))];
    if (at.at(-1) > 352 || at.some(x => x % 90 < 6 || x % 90 > 84)) return null;
    const d = at.map(() => ri(rng, 24, 70));
    return { stations: at.map((x, i) => ({ name: 'ABCDE'[i], bearing: x, dist: d[i] })), at, d, gap: (i) => (at[(i + 1) % count] - at[i] + 360) % 360, gapTex: (i) => (i < count - 1 ? `${at[i + 1]}^\\circ - ${at[i]}^\\circ = ${at[i + 1] - at[i]}^\\circ` : `360^\\circ - ${at[i]}^\\circ + ${at[0]}^\\circ = ${360 - at[i] + at[0]}^\\circ`) };
}
const land = (S, more = {}) => ({ type: 'radial-survey', essential: true, stations: S.stations, ...more });
const pairOf = (S, i) => ['ABCDE'[i], 'ABCDE'[(i + 1) % S.at.length]];
/** P to Q, then Q to R: the bearings, and the angle PQR between the way back and the way on. */
function twoLegs(rng, lo, hi) {
    const b = bearing(rng), turn = ri(rng, 35, 125) * rc(rng, [1, -1]), c = ((b + turn) % 360 + 360) % 360, p = ri(rng, lo, hi), q = ri(rng, lo, hi), Q = onBearing([0, 0], p, b), R = onBearing(Q, q, c);
    if (p === q || Math.min(p, q) / Math.max(p, q) < 0.45 || c % 90 < 5 || c % 90 > 85) return null;
    if (Math.max(0, Q[0], R[0]) - Math.min(0, Q[0], R[0]) < 0.45 * (Math.max(0, Q[1], R[1]) - Math.min(0, Q[1], R[1]))) return null;      // too narrow to label
    const back = (b + 180) % 360, diff = Math.abs(back - c), inside = diff > 180 ? 360 - diff : diff;
    return { b, c, p, q, Q, R, back, inside, insideTex: diff > 180 ? `360^\\circ - (${Math.max(back, c)}^\\circ - ${Math.min(back, c)}^\\circ) = ${inside}^\\circ` : `${Math.max(back, c)}^\\circ - ${Math.min(back, c)}^\\circ = ${inside}^\\circ` };
}
const route = (L, more = {}) => fig({ pts: { P: [0, 0], Q: L.Q, R: L.R }, unit: 'km', segs: [{ of: 'PQ', label: 'len' }, { of: 'QR', label: 'len' }, { of: 'PR', dash: true }], north: ['P', 'Q'], dots: ['P', 'Q', 'R'], ...more });
const trueOf = (P, Q) => ((Math.atan2(Q[0] - P[0], Q[1] - P[1]) * 180 / Math.PI) + 360) % 360;
const SURVEY = {
    Easy: [
        function angleBetween(rng) {
            const S = survey(rng, 4); if (!S) return null;
            const i = ri(rng, 0, 2), [a, b] = pairOf(S, i);
            return { clue: `The diagram shows a compass radial survey from O. Find the size of angle ${a}O${b}.`, answer: `${S.gap(i)}°`, answerDisplay: `$${S.gap(i)}^\\circ$`, worked: `Subtract the bearings: $${S.gapTex(i)}$`, diagram: land(S) };
        },
        function lookingFrom(rng) {
            const a = bearing(rng), b = bearing(rng), d = Math.abs(a - b), v = d > 180 ? 360 - d : d, [p, q] = rcFresh(rng, [['a church', 'a silo'], ['a beacon', 'a buoy'], ['a hut', 'a peak'], ['a jetty', 'an island']], 's12 survey look');
            return v > 15 ? { clue: `From a lookout, ${p} is on a bearing of ${trueB(a)} and ${q} is on a bearing of ${trueB(b)}. What is the angle between the two directions?`, answer: `${v}°`, answerDisplay: `$${v}^\\circ$`, worked: d > 180 ? `$${Math.max(a, b)}^\\circ - ${Math.min(a, b)}^\\circ = ${d}^\\circ$, and the smaller angle is $360^\\circ - ${d}^\\circ = ${v}^\\circ$` : `$${Math.max(a, b)}^\\circ - ${Math.min(a, b)}^\\circ = ${v}^\\circ$` } : null;
        },
        function readSurvey(rng) {
            const S = survey(rng, 4); if (!S) return null;
            const i = ri(rng, 0, 3), s = S.stations[i];
            return { clue: `The diagram shows a compass radial survey from O. Write the direction of ${s.name} from O as a compass bearing.`, ...say(compassB(s.bearing)), worked: `The true bearing is ${trueB(s.bearing)}. This is ${compassB(s.bearing)}`, diagram: land(S) };
        },
        ...only(TRIANGLES_1.practical, 'trueToCompass', 'compassToTrue', 'backBearing').Easy,
    ],
    Medium: [
        function oneTriangle(rng) {
            const S = survey(rng, 4); if (!S) return null;
            const i = ri(rng, 0, 3), j = (i + 1) % 4, [a, b] = pairOf(S, i), g = S.gap(i), A = length(S.d[i] * S.d[j] * sin(g) / 2, 0, ' m²');
            return A && Math.abs(g - 90) > 2 ? { clue: `The diagram shows a compass radial survey from O. Find the area of triangle ${a}O${b}, to the nearest square metre.`, ...A.out, worked: `Angle ${a}O${b}: $${S.gapTex(i)}$. $\\frac{1}{2} \\times ${S.d[i]} \\times ${S.d[j]} \\times \\sin ${g}^\\circ ${A.tex}$`, diagram: land(S) } : null;
        },
        function boundary(rng) {
            const S = survey(rng, 4); if (!S) return null;
            const i = ri(rng, 0, 3), j = (i + 1) % 4, [a, b] = pairOf(S, i), g = S.gap(i), Q = third(S.d[i], S.d[j], g), x = length(Q.x, 1, ' m');
            return x && Math.abs(g - 90) > 2 && S.d[i] !== S.d[j] ? { clue: `The diagram shows a compass radial survey from O. Find the length of the boundary ${a}${b}, ${PLACES(1)}.`, ...x.out, worked: `Angle ${a}O${b}: $${S.gapTex(i)}$. $${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so ${a}${b} $${x.tex}$ m`, diagram: land(S, { side: [a + b] }) } : null;
        },
        function insideAngle(rng) {
            const L = twoLegs(rng, 10, 40);
            return L && { clue: `A ship sails from P to Q on a bearing of ${trueB(L.b)}, then from Q to R on a bearing of ${trueB(L.c)}. Find the size of angle PQR.`, answer: `${L.inside}°`, answerDisplay: `$${L.inside}^\\circ$`, worked: `The bearing of P from Q is ${trueB(L.back)}. $${L.insideTex}$`, diagram: route(L, { segs: ['PQ', 'QR'], angles: [{ at: 'Q', from: 'P', to: 'R', label: '?' }] }) };
        },
        ...only(TRIANGLES_1.practical, 'howFarEast', 'bearingOfFinish').Medium,
    ],
    Hard: [
        function straightHome(rng) {
            const L = twoLegs(rng, 8, 60); if (!L || Math.abs(L.inside - 90) < 3) return null;
            const Q = third(L.p, L.q, L.inside), x = length(Q.x, 1, ' km');
            return x && { clue: `A ship sails ${n(L.p)} km from P to Q on a bearing of ${trueB(L.b)}, then ${n(L.q)} km to R on a bearing of ${trueB(L.c)}. Find the distance from R straight back to P, ${PLACES(1)}.`, ...x.out, worked: `Bearing of P from Q: ${trueB(L.back)}, so angle PQR is $${L.insideTex}$\n$PR^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$\n$PR ${x.tex}$ km`, diagram: route(L) };
        },
        function bearingOfR(rng) {
            const L = twoLegs(rng, 10, 60); if (!L) return null;
            const x = Math.sqrt(third(L.p, L.q, L.inside).v), X = length(x, 1); if (!X) return null;
            const v = (L.p ** 2 + X.v ** 2 - L.q ** 2) / (2 * L.p * X.v), A = acos(v), T = trueOf([0, 0], L.R), t = Math.round(A), right = ((T - L.b + 360) % 360) < 180, ans = (L.b + (right ? t : -t) + 360) % 360;
            return A > 15 && clearAngle(A) && !onEdge(T, 0) && Math.round(T) % 360 === ans && ans === L.b + (right ? t : -t) ? { clue: `The bearing of Q from P is ${trueB(L.b)}. PQ is ${n(L.p)} km, QR is ${n(L.q)} km and PR is ${n(X.s)} km. Find the true bearing of R from P, ${NEAREST(false)}.`, ...say(trueB(ans)), worked: `$\\cos P = \\frac{${L.p}^2 + ${X.s}^2 - ${L.q}^2}{2 \\times ${L.p} \\times ${X.s}} ${eq(v, round(v, 4))} ${shown(v, 4)}$\nAngle P is $${t}^\\circ$\n$${L.b}^\\circ ${right ? '+' : '-'} ${t}^\\circ = ${ans}^\\circ$, which is ${trueB(ans)}`, diagram: route(L, { segs: ['PQ', 'QR', 'PR'], north: ['P'] }) } : null;
        },
        function wholeBlock(rng) {
            const S = survey(rng, 3); if (!S) return null;
            const parts = [0, 1, 2].map(i => ({ a: S.d[i], b: S.d[(i + 1) % 3], g: S.gap(i) })).map(p => ({ ...p, A: length(p.a * p.b * sin(p.g) / 2, 1) }));
            if (parts.some(p => !p.A)) return null;
            const v = round(parts.reduce((t, p) => t + p.A.v, 0), 1), V = Math.round(parts.reduce((t, p) => t + p.a * p.b * sin(p.g) / 2, 0));
            return !onEdge(v, 0) && Math.round(v) === V ? { clue: 'The diagram shows a compass radial survey from O. Find the area of the whole block, to the nearest square metre.', ...amount(V, ' m²'), worked: `Angles at O: $${S.gapTex(0)}$, $${S.gapTex(1)}$ and $${S.gapTex(2)}$\n${parts.map(p => `$\\frac{1}{2} \\times ${p.a} \\times ${p.b} \\times \\sin ${p.g}^\\circ ${p.A.tex}$`).join(', ')}\n$${parts.map(p => p.A.s).join(' + ')} ${eq(v, V)} ${V}$ m²`, diagram: land(S) } : null;
        },
        function twoShips(rng) {
            const a = bearing(rng), g = ri(rng, 35, 130), b = (a + g) % 360, t = ri(rng, 2, 4), u = ri(rng, 12, 28), v = ri(rng, 12, 28), p = u * t, q = v * t, Q = third(p, q, g), x = length(Q.x, 0, ' km');
            return x && u !== v && a + g < 360 && b % 90 > 4 && b % 90 < 86 && Math.abs(g - 90) > 3 ? { clue: `Two ships leave a port together. One sails at ${n(u)} km/h on a bearing of ${trueB(a)} and the other at ${n(v)} km/h on a bearing of ${trueB(b)}. How far apart are they after ${n(t)} hours, to the nearest kilometre?`, ...x.out, worked: `Distances: $${u} \\times ${t} = ${p}$ km and $${v} \\times ${t} = ${q}$ km. Angle: $${b}^\\circ - ${a}^\\circ = ${g}^\\circ$\n$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 1))} ${shown(Q.v, 1)}$\n$x ${x.tex}$ km` } : null;
        },
        function closestPass(rng) {
            const b = bearing(rng), g = ri(rng, 14, 62) * rc(rng, [1, -1]), c = ((b + g) % 360 + 360) % 360, d = ri(rng, 8, 60), x = length(d * sin(Math.abs(g)), 1, ' km'), what = rcFresh(rng, ['lighthouse', 'reef', 'buoy', 'island'], 's12 bearing pass');
            return x && b + g > 0 && b + g < 360 && c % 90 > 4 && c % 90 < 86 ? { clue: `A ship leaves a port on a bearing of ${trueB(b)}. A ${what} is ${n(d)} km from the port on a bearing of ${trueB(c)}. How close does the ship pass to it, ${PLACES(1)}?`, ...x.out, worked: `Angle at the port: $${Math.max(b, c)}^\\circ - ${Math.min(b, c)}^\\circ = ${Math.abs(g)}^\\circ$\nThe ship is closest where the line to the ${what} meets its path at a right angle\n$${d} \\times \\sin ${Math.abs(g)}^\\circ ${x.tex}$ km` } : null;
        },
        function towns(rng) {
            const b = ri(rng, 20, 70), e = ri(rng, 15, 60), d = ri(rng, 20, 90), A = 90 - b, B = 90 - e, C = b + e, x = length(d * sin(B) / sin(C), 1, ' km');
            return x && roomy(A, B, C) && Math.abs(C - 90) > 3 && A !== B ? { clue: `B is ${n(d)} km due east of A. A fire is seen on a bearing of ${trueB(b)} from A and ${trueB(360 - e)} from B. How far is the fire from A, ${PLACES(1)}?`, ...x.out, worked: `Angles in the triangle: $90^\\circ - ${b}^\\circ = ${A}^\\circ$ at A and $${360 - e}^\\circ - 270^\\circ = ${B}^\\circ$ at B\nAt the fire: $180^\\circ - ${A}^\\circ - ${B}^\\circ = ${C}^\\circ$\n$\\frac{${d} \\times \\sin ${B}^\\circ}{\\sin ${C}^\\circ} ${x.tex}$ km`, diagram: fig({ pts: { A: [0, 0], B: [d, 0], F: onBearing([0, 0], d * sin(B) / sin(C), b) }, unit: 'km', shapes: [['A', 'B', 'F']], segs: [{ of: 'AB', label: 'len' }, { of: 'AF', label: '?' }], north: ['A', 'B'] }) } : null;
        },
    ],
};
// Further kinds: each level has six or more, as the plan asks
const SINE_MORE = {
    Easy: [
        function commonRatio(rng) {
            const k = ri(rng, 6, 20), B = ri(rng, 30, 110), x = length(k * sin(B), 1);
            return x ? { clue: `In triangle $ABC$, $\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = ${k}$ and angle $B = ${B}^\\circ$. Find $b$, ${PLACES(1)}.`, ...x.out, worked: `$b = ${k} \\times \\sin ${B}^\\circ ${x.tex}$` } : null;
        },
    ],
};
const COSINE_MORE = {
    Medium: [
        function isoscelesBase(rng) {
            const s = ri(rng, 6, 24), C = ri(rng, 24, 130), Q = third(s, s, C), x = length(Q.x, 1, ' cm');
            return x ? { clue: `An isosceles triangle has two equal sides of ${n(s)} cm. The angle between them is $${C}^\\circ$. Find the length of the third side, ${PLACES(1)}.`, ...x.out, worked: `$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so $x ${x.tex}$`, diagram: triangle(rng, triangleFrom({ a: s, b: s, C }), { a: 'len', b: 'len', c: '?', C: 'deg' }, { unit: 'cm', names: NONE }) } : null;
        },
    ],
    Hard: [
        function lighthouseSpeed(rng) {
            const d = ri(rng, 4, 12), e = ri(rng, 4, 12), C = ri(rng, 40, 130), mins = rc(rng, [20, 30, 40, 45]), Q = third(d, e, C), x = length(Q.x, 1, ' km');
            if (!x || d === e) return null;
            const V = x.v * 60 / mins;
            return { clue: `A boat is seen from a lighthouse L at two times, ${mins} minutes apart. At the first time it is ${n(d)} km from L, and at the second time it is ${n(e)} km from L. The angle between the two lines from L to the boat is $${C}^\\circ$. Assume the boat moves in a straight line at a steady speed. Find its speed in km/h, using the distance to $1$ decimal place first.`, ...amount(round(V, 1), ' km/h'), worked: `$x^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so $x ${x.tex}$ km\nSpeed: $${x.s} \\times 60 \\div ${mins} ${eq(V, round(V, 1))} ${shown(V, 1)}$ km/h` };
        },
        function chordAndArc(rng) {
            const r = ri(rng, 6, 20), C = ri(rng, 40, 120), Q = third(r, r, C), x = length(Q.x, 1, ' cm'), arc = 2 * Math.PI * r * C / 360, L = length(arc, 1, ' cm');
            return x && L ? { clue: `Points $A$ and $B$ lie on a circle with centre $O$ and radius ${n(r)} cm. Angle $AOB = ${C}^\\circ$. Find the length of the chord $AB$, then the length of the minor arc $AB$. Give both ${PLACES(1)}.`, ...say(`chord ${x.out.answerDisplay}, arc ${L.out.answerDisplay}`), worked: `Chord: $AB^2 = ${Q.tex} ${eq(Q.v, round(Q.v, 2))} ${shown(Q.v, 2)}$, so $AB ${x.tex}$ cm\nArc: $\\frac{${C}}{360} \\times 2\\pi \\times ${r} ${L.tex}$ cm` } : null;
        },
    ],
};
const AREA_MORE = {
    Easy: [
        function rightAngle(rng) {
            const a = ri(rng, 4, 20), b = ri(rng, 4, 20), A = a * b / 2;
            return a !== b ? { clue: `In triangle $ABC$, angle $C = 90^\\circ$, $a = ${a}$ cm and $b = ${b}$ cm. Find the area of the triangle.`, ...amount(A, ' cm²'), worked: `$A = \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin 90^\\circ = ${A}$ cm²` } : null;
        },
    ],
    Medium: [
        function sectorTriangle(rng) {
            const r = ri(rng, 5, 15), C = ri(rng, 40, 140), A = length(r * r * sin(C) / 2, 1, ' cm²');
            return A ? { clue: `A circle has centre $O$ and radius $${r}$ cm. Points $A$ and $B$ lie on the circle, and angle $AOB = ${C}^\\circ$. Find the area of triangle $AOB$, ${PLACES(1)}.`, ...A.out, worked: `$A = \\frac{1}{2} \\times ${r} \\times ${r} \\times \\sin ${C}^\\circ ${A.tex}$ cm²` } : null;
        },
    ],
    Hard: [
        function segment(rng) {
            const r = ri(rng, 5, 16), C = ri(rng, 60, 140), sector = r * r * C * Math.PI / 360, tri = r * r * sin(C) / 2, sA = round(sector, 2), tA = round(tri, 2), seg = round(sA - tA, 1), text = seg.toFixed(1);
            return seg > 0 && !onEdge(sA - tA, 1) ? { clue: `A chord $AB$ of a circle with centre $O$ and radius ${n(r)} cm makes an angle of $${C}^\\circ$ at $O$. Find the area of the segment between the chord and the arc $AB$. Round each area to $2$ decimal places first, and give the answer to $1$ decimal place.`, answer: text, answerDisplay: `$${text}$ cm²`, worked: `Sector: $\\frac{${C}}{360} \\times \\pi \\times ${r}^2 ${eq(sector, sA)} ${shown(sector, 2)}$ cm²\nTriangle: $\\frac{1}{2} \\times ${r} \\times ${r} \\times \\sin ${C}^\\circ ${eq(tri, tA)} ${shown(tri, 2)}$ cm²\nSegment: $${shown(sector, 2)} - ${shown(tri, 2)} ${eq(sA - tA, seg)} ${text}$ cm²` } : null;
        },
        function kiteArea(rng) {
            const a = ri(rng, 5, 15), b = ri(rng, 6, 20), C = ri(rng, 40, 120), A = length(a * b * sin(C), 1, ' cm²');
            return A && a !== b ? { clue: `Kite $ABCD$ has $AB = AD = ${a}$ cm and $CB = CD = ${b}$ cm. Angle $ABC = ${C}^\\circ$. Find the area of the kite, ${PLACES(1)}.`, ...A.out, worked: `The diagonal $AC$ splits the kite into two congruent triangles, so $A = 2 \\times \\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${C}^\\circ ${A.tex}$ cm²` } : null;
        },
    ],
};
const SURVEY_MORE = {
    Medium: [
        function northFromBearing(rng) {
            const b = ri(rng, 20, 70), d = 5 * ri(rng, 4, 30), x = length(d * cos(b), 1, ' km');
            return x ? { clue: `A ship sails ${n(d)} km on a bearing of ${trueB(b)}. How far north of its starting point is it, ${PLACES(1)}?`, ...x.out, worked: `The path makes an angle of $${b}^\\circ$ with north, so the northward distance is $${d} \\times \\cos ${b}^\\circ ${x.tex}$ km` } : null;
        },
    ],
};
export const TRIG_2 = { right: RIGHT_2, sine: merged(SINE, SINE_MORE), cosine: merged(COSINE, COSINE_MORE), area: merged(AREA, AREA_MORE), bearings: merged(SURVEY, SURVEY_MORE) };
