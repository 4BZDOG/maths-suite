// generators/exam/nonlinear.js — exam-style variants for Non-linear Relationships
// (MA5-NLI-C-01: "identifies connections between algebraic and graphical
// representations of quadratic and exponential relationships in various contexts").
// Three exclusive sub-ops, declared in generators/subOps.js (see ./index.js):
//   table-equation  tables of values (diagram 'table') and the equations behind them
//   growth-decay    exponential models in context (money to 2 d.p.)
//   match-graph     parabola diagrams matched to equations and features; text MCQ at Hard
// Every fn returns a question at Easy, Medium and Hard.

import { ri, rc, mcq, money, moneyAnswer, fixedHU } from '../genUtils.js';

const grp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
const pm = (n) => (n > 0 ? '+' : '-');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const units = (m) => `${m} unit${m === 1 ? '' : 's'}`;
const nonZero = (rng, lo, hi) => { let v; do { v = ri(rng, lo, hi); } while (v === 0); return v; };
// Retry a generator until it yields a question (each attempt draws fresh numbers).
const retry = (f, tries = 400) => { for (let i = 0; i < tries; i++) { const q = f(); if (q) return q; } return null; };

// ── Equation text (LaTeX, without the surrounding $) ────────────────────────────
// a x^2 + c with a in {±1, ±2, ±3}; c may be 0.
function quadEq(a, c) {
    const lead = a === 1 ? 'x^2' : a === -1 ? '-x^2' : `${a}x^2`;
    return c === 0 ? lead : `${lead} ${pm(c)} ${Math.abs(c)}`;
}
// a (x − h)^2 + k with h ≠ 0 (vertex form).
function vertexEq(a, h, k) {
    const sq = `(x ${h > 0 ? '-' : '+'} ${Math.abs(h)})^2`;
    const lead = a === 1 ? sq : a === -1 ? `-${sq}` : `${a}${sq}`;
    return k === 0 ? lead : `${lead} ${pm(k)} ${Math.abs(k)}`;
}
// Plain-text form of an equation for the `answer` field (no LaTeX commands): × for \times.
const plainEq = (s) => s.replace(/\\times/g, '×');
// m x + c (linear).
function linEq(m, c) {
    const lead = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
    return c === 0 ? lead : `${lead} ${pm(c)} ${Math.abs(c)}`;
}
// k × b^x, optionally + c.
function expEq(k, b, c = 0) {
    const lead = k === 1 ? `${b}^x` : `${k} \\times ${b}^x`;
    return c === 0 ? lead : `${lead} ${pm(c)} ${Math.abs(c)}`;
}

// Diagram: a table of values. Blank cells ({ q: true }) print as a red "?".
function valuesTable(xs, ys, blanks = []) {
    return {
        type: 'table', essential: true,
        head: ['x', ...xs.map(String)],
        rows: [['y', ...ys.map((v, i) => (blanks.includes(i) ? { q: true } : v))]],
    };
}

// ── table-equation ─────────────────────────────────────────────────────────────

const EASY_RULE = [
    (eq) => `Complete the table of values for $y = ${eq}$.`,
    (eq, n) => `Copy and complete the table for $y = ${eq}$. Find the missing ${n > 1 ? 'values' : 'value'} of $y$.`,
    (eq, n) => `The rule is $y = ${eq}$. Find the missing $y$-${n > 1 ? 'values' : 'value'} in the table.`,
    (eq, n) => `Use $y = ${eq}$ to find the missing ${n > 1 ? 'values' : 'value'} in this table.`,
    (eq, n) => `Fill in the missing $y$-${n > 1 ? 'values' : 'value'} for the rule $y = ${eq}$.`,
    (eq, n) => `Find the missing ${n > 1 ? 'values' : 'value'} in this table of values for $y = ${eq}$.`,
];

