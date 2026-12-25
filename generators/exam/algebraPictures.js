// generators/exam/algebraPictures.js — algebra read from a drawing, and algebra inside other topics
// (Algebra, Stage 4, MA4-ALG-C-01; expand-simplify also in Stage 5). Extra variants of:
//   word-expression — joined rods, function machines, perimeters, angles, a corner cut from a rectangle
//   substitution    — machines and tables of values, perimeters, angles, areas and volumes at a value of x
//   like-terms      — perimeters, bar models, addition pyramids, a side or an angle to find
//   multiply-terms  — areas, tiles, volumes, and the side of a shape from its area
//   expand-simplify — area models, machines, perimeters and areas written without brackets
//   factorise-hcf   — the height of an area model, the side of a shape from its area or perimeter
// Every shape is drawn to scale for some value of its letters.

import { ri, rc, rcFresh, gcd } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { degrees, number } from '../shared/answers.js';
import { polyTex } from '../shared/algebra.js';
import { closesUp, holed, leaning, polygonShape, straight } from '../shared/compoundShapes.js';

const attempt = firstOf(400);
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ── Expressions ──────────────────────────────────────────────────────────────
// An expression is its coefficients by power: { 'x^2': 3, x: 2, '': 5 } is 3x² + 2x + 5.
const degree = (v) => [...v.matchAll(/[a-z](?:\^(\d))?/g)].reduce((t, m) => t + Number(m[1] || 1), 0);
const terms = (e) => Object.entries(e).filter(([, c]) => c).map(([v, c]) => ({ v, c }))
    .sort((p, q) => degree(q.v) - degree(p.v) || (p.v < q.v ? -1 : 1));
const tex = (e) => polyTex(terms(e)) || '0';
/** The expression as a drawing writes it: 3x² − 2x. */
const say = (e) => tex(e).replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/-/g, '−');
const plus = (...list) => list.reduce((out, e) => { for (const [v, c] of Object.entries(e)) out[v] = (out[v] || 0) + c; return out; }, {});
const by = (e, k) => Object.fromEntries(Object.entries(e).map(([v, c]) => [v, c * k]));
const less = (a, b) => plus(a, by(b, -1));
/** What the expression is worth when its letters have the values in `at`. */
const worth = (e, at) => Object.entries(e).reduce((t, [v, c]) => t + c * [...v.matchAll(/([a-z])(?:\^(\d))?/g)].reduce((p, m) => p * at[m[1]] ** Number(m[2] || 1), 1), 0);
const expr = (e) => ({ answer: tex(e).replace(/\^2/g, '²').replace(/\^3/g, '³'), answerDisplay: `$${tex(e)}$` });
/** An answer written in LaTeX that is not a plain sum of terms, such as 3(x + 2). */
const written = (s) => ({ answer: s.replace(/\\frac\{(.+?)\}\{(.+?)\}/, (_, a, b) => `${/ /.test(a) ? `(${a})` : a}/${b}`).replace(/\^2/g, '²'), answerDisplay: `$${s}$` });
const many = (e) => terms(e).length > 1;
const inBr = (e) => (many(e) ? `(${tex(e)})` : tex(e));
/** A length for a drawing with its unit: x cm, (x + 3) cm. */
const long = (e, u) => `${many(e) ? `(${say(e)})` : say(e)} ${u}`;
/** An angle for a drawing; the degree sign is put on by the drawing. */
const turn = (e) => (many(e) ? `(${say(e)})` : say(e));
const signed = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
const op = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);

// Letters: none that is also the unit (m) or looks like a 1 or a 0.
const LETTERS = ['x', 'a', 'n', 'y', 'k', 'p', 'w', 't'];
const letter = (rng) => rcFresh(rng, LETTERS, 'algebra letter');
const PAIRS = [['x', 'y'], ['a', 'b'], ['p', 'q'], ['k', 'n'], ['b', 'h'], ['c', 'd']];
const pair = (rng) => rcFresh(rng, PAIRS, 'algebra letters');

// ── Drawings ─────────────────────────────────────────────────────────────────
const given = (d) => ({ ...d, given: true });
const inScale = (sides, most = 3.2) => Math.min(...sides) > 0 && Math.max(...sides) / Math.min(...sides) <= most;
/** A rectangle with a rectangular hole, the hole's measurements beside it in the shaded part. */
const frame = (d, [W, H, w, h]) => {
    const shape = holed(d, '', { w, h });
    return given({ ...shape, sides: [{ i: 0, s: W }, { i: 1, s: H }], lines: w ? shape.lines.map(l => ({ ...l, a: l.b, b: l.a })) : [] });
};
/** A rectangle whose sides are expressions, drawn for the values in `at`; never so close to a square that it looks like one. */
const rectangle = (W, H, at, name = say) => {
    const [w, h] = [worth(W, at), worth(H, at)];
    return inScale([w, h], 2.8) && Math.max(w, h) >= 1.15 * Math.min(w, h) ? given(straight('R', { W: w, H: h }, '', [0, 1], { 0: name(W), 1: name(H) })) : null;
};
/** A polygon whose sides are expressions; null if they do not make a clear shape. */
const polygon = (sides, at, { name = say, hide, equal } = {}) => {
    const len = sides.map(s => worth(s, at));
    if (!inScale(len, len.length === 3 ? 2 : 2.6)) return null;
    if (len.length === 3) {
        const [a, b, c] = [...len].sort((p, q) => p - q);
        if (a + b < 1.25 * c) return null;
    } else if (!closesUp(len)) return null;
    const d = polygonShape(len, '', { names: Object.fromEntries(sides.map((s, i) => [i, i === hide ? '?' : name(s)])) });
    return given({ ...d, ...(equal ? { equal } : { equal: [] }) });
};
const bar = (parts, total) => ({ type: 'divided-bar', essential: true, given: true, parts, total });
const machine = (input, steps, output = '?') => ({ type: 'machine', essential: true, input, steps, output });
const pyramid = (rows) => ({ type: 'number-pyramid', essential: true, rows });
const oneRow = (height, cols, cells) => ({ type: 'area-model', essential: true, cols, rows: [height], cells: [cells] });
const box = (l, w, h, at) => {
    const dims = { l: worth(l, at), w: worth(w, at), h: worth(h, at) };
    return inScale(Object.values(dims), 3.2) ? { type: 'solid', kind: 'prism', essential: true, hint: false, dims, names: { l: say(l), w: say(w), h: say(h) } } : null;
};

