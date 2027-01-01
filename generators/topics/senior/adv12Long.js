// generators/topics/senior/adv12Long.js — Year 12 Advanced, long questions: several parts on one situation,
// worth 4 or 5 marks, with a marking guide (generators/shared/long.js). year12.js adds them to their sub-topics.

import { rc, rcFresh, ri, round } from '../../genUtils.js';
import { cash, n, onEdge, step } from '../../shared/senior.js';
import { coef, piTex, pow } from '../../shared/calcTex.js';
import { ratio } from '../../shared/lineTex.js';
import { long } from '../../shared/long.js';

const M = (t) => `$${t}$`;

// ── Waves ───────────────────────────────────────────────────────────────────────
// [what varies, its unit, hours or seconds in a cycle, middle values, amplitudes, who needs at least a level, the time unit]
const CYCLES = [
    ['The depth of water in a harbour', 'm', 12, [5, 9], [2, 4], 'A ship needs a depth of at least', 'hours after high tide'], ['The height of a seat on a Ferris wheel', 'm', 24, [12, 20], [8, 10], 'The city can be seen from a height of at least', 'minutes after the seat is at the top'],
    ['The temperature in a greenhouse', '°C', 24, [20, 26], [4, 8], 'A plant grows when the temperature is at least', 'hours after the warmest time'], ['The brightness of a flashing sign', 'units', 8, [30, 50], [10, 20], 'The sign can be read when its brightness is at least', 'seconds after it is brightest'],
    ['The height of a float in a wave tank', 'cm', 16, [30, 50], [10, 20], 'A sensor turns on when the height is at least', 'seconds after the float is at its highest'], ['The power from a tidal generator', 'kW', 12, [60, 90], [20, 40], 'The power is useful when it is at least', 'hours after it is greatest'],
];
export function tideWindow(rng) {
    const [what, u, T, mid, amp, need, when] = rcFresh(rng, CYCLES, 'adv long wave'), c = ri(rng, ...mid), a = 2 * ri(rng, Math.ceil(amp[0] / 2), Math.floor(amp[1] / 2)), [k, s] = rc(rng, [[1, 6], [0, 4], [-1, 3]]), level = c + k * a / 2, t = T / s;
    if (!Number.isInteger(3 * t)) return null;
    const unit = when.split(' ')[0], tt = ratio(T, s), both = ratio(2 * T, s), w = coef([2, T], '\\pi t').replace(/^\\frac\{(\d*)\}\{(\d+)\}\\pi t$/, (_, p, q) => `\\frac{${p === '1' ? '' : p}\\pi t}{${q}}`), value = k ? `${k < 0 ? '-' : ''}\\frac{1}{2}` : '0', angle = { 1: '\\frac{\\pi}{3}', 0: '\\frac{\\pi}{2}', '-1': '\\frac{2\\pi}{3}' }[k];
    return long(`${what} is $y = ${c} + ${a}\\cos\\left(${w}\\right)$ ${u}, where $t$ is the number of ${when}.`, [
        ['Find the greatest and least values of $y$.', `${M(c + a)} ${u} and ${M(c - a)} ${u}`, [`$\\cos$ goes from $-1$ to $1$, so $y$ goes from $${c} - ${a} = ${c - a}$ to $${c} + ${a} = ${c + a}$`], ['Finds both values']],
        [`${need} ${M(level)} ${u}. Find the first time that $y$ falls to this value.`, `$t = ${tt}$`, [`$\\cos\\left(${w}\\right) = ${value}$`, `$${w} = ${angle}$, so $t = ${tt}$`], ['Finds the value of the cosine', 'Solves for $t$']],
        [`For how long in each cycle is $y$ at least ${M(level)} ${u}?`, `${M(both)} ${unit}`, [`The curve is the same on each side of $t = 0$, so the time is $2 \\times ${tt} = ${both}$ ${unit}`], ['Uses the symmetry of the curve']],
    ]);
}
const RISING = [['The depth of water in a harbour', 'metres', 'hours'], ['The height of a wave', 'centimetres', 'seconds'], ['The height of a piston', 'millimetres', 'seconds'], ['The level of a tidal lake', 'centimetres', 'hours'], ['The height of a swing', 'centimetres', 'seconds'], ['The height of a buoy', 'centimetres', 'minutes']];
export function risingFastest(rng) {
    const [what, u, per] = rcFresh(rng, RISING, 'adv long rising'), T = rc(rng, [8, 12, 24]), a = 2 * ri(rng, 1, 6), c = a + ri(rng, 2, 9), up = rng() < 0.5, t0 = T / 12 * rc(rng, up ? [1, 5] : [7, 11]), q = T / 2;
    if (!Number.isInteger(t0)) return null;
    const w = `\\frac{\\pi t}{${q}}`, half = piTex(a, 2 * q), big = piTex(a, q), one = per.slice(0, -1);
    return long(`${what}, in ${u}, is $h = ${c} - ${a}\\cos\\left(${w}\\right)$ after $t$ ${per}.`, [
        ['Find $\\frac{dh}{dt}$.', `$${big}\\sin\\left(${w}\\right)$`, [`$\\frac{dh}{dt} = ${big}\\sin\\left(${w}\\right)$`], ['Differentiates the cosine with the chain rule']],
        [`Find the exact rate of change when $t = ${t0}$, and say what its sign means.`, `$${up ? '' : '-'}${half}$ ${u} per ${one}; ${up ? 'rising' : 'falling'}`, [`$\\sin${piTex(t0, q)} = ${up ? '' : '-'}\\frac{1}{2}$, so the rate is $${up ? '' : '-'}${half}$ ${u} per ${one}`, `The rate is ${up ? 'positive' : 'negative'}, so the height is ${up ? 'rising' : 'falling'} at that time`], ['Finds the exact value', 'Explains the sign']],
        [`Find the greatest rate of increase, and when it first occurs.`, `$${big}$ ${u} per ${one}, at $t = ${T / 4}$`, [`The sine is at most $1$, so the greatest rate is $${big}$`, `$${w} = \\frac{\\pi}{2}$, so $t = ${ratio(T, 4)}$`], ['Finds the greatest rate', 'Finds the time']],
    ]);
}

