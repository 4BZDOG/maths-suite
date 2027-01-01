// generators/topics/senior/ext12Calculus.js — Year 12 Extension 1, Further calculus skills (ME1-12-04).
//   Easy   — one standard form
//   Medium — a chain inside it, or limits to change
//   Hard   — rules together, an integral to prepare first

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { say } from '../../shared/senior.js';
import { br, gcd, ratio } from '../../shared/lineTex.js';
import { coef, exact, fr, join, lin, piTex, poly, pow, rad, tex } from '../../shared/calcTex.js';
import { DIFF } from './adv11Calculus.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const C = (t) => tex(`${t} + C`);
const inv = (f, t = 'x') => `\\${f}^{-1}${t === 'x' ? ' x' : /\\frac/.test(t) ? `\\left(${t}\\right)` : `(${t})`}`;
const INT = (rng) => rcFresh(rng, [(t) => `Find $\\int ${t} \\, dx$.`, (t) => `Find the indefinite integral $\\int ${t} \\, dx$.`, (t) => `Integrate $\\int ${t} \\, dx$.`], 'ext12 int ask');
const bar = (F, a, b) => `\\left[${F}\\right]_{${a}}^{${b}}`;
/** p/q times π, over whole numbers. */
const frac = (k, t) => { const [p, q] = fr(...(Array.isArray(k) ? k : [k])); return q === 1 ? coef(p, t) : `${p < 0 ? '-' : ''}\\frac{${Math.abs(p) === 1 ? '' : Math.abs(p)}${t}}{${q}}`; };
const wrapX = (a) => (a === 1 ? 'x' : `${a}x`);