// ── Expression from words (here, from a drawing) ─────────────────────────────
const WRITE = 'Write an algebraic expression for';
const words = {
    Easy: [
        function joined(rng) {
            const v = letter(rng), c = ri(rng, 3, 15), t = ri(rng, 4, 12), first = rng() < 0.5;
            if (!inScale([c, t], 2.5)) return null;
            const parts = [{ share: t, s: `${v} cm` }, { share: c, s: `${c} cm` }];
            return {
                clue: rc(rng, [`Two rods are joined end to end. ${WRITE} their total length.`, `${WRITE} the length of the whole bar.`, 'Two pieces of wood are laid end to end. What is their total length, as an expression?']),
                answer: `${v} + ${c}`, answerDisplay: `$(${v} + ${c})$ cm`, worked: `Add the two lengths: $${v} + ${c}$.`, diagram: bar(first ? parts : parts.reverse(), '?'),
            };
        },
        function cutOff(rng) {
            const v = letter(rng), L = rc(rng, [10, 12, 15, 18, 20, 24, 25, 30]), t = ri(rng, Math.ceil(L * 0.3), Math.floor(L * 0.7));
            return {
                clue: rc(rng, [`A rope $${L}$ m long is cut into two pieces. ${WRITE} the length marked ?.`, `Part of a $${L}$ m track is $${v}$ m long. ${WRITE} the length of the rest.`]),
                answer: `${L} - ${v}`, answerDisplay: `$(${L} - ${v})$ m`, worked: `Take the known piece from the whole: $${L} - ${v}$.`,
                diagram: bar([{ share: t, s: `${v} m` }, { share: L - t, s: '?' }], `${L} m`),
            };
        },
        function equalPieces(rng) {
            const v = letter(rng), n = ri(rng, 3, 8);
            return {
                clue: rc(rng, [`A ribbon is cut into $${n}$ equal pieces. ${WRITE} the length of each piece.`, `The bar is $${v}$ cm long and has $${n}$ equal parts. ${WRITE} the length of one part.`]),
                answer: `${v}/${n}`, answerDisplay: `$\\frac{${v}}{${n}}$ cm`, worked: `Share the whole length equally: $${v} \\div ${n} = \\frac{${v}}{${n}}$.`,
                diagram: bar(range(n).map(i => ({ share: 1, s: i ? '' : '?' })), `${v} cm`),
            };
        },
        function copies(rng) {
            const v = letter(rng), n = ri(rng, 3, 7);
            return {
                clue: rc(rng, [`Each part of this bar has the same length. ${WRITE} the total length.`, `A fence is made from $${n}$ panels of equal length. ${WRITE} the length of the fence.`]),
                answer: `${n}${v}`, answerDisplay: `$${n}${v}$ m`, worked: `There are $${n}$ equal lengths of $${v}$: $${n} \\times ${v} = ${n}${v}$.`,
                diagram: bar(range(n).map(() => ({ share: 1, s: `${v} m` })), '?'),
            };
        },
        function machineOne(rng) {
            const v = letter(rng), c = ri(rng, 2, 12), kind = ri(rng, 0, 3);
            const step = [`+ ${c}`, `− ${c}`, `× ${c}`, `÷ ${c}`][kind], out = [`${v} + ${c}`, `${v} - ${c}`, `${c}${v}`, `\\frac{${v}}{${c}}`][kind];
            return {
                clue: rc(rng, [`${WRITE} the output of this function machine.`, `The input of this function machine is $${v}$. What is the output?`, `The number $${v}$ goes into this machine. ${WRITE} the number that comes out.`]),
                ...written(out), worked: `The machine ${['adds', 'subtracts', 'multiplies by', 'divides by'][kind]} $${c}$: $${out}$.`, diagram: machine(v, [step]),
            };
        },
    ],
    Medium: [
        function machineTwo(rng) {
            const v = letter(rng), a = ri(rng, 2, 9), c = ri(rng, 1, 12) * (rng() < 0.5 ? 1 : -1), share = rng() < 0.35;
            const first = share ? `\\frac{${v}}{${a}}` : `${a}${v}`, out = `${first} ${signed(c)}`;
            return {
                clue: rc(rng, [`${WRITE} the output of this function machine.`, `The input of this two-step machine is $${v}$. What is the output?`, `The number $${v}$ goes through both parts of this machine. ${WRITE} the result.`]),
                ...written(out), worked: `After the first box it is $${first}$, then ${c < 0 ? `take away $${-c}$` : `add $${c}$`}: $${out}$.`,
                diagram: machine(v, [`${share ? '÷' : '×'} ${a}`, op(c)]),
            };
        },
        function around(rng) {
            const v = letter(rng), c = ri(rng, 3, 14), t = ri(rng, 4, 14), P = { [v]: 2, '': 2 * c };
            const d = rng() < 0.5 ? rectangle({ [v]: 1 }, { '': c }, { [v]: t }) : rectangle({ '': c }, { [v]: 1 }, { [v]: t });
            return d && {
                clue: rc(rng, [`${WRITE} the perimeter of this rectangle.`, 'A rectangle has the side lengths shown. What is its perimeter, as an expression?', 'Find an expression for the distance around this rectangle.']),
                ...expr(P), worked: `Two sides of $${v}$ and two of $${c}$: $2 \\times ${v} + 2 \\times ${c} = ${tex(P)}$.`, diagram: d,
            };
        },
        function twoEqualSides(rng) {
            const v = letter(rng), c = ri(rng, 4, 15), t = ri(rng, 5, 14), twice = rng() < 0.6;
            const E = twice ? { [v]: 1 } : { '': c }, base = twice ? { '': c } : { [v]: 1 }, P = plus(base, E, E);
            const d = polygon([base, E, E], { [v]: t }, { equal: [1, 2] });
            if (!d) return null;
            d.sides = d.sides.filter(s => s.i !== 2);
            return {
                clue: rc(rng, [`${WRITE} the perimeter of this isosceles triangle.`, 'The marked sides of this triangle are equal. What is its perimeter, as an expression?']),
                ...expr(P), worked: `The two marked sides are both $${tex(E)}$: $${tex(base)} + 2 \\times ${tex(E)} = ${tex(P)}$.`, diagram: d,
            };
        },
        function whatIsLeft(rng) {
            const v = letter(rng), n = ri(rng, 2, 4), t = ri(rng, 3, 8), rest = ri(rng, 4, 14), L = n * t + rest;
            if (!inScale([t, rest], 3)) return null;
            return {
                clue: rc(rng, [`${WRITE} the length marked ?.`, `Pieces $${v}$ cm long are cut from a $${L}$ cm strip. ${WRITE} the length left over.`]),
                answer: `${L} - ${n}${v}`, answerDisplay: `$(${L} - ${n}${v})$ cm`, worked: `The $${n}$ equal pieces take up $${n}${v}$, which leaves $${L} - ${n}${v}$.`,
                diagram: bar([...range(n).map(() => ({ share: t, s: `${v} cm` })), { share: rest, s: '?' }], `${L} cm`),
            };
        },
        function onALine(rng) {
            const v = letter(rng), a = ri(rng, 35, 145), k = rc(rng, [1, 1, 2, 3]);
            if (a % k) return null;
            const E = { [v]: k };
            return {
                clue: rc(rng, [`${WRITE} the size of the angle marked ?.`, 'Two angles sit on a straight line. What is the size of the angle marked ?, as an expression?']),
                answer: `180 - ${tex(E)}`, answerDisplay: `$(180 - ${tex(E)})$°`, worked: `Angles on a straight line add to $180$°, so the other angle is $180 - ${tex(E)}$.`,
                diagram: { type: 'straight-line-angles', essential: true, a, labels: [say(E), '?'] },
            };
        },
    ],
    Hard: [
        function machineBracket(rng) {
            const v = letter(rng), c = ri(rng, 1, 12) * (rng() < 0.6 ? 1 : -1), k = ri(rng, 2, 9), share = rng() < 0.45, inside = `${v} ${signed(c)}`;
            const out = share ? `\\frac{${inside}}{${k}}` : `${k}(${inside})`;
            return {
                clue: rc(rng, [`${WRITE} the output of this function machine.`, `The input of this machine is $${v}$. What comes out? Use {{constraint:brackets or a fraction}} where you need to.`, `${WRITE} what this machine does to the number $${v}$.`]),
                ...written(out), worked: `After the first box it is $${inside}$. All of that is ${share ? 'divided' : 'multiplied'} by $${k}$: $${out}$.`,
                diagram: machine(v, [op(c), `${share ? '÷' : '×'} ${k}`]),
            };
        },
        function thirdAngle(rng) {
            const v = letter(rng), t = ri(rng, 20, 70), [p, q] = rc(rng, [[1, 1], [1, 2], [2, 2], [1, 3]]), c = rng() < 0.4 ? 0 : 10 * ri(rng, 1, 4);
            const A = { [v]: p }, B = { [v]: q, '': c }, a = [worth(A, { [v]: t }), worth(B, { [v]: t })], last = 180 - a[0] - a[1];
            if (Math.min(...a, last) < 35 || Math.max(...a, last) > 100) return null;
            const out = `${180 - c} - ${p + q}${v}`;
            return {
                clue: rc(rng, [`${WRITE} the size of the angle marked ?, in {{constraint:simplest form}}.`, 'Two angles of a triangle are given in terms of a pronumeral. What is the third angle, in {{constraint:simplest form}}?']),
                answer: out, answerDisplay: `$(${out})$°`,
                worked: `The angles add to $180$°: $180 - ${tex(A)} - ${inBr(B)} = ${out}$.`,
                diagram: { type: 'triangle-angles', essential: true, a1: a[0], a2: a[1], a3: last, labels: [turn(A), turn(B), '?'] },
            };
        },
        function holeInside(rng) {
            const v = letter(rng), H = ri(rng, 6, 12), t = ri(rng, H, 2 * H), w = ri(rng, 2, 6), h = ri(rng, 2, 6);
            if (w > 0.5 * t || h > 0.6 * H || w * h < 6) return null;
            const E = { [v]: H, '': -w * h };
            return {
                clue: rc(rng, [`A rectangular hole is cut from a rectangle. ${WRITE} the shaded area.`, `${WRITE} the area of the frame.`]),
                ...expr(E), worked: `Take the hole from the whole rectangle: $${H} \\times ${v} - ${w} \\times ${h} = ${tex(E)}$.`,
                diagram: frame({ W: t, H, w, h }, [v, H, w, h].map(String)),
            };
        },
        function squareCorner(rng) {
            const v = letter(rng), W = ri(rng, 9, 16), H = ri(rng, 7, 12), t = ri(rng, 3, 6);
            if (t > 0.55 * H || t > 0.5 * W || W <= H) return null;
            const E = `${W * H} - ${v}^2`;
            return {
                clue: rc(rng, [`A square is cut from the corner of a rectangle. ${WRITE} the area that is left.`, `${WRITE} the area of this shape. The piece cut from the corner was a square.`]),
                ...written(E), worked: `The whole rectangle is $${W} \\times ${H} = ${W * H}$ and the square is $${v}^2$, so $${E}$ is left.`,
                diagram: given(straight('L', { W, H, p: t, q: t }, '', [0, 5, 2], { 0: String(W), 5: String(H), 2: v })),
            };
        },
        function outsideOnly(rng) {
            const v = letter(rng), H = ri(rng, 6, 14), t = ri(rng, 7, 18);
            if (!inScale([t, H], 1.9)) return null;
            const p = Math.round(t * 0.45), q = Math.round(H * 0.45), P = { [v]: 2, '': 2 * H }, kind = rc(rng, ['L', 'T']);
            const d = kind === 'L' ? straight('L', { W: t, H, p, q }, '', [0, 5], { 0: v, 5: String(H) })
                : { ...straight('T', { W: t, H, p, q, a: (t - p) / 2 }, '', [6], { 6: v }), dims: [{ a: [t, 0], b: [t, H], s: String(H), off: -14 }] };
            return {
                clue: rc(rng, [`All the corners of this shape are right angles. ${WRITE} its perimeter.`, `${WRITE} the perimeter of this shape. Every corner is a right angle.`]),
                ...expr(P), worked: `The steps move out to make a $${v}$ by $${H}$ rectangle: $2 \\times ${v} + 2 \\times ${H} = ${tex(P)}$.`, diagram: given(d),
            };
        },
    ],
};

