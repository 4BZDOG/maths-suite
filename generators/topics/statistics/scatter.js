// =============================================================
// generators/topics/statistics/scatter.js
// Scatter plots and association (MA5-DAT-C-02), used by the Statistics
// topic's Stage 5 operations.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3b).
// =============================================================

import { mcq, rc, ri } from '../../genUtils.js';

// ---- Statistics Stage 5 operations -------------------------
// ---- Scatter plots & association (MA5-DAT-C-02) ----------------------
// Data are built from a line (or a curve) plus controlled noise. r is computed
// here only to pick the strength category; it is never written into a clue.
// Categories: strong |r| >= 0.8, moderate 0.5-0.8, weak 0.2-0.5, none < 0.2.
// Generated data sit well inside each band so the category is unambiguous.
const _SCATTER_BAND = { strong: [0.85, 0.99], moderate: [0.55, 0.75], weak: [0.25, 0.45], none: [0, 0.12] };

const _SCATTER_CTX = {
    pos: [['hours of study', 'test score'], ['hours of training each week', 'fitness score'],
          ['number of bedrooms', 'house price (thousands of dollars)'], ['age of a child (years)', 'height (cm)'],
          ['size of a family', 'weekly grocery bill (dollars)']],
    neg: [['age of a car (years)', 'resale value (thousands of dollars)'],
          ['hours of television each day', 'reading time (minutes)'],
          ['distance from the city centre (km)', 'weekly rent (dollars)'],
          ['minutes of exercise each day', 'resting heart rate']],
    none: [['shoe size', 'score on a memory test'], ['hours of sleep', 'number of siblings']],
    curve: [['speed of a car (km/h)', 'braking distance (metres)'], ['side length of a square (cm)', 'area (cm²)']],
};

function _pearsonR(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    return sxy / Math.sqrt(sxx * syy);
}

// Sum of squared residuals of the least-squares line through pts.
function _lsSSE(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
    const b = sxy / sxx, a = my - b * mx;
    return pts.reduce((s, [x, y]) => s + (y - (a + b * x)) ** 2, 0);
}

// n distinct x-values from 1..xHi, sorted.
function _scatterXs(rng, n, xHi) {
    const pool = Array.from({ length: xHi }, (_, i) => i + 1), xs = [];
    while (xs.length < n) xs.push(pool.splice(ri(rng, 0, pool.length - 1), 1)[0]);
    return xs.sort((a, b) => a - b);
}

// Linear cloud with the requested strength band and direction (dir = +1 / -1),
// or a random cloud for 'none'. Rejection-samples the noise; null if it fails.
function _scatterLinearPts(rng, n, xHi, strength, dir) {
    const band = _SCATTER_BAND[strength];
    for (let t = 0; t < 300; t++) {
        const xs = _scatterXs(rng, n, xHi);
        let ys;
        if (strength === 'none') {
            ys = xs.map(() => ri(rng, 1, 25));
        } else {
            const m = dir * ri(rng, 2, 4), c = ri(rng, 2, 8), A = ri(rng, 1, 25);
            ys = xs.map(x => m * x + c + ri(rng, -A, A));
            const lo = Math.min(...ys);
            if (lo < 1) ys = ys.map(v => v + (1 - lo));
        }
        if (Math.max(...ys) > 60) continue;
        const pts = xs.map((x, i) => [x, ys[i]]);
        const r = _pearsonR(pts), a = Math.abs(r);
        if (a < band[0] || a > band[1]) continue;
        // Noise can flip the sign of a weak trend: the stated direction must match the data.
        if (strength !== 'none' && Math.sign(r) !== dir) continue;
        return pts;
    }
    return null;
}

// y = x^2 + c for x = 1..n: a clear non-linear (curved) association.
function _scatterCurvePts(rng) {
    const n = ri(rng, 6, 7), c = ri(rng, 0, 5);
    return Array.from({ length: n }, (_, i) => [i + 1, (i + 1) * (i + 1) + c]);
}

// A near-linear cloud with one far point. The outlier is the point whose
// removal leaves the best-fitting line (checked by residuals, so it is unambiguous).
function _scatterOutlierPts(rng) {
    for (let t = 0; t < 200; t++) {
        const n = ri(rng, 7, 8), xs = _scatterXs(rng, n, 12);
        const m = ri(rng, 2, 4), c = ri(rng, 2, 8);
        const ys = xs.map(x => m * x + c + ri(rng, -1, 1));
        const i = ri(rng, 0, n - 1);
        ys[i] += (rng() < 0.5 ? 1 : -1) * ri(rng, 10, 14);
        const lo = Math.min(...ys);
        const pts = xs.map((x, k) => [x, ys[k] + (lo < 1 ? 1 - lo : 0)]);
        if (Math.max(...pts.map(p => p[1])) > 60) continue;
        const sse = pts.map((_, k) => _lsSSE(pts.filter((_, j) => j !== k)));
        if (sse.indexOf(Math.min(...sse)) !== i) continue;
        if (sse[i] * 4 > Math.min(...sse.filter((_, k) => k !== i))) continue;
        return { pts, outlier: pts[i] };
    }
    return null;
}

