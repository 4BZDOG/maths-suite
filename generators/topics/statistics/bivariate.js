// =============================================================
// generators/topics/statistics/bivariate.js
// A line of best fit used as a model (MA5-DAT-C-02). What x and y stand for comes from shared/trends.js.
//   Easy   — predict y
//   Medium — work back to x, say what the gradient and the intercept mean, or name the correlation on a plot
//   Hard   — residuals, a change over several units, the gradient from two predictions, or a mistake to correct
// Questions read from the drawing are in generators/exam/trendPictures.js.
// =============================================================
import { par, rc, ri } from '../../genUtils.js';
import { number, word } from '../../shared/answers.js';
import { firstOf } from '../../shared/retry.js';
import { X_MAX, equation, gridTrend, plus, said, trend, where, wholeModel, yValue } from '../../shared/trends.js';
import { times } from '../../shared/summary.js';

const attempt = firstOf(200);
const model = (M) => `$${equation(M.m, M.c)}$, ${where(M.T)}`;
const at = (M, x) => M.m * x + M.c;
const put = (M, x) => `${M.m}(${x})${plus(M.c)}`;

/** The model drawn through some points close to it. */
function drawn(rng, M) {
    const jitter = Math.max(1, Math.ceil(Math.abs(M.m) / 2)), pts = times(8, (i) => [i + 1, Math.max(1, at(M, i + 1) + rc(rng, [-1, 0, 1]) * jitter)]);
    const top = Math.max(at(M, 0), at(M, X_MAX), ...pts.map(p => p[1])), row = top > 50 ? 20 : top > 25 ? 10 : 5;
    return { type: 'scatter', pts, line: { m: M.m, c: M.c }, xMax: X_MAX, yMax: row * Math.ceil(top / row), xTitle: M.T.axes[0], yTitle: M.T.axes[1] };
}

