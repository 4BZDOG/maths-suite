// generators/topics/senior/ext12Vectors.js — Year 12 Extension 1, Introduction to vectors (ME1-12-02).
//   Easy   — read, add or measure one vector
//   Medium — an angle, a projection, a path from its position vector
//   Hard   — an unknown to find, or a projectile from start to finish

import { rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { amount, eq, onEdge, say, shown } from '../../shared/senior.js';
import { angleAnswer, clearAngle, degTex } from '../../shared/trig.js';
import { br, gcd, ratio } from '../../shared/lineTex.js';
import { coef, join, over, poly, root, surd, tex } from '../../shared/calcTex.js';
import { angleBetween, dotOf, minus, plus, times } from '../../../core/vectors.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const u = (t) => `\\utilde{${t}}`;
const UNIT = ['i', 'j', 'k'];
/** 3i - 4j, with a tilde under each unit vector. */
const ij = (v) => join(v.map((x, i) => coef(x, u(UNIT[i]))));
const vec = (rng, n, m = 7) => Array.from({ length: n }, () => signed(rng, 1, m));
const size = (rng) => (rng() < 0.5 ? 2 : 3);
const sq = (v) => dotOf(v, v);
const sumSq = (v) => v.map(x => `${br(x)}^2`).join(' + ');
const mag = (v) => surd(1, sq(v));
const point = (v) => `$(${v.join(', ')})$`;
const parallel = (a, b) => Math.abs(angleBetween(a, b)) < 0.5 || Math.abs(angleBetween(a, b) - 180) < 0.5;
const dots = (a, b) => a.map((x, i) => `${i ? br(x) : x} \\times ${br(b[i])}`).join(' + ');
const grid = (defs, arrows, more = {}) => ({ type: 'vectors', essential: true, defs, arrows, ...more });
/** The window that holds the points, with a square to spare. */
const around = (...pts) => ({ x: [Math.min(0, ...pts.map(p => p[0])) - 1, Math.max(0, ...pts.map(p => p[0])) + 1], y: [Math.min(0, ...pts.map(p => p[1])) - 1, Math.max(0, ...pts.map(p => p[1])) + 1], xStep: 1, yStep: 1 });
const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [6, 8, 10], [8, 6, 10]];
const BOX = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15]];

