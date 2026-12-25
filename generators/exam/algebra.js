// generators/exam/algebra.js — exam-style variants (see ./index.js for the contract).
import { ri, rc, pickName, gcd, lcm, fracStr, money, mcq, _P, SOLVE_VERBS } from '../genUtils.js';
import { randomSign as sgn } from '../shared/number.js';
import { polyTex, numTex, EXAM_EXPAND_VERBS as EXPAND_VERBS, timesBr } from '../shared/algebra.js';

const VARS = ['a', 'b', 'm', 'n', 'p', 'r', 's', 't', 'x', 'y'];
const BOX = '\\square';

function pickDistinct(rng, k) {
    const out = [];
    while (out.length < k) { const v = rc(rng, VARS); if (!out.includes(v)) out.push(v); }
    return out;
}

// Monomial text: mono(-12, [['b', 1], ['a', 2]]) → "-12a^2b". Variables sorted, exponent 1 hidden.
function mono(c, ve) {
    const vars = ve.filter(([, e]) => e > 0).sort((p, q) => (p[0] < q[0] ? -1 : 1));
    if (vars.length === 0) return String(c);
    const body = vars.map(([v, e]) => (e > 1 ? `${v}^${e}` : v)).join('');
    const coef = c === 1 ? '' : c === -1 ? '-' : String(c);
    return coef + body;
}
// Merge [[v, e], ...] lists, adding exponents of the same variable.
function addExps(...lists) {
    const m = new Map();
    for (const list of lists) for (const [v, e] of list) m.set(v, (m.get(v) || 0) + e);
    return [...m.entries()];
}
// Join a positive leading piece with signed pieces [{ c, body }] (body is unsigned text).
function signedJoin(first, rest) {
    let out = first;
    for (const { c, body } of rest) out += c < 0 ? ` - ${body}` : ` + ${body}`;
    return out;
}

// ---- Algebra / terminology ----------------------------------------
function _genTerminology(rng, diff) {
    const asks = (expr, which) => {
        if (which.kind === 'coef') return `In the expression $${expr}$, what is the coefficient of $${which.v}$?`;
        if (which.kind === 'const') return `In the expression $${expr}$, what is the constant term?`;
        return `How many terms are in the expression $${expr}$?`;
    };
    if (diff === 'Easy') {
        const [v1, v2] = pickDistinct(rng, 2);
        const c1 = ri(rng, 2, 9), c2 = ri(rng, 2, 9), k = ri(rng, 2, 12);
        const expr = `${c1}${v1} + ${c2}${v2} + ${k}`;
        const q = ri(rng, 0, 3);
        const which = [{ kind: 'coef', v: v1 }, { kind: 'coef', v: v2 }, { kind: 'const' }, { kind: 'count' }][q];
        const ans = [c1, c2, k, 3][q];
        const worked = which.kind === 'coef' ? `The number in front of $${which.v}$ is $${ans}$`
            : which.kind === 'const' ? `The term with no pronumeral is $${ans}$`
            : `The terms are $${c1}${v1}$, $${c2}${v2}$ and $${k}$, so there are $3$ terms`;
        return { clue: asks(expr, which), answer: String(ans), answerDisplay: `$${ans}$`, worked };
    }
    if (diff === 'Medium') {
        const [v1, v2] = pickDistinct(rng, 2);
        let c1 = sgn(rng) * ri(rng, 2, 9);
        if (rng() < 0.4) c1 = sgn(rng);                  // bare variable: x or -x
        const c2 = sgn(rng) * ri(rng, 2, 9), k = sgn(rng) * ri(rng, 1, 12);
        const expr = polyTex([{ c: c1, v: v1 }, { c: c2, v: v2 }, { c: k, v: '' }]);
        const q = ri(rng, 0, 2);
        const which = [{ kind: 'coef', v: v1 }, { kind: 'coef', v: v2 }, { kind: 'const' }][q];
        const ans = [c1, c2, k][q];
        const worked = which.kind === 'coef' ? `The number in front of $${which.v}$ is $${ans}$`
            : `The term with no pronumeral is $${ans}$`;
        return { clue: asks(expr, which), answer: String(ans), answerDisplay: `$${ans}$`, worked };
    }
    // Hard: like-terms multiple choice, or a fractional coefficient
    if (rng() < 0.5) {
        const [v, w] = pickDistinct(rng, 2);
        const a = ri(rng, 2, 9);
        let b = ri(rng, 2, 9); while (b === a) b = ri(rng, 2, 9);
        const k = ri(rng, 2, 9), m = ri(rng, 2, 9);
        return { ...mcq(rng, 'Which pair are like terms?', [
            `$${a}${v}$ and $${b}${v}$`,
            `$${v}$ and $${w}$`,
            `$${v}^2$ and $${v}$`,
            `$${k}$ and $${m}${w}$`,
        ]), worked: `Like terms have the same pronumeral to the same power: $${a}${v}$ and $${b}${v}$ both have $${v}$` };
    }
    const [v, w] = pickDistinct(rng, 2);
    let n = ri(rng, 1, 5), d = ri(rng, 2, 9);
    while (gcd(n, d) !== 1) { n = ri(rng, 1, 5); d = ri(rng, 2, 9); }
    const c2 = sgn(rng) * ri(rng, 2, 9), k = sgn(rng) * ri(rng, 1, 9);
    const frac = `\\frac{${mono(n, [[v, 1]])}}{${d}}`;
    const expr = signedJoin(frac, [{ c: c2, body: `${Math.abs(c2)}${w}` }, { c: k, body: `${Math.abs(k)}` }]);
    const useFrac = rng() < 0.6;
    if (useFrac) {
        return { clue: asks(expr, { kind: 'coef', v }), answer: fracStr(n, d), answerDisplay: fracStr(n, d),
            worked: `$${frac} = \\frac{${n}}{${d}}${v}$, so the coefficient of $${v}$ is $\\frac{${n}}{${d}}$` };
    }
    return { clue: asks(expr, { kind: 'coef', v: w }), answer: String(c2), answerDisplay: `$${c2}$`,
        worked: `The number in front of $${w}$ is $${c2}$` };
}

// ---- Algebra / multiply-terms --------------------------------------
function _genMultiplyTerms(rng, diff) {
    const done = (clue, ans, worked) => ({ clue, answer: ans, answerDisplay: `$${ans}$`, worked });
    if (diff === 'Easy') {
        const [v, w] = pickDistinct(rng, 2).sort();
        const a = ri(rng, 2, 9), b = ri(rng, 2, 9);
        const ans = mono(a * b, [[v, 1], [w, 1]]);
        return done(`Simplify $${a}${v} \\times ${b}${w}$.`, ans, `$${a} \\times ${b} \\times ${v} \\times ${w} = ${ans}$`);
    }
    if (diff === 'Medium') {
        const type = ri(rng, 0, 2);
        if (type === 0) {
            const v = rc(rng, VARS);
            const a = ri(rng, 2, 6), b = ri(rng, 2, 6);
            const ans = mono(a * b, [[v, 2]]);
            return done(`Simplify $${a}${v} \\times ${b}${v}$.`, ans, `$${a} \\times ${b} \\times ${v} \\times ${v} = ${ans}$`);
        }
        if (type === 1) {
            const [v, w, u] = pickDistinct(rng, 3).sort();
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9);
            const f1 = mono(a, [[v, 1]]), f3 = mono(c, [[w, 1], [u, 1]]);
            const ans = mono(a * b * c, [[v, 1], [w, 1], [u, 1]]);
            return done(`Simplify $${f1} \\times ${b} \\times ${f3}$.`, ans, `Multiply the numbers and collect the pronumerals: $${a} \\times ${b} \\times ${c} = ${a * b * c}$, so $${ans}$`);
        }
        const [v, w] = pickDistinct(rng, 2);
        const d = ri(rng, 2, 6), k = ri(rng, 2, 6);
        const num = mono(d * k, [[v, 1], [w, 1]]), den = mono(d, [[v, 1]]);
        const ans = mono(k, [[w, 1]]);
        return done(`Simplify $\\frac{${num}}{${den}}$.`, ans, `Cancel the common factors $${d}$ and $${v}$, leaving $${ans}$`);
    }
    // Hard: products and quotients with negative coefficients and powers
    const [v, w] = pickDistinct(rng, 2);
    if (rng() < 0.5) {
        const c1 = sgn(rng) * ri(rng, 2, 12), c2 = sgn(rng) * ri(rng, 2, 9);
        const ve1 = [[v, ri(rng, 1, 2)], [w, ri(rng, 0, 2)]];
        const ve2 = [[v, ri(rng, 0, 2)], [w, ri(rng, 1, 2)]];
        const m1 = mono(c1, ve1), m2 = mono(c2, ve2);
        const m2s = c2 < 0 ? `(${m2})` : m2;
        const ans = mono(c1 * c2, addExps(ve1, ve2));
        return done(`Simplify $${m1} \\times ${m2s}$.`, ans, `Multiply the coefficients and add the powers of each pronumeral: $${ans}$`);
    }
    const k = ri(rng, 2, 6), d = ri(rng, 2, 6), s = sgn(rng);
    for (let tries = 0; tries < 50; tries++) {
        const e1 = ri(rng, 2, 3), f1 = ri(rng, 1, e1), e2 = ri(rng, 1, 2), f2 = ri(rng, 0, e2);
        if ((e1 - f1) + (e2 - f2) === 0) continue;
        const A = mono(s * d * k, [[v, e1], [w, e2]]), B = mono(d, [[v, f1], [w, f2]]);
        const ans = mono(s * k, [[v, e1 - f1], [w, e2 - f2]]);
        return done(`Simplify $${A} \\div ${B}$.`, ans, `Divide the coefficients and subtract the powers: $${ans}$`);
    }
    return null;
}

