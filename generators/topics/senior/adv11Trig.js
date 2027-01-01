// generators/topics/senior/adv11Trig.js — Year 11 Advanced, trigonometry: angles of any size, radians, the sine and
// cosine rules, graphs (MAV-11-04), identities and equations (MAV-11-05).
//   Easy   — one exact value, one conversion, one identity
//   Medium — two steps, or a second solution to find
//   Hard   — a shape made of parts, an equation to factorise, a proof to finish

import { mcq, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, onEdge, only, say } from '../../shared/senior.js';
import { angleAnswer, asin, clearAngle, cos, degTex, length, sin, tan, trueB } from '../../shared/trig.js';
import { EXACT_ANGLES, coef, exact, join, num, piTex, quadrant, rad, related, solutions, surd, tex, trig } from '../../shared/calcTex.js';
import { TRIG_2 } from './std12Trig.js';

const deg = (d) => `${d}^\\circ`;
const QUAD = ['', 'first', 'second', 'third', 'fourth'];
const PI = Math.PI;
const T_OPEN = { E: ['Find the exact value of', 'Write the exact value of', 'Without a calculator, evaluate'] };
const ask = (rng) => rcFresh(rng, T_OPEN.E, 'adv trig ask');

// ── Exact values and right-angled triangles ─────────────────────────────────────
const SCENES = [['ladder', 'leans against a wall', 'm'], ['ramp', 'runs up to a door', 'm'], ['wire', 'runs from the top of a pole to the ground', 'm'], ['kite string', 'is pulled straight', 'm']];
export const EXACT_TRIG = {
    Easy: [
        function oneValue(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), d = rc(rng, [30, 45, 60]);
            return { clue: `${ask(rng)} $${trig(f, deg(d))}$.`, ...tex(exact(f, d)), worked: `From the ${d === 45 ? 'right-angled isosceles triangle with sides $1$, $1$ and $\\sqrt{2}$' : 'half equilateral triangle with sides $1$, $\\sqrt{3}$ and $2$'}: $${trig(f, deg(d))} = ${exact(f, d)}$` };
        },
        function angleFromValue(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), d = rc(rng, [30, 45, 60]);
            return { clue: `$\\theta$ is acute and $${trig(f, '\\theta')} = ${exact(f, d)}$. Find $\\theta$.`, ...tex(deg(d)), worked: `$${trig(f, deg(d))} = ${exact(f, d)}$, so $\\theta = ${deg(d)}$` };
        },
        function exactSide(rng) {
            const k = ri(rng, 2, 12), i = ri(rng, 0, 2), [d, f, s] = [[30, 'sin', num(k)], [60, 'sin', surd(k, 3)], [45, 'tan', num(k)]][i], h = i < 2 ? 2 * k : k;
            return { clue: i < 2 ? `In a right-angled triangle the hypotenuse is $${h}$ cm and one angle is $${deg(d)}$. Find the exact length of the side opposite that angle.` : `In a right-angled triangle one angle is $${deg(45)}$ and the side next to it, not the hypotenuse, is $${h}$ cm. Find the length of the side opposite that angle.`, answer: s, answerDisplay: `$${s}$ cm`, worked: `$${h} \\times ${trig(f, deg(d))} = ${h === 1 ? '' : `${h} \\times `}${exact(f, d)} = ${s}$`.replace(`= ${h} \\times ${h} \\times`, `= ${h} \\times`) };
        },
        function sumOfValues(rng) {
            const [a, b, v] = rcFresh(rng, [['\\sin 30^\\circ', '\\cos 60^\\circ', '1'], ['\\tan 45^\\circ', '\\sin 30^\\circ', '\\frac{3}{2}'], ['\\sin 60^\\circ', '\\cos 30^\\circ', '\\sqrt{3}'], ['\\tan 45^\\circ', '\\cos 60^\\circ', '\\frac{3}{2}'], ['\\sin 45^\\circ', '\\cos 45^\\circ', '\\sqrt{2}'], ['\\tan 60^\\circ', '\\tan 60^\\circ', '2\\sqrt{3}']], 'adv sumvals'), [f, g] = [a, b].map(t => exact(t.slice(1, 4), +/\d+/.exec(t)[0]));
            return { clue: `${ask(rng)} $${a} + ${b}$.`, ...tex(v), worked: `$${f} + ${g} = ${v}$` };
        },
        function squares(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), d = rc(rng, [30, 45, 60]), v = { sin: { 30: '\\frac{1}{4}', 45: '\\frac{1}{2}', 60: '\\frac{3}{4}' }, cos: { 30: '\\frac{3}{4}', 45: '\\frac{1}{2}', 60: '\\frac{1}{4}' }, tan: { 30: '\\frac{1}{3}', 45: '1', 60: '3' } }[f][d];
            return { clue: `${ask(rng)} $\\${f}^2 ${deg(d)}$.`, ...tex(v), worked: `$\\${f} ${deg(d)} = ${exact(f, d)}$, and its square is $${v}$` };
        },
    ],
    Medium: [
        function otherRatio(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [7, 24, 25]]), [f, x, y] = rc(rng, [['sin', a, c], ['cos', b, c], ['tan', a, b]]), [g, u, v] = rc(rng, [['sin', a, c], ['cos', b, c], ['tan', a, b]].filter(t => t[0] !== f));
            return { clue: `$\\theta$ is acute and $\\${f}\\theta = \\frac{${x}}{${y}}$. Find the exact value of $\\${g}\\theta$.`, ...tex(`\\frac{${u}}{${v}}`), worked: `In a right-angled triangle with sides $${x}$ and $${y}$, the third side is $${[a, b, c].find(s => s !== x && s !== y)}$ by Pythagoras' theorem. $\\${g}\\theta = \\frac{${u}}{${v}}$` };
        },
        function ladder(rng) {
            const [what, how, u] = rcFresh(rng, SCENES, 'adv ladder'), L = ri(rng, 20, 90) / 10, d = ri(rng, 28, 74), q = length(L * sin(d), 2);
            return q && { clue: `A $${L}$ m ${what} ${how}. It makes an angle of $${deg(d)}$ with the level ground. How high does it reach, to 2 decimal places?`, answer: q.out.answer, answerDisplay: `${q.out.answerDisplay} ${u}`, worked: `$h = ${L}\\sin ${deg(d)} ${q.tex}$` };
        },
        function elevation(rng) {
            const d = ri(rng, 20, 90), e = ri(rng, 22, 62), q = length(d * tan(e), 1), what = rcFresh(rng, ['tree', 'tower', 'cliff', 'building', 'mast'], 'adv elev');
            return q && { clue: `From a point $${d}$ m from the base of a ${what}, on level ground, the angle of elevation of its top is $${deg(e)}$. Find its height to 1 decimal place.`, answer: q.out.answer, answerDisplay: `${q.out.answerDisplay} m`, worked: `$\\tan ${deg(e)} = \\frac{h}{${d}}$, so $h = ${d}\\tan ${deg(e)} ${q.tex}$` };
        },
        function exactArea(rng) {
            const a = 2 * ri(rng, 2, 7), b = ri(rng, 3, 9), d = rc(rng, [30, 60]), v = d === 30 ? num([a * b, 4]) : surd([a * b, 4], 3);
            return { clue: `Two sides of a triangle are $${a}$ cm and $${b}$ cm and the angle between them is $${deg(d)}$. Find the exact area.`, answer: v, answerDisplay: `$${v}$ cm²`, worked: `$A = \\frac{1}{2}ab\\sin C = \\frac{1}{2} \\times ${a} \\times ${b} \\times ${exact('sin', d)} = ${v}$` };
        },
        function productOfValues(rng) {
            const [a, b] = rcFresh(rng, [[['sin', 60], ['tan', 60]], [['cos', 30], ['tan', 30]], [['sin', 45], ['cos', 45]], [['sin', 30], ['tan', 45]], [['cos', 45], ['sin', 45]], [['tan', 30], ['tan', 60]], [['cos', 60], ['tan', 45]], [['sin', 60], ['cos', 30]]], 'adv prod'), t = rc(rng, [2, 4, 6]), x = t * Math.round(4 * [a, b].reduce((p, [f, d]) => p * ({ sin, cos, tan })[f](d), 1)) / 4;
            return { clue: `${ask(rng)} $${t}${trig(a[0], deg(a[1]))}${trig(b[0], deg(b[1]))}$.`, ...amount(x), worked: `$${t} \\times ${exact(...a)} \\times ${exact(...b)} = ${x}$` };
        },
    ],
    Hard: [
        function twoElevations(rng) {
            const A = ri(rng, 24, 38), B = A + ri(rng, 12, 28), d = ri(rng, 20, 80), h = d * tan(A) * tan(B) / (tan(B) - tan(A)), q = length(h, 1);
            return q && { clue: `From a point on level ground, the angle of elevation of the top of a tower is $${deg(A)}$. From a point $${d}$ m closer, it is $${deg(B)}$. Find the height of the tower to 1 decimal place.`, answer: q.out.answer, answerDisplay: `${q.out.answerDisplay} m`, worked: `Let the height be $h$. The distances are $\\frac{h}{\\tan ${deg(A)}}$ and $\\frac{h}{\\tan ${deg(B)}}$\n$\\frac{h}{\\tan ${deg(A)}} - \\frac{h}{\\tan ${deg(B)}} = ${d}$\n$h = ${d} \\div \\left(\\frac{1}{\\tan ${deg(A)}} - \\frac{1}{\\tan ${deg(B)}}\\right) ${q.tex}$` };
        },
        function exactTwoTriangles(rng) {
            const k = ri(rng, 2, 9), what = rcFresh(rng, ['cliff', 'lighthouse', 'tower', 'headland'], 'adv exact two');
            return { clue: `From the top of a $${3 * k}$ m ${what}, the angles of depression of two boats in line with its base are $${deg(60)}$ and $${deg(30)}$. Find the exact distance between the boats.`, answer: surd(2 * k, 3), answerDisplay: `$${surd(2 * k, 3)}$ m`, worked: `Nearer boat: $\\frac{${3 * k}}{\\tan ${deg(60)}} = ${surd(k, 3)}$\nFurther boat: $\\frac{${3 * k}}{\\tan ${deg(30)}} = ${surd(3 * k, 3)}$\n$${surd(3 * k, 3)} - ${surd(k, 3)} = ${surd(2 * k, 3)}$` };
        },
        function bearingWalk(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, 3, 9), th = ri(rng, 20, 70), D = Math.hypot(a, b), q = length(D, 1), br = Math.round(th + Math.atan2(b, a) * 180 / PI);
            return !q || onEdge(th + Math.atan2(b, a) * 180 / PI, 0) ? null : { clue: `A hiker walks $${a}$ km on a bearing of ${trueB(th)}, then $${b}$ km on a bearing of ${trueB(th + 90)}. How far is the hiker from the start, to 1 decimal place, and on what bearing, to the nearest degree?`, ...say(`${q.out.answerDisplay} km, ${trueB(br)}`), worked: `The turn is $${deg(90)}$, so the distance is $\\sqrt{${a}^2 + ${b}^2} ${q.tex}$\n$\\tan\\theta = \\frac{${b}}{${a}}$, so $\\theta \\approx ${deg(Math.round(Math.atan2(b, a) * 180 / PI))}$\nBearing: ${trueB(th)} plus $\\theta$, which is ${trueB(br)}` };
        },
        function squareEquation(rng) {
            const m = ri(rng, 1, 3), [a, c, v, d] = rc(rng, [[4, 3, '\\frac{\\sqrt{3}}{2}', 60], [4, 1, '\\frac{1}{2}', 30], [2, 1, '\\frac{1}{\\sqrt{2}}', 45]]);
            return { clue: `$\\theta$ is acute and $${a * m}\\sin^2\\theta = ${c * m}$. Find $\\theta$.`, ...tex(deg(d)), worked: `$\\sin^2\\theta = \\frac{${c}}{${a}}$\n$\\theta$ is acute, so $\\sin\\theta = ${v}$\n$\\theta = ${deg(d)}$` };
        },
        function exactHeight(rng) {
            const s = 2 * ri(rng, 2, 9), v = surd(s / 2, 3), A = surd(s * s / 4, 3);
            return { clue: `An equilateral triangle has sides of $${s}$ cm. Use an exact trigonometric ratio to find its height and its area.`, ...say(`Height $${v}$ cm, area $${A}$ cm²`), worked: `Height: $${s} \\times \\sin ${deg(60)} = ${s} \\times \\frac{\\sqrt{3}}{2} = ${v}$\nArea: $\\frac{1}{2} \\times ${s} \\times ${v} = ${A}$` };
        },
    ],
};

