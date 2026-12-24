// generators/exam/displays.js — displays of data by category and over time (Data Classification and
// Visualisation, Stage 4, MA4-DAT-C-01): 'sector-divided' (sector graphs and divided bar graphs) and
// 'column-line' (column graphs and line graphs). The data is on the graph, so the graph is essential.
//   Easy   — read one value, the largest or smallest part, or the part that completes a whole
//   Medium — change between a part, an angle, a length and a number of people; totals and differences
//   Hard   — find the whole from one part first, change displays, percentage change, a missing column
//            from a total or a mean, average rates, and an axis that does not start at zero

import { ri, rc, gcd } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { groupThin as grp } from '../shared/number.js';
import { fitsBar } from '../../renderers/diagramCharts.js';

const attempt = firstOf(120);
const sum = (list) => list.reduce((t, v) => t + v, 0);
const shuffled = (rng, list) => { const a = [...list], out = []; while (a.length) out.push(a.splice(ri(rng, 0, a.length - 1), 1)[0]); return out; };
const number = (v, unit = '') => ({ answer: String(v), answerDisplay: `$${grp(v)}$${unit}` });
const word = (s) => ({ answer: s, answerDisplay: s });
const percent = (v) => ({ answer: String(v), answerDisplay: `$${v}\\%$` });
const degrees = (v) => ({ answer: String(v), answerDisplay: `$${v}$°` });
const fraction = (a, b) => { const g = gcd(a, b); return { answer: `${a / g}/${b / g}`, answerDisplay: `$\\frac{${a / g}}{${b / g}}$` }; };

// ── Sector graphs and divided bars ───────────────────────────────────────────
const SURVEYS = [
    { of: 'sports', names: ['Soccer', 'Netball', 'Tennis', 'Cricket', 'AFL'] },
    { of: 'fruits', names: ['Apple', 'Banana', 'Mango', 'Grapes', 'Pear'] },
    { of: 'subjects', names: ['Maths', 'Art', 'Music', 'Science', 'PE'] },
    { of: 'drinks', names: ['Water', 'Milk', 'Juice', 'Tea', 'Cocoa'] },
    { of: 'pets', names: ['Dog', 'Cat', 'Fish', 'Bird', 'Rabbit'] },
    { of: 'colours', names: ['Red', 'Blue', 'Green', 'Purple', 'Pink'] },
];
const WHO = ['students', 'club members', 'shoppers', 'campers', 'visitors'];

// A survey of different percentages, each a multiple of `unit`, that add to 100.
function survey(rng, { unit = 5, least = 10, k = ri(rng, 3, 5) } = {}) {
    const s = rc(rng, SURVEYS), names = shuffled(rng, s.names).slice(0, k), pc = [];
    for (let i = 0; i < k - 1; i++) pc.push(unit * ri(rng, least / unit, Math.floor(50 / unit)));
    pc.push(100 - sum(pc));
    if (pc[k - 1] < least || pc[k - 1] > 60 || new Set(pc).size < k) return null;
    return { of: s.of, who: rc(rng, WHO), names, pc, i: ri(rng, 0, k - 1), k };
}
const sector = (S, label = () => '', square) => ({
    type: 'sector-graph', essential: true,
    parts: S.names.map((name, j) => ({ name, share: S.pc[j], ...(label(j) ? { s: label(j) } : {}), ...(square === j ? { square: true } : {}) })),
});
const bar = (S, label = () => '', extra = {}) => (S.names.every((n, j) => fitsBar(n, S.pc[j], 100)) ? {
    type: 'divided-bar', essential: true, ...extra,
    parts: S.names.map((name, j) => ({ name, share: S.pc[j], ...(label(j) ? { s: label(j) } : {}) })),
} : null);
const angle = (pc) => pc * 3.6;
const deg = (pc) => `${angle(pc)}°`;
const only = (...show) => (j) => show.find(([k]) => k === j)?.[1] || '';