// Easy: complete a table of values for x^2 (+ c), 2x^2 / 3x^2 (+ c), 2^x or 3^x (+ c).
function tableEasy(rng) {
    const form = ri(rng, 0, 3);
    let eq, xs, ys;
    if (form <= 1) {
        const a = form === 0 ? 1 : rc(rng, [2, 3]);
        const c = form === 0 ? ri(rng, -5, 5) : ri(rng, -3, 3);
        eq = quadEq(a, c);
        xs = [-3, -2, -1, 0, 1, 2, 3];
        ys = xs.map((x) => a * x * x + c);
    } else {
        const b = rc(rng, [2, 3]);
        const c = form === 2 ? 0 : rc(rng, [-3, -2, -1, 1, 2, 3]);
        eq = expEq(1, b, c);
        xs = [0, 1, 2, 3, 4];
        ys = xs.map((x) => b ** x + c);
    }
    const nBlank = ri(rng, 1, 2);
    const blanks = [];
    while (blanks.length < nBlank) {
        const i = ri(rng, 0, xs.length - 1);
        if (!blanks.includes(i)) blanks.push(i);
    }
    blanks.sort((p, q) => p - q);
    return {
        clue: rc(rng, EASY_RULE)(eq, nBlank),
        answer: blanks.map((i) => String(ys[i])).join(', '),
        answerDisplay: blanks.map((i) => `$${ys[i]}$`).join(', '),
        worked: blanks.map((i) => `$y = ${eq}$ at $x = ${xs[i]}$ gives $y = ${ys[i]}$`).join('; '),
        diagram: valuesTable(xs, ys, blanks),
    };
}

// Table x-ranges: quadratics use a window of five or seven values; exponentials stay at
// non-negative x so every value is whole. The clue names the range, so its text varies with the table.
const RANGE_Q = [[-2, 2], [-1, 3], [-3, 1]];
const RANGE_E = [[0, 4], [1, 5]];
const span = ([lo, hi]) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const rangeText = ([lo, hi]) => `for $x$ from $${lo}$ to $${hi}$`;

const MEDIUM_WRITE = [
    (r) => `The table shows values of $y$ ${r}. Write an equation linking $y$ to $x$.`,
    (r) => `Use the table of values ${r} to write an equation for $y$ in terms of $x$.`,
    (r) => `Find a rule for $y$ in terms of $x$ that fits every pair of values in the table ${r}.`,
    (r) => `Write an equation connecting $y$ and $x$ for the pairs of values in the table ${r}.`,
    (r) => `The table gives pairs of $x$ and $y$ values ${r}. Find the equation that describes them.`,
    (r) => `Write the rule relating $y$ to $x$ that produces the values in the table ${r}.`,
];

// Medium: given a full table (quadratic a x^2 + c, or exponential k × b^x), write the equation.
function tableMedium(rng) {
    let eq, range, ys, worked;
    if (ri(rng, 0, 1) === 0) {
        const a = rc(rng, [1, 2, 3, -1, -2]);
        const c = ri(rng, -5, 5);
        eq = quadEq(a, c);
        range = rc(rng, RANGE_Q);
        ys = span(range).map((x) => a * x * x + c);
        worked = `The second differences are constant at $${2 * a}$, so $y$ is quadratic with $a = ${a}$ and $c = ${c}$: $y = ${eq}$`;
    } else {
        const k = rc(rng, [1, 2, 3, 4, 5]);
        const b = rc(rng, [2, 3]);
        eq = expEq(k, b);
        range = rc(rng, RANGE_E);
        ys = span(range).map((x) => k * b ** x);
        worked = `Each $y$-value is ${b} times the last, a constant ratio, so $y = ${eq}$`;
    }
    return {
        clue: rc(rng, MEDIUM_WRITE)(rangeText(range)),
        answer: plainEq(eq),
        answerDisplay: `$y = ${eq}$`,
        worked,
        diagram: valuesTable(span(range), ys),
    };
}

const CLASSIFY_HARD = [
    (r) => `The table shows values of $y$ ${r}. State whether the relationship is linear, quadratic or exponential, and give its equation.`,
    (r) => `Decide whether the table of values ${r} is linear, quadratic or exponential. Then give the equation for $y$.`,
    (r) => `Identify the type of relationship in the table ${r} (linear, quadratic or exponential) and write its equation.`,
    (r) => `Pairs of $x$ and $y$ values are shown ${r}. Classify the relationship as linear, quadratic or exponential, and give its equation.`,
];

