// generators/exam/mensuration.js — exam-style variants (see ./index.js for the contract):
// unit conversion of area and volume, reverse composite area, circumference, cylinders,
// hollowed solids and surface area (Area, Volume, Geometry, Length), modelled on the
// school's Year 9 Path assessment tasks (spec sections 7A and 7B).

import { ri, rc, mcq, fixedHU } from '../genUtils.js';
import { groupThin as grp } from '../shared/number.js';
import { described } from '../shared/compoundShapes.js';

const pi = Math.PI;
const dp1 = (x) => (Number.isInteger(x) ? String(x) : fixedHU(x, 1));
const dp2 = (x) => fixedHU(x, 2);

// ── Easy: unit conversion (Area 'area-units', Volume 'capacity') ──

// mm² → cm²: divide by 100.
function mm2ToCm2(rng, diff) {
    if (diff !== 'Easy') return null;
    const a = ri(rng, 2, 60), mm = a * 100;
    const clue = rc(rng, [
        `Convert $${grp(mm)}$ mm² to cm².`,
        `How many cm² are in $${grp(mm)}$ mm²?`,
        `A label has an area of $${grp(mm)}$ mm². What is its area in cm²?`,
        `Express $${grp(mm)}$ mm² in square centimetres.`,
        `Change $${grp(mm)}$ mm² into cm².`,
        `Write $${grp(mm)}$ mm² in cm².`,
    ]);
    return {
        clue, answer: String(a), answerDisplay: `$${a}\\text{ cm}^2$`,
        worked: `$1\\text{ cm}^2 = 100\\text{ mm}^2$, so $${grp(mm)} \\div 100 = ${a}$ cm²`,
    };
}

// mm³ → cm³: divide by 1000.
function mm3ToCm3(rng, diff) {
    if (diff !== 'Easy') return null;
    const a = ri(rng, 2, 60), mm = a * 1000;
    const clue = rc(rng, [
        `Convert $${grp(mm)}$ mm³ to cm³.`,
        `How many cm³ are in $${grp(mm)}$ mm³?`,
        `A box has a volume of $${grp(mm)}$ mm³. What is its volume in cm³?`,
        `Express $${grp(mm)}$ mm³ in cubic centimetres.`,
        `Change $${grp(mm)}$ mm³ into cm³.`,
        `Write $${grp(mm)}$ mm³ in cm³.`,
    ]);
    return {
        clue, answer: String(a), answerDisplay: `$${a}\\text{ cm}^3$`,
        worked: `$1\\text{ cm}^3 = 1000\\text{ mm}^3$, so $${grp(mm)} \\div 1000 = ${a}$ cm³`,
    };
}

// ── Medium: reverse composite area (7A S2) and a semicircle on a hypotenuse (7A S3) ──

// Rectangle L × W with a triangle of base L cut out; the remaining area is given and the
// height is asked for. Numbers in every wording run L, W, base (= L), remaining area.
function triangleHeightReverse(rng, diff) {
    if (diff !== 'Medium') return null;
    const L = rc(rng, [6, 8, 10, 12, 14, 16, 20]);
    const W = ri(rng, 4, 12);
    const h = ri(rng, 2, W - 1);
    const tri = L * h / 2;
    const R = L * W - tri;
    const clue = rc(rng, [
        `A rectangle measures $${L}$ cm by $${W}$ cm. A triangle with base $${L}$ cm is cut from it, leaving a shape with area $${R}$ cm². Find the perpendicular height of the triangle.`,
        `From a rectangle $${L}$ cm long and $${W}$ cm wide, a triangle with base $${L}$ cm is removed. The area left over is $${R}$ cm². What is the height of the triangle, in cm?`,
        `A rectangular card is $${L}$ cm by $${W}$ cm. A triangular piece with base $${L}$ cm is cut out, and $${R}$ cm² of card remains. Find the height of the triangle.`,
        `A rectangle has dimensions $${L}$ cm by $${W}$ cm. Cutting out a triangle with base $${L}$ cm leaves $${R}$ cm² of rectangle. Find the perpendicular height of the triangle.`,
        `A rectangle measuring $${L}$ cm by $${W}$ cm has a triangle with base $${L}$ cm removed. The remaining area is $${R}$ cm². Find the height of the triangle.`,
        `A $${L}$ cm by $${W}$ cm rectangle has a triangle with base $${L}$ cm cut away. If $${R}$ cm² remains, what is the perpendicular height of the triangle?`,
    ]);
    return {
        clue, answer: String(h), answerDisplay: `$${h}$ cm`,
        worked: `Triangle area $= ${L * W} - ${R} = ${tri}$ cm²; $\\frac{1}{2} \\times ${L} \\times h = ${tri}$, so $h = ${h}$ cm`,
        diagram: described(straightCut({ L, W, h })),
    };
}