const partWhole = {
    Easy: [
        function restPercent(rng) {
            const S = survey(rng);
            if (!S) return null;
            const { names, pc, i } = S, rest = pc.filter((_, j) => j !== i);
            return {
                clue: rc(rng, [
                    `The sector graph shows the favourite ${S.of} of a group of ${S.who}. What percentage chose ${names[i]}?`,
                    `Each sector shows the percentage of ${S.who} who chose that answer. Find the percentage marked "?".`,
                    `One label is missing from this sector graph of favourite ${S.of}. What percentage should it show?`,
                ]),
                ...percent(pc[i]), worked: `The whole circle is $100\\%$: $100 - ${rest.join(' - ')} = ${pc[i]}\\%$.`,
                diagram: sector(S, j => (j === i ? '?' : `${pc[j]}%`)),
            };
        },
        function restAngle(rng) {
            const S = survey(rng);
            if (!S) return null;
            const { names, pc, i } = S, rest = pc.filter((_, j) => j !== i).map(angle);
            return {
                clue: rc(rng, [
                    `Find the angle of the ${names[i]} sector in this graph of favourite ${S.of}.`,
                    'The angles at the centre of a sector graph add to a full turn. Find the angle marked "?".',
                ]),
                ...degrees(angle(pc[i])), worked: `The angles add to $360$°: $360 - ${rest.join(' - ')} = ${angle(pc[i])}$°.`,
                diagram: sector(S, j => (j === i ? '?' : deg(pc[j]))),
            };
        },
        function mostOrLeast(rng) {
            const S = survey(rng), most = rng() < 0.5;
            if (!S) return null;
            const order = [...S.pc].sort((a, b) => (most ? b - a : a - b)), pick = S.names[S.pc.indexOf(order[0])];
            if (Math.abs(order[0] - order[1]) < 10) return null;
            const isBar = rng() < 0.5, diagram = isBar ? bar(S) : sector(S);
            return diagram && {
                clue: `The ${isBar ? 'divided bar graph' : 'sector graph'} shows the favourite ${S.of} of some ${S.who}. ${most
                    ? rc(rng, ['Which was the most popular?', 'Which answer is the mode?']) : 'Which was the least popular?'}`,
                ...word(pick), worked: `The ${most ? 'largest' : 'smallest'} ${isBar ? 'piece of the bar' : 'sector'} is ${pick}.`, diagram,
            };
        },
        function simpleFraction(rng) {
            const S = survey(rng);
            if (!S) return null;
            const i = S.pc.findIndex(p => p === 25 || p === 50);
            if (i < 0) return null;
            const [n, d] = S.pc[i] === 25 ? [1, 4] : [1, 2];
            return {
                clue: rc(rng, [
                    `What fraction of the ${S.who} chose ${S.names[i]}?`,
                    `The sector graph shows favourite ${S.of}. Write the part that chose ${S.names[i]} as a fraction.`,
                ]),
                ...fraction(n, d), worked: `The ${S.names[i]} sector is ${d === 4 ? 'a quarter' : 'half'} of the circle, because its angle is $${360 / d}$°: $\\frac{${n}}{${d}}$.`,
                diagram: sector(S, only([i, d === 2 ? '180°' : '']), d === 4 ? i : undefined),
            };
        },
        function readScale(rng) {
            const S = survey(rng, { unit: 10, k: ri(rng, 3, 4) }), diagram = S && bar(S, undefined, { scale: true });
            if (!diagram) return null;
            const at = sum(S.pc.slice(0, S.i)), to = at + S.pc[S.i];
            return {
                clue: rc(rng, [
                    `The divided bar graph shows the favourite ${S.of} of some ${S.who}. What percentage chose ${S.names[S.i]}?`,
                    `Use the scale under the bar to find the percentage of ${S.who} who chose ${S.names[S.i]}.`,
                    `How much of the bar, as a percentage, is taken up by ${S.names[S.i]}?`,
                ]),
                ...percent(S.pc[S.i]), worked: `The ${S.names[S.i]} part runs from $${at}\\%$ to $${to}\\%$: $${to} - ${at} = ${S.pc[S.i]}\\%$.`, diagram,
            };
        },
    ],
    Medium: [
        function countToAngle(rng) {
            const S = survey(rng), N = 20 * ri(rng, 1, 12);
            if (!S) return null;
            const f = S.pc[S.i] * N / 100;
            return {
                clue: rc(rng, [
                    `The sector graph shows the favourite ${S.of} of $${N}$ ${S.who}. $${f}$ of them chose ${S.names[S.i]}. Find the angle marked "?".`,
                    `$${f}$ out of $${N}$ ${S.who} chose ${S.names[S.i]}. What angle should the ${S.names[S.i]} sector have?`,
                ]),
                ...degrees(angle(S.pc[S.i])), worked: `$\\frac{${f}}{${N}} \\times 360 = ${angle(S.pc[S.i])}$°.`, diagram: sector(S, only([S.i, '?'])),
            };
        },
        function angleToCount(rng) {
            const S = survey(rng), N = 20 * ri(rng, 1, 12);
            if (!S) return null;
            const a = angle(S.pc[S.i]), f = S.pc[S.i] * N / 100;
            return {
                clue: rc(rng, [
                    `The sector graph shows the favourite ${S.of} of $${N}$ ${S.who}. How many chose ${S.names[S.i]}?`,
                    `$${N}$ ${S.who} were surveyed. Use the angle on the sector graph to find how many chose ${S.names[S.i]}.`,
                ]),
                ...number(f), worked: `$\\frac{${a}}{360} \\times ${N} = ${f}$.`, diagram: sector(S, only([S.i, `${a}°`])),
            };
        },
        function angleToPercent(rng) {
            const S = survey(rng);
            if (!S) return null;
            const a = angle(S.pc[S.i]);
            return {
                clue: rc(rng, [
                    `What percentage of the ${S.who} chose ${S.names[S.i]}?`,
                    `Use the angle on this graph of favourite ${S.of} to find the percentage who chose ${S.names[S.i]}.`,
                ]),
                ...percent(S.pc[S.i]), worked: `$\\frac{${a}}{360} \\times 100 = ${S.pc[S.i]}\\%$.`, diagram: sector(S, only([S.i, `${a}°`])),
            };
        },
        function lengthToCount(rng) {
            const S = survey(rng), L = rc(rng, [10, 20]), N = 20 * ri(rng, 2, 12);
            if (!S) return null;
            const l = S.pc[S.i] * L / 100, f = S.pc[S.i] * N / 100, back = rng() < 0.5, diagram = bar(S, only([S.i, back ? '?' : `${l} cm`]), { total: `${L} cm` });
            if (!diagram) return null;
            return back ? {
                clue: rc(rng, [
                    `The divided bar graph shows the favourite ${S.of} of $${N}$ ${S.who}. $${f}$ of them chose ${S.names[S.i]}. How long is that part of the bar?`,
                    `A bar $${L}$ cm long shows the answers of $${N}$ ${S.who}. Find the length of the part for the $${f}$ who chose ${S.names[S.i]}.`,
                ]),
                ...number(l, ' cm'), worked: `$\\frac{${f}}{${N}} \\times ${L} = ${l}$ cm.`, diagram,
            } : {
                clue: rc(rng, [
                    `The divided bar graph shows the favourite ${S.of} of $${N}$ ${S.who}. How many chose ${S.names[S.i]}?`,
                    `$${N}$ ${S.who} are shown on this bar. Use the lengths to find how many chose ${S.names[S.i]}.`,
                ]),
                ...number(f), worked: `$${l} \\div ${L} \\times ${N} = ${f}$.`, diagram,
            };
        },
        function twoTogether(rng) {
            const S = survey(rng), N = 20 * ri(rng, 2, 12);
            if (!S) return null;
            const j = (S.i + 1) % S.k, [p, q] = [S.pc[S.i], S.pc[j]];
            return {
                clue: rc(rng, [
                    `$${N}$ ${S.who} named their favourite from a list of ${S.of}. How many chose ${S.names[S.i]} or ${S.names[j]}?`,
                    `The sector graph shows the answers of $${N}$ ${S.who}. Find the total number who chose ${S.names[S.i]} or ${S.names[j]}.`,
                ]),
                ...number((p + q) * N / 100), worked: `$${p} + ${q} = ${p + q}\\%$, and $${p + q}\\%$ of $${N}$ is $${(p + q) * N / 100}$.`,
                diagram: sector(S, m => `${S.pc[m]}%`),
            };
        },
    ],
    Hard: [
        function wholeFromPart(rng) {
            const S = survey(rng), N = 20 * ri(rng, 2, 15);
            if (!S) return null;
            const j = (S.i + 1) % S.k, [a, b] = [angle(S.pc[S.i]), angle(S.pc[j])], f = S.pc[S.i] * N / 100, all = rng() < 0.5;
            const found = `$${f} \\div \\frac{${a}}{360} = ${N}$ ${S.who} were surveyed`;
            return {
                clue: all ? rc(rng, [
                    `$${f}$ of the ${S.who} chose ${S.names[S.i]}. How many ${S.who} were surveyed altogether?`,
                    `The ${S.names[S.i]} sector stands for $${f}$ ${S.who}. Find the total number of ${S.who} in the survey.`,
                ]) : rc(rng, [
                    `$${f}$ of the ${S.who} chose ${S.names[S.i]}. How many chose ${S.names[j]}?`,
                    `The ${S.names[S.i]} sector stands for $${f}$ ${S.who}. Work out how many people the ${S.names[j]} sector stands for.`,
                ]),
                ...number(all ? N : S.pc[j] * N / 100),
                worked: all ? `${found}.` : `${found}, so $\\frac{${b}}{360} \\times ${N} = ${S.pc[j] * N / 100}$ chose ${S.names[j]}.`,
                diagram: sector(S, only([S.i, `${a}°`], ...(all ? [] : [[j, `${b}°`]]))),
            };
        },
        function barToSector(rng) {
            const S = survey(rng), L = rc(rng, [10, 12, 15, 16, 20]);
            if (!S) return null;
            const l = Math.round(S.pc[S.i] * L) / 100, diagram = bar(S, only([S.i, `${l} cm`]), { total: `${L} cm` });
            if (!diagram || Math.round(l * 10) !== l * 10) return null;
            return {
                clue: rc(rng, [
                    `The data in this divided bar graph is drawn again as a sector graph. What angle will the ${S.names[S.i]} sector have?`,
                    `Kim turns this divided bar graph of favourite ${S.of} into a sector graph. Find the angle Kim needs for ${S.names[S.i]}.`,
                ]),
                ...degrees(angle(S.pc[S.i])), worked: `The part is $${l} \\div ${L} = ${S.pc[S.i]}\\%$ of the bar, so its angle is $${S.pc[S.i] / 100} \\times 360 = ${angle(S.pc[S.i])}$°.`, diagram,
            };
        },
        function sectorToBar(rng) {
            const S = survey(rng), L = rc(rng, [10, 20]);
            if (!S) return null;
            const a = angle(S.pc[S.i]), l = S.pc[S.i] * L / 100;
            return {
                clue: rc(rng, [
                    `The same data is drawn as a divided bar graph that is $${L}$ cm long. How long is the part for ${S.names[S.i]}?`,
                    `Lee redraws this sector graph as a bar $${L}$ cm long. Find the length Lee needs for ${S.names[S.i]}.`,
                ]),
                ...number(l, ' cm'), worked: `The sector is $\\frac{${a}}{360} = ${S.pc[S.i]}\\%$ of the circle, so the part is $${S.pc[S.i] / 100} \\times ${L} = ${l}$ cm.`,
                diagram: sector(S, only([S.i, `${a}°`])),
            };
        },
        function twiceTheAngle(rng) {
            const s = rc(rng, SURVEYS), names = shuffled(rng, s.names).slice(0, 4), m = rc(rng, [2, 3]), x = 5 * ri(rng, 2, 5), y = 5 * ri(rng, 2, 9), z = 100 - (m + 1) * x - y;
            if (z < 10 || z > 50 || new Set([x, m * x, y, z]).size < 4) return null;
            const S = { names, pc: [x, y, m * x, z] }, N = 20 * ri(rng, 2, 12), people = rng() < 0.5, who = rc(rng, WHO), f = m * x * N / 100;
            const left = 360 - angle(y) - angle(z), solve = `$${m + 1}x = 360 - ${angle(y)} - ${angle(z)} = ${left}$, so $x = ${angle(x)}$`;
            return {
                clue: people ? rc(rng, [
                    `$${N}$ ${who} chose from four ${s.of}. Find $x$, then find how many ${who} chose ${names[2]}.`,
                    `The sector graph shows the answers of $${N}$ ${who}. How many chose ${names[2]}? Find $x$ first.`,
                ]) : rc(rng, [
                    `The angle for ${names[2]} is ${m === 2 ? 'twice' : 'three times'} the angle for ${names[0]}. Find the value of $x$.`,
                    `Write an equation for the angles in this graph of favourite ${s.of}, and solve it to find $x$.`,
                ]),
                ...(people ? number(f) : number(angle(x))),
                worked: `${solve}${people ? `. The ${names[2]} sector is $${m} \\times ${angle(x)} = ${angle(m * x)}$°: $\\frac{${angle(m * x)}}{360} \\times ${N} = ${f}$` : ''}.`,
                diagram: sector(S, j => ['x°', deg(y), `${m}x°`, deg(z)][j]),
            };
        },
        function howManyMore(rng) {
            const S = survey(rng), N = 20 * ri(rng, 2, 12);
            if (!S) return null;
            let [i, j] = [S.i, (S.i + 1) % S.k];
            if (S.pc[i] < S.pc[j]) [i, j] = [j, i];
            const [a, b] = [angle(S.pc[i]), angle(S.pc[j])], d = (S.pc[i] - S.pc[j]) * N / 100;
            return {
                clue: rc(rng, [
                    `$${N}$ ${S.who} chose their favourite from these ${S.of}. How many more chose ${S.names[i]} than ${S.names[j]}?`,
                    `The graph shows the answers of $${N}$ ${S.who}. Find the difference between the numbers who chose ${S.names[i]} and ${S.names[j]}.`,
                ]),
                ...number(d), worked: `The angles differ by $${a} - ${b} = ${a - b}$°, and $\\frac{${a - b}}{360} \\times ${N} = ${d}$.`,
                diagram: sector(S, only([i, `${a}°`], [j, `${b}°`])),
            };
        },
    ],
};