// ── Notation ────────────────────────────────────────────────────────────────────
export const NOTATION = {
    Easy: [
        function between(rng) {
            const k = size(rng), A = vec(rng, k, 6), B = vec(rng, k, 6), d = minus(B, A);
            return d.some(x => !x) ? null : { clue: `$A$ is the point ${point(A)} and $B$ is the point ${point(B)}. Write the vector from $A$ to $B$ in component form.`, ...tex(ij(d)), worked: `Take the coordinates of $A$ from those of $B$: $${d.map((x, i) => `${B[i]} - ${br(A[i])} = ${x}`).join('$, $')}$` };
        },
        function magnitude(rng) {
            const k = size(rng), v = rng() < 0.5 ? (k === 2 ? rc(rng, TRIPLES).slice(0, 2) : rc(rng, BOX).slice(0, 3)).map(x => x * rc(rng, [1, -1])) : vec(rng, k, 6);
            return { clue: `Find the magnitude of $${u('a')} = ${ij(v)}$.`, ...tex(mag(v)), worked: `$|${u('a')}| = \\sqrt{${sumSq(v)}} = ${mag(v)}$` };
        },
        function readGrid(rng) {
            const v = vec(rng, 2, 5);
            return { clue: `Write the vector $${u('a')}$ in the form $x${u('i')} + y${u('j')}$.`, ...tex(ij(v)), worked: `It goes $${Math.abs(v[0])}$ ${v[0] > 0 ? 'right' : 'left'} and $${Math.abs(v[1])}$ ${v[1] > 0 ? 'up' : 'down'}, so its components are $${v[0]}$ and $${v[1]}$`, diagram: grid({ a: v }, [{ v: 'a', label: 'a' }], around(v)) };
        },
        function planes(rng) {
            const [p, e, c] = rcFresh(rng, [['xy', 'z = 0', 'z'], ['xz', 'y = 0', 'y'], ['yz', 'x = 0', 'x']], 'ext12 planes');
            return { clue: `What is the equation of the $${p}$-plane in three dimensions?`, ...tex(e), worked: `Every point in it has a $${c}$-coordinate of $0$` };
        },
        function midpoint3(rng) {
            const k = size(rng), M = vec(rng, k, 5), d = vec(rng, k, 4), A = minus(M, d), B = plus(M, d);
            return [...A, ...B].some(x => !x) ? null : { clue: `Find the midpoint of the interval from ${point(A)} to ${point(B)}.`, answer: `(${M.join(',')})`, answerDisplay: point(M), worked: `Average each pair of coordinates: $${M.map((m, i) => `\\frac{${A[i]} + ${br(B[i])}}{2} = ${m}`).join('$, $')}$` };
        },
        function distance3(rng) {
            const [a, b, c, r] = rc(rng, BOX), A = vec(rng, 3, 5), B = plus(A, shuffled(rng, [a, b, c]).map(x => x * rc(rng, [1, -1]))), d = minus(B, A);
            return { clue: `How far apart are the points ${point(A)} and ${point(B)}?`, ...amount(r), worked: `The differences are $${d.join('$, $')}$: $\\sqrt{${sumSq(d)}} = ${r}$` };
        },
        function equalVectors(rng) {
            const v = vec(rng, 2, 8);
            return { clue: `$x${u('i')} + ${coef(Math.abs(v[1]), u('j'))} = ${v[0]}${u('i')} + y${u('j')}$. Find $x$ and $y$.`.replace(/(= -?)1(?=\\utilde)/, '$1'), ...say(`$x = ${v[0]}$, $y = ${Math.abs(v[1])}$`), worked: `Equal vectors have equal components. Beside $${u('i')}$: $x = ${v[0]}$. Beside $${u('j')}$: $y = ${Math.abs(v[1])}$` };
        },
    ],
    Medium: [
        function unitVector(rng) {
            const k = size(rng), t = k === 2 ? rc(rng, TRIPLES) : rc(rng, BOX), r = t.at(-1), v = t.slice(0, k).map(x => x * rc(rng, [1, -1]));
            return v.some(x => gcd(x, r) === r) ? null : { clue: `Find the unit vector in the direction of $${u('a')} = ${ij(v)}$.`, ...tex(`\\frac{1}{${r}}(${ij(v)})`), worked: `$|${u('a')}| = \\sqrt{${sumSq(v)}} = ${r}$. The unit vector is $\\frac{1}{${r}}$ of it` };
        },
        function bearingComponents(rng) {
            const r = ri(rng, 4, 20), d = rc(rng, [30, 45, 60]), [cx, sy] = { 30: [[r, 3], [r, 1]], 45: [[r, 2], [r, 2]], 60: [[r, 1], [r, 3]] }[d], half = ([m, n]) => (/frac|^\d+$/.test(ratio(m, 2)) && n === 1 ? ratio(m, 2) : over(coef(m / gcd(m, 2), `\\sqrt{${n}}`), 2 / gcd(m, 2)));
            return { clue: `A vector has magnitude $${r}$ and makes an angle of $${d}^\\circ$ with the positive $x$-axis, measured anticlockwise. Write it in component form with exact values.`, ...tex(`${half(cx)}${u('i')} + ${half(sy)}${u('j')}`), worked: `$x = ${r}\\cos ${d}^\\circ = ${half(cx)}$ and $y = ${r}\\sin ${d}^\\circ = ${half(sy)}$` };
        },
        function directionAngle(rng) {
            const v = vec(rng, 2, 9), t = (Math.atan2(v[1], v[0]) * 180 / Math.PI + 360) % 360, a = Math.atan(Math.abs(v[1] / v[0])) * 180 / Math.PI, A = angleAnswer(t);
            return !clearAngle(t) || !clearAngle(a) || Math.abs(v[0]) === Math.abs(v[1]) ? null : { clue: `Find the angle that $${u('a')} = ${ij(v)}$ makes with the positive $x$-axis, measured anticlockwise, to the nearest degree.`, ...A.out, worked: `The related angle is $\\tan^{-1}${ratio(Math.abs(v[1]), Math.abs(v[0])).replace(/^(\d+)$/, ' $1')} \\approx ${Math.round(a)}^\\circ$. The vector points into the ${v[0] > 0 ? (v[1] > 0 ? 'first' : 'fourth') : v[1] > 0 ? 'second' : 'third'} quadrant, so the angle is about $${degTex(A.v)}$` };
        },
        function missingVertex(rng) {
            const A = vec(rng, 2, 5), p = vec(rng, 2, 4), q = vec(rng, 2, 4), B = plus(A, p), C = plus(B, q), D = plus(A, q);
            return parallel(p, q) ? null : { clue: `$ABCD$ is a parallelogram with $A${point(A).slice(1)}, $B${point(B).slice(1)} and $C${point(C).slice(1)}. Use vectors to find $D$.`, answer: `(${D.join(',')})`, answerDisplay: point(D), worked: `The vector from $A$ to $D$ equals the vector from $B$ to $C$, which is $${ij(q)}$. Add it to $A$: $${A[0]} + ${br(q[0])} = ${D[0]}$ and $${A[1]} + ${br(q[1])} = ${D[1]}$` };
        },
        function findComponent(rng) {
            const [x, y, r] = rc(rng, TRIPLES);
            return { clue: `$${u('a')} = ${x}${u('i')} + y${u('j')}$ has magnitude $${r}$. Find the possible values of $y$.`, ...tex(`y = \\pm ${y}`), worked: `$${x}^2 + y^2 = ${r}^2$, so $y^2 = ${r * r} - ${x * x} = ${y * y}$ and $y = \\pm ${y}$` };
        },
        function scaledToLength(rng) {
            const [x, y, r] = rc(rng, TRIPLES.slice(0, 5)), k = ri(rng, 2, 5), s = rc(rng, [1, -1]), v = [x, s * y];
            return { clue: `Find the vector of magnitude $${k * r}$ in the same direction as $${ij(v)}$.`, ...tex(ij(times(k, v))), worked: `$|${ij(v)}| = ${r}$, and $${k * r} \\div ${r} = ${k}$. Multiply each component by $${k}$: $${v.map(x => `${k} \\times ${br(x)} = ${k * x}`).join('$, $')}$` };
        },
    ],
    Hard: [
        function unitUnknown(rng) {
            const [x, y, z, r] = rc(rng, BOX.slice(0, 6));
            return { clue: `$\\frac{1}{${r}}(${x}${u('i')} - ${y}${u('j')} + k${u('k')})$ is a unit vector and $k > 0$. Find $k$.`.replace('(1\\', '(\\'), ...tex(`k = ${z}`), worked: `The bracket must have magnitude $${r}$\n$${x * x} + ${y * y} + k^2 = ${r * r}$, so $k^2 = ${z * z}$\n$k$ is positive, so $k = ${z}$` };
        },
        function isoscelesTriangle(rng) {
            const A = vec(rng, 3, 4), p = vec(rng, 3, 4), q = shuffled(rng, p).map(x => x * rc(rng, [1, -1])), B = plus(A, p), C = plus(A, q), d = minus(C, B);
            return sq(d) === 0 || parallel(p, q) || sq(d) === sq(p) ? null : { clue: `Show that the triangle with corners $A${point(A).slice(1)}, $B${point(B).slice(1)} and $C${point(C).slice(1)} is isosceles.`, ...say(`$AB = AC = ${mag(p)}$`), worked: `From $A$ to $B$: $${ij(p)}$, with length $\\sqrt{${sq(p)}}$\nFrom $A$ to $C$: $${ij(q)}$, with length $\\sqrt{${sq(q)}}$\nTwo sides are $${mag(p)}$, so it is isosceles` };
        },
        function dividePoint(rng) {
            const m = ri(rng, 1, 3), n = ri(rng, 1, 3), A = vec(rng, size(rng), 5), s = vec(rng, A.length, 2), B = plus(A, times(m + n, s)), P = plus(A, times(m, s));
            return m === n ? null : { clue: `$P$ lies on $AB$ with $AP : PB = ${m} : ${n}$, where $A$ is ${point(A)} and $B$ is ${point(B)}. Use vectors to find $P$.`, answer: `(${P.join(',')})`, answerDisplay: point(P), worked: `From $A$ to $B$: $${ij(times(m + n, s))}$\n$AP$ is $\\frac{${m}}{${m + n}}$ of it: $${ij(times(m, s))}$\nAdd this to the coordinates of $A$: $(${P.join(', ')})$` };
        },
        function pointOnAxis(rng) {
            const a = signed(rng, 1, 6), c = ri(rng, 1, 6), b = signed(rng, 1, 6), d = ri(rng, 1, 6);   // (a, c) and (b, d): equidistant from (0, t) on the y-axis
            const n = b * b + d * d - a * a - c * c, t = n / (2 * (d - c));
            return c === d || !Number.isInteger(t) || !t ? null : { clue: `$A$ is ${point([a, c])} and $B$ is ${point([b, d])}. Find the point $P$ on the $y$-axis so that the vectors from $P$ to $A$ and from $P$ to $B$ have equal magnitudes.`, answer: `(0,${t})`, answerDisplay: `$(0, ${t})$`, worked: `Let $P$ be $(0, t)$: $${br(a)}^2 + (${c} - t)^2 = ${br(b)}^2 + (${d} - t)^2$\n$${a * a + c * c} - ${2 * c}t = ${b * b + d * d} - ${2 * d}t$\n$${coef(2 * (d - c), 't')} = ${n}$, so $t = ${t}$` };
        },
        function squareCorner(rng) {
            const A = vec(rng, 2, 4), p = vec(rng, 2, 4), q = [-p[1], p[0]], B = plus(A, p), C = plus(B, q), D = plus(A, q);
            return { clue: `$A${point(A).slice(1)} and $B${point(B).slice(1)} are two corners of the square $ABCD$, labelled anticlockwise. Find $C$ and $D$.`, ...say(`$C${point(C).slice(1)}, $D${point(D).slice(1)}`), worked: `From $A$ to $B$ is $${ij(p)}$. Turn it $90^\\circ$ anticlockwise: $${ij(q)}$\nAdd this to $A$: $D${point(D).slice(1)}\nAdd it to $B$: $C${point(C).slice(1)}` };
        },
    ],
};