// Hard (a): decide linear / quadratic / exponential from the table and give the equation.
function classifyHard(rng) {
    const type = rc(rng, ['linear', 'quadratic', 'exponential']);
    let eq, range, ys, worked;
    if (type === 'linear') {
        const m = rc(rng, [1, 2, 3, -1, -2, -3]);
        const c = ri(rng, -4, 4);
        eq = linEq(m, c);
        range = rc(rng, RANGE_Q);
        ys = span(range).map((x) => m * x + c);
        worked = `The first differences are constant at $${m}$, so the relationship is linear: $y = ${eq}$`;
    } else if (type === 'quadratic') {
        const a = rc(rng, [1, 2, 3, -1, -2]);
        const c = ri(rng, -4, 4);
        eq = quadEq(a, c);
        range = rc(rng, RANGE_Q);
        ys = span(range).map((x) => a * x * x + c);
        worked = `The second differences are constant at $${2 * a}$, so the relationship is quadratic: $y = ${eq}$`;
    } else {
        const k = rc(rng, [1, 2, 3, 4]);
        const b = rc(rng, [2, 3]);
        eq = expEq(k, b);
        range = rc(rng, RANGE_E);
        ys = span(range).map((x) => k * b ** x);
        worked = `The $y$-values have a constant ratio of ${b}, so the relationship is exponential: $y = ${eq}$`;
    }
    return {
        clue: rc(rng, CLASSIFY_HARD)(rangeText(range)),
        answer: `${type}; ${plainEq(eq)}`,
        answerDisplay: `${cap(type)}; $y = ${eq}$`,
        worked,
        diagram: valuesTable(span(range), ys),
    };
}

const SOLVE_HARD = [
    (eq, T) => `For $y = ${eq}$, find all values of $x$ when $y = ${T}$.`,
    (eq, T) => `Find the values of $x$ for which $y = ${T}$, where $y = ${eq}$.`,
    (eq, T) => `The rule $y = ${eq}$ gives $y = ${T}$. Find the possible values of $x$.`,
];

// Hard (b): given y, find the x values, e.g. x^2 - 3 = 13 gives x = ±4.
function solveHard(rng) {
    const a = rc(rng, [1, 2, 3]);
    const c = ri(rng, -9, 9);
    const n = ri(rng, 1, 9);
    const T = a * n * n + c;
    const eq = quadEq(a, c);
    return {
        clue: rc(rng, SOLVE_HARD)(eq, T),
        answer: `-${n}, ${n}`,
        answerDisplay: `$x = \\pm ${n}$`,
        worked: `Rearranging $${eq} = ${T}$ gives $x^2 = ${n * n}$, so $x = \\pm ${n}$`,
    };
}

function tableEquationOp(rng, diff) {
    if (diff === 'Easy') return tableEasy(rng);
    if (diff === 'Medium') return tableMedium(rng);
    return ri(rng, 0, 9) < 6 ? classifyHard(rng) : solveHard(rng);
}

// ── growth-decay ───────────────────────────────────────────────────────────────

