// generators/topics/senior/adv12Integrals.js — Year 12 Advanced, Integral calculus (MAV-12-05).
//   Easy   — one standard integral, one area read from a shape
//   Medium — a linear inside, a constant to find, an area in two parts
//   Hard   — a derivative inside the integral, an area between curves, an unknown limit

import { mcq, rc, rcFresh, ri, round, gcd } from '../../genUtils.js';
import { amount, eq, onEdge, say, table } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { at, coef, factors, fr, ipoly, join, lin, num, over, poly, pow, put, tex, graphName } from '../../shared/calcTex.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const e = (t) => (t === 'x' ? 'e^x' : `e^{${t}}`);
const C = (t) => tex(`${t} + C`);
const INT = (rng) => rcFresh(rng, [(t) => `Find $\\int ${t} \\, dx$.`, (t) => `Find the indefinite integral $\\int ${t} \\, dx$.`, (t) => `Evaluate the indefinite integral $\\int ${t} \\, dx$.`], 'adv12 int ask');
/** a - b as it is written, without a pointless - 0. */
const less = (a, b) => (b === 0 ? String(a) : `${a} - ${br(b)}`);
const unit = ' square units';
const plane = (curves, x, y, more = {}) => ({ type: 'curves', essential: true, x, y, W: 176, H: 132, curves, ...more });
/** F(b) - F(a) for a polynomial with whole or fraction coefficients, as [p, q]. */
function definite(c, a, b) {
    let s = [0, 1];
    ipoly(c).forEach((k, i) => { if (!i) return; const [p, q] = Array.isArray(k) ? k : [k, 1]; s = fr(s[0] * q + p * (b ** i - a ** i) * s[1], s[1] * q); });
    return s;
}
const bar = (F, a, b) => `\\left[${F}\\right]_{${a}}^{${b}}`;

