// generators/exam/compound.js — compound (composite) shapes: 'composite-perimeter' (Length, Stage 4,
// MA4-LEN-C-01) and 'composite-area' (Area, both stages, MA4-ARE-C-01 / MA5-ARE-C-01).
// The measurements are read from the diagram, so the clue seldom repeats them.
//   Easy   — every length needed is labelled: add the sides, or two areas split by a dashed line
//   Medium — a length has to be found first, or one part is a semicircle, a quadrant or a circle
//   Hard   — a reverse question, a cost, Pythagoras' theorem, exact values, or several arcs

import { ri, rc, fixedHU } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';
import { straight, mirrored, gable, capped, sectorShape, quarterCuts, holed, ring } from '../shared/compoundShapes.js';

const PI = Math.PI, DP1 = 'correct to 1 decimal place';
const attempt = firstOf(40);
const coin = (rng) => rng() < 0.5;
const flip = (rng, d) => mirrored(d, coin(rng), coin(rng));
const whole = (v, unit) => ({ answer: String(v), answerDisplay: `$${grp(v)}$ ${unit}` });
const rounded = (v, unit) => { const s = fixedHU(v, 1); return { answer: s, answerDisplay: `$${s}$ ${unit}` }; };
// Isosceles triangles with whole-number measurements: [base, height, slope].
const GABLES = [[6, 4, 5], [8, 3, 5], [12, 8, 10], [16, 6, 10], [10, 12, 13], [24, 5, 13], [18, 12, 15], [24, 9, 15]];

// Straight-sided shapes: random measurements, the full perimeter and area, and the side labels to
// show when `short` leaves out the ones that can be worked out from the rest.
function drawStraight(rng, u, { short = false, kinds = ['L', 'T', 'U'], names, extra } = {}) {
    const kind = rc(rng, kinds);
    if (kind === 'L') {
        const W = ri(rng, 6, 16), H = ri(rng, 5, 13), p = ri(rng, 2, W - 2), q = ri(rng, 2, H - 2), d = { W, H, p, q };
        return { kind, ...d, sides: [W, H - q, p, q, W - p, H], area: W * H - p * q, per: 2 * (W + H),
            diagram: flip(rng, straight('L', d, u, short ? [0, 1, 4, 5] : undefined, names, extra)) };
    }
    const p = kind === 'U' ? ri(rng, 4, 9) : ri(rng, 3, 6), a = ri(rng, 3, 6), b = ri(rng, 3, 6), W = a + p + b, H = ri(rng, 7, 12), q = ri(rng, 3, H - 3), d = { W, H, p, q, a };
    if (kind === 'T') {
        return { kind, ...d, b, sides: [a, q, p, q, b, H - q, W, H - q], area: W * (H - q) + p * q, per: 2 * (W + H),
            diagram: flip(rng, straight('T', d, u, short ? [1, 2, 6, 7] : undefined, names)) };
    }
    // both sides of the notch are labelled inside it, so it must be wide enough to hold them
    if (!short && p * Math.min(168 / W, 112 / H) < 66) return null;
    return { kind, ...d, b, sides: [W, H, b, q, p, q, a, H], area: W * H - p * q, per: 2 * (W + H) + 2 * q,
        diagram: flip(rng, straight('U', d, u, short ? [0, 1, 3, 4] : undefined, names)) };
}

// ── Perimeter ────────────────────────────────────────────────────────────────
function easySides(rng) {
    const u = rc(rng, ['cm', 'm']), s = drawStraight(rng, u);
    if (!s) return null;
    return {
        clue: rc(rng, u === 'm' ? [
            'A garden bed has this shape. How many metres of edging go all the way around it?',
            'This is the plan of a paddock. Find the total length of its fence.',
            'Find the perimeter of the floor in this plan.',
            'Mia walks once around the edge of this playground. How far does she walk?',
            'A fence is built along every side of this yard. How long is the fence?',
        ] : [
            'Find the perimeter of this composite shape.',
            'Add the side lengths to find the perimeter of this shape.',
            'Ribbon is glued around the outside of this shape. How much ribbon is needed?',
            'Every side of this shape is labelled. What is its perimeter?',
            'How long is the boundary of this shape?',
        ]),
        ...whole(s.per, u), worked: `$${s.sides.join(' + ')} = ${s.per}$ ${u}`, diagram: s.diagram,
    };
}

