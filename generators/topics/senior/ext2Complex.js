// generators/topics/senior/ext2Complex.js — Extension 2, Introduction to complex numbers (ME2-12-03).
//   Easy   — one operation, one definition, one locus
//   Medium — division, polar form, a pair of conjugate roots, a power
//   Hard   — square roots in equations, identities from de Moivre, regions and geometry

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { br, gcd, ratio } from '../../shared/lineTex.js';
import { coef, exact, join, lin, pmul, poly, rad, surd, tex } from '../../shared/calcTex.js';
import { cTimes } from '../../../core/vectors.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
/** a + bi, written with no 0s or 1s. */
const z = (a, b) => join(a ? String(a) : '', coef(b, 'i')) || '0';
const zb = (a, b) => (a && b ? `(${z(a, b)})` : z(a, b));
const mod2 = ([a, b]) => a * a + b * b;
const conj = ([a, b]) => [a, -b];
/** p/q + (r/q)i in lowest terms. */
const zq = (p, r, q) => { const im = ratio(r, q); return join(p ? ratio(p, q) : '', !r ? '' : im === '1' ? 'i' : im === '-1' ? '-i' : `${im}i`) || '0'; };
const num = (rng, m = 7) => [signed(rng, 1, m), signed(rng, 1, m)];
const Re = (t) => `\\operatorname{Re}(${t})`, Im = (t) => `\\operatorname{Im}(${t})`, arg = (t) => `\\operatorname{arg}(${t})`, Arg = (t) => `\\operatorname{Arg}(${t})`;
const polar = (r, d, wrap = false) => { const t = d < 0 ? `\\left(${rad(d)}\\right)` : rad(d), b = `\\cos${/^\\left/.test(t) ? '' : ' '}${t} + i\\sin${/^\\left/.test(t) ? '' : ' '}${t}`; return r === '1' || r === 1 ? (wrap ? `(${b})` : b) : `${r}(${b})`; };
const principal = (d) => { let t = ((d % 360) + 360) % 360; if (t > 180) t -= 360; return t; };
const DEG = [30, 45, 60, 120, 135, 150, -30, -45, -60, -120, -135, -150];
/** r(cos d + i sin d) in exact a + bi form, for the special angles. */
const cart = (r, d) => { const mul = (v) => { const neg = /^-/.test(v), t = v.replace(/^-/, ''), c = { '\\frac{1}{2}': [r, 2, ''], '\\frac{\\sqrt{3}}{2}': [r, 2, '\\sqrt{3}'], '\\frac{1}{\\sqrt{2}}': [r, 2, '\\sqrt{2}'], 1: [r, 1, ''], 0: [0, 1, ''] }[t]; const g = gcd(c[0], c[1]) || 1, p = c[0] / g, q = c[1] / g, top = c[2] ? coef(p, c[2]) : String(p); return !c[0] ? '' : `${neg ? '-' : ''}${q === 1 ? top : `\\frac{${top}}{${q}}`}`; }; const a = mul(exact('cos', d)), b = mul(exact('sin', d)); return join(a, b === '1' ? 'i' : b === '-1' ? '-i' : b && `${b}i`); };
const PROOF = say('Proof in the working');
const named = (name, f) => Object.defineProperty(f, 'name', { value: name });
const from = (list, key) => (rng) => { const [clue, a, worked, answerDiagram] = rcFresh(rng, list, `ext2 c ${key}`); return { clue, ...(a ? say(a) : PROOF), worked, ...(answerDiagram ? { answerDiagram } : {}) }; };
/** −m to m, for a question. */
const plane = (m, more) => ({ type: 'complex-plane', essential: true, x: [-m, m], y: [-m, m], W: 170, xStep: 1, yStep: 1, ...more });
/** −m to m, for an answer: the key prints it small, so it has a full grid but numbers only one value each way. */
const sketch = (m, more) => {
    const named = m > 7 ? 5 : m > 3 ? 4 : 2, e = Math.max(m, named * 1.5), gap = e > 7 ? named : named / 2;
    const ticks = Array.from({ length: 2 * Math.floor(e / gap) + 1 }, (_, i) => (i - Math.floor(e / gap)) * gap).map(at => ({ at, s: at && Math.abs(at) === named ? String(at) : '' }));
    return { type: 'complex-plane', essential: true, x: [-e, e], y: [-e, e], W: 170, ...(more.numbers === false ? {} : { xTicks: ticks, yTicks: ticks }), ...more };
};

