// generators/topics/senior/adv11Logs.js — Year 11 Advanced, Exponential and logarithmic functions (MAV-11-07, 08).
//   Easy   — one law, one reading from a graph
//   Medium — laws together, an equation in two steps, a shifted graph
//   Hard   — a hidden quadratic, a model to fit, a proof

import { mcq, rc, rcFresh, ri, round, gcd } from '../../genUtils.js';
import { amount, cashTex, onEdge, say, thin } from '../../shared/senior.js';
import { br, pt, ratio } from '../../shared/lineTex.js';
import { coef, factors, join, lin, poly, pow, roots, tex } from '../../shared/calcTex.js';
import { fourChoices } from '../../../core/choices.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const L = (b, t) => (b === 'e' ? `\\ln ${/^[\d.a-z]+$/.test(t) ? t : /\\frac/.test(t) ? `\\left(${t}\\right)` : `(${t})`}` : `\\log_{${b}} ${/^[\d.a-z]+(\^\d)?$/.test(t) || /^\\sqrt\{[^{}]*\}$/.test(t) ? t : /\\frac/.test(t) ? `\\left(${t}\\right)` : `(${t})`}`);
const plane = (curves, more = {}) => ({ type: 'curves', essential: true, x: [-4, 4], y: [-2, 8], xStep: 1, yStep: 2, W: 172, H: 140, curves, asymptotes: true, ...more });