// ── Substitution ─────────────────────────────────────────────────────────────
const table = (v, xs, E, gap) => ({ type: 'table', essential: true, head: [v, ...xs.map(x => (x < 0 ? `−${-x}` : String(x)))], rows: [[say(E), ...xs.map((x, i) => (i === gap ? { q: true } : String(worth(E, { [v]: x })).replace('-', '−')))]] });
const swapIn = (E, v, x) => terms(E).map(({ c, v: p }, i) => {
    const sign = c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '', k = Math.abs(c);
    if (!p) return sign + k;
    const value = x < 0 || p.includes('^') ? `(${x})` : String(x), power = p.replace(v, value);
    return sign + (k === 1 ? power : `${k} \\times ${power}`);
}).join('');
const at = {
    Easy: [
        function machineAt(rng) {
            const v = letter(rng), E = { [v]: ri(rng, 2, 9), '': ri(rng, -9, 12) }, x = ri(rng, 2, 10), y = worth(E, { [v]: x });
            if (!E[''] || y < 0) return null;
            return {
                clue: rc(rng, [`Find the output of this machine when $${v} = ${x}$.`, `The machine works out $${tex(E)}$. What comes out when $${v} = ${x}$ goes in?`]),
                ...number(y), worked: `$${swapIn(E, v, x)} = ${y}$`, diagram: machine(`${v} = ${x}`, [say(E)]),
            };
        },
        function tableAt(rng) {
            const v = letter(rng), E = { [v]: ri(rng, 2, 9), '': ri(rng, -4, 12) }, from = ri(rng, 1, 3), xs = range(5).map(i => from + i), gap = ri(rng, 1, 4), y = worth(E, { [v]: xs[gap] });
            if (!E[''] || worth(E, { [v]: from }) < 0) return null;
            return {
                clue: rc(rng, ['Find the missing number in this table of values.', `The table shows values of $${tex(E)}$. What number is missing?`]),
                ...number(y), worked: `When $${v} = ${xs[gap]}$, $${tex(E)} = ${swapIn(E, v, xs[gap])} = ${y}$.`, diagram: table(v, xs, E, gap),
            };
        },
        function aroundAt(rng) {
            const v = letter(rng), c = ri(rng, 3, 15), x = ri(rng, 3, 15), P = 2 * (x + c), d = rectangle({ [v]: 1 }, { '': c }, { [v]: x }, (e) => long(e, 'cm'));
            return d && x !== c && {
                clue: rc(rng, [`Find the perimeter of this rectangle when $${v} = ${x}$.`, `If $${v} = ${x}$, what is the perimeter of the rectangle?`]),
                ...number(P, ' cm'), worked: `$2 \\times ${x} + 2 \\times ${c} = ${P}$ cm`, diagram: d,
            };
        },
        function regularAt(rng) {
            const v = letter(rng), n = ri(rng, 3, 8), x = ri(rng, 3, 12), name = { 3: 'equilateral triangle', 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 8: 'regular octagon' }[n];
            if (!name) return null;
            const d = given(polygonShape(range(n).map(() => x), '', { show: [0], names: { 0: `${v} cm` } }));
            return {
                clue: rc(rng, [`The perimeter of this ${name} is given by $P = ${n}${v}$. Find $P$ when $${v} = ${x}$.`, `Find the perimeter of this ${name} when $${v} = ${x}$.`]),
                ...number(n * x, ' cm'), worked: `There are $${n}$ equal sides: $${n} \\times ${x} = ${n * x}$ cm`, diagram: d,
            };
        },
    ],
    Medium: [
        function aroundExpressions(rng) {
            const v = letter(rng), x = ri(rng, 3, 9), S = range(3).map(() => ({ [v]: ri(rng, 1, 3), '': ri(rng, -3, 7) })), L = S.map(s => worth(s, { [v]: x }));
            if (new Set(S.map(s => tex(s))).size < 3 || S.filter(many).length < 2 || S.some(s => s[v] < 2 && s[''] < 0 && x + s[''] < 3)) return null;
            const d = polygon(S, { [v]: x }, { name: (e) => long(e, 'cm') }), P = L[0] + L[1] + L[2];
            return d && {
                clue: rc(rng, [`Find the perimeter of this triangle when $${v} = ${x}$.`, `If $${v} = ${x}$, how far is it around this triangle?`]),
                ...number(P, ' cm'), worked: `The sides are $${L[0]}$ cm, $${L[1]}$ cm and $${L[2]}$ cm: $${L.join(' + ')} = ${P}$ cm`, diagram: d,
            };
        },
        function otherAngleAt(rng) {
            const v = letter(rng), k = ri(rng, 2, 5), c = 5 * ri(rng, -4, 6), x = ri(rng, 10, 40), E = { [v]: k, '': c }, a = worth(E, { [v]: x });
            if (!c || a < 35 || a > 145 || a === 90) return null;
            return {
                clue: rc(rng, [`Find the size of the angle marked ? when $${v} = ${x}$.`, `Two angles sit on a straight line. If $${v} = ${x}$, find the size of the angle marked ?.`]),
                ...degrees(180 - a), worked: `$${swapIn(E, v, x)} = ${a}$, so the other angle is $180 - ${a} = ${180 - a}$°.`,
                diagram: { type: 'straight-line-angles', essential: true, a, labels: [turn(E), '?'] },
            };
        },
        function areaAt(rng) {
            const v = letter(rng), x = ri(rng, 3, 9), [W, H] = [{ [v]: ri(rng, 1, 3), '': ri(rng, 1, 6) }, rng() < 0.5 ? { [v]: 1 } : { [v]: 1, '': ri(rng, -2, 4) }];
            const [w, h] = [worth(W, { [v]: x }), worth(H, { [v]: x })], d = w > h && h > 1 && rectangle(W, H, { [v]: x }, (e) => long(e, 'cm'));
            return d && {
                clue: rc(rng, [`Find the area of this rectangle when $${v} = ${x}$.`, `If $${v} = ${x}$, what is the area of this rectangle?`]),
                ...number(w * h, ' cm²'), worked: `The sides are $${w}$ cm and $${h}$ cm: $${w} \\times ${h} = ${w * h}$ cm²`, diagram: d,
            };
        },
        function tableDown(rng) {
            const v = letter(rng), E = { [v]: -ri(rng, 1, 5), '': ri(rng, 5, 20) }, xs = [-2, -1, 0, 1, 2, 3], gap = rc(rng, [0, 1, 4, 5]), y = worth(E, { [v]: xs[gap] });
            const T = table(v, xs, {}, gap);
            const show = `${E['']} − ${E[v] === -1 ? '' : -E[v]}${v}`, sum = `${E['']} - ${E[v] === -1 ? '' : -E[v]}${v}`;
            T.rows = [[show, ...xs.map((n, i) => (i === gap ? { q: true } : String(worth(E, { [v]: n })).replace('-', '−')))]];
            const put = `${E['']} - ${E[v] === -1 ? '' : `${-E[v]} \\times `}${xs[gap] < 0 ? `(${xs[gap]})` : xs[gap]}`;
            return {
                clue: rc(rng, ['Find the missing number in this table of values.', `The table shows values of $${sum}$. What number is missing?`]),
                ...number(y), worked: `When $${v} = ${xs[gap]}$, $${sum} = ${put} = ${y}$.`, diagram: T,
            };
        },
    ],
    Hard: [
        function shadedAt(rng) {
            const v = letter(rng), x = ri(rng, 2, 5), W = { [v]: ri(rng, 2, 3), '': ri(rng, 1, 6) }, H = { [v]: 1, '': ri(rng, 3, 7) };
            const [w, h] = [worth(W, { [v]: x }), worth(H, { [v]: x })];
            if (w <= h || w > 2.4 * h || x > 0.55 * h) return null;
            const A = w * h - x * x;
            return {
                clue: rc(rng, [`A square with sides $${v}$ cm is cut from a rectangle. Find the shaded area when $${v} = ${x}$.`, `Find the shaded area when $${v} = ${x}$. The hole is a square with sides $${v}$ cm.`]),
                ...number(A, ' cm²'), worked: `The rectangle is $${w} \\times ${h} = ${w * h}$ cm² and the square is $${x}^2 = ${x * x}$ cm², so $${w * h} - ${x * x} = ${A}$ cm².`,
                diagram: frame({ W: w, H: h, w: x, h: x }, [long(W, 'cm'), long(H, 'cm')]),
            };
        },
        function trapeziumAt(rng) {
            const a = ri(rng, 5, 12), b = ri(rng, 9, 18), h = ri(rng, 4, 10);
            if (b < a + 3 || (a + b) * h % 2 || !inScale([b, h], 2.6)) return null;
            const s = (b - a) / 2, A = (a + b) * h / 2;
            return {
                clue: rc(rng, [`The area of a trapezium is $A = \\frac{h}{2}(a + b)$. Find $A$ when $a = ${a}$, $b = ${b}$ and $h = ${h}$.`, `Use $A = \\frac{h}{2}(a + b)$ to find the area of this trapezium when $a = ${a}$, $b = ${b}$ and $h = ${h}$.`]),
                ...number(A), worked: `$A = \\frac{${h}}{2} \\times (${a} + ${b}) = ${h / 2} \\times ${a + b} = ${A}$`,
                diagram: given({ type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b - s, h], [s, h]], sides: [{ i: 0, s: 'b' }, { i: 2, s: 'a' }], lines: [{ a: [b / 2, h], b: [b / 2, 0], s: 'h', dash: true, square: [b, 0] }] }),
            };
        },
        function twoLetterTable(rng) {
            const [p, q] = pair(rng), E = { [`${p}^2`]: rc(rng, [1, 1, 2]), [q]: rc(rng, [-3, -2, 2, 3, 4]) }, rows = range(4).map(() => [ri(rng, -5, 6), ri(rng, -4, 6)]), g = ri(rng, 1, 3);
            const y = rows.map(([a, b]) => worth(E, { [p]: a, [q]: b })), [a, b] = rows[g];
            if (a >= 0 && b >= 0 || !a || !b || new Set(rows.map(r => r[0])).size < 4 || Math.max(...y.map(Math.abs)) > 90) return null;
            const neg = (n) => String(n).replace('-', '−'), c = E[`${p}^2`], sq = `${c === 1 ? '' : `${c} \\times `}(${a})^2`, line = `${sq} ${E[q] < 0 ? '-' : '+'} ${Math.abs(E[q])} \\times ${b < 0 ? `(${b})` : b}`;
            const [s1, s2] = [c * a * a, E[q] * b];
            return {
                clue: rc(rng, ['Find the missing number in this table of values.', `The bottom row of the table shows values of $${tex(E)}$. What number is missing?`]),
                ...number(y[g]), worked: `When $${p} = ${a}$ and $${q} = ${b}$, $${line} = ${s1} ${signed(s2)} = ${y[g]}$.`,
                diagram: { type: 'table', essential: true, head: [p, ...rows.map(r => neg(r[0]))], rows: [[q, ...rows.map(r => neg(r[1]))], [say(E), ...y.map((n, i) => (i === g ? { q: true } : neg(n)))]] },
            };
        },
        function volumeAt(rng) {
            const v = letter(rng), x = ri(rng, 2, 6), L = { [v]: rc(rng, [1, 2]), '': ri(rng, 1, 5) }, W = { [v]: 1 }, H = { [v]: 1, '': ri(rng, -1, 3) }, V = [L, W, H].map(e => worth(e, { [v]: x }));
            const d = V[2] > 1 && V[0] > V[1] && box(L, W, H, { [v]: x }), out = V[0] * V[1] * V[2];
            return d && {
                clue: rc(rng, [`The sides of this rectangular prism are in centimetres. Find its volume when $${v} = ${x}$.`, `Find the volume of this box when $${v} = ${x}$. All lengths are in centimetres.`]),
                ...number(out, ' cm³'), worked: `The sides are $${V[0]}$, $${V[1]}$ and $${V[2]}$ cm: $${V.join(' \\times ')} = ${out}$ cm³`, diagram: d,
            };
        },
    ],
};

