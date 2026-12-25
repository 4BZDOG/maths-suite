// generators/exam/chancePictures.js — probability read from a drawing, and probability inside other topics
// (Probability: MA4-PRO-C-01 in Stage 4, MA5-PRO-C-01 for the last two). Extra variants of the skills:
//   theoretical   — spinners with unequal sectors, graphs, dot plots, areas, and the mean of a set
//   complementary — a probability scale, a sector's angle, probabilities written in different forms
//   experimental  — results in a graph, dot plot or table, compared with what was expected
//   multi-event   — a spinner spun twice, or used with a die
//   replacement   — tree diagrams for two counters taken from a bag

import { ri, rc, gcd, shuffled } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { degrees, fraction, number, percent } from '../shared/answers.js';
import { holed, ring } from '../shared/compoundShapes.js';
import { sector, survey } from '../shared/graphs.js';

const attempt = firstOf(400);
const F = (n, d) => `\\frac{${n}}{${d}}`;
const low = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
// n/d, then its simplest form when that is different.
const cancelled = (n, d) => (gcd(n, d) > 1 ? `${F(n, d)} = ${F(...low(n, d))}` : F(n, d));
const plain = (n, d) => low(n, d)[1] <= 25;
const sum = (list) => list.reduce((t, v) => t + v, 0);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const whole = Number.isInteger;
const tidy = (v) => Number(v.toFixed(6));
const listed = (list) => `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;

// ── Spinners ─────────────────────────────────────────────────────────────────
const COLOURS = ['red', 'blue', 'green', 'yellow', 'orange', 'purple'];
const spinner = (sectors) => ({ type: 'spinner', essential: true, sectors });
/** Three or four coloured sectors with different angles; `i` is one of them. */
function angles(rng, k = ri(rng, 3, 4)) {
    const u = rc(rng, [20, 24, 30, 36, 40, 45, 60]), n = 360 / u, least = Math.ceil(50 / u), a = [];
    for (let j = 0; j < k - 1; j++) a.push(ri(rng, least, Math.floor(n / 2)));
    a.push(n - sum(a));
    if (a[k - 1] < least || new Set(a).size < k) return null;
    return { c: shuffled(rng, COLOURS).slice(0, k), a: a.map(v => v * u), i: ri(rng, 0, k - 1), k };
}
const angled = (S, label) => spinner(S.c.map((c, j) => ({ label: cap(c), color: c, share: S.a[j], ...(label(j) ? { s: label(j) } : {}) })));
/** Equal sections with some numbers on more than one of them; `x` is one of the numbers. */
function repeats(rng) {
    const n = rc(rng, [5, 6, 8, 8, 10]), k = ri(rng, 3, Math.min(4, n - 2)), from = ri(rng, 1, 5), nums = Array.from({ length: k }, (_, j) => from + j);
    const list = shuffled(rng, [...nums, ...Array.from({ length: n - k }, () => rc(rng, nums))]), count = (v) => list.filter(x => x === v).length;
    return { n, list, nums, count, x: rc(rng, nums), diagram: spinner(list.map(label => ({ label }))) };
}
/** Equal sections in three colours, each colour in one block. */
function blocks(rng, sizes) {
    const n = rc(rng, sizes), a = ri(rng, 1, n - 3), b = ri(rng, 1, n - a - 1), c = shuffled(rng, COLOURS).slice(0, 3), m = [a, b, n - a - b];
    return { n, c, m, diagram: spinner(c.flatMap((name, j) => Array.from({ length: m[j] }, () => ({ label: name[0].toUpperCase(), color: name })))) };
}

// ── Column graphs of a group, one of which is chosen at random ───────────────
const GROUPS = [
    { shows: 'how a group of students travel to school', y: 'Students', who: 'student', is: { Walk: ['walks', 'does not walk'], Bus: ['catches the bus', 'does not catch the bus'], Car: ['comes by car', 'does not come by car'], Bike: ['rides a bike', 'does not ride a bike'] } },
    { shows: 'the favourite season of each student in a class', y: 'Students', who: 'student', is: { Summer: ['chose summer', 'did not choose summer'], Autumn: ['chose autumn', 'did not choose autumn'], Winter: ['chose winter', 'did not choose winter'], Spring: ['chose spring', 'did not choose spring'] } },
    { shows: 'the colours of the cars in a car park', y: 'Cars', who: 'car', is: { White: ['is white', 'is not white'], Grey: ['is grey', 'is not grey'], Blue: ['is blue', 'is not blue'], Red: ['is red', 'is not red'] } },
    { shows: 'the pets seen by a vet one morning', y: 'Pets', who: 'pet', is: { Dog: ['is a dog', 'is not a dog'], Cat: ['is a cat', 'is not a cat'], Bird: ['is a bird', 'is not a bird'], Rabbit: ['is a rabbit', 'is not a rabbit'] } },
    { shows: 'the books on a shelf', y: 'Books', who: 'book', is: { Crime: ['is a crime novel', 'is not a crime novel'], Sport: ['is about sport', 'is not about sport'], Travel: ['is about travel', 'is not about travel'], Poetry: ['is a book of poems', 'is not a book of poems'] } },
];
// Gridlines every second one, with a lighter line for the odd numbers.
const small = (y, names, v) => ({ type: 'data-graph', kind: 'column', essential: true, step: 2, top: 2 * Math.ceil((Math.max(...v.map(x => x ?? 0)) + 1) / 2), minor: true, yTitle: y, points: names.map((x, i) => ({ x, v: v[i] })) });
function group(rng) {
    const G = rc(rng, GROUPS), names = shuffled(rng, Object.keys(G.is)), v = names.map(() => ri(rng, 1, 11)), N = sum(v), i = ri(rng, 0, 3);
    return new Set(v).size < 4 || N < 15 || N > 32 ? null : { ...G, names, v, N, i, does: (j) => G.is[names[j]][0], not: (j) => G.is[names[j]][1], graph: (hide) => small(G.y, names, v.map((x, j) => (j === hide ? null : x))) };
}

// ── Results of an experiment ─────────────────────────────────────────────────
const TRIALS = [
    { did: 'A spinner was spun', times: 'spins', got: (c) => `landing on ${c}`, lands: (c) => `lands on ${c}` },
    { did: 'A counter was taken from a bag and put back', times: 'draws', got: (c) => `taking a ${c} counter`, lands: (c) => `is ${c}` },
];
/** Frequencies of three or four colours, on a grid of `unit`. */
function results(rng, k = ri(rng, 3, 4), unit = rc(rng, [2, 5, 10])) {
    const E = rc(rng, TRIALS), c = shuffled(rng, COLOURS).slice(0, k), v = c.map(() => unit * ri(rng, 1, 9)), N = sum(v);
    if (new Set(v).size < k || N < 20) return null;
    const points = (hide) => c.map((x, j) => ({ x: cap(x), v: j === hide ? null : v[j] })), top = Math.max(...v) / unit + 1, tall = top > 7, step = tall ? 2 * unit : unit;
    return {
        ...E, c, v, N, i: ri(rng, 0, k - 1), k,
        graph: (hide) => ({ type: 'data-graph', kind: 'column', essential: true, step, top: step * Math.ceil(top * unit / step), ...(tall ? { minor: true } : {}), yTitle: 'Frequency', points: points(hide) }),
        table: { type: 'table', essential: true, head: ['Colour', ...c.map(cap)], rows: [['Frequency', ...v]] },
    };
}
/** Rolls of a fair die as the counts of a dot plot. */
function rolls(rng, N) {
    const counts = Object.fromEntries([1, 2, 3, 4, 5, 6].map(f => [f, 0]));
    for (let j = 0; j < N; j++) counts[ri(rng, 1, 6)]++;
    return Math.max(...Object.values(counts)) > 9 ? null : { counts, plot: { type: 'dot-plot', essential: true, counts, lo: 1, hi: 6, title: 'Number rolled' } };
}

// ── Dot plots of a group ─────────────────────────────────────────────────────
const PLOTS = [
    { shows: (n) => `the number of pets owned by $${n}$ students`, one: 'student', has: 'has', things: 'pets', title: 'Number of pets' },
    { shows: (n) => `the number of goals scored in $${n}$ matches`, one: 'match', has: 'had', things: 'goals', title: 'Goals in a match' },
    { shows: (n) => `the number of books read by $${n}$ students in a month`, one: 'student', has: 'read', things: 'books', title: 'Books read' },
    { shows: (n) => `the number of people in each of $${n}$ cars`, one: 'car', has: 'had', things: 'people', title: 'People in the car', from: 1 },
];
function dots(rng) {
    const D = rc(rng, PLOTS), lo = D.from ?? 0, hi = lo + ri(rng, 4, 5), at = Array.from({ length: hi - lo + 1 }, (_, j) => lo + j), v = at.map(() => ri(rng, 1, 6)), N = sum(v);
    if (N < 12 || N > 25 || new Set(v).size < 3) return null;
    const more = (x) => sum(at.map((a, j) => (a > x ? v[j] : 0)));
    return { ...D, at, v, N, more, lo, hi, plot: { type: 'dot-plot', essential: true, counts: Object.fromEntries(at.map((a, j) => [a, v[j]])), lo, hi, title: D.title } };
}

const PICK = (one) => `One ${one} is chosen at random.`;

// ── Theoretical probability ──────────────────────────────────────────────────
const theoretical = {
    Easy: [
        function repeatedNumber(rng) {
            const S = repeats(rng), m = S.count(S.x);
            return {
                clue: rc(rng, [
                    `This spinner has $${S.n}$ equal sections. Find the probability that it lands on $${S.x}$.`,
                    `What is the probability of spinning a $${S.x}$ on this spinner? It has $${S.n}$ equal sections.`,
                ]),
                ...fraction(m, S.n), worked: `$${m}$ of the $${S.n}$ sections ${m === 1 ? 'is' : 'are'} numbered $${S.x}$: $P = ${cancelled(m, S.n)}$`, diagram: S.diagram,
            };
        },
        function shadedSquare(rng) {
            const p = rc(rng, [1, 2]) === 1 ? 5 * ri(rng, 1, 19) : 4 * ri(rng, 2, 24);
            return {
                clue: rc(rng, [
                    'One small square of this grid is chosen at random. Find the probability that it is shaded.',
                    'A counter is dropped onto this grid and lands on one of the small squares at random. What is the probability that the square is shaded?',
                ]),
                ...fraction(p, 100), worked: `$${p}$ of the $100$ squares are shaded: $P = ${cancelled(p, 100)}$`, diagram: { type: 'fraction', kind: 'grid', essential: true, shaded: p },
            };
        },
        function oneOfTheGroup(rng) {
            const G = group(rng);
            if (!G || !plain(G.v[G.i], G.N)) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${G.shows}. ${PICK(G.who)} Find the probability that the ${G.who} ${G.does(G.i)}.`,
                    `A ${G.who} is picked at random from this graph of ${G.shows}. What is the probability that the ${G.who} ${G.does(G.i)}?`,
                ]),
                ...fraction(G.v[G.i], G.N), worked: `Total: $${G.v.join(' + ')} = ${G.N}$. $P = ${cancelled(G.v[G.i], G.N)}$`, diagram: G.graph(),
            };
        },
    ],
    Medium: [
        function sectorAngle(rng) {
            const S = angles(rng);
            if (!S || !plain(S.a[S.i], 360)) return null;
            return {
                clue: rc(rng, [
                    `The angle of each sector of this spinner is shown. Find the probability that it lands on ${S.c[S.i]}.`,
                    `This spinner has sectors of different sizes. Find P(${S.c[S.i]}).`,
                ]),
                ...fraction(S.a[S.i], 360), worked: `The ${S.c[S.i]} sector is $${S.a[S.i]}$° of $360$°: $P = ${cancelled(S.a[S.i], 360)}$`, diagram: angled(S, j => `${S.a[j]}°`),
            };
        },
        function eitherAnswer(rng) {
            const S = survey(rng);
            if (!S) return null;
            const j = (S.i + ri(rng, 1, S.k - 1)) % S.k, both = S.pc[S.i] + S.pc[j], one = S.who.replace(/s$/, '');
            return {
                clue: rc(rng, [
                    `The graph shows the favourite ${S.of} of a group of ${S.who}. ${PICK(one)} Find the probability that they chose ${S.names[S.i]} {{constraint:or}} ${S.names[j]}. Give your answer as a {{constraint:percentage}}.`,
                    `A ${one} is picked at random from this survey of favourite ${S.of}. What is the probability, as a {{constraint:percentage}}, that they chose ${S.names[S.i]} or ${S.names[j]}?`,
                ]),
                ...percent(both), worked: `$${S.pc[S.i]}\\% + ${S.pc[j]}\\% = ${both}\\%$`, diagram: sector(S, m => `${S.pc[m]}%`),
            };
        },
        function onTheDotPlot(rng) {
            const D = dots(rng);
            if (!D) return null;
            const x = ri(rng, D.lo + 1, D.hi - 1), up = rng() < 0.5, m = up ? D.more(x) : D.N - D.more(x - 1);
            if (!plain(m, D.N)) return null;
            return {
                clue: `The dot plot shows ${D.shows(D.N)}. ${rc(rng, [`${PICK(D.one)} Find the probability that the ${D.one} ${D.has}`, `What is the probability that a ${D.one} chosen at random ${D.has}`])} {{constraint:${up ? 'more' : 'fewer'} than}} $${x}$ ${D.things}.`.replace(/(What is .*)\.$/, '$1?'),
                ...fraction(m, D.N), worked: `$${m}$ of the $${D.N}$ dots ${m === 1 ? 'is' : 'are'} ${up ? 'above' : 'below'} $${x}$: $P = ${cancelled(m, D.N)}$`, diagram: D.plot,
            };
        },
        function pointInRectangle(rng) {
            const W = ri(rng, 6, 15), H = ri(rng, 4, 12), w = ri(rng, 2, W - 2), h = ri(rng, 2, H - 2);
            if (W <= H || w / W < 0.3 || h / H < 0.3 || w === h || (W - w) < 2 || (H - h) < 2 || low(w * h, W * H)[1] > 12) return null;
            return {
                clue: rc(rng, [
                    'A point is chosen at random in the large rectangle. Find the probability that it is in the unshaded rectangle.',
                    'A leaf lands at random on this garden bed. What is the probability that it lands on the unshaded rectangle in the middle?',
                ]),
                ...fraction(w * h, W * H), worked: `Areas: $${w} \\times ${h} = ${w * h}$ and $${W} \\times ${H} = ${W * H}$. $P = ${cancelled(w * h, W * H)}$`, diagram: holed({ W, H, w, h }, 'm'),
            };
        },
        function expectedSpins(rng) {
            const S = angles(rng), n = rc(rng, [60, 90, 120, 150, 180, 240, 300]);
            if (!S || !whole(S.a[S.i] * n / 360) || !plain(S.a[S.i], 360)) return null;
            const v = S.a[S.i] * n / 360;
            return {
                clue: rc(rng, [
                    `This spinner is spun $${n}$ times. How many times would you expect it to land on ${S.c[S.i]}?`,
                    `How many ${S.c[S.i]} results would you expect in $${n}$ spins of this spinner?`,
                ]),
                ...number(v), worked: `$P = ${cancelled(S.a[S.i], 360)}$, so expect $${F(...low(S.a[S.i], 360))} \\times ${n} = ${v}$`, diagram: angled(S, j => (j === S.i ? `${S.a[j]}°` : '')),
            };
        },
    ],
    Hard: [
        function twoUnknownSectors(rng) {
            const a = 10 * ri(rng, 6, 21), m = ri(rng, 2, 4), g = (360 - a) / (m + 1), big = rng() < 0.6, v = big ? m * g : g;
            if (!whole(g) || g < 50 || g === a || m * g === a || !plain(v, 360)) return null;
            const c = shuffled(rng, COLOURS).slice(0, 3), S = { c, a: [a, m * g, g] }, times = ['twice', 'three times', 'four times'][m - 2], want = big ? c[1] : c[2];
            return {
                clue: rc(rng, [
                    `The ${c[1]} sector of this spinner is ${times} the size of the ${c[2]} sector. Find P(${want}).`,
                    `This spinner is ${times} as likely to land on ${c[1]} as on ${c[2]}. Find the probability that it lands on ${want}.`,
                ]),
                ...fraction(v, 360), worked: `$360 - ${a} = ${360 - a}$° is $${m + 1}$ equal parts of $${g}$°. ${cap(want)}: $${v}$°, so $P = ${cancelled(v, 360)}$`, diagram: angled(S, j => (j ? '' : `${a}°`)),
            };
        },
        function countersToAdd(rng) {
            const r = ri(rng, 2, 9), b = ri(rng, 3, 12), [p, q] = rc(rng, [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [5, 8], [2, 5]]), T = b * q / (q - p), x = T - r - b;
            if (!whole(T) || x < 2 || x > 25) return null;
            const [c, d] = shuffled(rng, COLOURS);
            return {
                clue: rc(rng, [
                    `A bag holds $${r}$ ${c} and $${b}$ ${d} counters. How many ${c} counters must be added so that P(${c}) $= ${F(p, q)}$?`,
                    `There are $${r}$ ${c} and $${b}$ ${d} counters in a bag. Only ${c} counters are added, until the probability of taking a ${c} one is $${F(p, q)}$. How many are added?`,
                ]),
                ...number(x), worked: `The $${b}$ ${d} counters become $1 - ${F(p, q)} = ${F(q - p, q)}$ of the bag, so it needs $${b} \\div ${F(q - p, q)} = ${T}$ counters. $${T} - ${r + b} = ${x}$`,
            };
        },
        function dartInRing(rng) {
            const R = ri(rng, 4, 15), r = ri(rng, 2, R - 2), shaded = rng() < 0.6, m = shaded ? R * R - r * r : r * r;
            if (r / R < 0.3 || r / R > 0.75 || low(m, R * R)[1] > 25) return null;
            return {
                clue: rc(rng, [
                    `A dart lands at random inside the large circle. Find the probability that it lands in the ${shaded ? 'shaded ring' : 'unshaded circle'}.`,
                    `A point is chosen at random inside the large circle. What is the probability that it is ${shaded ? 'in the shaded ring' : 'inside the unshaded circle'}?`,
                ]),
                ...fraction(m, R * R), worked: `$\\pi$ cancels: $P = ${shaded ? F(`\\pi \\times ${R}^2 - \\pi \\times ${r}^2`, `\\pi \\times ${R}^2`) : F(`\\pi \\times ${r}^2`, `\\pi \\times ${R}^2`)} = ${cancelled(m, R * R)}$`, diagram: ring({ R, r }, 'cm'),
            };
        },
        function missingColumn(rng) {
            const G = group(rng);
            if (!G) return null;
            const [p, q] = low(G.v[G.i], G.N), rest = G.N - G.v[G.i];
            if (q > 8 || p === 1 && q === 2) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${G.shows}, but one column is missing. ${PICK(G.who)} The probability that the ${G.who} ${G.does(G.i)} is $${F(p, q)}$. Find the missing number.`,
                    `One column of this graph of ${G.shows} is missing. For a ${G.who} chosen at random, the probability that the ${G.who} ${G.does(G.i)} is $${F(p, q)}$. How many are in the missing column?`,
                ]),
                ...number(G.v[G.i]), worked: `The other columns add to $${rest}$, which is $1 - ${F(p, q)} = ${F(q - p, q)}$ of the total. Total: $${rest} \\div ${F(q - p, q)} = ${G.N}$. $${G.N} - ${rest} = ${G.v[G.i]}$`, diagram: G.graph(G.i),
            };
        },
        function aboveTheMean(rng) {
            const D = dots(rng);
            if (!D) return null;
            const S = sum(D.at.map((a, j) => a * D.v[j])), mean = S / D.N, m = D.more(mean);
            if (!whole(2 * mean) || !plain(m, D.N)) return null;
            return {
                clue: rc(rng, [
                    `The dot plot shows ${D.shows(D.N)}. ${PICK(D.one)} Find the probability that the ${D.one} ${D.has} more ${D.things} than the mean.`,
                    `Find the mean of the data in this dot plot of ${D.shows(D.N)}. What is the probability that a ${D.one} chosen at random ${D.has} more ${D.things} than that?`,
                ]),
                ...fraction(m, D.N), worked: `Mean: $${S} \\div ${D.N} = ${mean}$. $${m}$ of the $${D.N}$ dots are above it, so $P = ${cancelled(m, D.N)}$`, diagram: D.plot,
            };
        },
    ],
};

// ── Complementary events ─────────────────────────────────────────────────────
// [what the point on the scale shows, the opposite]
const SCALES = [
    ['that it rains on Saturday', 'it does not rain on Saturday'], ['that a train is late', 'the train is not late'], ['that a team wins its next match', 'the team does not win'],
    ['that a seed grows', 'the seed does not grow'], ['that a parking space is free', 'the parking space is not free'],
];
const complementary = {
    Easy: [
        function notThatNumber(rng) {
            const S = repeats(rng), m = S.n - S.count(S.x);
            return {
                clue: rc(rng, [
                    `This spinner has $${S.n}$ equal sections. Find the probability that it does {{constraint:not}} land on $${S.x}$.`,
                    `The $${S.n}$ sections of this spinner are equal. What is the probability of spinning a number that is {{constraint:not}} $${S.x}$?`,
                ]),
                ...fraction(m, S.n), worked: `$${m}$ of the $${S.n}$ sections are not numbered $${S.x}$: $P = ${cancelled(m, S.n)}$`, diagram: S.diagram,
            };
        },
        function notShaded(rng) {
            const p = 5 * ri(rng, 1, 19);
            return {
                clue: rc(rng, ['One small square of this grid is chosen at random. Find the probability that it is {{constraint:not}} shaded.', 'What is the probability that a square chosen at random from this grid is {{constraint:not}} shaded?']),
                ...fraction(100 - p, 100), worked: `$${p}$ of the $100$ squares are shaded, so $${100 - p}$ are not: $P = ${cancelled(100 - p, 100)}$`, diagram: { type: 'fraction', kind: 'grid', essential: true, shaded: p },
            };
        },
        function notInTheColumn(rng) {
            const G = group(rng);
            if (!G) return null;
            const m = G.N - G.v[G.i];
            if (!plain(m, G.N)) return null;
            return {
                clue: rc(rng, [
                    `The graph shows ${G.shows}. ${PICK(G.who)} Find the probability that the ${G.who} ${G.not(G.i)}.`,
                    `A ${G.who} is picked at random from this graph of ${G.shows}. What is the probability that the ${G.who} ${G.not(G.i)}?`,
                ]),
                ...fraction(m, G.N), worked: `Total: $${G.v.join(' + ')} = ${G.N}$. $${G.N} - ${G.v[G.i]} = ${m}$, so $P = ${cancelled(m, G.N)}$`, diagram: G.graph(),
            };
        },
    ],
    Medium: [
        function onTheScale(rng) {
            const t = ri(rng, 1, 9), [shown, not] = rc(rng, SCALES), as = rc(rng, ['percentage', 'decimal', 'fraction']), v = 10 - t;
            if (t === 5) return null;
            return {
                clue: `The point A on this scale is the probability ${shown}. ${rc(rng, [`Find the probability that ${not}. Give your answer as a {{constraint:${as}}}.`, `What is the probability, as a {{constraint:${as}}}, that ${not}?`])}`,
                ...(as === 'percentage' ? percent(10 * v) : as === 'decimal' ? number(v / 10) : fraction(v, 10)),
                worked: `A is at $${t / 10}$, so $P = 1 - ${t / 10} = ${v / 10}$${as === 'decimal' ? '' : as === 'percentage' ? ` $= ${10 * v}\\%$` : ` $= ${cancelled(v, 10)}$`}`,
                diagram: { type: 'number-line', essential: true, from: 0, to: 1, step: 0.1, labelEvery: 10, ends: true, marks: [{ v: t / 10, s: 'A' }] },
            };
        },
        function notThatSector(rng) {
            const S = angles(rng), m = S && 360 - S.a[S.i];
            if (!S || !plain(m, 360)) return null;
            return {
                clue: rc(rng, [
                    `Find the probability that this spinner does {{constraint:not}} land on ${S.c[S.i]}.`,
                    `The angle of the ${S.c[S.i]} sector is shown. Find P(not ${S.c[S.i]}).`,
                ]),
                ...fraction(m, 360), worked: `$360 - ${S.a[S.i]} = ${m}$° is not ${S.c[S.i]}: $P = ${cancelled(m, 360)}$`, diagram: angled(S, j => (j === S.i ? `${S.a[j]}°` : '')),
            };
        },
        function atLeastOne(rng) {
            const D = dots(rng);
            if (!D) return null;
            const m = D.N - D.v[0], x = D.lo + 1;
            if (!plain(m, D.N)) return null;
            return {
                clue: `The dot plot shows ${D.shows(D.N)}. ${rc(rng, [`${PICK(D.one)} Find the probability that the ${D.one} ${D.has}`, `Find the probability that a ${D.one} chosen at random ${D.has}`])} {{constraint:at least}} $${x}$ ${x === 1 ? D.things.replace(/s$/, '') : D.things}.`,
                ...fraction(m, D.N), worked: `$${D.v[0]}$ of the $${D.N}$ dots ${D.v[0] === 1 ? 'is' : 'are'} at $${D.lo}$, so $P = 1 - ${F(D.v[0], D.N)} = ${cancelled(m, D.N)}$`, diagram: D.plot,
            };
        },
        function didNotChoose(rng) {
            const S = survey(rng);
            if (!S) return null;
            const one = S.who.replace(/s$/, ''), v = 100 - S.pc[S.i], dec = rng() < 0.5;
            return {
                clue: rc(rng, [
                    `The graph shows the favourite ${S.of} of a group of ${S.who}. ${PICK(one)} Find the probability, as a {{constraint:${dec ? 'decimal' : 'percentage'}}}, that they did {{constraint:not}} choose ${S.names[S.i]}.`,
                    `A ${one} is picked at random from this survey of favourite ${S.of}. Write the probability that they did {{constraint:not}} choose ${S.names[S.i]} as a {{constraint:${dec ? 'decimal' : 'percentage'}}}.`,
                ]),
                ...(dec ? number(v / 100) : percent(v)), worked: `$100\\% - ${S.pc[S.i]}\\% = ${v}\\%$${dec ? ` $= ${v / 100}$` : ''}`, diagram: sector(S, m => (m === S.i ? `${S.pc[m]}%` : '')),
            };
        },
    ],
    Hard: [
        function mixedForms(rng) {
            const c = shuffled(rng, COLOURS).slice(0, 4), f = rc(rng, [[1, 4], [1, 5], [3, 10], [2, 5], [3, 20], [7, 20]]), a = 100 * f[0] / f[1], b = 5 * ri(rng, 2, 7), d = 5 * ri(rng, 2, 7), v = 100 - a - b - d, dec = rng() < 0.5;
            if (v < 5 || new Set([a, b, d, v]).size < 4) return null;
            const said = shuffled(rng, [F(...f), String(b / 100), `${d}\\%`]);
            return {
                clue: rc(rng, [
                    `A bag holds ${c[0]}, ${c[1]}, ${c[2]} and ${c[3]} counters. P(${c[0]}) $= ${said[0]}$, P(${c[1]}) $= ${said[1]}$ and P(${c[2]}) $= ${said[2]}$. Find P(${c[3]}) as a ${dec ? 'decimal' : 'percentage'}.`,
                    `A spinner lands on ${c[0]}, ${c[1]}, ${c[2]} or ${c[3]}. The first three have probabilities $${said[0]}$, $${said[1]}$ and $${said[2]}$. What is the probability of ${c[3]}, as a ${dec ? 'decimal' : 'percentage'}?`,
                ]),
                ...(dec ? number(v / 100) : percent(v)), worked: `As percentages: $${a}\\%$, $${b}\\%$ and $${d}\\%$. $100\\% - ${a + b + d}\\% = ${v}\\%$${dec ? ` $= ${v / 100}$` : ''}`,
            };
        },
        function timesAsLikely(rng) {
            const m = ri(rng, 2, 9), [yes, no] = rc(rng, [['on time', 'late'], ['open', 'closed'], ['on', 'off'], ['busy', 'free']]), thing = { 'on time': 'A bus', open: 'A gate', on: 'A light', busy: 'A phone line' }[yes], first = rng() < 0.5;
            return {
                clue: rc(rng, [
                    `${thing} is always either ${yes} or ${no}, and it is $${m}$ times as likely to be ${yes} as ${no}. Find the probability that it is ${first ? yes : no}.`,
                    `The probability that ${thing.toLowerCase()} is ${yes} is $${m}$ times the probability that it is ${no}. It is always one or the other. What is the probability that it is ${first ? yes : no}?`,
                ]),
                ...fraction(first ? m : 1, m + 1), worked: `Let $P(\\text{${no}}) = p$. Then $p + ${m}p = 1$, so $p = ${F(1, m + 1)}$${first ? ` and $${m}p = ${F(m, m + 1)}$` : ''}`,
            };
        },
        function wholeBag(rng) {
            const q = ri(rng, 3, 9), p = ri(rng, 1, q - 1), k = ri(rng, 2, 8), r = (q - p) * k, askRest = rng() < 0.4, c = rc(rng, COLOURS);
            if (gcd(p, q) > 1 || r < 4) return null;
            return {
                clue: `The probability that a counter taken at random from a bag is not ${c} is $${F(p, q)}$. There are $${r}$ ${c} counters. ${askRest ? 'How many counters are not that colour?' : rc(rng, ['How many counters are in the bag?', 'Find the total number of counters.'])}`,
                ...number(askRest ? p * k : q * k), worked: `P(${c}) $= 1 - ${F(p, q)} = ${F(q - p, q)}$, so the bag holds $${r} \\div ${F(q - p, q)} = ${q * k}$ counters${askRest ? ` and $${q * k} - ${r} = ${p * k}$ are not ${c}` : ''}`,
            };
        },
        function angleFromNot(rng) {
            const S = angles(rng, 3);
            if (!S) return null;
            const [p, q] = low(360 - S.a[S.i], 360);
            if (q > 18) return null;
            return {
                clue: rc(rng, [
                    `The probability that this spinner does not land on ${S.c[S.i]} is $${F(p, q)}$. Find the angle of the ${S.c[S.i]} sector.`,
                    `For this spinner, P(not ${S.c[S.i]}) $= ${F(p, q)}$. What is the angle of the ${S.c[S.i]} sector?`,
                ]),
                ...degrees(S.a[S.i]), worked: `P(${S.c[S.i]}) $= 1 - ${F(p, q)} = ${F(q - p, q)}$ and $${F(q - p, q)} \\times 360 = ${S.a[S.i]}$°`, diagram: angled(S, j => (j === S.i ? '?' : '')),
            };
        },
        function expectedFailures(rng) {
            const [who, what, not] = rc(rng, [['A gardener plants', 'seeds', 'grow'], ['A shop buys', 'eggs', 'arrive unbroken'], ['A library lends', 'books', 'come back on time']]), g = ri(rng, 4, 12), n = rc(rng, [20, 25, 30, 40]), p = rc(rng, [0.7, 0.75, 0.8, 0.85, 0.9, 0.95]);
            const N = g * n, v = tidy(N * (1 - p));
            if (!whole(v)) return null;
            const box = { seeds: 'rows', eggs: 'trays', books: 'boxes' }[what];
            return {
                clue: `${who} $${g}$ ${box} of $${n}$ ${what}. The probability that ${what === 'eggs' ? 'an egg' : `a ${what.slice(0, -1)}`} ${{ grow: 'grows', 'arrive unbroken': 'arrives unbroken', 'come back on time': 'comes back on time' }[not]} is $${p}$. How many would you expect not to ${not}?`,
                ...number(v, ` ${what}`), unit: what, worked: `$${g} \\times ${n} = ${N}$ ${what}. $1 - ${p} = ${tidy(1 - p)}$, and $${tidy(1 - p)} \\times ${N} = ${v}$`,
            };
        },
    ],
};

// ── Experimental probability ─────────────────────────────────────────────────
const experimental = {
    Easy: [
        function fromTheGraph(rng) {
            const E = results(rng);
            if (!E || !plain(E.v[E.i], E.N)) return null;
            return {
                clue: rc(rng, [
                    `${E.did} many times. The graph shows the results. Find the {{concept:relative frequency}} of ${E.got(E.c[E.i])}.`,
                    `The graph shows the results of an experiment. ${E.did} $${E.N}$ times. What is the {{concept:relative frequency}} of ${E.c[E.i]}?`,
                ]),
                ...fraction(E.v[E.i], E.N), worked: `Total: $${E.v.join(' + ')} = ${E.N}$. Relative frequency $= ${cancelled(E.v[E.i], E.N)}$`, diagram: E.graph(),
            };
        },
        function fromTheDots(rng) {
            const N = ri(rng, 12, 25), R = rolls(rng, N), f = ri(rng, 1, 6);
            if (!R || R.counts[f] < 1) return null;
            return {
                clue: rc(rng, [
                    `A die was rolled $${N}$ times. The dot plot shows the results. Find the {{concept:relative frequency}} of rolling a $${f}$.`,
                    `The dot plot shows $${N}$ rolls of a die. What is the {{concept:experimental probability}} of a $${f}$?`,
                ]),
                ...fraction(R.counts[f], N), worked: `There ${R.counts[f] === 1 ? 'is' : 'are'} $${R.counts[f]}$ ${R.counts[f] === 1 ? 'dot' : 'dots'} at $${f}$: $${cancelled(R.counts[f], N)}$`, diagram: R.plot,
            };
        },
    ],
    Medium: [
        function moreThanExpected(rng) {
            const S = blocks(rng, [4, 5, 6, 8, 10]), j = ri(rng, 0, 2), n = S.n * ri(rng, 5, 15), want = S.m[j] * n / S.n, off = ri(rng, 2, Math.max(2, Math.min(9, Math.floor(want * 0.4)))), up = rng() < 0.5, got = up ? want + off : want - off;
            if (got < 2 || got >= n) return null;
            return {
                clue: rc(rng, [
                    `This spinner has $${S.n}$ equal sections. In $${n}$ spins it landed on ${S.c[j]} $${got}$ times. How many ${up ? 'more' : 'fewer'} times is that than expected?`,
                    `In $${n}$ spins, this spinner landed on ${S.c[j]} $${got}$ times. How far is that from the expected number? The $${S.n}$ sections are equal.`,
                ]),
                ...number(off), worked: `Expected: $${cancelled(S.m[j], S.n)}$ of $${n}$ is $${want}$. The difference is $${Math.max(got, want)} - ${Math.min(got, want)} = ${off}$`, diagram: S.diagram,
            };
        },
        function nextTrials(rng) {
            const E = results(rng), n = 50 * ri(rng, 2, 12);
            if (!E || !whole(E.v[E.i] * n / E.N) || n === E.N || !plain(E.v[E.i], E.N)) return null;
            const v = E.v[E.i] * n / E.N;
            return {
                clue: rc(rng, [
                    `${E.did} many times. The graph shows the results. How many times would you expect ${E.c[E.i]} in the next $${n}$ ${E.times}?`,
                    `Use the results in this graph to predict the number of ${E.c[E.i]} results in the next $${n}$ ${E.times}.`,
                ]),
                ...number(v), worked: `Total: $${E.N}$. Relative frequency $= ${cancelled(E.v[E.i], E.N)}$, and $${F(...low(E.v[E.i], E.N))} \\times ${n} = ${v}$`, diagram: E.graph(),
            };
        },
        function rollsAgainstExpected(rng) {
            const N = rc(rng, [18, 24, 30]), R = rolls(rng, N), f = ri(rng, 1, 6), d = R && R.counts[f] - N / 6;
            if (!R || Math.abs(d) < 1) return null;
            return {
                clue: rc(rng, [
                    `The dot plot shows $${N}$ rolls of a fair die. How many ${d > 0 ? 'more' : 'fewer'} times was a $${f}$ rolled than you would expect?`,
                    `A fair die was rolled $${N}$ times, with the results in the dot plot. Find the difference between the number of $${f}$s rolled and the number expected.`,
                ]),
                ...number(Math.abs(d)), worked: `Expected: $${N} \\div 6 = ${N / 6}$. Rolled: $${R.counts[f]}$. The difference is $${Math.abs(d)}$`, diagram: R.plot,
            };
        },
        function asPercentage(rng) {
            const E = results(rng), p = E && 100 * E.v[E.i] / E.N;
            if (!E || !whole(p)) return null;
            return {
                clue: rc(rng, [
                    `The graph shows the results of an experiment. Write the {{concept:relative frequency}} of ${E.c[E.i]} as a {{constraint:percentage}}.`,
                    `${E.did} many times. The graph shows the results. What {{constraint:percentage}} of them were ${E.c[E.i]}?`,
                ]),
                ...percent(p), worked: `Total: $${E.v.join(' + ')} = ${E.N}$. $${F(E.v[E.i], E.N)} \\times 100\\% = ${p}\\%$`, diagram: E.graph(),
            };
        },
    ],
    Hard: [
        function estimateTheAngle(rng) {
            const E = results(rng, 3), a = E && 360 * E.v[E.i] / E.N;
            if (!E || !whole(a)) return null;
            const c = E.c[E.i];
            return {
                clue: rc(rng, [
                    `A spinner has ${listed(E.c)} sectors. The table shows the results of $${E.N}$ spins. Estimate the angle of the ${c} sector.`,
                    `The table shows how often a spinner landed on each of its three colours. Use the results to estimate the size of the ${c} sector, in degrees.`,
                ]),
                ...degrees(a), worked: `Relative frequency of ${c}: $${cancelled(E.v[E.i], E.N)}$. Angle: $${F(...low(E.v[E.i], E.N))} \\times 360 = ${a}$°`, diagram: E.table,
            };
        },
        function estimateTheBag(rng) {
            const E = results(rng, 3), T = rc(rng, [12, 15, 16, 18, 20, 24, 25, 30, 40]), v = E && T * E.v[E.i] / E.N;
            if (!E || !E.v.every(x => whole(T * x / E.N)) || T >= E.N) return null;
            const c = E.c[E.i];
            return {
                clue: rc(rng, [
                    `A bag holds $${T}$ counters. A counter is taken out, its colour is recorded and it is put back. The table shows the results of $${E.N}$ draws. Estimate the number of ${c} counters in the bag.`,
                    `Counters were taken from a bag one at a time, and each was put back. The table shows the colours. The bag holds $${T}$ counters. About how many of them are ${c}?`,
                ]),
                ...number(v), worked: `Relative frequency of ${c}: $${cancelled(E.v[E.i], E.N)}$. $${F(...low(E.v[E.i], E.N))} \\times ${T} = ${v}$`, diagram: E.table,
            };
        },
        function missingFrequency(rng) {
            const E = results(rng);
            if (!E) return null;
            const [p, q] = low(E.v[E.i], E.N), rest = E.N - E.v[E.i], c = E.c[E.i];
            if (q > 10 || q === 2) return null;
            return {
                clue: rc(rng, [
                    `One column is missing from this graph of the results of an experiment. The relative frequency of ${c} was $${F(p, q)}$. How many times did ${c} occur?`,
                    `The relative frequency of ${c} in an experiment was $${F(p, q)}$, but its column is missing from the graph. Find the frequency of ${c}.`,
                ]),
                ...number(E.v[E.i]), worked: `The others add to $${rest}$, which is $1 - ${F(p, q)} = ${F(q - p, q)}$ of the total. Total: $${rest} \\div ${F(q - p, q)} = ${E.N}$. $${E.N} - ${rest} = ${E.v[E.i]}$`, diagram: E.graph(E.i),
            };
        },
        function twoGroups(rng) {
            const c = shuffled(rng, COLOURS).slice(0, 3), rows = [0, 1].map(() => c.map(() => ri(rng, 4, 24))), i = ri(rng, 0, 2), m = rows[0][i] + rows[1][i], N = sum(rows.flat()), p = 100 * m / N;
            if (!whole(p) || N < 40) return null;
            return {
                clue: rc(rng, [
                    `Two groups spun the same spinner. The table shows their results. Combine them to find the relative frequency of ${c[i]} as a percentage.`,
                    `Two groups tested one spinner and put their results in this table. Overall, what percentage of the spins landed on ${c[i]}?`,
                ]),
                ...percent(p), worked: `${cap(c[i])}: $${rows[0][i]} + ${rows[1][i]} = ${m}$. All spins: $${sum(rows[0])} + ${sum(rows[1])} = ${N}$. $${F(m, N)} \\times 100\\% = ${p}\\%$`,
                diagram: { type: 'table', essential: true, head: ['', ...c.map(cap)], rows: [['Group 1', ...rows[0]], ['Group 2', ...rows[1]]] },
            };
        },
    ],
};

// ── Events with more than one part (Stage 5) ─────────────────────────────────
const DIE = [['a six', 1], ['a number less than $3$', 2], ['an even number', 3], ['a number greater than $2$', 4], ['a number less than $6$', 5]];
const multiEvent = {
    Easy: [
        function eitherNumber(rng) {
            const S = repeats(rng), [x, y] = shuffled(rng, S.nums), m = S.count(x) + S.count(y);
            if (m === S.n) return null;
            return {
                clue: rc(rng, [
                    `This spinner has $${S.n}$ equal sections. Find the probability that it lands on $${x}$ {{constraint:or}} $${y}$.`,
                    `The $${S.n}$ sections of this spinner are equal. What is P($${x}$ {{constraint:or}} $${y}$)?`,
                ]),
                ...fraction(m, S.n), worked: `$P = ${F(S.count(x), S.n)} + ${F(S.count(y), S.n)} = ${cancelled(m, S.n)}$`, diagram: S.diagram,
            };
        },
        function eitherColumn(rng) {
            const G = group(rng);
            if (!G) return null;
            const j = (G.i + ri(rng, 1, 3)) % 4, m = G.v[G.i] + G.v[j];
            if (!plain(m, G.N)) return null;
            return {
                clue: `The graph shows ${G.shows}. ${PICK(G.who)} ${rc(rng, [`Find the probability that the ${G.who} ${G.does(G.i)} {{constraint:or}} ${G.does(j)}.`, `What is the probability that the ${G.who} ${G.does(G.i)} {{constraint:or}} ${G.does(j)}?`])}`,
                ...fraction(m, G.N), worked: `Total: $${G.v.join(' + ')} = ${G.N}$. $P = ${F(`${G.v[G.i]} + ${G.v[j]}`, G.N)} = ${cancelled(m, G.N)}$`, diagram: G.graph(),
            };
        },
    ],
    Medium: [
        function sameTwice(rng) {
            const S = blocks(rng, [4, 5, 6, 8, 10]), j = ri(rng, 0, 2), m = S.m[j];
            return {
                clue: rc(rng, [
                    `This spinner has $${S.n}$ equal sections and is spun {{constraint:twice}}. Find the probability that it lands on ${S.c[j]} both times.`,
                    `The $${S.n}$ sections of this spinner are equal. What is the probability of ${S.c[j]} on {{constraint:both}} of two spins?`,
                ]),
                ...fraction(m * m, S.n * S.n), worked: `$P = ${F(m, S.n)} \\times ${F(m, S.n)} = ${cancelled(m * m, S.n * S.n)}$`, diagram: S.diagram,
            };
        },
        function spinnerAndDie(rng) {
            const S = angles(rng, 3), [what, d] = rc(rng, DIE);
            if (!S) return null;
            const [p, q] = low(S.a[S.i], 360), c = S.c[S.i];
            if (q > 12) return null;
            return {
                clue: rc(rng, [
                    `This spinner is spun and a fair six-sided die is rolled. Find the probability of ${c} {{constraint:and}} ${what}.`,
                    `A fair six-sided die is rolled and this spinner is spun. What is the probability that the die shows ${what} {{constraint:and}} the spinner lands on ${c}?`,
                ]),
                ...fraction(p * d, q * 6), worked: `$P = ${cancelled(S.a[S.i], 360)}$ for ${c} and $${cancelled(d, 6)}$ for the die. $${F(p, q)} \\times ${F(...low(d, 6))} = ${F(...low(p * d, q * 6))}$`, diagram: angled(S, j => `${S.a[j]}°`),
            };
        },
        function bothDays(rng) {
            const [p, q] = [10 * ri(rng, 3, 9), 10 * ri(rng, 3, 9)], [one, other, both] = rc(rng, [
                ['The probability of rain on Saturday is', 'and on Sunday it is', 'it rains on both days'],
                ['The probability that a bus is on time is', 'and for a train it is', 'both are on time'],
                ['The probability that Team A wins is', 'and for Team B, in a different match, it is', 'both teams win'],
            ]);
            return {
                clue: `${one} $${p}\\%$ ${other} $${q}\\%$. The two are {{concept:independent}}. ${rc(rng, [`Find the probability, as a {{constraint:percentage}}, that ${both}.`, `What is the probability that ${both}? Give your answer as a {{constraint:percentage}}.`])}`,
                ...percent(p * q / 100), worked: `$${p / 100} \\times ${q / 100} = ${tidy(p * q / 10000)} = ${p * q / 100}\\%$`,
            };
        },
    ],
    Hard: [
        function sameColour(rng) {
            const S = blocks(rng, [4, 5, 6, 8, 10]), m = sum(S.m.map(x => x * x)), N = S.n * S.n, diff = rng() < 0.4;
            return {
                clue: rc(rng, [
                    `This spinner has $${S.n}$ equal sections and is spun twice. Find the probability that it lands on ${diff ? 'two different colours' : 'the same colour both times'}.`,
                    `The $${S.n}$ sections of this spinner are equal. What is the probability that two spins give ${diff ? 'different colours' : 'the same colour'}?`,
                ]),
                ...(diff ? fraction(N - m, N) : fraction(m, N)),
                worked: `Same colour: $${S.m.map(x => `(${F(x, S.n)})^2`).join(' + ')} = ${diff ? F(m, N) : cancelled(m, N)}$${diff ? `. Different: $1 - ${F(m, N)} = ${cancelled(N - m, N)}$` : ''}`, diagram: S.diagram,
            };
        },
        function atLeastOnce(rng) {
            const S = angles(rng, 3);
            if (!S) return null;
            const [p, q] = low(S.a[S.i], 360), c = S.c[S.i], n = (q - p) ** 2;
            if (q > 12) return null;
            return {
                clue: rc(rng, [
                    `This spinner is spun twice. Find the probability that it lands on ${c} at least once, as a fraction.`,
                    `What is the probability of at least one ${c} in two spins of this spinner? Give your answer as a fraction.`,
                ]),
                ...fraction(q * q - n, q * q), worked: `P(not ${c}) $= 1 - ${F(p, q)} = ${F(q - p, q)}$. $P = 1 - ${F(q - p, q)} \\times ${F(q - p, q)} = ${F(...low(q * q - n, q * q))}$`, diagram: angled(S, j => (j === S.i ? `${S.a[j]}°` : '')),
            };
        },
        function angleFromTwoSpins(rng) {
            const S = angles(rng, 3);
            if (!S) return null;
            const [p, q] = low(S.a[S.i], 360), c = S.c[S.i];
            if (q > 12) return null;
            return {
                clue: rc(rng, [
                    `When this spinner is spun twice, the probability of ${c} both times is $${F(p * p, q * q)}$. Find the angle of the ${c} sector.`,
                    `The probability that two spins of this spinner are both ${c} is $${F(p * p, q * q)}$. What is the angle of the ${c} sector?`,
                ]),
                ...degrees(S.a[S.i]), worked: `P(${c}) $= \\sqrt{${F(p * p, q * q)}} = ${F(p, q)}$, and $${F(p, q)} \\times 360 = ${S.a[S.i]}$°`, diagram: angled(S, j => (j === S.i ? '?' : '')),
            };
        },
        function totalOfTwoSpins(rng) {
            const n = ri(rng, 4, 6), T = ri(rng, 3, 2 * n - 1), pairs = Array.from({ length: n }, (_, j) => [j + 1, T - j - 1]).filter(([, b]) => b >= 1 && b <= n), over = rng() < 0.4;
            const m = over ? sum(Array.from({ length: n }, (_, j) => Math.max(0, Math.min(n, n - (T - j - 1))))) : pairs.length;
            if (over && T < n + 1) return null;
            return {
                clue: rc(rng, [
                    `This spinner has $${n}$ equal sections. It is spun twice and the numbers are added. Find the probability that the total is ${over ? `more than $${T}$` : `$${T}$`}.`,
                    `Two spins of this spinner are added together. Its $${n}$ sections are equal. What is the probability of a total ${over ? `greater than $${T}$` : `of $${T}$`}?`,
                ]),
                ...fraction(m, n * n), worked: over
                    ? `Totals above $${T}$: $${Array.from({ length: n }, (_, j) => Math.max(0, Math.min(n, n - (T - j - 1)))).filter(Boolean).join(' + ')} = ${m}$ of the $${n * n}$ pairs. $P = ${cancelled(m, n * n)}$`
                    : `Pairs: ${pairs.map(([a, b]) => `$(${a}, ${b})$`).join(', ')}. That is $${m}$ of $${n * n}$: $P = ${cancelled(m, n * n)}$`,
                diagram: spinner(Array.from({ length: n }, (_, j) => ({ label: j + 1 }))),
            };
        },
    ],
};

// ── Two counters from a bag, on a tree diagram (Stage 5) ─────────────────────
// Two colours whose first letters differ, and how many of each.
function bag(rng) {
    const [c, d] = rc(rng, [['red', 'blue'], ['green', 'yellow'], ['white', 'red'], ['orange', 'purple'], ['blue', 'yellow']]), T = ri(rng, 5, 12), a = ri(rng, 2, T - 2);
    return { c, d, T, a, b: T - a };
}
// The tree of two draws; `gone` is 1 when the first counter is kept out. `hide(k)` marks or empties branch k.
function tree({ c, d, T, a, b }, gone, hide = () => null) {
    const [x, y] = [c[0].toUpperCase(), d[0].toUpperCase()], U = T - gone, p = [[a, T], [b, T], [a - gone, U], [b, U], [a, U], [b - gone, U]].map(([m, n], k) => hide(k) ?? `${m}/${n}`);
    return { type: 'tree', essential: true, first: [{ l: x, p: p[0] }, { l: y, p: p[1] }], second: [[{ l: x, p: p[2] }, { l: y, p: p[3] }], [{ l: x, p: p[4] }, { l: y, p: p[5] }]] };
}
const branches = ({ c, d, T, a, b }, gone) => {
    const U = T - gone;
    return [[a, T, `the first counter is ${c}`], [b, T, `the first counter is ${d}`], [a - gone, U, `a ${c} counter follows a ${c} one`], [b, U, `a ${d} counter follows a ${c} one`], [a, U, `a ${c} counter follows a ${d} one`], [b - gone, U, `a ${d} counter follows a ${d} one`]];
};
const replacement = {
    Easy: [
        function putBackTree(rng) {
            const B = bag(rng), k = ri(rng, 0, 3), [m, n] = [k < 2 ? B.a : B.b, k % 2 ? B.b : B.a], [one, two] = [k < 2 ? B.c : B.d, k % 2 ? B.d : B.c], N = B.T * B.T;
            return {
                clue: `A counter is taken from a bag, put back, and then a second one is taken. ${rc(rng, [
                    `Use the tree diagram to find the probability of ${one} then ${two}.`, `The tree diagram shows the probabilities. Find P(${one} then ${two}).`,
                ])}`,
                ...fraction(m * n, N), worked: `Multiply along the branches: $${F(m, B.T)} \\times ${F(n, B.T)} = ${cancelled(m * n, N)}$`, diagram: tree(B, 0),
            };
        },
    ],
    Medium: [
        function missingBranch(rng) {
            const B = bag(rng), k = ri(rng, 2, 5), [m, n, what] = branches(B, 1)[k];
            if (m < 1 || gcd(m, n) > 1) return null;
            return {
                clue: `The tree diagram shows two counters taken from a bag {{constraint:without replacement}}. ${rc(rng, ['Find the missing probability.', 'What probability belongs on the branch marked with a question mark?'])}`,
                ...fraction(m, n), worked: `That branch is the probability that ${what}: $${m}$ of the $${n}$ counters left, so $${F(m, n)}$`, diagram: tree(B, 1, j => (j === k ? '?' : null)),
            };
        },
        function keptOutTree(rng) {
            const B = bag(rng), k = ri(rng, 0, 3), first = k < 2, same = k % 2 === 0, m = first ? B.a : B.b, n = same ? m - 1 : first ? B.b : B.a, [one, other] = first ? [B.c, B.d] : [B.d, B.c], two = same ? one : other, N = B.T * (B.T - 1);
            if (n < 1) return null;
            return {
                clue: `Two counters are taken from a bag {{constraint:without replacement}}. ${rc(rng, [
                    `Use the tree diagram to find the probability of ${one} then ${two}.`, `The tree diagram shows the probabilities. Find P(${one} then ${two}).`,
                ])}`,
                ...fraction(m * n, N), worked: `Multiply along the branches: $${F(m, B.T)} \\times ${F(n, B.T - 1)} = ${cancelled(m * n, N)}$`, diagram: tree(B, 1),
            };
        },
    ],
    Hard: [
        function sameOnTheTree(rng) {
            const B = bag(rng), same = rng() < 0.5, N = B.T * (B.T - 1), [x, y] = same ? [B.a * (B.a - 1), B.b * (B.b - 1)] : [B.a * B.b, B.b * B.a], hidden = same ? [2, 5] : [3, 4];
            return {
                clue: `Two counters are taken from a bag without replacement. The tree diagram is not finished. ${rc(rng, [
                    `Find the probability that the counters are ${same ? 'the same colour' : 'different colours'}.`, `What is the probability of ${same ? 'two counters of one colour' : 'one counter of each colour'}?`,
                ])}`,
                ...fraction(x + y, N), worked: `$P = ${F(x, N)} + ${F(y, N)} = ${cancelled(x + y, N)}$`, diagram: tree(B, 1, j => (hidden.includes(j) ? '?' : null)),
            };
        },
        function backToTheBag(rng) {
            const B = bag(rng), k = ri(rng, 2, 5), [m, n] = branches(B, 1)[k], ask = rng() < 0.5;
            if (m < 1) return null;
            const after = k < 4 ? B.c : B.d, seen = k % 2 ? B.d : B.c, start = after === seen ? m + 1 : m, want = ask ? B.T - start : B.T, other = seen === B.c ? B.d : B.c;
            return {
                clue: `Two counters are taken from a bag of ${B.c} and ${B.d} counters without replacement. The tree diagram shows one probability, not simplified. ${ask ? `How many ${other} counters were in the bag at the start?` : rc(rng, ['How many counters were in the bag at the start?', 'Find the number of counters in the bag before the first one was taken.'])}`,
                ...number(want), worked: `$${n}$ counters were left, so there were $${n} + 1 = ${B.T}$ at the start.${ask ? ` ${cap(seen)}: $${after === seen ? `${m} + 1 = ${start}` : m}$. ${cap(other)}: $${B.T} - ${start} = ${want}$` : ''}`, diagram: tree(B, 1, j => (j === k ? null : '')),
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
    'Probability': {
        'theoretical': from(theoretical),
        'complementary': from(complementary),
        'experimental': from(experimental),
        'multi-event': from(multiEvent),
        'replacement': from(replacement),
    },
};
