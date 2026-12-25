// generators/exam/surface.js — exam-style Stage 5 Path variants (see ./index.js for the contract).
//   'surface-area-path' (Area): surface area of right pyramids, cones, spheres and hemispheres,
//                               and composite solids, modelled on the Year 9 / 10 Path tasks.
//   'circle-reasons' (Properties of Geometrical Figures): circle theorems named, angle chains
//                               with reasons, algebraic angles, tangent-secant lengths.
// Every answer is built from its inputs first, then rounded exactly as the clue says.

import { ri, rc, mcq, money, moneyAnswer, fixedHU } from '../genUtils.js';

const PI = Math.PI;
const dp = (v, n) => fixedHU(v, n);
const rad = (d) => (d * PI) / 180;
const onCirc = (d) => ({ x: Math.cos(rad(d)), y: Math.sin(rad(d)) });
const sgn = (n) => (n < 0 ? '-' : '+');

// ── Surface area: pyramids, cones, spheres ───────────────────────────────────

// Easy: square pyramid from base side and slant height (exact answer).
function easyPyramid(rng) {
    const s = ri(rng, 3, 10), l = ri(rng, s, s + 8);
    const total = s * s + 2 * s * l;
    return {
        clue: rc(rng, [
            `A square pyramid has a base of side $${s}$ cm and a slant height of $${l}$ cm. Find its total surface area.`,
            `Find the total surface area of a square pyramid with base side $${s}$ cm and slant height $${l}$ cm.`,
            `Each triangular face of a square pyramid has a base of $${s}$ cm and a slant height of $${l}$ cm. Find the total surface area of the pyramid, including the square base.`,
        ]),
        answer: String(total), answerDisplay: `$${total}$ cm²`,
        worked: `Square base $${s}^2 = ${s * s}$ cm², four triangles $4 \\times \\frac{1}{2} \\times ${s} \\times ${l} = ${2 * s * l}$ cm², total $${total}$ cm².`,
        diagram: { type: 'solid', kind: 'pyramid', dims: { s, sl: l }, find: 'SA' },
    };
}

