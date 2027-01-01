// =============================================================
// generators/shared/trends.js
// Two quantities that go together, for scatter plots and lines of best fit (MA5-DAT-C-02). The numbers of each
// model suit what it is about, so a predicted test mark never passes 100 and a car never costs less than nothing.
// =============================================================
import { rc, ri, shuffled } from '../genUtils.js';
import { dollars, number } from './answers.js';
import { times } from './summary.js';

// `y` of `at(x)` names a value ("the test mark of a student who studies for 6 hours"), `none` is x = 0 and `one` is one
// more unit of x. `where` says what x and y stand for, `grows` names x and `find` starts a question that wants it. A whole-number model has a
// gradient in `m` and an intercept in `c`; `grid` lists [gradient, intercepts, rows] whose line crosses the grid.
const of = (v, unit) => `$${v}$ ${unit}${v === 1 ? '' : 's'}`;
const TRENDS = [
    {
        x: 'hours of study', y: 'test mark', thing: 'student', who: 'students', at: (v) => `a student who studies for ${of(v, 'hour')}`, none: 'a student who does not study', one: 'hour of study', grows: 'number of hours of study', find: 'How many hours of study give',
        where: ['the number of hours of study', 'the test mark'], axes: ['Hours of study', 'Test mark'], xUnit: ' hours', unit: ' marks', m: [3, 5], c: [30, 45], grid: [[5, [20, 30], 10]],
    },
    {
        x: 'weeks of training', y: 'push-up count', thing: 'person', who: 'people', at: (v) => `a person after ${of(v, 'week')} of training`, none: 'a person who has not trained', one: 'week of training', grows: 'number of weeks of training', find: 'How many weeks of training give',
        where: ['the number of weeks of training', 'the number of push-ups in a minute'], axes: ['Weeks of training', 'Push-ups in a minute'], xUnit: ' weeks', unit: ' push-ups', m: [2, 4], c: [8, 18], grid: [[2.5, [5, 10, 15], 5], [5, [10], 10]],
    },
    {
        x: 'age of a tree', y: 'trunk width', thing: 'tree', who: 'trees', at: (v) => `a tree that is ${of(v, 'year')} old`, one: 'year of age', grows: 'age of a tree', find: 'What age of tree gives',
        where: ['the age of a tree in years', 'the width of its trunk in centimetres'], axes: ['Age (years)', 'Trunk width (cm)'], xUnit: ' years', unit: ' cm', m: [2, 4], c: [1, 6], grid: [[2.5, [5, 10], 5], [5, [10], 10]],
    },
    {
        x: 'mass of a parcel', y: 'postage cost', thing: 'parcel', who: 'parcels', at: (v) => `a parcel with a mass of $${v}$ kg`, one: 'kilogram of mass', grows: 'mass of a parcel', find: 'What mass of parcel gives',
        where: ['the mass of a parcel in kilograms', 'the cost of posting it in dollars'], axes: ['Mass (kg)', 'Postage ($)'], xUnit: ' kg', unit: '$', m: [2, 4], c: [5, 12], grid: [[2.5, [5, 10], 5], [5, [10], 10]],
    },
    {
        x: 'age of a car', y: 'value', thing: 'car', who: 'cars', at: (v) => `a car that is ${of(v, 'year')} old`, none: 'a new car', one: 'year of age', grows: 'age of a car', find: 'What age of car gives', zero: true,
        where: ['the age of a car in years', 'its value in thousands of dollars'], axes: ['Age (years)', 'Value ($1000s)'], xUnit: ' years', unit: ' thousand dollars', m: [-4, -2], c: [42, 52], grid: [[-2.5, [30, 35, 40], 5], [-5, [60], 10]],
    },
    {
        x: 'weeks of practice', y: 'error count', thing: 'student', who: 'students', at: (v) => `a student after ${of(v, 'week')} of practice`, none: 'a student who has not practised', one: 'week of practice', grows: 'number of weeks of practice', find: 'How many weeks of practice give', zero: true,
        where: ['the number of weeks of practice', 'the number of errors in a typing test'], axes: ['Weeks of practice', 'Typing errors'], xUnit: ' weeks', unit: ' errors', m: [-3, -2], c: [32, 40], grid: [[-2.5, [30, 35], 5], [-5, [60], 10]],
    },
    {
        x: 'distance from the city', y: 'daily price', thing: 'car park', who: 'car parks', at: (v) => `a car park $${v}$ km from the city`, none: 'a car park in the city', one: 'kilometre from the city', grows: 'distance from the city', find: 'What distance from the city gives',
        where: ['the distance of a car park from the city in kilometres', 'its daily price in dollars'], axes: ['Distance from the city (km)', 'Daily price ($)'], xUnit: ' km', unit: '$', m: [-4, -2], c: [42, 50], grid: [[-2.5, [30, 35, 40], 5], [-5, [60], 10]],
    },
];
/** The largest x a model is used for, and the width of every plot. */
export const X_MAX = 10;

