// generators/topics/senior/ext2Mechanics.js — Extension 2, Applications of calculus to mechanics (ME2-12-05).
//   Easy   — one law, one formula or one reading
//   Medium — set up the equation of motion and use it
//   Hard   — integrate the equation of motion, or prove a result
// g is stated in every clue that needs a value for it.

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, eq, onEdge, say, shown } from '../../shared/senior.js';
import { ratio } from '../../shared/lineTex.js';
import { angleAnswer, clearAngle } from '../../shared/trig.js';
import { coef, fr, join, lin, piTex, surd, tex } from '../../shared/calcTex.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const ACC = ' m/s²', VEL = ' m/s', NEWT = ' N';
/** An answer rounded to `dp` places. */
const near = (v, dp, unit) => amount(shown(v, dp), unit);
/** The article before a number: a 7, an 8. */
const a_ = (v) => (/^(?:8|11$|18$)/.test(v) ? 'An' : 'A');
const PROOF = say('Proof in the working');
const q = (v) => `$${v}$`;
const k = (p, r, t) => { const [a, b] = fr(p, r); return b === 1 ? coef(a, t) : `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${b}}${t}`; };
const proof = (list, key, name) => Object.defineProperty((rng) => { const [clue, worked, diagram] = rcFresh(rng, list, `ext2 m ${key}`); return { clue, ...PROOF, worked, ...(diagram ? { diagram } : {}) }; }, 'name', { value: name });
const level = (push, drag, mass) => ({ type: 'forces', scene: 'level', mass, forces: [{ to: 'right', label: push }, { to: 'left', label: drag }] });
const slope = (angle, label) => ({ type: 'forces', scene: 'incline', angle, angleLabel: label, forces: [{ to: 'normal', label: 'N' }, { to: 'down', label: 'mg' }] });
const fall = (up, down = 'mg') => ({ type: 'forces', scene: 'air', forces: [{ to: 'up', label: up }, { to: 'down', label: down }], motion: { to: 'down', label: 'v' } });
const rise = { type: 'forces', scene: 'air', forces: [{ to: -60, label: 'kv' }, { to: 'down', label: 'mg' }], motion: { to: 'up', label: 'v' } };