// ── Angles of any magnitude ─────────────────────────────────────────────────────
const TRIPLE = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]];
/** The signs of sin, cos and tan in a quadrant. */
const SIGNS = { sin: [1, 1, -1, -1], cos: [1, -1, -1, 1], tan: [1, -1, 1, -1] };
const relation = (d) => { const q = quadrant(d), a = related(d); return q === 2 ? `180^\\circ - ${deg(a)}` : q === 3 ? `180^\\circ + ${deg(a)}` : `360^\\circ - ${deg(a)}`; };
export const ANY_ANGLE = {
    Easy: [
        function exactAny(rng) {
            const d = rc(rng, EXACT_ANGLES.filter(v => v > 90 && v % 90)), f = rc(rng, ['sin', 'cos', 'tan']), v = exact(f, d);
            return { clue: `${ask(rng)} $${trig(f, deg(d))}$.`, ...tex(v), worked: `$${d}^\\circ = ${relation(d)}$, in the ${QUAD[quadrant(d)]} quadrant, where $\\${f}$ is ${SIGNS[f][quadrant(d) - 1] > 0 ? 'positive' : 'negative'}. $${trig(f, deg(d))} = ${/^-/.test(v) ? '-' : ''}${trig(f, deg(related(d)))} = ${v}$`, diagram: { type: 'unit-circle', essential: false, angle: d, related: true } };
        },
        function whichQuadrant(rng) {
            const q = ri(rng, 1, 4), [f, g] = shuffled(rng, ['sin', 'cos', 'tan']).slice(0, 2), w = (h) => (SIGNS[h][q - 1] > 0 ? '> 0' : '< 0');
            return { ...mcq(rng, `$${trig(f, '\\theta')} ${w(f)}$ and $${trig(g, '\\theta')} ${w(g)}$. In which quadrant is $\\theta$?`, [q, ...[1, 2, 3, 4].filter(v => v !== q)].map(v => `The ${QUAD[v]} quadrant`)), worked: `All three ratios are positive in the first quadrant, only $\\sin$ in the second, only $\\tan$ in the third and only $\\cos$ in the fourth` };
        },
        function relatedAngle(rng) {
            const d = ri(rng, 91, 359);
            return d % 90 === 0 ? null : { clue: `What is the related acute angle of $${deg(d)}$?`, ...tex(deg(related(d))), worked: quadrant(d) === 2 ? `$180 - ${d} = ${related(d)}$` : quadrant(d) === 3 ? `$${d} - 180 = ${related(d)}$` : `$360 - ${d} = ${related(d)}$` };
        },
        function axisValue(rng) {
            const d = rc(rng, [90, 180, 270, 360, 450, -90]), f = rc(rng, ['sin', 'cos']), v = exact(f, d);
            return { clue: `Write the value of $${trig(f, d < 0 ? `(${deg(d)})` : deg(d))}$.`.replace('((', '(').replace('))', ')'), ...tex(v), worked: `The point on the unit circle is $(${exact('cos', d)}, ${exact('sin', d)})$, and $\\${f}$ is its $${f === 'sin' ? 'y' : 'x'}$-coordinate` };
        },
        function negativeAngle(rng) {
            const d = rc(rng, [30, 45, 60]), f = rc(rng, ['sin', 'cos', 'tan']), v = exact(f, -d);
            return { clue: `${ask(rng)} $\\${f}(-${deg(d)})$.`, ...tex(v), worked: `$\\${f}(-\\theta) = ${f === 'cos' ? '' : '-'}\\${f}\\theta$, so the value is $${f === 'cos' ? '' : '-'}${trig(f, deg(d))} = ${v}$` };
        },
        function sameValue(rng) {
            const a = ri(rng, 11, 79), f = rc(rng, ['sin', 'cos', 'tan']), r = { sin: 180 - a, cos: 360 - a, tan: 180 + a }[f];
            return { clue: `Name another angle between $${deg(0)}$ and $${deg(360)}$ with the same $\\${f}$ as $${deg(a)}$.`, ...tex(deg(r)), worked: `$${trig(f, f === 'sin' ? '180^\\circ - \\theta' : f === 'cos' ? '360^\\circ - \\theta' : '180^\\circ + \\theta')} = ${trig(f, '\\theta')}$, and $${f === 'sin' ? `180 - ${a}` : f === 'cos' ? `360 - ${a}` : `180 + ${a}`} = ${r}$` };
        },
    ],
    Medium: [
        function otherRatioSigned(rng) {
            const [a, b, c] = rc(rng, TRIPLE), q = ri(rng, 2, 4), val = { sin: [a, c], cos: [b, c], tan: [a, b] }, [f, g] = shuffled(rng, ['sin', 'cos', 'tan']).slice(0, 2), sg = (h) => (SIGNS[h][q - 1] > 0 ? '' : '-'), other = ['sin', 'cos', 'tan'].find(h => h !== f && SIGNS[h].some((v, i) => i !== q - 1 && SIGNS[f][i] === SIGNS[f][q - 1] && v !== SIGNS[h][q - 1]));
            return { clue: `$\\${f}\\theta = ${sg(f)}\\frac{${val[f][0]}}{${val[f][1]}}$ and $\\${other}\\theta ${SIGNS[other][q - 1] > 0 ? '>' : '<'} 0$. Find the exact value of $\\${g}\\theta$.`, ...tex(`${sg(g)}\\frac{${val[g][0]}}{${val[g][1]}}`), worked: `The signs put $\\theta$ in the ${QUAD[q]} quadrant. The sides of the triangle are $${a}$, $${b}$ and $${c}$, and $\\${g}$ is ${sg(g) ? 'negative' : 'positive'} there, so $\\${g}\\theta = ${sg(g)}\\frac{${val[g][0]}}{${val[g][1]}}$` };
        },
        function bigAngle(rng) {
            const d = rc(rng, EXACT_ANGLES.filter(v => v % 90)), t = rc(rng, [1, 2, -1]), f = rc(rng, ['sin', 'cos', 'tan']), D = d + 360 * t;
            return { clue: `${ask(rng)} $\\${f}${D < 0 ? `(${deg(D)})` : ` ${deg(D)}`}$.`, ...tex(exact(f, d)), worked: `$${D} ${t > 0 ? '-' : '+'} ${360 * Math.abs(t)} = ${d}$, so the value is $${trig(f, deg(d))} = ${exact(f, d)}$` };
        },
        function twoAngles(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), v = round(f === 'tan' ? 0.3 + rng() * 2.2 : 0.15 + rng() * 0.75, 2), neg = rng() < 0.4, a = ({ sin: asin, cos: (x) => 90 - asin(x), tan: (x) => Math.atan(x) * 180 / PI })[f](v), A = angleAnswer(a);
            if (!clearAngle(a)) return null;
            const s = { sin: neg ? [180 + A.v, 360 - A.v] : [A.v, 180 - A.v], cos: neg ? [180 - A.v, 180 + A.v] : [A.v, 360 - A.v], tan: neg ? [180 - A.v, 360 - A.v] : [A.v, 180 + A.v] }[f];
            return { clue: `Find the two angles from $${deg(0)}$ to $${deg(360)}$ for which $\\${f}\\theta = ${neg ? '-' : ''}${v}$, to the nearest degree.`, ...say(`$${deg(s[0])}$ and $${deg(s[1])}$`), worked: `The related angle is about $${deg(A.v)}$. $\\${f}$ is ${neg ? 'negative' : 'positive'} in the ${QUAD[quadrant(s[0])]} and ${QUAD[quadrant(s[1])]} quadrants` + `, which gives $${deg(s[0])}$ and $${deg(s[1])}$` };
        },
        function simplifyRelated(rng) {
            const [t, v, why] = rcFresh(rng, [['\\sin(180^\\circ - \\theta)', '\\sin\\theta', 'second'], ['\\cos(180^\\circ - \\theta)', '-\\cos\\theta', 'second'], ['\\tan(180^\\circ + \\theta)', '\\tan\\theta', 'third'], ['\\sin(180^\\circ + \\theta)', '-\\sin\\theta', 'third'], ['\\cos(360^\\circ - \\theta)', '\\cos\\theta', 'fourth'], ['\\tan(360^\\circ - \\theta)', '-\\tan\\theta', 'fourth'], ['\\cos(180^\\circ + \\theta)', '-\\cos\\theta', 'third'], ['\\sin(360^\\circ - \\theta)', '-\\sin\\theta', 'fourth'], ['\\tan(180^\\circ - \\theta)', '-\\tan\\theta', 'second']], 'adv rel');
            return { clue: `Simplify $${t}$, where $\\theta$ is acute.`, ...tex(v), worked: `The angle is in the ${why} quadrant, where this ratio is ${/^-/.test(v) ? 'negative' : 'positive'}, and its related angle is $\\theta$` };
        },
        function pointOnRay(rng) {
            const [a, b, c] = rc(rng, TRIPLE), x = rc(rng, [-b, b]), y = x > 0 ? -a : rc(rng, [a, -a]), f = rc(rng, ['sin', 'cos', 'tan']), v = { sin: [y, c], cos: [x, c], tan: [y, x] }[f];
            return { clue: `The arm of an angle $\\theta$ in standard position passes through $(${x}, ${y})$. Find the exact value of $\\${f}\\theta$.`, ...tex(num(v)), worked: `$r = \\sqrt{${Math.abs(x)}^2 + ${Math.abs(y)}^2} = ${c}$. $\\${f}\\theta = ${{ sin: '\\frac{y}{r}', cos: '\\frac{x}{r}', tan: '\\frac{y}{x}' }[f]}$, which is $${num(v)}$` };
        },
    ],
    Hard: [
        function productAny(rng) {
            const [d, e] = shuffled(rng, EXACT_ANGLES.filter(v => v > 90 && v % 90)).slice(0, 2), f = rc(rng, ['sin', 'cos']), g = 'tan', x = ({ sin, cos })[f](d) ** 2 * 4, y = tan(e) ** 2 * 3;
            return { clue: `Find the exact value of $4\\${f}^2 ${deg(d)} + 3\\${g}^2 ${deg(e)}$.`, ...amount(Math.round(x + y)), worked: `$\\${f} ${deg(d)} = ${exact(f, d)}$ and $\\${g} ${deg(e)} = ${exact(g, e)}$\n$4\\${f}^2 ${deg(d)} = ${Math.round(x)}$ and $3\\${g}^2 ${deg(e)} = ${Math.round(y)}$\n$${Math.round(x)} + ${Math.round(y)} = ${Math.round(x + y)}$` };
        },
        function fractionAny(rng) {
            const [t, v, w] = rcFresh(rng, [[`\\frac{\\sin(180^\\circ - \\theta)}{\\cos(360^\\circ - \\theta)}`, '\\tan\\theta', '\\sin\\theta$ over $\\cos\\theta'], ['\\frac{\\sin(180^\\circ + \\theta)}{\\cos(180^\\circ + \\theta)}', '\\tan\\theta', '-\\sin\\theta$ over $-\\cos\\theta'], ['\\frac{\\sin(-\\theta)}{\\cos(180^\\circ - \\theta)}', '\\tan\\theta', '-\\sin\\theta$ over $-\\cos\\theta'], ['\\frac{\\sin(360^\\circ - \\theta)}{\\sin(180^\\circ + \\theta)}', '1', '-\\sin\\theta$ over $-\\sin\\theta'], ['\\frac{\\cos(180^\\circ + \\theta)}{\\cos(-\\theta)}', '-1', '-\\cos\\theta$ over $\\cos\\theta'], ['\\frac{\\sin(360^\\circ - \\theta)}{\\cos(360^\\circ - \\theta)}', '-\\tan\\theta', '-\\sin\\theta$ over $\\cos\\theta']], 'adv frac any');
            return { clue: `Simplify $${t}$.`, ...tex(v), worked: `Rewrite the top and the bottom with the related angle\nThis gives $${w}$\n${/tan/.test(v) ? '$\\frac{\\sin\\theta}{\\cos\\theta} = \\tan\\theta$' : `They cancel to $${v}$`}` };
        },
        function unknownSide(rng) {
            const k = ri(rng, 1, 4), [a, b, c] = rc(rng, TRIPLE), q = ri(rng, 2, 4), x = q === 4 ? b * k : -b * k, y = q === 2 ? a * k : -a * k;
            return { clue: `$P(${x}, y)$ is a point on the circle $x^2 + y^2 = ${(c * k) ** 2}$ in the ${QUAD[q]} quadrant, and $\\theta$ is the angle from the positive $x$-axis to $OP$. Find $y$ and $\\tan\\theta$.`, ...say(`$y = ${y}$, $\\tan\\theta = ${num([y, x])}$`), worked: `$y^2 = ${(c * k) ** 2} - ${x * x} = ${y * y}$\nIn the ${QUAD[q]} quadrant $y ${y > 0 ? '>' : '<'} 0$, so $y = ${y}$\n$\\tan\\theta = \\frac{y}{x}$, which is $${num([y, x])}$` };
        },
        function tanFromSinSurd(rng) {
            const m = ri(rng, 2, 7), n = m + ri(rng, 1, 5), q = rc(rng, [2, 3]), D = n * n - m * m, r = Math.sqrt(D), s = q === 2 ? '' : '-';
            return Number.isInteger(r) ? null : { clue: `$\\sin\\theta = ${s}\\frac{${m}}{${n}}$ and $\\theta$ is in the ${QUAD[q]} quadrant. Find the exact value of $\\cos\\theta$.`, ...tex(`-${surd([1, n], D)}`), worked: `The third side of the triangle is $\\sqrt{${n}^2 - ${m}^2} = ${surd(1, D)}$\n$\\cos$ is negative in the ${QUAD[q]} quadrant\n$\\cos\\theta = -${surd([1, n], D)}$` };
        },
        function sumCancels(rng) {
            const a = ri(rng, 12, 78), i = ri(rng, 0, 3), [t, v] = [[`\\sin ${deg(a)} + \\sin ${deg(180 + a)}`, 0], [`\\cos ${deg(a)} + \\cos ${deg(180 - a)}`, 0], [`\\frac{\\sin ${deg(180 - a)}}{\\sin ${deg(a)}}`, 1], [`\\frac{\\cos ${deg(180 + a)}}{\\cos ${deg(360 - a)}}`, -1]][i];
            return { clue: `Without a calculator, evaluate $${t}$.`, ...amount(v), worked: [`$\\sin ${deg(180 + a)} = -\\sin ${deg(a)}$\nThe two terms are opposites\nThey add to $0$`, `$\\cos ${deg(180 - a)} = -\\cos ${deg(a)}$\nThe two terms are opposites\nThey add to $0$`, `$\\sin ${deg(180 - a)} = \\sin ${deg(a)}$\nThe top and the bottom are equal\nThe value is $1$`, `$\\cos ${deg(180 + a)} = -\\cos ${deg(a)}$ and $\\cos ${deg(360 - a)} = \\cos ${deg(a)}$\nThe top is the opposite of the bottom\nThe value is $-1$`][i] };
        },
    ],
};