// ── Arithmetic ──────────────────────────────────────────────────────────────────
export const ARITHMETIC_C = {
    Easy: [
        function addSubtract(rng) {
            const a = num(rng, 9), b = num(rng, 9), s = rc(rng, [1, -1]), v = [a[0] + s * b[0], a[1] + s * b[1]];
            return { clue: `Simplify $(${z(...a)}) ${s > 0 ? '+' : '-'} (${z(...b)})$.`, ...tex(z(...v)), worked: `Real parts: $${a[0]} ${s > 0 ? '+' : '-'} ${br(b[0])} = ${v[0]}$. Imaginary parts: $${a[1]} ${s > 0 ? '+' : '-'} ${br(b[1])} = ${v[1]}$` };
        },
        function multiply(rng) {
            const a = num(rng, 5), b = num(rng, 5), v = cTimes(a, b);
            return !v[0] || !v[1] ? null : { clue: `Expand and simplify $(${z(...a)})(${z(...b)})$.`, ...tex(z(...v)), worked: `$i^2 = -1$. Real part: $${a[0]} \\times ${br(b[0])} - ${br(a[1])} \\times ${br(b[1])} = ${v[0]}$. Imaginary part: $${a[0]} \\times ${br(b[1])} + ${br(a[1])} \\times ${br(b[0])} = ${v[1]}$` };
        },
        function powersOfI(rng) {
            const n = ri(rng, 5, 99), r = n % 4, v = ['1', 'i', '-1', '-i'][r];
            return { clue: `Simplify $i^{${n}}$.`, ...tex(v), worked: `$i^4 = 1$, and $${n} = 4 \\times ${(n - r) / 4}${r ? ` + ${r}` : ''}$, so it equals $${r ? `i^${r} = ${v}`.replace('i^1 = i', 'i') : '1'}$` };
        },
        function parts(rng) {
            const a = num(rng, 9), k = ri(rng, 0, 3);
            return [{ clue: `$z = ${z(...a)}$. Write $${Re('z')}$ and $${Im('z')}$.`, ...say(`$${a[0]}$ and $${a[1]}$`), worked: `For $z = a + bi$, the real part is $a$ and the imaginary part is $b$, which is the real number $${a[1]}$` }, { clue: `$z = ${z(...a)}$. Write $\\overline{z}$.`, ...tex(z(...conj(a))), worked: 'The conjugate has the same real part and the opposite imaginary part' }, { clue: `$z = ${z(...a)}$. Find $z\\overline{z}$.`, ...amount(mod2(a)), worked: `$z\\overline{z} = a^2 + b^2$: $${br(a[0])}^2 + ${br(a[1])}^2 = ${mod2(a)}$` }, { clue: `$z = ${z(...a)}$. Find $z + \\overline{z}$.`, ...amount(2 * a[0]), worked: `The imaginary parts cancel, which leaves $2 \\times ${br(a[0])} = ${2 * a[0]}$` }][k];
        },
        function pureRoots(rng) {
            const k = ri(rng, 2, 12), s = rc(rng, [0, 1]), m = rc(rng, [2, 3, 5, 6, 7, 10]);
            return s ? { clue: `Solve $z^2 + ${k * k} = 0$.`, ...tex(`z = \\pm ${k}i`), worked: `$z^2 = -${k * k}$, and $(${k}i)^2 = ${k * k}i^2$, which is $-${k * k}$` } : { clue: `Solve $z^2 + ${m} = 0$.`, ...tex(`z = \\pm \\sqrt{${m}}i`), worked: `$z^2 = -${m}$, and $(\\sqrt{${m}}i)^2 = ${m}i^2$, which is $-${m}$` };
        },
        function equalParts(rng) {
            const a = signed(rng, 1, 9), b = signed(rng, 1, 9), p = ri(rng, 2, 6), q = signed(rng, 1, 6);
            return { clue: `$x$ and $y$ are real, and $${p}x + (y ${q < 0 ? '-' : '+'} ${Math.abs(q)})i = ${z(p * a, b + q)}$. Find $x$ and $y$.`, ...say(`$x = ${a}$ and $y = ${b}$`), worked: `Match the parts: $${p}x = ${p * a}$, so $x = ${a}$. $y ${q < 0 ? '-' : '+'} ${Math.abs(q)} = ${b + q}$, so $y = ${b}$` };
        },
    ],
    Medium: [
        function divide(rng) {
            const a = num(rng, 7), b = num(rng, 4), t = cTimes(a, conj(b)), m = mod2(b);
            return !t[0] || !t[1] ? null : { clue: `Write $\\frac{${z(...a)}}{${z(...b)}}$ in the form $a + bi$.`, ...tex(zq(t[0], t[1], m)), worked: `Multiply top and bottom by $${z(...conj(b))}$: $\\frac{(${z(...a)})(${z(...conj(b))})}{${m}}$\nThis is $\\frac{${z(...t)}}{${m}}$, which is $${zq(t[0], t[1], m)}$` };
        },
        function reciprocal(rng) {
            const a = num(rng, 6), m = mod2(a);
            return { clue: `$z = ${z(...a)}$. Find $\\frac{1}{z}$ in the form $a + bi$.`, ...tex(zq(a[0], -a[1], m)), worked: `$\\frac{1}{z} = \\frac{\\overline{z}}{|z|^2}$, and $|z|^2 = ${br(a[0])}^2 + ${br(a[1])}^2$, which is $${m}$\n$\\frac{${z(...conj(a))}}{${m}}$ is $${zq(a[0], -a[1], m)}$` };
        },
        function squareCube(rng) {
            const a = num(rng, 4), s = cTimes(a, a), c = cTimes(s, a), cube = rng() < 0.4; if (!s[0] || !s[1] || !c[0] || !c[1]) return null;
            return { clue: `Expand $(${z(...a)})^${cube ? 3 : 2}$.`, ...tex(z(...(cube ? c : s))), worked: `$(${z(...a)})^2 = ${z(...s)}$, since $i^2 = -1$${cube ? `\nMultiply by $${z(...a)}$: $(${z(...s)})(${z(...a)}) = ${z(...c)}$` : `\nReal part: $${br(a[0])}^2 - ${br(a[1])}^2 = ${s[0]}$. Imaginary part: $2 \\times ${br(a[0])} \\times ${br(a[1])} = ${s[1]}$`}` };
        },
        function linearEquation(rng) {
            const a = num(rng, 4), v = num(rng, 5), w = cTimes(a, v), m = mod2(a); if (!w[0] || !w[1]) return null; const t = cTimes(w, conj(a));
            return { clue: `Solve $(${z(...a)})z = ${z(...w)}$.`, ...tex(`z = ${z(...v)}`), worked: `$z = \\frac{${z(...w)}}{${z(...a)}}$. Multiply top and bottom by $${z(...conj(a))}$\n$\\frac{${z(...t)}}{${m}}$ is $${z(...v)}$` };
        },
        function conjugateEquation(rng) {
            const v = num(rng, 6), p = ri(rng, 2, 5), q = ri(rng, 1, p - 1), w = [(p + q) * v[0], (p - q) * v[1]];
            return { clue: `Solve $${p}z + ${q === 1 ? '' : q}\\overline{z} = ${z(...w)}$.`, ...tex(`z = ${z(...v)}`), worked: `Let $z = x + yi$. Then $${p}x + ${q === 1 ? '' : q}x = ${w[0]}$ and $${p}y - ${q === 1 ? '' : q}y = ${w[1]}$\n$${p + q}x = ${w[0]}$ gives $x = ${v[0]}$, and ${p - q === 1 ? '' : `$${p - q}y = ${w[1]}$ gives `}$y = ${v[1]}$` };
        },
    ],
    Hard: [
        function squareRoots(rng) {
            const a = ri(rng, 1, 6), b = signed(rng, 1, 6); if (a === Math.abs(b)) return null; const s = [a * a - b * b, 2 * a * b];
            return { clue: `Find the two square roots of $${z(...s)}$.`, ...tex(`\\pm(${z(a, b)})`), worked: `Let $(x + yi)^2 = ${z(...s)}$: $x^2 - y^2 = ${s[0]}$ and $2xy = ${s[1]}$\n$x^2 + y^2 = |${z(...s)}|$, which is $${a * a + b * b}$, so $2x^2 = ${2 * a * a}$ and $x = \\pm ${a}$\n$xy = ${a * b}$, so $y = ${b}$ when $x = ${a}$, and the roots are $\\pm(${z(a, b)})$` };
        },
        function realCondition(rng) {
            const b = signed(rng, 1, 5), c = ri(rng, 1, 5), d = signed(rng, 1, 5), real = rng() < 0.5;   // (k + bi)(c + di)
            const k = real ? [-b * c, d] : [b * d, c];
            return { clue: `$k$ is real. Find $k$ if $(k ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}i)(${z(c, d)})$ is ${real ? 'real' : 'purely imaginary'}.`, ...tex(`k = ${ratio(...k)}`), worked: `Expand: the real part is $${join(coef(c, 'k'), -b * d)}$ and the imaginary part is $${join(coef(d, 'k'), b * c)}$\nIt is ${real ? 'real when the imaginary part' : 'purely imaginary when the real part'} is $0$\n$${real ? join(coef(d, 'k'), b * c) : join(coef(c, 'k'), -b * d)} = 0$, so $k = ${ratio(...k)}$` };
        },
        named('proofs', from([
            ['Let $z = a + bi$ and $w = c + di$. Prove that $\\overline{zw} = \\overline{z} \\times \\overline{w}$.', null, '$zw = (ac - bd) + (ad + bc)i$, so $\\overline{zw} = (ac - bd) - (ad + bc)i$\n$\\overline{z} \\times \\overline{w} = (a - bi)(c - di)$, which is $(ac - bd) - (ad + bc)i$\nThe two are the same'],
            ['Prove that $z + \\overline{z} = 2\\operatorname{Re}(z)$ and $z - \\overline{z} = 2i\\operatorname{Im}(z)$.', null, 'Let $z = a + bi$, so $\\overline{z} = a - bi$\n$z + \\overline{z} = 2a$, and $a$ is the real part\n$z - \\overline{z} = 2bi$, and $b$ is the imaginary part'],
            ['Use $|z|^2 = z\\overline{z}$ to prove that $|zw| = |z||w|$.', null, '$|zw|^2 = zw \\times \\overline{zw}$, which is $zw\\,\\overline{z}\\,\\overline{w}$\nRearrange: $z\\overline{z} \\times w\\overline{w} = |z|^2|w|^2$\nModuli are not negative, so $|zw| = |z||w|$'],
            ['Prove that $|z + w|^2 + |z - w|^2 = 2|z|^2 + 2|w|^2$.', null, '$|z + w|^2 = (z + w)(\\overline{z} + \\overline{w})$, which is $|z|^2 + z\\overline{w} + \\overline{z}w + |w|^2$\n$|z - w|^2 = |z|^2 - z\\overline{w} - \\overline{z}w + |w|^2$\nAdd them: the middle terms cancel'],
            ['$|z| = 1$ and $z \\ne 1$. Prove that $\\frac{1 + z}{1 - z}$ is purely imaginary.', null, '$|z| = 1$ gives $\\overline{z} = \\frac{1}{z}$. Let $w = \\frac{1 + z}{1 - z}$\n$\\overline{w} = \\frac{1 + \\frac{1}{z}}{1 - \\frac{1}{z}}$, which is $\\frac{z + 1}{z - 1}$\nSo $\\overline{w} = -w$, and the real part of $w$ is $0$'],
        ], 'arith proof')),
        function twoUnknowns(rng) {
            const a = num(rng, 4), b = num(rng, 4); if (a[0] * b[1] - a[1] * b[0] === 0) return null; const x = signed(rng, 1, 5), y = signed(rng, 1, 5), w = [x * a[0] + y * b[0], x * a[1] + y * b[1]]; if (!w[0] || !w[1]) return null;
            return { clue: `$x$ and $y$ are real, and $x(${z(...a)}) + y(${z(...b)}) = ${z(...w)}$. Find $x$ and $y$.`, ...say(`$x = ${x}$ and $y = ${y}$`), worked: `Real parts: $${join(coef(a[0], 'x'), coef(b[0], 'y'))} = ${w[0]}$\nImaginary parts: $${join(coef(a[1], 'x'), coef(b[1], 'y'))} = ${w[1]}$\nSolve them together: $x = ${x}$ and $y = ${y}$` };
        },
    ],
};