// ── Forces and motion in a straight line ────────────────────────────────────────
export const FORCES = {
    Easy: [
        function netForce(rng) {
            const m = ri(rng, 2, 20), a = ri(rng, 1, 9), R = ri(rng, 1, 9) * 5, F = m * a + R, what = rc(rng, ['trolley', 'sled', 'crate', 'cart']);
            return { clue: `${a_(m)} ${m} kg ${what} is pushed along level ground by a ${F} N force. A ${R} N force acts against it. Find its acceleration.`, ...amount(a, ACC), worked: `The net force is $${F} - ${R} = ${m * a}$ N. Use $F = ma$: $${m * a} \\div ${m} = ${a}$`, diagram: level(`${F} N`, `${R} N`, `${m} kg`) };
        },
        function weightValue(rng) {
            const m = ri(rng, 2, 60), g = rc(rng, [9.8, 10]), w = Math.round(m * g * 10) / 10;
            return { clue: `Find the weight of a ${m} kg mass. Use $g = ${g}$ m/s².`, ...amount(w, NEWT), worked: `Weight is $mg$: $${m} \\times ${g} = ${w}$` };
        },
        function vdvdxForm(rng) {
            const [v, bad, w] = rcFresh(rng, [['v\\frac{dv}{dx}', ['\\frac{dv}{dx}', 'x\\frac{dv}{dt}', '\\frac{dx}{dv}'], 'By the chain rule $\\frac{dv}{dt} = \\frac{dv}{dx} \\times \\frac{dx}{dt}$, and $\\frac{dx}{dt} = v$'], ['\\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right)', ['\\frac{d}{dt}\\left(\\frac{1}{2}v^2\\right)', '\\frac{d}{dx}(v^2)', '\\frac{1}{2}v^2'], 'The derivative of $\\frac{1}{2}v^2$ with respect to $x$ is $v\\frac{dv}{dx}$']], 'ext2 vdvdx');
            return { ...mcq(rng, `Which expression is equal to the acceleration $\\ddot{x}$, when $v$ is a function of ${rc(rng, ['$x$', 'displacement', 'position'])}?`, [v, ...bad].map(q)), worked: w };
        },
        function accelFromV(rng) {
            const a = signed(rng, 1, 5), b = signed(rng, 1, 9), x = ri(rng, 1, 6), v = a * x + b;
            return v === 0 ? null : { clue: `A particle moves so that $v = ${lin(a, b)}$, where $x$ is in metres and $v$ is in m/s. Find its acceleration at $x = ${x}$.`, ...amount(a * v, ACC), worked: `$\\ddot{x} = v\\frac{dv}{dx}$. At $x = ${x}$, $v = ${v}$ and $\\frac{dv}{dx} = ${a}$: $${v} \\times ${a < 0 ? `(${a})` : a} = ${a * v}$` };
        },
        function whichForm(rng) {
            const [g, want, v, bad, w] = rcFresh(rng, [['acceleration as a function of $x$', '$v$ in terms of $x$', 'v\\frac{dv}{dx}', ['\\frac{dv}{dt}', '\\frac{d^2x}{dt^2}', 'x\\frac{dx}{dt}'], 'It has only $v$ and $x$, so the variables separate'], ['acceleration as a function of $v$', '$v$ in terms of $t$', '\\frac{dv}{dt}', ['v\\frac{dv}{dx}', '\\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right)', 'x\\frac{dv}{dx}'], 'It has only $v$ and $t$, so the variables separate'], ['acceleration as a function of $t$', '$v$ in terms of $t$', '\\frac{dv}{dt}', ['v\\frac{dv}{dx}', '\\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right)', 'x\\frac{dv}{dx}'], 'Integrate once with respect to $t$'], ['acceleration as a function of $v$', '$x$ in terms of $v$', 'v\\frac{dv}{dx}', ['\\frac{dv}{dt}', '\\frac{d^2x}{dt^2}', 'x\\frac{dx}{dt}'], 'It has only $v$ and $x$, so the variables separate']], 'ext2 which form');
            return { ...mcq(rng, `You know the ${g} and want ${want}. Which form of $\\ddot{x}$ is best?`, [v, ...bad].map(q)), worked: w };
        },
    ],
    Medium: [
        function vFromX(rng) {
            const u = ri(rng, 1, 9), a = ri(rng, 1, 5), b = ri(rng, 1, 9), X = ri(rng, 1, 6), s = u * u + 2 * a * X * X + 2 * b * X, r = Math.sqrt(s);
            return !Number.isInteger(r) ? null : { clue: `A particle starts at $x = 0$ with a velocity of ${u} m/s, and $\\ddot{x} = ${lin(2 * a, b)}$. Find its speed at $x = ${X}$.`, ...amount(r, VEL), worked: `$\\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right) = ${lin(2 * a, b)}$, so $\\frac{1}{2}v^2 = ${join(coef(a, 'x^2'), coef(b, 'x'))} + C$, and $C = ${ratio(u * u, 2)}$\n$v^2 = ${join(coef(2 * a, 'x^2'), coef(2 * b, 'x'), u * u)}$. At $x = ${X}$, $v^2 = ${s}$, so $v = ${r}$` };
        },
        function inverseSquare(rng) {
            const a = ri(rng, 1, 5), c = ri(rng, 2, 6), K = ri(rng, 1, 10) * 2, X = a * c, vv = fr(2 * K * (c - 1), X);   // from rest at x = a, acceleration K/x²
            return { clue: `A particle starts from rest at $x = ${a}$ and $\\ddot{x} = \\frac{${K}}{x^2}$. Find $v^2$ when $x = ${X}$.`, ...tex(ratio(...vv)), worked: `$\\frac{1}{2}v^2 = -\\frac{${K}}{x} + C$, and $v = 0$ at $x = ${a}$ gives $C = ${ratio(K, a)}$\n$v^2 = ${ratio(2 * K, a)} - \\frac{${2 * K}}{x}$. At $x = ${X}$ it is $${ratio(...vv)}$` };
        },
        function twoForces(rng) {
            const [p, r, h] = rcFresh(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]], 'ext2 triples'), s = ri(rng, 1, 4), m = ri(rng, 2, 12), a = fr(h * s, m);
            return a[1] > 2 ? null : { clue: `Two forces of ${p * s} N and ${r * s} N act at right angles on a ${m} kg particle. Find the size of its acceleration.`, ...amount(a[0] / a[1], ACC), worked: `The net force is $\\sqrt{${p * s}^2 + ${r * s}^2} = ${h * s}$ N\n$a = ${h * s} \\div ${m} = ${a[0] / a[1]}$`, diagram: { type: 'forces', scene: 'air', forces: [{ to: 'right', label: `${r * s} N` }, { to: 'up', label: `${p * s} N` }] } };
        },
        function pulledAtAngle(rng) {
            const m = ri(rng, 2, 12), A = rc(rng, [20, 25, 30, 35, 40, 50, 60]), T = ri(rng, 4, 20) * 5, F = T * Math.cos(A * Math.PI / 180), a = F / m; if (a < 1) return null;
            return onEdge(a, 1) ? null : { clue: `${a_(m)} ${m} kg box on smooth level ground is pulled by a rope at $${A}^\\circ$ to the ground. The tension is ${T} N. Find the acceleration, to one decimal place.`, ...near(a, 1, ACC), worked: `Only the horizontal part of the tension moves it: $${T}\\cos ${A}^\\circ ${eq(F, Number(F.toFixed(2)))} ${shown(F, 2)}$ N\n$a = \\frac{${T}\\cos ${A}^\\circ}{${m}} \\approx ${shown(a, 1)}$`, diagram: { type: 'forces', scene: 'level', mass: `${m} kg`, forces: [{ to: A, label: `${T} N` }, { to: 'up', label: 'N' }, { to: 'down', label: 'mg' }] } };
        },
        function accelFunction(rng) {
            const [l, a, w] = rcFresh(rng, (() => { const c = ri(rng, 2, 6), d = ri(rng, 1, 5); return [[`v = ${c}e^{-x}`, `-${c * c}e^{-2x}`, `\\frac{1}{2}v^2 = ${ratio(c * c, 2)}e^{-2x}$\nDifferentiate with respect to $x$: $-${c * c}e^{-2x}`], [`v = \\frac{${c}}{x + ${d}}`, `-\\frac{${c * c}}{(x + ${d})^3}`, `\\frac{dv}{dx} = -\\frac{${c}}{(x + ${d})^2}$\nMultiply by $v$: $-\\frac{${c * c}}{(x + ${d})^3}`], [`v^2 = ${c * 2}x^2 + ${d * 2}`, coef(2 * c, 'x'), `\\frac{1}{2}v^2 = ${coef(c, 'x^2')} + ${d}$\nDifferentiate with respect to $x$: $${2 * c}x`], [`v = \\sqrt{${2 * c}x + ${d}}`, String(c), `\\frac{1}{2}v^2 = ${c}x + ${ratio(d, 2)}$\nDifferentiate with respect to $x$: $${c}`]]; })(), 'ext2 accel fn');
            return { clue: `A particle moves so that $${l}$. Find its acceleration in terms of $x$, or as a number if it is constant.`, ...tex(a), worked: `$${w}$` };
        },
        function changingForce(rng) {
            const m = ri(rng, 2, 9), b = ri(rng, 1, 5), T = ri(rng, 2, 6), v = b * T * T;
            return { clue: `${a_(m)} ${m} kg particle starts from rest. The force on it after $t$ seconds is $${2 * b * m}t$ newtons. Find its velocity after ${T} s.`, ...amount(v, VEL), worked: `$F = ma$ gives $\\frac{dv}{dt} = ${2 * b * m}t \\div ${m}$, which is $${2 * b}t$\nIntegrate from rest: $v = ${coef(b, 't^2')}$. At $t = ${T}$, $v = ${v}$` };
        },
    ],
    Hard: [
        function xInTime(rng) {
            const a = ri(rng, 1, 6), [l, s, w] = rcFresh(rng, [[`\\ddot{x} = ${coef(a * a, 'x')}$, and $v = ${coef(a, 'x')}$ with $x = 1$ when $t = 0`, `x = e^{${coef(a, 't')}}`, `$\\frac{dx}{dt} = ${coef(a, 'x')}$, so $\\frac{dt}{dx} = \\frac{1}{${coef(a, 'x')}}$\n$t = ${k(1, a, '\\ln x')} + C$, and $x = 1$ at $t = 0$ gives $C = 0$\nSo $x = e^{${coef(a, 't')}}$`], [`v = ${a === 1 ? '' : a}e^{-x}$, and $x = 0$ when $t = 0`, `x = \\ln(${coef(a, 't')} + 1)`, `$\\frac{dx}{dt} = ${a === 1 ? '' : a}e^{-x}$, so $e^x\\,dx = ${a === 1 ? '' : a}\\,dt$\n$e^x = ${coef(a, 't')} + C$, and $x = 0$ at $t = 0$ gives $C = 1$\nSo $x = \\ln(${coef(a, 't')} + 1)$`], [`v = ${a === 1 ? '' : a}(1 + x^2)$, and $x = 0$ when $t = 0`, `x = \\tan ${coef(a, 't')}`, `$\\frac{dx}{1 + x^2} = ${a === 1 ? '' : a}\\,dt$\n$\\tan^{-1} x = ${coef(a, 't')} + C$, and $x = 0$ at $t = 0$ gives $C = 0$\nSo $x = \\tan ${coef(a, 't')}$`]], 'ext2 x in time');
            return { clue: `A particle moves so that $${l}$. Find $x$ in terms of $t$.`, ...tex(s), worked: w };
        },
        function escapeSpeed(rng) {
            const R = ri(rng, 1, 5), K = ri(rng, 1, 6) * 2 * R, e = 2 * K / R;   // from x = R, acceleration -K/x²
            return { clue: `A particle leaves $x = ${R}$ with velocity $u > 0$, and $\\ddot{x} = -\\frac{${K}}{x^2}$. Find the least value of $u$ for which it never stops.`, ...tex(`u = ${surd(1, e)}`), worked: `$\\frac{1}{2}v^2 = \\frac{${K}}{x} + C$, and $v = u$ at $x = ${R}$ gives $v^2 = u^2 - ${e} + \\frac{${2 * K}}{x}$\nAs $x \\to \\infty$ the last term goes to $0$. $v^2$ stays positive if $u^2 \\ge ${e}$\nThe least value is $u = ${surd(1, e)}$` };
        },
        proof([
            ['Prove that $\\ddot{x} = \\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right)$.', '$\\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right) = \\frac{d}{dv}\\left(\\frac{1}{2}v^2\\right) \\times \\frac{dv}{dx}$, which is $v\\frac{dv}{dx}$\n$v = \\frac{dx}{dt}$, so this is $\\frac{dx}{dt} \\times \\frac{dv}{dx}$\nBy the chain rule that is $\\frac{dv}{dt}$, the acceleration'],
            ['A particle has constant acceleration $a$ and starts at $x = 0$ with velocity $u$. Use $\\ddot{x} = v\\frac{dv}{dx}$ to prove that $v^2 = u^2 + 2ax$.', '$v\\frac{dv}{dx} = a$, so $\\int v\\,dv = \\int a\\,dx$\n$\\frac{1}{2}v^2 = ax + C$, and $v = u$ at $x = 0$ gives $C = \\frac{1}{2}u^2$\nMultiply by $2$: $v^2 = u^2 + 2ax$'],
            ['A particle starts from rest at $x = a$, where $a > 0$, and $\\ddot{x} = -\\frac{k}{x^2}$ with $k > 0$. Prove that $v^2 = 2k\\left(\\frac{1}{x} - \\frac{1}{a}\\right)$.', '$\\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right) = -\\frac{k}{x^2}$\n$\\frac{1}{2}v^2 = \\frac{k}{x} + C$, and $v = 0$ at $x = a$ gives $C = -\\frac{k}{a}$\nSo $v^2 = 2k\\left(\\frac{1}{x} - \\frac{1}{a}\\right)$'],
        ], 'force proofs', 'proveMotion'),
        function stoppingPoint(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 6), X = ri(rng, 1, 6), uu = 2 * a * X * X + 2 * b * X, u = Math.sqrt(uu);   // decelerating: -(2a x + b), 1st stop at X
            return !Number.isInteger(u) ? null : { clue: `A particle leaves the origin at ${u} m/s, and $\\ddot{x} = -(${lin(2 * a, b)})$, in metres and seconds. How far does it go before it first stops?`, ...amount(X, ' m'), worked: `$v^2 = ${uu} - ${coef(2 * a, 'x^2')} - ${coef(2 * b, 'x')}$\n$v = 0$ gives $${coef(a, 'x^2')} + ${coef(b, 'x')} - ${uu / 2} = 0$\nThe positive solution is $x = ${X}$` };
        },
        function speedLimit(rng) {
            const n = ri(rng, 1, 7), a = 2 * n * n;
            return { clue: `A particle starts from rest at the origin, and $\\ddot{x} = ${a}e^{-x}$. What value does its speed approach as it moves away?`, ...amount(2 * n, VEL), worked: `$\\frac{1}{2}v^2 = -${a}e^{-x} + C$, and $v = 0$ at $x = 0$ gives $C = ${a}$\nSo $v^2 = ${2 * a}(1 - e^{-x})$\nAs $x \\to \\infty$, $v^2 \\to ${2 * a}$, so the speed approaches $${2 * n}$` };
        },
        function greatestSpeed(rng) {
            const j = ri(rng, 1, 3), a = 2 * j * j, m = ri(rng, 1, 5), b = 2 * a * m;
            return { clue: `A particle starts from rest at the origin, and $\\ddot{x} = ${b} - ${2 * a}x$. Find its greatest speed.`, ...amount(2 * j * m, VEL), worked: `$\\frac{1}{2}v^2 = ${b}x - ${coef(a, 'x^2')}$, since $v = 0$ at $x = 0$\nThe speed is greatest where $\\ddot{x} = 0$, so $x = ${m}$\n$v^2 = ${2 * b} \\times ${m} - ${2 * a} \\times ${m * m} = ${4 * j * j * m * m}$, so $v = ${2 * j * m}$` };
        },
    ],
};