/** "+ 5", "- 5" or nothing, and the whole equation. */
export const plus = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`);
export const equation = (m, c) => `y = ${m === 1 ? '' : m === -1 ? '-' : m}x${plus(c)}`;
export const trend = (rng, want = () => true) => rc(rng, TRENDS.filter(want));
/** "where $x$ is … and $y$ is …" */
export const where = (T) => `where $x$ is ${T.where[0]} and $y$ is ${T.where[1]}`;
/** The answer pair for a value of y, and the same value written in a sentence. */
export const yValue = (T, v) => (T.unit === '$' ? dollars(v) : number(v, T.unit));
export const said = (T, v) => (/count|mark/.test(T.y) ? `$${v}$` : yValue(T, v).answerDisplay);
export const the = (phrase) => phrase.replace(/^a /, 'the ');

/** A context with a whole-number model. */
export function wholeModel(rng) {
    const T = trend(rng);
    return { T, m: ri(rng, ...T.m), c: ri(rng, ...T.c) };
}

/**
 * A scatter plot with a line of best fit that crosses the grid. `n` points have different values of x from `from` to
 * `to`; none is on the line, and about half are on a gridline. `row` is the height of one row of the grid.
 */
export function gridTrend(rng, { n = ri(rng, 7, 9), from = 1, to = X_MAX, T = trend(rng) } = {}) {
    const [m, cs, row] = rc(rng, T.grid), c = rc(rng, cs), on = (x) => m * x + c;
    const xs = shuffled(rng, times(to - from + 1, (i) => from + i)).slice(0, n).sort((a, b) => a - b);
    const pts = xs.map((x) => {
        const side = rng() < 0.5 ? 1 : -1, y = on(x), step = row / 5;
        const near = side > 0 ? row * Math.floor(y / row + 1) : row * Math.ceil(y / row - 1);
        return [x, rng() < 0.5 && Math.abs(near - y) >= row * 0.4 ? near : Math.round((y + side * step * ri(rng, 2, 4)) * 2) / 2];
    });
    if (pts.length < n || pts.some(([x, y]) => y < 1 || Math.abs(y - on(x)) < row * 0.39)) return null;
    const above = pts.filter(([x, y]) => y > on(x)).length;
    if (above < n * 0.25 || above > n * 0.75) return null;
    // a line of best fit has the points balanced about it
    if (Math.abs(pts.reduce((s, [x, y]) => s + y - on(x), 0)) / n > row * 0.15) return null;
    // a point just under the title of the axis gets a row of its own
    const top = row * Math.ceil(Math.max(...pts.map(p => p[1] + (p[0] < 5 ? row / 3 : 0)), on(0), on(X_MAX)) / row);
    return {
        T, m, c, row, on, pts, xs, n, above, top,
        /** The values of x where the line crosses a corner of the grid. */
        corners: times(X_MAX + 1, (x) => x).filter(x => Number.isInteger(on(x) / row)),
        plot: (line = true) => ({ type: 'scatter', essential: true, pts, ...(line ? { line: { m, c } } : {}), xMax: X_MAX, yMax: top, xStep: 1, yStep: row, xTitle: T.axes[0], yTitle: T.axes[1] }),
    };
}