function easyGable(rng) {
    const [base, t, slope] = rc(rng, GABLES.slice(0, 5)), H = ri(rng, 4, 12), per = base + 2 * H + 2 * slope;
    return {
        clue: rc(rng, [
            'A triangle sits on top of a rectangle. Find the perimeter of the whole shape. The dashed line is not part of it.',
            'The dashed line shows where a triangle joins a rectangle. Find the perimeter of the composite shape.',
            'Find the distance around the outside of this shape.',
            'Find the perimeter of this five-sided shape.',
            'This badge has five sides. How long is the braid around its edge?',
        ]),
        ...whole(per, 'cm'), worked: `$${base} + ${H} + ${slope} + ${slope} + ${H} = ${per}$ cm`,
        diagram: gable({ W: base, H, t }, 'cm'),
    };
}

function medMissing(rng) {
    const u = rc(rng, ['cm', 'm']), s = drawStraight(rng, u, { short: true });
    const { kind, W, H, p, q } = s;
    const worked = kind === 'L' ? `The missing sides are $${W} - ${W - p} = ${p}$ ${u} and $${H} - ${H - q} = ${q}$ ${u}. Perimeter $= ${s.sides.join(' + ')} = ${s.per}$ ${u}.`
        : kind === 'T' ? `The two short sides under the bar add to $${W} - ${p} = ${W - p}$ ${u}. Perimeter $= ${W} + 2 \\times ${H - q} + ${W - p} + 2 \\times ${q} + ${p} = ${s.per}$ ${u}.`
            : `The two short sides at the top add to $${W} - ${p} = ${W - p}$ ${u}. Perimeter $= ${W} + 2 \\times ${H} + ${W - p} + 2 \\times ${q} + ${p} = ${s.per}$ ${u}.`;
    return {
        clue: rc(rng, [
            'Some side lengths are missing from this shape. Work them out, then find the perimeter.',
            'Not every side is labelled. Find the perimeter of the shape.',
            u === 'm' ? 'A builder needs skirting board along every wall of a room with this floor plan. How many metres are needed?' : 'A piece of wire is bent to make this shape. How long is the wire?',
            'All the corners of this shape are right angles. Find its perimeter.',
        ]),
        ...whole(s.per, u), worked, diagram: s.diagram,
    };
}

function medCapped(rng) {
    const D = ri(rng, 4, 14), L = ri(rng, Math.max(5, D - 2), 20), per = 2 * L + D + PI * D / 2, r = rounded(per, 'cm');
    return {
        clue: rc(rng, [
            `A semicircle is joined to one end of a rectangle. Find the perimeter of the shape, ${DP1}.`,
            `The curved end of this shape is a semicircle. Find the distance around the shape, ${DP1}.`,
            `Find the perimeter of this composite shape, ${DP1}. Do not count the dashed line.`,
        ]),
        ...r, worked: `Three sides: $2 \\times ${L} + ${D} = ${2 * L + D}$ cm. Arc: $\\frac{1}{2} \\times \\pi \\times ${D}$ cm. Total: $${2 * L + D} + ${D / 2}\\pi = ${r.answer}$ cm, to 1 d.p.`,
        diagram: mirrored(capped({ L, D }, 'cm'), coin(rng), false),
    };
}