// ── Simple harmonic motion ──────────────────────────────────────────────────────
const shift = (c) => (c ? `(x ${c < 0 ? '+' : '-'} ${Math.abs(c)})` : 'x');
const period = (n) => piTex(...fr(2, n));
const motion = (n, c) => `\\ddot{x} = -${n === 1 ? '' : n * n}${shift(c)}`;
export const SHM = {
    Easy: [
        function readPeriod(rng) {
            const n = ri(rng, 1, 9);
            return { clue: `A particle moves so that $${motion(n, 0)}$, where $t$ is in seconds. Find its period.`, ...say(`$${period(n)}$ s`), worked: `$\\ddot{x} = -n^2x$ with $n^2 = ${n * n}$, so $n = ${n}$. The period is $\\frac{2\\pi}{n} = ${period(n)}$` };
        },
        function readCentre(rng) {
            const n = ri(rng, 1, 6), c = signed(rng, 1, 9);
            return { clue: `A particle moves in simple harmonic motion with $${motion(n, c)}$. Where is the centre of the motion?`, ...tex(`x = ${c}`), worked: `The centre is where $\\ddot{x} = 0$, so $x = ${c}$` };
        },
        function readAmplitude(rng) {
            const A = ri(rng, 2, 9), n = ri(rng, 1, 6), c = ri(rng, 0, 1) * ri(rng, 1, 9), f = rc(rng, ['sin', 'cos']), what = rc(rng, ['amplitude', 'greatest displacement', 'least displacement']), v = { amplitude: A, 'greatest displacement': c + A, 'least displacement': c - A }[what];
            return { clue: `The displacement of a particle is $x = ${c ? `${c} + ` : ''}${A}\\${f}${n === 1 ? ' t' : ` ${n}t`}$ metres. Find its ${what}.`, ...amount(v, ' m'), worked: what === 'amplitude' ? `The coefficient of $\\${f}$ is $${A}$` : `The values of $\\${f}$ run from $-1$ to $1$: $${c} ${what[0] === 'g' ? '+' : '-'} ${A} = ${v}$` };
        },
        function centreAmplitude(rng) {
            const A = ri(rng, 1, 9), c = signed(rng, 1, 8), lo = c - A, hi = c + A, ask = rc(rng, [0, 1]);
            return !lo || !hi ? null : { clue: `A particle in simple harmonic motion moves between $x = ${lo}$ and $x = ${hi}$. Find the ${ask ? 'centre' : 'amplitude'} of its motion.`, ...(ask ? tex(`x = ${c}`) : amount(A)), worked: ask ? `The centre is halfway: $\\frac{${lo} + ${hi < 0 ? `(${hi})` : hi}}{2} = ${c}$` : `The amplitude is half the distance between the ends: $\\frac{${hi} - ${lo < 0 ? `(${lo})` : lo}}{2} = ${A}$` };
        },
        function extremes(rng) {
            const A = ri(rng, 2, 9), n = ri(rng, 2, 6), what = rc(rng, ['speed', 'acceleration']), v = what === 'speed' ? n * A : n * n * A;
            return { clue: `A particle moves in simple harmonic motion with an amplitude of ${A} m and $n = ${n}$. Find its greatest ${what}.`, ...amount(v, what === 'speed' ? VEL : ACC), worked: what === 'speed' ? `It is at the centre: $nA = ${n} \\times ${A} = ${v}$` : `It is at the ends: $n^2A = ${n * n} \\times ${A} = ${v}$` };
        },
    ],
    Medium: [
        function speedAt(rng) {
            const [x, r, A] = rcFresh(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15]], 'ext2 shm triple'), n = ri(rng, 1, 5);
            return { clue: `A particle moves in simple harmonic motion about $x = 0$ with $${motion(n, 0)}$ and an amplitude of ${A} m. Find its speed when $x = ${x}$.`, ...amount(n * r, VEL), worked: `$v^2 = n^2(A^2 - x^2)$, with $n = ${n}$: $${n === 1 ? '' : `${n * n}`}(${A}^2 - ${x}^2) = ${n * n * r * r}$\nThe speed is $\\sqrt{${n * n * r * r}} = ${n * r}$` };
        },
        function fromVSquared(rng) {
            const n = ri(rng, 1, 3), A = ri(rng, 2, 6), c = signed(rng, 1, 5), N = n * n, rest = N * (A * A - c * c); if (!rest) return null;
            return { clue: `A particle moves so that $v^2 = ${join(rest, coef(2 * N * c, 'x'), coef(-N, 'x^2'))}$. It is in simple harmonic motion. Find its centre and amplitude.`, ...say(`Centre $x = ${c}$, amplitude $${A}$`), worked: `Complete the square: $v^2 = ${N === 1 ? '' : N}(${A * A} - ${c < 0 ? `(x + ${-c})` : `(x - ${c})`}^2)$\nCompare with $n^2(A^2 - (x - c)^2)$: $c = ${c}$ and $A = \\sqrt{${A * A}} = ${A}$` };
        },
        function isSHM(rng) {
            const A = ri(rng, 2, 9), n = ri(rng, 2, 6), c = ri(rng, 1, 9), f = rc(rng, ['sin', 'cos']);
            return { clue: `The displacement of a particle is $x = ${c} + ${A}\\${f} ${n}t$. Show that $\\ddot{x} = -${n * n}(x - ${c})$.`, ...PROOF, worked: `$\\dot{x} = ${f === 'sin' ? '' : '-'}${n * A}\\${f === 'sin' ? 'cos' : 'sin'} ${n}t$ and $\\ddot{x} = -${n * n * A}\\${f} ${n}t$\n$${A}\\${f} ${n}t = x - ${c}$, so $\\ddot{x} = -${n * n}(x - ${c})$` };
        },
        function firstTime(rng) {
            const n = ri(rng, 1, 6), A = 2 * ri(rng, 1, 6), [a, frac, w] = rcFresh(rng, [[A / 2, [1, 3], '\\frac{1}{2}'], [-A / 2, [2, 3], '-\\frac{1}{2}'], [0, [1, 2], '0'], [-A, [1, 1], '-1']], 'ext2 shm time'), t = piTex(...fr(frac[0], frac[1] * n));
            return { clue: `A particle moves so that $x = ${A}\\cos${n === 1 ? ' t' : ` ${n}t`}$. Find the first time that $x = ${a}$.`, ...tex(`t = ${t}`), worked: `$\\cos${n === 1 ? ' t' : ` ${n}t`} = ${w}$, and the first solution is $${n === 1 ? '' : n}t = ${piTex(...frac)}$${n === 1 ? '' : `\nDivide by $${n}$: $t = ${t}$`}` };
        },
        function tide(rng) {
            const lo = ri(rng, 1, 5), A = ri(rng, 1, 4), hi = lo + 2 * A, h = rc(rng, [5, 6]), T = 2 * h, x = lo + A / 2, t = T / 6;
            return { clue: `A harbour is ${lo} m deep at low tide and ${hi} m deep at high tide, ${h} hours later. The depth follows simple harmonic motion. How long after low tide is it first ${x} m deep?`, ...(Number.isInteger(t) ? amount(t, ' hours') : amount(100, ' minutes')), worked: `The centre is ${lo + A} m, the amplitude is ${A} m and the period is ${T} hours: $x = ${lo + A} - ${coef(A, `\\cos\\frac{\\pi t}{${h}}`)}$\n$\\cos\\frac{\\pi t}{${h}} = \\frac{1}{2}$ gives $\\frac{\\pi t}{${h}} = \\frac{\\pi}{3}$, so $t = ${ratio(h, 3)}$ hours${h === 5 ? ', which is $100$ minutes' : ''}` };
        },
        function writeEquation(rng) {
            const A = ri(rng, 2, 9), c = ri(rng, 1, 9), n = ri(rng, 2, 6);
            return { clue: `A particle moves in simple harmonic motion about $x = ${c}$ with a period of $${period(n)}$ seconds. It starts at rest at $x = ${c + A}$. Write $x$ in terms of $t$.`, ...tex(`x = ${c} + ${A}\\cos ${n}t`), worked: `The period is $\\frac{2\\pi}{n}$, so $n = ${n}$. The amplitude is $${c + A} - ${c} = ${A}$\nIt starts at its greatest displacement, so use cosine: $x = ${c} + ${A}\\cos ${n}t$` };
        },
    ],
    Hard: [
        function findNA(rng) {
            const n = ri(rng, 1, 4), [A2, [x1, r1], [x2, r2]] = rcFresh(rng, [[25, [3, 4], [4, 3]], [65, [1, 8], [4, 7]], [65, [4, 7], [7, 4]], [50, [1, 7], [5, 5]], [85, [2, 9], [6, 7]], [100, [6, 8], [8, 6]]], 'ext2 shm pairs'), A = Math.sqrt(A2);
            return { clue: `A particle moves in simple harmonic motion about $x = 0$. Its speed is ${n * r1} m/s at $x = ${x1}$ and ${n * r2} m/s at $x = ${x2}$. Find $n$ and the amplitude.`, ...say(`$n = ${n}$, amplitude $${Number.isInteger(A) ? A : `\\sqrt{${A2}}`}$ m`), worked: `$v^2 = n^2(A^2 - x^2)$: $${n * n * r1 * r1} = n^2(A^2 - ${x1 * x1})$ and $${n * n * r2 * r2} = n^2(A^2 - ${x2 * x2})$\nSubtract: $${n * n * (r1 * r1 - r2 * r2)} = ${x2 * x2 - x1 * x1}n^2$, so $n = ${n}$\nThen $A^2 = ${r1 * r1} + ${x1 * x1} = ${A2}$, so $A = ${Number.isInteger(A) ? A : `\\sqrt{${A2}}`}$` };
        },
        proof([
            ['A particle moves in simple harmonic motion with $\\ddot{x} = -n^2x$ and amplitude $A$. Use $\\ddot{x} = v\\frac{dv}{dx}$ to prove that $v^2 = n^2(A^2 - x^2)$.', '$v\\frac{dv}{dx} = -n^2x$, so $\\frac{1}{2}v^2 = -\\frac{1}{2}n^2x^2 + C$\n$v = 0$ at $x = A$, so $C = \\frac{1}{2}n^2A^2$\nMultiply by $2$: $v^2 = n^2(A^2 - x^2)$'],
            ['A particle moves so that $v^2 = n^2(A^2 - x^2)$, where $n$ and $A$ are constants. Prove that the motion is simple harmonic.', '$\\ddot{x} = \\frac{d}{dx}\\left(\\frac{1}{2}v^2\\right)$\n$\\frac{1}{2}v^2 = \\frac{1}{2}n^2A^2 - \\frac{1}{2}n^2x^2$, and its derivative is $-n^2x$\nThe acceleration is a negative multiple of the displacement, so the motion is simple harmonic'],
            ['The displacement of a particle is $x = a\\cos nt + b\\sin nt$, where $a$, $b$ and $n$ are constants. Prove that it moves in simple harmonic motion with amplitude $\\sqrt{a^2 + b^2}$.', '$\\ddot{x} = -n^2a\\cos nt - n^2b\\sin nt$, which is $-n^2x$. So the motion is simple harmonic\n$x = R\\cos(nt - \\alpha)$, where $R\\cos\\alpha = a$ and $R\\sin\\alpha = b$\nThe amplitude is $R$, and $R^2 = a^2 + b^2$'],
        ], 'shm proofs', 'proveSHM'),
        function combine(rng) {
            const [a, b, R] = rcFresh(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 15, 17]], 'ext2 shm combine'), n = ri(rng, 2, 6);
            return { clue: `The displacement of a particle is $x = ${a}\\cos ${n}t + ${b}\\sin ${n}t$ metres. Find its amplitude and its greatest speed.`, ...say(`$${R}$ m and $${n * R}$ m/s`), worked: `Write it as $R\\cos(${n}t - \\alpha)$, where $R = \\sqrt{${a}^2 + ${b}^2} = ${R}$\nSo the amplitude is $${R}$ m, and $n = ${n}$\nThe greatest speed is $nA = ${n} \\times ${R} = ${n * R}$ m/s` };
        },
        function travelTime(rng) {
            const A = 2 * ri(rng, 1, 6), T = ri(rng, 1, 6) * 12, [from, to, f, w] = rcFresh(rng, [['the centre', `$x = ${A / 2}$`, 12, '\\sin\\frac{2\\pi t}{T} = \\frac{1}{2}'], [`$x = ${A}$`, `$x = ${A / 2}$`, 6, '\\cos\\frac{2\\pi t}{T} = \\frac{1}{2}'], [`$x = ${A}$`, `$x = ${-A / 2}$`, 3, '\\cos\\frac{2\\pi t}{T} = -\\frac{1}{2}']], 'ext2 shm travel');
            return { clue: `A particle in simple harmonic motion about $x = 0$ has an amplitude of ${A} m and a period of ${T} s. Find the least time it takes to move from ${from} to ${to}.`, ...amount(T / f, ' s'), worked: `Start the clock at ${from}: $${w}$, where $T = ${T}$\nThe first solution is $\\frac{2\\pi t}{T} = ${piTex(...fr(2, f))}$\n$t = \\frac{T}{${f}}$, and $${T} \\div ${f} = ${T / f}$` };
        },
        function withinTime(rng) {
            const A = 2 * ri(rng, 1, 5), c = ri(rng, 1, 6) + A, T = rc(rng, [12, 24]), d = c + A / 2;
            return { clue: `The depth of water in a channel is $x = ${c} + ${A}\\cos\\frac{\\pi t}{${T / 2}}$ metres after $t$ hours. A ship needs at least ${d} m. For how many hours in each period of ${T} hours can it pass?`, ...amount(T / 3, ' hours'), worked: `It needs $\\cos\\frac{\\pi t}{${T / 2}} \\ge \\frac{1}{2}$\nThis holds within $\\frac{\\pi}{3}$ either side of high water, and $\\frac{\\pi t}{${T / 2}} = \\frac{\\pi}{3}$ gives $t = ${T / 6}$\n$2 \\times ${T / 6} = ${T / 3}$ hours` };
        },
        function fromGreatest(rng) {
            const n = ri(rng, 2, 6), A = ri(rng, 2, 9);
            return { clue: `A particle moves in simple harmonic motion. Its greatest speed is ${n * A} m/s and its greatest acceleration is ${n * n * A} m/s². Find its amplitude and its period.`, ...say(`$${A}$ m and $${period(n)}$ s`), worked: `$nA = ${n * A}$ and $n^2A = ${n * n * A}$\nDivide: $n = ${n * n * A} \\div ${n * A} = ${n}$, so $A = ${n * A} \\div ${n} = ${A}$\nThe period is $\\frac{2\\pi}{n} = ${period(n)}$` };
        },
    ],
};