// ---- Equations / word-problems --------------------------------------
// Hard break-even: two firms, each a fee plus a rate per unit (the fee may be 0). The firm with the
// larger fee has the lower rate, so the two totals meet at a whole number h of units with h >= 2.
const BREAK_CONTEXTS = [
    { unit: 'hour', plural: 'hours', feeWord: 'call-out fee', per: 'per hour', labels: ['Plumber A', 'Plumber B'],
        ask: 'After how many hours do they charge the same amount?', rate: [30, 70], gap: [5, 15], fees: [0, 30, 50] },
    { unit: 'visit', plural: 'visits', feeWord: 'joining fee', per: 'per visit', labels: ['Gym A', 'Gym B'],
        ask: 'After how many visits do the two gyms cost the same?', rate: [8, 20], gap: [2, 6], fees: [0, 5, 10, 20] },
    { unit: 'GB', plural: 'GB', feeWord: 'monthly fee', per: 'per GB', labels: ['Plan A', 'Plan B'],
        ask: 'For how many GB of data do both plans cost the same?', rate: [2, 8], gap: [1, 3], fees: [0, 5, 10, 15] },
    { unit: 'day', plural: 'days', feeWord: 'booking fee', per: 'per day', labels: ['Firm A', 'Firm B'],
        ask: 'After how many days do the two firms charge the same?', rate: [25, 80], gap: [8, 20], fees: [0, 40, 60] },
];

function _breakEvenHard(rng) {
    const c = rc(rng, BREAK_CONTEXTS);
    const h = ri(rng, 2, 10);
    const gap = ri(rng, c.gap[0], c.gap[1]);
    const rLow = ri(rng, c.rate[0], c.rate[1]), rHigh = rLow + gap;
    const feeHigh = rc(rng, c.fees), feeLow = feeHigh + gap * h;
    const low = { f: feeLow, r: rLow }, high = { f: feeHigh, r: rHigh };
    const [p, q] = rng() < 0.5 ? [low, high] : [high, low];
    const desc = (x, label) => (x.f > 0
        ? `${label} charges a ${c.feeWord} of $\\$${x.f}$ plus $\\$${x.r}$ ${c.per}`
        : `${label} charges $\\$${x.r}$ ${c.per}`);
    const P = desc(p, c.labels[0]), Q = desc(q, c.labels[1]);
    return {
        clue: rc(rng, [`${P}. ${Q}. ${c.ask}`, `${P}, whereas ${Q}. ${c.ask}`]),
        answer: String(h), answerDisplay: _P(h, c.unit, c.plural),
        worked: `$${feeLow} + ${rLow}h = ${feeHigh ? `${feeHigh} + ` : ''}${rHigh}h$, so $${gap}h = ${feeLow - feeHigh}$ and $h = ${h}$`,
    };
}