// The rectangle with the triangle taken out of its top edge.
const straightCut = ({ L, W, h }) => ({
    type: 'compound', pts: [[0, 0], [L, 0], [L, W], [L / 2, W - h], [0, W]], splits: [[[0, W], [L, W]]],
    sides: [{ i: 0, s: `${L} cm` }, { i: 1, s: `${W} cm` }], lines: [{ a: [L / 2, W], b: [L / 2, W - h], s: 'h', dash: true }],
});

// A semicircle on the hypotenuse of a right-angled triangle: Pythagoras, then half of πr², left in terms of π.
// Distractors: the whole circle, the diameter used as the radius, and the length of the arc.
// Right-angled triangles whose hypotenuse is a multiple of 4, so a semicircle on it has a whole area in π.
const TRIPLES = [[12, 16, 20], [16, 12, 20], [24, 32, 40], [32, 24, 40], [36, 48, 60], [48, 36, 60], [48, 20, 52], [20, 48, 52], [32, 60, 68], [60, 32, 68]];
function semicircleAreaMC(rng, diff) {
    if (diff !== 'Hard') return null;
    const [a, b, c] = rc(rng, TRIPLES);
    const r = c / 2;
    const stem = rc(rng, [
        `A right-angled triangle has legs of $${a}$ cm and $${b}$ cm. A semicircle is drawn with the hypotenuse as its diameter. What is the exact area of the semicircle?`,
        `The two shorter sides of a right-angled triangle are $${a}$ cm and $${b}$ cm. The hypotenuse is the diameter of a semicircle. Find the area of the semicircle in terms of $\\pi$.`,
        `A semicircle sits on the hypotenuse of a right-angled triangle whose legs are $${a}$ cm and $${b}$ cm. Which is the exact area of the semicircle?`,
        `A window is a semicircle whose straight edge is the longest side of a right-angled triangle. The triangle's other sides are $${a}$ cm and $${b}$ cm. What is the exact area of the window?`,
        `The hypotenuse of a right-angled triangle is also the straight edge of a semicircle. The other two sides of the triangle are $${a}$ cm and $${b}$ cm. Calculate the exact area of the semicircle.`,
        `A badge is a right-angled triangle with a semicircle on its longest side. The other two sides are $${a}$ cm and $${b}$ cm. What is the exact area of the semicircular part?`,
    ]);
    const res = mcq(rng, stem, [r * r / 2, r * r, 2 * r * r, r].map(v => `$${dp1(v)}\\pi$ cm²`));
    return {
        ...res,
        worked: `Hypotenuse $= \\sqrt{${a}^2 + ${b}^2} = ${c}$ cm, so $r = ${r}$ cm and $A = \\frac{1}{2} \\times \\pi \\times ${r}^2 = ${dp1(r * r / 2)}\\pi$ cm²`,
        diagram: { type: 'compound', pts: [[0, 0], [b, 0], [0, a]], arcs: [{ i: 1, turn: 180 }], splits: [[[b, 0], [0, a]]],
            sides: [{ i: 0, s: `${b} cm` }, { i: 2, s: `${a} cm` }] },
    };
}