// ── Logarithm laws and change of base ───────────────────────────────────────────
export const LAWS = {
    Easy: [
        function whole(rng) {
            const b = rc(rng, [2, 3, 4, 5, 6, 10]), k = ri(rng, 0, b > 4 ? 3 : b === 2 ? 7 : 4);
            return { clue: `Evaluate $${L(b, String(b ** k))}$.`, ...amount(k), worked: `$${b}^${k} = ${b ** k}$, so the logarithm is $${k}$` };
        },
        function convert(rng) {
            const b = rc(rng, [2, 3, 4, 5, 6, 7]), k = ri(rng, 2, b > 4 ? 3 : 5), a = rng() < 0.5;
            return { clue: a ? `Write $${b}^${k} = ${b ** k}$ as a logarithm.` : `Write $${L(b, String(b ** k))} = ${k}$ in index form.`, ...tex(a ? `${L(b, String(b ** k))} = ${k}` : `${b}^${k} = ${b ** k}`), worked: `If $b^c = a$, then $\\log_b a = c$. Here $b = ${b}$, $c = ${k}$ and $a = ${b ** k}$` };
        },
        function fractionLog(rng) {
            const b = rc(rng, [2, 3, 5, 10]), k = ri(rng, 1, b > 3 ? 3 : 5), half = rng() < 0.3;
            return half ? { clue: `Evaluate $${L(b, `\\sqrt{${b}}`)}$.`, ...tex('\\frac{1}{2}'), worked: `$\\sqrt{${b}} = ${b}^{\\frac{1}{2}}$, so the logarithm is $\\frac{1}{2}$` } : { clue: `Evaluate $${L(b, `\\frac{1}{${b ** k}}`)}$.`, ...amount(-k), worked: `$\\frac{1}{${b ** k}} = ${b}^{-${k}}$, so the logarithm is $-${k}$` };
        },
        function addLogs(rng) {
            const b = rc(rng, [2, 3, 5, 6, 7, 10]), m = ri(rng, 2, 9), n = ri(rng, 2, 9), add = rng() < 0.5;
            return { clue: `Write $${L(b, String(add ? m : m * n))} ${add ? '+' : '-'} ${L(b, String(n))}$ as a single logarithm.`, ...tex(L(b, String(add ? m * n : m))), worked: add ? `Add logarithms: multiply the numbers, $${m} \\times ${n} = ${m * n}$` : `Subtract logarithms: divide the numbers, $${m * n} \\div ${n} = ${m}$` };
        },
        function powerLaw(rng) {
            const b = rc(rng, ['e', 2, 3, 5, 10]), p = ri(rng, 2, 7), up = rng() < 0.5, a = rc(rng, [2, 3, 4, 5]), q = a > 3 ? 2 : ri(rng, 2, 4);
            return up ? { clue: `Simplify $${b === 'e' ? `\\ln e^${p}` : L(b, `${b}^${p}`)}$.`, ...amount(p), worked: `$\\log_b b^x = x$, so the answer is the index, $${p}$` } : { clue: `Write $${q}${L(b, String(a))}$ as a single logarithm.`, ...tex(L(b, String(a ** q))), worked: `A number in front becomes the index: $${a}^${q} = ${a ** q}$` };
        },
        function calculator(rng) {
            const b = rc(rng, [2, 3, 5, 6, 7]), a = ri(rng, 4, 90), v = Math.log(a) / Math.log(b);
            return Number.isInteger(round(v, 6)) || onEdge(v, 2) ? null : { clue: `Use the change of base rule to find $${L(b, String(a))}$ to 2 decimal places.`, ...amount(v.toFixed(2)), worked: `$\\frac{\\ln ${a}}{\\ln ${b}} \\approx ${v.toFixed(2)}$` };
        },
    ],
    Medium: [
        function combine(rng) {
            const b = rc(rng, [2, 3, 6, 10]), k = ri(rng, 1, 3), T = b ** k, n = ri(rng, 2, 6), m = ri(rng, 2, 9), x = T * n / m;
            return !Number.isInteger(x) || x < 2 || x === n ? null : { clue: `Evaluate $${L(b, String(m))} + ${L(b, String(x))} - ${L(b, String(n))}$.`, ...amount(k), worked: `$\\frac{${m} \\times ${x}}{${n}} = ${T}$, and $${L(b, String(T))} = ${k}$` };
        },
        function powersFirst(rng) {
            const a = ri(rng, 2, 5), p = ri(rng, 2, 3), c = ri(rng, 2, 6), q = rc(rng, [1, 2]), s = rng() < 0.5, t = s ? String(a ** p * c ** q) : `\\frac{${a ** p}}{${c ** q}}`;
            return gcd(a, c) > 1 ? null : { clue: `Write $${p}\\log_{k} ${a} ${s ? '+' : '-'} ${q > 1 ? q : ''}\\log_{k} ${c}$ as a single logarithm.`, ...tex(L('k', t)), worked: `Move the numbers in front to the index: $${a}^${p} = ${a ** p}$${q > 1 ? ` and $${c}^${q} = ${c ** q}$` : ''}. Then ${s ? 'multiply' : 'divide'}: $${t}$` };
        },
        function splitUp(rng) {
            const p = ri(rng, 2, 5), q = ri(rng, 2, 4), b = rc(rng, ['a', 'e', 10]), s = rng() < 0.5, lx = b === 'e' ? '\\ln x' : `\\log_{${b}} x`, ly = lx.replace(/x$/, 'y');
            return { clue: `Write $${L(b, s ? `x^${p}y^${q}` : `\\frac{x^${p}}{y^${q}}`)}$ in terms of $${lx}$ and $${ly}$.`, ...tex(`${p}${lx} ${s ? '+' : '-'} ${q}${ly}`), worked: `A ${s ? 'product gives a sum' : 'quotient gives a difference'}, and each index comes to the front` };
        },
        function inTerms(rng) {
            const [u, v] = rcFresh(rng, [[2, 3], [2, 5], [3, 5], [2, 7], [3, 7]], 'adv log terms'), p = ri(rng, 1, 3), q = ri(rng, 1, 2), s = rng() < 0.6, N = u ** p * v ** q;
            return { clue: `If $\\log_a ${u} = p$ and $\\log_a ${v} = q$, write $${s ? `\\log_a ${N}` : `\\log_a \\left(\\frac{${u ** p}}{${v ** q}}\\right)`}$ in terms of $p$ and $q$.`, ...tex(join(coef(p, 'p'), coef(s ? q : -q, 'q'))), worked: `$${s ? N : `\\frac{${u ** p}}{${v ** q}}`}$ is $${pow(p, String(u))} ${s ? '\\times' : '\\div'} ${pow(q, String(v))}$, so ${s ? 'add' : 'subtract'}: $${join(coef(p, 'p'), coef(s ? q : -q, 'q'))}$` };
        },
        function lnAndE(rng) {
            const a = ri(rng, 2, 9), k = ri(rng, 2, 4), [q, v, w] = rcFresh(rng, [[`e^{\\ln ${a}}`, String(a), `$e^{\\ln x} = x$, so the answer is $${a}$`], [`e^{${k}\\ln ${a}}`, String(a ** k), `$${k}\\ln ${a} = \\ln ${a}^${k}$, so the answer is $${a}^${k} = ${a ** k}$`], [`\\ln \\left(\\frac{1}{e^${k}}\\right)`, String(-k), `$\\frac{1}{e^${k}} = e^{-${k}}$, so the answer is $-${k}$`], [`\\ln \\sqrt{e}`, '\\frac{1}{2}', '$\\sqrt{e} = e^{\\frac{1}{2}}$, so the answer is $\\frac{1}{2}$'], [`e^{-\\ln ${a}}`, `\\frac{1}{${a}}`, `$-\\ln ${a} = \\ln ${a}^{-1}$, so the answer is $\\frac{1}{${a}}$`], [`\\ln e^${k} + \\ln 1`, String(k), `$\\ln e^${k} = ${k}$ and $\\ln 1 = 0$`]], 'adv lne');
            return { clue: `Evaluate $${q}$.`, ...tex(v), worked: w };
        },
        function betweenWholes(rng) {
            const b = rc(rng, [2, 3, 4, 5]), k = ri(rng, 1, b > 3 ? 3 : 4), a = ri(rng, b ** k + 1, b ** (k + 1) - 1);
            return { clue: `Between which two consecutive whole numbers does $${L(b, String(a))}$ lie?`, ...say(`$${k}$ and $${k + 1}$`), worked: `$${b}^${k} = ${b ** k}$ and $${b}^${k + 1} = ${b ** (k + 1)}$, and $${b ** k} < ${a} < ${b ** (k + 1)}$` };
        },
    ],
    Hard: [
        function sameRoot(rng) {
            const r = rc(rng, [2, 3, 5]), p = ri(rng, 2, r > 2 ? 3 : 5), q = ri(rng, 2, r > 2 ? 4 : 7);
            return gcd(p, q) > 1 ? null : { clue: `Find the exact value of $${L(r ** p, String(r ** q))}$.`, ...tex(ratio(q, p)), worked: `Change to base $${r}$: $\\frac{${L(r, String(r ** q))}}{${L(r, String(r ** p))}}$\n$${r ** q} = ${r}^${q}$ and $${r ** p} = ${r}^${p}$\nThe value is $${ratio(q, p)}$` };
        },
        function chainOfBases(rng) {
            const a = rc(rng, [2, 3, 5]), k = ri(rng, 2, a > 2 ? 3 : 5), m = rc(rng, [6, 7, 11, 13]);
            return { clue: `Show that $${L(a, String(m))} \\times ${L(m, String(a ** k))}$ is a whole number, and find it.`, ...amount(k), worked: `Change to base $e$: $\\frac{\\ln ${m}}{\\ln ${a}} \\times \\frac{\\ln ${a ** k}}{\\ln ${m}}$\nThis simplifies to $\\frac{\\ln ${a ** k}}{\\ln ${a}}$\n$\\ln ${a ** k} = ${k}\\ln ${a}$, so the value is $${k}$` };
        },
        function surdAndPower(rng) {
            const b = rc(rng, [2, 3, 5]), k = ri(rng, 1, 3), v = 2 * k + 1;
            return { clue: `Evaluate $${L(b, `${b ** k}\\sqrt{${b}}`)}$.`, ...tex(`\\frac{${v}}{2}`), worked: `$${b ** k} = ${pow(k, String(b))}$ and $\\sqrt{${b}} = ${b}^{\\frac{1}{2}}$\nAdd the indices: $${k} + \\frac{1}{2} = \\frac{${v}}{2}$` };
        },
        function proveEqual(rng) {
            const a = rc(rng, [2, 3, 5]), n = rc(rng, [2, 3]);
            return { clue: `Show that $\\log_{${a ** n}} x = \\frac{1}{${n}}\\log_{${a}} x$ for $x > 0$, and use it to find $\\log_{${a ** n}} ${a ** (n + 1)}$.`, ...tex(ratio(n + 1, n)), worked: `Change of base: $\\log_{${a ** n}} x = \\frac{\\log_{${a}} x}{\\log_{${a}} ${a ** n}}$\n$${a ** n} = ${a}^${n}$, so the bottom is $${n}$\n$\\frac{1}{${n}} \\times ${n + 1} = ${ratio(n + 1, n)}$` };
        },
        function manyFactors(rng) {
            const n = ri(rng, 7, 30);
            return { clue: `Evaluate $\\log_{10} \\left(\\frac{1}{2}\\right) + \\log_{10} \\left(\\frac{2}{3}\\right) + \\ldots + \\log_{10} \\left(\\frac{${n - 1}}{${n}}\\right)$ as a single logarithm.`, ...tex(`-\\log_{10} ${n}`), worked: `Add logarithms by multiplying: $\\frac{1}{2} \\times \\frac{2}{3} \\times \\ldots \\times \\frac{${n - 1}}{${n}}$\nEverything cancels except $\\frac{1}{${n}}$\n$\\log_{10} \\left(\\frac{1}{${n}}\\right) = -\\log_{10} ${n}$` };
        },
        function twoUnknownLogs(rng) {
            const x = ri(rng, 2, 6), y = ri(rng, 1, x - 1), s = 2 * x + y, d = x - y;
            return { clue: `$\\log_a (m^2 n) = ${s}$ and $\\log_a \\left(\\frac{m}{n}\\right) = ${d}$. Find $\\log_a m$ and $\\log_a n$.`, ...say(`$\\log_a m = ${x}$, $\\log_a n = ${y}$`), worked: `Let $p = \\log_a m$ and $q = \\log_a n$\n$2p + q = ${s}$ and $p - q = ${d}$\nAdd: $3p = ${s + d}$, so $p = ${x}$ and $q = ${y}$` };
        },
    ],
};

