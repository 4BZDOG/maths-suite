// generators/topics/senior/std11Solids.js — Year 11 Standard, Applications of measurement (MST-11-05):
// surface area, volume and capacity of prisms, cylinders, spheres, cones, pyramids and solids joined together.
//   Easy   — one solid and one formula
//   Medium — a length to find first, a part left out, or a change to litres
//   Hard   — solids joined together, or a measurement worked back from the area or the volume

import { rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, cashAnswer, cashTex, eq, n, step } from '../../shared/senior.js';
import { fair, is, measured, near } from '../../shared/measures.js';

const PI = Math.PI, tidy = (v) => round(v, 8);
const solid = (kind, dims, unit = 'cm', more = {}) => ({ type: 'solid', kind, essential: true, hint: false, dims, unit, ...more });
const round3 = (parts, unit = 'cm', more = {}) => ({ type: 'round-solid', essential: true, unit, parts, ...more });
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];
const about = (v, dp = 1) => round(v, dp).toFixed(dp);
/** The end of a division, to 2 places. */
const ratio = (a, b) => `${eq(a / b, round(a / b, 2))} ${round(a / b, 2)}`;
/** A solid whose sizes are close enough to draw clearly. */
const drawable = (...v) => Math.max(...v) / Math.min(...v) < 3.6;

