// generators/topics/senior/std12Normal.js — Year 12 Standard 2, the normal distribution (MST-12-S2-10).
// Percentages come from the 68–95–99.7 rule and its strips (34, 13.5, 2.35 and 0.15 from the mean out),
// so every value asked about is a whole number of standard deviations from the mean.
//   Easy   — read one fact from the curve, one z-score, one strip
//   Medium — work back to a score or a parameter, add strips, count items
//   Hard   — compare or combine two distributions, find the mean or standard deviation first

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { RULE_STRIPS } from '../../../core/distributions.js';
import { amount, eq, n, onEdge, say, table } from '../../shared/senior.js';

// [what, unit, lowest mean, highest mean, step, standard deviations]
const DATA = [
    ['heights of the players at a club', 'cm', 160, 184, 2, [4, 5, 6, 8]], ['masses of the apples in a crop', 'g', 120, 190, 5, [8, 10, 12, 15]],
    ['times taken to finish a fun run', 'min', 40, 90, 5, [4, 5, 8, 10]], ['lives of a brand of battery', 'hours', 60, 200, 10, [4, 6, 12, 15]],
    ['volumes of juice in a run of cartons', 'mL', 250, 1000, 50, [2, 3, 4, 5]], ['marks in a statewide test', 'marks', 50, 74, 2, [6, 7, 8]],
    ['lengths of the fish in a dam', 'cm', 28, 48, 2, [2, 3, 4]], ['waiting times at a clinic', 'min', 24, 48, 3, [4, 5, 6]],
    ['masses of loaves from a bakery', 'g', 600, 750, 10, [5, 8, 10, 12]], ['daily distances walked by a group of nurses', 'km', 9, 15, 1, [1.5, 2, 2.5]],
    ['hand spans of a year group', 'cm', 17, 22, 0.5, [1, 1.5, 0.8]], ['scores in an aptitude test', 'points', 100, 500, 50, [10, 15, 20]],
];
/** One set of normally distributed data: { what, mu, sd, u, at(z), is } where `is` opens the clue. */
function data(rng, key) {
    const [what, unit, lo, hi, by, sds] = rcFresh(rng, DATA, `s12 normal ${key}`), mu = round(lo + by * ri(rng, 0, Math.round((hi - lo) / by)), 1), sd = rc(rng, sds);
    const u = (v) => `${n(v)} ${unit}`, at = (z) => round(mu + z * sd, 2);
    return { what, unit, mu, sd, u, at, is: `The ${what} are normally distributed with a mean of ${u(mu)} and a standard deviation of ${u(sd)}.`, params: { mu, sigma: sd } };
}
const curve = (D, more = {}) => ({ type: 'normal-curve', essential: true, ...(D ? D.params : {}), ...more });
const strip = (k) => RULE_STRIPS[k >= 0 ? k : -k - 1];
/** The rule's percentage between two whole z-scores (null: a tail), as { v, tex }: the strips added up. */
function rule(a, b) {
    const s = []; for (let k = a ?? -4; k < (b ?? 4); k++) s.push(strip(k));
    const v = round(s.reduce((t, x) => t + x, 0), 2);
    return { v, tex: s.length > 1 ? `${s.join(' + ')} = ${v}` : `${v}` };
}
/** The quickest working for a tail beyond z = k (k = 1, 2, 3): half of what lies outside. */
const MIDDLE = { 1: 68, 2: 95, 3: 99.7 };
const tail = (k) => ({ v: round((100 - MIDDLE[k]) / 2, 2), tex: `(100 - ${MIDDLE[k]}) \\div 2 = ${round((100 - MIDDLE[k]) / 2, 2)}` });
const zs = (z) => (z === 1 ? '1 standard deviation' : `${Math.abs(z)} standard deviations`.replace('1 standard deviations', '1 standard deviation'));
const minus = (x, m) => (m < 0 ? `${x} - (${m})` : `${x} - ${m}`);
const zTex = (x, m, s, z) => `\\frac{${minus(x, m)}}{${s}} ${eq((x - m) / s, z)} ${z}`;
const side = (z) => (z > 0 ? 'above' : 'below');
const pc = (v) => amount(v, '%');