// ── Series and finance ──────────────────────────────────────────────────────────
const ROWS = [['A theatre', 'seats', 'row'], ['A stack of logs', 'logs', 'layer'], ['A stadium', 'seats', 'row'], ['A garden', 'plants', 'row'], ['A tiled wall', 'tiles', 'row'], ['A display of cans', 'cans', 'layer']];
export function rowsToFill(rng) {
    const [what, things, row] = rcFresh(rng, ROWS, 'adv long rows'), a = ri(rng, 10, 30), d = ri(rng, 2, 5), p = ri(rng, 3, 7), q = p + ri(rng, 4, 9), N = ri(rng, 15, 25), t = (k) => a + (k - 1) * d, sum = N * (2 * a + (N - 1) * d) / 2, want = 50 * ri(rng, 14, 50), b = 2 * a - d, x = (-b + Math.sqrt(b * b + 8 * d * want)) / (2 * d), least = Math.ceil(x);
    if (x - Math.floor(x) < 0.05 || onEdge(x, 2) || least === N || x > 45) return null;
    return long(`${what} has ${t(p)} ${things} in ${row} ${p} and ${t(q)} ${things} in ${row} ${q}. The number of ${things} in each ${row} is an arithmetic sequence.`.replace(/ (\d+) ([a-z])/g, ' $$$1$$ $2').replace(new RegExp(`${row} (\\d+)`, 'g'), `${row} $$$1$$`), [
        ['Find the first term and the common difference.', `$a = ${a}$ and $d = ${d}$`, [`$${q - p}d = ${t(q)} - ${t(p)}$, so $d = ${d}$`, `$a = ${t(p)} - ${p - 1} \\times ${d} = ${a}$`], ['Finds $d$', 'Finds $a$']],
        [`How many ${things} are in the first ${M(N)} ${row}s?`, n(sum), [`$\\frac{${N}}{2}(2 \\times ${a} + ${N - 1} \\times ${d}) = ${sum}$`], ['Uses the sum formula']],
        [`How many ${row}s are needed for at least ${n(want)} ${things}?`, M(least), [`$\\frac{n}{2}(${2 * a} + ${d}(n - 1)) \\ge ${want}$, so $${coef(d, 'n^2')} + ${coef(b, 'n')} - ${2 * want} \\ge 0$`, `The positive root is about ${M(x.toFixed(2))}, so ${M(least)} ${row}s are needed`], ['Forms the inequality', 'Solves it and rounds up']],
    ]);
}
export function bounceOn(rng) {
    const h = rc(rng, [2, 3, 4, 5, 6, 8, 10]), r = rc(rng, [0.5, 0.6, 0.7, 0.75, 0.8]), low = rc(rng, [0.1, 0.2, 0.5]), total = h + 2 * h * r / (1 - r), x = Math.log(low / h) / Math.log(r), least = Math.ceil(x), T = round(total, 6), what = rcFresh(rng, ['A ball', 'A rubber toy', 'A basketball', 'A tennis ball', 'A golf ball', 'A bouncy ball'], 'adv long bounce');
    if (Math.abs(total * 100 - Math.round(total * 100)) > 1e-6 || least - x < 0.05 || x - Math.floor(x) < 0.05 || onEdge(x, 2)) return null;
    return long(`${what} is dropped from ${M(h)} m. After each bounce it rises to ${M(r)} of the height it fell from.`, [
        [`Write the height $H_n$ that it reaches after the $n$th bounce.`, `$H_n = ${h} \\times ${r}^n$`, [`The heights are a geometric sequence with ratio ${M(r)}, so $H_n = ${h} \\times ${r}^n$`], ['Writes the formula']],
        ['Find the total distance that it travels before it comes to rest.', `${M(T)} m`, [`It falls ${M(h)} m, then goes up and down ${M(round(h * r, 4))} m, and so on: $${h} + 2 \\times \\frac{${h} \\times ${r}}{1 - ${r}}$`, `$${h} + 2 \\times ${round(h * r / (1 - r), 6)} = ${T}$`], ['Uses a limiting sum for the bounces', 'Counts each bounce up and down, and adds the first drop']],
        [`After which bounce does it first rise to less than ${M(low)} m?`, `Bounce ${M(least)}`, [`$${h} \\times ${r}^n < ${low}$, so $n > \\frac{\\ln(${low} \\div ${h})}{\\ln ${r}}$`, `This is about ${M(x.toFixed(2))}, so it is bounce ${M(least)}`], ['Takes logarithms of an inequality', 'Solves it and rounds up']],
    ]);
}
const DEBTS = ['a car', 'a boat', 'a renovation', 'a caravan', 'solar panels', 'a horse float'];
export function twoRepayments(rng) {
    const P = step(rng, 15000, 60000, 1000), pc = rc(rng, [0.4, 0.5, 0.6, 0.75]), r = pc / 100, R = 1 + r, A = 50 * Math.ceil(P / rc(rng, [45, 55, 65]) / 50), B = A + rc(rng, [100, 150, 200]), first = round(P * r, 4), m = (x) => Math.log(x / (x - first)) / Math.log(R), a = m(A), b = m(B), up = [a, b].map(Math.ceil);
    if (first >= A * 0.7 || !Number.isInteger(2 * first) || [a, b].some(x => Math.ceil(x) - x < 0.03 || x - Math.floor(x) < 0.03 || onEdge(x, 2))) return null;
    return long(`A loan of ${cash(P)} for ${rcFresh(rng, DEBTS, 'adv long debt')} charges ${M(pc)}% a month. ${cash(A)} is repaid at the end of each month, so that the amount owing after $n$ months is $A_n = ${P} \\times ${R}^n - ${A} \\times \\frac{${R}^n - 1}{${r}}$.`, [
        [`Show that the loan is repaid when $${R}^n = \\frac{${A}}{${round(A - first, 4)}}$.`, null, [`$A_n = 0$ gives $${P} \\times ${r} \\times ${R}^n = ${A}(${R}^n - 1)$`, `$${R}^n(${A} - ${first}) = ${A}$, which gives the result`], ['Sets $A_n = 0$ and clears the fraction', 'Collects the terms in the power']],
        ['How many repayments are needed, with the last one smaller?', M(up[0]), [`$n = \\ln\\frac{${A}}{${round(A - first, 4)}} \\div \\ln ${R}$, which is about ${M(a.toFixed(2))}, so there are ${M(up[0])}`], ['Solves with logarithms and rounds up']],
        [`How many months earlier is the loan repaid with ${cash(B)} a month?`, M(up[0] - up[1]), [`$n = \\ln\\frac{${B}}{${round(B - first, 4)}} \\div \\ln ${R}$, which is about ${M(b.toFixed(2))}, so there are ${M(up[1])}`, `$${up[0]} - ${up[1]} = ${up[0] - up[1]}$ months earlier`], ['Solves for the larger repayment', 'Finds the difference']],
    ]);
}

