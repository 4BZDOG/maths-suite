// generators/shared/linearModels.js — everyday amounts that change by the same number each time.
// COSTS are a fee and then so much for each hour, km or guest. CHANGES start at an amount and go up or down.
// Every size is one a student could meet: `F` is the fee or the starting amount and `r` the rate, as [least, most, step];
// `n` is a usual number of hours (or km, months …). A context that can be graphed has `grid`: the value of one
// gridline, the gridlines climbed for each unit across (`up`) and where the line starts (`from`).

import { rcFresh, ri } from '../genUtils.js';
import { groupThin } from './number.js';

const an = (n) => (/^(8|11$|18$)/.test(String(n)) ? 'an' : 'a');
const timed = (unit, noun) => (n) => `${an(n)} $${n}$-${unit} ${noun}`;
export const plural = (n, unit) => `$${groupThin(n)}$ ${unit}${n === 1 || unit === 'km' ? '' : 's'}`;

export const COSTS = [
    { who: 'A bike shop', fee: 'fixed fee', unit: 'hour', v: 't', job: timed('hour', 'bike hire'), of: 'hiring a bike', F: [8, 20, 1], r: [4, 12, 1], n: [2, 8], grid: { step: 5, up: [1, 2], from: [1, 4] } },
    { who: 'A plumber', fee: 'call-out fee', unit: 'hour', v: 't', job: timed('hour', 'job'), of: 'a plumbing job', F: [60, 120, 10], r: [80, 130, 5], n: [2, 6], grid: { step: 40, up: [2, 3], from: [1, 3] } },
    { who: 'An electrician', fee: 'call-out fee', unit: 'hour', v: 't', job: timed('hour', 'job'), of: 'an electrical job', F: [50, 110, 10], r: [75, 120, 5], n: [2, 6], grid: { step: 50, up: [2, 2], from: [1, 3] } },
    { who: 'A taxi', fee: 'flag fall', unit: 'km', v: 'd', job: (n) => `${an(n)} $${n}$ km trip`, of: 'a taxi trip', F: [4, 6, 1], r: [2, 3, 1], n: [4, 30], grid: { step: 2, up: [1, 1], from: [2, 3] } },
    { who: 'A gym', fee: 'joining fee', unit: 'month', v: 'm', job: timed('month', 'membership'), of: 'a gym membership', F: [30, 90, 10], r: [40, 80, 5], n: [3, 12], grid: { step: 20, up: [2, 3], from: [1, 4] } },
    { who: 'A kayak hire company', fee: 'booking fee', unit: 'hour', v: 't', job: timed('hour', 'kayak hire'), of: 'hiring a kayak', F: [5, 20, 5], r: [15, 28, 1], n: [2, 7], grid: { step: 10, up: [1, 2], from: [1, 3] } },
    { who: 'A community hall', fee: 'cleaning fee', unit: 'hour', v: 't', job: timed('hour', 'booking'), of: 'hiring the hall', F: [50, 120, 10], r: [30, 65, 5], n: [2, 8], grid: { step: 20, up: [2, 3], from: [2, 5] } },
    { who: 'A T-shirt printer', fee: 'set-up fee', unit: 'shirt', v: 'n', job: (n) => `an order of $${n}$ shirts`, of: 'printing T-shirts', F: [40, 100, 10], r: [8, 18, 1], n: [10, 60] },
    { who: 'A party venue', fee: 'booking fee', unit: 'guest', v: 'g', job: (n) => `a party for $${n}$ guests`, of: 'a party', F: [80, 200, 10], r: [18, 35, 1], n: [10, 40] },
    { who: 'A removalist', fee: 'call-out fee', unit: 'hour', v: 't', job: timed('hour', 'move'), of: 'moving house', F: [80, 150, 10], r: [120, 180, 10], n: [2, 8] },
];
export const CHANGES = [
    { down: true, V: 'h', v: 't', unit: 'hour', u: ' cm', words: 'cm', each: 'candle', two: 'Two candles are lit at the same time. After $t$ hours, their heights in centimetres are', what: 'height of the candle', rate: 'does the candle burn down', done: 'burn out', it: 'the candle', y: 'Height (cm)', say: (F, r) => `A candle is $${F}$ cm tall and burns down by $${r}$ cm each hour.`, F: [16, 30, 1], r: [1, 3, 1], n: [2, 8], grid: { step: 2, up: [1, 2], from: [6, 11] } },
    { down: true, V: 'W', v: 't', unit: 'minute', u: ' L', words: 'litres', each: 'tank', two: 'Two tanks start to drain at the same time. After $t$ minutes, the amounts of water left in litres are', what: 'amount of water left in the tank', rate: 'drains from the tank', done: 'empty', it: 'the tank', y: 'Water (L)', say: (F, r) => `A tank holds $${F}$ L of water and drains at $${r}$ L each minute.`, F: [200, 900, 20], r: [10, 40, 5], n: [3, 12], grid: { step: 20, up: [1, 2], from: [6, 11] } },
    { down: true, V: 'B', v: 't', unit: 'hour', u: '%', words: 'per cent', what: 'charge left in the phone', rate: 'does the phone lose', done: 'run flat', it: 'the phone', y: 'Charge (%)', say: (F, r) => `A phone is charged to $${F}\\%$ and loses $${r}\\%$ each hour.`, F: [60, 100, 1], r: [4, 12, 1], n: [2, 6], grid: { step: 10, up: [1, 2], from: [6, 10] } },
    { down: true, V: 'h', v: 't', unit: 'second', u: ' m', words: 'metres', each: 'drone', two: 'Two drones start to come down at the same time. After $t$ seconds, their heights in metres are', what: 'height of the drone', rate: 'does the drone come down', done: 'reach the ground', it: 'the drone', y: 'Height (m)', say: (F, r) => `A drone is $${F}$ m above the ground and comes down $${r}$ m each second.`, F: [40, 110, 2], r: [3, 8, 1], n: [3, 9], grid: { step: 5, up: [1, 2], from: [6, 11] } },
    { V: 'S', v: 'w', unit: 'week', money: true, words: 'dollars', what: 'amount in the savings account', rate: 'is saved', it: 'the savings account', y: 'Savings ($)', say: (F, r) => `A savings account has $\\$${F}$ in it, and $\\$${r}$ is added each week.`, F: [30, 150, 5], r: [10, 35, 5], n: [4, 15], grid: { step: 20, up: [1, 2], from: [1, 4] } },
    { V: 'h', v: 'w', unit: 'week', u: ' cm', words: 'cm', what: 'height of the sunflower', rate: 'does the sunflower grow', it: 'the sunflower', y: 'Height (cm)', say: (F, r) => `A sunflower is $${F}$ cm tall and grows $${r}$ cm each week.`, F: [8, 30, 1], r: [6, 16, 1], n: [3, 9], grid: { step: 10, up: [1, 2], from: [1, 3] } },
    { V: 'W', v: 't', unit: 'minute', u: ' L', words: 'litres', what: 'amount of water in the pool', rate: 'goes into the pool', it: 'the pool', y: 'Water (L)', say: (F, r) => `A paddling pool has $${F}$ L of water in it, and a hose adds $${r}$ L each minute.`, F: [20, 90, 5], r: [10, 18, 1], n: [4, 15], grid: { step: 10, up: [1, 2], from: [1, 4] } },
];

