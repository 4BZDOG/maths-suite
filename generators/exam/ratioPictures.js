// generators/exam/ratioPictures.js — ratios and rates read from a drawing, and ratios inside other topics
// (Ratios & Rates, Stage 4, MA4-RAT-C-01). Extra variants of the ratio skills:
//   simplify      — sides, shaded parts, angles and areas to compare
//   equivalent    — a bar model, the sides of a rectangle, an enlarged photo
//   divide-ratio  — angles, side lengths, areas and volumes shared in a ratio, and shares found from a difference
//   map-scale     — the plan of a room: real lengths, then areas and costs
//   unit-rate     — a cost graph, a filling or emptying tank

import { ri, rc, rcFresh, gcd, shuffled, pickName, money } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { capitalise, groupThin as grp } from '../shared/number.js';
import { dollars, number, percent, word } from '../shared/answers.js';
import { holed, straight } from '../shared/compoundShapes.js';

const attempt = firstOf(200);
const sum = (list) => list.reduce((t, v) => t + v, 0);
const lowest = (list) => { const g = list.reduce(gcd); return list.map(v => v / g); };
const ratio = (...list) => { const s = lowest(list).join(' : '); return { answer: s, answerDisplay: `$${s}$` }; };
const steps = (list) => { const g = list.reduce(gcd); return `$${list.join(' : ')}${g > 1 ? ` = ${lowest(list).join(' : ')}` : ''}$`; };
const reduces = (...list) => list.reduce(gcd) > 1 && new Set(list).size === list.length;
const SIMPLEST = ' in {{constraint:simplest form}}';

const rectangle = (W, H, u, show = [0, 1], names) => straight('R', { W, H }, u, show, names);
const bar = (names, shares, labels, total) => ({
    type: 'divided-bar', cells: true, parts: shares.map((share, i) => ({ name: names[i] ?? '', share, ...(labels[i] ? { s: labels[i] } : {}) })), ...(total ? { total } : {}),
});

