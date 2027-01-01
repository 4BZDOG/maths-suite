// generators/topics/senior/adv11Algebra.js — Year 11 Advanced, Working with functions: index laws and surds,
// quadratic equations, the language of functions, and lines (MAV-11-01, MAV-11-02).
// Curves, circles and models are in adv11Curves.js.
//   Easy   — one rule or one substitution
//   Medium — two rules together, an equation to form and solve
//   Hard   — an unknown to find from a condition, or a result to use again

import { mcq, rc, ri, shuffled } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { br, gcd, pointAnswer, pt, ratio } from '../../shared/lineTex.js';
import { at, coef, factor, factors, join, lin, over, poly, pow, put, root, roots, surd, tex } from '../../shared/calcTex.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const V = ['x', 'a', 'm', 'y', 'p', 'k'];

// ── Index laws and surds ────────────────────────────────────────────────────────
const SQUAREFREE = [2, 3, 5, 6, 7, 10, 11];
export const INDICES = {
    Easy: [
        function negativeIndex(rng) {
            const b = rc(rng, [2, 3, 4, 5, 6, 7, 10]), n = b > 5 ? 2 : rc(rng, [2, 3]);
            return { clue: `Evaluate $${b}^{-${n}}$ as a fraction.`, ...tex(`\\frac{1}{${b ** n}}`), worked: `$${b}^{-${n}} = \\frac{1}{${b}^${n}} = \\frac{1}{${b ** n}}$` };
        },
        function fractionIndex(rng) {
            const q = rc(rng, [2, 3, 4]), b = ri(rng, 2, q === 2 ? 12 : q === 3 ? 6 : 3), N = b ** q;
            return { clue: `Find the value of $${N}^{\\frac{1}{${q}}}$.`, ...amount(b), worked: `$${N}^{\\frac{1}{${q}}} = ${q === 2 ? `\\sqrt{${N}}` : `\\sqrt[${q}]{${N}}`} = ${b}$, since $${b}^${q} = ${N}$` };
        },
        function simplifySurd(rng) {
            const k = ri(rng, 2, 7), m = rc(rng, SQUAREFREE), N = k * k * m;
            return N > 400 ? null : { clue: `Simplify $\\sqrt{${N}}$.`, ...tex(surd(1, N)), worked: `$\\sqrt{${N}} = \\sqrt{${k * k}} \\times \\sqrt{${m}} = ${surd(1, N)}$` };
        },
        function productIndices(rng) {
            const v = rc(rng, V), a = ri(rng, 2, 6), b = ri(rng, 2, 6), m = ri(rng, 3, 8), n = -ri(rng, 1, m - 1);
            return { clue: `Simplify $${a}${v}^{${m}} \\times ${b}${v}^{${n}}$.`, ...tex(coef(a * b, pow(m + n, v))), worked: `Multiply the numbers and add the indices: $${a} \\times ${b} = ${a * b}$ and $${m} + (${n}) = ${m + n}$` };
        },
        function surdToIndex(rng) {
            const v = rc(rng, V), q = rc(rng, [2, 3, 4, 5]), p = rc(rng, [1, 2, 3, 5, 7]);
            return gcd(p, q) > 1 ? null : { clue: `Write $${q === 2 ? '\\sqrt' : `\\sqrt[${q}]`}{${pow(p, v)}}$ in index form.`, ...tex(`${v}^{\\frac{${p}}{${q}}}`), worked: `The index has the root, $${q}$, as its denominator and the power, $${p}$, as its numerator` };
        },
        function likeSurds(rng) {
            const m = rc(rng, SQUAREFREE), a = ri(rng, 2, 9), b = signed(rng, 2, 8);
            return a + b === 0 ? null : { clue: `Simplify $${join(`${a}\\sqrt{${m}}`, `${b}\\sqrt{${m}}`)}$.`, ...tex(coef(a + b, `\\sqrt{${m}}`)), worked: `Both terms have $\\sqrt{${m}}$, so add the numbers in front: $${a}${b < 0 ? ` - ${-b}` : ` + ${b}`} = ${a + b}$` };
        },
        function powerOfPower(rng) {
            const v = rc(rng, V), a = ri(rng, 2, 4), m = ri(rng, 2, 5), n = rc(rng, [2, 3]);
            return { clue: `Simplify $(${a}${v}^{${m}})^${n}$.`, ...tex(`${a ** n}${v}^{${m * n}}`), worked: `$${a}^${n} = ${a ** n}$ and $${v}^{${m} \\times ${n}} = ${v}^{${m * n}}$` };
        },
    ],
    Medium: [
        function rootThenPower(rng) {
            const q = rc(rng, [2, 3, 4]), p = rc(rng, [2, 3, 5]), b = ri(rng, 2, q === 2 ? 5 : q === 3 ? 4 : 3), s = rng() < 0.5 ? -1 : 1;
            if (gcd(p, q) > 1 || b ** p > 250) return null;
            const ans = s < 0 ? `\\frac{1}{${b ** p}}` : String(b ** p);
            return { clue: `Evaluate $${b ** q}^{${s < 0 ? '-' : ''}\\frac{${p}}{${q}}}$.`, ...tex(ans), worked: `The ${['', '', 'square', 'cube', 'fourth'][q]} root of $${b ** q}$ is $${b}$. ${s < 0 ? `$${b}^{-${p}} = \\frac{1}{${b}^${p}} = ${ans}$` : `$${b}^${p} = ${ans}$`}` };
        },
        function rationaliseOne(rng) {
            const c = ri(rng, 2, 12), m = rc(rng, [2, 3, 5, 6, 7]), g = gcd(c, m), t = over(coef(c / g, `\\sqrt{${m}}`), m / g);
            return { clue: `Rationalise the denominator of $\\frac{${c}}{\\sqrt{${m}}}$.`, ...tex(t), worked: `Multiply the top and bottom by $\\sqrt{${m}}$: $\\frac{${c}\\sqrt{${m}}}{${m}}${g > 1 ? ` = ${t}` : ''}$` };
        },
        function addUnlike(rng) {
            const m = rc(rng, [2, 3, 5]), a = ri(rng, 2, 6), b = ri(rng, 2, 6), k = signed(rng, 1, 3);
            return a === b || a + k * b === 0 ? null : { clue: `Simplify $${join(`\\sqrt{${a * a * m}}`, coef(k, `\\sqrt{${b * b * m}}`))}$.`, ...tex(coef(a + k * b, `\\sqrt{${m}}`)), worked: `$\\sqrt{${a * a * m}} = ${a}\\sqrt{${m}}$ and $\\sqrt{${b * b * m}} = ${b}\\sqrt{${m}}$. $${join(`${a}\\sqrt{${m}}`, `${k * b}\\sqrt{${m}}`)} = ${coef(a + k * b, `\\sqrt{${m}}`)}$` };
        },
        function expandSurds(rng) {
            const m = rc(rng, [2, 3, 5, 7]), a = ri(rng, 1, 6), b = signed(rng, 1, 6);
            return a + b === 0 ? null : { clue: `Expand and simplify $(${a} + \\sqrt{${m}})(${join(b, `\\sqrt{${m}}`)})$.`, ...tex(join(a * b + m ? a * b + m : '', coef(a + b, `\\sqrt{${m}}`))), worked: `$${a} \\times ${br(b)} + \\sqrt{${m}} \\times \\sqrt{${m}} = ${a * b + m}$ and $${join(`${a}\\sqrt{${m}}`, `${b}\\sqrt{${m}}`)} = ${coef(a + b, `\\sqrt{${m}}`)}$`.replace(/(\D)1\\sqrt/g, '$1\\sqrt') };
        },
        function quotientIndices(rng) {
            const v = rc(rng, V), a = ri(rng, 2, 6), b = ri(rng, 2, 6), m = ri(rng, 2, 5), n = -ri(rng, 1, 4);
            return { clue: `Simplify $\\frac{${a * b}${v}^{${m}}}{${b}${v}^{${n}}}$.`, ...tex(`${a}${v}^{${m - n}}`), worked: `$${a * b} \\div ${b} = ${a}$ and $${m} - (${n}) = ${m - n}$` };
        },
        function squareSurd(rng) {
            const m = rc(rng, [2, 3, 5, 7]), a = ri(rng, 1, 6), s = rng() < 0.5 ? -1 : 1;
            return { clue: `Expand and simplify $(${a} ${s < 0 ? '-' : '+'} \\sqrt{${m}})^2$.`, ...tex(join(a * a + m, `${2 * a * s}\\sqrt{${m}}`)), worked: `$(a ${s < 0 ? '-' : '+'} b)^2 = a^2 ${s < 0 ? '-' : '+'} 2ab + b^2$. $${a * a} + ${m} = ${a * a + m}$ and $2 \\times ${a} = ${2 * a}$` };
        },
        function rootOfProduct(rng) {
            const v = rc(rng, V), p = rc(rng, [1, 2, 3, 5]), q = rc(rng, [2, 3, 4]), r = rc(rng, [1, 2]), s = gcd(p + q * r, q);
            return gcd(p, q) > 1 || s > 1 ? null : { clue: `Write $${pow(r, v)}${q === 2 ? '\\sqrt' : `\\sqrt[${q}]`}{${pow(p, v)}}$ as a single power of $${v}$.`, ...tex(`${v}^{\\frac{${p + q * r}}{${q}}}`), worked: `$${v}^{${r}} \\times ${v}^{\\frac{${p}}{${q}}}$, and $${r} + \\frac{${p}}{${q}} = \\frac{${p + q * r}}{${q}}$` };
        },
    ],
    Hard: [
        function conjugate(rng) {
            const m = rc(rng, [2, 3, 5, 6, 7]), a = ri(rng, 1, 5), s = rng() < 0.5 ? -1 : 1, d = a * a - m, c = Math.abs(d) * ri(rng, 1, 3);
            if (!d) return null;
            const k = c / d, ans = join(k * a, coef(-s * k, `\\sqrt{${m}}`));
            return { clue: `Rationalise the denominator of $\\frac{${c}}{${a} ${s < 0 ? '-' : '+'} \\sqrt{${m}}}$ and simplify.`, ...tex(ans), worked: `Multiply the top and bottom by $${a} ${s < 0 ? '+' : '-'} \\sqrt{${m}}$\nDenominator: $${a}^2 - ${m} = ${d}$\n$${c} \\div ${br(d)} = ${k}$, which multiplies both terms of $${a} ${s < 0 ? '+' : '-'} \\sqrt{${m}}$` };
        },
        function conjugateTwo(rng) {
            const [p, q] = shuffled(rng, [2, 3, 5, 6, 7]).slice(0, 2), d = p - q, s = rng() < 0.5 ? -1 : 1, lead = d > 0 ? 1 : -1;
            return Math.abs(d) > 4 ? null : { clue: `Write $\\frac{${Math.abs(d)}}{\\sqrt{${p}} ${s < 0 ? '-' : '+'} \\sqrt{${q}}}$ with a rational denominator, in simplest form.`, ...tex(join(coef(lead, `\\sqrt{${p}}`), coef(-s * lead, `\\sqrt{${q}}`))), worked: `The conjugate is $\\sqrt{${p}} ${s < 0 ? '+' : '-'} \\sqrt{${q}}$\nDenominator: $${p} - ${q} = ${d}$\n$${Math.abs(d)} \\div ${br(d)} = ${lead}$` };
        },
        function surdsOverSurds(rng) {
            const m = rc(rng, [2, 3, 5, 6, 7]), a = ri(rng, 1, 9), b = ri(rng, 2, 4), d = b * b - m, x = a * b + m, y = a + b;
            return d < 1 || x % d || y % d ? null : { clue: `Given $\\frac{${a} + \\sqrt{${m}}}{${b} - \\sqrt{${m}}} = a + b\\sqrt{${m}}$, where $a$ and $b$ are rational, find $a$ and $b$.`, ...say(`$a = ${x / d}$, $b = ${y / d}$`), worked: `Multiply the top and bottom by $${b} + \\sqrt{${m}}$\nTop: $${a * b} + ${m} + (${a} + ${b})\\sqrt{${m}} = ${x} + ${y}\\sqrt{${m}}$\nBottom: $${b * b} - ${m} = ${d}$, so $a = ${x / d}$ and $b = ${y / d}$` };
        },
        function solveIndex(rng) {
            const b = rc(rng, [2, 3, 5]), p = ri(rng, 2, 3), q = ri(rng, 2, 4), k = signed(rng, 1, 4), R = b ** q;
            if (p === q || R > 125) return null;
            // (b^p)^x = b^(q)·… : p x = q (x + k)?  keep p(x + k) = q x
            const x = (-p * k) / (p - q);
            return !Number.isInteger(x) ? null : { clue: `Solve $${b ** p}^{${lin(1, k)}} = ${R}^x$.`, ...roots([x]), worked: `Write both sides as powers of $${b}$: $${b}^{${p}(${lin(1, k)})} = ${b}^{${q}x}$\nEqual bases, so $${p}(${lin(1, k)}) = ${q}x$\n$${coef(q - p, 'x')} = ${p * k}$${q - p === 1 ? '' : `, so $x = ${x}$`}` };
        },
        function fractionPower(rng) {
            const q = rc(rng, [2, 3]), a = ri(rng, 2, 4), b = ri(rng, 2, 5), p = rc(rng, [2, 3]), v = rc(rng, V), m = q * ri(rng, 1, 3);
            return p === q || gcd(a, b) > 1 || a ** p > 130 || b ** p > 130 ? null : { clue: `Simplify $\\left(\\frac{${a ** q}${v}^{${m}}}{${b ** q}}\\right)^{-\\frac{${p}}{${q}}}$.`, ...tex(`\\frac{${b ** p}}{${a ** p}${v}^{${m * p / q}}}`), worked: `A negative index inverts the fraction\nTake the ${q === 2 ? 'square' : 'cube'} root of each part: $\\frac{${b}}{${a}${v}^{${m / q}}}$${m === q ? '' : ''}\nRaise each part to the power $${p}$`.replace(new RegExp(`${v}\\^\\{1\\}`, 'g'), v) };
        },
        function surdEquation(rng) {
            const m = rc(rng, [2, 3, 5]), a = ri(rng, 2, 5), k = ri(rng, 2, 6), N = (a * a) * m;
            return a * k === 0 ? null : { clue: `Solve $\\sqrt{${m}}\\,x - ${k} = \\sqrt{${N}}$, giving the answer with a rational denominator.`, ...tex(`x = ${a} + ${over(surd(k, m).replace(/^1\\/, '\\'), m)}`), worked: `$\\sqrt{${N}} = ${a}\\sqrt{${m}}$, so $\\sqrt{${m}}\\,x = ${a}\\sqrt{${m}} + ${k}$\nDivide by $\\sqrt{${m}}$: $x = ${a} + \\frac{${k}}{\\sqrt{${m}}}$\n$\\frac{${k}}{\\sqrt{${m}}} = \\frac{${k}\\sqrt{${m}}}{${m}}$` };
        },
        function commonFactorIndex(rng) {
            const b = rc(rng, [2, 3, 5]), p = ri(rng, 1, 2), s = rng() < 0.5 ? -1 : 1, k = b ** p + s;
            return k < 2 ? null : { clue: `Simplify $\\frac{${b}^{n + ${p}} ${s < 0 ? '-' : '+'} ${b}^n}{${k}}$.`, ...tex(`${b}^n`), worked: `$${b}^{n + ${p}} = ${b ** p} \\times ${b}^n$\nTop: $${b}^n(${b ** p} ${s < 0 ? '-' : '+'} 1) = ${k} \\times ${b}^n$\nDivide by $${k}$` };
        },
    ],
};