// ── Motion without resistance: inclines and one pulley ──────────────────────────
const SIN = { 30: 0.5 };
export const SMOOTH = {
    Easy: [
        function slopeAccel(rng) {
            const A = ri(rng, 3, 12) * 5, g = rc(rng, [9.8, 10]), a = g * Math.sin(A * Math.PI / 180), e = A === 30;
            return onEdge(a, 1) ? null : { clue: `A block slides down a smooth slope at $${A}^\\circ$ to the horizontal. Use $g = ${g}$ m/s² to find its acceleration, to one decimal place.`, ...(e ? amount(g * SIN[30], ACC) : near(a, 1, ACC)), worked: `The part of the weight down the slope is $mg\\sin ${A}^\\circ$, so $a = ${g}\\sin ${A}^\\circ ${eq(a, Number(a.toFixed(1)))} ${e ? g * SIN[30] : shown(a, 1)}$`, diagram: slope(A) };
        },
        function slopeParts(rng) {
            const [v, bad, w, what] = rcFresh(rng, [['mg\\sin\\theta', ['mg\\cos\\theta', 'mg\\tan\\theta', 'mg'], 'The angle between the weight and the normal line is $\\theta$, and this part is opposite it', 'down the slope'], ['mg\\cos\\theta', ['mg\\sin\\theta', 'mg\\tan\\theta', 'mg'], 'The angle between the weight and the normal line is $\\theta$, and this part is next to it', 'at right angles to the slope']], 'ext2 slope parts'), ask = rc(rng, ['Which is', 'What is', 'Choose']);
            return { ...mcq(rng, `A block of mass $m$ is on a smooth slope at angle $\\theta$. ${ask} the component of its weight ${what}${ask === 'Choose' ? '.' : '?'}`, [v, ...bad].map(q)), worked: w, diagram: slope(28, 'θ') };
        },
        function normalForce(rng) {
            const A = ri(rng, 2, 12) * 5, m = ri(rng, 2, 20), N = m * 10 * Math.cos(A * Math.PI / 180), e = A === 60;
            return onEdge(N, 0) ? null : { clue: `${a_(m)} ${m} kg block is on a smooth slope at $${A}^\\circ$. Use $g = 10$ m/s² to find the normal force on it, to the nearest newton.`, ...(e ? amount(m * 5, NEWT) : near(N, 0, NEWT)), worked: `There is no motion at right angles to the slope, so $N = ${m * 10}\\cos ${A}^\\circ ${e ? '=' : eq(N, Math.round(N))} ${Math.round(N)}$`, diagram: slope(A) };
        },
        function pulleyAccel(rng) {
            const b = ri(rng, 1, 9), a = b + ri(rng, 1, 9), v = fr((a - b) * 10, a + b);
            return 10 * v[0] % v[1] ? null : { clue: `Masses of ${a} kg and ${b} kg hang from a light string over a smooth pulley. Use $g = 10$ m/s² to find their acceleration.`, ...amount(v[0] / v[1], ACC), worked: `For the two together, the net force is $${a * 10} - ${b * 10} = ${(a - b) * 10}$ N. The total mass is ${a + b} kg: $${(a - b) * 10} \\div ${a + b} = ${v[0] / v[1]}$`, diagram: { type: 'forces', scene: 'hanging', masses: [`${a} kg`, `${b} kg`], forces: [] } };
        },
        function fallSpeed(rng) {
            const t = ri(rng, 1, 9), h = 5 * t * t;
            return { clue: `A stone is dropped from a height of ${h} m, with no air resistance. Use $g = 10$ m/s² to find its speed as it reaches the ground.`, ...amount(10 * t, VEL), worked: `$v\\frac{dv}{dx} = g$ gives $v^2 = 2gx$: $2 \\times 10 \\times ${h} = ${20 * h}$, so $v = ${10 * t}$` };
        },
    ],
    Medium: [
        function slopeSpeed(rng) {
            const A = ri(rng, 3, 12) * 5, L = ri(rng, 2, 20), a = 10 * Math.sin(A * Math.PI / 180), v = Math.sqrt(2 * a * L);
            return Number.isInteger(v) || onEdge(v, 1) ? null : { clue: `A block starts from rest and slides ${L} m down a smooth slope at $${A}^\\circ$. Use $g = 10$ m/s² to find its speed then, to one decimal place.`, ...near(v, 1, VEL), worked: `$v\\frac{dv}{dx} = 10\\sin ${A}^\\circ$, so $\\frac{1}{2}v^2 = 10x\\sin ${A}^\\circ$\n$v = \\sqrt{2 \\times 10 \\times ${L}\\sin ${A}^\\circ} \\approx ${shown(v, 1)}$`, diagram: slope(A) };
        },
        function pulleyTension(rng) {
            const b = ri(rng, 1, 9), a = b + ri(rng, 1, 9), ac = (a - b) * 10 / (a + b), T = b * (10 + ac);
            return Math.abs(ac * 10 - Math.round(ac * 10)) > 1e-9 ? null : { clue: `Masses of ${a} kg and ${b} kg hang from a light string over a smooth pulley. Use $g = 10$ m/s² to find the tension in the string.`, ...amount(Number(T.toFixed(1)), NEWT), worked: `The acceleration is $\\frac{${a * 10} - ${b * 10}}{${a + b}} = ${ac}$ m/s²\nFor the ${b} kg mass, $T - ${b * 10} = ${b} \\times ${ac}$, so $T = ${Number(T.toFixed(1))}$`, diagram: { type: 'forces', scene: 'hanging', masses: [`${a} kg`, `${b} kg`], forces: [{ on: 0, to: 'down', label: `${a * 10} N` }, { on: 1, to: 'down', label: `${b * 10} N` }] } };
        },
        function tablePulley(rng) {
            const M = ri(rng, 1, 9), h = ri(rng, 1, 9), a = h * 10 / (M + h), T = M * a;
            return Math.abs(a * 10 - Math.round(a * 10)) > 1e-9 ? null : { clue: `${a_(M)} ${M} kg block on a smooth table is joined by a light string over a smooth pulley to a ${h} kg mass that hangs. Use $g = 10$ m/s² to find the acceleration and the tension.`, ...say(`$${a}$ m/s² and $${Number(T.toFixed(1))}$ N`), worked: `For the two together: $${h * 10} = ${M + h}a$, so $a = ${a}$\nOnly the tension moves the block: $T = ${M} \\times ${a} = ${Number(T.toFixed(1))}$`, diagram: { type: 'forces', scene: 'table', masses: [`${M} kg`, `${h} kg`], forces: [{ on: 1, to: 'down', label: `${h * 10} N` }] } };
        },
        function upSlope(rng) {
            const u = ri(rng, 2, 12) * 2, A = 30, x = u * u / 10;
            return { clue: `A block is sent up a smooth slope at $${A}^\\circ$ with a speed of ${u} m/s. Use $g = 10$ m/s² to find how far up the slope it goes.`, ...amount(x, ' m'), worked: `$v\\frac{dv}{dx} = -10\\sin ${A}^\\circ$, which is $-5$, so $\\frac{1}{2}v^2 = ${u * u / 2} - 5x$\n$v = 0$ gives $x = ${u * u / 2} \\div 5 = ${x}$`, diagram: slope(A) };
        },
        function slopeAngle(rng) {
            const a = ri(rng, 2, 9), A = Math.asin(a / 10) * 180 / Math.PI, r = angleAnswer(A, true);
            return !clearAngle(A, true) ? null : { clue: `A block slides down a smooth slope with an acceleration of ${a} m/s². Use $g = 10$ m/s² to find the angle of the slope, to the nearest minute.`, ...r.out, worked: `$${a} = 10\\sin\\theta$, so $\\sin\\theta = ${a / 10}$\n$\\theta = \\sin^{-1}(${a / 10}) ${r.eq} ${r.tex}$`, diagram: slope(28, 'θ') };
        },
        function towedBlock(rng) {
            const m = ri(rng, 1, 9), M = ri(rng, 1, 9), a = ri(rng, 1, 6), F = (m + M) * a;
            return { clue: `Blocks of ${M} kg and ${m} kg are joined by a light string on smooth level ground. A ${F} N force pulls the ${M} kg block away from the other. Find the tension in the string.`, ...amount(m * a, NEWT), worked: `For the two together, $a = ${F} \\div ${m + M} = ${a}$ m/s²\nOnly the tension moves the ${m} kg block: $T = ${m} \\times ${a} = ${m * a}$` };
        },
    ],
    Hard: [
        function twoBodySlope(rng) {
            const m = ri(rng, 1, 8), M = ri(rng, 1, 8), F = 10 * M - 5 * m, a = Math.abs(F) / (m + M), up = F > 0;
            return !F || Math.abs(a * 10 - Math.round(a * 10)) > 1e-9 ? null : { clue: `${a_(m)} ${m} kg block on a smooth slope at $30^\\circ$ is joined by a light string over a smooth pulley at the top to a ${M} kg mass that hangs. Use $g = 10$ m/s² to find the acceleration, and say which way the block moves.`, ...say(`$${a}$ m/s², ${up ? 'up' : 'down'} the slope`), worked: `Along the string, the ${M} kg mass pulls with $${10 * M}$ N. The block's weight pulls down the slope with $${10 * m}\\sin 30^\\circ = ${5 * m}$ N\nThe net force is $${Math.max(10 * M, 5 * m)} - ${Math.min(10 * M, 5 * m)} = ${Math.abs(F)}$ N, so the block moves ${up ? 'up' : 'down'} the slope\n$a = ${Math.abs(F)} \\div ${m + M} = ${a}$`, diagram: { type: 'forces', scene: 'incline', angle: 30, mass: m, forces: [{ to: 'up-slope', label: 'T' }, { to: 'normal', label: 'N' }, { to: 'down', label: `${10 * m} N` }] } };
        },
        proof([
            ['A particle slides from rest down a smooth slope of length $L$ at angle $\\theta$. Prove that its speed at the bottom is $\\sqrt{2gL\\sin\\theta}$.', 'Down the slope, $m\\ddot{x} = mg\\sin\\theta$, so $v\\frac{dv}{dx} = g\\sin\\theta$\n$\\frac{1}{2}v^2 = gx\\sin\\theta$, since $v = 0$ at $x = 0$\nAt $x = L$, $v = \\sqrt{2gL\\sin\\theta}$', slope(28, 'θ')],
            ['Masses $M$ and $m$, with $M > m$, hang from a light string over a smooth pulley. Prove that the acceleration is $\\frac{(M - m)g}{M + m}$.', 'For $M$, moving down: $Mg - T = Ma$. For $m$, moving up: $T - mg = ma$\nAdd them: $Mg - mg = Ma + ma$\nSo $a = \\frac{(M - m)g}{M + m}$', { type: 'forces', scene: 'hanging', masses: ['M', 'm'], forces: [{ on: 0, to: 'down', label: 'Mg' }, { on: 1, to: 'down', label: 'mg' }] }],
            ['Masses $M$ and $m$ hang from a light string over a smooth pulley. Prove that the tension is $\\frac{2Mmg}{M + m}$.', 'The equations are $Mg - T = Ma$ and $T - mg = ma$\nMultiply the first by $m$ and the second by $M$, and subtract: $Mmg - mT = MT - Mmg$\n$2Mmg = (M + m)T$, so $T = \\frac{2Mmg}{M + m}$', { type: 'forces', scene: 'hanging', masses: ['M', 'm'], forces: [{ on: 0, to: 'down', label: 'Mg' }, { on: 1, to: 'down', label: 'mg' }] }],
        ], 'smooth proofs', 'proveSmooth'),
        function pulleyDrop(rng) {
            const b = ri(rng, 1, 9), a = b + ri(rng, 1, 9), ac = (a - b) * 10 / (a + b), t = ri(rng, 1, 4), d = ac * t * t / 2;
            return Math.abs(d * 10 - Math.round(d * 10)) > 1e-9 || Math.abs(ac * 10 - Math.round(ac * 10)) > 1e-9 || d < 1 || d > 20 ? null : { clue: `Masses of ${a} kg and ${b} kg hang at rest from a light string over a smooth pulley, with the ${a} kg mass ${d} m above the floor. Use $g = 10$ m/s² to find the time it takes to reach the floor after they are let go.`, ...amount(t, ' s'), worked: `$${a * 10} - T = ${a}a$ and $T - ${b * 10} = ${b === 1 ? '' : b}a$\nAdd them: $${(a - b) * 10} = ${a + b}a$, so $a = ${ac}$\n$x = \\frac{1}{2} ${ac === 1 ? '' : `\\times ${ac}`}t^2$, and $x = ${d}$ gives $t^2 = ${t * t}$, so $t = ${t}$`, diagram: { type: 'forces', scene: 'hanging', masses: [`${a} kg`, `${b} kg`], forces: [] } };
        },
        function upAndBack(rng) {
            const n = ri(rng, 1, 5), u = 5 * n;
            return { clue: `A block is sent up a smooth slope at $30^\\circ$ at ${u} m/s. Use $g = 10$ m/s² to find the time until it returns to its starting point, and its speed then.`, ...say(`$${2 * n}$ s and $${u}$ m/s`), worked: `$\\frac{dv}{dt} = -10\\sin 30^\\circ$, which is $-5$, so $v = ${u} - 5t$ and $x = ${u}t - \\frac{5}{2}t^2$\n$x = 0$ gives $t = ${u} \\times \\frac{2}{5} = ${2 * n}$\n$v = ${u} - 5 \\times ${2 * n} = -${u}$, so its speed is $${u}$ m/s`, diagram: slope(30) };
        },
        function threeMasses(rng) {
            const m = ri(rng, 1, 8), q1 = ri(rng, 1, 6), M = q1 + ri(rng, 1, 6), a = (M - q1) * 10 / (m + M + q1);
            return Math.abs(a * 10 - Math.round(a * 10)) > 1e-9 ? null : { clue: `${a_(m)} ${m} kg block is on a smooth table. Light strings over smooth pulleys join it to a ${M} kg mass that hangs on one side and a ${q1} kg mass that hangs on the other. Use $g = 10$ m/s² to find the acceleration, and the tension on the side of the ${M} kg mass.`, ...say(`$${a}$ m/s² and $${Number((M * (10 - a)).toFixed(1))}$ N`), worked: `For the three together, the net force is $${10 * M} - ${10 * q1} = ${10 * (M - q1)}$ N\n$a = ${10 * (M - q1)} \\div ${m + M + q1} = ${a}$\nFor the ${M} kg mass, $${10 * M} - T = ${M} \\times ${a}$, so $T = ${Number((M * (10 - a)).toFixed(1))}$` };
        },
    ],
};

