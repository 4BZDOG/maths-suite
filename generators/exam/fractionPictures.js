// generators/exam/fractionPictures.js — fractions read from a drawing, and fractions inside other topics
// (Fractions, Stage 4, MA4-FRC-C-01). Extra variants of the fraction skills:
//   simplify-convert — number lines, equal bars, angles and areas written as fractions
//   fraction-of      — bar models, areas, tanks and sector graphs; the rest, and the whole from a part
//   add-subtract     — shaded bars, jumps on a number line, perimeters and distances
//   multiply-divide  — repeated bars, a product as an area, rectangles, bottles, and speed

import { ri, rc, rcFresh, gcd, lcm, pickName, shuffled } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';
import { dollars, mixed, mixedTex, number } from '../shared/answers.js';
import { holed, straight } from '../shared/compoundShapes.js';
import { columnData, columnGraph } from '../shared/graphs.js';

const attempt = firstOf(400);
const F = (n, d) => `\\frac{${n}}{${d}}`;
const low = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
// n/d, then its simplest form when that is different.
const cancelled = (n, d) => (gcd(n, d) > 1 || n > d ? `${F(n, d)} = ${mixedTex(n, d)}` : F(n, d));
const proper = (rng, dens) => { const d = rc(rng, dens), n = ri(rng, 1, d - 1); return gcd(n, d) === 1 ? [n, d] : null; };
const plainMixed = (n, d) => mixedTex(n, d).replace(/^(\d+)\\frac/, '$1 \\frac').replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2');
const SIMPLEST = ' in {{constraint:simplest form}}';

const bars = (...rows) => ({ type: 'fraction', kind: 'strips', essential: true, rows: rows.map(([shaded, parts, s]) => ({ parts, shaded, ...(s ? { s } : {}) })) });
const oneBar = (shaded, parts) => ({ type: 'fraction', kind: 'bar', essential: true, parts, shaded });
const line = (to, d, marks, jumps) => ({ type: 'number-line', essential: true, from: 0, to, step: 1 / d, labelEvery: d, marks, ...(jumps ? { jumps } : {}) });
// A rectangle whose sides are written as fractions, or as '?'
const plate = (W, H, names, extra) => straight('R', { W, H }, 'm', Object.keys(names).map(Number), names, extra);
const sector = (names, shares, labels) => ({ type: 'sector-graph', essential: true, parts: names.map((name, i) => ({ name, share: shares[i], ...(labels[i] ? { s: labels[i] } : {}) })) });
const TRAVEL = ['Bus', 'Car', 'Walk', 'Train', 'Bike'];

