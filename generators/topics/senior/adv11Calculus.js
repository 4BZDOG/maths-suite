// generators/topics/senior/adv11Calculus.js — Year 11 Advanced, Introduction to differentiation (MAV-11-06).
//   Easy   — one rule, or a gradient read from a graph
//   Medium — a rule with a chain inside it, a tangent, the sign of a derivative
//   Hard   — first principles, rules together, an unknown found from a gradient

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say, table } from '../../shared/senior.js';
import { br, gcd, pt, ratio } from '../../shared/lineTex.js';
import { at, coef, dpoly, factor, factors, join, lin, num, over, pmul, poly, pow, put, roots, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const clean = (f) => (Array.isArray(f) ? (f[1] === 1 ? f[0] : f) : f);
/** Two ways to ask for a derivative of the same rule. */
export const DIFF = (rng) => rcFresh(rng, [(t) => `Differentiate $y = ${t}$.`, (t) => `Find $f'(x)$ if $f(x) = ${t}$.`, (t) => `Find $\\frac{dy}{dx}$ if $y = ${t}$.`, (t) => `Find the derivative of $${t}$.`], 'adv diff ask');
const plane = (curves, more = {}) => ({ type: 'curves', essential: true, x: [-5, 5], y: [-5, 5], xStep: 1, yStep: 1, W: 172, H: 146, curves, ...more });
const quad = (rng) => [signed(rng, 1, 7), signed(rng, 1, 6), rc(rng, [1, 2, 3, -1])];

// ── Rates of change and first principles ────────────────────────────────────────
const MOVES = ['A cyclist', 'A runner', 'A drone', 'A boat', 'A train', 'A toy car'];
export const PRINCIPLES = {
    Easy: [
        function averageRate(rng) {
            const c = quad(rng), a = ri(rng, 0, 3), b = a + ri(rng, 1, 3), m = (at(c, b) - at(c, a)) / (b - a);
            return !a || !at(c, a) ? null : { clue: `Find the average rate of change of $f(x) = ${poly(c)}$ from $x = ${a}$ to $x = ${b}$.`, ...amount(m), worked: `$f(${a}) = ${at(c, a)}$ and $f(${b}) = ${at(c, b)}$. $\\frac{${at(c, b)} - ${br(at(c, a))}}{${b} - ${a}} = ${m}$` };
        },
        function averageSpeed(rng) {
            const t1 = ri(rng, 1, 4), t2 = t1 + ri(rng, 2, 6), v = ri(rng, 3, 18), d1 = ri(rng, 4, 30);
            return { clue: `${rcFresh(rng, MOVES, 'adv move')} is $${d1}$ m from a marker after $${t1}$ s and $${d1 + v * (t2 - t1)}$ m from it after $${t2}$ s, moving away in a straight line. Find its average speed.`, ...amount(v, ' m/s'), worked: `$\\frac{${d1 + v * (t2 - t1)} - ${d1}}{${t2} - ${t1}} = ${v}$` };
        },
        function secantOrTangent(rng) {
            const i = ri(rng, 0, 1), t = [['average', 'the gradient of a secant'], ['instantaneous', 'the gradient of a tangent']][i], what = rcFresh(rng, ['speed of a car', 'rate of cooling of a drink', 'growth rate of a plant', 'flow rate of a tap'], 'adv sec');
            return { ...mcq(rng, `On a graph against time, what gives the ${t[0]} ${what}?`, [t[1], [t[1].includes('secant') ? 'the gradient of a tangent' : 'the gradient of a secant'][0], 'the height of the graph', 'the area under the graph'].map(s => s[0].toUpperCase() + s.slice(1))), worked: i ? 'A tangent touches the curve at one point, so its gradient is the rate at that moment' : 'A secant joins two points, so its gradient is the average rate between them' };
        },
        function estimateTangent(rng) {
            const a = rc(rng, [0.5, -0.5, 0.25]), x = a === 0.25 ? rc(rng, [-2, 2, 4]) : rc(rng, [-2, -1, 1, 2]), k = ri(rng, -2, 1), m = 2 * a * x, y = a * x * x + k;
            return Math.abs(y) > 4 || Math.abs(y - m * x) > 5 ? null : { clue: `The graph shows a curve and its tangent at $P$. Find the gradient of the curve at $P$.`, ...amount(m), worked: `The gradient of the curve is the gradient of the tangent: from $P$, $1$ across and $${Math.abs(m)}$ ${m > 0 ? 'up' : 'down'} gives $${m}$`, diagram: plane([{ f: 'poly', c: [k, 0, a] }], { tangents: [{ on: 0, x }], points: [{ on: 0, x, label: 'P' }] }) };
        },
        function betterEstimate(rng) {
            const t = ri(rng, 2, 6), h = rc(rng, [1, 0.5]);
            return { ...mcq(rng, `The average speed from $t = ${t}$ to $t = ${t + h}$ is used to estimate the speed at $t = ${t}$. Which interval would give a better estimate?`, [`$t = ${t}$ to $t = ${t + 0.01}$`, `$t = ${t}$ to $t = ${t + 2}$`, `$t = ${t + 1}$ to $t = ${t + 2}$`, `$t = 0$ to $t = ${t}$`]), worked: `The shorter the interval that starts at $t = ${t}$, the closer the secant is to the tangent` };
        },
    ],
    Medium: [
        function secantTable(rng) {
            const a = ri(rng, 1, 4), p = 2, hs = [0.1, 0.01, 0.001], v = hs.map(h => Math.round(((a + h) ** p - a ** p) / h * 1e6) / 1e6);
            return { clue: `The table shows the gradient of the secant of $y = x^2$ from $x = ${a}$ to $x = ${a} + h$. What is the gradient of the tangent at $x = ${a}$?`, ...amount(2 * a), worked: `As $h$ gets closer to $0$, the gradients $${v.join('$, $')}$ get closer to $${2 * a}$`, diagram: table(['h', ...hs.map(String)], [['Gradient', ...v.map(String)]]) };
        },
        function limitSimple(rng) {
            const r = signed(rng, 1, 6), s = signed(rng, 1, 6);
            return r === s ? null : { clue: `Find $\\lim_{x \\to ${r}} \\frac{${poly([r * s, -r - s, 1])}}{${lin(1, -r)}}$.`, ...amount(r - s), worked: `$\\frac{${factors(1, [r, s])}}{${lin(1, -r)}} = ${lin(1, -s)}$ for $x \\ne ${r}$. As $x \\to ${r}$, this approaches $${r - s}$` };
        },
        function principlesLinear(rng) {
            const m = signed(rng, 2, 9), c = signed(rng, 1, 9);
            return { clue: `Use first principles to differentiate $f(x) = ${lin(m, c)}$.`, ...tex(`f'(x) = ${m}`), worked: `$f(x + h) - f(x) = ${m}(x + h) - ${br(m)}x = ${coef(m, 'h')}$. Divide by $h$: $\\lim_{h \\to 0} ${br(m)} = ${m}$`.replace(/- (\d+)x =/, '- $1x =') };
        },
        function principlesSquare(rng) {
            const a = ri(rng, 1, 6);
            return { clue: `Use first principles to differentiate $f(x) = ${coef(a, 'x^2')}$.`, ...tex(`f'(x) = ${2 * a}x`), worked: `$f(x + h) - f(x) = ${join(coef(2 * a, 'xh'), coef(a, 'h^2'))}$. Divide by $h$: $${join(coef(2 * a, 'x'), coef(a, 'h'))}$. As $h \\to 0$, this approaches $${2 * a}x$` };
        },
        function tableSpeed(rng) {
            const a = rc(rng, [1, 2, 5]), t = ri(rng, 2, 4), ds = [0, 1, 2, 3, 4, 5].map(v => a * v * v), m = (ds[t + 1] - ds[t - 1]) / 2;
            return { clue: `The table shows the distance of a sled from its start. Estimate its speed at $t = ${t}$ using the times one second either side.`, ...amount(m, ' m/s'), worked: `$\\frac{${ds[t + 1]} - ${ds[t - 1]}}{${t + 1} - ${t - 1}} = ${m}$`, diagram: table(['t (s)', ...[0, 1, 2, 3, 4, 5].map(String)], [['Distance (m)', ...ds.map(String)]]) };
        },
    ],
    Hard: [
        function principlesQuadratic(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 7), rc(rng, [1, 2, 3, -1])], d = dpoly(c);
            return { clue: `Use first principles to find the derivative of $f(x) = ${poly(c)}$.`, ...tex(`f'(x) = ${poly(d)}`), worked: `$f(x + h) - f(x) = ${join(coef(2 * c[2], 'xh'), coef(c[2], 'h^2'), coef(c[1], 'h'))}$\nDivide by $h$: $${join(coef(2 * c[2], 'x'), coef(c[2], 'h'), c[1])}$\nAs $h \\to 0$, this approaches $${poly(d)}$` };
        },
        function principlesAtPoint(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 6), 1], a = ri(rng, 1, 5), m = 2 * a + c[1];
            return { clue: `Use first principles to find $f'(${a})$ for $f(x) = ${poly(c)}$.`, ...amount(m), worked: `$f(${a}) = ${at(c, a)}$ and $f(${a} + h) = ${join(at(c, a), coef(m, 'h'), 'h^2')}$\n$\\frac{f(${a} + h) - f(${a})}{h} = ${join(m, 'h')}$\nAs $h \\to 0$, this approaches $${m}$` };
        },
        function limitAsDerivative(rng) {
            const p = rc(rng, [3, 4, 5]), a = ri(rng, 1, 3), v = p * a ** (p - 1);
            return { clue: `Write $\\lim_{h \\to 0} \\frac{(${a} + h)^${p} - ${a ** p}}{h}$ as a derivative, and find its value.`, ...amount(v), worked: `It is $f'(${a})$ for $f(x) = x^${p}$, since $f(${a}) = ${a ** p}$\n$f'(x) = ${p}x^${p - 1}$\n$f'(${a}) = ${p} \\times ${a}^${p - 1} = ${v}$` };
        },
        function midInterval(rng) {
            const a = ri(rng, 1, 3), b = signed(rng, 1, 6), p = ri(rng, 0, 3), q = p + 2 * ri(rng, 1, 3), c = [0, b, a], m = a * (p + q) + b;
            return !p || !at(c, p) ? null : { clue: `For $f(x) = ${poly(c)}$, find the value of $x$ in $${p} < x < ${q}$ where the tangent is parallel to the secant from $x = ${p}$ to $x = ${q}$.`, ...tex(`x = ${(p + q) / 2}`), worked: `Secant: $\\frac{${at(c, q)} - ${br(at(c, p))}}{${q} - ${p}} = ${m}$\n$f'(x) = ${poly(dpoly(c))}$\n$${poly(dpoly(c))} = ${m}$, so $x = ${(p + q) / 2}$` };
        },
        function notDifferentiable(rng) {
            const h = signed(rng, 1, 5), m = ri(rng, 1, 4), t = m === 1 ? `|${lin(1, -h)}|` : `${m}|${lin(1, -h)}|`;
            return { clue: `Explain why $f(x) = ${t}$ has no derivative at $x = ${h}$, using the gradient on each side.`, ...say(`The gradient is $-${m}$ on the left and $${m}$ on the right`), worked: `For $x < ${h}$, $f(x) = -${m === 1 ? '' : m}(${lin(1, -h)})$, so the gradient is $-${m}$\nFor $x > ${h}$, the gradient is $${m}$\nThe secants from each side approach different values, so there is no tangent` };
        },
    ],
};

