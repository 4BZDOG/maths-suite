// generators/exam/linear.js — exam-style variants (see ./index.js for the contract):
// midpoint, distance, parallel / perpendicular lines, line equations, intercepts and
// linear models (Linear Relationships), modelled on the school's Year 9 Path assessment tasks.
// Every variant chooses its answer first and builds the clue from it, so answers are exact.
// Gradients may be fractions (written with \frac). Simultaneous solving is Path content,
// so the intersection-point variants give the point and ask for a constant (substitution only).

import { ri, rc, simplify, mcq, fixedHU } from '../genUtils.js';

// ── helpers ───────────────────────────────────────────────────────────────────
const sg = (rng) => (rng() < 0.5 ? -1 : 1);
const nzs = (rng, hi) => ri(rng, 1, hi) * sg(rng);                 // ±1..±hi, never 0
// reduced fraction with a positive denominator
function norm(n, d) {
    const s = simplify(n, d);
    return s.d < 0 ? { n: -s.n, d: -s.d } : s;
}
// LaTeX for a rational: "4", "-\frac{1}{2}"
function fracTex(n, d) {
    const s = norm(n, d);
    if (s.d === 1) return String(s.n);
    return `${s.n < 0 ? '-' : ''}\\frac{${Math.abs(s.n)}}{${s.d}}`;
}
// plain text for a rational used in an answer key: "4", "-1/2"
function fracPlain(n, d) {
    const s = norm(n, d);
    return s.d === 1 ? String(s.n) : `${s.n}/${s.d}`;
}
// "x", "-x", "3x", "-\frac{1}{2}x"
function mxTex(n, d) {
    const f = fracTex(n, d);
    if (f === '1') return 'x';
    if (f === '-1') return '-x';
    return `${f}x`;
}
const cTex = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`);
// "y = -\frac{2}{5}x + 2"
function lineTex(n, d, c) { return `y = ${mxTex(n, d)}${cTex(c)}`; }
// answer-key form, matching the core generators: "y=(2/5)x+2", "y=-x-3", "y=4x"
function linePlain(n, d, c) {
    const s = norm(n, d);
    const m = s.d === 1 ? (s.n === 1 ? '' : s.n === -1 ? '-' : String(s.n)) : `(${s.n}/${s.d})`;
    return `y=${m}x${c === 0 ? '' : c > 0 ? `+${c}` : `-${-c}`}`;
}
// "x + 2y" style left side with positive y coefficient: a x + b y
function lhsTex(a, b) {
    const t = (co, v) => (co === 1 ? v : co === -1 ? `-${v}` : `${co}${v}`);
    return `${t(a, 'x')} + ${t(b, 'y')}`;
}
// signed sum for worked lines: "-2 + 6", "5 - 3"
// A zero term is left out, so the sum never reads "14 + 0".
const sumTex = (a, b) => (a === 0 ? `${b}` : b === 0 ? `${a}` : `${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`);
const par = (n) => (n < 0 ? `(${n})` : `${n}`);
// nonzero integers the answer depends on: a fraction x-intercept -c/m
const isFrac = (n, d) => norm(n, d).d !== 1;

// ── Linear Relationships / midpoint ─────────────────────────────────────────────
// Easy (direct): the midpoint of a segment whose ends are M ± (u, w), so M is an integer.
function _midpointEasy(rng) {
    const mx = ri(rng, -5, 5), my = ri(rng, -5, 5);
    const u = nzs(rng, 6), w = nzs(rng, 6);
    const ax = mx - u, ay = my - w, bx = mx + u, by = my + w;
    const clue = rc(rng, [
        `Find the midpoint of the segment joining $(${ax}, ${ay})$ and $(${bx}, ${by})$.`,
        `Calculate the coordinates of the midpoint of $A(${ax}, ${ay})$ and $B(${bx}, ${by})$.`,
        `Point $A$ has coordinates $(${ax}, ${ay})$ and point $B$ has coordinates $(${bx}, ${by})$. Find the midpoint of $AB$.`,
        `Find the point halfway between $(${ax}, ${ay})$ and $(${bx}, ${by})$.`,
        `The line segment $AB$ has endpoints $A(${ax}, ${ay})$ and $B(${bx}, ${by})$. Determine the midpoint of $AB$.`,
        `Work out the coordinates of the midpoint of the segment from $(${ax}, ${ay})$ to $(${bx}, ${by})$.`,
    ]);
    return {
        clue,
        answer: `(${mx},${my})`,
        answerDisplay: `$(${mx}, ${my})$`,
        worked: `$M = \\left(\\frac{${sumTex(ax, bx)}}{2}, \\frac{${sumTex(ay, by)}}{2}\\right) = (${mx}, ${my})$`,
    };
}
// Medium (reverse): the midpoint and one end are given, find the other end B = 2M - A.
function _midpointMedium(rng) {
    let ax, ay, mx, my;
    do {
        ax = ri(rng, -7, 7); ay = ri(rng, -7, 7);
        mx = ri(rng, -6, 6); my = ri(rng, -6, 6);
    } while (ax === mx && ay === my);
    const bx = 2 * mx - ax, by = 2 * my - ay;
    const clue = rc(rng, [
        `The point $(${mx}, ${my})$ is the midpoint of the segment from $(${ax}, ${ay})$ to $B$. Find the coordinates of $B$.`,
        `Point $M$ is the midpoint of $AB$, where $M = (${mx}, ${my})$ and $A = (${ax}, ${ay})$. Find $B$.`,
        `A segment has one end at $(${ax}, ${ay})$ and midpoint $(${mx}, ${my})$. Find the coordinates of the other end.`,
        `The segment $PQ$ has midpoint $(${mx}, ${my})$ and endpoint $P = (${ax}, ${ay})$. Calculate the coordinates of $Q$.`,
        `Half-way along the segment from $(${ax}, ${ay})$ is the point $(${mx}, ${my})$. Where is the other end of the segment?`,
        `The midpoint of a line segment is $(${mx}, ${my})$. One endpoint is $(${ax}, ${ay})$. Find the other endpoint.`,
    ]);
    return {
        clue,
        answer: `(${bx},${by})`,
        answerDisplay: `$(${bx}, ${by})$`,
        worked: `$B_x = 2(${mx})${ax === 0 ? '' : ` - ${par(ax)}`} = ${bx}$, $B_y = 2(${my})${ay === 0 ? '' : ` - ${par(ay)}`} = ${by}$`,
    };
}

// ── Linear Relationships / distance ─────────────────────────────────────────────
// Easy: the two points differ by a Pythagorean triple, so the distance is a whole number.
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]];
function _distanceEasy(rng) {
    const [a, b, c] = rc(rng, TRIPLES);
    const [dx, dy] = rng() < 0.5 ? [a, b] : [b, a];
    const x1 = ri(rng, -6, 6), y1 = ri(rng, -6, 6);
    const x2 = x1 + dx * sg(rng), y2 = y1 + dy * sg(rng);
    const clue = rc(rng, [
        `Find the distance between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
        `Calculate the length of the segment joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
        `What is the distance between $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
        `Determine the distance from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
        `The points $(${x1}, ${y1})$ and $(${x2}, ${y2})$ are plotted. Find the length of the segment $PQ$, where $P$ and $Q$ are these points.`,
        `Work out the distance between $(${x1}, ${y1})$ and $(${x2}, ${y2})$, in units.`,
    ]);
    const ax = Math.abs(dx), ay = Math.abs(dy);
    return {
        clue,
        answer: String(c),
        answerDisplay: `$d = ${c}$ units`,
        worked: `$d = \\sqrt{${ax}^2 + ${ay}^2} = \\sqrt{${ax * ax + ay * ay}} = ${c}$`,
        diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
    };
}

// ── Linear Relationships / parallel-perp (Easy multiple choice) ────────────────────
// A line parallel to y = mx + c0 through (px, py). Distractors are the usual slips:
// the gradient's sign flipped, the perpendicular gradient, and a sign slip in c.
function _parallelMC(rng) {
    const mm = rc(rng, [-4, -3, -2, 2, 3, 4]);         // |m| > 1 so -1/m differs from -m
    const px = nzs(rng, 4), py = ri(rng, -6, 6);
    const c0 = ri(rng, -6, 6);
    const c = py - mm * px;
    const correct = lineTex(mm, 1, c);
    const wrongGrad = lineTex(-mm, 1, c);
    const perp = lineTex(-1, mm, c);                  // gradient -1/m
    const slip = lineTex(mm, 1, py + mm * px);        // c computed as py + m·px
    const given = lineTex(mm, 1, c0);
    const stem = rc(rng, [
        `Which equation describes the line parallel to $${given}$ that passes through $(${px}, ${py})$?`,
        `Which line is parallel to $${given}$ and passes through $(${px}, ${py})$?`,
        `The line $${given}$ is given. Which equation describes the line through $(${px}, ${py})$ that is parallel to it?`,
        `Which of these lines is parallel to $${given}$ and goes through $(${px}, ${py})$?`,
        `Choose the equation of the line through $(${px}, ${py})$ with the same gradient as $${given}$.`,
        `Which equation is that of the line parallel to $${given}$ through $(${px}, ${py})$?`,
    ]);
    const q = mcq(rng, stem, [`$${correct}$`, `$${wrongGrad}$`, `$${perp}$`, `$${slip}$`]);
    return {
        ...q,
        worked: `Parallel lines share a gradient, so $m = ${mm}$. Substitute $(${px}, ${py})$: $${py} = ${mm * px} + c$, so $c = ${c}$ and $${correct}$`,
    };
}

// ── Linear Relationships / line-equation ───────────────────────────────────────────
// Medium (6B): the lines y = mx + c and ax + by = k meet at (px, py). Find c by substitution.
function _interceptConstant(rng) {
    const px = ri(rng, -4, 5), py = ri(rng, -6, 9);
    const m = nzs(rng, 3);
    const c = py - m * px;
    if (c === 0) return null;
    const a = rc(rng, [1, 2, 3, -1, -2]), b = rc(rng, [1, 2]);
    const k = a * px + b * py;
    const yForm = `y = ${mxTex(m, 1)} + c`;
    const L = `${lhsTex(a, b)} = ${k}`;
    const clue = rc(rng, [
        `The lines $${yForm}$ and $${L}$ meet at $(${px}, ${py})$. Find the value of $c$.`,
        `The point $(${px}, ${py})$ lies on both $${yForm}$ and $${L}$. Find $c$.`,
        `Lines $${yForm}$ and $${L}$ intersect at $(${px}, ${py})$. Determine $c$.`,
        `The graphs of $${yForm}$ and $${L}$ cross at $(${px}, ${py})$. What is the value of $c$?`,
        `Find $c$ so that $${yForm}$ meets $${L}$ at the point $(${px}, ${py})$.`,
        `The line $${yForm}$ passes through $(${px}, ${py})$, where it meets $${L}$. Find $c$.`,
    ]);
    return {
        clue,
        answer: String(c),
        answerDisplay: `$c = ${c}$`,
        worked: m * px === 0
            ? `Substitute $(${px}, ${py})$ into $y = ${mxTex(m, 1)} + c$: $${py} = c$, so $c = ${c}$`
            : `Substitute $(${px}, ${py})$ into $y = ${mxTex(m, 1)} + c$: $${py} = ${m * px} + c$, so $c = ${py} - ${par(m * px)} = ${c}$`,
    };
}
// Hard (6A): a line through the intercepts (p, 0) and (0, c). Equation, then the area with the axes.
function _interceptsEquationArea(rng) {
    const p = nzs(rng, 9), c = nzs(rng, 9);
    if (!isFrac(-c, p)) return null;                // gradient -c/p must be a proper fraction
    const mn = -c, md = p;                           // gradient = (c - 0) / (0 - p)
    const eq = linePlain(mn, md, c);
    const eqTex = lineTex(mn, md, c);
    const areaTex = fracTex(Math.abs(p * c), 2);
    const clue = rc(rng, [
        `A straight line passes through $(${p}, 0)$ and $(0, ${c})$. Find the equation of the line in the form $y = mx + c$, then find the area of the triangle it forms with the coordinate axes.`,
        `The line joins the points $(${p}, 0)$ and $(0, ${c})$. Write its equation in the form $y = mx + c$, and hence find the area of the triangle formed by the line and the axes.`,
        `Find the equation of the line through $(${p}, 0)$ and $(0, ${c})$, and the area of the triangle enclosed by this line and the coordinate axes.`,
        `A line meets the $x$-axis at $(${p}, 0)$ and the $y$-axis at $(0, ${c})$. Give its equation as $y = mx + c$. Hence find the area of the triangle formed with the axes.`,
        `The line through $(${p}, 0)$ and $(0, ${c})$ forms a triangle with the axes. State its equation in the form $y = mx + c$, then find the triangle's area.`,
        `Write the equation of the line passing through $(${p}, 0)$ and $(0, ${c})$ in the form $y = mx + c$. Then calculate the area of the triangle it makes with the coordinate axes.`,
    ]);
    const areaDisp = areaTex;
    return {
        clue,
        answer: eq,
        answerDisplay: `$${eqTex}$; area $${areaDisp}$ square units`,
        worked: `Gradient $m = \\frac{${c} - 0}{0 - (${p})} = ${fracTex(mn, md)}$ and $c = ${c}$, so $${eqTex}$. Area $= \\frac{1}{2} \\times ${Math.abs(p)} \\times ${Math.abs(c)} = ${areaTex}$`,
        diagram: { type: 'number-plane', pts: [[0, c], [p, 0]], line: true, tri: true },
    };
}

