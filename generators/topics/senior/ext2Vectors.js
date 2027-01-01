// generators/topics/senior/ext2Vectors.js — Extension 2, Further work with vectors (ME2-12-02).
//   Easy   — write or read one vector equation
//   Medium — a point, an angle or a crossing from two equations
//   Hard   — lines in space, a line with a sphere, a geometric proof

import { mcq, rc, rcFresh, ri, shuffled } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { angleAnswer, clearAngle } from '../../shared/trig.js';
import { br, gcd, ratio } from '../../shared/lineTex.js';
import { coef, join, lin, surd, tex } from '../../shared/calcTex.js';
import { angleBetween, dotOf, minus, plus, times } from '../../../core/vectors.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const u = (t) => `\\utilde{${t}}`;
const ij = (v) => join(v.map((x, i) => coef(x, u('ijk'[i])))) || '0';
const vec = (rng, n, m = 6) => Array.from({ length: n }, () => signed(rng, 1, m));
const size = (rng) => (rng() < 0.5 ? 2 : 3);
const point = (v) => `$(${v.join(', ')})$`;
const r = u('r');
const line = (a, b, l = '\\lambda', s = '') => `${r}${s} = ${ij(a)} + ${l}(${ij(b)})`;
const parallel = (a, b) => { const k = a.length; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (a[i] * b[j] !== a[j] * b[i]) return false; return true; };
const simple = (v) => v.reduce((g, x) => gcd(g, x), 0) === 1;
const direction = (rng, n, m = 4) => { const v = vec(rng, n, m); return simple(v) ? v : null; };
const sq = (v) => dotOf(v, v);
const sumSq = (v) => v.map(x => `${br(x)}^2`).join(' + ');
const row = (a, b, l = '\\lambda') => `${a} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${l}`;
const PROOF = say('Proof in the working');
const XYZ = ['x', 'y', 'z'];
const shift = (c, x) => (c === 0 ? `${x}^2` : `(${x} ${c < 0 ? '+' : '-'} ${Math.abs(c)})^2`);
const sphere = (c) => c.map((v, i) => shift(v, XYZ[i])).join(' + ');
const BOX = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11]];
const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17]];