// ── Primitive functions and indefinite integrals ────────────────────────────────
export const PRIMITIVES = {
    Easy: [
        function polynomialInt(rng) {
            const c = [signed(rng, 1, 9), 2 * signed(rng, 1, 4), 3 * signed(rng, 1, 3)], F = ipoly(c);
            return { clue: INT(rng)(`(${poly(c)})`), ...C(poly(F)), worked: `Add $1$ to each index and divide by the new index: $${poly(F)} + C$` };
        },
        function powerInt(rng) {
            const p = ri(rng, 3, 9), k = rc(rng, [1, 2, 3]);
            return { clue: INT(rng)(coef(k, pow(p))), ...C(coef(fr(k, p + 1), pow(p + 1))), worked: `Add $1$ to the index: $${p} + 1 = ${p + 1}$. Then divide by $${p + 1}$: $${k} \\div ${p + 1} = ${ratio(k, p + 1)}$` };
        },
        function negativeInt(rng) {
            const p = ri(rng, 2, 5), k = ri(rng, 1, 4) * (p - 1);
            return { clue: INT(rng)(`\\frac{${k}}{x^${p}}`), ...C(`-\\frac{${k / (p - 1)}}{${pow(p - 1)}}`), worked: `Write it as $${coef(k, `x^{-${p}}`)}$. The new index is $-${p} + 1 = ${1 - p}$: $${k} \\div (${1 - p}) = ${-k / (p - 1)}$` };
        },
        function rootInt(rng) {
            const k = 3 * ri(rng, 1, 5);
            return { clue: INT(rng)(`${k}\\sqrt{x}`), ...C(`${2 * k / 3 }x^{\\frac{3}{2}}`), worked: `$\\sqrt{x} = x^{\\frac{1}{2}}$, and the new index is $\\frac{3}{2}$. $${k} \\div \\frac{3}{2} = ${2 * k / 3}$` };
        },
        function whichPrimitive(rng) {
            const k = ri(rng, 2, 5), p = ri(rng, 2, 4), c = signed(rng, 1, 9);
            return { ...mcq(rng, `Which function is a primitive of $${coef(k * (p + 1), pow(p))}$?`, [`$${coef(k, pow(p + 1))} ${c < 0 ? '-' : '+'} ${Math.abs(c)}$`, `$${coef(k * (p + 1) * p, pow(p - 1))}$`, `$${coef(k * (p + 1), pow(p + 1))}$`, `$${coef(k, pow(p))}$`]), worked: `Differentiate to check: $\\frac{d}{dx}(${coef(k, pow(p + 1))}) = ${coef(k * (p + 1), pow(p))}$, and a constant makes no difference` };
        },
    ],
    Medium: [
        function bracketInt(rng) {
            const a = ri(rng, 2, 5), b = signed(rng, 1, 7), n = ri(rng, 2, 7);
            return { clue: INT(rng)(`(${lin(a, b)})^${n}`), ...C(`\\frac{(${lin(a, b)})^${n + 1}}{${a * (n + 1)}}`), worked: `Divide by the new index, $${n + 1}$, and by the derivative of the inside, $${a}$: $${n + 1} \\times ${a} = ${a * (n + 1)}$` };
        },
        function findFunction(rng) {
            const c = [signed(rng, 1, 7), 2 * signed(rng, 1, 4), rc(rng, [0, 3, -3, 6])], F = ipoly(c), x = rc(rng, [1, 2, -1, 3]), K = signed(rng, 1, 9), y = at(F, x) + K, full = [K, ...F.slice(1)];
            return at(F, x) === 0 ? null : { clue: `$f'(x) = ${poly(c)}$ and $f(${x}) = ${y}$. Find $f(x)$.`, ...tex(`f(x) = ${poly(full)}`), worked: `$f(x) = ${poly(F)} + C$. At $x = ${x}$: $${at(F, x)} + C = ${y}$, so $C = ${K}$` };
        },
        function divideFirst(rng) {
            const a = 2 * ri(rng, 1, 4), b = signed(rng, 1, 8), c = ri(rng, 1, 6);
            return { clue: INT(rng)(`\\frac{${join(coef(a, 'x^3'), coef(b, 'x^2'), c)}}{x^2}`), ...C(join(coef(a / 2, 'x^2'), coef(b, 'x'), `-\\frac{${c}}{x}`)), worked: `Divide each term by $x^2$: $${join(coef(a, 'x'), b, coef(c, 'x^{-2}'))}$. Then integrate each term` };
        },
        function expandFirstInt(rng) {
            const a = signed(rng, 1, 6), b = signed(rng, 1, 6), c = [a * b, a + b, 1], F = ipoly(c);
            return { clue: INT(rng)(`(${lin(1, a)})(${lin(1, b)})`), ...C(poly(F)), worked: `Expand first: $${poly(c)}$. Then integrate each term` };
        },
        function rootLinear(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 1, 9);
            return { clue: INT(rng)(`\\frac{1}{\\sqrt{${lin(a, b)}}}`), ...C(`${a === 2 ? '' : a === 1 ? '2' : a % 2 === 0 ? `\\frac{1}{${a / 2}}` : `\\frac{2}{${a}}`}\\sqrt{${lin(a, b)}}`), worked: `Write it as $(${lin(a, b)})^{-\\frac{1}{2}}$. Divide by the new index, $\\frac{1}{2}$, and by $${a}$: $1 \\div \\left(\\frac{1}{2} \\times ${a}\\right) = ${ratio(2, a)}$` };
        },
    ],
    Hard: [
        function reverseChain(rng) {
            const a = signed(rng, 1, 7), n = ri(rng, 2, 6), k = rc(rng, [1, 2, 3]), p = rc(rng, [2, 3]), g = pow(p - 1), u = join(pow(p), a), top = k * p;
            return { clue: INT(rng)(`${coef(top, g)}(${u})^${n}`), ...C(over(k === 1 ? `(${u})^${n + 1}` : `${k}(${u})^${n + 1}`, n + 1)), worked: `The derivative of $${u}$ is $${coef(p, g)}$, and $${coef(top, g)}$ is $${k}$ times this\nUse $\\int f'(x)[f(x)]^n \\, dx = \\frac{[f(x)]^{n + 1}}{n + 1} + C$ with $n = ${n}$\nThe new index is $${n + 1}$, with $${k}$ in front` };
        },
        function diffThenInt(rng) {
            const a = ri(rng, 2, 5), b = signed(rng, 1, 5), n = ri(rng, 3, 6), m = rc(rng, [2, 3, 4]);
            return { clue: `Differentiate $(x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)})^${n}$. Hence find $\\int ${coef(a === m ? m + 1 : a, 'x')}(x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)})^${n - 1} \\, dx$.`, ...C(`${over(String((a === m ? m + 1 : a) / gcd(a === m ? m + 1 : a, 2 * n)), 2 * n / gcd(a === m ? m + 1 : a, 2 * n))}(x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)})^${n}`), worked: `The derivative is $${2 * n}x(x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)})^${n - 1}$\n$${a === m ? m + 1 : a}x$ is $${ratio(a === m ? m + 1 : a, 2 * n)}$ of $${2 * n}x$\nSo multiply $(x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)})^${n}$ by $${ratio(a === m ? m + 1 : a, 2 * n)}$` };
        },
        function twiceIntegrated(rng) {
            const a = 6 * ri(rng, 1, 3), b = 2 * signed(rng, 1, 4), m = signed(rng, 1, 6), k = signed(rng, 1, 7);
            return { clue: `$f''(x) = ${lin(a, b)}$, $f'(0) = ${m}$ and $f(0) = ${k}$. Find $f(x)$.`, ...tex(`f(x) = ${poly([k, m, b / 2, a / 6])}`), worked: `$f'(x) = ${poly([0, b, a / 2])} + C$, and $f'(0) = ${m}$ gives $C = ${m}$\n$f(x) = ${poly([0, m, b / 2, a / 6])} + D$\n$f(0) = ${k}$ gives $D = ${k}$` };
        },
        function curveThrough(rng) {
            const r = signed(rng, 1, 3), a = rc(rng, [2, 4, 6]), y = signed(rng, 1, 7);   // f' = a(x - r), min value y at x = r
            return { clue: `The gradient of a curve is $\\frac{dy}{dx} = ${lin(a, -a * r)}$, and the least value of $y$ is $${y}$. Find the equation of the curve.`, ...tex(`y = ${poly([y + a * r * r / 2, -a * r, a / 2])}`), worked: `$y = ${poly([0, -a * r, a / 2])} + C$\nThe least value is where $\\frac{dy}{dx} = 0$, at $x = ${r}$\n$${at([0, -a * r, a / 2], r)} + C = ${y}$, so $C = ${y + a * r * r / 2}$` };
        },
        function provePrimitive(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 6), n = ri(rng, 3, 7);
            return { clue: `Show by differentiating that $\\frac{(${lin(a, b)})^${n}}{${a * n}}$ is a primitive of $(${lin(a, b)})^${n - 1}$. Write down one other primitive.`, ...say(`For example, $\\frac{(${lin(a, b)})^${n}}{${a * n}} + 1$`), worked: `Chain rule: $\\frac{1}{${a * n}} \\times ${n}(${lin(a, b)})^${n - 1} \\times ${a}$\n$\\frac{${n} \\times ${a}}{${a * n}} = 1$, so this is $(${lin(a, b)})^${n - 1}$\nAdding any constant, such as $1$, gives another primitive` };
        },
    ],
};