// ── Linear Relationships / linear-models ───────────────────────────────────────────
// Easy (6B S1): substitute a decimal value into s = A - Bd.
function _modelSubstitute(rng) {
    const B = rc(rng, [2, 4, 6, 8]);
    const dHalf = ri(rng, 3, 30);                    // d = dHalf / 2, so B·d is a whole number
    const d = dHalf / 2;
    const s = ri(rng, 20, 180);
    const A = s + B * d;
    const dStr = fixedHU(d, 2);
    const clue = rc(rng, [
        `A market hall rents $s$ stalls when the price is $d$ dollars per stall, where $s = ${A} - ${B}d$. How many stalls are rented when $d = ${dStr}$?`,
        `The number of stalls rented, $s$, is modelled by $s = ${A} - ${B}d$, where $d$ is the price in dollars. Find $s$ when $d = ${dStr}$.`,
        `A stall-hire model is $s = ${A} - ${B}d$, where $s$ is the number of stalls rented and $d$ is the daily fee in dollars. Calculate $s$ for $d = ${dStr}$.`,
        `Using $s = ${A} - ${B}d$, find the number of stalls $s$ rented at a price of $d = ${dStr}$.`,
        `The model $s = ${A} - ${B}d$ gives the number of stalls rented, where $d$ dollars is the price per stall. Evaluate $s$ when $d = ${dStr}$.`,
        `A market rents out stalls at $d$ dollars each. The number of stalls rented is $s = ${A} - ${B}d$. How many stalls are rented if $d = ${dStr}$?`,
    ]);
    return {
        clue,
        answer: String(s),
        answerDisplay: `$s = ${s}$`,
        worked: `$s = ${A} - ${B} \\times ${dStr} = ${A} - ${B * d} = ${s}$`,
    };
}
// Medium MC (6B S3): d = d0 gives a negative number of stalls, so it is not practical.
function _modelPracticality(rng) {
    const B = rc(rng, [2, 3, 4, 5, 6]);
    const d0 = ri(rng, 40, 80);
    const k = ri(rng, 3, 40);
    const A = B * d0 - k;                            // s = A - B·d0 = -k
    const s0 = A - B * d0;
    const stem = rc(rng, [
        `The model $s = ${A} - ${B}d$ gives the number of stalls rented at a price of $d$ dollars. Why does $d = ${d0}$ not make practical sense?`,
        `A hall rents $s$ stalls at $d$ dollars each, using $s = ${A} - ${B}d$. Which statement explains why $d = ${d0}$ does not make practical sense?`,
        `Using $s = ${A} - ${B}d$, why is the price $d = ${d0}$ not realistic?`,
        `The number of stalls is given by $s = ${A} - ${B}d$. Which is the best reason that $d = ${d0}$ is not a sensible price?`,
        `For the model $s = ${A} - ${B}d$, which statement best explains why $d = ${d0}$ does not make practical sense?`,
        `Consider $s = ${A} - ${B}d$. Why does $d = ${d0}$ give a result that makes no practical sense?`,
    ]);
    const q = mcq(rng, stem, [
        `$s = ${s0}$, but a number of stalls cannot be negative.`,
        `$s = ${-s0}$, which is a valid number of stalls.`,
        `$s = ${s0}$, but a negative price is not allowed.`,
        `$s = ${B * d0}$, which is more than the hall can hold.`,
    ]);
    return {
        ...q,
        worked: `Substitute $d = ${d0}$: $s = ${A} - ${B * d0} = ${s0}$, and a number of stalls cannot be negative`,
    };
}

