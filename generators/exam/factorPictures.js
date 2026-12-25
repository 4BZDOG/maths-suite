// generators/exam/factorPictures.js — divisibility, primes, HCF and LCM read from a drawing (Indices: divisibility,
// primes and hcf-lcm, Stage 4).
//   Easy   — read a factor tree, a Venn diagram, a spinner, a graph or a table and use one idea
//   Medium — complete or use the drawing in two steps, or give a reason
//   Hard   — work backwards, or join the idea to perimeter, area, volume, money, probability and the mean
// Numbers with repeated prime factors come from generators/shared/factors.js.

import { gcd, lcm, rc, ri, shuffled } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { dollars, fraction, number, word } from '../shared/answers.js';
import { columnData, columnGraph } from '../shared/graphs.js';
import { described, polygonShape, straight } from '../shared/compoundShapes.js';
import { andList, depth, digitSum, factorTree, factorisation, factorise, factorsOf, hcfSteps, indexTex, isPrime, lcmSteps, listed, maybeMultiple, numberVenn, pairOf, primesOf, productTex, relabel, sharedPrimes, soDigits, treeOf, why } from '../shared/factors.js';

const attempt = firstOf(400);
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (v) => v.reduce((a, b) => a + b, 0);
const yesNo = (yes, reason = '') => ({ answer: yes ? 'Yes' : 'No', answerDisplay: `${yes ? 'Yes' : 'No'}${reason}` });
const The = (s) => s.replace(/^t/, 'T');

// ── Drawings ─────────────────────────────────────────────────────────────────
const spinner = (list) => ({ type: 'spinner', essential: true, sectors: list.map(label => ({ label })) });
const table = (head, rows) => ({ type: 'table', essential: true, head, rows });
const rectangle = (W, H, u = 'cm', names = {}) => straight('R', { W, H }, u, [0, 1], names);
const box = (l, w, h, extra = {}) => ({ type: 'solid', kind: 'prism', essential: true, hint: false, dims: { l, w, h }, ...extra });
const POLYGONS = { 3: 'equilateral triangle', 4: 'square', 5: 'regular pentagon', 6: 'regular hexagon', 9: 'regular nonagon' };
const regular = (n) => described(polygonShape(range(1, n).map(() => 1), '', { show: [] }));

// ── Data ─────────────────────────────────────────────────────────────────────
/** Eight different numbers for a spinner, and the ones that pass a test. */
function eight(rng, lo, hi, test) {
    const list = shuffled(rng, range(lo, hi)).slice(0, 8), good = list.filter(test).sort((a, b) => a - b);
    return good.length > 1 && good.length < 7 ? { list, good } : null;
}
const CLUBS = ['Art', 'Chess', 'Choir', 'Dance', 'Drama', 'Robotics', 'Band', 'Debating'];
/** Clubs with different numbers of students. */
function clubs(rng, lo, hi, k = 5) {
    const names = shuffled(rng, CLUBS).slice(0, k).sort(), v = names.map(() => ri(rng, lo, hi));
    return new Set(v).size === k ? { names, v, diagram: table(['Club', 'Students'], names.map((n, i) => [n, v[i]])) } : null;
}
const BY = (d) => `Divisible by ${d}`;
const part = (n, a, b) => (n % a ? (n % b ? 'D' : 'C') : (n % b ? 'A' : 'B'));
const tree = (rng, lo, hi, { primes = [3, 5], most = 7, test = () => true, tall = 4 } = {}) => {
    const n = ri(rng, lo, hi), p = primesOf(n);
    if (p.length < primes[0] || p.length > primes[1] || p[p.length - 1] > most || !test(n)) return null;
    const T = treeOf(rng, n, rng() < 0.3);
    return depth(T) <= tall ? { n, p, T } : null;
};
/** Two or more different primes, with at least one of them more than once, so that index form has a use. */
const repeats = (n) => factorise(n).length > 1 && factorise(n).some(({ e }) => e > 1);
const pairHidden = (T) => Array.isArray(T) && (T.slice(1).every(k => typeof (Array.isArray(k) ? k[0] : k) === 'string') || T.slice(1).some(pairHidden));
const treeSays = (n) => `The circled numbers are the prime factors: $${productTex(n)}$`;