// ── Column graphs and line graphs ────────────────────────────────────────────
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
// Every question about a column says what was counted: "`items` `did` on Monday" or "by 7A".
const COLUMNS = [
    { shows: 'the number of books sold at a book fair each day', y: 'Books sold', names: DAYS, items: 'books', did: 'were sold', on: true },
    { shows: 'the number of people who visited a museum each day', y: 'Visitors', names: DAYS, items: 'people', did: 'visited', on: true },
    { shows: 'the number of pies sold at a canteen each day', y: 'Pies sold', names: DAYS, items: 'pies', did: 'were sold', on: true },
    { shows: 'the number of points scored by each house', y: 'Points', names: ['Red', 'Blue', 'Green', 'Gold'], items: 'points', did: 'were scored', group: ['house', 'houses'], verb: 'scored' },
    { shows: 'the number of cans collected by each class', y: 'Cans', names: ['7A', '7B', '7C', '7D', '7E'], items: 'cans', did: 'were collected', group: ['class', 'classes'], verb: 'collected' },
];
// The temperature climbs to one peak and falls again; the others may go up and down.
const LINES = [
    { shows: 'the temperature during one day', y: 'Temperature (°C)', names: ['6 am', '8 am', '10 am', '12 pm', '2 pm', '4 pm'], unit: '°C', thing: 'temperature', gap: 2, peak: true, tops: [[5, 30], [4, 24], [5, 35]] },
    { shows: 'the depth of water in a tank', y: 'Depth (cm)', names: ['9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm'], unit: ' cm', thing: 'depth', gap: 1, tops: [[10, 60], [20, 120]] },
    { shows: 'the number of people in a pool', y: 'People', names: ['8 am', '10 am', '12 pm', '2 pm', '4 pm', '6 pm'], unit: '', thing: 'number of people', gap: 2, tops: [[10, 60], [20, 100]] },
];