// ── Adding, subtracting and scaling ─────────────────────────────────────────────
export const COMBINE = {
    Easy: [
        function addSub(rng) {
            const k = size(rng), a = vec(rng, k, 8), b = vec(rng, k, 8), s = rc(rng, [1, -1]), r = plus(a, times(s, b));
            return r.every(x => !x) ? null : { clue: `$${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$. Find $${u('a')} ${s > 0 ? '+' : '-'} ${u('b')}$.`, ...tex(ij(r)), worked: `${s > 0 ? 'Add' : 'Subtract'} the components: $${r.map((x, i) => `${a[i]} ${s > 0 ? '+' : '-'} ${br(b[i])} = ${x}`).join('$, $')}$` };
        },
        function scale(rng) {
            const v = vec(rng, size(rng), 7), m = rc(rng, [2, 3, 4, 5, -2, -3]);
            return { clue: `$${u('a')} = ${ij(v)}$. Find $${m}${u('a')}$.`, ...tex(ij(times(m, v))), worked: `Multiply each component by $${m}$: $${v.map(x => `${m} \\times ${br(x)} = ${m * x}`).join('$, $')}$` };
        },
        function isParallel(rng) {
            const k = size(rng), b = vec(rng, k, 4), m = rc(rng, [2, 3, -2, -3]), ok = rng() < 0.5, a = times(m, b); if (!ok) a[ri(rng, 0, k - 1)] += rc(rng, [1, -1]);
            return a.some(x => !x) || (!ok && parallel(a, b)) ? null : { clue: `Are $${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$ parallel?`, ...say(ok ? 'Yes' : 'No'), worked: ok ? `$${u('a')} = ${m}${u('b')}$, so they are parallel${m < 0 ? ', in opposite directions' : ''}` : `The components are not all in the same ratio: $${a.map((x, i) => ratio(x, b[i])).join('$, $')}$` };
        },
        function fromPicture(rng) {
            const a = [ri(rng, 2, 4), ri(rng, -1, 1)], b = [ri(rng, -1, 1), ri(rng, 2, 4)], [t, v] = rcFresh(rng, [['a + b', `${u('a')} + ${u('b')}`], ['a - b', `${u('a')} - ${u('b')}`], ['b - a', `${u('b')} - ${u('a')}`]], 'ext12 pic'), c = t === 'a + b' ? { v: 'a + b', label: 'c' } : t === 'a - b' ? { v: 'a - b', from: 'b', label: 'c' } : { v: 'b - a', from: 'a', label: 'c' };
            return { clue: `Write $${u('c')}$ in terms of $${u('a')}$ and $${u('b')}$.`, ...tex(v), worked: t === 'a + b' ? `$${u('c')}$ is the diagonal of the parallelogram that starts where both vectors start, so it is their sum` : `$${u('c')}$ goes from the end of $${t === 'a - b' ? u('b') : u('a')}$ to the end of $${t === 'a - b' ? u('a') : u('b')}$, so it is $${v}$`, diagram: grid({ a, b }, [{ v: 'a', label: 'a' }, { v: 'b', label: 'b' }, { ...c, color: 'm' }], t === 'a + b' ? { shapes: [['O', 'a', 'a + b', 'b']] } : {}) };
        },
        function headToTail(rng) {
            const [q, a, w] = rcFresh(rng, [['$A$ to $B$, then $B$ to $C$', 'The vector from $A$ to $C$', 'The end of the first is the start of the second'], ['$P$ to $Q$, then $Q$ to $P$', 'The zero vector', 'The journey ends where it began'], ['$A$ to $B$, $B$ to $C$, then $C$ to $D$', 'The vector from $A$ to $D$', 'Each vector starts where the last one ended'], ['$X$ to $Y$, less the vector from $X$ to $Z$', 'The vector from $Z$ to $Y$', 'Taking away $X$ to $Z$ is the same as going from $Z$ to $X$ first']], 'ext12 headtail');
            return { clue: `Which single vector equals this sum of vectors: ${q}?`, ...say(a), worked: w };
        },
    ],
    Medium: [
        function combination(rng) {
            const k = size(rng), a = vec(rng, k, 5), b = vec(rng, k, 5), m = ri(rng, 2, 4), n = signed(rng, 2, 4), r = plus(times(m, a), times(n, b));
            return r.some(x => !x) ? null : { clue: `$${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$. Find $${m}${u('a')} ${n < 0 ? '-' : '+'} ${Math.abs(n)}${u('b')}$.`, ...tex(ij(r)), worked: `$${m}${u('a')} = ${ij(times(m, a))}$ and $${Math.abs(n)}${u('b')} = ${ij(times(Math.abs(n), b))}$. ${n < 0 ? 'Subtract' : 'Add'}: $${ij(r)}$` };
        },
        function magOfSum(rng) {
            const k = size(rng), a = vec(rng, k, 5), b = vec(rng, k, 5), s = rc(rng, [1, -1]), r = plus(a, times(s, b));
            return r.some(x => !x) ? null : { clue: `$${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$. Find the exact value of $|${u('a')} ${s > 0 ? '+' : '-'} ${u('b')}|$.`, ...tex(mag(r)), worked: `$${u('a')} ${s > 0 ? '+' : '-'} ${u('b')} = ${ij(r)}$, and its magnitude is $\\sqrt{${sumSq(r)}} = ${mag(r)}$` };
        },
        function parallelUnknown(rng) {
            const a = vec(rng, 2, 4), m = rc(rng, [2, 3, 4, -2, -3]), b = times(m, a);
            return Math.abs(a[0]) < 2 ? null : { clue: `$${ij(a)}$ and $${b[0]}${u('i')} + p${u('j')}$ are parallel. Find $p$.`, ...tex(`p = ${b[1]}`), worked: `The first components give the multiple: $${b[0]} \\div ${br(a[0])} = ${m}$. So $p = ${m} \\times ${br(a[1])} = ${b[1]}$` };
        },
        function collinear(rng) {
            const A = vec(rng, size(rng), 4), s = vec(rng, A.length, 3), m = ri(rng, 2, 3), ok = rng() < 0.5, q = times(m, s); if (!ok) q[0] += 1;
            const B = plus(A, s), C = plus(A, q);
            return q.some(x => !x) || (!ok && parallel(q, s)) ? null : { clue: `Use vectors to decide whether $A${point(A).slice(1)}, $B${point(B).slice(1)} and $C${point(C).slice(1)} lie on one straight line.`, ...say(ok ? 'Yes' : 'No'), worked: `From $A$ to $B$: $${ij(s)}$. From $A$ to $C$: $${ij(q)}$. ${ok ? `The second is $${m}$ times the first, so the points are in line` : 'Neither is a multiple of the other, so they are not in line'}` };
        },
        function solveVector(rng) {
            const m = ri(rng, 2, 4), x = vec(rng, 2, 4), b = vec(rng, 2, 6), r = plus(times(m, x), b);
            return r.some(v => !v) ? null : { clue: `Solve $${m}${u('x')} + ${ij(b).startsWith('-') ? `(${ij(b)})` : ij(b)} = ${ij(r)}$ for the vector $${u('x')}$.`, ...tex(ij(x)), worked: `$${m}${u('x')} = ${ij(times(m, x))}$ after subtracting. Divide by $${m}$: $${x.map(v => `${m * v} \\div ${m} = ${v}`).join('$, $')}$` };
        },
    ],
    Hard: [
        function asCombination(rng) {
            const a = vec(rng, 2, 3), b = vec(rng, 2, 3), m = signed(rng, 1, 4), n = signed(rng, 1, 4), c = plus(times(m, a), times(n, b)), D = a[0] * b[1] - a[1] * b[0];
            return !D || c.some(x => !x) ? null : { clue: `$${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$. Find $m$ and $n$ so that $${ij(c)} = m${u('a')} + n${u('b')}$.`, ...say(`$m = ${m}$, $n = ${n}$`), worked: `Match the $${u('i')}$ components: $${join(coef(a[0], 'm'), coef(b[0], 'n'))} = ${c[0]}$\nMatch the $${u('j')}$ components: $${join(coef(a[1], 'm'), coef(b[1], 'n'))} = ${c[1]}$\nSolve together: $m = ${m}$ and $n = ${n}$` };
        },
        function midpointsProof(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext12 mid proof');
            return [{ clue: `$OAB$ is a triangle, with $${u('a')}$ from $O$ to $A$ and $${u('b')}$ from $O$ to $B$. $M$ and $N$ are the midpoints of $OA$ and $OB$. Prove that $MN$ is parallel to $AB$ and half its length.`, ...say('Proof in the working'), worked: `From $M$ to $N$: $\\frac{1}{2}${u('b')} - \\frac{1}{2}${u('a')}$\nFrom $A$ to $B$: $${u('b')} - ${u('a')}$\nThe first is $\\frac{1}{2}$ of the second, so $MN$ is parallel to $AB$ and half as long` },
                { clue: `$OACB$ is a parallelogram, with $${u('a')}$ from $O$ to $A$ and $${u('b')}$ from $O$ to $B$. Use vectors to prove that its diagonals bisect each other.`, ...say('Proof in the working'), worked: `The midpoint of $OC$ has position vector $\\frac{1}{2}(${u('a')} + ${u('b')})$\nThe midpoint of $AB$ has position vector $${u('a')} + \\frac{1}{2}(${u('b')} - ${u('a')}) = \\frac{1}{2}(${u('a')} + ${u('b')})$\nThese are the same point, so each diagonal cuts the other in half` },
                { clue: `$A$ and $B$ have position vectors $${u('a')}$ and $${u('b')}$. $P$ lies on $AB$ with $AP : PB = 2 : 1$. Show that $P$ has position vector $\\frac{1}{3}(${u('a')} + 2${u('b')})$.`, ...say('Proof in the working'), worked: `From $A$ to $B$: $${u('b')} - ${u('a')}$, and $AP$ is $\\frac{2}{3}$ of this\nFrom $O$ to $P$: $${u('a')} + \\frac{2}{3}(${u('b')} - ${u('a')})$\nCollect terms: $\\frac{1}{3}${u('a')} + \\frac{2}{3}${u('b')}$, which is the result` }][k];
        },
        function crossCurrent(rng) {
            const [x, y, r] = rc(rng, TRIPLES.slice(0, 5)), w = 10 * ri(rng, 2, 12), d = round(x * w / y, 4);
            return !Number.isInteger(d * 2) ? null : { clue: `A boat heads straight across a river at $${y}$ m/s while the current flows at $${x}$ m/s along the bank. The river is $${w}$ m wide. Find the boat's actual speed, and how far along the bank it lands.`, ...say(`$${r}$ m/s, $${d}$ m`), worked: `The two velocities are perpendicular: $\\sqrt{${y}^2 + ${x}^2} = ${r}$\nTime to cross: $${w} \\div ${y} ${eq(w / y, round(w / y, 2))} ${round(w / y, 2)}$ s\nDistance along the bank: $${x} \\times \\frac{${w}}{${y}} = ${d}$` };
        },
        function crosswind(rng) {
            const v = 50 * ri(rng, 4, 12), w = 10 * ri(rng, 3, 9), a = Math.asin(w / v) * 180 / Math.PI, g = Math.sqrt(v * v - w * w), A = angleAnswer(a);
            return !clearAngle(a) || onEdge(g, 0) ? null : { clue: `A plane flies at $${v}$ km/h in still air. A wind blows from the west at $${w}$ km/h. How many degrees west of north must the pilot steer to travel due north, and what is the speed over the ground? Answer to the nearest whole number.`, ...say(`$${degTex(A.v)}$, $${shown(g, 0)}$ km/h`), worked: `The plane's westward part must cancel the wind: $${v}\\sin\\theta = ${w}$\n$\\sin\\theta = ${ratio(w, v)}$, so $\\theta \\approx ${degTex(A.v)}$\nGround speed: $\\sqrt{${v}^2 - ${w}^2} ${eq(g, round(g, 0))} ${shown(g, 0)}$` };
        },
        function relativeVelocity(rng) {
            const a = vec(rng, 2, 9), b = vec(rng, 2, 9), r = minus(a, b);
            return r.some(x => !x) ? null : { clue: `Ship $A$ has velocity $(${ij(a)})$ km/h and ship $B$ has velocity $(${ij(b)})$ km/h. Find the velocity of $A$ relative to $B$, and its exact size.`, ...say(`$(${ij(r)})$ km/h, $${mag(r)}$ km/h`), worked: `The velocity of $A$ relative to $B$ is the velocity of $A$ less that of $B$\n$${r.map((x, i) => `${a[i]} - ${br(b[i])} = ${x}`).join('$ and $')}$\n$\\sqrt{${sumSq(r)}} = ${mag(r)}$` };
        },
    ],
};