// Easy: evaluate a given model at a whole t (exact results).
function growthEasy(rng) {
    const i = ri(rng, 0, 11);
    if (i === 3 || i === 6 || i === 7) {
        // Decay: a × 0.5^t with a divisible by 2^t, so the answer is whole.
        const a = rc(rng, [160, 240, 320, 480]);
        const t = ri(rng, 1, 4);
        const v = a / 2 ** t;
        const [clue, sym, unit] = {
            3: [`A medicine's mass in the bloodstream is $M = ${a} \\times 0.5^t$ mg, where $t$ is the number of hours after a dose. Find $M$ when $t = ${t}$.`, 'M', 'mg'],
            6: [`A radioactive sample has mass $M = ${a} \\times 0.5^t$ g, where $t$ is the number of years. Find $M$ when $t = ${t}$.`, 'M', 'g'],
            7: [`The amount of a drug in the body is $M = ${a} \\times 0.5^t$ mg, where $t$ is the number of hours since the dose. Evaluate $M$ when $t = ${t}$.`, 'M', 'mg'],
        }[i];
        return {
            clue,
            answer: String(v),
            answerDisplay: `$${v}$ ${unit}`,
            worked: `$${sym} = ${a} \\times 0.5^{${t}} = ${v}$ ${unit}`,
        };
    }
    const b = i === 4 ? 3 : rc(rng, [2, 3]);
    const a = i === 4 ? rc(rng, [2, 5, 10, 20]) : rc(rng, [10, 20, 25, 50, 100, 150, 200]);
    const t = ri(rng, 1, b === 2 ? 6 : 4);
    const v = a * b ** t;
    const tpl = {
        0: [`The population of a town is modelled by $P = ${a} \\times ${b}^t$, where $t$ is the number of years after 2020. Find $P$ when $t = ${t}$.`, 'P'],
        1: [`The number of bacteria in a dish is given by $N = ${a} \\times ${b}^t$, where $t$ is the time in hours. Find $N$ when $t = ${t}$.`, 'N'],
        2: [`The number of followers of an account is modelled by $F = ${a} \\times ${b}^t$, where $t$ is the number of weeks. How many followers are there when $t = ${t}$?`, 'F'],
        4: [`A colony of ants grows according to $A = ${a} \\times ${b}^t$, where $t$ is the number of days. Evaluate $A$ when $t = ${t}$.`, 'A'],
        5: [`The area of algae in a pond is $A = ${a} \\times ${b}^t$ m$^2$, where $t$ is the number of weeks. Find $A$ when $t = ${t}$.`, 'A'],
        8: [`A rumour spreads through a school. The number of students who have heard it is $R = ${a} \\times ${b}^t$, where $t$ is the number of hours after 9 am. Find $R$ when $t = ${t}$.`, 'R'],
        9: [`The number of mould spores on a piece of bread is $S = ${a} \\times ${b}^t$, where $t$ is the number of days. Find $S$ when $t = ${t}$.`, 'S'],
        10: [`The number of views of a video is $V = ${a} \\times ${b}^t$, where $t$ is the number of hours after it is posted. Find $V$ when $t = ${t}$.`, 'V'],
        11: [`The number of fish in a lake is $F = ${a} \\times ${b}^t$, where $t$ is the number of years. Evaluate $F$ when $t = ${t}$.`, 'F'],
    }[i];
    return {
        clue: tpl[0],
        answer: String(v),
        answerDisplay: `$${grp(v)}$`,
        worked: `$${tpl[1]} = ${a} \\times ${b}^{${t}} = ${grp(v)}$`,
    };
}

// Medium (a): write the model from a description (start, percentage, direction).
const WRITE_MODELS = [
    { up: true, sym: 'P', text: (a, p) => `A town has ${a} people and its population grows by ${p}% each year. Write an equation for the population $P$ after $t$ years.` },
    { up: false, sym: 'V', text: (a, p) => `A car is worth \\$${a} and loses ${p}% of its value each year. Write an equation for its value $V$ after $t$ years.` },
    { up: true, sym: 'H', text: (a, p) => `A plant is ${a} cm tall and grows ${p}% taller each year. Write a model for its height $H$, in centimetres, after $t$ years.` },
    { up: true, sym: 'B', text: (a, p) => `An investment of \\$${a} earns ${p}% interest per year, compounded annually. Write a formula for the balance $B$ after $t$ years.` },
    { up: false, sym: 'V', text: (a, p) => `A dam holds ${a} megalitres and loses ${p}% of its water each year to evaporation. Write an equation for the volume $V$ after $t$ years.` },
    { up: false, sym: 'N', text: (a, p) => `A colony has ${a} bacteria and ${p}% of them die each year. Write an equation for the number $N$ of bacteria after $t$ years.` },
];

function growthMediumWrite(rng) {
    const w = rc(rng, WRITE_MODELS);
    const a = rc(rng, [40, 60, 120, 250, 400, 500, 800, 1200, 2500, 4000]);
    const p = w.up ? rc(rng, [2, 3, 4, 5, 8, 10, 12, 20, 25]) : rc(rng, [5, 10, 15, 20, 25]);
    const f = fixedHU((w.up ? 1 + p / 100 : 1 - p / 100), 2);
    return {
        clue: w.text(a, p),
        answer: `${w.sym} = ${a} × ${f}^t`,
        answerDisplay: `$${w.sym} = ${a} \\times ${f}^{t}$`,
        worked: `Start at $${a}$; each year multiply by $${f}$, so $${w.sym} = ${a} \\times ${f}^t$`,
    };
}

