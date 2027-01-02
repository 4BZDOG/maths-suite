// generators/topics/senior/ext11Trig.js — Year 11 Extension 1, Further trigonometry (ME1-11-03).
//   Easy   — one identity, one right-angled triangle inside a solid
//   Medium — an exact value to build, an angle in a solid, an equation with one identity
//   Hard   — two triangles sharing a height, a proof, R sin(x + α) used to solve an equation

import { mcq, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, eq, onEdge, say, shown } from '../../shared/senior.js';
import { angleAnswer, clearAngle, degTex } from '../../shared/trig.js';
import { ratio } from '../../shared/lineTex.js';
import { coef, exact, join, over, rad, root, solutions, surd, tex, trig } from '../../shared/calcTex.js';
import { baseline } from '../../../core/surveys.js';
import { cuboid, pyramid } from '../../../core/figures.js';
import { DOM, VALUES, inQuads, list, where } from './adv11Trig.js';

const deg = (d) => `${d}^\\circ`, RAD = Math.PI / 180, TH = '\\theta';
const atan = (x) => Math.atan(x) / RAD;
const solid = (s, o = {}) => ({ type: 'solid-figure', essential: true, unit: 'cm', ...s, ...o });
const BOXES = [[2, 2, 1, 3], [1, 2, 2, 3], [4, 4, 2, 6], [3, 6, 2, 7], [6, 3, 2, 7], [6, 2, 3, 7], [4, 4, 7, 9], [8, 4, 1, 9], [7, 4, 4, 9], [6, 6, 3, 9], [9, 6, 2, 11], [6, 6, 7, 11], [12, 4, 3, 13], [4, 12, 3, 13]].filter(b => Math.min(...b) > 1);
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
const triple = (rng) => { const [a, b, c] = rc(rng, TRIPLES); return rng() < 0.5 ? [a, b, c] : [b, a, c]; };