// ── Length 'circumference': tyre revolutions (7A S4) ─────────────

// Difference in distance covered by two wheels in the same number of revolutions.
function tyreRevolutions(rng, diff) {
    if (diff !== 'Hard') return null;
    // each wording has its own range of diameters, in centimetres
    const [lo, hi, dds, word] = rc(rng, [
        [58, 66, [1, 2], (a, b, n) => `A car's new tyres have a diameter of $${a}$ cm and its old tyres have a diameter of $${b}$ cm. Each tyre makes $${n}$ revolutions. How much further does the car travel on the new tyres? Give your answer to the nearest metre.`],
        [30, 70, [2, 10], (a, b, n) => `Two wheels have diameters $${a}$ cm and $${b}$ cm. Each wheel turns $${n}$ times. Find, to the nearest metre, how much further the larger wheel rolls.`],
        [50, 66, [2, 6], (a, b, n) => `A bicycle with new wheels of diameter $${a}$ cm, instead of old wheels of diameter $${b}$ cm, is ridden until each wheel has turned $${n}$ times. How much further has it travelled, to the nearest metre?`],
        [140, 180, [2, 10], (a, b, n) => `A tractor's new rear tyre has a diameter of $${a}$ cm. The worn tyre it replaces has a diameter of $${b}$ cm. Over $${n}$ revolutions of each tyre, what is the difference in distance travelled, to the nearest metre?`],
        [55, 95, [2, 10], (a, b, n) => `Tyre A has diameter $${a}$ cm and tyre B has diameter $${b}$ cm. In $${n}$ revolutions, how many more metres does tyre A cover than tyre B? Round to the nearest metre.`],
        [20, 80, [2, 10], (a, b, n) => `One wheel has diameter $${a}$ cm and the other has diameter $${b}$ cm. Which wheel travels further in $${n}$ turns, and by how many metres? Give the difference to the nearest metre.`],
    ]);
    const d2 = ri(rng, lo, hi), dd = ri(rng, ...dds), d1 = d2 + dd;
    const n = rc(rng, [100, 200, 250, 500, 1000]);
    const cm = pi * dd * n;
    const ans = Math.round(cm / 100);
    const clue = word(d1, d2, grp(n));
    return {
        clue, answer: String(ans), answerDisplay: /Which wheel/.test(clue) ? `the $${d1}$ cm wheel, by $${ans}\\text{ m}$` : `$${ans}\\text{ m}$`,
        worked: `$\\pi \\times ${dd} \\times ${grp(n)} \\approx ${grp(Math.round(cm))}$ cm $\\approx ${ans}$ m`,
    };
}

// ── Volume 'cylinder': half-cylinder (7B S1 Medium) and rain into a tank (7B S4 Hard) ──

function halfCylinder(rng, diff) {
    if (diff !== 'Medium') return null;
    const r = ri(rng, 4, 15), d = 2 * r, h = ri(rng, 30, 80);
    const s = fixedHU((pi * r * r * h / 2), 1);
    const clue = rc(rng, [
        `A half-cylinder (a cylinder cut in half lengthwise) has a diameter of $${d}$ cm and a length of $${h}$ cm. Find its volume, correct to 1 decimal place.`,
        `A solid is half of a cylinder. The full cylinder has a diameter of $${d}$ cm and a length of $${h}$ cm. Find the volume of the solid correct to 1 decimal place.`,
        `A half-cylinder has a diameter of $${d}$ cm and a length of $${h}$ cm. Calculate its volume to 1 decimal place.`,
        `A half-cylindrical log has diameter $${d}$ cm and length $${h}$ cm. Find its volume, correct to one decimal place.`,
        `Find the volume of a half-cylinder with diameter $${d}$ cm and length $${h}$ cm, correct to 1 decimal place.`,
        `A trough is shaped as a half-cylinder with diameter $${d}$ cm and length $${h}$ cm. What is its volume, to 1 decimal place?`,
    ]);
    return {
        clue, answer: s, answerDisplay: `$${s}\\text{ cm}^3$`,
        worked: `$\\frac{1}{2} \\times \\pi \\times ${r * r} \\times ${h} \\approx ${s}$ cm³`,
        diagram: { type: 'solid', kind: 'half-cylinder', dims: { d, L: h }, find: 'V' },
    };
}

