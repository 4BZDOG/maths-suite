// generators/topics/algebra/models.js — where a line crosses the axes, and equations for everyday amounts
// (MA4-LIN-C-01, MA5-LIN-C-01), for Linear Relationships: intercepts and linear-models.
// The questions with graphs and tables are in generators/exam/linePictures.js.
// Easy reads a number from the equation or uses the equation once. Medium solves one equation. Hard works out
// the equation first, or needs both intercepts, or compares two plans.

import { gcd, lcm, mcq, rc, ri } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { groupThin, nonZero } from '../../shared/number.js';
import { dollars, fracTex, number } from '../../shared/answers.js';
import { forStage, ruleOf } from '../../shared/growingPatterns.js';
import { CHANGES, COSTS, amount, equationOf, letters, modelOf, plural } from '../../shared/linearModels.js';

const attempt = firstOf(300);
const right = (m, c) => (c || !m ? `${m ? ruleOf(m, 0, 'x') : ''}${m ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : c}` : ruleOf(m, 0, 'x'));
const swapped = (m, c) => `${c} ${m < 0 ? '-' : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}x`;
const at = (x, y) => ({ answer: `(${x},${y})`, answerDisplay: `$(${x}, ${y})$` });
const xIs = (v) => ({ answer: String(v), answerDisplay: `$x = ${v}$` });
const br = (v) => (v < 0 ? `(${v})` : v);
/** The step from 0 = mx + c to x, as it is written in the working. */
const toZero = (m, c) => `$0 = ${right(m, c)}$, so $${ruleOf(m, 0, 'x')} = ${-c}$${Math.abs(m) === 1 && m > 0 ? '' : ` and $x = ${fracTex(m < 0 ? c : -c, Math.abs(m))}$`}`;
/** A line that crosses the x-axis at a whole number p. */
const line = (rng, top = 6) => { const m = nonZero(rng, -top, top), p = nonZero(rng, -6, 6); return { m, p, c: -m * p, tex: `y = ${right(m, -m * p)}` }; };