// ── Three-dimensional problems ──────────────────────────────────────────────────
const edges = (l, w, h) => [{ of: 'AB', label: `${l}` }, { of: 'BC', label: `${w}` }, { of: 'CG', label: `${h}` }];
export const SPACE = {
    Easy: [
        function baseDiagonal(rng) {
            const [l, w, h] = [ri(rng, 4, 12), ri(rng, 3, 9), ri(rng, 3, 9)], s = l * l + w * w, top = rng() < 0.5;
            return root(s)[1] === 1 && rng() < 0.5 ? null : { clue: `Find the exact length of $${top ? 'EG' : 'AC'}$ in this rectangular prism. Lengths are in cm.`, ...say(`$${surd(1, s)}$ cm`), worked: `It is the diagonal of a $${l}$ by $${w}$ rectangle: $${top ? 'EG' : 'AC'}^2 = ${l}^2 + ${w}^2 = ${s}$, and $\\sqrt{${s}}${surd(1, s) === `\\sqrt{${s}}` ? '$ is the length' : ` = ${surd(1, s)}$`}`, diagram: solid(cuboid(l, w, h), { segs: [...edges(l, w, h), top ? 'EG' : 'AC'] }) };
        },
        function spaceDiagonal(rng) {
            const [l, w, h, d] = rcFresh(rng, BOXES, 'ext11 box');
            return { clue: 'Find the length of the diagonal $AG$ of this rectangular prism. Lengths are in cm.', ...amount(d, ' cm'), worked: `$AC^2 = ${l}^2 + ${w}^2 = ${l * l + w * w}$. Then $AG^2 = ${l * l + w * w} + ${h}^2 = ${d * d}$, so $AG = ${d}$`, diagram: solid(cuboid(l, w, h), { segs: [...edges(l, w, h), 'AC', 'AG'] }) };
        },
        function nameAngle(rng) {
            const [l, w, h] = [ri(rng, 5, 9), ri(rng, 4, 7), ri(rng, 4, 7)], [s, right, wrong, why] = rcFresh(rng, [['AG', 'GAC', ['GAB', 'AGC', 'GAE'], '$AC$ is directly under $AG$ on the base'], ['DF', 'FDB', ['FDC', 'DFB', 'FDA'], '$DB$ is directly under $DF$ on the base'], ['BH', 'HBD', ['HBA', 'BHD', 'HBC'], '$BD$ is directly under $BH$ on the base'], ['CE', 'ECA', ['ECB', 'CEA', 'ECD'], '$CA$ is directly under $CE$ on the base']], 'ext11 angle name');
            return { ...mcq(rng, `Which angle is between $${s}$ and the base $ABCD$ of the prism?`, [right, ...wrong].map(a => `$\\angle ${a}$`)), worked: `${why}, so the angle is $\\angle ${right}$`, diagram: solid(cuboid(l, w, h), { segs: [s] }) };
        },
        function angleGivenBase(rng) {
            const [l, w, c] = rc(rng, [[3, 4, 5], [4, 3, 5], [8, 6, 10], [6, 8, 10], [12, 5, 13], [5, 12, 13]]), h = ri(rng, 2, 9), a = atan(h / c), A = angleAnswer(a);
            return !clearAngle(a) ? null : { clue: `In the prism, $AC = ${c}$ cm and $CG = ${h}$ cm. Find $\\angle GAC$ to the nearest degree.`, ...A.out, worked: `Triangle $ACG$ has a right angle at $C$: $\\tan \\angle GAC = \\frac{${h}}{${c}}$, so $\\angle GAC \\approx ${degTex(A.v)}$`, diagram: solid(cuboid(l, w, h), { segs: [{ of: 'AC', label: `${c}` }, 'AG', { of: 'CG', label: `${h}` }] }) };
        },
        function towerDistance(rng) {
            const t = ri(rng, 25, 65), h = 5 * ri(rng, 4, 20), d = h / Math.tan(t * RAD);
            return onEdge(d, 1) ? null : { clue: `From a point on level ground, the angle of elevation of the top of a tower $${h}$ m high is $${deg(t)}$. How far is the point from the foot of the tower, to one decimal place?`, answer: shown(d, 1), answerDisplay: `$${shown(d, 1)}$ m`, worked: `$\\tan ${deg(t)} = \\frac{${h}}{d}$, so $d = \\frac{${h}}{\\tan ${deg(t)}} \\approx ${shown(d, 1)}$` };
        },
    ],
    Medium: [
        function boxAngle(rng) {
            const [l, w, h] = [ri(rng, 4, 12), ri(rng, 3, 9), ri(rng, 3, 9)], c = Math.hypot(l, w), a = atan(h / c), A = angleAnswer(a);
            return !clearAngle(a) ? null : { clue: 'Find the angle between the diagonal $AG$ and the base of this prism, to the nearest degree. Lengths are in cm.', ...A.out, worked: `$AC = \\sqrt{${l}^2 + ${w}^2} = \\sqrt{${l * l + w * w}}$. $\\tan \\angle GAC = \\frac{${h}}{\\sqrt{${l * l + w * w}}}$, so the angle is about $${degTex(A.v)}$`, diagram: solid(cuboid(l, w, h), { segs: [...edges(l, w, h), 'AC', 'AG'] }) };
        },
        function pyramidEdge(rng) {
            const s = 2 * ri(rng, 3, 7), h = ri(rng, 5, 12), edge = rng() < 0.5, run2 = edge ? s * s / 2 : s * s / 4, a = atan(h / Math.sqrt(run2)), A = angleAnswer(a), p = pyramid([[0, 0], [s, 0], [s, s], [0, s]], h);
            p.pts.O = [s / 2, s / 2, 0]; p.pts.M = [s, s / 2, 0];
            return !clearAngle(a) ? null : { clue: `$VABCD$ is a square pyramid with a base of side $${s}$ cm and a height of $${h}$ cm. Find the angle between ${edge ? 'the edge $VB$ and the base' : 'the face $VBC$ and the base'}, to the nearest degree.`, ...A.out, worked: edge ? `$OB$ is half a diagonal: $OB = \\frac{1}{2} \\times ${s}\\sqrt{2} = ${s / 2}\\sqrt{2}$. $\\tan \\angle VBO = \\frac{${h}}{${s / 2}\\sqrt{2}}$, so the angle is about $${degTex(A.v)}$` : `$M$ is the middle of $BC$, so $OM = ${s / 2}$. $\\tan \\angle VMO = \\frac{${h}}{${s / 2}}$, so the angle is about $${degTex(A.v)}$`, diagram: solid(p, { segs: [{ of: 'AB', label: `${s}` }, { of: 'VO', label: `${h}` }, edge ? 'OB' : 'OM', ...(edge ? [] : ['VM'])], ...(edge ? { names: { M: null } } : {}) }) };
        },
        function towerBase(rng) {
            const h = 10 * ri(rng, 3, 12), a = ri(rng, 20, 50), b = ri(rng, 20, 50), p = h / Math.tan(a * RAD), q = h / Math.tan(b * RAD), d = Math.hypot(p, q);
            return a === b || onEdge(d, 0) || onEdge(p, 1) || onEdge(q, 1) ? null : { clue: `A tower $${h}$ m high stands at $F$. $A$ is due south of it and $B$ is due east. Find the distance $AB$, to the nearest metre.`, answer: shown(d, 0), answerDisplay: `$${shown(d, 0)}$ m`, worked: `$AF = \\frac{${h}}{\\tan ${deg(a)}} \\approx ${shown(p, 1)}$ and $BF = \\frac{${h}}{\\tan ${deg(b)}} \\approx ${shown(q, 1)}$\nThe angle at $F$ is $90^\\circ$, so $AB \\approx \\sqrt{${shown(p, 1)}^2 + ${shown(q, 1)}^2} \\approx ${shown(d, 0)}$`, diagram: { type: 'tower-3d', essential: true, h, from: [{ name: 'A', bearing: 180, elevation: a }, { name: 'B', bearing: 90, elevation: b }], show: { h: true, angle: true, base: '?' } } };
        },
        function slantEdge(rng) {
            const s = 2 * ri(rng, 2, 8), h = ri(rng, 3, 12), n = s * s / 2 + h * h, p = pyramid([[0, 0], [s, 0], [s, s], [0, s]], h); p.pts.O = [s / 2, s / 2, 0];
            return { clue: `A square pyramid has a base of side $${s}$ cm and a height of $${h}$ cm. Find the exact length of the edge $VB$.`, ...say(`$${surd(1, n)}$ cm`), worked: `$OB^2 = (${s / 2}\\sqrt{2})^2 = ${s * s / 2}$. $VB^2 = ${s * s / 2} + ${h}^2 = ${n}$${surd(1, n) === `\\sqrt{${n}}` ? '' : `, and $\\sqrt{${n}} = ${surd(1, n)}$`}`, diagram: solid(p, { segs: [{ of: 'AB', label: `${s}` }, { of: 'VO', label: `${h}` }, 'OB'] }) };
        },
        function triangleInBox(rng) {
            const [l, w, h] = [ri(rng, 4, 10), ri(rng, 3, 8), ri(rng, 3, 8)], v = Math.hypot(w, h) * l / 2, n = w * w + h * h;
            return onEdge(v, 1) ? null : { clue: 'Find the area of triangle $ABG$ in this prism, to one decimal place. Lengths are in cm.', answer: shown(v, 1), answerDisplay: `$${shown(v, 1)}$ cm²`, worked: `$AB$ is perpendicular to $BG$, and $BG = \\sqrt{${w}^2 + ${h}^2} = \\sqrt{${n}}$. Area: $\\frac{1}{2} \\times ${l} \\times \\sqrt{${n}} ${Math.abs(v - round(v, 1)) < 1e-9 ? '=' : '\\approx'} ${shown(v, 1)}$`, diagram: solid(cuboid(l, w, h), { segs: [...edges(l, w, h), 'AG', 'BG'], shade: [['A', 'B', 'G']] }) };
        },
    ],
    Hard: [
        function towerHeight(rng) {
            const h = 10 * ri(rng, 3, 10), a = ri(rng, 20, 55), b = ri(rng, 20, 55), ca = 1 / Math.tan(a * RAD), cb = 1 / Math.tan(b * RAD), D = Math.round(h * Math.hypot(ca, cb)), H = D / Math.hypot(ca, cb);
            return Math.abs(a - b) < 4 || onEdge(H, 0) ? null : { clue: `$A$ is due south of a tower and $B$ is due east of it. $AB = ${D}$ m. Use the angles of elevation shown to find the height $h$ of the tower, to the nearest metre.`, answer: shown(H, 0), answerDisplay: `$${shown(H, 0)}$ m`, worked: `$AF = \\frac{h}{\\tan ${deg(a)}}$ and $BF = \\frac{h}{\\tan ${deg(b)}}$, with a right angle at $F$\n$h^2\\left(\\frac{1}{\\tan^2 ${deg(a)}} + \\frac{1}{\\tan^2 ${deg(b)}}\\right) = ${D}^2$\n$h^2 \\approx ${shown(D * D / (ca * ca + cb * cb), 1)}$, so $h \\approx ${shown(H, 0)}$`, diagram: { type: 'tower-3d', essential: true, h: H, from: [{ name: 'A', bearing: 180, elevation: a }, { name: 'B', bearing: 90, elevation: b }], show: { h: 'h', angle: true, base: `${D} m` } } };
        },
        function towerCosineRule(rng) {
            const h = 10 * ri(rng, 3, 10), a = ri(rng, 25, 55), b = ri(rng, 25, 55), t = 10 * ri(rng, 5, 13), from = [{ name: 'P', bearing: 200, elevation: a }, { name: 'Q', bearing: 200 - t, elevation: b }], d = baseline({ h, from }).length, p = h / Math.tan(a * RAD), q = h / Math.tan(b * RAD);
            return Math.abs(a - b) < 4 || t === 90 || [p, q].some(v => onEdge(v, 1)) || onEdge(d, 0) ? null : { clue: `$P$ and $Q$ are on level ground, and $\\angle PFQ = ${deg(t)}$, where $F$ is the foot of a tower $${h}$ m high. Find $PQ$ to the nearest metre.`, answer: shown(d, 0), answerDisplay: `$${shown(d, 0)}$ m`, worked: `$PF = \\frac{${h}}{\\tan ${deg(a)}} \\approx ${shown(p, 1)}$ and $QF = \\frac{${h}}{\\tan ${deg(b)}} \\approx ${shown(q, 1)}$\n$PQ^2 \\approx ${shown(p, 1)}^2 + ${shown(q, 1)}^2 - 2 \\times ${shown(p, 1)} \\times ${shown(q, 1)} \\times \\cos ${deg(t)}$\n$PQ \\approx ${shown(d, 0)}$`, diagram: { type: 'tower-3d', essential: true, h, from, show: { h: true, angle: true, base: '?' } } };
        },
        function diagonalsAngle(rng) {
            const [l, w, h] = [ri(rng, 4, 9), ri(rng, 3, 8), ri(rng, 3, 8)], n = l * l + w * w + h * h, a = Math.acos((n / 4 + n / 4 - w * w) / (n / 2)) / RAD, A = angleAnswer(a), b = cuboid(l, w, h);
            b.pts.M = [l / 2, w / 2, h / 2];
            return !clearAngle(a) ? null : { clue: 'The diagonals $AG$ and $DF$ of this prism bisect each other at $M$. Find $\\angle AMD$, to the nearest degree. Lengths are in cm.', ...A.out, worked: `Both diagonals are $\\sqrt{${l}^2 + ${w}^2 + ${h}^2} = \\sqrt{${n}}$, so $AM^2 = DM^2 = ${n / 4}$\nIn triangle $AMD$, $AD = ${w}$: $\\cos \\angle AMD = \\frac{${n / 4} + ${n / 4} - ${w}^2}{2 \\times ${n / 4}} ${eq((n / 2 - w * w) / (n / 2), round((n / 2 - w * w) / (n / 2), 4))} ${shown((n / 2 - w * w) / (n / 2), 4)}$\n$\\angle AMD \\approx ${degTex(A.v)}$`, diagram: solid(b, { segs: [...edges(l, w, h), 'AG', 'DF'] }) };
        },
        function slantPath(rng) {
            const s = 10 * ri(rng, 4, 12), a = ri(rng, 15, 35), b = ri(rng, 25, 65), v = Math.asin(Math.sin(a * RAD) * Math.cos(b * RAD)) / RAD, A = angleAnswer(v), rise = s * Math.cos(b * RAD) * Math.sin(a * RAD);
            return !clearAngle(v) || onEdge(rise, 1) ? null : { clue: `A hillside slopes at $${deg(a)}$ to the horizontal. A straight path $${s}$ m long goes up it at $${deg(b)}$ to the line of steepest slope. Find the height gained, and the angle of the path to the horizontal, to the nearest degree.`, ...say(`$${shown(rise, 1)}$ m, $${degTex(A.v)}$`), worked: `Distance covered up the steepest slope: $${s}\\cos ${deg(b)}$\nHeight: $${s}\\cos ${deg(b)}\\sin ${deg(a)} \\approx ${shown(rise, 1)}$\n$\\sin ${TH} = \\cos ${deg(b)}\\sin ${deg(a)}$, so $${TH} \\approx ${degTex(A.v)}$` };
        },
        function shipsBearing(rng) {
            const h = 10 * ri(rng, 5, 15), a = ri(rng, 8, 25), b = ri(rng, 8, 25), p = h / Math.tan(a * RAD), q = h / Math.tan(b * RAD), d = Math.hypot(p, q);
            return Math.abs(a - b) < 3 || [p, q, d].some(v => onEdge(v, 0)) ? null : { clue: `From the top of a cliff $${h}$ m high, the angle of depression of a boat due north is $${deg(a)}$, and of a boat due east is $${deg(b)}$. How far apart are the boats, to the nearest metre?`, answer: shown(d, 0), answerDisplay: `$${shown(d, 0)}$ m`, worked: `Distances from the foot of the cliff: $\\frac{${h}}{\\tan ${deg(a)}} \\approx ${shown(p, 0)}$ and $\\frac{${h}}{\\tan ${deg(b)}} \\approx ${shown(q, 0)}$\nNorth and east are at right angles, so $d^2 = p^2 + q^2$\n$d \\approx ${shown(d, 0)}$, keeping the full values of $p$ and $q$` };
        },
        function pyramidFaces(rng) {
            const s = 2 * ri(rng, 3, 8), a = 5 * ri(rng, 10, 14), h = s / 2 * Math.tan(a * RAD), V = s * s * h / 3, p = pyramid([[0, 0], [s, 0], [s, s], [0, s]], h); p.pts.O = [s / 2, s / 2, 0]; p.pts.M = [s, s / 2, 0];
            return onEdge(V, 0) || onEdge(h, 2) ? null : { clue: `Each face of this square pyramid makes an angle of $${deg(a)}$ with the base, which has sides of $${s}$ cm. Find its volume, to the nearest cubic centimetre.`, answer: shown(V, 0), answerDisplay: `$${shown(V, 0)}$ cm³`, worked: `$M$ is the middle of a side, so $OM = ${s / 2}$ and $\\angle VMO = ${deg(a)}$\n$VO = ${s / 2}\\tan ${deg(a)} \\approx ${shown(h, 2)}$\n$V = \\frac{1}{3} \\times ${s}^2 \\times ${s / 2}\\tan ${deg(a)} \\approx ${shown(V, 0)}$`, diagram: solid(p, { segs: [{ of: 'AB', label: `${s}` }, 'VO', 'OM', 'VM'], angles: [{ at: 'M', from: 'V', to: 'O', label: `${a}°` }] }) };
        },
    ],
};

