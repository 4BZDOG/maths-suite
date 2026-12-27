// generators/exam/geometry.js — exam-style variants for "Properties of Geometrical Figures"
// (see ./index.js for the contract).
//   Stage 4: angle sums, exterior angles, angle pairs on parallel lines.
//   Stage 5 Path (Ext): congruence proofs with one missing reason or statement.

import { ri, rc, mcq } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { exteriorTriangle, crossedLines, parallelPair, kiteProof, parallelogramDiagonals,
    medianProof, proofTriangles } from '../shared/geometryFigures.js';

// ── Helpers ───────────────────────────────────────────────────────────────────
const d = (n) => `$${n}$°`;                        // degrees written outside the maths span
// Linear expression p·x + c, written as in textbooks: "2x + 10", "x - 5", "3x".
function expr(p, c) {
    const head = p === 1 ? 'x' : `${p}x`;
    if (c === 0) return head;
    return c > 0 ? `${head} + ${c}` : `${head} - ${-c}`;
}
const dx = (p, c) => `$(${expr(p, c)})$°`;         // algebraic angle, bracketed as in the papers
const plus = (c) => (c < 0 ? `- ${-c}` : `+ ${c}`);
const retry = firstOf(400);
// Distinct capital letters for point names. O is never used: it is the intersection point.
const LETTERS = 'ABCDEFGHIJKLMNPQRSTUVWXYZ';
function letters(rng, n) {
    const pool = [...LETTERS];
    const out = [];
    for (let i = 0; i < n; i++) out.push(pool.splice(ri(rng, 0, pool.length - 1), 1)[0]);
    return out;
}
function shuffled(rng, arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = ri(rng, 0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

// ── Angle sums of triangles & quadrilaterals (angle-sums) ─────────────────────
const EASY_TRI = [
    (a, b) => `Two angles of a triangle are ${a} and ${b}. Find the third angle.`,
    (a, b) => `A triangle has angles of ${a} and ${b}. Calculate the size of the third angle.`,
    (a, b) => `In the triangle shown, two of the angles are ${a} and ${b}. Find the size of the angle marked ?.`,
    (a, b) => `The angles in a triangle are ${a}, ${b} and an unknown angle. Find the unknown angle.`,
    (a, b) => `Find the third angle of a triangle whose other two angles are ${a} and ${b}.`,
    (a, b) => `Two angles in a triangle measure ${a} and ${b}. What is the size of the remaining angle?`,
    (a, b) => `Work out the third angle in a triangle with angles ${a} and ${b}.`,
    (a, b) => `A triangle has two angles of ${a} and ${b}. Work out the third angle.`,
    (a, b) => `Angles of ${a} and ${b} are two of the three angles in a triangle. Find the other angle.`,
    (a, b) => `Find the missing angle in a triangle that has angles ${a} and ${b}.`,
    (a, b) => `Two of the three angles in a triangle are ${a} and ${b}. What is the third angle?`,
    (a, b) => `A triangle contains angles ${a} and ${b}. Calculate its remaining angle.`,
];

function angleSumEasy(rng) {
    return retry(() => {
        const a1 = ri(rng, 20, 100), a2 = ri(rng, 20, 100), a3 = 180 - a1 - a2;
        if (a3 < 25) return null;
        return {
            clue: rc(rng, EASY_TRI)(d(a1), d(a2)),
            answer: String(a3), answerDisplay: `${a3}°`,
            worked: `Angles in a triangle sum to $180$°: $180 - ${a1} - ${a2} = ${a3}$°`,
            diagram: { type: 'triangle-angles', a1, a2, a3, missing: 'a3' },
        };
    });
}

const QUAD_TPL = [
    (x, y, z) => `The quadrilateral shown has three angles of ${x}, ${y} and ${z}. Find the fourth angle.`,
    (x, y, z) => `Three of the interior angles of a quadrilateral are ${x}, ${y} and ${z}. Find the size of the marked angle.`,
    (x, y, z) => `A quadrilateral has angles ${x}, ${y} and ${z}, with one angle unknown. Calculate the unknown angle.`,
    (x, y, z) => `A quadrilateral has three known angles: ${x}, ${y} and ${z}. Find the fourth, unknown angle.`,
];
const ISO_BASE = [
    (b) => `An isosceles triangle has a base angle of ${d(b)}. Find the size of the apex angle.`,
    (b) => `One base angle of an isosceles triangle is ${d(b)}. Find the angle at the top.`,
    (b) => `An isosceles triangle has a base angle of ${d(b)}, and the two base angles are equal. Find the apex angle.`,
];
const ISO_APEX = [
    (p) => `An isosceles triangle has an apex angle of ${d(p)}. Find the size of each base angle.`,
    (p) => `The angle at the top of an isosceles triangle is ${d(p)}. Calculate one of the equal base angles.`,
    (p) => `An isosceles triangle has a top angle of ${d(p)}. Work out the size of one base angle.`,
];
const RIGHT_TPL = [
    (a) => `A right-angled triangle has one angle of ${d(a)}. Find the third angle.`,
    (a) => `One of the angles in a right-angled triangle is ${d(a)}. Calculate the size of the remaining acute angle.`,
];

function angleSumMedium(rng) {
    const r = rng();
    if (r < 0.4) {
        // Quadrilateral with one missing interior angle (quad-angles diagram).
        return retry(() => {
            const w = ri(rng, 40, 140), x = ri(rng, 30, 150), y = ri(rng, 30, 150);
            const z = 360 - w - x - y;
            if (z < 30 || z > 150) return null;
            const k = ri(rng, 0, 3), known = [x, y, z];
            const angles = [];
            let j = 0;
            for (let i = 0; i < 4; i++) angles.push(i === k ? '?' : known[j++]);
            return {
                clue: rc(rng, QUAD_TPL)(d(x), d(y), d(z)),
                answer: String(w), answerDisplay: `${w}°`,
                worked: `Angles in a quadrilateral sum to $360$°: $360 - (${x} + ${y} + ${z}) = ${w}$°`,
                diagram: { type: 'quad-angles', angles },
            };
        });
    }
    if (r < 0.7) {
        // Isosceles triangle: a base angle given (apex asked) or the apex given (base asked).
        return retry(() => {
            if (rng() < 0.5) {
                const b = ri(rng, 20, 80), apex = 180 - 2 * b;
                return {
                    clue: rc(rng, ISO_BASE)(b), answer: String(apex), answerDisplay: `${apex}°`,
                    worked: `Base angles of an isosceles triangle are equal, so the apex is $180 - 2 \\times ${b} = ${apex}$°`,
                };
            }
            const p = 2 * ri(rng, 10, 70), base = (180 - p) / 2;
            return {
                clue: rc(rng, ISO_APEX)(p), answer: String(base), answerDisplay: `${base}°`,
                worked: `The base angles are equal and the three angles sum to $180$°: $(180 - ${p}) \\div 2 = ${base}$°`,
            };
        });
    }
    // Right-angled triangle: the other acute angle is 90 minus the given angle.
    return retry(() => {
        const a = ri(rng, 15, 75);
        return {
            clue: rc(rng, RIGHT_TPL)(a), answer: String(90 - a), answerDisplay: `${90 - a}°`,
            worked: `The angles sum to $180$°, and one angle is $90$°: $180 - 90 - ${a} = ${90 - a}$°`,
        };
    });
}

function angleSumHardTri(rng) {
    return retry(() => {
        const x0 = ri(rng, 10, 35);
        const ps = [ri(rng, 1, 4), ri(rng, 1, 4), ri(rng, 1, 4)];
        const S = ps[0] + ps[1] + ps[2];
        const cs = [rc(rng, [-10, 0, 0, 10, 15, 20]), rc(rng, [-10, 0, 0, 10, 15, 20]), 0];
        cs[2] = 180 - S * x0 - cs[0] - cs[1];
        if (cs[2] < -25 || cs[2] > 40) return null;
        const vals = ps.map((p, i) => p * x0 + cs[i]);
        if (vals.some((v) => v < 15) || new Set(vals).size < 3) return null;
        const L = Math.max(...vals), C = cs[0] + cs[1] + cs[2];
        const tpl = rc(rng, [
            (e) => `The angles of a triangle are ${e[0]}, ${e[1]} and ${e[2]}. Find the value of $x$ and the size of the largest angle.`,
            (e) => `A triangle has angles ${e[0]}, ${e[1]} and ${e[2]}. Find $x$, then calculate the largest angle.`,
            (e) => `The three angles of a triangle are ${e[0]}, ${e[1]} and ${e[2]}. Solve for $x$, and hence find the largest angle.`,
            (e) => `Angles of a triangle measure ${e[0]}, ${e[1]} and ${e[2]}. Find the value of $x$ and the size of the largest angle.`,
        ]);
        return {
            clue: tpl(ps.map((p, i) => dx(p, cs[i]))),
            answer: `$x = ${x0}$, largest angle $${L}$°`,
            answerDisplay: `$x = ${x0}$, largest angle $${L}$°`,
            worked: `Angles sum to $180$°: $${S}x ${plus(C)} = 180$, so $${S}x = ${180 - C}$ and $x = ${x0}$; the largest angle is $${L}$°`,
        };
    });
}

function angleSumHardQuad(rng) {
    return retry(() => {
        const x0 = ri(rng, 15, 45);
        const ps = [ri(rng, 1, 3), ri(rng, 1, 3), ri(rng, 1, 3), ri(rng, 1, 3)];
        const S = ps.reduce((a, b) => a + b, 0);
        const cs = [rc(rng, [-10, -5, 0, 5, 10, 15, 20, 25, 30]), rc(rng, [-10, -5, 0, 5, 10, 15, 20, 25, 30]),
            rc(rng, [-10, -5, 0, 5, 10, 15, 20, 25, 30]), 0];
        cs[3] = 360 - S * x0 - cs[0] - cs[1] - cs[2];
        if (cs[3] < -20 || cs[3] > 60) return null;
        const vals = ps.map((p, i) => p * x0 + cs[i]);
        if (vals.some((v) => v < 25 || v > 160) || new Set(vals).size < 4) return null;
        const Smin = Math.min(...vals), C = cs.reduce((a, b) => a + b, 0);
        const tpl = rc(rng, [
            (e) => `The interior angles of a quadrilateral are ${e[0]}, ${e[1]}, ${e[2]} and ${e[3]}. Find the value of $x$ and the size of the smallest angle.`,
            (e) => `A quadrilateral has angles ${e[0]}, ${e[1]}, ${e[2]} and ${e[3]}. Find $x$ and then the smallest angle.`,
        ]);
        return {
            clue: tpl(ps.map((p, i) => dx(p, cs[i]))),
            answer: `$x = ${x0}$, smallest angle $${Smin}$°`,
            answerDisplay: `$x = ${x0}$, smallest angle $${Smin}$°`,
            // A zero constant is left out ("8x = 360", not "8x + 0 = 360").
            worked: `Angles sum to $360$°: $${S}x${C === 0 ? '' : ` ${plus(C)}`} = 360$, so ${C === 0 ? '' : `$${S}x = ${360 - C}$ and `}$x = ${x0}$; the smallest angle is $${Smin}$°`,
        };
    });
}

function angleSumsFn(rng, diff) {
    if (diff === 'Easy') return angleSumEasy(rng);
    if (diff === 'Medium') return angleSumMedium(rng);
    return rng() < 0.5 ? angleSumHardTri(rng) : angleSumHardQuad(rng);
}

// ── Exterior angle of a triangle (exterior-angle) ─────────────────────────────
// Triangle V0 V1 V2; side V1V2 is extended beyond V2 to S. The exterior angle is V0 V2 S
// and its interior opposite angles are at V0 and V1.
function names(rng) {
    const [V0, V1, V2, S] = letters(rng, 4);
    return { V0, V1, V2, S, T: `${V0}${V1}${V2}`, ext: `${V0}${V2}${S}`, base: `${V1}${V2}`, int2: `${V1}${V2}${V0}` };
}

const EXT_EASY = [
    (n, a, b) => `In triangle ${n.T}, side ${n.base} is extended to ${n.S}. The interior angles at ${n.V0} and ${n.V1} are ${d(a)} and ${d(b)}. Find the size of the exterior angle ${n.ext}.`,
    (n, a, b) => `Triangle ${n.T} has side ${n.base} produced to ${n.S}. Angles ${n.V0} and ${n.V1} measure ${d(a)} and ${d(b)}. Calculate the exterior angle ${n.ext}.`,
    (n, a, b) => `Triangle ${n.T} has interior angles ${d(a)} at ${n.V0} and ${d(b)} at ${n.V1}. Side ${n.base} is produced to ${n.S}. Find the exterior angle at ${n.V2}.`,
    (n, a, b) => `Side ${n.base} of triangle ${n.T} is extended beyond ${n.V2} to ${n.S}. If angles ${n.V0} and ${n.V1} are ${d(a)} and ${d(b)}, find angle ${n.ext}.`,
];
function exteriorEasy(rng) {
    const a = ri(rng, 20, 80), b = ri(rng, 20, 80), n = names(rng);
    return {
        clue: rc(rng, EXT_EASY)(n, a, b), answer: String(a + b), answerDisplay: `${a + b}°`,
        worked: `The exterior angle equals the sum of the two interior opposite angles: $${a} + ${b} = ${a + b}$°`,
        diagram: exteriorTriangle(n, a, b, { v0: `${a}°`, v1: `${b}°`, ext: '?' }),
    };
}

const EXT_MED = [
    (n, E, p) => `In triangle ${n.T}, side ${n.base} is extended to ${n.S}. The exterior angle ${n.ext} is ${d(E)} and the interior angle at ${n.V0} is ${d(p)}. Find the size of the angle at ${n.V1}.`,
    (n, E, p) => `Triangle ${n.T} has side ${n.base} produced to ${n.S}. Its exterior angle at ${n.V2} is ${d(E)}, and one interior angle opposite it is ${d(p)}. Find the other interior angle opposite the exterior angle.`,
    (n, E, p) => `A triangle ${n.T} has an exterior angle of ${d(E)} at ${n.V2}. If the interior angle at ${n.V0} is ${d(p)}, calculate the interior angle at ${n.V1}.`,
];
function exteriorMedium(rng) {
    return retry(() => {
        const E = ri(rng, 100, 165), p = ri(rng, 20, E - 20), q = E - p;
        if (q < 20) return null;
        // The stem is drawn before the letters, as before, so seeded numbers don't move.
        const stem = rc(rng, EXT_MED), n = names(rng);
        return {
            clue: stem(n, E, p), answer: String(q), answerDisplay: `${q}°`,
            worked: `The exterior angle equals the sum of the two opposite interior angles: $${E} - ${p} = ${q}$°`,
            diagram: exteriorTriangle(n, p, q, { v0: `${p}°`, v1: '?', ext: `${E}°` }),
        };
    });
}

// Algebraic: exterior = (r x + e) and the opposite interior angles are (p x + c1), (q x + c2).
// Since r - p - q = dd, the equation reduces to dd·x = c1 + c2 - e.
const EXT_ALG = [
    (n, E, P, Q) => `In triangle ${n.T}, side ${n.base} is extended to ${n.S}. The exterior angle ${n.ext} is ${E}, and the interior angles at ${n.V0} and ${n.V1} are ${P} and ${Q}. Find the value of $x$.`,
    (n, E, P, Q) => `Triangle ${n.T} has side ${n.base} produced to ${n.S}. Its exterior angle at ${n.V2} is ${E}, while the interior angles at ${n.V0} and ${n.V1} are ${P} and ${Q}. Find $x$.`,
];
function exteriorHardAlg(rng) {
    return retry(() => {
        const x0 = ri(rng, 10, 35), p = ri(rng, 1, 3), q = ri(rng, 1, 4), dd = ri(rng, 1, 2);
        const c1 = ri(rng, 5, 40), c2 = ri(rng, 5, 40);
        const e = c1 + c2 - dd * x0, r = p + q + dd;
        if (e < -30 || e > 50) return null;
        const E = r * x0 + e, P = p * x0 + c1, Q = q * x0 + c2;
        if (E >= 170 || P < 15 || Q < 15 || E !== P + Q) return null;
        const ddTex = dd === 1 ? 'x' : `${dd}x`;
        const stem = rc(rng, EXT_ALG), n = names(rng);
        return {
            clue: stem(n, dx(r, e), dx(p, c1), dx(q, c2)),
            // A fixed shape: angles drawn to size would let x be read off with a protractor.
            diagram: exteriorTriangle(n, 62, 56, { v0: `(${expr(p, c1)})°`, v1: `(${expr(q, c2)})°`, ext: `(${expr(r, e)})°` }),
            answer: String(x0), answerDisplay: `$x = ${x0}$`,
            worked: `Exterior angle = sum of opposite angles: $${expr(r, e)} = ${expr(p, c1)} + ${expr(q, c2)}$, so ${dd === 1 ? '' : `$${ddTex} = ${c1 + c2 - e}$, so `}$x = ${x0}$`,
        };
    });
}

// Two steps: the interior angle and the exterior angle lie on a straight line (sum 180),
// then the exterior angle equals the sum of its opposite interior angles.
const EXT_LINE = [
    (n, i1, e1, P) => `Side ${n.base} of triangle ${n.T} is extended to ${n.S}. Angle ${n.int2} is ${i1} and the exterior angle ${n.ext} is ${e1}. The angle at ${n.V0} is ${d(P)}. Find the size of the angle at ${n.V1}.`,
    (n, i1, e1, P) => `In triangle ${n.T}, side ${n.base} is produced to ${n.S}. Angle ${n.int2} and the exterior angle ${n.ext} are ${i1} and ${e1}. If the angle at ${n.V0} is ${d(P)}, find the angle at ${n.V1}.`,
];
function exteriorHardLine(rng) {
    return retry(() => {
        const x0 = ri(rng, 10, 30), p1 = ri(rng, 1, 3), p2 = ri(rng, 1, 4);
        if (p1 === p2) return null;
        const c1 = rc(rng, [-5, 0, 5, 10, 15, 20]), c2 = 180 - (p1 + p2) * x0 - c1;
        if (c2 < -30 || c2 > 40) return null;
        const A1 = p1 * x0 + c1, E = p2 * x0 + c2;
        if (A1 < 20 || E < 40 || E > 170) return null;
        const P = ri(rng, 20, E - 20), Q = E - P;
        const stem = rc(rng, EXT_LINE), n = names(rng);
        return {
            clue: stem(n, dx(p1, c1), dx(p2, c2), P),
            diagram: exteriorTriangle(n, P, (180 - P) / 2, { v0: `${P}°`, v1: '?', v2: `(${expr(p1, c1)})°`, ext: `(${expr(p2, c2)})°` }),
            answer: String(Q), answerDisplay: `${Q}°`,
            worked: `Angles on a straight line sum to $180$°: $(${expr(p1, c1)}) + (${expr(p2, c2)}) = 180$, so $x = ${x0}$ and the exterior angle is $${E}$°. Exterior angle = sum of opposite angles: $${E} - ${P} = ${Q}$°`,
        };
    });
}

function exteriorFn(rng, diff) {
    if (diff === 'Easy') return exteriorEasy(rng);
    if (diff === 'Medium') return exteriorMedium(rng);
    return rng() < 0.5 ? exteriorHardAlg(rng) : exteriorHardLine(rng);
}

// ── Naming angle pairs on parallel lines (angle-pairs) ────────────────────────
const PAIR = {
    corresponding: { label: 'corresponding angles', why: 'Both angles are on the same side of the transversal, in matching positions: corresponding angles.' },
    alternate: { label: 'alternate angles', why: 'The angles lie between the lines on opposite sides of the transversal: alternate angles.' },
    'co-interior': { label: 'co-interior angles', why: 'Both angles are between the lines on the same side of the transversal: co-interior angles.' },
};
const PAIR_TYPES = ['corresponding', 'alternate', 'co-interior'];
const ALL_PAIR_LABELS = ['corresponding angles', 'alternate angles', 'co-interior angles', 'vertically opposite angles'];

const EASY_PAIR_STEMS = [
    'Two parallel lines are cut by a transversal, as shown. What is the relationship between the two marked angles?',
    'The diagram shows parallel lines cut by a transversal. Name the type of angle pair that is marked.',
    'Two angles are formed by parallel lines and a transversal. Which name describes the pair marked on the diagram?',
    'The lines in the diagram are parallel. What kind of angle pair are the two marked angles?',
    'Identify the angle relationship between the two marked angles, where the lines are parallel.',
    'Name the relationship between the two angles marked in the diagram, given that the lines are parallel.',
];
function anglePairsEasy(rng) {
    const type = rc(rng, PAIR_TYPES), a = ri(rng, 35, 145);
    const correct = PAIR[type].label;
    const wrong = ALL_PAIR_LABELS.filter((l) => l !== correct);
    const q = mcq(rng, rc(rng, EASY_PAIR_STEMS), [correct, ...wrong]);
    return {
        clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay,
        worked: PAIR[type].why,
        diagram: { type: 'parallel-transversal', a, angleType: type, essential: true },
    };
}

const MED_PAIR_STEMS = [
    (a) => `Two parallel lines are cut by a transversal. One angle is ${d(a)}, as shown. Find the size of the angle marked ?, and give the reason.`,
    (a) => `The diagram shows parallel lines and a transversal. If one angle is ${d(a)}, find the marked angle and name the reason.`,
    (a) => `Parallel lines are cut by a transversal. The angle shown is ${d(a)}. Calculate the angle marked ?, giving a reason.`,
    (a) => `A transversal crosses two parallel lines. One of the angles it forms is ${d(a)}. Find the angle marked ? and state why it has that size.`,
    (a) => `The lines in the diagram are parallel. Given that one angle is ${d(a)}, work out the size of the marked angle and explain.`,
    (a) => `Two parallel lines are crossed by a transversal, as shown. The angle at the top is ${d(a)}. Find the marked angle, with a reason.`,
    (a) => `Parallel lines are cut by a transversal, and one of the angles formed is ${d(a)}. Work out the marked angle and give a reason.`,
    (a) => `A transversal cuts two parallel lines. One angle is ${d(a)}. Find the angle marked ? and justify your answer.`,
    (a) => `Two parallel lines have a transversal across them. If an angle is ${d(a)}, what is the size of the marked angle? Give a reason.`,
    (a) => `The diagram shows two parallel lines with a transversal. One angle is ${d(a)}. Name the marked angle's size and explain why.`,
    (a) => `Parallel lines and a transversal form the angles shown. One of them is ${d(a)}. Find the angle marked ?, with a reason.`,
    (a) => `A pair of parallel lines is cut by a transversal. Given an angle of ${d(a)}, calculate the marked angle and state the reason.`,
];
function anglePairsMedium(rng) {
    const type = rc(rng, PAIR_TYPES), a = ri(rng, 35, 145);
    const v = type === 'co-interior' ? 180 - a : a;
    const worked = type === 'co-interior'
        ? `Co-interior angles sum to $180$°: $${a} + ${v} = 180$, so the marked angle is $${v}$°`
        : `${PAIR[type].label[0].toUpperCase()}${PAIR[type].label.slice(1)} are equal, so the marked angle is $${v}$°`;
    return {
        clue: rc(rng, MED_PAIR_STEMS)(a), answer: String(v), answerDisplay: `${v}° (${PAIR[type].label})`,
        worked,
        diagram: { type: 'parallel-transversal', a, angleType: type, essential: true },
    };
}

const HARD_PARALLEL = {
    'co-interior': {
        wording: [
            (a, b) => `Two lines are cut by a transversal. The co-interior angles are ${d(a)} and ${d(b)}. Are the two lines parallel? Justify your answer.`,
            (a, b) => `A transversal meets two lines, giving co-interior angles of ${d(a)} and ${d(b)}. Decide whether the lines are parallel, with a reason.`,
            (a, b) => `Co-interior angles formed by a transversal across two lines measure ${d(a)} and ${d(b)}. Are the lines parallel? Justify.`,
            (a, b) => `Two lines are cut by a transversal, and their co-interior angles are ${d(a)} and ${d(b)}. Are the lines parallel? Give a reason.`,
        ],
        display: (a, b, yes) => (yes ? 'Yes, co-interior angles sum to 180°' : `No, co-interior angles sum to ${a + b}°, not 180°`),
        worked: (a, b, yes) => `Co-interior angles add to $${a} + ${b} = ${a + b}$°, which ${yes ? 'is' : 'is not'} $180$°, so the lines ${yes ? 'are' : 'are not'} parallel`,
    },
    alternate: {
        wording: [
            (a, b) => `A transversal cuts two lines, forming alternate angles of ${d(a)} and ${d(b)}. Are the lines parallel? Justify your answer.`,
            (a, b) => `Two lines are crossed by a transversal. The alternate angles are ${d(a)} and ${d(b)}. Are the lines parallel? Give a reason.`,
            (a, b) => `Alternate angles between two lines and a transversal are ${d(a)} and ${d(b)}. Decide whether the lines are parallel.`,
            (a, b) => `A transversal crosses two lines, and the alternate angles are ${d(a)} and ${d(b)}. Are the lines parallel? Explain.`,
        ],
        display: (a, b, yes) => (yes ? 'Yes, alternate angles are equal' : `No, the alternate angles are ${a}° and ${b}°, which are not equal`),
        worked: (a, b, yes) => `Alternate angles are equal only when the lines are parallel: ${a} and ${b} are ${yes ? 'equal' : 'not equal'}, so the lines ${yes ? 'are' : 'are not'} parallel`,
    },
    corresponding: {
        wording: [
            (a, b) => `Corresponding angles formed by a transversal across two lines are ${d(a)} and ${d(b)}. Are the two lines parallel? Justify.`,
            (a, b) => `A transversal crosses two lines. The corresponding angles are ${d(a)} and ${d(b)}. Are the lines parallel? Explain.`,
            (a, b) => `Two lines are cut by a transversal, and the corresponding angles measure ${d(a)} and ${d(b)}. Are the lines parallel?`,
            (a, b) => `Corresponding angles of ${d(a)} and ${d(b)} are formed by a transversal across two lines. Are the lines parallel? Justify.`,
        ],
        display: (a, b, yes) => (yes ? 'Yes, corresponding angles are equal' : `No, the corresponding angles are ${a}° and ${b}°, which are not equal`),
        worked: (a, b, yes) => `Corresponding angles are equal only when the lines are parallel: ${a} and ${b} are ${yes ? 'equal' : 'not equal'}, so the lines ${yes ? 'are' : 'are not'} parallel`,
    },
};
const HARD_PAIR_STEMS = [
    (a) => `Two parallel lines are cut by a transversal. Angle P is alternate to the ${d(a)} angle, and angle Q is co-interior with angle P. Find the size of angle Q, giving a reason for each step.`,
    (a) => `Parallel lines are cut by a transversal. Angle P is alternate to an angle of ${d(a)}, and angle Q is co-interior with angle P. Find angle Q and give a reason for each step.`,
    (a) => `A transversal crosses two parallel lines. Angle P is alternate to the ${d(a)} angle, while angle Q is co-interior with P. Calculate angle Q, naming the reason for each step.`,
    (a) => `Lines PQ and RS are parallel and cut by a transversal. Angle P is alternate to an angle of ${d(a)}. Angle Q is co-interior with angle P. Find angle Q, with a reason for each step.`,
];
function anglePairsHard(rng) {
    if (rng() < 0.5) {
        return retry(() => {
            const type = rc(rng, Object.keys(HARD_PARALLEL));
            const a = ri(rng, 40, 140), yes = rng() < 0.5;
            let b;
            if (type === 'co-interior') b = yes ? 180 - a : 180 - a + (rng() < 0.5 ? -1 : 1) * ri(rng, 2, 15);
            else b = yes ? a : a + (rng() < 0.5 ? -1 : 1) * ri(rng, 2, 15);
            if (b < 1 || b > 179 || (!yes && b === (type === 'co-interior' ? 180 - a : a))) return null;
            const t = HARD_PARALLEL[type];
            return { clue: rc(rng, t.wording)(a, b), answer: yes ? 'Yes' : 'No',
                answerDisplay: t.display(a, b, yes), worked: t.worked(a, b, yes) };
        });
    }
    const a = ri(rng, 30, 150);
    return {
        clue: rc(rng, HARD_PAIR_STEMS)(a), answer: String(180 - a),
        answerDisplay: `${180 - a}° (alternate angles are equal; co-interior angles sum to 180°)`,
        worked: `Angle P = $${a}$° (alternate angles are equal), then Q = $180 - ${a} = ${180 - a}$° (co-interior angles sum to $180$°)`,
    };
}

function anglePairsFn(rng, diff) {
    if (diff === 'Easy') return anglePairsEasy(rng);
    if (diff === 'Medium') return anglePairsMedium(rng);
    return anglePairsHard(rng);
}

// ── Geometric proofs: missing reasons (proof-reasons, Path Ext) ───────────────
// Each proof is numbered steps; exactly one step carries "[ ? ]". Options are reasons
// (Easy, Medium) or statements (Hard), or proposed reasons (Hard, "which is valid").
const EASY_INTROS = ['Study the proof of congruence.', 'The proof below shows two triangles are congruent.'];
const EASY_QUESTIONS = [
    'Which congruence test fits the step marked [ ? ]?',
    'What reason belongs in the step marked [ ? ]?',
    'Which congruence test is missing at the step marked [ ? ]?',
];
const EASY_TESTS = ['SSS', 'SAS', 'AAS', 'RHS'];
const EASY_WORKED = {
    SSS: 'Three pairs of sides are equal, so the congruence test is SSS.',
    SAS: 'Two sides and the included angle are equal, so the congruence test is SAS.',
    AAS: 'Two angles and a side that is not between them are equal, so the congruence test is AAS.',
    RHS: 'Both triangles have a right angle, equal hypotenuses and one other equal side, so the congruence test is RHS.',
};
function proofEasy(rng) {
    const kind = rc(rng, EASY_TESTS);
    const [A, B, C, D, E, F] = letters(rng, 6);
    const steps = {
        SSS: [`$${A}${B} = ${D}${E}$ (given)`, `$${B}${C} = ${E}${F}$ (given)`, `$${C}${A} = ${F}${D}$ (given)`],
        SAS: [`$${A}${B} = ${D}${E}$ (given)`, `$\\angle ${A}${B}${C} = \\angle ${D}${E}${F}$ (given)`, `$${B}${C} = ${E}${F}$ (given)`],
        AAS: [`$\\angle ${B}${A}${C} = \\angle ${E}${D}${F}$ (given)`, `$\\angle ${A}${B}${C} = \\angle ${D}${E}${F}$ (given)`, `$${B}${C} = ${E}${F}$ (given)`],
        RHS: [`$\\angle ${A}${C}${B} = 90$° (given)`, `$\\angle ${D}${F}${E} = 90$° (given)`, `$${A}${B} = ${D}${E}$ (hypotenuse, given)`, `$${A}${C} = ${D}${F}$ (given)`],
    }[kind];
    const lines = [...steps.map((s, i) => `${i + 1}. ${s}`),
        `${steps.length + 1}. Triangle ${A}${B}${C} is congruent to triangle ${D}${E}${F}, [ ? ]`];
    const stem = [rc(rng, EASY_INTROS), ...lines, rc(rng, EASY_QUESTIONS)].join('\n');
    const q = mcq(rng, stem, [kind, ...EASY_TESTS.filter((t) => t !== kind)]);
    return { clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, worked: EASY_WORKED[kind],
        diagram: proofTriangles(kind, [A, B, C, D, E, F]) };
}

const MED_REASONS = { vo: 'vertically opposite angles', alt: 'alternate angles', common: 'common side', given: 'given' };
function proofMedium(rng) {
    const kind = rc(rng, ['vo', 'alt', 'common', 'given']);
    const L = letters(rng, 6);
    const [A, B, C, D, E, F] = L;
    let stem, steps, worked, diagram;
    if (kind === 'vo') {
        stem = `Lines ${A}${C} and ${B}${D} meet at O. Study the proof, then answer the question.`;
        steps = [`$${A}O = ${C}O$ (given)`, `$${B}O = ${D}O$ (given)`,
            `$\\angle ${A}O${B} = \\angle ${C}O${D}$, [ ? ]`, `Triangle ${A}O${B} is congruent to triangle ${C}O${D} (SAS)`];
        diagram = crossedLines(L);
        worked = 'Angles opposite each other where two lines cross are equal, so the reason is vertically opposite angles.';
    } else if (kind === 'alt') {
        stem = `${A}${B} is parallel to ${C}${D}. Study the proof, then answer the question.`;
        steps = [`$${A}${B} = ${C}${D}$ (given)`, `$\\angle ${B}${A}${C} = \\angle ${D}${C}${A}$, [ ? ]`,
            `$${A}${C} = ${C}${A}$ (common side)`, `Triangle ${A}${B}${C} is congruent to triangle ${C}${D}${A} (SAS)`];
        diagram = parallelPair(L);
        worked = 'Alternate angles between parallel lines are equal, so the reason is alternate angles.';
    } else if (kind === 'common') {
        stem = `Study the proof for the kite ${A}${B}${C}${D}.`;
        steps = [`$${A}${B} = ${A}${D}$ (given)`, `$${C}${B} = ${C}${D}$ (given)`,
            `$${A}${C} = ${A}${C}$, [ ? ]`, `Triangle ${A}${B}${C} is congruent to triangle ${A}${D}${C} (SSS)`];
        diagram = kiteProof(L);
        worked = `Side ${A}${C} is shared by both triangles, so the reason is common side.`;
    } else {
        stem = `The diagram shows what is given about triangles ${A}${B}${C} and ${D}${E}${F}. Study the proof.`;
        steps = [`$${A}${B} = ${D}${E}$, [ ? ]`, `$\\angle ${A}${B}${C} = \\angle ${D}${E}${F}$ (given)`,
            `$${B}${C} = ${E}${F}$ (given)`, `Triangle ${A}${B}${C} is congruent to triangle ${D}${E}${F} (SAS)`];
        // The diagram is the only place the facts are given.
        diagram = { ...proofTriangles('SAS', L), essential: true };
        worked = `$${A}${B} = ${D}${E}$ is marked on the diagram as one of the given facts, so the reason is given.`;
    }
    const lines = steps.map((s, i) => `${i + 1}. ${s}`);
    const others = Object.keys(MED_REASONS).filter((k) => k !== kind).map((k) => MED_REASONS[k]);
    const q = mcq(rng, [stem, ...lines, 'Which reason fits the step marked [ ? ]?'].join('\n'), [MED_REASONS[kind], ...others]);
    return { clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, worked, diagram };
}

const CODE_TEXT = {
    SAS: 'SAS: two sides and the included angle are equal',
    SSS: 'SSS: all three sides are equal',
    SSA: 'SSA: two sides and a non-included angle are equal',
    AAA: 'AAA: all three angles are equal',
    AAS: 'AAS: two angles and a non-included side are equal',
    RHS: 'RHS: a right angle, the hypotenuse and one other side are equal',
};
function proofHard(rng) {
    const r = rng();
    if (r < 0.34) {
        // Parallelogram diagonals bisect each other: missing statement (corresponding sides).
        const [A, B, C, D] = letters(rng, 4);
        const intro = rc(rng, [
            `Prove that the diagonals of parallelogram ${A}${B}${C}${D} bisect each other, meeting at O.`,
            `The diagonals of parallelogram ${A}${B}${C}${D} meet at O. Prove that they bisect each other.`,
        ]);
        const lines = [
            `1. $${A}${B} = ${C}${D}$ (opposite sides of a parallelogram)`,
            `2. $\\angle O${A}${B} = \\angle O${C}${D}$ (alternate angles, ${A}${B} parallel to ${D}${C})`,
            `3. $\\angle O${B}${A} = \\angle O${D}${C}$ (alternate angles, ${A}${B} parallel to ${D}${C})`,
            `4. Triangle ${A}O${B} is congruent to triangle ${C}O${D} (ASA)`,
            '5. [ ? ] (corresponding sides of congruent triangles are equal)',
        ];
        const correct = `$${A}O = ${C}O$ and $${B}O = ${D}O$`;
        const wrong = [`$${A}${B} = ${B}${C}$`, `$\\angle ${A}O${B} = 90$°`, `$${A}${C} = ${B}${D}$`];
        const q = mcq(rng, [intro, ...lines, 'Which statement fits the step marked [ ? ]?'].join('\n'), [correct, ...wrong]);
        return { clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay,
            worked: `Corresponding sides of congruent triangles are equal: $${A}O = ${C}O$ and $${B}O = ${D}O$`,
            diagram: parallelogramDiagonals([A, B, C, D]) };
    }
    if (r < 0.67) {
        // Which proposed reason validly proves congruence (SAS data or SSS data).
        const [A, B, C, D, E, F] = letters(rng, 6);
        const sas = rng() < 0.5;
        const stem = sas
            ? `Triangles ${A}${B}${C} and ${D}${E}${F} have $${A}${B} = ${D}${E}$, $\\angle ${A}${B}${C} = \\angle ${D}${E}${F}$ and $${B}${C} = ${E}${F}$. Which of these reasons validly proves they are congruent?`
            : `Triangles ${A}${B}${C} and ${D}${E}${F} have $${A}${B} = ${D}${E}$, $${B}${C} = ${E}${F}$ and $${C}${A} = ${F}${D}$. Which of these reasons validly proves they are congruent?`;
        const correct = sas ? 'SAS' : 'SSS';
        const wrong = shuffled(rng, Object.keys(CODE_TEXT).filter((k) => k !== correct)).slice(0, 3);
        const q = mcq(rng, stem, [CODE_TEXT[correct], ...wrong.map((k) => CODE_TEXT[k])]);
        return { clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay,
            diagram: proofTriangles(correct, [A, B, C, D, E, F]),
            worked: sas ? `The angle ${A}${B}${C} is included between sides ${A}${B} and ${B}${C}, so SAS proves congruence.`
                : 'All three pairs of sides are equal, so SSS proves congruence.' };
    }
    // Isosceles triangle: the median from the apex bisects the apex angle (missing statement).
    const [P, Q, R, M] = letters(rng, 4);
    const lines = [
        `1. $${P}${Q} = ${P}${R}$ (given)`,
        `2. $${Q}${M} = ${R}${M}$ (${M} is the midpoint of ${Q}${R})`,
        `3. $${P}${M} = ${P}${M}$ (common side)`,
        `4. Triangle ${P}${Q}${M} is congruent to triangle ${P}${R}${M} (SSS)`,
        '5. [ ? ] (corresponding angles of congruent triangles are equal)',
    ];
    const correct = `$\\angle ${Q}${P}${M} = \\angle ${R}${P}${M}$`;
    const wrong = [`$${P}${M} = ${Q}${R}$`, `$${Q}${M} = 2${P}${M}$`, `$\\angle ${Q}${P}${R} = 90$°`];
    const intro = `In triangle ${P}${Q}${R}, ${M} is the midpoint of ${Q}${R}. Prove that ${P}${M} bisects angle ${Q}${P}${R}.`;
    const q = mcq(rng, [intro, ...lines, 'Which statement fits the step marked [ ? ]?'].join('\n'), [correct, ...wrong]);
    return { clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, diagram: medianProof([P, Q, R, M]),
        worked: `Corresponding angles of congruent triangles are equal: $\\angle ${Q}${P}${M} = \\angle ${R}${P}${M}$` };
}

function proofReasonsFn(rng, diff) {
    if (diff === 'Easy') return proofEasy(rng);
    if (diff === 'Medium') return proofMedium(rng);
    return proofHard(rng);
}

// ── Export ────────────────────────────────────────────────────────────────────
export const EXAM_OPS = {
    'Properties of Geometrical Figures': {
        'angle-sums': { fn: angleSumsFn, exclusive: true },
        'exterior-angle': { fn: exteriorFn, exclusive: true },
        'angle-pairs': { fn: anglePairsFn, exclusive: true },
        'proof-reasons': { fn: proofReasonsFn, exclusive: true },
    },
};