function medSector(rng) {
    const half = coin(rng), r = ri(rng, 3, 20), per = half ? PI * r + 2 * r : PI * r / 2 + 2 * r, a = rounded(per, 'cm'), name = half ? 'semicircle' : 'quadrant';
    return {
        clue: rc(rng, [
            `Find the perimeter of this ${name}, ${DP1}.`,
            `A tile is a ${name}. Find the distance around its edge, ${DP1}.`,
            `Find the length of the curved side of this ${name}, then its whole perimeter, ${DP1}.`,
        ]),
        ...a, worked: half
            ? `Arc: $\\frac{1}{2} \\times \\pi \\times ${2 * r}$ cm. Straight side: $${2 * r}$ cm. Perimeter $= ${r}\\pi + ${2 * r} = ${a.answer}$ cm, to 1 d.p.`
            : `Arc: $\\frac{1}{4} \\times 2 \\times \\pi \\times ${r}$ cm. Straight sides: $2 \\times ${r} = ${2 * r}$ cm. Perimeter $= ${r / 2}\\pi + ${2 * r} = ${a.answer}$ cm, to 1 d.p.`,
        diagram: mirrored(sectorShape(half ? 'half' : 'quadrant', r, 'cm'), !half && coin(rng), false),
    };
}

function hardTrack(rng) {
    const L = 5 * ri(rng, 10, 24), D = 2 * ri(rng, 15, 35), laps = ri(rng, 2, 6), lap = 2 * L + PI * D, a = rounded(lap * laps, 'm');
    if (D > L) return null;
    return {
        clue: rc(rng, [
            `A running track has two straight sides and two semicircular ends. How far does a student run in $${laps}$ laps, ${DP1}?`,
            `The inside edge of a cycling track is made from two straights and two semicircles. Find the length of $${laps}$ laps, ${DP1}.`,
        ]),
        ...a, worked: `The two ends make a whole circle. One lap: $2 \\times ${L} + \\pi \\times ${D}$ m. $${laps}$ laps: $${laps} \\times (${2 * L} + ${D}\\pi) = ${a.answer}$ m, to 1 d.p.`,
        diagram: capped({ L, D }, 'm', { both: true }),
    };
}

function hardExact(rng) {
    const r = ri(rng, 2, 8), D = 2 * r, L = ri(rng, D + 1, D + 12), cut = coin(rng), n = 2 * L + D;
    return {
        clue: cut ? rc(rng, [
            'A semicircle is cut from one end of a rectangle. Find the exact perimeter of the shape that is left, in terms of $\\pi$.',
            'A semicircular bite is taken out of a rectangle. Write the exact perimeter of the shape in terms of $\\pi$.',
        ]) : rc(rng, [
            'One end of this shape is a semicircle. Find its exact perimeter in terms of $\\pi$.',
            'Give the exact perimeter of this shape. Leave $\\pi$ in your answer.',
        ]),
        answer: `${n} + ${r}π`, answerDisplay: `$${n} + ${r}\\pi$ cm`,
        worked: `Straight sides: $2 \\times ${L} + ${D} = ${n}$ cm. Arc: $\\frac{1}{2} \\times \\pi \\times ${D} = ${r}\\pi$ cm. Perimeter $= ${n} + ${r}\\pi$ cm.`,
        diagram: mirrored(capped({ L, D }, 'cm', { cut, split: false }), coin(rng), false),
    };
}

function hardReverse(rng) {
    const u = 'm', W = ri(rng, 6, 16), H = ri(rng, 6, 14), p = ri(rng, 2, W - 2), q = ri(rng, 2, H - 2), per = 2 * (W + H);
    return {
        clue: rc(rng, [
            `The perimeter of this shape is $${per}$ m. Find the length marked $x$.`,
            `It takes $${per}$ m of fencing to go around this yard. How long is the side marked $x$?`,
        ]),
        answer: String(H), answerDisplay: `$x = ${H}$ m`,
        worked: `The sides facing left and the sides facing right each add to $x$ m, so the perimeter is $2 \\times ${W} + 2x = ${per}$. Then $2x = ${per - 2 * W}$ and $x = ${H}$.`,
        diagram: flip(rng, straight('L', { W, H, p, q }, u, [0, 1, 4, 5], { 5: 'x' })),
    };
}

