// generators/topics/senior/adv12Derivatives.js — Year 12 Advanced, Differential calculus (MAV-12-04).
//   Easy   — one standard derivative
//   Medium — a chain inside it, or one product or quotient
//   Hard   — rules together, a tangent or stationary point, a result to prove

import { rc, rcFresh, ri, gcd } from '../../genUtils.js';
import { say } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { coef, join, lin, over, piTex, poly, pow, tex } from '../../shared/calcTex.js';
import { DIFF } from './adv11Calculus.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const e = (t) => (t === 'x' ? 'e^x' : `e^{${t}}`);
const ln = (t) => (t === 'x' ? '\\ln x' : `\\ln(${t})`);
const wrap = (t) => (/[+-]/.test(t.slice(1)) || /^-/.test(t) ? `(${t})` : t);

// ── Exponential functions ───────────────────────────────────────────────────────
export const D_EXP = {
    Easy: [
        function linearIndex(rng) {
            const a = signed(rng, 2, 9), k = signed(rng, 1, 7);
            return { clue: DIFF(rng)(coef(k, e(`${a}x`))), ...tex(coef(k * a, e(`${a}x`))), worked: `Multiply by the derivative of the index, $${a}$: $${k === 1 ? '' : `${k} \\times `}${k === 1 ? coef(a, e(`${a}x`)) : `${br(a)}${e(`${a}x`)} = ${coef(k * a, e(`${a}x`))}`}$` };
        },
        function indexPlus(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 9);
            return { clue: DIFF(rng)(e(lin(a, b))), ...tex(coef(a, e(lin(a, b)))), worked: `The derivative of $${lin(a, b)}$ is $${a}$, and the exponential itself does not change` };
        },
        function otherBase(rng) {
            const a = ri(rng, 2, 9), c = signed(rng, 1, 8), x = rng() < 0.5;
            return { clue: DIFF(rng)(x ? join(`${a}^x`, coef(c, 'x')) : `${a}^x`), ...tex(x ? join(`${a}^x \\ln ${a}`, c) : `${a}^x \\ln ${a}`), worked: `$${a}^x = e^{x \\ln ${a}}$, so its derivative is $${a}^x \\ln ${a}$` };
        },
        function sumWithPower(rng) {
            const a = signed(rng, 2, 5), k = signed(rng, 1, 6), c = signed(rng, 1, 6), p = ri(rng, 2, 4);
            return { clue: DIFF(rng)(join(coef(k, e(`${a}x`)), coef(c, pow(p)))), ...tex(join(coef(k * a, e(`${a}x`)), coef(c * p, pow(p - 1)))), worked: `Differentiate each term: $${k === 1 ? '' : `${k} \\times `}${br(a)}${e(`${a}x`)}$ and $${c === 1 ? '' : `${br(c)} \\times `}${p}${pow(p - 1)}$` };
        },
        function gradientAtZero(rng) {
            const a = signed(rng, 2, 7), k = ri(rng, 1, 6);
            return { clue: `Find the gradient of $y = ${coef(k, e(`${a}x`))}$ at $x = 0$.`, ...tex(String(a * k)), worked: `$\\frac{dy}{dx} = ${coef(a * k, e(`${a}x`))}$, and $e^0 = 1$, so the gradient is $${a * k}$` };
        },
    ],
    Medium: [
        function quadraticIndex(rng) {
            const a = signed(rng, 1, 4), b = signed(rng, 1, 7), t = poly([rc(rng, [0, signed(rng, 1, 5)]), b, a]), d = lin(2 * a, b);
            return { clue: DIFF(rng)(e(t)), ...tex(`(${d})${e(t)}`), worked: `Chain rule: the derivative of the index $${t}$ is $${d}$, which multiplies the exponential` };
        },
        function powerTimesExp(rng) {
            const p = ri(rng, 1, 4), a = rc(rng, [1, 2, 3, -1, -2]), u = pow(p), v = e(coef(a, 'x')), g = p === 1 ? '' : pow(p - 1);
            return { clue: DIFF(rng)(`${u}${v}`), ...tex(`${g}${v}(${lin(a, p)})`), worked: `Product rule: $${u} \\times ${coef(a, v)} + ${v} \\times ${coef(p, pow(p - 1)) || p}$. Take out $${g}${v}$` };
        },
        function expOverPower(rng) {
            const p = ri(rng, 1, 3), a = rc(rng, [1, 2, 3]), v = e(coef(a, 'x'));
            return { clue: DIFF(rng)(`\\frac{${v}}{${pow(p)}}`), ...tex(`\\frac{${v}(${lin(a, -p)})}{${pow(p + 1)}}`), worked: `Quotient rule: $\\frac{${pow(p)} \\times ${coef(a, v)} - ${v} \\times ${coef(p, pow(p - 1)) || p}}{${pow(2 * p)}}$. Cancel $${p > 1 ? pow(p - 1) : '1'}$`.replace('. Cancel $1$', '') };
        },
        function bracketPower(rng) {
            const a = ri(rng, 1, 4), b = signed(rng, 1, 7), n = ri(rng, 2, 6), k = rc(rng, [1, 2, 3]);
            return { clue: DIFF(rng)(`(${join(coef(a, e(coef(k, 'x'))), b)})^${n}`), ...tex(`${n * a * k}${e(coef(k, 'x'))}(${join(coef(a, e(coef(k, 'x'))), b)})${n > 2 ? `^${n - 1}` : ''}`), worked: `Chain rule: $${n}(${join(coef(a, e(coef(k, 'x'))), b)})${n > 2 ? `^${n - 1}` : ''} \\times ${coef(a * k, e(coef(k, 'x')))}$. The numbers multiply to $${n * a * k}$` };
        },
        function otherBaseChain(rng) {
            const a = ri(rng, 2, 7), k = ri(rng, 2, 5), c = signed(rng, 1, 5);
            return { clue: DIFF(rng)(`${a}^{${lin(k, c)}}`), ...tex(`${k}\\ln ${a} \\times ${a}^{${lin(k, c)}}`), worked: `The derivative of $a^x$ is $a^x \\ln a$, and the index has a derivative of $${k}$` };
        },
        function tangentExp(rng) {
            const a = signed(rng, 2, 5), k = ri(rng, 1, 6), c = signed(rng, 1, 5);
            return { clue: `Find the equation of the tangent to $y = ${join(coef(k, e(`${a}x`)), c)}$ at $x = 0$.`, ...tex(`y = ${lin(a * k, k + c)}`), worked: `$\\frac{dy}{dx} = ${coef(a * k, e(`${a}x`))}$, which is $${a * k}$ at $x = 0$. The height there is $${k} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${k + c}$` };
        },
    ],
    Hard: [
        function stationaryProduct(rng) {
            const a = rc(rng, [1, 2, 3, -1, -2]), v = e(coef(a, 'x')), x = ratio(-1, a);
            return { clue: `Find the exact coordinates of the stationary point of $y = x${v}$.`, ...tex(`\\left(${x}, ${a > 0 ? '-' : ''}\\frac{1}{${Math.abs(a) === 1 ? 'e' : `${Math.abs(a)}e`}}\\right)`), worked: `$\\frac{dy}{dx} = ${v}(${lin(a, 1)})$\n$${v}$ is never $0$, so $${lin(a, 1)} = 0$ and $x = ${x}$\n$y = ${/frac/.test(x) ? `${x}` : x} \\times e^{-1}$, which is $${a > 0 ? '-' : ''}\\frac{1}{${Math.abs(a) === 1 ? 'e' : `${Math.abs(a)}e`}}$` };
        },
        function satisfies(rng) {
            const m = signed(rng, 1, 4), n = signed(rng, 1, 5);
            return m === n || m + n === 0 ? null : { clue: `Show that $y = ${e(coef(m, 'x'))} + ${e(coef(n, 'x'))}$ satisfies $\\frac{d^2y}{dx^2} ${m + n > 0 ? '-' : '+'} ${Math.abs(m + n) === 1 ? '' : Math.abs(m + n)}\\frac{dy}{dx} ${m * n > 0 ? '+' : '-'} ${Math.abs(m * n) === 1 ? '' : Math.abs(m * n)}y = 0$.`, ...say('Proof in the working'), worked: `$\\frac{dy}{dx} = ${join(coef(m, e(coef(m, 'x'))), coef(n, e(coef(n, 'x'))))}$ and $\\frac{d^2y}{dx^2} = ${join(coef(m * m, e(coef(m, 'x'))), coef(n * n, e(coef(n, 'x'))))}$\nTerms in $${e(coef(m, 'x'))}$: $${m * m} ${m + n > 0 ? '-' : '+'} ${Math.abs(m + n)} \\times ${br(m)} ${m * n > 0 ? '+' : '-'} ${Math.abs(m * n)} = 0$\nTerms in $${e(coef(n, 'x'))}$: $${n * n} ${m + n > 0 ? '-' : '+'} ${Math.abs(m + n)} \\times ${br(n)} ${m * n > 0 ? '+' : '-'} ${Math.abs(m * n)} = 0$` };
        },
        function quotientExp(rng) {
            const a = ri(rng, 1, 6), b = ri(rng, 1, 6), k = rc(rng, [1, 2, 3]), v = e(coef(k, 'x'));
            return gcd(a, b) > 1 ? null : { clue: DIFF(rng)(`\\frac{${coef(a, v)}}{${v} + ${b}}`), ...tex(`\\frac{${coef(a * b * k, v)}}{(${v} + ${b})^2}`), worked: `Quotient rule: $\\frac{(${v} + ${b}) \\times ${coef(a * k, v)} - ${coef(a, v)} \\times ${coef(k, v)}}{(${v} + ${b})^2}$\nThe terms in $${e(`${2 * k}x`)}$ cancel\n$\\frac{${coef(a * b * k, v)}}{(${v} + ${b})^2}$` };
        },
        function findKExp(rng) {
            const k = ri(rng, 2, 6), A = ri(rng, 2, 6);
            return { clue: `The curve $y = Ae^{kx}$ passes through $(0, ${A})$, where its gradient is $${A * k}$. Find $A$, $k$ and the equation of the tangent there.`, ...say(`$A = ${A}$, $k = ${k}$, $y = ${lin(A * k, A)}$`), worked: `At $x = 0$, $y = A$, so $A = ${A}$\n$\\frac{dy}{dx} = Ake^{kx}$, which is $Ak$ at $x = 0$\n$${A}k = ${A * k}$, so $k = ${k}$, and the tangent is $y = ${lin(A * k, A)}$` };
        },
        function provesRule(rng) {
            const a = ri(rng, 2, 9);
            return { clue: `Write $${a}^x$ as a power of $e$. Use it to prove that $\\frac{d}{dx}(${a}^x) = ${a}^x \\ln ${a}$, and find the exact gradient of $y = ${a}^x$ at $x = 1$.`, ...tex(`${a}\\ln ${a}`), worked: `$${a} = e^{\\ln ${a}}$, so $${a}^x = e^{x\\ln ${a}}$\nChain rule: the derivative is $\\ln ${a} \\times e^{x\\ln ${a}}$, which is $${a}^x\\ln ${a}$\nAt $x = 1$ this is $${a}\\ln ${a}$` };
        },
    ],
};