// ── Simplify ─────────────────────────────────────────────────────────────────
const THINGS = [
    { y: 'Books read', names: ['Mia', 'Leo', 'Zara', 'Tom'], who: 'books read by' },
    { y: 'Goals', names: ['Reds', 'Blues', 'Kings', 'Hawks'], who: 'goals scored by the' },
    { y: 'Tickets sold', names: ['Mon', 'Tue', 'Wed', 'Thu'], who: 'tickets sold on' },
    { y: 'Points', names: ['Ava', 'Ben', 'Kai', 'Lucy'], who: 'points scored by' },
];
const simplify = {
    Easy: [
        function sides(rng) {
            const [a, b] = [ri(rng, 4, 24), ri(rng, 3, 16)], u = rc(rng, ['cm', 'm', 'mm']);
            if (a <= b || !reduces(a, b) || a > 3 * b) return null;
            const flip = rng() < 0.35;
            return {
                clue: rc(rng, flip
                    ? [`Write the ratio of the shorter side of this rectangle to its longer side${SIMPLEST}.`, `Find the ratio width : length for this rectangle${SIMPLEST}.`]
                    : [`Write the ratio of the length of this rectangle to its width${SIMPLEST}.`, `Find the ratio of the longer side to the shorter side of the rectangle${SIMPLEST}.`]),
                ...(flip ? ratio(b, a) : ratio(a, b)), worked: steps(flip ? [b, a] : [a, b]), diagram: rectangle(a, b, u),
            };
        },
        function shadedParts(rng) {
            const pie = rng() < 0.5, parts = pie ? rc(rng, [6, 8, 9, 10, 12]) : rc(rng, [6, 8, 9, 10, 12, 14, 15]), on = ri(rng, 2, parts - 2), off = parts - on;
            if (!reduces(on, off)) return null;
            const shape = pie ? 'circle' : 'bar', flip = rng() < 0.35;
            return {
                clue: rc(rng, flip
                    ? [`Write the ratio of unshaded parts to shaded parts of this ${shape}${SIMPLEST}.`]
                    : [`Write the ratio of shaded parts to unshaded parts of this ${shape}${SIMPLEST}.`, `The ${shape} is divided into equal parts. Find the ratio shaded : unshaded${SIMPLEST}.`]),
                ...(flip ? ratio(off, on) : ratio(on, off)), worked: `$${on}$ parts are shaded and $${off}$ are not. ${steps(flip ? [off, on] : [on, off])}`,
                diagram: { type: 'fraction', kind: pie ? 'pie' : 'bar', parts, shaded: on, essential: true },
            };
        },
        function columns(rng) {
            const C = chart(rng);
            if (!C) return null;
            const { T, v, i, j, diagram } = C;
            return {
                clue: rc(rng, [
                    `Use the graph to write the ratio of ${T.who} ${T.names[i]} to ${T.who} ${T.names[j]}${SIMPLEST}.`,
                    `Read the two columns, then find the ratio ${T.names[i]} : ${T.names[j]}${SIMPLEST}.`,
                ]),
                ...ratio(v[i], v[j]), worked: `${T.names[i]}: $${v[i]}$. ${T.names[j]}: $${v[j]}$. ${steps([v[i], v[j]])}`, diagram,
            };
        },
    ],
    Medium: [
        function sideToPerimeter(rng) {
            const [a, b] = [ri(rng, 4, 20), ri(rng, 2, 14)], u = rc(rng, ['cm', 'm']), P = 2 * (a + b), long = rng() < 0.6, s = long ? a : b;
            if (a <= b || a > 3 * b || gcd(s, P) < 3) return null;
            return {
                clue: rc(rng, [
                    `Find the ratio of the ${long ? 'length' : 'width'} of this rectangle to its perimeter${SIMPLEST}.`,
                    `Write the ratio ${long ? 'longer' : 'shorter'} side : perimeter for this rectangle${SIMPLEST}.`,
                ]),
                ...ratio(s, P), worked: `Perimeter $= 2 \\times (${a} + ${b}) = ${P}$ ${u}. ${steps([s, P])}`, diagram: rectangle(a, b, u),
            };
        },
        function sectors(rng) {
            const parts = shares(rng, 360, 30, 15, 3);
            if (!parts) return null;
            const names = shuffled(rng, ['Bus', 'Car', 'Walk', 'Train', 'Bike']).slice(0, 3), [i, j] = shuffled(rng, [0, 1, 2]);
            if (gcd(parts[i], parts[j]) < 10) return null;
            return {
                clue: rc(rng, [
                    `The sector graph shows how a group of students travel to school. Find the ratio ${names[i]} : ${names[j]}${SIMPLEST}.`,
                    `Use the angles in the sector graph to write the ratio of students in the ${names[i]} sector to students in the ${names[j]} sector${SIMPLEST}.`,
                ]),
                ...ratio(parts[i], parts[j]), worked: `The numbers of students are in the same ratio as the angles. ${steps([parts[i], parts[j]])}`,
                diagram: { type: 'sector-graph', essential: true, parts: parts.map((share, k) => ({ name: names[k], share, s: `${share}°` })) },
            };
        },
        function partToRest(rng) {
            const C = chart(rng);
            if (!C) return null;
            const { T, v, i, diagram } = C, rest = sum(v) - v[i];
            if (!reduces(v[i], rest)) return null;
            return {
                clue: rc(rng, [
                    `Use the graph to find the ratio of ${T.who} ${T.names[i]} to all the others together${SIMPLEST}.`,
                    `Find the ratio of the ${T.names[i]} column to the total of the other columns${SIMPLEST}.`,
                ]),
                ...ratio(v[i], rest), worked: `The other columns add to $${v.filter((_, k) => k !== i).join(' + ')} = ${rest}$. ${steps([v[i], rest])}`, diagram,
            };
        },
    ],
    Hard: [
        function anglesOfTriangle(rng) {
            const [a, b] = [5 * ri(rng, 4, 20), 5 * ri(rng, 4, 20)], c = 180 - a - b;
            if (c < 20 || new Set([a, b, c]).size < 3 || [a, b, c].includes(90) || Math.max(...lowest([a, b, c])) > 12) return null;
            return {
                clue: rc(rng, [
                    'Find the third angle of this triangle, then write the three angles as a ratio in simplest form, from smallest to largest.',
                    'Two angles of the triangle are shown. Write its three angles, from smallest to largest, as a ratio in simplest form.',
                ]),
                ...ratio(...[a, b, c].sort((x, y) => x - y)),
                worked: `Third angle $= 180 - ${a} - ${b} = ${c}$°. ${steps([a, b, c].sort((x, y) => x - y))}`,
                diagram: { type: 'triangle-angles', a1: a, a2: b, a3: c, missing: 'a3', essential: true },
            };
        },
        function areasInside(rng) {
            const [W, H] = [ri(rng, 8, 20), ri(rng, 6, 15)], [w, h] = [ri(rng, 4, W - 3), ri(rng, 3, H - 2)], pool = w * h, lawn = W * H - pool;
            if (W <= H || w <= h || pool === lawn || w < W * 0.45 || h < H * 0.4 || Math.max(...lowest([pool, lawn])) > 12) return null;
            const [inner, outer] = rc(rng, [['pool', 'paving'], ['garden bed', 'lawn'], ['rug', 'floor still showing'], ['fountain', 'grass']]);
            return {
                clue: rc(rng, [
                    `The plan shows a rectangular ${inner} inside a larger rectangle. The rest is ${outer === 'floor still showing' ? 'floor' : outer}. Find the ratio of the area of the ${inner} to the area of the ${outer}, in simplest form.`,
                    `Find, in simplest form, the ratio area of ${inner} : area of ${outer}. The ${inner} is the inner rectangle.`,
                ]),
                ...ratio(pool, lawn), worked: `${capitalise(inner)}: $${w} \\times ${h} = ${pool}$ m². Whole: $${W} \\times ${H} = ${W * H}$ m². Rest: $${W * H} - ${pool} = ${lawn}$ m². ${steps([pool, lawn])}`,
                diagram: holed({ W, H, w, h }, 'm'),
            };
        },
        function threeColumns(rng) {
            const C = chart(rng);
            if (!C) return null;
            const { T, v, diagram } = C, order = v.map((x, k) => [x, T.names[k]]).sort((p, q) => q[0] - p[0]), total = sum(v);
            if (!reduces(order[0][0], total) || Math.max(...lowest([order[0][0], total])) > 20) return null;
            return {
                clue: rc(rng, [
                    `Find the ratio of the tallest column to the total of all ${v.length} columns, in simplest form.`,
                    `In simplest form, what is the ratio of ${T.who} ${order[0][1]} to the total shown on the graph?`,
                ]),
                ...ratio(order[0][0], total), worked: `Total $= ${v.join(' + ')} = ${total}$. Tallest: $${order[0][0]}$. ${steps([order[0][0], total])}`, diagram,
            };
        },
    ],
};