function hardCost(rng) {
    const s = drawStraight(rng, 'm', { short: true, kinds: ['U', 'U', 'L'] }), rate = rc(rng, [15, 18, 24, 25, 35, 45]), cost = s.per * rate;
    return {
        clue: rc(rng, [
            `Fencing costs $\\$${rate}$ per metre. Find the cost of a fence all the way around this yard.`,
            `A garden bed with this shape is edged with timber that costs $\\$${rate}$ per metre. How much does the edging cost?`,
        ]),
        answer: String(cost), answerDisplay: `$\\$${grp(cost)}$`,
        worked: s.kind === 'U'
            ? `Across: $2 \\times ${s.W}$ m. Up and down: $2 \\times ${s.H} + 2 \\times ${s.q}$ m. Perimeter $= ${s.per}$ m. Cost: $${s.per} \\times ${rate} = \\$${grp(cost)}$.`
            : `The missing sides are $${s.p}$ m and $${s.q}$ m, so the perimeter is $${s.sides.join(' + ')} = ${s.per}$ m. Cost: $${s.per} \\times ${rate} = \\$${grp(cost)}$.`,
        diagram: s.diagram,
    };
}

function hardPythagoras(rng) {
    const [base, t, slope] = rc(rng, GABLES), H = ri(rng, 4, 15), per = base + 2 * H + 2 * slope;
    return {
        clue: rc(rng, [
            'An isosceles triangle sits on a rectangle. Use Pythagoras\' theorem to find the sloping sides, then find the perimeter of the shape.',
            'The two sloping sides of this shape are equal. Find its perimeter.',
        ]),
        ...whole(per, 'm'),
        worked: `Half the base is $${base / 2}$ m, so each slope is $\\sqrt{${base / 2}^2 + ${t}^2} = ${slope}$ m. Perimeter $= ${base} + 2 \\times ${H} + 2 \\times ${slope} = ${per}$ m.`,
        diagram: gable({ W: base, H, t }, 'm', { show: [0, 1], height: `${t} m` }),
    };
}

function hardQuarters(rng) {
    const r = ri(rng, 2, 6), S = 2 * r + ri(rng, 3, 12), per = 4 * (S - 2 * r) + 2 * PI * r, a = rounded(per, 'cm');
    return {
        clue: rc(rng, [
            `A quarter circle is cut from each corner of a square. Find the perimeter of the shape that is left, ${DP1}.`,
            `This tile is a square with four equal quarter circles removed. Find the distance around its edge, ${DP1}.`,
        ]),
        ...a, worked: `Each straight side is $${S} - 2 \\times ${r} = ${S - 2 * r}$ cm. The four arcs make a circle: $2 \\times \\pi \\times ${r}$ cm. Perimeter $= 4 \\times ${S - 2 * r} + ${2 * r}\\pi = ${a.answer}$ cm, to 1 d.p.`,
        diagram: quarterCuts({ S, r }, 'cm'),
    };
}

// ── Area ─────────────────────────────────────────────────────────────────────
function easySplit(rng) {
    const u = rc(rng, ['cm', 'm']), kind = rc(rng, ['L', 'L', 'T']);
    let diagram, A, B, area;
    if (kind === 'L') {
        const W = ri(rng, 6, 14), H = ri(rng, 6, 12), p = ri(rng, 2, W - 3), q = ri(rng, 2, H - 3);
        diagram = straight('L', { W, H, p, q }, u, [0, 1, 3, 4], undefined, { splits: [[[0, H - q], [W - p, H - q]]] });
        [A, B] = [[W, H - q], [W - p, q]];
    } else {
        const p = ri(rng, 2, 5), a = ri(rng, 2, 5), W = p + 2 * a, h = ri(rng, 2, 5), q = ri(rng, 3, 8);
        diagram = straight('T', { W, H: h + q, p, q, a }, u, [1, 2, 6, 7], undefined, { splits: [[[a, q], [a + p, q]]] });
        [A, B] = [[W, h], [p, q]];
    }
    area = A[0] * A[1] + B[0] * B[1];
    return {
        clue: rc(rng, [
            'The dashed line splits this shape into two rectangles. Find the total area.',
            'Find the area of each rectangle, then add them to find the area of the whole shape.',
            ...(u === 'm' ? ['A floor is made of two rectangles, as shown. Find its area.', 'Turf is laid in two rectangles, as shown. How many square metres of turf are used?']
                : ['Find the area of this composite shape.', 'Two rectangular cards are joined along the dashed line. What is the total area?']),
        ]),
        ...whole(area, `${u}²`), worked: `$${A[0]} \\times ${A[1]} + ${B[0]} \\times ${B[1]} = ${A[0] * A[1]} + ${B[0] * B[1]} = ${area}$ ${u}²`,
        diagram: flip(rng, diagram),
    };
}

