// generators/topics/senior/std11Shapes.js — Year 11 Standard, Applications of measurement (MST-11-05):
// perimeters and areas, Pythagoras' theorem and blocks of land.
//   Easy   — one shape and one formula
//   Medium — two shapes together, or a length to find first
//   Hard   — a block of land cut into triangles and trapeziums, or a measurement worked back from an area

import { rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, n, step } from '../../shared/senior.js';
import { fair, is, measured, near } from '../../shared/measures.js';

const PI = Math.PI, tidy = (v) => round(v, 8);
const shape = (o) => ({ type: 'compound', essential: true, ...o });
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];
const triple = (rng, key, top = 60) => {
    const [a, b, c] = rcFresh(rng, TRIPLES, `s6 ${key}`), k = ri(rng, 1, Math.floor(top / c)) * (rng() < 0.4 ? 0.5 : 1);
    return rng() < 0.5 ? [a * k, b * k, c * k] : [b * k, a * k, c * k];
};
const flat = (a, b) => Math.min(a, b) / Math.max(a, b) > 0.3;
const rightTriangle = (a, b, s) => shape({ pts: [[0, 0], [a, 0], [0, b]], sides: s.flatMap((t, i) => (t ? [{ i, s: t }] : [])) });
/** A line of land with offsets on both sides, and the triangles and trapeziums they cut it into. */
const land = (at, above, below) => ({ type: 'offset-survey', essential: true, at, above, below });

