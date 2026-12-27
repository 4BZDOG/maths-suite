// generators/exam/squareCubePictures.js — a few index law questions that a square or a cube shows (Algebraic Indices).
// A drawing can only show x² and x³ honestly, so nothing here goes above a power of 3:
//   alg-multiply, Easy       — x × x from a square, x × x × x from a cube, x² × x from a face and an edge
//   alg-divide, Easy         — x³ ÷ x² and x³ ÷ x read from a cube
//   alg-coefficients, Medium — (3x)² as a square cut into 9, (2x)³ as a cube built from 8
// They are kept occasional: most questions of these skills stay as plain algebra.

import { rc } from '../genUtils.js';
import { given } from '../shared/algebraShapes.js';
import { straight } from '../shared/compoundShapes.js';

/** How often a picture is offered when the sheet asks for an exam-style variant of the skill. */
export const PICTURE_SHARE = 0.5;
const LETTERS = ['x', 'a', 'y', 'k'];
const range = (n) => Array.from({ length: n }, (_, i) => i);

const square = (side, cuts = 1) => given(straight('R', { W: 3, H: 3 }, '', [0, 1], { 0: side, 1: side }, {
    ...(cuts > 1 && { splits: range(cuts - 1).flatMap(i => [[[i + 1, 0], [i + 1, 3]], [[0, i + 1], [3, i + 1]]]) }),
}));
const cube = (edge, volume) => ({ type: 'solid', kind: 'prism', essential: true, hint: false, dims: { l: 3, w: 3, h: 3 }, names: { l: edge, w: '', h: '' }, ...(volume && { given: `V = ${volume}` }) });
const power = (v, n, c = 1) => ({ answer: `${c === 1 ? '' : c}${n === 1 ? v : `${v}^${n}`}`, answerDisplay: `$${c === 1 ? '' : c}${n === 1 ? v : `${v}^{${n}}`}$` });

const MULTIPLY = [
    (rng, v) => ({ clue: rc(rng, ['Write the area of this square as a power.', `What is the area of this square? Write it as a power of $${v}$.`]), ...power(v, 2), worked: `Area $= ${v} \\times ${v} = ${v}^{2}$, read as "${v} squared"`, diagram: square(v) }),
    (rng, v) => ({ clue: rc(rng, ['Write the volume of this cube as a power.', `What is the volume of this cube? Write it as a power of $${v}$.`]), ...power(v, 3), worked: `Volume $= ${v} \\times ${v} \\times ${v} = ${v}^{3}$, read as "${v} cubed"`, diagram: cube(v) }),
    (rng, v) => ({ clue: `Multiply the area of one face of this cube by the length of an edge: $${v}^{2} \\times ${v}$.`, ...power(v, 3), worked: `$${v}^{2} \\times ${v} = ${v} \\times ${v} \\times ${v} = ${v}^{3}$`, diagram: cube(v) }),
];
const DIVIDE = [
    (rng, v) => ({ clue: `The volume of this cube is given, and each face has an area of $${v}^{2}$. Find the length of an edge.`, ...power(v, 1), worked: `$${v}^{3} \\div ${v}^{2} = ${v}^{3-2} = ${v}$`, diagram: cube('?', `${v}³`) }),
    (rng, v) => ({ clue: `The volume of this cube is given. Find the area of one face: $${v}^{3} \\div ${v}$.`, ...power(v, 2), worked: `$${v}^{3} \\div ${v} = ${v}^{3-1} = ${v}^{2}$`, diagram: cube(v, `${v}³`) }),
];
const COEFFICIENTS = [
    (rng, v) => {
        const k = rc(rng, [2, 3, 4]);
        return { clue: `Each small square has sides of length $${v}$. Write the area of the large square, $(${k}${v})^{2}$, without brackets.`, ...power(v, 2, k * k), worked: `There are $${k * k}$ small squares, each with area $${v}^{2}$, so $(${k}${v})^{2} = ${k * k}${v}^{2}$`, diagram: square(`${k}${v}`, k) };
    },
    (rng, v) => ({ clue: `This large cube is built from small cubes with edges of length $${v}$. Write its volume, $(2${v})^{3}$, without brackets.`, ...power(v, 3, 8), worked: `There are $8$ small cubes, each with volume $${v}^{3}$, so $(2${v})^{3} = 8${v}^{3}$`, diagram: { type: 'cubes', essential: true, arrows: false, heights: [[2, 2], [2, 2]] } }),
];

const variant = (level, kinds) => ({
    fn(rng, diff) {
        if (diff !== level || rng() >= PICTURE_SHARE) return null;
        return { ...rc(rng, kinds)(rng, rc(rng, LETTERS)), exact: true };
    },
    exclusive: false,
});

export const EXAM_OPS = {
    'Algebraic Indices': {
        'alg-multiply': variant('Easy', MULTIPLY),
        'alg-divide': variant('Easy', DIVIDE),
        'alg-coefficients': variant('Medium', COEFFICIENTS),
    },
};