// ── Divisibility tests ───────────────────────────────────────────────────────
const divisibility = {
    Easy: [
        function whichPart(rng) {
            const [a, b] = rc(rng, [[2, 3], [2, 5], [3, 5], [3, 10]]), n = ri(rng, 20, 99);
            return { clue: rc(rng, [`In which part of the diagram does $${n}$ belong: A, B, C or D?`, `Numbers are sorted with this diagram. Which part, A, B, C or D, is for $${n}$?`]), ...word(part(n, a, b)), worked: `${The(why(n, a))}, and ${why(n, b)}`, diagram: numberVenn([BY(a), BY(b)], {}, { letters: true }) };
        },
        function spun(rng) {
            const d = rc(rng, [2, 3, 5]), S = eight(rng, 10, 60, n => n % d === 0);
            return S ? { clue: `How many of the numbers on this spinner are divisible by $${d}$?`, ...number(S.good.length), worked: `${andList(S.good)} are divisible by $${d}$, so there are $${S.good.length}$`, diagram: spinner(S.list) } : null;
        },
        function column(rng) {
            const D = columnData(rng), d = rc(rng, [3, 5, 10]), good = D ? D.v.map((v, i) => i).filter(i => D.v[i] % d === 0) : [];
            return good.length === 1 ? { clue: `The graph shows ${D.shows}. Which column shows a number that is divisible by $${d}$?`, ...word(D.name(good[0])), worked: `The columns show ${andList(D.v)}. Only $${D.v[good[0]]}$ is divisible by $${d}$`, diagram: columnGraph(D) } : null;
        },
        function wholeSide(rng) {
            const n = rc(rng, [3, 5]), P = maybeMultiple(rng, n, 32, 140);
            return { clue: `This ${POLYGONS[n]} has a perimeter of $${P}$ cm. Is the length of each side a whole number of centimetres? Answer yes or no.`, ...yesNo(P % n === 0), worked: `The $${n}$ sides are equal, so $${P}$ must be divisible by $${n}$: ${why(P, n)}`, diagram: regular(n) };
        },
        function teams(rng) {
            const d = rc(rng, [2, 3, 5]), C = clubs(rng, 14, 48), good = C ? C.v.filter(v => v % d === 0) : [];
            return good.length === 1 ? { clue: `The table shows the number of students in some clubs. Which club can be split into ${d === 2 ? 'pairs' : `teams of $${d}$`} with nobody left over?`, ...word(C.names[C.v.indexOf(good[0])]), worked: `$${good[0]}$ is the only number that is divisible by $${d}$`, diagram: C.diagram } : null;
        },
    ],
    Medium: [
        function whichPartBig(rng) {
            const [a, b] = rc(rng, [[4, 3], [4, 9], [6, 4], [2, 9], [6, 9], [4, 5]]), n = ri(rng, 102, 990);
            return n % a && n % b && rng() < 0.7 ? null : { clue: rc(rng, [`In which part of the diagram does $${n}$ belong: A, B, C or D? Give a reason.`, `Use divisibility tests to decide which part of the diagram, A, B, C or D, is for $${n}$. Give a reason.`]), answer: part(n, a, b), answerDisplay: `${part(n, a, b)}: ${why(n, a)}, and ${why(n, b)}`, worked: `${The(why(n, a))}, and ${why(n, b)}`, diagram: numberVenn([BY(a), BY(b)], {}, { letters: true }) };
        },
        function wrongPart(rng) {
            const [a, b] = rc(rng, [[2, 3], [3, 4], [2, 9], [3, 5], [4, 5]]), P = { A: [], B: [], C: [] };
            for (const n of shuffled(rng, range(20, 98))) { const k = part(n, a, b); if (k !== 'D' && P[k].length < 2) P[k].push(n); }
            const from = rc(rng, ['A', 'B', 'C']), to = rc(rng, ['A', 'B', 'C'].filter(k => k !== from)), bad = P[from].pop();
            P[to].push(bad);
            const say = { A: `divisible by $${a}$ but not by $${b}$`, B: `divisible by both $${a}$ and $${b}$`, C: `divisible by $${b}$ but not by $${a}$` }[from];
            return Object.values(P).every(v => v.length) ? { clue: 'One number is in the wrong part of this diagram. Which number is it?', ...number(bad), worked: `$${bad}$ is ${say}`, diagram: numberVenn([BY(a), BY(b)], { a: shuffled(rng, P.A), ab: shuffled(rng, P.B), b: shuffled(rng, P.C) }) } : null;
        },
        function wholeSideWhy(rng) {
            const n = rc(rng, [4, 6, 9]), P = maybeMultiple(rng, n, 130, 990);
            return { clue: `This ${POLYGONS[n]} has a perimeter of $${P}$ mm. Is the length of each side a whole number of millimetres? Use a divisibility test and give a reason.`, ...yesNo(P % n === 0, `: ${why(P, n)}`), worked: `The $${n}$ sides are equal, so $${P}$ must be divisible by $${n}$. ${The(why(P, n))}`, diagram: regular(n) };
        },
        function chance(rng) {
            const d = rc(rng, [3, 4, 6, 9]), S = eight(rng, 12, 72, n => n % d === 0);
            return S ? { clue: `The spinner has equal sections. What is the probability that it lands on a number that is divisible by $${d}$? Give your answer in simplest form.`, ...fraction(S.good.length, 8), worked: `${andList(S.good)} are divisible by $${d}$, which is $${S.good.length}$ of the $8$ sections`, diagram: spinner(S.list) } : null;
        },
        function bothTeams(rng) {
            const [a, b] = rc(rng, [[4, 6], [3, 4], [4, 5], [2, 9], [6, 9], [3, 5]]), C = clubs(rng, 18, 72), good = C ? C.v.filter(v => v % a === 0 && v % b === 0) : [];
            return good.length === 1 && C.v.some(v => v !== good[0] && v % a === 0) && C.v.some(v => v !== good[0] && v % b === 0) ? { clue: `Which club can be split into teams of $${a}$, and also into teams of $${b}$, with nobody left over?`, ...word(C.names[C.v.indexOf(good[0])]), worked: `$${good[0]} = ${a} \\times ${good[0] / a} = ${b} \\times ${good[0] / b}$. No other number is divisible by both`, diagram: C.diagram } : null;
        },
        function wholeTotal(rng) {
            const D = columnData(rng), d = rc(rng, [3, 4, 6, 9]), T = D && sum(D.v);
            return D && T > 60 && (T % d === 0 || rng() * (d - 1) < 1) ? { clue: `The graph shows ${D.shows}. Is the total divisible by $${d}$? Give a reason.`, ...yesNo(T % d === 0, `: the total is $${T}$, and ${why(T, d)}`), worked: `$${D.v.join(' + ')} = ${T}$. ${The(why(T, d))}`, diagram: columnGraph(D) } : null;
        },
        function equalTurns(rng) {
            const n = ri(rng, 5, 16), a = 360 / n;
            return { clue: 'The sections of this spinner are equal. Is the angle of each section a whole number of degrees? Give a reason.', ...yesNo(Number.isInteger(a), Number.isInteger(a) ? `: $360 \\div ${n} = ${a}$` : `: $360$ is not divisible by $${n}$`), worked: Number.isInteger(a) ? `There are $${n}$ sections and $${n} \\times ${a} = 360$` : `There are $${n}$ sections, and $${n} \\times ${Math.floor(a)} = ${n * Math.floor(a)}$ leaves a remainder of $${360 - n * Math.floor(a)}$`, diagram: spinner(Array(n).fill('')) };
        },
    ],
    Hard: [
        function perimeterDigit(rng) {
            const n = rc(rng, [3, 4, 6, 9]), first = ri(rng, 1, 9), last = ri(rng, 0, 9), good = range(0, 9).filter(x => (100 * first + 10 * x + last) % n === 0);
            return good.length > 0 && good.length < 5 && !(n === 3 && rng() < 0.4) ? { clue: `The perimeter of this ${POLYGONS[n]} is $${first}\\square ${last}$ cm, and each side is a whole number of centimetres. Find every digit that could go in the box.`, ...listed(good), worked: `The perimeter must be divisible by $${n}$. ${andList(good.map(x => 100 * first + 10 * x + last))} ${good.length > 1 ? 'are' : 'is'} divisible by $${n}$${soDigits(good)}`, diagram: regular(n) } : null;
        },
        function hidden(rng) {
            const [a, b] = rc(rng, [[3, 4], [4, 6], [5, 6], [2, 9], [4, 5], [6, 9], [3, 5]]), L = lcm(a, b), lo = 10 * ri(rng, 3, 14), hi = lo + rc(rng, [20, 25, 30]), good = range(lo + 1, hi - 1).filter(n => n % L === 0);
            if (good.length !== 1) return null;
            const pick = (k) => shuffled(rng, range(lo + 1, hi - 1).filter(n => part(n, a, b) === k)).slice(0, 2);
            return pick('A').length && pick('C').length ? { clue: `All the numbers in this diagram are between $${lo}$ and $${hi}$. What is the missing number?`, ...number(good[0]), worked: `It is divisible by both $${a}$ and $${b}$, so it is a multiple of $${L}$. $${L} \\times ${good[0] / L} = ${good[0]}$`, diagram: numberVenn([BY(a), BY(b)], { a: pick('A'), ab: ['?'], b: pick('C'), out: pick('D') }) } : null;
        },
        function areaDigit(rng) {
            const w = 9, l = ri(rng, 13, 99), A = String(w * l);
            const good = range(0, 9).filter(x => Number(A[0] + x + A[2]) % w === 0);
            return good.length === 1 && l > w ? { clue: `The area of this rectangle is $${A[0]}\\square ${A[2]}$ cm$^2$, and its length is a whole number of centimetres. Find the missing digit and the length.`, answer: `${A[1]}, ${l} cm`, answerDisplay: `$${A[1]}$, and the length is $${l}$ cm`, worked: `The area is divisible by $9$, so its digits add to $${digitSum(w * l)}$ and it is $${A}$ cm². $${A} \\div 9 = ${l}$`, diagram: rectangle(Math.min(l, 32), w, 'cm', { 0: '? cm' }) } : null;
        },
        function wholeMean(rng) {
            const k = rc(rng, [4, 5, 6]), lo = 10 * ri(rng, 1, 4), v = Array.from({ length: k - 1 }, () => ri(rng, lo, lo + 19)), good = range(lo + 1, lo + 9).filter(x => (sum(v) + x) % k === 0), at = ri(rng, 0, k - 1), row = [...v.slice(0, at), '?', ...v.slice(at)];
            return good.length ? { clue: `The table shows a student's scores on $${k}$ tests. The mean is a whole number, and the missing score is between $${lo}$ and $${lo + 10}$. Find ${good.length > 1 ? 'every value it could have' : 'the missing score'}.`, ...listed(good), worked: `The total must be divisible by $${k}$. The other scores add to $${sum(v)}$, and $${good.map(x => `${sum(v)} + ${x} = ${sum(v) + x}`).join('$, $')}$`, diagram: table(['Test', ...range(1, k)], [['Score', ...row]]) } : null;
        },
        function expected(rng) {
            const d = rc(rng, [3, 4, 6, 9]), S = eight(rng, 12, 90, n => n % d === 0), N = 8 * rc(rng, [5, 10, 15, 20, 25, 30, 50]);
            return S ? { clue: `This spinner has equal sections and is spun $${N}$ times. About how many times should it land on a number that is divisible by $${d}$?`, ...number(N * S.good.length / 8), worked: `${andList(S.good)} are divisible by $${d}$, so the probability is $\\frac{${S.good.length}}{8}$. $\\frac{${S.good.length}}{8} \\times ${N} = ${N * S.good.length / 8}$`, diagram: spinner(S.list) } : null;
        },
        function volumeDigit(rng) {
            const [l, w] = rc(rng, [[9, 2], [9, 4], [9, 5], [9, 8], [6, 3], [12, 3], [15, 3]]), h = ri(rng, 6, 40), base = l * w, V = String(base * h);
            if (V.length !== 3) return null;
            const good = range(0, 9).filter(x => Number(V[0] + x + V[2]) % base === 0);
            return good.length === 1 && h < 3 * l ? { clue: `The volume of this box is $${V[0]}\\square ${V[2]}$ cm$^3$, and its height is a whole number of centimetres. Find the missing digit and the height.`, answer: `${V[1]}, ${h} cm`, answerDisplay: `$${V[1]}$, and the height is $${h}$ cm`, worked: `The base has an area of $${l} \\times ${w} = ${base}$ cm², so the volume is divisible by $${base}$. It is $${V}$ cm³, and $${V} \\div ${base} = ${h}$`, diagram: box(l, w, h, { find: 'h' }) } : null;
        },
    ],
};