// ── Exponential and logarithmic equations ───────────────────────────────────────
const MODELS = [['The value of a painting', 'V', '\\$', '', 'years'], ['The number of fish in a lake', 'N', '', '', 'months'], ['The number of followers of a page', 'N', '', '', 'weeks'], ['The area of a weed on a pond', 'A', '', ' m²', 'weeks']];
export const EQUATIONS_LOG = {
    Easy: [
        function sameBase(rng) {
            const b = rc(rng, [2, 3, 5]), k = ri(rng, 2, b === 2 ? 7 : 4), c = signed(rng, 1, 6);
            return { clue: `Solve $${b}^{x ${c < 0 ? '-' : '+'} ${Math.abs(c)}} = ${b ** k}$.`, ...tex(`x = ${k - c}`), worked: `$${b ** k} = ${b}^${k}$, so $${lin(1, c)} = ${k}$ and $x = ${k - c}$` };
        },
        function logIs(rng) {
            const b = rc(rng, [2, 3, 4, 5, 10]), k = ri(rng, 1, b > 3 ? 3 : 5);
            return { clue: `Solve $\\log_{${b}} x = ${k}$.`, ...tex(`x = ${b ** k}`), worked: `In index form, $x = ${b}^${k} = ${b ** k}$` };
        },
        function takeLogs(rng) {
            const b = ri(rng, 2, 9), a = ri(rng, 5, 99), v = Math.log(a) / Math.log(b);
            return onEdge(v, 2) || Math.abs(v - Math.round(v)) < 0.01 ? null : { clue: `Solve $${b}^x = ${a}$, to 2 decimal places.`, ...amountX(v.toFixed(2)), worked: `Take logarithms: $x = \\frac{\\ln ${a}}{\\ln ${b}} \\approx ${v.toFixed(2)}$` };
        },
        function eEquation(rng) {
            const a = ri(rng, 2, 60), k = ri(rng, 1, 5), v = Math.log(a) / k;
            return onEdge(v, 2) ? null : { clue: `Solve $e^{${k === 1 ? '' : k}x} = ${a}$. Give the exact value, then a decimal to 2 places.`, ...say(`$x = ${k === 1 ? `\\ln ${a}` : `\\frac{1}{${k}}\\ln ${a}`} \\approx ${v.toFixed(2)}$`), worked: `Take the natural logarithm of both sides: $${k === 1 ? '' : k}x = \\ln ${a}$, so $x = ${k === 1 ? `\\ln ${a}` : `\\frac{1}{${k}}\\ln ${a}`} \\approx ${v.toFixed(2)}$` };
        },
        function lnEquation(rng) {
            const k = ri(rng, 2, 7), c = signed(rng, 1, 9);
            return { clue: `Solve $\\ln(${lin(1, c)}) = ${k}$, giving the exact value.`, ...tex(`x = e^${k} ${c > 0 ? '-' : '+'} ${Math.abs(c)}`), worked: `In index form, $${lin(1, c)} = e^${k}$` };
        },
        function findBase(rng) {
            const x = ri(rng, 2, 9), k = ri(rng, 2, 3);
            return { clue: `Solve $\\log_x ${x ** k} = ${k}$.`, ...tex(`x = ${x}`), worked: `$x^${k} = ${x ** k}$, and the base is positive, so $x = ${x}$` };
        },
    ],
    Medium: [
        function differentBases(rng) {
            const r = rc(rng, [2, 3]), p = ri(rng, 2, 3), q = ri(rng, 1, 4), a = signed(rng, 1, 5);   // (r^p)^x = r^(qx+a)
            const d = p - q; return !d || a % d ? null : { clue: `Solve $${r ** p}^x = ${r}^{${lin(q, a)}}$.`, ...tex(`x = ${a / d}`), worked: `$${r ** p} = ${r}^${p}$, so $${p}x = ${lin(q, a)}$. Then $${coef(d, 'x')} = ${a}$${d === 1 ? '' : ` and $x = ${a / d}$`}` };
        },
        function isolateFirst(rng) {
            const A = ri(rng, 2, 9), b = rc(rng, ['e', 2, 3, 1.5]), c = ri(rng, 1, 20), R = ri(rng, 3, 40), v = Math.log(R / A) / (b === 'e' ? 1 : Math.log(b));
            return R <= A || R % A || onEdge(v, 2) || Math.abs(v - Math.round(v)) < 0.01 ? null : { clue: `Solve $${A} \\times ${b}^x + ${c} = ${R + c}$, to 2 decimal places.`, ...amountX(v.toFixed(2)), worked: `$${b}^x = \\frac{${R + c} - ${c}}{${A}} = ${R / A}$. Take logarithms: $x ${b === 'e' ? `= \\ln ${R / A}` : `= \\frac{\\ln ${R / A}}{\\ln ${b}}`} \\approx ${v.toFixed(2)}$` };
        },
        function addThenSolve(rng) {
            const b = rc(rng, [2, 3, 5, 10]), k = ri(rng, 1, b > 4 ? 2 : 4), m = ri(rng, 2, 9), T = b ** k;
            return T % m ? { clue: `Solve $\\log_{${b}} x + ${L(b, String(m))} = ${k}$.`, ...tex(`x = ${ratio(T, m)}`), worked: `$${L(b, `${m}x`)} = ${k}$, so $${m}x = ${b}^${k} = ${T}$ and $x = ${ratio(T, m)}$` } : { clue: `Solve $\\log_{${b}} x + ${L(b, String(m))} = ${k}$.`, ...tex(`x = ${T / m}`), worked: `$${L(b, `${m}x`)} = ${k}$, so $${m}x = ${b}^${k} = ${T}$ and $x = ${T / m}$` };
        },
        function modelTime(rng) {
            const [w, V, pre, unit, t] = rcFresh(rng, MODELS, 'adv model time'), P = 100 * ri(rng, 2, 40), r = rc(rng, [1.05, 1.08, 1.1, 1.2, 1.25]), k = rc(rng, [1.5, 2, 3, 4]), v = Math.log(k) / Math.log(r);
            return onEdge(v, 1) || !Number.isInteger(P * k) ? null : { clue: `${w} is $${V} = ${P} \\times ${r}^t$${unit} after $t$ ${t}. When will it reach ${pre ? `$\\$${thin(P * k)}$` : `$${thin(P * k)}$`}${unit}, to 1 decimal place?`, ...say(`After $${v.toFixed(1)}$ ${t}`), worked: `$${r}^t = \\frac{${P * k}}{${P}} = ${k}$. $t = \\frac{\\ln ${k}}{\\ln ${r}} \\approx ${v.toFixed(1)}$` };
        },
        function squareLog(rng) {
            const [r, s] = rc(rng, [[2, 1], [4, 1], [4, 2], [8, 1], [8, 2], [8, 4], [16, 1], [16, 2], [9, 1], [9, 3], [27, 1], [5, 1], [25, 1], [3, 1]]), b = [2, 3, 5].find(q => 3 ** 9 % (r * s) === 0 && q === 3) ?? (r % 2 ? 5 : 2), N = r * s;   // the roots of x(x - d) = N are r and -s
            const d = r - s, k = Math.log(N) / Math.log(b);
            return Math.abs(k - Math.round(k)) > 1e-9 || !d ? null : { clue: `Solve $\\log_{${b}} x + ${L(b, lin(1, -d))} = ${Math.round(k)}$.`, ...tex(`x = ${r}`), worked: `$x(${lin(1, -d)}) = ${b}^${Math.round(k)} = ${N}$, so $${factors(1, [r, -s])} = 0$. $x = ${-s}$ is rejected, because $x$ must be positive. So $x = ${r}$` };
        },
        function halfLife(rng) {
            const h = ri(rng, 3, 30), [w, t] = rcFresh(rng, [['a medicine in the blood', 'hours'], ['a radioactive tracer', 'days'], ['caffeine in the body', 'hours']], 'adv half'), p = rc(rng, [10, 20, 30, 40]), v = h * Math.log(p / 100) / Math.log(0.5);
            return onEdge(v, 1) ? null : { clue: `The amount of ${w} halves every $${h}$ ${t}. How long until $${p}$% is left, to 1 decimal place?`, ...amount(v.toFixed(1), ` ${t}`), worked: `$0.5^{\\frac{t}{${h}}} = ${p / 100}$. $t = ${h} \\times \\frac{\\ln ${p / 100}}{\\ln 0.5} \\approx ${v.toFixed(1)}$` };
        },
    ],
    Hard: [
        function hiddenQuadratic(rng) {
            const b = rc(rng, [2, 3, 5]), p = ri(rng, 0, b > 2 ? 2 : 3), q = ri(rng, p + 1, b > 2 ? p + 1 : 4), u = b ** p, v = b ** q;
            return { clue: `Solve $${b}^{2x} - ${u + v} \\times ${b}^x + ${u * v} = 0$.`, ...roots([p, q]), worked: `Let $u = ${b}^x$: $${poly([u * v, -u - v, 1], 'u')} = 0$\n$${factors(1, [u, v], 'u')} = 0$, so $u = ${u}$ or $u = ${v}$\n$${b}^x = ${u}$ gives $x = ${p}$, and $${b}^x = ${v}$ gives $x = ${q}$` };
        },
        function oneRootRejected(rng) {
            const a = ri(rng, 2, 9), c = ri(rng, 1, 7), e = `e^{2x}`;
            return a === c ? null : { clue: `Solve $${join(e, coef(c - a, 'e^x'), -a * c)} = 0$, giving the exact value.`, ...tex(`x = \\ln ${a}`), worked: `Let $u = e^x$: $${factors(1, [a, -c], 'u')} = 0$\n$u = ${a}$ or $u = -${c}$\n$e^x$ is always positive, so $e^x = ${a}$ and $x = \\ln ${a}$` };
        },
        function logsBothSides(rng) {
            const a = rc(rng, [2, 3, 5]), b = rc(rng, [3, 5, 7]), k = ri(rng, 1, 3), x = k * Math.log(b) / (Math.log(a) - Math.log(b));
            return a === b || onEdge(x, 2) || Math.abs(x) > 20 ? null : { clue: `Solve $${a}^x = ${b}^{x + ${k}}$, to 2 decimal places.`, ...amountX(x.toFixed(2)), worked: `Take logarithms: $x\\ln ${a} = (x + ${k})\\ln ${b}$\n$x(\\ln ${a} - \\ln ${b}) = ${k === 1 ? '' : k}\\ln ${b}$\n$x = \\frac{${k === 1 ? '' : k}\\ln ${b}}{\\ln ${a} - \\ln ${b}} \\approx ${x.toFixed(2)}$` };
        },
        function fitModel(rng) {
            const A = 100 * ri(rng, 2, 20), t1 = ri(rng, 3, 8), m = rc(rng, [1.5, 2, 3, 1.2]), k = Math.log(m) / t1, K = round(k, 4), t2 = t1 + ri(rng, 3, 9), v = A * Math.exp(Math.log(m) * t2 / t1);
            return Math.round(A * Math.exp(K * t2)) === Math.round(v) && !onEdge(v, 0) && Number.isInteger(A * m) ? { clue: `A colony has $P = Ae^{kt}$ bees after $t$ weeks. It starts with $${thin(A)}$ and has $${thin(A * m)}$ after $${t1}$ weeks. Find $k$ to 4 decimal places and the number after $${t2}$ weeks.`, ...say(`$k \\approx ${K.toFixed(4)}$, $${thin(Math.round(v))}$ bees`), worked: `$A = ${A}$, and $${A}e^{${t1}k} = ${A * m}$ gives $e^{${t1}k} = ${m}$\n$k = \\frac{\\ln ${m}}{${t1}} \\approx ${K.toFixed(4)}$\n$P = ${A}e^{${K.toFixed(4)} \\times ${t2}} \\approx ${Math.round(v)}$` } : null;
        },
        function logQuotient(rng) {
            const b = rc(rng, [2, 3, 5]), k = ri(rng, 1, 2), T = b ** k, x = ri(rng, 2, 12), d = ri(rng, 1, 9), c = T * (x - d) - x;   // (x + c)/(x - d) = T
            return x <= d || !c || x + c <= 0 ? null : { clue: `Solve $${L(b, lin(1, c))} - ${L(b, lin(1, -d))} = ${k}$.`, ...tex(`x = ${x}`), worked: `$\\frac{${lin(1, c)}}{${lin(1, -d)}} = ${b}^${k} = ${T}$\n$${lin(1, c)} = ${T}(${lin(1, -d)})$\n$${T - 1 === 1 ? '' : T - 1}x = ${c + T * d}$, so $x = ${x}$` };
        },
        function yearsToBeat(rng) {
            const P = 1000 * ri(rng, 2, 9), r = rc(rng, [4, 5, 6, 8]), k = rc(rng, [1.5, 2, 2.5, 3]), v = Math.log(k) / Math.log(1 + r / 100), n = Math.ceil(v);
            return Math.abs(v - Math.round(v)) < 0.05 ? null : { clue: `$${cashTex(P)}$ earns ${`$${r}$`}% p.a., compounded yearly. After how many whole years is it first worth more than $${cashTex(P * k)}$?`, ...amount(n, ' years'), worked: `$${P} \\times ${1 + r / 100}^n > ${P * k}$, so $${1 + r / 100}^n > ${k}$\n$n > \\frac{\\ln ${k}}{\\ln ${1 + r / 100}} \\approx ${v.toFixed(2)}$\nThe first whole number is $${n}$` };
        },
    ],
};
function amountX(v) { return { answer: String(v), answerDisplay: `$x = ${v}$` }; }