// ── Scalar product and projections ──────────────────────────────────────────────
export const DOT = {
    Easy: [
        function dotComponents(rng) {
            const k = size(rng), a = vec(rng, k, 6), b = vec(rng, k, 6), d = dotOf(a, b);
            return { clue: `$${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$. Find $${u('a')} \\cdot ${u('b')}$.`, ...amount(d), worked: `Multiply matching components and add: $${dots(a, b)} = ${d}$` };
        },
        function dotFromAngle(rng) {
            const p = ri(rng, 2, 12), q = 2 * ri(rng, 1, 6), [t, c, k] = rc(rng, [[60, '\\frac{1}{2}', 0.5], [120, '\\left(-\\frac{1}{2}\\right)', -0.5], [90, '0', 0], [180, '(-1)', -1]]);
            return { clue: `$|${u('a')}| = ${p}$, $|${u('b')}| = ${q}$ and the angle between them is $${t}^\\circ$. Find $${u('a')} \\cdot ${u('b')}$.`, ...amount(p * q * k || 0), worked: `$|${u('a')}||${u('b')}|\\cos\\theta$ is $${p} \\times ${q} \\times ${c} = ${p * q * k || 0}$` };
        },
        function perpendicularTest(rng) {
            const k = size(rng), a = vec(rng, k, 5), ok = rng() < 0.5, b = k === 2 ? [a[1], -a[0]] : vec(rng, 3, 4); if (k === 2 && !ok) b[0] += 1;
            const d = dotOf(a, b);
            return b.some(x => !x) || (k === 3 && ok !== (d === 0)) || (!ok && !d) ? null : { clue: `Are $${ij(a)}$ and $${ij(b)}$ perpendicular?`, ...say(ok ? 'Yes' : 'No'), worked: `The scalar product is $${dots(a, b)} = ${d}$. ${ok ? 'It is $0$, so they are perpendicular' : 'It is not $0$, so they are not'}` };
        },
        function selfDot(rng) {
            const v = vec(rng, size(rng), 7), m = ri(rng, 2, 15), g = rng() < 0.5;
            return g ? { clue: `$|${u('a')}| = ${m}$. What is $${u('a')} \\cdot ${u('a')}$?`, ...amount(m * m), worked: `A vector's scalar product with itself is the square of its magnitude: $${m}^2 = ${m * m}$` } : { clue: `Find $${u('v')} \\cdot ${u('v')}$ if $${u('v')} = ${ij(v)}$.`, ...amount(sq(v)), worked: `$${sumSq(v)} = ${sq(v)}$, which is also $|${u('v')}|^2$` };
        },
        function signOfDot(rng) {
            const a = vec(rng, 2, 6), b = vec(rng, 2, 6), d = dotOf(a, b);
            return parallel(a, b) ? null : { clue: `Is the angle between $${ij(a)}$ and $${ij(b)}$ acute, right or obtuse?`, ...say(d > 0 ? 'Acute' : d < 0 ? 'Obtuse' : 'Right'), worked: `The scalar product is $${dots(a, b)} = ${d}$. ${d > 0 ? 'A positive value means that the cosine is positive' : d < 0 ? 'A negative value means that the cosine is negative' : 'A value of $0$ means a right angle'}` };
        },
        function unitDots(rng) {
            const [t, v] = rcFresh(rng, [[['i', 'i'], 1], [['i', 'j'], 0], [['j', 'k'], 0], [['k', 'k'], 1]], 'ext12 unit dots');
            return { clue: `What is $${u(t[0])} \\cdot ${u(t[1])}$?`, ...amount(v), worked: v ? 'A unit vector has magnitude $1$, and the angle with itself is $0^\\circ$: $1 \\times 1 \\times 1 = 1$' : 'They are perpendicular, and $\\cos 90^\\circ = 0$' };
        },
    ],
    Medium: [
        function angleBetweenV(rng) {
            const k = size(rng), a = vec(rng, k, 5), b = vec(rng, k, 5), d = dotOf(a, b), t = angleBetween(a, b), A = angleAnswer(t);
            return !clearAngle(t) || !d || parallel(a, b) ? null : { clue: `Find the angle between $${u('a')} = ${ij(a)}$ and $${u('b')} = ${ij(b)}$, to the nearest degree.`, ...A.out, worked: `$${u('a')} \\cdot ${u('b')} = ${d}$, $|${u('a')}| = ${mag(a)}$ and $|${u('b')}| = ${mag(b)}$\n$\\cos\\theta = \\frac{${d}}{\\sqrt{${sq(a)}} \\times \\sqrt{${sq(b)}}}$, so $\\theta \\approx ${degTex(A.v)}$` };
        },
        function perpUnknown(rng) {
            const k = size(rng), a = vec(rng, k, 5), b = vec(rng, k, 6), p = b[0], rest = dotOf(a.slice(1), b.slice(1));
            return dotOf(a, b) !== 0 || Math.abs(a[0]) < 2 ? null : { clue: `$${ij(a)}$ and $${join(`p${u('i')}`, b.slice(1).map((x, i) => coef(x, u(UNIT[i + 1]))))}$ are perpendicular. Find $p$.`, ...tex(`p = ${p}`), worked: `The scalar product is $0$: $${coef(a[0], 'p')} ${rest < 0 ? '-' : '+'} ${Math.abs(rest)} = 0$, so $p = ${p}$` };
        },
        function projectionV(rng) {
            const b = vec(rng, size(rng), 3), a = vec(rng, b.length, 6), d = dotOf(a, b), n = sq(b), g = gcd(d, n), v = times(d / g, b);
            return !d || n > 30 ? null : { clue: `Find the projection of $${u('a')} = ${ij(a)}$ onto $${u('b')} = ${ij(b)}$.`, ...tex(n === g ? ij(v) : Math.abs(d / g) === 1 ? `${d < 0 ? '-' : ''}\\frac{1}{${n / g}}(${ij(b)})` : `${ratio(d, n)}(${ij(b)})`), worked: `$${u('a')} \\cdot ${u('b')} = ${d}$ and $|${u('b')}|^2 = ${n}$\nThe projection is $${ratio(d, n)}${u('b')}$${n === g ? `, which is $${ij(v)}$` : ''}`.replace(/\$1\\utilde/, '$\\utilde').replace(/\$-1\\utilde/, '$-\\utilde') };
        },
        function lengthFromDots(rng) {
            const p = ri(rng, 2, 6), q = ri(rng, 2, 6), d = signed(rng, 1, p * q - 1), s = rc(rng, [1, -1]), n = p * p + q * q + 2 * s * d;
            return { clue: `$|${u('a')}| = ${p}$, $|${u('b')}| = ${q}$ and $${u('a')} \\cdot ${u('b')} = ${d}$. Find the exact value of $|${u('a')} ${s > 0 ? '+' : '-'} ${u('b')}|$.`, ...tex(surd(1, n)), worked: `Expand $(${u('a')} ${s > 0 ? '+' : '-'} ${u('b')}) \\cdot (${u('a')} ${s > 0 ? '+' : '-'} ${u('b')})$: $${p * p} ${s > 0 ? '+' : '-'} 2 \\times ${br(d)} + ${q * q} = ${n}$. The magnitude is $${surd(1, n)}$` };
        },
        function triangleAngle(rng) {
            const A = vec(rng, 2, 4), p = vec(rng, 2, 5), q = vec(rng, 2, 5), B = plus(A, p), C = plus(A, q), d = dotOf(p, q), t = angleBetween(p, q), T = angleAnswer(t);
            return !clearAngle(t) || !d || parallel(p, q) ? null : { clue: `Triangle $ABC$ has corners $A${point(A).slice(1)}, $B${point(B).slice(1)} and $C${point(C).slice(1)}. Use a scalar product to find $\\angle BAC$, to the nearest degree.`, ...T.out, worked: `From $A$: $${ij(p)}$ to $B$ and $${ij(q)}$ to $C$. Their scalar product is $${d}$\n$\\cos A = \\frac{${d}}{\\sqrt{${sq(p)}} \\times \\sqrt{${sq(q)}}}$, so $A \\approx ${degTex(T.v)}$` };
        },
        function scalarWork(rng) {
            const F = vec(rng, 2, 9), s = vec(rng, 2, 9), w = dotOf(F, s);
            return !w ? null : { clue: `A force of $(${ij(F)})$ N moves an object through $(${ij(s)})$ m. The work done is the scalar product of the two. Find it, in joules.`, ...amount(w, ' J'), worked: `$${dots(F, s)} = ${w}$` };
        },
    ],
    Hard: [
        function perpendicularPart(rng) {
            const b = vec(rng, 2, 3), m = signed(rng, 1, 3), c = signed(rng, 1, 3), p = times(m, b), q = times(c, [-b[1], b[0]]), a = plus(p, q);
            return a.some(x => !x) || sq(b) === 2 && Math.abs(m) === Math.abs(c) ? null : { clue: `Write $${u('a')} = ${ij(a)}$ as the sum of a vector parallel to $${u('b')} = ${ij(b)}$ and a vector perpendicular to $${u('b')}$.`, ...tex(`(${ij(p)}) + (${ij(q)})`), worked: `$${u('a')} \\cdot ${u('b')} = ${dotOf(a, b)}$ and $|${u('b')}|^2 = ${sq(b)}$, so the projection is $${m === 1 ? '' : m === -1 ? '-' : m}${u('b')} = ${ij(p)}$\nTake it from $${u('a')}$: $${ij(q)}$\nCheck: $${dots(q, b)} = 0$` };
        },
        function shortestDistance(rng) {
            const [x, y, r] = rc(rng, TRIPLES.slice(0, 5)), b = [x, y], P = vec(rng, 2, 9), cr = Math.abs(P[0] * y - P[1] * x), d = dotOf(P, b);
            return !cr || !d ? null : { clue: `A line passes through the origin in the direction $${ij(b)}$. Use a projection to find the shortest distance from $P${point(P).slice(1)} to the line.`, ...tex(ratio(cr, r)), worked: `The position vector of $P$ has a projection of length $\\frac{${Math.abs(d)}}{${r}}$ on the line, and $OP^2 = ${sq(P)}$\nBy Pythagoras, distance squared is $${sq(P)} - \\frac{${d * d}}{${r * r}} = ${ratio(cr * cr, r * r)}$\nThe distance is $${ratio(cr, r)}$` };
        },
        function proveThales(rng) {
            const k = rcFresh(rng, [0, 1, 2, 3], 'ext12 dot proof');
            return [{ clue: `$|${u('a')} + ${u('b')}| = |${u('a')} - ${u('b')}|$ for two non-zero vectors. Prove that they are perpendicular.`, ...say('Proof in the working'), worked: `Square both sides: $|${u('a')}|^2 + 2${u('a')} \\cdot ${u('b')} + |${u('b')}|^2 = |${u('a')}|^2 - 2${u('a')} \\cdot ${u('b')} + |${u('b')}|^2$\nSo $4${u('a')} \\cdot ${u('b')} = 0$\nNeither vector is zero, so the angle between them is $90^\\circ$` },
                { clue: `A rhombus has sides $${u('a')}$ and $${u('b')}$ from one corner. Use the scalar product to prove that its diagonals are perpendicular.`, ...say('Proof in the working'), worked: `The diagonals are $${u('a')} + ${u('b')}$ and $${u('a')} - ${u('b')}$\n$(${u('a')} + ${u('b')}) \\cdot (${u('a')} - ${u('b')}) = |${u('a')}|^2 - |${u('b')}|^2$\nThe sides are equal, so this is $0$ and the diagonals are perpendicular` },
                { clue: `$AB$ is a diameter of a circle with centre $O$, and $C$ is on the circle. With $${u('a')}$ from $O$ to $A$ and $${u('c')}$ from $O$ to $C$, prove that $\\angle ACB = 90^\\circ$.`, ...say('Proof in the working'), worked: `From $C$ to $A$: $${u('a')} - ${u('c')}$. From $C$ to $B$: $-${u('a')} - ${u('c')}$\nTheir scalar product is $-|${u('a')}|^2 + |${u('c')}|^2$\nBoth are radii, so this is $0$ and the angle is $90^\\circ$` },
                { clue: `A triangle has $${u('a')}$ and $${u('b')}$ along two sides from one corner, with the angle $C$ between them. Use $(${u('a')} - ${u('b')}) \\cdot (${u('a')} - ${u('b')})$ to prove the cosine rule.`, ...say('Proof in the working'), worked: `The third side is $${u('a')} - ${u('b')}$, with length $c$\n$c^2 = |${u('a')}|^2 - 2${u('a')} \\cdot ${u('b')} + |${u('b')}|^2$\n$${u('a')} \\cdot ${u('b')} = ab\\cos C$, so $c^2 = a^2 + b^2 - 2ab\\cos C$` }][k];
        },
        function twoPerpendicular(rng) {
            const c = [signed(rng, 1, 4), signed(rng, 1, 4), rc(rng, [1, -1])], other = () => { const [p, q] = vec(rng, 2, 3); return [p, q, -c[2] * (p * c[0] + q * c[1])]; }, a = other(), b = other(), D = a[0] * b[1] - a[1] * b[0];
            return !a[2] || !b[2] || !D ? null : { clue: `$${join(`x${u('i')}`, `y${u('j')}`, coef(c[2], u('k')))}$ is perpendicular to both $${ij(a)}$ and $${ij(b)}$. Find $x$ and $y$.`, ...say(`$x = ${c[0]}$, $y = ${c[1]}$`), worked: `First vector: $${join(coef(a[0], 'x'), coef(a[1], 'y'), a[2] * c[2])} = 0$\nSecond vector: $${join(coef(b[0], 'x'), coef(b[1], 'y'), b[2] * c[2])} = 0$\nSolve together: $x = ${c[0]}$ and $y = ${c[1]}$` };
        },
        function rightTriangle(rng) {
            const A = vec(rng, 3, 3), p = vec(rng, 3, 4), q = vec(rng, 3, 4), B = plus(A, p), C = plus(A, q), n = sq(p) * sq(q), [k, m] = root(n);
            const area = m === 1 ? ratio(k, 2) : k % 2 ? over(coef(k, `\\sqrt{${m}}`), 2) : coef(k / 2, `\\sqrt{${m}}`);
            return dotOf(p, q) !== 0 ? null : { clue: `Show that the triangle with corners $A${point(A).slice(1)}, $B${point(B).slice(1)} and $C${point(C).slice(1)} has a right angle at $A$, and find its exact area.`, ...tex(area), worked: `From $A$: $${ij(p)}$ and $${ij(q)}$\n$${dots(p, q)} = 0$, so the angle at $A$ is $90^\\circ$\nArea: $\\frac{1}{2} \\times \\sqrt{${sq(p)}} \\times \\sqrt{${sq(q)}} = \\frac{1}{2}\\sqrt{${n}}$, which is $${area}$` };
        },
    ],
};

