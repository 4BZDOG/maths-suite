// generators/topics/senior/std12Bivariate.js — Year 12 Standard 1 and 2, Bivariate data analysis
// (MST-12-S1-06, MST-12-S2-08). Both courses share the variables, scatter plots and lines fitted by eye;
// Standard 2 adds the equation of a line from its graph, Pearson's r and the least-squares line.
//   Easy   — name it, or read it from the plot
//   Medium — describe an association, predict from a line, say what a gradient means
//   Hard   — judge a prediction or a claim, complete a plot, use the calculator

import { mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, cashAnswer, eq, merged, n, onEdge, only, say, shown, step, table, readOff, unitIn } from '../../shared/senior.js';
import { meanOf, times } from '../../shared/summary.js';
import { gridTrend, plus, said, where } from '../../shared/trends.js';
import { leastSquares } from '../../../core/distributions.js';
import { fourChoices } from '../../../core/choices.js';

// ── Data ────────────────────────────────────────────────────────────────────────
// [what is measured on each, independent, dependent, direction, the reason the first drives the second]
const PAIRS = [
    ['A gardener', 'the amount of water given to a plant', 'the height of the plant', 1],
    ['A coach', 'the number of hours an athlete trains', 'the athlete\'s time for a race', -1],
    ['A café owner', 'the temperature at noon', 'the number of iced drinks sold', 1],
    ['A driver', 'the speed of a car', 'the distance it takes to stop', 1],
    ['A teacher', 'the number of lessons a student misses', 'the student\'s final mark', -1],
    ['A farmer', 'the amount of fertiliser used', 'the mass of the crop', 1],
    ['A shop owner', 'the price of a jacket', 'the number of jackets sold', -1],
    ['A nurse', 'the size of a dose of medicine', 'the time a headache lasts', -1],
];
const BOTH_RISE = [
    ['ice-cream sales and the number of sunburn cases', 'Hot, sunny weather raises both'],
    ['the shoe size and the reading level of primary students', 'Both rise with the age of the student'],
    ['the number of fire engines sent to a fire and the damage done', 'Larger fires need more engines and do more damage'],
    ['umbrella sales and the number of car accidents', 'Rain raises both'],
    ['the number of schools and the number of car thefts in a town', 'Larger towns have more of both'],
    ['the sales of sunglasses and of cold drinks', 'Hot, sunny weather raises both'],
];
const ONE_OR_TWO = [
    ['the heights of the students in a class', false], ['the height and the arm span of each student in a class', true],
    ['the number of pets in each home in a street', false], ['the age and the price of each car in a yard', true],
    ['the daily rainfall in a town for a month', false], ['the temperature and the power used in a town each day', true],
    ['the marks of a class in one test', false], ['the marks of each student in Mathematics and in Science', true],
    ['the masses of the parcels on a truck', false], ['the mass of each parcel and the cost of posting it', true],
];
// [x, y, direction, where x starts and the size of its step, the same for y]: ten steps along each axis
const AXES = [
    ['Height (cm)', 'Arm span (cm)', 1, [140, 5], [140, 5]], ['Temperature (°C)', 'Cold drinks sold', 1, [15, 2], [0, 10]], ['Hours of sleep', 'Reaction time (ms)', -1, [0, 1], [200, 20]], ['Age of laptop (years)', 'Battery life (h)', -1, [0, 1], [0, 1]],
    ['Rainfall (mm)', 'Umbrellas sold', 1, [0, 5], [0, 10]], ['Distance walked (km)', 'Energy left (%)', -1, [0, 2], [0, 10]], ['House size (squares)', 'Power bill ($)', 1, [10, 2], [100, 50]], ['Price ($)', 'Number sold', -1, [0, 5], [0, 10]],
];
const STRENGTH = { strong: [0.93, 0.985], moderate: [0.62, 0.76], weak: [0.25, 0.4] };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** Ten points or so on a 10 by 10 grid whose r is in the band of `strength`. */
function cloud(rng, strength, dir, count = ri(rng, 9, 11)) {
    const [lo, hi] = STRENGTH[strength], noise = { strong: 1.6, moderate: 5, weak: 8 }[strength];
    for (let i = 0; i < 400; i++) {
        const pts = times(count, () => { const x = ri(rng, 2, 19) / 2, y = Math.round(2 * (dir > 0 ? x : 10 - x) + (rng() - 0.5) * 2 * noise) / 2; return [x, y]; });
        if (pts.some(([, y]) => y < 0.5 || y > 9.5) || pts.some((p, j) => pts.slice(j + 1).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1))) continue;   // no two dots touch
        const { r } = leastSquares(pts), size = Math.abs(r);
        if (Math.sign(r) === dir && size >= lo && size <= hi) return { pts, r };
    }
    return null;
}
const bow = (rng, up) => times(9, i => { const x = 1 + i, y = up ? 9 - (x - 5) ** 2 * 0.45 : 1 + (x - 5) ** 2 * 0.45; return [x, Math.max(0.5, Math.min(9.5, Math.round(2 * (y + (rng() - 0.5) * 0.8)) / 2))]; });
/** The unit on an axis of a trend's plot. */
const unitOf = (g, axis) => unitIn(g.plot()[`${axis}Title`]);
const plot = (pts, more = {}) => ({ type: 'scatter', essential: true, pts, xMax: 10, yMax: 10, xStep: 1, yStep: 1, xTitle: 'x', yTitle: 'y', ...more });
/** The plot of a named pair, on axes that suit it. `on` places a point of the 10 by 10 grid on them. */
function named(rng, strength, key) {
    const [x, y, dir, [x0, xs], [y0, ys]] = rcFresh(rng, AXES, `s12 axes ${key}`), c = cloud(rng, strength, dir), on = ([p, q]) => [x0 + xs * p, y0 + ys * q];
    return c && { x, y, dir, c, on, diagram: plot(c.pts.map(on), { xMin: x0, yMin: y0, xMax: x0 + 10 * xs, yMax: y0 + 10 * ys, xStep: xs, yStep: ys, xTitle: x, yTitle: y }) };
}
const dirWord = (d) => (d > 0 ? 'positive' : 'negative');