// A column graph of four numbers and two of its columns that can be simplified.
function chart(rng) {
    const T = rc(rng, THINGS), step = rc(rng, [2, 5, 10]), v = T.names.map(() => step * ri(rng, 1, 6)), [i, j] = shuffled(rng, [0, 1, 2, 3]);
    if (!reduces(v[i], v[j]) || new Set(v).size < 4) return null;
    return { T, v, i, j, diagram: { type: 'data-graph', kind: 'column', essential: true, step, top: Math.max(...v) + step, yTitle: T.y, points: v.map((x, k) => ({ x: T.names[k], v: x })) } };
}
// `k` different parts of a total, each a multiple of `unit` and at least `least`.
function shares(rng, total, least, unit, k) {
    const parts = [];
    for (let n = 1; n < k; n++) parts.push(unit * ri(rng, least / unit, Math.floor(total * 0.55 / unit)));
    parts.push(total - sum(parts));
    return parts[k - 1] >= least && new Set(parts).size === k ? parts : null;
}

// ── Equivalent ratios ────────────────────────────────────────────────────────
const PAIRS = [['red', 'blue', 'beads'], ['oak', 'gum', 'trees'], ['adult', 'child', 'tickets'], ['black', 'white', 'tiles'], ['green', 'yellow', 'counters']];
const coprimePair = (rng, lo, hi) => { const a = ri(rng, lo, hi), b = ri(rng, lo, hi); return a !== b && gcd(a, b) === 1 ? [a, b] : null; };
const equivalent = {
    Easy: [
        function barModel(rng) {
            const p = coprimePair(rng, 1, 5), k = ri(rng, 2, 6);
            if (!p) return null;
            const [a, b] = p, [x, y, things] = rc(rng, PAIRS), last = rng() < 0.6;
            return {
                clue: rc(rng, [
                    `The ratio of ${x} to ${y} ${things} is $${a} : ${b}$. There are $${last ? a * k : b * k}$ ${last ? x : y} ${things}. How many ${last ? y : x} ${things} are there?`,
                    `A bag holds ${x} and ${y} ${things} in the ratio $${a} : ${b}$. If $${last ? a * k : b * k}$ are ${last ? x : y}, how many are ${last ? y : x}?`,
                ].slice(0, things === 'beads' || things === 'counters' ? 2 : 1)),
                ...number(last ? b * k : a * k),
                worked: `One part is $${last ? a * k : b * k} \\div ${last ? a : b} = ${k}$, so $${last ? b : a} \\times ${k} = ${last ? b * k : a * k}$.`,
                diagram: bar([capitalise(x), capitalise(y)], [a, b], last ? [a * k, '?'] : ['?', b * k]),
            };
        },
    ],
    Medium: [
        function sideOfRectangle(rng) {
            const p = coprimePair(rng, 2, 9), k = ri(rng, 2, 9);
            if (!p || Math.max(...p) > 3 * Math.min(...p)) return null;
            const [a, b] = p.sort((x, y) => y - x), long = rng() < 0.5, u = rc(rng, ['cm', 'm']);
            return {
                clue: rc(rng, [
                    `The length and width of this rectangle are in the ratio $${a} : ${b}$. Find the ${long ? 'length' : 'width'}.`,
                    `For this rectangle, length : width $= ${a} : ${b}$. Calculate the missing ${long ? 'length' : 'width'}.`,
                    `The sides of the rectangle are in the ratio $${a} : ${b}$. What is the ${long ? 'longer' : 'shorter'} side?`,
                ]),
                ...number(long ? a * k : b * k, ` ${u}`),
                worked: `One part is $${long ? b * k : a * k} \\div ${long ? b : a} = ${k}$ ${u}, so the ${long ? 'length' : 'width'} is $${long ? a : b} \\times ${k} = ${long ? a * k : b * k}$ ${u}.`,
                diagram: rectangle(a * k, b * k, u, [0, 1], { [long ? 0 : 1]: '?' }),
            };
        },
    ],
    Hard: [
        function thenPerimeterOrArea(rng) {
            const p = coprimePair(rng, 2, 8), k = ri(rng, 3, 9);
            if (!p || Math.max(...p) > 3 * Math.min(...p)) return null;
            const [a, b] = p.sort((x, y) => y - x), [L, W] = [a * k, b * k], long = rng() < 0.5, u = rc(rng, ['cm', 'm']), area = rng() < 0.5;
            const ans = area ? L * W : 2 * (L + W);
            return {
                clue: rc(rng, [
                    `The length and width of this rectangle are in the ratio $${a} : ${b}$. Find its ${area ? 'area' : 'perimeter'}.`,
                    `Only one side of the rectangle is given. Its length and width are in the ratio $${a} : ${b}$. Calculate the ${area ? 'area' : 'perimeter'}.`,
                ]),
                ...number(ans, area ? ` ${u}²` : ` ${u}`),
                worked: `The ${long ? 'length' : 'width'} is $${long ? W : L} \\div ${long ? b : a} \\times ${long ? a : b} = ${long ? L : W}$ ${u}. ${area ? `Area $= ${L} \\times ${W} = ${grp(ans)}$ ${u}²` : `Perimeter $= 2 \\times (${L} + ${W}) = ${ans}$ ${u}`}`,
                diagram: rectangle(L, W, u, [long ? 1 : 0]),
            };
        },
        function photo(rng) {
            const [w, h] = rc(rng, [[15, 10], [18, 12], [20, 15], [16, 12], [24, 18], [21, 15]]), k = rc(rng, [1.5, 2, 2.5, 3, 4]);
            const [W, H] = [w * k, h * k], area = rng() < 0.5;
            if (!Number.isInteger(W) || !Number.isInteger(H)) return null;
            return {
                clue: rc(rng, [
                    `The photo in the diagram is enlarged so that its longer side is $${W}$ cm. The sides stay in the same ratio. Find the ${area ? 'area' : 'perimeter'} of the enlargement.`,
                    `A poster is made from this photo with its sides in the same ratio. The longer side of the poster is $${W}$ cm. What is the ${area ? 'area' : 'perimeter'} of the poster?`,
                ]),
                ...number(area ? W * H : 2 * (W + H), area ? ' cm²' : ' cm'),
                worked: `Scale: $${W} \\div ${w} = ${k}$. Shorter side: $${h} \\times ${k} = ${H}$ cm. ${area ? `Area $= ${W} \\times ${H} = ${grp(W * H)}$ cm²` : `Perimeter $= 2 \\times (${W} + ${H}) = ${2 * (W + H)}$ cm`}`,
                diagram: rectangle(w, h, 'cm'),
            };
        },
    ],
};