// ── Definite integrals and the fundamental theorem ──────────────────────────────
export const DEFINITE = {
    Easy: [
        function simpleDefinite(rng) {
            const c = [signed(rng, 1, 6), 2 * signed(rng, 1, 4)], a = ri(rng, 0, 2), b = a + ri(rng, 1, 3), F = ipoly(c), v = definite(c, a, b);
            return !a ? null : { clue: `Evaluate $\\int_{${a}}^{${b}} (${poly(c)}) \\, dx$.`, ...tex(num(v)), worked: `$${bar(poly(F), a, b)}$: $${less(at(F, b), at(F, a))} = ${num(v)}$` };
        },
        function powerDefinite(rng) {
            const p = ri(rng, 2, 4), k = (p + 1) * ri(rng, 1, 3), b = ri(rng, 1, 3);
            return { clue: `Evaluate $\\int_0^{${b}} ${coef(k, pow(p))} \\, dx$.`, ...amount(k / (p + 1) * b ** (p + 1)), worked: `$${bar(coef(k / (p + 1), pow(p + 1)), 0, b)}$: $${k / (p + 1)} \\times ${b}^${p + 1} = ${k / (p + 1) * b ** (p + 1)}$` };
        },
        function triangleArea(rng) {
            const m = ri(rng, 1, 3), b = ri(rng, 2, 5);
            return m * b > 12 ? null : { clue: `Use the area of a triangle to evaluate $\\int_0^{${b}} ${coef(m, 'x')} \\, dx$.`, ...amount(m * b * b / 2), worked: `The triangle has base $${b}$ and height $${m} \\times ${b} = ${m * b}$: $\\frac{1}{2} \\times ${b} \\times ${m * b} = ${m * b * b / 2}$`, diagram: plane([{ f: 'poly', c: [0, m] }], [0, b + 1], [0, m * b + 2], { shade: [{ on: 0, x: [0, b] }] }) };
        },
        function propertiesEasy(rng) {
            const P = signed(rng, 2, 12), Q = signed(rng, 2, 12), a = ri(rng, 0, 2), b = a + ri(rng, 1, 3), c = b + ri(rng, 1, 4), t = ri(rng, 0, 2), k = ri(rng, 2, 5), f = (x, y, g = 'f(x)') => `\\int_{${x}}^{${y}} ${g} \\, dx`;
            return [{ clue: `$${f(a, b)} = ${P}$ and $${f(b, c)} = ${Q}$. Find $${f(a, c)}$.`, ...amount(P + Q), worked: `The two intervals join at $x = ${b}$: $${P} + ${br(Q)} = ${P + Q}$` }, { clue: `$${f(a, b)} = ${P}$. Find $${f(b, a)}$.`, ...amount(-P), worked: `Swapping the limits changes the sign: $${-P}$` }, { clue: `$${f(a, b)} = ${P}$. Find $${f(a, b, `${k}f(x)`)}$.`, ...amount(k * P), worked: `A constant comes outside: $${k} \\times ${br(P)} = ${k * P}$` }][t];
        },
        function semicircleArea(rng) {
            const r = ri(rng, 2, 9), q = rng() < 0.5;
            return { clue: `Use the area of a ${q ? 'quarter circle' : 'semicircle'} to find the exact value of $\\int_{${q ? 0 : -r}}^{${r}} \\sqrt{${r * r} - x^2} \\, dx$.`, ...tex(q ? (r * r % 4 ? `\\frac{${r * r}\\pi}{4}` : coef(r * r / 4, '\\pi')) : r * r % 2 ? `\\frac{${r * r}\\pi}{2}` : coef(r * r / 2, '\\pi')), worked: `The graph is the top half of a circle with radius $${r}$. Its area is $\\frac{1}{${q ? 4 : 2}} \\times \\pi \\times ${r}^2$, and $${r}^2 = ${r * r}$` };
        },
    ],
    Medium: [
        function quadraticDefinite(rng) {
            const c = [signed(rng, 1, 7), 2 * signed(rng, 1, 3), 3 * rc(rng, [1, 2, -1])], a = rc(rng, [-2, -1, 1]), b = a + ri(rng, 2, 3), F = ipoly(c), v = definite(c, a, b);
            return { clue: `Evaluate $\\int_{${a}}^{${b}} (${poly(c)}) \\, dx$.`, ...tex(num(v)), worked: `$${bar(poly(F), a, b)}$. At $x = ${b}$ it is $${at(F, b)}$, and at $x = ${a}$ it is $${at(F, a)}$: $${less(at(F, b), at(F, a))} = ${num(v)}$` };
        },
        function signedArea(rng) {
            const m = rc(rng, [1, 2]), z = ri(rng, 1, 3), b = z + ri(rng, 1, 4), up = m * (b - z) ** 2 / 2, dn = m * z * z / 2;
            return up === dn || b > 6 ? null : { clue: `Use the areas of the two triangles in the graph to evaluate $\\int_0^{${b}} (${lin(m, -m * z)}) \\, dx$.`, ...amount(up - dn), worked: `Above the axis: $\\frac{1}{2} \\times ${b - z} \\times ${m * (b - z)} = ${up}$. Below: $\\frac{1}{2} \\times ${z} \\times ${m * z} = ${dn}$. The part below counts as negative: $${up} - ${dn} = ${up - dn}$`, diagram: plane([{ f: 'poly', c: [-m * z, m] }], [0, b + 1], [-m * z - 1, m * (b - z) + 2], { shade: [{ on: 0, x: [0, b] }] }) };
        },
        function evenOdd(rng) {
            const a = ri(rng, 2, 6), P = ri(rng, 3, 20), even = rng() < 0.5;
            return { clue: `$f(x)$ is an ${even ? 'even' : 'odd'} function and $\\int_0^{${a}} f(x) \\, dx = ${P}$. Find $\\int_{-${a}}^{${a}} f(x) \\, dx$.`, ...amount(even ? 2 * P : 0), worked: even ? `The graph is symmetrical about the $y$-axis, so the two halves are equal: $2 \\times ${P} = ${2 * P}$` : `The part on the left has the same area with the opposite sign: $${P} - ${P} = 0$` };
        },
        function trapezoid(rng) {
            const h = rc(rng, [1, 2]), [name, f] = rcFresh(rng, [['x^2 + 1', (x) => x * x + 1], ['2^x', (x) => 2 ** x], ['\\sqrt{x}', Math.sqrt], ['\\frac{12}{x + 1}', (x) => 12 / (x + 1)]], 'adv12 trap'), xs = [0, h, 2 * h], ys = xs.map(x => round(f(x), 2)), v = h / 2 * (ys[0] + 2 * ys[1] + ys[2]), r = round(v, 2);
            return onEdge(v, 2) ? null : { clue: `Use the trapezoidal rule with the values in the table to estimate $\\int_0^{${2 * h}} ${name} \\, dx$.`, ...amount(r), worked: `$\\frac{${h}}{2} \\times (${ys[0]} + 2 \\times ${ys[1]} + ${ys[2]}) ${eq(v, r)} ${r}$`, diagram: table(['x', ...xs.map(String)], [['y', ...ys.map(String)]]) };
        },
        function changeFromRate(rng) {
            const a = 2 * ri(rng, 1, 5), b = ri(rng, 2, 12), t1 = ri(rng, 0, 2), t2 = t1 + ri(rng, 2, 4), [w, u, t] = rcFresh(rng, [['Water flows into a tank', 'litres', 'minutes'], ['A factory makes syrup', 'kilograms', 'hours'], ['Sand falls onto a pile', 'kilograms', 'seconds'], ['A pump moves oil', 'litres', 'seconds']], 'adv12 rate int'), v = definite([b, a], t1, t2)[0];
            return { clue: `${w} at a rate of $R = ${lin(a, b, 't')}$ ${u} per ${t.slice(0, -1)}. How much is added from $t = ${t1}$ to $t = ${t2}$ ${t}?`, ...amount(v, ` ${u}`), worked: `$\\int_{${t1}}^{${t2}} (${lin(a, b, 't')}) \\, dt$ is $${bar(poly([0, b, a / 2], 't'), t1, t2)}$: $${less(at([0, b, a / 2], t2), at([0, b, a / 2], t1))} = ${v}$` };
        },
    ],
    Hard: [
        function unknownLimit(rng) {
            const a = 2 * ri(rng, 1, 3), b = signed(rng, 1, 6), k = ri(rng, 2, 6), v = a / 2 * k * k + b * k, o = -(2 * b / a) - k;
            return v <= 0 || o > 0 || !Number.isInteger(o) || o === 0 ? null : { clue: `Find the positive value of $k$ for which $\\int_0^k (${lin(a, b)}) \\, dx = ${v}$.`, ...tex(`k = ${k}`), worked: `$${poly([0, b, a / 2], 'k')} = ${v}$\n$${coef(a / 2, factors(1, [k, o], 'k'))} = 0$\n$k = ${k}$ or $k = ${o}$, and $k$ is positive` };
        },
        function splitKnown(rng) {
            const P = ri(rng, 3, 15), c = ri(rng, 2, 7), a = ri(rng, 1, 3), b = a + ri(rng, 2, 5), k = ri(rng, 2, 4);
            return { clue: `$\\int_{${a}}^{${b}} f(x) \\, dx = ${P}$. Find $\\int_{${a}}^{${b}} [${k}f(x) - ${c}] \\, dx$.`, ...amount(k * P - c * (b - a)), worked: `Split it: $${k} \\times ${P} = ${k * P}$\n$\\int_{${a}}^{${b}} ${c} \\, dx$ is a rectangle: $${c} \\times (${b} - ${a}) = ${c * (b - a)}$\n$${k * P} - ${c * (b - a)} = ${k * P - c * (b - a)}$` };
        },
        function areaFunction(rng) {
            const c = [signed(rng, 1, 7), 2 * signed(rng, 1, 3), 3 * ri(rng, 1, 2)], a = ri(rng, 1, 3), F = ipoly(c);
            return { clue: `$A(x) = \\int_{${a}}^x (${poly(c, 't')}) \\, dt$. Find $A(x)$ and show that $A'(x) = ${poly(c)}$.`, ...tex(`A(x) = ${poly([-at(F, a), ...F.slice(1)])}`), worked: `A primitive is $${poly(F, 't')}$\nAt $t = ${a}$ it is $${at(F, a)}$, so $A(x) = ${poly([-at(F, a), ...F.slice(1)])}$\nDifferentiating gives back $${poly(c)}$` };
        },
        function absoluteInt(rng) {
            const z = ri(rng, 1, 4), b = z + ri(rng, 1, 5);
            return { clue: `Evaluate $\\int_0^{${b}} |x - ${z}| \\, dx$.`, ...amount((z * z + (b - z) ** 2) / 2), worked: `The graph is a V with its point at $(${z}, 0)$, so there are two triangles\nLeft: $\\frac{1}{2} \\times ${z} \\times ${z} = ${z * z / 2}$. Right: $\\frac{1}{2} \\times ${b - z} \\times ${b - z} = ${(b - z) ** 2 / 2}$\n$${z * z / 2} + ${(b - z) ** 2 / 2} = ${(z * z + (b - z) ** 2) / 2}$`, answerDiagram: plane([{ f: 'abs', h: z }], [0, b + 1], [0, Math.max(z, b - z) + 1], { shade: [{ on: 0, x: [0, b] }] }) };
        },
        function trapCompare(rng) {
            const k = ri(rng, 1, 3), b = 2 * ri(rng, 1, 2), f = (x) => k * x * x, T = b / 2 / 2 * (f(0) + 2 * f(b / 2) + f(b)), I = fr(k * b ** 3, 3);
            return { clue: `Estimate $\\int_0^{${b}} ${coef(k, 'x^2')} \\, dx$ with two trapeziums. Find the exact value, and explain which is greater.`, ...say(`Estimate $${T}$, exact $${num(I)}$: the estimate is greater`), worked: `$\\frac{${b / 2}}{2} \\times (${f(0)} + 2 \\times ${f(b / 2)} + ${f(b)}) = ${T}$\n$\\int_0^{${b}} ${coef(k, 'x^2')} \\, dx = ${num(I)}$\nThe curve is concave up, so each straight top of a trapezium lies above it` };
        },
    ],
};