// ── Quadratic equations and the discriminant ────────────────────────────────────
const disc = ([c, b, a]) => b * b - 4 * a * c;
const discTex = ([c, b, a]) => `${br(b)}^2 - 4 \\times ${br(a)} \\times ${br(c)}`;
/** The solutions by the formula as TeX, for a discriminant that is not a square. */
function surdRoots([c, b, a]) {
    const D = disc([c, b, a]), [k, m] = root(D), g = gcd(gcd(b, k), 2 * a), t = `${k / g === 1 ? '' : k / g}\\sqrt{${m}}`, d = 2 * a / g;
    const top = -b / g, both = top ? `${top} \\pm ${t}` : `\\pm ${t}`;
    return { D, k, m, tex: d === 1 ? both : `\\frac{${both}}{${d}}` };
}
const NATURE = ['no real roots', 'equal roots', 'two different rational roots', 'two different irrational roots'];
export const QUADRATICS = {
    Easy: [
        function factorise(rng) {
            const r = signed(rng, 1, 8), s = signed(rng, 1, 8), c = [r * s, -r - s, 1];
            return r === s ? null : { clue: `Solve $${poly(c)} = 0$.`, ...roots([Math.min(r, s), Math.max(r, s)]), worked: `$${factors(1, [r, s])} = 0$, so $x = ${Math.min(r, s)}$ or $x = ${Math.max(r, s)}$` };
        },
        function commonFactor(rng) {
            const a = ri(rng, 2, 6), r = signed(rng, 1, 7);
            return { clue: `Solve $${poly([0, -a * r, a])} = 0$.`, ...roots(r < 0 ? [r, 0] : [0, r]), worked: `$${a}x${factor(r)} = 0$, so $x = 0$ or $x = ${r}$` };
        },
        function findDiscriminant(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 8), ri(rng, 1, 4)];
            return { clue: `Find the discriminant of $${poly(c)} = 0$.`, ...amount(disc(c)), worked: `$\\Delta = b^2 - 4ac = ${discTex(c)} = ${disc(c)}$` };
        },
        function natureFromValue(rng) {
            const D = rc(rng, [-20, -7, 0, 9, 16, 25, 12, 21, 40, 49]), i = D < 0 ? 0 : D === 0 ? 1 : Number.isInteger(Math.sqrt(D)) ? 2 : 3;
            return { ...mcq(rng, `The discriminant of a quadratic equation with rational coefficients is $${D}$. What can you say about its roots?`, [NATURE[i], ...NATURE.filter((_, j) => j !== i)]), worked: i === 0 ? `$${D} < 0$, so the equation has no real roots` : i === 1 ? 'A discriminant of $0$ gives equal roots' : i === 2 ? `$${D}$ is positive and a perfect square, so the roots are rational and different` : `$${D}$ is positive but not a perfect square, so the roots are irrational and different` };
        },
        function squareForm(rng) {
            const h = signed(rng, 1, 7), k = ri(rng, 2, 7);
            return { clue: `Solve $(${lin(1, -h)})^2 = ${k * k}$.`, ...roots([h - k, h + k]), worked: `$${lin(1, -h)} = \\pm ${k}$, so $x = ${h} - ${k}$ or $x = ${h} + ${k}$` };
        },
        function missingTerm(rng) {
            const b = 2 * signed(rng, 1, 8);
            return { clue: `What number must be added to $${poly([0, b, 1])}$ to make a perfect square?`, ...amount(b * b / 4), worked: `Halve the coefficient of $x$ and square it: $\\left(\\frac{${b}}{2}\\right)^2 = ${b * b / 4}$` };
        },
    ],
    Medium: [
        function nonMonic(rng) {
            const a = ri(rng, 2, 4), p = signed(rng, 1, 7), s = signed(rng, 1, 6), c = [p * s, -a * s - p, a];   // (ax - p)(x - s)
            if (gcd(a, p) > 1 || p === a * s) return null;
            const R = [[p / a, ratio(p, a)], [s, String(s)]].sort((u, v) => u[0] - v[0]).map(t => t[1]);
            return { clue: `Solve $${poly(c)} = 0$.`, ...roots(R), worked: `$(${lin(a, -p)})(${lin(1, -s)}) = 0$, so $${a}x = ${p}$ or $x = ${s}$. The solutions are $x = ${R[0]}$ and $x = ${R[1]}$` };
        },
        function byFormula(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 8), ri(rng, 1, 3)], D = disc(c);
            if (D <= 0 || Number.isInteger(Math.sqrt(D))) return null;
            const R = surdRoots(c);
            return { clue: `Use the quadratic formula to solve $${poly(c)} = 0$. Leave the answer in exact form.`, ...tex(`x = ${R.tex}`), worked: `$\\Delta = ${discTex(c)} = ${D}$. $x = \\frac{${-c[1]} \\pm \\sqrt{${D}}}{${2 * c[2]}}$${R.tex === `\\frac{${-c[1]} \\pm \\sqrt{${D}}}{${2 * c[2]}}` ? '' : `, which simplifies to $${R.tex}$`}` };
        },
        function completeSquare(rng) {
            const h = signed(rng, 1, 6), m = rc(rng, [2, 3, 5, 6, 7, 10, 11]), c = [h * h - m, -2 * h, 1];
            return c[0] === 0 ? null : { clue: `Solve $${poly(c)} = 0$ by completing the square.`, ...tex(`x = ${h} \\pm \\sqrt{${m}}`), worked: `$${poly([0, c[1], 1])} = ${-c[0]}$. Add $${h * h}$ to both sides: $(${lin(1, -h)})^2 = ${m}$. $${lin(1, -h)} = \\pm\\sqrt{${m}}$` };
        },
        function natureOf(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 9), ri(rng, 1, 4)], D = disc(c), i = D < 0 ? 0 : D === 0 ? 1 : Number.isInteger(Math.sqrt(D)) ? 2 : 3;
            return rng() < 0.6 && i === 3 ? null : { clue: `Without solving, describe the roots of $${poly(c)} = 0$: how many are real, and are they rational?`, ...say(['No real roots', 'Equal real roots, rational', 'Two real roots, rational', 'Two real roots, irrational'][i]), worked: `$\\Delta = ${discTex(c)} = ${D}$${i === 0 ? ', which is negative' : i === 1 ? '' : i === 2 ? `, which is positive and equals $${Math.sqrt(D)}^2$` : ', which is positive but not a perfect square'}` };
        },
        function writeSquare(rng) {
            const h = signed(rng, 1, 6), k = signed(rng, 1, 9), c = [h * h + k, -2 * h, 1];
            return { clue: `Write $${poly(c)}$ in the form $(x + a)^2 + b$.`, ...tex(`(${lin(1, -h)})^2 ${k < 0 ? '-' : '+'} ${Math.abs(k)}`), worked: `$${poly([h * h, -2 * h, 1])} = (${lin(1, -h)})^2$, and $${c[0]} - ${h * h} = ${k}$` };
        },
        function rectangle(rng) {
            const w = ri(rng, 3, 12), d = ri(rng, 2, 9), A = w * (w + d);
            return { clue: `A rectangle is $${d}$ cm longer than it is wide, and its area is $${A}$ cm². Use a quadratic equation to find its width.`, ...amount(w, ' cm'), worked: `$x(x + ${d}) = ${A}$, so $x^2 + ${d}x - ${A} = 0$. $(${lin(1, -w)})(${lin(1, w + d)}) = 0$. A width is positive, so $x = ${w}$` };
        },
    ],
    Hard: [
        function equalRoots(rng) {
            const a = rc(rng, [1, 1, 4, 9]), c = rc(rng, [1, 4, 9, 16, 25]), b = 2 * Math.sqrt(a * c);
            return { clue: `For what values of $k$ does $${coef(a, 'x^2')} + kx + ${c} = 0$ have equal roots?`, ...roots([-b, b], 'k'), worked: `Equal roots need $\\Delta = 0$\n$k^2 - 4 \\times ${a} \\times ${c} = 0$, so $k^2 = ${b * b}$\n$k = \\pm ${b}$` };
        },
        function realRoots(rng) {
            const b = 2 * signed(rng, 1, 6), a = rc(rng, [1, 2, 3]), lim = ratio(b * b, 4 * a), no = rng() < 0.5;
            return { clue: `For what values of $k$ does $${poly([0, b, a])} + k = 0$ have ${no ? 'no real roots' : 'two different real roots'}?`, ...tex(`k ${no ? '>' : '<'} ${lim}`), worked: `$\\Delta = ${br(b)}^2 - 4 \\times ${a} \\times k = ${b * b} - ${4 * a}k$\n${no ? `No real roots: $${b * b} - ${4 * a}k < 0$` : `Two real roots: $${b * b} - ${4 * a}k > 0$`}\n$${4 * a}k ${no ? '>' : '<'} ${b * b}$, so $k ${no ? '>' : '<'} ${lim}$` };
        },
        function inDisguise(rng) {
            const p = rc(rng, [1, 4, 9]), q = rc(rng, [4, 9, 16, 25]);
            return p >= q ? null : { clue: `Solve $${poly([p * q, 0, -p - q, 0, 1])} = 0$ by letting $u = x^2$.`, ...roots([-Math.sqrt(q), -Math.sqrt(p), Math.sqrt(p), Math.sqrt(q)]), worked: `$${poly([p * q, -p - q, 1], 'u')} = 0$\n$(u - ${p})(u - ${q}) = 0$, so $x^2 = ${p}$ or $x^2 = ${q}$\n$x = \\pm ${Math.sqrt(p)}$ or $x = \\pm ${Math.sqrt(q)}$` };
        },
        function indexQuadratic(rng) {
            const b = rc(rng, [2, 3]), m = ri(rng, 0, 2), n = ri(rng, m + 1, 3), p = b ** m, q = b ** n;
            return { clue: `Solve $${b ** 2}^x - ${p + q} \\times ${b}^x + ${p * q} = 0$.`, ...roots([m, n]), worked: `Let $u = ${b}^x$: $${poly([p * q, -p - q, 1], 'u')} = 0$\n$(u - ${p})(u - ${q}) = 0$, so $u = ${p}$ or $u = ${q}$\n$${b}^x = ${p}$ gives $x = ${m}$, and $${b}^x = ${q}$ gives $x = ${n}$` };
        },
        function rootGiven(rng) {
            const r = signed(rng, 1, 5), s = signed(rng, 1, 7), a = ri(rng, 1, 3), c = [a * r * s, -a * (r + s), a];
            return r === s || !c[1] ? null : { clue: `One root of $${join(coef(a, 'x^2'), 'kx', c[0])} = 0$ is $x = ${r}$. Find $k$ and the other root.`, ...say(`$k = ${c[1]}$, $x = ${s}$`), worked: `Put $x = ${r}$: $${join(a * r * r, coef(r, 'k'), c[0])} = 0$, so $k = ${c[1]}$\nThe equation is $${poly(c)} = 0$\n$${factors(a, [r, s])} = 0$, so the other root is $${s}$` };
        },
        function pathWidth(rng) {
            const x = ri(rng, 1, 3), l = ri(rng, 8, 16), w = ri(rng, 5, l - 2), A = (l + 2 * x) * (w + 2 * x) - l * w;
            return { clue: `A garden measures $${l}$ m by $${w}$ m. A path of constant width goes all the way round it, and the area of the path is $${A}$ m². Find the width of the path.`, ...amount(x, ' m'), worked: `With width $x$: $(${l} + 2x)(${w} + 2x) - ${l * w} = ${A}$\n$4x^2 + ${2 * (l + w)}x - ${A} = 0$, so $2x^2 + ${l + w}x - ${A / 2} = 0$\n$(x - ${x})(2x + ${A / 2 / x}) = 0$ and $x > 0$, so $x = ${x}$` };
        },
    ],
};

