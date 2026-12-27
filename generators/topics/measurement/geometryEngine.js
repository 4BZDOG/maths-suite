// =============================================================
// generators/topics/measurement/geometryEngine.js
// The geometry question engine shared by three topics: Geometry,
// Area, and Properties of Geometrical Figures. genGeometry() routes an op
// to the Stage 4 core or to the Stage 5 / extended ops.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 2).
// =============================================================

import { fixedHU, money, pickName, rc, ri, round } from '../../genUtils.js';
import { _algExpr, _algTerm } from '../../shared/algebra.js';
import { described, describedL, gable } from '../../shared/compoundShapes.js';
import { EASY_TRIPLES, _geoUnit } from '../../shared/measurement.js';
import { _filterTypes, _pickType, pickOp } from '../../shared/opPicker.js';
import { RETRY, retry } from '../../shared/retry.js';

export function genGeometry(rng, diff, allowedOps, opts = {}) {
    // surface-area is Stage 4+5; composite-volume and similar-triangles are Stage 5 only
    const S5_ONLY = ['composite-volume', 'similar-triangles'];
    const EXTENDED = ['surface-area'];  // available to all stages via _genGeometryS5Op
    const s5Active  = S5_ONLY.filter(k => allowedOps.includes(k));
    const extActive = EXTENDED.filter(k => allowedOps.includes(k));
    const s4Active  = ['area-perimeter', 'pythagoras', 'angles', 'circles'].filter(k => allowedOps.includes(k));
    const extPool   = [...s5Active, ...extActive];
    if (extPool.length > 0 && (!s4Active.length || rng() < 0.4)) {
        return _genGeometryS5Op(rng, diff, pickOp(rng, extPool));
    }
    return _genGeometryCore(rng, diff, allowedOps, opts);
}

// Round things, each with the unit and the range of radii it really has.
const ROUND_THINGS = [
    ['circular rug', 'm', 1, 4], ['round table top', 'cm', 35, 80], ['circular pond', 'm', 2, 14],
    ['dinner plate', 'cm', 10, 15], ['circular garden bed', 'm', 1, 6], ['pizza', 'cm', 11, 20],
];

// Circle questions for the Easy and Medium bands (Hard has its own types). π ≈ 3.14, answers to 2 dp.
// Easy gives the radius. Medium gives the diameter, so the radius comes first, or asks for part of a circle.
function _circleQuestion(rng, diff, opts) {
    const area = opts.areaOnly || rng() < 0.5;   // the Area topic never asks for a circumference
    const easy = diff === 'Easy';
    if (!easy && area && rng() < 0.3) return _partCircleArea(rng);
    const context = rng() < 0.4;
    const [thing, unit, lo, hi] = context ? rc(rng, ROUND_THINGS) : ['circle', null, 2, easy ? 13 : 20];
    const r = ri(rng, lo, hi), u = unit || _geoUnit(r);
    const v = easy ? r : 2 * r, name = easy ? 'radius' : 'diameter';
    const ask = area ? 'area' : 'circumference';
    const ans = round(area ? 3.14 * r * r : 6.28 * r, 2);
    const clue = rc(rng, context ? [
        `A ${thing} has a ${name} of $${v}$ ${u}. Find its {{concept:${ask}}}.`,
        `The ${name} of a ${thing} is $${v}$ ${u}. What is its {{concept:${ask}}}?`,
        `Calculate the {{concept:${ask}}} of a ${thing} with a ${name} of $${v}$ ${u}.`,
    ] : [
        `Find the {{concept:${ask}}} of a circle with ${name} $${v}$ ${u}.`,
        `Calculate the {{concept:${ask}}} of a circle with ${name} $${v}$ ${u}.`,
        `Determine the {{concept:${ask}}} of a circle whose ${name} is $${v}$ ${u}.`,
        `What is the {{concept:${ask}}} of a circle with ${name} $${v}$ ${u}?`,
        `A circle has a ${name} of $${v}$ ${u}. Work out its {{concept:${ask}}}.`,
    ]);
    const half = `$r = ${v} \\div 2 = ${r}$ ${u}, so `;
    return {
        clue: `${clue} Use $\\pi \\approx 3.14$.`, answer: String(ans), answerDisplay: area ? `${ans} ${u}²` : `${ans} ${u}`,
        ...(area && { unit: `${u}²` }),
        worked: area ? `${easy ? '' : half}$A = \\pi r^2 \\approx 3.14 \\times ${r}^2 = ${ans}$ ${u}²`
            : easy ? `$C = 2\\pi r \\approx 2 \\times 3.14 \\times ${r} = ${ans}$ ${u}` : `$C = \\pi d \\approx 3.14 \\times ${v} = ${ans}$ ${u}`,
        diagram: { type: 'circle', unit: u, ...(easy ? { r } : { d: v }), missing: ask },
    };
}