// ── Sine rule, cosine rule and area, with the ambiguous case ────────────────────
const AMBIGUOUS = {
    Medium: [
        function bothAngles(rng) {
            const A = ri(rng, 25, 50), b = ri(rng, 9, 20), s = b * sin(A), a = Math.ceil(s) + ri(rng, 1, Math.max(1, Math.floor(b - s) - 2)), B = asin(s / a), q = angleAnswer(B);
            return a >= b || a <= s + 0.4 || !clearAngle(B) || 180 - B + A > 178 ? null : { clue: `In triangle $ABC$, $a = ${a}$, $b = ${b}$ and $\\angle A = ${deg(A)}$. Find the two possible sizes of $\\angle B$, to the nearest degree.`, ...say(`$${deg(q.v)}$ or $${deg(180 - q.v)}$`), worked: `$\\sin B = \\frac{${b}\\sin ${deg(A)}}{${a}}$, so $B \\approx ${deg(B.toFixed(2))}$\nThe other angle is $180^\\circ - ${deg(B.toFixed(2))} = ${deg((180 - Number(B.toFixed(2))).toFixed(2))}$\n$${180 - q.v} + ${A} < 180$, so both are possible: $${deg(q.v)}$ and $${deg(180 - q.v)}$` };
        },
        function howManyTriangles(rng) {
            const A = ri(rng, 25, 60), b = ri(rng, 8, 20), s = b * sin(A), i = ri(rng, 0, 2), a = [Math.floor(s) - ri(rng, 1, 2), Math.ceil(s) + 1, b + ri(rng, 1, 6)][i];
            return A === 30 || a < 2 || (i === 1 && (a >= b || a - s < 0.3)) ? null : { clue: `How many different triangles $ABC$ have $a = ${a}$, $b = ${b}$ and $\\angle A = ${deg(A)}$?`, ...amount([0, 2, 1][i]), worked: `$b\\sin A = ${b}\\sin ${deg(A)} \\approx ${s.toFixed(1)}$. ${['Side $a$ is shorter than this, so it can\'t reach: $0$ triangles', `$${s.toFixed(1)} < ${a} < ${b}$, so there are $2$ triangles`, `$${a} > ${b}$, so there is $1$ triangle`][i]}` };
        },
    ],
    Hard: [
        function obtuseThenArea(rng) {
            const A = ri(rng, 25, 45), b = ri(rng, 10, 20), s = b * sin(A), a = Math.ceil(s) + ri(rng, 1, 3), B = 180 - asin(s / a), C = 180 - A - B, q = length(0.5 * a * b * sin(C), 0), Br = Math.round(B);
            return a >= b || a <= s + 0.4 || !q || C < 8 || 180 - A - Math.round(B) === 30 || !clearAngle(B) || Math.round(0.5 * a * b * sin(180 - A - Br)) !== q.v ? null : { clue: `In triangle $ABC$, $a = ${a}$ cm, $b = ${b}$ cm, $\\angle A = ${deg(A)}$ and $\\angle B$ is obtuse. Find $\\angle B$ to the nearest degree, and the area to the nearest square centimetre.`, ...say(`$${deg(Br)}$, $${q.v}$ cm²`), worked: `$\\sin B = \\frac{${b}\\sin ${deg(A)}}{${a}}$, and $B$ is obtuse, so $B \\approx ${deg(B.toFixed(2))}$, or $${deg(Br)}$ to the nearest degree\n$C \\approx 180^\\circ - ${deg(A)} - ${deg(B.toFixed(2))} = ${deg((180 - A - Number(B.toFixed(2))).toFixed(2))}$\nArea: $\\frac{1}{2} \\times ${a} \\times ${b} \\times \\sin ${deg((180 - A - Number(B.toFixed(2))).toFixed(2))} \\approx ${q.v}$` };
        },
    ],
};
export const RULES = {
    Easy: [...only(TRIG_2.sine, 'findSide', 'sineOfAngle', 'whichParts').Easy, ...only(TRIG_2.cosine, 'findSide', 'findAngle', 'squareOf').Easy, ...only(TRIG_2.area, 'findArea', 'areaObtuse').Easy],
    Medium: [...AMBIGUOUS.Medium, ...only(TRIG_2.sine, 'acuteAngle', 'obtuseAngle', 'acrossRiver').Medium, ...only(TRIG_2.cosine, 'sideObtuse', 'largestAngle', 'angleToMinute').Medium, ...only(TRIG_2.area, 'sideFromArea').Medium],
    Hard: [...AMBIGUOUS.Hard, ...only(TRIG_2.sine, 'onSlope', 'widthOfRiver', 'angleThenSide').Hard, ...only(TRIG_2.cosine, 'sharedDiagonal', 'parallelogram').Hard, ...only(TRIG_2.area, 'threeSidesArea', 'twoParts', 'angleFromArea').Hard],
};

// ── Radians, arc length and sector area ─────────────────────────────────────────
const RAD_ANGLES = [30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 300];
const sector = (r, d, missing) => ({ type: 'sector', essential: true, r, theta: d, rad: true, missing, unit: 'cm' });
export const RADIANS = {
    Easy: [
        function toRadians(rng) {
            const d = rc(rng, [...RAD_ANGLES, 18, 20, 36, 40, 72, 80, 270, 330]);
            return { clue: `Convert $${deg(d)}$ to radians. Leave the answer in terms of $\\pi$.`, ...tex(rad(d)), worked: `$${d} \\times \\frac{\\pi}{180} = ${rad(d)}$` };
        },
        function toDegrees(rng) {
            const d = rc(rng, [...RAD_ANGLES, 20, 36, 72, 108, 144, 270, 315, 330]), [, k, q] = /^(?:\\frac\{(\d*)\\pi\}\{(\d+)\})$/.exec(rad(d));
            return { clue: `Write $${rad(d)}$ radians in degrees.`, ...tex(deg(d)), worked: `$\\pi$ radians is $180^\\circ$: $\\frac{${k ? `${k} \\times ` : ''}180}{${q}} = ${d}$` };
        },
        function arcExact(rng) {
            const d = rc(rng, [30, 45, 60, 90, 120, 135, 150]), r = ri(rng, 2, 12), t = piTex(d * r, 180);
            return { clue: `An arc subtends an angle of $${rad(d)}$ at the centre of a circle of radius $${r}$ cm. Find the exact length of the arc.`, answer: t, answerDisplay: `$${t}$ cm`, worked: `$l = r\\theta = ${r} \\times ${rad(d)} = ${t}$` };
        },
        function sectorExact(rng) {
            const d = rc(rng, [30, 45, 60, 90, 120, 135]), r = 2 * ri(rng, 1, 6), t = piTex(d * r * r, 360);
            return { clue: 'Find the exact area of this sector.', answer: t, answerDisplay: `$${t}$ cm²`, worked: `$A = \\frac{1}{2}r^2\\theta = \\frac{1}{2} \\times ${r}^2 \\times ${rad(d)} = ${t}$`, diagram: sector(r, d, 'area') };
        },
        function arcDecimal(rng) {
            const th = ri(rng, 5, 28) / 10, r = ri(rng, 3, 15), l = round(r * th, 2);
            return { clue: `Find the length of an arc that subtends an angle of $${th}$ radians in a circle of radius $${r}$ m.`, ...amount(l, ' m'), worked: `$l = r\\theta = ${r} \\times ${th} = ${l}$` };
        },
        function exactRadian(rng) {
            const d = rc(rng, [30, 45, 60, 120, 135, 150, 210, 240, 300, 315]), f = rc(rng, ['sin', 'cos', 'tan']);
            return { clue: `${ask(rng)} $${trig(f, rad(d))}$.`, ...tex(exact(f, d)), worked: `$${rad(d)}$ is $${deg(d)}$, and $${trig(f, deg(d))} = ${exact(f, d)}$` };
        },
    ],
    Medium: [
        function angleFromArc(rng) {
            const r = ri(rng, 4, 15), th = ri(rng, 4, 30) / 10, l = round(r * th, 1);
            return { clue: `An arc of length $${l}$ cm is cut from a circle of radius $${r}$ cm. What angle, in radians, does it subtend at the centre?`, ...amount(th, ' radians'), worked: `$\\theta = \\frac{l}{r} = \\frac{${l}}{${r}} = ${th}$` };
        },
        function radiusFromArea(rng) {
            const d = rc(rng, [30, 45, 60, 90, 120]), r = ri(rng, 3, 12), t = piTex(d * r * r, 360);
            return { clue: `A sector has an area of $${t}$ cm² and an angle of $${rad(d)}$. Find its radius.`, ...amount(r, ' cm'), worked: `$${t} = \\frac{1}{2}r^2 \\times ${rad(d)}$, so $r^2 = ${r * r}$ and $r = ${r}$` };
        },
        function sectorPerimeter(rng) {
            const d = rc(rng, [30, 45, 60, 90, 120, 150]), r = ri(rng, 3, 12), t = piTex(d * r, 180);
            return { clue: `Find the exact perimeter of a sector with a radius of $${r}$ cm and an angle of $${rad(d)}$.`, answer: `${2 * r}+${t}`, answerDisplay: `$${2 * r} + ${t}$ cm`.replace(/\$(.*)\$/, (_, x) => `$\\left(${x}\\right)$`), worked: `Arc: $${r} \\times ${rad(d)} = ${t}$. Add two radii: $2 \\times ${r} = ${2 * r}$` };
        },
        function wiperArea(rng) {
            const d = rc(rng, [90, 120, 135, 150]), r = ri(rng, 20, 50), A = length(0.5 * r * r * d * PI / 180, 0), what = rcFresh(rng, ['wiper', 'sprinkler', 'gate', 'radar beam'], 'adv sweep'), u = what === 'wiper' ? 'cm' : 'm';
            return A && { clue: `A ${what} of length $${r}$ ${u} sweeps through an angle of $${rad(d)}$. What area does it cover, to the nearest square ${u === 'cm' ? 'centimetre' : 'metre'}?`.replace('sprinkler of length', 'sprinkler with a reach of').replace('beam of length', 'beam with a range of'), answer: A.s, answerDisplay: `${amount(A.v).answerDisplay} ${u}²`, worked: `$A = \\frac{1}{2} \\times ${r}^2 \\times ${rad(d)} \\approx ${A.v}$` };
        },
        function majorArc(rng) {
            const d = rc(rng, [45, 60, 90, 120, 135]), r = ri(rng, 3, 12), t = piTex((360 - d) * r, 180);
            return { clue: `A minor arc subtends an angle of $${rad(d)}$ in a circle of radius $${r}$ cm. Find the exact length of the major arc.`, answer: t, answerDisplay: `$${t}$ cm`, worked: `The major arc subtends $2\\pi - ${rad(d)} = ${rad(360 - d)}$. $l = ${r} \\times ${rad(360 - d)} = ${t}$` };
        },
    ],
    Hard: [
        function segment(rng) {
            const d = rc(rng, [60, 90, 120, 30, 150]), r = 2 * ri(rng, 2, 6), S = piTex(d * r * r, 360), s = exact('sin', d), T = s === '1' ? num(r * r / 2) : s === '\\frac{1}{2}' ? num(r * r / 4) : surd(r * r / 4, 3);
            return { clue: `Find the exact area of the shaded segment.`, answer: `${S}-${T}`, answerDisplay: `$\\left(${S} - ${T}\\right)$ cm²`, worked: `Sector: $\\frac{1}{2} \\times ${r}^2 \\times ${rad(d)} = ${S}$\nTriangle: $\\frac{1}{2} \\times ${r}^2 \\times \\sin${rad(d)} = ${T}$\nThe segment is the sector minus the triangle`, diagram: sector(r, d, 'segment') };
        },
        function ringPart(rng) {
            const d = rc(rng, [45, 60, 90, 120]), r = ri(rng, 2, 6), R = r + ri(rng, 2, 5), t = piTex(d * (R * R - r * r), 360);
            return { clue: `Two circles with the same centre have radii of $${r}$ cm and $${R}$ cm. Find the exact area between them inside an angle of $${rad(d)}$ at the centre.`, answer: t, answerDisplay: `$${t}$ cm²`, worked: `Subtract the small sector from the large one\n$\\frac{1}{2} \\times ${rad(d)} \\times (${R}^2 - ${r}^2)$\n$\\frac{1}{2} \\times ${rad(d)} \\times ${R * R - r * r} = ${t}$` };
        },
        function bothKnown(rng) {
            const r = ri(rng, 4, 14), th = ri(rng, 5, 25) / 10, l = round(r * th, 1), A = round(r * l / 2, 2);
            return { clue: `A sector has an arc of $${l}$ cm and an area of $${A}$ cm². Find its radius and its angle in radians.`, ...say(`$r = ${r}$ cm, $\\theta = ${th}$`), worked: `$l = r\\theta$ and $A = \\frac{1}{2}r^2\\theta$, so $A = \\frac{1}{2}rl$\n$${A} = \\frac{1}{2} \\times r \\times ${l}$, so $r = ${r}$\n$\\theta = ${l} \\div ${r} = ${th}$` };
        },
        function beltRound(rng) {
            const r = ri(rng, 2, 9), P = `${6 * r}`, C = piTex(2 * r);
            return { clue: `Three identical pipes, each of radius $${r}$ cm, touch each other and are held together by a tight band. Find the exact length of the band.`, answer: `${P}+${C}`, answerDisplay: `$(${P} + ${C})$ cm`, worked: `Three straight parts, each $2 \\times ${r} = ${2 * r}$ cm, make $${P}$ cm\nThe three arcs each turn through $\\frac{2\\pi}{3}$, so together they make one circle\n$2 \\times \\pi \\times ${r} = ${C}$` };
        },
        function fixedPerimeter(rng) {
            const th = rc(rng, [0.5, 1, 1.5, 2, 2.5, 3]), r = ri(rng, 4, 12), P = r * (2 + th), A = 0.5 * r * r * th;
            return { clue: `A sector with an angle of $${th}$ radians has a perimeter of $${P}$ cm. Find its area.`, ...amount(A, ' cm²'), worked: `$P = 2r + r\\theta$, so $${2 + th}r = ${P}$\n$r = ${P} \\div ${2 + th} = ${r}$\n$A = \\frac{1}{2} \\times ${r}^2 \\times ${th} = ${A}$` };
        },
    ],
};