export const SURFACE = {
    Easy: [
        function box(rng) {
            const l = ri(rng, 6, 18), w = ri(rng, 4, 12), h = ri(rng, 3, 14), v = 2 * (l * w + l * h + w * h);
            return drawable(l, w, h) && w !== h ? { clue: 'Find the surface area of the box.', ...amount(v, ' cm²'), worked: `$2 \\times (${l} \\times ${w} + ${l} \\times ${h} + ${w} \\times ${h}) = ${v}$`, diagram: solid('prism', { l, w, h }) } : null;
        },
        function sphere(rng) {
            const [what, u, lo, hi, s] = rcFresh(rng, [['ball', 'cm', 4, 15, 0.5], ['balloon', 'cm', 10, 18, 1], ['gas tank', 'm', 2, 9, 0.5], ['marble', 'mm', 6, 12, 1]], 's6 sphere'), r = step(rng, lo, hi, s), v = 4 * PI * r * r;
            return fair(v) ? { clue: `A ${what} is a sphere with a radius of ${n(r)} ${u}. Find its surface area${near(v)}.`, ...measured(v, 1, `${u}²`), worked: `$4 \\times \\pi \\times ${r}^2 ${is(v)}$` } : null;
        },
        function cylinder(rng) {
            const r = ri(rng, 3, 9), h = ri(rng, 5, 20), v = 2 * PI * r * r + 2 * PI * r * h;
            return fair(v) && drawable(2 * r, h) ? { clue: `Find the surface area of the closed cylinder${near(v)}.`, ...measured(v, 1, 'cm²'), worked: `$2 \\times \\pi \\times ${r}^2 + 2 \\times \\pi \\times ${r} \\times ${h} ${is(v)}$`, diagram: solid('cylinder', { r, h }) } : null;
        },
        function label(rng) {
            const [what, lo, hi] = rcFresh(rng, [['tin of soup', 3, 5], ['jar', 4, 6], ['paint tin', 7, 10]], 's6 label'), r = ri(rng, lo, hi), h = ri(rng, 2 * r - 1, 3 * r), v = 2 * PI * r * h;
            return fair(v) ? { clue: `A label goes once round the curved side of a ${what}, with no overlap. The ${what === 'jar' ? 'jar' : 'tin'} has a radius of ${n(r)} cm and a height of ${n(h)} cm. Find the area of the label${near(v)}.`, ...measured(v, 1, 'cm²'), worked: `$2 \\times \\pi \\times ${r} \\times ${h} ${is(v)}$` } : null;
        },
        function wedge(rng) {
            const [a, b, c] = rcFresh(rng, TRIPLES, 's6 wedge'), k = c > 9 ? 1 : ri(rng, 1, 3), L = ri(rng, 6, 20), v = (a * b * k * k) + (a + b + c) * k * L;
            return drawable(a * k, b * k, L) ? { clue: 'Find the surface area of the triangular prism.', ...amount(v, ' cm²'), worked: `The two triangles make $${a * k} \\times ${b * k} = ${a * b * k * k}$. The three sides are $(${a * k} + ${b * k} + ${c * k}) \\times ${L} = ${(a + b + c) * k * L}$. The total is $${v}$`, diagram: solid('right-prism', { a: a * k, b: b * k, c: c * k, L }) } : null;
        },
        function cube(rng) {
            const [what, u] = rcFresh(rng, [['gift box', 'cm'], ['wooden block', 'cm'], ['storage crate', 'cm'], ['ice cube', 'mm']], 's6 cube'), e = ri(rng, 6, 32);
            return { clue: `A ${what} is a cube with edges of ${n(e)} ${u}. Find its surface area.`, ...amount(6 * e * e, ` ${u}²`), worked: `$6 \\times ${e}^2 = ${6 * e * e}$` };
        },
        function open(rng) {
            const l = 5 * ri(rng, 8, 16), w = 5 * ri(rng, 4, 8), h = 5 * ri(rng, 4, 10), v = l * w + 2 * h * (l + w);
            return { clue: `A glass fish tank is ${n(l)} cm long, ${n(w)} cm wide and ${n(h)} cm high, with no top. Find the area of glass used.`, ...amount(v, ' cm²'), worked: `$${l} \\times ${w} + 2 \\times ${l} \\times ${h} + 2 \\times ${w} \\times ${h} = ${v}$` };
        },
    ],
    Medium: [
        function hemisphere(rng) {
            const r = ri(rng, 3, 15), v = 3 * PI * r * r;
            return fair(v) ? { clue: `Find the total surface area of the solid hemisphere, with its flat face${near(v)}.`, ...measured(v, 1, 'cm²'), worked: `The curved part is half of a sphere: $2 \\times \\pi \\times ${r}^2$. The flat face is $\\pi \\times ${r}^2$. $3 \\times \\pi \\times ${r}^2 ${is(v)}$`, diagram: solid('hemisphere', { r }) } : null;
        },
        function halfCylinder(rng) {
            const r = ri(rng, 2, 6), L = ri(rng, 6, 18), v = PI * r * r + PI * r * L;
            return fair(v) && drawable(2 * r, L) ? { clue: `A greenhouse is half a cylinder. Its curved roof and two ends are covered in plastic, but not the floor. Find the area of plastic${near(v)}.`, ...measured(v, 1, 'm²'), worked: `The ends make one circle: $\\pi \\times ${r}^2$. The roof is $\\pi \\times ${r} \\times ${L}$. $\\pi \\times ${r}^2 + \\pi \\times ${r} \\times ${L} ${is(v)}$`, diagram: solid('half-cylinder', { r, L }, 'm') } : null;
        },
        function tentPrism(rng) {
            const [a, b, c] = rcFresh(rng, TRIPLES, 's6 tent'), k = c > 9 ? 1 : 2, base = 2 * a * k, h = b * k, L = ri(rng, 8, 24), v = base * h + (base + 2 * c * k) * L;
            return drawable(base, h, L) ? { clue: 'The two sloping faces of this prism are equal. Find its surface area.', ...amount(v, ' cm²'), worked: `Each sloping edge is $\\sqrt{${a * k}^2 + ${h}^2} = ${c * k}$. The two triangles make $${base} \\times ${h} = ${base * h}$. $${base * h} + (${base} + ${c * k} + ${c * k}) \\times ${L} = ${v}$`, diagram: solid('tri-prism', { b: base, ht: h, L }) } : null;
        },
        function openTank(rng) {
            const r = step(rng, 1, 4, 0.5), h = step(rng, 1, 4, 0.5), v = PI * r * r + 2 * PI * r * h;
            return fair(v) && drawable(2 * r, h) ? { clue: `The water tank has a base but no top. Find the area of metal used to make it${near(v)}.`, ...measured(v, 1, 'm²'), worked: `The base is $\\pi \\times ${r}^2$. The side is $2 \\times \\pi \\times ${r} \\times ${h}$. $\\pi \\times ${r}^2 + 2 \\times \\pi \\times ${r} \\times ${h} ${is(v)}$`, diagram: solid('cylinder', { r, h }, 'm', { open: true }) } : null;
        },
        function walls(rng) {
            const l = ri(rng, 4, 9), w = ri(rng, 3, l), h = rc(rng, [2.4, 2.5, 3]), g = ri(rng, 3, 8); const a = tidy(2 * h * (l + w) - g);
            return { clue: `A room is ${n(l)} m long, ${n(w)} m wide and ${n(h)} m high. Doors and windows take up ${n(g)} m² of the walls. Find the area of wall to paint.`, ...amount(a, ' m²'), worked: `The four walls are $2 \\times (${l} + ${w}) \\times ${h} = ${tidy(a + g)}$ m². $${tidy(a + g)} - ${g} = ${a}$` };
        },
        function trough(rng) {
            const h = 4, k = rc(rng, [1, 2]), b = ri(rng, 6, 12), t = b + 6 * k, L = ri(rng, 14, 30), v = (b + t) * h * k + (b + t + 10 * k) * L;
            return drawable(t, L, h * k * 2) ? { clue: `The ends of this prism are trapeziums, and each sloping edge is ${n(5 * k)} cm long. Find the surface area.`, ...amount(v, ' cm²'), worked: `The two ends make $(${b} + ${t}) \\times ${h * k} = ${(b + t) * h * k}$. The four sides are $(${b} + ${t} + ${5 * k} + ${5 * k}) \\times ${L} = ${(b + t + 10 * k) * L}$. The total is $${v}$`, diagram: solid('trapezium-prism', { a: t, b, ht: h * k, L }) } : null;
        },
        function drum(rng) {
            const d = 10 * ri(rng, 3, 9), h = 10 * ri(rng, 5, 14), what = rcFresh(rng, ['drum', 'water heater', 'gas bottle'], 's6 drum'), r = d / 200, v = 2 * PI * r * r + 2 * PI * r * h / 100;
            return fair(v, 2) ? { clue: `A closed ${what} is a cylinder ${n(d)} cm wide and ${n(h)} cm high. Find its surface area in square metres${near(v, 2)}.`, ...measured(v, 2, 'm²'), worked: `The radius is $${d / 2}$ cm, or $${r}$ m, and the height is $${h / 100}$ m. $2 \\times \\pi \\times ${r}^2 + 2 \\times \\pi \\times ${r} \\times ${h / 100} ${is(v, 2)}$` } : null;
        },
        function cartons(rng) {
            const l = 5 * ri(rng, 4, 10), w = 5 * ri(rng, 2, 6), h = 5 * ri(rng, 2, 8), k = rc(rng, [20, 25, 40, 50, 100]), a = l * w + 2 * h * (l + w), v = tidy(a * k / 1e4);
            return l > w ? { clue: `A tray with no lid is ${n(l)} cm long, ${n(w)} cm wide and ${n(h)} cm high. Find the area of card, in square metres, needed for ${n(k)} trays. ($1$ m² is $10\\,000$ cm²)`, ...amount(v, ' m²'), worked: `One tray needs $${l} \\times ${w} + 2 \\times ${h} \\times (${l} + ${w}) = ${a}$ cm². $${a} \\times ${k} = ${a * k}$ cm². $${a * k} \\div 10000 = ${v}$` } : null;
        },
        function wrap(rng) {
            const d = rc(rng, [6, 7, 8, 10, 22]), k = rc(rng, [2, 3, 4]), v = k * PI * d * d;
            return fair(v) ? { clue: `Each of ${n(k)} balls is ${n(d)} cm wide. Find the total area of their surfaces${near(v)}.`, ...measured(v, 1, 'cm²'), worked: `The radius is $${d} \\div 2 = ${d / 2}$ cm. $${k} \\times 4 \\times \\pi \\times ${d / 2}^2 ${is(v)}$` } : null;
        },
    ],
    Hard: [
        function silo(rng) {
            const r = ri(rng, 2, 6), h = ri(rng, 4, 14), v = 2 * PI * r * h + 2 * PI * r * r;
            return fair(v) && drawable(2 * r, h) ? { clue: `A silo is a cylinder with a hemisphere on top. The outside is painted, but not the base. Find the painted area${near(v)}.`, ...measured(v, 1, 'm²'), worked: `The side is $2 \\times \\pi \\times ${r} \\times ${h}$. The top is $2 \\times \\pi \\times ${r}^2$. $2 \\times \\pi \\times ${r} \\times ${h} + 2 \\times \\pi \\times ${r}^2 ${is(v)}$`, diagram: round3([{ kind: 'cylinder', r, h }, { kind: 'hemisphere', r, show: { r: null } }], 'm') } : null;
        },
        function capsule(rng) {
            const r = ri(rng, 2, 6), h = ri(rng, 6, 18), v = 2 * PI * r * h + 4 * PI * r * r;
            return fair(v) && drawable(2 * r, h) ? { clue: `A capsule is a cylinder ${n(h)} mm long with a hemisphere on each end. Its radius is ${n(r)} mm. Find its surface area${near(v)}.`, ...measured(v, 1, 'mm²'), worked: `The two ends make a sphere: $4 \\times \\pi \\times ${r}^2$. The side is $2 \\times \\pi \\times ${r} \\times ${h}$. $4 \\times \\pi \\times ${r}^2 + 2 \\times \\pi \\times ${r} \\times ${h} ${is(v)}$` } : null;
        },
        function sphereBack(rng) {
            const r = ri(rng, 6, 40) / 2, A = round(4 * PI * r * r, 0), v = Math.sqrt(A / 4 / PI);
            return fair(v) ? { clue: `The surface area of a ball is ${n(A)} cm². Find its radius, to {{constraint:1 decimal place}}.`, answer: about(v), answerDisplay: `$${about(v)}$ cm`, worked: `$4 \\times \\pi \\times r^2 = ${A}$. $r^2 = ${A} \\div (4 \\times \\pi) \\approx ${round(A / 4 / PI, 3)}$. $r = \\sqrt{${A} \\div (4 \\times \\pi)} \\approx ${about(v)}$` } : null;
        },
        function cubeBack(rng) {
            const e = ri(rng, 5, 24), A = 6 * e * e;
            return { clue: `A cube has a surface area of ${n(A)} cm². Find its volume.`, ...amount(e ** 3, ' cm³'), worked: `Each face is $${A} \\div 6 = ${e * e}$ cm². Each edge is $\\sqrt{${e * e}} = ${e}$ cm. $${e}^3 = ${e ** 3}$` };
        },
        function paint(rng) {
            const r = ri(rng, 3, 8), h = ri(rng, 4, 12), cover = rc(rng, [12, 14, 16]), litres = rc(rng, [4, 10]), a = PI * r * r + 2 * PI * r * h, t = a / cover / litres, k = Math.ceil(t);
            if (k - t < 0.05 || k - t > 0.95 || k < 2) return null;
            return { clue: `The top and side of a closed tank, ${n(r)} m in radius and ${n(h)} m high, are painted. One litre covers ${n(cover)} m², and paint comes in ${n(litres)} L tins. How many tins are needed?`, ...amount(k, ' tins'), worked: `The area is $\\pi \\times ${r}^2 + 2 \\times \\pi \\times ${r} \\times ${h} \\approx ${about(a)}$ m². One tin covers $${litres} \\times ${cover} = ${litres * cover}$ m². $${about(a)} \\div ${litres * cover} ${ratio(Number(about(a)), litres * cover)}$ and $${k}$ tins cover it` };
        },
        function heightBack(rng) {
            const l = ri(rng, 5, 14), w = ri(rng, 4, l), h = ri(rng, 3, 18), A = 2 * (l * w + l * h + w * h);
            return { clue: `A closed box has a base ${n(l)} cm by ${n(w)} cm and a surface area of ${n(A)} cm². Find its height.`, ...amount(h, ' cm'), worked: `The top and base make $2 \\times ${l} \\times ${w} = ${2 * l * w}$. The sides are $${A} - ${2 * l * w} = ${A - 2 * l * w}$. $${A - 2 * l * w} \\div (2 \\times (${l} + ${w})) = ${h}$` };
        },
        function podium(rng) {
            const l1 = 2 * ri(rng, 4, 7), l2 = l1 / 2, w = ri(rng, 4, 8), h1 = ri(rng, 3, 6), h2 = ri(rng, 3, 6), end = l1 * h1 + l2 * h2, per = 2 * (l1 + h1 + h2), v = 2 * end + per * w;
            return { clue: 'Find the surface area of this solid, with its base.', ...amount(v, ' cm²'), worked: `The front and back are $2 \\times (${l1} \\times ${h1} + ${l2} \\times ${h2}) = ${2 * end}$. The rest go round $2 \\times (${l1} + ${h1 + h2}) = ${per}$ cm. $${2 * end} + ${per} \\times ${w} = ${v}$`, diagram: solid('steps', { l1, h1, l2, h2, w }) };
        },
        function joinedCost(rng) {
            const e = rc(rng, [10, 20, 30, 40]), k = rc(rng, [2, 3, 4]), p = rc(rng, [2, 3, 5]), a = (4 * k + 2) * e * e, v = tidy(a * p / 1e4);
            return v >= 1 && Number.isInteger(tidy(v * 100)) ? { clue: `${k === 2 ? 'Two' : k === 3 ? 'Three' : 'Four'} cubes with edges of ${n(e)} cm are glued together in a row. The outside is covered in paper that costs ${n(p)} cents per $100$ cm². Find the cost.`, ...cashAnswer(v), worked: `The faces left outside are $4 \\times ${k} + 2 = ${4 * k + 2}$. Their area is $${4 * k + 2} \\times ${e}^2 = ${a}$ cm². $${a} \\div 100 \\times ${p} = ${tidy(v * 100)}$ cents, which is $${cashTex(v)}$` } : null;
        },
    ],
};