// ── Power, product, quotient and chain rules ────────────────────────────────────
/** The derivative of a term [coefficient, index]. */
const dTerm = ([c, p]) => { const [a, b] = Array.isArray(p) ? p : [p, 1], k = Array.isArray(c) ? [c[0] * a, c[1] * b] : [c * a, b]; return [clean([k[0] / gcd(k[0], k[1]), k[1] / gcd(k[0], k[1])]), b === 1 ? a - 1 : [a - b, b]]; };
/** Every derivative with negative and fractional indices is left in index form. */
export const RULES_D = {
    Easy: [
        function polynomial(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 9), signed(rng, 1, 6), rng() < 0.5 ? signed(rng, 1, 4) : 0];
            return { clue: DIFF(rng)(poly(c)), ...tex(poly(dpoly(c))), worked: `Use $\\frac{d}{dx}(x^n) = nx^{n - 1}$ on each term: $${poly(dpoly(c))}$` };
        },
        function highPower(rng) {
            const p = ri(rng, 4, 9), a = signed(rng, 1, 6);
            return { clue: DIFF(rng)(coef(a, pow(p))), ...tex(coef(a * p, pow(p - 1))), worked: `Multiply by the index, $${p}$, then take $1$ from it: $${coef(a * p, pow(p - 1))}$` };
        },
        function negativePower(rng) {
            const p = ri(rng, 1, 4), a = signed(rng, 1, 6);
            return { clue: DIFF(rng)(`${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${pow(p)}}`), ...tex(`${a > 0 ? '-' : ''}\\frac{${Math.abs(a) * p}}{x^${p + 1}}`), worked: `Write it as $${coef(a, `x^{-${p}}`)}$. The derivative is $${coef(-a * p, `x^{-${p + 1}}`)}$` };
        },
        function rootFunction(rng) {
            const a = 2 * ri(rng, 1, 6), k = rc(rng, [0, signed(rng, 1, 5)]);
            return { clue: DIFF(rng)(join(coef(a, '\\sqrt{x}'), coef(k, 'x'))), ...tex(join(`\\frac{${a / 2}}{\\sqrt{x}}`, k)), worked: `$\\sqrt{x} = x^{\\frac{1}{2}}$, and its derivative is $\\frac{1}{2}x^{-\\frac{1}{2}} = \\frac{1}{2\\sqrt{x}}$` };
        },
        function gradientAt(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 8), signed(rng, 1, 4)], d = dpoly(c), x = signed(rng, 1, 4);
            return { clue: `If $f(x) = ${poly(c)}$, find $f'(${x})$.`, ...amount(at(d, x)), worked: `$f'(x) = ${poly(d)}$. $f'(${x}) = ${put(d, x)} = ${at(d, x)}$` };
        },
        function chainLinear(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 7), p = ri(rng, 2, 6);
            return { clue: DIFF(rng)(`(${lin(a, b)})^${p}`), ...tex(`${a * p}(${lin(a, b)})${p > 2 ? `^${p - 1}` : ''}`), worked: `Chain rule: $${p}(${lin(a, b)})${p > 2 ? `^${p - 1}` : ''} \\times ${a}$` };
        },
    ],
    Medium: [
        function expandFirst(rng) {
            const a = signed(rng, 1, 5), b = signed(rng, 1, 6), c = ri(rng, 1, 4), e = pmul([0, c], pmul([a, 1], [b, 1])), q = rng() < 0.5;
            return q ? { clue: DIFF(rng)(`\\frac{${poly([0, a, 0, c])}}{x}`), ...tex(coef(2 * c, 'x')), worked: `Divide each term by $x$ first: $${join(coef(c, 'x^2'), a)}$. Then differentiate to get $${2 * c}x$` }
                : { clue: DIFF(rng)(`${coef(c, 'x')}(${lin(1, a)})(${lin(1, b)})`), ...tex(poly(dpoly(e))), worked: `Expand: $${poly(e)}$. Then differentiate each term: $${poly(dpoly(e))}$` };
        },
        function chainInner(rng) {
            const a = rc(rng, [1, 2, 3]), b = signed(rng, 1, 7), p = ri(rng, 3, 6);
            return { clue: DIFF(rng)(`(${poly([b, 0, a])})^${p}`), ...tex(`${2 * a * p}x(${poly([b, 0, a])})^${p - 1}`), worked: `Chain rule: $${p}(${poly([b, 0, a])})^${p - 1} \\times ${2 * a}x$` };
        },
        function productRule(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 6), p = rc(rng, [2, 3]), u = Array(p).fill(0).concat(1), v = [b, 0, a];
            const e = pmul(u, v);
            return { clue: `Use the product rule to differentiate $y = x^${p}(${poly(v)})$.`, ...tex(poly(dpoly(e))), worked: `$u = x^${p}$, $v = ${poly(v)}$, $u' = ${coef(p, pow(p - 1))}$, $v' = ${2 * a}x$. $uv' + vu' = x^${p} \\times ${2 * a}x + (${poly(v)}) \\times ${coef(p, pow(p - 1))} = ${poly(dpoly(e))}$` };
        },
        function quotientRule(rng) {
            const a = ri(rng, 1, 5), b = signed(rng, 1, 6), c = ri(rng, 1, 4), d = signed(rng, 1, 6), D = a * d - b * c;
            return !D || gcd(a, b) > 1 || gcd(c, d) > 1 ? null : { clue: `Use the quotient rule to differentiate $y = \\frac{${lin(a, b)}}{${lin(c, d)}}$.`, ...tex(over(String(D), `(${lin(c, d)})^2`)), worked: `$\\frac{vu' - uv'}{v^2} = \\frac{${a}(${lin(c, d)}) - ${c}(${lin(a, b)})}{(${lin(c, d)})^2} = ${over(String(D), `(${lin(c, d)})^2`)}$`.replace(/([ {])1\(/g, '$1(') };
        },
        function rootOfInner(rng) {
            const a = 2 * ri(rng, 1, 4), b = ri(rng, 1, 9), sq = rng() < 0.5;
            return { clue: DIFF(rng)(`\\sqrt{${sq ? poly([b, 0, 1]) : lin(a, b)}}`), ...tex(sq ? `\\frac{x}{\\sqrt{${poly([b, 0, 1])}}}` : `\\frac{${a / 2}}{\\sqrt{${lin(a, b)}}}`), worked: `Write it as $(${sq ? poly([b, 0, 1]) : lin(a, b)})^{\\frac{1}{2}}$. Chain rule: $\\frac{1}{2}(${sq ? poly([b, 0, 1]) : lin(a, b)})^{-\\frac{1}{2}} \\times ${sq ? '2x' : a}$` };
        },
        function fractionalPower(rng) {
            const t = [[signed(rng, 1, 3) * 2, rc(rng, [[3, 2], [5, 2], [1, 2]])], [signed(rng, 1, 5), -ri(rng, 1, 2)]], d = t.map(dTerm);
            return { clue: DIFF(rng)(`${join(...t.map(([c, p]) => coef(c, pow(p))))}`), ...tex(join(...d.map(([c, p]) => coef(c, pow(p))))), worked: `The power rule holds for every index. ${t.map(([c, p], i) => `$${num(p)} \\times ${br(c)} = ${num(d[i][0])}$`).join(' and ')}, and each index falls by $1$` };
        },
    ],
    Hard: [
        function productChain(rng) {
            const a = ri(rng, 1, 3), b = signed(rng, 1, 5), p = ri(rng, 3, 5), q = rc(rng, [1, 2]);
            // x^q (ax+b)^p  → x^(q-1)(ax+b)^(p-1)(q(ax+b) + apx)
            if (gcd(a, b) > 1) return null;
            const inner = lin(a * (q + p), q * b), g = gcd(a * (q + p), q * b), t = `${g > 1 ? g : ''}${q > 1 ? 'x' : ''}(${lin(a, b)})^${p - 1}(${lin(a * (q + p) / g, q * b / g)})`;
            return { clue: `Differentiate $y = ${pow(q)}(${lin(a, b)})^${p}$ and factorise the answer.`, ...tex(t), worked: `$u = ${pow(q)}$ and $v = (${lin(a, b)})^${p}$, so $v' = ${a * p}(${lin(a, b)})^${p - 1}$\n$y' = ${join(coef(a * p, `${pow(q)}(${lin(a, b)})^${p - 1}`), coef(q, `${q > 1 ? 'x' : ''}(${lin(a, b)})^${p}`))}$\nTake out $${q > 1 ? 'x' : ''}(${lin(a, b)})^${p - 1}$: the other factor is $${inner}$${g > 1 ? `, or $${g}(${lin(a * (q + p) / g, q * b / g)})$` : ''}` };
        },
        function quotientSquare(rng) {
            const a = ri(rng, 1, 5), b = ri(rng, 1, 9);
            return { clue: `Differentiate $y = \\frac{${coef(a, 'x')}}{x^2 + ${b}}$ and find where the derivative is $0$.`, ...say(`$\\frac{${a * b} - ${coef(a, 'x^2')}}{(x^2 + ${b})^2}$, $x = \\pm ${Number.isInteger(Math.sqrt(b)) ? Math.sqrt(b) : `\\sqrt{${b}}`}$`), worked: `$\\frac{${a}(x^2 + ${b}) - ${coef(a, 'x')} \\times 2x}{(x^2 + ${b})^2}$\n$= \\frac{${a * b} - ${coef(a, 'x^2')}}{(x^2 + ${b})^2}$\nThe top is $0$ when $x^2 = ${b}$, so $x = \\pm ${Number.isInteger(Math.sqrt(b)) ? Math.sqrt(b) : `\\sqrt{${b}}`}$` };
        },
        function productRoot(rng) {
            const b = ri(rng, 1, 9), a = rc(rng, [1, 2]);
            return { clue: `Show that the derivative of $y = x\\sqrt{${lin(a, b)}}$ can be written as a single fraction, and find it.`, ...tex(a % 2 ? `\\frac{${lin(3 * a, 2 * b)}}{2\\sqrt{${lin(a, b)}}}` : `\\frac{${lin(3 * a / 2, b)}}{\\sqrt{${lin(a, b)}}}`), worked: `$u = x$, $v = (${lin(a, b)})^{\\frac{1}{2}}$ and $v' = \\frac{${a}}{2\\sqrt{${lin(a, b)}}}$\n$y' = \\frac{${coef(a, 'x')}}{2\\sqrt{${lin(a, b)}}} + \\sqrt{${lin(a, b)}}$\n$y' = \\frac{${coef(a, 'x')} + 2(${lin(a, b)})}{2\\sqrt{${lin(a, b)}}} = \\frac{${lin(3 * a, 2 * b)}}{2\\sqrt{${lin(a, b)}}}${a % 2 ? '' : ` = \\frac{${lin(3 * a / 2, b)}}{\\sqrt{${lin(a, b)}}}`}$` };
        },
        function unknownPower(rng) {
            const p = ri(rng, 2, 5), a = ri(rng, 1, 5), x = rc(rng, [1, -1, 2]), d = a * p * x ** (p - 1);
            return { clue: `$f(x) = ${coef(a, 'x^n')}$, where $n$ is a positive integer, and $f'(1) = ${a * p}$. Find $n$ and $f'(${x === 1 ? 3 : x})$.`, ...say(`$n = ${p}$, $${x === 1 ? a * p * 3 ** (p - 1) : d}$`), worked: `$f'(x) = ${a === 1 ? '' : a}nx^{n - 1}$\n$f'(1) = ${a === 1 ? '' : a}n = ${a * p}$, so $n = ${p}$\n$f'(${x === 1 ? 3 : x}) = ${a * p} \\times ${br(x === 1 ? 3 : x)}^{${p - 1}} = ${x === 1 ? a * p * 3 ** (p - 1) : d}$` };
        },
        function valuesOnly(rng) {
            const f = signed(rng, 1, 5), df = signed(rng, 1, 5), g = signed(rng, 1, 5), dg = signed(rng, 1, 5), a = ri(rng, 1, 4), prod = rng() < 0.6, N = df * g - f * dg;
            return { clue: `$f(${a}) = ${f}$, $f'(${a}) = ${df}$, $g(${a}) = ${g}$ and $g'(${a}) = ${dg}$. If $h(x) = ${prod ? 'f(x)g(x)' : '\\frac{f(x)}{g(x)}'}$, find $h'(${a})$.`, ...tex(prod ? String(f * dg + g * df) : num([N, g * g])), worked: prod ? `$h'(x) = f(x)g'(x) + g(x)f'(x)$\n$h'(${a}) = ${br(f)} \\times ${br(dg)} + ${br(g)} \\times ${br(df)}$\n$h'(${a}) = ${f * dg + g * df}$` : `$h'(x) = \\frac{g(x)f'(x) - f(x)g'(x)}{[g(x)]^2}$\n$h'(${a}) = \\frac{${br(g)} \\times ${br(df)} - ${br(f)} \\times ${br(dg)}}{${br(g)}^2}$\n$h'(${a}) = ${num([N, g * g])}$` };
        },
    ],
};