// ── Graphs of sin, cos and tan ──────────────────────────────────────────────────
const NAMES = { sin: '\\sin x', cos: '\\cos x', tan: '\\tan x' };
const wave = (curves, more = {}) => ({ type: 'curves', essential: true, x: [0, 2 * PI], y: [-1.5, 1.5], xPi: 2, yStep: 1, W: 240, H: 104, curves, ...more });
export const GRAPHS = {
    Easy: [
        function nameIt(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), s = rng() < 0.3 ? -1 : 1, g = s < 0 ? `-${NAMES[f]}` : NAMES[f];
            return { ...mcq(rng, 'Which function is shown?', [`$y = ${g}$`, ...['\\sin x', '\\cos x', '\\tan x', '-\\sin x', '-\\cos x'].filter(t => t !== g).slice(0, 3).map(t => `$y = ${t}$`)]), worked: f === 'tan' ? 'It has vertical asymptotes and repeats every $\\pi$' : `At $x = 0$ the graph is at $${f === 'sin' ? 0 : s}$, and it ${f === 'sin' ? (s > 0 ? 'rises' : 'falls') : 'turns'} there`, diagram: f === 'tan' ? wave([{ f, a: s }], { y: [-4, 4], yStep: 2, asymptotes: true }) : wave([{ f, a: s }]) };
        },
        function periodOf(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), d = rng() < 0.5, what = rc(rng, ['period', 'range']);
            return what === 'period' ? { clue: `What is the period of $y = ${NAMES[f]}$, in ${d ? 'degrees' : 'radians'}?`, ...tex(f === 'tan' ? (d ? deg(180) : '\\pi') : d ? deg(360) : '2\\pi'), worked: `$${NAMES[f]}$ repeats after ${f === 'tan' ? 'half a turn' : 'a full turn'}: $${f === 'tan' ? (d ? deg(180) : '\\pi') : d ? deg(360) : '2\\pi'}$` }
                : { clue: `State the range of $y = ${NAMES[f]}$.`, ...(f === 'tan' ? say('All real numbers') : tex('-1 \\le y \\le 1')), worked: f === 'tan' ? 'The graph goes up and down without limit' : 'The greatest value is $1$ and the least is $-1$' };
        },
        function zeroesOf(rng) {
            const f = rc(rng, ['sin', 'cos']), d = rng() < 0.5, z = f === 'sin' ? [0, 180, 360] : [90, 270], w = (v) => (d ? deg(v) : rad(v));
            return { clue: `Where does $y = ${NAMES[f]}$ cut the $x$-axis for $0 \\le x \\le ${w(360)}$?`, ...say(z.map(v => `$${w(v)}$`).join(', ')), worked: `$${NAMES[f]} = 0$ at $${z.map(w).join('$, $')}$` };
        },
        function symmetry(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']);
            return { clue: `Is $y = ${NAMES[f]}$ an even or an odd function?`, ...say(f === 'cos' ? 'Even' : 'Odd'), worked: `$${trig(f, '(-x)').replace('((', '(').replace('))', ')')} = ${f === 'cos' ? '' : '-'}${NAMES[f]}$` };
        },
        function readPoint(rng) {
            const f = rc(rng, ['sin', 'cos']), d = rc(rng, [0, 90, 180, 270, 360]);
            return { clue: `The graph shows $y = ${NAMES[f]}$. Read the value of $y$ at $x = ${rad(d)}$.`, ...tex(exact(f, d)), worked: `$${d ? trig(f, rad(d)) : trig(f, '0')} = ${exact(f, d)}$`, diagram: wave([{ f }]) };
        },
        function asymptoteTan(rng) {
            const d = rng() < 0.5, k = ri(rng, 1, 2);
            return { clue: `Write the equations of the vertical asymptotes of $y = \\tan x$ for $0 \\le x \\le ${d ? deg(360 * k) : rad(360 * k)}$.`, ...say(Array.from({ length: 2 * k }, (_, i) => `$x = ${d ? deg(90 + 180 * i) : rad(90 + 180 * i)}$`).join(', ')), worked: `$\\tan x$ has no value where $\\cos x = 0$, first at $${d ? deg(90) : rad(90)}$ and then every $${d ? deg(180) : '\\pi'}$: ${Array.from({ length: 2 * k }, (_, i) => `$${d ? deg(90 + 180 * i) : rad(90 + 180 * i)}$`).join(', ')}` };
        },
    ],
    Medium: [
        function sketchOne(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), i = ri(rng, 0, 2), [a, b, xp] = [[0, 2 * PI, 2], [-PI, PI, 2], [0, 4 * PI, 1]][i], t = (v) => (v === 0 ? '0' : piTex(Math.round(v / PI * 2), 2)), w = f === 'tan' ? { y: [-4, 4], yStep: 2 } : {};
            return { clue: `Sketch $y = ${NAMES[f]}$ for $${t(a)} \\le x \\le ${t(b)}$.`, ...say('See the graph'), worked: f === 'tan' ? 'Zeroes at multiples of $\\pi$, with an asymptote halfway between each pair' : `Mark every $\\frac{\\pi}{2}$: the curve starts at $(${t(a)}, ${exact(f, Math.round(a / PI * 180))})$ and stays between $-1$ and $1$`, diagram: wave([], { x: [a, b], xPi: xp, ...w }), answerDiagram: wave([{ f }], { x: [a, b], xPi: xp, ...w, ...(f === 'tan' ? { asymptotes: true } : {}) }) };
        },
        function solveFromGraph(rng) {
            const f = rc(rng, ['sin', 'cos']), k = rc(rng, [0.5, -0.5]), s = solutions(f, k > 0 ? '\\frac{1}{2}' : '-\\frac{1}{2}');
            return { clue: `Use the graph to solve $${NAMES[f]} = ${k}$ for $0 \\le x \\le 2\\pi$.`, ...say(s.map(d => `$x = ${rad(d)}$`).join(' or ')), worked: `The line $y = ${k}$ meets the curve twice, at $x = ${rad(s[0])}$ and $x = ${rad(s[1])}$`, diagram: wave([{ f }, { f: 'poly', c: [k], color: 'm' }], { xPi: 6 }) };
        },
        function numberOfSolutions(rng) {
            const f = rc(rng, ['sin', 'cos']), k = rc(rng, ['0.3', '-0.7', '0.9', '1', '-1', '1.5']), m = rc(rng, [1, 2, 3]), v = +k, per = Math.abs(v) < 1 ? 2 : Math.abs(v) > 1 ? 0 : 1, c = f === 'cos' && v === 1 ? m + 1 : per * m;
            return { clue: `How many solutions does $${NAMES[f]} = ${k}$ have for $0 \\le x \\le ${piTex(2 * m)}$?`, ...amount(c), worked: per === 0 ? `The values of $${NAMES[f]}$ go only from $-1$ to $1$, so there are $0$ solutions` : `The line $y = ${k}$ ${per === 2 ? 'meets each wave twice' : 'touches the curve once in each wave'}${f === 'cos' && v === 1 ? ', and at $0$' : ''}. The domain holds $${m}$ wave${m > 1 ? 's' : ''}, so there ${c === 1 ? 'is $1$ solution' : `are $${c}$ solutions`}` };
        },
        function increasingWhere(rng) {
            const [f, d, iv] = rcFresh(rng, [['sin', 'decreasing', [90, 270]], ['cos', 'decreasing', [0, 180]], ['cos', 'increasing', [180, 360]], ['sin', 'negative', [180, 360]], ['sin', 'positive', [0, 180]], ['cos', 'negative', [90, 270]]], 'adv incr');
            return { clue: `For what values of $x$ between $0$ and $2\\pi$ is $${NAMES[f]}$ ${d}?`, ...tex(`${rad(iv[0])} < x < ${rad(iv[1])}`), worked: `On the graph, the curve ${d === 'decreasing' ? 'falls' : d === 'increasing' ? 'rises' : d === 'negative' ? 'is below the axis' : 'is above the axis'} between $${rad(iv[0])}$ and $${rad(iv[1])}$`, diagram: wave([{ f }]) };
        },
        function whereEqual(rng) {
            const s = rng() < 0.5 ? 1 : -1, a = s > 0 ? [45, 225] : [135, 315];
            return { clue: `For $0 \\le x \\le 2\\pi$, find where the graphs of $y = \\sin x$ and $y = ${s < 0 ? '-' : ''}\\cos x$ meet.`, ...say(a.map(d => `$\\left(${rad(d)}, ${exact('sin', d)}\\right)$`).join(', ')), worked: `$\\sin x = ${s < 0 ? '-' : ''}\\cos x$ gives $\\tan x = ${s}$, so $x = ${rad(a[0])}$ or $x = ${rad(a[1])}$. The heights are $${exact('sin', a[0])}$ and $${exact('sin', a[1])}$`, diagram: wave([{ f: 'sin' }, { f: 'cos', a: s, color: 'm', dash: true }]) };
        },
    ],
    Hard: [
        function inequalityGraph(rng) {
            const f = rc(rng, ['sin', 'cos']), v = rc(rng, ['\\frac{1}{2}', '\\frac{\\sqrt{3}}{2}', '\\frac{1}{\\sqrt{2}}']), s = solutions(f, v), up = f === 'sin';
            return { clue: `Solve $${NAMES[f]} ${up ? '>' : '<'} ${v}$ for $0 \\le x \\le 2\\pi$.`, ...tex(`${rad(s[0])} < x < ${rad(s[1])}`), worked: `$${NAMES[f]} = ${v}$ at $x = ${rad(s[0])}$ and $x = ${rad(s[1])}$\nDraw the line $y = ${v}$ on the graph\nThe curve is ${up ? 'above' : 'below'} the line between the two points` };
        },
        function countCrossings(rng) {
            const m = ri(rng, 4, 9);
            // sin x = x/m: count by sign changes
            let k = 0, p = Math.sin(1e-4) - 1e-4 / m; for (let i = 1; i <= 40000; i++) { const x = 1e-4 + i * (m + 1) / 40000, y = Math.sin(x) - x / m; if (p * y < 0) k++; p = y; }
            const N = 2 * k + 1;
            return { clue: `The line $y = \\frac{x}{${m}}$ is drawn on the graph of $y = \\sin x$. How many solutions does $\\sin x = \\frac{x}{${m}}$ have?`, ...amount(N), worked: `The line stays between $-1$ and $1$ only for $-${m} \\le x \\le ${m}$\nFor $x > 0$ it crosses the curve $${k}$ time${k > 1 ? 's' : ''}, and by symmetry the same for $x < 0$\nWith $x = 0$: $2 \\times ${k} + 1 = ${N}$`, diagram: wave([{ f: 'sin' }, { f: 'poly', c: [0, 1 / m], color: 'm' }], { x: [-m - 1, m + 1], xPi: undefined, xStep: 2, W: 260 }) };
        },
        function areaTriangleGraph(rng) {
            const k = rc(rng, [1, 2, 3]), f = rc(rng, ['sin', 'cos']);
            return { clue: `$A$ and $B$ are two neighbouring maximum points of $y = ${k === 1 ? '' : k}\\${f} x$, and $C$ is the minimum point between them. Find the exact area of triangle $ABC$.`, answer: piTex(2 * k), answerDisplay: `$${piTex(2 * k)}$ square units`, worked: `$AB$ is one period: $2\\pi$\nThe height is from $-${k}$ to $${k}$: $${2 * k}$\nArea: $\\frac{1}{2} \\times 2\\pi \\times ${2 * k} = ${piTex(2 * k)}$` };
        },
        function orderValues(rng) {
            const a = ri(rng, 12, 40), L = [[`\\sin ${deg(a)}`, sin(a)], [`\\cos ${deg(a)}`, cos(a)], [`\\sin ${deg(180 + a)}`, -sin(a)], [`\\cos ${deg(180 + a)}`, -cos(a)]], S = [...L].sort((p, q) => p[1] - q[1]);
            return { clue: `Without a calculator, write in order from least to greatest: $${shuffled(rng, L).map(t => t[0]).join('$, $')}$.`, ...say(S.map(t => `$${t[0]}$`).join(', ')), worked: `$${deg(a)} < 45^\\circ$, so $\\sin ${deg(a)} < \\cos ${deg(a)}$, and both are positive\n$\\sin ${deg(180 + a)} = -\\sin ${deg(a)}$ and $\\cos ${deg(180 + a)} = -\\cos ${deg(a)}$\nThe negatives go in the opposite order` };
        },
        function tanMeets(rng) {
            const s = rng() < 0.5 ? 1 : -1;
            return { clue: `For $0 \\le x \\le 2\\pi$, for what values of $x$ is $\\tan x ${s > 0 ? '\\ge 1' : '\\le -1'}$? Use a graph.`, ...say(s > 0 ? '$\\frac{\\pi}{4} \\le x < \\frac{\\pi}{2}$ or $\\frac{5\\pi}{4} \\le x < \\frac{3\\pi}{2}$' : '$\\frac{\\pi}{2} < x \\le \\frac{3\\pi}{4}$ or $\\frac{3\\pi}{2} < x \\le \\frac{7\\pi}{4}$'), worked: `$\\tan x = ${s}$ at $x = ${s > 0 ? '\\frac{\\pi}{4}$ and $\\frac{5\\pi}{4}' : '\\frac{3\\pi}{4}$ and $\\frac{7\\pi}{4}'}$\nThe asymptotes are $x = \\frac{\\pi}{2}$ and $x = \\frac{3\\pi}{2}$\nThe curve is ${s > 0 ? 'above $1$ from each of these points up to the next asymptote' : 'below $-1$ from each asymptote to the next of these points'}`, diagram: wave([{ f: 'tan' }, { f: 'poly', c: [s], color: 'm' }], { y: [-4, 4], yStep: 1, asymptotes: [0], xPi: 4 }) };
        },
    ],
};