function easyGableArea(rng) {
    const W = 2 * ri(rng, 2, 7), H = ri(rng, 3, 10), t = ri(rng, 3, 9), R = W * H, T = W * t / 2;
    return {
        clue: rc(rng, [
            'This shape is a triangle on top of a rectangle. Find its area.',
            'Find the area of the rectangle and the area of the triangle, then add them.',
            'The dashed line splits this shape into a rectangle and a triangle. What is the area of the whole shape?',
            'A pocket on a school bag has this shape. How much fabric is in the pocket?',
        ]),
        ...whole(R + T, 'cm²'), worked: `Rectangle: $${W} \\times ${H} = ${R}$ cm². Triangle: $\\frac{1}{2} \\times ${W} \\times ${t} = ${T}$ cm². Total: $${R + T}$ cm².`,
        diagram: gable({ W, H, t }, 'cm', { show: [0, 1], height: `${t} cm` }),
    };
}

function easyFrame(rng) {
    const W = ri(rng, 8, 16), H = ri(rng, 6, 12), w = ri(rng, 4, W - 3), h = ri(rng, 3, H - 3), area = W * H - w * h;
    if (w / W < 0.4 || h / H < 0.4 || W === H) return null;
    return {
        clue: rc(rng, [
            'A rectangle is cut out of a larger rectangle. Find the shaded area.',
            'Subtract the area of the hole to find the shaded area.',
            'A picture frame has this shape. Find the area of the frame.',
            'A window is cut from a sheet of card. How much card is left?',
        ]),
        ...whole(area, 'cm²'), worked: `$${W} \\times ${H} - ${w} \\times ${h} = ${W * H} - ${w * h} = ${area}$ cm²`,
        diagram: holed({ W, H, w, h }, 'cm'),
    };
}

function medStraightArea(rng) {
    const u = rc(rng, ['cm', 'm']), s = drawStraight(rng, u, { short: true }), { kind, W, H, p, q } = s;
    const worked = kind === 'T' ? `Bar: $${W} \\times ${H - q} = ${W * (H - q)}$ ${u}². Stem: $${p} \\times ${q} = ${p * q}$ ${u}². Total: $${s.area}$ ${u}².`
        : kind === 'L' ? `The corner cut out is $${W} - ${W - p} = ${p}$ ${u} by $${H} - ${H - q} = ${q}$ ${u}. Area $= ${W} \\times ${H} - ${p} \\times ${q} = ${s.area}$ ${u}².`
            : `Whole rectangle: $${W} \\times ${H} = ${W * H}$ ${u}². Piece cut out: $${p} \\times ${q} = ${p * q}$ ${u}². Area $= ${W * H} - ${p * q} = ${s.area}$ ${u}².`;
    return {
        clue: rc(rng, [
            'Divide this shape into rectangles, or subtract from a larger one, to find its area.',
            'All the corners of this shape are right angles. Find its area.',
            ...(u === 'm' ? ['This is the floor plan of a room. How many square metres of carpet cover the floor?', 'Concrete is poured to make a slab with this shape. What area does the slab cover?']
                : ['A piece of card has this shape. Find its area.', 'Some side lengths are missing. Work out the ones you need, then find the area of the shape.']),
        ]),
        ...whole(s.area, `${u}²`), worked, diagram: s.diagram,
    };
}

function medCappedArea(rng) {
    const r = ri(rng, 2, 8), D = 2 * r, L = ri(rng, D, D + 12), a = rounded(L * D + PI * r * r / 2, 'cm²');
    return {
        clue: rc(rng, [
            `This shape is a rectangle and a semicircle. Find its area, ${DP1}.`,
            `The curved end of this shape is a semicircle. Find the total area, ${DP1}.`,
            `A table top is a rectangle with a semicircular end. Find its area, ${DP1}.`,
        ]),
        ...a, worked: `The radius is $${D} \\div 2 = ${r}$ cm. Area $= ${L} \\times ${D} + \\frac{1}{2} \\times \\pi \\times ${r}^2 = ${L * D} + ${r * r / 2}\\pi = ${a.answer}$ cm², to 1 d.p.`,
        diagram: mirrored(capped({ L, D }, 'cm'), coin(rng), false),
    };
}