// ── Features of normally distributed data ───────────────────────────────────────
const FEATURES = {
    Easy: [
        function centreSame(rng) {
            const D = data(rng, 'centre'), [ask, give] = rc(rng, [['median', 'mean'], ['mode', 'mean'], ['mean', 'median']]);
            return { clue: `The ${D.what} are normally distributed, with a ${give} of ${D.u(D.mu)}. What is the ${ask}?`, ...amount(D.mu, ` ${D.unit}`), worked: `The mean, median and mode of a normal distribution are the same, so the ${ask} is also $${D.mu}$ ${D.unit}` };
        },
        function halfAbove(rng) {
            const D = data(rng, 'half'), up = rng() < 0.5;
            return { clue: `${D.is} What percentage of them are ${up ? 'more' : 'less'} than ${D.u(D.mu)}?`, ...pc(50), worked: `$${D.mu}$ is the mean, and the curve is symmetrical, so $50$% lie on each side of it` };
        },
        function whichShape(rng) {
            const right = rc(rng, ['It is a bell shape', 'It is symmetrical about the mean', 'It is highest at the mean', 'The mean, median and mode are equal']), what = rcFresh(rng, ['a normal curve', 'a normal distribution', 'normally distributed data'], 's12 normal shape');
            return { ...mcq(rng, `Which statement about ${what} is true?`, [right, rc(rng, ['It is skewed to the right', 'It has a long tail on one side only']), rc(rng, ['It has two peaks', 'It is lowest at the mean']), rc(rng, ['The median is greater than the mean', 'Every score is equally likely'])]), worked: 'A normal curve is a symmetrical bell shape with its peak at the mean, which equals the median and the mode' };
        },
        function readMean(rng) {
            const D = data(rng, 'read');
            return { clue: `The curve shows the ${D.what}, in ${D.unit}. What is the mean?`, ...amount(D.mu, ` ${D.unit}`), worked: `The peak of the curve is above the mean: $${D.mu}$ ${D.unit}`, diagram: curve(D) };
        },
        function readSd(rng) {
            const D = data(rng, 'spread');
            return { clue: `The marks on the axis of this normal curve are one standard deviation apart. It shows the ${D.what}, in ${D.unit}. Find the standard deviation.`, ...amount(D.sd, ` ${D.unit}`), worked: `$${D.at(1)} - ${D.mu} = ${D.sd}$`, diagram: curve(D) };
        },
        function mirrorTail(rng) {
            const D = data(rng, 'mirror'), d = round(D.sd * rc(rng, [0.5, 1.5, 2.5]), 2), p = ri(rng, 4, 30), v = round(D.mu + d, 2), w = round(D.mu - d, 2);
            return { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. If ${n(p)}% of them are more than ${D.u(v)}, what percentage are less than ${D.u(w)}?`, ...pc(p), worked: `$${v}$ and $${w}$ are both $${d}$ from the mean, so by symmetry the tails are equal: $${p}$%` };
        },
        function valueAt(rng) {
            const D = data(rng, 'value'), k = rc(rng, [-2, -1, 1, 2]);
            return { clue: `${D.is} What value is ${n(Math.abs(k))} standard deviation${Math.abs(k) > 1 ? 's' : ''} ${side(k)} the mean?`, ...amount(D.at(k), ` ${D.unit}`), worked: `$${D.mu} ${k > 0 ? '+' : '-'} ${Math.abs(k) > 1 ? `${Math.abs(k)} \\times ` : ''}${D.sd} = ${D.at(k)}$` };
        },
    ],
    Medium: [
        function meanFromTails(rng) {
            const D = data(rng, 'tails'), d = round(D.sd * rc(rng, [1, 1.5, 2]), 2), a = round(D.mu - d, 2), b = round(D.mu + d, 2), p = ri(rng, 5, 35);
            return { clue: `In a normal distribution of the ${D.what}, ${n(p)}% are less than ${D.u(a)} and ${n(p)}% are more than ${D.u(b)}. Find the mean.`, ...amount(D.mu, ` ${D.unit}`), worked: `The tails are equal, so the mean is halfway between: $\\frac{${a} + ${b}}{2} = ${D.mu}$` };
        },
        function betweenMirror(rng) {
            const D = data(rng, 'inside'), d = round(D.sd * rc(rng, [0.5, 1.5]), 2), p = ri(rng, 6, 34), a = round(D.mu - d, 2), b = round(D.mu + d, 2);
            return { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. If ${n(p)}% are greater than ${D.u(b)}, what percentage are between ${D.u(a)} and ${D.u(b)}?`, ...pc(100 - 2 * p), worked: `By symmetry, $${p}$% are also less than $${a}$. $100 - 2 \\times ${p} = ${100 - 2 * p}$` };
        },
        function meanToValue(rng) {
            const D = data(rng, 'part'), d = round(D.sd * rc(rng, [0.5, 1.5, 2.5]), 2), p = ri(rng, 6, 42), b = round(D.mu + d, 2);
            return { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. If ${n(p)}% are between ${D.u(D.mu)} and ${D.u(b)}, what percentage are more than ${D.u(b)}?`, ...pc(50 - p), worked: `Half of the data is above the mean: $50 - ${p} = ${50 - p}$` };
        },
        function sdFromMarks(rng) {
            const D = data(rng, 'marks'), a = rc(rng, [-3, -2, -1]), b = rc(rng, [1, 2, 3]);
            return { clue: `For the ${D.what}, which are normally distributed, ${D.u(D.at(a))} is ${n(-a)} standard deviation${a < -1 ? 's' : ''} below the mean and ${D.u(D.at(b))} is ${n(b)} standard deviation${b > 1 ? 's' : ''} above it. Find the standard deviation.`, ...amount(D.sd, ` ${D.unit}`), worked: `The values are $${-a} + ${b} = ${b - a}$ standard deviations apart. $(${D.at(b)} - ${D.at(a)}) \\div ${b - a} = ${D.sd}$` };
        },
        function looksNormal(rng) {
            const D = data(rng, 'looks'), ok = rng() < 0.5, e = round(D.sd * 0.05, 1), md = ok ? round(D.mu - e, 1) : round(D.mu - D.sd, 1), mo = ok ? round(D.mu + e, 1) : round(D.mu - 2 * D.sd, 1);
            return { clue: `A sample of ${D.what} has a mean of ${D.u(D.mu)}, a median of ${D.u(md)} and a mode of ${D.u(mo)}. The standard deviation is ${D.u(D.sd)}. Could the data be normally distributed?`, ...say(ok ? 'Yes, the three are nearly equal' : 'No, the three are not close'), worked: `In a normal distribution, the mean, median and mode are about equal. Here $${D.mu}$, $${md}$ and $${mo}$ ${ok ? 'are very close' : 'are far apart for this standard deviation'}` };
        },
        function howManyAbove(rng) {
            const D = data(rng, 'many'), N = 20 * ri(rng, 6, 90), up = rng() < 0.5;
            return { clue: `${D.is} In a group of ${n(N)}, how many would you expect to be ${up ? 'more' : 'less'} than ${D.u(D.mu)}?`, ...amount(N / 2), worked: `Half of the data is on each side of the mean. $0.5 \\times ${N} = ${N / 2}$` };
        },
        function whichCurve(rng) {
            const D = data(rng, 'wider'), k = rc(rng, [2, 3]), b = round(D.sd * k, 1), [p, q] = shuffled(rng, ['A', 'B']);
            return { ...mcq(rng, `Two sets of ${D.what} are normally distributed with the same mean. Set ${p} has a standard deviation of ${D.u(D.sd)} and set ${q} has one of ${D.u(b)}. How do their curves compare?`, [`Curve ${q} is wider and lower`, `Curve ${q} is narrower and taller`, `Curve ${q} is further right`, 'The curves are the same']), worked: `$${b} > ${D.sd}$, so set ${q} is more spread out. Its curve is wider, and lower at the peak` };
        },
    ],
    Hard: [
        function bothFromMarks(rng) {
            const D = data(rng, 'both'), a = rc(rng, [-2, -1, 1]), b = rc(rng, [2, 3]);
            return { clue: `The ${D.what} are normally distributed. A value of ${D.u(D.at(a))} is ${zs(a)} ${side(a)} the mean, and ${D.u(D.at(b))} is ${zs(b)} above it. Find the mean and the standard deviation.`, ...say(`Mean ${D.u(D.mu)}, standard deviation ${D.u(D.sd)}`), worked: `The values are $${a < 0 ? `${b} + ${-a}` : `${b} - ${a}`} = ${b - a}$ standard ${b - a > 1 ? 'deviations' : 'deviation'} apart\nStandard deviation: $(${D.at(b)} - ${D.at(a)}) \\div ${b - a} = ${D.sd}$\nMean: $${D.at(b)} - ${b} \\times ${D.sd} = ${D.mu}$` };
        },
        function threeParts(rng) {
            const D = data(rng, 'three'), d = round(D.sd * 0.5, 2), e = round(D.sd * 1.5, 2), p = ri(rng, 27, 36), q = ri(rng, 4, 11), a = round(D.mu - d, 2), b = round(D.mu + e, 2);
            return { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. ${n(p)}% are less than ${D.u(a)}, and ${n(q)}% are more than ${D.u(b)}. What percentage are between ${D.u(D.mu)} and ${D.u(b)}, and what percentage are between ${D.u(a)} and ${D.u(D.mu)}?`, ...say(`${n(50 - q)}% and ${n(50 - p)}%`), worked: `$50$% of the data is on each side of the mean\nAbove: $50 - ${q} = ${50 - q}$\nBelow: $50 - ${p} = ${50 - p}$` };
        },
        function countBetween(rng) {
            const D = data(rng, 'count'), d = round(D.sd * 1.5, 2), p = ri(rng, 5, 24), N = 50 * ri(rng, 6, 60), a = round(D.mu - d, 2), b = round(D.mu + d, 2), v = (100 - 2 * p) / 100;
            return p * N % 100 ? null : { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. Of ${n(N)} measured, ${n(p * N / 100)} are more than ${D.u(b)}. How many would you expect to be between ${D.u(a)} and ${D.u(b)}?`, ...amount(v * N), worked: `$${a}$ and $${b}$ are both $${d}$ from the mean\nBy symmetry, $${p * N / 100}$ are also less than $${a}$\n$${N} - 2 \\times ${p * N / 100} = ${v * N}$` };
        },
        function sampleSd(rng) {
            const D = data(rng, 'sample'), f = rc(rng, [0.5, 1.5, 2]), s2 = round(D.sd * f, 2), z = rc(rng, [2, 3]), b = round(D.mu + z * s2, 2);
            return { clue: `Two sets of ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. Set A has a standard deviation of ${D.u(D.sd)}. In set B, ${D.u(b)} is ${zs(z)} above the mean. Which set is more spread out, and by how much do the standard deviations differ?`, ...say(`Set ${s2 > D.sd ? 'B' : 'A'}, by ${D.u(round(Math.abs(s2 - D.sd), 2))}`), worked: `Set B: $(${b} - ${D.mu}) \\div ${z} = ${s2}$\n$${round(Math.max(s2, D.sd), 2)} > ${round(Math.min(s2, D.sd), 2)}$, so set ${s2 > D.sd ? 'B' : 'A'} is more spread out\n$${round(Math.max(s2, D.sd), 2)} - ${round(Math.min(s2, D.sd), 2)} = ${round(Math.abs(s2 - D.sd), 2)}$` };
        },
        function shiftAll(rng) {
            const D = data(rng, 'shift'), k = rc(rng, [1, 2]), add = round(D.sd * rc(rng, [0.5, 1, 1.5, 2]), 2), m = round(D.mu + add, 2), v = round(m + k * D.sd, 2);
            return { clue: `${D.is} A second set has the same standard deviation, but its mean is ${D.u(add)} greater. What value in the second set is ${zs(k)} above its mean, and how much greater is it than the matching value in the first set?`, ...say(`${D.u(v)}, which is ${D.u(add)} greater`), worked: `New mean: $${D.mu} + ${add} = ${m}$\nSecond set: $${m} + ${k} \\times ${D.sd} = ${v}$\nFirst set: $${D.mu} + ${k} \\times ${D.sd} = ${D.at(k)}$, and $${v} - ${D.at(k)} = ${add}$` };
        },
        function rangeOfMiddle(rng) {
            const D = data(rng, 'middle'), k = rc(rng, [1, 2, 3]);
            return { clue: `On a normal curve of the ${D.what}, the values ${zs(k)} either side of the mean are ${D.u(D.at(-k))} and ${D.u(D.at(k))}. Find the value that is ${zs(k === 1 ? 2 : 1)} below the mean.`, ...amount(D.at(k === 1 ? -2 : -1), ` ${D.unit}`), worked: `Mean: $(${D.at(-k)} + ${D.at(k)}) \\div 2 = ${D.mu}$\nStandard deviation: $(${D.at(k)} - ${D.mu}) \\div ${k} = ${D.sd}$\n$${D.mu} - ${k === 1 ? 2 : 1} \\times ${D.sd} = ${D.at(k === 1 ? -2 : -1)}$` };
        },
    ],
};

// ── z-scores ────────────────────────────────────────────────────────────────────
const TESTS = [['Maths', 'English'], ['Science', 'History'], ['Biology', 'Chemistry'], ['Geography', 'Art'], ['Music', 'Drama'], ['French', 'Physics'], ['Economics', 'Dance']];
const test = (rng) => { const mu = ri(rng, 52, 74), sd = rc(rng, [4, 5, 6, 8, 10, 12]); return { mu, sd }; };
const PEOPLE = (rng) => { const a = pickName(rng); let b = pickName(rng); while (b === a) b = pickName(rng); return [a, b]; };
const Z = {
    Easy: [
        function findZ(rng) {
            const D = data(rng, 'z'), z = rc(rng, [-3, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3]), x = D.at(z);
            return round((x - D.mu) / D.sd, 6) === z ? { clue: `${D.is} Find the z-score of ${D.u(x)}.`, ...amount(z), worked: `$z = \\frac{x - \\mu}{\\sigma} = ${zTex(x, D.mu, D.sd, z)}$` } : null;
        },
        function whatItMeans(rng) {
            const z = rc(rng, [-3, -2.5, -2, -1.5, -1, 1, 1.5, 2, 2.5, 3]), who = pickName(rng), a = zs(z);
            return { ...mcq(rng, `${who} has a z-score of $${z}$ in a test. What does this mean?`, [`The mark is ${a} ${side(z)} the mean`, `The mark is ${a} ${side(-z)} the mean`, `The mark is ${Math.abs(z)} marks ${side(z)} the mean`, `The mark is $${Math.abs(z)}$% of the mean`]), worked: `A z-score counts standard deviations from the mean, and $${z}$ is ${z > 0 ? 'positive, so the mark is above it' : 'negative, so the mark is below it'}` };
        },
        function zOfMean(rng) {
            const D = data(rng, 'zero');
            return { clue: `${D.is} What is the z-score of a value equal to the mean?`, ...amount(0), worked: `$z = \\frac{${D.mu} - ${D.mu}}{${D.sd}} = 0$` };
        },
        function standardFacts(rng) {
            const mean = rng() < 0.5, what = rcFresh(rng, ['test marks', 'heights', 'masses', 'times'], 's12 normal facts');
            return { clue: `A set of normally distributed ${what} is changed into z-scores. What is the ${mean ? 'mean' : 'standard deviation'} of the z-scores?`, ...amount(mean ? 0 : 1), worked: `z-scores always have a mean of $0$ and a standard deviation of $1$` };
        },
        function backToScore(rng) {
            const D = data(rng, 'back'), z = rc(rng, [-3, -2, -1, 1, 2, 3]);
            return { clue: `${D.is} Which value has a z-score of $${z}$?`, ...amount(D.at(z), ` ${D.unit}`), worked: `$x = \\mu + z\\sigma = ${D.mu} ${z > 0 ? '+' : '-'} ${Math.abs(z)} \\times ${D.sd} = ${D.at(z)}$` };
        },
        function readFromCurve(rng) {
            const D = data(rng, 'zread'), z = rc(rng, [-3, -2, -1, 1, 2, 3]);
            return { clue: `The marks on this normal curve of the ${D.what} are one standard deviation apart. What is the z-score of ${D.u(D.at(z))}?`, ...amount(z), worked: `$${D.at(z)}$ is ${zs(z)} ${side(z)} the mean of $${D.mu}$, so $z = ${z}$`, diagram: curve(D) };
        },
        function furthest(rng) {
            const z = shuffled(rng, [-2.6, -1.9, -1.2, -0.4, 0.3, 0.8, 1.4, 2.1, 2.4]).slice(0, 4), names = shuffled(rng, ['Ava', 'Ben', 'Mia', 'Leo', 'Zoe', 'Sam', 'Kai']).slice(0, 4), high = rng() < 0.5, t = high ? Math.max(...z) : Math.min(...z), i = z.indexOf(t);
            return { clue: `The table shows z-scores for four students in the same test. Who had the ${high ? 'highest' : 'lowest'} mark?`, ...say(names[i]), worked: `The ${high ? 'greatest' : 'least'} z-score is $${t}$, so ${names[i]} had the ${high ? 'highest' : 'lowest'} mark`, diagram: table(['Student', ...names], [['z-score', ...z.map(String)]]) };
        },
    ],
    Medium: [
        function decimalZ(rng) {
            const D = data(rng, 'zdec'), x = round(D.mu + D.sd * (rng() * 5 - 2.5), D.sd < 3 ? 1 : 0), z = (x - D.mu) / D.sd, r = round(z, 2);
            return Math.abs(z) > 0.2 && !onEdge(z, 2) ? { clue: `${D.is} Find the z-score of ${D.u(x)}, to 2 decimal places.`, ...amount(r), worked: `$z = \\frac{x - \\mu}{\\sigma} = ${zTex(x, D.mu, D.sd, r)}$` } : null;
        },
        function scoreFromDecimal(rng) {
            const D = data(rng, 'zscore'), z = rc(rng, [-2.4, -1.8, -1.2, -0.6, 0.4, 0.8, 1.4, 1.6, 2.2]), x = round(D.mu + z * D.sd, 3);
            return { clue: `${D.is} One of them has a z-score of $${z}$. Find its value.`, ...amount(x, ` ${D.unit}`), worked: `$x = ${D.mu} ${z > 0 ? '+' : '-'} ${Math.abs(z)} \\times ${D.sd} = ${x}$` };
        },
        function whichSubject(rng) {
            const [p, q] = rcFresh(rng, TESTS, 's12 normal subject'), A = test(rng), B = test(rng), who = pickName(rng), z1 = rc(rng, [-1.5, -1, -0.5, 0.5, 1, 1.5, 2]), z2 = rc(rng, [-1.5, -1, -0.5, 0.5, 1, 1.5, 2]), x = A.mu + z1 * A.sd, y = B.mu + z2 * B.sd;
            return z1 !== z2 && Number.isInteger(x) && Number.isInteger(y) && (x > y) !== (z1 > z2) ? { clue: `${who} scored ${n(x)} in ${p}, where the mean was ${n(A.mu)} and the standard deviation was ${n(A.sd)}, and ${n(y)} in ${q}, where the mean was ${n(B.mu)} and the standard deviation was ${n(B.sd)}. Which was the better result?`, ...say(z1 > z2 ? p : q), worked: `${p}: $z = ${zTex(x, A.mu, A.sd, z1)}$. ${q}: $z = ${zTex(y, B.mu, B.sd, z2)}$. ${z1 > z2 ? p : q} has the higher z-score` } : null;
        },
        function findSd(rng) {
            const D = data(rng, 'zsd'), z = rc(rng, [-2.5, -2, -1.5, 1.5, 2, 2.5]), x = D.at(z);
            return { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. A value of ${D.u(x)} has a z-score of $${z}$. Find the standard deviation.`, ...amount(D.sd, ` ${D.unit}`), worked: `$${z} = \\frac{${minus(x, D.mu)}}{\\sigma}$, so $\\sigma = \\frac{${round(x - D.mu, 2)}}{${z}} = ${D.sd}$` };
        },
        function findMean(rng) {
            const D = data(rng, 'zmean'), z = rc(rng, [-2.5, -2, -1.5, -0.5, 0.5, 1.5, 2, 2.5]), x = D.at(z);
            return { clue: `The ${D.what} are normally distributed with a standard deviation of ${D.u(D.sd)}. A value of ${D.u(x)} has a z-score of $${z}$. Find the mean.`, ...amount(D.mu, ` ${D.unit}`), worked: `$x = \\mu + z\\sigma$, so $\\mu = ${x} ${z > 0 ? '-' : '+'} ${Math.abs(z)} \\times ${D.sd} = ${D.mu}$` };
        },
        function unusual(rng) {
            const D = data(rng, 'zodd'), z = shuffled(rng, [rc(rng, [-3.2, 3.4, -3.6, 3.2]), rc(rng, [-1.4, -0.8]), rc(rng, [0.6, 1.2])]), odd = z.find(v => Math.abs(v) > 3), xs = z.map(v => D.at(v)), i = z.indexOf(odd);
            return { clue: `${D.is} Which of these is the most unusual: ${D.u(xs[0])}, ${D.u(xs[1])} or ${D.u(xs[2])}? Use z-scores.`, ...amount(xs[i], ` ${D.unit}`), worked: `The z-scores are $${z.map((v) => v).join('$, $')}$. $${odd}$ is the furthest from $0$, so $${xs[i]}$ is the most unusual` };
        },
        function gapInZ(rng) {
            const [a, b] = PEOPLE(rng), T = test(rng), z1 = rc(rng, [1, 1.5, 2, 2.5]), z2 = rc(rng, [-2, -1.5, -1, -0.5]), [p] = rcFresh(rng, TESTS, 's12 normal gap'), d = (z1 - z2) * T.sd;
            return { clue: `The marks in the ${p} test have a standard deviation of ${n(T.sd)}. ${a} has a z-score of $${z1}$ and ${b} has a z-score of $${z2}$. How many marks apart are they?`, ...amount(d, ' marks'), worked: `$${z1} - (${z2}) = ${z1 - z2}$ standard deviations. $${z1 - z2} \\times ${T.sd} = ${d}$` };
        },
    ],
    Hard: [
        function matchingMark(rng) {
            const [p, q] = rcFresh(rng, TESTS, 's12 normal match'), A = test(rng), B = test(rng), z = rc(rng, [-1.5, -0.5, 0.5, 1.5, 0.75, 1.25, 2]), x = A.mu + z * A.sd, y = B.mu + z * B.sd, who = pickName(rng);
            return A.mu !== B.mu && A.sd !== B.sd && Number.isInteger(x) && Number.isInteger(y) && y < 100 ? { clue: `The marks in two tests are normally distributed. ${p} has a mean of ${n(A.mu)} and a standard deviation of ${n(A.sd)}. ${q} has a mean of ${n(B.mu)} and a standard deviation of ${n(B.sd)}. ${who} scored ${n(x)} in ${p}. What mark in ${q} would be just as good?`, ...amount(y), worked: `${p}: $z = ${zTex(x, A.mu, A.sd, z)}$\nThe ${q} mark needs the same z-score\n$${B.mu} ${z > 0 ? '+' : '-'} ${Math.abs(z)} \\times ${B.sd} = ${y}$` } : null;
        },
        function twoZScores(rng) {
            const D = data(rng, 'ztwo'), a = rc(rng, [-2, -1.5, -1, -0.5]), b = rc(rng, [0.5, 1, 1.5, 2, 2.5]), x = D.at(a), y = D.at(b);
            return { clue: `The ${D.what} are normally distributed. A value of ${D.u(x)} has a z-score of $${a}$, and a value of ${D.u(y)} has a z-score of $${b}$. Find the mean and the standard deviation.`, ...say(`Mean ${D.u(D.mu)}, standard deviation ${D.u(D.sd)}`), worked: `$${y} - ${x} = ${round(y - x, 2)}$ is $${b} - (${a}) = ${b - a}$ standard deviations\n$\\sigma = ${round(y - x, 2)} \\div ${b - a} = ${D.sd}$\n$\\mu = ${y} - ${b} \\times ${D.sd} = ${D.mu}$` };
        },
        function rankThree(rng) {
            const S = shuffled(rng, rcFresh(rng, TESTS, 's12 normal rank').concat(rc(rng, ['Dutch', 'Law', 'Design']))), T = S.map(() => test(rng)), z = shuffled(rng, [-1.5, -1, -0.5, 0.5, 1, 1.5, 2]).slice(0, 3), x = T.map((t, i) => t.mu + z[i] * t.sd), best = z.indexOf(Math.max(...z)), who = pickName(rng);
            return x.every(Number.isInteger) && x.indexOf(Math.max(...x)) !== best ? { clue: `The table shows ${who}'s marks, with the mean and standard deviation of each class. Use z-scores to find ${who}'s best subject.`, ...say(S[best]), worked: S.map((s, i) => `${s}: $z = ${zTex(x[i], T[i].mu, T[i].sd, z[i])}$`).join('\n'), diagram: table(['Subject', 'Mark', 'Mean', 'Standard deviation'], S.map((s, i) => [s, String(x[i]), String(T[i].mu), String(T[i].sd)])) } : null;
        },
        function fasterIsBetter(rng) {
            const [a, b] = PEOPLE(rng), [p, q] = rcFresh(rng, [['a 5 km run', 'a 20 km ride'], ['a 400 m swim', 'a 10 km run'], ['a kayak race', 'a hill climb'], ['a rowing race', 'a skating race'], ['a ski race', 'a road race']], 's12 normal race'), A = { mu: ri(rng, 20, 45), sd: rc(rng, [2, 4]) }, B = { mu: ri(rng, 50, 80), sd: rc(rng, [5, 6, 8]) }, z1 = rc(rng, [-2.5, -2, -1.5, -1, -0.5]), z2 = rc(rng, [-2.5, -2, -1.5, -1, -0.5]), x = A.mu + z1 * A.sd, y = B.mu + z2 * B.sd;
            return z1 !== z2 ? { clue: `${a} finished ${p} in ${n(x)} minutes. The times had a mean of ${n(A.mu)} and a standard deviation of ${n(A.sd)}. ${b} finished ${q} in ${n(y)} minutes. The times had a mean of ${n(B.mu)} and a standard deviation of ${n(B.sd)}. Who did better, compared with the others in the event?`, ...say(z1 < z2 ? a : b), worked: `${a}: $z = ${zTex(x, A.mu, A.sd, z1)}$\n${b}: $z = ${zTex(y, B.mu, B.sd, z2)}$\nA lower time is better, and $${Math.min(z1, z2)} < ${Math.max(z1, z2)}$` } : null;
        },
        function markNeeded(rng) {
            const [p, q] = rcFresh(rng, TESTS, 's12 normal need'), A = test(rng), B = test(rng), z = rc(rng, [0.5, 1, 1.5, 0.75, 1.25]), x = A.mu + z * A.sd, v = B.mu + z * B.sd, y = Math.floor(v + 1e-9) + 1, who = pickName(rng);
            return Number.isInteger(x) && A.sd !== B.sd && y < 98 ? { clue: `In ${p}, the mean is ${n(A.mu)} and the standard deviation is ${n(A.sd)}. In ${q}, the mean is ${n(B.mu)} and the standard deviation is ${n(B.sd)}. ${who} scored ${n(x)} in ${p}. What is the lowest whole-number mark in ${q} that would be a better result?`, ...amount(y), worked: `${p}: $z = ${zTex(x, A.mu, A.sd, z)}$\nThe equal mark in ${q} is $${B.mu} + ${z} \\times ${B.sd} = ${v}$\nThe next whole number above $${v}$ is $${y}$` } : null;
        },
        function changedMean(rng) {
            const D = data(rng, 'zchange'), z = rc(rng, [1, 1.5, 2, 2.5]), add = round(D.sd * rc(rng, [0.5, 1]), 2), x = D.at(z), m = round(D.mu + add, 2), w = round((x - m) / D.sd, 2);
            return { clue: `The ${D.what} have a mean of ${D.u(D.mu)} and a standard deviation of ${D.u(D.sd)}. Then the mean rises by ${D.u(add)} and the standard deviation stays the same. By how much does the z-score of ${D.u(x)} fall?`, ...amount(round(z - w, 2)), worked: `Before: $z = ${zTex(x, D.mu, D.sd, z)}$\nAfter: $z = \\frac{${x} - ${m}}{${D.sd}} = ${w}$\n$${z} - ${w < 0 ? `(${w})` : w} = ${round(z - w, 2)}$` };
        },
    ],
};