// ── Derivatives of inverse and parametric functions ─────────────────────────────
export const D_FURTHER = {
    Easy: [
        function standardInverse(rng) {
            const f = rc(rng, ['sin', 'cos', 'tan']), k = ri(rng, 1, 9), v = { sin: `\\frac{${k}}{\\sqrt{1 - x^2}}`, cos: `-\\frac{${k}}{\\sqrt{1 - x^2}}`, tan: `\\frac{${k}}{1 + x^2}` }[f];
            return { clue: DIFF(rng)(coef(k, inv(f))), ...tex(v), worked: `The derivative of $${inv(f)}$ is $${v.replace(`{${k}}`, '{1}')}$${k > 1 ? `. Multiply by $${k}$` : ''}` };
        },
        function parametricSimple(rng) {
            const a = ri(rng, 1, 6), b = signed(rng, 1, 6), c = signed(rng, 1, 9);
            return { clue: `A curve has $x = ${coef(2 * a, 't')}$ and $y = ${join(coef(a * b, 't^2'), c)}$. Find $\\frac{dy}{dx}$ in terms of $t$.`, ...tex(coef(b, 't')), worked: `$\\frac{dy}{dt} = ${coef(2 * a * b, 't')}$ and $\\frac{dx}{dt} = ${2 * a}$. Divide: $${2 * a * b} \\div ${2 * a} = ${b}$` };
        },
        function reciprocalRule(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9), m = ri(rng, 2, 9);
            return { clue: `$f(${a}) = ${b}$ and $f'(${a}) = ${m}$. Find the gradient of $y = f^{-1}(x)$ at $x = ${b}$.`, ...tex(ratio(1, m)), worked: `The inverse passes through $(${b}, ${a})$, and its gradient there is the reciprocal of $f'(${a})$: $\\frac{1}{${m}}$` };
        },
        function insideTan(rng) {
            const a = ri(rng, 2, 9);
            return { clue: DIFF(rng)(inv('tan', `${a}x`)), ...tex(`\\frac{${a}}{1 + ${a * a}x^2}`), worked: `Multiply by the derivative of the inside, $${a}$: $\\frac{1}{1 + (${a}x)^2} \\times ${a}$, and $${a}^2 = ${a * a}$` };
        },
        function sumDerivative(rng) {
            const n = ri(rng, 2, 5), f = rc(rng, ['sin', 'tan']);
            return { clue: DIFF(rng)(`${pow(n)} + ${inv(f)}`), ...tex(`${coef(n, pow(n - 1))} + ${f === 'sin' ? '\\frac{1}{\\sqrt{1 - x^2}}' : '\\frac{1}{1 + x^2}'}`), worked: `Term by term: $${coef(n, pow(n - 1))}$, and the standard derivative of $${inv(f)}$` };
        },
        function constantSum(rng) {
            const k = ri(rng, 1, 9);
            return { clue: `What is the derivative of $${coef(k, `(${inv('sin')} + ${inv('cos')})`)}$? Give a reason.`, ...tex('0'), worked: `$${inv('sin')} + ${inv('cos')} = \\frac{\\pi}{2}$, a constant. The two derivatives are opposites, so they add to $0$` };
        },
    ],
    Medium: [
        function chainInverse(rng) {
            const f = rc(rng, ['sin', 'cos']), a = ri(rng, 2, 7), t = `\\frac{${a}}{\\sqrt{1 - ${a * a}x^2}}`;
            return { clue: DIFF(rng)(inv(f, `${a}x`)), ...tex(f === 'sin' ? t : `-${t}`), worked: `Chain rule with $u = ${a}x$: $${f === 'sin' ? '' : '-'}\\frac{1}{\\sqrt{1 - u^2}} \\times ${a}$, and $u^2 = ${a * a}x^2$` };
        },
        function fractionInside(rng) {
            const f = rc(rng, ['sin', 'tan']), a = ri(rng, 2, 9);
            return { clue: DIFF(rng)(inv(f, `\\frac{x}{${a}}`)), ...tex(f === 'sin' ? `\\frac{1}{\\sqrt{${a * a} - x^2}}` : `\\frac{${a}}{${a * a} + x^2}`), worked: f === 'sin' ? `$\\frac{1}{${a}} \\times \\frac{1}{\\sqrt{1 - \\frac{x^2}{${a * a}}}}$. Take the $${a}$ inside the root as $${a}^2 = ${a * a}$` : `$\\frac{1}{${a}} \\times \\frac{1}{1 + \\frac{x^2}{${a * a}}}$. Multiply top and bottom by $${a}^2 = ${a * a}$` };
        },
        function parametricCurve(rng) {
            const a = ri(rng, 2, 7), b = ri(rng, 2, 7), t = ri(rng, 1, 4), k = rc(rng, [0, 1]);
            return k ? { clue: `A curve has $x = ${a}\\cos\\theta$ and $y = ${b}\\sin\\theta$. Find $\\frac{dy}{dx}$ in terms of $\\theta$.`, ...tex(`-${ratio(b, a) === '1' ? '' : ratio(b, a)}\\cot\\theta`), worked: `$\\frac{dy}{d\\theta} = ${b}\\cos\\theta$ and $\\frac{dx}{d\\theta} = -${a}\\sin\\theta$. Divide: $${b} \\div (-${a}) = ${ratio(-b, a)}$, and $\\frac{\\cos\\theta}{\\sin\\theta} = \\cot\\theta$` } : { clue: `A curve has $x = t^2 + ${a}$ and $y = t^3 - ${b}t$. Find the gradient at $t = ${t}$.`, ...tex(ratio(3 * t * t - b, 2 * t)), worked: `$\\frac{dy}{dx} = \\frac{3t^2 - ${b}}{2t}$. At $t = ${t}$: $\\frac{${3 * t * t} - ${b}}{${2 * t}} = ${ratio(3 * t * t - b, 2 * t)}$` };
        },
        function inverseGradient(rng) {
            const x = ri(rng, 1, 3), a = ri(rng, 1, 5), b = signed(rng, 1, 6), y = x ** 3 + a * x + b, m = 3 * x * x + a;
            return { clue: `$f(x) = x^3 + ${coef(a, 'x')} ${b < 0 ? '-' : '+'} ${Math.abs(b)}$, and $f(${x}) = ${y}$. Find the gradient of $y = f^{-1}(x)$ at $x = ${y}$.`, ...tex(ratio(1, m)), worked: `$f'(x) = 3x^2 + ${a}$, so $f'(${x}) = ${m}$. The inverse has the reciprocal gradient at $(${y}, ${x})$: $\\frac{1}{${m}}$` };
        },
        function productInverse(rng) {
            const [u, du, f] = rcFresh(rng, [['x', '', 'sin'], ['x', '', 'tan'], ['x^2', '2x', 'tan'], ['x^2', '2x', 'sin'], ['x^3', '3x^2', 'tan']], 'ext12 prod'), d = f === 'sin' ? '\\sqrt{1 - x^2}' : '1 + x^2';
            return { clue: DIFF(rng)(`${u}${inv(f)}`), ...tex(`${du}${inv(f)} + \\frac{${u}}{${d}}`), worked: `Product rule: the derivative of $${u}$ is $${du || 1}$, and the derivative of $${inv(f)}$ is $\\frac{1}{${d}}$` };
        },
    ],
    Hard: [
        function tangentInverse(rng) {
            const k = ri(rng, 1, 4), f = rc(rng, ['sin', 'tan']), sin = f === 'sin';
            return { clue: `Find the equation of the tangent to $y = ${coef(k, inv(f, sin ? '2x' : 'x'))}$ at $x = ${sin ? 0 : 1}$.`, ...tex(sin ? `y = ${2 * k}x` : `y = ${frac([k, 2], 'x')} + ${join(piTex(k, 4), `-${ratio(k, 2)}`)}`), worked: sin ? `$\\frac{dy}{dx} = \\frac{${2 * k}}{\\sqrt{1 - 4x^2}}$, which is $${2 * k}$ at $x = 0$\n$y = 0$ there\nThe tangent passes through the origin with gradient $${2 * k}$` : `$\\frac{dy}{dx} = \\frac{${k}}{1 + x^2}$, which is $${ratio(k, 2)}$ at $x = 1$\n$y = ${coef(k, '\\tan^{-1} 1').replace('1 1', '1')}$, which is $${piTex(k, 4)}$\n$y - ${piTex(k, 4)} = ${ratio(k, 2) === '1' ? '' : ratio(k, 2)}(x - 1)$` };
        },
        function zeroDerivative(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext12 dzero');
            return [{ clue: 'Show that $y = \\tan^{-1} x + \\tan^{-1}\\left(\\frac{1}{x}\\right)$, $x > 0$, has a derivative of $0$, and use this to find $y$.', ...tex('y = \\frac{\\pi}{2}'), worked: 'The derivative of the second term is $\\frac{1}{1 + \\frac{1}{x^2}} \\times \\left(-\\frac{1}{x^2}\\right)$, which is $-\\frac{1}{x^2 + 1}$\nIt cancels $\\frac{1}{1 + x^2}$, so $y$ is constant\nAt $x = 1$: $\\frac{\\pi}{4} + \\frac{\\pi}{4} = \\frac{\\pi}{2}$' },
                { clue: 'Show that $y = \\sin^{-1} x + \\cos^{-1} x$ has a derivative of $0$, and use this to find $y$.', ...tex('y = \\frac{\\pi}{2}'), worked: 'The derivatives are $\\frac{1}{\\sqrt{1 - x^2}}$ and $-\\frac{1}{\\sqrt{1 - x^2}}$\nThey add to $0$, so $y$ is constant\nAt $x = 0$: $0 + \\frac{\\pi}{2} = \\frac{\\pi}{2}$' },
                { clue: 'Show that $y = \\cos^{-1} x + \\cos^{-1}(-x)$ has a derivative of $0$, and use this to find $y$.', ...tex('y = \\pi'), worked: 'The derivative of $\\cos^{-1} x$ is $-\\frac{1}{\\sqrt{1 - x^2}}$, and of $\\cos^{-1}(-x)$ it is $\\frac{1}{\\sqrt{1 - x^2}}$\nThey add to $0$, so $y$ is constant\nAt $x = 0$: $\\frac{\\pi}{2} + \\frac{\\pi}{2} = \\pi$' }][k];
        },
        function proveDerivative(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext12 dproof');
            return [{ clue: 'Prove that the derivative of $\\sin^{-1} x$ is $\\frac{1}{\\sqrt{1 - x^2}}$.', ...say('Proof in the working'), worked: 'Let $y = \\sin^{-1} x$, so $x = \\sin y$ and $\\frac{dx}{dy} = \\cos y$\n$-\\frac{\\pi}{2} \\le y \\le \\frac{\\pi}{2}$, so $\\cos y \\ge 0$ and $\\cos y = \\sqrt{1 - \\sin^2 y}$, which is $\\sqrt{1 - x^2}$\n$\\frac{dy}{dx}$ is the reciprocal, $\\frac{1}{\\sqrt{1 - x^2}}$' },
                { clue: 'Prove that the derivative of $\\tan^{-1} x$ is $\\frac{1}{1 + x^2}$.', ...say('Proof in the working'), worked: 'Let $y = \\tan^{-1} x$, so $x = \\tan y$ and $\\frac{dx}{dy} = \\sec^2 y$\n$\\sec^2 y = 1 + \\tan^2 y$, which is $1 + x^2$\n$\\frac{dy}{dx}$ is the reciprocal, $\\frac{1}{1 + x^2}$' },
                { clue: 'Prove that the derivative of $\\cos^{-1} x$ is $-\\frac{1}{\\sqrt{1 - x^2}}$.', ...say('Proof in the working'), worked: 'Let $y = \\cos^{-1} x$, so $x = \\cos y$ and $\\frac{dx}{dy} = -\\sin y$\n$0 \\le y \\le \\pi$, so $\\sin y \\ge 0$ and $\\sin y = \\sqrt{1 - \\cos^2 y}$, which is $\\sqrt{1 - x^2}$\n$\\frac{dy}{dx}$ is the reciprocal, $-\\frac{1}{\\sqrt{1 - x^2}}$' }][k];
        },
        function composite(rng) {
            const [f, d, w] = rcFresh(rng, [['\\tan^{-1}(e^x)', '\\frac{e^x}{1 + e^{2x}}', ['e^x', 'e^x', '1 + (e^x)^2 = 1 + e^{2x}']], ['\\ln(\\tan^{-1} x)', '\\frac{1}{(1 + x^2)\\tan^{-1} x}', ['\\tan^{-1} x', '\\frac{1}{1 + x^2}', null]], ['e^{\\sin^{-1} x}', '\\frac{e^{\\sin^{-1} x}}{\\sqrt{1 - x^2}}', ['\\sin^{-1} x', '\\frac{1}{\\sqrt{1 - x^2}}', null]], ['(\\tan^{-1} x)^2', '\\frac{2\\tan^{-1} x}{1 + x^2}', ['\\tan^{-1} x', '\\frac{1}{1 + x^2}', null]], ['\\sin^{-1}(x^2)', '\\frac{2x}{\\sqrt{1 - x^4}}', ['x^2', '2x', '\\sqrt{1 - (x^2)^2} = \\sqrt{1 - x^4}']], ['\\tan^{-1}(x^3)', '\\frac{3x^2}{1 + x^6}', ['x^3', '3x^2', '1 + (x^3)^2 = 1 + x^6']]], 'ext12 comp d');
            return { clue: DIFF(rng)(f), ...tex(d), worked: `Use the chain rule with the inside $u = ${w[0]}$\n$\\frac{du}{dx} = ${w[1]}$${w[2] ? `, and the denominator is $${w[2]}$` : ''}\nMultiply: $${d}$` };
        },
        function parametricTangent(rng) {
            const a = ri(rng, 1, 5), t = signed(rng, 1, 5);
            return { clue: `Find the equation of the tangent to the parabola $x = ${2 * a}t$, $y = ${coef(a, 't^2')}$ at the point where $t = ${t}$.`, ...tex(`y = ${lin(t, -a * t * t)}`), worked: `$\\frac{dy}{dx} = \\frac{${2 * a}t}{${2 * a}}$, so the gradient is $${t}$\nThe point is $(${2 * a * t}, ${a * t * t})$\n$y - ${a * t * t} = ${coef(t, `(x - ${br(2 * a * t)})`)}$`.replace(`x - (${2 * a * t})`, `x + ${Math.abs(2 * a * t)}`) };
        },
    ],
};