const KINDS = {
    Easy: [
        function predict(rng) {
            const M = wholeModel(rng), x = ri(rng, 2, X_MAX), y = at(M, x);
            if (y < 1) return null;
            return {
                clue: rc(rng, [
                    `A line of best fit is ${model(M)}. Predict $y$ when $x = ${x}$.`,
                    `The equation of the line of best fit is ${model(M)}. Find $y$ when $x = ${x}$.`,
                    `Using the line of best fit $${equation(M.m, M.c)}$, calculate the predicted value of $y$ for $x = ${x}$.`,
                    `The line of best fit is ${model(M)}. What is the predicted ${M.T.y} when $x = ${x}$?`,
                ]),
                answer: String(y), answerDisplay: `$y = ${y}$`, worked: `$y = ${put(M, x)} = ${y}$`, diagram: drawn(rng, M),
            };
        },
    ],
    Medium: [
        function workBack(rng) {
            const M = wholeModel(rng), x = ri(rng, 2, X_MAX), y = at(M, x);
            if (y < 1) return null;
            return {
                clue: rc(rng, [
                    `A line of best fit is ${model(M)}. Find $x$ when $y = ${y}$.`,
                    `Using the line of best fit $${equation(M.m, M.c)}$, find $x$ when $y = ${y}$.`,
                    `For the line of best fit ${model(M)}, what value of $x$ gives $y = ${y}$?`,
                ]),
                answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$${y} = ${M.m}x${plus(M.c)}$, so $x = \\frac{${y} - ${M.c}}{${M.m}} = ${x}$`, diagram: drawn(rng, M),
            };
        },
        function gradient(rng) {
            const M = wholeModel(rng), up = M.m > 0;
            return {
                clue: rc(rng, [
                    `A line of best fit is ${model(M)}. State the gradient (the change in $y$ for each extra ${M.T.one}).`,
                    `The line of best fit is $${equation(M.m, M.c)}$. By how much does $y$ change for each $1$-unit increase in $x$?`,
                ]),
                ...number(M.m), worked: `The gradient is $${M.m}$: $y$ ${up ? 'increases' : 'decreases'} by $${Math.abs(M.m)}$ for each $1$-unit increase in $x$.`,
            };
        },
        function intercept(rng) {
            const T = trend(rng, (t) => t.none), M = { T, m: ri(rng, ...T.m), c: ri(rng, ...T.c) };
            return {
                clue: rc(rng, [
                    `A line of best fit is ${model(M)}. What does the model predict for ${T.none} (the $y$-intercept)?`,
                    `The line of best fit is ${model(M)}. Predict the ${T.y} of ${T.none}, when $x = 0$.`,
                ]),
                ...yValue(T, M.c), worked: `At $x = 0$, $y = ${put(M, 0)} = ${M.c}$.`,
            };
        },
        function correlation(rng) {
            const kind = rc(rng, ['positive', 'negative', 'none']);
            if (kind === 'none') {
                const pts = times(9, (i) => [i + 1, ri(rng, 4, 40)]);
                if (Math.abs(corr(pts)) > 0.12) return null;
                const [x, y] = rc(rng, [['Shoe size', 'Quiz score'], ['Letters in name', 'Hours of sport a month'], ['House number', 'Age (years)']]);
                return { ...ask(rng), ...word('none'), worked: 'The points show no pattern: there is no correlation.', diagram: { type: 'scatter', essential: true, pts, xMax: X_MAX, yMax: 40, xTitle: x, yTitle: y } };
            }
            const G = gridTrend(rng, { T: trend(rng, (t) => (t.m[0] > 0) === (kind === 'positive')) });
            if (!G || Math.abs(corr(G.pts)) < 0.8) return null;
            return { ...ask(rng), ...word(kind), worked: `As $x$ increases, $y$ ${kind === 'positive' ? 'increases' : 'decreases'}: a ${kind} correlation.`, diagram: G.plot(false) };
        },
    ],
    Hard: [
        function residual(rng) {
            const M = wholeModel(rng), x = ri(rng, 2, X_MAX), y = at(M, x), r = ri(rng, 1, 6) * rc(rng, [-1, 1]);
            if (y + r < 1) return null;
            return {
                clue: rc(rng, [
                    `A ${M.T.thing} with $x = ${x}$ has an actual $y = ${y + r}$. Using ${model(M)}, find the {{concept:residual}} (actual minus predicted $y$).`,
                    `The line of best fit ${model(M)}, predicts $y$ at $x = ${x}$. If the actual value is $y = ${y + r}$, what is the residual?`,
                ]),
                ...number(r), worked: `Predicted $y = ${put(M, x)} = ${y}$; residual $= ${y + r} - ${y} = ${r}$`,
            };
        },
        function modelBack(rng) {
            const M = wholeModel(rng), x = ri(rng, 3, X_MAX), y = at(M, x);
            if (y < 1) return null;
            return {
                clue: rc(rng, [
                    `Using ${model(M)}, what $x$-value gives a predicted ${M.T.y} of ${said(M.T, y)}?`,
                    `A model is ${model(M)}. Work backwards: at what $x$ is the predicted ${M.T.y} equal to ${said(M.T, y)}?`,
                ]),
                answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$${y} = ${M.m}x${plus(M.c)}$, so $x = \\frac{${y} - ${M.c}}{${M.m}} = ${x}$`,
            };
        },
        function change(rng) {
            const M = wholeModel(rng), d = ri(rng, 2, 5);
            return {
                clue: rc(rng, [
                    `By how much does the predicted ${M.T.y} change when $x$ increases by $${d}$ units on ${model(M)}?`,
                    `On the line of best fit ${model(M)}, what is the change in the predicted ${M.T.y} when $x$ goes up by $${d}$?`,
                ]),
                ...number(M.m * d), worked: `Change $= ${M.m} \\times ${d} = ${M.m * d}$`,
            };
        },
        function twoPredictions(rng) {
            const M = wholeModel(rng), x1 = ri(rng, 1, 5), x2 = x1 + ri(rng, 2, 5), [y1, y2] = [at(M, x1), at(M, x2)];
            if (Math.min(y1, y2) < 1) return null;
            return {
                clue: rc(rng, [
                    `Predictions from a line of best fit give $y = ${y1}$ when $x = ${x1}$ and $y = ${y2}$ when $x = ${x2}$. Find the gradient of the line.`,
                    `The predicted ${M.T.y} of ${M.T.at(x1)} is ${said(M.T, y1)}, and of ${M.T.at(x2)} it is ${said(M.T, y2)}. Find the gradient of the line of best fit.`,
                ]),
                ...number(M.m), worked: `Gradient $= \\frac{${y2} - ${par(y1)}}{${x2} - ${x1}} = \\frac{${y2 - y1}}{${x2 - x1}} = ${M.m}$`,
            };
        },
        // a student adds the intercept before multiplying
        function mistake(rng) {
            const M = wholeModel(rng), x = ri(rng, 2, X_MAX), y = at(M, x), wrong = M.m * (x + M.c);
            if (y < 1 || wrong === y) return null;
            return {
                clue: `A student substituted $x = ${x}$ into ${model(M)}, and wrote $y = ${M.m} \\times (${x} + ${M.c}) = ${wrong}$. Find the correct predicted value of $y$.`,
                answer: String(y), answerDisplay: `$y = ${y}$`, worked: `Multiply before adding: $y = ${put(M, x)} = ${y}$, so the student's $${wrong}$ is wrong.`,
            };
        },
    ],
};
const ask = (rng) => ({ clue: rc(rng, ['What type of correlation does the scatter plot show: positive, negative or none?', 'Describe the relationship between the two variables shown in the scatter plot (positive, negative or none).']) });

/** Pearson's correlation coefficient. It only checks that a plot shows what its answer says. */
function corr(pts) {
    const n = pts.length, mx = pts.reduce((t, p) => t + p[0], 0) / n, my = pts.reduce((t, p) => t + p[1], 0) / n;
    let xy = 0, xx = 0, yy = 0;
    for (const [x, y] of pts) { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; yy += (y - my) ** 2; }
    return xy / Math.sqrt(xx * yy);
}

export function genBivariate(rng, diff) {
    const kind = rc(rng, KINDS[diff] ?? KINDS.Medium), q = attempt(() => kind(rng));
    return q && { ...q, exact: true };
}