const from = (rng, [lo, hi, step]) => lo + step * ri(rng, 0, Math.floor((hi - lo) / step));
/**
 * A context with its own fee (or start) F, rate r and number of units n. `d` is the rate with its sign, `another()`
 * gives different numbers for the same context, and `fits` says whether a start is a usual size.
 */
export function modelOf(rng, list, tag) {
    const c = rcFresh(rng, list, tag), F = from(rng, c.F), r = from(rng, c.r), n = ri(rng, ...c.n), d = c.down ? -r : r;
    return {
        ...c, V: c.V || 'C', F, r, n, d, at: (x) => F + d * x, fits: (f) => f >= c.F[0] && f <= c.F[1],
        another: () => ({ F: from(rng, c.F), r: from(rng, c.r), n: ri(rng, ...c.n) }),
    };
}
/** The same, with a graph whose every whole unit across is on a gridline up: at most 11 gridlines high. */
export function graphOf(rng, list, tag, { long = [4, 8] } = {}) {
    const c = rcFresh(rng, list.filter(x => x.grid), tag), { step, up, from: start } = c.grid, k = ri(rng, ...up), j = ri(rng, ...start), xMax = ri(rng, ...long), end = c.down ? j - k * xMax : j + k * xMax;
    if (end < (c.down ? 1 : 0) || end > 11) return null;
    const F = j * step, r = k * step, d = c.down ? -r : r;
    return { ...c, V: c.V || 'C', F, r, d, step, xMax, top: Math.max(F, F + d * xMax), at: (x) => F + d * x };
}
/** C = 5t + 20, or h = 24 - 2t when the amount goes down. */
export const equationOf = ({ V, v, F, r, down }) => {
    const rt = `${r === 1 ? '' : r}${v}`, tex = down ? `${V} = ${F} - ${rt}` : `${V} = ${rt}${F ? ` + ${F}` : ''}`;
    return { answer: tex.replace(/ /g, ''), answerDisplay: `$${tex}$`, tex };
};
/** An amount with its unit: $\$45$, $12$ cm, $80\%$. */
export const amount = (m, v) => (m.V === 'C' || m.money ? `$\\$${groupThin(v)}$` : m.u === '%' ? `$${v}\\%$` : `$${groupThin(v)}$${m.u}`);
/** The letters of the equation, in words. */
export const letters = (m) => (m.V === 'C' ? `the cost $C$, in dollars, of ${m.job(m.v)}` : `the ${m.what}, $${m.V}$ ${m.words}, after $${m.v}$ ${m.unit}s`);
export const graphDrawing = (m, more = {}) => ({
    type: 'distance-time', essential: true, xMax: m.xMax, xStep: 1, yMax: m.top + m.step, yStep: m.step, pts: [[0, m.F], [m.xMax, m.at(m.xMax)]],
    xTitle: m.unit === 'km' ? 'Distance (km)' : `Time (${{ hour: 'h', minute: 'min', second: 's' }[m.unit] || `${m.unit}s`})`, yTitle: m.V === 'C' ? 'Cost ($)' : m.y, ...more,
});