// ── Integration by substitution ─────────────────────────────────────────────────
export const SUBSTITUTION = {
    Easy: [
        function powerLinear(rng) {
            const a = ri(rng, 2, 5), b = signed(rng, 1, 7), n = ri(rng, 3, 7);
            return { clue: `Find $\\int ${coef(a, `(${lin(a, b)})^${n}`)} \\, dx$, using $u = ${lin(a, b)}$.`, ...C(`\\frac{(${lin(a, b)})^${n + 1}}{${n + 1}}`), worked: `$du = ${a}\\,dx$, so it becomes $\\int u^${n}\\,du$, which is $\\frac{u^${n + 1}}{${n + 1}} + C$` };
        },
        function powerQuadratic(rng) {
            const c = signed(rng, 1, 9), n = ri(rng, 2, 6);
            return { clue: `Use the substitution $u = x^2 ${c < 0 ? '-' : '+'} ${Math.abs(c)}$ to find $\\int 2x(x^2 ${c < 0 ? '-' : '+'} ${Math.abs(c)})^${n} \\, dx$.`, ...C(`\\frac{(${poly([c, 0, 1])})^${n + 1}}{${n + 1}}`), worked: `$du = 2x\\,dx$, so it becomes $\\int u^${n}\\,du$. Add $1$ to the index: $${n} + 1 = ${n + 1}$` };
        },
        function findDu(rng) {
            const [u, d] = rcFresh(rng, [[`x^2 + ${ri(rng, 1, 9)}`, '2x'], ['\\sin x', '\\cos x'], ['\\ln x', '\\frac{1}{x}'], ['e^x', 'e^x'], ['\\tan x', '\\sec^2 x'], [`x^3 - ${ri(rng, 1, 9)}`, '3x^2'], ['\\cos x', '-\\sin x'], ['\\tan^{-1} x', '\\frac{1}{1 + x^2}']], 'ext12 du');
            return { clue: `If $u = ${u}$, write $du$ in terms of $x$ and $dx$.`, ...tex(`du = ${d}\\,dx`), worked: `$\\frac{du}{dx} = ${d}$, so $du = ${d}\\,dx$` };
        },
        function changeLimits(rng) {
            const c = signed(rng, 1, 6), a = ri(rng, 0, 2), b = a + ri(rng, 1, 3), f = (x) => x * x + c;
            return { clue: `An integral from $x = ${a}$ to $x = ${b}$ uses the substitution $u = ${poly([c, 0, 1])}$. What are the limits for $u$?`, ...say(`$${f(a)}$ to $${f(b)}$`), worked: `Put each limit in $u = ${poly([c, 0, 1])}$: $${a}^2 ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${f(a)}$ and $${b}^2 ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${f(b)}$` };
        },
        function trigPower(rng) {
            const n = ri(rng, 2, 8);
            return { clue: `Use $u = \\sin x$ to find $\\int \\sin^${n} x\\cos x \\, dx$.`, ...C(`\\frac{\\sin^${n + 1} x}{${n + 1}}`), worked: `$du = \\cos x\\,dx$, so it becomes $\\int u^${n}\\,du$, which is $\\frac{u^${n + 1}}{${n + 1}} + C$` };
        },
        function logForm(rng) {
            const c = ri(rng, 1, 9);
            return { clue: `Use $u = x^2 + ${c}$ to find $\\int \\frac{2x}{x^2 + ${c}} \\, dx$.`, ...C(`\\ln(x^2 + ${c})`), worked: `$du = 2x\\,dx$, so it becomes $\\int \\frac{1}{u}\\,du = \\ln|u| + C$, and $x^2 + ${c}$ is always positive` };
        },
    ],
    Medium: [
        function adjustConstant(rng) {
            const c = signed(rng, 1, 9), n = ri(rng, 2, 5), k = ri(rng, 1, 5), v = [k, 2 * (n + 1)];
            return { clue: `Use $u = ${poly([c, 0, 1])}$ to find $\\int ${coef(k, 'x')}(${poly([c, 0, 1])})^${n} \\, dx$.`, ...C(frac(v, `(${poly([c, 0, 1])})^${n + 1}`)), worked: `$du = 2x\\,dx$, so $${coef(k, 'x')}\\,dx = ${ratio(k, 2) === '1' ? '' : ratio(k, 2)}\\,du$. Then $${ratio(k, 2)} \\times \\frac{1}{${n + 1}} = ${ratio(...v)}$` };
        },
        function definitePower(rng) {
            const a = rc(rng, [2, 3, 4]), b = ri(rng, 1, 3), n = ri(rng, 2, 3), hi = 1, u0 = b, u1 = a * hi + b, v = [u1 ** (n + 1) - u0 ** (n + 1), a * (n + 1)];
            return { clue: `Use $u = ${lin(a, b)}$ to evaluate $\\int_0^1 (${lin(a, b)})^${n} \\, dx$.`, ...tex(ratio(...v)), worked: `The limits become $${u0}$ and $${u1}$, and $dx = \\frac{1}{${a}}\\,du$\n$\\frac{1}{${a}}${bar(`\\frac{u^${n + 1}}{${n + 1}}`, u0, u1)}$ is $\\frac{${u1 ** (n + 1)} - ${u0 ** (n + 1)}}{${a * (n + 1)}} = ${ratio(...v)}$` };
        },
        function rootForm(rng) {
            const c = signed(rng, 1, 9), k = ri(rng, 1, 4);
            return { clue: `Use $u = ${poly([c, 0, 1])}$ to find $\\int \\frac{${coef(k, 'x')}}{\\sqrt{${poly([c, 0, 1])}}} \\, dx$.`, ...C(coef(k, `\\sqrt{${poly([c, 0, 1])}}`)), worked: `$${coef(k, 'x')}\\,dx = ${ratio(k, 2) === '1' ? '' : ratio(k, 2)}\\,du$, and the integral of $u^{-\\frac{1}{2}}$ is $2u^{\\frac{1}{2}}$. $${ratio(k, 2)} \\times 2 = ${k}$` };
        },
        function expForm(rng) {
            const [f, u, du, v] = rcFresh(rng, [['xe^{x^2}', 'x^2', '2x', '\\frac{1}{2}e^{x^2}'], ['e^{\\sin x}\\cos x', '\\sin x', '\\cos x', 'e^{\\sin x}'], ['\\frac{(\\ln x)^2}{x}', '\\ln x', '\\frac{1}{x}', '\\frac{1}{3}(\\ln x)^3'], ['x^2e^{x^3}', 'x^3', '3x^2', '\\frac{1}{3}e^{x^3}'], ['\\sec^2 x\\tan^3 x', '\\tan x', '\\sec^2 x', '\\frac{1}{4}\\tan^4 x'], ['\\frac{\\tan^{-1} x}{1 + x^2}', '\\tan^{-1} x', '\\frac{1}{1 + x^2}', '\\frac{1}{2}(\\tan^{-1} x)^2'], ['\\frac{e^x}{e^x + 1}', 'e^x + 1', 'e^x', '\\ln(e^x + 1)']], 'ext12 sub mix');
            return { clue: `Find $\\int ${f} \\, dx$, using the substitution $u = ${u}$.`, ...C(v), worked: `$du = ${du}\\,dx$. Write the integral in $u$, integrate, and put $u = ${u}$ back: $${v} + C$` };
        },
        function limitsTrig(rng) {
            const n = ri(rng, 1, 5), f = rc(rng, ['sin', 'cos']), hi = '\\frac{\\pi}{2}';
            return { clue: f === 'sin' ? `Use $u = \\sin x$ to evaluate $\\int_0^{${hi}} ${n === 1 ? '\\sin x' : `\\sin^${n} x`}\\cos x \\, dx$.` : `Use $u = \\cos x$ to evaluate $\\int_0^{${hi}} ${n === 1 ? '\\cos x' : `\\cos^${n} x`}\\sin x \\, dx$.`, ...tex(ratio(1, n + 1)), worked: f === 'sin' ? `The limits become $0$ and $1$: ${n === 1 ? '$\\int_0^1 u\\,du$' : `$\\int_0^1 u^${n}\\,du$`} is $${bar(`\\frac{u^${n + 1}}{${n + 1}}`, 0, 1)}$, and its value is $${ratio(1, n + 1)}$` : `$du = -\\sin x\\,dx$, and the limits become $1$ and $0$. Swapping them removes the minus: ${n === 1 ? '$\\int_0^1 u\\,du$' : `$\\int_0^1 u^${n}\\,du$`} is $${ratio(1, n + 1)}$` };
        },
    ],
    Hard: [
        function replaceX(rng) {
            const a = ri(rng, 1, 5), n = ri(rng, 3, 6), s = rc(rng, [1, -1]), u = `x ${s > 0 ? '+' : '-'} ${a}`;
            return { clue: `Use $u = ${u}$ to find $\\int x(${u})^${n} \\, dx$.`, ...C(join(frac([1, n + 2], `(${u})^${n + 2}`), frac([-s * a, n + 1], `(${u})^${n + 1}`))), worked: `$x = u ${s > 0 ? '-' : '+'} ${a}$ and $dx = du$\nIt becomes $\\int (u^${n + 1} ${s > 0 ? '-' : '+'} ${coef(a, `u^${n}`)})\\,du$\nIntegrate each term, and put $u = ${u}$ back: the coefficients are $\\frac{1}{${n + 2}}$ and $${ratio(-s * a, n + 1)}$` };
        },
        function rootSubstitution(rng) {
            const a = ri(rng, 1, 3), b = ri(rng, a + 1, 4), c = ri(rng, 1, 5), A = a * a - c, B = b * b - c, F = (u) => [2 * u ** 3 - 6 * c * u, 3], v = [F(b)[0] - F(a)[0], 3];   // ∫ x/√(x + c) dx from A to B
            return { clue: `Use $u = \\sqrt{x + ${c}}$ to evaluate $\\int_{${A}}^{${B}} \\frac{x}{\\sqrt{x + ${c}}} \\, dx$.`, ...tex(ratio(...v)), worked: `$x = u^2 - ${c}$ and $dx = 2u\\,du$, and the limits become $${a}$ and $${b}$\n$\\int_{${a}}^{${b}} 2(u^2 - ${c})\\,du = ${bar(`\\frac{2u^3}{3} - ${2 * c}u`, a, b)}$\n${F(a)[0] ? `$${ratio(...F(b))} - ${/^-/.test(ratio(...F(a))) ? `\\left(${ratio(...F(a))}\\right)` : ratio(...F(a))} = ${ratio(...v)}$` : `The lower limit gives $0$, so the value is $${ratio(...v)}$`}` };
        },
        function trigSubstitution(rng) {
            const a = ri(rng, 1, 5), k = rcFresh(rng, [0, 1], 'ext12 trigsub'), n = a * a;
            return k ? { clue: `Use $x = ${coef(a, '\\sin\\theta')}$ to evaluate $\\int_0^{${a}} \\sqrt{${n} - x^2} \\, dx$.`, ...tex(piTex(n, 4)), worked: `$dx = ${coef(a, '\\cos\\theta')}\\,d\\theta$, and $\\sqrt{${n} - x^2} = ${coef(a, '\\cos\\theta')}$. The limits are $0$ and $\\frac{\\pi}{2}$\n$\\int_0^{\\frac{\\pi}{2}} ${coef(n, '\\cos^2\\theta')}\\,d\\theta = ${ratio(n, 2)}\\left[\\theta + \\frac{1}{2}\\sin 2\\theta\\right]_0^{\\frac{\\pi}{2}}$\n$${ratio(n, 2)} \\times \\frac{\\pi}{2} = ${piTex(n, 4)}$, a quarter of a circle of radius $${a}$` } : { clue: `Use $x = ${coef(a, '\\tan\\theta')}$ to evaluate $\\int_0^{${a}} \\frac{1}{x^2 + ${n}} \\, dx$.`, ...tex(piTex(1, 4 * a)), worked: `$dx = ${coef(a, '\\sec^2\\theta')}\\,d\\theta$, and $x^2 + ${n} = ${coef(n, '\\sec^2\\theta')}$. The limits are $0$ and $\\frac{\\pi}{4}$\n${a === 1 ? 'The integral becomes $\\int_0^{\\frac{\\pi}{4}} d\\theta$' : `The integral becomes $\\int_0^{\\frac{\\pi}{4}} \\frac{1}{${a}}\\,d\\theta$`}\nIts value is $${piTex(1, 4 * a)}$` };
        },
        function expSubstitution(rng) {
            const a = ri(rng, 1, 5);
            return { clue: `Use $u = e^x$ to find $\\int \\frac{e^x}{e^{2x} + ${a * a}} \\, dx$.`, ...C(a === 1 ? '\\tan^{-1}(e^x)' : `\\frac{1}{${a}}\\tan^{-1}\\left(\\frac{e^x}{${a}}\\right)`), worked: `$du = e^x\\,dx$ and $e^{2x} = u^2$\nIt becomes $\\int \\frac{1}{u^2 + ${a * a}}\\,du$\n$${a * a} = ${a}^2$, so the integral is ${a === 1 ? '$\\tan^{-1} u + C$' : `$\\frac{1}{${a}}\\tan^{-1}\\frac{u}{${a}} + C$`}` };
        },
        function oddPower(rng) {
            const f = rc(rng, ['sin', 'cos']), k = ri(rng, 1, 6), s = f === 'sin';
            return { clue: `Use $u = \\${s ? 'cos' : 'sin'} x$ to find $\\int ${coef(k, `\\${f}^3 x`)} \\, dx$.`, ...C(s ? join(frac([k, 3], '\\cos^3 x'), coef(-k, '\\cos x')) : join(coef(k, '\\sin x'), frac([-k, 3], '\\sin^3 x'))), worked: `$\\${f}^3 x = (1 - \\${s ? 'cos' : 'sin'}^2 x)\\${f} x$, and $du = ${s ? '-\\sin' : '\\cos'} x\\,dx$\nIt becomes $${s ? '-' : ''}\\int ${k === 1 ? '' : k}(1 - u^2)\\,du$\nThis is $${s ? join(coef(-k, 'u'), frac([k, 3], 'u^3')) : join(coef(k, 'u'), frac([-k, 3], 'u^3'))} + C$` };
        },
    ],
};