// ── Modulus, argument and polar form ────────────────────────────────────────────
const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 15, 17], [7, 24, 25]];
export const POLAR = {
    Easy: [
        function modulus(rng) {
            const [a, b] = rng() < 0.5 ? rc(rng, TRIPLES) : [ri(rng, 1, 7), ri(rng, 1, 7)], v = [a * rc(rng, [1, -1]), b * rc(rng, [1, -1])];
            return { clue: `Find the exact value of $|${z(...v)}|$.`, ...tex(surd(1, mod2(v))), worked: `$\\sqrt{${br(v[0])}^2 + ${br(v[1])}^2} = \\sqrt{${mod2(v)}}$${surd(1, mod2(v)) === `\\sqrt{${mod2(v)}}` ? '' : `, which is $${surd(1, mod2(v))}$`}` };
        },
        function argument(rng) {
            const k = ri(rng, 1, 6), [v, d] = rc(rng, [[[1, 1], 45], [[-1, 1], 135], [[1, -1], -45], [[-1, -1], -135], [[0, 1], 90], [[0, -1], -90], [[-1, 0], 180]]), w = v.map(x => x * k || 0);
            return { clue: `Find the principal argument of $${z(...w)}$.`, ...tex(rad(d)), worked: `Plot the point $(${w.join(', ')})$. The angle from the positive real axis, taken between $-\\pi$ and $\\pi$, is $${rad(d)}$`, answerDiagram: sketch(k + 1, { points: [{ z: w, label: 'z', vector: true }] }) };
        },
        function toCartesian(rng) {
            const r = 2 * ri(rng, 1, 5), d = rc(rng, DEG);
            return { clue: `Write $${polar(r, d)}$ in the form $a + bi$.`, ...tex(cart(r, d)), worked: `$\\cos${d < 0 ? `\\left(${rad(d)}\\right)` : ` ${rad(d)}`} = ${exact('cos', d)}$ and $\\sin${d < 0 ? `\\left(${rad(d)}\\right)` : ` ${rad(d)}`} = ${exact('sin', d)}$. Multiply each by $${r}$: $${cart(r, d)}$` };
        },
        function readPoint(rng) {
            const v = num(rng, 4);
            return { clue: 'Write the complex number $z$ shown on the plane.', ...tex(z(...v)), worked: `Read along the real axis, $${v[0]}$, then up the imaginary axis, $${v[1]}$`, diagram: plane(5, { points: [{ z: v, label: 'z' }] }) };
        },
        function principalArg(rng) {
            const d = rc(rng, DEG) + 360 * rc(rng, [1, 2, -1]), p = principal(d);
            return { clue: `A complex number has an argument of $${rad(d)}$. What is its principal argument?`, ...tex(rad(p)), worked: `Add or take away multiples of $2\\pi$ until it is between $-\\pi$ and $\\pi$: $${rad(d)} ${d > 0 ? '-' : '+'} ${rad(Math.abs(d - p))} = ${rad(p)}$` };
        },
    ],
    Medium: [
        function toPolar(rng) {
            const k = ri(rng, 1, 5), d = rc(rng, DEG), t = Math.abs(d) % 90, [r, v] = t === 45 ? [surd(k, 2), z(k * Math.sign(Math.cos(d * Math.PI / 180)), k * Math.sign(Math.sin(d * Math.PI / 180)))] : [String(2 * k), cart(2 * k, d)];
            return { clue: `Write $${v}$ in polar form, with its principal argument.`, ...tex(polar(r, d)), worked: `The modulus is $${r}$\nThe point is in quadrant $${d > 0 ? (d < 90 ? 1 : 2) : (d > -90 ? 4 : 3)}$, with $\\cos\\theta = ${exact('cos', d)}$ and $\\sin\\theta = ${exact('sin', d)}$, so $\\theta = ${rad(d)}$` };
        },
        function polarProduct(rng) {
            const r = ri(rng, 2, 6), s = ri(rng, 2, 5), a = rc(rng, [30, 45, 60, 90, 120, 135]), b = rc(rng, [15, 30, 45, 60, 75]), q = rng() < 0.4, R = q ? [r * s, s] : [r, s], d = principal(q ? a - b : a + b); if (!d || d === 180) return null;
            const v = q ? r : r * s;
            return { clue: `$z = ${polar(R[0], a)}$ and $w = ${polar(R[1], b)}$. Find $${q ? '\\frac{z}{w}' : 'zw'}$ in polar form.`, ...tex(polar(v, d)), worked: q ? `Divide the moduli: $${R[0]} \\div ${R[1]} = ${v}$\nSubtract the arguments: $${rad(a)} - ${rad(b)} = ${rad(a - b)}$` : `Multiply the moduli: $${r} \\times ${s} = ${v}$\nAdd the arguments: $${rad(a)} + ${rad(b)} = ${rad(a + b)}$${d !== a + b ? `, which is $${rad(d)}$ as a principal argument` : ''}` };
        },
        function rules(rng) {
            const p = ri(rng, 2, 6), q = ri(rng, 2, 5), a = rc(rng, [30, 45, 60]), b = rc(rng, [30, 45, 60]), k = rcFresh(rng, [0, 1, 2, 3], 'ext2 arg rules'), is = `$|z| = ${p}$, $${Arg('z')} = ${rad(a)}$, $|w| = ${q}$ and $${Arg('w')} = ${rad(b)}$.`;
            return [{ clue: `${is} Find $|z^2w|$.`, ...amount(p * p * q), worked: `$|z^2w| = |z|^2|w|$\n$${p}^2 \\times ${q} = ${p * p * q}$` }, { clue: `${is} Find $${Arg('z^2w')}$.`, ...tex(rad(principal(2 * a + b))), worked: `$2${arg('z')} + ${arg('w')}$: $2 \\times ${rad(a)} + ${rad(b)} = ${rad(2 * a + b)}$${principal(2 * a + b) !== 2 * a + b ? `\nTake away $2\\pi$ for the principal argument: $${rad(principal(2 * a + b))}$` : ''}` }, { clue: `${is} Find $\\left|\\frac{z}{w}\\right|$.`, ...tex(ratio(p, q)), worked: `The modulus of a quotient is the quotient of the moduli: $${p} \\div ${q}$, which is $${ratio(p, q)}$` }, { clue: `${is} Find $${Arg('\\overline{z}w')}$.`, ...tex(rad(b - a)), worked: `$${arg('\\overline{z}')} = -${arg('z')}$\n$-${rad(a)} + ${rad(b)} = ${rad(b - a)}$` }][k];
        },
        function rotate(rng) {
            const v = num(rng, 5), [w, t, how] = rc(rng, [[[0, 1], 'anticlockwise about $O$ by $90^\\circ$', 'i'], [[0, -1], 'clockwise about $O$ by $90^\\circ$', '-i'], [[-1, 0], 'about $O$ by $180^\\circ$', '-1']]), r = cTimes(v, w);
            return { clue: `The point for $${z(...v)}$ is rotated ${t}. What complex number is it now?`, ...tex(z(...r)), worked: `Multiplying by $${how}$ makes this rotation\n$${how}(${z(...v)}) = ${z(...r)}$`, answerDiagram: sketch(7, { points: [{ z: v, label: 'z', vector: true }, { z: r, label: 'w', vector: true }] }) };
        },
        function conjugatePolar(rng) {
            const r = ri(rng, 2, 9), d = rc(rng, DEG), k = rc(rng, [0, 1]);
            return k ? { clue: `$z = ${polar(r, d)}$. Write $\\overline{z}$ in polar form.`, ...tex(polar(r, -d)), worked: `The conjugate is the reflection in the real axis\nThe modulus stays $${r}$, and the argument changes sign: $${rad(-d)}$` } : { clue: `$z = ${polar(r, d)}$. Write $\\frac{1}{z}$ in polar form.`, ...tex(polar(`\\frac{1}{${r}}`, -d)), worked: `The modulus is $1 \\div ${r}$\nThe argument is $0 - ${d < 0 ? `\\left(${rad(d)}\\right)` : rad(d)} = ${rad(-d)}$` };
        },
    ],
    Hard: [
        function exactCompound(rng) {
            const [c, s, why] = rcFresh(rng, [['\\cos\\frac{7\\pi}{12}', '\\frac{1 - \\sqrt{3}}{2\\sqrt{2}}', ['(1 - \\sqrt{3}) + (1 + \\sqrt{3})i', '\\frac{\\pi}{4} + \\frac{\\pi}{3} = \\frac{7\\pi}{12}', 'real', '(1 + i)(1 + \\sqrt{3}i)']], ['\\sin\\frac{7\\pi}{12}', '\\frac{1 + \\sqrt{3}}{2\\sqrt{2}}', ['(1 - \\sqrt{3}) + (1 + \\sqrt{3})i', '\\frac{\\pi}{4} + \\frac{\\pi}{3} = \\frac{7\\pi}{12}', 'imaginary', '(1 + i)(1 + \\sqrt{3}i)']], ['\\cos\\frac{5\\pi}{12}', '\\frac{\\sqrt{3} - 1}{2\\sqrt{2}}', ['(\\sqrt{3} - 1) + (\\sqrt{3} + 1)i', '\\frac{\\pi}{4} + \\frac{\\pi}{6} = \\frac{5\\pi}{12}', 'real', '(1 + i)(\\sqrt{3} + i)']], ['\\sin\\frac{5\\pi}{12}', '\\frac{\\sqrt{3} + 1}{2\\sqrt{2}}', ['(\\sqrt{3} - 1) + (\\sqrt{3} + 1)i', '\\frac{\\pi}{4} + \\frac{\\pi}{6} = \\frac{5\\pi}{12}', 'imaginary', '(1 + i)(\\sqrt{3} + i)']]], 'ext2 compound');
            return { clue: `Write $${why[3]}$ in Cartesian and in polar form, and use the result to find the exact value of $${c}$.`, ...tex(`${c} = ${s}`), worked: `Cartesian form: $${why[0]}$\nPolar form: the modulus is $\\sqrt{2} \\times 2$ and the argument is $${why[1]}$\nThe ${why[2]} parts are equal. Divide by $2\\sqrt{2}$: $${s}$` };
        },
        function equilateral(rng) {
            const a = 2 * ri(rng, 1, 4), b = 2 * signed(rng, 0, 4), up = rng() < 0.5;   // OA = a + bi, rotate ±60°
            const cx = join(ratio(a, 2), b ? `${up ? (b > 0 ? '-' : '') : (b < 0 ? '-' : '')}${coef(Math.abs(b) / 2, '\\sqrt{3}')}` : ''), cy = join(b ? ratio(b, 2) : '', `${up ? '' : '-'}${coef(a / 2, '\\sqrt{3}')}`);
            return !b ? null : { clue: `$O$, $A$ and $B$ are the vertices of an equilateral triangle, where $A$ is $${z(a, b)}$ and $B$ is ${up ? 'anticlockwise' : 'clockwise'} from $A$. Find the complex number for $B$.`, ...tex(`(${cx}) + (${cy})i`), worked: `Rotate $A$ by $${up ? '' : '-'}\\frac{\\pi}{3}$: multiply by $\\frac{1}{2} ${up ? '+' : '-'} \\frac{\\sqrt{3}}{2}i$\n$(${z(a, b)})\\left(\\frac{1}{2} ${up ? '+' : '-'} \\frac{\\sqrt{3}}{2}i\\right)$\nReal part: $${cx}$. Imaginary part: $${cy}$` };
        },
        function squareVertices(rng) {
            const p = num(rng, 4), d = num(rng, 3), q = [p[0] + d[0], p[1] + d[1]], t = cTimes(d, [0, 1]), r = [q[0] + t[0], q[1] + t[1]], s = [p[0] + t[0], p[1] + t[1]]; if ([...q, ...r, ...s].some(x => !x)) return null;
            return { clue: `$ABCD$ is a square, labelled anticlockwise. $A$ is $${z(...p)}$ and $B$ is $${z(...q)}$. Find the complex numbers for $C$ and $D$.`, ...say(`$C = ${z(...r)}$, $D = ${z(...s)}$`), worked: `From $A$ to $B$ is $${z(...d)}$\nTurn it $90^\\circ$ anticlockwise: $i(${z(...d)}) = ${z(...t)}$\nAdd this to $B$ for $C = ${z(...r)}$, and to $A$ for $D = ${z(...s)}$` };
        },
        named('proofs', from([
            ['$z_1$ and $z_2$ have arguments $\\alpha$ and $\\beta$. Use polar form to prove that $\\operatorname{arg}(z_1z_2) = \\alpha + \\beta$.', null, '$z_1z_2 = r_1r_2(\\cos\\alpha + i\\sin\\alpha)(\\cos\\beta + i\\sin\\beta)$\nExpand: $r_1r_2((\\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta) + i(\\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta))$\nThis is $r_1r_2(\\cos(\\alpha + \\beta) + i\\sin(\\alpha + \\beta))$'],
            ['$|z| = 1$ and $\\operatorname{arg}(z) = \\theta$, with $0 < \\theta < \\pi$. Show on a diagram that $\\operatorname{arg}(1 + z) = \\frac{\\theta}{2}$.', null, '$0$, $1$, $1 + z$ and $z$ are the vertices of a parallelogram\n$|z| = 1$, so all its sides have length $1$ and it is a rhombus\nA diagonal of a rhombus bisects its angle, so $1 + z$ is at half the angle', sketch(2, { numbers: false, points: [{ z: [1, 0], label: '1', vector: true }, { z: [0.5, 0.866], label: 'z', vector: true }, { z: [1.5, 0.866], label: '1 + z', vector: true }] })],
            ['Use vectors on the complex plane to explain why $|z_1 + z_2| \\le |z_1| + |z_2|$. When are they equal?', 'Equal when $z_1$ and $z_2$ have the same argument, or one is $0$', '$0$, $z_1$ and $z_1 + z_2$ are the corners of a triangle with sides $|z_1|$, $|z_2|$ and $|z_1 + z_2|$\nOne side of a triangle is never longer than the other two together\nThey are equal when the triangle is flat, with both vectors in the same direction'],
        ], 'polar proof')),
    ],
};