// ── Logarithmic functions ───────────────────────────────────────────────────────
export const D_LOG = {
    Easy: [
        function plainLn(rng) {
            const k = signed(rng, 2, 9), c = signed(rng, 1, 7), p = ri(rng, 1, 3);
            return { clue: DIFF(rng)(join(coef(k, '\\ln x'), coef(c, pow(p)))), ...tex(join(over(String(k), 'x'), coef(c * p, pow(p - 1)) || c)), worked: `$\\frac{d}{dx}(\\ln x) = \\frac{1}{x}$, so the first term gives $${over(String(k), 'x')}$` };
        },
        function lnLinear(rng) {
            const a = ri(rng, 2, 9), b = signed(rng, 1, 9);
            return gcd(a, b) > 1 ? null : { clue: DIFF(rng)(ln(lin(a, b))), ...tex(`\\frac{${a}}{${lin(a, b)}}`), worked: `$\\frac{f'(x)}{f(x)}$: the derivative of $${lin(a, b)}$ is $${a}$` };
        },
        function lnMultiple(rng) {
            const a = ri(rng, 2, 20);
            return { clue: DIFF(rng)(`\\ln ${a}x`), ...tex('\\frac{1}{x}'), worked: `$\\ln ${a}x = \\ln ${a} + \\ln x$, and $\\ln ${a}$ is a constant. So only $\\frac{1}{x}$ is left` };
        },
        function otherLog(rng) {
            const b = rc(rng, [2, 3, 5, 7, 10]), k = ri(rng, 1, 6);
            return { clue: DIFF(rng)(`${k === 1 ? '' : k}\\log_{${b}} x`), ...tex(`\\frac{${k}}{x \\ln ${b}}`), worked: `$\\log_{${b}} x = \\frac{\\ln x}{\\ln ${b}}$, and $\\frac{1}{\\ln ${b}}$ is a constant` };
        },
        function gradientLn(rng) {
            const k = ri(rng, 1, 9), x = rc(rng, [1, 2, 3, 4, 5]);
            return { clue: `Find the gradient of $y = ${coef(k, '\\ln x')}$ at $x = ${x}$.`, ...tex(ratio(k, x)), worked: `$\\frac{dy}{dx} = \\frac{${k}}{x}$. At $x = ${x}$ this is $${ratio(k, x)}$` };
        },
    ],
    Medium: [
        function lnQuadratic(rng) {
            const a = rc(rng, [1, 1, 2, 3]), b = signed(rng, 1, 7), c = ri(rng, 1, 20), t = poly([c, b, a]), d = lin(2 * a, b);
            return b * b - 4 * a * c >= 0 ? null : { clue: DIFF(rng)(ln(t)), ...tex(`\\frac{${d}}{${t}}`), worked: `$\\frac{f'(x)}{f(x)}$: the derivative of $${t}$ is $${d}$` };
        },
        function xLn(rng) {
            const p = ri(rng, 2, 4);
            return { clue: DIFF(rng)(`${pow(p)}\\ln x`), ...tex(`${pow(p - 1)}(${p}\\ln x + 1)`), worked: `Product rule: $${pow(p)} \\times \\frac{1}{x} + \\ln x \\times ${coef(p, pow(p - 1))}$. Take out $${pow(p - 1)}$` };
        },
        function lnOverX(rng) {
            const p = ri(rng, 1, 4);
            return { clue: DIFF(rng)(`\\frac{\\ln x}{${pow(p)}}`), ...tex(`\\frac{1 - ${p === 1 ? '' : p}\\ln x}{${pow(p + 1)}}`), worked: `Quotient rule: $\\frac{${pow(p)} \\times \\frac{1}{x} - \\ln x \\times ${coef(p, pow(p - 1)) || p}}{${pow(2 * p)}}$${p > 1 ? `. Cancel $${pow(p - 1)}$` : ''}` };
        },
        function lawsFirst(rng) {
            const n = ri(rng, 2, 6), a = ri(rng, 2, 5), b = signed(rng, 1, 7);
            return gcd(a, b) > 1 ? null : { clue: DIFF(rng)(`\\ln\\left[(${lin(a, b)})^${n}\\right]`), ...tex(`\\frac{${a * n}}{${lin(a, b)}}`), worked: `A logarithm law brings the index down: $${n}\\ln(${lin(a, b)})$. Its derivative is $${n} \\times \\frac{${a}}{${lin(a, b)}}$, and $${n} \\times ${a} = ${a * n}$` };
        },
        function lnSquared(rng) {
            const n = ri(rng, 2, 6), k = ri(rng, 1, 3);
            return { clue: DIFF(rng)(`${k === 1 ? '' : k}(\\ln x)^${n}`), ...tex(`\\frac{${n * k}${n === 2 ? '\\ln x' : `(\\ln x)^${n - 1}`}}{x}`), worked: `Chain rule: $${n * k}${n === 2 ? '\\ln x' : `(\\ln x)^${n - 1}`} \\times \\frac{1}{x}$` };
        },
        function tangentLn(rng) {
            const k = ri(rng, 1, 7), c = signed(rng, 1, 8);
            return { clue: `Find the equation of the tangent to $y = ${join(coef(k, '\\ln x'), c)}$ at $x = 1$.`, ...tex(`y = ${lin(k, c - k)}`), worked: `$\\ln 1 = 0$, so the point is $(1, ${c})$. The gradient is $\\frac{${k}}{1} = ${k}$. $y ${c < 0 ? '+' : '-'} ${Math.abs(c)} = ${k === 1 ? '' : k}(x - 1)$, so $y = ${lin(k, c - k)}$` };
        },
    ],
    Hard: [
        function lnQuotient(rng) {
            const a = ri(rng, 1, 5), b = ri(rng, 1, 7), c = ri(rng, 1, 5), d = signed(rng, 1, 7), N = a * d - b * c;
            return !N || gcd(a, b) > 1 || gcd(c, d) > 1 ? null : { clue: DIFF(rng)(`\\ln\\left(\\frac{${lin(a, b)}}{${lin(c, d)}}\\right)`), ...tex(over(String(N), `(${lin(a, b)})(${lin(c, d)})`)), worked: `Use a law first: $\\ln(${lin(a, b)}) - \\ln(${lin(c, d)})$\nDifferentiate: $\\frac{${a}}{${lin(a, b)}} - \\frac{${c}}{${lin(c, d)}}$\nOne fraction: $${over(String(N), `(${lin(a, b)})(${lin(c, d)})`)}$` };
        },
        function stationaryLn(rng) {
            const a = ri(rng, 1, 9);
            return { clue: `Find the exact coordinates of the stationary point of $y = ${coef(a, 'x')} - \\ln x$.`, ...tex(a === 1 ? '(1, 1)' : `\\left(\\frac{1}{${a}}, 1 + \\ln ${a}\\right)`), worked: `$\\frac{dy}{dx} = ${a} - \\frac{1}{x}$\nThis is $0$ when $x = ${ratio(1, a)}$\n${a === 1 ? '$y = 1 - \\ln 1 = 1$' : `$y = 1 - \\ln\\left(\\frac{1}{${a}}\\right)$, and $-\\ln\\left(\\frac{1}{${a}}\\right) = \\ln ${a}$`}` };
        },
        function maxLnOverX(rng) {
            const k = ri(rng, 1, 8);
            return { clue: `Find the exact coordinates of the stationary point of $y = \\frac{${coef(k, '\\ln x')}}{x}$.`, ...tex(`\\left(e, \\frac{${k}}{e}\\right)`), worked: `$\\frac{dy}{dx} = \\frac{${k} - ${coef(k, '\\ln x')}}{x^2}$\nThis is $0$ when $\\ln x = 1$, so $x = e$\n$y = \\frac{${k}\\ln e}{e} = \\frac{${k}}{e}$`.replace('\\frac{1\\ln e}', '\\frac{\\ln e}') };
        },
        function tangentOrigin(rng) {
            const k = ri(rng, 1, 6);
            return { clue: `The tangent to $y = ${coef(k, '\\ln x')}$ at $x = a$ passes through the origin. Find $a$ and the equation of the tangent.`, ...say(`$a = e$, $y = \\frac{${coef(k, 'x')}}{e}$`), worked: `Gradient at $x = a$: $\\frac{${k}}{a}$. Gradient from the origin: $\\frac{${coef(k, '\\ln a')}}{a}$\nThese are equal, so $\\ln a = 1$ and $a = e$\nThe gradient is $\\frac{${k}}{e}$` };
        },
        function proveLn(rng) {
            const c = ri(rng, 2, 9);
            return { clue: `Differentiate both sides of $e^{\\ln x} = x$ to prove that $\\frac{d}{dx}(\\ln x) = \\frac{1}{x}$. Hence find where $y = \\ln x$ has a gradient of $\\frac{1}{${c}}$.`, ...tex(`(${c}, \\ln ${c})`), worked: `Chain rule on the left: $e^{\\ln x} \\times \\frac{d}{dx}(\\ln x) = 1$\n$e^{\\ln x} = x$, so $x \\times \\frac{d}{dx}(\\ln x) = 1$, which gives the result\n$\\frac{1}{x} = \\frac{1}{${c}}$ when $x = ${c}$` };
        },
        function secondDerivLn(rng) {
            const k = ri(rng, 1, 5);
            return { clue: `If $y = ${k === 1 ? '' : k}x\\ln x$, find $\\frac{dy}{dx}$ and $\\frac{d^2y}{dx^2}$.`, ...say(`$${k === 1 ? '\\ln x + 1' : `${k}\\ln x + ${k}`}$ and $\\frac{${k}}{x}$`), worked: `Product rule: $${coef(k, 'x')} \\times \\frac{1}{x} + \\ln x \\times ${k}$\n$\\frac{dy}{dx} = ${k === 1 ? '\\ln x + 1' : `${k}\\ln x + ${k}`}$\n$\\frac{d^2y}{dx^2} = \\frac{${k}}{x}$` };
        },
    ],
};