// ── Graphs of exponential functions and e ───────────────────────────────────────
const E = (b, a = 1, k = 0, back = false) => ({ f: 'exp', ...(b === 'e' ? {} : { base: b }), a, k, ...(back ? { b: -1 } : {}) });
const expTex = (b, a = 1, k = 0, back = false) => `${a === 1 ? '' : a === -1 ? '-' : `${a}${b === 'e' ? '' : ' \\times '}`}${b}^${back ? '{-x}' : 'x'}${k ? ` ${k > 0 ? '+' : '-'} ${Math.abs(k)}` : ''}`;
export const EXP_GRAPHS = {
    Easy: [
        function yIntercept(rng) {
            const b = rc(rng, [2, 3, 5, 'e']), a = ri(rng, 1, 7), k = rc(rng, [0, signed(rng, 1, 5)]), back = rng() < 0.3;
            return { clue: `Find the $y$-intercept of $y = ${expTex(b, a, k, back)}$.`, ...amount(a + k), worked: `At $x = 0$, $${b}^0 = 1$: $y = ${a}${k ? ` ${k > 0 ? '+' : '-'} ${Math.abs(k)} = ${a + k}` : ''}$` };
        },
        function asymptote(rng) {
            const b = rc(rng, [2, 3, 4, 'e']), a = rc(rng, [1, 1, 2, 3, -1]), k = signed(rng, 1, 8);
            return { clue: `State the equation of the asymptote of $y = ${expTex(b, a, k)}$.`, ...tex(`y = ${k}`), worked: `$${b}^x$ gets closer and closer to $0$ as $x$ gets very small, so $y$ gets closer to $${k}$` };
        },
        function growthOrDecay(rng) {
            const b = rc(rng, [2, 3, 1.5, 0.5, 0.8, 0.25, 'e']), back = b === 'e' || b > 1 ? rng() < 0.5 : false, up = !back && !(b < 1);
            return { clue: `Is $y = ${expTex(b, 1, 0, back)}$ increasing or decreasing for all $x$?`, ...say(up ? 'Increasing' : 'Decreasing'), worked: back ? `$${b}^{-x} = \\frac{1}{${b}^x}$, which gets smaller as $x$ gets larger` : `The base, $${b}$${b === 'e' ? ' (about $2.718$)' : ''}, is ${up ? 'more' : 'less'} than $1$, so the curve ${up ? 'rises' : 'falls'}` };
        },
        function derivativeE(rng) {
            const a = signed(rng, 2, 9), p = ri(rng, 2, 4), c = signed(rng, 1, 6);
            return { clue: `Differentiate $y = ${join(coef(a, 'e^x'), coef(c, pow(p)))}$.`, ...tex(join(coef(a, 'e^x'), coef(c * p, pow(p - 1)))), worked: `$e^x$ is its own derivative, and $\\frac{d}{dx}(${coef(c, pow(p))}) = ${coef(c * p, pow(p - 1))}$` };
        },
        function readBase(rng) {
            const b = rc(rng, [2, 3]), a = rc(rng, [1, 2]), back = rng() < 0.4, y = a * b, x = back ? -1 : 1;
            return { clue: `The graph shows $y = ${a === 1 ? '' : 'k \\times '}a^${back ? '{-x}' : 'x'}$. Find ${a === 1 ? '$a$' : '$k$ and $a$'}.`, ...say(a === 1 ? `$a = ${b}$` : `$k = ${a}$, $a = ${b}$`), worked: `${a === 1 ? '' : `At $x = 0$, $y = k = ${a}$. `}At $x = ${x}$, $y = ${y}$, so $${a === 1 ? '' : `${a} \\times `}a = ${y}$${a === 1 ? '' : ` and $a = ${b}$`}`, diagram: plane([E(b, a, 0, back)], { points: [{ on: 0, x: 0, label: 'coords' }, { on: 0, x, label: 'coords' }] }) };
        },
        function gradientIsHeight(rng) {
            const k = rc(rng, [ri(rng, 2, 9), ri(rng, 11, 40)]);
            return { clue: `The point $(\\ln ${k}, ${k})$ is on $y = e^x$. What is the gradient of the curve there?`, ...amount(k), worked: `$\\frac{dy}{dx} = e^x$, which is $y$ itself, so the gradient equals the height, $${k}$` };
        },
    ],
    Medium: [
        function rangeOf(rng) {
            const b = rc(rng, [2, 3, 5, 'e']), a = rc(rng, [1, 2, -1, -2, 3, -3]), k = signed(rng, 1, 7);
            return { clue: `Find the range of $y = ${expTex(b, a, k)}$.`, ...tex(`y ${a > 0 ? '>' : '<'} ${k}`), worked: `$${b}^x > 0$ for all $x$, so $${expTex(b, a)}$ is always ${a > 0 ? 'positive' : 'negative'} and $y$ is always ${a > 0 ? 'more' : 'less'} than $${k}$` };
        },
        function whichExp(rng) {
            const g = (f) => ({ type: 'curves', essential: true, x: [-3, 3], y: [-4, 4], xStep: 1, yStep: 1, W: 100, H: 72, numbers: false, grid: false, curves: [f] }), opts = [[1, false], [1, true], [-1, false], [-1, true]], i = ri(rng, 0, 3), o = fourChoices(rng, g(E(2, opts[i][0], 0, opts[i][1])), opts.filter((_, j) => j !== i).map(([a, b]) => g(E(2, a, 0, b)))), b = rc(rng, [2, 3, 4, 'e']);
            return { clue: `Which sketch could be $y = ${expTex(b, opts[i][0], 0, opts[i][1])}$?`, answer: o.answer, answerDisplay: o.answer, worked: `At $x = 0$, $y = ${opts[i][0]}$, so the curve is ${opts[i][0] > 0 ? 'above' : 'below'} the $x$-axis. It ${(opts[i][0] > 0) === !opts[i][1] ? 'rises' : 'falls'} from left to right`, diagram: o.diagram };
        },
        function findRule(rng) {
            const b = rc(rng, [2, 3]), k = ri(rng, -2, 2), a = rc(rng, [1, 2]);
            return !k || a * b + k > 8 ? null : { clue: 'The graph has the rule $y = k \\times a^x + c$. Its asymptote is dashed. Find $k$, $a$ and $c$.', ...say(`$k = ${a}$, $a = ${b}$, $c = ${k}$`), worked: `Asymptote: $c = ${k}$. At $x = 0$, $k + ${br(k)} = ${a + k}$, so $k = ${a}$. At $x = 1$, $${a === 1 ? '' : a}a + ${br(k)} = ${a * b + k}$, so $a = ${b}$`, diagram: plane([E(b, a, k)], { y: [-3, 8], yStep: 1, points: [{ on: 0, x: 0, label: 'coords' }, { on: 0, x: 1, label: 'coords' }] }) };
        },
        function tangentAtZero(rng) {
            const a = ri(rng, 1, 6), c = signed(rng, 1, 7);
            return { clue: `Find the equation of the tangent to $y = ${join(coef(a, 'e^x'), c)}$ at its $y$-intercept.`, ...tex(`y = ${lin(a, a + c)}`), worked: `$\\frac{dy}{dx} = ${coef(a, 'e^x')}$, which is $${a}$ at $x = 0$. The $y$-intercept is $${a} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${a + c}$` };
        },
        function crossLine(rng) {
            const b = rc(rng, [2, 3]), k = ri(rng, 1, 3), a = rc(rng, [1, 2, 3, 5]), c = ri(rng, 1, 6);
            return { clue: `Find where $y = ${expTex(b, a, -c)}$ meets the line $y = ${a * b ** k - c}$.`, answer: `(${k},${a * b ** k - c})`, answerDisplay: pt(k, a * b ** k - c), worked: `$${expTex(b, a)} = ${a * b ** k}$, so $${b}^x = ${b ** k}$ and $x = ${k}$` };
        },
    ],
    Hard: [
        function twoPoints(rng) {
            const a = rc(rng, [2, 3, 4, 5]), b = rc(rng, [2, 3, 4]), p = ri(rng, 1, 2), q = p + rc(rng, [1, 2]);
            return { clue: `The curve $y = k \\times a^x$, where $a > 0$, passes through ${pt(p, a * b ** p)} and ${pt(q, a * b ** q)}. Find $k$ and $a$.`, ...say(`$k = ${a}$, $a = ${b}$`), worked: `Divide the two equations: $${pow(q - p, 'a')} = \\frac{${a * b ** q}}{${a * b ** p}} = ${b ** (q - p)}$\n$a = ${b}$\n$k \\times ${b ** p} = ${a * b ** p}$, so $k = ${a}$` };
        },
        function tangentThroughOrigin(rng) {
            const k = ri(rng, 1, 7);
            return { clue: `Show that the tangent to $y = ${coef(k, 'e^x')}$ at $x = 1$ passes through the origin, and give its equation.`, ...tex(`y = ${coef(k, 'ex')}`), worked: `At $x = 1$, $y = ${coef(k, 'e')}$ and $\\frac{dy}{dx} = ${coef(k, 'e')}$\n$y - ${coef(k, 'e')} = ${coef(k, 'e')}(x - 1)$\n$y = ${coef(k, 'ex')}$, which passes through $(0, 0)$` };
        },
        function stationaryE(rng) {
            const a = ri(rng, 2, 9);
            return { clue: `Find the exact coordinates of the stationary point of $y = e^x - ${a}x$.`, answer: `(ln${a},${a}-${a}ln${a})`, answerDisplay: `$(\\ln ${a}, ${a} - ${a}\\ln ${a})$`, worked: `$\\frac{dy}{dx} = e^x - ${a}$\n$e^x = ${a}$, so $x = \\ln ${a}$\n$y = e^{\\ln ${a}} - ${a}\\ln ${a} = ${a} - ${a}\\ln ${a}$` };
        },
        function sketchExp(rng) {
            const k = ri(rng, 2, 5), a = -1, b = 2, c = 2 ** ri(rng, 1, 2);
            return k > 6 ? null : { clue: `Sketch $y = ${c} - 2^x$, showing the asymptote and both intercepts.`, ...say(`Asymptote $y = ${c}$, through ${pt(0, c - 1)} and ${pt(Math.log2(c), 0)}`), worked: `As $x$ gets very small, $2^x$ approaches $0$, so $y$ approaches $${c}$\nAt $x = 0$, $y = ${c} - 1 = ${c - 1}$\n$y = 0$ when $2^x = ${c}$, so $x = ${Math.log2(c)}$`, answerDiagram: plane([E(b, a, c)], { y: [-5, 5], yStep: 1, points: [{ on: 0, x: 0, label: 'coords' }, { on: 0, x: Math.log2(c), label: 'coords' }] }) };
        },
        function compareGrowth(rng) {
            const p = 10 * ri(rng, 2, 9), a = ri(rng, 2, 4) * p, r = rc(rng, [1.05, 1.1]), s = rc(rng, [1.2, 1.25, 1.3]), v = Math.log(a / p) / Math.log(s / r);
            return onEdge(v, 1) ? null : { clue: `Town A has $${a}$ solar homes, growing by a factor of $${r}$ each year. Town B has $${p}$, growing by a factor of $${s}$. After how many years are they equal, to 1 decimal place?`, ...amount(v.toFixed(1), ' years'), worked: `$${a} \\times ${r}^t = ${p} \\times ${s}^t$\n$\\left(\\frac{${s}}{${r}}\\right)^t = \\frac{${a}}{${p}} = ${a / p}$\n$t = \\ln ${a / p} \\div \\ln\\left(\\frac{${s}}{${r}}\\right) \\approx ${v.toFixed(1)}$` };
        },
    ],
};

