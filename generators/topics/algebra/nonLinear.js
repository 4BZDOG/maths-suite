// =============================================================
// generators/topics/algebra/nonLinear.js
// Non-linear Relationships: identifying and sketching parabolas,
// hyperbolas, exponentials and circles.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3e).
// =============================================================

import { eqChain, mcq, rc, ri } from '../../genUtils.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Identify graph type, Core (MA5-NLI-C-02): straight lines, parabolas and exponentials only ----
//   Easy:   name the type from its equation.
//   Medium: name the type from a table of values (constant first differences = straight line,
//           constant second differences = parabola, constant ratio = exponential).
//   Hard:   multiple choice on a feature of the graph or on the form of the equation.
const _GRAPH_HINT = {
    'straight line': '$mx + c$ form',
    parabola: '$x^2$ term',
    exponential: '$a^x$ form',
    hyperbola: '$xy = k$ form',
    cubic: '$x^3$ term',
    'square root': '$\\sqrt{x}$ form',
    circle: '$x^2 + y^2$ form',
};

const _article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

function _lineEq(m, c) {
    const mStr = m === 1 ? '' : m === -1 ? '-' : `${m}`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return `y = ${mStr}x${cStr}`;
}

function _quadEq(a, c) {
    const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return `y = ${aStr}x^2${cStr}`;
}

// n distinct items from arr, in random order (Fisher-Yates on the seeded rng).
function _pickN(rng, arr, n) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
}