// ── Resisted motion ─────────────────────────────────────────────────────────────
export const RESISTED = {
    Easy: [
        function terminalLinear(rng) {
            const c = ri(rng, 1, 10), m = ri(rng, 1, 12), V = fr(m * 10, c);
            return V[1] > 2 ? null : { clue: `${a_(m)} ${m} kg object falls with a resistance of $${coef(c, 'v')}$ newtons. Use $g = 10$ m/s² to find its terminal velocity.`, ...amount(V[0] / V[1], VEL), worked: `At terminal velocity the forces balance: $${coef(c, 'v')} = ${m * 10}$, so $v = ${V[0] / V[1]}$`, diagram: fall(coef(c, 'v'), `${m * 10} N`) };
        },
        function terminalSquare(rng) {
            const V = ri(rng, 2, 12), m = ri(rng, 1, 20), c = fr(m * 10, V * V); if (c[1] !== 1 && c[1] !== 2 && c[1] !== 4 && c[1] !== 5 && c[1] !== 10) return null;
            const K = c[0] / c[1];
            return { clue: `${a_(m)} ${m} kg object falls with a resistance of $${K === 1 ? '' : K}v^2$ newtons. Use $g = 10$ m/s² to find its terminal velocity.`, ...amount(V, VEL), worked: `At terminal velocity the forces balance: $${K === 1 ? '' : K}v^2 = ${m * 10}$, so $v^2 = ${V * V}$ and $v = ${V}$`, diagram: fall(`${K === 1 ? '' : K}v²`, `${m * 10} N`) };
        },
        function theEquation(rng) {
            const [s, v, bad, w, d] = rcFresh(rng, [
                ['falls from rest, with a resistance of $mkv$. Take down as positive', 'g - kv', ['g + kv', '-g - kv', 'kv - g'], 'The weight acts down and the resistance acts up', fall('mkv')],
                ['is thrown straight up, with a resistance of $mkv$. Take up as positive', '-g - kv', ['g - kv', '-g + kv', 'g + kv'], 'The weight and the resistance both act down', { ...rise, forces: [{ to: -60, label: 'mkv' }, { to: 'down', label: 'mg' }] }],
                ['falls from rest, with a resistance of $mkv^2$. Take down as positive', 'g - kv^2', ['g + kv^2', '-g - kv^2', 'kv^2 - g'], 'The weight acts down and the resistance acts up', fall('mkv²')],
                ['is thrown straight up, with a resistance of $mkv^2$. Take up as positive', '-g - kv^2', ['g - kv^2', '-g + kv^2', 'g + kv^2'], 'The weight and the resistance both act down', { ...rise, forces: [{ to: -60, label: 'mkv²' }, { to: 'down', label: 'mg' }] }],
                ['slides along a level surface, with a resistance of $mkv^2$ and no other horizontal force', '-kv^2', ['kv^2', '-mkv^2', 'g - kv^2'], 'Only the resistance acts along the surface, and it acts against the motion', undefined],
            ], 'ext2 resisted eq');
            return { ...mcq(rng, `A particle of mass $m$ ${s}. Which equation gives its acceleration?`, [v, ...bad].map(t => `$\\ddot{x} = ${t}$`)), worked: `${w}. Divide by $m$`, ...(d ? { diagram: d } : {}) };
        },
        function dragAccel(rng) {
            const m = ri(rng, 2, 12), c = ri(rng, 1, 5), v = ri(rng, 2, 12), sq = rc(rng, [0, 1]), R = c * (sq ? v * v : v), a = fr(R, m);
            return ![1, 2, 4, 5].includes(a[1]) || R > 400 ? null : { clue: `${a_(m)} ${m} kg boat drifts on level water. The resistance is $${coef(c, sq ? 'v^2' : 'v')}$ newtons. Find the size of its deceleration when $v = ${v}$ m/s.`, ...amount(a[0] / a[1], ACC), worked: `The resistance is $${c === 1 ? '' : `${c} \\times `}${v}${sq ? '^2' : ''}${c === 1 && !sq ? '' : ` = ${R}$`}${c === 1 && !sq ? '$' : ''} N. Divide by the mass: $${R} \\div ${m} = ${a[0] / a[1]}$` };
        },
        function fallAccel(rng) {
            const K = rc(rng, [0.1, 0.2, 0.4, 0.5, 1, 2]), v = ri(rng, 1, 9), a = Number((10 - K * v).toFixed(1));
            return a <= 0 ? null : { clue: `A falling particle has acceleration $\\ddot{x} = 10 - ${K === 1 ? '' : K}v$. Find its acceleration when $v = ${v}$ m/s.`, ...amount(a, ACC), worked: `$10 - ${K === 1 ? '' : `${K} \\times `}${v} = ${a}$` };
        },
    ],
    Medium: [
        function slowLinear(rng) {
            const u = ri(rng, 2, 20), K = ri(rng, 2, 9);
            return rng() < 0.5 ? { clue: `A particle moves in a line with $\\ddot{x} = -${K}v$, and $v = ${u}$ when $t = 0$. Find $v$ in terms of $t$.`, ...tex(`v = ${u}e^{-${K}t}`), worked: `$\\frac{dv}{dt} = -${K}v$, so $\\int \\frac{dv}{v} = -${K}\\int dt$ and $\\ln v = -${K}t + C$\n$v = ${u}$ when $t = 0$ gives $C = \\ln ${u}$, so $v = ${u}e^{-${K}t}$` } : { clue: `A particle moves in a line with $\\ddot{x} = -${K}v$. It starts at $x = 0$ with $v = ${u}$. Find $v$ in terms of $x$.`, ...tex(`v = ${u} - ${K}x`), worked: `$v\\frac{dv}{dx} = -${K}v$, so $\\frac{dv}{dx} = -${K}$ and $v = -${K}x + C$\n$v = ${u}$ when $x = 0$ gives $C = ${u}$, so $v = ${u} - ${K}x$` };
        },
        function slowSquare(rng) {
            const u = ri(rng, 2, 12), K = ri(rng, 2, 6);
            return rng() < 0.5 ? { clue: `A particle moves in a line with $\\ddot{x} = -${K}v^2$. It starts at $x = 0$ with $v = ${u}$. Find $v$ in terms of $x$.`, ...tex(`v = ${u}e^{-${K}x}`), worked: `$v\\frac{dv}{dx} = -${K}v^2$, so $\\int \\frac{dv}{v} = -${K}\\int dx$ and $\\ln v = -${K}x + C$\n$v = ${u}$ when $x = 0$ gives $C = \\ln ${u}$, so $v = ${u}e^{-${K}x}$` } : { clue: `A particle moves in a line with $\\ddot{x} = -${K}v^2$, and $v = ${u}$ when $t = 0$. Find $v$ in terms of $t$.`, ...tex(`v = \\frac{${u}}{1 + ${u * K}t}`), worked: `$\\frac{dv}{dt} = -${K}v^2$, so $-\\frac{1}{v} = -${K}t + C$, and $v = ${u}$ when $t = 0$ gives $C = -\\frac{1}{${u}}$\n$\\frac{1}{v} = ${K}t + \\frac{1}{${u}}$, which is $\\frac{${u * K}t + 1}{${u}}$` };
        },
        function timeToSlow(rng) {
            const u = ri(rng, 4, 40), f = ri(rng, 2, 5), K = rc(rng, [0.1, 0.2, 0.25, 0.5]), t = Math.log(f) / K;
            return u % f || onEdge(t, 1) ? null : { clue: `A boat drifts with $\\ddot{x} = -${K}v$. Find the time for its speed to drop from ${u} m/s to ${u / f} m/s, to one decimal place.`, ...near(t, 1, ' s'), worked: `$\\frac{dv}{dt} = -${K}v$ gives $v = ${u}e^{-${K}t}$\n$e^{-${K}t} = \\frac{1}{${f}}$, so $t = \\frac{\\ln ${f}}{${K}} \\approx ${shown(t, 1)}$` };
        },
        function fallLinear(rng) {
            const K = rc(rng, [0.1, 0.2, 0.5, 1, 2]), V = 10 / K, k0 = K === 1 ? '' : K;
            return { clue: `A particle falls from rest with $\\ddot{x} = 10 - ${k0}v$. Find $v$ in terms of $t$${rc(rng, ['', ', and check that it approaches the terminal velocity', ' by separating the variables'])}.`, ...tex(`v = ${V}(1 - e^{-${k0}t})`), worked: `$\\int \\frac{dv}{10 - ${k0}v} = \\int dt$, so $${K === 1 ? '-' : `-\\frac{1}{${K}}`}\\ln(10 - ${k0}v) = t + C$, and $v = 0$ at $t = 0$\n$10 - ${k0}v = 10e^{-${k0}t}$, so $v = ${V}(1 - e^{-${k0}t})$. As $t \\to \\infty$, $v \\to ${V}$` };
        },
        function fallSquare(rng) {
            const V = ri(rng, 2, 9) * 5, x = ri(rng, 2, 12) * 5, v = V * Math.sqrt(1 - Math.exp(-20 * x / (V * V)));
            return v / V > 0.995 ? null : { clue: `A falling particle has $v^2 = ${V * V}\\left(1 - e^{-2kx}\\right)$, where $k = \\frac{10}{${V * V}}$ and $x$ is the distance fallen. Find its terminal velocity, and its speed after ${x} m to one decimal place.`, ...say(`$${V}$ m/s and $${shown(v, 1)}$ m/s`), worked: `As $x \\to \\infty$, $v^2 \\to ${V * V}$, so the terminal velocity is $${V}$ m/s\n$2kx = \\frac{2 \\times 10 \\times ${x}}{${V * V}}$, which is $${ratio(20 * x, V * V)}$. Then $v = \\sqrt{${V * V}(1 - e^{-${ratio(20 * x, V * V)}})} \\approx ${shown(v, 1)}$` };
        },
        function partTerminal(rng) {
            const V = ri(rng, 2, 9) * 10, f = rc(rng, [2, 5, 10]), a = 10 - 10 / (f * f);
            return { clue: `A particle falls with a resistance proportional to the square of its speed. Its terminal velocity is ${V} m/s. Use $g = 10$ m/s² to find its acceleration when its speed is ${V / f} m/s.`, ...amount(a, ACC), worked: `$\\ddot{x} = 10 - kv^2$, and it is $0$ at $v = ${V}$, so $k = ${ratio(10, V * V)}$\nAt $v = ${V / f}$: $10 - ${ratio(10, V * V)} \\times ${V * V / f / f} = ${a}$` };
        },
    ],
    Hard: [
        function maxHeightSquare(rng) {
            const V = ri(rng, 2, 6) * 10, u = ri(rng, 2, 8) * 10, H = V * V / 20 * Math.log(1 + u * u / (V * V)), K = ratio(10, V * V), [p, r] = fr(u * u + V * V, V * V);
            return onEdge(H, 1) ? null : { clue: `A ball is thrown straight up at ${u} m/s, with $\\ddot{x} = -\\left(10 + ${K}v^2\\right)$. Find its greatest height, to one decimal place.`, ...near(H, 1, ' m'), worked: `$v\\frac{dv}{dx} = -\\frac{10}{${V * V}}(${V * V} + v^2)$, so $x = -${V * V / 20}\\ln(${V * V} + v^2) + C$\n$v = ${u}$ at $x = 0$, so $x = ${V * V / 20}\\ln\\frac{${V * V + u * u}}{${V * V} + v^2}$\nAt the top $v = 0$: $${V * V / 20}\\ln ${r === 1 ? p : `\\frac{${p}}{${r}}`} \\approx ${shown(H, 1)}$`, diagram: { type: 'forces', scene: 'air', forces: [{ to: 'down', label: 'weight' }, { to: -60, label: 'resistance' }], motion: { to: 'up', label: 'v' } } };
        },
        function timeUpLinear(rng) {
            const K = rc(rng, [0.1, 0.2, 0.5]), V = 10 / K, u = ri(rng, 2, 8) * 5, T = Math.log(1 + u / V) / K, [p, r] = fr(u + V, V);
            return onEdge(T, 1) ? null : { clue: `A ball is thrown straight up at ${u} m/s, with $\\ddot{x} = -(10 + ${K}v)$. Find the time it takes to reach its highest point, to one decimal place.`, ...near(T, 1, ' s'), worked: `$\\int \\frac{dv}{10 + ${K}v} = -\\int dt$, so $t = -${1 / K}\\ln(10 + ${K}v) + C$\n$v = ${u}$ at $t = 0$, so $t = ${1 / K}\\ln\\frac{${Number((10 + K * u).toFixed(1))}}{10 + ${K}v}$\n$v = 0$ gives $t = ${1 / K}\\ln ${r === 1 ? p : `\\frac{${p}}{${r}}`} \\approx ${shown(T, 1)}$`, diagram: { type: 'forces', scene: 'air', forces: [{ to: 'down', label: 'weight' }, { to: -60, label: 'resistance' }], motion: { to: 'up', label: 'v' } } };
        },
        proof([
            ['A particle falls from rest with $\\ddot{x} = g - kv^2$, where $k > 0$. Prove that $v^2 = \\frac{g}{k}\\left(1 - e^{-2kx}\\right)$.', '$v\\frac{dv}{dx} = g - kv^2$, so $x = \\int \\frac{v\\,dv}{g - kv^2}$, which is $-\\frac{1}{2k}\\ln(g - kv^2) + C$\n$v = 0$ at $x = 0$ gives $C = \\frac{1}{2k}\\ln g$, so $-2kx = \\ln\\frac{g - kv^2}{g}$\n$g - kv^2 = ge^{-2kx}$, which rearranges to the result', fall('mkv²')],
            ['A particle falls from rest with $\\ddot{x} = g - kv$, where $k > 0$. Prove that $v = \\frac{g}{k}\\left(1 - e^{-kt}\\right)$.', '$\\frac{dv}{dt} = g - kv$, so $t = -\\frac{1}{k}\\ln(g - kv) + C$\n$v = 0$ at $t = 0$ gives $C = \\frac{1}{k}\\ln g$, so $-kt = \\ln\\frac{g - kv}{g}$\n$g - kv = ge^{-kt}$, which rearranges to the result', fall('mkv')],
            ['A particle moves along a line with $\\ddot{x} = -kv^2$, where $k > 0$, and starts at $x = 0$ with velocity $u$. Prove that $x = \\frac{1}{k}\\ln(1 + kut)$.', '$\\frac{dv}{dt} = -kv^2$ gives $\\frac{1}{v} = kt + \\frac{1}{u}$, so $v = \\frac{u}{1 + kut}$\n$x = \\int \\frac{u\\,dt}{1 + kut}$, which is $\\frac{1}{k}\\ln(1 + kut) + C$\n$x = 0$ at $t = 0$ gives $C = 0$'],
            ['A particle is thrown straight up at speed $u$ with $\\ddot{x} = -(g + kv^2)$, where $k > 0$. Prove that its greatest height is $\\frac{1}{2k}\\ln\\left(1 + \\frac{ku^2}{g}\\right)$.', '$v\\frac{dv}{dx} = -(g + kv^2)$, so $x = -\\frac{1}{2k}\\ln(g + kv^2) + C$\n$v = u$ at $x = 0$ gives $C = \\frac{1}{2k}\\ln(g + ku^2)$\nAt the top $v = 0$: $x = \\frac{1}{2k}\\ln\\frac{g + ku^2}{g}$, which is the result', { ...rise, forces: [{ to: -60, label: 'mkv²' }, { to: 'down', label: 'mg' }] }],
        ], 'resisted proofs', 'proveResisted'),
        function enginePower(rng) {
            const m = ri(rng, 1, 9) * 100, F = ri(rng, 2, 9) * 100, V = ri(rng, 2, 6) * 10, f = ri(rng, 2, 4), x = m * V * V / (2 * F) * Math.log(f * f / (f * f - 1)), c = fr(F, V * V);   // drive F, drag F v²/V²
            return V % f || V / f < 5 || onEdge(x, 0) ? null : { clue: `${a_(m)} ${m} kg car has a driving force of ${F} N and a resistance of $${c[1] === 1 ? coef(c[0], 'v^2') : `\\frac{${c[0]}}{${c[1]}}v^2`}$ N. It starts from rest on a level road. Find the distance it takes to reach ${V / f} m/s, to the nearest metre.`, ...near(x, 0, ' m'), worked: `$${m}v\\frac{dv}{dx} = \\frac{${F}}{${V * V}}(${V * V} - v^2)$, so $x = -\\frac{${m} \\times ${V * V}}{2 \\times ${F}}\\ln(${V * V} - v^2) + C$\n$v = 0$ at $x = 0$, so $x = \\frac{${m} \\times ${V * V}}{2 \\times ${F}}\\ln\\frac{${V * V}}{${V * V} - v^2}$\nAt $v = ${V / f}$, $x \\approx ${shown(x, 0)}$`, diagram: level(`${F} N`, 'R', `${m} kg`) };
        },
        function returnSpeed(rng) {
            const [x, y, h] = rcFresh(rng, [[3, 4, 5], [4, 3, 5]], 'ext2 return'), j = ri(rng, 1, 4), u = x * 5 * j, V = y * 5 * j, w = x * y * 5 * j / h, s = u * u + V * V;
            return { clue: `A ball is thrown straight up at ${u} m/s. Its resistance is proportional to $v^2$ and its terminal velocity is ${V} m/s. Use $g = 10$ m/s². It rises $\\frac{${V * V}}{20}\\ln\\frac{${s / (25 * j * j)}}{${y * y}}$ metres. Find its speed when it comes back to its starting point.`, ...amount(w, VEL), worked: `Falling, $v\\frac{dv}{dx} = \\frac{10}{${V * V}}(${V * V} - v^2)$, so $x = \\frac{${V * V}}{20}\\ln\\frac{${V * V}}{${V * V} - v^2}$\nThe distances are equal: $\\frac{${V * V}}{${V * V} - v^2} = \\frac{${s / (25 * j * j)}}{${y * y}}$\n$${V * V} - v^2 = ${V * V * y * y / 25}$, so $v^2 = ${w * w}$ and $v = ${w}$` };
        },
    ],
};