// Medium (b): evaluate with a percentage rate, to the nearest whole or to 2 d.p.
function growthMediumEval(rng) {
    if (ri(rng, 0, 1) === 0) {
        const a = rc(rng, [500, 800, 1200, 2000, 4000, 8000]);
        const p = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
        const t = ri(rng, 2, 8);
        const raw = a * (1 + p / 100) ** t;
        const v = Math.round(raw);
        return {
            clue: rc(rng, [
                `A population of ${a} grows by ${p}% each year. Estimate the population after ${t} years, to the nearest whole number.`,
                `A population of ${a} grows by ${p}% each year. Predict the population after ${t} years, to the nearest whole number.`,
            ]),
            answer: String(v),
            answerDisplay: `$${grp(v)}$`,
            worked: `$${a} \\times ${fixedHU((1 + p / 100), 2)}^{${t}} \\approx ${grp(v)}$`,
        };
    }
    const item = rc(rng, ['laptop', 'boat', 'trailer', 'car']);
    const a = rc(rng, [2400, 3000, 4500, 8500, 16000, 28000]);
    const p = rc(rng, [10, 12, 15, 20, 25]);
    const t = ri(rng, 2, 5);
    const v = a * (1 - p / 100) ** t;
    const clue = `A ${item} is bought for \\$${a} and depreciates by ${p}% each year. Find its value after ${t} years, to 2 decimal places.`;
    return {
        clue,
        answer: money(v),
        worked: `$${a} \\times ${fixedHU((1 - p / 100), 2)}^{${t}} = ${money(v)}$`,
        ...moneyAnswer(clue, v),
    };
}

// Hard (a): first whole year in which a growing model exceeds a value (test whole years).
function hardFirstExceed(rng) {
    const f = rc(rng, [1.05, 1.1, 1.2, 1.5]);
    const fs = fixedHU(f, 2);
    const a = rc(rng, [100, 200, 500, 800]);
    const tStar = ri(rng, 2, 10);
    const T = Math.round((a * f ** (tStar - 1) + a * f ** tStar) / 2);
    let t = 0;
    while (a * f ** t <= T) t++;
    if (t !== tStar) return null;
    const v1 = Math.round(a * f ** (t - 1)), v2 = Math.round(a * f ** t);
    const pick = ri(rng, 0, 2);
    const pop = pick !== 1;
    const clue = [
        `The population of a town is modelled by $P = ${a} \\times ${fs}^t$, where $t$ is the number of years after 2024. After how many whole years does the population first exceed ${T}?`,
        `The number of bacteria in a culture is $N = ${a} \\times ${fs}^t$, where $t$ is the number of hours. After how many whole hours does the count first go above ${T}?`,
        `The value of a collectible is modelled by $V = ${a} \\times ${fs}^t$, where $t$ is the number of years after 2020. After how many whole years does the value first exceed ${T}?`,
    ][pick];
    return {
        clue,
        answer: String(t),
        answerDisplay: pop ? `$${t}$ years` : `$${t}$ hours`,
        worked: `At $t = ${t - 1}$ the value is ${v1}, below ${T}; at $t = ${t}$ it is ${v2}, so the answer is ${t}`,
    };
}

// Hard (b): decide growth or decay and the percentage rate from the base (0.85 gives 15% decay).
function hardRate(rng) {
    const f = rc(rng, [0.85, 0.92, 0.78, 0.7, 0.6, 1.04, 1.12, 1.25, 1.5]);
    const a = rc(rng, [400, 600, 800, 1200, 2500]);
    const fs = fixedHU(f, 2);
    const up = f > 1;
    const pct = Math.round(Math.abs(f - 1) * 100);
    const dir = up ? 'increasing' : 'decreasing';
    const clue = rc(rng, [
        `The value of a machine is modelled by $V = ${a} \\times ${fs}^t$, where $t$ is the number of years. Is the value increasing or decreasing, and by what percentage each year?`,
        `A model for the mass of a sample is $M = ${a} \\times ${fs}^t$, with $t$ in years. State whether the mass is growing or shrinking, and the percentage change per year.`,
        `The value of a car is modelled by $V = ${a} \\times ${fs}^t$, where $t$ is the number of years. Decide whether the value is increasing or decreasing, and find the percentage change each year.`,
    ]);
    return {
        clue,
        answer: `${dir}, ${pct}%`,
        answerDisplay: `${cap(dir)}, $${pct}\\%$`,
        worked: `The base is ${fs}, which is ${up ? 'greater' : 'less'} than 1, so it is ${dir} by ${pct}% each year`,
    };
}