// ── Functions, notation, domain and range ───────────────────────────────────────
const F = (c) => `f(x) = ${poly(c)}`;
const plane = (curves, more = {}) => ({ type: 'curves', essential: true, x: [-5, 5], y: [-5, 5], xStep: 1, yStep: 1, W: 170, H: 146, curves, ...more });
export const FUNCTIONS = {
    Easy: [
        function valueOf(rng) {
            const c = rng() < 0.5 ? [signed(rng, 1, 9), signed(rng, 2, 6)] : [signed(rng, 1, 9), signed(rng, 1, 5), rc(rng, [1, 2, -1])], x = signed(rng, 1, 4);
            return { clue: `If $${F(c)}$, find $f(${x})$.`, ...amount(at(c, x)), worked: `$f(${x}) = ${put(c, x)} = ${at(c, x)}$` };
        },
        function isFunction(rng) {
            const i = ri(rng, 0, 3), yes = i < 2, d = [plane([{ f: 'poly', c: [-2, 0, 0.5] }]), plane([{ f: 'zeros', a: 0.25, z: [[-3], [0], [3]] }]), plane([], { square: true, circles: [{ h: 0, k: 0, r: ri(rng, 2, 4) }] }), plane([], { paths: [{ x: { f: 'poly', c: [-3, 0, 0.5] }, y: { f: 'poly', c: [0, 1] }, t: [-3.9, 3.9] }] })][i];
            return { clue: 'Does this graph show a function? Give a reason.', ...say(yes ? 'Yes, it passes the vertical line test' : 'No, it fails the vertical line test'), worked: yes ? 'Every vertical line meets the graph at most once' : 'Some vertical lines meet the graph twice, so one $x$ has two values of $y$', diagram: d };
        },
        function domainRoot(rng) {
            const a = signed(rng, 1, 9), kind = ri(rng, 0, 1);
            return kind ? { clue: `State the domain of $f(x) = \\sqrt{${lin(1, -a)}}$.`, ...tex(`x \\ge ${a}`), worked: `The square root needs $${lin(1, -a)} \\ge 0$` }
                : { clue: `For what value of $x$ is $f(x) = \\frac{${ri(rng, 1, 6)}}{${lin(1, -a)}}$ not defined?`, ...roots([a]), worked: `The denominator can't be $0$, and $${lin(1, -a)} = 0$ when $x = ${a}$` };
        },
        function zeroOf(rng) {
            const a = ri(rng, 2, 6), r = signed(rng, 1, 7);
            return { clue: `Find the zero of $${F([-a * r, a])}$.`, ...roots([r]), worked: `$${lin(a, -a * r)} = 0$, so $x = ${a * r} \\div ${a} = ${r}$` };
        },
        function yIntercept(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 6), rc(rng, [1, 2, 3, -1])];
            return { clue: `Where does the graph of $y = ${poly(c)}$ cut the $y$-axis?`, ...pointAnswer(0, c[0]), worked: `At the $y$-axis $x = 0$, so $y = ${c[0]}$` };
        },
        function rangeFromGraph(rng) {
            const h = ri(rng, -2, 2), k = ri(rng, -3, 2), up = rng() < 0.5;
            return { clue: 'Write the range of the function in the graph.', ...tex(`y ${up ? '\\ge' : '\\le'} ${k}`), worked: `The ${up ? 'lowest' : 'highest'} point of the graph is at $y = ${k}$, and it goes on ${up ? 'up' : 'down'} from there`, diagram: plane([{ f: 'square', a: up ? 1 : -1, h, k }], { points: [{ on: 0, find: 'stationary' }] }) };
        },
    ],
    Medium: [
        function substituteExpression(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 5), rc(rng, [1, 2])], k = rc(rng, [1, 2, 3, -1, -2]), d = [at(c, k), 2 * c[2] * k + c[1], c[2]];
            return { clue: `If $${F(c)}$, find $f(${lin(1, k, 'a')})$ in simplest form.`, ...tex(poly(d, 'a')), worked: `$f(${lin(1, k, 'a')}) = ${join(coef(c[2], `(${lin(1, k, 'a')})^2`), coef(c[1], `(${lin(1, k, 'a')})`), c[0])} = ${poly(d, 'a')}$` };
        },
        function findInput(rng) {
            const r = signed(rng, 1, 6), s = signed(rng, 1, 6), k = signed(rng, 1, 8), c = [r * s + k, -r - s, 1];
            return r === s || !c[0] ? null : { clue: `If $${F(c)}$, for what values of $x$ is $f(x) = ${k}$?`, ...roots([Math.min(r, s), Math.max(r, s)]), worked: `$${poly(c)} = ${k}$ gives $${poly([r * s, -r - s, 1])} = 0$. $${factors(1, [r, s])} = 0$` };
        },
        function rangeQuadratic(rng) {
            const h = signed(rng, 1, 5), k = signed(rng, 1, 8), a = rc(rng, [1, 1, -1]), c = [a * h * h + k, -2 * a * h, a];
            return { clue: `Find the range of $${F(c)}$.`, ...tex(`y ${a > 0 ? '\\ge' : '\\le'} ${k}`), worked: `The vertex is at $x = -\\frac{b}{2a} = ${h}$. $f(${h}) = ${put(c, h)} = ${k}$, which is the ${a > 0 ? 'least' : 'greatest'} value` };
        },
        function domainSlope(rng) {
            const b = ri(rng, 2, 5), a = b * signed(rng, 1, 4), flip = rng() < 0.5;
            return flip ? { clue: `State the domain of $f(x) = \\sqrt{${Math.abs(a)} - ${b}x}$.`, ...tex(`x \\le ${Math.abs(a) / b}`), worked: `$${Math.abs(a)} - ${b}x \\ge 0$, so $${b}x \\le ${Math.abs(a)}$` }
                : { clue: `State the domain of $f(x) = \\frac{1}{\\sqrt{${lin(b, -a)}}}$.`, ...tex(`x > ${a / b}`), worked: `The square root is in the denominator, so $${lin(b, -a)} > 0$ and $${b}x > ${a}$` };
        },
        function domainQuadratic(rng) {
            const r = ri(rng, -6, 3), s = ri(rng, r + 1, 7);
            return { clue: `State the domain of $f(x) = \\frac{1}{${poly([r * s, -r - s, 1])}}$.`, ...say(`All real $x$ except $x = ${r}$ and $x = ${s}$`), worked: `The denominator is $${factors(1, [r, s])}$, which is $0$ at $x = ${r}$ and $x = ${s}$` };
        },
        function domainInterval(rng) {
            const a = ri(rng, -4, -1), b = ri(rng, 1, 4), m = rc(rng, [-1, 1]), c = ri(rng, -1, 1), ys = [m * a + c, m * b + c].sort((p, q) => p - q);
            return ys[0] < -5 || ys[1] > 5 ? null : { clue: 'The graph shows a whole function. Write its domain and range in interval notation.', ...say(`Domain $[${a}, ${b}]$, range $[${ys[0]}, ${ys[1]}]$`), worked: `$x$ runs from $${a}$ to $${b}$ and $y$ runs from $${ys[0]}$ to $${ys[1]}$. Closed circles include the ends`, diagram: plane([{ f: 'poly', c: [c, m], from: a, to: b, ends: ['closed', 'closed'] }]) };
        },
    ],
    Hard: [
        function findCoefficients(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 6), p = ri(rng, 1, 3), q = -ri(rng, 1, 3), f = (x) => a * x * x + b * x;
            return f(p) === 0 || f(q) === 0 || p === -q ? null : { clue: `A function has the rule $f(x) = ax^2 + bx$. If $f(${p}) = ${f(p)}$ and $f(${q}) = ${f(q)}$, find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `$${join(coef(p * p, 'a'), coef(p, 'b'))} = ${f(p)}$ and $${join(coef(q * q, 'a'), coef(q, 'b'))} = ${f(q)}$\nDivide by $${p}$ and by $${q}$: $${join(coef(p, 'a'), 'b')} = ${f(p) / p}$ and $${join(coef(q, 'a'), 'b')} = ${f(q) / q}$\nSubtract: $${p - q}a = ${f(p) / p - f(q) / q}$, so $a = ${a}$ and $b = ${b}$` };
        },
        function differenceQuotient(rng) {
            const c = [signed(rng, 1, 6), signed(rng, 1, 6), rc(rng, [1, 2, 3])];
            return { clue: `If $${F(c)}$, simplify $\\frac{f(x + h) - f(x)}{h}$.`, ...tex(join(coef(2 * c[2], 'x'), coef(c[2], 'h'), c[1])), worked: `$f(x + h) = ${join(coef(c[2], '(x + h)^2'), coef(c[1], '(x + h)'), c[0])}$\n$f(x + h) - f(x) = ${join(coef(2 * c[2], 'xh'), coef(c[2], 'h^2'), coef(c[1], 'h'))}$\nDivide every term by $h$: $${join(coef(2 * c[2], 'x'), coef(c[2], 'h'), c[1])}$` };
        },
        function rootOfQuadratic(rng) {
            const a = ri(rng, 2, 7), h = signed(rng, 1, 3), r = h - a, s = h + a;
            return { clue: `State the domain of $f(x) = \\sqrt{${join(-r * s, coef(r + s, 'x'), '-x^2')}}$.`, ...tex(`${r} \\le x \\le ${s}`), worked: `Need $${join(-r * s, coef(r + s, 'x'), '-x^2')} \\ge 0$, so $${poly([r * s, -r - s, 1])} \\le 0$\n$${factors(1, [r, s])} \\le 0$\nThe parabola is below the axis between $${r}$ and $${s}$` };
        },
        function rangeRestricted(rng) {
            const h = ri(rng, -1, 3), k = signed(rng, 1, 6), c = [h * h + k, -2 * h, 1], a = h - ri(rng, 1, 3), b = h + ri(rng, 2, 5);
            return h - a >= b - h || !c[1] ? null : { clue: `Find the range of $${F(c)}$ for the domain $${a} \\le x \\le ${b}$.`, ...tex(`${k} \\le y \\le ${at(c, b)}`), worked: `The vertex is at $x = ${h}$, inside the domain: $f(${h}) = ${k}$\nEnds: $f(${a}) = ${at(c, a)}$ and $f(${b}) = ${at(c, b)}$\nThe least value is $${k}$ and the greatest is $${at(c, b)}$` };
        },
        function twoConditions(rng) {
            const a = -ri(rng, 1, 5), b = ri(rng, 1, 6);
            return { clue: `State the domain of $f(x) = \\frac{\\sqrt{${lin(1, -a)}}}{${lin(1, -b)}}$.`, ...tex(`x \\ge ${a},\\ x \\ne ${b}`), worked: `The square root needs $${lin(1, -a)} \\ge 0$, so $x \\ge ${a}$\nThe denominator can't be $0$, so $x \\ne ${b}$\nBoth must hold` };
        },
        function whichInput(rng) {
            const m = ri(rng, 2, 5), c = signed(rng, 1, 6), x = signed(rng, 1, 5), k = m * (m * x + c) + c;
            return { clue: `If $f(x) = ${lin(m, c)}$, solve $f(f(x)) = ${k}$.`, ...roots([x]), worked: `$f(f(x)) = ${m}(${lin(m, c)})${c < 0 ? ` - ${-c}` : ` + ${c}`} = ${lin(m * m, m * c + c)}$\n$${lin(m * m, m * c + c)} = ${k}$\n$${m * m}x = ${k - m * c - c}$, so $x = ${x}$` };
        },
    ],
};