function _genWordProblem(rng, diff, ctx) {
    if (diff === 'Easy') {
        if (rng() < 0.4) return _wpEasyExtra(rng);
        if (rng() < 0.5) {
            const n = ri(rng, 2, 15), m = ri(rng, 2, 6), a = ri(rng, 1, 10);
            return { clue: rc(rng, [`I think of a number, multiply it by $${m}$ and add $${a}$. The result is $${m * n + a}$. What is the number?`,
                    `Multiply an unknown number by $${m}$ and then add $${a}$. The answer is $${m * n + a}$. Find the number.`,
                    `Take a number, multiply it by $${m}$ and add $${a}$. The result is $${m * n + a}$. What is the number?`]),
                answer: String(n), answerDisplay: `$${n}$`, worked: `$(${m * n + a} - ${a}) \\div ${m} = ${n}$` };
        }
        const x = ri(rng, 2, 12), d = ri(rng, 1, 6), P = 4 * x + 2 * d;
        return { clue: rc(rng, [`A rectangle has width $x$ cm and length $(x + ${d})$ cm. Its perimeter is $${P}$ cm. Find $x$.`,
                `The length of a rectangle is $(x + ${d})$ cm and its width is $x$ cm. The perimeter is $${P}$ cm. Find $x$.`,
                `A rectangle is shaped with width $x$ cm and length $(x + ${d})$ cm. Its perimeter is $${P}$ cm. Find $x$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$4x = ${P} - ${2 * d}$, so $x = ${x}$` };
    }
    if (diff === 'Medium') {
        if (rng() < 0.5) {
            const older = pickName(rng);
            let younger = pickName(rng);
            while (younger === older) younger = pickName(rng);
            const a = ri(rng, 2, 20), d = ri(rng, 2, 9), k = ri(rng, 2, 12), S = 2 * a + d + 2 * k;
            return { clue: `${older} is ${_P(d, 'year')} older than ${younger}. In ${_P(k, 'year')}, the sum of their ages will be $${S}$. How old is ${younger} now?`,
                answer: String(a), answerDisplay: _P(a, 'year'), worked: `$2a = ${S} - ${d} - ${2 * k}$, so $a = ${a}$` };
        }
        const n = ri(rng, 1, 40), S = 3 * n + 3;
        return { clue: `The sum of three consecutive whole numbers is $${S}$. Find the smallest of the three numbers.`,
            answer: String(n), answerDisplay: `$${n}$`, worked: `$3n = ${S} - 3$, so $n = ${n}$` };
    }
    // Hard
    if (rng() < 0.4) return _wpHardExtra(rng);
    let pick = ri(rng, 0, 2);
    // Stage 4: the break-even form is a both-sides equation, so it is not used there
    if (pick === 1 && ctx?.stage === 'Stage 4') pick = 2;
    if (pick === 0) {
        const w = ri(rng, 2, 9), x = ri(rng, 1, 12), a0 = ri(rng, 2, 5), b = ri(rng, 1, 9);
        // Stage 4: the length is (x + b), so the answer takes one division and one subtraction
        const a = ctx?.stage === 'Stage 4' ? 1 : a0;
        const ax = a === 1 ? 'x' : `${a}x`;
        const area = w * (a * x + b);
        return { clue: rc(rng, [`A rectangle has width $${w}$ cm and length $(${ax} + ${b})$ cm. Its area is $${area}$ cm². Find $x$.`,
                `A rectangle is $${w}$ cm wide and $(${ax} + ${b})$ cm long. Its area is $${area}$ cm². Find $x$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$${w}(${ax} + ${b}) = ${area}$, so ${a === 1 ? '' : `$${a}x = ${area / w - b}$, so `}$x = ${x}$` };
    }
    if (pick === 1) return _breakEvenHard(rng);
    const x = ri(rng, 2, 10), d1 = ri(rng, 1, 9), d2 = ri(rng, 1, 9), d3 = ri(rng, 1, 9);
    const P = 5 * x + d1 + d2 + d3;
    return { clue: rc(rng, [`A quadrilateral has sides $x$ cm, $(x + ${d1})$ cm, $(x + ${d2})$ cm and $(2x + ${d3})$ cm. Its perimeter is $${P}$ cm. Find $x$.`,
            `The perimeter of a quadrilateral is $${P}$ cm. Its sides are $x$ cm, $(x + ${d1})$ cm, $(x + ${d2})$ cm and $(2x + ${d3})$ cm. Find $x$.`]),
        answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$5x = ${P} - ${d1 + d2 + d3}$, so $x = ${x}$` };
}

// ---- Equations / word-problems: extra Easy and Hard stories --------
// Easy: one-step stories (equilateral perimeter, pencils, think-of-a-number).
function _wpEasyExtra(rng) {
    const k = rng();
    if (k < 0.34) {
        const x = ri(rng, 2, 15), P = 3 * x;
        return { clue: rc(rng, [`An equilateral triangle has sides of $x$ cm. Its perimeter is $${P}$ cm. Find $x$.`,
                `Each side of an equilateral triangle is $x$ cm. The perimeter is $${P}$ cm. Find $x$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$3x = ${P}$, so $x = ${x}$` };
    }
    if (k < 0.67) {
        const p = ri(rng, 2, 9), n = ri(rng, 2, 12), T = p * n;
        return { clue: rc(rng, [`Pencils cost $\\$${p}$ each. I spend $\\$${T}$ on pencils. How many pencils do I buy?`,
                `Each pencil costs $\\$${p}$. I spend $\\$${T}$ on pencils. How many pencils can I buy?`]),
            answer: String(n), answerDisplay: _P(n, 'pencil'), worked: `$${T} \\div ${p} = ${n}$` };
    }
    const a = ri(rng, 1, 9), n = ri(rng, a + 1, 20), T = 2 * (n - a);
    return { clue: rc(rng, [`I think of a number and subtract $${a}$. I then double the result, which gives $${T}$. What is my number?`,
            `I subtract $${a}$ from a number and then double the result. The answer is $${T}$. What was the original number?`]),
        answer: String(n), answerDisplay: `$${n}$`, worked: `$${T} \\div 2 = ${n - a}$, so the number is $${n - a} + ${a} = ${n}$` };
}
// Hard: a triangle with algebraic angles, and three consecutive even numbers.
function _wpHardExtra(rng) {
    if (rng() < 0.5) {
        const x = ri(rng, 30, 40), a = ri(rng, 1, 20), b = 6 * x + a - 180;
        return { clue: rc(rng, [`The angles of a triangle are $x$°, $(2x + ${a})$° and $(3x - ${b})$°. Find $x$.`,
                `In a triangle, the three angles are $x$°, $(2x + ${a})$° and $(3x - ${b})$°. Find the value of $x$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`, worked: `$x + (2x + ${a}) + (3x - ${b}) = 180$, so $6x = ${180 - a + b}$ and $x = ${x}$` };
    }
    const k = ri(rng, 1, 40), S = 6 * k + 6;
    return { clue: rc(rng, [`The sum of three consecutive even numbers is $${S}$. Find the largest of the three numbers.`,
            `Three consecutive even numbers add to $${S}$. What is the largest of the three numbers?`]),
        answer: String(2 * k + 4), answerDisplay: `$${2 * k + 4}$`, worked: `$${S} + 6 = ${S + 6}$, so $${S + 6} \\div 3 = ${2 * k + 4}$` };
}

// ---- Linear Relationships / linear-models --------------------------
// Each context is worded in its own sentence frame, so each one is its own clue shape.
function _genLinearModels(rng, diff) {
    const name = pickName(rng);
    if (diff === 'Easy') {
        const F = ri(rng, 5, 30), r = ri(rng, 2, 15);
        const k = rng();
        // Fixed fee plus rate × units: C = (rate)(units) + (fee).
        const eqWorked = (u) => `Fixed fee $${F}$ plus $${r}$ for each unit, so $C = ${r}${u} + ${F}$`;
        if (k < 0.2) return { clue: `${name} hires a bike. There is a flat fee of $\\$${F}$ plus $\\$${r}$ per hour. Write an equation for the cost $C$ in terms of the number of hours $t$.`,
            answer: `C=${r}t+${F}`, answerDisplay: `$C = ${r}t + ${F}$`, worked: eqWorked('t') };
        if (k < 0.4) return { clue: `A taxi charges a flagfall of $\\$${F}$ plus $\\$${r}$ per km. Write an equation for the fare $C$ in terms of the distance $d$ km.`,
            answer: `C=${r}d+${F}`, answerDisplay: `$C = ${r}d + ${F}$`, worked: eqWorked('d') };
        if (k < 0.6) return { clue: `A plumber charges a call-out fee of $\\$${F}$ plus $\\$${r}$ per hour. Write an equation for the total cost $C$ in terms of the number of hours $t$.`,
            answer: `C=${r}t+${F}`, answerDisplay: `$C = ${r}t + ${F}$`, worked: eqWorked('t') };
        if (k < 0.8) return { clue: `A gym membership has a joining fee of $\\$${F}$ plus $\\$${r}$ per month. Write an equation for the total cost $C$ in terms of the number of months $m$.`,
            answer: `C=${r}m+${F}`, answerDisplay: `$C = ${r}m + ${F}$`, worked: eqWorked('m') };
        return { clue: `A phone plan costs $\\$${F}$ per month plus $\\$${r}$ per GB of data. Write an equation for the monthly cost $C$ in terms of the data used $g$ GB.`,
            answer: `C=${r}g+${F}`, answerDisplay: `$C = ${r}g + ${F}$`, worked: eqWorked('g') };
    }
    if (diff === 'Medium') {
        const k = rng();
        if (k < 0.2) {
            const F = ri(rng, 5, 30), r = ri(rng, 2, 15), t = ri(rng, 2, 12);
            return { clue: rc(rng, [`The cost, in dollars, of hiring a bike for $t$ hours is $C = ${F} + ${r}t$. Find the cost of hiring the bike for $${t}$ hours.`,
                    `A bike hire company charges $C = ${F} + ${r}t$ dollars for $t$ hours. Calculate $C$ when $t = ${t}$.`]),
                answer: String(F + r * t), answerDisplay: `$\\$${F + r * t}$`, worked: `$C = ${F} + ${r} \\times ${t} = ${F + r * t}$` };
        }
        if (k < 0.4) {
            const F10 = rc(rng, [5, 10, 15, 20, 25]), R10 = ri(rng, 1, 9), t = ri(rng, 2, 20);
            const C = (F10 + R10 * t) / 10;
            return { clue: rc(rng, [`A phone call costs $C = ${F10 / 10} + ${R10 / 10}t$ dollars for a $t$-minute call. How long is a call that costs $\\$${money(C)}$?`,
                    `A phone call is charged $C = ${F10 / 10} + ${R10 / 10}t$ dollars for a $t$-minute call. Find the length of a call that costs $\\$${money(C)}$.`]),
                answer: String(t), answerDisplay: _P(t, 'minute'),
                worked: `$${money(C)} - ${F10 / 10} = ${money((R10 * t) / 10)}$, so $t = ${money((R10 * t) / 10)} \\div ${R10 / 10} = ${t}$` };
        }
        if (k < 0.6) {
            const F = ri(rng, 3, 20), r = ri(rng, 2, 9), d = ri(rng, 3, 30);
            return { clue: rc(rng, [`A taxi fare is $C = ${F} + ${r}d$ dollars, where $d$ is the distance in km. A fare costs $\\$${F + r * d}$. How far did the trip go, in km?`,
                    `A taxi fare is $C = ${F} + ${r}d$ dollars, where $d$ is the distance in km. Find $d$ when the fare is $\\$${F + r * d}$.`]),
                answer: String(d), answerDisplay: `$${d}$ km`,
                worked: `$${F + r * d} - ${F} = ${r * d}$, so $d = ${r * d} \\div ${r} = ${d}$` };
        }
        if (k < 0.8) {
            const F = ri(rng, 20, 80), r = ri(rng, 3, 15) * 5, h = ri(rng, 2, 8);
            return { clue: rc(rng, [`A plumber charges a call-out fee of $\\$${F}$ plus an hourly rate. A job lasting $${h}$ hours costs $\\$${F + r * h}$ in total. Find the hourly rate.`,
                    `The total cost of a plumber's job lasting $${h}$ hours is $\\$${F + r * h}$. The call-out fee is $\\$${F}$ and the rest is charged hourly. Find the hourly rate.`]),
                answer: String(r), answerDisplay: `$\\$${r}$ per hour`,
                worked: `$${F + r * h} - ${F} = ${r * h}$, so the rate is $${r * h} \\div ${h} = ${r}$ per hour` };
        }
        const F = ri(rng, 10, 40), r = ri(rng, 3, 12), n = ri(rng, 6, 18);
        return { clue: rc(rng, [`A gym membership costs a joining fee of $\\$${F}$ plus $\\$${r}$ per month. What is the total cost after $${n}$ months?`,
                `A gym charges a joining fee of $\\$${F}$ and then $\\$${r}$ for each month. Find the total cost after $${n}$ months.`]),
            answer: String(F + r * n), answerDisplay: `$\\$${F + r * n}$`,
            worked: `$${F} + ${r} \\times ${n} = ${F + r * n}$` };
    }
    const F = ri(rng, 5, 40), r = ri(rng, 3, 20), t1 = ri(rng, 2, 4), t2 = t1 + ri(rng, 1, 5);
    const C1 = F + r * t1, C2 = F + r * t2;
    const k = rng();
    // Two readings of the same pair of charges: the gap gives the rate, then back-substitute for the fixed part.
    const rateWork = `$${C2} - ${C1} = ${C2 - C1}$, so the rate is $${C2 - C1} \\div ${t2 - t1} = ${r}$`;
    const feeWork = `$${C1} - ${r} \\times ${t1} = ${F}$`;
    if (k < 0.25) return { clue: rc(rng, [`A bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. What is the flat fee?`,
            `A bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Find the flat fee charged by the bike hire.`,
            `Bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. What is the flat fee, the amount charged regardless of the number of hours?`,
            `A bike can be hired for $\\$${C1}$ over $${t1}$ hours or $\\$${C2}$ over $${t2}$ hours. Find the flat fee that is always charged.`,
            `A hire company charges $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. What flat fee does it add to every hire?`,
            `Bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Work out the flat fee part of the charge.`]),
        answer: String(F), answerDisplay: `$\\$${F}$`, worked: `${rateWork}. Then ${feeWork}` };
    if (k < 0.5) return { clue: rc(rng, [`A bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. What is the hourly rate?`,
            `A bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Find the hourly rate charged.`,
            `A bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. What is the hourly rate, the cost of one extra hour?`,
            `Bike hire costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Work out the hourly rate: how much does each additional hour add?`,
            `A bike hire firm charges $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Calculate the hourly rate.`,
            `Hiring a bike costs $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Find the hourly rate charged for each hour.`]),
        answer: String(r), answerDisplay: `$\\$${r}$ per hour`, worked: rateWork };
    if (k < 0.65) return { clue: rc(rng, [`A plumber charges $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Find the call-out fee.`,
            `A plumber charges $\\$${C1}$ for a $${t1}$-hour job and $\\$${C2}$ for a $${t2}$-hour job. Find the call-out fee.`,
            `A plumber's call costs $\\$${C1}$ for a $${t1}$-hour job and $\\$${C2}$ for a $${t2}$-hour job. What is the call-out fee, the charge before any hourly work?`,
            `A plumber charges $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. Find the call-out fee that does not depend on the hours worked.`,
            `A plumber charges $\\$${C1}$ for $${t1}$ hours and $\\$${C2}$ for $${t2}$ hours. What is the call-out charge?`,
            `A plumber's bill is $\\$${C1}$ for $${t1}$ hours of work and $\\$${C2}$ for $${t2}$ hours of work. Find the call-out fee.`]),
        answer: String(F), answerDisplay: `$\\$${F}$`, worked: `${rateWork}. Then ${feeWork}` };
    if (k < 0.8) {
        // Realistic fares: flagfall $3–$9, $2–$4 per km.
        const Ft = ri(rng, 3, 9), rt = ri(rng, 2, 4);
        const d1 = t1 * 5, d2 = t2 * 5, d3 = ri(rng, 6, 30);
        return { clue: rc(rng, [`A taxi fare is $\\$${Ft + rt * d1}$ for a $${d1}$ km trip and $\\$${Ft + rt * d2}$ for a $${d2}$ km trip. Find the fare for a $${d3}$ km trip.`,
                `A taxi charges $\\$${Ft + rt * d1}$ for a $${d1}$ km trip and $\\$${Ft + rt * d2}$ for a $${d2}$ km trip. What would a $${d3}$ km trip cost?`,
                `A taxi costs $\\$${Ft + rt * d1}$ for a $${d1}$ km trip and $\\$${Ft + rt * d2}$ for a $${d2}$ km trip. Find the cost of a $${d3}$ km trip.`,
                `For taxi trips, a $${d1}$ km trip costs $\\$${Ft + rt * d1}$ and a $${d2}$ km trip costs $\\$${Ft + rt * d2}$. How much would a $${d3}$ km trip cost?`,
                `Taxi fares are $\\$${Ft + rt * d1}$ for $${d1}$ km and $\\$${Ft + rt * d2}$ for $${d2}$ km. Find the fare for a $${d3}$ km journey.`,
                `A taxi company quotes $\\$${Ft + rt * d1}$ for a $${d1}$ km trip and $\\$${Ft + rt * d2}$ for a $${d2}$ km trip. What should a $${d3}$ km trip cost?`]),
            answer: String(Ft + rt * d3), answerDisplay: `$\\$${Ft + rt * d3}$`,
            worked: `$${Ft + rt * d2} - ${Ft + rt * d1} = ${rt * (d2 - d1)}$, so the rate is $${rt * (d2 - d1)} \\div ${d2 - d1} = ${rt}$ per km. Then $${Ft} + ${rt} \\times ${d3} = ${Ft + rt * d3}$` };
    }
    return { clue: rc(rng, [`A gym charges $\\$${C1}$ for $${t1}$ months and $\\$${C2}$ for $${t2}$ months. What is the monthly fee?`,
        `A gym charges $\\$${C1}$ for $${t1}$ months and $\\$${C2}$ for $${t2}$ months. Find the monthly fee.`,
        `A gym charges $\\$${C1}$ for $${t1}$ months and $\\$${C2}$ for $${t2}$ months. What is the cost of one month?`,
        `Gym membership costs $\\$${C1}$ for $${t1}$ months and $\\$${C2}$ for $${t2}$ months. Calculate the monthly fee.`,
        `A gym's total charge is $\\$${C1}$ after $${t1}$ months and $\\$${C2}$ after $${t2}$ months. How much does each month cost?`,
        `Over $${t1}$ months a gym membership costs $\\$${C1}$, and over $${t2}$ months it costs $\\$${C2}$. Find the monthly fee.`]),
        answer: String(r), answerDisplay: `$\\$${r}$ per month`, worked: rateWork };
}

// ---- Algebra / substitution (extra) --------------------------------
function _genSubstitution(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            const v = rc(rng, ['x', 'y', 'm', 'n']);
            const X = ri(rng, 2, 9), k = ri(rng, 2, 5), c = ri(rng, 1, 9), s = sgn(rng);
            const op = s < 0 ? '-' : '+';
            const frame = rc(rng, [`If $${v} = ${X}$, find $${k}${v} ${op} ${c}$.`, `Find $${k}${v} ${op} ${c}$ when $${v} = ${X}$.`]);
            return { clue: frame,
                answer: String(k * X + s * c), answerDisplay: `$${k * X + s * c}$`,
                worked: `$${k} \\times ${X} ${op} ${c} = ${k * X} ${op} ${c} = ${k * X + s * c}$` };
        }
        const A = ri(rng, 2, 6), B = ri(rng, 2, 6), c = ri(rng, 1, 9), s = sgn(rng);
        const op = s < 0 ? '-' : '+';
        return { clue: `If $a = ${A}$ and $b = ${B}$, find $3ab ${op} ${c}$.`,
            answer: String(3 * A * B + s * c), answerDisplay: `$${3 * A * B + s * c}$`,
            worked: `$3 \\times ${A} \\times ${B} ${op} ${c} = ${3 * A * B} ${op} ${c} = ${3 * A * B + s * c}$` };
    }
    if (diff === 'Medium') {
        if (rng() < 0.5) {
            const X = ri(rng, 2, 9), Y = -ri(rng, 1, 9);
            return { clue: `Find $2x + y$ when $x = ${X}$ and $y = ${Y}$.`,
                answer: String(2 * X + Y), answerDisplay: `$${2 * X + Y}$`,
                worked: `$2(${X}) + (${Y}) = ${2 * X} + (${Y}) = ${2 * X + Y}$` };
        }
        const m = 2 * ri(rng, 5, 100), B = ri(rng, 5, 50);
        return { clue: `I get $m$ dollars, spend half on a hat, then receive $\\$${B}$. How much do I have if $m = ${m}$?`,
            answer: String(m / 2 + B), answerDisplay: `$\\$${m / 2 + B}$`,
            worked: `Half of $${m}$ is $${m / 2}$, then add $\\$${B}$: $${m / 2} + ${B} = ${m / 2 + B}$` };
    }
    // Hard: two companies, single numeric answer
    for (let tries = 0; tries < 50; tries++) {
        const F = 5 * ri(rng, 4, 16), r1 = ri(rng, 20, 60), r2 = r1 + ri(rng, 5, 40), t = ri(rng, 2, 8);
        const cost1 = F + r1 * t, cost2 = r2 * t;
        if (cost1 === cost2) continue;
        return { clue: `Company 1 charges $\\$${F}$ plus $\\$${r1}$ per hour. Company 2 charges $\\$${r2}$ per hour. For ${t === 8 ? 'an' : 'a'} $${t}$-hour job, how much cheaper is the cheaper company?`,
            answer: String(Math.abs(cost1 - cost2)), answerDisplay: `$\\$${Math.abs(cost1 - cost2)}$`,
            worked: `Company 1: $${F} + ${r1} \\times ${t} = ${cost1}$; Company 2: $${r2} \\times ${t} = ${cost2}$; difference $${Math.abs(cost1 - cost2)}$` };
    }
    return null;
}