// ── Exponential, reciprocal and trigonometric functions ─────────────────────────
const PR = { sin: ['\\cos', -1], cos: ['\\sin', 1], sec: ['\\tan', 1] };
const ft = (f) => (f === 'sec' ? '\\sec^2' : `\\${f}`);
const g = (f, u) => `${f}${/[+-]/.test(u.slice(1)) ? `(${u})` : ` ${u}`}`;
export const INT_MORE = {
    Easy: [
        function expInt(rng) {
            const a = signed(rng, 2, 7), k = a * ri(rng, 1, 5);
            return { clue: INT(rng)(coef(k, e(`${a}x`))), ...C(coef(k / a, e(`${a}x`))), worked: `Divide by the number in front of $x$: $${k} \\div ${br(a)} = ${k / a}$` };
        },
        function reciprocalInt(rng) {
            const k = signed(rng, 2, 9), c = signed(rng, 1, 7);
            return { clue: INT(rng)(`\\left(${over(String(k), 'x')} ${c < 0 ? '-' : '+'} ${Math.abs(c)}\\right)`), ...C(join(coef(k, '\\ln|x|'), coef(c, 'x'))), worked: `$\\int \\frac{1}{x} \\, dx = \\ln|x| + C$, and the constant $${c}$ gives $${coef(c, 'x')}$` };
        },
        function trigInt(rng) {
            const f = rc(rng, ['sin', 'cos', 'sec']), a = ri(rng, 1, 5), k = a * ri(rng, 1, 5), [p, s] = PR[f], u = coef(a, 'x');
            return { clue: INT(rng)(coef(k, `${ft(f)} ${u}`)), ...C(coef(s * k / a, `${p} ${u}`)), worked: `$\\int ${ft(f)} x \\, dx = ${s < 0 ? '-' : ''}${p} x + C$${a > 1 ? `. Divide by $${a}$: $${k} \\div ${a} = ${k / a}$` : ''}` };
        },
        function otherBaseInt(rng) {
            const a = ri(rng, 2, 9);
            return { clue: INT(rng)(`${a}^x`), ...C(`\\frac{${a}^x}{\\ln ${a}}`), worked: `The derivative of $${a}^x$ is $${a}^x\\ln ${a}$, so divide by $\\ln ${a}$` };
        },
        function expDefinite(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 3);
            return { clue: `Find the exact value of $\\int_0^{${b}} ${coef(a, e(coef(a, 'x')))} \\, dx$.`, ...tex(`${e(String(a * b)).replace('e^{1}', 'e')} - 1`), worked: `$${bar(e(coef(a, 'x')), 0, b)}$, and $e^0 = 1$` };
        },
    ],
    Medium: [
        function expLinear(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 7), k = rc(rng, [1, 2, 3, 5]), q = fr(k, a);
            return { clue: INT(rng)(coef(k, e(lin(a, b)))), ...C(coef(q, e(lin(a, b)))), worked: `Divide by the derivative of the index, $${a}$: $${k} \\div ${a} = ${num(q)}$` };
        },
        function lnLinearInt(rng) {
            const a = ri(rng, 2, 7), b = signed(rng, 1, 9), k = ri(rng, 1, 6), q = fr(k, a);
            return gcd(a, b) > 1 ? null : { clue: INT(rng)(`\\frac{${k}}{${lin(a, b)}}`), ...C(coef(q, `\\ln|${lin(a, b)}|`)), worked: `$\\int \\frac{1}{ax + b} \\, dx = \\frac{1}{a}\\ln|ax + b| + C$. $${k} \\div ${a} = ${num(q)}$` };
        },
        function trigLinear(rng) {
            const f = rc(rng, ['sin', 'cos', 'sec']), a = ri(rng, 2, 5), b = signed(rng, 1, 4), [p, s] = PR[f];
            return { clue: INT(rng)(g(ft(f), lin(a, b))), ...C(coef([s, a], g(p, lin(a, b)))), worked: `Integrate $${ft(f)}$ to get $${s < 0 ? '-' : ''}${p}$, then divide by the derivative of $${lin(a, b)}$, which is $${a}$` };
        },
        function lnForm(rng) {
            const c = ri(rng, 1, 9), k = ri(rng, 1, 4), p = rc(rng, [2, 2, 4]), top = coef(k * p, pow(p - 1)), u = `${pow(p)} + ${c}`;
            return { clue: INT(rng)(`\\frac{${top}}{${u}}`), ...C(coef(k, `\\ln(${u})`)), worked: `The derivative of $${u}$ is $${coef(p, pow(p - 1))}$, and the top is $${k}$ times this. Use $\\int \\frac{f'(x)}{f(x)} \\, dx = \\ln|f(x)| + C$` };
        },
        function trigDefinite(rng) {
            const [q, F, b, a, v, w] = rcFresh(rng, [['\\sin x', '-\\cos x', '\\frac{\\pi}{2}', 0, 1, '$0 + 1 = 1$'], ['\\cos x', '\\sin x', '\\frac{\\pi}{6}', 0, '\\frac{1}{2}', '$\\sin\\frac{\\pi}{6}$ is $\\frac{1}{2}$ and $\\sin 0 = 0$'], ['\\sec^2 x', '\\tan x', '\\frac{\\pi}{4}', 0, 1, '$\\tan\\frac{\\pi}{4} = 1$ and $\\tan 0 = 0$'], ['\\sin x', '-\\cos x', '\\pi', 0, 2, '$1 + 1 = 2$'], ['\\sec^2 x', '\\tan x', '\\frac{\\pi}{3}', 0, '\\sqrt{3}', '$\\tan\\frac{\\pi}{3}$ is $\\sqrt{3}$ and $\\tan 0 = 0$'], ['\\cos x', '\\sin x', '\\frac{\\pi}{2}', 0, 1, '$\\sin\\frac{\\pi}{2} = 1$ and $\\sin 0 = 0$'], ['\\sin 2x', '-\\frac{1}{2}\\cos 2x', '\\frac{\\pi}{4}', 0, '\\frac{1}{2}', '$0 + \\frac{1}{2} = \\frac{1}{2}$']], 'adv12 trig def');
            return { clue: `Find the exact value of $\\int_{${a}}^{${b}} ${q} \\, dx$.`, ...tex(String(v)), worked: `$${bar(F, a, b)}$: ${w}` };
        },
        function lnDefinite(rng) {
            const a = ri(rng, 1, 4), m = ri(rng, 2, 5), k = ri(rng, 1, 5), b = a * m;
            return { clue: `Find the exact value of $\\int_{${a}}^{${b}} \\frac{${k}}{x} \\, dx$ as a single logarithm term.`, ...tex(`${k === 1 ? '' : k}\\ln ${m}`), worked: `$${k === 1 ? '' : k}\\ln ${b} ${a === 1 ? '' : `- ${k === 1 ? '' : k}\\ln ${a}`}$${a === 1 ? ', since $\\ln 1 = 0$' : `, and $\\frac{${b}}{${a}} = ${m}$`}`.replace(/ \$/, '$') };
        },
    ],
    Hard: [
        function expChainInt(rng) {
            const p = rc(rng, [2, 3]), a = signed(rng, 1, 5), k = ri(rng, 2, 5), u = join(pow(p), a);
            return { clue: INT(rng)(`${coef(k * p, pow(p - 1))}e^{${u}}`), ...C(`${k}e^{${u}}`), worked: `The derivative of the index is $${coef(p, pow(p - 1))}$\n$${coef(k * p, pow(p - 1))}$ is $${k}$ times this\nUse $\\int f'(x)e^{f(x)} \\, dx = e^{f(x)} + C$, with $${k}$ in front` };
        },
        function trigChainInt(rng) {
            const f = rc(rng, ['sin', 'cos', 'sec']), c = signed(rng, 1, 6), k = ri(rng, 1, 4), [p, s] = PR[f], u = join('x^2', c);
            return { clue: INT(rng)(`${coef(2 * k, 'x')}${ft(f)}(${u})`), ...C(coef(k * s, `${p}(${u})`)), worked: `The derivative of $${u}$ is $2x$, and $${2 * k}x$ is $${k}$ times this\n$\\int ${ft(f)} x \\, dx = ${s < 0 ? '-' : ''}${p} x + C$\nSo the integral is $${coef(k * s, `${p}(${u})`)} + C$` };
        },
        function tanInt(rng) {
            const k = ri(rng, 2, 9), cot = rng() < 0.5;
            return { clue: `Write $\\${cot ? 'cot' : 'tan'} ${k}x$ as a fraction. Hence find $\\int \\${cot ? 'cot' : 'tan'} ${k}x \\, dx$.`, ...C(cot ? `\\frac{1}{${k}}\\ln|\\sin ${k}x|` : `-\\frac{1}{${k}}\\ln|\\cos ${k}x|`), worked: cot ? `$\\cot ${k}x = \\frac{\\cos ${k}x}{\\sin ${k}x}$\nThe derivative of $\\sin ${k}x$ is $${k}\\cos ${k}x$, so the top is $\\frac{1}{${k}}$ of it\nUse $\\int \\frac{f'(x)}{f(x)} \\, dx = \\ln|f(x)| + C$` : `$\\tan ${k}x = \\frac{\\sin ${k}x}{\\cos ${k}x}$\nThe derivative of $\\cos ${k}x$ is $-${k}\\sin ${k}x$, so the top is $-\\frac{1}{${k}}$ of it\nUse $\\int \\frac{f'(x)}{f(x)} \\, dx = \\ln|f(x)| + C$` };
        },
        function henceInt(rng) {
            const a = ri(rng, 2, 6), t = rng() < 0.5;
            return t ? { clue: `Differentiate $x\\ln x$. Hence find $\\int ${a}\\ln x \\, dx$.`, ...C(`${a}x\\ln x - ${a}x`), worked: `$\\frac{d}{dx}(x\\ln x)$ is $\\ln x + 1$\nSo $\\int \\ln x \\, dx$ is $x\\ln x - \\int 1 \\, dx$, which is $x\\ln x - x + C$\nMultiply by $${a}$` } : { clue: `Differentiate $xe^{${a}x}$. Hence find $\\int ${a}xe^{${a}x} \\, dx$.`, ...C(`xe^{${a}x} - \\frac{1}{${a}}e^{${a}x}`), worked: `$\\frac{d}{dx}(xe^{${a}x})$ is $e^{${a}x} + ${a}xe^{${a}x}$\nSo the integral of $${a}xe^{${a}x}$ is $xe^{${a}x} - \\int e^{${a}x} \\, dx$\n$\\int e^{${a}x} \\, dx = \\frac{1}{${a}}e^{${a}x} + C$` };
        },
        function expOverExp(rng) {
            const k = ri(rng, 1, 4), c = ri(rng, 1, 9), m = ri(rng, 1, 4), v = e(coef(k, 'x'));
            return { clue: INT(rng)(`\\frac{${coef(m * k, v)}}{${v} + ${c}}`), ...C(coef(m, `\\ln(${v} + ${c})`)), worked: `The derivative of $${v} + ${c}$ is $${coef(k, v)}$\nThe top is $${m}$ ${m === 1 ? 'time' : 'times'} this\n$${v} + ${c}$ is always positive, so no absolute value sign is needed` };
        },
        function findUpper(rng) {
            const k = ri(rng, 2, 9), a = ri(rng, 1, 3);
            return { clue: `Find $a$, where $a > ${a}$, if $\\int_{${a}}^a \\frac{1}{x} \\, dx = \\ln ${k}$.`, ...tex(`a = ${a * k}`), worked: `$\\ln a - \\ln ${a} = \\ln ${k}$\n$\\ln\\left(\\frac{a}{${a}}\\right) = \\ln ${k}$\n$a = ${a} \\times ${k} = ${a * k}$` };
        },
    ],
};