// ── Divide in a ratio ────────────────────────────────────────────────────────
const parts3 = (rng, hi) => { const p = [ri(rng, 1, hi), ri(rng, 1, hi), ri(rng, 1, hi)]; return p.reduce(gcd) === 1 && new Set(p).size > 1 ? p.sort((a, b) => a - b) : null; };
const divide = {
    Medium: [
        function anglesOfTriangle(rng) {
            const p = parts3(rng, 7), one = p && 180 / sum(p);
            if (!p || !Number.isInteger(one)) return null;
            const all = p.map(v => v * one), which = rc(rng, ['largest', 'smallest']), ans = which === 'largest' ? all[2] : all[0];
            if (which === 'smallest' ? all[0] === all[1] : all[1] === all[2]) return null;
            return {
                clue: rc(rng, [
                    `The angles of a triangle are in the ratio $${p.join(' : ')}$. Find the size of the ${which} angle.`,
                    `A triangle has angles in the ratio $${p.join(' : ')}$. How many degrees is its ${which} angle?`,
                ]),
                answer: String(ans), answerDisplay: `$${ans}$°`,
                worked: `The angles add to $180$°. One part: $180 \\div ${sum(p)} = ${one}$°. ${capitalise(which)}: $${which === 'largest' ? p[2] : p[0]} \\times ${one} = ${ans}$°.`,
            };
        },
        function sidesFromPerimeter(rng) {
            const p = coprimePair(rng, 2, 7), k = ri(rng, 2, 8);
            if (!p || Math.max(...p) > 3 * Math.min(...p)) return null;
            const [a, b] = p.sort((x, y) => y - x), P = 2 * (a + b) * k, u = rc(rng, ['cm', 'm']);
            return {
                clue: rc(rng, [
                    `The rectangle has a perimeter of $${P}$ ${u}, and its length and width are in the ratio $${a} : ${b}$. Find the length and the width.`,
                    `A length of $${P}$ ${u} of ribbon is bent into a rectangle with its length and width in the ratio $${a} : ${b}$. Find both side lengths.`,
                ].slice(0, u === 'cm' ? 2 : 1)),
                answer: `${a * k} ${u} and ${b * k} ${u}`, answerDisplay: `$${a * k}$ ${u} and $${b * k}$ ${u}`,
                worked: `Length + width $= ${P} \\div 2 = ${P / 2}$ ${u}. One part: $${P / 2} \\div ${a + b} = ${k}$ ${u}. Sides: $${a} \\times ${k} = ${a * k}$ and $${b} \\times ${k} = ${b * k}$.`,
                diagram: { ...rectangle(a * k, b * k, u, [0, 1], { 0: 'l', 1: 'w' }), essential: false },
            };
        },
    ],
    Hard: [
        function areaFromPerimeter(rng) {
            const p = coprimePair(rng, 2, 7), k = ri(rng, 2, 8);
            if (!p || Math.max(...p) > 3 * Math.min(...p)) return null;
            const [a, b] = p.sort((x, y) => y - x), P = 2 * (a + b) * k, u = rc(rng, ['cm', 'm']), [what, where] = u === 'm' ? rc(rng, [['fence', 'paddock'], ['path', 'garden']]) : ['ribbon', 'card'];
            return {
                clue: rc(rng, [
                    `The length and width of a rectangle are in the ratio $${a} : ${b}$. Its perimeter is $${P}$ ${u}. Find its area.`,
                    `$${P}$ ${u} of ${what} goes exactly around the edge of a rectangular ${where}. The length and width of the ${where} are in the ratio $${a} : ${b}$. Calculate its area.`,
                ]),
                ...number(a * b * k * k, ` ${u}²`),
                worked: `Length + width $= ${P} \\div 2 = ${P / 2}$ ${u}. One part: $${P / 2} \\div ${a + b} = ${k}$ ${u}. Area $= ${a * k} \\times ${b * k} = ${grp(a * b * k * k)}$ ${u}²`,
            };
        },
        function anglesOfQuadrilateral(rng) {
            const p = [ri(rng, 2, 9), ri(rng, 2, 9), ri(rng, 2, 9), ri(rng, 2, 9)], one = 360 / sum(p);
            if (!Number.isInteger(one) || p.reduce(gcd) > 1 || new Set(p).size < 4 || Math.max(...p) * one > 160) return null;
            const [hi, lo] = [Math.max(...p), Math.min(...p)];
            return {
                clue: rc(rng, [
                    `The four angles of a quadrilateral are in the ratio $${p.join(' : ')}$. How much larger is the largest angle than the smallest?`,
                    `A quadrilateral has angles in the ratio $${p.join(' : ')}$. Find the difference between its largest and smallest angles.`,
                ]),
                answer: String((hi - lo) * one), answerDisplay: `$${(hi - lo) * one}$°`,
                worked: `The angles add to $360$°. One part: $360 \\div ${sum(p)} = ${one}$°. Difference: $(${hi} - ${lo}) \\times ${one} = ${(hi - lo) * one}$°.`,
            };
        },
        function fromDifference(rng) {
            const p = coprimePair(rng, 2, 9), k = ri(rng, 3, 12);
            if (!p || Math.abs(p[0] - p[1]) < 2) return null;
            const [a, b] = p.sort((x, y) => y - x), A = pickName(rng), B = pickName(rng), d = (a - b) * k;
            if (A === B) return null;
            const thing = rcFresh(rng, ['stickers', 'marbles', 'shells', 'cards', 'points'], 'ratio-things');
            return {
                clue: rc(rng, [
                    `${A} and ${B} share some ${thing} in the ratio $${a} : ${b}$. ${A} gets $${d}$ more than ${B}. How many ${thing} are there altogether?`,
                    `Some ${thing} are divided between ${A} and ${B} in the ratio $${a} : ${b}$. If ${A} has $${d}$ more than ${B}, find the total number of ${thing}.`,
                ]),
                ...number((a + b) * k, ` ${thing}`),
                worked: `The difference is $${a} - ${b} = ${a - b}$ parts, so one part is $${d} \\div ${a - b} = ${k}$. Total: $${a + b} \\times ${k} = ${(a + b) * k}$.`,
            };
        },
        function boxFromEdges(rng) {
            const p = parts3(rng, 5), k = ri(rng, 2, 6);
            if (!p || new Set(p).size < 3) return null;
            const e = 4 * sum(p) * k, [h, w, l] = p.map(v => v * k), V = h * w * l;
            return {
                clue: rc(rng, [
                    `The length, width and height of a rectangular box are in the ratio $${[...p].reverse().join(' : ')}$. All $12$ edges together measure $${e}$ cm. Find the volume of the box.`,
                    `$${e}$ cm of wire makes the $12$ edges of a rectangular prism with its length, width and height in the ratio $${[...p].reverse().join(' : ')}$. Find the volume of the prism.`,
                ]),
                ...number(V, ' cm³'),
                worked: `Length + width + height $= ${e} \\div 4 = ${e / 4}$ cm. One part: $${e / 4} \\div ${sum(p)} = ${k}$ cm. Volume $= ${l} \\times ${w} \\times ${h} = ${grp(V)}$ cm³`,
            };
        },
        function shareOfShare(rng) {
            const p = coprimePair(rng, 2, 7), pc = rc(rng, [10, 20, 25, 50]), k = ri(rng, 2, 20) * 10;
            if (!p) return null;
            const [a, b] = p, total = (a + b) * k, left = b * k * (100 - pc) / 100, [A, B] = [pickName(rng), pickName(rng)];
            if (A === B || !Number.isInteger(left)) return null;
            return {
                clue: rc(rng, [
                    `${A} and ${B} share $\\$${grp(total)}$ in the ratio $${a} : ${b}$. ${B} then spends $${pc}\\%$ of the share. How much does ${B} have left?`,
                    `$\\$${grp(total)}$ is divided between ${A} and ${B} in the ratio $${a} : ${b}$. After ${B} saves $${pc}\\%$ of that share, how much is left to spend?`,
                ]),
                ...dollars(left),
                worked: `${B}'s share: $${grp(total)} \\div ${a + b} \\times ${b} = \\$${grp(b * k)}$. ${100 - pc}% of it is left: $${(100 - pc) / 100} \\times ${b * k} = \\$${grp(left)}$`,
            };
        },
    ],
};