// ── Tangents and normals ────────────────────────────────────────────────────────
const lineAt = (m, x, y) => `y = ${Array.isArray(m) ? join(coef(m, 'x'), num([y * m[1] - m[0] * x, m[1]])) : lin(m, y - m * x)}`;
export const TANGENTS = {
    Easy: [
        function gradientOfTangent(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 6), signed(rng, 1, 3)], x = signed(rng, 1, 3), d = dpoly(c);
            return { clue: `Find the gradient of the tangent to $y = ${poly(c)}$ at $x = ${x}$.`, ...amount(at(d, x)), worked: `$\\frac{dy}{dx} = ${poly(d)}$. At $x = ${x}$: $${put(d, x)} = ${at(d, x)}$` };
        },
        function gradientOfNormal(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 6), signed(rng, 1, 3)], x = signed(rng, 1, 3), d = dpoly(c), m = at(d, x);
            return !m ? null : { clue: `Find the gradient of the normal to $y = ${poly(c)}$ at $x = ${x}$.`, ...tex(ratio(-1, m)), worked: `$\\frac{dy}{dx} = ${poly(d)}$, which is $${m}$ at $x = ${x}$. The normal is perpendicular, so its gradient is $${ratio(-1, m)}$` };
        },
        function inclination(rng) {
            const [m, d] = rcFresh(rng, [['1', 45], ['\\sqrt{3}', 60], ['\\frac{1}{\\sqrt{3}}', 30], ['-1', 135], ['-\\sqrt{3}', 120], ['-\\frac{1}{\\sqrt{3}}', 150], ['0', 0]], 'adv incl'), up = rng() < 0.5;
            return up ? { clue: `A line has a gradient of $${m}$. What angle does it make with the positive direction of the $x$-axis?`, ...tex(`${d}^\\circ`), worked: `$\\tan\\theta = m = ${m}$, so $\\theta = ${d}^\\circ$` } : { clue: `A tangent makes an angle of $${d}^\\circ$ with the positive direction of the $x$-axis. Find its gradient.`, ...tex(m), worked: `$m = \\tan ${d}^\\circ$, which is $${m}$` };
        },
        function pointWithGradient(rng) {
            const a = rc(rng, [1, 2, 3, -1]), x = signed(rng, 1, 4), b = signed(rng, 1, 7), c = [signed(rng, 1, 7), b, a], m = 2 * a * x + b;
            return { clue: `At what value of $x$ does $y = ${poly(c)}$ have a gradient of $${m}$?`, ...tex(`x = ${x}`), worked: `$${poly(dpoly(c))} = ${m}$, so $${2 * a}x = ${m - b}$ and $x = ${x}$` };
        },
        function tangentGiven(rng) {
            const m = signed(rng, 1, 6), x = signed(rng, 1, 5), y = signed(rng, 1, 8);
            return { clue: `$f(${x}) = ${y}$ and $f'(${x}) = ${m}$. Write the equation of the tangent to $y = f(x)$ at $x = ${x}$.`, ...tex(lineAt(m, x, y)), worked: `The tangent passes through ${pt(x, y)} with gradient $${m}$: $${y} = ${br(m)} \\times ${br(x)} + c$, so $c = ${y - m * x}$` };
        },
    ],
    Medium: [
        function tangentEquation(rng) {
            const cubic = rng() < 0.4, c = cubic ? [signed(rng, 1, 5), signed(rng, 1, 5), 0, 1] : [signed(rng, 1, 7), signed(rng, 1, 6), rc(rng, [1, 2, -1])], x = signed(rng, 1, 3), y = at(c, x), m = at(dpoly(c), x);
            return !m || !y ? null : { clue: `Find the equation of the tangent to $y = ${poly(c)}$ at the point where $x = ${x}$.`, ...tex(lineAt(m, x, y)), worked: `At $x = ${x}$, $y = ${y}$. $\\frac{dy}{dx} = ${poly(dpoly(c))} $, which is $${m}$ there. $y ${y < 0 ? '+' : '-'} ${Math.abs(y)} = ${m === 1 ? '' : m === -1 ? '-' : m}(x ${x < 0 ? '+' : '-'} ${Math.abs(x)})$, so $${lineAt(m, x, y)}$`.replace(' $,', '$,') };
        },
        function normalEquation(rng) {
            const c = [signed(rng, 1, 7), signed(rng, 1, 5), rc(rng, [1, 2, -1])], x = signed(rng, 1, 3), y = at(c, x), m = at(dpoly(c), x), M = ratio(-1, m);
            return !m || Math.abs(m) > 6 ? null : { clue: `Find the equation of the normal to $y = ${poly(c)}$ at ${pt(x, y)}.`, ...tex(lineAt([-Math.sign(m), Math.abs(m)], x, y)), worked: `$\\frac{dy}{dx} = ${poly(dpoly(c))}$, which is $${m}$ at $x = ${x}$, so the normal has gradient $${M}$. $${y} = ${M} \\times ${br(x)} + c$, so $c = ${num([y * m + x, m])}$` };
        },
        function horizontalTangents(rng) {
            const r = ri(rng, -3, 1), s = r + 2 * ri(rng, 1, 3), c = [signed(rng, 1, 5), 3 * r * s, -3 * (r + s) / 2, 1];
            return !c[1] && !c[2] ? null : { clue: `For what values of $x$ are the tangents to $y = ${poly(c)}$ horizontal?`, ...roots([r, s]), worked: `$\\frac{dy}{dx} = ${poly(dpoly(c))} = ${factors(3, [r, s])}$. This is $0$ at $x = ${r}$ and $x = ${s}$` };
        },
        function parallelTo(rng) {
            const a = rc(rng, [1, 2]), x = signed(rng, 1, 4), b = signed(rng, 1, 5), c = [signed(rng, 1, 6), b, a], m = 2 * a * x + b;
            return !m ? null : { clue: `Find the point on $y = ${poly(c)}$ where the tangent is parallel to $y = ${lin(m, signed(rng, 1, 9))}$.`, answer: `(${x},${at(c, x)})`, answerDisplay: pt(x, at(c, x)), worked: `$${poly(dpoly(c))} = ${m}$, so $x = ${x}$. Then $y = ${put(c, x)} = ${at(c, x)}$` };
        },
        function tangentRoot(rng) {
            const k = ri(rng, 2, 9), a = 2 * k, x = k * k;
            return { clue: `Find the equation of the tangent to $y = ${a === 2 ? 2 : a}\\sqrt{x}$ at the point where $x = ${x}$.`, ...tex(`y = ${lin(1, x)}`), worked: `$\\frac{dy}{dx} = \\frac{${a / 2}}{\\sqrt{x}}$, which is $1$ at $x = ${x}$, and $y = ${a} \\times ${k} = ${a * k}$. $y - ${a * k} = x - ${x}$, so $y = ${lin(1, x)}$` };
        },
    ],
    Hard: [
        function findConstants(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 7), x = rc(rng, [1, 2, -1, -2]), y = a * x * x + b * x, m = 2 * a * x + b;
            return { clue: `The curve $y = ax^2 + bx$ passes through ${pt(x, y)}, where its gradient is $${m}$. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `On the curve: $${join(coef(x * x, 'a'), coef(x, 'b'))} = ${y}$\nGradient: $\\frac{dy}{dx} = 2ax + b$, so $${join(coef(2 * x, 'a'), 'b')} = ${m}$\nSolve the pair: $a = ${a}$ and $b = ${b}$` };
        },
        function tangentMeetsAgain(rng) {
            const p = signed(rng, 1, 3), b = signed(rng, 1, 5), c = [0, b, 0, 1], m = 3 * p * p + b, q = -2 * p;
            return { clue: `The tangent to $y = ${poly(c)}$ at $x = ${p}$ meets the curve again at $Q$. Find the coordinates of $Q$.`, answer: `(${q},${at(c, q)})`, answerDisplay: pt(q, at(c, q)), worked: `Gradient at $x = ${p}$: $${m}$. The tangent is $${lineAt(m, p, at(c, p))}$\n$${poly(c)} = ${lin(m, at(c, p) - m * p)}$ gives $${factors(1, [p, p, q])} = 0$\n$x = ${q}$, and $y = ${at(c, q)}$` };
        },
        function tangentFromOutside(rng) {
            const p = ri(rng, 1, 9), k = -p * p;
            return { clue: `Find the equations of the two tangents to $y = x^2$ that pass through $(0, ${k})$.`, ...tex(`y = \\pm ${2 * p}x - ${p * p}`), worked: `At $x = p$ the tangent is $y = 2px - p^2$\nIt passes through $(0, ${k})$, so $-p^2 = ${k}$\n$p = \\pm ${p}$, which gives $y = \\pm ${2 * p}x - ${p * p}$` };
        },
        function normalIntercepts(rng) {
            const x = ri(rng, 1, 3), b = ri(rng, 1, 5), m = 2 * x, y = x * x + b, c = y + 0.5;   // y = x^2 + b at x, normal -1/(2x)
            const X = m * c;
            return { clue: `The normal to $y = x^2 + ${b}$ at $x = ${x}$ meets the axes at $A$ and $B$. Find the area of triangle $OAB$.`, ...amount(0.5 * X * c, ' square units'), worked: `Gradient of the normal: $-\\frac{1}{${m}}$, through ${pt(x, y)}\n$y = -\\frac{1}{${m}}x + ${c}$, so it cuts the axes at $y = ${c}$ and $x = ${X}$\nArea: $\\frac{1}{2} \\times ${X} \\times ${c} = ${0.5 * X * c}$` };
        },
        function angleTangent(rng) {
            const [m, t, d] = rcFresh(rng, [[1, '1', 45], [-1, '-1', 135]], 'adv angtan'), a = ri(rng, 1, 4), x = ri(rng, -3, 3), b = m - 2 * a * x, k = signed(rng, 1, 6);
            return !b ? null : { clue: `Find the point on $y = ${poly([k, b, a])}$ where the tangent makes an angle of $${d}^\\circ$ with the positive direction of the $x$-axis.`, answer: `(${x},${at([k, b, a], x)})`, answerDisplay: pt(x, at([k, b, a], x)), worked: `The gradient is $\\tan ${d}^\\circ = ${t}$\n$${poly([b, 2 * a])} = ${m}$, so $x = ${x}$\n$y = ${put([k, b, a], x)} = ${at([k, b, a], x)}$` };
        },
    ],
};

// ── Stationary points and graphs of the derivative ──────────────────────────────
const cubicFrom = (r, s, k = 1, d = 0) => [d, 3 * k * r * s, -3 * k * (r + s) / 2, k];
export const SHAPES = {
    Easy: [
        function signMeans(rng) {
            const x = signed(rng, 1, 6), m = signed(rng, 1, 7), zero = rng() < 0.3;
            return { clue: `$f'(${x}) = ${zero ? 0 : m}$. Is $f(x)$ increasing, decreasing or stationary at $x = ${x}$?`, ...say(zero ? 'Stationary' : m > 0 ? 'Increasing' : 'Decreasing'), worked: zero ? 'The tangent is parallel to the $x$-axis' : `$f'(${x})$ is ${m > 0 ? 'positive' : 'negative'}, so the curve goes ${m > 0 ? 'up' : 'down'} from left to right there` };
        },
        function stationaryQuadratic(rng) {
            const h = signed(rng, 1, 5), a = rc(rng, [1, 2, -1]), k = signed(rng, 1, 8), c = [a * h * h + k, -2 * a * h, a];
            return { clue: `Use the derivative to find the stationary point of $y = ${poly(c)}$.`, answer: `(${h},${k})`, answerDisplay: pt(h, k), worked: `$${poly(dpoly(c))} = 0$, so $x = ${h}$. $y = ${put(c, h)} = ${k}$` };
        },
        function increasingFor(rng) {
            const h = signed(rng, 1, 6), a = rc(rng, [1, 2, -1]), c = [signed(rng, 1, 9), -2 * a * h, a], up = rng() < 0.5;
            return { clue: `For what values of $x$ is $y = ${poly(c)}$ ${up ? 'increasing' : 'decreasing'}?`, ...tex(`x ${up === a > 0 ? '>' : '<'} ${h}`), worked: `$${poly(dpoly(c))} ${up ? '>' : '<'} 0$ when $x ${up === a > 0 ? '>' : '<'} ${h}$` };
        },
        function readStationary(rng) {
            const r = ri(rng, -3, 0), s = r + 2 * ri(rng, 1, 2), k = rc(rng, [0.25, 0.5, -0.25]), c = cubicFrom(r, s, k, ri(rng, -1, 1));
            return Math.abs(at(c, r)) > 4.5 || Math.abs(at(c, s)) > 4.5 ? null : { clue: 'The graph shows $y = f(x)$. For what values of $x$ is $f\'(x) = 0$?', ...roots([r, s]), worked: `The tangent is horizontal at the two turning points, where $x = ${r}$ and $x = ${s}$`, diagram: plane([{ f: 'poly', c }], { points: [{ on: 0, find: 'stationary' }] }) };
        },
        function signFromGraph(rng) {
            const r = ri(rng, -3, 0), s = r + 2 * ri(rng, 1, 2), k = rc(rng, [0.25, 0.5, -0.25, -0.5]), c = cubicFrom(r, s, k, ri(rng, -1, 1)), pos = rng() < 0.5, mid = pos === k < 0;
            return Math.abs(at(c, r)) > 4.5 || Math.abs(at(c, s)) > 4.5 ? null : { clue: `The graph shows $y = f(x)$. For what values of $x$ is $f'(x) ${pos ? '>' : '<'} 0$?`, ...say(mid ? `$${r} < x < ${s}$` : `$x < ${r}$ or $x > ${s}$`), worked: `$f'(x)$ is ${pos ? 'positive where the curve rises' : 'negative where the curve falls'}, and the turning points are at $x = ${r}$ and $x = ${s}$`, diagram: plane([{ f: 'poly', c }], { points: [{ on: 0, find: 'stationary' }] }) };
        },
    ],
    Medium: [
        function stationaryCubic(rng) {
            const r = ri(rng, -3, 1), s = r + 2 * ri(rng, 1, 2), c = cubicFrom(r, s, 1, signed(rng, 1, 6));
            return !c[1] && !c[2] ? null : { clue: `Find the coordinates of the stationary points of $y = ${poly(c)}$.`, ...say(`${pt(r, at(c, r))} and ${pt(s, at(c, s))}`), worked: `$\\frac{dy}{dx} = ${poly(dpoly(c))} = ${factors(3, [r, s])}$, which is $0$ at $x = ${r}$ and $x = ${s}$. The heights are $${at(c, r)}$ and $${at(c, s)}$` };
        },
        function intervalCubic(rng) {
            const r = ri(rng, -4, 1), s = r + 2 * ri(rng, 1, 3), a = rc(rng, [1, 2, -1]), c = cubicFrom(r, s, a, signed(rng, 1, 9)), up = rng() < 0.5, mid = up === a < 0;
            return { clue: `For what values of $x$ is $f(x) = ${poly(c)}$ ${up ? 'increasing' : 'decreasing'}?`, ...say(mid ? `$${r} < x < ${s}$` : `$x < ${r}$ or $x > ${s}$`), worked: `$f'(x) = ${poly(dpoly(c))} = ${factors(3 * a, [r, s])}$. This is ${up ? 'positive' : 'negative'} ${mid ? `between $${r}$ and $${s}$` : `outside $${r}$ and $${s}$`}` };
        },
        function whichDerivative(rng) {
            const h = rc(rng, [-1, 1, 2, -2]), a = rc(rng, [0.5, -0.5]), g = (c, more = {}) => ({ type: 'curves', essential: true, x: [-5, 5], y: [-5, 5], xStep: 1, yStep: 1, W: 100, H: 72, numbers: false, grid: false, curves: [{ f: 'poly', c }], ...more }), o = fourChoices(rng, g([-2 * a * h, 2 * a]), [g([2 * a * h, -2 * a]), g([2 * a * h, 2 * a]), g([a * h * h - 1, -2 * a * h, a])]);
            return { clue: `$y = f(x)$ is a parabola that opens ${a > 0 ? 'up' : 'down'}, with its vertex ${h > 0 ? 'to the right' : 'to the left'} of the $y$-axis. Which sketch could show $y = f'(x)$?`, answer: o.answer, answerDisplay: o.answer, worked: `The derivative of a quadratic is a straight line with a ${a > 0 ? 'positive' : 'negative'} gradient. It is $0$ at the vertex, ${h > 0 ? 'to the right' : 'to the left'} of the $y$-axis`, diagram: o.diagram };
        },
        function readDerivativeGraph(rng) {
            const r = ri(rng, -4, 0), s = r + ri(rng, 2, 4), a = rc(rng, [0.5, 1, -0.5]), ask = rc(rng, ['stationary', 'increasing']), mid = a < 0;
            return Math.abs(a * ((s - r) / 2) ** 2) > 4.5 ? null : { clue: `The graph shows $y = f'(x)$, the derivative of $f(x)$. ${ask === 'stationary' ? 'For what values of $x$ is $f(x)$ stationary?' : 'For what values of $x$ is $f(x)$ increasing?'}`, ...(ask === 'stationary' ? roots([r, s]) : say(mid ? `$${r} < x < ${s}$` : `$x < ${r}$ or $x > ${s}$`)), worked: ask === 'stationary' ? `$f(x)$ is stationary where $f'(x) = 0$, at the $x$-intercepts $${r}$ and $${s}$` : `$f(x)$ increases where $f'(x) > 0$: the graph is above the axis ${mid ? `between $${r}$ and $${s}$` : `outside $${r}$ and $${s}$`}`, diagram: plane([{ f: 'zeros', a, z: [[r], [s]], label: "y = f'(x)" }]) };
        },
        function sketchDerivative(rng) {
            const h = ri(rng, -2, 2), k = ri(rng, -3, 3), a = rc(rng, [0.5, 1, -0.5]);
            return { clue: `The graph shows $y = f(x)$, a parabola with its vertex at ${pt(h, k)}. Sketch $y = f'(x)$ on the same axes.`, ...say(`A line of ${a > 0 ? 'positive' : 'negative'} gradient through ${pt(h, 0)}`), worked: `The gradient is $0$ at $x = ${h}$, ${a > 0 ? 'negative' : 'positive'} to the left of it and ${a > 0 ? 'positive' : 'negative'} to the right. A quadratic has a linear derivative`, diagram: plane([{ f: 'square', a, h, k }]), answerDiagram: plane([{ f: 'square', a, h, k }, { f: 'poly', c: [-2 * a * h, 2 * a], color: 'm', dash: true }]) };
        },
    ],
    Hard: [
        function unknownCubic(rng) {
            const r = ri(rng, -3, 1), s = r + 2 * ri(rng, 1, 2), c = cubicFrom(r, s, 1, 0);
            return !c[1] || !c[2] ? null : { clue: `$y = x^3 + ax^2 + bx$ has stationary points at $x = ${r}$ and $x = ${s}$. Find $a$ and $b$.`, ...say(`$a = ${c[2]}$, $b = ${c[1]}$`), worked: `$\\frac{dy}{dx} = 3x^2 + 2ax + b$, and it equals $${factors(3, [r, s])}$\n$${factors(3, [r, s])} = ${poly(dpoly(c))}$\n$2a = ${2 * c[2]}$ and $b = ${c[1]}$, so $a = ${c[2]}$` };
        },
        function neverStationary(rng) {
            const a = ri(rng, 1, 3), b = 2 * ri(rng, 1, 4), L = ratio(b * b, 3 * a);
            return { clue: `For what values of $k$ is $f(x) = ${poly([0, 0, b, a])} + kx$ increasing for all real $x$?`, ...tex(`k > ${L}`), worked: `$f'(x) = ${poly([0, 2 * b, 3 * a])} + k$ must always be positive\n$\\Delta = ${2 * b}^2 - 4 \\times ${3 * a} \\times k < 0$\n$${12 * a}k > ${4 * b * b}$, so $k > ${L}$` };
        },
        function horizontalInflection(rng) {
            const h = signed(rng, 1, 3), k = signed(rng, 1, 6), c = [k - h ** 3, 3 * h * h, -3 * h, 1];
            return { clue: `Show that $y = ${poly(c)}$ has only one stationary point, and that the curve never decreases.`, ...say(`Stationary only at ${pt(h, k)}`), worked: `$\\frac{dy}{dx} = ${poly(dpoly(c))} = 3${factor(h)}^2$\nThis is $0$ only at $x = ${h}$, where $y = ${k}$\nA square is never negative, so $\\frac{dy}{dx} \\ge 0$ for all $x$` };
        },
        function maxOnInterval(rng) {
            const r = ri(rng, -2, 0), s = r + 2, c = cubicFrom(r, s, 1, signed(rng, 1, 5)), b = s + ri(rng, 1, 2), vals = [[r - 1, at(c, r - 1)], [r, at(c, r)], [s, at(c, s)], [b, at(c, b)]], M = vals.reduce((p, q) => (q[1] > p[1] ? q : p));
            return vals.filter(v => v[1] === M[1]).length > 1 ? null : { clue: `Find the greatest value of $f(x) = ${poly(c)}$ for $${r - 1} \\le x \\le ${b}$.`, ...amount(M[1]), worked: `$f'(x) = ${factors(3, [r, s])}$, so the stationary points are at $x = ${r}$ and $x = ${s}$\nThere, $f(${r}) = ${vals[1][1]}$ and $f(${s}) = ${vals[2][1]}$. At the ends, $f(${r - 1}) = ${vals[0][1]}$ and $f(${b}) = ${vals[3][1]}$\nThe greatest is $${M[1]}$` };
        },
        function fromDerivativeRoots(rng) {
            const r = ri(rng, -4, -1), s = ri(rng, 1, 4), p = ri(rng, 1, 9), q = rc(rng, [r - 1, s + 1]);
            return { clue: `$f'(x) = ${factors(1, [r, s])}$ and $f(0) = ${p}$. Which is greater: $f(${r})$ or $f(${s})$? Is $f(x)$ increasing at $x = ${q}$?`, ...say(`$f(${r})$; yes`), worked: `$f'(x) < 0$ for $${r} < x < ${s}$, so $f(x)$ falls from $x = ${r}$ to $x = ${s}$\nSo $f(${r}) > f(${s})$\n$f'(${q}) = ${(q - r) * (q - s)}$, which is positive` };
        },
    ],
};

