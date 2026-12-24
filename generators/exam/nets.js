// generators/exam/nets.js — 'nets' (Area): nets of solids, Stage 5 Core (MA5-ARE-C-01).
// Every question reads its net from the diagram, so the diagram is essential and the clue seldom
// repeats a measurement that is drawn on it.
//   Easy   — recognise a net: name its solid, pick the net of a cube, find opposite faces, the
//            area of a cube's net
//   Medium — surface area from a labelled net, and lengths that must match when it folds
//   Hard   — a missing measurement found first (Pythagoras, a circumference, a given area), an
//            open box cut from a sheet, or the card left over

import { ri, rc, mcq, fixedHU } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';

const PI = Math.PI;
const attempt = firstOf(40);
const cm = (v) => `${v} cm`;
const net = (kind, dims, show = {}, extra = {}) => ({ type: 'net', essential: true, kind, dims, show, unit: 'cm', ...extra });
const area = (v) => ({ answer: String(v), answerDisplay: `$${grp(v)}$ cm²` });

// ── Cube nets ────────────────────────────────────────────────────────────────
// The eleven nets of a cube, as [column, row] squares.
const ROW4 = [[0, 1], [1, 1], [2, 1], [3, 1]];
export const CUBE_NETS = [
    ...[[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2]].map(([i, j]) => [...ROW4, [i, 0], [j, 2]]),
    ...[1, 2, 3].map(j => [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [j, 2]]),
    [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
    [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]],
];
// Six joined squares that overlap when folded.
export const NOT_NETS = [
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
    [...ROW4, [0, 0], [1, 0]], [...ROW4, [0, 0], [2, 0]], [...ROW4, [0, 0], [3, 0]], [...ROW4, [1, 0], [2, 0]],
    [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 0]],
    [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [1, 2]],
];


/** Rolls a cube over the squares: the face each square lands on, or null when two land on the same one. */
export function foldCube(cells) {
    const at = new Map(cells.map((c, i) => [c.join(), i]));
    // the cube's faces as it sits: [bottom, north, east, south, west, top]
    const roll = {
        '1,0':  ([b, n, e, s, w, t]) => [e, n, t, s, b, w],
        '-1,0': ([b, n, e, s, w, t]) => [w, n, b, s, t, e],
        '0,1':  ([b, n, e, s, w, t]) => [s, b, e, t, w, n],
        '0,-1': ([b, n, e, s, w, t]) => [n, t, e, b, w, s],
    };
    const face = new Array(cells.length).fill(null), queue = [[0, [0, 1, 2, 3, 4, 5]]];
    face[0] = 0;
    while (queue.length) {
        const [i, cube] = queue.pop();
        for (const [step, turn] of Object.entries(roll)) {
            const [dx, dy] = step.split(',').map(Number), j = at.get([cells[i][0] + dx, cells[i][1] + dy].join());
            if (j === undefined || face[j] !== null) continue;
            const next = turn(cube);
            face[j] = next[0];
            queue.push([j, next]);
        }
    }
    return new Set(face).size === 6 && !face.includes(null) ? face : null;
}
const OPPOSITE = [5, 3, 4, 1, 2, 0];

// A random turn and flip, no taller than it is wide.
function turned(rng, cells) {
    const flipX = rng() < 0.5, flipY = rng() < 0.5, size = (k) => Math.max(...cells.map(c => c[k]));
    const [X, Y] = [size(0), size(1)];
    return cells.map(([x, y]) => [flipX ? X - x : x, flipY ? Y - y : y])
        .map(([x, y]) => (Y > X ? [y, x] : [x, y]))
        .sort((p, q) => p[1] - q[1] || p[0] - q[0]);
}

function easyChoice(rng) {
    const right = ri(rng, 0, 3), wrong = [...NOT_NETS];
    const nets = [0, 1, 2, 3].map(i => turned(rng, i === right ? rc(rng, CUBE_NETS) : wrong.splice(ri(rng, 0, wrong.length - 1), 1)[0]));
    const L = 'ABCD'[right];
    return {
        clue: rc(rng, [
            'Which one of the shapes A, B, C and D is the net of a cube?',
            'Only one of these shapes folds to make a cube. Which one is it?',
            'Each shape is made from six squares. Which shape can be folded into a cube with no faces overlapping?',
        ]),
        answer: L, answerDisplay: L,
        worked: `Fold each shape in turn: only ${L} covers all six faces, because in the others two squares land on the same face.`,
        diagram: net('choice', { nets }),
    };
}