// ── Like terms ───────────────────────────────────────────────────────────────
const SIMPLEST = '{{constraint:simplest form}}';
const collect = {
    Easy: [
        function triangleRound(rng) {
            const v = letter(rng), k = range(3).map(() => ri(rng, 2, 9)), S = k.map(c => ({ [v]: c })), d = polygon(S, { [v]: 1 }), P = plus(...S);
            return d && {
                clue: rc(rng, [`Write the perimeter of this triangle in ${SIMPLEST}.`, 'Add the sides of this triangle. Simplify your answer.']),
                ...expr(P), worked: `$${S.map(tex).join(' + ')} = ${tex(P)}$`, diagram: d,
            };
        },
        function wholeBar(rng) {
            const v = letter(rng), n = ri(rng, 2, 3), k = range(n).map(() => ri(rng, 2, 9)), P = { [v]: k.reduce((x, y) => x + y, 0) };
            if (!inScale(k, 4) || new Set(k).size < 2) return null;
            return {
                clue: rc(rng, [`Write the total length of this bar in ${SIMPLEST}.`, `${n === 2 ? 'Two' : 'Three'} rods are joined end to end. Write their total length in ${SIMPLEST}.`]),
                ...expr(P), worked: `$${k.map(c => `${c}${v}`).join(' + ')} = ${tex(P)}$`, diagram: bar(k.map(c => ({ share: c, s: `${c}${v}` })), '?'),
            };
        },
        function barGap(rng) {
            const v = letter(rng), b = ri(rng, 2, 9), a = ri(rng, 2, 9), P = { [v]: a };
            if (!inScale([a, b], 4)) return null;
            const parts = [{ share: b, s: `${b}${v}` }, { share: a, s: '?' }];
            return {
                clue: rc(rng, [`Find the length marked ?, in ${SIMPLEST}.`, `One part of this bar is $${b}${v}$. Write the other part in ${SIMPLEST}.`]),
                ...expr(P), worked: `$${a + b}${v} - ${b}${v} = ${tex(P)}$`, diagram: bar(rng() < 0.5 ? parts : parts.reverse(), `${a + b}${v}`),
            };
        },
        function smallPyramid(rng) {
            const v = letter(rng), [a, b, c] = range(3).map(() => ri(rng, 1, 7)), top = a + 2 * b + c, find = rng() < 0.5, t = (n) => say({ [v]: n });
            if (new Set([a, b, c]).size < 2) return null;
            return find ? {
                clue: 'Each brick is the sum of the two bricks below it. Find the brick marked ?.',
                ...expr({ [v]: top }), worked: `The middle row is $${tex({ [v]: a + b })}$ and $${tex({ [v]: b + c })}$, so the top is $${tex({ [v]: top })}$.`, diagram: pyramid([['?'], [t(a + b), t(b + c)], [t(a), t(b), t(c)]]),
            } : {
                clue: rc(rng, ['In this pyramid, each brick is the sum of the two bricks below it. Find the term marked ?.', 'Add the two bricks below to get each brick in this pyramid. Which term is missing?']),
                ...expr({ [v]: c }), worked: `$${tex({ [v]: b + c })} - ${tex({ [v]: b })} = ${tex({ [v]: c })}$`, diagram: pyramid([[t(top)], [t(a + b), t(b + c)], [t(a), t(b), '?']]),
            };
        },
    ],
    Medium: [
        function triangleRound(rng) {
            const v = letter(rng), S = range(3).map(() => ({ [v]: ri(rng, 1, 5), '': ri(rng, -4, 9) })), P = plus(...S.map(s => ({ ...s }))), d = polygon(S, { [v]: ri(rng, 3, 7) });
            if (!d || S.filter(many).length < 2 || !S.some(s => s[''] < 0) && rng() < 0.4) return null;
            return {
                clue: rc(rng, [`Write the perimeter of this triangle in ${SIMPLEST}.`, 'Find an expression for the distance around this triangle. Collect the like terms.']),
                ...expr(P), worked: `Add the terms in $${v}$, then the numbers: $${tex({ [v]: P[v] })}$ and $${P['']}$, so $${tex(P)}$.`, diagram: d,
            };
        },
        function twoLetters(rng) {
            const [p, q] = pair(rng), W = { [p]: ri(rng, 1, 7) }, H = { [q]: ri(rng, 1, 7) }, P = by(plus(W, H), 2), d = rectangle(W, H, { [p]: ri(rng, 3, 8), [q]: ri(rng, 3, 8) });
            return d && {
                clue: rc(rng, [`Write the perimeter of this rectangle in ${SIMPLEST}.`, 'Add all four sides of this rectangle and simplify.']),
                ...expr(P), worked: `$${tex(W)} + ${tex(H)} + ${tex(W)} + ${tex(H)} = ${tex(P)}$`, diagram: d,
            };
        },
        function fourSides(rng) {
            const [p, q] = pair(rng), S = [{ [p]: ri(rng, 2, 5) }, { [q]: ri(rng, 1, 5) }, { [p]: ri(rng, 1, 5) }, { [q]: ri(rng, 1, 5) }], P = plus(...S), v = { [p]: ri(rng, 3, 7), [q]: ri(rng, 3, 7) };
            if (S[0][p] === S[2][p]) return null;
            const d = polygon(S, v);
            return d && {
                clue: rc(rng, [`Write the perimeter of this quadrilateral in ${SIMPLEST}.`, 'What is the total length of the four sides? Collect the like terms.']),
                ...expr(P), worked: `$${S.map(tex).join(' + ')} = ${tex(P)}$`, diagram: d,
            };
        },
        function barGap(rng) {
            const [p, q] = pair(rng), A = { [p]: ri(rng, 1, 5), [q]: ri(rng, 1, 5) }, B = { [p]: ri(rng, 1, 6), [q]: ri(rng, 1, 6) }, T = plus(A, B);
            if (!inScale([A[p] + A[q], B[p] + B[q]], 2.4)) return null;
            return {
                clue: rc(rng, [`Find the length marked ?, in ${SIMPLEST}.`, `The whole bar is $${tex(T)}$ long. Write the missing part in ${SIMPLEST}.`]),
                ...expr(B), worked: `$${T[p]}${p} - ${tex({ [p]: A[p] })} = ${tex({ [p]: B[p] })}$ and $${T[q]}${q} - ${tex({ [q]: A[q] })} = ${tex({ [q]: B[q] })}$, so $${tex(B)}$.`,
                diagram: bar([{ share: A[p] + A[q], s: say(A) }, { share: B[p] + B[q], s: '?' }], say(T)),
            };
        },
        function pyramidTop(rng) {
            const v = letter(rng), S = range(3).map(() => ({ [v]: ri(rng, 1, 4), '': rng() < 0.3 ? 0 : ri(rng, -4, 6) })), [a, b, c] = S, M = [plus(a, b), plus(b, c)], T = plus(...M);
            if (S.filter(many).length < 2 || !T['']) return null;
            return {
                clue: rc(rng, ['Each brick is the sum of the two bricks below it. What is the top brick, in {{constraint:simplest form}}?', 'Fill in this pyramid by adding each pair of bricks. Write the expression at the top.']),
                ...expr(T), worked: `The middle row is $${tex(M[0])}$ and $${tex(M[1])}$. Together they make $${tex(T)}$.`, diagram: pyramid([['?'], [null, null], S.map(say)]),
            };
        },
    ],
    Hard: [
        function thirdSide(rng) {
            const v = letter(rng), S = range(3).map(() => ({ [v]: ri(rng, 1, 5), '': ri(rng, -5, 9) })), P = plus(...S), hide = ri(rng, 0, 2), known = S.filter((_, i) => i !== hide);
            if (S.some(s => !many(s))) return null;
            const d = polygon(S, { [v]: ri(rng, 3, 7) }, { hide });
            return d && {
                clue: rc(rng, [`The perimeter of this triangle is $${tex(P)}$. Find the side marked ?, in ${SIMPLEST}.`, `The three sides of this triangle add to $${tex(P)}$. Write the missing side in ${SIMPLEST}.`]),
                ...expr(S[hide]), worked: `The two known sides add to $${tex(plus(...known))}$, so the third is $${tex(P)} - ${inBr(plus(...known))} = ${tex(S[hide])}$.`, diagram: d,
            };
        },
        function otherSide(rng) {
            const v = letter(rng), W = { [v]: ri(rng, 1, 5), '': ri(rng, -5, 8) }, H = { [v]: ri(rng, 1, 4), '': ri(rng, -4, 7) }, P = by(plus(W, H), 2), half = plus(W, H);
            if (!many(W) || !many(H) || !P[''] || tex(W) === tex(H)) return null;
            const d = rectangle(W, H, { [v]: ri(rng, 3, 7) });
            if (!d) return null;
            d.sides = d.sides.map(s => (s.i === 1 ? { ...s, s: '?' } : s));
            return {
                clue: rc(rng, [`The perimeter of this rectangle is $${tex(P)}$. Find the side marked ?, in ${SIMPLEST}.`, `It is $${tex(P)}$ around this rectangle. Write its other side in ${SIMPLEST}.`]),
                ...expr(H), worked: `Half the perimeter is $${tex(half)}$, so the side is $${tex(half)} - ${inBr(W)} = ${tex(H)}$.`, diagram: d,
            };
        },
        function pyramidBase(rng) {
            const v = letter(rng), [a, b, c] = range(3).map(() => ({ [v]: ri(rng, 1, 4), '': ri(rng, -4, 6) })), M = [plus(a, b), plus(b, c)], T = plus(...M);
            if (!many(c) || !many(M[0]) || !many(a) || !many(b) || !T['']) return null;
            return {
                clue: rc(rng, ['Each brick is the sum of the two bricks below it. Find the brick marked ?.', `Every brick in this pyramid is the sum of the two below it. Work down from the top to find the missing expression, in ${SIMPLEST}.`]),
                ...expr(c), worked: `The empty brick is $${tex(T)} - ${inBr(M[0])} = ${tex(M[1])}$, so the missing one is $${tex(M[1])} - ${inBr(b)} = ${tex(c)}$.`, diagram: pyramid([[say(T)], [say(M[0]), null], [say(a), say(b), '?']]),
            };
        },
        function stepsRound(rng) {
            const [p, q] = pair(rng), W = { [p]: ri(rng, 4, 9) }, H = { [q]: ri(rng, 4, 9) }, w = { [p]: ri(rng, 1, 4) }, h = { [q]: ri(rng, 1, 4) }, v = { [p]: ri(rng, 3, 5), [q]: ri(rng, 3, 5) };
            const [A, B, a, b] = [W, H, w, h].map(e => worth(e, v)), P = by(plus(W, H), 2);
            if (!inScale([A, B], 1.8) || a < 0.3 * A || a > 0.65 * A || b < 0.3 * B || b > 0.65 * B) return null;
            return {
                clue: rc(rng, [`Every corner of this shape is a right angle. Write its perimeter in ${SIMPLEST}.`, `Two sides of this shape are not labelled. Find its perimeter, in ${SIMPLEST}.`]),
                ...expr(P), worked: `The missing sides are $${tex(less(W, w))}$ and $${tex(less(H, h))}$. All six sides add to $${tex(P)}$.`,
                diagram: given(straight('L', { W: A, H: B, p: a, q: b }, '', [0, 2, 3, 5], { 0: say(W), 2: say(w), 3: say(h), 5: say(H) })),
            };
        },
        function lastAngle(rng) {
            const v = letter(rng), t = ri(rng, 8, 30), A = { [v]: ri(rng, 1, 5), '': 5 * ri(rng, -3, 6) }, B = { [v]: ri(rng, 1, 5), '': 5 * ri(rng, -3, 6) }, a = worth(A, { [v]: t }), b = worth(B, { [v]: t }), S = plus(A, B);
            if (!many(A) || !many(B) || Math.min(a, b, 180 - a - b) < 35 || Math.max(a, b, 180 - a - b) > 95 || !S['']) return null;
            const out = `${180 - S['']} - ${S[v]}${v}`;
            return {
                clue: rc(rng, [`Write the size of the angle marked ? in ${SIMPLEST}.`, `The angles of a triangle add to $180$°. Find the third angle of this one, in ${SIMPLEST}.`]),
                answer: out, answerDisplay: `$(${out})$°`, worked: `The two given angles add to $${tex(S)}$, so the third is $180 - (${tex(S)}) = ${out}$.`,
                diagram: { type: 'triangle-angles', essential: true, a1: a, a2: b, a3: 180 - a - b, labels: [turn(A), turn(B), '?'] },
            };
        },
    ],
};