// ── Calculus ────────────────────────────────────────────────────────────────────
const DOSES = [['The concentration of a medicine in the blood', 'mg/L', 'hours'], ['The number of people with a rash at a camp', 'people', 'days'], ['The concentration of chlorine in a pool', 'mg/L', 'hours'], ['The rate at which visitors enter a show', 'people per minute', 'minutes'], ['The sales of a new game', 'thousand copies', 'weeks'], ['The signal in a circuit', 'volts', 'seconds']];
export function peakAndFade(rng) {
    const [what, u, per] = rcFresh(rng, DOSES, 'adv long dose'), a = ri(rng, 2, 12), k = ri(rng, 2, 6), e = `e^{-\\frac{t}{${k}}}`, top = a * k;
    return long(`${what} is $C = ${a}t${e}$ ${u}, where $t \\ge 0$ is the time in ${per}.`, [
        [`Show that $\\frac{dC}{dt} = ${ratio(a, k)}${e}(${k} - t)$.`.replace(`= 1${e}`, `= ${e}`), null, [`By the product rule, $\\frac{dC}{dt} = ${a}${e} - ${ratio(a, k)}t${e}$`.replace('- 1t', '- t'), `Take out the common factor $${ratio(a, k)}${e}$`.replace(`$1e`, '$e')], ['Uses the product rule', 'Factorises']],
        ['Find the greatest value of $C$, and show that it is a maximum.', `$\\frac{${top}}{e}$ ${u}`, [`$${e}$ is never $0$, so the derivative is $0$ only when $t = ${k}$`, `It is positive before $t = ${k}$ and negative after, so $C = \\frac{${a} \\times ${k}}{e} = \\frac{${top}}{e}$ is the greatest value`], ['Finds the stationary point', 'Tests the derivative on each side and finds the value']],
        ['What happens to $C$ as $t$ becomes very large?', 'It approaches $0$', [`$${e}$ approaches $0$ faster than $t$ grows, so $C$ approaches $0$`], ['Says that $C$ approaches zero, with a reason']],
    ]);
}
const CANS = ['A closed can', 'A closed drum', 'A tin with a lid', 'A closed water tank', 'A tube with two ends', 'A paint tin'];
export function cheapestCan(rng) {
    const r = ri(rng, 2, 9), c1 = ri(rng, 1, 5), c2 = ri(rng, 1, 5), k = 2 * c1 * r ** 3 / c2;
    if (!Number.isInteger(k) || k / r ** 2 > 40 || k < 20 || c1 === c2) return null;
    return long(`${rcFresh(rng, CANS, 'adv long can')} in the shape of a cylinder holds $${k}\\pi$ cm³. The material for the top and base costs ${M(c1)} ${c1 === 1 ? 'cent' : 'cents'} per cm², and for the side ${M(c2)} ${c2 === 1 ? 'cent' : 'cents'} per cm².`, [
        [`Show that the cost in cents is $C = ${2 * c1}\\pi r^2 + \\frac{${2 * c2 * k}\\pi}{r}$, where $r$ cm is the radius.`, null, [`$\\pi r^2 h = ${k}\\pi$, so $h = \\frac{${k}}{r^2}$`, `The two ends cost $${coef(c1, '')} \\times 2\\pi r^2$ and the side costs $${c2} \\times 2\\pi r \\times \\frac{${k}}{r^2}$, which add to $C$`.replace('$ \\times', `$${c1} \\times`)], ['Writes the height in terms of the radius', 'Adds the costs of the ends and the side']],
        ['Find the radius that makes the cost least, and show that it is a minimum.', `${M(r)} cm`, [`$\\frac{dC}{dr} = ${4 * c1}\\pi r - \\frac{${2 * c2 * k}\\pi}{r^2}$`, `This is $0$ when $r^3 = \\frac{${2 * c2 * k}}{${4 * c1}} = ${r ** 3}$, so $r = ${r}$`, `$\\frac{d^2C}{dr^2} = ${4 * c1}\\pi + \\frac{${4 * c2 * k}\\pi}{r^3}$ is positive for $r > 0$, so this is a minimum`], ['Differentiates', 'Solves for the radius', 'Shows that it is a minimum']],
    ]);
}
export function halvedRegion(rng) {
    const a = ri(rng, 4, 9), m = ri(rng, 1, 3), s = a - m, line = m === 1 ? 'x' : `${m}x`;
    if (s < 2) return null;
    return long(`The curve $y = ${a}x - x^2$ and the line $y = ${line}$ enclose a region.`, [
        ['Find where the curve and the line meet.', `$(0, 0)$ and $(${s}, ${m * s})$`, [`$${a}x - x^2 = ${line}$ gives $x(${s} - x) = 0$, so $x = 0$ or $x = ${s}$, where $y = ${m} \\times ${s} = ${m * s}$`], ['Finds both points']],
        ['Find the area of the region.', `$${ratio(s ** 3, 6)}$ square units`, [`$\\int_0^{${s}} (${s}x - x^2)\\,dx$`, `$\\left[${s % 2 ? `\\frac{${s}x^2}{2}` : coef(s / 2, 'x^2')} - \\frac{x^3}{3}\\right]_0^{${s}} = ${ratio(s ** 3, 6)}$`], ['Writes the integral of the difference', 'Evaluates it']],
        [`Show that the line $x = ${ratio(s, 2)}$ cuts the region into two equal areas.`, null, [`The area to the left is $\\int_0^{${ratio(s, 2)}} (${s}x - x^2)\\,dx$, which is $${ratio(s ** 3, 8)} - ${ratio(s ** 3, 24)} = ${ratio(s ** 3, 12)}$`, `This is half of $${ratio(s ** 3, 6)}$, so the two parts are equal`], ['Finds the area on one side', 'Compares it with half of the whole area']],
    ]);
}