// Medium: the area of a semicircle or a quadrant.
function _partCircleArea(rng) {
    const [shape, theta, parts] = rc(rng, [['semicircle', 180, 2], ['quadrant', 90, 4]]);
    // an even radius for a quadrant keeps the answer exact to 2 d.p.
    const r = parts === 4 ? 2 * ri(rng, 1, 8) : ri(rng, 2, 16), u = r < 6 ? 'm' : 'cm', ans = round(3.14 * r * r / parts, 2);
    return {
        clue: rc(rng, [
            `A ${shape} has a radius of $${r}$ ${u}. Find its {{concept:area}}. Use $\\pi \\approx 3.14$.`,
            `Calculate the {{concept:area}} of a ${shape} with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.`,
            `What is the {{concept:area}} of a ${shape} of radius $${r}$ ${u}? Use $\\pi \\approx 3.14$.`,
        ]),
        answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`,
        worked: `A ${shape} is $\\frac{1}{${parts}}$ of a circle: $A = \\frac{1}{${parts}} \\times \\pi r^2 \\approx \\frac{1}{${parts}} \\times 3.14 \\times ${r}^2 = ${ans}$ ${u}²`,
        diagram: { type: 'sector', unit: u, r, theta, missing: 'area' },
    };
}

function _genGeometryCore(rng, diff, allowedOps, opts = {}) {
    return retry(() => _genGeometryCoreOnce(rng, diff, allowedOps, opts), 21);
}

function _genGeometryCoreOnce(rng, diff, allowedOps, opts = {}) {
    const maps = {
        // areaOnly (the Area topic) leaves out the questions that ask for a length: Easy type 1, Hard type 2.
        Easy:   { 'area-perimeter': opts.areaOnly ? [0, 3] : [0, 1, 3], 'angles': [2], 'circles': [4], 'pythagoras': [5] },
        Medium: { 'area-perimeter': [0, 5, 6, 7], 'pythagoras': [1], 'angles': [2, 3, 4], 'circles': [8] },
        // Types 10 and 11 are the non-parallel Hard angle questions (angles at a point,
        // isosceles triangle); they are only reachable through the 'angles' filter.
        Hard:   { 'circles': opts.areaOnly ? [0, 5, 9] : [0, 2, 5, 9], 'pythagoras': [1], 'area-perimeter': [6, 7, 8], 'angles': [3, 4, 10, 11] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered);
    if (type === -1) return null;

    if (diff === 'Easy') {
        if (type === 0) {
            const shapeForm = ri(rng, 0, 2);
            const u = 'cm';
            if (shapeForm === 1) {
                const base = ri(rng, 3, 15), height = ri(rng, 2, 10);
                const ans = base * height;
                const pf = { group: 'area-perimeter', text: ' Use $A = b \\times h$.' };
                const ph = rc(rng, [
                    `Find the {{concept:area}} of a parallelogram with base $${base}$ ${u} and perpendicular height $${height}$ ${u}.`,
                    `A parallelogram has base $${base}$ ${u} and height $${height}$ ${u}. Find its area.`,
                    `Calculate the {{concept:area}} of a parallelogram: base $${base}$ ${u}, height $${height}$ ${u}.`,
                ]);
                return { formulaHint: pf, clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = ${base} \\times ${height} = ${ans}$ ${u}²`, diagram: { type: 'parallelogram', unit: u, base, height, missing: 'area' } };
            }
            if (shapeForm === 2) {
                const a = ri(rng, 2, 10) * 2, bTrap = ri(rng, a / 2 + 2, a + 8), height = ri(rng, 2, 10);
                const ans = ((a + bTrap) * height) / 2;
                if (!Number.isInteger(ans)) return RETRY;
                const pf = { group: 'area-perimeter', text: ' Use $A = \\frac{1}{2} \\times (a+b) \\times h$.' };
                const ph = rc(rng, [
                    `Find the {{concept:area}} of a trapezium with parallel sides $${a}$ ${u} and $${bTrap}$ ${u}, and height $${height}$ ${u}.`,
                    `A trapezium has parallel sides of $${a}$ ${u} and $${bTrap}$ ${u} with a perpendicular height of $${height}$ ${u}. Find its area.`,
                    `Calculate the {{concept:area}} of a trapezium: parallel sides $${a}$ ${u} and $${bTrap}$ ${u}, height $${height}$ ${u}.`,
                ]);
                const diagA = Math.min(a, bTrap), diagB = Math.max(a, bTrap);
                return { formulaHint: pf, clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{1}{2} \\times (${a} + ${bTrap}) \\times ${height} = \\frac{1}{2} \\times ${a + bTrap} \\times ${height} = ${ans}$ ${u}²`, diagram: { type: 'trapezium', unit: u, a: diagA, b: diagB, height, missing: 'area' } };
            }
            // Length is never shorter than width (a 2 cm × 12 cm 'length' reads as a mistake).
            let l = ri(rng, 2, 15), w = ri(rng, 2, 12);
            if (w > l) [l, w] = [w, l];
            const pf = { group: 'area-perimeter', text: ' Use $A = l \\times w$.' };
            const ph = rc(rng, [
                `Find the {{concept:area}} of a rectangle with length $${l}$ ${u} and width $${w}$ ${u}.`,
                `Calculate the {{concept:area}} of a rectangle: length $${l}$ ${u}, width $${w}$ ${u}.`,
                `A rectangle has length $${l}$ ${u} and width $${w}$ ${u}. Determine its area.`,
                `What is the {{concept:area}} of a rectangle measuring $${l}$ ${u} by $${w}$ ${u}?`,
            ]);
            return { formulaHint: pf, clue: ph, answer: String(l * w), answerDisplay: `${l * w} ${u}²`, unit: `${u}²`, worked: `$A = ${l} \\times ${w} = ${l * w}$ ${u}²`, diagram: { type: 'rectangle', unit: u, l, w, missing: 'area' } };
        }
        if (type === 2) {
            const a = ri(rng, 25, 155);
            const form = ri(rng, 0, 1);
            if (form === 0) {
                const x = 180 - a;
                const ph = rc(rng, [
                    `Two angles on a straight line. One angle is $${a}$°. Find the other angle.`,
                    `Angles on a straight line sum to 180°. If one angle is $${a}$°, find the other.`,
                    `What angle is supplementary to $${a}$°?`,
                `On a straight line, one angle is $${a}$°. Find the missing angle.`,
                `Angles at a point on a straight line add up to 180°. One is $${a}$°. Find the other.`,
                `An angle on a straight line measures $${a}$°. What is the angle beside it on the same line?`,
                `Find the angle that, together with $${a}$°, makes a straight line.`,
                `Two angles lie on a straight line. One is $${a}$°. Work out the other.`,
                `A straight line is split into two angles, one of $${a}$°. Find the size of the other angle.`,
                `Two adjacent angles form a straight line. If one is $${a}$°, what is the other?`,
                `An angle of $${a}$° sits on a straight line with another angle. Find the second angle.`,
                `What is the size of the angle that completes a straight angle with $${a}$°?`,
                ]);
                return { clue: ph, answer: String(x), answerDisplay: `${x}°`, unit: '°', worked: `$x = 180 - ${a} = ${x}$°`, diagram: { type: 'straight-line-angles', a } };
            }
            const ph = rc(rng, [
                `Two straight lines intersect. One angle is $${a}$°. State the {{concept:vertically opposite}} angle.`,
                `Find the angle {{concept:vertically opposite}} to $${a}$°.`,
                `Two lines cross. One angle measures $${a}$°. What is the {{concept:vertically opposite}} angle?`,
                `Two lines intersect. One angle is $${a}$°. Find the angle opposite to it.`,
                `When two straight lines cross, an angle measures $${a}$°. State the size of the angle vertically opposite it.`,
                `Two straight lines meet at a point. One angle is $${a}$°. What is the angle opposite it?`,
                `At a crossing of two lines, one angle is $${a}$°. Give the size of the angle directly opposite it.`,
                `Find the angle opposite to $${a}$° where two straight lines cross.`,
                `Two lines cross each other. One of the angles formed is $${a}$°. What is its vertically opposite angle?`,
            ]);
            return { clue: ph, answer: String(a), answerDisplay: `${a}°`, unit: '°', worked: `Vertically opposite angles are equal, so $x = ${a}$°`, diagram: { type: 'vertically-opposite', a } };
        }
        if (type === 1) {
            const l = ri(rng, 3, 15), w = ri(rng, 2, l);
            const u = _geoUnit(Math.max(l, w));
            const pf = { group: 'area-perimeter', text: ' Use $P = 2l + 2w$.' };
            const ph = rc(rng, [
                `Find the {{concept:perimeter}} of a rectangle with length $${l}$ ${u} and width $${w}$ ${u}.`,
                `Calculate the {{concept:perimeter}} of a rectangle: length $${l}$ ${u}, width $${w}$ ${u}.`,
                `A rectangle has length $${l}$ ${u} and width $${w}$ ${u}. Determine its perimeter.`,
                `What is the {{concept:perimeter}} of a rectangle measuring $${l}$ ${u} by $${w}$ ${u}?`,
            ]);
            return { formulaHint: pf, clue: ph, answer: String(2 * (l + w)), answerDisplay: `${2 * (l + w)} ${u}`, worked: `$P = 2(${l} + ${w}) = 2 \\times ${l + w} = ${2 * (l + w)}$ ${u}`, diagram: { type: 'rectangle', unit: u, l, w, missing: 'perimeter' } };
        }
        if (type === 4) return _circleQuestion(rng, diff, opts);
        if (type === 5) {
            // Easy Pythagoras: hypotenuse from a Pythagorean triad, so the answer is a whole number.
            const [a, b, c] = rc(rng, EASY_TRIPLES);
            const u = 'cm';
            const pf = { group: 'pythagoras', text: ' Use $a^2 + b^2 = c^2$.' };
            const ph = rc(rng, [
                `A right-angled triangle has legs $${a}$ ${u} and $${b}$ ${u}. Find the {{concept:hypotenuse}}.`,
                `Calculate the {{concept:hypotenuse}} of a right triangle with legs $${a}$ ${u} and $${b}$ ${u}.`,
                `Find the length of the {{concept:hypotenuse}} of a right-angled triangle whose shorter sides are $${a}$ ${u} and $${b}$ ${u}.`,
                `A right triangle has two sides of $${a}$ ${u} and $${b}$ ${u} meeting at the right angle. Determine the {{concept:hypotenuse}}.`,
                `The two shorter sides of a right-angled triangle are $${a}$ ${u} and $${b}$ ${u}. Find the length of the longest side, the {{concept:hypotenuse}}.`,
                `A right-angled triangle has a horizontal side of $${a}$ ${u} and a vertical side of $${b}$ ${u}. Calculate the length of the slanted side (the {{concept:hypotenuse}}).`,
                `Two perpendicular sides of a right triangle measure $${a}$ ${u} and $${b}$ ${u}. Use Pythagoras' theorem to find the {{concept:hypotenuse}}.`,
                `Find the {{concept:hypotenuse}} of a right triangle with legs $${a}$ ${u} and $${b}$ ${u}, meeting at a right angle.`,
                `Work out the {{concept:hypotenuse}} of a right-angled triangle with legs $${a}$ ${u} and $${b}$ ${u}.`,
                `Find the longest side of a right triangle whose legs are $${a}$ ${u} and $${b}$ ${u}.`,
                `The legs of a right-angled triangle are $${a}$ ${u} and $${b}$ ${u}. What is the length of the hypotenuse?`,
                `A right-angled triangle has short sides $${a}$ ${u} and $${b}$ ${u}. Calculate the {{concept:hypotenuse}}.`,
                `Use Pythagoras' theorem to find the length of the hypotenuse of a triangle with legs $${a}$ ${u} and $${b}$ ${u}.`,
                `A right triangle has legs of $${a}$ ${u} and $${b}$ ${u}. Find the length of its hypotenuse.`,
                `Find the hypotenuse of a right-angled triangle in which the other two sides are $${a}$ ${u} and $${b}$ ${u}.`,
                `Calculate the length of the longest side of a right-angled triangle with shorter sides $${a}$ ${u} and $${b}$ ${u}.`,
                `Right-angled triangle: legs $${a}$ ${u} and $${b}$ ${u}. Find the hypotenuse.`,
                `Find the length of the {{concept:hypotenuse}} when the two perpendicular sides are $${a}$ ${u} and $${b}$ ${u}.`,
                `A right-angled triangle has sides $${a}$ ${u} and $${b}$ ${u} adjacent to the right angle. Find the hypotenuse.`,
                `Find the slanted side of a right triangle that has a horizontal leg of $${a}$ ${u} and a vertical leg of $${b}$ ${u}.`,
                `A right-angled triangle has its right angle between sides of $${a}$ ${u} and $${b}$ ${u}. How long is the hypotenuse?`,
                `Determine the length of the hypotenuse of a right triangle with shorter sides $${a}$ ${u} and $${b}$ ${u}.`,
                `Find the {{concept:hypotenuse}} of the right-angled triangle with legs $${a}$ ${u} and $${b}$ ${u}, using Pythagoras' theorem.`,
                `Two sides of a right triangle, $${a}$ ${u} and $${b}$ ${u}, form the right angle. Find the third side.`,
            ]);
            return { formulaHint: pf, clue: ph, answer: String(c), answerDisplay: `${c} ${u}`,
                worked: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}$ ${u}`,
                diagram: { type: 'right-triangle', unit: u, a, b, c, missing: 'c' } };
        }
        // type 3: find length given area and width
        const w2 = ri(rng, 2, 10), l2 = ri(rng, w2 + 1, 15);
        const area2 = l2 * w2;
        const u2 = _geoUnit(Math.max(l2, w2));
        const ph2 = rc(rng, [
            `A rectangle has area $${area2}$ ${u2}² and width $${w2}$ ${u2}. Find its length.`,
            `The area of a rectangle is $${area2}$ ${u2}² and its width is $${w2}$ ${u2}. What is the length?`,
            `Find the length of a rectangle with area $${area2}$ ${u2}² and width $${w2}$ ${u2}.`,
            `A rectangle with area $${area2}$ ${u2}² has a width of $${w2}$ ${u2}. Determine its length.`,
        ]);
        return { clue: ph2, answer: String(l2), answerDisplay: `${l2} ${u2}`, worked: `$l = ${area2} \\div ${w2} = ${l2}$ ${u2}`,
            diagram: { type: 'rectangle', unit: u2, l: l2, w: w2, area: area2, missing: 'l' } };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const b = ri(rng, 2, 14) * 2;
            const h = ri(rng, 3, 18);
            const u = _geoUnit(Math.max(b, h));
            const ans = (b * h) / 2;
            const pf = { group: 'area-perimeter', text: ' Use $A = \\frac{1}{2}bh$.' };
            const ph = rc(rng, [
                `Find the {{concept:area}} of a triangle with base $${b}$ ${u} and perpendicular height $${h}$ ${u}.`,
                `Calculate the {{concept:area}} of a triangle: base $${b}$ ${u}, height $${h}$ ${u}.`,
                `A triangle has base $${b}$ ${u} and height $${h}$ ${u}. Determine its area.`,
            ]);
            return { formulaHint: pf, clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, worked: `$A = \\frac{1}{2} \\times ${b} \\times ${h} = ${ans}$ ${u}²`, diagram: { type: 'triangle-area', unit: u, base: b, height: h } };
        }
        if (type === 1) {
            const triples = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
            const [a, b, c] = rc(rng, triples);
            const scale = ri(rng, 1, 3);
            const u = _geoUnit(c * scale);
            const pf = { group: 'pythagoras', text: ' Use $a^2 + b^2 = c^2$.' };
            const A = a * scale, B = b * scale, C = c * scale;
            // ~40% chance: a real-world problem-solving context (find the
            // hypotenuse-length without naming "right triangle"/"hypotenuse").
            if (rng() < 0.4) {
                const ctx = rc(rng, [
                    { ph: `A ladder reaches $${B}$ m up a wall, with its foot $${A}$ m from the base of the wall. How long is the ladder?`, cu: 'm' },
                    { ph: `A rectangular screen is $${A}$ cm wide and $${B}$ cm tall. Find the length of its diagonal.`, cu: 'cm' },
                    { ph: `A rectangular park measures $${A}$ m by $${B}$ m. Find the distance walked diagonally from one corner to the opposite corner.`, cu: 'm' },
                    { ph: `A support wire runs from the top of a $${B}$ m pole to a point $${A}$ m from its base on the ground. Find the length of the wire.`, cu: 'm' },
                    { ph: `A boat sails $${A}$ km east and then $${B}$ km north. How far is it from its starting point, in a straight line?`, cu: 'km' },
                    { ph: `A drone flies $${A}$ m horizontally and then $${B}$ m vertically. What is its straight-line distance from the starting point?`, cu: 'm' },
                    { ph: `A roof rafter runs $${A}$ m horizontally and rises $${B}$ m. Find the length of the rafter.`, cu: 'm' },
                    { ph: `A cyclist rides $${A}$ km west and then $${B}$ km south. How far is the cyclist from the start in a straight line?`, cu: 'km' },
                    { ph: `A bridge's support beam spans $${A}$ m horizontally and rises $${B}$ m. Find the length of the beam.`, cu: 'm' },
                    { ph: `A kite is flown with its horizontal distance from the holder $${A}$ m and its height $${B}$ m. How long is the string?`, cu: 'm' },
                    { ph: `A ramp rises $${B}$ cm over a horizontal distance of $${A}$ cm. Find the length of the ramp's surface.`, cu: 'cm' },
                    { ph: `A school sign is $${A}$ cm wide and $${B}$ cm tall. Find the length of its diagonal.`, cu: 'cm' },
                ]);
                return {
                    clue: ctx.ph, answer: String(C), answerDisplay: `${C} ${ctx.cu}`,
                    worked: `$c = \\sqrt{${A}^2 + ${B}^2} = \\sqrt{${A * A} + ${B * B}} = \\sqrt{${A * A + B * B}} = ${C}$ ${ctx.cu}`,
                    diagram: { type: 'right-triangle', unit: ctx.cu, a: A, b: B, c: C, missing: 'c' },
                };
            }
            const ph = rc(rng, [
                `A right-angled triangle has legs $${a * scale}$ ${u} and $${b * scale}$ ${u}. Find the {{concept:hypotenuse}}.`,
                `Calculate the {{concept:hypotenuse}} of a right triangle with legs $${a * scale}$ ${u} and $${b * scale}$ ${u}.`,
                `Determine the {{concept:hypotenuse}} given legs of $${a * scale}$ ${u} and $${b * scale}$ ${u}.`,
                `Find the length of the {{concept:hypotenuse}} of a right triangle with legs $${a * scale}$ ${u} and $${b * scale}$ ${u}.`,
                `A right-angled triangle has two shorter sides of $${a * scale}$ ${u} and $${b * scale}$ ${u}. Find the longest side.`,
                `Use Pythagoras' theorem to find the {{concept:hypotenuse}} of a triangle with legs $${a * scale}$ ${u} and $${b * scale}$ ${u}.`,
                `Work out the hypotenuse of a right-angled triangle with legs $${a * scale}$ ${u} and $${b * scale}$ ${u}.`,
                `Two perpendicular sides of a right triangle are $${a * scale}$ ${u} and $${b * scale}$ ${u}. Calculate the length of the hypotenuse.`,
                `The sides adjacent to the right angle of a triangle are $${a * scale}$ ${u} and $${b * scale}$ ${u}. Find the hypotenuse.`,
            ]);
            const worked = `$${a*scale}^2 + ${b*scale}^2 = ${(a*scale)**2} + ${(b*scale)**2} = ${(c*scale)**2}$, so $c = ${c*scale}$ ${u}`;
            return { formulaHint: pf, clue: ph, answer: String(c * scale), answerDisplay: `${c * scale} ${u}`, worked, diagram: { type: 'right-triangle', unit: u, a: a * scale, b: b * scale, c: c * scale, missing: 'c' } };
        }
        if (type === 2) {
            const angles = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85];
            const a1 = rc(rng, angles);
            const remaining = angles.filter(a => a < 180 - a1 && a !== a1);
            if (remaining.length === 0) return RETRY;
            const a2 = rc(rng, remaining);
            const a3 = 180 - a1 - a2;
            const ph = rc(rng, [
                `A triangle has angles $${a1}$° and $${a2}$°. Find the third angle.`,
                `Determine the missing angle in a triangle with angles $${a1}$° and $${a2}$°.`,
                `Calculate the third angle of a triangle given angles of $${a1}$° and $${a2}$°.`,
                `Two angles of a triangle are $${a1}$° and $${a2}$°. What is the third angle?`,
            ]);
            return { clue: ph, answer: String(a3), answerDisplay: `${a3}°`, worked: `$x = 180 - ${a1} - ${a2} = ${a3}$°`, diagram: { type: 'triangle-angles', a1, a2, a3, missing: 'a3' } };
        }
        if (type === 3) {
            const a = rc(rng, [40, 50, 55, 60, 65, 70, 80, 110, 120]);
            const x = 180 - a;
            const ph = rc(rng, [
                `Two parallel lines are cut by a transversal. One {{concept:co-interior}} angle is $${a}$°. Find the other co-interior angle.`,
                `Co-interior angles between parallel lines sum to 180°. One angle is $${a}$°. Find the other.`,
                `A transversal crosses two parallel lines. If one co-interior angle is $${a}$°, find the missing angle.`,
            ]);
            return { clue: ph, answer: String(x), answerDisplay: `${x}°`, worked: `Co-interior angles sum to $180$°, so $x = 180 - ${a} = ${x}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'co-interior', ...(ph.includes('$x') && { unknown: 'x' }) } };
        }
        if (type === 4) {
            const a = rc(rng, [40, 50, 55, 60, 65, 70, 80, 110, 120]);
            const form = ri(rng, 0, 1);
            if (form === 0) {
                const ph = rc(rng, [
                    `Two parallel lines are cut by a transversal. The marked angle is $${a}$°. Find the angle $x$ that corresponds to it, giving a reason.`,
                    `A transversal crosses two parallel lines, making an angle of $${a}$°. Find the {{concept:corresponding}} angle $x$ and name the angle relationship.`,
                    `On a pair of parallel lines, one angle is $${a}$°. Find the {{concept:corresponding}} angle $x$, giving a reason.`,
                ]);
                // The value equals the given angle, so the reason is what the question tests.
                return { clue: ph, answer: String(a), answerDisplay: `${a}° (corresponding angles, parallel lines)`, worked: `Corresponding angles are equal, so $x = ${a}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'corresponding', ...(ph.includes('$x') && { unknown: 'x' }) } };
            }
            const ph = rc(rng, [
                `Two parallel lines are cut by a transversal. The marked angle is $${a}$°. Find the angle $x$ that is {{concept:alternate}} to it, giving a reason.`,
                `A transversal crosses two parallel lines, making an angle of $${a}$°. Find the {{concept:alternate}} angle $x$ and name the angle relationship.`,
                `On a pair of parallel lines, one angle is $${a}$°. Find the {{concept:alternate}} angle $x$, giving a reason.`,
            ]);
            return { clue: ph, answer: String(a), answerDisplay: `${a}° (alternate angles, parallel lines)`, worked: `Alternate angles are equal, so $x = ${a}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'alternate', ...(ph.includes('$x') && { unknown: 'x' }) } };
        }
        if (type === 5) {
            // find area of rectangle given perimeter and width
            const w3 = ri(rng, 3, 10), l3 = ri(rng, w3 + 2, 18);
            const P3 = 2 * (l3 + w3);
            const u3 = _geoUnit(Math.max(l3, w3));
            const ph3 = rc(rng, [
                `A rectangle has perimeter $${P3}$ ${u3} and width $${w3}$ ${u3}. Find its area.`,
                `The perimeter of a rectangle is $${P3}$ ${u3} and its width is $${w3}$ ${u3}. Calculate the area.`,
                `Find the area of a rectangle with perimeter $${P3}$ ${u3} and width $${w3}$ ${u3}.`,
                `A rectangle with perimeter $${P3}$ ${u3} has a width of $${w3}$ ${u3}. What is its area?`,
            ]);
            return { clue: ph3, answer: String(l3 * w3), answerDisplay: `${l3 * w3} ${u3}²`, worked: `$l = ${P3} \\div 2 - ${w3} = ${l3}$. $A = ${l3} \\times ${w3} = ${l3 * w3}$ ${u3}²`,
                diagram: { type: 'rectangle', unit: u3, l: l3, w: w3, perimeter: P3, hide: 'l', missing: 'area' } };
        }
        if (type === 7) {
            // rhombus / kite area from diagonals: A = ½ d₁ d₂
            const shape = rc(rng, ['rhombus', 'kite']);
            let d1 = ri(rng, 4, 16), d2 = ri(rng, 4, 16);
            if ((d1 * d2) % 2 !== 0) d2 += 1;
            const ans = (d1 * d2) / 2;
            const u = _geoUnit(Math.max(d1, d2));
            const pf = { group: 'area-perimeter', text: ' Use $A = \\frac{1}{2} d_1 d_2$.' };
            const ph = rc(rng, [
                `Find the {{concept:area}} of a ${shape} with diagonals $${d1}$ ${u} and $${d2}$ ${u}.`,
                `A ${shape} has diagonals of $${d1}$ ${u} and $${d2}$ ${u}. Calculate its area.`,
                `Calculate the {{concept:area}} of a ${shape}: diagonals $${d1}$ ${u} and $${d2}$ ${u}.`,
            ]);
            return { formulaHint: pf, clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{1}{2} \\times ${d1} \\times ${d2} = ${ans}$ ${u}²`, diagram: { type: shape, unit: u, d1, d2, missing: 'area' } };
        }
        if (type === 8) return _circleQuestion(rng, diff, opts);
        // type 6: parallelogram — find base given area and height (inverse)
        const h6 = ri(rng, 3, 12), b6 = ri(rng, 4, 15);
        const area6 = b6 * h6;
        const u6 = _geoUnit(Math.max(b6, h6));
        const ph6 = rc(rng, [
            `A parallelogram has area $${area6}$ ${u6}² and perpendicular height $${h6}$ ${u6}. Find its base.`,
            `The area of a parallelogram is $${area6}$ ${u6}² and its height is $${h6}$ ${u6}. Calculate the base.`,
            `Find the base of a parallelogram with area $${area6}$ ${u6}² and height $${h6}$ ${u6}.`,
        ]);
        return { clue: ph6, answer: String(b6), answerDisplay: `${b6} ${u6}`, worked: `$b = ${area6} \\div ${h6} = ${b6}$ ${u6}`,
            diagram: { type: 'parallelogram', unit: u6, base: b6, height: h6, area: area6, missing: 'base' } };
    }
    // Hard
    if (type === 0) {
        const pf = { group: 'circles', text: ' Use $A = \\pi r^2$.' };
        if (rng() < 0.5) {
            // the circumference gives the radius, and the radius gives the area
            const r = ri(rng, 2, 20), u = r < 6 ? 'm' : 'cm', C = round(6.28 * r, 2), ans = round(3.14 * r * r, 2);
            const ph = rc(rng, [
                `The circumference of a circle is $${C}$ ${u}. Find its {{concept:area}}. Use $\\pi \\approx 3.14$.`,
                `A circle has a circumference of $${C}$ ${u}. Calculate its {{concept:area}}. Use $\\pi \\approx 3.14$.`,
                `String $${C}$ ${u} long goes exactly once around a circle. What is the {{concept:area}} of the circle? Use $\\pi \\approx 3.14$.`,
                `Find the {{concept:area}} of a circle that measures $${C}$ ${u} around its edge. Use $\\pi \\approx 3.14$.`,
            ]);
            return { formulaHint: pf, clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`,
                worked: `$r = ${C} \\div (2 \\times 3.14) = ${r}$ ${u}, so $A \\approx 3.14 \\times ${r}^2 = ${ans}$ ${u}²`,
                diagram: { type: 'circle', unit: u, C, missing: 'area' } };
        }
        // the price of covering a circle, from its diameter and a cost per square metre
        const r = ri(rng, 2, 9), d = 2 * r, rate = rc(rng, [5, 10, 15, 20, 25, 30, 40]);
        const A = round(3.14 * r * r, 2), total = round(A * rate, 2), shown = money(total);
        const ph = rc(rng, [
            `Turf for a circular lawn costs $\\$${rate}$ per square metre. The lawn has a diameter of $${d}$ m. Find the cost of the turf. Use $\\pi \\approx 3.14$.`,
            `A circular courtyard $${d}$ m across is paved at $\\$${rate}$ per square metre. How much does the paving cost? Use $\\pi \\approx 3.14$.`,
            `Rubber matting costs $\\$${rate}$ per square metre. Find the cost of covering a circular play area with a diameter of $${d}$ m. Use $\\pi \\approx 3.14$.`,
            `Shade cloth is $\\$${rate}$ for each square metre. What does it cost to make a circular shade that is $${d}$ m in diameter? Use $\\pi \\approx 3.14$.`,
        ]);
        return { formulaHint: pf, clue: ph, answer: String(total), answerDisplay: `$${shown}`,
            worked: `$r = ${d} \\div 2 = ${r}$ m, so $A \\approx 3.14 \\times ${r}^2 = ${A}$ m². Cost: $${A} \\times ${rate} = \\$${shown}$`,
            diagram: { type: 'circle', unit: 'm', d } };
    }
    if (type === 1) {
        const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 40, 41]];
        const [a, b, c] = rc(rng, triples);
        const scale = ri(rng, 1, 3);
        const u = _geoUnit(c * scale);
        const pf = { group: 'pythagoras', text: ' Use $a^2 + b^2 = c^2$.' };
        const C = c * scale, A = a * scale, B = b * scale;
        // ~40% chance: real-world problem solving (find a leg given the
        // hypotenuse-length and one leg, without naming the triangle parts).
        if (rng() < 0.4) {
            const ctx = rc(rng, [
                { ph: `A $${C}$ m ladder leans against a wall with its foot $${A}$ m from the base of the wall. How far up the wall does it reach?`, cu: 'm' },
                { ph: `A $${C}$ m support wire is anchored $${A}$ m from the base of a pole and reaches the top. How tall is the pole?`, cu: 'm' },
                { ph: `A television screen has a diagonal of $${C}$ cm and a width of $${A}$ cm. Find its height.`, cu: 'cm' },
                { ph: `A $${C}$ m zip line is fixed to a tower and reaches the ground $${A}$ m from the tower's base. How high is the tower?`, cu: 'm' },
                { ph: `A $${C}$ cm long diagonal crosses a rectangular card that is $${A}$ cm wide. How tall is the card?`, cu: 'cm' },
                { ph: `A $${C}$ m ladder reaches a window, and its foot is $${A}$ m from the wall. How high is the window?`, cu: 'm' },
                { ph: `A kite string of length $${C}$ m is pegged $${A}$ m from a point directly below the kite. What is the kite's height?`, cu: 'm' },
                { ph: `A rectangular tablet has a diagonal of $${C}$ cm and a width of $${A}$ cm. Find its height.`, cu: 'cm' },
            ]);
            return {
                clue: ctx.ph, answer: String(B), answerDisplay: `${B} ${ctx.cu}`,
                worked: `$b = \\sqrt{${C}^2 - ${A}^2} = \\sqrt{${C * C} - ${A * A}} = \\sqrt{${C * C - A * A}} = ${B}$ ${ctx.cu}`,
                diagram: { type: 'right-triangle', unit: ctx.cu, a: A, b: B, c: C, missing: 'b' },
            };
        }
        const ph = rc(rng, [
            `A right triangle has hypotenuse $${c * scale}$ ${u} and one leg $${a * scale}$ ${u}. Find the other leg.`,
            `Calculate the missing leg: hypotenuse $${c * scale}$ ${u}, known leg $${a * scale}$ ${u}.`,
            `Determine the unknown side of a right triangle with hypotenuse $${c * scale}$ ${u} and leg $${a * scale}$ ${u}.`,
            `A right-angled triangle has a hypotenuse of $${c * scale}$ ${u} and a leg of $${a * scale}$ ${u}. Find the length of the other leg.`,
            `Find the missing leg of a right triangle, given the hypotenuse is $${c * scale}$ ${u} and one leg is $${a * scale}$ ${u}.`,
            `The hypotenuse of a right-angled triangle is $${c * scale}$ ${u}. One of the other sides is $${a * scale}$ ${u}. Find the remaining side.`,
            `Use Pythagoras' theorem to find the unknown leg, given hypotenuse $${c * scale}$ ${u} and leg $${a * scale}$ ${u}.`,
            `A right triangle has a leg of $${a * scale}$ ${u} and a hypotenuse of $${c * scale}$ ${u}. Calculate the length of the other leg.`,
        ]);
        const worked2 = `$${c*scale}^2 - ${a*scale}^2 = ${(c*scale)**2} - ${(a*scale)**2} = ${(b*scale)**2}$, so $b = ${b*scale}$ ${u}`;
        return { formulaHint: pf, clue: ph, answer: String(b * scale), answerDisplay: `${b * scale} ${u}`, worked: worked2, diagram: { type: 'right-triangle', unit: u, a: a * scale, b: b * scale, c: c * scale, missing: 'b' } };
    }
    if (type === 3) {
        const a = rc(rng, [35, 48, 52, 67, 73, 112, 127]);
        const x = 180 - a;
        const ph = rc(rng, [
            `Two parallel lines are cut by a transversal. The co-interior angles are $${a}$° and $x$°. Find $x$.`,
            `Find the {{concept:co-interior}} angle to $${a}$° when two parallel lines are cut by a transversal.`,
            `Co-interior angles sum to 180°. One angle measures $${a}$°. Find the other.`,
        ]);
        return { clue: ph, answer: String(x), answerDisplay: `${x}°`, worked: `Co-interior angles sum to $180$°, so $x = 180 - ${a} = ${x}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'co-interior', ...(ph.includes('$x') && { unknown: 'x' }) } };
    }
    if (type === 4) {
        const a = rc(rng, [38, 47, 53, 61, 74, 82, 119, 134]);
        const form = ri(rng, 0, 1);
        if (form === 0) {
            // Two steps, and the answer is not the given angle: the corresponding angle at
            // the lower intersection equals a, and its co-interior partner is 180° − a.
            const ph = rc(rng, [
                `Two parallel lines are cut by a transversal. An angle of $${a}$° is marked at the upper intersection. Find the {{concept:co-interior}} angle to the {{concept:corresponding}} angle at the lower intersection.`,
                `A transversal cuts two parallel lines, and one angle at the top intersection is $${a}$°. Find the angle co-interior to the angle corresponding to it at the bottom intersection.`,
                `Parallel lines are cut by a transversal. The upper angle shown is $${a}$°. Calculate the {{concept:co-interior}} angle to the {{concept:corresponding}} angle below it.`,
                `An angle of $${a}$° sits at the top of a transversal crossing two parallel lines. What is the angle co-interior to the angle corresponding to it at the bottom?`,
            ]);
            return { clue: ph, answer: String(180 - a), answerDisplay: `${180 - a}°`,
                worked: `Corresponding angles are equal, so the lower corresponding angle is $${a}$°. Co-interior angles sum to $180$°, so the answer is $180 - ${a} = ${180 - a}$°`,
                diagram: { type: 'parallel-transversal', a, angleType: 'co-interior', ...(ph.includes('$x') && { unknown: 'x' }) } };
        }
        const ph = rc(rng, [
            `Two parallel lines are cut by a transversal. An {{concept:alternate}} angle is $${a}$°. Find the equal angle.`,
            `State the {{concept:alternate}} angle to $${a}$° on a pair of parallel lines.`,
            `Alternate angles are equal. One measures $${a}$°. What is its {{concept:alternate}} angle?`,
        ]);
        return { clue: ph, answer: String(a), answerDisplay: `${a}°`, worked: `Alternate angles are equal, so $x = ${a}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'alternate', ...(ph.includes('$x') && { unknown: 'x' }) } };
    }
    if (type === 10) {
        // Angles at a point (a full revolution) with algebraic expressions. Answer: x (whole number).
        const x = ri(rng, 12, 60);
        const p = [ri(rng, 1, 3), ri(rng, 1, 3), ri(rng, 1, 3)];
        const k1 = rc(rng, [-10, -5, 5, 10, 15, 20]), k2 = rc(rng, [-10, -5, 5, 10, 15, 20]);
        const P = p[0] + p[1] + p[2];
        const k3 = 360 - P * x - k1 - k2;
        const angs = [p[0] * x + k1, p[1] * x + k2, p[2] * x + k3];
        if (angs.some(v => v < 10 || v > 250)) return RETRY;
        const e = [_algExpr(p[0], k1), _algExpr(p[1], k2), _algExpr(p[2], k3)];
        const K = k1 + k2 + k3;
        const ph = rc(rng, [
            `Three angles meet at a point and make a full revolution. They measure $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°. Find the value of $x$.`,
            `The angles around a point are $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°. Find $x$.`,
            `Three angles at a point measure $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°. Calculate the value of $x$.`,
            `Find $x$ given that three angles around a point are $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°.`,
        ]);
        return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `Angles at a point sum to $360$°, so $(${e[0]}) + (${e[1]}) + (${e[2]}) = 360$. Collecting terms: $${P}x${_algTerm(K)} = 360$, so $${P}x = ${360 - K}$ and $x = ${x}$` };
    }
    if (type === 11) {
        // Isosceles triangle with algebraic base and apex angles. Answer: x (whole number).
        const x = ri(rng, 8, 25);
        const p = ri(rng, 1, 3), q = ri(rng, 1, 4);
        const k = rc(rng, [5, 10]);
        const m = 180 - (2 * p + q) * x - 2 * k;
        const base = p * x + k, apex = q * x + m;
        if (base < 10 || base >= 90 || apex < 10) return RETRY;
        const eB = _algExpr(p, k), eA = _algExpr(q, m);
        const C = 2 * k + m, A2 = 2 * p + q;
        const ph = rc(rng, [
            `An isosceles triangle has base angles of $(${eB})$° each and an apex angle of $(${eA})$°. Find the value of $x$.`,
            `In an isosceles triangle, the two equal angles are $(${eB})$° each and the third angle is $(${eA})$°. Find $x$.`,
            `Find $x$ in an isosceles triangle whose base angles are $(${eB})$° and whose apex angle is $(${eA})$°.`,
            `The base angles of an isosceles triangle are each $(${eB})$° and the apex angle is $(${eA})$°. Calculate $x$.`,
        ]);
        return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `Angles in a triangle sum to $180$°, so $2(${eB}) + (${eA}) = 180$. Collecting terms: $${A2}x${_algTerm(C)} = 180$, so $${A2}x = ${180 - C}$ and $x = ${x}$` };
    }
    if (type === 2) {
        // work back from the circumference to the radius or the diameter
        const r = ri(rng, 2, 25), u = r < 10 ? 'm' : 'cm', C = round(6.28 * r, 2), wantD = rng() < 0.5;
        const want = wantD ? 'diameter' : 'radius', ans = wantD ? 2 * r : r;
        const ph = rc(rng, [
            `The {{concept:circumference}} of a circle is $${C}$ ${u}. Find its ${want}. Use $\\pi \\approx 3.14$.`,
            `A circle has a {{concept:circumference}} of $${C}$ ${u}. Calculate its ${want}. Use $\\pi \\approx 3.14$.`,
            `The distance around a circle is $${C}$ ${u}. What is the ${want} of the circle? Use $\\pi \\approx 3.14$.`,
        ]);
        return { formulaHint: { group: 'circles', text: wantD ? ' Use $C = \\pi d$.' : ' Use $C = 2\\pi r$.' }, clue: ph,
            answer: String(ans), answerDisplay: `${ans} ${u}`,
            worked: wantD ? `$d = ${C} \\div 3.14 = ${ans}$ ${u}` : `$r = ${C} \\div (2 \\times 3.14) = ${C} \\div 6.28 = ${ans}$ ${u}`,
            diagram: { type: 'circle', unit: u, C, missing: wantD ? 'd' : 'r' } };
    }
    if (type === 5) {
        // find radius given area
        const r3 = ri(rng, 2, 12);
        const u3 = _geoUnit(r3);
        const area3 = round(3.14 * r3 * r3, 2);
        const ph3 = rc(rng, [
            `The {{concept:area}} of a circle is $${area3}$ ${u3}². Find its radius. Use $\\pi \\approx 3.14$.`,
            `A circle has area $${area3}$ ${u3}². Calculate its radius. Use $\\pi \\approx 3.14$.`,
            `Determine the radius of a circle with area $${area3}$ ${u3}². Use $\\pi \\approx 3.14$.`,
            `Find the radius of a circle whose area is $${area3}$ ${u3}². Use $\\pi \\approx 3.14$.`,
        ]);
        return { clue: ph3, answer: String(r3), answerDisplay: `${r3} ${u3}`, worked: `$r^2 = ${area3} \\div 3.14 = ${r3 * r3}$, so $r = ${r3}$ ${u3}`,
            diagram: { type: 'circle', unit: u3, A: area3, missing: 'r' } };
    }
    if (type === 6) {
        // find triangle height given area and base
        const b4 = ri(rng, 2, 14) * 2;
        const h4 = ri(rng, 3, 18);
        const area4 = (b4 * h4) / 2;
        const u4 = _geoUnit(Math.max(b4, h4));
        const pf4 = { group: 'area-perimeter', text: ' Use $A = \\frac{1}{2}bh$.' };
        const ph4 = rc(rng, [
            `A triangle has area $${area4}$ ${u4}² and base $${b4}$ ${u4}. Find its {{concept:perpendicular height}}.`,
            `The area of a triangle is $${area4}$ ${u4}² and its base is $${b4}$ ${u4}. Calculate the height.`,
            `Find the height of a triangle with area $${area4}$ ${u4}² and base $${b4}$ ${u4}.`,
            `A triangle with base $${b4}$ ${u4} has area $${area4}$ ${u4}². Determine the {{concept:perpendicular height}}.`,
        ]);
        return { formulaHint: pf4, clue: ph4, answer: String(h4), answerDisplay: `${h4} ${u4}`, worked: `$h = 2 \\times ${area4} \\div ${b4} = ${2 * area4} \\div ${b4} = ${h4}$ ${u4}`,
            diagram: { type: 'triangle-area', unit: u4, base: b4, height: h4, area: area4, missing: 'height' } };
    }
    if (type === 8) {
        // rhombus or kite: the area and one diagonal give the other (Medium asks for the area)
        const shape = rc(rng, ['rhombus', 'kite']);
        const d1 = ri(rng, 6, 24), d2 = ri(rng, 6, 20), area = (d1 * d2) / 2;
        if (!Number.isInteger(area)) return RETRY;
        const u = _geoUnit(Math.max(d1, d2));
        const pf = { group: 'area-perimeter', text: ' Use $A = \\frac{1}{2} d_1 d_2$.' };
        const ph = rc(rng, [
            `A ${shape} has an area of $${area}$ ${u}². One diagonal is $${d1}$ ${u} long. Find the length of the other diagonal.`,
            `The area of a ${shape} is $${area}$ ${u}² and one of its diagonals is $${d1}$ ${u}. How long is the other diagonal?`,
            `One diagonal of a ${shape} measures $${d1}$ ${u}, and the ${shape} has an area of $${area}$ ${u}². Calculate the other diagonal.`,
        ]);
        return { formulaHint: pf, clue: ph, answer: String(d2), answerDisplay: `${d2} ${u}`,
            worked: `$${area} = \\frac{1}{2} \\times ${d1} \\times d$, so $d = 2 \\times ${area} \\div ${d1} = ${d2}$ ${u}`,
            diagram: { type: shape, unit: u, d1, d2, area, missing: 'd2' } };
    }
    if (type === 9) {
        // sector of a circle: area = (θ/360)·πr², arc length = (θ/360)·2πr
        const theta = rc(rng, [30, 45, 60, 90, 120, 180, 270]);
        const r = ri(rng, 3, 14);
        const u = _geoUnit(r);
        const wantArc = rng() < 0.5;   // always draw, so seeds stay stable for Geometry
        if (wantArc && !opts.areaOnly) {
            const ans = fixedHU((theta / 360) * 2 * 3.14 * r, 2);
            const ph = rc(rng, [
                `A sector has radius $${r}$ ${u} and a centre angle of $${theta}$°. Find its {{concept:arc length}}. Use $\\pi \\approx 3.14$.`,
                `Find the {{concept:arc length}} of a sector with radius $${r}$ ${u} and angle $${theta}$°. Use $\\pi \\approx 3.14$.`,
            ]);
            return { clue: `${ph} Give your answer to 2 decimal places.`, answer: String(ans), answerDisplay: `${ans} ${u}`, worked: `$\\ell = \\frac{${theta}}{360} \\times 2\\pi r \\approx \\frac{${theta}}{360} \\times 2 \\times 3.14 \\times ${r} = ${ans}$ ${u}`, diagram: { type: 'sector', unit: u, r, theta, missing: 'arc' } };
        }
        const ans = fixedHU((theta / 360) * 3.14 * r * r, 2);
        const ph = rc(rng, [
            `A sector has radius $${r}$ ${u} and a centre angle of $${theta}$°. Find its {{concept:area}}. Use $\\pi \\approx 3.14$.`,
            `Find the {{concept:area}} of a sector with radius $${r}$ ${u} and angle $${theta}$°. Use $\\pi \\approx 3.14$.`,
        ]);
        return { clue: `${ph} Give your answer to 2 decimal places.`, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{${theta}}{360} \\times \\pi r^2 \\approx \\frac{${theta}}{360} \\times 3.14 \\times ${r}^2 = ${ans}$ ${u}²`, diagram: { type: 'sector', unit: u, r, theta, missing: 'area' } };
    }
    // type 7: composite shape — rectangle + triangle or two rectangles
    const compForm = ri(rng, 0, 1);
    if (compForm === 0) {
        // L-shape: two rectangles
        const w1 = ri(rng, 3, 8), h1 = ri(rng, 4, 10);
        const w2 = ri(rng, 2, w1 - 1), h2 = ri(rng, 2, 6);
        const area = w1 * h1 + w2 * h2;
        const u = _geoUnit(Math.max(w1, h1));
        const ph = rc(rng, [
            `An L-shaped figure is formed by a $${w1}$ ${u} × $${h1}$ ${u} rectangle and a $${w2}$ ${u} × $${h2}$ ${u} rectangle. Find the total area.`,
            `Find the {{concept:area}} of an L-shape made from rectangles measuring $${w1}$ ${u} × $${h1}$ ${u} and $${w2}$ ${u} × $${h2}$ ${u}.`,
            `Calculate the total {{concept:area}} of a composite shape: rectangle $${w1}$ × $${h1}$ ${u} joined with rectangle $${w2}$ × $${h2}$ ${u}.`,
        ]);
        return { clue: ph, answer: String(area), answerDisplay: `${area} ${u}²`, worked: `$A = ${w1} \\times ${h1} + ${w2} \\times ${h2} = ${w1 * h1} + ${w2 * h2} = ${area}$ ${u}²`,
            diagram: { ...describedL({ W: w1, H: h1 + h2, p: w1 - w2, q: h2 }, u, { show: [0, 1, 3, 4] }), splits: [[[0, h1], [w2, h1]]] } };
    }
    // rectangle + right triangle on top
    const rW = ri(rng, 4, 10), rH = ri(rng, 3, 8);
    const tH = ri(rng, 2, 6);
    const area = rW * rH + (rW * tH) / 2;
    if (!Number.isInteger(area)) return RETRY;
    const u = _geoUnit(Math.max(rW, rH));
    const ph = rc(rng, [
        `A shape is made of a $${rW}$ ${u} × $${rH}$ ${u} rectangle with a triangle (base $${rW}$ ${u}, height $${tH}$ ${u}) on top. Find the total area.`,
        `Find the {{concept:area}} of a composite figure: a $${rW}$ ${u} × $${rH}$ ${u} rectangle plus a triangle with base $${rW}$ ${u} and height $${tH}$ ${u}.`,
        `Calculate the total {{concept:area}} of a $${rW}$ ${u} × $${rH}$ ${u} rectangle joined to a triangle with base $${rW}$ ${u} and height $${tH}$ ${u}.`,
    ]);
    return { clue: ph, answer: String(area), answerDisplay: `${area} ${u}²`, worked: `$A = ${rW} \\times ${rH} + \\frac{1}{2} \\times ${rW} \\times ${tH} = ${rW * rH} + ${(rW * tH) / 2} = ${area}$ ${u}²`,
        diagram: described(gable({ W: rW, H: rH, t: tH }, u, { show: [0, 1], height: `${tH} ${u}` })) };
}

// ---- Geometry Stage 5 operations ----------------------------
function _genGeometryS5Op(rng, diff, op) {
    if (op === 'surface-area') {
        if (diff === 'Hard') {
            // Hard works backwards: the total surface area is given and a height is missing
            // (right prism, exact; or cylinder, to 1 d.p.). Core, MA5-ARE-C-01.
            if (rng() < 0.5) {
                const l = ri(rng, 2, 10), w = ri(rng, 2, 10), h = ri(rng, 2, 12);
                const S = 2 * (l * w + l * h + w * h);
                const ph = rc(rng, [
                    `A rectangular prism has length $${l}$ cm and width $${w}$ cm. Its total surface area is $${S}$ cm². Find its height.`,
                    `A closed rectangular box measures $${l}$ cm by $${w}$ cm by an unknown height. Its total surface area is $${S}$ cm². Calculate the height of the box.`,
                    `The total surface area of a rectangular prism with length $${l}$ cm and width $${w}$ cm is $${S}$ cm². Determine the prism's height.`,
                    `A cuboid has a base measuring $${l}$ cm by $${w}$ cm and a total surface area of $${S}$ cm². What is its height?`,
                    `A rectangular prism with a total surface area of $${S}$ cm² has length $${l}$ cm and width $${w}$ cm. Work out its height.`,
                `A rectangular prism has a total surface area of $${S}$ cm². Its length is $${l}$ cm and its width is $${w}$ cm. Find the height.`,
                `A box has length $${l}$ cm, width $${w}$ cm and a total surface area of $${S}$ cm². Determine its height.`,
                `Given a total surface area of $${S}$ cm², a rectangular prism with a $${l}$ cm by $${w}$ cm base has what height?`,
                `The total surface area of a cuboid is $${S}$ cm². If the base is $${l}$ cm by $${w}$ cm, what is the height of the cuboid?`,
                ]);
                return { clue: ph, answer: String(h), answerDisplay: `${h} cm`,
                    worked: `$2(${l} \\times ${w}) + 2h(${l} + ${w}) = ${S}$, so $2h(${l + w}) = ${S - 2 * l * w}$ and $h = ${h}$ cm`,
                    diagram: { type: 'solid', kind: 'prism', dims: { l, w, h }, find: 'h', given: `SA = ${S} cm²` } };
            }
            const r = ri(rng, 2, 8), hc = ri(rng, 3, 12);
            const S1 = round(2 * Math.PI * r * r + 2 * Math.PI * r * hc, 1);
            const hAns = fixedHU((S1 / (2 * Math.PI * r) - r), 1);
            const ph = rc(rng, [
                `A cylinder has radius $${r}$ cm and total surface area $${fixedHU(S1, 1)}$ cm². Find its height, correct to 1 decimal place.`,
                `The total surface area of a cylinder with radius $${r}$ cm is $${fixedHU(S1, 1)}$ cm². Calculate its height, giving your answer to 1 decimal place.`,
                `A cylindrical tin has radius $${r}$ cm. Its total surface area is $${fixedHU(S1, 1)}$ cm². Find the height of the tin, to 1 decimal place.`,
                `Find the height of a cylinder with radius $${r}$ cm whose total surface area is $${fixedHU(S1, 1)}$ cm². Round your answer to 1 decimal place.`,
            ]);
            return { clue: ph, answer: hAns, answerDisplay: `${hAns} cm`,
                worked: `$h = \\dfrac{SA}{2\\pi r} - r = \\dfrac{${fixedHU(S1, 1)}}{2\\pi(${r})} - ${r} \\approx ${hAns}$ cm`,
                diagram: { type: 'solid', kind: 'cylinder', dims: { r, h: hc }, find: 'h', given: `SA = ${fixedHU(S1, 1)} cm²` } };
        }
        const type = ri(rng, 0, 1);   // 0 = rectangular prism, 1 = cylinder (all bands)
        if (type === 0) {
            // Rectangular prism
            const [lHi, wHi, hHi] = diff === 'Easy' ? [6, 5, 5] : diff === 'Medium' ? [10, 8, 8] : [15, 12, 10];
            const l = ri(rng, 2, lHi), w = ri(rng, 2, wHi), h = ri(rng, 2, hHi);
            const u = _geoUnit(Math.max(l, w, h));
            const sa = 2 * (l * w + l * h + w * h);
            const saWorked = `$SA = 2(${l} \\times ${w} + ${l} \\times ${h} + ${w} \\times ${h}) = 2(${l*w} + ${l*h} + ${w*h}) = ${sa}$ ${u}²`;
            // ~35% chance: an applied "how much material to cover it" problem.
            if (rng() < 0.35) {
                // Real boxes aren't millimetres wide: applied problems are always in centimetres.
                const uc = 'cm';
                const ctx = rc(rng, [
                    `A gift box measures $${l}$ ${uc} by $${w}$ ${uc} by $${h}$ ${uc}. How much wrapping paper (in ${uc}²) is needed to cover it exactly, ignoring overlap?`,
                    `A closed box is made from sheet cardboard with dimensions $${l}$ ${uc} × $${w}$ ${uc} × $${h}$ ${uc}. What area of cardboard (${uc}²) is required?`,
                    `${pickName(rng)} is covering a $${l}$ ${uc} by $${w}$ ${uc} by $${h}$ ${uc} jewellery box in felt. What area of felt (in ${uc}²) is needed to cover every face?`,
                ]);
                return { clue: ctx, answer: String(sa), answerDisplay: `${sa} ${uc}²`, worked: saWorked.replace(new RegExp(` ${u}²$`), ` ${uc}²`), diagram: { type: 'solid', kind: 'prism', dims: { l, w, h }, unit: uc, find: 'SA' } };
            }
            const ph = rc(rng, [
                `Find the {{concept:surface area}} of a rectangular prism: length $${l}$ ${u}, width $${w}$ ${u}, height $${h}$ ${u}.`,
                `Calculate the {{concept:total surface area}} of a rectangular box with dimensions $${l}$ ${u} × $${w}$ ${u} × $${h}$ ${u}.`,
                `A rectangular prism has dimensions $${l}$ ${u} by $${w}$ ${u} by $${h}$ ${u}. Find its surface area.`,
            ]);
            return { clue: ph, answer: String(sa), answerDisplay: `${sa} ${u}²`, worked: `$SA = 2(${l} \\times ${w} + ${l} \\times ${h} + ${w} \\times ${h}) = 2(${l*w} + ${l*h} + ${w*h}) = ${sa}$ ${u}²`, diagram: { type: 'solid', kind: 'prism', dims: { l, w, h }, unit: u, find: 'SA' } };
        }
        if (diff === 'Easy') {
            // Easy cylinder: curved surface area only, π ≈ 3.14, exact to 2 d.p. (no SA = ? box:
            // the solid diagram's SA label would show the total-area formula).
            const r = ri(rng, 1, 5), h = ri(rng, 2, 8);
            const csa = round(2 * 3.14 * r * h, 2);
            const ph = rc(rng, [
                `Find the {{concept:curved surface area}} of a cylinder with radius $${r}$ cm and height $${h}$ cm. Use $\\pi \\approx 3.14$.`,
                `Calculate the {{concept:curved surface area}} of a cylinder with radius $${r}$ cm and height $${h}$ cm. Use $\\pi \\approx 3.14$.`,
                `A cylinder has radius $${r}$ cm and height $${h}$ cm. Find its {{concept:curved surface area}}. Use $\\pi \\approx 3.14$.`,
                `Determine the {{concept:curved surface area}} of a cylinder with radius $${r}$ cm and height $${h}$ cm. Use $\\pi \\approx 3.14$.`,
            ]);
            return {
                clue: ph, answer: String(csa), answerDisplay: `${csa} cm²`,
                worked: `$CSA = 2\\pi rh \\approx 2 \\times 3.14 \\times ${r} \\times ${h} = ${csa}$ cm²`,
                diagram: { type: 'solid', kind: 'cylinder', dims: { r, h }, find: undefined },
            };
        }
        if (diff === 'Medium') {
            // Medium cylinder: total surface area, answer to 1 d.p. (calculator π).
            const r = ri(rng, 2, 8), h = ri(rng, 3, 12);
            const sa = fixedHU(2 * Math.PI * r * r + 2 * Math.PI * r * h, 1);
            const ph = rc(rng, [
                `Find the {{concept:total surface area}} of a cylinder with radius $${r}$ cm and height $${h}$ cm. Give your answer to 1 decimal place.`,
                `Calculate the {{concept:total surface area}} of a cylinder with radius $${r}$ cm and height $${h}$ cm. Give your answer to 1 decimal place.`,
                `A cylinder has radius $${r}$ cm and height $${h}$ cm. Determine its {{concept:total surface area}}, correct to 1 decimal place.`,
                `Find the total surface area of a closed cylinder with radius $${r}$ cm and height $${h}$ cm. Round your answer to 1 decimal place.`,
            ]);
            return {
                clue: ph, answer: String(sa), answerDisplay: `${sa} cm²`,
                worked: `$SA = 2\\pi r^2 + 2\\pi rh = 2\\pi(${r})^2 + 2\\pi(${r})(${h}) \\approx ${sa}$ cm²`,
                diagram: { type: 'solid', kind: 'cylinder', dims: { r, h }, find: 'SA' },
            };
        }
    }

    if (op === 'composite-volume') {
        // Two rectangular prisms joined. Three different kinds of question:
        //   Easy   — one direct step: add the two given volumes (small whole numbers, no context).
        //   Medium — the standard skill: combined volume in context, or the same volume then a cost.
        //   Hard   — reverse: total volume and prism A given, find prism B's missing height.
        if (diff === 'Easy') {
            const l1 = ri(rng, 2, 5), w1 = ri(rng, 2, 4), h1 = ri(rng, 1, 3);
            const l2 = ri(rng, 1, 4), w2 = ri(rng, 1, 3), h2 = ri(rng, 1, 3);
            const va = l1 * w1 * h1, vb = l2 * w2 * h2, v = va + vb;
            const ph = rc(rng, [
                `Two rectangular blocks are joined together. Block A measures $${l1}$ m by $${w1}$ m by $${h1}$ m, and Block B measures $${l2}$ m by $${w2}$ m by $${h2}$ m. Find the total volume.`,
                `A solid is made of two rectangular prisms: $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Calculate its total volume.`,
                `Find the total volume of a solid built from two rectangular prisms with dimensions $${l1}\\times${w1}\\times${h1}$ m and $${l2}\\times${w2}\\times${h2}$ m.`,
                `A composite solid has two rectangular prisms, $${l1}$ m by $${w1}$ m by $${h1}$ m and $${l2}$ m by $${w2}$ m by $${h2}$ m. What is its combined volume?`,
                `Two prisms are stacked to form one solid: the first is $${l1}$ m × $${w1}$ m × $${h1}$ m and the second is $${l2}$ m × $${w2}$ m × $${h2}$ m. What is the total volume?`,
                `Two rectangular boxes are placed together. One box is $${l1}$ m × $${w1}$ m × $${h1}$ m and the other is $${l2}$ m × $${w2}$ m × $${h2}$ m. Work out the total volume of both boxes.`,
                `A composite solid is formed from a $${l1}\\times${w1}\\times${h1}$ m prism and a $${l2}\\times${w2}\\times${h2}$ m prism. Determine its total volume in cubic metres.`,
            `Find the total volume of two rectangular prisms: $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m.`,
            `Add the volumes of two joined rectangular blocks, $${l1}$ m by $${w1}$ m by $${h1}$ m and $${l2}$ m by $${w2}$ m by $${h2}$ m. What is the total?`,
            `A shape is made from two blocks: one is $${l1}$ m by $${w1}$ m by $${h1}$ m, the other is $${l2}$ m by $${w2}$ m by $${h2}$ m. Find the volume of the whole shape.`,
            `Two cuboids, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m, are joined together. How much space do they take up altogether?`,
            `Find the combined volume of a $${l1}$ m by $${w1}$ m by $${h1}$ m cuboid and a $${l2}$ m by $${w2}$ m by $${h2}$ m cuboid.`,
            `A pile of two boxes has dimensions $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Calculate the total volume.`,
            `Work out the volume of a solid made from a $${l1}$ m by $${w1}$ m by $${h1}$ m block and a $${l2}$ m by $${w2}$ m by $${h2}$ m block.`,
            `Two rectangular prisms have sizes $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Find their total volume.`,
            `Find the volume of a composite solid formed from prisms measuring $${l1}$ m by $${w1}$ m by $${h1}$ m and $${l2}$ m by $${w2}$ m by $${h2}$ m.`,
            `A rectangular prism of $${l1}$ m × $${w1}$ m × $${h1}$ m is joined to one of $${l2}$ m × $${w2}$ m × $${h2}$ m. What is the total volume in cubic metres?`,
            `Two blocks sit together: $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Find the sum of their volumes.`,
            `The solid is made from two rectangular prisms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Find its volume.`,
            `Two prisms join to make a solid. The first measures $${l1}\\times${w1}\\times${h1}$ m and the second $${l2}\\times${w2}\\times${h2}$ m. State the total volume.`,
            `Calculate the volume of a shape built from a $${l1}$ m × $${w1}$ m × $${h1}$ m prism and a $${l2}$ m × $${w2}$ m × $${h2}$ m prism.`,
            `Find the total volume of a solid made of two cuboids with sides $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m.`,
            `Two rectangular storage boxes, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m, are placed together. What is their total volume?`,
            `What is the total volume of a solid made from two prisms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m?`,
            ]);
            return { clue: ph, answer: String(v), answerDisplay: `${v} m³`,
                worked: `$V = ${l1} \\times ${w1} \\times ${h1} + ${l2} \\times ${w2} \\times ${h2} = ${va} + ${vb} = ${v}$ m³`,
                diagram: { type: 'composite-prism', unit: 'm', a: { l: l1, w: w1, h: h1 }, b: { l: l2, w: w2, h: h2 } } };
        }
        if (diff === 'Hard') {
            // Reverse: the total volume is known, so one prism's height is the unknown.
            const l1 = ri(rng, 3, 9), w1 = ri(rng, 2, 7), h1 = ri(rng, 2, 6);
            const l2 = ri(rng, 2, 8), w2 = ri(rng, 2, 6), h2 = ri(rng, 2, 9);
            const va = l1 * w1 * h1, total = va + l2 * w2 * h2, rest = total - va;
            const ph = rc(rng, [
                `A solid is made of two rectangular prisms. Prism A measures $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B has a base of $${l2}$ m × $${w2}$ m. The total volume of the solid is $${total}$ m³. Find the height of Prism B.`,
                `A solid made from two rectangular prisms has a total volume of $${total}$ m³. Prism A is $${l1}$ m long, $${w1}$ m wide and $${h1}$ m high, and Prism B has a base measuring $${l2}$ m by $${w2}$ m. Find the height of Prism B.`,
                `The combined volume of two joined prisms is $${total}$ m³. Prism A has dimensions $${l1}$ m by $${w1}$ m by $${h1}$ m. Prism B has length $${l2}$ m and width $${w2}$ m. Calculate the height of Prism B.`,
                `Two rectangular prisms form a solid of volume $${total}$ m³. The first prism is $${l1}\\times${w1}\\times${h1}$ m and the second has a $${l2}\\times${w2}$ m base. Determine the unknown height of the second prism.`,
                `A cement block is made from two prisms. Prism A measures $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B has a base of $${l2}$ m × $${w2}$ m. The total volume of the solid is $${total}$ m³. Find the height of Prism B.`,
                `Two joined prisms have a total volume of $${total}$ m³. Prism A is $${l1}$ m long, $${w1}$ m wide and $${h1}$ m high, and Prism B has a base measuring $${l2}$ m by $${w2}$ m. Find the height of Prism B.`,
            `A solid is made from two prisms. Prism A is $${l1}$ m by $${w1}$ m by $${h1}$ m, and Prism B has a base of $${l2}$ m by $${w2}$ m. The total volume is $${total}$ m³. What is the height of Prism B?`,
            `Two prisms form one solid with a total volume of $${total}$ m³. Prism A measures $${l1}$ m × $${w1}$ m × $${h1}$ m and Prism B has a $${l2}$ m × $${w2}$ m base. Find Prism B's height.`,
            `The volume of a solid made from two joined prisms is $${total}$ m³. Prism A is $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B's base is $${l2}$ m by $${w2}$ m. Work out the height of Prism B.`,
            `A solid built from Prism A ($${l1}$ m × $${w1}$ m × $${h1}$ m) and Prism B (base $${l2}$ m × $${w2}$ m) has volume $${total}$ m³. Find the height of Prism B.`,
            `Prism A has dimensions $${l1}$ m by $${w1}$ m by $${h1}$ m. Prism B has a base of $${l2}$ m by $${w2}$ m. Together they make a solid of volume $${total}$ m³. Calculate the height of Prism B.`,
            `A concrete slab is made from two prisms. The total volume is $${total}$ m³. One prism is $${l1}$ m × $${w1}$ m × $${h1}$ m, and the other has a base of $${l2}$ m × $${w2}$ m. Find its height.`,
            `When Prism A ($${l1}$ m × $${w1}$ m × $${h1}$ m) and Prism B (base $${l2}$ m × $${w2}$ m) are joined, the solid's volume is $${total}$ m³. How tall is Prism B?`,
            `A composite solid has volume $${total}$ m³. Its parts are Prism A, $${l1}$ m × $${w1}$ m × $${h1}$ m, and Prism B, with a $${l2}$ m × $${w2}$ m base. Find the height of Prism B.`,
            `Prism A is $${l1}$ m long, $${w1}$ m wide and $${h1}$ m high. Prism B has length $${l2}$ m and width $${w2}$ m. The combined volume is $${total}$ m³. What is the height of Prism B?`,
            `A tank is built from two prisms with a combined volume of $${total}$ m³. Prism A is $${l1}$ m × $${w1}$ m × $${h1}$ m and Prism B has a $${l2}$ m × $${w2}$ m base. Determine the height of Prism B.`,
            `Two rectangular prisms are placed together to give a volume of $${total}$ m³. Prism A has sides $${l1}$ m, $${w1}$ m and $${h1}$ m. Prism B has a base of $${l2}$ m by $${w2}$ m. Find Prism B's height.`,
            `A solid is two prisms with total volume $${total}$ m³. Prism A measures $${l1}$ m by $${w1}$ m by $${h1}$ m. Prism B is $${l2}$ m by $${w2}$ m at the base. How high is Prism B?`,
            `A block is made from Prism A, $${l1}$ m × $${w1}$ m × $${h1}$ m, stacked with Prism B, which has a $${l2}$ m × $${w2}$ m base. The volume of the block is $${total}$ m³. Find the height of Prism B.`,
            `Prism B's base is $${l2}$ m by $${w2}$ m. Adding Prism A, $${l1}$ m × $${w1}$ m × $${h1}$ m, gives a total volume of $${total}$ m³. Find Prism B's height.`,
            `Two joined solids have a total volume of $${total}$ m³. The first is $${l1}$ m × $${w1}$ m × $${h1}$ m and the second has a base of $${l2}$ m × $${w2}$ m. Calculate the second solid's height.`,
            `A composite prism has a total volume of $${total}$ m³. Part A is $${l1}$ m by $${w1}$ m by $${h1}$ m and Part B has a base of $${l2}$ m by $${w2}$ m. What is the height of Part B?`,
                `Two prisms are joined to make one solid. Overall, the volume of two joined prisms is $${total}$ m³. Prism A has dimensions $${l1}$ m by $${w1}$ m by $${h1}$ m. Prism B has length $${l2}$ m and width $${w2}$ m. Find the height of Prism B.`,
            ]);
            return { clue: ph, answer: String(h2), answerDisplay: `${h2} m`,
                worked: `Prism B volume $= ${total} - ${va} = ${rest}$ m³, so $h = \\frac{${rest}}{${l2} \\times ${w2}} = ${h2}$ m`,
                diagram: null };
        }
        // Medium: the standard skill, moderate numbers.
        const l1 = ri(rng, 3, 10), w1 = ri(rng, 2, 8), h1 = ri(rng, 2, 6);
        const l2 = ri(rng, 2, l1), w2 = ri(rng, 2, w1), h2 = ri(rng, 2, Math.max(2, h1 - 1));
        const v = l1 * w1 * h1 + l2 * w2 * h2;
        const vWorked = `$V = ${l1} \\times ${w1} \\times ${h1} + ${l2} \\times ${w2} \\times ${h2} = ${l1*w1*h1} + ${l2*w2*h2} = ${v}$ m³`;
        const cvDiagram = { type: 'composite-prism', a: { l: l1, w: w1, h: h1 }, b: { l: l2, w: w2, h: h2 } };
        // ~35% chance: a two-step "volume then cost" applied problem.
        if (rng() < 0.35) {
            const cost = rc(rng, [40, 50, 60, 75, 80, 100]);
            const total = v * cost;
            const ph2 = rc(rng, [
                `A garden bed is built from two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Soil costs $\\$${cost}$ per cubic metre. Find the total cost to fill it.`,
                `Concrete costs $\\$${cost}$ per cubic metre. Two rectangular blocks measure $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Calculate the total cost of pouring both blocks.`,
                `Concrete is $\\$${cost}$ per cubic metre. A slab has two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What is the total cost of the concrete?`,
                `Paving material costs $\\$${cost}$ for each cubic metre. Two blocks measure $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Find the cost of filling both blocks.`,
                `A builder pays $\\$${cost}$ per cubic metre of fill. The fill needed is for two prisms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Calculate the total cost.`,
                `Sand is sold at $\\$${cost}$ per cubic metre. Two rectangular heaps have dimensions $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What does the sand cost altogether?`,
            ]);
            return { clue: ph2, answer: String(total), answerDisplay: `$${money(total)}`,
                worked: `${vWorked.replace('$ m³', '$ m³,')} cost $= ${v} \\times ${cost} = \\$${money(total)}$`,
                diagram: cvDiagram };
        }
        // ~40% chance: an applied real-world volume context.
        if (rng() < 0.4) {
            const ph3 = rc(rng, [
                `A concrete step is formed from two rectangular blocks, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Find the volume of concrete needed.`,
                `A raised garden bed has two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. How many cubic metres of soil are needed to fill it?`,
                `A loading dock is made of two rectangular blocks, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What volume of fill, in cubic metres, is needed to build it?`,
                `A retaining wall is built from two rectangular blocks, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. How much concrete, in cubic metres, is needed?`,
                `A feature wall is made from two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What volume of material is required?`,
                `A sandpit is made of two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. How much sand, in cubic metres, fills it?`,
                `A stage is built from two rectangular platforms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What is the total volume of timber used?`,
                `A water tank has two rectangular compartments, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. How much water, in cubic metres, can it hold altogether?`,
            ]);
            return { clue: ph3, answer: String(v), answerDisplay: `${v} m³`, worked: vWorked, diagram: cvDiagram };
        }
        const ph = rc(rng, [
            `A composite solid consists of two rectangular prisms. Prism A: $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B: $${l2}$ m × $${w2}$ m × $${h2}$ m. Find the total volume.`,
            `Find the combined volume of two rectangular prisms: Prism 1 has dimensions $${l1}\\times${w1}\\times${h1}$ m and Prism 2 has dimensions $${l2}\\times${w2}\\times${h2}$ m.`,
            `Two rectangular prisms are joined. Prism X measures $${l1}$ m by $${w1}$ m by $${h1}$ m, and Prism Y measures $${l2}$ m by $${w2}$ m by $${h2}$ m. Determine the total volume of the two prisms together.`,
                `Find the volume of a solid made from two rectangular prisms: $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m.`,
                `Two cuboids are joined. One is $${l1}$ m by $${w1}$ m by $${h1}$ m and the other is $${l2}$ m by $${w2}$ m by $${h2}$ m. Calculate the total volume.`,
                `Work out the combined volume of two rectangular prisms measuring $${l1}$ m by $${w1}$ m by $${h1}$ m and $${l2}$ m by $${w2}$ m by $${h2}$ m.`,
                `A composite solid is formed by two rectangular prisms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What is its volume?`,
                `The two prisms $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m are combined into one solid. Find its total volume.`,
                `Find the total volume enclosed by two rectangular prisms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m.`,
                `Two rectangular prisms, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m, are joined. Find the total volume.`,
        ]);
        return { clue: ph, answer: String(v), answerDisplay: `${v} m³`, worked: vWorked, diagram: cvDiagram };
    }

    if (op === 'similar-triangles') {
        // Two similar triangles. Three different kinds of question:
        //   Easy   — one direct step: the scale factor is stated, so multiply a side by it.
        //   Medium — the standard skill: find the scale factor from one matching pair, then apply it.
        //   Hard   — an extra step: scale every side of the small triangle, then add for the perimeter.
        if (diff === 'Easy') {
            const k = ri(rng, 2, 4), b = ri(rng, 2, 9);
            const ph = rc(rng, [
                `A triangle is enlarged with a scale factor $${k}$ to form a similar triangle. One side of the original triangle is $${b}$ cm. Find the length of the matching side in the enlarged triangle.`,
                `Two similar triangles have a scale factor $${k}$ from the small triangle to the large triangle. A side of the small triangle is $${b}$ cm. Calculate the corresponding side of the large triangle.`,
                `The larger of two similar triangles is built with a scale factor $${k}$. If a side of the smaller triangle is $${b}$ cm, what is the length of the corresponding side of the larger triangle?`,
                `Each side of a triangle is multiplied by the scale factor $${k}$ to make a similar triangle. Find the new length of a side that was $${b}$ cm.`,
                `Triangle XYZ is enlarged with scale factor $${k}$. One side of XYZ is $${b}$ cm. Find the length of the matching side in the enlarged triangle.`,
                `An enlargement with scale factor $${k}$ maps a triangle onto a larger, similar triangle. A side of the original triangle was $${b}$ cm. Determine the new length of that side.`,
                `A similar triangle is drawn with scale factor $${k}$. If a side of the first triangle is $${b}$ cm, find the length of the matching side in the second triangle.`,
                `Enlarge a triangle using scale factor $${k}$. A side of the original is $${b}$ cm. What is the matching side after enlargement?`,
                `A triangle is scaled up with scale factor $${k}$. One of its sides is $${b}$ cm. Find the length of the same side in the enlarged triangle.`,
                `A small triangle is enlarged with scale factor $${k}$ to a big triangle. The small triangle has a side that is $${b}$ cm. What is the corresponding side in the big triangle?`,
                `A similar triangle is drawn with scale factor $${k}$ from another. If a side of the smaller triangle is $${b}$ cm, how long is the matching side on the bigger triangle?`,
                `Two similar triangles are related by scale factor $${k}$. Find the side on the larger triangle that matches a side that is $${b}$ cm on the smaller one.`,
                `A triangle is enlarged with scale factor $${k}$. A side that was $${b}$ cm becomes what length?`,
                `Using scale factor $${k}$, enlarge a side that is $${b}$ cm. What is the new length?`,
                `The big triangle is similar to the small one with scale factor $${k}$. If a small side is $${b}$ cm, find the matching big side.`,
                `A triangle is enlarged with scale factor $${k}$. Its side that is $${b}$ cm becomes how long?`,
                `Triangle PQR is enlarged with scale factor $${k}$. The side PQ is $${b}$ cm long in the original. Find the length of P'Q' in the enlarged triangle.`,
                `A small triangle is mapped onto a similar triangle with scale factor $${k}$. A side of the small one is $${b}$ cm. Find the corresponding side of the large one.`,
                `Each length in a triangle is multiplied by scale factor $${k}$ to give a similar triangle. What is the new length of a side that was $${b}$ cm?`,
                `A triangle has a side that is $${b}$ cm and is enlarged by scale factor $${k}$. Find the new side.`,
                `Two similar triangles have scale factor $${k}$. One side in the smaller triangle is $${b}$ cm. What is the corresponding side in the larger triangle?`,
                `An enlargement with scale factor $${k}$ is applied to a triangle with a side that is $${b}$ cm. Find the length of the enlarged side.`,
                `Two similar triangles have scale factor $${k}$ between them. If the smaller triangle has a side that is $${b}$ cm, find the matching side of the larger triangle.`,
                `A triangle is drawn to scale factor $${k}$ to give a similar triangle. A side that is $${b}$ cm on the first triangle corresponds to what side on the second?`,
            ]);
            return { clue: ph, answer: String(b * k), answerDisplay: `${b * k} cm`,
                worked: `$${b} \\times ${k} = ${b * k}$ cm`,
                diagram: { type: 'similar', small: [`${b} cm`, '', ''], big: ['? cm', '', ''] } };
        }
        if (diff === 'Hard') {
            // Perimeter of the larger triangle from the small triangle's three sides and one matching pair.
            const scale = ri(rng, 2, 5);
            let a, b, c;
            do { a = ri(rng, 3, 9); b = ri(rng, 3, 9); c = ri(rng, 3, 9); } while (a + b <= c || a + c <= b || b + c <= a);
            const per = (a + b + c) * scale;
            const ph = rc(rng, [
                `Triangle ABC has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle DEF has a side of $${a * scale}$ cm, which corresponds to the $${a}$ cm side of ABC. Find the {{concept:perimeter}} of triangle DEF.`,
                `A small triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar, larger triangle has a side of $${a * scale}$ cm matching the $${a}$ cm side. Calculate the perimeter of the larger triangle.`,
                `The sides of a triangle are $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle has a side of $${a * scale}$ cm that matches the $${a}$ cm side. Find the {{concept:perimeter}} of the similar triangle.`,
                `Two similar triangles: the smaller has sides $${a}$ cm, $${b}$ cm and $${c}$ cm, and the matching side of the larger one is $${a * scale}$ cm long. Determine the perimeter of the larger triangle.`,
                `The sides of triangle PQR are $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle has a corresponding side of $${a * scale}$ cm, matching the $${a}$ cm side of PQR. What is the perimeter of the similar triangle?`,
                `A triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm is enlarged to a similar triangle. A side of $${a * scale}$ cm is the enlarged version of the $${a}$ cm side. Find the perimeter of the enlarged triangle.`,
                `Triangle ABC has sides of $${a}$ cm, $${b}$ cm and $${c}$ cm. Triangle DEF is similar to ABC, and its side of $${a * scale}$ cm matches the $${a}$ cm side of ABC. Calculate the perimeter of DEF.`,
                `A triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Its enlargement, which is similar, has a side of $${a * scale}$ cm in place of the $${a}$ cm side. What is the perimeter of the enlargement?`,
                `Triangle XYZ has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Triangle UVW is similar to it, and the side UV, of $${a * scale}$ cm, matches XY. Work out the perimeter of triangle UVW.`,
                `The perimeter of a triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm is found after enlarging it so that its first side becomes $${a * scale}$ cm. Find the new perimeter.`,
                `A triangle has side lengths $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle has a matching side of $${a * scale}$ cm. Calculate the perimeter of the similar triangle.`,
                `Sides of $${a}$ cm, $${b}$ cm and $${c}$ cm form a triangle. A similar triangle has a side of $${a * scale}$ cm matching the first of these sides. Find its perimeter.`,
                `Enlarge a triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm so that its first side becomes $${a * scale}$ cm. What is the perimeter after the enlargement?`,
                `A similar triangle is made from one with sides $${a}$ cm, $${b}$ cm and $${c}$ cm, its first side becoming $${a * scale}$ cm. Calculate the perimeter of the new triangle.`,
                `Triangle LMN has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Triangle RST is similar, and RS, which matches LM, is $${a * scale}$ cm. Find the perimeter of RST.`,
                `The sides of a triangle are $${a}$ cm, $${b}$ cm and $${c}$ cm. The matching side in a similar triangle is $${a * scale}$ cm. Find the perimeter of the similar triangle, which is the sum of its three sides.`,
                `A triangle measures $${a}$ cm, $${b}$ cm and $${c}$ cm around its sides. In a similar triangle, its first side becomes $${a * scale}$ cm. Find the perimeter of the similar triangle.`,
                `Triangle ABC has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Triangle DEF is similar to it, with DE of $${a * scale}$ cm matching AB. Find the perimeter of DEF.`,
                `A triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm, and a similar triangle has a side of $${a * scale}$ cm matching the first side. What is the perimeter of the similar triangle?`,
                `A triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm is scaled by a factor of $${scale}$, so its first side becomes $${a * scale}$ cm. Find the perimeter of the scaled triangle.`,
                `Scale a triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm by a factor of $${scale}$, so its first side becomes $${a * scale}$ cm. What is the perimeter of the enlarged triangle?`,
                `Two similar triangles have a scale factor of $${scale}$. The smaller has sides $${a}$ cm, $${b}$ cm and $${c}$ cm, and its first side is matched by $${a * scale}$ cm on the larger. Find the perimeter of the larger triangle.`,
                `A triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm is enlarged by a scale factor of $${scale}$, so its first side becomes $${a * scale}$ cm. Determine its new perimeter.`,
                `Triangle ABC has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Triangle PQR is similar, with a side of $${a * scale}$ cm matching AB. Find the perimeter of PQR.`,
            ]);
            return { clue: ph, answer: String(per), answerDisplay: `${per} cm`,
                worked: `Scale factor $= \\frac{${a * scale}}{${a}} = ${scale}$. Perimeter $= ${scale} \\times (${a} + ${b} + ${c}) = ${per}$ cm`,
                diagram: null };
        }
        // Medium: find the scale factor from one matching pair, then apply it.
        const scale = ri(rng, 2, 4);
        const a = ri(rng, 3, 9);
        let b = ri(rng, 3, 9);
        // The asked side must differ from the given side, and its answer must not be a clue number.
        for (let t = 0; t < 12 && (b === a || [a, a * scale].includes(b * scale)); t++) b = ri(rng, 3, 9);
        if (b === a || [a, a * scale, b].includes(b * scale)) return null;
        const u = 'cm';
        const ph = rc(rng, [
            `Two similar triangles have corresponding sides. If one triangle has a side of $${a}$ ${u} and the {{concept:corresponding}} side of the larger triangle is $${a * scale}$ ${u}, find the side corresponding to $${b}$ ${u}.`,
            `A triangle with a side of $${a}$ ${u} is similar to a larger triangle with a corresponding side of $${a * scale}$ ${u}. Find the length of the side that corresponds to $${b}$ ${u}.`,
            `A small triangle has a side of $${a}$ ${u}. The matching side in a similar, larger triangle is $${a * scale}$ ${u}. Find the length of the larger triangle's side that matches the $${b}$ ${u} side of the small triangle.`,
            `Triangle ABC is similar to a larger triangle DEF. If $AB = ${a}$ ${u} and $DE = ${a * scale}$ ${u}, find the length of the side in DEF that corresponds to the $${b}$ ${u} side of ABC.`,
            `Two similar triangles have matching sides of $${a}$ ${u} and $${a * scale}$ ${u}. Calculate the side in the larger triangle that matches the $${b}$ ${u} side in the smaller triangle.`,
            `Two triangles are similar. The sides $${a}$ ${u} and $${a * scale}$ ${u} correspond. Find the length that corresponds to the $${b}$ ${u} side.`,
            `A $${a}$ ${u} side in one triangle matches a $${a * scale}$ ${u} side in a similar triangle. Find the matching side for the $${b}$ ${u} side.`,
            `In two similar triangles, one side measures $${a}$ ${u} and its matching side measures $${a * scale}$ ${u}. What is the length, in ${u}, of the side matching the $${b}$ ${u} side?`,
                `A side of $${a}$ ${u} in a small triangle matches a side of $${a * scale}$ ${u} in an enlarged, similar triangle. What length in the enlarged triangle matches a $${b}$ ${u} side in the small triangle?`,
                `Using the scale factor from $${a}$ ${u} to $${a * scale}$ ${u}, find the length that corresponds to the $${b}$ ${u} side.`,
                `The scale factor between two similar triangles is found from sides $${a}$ ${u} and $${a * scale}$ ${u}. Use it to find the side matching $${b}$ ${u}.`,
                `Corresponding sides of two similar triangles are $${a}$ ${u} and $${a * scale}$ ${u}. How long is the side in the second triangle corresponding to $${b}$ ${u}?`,
                `A pair of matching sides in similar triangles measure $${a}$ ${u} and $${a * scale}$ ${u}. Find the match for a $${b}$ ${u} side.`,
                `Two similar triangles have sides $${a}$ ${u} and $${a * scale}$ ${u} that correspond. Determine the side corresponding to $${b}$ ${u}.`,
                `In a pair of similar triangles, a $${a}$ ${u} side corresponds to a $${a * scale}$ ${u} side. Find the side that corresponds to the $${b}$ ${u} side.`,
                `Similar triangles are enlarged so that $${a}$ ${u} becomes $${a * scale}$ ${u}. What does the $${b}$ ${u} side become?`,
                `A triangle has a side of $${a}$ ${u}. Its similar enlargement has a side of $${a * scale}$ ${u}. Calculate the enlarged length of a side that is $${b}$ ${u} in the original.`,
                `Two similar triangles are such that $${a}$ ${u} matches $${a * scale}$ ${u}. Find the length in the larger triangle that matches $${b}$ ${u}.`,
                `Given that the triangles are similar and that $${a}$ ${u} corresponds to $${a * scale}$ ${u}, find the side corresponding to $${b}$ ${u}.`,
                `Find the length, in ${u}, of the enlarged side matching a $${b}$ ${u} side, when a $${a}$ ${u} side becomes $${a * scale}$ ${u}.`,
                `Scale up a $${a}$ ${u} side to $${a * scale}$ ${u}. Using the same scale, find the new length of a $${b}$ ${u} side.`,
        ]);
        return { clue: ph, answer: String(b * scale), answerDisplay: `${b * scale} ${u}`,
            worked: `Scale factor $= \\frac{${a * scale}}{${a}} = ${scale}$. Matching side $= ${b} \\times ${scale} = ${b * scale}$ ${u}`,
            diagram: { type: 'similar', small: [`${a} ${u}`, `${b} ${u}`, ''], big: [`${a * scale} ${u}`, `? ${u}`, ''] } };
    }
    return null;
}