// Easy: sphere from radius (1 d.p.).
function easySphere(rng) {
    const r = ri(rng, 2, 9);
    const v = dp(4 * PI * r * r, 1);
    return {
        clue: rc(rng, [
            `A sphere has a radius of $${r}$ cm. Find its surface area, correct to 1 decimal place.`,
            `Calculate the surface area of a ball with radius $${r}$ cm. Give your answer correct to 1 decimal place.`,
            `The radius of a sphere is $${r}$ cm. Find the total surface area of the sphere, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `$SA = 4\\pi r^2 = 4\\pi \\times ${r}^2 = ${v}$ cm², to 1 d.p.`,
        diagram: { type: 'solid', kind: 'sphere', dims: { r }, find: 'SA' },
    };
}

// Easy: curved surface area of a cone from radius and slant height (1 d.p.).
function easyConeCurved(rng) {
    const r = ri(rng, 3, 9), l = ri(rng, r + 2, r + 12);
    const v = dp(PI * r * l, 1);
    return {
        clue: rc(rng, [
            `A cone has a base radius of $${r}$ cm and a slant height of $${l}$ cm. Find its curved surface area, correct to 1 decimal place.`,
            `Find the curved surface area of a cone with radius $${r}$ cm and slant height $${l}$ cm. Give your answer correct to 1 decimal place.`,
            `A party hat is a cone with base radius $${r}$ cm and slant height $${l}$ cm. Calculate the area of its curved surface, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `Curved surface $= \\pi r l = \\pi \\times ${r} \\times ${l} = ${v}$ cm², to 1 d.p.`,
        diagram: { type: 'solid', kind: 'cone', dims: { r, sl: l } },
    };
}

// Medium: total surface area of a cone; the slant height comes from Pythagoras.
function mediumConeTotal(rng) {
    // a paper cone holds hot chips: narrower than it is tall
    const chips = rng() < 1 / 3, r = chips ? ri(rng, 3, 6) : ri(rng, 3, 10), h = chips ? ri(rng, 12, 20) : ri(rng, 4, 14);
    const l = Math.sqrt(r * r + h * h);
    const v = dp(PI * r * r + PI * r * l, 1);
    return {
        clue: chips ? `A paper cone for hot chips has a lid. The cone has a radius of $${r}$ cm and a perpendicular height of $${h}$ cm. Find the area of paper needed for the cone and its flat, circular lid, correct to 1 decimal place.` : rc(rng, [
            `A cone has a base radius of $${r}$ cm and a perpendicular height of $${h}$ cm. Find its total surface area, including the base. Give your answer correct to 1 decimal place.`,
            `A cone has radius $${r}$ cm and vertical height $${h}$ cm. Calculate its total surface area, including the circular base, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `Slant height $l = \\sqrt{${r}^2 + ${h}^2} = ${dp(l, 2)}$ cm, so SA $= \\pi ${r}^2 + \\pi \\times ${r} \\times ${dp(l, 2)} = ${v}$ cm², to 1 d.p.`,
        diagram: { type: 'solid', kind: 'cone', dims: { r, h }, find: 'SA' },
    };
}

// Medium: total surface area of a square pyramid from base side and perpendicular height.
function mediumPyramidSlant(rng) {
    const s = ri(rng, 4, 12), h = ri(rng, 3, 12);
    const l = Math.sqrt((s / 2) * (s / 2) + h * h);
    const v = dp(s * s + 2 * s * l, 1);
    return {
        clue: rc(rng, [
            `A right square pyramid has a base of side $${s}$ cm and a perpendicular height of $${h}$ cm. Find its total surface area, correct to 1 decimal place.`,
            `Find the total surface area of a right square pyramid with base side $${s}$ cm and height $${h}$ cm. Give your answer correct to 1 decimal place.`,
            `A pyramid with a square base has sides of $${s}$ cm and a vertical height of $${h}$ cm. Calculate its total surface area, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `Slant height $l = \\sqrt{(\\frac{${s}}{2})^2 + ${h}^2} = ${dp(l, 2)}$ cm, so SA $= ${s}^2 + 4 \\times \\frac{1}{2} \\times ${s} \\times ${dp(l, 2)} = ${v}$ cm², to 1 d.p.`,
        diagram: { type: 'solid', kind: 'pyramid', dims: { s, h }, find: 'SA' },
    };
}

// Medium: total surface area of a solid hemisphere (curved 2πr² + flat base πr² = 3πr²).
function mediumHemisphere(rng) {
    const r = ri(rng, 2, 10);
    const v = dp(3 * PI * r * r, 1);
    return {
        clue: rc(rng, [
            `A solid hemisphere, half of a sphere, has a radius of $${r}$ cm. Find its total surface area, including the flat circular base, correct to 1 decimal place.`,
            `A hemisphere has radius $${r}$ cm. Calculate its total surface area, including the flat base, correct to 1 decimal place.`,
            `A dome-shaped paperweight is a solid hemisphere of radius $${r}$ cm. Find the total surface area of the paperweight, including its flat base, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `Curved part $2\\pi r^2$ plus flat base $\\pi r^2$ gives $3\\pi r^2 = 3\\pi \\times ${r}^2 = ${v}$ cm², to 1 d.p.`,
        diagram: { type: 'solid', kind: 'hemisphere', dims: { r }, find: 'SA' },
    };
}

// Hard: composite solid, hemisphere with a cone standing on its flat face (only exposed surfaces count).
function hardDomeSpire(rng) {
    const r = ri(rng, 2, 9), l = ri(rng, r + 2, r + 10);
    const v = dp(2 * PI * r * r + PI * r * l, 1);
    return {
        clue: rc(rng, [
            `A decorative ornament is a solid hemisphere of radius $${r}$ cm. A cone with base radius $${r}$ cm and slant height $${l}$ cm sits on the flat face of the hemisphere, its base matching that face. Find the total exposed surface area of the ornament, correct to 1 decimal place.`,
            `A hemisphere of radius $${r}$ cm has a cone of slant height $${l}$ cm fixed to its flat face, with the cone's base the same size as that face. Calculate the total exposed surface area, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `The flat faces are hidden. Exposed: hemisphere $2\\pi r^2 = 2\\pi \\times ${r}^2$ and cone $\\pi r l = \\pi \\times ${r} \\times ${l}$, total ${v} cm² (to 1 d.p.).`,
    };
}

// Hard: composite solid, a square pyramid on top of a cube standing on a table.
function hardCubePyramid(rng) {
    const a = ri(rng, 2, 8), l = ri(rng, a + 1, a + 8);
    const total = 4 * a * a + 2 * a * l;
    return {
        clue: rc(rng, [
            `A cube of edge $${a}$ cm stands on a table. A square pyramid sits on the top face of the cube, with its square base exactly matching that face. The slant height of the pyramid is $${l}$ cm. Find the total exposed surface area of the solid. The bottom of the cube is on the table, and the top face is covered.`,
            `A solid is made from a cube of side $${a}$ cm with a square pyramid of slant height $${l}$ cm on top, the pyramid's base being the top face of the cube. The cube rests on a table. Find the total exposed surface area.`,
        ]),
        answer: String(total), answerDisplay: `$${total}$ cm²`,
        worked: `Exposed: four cube sides $4 \\times ${a}^2 = ${4 * a * a}$ cm² and four pyramid faces $4 \\times \\frac{1}{2} \\times ${a} \\times ${l} = ${2 * a * l}$ cm², total $${total}$ cm².`,
    };
}

// Hard: reverse problem, the surface area of a sphere is given (whole number), find the radius (1 d.p.).
function hardSphereRadiusReverse(rng) {
    const r0 = ri(rng, 2, 12);
    const S = Math.round(4 * PI * r0 * r0);
    const rr = dp(Math.sqrt(S / (4 * PI)), 1);
    return {
        clue: rc(rng, [
            `The surface area of a sphere is $${S}$ cm². Find the radius of the sphere, correct to 1 decimal place.`,
            `A spherical ball has a surface area of $${S}$ cm², correct to the nearest whole number. Calculate its radius, correct to 1 decimal place.`,
            `A sphere has a total surface area of $${S}$ cm². Find its radius, giving your answer correct to 1 decimal place.`,
        ]),
        answer: rr, answerDisplay: `$${rr}$ cm`,
        worked: `$r = \\sqrt{\\frac{${S}}{4\\pi}} = ${rr}$ cm, to 1 d.p.`,
        diagram: { type: 'solid', kind: 'sphere', dims: { r: r0 }, find: 'r', given: `SA = ${S} cm²` },
    };
}

// Hard: context, the cost of paint for the curved surface of a dome (money to 2 d.p.).
function hardDomePaint(rng) {
    const r = ri(rng, 2, 8), price = rc(rng, [8, 12, 15, 18.5, 24, 32.5]);
    const cost = 2 * PI * r * r * price;
    const clue = rc(rng, [
        `A dome is a solid hemisphere with radius $${r}$ m. Paint for its curved surface costs \\$${money(price)} per m². Find the cost of painting the curved surface of the dome, to the nearest cent.`,
        `A hemispherical dome has a radius of $${r}$ m. The curved surface is painted, and the paint costs \\$${money(price)} for each square metre. Calculate the total cost of the paint, correct to the nearest cent.`,
    ]);
    return {
        clue,
        answer: money(cost), ...moneyAnswer(clue, cost),
        // Round only at the end: 402.12 × 15 would give $6031.80, not the true $6031.86.
        worked: `Curved area $2\\pi \\times ${r}^2 \\approx ${dp(2 * PI * r * r, 2)}$ m², so cost $= 2\\pi \\times ${r}^2 \\times ${money(price)} = \\$${money(cost)}$ (unrounded area).`,
    };
}

const SURFACE_FNS = {
    Easy: [easyPyramid, easySphere, easyConeCurved],
    Medium: [mediumConeTotal, mediumPyramidSlant, mediumHemisphere],
    Hard: [hardDomeSpire, hardCubePyramid, hardSphereRadiusReverse, hardDomePaint],
};

function surfaceAreaPath(rng, diff) {
    const pool = SURFACE_FNS[diff];
    if (!pool) return null;
    return rc(rng, pool)(rng);
}

// ── Circle theorems ──────────────────────────────────────────────────────────

// Short names: an option's display must stay within the 60-character answer limit.
const THEOREMS = [
    'angle at the centre is twice the circumference angle',
    'angles in the same segment are equal',
    'angle in a semicircle is a right angle',
    'opposite angles of a cyclic quad are supplementary',
    'a tangent is perpendicular to the radius',
    'tangents from a point are equal in length',
];

// Points on the major arc of chord AB (A at 200°, B at 200 + 2t) for C and D: same segment.
function sameSegmentPts(rng, t) {
    const pA = 200, pB = 200 + 2 * t, major = 360 - 2 * t;
    const pC = pB + ri(rng, Math.round(major * 0.15), Math.round(major * 0.4));
    const pD = pB + ri(rng, Math.round(major * 0.6), Math.round(major * 0.85));
    return { pA, pB, pC, pD };
}

// Easy scenario k (0..5): the diagram for one theorem, with its clue. Shared by the MCQ options.
function easyScenario(rng, k) {
    if (k === 0) {
        const t = ri(rng, 20, 75), pA = 200, pB = 200 + 2 * t, pC = 20 + t;
        return {
            clue: rc(rng, [
                'Which circle theorem links the marked angle at the centre $O$ with the marked angle at the circumference?',
                'The diagram shows a circle with centre $O$. Which circle theorem relates the two marked angles on the arc $AB$?',
            ]),
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ...onCirc(pA) }, { n: 'B', ...onCirc(pB) }, { n: 'C', ...onCirc(pC) }],
                edges: [[0, 2], [2, 1], [-1, 0], [-1, 1]],
                angles: [{ at: -1, from: 0, to: 1, v: `${2 * t}°` }, { at: 2, from: 0, to: 1, v: `${t}°` }] },
        };
    }
    if (k === 1) {
        const t = ri(rng, 25, 75);
        const { pA, pB, pC, pD } = sameSegmentPts(rng, t);
        return {
            clue: rc(rng, [
                'Which circle theorem explains why the two marked angles are equal?',
                'The points $A$, $B$, $C$ and $D$ lie on a circle. Which circle theorem explains the two equal marked angles?',
            ]),
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ...onCirc(pA) }, { n: 'B', ...onCirc(pB) }, { n: 'C', ...onCirc(pC) }, { n: 'D', ...onCirc(pD) }],
                edges: [[0, 1], [0, 2], [2, 1], [0, 3], [3, 1]],
                angles: [{ at: 2, from: 0, to: 1, v: `${t}°` }, { at: 3, from: 0, to: 1, v: `${t}°` }] },
        };
    }
    if (k === 2) {
        const c = ri(rng, 50, 130);
        return {
            clue: rc(rng, [
                'Which circle theorem explains the right angle marked at $C$, where $AB$ is a diameter?',
                '$AB$ is a diameter of a circle with centre $O$, and $C$ is on the circle. Which circle theorem gives the right angle at $C$?',
            ]),
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', x: -1, y: 0 }, { n: 'B', x: 1, y: 0 }, { n: 'C', ...onCirc(c) }],
                edges: [[0, 1], [0, 2], [2, 1]],
                angles: [{ at: 2, from: 0, to: 1, right: true }] },
        };
    }
    if (k === 3) {
        // Arcs AB, BC, CD, DA of 70 to 110, 60 to 90, 60 to 90 and the rest: a cyclic quadrilateral.
        const p = 70 + ri(rng, 0, 40), q = 60 + ri(rng, 0, 30), r = 60 + ri(rng, 0, 30);
        const pA = 200, pB = pA + p, pC = pB + q, pD = pC + r;
        return {
            clue: rc(rng, [
                'The vertices $A$, $B$, $C$ and $D$ of quadrilateral $ABCD$ all lie on a circle. Which circle theorem is shown by this cyclic quadrilateral?',
                'Quadrilateral $ABCD$ is drawn inside a circle, with every vertex on the circle. Which circle theorem applies to its opposite angles?',
            ]),
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ...onCirc(pA) }, { n: 'B', ...onCirc(pB) }, { n: 'C', ...onCirc(pC) }, { n: 'D', ...onCirc(pD) }],
                edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
                angles: [{ at: 0, from: 3, to: 1 }, { at: 2, from: 1, to: 3 }] },
        };
    }
    if (k === 4) {
        // A sits at -t or 180 - t, so T lands on the horizontal axis and the figure stays compact.
        const t = ri(rng, 25, 55), a0 = rng() < 0.5 ? -t : 180 - t;
        const cs = Math.cos(rad(t));
        const T = { x: Math.cos(rad(a0 + t)) / cs, y: Math.sin(rad(a0 + t)) / cs };
        return {
            clue: rc(rng, [
                'Which circle theorem explains the right angle marked at $A$?',
                '$AT$ is a tangent to the circle with centre $O$, touching the circle at $A$. Which circle theorem explains the right angle at $A$?',
            ]),
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ...onCirc(a0) }, { n: 'T', ...T }],
                edges: [[-1, 0], [0, 1], [-1, 1, 'dash']],
                angles: [{ at: 0, from: -1, to: 1, right: true }] },
        };
    }
    // k === 5: two tangents from P, the marked lengths are equal.
    const h = ri(rng, 30, 60);
    return {
        clue: rc(rng, [
            'Which circle theorem explains why the two marked lengths from $P$ are equal?',
            'Two tangents $PA$ and $PB$ touch a circle with centre $O$. Which circle theorem explains why the two marked lengths are equal?',
        ]),
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'A', ...onCirc(-h) }, { n: 'B', ...onCirc(h) }, { n: 'P', x: 1 / Math.cos(rad(h)), y: 0 }],
            edges: [[-1, 0], [-1, 1], [2, 0], [2, 1], [-1, 2, 'dash']],
            angles: [{ at: 0, from: -1, to: 2, right: true }, { at: 1, from: -1, to: 2, right: true }],
            lengths: [{ from: 2, to: 0, v: 'x' }, { from: 2, to: 1, v: 'x' }] },
    };
}