// ── Equations ───────────────────────────────────────────────────────────────────
export const EQUATIONS_C = {
    Easy: [
        function realQuadratic(rng) {
            const a = signed(rng, 1, 6), b = ri(rng, 1, 6), c = a * a + b * b;
            return { clue: `Solve $${poly([c, -2 * a, 1], 'z')} = 0$.`, ...tex(`z = ${a} \\pm ${coef(b, 'i')}`), worked: `Complete the square: $(${lin(1, -a, 'z')})^2 = -${b * b}$, so $${lin(1, -a, 'z')} = \\pm ${coef(b, 'i')}$` };
        },
        function otherRoot(rng) {
            const v = num(rng, 7), d = rc(rng, [3, 4, 5]);
            return { clue: `A polynomial of degree $${d}$ with real coefficients has $${z(...v)}$ as a zero. Name another zero.`, ...tex(z(...conj(v))), worked: 'With real coefficients, complex zeroes come in conjugate pairs' };
        },
        function quadraticFromRoots(rng) {
            const a = signed(rng, 1, 6), b = ri(rng, 1, 6);
            return { clue: `Find the monic quadratic with real coefficients that has $${z(a, b)}$ as a zero.`, ...tex(poly([a * a + b * b, -2 * a, 1], 'z')), worked: `The other zero is $${z(a, -b)}$. Their sum is $${2 * a}$ and their product is $${br(a)}^2 + ${b}^2 = ${a * a + b * b}$` };
        },
        function discriminant(rng) {
            const a = ri(rng, 1, 3), b = signed(rng, 1, 6), c = ri(rng, 1, 7), D = b * b - 4 * a * c;
            return !D ? null : { clue: `Are the roots of $${poly([c, b, a], 'z')} = 0$ real or complex conjugates?`, ...say(D > 0 ? 'Real' : 'Complex conjugates'), worked: `$\\Delta = b^2 - 4ac$: $${br(b)}^2 - 4 \\times ${a} \\times ${c} = ${D}$, which is ${D > 0 ? 'positive' : 'negative'}` };
        },
        function factorOver(rng) {
            const k = ri(rng, 1, 9), a = signed(rng, 1, 5), b = ri(rng, 1, 5);
            return rng() < 0.5 ? { clue: `Factorise $z^2 + ${k * k}$ over the complex numbers.`, ...tex(`(z + ${coef(k, 'i')})(z - ${coef(k, 'i')})`), worked: `$z^2 + ${k * k} = z^2 - (${coef(k, 'i')})^2$, a difference of two squares` } : { clue: `Factorise $${poly([a * a + b * b, -2 * a, 1], 'z')}$ over the complex numbers.`, ...tex(`(z ${z(-a, -b).replace(/^-/, '- ').replace(/^(\d)/, '+ $1')})(z ${z(-a, b).replace(/^-/, '- ').replace(/^(\d)/, '+ $1')})`), worked: `It equals $(${lin(1, -a, 'z')})^2 + ${b * b}$, which is a difference of two squares with $${b * b} = -(${coef(b, 'i')})^2$` };
        },
    ],
    Medium: [
        function cubicFromComplex(rng) {
            const a = signed(rng, 1, 4), b = ri(rng, 1, 4), r = signed(rng, 1, 4), q = [a * a + b * b, -2 * a, 1], c = pmul(q, [-r, 1]);
            return { clue: `$${z(a, b)}$ is a root of $${poly(c, 'z')} = 0$. Find the other two roots.`, ...say(`$${z(a, -b)}$ and $${r}$`), worked: `The coefficients are real, so $${z(a, -b)}$ is a root. These two give the factor $${poly(q, 'z')}$\nThe three roots multiply to $${-c[0]}$, and $${-c[0]} \\div ${q[0]} = ${r}$` };
        },
        function findCoefficients(rng) {
            const a = signed(rng, 1, 5), b = ri(rng, 1, 5);
            return { clue: `$z^2 + pz + q = 0$ has real coefficients, and one root is $${z(a, b)}$. Find $p$ and $q$.`, ...say(`$p = ${-2 * a}$ and $q = ${a * a + b * b}$`), worked: `The other root is $${z(a, -b)}$\nThe sum of the roots is $-p$, which is $${2 * a}$, and the product is $q$: $${br(a)}^2 + ${b}^2 = ${a * a + b * b}$` };
        },
        function irrationalQuadratic(rng) {
            const a = ri(rng, 1, 3), b = signed(rng, 1, 5), c = ri(rng, 2, 9), D = 4 * a * c - b * b; if (D <= 0 || Math.sqrt(D) % 1 === 0) return null; const s = surd(1, D), m = /^(\d+)\\sqrt/.exec(s), k = m ? +m[1] : 1, g = gcd(gcd(b, 2 * a), k), rest = s.replace(/^\d+(?=\\)/, ''), top = `${-b / g} \\pm ${coef(k / g, `${rest}i`)}`, bot = 2 * a / g;
            return { clue: `Solve $${poly([c, b, a], 'z')} = 0$.`, ...tex(`z = ${bot === 1 ? top : `\\frac{${top}}{${bot}}`}`), worked: `$\\Delta = ${br(b)}^2 - 4 \\times ${a} \\times ${c}$, which is $-${D}$, so $\\sqrt{\\Delta} = ${s}i$\n$z = \\frac{${-b} \\pm ${s}i}{${2 * a}}$${g > 1 ? `\nDivide top and bottom by $${g}$: $${bot === 1 ? top : `\\frac{${top}}{${bot}}`}$` : ''}` };
        },
        function factorCubic(rng) {
            const k = ri(rng, 2, 6), s = rc(rng, [1, -1]);
            return { clue: `Solve $z^3 ${s > 0 ? '-' : '+'} ${k ** 3} = 0$.`, ...say(`$z = ${s * k}$ or $z = ${k % 2 ? `\\frac{${-s * k} \\pm ${coef(k, '\\sqrt{3}i')}}{2}` : `${-s * k / 2} \\pm ${coef(k / 2, '\\sqrt{3}i')}`}$`), worked: `Factorise: $(z ${s > 0 ? '-' : '+'} ${k})(z^2 ${s > 0 ? '+' : '-'} ${k}z + ${k * k}) = 0$\nThe quadratic has $\\Delta = ${k * k} - ${4 * k * k}$, which is $-${3 * k * k}$, so its roots are $\\frac{${-s * k} \\pm ${coef(k, '\\sqrt{3}i')}}{2}$${k % 2 ? '' : `, or $${-s * k / 2} \\pm ${coef(k / 2, '\\sqrt{3}i')}$`}` };
        },
        function biquadratic(rng) {
            const a = ri(rng, 1, 4), b = ri(rng, 1, 5); if (a === b) return null; const both = rng() < 0.4, c = both ? [a * a * b * b, 0, a * a + b * b, 0, 1] : [-a * a * b * b, 0, b * b - a * a, 0, 1];
            return { clue: `Solve $${poly(c, 'z')} = 0$.`, ...say(`$z = \\pm ${both ? coef(a, 'i') : a}$ or $z = \\pm ${coef(b, 'i')}$`), worked: `Let $u = z^2$: $(u ${both ? '+' : '-'} ${a * a})(u + ${b * b}) = 0$\n$z^2 = ${both ? '-' : ''}${a * a}$ or $z^2 = -${b * b}$, so $z = \\pm ${both ? coef(a, 'i') : a}$ or $z = \\pm ${coef(b, 'i')}$` };
        },
    ],
    Hard: [
        function complexCoefficients(rng) {
            const u = num(rng, 3), v = num(rng, 3), s = [u[0] + v[0], u[1] + v[1]], p = cTimes(u, v), d = [u[0] - v[0], u[1] - v[1]], D = cTimes(d, d); if (!s[0] || !s[1] || !p[0] || !p[1] || !d[0] || !d[1] || !D[0]) return null;
            return { clue: `Solve $z^2 - ${zb(...s)}z + ${zb(...p)} = 0$.`, ...say(`$z = ${z(...u)}$ or $z = ${z(...v)}$`), worked: `$\\Delta = (${z(...s)})^2 - 4(${z(...p)})$, which is $${z(...D)}$\nThe square roots of $${z(...D)}$ are $\\pm(${z(...d)})$\n$z = \\frac{${z(...s)} \\pm (${z(...d)})}{2}$, which gives $${z(...u)}$ and $${z(...v)}$` };
        },
        function quarticFromTwo(rng) {
            const a = signed(rng, 1, 3), b = ri(rng, 1, 3), c = signed(rng, 1, 3), d = ri(rng, 1, 3); if (a === c && b === d) return null; const p = [a * a + b * b, -2 * a, 1], q = [c * c + d * d, -2 * c, 1], f = pmul(p, q); if (f.some(x => !x)) return null;
            return { clue: `$${z(a, b)}$ is a zero of $P(z) = ${poly(f, 'z')}$. Write $P(z)$ as a product of two real quadratics, and find all its zeroes.`, ...say(`$${z(a, b)}$, $${z(a, -b)}$, $${z(c, d)}$, $${z(c, -d)}$`), worked: `$${z(a, -b)}$ is a zero too, so $${poly(p, 'z')}$ is a factor\nDivide: $P(z) = (${poly(p, 'z')})(${poly(q, 'z')})$\nThe second factor is $(${lin(1, -c, 'z')})^2 + ${d * d}$, with zeroes $${z(c, d)}$ and $${z(c, -d)}$` };
        },
        named('proofs', from([
            ['$P(z) = a_nz^n + \\ldots + a_1z + a_0$ has real coefficients, and $P(w) = 0$. Prove that $P(\\overline{w}) = 0$.', null, 'Take the conjugate of both sides of $P(w) = 0$: $\\overline{P(w)} = 0$\nConjugates pass through sums and products, and each $a_k$ is real, so the conjugate of $a_kw^k$ is $a_k\\overline{w}^k$\nSo $\\overline{P(w)} = P(\\overline{w})$, and $P(\\overline{w}) = 0$'],
            ['Explain why a cubic equation with real coefficients always has at least one real root.', null, 'A cubic has three roots, counted with multiplicity\nIts coefficients are real, so the roots that are not real come in conjugate pairs\nThe number of roots that are not real is $0$ or $2$, which leaves at least one real root'],
            ['$w$ is a root of $z^2 + z + 1 = 0$. Show that $w^3 = 1$.', null, '$w^3 - 1 = (w - 1)(w^2 + w + 1)$\n$w^2 + w + 1 = 0$, so $w^3 - 1 = 0$\nSo $w^3 = 1$'],
        ], 'eqn proof')),
        function unknownsInCubic(rng) {
            const a = signed(rng, 1, 3), b = ri(rng, 1, 4), r = signed(rng, 1, 4), q = [a * a + b * b, -2 * a, 1], c = pmul(q, [-r, 1]); if (!c[1] || !c[2]) return null;
            return { clue: `$z^3 + pz^2 + qz ${c[0] < 0 ? '-' : '+'} ${Math.abs(c[0])} = 0$ has real coefficients, and one root is $${z(a, b)}$. Find the real root, $p$ and $q$.`, ...say(`Real root $${r}$, $p = ${c[2]}$, $q = ${c[1]}$`), worked: `Another root is $${z(a, -b)}$. The product of the three roots is $${-c[0]}$, so the real root is $${-c[0]} \\div ${q[0]} = ${r}$\nThe sum of the roots is $${2 * a} + ${br(r)} = ${2 * a + r}$, so $p = ${c[2]}$\nThe sum in pairs is $${q[0]} + ${br(r)} \\times ${br(2 * a)} = ${c[1]}$, which is $q$` };
        },
    ],
};