// Hard (c): compare two models and find the first whole year one overtakes the other.
function hardCompare(rng) {
    const hA = rc(rng, [20, 30, 40, 50]);
    const pA = rc(rng, [20, 25, 30, 50]);
    const hB = hA + rc(rng, [10, 20, 30, 40]);
    const pB = rc(rng, [5, 8, 10, 12]);
    const fA = 1 + pA / 100, fB = 1 + pB / 100;
    let t = 0;
    while (t <= 60 && !(hA * fA ** t > hB * fB ** t)) t++;
    if (t === 0 || t > 40) return null;
    const pick = ri(rng, 0, 2);
    const clue = [
        `Plant A is ${hA} cm tall and grows by ${pA}% each year. Plant B is ${hB} cm tall and grows by ${pB}% each year. After how many whole years is Plant A first taller than Plant B?`,
        `Two plants start at ${hA} cm and ${hB} cm. Plant A grows by ${pA}% per year and Plant B by ${pB}% per year. After how many whole years does Plant A first become taller than Plant B?`,
        `Two plants start at ${hA} cm and ${hB} cm. Plant A grows by ${pA}% per year and Plant B by ${pB}% per year. In how many whole years will Plant A first be taller than Plant B?`,
    ][pick];
    return {
        clue,
        answer: String(t),
        answerDisplay: `$${t}$ ${t === 1 ? 'year' : 'years'}`,
        worked: `At $t = ${t}$: Plant A is $${fixedHU((hA * fA ** t), 1)}$ cm and Plant B is $${fixedHU((hB * fB ** t), 1)}$ cm`,
    };
}

// Hard (d): multi-step money: the first whole year a depreciating value falls below T; value to 2 d.p.
function hardFirstBelow(rng) {
    const a = rc(rng, [1800, 2400, 3000, 4500]);
    const p = rc(rng, [10, 12, 15, 20]);
    const f = (100 - p) / 100;
    const fs = fixedHU(f, 2);
    const tStar = ri(rng, 2, 6);
    const T = Math.round((a * f ** (tStar - 1) + a * f ** tStar) / 2);
    let t = 1;
    while (a * f ** t >= T) t++;
    if (t !== tStar) return null;
    const v = a * f ** t;
    const clue = [
        `A laptop costs \\$${a} and loses ${p}% of its value each year. Find its value after the first whole year in which it is worth less than \\$${T}. Give your answer to 2 decimal places.`,
        `A boat is valued at \\$${a} and depreciates by ${p}% a year. What is its value at the end of the first whole year in which it falls below \\$${T}? Give your answer to 2 decimal places.`,
        `A tablet costs \\$${a} and loses ${p}% of its value each year. What is its value at the end of the first whole year in which it is worth less than \\$${T}? Give your answer to 2 decimal places.`,
    ][ri(rng, 0, 2)];
    return {
        clue,
        answer: money(v),
        worked: `At $t = ${t}$: $${a} \\times ${fs}^{${t}} = ${money(v)}$, the first value below \\$${T}`,
        ...moneyAnswer(clue, v),
    };
}

function growthHard(rng) {
    const k = ri(rng, 0, 3);
    if (k === 0) return hardFirstExceed(rng);
    if (k === 1) return hardRate(rng);
    if (k === 2) return hardCompare(rng);
    return hardFirstBelow(rng);
}

function growthDecayOp(rng, diff) {
    if (diff === 'Easy') return retry(() => growthEasy(rng));
    if (diff === 'Medium') return ri(rng, 0, 1) === 0 ? growthMediumWrite(rng) : growthMediumEval(rng);
    return retry(() => growthHard(rng));
}