const LITRES = '($1$ m³ holds $1\\,000$ L)', MLS = '($1$ cm³ holds $1$ mL)';
export const VOLUME = {
    Easy: [
        function cylinder(rng) {
            const r = ri(rng, 3, 10), h = ri(rng, 6, 22), v = PI * r * r * h;
            return fair(v) && drawable(2 * r, h) ? { clue: `Find the volume of the cylinder${near(v)}.`, ...measured(v, 1, 'cm³'), worked: `$\\pi \\times ${r}^2 \\times ${h} ${is(v)}$`, diagram: solid('cylinder', { r, h }) } : null;
        },
        function cone(rng) {
            const r = ri(rng, 3, 10), h = ri(rng, 6, 20), v = PI * r * r * h / 3;
            return fair(v) && drawable(2 * r, h) ? { clue: `Find the volume of the cone${near(v)}.`, ...measured(v, 1, 'cm³'), worked: `$\\pi \\times ${r}^2 \\times ${h} \\div 3 ${is(v)}$`, diagram: solid('cone', { r, h }) } : null;
        },
        function sphere(rng) {
            const [what, u, lo, hi, s] = rcFresh(rng, [['ball', 'cm', 3, 12, 0.5], ['balloon', 'cm', 10, 16, 1], ['tank', 'm', 1.5, 6, 0.5], ['bead', 'mm', 3, 8, 1]], 's6 ball vol'), r = step(rng, lo, hi, s), v = 4 / 3 * PI * r ** 3;
            return fair(v) ? { clue: `A ${what} is a sphere with a radius of ${n(r)} ${u}. Find its volume${near(v)}.`, ...measured(v, 1, `${u}³`), worked: `$\\frac{4}{3} \\times \\pi \\times ${r}^3 ${is(v)}$` } : null;
        },
        function pyramid(rng) {
            const s = ri(rng, 6, 20), h = ri(rng, 6, 21), v = s * s * h / 3;
            return Number.isInteger(v) && drawable(s, h) ? { clue: 'The pyramid has a square base. Find its volume.', ...amount(v, ' cm³'), worked: `$${s}^2 \\times ${h} \\div 3 = ${v}$`, diagram: solid('pyramid', { s, h }) } : null;
        },
        function triPrism(rng) {
            const b = ri(rng, 5, 16), ht = ri(rng, 4, 14), L = ri(rng, 8, 26), v = b * ht * L / 2;
            return drawable(b, ht, L) ? { clue: 'Find the volume of the triangular prism.', ...amount(v, ' cm³'), worked: `The triangle is $\\frac{1}{2} \\times ${b} \\times ${ht} = ${b * ht / 2}$ cm². $${b * ht / 2} \\times ${L} = ${v}$`, diagram: solid('tri-prism', { b, ht, L }) } : null;
        },
        function endArea(rng) {
            const [what, u, lo, hi, a, b] = rcFresh(rng, [['steel beam', 'cm', 40, 120, 200, 600], ['tunnel', 'm', 12, 40, 50, 400], ['wooden post', 'cm', 60, 150, 100, 240], ['gutter', 'cm', 60, 120, 200, 500]], 's6 end'), A = step(rng, lo, hi, 2), L = step(rng, a, b, 10);
            return { clue: `The end of a ${what} has an area of ${n(A)} ${u}², and the ${what.split(' ').pop()} is ${n(L)} ${u} long. Find its volume.`, ...amount(A * L, ` ${u}³`), worked: `$${A} \\times ${L} = ${A * L}$` };
        },
        function boxCapacity(rng) {
            const l = 5 * ri(rng, 6, 16), w = 5 * ri(rng, 4, 8), h = 5 * ri(rng, 4, 10), v = l * w * h / 1000;
            return { clue: `A fish tank is ${n(l)} cm by ${n(w)} cm by ${n(h)} cm. How many litres does it hold? ($1$ L is $1\\,000$ cm³)`, ...amount(v, ' L'), worked: `$${l} \\times ${w} \\times ${h} = ${l * w * h}$ cm³. $${l * w * h} \\div 1000 = ${v}$` };
        },
    ],
    Medium: [
        function tankLitres(rng) {
            const r = step(rng, 0.8, 3, 0.1), h = step(rng, 1.2, 3.6, 0.2), v = PI * r * r * h * 1000;
            return fair(v, 0) && drawable(2 * r, h) ? { clue: `How many litres does this water tank hold${near(v, 0)}? ${LITRES}`, ...measured(v, 0, 'L'), worked: `$\\pi \\times ${r}^2 \\times ${h} \\approx ${round(v / 1000, 4)}$ m³. $\\pi \\times ${r}^2 \\times ${h} \\times 1000 ${is(v, 0)}$`, diagram: solid('cylinder', { r, h }, 'm') } : null;
        },
        function bowl(rng) {
            const r = ri(rng, 4, 15), v = 2 / 3 * PI * r ** 3;
            return fair(v, 0) ? { clue: `A bowl is a hemisphere with a radius of ${n(r)} cm. How many millilitres does it hold${near(v, 0)}? ${MLS}`, ...measured(v, 0, 'mL'), worked: `Half of a sphere is $\\frac{2}{3} \\times \\pi \\times ${r}^3 ${is(v, 0)}$ cm³` } : null;
        },
        function pool(rng) {
            const a = step(rng, 1, 1.4, 0.2), b = step(rng, 1.8, 2.6, 0.2), L = rc(rng, [10, 15, 20, 25]), w = ri(rng, 4, 10), v = tidy((a + b) / 2 * L * w);
            return { clue: `A pool is ${n(L)} m long and ${n(w)} m wide. Its depth goes evenly from ${n(a)} m to ${n(b)} m. How many kilolitres does it hold? ($1$ m³ holds $1$ kL)`, ...amount(v, ' kL'), worked: `The side is a trapezium of $\\frac{1}{2} \\times (${a} + ${b}) \\times ${L} = ${tidy((a + b) / 2 * L)}$ m². $${tidy((a + b) / 2 * L)} \\times ${w} = ${v}$ m³` };
        },
        function hole(rng) {
            const s = ri(rng, 6, 14), L = ri(rng, 8, 24), r = ri(rng, 1, Math.floor(s / 2) - 1), v = (s * s - PI * r * r) * L;
            return fair(v) ? { clue: `A block of wood is ${n(s)} cm by ${n(s)} cm by ${n(L)} cm. A hole with a radius of ${n(r)} cm is drilled through its whole length. Find the volume of wood left${near(v)}.`, ...measured(v, 1, 'cm³'), worked: `The end has an area of $${s}^2 - \\pi \\times ${r}^2 \\approx ${round(s * s - PI * r * r, 3)}$ cm². $(${s}^2 - \\pi \\times ${r}^2) \\times ${L} ${is(v)}$` } : null;
        },
        function heightBack(rng) {
            const r = ri(rng, 3, 12), L = ri(rng, 1, 6), v = L * 1000 / (PI * r * r);
            return fair(v) && v > 5 && v < 60 ? { clue: `A cylinder with a radius of ${n(r)} cm has to hold ${n(L)} L. Find its height${near(v)}. ($1$ L is $1\\,000$ cm³)`, ...measured(v, 1, 'cm'), worked: `The volume is $${L} \\times 1000 = ${L * 1000}$ cm³. $${L * 1000} \\div (\\pi \\times ${r}^2) ${is(v)}$` } : null;
        },
        function rectPyramid(rng) {
            const l = ri(rng, 6, 18), w = ri(rng, 4, l - 1), h = ri(rng, 6, 18), v = l * w * h / 3, u = rcFresh(rng, ['tent', 'roof', 'monument'], 's6 pyr');
            return Number.isInteger(v) ? { clue: `A ${u} is a pyramid on a rectangular base of ${n(l)} m by ${n(w)} m. It is ${n(h)} m high. Find its volume.`, ...amount(v, ' m³'), worked: `The base is $${l} \\times ${w} = ${l * w}$ m². $${l * w} \\times ${h} \\div 3 = ${v}$` } : null;
        },
        function pencil(rng) {
            const r = ri(rng, 2, 6), h = ri(rng, 6, 16), c = ri(rng, 3, 9), v = PI * r * r * h + PI * r * r * c / 3;
            return fair(v) && drawable(2 * r, h + c) && h / c < 3 ? { clue: `The solid is a cylinder with a cone on top. Find its volume${near(v)}.`, ...measured(v, 1, 'cm³'), worked: `The cylinder is $\\pi \\times ${r}^2 \\times ${h}$. The cone is $\\pi \\times ${r}^2 \\times ${c} \\div 3$. $\\pi \\times ${r}^2 \\times ${h} + \\pi \\times ${r}^2 \\times ${c} \\div 3 ${is(v)}$`, diagram: round3([{ kind: 'cylinder', r, h }, { kind: 'cone', r, h: c, show: { r: null } }]) } : null;
        },
    ],
    Hard: [
        function siloCapacity(rng) {
            const r = ri(rng, 2, 5), h = ri(rng, 5, 12), v = PI * r * r * h + 2 / 3 * PI * r ** 3;
            return fair(v) && drawable(2 * r, h) ? { clue: `A silo is a cylinder with a hemisphere on top. Find its volume${near(v)}.`, ...measured(v, 1, 'm³'), worked: `The cylinder is $\\pi \\times ${r}^2 \\times ${h}$. The hemisphere is $\\frac{2}{3} \\times \\pi \\times ${r}^3$. $\\pi \\times ${r}^2 \\times ${h} + \\frac{2}{3} \\times \\pi \\times ${r}^3 ${is(v)}$`, diagram: round3([{ kind: 'cylinder', r, h }, { kind: 'hemisphere', r, show: { r: null } }], 'm') } : null;
        },
        function slant(rng) {
            const [a, b, c] = rcFresh(rng, TRIPLES, 's6 slant'), k = c > 9 ? 1 : ri(rng, 1, 4), r = a * k, h = b * k, v = PI * r * r * h / 3;
            return fair(v) && drawable(2 * r, h) ? { clue: `Find the volume of the cone${near(v)}.`, ...measured(v, 1, 'cm³'), worked: `The height is $\\sqrt{${c * k}^2 - ${r}^2} = ${h}$ cm. $\\pi \\times ${r}^2 \\times ${h} \\div 3 ${is(v)}$`, diagram: solid('cone', { r, sl: c * k }) } : null;
        },
        function balls(rng) {
            const r = ri(rng, 3, 6), k = rc(rng, [2, 3, 4]), v = PI * r * r * 2 * r * k - k * 4 / 3 * PI * r ** 3;
            return fair(v) ? { clue: `${k === 2 ? 'Two' : k === 3 ? 'Three' : 'Four'} balls, each with a radius of ${n(r)} cm, just fit in a cylinder, one on top of another. Find the volume of the empty space${near(v)}.`, ...measured(v, 1, 'cm³'), worked: `The cylinder is ${n(2 * r * k)} cm high: $\\pi \\times ${r}^2 \\times ${2 * r * k}$. The balls are $${k} \\times \\frac{4}{3} \\times \\pi \\times ${r}^3$. $\\pi \\times ${r}^2 \\times ${2 * r * k} - ${k} \\times \\frac{4}{3} \\times \\pi \\times ${r}^3 ${is(v)}$` } : null;
        },
        function rise(rng) {
            const l = 5 * ri(rng, 6, 12), w = 5 * ri(rng, 4, 6), up = rc(rng, [0.5, 1, 1.5, 2]), V = tidy(l * w * up), what = rcFresh(rng, ['stones', 'gravel', 'marbles'], 's6 rise');
            return { clue: `A tank has a base ${n(l)} cm by ${n(w)} cm and is part full of water. When ${what} with a volume of ${n(V)} cm³ go in, they are covered and nothing spills. How far does the water rise?`, ...amount(up, ' cm'), worked: `The base is $${l} \\times ${w} = ${l * w}$ cm². $${V} \\div ${l * w} = ${up}$` };
        },
        function fillTime(rng) {
            const l = ri(rng, 6, 12), w = ri(rng, 3, 6), d = rc(rng, [1.2, 1.5, 1.8, 2]), rate = rc(rng, [20, 25, 30, 40, 50]), v = tidy(l * w * d * 1000 / rate / 60);
            return tidy(v * 2) % 1 === 0 ? { clue: `A pool is ${n(l)} m by ${n(w)} m and ${n(d)} m deep. It is filled at ${n(rate)} L a minute. How many hours does it take? ${LITRES}`, ...amount(v, ' hours'), worked: `The volume is $${l} \\times ${w} \\times ${d} = ${tidy(l * w * d)}$ m³, or $${tidy(l * w * d * 1000)}$ L. $${tidy(l * w * d * 1000)} \\div ${rate} = ${tidy(v * 60)}$ minutes. $${tidy(v * 60)} \\div 60 = ${v}$` } : null;
        },
        function cups(rng) {
            const R = ri(rng, 8, 14), H = ri(rng, 15, 30), r = ri(rng, 3, 4), h = ri(rng, 8, 12), t = R * R * H * 3 / (r * r * h), k = Math.floor(t + 1e-9);
            if (t - k < 0.05 && t - k > 1e-9 || t - k > 0.95 || Math.abs(t - k) < 1e-9) return null;
            return { clue: `A full cylinder of juice has a radius of ${n(R)} cm and a height of ${n(H)} cm. It is poured into cone-shaped cups with a radius of ${n(r)} cm and a height of ${n(h)} cm. How many cups can be filled?`, ...amount(k, ' cups'), worked: `The juice is $\\pi \\times ${R}^2 \\times ${H} \\approx ${about(PI * R * R * H)}$ cm³. Each cup is $\\pi \\times ${r}^2 \\times ${h} \\div 3 \\approx ${about(PI * r * r * h / 3)}$ cm³. $${about(PI * R * R * H)} \\div ${about(PI * r * r * h / 3)} ${ratio(Number(about(PI * R * R * H)), Number(about(PI * r * r * h / 3)))}$ and only $${k}$ are full` };
        },
        function pipe(rng) {
            const R = ri(rng, 4, 12), r = R - ri(rng, 1, 2), L = 10 * ri(rng, 5, 20), g = rc(rng, [[8, 'steel'], [9, 'copper'], [2.5, 'concrete'], [2.7, 'aluminium']]), v = PI * (R * R - r * r) * L * g[0] / 1000;
            return fair(v) ? { clue: `A pipe made of ${g[1]} is ${n(L)} cm long. Its outside radius is ${n(R)} cm and its inside radius is ${n(r)} cm. Each cm³ has a mass of ${n(g[0])} g. Find the mass of the pipe in kilograms${near(v)}.`, ...measured(v, 1, 'kg'), worked: `The end is $\\pi \\times ${R}^2 - \\pi \\times ${r}^2 = ${R * R - r * r} \\times \\pi$ cm². The mass in grams is $${R * R - r * r} \\times \\pi \\times ${L} \\times ${g[0]}$. $${R * R - r * r} \\times \\pi \\times ${L} \\times ${g[0]} \\div 1000 ${is(v)}$` } : null;
        },
        function radiusBack(rng) {
            const L = ri(rng, 1, 9), h = ri(rng, 10, 30), v = Math.sqrt(L * 1000 / PI / h);
            return fair(v) ? { clue: `A cylinder has to be ${n(h)} cm high and hold ${n(L)} L. Find its radius${near(v)}. ($1$ L is $1\\,000$ cm³)`, ...measured(v, 1, 'cm'), worked: `$\\pi \\times r^2 \\times ${h} = ${L * 1000}$. $r^2 = ${L * 1000} \\div (\\pi \\times ${h}) \\approx ${round(L * 1000 / PI / h, 3)}$. $r = \\sqrt{${L * 1000} \\div (\\pi \\times ${h})} ${is(v)}$` } : null;
        },
    ],
};