// ── Map scales: the plan of a room ───────────────────────────────────────────
// [room, its shortest and longest sensible side in metres]
const ROOMS = [['bedroom', 2.5, 6], ['kitchen', 2.5, 6], ['garage', 3, 8], ['classroom', 5, 12], ['library', 6, 24], ['courtyard', 5, 30], ['hall', 6, 30]];
const roomOf = (rng, L, W) => { const fit = ROOMS.filter(([, lo, hi]) => W >= lo && L <= hi); return fit.length ? rc(rng, fit)[0] : null; };
const plan = {
    Easy: [
        function realSide(rng) {
            const k = rc(rng, [2, 3, 4]), [a, b] = [ri(rng, 2, 9), ri(rng, 2, 6)], room = roomOf(rng, a * k, b * k);
            if (a <= b || a > 3 * b || !room) return null;
            const long = rng() < 0.5, v = long ? a : b;
            return {
                clue: rc(rng, [
                    `This is the plan of a ${room}. On the plan, $1$ cm represents $${k}$ m. Find the real ${long ? 'length' : 'width'} of the ${room}.`,
                    `The plan of a ${room} uses a scale of $1$ cm to $${k}$ m. What is the real ${long ? 'length' : 'width'}, in metres?`,
                ]),
                ...number(v * k, ' m'), worked: `The ${long ? 'length' : 'width'} on the plan is $${v}$ cm: $${v} \\times ${k} = ${v * k}$ m.`, diagram: rectangle(a, b, 'cm'),
            };
        },
    ],
    Medium: [
        function realPerimeter(rng) {
            const n = rc(rng, [50, 100, 200]), [a, b] = [ri(rng, 4, 14), ri(rng, 3, 10)], [L, W] = [a * n / 100, b * n / 100], room = roomOf(rng, L, W);
            if (a <= b || a > 3 * b || !room) return null;
            const around = rng() < 0.6;
            return {
                clue: around
                    ? rc(rng, [`The plan of a ${room} is drawn to a scale of $1 : ${n}$. Find the real perimeter of the ${room} in metres.`, `This plan of a ${room} has a scale of $1 : ${n}$. How many metres is it around the real ${room}?`])
                    : rc(rng, [`The plan of a ${room} is drawn to a scale of $1 : ${n}$. Find the real length and width in metres.`]),
                ...(around ? number(2 * (L + W), ' m') : { answer: `${L} m and ${W} m`, answerDisplay: `$${L}$ m and $${W}$ m` }),
                worked: `$${a} \\times ${n} = ${grp(a * n)}$ cm $= ${L}$ m and $${b} \\times ${n} = ${grp(b * n)}$ cm $= ${W}$ m.${around ? ` Perimeter $= 2 \\times (${L} + ${W}) = ${2 * (L + W)}$ m` : ''}`,
                diagram: rectangle(a, b, 'cm'),
            };
        },
    ],
    Hard: [
        function realArea(rng) {
            const n = rc(rng, [50, 100, 200]), [a, b] = [ri(rng, 4, 14), ri(rng, 3, 10)], [L, W] = [a * n / 100, b * n / 100], room = roomOf(rng, L, W), cost = rc(rng, [20, 25, 30, 35, 40, 45, 50, 60]);
            if (a <= b || a > 3 * b || !room) return null;
            const A = L * W, dear = rng() < 0.55;
            return {
                clue: dear ? rc(rng, [
                    `The plan of a ${room} is drawn to a scale of $1 : ${n}$. New flooring costs $\\$${cost}$ per square metre. Find the cost of covering the real floor.`,
                    `A floor plan has a scale of $1 : ${n}$. How much would it cost to tile the real ${room} floor at $\\$${cost}$ per m²?`,
                ]) : rc(rng, [`The plan of a ${room} is drawn to a scale of $1 : ${n}$. Find the real area of the floor in square metres.`, `This floor plan has a scale of $1 : ${n}$. Calculate the area of the real ${room} in m².`]),
                ...(dear ? dollars(A * cost) : number(A, ' m²')),
                worked: `Real sides: $${a} \\times ${n} = ${grp(a * n)}$ cm $= ${L}$ m and $${b} \\times ${n} = ${grp(b * n)}$ cm $= ${W}$ m. Area $= ${L} \\times ${W} = ${A}$ m²${dear ? `. Cost: $${A} \\times ${cost} = \\$${money(A * cost)}$` : ''}`,
                diagram: rectangle(a, b, 'cm'),
            };
        },
        function lShapedPlan(rng) {
            const n = rc(rng, [50, 100, 200]), d = { W: ri(rng, 6, 14), H: ri(rng, 5, 11), p: ri(rng, 2, 8), q: ri(rng, 2, 6) }, m = n / 100;
            if (d.p > d.W - 2 || d.q > d.H - 2 || d.W * m > 14 || d.H * m < 3) return null;
            const A = (d.W * d.H - d.p * d.q) * m * m, room = rc(rng, d.W * m > 9 ? ['courtyard', 'library', 'hall'] : ['classroom', 'courtyard', 'living room']);
            return {
                clue: rc(rng, [
                    `The plan shows an L-shaped ${room} drawn to a scale of $1 : ${n}$. Find the real area of the ${room} in square metres.`,
                    `This L-shaped ${room} is drawn on a plan with a scale of $1 : ${n}$. Calculate its real area in m².`,
                ]),
                ...number(A, ' m²'),
                worked: `$1$ cm on the plan is $${m}$ m. The large rectangle is $${d.W * m} \\times ${d.H * m} = ${d.W * d.H * m * m}$ m² and the missing corner is $${d.p * m} \\times ${d.q * m} = ${d.p * d.q * m * m}$ m². Area $= ${A}$ m²`,
                diagram: straight('L', d, 'cm'),
            };
        },
    ],
};