// ── match-graph ────────────────────────────────────────────────────────────────

const STEMS_EASY = [
    'Which equation matches the parabola shown?',
    'The graph shown is a parabola. Which equation matches it?',
    'Which of these equations matches the graph?',
    'Choose the equation of the graph shown.',
    'Which equation describes the graph below?',
    'Select the equation that matches the parabola in the diagram.',
];

// Easy: which equation matches the parabola (a x^2 + c, vertex on the y-axis).
function matchEasy(rng) {
    const a = rc(rng, [1, -1, 2, -2]);
    const c = nonZero(rng, -4, 4);
    const q = mcq(rng, rc(rng, STEMS_EASY), [
        `$y = ${quadEq(a, c)}$`,
        `$y = ${quadEq(-a, c)}$`,
        `$y = ${quadEq(a, -c)}$`,
        rc(rng, ['$y = 2^x$', '$y = 2x$']),
    ]);
    return {
        ...q,
        worked: `The graph ${a > 0 ? 'opens up' : 'opens down'} with turning point $(0, ${c})$, so the answer is ${q.answerDisplay}`,
        diagram: { type: 'parabola', h: 0, k: c, a, hideVertexLabel: true, essential: true },
    };
}

// Medium: features linking the graph and its equation (y-intercept, concavity, turning point on the y-axis).
function matchMedium(rng) {
    const k = ri(rng, 0, 2);
    if (k === 0) {
        const a = rc(rng, [1, -1, 2, -2, 3, -3]);
        const c = nonZero(rng, -4, 4);
        const eq = quadEq(a, c);
        return {
            clue: rc(rng, [
                `The graph of $y = ${eq}$ is shown. State the $y$-intercept.`,
                `The parabola shown has equation $y = ${eq}$. What is its $y$-intercept?`,
            ]),
            answer: String(c),
            answerDisplay: `$${c}$`,
            worked: `Put $x = 0$ into $y = ${eq}$ to get $y = ${c}$, so the $y$-intercept is ${c}`,
            diagram: { type: 'parabola', h: 0, k: c, a, hideVertexLabel: true, essential: true },
        };
    }
    if (k === 1) {
        const a = rc(rng, [1, -1, 2, -2, 3, -3]);
        const c = ri(rng, -4, 4);
        const eq = quadEq(a, c);
        const dir = a > 0 ? 'concave up' : 'concave down';
        return {
            clue: rc(rng, [
                `The graph of $y = ${eq}$ is shown. Is the parabola concave up or concave down?`,
                `Look at the graph of $y = ${eq}$. State whether the parabola is concave up or concave down.`,
            ]),
            answer: dir,
            answerDisplay: dir,
            worked: `The coefficient of $x^2$ is ${a}, which is ${a > 0 ? 'positive' : 'negative'}, so the parabola is ${dir}`,
            diagram: { type: 'parabola', h: 0, k: c, a, hideVertexLabel: true, essential: true },
        };
    }
    const a = rc(rng, [1, -1, 2, -2]);
    const h = rc(rng, [-2, -1, 0, 1, 2]);
    const k2 = nonZero(rng, -3, 3);
    const eq = h === 0 ? quadEq(a, k2) : vertexEq(a, h, k2);
    return {
        clue: rc(rng, [
            `The graph of $y = ${eq}$ is shown. Does its turning point lie on the $y$-axis? Give the turning point.`,
            `A parabola has equation $y = ${eq}$. Is its turning point on the $y$-axis? State the turning point.`,
        ]),
        answer: h === 0 ? `yes, (0, ${k2})` : `no, (${h}, ${k2})`,
        answerDisplay: h === 0 ? `Yes, $(0, ${k2})$` : `No, $(${h}, ${k2})$`,
        worked: h === 0
            ? `With no $(x - h)$ shift the turning point is $(0, ${k2})$, which lies on the $y$-axis`
            : `The turning point is $(${h}, ${k2})$, and $${h} \\neq 0$, so it is not on the $y$-axis`,
        diagram: { type: 'parabola', h, k: k2, a, hideVertexLabel: true, essential: true },
    };
}