// ── Compound and double angles ──────────────────────────────────────────────────
const EXPAND = {
    sin: (p, q, s) => `\\sin ${p}\\cos ${q} ${s} \\cos ${p}\\sin ${q}`,
    cos: (p, q, s) => `\\cos ${p}\\cos ${q} ${s === '+' ? '-' : '+'} \\sin ${p}\\sin ${q}`,
    tan: (p, q, s) => `\\frac{\\tan ${p} ${s} \\tan ${q}}{1 ${s === '+' ? '-' : '+'} \\tan ${p}\\tan ${q}}`,
};
/** sin 75° and the rest: how the angle is made, and its exact value. */
const SPECIAL = [
    ['sin', 75, [45, 30, '+'], '\\frac{\\sqrt{6} + \\sqrt{2}}{4}'], ['cos', 75, [45, 30, '+'], '\\frac{\\sqrt{6} - \\sqrt{2}}{4}'], ['sin', 15, [45, 30, '-'], '\\frac{\\sqrt{6} - \\sqrt{2}}{4}'], ['cos', 15, [45, 30, '-'], '\\frac{\\sqrt{6} + \\sqrt{2}}{4}'],
    ['sin', 105, [60, 45, '+'], '\\frac{\\sqrt{6} + \\sqrt{2}}{4}'], ['cos', 105, [60, 45, '+'], '\\frac{\\sqrt{2} - \\sqrt{6}}{4}'], ['sin', 165, [120, 45, '+'], '\\frac{\\sqrt{6} - \\sqrt{2}}{4}'], ['cos', 165, [120, 45, '+'], '-\\frac{\\sqrt{6} + \\sqrt{2}}{4}'],
];
const PROOFS = {
    Medium: [
        [`\\frac{\\sin 2${TH}}{1 + \\cos 2${TH}} = \\tan ${TH}`, [`\\frac{2\\sin ${TH}\\cos ${TH}}{2\\cos^2 ${TH}}`, `\\tan ${TH}`]],
        [`\\frac{1 - \\cos 2${TH}}{\\sin 2${TH}} = \\tan ${TH}`, [`\\frac{2\\sin^2 ${TH}}{2\\sin ${TH}\\cos ${TH}}`, `\\tan ${TH}`]],
        [`(\\sin ${TH} + \\cos ${TH})^2 = 1 + \\sin 2${TH}`, [`\\sin^2 ${TH} + \\cos^2 ${TH} + 2\\sin ${TH}\\cos ${TH}`, `1 + \\sin 2${TH}`]],
        [`\\cos^4 ${TH} - \\sin^4 ${TH} = \\cos 2${TH}`, [`(\\cos^2 ${TH} - \\sin^2 ${TH})(\\cos^2 ${TH} + \\sin^2 ${TH})`, `\\cos 2${TH}`]],
        [`\\sin(x + y) + \\sin(x - y) = 2\\sin x\\cos y`, ['\\sin x\\cos y + \\cos x\\sin y + \\sin x\\cos y - \\cos x\\sin y', '2\\sin x\\cos y']],
        [`\\cos(x - y) - \\cos(x + y) = 2\\sin x\\sin y`, ['\\cos x\\cos y + \\sin x\\sin y - (\\cos x\\cos y - \\sin x\\sin y)', '2\\sin x\\sin y']],
        [`\\cot ${TH} - \\tan ${TH} = 2\\cot 2${TH}`, [`\\frac{\\cos^2 ${TH} - \\sin^2 ${TH}}{\\sin ${TH}\\cos ${TH}}`, `\\frac{2\\cos 2${TH}}{\\sin 2${TH}}`, `2\\cot 2${TH}`]],
    ],
    Hard: [
        [`\\sin 3${TH} = 3\\sin ${TH} - 4\\sin^3 ${TH}`, [`\\sin 2${TH}\\cos ${TH} + \\cos 2${TH}\\sin ${TH}`, `2\\sin ${TH}(1 - \\sin^2 ${TH}) + (1 - 2\\sin^2 ${TH})\\sin ${TH}`, `3\\sin ${TH} - 4\\sin^3 ${TH}`]],
        [`\\cos 3${TH} = 4\\cos^3 ${TH} - 3\\cos ${TH}`, [`\\cos 2${TH}\\cos ${TH} - \\sin 2${TH}\\sin ${TH}`, `(2\\cos^2 ${TH} - 1)\\cos ${TH} - 2\\cos ${TH}(1 - \\cos^2 ${TH})`, `4\\cos^3 ${TH} - 3\\cos ${TH}`]],
        [`\\frac{1 + \\sin 2${TH}}{\\cos 2${TH}} = \\frac{\\cos ${TH} + \\sin ${TH}}{\\cos ${TH} - \\sin ${TH}}`, [`\\frac{(\\cos ${TH} + \\sin ${TH})^2}{\\cos^2 ${TH} - \\sin^2 ${TH}}`, `\\frac{(\\cos ${TH} + \\sin ${TH})^2}{(\\cos ${TH} + \\sin ${TH})(\\cos ${TH} - \\sin ${TH})}`, `\\frac{\\cos ${TH} + \\sin ${TH}}{\\cos ${TH} - \\sin ${TH}}`]],
        [`\\frac{\\sin 3${TH}}{\\sin ${TH}} - \\frac{\\cos 3${TH}}{\\cos ${TH}} = 2`, [`\\frac{\\sin 3${TH}\\cos ${TH} - \\cos 3${TH}\\sin ${TH}}{\\sin ${TH}\\cos ${TH}}`, `\\frac{\\sin 2${TH}}{\\sin ${TH}\\cos ${TH}}`, '2']],
        [`\\sin(x + y)\\sin(x - y) = \\sin^2 x - \\sin^2 y`, ['\\sin^2 x\\cos^2 y - \\cos^2 x\\sin^2 y', '\\sin^2 x(1 - \\sin^2 y) - (1 - \\sin^2 x)\\sin^2 y', '\\sin^2 x - \\sin^2 y']],
        [`\\frac{2\\tan ${TH}}{1 + \\tan^2 ${TH}} = \\sin 2${TH}`, [`\\frac{2\\sin ${TH}}{\\cos ${TH}} \\times \\cos^2 ${TH}`, `2\\sin ${TH}\\cos ${TH}`, `\\sin 2${TH}`]],
    ],
};
const proof = (d) => function proveDouble(rng) {
    const [s, w] = rcFresh(rng, PROOFS[d], `ext11 proof ${d}`), [l] = s.split(' = ');
    return { clue: `${rc(rng, ['Prove that', 'Show that'])} $${s}$.`, ...say('Proof in the working'), worked: w.map((t, i) => (i === 0 ? `$${l} = ${t}$` : `$= ${t}$`)).join('\n') };
};
export const COMPOUND = {
    Easy: [
        function expandIt(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), s = rc(rng, ['+', '-']), [p, q] = rc(rng, [['x', 'y'], ['\\alpha', '\\beta'], ['A', 'B'], ['2x', 'y']]);
            return { clue: `Expand $\\${f}(${p} ${s} ${q})$.`, ...tex(EXPAND[f](p, q, s)), worked: `Use the identity for $\\${f}(${p} ${s} ${q})$: $${EXPAND[f](p, q, s)}$` };
        },
        function collapse(rng) {
            const v = rc(rng, [30, 45, 60, 90]), s = rc(rng, ['+', '-']), q = ri(rng, 11, 28), p = s === '+' ? v - q : v + q, f = rc(rng, ['sin', 'cos']);
            return p <= 0 || p === q ? null : { clue: `Find the exact value of $${EXPAND[f](deg(p), deg(q), s)}$.`, ...tex(exact(f, v)), worked: `This is $\\${f}(${deg(p)} ${s} ${deg(q)}) = \\${f} ${deg(v)}$, which is $${exact(f, v)}$` };
        },
        function doubleForm(rng) {
            const k = ri(rng, 1, 5), a = k === 1 ? 'x' : `${k}x`, b = `${2 * k}x`, [t, v] = rc(rng, [[`2\\sin ${a}\\cos ${a}`, `\\sin ${b}`], [`\\cos^2 ${a} - \\sin^2 ${a}`, `\\cos ${b}`], [`1 - 2\\sin^2 ${a}`, `\\cos ${b}`], [`2\\cos^2 ${a} - 1`, `\\cos ${b}`], [`\\frac{2\\tan ${a}}{1 - \\tan^2 ${a}}`, `\\tan ${b}`]]);
            return { clue: `Write $${t}$ as a single trigonometric ratio.`, ...tex(v), worked: `It is a double angle identity. The angle doubles from $${a}$ to $${b}$` };
        },
        function doubleValue(rng) {
            const [t, f, d] = rcFresh(rng, [[`2\\sin ${deg(15)}\\cos ${deg(15)}`, 'sin', 30], [`\\cos^2 ${deg(15)} - \\sin^2 ${deg(15)}`, 'cos', 30], [`1 - 2\\sin^2 ${deg(22.5)}`, 'cos', 45], [`2\\cos^2 ${deg(22.5)} - 1`, 'cos', 45], [`2\\sin ${deg(75)}\\cos ${deg(75)}`, 'sin', 150], ['2\\sin\\frac{\\pi}{8}\\cos\\frac{\\pi}{8}', 'sin', 45], ['2\\cos^2\\frac{\\pi}{12} - 1', 'cos', 30], [`\\frac{2\\tan ${deg(15)}}{1 - \\tan^2 ${deg(15)}}`, 'tan', 30], [`\\cos^2 ${deg(75)} - \\sin^2 ${deg(75)}`, 'cos', 150]], 'ext11 dval'), pi = /pi/.test(t);
            return { clue: `Find the exact value of $${t}$.`, ...tex(exact(f, d)), worked: `It is the double angle form of $${trig(f, pi ? rad(d) : deg(d))}$, which is $${exact(f, d)}$` };
        },
        function tanDouble(rng) {
            const p = ri(rng, 1, 5), q = ri(rng, 2, 6), g = [2 * p * q, q * q - p * p];
            return p === q || ratio(p, q).length < 4 ? null : { clue: `$\\tan ${TH} = ${ratio(p, q)}$. Find the exact value of $\\tan 2${TH}$.`, ...tex(ratio(...g)), worked: `$\\frac{2\\tan ${TH}}{1 - \\tan^2 ${TH}}$: the top is $${ratio(2 * p, q)}$ and the bottom is $1 - ${ratio(p * p, q * q)} = ${ratio(q * q - p * p, q * q)}$. Divide to get $${ratio(...g)}$` };
        },
    ],
    Medium: [
        function specialAngle(rng) {
            const [f, d, [p, q, s], v] = rcFresh(rng, SPECIAL, 'ext11 special'), r = rng() < 0.3;
            return { clue: `Find the exact value of $${trig(f, r ? rad(d) : deg(d))}$.`, ...tex(v), worked: `$\\${f}(${deg(p)} ${s} ${deg(q)}) = ${EXPAND[f](deg(p), deg(q), s)}$\nPut in the exact values: $${v}$` };
        },
        function sumFromRatios(rng) {
            const [a, b, c] = triple(rng), [p, q, r] = triple(rng), f = rc(rng, ['sin', 'cos']), s = rc(rng, ['+', '-']), k = s === '+' ? 1 : -1, v = f === 'sin' ? a * q + k * b * p : b * q - k * a * p;
            return !v || c === r ? null : { clue: `$\\alpha$ and $\\beta$ are acute.\n$\\sin\\alpha = ${ratio(a, c)}$, $\\sin\\beta = ${ratio(p, r)}$\nFind the exact value of $\\${f}(\\alpha ${s} \\beta)$.`, ...tex(ratio(v, c * r)), worked: `$\\cos\\alpha = ${ratio(b, c)}$ and $\\cos\\beta = ${ratio(q, r)}$\n$\\${f}(\\alpha ${s} \\beta) = ${f === 'sin' ? `\\frac{${a} \\times ${q} ${s} ${b} \\times ${p}}{${c} \\times ${r}}` : `\\frac{${b} \\times ${q} ${s === '+' ? '-' : '+'} ${a} \\times ${p}}{${c} \\times ${r}}`} = ${ratio(v, c * r)}$` };
        },
        function doubleFromRatio(rng) {
            const [a, b, c] = triple(rng), f = rc(rng, ['sin', 'cos', 'tan']), obtuse = rng() < 0.5, B = obtuse ? -b : b, v = { sin: [2 * a * B, c * c], cos: [b * b - a * a, c * c], tan: [2 * a * B, b * b - a * a] }[f];
            return { clue: `$\\sin ${TH} = ${ratio(a, c)}$ and $${TH}$ is ${obtuse ? 'obtuse' : 'acute'}. Find the exact value of $\\${f} 2${TH}$.`, ...tex(ratio(...v)), worked: f === 'cos' ? `$\\cos 2${TH} = 1 - 2\\sin^2 ${TH}$: $1 - 2 \\times ${ratio(a * a, c * c)} = ${ratio(...v)}$` : `$\\cos ${TH} = ${ratio(B, c)}$\n` + (f === 'sin' ? `$\\sin 2${TH} = 2\\sin ${TH}\\cos ${TH}$: $2 \\times ${ratio(a, c)} \\times ${obtuse ? `\\left(${ratio(B, c)}\\right)` : ratio(B, c)} = ${ratio(...v)}$` : `$\\tan ${TH} = ${ratio(a, B)}$, and $\\frac{2\\tan ${TH}}{1 - \\tan^2 ${TH}} = ${ratio(...v)}$`) };
        },
        function tanSum(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 1, 5), s = rc(rng, ['+', '-']), k = s === '+' ? 1 : -1, v = [a + k * b, 1 - k * a * b];
            return !v[1] || a === b ? null : { clue: `$\\tan A = ${a}$ and $\\tan B = ${b}$. Find the exact value of $\\tan(A ${s} B)$.`, ...tex(ratio(...v)), worked: `$\\frac{\\tan A ${s} \\tan B}{1 ${s === '+' ? '-' : '+'} \\tan A\\tan B} = \\frac{${a} ${s} ${b}}{1 ${s === '+' ? '-' : '+'} ${a} \\times ${b}} = ${ratio(...v)}$` };
        },
        proof('Medium'),
    ],
    Hard: [
        function tanSpecial(rng) {
            const [d, p, q, s, v, mid] = rcFresh(rng, [[75, 45, 30, '+', '2 + \\sqrt{3}', '\\frac{\\sqrt{3} + 1}{\\sqrt{3} - 1}'], [15, 45, 30, '-', '2 - \\sqrt{3}', '\\frac{\\sqrt{3} - 1}{\\sqrt{3} + 1}'], [105, 60, 45, '+', '-2 - \\sqrt{3}', '\\frac{\\sqrt{3} + 1}{1 - \\sqrt{3}}'], [165, 120, 45, '+', '\\sqrt{3} - 2', '\\frac{1 - \\sqrt{3}}{1 + \\sqrt{3}}']], 'ext11 tan special');
            return { clue: `Find the exact value of $\\tan ${deg(d)}$, with a rational denominator.`, ...tex(v), worked: `$\\tan(${deg(p)} ${s} ${deg(q)}) = ${EXPAND.tan(deg(p), deg(q), s)}$\nThis is $${mid}$\nRationalise the denominator: $${v}$` };
        },
        function halfAngle(rng) {
            const [a, b, c] = triple(rng), f = rc(rng, ['sin', 'cos']), n = f === 'sin' ? c - b : c + b, sq = [n, 2 * c], g = ratio(...sq), [, P, Q] = g.match(/\\frac\{(\d+)\}\{(\d+)\}/) ?? [], r = P && root(P * Q);
            const [k, m] = r ?? [], g2 = P && ratio(k, +Q), [, T, B] = (g2 ?? '').match(/\\frac\{(\d+)\}\{(\d+)\}/) ?? [0, k, 1];
            const v = !P ? '' : m === 1 ? g2 : over(coef(+T, `\\sqrt{${m}}`), +B);
            return !P || a === b ? null : { clue: `$\\cos 2${TH} = ${ratio(b, c)}$ and $${TH}$ is acute. Find the exact value of $\\${f} ${TH}$.`, ...tex(v), worked: `$\\cos 2${TH} = ${f === 'sin' ? `1 - 2\\sin^2 ${TH}` : `2\\cos^2 ${TH} - 1`}$\n$2\\${f}^2 ${TH} = ${f === 'sin' ? `1 - ${ratio(b, c)}` : `1 + ${ratio(b, c)}`} = ${ratio(n, c)}$, so $\\${f}^2 ${TH} = ${g}$\n$${TH}$ is acute, so take the positive root: $\\${f} ${TH} = ${v}$` };
        },
        function addsTo45(rng) {
            const q = ri(rng, 2, 9), p = ri(rng, 1, q - 1), u = q - p, v = q + p;   // arctan(p/q) + arctan(u/v) = 45°
            return ratio(p, q).length < 4 || ratio(u, v) === '1' || u < 1 ? null : { clue: `$\\alpha$ and $\\beta$ are acute.\n$\\tan\\alpha = ${ratio(p, q)}$, $\\tan\\beta = ${ratio(u, v)}$\nShow that $\\alpha + \\beta = \\frac{\\pi}{4}$.`, ...say('Proof in the working'), worked: `$\\tan\\alpha + \\tan\\beta = ${ratio(p, q)} + ${ratio(u, v)} = ${ratio(p * v + u * q, q * v)}$\n$1 - \\tan\\alpha\\tan\\beta = 1 - ${ratio(p * u, q * v)} = ${ratio(q * v - p * u, q * v)}$\nThese are equal, so $\\tan(\\alpha + \\beta) = 1$. Both angles are acute, so $\\alpha + \\beta = \\frac{\\pi}{4}$` };
        },
        function obtuseSum(rng) {
            const [a, b, c] = triple(rng), [p, q, r] = triple(rng), f = rc(rng, ['sin', 'cos']), v = f === 'sin' ? a * -q + b * p : b * -q - a * p;
            return !v || c === r ? null : { clue: `$\\alpha$ is acute and $\\beta$ is obtuse.\n$\\cos\\alpha = ${ratio(b, c)}$, $\\sin\\beta = ${ratio(p, r)}$\nFind the exact value of $\\${f}(\\alpha + \\beta)$.`, ...tex(ratio(v, c * r)), worked: `$\\sin\\alpha = ${ratio(a, c)}$, and $\\cos\\beta = ${ratio(-q, r)}$ because $\\beta$ is obtuse\n$\\${f}(\\alpha + \\beta) = ${EXPAND[f]('\\alpha', '\\beta', '+')}$\n$\\frac{${f === 'sin' ? `${a} \\times (-${q}) + ${b} \\times ${p}` : `${b} \\times (-${q}) - ${a} \\times ${p}`}}{${c * r}} = ${ratio(v, c * r)}$` };
        },
        proof('Hard'),
    ],
};