// ── Variables ───────────────────────────────────────────────────────────────────
const VARIABLES = {
    Easy: [
        function oneOrTwo(rng) {
            const [text, two] = rcFresh(rng, ONE_OR_TWO, 's12 onetwo');
            return { clue: `A survey records ${text}. Is this one-variable data or bivariate data?`, ...say(two ? 'Bivariate data' : 'One-variable data'), worked: two ? 'Two things are recorded about each one, so the data is bivariate' : 'Only one thing is recorded about each one' };
        },
        function independent(rng) {
            const [who, x, y] = rcFresh(rng, PAIRS, 's12 pairs'), ask = rng() < 0.5;
            return { clue: `${who} studies whether ${x} affects ${y}. Which is the ${ask ? 'independent' : 'dependent'} variable?`, ...say(cap(ask ? x : y)), worked: ask ? 'The independent variable is the one that may cause the change' : 'The dependent variable is the one that may respond to the change' };
        },
        function axis(rng) {
            const [who, x, y] = rcFresh(rng, PAIRS, 's12 pairs'), ask = rng() < 0.5;
            return { clue: `${who} plots ${x} against ${y} to see whether the first affects the second. Which variable goes on the ${ask ? 'horizontal' : 'vertical'} axis?`, ...say(cap(ask ? x : y)), worked: `The ${ask ? 'independent variable goes on the horizontal' : 'dependent variable goes on the vertical'} axis` };
        },
        function bestDisplay(rng) {
            const [, x, y] = rcFresh(rng, PAIRS, 's12 pairs');
            return { ...mcq(rng, `Which display is best for showing how ${x} relates to ${y}?`, ['A scatter plot', 'A dot plot', 'A histogram', 'A sector graph']), worked: 'The data has two numerical variables, so each pair is one point on a scatter plot' };
        },
        function whichBivariate(rng) {
            const [right, ...rest] = [rcFresh(rng, ONE_OR_TWO.filter(o => o[1]), 's12 two'), ...shuffled(rng, ONE_OR_TWO.filter(o => !o[1]))];
            return { ...mcq(rng, 'Which of these is bivariate data?', [right, ...rest.slice(0, 3)].map(o => cap(o[0]))), worked: 'Bivariate data records two variables for each person or thing' };
        },
        function pairsCount(rng) {
            const p = ri(rng, 12, 45), who = rc(rng, ['students', 'cars', 'houses', 'plants']);
            return { clue: `Two measurements are recorded for each of ${n(p)} ${who}. How many points will the scatter plot have?`, ...amount(p), worked: `Each pair of measurements is one point, so there are $${p}$` };
        },
    ],
    Medium: [
        function pickDependent(rng) {
            const [who, x, y] = rcFresh(rng, PAIRS, 's12 pairs');
            return { ...mcq(rng, `${who} thinks that ${x} affects ${y}. Which statement is correct?`, [`${cap(y)} is the dependent variable`, `${cap(x)} is the dependent variable`, 'Both variables are independent', 'The data has only one variable']), worked: `${cap(y)} may respond to ${x}, so it is the dependent variable` };
        },
        function causalOrNot(rng) {
            const good = rng() < 0.5, [text, why] = good ? [null, null] : rcFresh(rng, BOTH_RISE, 's12 rise'), p = rcFresh(rng, PAIRS, 's12 pairs');
            return { clue: good ? `${cap(p[1])} and ${p[2]} have a strong association. Is it reasonable to say that one causes the other?` : `There is a strong association between ${text}. Does one cause the other?`, ...say(good ? 'Yes' : 'No'), worked: good ? `A change in ${p[1]} can directly change ${p[2]}` : `${why}, so the link is not a cause` };
        },
        function thirdThing(rng) {
            const [text, why] = rcFresh(rng, BOTH_RISE, 's12 rise');
            return { ...mcq(rng, `There is a strong positive association between ${text}. What is the best explanation?`, [why, 'The first causes the second', 'The second causes the first', 'The two have nothing in common']), worked: `${why}. An association does not prove a cause` };
        },
        function expectDirection(rng) {
            const [, x, y, d] = rcFresh(rng, PAIRS, 's12 pairs');
            return { clue: `Would you expect a positive or a negative association between ${x} and ${y}?`, ...say(cap(dirWord(d))), worked: `As the first increases, the second usually ${d > 0 ? 'increases' : 'decreases'}` };
        },
        function swapAxes(rng) {
            const [who, x, y] = rcFresh(rng, PAIRS, 's12 pairs');
            return { clue: `${who} wants to predict ${y} from ${x}, but puts ${y} on the horizontal axis. What should be changed?`, ...say('Swap the two axes'), worked: `The variable used to predict is independent, so ${x} goes on the horizontal axis` };
        },
    ],
    Hard: [
        function headline(rng) {
            const [text, why] = rcFresh(rng, BOTH_RISE, 's12 rise');
            return { clue: `A report finds a strong association between ${text}. It says that one causes the other. Explain why this is not justified.`, ...say(why), worked: `An association shows only that two things change together\n${why}\nThat third factor explains the link without either one causing the other` };
        },
        function betterTest(rng) {
            const [who, x, y] = rcFresh(rng, [PAIRS[0], PAIRS[1], PAIRS[3], PAIRS[5]], 's12 test');
            return { ...mcq(rng, `${who} wants strong evidence that ${x} causes a change in ${y}. What is the best plan?`, ['Change only the first variable and keep other conditions the same', 'Collect one more pair of values', 'Swap the axes of the scatter plot', 'Use only the values that fit the pattern']), worked: 'If other conditions stay the same, they can\'t explain the change\nThe first variable is then the likely cause' };
        },
        function whichCausal(rng) {
            const p = rcFresh(rng, PAIRS, 's12 pairs'), others = shuffled(rng, BOTH_RISE).slice(0, 3);
            return { ...mcq(rng, 'All four pairs have a strong association. In which pair is a cause the most likely explanation?', [cap(`${p[1]} and ${p[2]}`), ...others.map(o => cap(o[0]))]), worked: `${cap(p[1])} can act directly on ${p[2]}\nIn the other pairs, something else changes both` };
        },
        function smallSample(rng) {
            const who = pickName(rng), k = ri(rng, 3, 5), [, x, y] = rcFresh(rng, PAIRS, 's12 pairs');
            return { ...mcq(rng, `${who} records ${x} and ${y} only ${n(k)} times and sees a strong pattern. Why should ${who} be careful?`, [`So few points can line up by chance`, 'Bivariate data needs three variables', 'A strong pattern is always a cause', 'The points must form a curve']), worked: `With only $${k}$ points, a pattern can happen by chance\nMore data would show whether it lasts` };
        },
        function reverse(rng) {
            const c = rcFresh(rng, [['Towns with more police have more crime', 'More crime can lead a town to hire more police'], ['People who use more pain relief have more pain', 'More pain leads people to use more pain relief'], ['Students who get more tutoring have lower marks', 'Lower marks can lead students to get tutoring'], ['Homes with more smoke alarms have had more fires', 'People often add alarms after a fire'], ['Suburbs with more speed cameras have more accidents', 'Cameras are placed where accidents happen']], 's12 reverse');
            return { clue: `A study finds: "${c[0]}." Someone says that the first thing causes the second. Give another explanation.`, ...say(c[1]), worked: `The cause may run the other way\n${c[1]}` };
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const VARIABLES_MORE = {
    Medium: [
        function pointMeans(rng) {
            const [who, x, y] = rcFresh(rng, PAIRS, 's12 pairs');
            return { ...mcq(rng, `${who} records ${x} and ${y} for each case, then plots a scatter plot. What does each point on the plot show?`, ['One pair of values, one from each variable', 'The average of all the values', 'The value of one variable only', 'How often one value occurs']), worked: 'Each point is placed by the two values recorded for one case, one on each axis' };
        },
    ],
    Hard: [
        function twoColumns(rng) {
            const who = pickName(rng), k = ri(rng, 8, 30);
            return { ...mcq(rng, `${who} says that a table with two columns must be one-variable data, because each column is a list of numbers. The table records two values for each of ${n(k)} cases. Which reply is correct?`, [`${who} is wrong: each case has two values`, `${who} is right: each column is one-variable data`, `${who} is right: a table holds only one variable`, 'The data has no variables, only counts']), worked: `Each row gives two values for the same case\nSo the data is bivariate, and ${who} is wrong` };
        },
    ],
};

// ── Scatter plots and association ───────────────────────────────────────────────
const SCATTER = {
    Easy: [
        function direction(rng) {
            const s = named(rng, rc(rng, ['strong', 'moderate']), 'dir');
            return s && { clue: 'Is the association positive or negative?', ...say(cap(dirWord(s.dir))), worked: `As the values on the horizontal axis increase, the others tend to ${s.dir > 0 ? 'increase' : 'decrease'}`, diagram: s.diagram };
        },
        function form(rng) {
            const line = rng() < 0.5, c = line ? cloud(rng, 'strong', rc(rng, [1, -1])) : { pts: bow(rng, rng() < 0.5) };
            return c && { clue: 'Is the association linear or non-linear?', ...say(line ? 'Linear' : 'Non-linear'), worked: line ? 'The points lie close to a straight line' : 'The points follow a curve, not a straight line', diagram: plot(c.pts) };
        },
        function howMany(rng) {
            const s = named(rng, 'strong', 'count');
            return s && { clue: 'How many pairs of data values does the scatter plot show?', ...amount(s.c.pts.length), worked: `Each point is one pair, and there are $${s.c.pts.length}$ points`, diagram: s.diagram };
        },
        function readPoint(rng) {
            const g = gridTrend(rng), p = g && g.pts.filter(([x, y]) => Number.isInteger(y / g.row) && g.pts.filter(q => q[0] === x).length === 1);
            if (!p?.length) return null;
            const [x, y] = rc(rng, p);
            return { clue: `The scatter plot shows data about ${g.T.who}. Read the value on the vertical axis for the point at ${n(x)} on the horizontal axis.`, ...readOff(y, g.plot().yTitle), worked: `Go up from $${x}$ to the point, then across to $${y}$`, diagram: g.plot(false) };
        },
        function fromWords(rng) {
            const [, x, y, d] = rcFresh(rng, PAIRS, 's12 pairs');
            return { clue: `As ${x} increases, ${y} tends to ${d > 0 ? 'increase' : 'decrease'}. What is the direction of this association?`, ...say(cap(dirWord(d))), worked: d > 0 ? 'Both variables increase together, so it is positive' : 'One variable decreases as the other increases, so it is negative' };
        },
        function outlier(rng) {
            const c = cloud(rng, 'strong', 1, 9);
            if (!c) return null;
            const x = rc(rng, [2, 3, 7, 8]), p = [x, x < 5 ? 8 : 2];
            if (c.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.5 || q.join() === p.join())) return null;
            return { clue: 'One point does not fit the pattern. Write its coordinates.', answer: `(${p})`, answerDisplay: `$(${p[0]}, ${p[1]})$`, worked: `The other points lie close to a line. The point $(${p[0]}, ${p[1]})$ is far from it`, diagram: plot([...c.pts, p]) };
        },
    ],
    Medium: [
        function describe(rng) {
            const st = rc(rng, ['strong', 'moderate', 'weak']), s = named(rng, st, 'desc');
            return s && { ...mcq(rng, 'Which describes the association best?', [[st, s.dir], [st, -s.dir], [st === 'strong' ? 'weak' : 'strong', s.dir], [st === 'strong' ? 'weak' : 'strong', -s.dir]].map(([a, d]) => `${cap(a)} and ${dirWord(d)}`)), worked: `The points go ${s.dir > 0 ? 'up' : 'down'} from left to right and lie ${{ strong: 'close to', moderate: 'loosely around', weak: 'widely spread about' }[st]} a line`, diagram: s.diagram };
        },
        function pickPlot(rng) {
            const st = rc(rng, ['strong', 'weak']), d = rc(rng, [1, -1]), other = st === 'strong' ? 'weak' : 'strong';
            const all = [[st, d], [st, -d], [other, d], [other, -d]].map(([a, b]) => cloud(rng, a, b));
            if (all.some(c => !c)) return null;
            const { diagram, answer } = fourChoices(rng, ...(([a, ...b]) => [a, b])(all.map(c => plot(c.pts, { xStep: 2, yStep: 2 }))));
            return { clue: `Which scatter plot shows a ${st} ${dirWord(d)} linear association?`, ...say(answer), worked: `In plot ${answer}, the points go ${d > 0 ? 'up' : 'down'} from left to right and ${st === 'strong' ? 'lie close to a line' : 'are widely spread'}`, diagram };
        },
        function sayIt(rng) {
            const s = named(rng, rc(rng, ['strong', 'moderate']), 'say');
            return s && { clue: `Copy and complete: "As ${s.x.replace(/ \(.*/, '').toLowerCase()} increases, ${s.y.replace(/ \(.*/, '').toLowerCase()} tends to ___."`, ...say(s.dir > 0 ? 'Increase' : 'Decrease'), worked: `The points go ${s.dir > 0 ? 'up' : 'down'} from left to right`, diagram: s.diagram };
        },
        function stronger(rng) {
            const a = cloud(rng, 'strong', rc(rng, [1, -1])), b = cloud(rng, 'weak', rc(rng, [1, -1]));
            if (!a || !b) return null;
            const c = cloud(rng, 'moderate', 1), d = cloud(rng, 'moderate', -1);
            if (!c || !d) return null;
            const { diagram, answer } = fourChoices(rng, plot(a.pts, { xStep: 2, yStep: 2 }), [b, c, d].map(k => plot(k.pts, { xStep: 2, yStep: 2 })));
            return { clue: 'Which scatter plot shows the strongest linear association?', ...say(answer), worked: `The points in plot ${answer} lie closest to a straight line. The direction does not matter`, diagram };
        },
        function plotPoints(rng) {
            const g = gridTrend(rng, { n: 5 });
            if (!g) return null;
            const pts = g.pts.map(([x, y]) => [x, Math.round(y)]), list = pts.map(p => `$(${p.join(', ')})$`).join(', ');
            return { clue: `Plot these points on the axes: ${list}. Is the association positive or negative?`, ...say(g.m > 0 ? 'Positive' : 'Negative'), worked: `The points go ${g.m > 0 ? 'up' : 'down'} from left to right`, diagram: { ...g.plot(false), pts: [] }, answerDiagram: { ...g.plot(false), pts } };
        },
    ],
    Hard: [
        function describeFull(rng) {
            const st = rc(rng, ['strong', 'weak']), s = named(rng, st, 'full');
            const bare = (t) => t.replace(/ \(.*/, '').toLowerCase();
            return s && { clue: `The scatter plot compares ${bare(s.x)} and ${bare(s.y)}. Describe the association by its form, direction and strength.`, ...say(`Linear, ${dirWord(s.dir)} and ${st}`), worked: `Form: the points follow a straight line, not a curve\nDirection: they go ${s.dir > 0 ? 'up' : 'down'} from left to right\nStrength: they are ${st === 'strong' ? 'close to the line' : 'widely spread'}`, diagram: s.diagram };
        },
        function dropOutlier(rng) {
            const d = rc(rng, [1, -1]), c = cloud(rng, 'strong', d, 9);
            if (!c) return null;
            const p = d > 0 ? [9, 1] : [9, 9], r = leastSquares([...c.pts, p]).r;
            if (c.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 3) || Math.abs(r) > 0.75) return null;
            return { clue: `The point $(${p.join(', ')})$ was a recording mistake and is removed. What happens to the strength of the association?`, ...say('It becomes stronger'), worked: `The other points lie close to a straight line\nWithout $(${p.join(', ')})$, nothing is far from that line\nThe association is stronger`, diagram: plot([...c.pts, p]) };
        },
        function countAbove(rng) {
            const g = gridTrend(rng), i = g && g.corners.filter(x => x > 2 && x < 9);
            if (!i?.length) return null;
            const x0 = rc(rng, i), y = g.on(x0), q = g.pts.filter(p => p[0] > x0 && p[1] > y).length;
            if (g.pts.some(p => p[0] === x0 || p[1] === y) || !q) return null;
            return { clue: `How many points have a value above ${n(x0)} on the horizontal axis and above ${n(y)} on the vertical axis?`, ...amount(q), worked: `Draw a vertical line at $${x0}$ and a horizontal line at $${y}$\nCount the points above and to the right of both: $${q}$`, diagram: g.plot(false) };
        },
        function curveTrap(rng) {
            const up = rng() < 0.5, pts = bow(rng, up), who = pickName(rng);
            return { ...mcq(rng, `${who} says that there is no association between $x$ and $y$, because the points don't follow a straight line. Which reply is correct?`, ['There is a clear association, but it is non-linear', `${who} is correct`, 'There is a strong positive linear association', 'There are too few variables to tell']), worked: 'The points follow a clear curve\nThe variables are associated, but the association is not linear', diagram: plot(pts) };
        },
        function explainMeaning(rng) {
            const st = rc(rng, ['strong', 'weak']), s = named(rng, st, 'mean'), bare = (t) => t.replace(/ \(.*/, '').toLowerCase(), who = pickName(rng);
            if (!s) return null;
            const claim = `a ${st === 'strong' ? 'weak' : 'strong'} ${dirWord(s.dir)} association`;
            return { clue: `${who} says that this plot shows ${claim} between ${bare(s.x)} and ${bare(s.y)}. Correct the mistake.`, ...say(`The association is ${st}, not ${st === 'strong' ? 'weak' : 'strong'}`), worked: `The direction is ${dirWord(s.dir)}, as ${who} says\nThe points ${st === 'strong' ? 'lie close to a straight line' : 'are spread widely around a line'}\nThat makes the association ${st}`, diagram: s.diagram };
        },
        function outlierEffect(rng) {
            const s = named(rng, 'strong', 'fx');
            if (!s) return null;
            const p = s.dir > 0 ? [2, 8] : [2, 2];
            if (s.c.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.5)) return null;
            return { ...mcq(rng, `A new point at $(${s.on(p).join(', ')})$ is added to this plot. What is its effect?`, ['It is an outlier and weakens the association', 'It makes the association stronger', 'It changes nothing', 'It makes the association a cause']), worked: `The new point is far from the line that the others follow\nThe association becomes weaker`, diagram: s.diagram };
        },
    ],
};
// Further kinds: each level has six or more, as the plan asks
const SCATTER_MORE = {
    Medium: [
        function furthestAbove(rng) {
            const g = gridTrend(rng, { n: 6 });
            if (!g) return null;
            const res = g.pts.map(([x, y]) => y - g.on(x)), top = Math.max(...res), low = Math.min(...res);
            if (top <= 0 || res.filter(v => v > top - g.row * 0.35).length !== 1) return null;   // clear by eye
            const best = g.pts[res.indexOf(top)], below = g.pts[res.indexOf(low)], rest = shuffled(rng, g.pts.filter(p => p !== best && p !== below)).slice(0, 2);
            const [bx, by] = best, on = round(g.on(bx), 2), gap = round(top, 2);
            return { ...mcq(rng, 'A line of best fit is drawn on this scatter plot. Which point lies furthest above the line?', [best, below, ...rest].map(([x, y]) => `$(${x}, ${y})$`)), worked: `The distance above the line is the point's value minus the line's value\nAt $x = ${bx}$ the line gives $${on}$, and the point is at $${by}$\n$${by} - ${on < 0 ? `(${on})` : on} = ${gap}$, the largest distance above the line`, diagram: g.plot() };
        },
    ],
};

// ── A line of best fit ──────────────────────────────────────────────────────────
const corner = (rng, g, want = () => true) => { const list = g.corners.filter(x => x > 0 && want(x)); return list.length ? rc(rng, list) : null; };
const range = (g) => [Math.min(...g.xs), Math.max(...g.xs)];
const FIT = {
    Easy: [
        function readUp(rng) {
            const g = gridTrend(rng), x = g && corner(rng, g);
            return x ? { clue: `Use the line of best fit to predict the ${g.T.y} of ${g.T.at(x)}.`, ...readOff(g.on(x), g.plot().yTitle), worked: `Go up from $${x}$ to the line, then across to $${g.on(x)}$`, diagram: g.plot() } : null;
        },
        function readBack(rng) {
            const g = gridTrend(rng), x = g && corner(rng, g);
            return x ? { clue: `${g.T.find} a ${g.T.y} of ${said(g.T, g.on(x))}, by the line of best fit?`.replace('a age', 'an age').replace('a error', 'an error'), ...readOff(x, g.plot().xTitle), worked: `Go across from $${g.on(x)}$ to the line, then down to $${x}$`, diagram: g.plot() } : null;
        },
        function interOrExtra(rng) {
            const lo = ri(rng, 5, 20), hi = lo + step(rng, 20, 60, 5), inside = rng() < 0.5, x = inside ? ri(rng, lo + 3, hi - 3) : rng() < 0.5 && lo > 6 ? ri(rng, 1, lo - 3) : hi + ri(rng, 4, 25);
            return { clue: `A line of best fit uses data with values of $x$ from ${n(lo)} to ${n(hi)}. A prediction is made for $x = ${x}$. Is this interpolation or extrapolation?`, ...say(inside ? 'Interpolation' : 'Extrapolation'), worked: inside ? `$${x}$ is between $${lo}$ and $${hi}$, so it is inside the data` : `$${x}$ is not between $${lo}$ and $${hi}$, so it is outside the data` };
        },
        function aboveLine(rng) {
            const g = gridTrend(rng), up = rng() < 0.5;
            return g && { clue: `How many points lie ${up ? 'above' : 'below'} the line of best fit?`, ...amount(up ? g.above : g.n - g.above), worked: `There are $${g.n}$ points, with $${g.above}$ above the line and $${g.n - g.above}$ below it`, diagram: g.plot() };
        },
        function useEquation(rng) {
            const g = gridTrend(rng), x = ri(rng, 2, 9);
            return g && { clue: `The line of best fit is $y = ${g.m}x${plus(g.c)}$, ${where(g.T)}. Predict $y$ when $x = ${x}$.`, ...readOff(g.on(x), g.plot().yTitle), worked: `$y = ${g.m} \\times ${x}${plus(g.c)} = ${g.on(x)}$` };
        },
        function goodLine(rng) {
            const g = gridTrend(rng, { from: 2 });
            if (!g) return null;
            const base = { ...g.plot(), xStep: 2, yStep: g.row * 2, xTitle: 'x', yTitle: 'y' }, alt = [{ m: g.m, c: g.c + (g.c > g.top / 2 ? -1 : 1) * g.row * 2 }, { m: 0, c: g.row * Math.round(g.top / g.row / 2) }, { m: -g.m, c: g.m > 0 ? g.on(10) : 0 }].filter(l => l.c >= 0 && l.c <= g.top);
            if (alt.length < 3) return null;
            const { diagram, answer } = fourChoices(rng, base, alt.map(line => ({ ...base, line })));
            return { clue: 'Which line is the best line of fit for these points?', ...say(answer), worked: `Line ${answer} follows the points, with about as many above it as below it`, diagram };
        },
    ],
    Medium: [
        function difference(rng) {
            const g = gridTrend(rng), p = g && g.pts.filter(([x, y]) => g.corners.includes(x) && Number.isInteger(y / g.row));
            if (!p?.length) return null;
            const [x, y] = rc(rng, p), v = g.on(x), d = round(Math.abs(y - v), 2);
            return { clue: `By how much does the actual value at ${n(x)} differ from the value that the line predicts?`, ...readOff(d, g.plot().yTitle), worked: `The point is at $${y}$ and the line is at $${v}$. $${Math.max(y, v)} - ${Math.min(y, v)} = ${d}$`, diagram: g.plot() };
        },
        function whichReliable(rng) {
            const g = gridTrend(rng, { from: 3, to: 9, n: 6 });
            if (!g) return null;
            const [lo, hi] = range(g), mid = ri(rng, lo + 1, hi - 1);
            return { ...mcq(rng, `The data has values from ${n(lo)} to ${n(hi)} on the horizontal axis. For which value is a prediction from the line most reliable?`, [n(mid), n(hi + 6), n(hi + 12), n(hi + 25)]), worked: `$${mid}$ is inside the data, so it is interpolation. The others are extrapolation`, diagram: g.plot() };
        },
        function drawIt(rng) {
            const g = gridTrend(rng);
            return g && { clue: 'Draw a line of best fit by eye. Is its gradient positive or negative?', ...say(g.m > 0 ? 'Positive' : 'Negative'), worked: `The line follows the points, with about as many above it as below it. It goes ${g.m > 0 ? 'up' : 'down'} from left to right`, diagram: g.plot(false), answerDiagram: g.plot() };
        },
        function solveFor(rng) {
            const g = gridTrend(rng), x = ri(rng, 3, 12);
            if (!g || g.on(x) <= 0) return null;
            const y = g.on(x), d = round(y - g.c, 2);
            return { clue: `A line of best fit is $y = ${g.m}x${plus(g.c)}$. Find the value of $x$ that gives $y = ${y}$.`, ...amount(x), worked: `$${g.m}x = ${y} - ${g.c} = ${d}$, so $x = \\frac{${d}}{${g.m}} = ${x}$` };
        },
        function perUnit(rng) {
            const g = gridTrend(rng), k = ri(rng, 2, 6);
            return g && { clue: `The line of best fit is $y = ${g.m}x${plus(g.c)}$, ${where(g.T)}. By how much does the predicted value ${g.m > 0 ? 'increase' : 'decrease'} for ${n(k)} more units of $x$?`, ...readOff(Math.abs(g.m * k), g.plot().yTitle), worked: `The gradient is $${g.m}$, so each unit changes $y$ by $${Math.abs(g.m)}$. $${k} \\times ${Math.abs(g.m)} = ${Math.abs(g.m * k)}$` };
        },
        function whyFit(rng) {
            const g = gridTrend(rng), who = pickName(rng);
            return g && { ...mcq(rng, `${who} draws a line of best fit that joins the first point to the last point. Why is this poor practice?`, ['The line should follow all of the points', 'The line must pass through the origin', 'The line must pass through every point', 'A line of best fit is always curved']), worked: 'A line of best fit balances all the points. The first and last may both lie off the trend', diagram: g.plot(false) };
        },
    ],
    Hard: [
        function silly(rng) {
            const g = gridTrend(rng);
            if (!g || !(g.m < 0) || !g.T.zero) return null;
            const x = ri(rng, Math.ceil(-g.c / g.m) + 4, 40), y = g.on(x);
            return { clue: `A line of best fit is $y = ${g.m}x${plus(g.c)}$, ${where(g.T)}. The data goes up to $x = 10$. What does the line give when $x = ${x}$, and is this sensible?`, ...say(`$${y}$${unitOf(g, 'y')}, which is not sensible`), worked: `$y = ${g.m} \\times ${x}${plus(g.c)} = ${y}$\nThis value can't be negative\n$x = ${x}$ is far outside the data, so the pattern does not hold` };
        },
        function judge(rng) {
            const g = gridTrend(rng), x = ri(rng, 25, 60);
            return g && { ...mcq(rng, `The line on this plot is used for a value of ${n(x)} on the horizontal axis. Which comment is best?`, ['It is extrapolation, so it may be unreliable', 'It is interpolation, so it is reliable', 'It is reliable, because the line is straight', 'It is exact, because the line has an equation']), worked: `The data goes no further than $10$\n$${x}$ is far outside it, and the pattern may not continue`, diagram: g.plot() };
        },
        function errorPercent(rng) {
            const g = gridTrend(rng), x = ri(rng, 2, 9);
            if (!g) return null;
            const v = g.on(x), act = v + rc(rng, [-4, -3, -2, 2, 3, 4, 5]), p = Math.abs(act - v) / act * 100;
            if (act <= 5 || onEdge(p, 1) || Number.isInteger(p)) return null;
            return { clue: `A line of best fit is $y = ${g.m}x${plus(g.c)}$. At $x = ${x}$ the actual value is ${n(act)}. Find the difference between the predicted and actual values as a percentage of the actual value, to 1 decimal place.`, answer: shown(p, 1), answerDisplay: `$${shown(p, 1)}$%`, worked: `$y = ${g.m} \\times ${x}${plus(g.c)} = ${v}$\nThe difference is $${round(Math.abs(act - v), 2)}$\n$\\frac{${round(Math.abs(act - v), 2)}}{${act}} \\times 100 ${eq(p, round(p, 1))} ${shown(p, 1)}$` };
        },
        function twoPredictions(rng) {
            const g = gridTrend(rng), a = g && corner(rng, g), b = g && corner(rng, g, x => x > a);
            if (!a || !b) return null;
            const d = Math.abs(g.on(b) - g.on(a));
            return { clue: `Use the line to find the difference between the predicted ${g.T.y}s at ${n(a)} and at ${n(b)} on the horizontal axis.`, ...readOff(d, g.plot().yTitle), worked: `At $${a}$ the line gives $${g.on(a)}$\nAt $${b}$ it gives $${g.on(b)}$\n$${Math.max(g.on(a), g.on(b))} - ${Math.min(g.on(a), g.on(b))} = ${d}$`, diagram: g.plot() };
        },
        function reliablePlan(rng) {
            const g = gridTrend(rng, { from: 1, to: 6, n: 5 });
            if (!g) return null;
            const [, hi] = range(g), x = hi + ri(rng, 3, 4);
            return { clue: `The highest value of $x$ in the data is ${n(hi)}. Someone wants a prediction for $x = ${x}$. What should they do to make it more reliable?`, ...say(`Collect data for values of $x$ up to $${x}$ or beyond`), worked: `$${x}$ is outside the data, so the prediction is extrapolation\nWith data that goes past $${x}$ it becomes interpolation`, diagram: g.plot() };
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const FIT_MORE = {
    Hard: [
        function inversePrediction(rng) {
            const g = gridTrend(rng), [lo, hi] = g ? range(g) : [0, 0], x0 = g && corner(rng, g, v => v > lo && v < hi);
            if (!x0) return null;
            const y0 = g.on(x0), rem = y0 - g.c;
            return { clue: `A line of best fit is $y = ${g.m}x${plus(g.c)}$, ${where(g.T)}. The data has values of $x$ from $${lo}$ to $${hi}$. Find the value of $x$ that gives $y = ${y0}$, then say whether this value is interpolation or extrapolation.`, ...say(`$x = ${x0}$, interpolation`), worked: `$${g.m}x${plus(g.c)} = ${y0}$, so $${g.m}x = ${rem}$\n$x = \\frac{${rem}}{${g.m}} = ${x0}$\n$${x0}$ lies between $${lo}$ and $${hi}$, so it is interpolation` };
        },
    ],
};

// Standard 2 only: the equation of a line from its graph.
const LINE_EQUATION = {
    Easy: [
        function interceptOf(rng) {
            const g = gridTrend(rng);
            return g && { clue: 'What is the y-intercept of the line of best fit?', ...amount(g.c), worked: `The line meets the vertical axis at $${g.c}$`, diagram: g.plot() };
        },
    ],
    Medium: [
        function gradientOf(rng) {
            const g = gridTrend(rng), x = g && corner(rng, g, v => v >= 4);
            return x ? { clue: 'Find the gradient of the line of best fit.', ...amount(g.m), worked: `The line passes through $(0, ${g.c})$ and $(${x}, ${g.on(x)})$. $m = \\frac{${g.on(x)} - ${g.c}}{${x}} = ${g.m}$`, diagram: g.plot() } : null;
        },
    ],
    Hard: [
        function equationOf(rng) {
            const g = gridTrend(rng), x = g && corner(rng, g, v => v >= 4);
            return x ? { clue: 'Find the equation of the line of best fit in the form $y = mx + c$.', answer: `y=${g.m}x+${g.c}`, answerDisplay: `$y = ${g.m}x${plus(g.c)}$`, worked: `The y-intercept is $${g.c}$\nThe line passes through $(${x}, ${g.on(x)})$, so $m = \\frac{${g.on(x)} - ${g.c}}{${x}} = ${g.m}$\n$y = ${g.m}x${plus(g.c)}$`, diagram: g.plot() } : null;
        },
    ],
};

// ── Pearson's r and the least-squares line, Standard 2 ──────────────────────────
const TABLES = [
    ['Hours of practice', 'Goals scored', 1, [2, 9], [3, 18]], ['Age of car (years)', 'Value ($1000s)', -1, [1, 9], [6, 38]], ['Temperature (°C)', 'Drinks sold', 1, [16, 34], [20, 90]],
    ['Hours of screen time', 'Hours of sleep', -1, [1, 8], [5, 10]], ['Advertising ($100s)', 'Sales ($1000s)', 1, [2, 12], [10, 45]], ['Rainfall (mm)', 'Visitors', -1, [0, 24], [15, 95]],
];
/** Five or six whole-number pairs, their line and r, none of them on a rounding edge. */
function data(rng, key, size = ri(rng, 5, 6)) {
    const [x, y, dir, [a, b], [lo, hi]] = rcFresh(rng, TABLES, `s12 table ${key}`), xs = shuffled(rng, times(b - a + 1, i => a + i)).slice(0, size).sort((p, q) => p - q);
    const pts = xs.map(v => { const t = (v - a) / (b - a), u = dir > 0 ? t : 1 - t; return [v, Math.round(lo + (hi - lo) * Math.max(0, Math.min(1, u + (rng() - 0.5) * 0.4)))]; });
    const L = leastSquares(pts), size2 = Math.abs(L.r);
    if (!(size2 > 0.45 && size2 < 0.99) || Math.sign(L.r) !== dir || [L.m, L.c].some(v => onEdge(v, 2) || Math.abs(v) < 0.05) || onEdge(L.r, 2)) return null;
    return { x, y, pts, ...L, dir, diagram: table([x, ...pts.map(p => p[0])], [[y, ...pts.map(p => p[1])]]) };
}
const two = (v) => v.toFixed(2);
const lineOf = (m, c) => `y = ${two(m)}x ${c < 0 ? '-' : '+'} ${two(Math.abs(c))}`;
const BANDS = [['strong', 0.86, 0.98], ['moderate', 0.55, 0.7], ['weak', 0.22, 0.38]];
const PEARSON = {
    Easy: [
        function meaning(rng) {
            const [st, lo, hi] = rc(rng, BANDS), d = rc(rng, [1, -1]), r = two(d * (lo + rng() * (hi - lo)));
            return { ...mcq(rng, `Pearson's correlation coefficient for a set of data is $r = ${r}$. Which describes the association?`, [[st, d], [st, -d], [st === 'strong' ? 'weak' : 'strong', d], [st === 'strong' ? 'weak' : 'strong', -d]].map(([a, e]) => `${cap(a)} and ${dirWord(e)}`)), worked: `The sign of $r$ gives the direction. Its size, $${r.replace('-', '')}$, is ${st === 'strong' ? 'close to $1$' : st === 'weak' ? 'close to $0$' : 'between $0.5$ and $0.75$'}` };
        },
        function signOnly(rng) {
            const v = two(rc(rng, [1, -1]) * (0.3 + rng() * 0.65)), p = !v.startsWith('-');
            return { clue: `For a set of data, $r = ${v}$. Do the points go up or down from left to right?`, ...say(p ? 'Up' : 'Down'), worked: `$r$ is ${p ? 'positive' : 'negative'}, so the points go ${p ? 'up' : 'down'}` };
        },
        function impossible(rng) {
            const bad = two(rc(rng, [1, -1]) * (1.05 + rng() * 0.8)), ok = shuffled(rng, [two(0.4 + rng() * 0.5), two(-0.3 - rng() * 0.6), rc(rng, ['0', '1', '-1'])]);
            return { ...mcq(rng, 'Which value is impossible for Pearson\'s correlation coefficient?', [bad, ...ok].map(v => `$${v}$`)), worked: '$r$ is always from $-1$ to $1$' };
        },
        function strongest(rng) {
            const s = shuffled(rng, [0.88 + rng() * 0.1, 0.62 + rng() * 0.15, 0.35 + rng() * 0.15, 0.08 + rng() * 0.12]).map((v, i) => two(i % 2 ? -v : v)), best = [...s].sort((a, b) => Math.abs(b) - Math.abs(a))[0];
            return { ...mcq(rng, 'Which value of $r$ shows the strongest linear association?', [best, ...s.filter(v => v !== best)].map(v => `$${v}$`)), worked: `Ignore the sign: $${best.replace('-', '')}$ is the closest to $1$` };
        },
        function perfect(rng) {
            const d = rc(rng, [1, -1]), k = ri(rng, 8, 20);
            return { clue: `All ${n(k)} points on a scatter plot lie exactly on a straight line that goes ${d > 0 ? 'up' : 'down'} from left to right. What is the value of $r$?`, ...amount(d), worked: `A perfect ${dirWord(d)} linear association has $r = ${d}$` };
        },
    ],
    Medium: [
        function pickPlot(rng) {
            const all = [['strong', 1], ['strong', -1], ['weak', 1], ['moderate', -1]], k = rc(rng, all), cs = [k, ...all.filter(a => a !== k)].map(([s, d]) => cloud(rng, s, d));
            if (cs.some(c => !c)) return null;
            const { diagram, answer } = fourChoices(rng, ...(([a, ...b]) => [a, b])(cs.map(c => plot(c.pts, { xStep: 2, yStep: 2 }))));
            return { clue: `Which scatter plot could have $r = ${two(cs[0].r)}$?`, ...say(answer), worked: `The points go ${k[1] > 0 ? 'up' : 'down'} from left to right and the association is ${k[0]}, which is plot ${answer}`, diagram };
        },
        function estimate(rng) {
            const st = rc(rng, ['strong', 'weak']), d = rc(rng, [1, -1]), c = cloud(rng, st, d);
            if (!c) return null;
            const other = st === 'strong' ? 0.3 : 0.95, v = [c.r, -c.r, d * other, -d * other].map(two);
            return { ...mcq(rng, 'Which value of $r$ fits this scatter plot best?', v.map(s => `$${s}$`)), worked: `The points go ${d > 0 ? 'up' : 'down'}, so $r$ is ${dirWord(d)}. They are ${st === 'strong' ? 'close to a line' : 'widely spread'}, so its size is ${st === 'strong' ? 'close to $1$' : 'close to $0$'}`, diagram: plot(c.pts) };
        },
        function order(rng) {
            const s = shuffled(rng, [two(0.85 + rng() * 0.12), two(-(0.6 + rng() * 0.15)), two(0.2 + rng() * 0.2)]), o = [...s].sort((a, b) => Math.abs(a) - Math.abs(b));
            return { clue: `Order these values of $r$ from the weakest association to the strongest: ${s.map(v => `$${v}$`).join(', ')}.`, answer: o.join(', '), answerDisplay: o.map(v => `$${v}$`).join(', '), worked: `Compare their sizes without the signs: $${o.map(v => v.replace('-', '')).join(' < ')}$` };
        },
        function notCause(rng) {
            const [text, why] = rcFresh(rng, BOTH_RISE, 's12 rise'), r = two(0.85 + rng() * 0.12);
            return { ...mcq(rng, `The correlation between ${text} is $r = ${r}$. Which conclusion is justified?`, ['They have a strong positive association', 'The first causes the second', 'The second causes the first', `${Math.round(r * 100)}% of the points lie on a line`]), worked: `$r$ measures how close the points are to a line. It does not show a cause: ${why[0].toLowerCase()}${why.slice(1)}` };
        },
        function curved(rng) {
            const pts = bow(rng, rng() < 0.5), { r } = leastSquares(pts);
            return Math.abs(r) < 0.25 ? { clue: `For this data, $r$ is close to ${n(0)}. Does this mean that $x$ and $y$ are not related?`, ...say('No, they have a non-linear association'), worked: '$r$ measures only a linear association. These points follow a clear curve', diagram: plot(pts) } : null;
        },
    ],
    Hard: [
        function calculate(rng) {
            const d = data(rng, 'r');
            return d && { clue: 'Use a calculator to find Pearson\'s correlation coefficient, to 2 decimal places.', answer: two(d.r), answerDisplay: `$${two(d.r)}$`, worked: `Enter the pairs in the statistics mode of the calculator\nRead the value of $r$: $r \\approx ${two(d.r)}$`, diagram: d.diagram };
        },
        function calculateAndSay(rng) {
            const d = data(rng, 'say');
            if (!d || (Math.abs(d.r) > 0.76 && Math.abs(d.r) < 0.86)) return null;
            const st = Math.abs(d.r) >= 0.86 ? 'strong' : Math.abs(d.r) >= 0.5 ? 'moderate' : null;
            return st && { clue: 'Use a calculator to find $r$, to 2 decimal places. Then describe the strength and direction of the association.', answer: two(d.r), answerDisplay: `$${two(d.r)}$, ${st} and ${dirWord(d.dir)}`, worked: `The calculator gives $r \\approx ${two(d.r)}$\nThe sign shows that it is ${dirWord(d.dir)}\nIts size shows that it is ${st}`, diagram: d.diagram };
        },
        function removeOne(rng) {
            const d = data(rng, 'drop', 5);
            if (!d) return null;
            const x = d.pts.at(-1)[0] + 1, y = d.dir > 0 ? Math.min(...d.pts.map(p => p[1])) : Math.max(...d.pts.map(p => p[1])), all = [...d.pts, [x, y]], r = leastSquares(all).r;
            if (Math.abs(r) > Math.abs(d.r) - 0.15 || onEdge(r, 2) || onEdge(d.r, 2)) return null;
            return { clue: `The last column of the table is a recording mistake. Leave it out and find $r$, to 2 decimal places.`, answer: two(d.r), answerDisplay: `$${two(d.r)}$`, worked: `Enter only the first $5$ pairs in the calculator\n$r \\approx ${two(d.r)}$\nWith the mistake, $r \\approx ${two(r)}$`, diagram: table([d.x, ...all.map(p => p[0])], [[d.y, ...all.map(p => p[1])]]) };
        },
        function swapped(rng) {
            const r = two(rc(rng, [1, -1]) * (0.5 + rng() * 0.45)), k = rc(rng, [2, 10, 100]);
            const [what, why] = rc(rng, [['The two variables are swapped, so that each is plotted on the other axis', 'r does not depend on which variable is on which axis'], [`Every value of $x$ is multiplied by $${k}$ to change its unit`, 'Changing a unit moves no point closer to the line']]);
            return { clue: `A set of data has $r = ${r}$. ${what}. What is the new value of $r$?`, answer: r, answerDisplay: `$${r}$`, worked: `${why.replace(/^r /, '$r$ ')}\nIt is still $${r}$` };
        },
        function compareTwo(rng) {
            const a = data(rng, 'a', 5), b = data(rng, 'b', 5);
            if (!a || !b || Math.abs(Math.abs(a.r) - Math.abs(b.r)) < 0.06) return null;
            const first = Math.abs(a.r) > Math.abs(b.r);
            return { clue: `Another set of data has $r = ${two(b.r)}$. Find $r$ for the data in the table, to 2 decimal places, and say which set has the stronger linear association.`, ...say(`$${two(a.r)}$, so ${first ? 'the data in the table' : 'the other set'}`), worked: `The calculator gives $r \\approx ${two(a.r)}$\nCompare sizes: $${[a, b].map(d => two(Math.abs(d.r))).sort((p, q) => q - p).join(' > ')}$`, diagram: a.diagram };
        },
    ],
};
// Further kinds: each level has six or more, as the plan asks
const PEARSON_MORE = {
    Easy: [
        function noLinear(rng) {
            const v = two(rc(rng, [1, -1]) * (0.02 + rng() * 0.12));
            return { ...mcq(rng, 'Which value of $r$ shows that there is no linear association between two variables?', [`$${v}$`, `$${two(0.7 + rng() * 0.25)}$`, `$${two(-(0.6 + rng() * 0.3))}$`, `$${two(0.4 + rng() * 0.2)}$`]), worked: 'A value of $r$ close to $0$ means that the points do not follow a straight line' };
        },
    ],
    Medium: [
        function gradientSign(rng) {
            const neg = rng() < 0.5, sign = neg ? 'Negative' : 'Positive';
            return { ...mcq(rng, `The least-squares line for some data has a ${neg ? 'negative' : 'positive'} gradient. What is the sign of Pearson's correlation coefficient $r$?`, [sign, neg ? 'Positive' : 'Negative', 'Zero', 'It cannot be found']), worked: 'The gradient of the least-squares line has the same sign as $r$' };
        },
    ],
    Hard: [
        function scaleCheck(rng) {
            const d = data(rng, 'scale');
            return d && { clue: 'Every number in the first row of the table is multiplied by $10$, and $5$ is added to every number in the second row. Use a calculator to find $r$ for the changed data, to 2 decimal places.', answer: two(d.r), answerDisplay: `$${two(d.r)}$`, worked: `Enter the original pairs in the statistics mode of the calculator\n$r \\approx ${two(d.r)}$ for the original data\nMultiplying one variable by a positive number, and adding to the other, does not change $r$`, diagram: d.diagram };
        },
    ],
};

/** A heading as it reads in a sentence: "Value ($1000s)" becomes "Value in thousands of dollars". */
const inWords = (t) => t.replace(' ($1000s)', ' in thousands of dollars').replace(' ($100s)', ' in hundreds of dollars');
const REGRESSION = {
    Easy: [
        function substitute(rng) {
            const d = data(rng, 'sub'), x = d && ri(rng, d.pts[0][0], d.pts.at(-1)[0]);
            if (!d) return null;
            const m = round(d.m, 1), c = round(d.c, 1), y = round(m * x + c, 2);
            return y > 0 && Number.isInteger(round(y * 10, 6)) && m && c ? { clue: `The least-squares line for some data is $y = ${m}x${plus(c)}$. Find the predicted value of $y$ when $x = ${x}$.`, ...amount(y), worked: `$y = ${m} \\times ${x}${plus(c)} = ${y}$` } : null;
        },
    ],
    Medium: [
        function gradientMeans(rng) {
            const d = data(rng, 'grad');
            if (!d || Math.abs(d.m) < 0.2) return null;
            const m = round(d.m, 1), c = round(d.c, 1), up = m > 0, [x, y] = [d.x, d.y].map(s => s.toLowerCase());
            return c && Math.abs(c) !== Math.abs(m) ? { ...mcq(rng, `The least-squares line is $y = ${m}x${plus(c)}$, where $x$ is "${inWords(x)}" and $y$ is "${inWords(y)}". What does the gradient mean?`, [`$y$ ${up ? 'rises' : 'falls'} by about $${Math.abs(m)}$ for each extra $1$ in $x$`, `$y$ ${up ? 'falls' : 'rises'} by about $${Math.abs(m)}$ for each extra $1$ in $x$`, `$y$ is $${Math.abs(m)}$ when $x$ is $0$`, `$y$ ${up ? 'rises' : 'falls'} by about $${Math.abs(c)}$ for each extra $1$ in $x$`]), worked: `The gradient, $${m}$, is the change in $y$ for each increase of $1$ in $x$` } : null;
        },
        function interceptMeans(rng) {
            const T = rcFresh(rng, [['value of a car, in thousands of dollars,', 'its age in years', [28, 46], [-4, -2], 'new', ' thousand dollars'], ['test mark of a student', 'hours of study', [28, 48], [3, 6], 'who does not study', ' marks'], ['cost of posting a parcel, in dollars,', 'its mass in kilograms', [5, 12], [2, 4], 'with almost no mass', '$'], ['height of a plant, in centimetres,', 'weeks since it was bought', [8, 20], [2, 5], 'on the day it was bought', ' cm']], 's12 icept');
            const c = ri(rng, ...T[2]), m = ri(rng, ...T[3]);
            return { clue: `The ${T[0]} is modelled by $y = ${m}x + ${c}$, where $x$ is the ${T[1].replace(/^its /, '')}. What value does the model give for one ${T[4]}?`, ...(T[5] === '$' ? cashAnswer(c) : amount(c, T[5])), worked: `Here $x = 0$, so $y$ is the intercept: $y = ${m} \\times 0 + ${c} = ${c}$` };
        },
    ],
    Hard: [
        function findLine(rng) {
            const d = data(rng, 'line');
            return d && { clue: 'Use a calculator to find the equation of the least-squares line, $y = mx + c$. Give $m$ and $c$ to 2 decimal places.', answer: lineOf(d.m, d.c).replace(/ /g, ''), answerDisplay: `$${lineOf(d.m, d.c)}$`, worked: `Enter the pairs in the statistics mode of the calculator\nGradient: $m \\approx ${two(d.m)}$\ny-intercept: $c \\approx ${two(d.c)}$`, diagram: d.diagram };
        },
        function linePredict(rng) {
            const d = data(rng, 'pred');
            if (!d) return null;
            const used = d.pts.map(p => p[0]), free = times(used.at(-1) - used[0], i => used[0] + i).filter(v => !used.includes(v));
            if (!free.length) return null;
            const x = rc(rng, free), m = Number(two(d.m)), c = Number(two(d.c)), y = d.m * x + d.c;
            return onEdge(y, 0) || Math.round(y) !== Math.round(m * x + c) || Number.isInteger(round(m * x + c, 6)) || onEdge(m * x + c, 0) ? null : { clue: `Find the least-squares line for this data with a calculator. Use it to predict the second value when the first is ${n(x)}, to the nearest whole number.`, ...amount(Math.round(y)), worked: `The line is about $${lineOf(d.m, d.c)}$\n$${two(d.m)} \\times ${x} ${d.c < 0 ? '-' : '+'} ${two(Math.abs(d.c))} \\approx ${Math.round(y)}$`, diagram: d.diagram };
        },
        function throughMean(rng) {
            const d = data(rng, 'mean', 5);
            if (!d) return null;
            const mx = meanOf(d.pts.map(p => p[0])), my = meanOf(d.pts.map(p => p[1]));
            return { clue: 'The least-squares line always passes through the point whose coordinates are the two means. Find this point.', answer: `(${mx},${my})`, answerDisplay: `$(${round(mx, 2)}, ${round(my, 2)})$`, worked: `Mean of the first row: $\\frac{${d.pts.map(p => p[0]).join(' + ')}}{5} = ${round(mx, 2)}$\nMean of the second row: $\\frac{${d.pts.map(p => p[1]).join(' + ')}}{5} = ${round(my, 2)}$`, diagram: d.diagram };
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const REGRESSION_MORE = {
    Easy: [
        function formOf(rng) {
            const m = ri(rng, 2, 9) * rc(rng, [1, -1]), c = ri(rng, 4, 40) * rc(rng, [1, -1]), form = (a, b) => `$y = ${a}x${plus(b)}$`;
            const options = [form(m, c), form(c, m), form(m, -c), form(-m, c)];
            if (new Set(options).size < 4) return null;
            return { ...mcq(rng, `A least-squares line has a gradient of $${m}$ and a y-intercept of $${c}$. Which is its equation?`, options), worked: `The gradient is the number multiplying $x$, and the y-intercept is the constant: $y = ${m}x${plus(c)}$` };
        },
    ],
    Medium: [
        function xIntercept(rng) {
            const d = data(rng, 'xint'), m = d && round(d.m, 1), c = d && round(d.c, 1);
            if (!d || !m || !c) return null;
            const x = -c / m;
            if (onEdge(x, 1)) return null;
            return { clue: `The least-squares line is $y = ${m}x${plus(c)}$. At what value of $x$ does the line cross the horizontal axis? Give your answer to 1 decimal place.`, answer: shown(x, 1), answerDisplay: `$${shown(x, 1)}$`, worked: `The line crosses the horizontal axis where $y = 0$: $${m}x${plus(c)} = 0$\n$${m}x = ${round(-c, 2)}$\n$x = \\frac{${round(-c, 2)}}{${m}} ${eq(x, round(x, 1))} ${shown(x, 1)}$` };
        },
    ],
};

export const BIVARIATE_1 = { variables: merged(VARIABLES, VARIABLES_MORE), scatter: merged(SCATTER, SCATTER_MORE), fit: merged(FIT, FIT_MORE) };
export const BIVARIATE_2 = {
    scatter: merged(VARIABLES, VARIABLES_MORE, SCATTER, SCATTER_MORE),
    pearson: merged(PEARSON, PEARSON_MORE),
    regression: merged(only(FIT, 'readUp', 'interOrExtra', 'useEquation', 'whichReliable', 'solveFor', 'judge', 'errorPercent', 'reliablePlan'), LINE_EQUATION, REGRESSION, REGRESSION_MORE),
};

// Shared with std12Long.js
export { bow, data as pairTable, lineOf };
