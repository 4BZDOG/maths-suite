// generators/exam/views.js — 'views' (Volume, Stage 4, MA4-VOL-C-01): solids made from cubes, seen
// from the front, the right side and the top.
// A stack is a height map: H[r][c] cubes in row r (front to back), column c (left to right from the
// front). The drawings are essential, so the clue never repeats what they show.
//   Easy   — count the cubes in a stack, count the squares in a view, match a view to a stack
//   Medium — volume from the size of a cube, views from a numbered plan, cubes needed to fill a box
//   Hard   — the most or fewest cubes that fit three views, and lengths found before a volume

import { ri, rc } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';
import { readsClearly } from '../../renderers/diagramCubes.js';

const attempt = firstOf(200);
const max = (list) => Math.max(...list);
const sum = (list) => list.reduce((t, v) => t + v, 0);
const and = (list) => `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
const maths = (list) => and(list.map(v => `$${v}$`));
const total = (H) => sum(H.flat());
const layers = (H) => Array.from({ length: max(H.flat()) }, (_, z) => H.flat().filter(h => h > z).length);

// ── Views ────────────────────────────────────────────────────────────────────
/** Heights of the columns seen from the front (left to right) and from the right side (front to back). */
export const frontHeights = (H) => H[0].map((_, c) => max(H.map(row => row[c])));
export const rightHeights = (H) => H.map(max);
const columns = (heights, tall = max(heights)) => Array.from({ length: tall }, (_, j) => heights.map(h => (h >= tall - j ? 1 : 0)));
/** The top view, with the front edge at the bottom. */
const topRows = (H, cell = (h) => (h ? 1 : 0)) => [...H].reverse().map(row => row.map(cell));
const VIEW = {
    front: (H) => columns(frontHeights(H)),
    right: (H) => columns(rightHeights(H)),
    top: (H) => topRows(H),
};
const squares = (rows) => sum(rows.flat());
const mirror = (rows) => rows.map(r => [...r].reverse());
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const cubes = (heights, extra = {}) => ({ type: 'cubes', essential: true, heights, ...extra });
const plan = (H) => ({ s: 'Top view', rows: topRows(H, h => (h ? String(h) : 0)) });
const count = (v) => ({ answer: String(v), answerDisplay: `$${grp(v)}$` });
const volume = (v) => ({ answer: String(v), answerDisplay: `$${grp(v)}$ cm³` });

// A stack of `lo` to `hi` cubes, more than one layer high. One that is drawn (not given as views)
// must be readable from the drawing alone.
function stack(rng, { lo = 6, hi = 15, drawn = true } = {}) {
    const R = ri(rng, 2, 3), C = ri(rng, 2, 3), H = Array.from({ length: R }, () => Array.from({ length: C }, () => ri(rng, 0, 3)));
    const n = total(H);
    // every row and column holds a cube, so the solid is as wide and as deep as it looks
    if (n < lo || n > hi || max(H.flat()) < 2 || H.some(row => !max(row)) || frontHeights(H).includes(0)) return null;
    return joined(H) && (!drawn || readsClearly(H)) ? H : null;
}
// The bottom layer is one piece: no cube stands on its own.
function joined(H) {
    const cells = H.flatMap((row, r) => row.map((h, c) => (h ? `${r},${c}` : ''))).filter(Boolean), seen = new Set([cells[0]]), todo = [cells[0]];
    while (todo.length) {
        const [r, c] = todo.pop().split(',').map(Number);
        for (const k of [`${r + 1},${c}`, `${r - 1},${c}`, `${r},${c + 1}`, `${r},${c - 1}`]) if (cells.includes(k) && !seen.has(k)) { seen.add(k); todo.push(k); }
    }
    return seen.size === cells.length;
}
const byLayers = (H) => `Count the layers from the bottom: $${layers(H).join(' + ')} = ${total(H)}$ cubes`;

// ── Easy ─────────────────────────────────────────────────────────────────────
function easyCount(rng) {
    const H = stack(rng);
    return H && {
        clue: rc(rng, [
            'How many cubes are in this stack? You can see the top of every column.',
            'Every cube rests on the ground or on another cube, and no column is hidden. Count the cubes.',
            'How many blocks were used to build this solid? There are no gaps inside it.',
        ]),
        ...count(total(H)), worked: `${byLayers(H)}.`, diagram: cubes(H, { arrows: false }),
    };
}

function easyVolume(rng) {
    const H = stack(rng);
    return H && {
        clue: rc(rng, [
            'Each cube has a volume of $1$ cm³. Find the volume of the solid.',
            'This solid is made from centimetre cubes with no gaps. What is its volume?',
        ]),
        ...volume(total(H)), worked: `${byLayers(H)}, so the volume is $${total(H)}$ cm³.`, diagram: cubes(H, { arrows: false }),
    };
}

const FROM = { front: 'from the front', right: 'from the right side', top: 'from above' };
function easySquares(rng) {
    const H = stack(rng), from = rc(rng, ['front', 'right', 'top']);
    if (!H) return null;
    const rows = VIEW[from](H), n = squares(rows), heights = from === 'front' ? frontHeights(H) : rightHeights(H);
    return {
        clue: rc(rng, [
            `The stack is seen straight on ${FROM[from]}. How many squares are in the view?`,
            `How many square faces can be seen when you look at this stack ${FROM[from]}?`,
        ]),
        ...count(n),
        worked: from === 'top' ? `From above you see one square for each column of cubes: $${n}$ squares.`
            : `${from === 'front' ? 'From left to right' : 'From front to back'} the tallest columns are ${maths(heights)} cubes high: $${heights.join(' + ')} = ${n}$ squares.`,
        diagram: cubes(H),
    };
}

// Four drawings, one of them right. The others are its mirror image, the other views and near misses.
function options(rng, H, from) {
    const right = VIEW[from](H), wrong = [mirror(right), ...['front', 'right', 'top'].filter(v => v !== from).map(v => VIEW[v](H))];
    if (from !== 'top') {
        const h = from === 'front' ? frontHeights(H) : rightHeights(H), i = ri(rng, 0, h.length - 1);
        wrong.push(columns(h.map((v, j) => (j === i ? (v > 1 ? v - 1 : v + 1) : v))));
    } else {
        const cells = right.flatMap((row, j) => row.map((_, i) => [j, i])), [j, i] = rc(rng, cells), near = right.map(row => [...row]);
        near[j][i] = 1 - near[j][i];
        if (near.every(max) && near[0].every((_, k) => max(near.map(row => row[k])))) wrong.push(near);
    }
    const pool = wrong.filter((w, k) => !same(w, right) && !wrong.slice(0, k).some(v => same(v, w)));
    if (pool.length < 3) return null;
    const picked = [0, 1, 2].map(() => pool.splice(ri(rng, 0, pool.length - 1), 1)[0]), at = ri(rng, 0, 3);
    picked.splice(at, 0, right);
    return { letter: 'ABCD'[at], views: picked.map((rows, k) => ({ s: 'ABCD'[k], rows })) };
}
const viewWorked = (H, from, letter) => (from === 'top'
    ? `From above, with the front at the bottom, the rows from front to back hold ${maths(H.map(row => row.filter(Boolean).length))} columns of cubes: drawing ${letter}.`
    : `${from === 'front' ? 'From the front, the columns are' : 'From the right side, starting at the front, the columns are'} ${maths(from === 'front' ? frontHeights(H) : rightHeights(H))} cubes high from left to right: drawing ${letter}.`);

function easyMatch(rng) {
    const H = stack(rng), from = rc(rng, ['front', 'front', 'right', 'right', 'top']), o = H && options(rng, H, from);
    return o && {
        clue: from === 'top' ? rc(rng, [
            'Which drawing shows the stack from above, with its front edge at the bottom?',
            'Choose the top view (plan) of this stack. The front edge is at the bottom of each drawing.',
        ]) : rc(rng, from === 'front' ? [
            'Which drawing is the front view of the stack?',
            'You stand in front of this stack. Which drawing shows what you see?',
            'Match the stack to its front elevation: A, B, C or D.',
        ] : [
            'Which drawing is the view from the right side?',
            'You look at this stack from its right side. Which drawing shows what you see?',
        ]),
        answer: o.letter, answerDisplay: o.letter, worked: viewWorked(H, from, o.letter), diagram: cubes(H, { views: o.views }),
    };
}

// ── Medium ───────────────────────────────────────────────────────────────────
const cubeOf = (e) => `$${e} \\times ${e} \\times ${e} = ${grp(e ** 3)}$ cm³`;

function medVolume(rng) {
    const H = stack(rng), e = rc(rng, [2, 3, 4, 5, 10]);
    return H && {
        clue: rc(rng, [
            `Each cube in this solid has edges of $${e}$ cm. Find the volume of the solid.`,
            `Blocks with edges of $${e}$ cm are glued together with no gaps. What is the volume of the solid they make?`,
            `The solid is built from cubes that are $${e}$ cm wide. How many cubic centimetres of wood is it made of?`,
        ]),
        ...volume(total(H) * e ** 3),
        worked: `${byLayers(H)}. Each cube: ${cubeOf(e)}. Volume $= ${total(H)} \\times ${grp(e ** 3)} =${grp(total(H) * e ** 3)}$ cm³.`,
        diagram: cubes(H, { arrows: false }),
    };
}

const box = (H) => [H[0].length, H.length, max(H.flat())];
function medFillBox(rng) {
    const H = stack(rng, { hi: 18 });
    if (!H) return null;
    const [w, d, h] = box(H), full = w * d * h, n = total(H);
    return full - n >= 3 && {
        clue: rc(rng, [
            'What is the smallest number of cubes that must be added to turn this stack into a rectangular prism?',
            'The stack is packed in the smallest rectangular box it fits in. How many more cubes would fill the box?',
            'More cubes are added until the solid is a complete rectangular prism of the same height. How many are added?',
        ]),
        ...count(full - n),
        worked: `The prism is $${w}$ by $${d}$ by $${h}$, so it holds $${w} \\times ${d} \\times ${h} = ${full}$ cubes. The stack has $${layers(H).join(' + ')} = ${n}$, so $${full} - ${n} = ${full - n}$ are added.`,
        diagram: cubes(H, { arrows: false }),
    };
}

function medPlanMatch(rng) {
    const H = stack(rng, { hi: 18, drawn: false }), from = rc(rng, ['front', 'right']), o = H && options(rng, H, from);
    return o && {
        clue: rc(rng, from === 'front' ? [
            'The number on each square of the top view is the number of cubes stacked there. Its front edge is at the bottom. Which drawing is the front view?',
            'The top view shows how many cubes stand on each square, with the front edge at the bottom. Choose the front view.',
        ] : [
            'The number on each square of the top view is the number of cubes stacked there. Its front edge is at the bottom. Which drawing is the view from the right side?',
            'The top view shows how many cubes stand on each square, with the front edge at the bottom. Choose the view from the right side.',
        ]),
        answer: o.letter, answerDisplay: o.letter, worked: viewWorked(H, from, o.letter), diagram: { type: 'cubes', essential: true, views: [plan(H), ...o.views] },
    };
}

function medPlanCount(rng) {
    const H = stack(rng, { hi: 18, drawn: false });
    if (!H) return null;
    const by = layers(H), z = ri(rng, 2, by.length), which = ['', 'bottom', 'second', 'third'][z], n = total(H);
    const all = rng() < 0.5;
    return {
        clue: all ? rc(rng, [
            'The top view shows how many cubes stand on each square. How many cubes are in the whole stack?',
            'A builder records the height of each column of blocks on a plan. How many blocks are there altogether?',
        ]) : rc(rng, [
            `The top view shows how many cubes stand on each square. How many cubes are in the ${which} layer from the bottom?`,
            `Each number on this plan is the height of a column of cubes. How many cubes make up the ${which} layer?`,
        ]),
        ...count(all ? n : by[z - 1]),
        worked: all ? `Add the numbers on the plan: $${topRows(H, h => h).flat().filter(Boolean).join(' + ')} = ${n}$ cubes.`
            : `A column reaches the ${which} layer when it has at least $${z}$ cubes. The plan has $${by[z - 1]}$ such ${by[z - 1] === 1 ? 'column' : 'columns'}.`,
        diagram: { type: 'cubes', essential: true, views: [plan(H)] },
    };
}

// ── Hard ─────────────────────────────────────────────────────────────────────
/** The most and the fewest cubes a stack with these front, right and top views can have. */
export function cubeRange(H) {
    const F = frontHeights(H), S = rightHeights(H), cells = [];
    H.forEach((row, r) => row.forEach((h, c) => { if (h) cells.push([r, c, Math.min(F[c], S[r])]); }));
    const most = sum(cells.map(v => v[2]));
    // Every filled square holds at least one cube. Try each way of choosing the squares that reach
    // the height of their column in the front view and of their row in the side view.
    let fewest = Infinity;
    const go = (i, n, f, s) => {
        if (n >= fewest) return;
        if (i === cells.length) { if (F.every((v, c) => f[c] >= v) && S.every((v, r) => s[r] >= v)) fewest = n; return; }
        const [r, c, top] = cells[i];
        for (const h of new Set([1, F[c], S[r]])) if (h <= top) {
            go(i + 1, n + h, f.map((v, k) => (k === c ? Math.max(v, h) : v)), s.map((v, k) => (k === r ? Math.max(v, h) : v)));
        }
    };
    go(0, 0, F.map(() => 0), S.map(() => 0));
    return { most, fewest };
}

function hardThreeViews(rng) {
    const H = stack(rng, { hi: 20, drawn: false });
    if (!H) return null;
    const { most, fewest } = cubeRange(H), F = frontHeights(H), S = rightHeights(H), up = rng() < 0.5;
    if (most === fewest) return null;
    const cap = topRows(H.map((row, r) => row.map((h, c) => (h ? Math.min(F[c], S[r]) : 0))), h => h).flat().filter(Boolean);
    return {
        clue: up ? rc(rng, [
            'These are three views of the same stack of cubes. What is the greatest number of cubes it can have?',
            'A solid built from cubes has these front, side and top views. Find the largest number of cubes that could be in it.',
            'Priya builds a stack with these three views, using as many cubes as possible. How many cubes does Priya use?',
        ]) : rc(rng, [
            'These are three views of the same stack of cubes. What is the least number of cubes it can have?',
            'A solid built from cubes has these front, side and top views. Find the smallest number of cubes that could be in it.',
            'Sam builds a stack with these three views, using as few cubes as possible. How many cubes does Sam use?',
        ]),
        ...count(up ? most : fewest),
        worked: up ? `Each square of the top view can be as tall as the lower of its two heights in the front and side views: $${cap.join(' + ')} = ${most}$ cubes.`
            : `Each of the $${cap.length}$ squares of the top view needs at least $1$ cube. Placing the tall columns where they count in both the front and side views gives $${fewest}$ cubes.`,
        diagram: { type: 'cubes', essential: true, views: [{ s: 'Front', rows: VIEW.front(H) }, { s: 'Right side', rows: VIEW.right(H) }, { s: 'Top', rows: VIEW.top(H) }] },
    };
}

function hardHeight(rng) {
    const H = stack(rng), e = ri(rng, 2, 6);
    if (!H) return null;
    const [w, , h] = box(H), n = total(H), wide = rng() < 0.4;
    return {
        clue: wide ? rc(rng, [
            `Seen from the front, this solid is $${w * e}$ cm wide. It is made from equal cubes. Find its volume.`,
            `Equal cubes are stacked to make a solid that is $${w * e}$ cm wide at the front. How much space does the solid take up, in cm³?`,
        ]) : rc(rng, [
            `This solid is made from equal cubes and is $${h * e}$ cm tall. Find its volume.`,
            `The highest point of this stack of equal cubes is $${h * e}$ cm above the ground. What is the volume of the stack?`,
        ]),
        ...volume(n * e ** 3),
        worked: `The solid is $${wide ? w : h}$ cubes ${wide ? 'wide' : 'tall'}, so each edge is $${(wide ? w : h) * e} \\div ${wide ? w : h} = ${e}$ cm. ${byLayers(H)}. Volume $= ${n} \\times ${e}^3 = ${grp(n * e ** 3)}$ cm³.`,
        diagram: cubes(H, { arrows: wide }),
    };
}

function hardEdge(rng) {
    const H = stack(rng), e = ri(rng, 2, 6);
    if (!H) return null;
    const n = total(H), v = n * e ** 3, h = max(H.flat()), tall = rng() < 0.4;
    return {
        clue: tall ? rc(rng, [
            `The volume of this solid is $${grp(v)}$ cm³. All of its cubes are the same size. How tall is the solid?`,
            `Equal cubes with a total volume of $${grp(v)}$ cm³ make this stack. Find the height of the stack.`,
        ]) : rc(rng, [
            `The volume of this solid is $${grp(v)}$ cm³. Find the edge length of each cube.`,
            `The stack is made from $${grp(v)}$ cm³ of plastic, shaped into equal cubes. How long is each edge of a cube?`,
        ]),
        answer: String(tall ? h * e : e), answerDisplay: `$${tall ? h * e : e}$ cm`,
        worked: `${byLayers(H)}. Each cube: $${grp(v)} \\div ${n} = ${e ** 3}$ cm³, so each edge is $\\sqrt[3]{${e ** 3}} = ${e}$ cm${tall ? ` and the height is $${h} \\times ${e} = ${h * e}$ cm` : ''}.`,
        diagram: cubes(H, { arrows: false }),
    };
}

function hardBox(rng) {
    const H = stack(rng), e = ri(rng, 2, 5);
    if (!H) return null;
    const [w, d, h] = box(H), n = total(H), full = w * d * h, side = Math.max(w, d, h);
    if (rng() < 0.4) {
        return side ** 3 - n <= 27 && {
            clue: rc(rng, [
                'More cubes of the same size are added to this stack to make the smallest possible larger cube. How many are added?',
                'The stack is built up into one solid cube, using as few extra cubes as possible. How many extra cubes are needed?',
            ]),
            ...count(side ** 3 - n),
            worked: `The longest side is $${side}$ cubes, so the finished cube has $${side}^3 = ${side ** 3}$ cubes. The stack has $${n}$, so $${side ** 3} - ${n} = ${side ** 3 - n}$ are added.`,
            diagram: cubes(H, { arrows: false }),
        };
    }
    return full - n >= 3 && {
        clue: rc(rng, [
            `The cubes have edges of $${e}$ cm. The solid is packed in the smallest rectangular box that holds it. Find the volume of empty space in the box.`,
            `A rectangular block of foam just covers this solid, which is made from $${e}$ cm cubes. What volume of the block is foam?`,
        ]),
        ...volume((full - n) * e ** 3),
        worked: `The box holds $${w} \\times ${d} \\times ${h} = ${full}$ cubes and the solid has $${n}$, so $${full - n}$ are missing. Empty space $= ${full - n} \\times ${e}^3 = ${grp((full - n) * e ** 3)}$ cm³.`,
        diagram: cubes(H, { arrows: false }),
    };
}

const POOL = {
    Easy: [easyCount, easyVolume, easySquares, easyMatch, easyMatch],
    Medium: [medVolume, medFillBox, medPlanMatch, medPlanCount],
    Hard: [hardThreeViews, hardThreeViews, hardHeight, hardEdge, hardBox],
};

export const EXAM_OPS = {
    'Volume': { 'views': { exclusive: true, fn: (rng, diff) => attempt(() => rc(rng, POOL[diff] || POOL.Medium)(rng) || null) } },
};