// ── Further trigonometric equations ─────────────────────────────────────────────
/** a sin x + b cos x pairs whose R and angle are exact: [a, b, R, angle in degrees for R sin(x + angle)]. */
const AUX = [['\\sqrt{3}', '', '2', 30, 1], ['', '\\sqrt{3}', '2', 60, 1], ['', '', '\\sqrt{2}', 45, 1], ['\\sqrt{3}', '', '2', 30, -1], ['', '\\sqrt{3}', '2', 60, -1], ['', '', '\\sqrt{2}', 45, -1]];
const auxTex = ([a, b, , , s], v = 'x') => `${a}\\sin ${v} ${s > 0 ? '+' : '-'} ${b}\\cos ${v}`;
const sq = (t) => (t === '' ? 1 : t === '\\sqrt{3}' ? 3 : 0);
const uniq = (v) => [...new Set(v)].sort((a, b) => a - b);
export const EQUATIONS_X = {
    Easy: [
        function findR(rng) {
            const a = ri(rng, 1, 9), b = ri(rng, 1, 9), s = rc(rng, [1, -1]), n = a * a + b * b;
            return { clue: `$${join(coef(a, '\\sin x'), coef(s * b, '\\cos x'))} = R\\sin(x ${s > 0 ? '+' : '-'} \\alpha)$ with $R > 0$. Find the exact value of $R$.`, ...tex(surd(1, n)), worked: `$R^2 = ${a}^2 + ${b}^2 = ${n}$, and $R$ is the positive root, $${surd(1, n)}$` };
        },
        function greatest(rng) {
            const [a, b, c] = triple(rng), k = ri(rng, 0, 9), hi = rng() < 0.5, [f, g] = shuffled(rng, ['\\sin x', '\\cos x']), s = rc(rng, [1, -1]), v = hi ? k + c : k - c;
            return { clue: `What is the ${hi ? 'greatest' : 'least'} value of $${join(coef(a, f), coef(s * b, g), k || '')}$?`, ...amount(v), worked: `$R = \\sqrt{${a}^2 + ${b}^2} = ${c}$, so the wave part goes from $-${c}$ to $${c}$.${k ? ` $${k} ${hi ? '+' : '-'} ${c} = ${v}$` : ` The ${hi ? 'greatest' : 'least'} value is $${v}$`}` };
        },
        function findAlpha(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 1, 9), t = atan(b / a), A = angleAnswer(t);
            return a === b || !clearAngle(t) ? null : { clue: `$${a}\\sin ${TH} + ${coef(b, `\\cos ${TH}`)} = R\\sin(${TH} + \\alpha)$, with $\\alpha$ acute. Find $\\alpha$ to the nearest degree.`, ...A.out, worked: `$R\\cos\\alpha = ${a}$ and $R\\sin\\alpha = ${b}$, so $\\tan\\alpha = ${ratio(b, a)}$ and $\\alpha \\approx ${degTex(A.v)}$` };
        },
        function productZero(rng) {
            const [f, g] = shuffled(rng, ['sin', 'cos']), v = rc(rng, VALUES[f].slice(0, 2).concat(VALUES[f][3])), D = DOM(rng), s = uniq([...solutions(f, v), ...solutions(g, g === 'sin' ? '1' : '-1')]), u = g === 'sin' ? '- 1' : '+ 1', e = { '\\frac{1}{2}': `2\\${f} ${D.v} - 1`, '-\\frac{1}{2}': `2\\${f} ${D.v} + 1`, '\\frac{1}{\\sqrt{2}}': `\\sqrt{2}\\${f} ${D.v} - 1` }[v];
            return { clue: `Solve $(${e})(\\${g} ${D.v} ${u}) = 0$ ${where(D)}.`, ...list(D, s), worked: `$\\${f} ${D.v} = ${v}$ or $\\${g} ${D.v} = ${g === 'sin' ? 1 : -1}$. The solutions are ${inQuads(D, s)}` };
        },
        function pickIdentity(rng) {
            const [e, r, w] = rcFresh(rng, [['\\cos 2x + \\sin x = 0', '\\cos 2x = 1 - 2\\sin^2 x', '$\\sin x$'], ['\\cos 2x + 3\\cos x = 1', '\\cos 2x = 2\\cos^2 x - 1', '$\\cos x$'], ['\\sin 2x = \\cos x', '\\sin 2x = 2\\sin x\\cos x', 'a common factor of $\\cos x$'], ['\\sin 2x - \\sin x = 0', '\\sin 2x = 2\\sin x\\cos x', 'a common factor of $\\sin x$'], ['\\cos 2x - 5\\sin x = 3', '\\cos 2x = 1 - 2\\sin^2 x', '$\\sin x$']], 'ext11 pick'), all = ['\\cos 2x = 1 - 2\\sin^2 x', '\\cos 2x = 2\\cos^2 x - 1', '\\sin 2x = 2\\sin x\\cos x', '\\tan 2x = \\frac{2\\tan x}{1 - \\tan^2 x}'];
            return { ...mcq(rng, `Which identity is the best first step for solving $${e}$?`, [r, ...all.filter(t => t !== r)].map(t => `$${t}$`)), worked: `It leaves only ${w}, so the equation can be factorised` };
        },
    ],
    Medium: [
        function sinDouble(rng) {
            const g = rc(rng, ['sin', 'cos']), f = g === 'sin' ? 'cos' : 'sin', s = rc(rng, ['1', '-1', '\\sqrt{2}', '\\sqrt{3}']), v = { 1: '\\frac{1}{2}', '-1': '-\\frac{1}{2}', '\\sqrt{2}': '\\frac{1}{\\sqrt{2}}', '\\sqrt{3}': '\\frac{\\sqrt{3}}{2}' }[s], D = DOM(rng), S = uniq([...solutions(g, '0'), ...solutions(f, v)]), t = { 1: '', '-1': '-' }[s] ?? s;
            return { clue: `Solve $\\sin 2${D.v} = ${t}\\${g} ${D.v}$ ${where(D)}.`, ...list(D, S), worked: `$2\\sin ${D.v}\\cos ${D.v} ${s === '-1' ? '+' : '-'} ${t.replace('-', '')}\\${g} ${D.v} = 0$, so $\\${g} ${D.v} = 0$ or $\\${f} ${D.v} = ${v}$\nThe solutions are ${inQuads(D, S)}` };
        },
        function auxiliaryForm(rng) {
            const p = rcFresh(rng, AUX, 'ext11 aux');
            return { clue: `Write $${auxTex(p)}$ in the form $R\\sin(x ${p[4] > 0 ? '+' : '-'} \\alpha)$, where $R > 0$ and $0 < \\alpha < \\frac{\\pi}{2}$.`, ...tex(`${p[2]}\\sin\\left(x ${p[4] > 0 ? '+' : '-'} ${rad(p[3])}\\right)`), worked: `$R^2 = ${sq(p[0])} + ${sq(p[1])} = ${sq(p[0]) + sq(p[1])}$, so $R = ${p[2]}$. $\\tan\\alpha = ${exact('tan', p[3])}$, so $\\alpha = ${rad(p[3])}$` };
        },
        function cosDouble(rng) {
            const [e, g, facs, vals] = rcFresh(rng, [['\\cos 2V = \\cos V', 'cos', '(2u + 1)(u - 1)', ['-\\frac{1}{2}', '1']], ['\\cos 2V = \\sin V', 'sin', '(2u - 1)(u + 1)', ['\\frac{1}{2}', '-1']], ['\\cos 2V + \\cos V = 0', 'cos', '(2u - 1)(u + 1)', ['\\frac{1}{2}', '-1']], ['\\cos 2V + \\sin V = 0', 'sin', '(2u + 1)(u - 1)', ['-\\frac{1}{2}', '1']], ['\\cos 2V + \\sin V = 1', 'sin', 'u(2u - 1)', ['0', '\\frac{1}{2}']], ['\\cos 2V - \\cos V = -1', 'cos', 'u(2u - 1)', ['0', '\\frac{1}{2}']]], 'ext11 cos2'), D = DOM(rng), s = uniq(vals.flatMap(v => solutions(g, v)));
            return { clue: `Solve $${e.replace(/V/g, D.v)}$ ${where(D)}.`, ...list(D, s), worked: `Use $\\cos 2${D.v} = ${g === 'sin' ? `1 - 2\\sin^2 ${D.v}` : `2\\cos^2 ${D.v} - 1`}$ and let $u = \\${g} ${D.v}$: $${facs} = 0$\n$\\${g} ${D.v} = ${vals[0]}$ or $${vals[1]}$, so the solutions are ${inQuads(D, s)}` };
        },
        function firstMaximum(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 1, 9), t = atan(b / a), A = angleAnswer(90 - t), n = a * a + b * b;
            return a === b || !clearAngle(90 - t) || !clearAngle(t) ? null : { clue: `Find the exact greatest value of $${a}\\sin ${TH} + ${coef(b, `\\cos ${TH}`)}$, and the acute angle $${TH}$ that gives it, to the nearest degree.`, ...say(`$${surd(1, n)}$ at $${TH} \\approx ${degTex(A.v)}$`), worked: `$R = \\sqrt{${a}^2 + ${b}^2} = ${surd(1, n)}$ and $\\tan\\alpha = ${ratio(b, a)}$, so $\\alpha \\approx ${shown(t, 1)}^\\circ$\n$\\sin(${TH} + \\alpha) = 1$ when $${TH} + \\alpha = 90^\\circ$, so $${TH} \\approx ${degTex(A.v)}$` };
        },
        function tanCompound(rng) {
            const h = rc(rng, [30, 45, 60]), f = rc(rng, ['sin', 'cos']), v = rc(rng, VALUES[f]), D = { w: deg, top: '360^\\circ', v: TH }, s = uniq(solutions(f, v, -360, 720).filter(d => d >= h && d <= 360 + h).map(d => d - h));
            return s.some(d => d % 15) || s.length < 2 ? null : { clue: `Solve $${EXPAND[f](TH, deg(h), '+')} = ${v}$ ${where(D)}.`, ...list(D, s), worked: `The left side is $\\${f}(${TH} + ${deg(h)})$, and $${TH} + ${deg(h)}$ goes from $${deg(h)}$ to $${deg(360 + h)}$\nSo $${TH} + ${deg(h)} = ${s.map(d => deg(d + h)).join('$ or $')}$. Take away $${deg(h)}$: ${inQuads(D, s)}` };
        },
    ],
    Hard: [
        function solveAux(rng) {
            const p = rcFresh(rng, AUX, 'ext11 auxs'), c = p[2] === '2' ? rc(rng, [['1', '\\frac{1}{2}'], ['\\sqrt{2}', '\\frac{1}{\\sqrt{2}}'], ['\\sqrt{3}', '\\frac{\\sqrt{3}}{2}'], ['-1', '-\\frac{1}{2}'], ['2', '1']]) : rc(rng, [['1', '\\frac{1}{\\sqrt{2}}'], ['-1', '-\\frac{1}{\\sqrt{2}}'], ['\\sqrt{2}', '1']]), h = p[3] * p[4], all = solutions('sin', c[1], -360, 720).filter(d => d >= h && d <= 360 + h), s = all.map(d => d - h), D = { w: rad, top: '2\\pi', v: 'x' }, arg = `x ${p[4] > 0 ? '+' : '-'} ${rad(p[3])}`;
            return { clue: `Solve $${auxTex(p)} = ${c[0]}$ ${where(D)}.`, ...list(D, s), worked: `The left side is $${p[2]}\\sin\\left(${arg}\\right)$\n$\\sin\\left(${arg}\\right) = ${c[1]}$, so $${arg} = ${all.map(rad).join('$ or $')}$\n${inQuads(D, s).replace(/^\$/, '$x = ')}` };
        },
        function solveAuxDecimal(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 1, 9), n = a * a + b * b, R = Math.sqrt(n), c = ri(rng, 1, Math.floor(R)), t = atan(b / a), u = Math.asin(c / R) / RAD, s = [u - t, 180 - u - t, u - t + 360].filter(d => d >= 0 && d <= 360).sort((x, y) => x - y);
            return a === b || c === b || s.length !== 2 || s.some(d => !clearAngle(d)) || s.some(d => d < 1 || d > 359) ? null : { clue: `Solve $${a}\\sin ${TH} + ${coef(b, `\\cos ${TH}`)} = ${c}$ for $0^\\circ \\le ${TH} \\le 360^\\circ$, to the nearest degree.`, ...say(`$${TH} \\approx ${deg(Math.round(s[0]))}$ or $${deg(Math.round(s[1]))}$`), worked: `$R = \\sqrt{${n}}$ and $\\tan\\alpha = ${ratio(b, a)}$, so $\\alpha \\approx ${shown(t, 1)}^\\circ$\n$\\sin(${TH} + \\alpha) = \\frac{${c}}{\\sqrt{${n}}}$, so $${TH} + \\alpha \\approx ${shown(s[0] + t, 1)}^\\circ$ or $${shown(s[1] + t, 1)}^\\circ$\nTake away $\\alpha$: $${deg(Math.round(s[0]))}$ and $${deg(Math.round(s[1]))}$` };
        },
        function cosDoubleQuadratic(rng) {
            const [e, g, facs, v, no] = rcFresh(rng, [['\\cos 2V + 3\\sin V = 2', 'sin', '(2u - 1)(u - 1)', ['\\frac{1}{2}', '1']], ['\\cos 2V - 3\\sin V = 2', 'sin', '(2u + 1)(u + 1)', ['-\\frac{1}{2}', '-1']], ['\\cos 2V + 3\\cos V + 2 = 0', 'cos', '(2u + 1)(u + 1)', ['-\\frac{1}{2}', '-1']], ['\\cos 2V + 5\\cos V = 2', 'cos', '(2u - 1)(u + 3)', ['\\frac{1}{2}'], '-3'], ['\\cos 2V + 5\\sin V = 3', 'sin', '(2u - 1)(u - 2)', ['\\frac{1}{2}'], '2'], ['\\cos 2V - 7\\sin V = 4', 'sin', '(2u + 1)(u + 3)', ['-\\frac{1}{2}'], '-3']], 'ext11 cos2q'), D = DOM(rng), s = uniq(v.flatMap(w => solutions(g, w)));
            return { clue: `Solve $${e.replace(/V/g, D.v)}$ ${where(D)}.`, ...list(D, s), worked: `Use $\\cos 2${D.v} = ${g === 'sin' ? `1 - 2\\sin^2 ${D.v}` : `2\\cos^2 ${D.v} - 1`}$ and let $u = \\${g} ${D.v}$\n$${facs} = 0$, so $\\${g} ${D.v} = ${v.join('$ or $')}$${no ? `, since $\\${g} ${D.v}$ can't be $${no}$` : ''}\nThe solutions are ${inQuads(D, s)}` };
        },
        function tideModel(rng) {
            const [a, b, c] = rc(rng, [[3, 4, 5], [4, 3, 5]]), k = ri(rng, 6, 14), t = atan(b / a), A = (90 - t) / 30;
            return onEdge(A, 1) ? null : { clue: `The depth of water in a harbour, $t$ hours after midnight, is $d = ${k} + ${a}\\sin(30t)^\\circ + ${b}\\cos(30t)^\\circ$ metres. Find the greatest depth and the first time it is reached, to the nearest $0.1$ hours.`, ...say(`$${k + c}$ m, $t \\approx ${shown(A, 1)}$`), worked: `$R = \\sqrt{${a}^2 + ${b}^2} = ${c}$ and $\\tan\\alpha = ${ratio(b, a)}$, so $\\alpha \\approx ${shown(t, 1)}^\\circ$\nGreatest depth: $${k} + ${c} = ${k + c}$\nThis is when $30t + ${shown(t, 1)} \\approx 90$, so $t \\approx ${shown(A, 1)}$` };
        },
        function tanEquation(rng) {
            const [e, v, w, hlp] = rcFresh(rng, [['\\tan 2V = \\tan V', ['0'], '\\tan V(1 + \\tan^2 V) = 0', 'the bracket is never $0$'], ['\\tan 2V = 3\\tan V', ['0', '\\frac{1}{\\sqrt{3}}', '-\\frac{1}{\\sqrt{3}}'], '\\tan V(3\\tan^2 V - 1) = 0', ''], ['\\tan 2V + \\tan V = 0', ['0', '\\sqrt{3}', '-\\sqrt{3}'], '\\tan V(3 - \\tan^2 V) = 0', '']], 'ext11 tan2'), D0 = DOM(rng), D = { ...D0, top: D0.v === 'x' ? '\\pi' : deg(180) }, s = uniq(v.flatMap(u => solutions('tan', u, 0, 180)));
            return { clue: `Solve $${e.replace(/V/g, D.v)}$ ${where(D)}.`, ...list(D, s), worked: `Replace $\\tan 2${D.v}$ with $\\frac{2\\tan ${D.v}}{1 - \\tan^2 ${D.v}}$ and clear the fraction\n$${w.replace(/V/g, D.v)}$${hlp ? `, and ${hlp}` : ''}\n$\\tan ${D.v} = ${v.join('$, $')}$ gives ${inQuads(D, s)}` };
        },
    ],
};