export function _genScatter(rng, diff) {
    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    const ctx = (group) => rc(rng, _SCATTER_CTX[group]);
    const xyList = (pts) => pts.map(([x, y]) => `(${x}, ${y})`).join(', ');
    const diagram = (pts) => ({
        type: 'scatter', pts,
        xMax: Math.ceil((Math.max(...pts.map(p => p[0])) + 1) / 2) * 2,
        yMax: Math.ceil((Math.max(...pts.map(p => p[1])) * 1.1) / 5) * 5,
        xTitle: 'x', yTitle: 'y',
    });
    const STRENGTH_PHRASE = {
        strong: 'lie very close to a straight line',
        moderate: 'follow a straight-line trend with some spread',
        weak: 'show only a faint trend, with the points widely spread',
    };
    const ALL_LABELS = ['Strong positive', 'Strong negative', 'Moderate positive', 'Moderate negative',
                        'Weak positive', 'Weak negative', 'No association'];
    const threeWrong = (correct, pool) => {
        const wrong = [];
        const others = pool.filter(l => l !== correct);
        while (wrong.length < 3) { const v = rc(rng, others); if (!wrong.includes(v)) wrong.push(v); }
        return wrong;
    };

    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Describe a scatter plot in words; choose the association from four options.
            const strength = rc(rng, ['strong', 'moderate', 'weak', 'none']);
            const dir = strength === 'none' ? 0 : rc(rng, [1, -1]);
            const [xName, yName] = ctx(dir > 0 ? 'pos' : dir < 0 ? 'neg' : 'none');
            const desc = strength === 'none'
                ? 'show no pattern at all'
                : `${dir > 0 ? 'rise' : 'fall'} from left to right and ${STRENGTH_PHRASE[strength]}`;
            const label = strength === 'none' ? 'No association' : `${cap(strength)} ${dir > 0 ? 'positive' : 'negative'}`;
            const m = mcq(rng, `On a scatter plot of ${yName} against ${xName}, the points ${desc}. Which best describes the association?`,
                [label, ...threeWrong(label, ALL_LABELS)]);
            return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay,
                worked: strength === 'none'
                    ? 'The points show no pattern, so there is no association.'
                    : `As $x$ increases, $y$ ${dir > 0 ? 'increases' : 'decreases'} and the trend is ${strength}, so the association is ${label.toLowerCase()}.` };
        }
        // Independent vs dependent variable, from a context with a real cause and
        // effect (the 'none' pairs, such as siblings and sleep, have none).
        const [xName, yName] = ctx(rc(rng, ['pos', 'neg']));
        const askX = rng() < 0.5;
        // Recall of a role, so a choice between the two variables (no working).
        const stem = rc(rng, askX ? [
            `A researcher investigates the effect of ${xName} on ${yName}. Which is the independent variable?`,
            `A student plots ${yName} against ${xName} on a scatter plot. Which is the independent variable?`,
            `A study looks at how ${yName} changes with ${xName}. Which variable belongs on the horizontal axis of a scatter plot?`,
        ] : [
            `A researcher investigates the effect of ${xName} on ${yName}. Which is the dependent variable?`,
            `A student plots ${yName} against ${xName} on a scatter plot. Which is the dependent variable?`,
            `A study looks at how ${yName} changes with ${xName}. Which variable belongs on the vertical axis of a scatter plot?`,
        ]);
        const ans = cap(askX ? xName : yName);
        const m = mcq(rng, stem, [ans, cap(askX ? yName : xName)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `The independent variable (horizontal axis) is ${xName}; the dependent variable (vertical axis) is ${yName}.` };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // Direction and strength from a table of points written in the clue.
            const strength = rc(rng, ['strong', 'moderate', 'weak']);
            const dir = rc(rng, [1, -1]);
            const pts = _scatterLinearPts(rng, ri(rng, 6, 8), 12, strength, dir);
            if (!pts) return null;
            const [xName, yName] = ctx(dir > 0 ? 'pos' : 'neg');
            const label = `${cap(strength)} ${dir > 0 ? 'positive' : 'negative'}`;
            return { clue: `${cap(xName)} ($x$) and ${yName} ($y$) for some people: $${xyList(pts)}$. Describe the direction and strength of the association.`,
                answer: label, answerDisplay: label,
                worked: `As $x$ increases, $y$ ${dir > 0 ? 'increases' : 'decreases'}; the points ${STRENGTH_PHRASE[strength]}, so the association is ${label.toLowerCase()}.`,
                diagram: diagram(pts) };
        }
        // Predict from a given line of best fit; say interpolation or extrapolation.
        const m = ri(rng, 2, 5), c = ri(rng, 1, 9), a = ri(rng, 2, 5), b = a + ri(rng, 5, 9);
        const inside = rng() < 0.5;
        const p = inside ? ri(rng, a + 1, b - 1) : b + ri(rng, 2, 8);
        const y = m * p + c, kind = inside ? 'interpolation' : 'extrapolation';
        const cStr = ` + ${c}`;
        return { clue: `The line of best fit for a set of data is $y = ${m}x${cStr}$. The $x$-values in the data ranged from $${a}$ to $${b}$. Use the line to predict $y$ when $x = ${p}$, and state whether this prediction is interpolation or extrapolation.`,
            answer: `y = ${y}; ${kind}`, answerDisplay: `$y = ${y}$; ${kind}`,
            worked: `$y = ${m}(${p})${cStr} = ${y}$; $x = ${p}$ is ${inside ? 'within' : 'outside'} the data range ${a} to ${b}, so this is ${kind}.` };
    }

    // Hard
    const kind = ri(rng, 0, 2);
    if (kind === 0) {
        // Judge reliability of a prediction from its position relative to the data range.
        const m = ri(rng, 2, 5), c = ri(rng, 1, 9), a = ri(rng, 2, 5), b = a + ri(rng, 5, 9);
        const inside = rng() < 0.5;
        const p = inside ? ri(rng, a + 1, b - 1) : b + ri(rng, 2, 8);
        const y = m * p + c;
        const ans = inside
            ? 'More reliable: interpolation, as the prediction is within the data range'
            : 'Less reliable: extrapolation, as the prediction is outside the data range';
        const stem = rc(rng, [
            `A line of best fit $y = ${m}x + ${c}$ was drawn from data with $x$-values between $${a}$ and $${b}$. Use the line to predict $y$ when $x = ${p}$. Is this prediction reliable? Give a reason.`,
            `The line of best fit $y = ${m}x + ${c}$ was found from data where $x$ ranged from $${a}$ to $${b}$. Predict $y$ when $x = ${p}$, then judge how reliable the prediction is.`,
        ]);
        return { clue: stem, answer: ans, answerDisplay: ans,
            worked: `$y = ${m}(${p}) + ${c} = ${y}$. Since $x = ${p}$ is ${inside ? 'inside' : 'outside'} ${a} to ${b}, this is ${inside ? 'interpolation' : 'extrapolation'}.` };
    }
    if (kind === 1) {
        // Outlier: removing it leaves the best-fitting line.
        const d = _scatterOutlierPts(rng);
        if (!d) return null;
        const [px, py] = d.outlier;
        return { clue: `Data for $${d.pts.length}$ people: $${xyList(d.pts)}$. One point is an outlier. Identify the outlier.`,
            answer: `(${px}, ${py})`, answerDisplay: `$(${px}, ${py})$`,
            worked: `The other points lie close to one straight line; the point $(${px}, ${py})$ lies far from it, so it is the outlier.`,
            diagram: diagram(d.pts) };
    }
    // Choose the description that fits a scatter plot.
    const linear = rng() < 0.75;
    let pts, label, worked, xName, yName;
    if (linear) {
        const strength = rc(rng, ['strong', 'moderate', 'weak']);
        const dir = rc(rng, [1, -1]);
        pts = _scatterLinearPts(rng, ri(rng, 6, 8), 12, strength, dir);
        if (!pts) return null;
        [xName, yName] = ctx(dir > 0 ? 'pos' : 'neg');
        label = `${cap(strength)}, ${dir > 0 ? 'positive' : 'negative'}, linear`;
        worked = `The points ${dir > 0 ? 'rise' : 'fall'} from left to right ${strength === 'strong' ? 'in a tight band' : strength === 'moderate' ? 'in a fairly tight band' : 'in a loose band'}, so the association is ${label.toLowerCase()}.`;
    } else {
        pts = _scatterCurvePts(rng);
        [xName, yName] = ctx('curve');
        label = 'Non-linear, positive';
        worked = 'The points curve upwards and get steeper as $x$ increases, so the association is non-linear and positive.';
    }
    const LINEAR_POOL = ['Strong, positive, linear', 'Strong, negative, linear', 'Moderate, positive, linear',
                         'Moderate, negative, linear', 'Weak, positive, linear', 'Weak, negative, linear', 'Non-linear, positive'];
    const m = mcq(rng, `${cap(xName)} ($x$) and ${yName} ($y$) for $${pts.length}$ people: $${xyList(pts)}$. Which description best fits the association?`,
        [label, ...threeWrong(label, LINEAR_POOL)]);
    return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, worked, diagram: diagram(pts) };
}