// ── Trigonometric functions ─────────────────────────────────────────────────────
const D = { sin: ['\\cos', 1], cos: ['\\sin', -1], tan: ['\\sec^2', 1] };
const t = (f, u) => `${f}${/[+-]/.test(u.slice(1)) ? `(${u})` : ` ${u}`}`;
export const D_TRIG = {
    Easy: [
        function plainTrig(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), k = signed(rng, 1, 8), c = signed(rng, 1, 7), [d, s] = D[f];
            return { clue: DIFF(rng)(join(coef(k, `\\${f} x`), coef(c, 'x'))), ...tex(join(coef(k * s, `${d} x`), c)), worked: `The derivative of $\\${f} x$ is $${s < 0 ? '-' : ''}${d} x$, and the derivative of $${coef(c, 'x')}$ is $${c}$` };
        },
        function multipleAngle(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), a = ri(rng, 2, 7), k = signed(rng, 1, 5), [d, s] = D[f];
            return { clue: DIFF(rng)(coef(k, `\\${f} ${a}x`)), ...tex(coef(k * a * s, `${d} ${a}x`)), worked: `Differentiate $\\${f}$ to get $${s < 0 ? '-' : ''}${d} ${a}x$, then multiply by the derivative of $${a}x$, which is $${a}$` };
        },
        function trigAt(rng) {
            const [f, x, xt, v] = rcFresh(rng, [['sin', 0, '0', 1], ['cos', 90, '\\frac{\\pi}{2}', -1], ['sin', 180, '\\pi', -1], ['tan', 0, '0', 1], ['cos', 0, '0', 0], ['tan', 45, '\\frac{\\pi}{4}', 2], ['sin', 90, '\\frac{\\pi}{2}', 0]], 'adv12 trig at'), k = ri(rng, 1, 7), [d, s] = D[f]; void x;
            return { clue: `Find the gradient of $y = ${coef(k, `\\${f} x`)}$ at $x = ${xt}$.`, ...tex(String(k * v)), worked: `$\\frac{dy}{dx} = ${coef(k * s, `${d} x`)}$. At $x = ${xt}$ this is $${k * v}$` };
        },
        function fromGraph(rng) {
            const [g, f, w] = rcFresh(rng, [['\\cos x', '\\sin x', 'The sine curve is steepest, with gradient $1$, at $x = 0$, and flat at $x = \\frac{\\pi}{2}$, which matches $\\cos x$'], ['-\\sin x', '\\cos x', 'The cosine curve is flat at $x = 0$ and then falls, which matches $-\\sin x$'], ['-\\cos x', '-\\sin x', 'Turning $\\sin x$ over changes the sign of every gradient'], ['\\sin x', '-\\cos x', 'Turning $\\cos x$ over changes the sign of every gradient']], 'adv12 trig graph');
            return { clue: `The gradients of $y = ${f}$ are plotted against $x$ to make a new graph. What is its equation?`, ...tex(`y = ${g}`), worked: w };
        },
        function shiftedAngle(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), a = ri(rng, 2, 6), b = signed(rng, 1, 5), [d, s] = D[f];
            return { clue: DIFF(rng)(t(`\\${f}`, lin(a, b))), ...tex(coef(a * s, t(d, lin(a, b)))), worked: `Chain rule: the derivative of $${lin(a, b)}$ is $${a}$` };
        },
    ],
    Medium: [
        function squareOf(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), n = ri(rng, 2, 5), [d, s] = D[f], p = n === 2 ? `\\${f} x` : `\\${f}^${n - 1} x`;
            return { clue: DIFF(rng)(`\\${f}^${n} x`), ...tex(coef(n * s, f === 'tan' ? `${p} \\sec^2 x` : f === 'sin' ? `${p} \\cos x` : `${p} \\sin x`)), worked: `It means $(\\${f} x)^${n}$. Chain rule: $${n}${p} \\times ${s < 0 ? '(' : ''}${s < 0 ? '-' : ''}${d} x${s < 0 ? ')' : ''}$` };
        },
        function innerPower(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), p = ri(rng, 2, 4), c = rc(rng, [0, signed(rng, 1, 6)]), u = join(pow(p), c), [d, s] = D[f];
            return { clue: DIFF(rng)(t(`\\${f}`, u).replace(/^(\\\w+) (x.*)$/, '$1($2)')), ...tex(`${coef(p * s, pow(p - 1))}${d}(${u})`), worked: `Chain rule: multiply by the derivative of $${u}$, which is $${coef(p, pow(p - 1))}$` };
        },
        function xTimesTrig(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 1, 4), u = coef(a, 'x'), [d, s] = D[f];
            return { clue: DIFF(rng)(`x\\${f} ${u}`), ...tex(f === 'sin' ? `\\sin ${u} + ${u}\\cos ${u}` : `\\cos ${u} - ${u}\\sin ${u}`), worked: `Product rule: $x \\times ${s < 0 ? '(' : ''}${coef(a * s, `${d} ${u}`)}${s < 0 ? ')' : ''} + \\${f} ${u} \\times 1$` };
        },
        function reciprocalTrig(rng) {
            const [q, a, w] = rcFresh(rng, [['\\sec x', '\\sec x\\tan x', 'Write it as $(\\cos x)^{-1}$. Chain rule: $-(\\cos x)^{-2} \\times (-\\sin x)$, which is $\\frac{\\sin x}{\\cos^2 x}$'], ['\\operatorname{cosec} x', '-\\operatorname{cosec} x\\cot x', 'Write it as $(\\sin x)^{-1}$. Chain rule: $-(\\sin x)^{-2} \\times \\cos x$, which is $-\\frac{\\cos x}{\\sin^2 x}$'], ['\\cot x', '-\\operatorname{cosec}^2 x', 'Write it as $\\frac{\\cos x}{\\sin x}$. Quotient rule: the top is $-\\sin^2 x - \\cos^2 x = -1$, and the bottom is $\\sin^2 x$']], 'adv12 rec trig'), k = ri(rng, 1, 5);
            return { clue: DIFF(rng)(coef(k, q)), ...tex(a[0] === '-' ? coef(-k, a.slice(1)) : coef(k, a)), worked: `${w}${k > 1 ? `. Multiply by $${k}$` : ''}` };
        },
        function trigOverX(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 1, 3), u = coef(a, 'x');
            return { clue: DIFF(rng)(`\\frac{\\${f} ${u}}{x}`), ...tex(f === 'sin' ? `\\frac{${u}\\cos ${u} - \\sin ${u}}{x^2}` : `-\\frac{${u}\\sin ${u} + \\cos ${u}}{x^2}`), worked: `Quotient rule: $\\frac{x \\times ${f === 'sin' ? coef(a, `\\cos ${u}`) : `(${coef(-a, `\\sin ${u}`)})`} - \\${f} ${u} \\times 1}{x^2}$` };
        },
        function tangentTrig(rng) {
            const f = rc(rng, ['sin', 'tan']), a = ri(rng, 1, 5), k = ri(rng, 1, 4), c = rc(rng, [0, signed(rng, 1, 4)]);
            return { clue: `Find the equation of the tangent to $y = ${join(coef(k, `\\${f} ${coef(a, 'x')}`), c)}$ at $x = 0$.`, ...tex(`y = ${lin(a * k, c)}`), worked: `$\\frac{dy}{dx} = ${coef(a * k, `${D[f][0]} ${coef(a, 'x')}`)}$, which is $${a * k}$ at $x = 0$. The height there is $${c}$` };
        },
    ],
    Hard: [
        function proveTan(rng) {
            const k = ri(rng, 2, 9);
            return { clue: `Use the quotient rule to show that $\\frac{d}{dx}(\\tan x) = \\sec^2 x$. Hence find the exact gradient of $y = ${k}\\tan x$ at $x = \\frac{\\pi}{3}$.`, ...tex(String(4 * k)), worked: `$\\tan x = \\frac{\\sin x}{\\cos x}$, so the derivative is $\\frac{\\cos x \\times \\cos x - \\sin x \\times (-\\sin x)}{\\cos^2 x}$\nThe top is $\\cos^2 x + \\sin^2 x = 1$, which leaves $\\sec^2 x$\n$\\cos\\frac{\\pi}{3} = \\frac{1}{2}$, so $\\sec^2\\frac{\\pi}{3} = 4$ and $${k} \\times 4 = ${4 * k}$` };
        },
        function stationaryTrig(rng) {
            const a = ri(rng, 1, 7), cos = rng() < 0.5, [p, q] = cos ? [[1, 6], [5, 6]] : [[1, 3], [5, 3]], f = cos ? 'sin' : 'cos';
            return { clue: `Find the values of $x$ from $0$ to $2\\pi$ where $y = ${join(coef(a, 'x'), coef(cos ? 2 * a : -2 * a, cos ? '\\cos x' : '\\sin x'))}$ is stationary.`, ...say(`$x = ${piTex(...p)}$, $${piTex(...q)}$`), worked: `$\\frac{dy}{dx} = ${a} - ${2 * a}\\${f} x$\nThis is $0$ when $\\${f} x = \\frac{1}{2}$\n$x = ${piTex(...p)}$ or $x = ${piTex(...q)}$` };
        },
        function oscillation(rng) {
            const n = ri(rng, 2, 7), a = ri(rng, 2, 6), b = ri(rng, 2, 6);
            return { clue: `If $y = ${a}\\sin ${n}x + ${b}\\cos ${n}x$, show that $\\frac{d^2y}{dx^2} = -${n * n}y$.`, ...say('Proof in the working'), worked: `$\\frac{dy}{dx} = ${a * n}\\cos ${n}x - ${b * n}\\sin ${n}x$\n$\\frac{d^2y}{dx^2} = -${a * n * n}\\sin ${n}x - ${b * n * n}\\cos ${n}x$\nTake out $-${n * n}$: what is left is $${a}\\sin ${n}x + ${b}\\cos ${n}x$, which is $y$` };
        },
        function trigQuotient(rng) {
            const [q, a, w] = rcFresh(rng, [['\\frac{\\sin x}{1 + \\cos x}', '\\frac{1}{1 + \\cos x}', '$\\frac{(1 + \\cos x)\\cos x + \\sin^2 x}{(1 + \\cos x)^2}$\nThe top is $\\cos x + \\cos^2 x + \\sin^2 x$, which is $1 + \\cos x$\nCancel one factor'], ['\\frac{\\cos x}{1 - \\sin x}', '\\frac{1}{1 - \\sin x}', '$\\frac{-(1 - \\sin x)\\sin x + \\cos^2 x}{(1 - \\sin x)^2}$\nThe top is $-\\sin x + \\sin^2 x + \\cos^2 x$, which is $1 - \\sin x$\nCancel one factor'], ['\\frac{\\cos x}{1 + \\sin x}', '-\\frac{1}{1 + \\sin x}', '$\\frac{-(1 + \\sin x)\\sin x - \\cos^2 x}{(1 + \\sin x)^2}$\nThe top is $-\\sin x - 1$\nCancel one factor'], ['\\frac{1}{1 + \\cos x}', '\\frac{\\sin x}{(1 + \\cos x)^2}', 'Write it as $(1 + \\cos x)^{-1}$\nChain rule: $-(1 + \\cos x)^{-2} \\times (-\\sin x)$\nThe two minus signs cancel']], 'adv12 trig quot');
            return { clue: `Differentiate $${q}$ and write the answer in simplest form.`, ...tex(a), worked: w };
        },
        function lineTouches(rng) {
            const k = ri(rng, 2, 6), x = rc(rng, [[1, 3, '\\frac{1}{2}', 0.5], [2, 3, '-\\frac{1}{2}', -0.5]]);
            return { clue: `At $x = ${piTex(x[0], x[1])}$, the curve $y = a\\sin x + bx$ has a gradient of $0$, and at $x = 0$ its gradient is $${3 * k}$. Find $a$ and $b$.`, ...say(x[3] > 0 ? `$a = ${6 * k}$, $b = ${-3 * k}$` : `$a = ${2 * k}$, $b = ${k}$`), worked: `$\\frac{dy}{dx} = a\\cos x + b$\n$\\cos${piTex(x[0], x[1])} = ${x[2]}$, so $${x[2]}a + b = 0$. At $x = 0$, $a + b = ${3 * k}$\nSubtract: $${x[3] > 0 ? '\\frac{1}{2}' : '\\frac{3}{2}'}a = ${3 * k}$, so $a = ${x[3] > 0 ? 6 * k : 2 * k}$ and $b = ${x[3] > 0 ? -3 * k : k}$` };
        },
    ],
};