export const AREA = {
    Easy: [
        function triangle(rng) {
            const b = ri(rng, 8, 30), h = ri(rng, 6, 22), x = Math.round(b * rc(rng, [0.3, 0.4, 0.6]));
            return flat(b, h) ? { clue: 'Find the area of the triangle.', ...amount(b * h / 2, ' m²'), worked: `$\\frac{1}{2} \\times ${b} \\times ${h} = ${b * h / 2}$`, diagram: shape({ pts: [[0, 0], [b, 0], [x, h]], sides: [{ i: 0, s: `${b} m` }], lines: [{ a: [x, h], b: [x, 0], s: `${h} m`, dash: true, square: [b, 0] }] }) } : null;
        },
        function parallelogram(rng) {
            const b = ri(rng, 9, 28), h = ri(rng, 6, 16), l = Math.round(h * 0.45);
            return flat(b, h) && b > h ? { clue: 'Find the area of the parallelogram.', ...amount(b * h, ' cm²'), worked: `$${b} \\times ${h} = ${b * h}$`, diagram: shape({ pts: [[0, 0], [b, 0], [b + l, h], [l, h]], sides: [{ i: 0, s: `${b} cm` }], lines: [{ a: [l, h], b: [l, 0], s: `${h} cm`, dash: true, square: [b, 0] }] }) } : null;
        },
        function trapezium(rng) {
            const b = ri(rng, 14, 34), a = ri(rng, 7, b - 4), h = ri(rng, 6, 18), v = (a + b) * h / 2, l = Math.round((b - a) * rc(rng, [0, 0.4]));
            return flat(b, h) ? { clue: 'Find the area of the trapezium.', ...amount(v, ' m²'), worked: `$\\frac{1}{2} \\times (${a} + ${b}) \\times ${h} = ${v}$`, diagram: shape({ pts: [[0, 0], [b, 0], [l + a, h], [l, h]], sides: [{ i: 0, s: `${b} m` }, { i: 2, s: `${a} m` }], lines: [{ a: [l ? l : a, h], b: [l ? l : a, 0], s: `${h} m`, dash: true, square: [b, 0] }] }) } : null;
        },
        function circle(rng) {
            const [what, u, lo, hi, s] = rcFresh(rng, [['pizza', 'cm', 10, 20, 1], ['pond', 'm', 1.5, 6, 0.5], ['trampoline', 'm', 1.5, 2.5, 0.1], ['table top', 'cm', 40, 80, 5]], 's6 circle'), r = step(rng, lo, hi, s), d = rng() < 0.4, v = PI * r * r;
            return fair(v) ? { clue: `A round ${what} has a ${d ? 'diameter' : 'radius'} of ${n(d ? tidy(2 * r) : r)} ${u}. Find its area${near(v)}.`, ...measured(v, 1, `${u}²`), worked: `${d ? `The radius is $${tidy(2 * r)} \\div 2 = ${r}$ ${u}. ` : ''}$\\pi \\times ${r}^2 ${is(v)}$` } : null;
        },
        function circumference(rng) {
            const [what, u, lo, hi, s] = rcFresh(rng, [['wheel', 'cm', 25, 36, 1], ['fence round a tree', 'm', 1.5, 4, 0.5], ['running track', 'm', 25, 60, 5], ['clock', 'cm', 10, 25, 1]], 's6 circumference'), r = step(rng, lo, hi, s), v = 2 * PI * r;
            return fair(v) ? { clue: `A circular ${what} has a radius of ${n(r)} ${u}. Find its circumference${near(v)}.`, ...measured(v, 1, u), worked: `$2 \\times \\pi \\times ${r} ${is(v)}$` } : null;
        },
        function hypotenuse(rng) {
            const [a, b, c] = triple(rng, 'hyp');
            return flat(a, b) ? { clue: 'Find the length of the longest side.', ...amount(c, ' m'), worked: `$${a}^2 + ${b}^2 = ${tidy(c * c)}$. $\\sqrt{${tidy(c * c)}} = ${c}$`, diagram: rightTriangle(a, b, [`${a} m`, '?', `${b} m`]) } : null;
        },
        function fence(rng) {
            const l = ri(rng, 18, 60), w = ri(rng, 10, l - 3), g = rc(rng, [3, 4, 5]), what = rcFresh(rng, ['yard', 'paddock', 'playground'], 's6 fence');
            return { clue: `A rectangular ${what} is ${n(l)} m by ${n(w)} m. It is fenced all round, except for a gate ${n(g)} m wide. How long is the fence?`, ...amount(2 * (l + w) - g, ' m'), worked: `$2 \\times (${l} + ${w}) - ${g} = ${2 * (l + w) - g}$` };
        },
    ],
    Medium: [
        function shortSide(rng) {
            const c = ri(rng, 9, 30), a = ri(rng, 5, c - 2), b = Math.sqrt(c * c - a * a);
            return fair(b) && !Number.isInteger(b) && flat(a, b) ? { clue: `Find the length marked "?"${near(b)}.`, ...measured(b, 1, 'cm'), worked: `$${c}^2 - ${a}^2 = ${c * c - a * a}$. $\\sqrt{${c * c - a * a}} ${is(b)}$`, diagram: rightTriangle(a, b, [`${a} cm`, `${c} cm`, '?']) } : null;
        },
        function stadium(rng) {
            const d = 2 * ri(rng, 3, 10), l = ri(rng, d + 2, 2 * d + 8), v = l * d + PI * d * d / 8, per = rng() < 0.5, p = 2 * l + d + PI * d / 2;
            if (!fair(v) || !fair(p)) return null;
            const diagram = shape({ pts: [[0, 0], [l, 0], [l, d], [0, d]], arcs: [{ i: 1, turn: 180 }], sides: [{ i: 0, s: `${l} m` }, { i: 3, s: `${d} m` }] });
            return per
                ? { clue: `The shape is a rectangle and a semicircle. Find its perimeter${near(p)}.`, ...measured(p, 1, 'm'), worked: `The straight sides are $${l} + ${l} + ${d} = ${2 * l + d}$. The curve is $\\pi \\times ${d} \\div 2 \\approx ${round(PI * d / 2, 2)}$. The total is about $${round(p, 1).toFixed(1)}$`, diagram }
                : { clue: `The shape is a rectangle and a semicircle. Find its area${near(v)}.`, ...measured(v, 1, 'm²'), worked: `The rectangle is $${l} \\times ${d} = ${l * d}$. The semicircle is $\\pi \\times ${d / 2}^2 \\div 2 \\approx ${round(PI * d * d / 8, 2)}$. The total is about $${round(v, 1).toFixed(1)}$`, diagram };
        },
        function ring(rng) {
            const [what, u] = rcFresh(rng, [['path round a pond', 'm'], ['washer', 'mm'], ['garden bed round a fountain', 'm']], 's6 ring'), r = ri(rng, 3, 9), R = r + ri(rng, 1, 4), v = PI * (R * R - r * r);
            return fair(v) ? { clue: `A ${what} lies between two circles with the same centre. Their radii are ${n(r)} ${u} and ${n(R)} ${u}. Find its area${near(v)}.`, ...measured(v, 1, `${u}²`), worked: `$\\pi \\times ${R}^2 - \\pi \\times ${r}^2 ${is(v)}$` } : null;
        },
        function quarter(rng) {
            const r = ri(rng, 4, 18), v = 2 * r + PI * r / 2;
            return fair(v) ? { clue: `The shape is a quarter of a circle. Find its perimeter${near(v)}.`, ...measured(v, 1, 'cm'), worked: `The curve is $2 \\times \\pi \\times ${r} \\div 4 \\approx ${round(PI * r / 2, 2)}$. The straight sides are $2 \\times ${r} = ${2 * r}$. The total is about $${round(v, 1).toFixed(1)}$`, diagram: shape({ pts: [[0, 0], [r, 0], [0, r]], arcs: [{ i: 1, turn: 90 }], sides: [{ i: 0, s: `${r} cm` }] }) } : null;
        },
        function isosceles(rng) {
            const [a, b, c] = triple(rng, 'iso', 40), v = tidy(a * b);
            return flat(2 * a, b) ? { clue: 'Find the area of the triangle.', ...amount(v, ' cm²'), worked: `Half the base is $${2 * a} \\div 2 = ${a}$. The height is $\\sqrt{${c}^2 - ${a}^2} = ${b}$. $\\frac{1}{2} \\times ${2 * a} \\times ${b} = ${v}$`, diagram: shape({ pts: [[0, 0], [2 * a, 0], [a, b]], sides: [{ i: 0, s: `${2 * a} cm` }, { i: 1, s: `${c} cm` }, { i: 2, s: `${c} cm` }] }) } : null;
        },
        function turf(rng) {
            const b = ri(rng, 14, 34), a = ri(rng, 7, b - 4), h = 2 * ri(rng, 3, 9), p = rc(rng, [6, 8, 9, 12, 15]), v = (a + b) * h / 2;
            return { clue: `A garden has the shape of a trapezium. Its parallel sides are ${n(a)} m and ${n(b)} m long, and they are ${n(h)} m apart. Turf costs ${cash(p)} a square metre. Find the cost of covering the garden.`, ...cashAnswer(v * p), worked: `The area is $\\frac{1}{2} \\times (${a} + ${b}) \\times ${h} = ${v}$ m². $${v} \\times ${p} = ${cashTex(v * p)}$` };
        },
        function twoTriangles(rng) {
            const d = 2 * ri(rng, 10, 30), a = ri(rng, 6, 20), b = ri(rng, 5, 16), x = Math.round(d * rc(rng, [0.3, 0.4])), y = Math.round(d * rc(rng, [0.6, 0.7])), v = d * (a + b) / 2;
            return { clue: 'The dashed line divides the block of land into two triangles. Find the area of the block.', ...amount(v, ' m²'), worked: `The dashed line is $${x} + ${y - x} + ${d - y} = ${d}$ m long. $\\frac{1}{2} \\times ${d} \\times ${a} = ${d * a / 2}$ and $\\frac{1}{2} \\times ${d} \\times ${b} = ${d * b / 2}$. The total is $${v}$`, diagram: land([0, x, y, d], [0, a, 0, 0], [0, 0, b, 0]) };
        },
        function ladder(rng) {
            const [a, b, c] = triple(rng, 'walk', 90), k = a + b - c;
            return { clue: `Lin walks ${n(a)} m east and then ${n(b)} m north to reach a gate. How much shorter is the straight path to the gate?`, ...amount(tidy(k), ' m'), worked: `The straight path is $\\sqrt{${a}^2 + ${b}^2} = ${c}$ m. $${a} + ${b} - ${c} = ${tidy(k)}$` };
        },
    ],
    Hard: [
        function block(rng) {
            const x = ri(rng, 8, 20), y = 2 * ri(rng, 5, 14), z = ri(rng, 8, 20), a = ri(rng, 8, 24), b = ri(rng, 8, 24), c = ri(rng, 6, 20), d = x + y + z;
            if (a === b) return null;
            const top = tidy(x * a / 2 + (a + b) * y / 2 + z * b / 2), low = d * c / 2;
            return { clue: 'The dashed line crosses a block of land. Find the area of the block.', ...amount(tidy(top + low), ' m²'), worked: `The triangles above make $\\frac{1}{2} \\times (${x} \\times ${a} + ${z} \\times ${b}) = ${tidy(x * a / 2 + z * b / 2)}$. The trapezium is $\\frac{1}{2} \\times (${a} + ${b}) \\times ${y} = ${tidy((a + b) * y / 2)}$. With the part below, $${tidy(x * a / 2 + z * b / 2)} + ${tidy((a + b) * y / 2)} + \\frac{1}{2} \\times ${d} \\times ${c} = ${tidy(top + low)}$`, diagram: land([0, x, x + y, d], [0, a, b, 0], [0, c, 0, 0]) };
        },
        function blockFence(rng) {
            const [a, b, c] = triple(rng, 'land fence', 35), l = ri(rng, 20, 45), price = rc(rng, [20, 25, 30, 40]), p = tidy(l + (l + a) + b + c);
            if (!flat(l + a, b) || !flat(a, b)) return null;
            return { clue: `A fence goes all the way round this block of land. It costs ${cash(price)} a metre. Find the cost of the fence.`, ...cashAnswer(tidy(p * price)), worked: `The sloping side is $\\sqrt{${a}^2 + ${b}^2} = ${c}$ m. The perimeter is $${tidy(l + a)} + ${c} + ${l} + ${b} = ${p}$ m. $${p} \\times ${price} = ${cashTex(tidy(p * price))}$`, diagram: shape({ pts: [[0, 0], [l + a, 0], [l, b], [0, b]], sides: [{ i: 2, s: `${l} m` }, { i: 3, s: `${b} m` }], dims: [{ a: [l + a, 0], b: [l, 0], s: `${a} m`, off: 0 }, { a: [l, 0], b: [0, 0], s: `${l} m`, off: 0 }], splits: [[[l, b], [l, 0]]] }) };
        },
        function radiusFromArea(rng) {
            const r = ri(rng, 4, 30) / 2, A = round(PI * r * r, 1), v = 2 * PI * Math.sqrt(A / PI), what = rcFresh(rng, ['garden', 'pond', 'pool', 'helipad'], 's6 back');
            return fair(v) ? { clue: `A circular ${what} has an area of ${n(A)} m². Find its circumference${near(v)}.`, ...measured(v, 1, 'm'), worked: `The radius is $\\sqrt{${A} \\div \\pi} \\approx ${Math.sqrt(A / PI).toFixed(3)}$ m. $2 \\times \\pi \\times \\sqrt{${A} \\div \\pi} \\approx ${round(v, 1).toFixed(1)}$` } : null;
        },
        function track(rng) {
            const s = rc(rng, [80, 85, 90, 100]), total = rc(rng, [300, 400]), v = (total - 2 * s) / PI;
            return fair(v) ? { clue: `A running track has two straights of ${n(s)} m and a semicircle at each end. One lap is ${n(total)} m. How far apart are the two straights${near(v)}?`, ...measured(v, 1, 'm'), worked: `The semicircles make one circle of length $${total} - 2 \\times ${s} = ${total - 2 * s}$ m. Its diameter is $${total - 2 * s} \\div \\pi \\approx ${round(v, 1).toFixed(1)}$` } : null;
        },
        function leftOver(rng) {
            const k = rc(rng, [2, 3, 4]), d = 2 * ri(rng, 2, 9), v = k * d * d - k * PI * d * d / 4;
            return fair(v) ? { clue: `${k === 2 ? 'Two' : k === 3 ? 'Three' : 'Four'} circles, each ${n(d)} cm wide, are cut from a strip of metal ${n(k * d)} cm long and ${n(d)} cm wide. Find the area of metal left over${near(v)}.`, ...measured(v, 1, 'cm²'), worked: `The strip is $${k * d} \\times ${d} = ${k * d * d}$. The circles are $${k} \\times \\pi \\times ${d / 2}^2 \\approx ${round(k * PI * d * d / 4, 2).toFixed(2)}$. What is left is about $${round(v, 1).toFixed(1)}$`, diagram: { type: 'compound', pts: [[0, 0], [k * d, 0], [k * d, d], [0, d]], holes: Array.from({ length: k }, (_, i) => ({ c: [d / 2 + i * d, d / 2], r: d / 2 })), sides: [{ i: 0, s: `${k * d} cm` }, { i: 1, s: `${d} cm` }] } } : null;
        },
        function hectares(rng) {
            const ha = step(rng, 1.2, 6, 0.2), a = 10 * ri(rng, 10, 30), b = a + 10 * ri(rng, 3, 15), h = tidy(2 * ha * 1e4 / (a + b));
            return Number.isInteger(h) ? { clue: `A paddock is a trapezium with an area of ${n(ha)} ha. Its parallel sides are ${n(a)} m and ${n(b)} m long. How far apart are they? ($1$ ha is $10\\,000$ m²)`, ...amount(h, ' m'), worked: `The area is $${ha} \\times 10000 = ${tidy(ha * 1e4)}$ m². Their mean length is $(${a} + ${b}) \\div 2 = ${(a + b) / 2}$. $${tidy(ha * 1e4)} \\div ${(a + b) / 2} = ${h}$` } : null;
        },
        function wheel(rng) {
            const d = rc(rng, [50, 60, 66, 70]), k = rc(rng, [1, 2, 3, 5]), v = k * 1e5 / (PI * d);
            return fair(v, 0) ? { clue: `The wheel of a bike is ${n(d)} cm wide. How many times does it turn in ${n(k)} km${near(v, 0)}?`, ...measured(v, 0, 'times'), worked: `One turn covers $\\pi \\times ${d} \\approx ${round(PI * d, 2).toFixed(2)}$ cm. $${k}$ km is $${k * 1e5}$ cm. $${k * 1e5} \\div (\\pi \\times ${d}) ${is(v, 0)}$` } : null;
        },
        function paved(rng) {
            const l = ri(rng, 6, 14), w = ri(rng, 4, l - 1), b = rc(rng, [1, 1.5, 2]), p = rc(rng, [30, 40, 45, 60]), v = tidy((l + 2 * b) * (w + 2 * b) - l * w);
            return { clue: `A path ${n(b)} m wide is laid all round a pool that is ${n(l)} m by ${n(w)} m. Paving costs ${cash(p)} a square metre. Find the cost of the path.`, ...cashAnswer(tidy(v * p)), worked: `With the path, the size is $${l + 2 * b}$ m by $${w + 2 * b}$ m. The path is $${l + 2 * b} \\times ${w + 2 * b} - ${l} \\times ${w} = ${v}$ m². $${v} \\times ${p} = ${cashTex(tidy(v * p))}$` };
        },
    ],
};