// Rain falling on a flat roof drains into a cylindrical tank; the rise in water level, in mm.
function rainTank(rng, diff) {
    if (diff !== 'Hard') return null;
    const L = ri(rng, 8, 16), W = ri(rng, 8, 16);
    const R = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
    const d = rc(rng, [3, 4, 5, 6]);
    const r = d / 2;
    const vol = Number(fixedHU((L * W * R / 1000), 6));       // m³
    const base = pi * r * r;                                  // m²
    const riseM = vol / base;
    const ans = Math.round(riseM * 1000);
    const clue = rc(rng, [
        `A flat roof measures $${L}$ m by $${W}$ m. A rainfall of $${R}$ mm drains entirely from the roof into a cylindrical tank with diameter $${d}$ m. By how many millimetres does the water level in the tank rise? Give your answer to the nearest millimetre.`,
        `Rain falls on a roof measuring $${L}$ m by $${W}$ m and produces $${R}$ mm of water. All of it runs into a cylindrical tank of diameter $${d}$ m. Find the rise in the water level, to the nearest millimetre.`,
        `A shed roof is $${L}$ m by $${W}$ m. After $${R}$ mm of rain, all the water is collected in a cylindrical tank of diameter $${d}$ m. How far does the level rise, in millimetres, to the nearest mm?`,
        `A roof of area $${L}$ m by $${W}$ m drains into a tank with diameter $${d}$ m. The roof collects $${R}$ mm of rain. Find, correct to the nearest mm, how much the water level rises.`,
        `During a storm, $${R}$ mm of rain falls on a $${L}$ m by $${W}$ m roof. The water drains into a cylindrical tank of diameter $${d}$ m. Calculate the increase in water depth in the tank, in mm, to the nearest mm.`,
        `A cylindrical tank has diameter $${d}$ m. Rain on a $${L}$ m by $${W}$ m roof gives $${R}$ mm of water, all of which goes into the tank. To the nearest millimetre, by how much does the level rise?`,
    ]);
    return {
        clue, answer: String(ans), answerDisplay: `$${ans}\\text{ mm}$`,
        worked: `Water $= ${L} \\times ${W} \\times ${R / 1000} = ${vol}$ m³; base $\\pi \\times ${+fixedHU((r * r), 2)} \\approx ${dp2(base)}$ m²; rise $= ${vol} \\div ${dp2(base)} \\approx ${fixedHU(riseM, 4)}$ m $\\approx ${ans}$ mm`,
    };
}

// ── Volume 'composite-removed' (Stage 5, 7B S2 Hard): radius of a drilled hole ──