// ── Velocity and other rates ────────────────────────────────────────────────────
// [what, its letter, unit, the rate's unit]
const RATES = [['The volume of water in a tank', 'V', 'L', 'L/min', 'minutes'], ['The mass of a melting ice block', 'M', 'kg', 'kg/h', 'hours'], ['The population of a town', 'P', 'people', 'people per year', 'years'], ['The height of a plant', 'h', 'cm', 'cm/week', 'weeks'], ['The temperature of a kiln', 'T', '°C', '°C per hour', 'hours']];
export const MOTION = {
    Easy: [
        function velocityAt(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 9), ri(rng, 1, 5)], t = ri(rng, 1, 5), d = dpoly(c);
            return { clue: `A particle moves in a straight line with displacement $x = ${poly(c, 't')}$ metres after $t$ seconds. Find its velocity at $t = ${t}$.`, ...amount(at(d, t), ' m/s'), worked: `$\\frac{dx}{dt} = ${poly(d, 't')}$. At $t = ${t}$: $${put(d, t)} = ${at(d, t)}$` };
        },
        function speedOrVelocity(rng) {
            const v = -ri(rng, 2, 20);
            return { clue: `A particle has a velocity of $${v}$ m/s. What is its speed?`, ...amount(-v, ' m/s'), worked: `Speed is the size of the velocity, without its direction: $|${v}| = ${-v}$` };
        },
        function initialVelocity(rng) {
            const c = [signed(rng, 1, 9), signed(rng, 1, 12), signed(rng, 1, 4), 1], k = rng() < 0.5;
            return { clue: `The displacement of a particle is $x = ${poly(c, 't')}$ metres after $t$ seconds. Find its initial ${k ? 'velocity' : 'position'}.`, ...amount(k ? c[1] : c[0], k ? ' m/s' : ' m'), worked: k ? `$\\dot{x} = ${poly(dpoly(c), 't')}$, and at $t = 0$ this is $${c[1]}$` : `At $t = 0$, $x = ${c[0]}$` };
        },
        function interpretRate(rng) {
            const [w, L, , ru, tu] = rcFresh(rng, RATES, 'adv rate means'), t = ri(rng, 2, 9), v = signed(rng, 2, 15);
            return { clue: `${w} is $${L}(t)$ after $t$ ${tu}, and $${L}'(${t}) = ${v}$. What does this mean?`, ...say(`At $${t}$ ${tu} it is ${v > 0 ? 'increasing' : 'decreasing'} at $${Math.abs(v)}$ ${ru}`), worked: `The derivative is the instantaneous rate of change, and it is ${v > 0 ? 'positive' : 'negative'}` };
        },
        function atRest(rng) {
            const T = ri(rng, 1, 8), a = ri(rng, 1, 4);
            return { clue: `The displacement of a particle is $x = ${poly([ri(rng, 1, 9), -2 * a * T, a], 't')}$ metres. When is it at rest?`, ...say(`After $${T}$ ${T === 1 ? 'second' : 'seconds'}`), worked: `At rest, $\\dot{x} = 0$: $${poly([-2 * a * T, 2 * a], 't')} = 0$, so $t = ${T}$` };
        },
    ],
    Medium: [
        function rateAt(rng) {
            const [w, L, u, ru, tu] = rcFresh(rng, RATES, 'adv rate'), a = rc(rng, [1, 2, 3]), b = ri(rng, 2, 12), k = 10 * ri(rng, 5, 30), t = ri(rng, 2, 6), down = /melting/.test(w), c = down ? [k + 200, -b, -a] : [k, b, a], r = at(dpoly(c), t);
            return { clue: `${w} is $${L} = ${poly(c, 't')}$ ${u} after $t$ ${tu}. At what rate is it changing after $${t}$ ${tu}?`, ...(r < 0 ? say(`Decreasing at $${-r}$ ${ru}`) : amount(r, ` ${ru}`)), worked: `$\\frac{d${L}}{dt} = ${poly(dpoly(c), 't')}$. At $t = ${t}$: $${put(dpoly(c), t)} = ${r}$` };
        },
        function restTwice(rng) {
            const r = ri(rng, 1, 3), s = r + 2 * ri(rng, 1, 3), c = cubicFrom(r, s, 1, ri(rng, 0, 6));
            return { clue: `A particle has displacement $x = ${poly(c, 't')}$ metres after $t$ seconds. When is it at rest?`, ...roots([r, s], 't'), worked: `$\\dot{x} = ${poly(dpoly(c), 't')} = ${factors(3, [r, s], 't')}$, which is $0$ at $t = ${r}$ and $t = ${s}$` };
        },
        function greatestHeight(rng) {
            const T = ri(rng, 1, 5), v = 10 * T, h0 = rc(rng, [0, 2, 5, 10]), H = 5 * T * T + h0;
            return { clue: `A ball is thrown up so that its height is $h = ${h0 ? `${h0} + ` : ''}${v}t - 5t^2$ metres after $t$ seconds. Find its greatest height.`, ...amount(H, ' m'), worked: `$\\frac{dh}{dt} = ${v} - 10t$, which is $0$ at $t = ${T}$. $h = ${h0 ? `${h0} + ` : ''}${v} \\times ${T} - 5 \\times ${T}^2 = ${H}$` };
        },
        function readMotion(rng) {
            const r = ri(rng, 1, 2), s = r + 2 * ri(rng, 1, 2), k = 0.25, c = cubicFrom(r, s, k, 1), top = at(c, r) + 1.5, lo = Math.min(-1, Math.floor(at(c, s)) - 1), fwd = rng() < 0.5;
            return { clue: `The graph shows the displacement of a particle. ${fwd ? 'When is its velocity $0$?' : 'When is it moving in the negative direction?'}`, ...(fwd ? roots([r, s], 't') : tex(`${r} < t < ${s}`)), worked: fwd ? `The velocity is the gradient of the graph, which is $0$ at the turning points, $t = ${r}$ and $t = ${s}$` : `The displacement falls from $t = ${r}$ to $t = ${s}$, so the velocity is negative there`, diagram: { type: 'curves', essential: true, x: [0, s + 2], y: [lo, Math.max(3, Math.ceil(top))], xStep: 1, yStep: 1, W: 190, H: 120, xTitle: 't', yTitle: 'x', curves: [{ f: 'poly', c, from: 0 }], points: [{ on: 0, find: 'stationary' }] } };
        },
        function marginal(rng) {
            const a = rc(rng, [0.1, 0.2, 0.5]), b = ri(rng, 5, 20), f = 100 * ri(rng, 2, 9), x = 10 * ri(rng, 2, 9), r = Math.round((2 * a * x + b) * 100) / 100, what = rcFresh(rng, ['chairs', 'surfboards', 'lamps', 'helmets'], 'adv marg');
            return { clue: `The cost of making $x$ ${what} is $C = ${f} + ${b}x + ${a}x^2$ dollars. Find $\\frac{dC}{dx}$ when $x = ${x}$ and say what it tells you.`, ...say(`$${r}$: the cost is rising at $\\$${r}$ for each extra one`), worked: `$\\frac{dC}{dx} = ${b} + ${a === 0.5 ? '' : 2 * a}x$. At $x = ${x}$: $${b} + ${a === 0.5 ? '' : `${2 * a} \\times `}${x} = ${r}$` };
        },
    ],
    Hard: [
        function totalDistance(rng) {
            const T = ri(rng, 1, 3), E = T + ri(rng, 1, 3), a = ri(rng, 1, 3), c = [ri(rng, 0, 5), -2 * a * T, a], d1 = a * T * T, d2 = a * (E - T) ** 2;
            return { clue: `A particle moves with displacement $x = ${poly(c, 't')}$ metres. Find the total distance it travels in the first $${E}$ seconds.`, ...amount(d1 + d2, ' m'), worked: `$\\dot{x} = ${poly(dpoly(c), 't')}$, so it stops and turns at $t = ${T}$\nIt goes from $x = ${c[0]}$ to $x = ${c[0] - d1}$, then to $x = ${c[0] - d1 + d2}$\n$${d1} + ${d2} = ${d1 + d2}$` };
        },
        function landingSpeed(rng) {
            const T = ri(rng, 3, 7), s = ri(rng, 1, 3), v = 5 * (T - s), h = 5 * T * s;
            return T <= s ? null : { clue: `A stone is thrown up from a $${h}$ m cliff. Its height above the sea is $h = ${h} + ${v}t - 5t^2$ metres after $t$ seconds. Find its speed when it hits the sea.`, ...amount(10 * T - v, ' m/s'), worked: `$h = 0$: $t^2 - ${(T - s) === 1 ? '' : T - s}t - ${T * s} = 0$, so $(t - ${T})(t + ${s}) = 0$ and $t = ${T}$\n$\\frac{dh}{dt} = ${v} - 10t$\nAt $t = ${T}$: $${v} - 10 \\times ${T} = ${v - 10 * T}$, so the speed is $${10 * T - v}$ m/s` };
        },
        function unknownMotion(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 9), t = ri(rng, 1, 4), v = 2 * a * t + b, x = a * t * t + b * t;
            return { clue: `The displacement of a particle is $x = at^2 + bt$. At $t = ${t}$ it is at $x = ${x}$ with a velocity of $${v}$. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `$${join(coef(t * t, 'a'), coef(t, 'b'))} = ${x}$, so $${join(coef(t, 'a'), 'b')} = ${x / t}$\n$\\dot{x} = 2at + b$, so $${join(coef(2 * t, 'a'), 'b')} = ${v}$\nSubtract: $${coef(t, 'a')} = ${v - x / t}$, so $a = ${a}$ and $b = ${b}$` };
        },
        function averageEqualsInstant(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 9), T = 2 * ri(rng, 1, 5);
            return { clue: `A car travels $x = ${poly([0, b, a], 't')}$ metres in $t$ seconds. Show that its average velocity for the first $${T}$ seconds equals its velocity halfway through, in time, and find that velocity.`, ...amount(a * T + b, ' m/s'), worked: `Average: $\\frac{${at([0, b, a], T)}}{${T}} = ${a * T + b}$\n$\\dot{x} = ${poly([b, 2 * a], 't')}$\nAt $t = ${T / 2}$: $${2 * a} \\times ${T / 2} + ${b} = ${a * T + b}$` };
        },
        function pumpRate(rng) {
            const T = 10 * ri(rng, 2, 6), k = rc(rng, [1, 2, 5]), t = T / 2, V = k * T * T, r = 2 * k * (T - t);
            return { clue: `A tank drains so that it holds $V = ${k === 1 ? '' : k}(${T} - t)^2$ litres after $t$ minutes. How fast is it draining when $${100 - 75}$% of the water is left?`, ...amount(r, ' L/min'), worked: `Full: $${k} \\times ${T}^2 = ${V}$ L. A quarter is left when $(${T} - t)^2 = ${T * T / 4}$, so $t = ${t}$\n$\\frac{dV}{dt} = -${2 * k}(${T} - t)$\nAt $t = ${t}$ this is $-${2 * k} \\times ${T - t} = -${r}$, so it drains at $${r}$ L/min` };
        },
    ],
};