// ── Primes and prime factors ─────────────────────────────────────────────────
const SORTS = [
    { names: ['Prime', 'Even'], a: isPrime, b: (n) => n % 2 === 0, why: (n) => `is ${n % 2 ? 'odd' : 'even'}` },
    { names: ['Prime', 'Odd'], a: isPrime, b: (n) => n % 2 === 1, why: (n) => `is ${n % 2 ? 'odd' : 'even'}` },
    ...[24, 30, 36, 42, 60].map(N => ({ N, names: ['Prime', `Factors of ${N}`], a: isPrime, b: (n) => N % n === 0, why: (n) => `${N % n ? 'does not divide' : 'divides'} exactly into $${N}$` })),
];
const isWhat = (n) => (isPrime(n) ? 'is prime' : n === 1 ? 'has only one factor, so it is not prime' : 'is not prime');
/** Every rectangle with whole-number sides that n squares can make, drawn side by side on a grid. */
function rectanglesOf(n) {
    const pairs = factorsOf(n).filter(d => d * d <= n).map(d => [d, n / d]), groups = [];
    let row = 1;
    for (const [h, w] of pairs) { groups.push({ s: '', cells: range(0, h - 1).flatMap(r => range(1, w).map(c => [c, row + r])) }); row += h + 1; }
    return { pairs, diagram: { type: 'grid-shape', essential: true, cols: Math.max(...pairs.map(p => p[1])) + 2, rows: row, groups } };
}