// Easy: name the theorem shown in a diagram (multiple choice, the right name among three others).
function easyTheoremName(rng) {
    const k = ri(rng, 0, 5);
    const sc = easyScenario(rng, k);
    const others = THEOREMS.filter((_, i) => i !== k);
    const wrong = [];
    while (wrong.length < 3) {
        const pick = rc(rng, others);
        if (!wrong.includes(pick)) wrong.push(pick);
    }
    const q = mcq(rng, sc.clue, [THEOREMS[k], ...wrong]);
    return {
        clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay,
        worked: `The diagram shows that ${THEOREMS[k]}.`,
        diagram: sc.diagram,
    };
}

// Medium: a semicircle, then the triangle angle sum (two angles, each with a reason).
function mediumSemicircleChain(rng) {
    const a = ri(rng, 10, 70);
    const C = onCirc(2 * a);
    return {
        clue: rc(rng, [
            `$AB$ is a diameter of a circle with centre $O$, and $C$ is a point on the circle. $\\angle CAB = ${a}$°. Find the values of $x = \\angle ABC$ and $y = \\angle ACB$.`,
            `Points $A$, $B$ and $C$ lie on a circle with $AB$ as a diameter. $\\angle CAB = ${a}$°. Find $x$, the angle $\\angle ABC$, and $y$, the angle $\\angle ACB$.`,
            `A triangle $ABC$ is inscribed in a circle, with $AB$ a diameter. If $\\angle CAB = ${a}$°, calculate $x = \\angle ABC$ and $y = \\angle ACB$.`,
            `Triangle $ABC$ has all three vertices on a circle, and $AB$ passes through the centre $O$. Given $\\angle CAB = ${a}$°, find $x = \\angle ABC$ and $y = \\angle ACB$.`,
        ]),
        answer: `x = ${90 - a}, y = 90`,
        answerDisplay: `$x = ${90 - a}$°, $y = 90$° (angle in a semicircle)`,
        worked: `$\\angle ACB = 90$° (angle in a semicircle), then $\\angle ABC = 180 - 90 - ${a} = ${90 - a}$° (angle sum of a triangle).`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'A', x: -1, y: 0 }, { n: 'B', x: 1, y: 0 }, { n: 'C', ...C }],
            edges: [[0, 1], [0, 2], [2, 1]],
            angles: [{ at: 0, from: 1, to: 2, v: `${a}°` }, { at: 1, from: 0, to: 2, v: 'x' }, { at: 2, from: 0, to: 1, v: 'y', right: true }] },
    };
}