function columnData(rng) {
    const C = rc(rng, COLUMNS), step = rc(rng, [2, 4, 5, 10, 20]), rows = ri(rng, 5, 6), half = step % 2 === 0;
    const v = C.names.map(() => (half ? step / 2 * ri(rng, 1, 2 * rows) : step * ri(rng, 1, rows)));
    if (new Set(v).size < v.length) return null;
    const at = (i) => (C.on ? `on ${FULL[C.names[i]]}` : `by ${C.names[i]}`);
    return { ...C, one: `${C.items} ${C.did}`, v, at, step, top: step * rows, half, i: ri(rng, 0, v.length - 1), name: (i) => FULL[C.names[i]] || C.names[i] };
}
const columnGraph = (D, hide = -1) => ({
    type: 'data-graph', kind: 'column', essential: true, step: D.step, top: D.top, ...(D.half ? { minor: true } : {}), yTitle: D.y,
    points: D.names.map((x, i) => ({ x, v: i === hide ? null : D.v[i] })),
});
function lineData(rng) {
    const C = rc(rng, LINES), [step, top] = rc(rng, C.tops), half = step % 2 === 0, u = half ? step / 2 : step;
    let v = C.names.map(() => u * ri(rng, 1, top / u));
    if (C.peak) {
        const order = [...v].sort((a, b) => a - b), left = order.splice(0, ri(rng, 3, 4));
        v = [...left, ...order.reverse()];
    }
    // neighbouring readings differ, and no jump crosses more than two thirds of the axis
    if (v.some((x, i) => i && (x === v[i - 1] || Math.abs(x - v[i - 1]) > top * 0.67))) return null;
    return { ...C, v, step, top, half, i: ri(rng, 0, v.length - 1) };
}
const lineGraph = (D) => ({
    type: 'data-graph', kind: 'line', essential: true, step: D.step, top: D.top, ...(D.half ? { minor: true } : {}), yTitle: D.y, points: D.names.map((x, i) => ({ x, v: D.v[i] })),
});
const only1 = (list, v) => list.filter(x => x === v).length === 1;