// ── Lines and curves ────────────────────────────────────────────────────────────
export const LINES_V = {
    Easy: [
        function throughAlong(rng) {
            const k = size(rng), a = vec(rng, k), b = direction(rng, k); if (!b) return null;
            return { clue: `Write a vector equation of the line through ${point(a)} in the direction of $${ij(b)}$.`, ...tex(line(a, b)), worked: `Use $${r} = ${u('a')} + \\lambda${u('b')}$, with the position vector of the point and the direction vector` };
        },
        function directionOfTwo(rng) {
            const k = size(rng), a = vec(rng, k), d = direction(rng, k, 5); if (!d) return null; const b = plus(a, d);
            return b.some(x => !x) ? null : { clue: `Find a direction vector of the line through $P${point(a).slice(1)} and $Q${point(b).slice(1)}.`, ...tex(ij(d)), worked: `$${d.map((x, i) => `${b[i]} - ${br(a[i])} = ${x}`).join('$, $')}$. Any multiple of it works too` };
        },
        function pointFromLambda(rng) {
            const k = size(rng), a = vec(rng, k), b = vec(rng, k, 4), l = signed(rng, 2, 4), p = plus(a, times(l, b));
            return { clue: `Find the point on $${line(a, b)}$ where $\\lambda = ${l}$.`, answer: `(${p.join(',')})`, answerDisplay: point(p), worked: `$${p.map((x, i) => `${a[i]} + ${br(l)} \\times ${br(b[i])} = ${x}`).join('$, $')}$` };
        },
        function gradientOfLine(rng) {
            const a = vec(rng, 2), b = vec(rng, 2, 7);
            return { clue: `What is the gradient of the line $${line(a, b)}$?`, ...tex(ratio(b[1], b[0])), worked: `The direction goes $${b[0]}$ across and $${b[1]}$ up: $${b[1]} \\div ${br(b[0])}$ is $${ratio(b[1], b[0])}$` };
        },
        function parallelLines(rng) {
            const k = size(rng), b = direction(rng, k, 4); if (!b) return null; const m = signed(rng, 2, 3), ok = rng() < 0.5, c = times(m, b); if (!ok) c[0] += signed(rng, 1, 2); if (c.some(x => !x)) return null;
            return { clue: `Are the lines $${line(vec(rng, k), b, '\\lambda', '_1')}$ and $${line(vec(rng, k), c, '\\mu', '_2')}$ parallel?`, ...say(ok ? 'Yes' : 'No'), worked: ok ? `Their directions are multiples: the second is $${m}$ times the first` : `One direction is not a multiple of the other: $${c[0]} \\div ${br(b[0])}$ and $${c[1]} \\div ${br(b[1])}$ are different` };
        },
    ],
    Medium: [
        function lineThroughTwo(rng) {
            const k = size(rng), a = vec(rng, k), d = vec(rng, k, 5), b = plus(a, d); if (b.some(x => !x) || !simple(d)) return null;
            return { clue: `Find a vector equation of the line through $P${point(a).slice(1)} and $Q${point(b).slice(1)}, with $\\lambda = 0$ at $P$ and $\\lambda = 1$ at $Q$.`, ...tex(line(a, d)), worked: `Use $${r} = ${u('p')} + \\lambda(${u('q')} - ${u('p')})$\n$${u('q')} - ${u('p')} = ${ij(d)}$` };
        },
        function toCartesian(rng) {
            const a = vec(rng, 2), b = [rc(rng, [1, 2, 3]) * rc(rng, [1, -1]), signed(rng, 1, 5)]; if (!simple(b)) return null; const c = [a[1] * b[0] - a[0] * b[1], b[0]], m = ratio(b[1], b[0]);
            return { clue: `Write $${line(a, b)}$ in the form $y = mx + c$.`, ...tex(`y = ${join(m === '1' ? 'x' : m === '-1' ? '-x' : `${m}x`, c[0] ? ratio(...c) : '')}`), worked: `The gradient is $${b[1]} \\div ${br(b[0])}$, which is $${m}$, and the line passes through ${point(a)}\n$c = ${a[1]} - ${/^-/.test(m) ? `\\left(${m}\\right)` : m} \\times ${br(a[0])}$, which is $${ratio(...c)}$` };
        },
        function fromCartesian(rng) {
            const p = signed(rng, 1, 5), q = rc(rng, [1, 2, 3, 4]), c = signed(rng, 1, 7); if (gcd(p, q) !== 1) return null; const m = ratio(p, q);
            return { clue: `Write a vector equation of the line $y = ${join(m === '1' ? 'x' : m === '-1' ? '-x' : `${m}x`, c)}$.`, ...tex(`${r} = ${coef(c, u('j'))} + \\lambda(${ij([q, p])})`), worked: `The line passes through $(0, ${c})$\nA gradient of $${m}$ goes $${q}$ across and $${p}$ up, so a direction is $${ij([q, p])}$` };
        },
        function pointOnLine(rng) {
            const k = size(rng), a = vec(rng, k), b = vec(rng, k, 4), l = signed(rng, 2, 4), p = plus(a, times(l, b)), ok = rng() < 0.5; if (!ok) p[k - 1] += signed(rng, 1, 2);
            return { clue: `Does ${point(p)} lie on the line $${line(a, b)}$?`, ...say(ok ? 'Yes' : 'No'), worked: `The $x$-coordinate needs $${row(a[0], b[0])} = ${p[0]}$, so $\\lambda = ${l}$\n${ok ? `$\\lambda = ${l}$ gives the other coordinate${k === 3 ? 's' : ''} too` : `The $${XYZ[k - 1]}$-coordinate needs $${row(a[k - 1], b[k - 1])} = ${p[k - 1]}$, which gives $\\lambda = ${ratio(p[k - 1] - a[k - 1], b[k - 1])}$`}` };
        },
        function crossing2D(rng) {
            const P = vec(rng, 2, 5), b = direction(rng, 2, 3), d = direction(rng, 2, 3); if (!b || !d || parallel(b, d)) return null; const s = signed(rng, 1, 3), t = signed(rng, 1, 3), a = minus(P, times(s, b)), c = minus(P, times(t, d)); if ([...a, ...c].some(x => !x)) return null;
            return { clue: `Find where $${line(a, b, '\\lambda', '_1')}$ meets $${line(c, d, '\\mu', '_2')}$.`, answer: `(${P.join(',')})`, answerDisplay: point(P), worked: `$${row(a[0], b[0])} = ${row(c[0], d[0], '\\mu')}$ and $${row(a[1], b[1])} = ${row(c[1], d[1], '\\mu')}$\nSolve: $\\lambda = ${s}$ and $\\mu = ${t}$. Put $\\lambda = ${s}$ in the first line: ${point(P)}` };
        },
        function angleOfLines(rng) {
            const k = size(rng), b = vec(rng, k, 5), d = vec(rng, k, 5), t = angleBetween(b, d), v = Math.min(t, 180 - t), dd = Math.abs(dotOf(b, d));
            return parallel(b, d) || !dd || !clearAngle(v) ? null : { clue: `Find the acute angle between the lines $${line(vec(rng, k), b, '\\lambda', '_1')}$ and $${line(vec(rng, k), d, '\\mu', '_2')}$, to the nearest degree.`, ...angleAnswer(v).out, worked: `Use the directions: $${u('b')} \\cdot ${u('d')} = ${dotOf(b, d)}$, and the magnitudes are $${surd(1, sq(b))}$ and $${surd(1, sq(d))}$\n$\\cos\\theta = \\frac{${dd}}{${surd(1, sq(b) * sq(d))}}$, so $\\theta \\approx ${Math.round(v)}^\\circ$` };
        },
        function curveFromVector(rng) {
            const a = ri(rng, 2, 6), h = signed(rng, 1, 5), k = signed(rng, 1, 5), [v, c, w] = rcFresh(rng, [[`(t ${h < 0 ? '-' : '+'} ${Math.abs(h)})${u('i')} + t^2${u('j')}`, `y = (x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2`, `$t = x ${h < 0 ? '+' : '-'} ${Math.abs(h)}$, and $y = t^2$`], [`t${u('i')} + \\frac{${a}}{t}${u('j')}`, `y = \\frac{${a}}{x}`, `$t = x$, and $y = \\frac{${a}}{t}$`], [`(${a}\\cos t)${u('i')} + (${a}\\sin t)${u('j')}`, `x^2 + y^2 = ${a * a}`, `$\\cos^2 t + \\sin^2 t = 1$, and $${a}^2 = ${a * a}$`], [`e^t${u('i')} + e^{2t}${u('j')}`, 'y = x^2, \\ x > 0', '$e^{2t} = (e^t)^2$, and $e^t$ is always positive'], [`${a}t${u('i')} + (${lin(a, k, 't')})${u('j')}`, `y = ${lin(1, k)}`, `$${a}t = x$, and $y = ${lin(a, k, 't')}$`]], 'ext2 curve');
            return { clue: `Find the Cartesian equation of the curve $${r}(t) = ${v}$.`, ...tex(c), worked: `Remove $t$: ${w}\nSo $${c}$` };
        },
    ],
    Hard: [
        function crossing3D(rng) {
            const P = vec(rng, 3, 5), b = direction(rng, 3, 3), d = direction(rng, 3, 3); if (!b || !d || parallel(b, d) || b[0] * d[1] === b[1] * d[0]) return null; const s = signed(rng, 1, 2), t = signed(rng, 1, 2), a = minus(P, times(s, b)), c = minus(P, times(t, d)); if ([...a, ...c].some(x => !x)) return null;
            return { clue: `Show that the lines $${line(a, b, '\\lambda', '_1')}$ and $${line(c, d, '\\mu', '_2')}$ intersect, and find the point.`, answer: `(${P.join(',')})`, answerDisplay: point(P), worked: `$${row(a[0], b[0])} = ${row(c[0], d[0], '\\mu')}$ and $${row(a[1], b[1])} = ${row(c[1], d[1], '\\mu')}$ give $\\lambda = ${s}$ and $\\mu = ${t}$\nCheck $z$: $${a[2]} + ${br(s)} \\times ${br(b[2])} = ${P[2]}$ and $${c[2]} + ${br(t)} \\times ${br(d[2])} = ${P[2]}$\nThe lines meet at ${point(P)}` };
        },
        function skew(rng) {
            const P = vec(rng, 3, 5), b = direction(rng, 3, 3), d = direction(rng, 3, 3); if (!b || !d || parallel(b, d) || b[0] * d[1] === b[1] * d[0]) return null; const s = signed(rng, 1, 2), t = signed(rng, 1, 2), a = minus(P, times(s, b)), c = minus(P, times(t, d)); c[2] += signed(rng, 1, 3); if ([...a, ...c].some(x => !x)) return null;
            const z1 = a[2] + s * b[2], z2 = c[2] + t * d[2];
            return { clue: `Determine whether $${line(a, b, '\\lambda', '_1')}$ and $${line(c, d, '\\mu', '_2')}$ are parallel, intersecting or skew.`, ...say('Skew'), worked: `The directions are not multiples of each other, so the lines are not parallel\nThe $x$- and $y$-coordinates agree only when $\\lambda = ${s}$ and $\\mu = ${t}$\nThen $z$ is $${z1}$ on one line and $${z2}$ on the other, so they never meet` };
        },
        function footOfPerpendicular(rng) {
            const b = direction(rng, 3, 2); if (!b) return null; const F = vec(rng, 3, 5), w = vec(rng, 3, 4); if (dotOf(w, b)) return null; const l = signed(rng, 1, 2), a = minus(F, times(l, b)), Q = plus(F, w); if ([...a, ...Q].some(x => !x)) return null;
            return { clue: `Find the point on $${line(a, b)}$ that is closest to $Q${point(Q).slice(1)}.`, answer: `(${F.join(',')})`, answerDisplay: point(F), worked: `The vector from $Q$ to a point on the line is perpendicular to $${ij(b)}$ at the closest point\nIts scalar product with the direction is $${join(coef(sq(b), '\\lambda'), dotOf(minus(a, Q), b))}$, and this is $0$ when $\\lambda = ${l}$\n$\\lambda = ${l}$ gives ${point(F)}` };
        },
        function unknownParallel(rng) {
            const b = direction(rng, 3, 4); if (!b) return null; const perp = rng() < 0.5, m = rc(rng, [2, 3, -2, -3]);
            if (!perp) { const c = times(m, b); return { clue: `The lines $${line(vec(rng, 3), b, '\\lambda', '_1')}$ and $${r}_2 = ${ij(vec(rng, 3))} + \\mu(${coef(c[0], u('i'))} + p${u('j')} + q${u('k')})$ are parallel. Find $p$ and $q$.`, ...say(`$p = ${c[1]}$ and $q = ${c[2]}$`), worked: `The directions are multiples. The $${u('i')}$ components give the factor: $${c[0]} \\div ${br(b[0])} = ${m}$\n$p = ${m} \\times ${br(b[1])}$, which is $${c[1]}$\n$q = ${m} \\times ${br(b[2])}$, which is $${c[2]}$` }; }
            const c = vec(rng, 2, 4), s = c[0] * b[0] + c[1] * b[1], p = [-s, b[2]]; if (s % b[2] || !s) return null;
            return { clue: `The lines $${line(vec(rng, 3), b, '\\lambda', '_1')}$ and $${r}_2 = ${ij(vec(rng, 3))} + \\mu(${ij(c)} + p${u('k')})$ have perpendicular directions. Find $p$.`, ...tex(`p = ${p[0] / p[1]}`), worked: `The scalar product of the directions is $0$\n$${b[0]} \\times ${br(c[0])} + ${br(b[1])} \\times ${br(c[1])} ${b[2] < 0 ? '-' : '+'} ${Math.abs(b[2]) === 1 ? '' : Math.abs(b[2])}p = 0$\n$${s} ${b[2] < 0 ? '-' : '+'} ${Math.abs(b[2]) === 1 ? '' : Math.abs(b[2])}p = 0$, so $p = ${p[0] / p[1]}$` };
        },
        function collinear3(rng) {
            const A = vec(rng, 3, 5), d = direction(rng, 3, 3); if (!d) return null; const [m, k] = rc(rng, [[1, 3], [2, 3], [1, 2], [2, 5], [1, 4]]), B = plus(A, times(m, d)), C = plus(A, times(k, d)); if ([...B, ...C].some(x => !x)) return null;
            return { clue: `Prove that $A${point(A).slice(1)}, $B${point(B).slice(1)} and $C${point(C).slice(1)} are collinear, and find the ratio $AB : BC$.`, ...tex(`${m} : ${k - m}`), worked: `The vector from $A$ to $B$ is $${ij(times(m, d))}$ and from $B$ to $C$ is $${ij(times(k - m, d))}$\nBoth are multiples of $${ij(d)}$, and they share $B$, so the points are collinear\nThe multiples are $${m}$ and $${k - m}$` };
        },
    ],
};