// Cuboid a × b × h with a cylinder of radius r drilled the full height h. The remaining volume
// is (N − Mπ) cm³ where N = abh and M = hr². Find r.
function holeRadiusReverse(rng, diff) {
    if (diff !== 'Hard') return null;
    const r = ri(rng, 1, 6), h = ri(rng, 3, 15);
    const a = ri(rng, 2 * r + 2, 2 * r + 12), b = ri(rng, 2 * r + 2, 2 * r + 12);
    const N = a * b * h, M = h * r * r;
    const solid = `a solid cuboid measuring $${a}$ cm by $${b}$ cm by $${h}$ cm`;
    const clue = rc(rng, [
        `A solid cuboid measures $${a}$ cm by $${b}$ cm by $${h}$ cm. A cylindrical hole is drilled straight through it, parallel to the $${h}$ cm edge. The remaining volume is $(${grp(N)} - ${M}\\pi)$ cm³. Find the radius of the hole.`,
        `A cuboid measures $${a}$ cm by $${b}$ cm by $${h}$ cm. A cylinder is bored from top to bottom through the middle. If the volume left is $(${grp(N)} - ${M}\\pi)$ cm³, what is the radius of the cylinder?`,
        `A cuboid is $${a}$ cm by $${b}$ cm by $${h}$ cm. A cylindrical hole runs from one face to the opposite face, parallel to the $${h}$ cm edge, leaving a volume of $(${grp(N)} - ${M}\\pi)$ cm³. Find the radius of the hole.`,
        `A block of size $${a}$ cm by $${b}$ cm by $${h}$ cm has a cylindrical core removed, running the full height of $${h}$ cm. The volume that remains is $(${grp(N)} - ${M}\\pi)$ cm³. Find the radius of the core.`,
        `Remove a cylinder that passes straight through ${solid}, parallel to the $${h}$ cm edge. If $(${grp(N)} - ${M}\\pi)$ cm³ remains, find the radius of the cylinder.`,
        `A cylindrical hole is drilled through a $${a}$ cm by $${b}$ cm by $${h}$ cm cuboid, parallel to its $${h}$ cm edge. The solid left has a volume of $(${grp(N)} - ${M}\\pi)$ cm³. Find the hole's radius.`,
    ]);
    return {
        clue, answer: String(r), answerDisplay: `$r = ${r}\\text{ cm}$`,
        worked: `Hole volume $= \\pi r^2 \\times ${h} = ${M}\\pi$, so $r^2 = ${M} \\div ${h} = ${r * r}$ and $r = ${r}$`,
        diagram: { type: 'solid', kind: 'bored', dims: { l: a, w: b, h, hole: { r: '?' } }, find: 'hole' },
    };
}

// ── Geometry / Area 'surface-area' (7B S3 Medium MC and the Hard paint-litres question) ──

const openPool = (d, h) => ({ type: 'solid', kind: 'cylinder', dims: { d, h }, unit: 'm', open: true });

// Open cylindrical pool, walls and floor painted: area = πr² + 2πrh. Distractors are the
// common errors: adding the top (2πr² + 2πrh), the volume (πr²h), and the walls alone (2πrh).
function poolFormulaMC(rng, diff) {
    if (diff !== 'Medium') return null;
    for (let tries = 0; tries < 40; tries++) {
        const d = rc(rng, [4, 6, 8, 10]), h = rc(rng, [1, 1.5, 2, 2.5]);
        const r = d / 2;
        const good = r * r + 2 * r * h;
        const all = [good, 2 * r * r + 2 * r * h, r * r * h, 2 * r * h];
        if (new Set(all.map((x) => fixedHU(x, 3))).size < 4) continue;
        const stem = rc(rng, [
            `A cylindrical pool has a diameter of $${d}$ m and a depth of $${h}$ m. The pool is open at the top, and its inside walls and floor are to be painted. What is the area to be painted, in exact form?`,
            `A cylindrical tank is open at the top. It has a diameter of $${d}$ m and a depth of $${h}$ m. Find the exact area of its inside walls and base that needs paint.`,
            `An open cylindrical pool has diameter $${d}$ m and depth $${h}$ m. Its inside walls and floor are to be painted. Find the exact surface area to be painted.`,
            `A cylindrical pool, open at the top, has a diameter of $${d}$ m and a depth of $${h}$ m. Give the exact area of the inside walls and floor that will be painted.`,
            `Find the exact area that must be painted inside an open cylindrical pool with diameter $${d}$ m and depth $${h}$ m (walls and floor only).`,
            `A cylindrical pool is open at the top. Its diameter is $${d}$ m and its depth is $${h}$ m. What exact area of the inside walls and floor must be painted?`,
        ]);
        const res = mcq(rng, stem, all.map((x) => `$${dp1(x)}\\pi$ m²`));
        return {
            ...res,
            worked: `Area $= \\pi \\times ${r * r} + 2\\pi \\times ${r} \\times ${h} = ${dp1(good)}\\pi$ m²`,
            diagram: openPool(d, h),
        };
    }
    return null;
}

