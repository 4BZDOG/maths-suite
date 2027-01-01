// generators/topics/senior/adv12Random.js — Year 12 Advanced, Random variables (MAV-12-07).
//   Easy   — read or complete a distribution, one value of a cumulative function
//   Medium — a mean or a variance, a probability by integrating, one normal probability from a table
//   Hard   — unknowns in a distribution, a median or variance by integrating, μ or σ from a percentage

import { rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cashAnswer, eq, merged, n, onEdge, only, say, table } from '../../shared/senior.js';
import { ratio } from '../../shared/lineTex.js';
import { coef, fr, lin, num, pow, tex } from '../../shared/calcTex.js';
import { normalBelow } from '../../../core/distributions.js';
import { NORMAL_2 } from './std12Normal.js';

// ── Discrete distributions ──────────────────────────────────────────────────────
const X = [['the number of goals a team scores in a match', 'goals'], ['the number of phone calls in an hour', 'calls'], ['the number of pets in a household', 'pets'], ['the number of faulty lights in a box', 'faulty lights'], ['the number of cars sold in a day', 'cars'], ['the number of visitors in a minute', 'visitors']];
const what = (rng, key) => rcFresh(rng, X, `adv12 rv ${key}`)[0];
/** k probabilities in twentieths that add to 1, for x = lo, lo + 1, …: { x, p, mean, square, variance } rounded to clear the floating point. */
function dist(rng, k, lo = ri(rng, 0, 1)) {
    const w = Array.from({ length: k }, () => 1); let left = 10 - k;
    while (left-- > 0) w[ri(rng, 0, k - 1)]++;
    const x = w.map((_, i) => lo + i), p = w.map(v => round(v / 10, 2));
    const mean = round(x.reduce((s, v, i) => s + v * p[i], 0), 4), square = round(x.reduce((s, v, i) => s + v * v * p[i], 0), 4);
    return { x, p, mean, square, variance: round(square - mean * mean, 4) };
}
const show = (D, gap = []) => table(['x', ...D.x.map(String)], [['P(X = x)', ...D.p.map((v, i) => (gap.includes(i) ? '?' : String(v)))]]);
const sumOf = (D, f) => D.x.map((v, i) => f(v, D.p[i])).join(' + ');
export const DISCRETE = {
    Easy: [
        function missingP(rng) {
            const D = dist(rng, ri(rng, 4, 5)), i = ri(rng, 0, D.x.length - 1), rest = D.p.filter((_, j) => j !== i);
            return { clue: `The table shows the distribution of $X$, ${what(rng, 'miss')}. Find the missing probability.`, ...amount(D.p[i]), worked: `The probabilities add to $1$: $1 - (${rest.join(' + ')}) = ${D.p[i]}$`, diagram: show(D, [i]) };
        },
        function atLeast(rng) {
            const D = dist(rng, 5), i = ri(rng, 1, 3), [words, list] = rc(rng, [[`X \\ge ${D.x[i]}`, D.p.slice(i)], [`X > ${D.x[i]}`, D.p.slice(i + 1)], [`X \\le ${D.x[i]}`, D.p.slice(0, i + 1)], [`X < ${D.x[i + 1]}`, D.p.slice(0, i + 1)]]), v = round(list.reduce((a, b) => a + b, 0), 2);
            return { clue: `$X$ is ${what(rng, 'atl')}. Use its distribution to find $P(${words})$.`, ...amount(v), worked: list.length > 1 ? `Add the probabilities: $${list.join(' + ')} = ${v}$` : `Only one value fits, and its probability is $${v}$`, diagram: show(D) };
        },
        function isValid(rng) {
            const D = dist(rng, 4), ok = rng() < 0.5, p = ok ? D.p : D.p.map((v, i) => (i === 1 ? round(v + 0.1, 2) : v)), t = round(p.reduce((a, b) => a + b, 0), 2);
            return { clue: `Could this table be a probability distribution for ${what(rng, 'valid')}?`, ...say(ok ? 'Yes' : 'No'), worked: `The probabilities must be from $0$ to $1$ and add to $1$. $${p.join(' + ')} = ${t}$`, diagram: show({ x: D.x, p }) };
        },
        function uniformP(rng) {
            const k = rc(rng, [4, 5, 8, 10, 20]), [name] = rcFresh(rng, [['a fair spinner'], ['a raffle with one ticket for each number'], ['a fair die'], ['a random number key']], 'adv12 uniform'), m = ri(rng, 2, k - 1), v = round((k - m) / k, 3);
            return { clue: `$X$ is the result of ${name} numbered $1$ to $${k}$. Every result is equally likely. Find $P(X > ${m})$.`, ...amount(v), worked: `Each value has a probability of $\\frac{1}{${k}}$, and $${k} - ${m} = ${k - m}$ values are greater than $${m}$: $\\frac{${k - m}}{${k}} = ${v}$` };
        },
        function discreteOrNot(rng) {
            const [t, d, why] = rcFresh(rng, [['the time taken to run a race', false, 'It is measured, so it can take any value in an interval'], ['the number of emails received in a day', true, 'It is counted, so its values are separate'], ['the height of a plant', false, 'It is measured, so it can take any value in an interval'], ['the sum of two dice', true, 'Its values are separate whole numbers'], ['the mass of a bag of rice', false, 'It is measured, so it can take any value in an interval'], ['the number of heads in ten coin tosses', true, 'It is counted, so its values are separate']], 'adv12 disc or not');
            return { clue: `$X$ is ${t}. Is $X$ a discrete or a continuous random variable?`, ...say(d ? 'Discrete' : 'Continuous'), worked: why };
        },
    ],
    Medium: [
        function expected(rng) {
            const D = dist(rng, 4);
            return { clue: `$X$ is ${what(rng, 'mean')}. Find the expected value, $E(X)$.`, ...amount(D.mean), worked: `$E(X) = \\sum xP(X = x)$: $${sumOf(D, (x, p) => `${x} \\times ${p}`)} = ${D.mean}$`, diagram: show(D) };
        },
        function varianceFrom(rng) {
            const D = dist(rng, 4);
            return { clue: `The distribution of $X$ has $E(X) = ${D.mean}$. Find $E(X^2)$ and the variance of $X$.`, ...say(`$E(X^2) = ${D.square}$, $\\operatorname{Var}(X) = ${D.variance}$`), worked: `$E(X^2)$: $${sumOf(D, (x, p) => `${x}^2 \\times ${p}`)} = ${D.square}$. $\\operatorname{Var}(X) = E(X^2) - [E(X)]^2$: $${D.square} - ${D.mean}^2 = ${D.variance}$`, diagram: show(D) };
        },
        function findK(rng) {
            const w = shuffled(rng, rc(rng, [[1, 2, 3, 4], [1, 2, 2, 5], [1, 1, 3, 5], [2, 3, 3, 2], [1, 4, 3, 2], [3, 4, 6, 7], [2, 5, 6, 7]])), t = w.reduce((a, b) => a + b, 0), k = round(1 / t, 2);
            return { clue: `The table shows the distribution of $X$, ${what(rng, 'k')}. Find the value of $k$.`, ...amount(k), worked: `The probabilities add to $1$: $${w.map(v => coef(v, 'k')).join(' + ')} = ${t}k$. So $${t}k = 1$ and $k = ${k}$`, diagram: table(['x', '0', '1', '2', '3'], [['P(X = x)', ...w.map(v => (v === 1 ? 'k' : `${v}k`))]]) };
        },
        function fairGame(rng) {
            const k = rc(rng, [4, 5, 8, 10]), win = k * ri(rng, 1, 5), cost = win / k + rc(rng, [0, 1, 2]), g = win / k - cost, [game] = rcFresh(rng, [['A game at a fete'], ['A stall game'], ['A lucky dip'], ['A spinner game']], 'adv12 game');
            return { clue: `${game} costs $\\$${cost}$ to play. There is a $1$ in $${k}$ chance of winning $\\$${win}$, and otherwise you get nothing. Find the expected gain in dollars for one play. Is the game fair?`, ...say(`$${g}$ dollars; ${g === 0 ? 'fair' : 'not fair'}`), worked: `Expected winnings: $\\frac{1}{${k}} \\times ${win} = ${win / k}$. Take away the cost: $${win / k} - ${cost} = ${g}$. A fair game has an expected gain of $0$` };
        },
        function ruleDistribution(rng) {
            const c = ri(rng, 0, 4), xs = [1, 2, 3, 4], T = xs.reduce((a, x) => a + x + c, 0), i = ri(rng, 1, 4), v = fr(i + c, T);
            return { clue: `$P(X = x) = ${ratio(1, T)}(${lin(1, c)})$ for $x = 1, 2, 3, 4$. Show that this is a probability distribution, and find $P(X = ${i})$.`.replace('(x)$', 'x$'), ...tex(num(v)), worked: `The values are $${xs.map(x => `\\frac{${x + c}}{${T}}`).join('$, $')}$, which add to $\\frac{${T}}{${T}} = 1$. $P(X = ${i}) = ${v[1] === T ? '' : `\\frac{${i + c}}{${T}} = `}${num(v)}$` };
        },
        function standardDev(rng) {
            const D = dist(rng, 4), s = Math.sqrt(D.variance), r = round(s, 2);
            return onEdge(s, 2) ? null : { clue: `For ${what(rng, 'sd')}, $E(X) = ${D.mean}$ and $E(X^2) = ${D.square}$. Find the standard deviation, to 2 decimal places.`, ...amount(r), worked: `$\\operatorname{Var}(X)$ is $${D.square} - ${D.mean}^2 = ${D.variance}$. $\\sigma = \\sqrt{${D.variance}} ${eq(s, r)} ${r}$` };
        },
    ],
    Hard: [
        function twoUnknowns(rng) {
            const D = dist(rng, 4, 1), a = D.p[1], b = D.p[3], s = round(a + b, 2), rest = round(1 * D.p[0] + 3 * D.p[2], 2), m = round(D.mean - rest, 2);
            return { clue: `$E(X) = ${D.mean}$ for the distribution in the table. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `The probabilities add to $1$: $a + b = ${s}$\n$E(X)$: $${D.p[0]} + 2a + 3 \\times ${D.p[2]} + 4b = ${D.mean}$, so $2a + 4b = ${m}$\nTake away $2a + 2b = ${round(2 * s, 2)}$: $2b = ${round(m - 2 * s, 2)}$, so $b = ${b}$ and $a = ${a}$`, diagram: table(['x', '1', '2', '3', '4'], [['P(X = x)', String(D.p[0]), 'a', String(D.p[2]), 'b']]) };
        },
        function wholeVariance(rng) {
            const D = dist(rng, 4), s = Math.sqrt(D.variance), r = round(s, 2);
            return onEdge(s, 2) ? null : { clue: `$X$ is ${what(rng, 'var')}. Find the mean and the standard deviation of $X$, to 2 decimal places.`, ...say(`Mean $${round(D.mean, 2)}$, standard deviation $${r}$`), worked: `$E(X)$: $${sumOf(D, (x, p) => `${x} \\times ${p}`)} = ${D.mean}$\n$E(X^2)$: $${sumOf(D, (x, p) => `${x}^2 \\times ${p}`)} = ${D.square}$\n$\\sigma = \\sqrt{${D.square} - ${D.mean}^2} ${eq(s, r)} ${r}$`, diagram: show(D) };
        },
        function changedVariable(rng) {
            const D = dist(rng, 4), a = ri(rng, 2, 5), b = ri(rng, 1, 9);
            return { clue: `$X$ is ${what(rng, 'lin')}, with $E(X) = ${D.mean}$ and $\\operatorname{Var}(X) = ${D.variance}$. A score is worked out as $Y = ${a}X + ${b}$. Find $E(Y)$ and $\\operatorname{Var}(Y)$.`, ...say(`$E(Y) = ${round(a * D.mean + b, 4)}$, $\\operatorname{Var}(Y) = ${round(a * a * D.variance, 4)}$`), worked: `Each value is multiplied by $${a}$ and then raised by $${b}$, and so is the mean\n$${a} \\times ${D.mean} + ${b} = ${round(a * D.mean + b, 4)}$\nAdding does not change the spread: $${a}^2 \\times ${D.variance} = ${round(a * a * D.variance, 4)}$` };
        },
        function withoutReplacement(rng) {
            const r = ri(rng, 2, 6), b = ri(rng, 2, 6), T = r + b, d = T * (T - 1), p0 = fr(b * (b - 1), d), p2 = fr(r * (r - 1), d), p1 = fr(2 * r * b, d), E = fr(2 * r, T), [c1, c2] = rcFresh(rng, [['red', 'blue'], ['green', 'white'], ['black', 'yellow'], ['gold', 'silver']], 'adv12 draw');
            return { clue: `A bag holds ${n(r)} ${c1} and ${n(b)} ${c2} balls. Two are taken out without replacement, and $X$ is the number of ${c1} ones. Find $P(X = 0)$, $P(X = 1)$, $P(X = 2)$ and $E(X)$.`, ...say(`$${num(p0)}$, $${num(p1)}$ and $${num(p2)}$; $E(X) = ${num(E)}$`), worked: `$P(0)$: $\\frac{${b}}{${T}} \\times \\frac{${b - 1}}{${T - 1}} = ${num(p0)}$. $P(2)$: $\\frac{${r}}{${T}} \\times \\frac{${r - 1}}{${T - 1}} = ${num(p2)}$\n$P(1)$: $1 - ${num(p0)} - ${num(p2)} = ${num(p1)}$\n$E(X)$: $1 \\times ${num(p1)} + 2 \\times ${num(p2)} = ${num(E)}$` };
        },
        function setPrice(rng) {
            const a = ri(rng, 2, 6) * 10, b = ri(rng, 1, 2) * 5, pa = rc(rng, [0.05, 0.1]), pb = rc(rng, [0.2, 0.25, 0.3]), E = round(a * pa + b * pb, 2), g = rc(rng, [0.5, 1, 1.5, 2]), [who] = rcFresh(rng, [['A school fete'], ['A club'], ['A charity'], ['A surf club']], 'adv12 price');
            return { clue: `${who} runs a game that pays $\\$${a}$ with probability $${pa}$, $\\$${b}$ with probability $${pb}$, and nothing otherwise. What should one play cost to make an average of $\\$${g}$ a game?`, ...cashAnswer(round(E + g, 2)), worked: `The prize money has the distribution $${a}$, $${b}$ or $0$\nExpected prize: $${a} \\times ${pa} + ${b} \\times ${pb} = ${E}$\nAdd the profit: $${E} + ${g} = ${round(E + g, 2)}$` };
        },
    ],
};

// ── Continuous random variables ─────────────────────────────────────────────────
const density = (of, on, more = {}) => ({ type: 'density', essential: true, of, on, ...more });
/** f(x) = (p + 1) x^p / b^(p + 1) on [0, b]: a whole family whose integrals are powers. */
const powerPdf = (rng) => { const p = ri(rng, 1, 3), b = ri(rng, 1, p === 3 ? 3 : 4), D = b ** (p + 1), k = fr(p + 1, D); return { p, b, D, k, f: coef(k, pow(p)), F: coef(fr(1, D), pow(p + 1)), c: [...Array(p).fill(0), (p + 1) / D] }; };
const WAIT = [['The waiting time for a bus', 'minutes'], ['The time for a lift to arrive', 'seconds'], ['The position of a break along a rope', 'metres'], ['The time of a delivery after noon', 'minutes'], ['The amount of milk left in a jug', 'mL']];
export const CONTINUOUS = {
    Easy: [
        function uniformProb(rng) {
            const [w, u] = rcFresh(rng, WAIT, 'adv12 wait'), a = rc(rng, [0, 0, 10, 20]), L = rc(rng, [10, 20, 40, 50]), c = a + ri(rng, 1, L / 2), d = c + ri(rng, 2, L / 2 - 1), v = round((d - c) / L, 4);
            return d > a + L ? null : { clue: `${w}, $X$ ${u}, is uniformly distributed from $${a}$ to $${a + L}$. Find $P(${c} < X < ${d})$.`, ...amount(v), worked: `The height of the density is $\\frac{1}{${L}}$, and the area is a rectangle: $\\frac{${d} - ${c}}{${L}} = ${v}$`, diagram: density({ f: 'poly', c: [1 / L] }, [a, a + L], { shade: [{ from: c, to: d }] }) };
        },
        function fromCdf(rng) {
            const P = powerPdf(rng), m = ri(rng, 1, Math.max(1, P.b - 1)), v = fr(m ** (P.p + 1), P.D);
            return P.b === 1 ? null : { clue: `$X$ has cumulative distribution function $F(x) = ${P.F}$ for $0 \\le x \\le ${P.b}$. Find $P(X \\le ${m})$.`, ...tex(num(v)), worked: `$P(X \\le ${m})$ is $F(${m})$: $${P.F.replace(/x/, m === 1 ? '(1)' : `(${m})`)} = ${num(v)}$` };
        },
        function pointProbability(rng) {
            const a = ri(rng, 2, 60), [w, u] = rcFresh(rng, [['The height of a seedling', 'cm'], ['The mass of a melon', 'g'], ['The time of a race', 's'], ['The length of a bolt', 'mm'], ['The speed of a car', 'km/h']], 'adv12 point');
            return { clue: `${w}, $X$ ${u}, is a continuous random variable. What is the probability that $X$ is exactly $${a}$?`, ...amount(0), worked: 'A probability is an area under the density. Above a single value the width is $0$, so the area is $0$' };
        },
        function pdfFromCdf(rng) {
            const P = powerPdf(rng);
            return { clue: `The cumulative distribution function of $X$ is $F(x) = ${P.F}$ for $0 \\le x \\le ${P.b}$. Find the probability density function.`, ...tex(`f(x) = ${P.f}`), worked: `$f(x) = F'(x)$: the index $${P.p + 1}$ comes down and the new index is $${P.p}$. $${P.p + 1} \\div ${P.D} = ${num(P.k)}$` };
        },
        function uniformHeight(rng) {
            const a = ri(rng, 0, 9), L = rc(rng, [2, 4, 5, 8, 10, 20]), mean = rng() < 0.4;
            return mean ? { clue: `$X$ is uniformly distributed on $${a} \\le x \\le ${a + L}$. What is its mean?`, ...amount(a + L / 2), worked: `The density is symmetrical, so the mean is the middle: $\\frac{${a} + ${a + L}}{2} = ${a + L / 2}$` } : { clue: `$X$ is uniformly distributed on $${a} \\le x \\le ${a + L}$. What is the value of $f(x)$ there?`, ...tex(`\\frac{1}{${L}}`), worked: `The rectangle has an area of $1$ and a width of $${a + L}${a ? ` - ${a} = ${L}` : ''}$, so its height is $\\frac{1}{${L}}$` };
        },
        function modeOf(rng) {
            const m = ri(rng, 1, 6), b = 2 * m;
            return { clue: 'The graph shows the density of a continuous random variable. What is its mode?', ...amount(m), worked: `The mode is where the density is greatest, at the top of the curve: $x = ${m}$. It is halfway from $0$ to $${b}$`, diagram: density({ f: 'poly', c: [0, 6 * b / b ** 3, -6 / b ** 3] }, [0, b], { xStep: b > 6 ? 2 : 1 }) };
        },
    ],
    Medium: [
        function findKPdf(rng) {
            const P = powerPdf(rng);
            return { clue: `$f(x) = ${P.p === 1 ? 'kx' : `k${pow(P.p)}`}$ for $0 \\le x \\le ${P.b}$ is a probability density function. Find $k$.`, ...tex(`k = ${num(P.k)}`), worked: `The total area is $1$: $\\int_0^{${P.b}} k${pow(P.p)} \\, dx = \\frac{${P.D}k}{${P.p + 1}}$, and this equals $1$. So $k = ${num(P.k)}$`.replace(/= \\frac\{(\d+)k\}\{(\d+)\}\$, and this/, (_, a, q) => `= ${coef(fr(+a, +q), 'k')}$, and this`) };
        },
        function probByIntegral(rng) {
            const P = powerPdf(rng), c = ri(rng, 0, P.b - 1), d = ri(rng, c + 1, P.b), v = fr(d ** (P.p + 1) - c ** (P.p + 1), P.D);
            return P.b < 2 || (c === 0 && d === P.b) ? null : { clue: `$X$ has density $f(x) = ${P.f}$ for $0 \\le x \\le ${P.b}$. Find $P(${c} \\le X \\le ${d})$.`, ...tex(num(v)), worked: `Integrate: $\\left[${P.F}\\right]_{${c}}^{${d}}$: $\\frac{${d ** (P.p + 1)}}{${P.D}}${c ? ` - \\frac{${c ** (P.p + 1)}}{${P.D}}` : ''}${!c && v[1] === P.D ? '' : ` = ${num(v)}`}$` };
        },
        function cdfFromPdf(rng) {
            const P = powerPdf(rng);
            return { clue: `$X$ has density $f(x) = ${P.f}$ for $0 \\le x \\le ${P.b}$. Find its cumulative distribution function on this interval.`, ...tex(`F(x) = ${P.F}`), worked: `$F(x) = \\int_0^x f(t) \\, dt$. The new index is $${P.p} + 1 = ${P.p + 1}$, and $${num(P.k)} \\div ${P.p + 1} = ${num(fr(1, P.D))}$. Check: $F(${P.b}) = 1$` };
        },
        function meanPower(rng) {
            const P = powerPdf(rng), v = fr((P.p + 1) * P.b, P.p + 2);
            return { clue: `Find the mean of $X$, which has density $f(x) = ${P.f}$ for $0 \\le x \\le ${P.b}$.`, ...tex(num(v)), worked: `$E(X) = \\int x f(x) \\, dx$, which is $\\int_0^{${P.b}} ${coef(P.k, pow(P.p + 1))} \\, dx = ${num(v)}$` };
        },
        function isDensity(rng) {
            const ok = rng() < 0.5, b = ri(rng, 2, 5), c = ok ? fr(2, b * b) : fr(1, b), area = fr(c[0] * b * b, 2 * c[1]);
            return !ok && area[0] === area[1] ? null : { clue: `Could $f(x) = ${coef(c, 'x')}$ for $0 \\le x \\le ${b}$, and $0$ elsewhere, be a probability density function?`, ...say(ok ? 'Yes' : 'No'), worked: `It is never negative. Its area is a triangle: $\\frac{1}{2} \\times ${b} \\times ${num(fr(c[0] * b, c[1]))} = ${num(area)}$, and this must be $1$` };
        },
        function medianPower(rng) {
            const p = rc(rng, [1, 2, 3]), b = ri(rng, 2, 6);   // F(x) = x^(p + 1) / 2b^(p + 1), which is 1/2 at b
            return { clue: `$X$ has $F(x) = ${coef(fr(1, 2 * b ** (p + 1)), pow(p + 1))}$ for $0 \\le x \\le ${p === 1 ? `${b}\\sqrt{2}` : `${b}\\sqrt[${p + 1}]{2}`}$. Find the median.`, ...amount(b), worked: `The median has $F(x) = \\frac{1}{2}$: $${pow(p + 1)} = ${b ** (p + 1)}$, so $x = ${b}$` };
        },
    ],
    Hard: [
        function varianceIntegral(rng) {
            const P = powerPdf(rng), m = fr((P.p + 1) * P.b, P.p + 2), s = fr((P.p + 1) * P.b * P.b, P.p + 3), v = fr(s[0] * m[1] ** 2 - m[0] ** 2 * s[1], s[1] * m[1] ** 2);
            return { clue: `$X$ has density $f(x) = ${P.f}$ for $0 \\le x \\le ${P.b}$. Find its exact mean and variance.`, ...say(`Mean $${num(m)}$, variance $${num(v)}$`), worked: `$E(X)$: $\\int_0^{${P.b}} ${coef(P.k, pow(P.p + 1))} \\, dx = ${num(m)}$\n$E(X^2)$: $\\int_0^{${P.b}} ${coef(P.k, pow(P.p + 2))} \\, dx = ${num(s)}$\n$\\operatorname{Var}(X)$: $${num(s)} - ${m[1] === 1 ? `${m[0]}^2` : `\\left(${num(m)}\\right)^2`} = ${num(v)}$` };
        },
        function quantileOf(rng) {
            const P = powerPdf(rng), [q, name] = rc(rng, [[0.25, 'lower quartile'], [0.5, 'median'], [0.75, 'upper quartile'], [0.9, '90th percentile'], [0.1, '10th percentile']]), v = P.b * q ** (1 / (P.p + 1)), r = round(v, 2);
            return onEdge(v, 2) ? null : { clue: `$X$ has density $f(x) = ${P.f}$ for $0 \\le x \\le ${P.b}$. Find the ${name}, to 2 decimal places.`, ...amount(r), worked: `$F(x) = ${P.F}$\n${P.D === 1 ? '' : `$${P.F} = ${q}$, so `}$${pow(P.p + 1)} = ${round(q * P.D, 2)}$\n$x = ${P.p === 1 ? `\\sqrt{${round(q * P.D, 2)}}` : `\\sqrt[${P.p + 1}]{${round(q * P.D, 2)}}`} ${eq(v, r)} ${r}$` };
        },
        function parabolaPdf(rng) {
            const b = ri(rng, 1, 6), k = fr(6, b ** 3);
            return { clue: `$f(x) = kx(${b} - x)$ for $0 \\le x \\le ${b}$ is a probability density function. Find $k$, the mode and the mean.`, ...say(`$k = ${num(k)}$; mode and mean $${num(fr(b, 2))}$`), worked: `$\\int_0^{${b}} (${coef(b, 'x')} - x^2) \\, dx$ is $\\frac{${b ** 3}}{2} - \\frac{${b ** 3}}{3} = ${num(fr(b ** 3, 6))}$\n$${coef(fr(b ** 3, 6), 'k')} = 1$, so $k = ${num(k)}$\nThe parabola is symmetrical, so its highest point and its mean are both at $x = ${num(fr(b, 2))}$` };
        },
        function expPdf(rng) {
            const k = rc(rng, [0.1, 0.2, 0.25, 0.5, 2]), t = ri(rng, 1, k === 2 ? 2 : 9), v = Math.exp(-k * t), r = round(v, 3), [w, u] = rcFresh(rng, [['The life of a light globe', 'years'], ['The time between calls', 'minutes'], ['The life of a battery', 'years'], ['The time to the next customer', 'minutes']], 'adv12 exp pdf');
            return onEdge(v, 3) ? null : { clue: `${w}, $X$ ${u}, has density $f(x) = ${k}e^{-${k}x}$ for $x \\ge 0$. Find $F(x)$, and then $P(X > ${t})$ to 3 decimal places.`, ...say(`$F(x) = 1 - e^{-${k}x}$; $${r}$`), worked: `$F(x) = \\int_0^x ${k}e^{-${k}t} \\, dt$, which is $1 - e^{-${k}x}$\n$P(X > ${t})$ is $1 - F(${t})$, which is $e^{-${round(k * t, 3)}}$\n$e^{-${round(k * t, 3)}} ${eq(v, r)} ${r}$` };
        },
        function trapezPdf(rng) {
            const a = ri(rng, 1, 5), b = a + ri(rng, 1, 6), v = fr(2, a + b);
            return { clue: `A density rises in a straight line from $0$ at $x = 0$ to its top at $x = ${b - a}$, then stays level until $x = ${b}$. Find the height of the level part.`, ...tex(num(v)), worked: `The area is $\\frac{1}{2} \\times ${coef(b - a, 'h')} + ${coef(a, 'h')}$, and it must be $1$\nMultiply by $2$: $${coef(b - a, 'h')} + ${2 * a}h = ${a + b}h$, and this equals $2$\n$h = ${num(v)}$` };
        },
    ],
};

// ── The normal distribution ─────────────────────────────────────────────────────
const f4 = (z) => round(normalBelow(z), 4);
const DATA = [['The masses of bags of flour', 'g', 1000, [5, 8, 10]], ['The heights of a group of adults', 'cm', 170, [5, 6, 8]], ['The lives of a brand of tyre', 'thousand km', 60, [4, 5]], ['The times to finish a puzzle', 'minutes', 40, [4, 5, 8]], ['The volumes in a run of bottles', 'mL', 600, [2, 4, 5]], ['The marks in an examination', 'marks', 64, [8, 10, 12]]];
const normal = (rng, key) => { const [t, u, mu, s] = rcFresh(rng, DATA, `adv12 normal ${key}`); const sd = rc(rng, s), m = mu + rc(rng, [-4, -2, 0, 2, 4]); return { t, u, m, sd, is: `${t} are normally distributed with a mean of ${n(m)} ${u} and a standard deviation of ${n(sd)} ${u}.` }; };
const Zs = [0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.3, 1.4, 1.6, 1.7, 1.8, 1.9, 2.1, 2.2, 2.3, 2.4];
/** A small piece of the standard normal table around z, as a printed table. */
const piece = (rng, z) => { const at = round(z - 0.1 * ri(rng, 0, 3), 1), zs = [0, 1, 2, 3].map(i => round(at + i * 0.1, 1)); return table(['z', ...zs.map(v => v.toFixed(1))], [['P(Z ≤ z)', ...zs.map(v => f4(v).toFixed(4))]]); };
const TABLES = {
    Easy: [
        function readTable(rng) {
            const z = rc(rng, Zs);
            return { clue: `Use the values from the standard normal table to find $P(Z \\le ${z})$.`, ...amount(f4(z)), worked: `Read below $z = ${z}$: $${f4(z)}$`, diagram: piece(rng, z) };
        },
        function upperTail(rng) {
            const z = rc(rng, Zs);
            return { clue: `$Z$ is a standard normal variable. Use the table to find $P(Z > ${z})$.`, ...amount(round(1 - f4(z), 4)), worked: `The whole area is $1$: $1 - ${f4(z)} = ${round(1 - f4(z), 4)}$`, diagram: piece(rng, z) };
        },
    ],
    Medium: [
        function negativeZ(rng) {
            const z = rc(rng, Zs);
            return { clue: `Use the table and the symmetry of the normal curve to find $P(Z \\le -${z})$.`, ...amount(round(1 - f4(z), 4)), worked: `By symmetry, $P(Z \\le -${z})$ is the same as $P(Z \\ge ${z})$: $1 - ${f4(z)} = ${round(1 - f4(z), 4)}$`, diagram: piece(rng, z) };
        },
        function normalProb(rng) {
            const D = normal(rng, 'prob'), z = rc(rng, Zs), x = round(D.m + z * D.sd, 2), up = rng() < 0.5, v = up ? round(1 - f4(z), 4) : f4(z);
            return { clue: `${D.is} Use the table to find the probability that one of them is ${up ? 'more' : 'less'} than ${n(x)} ${D.u}.`, ...amount(v), worked: `$z = \\frac{${x} - ${D.m}}{${D.sd}} = ${z}$. ${up ? `$1 - ${f4(z)} = ${v}$` : `The table gives $${v}$`}`, diagram: piece(rng, z) };
        },
    ],
    Hard: [
        function betweenTable(rng) {
            const D = normal(rng, 'between'), [a, b] = [rc(rng, [0.3, 0.4, 0.6, 0.7, 0.8]), rc(rng, [1.1, 1.2, 1.3, 1.4, 1.6, 1.8])], x = round(D.m - a * D.sd, 2), y = round(D.m + b * D.sd, 2), pa = round(1 - f4(a), 4), v = round(f4(b) - pa, 4);
            return { clue: `${D.is} Use the table to find the probability that one is between ${n(x)} and ${n(y)} ${D.u}.`, ...amount(v), worked: `The $z$-scores are $\\frac{${x} - ${D.m}}{${D.sd}} = -${a}$ and $\\frac{${y} - ${D.m}}{${D.sd}} = ${b}$\n$P(Z \\le -${a})$: $1 - ${f4(a)} = ${pa}$\n$${f4(b)} - ${pa} = ${v}$`, diagram: table(['z', a.toFixed(1), b.toFixed(1)], [['P(Z ≤ z)', f4(a).toFixed(4), f4(b).toFixed(4)]]) };
        },
        function sigmaFromPercent(rng) {
            const D = normal(rng, 'sigma'), z = rc(rng, Zs), x = round(D.m + z * D.sd, 2), p = round((1 - f4(z)) * 100, 2);
            return { clue: `${D.t} are normally distributed with a mean of ${n(D.m)} ${D.u}, and ${n(p)}% of them are more than ${n(x)} ${D.u}. Use the table to find the standard deviation.`, ...amount(D.sd, ` ${D.u}`), worked: `$P(Z \\le z)$: $1 - ${round(p / 100, 4)} = ${f4(z)}$, so the table gives $z = ${z}$\n$${z} = \\frac{${x} - ${D.m}}{\\sigma}$\n$\\sigma = ${round(x - D.m, 2)} \\div ${z} = ${D.sd}$`, diagram: piece(rng, z) };
        },
        function muFromPercent(rng) {
            const D = normal(rng, 'mu'), z = rc(rng, Zs), x = round(D.m - z * D.sd, 2), p = round((1 - f4(z)) * 100, 2);
            return { clue: `A machine is set so that only ${n(p)}% of its output is below ${n(x)} ${D.u}. The output is normally distributed with a standard deviation of ${n(D.sd)} ${D.u}. Use the table to find the mean.`, ...amount(D.m, ` ${D.u}`), worked: `$1 - ${round(p / 100, 4)} = ${f4(z)}$, so by symmetry the cut-off is at $z = -${z}$\n$${x} = \\mu - ${z} \\times ${D.sd}$\n$\\mu = ${x} + ${round(z * D.sd, 2)} = ${D.m}$`, diagram: piece(rng, z) };
        },
    ],
};
export const NORMAL_A = merged(TABLES, only(NORMAL_2.z, 'findZ', 'backToScore', 'whichSubject', 'findSd', 'matchingMark', 'twoZScores'), only(NORMAL_2.rule, 'withinK', 'fromRuleCurve', 'oneTail', 'betweenTwo'));