// ── Identities ──────────────────────────────────────────────────────────────────
const CO = '\\operatorname{cosec}', TH = '\\theta';
const RECIP = [[`\\frac{1}{\\cos ${TH}}`, `\\sec ${TH}`], [`\\frac{1}{\\sin ${TH}}`, `${CO}${TH}`], [`\\frac{1}{\\tan ${TH}}`, `\\cot ${TH}`], [`\\frac{\\sin ${TH}}{\\cos ${TH}}`, `\\tan ${TH}`], [`\\frac{\\cos ${TH}}{\\sin ${TH}}`, `\\cot ${TH}`]];
export const IDENTITIES = {
    Easy: [
        function reciprocalName(rng) {
            const [t, v] = rcFresh(rng, RECIP, 'adv recip');
            return { clue: `Write $${t}$ as a single trigonometric ratio.`, ...tex(v), worked: `By definition, $${v} = ${t}$` };
        },
        function reciprocalValue(rng) {
            const f = rc(rng, ['sec', 'cosec', 'cot']), d = rc(rng, [30, 45, 60]), b = { sec: 'cos', cosec: 'sin', cot: 'tan' }[f];
            return { clue: `${ask(rng)} $${trig(f, deg(d))}$.`, ...tex(exact(f, d)), worked: `It is the reciprocal of $\\${b} ${deg(d)} = ${exact(b, d)}$, which is $${exact(f, d)}$` };
        },
        function complementary(rng) {
            const a = ri(rng, 12, 78), [f, g] = rc(rng, [['sin', 'cos'], ['cos', 'sin'], ['tan', 'cot'], ['sec', 'cosec']]);
            return { clue: `Write $${trig(f, deg(a))}$ in terms of $${g === 'cosec' ? CO : `\\${g}`}$.`, ...tex(trig(g, deg(90 - a))), worked: `$${trig(f, TH)} = ${trig(g, `(90^\\circ - ${TH})`).replace('((', '(').replace('))', ')')}$, and $90 - ${a} = ${90 - a}$` };
        },
        function pythagorean(rng) {
            const [t, v, w] = rcFresh(rng, [[`1 - \\sin^2 ${TH}`, `\\cos^2 ${TH}`, `\\sin^2 ${TH} + \\cos^2 ${TH} = 1`], [`1 - \\cos^2 ${TH}`, `\\sin^2 ${TH}`, `\\sin^2 ${TH} + \\cos^2 ${TH} = 1`], [`1 + \\tan^2 ${TH}`, `\\sec^2 ${TH}`, `1 + \\tan^2 ${TH} = \\sec^2 ${TH}`], [`\\sec^2 ${TH} - 1`, `\\tan^2 ${TH}`, `1 + \\tan^2 ${TH} = \\sec^2 ${TH}`], [`1 + \\cot^2 ${TH}`, `${CO}^2 ${TH}`, `1 + \\cot^2 ${TH} = ${CO}^2 ${TH}`]], 'adv pyth');
            return { clue: `Simplify $${t}$.`, ...tex(v), worked: `Rearrange the identity $${w}$` };
        },
        function sumOfSquares(rng) {
            const a = ri(rng, 11, 79), k = ri(rng, 2, 9), x = rc(rng, [`${deg(a)}`, '3\\theta', 'A', '2x']);
            return { clue: `Evaluate $${k}\\sin^2 ${x} + ${k}\\cos^2 ${x}$.`, ...amount(k), worked: `$${k}(\\sin^2 ${x} + \\cos^2 ${x})$, and the bracket equals $1$` };
        },
        function simplifyProduct(rng) {
            const [t, v, w] = rcFresh(rng, [[`\\sin ${TH}\\cot ${TH}`, `\\cos ${TH}`, `\\cot ${TH} = \\frac{\\cos ${TH}}{\\sin ${TH}}`], [`\\cos ${TH}\\tan ${TH}`, `\\sin ${TH}`, `\\tan ${TH} = \\frac{\\sin ${TH}}{\\cos ${TH}}`], [`\\tan ${TH}\\cot ${TH}`, '1', `\\cot ${TH} = \\frac{1}{\\tan ${TH}}`], [`\\cos ${TH}\\sec ${TH}`, '1', `\\sec ${TH} = \\frac{1}{\\cos ${TH}}`], [`\\sin ${TH}\\sec ${TH}`, `\\tan ${TH}`, `\\sec ${TH} = \\frac{1}{\\cos ${TH}}`], [`\\cos ${TH}${CO}${TH}`, `\\cot ${TH}`, `${CO}${TH} = \\frac{1}{\\sin ${TH}}`]], 'adv simp prod');
            return { clue: `Simplify $${t}$.`, ...tex(v), worked: `Use $${w}$ and cancel: the result is $${v}$` };
        },
    ],
    Medium: [
        function simplifyTwo(rng) {
            const [t, v, w] = rcFresh(rng, [[`\\frac{1 - \\cos^2 ${TH}}{\\sin ${TH}}`, `\\sin ${TH}`, `1 - \\cos^2 ${TH} = \\sin^2 ${TH}`], [`\\tan ${TH}\\sqrt{1 - \\sin^2 ${TH}}`, `\\sin ${TH}`, `\\sqrt{1 - \\sin^2 ${TH}} = \\cos ${TH}`], [`\\frac{\\sec^2 ${TH} - 1}{\\tan ${TH}}`, `\\tan ${TH}`, `\\sec^2 ${TH} - 1 = \\tan^2 ${TH}`], [`\\cos ${TH}(\\sec ${TH} - \\cos ${TH})`, `\\sin^2 ${TH}`, `\\cos ${TH}\\sec ${TH} = 1`], [`\\sin^2 ${TH}(1 + \\cot^2 ${TH})`, '1', `1 + \\cot^2 ${TH} = ${CO}^2 ${TH}`], [`\\frac{\\tan ${TH}}{\\sec ${TH}}`, `\\sin ${TH}`, `\\frac{\\sin ${TH}}{\\cos ${TH}} \\times \\cos ${TH}$ and $\\sec ${TH} = \\frac{1}{\\cos ${TH}}`], [`(1 - \\sin ${TH})(1 + \\sin ${TH})`, `\\cos^2 ${TH}`, `(1 - \\sin ${TH})(1 + \\sin ${TH}) = 1 - \\sin^2 ${TH}`], [`\\cos^2 ${TH}(1 + \\tan^2 ${TH})`, '1', `1 + \\tan^2 ${TH} = \\sec^2 ${TH}`]], 'adv simp two');
            return { clue: `Simplify $${t}$${/sqrt/.test(t) ? `, where $${TH}$ is acute` : ''}.`, ...tex(v), worked: `Use $${w}$. This leaves $${v}$` };
        },
        function fromOne(rng) {
            const [a, b, c] = rc(rng, TRIPLE), [f, x, g, y] = rc(rng, [['tan', [a, b], 'sec', [c, b]], ['sec', [c, b], 'tan', [a, b]], ['cot', [b, a], 'cosec', [c, a]], ['cosec', [c, a], 'cot', [b, a]]]);
            return { clue: `$${TH}$ is acute and $${trig(f, TH)} = \\frac{${x[0]}}{${x[1]}}$. Use an identity to find the exact value of $${trig(g, TH)}$.`, ...tex(`\\frac{${y[0]}}{${y[1]}}`), worked: `$${g === 'sec' || f === 'sec' ? `\\sec^2 ${TH} = 1 + \\tan^2 ${TH}` : `${CO}^2 ${TH} = 1 + \\cot^2 ${TH}`}$, so $${g === 'cosec' ? CO : `\\${g}`}^2 ${TH} = \\frac{${y[0] ** 2}}{${y[1] ** 2}}$. The angle is acute, so take the positive root, $\\frac{${y[0]}}{${y[1]}}$` };
        },
        function reciprocalAny(rng) {
            const f = rc(rng, ['sec', 'cosec', 'cot']), d = rc(rng, [120, 135, 150, 210, 225, 240, 300, 315, 330]), useRad = rng() < 0.5;
            return { clue: `${ask(rng)} $${trig(f, useRad ? rad(d) : deg(d))}$.`, ...tex(exact(f, d)), worked: `The related angle is $${useRad ? rad(related(d)) : deg(related(d))}$ in the ${QUAD[quadrant(d)]} quadrant, where the ratio is ${/^-/.test(exact(f, d)) ? 'negative' : 'positive'}. $${trig(f, deg(related(d)))} = ${exact(f, related(d))}$${/^-/.test(exact(f, d)) ? `, so the value is $${exact(f, d)}$` : ''}` };
        },
        function complementSolve(rng) {
            const a = ri(rng, 10, 30), m = ri(rng, 1, 2), x = (90 - a) / (m + 1), [f, g] = rc(rng, [['sin', 'cos'], ['tan', 'cot'], ['cos', 'sin']]);
            return !Number.isInteger(x) ? null : { clue: `Find the acute angle $x$ if $\\${f}(${m === 1 ? '' : m}x + ${deg(a)}) = \\${g} x$.`, ...tex(`x = ${deg(x)}`), worked: `The two angles add to $90^\\circ$: $${m + 1}x + ${a} = 90$, so $x = ${90 - a} \\div ${m + 1} = ${x}$` };
        },
        function excluded(rng) {
            const [f, v, b] = rcFresh(rng, [['\\sec x', [90, 270], '\\cos x'], [`${CO} x`, [0, 180, 360], '\\sin x'], ['\\cot x', [0, 180, 360], '\\sin x'], ['\\tan x', [90, 270], '\\cos x']], 'adv excl');
            return { clue: `For $0 \\le x \\le 2\\pi$, for what values of $x$ is $${f}$ not defined?`, ...say(v.map(d => `$${rad(d)}$`).join(', ')), worked: `Its denominator is $${b}$, which is $0$ at $${v.map(rad).join('$, $')}$` };
        },
    ],
    Hard: [
        function addFractions(rng) {
            const [t, v, w] = rcFresh(rng, [[`\\frac{1}{1 - \\sin ${TH}} + \\frac{1}{1 + \\sin ${TH}}`, `2\\sec^2 ${TH}`, ['1 - \\sin^2', '\\cos^2', '2']], [`\\frac{1}{1 - \\cos ${TH}} + \\frac{1}{1 + \\cos ${TH}}`, `2${CO}^2 ${TH}`, ['1 - \\cos^2', '\\sin^2', '2']], [`\\frac{\\cos ${TH}}{1 - \\sin ${TH}} - \\frac{\\cos ${TH}}{1 + \\sin ${TH}}`, `2\\tan ${TH}`, ['1 - \\sin^2', '\\cos^2', `2\\sin ${TH}\\cos ${TH}`]], [`\\frac{\\sin ${TH}}{1 - \\cos ${TH}} - \\frac{\\sin ${TH}}{1 + \\cos ${TH}}`, `2\\cot ${TH}`, ['1 - \\cos^2', '\\sin^2', `2\\sin ${TH}\\cos ${TH}`]]], 'adv addfrac');
            return { clue: `Simplify $${t}$.`, ...tex(v), worked: `The common denominator is $${w[0]} ${TH}$, which equals $${w[1]} ${TH}$\nThe numerator becomes $${w[2]}$\n$\\frac{${w[2]}}{${w[1]} ${TH}} = ${v}$` };
        },
        function givenRelation(rng) {
            const k = ri(rng, 2, 6), up = rng() < 0.5;
            return { clue: `If $\\sec ${TH} ${up ? '+' : '-'} \\tan ${TH} = ${k}$, find the exact value of $\\sec ${TH}$.`, ...tex(num([k * k + 1, 2 * k])), worked: `$\\sec^2 ${TH} - \\tan^2 ${TH} = 1$, so $(\\sec ${TH} + \\tan ${TH})(\\sec ${TH} - \\tan ${TH}) = 1$\n$\\sec ${TH} ${up ? '-' : '+'} \\tan ${TH} = \\frac{1}{${k}}$\nAdd the two: $2\\sec ${TH} = ${k} + \\frac{1}{${k}}$, so $\\sec ${TH} = ${num([k * k + 1, 2 * k])}$` };
        },
        function squareOfSum(rng) {
            const a = ri(rng, 1, 3), b = ri(rng, a + 1, 5), s = num([a, b]);
            return { clue: `If $\\sin ${TH} + \\cos ${TH} = ${s}$, find the exact value of $\\sin ${TH}\\cos ${TH}$.`, ...tex(num([a * a - b * b, 2 * b * b])), worked: `Square both sides: $\\sin^2 ${TH} + 2\\sin ${TH}\\cos ${TH} + \\cos^2 ${TH} = ${num([a * a, b * b])}$\n$1 + 2\\sin ${TH}\\cos ${TH} = ${num([a * a, b * b])}$\n$\\sin ${TH}\\cos ${TH} = ${num([a * a - b * b, 2 * b * b])}$` };
        },
        function eliminate(rng) {
            const a = ri(rng, 2, 7), b = ri(rng, 2, 7), i = ri(rng, 0, 1);
            return a === b && i === 0 ? { clue: `If $x = ${a}\\cos ${TH}$ and $y = ${a}\\sin ${TH}$, eliminate $${TH}$ to find an equation in $x$ and $y$.`, ...tex(`x^2 + y^2 = ${a * a}`), worked: `$\\cos ${TH} = \\frac{x}{${a}}$ and $\\sin ${TH} = \\frac{y}{${a}}$\n$\\cos^2 ${TH} + \\sin^2 ${TH} = 1$\n$\\frac{x^2}{${a * a}} + \\frac{y^2}{${a * a}} = 1$, so $x^2 + y^2 = ${a * a}$` }
                : i ? { clue: `If $x = ${a}\\sec ${TH}$ and $y = ${b}\\tan ${TH}$, eliminate $${TH}$ to find an equation in $x$ and $y$.`, ...tex(`\\frac{x^2}{${a * a}} - \\frac{y^2}{${b * b}} = 1`), worked: `$\\sec ${TH} = \\frac{x}{${a}}$ and $\\tan ${TH} = \\frac{y}{${b}}$\n$\\sec^2 ${TH} - \\tan^2 ${TH} = 1$\n$\\frac{x^2}{${a * a}} - \\frac{y^2}{${b * b}} = 1$` } : { clue: `If $x = ${a}\\cos ${TH}$ and $y = ${b}\\sin ${TH}$, eliminate $${TH}$ to find an equation in $x$ and $y$.`, ...tex(`\\frac{x^2}{${a * a}} + \\frac{y^2}{${b * b}} = 1`), worked: `$\\cos ${TH} = \\frac{x}{${a}}$ and $\\sin ${TH} = \\frac{y}{${b}}$\n$\\cos^2 ${TH} + \\sin^2 ${TH} = 1$\n$\\frac{x^2}{${a * a}} + \\frac{y^2}{${b * b}} = 1$` };
        },
        function simplifyLong(rng) {
            const [t, v, w] = rcFresh(rng, [[`\\frac{\\sin ${TH}}{1 + \\cos ${TH}} + \\frac{1 + \\cos ${TH}}{\\sin ${TH}}`, `2${CO}${TH}`, [`\\sin^2 ${TH} + (1 + \\cos ${TH})^2 = 2 + 2\\cos ${TH}`, `\\frac{2(1 + \\cos ${TH})}{\\sin ${TH}(1 + \\cos ${TH})}`]], [`\\frac{\\sin^3 ${TH} + \\sin ${TH}\\cos^2 ${TH}}{\\cos ${TH}}`, `\\tan ${TH}`, [`\\sin ${TH}(\\sin^2 ${TH} + \\cos^2 ${TH}) = \\sin ${TH}`, `\\frac{\\sin ${TH}}{\\cos ${TH}}`]], [`\\frac{\\cos^4 ${TH} - \\sin^4 ${TH}}{\\cos^2 ${TH} - \\sin^2 ${TH}}`, '1', [`(\\cos^2 ${TH} - \\sin^2 ${TH})(\\cos^2 ${TH} + \\sin^2 ${TH})`, `\\cos^2 ${TH} + \\sin^2 ${TH}`]], [`\\tan ${TH} + \\cot ${TH}`, `\\sec ${TH}${CO}${TH}`, [`\\frac{\\sin ${TH}}{\\cos ${TH}} + \\frac{\\cos ${TH}}{\\sin ${TH}}`, `\\frac{\\sin^2 ${TH} + \\cos^2 ${TH}}{\\sin ${TH}\\cos ${TH}}`]], [`(\\sin ${TH} + \\cos ${TH})^2 + (\\sin ${TH} - \\cos ${TH})^2`, '2', [`1 + 2\\sin ${TH}\\cos ${TH}`, `1 - 2\\sin ${TH}\\cos ${TH}`]]], 'adv simp long');
            return { clue: `Simplify $${t}$.`, ...tex(v), worked: /\)\^2 \+ \(/.test(t) ? `The first square is $${w[0]}$\nThe second square is $${w[1]}$\nThey add to $2$` : `The numerator is $${w[0]}$\nThis gives $${w[1]}$\nThe result is $${v}$`.replace('The numerator is $\\frac', 'Write it as $\\frac') };
        },
    ],
};