function easyOpposite(rng) {
    const cells = turned(rng, rc(rng, CUBE_NETS)), face = foldCube(cells), letters = [...'ABCDEF'];
    const i = ri(rng, 0, 5), j = face.indexOf(OPPOSITE[face[i]]);
    return {
        clue: rc(rng, [
            `The net folds to make a cube. Which face is opposite face ${letters[i]}?`,
            `When this net is folded into a cube, which letter is on the face opposite ${letters[i]}?`,
            `This net is folded into a cube and placed with face ${letters[i]} on the table. Which letter is on the top?`,
        ]),
        answer: letters[j], answerDisplay: letters[j],
        worked: `Fold the net up around face ${letters[i]}: the four faces that touch it become its sides, and face ${letters[j]} closes the cube opposite it.`,
        diagram: net('cube', { cells }, {}, { letters }),
    };
}

function easyCubeArea(rng) {
    const s = ri(rng, 2, 12), total = 6 * s * s;
    return {
        clue: rc(rng, [
            'The net folds to make a cube. Find the surface area of the cube.',
            'Find the total area of this net of a cube.',
            'Find the area of one square of the net, then the surface area of the cube it makes.',
            'A gift box in the shape of a cube is made from this net. How much card is used?',
        ]),
        ...area(total),
        worked: `Each square is $${s} \\times ${s} = ${s * s}$ cm², and there are $6$ of them: $6 \\times ${s * s} = ${grp(total)}$ cm².`,
        diagram: net('cube', { cells: turned(rng, rc(rng, CUBE_NETS)), s }, { s: cm(s) }),
    };
}

// ── Naming the solid ─────────────────────────────────────────────────────────
const SOLIDS = {
    'rectangular prism':     { parts: 'six rectangles in matching pairs', make: (rng) => { const [w, h, l] = [ri(rng, 2, 4), ri(rng, 3, 6), ri(rng, 6, 9)]; return ['prism', { l, w, h, lids: rc(rng, [[0, 0], [2, 0], [2, 2]]) }]; }, count: [6, 12, 8] },
    'triangular prism':      { parts: 'two triangles and three rectangles', make: (rng) => { const s = ri(rng, 4, 7); return ['tri-prism', { a: s, b: s, c: ri(rng, 4, s + 2), L: ri(rng, 8, 12) }]; }, count: [5, 9, 6] },
    'cylinder':              { parts: 'two circles and a rectangle', make: (rng) => ['cylinder', { r: ri(rng, 2, 4), h: ri(rng, 5, 12) }] },
    'square pyramid':        { parts: 'a square and four triangles', make: (rng) => { const s = ri(rng, 4, 7); return ['pyramid', { s, sl: ri(rng, s, s + 4) }]; }, count: [5, 8, 5] },
    'cone':                  { parts: 'a circle and part of a larger circle', make: (rng) => { const r = ri(rng, 3, 5); return ['cone', { r, sl: ri(rng, 2 * r + 1, 3 * r) }]; } },
    'triangular pyramid':    { parts: 'four triangles', make: () => ['tetrahedron', { s: 6 }], count: [4, 6, 4] },
};

function easyName(rng) {
    const names = Object.keys(SOLIDS), name = rc(rng, names), S = SOLIDS[name];
    const [kind, dims] = S.make(rng), diagram = net(kind, dims);
    const worked = `The net has ${S.parts}, so it folds to make a ${name}.`;
    if (rng() < 0.4) {
        const others = names.filter(n => n !== name), wrong = [0, 1, 2].map(() => others.splice(ri(rng, 0, others.length - 1), 1)[0]);
        const q = mcq(rng, rc(rng, ['Which solid is made by folding this net?', 'Choose the solid that has this net.']), [name, ...wrong]);
        return { ...q, worked, diagram };
    }
    return {
        clue: rc(rng, [
            'Name the solid that this net folds to make.',
            'The net is cut out and folded along the dashed lines. What solid does it make?',
            'What is the name of the solid with this net?',
        ]),
        answer: name, answerDisplay: name, worked, diagram,
    };
}

