// generators/exam/powerPictures.js — powers, square and cube roots and the zero index read from a drawing
// (Indices: indices-evaluate, roots and indices-zero, Stage 4; zero index also Stage 5).
//   Easy   — a square, a cube, a table or a spinner that shows one power or one root
//   Medium — two steps: joined squares, a box, a growth table, a probability or a root between two whole numbers
//   Hard   — work backwards from an area or a volume, find a mistake, or join the idea to perimeter, money and the mean
// Powers are written on a drawing with raised digits, 2³, by label() in generators/shared/powers.js.

import { rc, ri, shuffled } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { dollars, fraction, number, word } from '../shared/answers.js';
import { groupLong } from '../shared/number.js';
import { categoryGraph } from '../shared/graphs.js';
import { machine } from '../shared/algebraShapes.js';
import { holed, straight } from '../shared/compoundShapes.js';
import { andList, depth, factorTree, treeOf } from '../shared/factors.js';
import { label, pow, repeated, root, rootSteps, valueSteps } from '../shared/powers.js';

const attempt = firstOf(400);
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (v) => v.reduce((a, b) => a + b, 0);
const powerOf = (b, e, unit = '') => ({ answer: String(b ** e), answerDisplay: `$${pow(b, e)} = ${groupLong(b ** e)}$${unit}` });
const isSquare = (n) => Number.isInteger(Math.sqrt(n));
/** A chance as it is worked out, with the simplest form after it when that is different. */
const chance = (a, n) => { const f = fraction(a, n), s = `\\frac{${a}}{${n}}`; return f.answerDisplay === `$${s}$` ? `$${s}$` : `$${s} = ${f.answerDisplay.slice(1)}`; };