// ── De Moivre's theorem and roots ───────────────────────────────────────────────
export const DE_MOIVRE = {
    Easy: [
        function powerPolar(rng) {
            const r = ri(rng, 1, 3), n = ri(rng, 2, 5), d = rc(rng, [15, 20, 30, 36, 45, 60]), t = principal(d * n); if (!t || t % 90 === 0) return null;
            return { clue: `Use de Moivre's theorem to write $${r === 1 ? `(${polar(1, d)})^${n}` : `\\left(${polar(r, d)}\\right)^${n}`}$ in polar form.`, ...tex(polar(r ** n, t)), worked: `${r === 1 ? '' : `$${r}^${n} = ${r ** n}$. `}Multiply the argument by $${n}$: $${n} \\times ${rad(d)} = ${rad(d * n)}$${t !== d * n ? `, which is $${rad(t)}$ as a principal argument` : ''}` };
        },
        function nthRootsCount(rng) {
            const n = ri(rng, 3, 10), k = rc(rng, [0, 1]);
            return k ? { clue: `How far apart are the $${n}$th roots of a complex number around their circle, in radians?`.replace(/\$3\$th/, '$3$rd'), ...tex(`\\frac{${n % 2 ? '2' : ''}\\pi}{${n % 2 ? n : n / 2}}`), worked: `They are equally spaced, so divide a full turn by $${n}$: $2\\pi \\div ${n}$, which is $\\frac{${n % 2 ? '2' : ''}\\pi}{${n % 2 ? n : n / 2}}$` } : { clue: `How many solutions does $z^{${n}} = 1$ have in the complex numbers, and where do they lie?`, ...say(`$${n}$, equally spaced on the unit circle`), worked: `An equation of degree $${n}$ has $${n}$ roots. Each has modulus $1$, and $${n}$ times its argument is a multiple of $2\\pi$`, answerDiagram: sketch(1.5, { roots: { of: [1, 0], n, circle: true, polygon: true }, numbers: false }) };
        },
        function unityRoot(rng) {
            const n = ri(rng, 3, 8), k = ri(rng, 1, n - 1);
            return { clue: `One of the roots of $z^{${n}} = 1$ has argument $\\frac{2\\pi}{${n}}$, and is called $\\omega$. What is the argument of $\\omega^{${k}}$, before it is made principal?`.replace('^{1}$, b', '$, b'), ...tex(rad2(2 * k, n)), worked: `Multiply the argument by $${k}$: $${k} \\times \\frac{2\\pi}{${n}}$ is $${rad2(2 * k, n)}$` };
        },
        function modulusPower(rng) {
            const [a, b] = rc(rng, [[1, 1], [1, 2], [2, 1], [3, 1], [1, 3], [2, 2]]), n = rc(rng, [4, 6]), m = a * a + b * b, s = [a * rc(rng, [1, -1]), b * rc(rng, [1, -1])];
            return { clue: `Find $|(${z(...s)})^${n}|$.`, ...amount(m ** (n / 2)), worked: `$|${z(...s)}| = \\sqrt{${m}}$, and $(\\sqrt{${m}})^${n} = ${m}^${n / 2}$, which is $${m ** (n / 2)}$` };
        },
        function sumOfUnity(rng) {
            const n = ri(rng, 3, 9);
            return { clue: `What is the sum of the $${n}$ roots of $z^{${n}} - 1 = 0$?`, ...amount(0), worked: `The sum of the roots is minus the coefficient of $z^{${n - 1}}$, which is $0$` };
        },
    ],
    Medium: [
        function powerCartesian(rng) {
            const [v, r2, d] = rc(rng, [[[1, 1], 2, 45], [[1, -1], 2, -45], [[-1, 1], 2, 135], [[-1, -1], 2, -135]]), n = ri(rng, 5, 12); let w = [1, 0]; for (let i = 0; i < n; i++) w = cTimes(w, v);
            return { clue: `Use de Moivre's theorem to find $(${z(...v)})^{${n}}$ in the form $a + bi$.`, ...tex(z(...w)), worked: `$${z(...v)} = ${polar('\\sqrt{2}', d)}$\n$(\\sqrt{2})^{${n}} = ${surd(1, r2 ** n)}$, and $${n} \\times ${d < 0 ? `\\left(${rad(d)}\\right)` : rad(d)}$ is equivalent to $${rad(principal(d * n)) || '0'}$\nThe value is $${z(...w)}$` };
        },
        function powerSurd(rng) {
            const [t, d] = rc(rng, [['\\sqrt{3} + i', 30], ['1 + \\sqrt{3}i', 60], ['\\sqrt{3} - i', -30], ['1 - \\sqrt{3}i', -60], ['-1 + \\sqrt{3}i', 120]]), n = ri(rng, 3, 8), p = principal(d * n), R = 2 ** n, v = p % 90 === 0 ? z(...({ 0: [R, 0], 90: [0, R], 180: [-R, 0], '-90': [0, -R] }[p])) : cart(R, p);
            return { clue: `Find $(${t})^${n}$ in the form $a + bi$.`, ...tex(v), worked: `$${t} = ${polar(2, d)}$\n$2^${n} = ${R}$, and the argument is $${n} \\times ${d < 0 ? `\\left(${rad(d)}\\right)` : rad(d)}$, which is equivalent to $${p ? rad(p) : '0'}$\nThe value is $${v}$` };
        },
        function cubeRoots(rng) {
            const k = ri(rng, 1, 4), [s, d] = rc(rng, [['i', 90], ['-i', -90], ['', 0], ['-', 180]]), K = k ** 3, t = s === '' ? String(K) : s === '-' ? `-${K}` : s === 'i' ? coef(K, 'i') : `-${coef(K, 'i')}`, A = [0, 1, 2].map(j => principal((d + 360 * j) / 3));
            return { clue: `Find the three cube roots of $${t}$ in polar form, and say how they are placed on the complex plane.`, ...say(`Modulus $${k}$; arguments $${A.map(a => (a ? rad(a) : '0')).join('$, $')}$`), worked: `$${t}$ has modulus $${K}$ and argument $${d ? rad(d) : '0'}$, so each root has modulus $${k}$\nOne argument is $${d ? rad(d / 3) : '0'}$, and the others are $\\frac{2\\pi}{3}$ apart: $${A.map(a => (a ? rad(a) : '0')).join('$, $')}$. They form an equilateral triangle`, answerDiagram: sketch(k + 1, { roots: { of: { i: [0, K], '-i': [0, -K], '': [K, 0], '-': [-K, 0] }[s], n: 3, circle: true, polygon: true } }) };
        },
        function omega(rng) {
            const a = ri(rng, 2, 6), b = ri(rng, 2, 6), m = rcFresh(rng, [0, 1, 2, 3], 'ext2 omega'), q = (x) => x * x - x + 1;
            return [{ clue: '$\\omega$ is a complex cube root of $1$ that is not real. Show that $1 + \\omega + \\omega^2 = 0$.', ...PROOF, worked: '$\\omega^3 - 1 = (\\omega - 1)(\\omega^2 + \\omega + 1)$, and $\\omega^3 = 1$\n$\\omega \\ne 1$, so the second factor is $0$' }, { clue: `$\\omega$ is a complex cube root of $1$ that is not real. Simplify $(1 + ${a}\\omega)(1 + ${a}\\omega^2)$.`, ...amount(q(a)), worked: `Expand: $1 + ${a}(\\omega + \\omega^2) + ${a * a}\\omega^3$\n$\\omega + \\omega^2 = -1$ and $\\omega^3 = 1$: $1 - ${a} + ${a * a} = ${q(a)}$` }, { clue: `$\\omega$ is a complex cube root of $1$ that is not real. Simplify $\\omega^{${3 * a + 1}} + \\omega^{${3 * b + 2}}$.`, ...amount(-1), worked: `$\\omega^3 = 1$, so the powers are $\\omega$ and $\\omega^2$\n$1 + \\omega + \\omega^2 = 0$, so $\\omega + \\omega^2 = -1$` }, { clue: '$\\omega$ is a complex cube root of $1$ that is not real. Simplify $(1 + \\omega)^3$.', ...amount(-1), worked: '$1 + \\omega + \\omega^2 = 0$, so $1 + \\omega = -\\omega^2$\n$(-\\omega^2)^3 = -\\omega^6$, and $\\omega^6 = 1$, so the value is $-1$' }][m];
        },
        function zPlusReciprocal(rng) {
            const n = ri(rng, 2, 9);
            return rng() < 0.5 ? { clue: `$z = \\cos\\theta + i\\sin\\theta$. Show that $z^${n} + \\frac{1}{z^${n}} = 2\\cos ${n}\\theta$.`, ...PROOF, worked: `$z^${n} = \\cos ${n}\\theta + i\\sin ${n}\\theta$, and $z^{-${n}} = \\cos ${n}\\theta - i\\sin ${n}\\theta$\nAdd them: the imaginary parts cancel` } : { clue: `$z = \\cos\\theta + i\\sin\\theta$. Simplify $z^${n} - \\frac{1}{z^${n}}$.`, ...tex(`2i\\sin ${n}\\theta`), worked: `$z^${n} = \\cos ${n}\\theta + i\\sin ${n}\\theta$, and $z^{-${n}} = \\cos ${n}\\theta - i\\sin ${n}\\theta$\nSubtract: the real parts cancel, which leaves $2i\\sin ${n}\\theta$` };
        },
    ],
    Hard: [
        function multipleAngle(rng) {
            const [c, a, w] = rcFresh(rng, [['\\cos 3\\theta$ in terms of $\\cos\\theta', '4\\cos^3\\theta - 3\\cos\\theta', 'Real parts: $\\cos 3\\theta = \\cos^3\\theta - 3\\cos\\theta\\sin^2\\theta$\nWith $c = \\cos\\theta$: $c^3 - 3c(1 - c^2) = 4c^3 - 3c$'], ['\\sin 3\\theta$ in terms of $\\sin\\theta', '3\\sin\\theta - 4\\sin^3\\theta', 'Imaginary parts: $\\sin 3\\theta = 3\\cos^2\\theta\\sin\\theta - \\sin^3\\theta$\nWith $s = \\sin\\theta$: $3(1 - s^2)s - s^3 = 3s - 4s^3$'], ['\\cos 4\\theta$ in terms of $\\cos\\theta', '8\\cos^4\\theta - 8\\cos^2\\theta + 1', 'Real parts: $\\cos 4\\theta = \\cos^4\\theta - 6\\cos^2\\theta\\sin^2\\theta + \\sin^4\\theta$\nReplace $\\sin^2\\theta$ by $1 - \\cos^2\\theta$: $c^4 - 6c^2(1 - c^2) + (1 - c^2)^2 = 8c^4 - 8c^2 + 1$, where $c = \\cos\\theta$'], ['\\cos 5\\theta$ in terms of $\\cos\\theta', '16\\cos^5\\theta - 20\\cos^3\\theta + 5\\cos\\theta', 'Real parts: $\\cos^5\\theta - 10\\cos^3\\theta\\sin^2\\theta + 5\\cos\\theta\\sin^4\\theta$\nWith $c = \\cos\\theta$: $c^5 - 10c^3(1 - c^2) + 5c(1 - c^2)^2 = 16c^5 - 20c^3 + 5c$']], 'ext2 multi angle'), n = /(\d)\\theta/.exec(c)[1];
            return { clue: `Use de Moivre's theorem to write $${c}$.`, ...tex(a), worked: `$\\cos ${n}\\theta + i\\sin ${n}\\theta = (\\cos\\theta + i\\sin\\theta)^${n}$. Expand the right side\n${w}` };
        },
        function powerToMultiple(rng) {
            const [c, a, w] = rcFresh(rng, [['\\cos^3\\theta', '\\frac{1}{4}(\\cos 3\\theta + 3\\cos\\theta)', ['(z + \\frac{1}{z})^3', 'z^3 + 3z + \\frac{3}{z} + \\frac{1}{z^3}', '8\\cos^3\\theta = 2\\cos 3\\theta + 6\\cos\\theta']], ['\\cos^4\\theta', '\\frac{1}{8}(\\cos 4\\theta + 4\\cos 2\\theta + 3)', ['(z + \\frac{1}{z})^4', 'z^4 + 4z^2 + 6 + \\frac{4}{z^2} + \\frac{1}{z^4}', '16\\cos^4\\theta = 2\\cos 4\\theta + 8\\cos 2\\theta + 6']], ['\\sin^3\\theta', '\\frac{1}{4}(3\\sin\\theta - \\sin 3\\theta)', ['(z - \\frac{1}{z})^3', 'z^3 - 3z + \\frac{3}{z} - \\frac{1}{z^3}', '-8i\\sin^3\\theta = 2i\\sin 3\\theta - 6i\\sin\\theta']]], 'ext2 power mult');
            return { clue: `Let $z = \\cos\\theta + i\\sin\\theta$. Use $z + \\frac{1}{z} = 2\\cos\\theta$ and $z - \\frac{1}{z} = 2i\\sin\\theta$ to write $${c}$ in terms of multiples of $\\theta$.`, ...tex(a), worked: `Expand $${w[0].replace('(', '\\left(').replace(')', '\\right)')}$: $${w[1]}$\nPair the terms: $${w[2]}$\nSo $${c} = ${a}$` };
        },
        function fourthRoots(rng) {
            const k = ri(rng, 1, 3), n = rc(rng, [4, 6]), A = Array.from({ length: n }, (_, j) => principal((180 + 360 * j) / n)).filter(a => a > 0);
            return { clue: `Solve $z^${n} = -${k ** n}$, and write $z^${n} + ${k ** n}$ as a product of ${n === 4 ? 'two' : 'three'} real quadratics.`, ...tex(n === 4 ? `(z^2 - ${coef(k, '\\sqrt{2}')}z + ${k * k})(z^2 + ${coef(k, '\\sqrt{2}')}z + ${k * k})` : `(z^2 - ${coef(k, '\\sqrt{3}')}z + ${k * k})(z^2 + ${k * k})(z^2 + ${coef(k, '\\sqrt{3}')}z + ${k * k})`), worked: `The roots have modulus $${k}$ and arguments $\\pm ${A.map(a => rad(a)).join('$, $\\pm ')}$\nA conjugate pair with argument $\\pm\\theta$ gives $z^2 - ${2 * k}z\\cos\\theta + ${k * k}$\n${A.map(a => `$2${k === 1 ? '' : ` \\times ${k}`}\\cos${rad(a) === '\\pi' ? ' ' : ''}${rad(a)} = ${n === 4 ? surd(a < 90 ? k : -k, 2) : a === 90 ? 0 : surd(a < 90 ? k : -k, 3)}$`).join(', ')}`, answerDiagram: sketch(k + 1, { roots: { of: [-(k ** n), 0], n, circle: true, polygon: true } }) };
        },
        function proveDeMoivre(rng) {
            return { ...rcFresh(rng, [
                { clue: 'Prove de Moivre\'s theorem, $(\\cos\\theta + i\\sin\\theta)^n = \\cos n\\theta + i\\sin n\\theta$, for positive integers $n$ by induction.', worked: '$n = 1$: both sides are $\\cos\\theta + i\\sin\\theta$. Assume it is true for $n = k$, and multiply by $\\cos\\theta + i\\sin\\theta$\n$(\\cos k\\theta\\cos\\theta - \\sin k\\theta\\sin\\theta) + i(\\sin k\\theta\\cos\\theta + \\cos k\\theta\\sin\\theta)$\nThis is $\\cos(k + 1)\\theta + i\\sin(k + 1)\\theta$, so it is true for all $n \\ge 1$' },
                { clue: 'De Moivre\'s theorem is true for positive integers. Prove that it is true for negative integers.', worked: 'Let $n = -m$, with $m$ a positive integer. Then $(\\cos\\theta + i\\sin\\theta)^{-m} = \\frac{1}{\\cos m\\theta + i\\sin m\\theta}$\nMultiply top and bottom by $\\cos m\\theta - i\\sin m\\theta$: the bottom is $\\cos^2 m\\theta + \\sin^2 m\\theta = 1$\nSo it is $\\cos m\\theta - i\\sin m\\theta$, which is $\\cos n\\theta + i\\sin n\\theta$' },
            ], 'ext2 dm proof'), ...PROOF };
        },
        function fifthRoots(rng) {
            return { ...rcFresh(rng, [
                { clue: 'The roots of $z^5 = 1$ are $1$, $\\omega$, $\\omega^2$, $\\omega^3$ and $\\omega^4$, where $\\omega = \\cos\\frac{2\\pi}{5} + i\\sin\\frac{2\\pi}{5}$. Show that $\\cos\\frac{2\\pi}{5} + \\cos\\frac{4\\pi}{5} = -\\frac{1}{2}$.', ...PROOF, worked: 'The roots add to $0$: $1 + \\omega + \\omega^2 + \\omega^3 + \\omega^4 = 0$\n$\\omega^4$ is the conjugate of $\\omega$, and $\\omega^3$ of $\\omega^2$, so $\\omega + \\omega^4 = 2\\cos\\frac{2\\pi}{5}$ and $\\omega^2 + \\omega^3 = 2\\cos\\frac{4\\pi}{5}$\n$1 + 2\\cos\\frac{2\\pi}{5} + 2\\cos\\frac{4\\pi}{5} = 0$, which gives the result' },
                { clue: 'The roots of $z^5 = 1$ are $1$, $\\omega$, $\\omega^2$, $\\omega^3$ and $\\omega^4$. Find the quadratic equation with roots $\\omega + \\omega^4$ and $\\omega^2 + \\omega^3$.', ...tex('x^2 + x - 1 = 0'), worked: '$1 + \\omega + \\omega^2 + \\omega^3 + \\omega^4 = 0$, so the sum of the two is $-1$\nTheir product is $\\omega^3 + \\omega^4 + \\omega^6 + \\omega^7$, and $\\omega^5 = 1$ makes it $\\omega^3 + \\omega^4 + \\omega + \\omega^2$\nThat is $-1$ too, so the equation is $x^2 + x - 1 = 0$' },
                { clue: 'Use the roots of $z^5 = 1$ to show that $z^4 + z^3 + z^2 + z + 1 = \\left(z^2 - 2z\\cos\\frac{2\\pi}{5} + 1\\right)\\left(z^2 - 2z\\cos\\frac{4\\pi}{5} + 1\\right)$.', ...PROOF, worked: '$z^5 - 1 = (z - 1)(z^4 + z^3 + z^2 + z + 1)$, so the zeroes of the quartic are the roots other than $1$\nTheir arguments are $\\pm\\frac{2\\pi}{5}$ and $\\pm\\frac{4\\pi}{5}$, each with modulus $1$\nA pair with argument $\\pm\\theta$ gives $z^2 - 2z\\cos\\theta + 1$' },
            ], 'ext2 fifth') };
        },
    ],
};
function rad2(p, q) { const g = gcd(p, q), a = p / g, b = q / g; return b === 1 ? coef(a, '\\pi') : `\\frac{${coef(a, '\\pi')}}{${b}}`; }