// Medium: cyclic quadrilateral with one side extended, the interior angle and the exterior angle.
function mediumExteriorAngle(rng) {
    const a = ri(rng, 50, 110);
    const q = ri(rng, 15, 2 * a - 15), r = 2 * a - q;            // arcs BC and CD: q + r = 2a
    const p = ri(rng, 20, 340 - 2 * a);   // arc AB; arc DA is the rest of 360 - 2a
    // C sits on the horizontal axis, so its exterior-angle label fits beside the figure.
    const pC = rc(rng, [0, 180]), pB = pC - q, pA = pB - p, pD = pC + r;
    const pts = [pA, pB, pC, pD].map((d) => ({ ...onCirc(d) }));
    const C = pts[2], B = pts[1];
    const k = 0.2;
    const E = { x: C.x + k * (C.x - B.x), y: C.y + k * (C.y - B.y) };
    return {
        clue: rc(rng, [
            `$ABCD$ is a cyclic quadrilateral, and $BC$ is extended to $E$. $\\angle DAB = ${a}$°. Find the values of $x = \\angle BCD$ and $y = \\angle DCE$.`,
            `The four vertices of $ABCD$ lie on a circle, and side $BC$ is extended past $C$ to $E$. If $\\angle DAB = ${a}$°, find $x$, the angle $\\angle BCD$, and $y$, the exterior angle $\\angle DCE$.`,
            `$A$, $B$, $C$ and $D$ are on a circle, in that order. Line $BC$ is produced beyond $C$ to $E$. Given $\\angle DAB = ${a}$°, find $x = \\angle BCD$ and $y = \\angle DCE$.`,
        ]),
        answer: `x = ${180 - a}, y = ${a}`,
        answerDisplay: `$x = ${180 - a}$°, $y = ${a}$° (cyclic quadrilateral)`,
        worked: `$\\angle BCD = 180 - ${a} = ${180 - a}$° (cyclic quadrilateral), so the exterior angle $\\angle DCE = 180 - ${180 - a} = ${a}$°.`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'A', ...pts[0] }, { n: 'B', ...pts[1] }, { n: 'C', ...pts[2] }, { n: 'D', ...pts[3] }, { n: 'E', ...E }],
            edges: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]],
            angles: [{ at: 0, from: 3, to: 1, v: `${a}°` }, { at: 2, from: 1, to: 3, v: 'x' }, { at: 2, from: 3, to: 4, v: 'y' }] },
    };
}

