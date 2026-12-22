// =============================================================
// generators/topics/measurement/volume.js
// Volume: prisms, cylinders and capacity (Stage 4), pyramids, spheres
// and composite solids with a part removed (Stage 5).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3d).
// =============================================================

import { fixedHU, rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Volume: prisms, cylinders & capacity (S4); pyramids & spheres (S5) ----
// ---- Composite solids with a part removed (MA5-VOL-C-01): right prisms and cylinders only ----
// Easy: a rectangular hole through a cuboid (whole numbers). Medium: a cylindrical hole in a
// cuboid, in terms of π or to 1 d.p. Hard: find the missing hole dimension from the remaining volume.
// Composite solids with a part removed. Every clue names its three dimensions
// (length, width, height) so the hole's orientation is never ambiguous; the hole
// is always a length × width rectangle that fits the base with walls left.
const _removedDims = (L, W, H) =>
    `length $${L}\\text{ cm}$, width $${W}\\text{ cm}$ and height $${H}\\text{ cm}$`;

// Medium: a hollow cylinder, V = π(R² − r²)h, exact or to 1 d.p.
function _pipeMedium(rng) {
    const R = ri(rng, 3, 8), r = ri(rng, 1, R - 1), h = ri(rng, 5, 20);
    const k = (R * R - r * r) * h;
    const dims = `outer radius $${R}\\text{ cm}$, inner radius $${r}\\text{ cm}$ and length $${h}\\text{ cm}$`;
    const stem = rc(rng, [
        `A metal pipe is a hollow cylinder with ${dims}. Find the volume of metal`,
        `A concrete drainage pipe has ${dims}. Calculate the volume of concrete in the pipe`,
        `A wooden napkin ring is a cylinder with a cylindrical hole through its centre. It has ${dims}. Find the volume of wood`,
        `A hollow cylinder has ${dims}. Find the volume of the material it is made from`,
    ]);
    const worked = `$V = \\pi(${R}^2 - ${r}^2)(${h}) = \\pi(${R * R} - ${r * r})(${h}) = ${k}\\pi`;
    if (rng() < 0.5) {
        return { clue: `${stem}, in terms of $\\pi$.`, answer: `${k}π`, answerDisplay: `$${k}\\pi\\text{ cm}^3$`,
            worked: `${worked}\\text{ cm}^3$` };
    }
    const v = fixedHU(k * Math.PI, 1);
    return { clue: `${stem}, correct to 1 decimal place.`, answer: v, answerDisplay: `$${v}\\text{ cm}^3$`,
        worked: `${worked} = ${v}\\text{ cm}^3$ (1 d.p.)` };
}

// Medium: a cuboid with a groove of triangular cross-section cut along its length,
// V = LWH − ½btL (b is even, so the answer is a whole number).
function _grooveMedium(rng) {
    const L = ri(rng, 8, 15), W = ri(rng, 6, 12), H = ri(rng, 4, 9);
    const b = 2 * ri(rng, 1, Math.floor((W - 2) / 2)), t = ri(rng, 1, H - 2);
    const block = L * W * H, groove = (b * t / 2) * L, V = block - groove;
    const DIMS = _removedDims(L, W, H);
    return { clue: rc(rng, [
        `A wooden block has ${DIMS}. A groove with a triangular cross-section, of base $${b}\\text{ cm}$ and height $${t}\\text{ cm}$, is cut into the top face along the full length. Find the volume of wood that remains.`,
        `A cuboid with ${DIMS} has a triangular prism removed along its whole length. The triangular cross-section has base $${b}\\text{ cm}$ and height $${t}\\text{ cm}$. Calculate the remaining volume.`,
        `A V-shaped channel runs the full length of a concrete block with ${DIMS}. The channel's triangular cross-section has base $${b}\\text{ cm}$ and height $${t}\\text{ cm}$. Find the volume of concrete.`,
    ]),
        answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
        worked: `$V = ${L} \\times ${W} \\times ${H} - \\tfrac{1}{2} \\times ${b} \\times ${t} \\times ${L} = ${block} - ${groove} = ${V}\\text{ cm}^3$` };
}

function _genCompositeRemoved(rng, diff) {
    if (diff === 'Easy') {
        const L = ri(rng, 6, 12), W = ri(rng, 4, 9), H = ri(rng, 2, 8);
        const l = ri(rng, 1, L - 2), w = ri(rng, 1, W - 2);
        const outer = L * W * H, hole = l * w * H, V = outer - hole;
        const DIMS = _removedDims(L, W, H);
        return { clue: rc(rng, [
            `A solid cuboid has ${DIMS}. A rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is cut right through it, along the height. Find the volume of the remaining solid.`,
            `A block has ${DIMS}. A rectangular channel of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is cut through its full height. What volume remains?`,
            `From a cuboid with ${DIMS}, a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is removed through the full height. Calculate the remaining volume.`,
            `A cuboid with ${DIMS} has a rectangular prism of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ taken out, running its full height. Work out the volume of the solid that remains.`,
            `Find the volume left after a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is drilled through a solid with ${DIMS}, running along its height.`,
            `A solid with ${DIMS} has a rectangular section of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ removed right through it, parallel to its height. Calculate the volume that is left.`,
            `A solid cuboid with ${DIMS} has a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ removed through its height. What volume remains?`,
            `A cuboid, ${DIMS}, is drilled through its height with a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$. Find the remaining volume.`,
            `Work out the volume of the solid that is left when a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ runs through a cuboid with ${DIMS}.`,
            `A cuboid with ${DIMS} loses a rectangular section of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ along its full height. What is the volume of what remains?`,
            `Calculate the volume remaining after a rectangular slot of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is cut through a solid with ${DIMS}, along its height.`,
            `A solid with ${DIMS} has a rectangular tunnel of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ going right through its height. Find the volume that remains.`,
        ]),
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = ${L} \\times ${W} \\times ${H} - ${l} \\times ${w} \\times ${H} = ${outer} - ${hole} = ${V}\\text{ cm}^3$` };
    }
    if (diff === 'Medium') {
        // Three solids: a cuboid with a cylindrical hole, a hollow cylinder (pipe),
        // and a cuboid with a triangular groove cut along its length.
        const kind = rng();
        if (kind >= 0.75) return _grooveMedium(rng);
        if (kind >= 0.5) return _pipeMedium(rng);
        const L = ri(rng, 8, 14), W = ri(rng, 6, 12), H = ri(rng, 3, 9);
        // the circular hole must fit the base (diameter 2r within the shorter side, with walls left)
        const r = ri(rng, 1, Math.min(4, Math.floor((Math.min(L, W) - 2) / 2)));
        const Vc = L * W * H, k = r * r * H;
        const clueStem = `A solid cuboid has ${_removedDims(L, W, H)}. A cylindrical hole of radius $${r}\\text{ cm}$ is drilled right through it, along the height`;
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `${clueStem}. Find the volume of the remaining solid in terms of $\\pi$.`,
                `${clueStem}. Give the remaining volume exactly, in terms of $\\pi$.`,
                `${clueStem}. Express the remaining volume in terms of $\\pi$.`,
                `${clueStem}. Leave your answer in terms of $\\pi$.`,
                `${clueStem}. Give the volume that remains, exact and in terms of $\\pi$.`,
                `${clueStem}. Write the remaining volume in terms of $\\pi$, without rounding.`,
            ]),
                answer: `${Vc} - ${k}π`, answerDisplay: `$${Vc} - ${k}\\pi\\text{ cm}^3$`,
                worked: `$V = ${Vc} - \\pi(${r})^2(${H}) = ${Vc} - ${k}\\pi\\text{ cm}^3$` };
        }
        const v = Vc - k * Math.PI;
        return { clue: rc(rng, [
            `${clueStem}. Find the volume of the remaining solid, giving your answer to 1 decimal place.`,
            `${clueStem}. Calculate the remaining volume correct to 1 d.p.`,
            `${clueStem}. Give the remaining volume to 1 decimal place.`,
            `${clueStem}. Find the remaining volume, rounded to 1 d.p.`,
            `${clueStem}. Find the remaining volume, to 1 decimal place.`,
            `${clueStem}. Work out the remaining volume, rounded to 1 decimal place.`,
        ]),
            answer: fixedHU(v, 1), answerDisplay: `$${fixedHU(v, 1)}\\text{ cm}^3$`,
            worked: `$V = ${Vc} - \\pi(${r})^2(${H}) = ${Vc} - ${k}\\pi = ${fixedHU(v, 1)}\\text{ cm}^3$ (1 d.p.)` };
    }
    // Hard: the missing dimension, from the remaining volume
    const L = ri(rng, 8, 14), W = ri(rng, 6, 12), H = ri(rng, 2, 8);
    if (rng() < 0.5) {
        const l = ri(rng, 1, L - 2), w = ri(rng, 1, W - 2), R = H * (L * W - l * w);
        const DIMS = _removedDims(L, W, H);
        return { clue: rc(rng, [
            `A solid cuboid has ${DIMS}. A rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$ is cut right through it, along the height. The remaining volume is $${R}\\text{ cm}^3$. Find $w$.`,
            `A cuboid with ${DIMS} has a rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$ cut through its full height. The volume that remains is $${R}\\text{ cm}^3$. Calculate $w$.`,
            `A block with ${DIMS} is bored through its height with a rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$, leaving a volume of $${R}\\text{ cm}^3$. Find $w$.`,
            `Find $w$ when a rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$ is cut through a solid with ${DIMS}, running along its height, and the volume left is $${R}\\text{ cm}^3$.`,
        ]),
            answer: String(w), answerDisplay: `$w = ${w}\\text{ cm}$`,
            worked: `$${R} = ${H}(${L * W} - ${l}w)$, so ${l === 1 ? '' : `$${l}w = ${L * W - R / H}$, so `}$w = ${w}\\text{ cm}$` };
    }
    // the hole's diameter must fit the shorter base side, with walls left (as in Medium)
    const r = ri(rng, 1, Math.min(4, Math.floor((Math.min(L, W) - 2) / 2))), k = r * r * H, Vc = L * W * H;
    const DIMS = _removedDims(L, W, H);
    return { clue: rc(rng, [
        `A solid cuboid has ${DIMS}. A cylindrical hole of height $${H}\\text{ cm}$ is drilled right through it, and the remaining volume is $${Vc} - ${k}\\pi\\text{ cm}^3$. Find the radius of the hole.`,
        `A solid with ${DIMS} has a cylindrical hole drilled along its height. The volume left, exactly, is $${Vc} - ${k}\\pi\\text{ cm}^3$. Find the radius of the hole.`,
        `A cuboid with ${DIMS} has a cylindrical hole of height $${H}\\text{ cm}$ drilled through it. Its remaining volume is $${Vc} - ${k}\\pi\\text{ cm}^3$. Calculate the radius of the hole.`,
        `Find the radius of a cylindrical hole drilled through a cuboid with ${DIMS}, along its height, if the volume remaining is $${Vc} - ${k}\\pi\\text{ cm}^3$.`,
    ]),
        answer: String(r), answerDisplay: `$r = ${r}\\text{ cm}$`,
        worked: `$${k} = r^2 \\times ${H}$, so $r^2 = ${r * r}$ and $r = ${r}\\text{ cm}$` };
}

// Easy, further kinds. 'cube': the volume from one edge. 'base': a prism from its
// cross-sectional area and height. 'unit-cubes': how many 1 cm cubes fill a box.
// 'cyl-base': a cylinder from its base area and height. 'ml-to-l': millilitres to litres.
// 'box-ml': the capacity of a box in millilitres.
function _volumeEasyMore(rng, kind, solid) {
    if (kind === 'cube') {
        const a = ri(rng, 2, 10), V = a * a * a;
        return { clue: rc(rng, [
            `A cube has edges of length $${a}\\text{ cm}$. Find its volume.`,
            `Each edge of a cube is $${a}\\text{ cm}$ long. What is the volume of the cube?`,
        ]), answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = ${a} \\times ${a} \\times ${a} = ${V}\\text{ cm}^3$`,
            diagram: solid('prism', { l: a, w: a, h: a }, 'V') };
    }
    if (kind === 'base' || kind === 'cyl-base') {
        const A = ri(rng, 6, 40), h = ri(rng, 2, 12), V = A * h;
        const what = kind === 'base' ? rc(rng, ['prism', 'hexagonal prism', 'trapezoidal prism']) : 'cylinder';
        const area = kind === 'base' ? 'cross-sectional area' : 'base area';
        return { clue: rc(rng, [
            `A ${what} has a ${area} of $${A}\\text{ cm}^2$ and a height of $${h}\\text{ cm}$. Find its volume.`,
            `Find the volume of a ${what} with a ${area} of $${A}\\text{ cm}^2$ and a height of $${h}\\text{ cm}$.`,
        ]), answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = Ah = ${A} \\times ${h} = ${V}\\text{ cm}^3$` };
    }
    if (kind === 'unit-cubes') {
        const l = ri(rng, 2, 6), w = ri(rng, 2, 5), h = ri(rng, 2, 4), n = l * w * h;
        return { clue: rc(rng, [
            `How many $1\\text{ cm}$ cubes are needed to fill a box that is $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$?`,
            `A box measuring $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$ is packed with $1\\text{ cm}$ cubes. How many cubes fit?`,
        ]), answer: String(n), answerDisplay: `${n} cubes`,
            worked: `$${l} \\times ${w} = ${l * w}$ cubes in each layer, and $${h}$ layers give $${l * w} \\times ${h} = ${n}$ cubes` };
    }
    if (kind === 'ml-to-l') {
        const mL = ri(rng, 3, 95) * 100;
        const L = mL / 1000;
        return { clue: rc(rng, [
            `Convert $${mL}\\text{ mL}$ to litres (L).`,
            `A bottle holds $${mL}\\text{ mL}$. How many litres is this?`,
        ]), answer: String(L), answerDisplay: `$${L}\\text{ L}$`,
            worked: `$${mL} \\div 1000 = ${L}\\text{ L}$` };
    }
    // box-ml: 1 cm³ holds 1 mL
    const l = ri(rng, 2, 12), w = ri(rng, 2, 10), h = ri(rng, 2, 10), V = l * w * h;
    return { clue: rc(rng, [
        `A box is $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ high. How many millilitres of water does it hold when full?`,
        `A container is shaped like a rectangular prism, $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ high. What is its capacity in millilitres (mL)?`,
    ]), answer: String(V), answerDisplay: `$${V}\\text{ mL}$`,
        worked: `$V = ${l} \\times ${w} \\times ${h} = ${V}\\text{ cm}^3$, and $1\\text{ cm}^3 = 1\\text{ mL}$, so it holds $${V}\\text{ mL}$` };
}

export function genVolume(rng, diff, allowedOps, ctx) {
    const OPS = ['prism', 'cylinder', 'capacity', 'pyramid', 'cone', 'sphere', 'composite-removed'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    if (op === 'composite-removed') return _genCompositeRemoved(rng, diff);
    const solid = (kind, dims, find, extra) => ({ type: 'solid', kind, dims, find, ...extra });

    // cone: V = ⅓πr²h (r²h divisible by 3 → integer coefficient of π). Easy: radius + height in terms of π;
    // Medium: diameter given, or a numeric answer with π ≈ 3.14; Hard: find the height from the volume,
    // or the slant height by Pythagoras.
    if (op === 'cone') {
        const nicePair = (rLo, rHi, hLo, hHi) => { const r = ri(rng, rLo, rHi); let h = ri(rng, hLo, hHi); while ((r * r * h) % 3 !== 0) h += 1; return [r, h]; };
        if (diff === 'Hard') {
            if (rng() < 0.5) {
                const [r, h] = nicePair(3, 9, 3, 12), coeff = r * r * h / 3;
                const coneHClue = rc(rng, [
                    `A cone has volume $${coeff}\\pi\\text{ cm}^3$ and base radius $${r}\\text{ cm}$. Find its perpendicular height.`,
                    `A cone has volume $${coeff}\\pi\\text{ cm}^3$ and base radius $${r}\\text{ cm}$. Calculate its perpendicular height.`,
                    `The volume of a cone is $${coeff}\\pi\\text{ cm}^3$ and its base radius is $${r}\\text{ cm}$. Find the perpendicular height.`,
                ]);
                return { clue: coneHClue,
                    answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                    worked: `$${coeff}\\pi = \\tfrac{1}{3}\\pi (${r})^2 h \\Rightarrow h = \\dfrac{3 \\times ${coeff}}{${r * r}} = ${h}\\text{ cm}$`,
                    diagram: solid('cone', { r, h }, 'h', { given: `V = ${coeff}π cm³` }) };
            }
            const [r, h, l] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
            const coneSClue = rc(rng, [
                `A cone has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its {{concept:slant height}}.`,
                `Calculate the {{concept:slant height}} of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$.`,
                `A cone has a base radius of $${r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find its {{concept:slant height}}.`,
            ]);
            return { clue: coneSClue,
                answer: String(l), answerDisplay: `$${l}\\text{ cm}$`,
                worked: `$l = \\sqrt{r^2 + h^2} = \\sqrt{${r}^2 + ${h}^2} = \\sqrt{${r * r + h * h}} = ${l}\\text{ cm}$` };
        }
        if (diff === 'Medium') {
            const [r, h] = nicePair(2, 7, 3, 12), coeff = r * r * h / 3;
            if (rng() < 0.5) {
                const coneDClue = rc(rng, [
                    `A cone has a base diameter of $${2 * r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find its volume, leaving your answer in terms of $\\pi$.`,
                    `Find the volume of a cone with a base diameter of $${2 * r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                    `A cone has base diameter $${2 * r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Calculate its volume in terms of $\\pi$.`,
                ]);
                return { clue: coneDClue,
                    answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ cm}^3$`,
                    worked: `$r = ${2 * r} \\div 2 = ${r}$; $V = \\tfrac{1}{3}\\pi (${r})^2(${h}) = ${coeff}\\pi\\text{ cm}^3$` };
            }
            const num = Math.round(3.14 * coeff * 10) / 10;
            const coneNClue = rc(rng, [
                `Find the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `Calculate the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding to 1 decimal place.`,
                `A cone has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$ and give the volume to 1 decimal place.`,
            ]);
            return { clue: coneNClue,
                answer: String(num), answerDisplay: `$${num}\\text{ cm}^3$`,
                worked: `$V = \\tfrac{1}{3}\\pi r^2 h \\approx \\tfrac{1}{3} \\times 3.14 \\times ${r * r} \\times ${h} = ${num}\\text{ cm}^3$`,
                diagram: solid('cone', { r, h }, 'V') };
        }
        const [r, h] = nicePair(2, 9, 2, 12), coeff = r * r * h / 3;
        const coneClue = rc(rng, [
            `Find the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Calculate the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Determine the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `A cone has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its volume, leaving your answer in terms of $\\pi$.`,
            `What is the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            `Find the volume of a cone with a base radius of $${r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `A conical cup has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Calculate its volume in terms of $\\pi$.`,
        ]);
        return { clue: coneClue,
            answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{3}\\pi r^2 h = \\tfrac{1}{3}\\pi (${r})^2(${h}) = ${coeff}\\pi\\text{ cm}^3$`,
            diagram: solid('cone', { r, h }, 'V') };
    }

    if (op === 'prism') {
        if (diff === 'Easy') {
            const k = rc(rng, ['box', 'box', 'cube', 'base', 'unit-cubes']);
            if (k !== 'box') return _volumeEasyMore(rng, k, solid);
        }
        if (diff === 'Easy') {
            const l = ri(rng, 2, 10), w = ri(rng, 2, 10), h = ri(rng, 2, 10);
            const prismClue = rc(rng, [
                `Find the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `Calculate the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `Determine the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `What is the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$?`,
                `A rectangular box measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Find its volume.`,
                `A rectangular box has dimensions $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. What is its volume?`,
                `What is the volume of a rectangular box measuring $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$?`,
                `Work out the volume of a rectangular prism that is $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `A rectangular prism has side lengths $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. What is its volume?`,
                `Give the volume of a rectangular prism measuring $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `Find the amount of space inside a rectangular prism of size $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `A rectangular block is $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Calculate the volume of the block.`,
            ]);
            return { clue: prismClue,
                answer: String(l * w * h), answerDisplay: `$${l * w * h}\\text{ cm}^3$`,
                worked: `$V = ${l} \\times ${w} \\times ${h} = ${l * w * h}\\text{ cm}^3$`,
                diagram: solid('prism', { l, w, h }, 'V') };
        }
        if (diff === 'Hard') {
            const r = rng();
            // The two-block composite is Stage 5 content; Stage 4 sheets keep the reverse (missing height) form.
            if (r < 0.45 && ctx?.stage === 'Stage 5') {
                // composite "L-shaped" solid: two stacked rectangular prisms
                const l1 = ri(rng, 4, 10), w1 = ri(rng, 3, 8), h1 = ri(rng, 2, 6);
                const l2 = ri(rng, 2, l1 - 1), h2 = ri(rng, 2, 6);
                const V1 = l1 * w1 * h1, V2 = l2 * w1 * h2, V = V1 + V2;
                const lower = `$${l1}\\text{ cm} \\times ${w1}\\text{ cm} \\times ${h1}\\text{ cm}$`;
                const upper = `$${l2}\\text{ cm} \\times ${w1}\\text{ cm} \\times ${h2}\\text{ cm}$`;
                const compClue = rc(rng, [
                    `A solid is made of two rectangular blocks sharing a width of $${w1}\\text{ cm}$. The lower block is ${lower} and the upper block is ${upper}. Find the total volume.`,
                    `A solid is built from two rectangular blocks that share a width of $${w1}\\text{ cm}$. The lower block measures ${lower} and the upper block measures ${upper}. Calculate the total volume.`,
                    `A solid consists of two rectangular blocks with a common width of $${w1}\\text{ cm}$. The lower block is ${lower} and the upper block is ${upper}. Find the total volume of the solid.`,
                    `A solid is formed from two rectangular blocks with a shared width of $${w1}\\text{ cm}$. The lower block is ${lower} and the upper block is ${upper}. What is its total volume?`,
                    `Two rectangular blocks, both $${w1}\\text{ cm}$ wide, are joined to form a solid. The lower block is ${lower} and the upper block is ${upper}. Find the total volume.`,
                ]);
                return { clue: compClue,
                    answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
                    worked: `$V = ${V1} + ${V2} = ${V}\\text{ cm}^3$` };
            }
            // inverse: missing dimension given the volume of a rectangular prism
            const l = ri(rng, 2, 10), w = ri(rng, 2, 10), h = ri(rng, 2, 10), V = l * w * h;
            const invClue = rc(rng, [
                `A rectangular prism has volume $${V}\\text{ cm}^3$, length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$. Find its height.`,
                `A rectangular prism has volume $${V}\\text{ cm}^3$, length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$. Calculate its height.`,
                `A rectangular prism has volume $${V}\\text{ cm}^3$. Its length is $${l}\\text{ cm}$ and its width is $${w}\\text{ cm}$. Find its height.`,
                `A rectangular prism has a volume of $${V}\\text{ cm}^3$, a length of $${l}\\text{ cm}$ and a width of $${w}\\text{ cm}$. What is its height?`,
                `The volume of a rectangular prism is $${V}\\text{ cm}^3$. Its length is $${l}\\text{ cm}$ and its width is $${w}\\text{ cm}$. Work out the height.`,
            ]);
            return { clue: invClue,
                answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                worked: `$h = ${V} \\div (${l} \\times ${w}) = ${V} \\div ${l * w} = ${h}\\text{ cm}$`,
                diagram: solid('prism', { l, w, h }, 'h', { given: `V = ${V} cm³` }) };
        }
        // Medium: triangular prism
        const b = ri(rng, 1, 6) * 2, ht = ri(rng, 2, 9), L = ri(rng, 3, 12);
        const V = (b * ht / 2) * L;
        const triClue = rc(rng, [
            `A triangular prism has a cross-section of base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and length $${L}\\text{ cm}$. Find its volume.`,
            `Find the volume of a triangular prism with a cross-section of base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and length $${L}\\text{ cm}$.`,
            `A triangular prism has base $${b}\\text{ cm}$, height $${ht}\\text{ cm}$ and length $${L}\\text{ cm}$. Calculate its volume.`,
            `Calculate the volume of a triangular prism whose triangular cross-section has base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and whose length is $${L}\\text{ cm}$.`,
            `A triangular prism has a cross-section with base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$. Its length is $${L}\\text{ cm}$. Calculate its volume.`,
            `Find the volume of a triangular prism: the triangular cross-section has base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and the length is $${L}\\text{ cm}$.`,
            `A triangular prism has a triangular end with base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and is $${L}\\text{ cm}$ long. Find its volume.`,
            `The triangular cross-section of a prism has base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$. The prism is $${L}\\text{ cm}$ long. What is its volume?`,
            `Work out the volume of a prism whose triangular face has base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, with length $${L}\\text{ cm}$.`,
        ]);
        return { clue: triClue,
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{2} \\times ${b} \\times ${ht} \\times ${L} = ${V}\\text{ cm}^3$`,
            diagram: solid('tri-prism', { b, ht, L }, 'V') };
    }

    if (op === 'cylinder') {
        if (diff === 'Easy' && rng() < 0.3) return _volumeEasyMore(rng, 'cyl-base', solid);
        const r = ri(rng, 2, 9), h = ri(rng, 2, 12), V = r * r * h;
        if (diff === 'Hard' && rng() < 0.5) {
            // inverse: find the height given the volume in terms of π
            const cylInvClue = rc(rng, [
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$ and radius $${r}\\text{ cm}$. Find its height.`,
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$ and radius $${r}\\text{ cm}$. Calculate its height.`,
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$ and a radius of $${r}\\text{ cm}$. Find the height.`,
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$. Its radius is $${r}\\text{ cm}$. How tall is the cylinder?`,
            ]);
            return { clue: cylInvClue,
                answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                worked: `$h = \\dfrac{${V}\\pi}{\\pi \\times ${r}^2} = \\dfrac{${V}}{${r * r}} = ${h}\\text{ cm}$`,
                diagram: solid('cylinder', { r, h }, 'h', { given: `V = ${V}π cm³` }) };
        }
        if (diff === 'Hard') {
            // Multi-step: the diameter is halved, the height is in metres, and the answer is in litres.
            // No diagram: a printed formula would give the method away (Medium gives the diameter too).
            const d = 2 * r, hM = rc(rng, [0.5, 0.8, 1.2, 1.5, 2.5]), hCm = Math.round(hM * 100);
            const Vcm = Math.round(3.14 * r * r * hCm * 100) / 100;
            const litres = Math.round(Vcm / 10) / 100;
            const cylLitresClue = rc(rng, [
                `A cylindrical tank has a diameter of $${d}$ cm and a height of $${hM}$ m. Find its capacity in litres, using $\\pi \\approx 3.14$. Give your answer correct to 2 decimal places.`,
                `A cylindrical drum is $${d}$ cm across and $${hM}$ m tall. Calculate its capacity in litres, using $\\pi \\approx 3.14$, correct to 2 decimal places.`,
                `A cylinder has diameter $${d}$ cm and height $${hM}$ m. Use $\\pi \\approx 3.14$ to find its volume in litres, correct to 2 decimal places.`,
            ]);
            return { clue: cylLitresClue,
                answer: String(litres), answerDisplay: `$${litres}\\text{ L}$`,
                worked: `$r = ${d} \\div 2 = ${r}$ cm and $h = ${hM} \\times 100 = ${hCm}$ cm, so $V \\approx 3.14 \\times ${r * r} \\times ${hCm} = ${Vcm}\\text{ cm}^3 = ${litres}\\text{ L}$` };
        }
        if (diff === 'Medium' && rng() < 0.4) {
            // numeric answer using π ≈ 3.14, rounded to 1 dp
            const Vnum = Math.round(V * 3.14 * 10) / 10;
            const cylNumClue = rc(rng, [
                `Find the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `Calculate the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding to 1 decimal place.`,
                `A cylinder has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its volume, using $\\pi \\approx 3.14$ and rounding to 1 decimal place.`,
            ]);
            return { clue: cylNumClue,
                answer: String(Vnum), answerDisplay: `$${Vnum}\\text{ cm}^3$`,
                worked: `$V = \\pi r^2 h \\approx 3.14 \\times ${r * r} \\times ${h} = ${Vnum}\\text{ cm}^3$`,
                diagram: solid('cylinder', { r, h }, 'V') };
        }
        const cylClue = rc(rng, [
            `Find the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Calculate the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Determine the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `A cylinder has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its volume, leaving your answer in terms of $\\pi$.`,
            `A cylindrical tin has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Calculate its volume in terms of $\\pi$.`,
            `What is the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            `A cylinder has a radius of $${r}\\text{ cm}$ and a height of $${h}\\text{ cm}$. Determine its volume in terms of $\\pi$.`,
            `Find the volume of a cylinder of radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Give your answer in terms of $\\pi$.`,
            `Work out the volume of a cylinder with a radius of $${r}\\text{ cm}$ and a height of $${h}\\text{ cm}$, leaving your answer in terms of $\\pi$.`,
            `A cylindrical can has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Express its volume in terms of $\\pi$.`,
            `Calculate, in terms of $\\pi$, the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$.`,
            `A cylinder of radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$ has what volume? Leave your answer in terms of $\\pi$.`,
        ]);
        return { clue: cylClue,
            answer: `${V}π`, answerDisplay: `$${V}\\pi\\text{ cm}^3$`,
            worked: `$V = \\pi r^2 h = \\pi \\times ${r * r} \\times ${h} = ${V}\\pi\\text{ cm}^3$`,
            diagram: solid('cylinder', { r, h }, 'V') };
    }

    if (op === 'capacity') {
        // 1 cm³ = 1 mL, 1000 mL = 1 L, 1000 cm³ = 1 L
        if (diff === 'Easy') {
            // direct cm³ → mL (1:1) or mL ↔ L, or mL → L, or a box's capacity in mL
            const kc = rng();
            if (kc < 0.2) return _volumeEasyMore(rng, 'ml-to-l', solid);
            if (kc < 0.4) return _volumeEasyMore(rng, 'box-ml', solid);
            if (rng() < 0.5) {
                const v = ri(rng, 50, 900);
                const mlClue = rc(rng, [
                    `A container holds $${v}\\text{ cm}^3$ of water. What is this in millilitres (mL)?`,
                    `A jug holds $${v}\\text{ cm}^3$ of water. What is this in millilitres (mL)?`,
                    `A bottle contains $${v}\\text{ cm}^3$ of juice. What is this in millilitres (mL)?`,
                    `A beaker has $${v}\\text{ cm}^3$ of water in it. What is this in millilitres (mL)?`,
                ]);
                return { clue: mlClue,
                    answer: String(v), answerDisplay: `$${v}\\text{ mL}$`,
                    worked: `$1\\text{ cm}^3 = 1\\text{ mL}$, so $${v}\\text{ cm}^3 = ${v}\\text{ mL}$` };
            }
            const L = ri(rng, 1, 9);
            const lClue = rc(rng, [
                `Convert $${L}\\text{ L}$ to millilitres (mL).`,
                `Convert $${L}\\text{ L}$ into millilitres (mL).`,
                `Write $${L}\\text{ L}$ in millilitres (mL).`,
                `Change $${L}\\text{ L}$ to millilitres (mL).`,
            ]);
            return { clue: lClue,
                answer: String(L * 1000), answerDisplay: `$${L * 1000}\\text{ mL}$`,
                worked: `$${L} \\times 1000 = ${L * 1000}\\text{ mL}$` };
        }
        if (diff === 'Medium') {
            // cm³ → L (÷1000), exact multiples
            const k = ri(rng, 1, 12), v = k * 1000;
            const tankClue = rc(rng, [
                `A tank has a volume of $${v}\\text{ cm}^3$. What is its capacity in litres (L)?`,
                `A water tank has a volume of $${v}\\text{ cm}^3$. What is its capacity in litres (L)?`,
                `A storage tank has a volume of $${v}\\text{ cm}^3$. Express its capacity in litres (L).`,
                `A rainwater tank has a volume of $${v}\\text{ cm}^3$. Calculate its capacity in litres (L).`,
                `A drum has a volume of $${v}\\text{ cm}^3$. Convert this volume into litres (L).`,
                `A tank holds $${v}\\text{ cm}^3$ of water. What is this capacity in litres (L)?`,
                `A tank has a capacity measured as $${v}\\text{ cm}^3$. How many litres does it hold?`,
                `A water tank contains $${v}\\text{ cm}^3$. How many litres is this?`,
                `Convert the volume of a tank, $${v}\\text{ cm}^3$, into litres (L).`,
                `A tank's volume is $${v}\\text{ cm}^3$. Express this volume in litres.`,
                `A tank holds $${v}\\text{ cm}^3$ of liquid. How many litres does it hold?`,
                `The volume of a storage drum is $${v}\\text{ cm}^3$. What is its capacity in litres (L)?`,
            ]);
            return { clue: tankClue,
                answer: String(k), answerDisplay: `$${k}\\text{ L}$`,
                worked: `$${v} \\div 1000 = ${k}\\text{ L}$` };
        }
        // Hard: rectangular prism volume → capacity in litres
        const l = ri(rng, 10, 30), w = ri(rng, 10, 30), h = ri(rng, 10, 30);
        // scale so the volume is a whole number of litres
        const Vraw = l * w * h;
        const V = Math.round(Vraw / 1000) * 1000 || 1000;
        const Ldisp = V / 1000;
        const fishClue = rc(rng, [
            `A fish tank measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately how many litres of water does it hold? Round your answer to the nearest litre.`,
            `A fish tank has internal dimensions $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately how many litres of water can it hold? Round your answer to the nearest litre.`,
            `A glass fish tank measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately what is its capacity in litres? Round your answer to the nearest litre.`,
            `A fish tank is $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ high. Approximately how many litres of water does it hold? Round your answer to the nearest litre.`,
            `An aquarium measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately how many litres of water does it hold? Round your answer to the nearest litre.`,
            `A rectangular aquarium is $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ high. To the nearest litre, how much water can it hold?`,
            `A fish tank has the dimensions $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Roughly how many litres of water fill it? Round your answer to the nearest litre.`,
            `Estimate the capacity in litres of a fish tank measuring $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Round your answer to the nearest litre.`,
            `A tank for fish is $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ deep. Approximately how many litres of water does it hold? Round your answer to the nearest litre.`,
            `What is the approximate capacity, in litres, of a fish tank with dimensions $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$? Round your answer to the nearest litre.`,
            `A glass tank for fish is $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. About how many litres of water can it hold? Round your answer to the nearest litre.`,
            `Roughly how many litres of water does a fish tank measuring $${l}\\text{ cm}$ by $${w}\\text{ cm}$ by $${h}\\text{ cm}$ hold? Round your answer to the nearest litre.`,
        ]);
        return { clue: fishClue,
            answer: String(Ldisp), answerDisplay: `$${Ldisp}\\text{ L}$`,
            worked: `$V = ${l} \\times ${w} \\times ${h} = ${Vraw}\\text{ cm}^3 \\approx ${V}\\text{ cm}^3 = ${Ldisp}\\text{ L}$`,
            diagram: solid('prism', { l, w, h }, 'V') };
    }

    // pyramid: Easy square base; Medium rectangular base; Hard find the height from the volume.
    if (op === 'pyramid') {
        if (diff === 'Hard') {
            const s0 = ri(rng, 3, 9); let h = ri(rng, 3, 12); while ((s0 * s0 * h) % 3 !== 0) h += 1;
            const V = s0 * s0 * h / 3;
            const pyrInvClue = rc(rng, [
                `A square pyramid has base side $${s0}\\text{ cm}$ and volume $${V}\\text{ cm}^3$. Find its perpendicular height.`,
                `A square pyramid has base side $${s0}\\text{ cm}$ and volume $${V}\\text{ cm}^3$. Calculate its perpendicular height.`,
                `The volume of a square pyramid is $${V}\\text{ cm}^3$ and its base side is $${s0}\\text{ cm}$. Find its perpendicular height.`,
                `Determine the perpendicular height of a square pyramid with base side $${s0}\\text{ cm}$ and volume $${V}\\text{ cm}^3$.`,
                `A square-based pyramid has volume $${V}\\text{ cm}^3$ and base side $${s0}\\text{ cm}$. What is its perpendicular height?`,
                `The base of a square pyramid has side $${s0}\\text{ cm}$ and its volume is $${V}\\text{ cm}^3$. Work out its perpendicular height.`,
            ]);
            return { clue: pyrInvClue,
                answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                worked: `$${V} = \\tfrac{1}{3} \\times ${s0 * s0} \\times h \\Rightarrow h = \\dfrac{3 \\times ${V}}{${s0 * s0}} = ${h}\\text{ cm}$`,
                diagram: solid('pyramid', { s: s0, h }, 'h', { given: `V = ${V} cm³` }) };
        }
        if (diff === 'Medium') {
            let l = ri(rng, 3, 10), w = ri(rng, 2, 9); if (w === l) w += 1;
            let h = ri(rng, 3, 12); while ((l * w * h) % 3 !== 0) h += 1;
            const V = l * w * h / 3;
            return { clue: rc(rng, [
                    `A pyramid has a rectangular base $${l}\\text{ cm}$ by $${w}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find its volume.`,
                    `Find the volume of a rectangular-based pyramid with base $${l}\\text{ cm} \\times ${w}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$.`,
                    `Calculate the volume of a pyramid with a rectangular base of $${l}\\text{ cm} \\times ${w}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$.`,
                    `A rectangular-based pyramid has base $${l}\\text{ cm} \\times ${w}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its volume.`,
                    `A pyramid has a rectangular base measuring $${l}\\text{ cm}$ by $${w}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. What is its volume?`,
                    `Calculate the volume of a rectangular-based pyramid whose base is $${l}\\text{ cm}$ by $${w}\\text{ cm}$, with perpendicular height $${h}\\text{ cm}$.`,
                ]),
                answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
                worked: `$V = \\tfrac{1}{3} \\times ${l} \\times ${w} \\times ${h} = ${V}\\text{ cm}^3$`,
                diagram: solid('pyramid', { l, w, h }, 'V') };
        }
        const base = ri(rng, 2, 9), h0 = ri(rng, 3, 12), baseArea = base * base;
        const h = (baseArea * h0) % 3 === 0 ? h0 : h0 + (3 - (baseArea * h0) % 3);
        const V = baseArea * h / 3;
        const pyrClue = rc(rng, [
            `A square pyramid has base side $${base}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its volume.`,
            `Find the volume of a square pyramid with base side $${base}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$.`,
            `Calculate the volume of a square-based pyramid with a base side of $${base}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$.`,
            `A square pyramid has a base side of $${base}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Determine its volume.`,
            `What is the volume of a square pyramid with base side $${base}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$?`,
            `A square pyramid has a base side of $${base}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find the volume of the pyramid.`,
            `Find the volume of a pyramid whose square base has side $${base}\\text{ cm}$ and whose perpendicular height is $${h}\\text{ cm}$.`,
        ]);
        return { clue: pyrClue,
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{3} \\times ${baseArea} \\times ${h} = ${V}\\text{ cm}^3$`,
            diagram: solid('pyramid', { s: base, h }, 'V') };
    }

    // sphere: V = 4/3 π r³ (r a multiple of 3 → integer coefficient of π).
    // Easy: radius; Medium: diameter, or numeric with π ≈ 3.14; Hard: hemisphere, or find the radius from the volume.
    // r a multiple of 3 (so the π coefficient is whole); twelve radii give twelve distinct questions.
    // Easy keeps the radius small (≤ 18) and varies the unit so a page has 12
    // different spheres; Medium and Hard go up to 30 (ten radii, units and wordings).
    const r = rc(rng, diff === 'Easy' ? [3, 6, 9, 12, 15, 18] : [3, 6, 9, 12, 15, 18, 21, 24, 27, 30]), coeff = 4 * r * r * r / 3;
    if (diff === 'Hard') {
        // Hemisphere (ten radii x three units x five wordings = 150) or the radius from the volume
        // (ten radii x three units x five wordings = 150). Units in the clue are written in full.
        const hu = rc(rng, ['cm', 'mm', 'm']);
        if (rng() < 0.5) {
            const hc = 2 * r * r * r / 3;
            const hemiClue = rc(rng, [
                `Find the volume of a hemisphere with radius $${r}\\text{ ${hu}}$. Leave your answer in terms of $\\pi$.`,
                `Calculate the volume of a hemisphere with radius $${r}\\text{ ${hu}}$. Leave your answer in terms of $\\pi$.`,
                `A hemisphere has radius $${r}\\text{ ${hu}}$. Find its volume, leaving your answer in terms of $\\pi$.`,
                `Determine the volume of a hemisphere of radius $${r}\\text{ ${hu}}$, in terms of $\\pi$.`,
                `A hemisphere has a radius of $${r}\\text{ ${hu}}$. Calculate its volume, leaving your answer in terms of $\\pi$.`,
            ]);
            return { clue: hemiClue,
                answer: `${hc}π`, answerDisplay: `$${hc}\\pi\\text{ ${hu}}^3$`,
                worked: `$V = \\tfrac{1}{2} \\times \\tfrac{4}{3}\\pi r^3 = \\tfrac{2}{3}\\pi \\times ${r * r * r} = ${hc}\\pi\\text{ ${hu}}^3$` };
        }
        const sphRClue = rc(rng, [
            `A sphere has volume $${coeff}\\pi\\text{ ${hu}}^3$. Find its radius.`,
            `A sphere has volume $${coeff}\\pi\\text{ ${hu}}^3$. Calculate its radius.`,
            `The volume of a sphere is $${coeff}\\pi\\text{ ${hu}}^3$. Find the radius.`,
            `A sphere has a volume of $${coeff}\\pi\\text{ ${hu}}^3$. Determine its radius.`,
            `The volume of a sphere is $${coeff}\\pi\\text{ ${hu}}^3$. Work out the radius.`,
        ]);
        return { clue: sphRClue,
            answer: String(r), answerDisplay: `$${r}\\text{ ${hu}}$`,
            worked: `$${coeff}\\pi = \\tfrac{4}{3}\\pi r^3 \\Rightarrow r^3 = \\dfrac{3 \\times ${coeff}}{4} = ${r * r * r} \\Rightarrow r = ${r}\\text{ ${hu}}$`,
            ...(hu === 'cm' ? { diagram: solid('sphere', { r }, 'r', { given: `V = ${coeff}π cm³` }) } : {}) };
    }
    if (diff === 'Medium') {
        // Diameter (ten radii x three units x five wordings = 150) or the π ≈ 3.14 numeric form,
        // which rounds, so its radius runs over 2..24 (23 radii x five wordings = 115).
        if (rng() < 0.5) {
            const du = rc(rng, ['cm', 'mm', 'm']);
            const sphDClue = rc(rng, [
                `A sphere has a diameter of $${2 * r}\\text{ ${du}}$. Find its volume, leaving your answer in terms of $\\pi$.`,
                `Find the volume of a sphere with a diameter of $${2 * r}\\text{ ${du}}$. Leave your answer in terms of $\\pi$.`,
                `A sphere has diameter $${2 * r}\\text{ ${du}}$. Calculate its volume in terms of $\\pi$.`,
                `Determine the volume, in terms of $\\pi$, of a sphere with diameter $${2 * r}\\text{ ${du}}$.`,
                `A ball is a sphere with diameter $${2 * r}\\text{ ${du}}$. Find its volume in terms of $\\pi$.`,
            ]);
            return { clue: sphDClue,
                answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ ${du}}^3$`,
                worked: `$r = ${2 * r} \\div 2 = ${r}$; $V = \\tfrac{4}{3}\\pi (${r})^3 = ${coeff}\\pi\\text{ ${du}}^3$` };
        }
        const rn = ri(rng, 2, 24);
        const num = Math.round(3.14 * (4 * rn * rn * rn / 3) * 10) / 10;
        const sphNClue = rc(rng, [
            `Find the volume of a sphere with radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
            `Calculate the volume of a sphere with radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding to 1 decimal place.`,
            `A sphere has radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$ and give its volume to 1 decimal place.`,
            `Work out the volume of a sphere of radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
            `Find, to 1 decimal place, the volume of a sphere with radius $${rn}\\text{ cm}$. Take $\\pi \\approx 3.14$.`,
        ]);
        return { clue: sphNClue,
            answer: String(num), answerDisplay: `$${num}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{4}{3}\\pi r^3 \\approx \\tfrac{4}{3} \\times 3.14 \\times ${rn * rn * rn} = ${num}\\text{ cm}^3$`,
            diagram: solid('sphere', { r: rn }, 'V') };
    }
    const u = rc(rng, ['mm', 'cm', 'm']);
    const sphClue = rc(rng, [
        `Find the volume of a sphere with radius $${r}\\text{ ${u}}$. Leave your answer in terms of $\\pi$.`,
        `Calculate the volume of a sphere with radius $${r}\\text{ ${u}}$. Leave your answer in terms of $\\pi$.`,
        `Determine the volume of a sphere of radius $${r}\\text{ ${u}}$. Leave your answer in terms of $\\pi$.`,
        `What is the volume of a sphere with radius $${r}\\text{ ${u}}$? Leave your answer in terms of $\\pi$.`,
        `A sphere has a radius of $${r}\\text{ ${u}}$. Find its volume, leaving your answer in terms of $\\pi$.`,
        `A spherical ball has radius $${r}\\text{ ${u}}$. Calculate its volume in terms of $\\pi$.`,
        `What is the volume of a sphere of radius $${r}\\text{ ${u}}$? Leave your answer in terms of $\\pi$.`,
        `A sphere has a radius of $${r}\\text{ ${u}}$. Calculate its volume, leaving your answer in terms of $\\pi$.`,
    ]);
    return { clue: sphClue,
        answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ ${u}}^3$`,
        worked: `$V = \\tfrac{4}{3}\\pi r^3 = \\tfrac{4}{3}\\pi \\times ${r * r * r} = ${coeff}\\pi\\text{ ${u}}^3$`,
        diagram: solid('sphere', { r }, 'V', { unit: u }) };
}