function medHole(rng) {
    const H = ri(rng, 6, 14), W = ri(rng, H, H + 8), r = ri(rng, 2, Math.floor((H - 1) / 2)), a = rounded(W * H - PI * r * r, 'cm²');
    if (r / H < 0.22) return null;
    return {
        clue: rc(rng, [
            `A circle is cut out of a ${W === H ? 'square' : 'rectangle'}. Find the shaded area, ${DP1}.`,
            `A sheet of metal has a circular hole. Find the area of the metal, ${DP1}.`,
            `Find the area of the shape outside the circle, ${DP1}.`,
        ]),
        ...a, worked: `$${W} \\times ${H} - \\pi \\times ${r}^2 = ${W * H} - ${r * r}\\pi = ${a.answer}$ cm², to 1 d.p.`,
        diagram: holed({ W, H, r }, 'cm'),
    };
}

function medGableTotal(rng) {
    const W = 2 * ri(rng, 3, 8), H = ri(rng, 3, 9), t = ri(rng, 3, 8), R = W * H, T = W * t / 2;
    return {
        clue: rc(rng, [
            'The end wall of a barn has this shape. Find its area.',
            'This shape is a rectangle with a triangle on top. The total height is shown. Find its area.',
        ]),
        ...whole(R + T, 'm²'), worked: `The triangle is $${H + t} - ${H} = ${t}$ m high. Area $= ${W} \\times ${H} + \\frac{1}{2} \\times ${W} \\times ${t} = ${R} + ${T} = ${R + T}$ m².`,
        diagram: gable({ W, H, t }, 'm', { show: [0, 1], split: false, total: `${H + t} m` }),
    };
}

function hardRing(rng) {
    const r = ri(rng, 2, 9), w = ri(rng, 1, 5), R = r + w, a = rounded(PI * (R * R - r * r), 'm²');
    if (r / R < 0.45) return null;
    return {
        clue: rc(rng, [
            `A path runs around a circular pond. Find the area of the path, ${DP1}.`,
            `The shaded ring lies between two circles with the same centre. Find its area, ${DP1}.`,
        ]),
        ...a, worked: `$\\pi \\times ${R}^2 - \\pi \\times ${r}^2 = ${R * R}\\pi - ${r * r}\\pi = ${R * R - r * r}\\pi = ${a.answer}$ m², to 1 d.p.`,
        diagram: ring({ R, r }, 'm'),
    };
}

function hardQuarterArea(rng) {
    const r = ri(rng, 2, 6), S = 2 * r + ri(rng, 3, 12), a = rounded(S * S - PI * r * r, 'cm²');
    return {
        clue: rc(rng, [
            `A quarter circle is cut from each corner of a square. Find the area that is left, ${DP1}.`,
            `This tile is a square with four equal quarter circles removed. Find the area of the tile, ${DP1}.`,
        ]),
        ...a, worked: `The four quarter circles make one circle of radius $${r}$ cm. Area $= ${S}^2 - \\pi \\times ${r}^2 = ${S * S} - ${r * r}\\pi = ${a.answer}$ cm², to 1 d.p.`,
        diagram: quarterCuts({ S, r }, 'cm'),
    };
}

function hardShift(rng) {
    const D = 2 * ri(rng, 2, 7), L = ri(rng, D + 1, D + 14), area = L * D;
    return {
        clue: rc(rng, [
            'A semicircle is cut from one end of a rectangle and joined to the other end. Find the area of the new shape.',
            'The curved ends of this shape are matching semicircles. Explain why you do not need $\\pi$, then find its area.',
        ]),
        ...whole(area, 'cm²'), worked: `The piece added on one end is the same size as the piece cut from the other, so the area is still the rectangle's: $${L} \\times ${D} = ${area}$ cm².`,
        diagram: mirrored(capped({ L, D }, 'cm', { both: true, cut: true, shift: true, split: false }), coin(rng), false),
    };
}