const primes = {
    Easy: [
        function top(rng) {
            const F = tree(rng, 12, 105, { primes: [3, 3] });
            return F ? { clue: rc(rng, ['What number belongs at the top of this factor tree?', 'Find the number at the top of this factor tree.']), ...number(F.n), worked: `Multiply the two numbers below it: $${F.T.slice(1).map(k => (Array.isArray(k) ? k[0] : k)).join(' \\times ')} = ${F.n}$`, diagram: factorTree(relabel(F.T, (v, end, i) => (i ? undefined : '?'))) } : null;
        },
        function gap(rng) {
            const F = tree(rng, 24, 140, { primes: [3, 4] }), at = ri(rng, 1, 6);
            let found = null;
            const T = F && relabel(F.T, (v, end, i) => { if (i !== at) return undefined; found = v; return '?'; });
            return found && T ? { clue: rc(rng, ['What is the missing number in this factor tree?', 'One number is missing from this factor tree. What is it?']), ...number(found), worked: `${treeSays(F.n)}. Each number is the product of the two below it, so the missing number is $${found}$`, diagram: factorTree(T) } : null;
        },
        function squares(rng) {
            const n = rc(rng, [6, 8, 9, 10, 12, 14, 15, 16, 18, 20]), { pairs, diagram } = rectanglesOf(n);
            return { clue: rc(rng, [`These are all the rectangles that can be made with $${n}$ squares. Use them to list the factors of $${n}$.`, `The drawing shows every rectangle that can be made with $${n}$ squares. What are all the factors of $${n}$?`]), ...listed(factorsOf(n)), worked: `The rectangles are $${pairs.map(([h, w]) => `${h} \\times ${w}`).join('$, $')}$, and their sides are the factors`, diagram };
        },
        function spun(rng) {
            const S = eight(rng, 2, 40, isPrime);
            return S ? { clue: rc(rng, ['How many of the numbers on this spinner are prime?', 'Count the prime numbers on this spinner.']), ...number(S.good.length), worked: `The prime numbers are ${andList(S.good)}, so there are $${S.good.length}$`, diagram: spinner(S.list) } : null;
        },
        function column(rng) {
            const D = columnData(rng), good = D ? D.v.filter(isPrime) : [];
            return good.length === 1 ? { clue: `The graph shows ${D.shows}. Which column shows a prime number?`, ...word(D.name(D.v.indexOf(good[0]))), worked: `The columns show ${andList(D.v)}. Only $${good[0]}$ is prime`, diagram: columnGraph(D) } : null;
        },
        function whichPart(rng) {
            const S = rc(rng, SORTS), n = ri(rng, 1, 30), k = S.a(n) ? (S.b(n) ? 'B' : 'A') : (S.b(n) ? 'C' : 'D');
            return { clue: `In which part of the diagram does $${n}$ belong: A, B, C or D?`, ...word(k), worked: `$${n}$ ${isWhat(n)}, and it ${S.why(n)}`, diagram: numberVenn(S.names, {}, { letters: true }) };
        },
    ],
    Medium: [
        function write(rng) {
            const F = tree(rng, 40, 400, { primes: [4, 5], test: repeats });
            return F ? { clue: rc(rng, [`Use the factor tree to write $${F.n}$ as a product of its prime factors in index form.`, `What does this factor tree show? Write $${F.n}$ as a product of primes, using index form.`]), ...factorisation(F.n), worked: `${treeSays(F.n)} = ${indexTex(F.n)}$`.replace('$ = ', ' = '), diagram: factorTree(F.T) } : null;
        },
        function twoGaps(rng) {
            const F = tree(rng, 48, 400, { primes: [4, 5] }), found = [];
            if (!F) return null;
            const size = 2 * F.p.length - 1, at = shuffled(rng, range(1, size - 1)).slice(0, 2), T = relabel(F.T, (v, end, i) => (at.includes(i) ? (found.push(v), 'AB'[found.length - 1]) : undefined));
            // Two missing numbers side by side could be swapped.
            if (pairHidden(T)) return null;
            return { clue: rc(rng, ['Find the numbers A and B in this factor tree.', 'Two numbers in this factor tree are missing. What are A and B?']), answer: `A = ${found[0]}, B = ${found[1]}`, answerDisplay: `$A = ${found[0]}$, $B = ${found[1]}$`, worked: `Each number is the product of the two below it, and the ends are the primes $${productTex(F.n)}$`, diagram: factorTree(T) };
        },
        function topIndex(rng) {
            const F = tree(rng, 60, 600, { primes: [4, 5], test: repeats });
            return F ? { clue: 'Find the number at the top of this factor tree, and write it as a product of its prime factors in index form.', ...factorisation(F.n), worked: `$${indexTex(F.n)} = ${factorise(F.n).map(({ p, e }) => p ** e).join(' \\times ')} = ${F.n}$`, diagram: factorTree(relabel(F.T, (v, end) => (end ? undefined : '?'))) } : null;
        },
        function chance(rng) {
            const S = eight(rng, 2, 45, isPrime);
            return S ? { clue: 'The spinner has equal sections. What is the probability that it lands on a prime number? Give your answer in simplest form.', ...fraction(S.good.length, 8), worked: `The prime numbers are ${andList(S.good)}, which is $${S.good.length}$ of the $8$ sections`, diagram: spinner(S.list) } : null;
        },
        function sides(rng) {
            const [a, b] = [rc(rng, [3, 5, 7, 11, 13]), rc(rng, [5, 7, 11, 13, 17, 19, 23])], A = a * b;
            return a < b && b < 5 * a ? { clue: `The area of this rectangle is $${A}$ cm$^2$. Both sides are whole numbers of centimetres, and both are longer than $1$ cm. How long are the sides?`, answer: `${a} cm and ${b} cm`, answerDisplay: `$${a}$ cm and $${b}$ cm`, worked: `$${A} = ${a} \\times ${b}$, and both numbers are prime, so there is no other way to split it`, diagram: described(rectangle(b, a, 'cm', { 0: '? cm', 1: '? cm' })) } : null;
        },
        function listPart(rng) {
            const S = rc(rng, SORTS.filter(s => s.N)), most = rc(rng, [10, 12, 15, 20]), k = rc(rng, ['A', 'B', 'C']), good = range(1, most).filter(n => (S.a(n) ? (S.b(n) ? 'B' : 'A') : (S.b(n) ? 'C' : 'D')) === k);
            return good.length > 1 && good.length < 7 ? { clue: `The whole numbers from $1$ to $${most}$ are sorted with this diagram. Which of them go in part ${k}?`, ...listed(good), worked: `Part ${k} is for ${{ A: `prime numbers that are not factors of $${S.N}$`, B: `prime numbers that are factors of $${S.N}$`, C: `factors of $${S.N}$ that are not prime` }[k]}`, diagram: numberVenn(S.names, {}, { letters: true }) } : null;
        },
    ],
    Hard: [
        function countFactors(rng) {
            const F = tree(rng, 48, 600, { primes: [4, 6], test: n => factorise(n).length > 1 });
            if (!F) return null;
            const f = factorise(F.n), k = f.reduce((s, { e }) => s * (e + 1), 1);
            return { clue: `Use this factor tree to find how many factors $${F.n}$ has.`, ...number(k), worked: `$${F.n} = ${indexTex(F.n)}$. Add $1$ to each index and multiply: $${f.map(({ e }) => e + 1).join(' \\times ')} = ${k}$`, diagram: factorTree(F.T) };
        },
        function toSquare(rng) {
            const F = tree(rng, 24, 400, { primes: [3, 5] }), odd = F ? factorise(F.n).filter(({ e }) => e % 2).map(({ p }) => p) : [], k = odd.reduce((a, b) => a * b, 1);
            return k > 1 && k < 36 ? { clue: `Use this factor tree to find the smallest whole number that $${F.n}$ can be multiplied by to give a square number.`, ...number(k), worked: `$${F.n} = ${indexTex(F.n)}$. A square number has only even indices, so multiply by $${odd.join(' \\times ')}${odd.length > 1 ? ` = ${k}` : ''}$`, diagram: factorTree(F.T) } : null;
        },
        function squareSide(rng) {
            const r = rc(rng, [12, 14, 15, 18, 20, 21, 28, 30, 35]), n = r * r, T = [n, treeOf(rng, r), treeOf(rng, r)];
            const other = rng() < 0.5 && factorise(r).length === 2 ? [n, ...factorise(r).map(({ p, e }) => treeOf(rng, p ** (2 * e)))] : T;
            return depth(other) <= 4 ? { clue: `A square has an area of $${n}$ cm$^2$. Use the prime factors in this tree to find its perimeter.`, ...number(4 * r, ' cm'), worked: `$${n} = ${indexTex(n)}$, so each side is $${indexTex(r)} = ${r}$ cm. $4 \\times ${r} = ${4 * r}$ cm`, diagram: factorTree(other) } : null;
        },
        function perimeter(rng) {
            const a = rc(rng, [5, 7, 11, 13]), b = rc(rng, [7, 11, 13, 17, 19, 23, 29]), A = a * b;
            return a < b && b < 4 * a ? { clue: `The area of this rectangle is $${A}$ cm$^2$, and its sides are whole numbers of centimetres longer than $1$ cm. Find its perimeter.`, ...number(2 * (a + b), ' cm'), worked: `$${A} = ${a} \\times ${b}$ and both are prime, so these are the sides. $2 \\times (${a} + ${b}) = ${2 * (a + b)}$ cm`, diagram: described(rectangle(b, a, 'cm', { 0: '? cm', 1: '? cm' })) } : null;
        },
        function edges(rng) {
            const v = shuffled(rng, [2, 3, 5, 7, 11, 13]).slice(0, 3).sort((a, b) => b - a), V = v.reduce((a, b) => a * b);
            return V < 1000 && v[0] < 6 * v[2] ? { clue: `The volume of this box is $${V}$ cm$^3$. Its length, width and height are different whole numbers of centimetres, all longer than $1$ cm. What do its length, width and height add to?`, ...number(sum(v), ' cm'), worked: `$${V} = ${productTex(V)}$. There are only three prime factors, so these are the length, width and height. $${[...v].reverse().join(' + ')} = ${sum(v)}$ cm`, diagram: described(box(v[0], v[2], v[1], { names: { l: '?', w: '?', h: '?' } })) } : null;
        },
        function threeGaps(rng) {
            const [p, q, r, s] = Array.from({ length: 4 }, () => rc(rng, [2, 2, 3, 3, 5, 7])), n = p * q * r * s;
            return n > 50 && n < 900 && p !== s ? { clue: 'Find the numbers A, B and C in this factor tree.', answer: `A = ${p * q}, B = ${r * s}, C = ${s}`, answerDisplay: `$A = ${p * q}$, $B = ${r * s}$, $C = ${s}$`, worked: `$A = ${p} \\times ${q} = ${p * q}$, $B = ${n} \\div ${p * q} = ${r * s}$ and $C = ${r * s} \\div ${r} = ${s}$`, diagram: factorTree([n, ['A', p, q], ['B', r, 'C']]) } : null;
        },
        function expected(rng) {
            const S = eight(rng, 2, 50, isPrime), N = 8 * rc(rng, [5, 10, 15, 20, 25, 30, 50]);
            return S ? { clue: `This spinner has equal sections and is spun $${N}$ times. About how many times should it land on a prime number?`, ...number(N * S.good.length / 8), worked: `The prime numbers are ${andList(S.good)}, so the probability is $\\frac{${S.good.length}}{8}$. $\\frac{${S.good.length}}{8} \\times ${N} = ${N * S.good.length / 8}$`, diagram: spinner(S.list) } : null;
        },
    ],
};