// ── Simplify and convert ─────────────────────────────────────────────────────
const convert = {
    Easy: [
        function pointOnLine(rng) {
            const f = proper(rng, [3, 4, 5, 6, 7, 8, 9, 10]);
            if (!f) return null;
            const [n, d] = f;
            return {
                clue: rc(rng, [
                    'What fraction does the point A show on this number line?',
                    'The number line from 0 to 1 is divided into equal parts. Write the number at A as a fraction.',
                ]),
                ...mixed(n, d), worked: `There are $${d}$ equal parts from $0$ to $1$, and A is $${n}$ of them along: $${F(n, d)}$.`, diagram: line(1, d, [{ v: n / d, s: 'A' }]),
            };
        },
        function sameLength(rng) {
            const f = proper(rng, [2, 3, 4, 5]), k = ri(rng, 2, 4);
            if (!f || f[1] * k > 15) return null;
            const [n, d] = f;
            return {
                clue: rc(rng, [
                    `The two bars are the same length, and the same amount is shaded. Use them to complete $${F(n, d)} = ${F('\\square', d * k)}$.`,
                    `Use the shaded bars to find the missing number in $${F(n, d)} = ${F('\\square', d * k)}$.`,
                ]),
                ...number(n * k), worked: `The second bar has $${n * k}$ of its $${d * k}$ parts shaded: $${F(n, d)} = ${F(n * k, d * k)}$.`, diagram: bars([n, d], [n * k, d * k]),
            };
        },
    ],
    Medium: [
        function pastOne(rng) {
            const d = rc(rng, [2, 3, 4, 5]), to = d === 5 ? 2 : rc(rng, [2, 3]), n = ri(rng, d + 1, to * d - 1), top = rng() < 0.5;
            if (gcd(n, d) !== 1) return null;
            const whole = Math.floor(n / d), rest = n - whole * d;
            return {
                clue: rc(rng, [
                    `Write the number at A on this number line as ${top ? 'an improper fraction' : 'a mixed number'}.`,
                    `The point A is marked on the number line. Which ${top ? 'improper fraction' : 'mixed number'} does it show?`,
                ]),
                ...(top ? { answer: `${n}/${d}`, answerDisplay: `$${F(n, d)}$` } : mixed(n, d)),
                worked: top ? `Each part is $${F(1, d)}$, and A is $${n}$ parts from $0$: $${F(n, d)}$.` : `A is $${rest}$ of the $${d}$ equal parts past $${whole}$: $${mixedTex(n, d)}$.`,
                diagram: line(to, d, [{ v: n / d, s: 'A' }]),
            };
        },
        function partOfTotal(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const total = D.v.reduce((t, v) => t + v, 0), v = D.v[D.i], [n, d] = low(v, total);
            if (d === total || d > 20) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${D.shows}. What fraction of the ${D.one} ${D.at(D.i)}?`,
                    `Use the graph to find the total. What fraction of all the ${D.one} ${D.at(D.i)}?`,
                ]).replace(/\?$/, '? Answer' + SIMPLEST + '.'),
                ...mixed(n, d), worked: `Total $= ${D.v.join(' + ')} = ${total}$, so the fraction is $${cancelled(v, total)}$.`, diagram: columnGraph(D),
            };
        },
        function angleOfCircle(rng) {
            const angles = [15 * ri(rng, 2, 14), 15 * ri(rng, 2, 12)], last = 360 - angles[0] - angles[1], names = shuffled(rng, TRAVEL).slice(0, 3);
            if (last < 30 || new Set([...angles, last]).size < 3) return null;
            const [n, d] = low(angles[0], 360);
            return {
                clue: rc(rng, [
                    `The sector graph shows how a group of students get to school. What fraction of them is in the ${names[0]} sector? Answer${SIMPLEST}.`,
                    `Use the angle at the centre to write the ${names[0]} sector as a fraction of the whole circle${SIMPLEST}.`,
                ]),
                ...mixed(n, d), worked: `A full circle is $360$°: $${cancelled(angles[0], 360)}$.`, diagram: sector(names, [...angles, last], [`${angles[0]}°`, `${angles[1]}°`, `${last}°`]),
            };
        },
    ],
    Hard: [
        function areaAsFraction(rng) {
            const [W, H] = [ri(rng, 8, 16), ri(rng, 6, 12)], [w, h] = [ri(rng, 3, W - 2), ri(rng, 3, H - 2)], all = W * H, rest = all - w * h, inside = rng() < 0.4, top = inside ? w * h : rest, [n, d] = low(top, all);
            if (W <= H || w <= h || d > 20 || d === all || w < W * 0.4 || h < H * 0.4) return null;
            const [inner, outer] = rc(rng, [['pond', 'lawn'], ['pool', 'paving'], ['garden bed', 'grass']]);
            return {
                clue: rc(rng, [
                    `The plan shows a rectangular ${inner} inside a rectangular yard. The rest of the yard is ${outer}. What fraction of the yard is ${inside ? `the ${inner}` : outer}? Answer in simplest form.`,
                    `The inner rectangle is a ${inner} and everything around it is ${outer}. Work out, in simplest form, the fraction of the whole area that is ${inside ? `the ${inner}` : outer}.`,
                ]),
                ...mixed(n, d), worked: `Whole: $${W} \\times ${H} = ${all}$ m². Inside: $${w} \\times ${h} = ${w * h}$ m².${inside ? '' : ` ${outer[0].toUpperCase() + outer.slice(1)}: $${all} - ${w * h} = ${rest}$ m².`} Fraction: $${cancelled(top, all)}$.`,
                diagram: holed({ W, H, w, h }, 'm'),
            };
        },
        function halfway(rng) {
            const d = rc(rng, [4, 5, 6, 8, 10]), a = ri(rng, 1, d - 2), b = ri(rng, a + 1, d - 1);
            if ((a + b) % 2 === 0 || b - a > 5) return null;
            return {
                clue: rc(rng, [
                    'Point C (not drawn) is halfway between A and B on the number line. What fraction does C show?',
                    'Find the fraction that is exactly halfway between the two numbers marked on the number line.',
                ]),
                ...mixed(a + b, 2 * d), worked: `A $= ${F(a, d)} = ${F(2 * a, 2 * d)}$ and B $= ${F(b, d)} = ${F(2 * b, 2 * d)}$. Halfway between them is $${cancelled(a + b, 2 * d)}$.`,
                diagram: line(1, d, [{ v: a / d, s: 'A' }, { v: b / d, s: 'B' }]),
            };
        },
        function missingSector(rng) {
            const [a, b] = [5 * ri(rng, 10, 36), 5 * ri(rng, 10, 36)], last = 360 - a - b, names = shuffled(rng, TRAVEL).slice(0, 3), [n, d] = low(last, 360);
            if (last < 40 || a === b || d > 24) return null;
            return {
                clue: rc(rng, [
                    `The sector graph shows how some students travel to school. Find the missing angle, then write the ${names[2]} sector as a fraction of the circle in simplest form.`,
                    `One angle is missing from this sector graph. What fraction of the students, in simplest form, is in the ${names[2]} sector?`,
                ]),
                ...mixed(n, d), worked: `Missing angle: $360 - ${a} - ${b} = ${last}$°. Fraction: $${cancelled(last, 360)}$.`, diagram: sector(names, [a, b, last], [`${a}°`, `${b}°`, '?']),
            };
        },
    ],
};

// ── Fraction of an amount ────────────────────────────────────────────────────
const amountOf = {
    Easy: [
        function shadedBar(rng) {
            const f = proper(rng, [3, 4, 5, 6, 8, 10]), k = ri(rng, 2, 12);
            if (!f) return null;
            const [n, d] = f, [things, one] = rc(rng, [['students in a class', 'students'], ['pages in a book', 'pages'], ['minutes of a lesson', 'minutes'], ['stickers in a pack', 'stickers'], ['seats in a cinema', 'seats']]), N = d * k;
            const [lo, hi] = { students: [18, 30], pages: [40, 120], minutes: [30, 80], stickers: [12, 100], seats: [60, 120] }[one];
            if (N < lo || N > hi) return null;
            return {
                clue: rc(rng, [
                    `The whole bar stands for the $${N}$ ${things}. How many ${one} does the shaded part stand for?`,
                    `This bar stands for $${N}$ ${one}, split into equal parts. Find the number of ${one} in the shaded part.`,
                ]),
                ...number(n * k, ` ${one}`), unit: one, worked: n === 1 ? `The shaded part is one of $${d}$ equal parts: $${N} \\div ${d} = ${k}$.` : `One part is $${N} \\div ${d} = ${k}$, so $${n}$ parts are $${n} \\times ${k} = ${n * k}$.`, diagram: oneBar(n, d),
            };
        },
        function slices(rng) {
            const d = rc(rng, [4, 5, 6, 8, 10]), n = ri(rng, 1, d - 1), g = 10 * ri(rng, 4, 15), what = rc(rng, ['cake', 'pizza', 'pie']);
            if (gcd(n, d) !== 1 || n === 1) return null;
            return {
                clue: rc(rng, [
                    `A ${what} with a mass of $${grp(d * g)}$ g is cut into $${d}$ equal slices. Find the mass of the shaded slices.`,
                    `The circle shows a ${what} cut into equal slices. The whole ${what} has a mass of $${grp(d * g)}$ g. What is the mass of the shaded part?`,
                ]),
                ...number(n * g, ' g'), worked: `One slice is $${d * g} \\div ${d} = ${g}$ g, so $${n}$ slices are $${n} \\times ${g} = ${n * g}$ g.`, diagram: { type: 'fraction', kind: 'pie', essential: true, parts: d, shaded: n },
            };
        },
    ],
    Medium: [
        function wholeFromPart(rng) {
            const f = proper(rng, [3, 4, 5, 6, 8, 10]), k = ri(rng, 3, 15);
            if (!f || f[0] < 2) return null;
            const [n, d] = f, one = rc(rng, ['students', 'pages', 'stickers', 'kilometres', 'dollars']);
            if (one === 'students' && d * k > 120) return null;
            const what = one === 'dollars' ? `$\\$${n * k}$` : `$${n * k}$ ${one}`;
            return {
                clue: rc(rng, [
                    `The shaded part of this bar stands for ${what}. What does the whole bar stand for?`,
                    `The bar is split into equal parts, and the shaded part is worth ${what}. Find the value of the whole bar.`,
                ]),
                ...(one === 'dollars' ? dollars(d * k) : number(d * k, ` ${one}`)), worked: `One part is $${n * k} \\div ${n} = ${k}$, so the whole bar is $${d} \\times ${k} = ${d * k}$.`, diagram: oneBar(n, d),
            };
        },
        function partOfArea(rng) {
            const [L, W] = [ri(rng, 5, 24), ri(rng, 3, 15)], f = proper(rng, [3, 4, 5, 6, 8]), A = L * W;
            if (!f || L <= W || L > 3 * W || A % f[1]) return null;
            const [n, d] = f, [place, use] = rc(rng, [['yard', 'covered with lawn'], ['garden', 'planted with vegetables'], ...(A >= 200 ? [['school hall', 'covered with seats']] : []), ['farm shed', 'used for storage']]), rest = rng() < 0.4, top = rest ? d - n : n, ans = A / d * top;
            return {
                clue: rc(rng, rest
                    ? [`The plan shows a ${place}. $${F(n, d)}$ of it is ${use}. Find the area that is left.`, `$${F(n, d)}$ of this ${place} is ${use}. What area is not ${use}?`]
                    : [`The plan shows a ${place}. $${F(n, d)}$ of it is ${use}. Find the area of that part.`, `What area is ${use} if it is $${F(n, d)}$ of this ${place}?`]),
                ...number(ans, ' m²'), worked: `Area $= ${L} \\times ${W} = ${A}$ m². ${rest ? `$${F(top, d)}$ is left: ` : ''}$${F(top, d)} \\times ${A} = ${ans}$ m².`, diagram: plate(L, W, { 0: `${L} m`, 1: `${W} m` }),
            };
        },
    ],
    Hard: [
        function costOfPart(rng) {
            const [L, W] = [ri(rng, 6, 20), ri(rng, 4, 14)], f = proper(rng, [3, 4, 5, 6, 8]), A = L * W, price = rc(rng, [8, 12, 15, 20, 25, 30, 45, 60]);
            if (!f || L <= W || L > 2.5 * W || A % f[1]) return null;
            const [n, d] = f, [place, job] = rc(rng, [['yard', 'paved'], ['courtyard', 'tiled'], ['garden', 'covered with turf']]), part = A / d * (d - n);
            return {
                clue: rc(rng, [
                    `$${F(n, d)}$ of this ${place} is already ${job}. The rest is to be ${job} at $\\$${price}$ per square metre. Find the cost.`,
                    `The plan shows a ${place}. After $${F(n, d)}$ of it has been ${job}, how much will it cost to finish the job at $\\$${price}$ per square metre?`,
                ]),
                ...dollars(part * price), worked: `Area $= ${L} \\times ${W} = ${A}$ m². $${F(d - n, d)}$ is left: $${F(d - n, d)} \\times ${A} = ${part}$ m². Cost: $${part} \\times ${price} = \\$${part * price}$.`,
                diagram: plate(L, W, { 0: `${L} m`, 1: `${W} m` }),
            };
        },
        function tankPartFull(rng) {
            const [l, w, h] = [10 * ri(rng, 5, 12), 10 * ri(rng, 3, 5), 10 * ri(rng, 3, 6)], f = proper(rng, [3, 4, 5, 6, 8, 10]), litres = l * w * h / 1000;
            if (!f || litres % f[1]) return null;
            const [n, d] = f, add = rng() < 0.5, ans = litres / d * (add ? d - n : n);
            return {
                clue: rc(rng, add
                    ? [`This fish tank is $${F(n, d)}$ full of water. How many more litres are needed to fill it?`, `Water fills $${F(n, d)}$ of the tank. Find the number of litres that must be added to fill it.`]
                    : [`This fish tank is filled with water to $${F(n, d)}$ of its volume. How many litres of water does it hold?`, `The tank is $${F(n, d)}$ full. Find the amount of water in it, in litres.`]),
                ...number(ans, ' L'), unit: 'L', worked: `$V = ${l} \\times ${w} \\times ${h} = ${grp(l * w * h)}$ cm³, which is $${litres}$ L. $${F(add ? d - n : n, d)} \\times ${litres} = ${ans}$ L.`,
                diagram: { type: 'solid', kind: 'tank', essential: true, dims: { l, w, h }, unit: 'cm', find: 'capacity' },
            };
        },
        function wholeFromRest(rng) {
            const a = proper(rng, [3, 4, 5, 6]), b = proper(rng, [3, 4, 5, 6, 8]);
            if (!a || !b || a[1] === b[1]) return null;
            const D = lcm(a[1], b[1]), used = a[0] * D / a[1] + b[0] * D / b[1], left = D - used, k = ri(rng, 2, 9), N = D * k, names = shuffled(rng, ['Soccer', 'Netball', 'Tennis', 'Cricket', 'Hockey']).slice(0, 3);
            if (left < D / 8 || N < 30 || N > 360) return null;
            return {
                clue: rc(rng, [
                    `The sector graph shows the sport chosen by each student in a year group. $${left * k}$ students chose ${names[2]}. How many students are in the year group?`,
                    `Two sectors are labelled with their fraction of the circle, and ${names[2]} was chosen by $${left * k}$ students. Find the total number of students.`,
                ]),
                ...number(N, ' students'), unit: 'students',
                worked: `$${names[2]}$ is $1 - ${F(a[0], a[1])} - ${F(b[0], b[1])} = ${cancelled(left, D)}$ of the students. The total is $${left * k} \\div ${F(...low(left, D))} = ${N}$.`.replace(`$${names[2]}$`, names[2]),
                diagram: sector(names, [a[0] / a[1] * 360, b[0] / b[1] * 360, left / D * 360], [`${a[0]}/${a[1]}`, `${b[0]}/${b[1]}`]),
            };
        },
        function fractionOfRest(rng) {
            const a = proper(rng, [2, 3, 4, 5]), b = proper(rng, [2, 3, 4, 5]), name = pickName(rng), k = ri(rng, 1, 8);
            if (!a || !b) return null;
            const [what, unit, lo, hi, first, next] = rcFresh(rng, [
                ['has', '\\$', 40, 400, 'spends', 'on clothes and'], ['fills a tank with', ' L', 60, 600, 'uses', 'on the garden and'], ['has a book of', ' pages', 80, 400, 'reads', 'on Friday and'],
            ], 'rest-scenes');
            const N = a[1] * b[1] * 5 * k, rest = N / a[1] * (a[1] - a[0]), left = rest / b[1] * (b[1] - b[0]);
            if (N < lo || N > hi || !Number.isInteger(left)) return null;
            const money = unit === '\\$', all = money ? `$\\$${N}$` : `$${N}$${unit}`;
            return {
                clue: `${name} ${what} ${all}. ${name} ${first} $${F(...a)}$ of it ${next} then $${F(...b)}$ of what is left${rng() < 0.5 ? ' on food' : ''}. How much is left now?`
                    .replace(' on food', money ? ' on food' : '').replace('How much is left now', unit === ' pages' ? 'How many pages are left to read' : unit === ' L' ? 'How many litres are left' : 'How much money is left'),
                ...(money ? dollars(left) : number(left, unit)), worked: `First $${F(a[1] - a[0], a[1])}$ is left: $${F(a[1] - a[0], a[1])} \\times ${N} = ${rest}$. Then $${F(b[1] - b[0], b[1])} \\times ${rest} = ${left}$.`,
            };
        },
    ],
};

// ── Add and subtract ─────────────────────────────────────────────────────────
const sumOver = (a, b, sign = '+') => {
    const D = lcm(a[1], b[1]), [x, y] = [a[0] * D / a[1], b[0] * D / b[1]], t = sign === '+' ? x + y : x - y;
    return { D, x, y, t, tex: `${F(x, D)} ${sign} ${F(y, D)} = ${cancelled(t, D)}` };
};
const addSubtract = {
    Easy: [
        function twoBars(rng) {
            const d = rc(rng, [4, 5, 6, 8, 9, 10, 12]), a = ri(rng, 1, d - 2), b = ri(rng, 1, d - a - 1);
            return {
                clue: rc(rng, [
                    'Each bar is one whole. Add the shaded parts and write the total as a fraction.',
                    'The two bars are the same size. What fraction of one bar is shaded altogether?',
                ]),
                ...mixed(a + b, d), worked: `$${F(a, d)} + ${F(b, d)} = ${cancelled(a + b, d)}$`, diagram: bars([a, d], [b, d]),
            };
        },
        function jump(rng) {
            const d = rc(rng, [4, 5, 6, 7, 8, 9, 10]), a = ri(rng, 1, d - 2), b = ri(rng, 2, d - 1), back = rng() < 0.35, end = back ? a + b - b : a + b, from = back ? a + b : a;
            if (a + b >= d) return null;
            return {
                clue: back
                    ? rc(rng, [`The jump starts at $${F(from, d)}$ and goes back $${F(b, d)}$. What fraction does it land on?`, `Use the number line to find $${F(from, d)} - ${F(b, d)}$.`])
                    : rc(rng, [`The jump starts at $${F(from, d)}$ and goes forward $${F(b, d)}$. What fraction does it land on?`, `Use the number line to find $${F(from, d)} + ${F(b, d)}$.`]),
                ...mixed(end, d), worked: `$${F(from, d)} ${back ? '-' : '+'} ${F(b, d)} = ${cancelled(end, d)}$`, diagram: line(1, d, [{ v: from / d, s: null }], [{ from: from / d, to: end / d, s: `${back ? '−' : '+'} ${b}/${d}` }]),
            };
        },
        function notShaded(rng) {
            const d = rc(rng, [5, 6, 8, 9, 10, 12]), n = ri(rng, 1, d - 1), pie = rng() < 0.5;
            return {
                clue: rc(rng, [`What fraction of this ${pie ? 'circle' : 'bar'} is {{concept:not}} shaded?`, `The ${pie ? 'circle' : 'bar'} is one whole. Subtract the shaded fraction from $1$ to find the part that is not shaded.`]),
                ...mixed(d - n, d), worked: `$1 - ${F(n, d)} = ${cancelled(d - n, d)}$`, diagram: { type: 'fraction', kind: pie ? 'pie' : 'bar', essential: true, parts: d, shaded: n },
            };
        },
    ],
    Medium: [
        function unlikeBars(rng) {
            const a = proper(rng, [2, 3, 4, 5, 6]), b = proper(rng, [3, 4, 5, 6, 8, 10]);
            if (!a || !b || a[1] === b[1]) return null;
            const more = rng() < 0.4 && a[0] / a[1] !== b[0] / b[1], [x, y] = more && a[0] / a[1] < b[0] / b[1] ? [b, a] : [a, b], S = sumOver(x, y, more ? '-' : '+');
            return {
                clue: more
                    ? rc(rng, ['Each bar is one whole. How much more is shaded in one bar than in the other?', 'Write the difference between the two shaded amounts as a fraction of one bar.'])
                    : rc(rng, ['Each bar is one whole. Add the two shaded amounts.', 'The bars are the same size but have different parts. Find the total amount shaded.']),
                ...mixed(S.t, S.D), worked: `$${F(...x)} ${more ? '-' : '+'} ${F(...y)} = ${S.tex}$`, diagram: bars(a, b),
            };
        },
        function perimeterOfPlate(rng) {
            const a = proper(rng, [2, 3, 4, 5, 6, 8]), b = proper(rng, [2, 3, 4, 5, 6, 8]);
            if (!a || !b || a[1] === b[1] || a[0] / a[1] < b[0] / b[1] * 1.15 || a[0] / a[1] > b[0] / b[1] * 3) return null;
            const S = sumOver(a, b), half = rng() < 0.4;
            return {
                clue: half
                    ? rc(rng, ['Find the length plus the width of this rectangle.', 'A strip of tape runs along one long side and one short side of the rectangle. How long is the tape?'])
                    : rc(rng, ['Find the perimeter of this rectangle.', 'What is the distance around the edge of this rectangular tile?']),
                ...mixed(half ? S.t : 2 * S.t, S.D, ' m'), worked: `$${F(...a)} + ${F(...b)} = ${S.tex}$ m${half ? '' : `. Perimeter: $2 \\times ${F(...low(S.t, S.D))} = ${mixedTex(2 * S.t, S.D)}$ m`}`,
                diagram: plate(a[0] / a[1] * 10, b[0] / b[1] * 10, { 0: `${a[0]}/${a[1]} m`, 1: `${b[0]}/${b[1]} m` }),
            };
        },
        function restOfBar(rng) {
            const a = proper(rng, [2, 3, 4, 5]), b = proper(rng, [3, 4, 5, 6, 8]);
            if (!a || !b || a[1] === b[1]) return null;
            const S = sumOver(a, b), left = S.D - S.t;
            if (left / S.D < 0.12 || Math.min(a[0] / a[1], b[0] / b[1]) < 0.15) return null;
            return {
                clue: rc(rng, [
                    'The whole bar is $1$. Find the fraction marked "?".',
                    'Two parts of this bar are labelled with their fraction of the whole. What fraction is the third part?',
                ]),
                ...mixed(left, S.D), worked: `$${F(...a)} + ${F(...b)} = ${S.tex}$, so $1 - ${F(...low(S.t, S.D))} = ${F(...low(left, S.D))}$.`,
                diagram: { type: 'divided-bar', essential: true, parts: [{ name: '', share: a[0] / a[1], s: `${a[0]}/${a[1]}` }, { name: '', share: b[0] / b[1], s: `${b[0]}/${b[1]}` }, { name: '', share: left / S.D, s: '?' }] },
            };
        },
    ],
    Hard: [
        function missingLeg(rng) {
            const [a, b, c] = [mixedFraction(rng, 1, 4), mixedFraction(rng, 1, 4), mixedFraction(rng, 1, 3)];
            if (!a || !b || !c || new Set([a[1], b[1], c[1]]).size < 2) return null;
            const D = [a[1], b[1], c[1]].reduce(lcm), [x, y, z] = [a, b, c].map(([n, d]) => n * D / d), total = x + y + z;
            if (D > 24) return null;
            const place = rc(rng, ['a walking track', 'a bike path', 'a river trip']);
            return {
                clue: `The bar shows the three stages of ${place}, in kilometres. ${rc(rng, [`The whole trip is $${mixedTex(total, D)}$ km. Find the length of the last stage.`, `How long is the last stage if the whole trip is $${mixedTex(total, D)}$ km?`])}`,
                ...mixed(z, D, ' km'), worked: `$${mixedTex(...a)} + ${mixedTex(...b)} = ${mixedTex(x + y, D)}$ km, so $${mixedTex(total, D)} - ${mixedTex(x + y, D)} = ${mixedTex(z, D)}$ km.`,
                diagram: { type: 'divided-bar', essential: true, parts: [{ name: '', share: x, s: plainMixed(...a) }, { name: '', share: y, s: plainMixed(...b) }, { name: '', share: z, s: '?' }] },
            };
        },
        function perimeterOfL(rng) {
            const a = mixedFraction(rng, 1, 5), b = mixedFraction(rng, 1, 4);
            if (!a || !b || a[1] === b[1]) return null;
            const [W, H] = [a[0] / a[1], b[0] / b[1]], S = sumOver(a, b);
            if (W <= H * 1.1 || W > H * 2.2) return null;
            return {
                clue: rc(rng, [
                    'Every corner of this L-shape is a right angle. Only its full width and height are given. Find its perimeter.',
                    'Use the two measurements on this L-shape to work out its perimeter. All its corners are square.',
                ]),
                ...mixed(2 * S.t, S.D, ' m'),
                worked: `The short sides make up the same width and height as a rectangle, so $P = 2 \\times (${mixedTex(...a)} + ${mixedTex(...b)}) = 2 \\times ${mixedTex(S.t, S.D)} = ${mixedTex(2 * S.t, S.D)}$ m.`,
                diagram: straight('L', { W, H, p: W * 0.45, q: H * 0.45 }, 'm', [0, 5], { 0: `${plainMixed(...a)} m`, 5: `${plainMixed(...b)} m` }),
            };
        },
        function sideFromPerimeter(rng) {
            const a = mixedFraction(rng, 1, 4), b = mixedFraction(rng, 0, 3);
            if (!a || !b || a[1] === b[1]) return null;
            const [W, H] = [a[0] / a[1], b[0] / b[1]], S = sumOver(a, b);
            if (W <= H * 1.15 || W > H * 2.6 || S.D > 24) return null;
            return {
                clue: rc(rng, [
                    `The perimeter of this rectangle is $${mixedTex(2 * S.t, S.D)}$ m. Find its width.`,
                    `It takes $${mixedTex(2 * S.t, S.D)}$ m of edging to go around this rectangular garden bed. How wide is the bed?`,
                ]),
                ...mixed(b[0], b[1], ' m'), worked: `Length plus width is half the perimeter: $${mixedTex(2 * S.t, S.D)} \\div 2 = ${mixedTex(S.t, S.D)}$ m. Width: $${mixedTex(S.t, S.D)} - ${mixedTex(...a)} = ${mixedTex(...b)}$ m.`,
                diagram: plate(W, H, { 0: `${plainMixed(...a)} m`, 1: '?' }),
            };
        },
    ],
};
// A mixed number between lo and hi, as a fraction in simplest form; with lo = 0 it may be less than 1.
function mixedFraction(rng, lo, hi, dens = [2, 3, 4, 5, 6, 8]) {
    const f = proper(rng, dens), whole = ri(rng, lo, hi);
    return f && [whole * f[1] + f[0], f[1]];
}

// ── Multiply and divide ──────────────────────────────────────────────────────
const multiplyDivide = {
    Easy: [
        function repeated(rng) {
            const f = proper(rng, [3, 4, 5, 6, 8]), k = ri(rng, 2, 4);
            if (!f) return null;
            const [n, d] = f;
            return {
                clue: rc(rng, [
                    `Each bar is one whole. The picture shows $${k} \\times ${F(n, d)}$. Work out the total amount shaded.`,
                    `There are $${k}$ equal bars with $${F(n, d)}$ of each one shaded. Use multiplication to find the total shaded.`,
                ]),
                ...mixed(k * n, d), worked: `$${k} \\times ${F(n, d)} = ${cancelled(k * n, d)}$`, diagram: bars(...Array.from({ length: k }, () => [n, d])),
            };
        },
    ],
    Medium: [
        function productAsArea(rng) {
            const a = proper(rng, [2, 3, 4, 5, 6]), b = proper(rng, [2, 3, 4, 5]);
            if (!a || !b) return null;
            return {
                clue: rc(rng, [
                    `The square has been cut into equal parts to show $${F(...a)} \\times ${F(...b)}$. What fraction of the square is shaded darkest?`,
                    `$${F(...a)}$ of the square is shaded one way and $${F(...b)}$ of it the other way. Find the fraction that is shaded twice.`,
                ]),
                ...mixed(a[0] * b[0], a[1] * b[1]), worked: `$${F(...a)} \\times ${F(...b)} = ${F(`${a[0]} \\times ${b[0]}`, `${a[1]} \\times ${b[1]}`)} = ${cancelled(a[0] * b[0], a[1] * b[1])}$`,
                diagram: { type: 'fraction', kind: 'area', essential: true, cols: a[1], rows: b[1], across: a[0], down: b[0] },
            };
        },
        function areaOfPlate(rng) {
            const a = proper(rng, [2, 3, 4, 5, 6, 8, 10]), b = proper(rng, [2, 3, 4, 5, 6, 8, 10]);
            if (!a || !b || a[0] / a[1] < b[0] / b[1] * 1.1 || a[0] / a[1] > b[0] / b[1] * 3) return null;
            return {
                clue: rc(rng, ['Find the area of this rectangle.', 'The rectangle is a sheet of plywood. What is its area?', 'Multiply the side lengths to find the area of this rectangular mat.']),
                ...mixed(a[0] * b[0], a[1] * b[1], ' m²'), worked: `$A = ${F(...a)} \\times ${F(...b)} = ${cancelled(a[0] * b[0], a[1] * b[1])}$ m²`,
                diagram: plate(a[0] / a[1] * 10, b[0] / b[1] * 10, { 0: `${a[0]}/${a[1]} m`, 1: `${b[0]}/${b[1]} m` }),
            };
        },
        function equalJumps(rng) {
            const f = proper(rng, [2, 3, 4, 5]), to = ri(rng, 2, 6);
            if (!f || (to * f[1]) % f[0] || to * f[1] > 20 || to * f[1] / f[0] < 3) return null;
            const [n, d] = f, k = to * d / n;
            return {
                clue: rc(rng, [
                    `Each jump on the number line is $${F(n, d)}$. How many jumps does it take to get from $0$ to $${to}$?`,
                    `The first jump is shown. How many jumps of $${F(n, d)}$ are there in $${to}$?`,
                ]),
                ...number(k), worked: `$${to} \\div ${F(n, d)} = ${to} \\times ${F(d, n)} = ${k}$`, diagram: line(to, d, [], [{ from: 0, to: n / d, s: `${n}/${d}` }]),
            };
        },
    ],
    Hard: [
        function areaMixed(rng) {
            const a = mixedFraction(rng, 1, 4), b = mixedFraction(rng, 1, 3), tri = rng() < 0.4;
            if (!a || !b) return null;
            const [W, H] = [a[0] / a[1], b[0] / b[1]], n = a[0] * b[0], d = a[1] * b[1] * (tri ? 2 : 1);
            if (W <= H * 1.1 || W > H * 2.5 || low(n, d)[1] > 24) return null;
            const names = [`${plainMixed(...a)} m`, `${plainMixed(...b)} m`];
            return {
                clue: tri
                    ? rc(rng, ['Find the area of this right-angled triangle.', 'A sail has the shape of this right-angled triangle. What is its area?'])
                    : rc(rng, ['Find the area of this rectangular garden bed.', 'What area of wall does this rectangular mural cover?']),
                ...mixed(n, d, ' m²'), worked: `$A = ${tri ? `${F(1, 2)} \\times ` : ''}${mixedTex(...a)} \\times ${mixedTex(...b)} = ${tri ? `${F(1, 2)} \\times ` : ''}${F(...a)} \\times ${F(...b)} = ${cancelled(n, d)}$ m²`,
                diagram: tri ? { type: 'compound', essential: true, pts: [[0, 0], [W, 0], [0, H]], sides: [{ i: 0, s: names[0] }, { i: 2, s: names[1] }] } : plate(W, H, { 0: names[0], 1: names[1] }),
            };
        },
        function sideFromArea(rng) {
            const a = mixedFraction(rng, 1, 4), b = mixedFraction(rng, 0, 2);
            if (!a || !b) return null;
            const [W, H] = [a[0] / a[1], b[0] / b[1]], A = low(a[0] * b[0], a[1] * b[1]);
            if (W <= H * 1.1 || W > H * 3 || A[1] > 16 || A[1] === 1) return null;
            return {
                clue: rc(rng, [
                    `The area of this rectangle is $${mixedTex(...A)}$ m². Find its width.`,
                    `A rectangular mat covers $${mixedTex(...A)}$ m². Its length is marked on the diagram. How wide is it?`,
                ]),
                ...mixed(b[0], b[1], ' m'), worked: `Width $= ${mixedTex(...A)} \\div ${mixedTex(...a)} = ${F(...A)} \\times ${F(a[1], a[0])} = ${mixedTex(...b)}$ m`,
                diagram: plate(W, H, { 0: `${plainMixed(...a)} m`, 1: '?' }),
            };
        },
        function bottles(rng) {
            const cup = proper(rng, [3, 4, 5, 8]), k = ri(rng, 4, 16), extra = ri(rng, 0, 1);
            if (!cup || cup[0] < 2) return null;
            const D = cup[1], N = cup[0] * k + (extra ? ri(rng, 1, cup[0] - 1) : 0);
            if (N % D === 0 || N / D > 12) return null;
            const [big, small, u] = rc(rng, [['container of juice', 'bottles', 'L'], ['bag of flour', 'packets', 'kg'], ['roll of ribbon', 'bows', 'm']]);
            const holds = u === 'm' ? `uses $${F(...cup)}$ m` : `holds $${F(...cup)}$ ${u}`;
            return {
                clue: rc(rng, [
                    `A ${big} has $${mixedTex(N, D)}$ ${u} in it. Each of the ${small} ${holds}. How many full ${small} can be made?`,
                    `How many full ${small} can be made from $${mixedTex(N, D)}$ ${u} if each one ${holds}?`,
                ]).replace(/full bows/g, 'whole bows').replace('roll of ribbon has', 'roll of ribbon is').replace(/ m in it/, ' m long').replace(/\b(bottles|packets) can be made/g, '$1 can be filled'),
                ...number(k, ` ${small}`), unit: small,
                worked: `$${mixedTex(N, D)} \\div ${F(...cup)} = ${F(...low(N, D))} \\times ${F(cup[1], cup[0])} = ${mixedTex(N, cup[0])}$, so $${k}$ ${small === 'bows' ? 'whole' : 'full'} ${small}.`,
            };
        },
        function speedAndTime(rng) {
            const v = rc(rng, [[9, 2], [4, 1], [5, 1], [12, 1], [15, 1], [18, 1], [60, 1], [80, 1], [90, 1]]), t = mixedFraction(rng, 0, 3, [2, 3, 4, 5, 6]), find = rng() < 0.5;
            if (!t) return null;
            const dist = low(v[0] * t[0], v[1] * t[1]), kmh = v[0] / v[1], who = pickName(rng), verb = kmh <= 5 ? 'walks' : kmh <= 18 ? 'cycles' : 'drives';
            if (dist[1] > 4 || (find && dist[1] === 1 && v[1] === 1) || (kmh < 6 && t[0] / t[1] > 3)) return null;
            const mins = 60 * t[0] / t[1];
            return find
                ? {
                    clue: rc(rng, [
                        `${who} ${verb} $${mixedTex(...dist)}$ km at $${mixedTex(...v)}$ km/h. Find the time taken, in minutes.`,
                        `How many minutes does it take ${who} to ${verb.slice(0, -1)} $${mixedTex(...dist)}$ km at a speed of $${mixedTex(...v)}$ km/h?`,
                    ]),
                    ...number(mins, ' minutes'), unit: 'minutes', worked: `Time $= ${mixedTex(...dist)} \\div ${mixedTex(...v)} = ${mixedTex(...t)}$ h, and $${mixedTex(...t)} \\times 60 = ${mins}$ minutes.`,
                }
                : {
                    clue: rc(rng, [
                        `${who} ${verb} at $${mixedTex(...v)}$ km/h for $${mins}$ minutes. Write the time in hours as a fraction, then find the distance.`,
                        `How far does ${who} ${verb.slice(0, -1)} in $${mins}$ minutes at a speed of $${mixedTex(...v)}$ km/h?`,
                    ]),
                    ...mixed(...dist, ' km'), worked: `$${mins}$ minutes $= ${mixedTex(...t)}$ h. Distance $= ${mixedTex(...v)} \\times ${mixedTex(...t)} = ${mixedTex(...dist)}$ km.`,
                };
        },
    ],
};

// The kind of question is chosen first and then gets every try, so one whose numbers rarely work out isn't crowded out.
const from = (skill) => ({
    exclusive: false,
    fn: (rng, diff) => {
        if (!skill[diff]) return null;
        const make = rc(rng, skill[diff]), q = attempt(() => make(rng));
        return q && { ...q, exact: true };
    },
});

export const EXAM_OPS = {
    'Fractions': {
        'simplify-convert': from(convert),
        'fraction-of': from(amountOf),
        'add-subtract': from(addSubtract),
        'multiply-divide': from(multiplyDivide),
    },
};