const INTERCEPTS = {
    Easy: [
        function constant(rng) {
            const m = nonZero(rng, -6, 6), c = nonZero(rng, -9, 9), e = rng() < 0.3 ? swapped(m, c) : right(m, c);
            return {
                clue: rc(rng, [`What is the {{concept:y-intercept}} of the line $y = ${e}$?`, `At what value of $y$ does the line $y = ${e}$ cross the $y$-axis?`, `Write down the {{concept:y-intercept}} of $y = ${e}$.`]),
                ...number(c), worked: `When $x = 0$, $y = ${c}$, so the $y$-intercept is $${c}$`,
            };
        },
        function point(rng) {
            const m = nonZero(rng, -6, 6), c = nonZero(rng, -9, 9);
            return {
                clue: rc(rng, [`Write the coordinates of the point where the line $y = ${right(m, c)}$ crosses the $y$-axis.`, `The line $y = ${right(m, c)}$ meets the $y$-axis at a point. What are its coordinates?`]),
                ...at(0, c), worked: `On the $y$-axis $x = 0$, so $y = ${c}$. The point is $(0, ${c})$`,
            };
        },
        function which(rng) {
            const c = nonZero(rng, -6, 6), m = ri(rng, 2, 6), n = ri(rng, 2, 6);
            return Math.abs(c) !== m && Math.abs(c) !== 1 && n !== Math.abs(c) ? {
                ...mcq(rng, rc(rng, [`Which line has a $y$-intercept of $${c}$?`, `Which of these lines crosses the $y$-axis at $(0, ${c})$?`]), [right(m, c), right(c, m), right(n, -c), right(c, 0)].map(e => `$y = ${e}$`)),
                worked: `Put $x = 0$ into each equation. $y = ${right(m, c)}$ gives $y = ${c}$`,
            } : null;
        },
        function atZero(rng) {
            const { m, p, c, tex } = line(rng);
            const hit = rng() < 0.5, x = hit ? p : p + rc(rng, [-1, 1]), y = m * x + c;
            return {
                clue: `Find the value of $y$ on the line $${tex}$ when $x = ${x}$. Is this point on the $x$-axis?`,
                answer: `y=${y}, ${y ? 'No' : 'Yes'}`, answerDisplay: `$y = ${y}$, ${y ? 'no' : 'yes'}`, worked: `$y = ${m === 1 ? '' : m === -1 ? '-' : `${m} \\times `}${br(x)} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${y}$. A point is on the $x$-axis when $y = 0$`,
            };
        },
        function plusForm(rng) {
            const p = ri(rng, 3, 12), axis = rng() < 0.5;
            return {
                clue: `Where does the line $x + y = ${p}$ cross the $${axis ? 'x' : 'y'}$-axis? Give the coordinates.`,
                ...(axis ? at(p, 0) : at(0, p)), worked: `On the $${axis ? 'x' : 'y'}$-axis $${axis ? 'y' : 'x'} = 0$, so $${axis ? 'x' : 'y'} = ${p}$`,
            };
        },
        function startOf(rng) {
            const M = modelOf(rng, CHANGES, 'intercept story'), e = equationOf(M);
            return {
                clue: `The equation $${e.tex}$ gives ${letters(M)}. What is the ${M.what} at the start?`,
                ...unit(M, M.F), worked: `At the start $${M.v} = 0$, so $${M.V} = ${M.F}$`,
            };
        },
    ],
    Medium: [
        function crossing(rng) {
            const { m, p, c, tex } = line(rng), e = rng() < 0.3 ? `y = ${swapped(m, c)}` : tex;
            return {
                clue: rc(rng, [`Find the {{concept:x-intercept}} of the line $${e}$.`, `At what value of $x$ does the line $${e}$ cross the $x$-axis?`, `Find the value of $x$ where the line $${e}$ meets the $x$-axis.`]),
                ...xIs(p), worked: `On the $x$-axis $y = 0$: ${toZero(m, c)}`,
            };
        },
        function half(rng) {
            const m = nonZero(rng, -6, 6), c = nonZero(rng, -9, 9);
            return c % m ? {
                clue: rc(rng, [`Find the exact {{concept:x-intercept}} of the line $y = ${right(m, c)}$.`, `Where does the line $y = ${right(m, c)}$ cross the $x$-axis? Give an exact value.`]),
                answer: fracTex(m < 0 ? c : -c, Math.abs(m)).replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2'), answerDisplay: `$x = ${fracTex(m < 0 ? c : -c, Math.abs(m))}$`, worked: `On the $x$-axis $y = 0$: ${toZero(m, c)}`,
            } : null;
        },
        function both(rng) {
            const { m, p, c, tex } = line(rng);
            return {
                clue: rc(rng, [`Find the coordinates of the points where the line $${tex}$ crosses the two axes.`, `Find the $x$-intercept and the $y$-intercept of the line $${tex}$. Give the coordinates of both points.`]),
                answer: `(${p},0),(0,${c})`, answerDisplay: `$(${p}, 0)$ and $(0, ${c})$`, worked: `When $x = 0$, $y = ${c}$. When $y = 0$: ${toZero(m, c)}`,
            };
        },
        function findConstant(rng) {
            const { m, p, c } = line(rng);
            return {
                clue: rc(rng, [`The line $y = ${ruleOf(m, 0, 'x')} + k$ has an $x$-intercept of $${p}$. Find the value of $k$.`, `The line $y = ${ruleOf(m, 0, 'x')} + k$ passes through $(${p}, 0)$. What is $k$?`]),
                answer: String(c), answerDisplay: `$k = ${c}$`, worked: `Put $x = ${p}$ and $y = 0$ into the equation: $0 = ${m === 1 ? '' : m === -1 ? '-' : `${m} \\times `}${br(p)} + k$, so $k = ${c}$`,
            };
        },
        function runsOut(rng) {
            const M = modelOf(rng, CHANGES.filter(c => c.down), 'intercept story'), t = ri(rng, 3, 12), F = M.r * t;
            if (!M.fits(F)) return null;
            return {
                clue: `${M.say(F, M.r)} After how many ${M.unit}s does ${M.it} ${M.done}?`,
                ...number(t, ` ${M.unit}s`), worked: `After $${M.v}$ ${M.unit}s, $${equationOf({ ...M, F }).tex}$. Put $${M.V} = 0$: $${M.r === 1 ? '' : M.r}${M.v} = ${F}$, so $${M.v} = ${t}$`,
            };
        },
    ],
    Medium5: [
        function twoForm(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 2, 6), p = nonZero(rng, -6, 8), r = a * p;
            return a !== b && r % b === 0 && gcd(gcd(a, b), Math.abs(r)) === 1 ? {
                clue: rc(rng, [`Find the $x$-intercept and the $y$-intercept of the line $${a}x + ${b}y = ${r}$.`, `Where does the line $${a}x + ${b}y = ${r}$ cross each axis? Give the coordinates of both points.`]),
                answer: `(${p},0),(0,${r / b})`, answerDisplay: `$(${p}, 0)$ and $(0, ${r / b})$`, worked: `When $y = 0$, $${a}x = ${r}$, so $x = ${p}$. When $x = 0$, $${b}y = ${r}$, so $y = ${r / b}$`,
            } : null;
        },
    ],
    Hard: [
        function triangle(rng) {
            const { m, p, c, tex } = line(rng, 5), area = Math.abs(p * c) / 2;
            return {
                clue: rc(rng, [`The line $${tex}$ and the two axes form a triangle. Find the area of the triangle.`, `Find the area of the triangle between the line $${tex}$, the $x$-axis and the $y$-axis.`]),
                ...number(area, ' square units'), worked: `The line crosses the axes at $(0, ${c})$ and $(${p}, 0)$: ${toZero(m, c)}. Area $= \\frac{1}{2} \\times ${Math.abs(p)} \\times ${Math.abs(c)} = ${area}$`,
            };
        },
        function fromArea(rng) {
            const known = ri(rng, 2, 9), other = ri(rng, 3, 12), area = known * other / 2, [on, off, P] = rng() < 0.5 ? ['x', 'y', `(${known}, 0)`] : ['y', 'x', `(0, ${known})`];
            return {
                clue: rc(rng, [`A line crosses the $${on}$-axis at $${P}$ and has a positive $${off}$-intercept. The triangle it makes with the axes has an area of $${area}$ square units. Find the $${off}$-intercept.`, `The triangle between a line and the two axes has an area of $${area}$ square units. The line passes through $${P}$ and its $${off}$-intercept is positive. What is the $${off}$-intercept?`]),
                ...number(other), worked: `$\\frac{1}{2} \\times ${known} \\times h = ${area}$, so $${known}h = ${2 * area}$ and $h = ${other}$. The $${off}$-intercept is $${other}$`,
            };
        },
        function lengthBetween(rng) {
            const [a, b, h] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [4, 3, 5], [12, 5, 13], [9, 12, 15]]), s = rng() < 0.5 ? 1 : -1, k = -s;
            const g = gcd(a, b), n = b / g, d = a / g;   // y = (b / a) x with its sign, and a y-intercept of ±b
            return {
                clue: `The line $y = ${s < 0 ? '-' : ''}${d === 1 ? `${n === 1 ? '' : n}x` : `\\frac{${n}}{${d}}x`} ${k < 0 ? '-' : '+'} ${b}$ crosses the axes at $P$ and $Q$. Find the distance from $P$ to $Q$.`,
                ...number(h, ' units'), worked: `When $x = 0$, $y = ${k * b}$. When $y = 0$, $x = ${a}$. By Pythagoras' theorem $PQ^2 = ${a}^2 + ${b}^2 = ${h * h}$, so $PQ = ${h}$`,
            };
        },
        function shared(rng) {
            const p = nonZero(rng, -5, 5), m = nonZero(rng, -5, 5), n = nonZero(rng, -5, 5);
            return m !== n && Math.abs(p * (m - n)) > 1 ? {
                clue: `The lines $y = ${right(m, -m * p)}$ and $y = ${ruleOf(n, 0, 'x')} + k$ cross the $x$-axis at the same point. Find the value of $k$.`,
                answer: String(-n * p), answerDisplay: `$k = ${-n * p}$`, worked: `For the first line ${toZero(m, -m * p)}. Put $(${p}, 0)$ into the second: $0 = ${n === 1 ? '' : n === -1 ? '-' : `${n} \\times `}${br(p)} + k$, so $k = ${-n * p}$`,
            } : null;
        },
        function throughTwo(rng) {
            const { m, p, c } = line(rng, 4), x1 = nonZero(rng, -4, 4), x2 = x1 + rc(rng, [2, 3, 4]);
            return x1 !== p && x2 !== p && x2 && Math.abs(c) < 20 ? {
                clue: `A line passes through $(${x1}, ${m * x1 + c})$ and $(${x2}, ${m * x2 + c})$. Find its $x$-intercept and its $y$-intercept.`,
                answer: `(${p},0),(0,${c})`, answerDisplay: `$x$-intercept $${p}$, $y$-intercept $${c}$`,
                worked: `$y$ changes by $${m * (x2 - x1)}$ as $x$ goes up by $${x2 - x1}$, so it changes by $${m}$ each time and $y = ${right(m, c)}$. The $y$-intercept is $${c}$. When $y = 0$: ${toZero(m, c)}`,
            } : null;
        },
        function whichFirst(rng) {
            const M = modelOf(rng, CHANGES.filter(c => c.down && c.V !== 'B'), 'intercept story'), r = [M.r, M.another().r], t = [ri(rng, 3, 12), ri(rng, 3, 12)], F = r.map((x, i) => x * t[i]);
            if (r[0] === r[1] || t[0] === t[1] || F[0] === F[1] || !F.every(M.fits) || (F[0] < F[1]) === (t[0] < t[1])) return null;
            const [one, two] = ['A', 'B'].map((n, i) => `$${equationOf({ ...M, F: F[i], r: r[i] }).tex}$ for ${M.each} ${n}`), first = t[0] < t[1] ? 0 : 1;
            return {
                clue: `${M.two} ${one} and ${two}. Which ${M.each} is first to ${M.done}, and how much sooner?`,
                answer: `${'AB'[first]}, ${Math.abs(t[0] - t[1])} ${M.unit}${Math.abs(t[0] - t[1]) === 1 ? '' : 's'}`, answerDisplay: `${M.each[0].toUpperCase()}${M.each.slice(1)} ${'AB'[first]}, by ${plural(Math.abs(t[0] - t[1]), M.unit)}`,
                worked: `Put $${M.V} = 0$ into each. A: $${F[0]} \\div ${r[0]} = ${t[0]}$ ${M.unit}s. B: $${F[1]} \\div ${r[1]} = ${t[1]}$ ${M.unit}s. The difference is ${plural(Math.abs(t[0] - t[1]), M.unit)}`,
            };
        },
    ],
    Hard5: [
        function lcmForm(rng) {
            const p = nonZero(rng, -8, 8), c = nonZero(rng, -8, 8), L = lcm(Math.abs(p), Math.abs(c)), a = L / p, b = L / c;
            return Math.abs(a) !== Math.abs(b) && a > 0 && L > 5 ? {
                clue: `The line $${a === 1 ? '' : a}x ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y = ${L}$ and the axes form a triangle. Find its area.`,
                ...number(Math.abs(p * c) / 2, ' square units'), worked: `When $y = 0$, $x = ${p}$. When $x = 0$, $y = ${c}$. Area $= \\frac{1}{2} \\times ${Math.abs(p)} \\times ${Math.abs(c)} = ${Math.abs(p * c) / 2}$`,
            } : null;
        },
    ],
};

