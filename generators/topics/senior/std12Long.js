// generators/topics/senior/std12Long.js — Year 12 Standard 1 and 2, long questions: several parts on one
// situation, worth 3 to 5 marks, with a marking guide (generators/shared/long.js). They are Hard kinds;
// year12.js adds them to the tables of their sub-topics.

import { rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { cash, cashTex, eq, n, onEdge, sheet, step, table } from '../../shared/senior.js';
import { cents, payable, toCent } from '../../shared/finance.js';
import { long } from '../../shared/long.js';
import { times } from '../../shared/summary.js';
import { gridTrend } from '../../shared/trends.js';
import { cutEdges, maxFlow } from '../../../core/networks.js';
import { dealGraph } from './std12Algebra.js';
import { bow, lineOf, pairTable } from './std12Bivariate.js';
import { drawProject, pathSum, project, retime, start, tableOf, timed } from './std12Critical.js';
import { changed, drawFlow, flowNet, maxDiagram, minWork, nameOf, single } from './std12Flow.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const M = (tex) => `$${tex}$`;

// ── Bivariate data: variables and causes ────────────────────────────────────────
// [who, the variable changed, the variable that responds, a condition to keep the same, why it matters]
const TRIALS = [
    ['A gardener', 'the amount of water given each day', 'the height of a plant', 'the type of soil', 'soil can also change how tall a plant grows'],
    ['A baker', 'the time dough is left to rise', 'the height of a loaf', 'the amount of yeast', 'more yeast also makes a loaf rise higher'],
    ['A cyclist', 'the pressure in the tyres', 'the time for a lap', 'the track', 'a hillier track also makes a lap slower'],
    ['A farmer', 'the amount of fertiliser', 'the mass of the crop', 'the amount of water', 'water can also change how much a crop grows'],
    ['A student', 'the temperature of water', 'the time a tablet takes to dissolve', 'the amount of water', 'more water can also make a tablet dissolve faster'],
    ['A toy maker', 'the height of a ramp', 'the distance a toy car rolls', 'the mass of the car', 'a heavier car can also roll a different distance'],
];
// [first, second, the headline, the third variable, how it drives both]
const THIRD = [
    ['ice-cream sales', 'the number of sunburn cases', 'Ice-cream causes sunburn', 'Temperature', 'on hot, sunny days people buy more ice-cream and also get burnt more often'],
    ['the number of schools in a town', 'the number of car thefts', 'Schools cause car theft', 'Population', 'a town with more people has more schools and also more cars to steal'],
    ['umbrella sales', 'the number of car accidents', 'Umbrellas cause accidents', 'Rainfall', 'on wet days people buy more umbrellas and the roads are more slippery'],
    ['the number of fire engines sent', 'the cost of the fire damage', 'Fire engines cause damage', 'The size of the fire', 'a larger fire needs more engines and also does more damage'],
    ['the shoe size of primary students', 'their reading level', 'Big feet help you read', 'Age', 'older students have larger feet and have also had more years of reading'],
    ['the number of air conditioners sold', 'the number of swimming accidents', 'Air conditioners cause swimming accidents', 'Temperature', 'in hot weather people buy air conditioners and also swim more often'],
];
// [the finding, the claim, the cause the other way, what to record]
const OTHER_WAY = [
    ['homes with more smoke alarms have had more fires', 'smoke alarms cause fires', 'people may add more alarms after they have had a fire', 'the date each alarm was fitted and the date of each fire'],
    ['students with more tutoring have lower marks', 'tutoring lowers marks', 'students may start tutoring because their marks are low', 'the marks of each student before and after tutoring starts'],
    ['suburbs with more police patrols have more crime', 'patrols cause crime', 'more patrols may be sent to places that already have more crime', 'the crime in each suburb before and after the patrols are added'],
    ['people who use a walking stick have more falls', 'walking sticks cause falls', 'people may start to use a stick because they have had falls', 'the number of falls before and after each person gets a stick'],
    ['cars that have more services have more faults', 'services cause faults', 'owners may book a service because the car already has a fault', 'the date of each service and the date each fault began'],
    ['shops with more security cameras lose more stock to theft', 'cameras cause theft', 'owners may add cameras because stock is already being stolen', 'the thefts in each shop before and after the cameras are added'],
];
export const LONG_VARIABLES = [
    function planTrial(rng) {
        const [who, x, y, keep, why] = rcFresh(rng, TRIALS, 's12 long trial');
        return long(`${who} thinks that ${x} affects ${y}, and plans a test.`, [
            ['Name the independent variable and the dependent variable.', `Independent: ${x}; dependent: ${y}`, [`${cap(x)} is changed on purpose, so it is independent`, `${cap(y)} responds, so it is dependent`], ['Names the independent variable', 'Names the dependent variable']],
            ['Name one condition to keep the same in the test, and explain why.', `For example, ${keep}`, [`Keep ${keep} the same`, `If it changed, the result would be unclear, because ${why}`], ['Names a condition that could affect the result', 'Explains how it could affect the result']],
        ]);
    },
    function thirdVariable(rng) {
        const [a, b, head, third, how] = rcFresh(rng, THIRD, 's12 long third');
        return long(`A study finds a strong positive association between ${a} and ${b}. A headline says: "${head}!"`, [
            ['What does a strong positive association tell you about the two variables?', 'When one is high, the other is usually high', ['When one variable is high, the other is usually high too'], ['Says that the two increase together']],
            ['Explain why the headline is not justified. Name another variable in your answer.', `${third} could explain both`, ['An association does not show that one causes the other', `${third} could explain both: ${how}`], ['Says that an association does not prove a cause', 'Names another variable and how it changes both']],
        ]);
    },
    function otherWay(rng) {
        const [found, claim, back, data] = rcFresh(rng, OTHER_WAY, 's12 long reverse');
        return long(`A report finds that ${found}. A reader says: "So ${claim}."`, [
            ['Give a different explanation for the association.', cap(back), ['The cause could run the other way', cap(back)], ['Says that the cause could run the other way', 'Explains this in the situation']],
            ['What data would help to decide which explanation is right?', cap(data), [`Record ${data}, to see which came first`], ['Names data that shows which came first']],
        ]);
    },
    function fewPoints(rng) {
        const [who, x, y] = rcFresh(rng, TRIALS, 's12 long few'), k = ri(rng, 3, 5);
        return long(`${who} records ${x} and ${y} only ${M(k)} times, on one day. The points are close to a line. The conclusion is: "This will always happen."`, [
            ['Give two reasons why this conclusion is not justified.', 'Too few points; only one day', [`With only ${M(k)} points, a pattern can happen by chance`, 'All the data comes from one day, so other days may be different'], ['Says that a small set of data can show a pattern by chance', 'Says that one day may not represent other days']],
            ['Describe one change that would make the conclusion stronger.', 'For example, collect many more pairs on different days', ['Collect many more pairs of values, on different days, and check that the pattern is still there'], ['Describes a change that fixes one of these problems']],
        ]);
    },
    function readPairs(rng) {
        const g = gridTrend(rng, { n: 6 });
        if (!g) return null;
        const x = g.xs[2], far = g.m > 0 ? g.on(10) + 2 * g.row : Math.max(0, g.on(10) - g.row), { T } = g;
        return long(`The table shows the ${T.x} and the ${T.y} for each of ${M(6)} ${T.who}.`, [
            ['Explain why this is bivariate data.', 'Two values are recorded for each one', [`Two values are recorded for each ${T.thing}`], ['Says that there are two values for each one']],
            [`Describe how the ${T.y} changes as the ${T.x} increases.`, `It tends to ${g.m > 0 ? 'increase' : 'decrease'}`, [`The ${T.y} tends to ${g.m > 0 ? 'increase' : 'decrease'}, from ${M(g.pts[0][1])} to ${M(g.pts.at(-1)[1])}`], ['Describes the direction of the change']],
            [`Another ${T.thing} has the values ${M(x)} and ${M(far)}. Does it fit the pattern? Use values from the table.`, 'No, it is an outlier', [`The table gives ${M(g.pts[2][1])} when the ${T.x} is ${M(x)}`, `${M(far)} is a long way from ${M(g.pts[2][1])}, so this ${T.thing} is an outlier`], ['Uses the table to find a value to compare with', 'Concludes that it does not fit']],
        ], { diagram: table(T.axes, g.pts) });
    },
];
export const LONG_SCATTER = [
    function outlierPlot(rng) {
        const g = gridTrend(rng, { n: 7 });
        if (!g) return null;
        // The outlier is four times as far from the trend as any other point, so only one point can be meant.
        const off = ([x, y]) => Math.abs(y - g.on(x)), most = Math.max(...g.pts.map(off)), rows = times(Math.round(g.top / g.row) - 1, i => (i + 1) * g.row);
        const spots = times(8, i => i + 2).filter(v => !g.xs.includes(v)).flatMap(x => rows.map(y => [x, y])).filter(p => off(p) >= 4 * most && off(p) >= 3 * g.row);
        if (!spots.length) return null;
        const [x, y] = rc(rng, spots);
        const { T } = g;
        return long(`The plot shows the ${T.x} and the ${T.y} for some ${T.who}.`, [
            ['Write the coordinates of the outlier.', `$(${x}, ${y})$`, [`The point $(${x}, ${y})$ is far from the pattern of the others`], ['Gives both coordinates']],
            ['The outlier is removed. What happens to the strength of the association?', 'It becomes stronger', ['The other points lie closer to a line, so the association becomes stronger'], ['Says that it becomes stronger, with a reason']],
            ['When would it be right to remove this point?', 'Only if the value is a mistake', ['It should go only if it is a mistake, such as a value recorded wrongly', `If it is a real ${T.thing}, it is part of the data and should stay`], ['Says that a mistake can be removed', 'Says that a real value should stay']],
        ], { diagram: { ...g.plot(false), pts: [...g.pts, [x, y]].sort((a, b) => a[0] - b[0]) } });
    },
    function curvedPlot(rng) {
        const up = rng() < 0.5, [x, y, peak] = rcFresh(rng, [['Temperature (°C)', 'Germination', 'seeds'], ['Speed', 'Fuel economy', 'cars'], ['Age', 'Reaction score', 'people'], ['Price', 'Profit', 'products'], ['Water', 'Growth', 'plants'], ['Sleep', 'Test score', 'students']], 's12 long bow'), pts = bow(rng, up);
        return long(`The plot shows data for some ${peak}, on scales from ${M(0)} to ${M(10)}. A student says: "The points are not on a line, so there is no association."`, [
            ['Describe the form of the association.', 'Non-linear', [`The points follow a curve that ${up ? 'rises and then falls' : 'falls and then rises'}, so the association is non-linear`], ['Describes a curve, or says non-linear']],
            ['Explain why the student is wrong.', 'The points follow a clear pattern', ['An association is any clear pattern, and this curve is one'], ['Says that an association need not be linear']],
            ['A line of best fit is drawn. Why would it give poor predictions?', 'It would miss the curve', [`The line would be ${up ? 'too low' : 'too high'} in the middle and ${up ? 'too high' : 'too low'} at the ends`], ['Says where the line would be far from the points']],
        ], { diagram: { type: 'scatter', essential: true, pts, xMax: 10, yMax: 10, xStep: 1, yStep: 1, xTitle: x, yTitle: y } });
    },
];
export const LONG_FIT = [
    /** A prediction, the gradient in words, and a prediction that goes too far. */
    function trendLimits(rng) {
        const g = gridTrend(rng);
        if (!g) return null;
        const c = g.corners.filter(v => v > 0 && v < 10), [a, b] = [c[0], c.at(-1)], { T } = g, far = ri(rng, 20, 30), y = g.on(far);
        if (c.length < 2 || b - a < 2) return null;
        const rise = Math.abs(g.on(b) - g.on(a));
        return long(`The plot shows the ${T.x} and the ${T.y} for some ${T.who}, with a line of best fit.`, [
            [`Use the line to predict the ${T.y} at ${M(a)} and at ${M(b)} on the horizontal axis.`, `${M(g.on(a))} and ${M(g.on(b))}`, [`At ${M(a)} the line is at ${M(g.on(a))}`, `At ${M(b)} the line is at ${M(g.on(b))}`], ['Reads the first value', 'Reads the second value']],
            [`Find the change in the ${T.y} for each extra ${T.one}.`, `${g.m > 0 ? 'An increase' : 'A decrease'} of ${M(Math.abs(g.m))}`, [`$${rise} \\div ${b - a} = ${Math.abs(g.m)}$, ${g.m > 0 ? 'an increase' : 'a decrease'}`], ['Divides the change by the number of units']],
            [`The line gives ${M(y)} at ${M(far)} on the horizontal axis. Give ${y < 0 ? 'two reasons' : 'a reason'} not to trust this.`, `It is extrapolation${y < 0 ? ', and the value is negative' : ''}`, [`${M(far)} is far outside the data, which stops at ${M(g.xs.at(-1))}, so the pattern may not continue`, ...(y < 0 ? [`The ${T.y} can't be negative`] : [])], ['Says that it is far outside the data', ...(y < 0 ? ['Says that the value is impossible'] : [])]],
        ], { diagram: g.plot() });
    },
    function aboveAndReliable(rng) {
        const g = gridTrend(rng, { to: 8, n: 6 });
        if (!g) return null;
        const p = g.pts.find(([x, y]) => g.corners.includes(x) && Number.isInteger(y / g.row)), inside = g.corners.find(x => x > g.xs[0] && x < g.xs.at(-1) && !g.xs.includes(x)), { T } = g;
        if (!p || inside == null) return null;
        const d = Math.abs(p[1] - g.on(p[0])), far = ri(rng, 14, 20);
        return long(`The plot shows the ${T.x} and the ${T.y} for some ${T.who}, with a line of best fit.`, [
            [`How far is the point at ${M(p[0])} on the horizontal axis above or below the value that the line predicts?`, `${M(d)} ${p[1] > g.on(p[0]) ? 'above' : 'below'}`, [`The point is at ${M(p[1])} and the line is at ${M(g.on(p[0]))}`, `$${Math.max(p[1], g.on(p[0]))} - ${Math.min(p[1], g.on(p[0]))} = ${d}$`], ['Reads the point and the line', 'Finds the difference, with above or below']],
            [`The line is used at ${M(inside)} and at ${M(far)}. Which prediction is more reliable, and why?`, `The one at ${M(inside)}`, [`${M(inside)} is between values in the data, so it is interpolation`, `${M(far)} is outside the data, so it is extrapolation and less reliable`], [`Chooses ${M(inside)} as interpolation`, `Says that ${M(far)} is outside the data`]],
        ], { diagram: g.plot() });
    },
];
export const LONG_PEARSON = [
    function readR(rng) {
        const d = pairTable(rng, 'long r');
        if (!d) return null;
        const r = d.r.toFixed(2), size = Math.abs(d.r), word = size >= 0.8 ? 'strong' : size >= 0.5 ? 'moderate' : 'weak', f = rc(rng, [10, 100, 1000]);
        if ([0.8, 0.5].some(v => Math.abs(size - v) < 0.07)) return null;
        return long('The table shows two measurements for each of several cases.', [
            ["Use a calculator to find Pearson's correlation coefficient $r$, to 2 decimal places.", M(r), ['Enter the pairs in the statistics mode of the calculator', `$r \\approx ${r}$`], ['Gives the value']],
            ['Describe the direction and the strength of the association.', `${cap(word)} and ${d.dir > 0 ? 'positive' : 'negative'}`, [`$r$ is ${d.dir > 0 ? 'positive, so both increase together' : 'negative, so one falls as the other rises'}`, `Its size, ${M(size.toFixed(2))}, shows a ${word} association`], ['Gives the direction', 'Gives the strength']],
            [`Every value of the first measurement is multiplied by ${M(f)} to change its unit. What happens to $r$? Give a reason.`, 'It does not change', ['The points keep the same pattern on a plot with a new scale, so $r$ does not change'], ['Says that $r$ stays the same, with a reason']],
        ], { diagram: d.diagram });
    },
    function compareSets(rng) {
        const a = ri(rng, 86, 96), b = ri(rng, 55, 72), [what, one, two] = rcFresh(rng, [['daily exercise and resting heart rate', 'town A', 'town B'], ['the age and the price of used cars', 'dealer A', 'dealer B'], ['the distance from the coast and the overnight temperature', 'region A', 'region B'], ['the price and the sales of a snack', 'shop A', 'shop B'], ['the hours of screen time and the hours of sleep', 'school A', 'school B'], ['the height and the air pressure on a mountain', 'team A', 'team B']], 's12 long sets');
        return long(`Two sets of data compare ${what}. For ${one}, $r = -0.${a}$. For ${two}, $r = -0.${b}$. A student says: "The association for ${two} is stronger, because $-0.${b}$ is the larger number."`, [
            ['Explain the mistake.', 'Strength depends on the size of $r$, not its sign', [`The strength depends on how close $r$ is to $-1$ or $1$`, `$-0.${a}$ is closer to $-1$, so the association for ${one} is stronger`], ['Says what the strength depends on', `Concludes that ${one} is stronger`]],
            [`What would a plot of the data for ${one} look like?`, 'Points close to a line that slopes down', ['The points lie close to a straight line that slopes down from left to right'], ['Describes points near a line that slopes down']],
        ]);
    },
];
export const LONG_REGRESSION = [
    function regressionReport(rng) {
        const d = pairTable(rng, 'long line');
        if (!d) return null;
        const used = d.pts.map(p => p[0]), x = times(used.at(-1) - used[0], i => used[0] + i).find(v => !used.includes(v)), m = +d.m.toFixed(2), c = +d.c.toFixed(2), v = x && round(m * x + c, 6), far = used.at(-1) * 3;
        if (!x || onEdge(v, 0) || Math.round(v) !== Math.round(d.m * x + d.c)) return null;
        return long('The table shows two measurements for each of several cases. Use a calculator.', [
            ['Find the equation of the least-squares line, with values to 2 decimal places.', M(lineOf(d.m, d.c)), [`The gradient is $m \\approx ${d.m.toFixed(2)}$`, `The $y$-intercept is $c \\approx ${d.c.toFixed(2)}$, so $${lineOf(d.m, d.c)}$`], ['Finds the gradient', 'Finds the intercept and writes the equation']],
            [`Use your line to predict the second measurement when the first is ${M(x)}, to the nearest whole number.`, M(Math.round(v)), [`$${d.m.toFixed(2)} \\times ${x} ${c < 0 ? '-' : '+'} ${Math.abs(c).toFixed(2)} ${eq(v, Math.round(v))} ${Math.round(v)}$`], ['Substitutes and rounds']],
            [`Would the line be reliable when the first measurement is ${M(far)}? Explain.`, 'No, this is extrapolation', [`${M(far)} is far outside the data, which goes from ${M(used[0])} to ${M(used.at(-1))}, so the pattern may not continue`], ['Says no, because it is outside the data']],
        ], { diagram: d.diagram });
    },
];

// ── Algebraic relationships ─────────────────────────────────────────────────────
const PLANS = [['Two gyms', 'visits'], ['Two phone plans', 'gigabytes'], ['Two bike hire shops', 'hours'], ['Two printers', 'posters'], ['Two car parks', 'hours'], ['Two streaming plans', 'films'], ['Two tennis courts', 'games']];
/** Two pricing lines read from a graph: where they meet, which is cheaper on each side, and a recommendation. */
export function compareDeals(rng) {
    const [who, units] = rcFresh(rng, PLANS, 's12 long deals'), s = rc(rng, [5, 10, 20]), x = ri(rng, 3, 6), r = s * rc(rng, [1, 2]), q = r === s ? 0 : s, F = s * ri(rng, 0, 2), G = F + (r - q) * x;
    const D = { units, x, a: [r, F], b: [q, G], y: r * x + F }, k = x + ri(rng, 1, 2), A = r * k + F, B = q * k + G;
    const g = dealGraph({ ...D, x: x + 1 }), yStep = Math.max(r * (x + 4) + F, B) / s <= 14 ? s : 2 * s;
    if ([D.y, A, B, G].some(v => v % yStep) || k > g.x[1]) return null;
    return long(`${who}, A and B, charge the prices shown on the graph.`, [
        [`For how many ${units} do they cost the same, and what is the cost?`, `${n(x)} ${units}, ${cash(D.y)}`, [`The lines cross at $(${x}, ${D.y})$`], ['Reads the point where the lines cross']],
        [`Which is cheaper for ${M(k)} ${units}, and by how much?`, `B, by ${cash(A - B)}`, [`A costs ${cash(A)} and B costs ${cash(B)}`, `$${A} - ${B} = ${cashTex(A - B)}$, so B is cheaper`], ['Reads both costs', 'Finds the difference and names B']],
        [`When should a customer choose A? Use the graph to explain.`, `For fewer than ${n(x)} ${units}`, [`Line A is below line B to the left of the crossing point, so A is cheaper for fewer than ${M(x)} ${units}`], ['Gives the range of values, with the lower line as the reason']],
    ], { diagram: { ...g, yStep, y: [0, Math.ceil(Math.max(r * g.x[1] + F, q * g.x[1] + G) / yStep) * yStep] } });
}
// [the start, what is left, unit, per, lowest rate, highest rate]
const DRAINS = [
    ['A water tank', 'the volume of water in litres', 'L', 'minutes', 20, 60, 10], ['A phone battery', 'the charge as a percentage', '%', 'hours', 4, 10, 1], ['A candle', 'the height in millimetres', 'mm', 'hours', 10, 30, 5],
    ['A gift card', 'the balance in dollars', 'dollars', 'weeks', 5, 20, 5], ['A bag of dog food', 'the mass left in grams', 'g', 'days', 200, 500, 50], ['A fuel tank', 'the volume of fuel in litres', 'L', 'hours', 4, 12, 1],
];
export function linearLimits(rng) {
    const [what, is, unit, per, lo, hi, by] = rcFresh(rng, DRAINS, 's12 long drain'), r = step(rng, lo, hi, by), T = unit === '%' ? 100 / r : ri(rng, 6, 15), S = r * T;
    if (!Number.isInteger(T)) return null;
    const late = T + ri(rng, 2, 5);
    return long(`${what} is modelled by $V = ${S} - ${r}t$, where $V$ is ${is} after $t$ ${per}.`, [
        [`What do ${M(S)} and ${M(r)} stand for in this situation?`, `The amount at the start, and the fall each ${per.slice(0, -1)}`, [`${M(S)} is the value of $V$ at the start, when $t = 0$`, `${M(r)} is the amount that $V$ falls each ${per.slice(0, -1)}`], [`Explains ${M(S)}`, `Explains ${M(r)}`]],
        [`After how many ${per} is nothing left?`, `${M(T)} ${per}`, [`$${S} - ${r}t = 0$, so $t = ${S} \\div ${r} = ${T}$`], ['Solves for $V = 0$']],
        [`What does the model give when $t = ${late}$? Explain why it should not be used there.`, `$-${r * (late - T)}$, which is impossible`, [`$${S} - ${r} \\times ${late} = -${r * (late - T)}$, but there can't be less than nothing left`], ['Finds a negative value and says that it is impossible']],
    ]);
}
const LOSES = [['a car', 28000, 46000, 2000], ['a van', 36000, 60000, 2000], ['a tractor', 60000, 100000, 5000], ['a boat', 20000, 48000, 2000], ['a coffee machine', 4000, 9000, 500], ['a camera', 2000, 6000, 500]];
/** The same thing as a straight line and as an exponential: each value, then which model makes sense later. */
export function twoModels(rng) {
    const [what, lo, hi, by] = rcFresh(rng, LOSES, 's12 long models'), V = step(rng, lo, hi, by), a = rc(rng, [0.8, 0.85, 0.88, 0.9]), D = Math.round(V * (1 - a) / 50) * 50, t = ri(rng, 3, 5), e = V * a ** t, L = V - D * t, late = Math.ceil(V / D) + 1;
    if (!payable(e) || onEdge(e, 0) || Math.round(e) <= L) return null;
    return long(`The value of ${what} after $t$ years is modelled in two ways, in dollars. Model A: $V = ${V} - ${D}t$. Model B: $V = ${V} \\times ${a}^t$.`, [
        [`Find the value after ${M(t)} years with each model, to the nearest dollar.`, `A: ${cash(L)}, B: ${cash(Math.round(e))}`, [`A: $${V} - ${D} \\times ${t} = ${L}$`, `B: $${V} \\times ${a}^${t} ${eq(e, Math.round(e))} ${Math.round(e)}$`], ['Finds the value with model A', 'Finds the value with model B']],
        ['What percentage of its value is lost each year in model B?', `$${round(100 - 100 * a, 2)}\\%$`, [`$1 - ${a} = ${round(1 - a, 2)}$, which is $${round(100 - 100 * a, 2)}\\%$`], ['Finds the percentage']],
        [`Explain why model A can't be used after ${M(late)} years, but model B can.`, 'A is negative by then; B is always positive', [`$${V} - ${D} \\times ${late} = ${V - D * late}$, and a value can't be negative. Model B gets smaller but is always more than $0$`], ['Compares a negative value with one that stays positive']],
    ]);
}
const CROSSINGS = ['A tunnel', 'A stone bridge', 'A garden arch', 'A shed roof', 'A stadium gate', 'A railway arch'], LOADS = ['A truck', 'A boat on a trailer', 'A float in a parade', 'A crate on a trolley'];
export function archway(rng) {
    const w = 2 * ri(rng, 2, 6), a = rc(rng, [0.25, 0.5, 1]), h = a * (w / 2) ** 2, inset = ri(rng, 1, w / 2 - 1), load = w - 2 * inset, y = a * inset * (w - inset), fits = rng() < 0.5, tall = round(y + (fits ? -1 : 1) * rc(rng, [0.2, 0.3, 0.4]), 2);
    if (h < 2 || h > 12 || tall <= 0.5) return null;
    return long(`${rcFresh(rng, CROSSINGS, 's12 long arch')} has the shape $y = ${a === 1 ? '' : a}x(${w} - x)$, where $x$ and $y$ are in metres and the ground is $y = 0$.`, [
        ['How wide is it at the ground?', `${M(w)} m`, [`$y = 0$ when $x = 0$ and when $x = ${w}$, so it is ${M(w)} m wide`], ['Finds where the curve meets the ground']],
        ['Find its greatest height.', `${M(h)} m`, [`The greatest height is halfway across, at $x = ${w / 2}$: $${a} \\times ${w / 2} \\times ${w / 2} = ${h}$`], ['Substitutes the middle value']],
        [`${rc(rng, LOADS)} is ${M(load)} m wide and ${M(tall)} m high, and is moved through the middle. Does it fit?`, fits ? 'Yes' : 'No', [`Its edges are at $x = ${inset}$ and $x = ${w - inset}$, where the height is $${a} \\times ${inset} \\times ${w - inset} = ${y}$ m`, `${M(tall)} is ${fits ? 'less' : 'more'} than ${M(y)}, so it ${fits ? 'fits' : 'does not fit'}`], ['Finds the height at the edges of the load', 'Compares the heights and concludes']],
    ]);
}
const SHARED = [['A bus costs', 'people', 'to hire', 400, 1800], ['A holiday house costs', 'friends', 'to rent', 900, 2400], ['A band costs', 'guests', 'to book', 1200, 3600], ['A boat costs', 'people', 'to charter', 600, 2400], ['A hall costs', 'members', 'to hire', 300, 1200], ['A gift costs', 'workmates', 'to buy', 120, 480]];
export function sharedCost(rng) {
    const [what, who, to, lo, hi] = rcFresh(rng, SHARED, 's12 long shared'), C = step(rng, lo, hi, 60), fs = [6, 8, 10, 12, 15, 20, 24, 30].filter(v => C % v === 0), a = rc(rng, fs), most = rc(rng, [15, 25, 35, 45, 55]), need = C / most, least = Math.ceil(need);
    if (Number.isInteger(need) || least < 4 || C / a < 5 || least === a || onEdge(need, 2)) return null;
    return long(`${what} ${cash(C)} ${to}. The cost is shared equally by $n$ ${who}.`, [
        ['Write a formula for the cost $C$ for each person, in dollars.', `$C = \\frac{${C}}{n}$`, [`Divide the whole cost by the number of ${who}: $C = \\frac{${C}}{n}$`], ['Writes the formula']],
        [`Find the smallest number of ${who} for which each pays no more than ${cash(most)}.`, M(least), [`$${C} \\div ${most} ${eq(need, +need.toFixed(2))} ${need.toFixed(2)}$`, `${M(least - 1)} is too few, so at least ${M(least)} are needed`], [`Divides by ${M(most)}`, 'Rounds up']],
        ['Explain what happens to $C$ as $n$ becomes very large, and why $C$ is never zero.', 'It gets closer to zero but never reaches it', [`$C$ gets closer and closer to $0$, but ${cash(C)} shared by any number of ${who} is always more than nothing`], ['Describes the trend and gives a reason']],
    ]);
}

// ── Ratios and rates ────────────────────────────────────────────────────────────
const MIXES = [
    ['Concrete', ['cement', 'sand', 'gravel'], [[1, 2, 3], [1, 2, 4], [1, 3, 4]], 'kg', [120, 480], 20, [8, 14]], ['A potting mix', ['compost', 'sand', 'bark'], [[3, 1, 2], [2, 1, 3], [4, 1, 3]], 'L', [60, 240], 25, [7, 15]],
    ['A trail mix', ['nuts', 'raisins', 'seeds'], [[4, 3, 1], [3, 2, 1], [5, 2, 1]], 'kg', [24, 96], 5, [30, 60]], ['A bird feed', ['corn', 'wheat', 'millet'], [[3, 2, 1], [4, 3, 1], [5, 3, 2]], 'kg', [40, 200], 15, [18, 32]],
    ['A plaster', ['lime', 'sand', 'clay'], [[2, 5, 1], [1, 4, 1], [2, 6, 1]], 'kg', [90, 360], 20, [12, 24]], ['A fruit punch', ['juice', 'lemonade', 'tea'], [[3, 2, 1], [5, 3, 2], [4, 3, 1]], 'L', [12, 60], 2, [3, 6]],
];
export function mixOrder(rng) {
    const [what, names, rs, u, [lo, hi], pack, [p0, p1]] = rcFresh(rng, MIXES, 's12 long mix'), r = rc(rng, rs), t = r[0] + r[1] + r[2], one = ri(rng, Math.ceil(lo / t), Math.floor(hi / t)), V = one * t, a = one * r[0], packs = Math.ceil(a / pack), price = ri(rng, p0, p1);
    if (a % pack === 0 || packs < 2) return null;
    return long(`${what} is made from ${names[0]}, ${names[1]} and ${names[2]} in the ratio $${r.join(' : ')}$. A job needs ${M(V)} ${u}.`, [
        ['How much of each is needed?', names.map((m, i) => `${M(one * r[i])} ${u} of ${m}`).join(', '), [`There are $${r.join(' + ')} = ${t}$ parts, and one part is $${V} \\div ${t} = ${one}$ ${u}`, `The amounts are ${names.map((m, i) => `${M(one * r[i])} ${u} of ${m}`).join(', ')}`], ['Finds the size of one part', 'Finds all three amounts']],
        [`${cap(names[0])} is sold only in ${M(pack)} ${u} packs, at ${cash(price)} each. Find the cost of the ${names[0]}.`, cash(packs * price), [`$${a} \\div ${pack} = ${round(a / pack, 4)}$, so ${M(packs)} packs are needed`.replace(/= (\d+\.\d{3,})\$/, (_, v) => `\\approx ${(+v).toFixed(2)}$`), `$${packs} \\times ${price} = ${cashTex(packs * price)}$`], ['Rounds up to whole packs', 'Finds the cost']],
    ]);
}
const TRIPS = ['a family wedding', 'a music festival', 'a job interview', 'a netball carnival', 'the snow', 'a camping trip'];
export function tripCost(rng) {
    const to = rcFresh(rng, TRIPS, 's12 long trip'), d = 10 * ri(rng, 18, 60), L = rc(rng, [6, 6.5, 7, 7.5, 8, 9, 10]), p = rc(rng, [1.8, 1.9, 1.95, 2.05, 2.1]), fuel = round(d / 100 * L, 4), c = fuel * p, v = rc(rng, [75, 80, 90, 100]), mins = d / v * 60, kwh = rc(rng, [15, 16, 18, 20]), k = rc(rng, [0.3, 0.4, 0.5]), e = d / 100 * kwh * k;
    if (!Number.isInteger(mins) || mins % 60 === 0 || ![c, e, c - e].every(x => payable(x) && Math.abs(x - cents(x)) < 1e-9) || c <= e) return null;
    const h = Math.floor(mins / 60);
    return long(`A family drives ${M(d)} km to ${to}. Their car uses ${M(L)} L of petrol per ${M(100)} km, and petrol costs ${cash(p)} per litre.`, [
        ['Find the cost of the petrol.', cash(cents(c)), [`$${d} \\div 100 \\times ${L} = ${fuel}$ L`, `$${fuel} \\times ${p} = ${cashTex(cents(c))}$`], ['Finds the amount of petrol', 'Finds the cost']],
        [`The average speed is ${M(v)} km/h. How long does the drive take, in hours and minutes?`, `${M(h)} h ${M(mins % 60)} min`, [`$${d} \\div ${v} = ${round(d / v, 4)}$ h, which is ${M(h)} h ${M(mins % 60)} min`.replace(/= (\d+\.\d{3,})\$/, (_, x) => `\\approx ${(+x).toFixed(2)}$`)], ['Finds the time in hours and minutes']],
        [`An electric car uses ${M(kwh)} kWh per ${M(100)} km, at ${cash(k)} per kWh. How much less would the trip cost?`, cash(cents(c - e)), [`$${d} \\div 100 \\times ${kwh} \\times ${k} = ${cashTex(cents(e))}$`, `$${cents(c)} - ${cents(e)} = ${cashTex(cents(c - e))}$`], ['Finds the cost for the electric car', 'Finds the difference']],
    ]);
}

// ── Money ───────────────────────────────────────────────────────────────────────
const GOALS = ['a holiday', 'a car', 'a house deposit', 'a wedding', 'a new kitchen', 'a course'];
export function simpleOrCompound(rng) {
    const P = step(rng, 4000, 20000, 500), y = ri(rng, 3, 6), c = rc(rng, [3.5, 4, 4.5, 5, 5.5]), s = round(c + rc(rng, [0.2, 0.3, 0.4, 0.5]), 1), A = P * (1 + s / 100 * y), B = P * (1 + c / 100) ** y, late = 20;
    if (!payable(B) || Math.abs(A - cents(A)) > 1e-9 || Math.abs(A - B) < 5) return null;
    const a = cents(A), b = cents(B), better = a > b ? 'X' : 'Y';
    return long(`${cash(P)} is saved for ${rcFresh(rng, GOALS, 's12 long save')}. Account X pays ${M(s)}% p.a. simple interest. Account Y pays ${M(c)}% p.a., compounding yearly.`, [
        [`Find the value of each account after ${M(y)} years, to the nearest cent.`, `X: ${cash(a)}, Y: ${cash(b)}`, [`X: $${P} + ${P} \\times ${round(s / 100, 4)} \\times ${y} = ${cashTex(a)}$`, `Y: $${P} \\times ${round(1 + c / 100, 4)}^${y} ${toCent(B)}$`], ['Finds the value with simple interest', 'Finds the value with compound interest']],
        ['Which account is better, and by how much?', `${better}, by ${cash(cents(Math.abs(a - b)))}`, [`$${Math.max(a, b)} - ${Math.min(a, b)} = ${cashTex(cents(Math.abs(a - b)))}$, so ${better} is better`], ['Names the better account and the difference']],
        [`The money is left for ${M(late)} years instead. Explain why account Y is the better choice.`, 'It earns interest on its interest', ['Account Y earns interest on its interest, so it grows by more each year, but account X grows by the same amount each year'], ['Compares growth that increases with growth that stays the same']],
    ]);
}
const BORROW = ['a car', 'a boat', 'a renovation', 'a caravan', 'solar panels', 'a motorbike'];
const pay = (L, r, N) => cents(L * r / (1 - (1 + r) ** -N));
/** A spreadsheet of one loan, its interest, and a second offer to compare it with. */
export function loanChoice(rng) {
    const L = step(rng, 8000, 30000, 1000), p = rc(rng, [6, 7.2, 8.4, 9, 9.6, 10.8, 12]), r = round(p / 1200, 6), N = rc(rng, [24, 36, 48]), R = pay(L, r, N), N2 = N + 12, q = round(p - rc(rng, [0.6, 1.2, 2.4]), 1), R2 = pay(L, q / 1200, N2);
    const i1 = cents(L * r), b1 = cents(L + i1 - R), I2 = b1 * r, i2 = cents(I2), b2 = cents(b1 + i2 - R), t1 = cents(R * N), t2 = cents(R2 * N2);
    if (onEdge(I2, 2) || Math.abs(L * r - i1) > 1e-9 || t2 - t1 < 20 || R2 > R) return null;
    return long(`A loan of ${cash(L)} for ${rcFresh(rng, BORROW, 's12 long borrow')} charges ${M(p)}% p.a., compounding monthly. It is repaid with ${M(N)} equal monthly payments of ${cash(R)}. The spreadsheet shows the first two months.`, [
        ['Find the missing interest and the missing balance, to the nearest cent.', `${cash(i2)} and ${cash(b2)}`, [`$${b1} \\times ${r} ${toCent(I2)}$`, `$${b1} + ${i2} - ${R} = ${cashTex(b2)}$`], ['Finds the interest for month 2', 'Finds the balance after month 2']],
        ['How much interest is paid over the whole loan?', cash(cents(t1 - L)), [`$${N} \\times ${R} - ${L} = ${cashTex(cents(t1 - L))}$`], ['Subtracts the loan from the total paid']],
        [`A second lender offers ${M(N2)} payments of ${cash(R2)}. Recommend one loan, using the payments and the total cost.`, 'The first, unless the payments are too high', [`The second costs $${N2} \\times ${R2} = ${cashTex(t2)}$, which is $${t2} - ${t1} = ${cashTex(cents(t2 - t1))}$ more`, `The first loan costs less overall. The second suits someone who can't pay ${cash(R)} each month`], ['Finds the total for the second loan', 'Recommends a loan, with a reason from both figures']],
    ], { diagram: sheet(['Month', 'Start ($)', 'Interest ($)', 'End ($)'], [['1', L, i1, b1].map(String), ['2', String(b1), '?', '?']]) });
}
export function annuityRateChange(rng) {
    const R = step(rng, 2000, 9000, 500), p = rc(rng, [4, 5, 6]), q = rc(rng, [3, 4, 5].filter(v => v < p)), goal = rcFresh(rng, GOALS, 's12 long annuity');
    const i2 = R * p / 100, b2 = cents(2 * R + i2), I3 = b2 * q / 100, would = b2 * p / 100;
    if (![i2, I3, would].every(v => payable(v) && !onEdge(v, 2))) return null;
    const i3 = cents(I3), B3 = cents(b2 + i3 + R), lost = cents(cents(would) - i3);
    return long(`${cash(R)} is paid into an account for ${goal} at the end of each year. Interest is ${M(p)}% p.a., compounding yearly. After two years the rate falls to ${M(q)}% p.a.`, [
        [`Show that the balance is ${cash(b2)} at the end of the second year.`, null, [`The first payment earns $${R} \\times ${p / 100} = ${cashTex(cents(i2))}$ in the second year`, `$${R} + ${cents(i2)} + ${R} = ${cashTex(b2)}$`], ['Finds the interest in the second year', 'Adds the second payment']],
        ['Find the balance at the end of the third year, to the nearest cent.', cash(B3), [`$${b2} \\times ${q / 100} ${toCent(I3)}$`, `$${b2} + ${i3} + ${R} = ${cashTex(B3)}$`], ['Finds the interest at the new rate', 'Adds the interest and the payment']],
        ['How much interest is lost in the third year because of the lower rate?', cash(lost), [`At the old rate the interest is $${b2} \\times ${p / 100} ${toCent(would)}$, and $${cents(would)} - ${i3} = ${cashTex(lost)}$`], ['Compares the interest at the two rates']],
    ]);
}

// ── Networks ────────────────────────────────────────────────────────────────────
export function bestValue(rng) {
    const F = flowNet(rng, 'long value', 5);
    if (!single(F) || cutEdges(F.net, F.max.side).length < 2) return null;
    const s = F.c.range[2] ?? 1, [i, j] = shuffled(rng, cutEdges(F.net, F.max.side)), k = s * ri(rng, 3, 8), l = s * ri(rng, 3, 8), after = (e, by) => maxFlow(changed(F.net, e, F.net.edges[e][2] + by), 'S', 'T').value - F.max.value, a = after(i, k), b = after(j, l);
    const A = a * 50 * ri(rng, 3, 16), B = b * 50 * ri(rng, 3, 16);
    // The cheaper upgrade is not the better value, so the cost for each unit has to be found.
    if (!a || !b || A / a === B / b || A === B || (A / a < B / b) === (A < B)) return null;
    const win = A / a < B / b ? i : j;
    return long(`${F.c.is} One edge can be upgraded. Raising ${nameOf(F.net, i)} by ${M(k)} costs ${cash(A)}. Raising ${nameOf(F.net, j)} by ${M(l)} costs ${cash(B)}.`, [
        ['Find the maximum flow now, and name a cut that shows it.', `${M(F.max.value)}${F.c.unit}`, [minWork(F).replace(/, and a flow.*/, ''), 'No flow can be more than the capacity of a cut, and this much can be sent'], ['Finds the minimum cut', 'Gives the maximum flow']],
        ['By how much does each upgrade raise the maximum flow?', `${nameOf(F.net, i)}: ${M(a)}, ${nameOf(F.net, j)}: ${M(b)}`, [`With ${nameOf(F.net, i)} raised it is ${M(F.max.value + a)}, an increase of ${M(a)}`, `With ${nameOf(F.net, j)} raised it is ${M(F.max.value + b)}, an increase of ${M(b)}`], ['Finds the first increase', 'Finds the second increase']],
        ['Which upgrade is the better value?', nameOf(F.net, win), [`$${A} \\div ${a} = ${A / a}$ and $${B} \\div ${b} = ${B / b}$ dollars for each extra unit of flow, so ${nameOf(F.net, win)} is the better value`], ['Compares the cost for each extra unit']],
    ], { diagram: drawFlow(F.net), answerDiagram: maxDiagram(F) });
}
export function worthIt(rng) {
    const Q = project(rng, 'long worth', rc(rng, [7, 8])), s = Q?.P.range[2] ?? 1, k = Q && rc(rng, Q.scan.activities.filter(a => a.critical && a.time > 2 * s)), slow = Q && rc(rng, Q.scan.activities.filter(a => !a.critical && a.float > 0));
    if (!k || !slow || s > 1) return null;
    const c = ri(rng, 1, k.time - 1), now = retime(Q, k.name, k.time - c), saved = Q.scan.time - now.time, each = 50 * ri(rng, 4, 16), cost = 50 * ri(rng, 5, 40), gain = saved * each;
    if (saved < 1 || saved === c && c === 1 || now.paths.length !== 1 || Math.abs(gain - cost) < 100) return null;
    return long(`${start(Q)}`, [
        ['Find the critical path and the shortest time for the project.', `${Q.path.join('')}, ${timed(Q, Q.scan.time)}`, [`The longest path is ${Q.path.join('')}`, `Its length is ${pathSum(Q)}`], ['Finds the critical path', 'Finds its length']],
        [`What is the float time of ${slow.name}?`, timed(Q, slow.float), [`The latest start is ${M(slow.lst)} and the earliest start is ${M(slow.est)}: $${slow.lst} - ${slow.est} = ${slow.float}$`], ['Subtracts the two starting times']],
        [`For ${cash(cost)}, ${k.name} can be cut by ${timed(Q, c)}. Each ${Q.P.unit.slice(0, -1)} saved on the project is worth ${cash(each)}. Is it worth paying?`, gain > cost ? 'Yes' : 'No', [`The longest path is then ${now.paths[0].join('')}, and the project takes ${M(now.time)}, which saves ${M(saved)}`, `$${saved} \\times ${each} = ${gain}$, which is ${gain > cost ? 'more' : 'less'} than ${M(cost)}, so it is ${gain > cost ? '' : 'not '}worth paying`], ['Finds the new time for the project', 'Compares the value with the cost']],
    ], { diagram: drawProject(Q) });
}
export function planFromTable(rng) {
    const Q = project(rng, 'long plan', rc(rng, [6, 7])), slow = Q && rc(rng, Q.scan.activities.filter(a => a.float > 0));
    if (!slow) return null;
    const late = slow.float + ri(rng, 1, 3) * (Q.P.range[2] ?? 1), then = retime(Q, slow.name, slow.time + late), gap = then.time - Q.scan.time;
    if (late - slow.float !== gap) return null;
    return long(`The table is for a project: ${Q.P.is}.`, [
        ['Draw the network for the project.', 'See the network', ['Start with the activities that have nothing before them', 'Join each of the others to the activities that must come just before it'], ['Starts and ends the network correctly', 'Places every activity correctly']],
        ['Find the shortest time for the project.', timed(Q, Q.scan.time), [`The longest path is ${Q.path.join('')}: ${pathSum(Q)}`], ['Finds the length of the longest path']],
        [`${slow.name} takes ${timed(Q, late)} longer than planned. How much later does the project finish?`, timed(Q, gap), [`${slow.name} is not on the critical path, and its float time is ${M(slow.float)}`, `The project is late by $${late} - ${slow.float} = ${gap}$`], ['Finds the float time', 'Subtracts it from the delay']],
    ], { diagram: tableOf(Q), answerDiagram: drawProject(Q) });
}

// ── Trigonometry ────────────────────────────────────────────────────────────────
const RAMPS = [['A wheelchair ramp', 5], ['A loading ramp', 12], ['A skate ramp', 30], ['A boat ramp', 9], ['A car park ramp', 11], ['A slide', 35]];
const deg = (r) => r * 180 / Math.PI, rad = (d) => d * Math.PI / 180;
export function rampRule(rng) {
    const [what, most] = rcFresh(rng, RAMPS, 's12 long ramp'), rise = round(0.4 + 0.1 * ri(rng, 0, 20), 1), a = most + rc(rng, [-1, 1]) * (0.6 + rng() * 1.6), run = round(rise / Math.tan(rad(a)), 1), t = deg(Math.atan(rise / run)), len = Math.hypot(rise, run), least = rise / Math.tan(rad(most));
    if (run < 0.6 || onEdge(t, 1) || onEdge(len, 2) || onEdge(least, 1) || Math.abs(t - most) < 0.3) return null;
    const ok = t <= most;
    return long(`${what} rises ${M(rise)} m over a horizontal distance of ${M(run)} m. The rule is that its angle to the ground is at most $${most}^\\circ$.`, [
        ['Find the length of the sloping surface, to 2 decimal places.', `${M(len.toFixed(2))} m`, [`$\\sqrt{${rise}^2 + ${run}^2} ${eq(len, +len.toFixed(2))} ${len.toFixed(2)}$`], ["Uses Pythagoras' theorem"]],
        ['Find the angle to the ground, to 1 decimal place. Does it meet the rule?', `$${t.toFixed(1)}^\\circ$, ${ok ? 'yes' : 'no'}`, [`$\\tan\\theta = \\frac{${rise}}{${run}}$, so $\\theta \\approx ${t.toFixed(1)}^\\circ$`, `$${t.toFixed(1)}^\\circ$ is ${ok ? 'less' : 'more'} than $${most}^\\circ$, so it ${ok ? 'meets' : 'does not meet'} the rule`], ['Finds the angle', 'Compares it with the rule']],
        ['Find the shortest horizontal distance that the rule allows for this rise, to 1 decimal place.', `${M(least.toFixed(1))} m`, [`$${rise} \\div \\tan ${most}^\\circ \\approx ${least.toFixed(1)}$`], ['Uses the greatest angle allowed']],
    ]);
}
const LEGS = [['A ship', 'km', 20, 60], ['A plane', 'km', 120, 400], ['A hiker', 'km', 3, 12], ['A yacht', 'km', 8, 30], ['A drone', 'm', 200, 900], ['A kayak', 'km', 4, 14]];
const three = (b) => `${String(b).padStart(3, '0')}^\\circ`;
export function legsAndReturn(rng) {
    const [who, u, lo, hi] = rcFresh(rng, LEGS, 's12 long legs'), t1 = ri(rng, 20, 80), turn = ri(rng, 45, 120), t2 = t1 + turn, a = ri(rng, lo, hi), b = ri(rng, lo, hi), Qa = 180 - turn, d2 = a * a + b * b - 2 * a * b * Math.cos(rad(Qa)), d = Math.sqrt(d2), P = deg(Math.acos((a * a + d2 - b * b) / (2 * a * d))), P0 = Math.round(P), back = t1 + P0 + 180;
    if (a === b || onEdge(d, 1) || onEdge(P, 0) || t2 > 178 || back >= 360 || P > 85) return null;
    const ds = d.toFixed(1), P2 = deg(Math.asin(b * Math.sin(rad(Qa)) / +ds));
    if (Math.round(P2) !== P0) return null;
    return long(`${who} travels ${M(a)} ${u} from $P$ to $Q$ on a bearing of $${three(t1)}$, then ${M(b)} ${u} from $Q$ to $R$ on a bearing of $${three(t2)}$.`, [
        [`Show that $\\angle PQR = ${Qa}^\\circ$.`, null, [`The bearing of $P$ from $Q$ is $${t1} + 180 = ${t1 + 180}$, and $${t1 + 180} - ${t2} = ${Qa}$`], ['Uses the bearings at $Q$']],
        ['Find the distance $PR$, to 1 decimal place.', `${M(ds)} ${u}`, [`$PR^2 = ${a}^2 + ${b}^2 - 2 \\times ${a} \\times ${b} \\times \\cos ${Qa}^\\circ$`, `$PR \\approx ${ds}$`], ['Uses the cosine rule', 'Finds the distance']],
        ['Find the bearing of $P$ from $R$, to the nearest degree.', `$${three(back)}$`, [`$\\sin \\angle QPR = \\frac{${b} \\times \\sin ${Qa}^\\circ}{${ds}}$, so $\\angle QPR \\approx ${P0}^\\circ$`, `The bearing of $R$ from $P$ is $${t1} + ${P0} = ${t1 + P0}$, so the bearing back is $${t1 + P0} + 180 = ${back}$`], ['Finds the angle at $P$', 'Turns it into the bearing back']],
    ]);
}

// ── Probability and the normal distribution ─────────────────────────────────────
const wins = (f) => times(36, i => [1 + i % 6, 1 + Math.floor(i / 6)]).filter(([a, b]) => f(a, b)).length;
const GAMES = [['the total is more than $9$', (a, b) => a + b > 9], ['the two numbers are the same', (a, b) => a === b], ['the total is $7$', (a, b) => a + b === 7], ['both numbers are more than $4$', (a, b) => a > 4 && b > 4], ['the total is less than $5$', (a, b) => a + b < 5], ['the product is $12$', (a, b) => a * b === 12], ['exactly one number is $6$', (a, b) => (a === 6) !== (b === 6)]];
export function feteGame(rng) {
    const [what, f] = rcFresh(rng, GAMES, 's12 long fete'), w = wins(f), cost = rc(rng, [1, 2, 3]), prize = rc(rng, [5, 6, 8, 10, 12, 15]), plays = 36 * ri(rng, 2, 8), people = plays * w / 36, left = plays * cost - people * prize;
    if (Math.abs(left) < 10) return null;
    return long(`At a fete, a player pays ${cash(cost)} to roll two dice. The player wins ${cash(prize)} if ${what}.`, [
        ['How many of the $36$ outcomes win?', M(w), [`Mark the winning outcomes in a $6$ by $6$ array: there are ${M(w)}`], ['Counts the outcomes']],
        [`${M(plays)} people play. How many are expected to win?`, M(people), [`$\\frac{${w}}{36} \\times ${plays} = ${people}$`], ['Multiplies the probability by the number of players']],
        ['Will the game raise money for the school? Support your answer with calculations.', left > 0 ? `Yes, about ${cash(left)}` : `No, it loses about ${cash(-left)}`, [`The players pay $${plays} \\times ${cost} = ${cashTex(plays * cost)}$, and the prizes cost $${people} \\times ${prize} = ${cashTex(people * prize)}$`, `$${Math.max(plays * cost, people * prize)} - ${Math.min(plays * cost, people * prize)} = ${cashTex(Math.abs(left))}$, so the game is expected to ${left > 0 ? 'make' : 'lose'} money`], ['Finds the money paid in and the cost of the prizes', 'Finds the difference and concludes']],
    ]);
}
const TESTS = [['emails', 'spam', 'a spam filter', 'flags'], ['phones on a production line', 'faulty', 'a scanner', 'flags'], ['bank payments', 'fraud', 'a security check', 'flags'], ['plants in a nursery', 'infected', 'a field test', 'marks'], ['parcels', 'damaged', 'a camera', 'flags'], ['apples on a conveyor', 'bruised', 'a sorting machine', 'marks']];
export function testAccuracy(rng) {
    const [things, bad, test, flags] = rcFresh(rng, TESTS, 's12 long test'), N = 1000 * ri(rng, 1, 5), p = rc(rng, [2, 4, 5, 10]), hit = rc(rng, [80, 90, 95]), fa = rc(rng, [5, 10, 20]), B = N * p / 100, t = B * hit / 100, G = N - B, f = G * fa / 100, all = t + f, pr = t / all * 100;
    if (![t, f].every(Number.isInteger) || onEdge(pr, 0)) return null;
    const A = Math.round(pr);
    return long(`Of ${n(N)} ${things}, ${M(p)}% are ${bad}. ${cap(test)} ${flags} ${M(hit)}% of those that are ${bad}, and also ${M(fa)}% of the others.`, [
        [`Complete the two-way table.`, `${bad}: ${n(t)} and ${n(B - t)}; not ${bad}: ${n(f)} and ${n(G - f)}`, [`${cap(bad)}: $${p / 100} \\times ${N} = ${B}$, and $${hit / 100} \\times ${B} = ${t}$ are flagged, which leaves $${B} - ${t} = ${B - t}$`, `Not ${bad}: $${N} - ${B} = ${G}$, and $${fa / 100} \\times ${G} = ${f}$ are flagged, which leaves $${G} - ${f} = ${G - f}$`], [`Completes the row for ${bad}`, 'Completes the other row']],
        [`One that is flagged is chosen at random. Find the probability that it is ${bad}, to the nearest percent.`, `${M(A)}%`, [`$${t} + ${f} = ${all}$ are flagged, and $\\frac{${t}}{${all}} ${eq(t / all, A / 100)} ${A / 100}$, or ${M(A)}%`], ['Divides by the number that are flagged']],
        [`A manager says: "It is right ${M(hit)}% of the time, so nearly all of those flagged are ${bad}." Comment on this.`, `It is not right: only ${M(A)}% are`, [`Most are not ${bad}, so the ${n(f)} wrong flags ${f > t ? 'outnumber' : 'are many beside'} the ${n(t)} right ones, and only ${M(A)}% of those flagged are ${bad}`], ['Uses the false flags to answer the claim']],
    ], { diagram: table(['', 'Flagged', 'Not flagged', 'Total'], [[cap(bad), '?', '?', '?'], [`Not ${bad}`, '?', '?', '?'], ['Total', '', '', String(N)]]) });
}
const FILLS = [['cartons of juice', 'mL', 1000, [4, 5, 6]], ['bags of rice', 'g', 2000, [8, 10, 12]], ['jars of honey', 'g', 500, [3, 4, 5]], ['tins of paint', 'mL', 4000, [10, 15, 20]], ['packets of seeds', 'g', 50, [1, 1.5, 2]], ['bottles of shampoo', 'mL', 400, [3, 4, 5]]];
export function fillMachine(rng) {
    const [what, u, label, sds] = rcFresh(rng, FILLS, 's12 long fill'), sd = rc(rng, sds), mu = label + sd, N = 1000 * ri(rng, 2, 9), low = N * 0.16, k = rc(rng, [[2, 2.5], [3, 0.15]]), need = label + k[0] * sd;
    return long(`A machine fills ${what}. The amounts are normally distributed with a mean of ${n(mu)} ${u} and a standard deviation of ${n(sd)} ${u}. The label says ${n(label)} ${u}.`, [
        [`Find the $z$-score of ${n(label)} ${u}.`, M(-1), [`$\\frac{${label} - ${mu}}{${sd}} = -1$`], ['Finds the $z$-score']],
        [`How many of ${n(N)} ${what} would hold less than the label says?`, n(low), ['$(100 - 68) \\div 2 = 16$, so $16\\%$ are below a $z$-score of $-1$', `$0.16 \\times ${N} = ${low}$`], ['Finds the percentage below', 'Finds the number']],
        [`The mean is raised, with the same standard deviation, so that only $${k[1]}\\%$ hold less than the label says. Find the new mean.`, `${n(need)} ${u}`, [`$${k[1]}\\%$ are below a $z$-score of $-${k[0]}$, so the label must be ${M(k[0])} standard deviations below the mean`, `$${label} + ${k[0]} \\times ${sd} = ${need}$`], ['Finds the $z$-score that is needed', 'Finds the new mean']],
    ]);
}