// ── Drawings ─────────────────────────────────────────────────────────────────
const table = (head, rows) => ({ type: 'table', essential: true, head, rows });
const Q = { q: true };
const spinner = (labels) => ({ type: 'spinner', essential: true, sectors: labels.map(s => ({ label: s })) });
const cubes = (heights) => ({ type: 'cubes', essential: true, arrows: false, heights });
const block = (n) => range(1, n).map(() => range(1, n).map(() => n));
const box = (l, w, h, names, extra = {}) => ({ type: 'solid', kind: 'prism', essential: true, hint: false, dims: { l, w, h }, names, ...extra });
/** Words in the middle of a part of a shape that runs from x to x + w, at height y. */
const inside = (x, w, y, s) => ({ a: [x, y], b: [x + w, y], s, bare: true });
/** A square with its area written in it, and one side marked. */
const areaSquare = (s, u, side = '?') => straight('R', { W: s, H: s }, u, side ? [0] : [], { 0: side }, { lines: [inside(0, s, s / 2, `${s * s} ${u}²`)] });
/** Two squares side by side on one line, the larger one first, with sides or areas written on them. */
const twoSquares = (a, b, u, extra = {}) => straight('L', { W: a + b, H: a, p: b, q: a - b }, u, [], {}, { splits: [[[a, 0], [a, b]]], ...extra });
/** A square with a side of a units, cut out of the middle by a square with a side of b units. */
const frame = (a, b, u, names) => holed({ W: a, H: a, w: b, h: b }, u, names);
/** Eight different powers for a spinner, as { s, v }. */
const powersFor = (rng, k, test = () => true) => { const all = [2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(b => [1, 2, 3, 4].map(e => ({ s: label(b, e), tex: pow(b, e), v: b ** e }))).filter(p => p.v <= 130 && test(p)); const list = shuffled(rng, all).slice(0, k); return new Set(list.map(p => p.v)).size === k ? list : null; };

// ── Powers ───────────────────────────────────────────────────────────────────
// Things that multiply by b each time, starting from b after one step.
const GROWTH = [
    { b: 2, of: 'cells', step: 'Hour', each: 'hour', says: 'The number of cells doubles every hour.' },
    { b: 2, of: 'layers of paper', step: 'Fold', each: 'fold', says: 'The number of layers of paper doubles with each fold.' },
    { b: 3, of: 'messages', step: 'Day', each: 'day', says: 'The number of messages sent each day is $3$ times the number sent the day before.' },
    { b: 5, of: 'views', step: 'Day', each: 'day', says: 'The number of views each day is $5$ times the number the day before.' },
];
const growthTable = (G, k = 3) => table([G.step, ...range(1, k)], [[G.of.replace(' of paper', '').replace(/^./, c => c.toUpperCase()), ...range(1, k).map(i => G.b ** i)]]);

const EVALUATE = {
    Easy: [
        function tiles(rng) {
            const n = ri(rng, 4, 10);
            return { clue: rc(rng, ['How many small squares make up this large square? Write your answer as a power and as a number.', 'Use a power to write the number of small squares in the drawing, then find its value.']), ...powerOf(n, 2), worked: `There are $${n}$ rows of $${n}$: $${pow(n, 2)} = ${n} \\times ${n} = ${n * n}$`, diagram: { type: 'grid-shape', essential: true, cols: n, rows: n, cells: range(0, n - 1).flatMap(r => range(0, n - 1).map(c => [c, r])), outline: true } };
        },
        function smallCubes(rng) {
            const n = ri(rng, 2, 5);
            return { clue: rc(rng, ['How many small cubes make up this large cube? Write your answer as a power and as a number.', 'Use a power to write the number of small cubes in this large cube, then find its value.']), ...powerOf(n, 3), worked: `There are $${n}$ layers of $${n} \\times ${n}$: $${pow(n, 3)} = ${repeated(n, 3)} = ${n ** 3}$`, diagram: cubes(block(n)) };
        },
        function squareArea(rng) {
            const s = ri(rng, 3, 12), u = rc(rng, ['cm', 'm', 'mm']);
            return { clue: rc(rng, ['Write the area of this square as a power, then find its value.', 'What is the area of this square? Write it as a power and as a number.']), ...powerOf(s, 2, ` ${u}²`), worked: `Area $= ${s} \\times ${s} = ${pow(s, 2)} = ${s * s}$ ${u}²`, diagram: straight('R', { W: s, H: s }, u, [0, 1]) };
        },
        function cubeVolume(rng) {
            const s = ri(rng, 2, 10), u = rc(rng, ['cm', 'm']);
            return { clue: rc(rng, ['Write the volume of this cube as a power, then find its value.', 'What is the volume of this cube? Write it as a power and as a number.']), ...powerOf(s, 3, ` ${u}³`), worked: `Volume $= ${repeated(s, 3)} = ${pow(s, 3)} = ${s ** 3}$ ${u}³`, diagram: box(s, s, s, { l: `${s} ${u}`, w: `${s} ${u}`, h: `${s} ${u}` }) };
        },
        function powerTable(rng) {
            const b = ri(rng, 2, 6), n = ri(rng, 3, b === 2 ? 6 : 4), e = range(1, n);
            return { clue: rc(rng, ['What number belongs in place of the question mark?', `The table shows powers of $${b}$. Find the missing number.`]), ...number(b ** n), worked: `Multiply by $${b}$ each time: $${b ** (n - 1)} \\times ${b} = ${b ** n}$`, diagram: table(['Power', ...e.map(i => label(b, i))], [['Value', ...e.map(i => (i === n ? Q : b ** i))]]) };
        },
        function intoMachine(rng) {
            const cube = rng() < 0.4, n = cube ? ri(rng, 2, 6) : ri(rng, 4, 12), e = cube ? 3 : 2;
            return { clue: rc(rng, ['What number comes out of this machine?', `The machine ${cube ? 'cubes' : 'squares'} the number that goes in. What comes out?`]), ...number(n ** e), worked: valueSteps(n, e), diagram: machine(String(n), [cube ? 'cube' : 'square']) };
        },
        function spinPowers(rng) {
            const list = powersFor(rng, 6, p => p.v > 5 && p.v < 90), k = 5 * ri(rng, 3, 10), up = list ? list.filter(p => p.v > k) : [];
            return up.length > 1 && up.length < 5 && list.every(p => p.v !== k) ? { clue: rc(rng, [`How many of the numbers on this spinner are greater than $${k}$?`, `Work out each power on the spinner. How many are more than $${k}$?`]), ...number(up.length), worked: `$${up.map(p => `${p.tex} = ${p.v}`).join('$, $')}$, so $${up.length}$ are greater than $${k}$`, diagram: spinner(list.map(p => p.s)) } : null;
        },
        function treeOfOne(rng) {
            const b = rc(rng, [2, 2, 3, 5]), e = b === 2 ? ri(rng, 3, 6) : ri(rng, 3, b === 3 ? 5 : 4), n = b ** e, T = treeOf(rng, n, false);
            return depth(T) < 5 && { clue: rc(rng, [`Use the factor tree to write $${n}$ in index form.`, `This factor tree ends in the same prime number. Write $${n}$ as a power of that prime.`]), answer: `${b}^${e}`, answerDisplay: `$${pow(b, e)}$`, worked: `The circled numbers give $${repeated(b, e)}$, so $${n} = ${pow(b, e)}$`, diagram: factorTree(T) };
        },
    ],
    Medium: [
        function growing(rng) {
            const G = rc(rng, GROWTH), n = ri(rng, 5, G.each === 'fold' ? 7 : { 2: 10, 3: 7, 5: 5 }[G.b]);
            return { clue: `${G.says} ${rc(rng, [`How many ${G.of} are there ${G.each === 'fold' ? `after $${n}$ folds` : `at ${G.each} $${n}$`}? Write your answer as a power and as a number.`, `Write the number of ${G.of} ${G.each === 'fold' ? `after fold $${n}$` : `at ${G.each} $${n}$`} as a power, then find its value.`])}`.replace(/(messages|views) are there at day/, '$1 are there on day').replace(/ at day/, ' on day'), ...powerOf(G.b, n), worked: `The numbers are $${pow(G.b, 1)}, ${pow(G.b, 2)}, ${pow(G.b, 3)}, \\dots$, so number $${n}$ is $${pow(G.b, n)} = ${groupLong(G.b ** n)}$`, diagram: growthTable(G) };
        },
        function joined(rng) {
            const a = ri(rng, 4, 12), b = ri(rng, 2, a - 2), u = rc(rng, ['cm', 'm']);
            return { clue: rc(rng, ['Two squares are joined to make this shape. What is its total area?', 'This shape is made from two squares. Find its area.']), ...number(a * a + b * b, ` ${u}²`), worked: `$${pow(a, 2)} + ${pow(b, 2)} = ${a * a} + ${b * b} = ${a * a + b * b}$ ${u}²`, diagram: twoSquares(a, b, u, { sides: [{ i: 5, s: `${a} ${u}` }, { i: 1, s: `${b} ${u}` }] }) };
        },
        function cutOut(rng) {
            const a = ri(rng, 6, 15), b = ri(rng, 3, a - 3), u = rc(rng, ['cm', 'm']);
            return b / a > 0.35 ? { clue: rc(rng, ['A small square is cut out of a larger square. What area is left?', 'Find the shaded area between the two squares.']), ...number(a * a - b * b, ` ${u}²`), worked: `$${pow(a, 2)} - ${pow(b, 2)} = ${a * a} - ${b * b} = ${a * a - b * b}$ ${u}²`, diagram: frame(a, b, u) } : null;
        },
        function results(rng) {
            const k = ri(rng, 2, 6), n = ri(rng, 2, 5), v = k ** n, colours = shuffled(rng, ['Red', 'Blue', 'Green', 'Pink', 'Gold', 'Grey']).slice(0, k);
            return v < 1500 && v > 5 ? { clue: rc(rng, [`This spinner is spun $${n}$ times and the colours are written in order. How many different lists are possible? Write your answer as a power and as a number.`, `The spinner is spun $${n}$ times. Use a power to find how many different ordered lists of colours there could be.`]), ...powerOf(k, n), worked: `Each spin has $${k}$ possible colours: $${pow(k, n)} = ${repeated(k, n)} = ${v}$`, diagram: spinner(colours) } : null;
        },
        function powerBox(rng) {
            const [p, q, r] = [0, 1, 2].map(() => [rc(rng, [2, 2, 3]), ri(rng, 1, 3)]), d = [p, q, r].map(([b, e]) => b ** e), v = d[0] * d[1] * d[2], s = ([b, e]) => (e === 1 ? `${b} cm` : `${label(b, e)} cm`);
            return Math.max(...d) / Math.min(...d) <= 3.2 && d.some((x, i) => [p, q, r][i][1] > 1) && v < 900 && v > 20 ? { clue: rc(rng, ['What is the volume of this box?', 'Some of the edges of this box are written as powers. Find its volume.']), ...number(v, ' cm³'), worked: `$${d[0]} \\times ${d[1]} \\times ${d[2]} = ${v}$ cm³`, diagram: box(...d, { l: s(p), w: s(q), h: s(r) }) } : null;
        },
        function doublingGraph(rng) {
            const n = ri(rng, 6, 10), what = rc(rng, ['cells', 'bacteria']);
            return { clue: rc(rng, [`The number of ${what} doubles every hour. How many are there after $${n}$ hours? Write your answer as a power and as a number.`, `The graph shows the number of ${what} after each hour. The pattern continues. Write the number after $${n}$ hours as a power and as a number.`]), ...powerOf(2, n), worked: `After $1$, $2$ and $3$ hours there are $2$, $2^{2}$ and $2^{3}$, so after $${n}$ hours there are $${pow(2, n)} = ${2 ** n}$`, diagram: categoryGraph(what === 'cells' ? 'Cells' : 'Bacteria', ['1 h', '2 h', '3 h', '4 h'], [2, 4, 8, 16]) };
        },
        function twoMachines(rng) {
            const n = ri(rng, 2, 9), cube = rng() < 0.35 && n < 6, k = ri(rng, 2, 9), e = cube ? 3 : 2, first = rng() < 0.4;
            const v = first ? (n + k) ** e : n ** e + k;
            return v < 1000 ? { clue: rc(rng, ['What number comes out of this machine?', 'Follow the steps in order. What number comes out?']), ...number(v), worked: first ? `$${n} + ${k} = ${n + k}$, and $${pow(n + k, e)} = ${v}$` : `$${pow(n, e)} = ${n ** e}$, and $${n ** e} + ${k} = ${v}$`, diagram: machine(String(n), first ? [`+ ${k}`, cube ? 'cube' : 'square'] : [cube ? 'cube' : 'square', `+ ${k}`]) } : null;
        },
    ],
    Hard: [
        function saved(rng) {
            const b = rc(rng, [2, 2, 3]), n = ri(rng, b === 2 ? 5 : 4, b === 2 ? 9 : 6), t = range(1, n).map(i => b ** i), total = sum(t);
            return { clue: rc(rng, [`Each week, someone saves $${b}$ times as much as the week before. The table shows the first three weeks. How much have they saved altogether after $${n}$ weeks?`, `The amount saved each week is $${b}$ times the amount saved the week before. Find the total saved in the first $${n}$ weeks.`]), ...dollars(total), worked: `$${t.join(' + ')} = ${total}$`, diagram: table(['Week', 1, 2, 3], [['Saved', `$${b}`, `$${b * b}`, `$${b ** 3}`]]) };
        },
        function wrongValue(rng) {
            const list = powersFor(rng, 5, p => p.v > 7 && p.s.length === 2), i = ri(rng, 0, 4);
            if (!list) return null;
            const [b, e] = list[i].tex.match(/\d+/g).map(Number), wrong = b * e;
            return e > 1 && b !== e && !(b === 2 && e === 2) ? { clue: rc(rng, ['One value in this table is wrong. Which power is it, and what should its value be?', 'Find the mistake in this table and correct it.']), answer: `${b}^${e} = ${b ** e}`, answerDisplay: `$${pow(b, e)} = ${b ** e}$, not $${wrong}$ (the base was multiplied by the index)`, worked: `$${b} \\times ${e} = ${wrong}$ was used, but $${pow(b, e)} = ${repeated(b, e)} = ${b ** e}$`, diagram: table(['Power', ...list.map(p => p.s)], [['Value', ...list.map((p, j) => (j === i ? wrong : p.v))]]) } : null;
        },
        function cutUp(rng) {
            const k = ri(rng, 2, 6), s = rc(rng, [2, 3, 4, 5, 10]), S = k * s;
            return { clue: rc(rng, [`This wooden cube is cut into small cubes with edges of $${s}$ cm. How many small cubes are there?`, `How many cubes with edges of $${s}$ cm fit exactly into this cube?`]), ...number(k ** 3), worked: `$${S} \\div ${s} = ${k}$ small cubes fit along each edge, so there are $${pow(k, 3)} = ${k ** 3}$`, diagram: box(S, S, S, { l: `${S} cm`, w: `${S} cm`, h: `${S} cm` }) };
        },
        function painted(rng) {
            const n = ri(rng, 3, 5), none = rng() < 0.5, v = none ? (n - 2) ** 3 : n ** 3 - (n - 2) ** 3;
            return { clue: `The outside of this large cube is painted on every side, then it is taken apart. How many of the small cubes have ${none ? 'no paint on them' : 'some paint on them'}?`, ...number(v), worked: `The cubes with no paint make a cube inside with edges of $${n - 2}$: $${pow(n - 2, 3)} = ${(n - 2) ** 3}$${none ? '' : `. The others have some paint: $${pow(n, 3)} - ${(n - 2) ** 3} = ${v}$`}`, diagram: cubes(block(n)) };
        },
        function enough(rng) {
            const k = ri(rng, 3, 6), top = rc(rng, [50, 100, 200, 300, 500, 1000]), n = range(1, 9).find(i => k ** i > top), colours = shuffled(rng, ['Red', 'Blue', 'Green', 'Pink', 'Gold', 'Grey']).slice(0, k);
            return k ** n < 5000 ? { clue: `This spinner is spun several times and the colours are written in order. What is the smallest number of spins that gives more than $${groupLong(top)}$ possible lists?`, ...number(n), worked: `$${pow(k, n - 1)} = ${k ** (n - 1)}$ is not enough, and $${pow(k, n)} = ${k ** n}$, so $${n}$ spins`, diagram: spinner(colours) } : null;
        },
        function onePower(rng) {
            const e = [ri(rng, 1, 4), ri(rng, 1, 4), ri(rng, 1, 4)], b = rc(rng, [2, 2, 3]), d = e.map(i => b ** i), n = sum(e);
            return Math.max(...d) / Math.min(...d) <= 4 && n > 4 && Math.max(...e) > 1 && Math.max(...d) < 30 ? { clue: rc(rng, [`Write the volume of this box, in cubic centimetres, as a power of $${b}$.`, `The volume of this box, in cubic centimetres, is a power of $${b}$. Which power is it?`]), answer: `${b}^${n}`, answerDisplay: `$${pow(b, n)}$`, worked: `$${d.join(' \\times ')} = ${sum([d[0] * d[1] * d[2]])}$, and $${repeated(b, n)} = ${b ** n}$, so it is $${pow(b, n)}$`, diagram: box(...d, { l: `${d[0]} cm`, w: `${d[1]} cm`, h: `${d[2]} cm` }) } : null;
        },
        function firstOver(rng) {
            const G = rc(rng, GROWTH), top = G.each === 'fold' ? rc(rng, [10, 20, 30, 50, 60, 100]) : rc(rng, [100, 200, 500, 1000, 2000]), n = range(1, 15).find(i => G.b ** i > top);
            return { clue: `${G.says} The pattern in the table continues. ${rc(rng, [`Which ${G.each} is the first with more than $${groupLong(top)}$ ${G.of}?`, `At which ${G.each} does the number of ${G.of} first go over $${groupLong(top)}$?`])}`, ...word(`${G.step} $${n}$`), answer: String(n), worked: `$${pow(G.b, n - 1)} = ${G.b ** (n - 1)}$ and $${pow(G.b, n)} = ${G.b ** n}$, so it is ${G.each} $${n}$`, diagram: growthTable(G) };
        },
    ],
};

// ── Square and cube roots ────────────────────────────────────────────────────
const squaresTable = (from, k = 4) => table(['n', ...range(from, from + k - 1)], [['n²', ...range(from, from + k - 1).map(n => n * n)]]);

const ROOTS = {
    Easy: [
        function sideOf(rng) {
            const s = ri(rng, 3, 14), u = rc(rng, ['cm', 'm', 'mm']);
            return { clue: rc(rng, ['How long is each side of this square?', 'The area of the square is written inside it. Find the length of each side.']), ...number(s, ` ${u}`), worked: `$${root(s * s)} = ${s}$, because $${s} \\times ${s} = ${s * s}$`, diagram: areaSquare(s, u) };
        },
        function edgeOf(rng) {
            const s = rc(rng, [2, 3, 4, 5, 6, 10]), u = rc(rng, ['cm', 'm']);
            return { clue: rc(rng, ['How long is each edge of this cube?', 'The volume of this cube is given. Find the length of each edge.']), ...number(s, ` ${u}`), worked: rootSteps(s, 3), diagram: box(s, s, s, { l: '?', w: '', h: '' }, { given: `V = ${s ** 3} ${u}³` }) };
        },
        function readTable(rng) {
            const a = ri(rng, 11, 26), n = a + ri(rng, 0, 3);
            return { clue: rc(rng, [`Use the table to find $${root(n * n)}$.`, `Which number in the table is equal to $${root(n * n)}$?`]), ...number(n), worked: `The table shows that $${pow(n, 2)} = ${n * n}$, so $${root(n * n)} = ${n}$`, diagram: squaresTable(a) };
        },
        function onLine(rng) {
            const v = shuffled(rng, range(2, 11)).slice(0, 4).sort((a, b) => a - b), i = ri(rng, 0, 3), cube = v[i] < 6 && rng() < 0.4;
            return { clue: rc(rng, [`Which letter marks $${root(v[i] ** (cube ? 3 : 2), cube ? 3 : 2)}$ on the number line?`, `Which point on the number line is at $${root(v[i] ** (cube ? 3 : 2), cube ? 3 : 2)}$?`]), ...word('ABCD'[i]), worked: `$${root(v[i] ** (cube ? 3 : 2), cube ? 3 : 2)} = ${v[i]}$, and ${'ABCD'[i]} is at $${v[i]}$`, diagram: { type: 'number-line', essential: true, from: 0, to: 12, step: 1, marks: v.map((x, j) => ({ v: x, s: 'ABCD'[j] })) } };
        },
        function backThrough(rng) {
            const cube = rng() < 0.4, n = cube ? ri(rng, 2, 5) : ri(rng, 4, 12), e = cube ? 3 : 2;
            return { clue: rc(rng, [`What ${cube ? '' : 'positive '}number went into this machine?`, `The machine ${cube ? 'cubes' : 'squares'} a ${cube ? '' : 'positive '}number. What number went in?`]), ...number(n), worked: rootSteps(n, e), diagram: machine('?', [cube ? 'cube' : 'square'], String(n ** e)) };
        },
        function rootMachine(rng) {
            const cube = rng() < 0.4, n = cube ? ri(rng, 2, 5) : ri(rng, 3, 12), e = cube ? 3 : 2;
            return { clue: rc(rng, ['What number comes out of this machine?', `The machine finds the ${cube ? 'cube' : 'square'} root. What comes out?`]), ...number(n), worked: rootSteps(n, e), diagram: machine(String(n ** e), [`${cube ? 'cube' : 'square'} root`]) };
        },
        function spinSquares(rng) {
            const good = shuffled(rng, range(2, 9).map(n => n * n)).slice(0, ri(rng, 2, 5)), rest = shuffled(rng, range(3, 90).filter(n => !isSquare(n))).slice(0, 8 - good.length), list = shuffled(rng, [...good, ...rest]);
            return { clue: rc(rng, ['How many of the numbers on this spinner are square numbers?', 'How many numbers on this spinner have a square root that is a whole number?']), ...number(good.length), worked: `${andList([...good].sort((a, b) => a - b))} are square numbers, so there are $${good.length}$`, diagram: spinner(list) };
        },
    ],
    Medium: [
        function between(rng) {
            const at = shuffled(rng, range(1, 9)).slice(0, 4).sort((a, b) => a - b), i = ri(rng, 0, 3), N = at.map(k => ri(rng, k * k + 1, (k + 1) ** 2 - 1));
            const ok = N.every((n, j) => { const f = Math.sqrt(n) - at[j]; return f > 0.2 && f < 0.8; });
            return ok ? { clue: rc(rng, [`Which letter marks $${root(N[i])}$ on the number line?`, `One of the points on the number line is at $${root(N[i])}$. Which one?`]), ...word('ABCD'[i]), worked: `$${pow(at[i], 2)} = ${at[i] ** 2}$ and $${pow(at[i] + 1, 2)} = ${(at[i] + 1) ** 2}$, so $${root(N[i])}$ is between $${at[i]}$ and $${at[i] + 1}$: ${'ABCD'[i]}`, diagram: { type: 'number-line', essential: true, from: 0, to: 10, step: 1, marks: N.map((n, j) => ({ v: Math.round(Math.sqrt(n) * 100) / 100, s: 'ABCD'[j] })) } } : null;
        },
        function around(rng) {
            const s = ri(rng, 4, 20), u = s > 9 ? 'm' : 'cm';
            return { clue: rc(rng, ['Find the perimeter of this square.', 'The area of a square is written inside it. What is its perimeter?']), ...number(4 * s, ` ${u}`), worked: `Each side is $${root(s * s)} = ${s}$ ${u}, so the perimeter is $4 \\times ${s} = ${4 * s}$ ${u}`, diagram: areaSquare(s, u, null) };
        },
        function lengthOfTwo(rng) {
            const a = ri(rng, 5, 12), b = ri(rng, 3, a - 1), u = 'cm';
            return b / a > 0.45 ? { clue: rc(rng, ['The two squares have the areas shown. How long is the bottom edge of the shape?', 'Two squares sit side by side. Use their areas to find the length marked "?".']), ...number(a + b, ` ${u}`), worked: `$${root(a * a)} + ${root(b * b)} = ${a} + ${b} = ${a + b}$ ${u}`, diagram: twoSquares(a, b, u, { sides: [{ i: 0, s: '?' }], lines: [inside(0, a, a / 2, `${a * a} ${u}²`), inside(a, b, b / 2, `${b * b} ${u}²`)] }) } : null;
        },
        function sameArea(rng) {
            const [w, h] = rc(rng, [[4, 9], [2, 8], [3, 12], [4, 16], [9, 16], [5, 20], [2, 18], [8, 18], [4, 25], [12, 27], [7, 28], [9, 25], [8, 32], [6, 24]]), s = Math.sqrt(w * h), u = s > 9 ? 'm' : 'cm';
            return { clue: rc(rng, ['A square has the same area as this rectangle. How long is each side of the square?', 'What is the side length of a square with the same area as this rectangle?']), ...number(s, ` ${u}`), worked: `$${w} \\times ${h} = ${w * h}$, and $${root(w * h)} = ${s}$ ${u}`, diagram: straight('R', { W: h, H: w }, u, [0, 1]) };
        },
        function chanceSquare(rng) {
            const n = rc(rng, [8, 10]), good = shuffled(rng, range(1, 9).map(k => k * k)).slice(0, ri(rng, 2, 6)), rest = shuffled(rng, range(3, 90).filter(k => !isSquare(k))).slice(0, n - good.length), list = shuffled(rng, [...good, ...rest]);
            return { clue: rc(rng, ['What is the probability that this spinner stops on a square number?', 'The spinner is spun once. Find the probability of a number whose square root is a whole number.']), ...fraction(good.length, n), worked: `${andList([...good].sort((a, b) => a - b))} are square numbers, so the probability is ${chance(good.length, n)}`, diagram: spinner(list) };
        },
        function throughTwo(rng) {
            const cube = rng() < 0.3, n = cube ? ri(rng, 2, 5) : ri(rng, 3, 12), e = cube ? 3 : 2, k = ri(rng, 2, 9), times = rng() < 0.5, v = times ? n * k : n + k;
            return { clue: rc(rng, ['What number comes out of this machine?', 'Follow the steps in order. What number comes out?']), ...number(v), worked: `$${root(n ** e, e)} = ${n}$, and $${n} ${times ? '\\times' : '+'} ${k} = ${v}$`, diagram: machine(String(n ** e), [`${cube ? 'cube' : 'square'} root`, `${times ? '×' : '+'} ${k}`]) };
        },
        function facesOf(rng) {
            const s = ri(rng, 2, 6), u = 'cm';
            return { clue: rc(rng, ['The volume of this cube is given. What is the area of one face?', 'Find the area of one face of this cube.']), ...number(s * s, ` ${u}²`), worked: `Each edge is $${root(s ** 3, 3)} = ${s}$ ${u}, so one face has an area of $${pow(s, 2)} = ${s * s}$ ${u}²`, diagram: box(s, s, s, { l: '', w: '', h: '' }, { given: `V = ${s ** 3} ${u}³` }) };
        },
    ],
    Hard: [
        function holeSide(rng) {
            const a = ri(rng, 6, 15), b = ri(rng, 3, a - 2), u = 'cm', left = a * a - b * b;
            return b / a > 0.35 && b / a < 0.8 ? { clue: rc(rng, [`A square hole is cut out of a square sheet. The shaded area is $${left}$ ${u}². How long is each side of the hole?`, `The area between the two squares is $${left}$ ${u}². Find the side length of the smaller square.`]), ...number(b, ` ${u}`), worked: `The large square is $${pow(a, 2)} = ${a * a}$ ${u}², so the hole is $${a * a} - ${left} = ${b * b}$ ${u}², and $${root(b * b)} = ${b}$ ${u}`, diagram: frame(a, b, u, { w: '?', h: '' }) } : null;
        },
        function aroundTwo(rng) {
            const a = ri(rng, 5, 12), b = ri(rng, 3, a - 1), u = 'cm', P = 4 * a + 2 * b;
            return b / a > 0.45 ? { clue: rc(rng, ['Two squares with the areas shown are joined. What is the perimeter of the whole shape?', 'Find the perimeter of this shape, which is made from two squares.']), ...number(P, ` ${u}`), worked: `The sides are $${root(a * a)} = ${a}$ and $${root(b * b)} = ${b}$. Going around the outside: $${a + b} + ${b} + ${b} + ${a - b} + ${a} + ${a} = ${P}$ ${u}`, diagram: twoSquares(a, b, u, { lines: [inside(0, a, a / 2, `${a * a} ${u}²`), inside(a, b, b / 2, `${b * b} ${u}²`)] }) } : null;
        },
        function oneDecimal(rng) {
            const t = 10 * ri(rng, 2, 9) + ri(rng, 1, 5), rows = range(t, t + 4), i = ri(rng, 0, 3), lo = rows[i] ** 2 / 100, hi = rows[i + 1] ** 2 / 100, N = Math.floor(lo) + 1;
            if (N >= hi || rows.some(r => r % 10 === 0) || Math.abs(2 * N - lo - hi) < 0.1) return null;
            const v = (2 * N < lo + hi ? rows[i] : rows[i + 1]) / 10;
            return { clue: rc(rng, [`Use the table to find $${root(N)}$ correct to one decimal place.`, `Which value of $n$ in the table is closest to $${root(N)}$? Give your answer correct to one decimal place.`]), ...number(v), worked: `$${N}$ is between $${lo}$ and $${hi}$, and it is closer to $${2 * N < lo + hi ? lo : hi}$, so $${root(N)} \\approx ${v}$`, diagram: table(['n', 'n²'], rows.map(r => [r / 10, r * r / 100])) };
        },
        function rowOfSquares(rng) {
            const n = ri(rng, 2, 5), s = ri(rng, 3, 12), u = 'cm', A = n * s * s, P = 2 * (n * s + s);
            return { clue: rc(rng, [`This rectangle is made from $${n}$ equal squares. Its area is $${A}$ ${u}². What is its perimeter?`, `$${n}$ equal squares are joined to make a rectangle with an area of $${A}$ ${u}². Find the perimeter of the rectangle.`]), ...number(P, ` ${u}`), worked: `Each square is $${A} \\div ${n} = ${s * s}$ ${u}², with sides of $${root(s * s)} = ${s}$ ${u}. The rectangle is $${n * s}$ by $${s}$, so its perimeter is $2 \\times (${n * s} + ${s}) = ${P}$ ${u}`, diagram: straight('R', { W: n, H: 1 }, '', [], {}, { splits: range(1, n - 1).map(i => [[i, 0], [i, 1]]) }) };
        },
        function rowOfCubes(rng) {
            const n = ri(rng, 2, 5), s = ri(rng, 2, 6), V = n * s ** 3;
            return { clue: rc(rng, [`These $${n}$ equal cubes have a total volume of $${V}$ cm³. How long is the row?`, `$${n}$ equal cubes are placed in a row. Their total volume is $${V}$ cm³. Find the length of the row.`]), ...number(n * s, ' cm'), worked: `Each cube is $${V} \\div ${n} = ${s ** 3}$ cm³, with edges of $${root(s ** 3, 3)} = ${s}$ cm. The row is $${n} \\times ${s} = ${n * s}$ cm`, diagram: cubes([range(1, n).map(() => 1)]) };
        },
        function sameVolume(rng) {
            const [l, w, h, s] = rc(rng, [[4, 8, 2, 4], [9, 3, 8, 6], [12, 6, 3, 6], [9, 6, 4, 6], [16, 8, 4, 8], [18, 6, 2, 6], [8, 4, 2, 4], [25, 10, 4, 10], [20, 10, 5, 10], [12, 9, 2, 6], [16, 16, 2, 8], [9, 9, 9, 9]]), u = 'cm';
            return l !== w || w !== h ? { clue: rc(rng, ['A cube has the same volume as this box. How long is each edge of the cube?', 'This block of clay is reshaped to make a cube. Find the length of each edge of the cube.']), ...number(s, ` ${u}`), worked: `$${l} \\times ${w} \\times ${h} = ${l * w * h}$ cm³, and $${root(l * w * h, 3)} = ${s}$ cm`, diagram: box(l, w, h, { l: `${l} ${u}`, w: `${w} ${u}`, h: `${h} ${u}` }) } : null;
        },
        function wireCube(rng) {
            const s = ri(rng, 2, 10);
            return { clue: rc(rng, ['This cube is a frame made of wire. The volume inside it is given. What length of wire is needed for all of its edges?', 'The volume of this cube is given. Find the total length of all of its edges.']), ...number(12 * s, ' cm'), worked: `Each edge is $${root(s ** 3, 3)} = ${s}$ cm, and a cube has $12$ edges: $12 \\times ${s} = ${12 * s}$ cm`, diagram: box(s, s, s, { l: '', w: '', h: '' }, { given: `V = ${s ** 3} cm³` }) };
        },
        function fence(rng) {
            const s = ri(rng, 8, 25), price = rc(rng, [12, 15, 20, 25, 30]);
            return { clue: rc(rng, [`This square garden has the area shown. Fencing costs $\\$${price}$ a metre. How much does it cost to fence all the way around?`, `The area of a square paddock is written on the plan. What does it cost to fence all four sides at $\\$${price}$ a metre?`]), ...dollars(4 * s * price), worked: `Each side is $${root(s * s)} = ${s}$ m, so the perimeter is $${4 * s}$ m. $${4 * s} \\times \\$${price} = \\$${groupLong(4 * s * price)}$`, diagram: areaSquare(s, 'm', null) };
        },
        function machineBack(rng) {
            const n = ri(rng, 3, 12), k = ri(rng, 2, 20), times = rng() < 0.4, m = ri(rng, 2, 5), out = times ? m * n * n : n * n + k;
            return { clue: rc(rng, ['What positive number went into this machine?', 'Work backwards to find the positive number that went in.']), ...number(n), worked: `Undo the last step: $${out} ${times ? `\\div ${m}` : `- ${k}`} = ${n * n}$. Then $${root(n * n)} = ${n}$`, diagram: machine('?', ['square', times ? `× ${m}` : `+ ${k}`], String(out)) };
        },
    ],
};

// ── The zero index ───────────────────────────────────────────────────────────
/** Powers for a spinner, some of them equal to 1. */
function someOnes(rng, n, ones) {
    const zero = shuffled(rng, range(2, 9)).slice(0, ones).map(b => ({ s: label(b, 0), tex: `${b}^{0}`, v: 1 })), rest = shuffled(rng, [2, 3, 4, 5, 6, 7, 8, 9].flatMap(b => [1, 2].map(e => ({ s: label(b, e), tex: pow(b, e), v: b ** e })))).slice(0, n - ones);
    return shuffled(rng, [...zero, ...rest]);
}
const STARTS = [
    { of: 'fish', by: [2, 3], says: (k, b) => `The number of fish in a dam is $${k} \\times ${b}^{n}$ after $n$ months.`, each: 'Month' },
    { of: 'members', by: [2, 3], says: (k, b) => `A club has $${k} \\times ${b}^{n}$ members after $n$ years.`, each: 'Year' },
    { of: 'bacteria', by: [2, 3, 5], says: (k, b) => `There are $${k} \\times ${b}^{n}$ bacteria after $n$ hours.`, each: 'Hour' },
];
const cap = (s) => s.replace(/^./, c => c.toUpperCase());

const ZERO = {
    Easy: [
        function downTable(rng) {
            const b = ri(rng, 2, 10), n = ri(rng, 2, b < 5 ? 4 : 3), e = range(0, n).reverse();
            return { clue: rc(rng, ['Follow the pattern. What number belongs in place of the question mark?', `The table shows powers of $${b}$. Use the pattern to find $${b}^{0}$.`]), ...number(1), worked: `Divide by $${b}$ each time: $${b} \\div ${b} = 1$, so $${b}^{0} = 1$`, diagram: table(['Power', 'Value'], e.map(i => [label(b, i), i ? b ** i : Q])) };
        },
        function countOnes(rng) {
            const k = ri(rng, 2, 5), list = someOnes(rng, 8, k), ones = list.filter(p => p.v === 1);
            return { clue: rc(rng, ['How many of the numbers on this spinner are equal to $1$?', 'How many sectors of this spinner have a value of $1$?']), ...number(k), worked: `Any number except $0$ to the power of $0$ is $1$: ${andList(ones.map(p => p.tex))}, so there are $${k}$`, diagram: spinner(list.map(p => p.s)) };
        },
        function strip(rng) {
            const l = ri(rng, 2, 4), b = ri(rng, 2, 9);
            return { clue: rc(rng, ['What is the area of this rectangle?', 'One side of this rectangle is written as a power. Find its area.']), ...number(l, ' cm²'), worked: `$${b}^{0} = 1$, so the area is $${l} \\times 1 = ${l}$ cm²`, diagram: straight('R', { W: l, H: 1 }, 'cm', [0, 1], { 1: `${label(b, 0)} cm` }) };
        },
        function atStart(rng) {
            const what = rc(rng, ['cells', 'bacteria']);
            const h = ri(rng, 0, 2);
            return h ? { clue: `There are $2^{n}$ ${what} after $n$ hours. Which column shows $2^{${h}}$?`, ...word(`${h} h`), worked: `$2^{${h}}$ is the number after $${h}$ ${h === 1 ? 'hour' : 'hours'}, $${2 ** h}$`, diagram: categoryGraph(cap(what), ['0 h', '1 h', '2 h', '3 h', '4 h'], [1, 2, 4, 8, 16]) }
                : { clue: rc(rng, [`There are $2^{n}$ ${what} after $n$ hours. What does the graph show for $2^{0}$?`, `The graph shows that there are $2^{n}$ ${what} after $n$ hours. Use the first column to find $2^{0}$.`]), ...number(1), worked: 'After $0$ hours the column shows $1$, so $2^{0} = 1$', diagram: categoryGraph(cap(what), ['0 h', '1 h', '2 h', '3 h', '4 h'], [1, 2, 4, 8, 16]) };
        },
        function machineZero(rng) {
            const b = ri(rng, 2, 12), k = ri(rng, 2, 12), times = rng() < 0.6;
            return { clue: rc(rng, ['What number comes out of this machine?', 'A power goes into this machine. What number comes out?']), ...number(times ? k : 1 + k), worked: `$${b}^{0} = 1$, and $1 ${times ? '\\times' : '+'} ${k} = ${times ? k : 1 + k}$`, diagram: machine(label(b, 0), [`${times ? '×' : '+'} ${k}`]) };
        },
        function treeOne(rng) {
            const list = someOnes(rng, 4, 1), i = list.findIndex(p => p.v === 1);
            return { clue: rc(rng, ['Which power in the table is equal to $1$?', 'One of the powers in this table has a value of $1$. Which one?']), answer: `${list[i].tex.replace(/[{}]/g, '')}`, answerDisplay: `$${list[i].tex}$`, worked: `Any number except $0$ to the power of $0$ is $1$, so it is $${list[i].tex}$`, diagram: table(['A', 'B', 'C', 'D'], [list.map(p => p.s)]) };
        },
    ],
    Medium: [
        function chanceOne(rng) {
            const n = rc(rng, [6, 8, 10]), k = ri(rng, 2, n - 3), list = someOnes(rng, n, Math.min(k, 7)), ones = list.filter(p => p.v === 1).length;
            return { clue: rc(rng, ['What is the probability that this spinner stops on a number equal to $1$?', 'The spinner is spun once. Find the probability that the power it stops on has a value of $1$.']), ...fraction(ones, n), worked: `The powers with an index of $0$ are equal to $1$. There are $${ones}$ of them out of $${n}$, so the probability is ${chance(ones, n)}`, diagram: spinner(list.map(p => p.s)) };
        },
        function flatBox(rng) {
            const [a, e, c, b] = [rc(rng, [2, 2, 3]), ri(rng, 1, 2), ri(rng, 2, 3), ri(rng, 4, 9)], d = [a ** e, c, 1];
            return d[0] < 5 && d[0] !== c ? { clue: rc(rng, ['What is the volume of this box?', 'Some of the edges of this box are written as powers. Find its volume.']), ...number(d[0] * c, ' cm³'), worked: `$${pow(a, e)} = ${d[0]}$ and $${b}^{0} = 1$, so the volume is $${d[0]} \\times ${c} \\times 1 = ${d[0] * c}$ cm³`, diagram: box(...d, { l: `${label(a, e)} cm`, w: `${c} cm`, h: `${label(b, 0)} cm` }) } : null;
        },
        function firstValue(rng) {
            const S = rc(rng, STARTS), b = rc(rng, S.by), k = ri(rng, 2, 12), y = range(0, 3).map(i => k * b ** i);
            return y[3] < 1000 ? { clue: `${S.says(k, b)} ${rc(rng, [`How many ${S.of} are there at the start, when $n = 0$?`, 'What number is missing from the table?'])}`, ...number(k), worked: `$${k} \\times ${b}^{0} = ${k} \\times 1 = ${k}$`, diagram: table([S.each, 0, 1, 2, 3], [[cap(S.of), Q, y[1], y[2], y[3]]]) } : null;
        },
        function aroundRect(rng) {
            const a = rc(rng, [[2, 2], [3, 1], [2, 1], [4, 1]]), b = ri(rng, 2, 9), L = a[0] ** a[1], k = 1;
            return b !== a[0] ? { clue: rc(rng, ['What is the perimeter of this rectangle?', 'The sides of this rectangle are written as powers. Find its perimeter.']), ...number(2 * (L + k), ' cm'), worked: `$${pow(...a)} = ${L}$ and $${b}^{0} = 1$, so the perimeter is $2 \\times (${L} + 1) = ${2 * (L + 1)}$ cm`, diagram: straight('R', { W: L, H: 1 }, 'cm', [0, 1], { 0: `${label(...a)} cm`, 1: `${label(b, 0)} cm` }) } : null;
        },
        function machineTwo(rng) {
            const b = ri(rng, 2, 12), k = ri(rng, 2, 9), c = ri(rng, 2, 12), plus = rng() < 0.5;
            const v = plus ? k + c : (1 + c) * k;
            return { clue: rc(rng, ['What number comes out of this machine?', 'A power goes into this machine. Follow the steps to find what comes out.']), ...number(v), worked: plus ? `$${b}^{0} = 1$, so $1 \\times ${k} + ${c} = ${v}$` : `$${b}^{0} = 1$, so $(1 + ${c}) \\times ${k} = ${v}$`, diagram: machine(label(b, 0), plus ? [`× ${k}`, `+ ${c}`] : [`+ ${c}`, `× ${k}`]) };
        },
        function totalOf(rng) {
            const b = ri(rng, 2, 5), n = ri(rng, 2, b < 4 ? 4 : 3), t = range(0, n).map(i => b ** i);
            return { clue: rc(rng, ['Find the missing value, then add all of the values in the table.', 'What is the total of all the values in this table, including the missing one?']), ...number(sum(t)), worked: `$${b}^{0} = 1$, so the total is $${t.join(' + ')} = ${sum(t)}$`, diagram: table(['Power', ...range(0, n).map(i => label(b, i))], [['Value', ...t.map((v, i) => (i ? v : Q))]]) };
        },
    ],
    Hard: [
        function wrongRow(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), d = ri(rng, 2, 9), e = ri(rng, 2, 9);
            const rows = [[`${a} × ${label(b, 0)}`, a, 1, `${a} \\times ${b}^{0}`, `${b}^{0} = 1$, so $${a} \\times 1 = ${a}`, `the index applies only to $${b}$`], [`(${c} × ${d})${'⁰'}`, 1, c, `(${c} \\times ${d})^{0}`, `(${c} \\times ${d})^{0} = ${c * d}^{0} = 1`, 'the index applies to the whole bracket'], [`${label(d, 0)} + ${label(e, 0)}`, 2, 1, `${d}^{0} + ${e}^{0}`, `${d}^{0} + ${e}^{0} = 1 + 1 = 2`, 'each power is $1$, and they are added'], [`${label(c, 2)} + ${label(a, 0)}`, c * c + 1, c * c, `${pow(c, 2)} + ${a}^{0}`, `${pow(c, 2)} + ${a}^{0} = ${c * c} + 1 = ${c * c + 1}`, `$${a}^{0}$ is $1$, not $0$`]];
            const i = ri(rng, 0, 3), [, right, wrong, tex, why, short] = rows[i];
            return new Set([a, b, c, d, e]).size === 5 ? { clue: rc(rng, ['One value in this table is wrong. Which expression is it, and what should its value be?', 'Find the mistake in this table and correct it.']), answer: `${tex.replace(/[{}]/g, '').replace(/\\times/g, '×')} = ${right}`, answerDisplay: `$${tex} = ${right}$, not $${wrong}$ (${short})`, worked: `$${why}$`, diagram: table(['Expression', 'Value'], rows.map(([s, v, w], j) => [s, j === i ? w : v])) } : null;
        },
        function backToStart(rng) {
            const S = rc(rng, STARTS), b = rc(rng, S.by), k = ri(rng, 2, 15), y = range(0, 4).map(i => k * b ** i), from = b === 2 ? ri(rng, 2, 3) : 2;
            return y[from + 1] < 1300 ? { clue: rc(rng, [`The number of ${S.of} is multiplied by the same amount each ${S.each.toLowerCase()}. How many were there at ${S.each.toLowerCase()} $0$?`, `Each ${S.each.toLowerCase()}, the number of ${S.of} is multiplied by the same number. Work backwards to find the number at ${S.each.toLowerCase()} $0$.`]), ...number(k), worked: `$${y[from + 1]} \\div ${y[from]} = ${b}$, so divide by $${b}$ each time: $${y.slice(0, from + 1).reverse().join(', ')}$. There were $${k}$`, diagram: table([S.each, 0, ...range(from, from + 1)], [[cap(S.of), Q, y[from], y[from + 1]]]) } : null;
        },
        function unknownIndex(rng) {
            const b = ri(rng, 2, 9), n = rc(rng, [0, 0, 1, 2]), w = b ** n, l = ri(rng, 2, 20), area = rng() < 0.5, d = straight('R', { W: l, H: w }, 'cm', [0, 1], { 1: `${b}ⁿ cm` });
            return l > w && l / w <= 5 && l !== b ? { clue: `The ${area ? 'area' : 'perimeter'} of this rectangle is $${area ? l * w : 2 * (l + w)}$ ${area ? 'cm²' : 'cm'}. ${rc(rng, ['What is the value of $n$?', 'Find the value of $n$.'])}`, answer: String(n), answerDisplay: `$n = ${n}$`, worked: area ? `$${l * w} \\div ${l} = ${w}$, so $${b}^{n} = ${w}$ and $n = ${n}$` : `Half of the perimeter is $${l + w}$, and $${l + w} - ${l} = ${w}$. So $${b}^{n} = ${w}$ and $n = ${n}$`, diagram: d } : null;
        },
        function meanOf(rng) {
            const n = rc(rng, [4, 5]), list = someOnes(rng, n, ri(rng, 1, 2)), t = sum(list.map(p => p.v));
            return t % n === 0 && t > n ? { clue: rc(rng, ['Find the mean of the numbers on this spinner.', 'Work out each power on the spinner. What is the mean of the values?']), ...number(t / n), worked: `$${list.map(p => p.v).join(' + ')} = ${t}$, and $${t} \\div ${n} = ${t / n}$`, diagram: spinner(list.map(p => p.s)) } : null;
        },
        function joinedSquares(rng) {
            const [c, e] = rc(rng, [[2, 2], [2, 2], [3, 1], [5, 1], [2, 1]]), s = c ** e, b = ri(rng, 2, 9), area = rng() < 0.5, v = area ? s * s + 1 : 4 * s + 2;
            return b !== c ? { clue: area ? rc(rng, ['A small square is joined to a larger one. What is the total area?', 'This shape is made from two squares. Find its area.']) : rc(rng, ['A small square is joined to a larger one. What is the perimeter of the whole shape?', 'This shape is made from two squares. Find its perimeter.']), ...number(v, area ? ' cm²' : ' cm'), worked: `$${pow(c, e)} = ${s}$ and $${b}^{0} = 1$. ${area ? `The area is $${s} \\times ${s} + 1 \\times 1 = ${v}$ cm²` : `Going around the outside: $${s + 1} + 1 + 1 + ${s - 1} + ${s} + ${s} = ${v}$ cm`}`, diagram: twoSquares(s, 1, 'cm', { sides: [{ i: 5, s: `${label(c, e)} cm` }, { i: 1, s: `${label(b, 0)} cm` }] }) } : null;
        },
        function oddsOf(rng) {
            const list = someOnes(rng, 8, ri(rng, 1, 3)), top = rc(rng, [5, 6, 8, 10]), good = list.filter(p => p.v < top);
            return good.length > 2 && good.length < 7 && list.every(p => p.v !== top) && good.some(p => p.v > 1) ? { clue: rc(rng, [`What is the probability that this spinner stops on a number less than $${top}$?`, `The spinner is spun once. Find the probability that the value of the power is less than $${top}$.`]), ...fraction(good.length, 8), worked: `The values are ${andList(list.map(p => p.v))}. $${good.length}$ of the $8$ are less than $${top}$, so the probability is ${chance(good.length, 8)}`, diagram: spinner(list.map(p => p.s)) } : null;
        },
        function machineIndex(rng) {
            const b = ri(rng, 2, 9), n = rc(rng, [0, 0, 1, 2, 3]), k = ri(rng, 2, 9), c = ri(rng, 2, 12), v = b ** n, out = k * v + c;
            return v < 130 && b !== k ? { clue: rc(rng, ['Work backwards to find the value of $n$.', 'What value of $n$ gives this number out of the machine?']), answer: String(n), answerDisplay: `$n = ${n}$`, worked: `$${out} - ${c} = ${k * v}$, and $${k * v} \\div ${k} = ${v}$. So $${b}^{n} = ${v}$ and $n = ${n}$`, diagram: machine(`${b}ⁿ`, [`× ${k}`, `+ ${c}`], String(out)) } : null;
        },
    ],
};

const from = (tables) => (rng, diff) => { const kind = rc(rng, tables[diff]), q = attempt(() => kind(rng)); return q && { ...q, exact: true }; };
const variant = (tables) => ({ fn: from(tables), exclusive: false });

export const EXAM_OPS = { 'Indices': { 'indices-evaluate': variant(EVALUATE), 'roots': variant(ROOTS), 'indices-zero': variant(ZERO) } };