// Hard: transformations and the exponential base (text MCQ, no diagram).
function matchHard(rng) {
    const k = ri(rng, 0, 3);
    if (k === 0) {
        // Vertical shift of y = x^2.
        const c = nonZero(rng, -5, 5);
        const m = Math.abs(c), dir = c > 0 ? 'up' : 'down', opp = c > 0 ? 'down' : 'up';
        const q = mcq(rng, `Compared with the graph of $y = x^2$, the graph of $y = ${quadEq(1, c)}$ is:`, [
            `moved ${units(m)} ${dir}`,
            `moved ${units(m)} ${opp}`,
            'reflected in the $x$-axis',
            `moved ${units(m)} to the right`,
        ]);
        return { ...q, worked: `The constant $${c}$ shifts the graph vertically, ${units(m)} ${dir}, with no reflection` };
    }
    if (k === 1) {
        // Reflection in the x-axis with a vertical shift.
        const c = nonZero(rng, -5, 5);
        const m = Math.abs(c), dir = c > 0 ? 'up' : 'down', opp = c > 0 ? 'down' : 'up';
        const q = mcq(rng, `Compared with the graph of $y = x^2$, the graph of $y = ${quadEq(-1, c)}$ is:`, [
            `reflected in the $x$-axis and moved ${units(m)} ${dir}`,
            `reflected in the $x$-axis and moved ${units(m)} ${opp}`,
            `moved ${units(m)} ${dir}, opening up`,
            'narrower, opening down',
        ]);
        return { ...q, worked: `The $-$ in front of $x^2$ reflects the graph in the $x$-axis, and $${c}$ moves it ${units(m)} ${dir}` };
    }
    if (k === 2) {
        // Steepness: the size of a in a x^2.
        const narrow = rng() < 0.5;
        const a = narrow ? rc(rng, [2, 3, 4, 5]) : rc(rng, [2, 3, 4]);
        const str = narrow ? `${a}` : `\\frac{1}{${a}}`;
        const q = mcq(rng, `Compared with the graph of $y = x^2$, the graph of $y = ${str}x^2$ is:`, [
            narrow ? 'narrower (steeper), opening up' : 'wider (less steep), opening up',
            narrow ? 'wider (less steep), opening up' : 'narrower (steeper), opening up',
            'the same width, opening down',
            `the same width, moved ${units(a)} up`,
        ]);
        return {
            ...q,
            worked: narrow
                ? `A coefficient of $${a} > 1$ makes the graph steeper, so it is narrower`
                : `A coefficient of $\\frac{1}{${a}} < 1$ makes the graph flatter, so it is wider`,
        };
    }
    // Exponential base: growth for b > 1, decay for 0 < b < 1; every graph passes through (0, 1).
    const grow = rng() < 0.5;
    const d = rc(rng, [2, 3, 5]);
    const b = grow ? `${d}` : `\\left(\\frac{1}{${d}}\\right)`;
    const trend = grow ? 'increasing' : 'decreasing';
    const other = grow ? 'decreasing' : 'increasing';
    const q = mcq(rng, `For the graph of $y = ${b}^x$, which statement is true?`, [
        `${trend}, passing through $(0, 1)$`,
        `${other}, passing through $(0, 1)$`,
        `${trend}, passing through $(1, 0)$`,
        `${other}, passing through $(0, 0)$`,
    ]);
    return {
        ...q,
        worked: grow
            ? `A base of ${d} is greater than 1, so the graph is increasing; every $b^x$ passes through $(0, 1)$`
            : `A base of $\\frac{1}{${d}}$ is between 0 and 1, so the graph is decreasing; every $b^x$ passes through $(0, 1)$`,
    };
}

function matchGraphOp(rng, diff) {
    if (diff === 'Easy') return matchEasy(rng);
    if (diff === 'Medium') return matchMedium(rng);
    return matchHard(rng);
}

// ── Export ─────────────────────────────────────────────────────────────────────

export const EXAM_OPS = {
    'Non-linear Relationships': {
        'table-equation': { fn: tableEquationOp, exclusive: true },
        'growth-decay': { fn: growthDecayOp, exclusive: true },
        'match-graph': { fn: matchGraphOp, exclusive: true },
    },
};