function hardReverseArea(rng) {
    const W = ri(rng, 6, 14), h = ri(rng, 2, 6), w = ri(rng, 2, W - 2), x = ri(rng, 2, 9), area = W * h + w * x;
    return {
        clue: rc(rng, [
            `The area of this shape is $${area}$ cm². Find the length marked $x$.`,
            `This shape has an area of $${area}$ cm². Split it into two rectangles to find the length marked $x$.`,
        ]),
        answer: String(x), answerDisplay: `$x = ${x}$ cm`,
        worked: `The longer rectangle has an area of $${W} \\times ${h} = ${W * h}$ cm². That leaves $${area} - ${W * h} = ${w * x}$ cm², so $${w}x = ${w * x}$ and $x = ${x}$.`,
        diagram: flip(rng, straight('L', { W, H: h + x, p: W - w, q: x }, 'cm', [0, 1, 3, 4], { 3: 'x' })),
    };
}

function hardGableArea(rng) {
    const [base, t, slope] = rc(rng, GABLES), H = ri(rng, 4, 15), R = base * H, T = base * t / 2;
    return {
        clue: rc(rng, [
            'The two sloping sides of this wall are equal. Use Pythagoras\' theorem to find the height of the triangle, then find the area of the wall.',
            'An isosceles triangle sits on a rectangle. Find the height of the triangle first, then the total area.',
        ]),
        ...whole(R + T, 'm²'),
        worked: `Half the base is $${base / 2}$ m, so the triangle is $\\sqrt{${slope}^2 - ${base / 2}^2} = ${t}$ m high. Area $= ${base} \\times ${H} + \\frac{1}{2} \\times ${base} \\times ${t} = ${R + T}$ m².`,
        diagram: gable({ W: base, H, t }, 'm', { show: [0, 1, 2] }),
    };
}

function hardPathCost(rng) {
    const w = ri(rng, 6, 14), h = ri(rng, 4, 9), b = ri(rng, 1, 3), [W, H] = [w + 2 * b, h + 2 * b], rate = rc(rng, [20, 25, 30, 40, 45, 60]);
    const path = W * H - w * h, cost = path * rate;
    if (w === h || w / W < 0.5 || h / H < 0.5) return null;
    return {
        clue: rc(rng, [
            `A path $${b}$ m wide surrounds a rectangular pool. Paving costs $\\$${rate}$ per square metre. How much does it cost to pave the path?`,
            `The shaded border around a lawn is $${b}$ m wide all the way around. Find the cost of tiling the border at $\\$${rate}$ per square metre.`,
        ]),
        answer: String(cost), answerDisplay: `$\\$${grp(cost)}$`,
        worked: `Outside: $(${w} + 2 \\times ${b}) \\times (${h} + 2 \\times ${b}) = ${W} \\times ${H} = ${W * H}$ m². Path: $${W * H} - ${w} \\times ${h} = ${path}$ m². Cost: $${path} \\times ${rate} = \\$${grp(cost)}$.`,
        diagram: { ...holed({ W, H, w, h }, 'm'), sides: [] },
    };
}

const POOL = {
    perimeter: {
        Easy: [easySides, easySides, easyGable],
        Medium: [medMissing, medMissing, medCapped, medSector],
        Hard: [hardTrack, hardExact, hardReverse, hardCost, hardPythagoras, hardQuarters],
    },
    area: {
        Easy: [easySplit, easyGableArea, easyFrame],
        Medium: [medStraightArea, medCappedArea, medHole, medGableTotal],
        Hard: [hardRing, hardQuarterArea, hardShift, hardReverseArea, hardGableArea, hardPathCost],
    },
};
const from = (pool) => ({ exclusive: true, fn: (rng, diff) => attempt(() => rc(rng, pool[diff] || pool.Medium)(rng)) });

export const EXAM_OPS = {
    'Length': { 'composite-perimeter': from(POOL.perimeter) },
    'Area': { 'composite-area': from(POOL.area) },
};
