// =============================================================
// generators/shared/graphs.js
// The data and the drawing of a sector graph, a divided bar graph and a column graph, for every topic that
// reads its numbers from one.
// =============================================================
import { rc, ri, shuffled } from '../genUtils.js';
import { fitsBar } from '../../renderers/diagramCharts.js';

const sum = (list) => list.reduce((t, v) => t + v, 0);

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