// ── Multiply and divide terms ────────────────────────────────────────────────
const times = (a, b) => {
    const out = {};
    for (const [u, c] of Object.entries(a)) for (const [v, d] of Object.entries(b)) {
        const pow = {};
        for (const m of `${u}${v}`.matchAll(/([a-z])(?:\^(\d))?/g)) pow[m[1]] = (pow[m[1]] || 0) + Number(m[2] || 1);
        const key = Object.keys(pow).sort().map(k => (pow[k] > 1 ? `${k}^${pow[k]}` : k)).join('');
        out[key] = (out[key] || 0) + c * d;
    }
    return out;
};
/** A triangle with base b and height h, its height drawn dashed. */
const triangle = (b, h, [sb, sh], lean = 0.4) => given({
    type: 'compound', essential: true, pts: [[0, 0], [b, 0], [b * lean, h]], sides: [{ i: 0, s: sb }], lines: [{ a: [b * lean, h], b: [b * lean, 0], s: sh, dash: true, square: [b, 0] }],
});
const products = {
    Easy: [
        function areaOf(rng) {
            const v = letter(rng), W = { [v]: ri(rng, 2, 9) }, H = { '': ri(rng, 2, 12) }, A = times(W, H), turned = rng() < 0.5, d = turned ? rectangle(H, W, { [v]: ri(rng, 1, 5) }) : rectangle(W, H, { [v]: ri(rng, 1, 5) });
            return d && {
                clue: rc(rng, [`Write the area of this rectangle in ${SIMPLEST}.`, 'Multiply the sides to find the area of this rectangle.']),
                ...expr(A), worked: `$${tex(W)} \\times ${tex(H)} = ${tex(A)}$`, diagram: d,
            };
        },
        function areaTwo(rng) {
            const [p, q] = pair(rng), W = { [p]: ri(rng, 2, 9) }, H = { [q]: ri(rng, 1, 9) }, A = times(W, H), d = rectangle(W, H, { [p]: ri(rng, 2, 6), [q]: ri(rng, 2, 6) });
            return d && {
                clue: rc(rng, [`Find the area of this rectangle, in ${SIMPLEST}.`, 'What is the area of this rectangle?']),
                ...expr(A), worked: `$${tex(W)} \\times ${tex(H)} = ${tex(A)}$`, diagram: d,
            };
        },
        function slanted(rng) {
            const v = letter(rng), b = ri(rng, 2, 9), h = ri(rng, 3, 12), t = ri(rng, 1, 5), A = { [v]: b * h };
            if (!inScale([b * t, h], 2.4)) return null;
            const side = h / Math.sin(1.15), d = leaning(b * t, side, '', { show: [0], names: { 0: `${b}${v}` } }), x = side * Math.cos(1.15);
            return {
                clue: rc(rng, [`Write the area of this parallelogram in ${SIMPLEST}.`, 'The area of a parallelogram is base times height. Find the area of this one.']),
                ...expr(A), worked: `$${b}${v} \\times ${h} = ${tex(A)}$`, diagram: given({ ...d, lines: [{ a: [x, h], b: [x, 0], s: String(h), dash: true, square: [b * t, 0] }] }),
            };
        },
        function equalSides(rng) {
            const v = letter(rng), n = rc(rng, [4, 5, 6, 8]), k = ri(rng, 2, 9), P = { [v]: n * k }, name = { 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 8: 'regular octagon' }[n];
            return {
                clue: rc(rng, [`Write the perimeter of this ${name} in ${SIMPLEST}.`, `All $${n}$ sides of this shape are equal. Multiply to find its perimeter.`]),
                ...expr(P), worked: `$${n} \\times ${k}${v} = ${tex(P)}$`, diagram: given(polygonShape(range(n).map(() => 1), '', { show: [0], names: { 0: `${k}${v}` } })),
            };
        },
    ],
    Medium: [
        function sameLetter(rng) {
            const v = letter(rng), W = { [v]: ri(rng, 2, 9) }, H = { [v]: ri(rng, 1, 9) }, A = times(W, H), d = W[v] !== H[v] && rectangle(W, H, { [v]: 1 });
            return d && {
                clue: rc(rng, [`Write the area of this rectangle in ${SIMPLEST}.`, 'Both sides of this rectangle have the same pronumeral. Find its area.']),
                ...expr(A), worked: `$${tex(W)} \\times ${tex(H)} = ${tex(A)}$`, diagram: d,
            };
        },
        function halfBaseHeight(rng) {
            const [p, q] = pair(rng), same = rng() < 0.4, b = { [p]: ri(rng, 2, 10) }, h = { [same ? p : q]: ri(rng, 1, 9) }, v = { [p]: ri(rng, 2, 5), [q]: ri(rng, 2, 5) }, A = by(times(b, h), 1 / 2);
            if (b[p] * Object.values(h)[0] % 2 || !inScale([worth(b, v), worth(h, v)], 1.9)) return null;
            return {
                clue: rc(rng, [`Write the area of this triangle in ${SIMPLEST}.`, 'Use half the base times the height to find the area of this triangle.']),
                ...expr(A), worked: `$\\frac{1}{2} \\times ${tex(b)} \\times ${tex(h)} = ${tex(A)}$`, diagram: triangle(worth(b, v), worth(h, v), [say(b), say(h)]),
            };
        },
        function tiled(rng) {
            const [p, q] = pair(rng), n = ri(rng, 3, 5), m = ri(rng, 2, 4), W = { [p]: ri(rng, 1, 4) }, H = { [q]: ri(rng, 1, 3) }, A = by(times(W, H), n * m);
            return {
                clue: rc(rng, [`This wall is made from identical rectangular tiles. Write its area in ${SIMPLEST}.`, `$${n * m}$ identical tiles cover this floor. Find the area of the floor, in ${SIMPLEST}.`]),
                ...expr(A), worked: `Each tile is $${tex(W)} \\times ${tex(H)} = ${tex(times(W, H))}$, and there are $${n * m}$ of them: $${tex(A)}$.`,
                diagram: { type: 'area-model', essential: true, cols: range(n).map(i => ({ w: 4, ...(i ? {} : { s: say(W) }) })), rows: range(m).map(i => ({ h: 2.6, ...(i ? {} : { s: say(H) }) })) },
            };
        },
        function sideFromArea(rng) {
            const [p, q] = pair(rng), two = rng() < 0.6, W = { [p]: ri(rng, 2, 9) }, H = two ? { [q]: ri(rng, 2, 9) } : { '': ri(rng, 2, 9) }, A = times(W, H), v = { [p]: ri(rng, 2, 5), [q]: ri(rng, 2, 5) };
            const known = rng() < 0.5 ? W : H, asked = known === W ? H : W, d = rectangle(known, asked, v);
            if (!d) return null;
            d.sides = d.sides.map(s => (s.i === 1 ? { ...s, s: '?' } : s));
            return {
                clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Find the side marked ?.`, `This rectangle has an area of $${tex(A)}$. Divide to find its other side.`]),
                ...expr(asked), worked: `$\\frac{${tex(A)}}{${tex(known)}} = ${tex(asked)}$`, diagram: d,
            };
        },
    ],
    Hard: [
        function boxVolume(rng) {
            const [p, q] = pair(rng), L = { [p]: ri(rng, 2, 6) }, W = { [p]: ri(rng, 1, 4) }, H = rng() < 0.6 ? { [q]: ri(rng, 1, 5) } : { '': ri(rng, 2, 9) }, v = { [p]: ri(rng, 2, 4), [q]: ri(rng, 2, 6) }, V = times(times(L, W), H), d = box(L, W, H, v);
            return d && {
                clue: rc(rng, [`Write the volume of this rectangular prism in ${SIMPLEST}.`, `Find an expression for the volume of this box. Simplify your answer.`]),
                ...expr(V), worked: `$${tex(L)} \\times ${tex(W)} \\times ${tex(H)} = ${tex(V)}$`, diagram: d,
            };
        },
        function boxSide(rng) {
            const [p, q] = pair(rng), L = { [p]: ri(rng, 2, 6) }, W = { [p]: ri(rng, 2, 4) }, H = { [q]: ri(rng, 2, 6) }, v = { [p]: ri(rng, 2, 4), [q]: ri(rng, 2, 6) }, V = times(times(L, W), H), d = box(L, W, H, v), base = times(L, W);
            return d && {
                clue: rc(rng, [`The volume of this box is $${tex(V)}$. Find its height, in ${SIMPLEST}.`, `This rectangular prism has a volume of $${tex(V)}$. What is the length marked ?, in ${SIMPLEST}?`]),
                ...expr(H), worked: `The base is $${tex(L)} \\times ${tex(W)} = ${tex(base)}$, so the height is $\\frac{${tex(V)}}{${tex(base)}} = ${tex(H)}$.`, diagram: { ...d, names: { ...d.names, h: '?' } },
            };
        },
        function heightFromArea(rng) {
            const [p, q] = pair(rng), b = { [p]: ri(rng, 2, 10) }, h = { [q]: ri(rng, 2, 9) }, v = { [p]: ri(rng, 2, 5), [q]: ri(rng, 2, 5) }, A = by(times(b, h), 1 / 2);
            if (b[p] * h[q] % 2 || !inScale([worth(b, v), worth(h, v)], 1.9)) return null;
            return {
                clue: rc(rng, [`The area of this triangle is $${tex(A)}$. Find its height, in ${SIMPLEST}.`, `This triangle has an area of $${tex(A)}$. What is the length marked ?, in ${SIMPLEST}?`]),
                ...expr(h), worked: `Double the area is $${tex(by(A, 2))}$, and $\\frac{${tex(by(A, 2))}}{${tex(b)}} = ${tex(h)}$.`, diagram: triangle(worth(b, v), worth(h, v), [say(b), '?']),
            };
        },
        function howManyTiles(rng) {
            const [p, q] = pair(rng), a = ri(rng, 1, 4), b = ri(rng, 1, 4), n = ri(rng, 2, 6), m = ri(rng, 2, 5), W = { [p]: a * n }, H = { [q]: b * m }, tile = times({ [p]: a }, { [q]: b }), floor = times(W, H);
            const d = n !== m && rectangle(W, H, { [p]: ri(rng, 2, 5), [q]: ri(rng, 2, 5) });
            return d && {
                clue: rc(rng, [`How many rectangular tiles, each $${tex({ [p]: a })}$ by $${tex({ [q]: b })}$, cover this floor exactly?`, `Tiles measure $${tex({ [p]: a })}$ by $${tex({ [q]: b })}$. How many are needed to cover this rectangle?`]),
                ...number(n * m), worked: `The floor is $${tex(floor)}$ and each tile is $${tex(tile)}$: $\\frac{${tex(floor)}}{${tex(tile)}} = ${n * m}$.`, diagram: d,
            };
        },
    ],
};

// ── Expand and simplify ──────────────────────────────────────────────────────
const NO_BRACKETS = '{{constraint:without brackets}}';
const parted = (E, v, t) => terms(E).map(({ c, v: p }) => ({ s: say({ [p]: c }), w: worth({ [p]: c }, { [v]: t }) }));
const expand = {
    Easy: [
        function twoParts(rng) {
            const v = letter(rng), k = ri(rng, 2, 9), E = { [v]: ri(rng, 1, 3), '': ri(rng, 1, 9) }, t = ri(rng, 3, 7), cols = parted(E, v, t), A = by(E, k);
            if (!inScale(cols.map(c => c.w), 3.5)) return null;
            return {
                clue: rc(rng, [`Write the total area of this rectangle ${NO_BRACKETS}.`, 'Find the area of each part of this rectangle, then add them.', `This rectangle shows $${k}(${tex(E)})$. Write its area ${NO_BRACKETS}.`]),
                ...expr(A), worked: `$${k} \\times ${tex({ [v]: E[v] })} + ${k} \\times ${E['']} = ${tex(A)}$`, diagram: oneRow({ s: String(k), h: k }, cols, [null, null]),
            };
        },
        function machineOut(rng) {
            const v = letter(rng), c = ri(rng, -9, 9), k = ri(rng, 2, 9), A = { [v]: k, '': k * c };
            return c && {
                clue: rc(rng, [`Write the output of this machine ${NO_BRACKETS}.`, `The input is $${v}$. Expand the brackets to write the output of this machine.`]),
                ...expr(A), worked: `$${k}(${v} ${signed(c)}) = ${tex(A)}$`, diagram: machine(v, [op(c), `× ${k}`]),
            };
        },
        function regularRound(rng) {
            const v = letter(rng), n = rc(rng, [3, 4, 5, 6, 8]), E = { [v]: 1, '': ri(rng, -9, 9) }, P = by(E, n), name = { 3: 'equilateral triangle', 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 8: 'regular octagon' }[n];
            return E[''] && {
                clue: rc(rng, [`Write the perimeter of this ${name} ${NO_BRACKETS}.`, `All the sides of this ${name} are the same length. Expand to find its perimeter.`]),
                ...expr(P), worked: `$${n}(${tex(E)}) = ${tex(P)}$`, diagram: given(polygonShape(range(n).map(() => 1), '', { show: [0], names: { 0: say(E) } })),
            };
        },
        function areaOut(rng) {
            const v = letter(rng), k = ri(rng, 2, 9), E = { [v]: 1, '': ri(rng, -6, 9) }, A = by(E, k), d = E[''] && rectangle(E, { '': k }, { [v]: ri(rng, 4, 12) });
            return d && {
                clue: rc(rng, [`Write the area of this rectangle ${NO_BRACKETS}.`, `The area of this rectangle is $${k}(${tex(E)})$. Expand the brackets.`]),
                ...expr(A), worked: `$${k}(${tex(E)}) = ${tex(A)}$`, diagram: d,
            };
        },
    ],
    Medium: [
        function areaSquared(rng) {
            const v = letter(rng), W = { [v]: ri(rng, 1, 3), '': ri(rng, 1, 9) }, H = { [v]: ri(rng, 1, 3) }, t = ri(rng, 3, 7), A = times(H, W), cols = parted(W, v, t);
            if (!inScale(cols.map(c => c.w), 3.5)) return null;
            return {
                clue: rc(rng, [`Write the total area of this rectangle ${NO_BRACKETS}.`, `This rectangle shows $${tex(H)}(${tex(W)})$. Write its area ${NO_BRACKETS}.`]),
                ...expr(A), worked: `$${tex(H)} \\times ${tex({ [v]: W[v] })} + ${tex(H)} \\times ${W['']} = ${tex(A)}$`, diagram: oneRow({ s: say(H), h: worth(H, { [v]: t }) }, cols, [null, null]),
            };
        },
        function rectangleRound(rng) {
            const v = letter(rng), W = { [v]: ri(rng, 1, 5), '': ri(rng, -5, 9) }, H = { [v]: ri(rng, 1, 3), '': ri(rng, -4, 7) }, S = plus(W, H), P = by(S, 2), d = many(W) && many(H) && tex(W) !== tex(H) && rectangle(W, H, { [v]: ri(rng, 4, 9) });
            return d && P[''] && {
                clue: rc(rng, [`Write the perimeter of this rectangle ${NO_BRACKETS}.`, `Find the perimeter of this rectangle, in ${SIMPLEST}.`]),
                ...expr(P), worked: `$2(${tex(W)}) + 2(${tex(H)}) = 2(${tex(S)}) = ${tex(P)}$`, diagram: d,
            };
        },
        function halfOf(rng) {
            const v = letter(rng), h = 2 * ri(rng, 2, 6), E = { [v]: ri(rng, 1, 2), '': ri(rng, -5, 9) }, t = ri(rng, 4, 9), A = by(E, h / 2), b = worth(E, { [v]: t }), flip = rng() < 0.4;
            if (!many(E) || b < 3 || !inScale([b, h], 1.9)) return null;
            return {
                clue: rc(rng, [`Write the area of this triangle ${NO_BRACKETS}.`, `Use half the base times the height to find the area of this triangle. Expand your answer.`]),
                ...expr(A), worked: `$\\frac{1}{2} \\times ${h} \\times (${tex(E)}) = ${h / 2}(${tex(E)}) = ${tex(A)}$`, diagram: flip ? triangle(h, b, [String(h), say(E)]) : triangle(b, h, [say(E), String(h)]),
            };
        },
        function withExtra(rng) {
            const v = letter(rng), k = ri(rng, 2, 7), E = { [v]: 1, '': ri(rng, 1, 7) }, x = ri(rng, 4, 20), t = ri(rng, 3, 8), A = plus(by(E, k), { '': x }), w = x / k;
            const cols = [...parted(E, v, t), { w: Math.max(w, 2.5) }];
            if (!inScale(cols.map(c => c.w), 3.2)) return null;
            return {
                clue: rc(rng, [`The end part of this rectangle has an area of $${x}$. Write the total area ${NO_BRACKETS}.`, `Write the total area of the three parts in ${SIMPLEST}.`]),
                ...expr(A), worked: `$${k}(${tex(E)}) + ${x} = ${tex(by(E, k))} + ${x} = ${tex(A)}$`, diagram: oneRow({ s: String(k), h: k }, cols, [null, null, String(x)]),
            };
        },
    ],
    Hard: [
        function holeOut(rng) {
            const v = letter(rng), k = ri(rng, 5, 9), W = { [v]: ri(rng, 1, 2), '': ri(rng, 2, 8) }, h = ri(rng, 2, 4), t = ri(rng, 3, 7), w = { [v]: 1, '': ri(rng, -2, 2) }, A = less(by(W, k), by(w, h));
            const [B, b] = [worth(W, { [v]: t }), worth(w, { [v]: t })];
            if (!w[''] || b < 2 || b > 0.6 * B || h > 0.5 * k || !inScale([B, k], 2.4) || !A[''] || A[v] < 1) return null;
            return {
                clue: rc(rng, [`Write the shaded area in ${SIMPLEST}.`, `A smaller rectangle is cut from this one. Find an expression for the area left, in ${SIMPLEST}.`]),
                ...expr(A), worked: `$${k}(${tex(W)}) - ${h}(${tex(w)}) = ${tex(by(W, k))} ${tex(by(w, -h)).startsWith('-') ? `- ${tex(by(w, -h)).slice(1)}` : `+ ${tex(by(w, -h))}`} = ${tex(A)}$`,
                diagram: frame({ W: B, H: k, w: b, h }, [say(W), String(k), say(w), String(h)]),
            };
        },
        function twoJoined(rng) {
            const v = letter(rng), t = ri(rng, 3, 7), a = ri(rng, 2, 6), b = ri(rng, 2, 6), W = { [v]: 2, '': ri(rng, 1, 7) }, w = { [v]: 1, '': ri(rng, -2, 5) }, A = plus(by(W, a), by(w, b)), [B, n] = [worth(W, { [v]: t }), worth(w, { [v]: t })];
            if (a === b || !w[''] || n < 0.3 * B || n > 0.7 * B || !inScale([B, a + b], 1.9)) return null;
            // an L-shape: a by W along the bottom, b by w standing on its left end
            const d = straight('L', { W: B, H: a + b, p: B - n, q: b }, '', [0, 1, 3, 4], { 0: say(W), 1: String(a), 3: String(b), 4: say(w) });
            return {
                clue: rc(rng, [`This shape is made from two rectangles. Write its area in ${SIMPLEST}.`, `Split this shape along the dashed line. Write its total area in ${SIMPLEST}.`]),
                ...expr(A), worked: `$${a}(${tex(W)}) + ${b}(${tex(w)}) = ${tex(by(W, a))} + ${tex(by(w, b))} = ${tex(A)}$`, diagram: given({ ...d, splits: [[[0, a], [n, a]]] }),
            };
        },
        function widthToFind(rng) {
            const v = letter(rng), k = ri(rng, 3, 9), c = ri(rng, 2, 9), a = ri(rng, 1, 3), A = { [v]: a * k, '': c * k }, t = ri(rng, 3, 7), cols = [{ s: say({ [v]: a }), w: a * t }, { s: '?', w: c }];
            if (!inScale(cols.map(x => x.w), 3.2)) return null;
            return {
                clue: rc(rng, [`The total area of this rectangle is $${tex(A)}$. Find the length marked ?.`, `Both parts of this rectangle together have an area of $${tex(A)}$. What number does ? stand for?`]),
                ...number(c), worked: `The first part is $${k} \\times ${tex({ [v]: a })} = ${a * k}${v}$, so the second is $${c * k}$, and $${c * k} \\div ${k} = ${c}$.`, diagram: oneRow({ s: String(k), h: k }, cols, [null, null]),
            };
        },
        function machineLong(rng) {
            const v = letter(rng), a = ri(rng, 2, 5), c = ri(rng, -9, 9), k = ri(rng, 2, 6), e = ri(rng, -12, 12), A = { [v]: a * k, '': k * c + e };
            return c && e && A[''] && {
                clue: rc(rng, [`Write the output of this machine in ${SIMPLEST}.`, `The input of this machine is $${v}$. Expand and simplify to find the output.`]),
                ...expr(A), worked: `$${k}(${a}${v} ${signed(c)}) ${signed(e)} = ${tex({ [v]: a * k, '': k * c })} ${signed(e)} = ${tex(A)}$`, diagram: machine(v, [`× ${a}`, op(c), `× ${k}`, op(e)]),
            };
        },
    ],
};

// ── Factorise (highest common factor) ────────────────────────────────────────
const product = (k, E) => `${typeof k === 'object' ? tex(k) : k}(${tex(E)})`;
const FACTORS = '{{constraint:Factorise fully}}';
const factor = {
    Easy: [
        function heightOf(rng) {
            const v = letter(rng), k = ri(rng, 2, 9), E = { [v]: ri(rng, 1, 7), '': ri(rng, 1, 9) }, t = ri(rng, 1, 5);
            if (gcd(E[v], E['']) > 1 || !inScale([E[v] * t, E['']], 3)) return null;
            const A = by(E, k), cols = [{ s: E[v] > 1 && rng() < 0.4 ? say({ [v]: E[v] }) : undefined, w: E[v] * t }, { w: E[''] }];
            return {
                clue: rc(rng, ['The height of this rectangle is the {{concept:highest common factor}} of the two areas. Write the total area as a product.', `The areas of the two parts are shown. ${FACTORS} the total area.`]),
                ...written(product(k, E)), worked: `The highest common factor of $${A[v]}$ and $${A['']}$ is $${k}$: $${tex(A)} = ${product(k, E)}$.`,
                diagram: oneRow({ s: '?', h: Math.max(3, E[v] * t * 0.5) }, cols, [say({ [v]: A[v] }), String(A[''])]),
            };
        },
        function sideOf(rng) {
            const v = letter(rng), k = ri(rng, 2, 9), E = { [v]: ri(rng, 1, 5), '': ri(rng, -7, 9) }, A = by(E, k), d = E[''] && gcd(E[v], Math.abs(E[''])) === 1 && rectangle(E, { '': k }, { [v]: ri(rng, 3, 7) });
            if (!d) return null;
            d.sides = d.sides.map(s => (s.i === 0 ? { ...s, s: '?' } : s));
            return {
                clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Factorise to find the side marked ?.`, `This rectangle has an area of $${tex(A)}$. Find its missing side.`]),
                ...expr(E), worked: `$${tex(A)} = ${product(k, E)}$, so the side is $${tex(E)}$.`, diagram: d,
            };
        },
        function squareSide(rng) {
            const v = letter(rng), n = rc(rng, [3, 4, 5, 6, 8]), E = { [v]: ri(rng, 1, 5), '': ri(rng, -7, 9) }, P = by(E, n), name = { 3: 'equilateral triangle', 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 8: 'regular octagon' }[n];
            if (!E[''] || gcd(E[v], Math.abs(E[''])) > 1) return null;
            return {
                clue: rc(rng, [`The perimeter of this ${name} is $${tex(P)}$. Factorise to find the length of one side.`, `It is $${tex(P)}$ around this ${name}. Find the length of each side.`]),
                ...expr(E), worked: `There are $${n}$ equal sides: $${tex(P)} = ${product(n, E)}$, so each is $${tex(E)}$.`, diagram: given(polygonShape(range(n).map(() => 1), '', { show: [0], names: { 0: '?' } })),
            };
        },
    ],
    Medium: [
        function heightWithLetter(rng) {
            const v = letter(rng), k = ri(rng, 1, 6), E = { [v]: ri(rng, 1, 5), '': ri(rng, 1, 9) }, t = ri(rng, 2, 5), H = { [v]: k }, A = times(H, E);
            if (gcd(E[v], E['']) > 1 || !inScale([E[v] * t, E['']], 3) || k * E[v] === 1) return null;
            return {
                clue: rc(rng, ['The height of this rectangle is the {{concept:highest common factor}} of the two areas. Write the total area as a product.', `The areas of the two parts are shown. ${FACTORS} the total area.`, 'Each part of this rectangle has its area marked. Write the whole area as height times width.']),
                ...written(product(H, E)), worked: `The highest common factor of $${tex({ [`${v}^2`]: A[`${v}^2`] })}$ and $${tex({ [v]: A[v] })}$ is $${tex(H)}$: $${tex(A)} = ${product(H, E)}$.`,
                diagram: oneRow({ s: '?', h: Math.max(4, k * t * 0.6) }, [{ w: E[v] * t }, { w: E[''] }], [say({ [`${v}^2`]: A[`${v}^2`] }), say({ [v]: A[v] })]),
            };
        },
        function sideWithLetter(rng) {
            const v = letter(rng), H = { [v]: ri(rng, 1, 6) }, E = { [v]: ri(rng, 1, 5), '': ri(rng, -7, 9) }, A = times(H, E), d = E[''] && gcd(E[v], Math.abs(E[''])) === 1 && rectangle(E, H, { [v]: ri(rng, 3, 7) });
            if (!d) return null;
            d.sides = d.sides.map(s => (s.i === 0 ? { ...s, s: '?' } : s));
            return {
                clue: rc(rng, [`The area of this rectangle is $${tex(A)}$. Factorise to find the side marked ?.`, `This rectangle has an area of $${tex(A)}$. Find its missing side.`]),
                ...expr(E), worked: `$${tex(A)} = ${product(H, E)}$, so the side is $${tex(E)}$.`, diagram: d,
            };
        },
        function barShared(rng) {
            const v = letter(rng), n = ri(rng, 3, 6), E = { [v]: ri(rng, 1, 6), '': ri(rng, 1, 9) }, T = by(E, n);
            if (gcd(E[v], E['']) > 1) return null;
            return {
                clue: rc(rng, [`This bar is $${tex(T)}$ long and has $${n}$ equal parts. Factorise to find the length of one part.`, `A rod of length $${tex(T)}$ is cut into $${n}$ equal pieces. How long is each piece?`]),
                ...expr(E), worked: `$${tex(T)} = ${product(n, E)}$, so each part is $${tex(E)}$.`, diagram: bar(range(n).map(i => ({ share: 1, s: i ? '' : '?' })), say(T)),
            };
        },
    ],
    Hard: [
        function threeParts(rng) {
            const [p, q] = pair(rng), k = ri(rng, 2, 8), E = { [p]: ri(rng, 1, 6), [q]: ri(rng, 1, 6), '': ri(rng, 1, 9) }, A = by(E, k), v = { [p]: ri(rng, 1, 4), [q]: ri(rng, 1, 4) };
            const w = [E[p] * v[p], E[q] * v[q], E['']];
            if (gcd(gcd(E[p], E[q]), E['']) > 1 || !inScale(w, 2.8)) return null;
            return {
                clue: rc(rng, [`The areas of the three parts are shown. ${FACTORS} the total area.`, 'The height of this rectangle is the {{concept:highest common factor}} of all three areas. Write the total area as a product.']),
                ...written(product(k, E)), worked: `The highest common factor of the three areas is $${k}$: $${tex(A)} = ${product(k, E)}$.`,
                diagram: oneRow({ s: '?', h: Math.max(4, w[0] * 0.8) }, w.map(x => ({ w: x })), [say({ [p]: A[p] }), say({ [q]: A[q] }), String(A[''])]),
            };
        },
        function frameArea(rng) {
            const v = letter(rng), H = { [v]: ri(rng, 2, 5) }, W = { [v]: ri(rng, 2, 5) }, w = { [v]: 1 }, h = ri(rng, 2, 7), t = ri(rng, 3, 6), A = less(times(W, H), by(w, h));
            const at1 = { [v]: t }, g = gcd(A[`${v}^2`], h), E = { [v]: A[`${v}^2`] / g, '': -h / g }, G = { [v]: g };
            if (W[v] <= H[v] || h > 0.6 * worth(H, at1) || !inScale([W[v], H[v]], 2.2) || h < 0.2 * worth(H, at1)) return null;
            return {
                clue: rc(rng, [`Write the shaded area, then factorise it {{constraint:fully}}.`, `Find an expression for the shaded area. Give your answer in {{constraint:factorised form}}.`]),
                ...written(product(G, E)), worked: `$${tex(W)} \\times ${tex(H)} - ${v} \\times ${h} = ${tex(A)} = ${product(G, E)}$`,
                diagram: frame({ W: worth(W, at1), H: worth(H, at1), w: t, h }, [say(W), say(H), v, String(h)]),
            };
        },
        function roundThenShare(rng) {
            const [p, q] = pair(rng), S = [{ [p]: ri(rng, 1, 8) }, { [q]: ri(rng, 1, 8) }, { [p]: ri(rng, 1, 8), '': ri(rng, 1, 9) }], P = plus(...S), k = gcd(gcd(P[p], P[q]), P['']), d = k > 1 && polygon(S, { [p]: ri(rng, 3, 5), [q]: ri(rng, 3, 5) });
            return d && {
                clue: rc(rng, ['Write the perimeter of this triangle, then factorise it {{constraint:fully}}.', 'Find the perimeter of this triangle. Give your answer in {{constraint:factorised form}}.']),
                ...written(product(k, by(P, 1 / k))), worked: `The sides add to $${tex(P)}$. The highest common factor is $${k}$: $${product(k, by(P, 1 / k))}$.`, diagram: d,
            };
        },
        function sameArea(rng) {
            const v = letter(rng), k = ri(rng, 2, 5), E = { [v]: ri(rng, 1, 3), '': ri(rng, 1, 7) }, m = ri(rng, 2, 4), t = ri(rng, 3, 6), W = by(E, m), d = gcd(E[v], E['']) === 1 && k !== m && rectangle(W, { '': k }, { [v]: t });
            const A = by(E, m * k);
            return d && {
                clue: rc(rng, ['Find the area of this rectangle. Give your answer factorised {{constraint:fully}}.', 'One side of this rectangle can itself be factorised. Write the area in {{constraint:fully factorised form}}.']),
                ...written(product(m * k, E)), worked: `$${k}(${tex(W)}) = ${tex(A)}$, and the highest common factor of $${A[v]}$ and $${A['']}$ is $${m * k}$: $${product(m * k, E)}$.`, diagram: d,
            };
        },
    ],
};

const from = (skill) => (rng, diff) => {
    const kind = rc(rng, skill[diff] || skill.Medium);
    return attempt(() => {
        const q = kind(rng);
        return q ? { ...q, exact: true } : null;
    });
};

export const EXAM_OPS = {
    'Algebra': {
        'word-expression': { fn: from(words), exclusive: false },
        'substitution': { fn: from(at), exclusive: false },
        'like-terms': { fn: from(collect), exclusive: false },
        'multiply-terms': { fn: from(products), exclusive: false },
        'expand-simplify': { fn: from(expand), exclusive: false },
        'factorise-hcf': { fn: from(factor), exclusive: false },
    },
};