// ── Combine the rules ───────────────────────────────────────────────────────────
export const D_MIX = {
    Easy: [
        function whichRule(rng) {
            const [q, r, w] = rcFresh(rng, [['x^2\\sin x', 'Product rule', 'Two functions of $x$ are multiplied'], ['\\frac{e^x}{x + 1}', 'Quotient rule', 'One function of $x$ is divided by another'], ['\\ln(x^2 + 1)', 'Chain rule', 'One function is inside another'], ['e^x\\cos x', 'Product rule', 'Two functions of $x$ are multiplied'], ['(x^3 + 2)^5', 'Chain rule', 'One function is inside another'], ['\\frac{\\ln x}{x^2}', 'Quotient rule', 'One function of $x$ is divided by another'], ['\\sin(e^x)', 'Chain rule', 'One function is inside another']], 'adv12 which rule');
            return { clue: `Which rule is the most direct for differentiating $y = ${q}$: the product, quotient or chain rule?`, ...say(r), worked: w };
        },
        function threeTerms(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 6), c = signed(rng, 1, 6), k = ri(rng, 2, 4);
            return { clue: DIFF(rng)(join(e(`${a}x`), coef(b, '\\ln x'), coef(c, `\\sin ${k}x`))), ...tex(join(coef(a, e(`${a}x`)), over(String(b), 'x'), coef(c * k, `\\cos ${k}x`))), worked: `Differentiate one term at a time: $${coef(a, e(`${a}x`))}$, then $${over(String(b), 'x')}$, then $${coef(c * k, `\\cos ${k}x`)}$` };
        },
        function valueOfDerivative(rng) {
            const a = ri(rng, 2, 6), b = signed(rng, 1, 7), c = signed(rng, 1, 7);
            return { clue: `If $f(x) = ${join(e(`${a}x`), coef(b, '\\sin x'), coef(c, 'x'))}$, find $f'(0)$.`, ...tex(String(a + b + c)), worked: `$f'(x) = ${join(coef(a, e(`${a}x`)), coef(b, '\\cos x'), c)}$. At $x = 0$: $${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${a + b + c}$` };
        },
        function secondDerivative(rng) {
            const a = signed(rng, 2, 5), k = ri(rng, 1, 5), c = signed(rng, 1, 6);
            return { clue: `Find $\\frac{d^2y}{dx^2}$ if $y = ${join(coef(k, e(`${a}x`)), coef(c, 'x^2'))}$.`, ...tex(join(coef(k * a * a, e(`${a}x`)), 2 * c)), worked: `$\\frac{dy}{dx} = ${join(coef(k * a, e(`${a}x`)), coef(2 * c, 'x'))}$. Differentiate again: $${k * a} \\times ${br(a)} = ${k * a * a}$, and the last term gives $${2 * c}$` };
        },
    ],
    Medium: [
        function expTrig(rng) {
            const a = rc(rng, [1, 2, 3, -1, -2]), b = ri(rng, 1, 4), f = rc(rng, ['sin', 'cos']), v = e(coef(a, 'x')), u = coef(b, 'x');
            return { clue: DIFF(rng)(`${v}\\${f} ${u}`), ...tex(f === 'sin' ? `${v}(${join(coef(a, `\\sin ${u}`), coef(b, `\\cos ${u}`))})` : `${v}(${join(coef(a, `\\cos ${u}`), coef(-b, `\\sin ${u}`))})`), worked: `Product rule: $${v} \\times ${f === 'sin' ? coef(b, `\\cos ${u}`) : `(${coef(-b, `\\sin ${u}`)})`} + \\${f} ${u} \\times ${wrap(coef(a, v))}$. Take out $${v}$` };
        },
        function expLn(rng) {
            const a = ri(rng, 1, 4), v = e(coef(a, 'x'));
            return { clue: DIFF(rng)(`${v}\\ln x`), ...tex(`${v}\\left(\\frac{1}{x} + ${a === 1 ? '' : a}\\ln x\\right)`), worked: `Product rule: $${v} \\times \\frac{1}{x} + \\ln x \\times ${coef(a, v)}$` };
        },
        function lnOfTrig(rng) {
            const [f, a, w] = rcFresh(rng, [['\\sin', '\\cot', '\\frac{\\cos x}{\\sin x}'], ['\\cos', '-\\tan', '-\\frac{\\sin x}{\\cos x}']], 'adv12 ln trig'), k = ri(rng, 1, 5);
            return { clue: DIFF(rng)(`\\ln(${f} ${coef(k, 'x')})`), ...tex(k === 1 ? `${a} x` : `${a[0] === '-' ? '-' : ''}${k}${a.replace('-', '')} ${k}x`), worked: `$\\frac{f'(x)}{f(x)}$ gives $${w.replace(/x/g, coef(k, 'x'))}$${k > 1 ? `, multiplied by $${k}$` : ''}` };
        },
        function expOfTrig(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), k = ri(rng, 1, 4), u = coef(k, 'x'), [d, s] = D[f];
            return { clue: DIFF(rng)(`e^{\\${f} ${u}}`), ...tex(`${coef(k * s, `${d} ${u}`)} \\times e^{\\${f} ${u}}`), worked: `Chain rule: multiply by the derivative of the index, $${coef(k * s, `${d} ${u}`)}$` };
        },
        function trigOverExp(rng) {
            const f = rc(rng, ['sin', 'cos']), b = ri(rng, 1, 3), u = coef(b, 'x');
            return { clue: DIFF(rng)(`\\frac{\\${f} ${u}}{e^x}`), ...tex(f === 'sin' ? `\\frac{${coef(b, `\\cos ${u}`)} - \\sin ${u}}{e^x}` : `-\\frac{${coef(b, `\\sin ${u}`)} + \\cos ${u}}{e^x}`), worked: `Quotient rule: $\\frac{e^x \\times ${f === 'sin' ? coef(b, `\\cos ${u}`) : `(${coef(-b, `\\sin ${u}`)})`} - \\${f} ${u} \\times e^x}{e^{2x}}$. Cancel $e^x$` };
        },
        function rootOfMix(rng) {
            const a = ri(rng, 1, 6), [u, d] = rcFresh(rng, [[`e^{2x} + ${a}`, 'e^{2x}'], [`x^2 + ${a}`, 'x'], [`${a + 1} + 2\\sin x`, '\\cos x']], 'adv12 root mix');
            return { clue: DIFF(rng)(`\\sqrt{${u}}`), ...tex(`\\frac{${d}}{\\sqrt{${u}}}`), worked: `Chain rule: $\\frac{1}{2}(${u})^{-\\frac{1}{2}} \\times 2${d}$` };
        },
    ],
    Hard: [
        function stationaryDamped(rng) {
            const k = ri(rng, 1, 5), down = rng() < 0.5, f = rc(rng, ['sin', 'cos']), v = down ? 'e^{-x}' : 'e^x', one = down === (f === 'sin'), [p, q] = one ? ['\\frac{\\pi}{4}', '\\frac{5\\pi}{4}'] : ['\\frac{3\\pi}{4}', '\\frac{7\\pi}{4}'];
            const inside = f === 'sin' ? (down ? '\\cos x - \\sin x' : '\\sin x + \\cos x') : down ? '-\\cos x - \\sin x' : '\\cos x - \\sin x';
            return { clue: `Find the values of $x$ from $0$ to $2\\pi$ where $y = ${coef(k, v)}\\${f} x$ is stationary.`, ...say(`$x = ${p}$, $${q}$`), worked: `$\\frac{dy}{dx} = ${coef(k, v)}(${inside})$\n$${v}$ is never $0$, so $\\sin x = ${one ? '' : '-'}\\cos x$ and $\\tan x = ${one ? 1 : -1}$\n$x = ${p}$ or $x = ${q}$` };
        },
        function tangentProduct(rng) {
            const a = signed(rng, 1, 5), b = ri(rng, 1, 5), c = signed(rng, 1, 5);
            return a === -c ? null : { clue: `Find the equation of the tangent to $y = (${lin(b, c)})${e(coef(a, 'x'))}$ at $x = 0$.`, ...tex(`y = ${lin(a * c + b, c)}`.replace('= 0x', '= ')), worked: `Product rule: $\\frac{dy}{dx} = ${a === 1 ? '' : a === -1 ? '-' : a}(${lin(b, c)})${e(coef(a, 'x'))} + ${coef(b, e(coef(a, 'x')))}$\nAt $x = 0$: $${br(a)} \\times ${br(c)} + ${b} = ${a * c + b}$\nThe height at $x = 0$ is $${c}$` };
        },
        function threeLayers(rng) {
            const k = ri(rng, 2, 5), [q, a, w] = rcFresh(rng, [[`\\ln(\\cos ${k}x)`, `-${k}\\tan ${k}x`, `The inside has derivative $-${k}\\sin ${k}x$`], [`\\sin^2 ${k}x`, `${2 * k}\\sin ${k}x\\cos ${k}x`, `The outside gives $2\\sin ${k}x$, and the inside gives $${k}\\cos ${k}x$`], [`e^{\\sin ${k}x}`, `${k}\\cos ${k}x \\times e^{\\sin ${k}x}`, `The index has derivative $${k}\\cos ${k}x$`], [`\\ln(1 + e^{${k}x})`, `\\frac{${k}e^{${k}x}}{1 + e^{${k}x}}`, `The inside has derivative $${k}e^{${k}x}$`], [`(1 + \\ln x)^${k + 1}`, `\\frac{${k + 1}(1 + \\ln x)^${k}}{x}`, 'The inside has derivative $\\frac{1}{x}$']], 'adv12 layers'), x = q.startsWith('\\sin^2') ? 'Write it as a square first' : 'Work from the outside in';
            return { clue: `Use the chain rule to differentiate $${q}$.`, ...tex(a), worked: `${x}\n${w}\nMultiply: $${a}$` };
        },
        function findConstantsMix(rng) {
            const a = ri(rng, 1, 5), b = signed(rng, 1, 6);
            return { clue: `The curve $y = axe^x + b\\cos x$ passes through $(0, ${b})$, and its gradient at $x = 0$ is $${a}$. Find $a$ and $b$.`, ...say(`$a = ${a}$, $b = ${b}$`), worked: `At $x = 0$: $y = 0 + b$, so $b = ${b}$\n$\\frac{dy}{dx} = ae^x + axe^x - b\\sin x$\nAt $x = 0$ this is $a$, so $a = ${a}$` };
        },
        function decreasingWhere(rng) {
            const k = ri(rng, 2, 6);
            return { clue: `Show that $y = x^${k}e^{-x}$ is increasing for $0 < x < ${k}$ and decreasing for $x > ${k}$. What is its greatest value for $x \\ge 0$?`, ...tex(`${k ** k}e^{-${k}}`), worked: `$\\frac{dy}{dx} = ${pow(k - 1)}e^{-x}(${k} - x)$\nFor $x > 0$ the first two factors are positive, so the sign is the sign of $${k} - x$\nThe greatest value is at $x = ${k}$: $${k}^${k}e^{-${k}}$, where $${k}^${k} = ${k ** k}$` };
        },
        function normalMix(rng) {
            const k = ri(rng, 2, 6);
            return { clue: `Find the equation of the normal to $y = ${k}\\ln x + x$ at $x = 1$.`, ...tex(`y = -\\frac{1}{${k + 1}}x + \\frac{${k + 2}}{${k + 1}}`), worked: `$\\frac{dy}{dx} = \\frac{${k}}{x} + 1$, which is $${k + 1}$ at $x = 1$, where $y = 1$\nThe normal has gradient $-\\frac{1}{${k + 1}}$\n$1 = -\\frac{1}{${k + 1}} + c$, so $c = ${ratio(k + 2, k + 1)}$` };
        },
    ],
};