// ── Motion and projectiles ──────────────────────────────────────────────────────
const P2 = (x, y) => join(/[+-]/.test(x.slice(1)) ? `(${x})${u('i')}` : `${x}${u('i')}`, /[+-]/.test(y.slice(1)) ? `(${y})${u('j')}` : `${y}${u('j')}`);
const flight = (rng) => { const g = 10, vx = 5 * ri(rng, 1, 8), vy = 10 * ri(rng, 1, 4); return { g, vx, vy, T: 2 * vy / g, H: vy * vy / (2 * g), R: vx * 2 * vy / g }; };
export const MOTION_V = {
    Easy: [
        function positionAt(rng) {
            const a = signed(rng, 1, 5), b = signed(rng, 1, 9), c = ri(rng, 1, 3), t = ri(rng, 1, 5), r = [a * t + b, c * t * t];
            return !r[0] ? null : { clue: `A particle has position $${u('r')}(t) = ${P2(poly([b, a], 't'), poly([0, 0, c], 't'))}$ metres. Find its position when $t = ${t}$.`, ...tex(ij(r)), worked: `Put $t = ${t}$ in each component: $${a} \\times ${t} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${r[0]}$ and $${c} \\times ${t}^2 = ${r[1]}$` };
        },
        function velocityOf(rng) {
            const x = [signed(rng, 1, 9), signed(rng, 1, 6), ri(rng, 1, 4)], y = [0, signed(rng, 1, 9), signed(rng, 1, 5)], d = (c) => poly([c[1], 2 * c[2]], 't');
            return { clue: `The position of a particle is $${u('r')}(t) = ${P2(poly(x, 't'), poly(y, 't'))}$. Find its velocity vector.`, ...tex(P2(d(x), d(y))), worked: `Differentiate each component: $${d(x)}$ and $${d(y)}$` };
        },
        function accelerationOf(rng) {
            const a = signed(rng, 1, 5), b = signed(rng, 1, 5), c = signed(rng, 1, 9), d = signed(rng, 1, 9);
            return { clue: `A particle has velocity $${u('v')}(t) = ${P2(poly([c, a], 't'), poly([d, b], 't'))}$. Find its acceleration vector.`, ...tex(ij([a, b])), worked: `Differentiate each component: $${a}$ and $${b}$. The acceleration is constant` };
        },
        function speedOf(rng) {
            const [x, y, r] = rc(rng, TRIPLES), s = [x * rc(rng, [1, -1]), y * rc(rng, [1, -1])];
            return { clue: `A particle has velocity $(${ij(s)})$ m/s. What is its speed?`, ...amount(r, ' m/s'), worked: `Speed is the magnitude of the velocity: $\\sqrt{${sumSq(s)}} = ${r}$` };
        },
        function launchParts(rng) {
            const v = 2 * ri(rng, 5, 30), d = rc(rng, [30, 60]), h = rng() < 0.5, exactHalf = h ? d === 60 : d === 30;
            return { clue: `A ball is launched at $${v}$ m/s at $${d}^\\circ$ above the horizontal. Find the exact ${h ? 'horizontal' : 'vertical'} component of its velocity.`, ...tex(exactHalf ? String(v / 2) : `${v / 2}\\sqrt{3}`), worked: `$${v}\\${h ? 'cos' : 'sin'} ${d}^\\circ = ${v} \\times ${exactHalf ? '\\frac{1}{2}' : '\\frac{\\sqrt{3}}{2}'}$, which is $${exactHalf ? v / 2 : `${v / 2}\\sqrt{3}`}$ m/s` };
        },
        function displacementV(rng) {
            const A = vec(rng, 2, 8), B = vec(rng, 2, 8), d = minus(B, A);
            return d.some(x => !x) ? null : { clue: `A drone moves from position $(${ij(A)})$ m to $(${ij(B)})$ m. Find its displacement and the exact distance between the two points.`, ...say(`$(${ij(d)})$ m, $${mag(d)}$ m`), worked: `$${d.map((x, i) => `${B[i]} - ${br(A[i])} = ${x}`).join('$ and $')}$. The distance is $\\sqrt{${sumSq(d)}} = ${mag(d)}$` };
        },
    ],
    Medium: [
        function cartesianPath(rng) {
            const a = signed(rng, 1, 5), m = ri(rng, 2, 5), b = signed(rng, 1, 6), circle = rng() < 0.4, r = ri(rng, 2, 9);
            return circle ? { clue: `A particle has position $${u('r')}(t) = ${r}\\cos t ${u('i')} + ${r}\\sin t ${u('j')}$. Find the Cartesian equation of its path, and describe it.`, ...say(`$x^2 + y^2 = ${r * r}$, a circle`), worked: `$x = ${r}\\cos t$ and $y = ${r}\\sin t$. Square and add: $x^2 + y^2 = ${r * r}$, a circle about the origin` } : { clue: `A particle has position $${u('r')}(t) = ${P2(poly([a, 1], 't'), poly([b, m], 't'))}$. Find the Cartesian equation of its path.`, ...tex(`y = ${poly([b - m * a, m])}`), worked: `$t = x ${a > 0 ? '-' : '+'} ${Math.abs(a)}$. Put this in $y = ${poly([b, m], 't')}$: $y = ${poly([b - m * a, m])}$` };
        },
        function flightTime(rng) {
            const F = flight(rng);
            return { clue: `A ball is launched from level ground with velocity $(${ij([F.vx, F.vy])})$ m/s. Take $g = 10$ m/s². Find how long it is in the air, and its range.`, ...say(`$${F.T}$ s, $${F.R}$ m`), worked: `$y = ${F.vy}t - 5t^2 = 0$ gives $5t(${F.vy / 5} - t) = 0$, so it lands at $t = ${F.T}$. Range: $${F.vx} \\times ${F.T} = ${F.R}$` };
        },
        function maxHeight(rng) {
            const F = flight(rng);
            return { clue: `A projectile leaves the ground with velocity $(${ij([F.vx, F.vy])})$ m/s, and $g = 10$ m/s². Find its greatest height and when it is reached.`, ...say(`$${F.H}$ m at $t = ${F.T / 2}$ s`), worked: `The vertical velocity $${F.vy} - 10t$ is $0$ at $t = ${F.T / 2}$. Then $y = ${F.vy} \\times ${F.T / 2} - 5 \\times ${F.T / 2}^2 = ${F.H}$` };
        },
        function integrateVelocity(rng) {
            const a = 2 * signed(rng, 1, 4), b = signed(rng, 1, 7), c = 2 * signed(rng, 1, 4), A = vec(rng, 2, 6);
            return { clue: `A particle has velocity $${u('v')}(t) = ${P2(poly([b, a], 't'), poly([0, c], 't'))}$ and starts at $${ij(A)}$. Find its position $${u('r')}(t)$.`, ...tex(P2(poly([A[0], b, a / 2], 't'), poly([A[1], 0, c / 2], 't'))), worked: `Integrate each component: $${poly([0, b, a / 2], 't')} + C$ and $${poly([0, 0, c / 2], 't')} + D$. At $t = 0$: $C = ${A[0]}$ and $D = ${A[1]}$` };
        },
        function resultantSpeed(rng) {
            const [x, y, r] = rc(rng, TRIPLES.slice(0, 5)), a = Math.atan(x / y) * 180 / Math.PI, A = angleAnswer(a);
            return !clearAngle(a) ? null : { clue: `A swimmer heads due north at $${y}$ km/h in a current flowing due east at $${x}$ km/h. Find the swimmer's actual speed, and the direction as an angle east of north, to the nearest degree.`, ...say(`$${r}$ km/h, $${degTex(A.v)}$`), worked: `$\\sqrt{${y}^2 + ${x}^2} = ${r}$. $\\tan\\theta = ${ratio(x, y)}$, so $\\theta \\approx ${degTex(A.v)}$`, diagram: grid({ a: [0, y], b: [x, 0] }, [{ v: 'a', label: `${y}` }, { v: 'b', from: 'a', label: `${x}` }, { v: 'a + b', label: '?', color: 'm' }], { north: true }) };
        },
        function projectilePathV(rng) {
            const p = rc(rng, [1, 2, 5, 10]), vy = 5 * ri(rng, 1, 8);
            return { clue: `A projectile has position $${u('r')}(t) = ${P2(coef(p, 't'), `${vy}t - 5t^2`)}$. Find the Cartesian equation of its path.`, ...tex(`y = ${join(coef([vy, p], 'x'), coef([-5, p * p], 'x^2'))}`), worked: p === 1 ? '$x = t$, so replace $t$ by $x$ in the vertical component' : `$t = \\frac{x}{${p}}$. Then $${vy}t = ${coef([vy, p], 'x')}$ and $5t^2 = ${coef([5, p * p], 'x^2')}$` };
        },
    ],
    Hard: [
        function fromCliff(rng) {
            const t = ri(rng, 2, 6), vy = 5 * ri(rng, 0, t - 1), h = 5 * t * t - vy * t, vx = 5 * ri(rng, 2, 8), w = Math.hypot(vx, 10 * t - vy);
            return onEdge(w, 1) || h < 10 ? null : { clue: `A stone is thrown from the top of a cliff $${h}$ m high with velocity $${vy ? `(${ij([vx, vy])})` : `${vx}${u('i')}`}$ m/s, and $g = 10$ m/s². Find when it hits the sea and its speed then, to one decimal place.`, ...say(`$${t}$ s, $${shown(w, 1)}$ m/s`), worked: `$${h} ${vy ? `+ ${vy}t ` : ''}- 5t^2 = 0$ gives $t^2 ${vy ? `- ${vy / 5 === 1 ? '' : vy / 5}t ` : ''}- ${h / 5} = 0$, so $t = ${t}$\nVertical velocity: $${vy} - 10 \\times ${t} = ${vy - 10 * t}$\nSpeed: $\\sqrt{${vx}^2 + ${br(vy - 10 * t)}^2} ${eq(w, round(w, 1))} ${shown(w, 1)}$` };
        },
        function deriveEquations(rng) {
            const v = 10 * ri(rng, 1, 6), d = rc(rng, [30, 60]), s = d === 30 ? [`${v / 2}\\sqrt{3}`, `${v / 2}`] : [`${v / 2}`, `${v / 2}\\sqrt{3}`];
            return { clue: `A projectile leaves the origin at $${v}$ m/s at $${d}^\\circ$ to the horizontal, with acceleration $-10${u('j')}$ m/s². Use integration to find its position vector.`, ...tex(`${s[0]}t${u('i')} + (${s[1]}t - 5t^2)${u('j')}`), worked: `Initial velocity: $${s[0]}${u('i')} + ${s[1]}${u('j')}$\nIntegrate the acceleration: $${u('v')}(t) = ${s[0]}${u('i')} + (${s[1]} - 10t)${u('j')}$\nIntegrate again, starting from the origin: the components are $${s[0]}t$ and $${s[1]}t - 5t^2$` };
        },
        function twoAngles(rng) {
            const v = rc(rng, [20, 30, 40, 50, 60]), m = v * v / 10, R = rc(rng, [0.3, 0.4, 0.6, 0.7, 0.8]) * m, a = Math.asin(R / m) * 90 / Math.PI;
            return !Number.isInteger(round(R, 6)) || !clearAngle(a) || !clearAngle(90 - a) ? null : { clue: `A projectile launched at $${v}$ m/s from level ground must land $${round(R, 6)}$ m away, and $g = 10$ m/s². The range is $\\frac{V^2\\sin 2\\theta}{g}$. Find both possible angles, to the nearest degree.`, ...say(`$${Math.round(a)}^\\circ$ and $${Math.round(90 - a)}^\\circ$`), worked: `$\\frac{${v}^2\\sin 2\\theta}{10} = ${round(R, 6)}$, so $\\sin 2\\theta = ${round(R / m, 4)}$\n$2\\theta \\approx ${shown(2 * a, 1)}^\\circ$ or $${shown(180 - 2 * a, 1)}^\\circ$\n$\\theta \\approx ${Math.round(a)}^\\circ$ or $${Math.round(90 - a)}^\\circ$` };
        },
        function clearsWall(rng) {
            const vx = 10 * ri(rng, 1, 3), vy = 10 * ri(rng, 2, 4), t = ri(rng, 1, 2 * vy / 10 - 1), d = vx * t, y = vy * t - 5 * t * t, w = y + rc(rng, [-4, -2, 2, 4]), ok = y > w;
            return w < 3 ? null : { clue: `A ball is kicked from level ground with velocity $(${ij([vx, vy])})$ m/s, and $g = 10$ m/s². A wall $${w}$ m high stands $${d}$ m away. Does the ball pass over the wall, and by how much does it clear or miss the top?`, ...say(`${ok ? 'Yes' : 'No'}, by $${Math.abs(y - w)}$ m`), worked: `It reaches the wall when $${vx}t = ${d}$, so $t = ${t}$\n$y = ${vy} \\times ${t} - 5 \\times ${t}^2 = ${y}$\n$${Math.max(y, w)} - ${Math.min(y, w)} = ${Math.abs(y - w)}$, and the ball is ${ok ? 'above' : 'below'} the top` };
        },
        function initialFromData(rng) {
            const F = flight(rng);
            return { clue: `A projectile lands $${F.R}$ m from where it left level ground, after $${F.T}$ s, and $g = 10$ m/s². Find its initial velocity as a vector, and its initial speed in exact form.`, ...say(`$(${ij([F.vx, F.vy])})$ m/s, $${mag([F.vx, F.vy])}$ m/s`), worked: `Horizontal: $${F.R} \\div ${F.T} = ${F.vx}$\nVertical: $v_y \\times ${F.T} - 5 \\times ${F.T}^2 = 0$, so $v_y = ${F.vy}$\nSpeed: $\\sqrt{${F.vx}^2 + ${F.vy}^2} = ${mag([F.vx, F.vy])}$`.replace(/v_y/g, 'w').replace('Vertical: $w', 'Vertical part $w$: $w') };
        },
        function collision(rng) {
            const t = ri(rng, 2, 6), a = vec(rng, 2, 5), b = vec(rng, 2, 5), A = vec(rng, 2, 6), B = plus(A, times(t, minus(a, b))), M = plus(A, times(t, a));
            return a[0] === b[0] || a[1] === b[1] || B.some(x => !x) || M.some(x => !x) ? null : { clue: `$P$ starts at $${ij(A)}$ with velocity $${ij(a)}$, and $Q$ starts at $${ij(B)}$ with velocity $${ij(b)}$. Show that they collide, and find when and where.`, ...say(`$t = ${t}$, at $${ij(M)}$`), worked: `Horizontal parts equal: $${poly([A[0], a[0]], 't')} = ${poly([B[0], b[0]], 't')}$, so $t = ${t}$\nVertical parts at $t = ${t}$: $${A[1]} + ${br(a[1])} \\times ${t} = ${M[1]}$ and $${B[1]} + ${br(b[1])} \\times ${t} = ${M[1]}$\nBoth are at $${ij(M)}$` };
        },
    ],
};