const unit = (M, v) => (M.V === 'C' || M.money ? dollars(v) : M.u === '%' ? { answer: String(v), answerDisplay: `$${v}\\%$` } : number(v, M.u));
const charges = (M, F = M.F, r = M.r) => `${M.who} charges a ${M.fee} of $\\$${F}$ plus $\\$${r}$ per ${M.unit}.`;
const costOf = (M, n) => `$${M.F} + ${M.r} \\times ${n} = ${groupThin(M.at(n))}$`;

const MODELS = {
    Easy: [
        function writeCost(rng) {
            const M = modelOf(rng, COSTS, 'cost');
            return { clue: rc(rng, [`${charges(M)} Write an equation for ${letters(M)}.`, `${charges(M)} Write a formula for ${letters(M)}.`]), ...equation(M), worked: `$\\$${M.r}$ for each ${M.unit} is $${M.r}${M.v}$, and the ${M.fee} adds $\\$${M.F}$: $${equationOf(M).tex}$` };
        },
        function findCost(rng) {
            const M = modelOf(rng, COSTS, 'cost');
            return { clue: rc(rng, [`${charges(M)} Find the cost of ${M.job(M.n)}.`, `${charges(M)} How much does ${M.job(M.n)} cost?`]), ...dollars(M.at(M.n)), worked: costOf(M, M.n) };
        },
        function useEquation(rng) {
            const M = modelOf(rng, COSTS, 'cost'), e = equationOf(M).tex;
            return { clue: rc(rng, [`${M.who} uses the equation $${e}$ for ${letters(M)}. Find $C$ when $${M.v} = ${M.n}$.`, `The equation $${e}$ gives ${letters(M)}. What is the cost of ${M.job(M.n)}?`]), ...dollars(M.at(M.n)), worked: `$C = ${M.r} \\times ${M.n} + ${M.F} = ${groupThin(M.at(M.n))}$` };
        },
        function meaning(rng) {
            const M = modelOf(rng, COSTS, 'cost'), e = equationOf(M).tex, fee = rng() < 0.5;
            return { clue: `${M.who} uses the equation $${e}$ for ${letters(M)}. ${fee ? `How much is the ${M.fee}?` : `How much is charged per ${M.unit}?`}`, ...dollars(fee ? M.F : M.r), worked: fee ? `The ${M.fee} is the cost when $${M.v} = 0$: $\\$${M.F}$` : `Each extra ${M.unit} adds the number in front of $${M.v}$: $\\$${M.r}$` };
        },
        function changeAfter(rng) {
            const M = modelOf(rng, CHANGES, 'change'), v = M.at(M.n);
            return v > 0 ? { clue: `${M.say(M.F, M.r)} Find the ${M.what} after ${plural(M.n, M.unit)}.`, ...unit(M, v), worked: `$${M.F} ${M.down ? '-' : '+'} ${M.r === 1 ? '' : `${M.r} \\times `}${M.n} = ${v}$` } : null;
        },
    ],
    Medium: [
        function howMany(rng) {
            const M = modelOf(rng, COSTS, 'cost'), C = M.at(M.n);
            const ask = { hour: 'How many hours were charged for?', km: 'How long was the trip?', month: 'How many months were charged for?', shirt: 'How many shirts were printed?', guest: 'How many guests were there?' }[M.unit];
            return { clue: rc(rng, [`${charges(M)} The total cost was $\\$${groupThin(C)}$. ${ask}`, `${charges(M)} A customer paid $\\$${groupThin(C)}$. ${ask}`]), ...number(M.n, ` ${M.unit === 'km' ? 'km' : `${M.unit}s`}`), worked: `Take off the ${M.fee}: $${groupThin(C)} - ${M.F} = ${groupThin(C - M.F)}$. Then $${groupThin(C - M.F)} \\div ${M.r} = ${M.n}$` };
        },
        function findRate(rng) {
            const M = modelOf(rng, COSTS, 'cost'), C = M.at(M.n);
            return { clue: rc(rng, [`${M.who} charges a ${M.fee} of $\\$${M.F}$ and then the same amount for each ${M.unit}. The cost of ${M.job(M.n)} is $\\$${groupThin(C)}$. How much is charged per ${M.unit}?`, `The cost of ${M.job(M.n)} is $\\$${groupThin(C)}$, including a ${M.fee} of $\\$${M.F}$. Find the charge per ${M.unit}.`]), ...dollars(M.r), answerDisplay: `$\\$${M.r}$ per ${M.unit}`, worked: `Take off the ${M.fee}: $${groupThin(C)} - ${M.F} = ${groupThin(C - M.F)}$. Then $${groupThin(C - M.F)} \\div ${M.n} = ${M.r}$` };
        },
        function writeChange(rng) {
            const M = modelOf(rng, CHANGES, 'change');
            return { clue: `${M.say(M.F, M.r)} Write an equation for ${letters(M)}.`, ...equation(M), worked: `It starts at $${M.F}$ and goes ${M.down ? 'down' : 'up'} by $${M.r}$ each ${M.unit}, so $${equationOf(M).tex}$` };
        },
        function whenIs(rng) {
            const M = modelOf(rng, CHANGES, 'change'), v = M.at(M.n);
            return v > 0 ? { clue: rc(rng, [`${M.say(M.F, M.r)} After how many ${M.unit}s is the ${M.what} ${amount(M, v)}?`, `${M.say(M.F, M.r)} How long does it take for the ${M.what} to be ${amount(M, v)}?`]), ...number(M.n, ` ${M.unit}s`), worked: `The change is $${Math.max(v, M.F)} - ${Math.min(v, M.F)} = ${Math.abs(v - M.F)}$, and $${Math.abs(v - M.F)} \\div ${M.r} = ${M.n}$ ${M.unit}s` } : null;
        },
        function noSense(rng) {
            const M = modelOf(rng, CHANGES.filter(c => c.down), 'change'), t = Math.floor(M.F / M.r) + ri(rng, 2, 5), v = M.at(t);
            const why = { 'burn out': 'a height cannot be negative.', empty: 'an amount of water cannot be negative.', 'run flat': 'a charge cannot be less than $0\\%$.', 'reach the ground': 'the drone would be below the ground.' }[M.done], e = equationOf(M).tex;
            return {
                ...mcq(rng, `The equation $${e}$ models ${letters(M)}. Why can the model {{constraint:not}} be used when $${M.v} = ${t}$?`, [`It gives $${M.V} = ${v}$, but ${why}`, `It gives $${M.V} = ${-v}$, which is too large.`, `It gives $${M.V} = ${M.F + M.r * t}$, which is more than at the start.`, `$${t}$ is not a whole number of ${M.unit}s.`]),
                worked: `$${M.V} = ${M.F} - ${M.r === 1 ? '' : `${M.r} \\times `}${t} = ${v}$, and ${why.replace(/\.$/, '')}`,
            };
        },
        function cheaper(rng) {
            const M = modelOf(rng, COSTS, 'cost'), { F, r } = M.another(), a = M.at(M.n), b = F + r * M.n;
            if ((F - M.F) * (r - M.r) >= 0 || a === b) return null;
            return {
                clue: `Company A charges a ${M.fee} of $\\$${M.F}$ plus $\\$${M.r}$ per ${M.unit}. Company B charges a ${M.fee} of $\\$${F}$ plus $\\$${r}$ per ${M.unit}. Which company is cheaper for ${M.job(M.n)}, and by how much?`,
                answer: `${a < b ? 'A' : 'B'}, $${Math.abs(a - b)}`, answerDisplay: `Company ${a < b ? 'A' : 'B'}, by $\\$${Math.abs(a - b)}$`, worked: `A: ${costOf(M, M.n)}. B: $${F} + ${r} \\times ${M.n} = ${groupThin(b)}$. The difference is $\\$${Math.abs(a - b)}$`,
            };
        },
    ],
    Hard: [
        function twoCosts(rng) {
            const M = modelOf(rng, COSTS, 'cost'), n1 = M.n, n2 = M.another().n, C1 = M.at(n1), C2 = M.at(n2);
            if (n2 - n1 < 2) return null;
            const step = `$${n2 - n1}$ extra ${M.unit === 'km' ? 'km' : `${M.unit}s`} cost $\\$${groupThin(C2 - C1)}$, so each ${M.unit} costs $${groupThin(C2 - C1)} \\div ${n2 - n1} = ${M.r}$ dollars`, fee = `The ${M.fee} is $${groupThin(C1)} - ${M.r} \\times ${n1} = ${M.F}$ dollars`;
            const says = `${M.who} charges a ${M.fee} and then the same amount for each ${M.unit}. The cost of ${M.job(n1)} is $\\$${groupThin(C1)}$, and ${M.job(n2)} costs $\\$${groupThin(C2)}$.`, n3 = n2 + ri(rng, 1, 5);
            return rc(rng, [
                { clue: `${says} How much is the ${M.fee}?`, ...dollars(M.F), worked: `${step}. ${fee}` },
                { clue: `${says} Write an equation for ${letters(M)}.`, ...equation(M), worked: `${step}. ${fee}, so $${equationOf(M).tex}$` },
                { clue: `${says} Find the cost of ${M.job(n3)}.`, ...dollars(M.at(n3)), worked: `${step}. ${fee}. Then ${costOf(M, n3)} dollars` },
            ]);
        },
        function twoLevels(rng) {
            const M = modelOf(rng, CHANGES.filter(c => c.down), 'change'), t = ri(rng, 6, 14), F = M.r * t, a = ri(rng, 2, 3), b = a + ri(rng, 2, 3), v = (n) => F - M.r * n;
            if (!M.fits(F) || b >= t) return null;
            return {
                clue: `The ${M.what} goes down at a steady rate. It is ${amount(M, v(a))} after ${plural(a, M.unit)} and ${amount(M, v(b))} after ${plural(b, M.unit)}. How long after the start does ${M.it} ${M.done}?`,
                ...number(t, ` ${M.unit}s`), worked: `It drops $${v(a) - v(b)}$ in $${b - a}$ ${M.unit}s, which is $${M.r}$ each ${M.unit}. From $${v(b)}$ it takes another $${v(b)} \\div ${M.r} = ${t - b}$ ${M.unit}s, so $${b} + ${t - b} = ${t}$ ${M.unit}s`,
            };
        },
        function budget(rng) {
            const M = modelOf(rng, COSTS.filter(c => c.v !== 'm'), 'cost'), left = ri(rng, 1, M.r - 1), B = M.at(M.n) + left;
            return {
                clue: `${charges(M)} What is the greatest whole number of ${M.unit === 'km' ? 'kilometres' : `${M.unit}s`} that $\\$${groupThin(B)}$ will pay for, and how much money is left over?`,
                answer: `${M.n} ${M.unit === 'km' ? 'km' : `${M.unit}s`}, $${left}`, answerDisplay: `${plural(M.n, M.unit)}, with $\\$${left}$ left over`, worked: `$${groupThin(B)} - ${M.F} = ${groupThin(B - M.F)}$, and $${groupThin(B - M.F)} \\div ${M.r}$ is $${M.n}$ with $\\$${left}$ left over`,
            };
        },
        function sharing(rng) {
            const M = modelOf(rng, COSTS.filter(c => /bike|kayak|hall|taxi|removal/i.test(c.who)), 'cost'), k = ri(rng, 3, 5), each = M.at(M.n) / k;
            return Number.isInteger(each) ? { clue: `${charges(M)} $${k}$ friends share the cost of ${M.job(M.n)} equally. How much does each friend pay?`, ...dollars(each), worked: `The cost is ${costOf(M, M.n)} dollars. Each friend pays $${groupThin(M.at(M.n))} \\div ${k} = ${Number.isInteger(each) ? each : each.toFixed(2)}$ dollars` } : null;
        },
        function discount(rng) {
            const M = modelOf(rng, COSTS, 'cost'), p = rc(rng, [5, 10, 15, 20, 25]), C = M.at(M.n), pay = C * (100 - p) / 100;
            return Number.isInteger(pay) ? { clue: `${charges(M)} New customers get $${p}\\%$ off the total. How much does a new customer pay for ${M.job(M.n)}?`, ...dollars(pay), worked: `The full cost is ${costOf(M, M.n)} dollars. $${100 - p}\\%$ of $\\$${groupThin(C)}$ is $\\$${groupThin(pay)}$` } : null;
        },
        function goal(rng) {
            const M = modelOf(rng, CHANGES.filter(c => c.money), 'change'), goalAt = rc(rng, [200, 250, 300, 400, 500, 600]), n = Math.ceil((goalAt - M.F) / M.r), over = M.at(n) - goalAt;
            return n > 4 && n < 21 && over ? { clue: `${M.say(M.F, M.r)} The money is for a bike that costs $\\$${goalAt}$. After how many weeks is there enough, and how much is left once the bike is paid for?`, answer: `${n} weeks, $${over}`, answerDisplay: `$${n}$ weeks, with $\\$${over}$ left`, worked: `$${goalAt} - ${M.F} = ${goalAt - M.F}$, and $${goalAt - M.F} \\div ${M.r}$ is more than $${n - 1}$, so it takes $${n}$ weeks. By then there is $${M.F} + ${M.r} \\times ${n} = ${M.at(n)}$ dollars, which is $${over}$ over` } : null;
        },
    ],
    Hard5: [
        function samePrice(rng) {
            const M = modelOf(rng, COSTS, 'cost'), t = M.n, { r } = M.another(), F = M.F + (M.r - r) * t;
            if (r === M.r || !M.fits(F)) return null;
            const [hi, lo] = M.F > F ? [M, { F, r }] : [{ F, r }, M];
            return {
                clue: `Company A charges a ${M.fee} of $\\$${M.F}$ plus $\\$${M.r}$ per ${M.unit}. Company B charges a ${M.fee} of $\\$${F}$ plus $\\$${r}$ per ${M.unit}. For what ${M.unit === 'km' ? 'distance' : `number of ${M.unit}s`} do they cost the same?`,
                ...number(t, ` ${M.unit === 'km' ? 'km' : `${M.unit}s`}`), worked: `$${M.r}${M.v} + ${M.F} = ${r}${M.v} + ${F}$. The fees differ by $\\$${hi.F - lo.F}$ and the rates by $\\$${lo.r - hi.r}$, so $${M.v} = ${hi.F - lo.F} \\div ${lo.r - hi.r} = ${t}$`,
            };
        },
    ],
};
const equation = (M) => { const { answer, answerDisplay } = equationOf(M); return { answer, answerDisplay }; };

const from = (table) => (rng, diff, stage) => { const kind = rc(rng, forStage(table, diff, stage)); const q = attempt(() => kind(rng)); return q && { ...q, exact: true }; };
/** Linear Relationships: intercepts. */
export const lineIntercept = from(INTERCEPTS);
/** Linear Relationships: linear-models. */
export const linearModel = from(MODELS);