// ── Projectiles with resistance proportional to speed ───────────────────────────
// ẍ = -k ẋ and ÿ = -10 - k ẏ, launched from the origin with components a and b.
const DRAG = [0.1, 0.2, 0.5];
const coast = (a, K, t) => a / K * (1 - Math.exp(-K * t));
export const DRAG_SHOT = {
    Easy: [
        function components(rng) {
            const [c, s, h] = rcFresh(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]], 'ext2 drag parts'), m = ri(rng, 2, 6), up = rc(rng, [0, 1]);
            return { clue: `A ball is launched at ${h * m} m/s at an angle $\\alpha$ above the horizontal, where $\\${up ? 'sin' : 'cos'}\\alpha = \\frac{${up ? s : c}}{${h}}$. Find the ${up ? 'vertical' : 'horizontal'} component of its starting velocity.`, ...amount((up ? s : c) * m, VEL), worked: `$${h * m}\\${up ? 'sin' : 'cos'}\\alpha$: $${h * m} \\times \\frac{${up ? s : c}}{${h}} = ${(up ? s : c) * m}$` };
        },
        function dragEquation(rng) {
            const hor = rc(rng, [0, 1]), opts = hor ? ['\\ddot{x} = -k\\dot{x}', '\\ddot{x} = 0', '\\ddot{x} = -g - k\\dot{x}', '\\ddot{x} = k\\dot{x}'] : [`\\ddot{y} = -g - k\\dot{y}`, `\\ddot{y} = -g`, `\\ddot{y} = -g + k\\dot{y}`, `\\ddot{y} = -k\\dot{y}`];
            const thing = rcFresh(rng, ['ball', 'stone', 'particle', 'dart'], 'ext2 drag thing');
            return { ...mcq(rng, `A ${thing} of mass $m$ is launched. Its resistance is $mk$ times its velocity, and acts against the motion. Which is its ${hor ? 'horizontal' : 'vertical'} equation of motion, with ${hor ? 'forward' : 'up'} as positive?`, opts.map(q)), worked: hor ? 'The only horizontal force is the resistance, $-mk\\dot{x}$. Divide by $m$' : 'The vertical forces are the weight, $-mg$, and the resistance, $-mk\\dot{y}$. Divide by $m$', diagram: { type: 'forces', scene: 'air', forces: [{ to: 215, label: 'mkv' }, { to: 'down', label: 'mg' }], motion: { to: 35, label: 'v' } } };
        },
        function startAccel(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 2, 12) * 5, b = ri(rng, 2, 8) * 5, hor = rc(rng, [0, 1]), v = Number((hor ? K * a : 10 + K * b).toFixed(1));
            return { clue: `A projectile has $\\ddot{x} = -${K}\\dot{x}$ and $\\ddot{y} = -10 - ${K}\\dot{y}$. At the start $\\dot{x} = ${a}$ and $\\dot{y} = ${b}$. Find the starting value of $\\ddot{${hor ? 'x' : 'y'}}$.`, ...amount(-v), worked: hor ? `$-${K} \\times ${a} = -${v}$` : `$-10 - ${K} \\times ${b} = -${v}$` };
        },
        function horizontalSpeed(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 2, 12) * 5, t = ri(rng, 1, 6), v = a * Math.exp(-K * t);
            return onEdge(v, 1) ? null : { clue: `The horizontal velocity of a projectile is $\\dot{x} = ${a}e^{-${K}t}$ m/s. Find its value after ${t} s, to one decimal place.`, ...near(v, 1, VEL), worked: `$${a}e^{-${K} \\times ${t}} \\approx ${shown(v, 1)}$` };
        },
        function limitDistance(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 2, 12) * 5, L = Math.round(a / K);
            return { clue: `The horizontal distance of a projectile is $x = ${L}(1 - e^{-${K}t})$ metres. What distance does $x$ approach as $t \\to \\infty$?`, ...amount(L, ' m'), worked: `$e^{-${K}t} \\to 0$, so $x \\to ${L}$` };
        },
    ],
    Medium: [
        function horizontalVelocity(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 2, 12) * 5;
            return { clue: `A projectile has $\\ddot{x} = -${K}\\dot{x}$, and $\\dot{x} = ${a}$ when $t = 0$. Find $\\dot{x}$ in terms of $t$.`, ...tex(`\\dot{x} = ${a}e^{-${K}t}`), worked: `Let $u = \\dot{x}$. $\\frac{du}{dt} = -${K}u$, so $\\ln u = -${K}t + C$\n$u = ${a}$ at $t = 0$ gives $C = \\ln ${a}$, so $\\dot{x} = ${a}e^{-${K}t}$` };
        },
        function horizontalDistance(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 2, 12) * 5, L = Math.round(a / K);
            return { clue: `A projectile starts at the origin with $\\dot{x} = ${a}e^{-${K}t}$. Find $x$ in terms of $t$.`, ...tex(`x = ${L}(1 - e^{-${K}t})`), worked: `Integrate: $x = -\\frac{${a}}{${K}}e^{-${K}t} + C$, and $\\frac{${a}}{${K}} = ${L}$\n$x = 0$ at $t = 0$ gives $C = ${L}$, so $x = ${L}(1 - e^{-${K}t})$` };
        },
        function verticalVelocity(rng) {
            const K = rc(rng, DRAG), V = Math.round(10 / K), b = ri(rng, 2, 8) * 5;
            return { clue: `A projectile has $\\ddot{y} = -10 - ${K}\\dot{y}$, and $\\dot{y} = ${b}$ when $t = 0$. Find $\\dot{y}$ in terms of $t$.`, ...tex(`\\dot{y} = ${b + V}e^{-${K}t} - ${V}`), worked: `Let $w = \\dot{y}$. $\\frac{dw}{dt} = -${K}(w + ${V})$, so $\\ln(w + ${V}) = -${K}t + C$\n$w = ${b}$ at $t = 0$ gives $C = \\ln ${b + V}$, so $\\dot{y} = ${b + V}e^{-${K}t} - ${V}$` };
        },
        function timeToTop(rng) {
            const K = rc(rng, DRAG), V = Math.round(10 / K), b = ri(rng, 2, 8) * 5, T = Math.log((b + V) / V) / K, [p, r] = fr(b + V, V);
            return onEdge(T, 1) ? null : { clue: `The vertical velocity of a projectile is $\\dot{y} = ${b + V}e^{-${K}t} - ${V}$ m/s. Find the time it takes to reach its greatest height, to one decimal place.`, ...near(T, 1, ' s'), worked: `At the top $\\dot{y} = 0$, so $e^{${K}t} = \\frac{${b + V}}{${V}}$\n$t = \\frac{1}{${K}}\\ln ${r === 1 ? p : `\\frac{${p}}{${r}}`} \\approx ${shown(T, 1)}$` };
        },
        function compareDrag(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 2, 12) * 5, t = ri(rng, 2, 6), x = coast(a, K, t), d = a * t - x, L = Math.round(a / K);
            return onEdge(d, 1) ? null : { clue: `A projectile's horizontal distance is $x = ${L}(1 - e^{-${K}t})$ metres. With no resistance it would be $x = ${a}t$. How much shorter does the resistance make it at $t = ${t}$? Answer to one decimal place.`, ...near(d, 1, ' m'), worked: `Without resistance: $${a} \\times ${t} = ${a * t}$ m\nWith resistance: $${L}(1 - e^{-${K} \\times ${t}}) \\approx ${shown(x, 2)}$ m, and $${a * t} - x \\approx ${shown(d, 1)}$ m shorter` };
        },
        function limitVertical(rng) {
            const K = rc(rng, [0.1, 0.2, 0.4, 0.5, 0.8]), V = Number((10 / K).toFixed(2));
            return { clue: `A projectile is fired from a high cliff, and $\\ddot{y} = -10 - ${K}\\dot{y}$. What vertical velocity does it approach?`, ...amount(-V, VEL), worked: `It approaches the velocity that makes $\\ddot{y} = 0$\n$${K}\\dot{y} = -10$, so $\\dot{y} = -${V}$` };
        },
    ],
    Hard: [
        function greatestHeight(rng) {
            const K = rc(rng, DRAG), V = Math.round(10 / K), b = ri(rng, 2, 8) * 5, T = Math.log((b + V) / V) / K, H = b / K - V * T, [p, r] = fr(b + V, V), l = r === 1 ? p : `\\frac{${p}}{${r}}`;
            return onEdge(H, 1) ? null : { clue: `A projectile leaves the ground with $\\dot{y} = ${b + V}e^{-${K}t} - ${V}$ m/s. Find its greatest height, to one decimal place.`, ...near(H, 1, ' m'), worked: `$y = ${Math.round((b + V) / K)}(1 - e^{-${K}t}) - ${V}t$, since $y = 0$ at $t = 0$\nAt the top $\\dot{y} = 0$: $e^{-${K}t} = ${ratio(V, b + V)}$ and $t = \\frac{1}{${K}}\\ln ${l}$\n$y = ${Math.round(b / K)} - ${Math.round(V / K)}\\ln ${l} \\approx ${shown(H, 1)}$` };
        },
        function wallTime(rng) {
            const K = rc(rng, DRAG), a = ri(rng, 4, 12) * 5, L = Math.round(a / K), [p, r] = rcFresh(rng, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5]], 'ext2 wall'), d = L * p / r, t = Math.log(r / (r - p)) / K;
            return !Number.isInteger(d) || onEdge(t, 1) ? null : { clue: `A ball is hit from the origin with $\\ddot{x} = -${K}\\dot{x}$ and $\\dot{x} = ${a}$ at $t = 0$. Find the time it takes to reach a wall ${d} m away, to one decimal place.`, ...near(t, 1, ' s'), worked: `$\\dot{x} = ${a}e^{-${K}t}$, and $x = ${L}(1 - e^{-${K}t})$, since $x = 0$ at $t = 0$\n$x = ${d}$ gives $e^{-${K}t} = ${ratio(r - p, r)}$\n$t = \\frac{1}{${K}}\\ln ${r - p === 1 ? r : ratio(r, r - p)} \\approx ${shown(t, 1)}$` };
        },
        proof([
            ['A projectile has $\\ddot{x} = -k\\dot{x}$, where $k > 0$. It starts at the origin with horizontal velocity $u\\cos\\alpha$. Prove that $x = \\frac{u\\cos\\alpha}{k}\\left(1 - e^{-kt}\\right)$.', '$\\frac{d\\dot{x}}{dt} = -k\\dot{x}$ gives $\\dot{x} = u\\cos\\alpha\\,e^{-kt}$\nIntegrate: $x = -\\frac{u\\cos\\alpha}{k}e^{-kt} + C$\n$x = 0$ at $t = 0$ gives $C = \\frac{u\\cos\\alpha}{k}$, and the result follows'],
            ['A projectile has $\\ddot{y} = -g - k\\dot{y}$, where $k > 0$, and a starting vertical velocity of $w$. Prove that $\\dot{y} = \\left(w + \\frac{g}{k}\\right)e^{-kt} - \\frac{g}{k}$.', '$\\frac{d\\dot{y}}{dt} = -k\\left(\\dot{y} + \\frac{g}{k}\\right)$, so $\\ln\\left(\\dot{y} + \\frac{g}{k}\\right) = -kt + C$\n$\\dot{y} = w$ at $t = 0$ gives $C = \\ln\\left(w + \\frac{g}{k}\\right)$\nSo $\\dot{y} + \\frac{g}{k} = \\left(w + \\frac{g}{k}\\right)e^{-kt}$'],
            ['A projectile has $\\ddot{y} = -g - k\\dot{y}$, where $k > 0$, and a starting vertical velocity of $w > 0$. Prove that it reaches its greatest height when $t = \\frac{1}{k}\\ln\\left(1 + \\frac{kw}{g}\\right)$.', '$\\frac{dt}{d\\dot{y}} = -\\frac{1}{g + k\\dot{y}}$, so $t = -\\frac{1}{k}\\ln(g + k\\dot{y}) + C$\n$\\dot{y} = w$ at $t = 0$ gives $t = \\frac{1}{k}\\ln\\frac{g + kw}{g + k\\dot{y}}$\nAt the top $\\dot{y} = 0$, so $t = \\frac{1}{k}\\ln\\frac{g + kw}{g}$, which is the result'],
            ['For a projectile, $x = \\frac{a}{k}\\left(1 - e^{-kt}\\right)$ and $y = \\frac{kb + g}{k^2}\\left(1 - e^{-kt}\\right) - \\frac{gt}{k}$, where $a$, $b$ and $k$ are positive. Prove that its path is $y = \\frac{(kb + g)x}{ka} + \\frac{g}{k^2}\\ln\\left(1 - \\frac{kx}{a}\\right)$.', '$1 - e^{-kt} = \\frac{kx}{a}$, so the first part of $y$ is $\\frac{kb + g}{k^2} \\times \\frac{kx}{a}$, which is $\\frac{(kb + g)x}{ka}$\n$e^{-kt} = 1 - \\frac{kx}{a}$, so $t = -\\frac{1}{k}\\ln\\left(1 - \\frac{kx}{a}\\right)$\nThen $-\\frac{gt}{k} = \\frac{g}{k^2}\\ln\\left(1 - \\frac{kx}{a}\\right)$. Add the two parts'],
        ], 'drag proofs', 'proveDrag'),
        function speedLater(rng) {
            const K = rc(rng, DRAG), V = Math.round(10 / K), a = ri(rng, 2, 8) * 5, b = ri(rng, 2, 8) * 5, t = ri(rng, 1, 4), vx = a * Math.exp(-K * t), vy = (b + V) * Math.exp(-K * t) - V, s = Math.hypot(vx, vy);
            return Math.abs(vy) < 0.5 ? null : { clue: `A projectile has $\\dot{x} = ${a}e^{-${K}t}$ and $\\dot{y} = ${b + V}e^{-${K}t} - ${V}$, in m/s. Find its speed at $t = ${t}$ to one decimal place, and say whether it is rising or falling.`, ...say(`$${shown(s, 1)}$ m/s, ${vy > 0 ? 'rising' : 'falling'}`), worked: `$\\dot{x} \\approx ${shown(vx, 2)}$ and $\\dot{y} \\approx ${shown(vy, 2)}$\n$\\dot{y}$ is ${vy > 0 ? 'positive, so it is rising' : 'negative, so it is falling'}\nThe speed is $\\sqrt{\\dot{x}^2 + \\dot{y}^2} \\approx ${shown(s, 1)}$` };
        },
        function directionLater(rng) {
            const K = rc(rng, DRAG), V = Math.round(10 / K), a = ri(rng, 2, 8) * 5, b = ri(rng, 2, 8) * 5, t = ri(rng, 1, 5), vx = a * Math.exp(-K * t), vy = (b + V) * Math.exp(-K * t) - V, A = Math.atan(Math.abs(vy) / vx) * 180 / Math.PI, r = angleAnswer(A);
            return !clearAngle(A) || A < 3 ? null : { clue: `A projectile has $\\dot{x} = ${a}e^{-${K}t}$ and $\\dot{y} = ${b + V}e^{-${K}t} - ${V}$. Find the angle its path makes with the horizontal at $t = ${t}$, to the nearest degree, and say whether it is above or below.`, ...say(`$${r.tex}$ ${vy > 0 ? 'above' : 'below'}`), worked: `$\\dot{x} \\approx ${shown(vx, 2)}$ and $\\dot{y} \\approx ${shown(vy, 2)}$, so it points ${vy > 0 ? 'above' : 'below'} the horizontal\n$\\tan\\theta \\approx \\frac{${shown(Math.abs(vy), 2)}}{${shown(vx, 2)}}$\n$\\theta \\approx ${r.tex}$` };
        },
    ],
};