function _identifyGraphCore(rng, diff) {
    if (diff === 'Easy') {
        const type = rc(rng, ['straight line', 'parabola', 'exponential']);
        let eq;
        if (type === 'straight line') eq = _lineEq(rc(rng, [1, -1, 2, -2, 3]), ri(rng, -5, 5));
        else if (type === 'parabola') eq = _quadEq(rc(rng, [1, -1, 2, -2]), ri(rng, -5, 5));
        else {
            // 10 powers, each alone, shifted up or down, or scaled: 130 equations, so
            // exponentials are not redrawn as repeats more often than lines and parabolas.
            const base = rc(rng, [2, 3, 4, 5, 10]);
            const pow = rng() < 0.3 ? `${base}^{-x}` : `${base}^x`;
            const form = rng();
            if (form < 0.4) eq = `y = ${pow}`;
            else if (form < 0.7) { const k = rc(rng, [-3, -2, -1, 1, 2, 3, 4, 5]); eq = `y = ${pow} ${k < 0 ? '-' : '+'} ${Math.abs(k)}`; }
            else eq = `y = ${rc(rng, [2, 3, 4, 5])} \\times ${pow}`;
        }
        const ph = rng() < 0.25
            ? rc(rng, [
                `A scientist models data with $${eq}$. What type of relationship is this?`,
                `An engineer uses $${eq}$ to model a system. Classify the graph type.`,
                `The equation $${eq}$ describes a pattern. What type of curve is it?`,
            ])
            : rc(rng, [
                `Identify the type of graph represented by $${eq}$.`,
                `What type of curve does $${eq}$ represent?`,
                `Name the graph: $${eq}$.`,
                `Classify the relationship: $${eq}$.`,
            ]);
        // Name plus a reason, so the working area stays.
        const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
        return {
            clue: `${ph} Give a reason.`, answer: named, answerDisplay: named,
            worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}`,
        };
    }

    if (diff === 'Medium') {
        const type = rc(rng, ['straight line', 'parabola', 'exponential']);
        const x0 = rc(rng, [0, 0, 1]);
        const xs = [0, 1, 2, 3, 4].map(i => x0 + i);
        let ys, worked;
        if (type === 'straight line') {
            const m = rc(rng, [-3, -2, -1, 1, 2, 3, 4]), c = ri(rng, -6, 6);
            ys = xs.map(x => m * x + c);
            worked = `Each step in $x$ changes $y$ by $${m}$, so the first differences are constant → straight line`;
        } else if (type === 'parabola') {
            const a = rc(rng, [1, -1, 2, -2]), c = ri(rng, -6, 6);
            ys = xs.map(x => a * x * x + c);
            const d1 = ys.slice(1).map((y, i) => y - ys[i]);
            const d2 = d1.slice(1).map((d, i) => d - d1[i]);
            worked = `First differences ${d1.map(d => `$${d}$`).join(', ')} are not constant; second differences are all $${d2[0]}$ → parabola`;
        } else {
            // Growth or decay, with a varied starting value, so the same five
            // points rarely repeat on a page.
            const base = rc(rng, [2, 3]), k = rc(rng, [1, 2, 3, 5]);
            const decay = rng() < 0.4;
            const pows = xs.map((_, i) => k * base ** i);
            ys = decay ? pows.reverse() : pows;
            worked = decay
                ? `Each $y$ is $\\frac{1}{${base}}$ of the one before (constant ratio) → exponential`
                : `Each $y$ is $${base}$ times the one before (constant ratio) → exponential`;
        }
        // The points are written in the clue (not only in a diagram) so each question's text is unique.
        const pts = xs.map((x, i) => `$(${x}, ${ys[i]})$`).join(', ');
        const ph = rc(rng, [
            `These points all lie on one type of graph: ${pts}. Identify the type of graph.`,
            `Use these points from a table of values to identify the type of graph: ${pts}.`,
            `A table of values gives the points ${pts}. Which type of graph do they lie on?`,
            `Which type of graph passes through all of the points ${pts}?`,
            `The points ${pts} lie on a single graph. Name the type of graph.`,
            `Classify the graph that passes through every one of the points ${pts}.`,
        ]);
        return { clue: ph, answer: type, answerDisplay: type, worked };
    }

    // Hard: multiple choice on a feature of the graph or on the form of the equation.
    const variant = ri(rng, 0, 2);
    if (variant === 0) {
        // Only an exponential has the x-axis as an asymptote and a y-intercept of 1.
        const correct = rc(rng, ['y = 2^x', 'y = 3^x', 'y = 5^x', 'y = 2^{-x}', 'y = 3^{-x}', 'y = (\\frac{1}{2})^x']);
        const pick = _pickN(rng, ['y = x^2 + 1', 'y = 2x + 1', 'y = -x + 1', 'y = x^2 - 1'], 3);
        const stem = rc(rng, [
            'Which equation could describe a curve with a $y$-intercept of $1$ and the $x$-axis as an asymptote?',
            'Which equation has a graph that crosses the $y$-axis at $1$ and approaches the $x$-axis as an asymptote?',
        ]);
        const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: 'Only an exponential ($a^x$) has the $x$-axis as an asymptote; parabolas and lines do not' };
    }
    if (variant === 1) {
        // Only a parabola has a turning point.
        const correct = _quadEq(rc(rng, [1, -1, 2, -2]), ri(rng, -6, 6));
        const pool = ['y = 2^x', 'y = (\\frac{1}{2})^x', 'y = 3x + 2', 'y = -2x + 5', 'y = 10^{-x}'];
        const pick = _pickN(rng, pool, 3);
        const stem = rc(rng, [
            'Which equation describes a graph with a turning point?',
            'Which of these graphs has a maximum or minimum point?',
        ]);
        const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: 'Only a parabola ($ax^2 + c$) has a turning point; exponentials and lines do not' };
    }
    // Which equation is an exponential, including disguised forms with a negative exponent or a fraction base?
    const correct = rc(rng, ['y = 2^{-x}', 'y = (\\frac{1}{2})^x', 'y = 5^x', 'y = 10^{-x}', 'y = 4^x']);
    const pool = ['y = x^2 - 4', 'y = 5x + 2', 'y = x^2 + x', 'y = -3x + 1', 'y = 2x^2'];
    const pick = _pickN(rng, pool, 3);
    const stem = rc(rng, [
        'Which of these is an exponential equation?',
        'Which of these equations describes an exponential relationship?',
    ]);
    const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
    return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
        worked: 'An exponential has the variable in the power ($a^x$); the others are parabolas or straight lines' };
}

// ---- Identify graph type, Path (MA5-NLI-P-01): cubic, hyperbola, square root and circle,
//      with the Core types mixed in ----
function _identifyGraphPath(rng, diff) {
    // One equal share per graph type: Easy 4 types, Medium 5, Hard 7.
    const KINDS = ['parabola', 'exponential', 'hyperbola', 'straight line', 'cubic', 'square root', 'circle'];
    const type = rc(rng, KINDS.slice(0, diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 7));
    let eq;
    if (type === 'straight line') {
        eq = _lineEq(rc(rng, [1, -1, 2, -2, 3]), ri(rng, -5, 5));
    } else if (type === 'parabola') {
        const a = rc(rng, diff === 'Easy' ? [1, -1] : [1, -1, 2, -2, 3]);
        const c = ri(rng, -5, 5);
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
        if (rng() < 0.4 && diff !== 'Easy') {
            const h = ri(rng, -3, 3);
            const hPart = h > 0 ? `(x - ${h})` : h < 0 ? `(x + ${Math.abs(h)})` : 'x';
            eq = `y = ${aStr}${hPart}^2${cStr}`;
        } else {
            eq = `y = ${aStr}x^2${cStr}`;
        }
    } else if (type === 'exponential') {
        const base = rc(rng, [2, 3, 4, 5, 10]);
        const neg = rng() < 0.3;
        const coeff = diff === 'Hard' && rng() < 0.3 ? rc(rng, [-1, 2, -2]) : null;
        const expPart = neg ? `${base}^{-x}` : `${base}^x`;
        eq = coeff ? `y = ${coeff === -1 ? '-' : coeff}${expPart}` : `y = ${expPart}`;
    } else if (type === 'hyperbola') {
        const k = rc(rng, diff === 'Easy' ? [1, 2, 4, 6] : [-8, -5, -3, -2, 2, 3, 5, 8, 10, 12]);
        eq = `xy = ${k}`;
    } else if (type === 'cubic') {
        const a = rc(rng, [1, -1, 2]);
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        eq = `y = ${aStr}x^3`;
    } else if (type === 'circle') {
        eq = `x^2 + y^2 = ${rc(rng, [4, 9, 16, 25, 36])}`;
    } else {
        eq = rc(rng, ['y = \\sqrt{x}', 'y = -\\sqrt{x}', 'y = \\sqrt{x + 1}']);
    }
    if (diff === 'Hard') {
        // Hard: a claim to check. A student (or label) names the wrong graph type and the
        // answer is the correct type with a reason, so the Medium "identify the type" wording is not used.
        const wrong = rc(rng, KINDS.filter(k => k !== type));
        const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
        const phH = rc(rng, [
            `A student says the graph of $${eq}$ is a ${wrong} graph. Identify the correct type of graph and give a reason.`,
            `Correct this claim: "$${eq}$ is a ${wrong} graph." Name the correct type of graph and give a reason.`,
            `Someone labels the graph of $${eq}$ as a ${wrong} graph. Which type is it really? Give a reason.`,
        ]);
        return { clue: phH, answer: named, answerDisplay: named,
            worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}, not ${_article(wrong)} ${wrong}` };
    }
    const ph = rng() < 0.25
        ? rc(rng, [
            `A scientist models data with $${eq}$. What type of relationship is this?`,
            `An engineer uses $${eq}$ to model a system. Classify the graph type.`,
            `The equation $${eq}$ describes a pattern. What type of curve is it?`,
        ])
        : rc(rng, [
            `Identify the type of graph represented by $${eq}$.`,
            `What type of curve does $${eq}$ represent?`,
            `Name the graph: $${eq}$.`,
            `Classify the relationship: $${eq}$.`,
        ]);
    // Name plus a reason, so the working area stays.
    const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
    return { clue: `${ph} Give a reason.`, answer: named, answerDisplay: named,
        worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}` };
}

// ---- Exponential graphs (MA5-NLI-C-02, Core) ----------------------
// y = a^x and y = (1/a)^x only (k·a^x + c is Path). Facts taught: the
// y-intercept is always 1, the asymptote is y = 0, growth or decay by a
// base, table values, and doubling / tripling in context.
function _exponentialGraph(rng, diff) {
    if (diff === 'Easy') {
        const kind = rc(rng, ['yint', 'asym', 'trend', 'eval']);
        if (kind === 'eval') {
            const b = rc(rng, [2, 3]);
            const xv = rc(rng, [-2, -1, 0, 1, 2, 3]);
            const ph = rc(rng, [
                `Evaluate $y = ${b}^x$ when $x = ${xv}$.`,
                `For $y = ${b}^x$, find $y$ when $x = ${xv}$.`,
                `Find the value of $y$ on the graph of $y = ${b}^x$ when $x = ${xv}$.`,
            ]);
            if (xv < 0) {
                const d = Math.pow(b, -xv);
                return { clue: ph, answer: `1/${d}`, answerDisplay: `$y = \\frac{1}{${d}}$`,
                    worked: `$${b}^{${xv}} = \\frac{1}{${b}^{${-xv}}} = \\frac{1}{${d}}$` };
            }
            const v = Math.pow(b, xv);
            return { clue: ph, answer: String(v), answerDisplay: `$y = ${v}$`,
                worked: `$${b}^{${xv}} = ${v}$` };
        }
        const b = rc(rng, [2, 3, 4, 5, 10]);
        const flip = rng() < 0.5;
        const eqB = flip ? `y = \\left(\\frac{1}{${b}}\\right)^x` : `y = ${b}^x`;
        if (kind === 'yint') {
            return { clue: rc(rng, [
                `State the $y$-intercept of $${eqB}$.`,
                `Find the $y$-intercept of the graph of $${eqB}$.`,
            ]), answer: '1', answerDisplay: '$y = 1$',
                worked: 'Any base to the power $0$ is $1$, so the $y$-intercept is $1$' };
        }
        if (kind === 'asym') {
            return { clue: rc(rng, [
                `State the equation of the horizontal asymptote of $${eqB}$.`,
                `What is the horizontal asymptote of $${eqB}$?`,
                `Find the equation of the asymptote of $${eqB}$.`,
            ]), answer: 'y=0', answerDisplay: '$y = 0$',
                worked: 'The graph approaches the $x$-axis but never touches it, so the asymptote is $y = 0$' };
        }
        // trend: base above 1 rises; base 1/b (below 1) falls
        return { clue: rc(rng, [
            `Is $${eqB}$ increasing or decreasing?`,
            `State whether the graph of $${eqB}$ is increasing or decreasing.`,
            `As $x$ increases, does $${eqB}$ increase or decrease?`,
        ]), answer: flip ? 'decreasing' : 'increasing', answerDisplay: flip ? 'decreasing' : 'increasing',
            worked: flip ? `Base $\\frac{1}{${b}} < 1$, so $y$ falls as $x$ increases`
                         : `Base $${b} > 1$, so $y$ rises as $x$ increases` };
    }

    if (diff === 'Medium') {
        const kind = rc(rng, ['table', 'check', 'growth']);
        if (kind === 'table') {
            const b = rc(rng, [2, 3, 4, 5]);
            const x0 = rc(rng, [0, 1, 2]);
            const xs = [0, 1, 2, 3].map(i => x0 + i);
            const ys = xs.map(x => Math.pow(b, x));
            const miss = rc(rng, [1, 2, 3]);
            const row = ys.map((v, i) => (i === miss ? '?' : String(v))).join(', ');
            return { clue: rc(rng, [
                `Complete the table of values for $y = ${b}^x$. For $x = ${xs.join(', ')}$, the values of $y$ are $${row}$. Find the missing value of $y$.`,
                `The table shows $y = ${b}^x$ for $x = ${xs.join(', ')}$, with $y = ${row}$. What is the missing $y$-value?`,
            ]), answer: String(ys[miss]), answerDisplay: `$y = ${ys[miss]}$`,
                worked: `$${b}^{${xs[miss]}} = ${ys[miss]}$, so the missing $y$-value is $${ys[miss]}$` };
        }
        if (kind === 'check') {
            const b = rc(rng, [2, 3, 4, 5]);
            const x = rc(rng, [1, 2, 3, 4]);
            const bx = Math.pow(b, x);
            const on = rng() < 0.5;
            const y = on ? bx : bx + rc(rng, [1, -1, 2]);
            return { clue: rc(rng, [
                `Does the point $(${x}, ${y})$ lie on the graph of $y = ${b}^x$? Answer yes or no.`,
                `Is $(${x}, ${y})$ a point on $y = ${b}^x$? Answer yes or no.`,
            ]), answer: on ? 'Yes' : 'No', answerDisplay: on ? 'Yes' : 'No',
                worked: `$${b}^{${x}} = ${bx}$, ${on ? `which matches $y = ${y}$` : `which does not equal $${y}$`}` };
        }
        // growth in context: value after n whole periods
        const b = rc(rng, [2, 3]);
        const P = rc(rng, [5, 10, 20, 25, 50, 100]);
        let n = ri(rng, 2, 6);
        while (P * Math.pow(b, n) > 10000) n--;
        const A = P * Math.pow(b, n);
        const verb = b === 2 ? 'doubles' : 'triples';
        const unit = rc(rng, ['hour', 'day', 'year']);
        return { clue: rc(rng, [
            `A colony starts with $${P}$ bacteria and ${verb} every ${unit}. How many bacteria are there after $${n}$ ${unit}s?`,
            `A sample starts with $${P}$ cells and ${verb} each ${unit}. Find the number of cells after $${n}$ ${unit}s.`,
            `A quantity starts at $${P}$ and ${verb} every ${unit}. What is its value after $${n}$ ${unit}s?`,
        ]), answer: String(A), answerDisplay: `$${A}$`,
            worked: `$${P} \\times ${b}^{${n}} = ${A}$` };
    }

    // Hard: compare two curves, find where they meet, find the base from a point,
    // or find when a doubling (or tripling) quantity first exceeds a value.
    const kind = rc(rng, ['compare', 'meet', 'base', 'exceed']);
    if (kind === 'compare' || kind === 'meet') {
        const bases = [2, 3, 4, 5, 10];
        const a = rc(rng, bases);
        let b = rc(rng, bases);
        while (b === a) b = rc(rng, bases);
        const hi = Math.max(a, b), lo = Math.min(a, b);
        if (kind === 'compare') {
            return { clue: rc(rng, [
                `The curves $y = ${a}^x$ and $y = ${b}^x$ both pass through $(0, 1)$. For $x > 0$, which curve is steeper?`,
                `Both $y = ${a}^x$ and $y = ${b}^x$ pass through $(0, 1)$. Which curve rises more steeply for $x > 0$?`,
            ]), answer: `y=${hi}^x`, answerDisplay: `$y = ${hi}^x$`,
                worked: `For $x > 0$ the larger base grows faster, and $${hi} > ${lo}$` };
        }
        return { clue: rc(rng, [
            `Find the coordinates of the point where $y = ${a}^x$ and $y = ${b}^x$ intersect.`,
            `At what point do the graphs of $y = ${a}^x$ and $y = ${b}^x$ meet?`,
        ]), answer: '(0,1)', answerDisplay: '$(0, 1)$',
            worked: 'Both equal $1$ when $x = 0$, since any base to the power $0$ is $1$' };
    }
    if (kind === 'base') {
        const x = rc(rng, [2, 3]);
        const a = x === 2 ? ri(rng, 2, 10) : ri(rng, 2, 6);
        const Y = Math.pow(a, x);
        return { clue: rc(rng, [
            `The curve $y = a^x$ passes through $(${x}, ${Y})$. Find the value of $a$.`,
            `A curve of the form $y = a^x$ passes through $(${x}, ${Y})$. What is $a$?`,
        ]), answer: `a=${a}`, answerDisplay: `$a = ${a}$`,
            worked: `$a^{${x}} = ${Y}$, so $a = ${a}$` };
    }
    // exceed: first whole period at which the quantity is more than T
    const P = rc(rng, [2, 3, 4, 5, 6]);
    const b = rc(rng, [2, 3]);
    const T = rc(rng, [50, 100, 200, 500, 1000, 2000]);
    const unit = rc(rng, ['hour', 'day']);
    const verb = b === 2 ? 'doubles' : 'triples';
    let n = 1;
    while (P * Math.pow(b, n) <= T) n++;
    return { clue: rc(rng, [
        `A culture starts with $${P}$ cells and ${verb} every ${unit}. After how many whole ${unit}s does it first contain more than $${T}$ cells?`,
        `A quantity starts at $${P}$ and ${verb} each ${unit}. Find the smallest whole number of ${unit}s after which the quantity exceeds $${T}$.`,
        `The number of items starts at $${P}$ and ${verb} every ${unit}. How many whole ${unit}s pass before there are more than $${T}$ items?`,
    ]), answer: String(n), answerDisplay: `$${n}$`,
        worked: `$${P} \\times ${b}^{${n - 1}} = ${P * Math.pow(b, n - 1)} \\le ${T}$, but $${P} \\times ${b}^{${n}} = ${P * Math.pow(b, n)} > ${T}$, so $n = ${n}$` };
}

// ---- Non-linear Relationships (Stage 5 new topic) -----------
export function genNonLinear(rng, diff, allowedOps) {
    return retry(() => genNonLinearOnce(rng, diff, allowedOps), 100);
}

function genNonLinearOnce(rng, diff, allowedOps) {
    const OPS = ['parabola-features', 'parabola-sketch', 'identify-graph', 'exponential-graph', 'identify-graph-path'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'parabola-features') {
        const hPool = diff === 'Easy' ? [-3, -2, -1, 1, 2, 3, 4] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
        const h = rc(rng, hPool);
        const kRange = diff === 'Easy' ? [-3, 4] : diff === 'Medium' ? [-5, 5] : [-8, 8];
        const k = ri(rng, kRange[0], kRange[1]);
        const xPart = `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})`;
        const kPart = k === 0 ? '' : (k > 0 ? ` + ${k}` : ` - ${Math.abs(k)}`);
        const eq = `${xPart}^2${kPart}`;
        if (diff === 'Easy') {
            const yInt = h * h + k;
            // Alternate between vertex and y-intercept questions
            if (rng() < 0.35) {
                const ph = rng() < 0.3
                    ? `The height of a ball is modelled by $h = ${eq}$ where $x$ is the horizontal distance. Find the $y$-intercept.`
                    : rc(rng, [
                        `Find the $y$-intercept of $y = ${eq}$.`,
                        `What is the $y$-intercept of the parabola $y = ${eq}$?`,
                    ]);
                return {
                    clue: ph, answer: String(yInt), answerDisplay: `$y = ${yInt}$`,
                    worked: `$y\\text{-int: set } x = 0: ${eqChain(`y = (0 ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart}`, `${h * h}${kPart}`, `${yInt}`)}$`,
                    diagram: { type: 'parabola', h, k, a: 1 },
                };
            }
            const ph = rng() < 0.3
                ? `A projectile follows the path $y = ${eq}$. What is the {{concept:turning point}}?`
                : rc(rng, [
                    `State the {{concept:vertex}} of the parabola $y = ${eq}$.`,
                    `Find the {{concept:vertex}} of $y = ${eq}$.`,
                    `What is the {{concept:turning point}} of $y = ${eq}$?`,
                ]);
            return {
                clue: ph, answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `$y = (x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} \\Rightarrow \\text{vertex} = (${h}, ${k})$`,
                diagram: { type: 'parabola', h, k, a: 1, hideVertexLabel: true },
            };
        }
        if (diff === 'Medium') {
            // Alternate between axis of symmetry, y-intercept, and x-intercepts (factored form)
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                const ph = rc(rng, [
                    `State the {{concept:axis of symmetry}} of $y = ${eq}$.`,
                    `Find the {{concept:axis of symmetry}} of the parabola $y = ${eq}$.`,
                ]);
                return {
                    clue: ph, answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
                    worked: `$y = (x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} \\Rightarrow x = ${h}$`,
                    diagram: { type: 'parabola', h, k, a: 1, hideVertexLabel: true },
                };
            }
            if (variant === 1) {
                const yInt = h * h + k;
                const ph = `Find the $y$-intercept of $y = ${eq}$.`;
                return {
                    clue: ph, answer: String(yInt), answerDisplay: `$y = ${yInt}$`,
                    worked: `$y\\text{-int: } y = (0 ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} = ${yInt}$`,
                    diagram: { type: 'parabola', h, k, a: 1 },
                };
            }
            // x-intercepts from factored form y = (x-r1)(x-r2)
            const r1 = ri(rng, -5, 5), r2 = ri(rng, -5, 5);
            if (r1 === r2) return RETRY;
            const r1Part = r1 > 0 ? `(x - ${r1})` : r1 < 0 ? `(x + ${Math.abs(r1)})` : 'x';
            const r2Part = r2 > 0 ? `(x - ${r2})` : r2 < 0 ? `(x + ${Math.abs(r2)})` : 'x';
            const ph = `Find the $x$-intercepts of $y = ${r1Part}${r2Part}$.`;
            const ans = r1 < r2 ? `x=${r1},x=${r2}` : `x=${r2},x=${r1}`;
            const disp = r1 < r2 ? `$x = ${r1}$ and $x = ${r2}$` : `$x = ${r2}$ and $x = ${r1}$`;
            return {
                clue: ph, answer: ans, answerDisplay: disp,
                worked: `$\\text{Set } y = 0: ${r1Part}${r2Part} = 0 \\Rightarrow x = ${r1} \\text{ or } x = ${r2}$`,
            };
        }
        // Hard: expanded form → find vertex or axis using x = -b/2a
        const a = rc(rng, [1, 1, 2, -1, -2]);
        const bCoeff = -2 * a * h, cCoeff = a * h * h + k;
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const bStr = bCoeff > 0 ? `+ ${bCoeff}x` : bCoeff < 0 ? `- ${Math.abs(bCoeff)}x` : '';
        const cStr = cCoeff === 0 ? '' : (cCoeff > 0 ? ` + ${cCoeff}` : ` - ${Math.abs(cCoeff)}`);
        const hp = h < 0 ? `(${h})` : `${h}`;   // bracket a negative vertex x-value: (−1)², never −1²
        if (rng() < 0.5) {
            const ph = `Find the {{concept:axis of symmetry}} of $y = ${aStr}x^2 ${bStr}${cStr}$ using $x = -\\dfrac{b}{2a}$.`;
            return {
                clue: ph, answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
                worked: `$x = -\\frac{${bCoeff}}{2 \\times ${a}} = -\\frac{${bCoeff}}{${2 * a}} = ${h}$`,
            };
        }
        const ph = `Find the {{concept:vertex}} of $y = ${aStr}x^2 ${bStr}${cStr}$ using $x = -\\dfrac{b}{2a}$.`;
        return {
            clue: ph, answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
            worked: `$x = -\\frac{${bCoeff}}{${2 * a}} = ${h}, \\; y = ${a === 1 ? '' : a + '\\times'}${hp}^2 ${bStr.replace('x', `\\times ${hp}`)}${cStr} = ${k}$`,
        };
    }

    if (op === 'parabola-sketch') {
        const aPool = diff === 'Easy' ? [1, -1] : diff === 'Medium' ? [1, -1, 2, -2] : [2, -2, 3, -3, 0.5, -0.5];
        const hPool = diff === 'Easy' ? [-3, -2, -1, 0, 1, 2, 3] : [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
        const [kLo, kHi] = diff === 'Easy' ? [-3, 5] : diff === 'Medium' ? [-6, 6] : [-8, 8];
        const a = rc(rng, aPool);
        const h2 = rc(rng, hPool);
        const k2 = a < 0 ? Math.max(0, ri(rng, kLo, kHi)) : ri(rng, kLo, kHi);
        const opens = a > 0 ? 'upward' : 'downward';
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const xPart = h2 === 0 ? 'x' : `(x ${h2 > 0 ? `- ${h2}` : `+ ${Math.abs(h2)}`})`;
        const kPart = k2 === 0 ? '' : (k2 > 0 ? ` + ${k2}` : ` - ${Math.abs(k2)}`);
        const eq = `${aStr}${xPart}^2${kPart}`;
        const yIntercept = a * h2 * h2 + k2;
        // y-intercept working substitutes x = 0 (not x = h): (0 - h)² for a shifted vertex
        const at0 = h2 === 0 ? '0' : `(0 ${h2 > 0 ? `- ${h2}` : `+ ${-h2}`})`;
        if (diff === 'Hard') {
            const ph = rc(rng, [
                `For $y = ${eq}$, state the vertex, direction it opens, and $y$-intercept.`,
                `Describe the key features of $y = ${eq}$: vertex, direction, and $y$-intercept.`,
                `For $y = ${eq}$, state the vertex, whether it has a maximum or minimum, and the $y$-intercept.`,
            ]);
            // The key answers every wording above: the turning point is a minimum when the
            // parabola opens upward (a > 0) and a maximum when it opens downward.
            const maxMin = a > 0 ? 'minimum' : 'maximum';
            const answerDisplay = `Vertex $(${h2}, ${k2})$, ${maxMin} (opens ${opens}), $y$-int $${yIntercept}$`;
            const answer = `(${h2},${k2}) ${maxMin} (opens ${opens}), y=${yIntercept}`;
            return { clue: ph, answer, answerDisplay, diagram: { type: 'parabola', h: h2, k: k2, a, hideVertexLabel: true },
                worked: `$\\text{Vertex } (${h2}, ${k2}), \\text{ opens ${opens} (${maxMin})}. \\text{Set } x = 0: y = ${a === 1 ? '' : a === -1 ? '-' : a + ' \\times '}${at0}^2${kPart} = ${yIntercept}$` };
        }
        const ph = rc(rng, [
            `For $y = ${eq}$, state the vertex and direction it opens.`,
            `State the vertex and concavity of $y = ${eq}$.`,
        ]);
        const answerDisplay = `Vertex $(${h2}, ${k2})$, opens ${opens}`;
        const answer = `(${h2},${k2})${opens[0].toUpperCase()}`;
        return { clue: ph, answer, answerDisplay, diagram: { type: 'parabola', h: h2, k: k2, a, hideVertexLabel: true }, worked: `Vertex $= (${h2}, ${k2})$, $a ${a > 0 ? '>' : '<'} 0$ so opens ${opens}` };
    }

    if (op === 'identify-graph') return _identifyGraphCore(rng, diff);
    if (op === 'identify-graph-path') return _identifyGraphPath(rng, diff);
    if (op === 'exponential-graph') return _exponentialGraph(rng, diff);

    return null;
}