/** [the two sides, the working in order] for a proof to write out. */
const PROOFS = {
    Easy: [
        [`\\cos ${TH}\\tan ${TH} = \\sin ${TH}`, [`\\cos ${TH} \\times \\frac{\\sin ${TH}}{\\cos ${TH}}`, `\\sin ${TH}`]],
        [`\\sin ${TH}\\cot ${TH} = \\cos ${TH}`, [`\\sin ${TH} \\times \\frac{\\cos ${TH}}{\\sin ${TH}}`, `\\cos ${TH}`]],
        [`\\frac{\\tan ${TH}}{\\sin ${TH}} = \\sec ${TH}`, [`\\frac{\\sin ${TH}}{\\cos ${TH}} \\times \\frac{1}{\\sin ${TH}}`, `\\frac{1}{\\cos ${TH}}`, `\\sec ${TH}`]],
        [`\\sin ${TH}\\sec ${TH} = \\tan ${TH}`, [`\\sin ${TH} \\times \\frac{1}{\\cos ${TH}}`, `\\tan ${TH}`]],
        [`(1 - \\cos ${TH})(1 + \\cos ${TH}) = \\sin^2 ${TH}`, [`1 - \\cos^2 ${TH}`, `\\sin^2 ${TH}`]],
        [`\\cos ${TH}${CO}${TH} = \\cot ${TH}`, [`\\cos ${TH} \\times \\frac{1}{\\sin ${TH}}`, `\\cot ${TH}`]],
        [`(\\sec ${TH} - 1)(\\sec ${TH} + 1) = \\tan^2 ${TH}`, [`\\sec^2 ${TH} - 1`, `\\tan^2 ${TH}`]],
        [`\\frac{\\cos ${TH}}{\\sec ${TH}} = 1 - \\sin^2 ${TH}`, [`\\cos ${TH} \\times \\cos ${TH}`, `\\cos^2 ${TH}`, `1 - \\sin^2 ${TH}`]],
    ],
    Medium: [
        [`\\tan ${TH} + \\cot ${TH} = \\sec ${TH}${CO}${TH}`, [`\\frac{\\sin ${TH}}{\\cos ${TH}} + \\frac{\\cos ${TH}}{\\sin ${TH}}`, `\\frac{\\sin^2 ${TH} + \\cos^2 ${TH}}{\\sin ${TH}\\cos ${TH}}`, `\\sec ${TH}${CO}${TH}`]],
        [`\\sec ${TH} - \\cos ${TH} = \\sin ${TH}\\tan ${TH}`, [`\\frac{1 - \\cos^2 ${TH}}{\\cos ${TH}}`, `\\frac{\\sin^2 ${TH}}{\\cos ${TH}}`, `\\sin ${TH}\\tan ${TH}`]],
        [`${CO}${TH} - \\sin ${TH} = \\cos ${TH}\\cot ${TH}`, [`\\frac{1 - \\sin^2 ${TH}}{\\sin ${TH}}`, `\\frac{\\cos^2 ${TH}}{\\sin ${TH}}`, `\\cos ${TH}\\cot ${TH}`]],
        [`(\\sin ${TH} + \\cos ${TH})^2 = 1 + 2\\sin ${TH}\\cos ${TH}`, [`\\sin^2 ${TH} + 2\\sin ${TH}\\cos ${TH} + \\cos^2 ${TH}`, `1 + 2\\sin ${TH}\\cos ${TH}`]],
        [`\\cos^4 ${TH} - \\sin^4 ${TH} = \\cos^2 ${TH} - \\sin^2 ${TH}`, [`(\\cos^2 ${TH} - \\sin^2 ${TH})(\\cos^2 ${TH} + \\sin^2 ${TH})`, `\\cos^2 ${TH} - \\sin^2 ${TH}`]],
        [`\\sin^2 ${TH}\\cot^2 ${TH} + \\sin^2 ${TH} = 1`, [`\\sin^2 ${TH}(\\cot^2 ${TH} + 1)`, `\\sin^2 ${TH}${CO}^2 ${TH}`, '1']],
        [`\\frac{1 + \\tan^2 ${TH}}{1 + \\cot^2 ${TH}} = \\tan^2 ${TH}`, [`\\frac{\\sec^2 ${TH}}{${CO}^2 ${TH}}`, `\\frac{\\sin^2 ${TH}}{\\cos^2 ${TH}}`, `\\tan^2 ${TH}`]],
        [`\\tan^2 ${TH} - \\sin^2 ${TH} = \\tan^2 ${TH}\\sin^2 ${TH}`, [`\\tan^2 ${TH} - \\tan^2 ${TH}\\cos^2 ${TH}`, `\\tan^2 ${TH}(1 - \\cos^2 ${TH})`, `\\tan^2 ${TH}\\sin^2 ${TH}`]],
    ],
    Hard: [
        [`\\frac{1 - \\cos ${TH}}{\\sin ${TH}} = \\frac{\\sin ${TH}}{1 + \\cos ${TH}}`, [`\\frac{(1 - \\cos ${TH})(1 + \\cos ${TH})}{\\sin ${TH}(1 + \\cos ${TH})}`, `\\frac{\\sin^2 ${TH}}{\\sin ${TH}(1 + \\cos ${TH})}`, `\\frac{\\sin ${TH}}{1 + \\cos ${TH}}`]],
        [`\\frac{\\cos ${TH}}{1 - \\sin ${TH}} = \\sec ${TH} + \\tan ${TH}`, [`\\frac{\\cos ${TH}(1 + \\sin ${TH})}{1 - \\sin^2 ${TH}}`, `\\frac{1 + \\sin ${TH}}{\\cos ${TH}}`, `\\sec ${TH} + \\tan ${TH}`]],
        [`\\frac{\\sin ${TH}}{1 + \\cos ${TH}} + \\frac{1 + \\cos ${TH}}{\\sin ${TH}} = 2${CO}${TH}`, [`\\frac{\\sin^2 ${TH} + (1 + \\cos ${TH})^2}{\\sin ${TH}(1 + \\cos ${TH})}`, `\\frac{2(1 + \\cos ${TH})}{\\sin ${TH}(1 + \\cos ${TH})}`, `2${CO}${TH}`]],
        [`(\\sec ${TH} - \\tan ${TH})^2 = \\frac{1 - \\sin ${TH}}{1 + \\sin ${TH}}`, [`\\frac{(1 - \\sin ${TH})^2}{\\cos^2 ${TH}}`, `\\frac{(1 - \\sin ${TH})^2}{(1 - \\sin ${TH})(1 + \\sin ${TH})}`, `\\frac{1 - \\sin ${TH}}{1 + \\sin ${TH}}`]],
        [`\\frac{1}{\\sec ${TH} - \\tan ${TH}} = \\sec ${TH} + \\tan ${TH}`, [`\\frac{\\sec ${TH} + \\tan ${TH}}{\\sec^2 ${TH} - \\tan^2 ${TH}}`, `\\sec ${TH} + \\tan ${TH}`]],
        [`\\sec^4 ${TH} - \\tan^4 ${TH} = 1 + 2\\tan^2 ${TH}`, [`(\\sec^2 ${TH} - \\tan^2 ${TH})(\\sec^2 ${TH} + \\tan^2 ${TH})`, `\\sec^2 ${TH} + \\tan^2 ${TH}`, `1 + 2\\tan^2 ${TH}`]],
        [`\\frac{\\tan ${TH} + \\sec ${TH} - 1}{\\tan ${TH} - \\sec ${TH} + 1} = \\sec ${TH} + \\tan ${TH}`, [`\\frac{(\\tan ${TH} + \\sec ${TH})(1 - \\sec ${TH} + \\tan ${TH})}{\\tan ${TH} - \\sec ${TH} + 1}$, using $1 = \\sec^2 ${TH} - \\tan^2 ${TH}`, `\\sec ${TH} + \\tan ${TH}`]],
    ],
};
const letters = (t) => t.replace(/\\theta/g, 'x').replace(/(\\operatorname\{cosec\})x/g, '$1 x');
/** "Prove that …": the working is the answer. */
const proof = (d) => function prove(rng) {
    const [s, w] = rcFresh(rng, PROOFS[d], `adv proof ${d}`), inX = rng() < 0.4, f = inX ? letters : (t) => t, [l] = s.split(' = ');
    return { clue: `${rc(rng, ['Prove that', 'Show that'])} $${f(s)}$.`, ...say('Proof in the working'), worked: w.map((t, i) => (i === 0 ? `$${f(l)} = ${f(t)}$` : `$= ${f(t)}$`)).join('\n') };
};
/** Which step of a proof is wrong: one line is altered. */
const WRONG = [
    [`\\sin ${TH}(${CO}${TH} - \\sin ${TH}) = \\cos^2 ${TH}`, [`\\sin ${TH}${CO}${TH} - \\sin^2 ${TH}`, `1 - \\sin^2 ${TH}`, `\\cos ${TH}`], 3, `1 - \\sin^2 ${TH} = \\cos^2 ${TH}$, not $\\cos ${TH}`],
    [`(1 + \\cot^2 ${TH})\\sin^2 ${TH} = 1`, [`\\sec^2 ${TH}\\sin^2 ${TH}`, `\\frac{\\sin^2 ${TH}}{\\sin^2 ${TH}}`, '1'], 1, `1 + \\cot^2 ${TH} = ${CO}^2 ${TH}$, not $\\sec^2 ${TH}`],
    [`\\tan ${TH}(\\cot ${TH} + \\tan ${TH}) = \\sec^2 ${TH}`, [`1 + \\tan^2 ${TH}`, `${CO}^2 ${TH}`], 2, `1 + \\tan^2 ${TH} = \\sec^2 ${TH}$, not $${CO}^2 ${TH}`],
    [`(\\sin ${TH} - \\cos ${TH})^2 = 1 - 2\\sin ${TH}\\cos ${TH}`, [`\\sin^2 ${TH} - \\cos^2 ${TH} - 2\\sin ${TH}\\cos ${TH}`, `1 - 2\\sin ${TH}\\cos ${TH}`], 1, `\\cos^2 ${TH}$ must be added, not taken away: $(a - b)^2 = a^2 - 2ab + b^2`],
    [`\\cos ${TH}(\\tan ${TH} + \\sec ${TH}) = \\sin ${TH} + 1`, [`\\cos ${TH}\\tan ${TH} + \\cos ${TH}\\sec ${TH}`, `\\cos ${TH} + 1`], 2, `\\cos ${TH}\\tan ${TH} = \\sin ${TH}$, not $\\cos ${TH}`],
    [`\\frac{\\sin^2 ${TH}}{1 - \\cos ${TH}} = 1 + \\cos ${TH}`, [`\\frac{1 - \\cos^2 ${TH}}{1 - \\cos ${TH}}`, `\\frac{(1 - \\cos ${TH})^2}{1 - \\cos ${TH}}`, `1 + \\cos ${TH}`], 2, `1 - \\cos^2 ${TH} = (1 - \\cos ${TH})(1 + \\cos ${TH})$, not $(1 - \\cos ${TH})^2`],
];
const findSlip = function findSlip(rng) {
    const [s, w, k, why] = rcFresh(rng, WRONG, 'adv slip'), [l] = s.split(' = ');
    return { clue: `This proof of $${s}$ has one wrong line. Which line, and why?\n${w.map((t, i) => `Line ${i + 1}: $${i ? '' : l} = ${t}$`.replace('$ =', '$=')).join('\n')}`, ...say(`Line $${k}$`), worked: `Line $${k}$ is wrong: $${why}$` };
};
/** Which expression finishes the identity? */
const finish = (d) => function finishIt(rng) {
    const [s] = rcFresh(rng, PROOFS[d].filter(p => !/frac.*= .*frac/.test(p[0])), `adv finish ${d}`), cut = s.lastIndexOf(' = '), l = s.slice(0, cut), r = s.slice(cut + 3), wrong = [`\\sin ${TH}`, `\\cos ${TH}`, `\\tan^2 ${TH}`, `\\cot ${TH}`, `\\sec ${TH}`, `1 - \\tan^2 ${TH}`].filter(t => t !== r);
    return { ...mcq(rng, `Which expression equals $${l}$?`, [r, ...shuffled(rng, wrong).slice(0, 3)].map(t => `$${t}$`)), worked: PROOFS[d].find(p => p[0] === s)[1].map((t, i) => (i === 0 ? `$${l} = ${t}$` : `$= ${t}$`)).join('\n') };
};
export const PROVE = { Easy: [proof('Easy'), finish('Easy')], Medium: [proof('Medium'), findSlip, finish('Medium')], Hard: [proof('Hard'), findSlip] };