// Hard: algebraic angles in the same segment, 2x + ... = 3x - ... solved for x.
function hardAlgebraicSegment(rng) {
    let x0, V, p, r, q, s;
    do {
        x0 = ri(rng, 6, 20); V = ri(rng, 60, 140); p = ri(rng, 1, 4); r = ri(rng, 1, 4);
        q = V - p * x0; s = V - r * x0;
    } while (p === r || q === 0 || s === 0);
    const expr = (c, k) => `${c === 1 ? '' : c}x ${sgn(k)} ${Math.abs(k)}`;
    const { pA, pB, pC, pD } = sameSegmentPts(rng, 40);
    return {
        clue: rc(rng, [
            `$A$, $B$, $C$ and $D$ lie on a circle, with $C$ and $D$ on the same arc $AB$. $\\angle ACB = (${expr(p, q)})$° and $\\angle ADB = (${expr(r, s)})$°. Find the value of $x$, and then the size of $\\angle ADB$.`,
            `Points $C$ and $D$ are on the same side of the chord $AB$ of a circle. $\\angle ACB = (${expr(p, q)})$° and $\\angle ADB = (${expr(r, s)})$°. Find $x$, then calculate $\\angle ADB$.`,
        ]),
        answer: `x = ${x0}, ${V}`,
        answerDisplay: `$x = ${x0}$, $\\angle ADB = ${V}$°`,
        worked: `Angles in the same segment are equal: $${expr(p, q)} = ${expr(r, s)}$, so $x = ${x0}$ and $\\angle ADB = ${V}$°.`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'A', ...onCirc(pA) }, { n: 'B', ...onCirc(pB) }, { n: 'C', ...onCirc(pC) }, { n: 'D', ...onCirc(pD) }],
            edges: [[0, 1], [0, 2], [2, 1], [0, 3], [3, 1]],
            angles: [{ at: 2, from: 0, to: 1, v: `(${expr(p, q)})°` }, { at: 3, from: 0, to: 1, v: `(${expr(r, s)})°` }] },
    };
}