function easyCount(rng) {
    const name = rc(rng, Object.keys(SOLIDS).filter(n => SOLIDS[n].count)), S = SOLIDS[name], [kind, dims] = S.make(rng);
    const i = ri(rng, 0, 2), what = ['faces', 'edges', 'vertices'][i], v = S.count[i];
    return {
        clue: rc(rng, [
            `The net is folded to make a solid. How many ${what} does the solid have?`,
            `How many ${what} does the solid with this net have?`,
            `Picture this net folded into a solid. Count its ${what}.`,
        ]),
        answer: String(v), answerDisplay: `$${v}$`,
        worked: `The net folds to make a ${name}, which has $${S.count[0]}$ faces, $${S.count[1]}$ edges and $${S.count[2]}$ vertices.`,
        diagram: net(kind, dims),
    };
}

// ── Surface area from the net ────────────────────────────────────────────────
// Right-angled and isosceles triangles with whole-number sides: [left side, right side, base, height].
const RIGHT = [[3, 5, 4], [4, 5, 3], [6, 10, 8], [8, 10, 6], [5, 13, 12], [12, 13, 5], [9, 15, 12], [12, 15, 9], [8, 17, 15]];
const ISO = [[5, 5, 6, 4], [5, 5, 8, 3], [10, 10, 12, 8], [13, 13, 10, 12], [10, 10, 16, 6], [15, 15, 18, 12]];
const boxDims = (rng) => { const w = ri(rng, 2, 7), h = ri(rng, 2, 9), l = ri(rng, Math.max(4, w), 12); return { l, w, h, lids: rc(rng, [[0, 0], [2, 0], [2, 2]]) }; };
const boxArea = ({ l, w, h }) => 2 * (l * w + l * h + w * h);
const boxWorked = ({ l, w, h }) => `$2 \\times (${l} \\times ${w} + ${l} \\times ${h} + ${w} \\times ${h}) = 2 \\times ${l * w + l * h + w * h} = ${grp(boxArea({ l, w, h }))}$ cm²`;

function medBox(rng) {
    const d = boxDims(rng);
    if (new Set([d.l, d.w, d.h]).size < 3) return null;
    return {
        clue: rc(rng, [
            'The net folds to make a rectangular prism. Find the surface area of the prism.',
            'Find the total area of card in this net of a rectangular box.',
            'Calculate the surface area of the rectangular prism that has this net.',
            'A cereal box is unfolded to give this net. What is the surface area of the box?',
        ]),
        ...area(boxArea(d)), worked: `Three pairs of equal faces: ${boxWorked(d)}.`,
        diagram: net('prism', d, { l: cm(d.l), w: cm(d.w), h: cm(d.h) }),
    };
}

const wedge = (rng) => {
    const iso = rng() < 0.4, t = rc(rng, iso ? ISO : RIGHT), [a, b, c] = t, ht = iso ? t[3] : a, L = ri(rng, 6, 20);
    return { a, b, c, L, ht, iso, total: c * ht + (a + b + c) * L };
};
const wedgeWorked = ({ a, b, c, L, ht, total }) =>
    `Triangles: $2 \\times \\frac{1}{2} \\times ${c} \\times ${ht} = ${c * ht}$ cm². Rectangles: $(${a} + ${c} + ${b}) \\times ${L} = ${(a + b + c) * L}$ cm². Total: $${grp(total)}$ cm².`;

function medWedge(rng) {
    const d = wedge(rng), show = { a: cm(d.a), c: cm(d.c), L: cm(d.L), ...(d.iso ? { ht: cm(d.ht) } : { b: cm(d.b) }) };
    return {
        clue: rc(rng, [
            'The net folds to make a triangular prism. Find the surface area of the prism.',
            'Find the total area of this net of a triangular prism.',
            'Calculate the surface area of the triangular prism that has this net.',
            'A tent in the shape of a triangular prism, with a floor, is made from this net. How much fabric is needed?',
        ]),
        ...area(d.total), worked: wedgeWorked(d),
        diagram: net('tri-prism', { a: d.a, b: d.b, c: d.c, L: d.L }, show),
    };
}

function medStrip(rng) {
    const d = boxDims(rng), strip = 2 * (d.l + d.w);
    if (d.l === d.w) return null;
    return {
        clue: rc(rng, [
            'The net folds to make a rectangular prism. Find the length marked $x$.',
            'Four faces of this box lie in one strip. Use the length of the strip to find $x$.',
            'This is the net of a rectangular prism. How long is the side marked $x$?',
        ]),
        answer: String(d.w), answerDisplay: `$x = ${d.w}$ cm`,
        worked: `The strip is two lengths and two widths: $2 \\times ${d.l} + 2x = ${strip}$, so $2x = ${strip - 2 * d.l}$ and $x = ${d.w}$.`,
        diagram: net('prism', d, { l: cm(d.l), h: cm(d.h), w: 'x', strip: cm(strip) }),
    };
}