// ---- Algebra / word-expression (extra) -----------------------------
function _genWordExprExtra(rng, diff) {
    if (diff === 'Easy') {
        const v = rc(rng, VARS), n = ri(rng, 2, 12);
        const forms = [
            { c: `$${n}$ is subtracted from $${v}$`, a: `${v}-${n}`, d: `$${v} - ${n}$`, w: `Subtract $${n}$ from $${v}$: $${v} - ${n}$` },
            { c: `$${n}$ is added to $${v}$`, a: `${v}+${n}`, d: `$${v} + ${n}$`, w: `Add $${n}$ to $${v}$: $${v} + ${n}$` },
            { c: `$${n}$ is multiplied by $${v}$`, a: `${n}${v}`, d: `$${n}${v}$`, w: `Multiply $${v}$ by $${n}$: $${n}${v}$` },
        ];
        const f = rc(rng, forms);
        return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: f.a, answerDisplay: f.d, worked: f.w };
    }
    if (diff === 'Hard') {
        const [v, w] = pickDistinct(rng, 2);
        return { clue: `Write an algebraic expression for:\n$${v}$ is tripled and added to half of $${w}$.`,
            answer: `3${v}+(${w})/2`, answerDisplay: `$3${v} + \\frac{${w}}{2}$`,
            worked: `Tripling $${v}$ gives $3${v}$, and half of $${w}$ is $\\frac{${w}}{2}$, so $3${v} + \\frac{${w}}{2}$` };
    }
    return null;
}