// ── Integrals giving inverse trigonometric functions ────────────────────────────
export const INV_INTEGRALS = {
    Easy: [
        function arcsine(rng) {
            const a = ri(rng, 2, 12);
            return { clue: INT(rng)(`\\frac{1}{\\sqrt{${a * a} - x^2}}`), ...C(inv('sin', `\\frac{x}{${a}}`)), worked: `$${a * a} = ${a}^2$, so this is the standard form with $a = ${a}$` };
        },
        function arctangent(rng) {
            const a = ri(rng, 2, 12);
            return { clue: INT(rng)(`\\frac{${a}}{${a * a} + x^2}`), ...C(inv('tan', `\\frac{x}{${a}}`)), worked: `$${a * a} = ${a}^2$, so this is the standard form $\\frac{a}{a^2 + x^2}$ with $a = ${a}$` };
        },
        function multiple(rng) {
            const k = ri(rng, 2, 9), f = rc(rng, ['sin', 'tan']);
            return { clue: INT(rng)(f === 'sin' ? `\\frac{${k}}{\\sqrt{1 - x^2}}` : `\\frac{${k}}{1 + x^2}`), ...C(coef(k, inv(f))), worked: `Take out $${k}$. What is left is the derivative of $${inv(f)}$` };
        },
        function definiteStandard(rng) {
            const a = ri(rng, 1, 9), k = rc(rng, [0, 1]);
            return k ? { clue: `Evaluate $\\int_0^{${a}} \\frac{${a}}{${a * a} + x^2} \\, dx$.`, ...tex('\\frac{\\pi}{4}'), worked: `$${bar(a === 1 ? '\\tan^{-1} x' : `\\tan^{-1}\\frac{x}{${a}}`, 0, a)}$ is $\\frac{\\pi}{4}$, since the lower limit gives $0$` } : { clue: `Evaluate $\\int_0^{${a}} \\frac{1}{\\sqrt{${4 * a * a} - x^2}} \\, dx$.`, ...tex('\\frac{\\pi}{6}'), worked: `$${bar(`\\sin^{-1}\\frac{x}{${2 * a}}`, 0, a)}$: at the top $\\sin^{-1}\\frac{1}{2}$ is $\\frac{\\pi}{6}$, and at the bottom it is $0$` };
        },
        function whichForm(rng) {
            const a = ri(rng, 2, 9), s = a * a, [q, v, w] = rcFresh(rng, [[`\\frac{1}{\\sqrt{${s} - x^2}}`, `\\sin^{-1}\\frac{x}{${a}} + C`, 'A root of $a^2 - x^2$ on the bottom gives an inverse sine'], [`\\frac{${a}}{${s} + x^2}`, `\\tan^{-1}\\frac{x}{${a}} + C`, 'A sum $a^2 + x^2$ with no root gives an inverse tangent'], [`-\\frac{1}{\\sqrt{${s} - x^2}}`, `\\cos^{-1}\\frac{x}{${a}} + C`, 'The derivative of an inverse cosine has the same root with a minus sign']], 'ext12 which int');
            return { ...mcq(rng, `Which is $\\int ${q} \\, dx$?`, [v, ...[`\\sin^{-1}\\frac{x}{${a}} + C`, `\\tan^{-1}\\frac{x}{${a}} + C`, `\\cos^{-1}\\frac{x}{${a}} + C`, `\\ln(${s} + x^2) + C`].filter(t => t !== v)].map(t => `$${t}$`)), worked: w };
        },
    ],
    Medium: [
        function arctanScaled(rng) {
            const a = ri(rng, 2, 9), k = ri(rng, 1, 9), v = ratio(k, a);
            return k === a ? null : { clue: INT(rng)(`\\frac{${k}}{x^2 + ${a * a}}`), ...C(`${v === '1' ? '' : v}${inv('tan', `\\frac{x}{${a}}`)}`), worked: `Write it as $${v} \\times \\frac{${a}}{${a * a} + x^2}$, which has the standard form with $a = ${a}$` };
        },
        function coefficientInside(rng) {
            const b = ri(rng, 2, 7), a = ri(rng, 1, 7), f = rc(rng, ['sin', 'tan']), v = f === 'sin' ? [1, b] : [1, a * b], g = gcd(a, b);
            return g > 1 ? null : { clue: INT(rng)(f === 'sin' ? `\\frac{1}{\\sqrt{${a * a} - ${b * b}x^2}}` : `\\frac{1}{${a * a} + ${b * b}x^2}`), ...C(`\\frac{1}{${v[1]}}${inv(f, a === 1 ? `${b}x` : `\\frac{${b}x}{${a}}`)}`), worked: `Let $u = ${b}x$, so $dx = \\frac{1}{${b}}\\,du$. ${f === 'sin' ? `The rest is the standard form with $a = ${a}$` : `The rest gives $\\frac{1}{${a}}$ times an inverse tangent: $${b} \\times ${a} = ${a * b}$`}` };
        },
        function definiteScaled(rng) {
            const a = ri(rng, 1, 5), k = ri(rng, 1, 8), [hi, d] = rc(rng, [[1, 45], ['\\sqrt{3}', 60]]), top = hi === 1 ? String(a) : coef(a, hi);
            return { clue: `Find the exact value of $\\int_0^{${top}} \\frac{${k}}{x^2 + ${a * a}} \\, dx$.`, ...tex(piTex(k * d, 180 * a)), worked: `$${ratio(k, a) === '1' ? '' : ratio(k, a)}${bar(a === 1 ? '\\tan^{-1} x' : `\\tan^{-1}\\frac{x}{${a}}`, 0, top)}$ is $${ratio(k, a)} \\times ${rad(d)} = ${piTex(k * d, 180 * a)}$` };
        },
        function arcsineLimits(rng) {
            const a = ri(rng, 1, 6), [lo, hi, p, q] = rc(rng, [[`-${a}`, `${a}`, -30, 30], ['0', coef(a, '\\sqrt{3}'), 0, 60], [`${a}`, coef(a, '\\sqrt{3}'), 30, 60], ['0', coef(a, '\\sqrt{2}'), 0, 45]]);
            return { clue: `Find the exact value of $\\int_{${lo}}^{${hi}} \\frac{1}{\\sqrt{${4 * a * a} - x^2}} \\, dx$.`, ...tex(rad(q - p)), worked: `$${bar(`\\sin^{-1}\\frac{x}{${2 * a}}`, lo, hi)}$ is $${p ? `${rad(q)} - ${p < 0 ? `\\left(${rad(p)}\\right)` : rad(p)} = ` : ''}${rad(q - p)}$` };
        },
        function areaUnder(rng) {
            const a = ri(rng, 1, 6), k = ri(rng, 1, 6);
            return { clue: `Find the exact area between $y = \\frac{${k * a}}{x^2 + ${a * a}}$ and the $x$-axis from $x = -${a}$ to $x = ${a}$.`, ...tex(`${piTex(k, 2)} \\text{ square units}`), worked: `The curve is above the axis. $${k === 1 ? '' : k}${bar(a === 1 ? '\\tan^{-1} x' : `\\tan^{-1}\\frac{x}{${a}}`, -a, a)}$ is $${k} \\times \\left(\\frac{\\pi}{4} + \\frac{\\pi}{4}\\right) = ${piTex(k, 2)}$`, answerDiagram: { type: 'curves', essential: true, x: [-2 * a, 2 * a], y: [0, 1.25 * k / a], W: 176, H: 110, curves: [{ f: 'quot', p: [{ f: 'poly', c: [k * a] }, { f: 'poly', c: [a * a, 0, 1] }] }], shade: [{ on: 0, x: [-a, a] }], xTicks: [{ at: -a, s: `-${a}` }, { at: a, s: `${a}` }], yTicks: Number.isInteger(2 * k / a) ? [{ at: k / a, s: String(k / a) }] : [] } };
        },
    ],
    Hard: [
        function completeSquare(rng) {
            const h = signed(rng, 1, 5), a = ri(rng, 1, 6), c = h * h + a * a;
            return { clue: `Complete the square to find $\\int \\frac{1}{${poly([c, -2 * h, 1])}} \\, dx$.`, ...C(a === 1 ? `\\tan^{-1}(${lin(1, -h)})` : `\\frac{1}{${a}}\\tan^{-1}\\left(\\frac{${lin(1, -h)}}{${a}}\\right)`), worked: `$${poly([c, -2 * h, 1])} = (${lin(1, -h)})^2 + ${a * a}$\nLet $u = ${lin(1, -h)}$, so $du = dx$\n$\\int \\frac{1}{u^2 + ${a * a}}\\,du$ has the standard form with $a = ${a}$` };
        },
        function splitFraction(rng) {
            const a = ri(rng, 2, 7), k = 2 * ri(rng, 1, 4), m = ri(rng, 1, 9), v = ratio(m, a);
            return { clue: `Split the fraction to find $\\int \\frac{${k}x + ${m}}{x^2 + ${a * a}} \\, dx$.`, ...C(`${k === 2 ? '' : k / 2}\\ln(x^2 + ${a * a}) + ${v === '1' ? '' : v}${inv('tan', `\\frac{x}{${a}}`)}`), worked: `$\\frac{${k}x}{x^2 + ${a * a}} + \\frac{${m}}{x^2 + ${a * a}}$\nThe first is $${k / 2}$ times $\\frac{2x}{x^2 + ${a * a}}$, which gives a logarithm\nThe second is $${v}$ times $\\frac{${a}}{x^2 + ${a * a}}$, which gives $${inv('tan', `\\frac{x}{${a}}`)}$` };
        },
        function fromDerivative(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext12 from d');
            return [{ clue: 'Show that the derivative of $x\\tan^{-1} x$ is $\\tan^{-1} x + \\frac{x}{1 + x^2}$. Hence find $\\int \\tan^{-1} x \\, dx$.', ...C('x\\tan^{-1} x - \\frac{1}{2}\\ln(1 + x^2)'), worked: 'The product rule gives the derivative shown\nIntegrate both sides: $x\\tan^{-1} x = \\int \\tan^{-1} x\\,dx + \\int \\frac{x}{1 + x^2}\\,dx$\nThe last integral is $\\frac{1}{2}\\ln(1 + x^2)$. Take it away' },
                { clue: 'Show that the derivative of $x\\sin^{-1} x$ is $\\sin^{-1} x + \\frac{x}{\\sqrt{1 - x^2}}$. Hence find $\\int \\sin^{-1} x \\, dx$.', ...C('x\\sin^{-1} x + \\sqrt{1 - x^2}'), worked: 'The product rule gives the derivative shown\nIntegrate both sides: $x\\sin^{-1} x = \\int \\sin^{-1} x\\,dx + \\int \\frac{x}{\\sqrt{1 - x^2}}\\,dx$\nThe last integral is $-\\sqrt{1 - x^2}$. Take it away' },
                { clue: 'Show that the derivative of $x\\cos^{-1} x$ is $\\cos^{-1} x - \\frac{x}{\\sqrt{1 - x^2}}$. Hence find $\\int \\cos^{-1} x \\, dx$.', ...C('x\\cos^{-1} x - \\sqrt{1 - x^2}'), worked: 'The product rule gives the derivative shown\nIntegrate both sides: $x\\cos^{-1} x = \\int \\cos^{-1} x\\,dx - \\int \\frac{x}{\\sqrt{1 - x^2}}\\,dx$\nThe last integral is $-\\sqrt{1 - x^2}$, so the answer is $x\\cos^{-1} x - \\sqrt{1 - x^2} + C$' }][k];
        },
        function unknownLimit(rng) {
            const a = ri(rng, 2, 9), d = rc(rng, [30, 45, 60]), v = { 30: `\\frac{${a}}{\\sqrt{3}}`, 45: `${a}`, 60: coef(a, '\\sqrt{3}') }[d];
            return { clue: `Find $k > 0$ if $\\int_0^k \\frac{${a}}{x^2 + ${a * a}} \\, dx = ${rad(d)}$.`, ...tex(`k = ${v}`), worked: `The integral is $\\tan^{-1}\\frac{x}{${a}}$, which is $0$ at $x = 0$\n$\\tan^{-1}\\frac{k}{${a}} = ${rad(d)}$, so $\\frac{k}{${a}} = ${exact('tan', d)}$\n$k = ${v}$` };
        },
        function squareRootShift(rng) {
            const h = ri(rng, 1, 6), a = ri(rng, h, 8), c = a * a - h * h;
            return { clue: `Write $${c ? `${c} + ` : ''}${2 * h}x - x^2$ in the form $a^2 - (x - h)^2$. Hence find $\\int \\frac{1}{\\sqrt{${c ? `${c} + ` : ''}${2 * h}x - x^2}} \\, dx$.`, ...C(`\\sin^{-1}\\left(\\frac{x - ${h}}{${a}}\\right)`), worked: `$${c ? `${c} + ` : ''}${2 * h}x - x^2 = ${a * a} - (x - ${h})^2$\nLet $u = x - ${h}$, so $du = dx$\n$\\int \\frac{1}{\\sqrt{${a * a} - u^2}}\\,du$ has the standard form with $a = ${a}$` };
        },
    ],
};