// ── HCF and LCM ──────────────────────────────────────────────────────────────
const vennOf = (a, b, parts = sharedPrimes(a, b), names = [a, b]) => numberVenn(names.map(n => `Prime factors of ${n}`), parts);
/** The factors of a and b in a Venn diagram. */
function factorVenn(a, b) {
    const fa = factorsOf(a), fb = factorsOf(b), ab = fa.filter(d => fb.includes(d));
    return { a: fa.filter(d => !ab.includes(d)), ab, b: fb.filter(d => !ab.includes(d)) };
}
const fits = ({ a, ab, b }) => a.length < 5 && b.length < 5 && ab.length < 7 && a.length && b.length;
const rows = (a, b, u, total) => ({ type: 'block-rows', essential: true, rows: [a, b].map(each => ({ each, n: lcm(a, b) / each, s: u ? `${each} ${u}` : String(each) })), ...(total && { total }) });
const twoOf = (rng, lo, hi, most) => { const a = ri(rng, lo, hi), b = ri(rng, lo, hi), L = lcm(a, b); return a < b && b % a && L <= most ? { a, b, L } : null; };

const hcfLcm = {
    Easy: [
        function fromFactors(rng) {
            const P = pairOf(rng, { shared: [2, 10], times: [2, 5], most: 50 }), v = P && factorVenn(P.a, P.b);
            return P && fits(v) ? { clue: rc(rng, [`The diagram shows the factors of $${P.a}$ and $${P.b}$. What is their highest common factor?`, `Use the diagram to find the HCF of $${P.a}$ and $${P.b}$.`]), ...number(P.H), worked: `The common factors are ${andList(v.ab)}, and the largest is $${P.H}$`, diagram: numberVenn([`Factors of ${P.a}`, `Factors of ${P.b}`], v) } : null;
        },
        function missingFactor(rng) {
            const P = pairOf(rng, { shared: [4, 12], times: [2, 5], most: 60 }), v = P && factorVenn(P.a, P.b);
            if (!P || !fits(v)) return null;
            const k = rc(rng, ['a', 'ab', 'b']), i = ri(rng, 0, v[k].length - 1), x = v[k][i];
            if (x === 1) return null;
            return { clue: `The diagram shows the factors of $${P.a}$ and $${P.b}$. Which factor is missing?`, ...number(x), worked: `$${x}$ is a factor of ${k === 'ab' ? `both $${P.a}$ and $${P.b}$` : `$${k === 'a' ? P.a : P.b}$ but not of $${k === 'a' ? P.b : P.a}$`}`, diagram: numberVenn([`Factors of ${P.a}`, `Factors of ${P.b}`], { ...v, [k]: v[k].map((n, j) => (j === i ? '?' : n)) }) };
        },
        function blocks(rng) {
            const P = twoOf(rng, 3, 15, 60);
            return P && P.L / P.a < 11 ? { clue: rc(rng, [`Blocks $${P.a}$ cm long and blocks $${P.b}$ cm long are placed in two rows until the ends line up. How long is each row?`, `Two rows of blocks start together and end together. How long are the rows?`]), ...number(P.L, ' cm'), worked: `$${P.L / P.a} \\times ${P.a} = ${P.L}$ and $${P.L / P.b} \\times ${P.b} = ${P.L}$, so the rows are $${P.L}$ cm long`, diagram: rows(P.a, P.b, 'cm', '? cm') } : null;
        },
        function multiples(rng) {
            const P = twoOf(rng, 2, 12, 48), k = 6;
            return P && P.L <= k * P.a ? { clue: rc(rng, [`The table shows multiples of $${P.a}$ and $${P.b}$. What is their lowest common multiple?`, `Use the table to find the LCM of $${P.a}$ and $${P.b}$.`]), ...number(P.L), worked: `$${P.L}$ is the first number that is in both rows`, diagram: table(['Multiples of', ...range(1, k).map(() => '')], [P.a, P.b].map(n => [n, ...range(1, k).map(i => n * i)])) } : null;
        },
        function square(rng) {
            const P = pairOf(rng, { shared: [3, 12], times: [2, 5], most: 48 });
            return P && P.a > P.b ? { clue: rc(rng, ['This rectangle is cut into equal squares with nothing left over. What is the side length of the largest squares that can be used?', 'What is the side length of the largest squares that fit exactly along both sides of this rectangle?']), ...number(P.H, ' cm'), worked: `The side must be a factor of both $${P.a}$ and $${P.b}$. The largest is $${P.H}$ cm`, diagram: rectangle(P.a, P.b) } : null;
        },
    ],
    Medium: [
        function vennHcf(rng) {
            const P = pairOf(rng, { shared: [6, 30], times: [2, 9], most: 200, long: 3000 }), v = P && sharedPrimes(P.a, P.b);
            return P && P.a < P.b && [P.a, P.b].every(n => primesOf(n).length > 2 && primesOf(n).pop() < 12) && fits(v) && v.ab.length < 5 ? { clue: rc(rng, [`The diagram shows the prime factors of $${P.a}$ and $${P.b}$. Use it to find their HCF.`, `Use the diagram to find the highest common factor of $${P.a}$ and $${P.b}$.`]), ...number(P.H), worked: `Multiply the prime factors in the overlap: $${productTex(P.H)}${isPrime(P.H) ? '' : ` = ${P.H}`}$`, diagram: vennOf(P.a, P.b, v) } : null;
        },
        function vennLcm(rng) {
            const P = pairOf(rng, { shared: [4, 20], times: [2, 7], most: 120, long: 700 }), v = P && sharedPrimes(P.a, P.b);
            return P && P.a < P.b && [P.a, P.b].every(n => primesOf(n).length > 2 && primesOf(n).pop() < 12) && fits(v) && v.ab.length < 5 ? { clue: rc(rng, [`The diagram shows the prime factors of $${P.a}$ and $${P.b}$. Use it to find their LCM.`, `Use the diagram to find the lowest common multiple of $${P.a}$ and $${P.b}$.`]), ...number(P.L), worked: `Multiply every number in the diagram once: $${[...v.a, ...v.ab, ...v.b].join(' \\times ')} = ${P.L}$`, diagram: vennOf(P.a, P.b, v) } : null;
        },
        function vennNumbers(rng) {
            const P = pairOf(rng, { shared: [4, 20], times: [2, 7], most: 150, long: 2000 }), v = P && sharedPrimes(P.a, P.b);
            return P && [P.a, P.b].every(n => primesOf(n).length > 2 && primesOf(n).pop() < 12) && fits(v) && v.ab.length < 5 ? { clue: 'The diagram shows the prime factors of two numbers, $M$ and $N$. Find $M$ and $N$.', answer: `M = ${P.a}, N = ${P.b}`, answerDisplay: `$M = ${P.a}$, $N = ${P.b}$`, worked: `Multiply the numbers in each circle: $${[...v.a, ...v.ab].join(' \\times ')} = ${P.a}$ and $${[...v.ab, ...v.b].join(' \\times ')} = ${P.b}$`, diagram: vennOf(P.a, P.b, v, ['M', 'N']) } : null;
        },
        function twoTrees(rng) {
            const P = pairOf(rng, { shared: [4, 24], times: [2, 7], most: 120, long: 900 }), low = rng() < 0.5;
            if (!P || P.a > P.b || ![P.a, P.b].every(n => primesOf(n).length > 2 && primesOf(n).length < 5 && primesOf(n).pop() < 8)) return null;
            return { clue: `Use the factor trees to find the ${low ? 'lowest common multiple' : 'highest common factor'} of $${P.a}$ and $${P.b}$.`, ...number(low ? P.L : P.H), worked: low ? lcmSteps(P.a, P.b) : hcfSteps(P.a, P.b), diagram: factorTree(treeOf(rng, P.a), treeOf(rng, P.b)) };
        },
        function largestSquare(rng) {
            const P = pairOf(rng, { shared: [12, 40], times: [2, 7], most: 240, long: 9000 });
            return P && P.a > P.b && P.a < 3 * P.b ? { clue: rc(rng, ['This rectangular sheet of card is cut into equal squares with none left over. Find the side length of the largest possible squares.', 'A floor this size is covered exactly with equal square tiles. What is the longest the side of a tile can be?']), ...number(P.H, ' cm'), worked: hcfSteps(P.a, P.b), diagram: rectangle(P.a, P.b) } : null;
        },
        function smallestSquare(rng) {
            const P = twoOf(rng, 6, 30, 180);
            return P && P.b < 3 * P.a && P.L > 35 && gcd(P.a, P.b) > 1 ? { clue: rc(rng, ['Tiles this size are all laid the same way round to make a square. What is the side length of the smallest square that can be made?', 'Equal rectangles like this one, all the same way round, make a square. Find the side length of the smallest possible square.']), ...number(P.L, ' cm'), worked: lcmSteps(P.a, P.b), diagram: rectangle(P.b, P.a) } : null;
        },
    ],
    Hard: [
        function howManySquares(rng) {
            const P = pairOf(rng, { shared: [8, 40], times: [2, 9], most: 300, long: 20000 }), n = P && P.a / P.H * P.b / P.H;
            return P && P.a > P.b && P.a < 3 * P.b && n < 60 ? { clue: 'This sheet is cut into equal squares that are as large as possible, with nothing left over. How many squares are there?', ...number(n), worked: `The HCF of $${P.a}$ and $${P.b}$ is $${P.H}$, so each side is $${P.H}$ cm. There are $${P.a / P.H} \\times ${P.b / P.H} = ${n}$ squares`, diagram: rectangle(P.a, P.b) } : null;
        },
        function howManyTiles(rng) {
            const P = twoOf(rng, 6, 30, 200), n = P && P.L / P.a * P.L / P.b;
            return P && P.b < 3 * P.a && n < 60 && gcd(P.a, P.b) > 1 ? { clue: 'Tiles this size, all laid the same way round, make the smallest possible square. How many tiles are used?', ...number(n), worked: `The LCM of $${P.a}$ and $${P.b}$ is $${P.L}$, so the square has sides of $${P.L}$ cm. There are $${P.L / P.b} \\times ${P.L / P.a} = ${n}$ tiles`, diagram: rectangle(P.b, P.a) } : null;
        },
        function cubes(rng) {
            const g = ri(rng, 2, 12), k = shuffled(rng, range(2, 7)).slice(0, 3).sort((a, b) => b - a), n = k.reduce((a, b) => a * b), v = k.map(x => g * x);
            return k.reduce(gcd) === 1 && n < 130 && v[0] < 73 && k[0] <= 3 * k[2] ? { clue: 'This box is filled exactly with equal cubes that are as large as possible. How many cubes are there?', ...number(n), worked: `The HCF of ${andList(v)} is $${g}$, so each edge is $${g}$ cm. There are $${k.join(' \\times ')} = ${n}$ cubes`, diagram: box(v[0], v[2], v[1]) } : null;
        },
        function posts(rng) {
            const g = rc(rng, [2, 3, 4, 5, 6, 8]), k = Array.from({ length: 3 }, () => ri(rng, 3, 11)), v = k.map(x => g * x), [a, b, c] = v;
            return k.reduce(gcd) === 1 && new Set(k).size === 3 && a + b > 1.25 * c && a + c > 1.25 * b && b + c > 1.25 * a && Math.max(...v) < 70 ? { clue: 'A park with this shape has a post at each corner and more posts along the sides. All the posts are the same whole number of metres apart, and as far apart as possible. How many posts are there?', ...number(sum(k)), worked: `The HCF of ${andList(v)} is $${g}$, so the posts are $${g}$ m apart. The perimeter is $${sum(v)}$ m, and $${sum(v)} \\div ${g} = ${sum(k)}$`, diagram: polygonShape(v, 'm') } : null;
        },
        function missingPrime(rng) {
            const P = pairOf(rng, { shared: [4, 20], times: [2, 7], most: 150, long: 2000 }), v = P && sharedPrimes(P.a, P.b), low = rng() < 0.6;
            if (!P || ![P.a, P.b].every(n => primesOf(n).length > 2 && primesOf(n).pop() < 12) || !fits(v) || v.ab.length > 4 || (!low && v.ab.length < 2)) return null;
            const k = low ? rc(rng, ['a', 'b']) : 'ab', i = ri(rng, 0, v[k].length - 1), x = v[k][i], M = low ? P.L : P.H, rest = M / x;
            return { clue: `The diagram shows the prime factors of two numbers. Their ${low ? 'LCM' : 'HCF'} is $${M}$. Find the missing prime factor and the two numbers.`, answer: `${x}, ${P.a} and ${P.b}`, answerDisplay: `$${x}$; the numbers are $${P.a}$ and $${P.b}$`, worked: `The other numbers ${low ? 'in the diagram' : 'in the overlap'} multiply to $${rest}$, and $${M} \\div ${rest} = ${x}$. Then multiply the numbers in each circle`, diagram: vennOf(P.a, P.b, { ...v, [k]: v[k].map((n, j) => (j === i ? '?' : n)) }, ['M', 'N']) };
        },
        function tileCost(rng) {
            const g = rc(rng, [30, 40, 45, 50, 60]), [p, q] = rc(rng, [[5, 4], [6, 5], [7, 4], [7, 5], [7, 6], [8, 5], [8, 7], [9, 5], [9, 7], [5, 3], [9, 8]]), a = g * p, b = g * q, price = rc(rng, g < 45 ? [4, 5, 6] : [6, 8, 9, 12]), m = (v) => `${v / 100} m`;
            return a % 10 === 0 && b % 10 === 0 ? { clue: `This floor is covered with square tiles that are as large as possible, with none cut. Each tile costs $\\$${price}$. Find the total cost of the tiles.`, ...dollars(p * q * price), worked: `The floor is $${a}$ cm by $${b}$ cm. The HCF is $${g}$, so $${p} \\times ${q} = ${p * q}$ tiles are needed. $${p * q} \\times \\$${price} = \\$${p * q * price}$`, diagram: rectangle(a, b, '', { 0: m(a), 1: m(b) }) } : null;
        },
        function blocksLater(rng) {
            const P = twoOf(rng, 4, 15, 60), k = ri(rng, 3, 8);
            return P && P.L / P.a < 11 ? { clue: `The ends of these two rows of blocks have just lined up. The rows are continued in the same way until they are $${P.L * k / 100}$ m long. How many times do the ends line up altogether?`, ...number(k), worked: `The ends line up every $${P.L}$ cm, the LCM of $${P.a}$ and $${P.b}$. $${P.L * k} \\div ${P.L} = ${k}$`, diagram: rows(P.a, P.b, 'cm') } : null;
        },
    ],
};

const from = (skill) => ({ exclusive: false, fn: (rng, diff) => { const kind = rc(rng, skill[diff]), q = attempt(() => kind(rng)); return q && { ...q, exact: true }; } });

export const EXAM_OPS = {
    'Indices': {
        'divisibility': from(divisibility),
        'primes': from(primes),
        'hcf-lcm': from(hcfLcm),
    },
};