// ── Lines, curves and regions ───────────────────────────────────────────────────
const minusZ = (c) => (c[0] || c[1] ? `z - ${zb(...c)}` : 'z');
const shiftZ = ([a, b]) => `z ${z(-a, -b).replace(/^-/, '- ').replace(/^(\d|i)/, '+ $1')}`;   // z - 2 - 3i → written without brackets
const circleEq = ([a, b], r) => `${a ? `(x ${a < 0 ? '+' : '-'} ${Math.abs(a)})^2` : 'x^2'} + ${b ? `(y ${b < 0 ? '+' : '-'} ${Math.abs(b)})^2` : 'y^2'} = ${r * r}`;
export const LOCI = {
    Easy: [
        function circle(rng) {
            const c = num(rng, 4), r = ri(rng, 1, 5);
            return { clue: `Describe the curve $|${minusZ(c)}| = ${r}$ on the complex plane.`, ...say(`A circle with centre $${z(...c)}$ and radius $${r}$`), worked: `$|${minusZ(c)}|$ is the distance from $z$ to $${z(...c)}$, and it is always $${r}$`, answerDiagram: sketch(Math.max(Math.abs(c[0]), Math.abs(c[1])) + r + 1, { loci: [{ mod: c, op: '=', r }] }) };
        },
        function straight(rng) {
            const k = signed(rng, 1, 5), re = rng() < 0.5;
            return { clue: `Describe the graph of $${re ? Re('z') : Im('z')} = ${k}$ on the complex plane.`, ...say(re ? `The vertical line through $${k}$ on the real axis` : `The horizontal line through $${coef(k, 'i')}$`), worked: re ? `Every point $x + yi$ on it has $x = ${k}$` : `Every point $x + yi$ on it has $y = ${k}$`, answerDiagram: sketch(6, { loci: [re ? { re: k, op: '=' } : { im: k, op: '=' }] }) };
        },
        function ray(rng) {
            const c = rng() < 0.4 ? [0, 0] : num(rng, 3), d = rc(rng, [30, 45, 60, 90, 120, 135, 150, -45, -60]);
            return { clue: `Describe the graph of $${arg(minusZ(c))} = ${rad(d)}$.`, ...say(`A ray from $${z(...c)}$ at $${rad(d)}$, without its end`), worked: `The direction from $${z(...c)}$ to $z$ is always $${rad(d)}$. The argument of $0$ is not defined, so the end point is left out`, answerDiagram: sketch(5, { loci: [{ arg: c, is: d * Math.PI / 180 }] }) };
        },
        function writeCircle(rng) {
            const c = num(rng, 5), r = ri(rng, 1, 7);
            return { clue: `Write an equation in $z$ for the circle with centre $${z(...c)}$ and radius $${r}$.`, ...tex(`|${minusZ(c)}| = ${r}`), worked: 'The distance from $z$ to the centre is the radius' };
        },
        function inRegion(rng) {
            const c = num(rng, 4), r = ri(rng, 2, 5), d = num(rng, 5), w = [c[0] + d[0], c[1] + d[1]], m = mod2(d); if (!w[0] || !w[1]) return null;
            return { clue: `Is $${z(...w)}$ in the region $|${minusZ(c)}| \\le ${r}$?`, ...say(m <= r * r ? 'Yes' : 'No'), worked: `The difference is $${z(...d)}$, and its modulus is $\\sqrt{${m}}$. $\\sqrt{${m}} ${m <= r * r ? '\\le' : '>'} ${r}$` };
        },
    ],
    Medium: [
        function perpendicularBisector(rng) {
            const k = rc(rng, [0, 1]), a = ri(rng, 1, 4), b = ri(rng, 1, 4), p = k ? [2 * a, 0] : [0, 2 * a], q = k ? [0, 2 * b] : [0, -2 * b];
            if (k) { const A = 2 * a, D = 2 * b, g = gcd(A, D), X = A / g, Y = D / g, C = (A * A - D * D) / (2 * g); if (C % 1) return null; return { clue: `Find the Cartesian equation of $|z - ${A}| = |z - ${coef(D, 'i')}|$.`, ...tex(a === b ? 'y = x' : `${join(coef(X, 'x'), coef(-Y, 'y'))} = ${C}`), worked: `$(x - ${A})^2 + y^2 = x^2 + (y - ${D})^2$\n$-${2 * A}x + ${A * A} = -${2 * D}y + ${D * D}$, which simplifies to $${a === b ? 'y = x' : `${join(coef(X, 'x'), coef(-Y, 'y'))} = ${C}`}$. It is the perpendicular bisector of the interval joining the two points`, answerDiagram: sketch(9, { loci: [{ closer: p, than: q, op: '=' }], points: [{ z: p }, { z: q }] }) }; }
            return { clue: `Describe the graph of $|z - ${coef(2 * a, 'i')}| = |z + ${coef(2 * b, 'i')}|$, and give its Cartesian equation.`, ...say(`The horizontal line $y = ${a - b}$`), worked: `$z$ is the same distance from $${coef(2 * a, 'i')}$ as from $-${coef(2 * b, 'i')}$, so it is on the perpendicular bisector of the interval joining them\nThe midpoint is at $y = (${2 * a} - ${2 * b}) \\div 2$, which is $${a - b}$`, answerDiagram: sketch(9, { loci: [{ closer: p, than: q, op: '=' }], points: [{ z: p }, { z: q }] }) };
        },
        function circleCartesian(rng) {
            const c = num(rng, 5), r = ri(rng, 2, 7);
            return { clue: `Find the Cartesian equation of $|${shiftZ(c)}| = ${r}$.`, ...tex(circleEq(c, r)), worked: `Write it as $|${minusZ(c)}| = ${r}$: a circle with centre $(${c.join(', ')})$\nThe radius squared is $${r}^2 = ${r * r}$` };
        },
        function shadeRegion(rng) {
            const k = rcFresh(rng, [0, 1, 2, 3], 'ext2 region'), r = ri(rng, 2, 4), c = [signed(rng, 1, 2), signed(rng, 1, 2)], v = signed(rng, 1, 2);
            const [t, R, w] = [
                [`$|z| \\le ${r}$ and $${Re('z')} \\ge ${v}$`, [{ mod: [0, 0], op: '<=', r }, { re: v, op: '>=' }], `Inside or on the circle with centre $O$ and radius $${r}$, and on or to the right of the line $x = ${v}$`],
                [`$|${minusZ(c)}| < ${r}$ and $${Im('z')} > 0$`, [{ mod: c, op: '<', r }, { im: 0, op: '>' }], `Inside the circle with centre $${z(...c)}$ and radius $${r}$, and above the real axis. Both edges are dashed`],
                [`$0 \\le ${arg('z')} \\le \\frac{\\pi}{4}$ and $|z| \\le ${r}$`, [{ arg: [0, 0], from: 0, to: Math.PI / 4 }, { mod: [0, 0], op: '<=', r }], `Between the rays at $0$ and $\\frac{\\pi}{4}$, and inside or on the circle with centre $O$ and radius $${r}$: a sector`],
                [`$${r - 1} \\le |z| \\le ${r + 1}$`, [{ mod: [0, 0], op: '>=', r: r - 1 }, { mod: [0, 0], op: '<=', r: r + 1 }], `On or between two circles with centre $O$, of radius $${r - 1}$ and $${r + 1}$: a ring`],
            ][k];
            return v >= r || (k === 1 && c[1] + r <= 0.5) ? null : { clue: `Sketch the region where ${t}.`, ...say('The region in the diagram'), worked: w, answerDiagram: sketch(6, { region: R }) };
        },
        function readRegion(rng) {
            const c = rng() < 0.5 ? [0, 0] : [signed(rng, 1, 2), signed(rng, 1, 2)], r = ri(rng, 1, 3), v = signed(rng, 1, 3), k = rc(rng, [0, 1]);
            return k ? { clue: 'Write an inequality in $z$ for the shaded region.', ...tex(`|${minusZ(c)}| \\le ${r}`), worked: `The edge is a solid circle with centre $${z(...c)}$ and radius $${r}$\nThe inside is shaded, so the distance from the centre is at most $${r}$`, diagram: plane(5, { region: [{ mod: c, op: '<=', r }] }) } : { clue: 'Write an inequality in $z$ for the shaded region.', ...tex(`${v > 0 ? Re('z') : Im('z')} \\ge ${v}`), worked: v > 0 ? `The edge is the solid line $x = ${v}$\nThe right of it is shaded, so the real part is at least $${v}$` : `The edge is the solid line $y = ${v}$\nAbove it is shaded, so the imaginary part is at least $${v}$`, diagram: plane(5, { region: [v > 0 ? { re: v, op: '>=' } : { im: v, op: '>=' }] }) };
        },
        function crossings(rng) {
            const [a, b, r] = rc(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]]), s = rc(rng, [1, -1]), re = rng() < 0.5;
            return { clue: `Find the complex numbers where $|z| = ${r}$ meets $${re ? Re('z') : Im('z')} = ${s * a}$.`, ...tex(re ? `${s * a} \\pm ${b}i` : `\\pm ${b} ${s < 0 ? '-' : '+'} ${a}i`), worked: `Let $z = x + yi$: $x^2 + y^2 = ${r * r}$ and $${re ? 'x' : 'y'} = ${s * a}$\n$${re ? 'y' : 'x'}^2 = ${r * r} - ${a * a}$, which is $${b * b}$, so $${re ? 'y' : 'x'} = \\pm ${b}$` };
        },
    ],
    Hard: [
        function greatestModulus(rng) {
            const [a, b, d] = rc(rng, TRIPLES.slice(0, 6)), s = [a * rc(rng, [1, -1]), b * rc(rng, [1, -1])], r = ri(rng, 1, d - 1);
            return { clue: `$z$ lies on $|${minusZ(s)}| = ${r}$. Find the greatest and least values of $|z|$.`, ...say(`Greatest $${d + r}$, least $${d - r}$`), worked: `The centre is $\\sqrt{${br(s[0])}^2 + ${br(s[1])}^2} = ${d}$ from $O$, and the radius is $${r}$\nThe nearest and furthest points are on the line through $O$ and the centre\n$${d} + ${r} = ${d + r}$ and $${d} - ${r} = ${d - r}$` };
        },
        function greatestArgument(rng) {
            const r = ri(rng, 1, 4), d = 2 * r, a = 30, top = rng() < 0.5;
            return { clue: `$z$ lies on $|z - ${d}| = ${r}$. Find the ${top ? 'greatest' : 'least'} value of $${Arg('z')}$.`, ...tex(rad(top ? a : -a)), worked: `The argument is ${top ? 'greatest' : 'least'} where a line from $O$ touches the circle ${top ? 'above' : 'below'} the real axis\nThe radius to that point is perpendicular to the tangent: $\\sin\\theta = \\frac{${r}}{${d}}$, which is $\\frac{1}{2}$\n$\\theta = \\frac{\\pi}{6}$, so the value is $${rad(top ? a : -a)}$`, answerDiagram: sketch(d + r + 1, { loci: [{ mod: [d, 0], op: '=', r }, { arg: [0, 0], is: (top ? 1 : -1) * Math.PI / 6 }] }) };
        },
        function apollonius(rng) {
            const a = ri(rng, 1, 4);   // |z - 3a·... | = 2|z|: centre -a, radius 2a for A = 3a
            return { clue: `Show that $|z - ${3 * a}| = 2|z|$ is a circle, and find its centre and radius.`, ...say(`Centre $-${a}$, radius $${2 * a}$`), worked: `$(x - ${3 * a})^2 + y^2 = 4(x^2 + y^2)$\nThis gives $x^2 + ${2 * a}x + y^2 = ${3 * a * a}$\nComplete the square: $(x + ${a})^2 + y^2 = ${4 * a * a}$`, answerDiagram: sketch(3 * a + 1, { loci: [{ mod: [-a, 0], op: '=', r: 2 * a }] }) };
        },
        function areaOfRegion(rng) {
            const r = ri(rng, 2, 8), [f, t, q] = rc(rng, [[0, 60, 6], [0, 90, 4], [30, 90, 6], [0, 45, 8], [45, 90, 8], [60, 180, 3]]);
            return { clue: `Find the exact area of the region where $|z| \\le ${r}$ and $${f ? rad(f) : 0} \\le ${arg('z')} \\le ${rad(t)}$.`, ...tex(`${rad(r * r * 180 / q)} \\text{ square units}`), worked: `The region is a sector of radius $${r}$ with angle $${f ? `${rad(t)} - ${rad(f)} = ` : ''}${rad(t - f)}$\n$\\frac{1}{2}r^2\\theta$ is $\\frac{1}{2} \\times ${r * r} \\times ${rad(t - f)} = ${rad(r * r * 180 / q)}$`, answerDiagram: sketch(r + 1, { region: [{ arg: [0, 0], from: f * Math.PI / 180, to: t * Math.PI / 180 }, { mod: [0, 0], op: '<=', r }] }) };
        },
        function tangentRay(rng) {
            const a = ri(rng, 1, 6);
            return { clue: `Describe the curve where $${arg('z - ' + a)} - ${arg('z + ' + a)} = \\frac{\\pi}{2}$.`, ...say(`The half of $|z| = ${a}$ above the real axis, without its ends`), worked: `The difference is the angle at $z$ in the triangle with vertices $z$, $${a}$ and $-${a}$\nThis angle is $90^\\circ$, so $z$ is on the circle with diameter from $-${a}$ to $${a}$\nThe difference is positive only above the real axis, and the arguments are not defined at $\\pm ${a}$` };
        },
        function regionMatch(rng) {
            const r = ri(rng, 2, 4);
            return { ...mcq(rng, `Which conditions give the shaded region?`, [`$|z| \\le ${r}$ and $0 \\le ${arg('z')} \\le \\frac{\\pi}{2}$`, `$|z| \\ge ${r}$ and $0 \\le ${arg('z')} \\le \\frac{\\pi}{2}$`, `$|z| \\le ${r}$ and $\\frac{\\pi}{2} \\le ${arg('z')} \\le \\pi$`, `$|z - ${r}| \\le ${r}$ and $${Im('z')} \\ge 0$`]), worked: `It is inside the circle with centre $O$ and radius $${r}$, and in the first quadrant, where the argument is from $0$ to $\\frac{\\pi}{2}$`, diagram: plane(5, { region: [{ mod: [0, 0], op: '<=', r }, { arg: [0, 0], from: 0, to: Math.PI / 2 }] }) };
        },
    ],
};

// Shared with ext2Long.js
export { sketch };