// ── Graphs of logarithmic functions ─────────────────────────────────────────────
const G = (b, h = 0, k = 0, a = 1) => ({ ...(b === 'e' ? { f: 'ln' } : { f: 'log', base: b }), a, h, k });
const logPlane = (curves, more = {}) => plane(curves, { x: [-3, 9], y: [-4, 4], yStep: 1, ...more });
const logTex = (b, h = 0, k = 0) => `${h ? L(b, lin(1, -h)) : b === 'e' ? '\\ln x' : `\\log_{${b}} x`}${k ? ` ${k > 0 ? '+' : '-'} ${Math.abs(k)}` : ''}`;
export const LOG_GRAPHS = {
    Easy: [
        function domainLog(rng) {
            const b = rc(rng, [2, 3, 10, 'e']), h = signed(rng, 1, 9), flip = rng() < 0.3;
            return flip ? { clue: `State the domain of $y = ${L(b, `${Math.abs(h)} - x`)}$.`, ...tex(`x < ${Math.abs(h)}`), worked: `The logarithm of a positive number only: $${Math.abs(h)} - x > 0$` } : { clue: `State the domain of $y = ${logTex(b, h)}$.`, ...tex(`x > ${h}`), worked: `The logarithm of a positive number only: $${lin(1, -h)} > 0$` };
        },
        function asymptoteLog(rng) {
            const b = rc(rng, [2, 3, 5, 'e']), h = signed(rng, 1, 7), k = rc(rng, [0, signed(rng, 1, 5)]);
            return { clue: `State the equation of the asymptote of $y = ${logTex(b, h, k)}$.`, ...tex(`x = ${h}`), worked: `The asymptote is where the number inside the logarithm is $0$: $${lin(1, -h)} = 0$` };
        },
        function xIntercept(rng) {
            const b = rc(rng, [2, 3, 'e', 10]), h = signed(rng, 1, 8);
            return { clue: `Find the $x$-intercept of $y = ${logTex(b, h)}$.`, ...amount(h + 1), worked: `$y = 0$ when $${lin(1, -h)} = 1$, so $x = ${h + 1}$` };
        },
        function reflectionOf(rng) {
            const b = rc(rng, [2, 3, 5, 7, 10, 'e']), up = rng() < 0.5, e = `${b}^x`, l = b === 'e' ? '\\ln x' : `\\log_{${b}} x`;
            return { clue: `The graph of $y = ${up ? e : l}$ is reflected in the line $y = x$. What is the equation of the image?`, ...tex(`y = ${up ? l : e}`), worked: `The reflection swaps $x$ and $y$, and $y = ${b}^x$ and $y = ${l}$ undo each other` };
        },
        function readLogBase(rng) {
            const b = rc(rng, [2, 3, 4, 5, 6, 7, 8]);
            return { clue: 'The graph shows $y = \\log_a x$. Find $a$.', ...tex(`a = ${b}`), worked: `The point ${pt(b, 1)} is on the curve, so $\\log_a ${b} = 1$ and $a = ${b}$`, diagram: logPlane([G(b)], { points: [{ on: 0, x: 1, label: 'coords' }, { on: 0, x: b, label: 'coords' }] }) };
        },
        function pointOn(rng) {
            const b = rc(rng, [2, 3, 5]), k = ri(rng, 1, b > 2 ? 3 : 6), up = rng() < 0.5;
            return { clue: up ? `The point $(${b ** k}, p)$ is on $y = \\log_{${b}} x$. Find $p$.` : `The point $(p, ${k})$ is on $y = \\log_{${b}} x$. Find $p$.`, ...tex(`p = ${up ? k : b ** k}`), worked: `$${b}^${k} = ${b ** k}$, so $\\log_{${b}} ${b ** k} = ${k}$` };
        },
    ],
    Medium: [
        function ruleFromGraph(rng) {
            const h = ri(rng, -2, 3), b = 2;
            return !h ? null : { clue: `The graph shows $y = \\log_2(x ${h < 0 ? '+' : '-'} h)$. Its asymptote is dashed. Find $h$ and the $x$-intercept.`, ...say(`$h = ${Math.abs(h)}$, $x$-intercept $${h + 1}$`), worked: `The asymptote is $x = ${h}$, so the number inside is $${lin(1, -h)}$. It equals $1$ at $x = ${h + 1}$`, diagram: logPlane([G(b, h)], { points: [{ on: 0, x: h + 2, label: 'coords' }] }) };
        },
        function interceptShifted(rng) {
            const b = rc(rng, [2, 3, 5]), h = signed(rng, 1, 6), k = -ri(rng, 1, 3);
            return { clue: `Find the $x$-intercept of $y = ${logTex(b, h, k)}$.`, ...amount(b ** -k + h), worked: `$${logTex(b, h)} = ${-k}$, so $${lin(1, -h)} = ${b}^${-k} = ${b ** -k}$ and $x = ${b ** -k + h}$` };
        },
        function domainQuadratic(rng) {
            const r = ri(rng, -6, 2), s = r + ri(rng, 2, 7), b = rc(rng, [2, 10, 'e']);
            return { clue: `State the domain of $y = ${L(b, poly([r * s, -r - s, 1]))}$.`, ...say(`$x < ${r}$ or $x > ${s}$`), worked: `$${poly([r * s, -r - s, 1])} > 0$, so $${factors(1, [r, s])} > 0$. This parabola is above the axis outside $${r}$ and $${s}$` };
        },
        function whichLog(rng) {
            const g = (f) => ({ type: 'curves', essential: true, x: [-4, 4], y: [-3, 3], xStep: 1, yStep: 1, W: 100, H: 72, numbers: false, grid: false, curves: [f], asymptotes: true }), h = rc(rng, [2, -2]), b = rc(rng, [2, 3, 'e']), neg = rng() < 0.5, o = fourChoices(rng, g(G(2, h, 0, neg ? -1 : 1)), [g(G(2, -h, 0, neg ? -1 : 1)), g(G(2, h, 0, neg ? 1 : -1)), g(G(2, -h, 0, neg ? 1 : -1))]), t = L(b, lin(1, -h));
            return { clue: `Which sketch could be $y = ${neg ? '-' : ''}${t}$?`, answer: o.answer, answerDisplay: o.answer, worked: `The asymptote is $x = ${h}$, and the curve exists only to its right. It ${neg ? 'falls, because of the minus sign' : 'rises'}`, diagram: o.diagram };
        },
        function inverseSketch(rng) {
            const b = rc(rng, [2, 3]), k = ri(rng, 0, 1), x = 1 + k;
            return { clue: `The graph shows $y = ${b}^x$. Sketch $y = \\log_{${b}} x$ on the same axes, and name the line of symmetry. Mark the point on your curve with $y = ${x}$.`, ...say(`Reflect in $y = x$, through ${pt(1, 0)} and ${pt(b ** x, x)}`), worked: `Swap the coordinates of each point: ${pt(0, 1)} goes to ${pt(1, 0)} and ${pt(x, b ** x)} goes to ${pt(b ** x, x)}`, diagram: plane([E(b)], { x: [-4, 9], y: [-4, 9], xStep: 1, yStep: 1, square: true }), answerDiagram: plane([E(b), { ...G(b), color: 'm' }], { x: [-4, 9], y: [-4, 9], xStep: 1, yStep: 1, square: true, lines: [{ from: [-4, -4], to: [9, 9], dash: true }], points: [{ on: 1, x: b ** x, label: 'coords' }] }) };
        },
    ],
    Hard: [
        function twoUnknowns(rng) {
            const b = rc(rng, [2, 3]), a = signed(rng, 1, 4), c = signed(rng, 1, 5), p = ri(rng, 0, 1), q = p + rc(rng, [1, 2]);
            return { clue: `The curve $y = a\\log_{${b}} x + c$ passes through ${pt(b ** p, a * p + c)} and ${pt(b ** q, a * q + c)}. Find $a$ and $c$.`, ...say(`$a = ${a}$, $c = ${c}$`), worked: `$\\log_{${b}} ${b ** p} = ${p}$ and $\\log_{${b}} ${b ** q} = ${q}$\n$${join(coef(p, 'a'), 'c')} = ${a * p + c}$ and $${join(coef(q, 'a'), 'c')} = ${a * q + c}$\nSolve the pair: $a = ${a}$ and $c = ${c}$` };
        },
        function dilationIsShift(rng) {
            const b = rc(rng, [2, 3, 5]), k = ri(rng, 1, 3);
            return { clue: `Use a logarithm law to show that $y = ${L(b, `${b ** k}x`)}$ is a translation of $y = \\log_{${b}} x$. Describe the translation.`, ...say(`Up $${k}$ ${k === 1 ? 'unit' : 'units'}`), worked: `$${L(b, `${b ** k}x`)}$ is $${L(b, String(b ** k))} + \\log_{${b}} x$\n$${L(b, String(b ** k))} = ${k}$\nSo $y = \\log_{${b}} x + ${k}$` };
        },
        function sketchLog(rng) {
            const h = rc(rng, [-2, -1, 1, 2]), k = rc(rng, [-1, 1, -2]), y0 = h < 0 ? Math.log2(-h) + k : null, x0 = 2 ** -k + h;
            return { clue: `Sketch $y = ${logTex(2, h, k)}$, showing the asymptote and the $x$-intercept.`, ...say(`Asymptote $x = ${h}$, $x$-intercept $${x0}$`), worked: `The number inside is $0$ at $x = ${h}$, which gives the asymptote\n$y = 0$ when $${logTex(2, h)} = ${-k}$, so $${lin(1, -h)} = 2^{${-k}} = ${2 ** -k}$\n$x = ${x0}$${y0 == null ? '' : `. The $y$-intercept is $${y0}$`}`, answerDiagram: logPlane([G(2, h, k)], { points: [{ on: 0, x: x0, label: 'x' }] }) };
        },
        function inverseRule(rng) {
            const b = rc(rng, [2, 3, 'e']), h = signed(rng, 1, 6), k = signed(rng, 1, 5);
            return { clue: `Make $x$ the subject of $y = ${logTex(b, h, k)}$. Where does the curve meet $y = ${k}$?`, ...say(`$x = ${b}^{${lin(1, -k, 'y')}} ${h < 0 ? '-' : '+'} ${Math.abs(h)}$, at ${pt(h + 1, k)}`), worked: `$${logTex(b, h)} = ${lin(1, -k, 'y')}$\n$${lin(1, -h)} = ${b}^{${lin(1, -k, 'y')}}$\nAt $y = ${k}$ the index is $0$, so $x = 1 ${h < 0 ? '-' : '+'} ${Math.abs(h)} = ${h + 1}$` };
        },
        function lnVsLog(rng) {
            const a = ri(rng, 2, 5), x = rc(rng, [0.5, 2, 8, 20, 0.1]), big = x > 1;
            return { ...mcq(rng, `For $x = ${x}$, which is the greatest?`, big ? [`$\\log_{${a}} x$`, `$\\log_{${a + 1}} x$`, `$\\log_{${a + 3}} x$`, `$\\log_{${a + 6}} x$`] : [`$\\log_{${a + 6}} x$`, `$\\log_{${a + 3}} x$`, `$\\log_{${a + 1}} x$`, `$\\log_{${a}} x$`]), worked: `$\\log_b x = \\frac{\\ln x}{\\ln b}$, and $\\ln b$ grows with $b$\n$\\ln ${x}$ is ${big ? 'positive, so the smallest base gives the greatest value' : 'negative, so the largest base gives the value closest to $0$'}` };
        },
    ],
};