// Pairs for an axis that starts at `from`: the second column looks `k` times as tall as the first.
const MISLEADING = [[40, 50, 60], [60, 80, 100], [15, 20, 25], [90, 100, 110], [30, 40, 60], [45, 50, 60], [80, 100, 140], [180, 200, 220], [70, 80, 100], [35, 40, 50], [160, 200, 240], [45, 50, 55]];

const columnLine = {
    Easy: [
        function readColumn(rng) {
            const D = columnData(rng);
            return D && {
                clue: rc(rng, [
                    `The column graph shows ${D.shows}. How many ${D.one} ${D.at(D.i)}?`,
                    `Read the graph to find how many ${D.one} ${D.at(D.i)}.`,
                ]),
                ...number(D.v[D.i]), worked: `The ${D.name(D.i)} column reaches $${D.v[D.i]}$ on the vertical axis.`, diagram: columnGraph(D),
            };
        },
        function tallest(rng) {
            const D = columnData(rng), most = rng() < 0.5;
            if (!D) return null;
            const pick = D.name(D.v.indexOf(most ? Math.max(...D.v) : Math.min(...D.v)));
            return {
                clue: `The column graph shows ${D.shows}. ${D.on ? `On which day was the number the ${most ? 'greatest' : 'smallest'}?` : `Which ${D.group[0]} ${D.verb} the ${most ? 'most' : 'fewest'} ${D.items}?`}`,
                ...word(pick), worked: `The ${most ? 'tallest' : 'shortest'} column is ${pick}.`, diagram: columnGraph(D),
            };
        },
        function howManyAbove(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const line = D.step * ri(rng, 2, D.top / D.step - 2), n = D.v.filter(v => v > line).length;
            return n > 0 && !D.v.includes(line) && {
                clue: D.on ? `The column graph shows ${D.shows}. On how many days was the number more than $${line}$?` : `The column graph shows ${D.shows}. How many ${D.group[1]} ${D.verb} more than $${line}$ ${D.items}?`,
                ...number(n), worked: `Count the columns that end above $${line}$: $${n}$.`, diagram: columnGraph(D),
            };
        },
        function readLine(rng) {
            const D = lineData(rng);
            return D && {
                clue: rc(rng, [
                    `The line graph shows ${D.shows}. What was the ${D.thing} at ${D.names[D.i]}?`,
                    `Use the line graph to find the ${D.thing} at ${D.names[D.i]}.`,
                ]),
                ...number(D.v[D.i], D.unit), worked: `At ${D.names[D.i]} the point is level with $${D.v[D.i]}$${D.unit} on the vertical axis.`, diagram: lineGraph(D),
            };
        },
        function highestTime(rng) {
            const D = lineData(rng), most = rng() < 0.5;
            if (!D) return null;
            const v = most ? Math.max(...D.v) : Math.min(...D.v);
            return only1(D.v, v) && {
                clue: `The line graph shows ${D.shows}. At which of the times marked was the ${D.thing} ${most ? 'greatest' : 'least'}?`,
                ...word(D.names[D.v.indexOf(v)]), worked: `The ${most ? 'highest' : 'lowest'} point is at ${D.names[D.v.indexOf(v)]}.`, diagram: lineGraph(D),
            };
        },
    ],
    Medium: [
        function altogether(rng) {
            const D = columnData(rng);
            return D && {
                clue: rc(rng, [`The column graph shows ${D.shows}. How many ${D.one} altogether?`, `Add the values on this column graph to find how many ${D.one} altogether.`]),
                ...number(sum(D.v)), worked: `$${D.v.join(' + ')} = ${grp(sum(D.v))}$.`, diagram: columnGraph(D),
            };
        },
        function columnDifference(rng) {
            const D = columnData(rng);
            if (!D) return null;
            let [i, j] = [D.i, (D.i + 2) % D.v.length];
            if (D.v[i] < D.v[j]) [i, j] = [j, i];
            const range = rng() < 0.4, [a, b] = range ? [Math.max(...D.v), Math.min(...D.v)] : [D.v[i], D.v[j]];
            return {
                clue: range ? `The column graph shows ${D.shows}. What is the {{concept:range}} of the values?`
                    : rc(rng, [`How many more ${D.one} ${D.at(i)} than ${D.at(j)}?`, `The column graph shows ${D.shows}. Find the difference between ${D.name(i)} and ${D.name(j)}.`]),
                ...number(a - b), worked: `$${a} - ${b} = ${a - b}$.`, diagram: columnGraph(D),
            };
        },
        function columnFraction(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const v = D.v[D.i], T = sum(D.v), g = gcd(v, T);
            return T / g <= 20 && {
                clue: `The column graph shows ${D.shows}. What fraction of the ${D.one} ${D.at(D.i)}? Give your answer {{constraint:in simplest form}}.`,
                ...fraction(v, T), worked: `$\\frac{${v}}{${T}} = \\frac{${v / g}}{${T / g}}$.`, diagram: columnGraph(D),
            };
        },
        function lineChange(rng) {
            const D = lineData(rng);
            if (!D) return null;
            const i = ri(rng, 0, 3), j = ri(rng, i + 1, 5), d = D.v[j] - D.v[i], up = d > 0;
            return d !== 0 && {
                clue: rc(rng, [
                    `The line graph shows ${D.shows}. By how much did the ${D.thing} ${up ? 'rise' : 'fall'} from ${D.names[i]} to ${D.names[j]}?`,
                    `Find the ${up ? 'increase' : 'decrease'} in the ${D.thing} between ${D.names[i]} and ${D.names[j]}.`,
                ]),
                ...number(Math.abs(d), D.unit), worked: `From $${D.v[i]}$ to $${D.v[j]}$: $${Math.max(D.v[i], D.v[j])} - ${Math.min(D.v[i], D.v[j])} = ${Math.abs(d)}$${D.unit}.`, diagram: lineGraph(D),
            };
        },
        function steepest(rng) {
            const D = lineData(rng), up = rng() < 0.5;
            if (!D) return null;
            const ds = D.v.slice(1).map((v, i) => (up ? v - D.v[i] : D.v[i] - v)), best = Math.max(...ds), i = ds.indexOf(best);
            const ans = `${D.names[i]} to ${D.names[i + 1]}`;
            return best > 0 && only1(ds, best) && {
                clue: `The line graph shows ${D.shows}. Between which two readings, one after the other, did the ${D.thing} ${up ? 'rise' : 'fall'} the most?`,
                ...word(ans), worked: `The line ${up ? 'climbs' : 'drops'} most steeply from ${D.names[i]} to ${D.names[i + 1]}: a change of $${best}$${D.unit}.`, diagram: lineGraph(D),
            };
        },
        function lineRange(rng) {
            const D = lineData(rng);
            if (!D) return null;
            const [a, b] = [Math.max(...D.v), Math.min(...D.v)];
            return {
                clue: `The line graph shows ${D.shows}. Find the difference between the highest and lowest readings.`,
                ...number(a - b, D.unit), worked: `$${a} - ${b} = ${a - b}$${D.unit}.`, diagram: lineGraph(D),
            };
        },
    ],
    Hard: [
        function shareOfTotal(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const v = D.v[D.i], T = sum(D.v), p = 100 * v / T;
            return Number.isInteger(p) && {
                clue: rc(rng, [
                    `The column graph shows ${D.shows}. What percentage of the ${D.one} ${D.at(D.i)}?`,
                    `Work out the total shown on this graph, then the percentage of the ${D.items} that ${D.did} ${D.at(D.i)}.`,
                ]),
                ...percent(p), worked: `Total: $${D.v.join(' + ')} = ${T}$. $\\frac{${v}}{${T}} \\times 100 = ${p}\\%$.`, diagram: columnGraph(D),
            };
        },
        function percentageChange(rng) {
            const line = rng() < 0.6, D = line ? lineData(rng) : columnData(rng);
            // a percentage of a temperature in degrees Celsius means nothing
            if (!D || D.group || D.peak) return null;
            const i = ri(rng, 0, D.v.length - 2), j = i + 1, [a, b] = [D.v[i], D.v[j]], p = 100 * (b - a) / a, up = p > 0;
            const [from, to] = line ? [D.names[i], D.names[j]] : [FULL[D.names[i]], FULL[D.names[j]]];
            return Number.isInteger(p) && p !== 0 && Math.abs(p) <= 200 && {
                clue: `The ${line ? 'line' : 'column'} graph shows ${D.shows}. Find the percentage ${up ? 'increase' : 'decrease'} from ${from} to ${to}.`,
                ...percent(Math.abs(p)), worked: `The change is $${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(b - a)}$, and $\\frac{${Math.abs(b - a)}}{${a}} \\times 100 = ${Math.abs(p)}\\%$.`,
                diagram: line ? lineGraph(D) : columnGraph(D),
            };
        },
        function missingColumn(rng) {
            const D = columnData(rng);
            if (!D) return null;
            const T = sum(D.v), n = D.v.length, rest = D.v.filter((_, j) => j !== D.i), mean = T / n, byMean = rng() < 0.6;
            if (byMean && !Number.isInteger(mean)) return null;
            return {
                clue: byMean ? rc(rng, [
                    `One column is missing. The mean of all $${n}$ values is $${mean}$. Find the missing value.`,
                    `The column graph shows ${D.shows}, with one value missing. The mean for all $${n}$ columns is $${mean}$. What is the value for ${D.name(D.i)}?`,
                ]) : `The column graph shows ${D.shows}. Altogether, $${grp(T)}$ ${D.one}. What value should the missing column show?`,
                ...number(D.v[D.i]),
                worked: `${byMean ? `Total: $${n} \\times ${mean} = ${T}$. ` : ''}The other columns add to $${rest.join(' + ')} = ${T - D.v[D.i]}$, so the missing value is $${T} - ${T - D.v[D.i]} = ${D.v[D.i]}$.`,
                diagram: columnGraph(D, D.i),
            };
        },
        function averageRate(rng) {
            const D = lineData(rng);
            if (!D) return null;
            const i = ri(rng, 0, 3), j = ri(rng, i + 2, 5), d = D.v[j] - D.v[i], hours = (j - i) * D.gap, r = Math.abs(d) / hours;
            return d !== 0 && Number.isInteger(r * 2) && {
                clue: rc(rng, [
                    `The line graph shows ${D.shows}. Find the average change in the ${D.thing} per hour from ${D.names[i]} to ${D.names[j]}.`,
                    `On average, by how much did the ${D.thing} ${d > 0 ? 'rise' : 'fall'} each hour between ${D.names[i]} and ${D.names[j]}?`,
                ].slice(d > 0 ? 0 : 1)),
                ...number(r, D.unit ? `${D.unit} per hour` : ' per hour'),
                worked: `A change of $${Math.max(D.v[i], D.v[j])} - ${Math.min(D.v[i], D.v[j])} = ${Math.abs(d)}$${D.unit} in $${hours}$ hours: $${Math.abs(d)} \\div ${hours} = ${r}$${D.unit} per hour.`,
                diagram: lineGraph(D),
            };
        },
        function misleading(rng) {
            const [from, a, b] = rc(rng, MISLEADING), k = (b - from) / (a - from), p = 100 * (b - a) / a, step = (a - from) / (a - from >= 10 && (a - from) % 10 === 0 && b - from <= 3 * (a - from) ? 2 : 1);
            const [x, y] = rc(rng, [['May', 'June'], ['2024', '2025'], ['Week 1', 'Week 2'], ['Term 1', 'Term 2']]), sold = rc(rng, ['Tickets sold', 'Members', 'Sales']), times = k === 2 ? 'twice' : `$${k}$ times`;
            return {
                clue: rc(rng, [
                    `The axis of this graph does not start at zero, so the column for ${y} looks ${times} as tall as the column for ${x}. Find the real percentage increase.`,
                    `Tom looks at this graph and says there were ${times} as many in ${y} as in ${x}. Read the scale to find the actual percentage increase from ${x} to ${y}.`,
                    `This graph is misleading because its scale starts at $${from}$. By what percentage did the number really increase from ${x} to ${y}?`,
                ]),
                ...percent(p), worked: `Read the values: $${a}$ and $${b}$. The increase is $${b - a}$, and $\\frac{${b - a}}{${a}} \\times 100 = ${p}\\%$, not ${times} as many.`,
                diagram: { type: 'data-graph', kind: 'column', essential: true, step, from, top: b + step, yTitle: sold, points: [{ x, v: a }, { x: y, v: b }] },
            };
        },
    ],
};

const asked = (pools) => ({ exclusive: true, fn: (rng, diff) => attempt(() => rc(rng, pools[diff] || pools.Medium)(rng) || null) });

export const EXAM_OPS = {
    'Data Classification and Visualisation': { 'column-line': asked(columnLine), 'sector-divided': asked(partWhole) },
};