// ── Unit rates from a graph ──────────────────────────────────────────────────
const FOODS = [['apples', [2, 3, 4, 5]], ['rice', [2, 3]], ['cheese', [10, 12, 15, 20]], ['nuts', [15, 20, 25]], ['flour', [2, 3]], ['grapes', [5, 6, 8]]];
const amountGraph = (pts, o) => ({ type: 'distance-time', essential: true, pts, ...o });
function tank(rng) {
    const rate = rc(rng, [5, 10, 15, 20, 25, 30, 40, 50]), t = rc(rng, [4, 5, 6, 8, 10]), full = rate * t, yStep = rc(rng, [10, 20, 25, 50]);
    if (full % yStep || full / yStep < 3 || full / yStep > 8) return null;
    return { rate, t, full, yStep, axes: { xMax: t + 2, xStep: t > 6 ? 2 : 1, yMax: full + yStep, yStep, xTitle: 'Time (min)', yTitle: 'Water (L)' } };
}
const unitRate = {
    Easy: [
        function costGraph(rng) {
            const [food, prices] = rc(rng, FOODS), p = rc(rng, prices), kg = ri(rng, 4, 6);
            const top = p * kg, yStep = p, at = ri(rng, 2, kg), kind = rng() < 0.5;
            return {
                clue: kind
                    ? rc(rng, [`The graph shows the cost of ${food}. What is the cost per kilogram?`, `Use the graph to find the price of $1$ kg of ${food}.`])
                    : rc(rng, [`The graph shows the cost of ${food}. How much does $${at}$ kg cost?`, `Read the graph to find the cost of $${at}$ kg of ${food}.`]),
                ...(kind ? { answer: String(p), answerDisplay: `$\\$${p}$ per kg` } : dollars(p * at)),
                worked: kind ? `The line passes through $1$ kg at $\\$${p}$.` : `Go up from $${at}$ kg to the line, then across to $\\$${p * at}$.`,
                diagram: amountGraph([[0, 0], [kg, top]], { xMax: kg, xStep: 1, yMax: top + yStep, yStep, xTitle: 'Mass (kg)', yTitle: 'Cost ($)' }),
            };
        },
    ],
    Medium: [
        function fillingRate(rng) {
            const T = tank(rng);
            if (!T) return null;
            const out = rng() < 0.4;
            return {
                clue: out
                    ? rc(rng, ['The graph shows the water left in a tank as it empties. At what rate does it empty, in litres per minute?', 'Water runs out of a tank at a constant rate. Use the graph to find how many litres leave the tank each minute.'])
                    : rc(rng, ['The graph shows a tank being filled. At what rate does it fill, in litres per minute?', 'Water runs into a tank at a constant rate. Use the graph to find the rate in litres per minute.']),
                ...number(T.rate, ' L/min'), worked: `The amount changes by $${T.full}$ L in $${T.t}$ minutes: $${T.full} \\div ${T.t} = ${T.rate}$ L/min.`,
                diagram: amountGraph(out ? [[0, T.full], [T.t, 0]] : [[0, 0], [T.t, T.full]], T.axes),
            };
        },
    ],
    Hard: [
        function timeToFill(rng) {
            const T = tank(rng), size = T && T.rate * ri(rng, T.t + 4, 45);
            if (!T || size % 50) return null;
            return {
                clue: rc(rng, [
                    `The graph shows water running into a tank that holds $${grp(size)}$ L. At this rate, how many minutes will it take to fill the empty tank?`,
                    `A hose fills a pond at the constant rate shown on the graph. The pond holds $${grp(size)}$ L. How long, in minutes, does it take to fill from empty?`,
                ]),
                ...number(size / T.rate, ' minutes'), worked: `Rate: $${T.full} \\div ${T.t} = ${T.rate}$ L/min. Time: $${grp(size)} \\div ${T.rate} = ${size / T.rate}$ minutes.`,
                diagram: amountGraph([[0, 0], [T.t, T.full]], T.axes),
            };
        },
        function twoTaps(rng) {
            const [r1, r2] = [5 * ri(rng, 1, 6), 5 * ri(rng, 1, 6)], t = rc(rng, [4, 5, 6]), [slow, fast] = [Math.min(r1, r2), Math.max(r1, r2)], yStep = rc(rng, [10, 20, 25]), size = (slow + fast) * ri(rng, 4, 20);
            if (fast - slow < 10 || slow * t % yStep || fast * t % yStep || fast * t / yStep > 8 || size % 50) return null;
            const both = rng() < 0.5;
            return {
                clue: both
                    ? `The graph shows how much water each tap gives. Both taps run into an empty tank that holds $${grp(size)}$ L. How many minutes do they take to fill it together?`
                    : rc(rng, ['The graph shows how much water each tap gives. How many more litres per minute does tap A give than tap B?', 'Taps A and B are turned on together. Find the difference between their rates in litres per minute.']),
                ...(both ? number(size / (slow + fast), ' minutes') : number(fast - slow, ' L/min')),
                worked: `Tap A: $${fast * t} \\div ${t} = ${fast}$ L/min. Tap B: $${slow * t} \\div ${t} = ${slow}$ L/min. ${both ? `Together: $${fast} + ${slow} = ${fast + slow}$ L/min, so $${grp(size)} \\div ${fast + slow} = ${size / (slow + fast)}$ minutes.` : `Difference: $${fast} - ${slow} = ${fast - slow}$ L/min.`}`,
                diagram: amountGraph([[0, 0], [t, fast * t]], { xMax: t, xStep: 1, yMax: fast * t + yStep, yStep, xTitle: 'Time (min)', yTitle: 'Water (L)', name: 'A', other: { name: 'B', pts: [[0, 0], [t, slow * t]] } }),
            };
        },
        function percentLeft(rng) {
            const T = tank(rng), m = T && ri(rng, 1, T.t - 1), pc = T && (T.t - m) / T.t * 100;
            if (!T || !Number.isInteger(pc) || pc === 50) return null;
            return {
                clue: rc(rng, [
                    `The graph shows the water left in a tank as it empties. What percentage of the water is left after $${m}$ minute${m === 1 ? '' : 's'}?`,
                    `A full tank empties at a constant rate, as the graph shows. Find the percentage of the water still in the tank after $${m}$ minute${m === 1 ? '' : 's'}.`,
                ]),
                ...percent(pc), worked: `Rate: $${T.full} \\div ${T.t} = ${T.rate}$ L/min. After $${m}$ min: $${T.full} - ${T.rate * m} = ${T.full - T.rate * m}$ L left. $\\frac{${T.full - T.rate * m}}{${T.full}} \\times 100 = ${pc}\\%$`,
                diagram: amountGraph([[0, T.full], [T.t, 0]], T.axes),
            };
        },
        function comparePrices(rng) {
            const [food, prices] = rc(rng, FOODS), p = rc(rng, prices), kg = ri(rng, 4, 6), n = ri(rng, 3, 9), q = p + rc(rng, [-1, 1, 2]) * 0.5;
            if (p < 3) return null;
            return {
                clue: rc(rng, [
                    `The graph shows the cost of ${food} at Fresh Mart. At Corner Store, $${n}$ kg costs $\\$${money(q * n)}$. Which shop is cheaper, and by how much per kilogram?`,
                    `Fresh Mart sells ${food} at the price shown on the graph. Corner Store sells $${n}$ kg for $\\$${money(q * n)}$. Name the cheaper shop and the difference in price per kilogram.`,
                ]),
                ...word(`${q < p ? 'Corner Store' : 'Fresh Mart'}, $\\$${money(Math.abs(p - q))}$ per kg`),
                worked: `Fresh Mart: $\\$${money(p)}$ per kg. Corner Store: $\\$${money(q * n)} \\div ${n} = \\$${money(q)}$ per kg. Difference: $\\$${money(Math.abs(p - q))}$`,
                diagram: amountGraph([[0, 0], [kg, p * kg]], { xMax: kg, xStep: 1, yMax: p * kg + p, yStep: p, xTitle: 'Mass (kg)', yTitle: 'Cost at Fresh Mart ($)' }),
            };
        },
    ],
};

// Pictures are drawn on the grid, so their answers are exact; a price in cents still gets its usual note.
const from = (skill, exact = true) => ({ exclusive: false, fn: (rng, diff) => (skill[diff] ? attempt(() => { const q = rc(rng, skill[diff])(rng); return q && { ...q, exact }; }) : null) });

export const EXAM_OPS = {
    'Ratios & Rates': {
        'simplify': from(simplify),
        'equivalent': from(equivalent),
        'divide-ratio': from(divide),
        'map-scale': from(plan),
        'unit-rate': from(unitRate, false),
    },
};
