// =============================================================
// generators/shared/graphs.js
// The data and the drawing of a sector graph, a divided bar graph and a column graph, for every topic that
// reads its numbers from one.
// =============================================================
import { rc, ri, shuffled } from '../genUtils.js';
import { fitsBar } from '../../renderers/diagramCharts.js';
import { sum, times } from './summary.js';


// ── Surveys: sector graphs and divided bars ──────────────────────────────────
export const SURVEYS = [
    { of: 'sports', names: ['Soccer', 'Netball', 'Tennis', 'Cricket', 'AFL'] },
    { of: 'fruits', names: ['Apple', 'Banana', 'Mango', 'Grapes', 'Pear'] },
    { of: 'subjects', names: ['Maths', 'Art', 'Music', 'Science', 'PE'] },
    { of: 'drinks', names: ['Water', 'Milk', 'Juice', 'Tea', 'Cocoa'] },
    { of: 'pets', names: ['Dog', 'Cat', 'Fish', 'Bird', 'Rabbit'] },
    { of: 'colours', names: ['Red', 'Blue', 'Green', 'Purple', 'Pink'] },
];
export const WHO = ['students', 'club members', 'shoppers', 'campers', 'visitors'];

// A survey of different percentages, each a multiple of `unit`, that add to 100.
export function survey(rng, { unit = 5, least = 10, k = ri(rng, 3, 5) } = {}) {
    const s = rc(rng, SURVEYS), names = shuffled(rng, s.names).slice(0, k), pc = [];
    for (let i = 0; i < k - 1; i++) pc.push(unit * ri(rng, least / unit, Math.floor(50 / unit)));
    pc.push(100 - sum(pc));
    if (pc[k - 1] < least || pc[k - 1] > 60 || new Set(pc).size < k) return null;
    return { of: s.of, who: rc(rng, WHO), names, pc, i: ri(rng, 0, k - 1), k };
}
/** The survey as a sector graph; `label(j)` is the text in part j, and `square` marks a quarter turn. */
export const sector = (S, label = () => '', square) => ({
    type: 'sector-graph', essential: true,
    parts: S.names.map((name, j) => ({ name, share: S.pc[j], ...(label(j) ? { s: label(j) } : {}), ...(square === j ? { square: true } : {}) })),
});
/** The survey as a divided bar, or null when a name does not fit in its part. */
export const bar = (S, label = () => '', extra = {}) => (S.names.every((n, j) => fitsBar(n, S.pc[j], 100)) ? {
    type: 'divided-bar', essential: true, ...extra,
    parts: S.names.map((name, j) => ({ name, share: S.pc[j], ...(label(j) ? { s: label(j) } : {}) })),
} : null);

// ── Column graphs ────────────────────────────────────────────────────────────
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
// Every question about a column says what was counted: "`items` `did` on Monday" or "by 7A".
const COLUMNS = [
    { shows: 'the number of books sold at a book fair each day', y: 'Books sold', names: DAYS, items: 'books', did: 'were sold', on: true },
    { shows: 'the number of people who visited a museum each day', y: 'Visitors', names: DAYS, items: 'people', did: 'visited', on: true },
    { shows: 'the number of pies sold at a canteen each day', y: 'Pies sold', names: DAYS, items: 'pies', did: 'were sold', on: true },
    { shows: 'the number of points scored by each house', y: 'Points', names: ['Red', 'Blue', 'Green', 'Gold'], items: 'points', did: 'were scored', group: ['house', 'houses'], verb: 'scored' },
    { shows: 'the number of cans collected by each class', y: 'Cans', names: ['7A', '7B', '7C', '7D', '7E'], items: 'cans', did: 'were collected', group: ['class', 'classes'], verb: 'collected' },
];

/** Different values for a column graph, each on a gridline or halfway between two; `i` is one of the columns. */
export function columnData(rng) {
    const C = rc(rng, COLUMNS), step = rc(rng, [2, 4, 5, 10, 20]), rows = ri(rng, 5, 6), half = step % 2 === 0;
    const v = C.names.map(() => (half ? step / 2 * ri(rng, 1, 2 * rows) : step * ri(rng, 1, rows)));
    if (new Set(v).size < v.length) return null;
    const at = (i) => (C.on ? `on ${FULL[C.names[i]]}` : `by ${C.names[i]}`);
    return { ...C, one: `${C.items} ${C.did}`, v, at, step, top: step * rows, half, i: ri(rng, 0, v.length - 1), name: (i) => FULL[C.names[i]] || C.names[i] };
}
/** The column graph of those values; `hide` leaves one column out. */
export const columnGraph = (D, hide = -1) => ({
    type: 'data-graph', kind: 'column', essential: true, step: D.step, top: D.top, ...(D.half ? { minor: true } : {}), yTitle: D.y,
    points: D.names.map((x, i) => ({ x, v: i === hide ? null : D.v[i] })),
});