// Hard: tangent and secant from P through the centre; PT^2 = PN x PF, with PF = PN + 2R.
function hardTangentSecant(rng) {
    const R = rc(rng, [4, 5, 6, 8]), a = ri(rng, 1, R);
    const d = (R + a) / R;
    const tx = 1 / d, ty = Math.sqrt(1 - tx * tx);
    const tl = Math.sqrt(a * (a + 2 * R));
    return {
        clue: rc(rng, [
            `A secant from the point $P$ passes through the centre $O$ of a circle of radius $${R}$ cm. It meets the circle at $N$ (nearer to $P$) and $F$, with $PN = ${a}$ cm. A tangent $PT$ touches the circle at $T$. Find the length of $PT$, correct to 1 decimal place.`,
            `The line through $P$ and the centre $O$ of a circle of radius $${R}$ cm meets the circle at $N$ and $F$, where $PN = ${a}$ cm. The tangent from $P$ touches the circle at $T$. Calculate $PT$, correct to 1 decimal place.`,
        ]),
        answer: dp(tl, 1), answerDisplay: `$${dp(tl, 1)}$ cm`,
        worked: `Tangent-secant: $PT^2 = PN \\times PF = ${a} \\times ${a + 2 * R} = ${a * (a + 2 * R)}$, so $PT = ${dp(tl, 1)}$ cm, to 1 d.p.`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'P', x: d, y: 0 }, { n: 'N', x: 1, y: 0 }, { n: 'F', x: -1, y: 0 }, { n: 'T', x: tx, y: ty }],
            edges: [[0, 1], [0, 2], [-1, 3], [0, 3]],
            angles: [{ at: 3, from: -1, to: 0, right: true }],
            lengths: [{ from: 0, to: 1, v: `${a} cm`, away: 3 }, { from: -1, to: 3, v: `${R} cm`, away: 0 }, { from: 0, to: 3, v: '?' }] },
    };
}