// ── Areas under and between curves ──────────────────────────────────────────────
export const AREAS = {
    Easy: [
        function areaAbove(rng) {
            const a = 3 * rc(rng, [1, 2]), c = ri(rng, 1, 4), b = ri(rng, 1, 2), F = [0, c, 0, a / 3], v = at(F, b);
            return { clue: `Find the area between $y = ${poly([c, 0, a])}$, the $x$-axis, $x = 0$ and $x = ${b}$.`, ...amount(v, unit), worked: `$\\int_0^{${b}} (${poly([c, 0, a])}) \\, dx$ is $${bar(poly(F), 0, b)}$: $${put(F, b).replace(/ \+ 0$/, '')} = ${v}$` };
        },
        function areaShaded(rng) {
            const z = ri(rng, 2, 4), k = rc(rng, [1, 2, 3, 6]), v = fr(k * z ** 3, 6);
            return { clue: `Find the shaded area under $y = ${poly([0, k * z, -k])}$.`, ...amountQ(v), worked: `The curve meets the axis at $0$ and $${z}$. $\\int_0^{${z}} (${poly([0, k * z, -k])}) \\, dx$ is $${bar(poly([0, 0, fr(k * z, 2), fr(-k, 3)]), 0, z)}$, which is $${num(v)}$`, diagram: plane([{ f: 'poly', c: [0, k * z, -k], label: graphName([0, k * z, -k]) }], [-1, z + 1], [-2, Math.ceil(k * z * z / 4) + 2], { shade: [{ on: 0, x: [0, z] }] }) };
        },
        function setUpIntegral(rng) {
            const a = ri(rng, 1, 3), b = a + ri(rng, 1, 4), [q] = rcFresh(rng, [['e^x'], ['\\sqrt{x}'], ['\\frac{1}{x}'], ['x^3'], ['\\ln(x + 1)']], 'adv12 set up');
            return { ...mcq(rng, `Which integral gives the area under $y = ${q}$ from $x = ${a}$ to $x = ${b}$?`, [`$\\int_{${a}}^{${b}} ${q} \\, dx$`, `$\\int_{${b}}^{${a}} ${q} \\, dx$`, `$\\int_0^{${b}} ${q} \\, dx$`, `$\\int_{${a}}^{${b}} ${q} \\, dy$`]), worked: `The curve is above the axis here. Go from the left end, $${a}$, to the right end, $${b}$` };
        },
        function expArea(rng) {
            const k = ri(rng, 1, 5), b = ri(rng, 2, 8);
            return { clue: `Find the exact area under $y = ${coef(k, 'e^x')}$ from $x = 0$ to $x = \\ln ${b}$.`, ...amount(k * (b - 1), unit), worked: `$${bar(coef(k, 'e^x'), 0, `\\ln ${b}`)}$, and $e^{\\ln ${b}} = ${b}$: $${k} \\times ${b} - ${k} \\times 1 = ${k * (b - 1)}$` };
        },
    ],
    Medium: [
        function areaBelow(rng) {
            const r = ri(rng, -3, 1), s = r + ri(rng, 2, 4), c = [r * s, -r - s, 1], v = fr((s - r) ** 3, 6);
            return { clue: `Find the area of the region enclosed by $y = ${poly(c)}$ and the $x$-axis.`, ...amountQ(v), worked: `$${factors(1, [r, s])} = 0$ at $x = ${r}$ and $x = ${s}$. $\\int_{${r}}^{${s}} (${poly(c)}) \\, dx$ is $-${num(v)}$. The region is below the axis, so the area is $${num(v)}$` };
        },
        function twoParts(rng) {
            const a = ri(rng, 1, 3), k = rc(rng, [4, 8]), v = k / 2 * a ** 4;   // y = kx^3 from -a to a
            return { clue: `Find the total area between $y = ${coef(k, 'x^3')}$ and the $x$-axis from $x = -${a}$ to $x = ${a}$.`, ...amount(v, unit), worked: `The curve is below the axis for $x < 0$ and above it for $x > 0$. By symmetry, the area is $2\\int_0^{${a}} ${coef(k, 'x^3')} \\, dx$: $2 \\times ${k / 4} \\times ${a}^4 = ${v}$` };
        },
        function lineAndParabola(rng) {
            const r = ri(rng, -3, -1), s = ri(rng, 1, 4), m = r + s, b = -r * s, v = fr((s - r) ** 3, 6);
            return !m || !b ? null : { clue: `Find the area enclosed by $y = x^2$ and $y = ${lin(m, b)}$.`, ...amountQ(v), worked: `They meet where $${poly([-b, -m, 1])} = 0$: $x = ${r}$ and $x = ${s}$. $\\int_{${r}}^{${s}} (${lin(m, b)} - x^2) \\, dx$, which is $${num(v)}$`, diagram: plane([{ f: 'poly', c: [0, 0, 1], label: 'y = x²' }, { f: 'poly', c: [b, m], color: 'm', label: graphName([b, m]) }], [Math.min(r, -1) - 1, s + 1], [-1, Math.max(r * r, s * s) + 2], { shade: [{ on: 0, and: 1, x: [r, s] }] }) };
        },
        function besideAxis(rng) {
            const p = rc(rng, [2, 3]), b = ri(rng, 1, 3), q = p === 2 ? [3 * b * b, b ** 3] : null;   // x = 3y^2
            return p === 2 ? { clue: `Find the area between the curve $x = 3y^2$, the $y$-axis and the lines $y = 0$ and $y = ${b}$.`, ...amount(q[1], unit), worked: `Integrate with respect to $y$: $\\int_0^{${b}} 3y^2 \\, dy$ is $${bar('y^3', 0, b)}$: $${b}^3 = ${b ** 3}$` } : { clue: `The region is bounded by $y = \\ln x$, the $y$-axis, $y = 0$ and $y = ${b}$. Find its exact area.`, answer: `e^${b}-1`, answerDisplay: `$${b === 1 ? 'e' : `e^${b}`} - 1$ square units`, worked: `Make $x$ the subject: $x = e^y$. $\\int_0^{${b}} e^y \\, dy$ is $${bar('e^y', 0, b)}$, and $e^0 = 1$` };
        },
        function trigArea(rng) {
            const k = ri(rng, 1, 7), f = rc(rng, ['sin', 'cos']), full = rng() < 0.5;
            return { clue: full ? `Find the total area between $y = ${coef(k, `\\${f} x`)}$ and the $x$-axis from $x = 0$ to $x = 2\\pi$.` : `Find the area of one arch of $y = ${coef(k, `\\${f} x`)}$ above the $x$-axis.`, ...amount(full ? 4 * k : 2 * k, unit), worked: full ? `The parts above and below are equal. Each arch has an area of $${2 * k}$, and together they make two whole arches: $2 \\times ${2 * k} = ${4 * k}$` : `For $\\sin x$, one arch is from $0$ to $\\pi$: $${k}[-\\cos \\pi + \\cos 0]$, and $${k} \\times (1 + 1) = ${2 * k}$${f === 'cos' ? '. The cosine arch is the same shape' : ''}` };
        },
    ],
    Hard: [
        function twoParabolas(rng) {
            const a = ri(rng, 1, 3), v = fr(8 * a ** 3, 3), h = ri(rng, 0, 4);   // y = x^2 + h and y = 2a^2 + h - x^2
            return { clue: `Find the area enclosed by $y = ${poly([h, 0, 1])}$ and $y = ${2 * a * a + h} - x^2$.`, ...amountQ(v), worked: `They meet where $2x^2 = ${2 * a * a}$, at $x = \\pm ${a}$\n$\\int_{-${a}}^{${a}} (${2 * a * a} - 2x^2) \\, dx$ is $2\\left[${2 * a * a}x - \\frac{2x^3}{3}\\right]_0^{${a}}$\nThis is $${num(v)}$`, answerDiagram: plane([{ f: 'poly', c: [h, 0, 1], label: graphName([h, 0, 1]) }, { f: 'poly', c: [2 * a * a + h, 0, -1], color: 'm', label: graphName([2 * a * a + h, 0, -1]) }], [-a - 1, a + 1], [Math.min(0, h - 1), 2 * a * a + h + 1], { shade: [{ on: 0, and: 1, x: [-a, a] }] }) };
        },
        function cubicTwoRegions(rng) {
            const a = ri(rng, 1, 3), k = rc(rng, [1, 2, 4]), V = fr(k * a ** 4, 2);
            return { clue: `Find the total area enclosed by $y = ${poly([0, -k * a * a, 0, k])}$ and the $x$-axis.`, ...amountQ(V), worked: `$${coef(k, 'x')}(x - ${a})(x + ${a}) = 0$ at $x = 0$ and $x = \\pm ${a}$\nThe two regions are equal, because the function is odd. One is $${num(fr(k * a ** 4, 4))}$\n$2 \\times ${num(fr(k * a ** 4, 4))} = ${num(V)}$`.replace('= 1(', '= (') };
        },
        function reflectedArea(rng) {
            const k = ri(rng, 2, 6);
            return { clue: `Use the reflection of $y = \\ln x$ in $y = x$ to find the exact value of $\\int_1^{${k}} \\ln x \\, dx$.`, ...tex(`${k}\\ln ${k} - ${k - 1}`), worked: `The rectangle from the origin to $(${k}, \\ln ${k})$ has area $${k}\\ln ${k}$\nThe part to the left of the curve is $\\int_0^{\\ln ${k}} e^y \\, dy$, and $${k} - 1 = ${k - 1}$\nTake it away: $${k}\\ln ${k} - ${k - 1}$` };
        },
        function halveArea(rng) {
            const b = 2 * ri(rng, 1, 5);
            return { clue: `The line $x = k$ divides the region under $y = ${coef(3, 'x^2')}$ from $x = 0$ to $x = ${b}$ into two equal areas. Find the exact value of $k$.`, ...tex(`k = \\sqrt[3]{${b ** 3 / 2}}`), worked: `Whole area: $${b}^3 = ${b ** 3}$\nArea up to $k$: $k^3$, which must be $${b ** 3} \\div 2 = ${b ** 3 / 2}$\n$k = \\sqrt[3]{${b ** 3 / 2}}$` };
        },
        function sinCosBetween(rng) {
            const k = ri(rng, 1, 6);
            return { clue: `Find the exact area between $y = ${coef(k, '\\sin x')}$ and $y = ${coef(k, '\\cos x')}$ from $x = \\frac{\\pi}{4}$ to $x = \\frac{5\\pi}{4}$.`, answer: `${2 * k}sqrt2`, answerDisplay: `$${2 * k}\\sqrt{2}$ square units`, worked: `Between these points $\\sin x > \\cos x$\n$${k}[-\\cos x - \\sin x]$ at $\\frac{5\\pi}{4}$ is $${coef(k, '\\sqrt{2}')}$, and at $\\frac{\\pi}{4}$ it is $-${coef(k, '\\sqrt{2}')}$\n$${coef(k, '\\sqrt{2}')} + ${coef(k, '\\sqrt{2}')} = ${2 * k}\\sqrt{2}$`, answerDiagram: plane([{ f: 'sin', a: k, label: 'sin' }, { f: 'cos', a: k, color: 'm', label: 'cos' }], [0, 6.3], [-k - 1, k + 1], { xPi: 4, shade: [{ on: 0, and: 1, x: [Math.PI / 4, 5 * Math.PI / 4] }], W: 200 }) };
        },
    ],
};
function amountQ(v) { return { answer: v[1] === 1 ? String(v[0]) : `${v[0]}/${v[1]}`, answerDisplay: `$${num(v)}$${unit}` }; }