// ── Circles and spheres ─────────────────────────────────────────────────────────
export const SPHERES = {
    Easy: [
        function readSphere(rng) {
            const k = size(rng), c = vec(rng, k), R = ri(rng, 2, 9);
            return { clue: `Describe the ${k === 2 ? 'curve' : 'surface'} $|${r} - (${ij(c)})| = ${R}$.`, ...say(`A ${k === 2 ? 'circle' : 'sphere'} with centre ${point(c)} and radius $${R}$`), worked: `$|${r} - ${u('c')}|$ is the distance from the point with position vector $${u('c')} = ${ij(c)}$, which is ${point(c)}. It is always $${R}$` };
        },
        function writeSphere(rng) {
            const k = size(rng), c = vec(rng, k), R = ri(rng, 2, 9);
            return { clue: `Write the vector equation of the ${k === 2 ? 'circle' : 'sphere'} with centre ${point(c)} and radius $${R}$.`, ...tex(`|${r} - (${ij(c)})| = ${R}`), worked: `Use $|${r} - ${u('c')}| = r$, where $${u('c')}$ is the position vector of the centre` };
        },
        function cartesianSphere(rng) {
            const k = size(rng), c = vec(rng, k), R = ri(rng, 2, 9);
            return { clue: `Write $|${r} - (${ij(c)})| = ${R}$ as a Cartesian equation.`, ...tex(`${sphere(c)} = ${R * R}`), worked: `The centre is ${point(c)}. The squares of the differences in each coordinate add to $${R}^2 = ${R * R}$` };
        },
        function centreRadius(rng) {
            const c = vec(rng, 3), R = ri(rng, 2, 10);
            return { clue: `Find the centre and radius of the sphere $${sphere(c)} = ${R * R}$.`, ...say(`${point(c)}, radius $${R}$`), worked: `Compare with $(x - a)^2 + (y - b)^2 + (z - c)^2 = r^2$, and $\\sqrt{${R * R}} = ${R}$` };
        },
        function radiusThrough(rng) {
            const [a, b, c, R] = rc(rng, BOX), C = vec(rng, 3, 5), P = plus(C, shuffled(rng, [a, b, c]).map(x => x * rc(rng, [1, -1]))), d = minus(P, C);
            return P.some(x => !x) ? null : { clue: `A sphere has centre ${point(C)} and passes through ${point(P)}. Find its radius.`, ...amount(R), worked: `The radius is the distance between them: $\\sqrt{${sumSq(d)}} = ${R}$` };
        },
        function paramCircle(rng) {
            const R = ri(rng, 2, 9), c = vec(rng, 2);
            return { clue: `Find the centre and radius of the circle $${r} = (${R}\\cos\\theta ${c[0] < 0 ? '-' : '+'} ${Math.abs(c[0])})${u('i')} + (${R}\\sin\\theta ${c[1] < 0 ? '-' : '+'} ${Math.abs(c[1])})${u('j')}$.`, ...say(`${point(c)}, radius $${R}$`), worked: `The constants give the centre, and $${R}$ multiplies both $\\cos\\theta$ and $\\sin\\theta$` };
        },
    ],
    Medium: [
        function completeSquare(rng) {
            const c = vec(rng, 3, 5), R = ri(rng, 2, 7), e = sq(c) - R * R;
            return !e ? null : { clue: `Find the centre and radius of the sphere $x^2 + y^2 + z^2 ${c.map((v, i) => `${v > 0 ? '-' : '+'} ${2 * Math.abs(v)}${XYZ[i]}`).join(' ')} ${e < 0 ? '-' : '+'} ${Math.abs(e)} = 0$.`, ...say(`${point(c)}, radius $${R}$`), worked: `Complete each square: $${sphere(c)} = ${c.map(v => v * v).join(' + ')} ${e < 0 ? '+' : '-'} ${Math.abs(e)}$\nThe right side is $${R * R}$, and $\\sqrt{${R * R}} = ${R}$` };
        },
        function insideOutside(rng) {
            const c = vec(rng, 3, 5), d = vec(rng, 3, 5), P = plus(c, d), R = ri(rng, 3, 8), s = sq(d); if (P.some(x => !x) || Math.abs(s - R * R) > 20) return null;
            return { clue: `Is ${point(P)} inside, on or outside the sphere $|${r} - (${ij(c)})| = ${R}$?`, ...say(s < R * R ? 'Inside' : s > R * R ? 'Outside' : 'On the sphere'), worked: `The square of its distance from the centre is $${sumSq(d)} = ${s}$\n$${s} ${s < R * R ? '<' : s > R * R ? '>' : '='} ${R * R}$, the square of the radius` };
        },
        function diameter(rng) {
            const [a, b, c, R] = rc(rng, BOX), C = vec(rng, 3, 5), d = shuffled(rng, [a, b, c]).map(x => x * rc(rng, [1, -1])), A = minus(C, d), D = plus(C, d); if ([...A, ...D].some(x => !x)) return null;
            return { clue: `$A${point(A).slice(1)} and $B${point(D).slice(1)} are the ends of a diameter of a sphere. Find its vector equation.`, ...tex(`|${r} - (${ij(C)})| = ${R}`), worked: `The centre is the midpoint of $AB$, which is ${point(C)}\nThe radius is the distance from the centre to $B$: $\\sqrt{${sumSq(d)}} = ${R}$` };
        },
        function crossSection(rng) {
            const [p, q, R] = rc(rng, TRIPLES), c = vec(rng, 3, 5), h = c[2] + p * rc(rng, [1, -1]);
            return { clue: `The sphere $${sphere(c)} = ${R * R}$ is cut by the plane $z = ${h}$. Find the centre and radius of the circle.`, ...say(`$(${c[0]}, ${c[1]}, ${h})$, radius $${q}$`), worked: `Put $z = ${h}$: $${shift(c[0], 'x')} + ${shift(c[1], 'y')} + ${br(h - c[2])}^2 = ${R * R}$\nThe right side becomes $${R * R} - ${p * p} = ${q * q}$, and $\\sqrt{${q * q}} = ${q}$` };
        },
        function tangentCircle(rng) {
            const [p, q, R] = rc(rng, TRIPLES), c = vec(rng, 2, 5), d = [p * rc(rng, [1, -1]), q * rc(rng, [1, -1])], P = plus(c, d); if (P.some(x => !x)) return null; const g = gcd(...d), t = [-d[1] / g, d[0] / g];
            return { clue: `$P${point(P).slice(1)} is on the circle $|${r} - (${ij(c)})| = ${R}$. Find a vector equation of the tangent at $P$.`, ...tex(line(P, t)), worked: `The radius to $P$ is $${ij(d)}$\nThe tangent is perpendicular to it, and $${ij(t)}$ has scalar product $${d[0]} \\times ${br(t[0])} + ${br(d[1])} \\times ${br(t[1])} = 0$ with the radius` };
        },
    ],
    Hard: [
        function lineSphere(rng) {
            const [p, q, w, R] = rc(rng, BOX), c = vec(rng, 3, 4), e = [p, q, w].map(x => x * rc(rng, [1, -1])), A = minus(c, e), d = direction(rng, 3, 2); if (!d) return null;
            const t = -2 * dotOf(minus(A, c), d) / sq(d); if (t % 1 || !t || Math.abs(t) > 9) return null; const Q = plus(A, times(t, d)); if ([...A, ...Q].some(x => !x)) return null;
            return { clue: `The line $${line(A, d)}$ meets the sphere $|${r} - (${ij(c)})| = ${R}$ at $A${point(A).slice(1)} and at another point. Find the other point.`, answer: `(${Q.join(',')})`, answerDisplay: point(Q), worked: `A point on the line is $${ij(minus(A, c))} + \\lambda(${ij(d)})$ from the centre\nIts squared length is $${R * R} ${2 * dotOf(minus(A, c), d) < 0 ? '-' : '+'} ${Math.abs(2 * dotOf(minus(A, c), d))}\\lambda + ${sq(d)}\\lambda^2$, and this equals $${R * R}$ when $\\lambda = 0$ or $\\lambda = ${t}$\n$\\lambda = ${t}$ gives ${point(Q)}` };
        },
        function tangentLine(rng) {
            const d = direction(rng, 3, 3); if (!d) return null; const w = vec(rng, 3, 4); if (dotOf(w, d)) return null; const c = vec(rng, 3, 4), F = plus(c, w), l = signed(rng, 1, 2), a = minus(F, times(l, d)); if ([...F, ...a].some(x => !x)) return null;
            return { clue: `The line $${line(a, d)}$ is a tangent to a sphere with centre ${point(c)}. Find the point where it touches the sphere, and the radius.`, ...say(`${point(F)}, radius $${surd(1, sq(w))}$`), worked: `The radius to the point is perpendicular to the line: $(${ij(minus(a, c))} + \\lambda(${ij(d)})) \\cdot (${ij(d)}) = 0$\n$${join(dotOf(minus(a, c), d), coef(sq(d), '\\lambda'))} = 0$, so $\\lambda = ${l}$, which gives ${point(F)}\nRadius: $\\sqrt{${sumSq(w)}} = ${surd(1, sq(w))}$` };
        },
        function twoSpheres(rng) {
            const [a, b, c, D] = rc(rng, BOX), A = vec(rng, 3, 4), B = plus(A, [a, b, c]), R = ri(rng, 1, D - 1), S = D - R, ok = rc(rng, [0, 1, -1]), T = S + ok; if (B.some(x => !x) || T < 1 || Math.abs(R - T) >= D) return null;
            return { clue: `Do the spheres $|${r} - (${ij(A)})| = ${R}$ and $|${r} - (${ij(B)})| = ${T}$ touch, overlap or stay apart?`, ...say(ok === 0 ? 'They touch at one point' : ok > 0 ? 'They overlap in a circle' : 'They stay apart'), worked: `The centres are $\\sqrt{${sumSq([a, b, c])}} = ${D}$ apart\nThe radii add to $${R} + ${T} = ${R + T}$\n$${R + T} ${ok === 0 ? '=' : ok > 0 ? '>' : '<'} ${D}$` };
        },
        function locus(rng) {
            const a = ri(rng, 1, 6);
            return rcFresh(rng, [0, 1], 'ext2 locus') ? { clue: `$A$ is $(${a}, 0, 0)$ and $B$ is $(-${a}, 0, 0)$. Show that the points $P$ with $PA$ perpendicular to $PB$ lie on a sphere, and describe it.`, ...say(`Centre $O$, radius $${a}$`), worked: `$(${r} - ${u('a')}) \\cdot (${r} - ${u('b')}) = 0$, and $${u('b')} = -${u('a')}$\n$(${r} - ${u('a')}) \\cdot (${r} + ${u('a')}) = |${r}|^2 - |${u('a')}|^2$, so $|${r}| = |${u('a')}|$\n$|${u('a')}| = ${a}$, so it is the sphere with diameter $AB$` } : { clue: `$A$ is $(${3 * a}, 0, 0)$. Show that the points that are twice as far from $A$ as from the origin lie on a sphere, and find its centre and radius.`, ...say(`$(-${a}, 0, 0)$, radius $${2 * a}$`), worked: `$(x - ${3 * a})^2 + y^2 + z^2 = 4(x^2 + y^2 + z^2)$\nThis gives $x^2 + y^2 + z^2 + ${2 * a}x = ${3 * a * a}$\nComplete the square: $(x + ${a})^2 + y^2 + z^2 = ${4 * a * a}$` };
        },
        function helix(rng) {
            const R = ri(rng, 2, 6), h = ri(rng, 1, 4), n = ri(rng, 1, 4);
            return { clue: `A point moves on the curve $${r}(t) = (${R}\\cos t)${u('i')} + (${R}\\sin t)${u('j')} + ${h === 1 ? '' : h}t${u('k')}$. Describe its path, and find how far it rises in ${n === 1 ? 'one full turn' : `$${n}$ full turns`}.`, ...say(`A helix of radius $${R}$; it rises $${coef(2 * n * h, '\\pi')}$`), worked: `$x^2 + y^2 = ${R * R}$, so it stays $${R}$ from the $z$-axis while $z$ grows steadily\n${n === 1 ? 'One turn is' : `$${n}$ turns are`} $t = ${coef(2 * n, '\\pi')}$, and $z = ${h === 1 ? '' : h}t$ gives $${coef(2 * n * h, '\\pi')}$`, answerDiagram: { type: 'axes-3d', essential: true, numbers: false, size: [R + 1, R + 1, 7], low: [R, R, 0], paths: [{ x: { f: 'cos', a: R }, y: { f: 'sin', a: R }, z: { f: 'poly', c: [0, 0.5] }, t: [0, 12.5] }] } };
        },
    ],
};