// Hard: a cyclic quadrilateral with angles a (DAB) and b (ABC); which statement is NOT true?
const CYC_TRUE = [
    '$\\angle DAB + \\angle BCD = 180$°',
    '$\\angle ABC + \\angle ADC = 180$°',
    '$\\angle DAB$ and $\\angle BCD$ are opposite angles of the cyclic quadrilateral',
    '$\\angle ABC$ and $\\angle ADC$ are opposite angles of the cyclic quadrilateral',
];
const CYC_FALSE = [
    '$\\angle ADC = \\angle ABC$',
    '$\\angle DAB = \\angle ABC$',
    '$\\angle BCD = \\angle DAB$',
];
const CYC_B_POOL = [52, 56, 61, 64, 67, 71, 74, 79, 84, 103, 112, 117];

function hardNotTrue(rng) {
    let a = ri(rng, 50, 120);
    if (a === 90) a = 91;
    let b;
    do { b = rc(rng, CYC_B_POOL); } while (b === a);
    // Arcs: q + r = 2a (angle DAB), r + s = 2b (angle ABC), p + q + r + s = 360.
    const lo = Math.max(0, 2 * a + 2 * b - 360), hi = Math.min(2 * a, 2 * b);
    const r = lo + 10 + ri(rng, 0, hi - lo - 20);
    const q = 2 * a - r, s = 2 * b - r, p = 360 - q - r - s;
    const A0 = ri(rng, 0, 359);
    const pA = A0, pB = pA + p, pC = pB + q, pD = pC + r;
    const bad = rc(rng, CYC_FALSE);
    const good = [];
    while (good.length < 3) {
        const pick = rc(rng, CYC_TRUE);
        if (!good.includes(pick)) good.push(pick);
    }
    const stem = rc(rng, [
        `$ABCD$ is a cyclic quadrilateral with $\\angle DAB = ${a}$° and $\\angle ABC = ${b}$°, as shown. Which statement is NOT true for this diagram?`,
        `The quadrilateral $ABCD$ has all four vertices on a circle. $\\angle DAB = ${a}$° and $\\angle ABC = ${b}$°. Which statement is NOT true?`,
    ]);
    const q2 = mcq(rng, stem, [bad, ...good]);
    return {
        clue: q2.clue, answer: q2.answer, answerDisplay: q2.answerDisplay,
        worked: `The opposite angles of a cyclic quadrilateral are supplementary, so the statement that is not true is ${bad}.`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'A', ...onCirc(pA) }, { n: 'B', ...onCirc(pB) }, { n: 'C', ...onCirc(pC) }, { n: 'D', ...onCirc(pD) }],
            edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
            angles: [{ at: 0, from: 3, to: 1, v: `${a}°` }, { at: 1, from: 0, to: 2, v: `${b}°` }] },
    };
}

const CIRCLE_FNS = {
    Easy: [easyTheoremName],
    Medium: [mediumSemicircleChain, mediumExteriorAngle],
    Hard: [hardAlgebraicSegment, hardTangentSecant, hardNotTrue],
};

function circleReasons(rng, diff) {
    const pool = CIRCLE_FNS[diff];
    if (!pool) return null;
    return rc(rng, pool)(rng);
}

export const EXAM_OPS = {
    'Area': {
        'surface-area-path': { fn: surfaceAreaPath, exclusive: true },
    },
    'Properties of Geometrical Figures': {
        'circle-reasons': { fn: circleReasons, exclusive: true },
    },
};