// ---- Equations / one-step, two-step (extra) ------------------------
function _genOneStepBox(rng, diff) {
    let out;
    if (diff === 'Easy') {
        const ans = ri(rng, 1, 20), a = ri(rng, 1, 15);
        const k = ri(rng, 0, 2);
        if (k === 0) out = { lhs: `${BOX} + ${a}`, rhs: ans + a, ans };
        else if (k === 1) out = { lhs: `${a} + ${BOX}`, rhs: ans + a, ans };
        else out = { lhs: `${BOX} - ${a}`, rhs: ans, ans: ans + a };
    } else if (diff === 'Medium') {
        const ans = ri(rng, 2, 12), m = ri(rng, 2, 9);
        out = rng() < 0.5 ? { lhs: `${BOX} \\times ${m}`, rhs: m * ans, ans }
            : { lhs: `${BOX} \\div ${m}`, rhs: ans, ans: m * ans };
    } else {
        const ans = ri(rng, 3, 15), m = ri(rng, 11, 19);
        out = rng() < 0.5 ? { lhs: `${BOX} \\times ${m}`, rhs: m * ans, ans }
            : { lhs: `${BOX} \\div ${m}`, rhs: ans, ans: m * ans };
    }
    const m = (out.lhs.match(/(\d+)$/) || [])[1];
    let worked;
    if (out.lhs.includes(' + ')) worked = `$\\square = ${out.rhs} - ${out.rhs - out.ans} = ${out.ans}$`;
    else if (out.lhs.includes(' - ')) worked = `$\\square = ${out.rhs} + ${out.ans - out.rhs} = ${out.ans}$`;
    else if (out.lhs.includes('\\times')) worked = `$\\square = ${out.rhs} \\div ${m} = ${out.ans}$`;
    else worked = `$\\square = ${out.rhs} \\times ${m} = ${out.ans}$`;
    return { clue: `Find the number in the box:\n$${out.lhs} = ${out.rhs}$`, answer: String(out.ans), answerDisplay: `$\\square = ${out.ans}$`, worked };
}

function _genTwoStepBox(rng, diff) {
    if (diff === 'Easy') {
        const m = ri(rng, 2, 5), b = ri(rng, 1, 9), a = ri(rng, 1, 9);
        return { clue: `Find the number in the box:\n$${m} \\times ${BOX} + ${a} = ${m * b + a}$`,
            answer: String(b), answerDisplay: `$\\square = ${b}$`,
            worked: `$\\square = (${m * b + a} - ${a}) \\div ${m} = ${b}$` };
    }
    if (diff === 'Medium') {
        const m = ri(rng, 2, 10), b = ri(rng, 2, 12), c = ri(rng, 1, m * b - 1);
        return { clue: `Find the number in the box:\n$${m * b - c} = ${m} \\times ${BOX} - ${c}$`,
            answer: String(b), answerDisplay: `$\\square = ${b}$`,
            worked: `$\\square = (${m * b - c} + ${c}) \\div ${m} = ${b}$` };
    }
    // Hard (solve to 1 decimal place) is not offered: the existing equations
    // tests require integer solutions for two-step equations.
    return null;
}

// ---- Equations / substitution (extra: temperature formula) ---------
function _genFormulaSubst(rng, diff, ctx) {
    const F = (k) => 9 * k + 32;     // F = 9C/5 + 32 with C = 5k
    if (diff === 'Hard') {
        if (ctx?.stage === 'Stage 4') return null; // finding C takes three steps
        const k = ri(rng, 1, 12);
        return { clue: `Use $F = \\frac{9C}{5} + 32$ to find $C$ when $F = ${F(k)}$.`,
            answer: String(5 * k), answerDisplay: `$C = ${5 * k}$`,
            worked: `$C = 5 \\times (${F(k)} - 32) \\div 9 = ${5 * k}$` };
    }
    const k = ri(rng, 1, diff === 'Easy' ? 10 : 20), C = 5 * k;
    return { clue: `Use $F = \\frac{9C}{5} + 32$ to find $F$ when $C = ${C}$.`,
        answer: String(F(k)), answerDisplay: `$F = ${F(k)}$`,
        worked: `$F = 9 \\times ${C} \\div 5 + 32 = ${F(k)}$` };
}

// ---- Linear Relationships / pattern-rule (extra: table of values) --
function _ruleTex(m, c) {
    const mag = Math.abs(m), xs = mag === 1 ? 'x' : `${mag}x`;
    if (m > 0) return c === 0 ? xs : c > 0 ? `${xs} + ${c}` : `${xs} - ${-c}`;
    if (c === 0) return `-${xs}`;
    return c > 0 ? `${c} - ${xs}` : `-${xs} - ${-c}`;
}
function _genPatternTable(rng, diff) {
    let m, c, xs;
    if (diff === 'Easy') {
        m = ri(rng, 1, 3); c = 0; xs = [-2, -1, 0, 1, 2];
    } else if (diff === 'Medium') {
        m = sgn(rng) * ri(rng, 1, 3); c = ri(rng, -4, 4); xs = [0, 1, 2, 3, 4];
        if (rng() < 0.5) m = -Math.abs(m); // keep decreasing tables common
    } else {
        m = -ri(rng, 1, 4); c = ri(rng, 4, 12); xs = [1, 2, 3, 4, 5];
    }
    const ys = xs.map(x => m * x + c);
    const rule = _ruleTex(m, c);
    return {
        clue: `Write a rule for $y$ in terms of $x$ for the table of values:\n$x$: $${xs.join(', ')}$\n$y$: $${ys.join(', ')}$`,
        answer: `y=${rule.replace(/ /g, '')}`, answerDisplay: `$y = ${rule}$`,
        worked: `Each step of $1$ in $x$ changes $y$ by $${m}$, so $y = ${rule}$ (check: $x = ${xs[0]}$ gives $y = ${ys[0]}$)`,
    };
}