// ── Linear Relationships / intercepts (Hard, 6B S4) ────────────────────────────────
// Both intercepts of two lines y = mx + c, with at least one fractional x-intercept.
function _twoLineIntercepts(rng) {
    const l = [];
    for (let i = 0; i < 2; i++) l.push({ m: nzs(rng, 4), c: nzs(rng, 9) });
    if (l[0].m === l[1].m && l[0].c === l[1].c) return null;
    if (!l.some(({ m, c }) => isFrac(-c, m))) return null;
    const pts = l.map(({ m, c }) => ({ xn: -c, xd: m, c }));
    const clue = rc(rng, [
        `Find the coordinates of the $x$-intercept and the $y$-intercept of each line: $${lineTex(l[0].m, 1, l[0].c)}$ and $${lineTex(l[1].m, 1, l[1].c)}$.`,
        `For the lines $${lineTex(l[0].m, 1, l[0].c)}$ and $${lineTex(l[1].m, 1, l[1].c)}$, state where each line crosses the $x$-axis and the $y$-axis.`,
        `Write down the intercepts on both axes for each of these lines: $${lineTex(l[0].m, 1, l[0].c)}$ and $${lineTex(l[1].m, 1, l[1].c)}$.`,
        `Find the $x$- and $y$-intercepts of the lines $${lineTex(l[0].m, 1, l[0].c)}$ and $${lineTex(l[1].m, 1, l[1].c)}$.`,
        `Each line below crosses both axes: $${lineTex(l[0].m, 1, l[0].c)}$ and $${lineTex(l[1].m, 1, l[1].c)}$. Give the coordinates of all four intercepts.`,
        `Calculate the intercepts of $${lineTex(l[0].m, 1, l[0].c)}$ and of $${lineTex(l[1].m, 1, l[1].c)}$ on the two axes.`,
    ]);
    const answer = pts.map(p => `(${fracPlain(p.xn, p.xd)},0),(0,${p.c})`).join(';');
    const disp = pts.map((p, i) => `line ${i + 1}: $(${fracTex(p.xn, p.xd)}, 0)$ and $(0, ${p.c})$`).join('; ');
    return {
        clue,
        answer,
        answerDisplay: disp,
        worked: pts.map((p, i) => `line ${i + 1}: set $y = 0$ to get $x = ${fracTex(p.xn, p.xd)}$; set $x = 0$ to get $y = ${p.c}$`).join('. '),
    };
}