// ── The 68–95–99.7 rule ─────────────────────────────────────────────────────────
const SPANS = [[-1, 2], [-2, 1], [-1, 3], [-3, 1], [-2, 3], [-3, 2], [1, 2], [-2, -1], [2, 3], [-3, -2], [0, 2], [-2, 0], [0, 3]];
/** A total that gives a whole number at v per cent. */
function whole(rng, v, lo = 200, hi = 6000) {
    const by = v * 100 % 100 === 0 ? 100 : v * 10 % 10 === 0 ? 200 : 2000, N = by * ri(rng, Math.ceil(lo / by), Math.ceil(hi / by));
    return Number.isInteger(round(N * v / 100, 6)) ? { N, k: round(N * v / 100, 2) } : null;
}
const RULE = {
    Easy: [
        function withinK(rng) {
            const D = data(rng, 'within'), k = rc(rng, [1, 2, 3]);
            return { clue: `${D.is} What percentage are between ${D.u(D.at(-k))} and ${D.u(D.at(k))}?`, ...pc(MIDDLE[k]), worked: `$${D.at(-k)}$ and $${D.at(k)}$ are ${zs(k)} from the mean, and $${MIDDLE[k]}$% of the data is between them` };
        },
        function fromRuleCurve(rng) {
            const D = data(rng, 'curve'), k = rc(rng, [1, 2, 3]);
            return { clue: `The curve shows the ${D.what}, in ${D.unit}. The marks are one standard deviation apart. What percentage of the data is in the shaded part?`, ...pc(MIDDLE[k]), worked: `It covers ${zs(k)} on each side of the mean, so it holds $${MIDDLE[k]}$%`, diagram: curve(D, { shade: [{ from: D.at(-k), to: D.at(k), label: '?' }] }) };
        },
        function halfOfMiddle(rng) {
            const k = rc(rng, [1, 2, 3]), up = rng() < 0.5, what = rcFresh(rng, ['z-scores', 'scores', 'values', 'measurements'], 's12 normal halfmid');
            return { clue: `In a normal distribution, what percentage of ${what} have $z$ between ${up ? `$0$ and $${k}$` : `$-${k}$ and $0$`}?`, ...pc(MIDDLE[k] / 2), worked: `$${MIDDLE[k]}$% are between $-${k}$ and $${k}$, and the curve is symmetrical. $${MIDDLE[k]} \\div 2 = ${MIDDLE[k] / 2}$` };
        },
        function outsideK(rng) {
            const k = rc(rng, [1, 2, 3]), what = rcFresh(rng, ['students’ marks', 'babies’ masses', 'race times', 'plant heights', 'bus journey times'].map(s => s.replace(/’/g, "'")), 's12 normal outside');
            return { clue: `A set of ${what} is normally distributed. What percentage are more than ${zs(k)} away from the mean?`, ...pc(round(100 - MIDDLE[k], 1)), worked: `$${MIDDLE[k]}$% are within ${zs(k)}. $100 - ${MIDDLE[k]} = ${round(100 - MIDDLE[k], 1)}$` };
        },
        function whichInterval(rng) {
            const D = data(rng, 'interval'), k = rc(rng, [1, 2, 3]);
            return { clue: `${D.is} Between which two values, the same distance from the mean, are $${MIDDLE[k]}$% of them?`, ...say(`${D.u(D.at(-k))} and ${D.u(D.at(k))}`), worked: `$${MIDDLE[k]}$% are within ${zs(k)}: $${D.mu} - ${k} \\times ${D.sd} = ${D.at(-k)}$ and $${D.mu} + ${k} \\times ${D.sd} = ${D.at(k)}$` };
        },
        function howManyWithin(rng) {
            const D = data(rng, 'inmany'), k = rc(rng, [1, 2]), W = whole(rng, MIDDLE[k], 100, 3000);
            return W ? { clue: `${D.is} Out of ${n(W.N)}, how many would you expect to be between ${D.u(D.at(-k))} and ${D.u(D.at(k))}?`, ...amount(W.k), worked: `These are ${zs(k)} from the mean, so $${MIDDLE[k]}$% are between them. $${MIDDLE[k] / 100} \\times ${W.N} = ${W.k}$` } : null;
        },
        function whichRule(rng) {
            const k = rc(rng, [1, 2, 3]), what = rcFresh(rng, ['data', 'scores', 'results'], 's12 normal which');
            return { clue: `About $${MIDDLE[k]}$% of normally distributed ${what} are within how many standard deviations of the mean?`, ...amount(k), worked: `The rule is $68$% within $1$, $95$% within $2$ and $99.7$% within $3$, so the answer is $${k}$` };
        },
    ],
    Medium: [
        function oneTail(rng) {
            const D = data(rng, 'tail'), k = rc(rng, [1, 2, 3]), up = rng() < 0.5, T = tail(k);
            return { clue: `${D.is} What percentage are ${up ? 'more' : 'less'} than ${D.u(D.at(up ? k : -k))}?`, ...pc(T.v), worked: `$z = ${up ? k : -k}$. $${MIDDLE[k]}$% are within ${zs(k)}, and half of the rest is in each tail: $${T.tex}$` };
        },
        function betweenTwo(rng) {
            const D = data(rng, 'between'), [a, b] = rc(rng, SPANS), R = rule(a, b);
            return { clue: `${D.is} What percentage are between ${D.u(D.at(a))} and ${D.u(D.at(b))}?`, ...pc(R.v), worked: `The z-scores are $${a}$ and $${b}$. ${R.tex.includes('+') ? `$${R.tex}$` : `$(${MIDDLE[Math.max(Math.abs(a), Math.abs(b))]} - ${MIDDLE[Math.min(Math.abs(a), Math.abs(b))]}) \\div 2 = ${R.v}$`}` };
        },
        function betweenZ(rng) {
            const [a, b] = rc(rng, SPANS), R = rule(a, b), what = rcFresh(rng, ['a score', 'a value', 'a measurement'], 's12 normal pick'), chance = round(R.v / 100, 4);
            return { clue: `Using the empirical rule (68–95–99.7), find the probability that ${what} chosen at random from a normal distribution has a z-score between $${a}$ and $${b}$, as a decimal.`, ...amount(chance), worked: `$${R.tex}$${R.tex.includes('+') ? '' : ' is the percentage in this strip'}. $${R.v} \\div 100 = ${chance}$`, diagram: curve(null, { shade: [{ from: a, to: b }] }) };
        },
        function shadedCurve(rng) {
            const D = data(rng, 'shaded'), k = rc(rng, [-2, -1, 1, 2]), R = rule(k, null), T = tail(Math.abs(k));
            return { clue: `This normal curve shows the ${D.what}, in ${D.unit}. The marks are one standard deviation apart. Find the percentage in the shaded part.`, ...pc(R.v), worked: k > 0 ? `More than ${zs(k)} above the mean: $${T.tex}$` : `Below $${D.at(k)}$: $${T.tex}$. $100 - ${T.v} = ${R.v}$`, diagram: curve(D, { shade: [{ from: D.at(k), label: '?' }] }) };
        },
        function howManyTail(rng) {
            const D = data(rng, 'tailmany'), k = rc(rng, [1, 2]), up = rng() < 0.5, T = tail(k), W = whole(rng, T.v);
            return W ? { clue: `${D.is} In a group of ${n(W.N)}, how many would you expect to be ${up ? 'more' : 'less'} than ${D.u(D.at(up ? k : -k))}?`, ...amount(W.k), worked: `$z = ${up ? k : -k}$, so $${T.tex}$%. $${round(T.v / 100, 4)} \\times ${W.N} = ${W.k}$` } : null;
        },
        function belowValue(rng) {
            const D = data(rng, 'below'), k = rc(rng, [1, 2, 3]), T = tail(k);
            return { clue: `${D.is} Find the probability that one chosen at random is less than ${D.u(D.at(k))}, as a percentage.`, ...pc(round(100 - T.v, 2)), worked: `$z = ${k}$. Above it: $${T.tex}$. $100 - ${T.v} = ${round(100 - T.v, 2)}$` };
        },
        function isItLikely(rng) {
            const D = data(rng, 'likely'), [p, a, b] = rc(rng, [[1, 1, 2], [0, 2, 3], [1, -1, 3], [0, 3, 1]]), A = rule(...(a === 3 ? [3, null] : [a, a + 1])), B = rule(...(b === 3 ? [3, null] : [b, b + 1])), t = (z) => (z === 3 ? `more than ${D.u(D.at(3))}` : `between ${D.u(D.at(z))} and ${D.u(D.at(z + 1))}`);
            return p < 2 ? { clue: `${D.is} Which is more likely for one chosen at random: a value ${t(a)}, or a value ${t(b)}?`, ...say(`A value ${t(A.v > B.v ? a : b)}`), worked: `The two percentages are $${A.v}$% and $${B.v}$%, and $${Math.max(A.v, B.v)} > ${Math.min(A.v, B.v)}$` } : null;
        },
    ],
    Hard: [
        function sdFromPercent(rng) {
            const D = data(rng, 'psd'), k = rc(rng, [1, 2]), up = rng() < 0.5, T = tail(k), x = D.at(up ? k : -k);
            return { clue: `The ${D.what} are normally distributed with a mean of ${D.u(D.mu)}. If ${n(T.v)}% are ${up ? 'more' : 'less'} than ${D.u(x)}, find the standard deviation.`, ...amount(D.sd, ` ${D.unit}`), worked: `$${T.v}$% in one tail means $${100 - 2 * T.v}$% are in the middle\nSo $${x}$ is ${zs(k)} ${up ? 'above' : 'below'} the mean\n$\\sigma = (${up ? `${x} - ${D.mu}` : `${D.mu} - ${x}`}) \\div ${k} = ${D.sd}$` };
        },
        function meanFromPercent(rng) {
            const D = data(rng, 'pmean'), k = rc(rng, [1, 2]), up = rng() < 0.5, T = tail(k), x = D.at(up ? k : -k);
            return { clue: `The ${D.what} are normally distributed with a standard deviation of ${D.u(D.sd)}. If ${n(T.v)}% are ${up ? 'more' : 'less'} than ${D.u(x)}, find the mean.`, ...amount(D.mu, ` ${D.unit}`), worked: `$${T.v}$% in one tail means $${100 - 2 * T.v}$% are in the middle\nSo $z = ${up ? k : -k}$ at $${x}$\n$\\mu = ${x} ${up ? '-' : '+'} ${k} \\times ${D.sd} = ${D.mu}$` };
        },
        function rejected(rng) {
            const [what, unit, mu, sds] = rcFresh(rng, [['bolts', 'mm', [40, 50, 60, 80], [0.2, 0.5]], ['bags of rice', 'g', [500, 1000, 2000], [5, 10]], ['bottles', 'mL', [375, 600, 750], [3, 4]], ['tiles', 'mm', [100, 200, 300], [0.5, 1]], ['tablets', 'mg', [250, 400, 500], [2, 5]]], 's12 normal reject'), m = rc(rng, mu), s = rc(rng, sds), [a, b] = rc(rng, [[-2, 1], [-1, 2], [-3, 2], [-2, 3], [-2, 2], [-1, 3]]), R = rule(a, b), out = round(100 - R.v, 2), W = whole(rng, out, 2000, 9000), at = (z) => round(m + z * s, 2);
            return W ? { clue: `A machine makes ${what} with a mean size of ${n(m)} ${unit} and a standard deviation of ${n(s)} ${unit}, normally distributed. Any less than ${n(at(a))} ${unit} or more than ${n(at(b))} ${unit} are rejected. How many of ${n(W.N)} ${what} should be rejected?`, ...amount(W.k), worked: `The limits are at $z = ${a}$ and $z = ${b}$\nKept: $${R.tex}$%, so rejected: $100 - ${R.v} = ${out}$%\n$${round(out / 100, 4)} \\times ${W.N} = ${W.k}$` } : null;
        },
        function groupSize(rng) {
            const D = data(rng, 'psize'), k = rc(rng, [1, 2]), T = tail(k), W = whole(rng, T.v, 400, 8000), up = rng() < 0.5;
            return W ? { clue: `${D.is} In one group, ${n(W.k)} are ${up ? 'more' : 'less'} than ${D.u(D.at(up ? k : -k))}. About how many are in the whole group?`, ...amount(W.N), worked: `$${D.at(up ? k : -k)}$ is at $z = ${up ? k : -k}$\nThe tail holds $${T.tex}$%\n$${W.k} \\div ${round(T.v / 100, 4)} = ${W.N}$` } : null;
        },
        function twoFactories(rng) {
            const what = rcFresh(rng, [['batteries', 'hours'], ['tyres', 'months'], ['candles', 'hours'], ['light globes', 'days'], ['filters', 'weeks']], 's12 normal two'), x = 10 * ri(rng, 6, 30), [k, j] = shuffled(rng, [1, 2, 3]).slice(0, 2), s = rc(rng, [4, 5, 10]), t = rc(rng, [3, 6, 8]), A = x + k * s, B = x + j * t, P = tail(k), Q = tail(j);
            return A !== B && (A > B) !== (k > j) ? { clue: `Two brands of ${what[0]} have lives that are normally distributed. Brand A has a mean of ${n(A)} ${what[1]} and a standard deviation of ${n(s)} ${what[1]}. Brand B has a mean of ${n(B)} ${what[1]} and a standard deviation of ${n(t)} ${what[1]}. Which brand has fewer that last less than ${n(x)} ${what[1]}?`, ...say(`Brand ${k > j ? 'A' : 'B'}, $${Math.min(P.v, Q.v)}$% against $${Math.max(P.v, Q.v)}$%`), worked: `A: $z = ${zTex(x, A, s, -k)}$, so $${P.v}$% are below\nB: $z = ${zTex(x, B, t, -j)}$, so $${Q.v}$% are below\n$${Math.min(P.v, Q.v)} < ${Math.max(P.v, Q.v)}$` } : null;
        },
        function believable(rng) {
            const [who, thing, unit, lo] = rcFresh(rng, [['A baker', 'loaf', 'g', 650], ['A café', 'cup of coffee', 'mL', 220], ['A farmer', 'melon', 'g', 1800], ['A dairy', 'block of cheese', 'g', 500], ['A mill', 'bag of flour', 'g', 1000]], 's12 normal claim'), mu = lo + 10 * ri(rng, 0, 9), s = rc(rng, [5, 8, 10, 12]), z = rc(rng, [-4, -3.5, 3.5, 4, -1, 1, -1.5, 1.5]), x = mu + z * s, rare = Math.abs(z) > 3;
            return { clue: `${who} says that each ${thing} has a mean of ${n(mu)} ${unit}, with a standard deviation of ${n(s)} ${unit}, normally distributed. One chosen at random is ${n(x)} ${unit}. Use the z-score to decide if this makes the claim hard to believe.`, ...say(rare ? `Yes, $z = ${z}$ is very unlikely` : `No, $z = ${z}$ is quite usual`), worked: `$z = ${zTex(x, mu, s, z)}$\n${rare ? '$99.7$% are within 3 standard deviations, so fewer than $0.3$% are this far away' : '$95$% are within 2 standard deviations, and this is one of them'}\n${rare ? 'It is very unlikely to happen by chance, so the claim is hard to believe' : 'It could easily happen by chance'}` };
        },
        function bothChosen(rng) {
            const D = data(rng, 'pair'), k = rc(rng, [1, 2]), T = tail(k), up = rng() < 0.5, v = round((T.v / 100) ** 2, 8);
            return { clue: `${D.is} Two are chosen at random from a very large group. Find the probability that both are ${up ? 'more' : 'less'} than ${D.u(D.at(up ? k : -k))}.`, ...amount(v), worked: `$z = ${up ? k : -k}$, and the tail holds $${T.tex}$%\nAs a decimal, this is $${round(T.v / 100, 4)}$\n$${round(T.v / 100, 4)} \\times ${round(T.v / 100, 4)} = ${v}$` };
        },
        function dailyTime(rng) {
            const who = pickName(rng), mu = ri(rng, 22, 48), s = rc(rng, [2, 3, 4, 5]), k = rc(rng, [1, 2]), T = tail(k), h = rc(rng, [8, 9]), v = mu + k * s, lab = (m) => `${h - (m > 0 ? 1 : 0)}:${String((60 - m) % 60).padStart(2, '0')} am`;
            return v < 60 ? { clue: `${who}'s trip to work takes a mean of ${n(mu)} minutes with a standard deviation of ${n(s)} minutes, normally distributed. ${who} wants to be late, after ${h}:00 am, on only ${n(T.v)}% of days. What is the latest time to leave?`, ...say(lab(v)), worked: `$${T.v}$% in the top tail means ${zs(k)} above the mean\nAllow $${mu} + ${k} \\times ${s} = ${v}$ minutes\n$${v}$ minutes before ${h}:00 am is ${lab(v)}` } : null;
        },
    ],
};
export const NORMAL_2 = { features: FEATURES, z: Z, rule: RULE };