// ── Line graphs ──────────────────────────────────────────────────────────────
// The temperature climbs to one peak and falls again; the others may go up and down.
const LINES = [
    { shows: 'the temperature during one day', y: 'Temperature (°C)', names: ['6 am', '8 am', '10 am', '12 pm', '2 pm', '4 pm'], unit: '°C', thing: 'temperature', gap: 2, peak: true, tops: [[5, 30], [4, 24], [5, 35]] },
    { shows: 'the depth of water in a tank', y: 'Depth (cm)', names: ['9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm'], unit: ' cm', thing: 'depth', gap: 1, tops: [[10, 60], [20, 120]] },
    { shows: 'the number of people in a pool', y: 'People', names: ['8 am', '10 am', '12 pm', '2 pm', '4 pm', '6 pm'], unit: '', thing: 'number of people', gap: 2, tops: [[10, 60], [20, 100]] },
];

/** Readings for a line graph, each on a gridline or halfway between two; `i` is one of them. */
export function lineData(rng) {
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
export const lineGraph = (D) => ({
    type: 'data-graph', kind: 'line', essential: true, step: D.step, top: D.top, ...(D.half ? { minor: true } : {}), yTitle: D.y, points: D.names.map((x, i) => ({ x, v: D.v[i] })),
});

// ── Groups sorted into categories ────────────────────────────────────────────
// `is` finishes the sentence "One student …": in the category, then not in it.
export const CATEGORIES = [
    { shows: 'how a group of students travel to school', y: 'Students', who: 'student', is: { Walk: ['walks', 'does not walk'], Bus: ['catches the bus', 'does not catch the bus'], Car: ['comes by car', 'does not come by car'], Bike: ['rides a bike', 'does not ride a bike'] } },
    { shows: 'the favourite season of each student in a class', y: 'Students', who: 'student', is: { Summer: ['chose summer', 'did not choose summer'], Autumn: ['chose autumn', 'did not choose autumn'], Winter: ['chose winter', 'did not choose winter'], Spring: ['chose spring', 'did not choose spring'] } },
    { shows: 'the colours of the cars in a car park', y: 'Cars', who: 'car', is: { White: ['is white', 'is not white'], Grey: ['is grey', 'is not grey'], Blue: ['is blue', 'is not blue'], Red: ['is red', 'is not red'] } },
    { shows: 'the pets seen by a vet one morning', y: 'Pets', who: 'pet', is: { Dog: ['is a dog', 'is not a dog'], Cat: ['is a cat', 'is not a cat'], Bird: ['is a bird', 'is not a bird'], Rabbit: ['is a rabbit', 'is not a rabbit'] } },
    { shows: 'the books on a shelf', y: 'Books', who: 'book', is: { Crime: ['is a crime novel', 'is not a crime novel'], Sport: ['is about sport', 'is not about sport'], Travel: ['is about travel', 'is not about travel'], Poetry: ['is a book of poems', 'is not a book of poems'] } },
];
// Gridlines every second one, with a lighter line for the odd numbers.
export const categoryGraph = (y, names, v) => ({ type: 'data-graph', kind: 'column', essential: true, step: 2, top: 2 * Math.ceil((Math.max(...v.map(x => x ?? 0)) + 1) / 2), minor: true, yTitle: y, points: names.map((x, i) => ({ x, v: v[i] })) });

// ── Things counted for each member of a group: dot plots and frequency tables ─
export const COUNTS = [
    { shows: (n) => `the number of pets owned by $${n}$ students`, one: 'student', has: 'has', things: 'pets', single: 'pet', title: 'Number of pets' },
    { shows: (n) => `the number of goals scored in $${n}$ matches`, one: 'match', has: 'had', things: 'goals', single: 'goal', title: 'Goals in a match' },
    { shows: (n) => `the number of books read by $${n}$ students in a month`, one: 'student', has: 'read', things: 'books', single: 'book', title: 'Books read' },
    { shows: (n) => `the number of people in each of $${n}$ cars`, one: 'car', has: 'had', things: 'people', single: 'person', title: 'People in a car', from: 1, most: 8 },
];
/** The position of the one largest value, or -1 when two are equal. */
export const top = (f) => { const m = Math.max(...f), i = f.indexOf(m); return f.lastIndexOf(m) === i ? i : -1; };
/** `k` whole-number values with their frequencies `f`; `size` is the smallest and largest group. */
export function countData(rng, size, { k = 5, most = 6, least = 1 } = {}) {
    const D = rc(rng, COUNTS), lo = (D.from ?? 0) + ri(rng, 0, 2), at = times(k, (j) => lo + j), f = at.map(() => ri(rng, least, most)), N = sum(f);
    if (D.most && lo + k - 1 > D.most) return null;
    if (N < size[0] || N > size[1] || !f[0] || !f[k - 1]) return null;
    const all = at.flatMap((x, j) => times(f[j], () => x));
    return {
        ...D, at, f, N, all, lo, hi: lo + k - 1, k, mode: top(f), shown: D.shows(N),
        total: at.map((x, j) => `${x} \\times ${f[j]}`).join(' + '),
        plot: { type: 'dot-plot', essential: true, counts: Object.fromEntries(at.map((x, j) => [x, f[j]])), lo, hi: lo + k - 1, title: D.title },
        table: (cells = {}) => ({ type: 'table', essential: true, head: [D.title, ...at], rows: [['Frequency', ...f.map((x, j) => cells[j] ?? x)]] }),
    };
}