// ── EXAM_OPS ─────────────────────────────────────────────────────────────────────
// Each key returns a variant only at the difficulties its style is assigned to (null elsewhere).
const onlyAt = (diff, fn) => (rng, d) => (d === diff ? fn(rng) : null);

export const EXAM_OPS = {
    'Linear Relationships': {
        midpoint: {
            fn(rng, diff) {
                if (diff === 'Easy') return _midpointEasy(rng);
                if (diff === 'Medium') return _midpointMedium(rng);
                return null;
            },
            exclusive: false,
        },
        distance: { fn: onlyAt('Easy', _distanceEasy), exclusive: false },
        'parallel-perp': { fn: onlyAt('Easy', _parallelMC), exclusive: false },
        'line-equation': {
            fn(rng, diff) {
                if (diff === 'Medium') return _interceptConstant(rng);
                if (diff === 'Hard') return _interceptsEquationArea(rng);
                return null;
            },
            exclusive: false,
        },
        'linear-models': {
            fn(rng, diff) {
                if (diff === 'Easy') return _modelSubstitute(rng);
                if (diff === 'Medium') return _modelPracticality(rng);
                return null;
            },
            exclusive: false,
        },
        intercepts: { fn: onlyAt('Hard', _twoLineIntercepts), exclusive: false },
    },
};

// exported for the test file (pure helpers only)
export const _linearHelpers = { fracTex, fracPlain, linePlain, lineTex };