// ── Trigonometric equations ─────────────────────────────────────────────────────
export const VALUES = { sin: ['\\frac{1}{2}', '\\frac{1}{\\sqrt{2}}', '\\frac{\\sqrt{3}}{2}', '-\\frac{1}{2}', '-\\frac{1}{\\sqrt{2}}', '-\\frac{\\sqrt{3}}{2}'], tan: ['1', '\\sqrt{3}', '\\frac{1}{\\sqrt{3}}', '-1', '-\\sqrt{3}', '-\\frac{1}{\\sqrt{3}}'] };
VALUES.cos = VALUES.sin;
export const DOM = (rng) => (rng() < 0.5 ? { w: deg, top: '360^\\circ', v: TH } : { w: rad, top: '2\\pi', v: 'x' });
export const list = (D, a) => say(a.map((d, i) => `$${i && a.length > 2 ? '' : `${D.v} = `}${D.w(d)}$`).join(a.length > 2 ? ', ' : ' or '));
export const where = (D) => `for $0 \\le ${D.v} \\le ${D.top}$`.replace('$0 \\le \\theta', '$0^\\circ \\le \\theta');
export const inQuads = (D, a) => `$${a.map(D.w).join('$, $')}$`;
export const EQUATIONS = {
    Easy: [
        function basic(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), v = rc(rng, VALUES[f]), D = DOM(rng), s = solutions(f, v), a = related(s[0]);
            return { clue: `Solve $\\${f} ${D.v} = ${v}$ ${where(D)}.`, ...list(D, s), worked: `The related angle is $${D.w(a)}$. $\\${f}$ is ${/^-/.test(v) ? 'negative' : 'positive'} in the ${QUAD[quadrant(s[0])]} and ${QUAD[quadrant(s[1])]} quadrants: ${inQuads(D, s)}` };
        },
        function axisSolve(rng) {
            const [f, v] = rcFresh(rng, [['sin', '1'], ['sin', '-1'], ['cos', '-1'], ['sin', '0'], ['cos', '0'], ['cos', '1'], ['tan', '0']], 'adv axis'), D = DOM(rng), s = solutions(f, v);
            return { clue: `Solve $\\${f} ${D.v} = ${v}$ ${where(D)}.`, ...list(D, s), worked: `Read from the graph of $\\${f} ${D.v}$: it is $${v}$ at ${inQuads(D, s)}` };
        },
        function rearrange(rng) {
            const [t, f, v] = rcFresh(rng, [['2\\sin', 'sin', '\\frac{1}{2}', 1], ['2\\cos', 'cos', '\\frac{1}{2}', 1], ['2\\sin', 'sin', '-\\frac{1}{2}', -1], ['2\\cos', 'cos', '-\\frac{1}{2}', -1], ['3\\tan', 'tan', '1', 3], ['5\\tan', 'tan', '-1', -5], ['\\sqrt{2}\\cos', 'cos', '\\frac{1}{\\sqrt{2}}', 1], ['\\sqrt{2}\\sin', 'sin', '-\\frac{1}{\\sqrt{2}}', -1]], 'adv rearr'), k = { '2\\sin|\\frac{1}{2}': 1, '2\\cos|\\frac{1}{2}': 1, '2\\sin|-\\frac{1}{2}': -1, '2\\cos|-\\frac{1}{2}': -1, '3\\tan|1': 3, '5\\tan|-1': -5, '\\sqrt{2}\\cos|\\frac{1}{\\sqrt{2}}': 1, '\\sqrt{2}\\sin|-\\frac{1}{\\sqrt{2}}': -1 }[`${t}|${v}`], D = DOM(rng), s = solutions(f, v);
            return { clue: `Solve $${t} ${D.v} ${k > 0 ? '-' : '+'} ${Math.abs(k)} = 0$ ${where(D)}.`, ...list(D, s), worked: `$\\${f} ${D.v} = ${v}$, with related angle $${D.w(related(s[0]))}$. The solutions are ${inQuads(D, s)}` };
        },
        function acuteOnly(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), v = round(f === 'tan' ? 0.3 + rng() * 3 : 0.15 + rng() * 0.75, 2), a = ({ sin: asin, cos: (x) => 90 - asin(x), tan: (x) => Math.atan(x) * 180 / PI })[f](v), A = angleAnswer(a);
            return !clearAngle(a) || v === 0.5 || v === 1 ? null : { clue: `Find the acute angle for which $\\${f} ${TH} = ${v}$, to the nearest degree.`, ...A.out, worked: `$${TH} = \\${f}^{-1}(${v}) \\approx ${degTex(A.v)}$` };
        },
        function checkSolution(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), v = rc(rng, VALUES[f]), s = solutions(f, v), yes = rng() < 0.5, d = yes ? rc(rng, s) : 360 - s[0], ok = s.includes(d);
            return d === 0 || d === 360 ? null : { clue: `Is $x = ${rad(d)}$ a solution of $\\${f} x = ${v}$?`, ...say(ok ? 'Yes' : 'No'), worked: `$${trig(f, rad(d))} = ${exact(f, d)}$, which is ${ok ? 'equal' : 'not equal'} to $${v}$` };
        },
    ],
    Medium: [
        function doubleAngle(rng) {
            const f = rc(rng, ['sin', 'cos']), v = rc(rng, VALUES[f]), D = DOM(rng), all = [...solutions(f, v), ...solutions(f, v).map(d => d + 360)], s = all.map(d => d / 2);
            return { clue: `Solve $\\${f} 2${D.v} = ${v}$ ${where(D)}.`, ...list(D, s), worked: `$2${D.v}$ goes up to $${D.w === deg ? deg(720) : '4\\pi'}$, so $2${D.v} = ${all.map(d => (D.w === deg ? deg(d) : piTex(d, 180))).join('$, $')}$. Halve each one: $${s.map(d => (D.w === deg ? deg(d) : piTex(d * 2, 360))).join('$, $')}$` };
        },
        function squared(rng) {
            const [t, f, r] = rcFresh(rng, [['4\\sin^2', 'sin', ['\\frac{1}{2}', 1]], ['4\\cos^2', 'cos', ['\\frac{\\sqrt{3}}{2}', 3]], ['2\\cos^2', 'cos', ['\\frac{1}{\\sqrt{2}}', 1]], ['\\tan^2', 'tan', ['\\sqrt{3}', 3]], ['2\\sin^2', 'sin', ['\\frac{1}{\\sqrt{2}}', 1]], ['3\\tan^2', 'tan', ['\\frac{1}{\\sqrt{3}}', 1]]], 'adv sq'), D = DOM(rng), s = [...solutions(f, r[0]), ...solutions(f, `-${r[0]}`)].sort((a, b) => a - b);
            return { clue: `Solve $${t} ${D.v} = ${r[1]}$ ${where(D)}.`, ...list(D, s), worked: `$\\${f} ${D.v} = \\pm ${r[0]}$, so there is a solution in every quadrant: ${inQuads(D, s)}` };
        },
        function factorCommon(rng) {
            const [f, g] = shuffled(rng, ['sin', 'cos']), v = rc(rng, [['2', '-1', '\\frac{1}{2}'], ['2', '+1', '-\\frac{1}{2}']]), D = DOM(rng), s = [...new Set([...solutions(g, '0'), ...solutions(f, v[2])])].sort((a, b) => a - b);
            return { clue: `Solve $2\\${f} ${D.v}\\${g} ${D.v} ${v[1][0]} \\${g} ${D.v} = 0$ ${where(D)}.`, ...list(D, s), worked: `$\\${g} ${D.v}(2\\${f} ${D.v} ${v[1][0]} 1) = 0$, so $\\${g} ${D.v} = 0$ or $\\${f} ${D.v} = ${v[2]}$. The solutions are ${inQuads(D, s)}` };
        },
        function tanFromBoth(rng) {
            const [t, v] = rcFresh(rng, [['\\sin VV = \\cos VV', '1'], ['\\sin VV = \\sqrt{3}\\cos VV', '\\sqrt{3}'], ['\\sqrt{3}\\sin VV = \\cos VV', '\\frac{1}{\\sqrt{3}}'], ['\\sin VV + \\cos VV = 0', '-1'], ['\\sin VV + \\sqrt{3}\\cos VV = 0', '-\\sqrt{3}']], 'adv tanboth'), D = DOM(rng), s = solutions('tan', v);
            return { clue: `Solve $${t.replace(/VV/g, D.v)}$ ${where(D)}.`, ...list(D, s), worked: `Divide by $\\cos ${D.v}$: $\\tan ${D.v} = ${v}$. The solutions are ${inQuads(D, s)}` };
        },
        function reciprocalSolve(rng) {
            const [f, v, g, w] = rcFresh(rng, [['\\sec', '2', 'cos', '\\frac{1}{2}'], [CO, '2', 'sin', '\\frac{1}{2}'], ['\\sec', '-\\sqrt{2}', 'cos', '-\\frac{1}{\\sqrt{2}}'], [CO, '-2', 'sin', '-\\frac{1}{2}'], ['\\cot', '\\sqrt{3}', 'tan', '\\frac{1}{\\sqrt{3}}'], ['\\cot', '-1', 'tan', '-1']], 'adv recsolve'), D = DOM(rng), s = solutions(g, w);
            return { clue: `Solve $${f} ${D.v} = ${v}$ ${where(D)}.`, ...list(D, s), worked: `$\\${g} ${D.v} = ${w}$, with related angle $${D.w(related(s[0]))}$. The solutions are ${inQuads(D, s)}` };
        },
    ],
    Hard: [
        function quadratic(rng) {
            const f = rc(rng, ['sin', 'cos']), [c, facs, vals] = rcFresh(rng, [[[1, -3, 2], ['(2u - 1)(u - 1)'], ['\\frac{1}{2}', '1']], [[-1, -1, 2], ['(2u + 1)(u - 1)'], ['-\\frac{1}{2}', '1']], [[1, 3, 2], ['(2u + 1)(u + 1)'], ['-\\frac{1}{2}', '-1']], [[-1, 1, 2], ['(2u - 1)(u + 1)'], ['\\frac{1}{2}', '-1']]], 'adv quad'), D = DOM(rng), s = [...new Set(vals.flatMap(v => solutions(f, v)))].sort((a, b) => a - b), F = `\\${f} ${D.v}`;
            return { clue: `Solve $${join(`2\\${f}^2 ${D.v}`, coef(c[1], F), c[0])} = 0$ ${where(D)}.`, ...list(D, s), worked: `Let $u = ${F}$: $${facs[0]} = 0$\n$${F} = ${vals[0]}$ or $${F} = ${vals[1]}$\nThe solutions are ${inQuads(D, s)}` };
        },
        function useIdentity(rng) {
            const [t, fac, g, vals] = rcFresh(rng, [['2\\cos^2 VV + \\sin VV = 1', '(2u + 1)(u - 1)', 'sin', ['-\\frac{1}{2}', '1']], ['2\\sin^2 VV + \\cos VV = 1', '(2u + 1)(u - 1)', 'cos', ['-\\frac{1}{2}', '1']], ['2\\sin^2 VV - \\cos VV = 1', '(2u - 1)(u + 1)', 'cos', ['\\frac{1}{2}', '-1']], ['2\\cos^2 VV - \\sin VV = 1', '(2u - 1)(u + 1)', 'sin', ['\\frac{1}{2}', '-1']], ['2\\sin^2 VV + 3\\cos VV = 3', '(2u - 1)(u - 1)', 'cos', ['\\frac{1}{2}', '1']]], 'adv useid'), D = DOM(rng), s = [...new Set(vals.flatMap(v => solutions(g, v)))].sort((a, b) => a - b), o = g === 'sin' ? 'cos' : 'sin';
            return { clue: `Solve $${t.replace(/VV/g, D.v)}$ ${where(D)}.`, ...list(D, s), worked: `Replace $\\${o}^2 ${D.v}$ with $1 - \\${g}^2 ${D.v}$ and let $u = \\${g} ${D.v}$\n$${fac} = 0$, so $\\${g} ${D.v} = ${vals[0]}$ or $${vals[1]}$\nThe solutions are ${inQuads(D, s)}` };
        },
        function secantTan(rng) {
            const [t, fac, vals] = rcFresh(rng, [['\\sec^2 VV = 2\\tan VV', '(u - 1)^2', ['1']], ['\\sec^2 VV + 2\\tan VV = 0', '(u + 1)^2', ['-1']], ['\\sec^2 VV - \\tan VV = 1', 'u(u - 1)', ['0', '1']], ['\\sec^2 VV + \\tan VV = 1', 'u(u + 1)', ['0', '-1']]], 'adv sectan'), D = DOM(rng), s = [...new Set(vals.flatMap(v => solutions('tan', v)))].sort((a, b) => a - b);
            return { clue: `Solve $${t.replace(/VV/g, D.v)}$ ${where(D)}.`, ...list(D, s), worked: `Use $\\sec^2 ${D.v} = 1 + \\tan^2 ${D.v}$ and let $u = \\tan ${D.v}$\n$${fac} = 0$, so $\\tan ${D.v} = ${vals.join('$ or $')}$\nThe solutions are ${inQuads(D, s)}` };
        },
        function shifted(rng) {
            const f = rc(rng, ['sin', 'cos']), v = rc(rng, VALUES[f]), h = rc(rng, [30, 60, 45]), s0 = solutions(f, v, -360, 720).filter(d => d >= -h && d <= 360 - h).map(d => d + h).sort((a, b) => a - b), D = { w: deg, v: TH, top: '360^\\circ' };
            return s0.some(d => d % 15) ? null : { clue: `Solve $\\${f}(${TH} - ${deg(h)}) = ${v}$ ${where(D)}.`, ...list(D, s0), worked: `$${TH} - ${deg(h)}$ goes from $-${deg(h)}$ to $${deg(360 - h)}$\nIn that range it is $${s0.map(d => deg(d - h)).join('$ or $')}$\nAdd $${deg(h)}$: ${inQuads(D, s0)}` };
        },
        function decimalQuadratic(rng) {
            const a = ri(rng, 2, 5), p = ri(rng, 1, a - 1), r = ri(rng, 2, 4), A = angleAnswer(asin(p / a));
            return !clearAngle(asin(p / a)) ? null : { clue: `Solve $${a}\\sin^2 ${TH} - ${a * r + p}\\sin ${TH} + ${p * r} = 0$ for $0^\\circ \\le ${TH} \\le 360^\\circ$, to the nearest degree.`, ...say(`$${TH} \\approx ${deg(A.v)}$ or $${deg(180 - A.v)}$`), worked: `$(${a}\\sin ${TH} - ${p})(\\sin ${TH} - ${r}) = 0$\n$\\sin ${TH} = ${r}$ is impossible, so $\\sin ${TH} = ${num([p, a])}$\n$${TH} \\approx ${deg(A.v)}$ or $180^\\circ - ${deg(A.v)} = ${deg(180 - A.v)}$` };
        },
    ],
};