// Paint needed for the same open pool at 9 m² per litre, rounded UP to whole litres.
function poolPaintLitres(rng, diff) {
    if (diff !== 'Hard') return null;
    const d = rc(rng, [4, 6, 8, 10, 12]), h = rc(rng, [1, 1.5, 2, 2.5, 3]);
    const r = d / 2;
    const area = pi * (r * r + 2 * r * h);
    const litres = Math.ceil(area / 9);
    const clue = rc(rng, [
        `A cylindrical pool has a diameter of $${d}$ m and a depth of $${h}$ m. It is open at the top, and its inside walls and floor are to be painted. One litre of paint covers $9$ m². How many whole litres of paint must be bought?`,
        `An open cylindrical pool with diameter $${d}$ m and depth $${h}$ m has its inside walls and floor painted. Paint covers $9$ m² per litre. What is the least number of whole litres needed?`,
        `A pool is cylindrical with a diameter of $${d}$ m and a depth of $${h}$ m, and is open at the top. Its inside walls and floor are to be painted with paint that covers $9$ m² per litre. Find the minimum whole number of litres to buy.`,
        `The inside walls and floor of an open cylindrical pool (diameter $${d}$ m, depth $${h}$ m) are to be painted. If 1 litre covers $9$ m², how many whole litres must be purchased, rounding up?`,
        `Paint is needed for the inside walls and floor of a cylindrical pool, open at the top, with diameter $${d}$ m and depth $${h}$ m. Each litre covers $9$ m². How many litres should be bought? Round up to a whole number.`,
        `A cylindrical swimming pool, open at the top, is $${d}$ m across and $${h}$ m deep. Only the inside walls and floor are painted, and one litre covers $9$ m². How many whole litres are needed?`,
    ]);
    return {
        clue, answer: String(litres), answerDisplay: `$${litres}$ L`,
        worked: `Area $= \\pi \\times ${r * r} + 2\\pi \\times ${r} \\times ${h} \\approx ${dp2(area)}$ m²; $${dp2(area)} \\div 9 \\approx ${dp2(area / 9)}$, so round up to ${litres} L`,
        diagram: openPool(d, h),
    };
}

// ── Registry ─────────────────────────────────────────────────────────────────

// Families that share a sub-op key are dispatched by difficulty here, so each key carries one entry
// per module and the composition in index.js stays simple.
const areaPerimeterFamilies = (rng, diff) => triangleHeightReverse(rng, diff) || semicircleAreaMC(rng, diff);
function cylinderFamilies(rng, diff) {
    if (diff === 'Medium') return halfCylinder(rng, diff);
    if (diff === 'Hard') return rainTank(rng, diff);
    return null;
}
function surfaceAreaFamilies(rng, diff) {
    if (diff === 'Medium') return poolFormulaMC(rng, diff);
    if (diff === 'Hard') return poolPaintLitres(rng, diff);
    return null;
}

const AREA_PERIMETER = { fn: areaPerimeterFamilies, exclusive: false };
const CIRCLES = { fn: tyreRevolutions, exclusive: false };
const SURFACE_AREA = { fn: surfaceAreaFamilies, exclusive: false };

export const EXAM_OPS = {
    'Area': {
        'area-units': { fn: mm2ToCm2, exclusive: false },
        'area-perimeter': AREA_PERIMETER,
        'surface-area': SURFACE_AREA,
    },
    'Volume': {
        'capacity': { fn: mm3ToCm3, exclusive: false },
        'cylinder': { fn: cylinderFamilies, exclusive: false },
        'composite-removed': { fn: holeRadiusReverse, exclusive: false },
    },
    'Geometry': {
        'area-perimeter': AREA_PERIMETER,
        'circles': CIRCLES,
        'surface-area': SURFACE_AREA,
    },
    'Length': {
        'circumference': CIRCLES,
    },
};