// ── Continuous random variables ─────────────────────────────────────────────────
const WAITS = ['The time in minutes that a customer waits', 'The length in metres of an offcut', 'The time in hours before a part is replaced', 'The distance in kilometres of a delivery', 'The mass in kilograms of a parcel', 'The time in hours that a task takes'];
export function shapeOfDensity(rng) {
    const b = ri(rng, 2, 9), p = rc(rng, [0, 1, 2]), what = rcFresh(rng, WAITS, 'adv long pdf');   // p = 0: falls from k·b to 0; p = 1, 2: kx^p
    const top = p ? pow(p) : `(${b} - x)`, k = p ? [p + 1, b ** (p + 1)] : [2, b * b], K = ratio(...k), area = p ? `\\frac{${b ** (p + 1)}k}{${p + 1}}` : `\\frac{${b * b}k}{2}`, med = p === 1 ? `\\frac{${b}}{\\sqrt{2}}` : p === 2 ? `\\frac{${b}}{\\sqrt[3]{2}}` : `${b} - \\frac{${b}}{\\sqrt{2}}`, v = p === 1 ? b / Math.SQRT2 : p === 2 ? b / Math.cbrt(2) : b - b / Math.SQRT2;
    if (onEdge(v, 2)) return null;
    return long(`${what} is a random variable $X$ with probability density function $f(x) = k${top}$ for $0 \\le x \\le ${b}$, and $0$ elsewhere.`, [
        ['Find $k$.', `$k = ${K}$`, [`The area under the graph is $1$: $\\int_0^{${b}} k${top}\\,dx = ${area}$`, `$${area} = 1$, so $k = ${K}$`], ['Integrates and sets the area equal to $1$', 'Solves for $k$']],
        ['Find the exact value of the median.', `$${med}$`, [p ? `$\\int_0^m ${K}${pow(p)}\\,dx = \\frac{m^{${p + 1}}}{${b ** (p + 1)}}$, and this must be $\\frac{1}{2}$`.replace('$1x', '$x') : `The area to the right of the median $m$ is $\\frac{(${b} - m)^2}{${b * b}}$, and this must be $\\frac{1}{2}$`, `So $m = ${med}$`], ['Sets an area equal to one half', 'Solves for the median']],
        ['Find the mode, and use it with the median to describe the skew.', `Mode $${p ? b : 0}$; ${p ? 'negative' : 'positive'} skew`, [`$f(x)$ is greatest at $x = ${p ? b : 0}$, and the median is about ${M(v.toFixed(2))}, so most values are ${p ? 'high and the tail is to the left: negative' : 'low and the tail is to the right: positive'} skew`], ['Finds the mode and links its position to the skew']],
    ]);
}