// ── Integrating sin² and cos² ───────────────────────────────────────────────────
export const SQUARES_INT = {
    Easy: [
        function identity(rng) {
            const f = rc(rng, ['sin', 'cos']), n = ri(rng, 1, 6), t = wrapX(n);
            return { clue: `Write $\\${f}^2 ${t}$ in terms of $\\cos ${2 * n}x$.`, ...tex(`\\frac{1}{2}(1 ${f === 'sin' ? '-' : '+'} \\cos ${2 * n}x)`), worked: `Rearrange $\\cos 2\\theta = ${f === 'sin' ? '1 - 2\\sin^2\\theta' : '2\\cos^2\\theta - 1'}$ with $\\theta = ${t}$, so $2\\theta = ${2 * n}x$` };
        },
        function basic(rng) {
            const f = rc(rng, ['sin', 'cos']), k = ri(rng, 1, 4) * 2;
            return { clue: INT(rng)(coef(k, `\\${f}^2 x`)), ...C(join(coef(k / 2, 'x'), frac([f === 'sin' ? -k : k, 4], '\\sin 2x'))), worked: `$\\${f}^2 x = \\frac{1}{2}(1 ${f === 'sin' ? '-' : '+'} \\cos 2x)$, so integrate $${k / 2}(1 ${f === 'sin' ? '-' : '+'} \\cos 2x)$. $${k / 2} \\times \\frac{1}{2} = ${ratio(k, 4)}$` };
        },
        function sumIntegral(rng) {
            const k = ri(rng, 2, 9);
            return { clue: INT(rng)(`(${k}\\sin^2 x + ${k}\\cos^2 x)`), ...C(`${k}x`), worked: `$\\sin^2 x + \\cos^2 x = 1$, so the function is just $${k}$` };
        },
        function differenceIntegral(rng) {
            const n = ri(rng, 1, 5), t = wrapX(n);
            return { clue: INT(rng)(`(\\cos^2 ${t} - \\sin^2 ${t})`), ...C(`\\frac{1}{${2 * n}}\\sin ${2 * n}x`), worked: `It is $\\cos ${2 * n}x$, by the double angle identity. Divide by $${2 * n}$ when integrating` };
        },
        function whichIdentity(rng) {
            const f = rc(rng, ['sin', 'cos']);
            return { ...mcq(rng, `Which identity helps you to find $\\int \\${f}^2 x \\, dx$?`, [f === 'sin' ? '$\\sin^2 x = \\frac{1}{2}(1 - \\cos 2x)$' : '$\\cos^2 x = \\frac{1}{2}(1 + \\cos 2x)$', f === 'sin' ? '$\\sin^2 x = \\frac{1}{2}(1 + \\cos 2x)$' : '$\\cos^2 x = \\frac{1}{2}(1 - \\cos 2x)$', `$\\${f}^2 x = 1 - \\${f === 'sin' ? 'cos' : 'sin'}^2 x$`, '$\\sin 2x = 2\\sin x\\cos x$']), worked: 'It leaves a constant and a cosine, and both have standard integrals' };
        },
    ],
    Medium: [
        function multipleAngle(rng) {
            const f = rc(rng, ['sin', 'cos']), n = ri(rng, 2, 6);
            return { clue: INT(rng)(`\\${f}^2 ${n}x`), ...C(join('\\frac{x}{2}', frac([f === 'sin' ? -1 : 1, 4 * n], `\\sin ${2 * n}x`))), worked: `$\\${f}^2 ${n}x = \\frac{1}{2}(1 ${f === 'sin' ? '-' : '+'} \\cos ${2 * n}x)$. Integrate: $\\frac{1}{2} \\times \\frac{1}{${2 * n}} = \\frac{1}{${4 * n}}$` };
        },
        function definiteFull(rng) {
            const f = rc(rng, ['sin', 'cos']), k = ri(rng, 1, 8), [hi, d] = rc(rng, [['\\pi', 1], ['\\frac{\\pi}{2}', 2], ['2\\pi', 0.5]]), v = [k, 2 * d];
            return { clue: `Evaluate $\\int_0^{${hi}} ${coef(k, `\\${f}^2 x`)} \\, dx$.`, ...tex(d === 0.5 ? coef(k, '\\pi') : piTex(...v)), worked: `$${ratio(k, 2) === '1' ? '' : ratio(k, 2)}${bar(`x ${f === 'sin' ? '-' : '+'} \\frac{1}{2}\\sin 2x`, 0, hi)}$. The sine is $0$ at both limits, so the value is $${ratio(k, 2)} \\times ${hi} = ${d === 0.5 ? coef(k, '\\pi') : piTex(...v)}$` };
        },
        function definiteQuarter(rng) {
            const f = rc(rng, ['sin', 'cos']), k = 4 * ri(rng, 1, 4), s = f === 'sin' ? '-' : '+';
            return { clue: `Find the exact value of $\\int_0^{\\frac{\\pi}{4}} ${k}\\${f}^2 x \\, dx$.`, ...tex(`${piTex(k, 8)} ${s} ${k / 4}`), worked: `$${k / 2}${bar(`x ${s} \\frac{1}{2}\\sin 2x`, 0, '\\frac{\\pi}{4}')}$ is $${k / 2}\\left(\\frac{\\pi}{4} ${s} \\frac{1}{2}\\right)$, which is $${piTex(k, 8)} ${s} ${k / 4}$` };
        },
        function squareOfSum(rng) {
            const s = rc(rng, [1, -1]), k = ri(rng, 1, 4);
            return { clue: INT(rng)(`${k === 1 ? '' : k}(\\sin x ${s > 0 ? '+' : '-'} \\cos x)^2`), ...C(join(coef(k, 'x'), frac([-s * k, 2], '\\cos 2x'))), worked: `Expand: $\\sin^2 x + \\cos^2 x ${s > 0 ? '+' : '-'} 2\\sin x\\cos x = 1 ${s > 0 ? '+' : '-'} \\sin 2x$. ${k > 1 ? `Multiply by $${k}$ and integrate` : 'Integrate each term'}` };
        },
        function productSquare(rng) {
            const k = 8 * ri(rng, 1, 3);
            return { clue: `Use $\\sin 2x = 2\\sin x\\cos x$ to find $\\int ${k}\\sin^2 x\\cos^2 x \\, dx$.`, ...C(join(coef(k / 8, 'x'), frac([-k, 32], '\\sin 4x'))), worked: `$\\sin^2 x\\cos^2 x = \\frac{1}{4}\\sin^2 2x$, which is $\\frac{1}{8}(1 - \\cos 4x)$. Multiply by $${k}$: $${k / 8}(1 - \\cos 4x)$, and $${k / 8} \\div 4 = ${ratio(k, 32)}$`.replace('$1(1 -', '$(1 -') };
        },
    ],
    Hard: [
        function volumeSine(rng) {
            const k = ri(rng, 1, 5), f = rc(rng, ['sin', 'cos']), hi = f === 'sin' ? '\\pi' : '\\frac{\\pi}{2}', q = f === 'sin' ? 2 : 4, v = [k * k, q];
            return { clue: `The region under $y = ${coef(k, `\\${f} x`)}$ from $x = 0$ to $x = ${hi}$ is rotated about the $x$-axis. Find the exact volume.`, ...tex(frac(v, '\\pi^2')), worked: `$V = \\pi\\int_0^{${hi}} ${coef(k * k, `\\${f}^2 x`)}\\,dx$\n$\\pi \\times ${ratio(k * k, 2)}${bar(`x ${f === 'sin' ? '-' : '+'} \\frac{1}{2}\\sin 2x`, 0, hi)}$\n$\\pi \\times ${ratio(k * k, 2)} \\times ${hi} = ${frac(v, '\\pi^2')}$` };
        },
        function fourthPower(rng) {
            const f = rc(rng, ['sin', 'cos']), s = f === 'sin' ? '-' : '+', k = 8 * ri(rng, 1, 2);
            return { clue: `Use the identity for $\\${f}^2 x$ twice to find $\\int ${k}\\${f}^4 x \\, dx$.`, ...C(`${3 * k / 8}x ${s} ${k === 8 ? 2 : 4}\\sin 2x + ${k === 8 ? '\\frac{1}{4}' : '\\frac{1}{2}'}\\sin 4x`), worked: `$\\${f}^4 x = \\frac{1}{4}(1 ${s} \\cos 2x)^2$, which is $\\frac{1}{4}(1 ${s} 2\\cos 2x + \\cos^2 2x)$\n$\\cos^2 2x = \\frac{1}{2}(1 + \\cos 4x)$, so $${k}\\${f}^4 x = ${3 * k / 8} ${s} ${k / 2}\\cos 2x + ${k / 8 === 1 ? '' : k / 8}\\cos 4x$\nIntegrate each term: $${k / 2} \\div 2 = ${k / 4}$ and $${k / 8} \\div 4 = ${ratio(k, 32)}$` };
        },
        function areaBetween(rng) {
            const k = ri(rng, 1, 4) * 2;
            return { clue: `Find the exact area between $y = ${coef(k, '\\cos^2 x')}$ and $y = ${coef(k, '\\sin^2 x')}$ from $x = 0$ to $x = \\frac{\\pi}{4}$.`, ...tex(`${k / 2} \\text{ square unit${k === 2 ? '' : 's'}}`), worked: `$\\cos^2 x \\ge \\sin^2 x$ on this interval, and their difference is $\\cos 2x$\n$\\int_0^{\\frac{\\pi}{4}} ${k}\\cos 2x\\,dx = ${k / 2 === 1 ? '' : k / 2}${bar('\\sin 2x', 0, '\\frac{\\pi}{4}')}$\n$\\sin\\frac{\\pi}{2} = 1$ and $\\sin 0 = 0$, so the area is $${k / 2}$` };
        },
        function unknownConstant(rng) {
            const k = ri(rng, 2, 9), f = rc(rng, ['sin', 'cos']);
            return { clue: `$\\int_0^{\\pi} k\\${f}^2 ${wrapX(ri(rng, 1, 3))} \\, dx = ${piTex(k, 2)}$. Find $k$.`, ...tex(`k = ${k}`), worked: `Replace the square by $\\frac{1}{2}(1 ${f === 'sin' ? '-' : '+'} \\cos\\ldots)$\nOver $0$ to $\\pi$ the cosine part gives $0$, so the integral is $\\frac{k\\pi}{2}$\n$\\frac{k\\pi}{2} = ${piTex(k, 2)}$, so $k = ${k}$` };
        },
        function withAlgebra(rng) {
            const a = ri(rng, 1, 5), f = rc(rng, ['sin', 'cos']), s = f === 'sin' ? -1 : 1;
            return { clue: `Expand and integrate: $\\int (${a} + \\${f} x)^2 \\, dx$.`, ...C(join(frac([2 * a * a + 1, 2], 'x'), f === 'sin' ? coef(-2 * a, '\\cos x') : coef(2 * a, '\\sin x'), frac([s, 4], '\\sin 2x'))), worked: `$(${a} + \\${f} x)^2 = ${a * a} + ${2 * a}\\${f} x + \\${f}^2 x$\n$\\${f}^2 x = \\frac{1}{2}(1 ${f === 'sin' ? '-' : '+'} \\cos 2x)$, so the constants add to $${a * a} + \\frac{1}{2} = ${ratio(2 * a * a + 1, 2)}$\nIntegrate each term, with $\\frac{1}{2} \\times \\frac{1}{2} = \\frac{1}{4}$ for the last` };
        },
    ],
};