function medCylinderLength(rng) {
    const r = ri(rng, 2, 9), h = ri(rng, Math.max(4, r), 15), v = fixedHU(2 * PI * r, 1);
    return {
        clue: rc(rng, [
            'The net folds to make a cylinder. Find the length of the rectangle marked "?", correct to 1 decimal place.',
            'The rectangle in this net wraps exactly around the circle. How long is the side marked "?", correct to 1 decimal place?',
        ]),
        answer: v, answerDisplay: `$${v}$ cm`,
        worked: `The rectangle wraps around the circle, so its length is the circumference: $2 \\times \\pi \\times ${r} = ${v}$ cm, to 1 d.p.`,
        diagram: net('cylinder', { r, h }, { r: cm(r), h: cm(h), len: '?' }),
    };
}

function medCylinder(rng) {
    const r = ri(rng, 2, 9), h = ri(rng, Math.max(4, r), 15), v = fixedHU(2 * PI * r * (r + h), 1);
    return {
        clue: rc(rng, [
            'The net folds to make a closed cylinder. Find its surface area, correct to 1 decimal place.',
            'Find the total area of the two circles and the rectangle in this net of a cylinder, correct to 1 decimal place.',
            'A closed can is made from this net. Calculate the area of metal used, correct to 1 decimal place.',
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `Two circles $2 \\times \\pi \\times ${r}^2$ and a rectangle $2 \\times \\pi \\times ${r} \\times ${h}$: total $${2 * r * (r + h)}\\pi = ${v}$ cm², to 1 d.p.`,
        diagram: net('cylinder', { r, h }, { r: cm(r), h: cm(h) }),
    };
}

function medCubeSide(rng) {
    const s = ri(rng, 2, 14), total = 6 * s * s;
    return {
        clue: rc(rng, [
            `This net of a cube has a total area of $${total}$ cm². Find the side length $x$ of each square.`,
            `A cube made from this net has a surface area of $${total}$ cm². How long is each edge, $x$?`,
        ]),
        answer: String(s), answerDisplay: `$x = ${s}$ cm`,
        worked: `Each square has an area of $${total} \\div 6 = ${s * s}$ cm², so $x = \\sqrt{${s * s}} = ${s}$ cm.`,
        diagram: net('cube', { cells: turned(rng, rc(rng, CUBE_NETS)), s }, { s: 'x' }),
    };
}

// ── Hard ─────────────────────────────────────────────────────────────────────
function hardWedge(rng) {
    const [a, b, c] = rc(rng, RIGHT), L = ri(rng, 6, 20), d = { a, b, c, L, ht: a, total: c * a + (a + b + c) * L };
    return {
        clue: rc(rng, [
            'One side of each triangle is not labelled on this net of a triangular prism. Find it, then find the surface area of the prism.',
            'The net folds to make a right-angled triangular prism. Use Pythagoras\' theorem to find the sloping side, then find the surface area.',
            'A doorstop is a right-angled triangular prism with this net. Find its surface area. You will need the third side of the triangle first.',
        ]),
        ...area(d.total),
        worked: `Sloping side: $\\sqrt{${a}^2 + ${c}^2} = ${b}$ cm. ${wedgeWorked(d)}`,
        diagram: net('tri-prism', { a, b, c, L }, { a: cm(a), c: cm(c), L: cm(L) }),
    };
}

function hardCylinder(rng) {
    const r = ri(rng, 2, 9), h = ri(rng, Math.max(4, r), 15), v = fixedHU(2 * PI * r * (r + h), 1);
    return {
        clue: rc(rng, [
            `The rectangle in this net of a cylinder is $${2 * r}\\pi$ cm long. Find the radius of each circle, then the surface area, correct to 1 decimal place.`,
            `The net makes a closed cylinder. The side of the rectangle that wraps around the circles is $${2 * r}\\pi$ cm. Find the surface area, correct to 1 decimal place.`,
        ]),
        answer: v, answerDisplay: `$${v}$ cm²`,
        worked: `$2\\pi r = ${2 * r}\\pi$, so $r = ${r}$ cm. Surface area $= 2 \\times \\pi \\times ${r}^2 + ${2 * r}\\pi \\times ${h} = ${2 * r * (r + h)}\\pi = ${v}$ cm², to 1 d.p.`,
        diagram: net('cylinder', { r, h }, { h: cm(h), len: `${2 * r}π cm` }),
    };
}

function hardBoxHeight(rng) {
    const d = boxDims(rng), total = boxArea(d), lids = 2 * d.l * d.w, round = 2 * (d.l + d.w);
    if (new Set([d.l, d.w, d.h]).size < 3) return null;
    return {
        clue: rc(rng, [
            `This net of a rectangular prism has a total area of $${total}$ cm². Find the length marked $x$.`,
            `A box made from this net has a surface area of $${total}$ cm². Find its height, $x$.`,
            `The surface area of the prism with this net is $${total}$ cm². Write an equation and solve it to find $x$.`,
        ]),
        answer: String(d.h), answerDisplay: `$x = ${d.h}$ cm`,
        worked: `The two lids have an area of $2 \\times ${d.l} \\times ${d.w} = ${lids}$ cm². The strip is $${round}$ cm long, so $${round}x = ${total} - ${lids} = ${total - lids}$ and $x = ${d.h}$.`,
        diagram: net('prism', d, { l: cm(d.l), w: cm(d.w), h: 'x' }),
    };
}

function hardOpenBox(rng) {
    const x = ri(rng, 2, 6), W = ri(rng, 3 * x, 24), L = ri(rng, W + 1, 34), sheet = L * W, total = sheet - 4 * x * x;
    const vol = (L - 2 * x) * (W - 2 * x) * x;
    if (rng() < 0.5) {
        return {
            clue: rc(rng, [
                'A square is cut from each corner of a rectangular sheet and the sides are folded up to make an open box. Find the volume of the box.',
                'An open box is made by cutting a square from each corner of this sheet and folding along the dashed lines. How much does it hold, in cm³?',
            ]),
            answer: String(vol), answerDisplay: `$${grp(vol)}$ cm³`,
            worked: `The base is $${L} - 2 \\times ${x} = ${L - 2 * x}$ cm by $${W} - 2 \\times ${x} = ${W - 2 * x}$ cm and the height is $${x}$ cm: $${L - 2 * x} \\times ${W - 2 * x} \\times ${x} = ${grp(vol)}$ cm³.`,
            diagram: net('open-box', { L, W, x }, { L: cm(L), W: cm(W), x: cm(x) }),
        };
    }
    return {
        clue: rc(rng, [
            'A square is cut from each corner of a rectangular sheet and the sides are folded up to make an open box. Find the area of card in the box.',
            'An open tray is folded from this sheet after a square is cut from each corner. Find the outside surface area of the tray.',
        ]),
        ...area(total),
        worked: `Sheet: $${L} \\times ${W} = ${sheet}$ cm². Four corners: $4 \\times ${x}^2 = ${4 * x * x}$ cm². Card left in the box: $${sheet} - ${4 * x * x} = ${grp(total)}$ cm².`,
        diagram: net('open-box', { L, W, x }, { L: cm(L), W: cm(W), x: cm(x) }),
    };
}

function hardWaste(rng) {
    const d = boxDims(rng), len = 2 * (d.l + d.w), tall = d.h + 2 * d.w, left = len * tall - boxArea(d);
    if (new Set([d.l, d.w, d.h]).size < 3) return null;
    return {
        clue: rc(rng, [
            'This net is cut from the smallest rectangular sheet of card that it fits on. Find the area of card that is left over.',
            'The net of a box is drawn on a rectangular sheet that just fits around it. How much of the sheet is not used?',
        ]),
        ...area(left),
        worked: `The sheet is $${len}$ cm by $${tall}$ cm, an area of $${grp(len * tall)}$ cm². The net uses ${boxWorked(d)}. Left over: $${grp(len * tall)} - ${grp(boxArea(d))} = ${grp(left)}$ cm².`,
        diagram: net('prism', d, { l: cm(d.l), w: cm(d.w), h: cm(d.h) }),
    };
}

const POOL = {
    Easy: [easyChoice, easyOpposite, easyCubeArea, easyName, easyName, easyCount],
    Medium: [medBox, medWedge, medStrip, medCylinderLength, medCylinder, medCubeSide],
    Hard: [hardWedge, hardCylinder, hardBoxHeight, hardOpenBox, hardWaste],
};

export const EXAM_OPS = {
    'Area': { 'nets': { exclusive: true, fn: (rng, diff) => attempt(() => rc(rng, POOL[diff] || POOL.Medium)(rng)) } },
};