// ---- Linear Relationships / plot-line (extra: point on line, Easy/Medium)
function _genPointOnLine(rng, diff) {
    if (diff === 'Hard') return null;
    const m = diff === 'Easy' ? ri(rng, 1, 3) : sgn(rng) * ri(rng, 1, 4);
    const c = diff === 'Easy' ? ri(rng, 0, 4) : ri(rng, -6, 6);
    const mStr = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
    const full = `${mStr}${c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`}`;
    const px = ri(rng, -3, 5), onLine = rng() < 0.5;
    const py = m * px + c + (onLine ? 0 : ri(rng, 1, 3));
    return {
        clue: `Does the point $(${px}, ${py})$ lie on the line $y = ${full}$? Answer {{constraint:yes or no}}.`,
        answer: onLine ? 'Yes' : 'No', answerDisplay: onLine ? 'Yes' : 'No',
        worked: `Substitute $x = ${px}$: $y = ${m * px + c}$; ${onLine ? 'this matches' : 'this does not match'} $y = ${py}$, so the point ${onLine ? 'lies' : 'does not lie'} on the line`,
    };
}

// ---- Algebraic Indices / alg-multiply (extra) ----------------------
function _genAlgMultiplyExtra(rng, diff) {
    if (diff === 'Easy' && rng() < 0.5) {
        const v = rc(rng, VARS), n = ri(rng, 2, 4);
        return { clue: `Write $${v}^${n}$ in expanded form.`,
            answer: Array(n).fill(v).join('*'), answerDisplay: `$${Array(n).fill(v).join(' \\times ')}$`,
            worked: `$${v}^${n} = ${Array(n).fill(v).join(' \\times ')}$` };
    }
    if (diff === 'Hard' && rng() < 0.5) {
        // The index applies to the coefficient too: (3m)² = 9m², not 3m² or 6m² ("Which is the
        // same as m²?" was the meaning of an index, an Easy question).
        const v = rc(rng, VARS), n = ri(rng, 2, 3), k = ri(rng, 2, 3);
        const kn = Math.pow(k, n);
        const mq = mcq(rng, `Which is the same as $(${k}${v})^${n}$?`, [
            `$${kn}${v}^${n}$`,
            `$${k}${v}^${n}$`,
            k * n === kn ? `$${kn}${v}^{${n + 1}}$` : `$${k * n}${v}^${n}$`,   // (2m)² : 2 × 2 = 2²
            `$${kn}${v}$`,
        ]);
        return { ...mq, worked: `$(${k}${v})^${n} = ${Array(n).fill(`${k}${v}`).join(' \\times ')} = ${kn}${v}^${n}$` };
    }
    const [v, w] = pickDistinct(rng, 2).sort();
    const a = ri(rng, 2, 4), b = ri(rng, 1, 3);
    const factors = [...Array(a).fill(v), ...Array(b).fill(w)];
    if (diff !== 'Easy' && rng() < 0.5) factors.reverse();
    const ans = mono(1, [[v, a], [w, b]]);
    return { clue: `Write $${factors.join(' \\times ')}$ in index form.`,
        answer: ans, answerDisplay: `$${ans}$`,
        worked: `Group the repeated factors: $${v}$ appears ${a} times and $${w}$ appears ${b === 1 ? 'once' : `${b} times`}, giving $${ans}$` };
}

// ---- Fraction helpers (algebraic fractions, Equations fractions) ---
// reduce(n, d) → [n, d] in lowest terms with d > 0.
function reduce(n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(Math.abs(n), d) || 1;
    return [n / g, d / g];
}
// LaTeX (n·v)/d; a whole result is written without a fraction.
function fracTex(n, d, v) {
    if (d === 1) return numTex(n, v);
    return `${n < 0 ? '-' : ''}\\frac{${numTex(Math.abs(n), v)}}{${d}}`;
}
// Answer-key text: 7x/10, -3/4, 5x.
function fracPlain(n, d, v) {
    return d === 1 ? numTex(n, v) : `${numTex(n, v)}/${d}`;
}

// ---- Algebra / alg-fractions-core (exclusive; Stage 5 Core, MA5-ALG-C-01) ----
// Fractions with numerical denominators: add/subtract, fill the boxes over a
// common denominator, divide each term, add/multiply/divide fractions, and
// binomial numerators that are expanded and collected. Every given fraction is
// in lowest terms: each numerical coefficient is coprime with its denominator,
// and a divisor p/q has gcd(p, q) = 1 and q ≠ 1, so the question never shows
// 4/2 or 4s/6. (Divide-every-term numerators such as (6x + 4y)/2 are the skill
// itself and are the one deliberate exception.)
const FRAC_VERBS = ['Simplify:', 'Simplify fully:', 'Write as a single fraction:'];
// A value in [lo, hi] coprime with d. 1 is always coprime, so this never fails.
function coprimeIn(rng, lo, hi, d) {
    const pool = [];
    for (let n = lo; n <= hi; n++) if (gcd(n, d) === 1) pool.push(n);
    return pool.length ? rc(rng, pool) : 1;
}
const absGcd = (a, b) => gcd(Math.abs(a), Math.abs(b));
// Worked line: name the simplified form only when simplifying changed something.
const simplifiesTo = (changed, disp) => (changed ? `, which simplifies to $${disp}$` : '');
function _genAlgFractionsCore(rng, diff) {
    const v = rc(rng, VARS);
    const verb = rc(rng, FRAC_VERBS);
    if (diff === 'Easy') {
        const k = ri(rng, 0, 2);
        if (k === 0) {                       // same denominator, add or subtract
            const d = ri(rng, 2, 12), sub = rng() < 0.4;
            const c1 = coprimeIn(rng, 2, 9, d);
            const c2 = sub ? coprimeIn(rng, 1, c1 - 1, d) : coprimeIn(rng, 1, 9, d);
            const num = sub ? c1 - c2 : c1 + c2, op = sub ? '-' : '+';
            const [n, dd] = reduce(num, d);
            return { clue: `${verb}\n$\\frac{${numTex(c1, v)}}{${d}} ${op} \\frac{${numTex(c2, v)}}{${d}}$`,
                answer: fracPlain(n, dd, v), answerDisplay: `$${fracTex(n, dd, v)}$`,
                worked: `Same denominator $${d}$, so combine the numerators: $${numTex(c1, v)} ${op} ${numTex(c2, v)} = ${numTex(num, v)}$, giving $${fracTex(n, dd, v)}$` };
        }
        if (k === 1) {                       // fill the boxes over a common denominator
            let p, q, L;
            do { p = rc(rng, [2, 3, 4, 5, 6]); q = rc(rng, [2, 3, 4, 5, 6]); L = lcm(p, q); } while (L === p || L === q);
            const c1 = coprimeIn(rng, 1, 4, p), c2 = coprimeIn(rng, 1, 4, q);
            const N1 = c1 * (L / p), N2 = c2 * (L / q);
            const [n, dd] = reduce(N1 + N2, L);
            return { clue: `Fill in the boxes, then simplify:\n$\\frac{${numTex(c1, v)}}{${p}} + \\frac{${numTex(c2, v)}}{${q}} = \\frac{${BOX}}{${L}} + \\frac{${BOX}}{${L}}$`,
                answer: `${numTex(N1, v)}, ${numTex(N2, v)}, ${fracPlain(n, dd, v)}`,
                answerDisplay: `$${numTex(N1, v)}$ and $${numTex(N2, v)}$, sum $${fracTex(n, dd, v)}$`,
                worked: `Over the common denominator $${L}$ the numerators are $${numTex(N1, v)}$ and $${numTex(N2, v)}$, so the sum is $${fracTex(n, dd, v)}$` };
        }
        if (k === 2) {                       // divide every term of a numerator by the denominator
            const [u, w] = pickDistinct(rng, 2);
            const d = ri(rng, 2, 9), a = ri(rng, 1, 9), b = ri(rng, 1, 9), s = sgn(rng);
            const top = polyTex([{ c: d * a, v: u }, { c: s * d * b, v: w }]);
            const ans = polyTex([{ c: a, v: u }, { c: s * b, v: w }]);
            return { clue: `${verb}\n$\\frac{${top}}{${d}}$`, answer: ans.replace(/ /g, ''), answerDisplay: `$${ans}$`,
                worked: `Divide every term by $${d}$: $${numTex(d * a, u)} \\div ${d} = ${numTex(a, u)}$ and $${numTex(s * d * b, w)} \\div ${d} = ${numTex(s * b, w)}$` };
        }
    }
    if (diff === 'Medium') {
        const k = ri(rng, 0, 3);
        if (k < 2) {                         // different numerical denominators, add or subtract
            const sub = k === 1, op = sub ? '-' : '+';
            for (let t = 0; t < 100; t++) {
                const p = ri(rng, 2, 9), q = ri(rng, 2, 9);
                if (p === q) continue;
                const c1 = coprimeIn(rng, 1, 5, p), c2 = coprimeIn(rng, 1, 5, q);
                const L = lcm(p, q), A = c1 * (L / p), B = c2 * (L / q);
                const num = sub ? A - B : A + B;
                if (num <= 0) continue;
                const [n, dd] = reduce(num, L);
                const changed = n !== num || dd !== L;
                return { clue: `${verb}\n$\\frac{${numTex(c1, v)}}{${p}} ${op} \\frac{${numTex(c2, v)}}{${q}}$`,
                    answer: fracPlain(n, dd, v), answerDisplay: `$${fracTex(n, dd, v)}$`,
                    worked: `Common denominator $${L}$: $\\frac{${numTex(A, v)}}{${L}} ${op} \\frac{${numTex(B, v)}}{${L}} = \\frac{${numTex(num, v)}}{${L}}$${simplifiesTo(changed, fracTex(n, dd, v))}` };
            }
            return null;
        }
        if (k === 2) {                       // multiply: u/a × w/u, or (p u)/q × r/(s u)
            const [u, w] = pickDistinct(rng, 2);
            if (rng() < 0.5) {
                const a = ri(rng, 2, 6);
                return { clue: `${verb}\n$\\frac{${u}}{${a}} \\times \\frac{${w}}{${u}}$`,
                    answer: fracPlain(1, a, w), answerDisplay: `$${fracTex(1, a, w)}$`,
                    worked: `Multiply the numerators and the denominators, $\\frac{${u}${w}}{${a}${u}}$, then cancel $${u}$ to get $${fracTex(1, a, w)}$` };
            }
            const q = ri(rng, 2, 9), s = ri(rng, 2, 6);
            const p = coprimeIn(rng, 2, 6, q), r = coprimeIn(rng, 2, 9, s);
            const [n, dd] = reduce(p * r, q * s);
            const changed = n !== p * r || dd !== q * s;
            return { clue: `${verb}\n$\\frac{${numTex(p, u)}}{${q}} \\times \\frac{${r}}{${s}${u}}$`,
                answer: fracPlain(n, dd, ''), answerDisplay: `$${fracTex(n, dd, '')}$`,
                worked: `Cancel $${u}$ to get $\\frac{${p * r}}{${q * s}}$${simplifiesTo(changed, fracTex(n, dd, ''))}` };
        }
        // k === 3: divide by a fraction (multiply by the reciprocal)
        const u = rc(rng, VARS);
        const p = ri(rng, 2, 6), q = ri(rng, 2, 6);
        const a = coprimeIn(rng, 2, 9, p), b = coprimeIn(rng, 2, 9, q);
        const [n, dd] = reduce(a * q, p * b);
        const changed = n !== a * q || dd !== p * b;
        return { clue: `${verb}\n$\\frac{${numTex(a, u)}}{${p}} \\div \\frac{${b}}{${q}}$`,
            answer: fracPlain(n, dd, u), answerDisplay: `$${fracTex(n, dd, u)}$`,
            worked: `Multiply by the reciprocal: $\\frac{${numTex(a, u)}}{${p}} \\times \\frac{${q}}{${b}} = \\frac{${numTex(a * q, u)}}{${p * b}}$${simplifiesTo(changed, fracTex(n, dd, u))}` };
    }
    // Hard
    const kh = ri(rng, 0, 3);
    if (kh < 2) {                            // binomial numerators over numerical denominators: expand and collect
        const sub = kh === 1, op = sub ? '-' : '+';
        for (let t = 0; t < 200; t++) {
            const p = ri(rng, 2, 6), q = ri(rng, 2, 6);
            if (p === q) continue;
            const al = ri(rng, 1, 3), be = sgn(rng) * ri(rng, 1, 6), ga = ri(rng, 1, 3), de = sgn(rng) * ri(rng, 1, 6);
            // each given numerator is in lowest terms over its denominator
            if (absGcd(absGcd(al, be), p) !== 1 || absGcd(absGcd(ga, de), q) !== 1) continue;
            const L = lcm(p, q);
            const A = (L / p) * al + (sub ? -1 : 1) * (L / q) * ga;
            const B = (L / p) * be + (sub ? -1 : 1) * (L / q) * de;
            if (A === 0 || B === 0) continue;
            const g = gcd(gcd(Math.abs(A), Math.abs(B)), L);
            const nA = A / g, nB = B / g, dd = L / g;
            const t1 = polyTex([{ c: al, v }, { c: be, v: '' }]);
            const t2 = polyTex([{ c: ga, v }, { c: de, v: '' }]);
            // 28 - r reads better than -r + 28, and a minus sign in front than two in the numerator
            const flip = nA < 0 && nB < 0 && dd > 1, k = flip ? -1 : 1;
            const parts = [{ c: k * nA, v }, { c: k * nB, v: '' }], top = polyTex(parts[0].c < 0 ? parts.reverse() : parts);
            const disp = dd === 1 ? top : `${flip ? '-' : ''}\\frac{${top}}{${dd}}`;
            const collected = `\\frac{${polyTex([{ c: A, v }, { c: B, v: '' }])}}{${L}}`;
            const expanded = `\\frac{${timesBr(L / p, t1)} ${op} ${timesBr(L / q, t2)}}{${L}} = ${collected}`;
            return { clue: `${verb}\n$\\frac{${t1}}{${p}} ${op} \\frac{${t2}}{${q}}$`,
                answer: dd === 1 ? top.replace(/ /g, '') : `${flip ? '-' : ''}(${top.replace(/ /g, '')})/${dd}`,
                answerDisplay: `$${disp}$`,
                worked: `Put both over $${L}$ and expand: $${expanded}${disp === collected ? '' : ` = ${disp}`}$` };
        }
        return null;
    }
    // Cancellation: a(x + b)/c multiplied or divided by a fraction containing the same bracket.
    const B0 = sgn(rng) * ri(rng, 1, 6);
    const fac = `${v} ${B0 < 0 ? '-' : '+'} ${Math.abs(B0)}`;
    if (kh === 2) {
        const c = ri(rng, 2, 9), d = ri(rng, 2, 9), a = coprimeIn(rng, 2, 6, c);
        const [n, dd] = reduce(a * d, c);
        const changed = n !== a * d || dd !== c;
        return { clue: `${verb}\n$\\frac{${a}(${fac})}{${c}} \\times \\frac{${d}}{${fac}}$`,
            answer: fracPlain(n, dd, ''), answerDisplay: `$${fracTex(n, dd, '')}$`,
            worked: `Cancel $(${fac})$ to get $\\frac{${a * d}}{${c}}$${simplifiesTo(changed, fracTex(n, dd, ''))}` };
    }
    const c = ri(rng, 2, 9), f = ri(rng, 2, 9);
    const a = coprimeIn(rng, 2, 6, c), e = coprimeIn(rng, 2, 6, f);
    const [n, dd] = reduce(a * f, c * e);
    const changed = n !== a * f || dd !== c * e;
    return { clue: `${verb}\n$\\frac{${a}(${fac})}{${c}} \\div \\frac{${e}(${fac})}{${f}}$`,
        answer: fracPlain(n, dd, ''), answerDisplay: `$${fracTex(n, dd, '')}$`,
        worked: `Multiply by the reciprocal and cancel $(${fac})$ to get $\\frac{${a * f}}{${c * e}}$${simplifiesTo(changed, fracTex(n, dd, ''))}` };
}

// ---- Algebra / expand (extra: negative constants, leading coefficient above 1) ----
// (coef·x + k) as written in a clue: (2x - 3), (x + 5).
function factorTex(coef, k) {
    const xs = coef === 1 ? 'x' : `${coef}x`;
    return `(${xs} ${k < 0 ? '-' : '+'} ${Math.abs(k)})`;
}
// A x² + M x + C as LaTeX (for the answer display) and as key text (x²).
function quadForm(A, M, C) {
    let tex = '', plain = '';
    for (const [c, tv, pv] of [[A, 'x^2', 'x²'], [M, 'x', 'x'], [C, '', '']]) {
        if (c === 0) continue;
        const mag = Math.abs(c);
        const bt = tv === '' ? String(mag) : mag === 1 ? tv : `${mag}${tv}`;
        const bp = tv === '' ? String(mag) : mag === 1 ? pv : `${mag}${pv}`;
        if (tex === '') { tex = (c < 0 ? '-' : '') + bt; plain = (c < 0 ? '-' : '') + bp; }
        else { tex += (c < 0 ? ' - ' : ' + ') + bt; plain += (c < 0 ? '-' : '+') + bp; }
    }
    return { tex, plain };
}
function _genExpandVariant(rng, diff) {
    if (diff === 'Easy') return null;
    const verb = rc(rng, EXPAND_VERBS);
    for (let t = 0; t < 100; t++) {
        let p1, p2, k1, k2;
        if (diff === 'Medium') {             // (x - a)(x - b) or (x - a)(x + b)
            p1 = 1; p2 = 1;
            k1 = -ri(rng, 2, 9); k2 = sgn(rng) * ri(rng, 2, 9);
        } else {                             // Hard: (ax - b)(cx + d), leading coefficient above 1
            p1 = ri(rng, 1, 5); p2 = ri(rng, 1, 5);
            if (p1 * p2 === 1) p2 = 2;
            k1 = -ri(rng, 1, 9); k2 = sgn(rng) * ri(rng, 1, 9);
        }
        const A = p1 * p2, M = p1 * k2 + p2 * k1, C = k1 * k2;
        if (M === 0) continue;
        if (gcd(p1, -k1) > 1 || gcd(p2, Math.abs(k2)) > 1) continue; // each bracket already in simplest form, never (5x - 5)
        const { tex, plain } = quadForm(A, M, C);
        const lead = A === 1 ? 'x^2' : `${A}x^2`;
        return { clue: `${verb}\n$${factorTex(p1, k1)}${factorTex(p2, k2)}$`, answer: plain, answerDisplay: `$${tex}$`,
            worked: `FOIL: $${lead}$, the cross terms give $${M === 1 ? '' : M === -1 ? '-' : M}x$, and $${k1} \\times (${k2}) = ${C}$, so $${tex}$` };
    }
    return null;
}

// ---- Equations (extra, Hard): fractions, brackets; Medium/Hard: ax² = c ----
const EQ_VARS = ['x', 'a', 'm', 'n', 'r', 't', 'y'];
const EQ_VERBS = ['Solve:', 'Solve the equation:', 'Find the value of the pronumeral:'];
// x/p + x/q = k with the solution x = n/d chosen first (an integer, or a denominator of 2-4).
// k is then a whole number, so the equation is built from the clean answer.
function _fracSumEq(rng, v, verb) {
    for (let t = 0; t < 300; t++) {
        const d = rc(rng, [1, 1, 2, 3, 4]), n = sgn(rng) * ri(rng, 1, 12);
        if (gcd(Math.abs(n), d) !== 1) continue;
        const p = ri(rng, 2, 6), q = ri(rng, 2, 6);
        if (p === q) continue;
        // x(p + q)/(pq) = k  with x = n/d  gives k = n(p + q)/(d·p·q), which must be whole.
        const num = n * (p + q), den = d * p * q;
        if (num % den !== 0) continue;
        const k = num / den, L = lcm(p, q), S = L / p + L / q;
        const [sn, sd] = reduce(n, d);
        return { clue: `${verb}\n$\\frac{${v}}{${p}} + \\frac{${v}}{${q}} = ${k}$`,
            answer: fracPlain(sn, sd, ''), answerDisplay: `$${v} = ${fracTex(sn, sd, '')}$`,
            worked: `Multiply by $${L}$: $${numTex(L / p, v)} + ${numTex(L / q, v)} = ${k * L}$, so $${S}${v} = ${k * L}$ and $${v} = ${fracTex(sn, sd, '')}$` };
    }
    return null;
}
// (p1 x + b1)/d1 = (p2 x + b2)/d2 with an integer solution a0. The common value V is never 0,
// so the two sides are not both 0 at the solution.
function _fracEachSideEq(rng, v, verb) {
    for (let t = 0; t < 300; t++) {
        const d1 = ri(rng, 2, 6), d2 = ri(rng, 2, 6), p1 = ri(rng, 1, 7), p2 = ri(rng, 1, 7);
        if (d2 * p1 - d1 * p2 === 0) continue;
        const a0 = ri(rng, -9, 12);
        if (a0 === 0) continue;
        const V = ri(rng, -6, 12);
        if (V === 0) continue;
        const b1 = d1 * V - p1 * a0, b2 = d2 * V - p2 * a0;
        if (b1 === 0 || b2 === 0 || Math.abs(b1) > 30 || Math.abs(b2) > 30) continue;
        // Multiply by L: A(p1 x + b1) = B(p2 x + b2), so K x = R with K = A p1 - B p2 and R = K a0.
        const L = lcm(d1, d2), A = L / d1, B = L / d2;
        const K = A * p1 - B * p2, R = K * a0;
        const inner1 = polyTex([{ c: p1, v }, { c: b1, v: '' }]);
        const inner2 = polyTex([{ c: p2, v }, { c: b2, v: '' }]);
        const collect = K === 1 ? `so $${v} = ${a0}$` : `so $${numTex(K, v)} = ${R}$ and $${v} = ${a0}$`;
        return { clue: `${verb}\n$\\frac{${inner1}}{${d1}} = \\frac{${inner2}}{${d2}}$`,
            answer: String(a0), answerDisplay: `$${v} = ${a0}$`,
            worked: `Multiply by $${L}$: $${A === 1 ? '' : A}(${inner1}) = ${B === 1 ? '' : B}(${inner2})$, ${collect}` };
    }
    return null;
}
function _genFractionsVariant(rng, diff, ctx) {
    if (diff !== 'Hard' || ctx?.stage === 'Stage 4') return null; // Stage 4 fractions: topics/algebra/equations.js
    const v = rc(rng, EQ_VARS), verb = rc(rng, EQ_VERBS);
    return rng() < 0.5 ? (_fracSumEq(rng, v, verb) || _fracEachSideEq(rng, v, verb))
        : (_fracEachSideEq(rng, v, verb) || _fracSumEq(rng, v, verb));
}
// al(be·v + ga) - de(ep·v + ze) = R. The solution x0 is chosen first (an integer, or a half), and
// R is worked out from it, so the answer is exact and the equation is never degenerate.
function _genBracketsVariant(rng, diff, ctx) {
    if (diff !== 'Hard' || ctx?.stage === 'Stage 4') return null; // Stage 4 brackets: topics/algebra/equations.js
    const v = rc(rng, EQ_VARS), verb = rc(rng, EQ_VERBS);
    for (let t = 0; t < 400; t++) {
        const x0 = rng() < 0.25 ? sgn(rng) * (2 * ri(rng, 1, 5) - 1) / 2 : sgn(rng) * ri(rng, 1, 9);
        const al = ri(rng, 2, 5), be = ri(rng, 2, 5), ga = sgn(rng) * ri(rng, 1, 9);
        const de = rc(rng, [1, 2]), ep = sgn(rng) * ri(rng, 1, 3), ze = sgn(rng) * ri(rng, 1, 9);
        const K = al * be - de * ep, C = al * ga - de * ze;   // expanded: K·v + C
        if (K === 0) continue;
        const R = al * (be * x0 + ga) - de * (ep * x0 + ze);
        if (!Number.isInteger(R) || R === 0 || Math.abs(R) > 40) continue;
        const [n, d] = reduce(R - C, K);
        const sol = fracTex(n, d, '');
        const b1 = polyTex([{ c: be, v }, { c: ga, v: '' }]);
        const b2 = polyTex([{ c: ze, v: '' }, { c: ep, v }]);
        const expanded = polyTex([{ c: al * be, v }, { c: al * ga, v: '' }, { c: -de * ep, v }, { c: -de * ze, v: '' }]);
        const collected = polyTex([{ c: K, v }, { c: C, v: '' }]);
        const middle = K === 1 ? `so $${v} = ${sol}$` : `so $${numTex(K, v)} = ${R - C}$ and $${v} = ${sol}$`;
        return { clue: `${verb}\n$${al}(${b1}) - ${de === 1 ? '' : de}(${b2}) = ${R}$`,
            answer: fracPlain(n, d, ''), answerDisplay: `$${v} = ${sol}$`,
            worked: `Expand: $${expanded} = ${R}$, giving $${collected} = ${R}$, ${middle}` };
    }
    return null;
}
// Quadratic equations of the form ax² = c (MA4-EQU-C-01 goes no further). Medium: the x² term divided or on the
// right, and how many solutions there are. Hard: rounded roots, a fraction of x², a story, or an unknown constant.
function _genQuadSquareVariant(rng, diff) {
    if (diff === 'Easy') return null;
    const verb = rc(rng, SOLVE_VERBS), kind = ri(rng, 0, diff === 'Hard' ? 3 : 2), a = ri(rng, 2, 6), r = ri(rng, 2, 12), sq = r * r;
    const roots = { answer: `±${r}`, answerDisplay: `$x = \\pm ${r}$` };
    if (diff === 'Medium') {
        if (kind === 0) return { clue: `${verb}\n$\\frac{x^2}{${a}} = ${a * sq}$`, answer: `±${a * r}`, answerDisplay: `$x = \\pm ${a * r}$`,
            worked: `$x^2 = ${a * sq} \\times ${a} = ${a * a * sq}$, so $x = \\pm\\sqrt{${a * a * sq}} = \\pm ${a * r}$` };
        if (kind === 1) return { clue: `${verb}\n$${a * sq} = ${a}x^2$`, ...roots, worked: `$x^2 = ${a * sq} \\div ${a} = ${sq}$, so $x = \\pm\\sqrt{${sq}} = \\pm ${r}$` };
        const sign = rc(rng, [1, -1, -1]), c = sign * a * sq;
        return { clue: rc(rng, [`How many solutions does the equation $${a}x^2 = ${c}$ have?`, `Does $${a}x^2 = ${c}$ have two solutions, one solution or none?`]),
            answer: sign > 0 ? '2 solutions' : '0 solutions', answerDisplay: sign > 0 ? '$2$ solutions' : '$0$ solutions (none)',
            worked: sign > 0 ? `$x^2 = ${sq}$, so $x = ${r}$ or $x = -${r}$: $2$ solutions` : `$x^2 = -${sq}$, but a square is never negative, so there are $0$ solutions` };
    }
    if (kind === 0) {
        // A root that is not whole, to 1 decimal place
        const n = ri(rng, 5, 90), root = Math.sqrt(n);
        if (Number.isInteger(root) || Math.abs((root * 10) % 1 - 0.5) < 0.05) return null;
        return { clue: `${rc(rng, ['Solve', 'Find both solutions of'])} $${a}x^2 = ${a * n}$, correct to {{constraint:1 decimal place}}.`, answer: `±${root.toFixed(1)}`, answerDisplay: `$x \\approx \\pm ${root.toFixed(1)}$`,
            worked: `$x^2 = ${a * n} \\div ${a} = ${n}$, so $x = \\pm\\sqrt{${n}} \\approx \\pm ${root.toFixed(1)}$` };
    }
    if (kind === 1) {
        const [p, q] = rc(rng, [[2, 3], [3, 4], [3, 2], [2, 5], [4, 3], [3, 5]]), x = q * ri(rng, 1, 4), c = p * x * x / q;
        return { clue: `${verb}\n$\\frac{${p}x^2}{${q}} = ${c}$`, answer: `±${x}`, answerDisplay: `$x = \\pm ${x}$`,
            worked: `$${p}x^2 = ${c} \\times ${q} = ${c * q}$, so $x^2 = ${x * x}$ and $x = \\pm\\sqrt{${x * x}} = \\pm ${x}$` };
    }
    if (kind === 2) {
        const word = { 2: 'Twice', 3: 'Three times', 4: 'Four times', 5: 'Five times', 6: 'Six times' }[a];
        return { clue: `${word} the square of a number is $${a * sq}$. ${rc(rng, ['What are the two possible numbers?', 'Write an equation, then find both numbers.'])}`,
            answer: `${r} and -${r}`, answerDisplay: `$${r}$ and $-${r}$`, worked: `$${a}x^2 = ${a * sq}$, so $x^2 = ${sq}$ and $x = \\pm\\sqrt{${sq}}$. The numbers are $${r}$ and $-${r}$` };
    }
    // One root is known, so the other is its opposite
    const known = sgn(rng) * r, c = a * sq;
    return { clue: rc(rng, [`One solution of $${a}x^2 = c$ is $x = ${known}$. Find $c$ and the other solution.`, `The equation $${a}x^2 = c$ has the solution $x = ${known}$. What is $c$, and what is the other solution?`]),
        answer: `c = ${c}, x = ${-known}`, answerDisplay: `$c = ${c}$, $x = ${-known}$`,
        worked: `$c = ${a} \\times ${known < 0 ? `(${known})` : known}^2 = ${c}$. The solutions are opposites, so the other is $x = ${-known}$` };
}

export const EXAM_OPS = {
    'Algebra': {
        'terminology': { fn: _genTerminology, exclusive: true },
        'multiply-terms': { fn: _genMultiplyTerms, exclusive: true },
        'alg-fractions-core': { fn: _genAlgFractionsCore, exclusive: true },
        'substitution': { fn: _genSubstitution, exclusive: false },
        'word-expression': { fn: _genWordExprExtra, exclusive: false },
        'expand': { fn: _genExpandVariant, exclusive: false },
    },
    'Equations': {
        'word-problems': { fn: _genWordProblem, exclusive: true },
        'one-step': { fn: _genOneStepBox, exclusive: false },
        'two-step': { fn: _genTwoStepBox, exclusive: false },
        'substitution': { fn: _genFormulaSubst, exclusive: false },
        'fractions': { fn: _genFractionsVariant, exclusive: false },
        'brackets': { fn: _genBracketsVariant, exclusive: false },
        'quadratic-square': { fn: _genQuadSquareVariant, exclusive: false },
    },
    'Linear Relationships': {
        'linear-models': { fn: _genLinearModels, exclusive: true },
        'pattern-rule': { fn: _genPatternTable, exclusive: false },
        'plot-line': { fn: _genPointOnLine, exclusive: false },
    },
    'Algebraic Indices': {
        'alg-multiply': { fn: _genAlgMultiplyExtra, exclusive: false },
    },
};