// ── Geometry with vectors ───────────────────────────────────────────────────────
const from = (list, key) => (rng) => { const [clue, a, worked, diagram] = rcFresh(rng, list, `ext2 ${key}`); return { clue, ...(a ? say(a) : PROOF), worked, ...(diagram ? { diagram } : {}) }; };
const named = (name, f) => Object.defineProperty(f, 'name', { value: name });
const [A, B, C, D] = ['a', 'b', 'c', 'd'].map(u);
export const GEOMETRY_V = {
    Easy: [
        function dotRules(rng) {
            const p = signed(rng, 2, 9), q = signed(rng, 2, 9), k = ri(rng, 2, 6), m = rcFresh(rng, [0, 1, 2], 'ext2 dot rules');
            return [{ clue: `$${A} \\cdot ${B} = ${p}$ and $${A} \\cdot ${C} = ${q}$. Find $${A} \\cdot (${B} + ${C})$.`, ...amount(p + q), worked: `Expand: $${A} \\cdot ${B} + ${A} \\cdot ${C}$ is $${p} + ${br(q)} = ${p + q}$` }, { clue: `$${A} \\cdot ${B} = ${p}$. Find $(${k}${A}) \\cdot ${B}$.`, ...amount(k * p), worked: `A number comes out of the product: $${k} \\times ${br(p)} = ${k * p}$` }, { clue: `$${A} \\cdot ${B} = ${p}$ and $|${A}| = ${k}$. Find $${A} \\cdot (${A} + ${B})$.`, ...amount(k * k + p), worked: `Expand: $|${A}|^2 + ${A} \\cdot ${B}$ is $${k * k} + ${br(p)} = ${k * k + p}$` }][m];
        },
        function midpointVector(rng) {
            const [m, k] = rc(rng, [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3]]), t = m + k;
            return { clue: m === k ? `$M$ is the midpoint of $AB$. Write its position vector in terms of $${A}$ and $${B}$.` : `$P$ divides $AB$ so that $AP : PB = ${m} : ${k}$. Write its position vector in terms of $${A}$ and $${B}$.`, ...tex(m === k ? `\\frac{1}{2}(${A} + ${B})` : `\\frac{1}{${t}}(${coef(k, A)} + ${coef(m, B)})`), worked: `Start at $A$ and go $\\frac{${m}}{${t}}$ of the way to $B$: $${A} + \\frac{${m}}{${t}}(${B} - ${A})$, which is $${m === k ? `\\frac{1}{2}(${A} + ${B})` : `\\frac{1}{${t}}(${coef(k, A)} + ${coef(m, B)})`}$` };
        },
        function cauchyCheck(rng) {
            const k = size(rng), a = vec(rng, k, 5), b = vec(rng, k, 5), d = Math.abs(dotOf(a, b)), m = Math.sqrt(sq(a) * sq(b));
            return parallel(a, b) || Math.abs(m - Math.round(m)) < 1e-9 ? null : { clue: `Show that $|${A} \\cdot ${B}| \\le |${A}||${B}|$ for $${A} = ${ij(a)}$ and $${B} = ${ij(b)}$.`, ...say(`$${d} \\le ${surd(1, sq(a) * sq(b))}$`), worked: `$|${A} \\cdot ${B}| = ${d}$ and $|${A}||${B}|$ is $\\sqrt{${sq(a)}} \\times \\sqrt{${sq(b)}} \\approx ${m.toFixed(2)}$, which is $${surd(1, sq(a) * sq(b))}$` };
        },
        function whichLine(rng) {
            const [d, v, w] = rcFresh(rng, [['$P$ is on $BC$, and $\\overrightarrow{AP} = \\frac{1}{2}(\\overrightarrow{AB} + \\overrightarrow{AC})$', 'Median', '$\\frac{1}{2}(\\overrightarrow{AB} + \\overrightarrow{AC})$ goes from $A$ to the midpoint of $BC$'], ['$P$ is on $BC$, and $\\overrightarrow{AP} \\cdot \\overrightarrow{BC} = 0$', 'Altitude', 'A scalar product of $0$ means that $AP$ is perpendicular to $BC$, and it passes through $A$'], ['$\\overrightarrow{AP}$ is the sum of unit vectors along $AB$ and $AC$', 'Angle bisector', 'Two vectors of equal length make a rhombus, and its diagonal cuts the angle at $A$ in half'], ['$M$ is the midpoint of $BC$, and $\\overrightarrow{MP} \\cdot \\overrightarrow{BC} = 0$', 'Perpendicular bisector', 'A scalar product of $0$ means that $MP$ is perpendicular to $BC$, and it passes through the midpoint']], 'ext2 cevians');
            return { ...mcq(rng, `In triangle $ABC$, ${d}. Which line of the triangle is $${v === 'Perpendicular bisector' ? 'MP' : 'AP'}$?`, [v, ...['Median', 'Altitude', 'Angle bisector', 'Perpendicular bisector'].filter(t => t !== v)]), worked: w };
        },
        function centroid(rng) {
            const k = size(rng), P = vec(rng, k, 6), Q = vec(rng, k, 6), R = vec(rng, k, 6), s = plus(plus(P, Q), R); if (s.some(x => x % 3)) return null; const g = s.map(x => x / 3);
            return { clue: `Find the centroid of the triangle with vertices ${point(P)}, ${point(Q)} and ${point(R)}.`, answer: `(${g.join(',')})`, answerDisplay: point(g), worked: `Average the coordinates: $${s.map((x, i) => `${x} \\div 3 = ${g[i]}`).join('$, $')}$` };
        },
    ],
    Medium: [
        named('proofs', from([
            [`Use vectors to prove that the line joining the midpoints of two sides of a triangle is parallel to the third side and half as long.`, null, `Let the sides from $O$ be $${A}$ and $${B}$, with midpoints $M$ at $\\frac{1}{2}${A}$ and $N$ at $\\frac{1}{2}${B}$\nThe vector from $M$ to $N$ is $\\frac{1}{2}(${B} - ${A})$, which is half the vector from $A$ to $B$\nSo $MN$ is parallel to $AB$ and half its length`],
            [`$OABC$ is a parallelogram. Use vectors to prove that its diagonals bisect each other.`, null, `Let $A$ be $${A}$ and $C$ be $${C}$, so $B$ is $${A} + ${C}$\nThe midpoint of $OB$ is $\\frac{1}{2}(${A} + ${C})$\nThe midpoint of $AC$ is $\\frac{1}{2}(${A} + ${C})$ too, so the diagonals share a midpoint`],
            [`$OABC$ is a rhombus. Use vectors to prove that its diagonals are perpendicular.`, null, `The diagonals are $${A} + ${C}$ and $${C} - ${A}$\n$(${A} + ${C}) \\cdot (${C} - ${A}) = |${C}|^2 - |${A}|^2$\nThe sides are equal, so this is $0$ and the diagonals are perpendicular`],
            [`Use vectors to prove that an angle in a semicircle is a right angle.`, null, `Let the centre be $O$, the diameter run from $-${A}$ to $${A}$, and the point be $${B}$, with $|${A}| = |${B}|$\n$(${B} - ${A}) \\cdot (${B} + ${A}) = |${B}|^2 - |${A}|^2$\nThis is $0$, so the two chords are perpendicular`],
            [`Prove that $|${A} + ${B}|^2 + |${A} - ${B}|^2 = 2|${A}|^2 + 2|${B}|^2$, and say what it means for a parallelogram.`, 'The squares on the diagonals add to the squares on the four sides', `$|${A} + ${B}|^2 = |${A}|^2 + 2${A} \\cdot ${B} + |${B}|^2$\n$|${A} - ${B}|^2 = |${A}|^2 - 2${A} \\cdot ${B} + |${B}|^2$\nAdd them: the middle terms cancel`],
        ], 'vec proof')),
        function magnitudeOfSum(rng) {
            const p = ri(rng, 2, 7), q = ri(rng, 2, 7), [t, k] = rc(rng, [[60, 1], [120, -1]]), s = rc(rng, [1, -1]), v = p * p + q * q + s * k * p * q;
            return { clue: `$|${A}| = ${p}$, $|${B}| = ${q}$ and the angle between them is $${t}^\\circ$. Find the exact value of $|${A} ${s > 0 ? '+' : '-'} ${B}|$.`, ...tex(surd(1, v)), worked: `$|${A} ${s > 0 ? '+' : '-'} ${B}|^2 = |${A}|^2 ${s > 0 ? '+' : '-'} 2${A} \\cdot ${B} + |${B}|^2$, and $2${A} \\cdot ${B}$ is $${k * p * q}$\n$${p * p} ${s > 0 ? '+' : '-'} ${br(k * p * q)} + ${q * q} = ${v}$, so the length is $${surd(1, v)}$` };
        },
        function rightTriangle(rng) {
            const P = vec(rng, 3, 4), d = vec(rng, 3, 3), e = vec(rng, 3, 3); if (dotOf(d, e) || parallel(d, e)) return null; const Q = plus(P, d), R = plus(P, e); if ([...Q, ...R].some(x => !x)) return null; const N = sq(d) * sq(e);
            return { clue: `Show that the triangle with vertices $P${point(P).slice(1)}, $Q${point(Q).slice(1)} and $R${point(R).slice(1)} is right-angled, and find its exact area.`, ...tex(`${surd([1, 2], N)} \\text{ square units}`), worked: `The vectors from $P$ are $${ij(d)}$ and $${ij(e)}$, and their scalar product is $${d.map((x, i) => `${i ? br(x) : x} \\times ${br(e[i])}`).join(' + ')} = 0$\nThe area is $\\frac{1}{2} \\times \\sqrt{${sq(d)}} \\times \\sqrt{${sq(e)}} = ${surd([1, 2], N)}$` };
        },
        function cubeAngle(rng) {
            const [n1, v1, v2] = rcFresh(rng, [['two space diagonals', [1, 1, 1], [1, 1, -1]], ['a space diagonal and an edge that meet at a vertex', [1, 1, 1], [1, 0, 0]], ['a space diagonal and a face diagonal that meet at a vertex', [1, 1, 1], [1, 1, 0]], ['two face diagonals that meet at a vertex', [1, 1, 0], [1, 0, 1]]], 'ext2 cube angle'), v = angleBetween(v1, v2);
            return { clue: `Use vectors to find the acute angle between ${n1} of a cube, to the nearest degree.`, ...angleAnswer(v).out, worked: `Give the cube edges of length $1$: the directions are $${ij(v1)}$ and $${ij(v2)}$\n$\\cos\\theta = \\frac{${dotOf(v1, v2)}}{\\sqrt{${sq(v1)}} \\times \\sqrt{${sq(v2)}}}$, so $\\theta ${Math.abs(v - Math.round(v)) < 1e-9 ? '=' : '\\approx'} ${Math.round(v)}^\\circ$` };
        },
        function fourthVertex(rng) {
            const P = vec(rng, 3, 5), Q = vec(rng, 3, 5), R = vec(rng, 3, 5), S = plus(minus(P, Q), R);
            return parallel(minus(Q, P), minus(R, Q)) || minus(R, Q).some(x => !x) ? null : { clue: `$ABCD$ is a parallelogram with $A${point(P).slice(1)}, $B${point(Q).slice(1)} and $C${point(R).slice(1)}. Find $D$.`, answer: `(${S.join(',')})`, answerDisplay: point(S), worked: `The vector from $A$ to $D$ equals the vector from $B$ to $C$, which is $${ij(minus(R, Q))}$\nAdd it to $A$: $${S.map((x, i) => `${P[i]} + ${br(R[i] - Q[i])} = ${x}`).join('$, $')}$` };
        },
    ],
    Hard: [
        named('hardProofs', from([
            [`Use vectors to prove that the three medians of a triangle meet at a point that divides each of them in the ratio $2 : 1$.`, null, `Let the vertices be $${A}$, $${B}$ and $${C}$. The midpoint of $BC$ is $\\frac{1}{2}(${B} + ${C})$\nTwo thirds of the way from $A$ to it is $${A} + \\frac{2}{3}\\left(\\frac{1}{2}(${B} + ${C}) - ${A}\\right)$, which is $\\frac{1}{3}(${A} + ${B} + ${C})$\nThis is unchanged when the letters are swapped, so it is on all three medians`],
            [`Use vectors to prove that the three altitudes of a triangle meet at one point.`, null, `Let the altitudes from $A$ and $B$ meet at $O$, the origin. Then $${A} \\cdot (${C} - ${B}) = 0$ and $${B} \\cdot (${C} - ${A}) = 0$\nSo $${A} \\cdot ${C} = ${A} \\cdot ${B}$ and $${B} \\cdot ${C} = ${A} \\cdot ${B}$. Subtract: $${C} \\cdot (${A} - ${B}) = 0$\nSo $OC$ is perpendicular to $AB$, and the third altitude passes through $O$`],
            [`Use vectors to prove that the three perpendicular bisectors of the sides of a triangle meet at one point.`, null, `Let two of them, for $AB$ and $BC$, meet at $O$, the origin\n$O$ is the same distance from $A$ and $B$, and from $B$ and $C$: $|${A}| = |${B}| = |${C}|$\nSo $O$ is the same distance from $A$ and $C$, and is on the third bisector`],
            [`Prove the Cauchy–Schwarz inequality $|${A} \\cdot ${B}| \\le |${A}||${B}|$ and use it to prove that $|${A} + ${B}| \\le |${A}| + |${B}|$.`, null, `$${A} \\cdot ${B} = |${A}||${B}|\\cos\\theta$ and $|\\cos\\theta| \\le 1$, so $|${A} \\cdot ${B}| \\le |${A}||${B}|$\n$|${A} + ${B}|^2 = |${A}|^2 + 2${A} \\cdot ${B} + |${B}|^2$, which is at most $|${A}|^2 + 2|${A}||${B}| + |${B}|^2$\nThat is $(|${A}| + |${B}|)^2$. Take square roots`],
            [`$OABC$ is a tetrahedron. Use vectors to prove that the lines joining the midpoints of opposite edges meet at one point.`, null, `Let the vertices be $O$, $${A}$, $${B}$ and $${C}$. The midpoints of $OA$ and $BC$ are $\\frac{1}{2}${A}$ and $\\frac{1}{2}(${B} + ${C})$\nThe midpoint of the line joining them is $\\frac{1}{4}(${A} + ${B} + ${C})$\nThe other two pairs give the same point, so all three lines pass through it`],
            [`In a quadrilateral $ABCD$ with position vectors $${A}$, $${B}$, $${C}$ and $${D}$, prove that the midpoints of the sides form a parallelogram.`, null, `The midpoints of $AB$ and $BC$ are $\\frac{1}{2}(${A} + ${B})$ and $\\frac{1}{2}(${B} + ${C})$, so the side joining them is $\\frac{1}{2}(${C} - ${A})$\nThe midpoints of $DA$ and $CD$ are $\\frac{1}{2}(${D} + ${A})$ and $\\frac{1}{2}(${C} + ${D})$, so the opposite side is $\\frac{1}{2}(${C} - ${A})$\nThese sides are equal and parallel`],
        ], 'vec hard')),
        function useCauchy(rng) {
            const k = rc(rng, [2, 3]), a = vec(rng, k, 4).map(Math.abs), s = ri(rng, 2, 9), N = sq(a); if (Math.sqrt(N) % 1 && k === 2) return null;
            return { clue: `$${a.map((_, i) => `${XYZ[i]}^2`).join(' + ')} = ${s * s}$. Use the Cauchy–Schwarz inequality to find the greatest value of $${a.map((v, i) => coef(v, XYZ[i])).join(' + ')}$.`, ...tex(surd(s, N)), worked: `Let $${A} = ${ij(a)}$ and $${B} = ${a.map((_, i) => `${XYZ[i]}${u('ijk'[i])}`).join(' + ')}$. The expression is $${A} \\cdot ${B}$\n$${A} \\cdot ${B} \\le |${A}||${B}|$, and $|${A}| = ${surd(1, N)}$ and $|${B}| = ${s}$\nSo the greatest value is $${surd(s, N)}$, when $${B}$ is in the direction of $${A}$` };
        },
        function bisector(rng) {
            const [p, q, R] = rc(rng, TRIPLES.slice(0, 3)), m = ri(rng, 2, 9);
            const v = [p + R, q], g = gcd(...v);
            return { clue: `Find a vector in the direction of the bisector of the angle between $${ij([m, 0])}$ and $${ij([p, q])}$.`, ...tex(ij(v.map(x => x / g))), worked: `Unit vectors in the two directions have equal length, so their sum bisects the angle\nThey are $${u('i')}$ and $\\frac{1}{${R}}(${ij([p, q])})$\nMultiply the sum by $${R}$: $${ij(v)}$${g > 1 ? `. Divide by $${g}$: $${ij(v.map(x => x / g))}$` : ''}` };
        },
        function distanceToLine(rng) {
            const b = direction(rng, 3, 2); if (!b) return null; const a = vec(rng, 3, 4), w = vec(rng, 3, 4), P = plus(a, w), N = sq(w) * sq(b) - dotOf(w, b) ** 2; if (!N || !dotOf(w, b) || P.some(x => !x) || N % sq(b)) return null; const d = N / sq(b);
            return { clue: `Use a projection to find the exact distance from $P${point(P).slice(1)} to the line $${line(a, b)}$.`, ...tex(surd(1, d)), worked: `Let $${u('w')} = ${ij(w)}$, from the point on the line with $\\lambda = 0$ to $P$. $${u('w')} \\cdot ${B} = ${dotOf(w, b)}$, $|${u('w')}|^2 = ${sq(w)}$ and $|${B}|^2 = ${sq(b)}$\nThe projection of $${u('w')}$ on the line has squared length $${br(dotOf(w, b))}^2 \\div ${sq(b)} = ${ratio(dotOf(w, b) ** 2, sq(b))}$\nBy Pythagoras: $${sq(w)} - ${ratio(dotOf(w, b) ** 2, sq(b))} = ${d}$, so the distance is $${surd(1, d)}$` };
        },
    ],
};