// ── Linear functions and inequalities ───────────────────────────────────────────
const general = (a, b, c) => { const g = gcd(gcd(a, b), c) * (a < 0 || (a === 0 && b < 0) ? -1 : 1); return `${join(coef(a / g, 'x'), coef(b / g, 'y'), c / g || '')} = 0`; };
const SIGNS = [['<', '>'], ['>', '<'], ['\\le', '\\ge'], ['\\ge', '\\le']];
export const LINES = {
    Easy: [
        function pointGradient(rng) {
            const m = signed(rng, 1, 5), x = signed(rng, 1, 5), y = signed(rng, 1, 7);
            return { clue: `Find the equation of the line through ${pt(x, y)} with a gradient of $${m}$, in the form $y = mx + c$.`, ...tex(`y = ${lin(m, y - m * x)}`), worked: `$y ${y < 0 ? '+' : '-'} ${Math.abs(y)} = ${m === 1 ? '' : m === -1 ? '-' : m}(x ${x < 0 ? '+' : '-'} ${Math.abs(x)})$, so $y = ${lin(m, y - m * x)}$` };
        },
        function interceptsOf(rng) {
            const a = ri(rng, 1, 6), b = ri(rng, 1, 6), k = a * b * rc(rng, [1, 2]), s = rng() < 0.5 ? 1 : -1;
            return gcd(a, b) > 1 || (a === 1 && b === 1) ? null : { clue: `Find the $x$-intercept and the $y$-intercept of $${join(coef(a, 'x'), coef(s * b, 'y'))} = ${k}$.`, ...say(`$x = ${k / a}$, $y = ${s * k / b}$`), worked: `When $y = 0$, $${coef(a, 'x')} = ${k}$ and $x = ${k / a}$. When $x = 0$, $${coef(s * b, 'y')} = ${k}$ and $y = ${s * k / b}$` };
        },
        function solveInequality(rng) {
            const a = ri(rng, 2, 7), x = signed(rng, 1, 7), b = signed(rng, 1, 9), [s] = rc(rng, SIGNS);
            return { clue: `Solve $${lin(a, b)} ${s} ${a * x + b}$.`, ...tex(`x ${s} ${x}`), worked: `$${a}x ${s} ${a * x}$, then divide by $${a}$` };
        },
        function parallelGradient(rng) {
            const p = signed(rng, 1, 5), q = ri(rng, 2, 6), c = ri(rng, 1, 9), perp = rng() < 0.5;
            return gcd(p, q) > 1 ? null : { clue: `What is the gradient of a line ${perp ? 'perpendicular' : 'parallel'} to $y = ${ratio(p, q)}x + ${c}$?`, ...tex(perp ? ratio(-q, p) : ratio(p, q)), worked: perp ? `The gradients multiply to $-1$, so invert $${ratio(p, q)}$ and change its sign` : 'Parallel lines have the same gradient' };
        },
        function gradientTwoPoints(rng) {
            const x1 = signed(rng, 1, 5), y1 = signed(rng, 1, 6), dx = ri(rng, 1, 6), dy = signed(rng, 1, 8);
            return { clue: `Find the gradient of the line through ${pt(x1, y1)} and ${pt(x1 + dx, y1 + dy)}.`, ...tex(ratio(dy, dx)), worked: `$m = \\frac{${y1 + dy} - ${br(y1)}}{${x1 + dx} - ${br(x1)}} = ${ratio(dy, dx)}$` };
        },
        function toGeneral(rng) {
            const q = ri(rng, 2, 6), p = signed(rng, 1, 5), c = signed(rng, 1, 6);
            return gcd(p, q) > 1 ? null : { clue: `Write $y = ${join(coef([p, q], 'x'), c)}$ in general form, $ax + by + c = 0$, with whole numbers.`, ...tex(general(p, -q, c * q)), worked: `Multiply every term by $${q}$: $${q}y = ${lin(p, c * q)}$. Then take all the terms to one side` };
        },
    ],
    Medium: [
        function throughTwoPoints(rng) {
            const x1 = signed(rng, 1, 5), y1 = signed(rng, 1, 6), dx = ri(rng, 2, 5), dy = signed(rng, 1, 7), m = ratio(dy, dx);
            return gcd(dx, dy) > 1 ? null : { clue: `Find the equation of the line through ${pt(x1, y1)} and ${pt(x1 + dx, y1 + dy)}, in general form.`, ...tex(general(dy, -dx, dx * y1 - dy * x1)), worked: `$m = ${m}$, so $y ${y1 < 0 ? '+' : '-'} ${Math.abs(y1)} = ${m}(x ${x1 < 0 ? '+' : '-'} ${Math.abs(x1)})$. Multiply by $${dx}$: $${general(dy, -dx, dx * y1 - dy * x1)}$` };
        },
        function parallelLine(rng) {
            const a = ri(rng, 1, 5), b = signed(rng, 1, 5), c = ri(rng, 1, 9), x = signed(rng, 1, 4), y = signed(rng, 1, 4), k = -(a * x + b * y);
            return gcd(a, b) > 1 || k === c ? null : { clue: `Find the equation of the line parallel to $${general(a, b, c)}$ that passes through ${pt(x, y)}.`, ...tex(general(a, b, k)), worked: `A parallel line is $${join(coef(a, 'x'), coef(b, 'y'), 'k')} = 0$. At ${pt(x, y)}: $${a} \\times ${br(x)} + ${br(b)} \\times ${br(y)} + k = 0$, so $k = ${k}$` };
        },
        function perpendicularLine(rng) {
            const m = signed(rng, 2, 5), c = signed(rng, 1, 6), x = m * signed(rng, 1, 2), y = signed(rng, 1, 5), k = y + x / m;
            return { clue: `Find the equation of the line perpendicular to $y = ${lin(m, c)}$ that passes through ${pt(x, y)}.`, ...tex(`y = ${join(coef([-1, m], 'x'), k || '')}`), worked: `The gradient is $${ratio(-1, m)}$. $${y} = ${ratio(-1, m)} \\times ${br(x)} + c$, so $c = ${k}$` };
        },
        function flipSign(rng) {
            const a = ri(rng, 2, 6), x = signed(rng, 1, 7), b = ri(rng, 1, 12), [s, t] = rc(rng, SIGNS);
            return { clue: `Solve $${b} - ${a}x ${s} ${b - a * x}$.`, ...tex(`x ${t} ${x}`), worked: `$-${a}x ${s} ${-a * x}$. Dividing by $-${a}$ turns the inequality sign round` };
        },
        function bothSides(rng) {
            const a = ri(rng, 3, 8), c = ri(rng, 1, a - 2), x = signed(rng, 1, 6), b = signed(rng, 1, 9), d = a * x + b - c * x, [s] = rc(rng, SIGNS);
            return !d ? null : { clue: `Solve $${lin(a, b)} ${s} ${lin(c, d)}$.`, ...tex(`x ${s} ${x}`), worked: `$${a - c}x ${s} ${d - b}$, then divide by $${a - c}$` };
        },
        function doubleInequality(rng) {
            const a = ri(rng, 2, 5), p = ri(rng, -5, 1), q = ri(rng, p + 2, 7), b = signed(rng, 1, 7);
            return { clue: `Solve $${a * p + b} < ${lin(a, b)} \\le ${a * q + b}$.`, ...tex(`${p} < x \\le ${q}`), worked: `Subtract $${b}$ from every part: $${a * p} < ${a}x \\le ${a * q}$. Then divide every part by $${a}$`.replace(/Subtract \$-(\d+)\$ from/, 'Add $$$1$$ to') };
        },
    ],
    Hard: [
        function perpendicularBisector(rng) {
            const x1 = signed(rng, 1, 4), y1 = signed(rng, 1, 4), h = ri(rng, 1, 3), v = signed(rng, 1, 3), mx = x1 + h, my = y1 + v;
            return { clue: `Find the equation of the perpendicular bisector of the interval joining $A${pt(x1, y1).slice(1)} and $B${pt(x1 + 2 * h, y1 + 2 * v).slice(1)}.`, ...tex(general(h, v, -(h * mx + v * my))), worked: `Midpoint: $(${mx}, ${my})$\nGradient of $AB$ is $${ratio(v, h)}$, so the bisector has gradient $${ratio(-h, v)}$\n$y ${my < 0 ? '+' : '-'} ${Math.abs(my)} = ${ratio(-h, v) === '1' ? '' : ratio(-h, v) === '-1' ? '-' : ratio(-h, v)}(x ${mx < 0 ? '+' : '-'} ${Math.abs(mx)})$, or $${general(h, v, -(h * mx + v * my))}$`.replace(/([xy]) [+-] 0/g, '$1') };
        },
        function unknownParallel(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 2, 5), q = ri(rng, 2, 6), k = a * q / b, perp = rng() < 0.5, k2 = -b * q / a;
            if (a === b || !Number.isInteger(perp ? k2 : k)) return null;
            return { clue: `The lines $${a}x + ${b}y = ${ri(rng, 1, 9)}$ and $kx + ${q}y = ${ri(rng, 10, 19)}$ are ${perp ? 'perpendicular' : 'parallel'}. Find the value of $k$.`, ...amount(perp ? k2 : k), worked: `The gradients are $-\\frac{${a}}{${b}}$ and $-\\frac{k}{${q}}$\n${perp ? `Their product is $-1$: $\\frac{${a}k}{${b * q}} = -1$` : `They are equal: $\\frac{k}{${q}} = \\frac{${a}}{${b}}$`}\n$k = ${perp ? k2 : k}$` };
        },
        function triangleArea(rng) {
            const a = ri(rng, 1, 5), b = ri(rng, 1, 5), t = ri(rng, 1, 3), c = a * b * t, X = c / a, Y = c / b;
            return gcd(a, b) > 1 || X === Y ? null : { clue: `The line $${join(coef(a, 'x'), coef(b, 'y'))} = ${c}$ meets the axes at $P$ and $Q$. Find the area of triangle $OPQ$, where $O$ is the origin.`, ...amount(X * Y / 2, ' square units'), worked: `At $y = 0$, $x = ${X}$\nAt $x = 0$, $y = ${Y}$\nArea: $\\frac{1}{2} \\times ${X} \\times ${Y} = ${X * Y / 2}$` };
        },
        function fractionInequality(rng) {
            const a = ri(rng, 2, 5), b = ri(rng, 2, 5), x = signed(rng, 1, 4) * a * b, c = x / a - x / b, [s, t] = rc(rng, SIGNS), pos = b > a;
            return a === b ? null : { clue: `Solve $\\frac{x}{${a}} - \\frac{x}{${b}} ${s} ${c}$.`, ...tex(`x ${pos ? s : t} ${x}`), worked: `Multiply by $${a * b}$: $${b}x - ${a}x ${s} ${c * a * b}$\n$${coef(b - a, 'x')} ${s} ${c * a * b}$\n$x ${pos ? s : t} ${x}$${pos ? '' : ', since dividing by a negative number turns the sign round'}` };
        },
        function collinear(rng) {
            const m = signed(rng, 1, 4), x1 = signed(rng, 1, 3), y1 = signed(rng, 1, 5), d = ri(rng, 1, 3), e = ri(rng, 1, 4) + d, k = y1 + m * e;
            return { clue: `The points ${pt(x1, y1)}, ${pt(x1 + d, y1 + m * d)} and $(${x1 + e}, k)$ lie on one line. Find $k$.`, ...amount(k), worked: `Gradient: $\\frac{${y1 + m * d} - ${br(y1)}}{${x1 + d} - ${br(x1)}} = ${m}$\n$\\frac{k - ${br(y1)}}{${x1 + e} - ${br(x1)}} = ${m}$\n$k = ${y1} + ${br(m)} \\times ${e} = ${k}$` };
        },
        function meetThenLine(rng) {
            const x = signed(rng, 1, 4), y = signed(rng, 1, 4), a = ri(rng, 1, 3), b = ri(rng, 1, 3), m = rc(rng, [2, 3, -2, -3]);
            return a === b ? null : { clue: `Find the equation of the line with a gradient of $${m}$ that passes through the point where $${join(coef(a, 'x'), 'y')} = ${a * x + y}$ and $${join(coef(b, 'x'), '-y')} = ${b * x - y}$ meet.`, ...tex(`y = ${lin(m, y - m * x)}`), worked: `Add the equations: $${a + b}x = ${(a + b) * x}$, so $x = ${x}$ and $y = ${y}$\n$y ${y < 0 ? '+' : '-'} ${Math.abs(y)} = ${m}(x ${x < 0 ? '+' : '-'} ${Math.abs(x)})$\n$y = ${lin(m, y - m * x)}$` };
        },
    ],
};
