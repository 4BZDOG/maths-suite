// generators/topics/senior/adv11Chance.js — Year 11 Advanced, Probability and data (MAV-11-09, MAV-11-10).
// The two-way tables, displays and summary statistics come from Standard; set notation, the addition
// rule, conditional probability, independence and random variables are written here.
//   Easy   — one set, one formula
//   Medium — a rearranged formula, a tree or table read backwards
//   Hard   — independence, a reversed condition, an unknown probability

import { mcq, rc, rcFresh, ri, round, shuffled, gcd } from '../../genUtils.js';
import { fraction, fracTex } from '../../shared/answers.js';
import { amount, merged, only, say, table } from '../../shared/senior.js';
import { times, sum } from '../../shared/summary.js';
import { CHANCE_2 } from './std12Chance.js';
import { DATA_KINDS } from './std11Data.js';
import { SUMMARY_KINDS } from './std11Summary.js';

const set = (list) => (list.length ? `\\{${list.join(', ')}\\}` : '\\varnothing');
const sayTex = (t) => say(`$${t}$`);
const over = (a, b) => `\\frac{${a}}{${b}}`;
const simplest = (a, b) => (gcd(a, b) > 1 ? `${over(a, b)} = ${fracTex(a, b)}` : over(a, b));
const upTo = (N) => Array.from({ length: N }, (_, i) => i + 1);
const RULES = [['multiples of 3', (x) => x % 3 === 0], ['multiples of 4', (x) => x % 4 === 0], ['even numbers', (x) => x % 2 === 0], ['odd numbers', (x) => x % 2 === 1], ['prime numbers', (x) => x > 1 && upTo(x).filter(d => x % d === 0).length === 2], ['square numbers', (x) => Number.isInteger(Math.sqrt(x))], ['factors of 12', (x) => 12 % x === 0], ['numbers less than 6', (x) => x < 6], ['multiples of 5', (x) => x % 5 === 0], ['numbers greater than 7', (x) => x > 7]];
const words = (t) => t.replace(/\d+/g, '$$$&$$');
/** Two sets of whole numbers from 1 to N, with their overlap. */
function numberSets(rng) {
    const N = rc(rng, [10, 12, 15]), [p, q] = shuffled(rng, RULES).slice(0, 2), U = upTo(N), A = U.filter(p[1]), B = U.filter(q[1]), both = A.filter(x => B.includes(x));
    return both.length && both.length < Math.min(A.length, B.length) ? { N, U, A, B, both, a: words(p[0]), b: words(q[0]) } : null;
}
const count = (rng) => { const a = ri(rng, 3, 20), ab = ri(rng, 2, 12), b = ri(rng, 3, 20), out = ri(rng, 2, 15); return { a, ab, b, out, A: a + ab, B: b + ab, N: a + ab + b + out }; };
const venn = (V, more = {}) => ({ type: 'venn', essential: true, labels: ['A', 'B'], total: V.N, regions: { a: V.a, ab: V.ab, b: V.b, out: V.out }, ...more });
const TWO = [['students', 'study music', 'play sport', 'M', 'S'], ['people', 'drink tea', 'drink coffee', 'T', 'C'], ['customers', 'buy bread', 'buy milk', 'B', 'M'], ['tourists', 'surf', 'hike', 'S', 'H'], ['workers', 'drive', 'work on weekends', 'D', 'W']];

// ── Sets and Venn diagrams ──────────────────────────────────────────────────────
const SETS = {
    Easy: [
        function listSet(rng) {
            const S = numberSets(rng); if (!S) return null;
            const op = rc(rng, ['\\cap', '\\cup']), r = op === '\\cap' ? S.both : S.U.filter(x => S.A.includes(x) || S.B.includes(x));
            return { clue: `From the whole numbers $1$ to $${S.N}$, $A$ is the set of ${S.a} and $B$ is the set of ${S.b}. List $A ${op} B$.`, ...sayTex(set(r)), worked: `$A = ${set(S.A)}$ and $B = ${set(S.B)}$. Take the numbers in ${op === '\\cap' ? 'both sets' : 'either set'}` };
        },
        function complementSet(rng) {
            const N = rc(rng, [8, 9, 10, 12]), [t, f] = rc(rng, RULES), A = upTo(N).filter(f), r = upTo(N).filter(x => !f(x));
            return r.length < 2 || A.length < 2 ? null : { clue: `The universal set is the whole numbers from $1$ to $${N}$, and $A$ is the set of ${words(t)}. List $\\overline{A}$.`, ...sayTex(set(r)), worked: `$A = ${set(A)}$. The complement is everything else: $${set(r)}$` };
        },
        function countUnion(rng) {
            const V = count(rng);
            return { clue: `$n(A) = ${V.A}$, $n(B) = ${V.B}$ and $n(A \\cap B) = ${V.ab}$. Find $n(A \\cup B)$.`, ...amount(V.A + V.B - V.ab), worked: `The overlap is counted twice, so take it away once: $${V.A} + ${V.B} - ${V.ab} = ${V.A + V.B - V.ab}$` };
        },
        function trueStatement(rng) {
            const a = ri(rng, 1, 5), b = a + ri(rng, 1, 3), c = b + ri(rng, 1, 3), S = `\\{${a}, ${b}, ${c}\\}`;
            return { ...mcq(rng, `If $A = ${S}$, which statement is true?`, [rc(rng, [`$\\{${a}, ${c}\\} \\subset A$`, `$${b} \\in A$`, `$n(A) = 3$`]), `$${c + 1} \\in A$`, `$n(A) = ${c}$`, `$${a} \\notin A$`]), worked: `$A$ has $3$ elements: $${a}$, $${b}$ and $${c}$. The sign $\\in$ means "is an element of", and $\\subset$ means "is a subset of"` };
        },
        function shadedName(rng) {
            const all = [[['ab'], 'A \\cap B', 'the overlap'], [['a', 'ab', 'b'], 'A \\cup B', 'everything in either circle'], [['out'], '\\overline{A \\cup B}', 'everything outside both circles'], [['a'], 'A \\cap \\overline{B}', 'the part of A that is not in B'], [['b'], '\\overline{A} \\cap B', 'the part of B that is not in A'], [['b', 'out'], '\\overline{A}', 'everything outside A']], [s, t, w] = rcFresh(rng, all, 'adv shade');
            return { ...mcq(rng, 'Which set is shaded?', [`$${t}$`, ...shuffled(rng, all.filter(x => x[1] !== t)).slice(0, 3).map(x => `$${x[1]}$`)]), worked: `The shading covers ${w}`, diagram: { type: 'venn', essential: true, labels: ['A', 'B'], regions: {}, shade: s } };
        },
    ],
    Medium: [
        function findOverlap(rng) {
            const V = count(rng);
            return { clue: `$n(A) = ${V.A}$, $n(B) = ${V.B}$ and $n(A \\cup B) = ${V.N - V.out}$. Find $n(A \\cap B)$ and $n(A \\cap \\overline{B})$.`, ...say(`$${V.ab}$ and $${V.a}$`), worked: `$${V.A} + ${V.B} - ${V.N - V.out} = ${V.ab}$ are in both. $${V.A} - ${V.ab} = ${V.a}$ are in $A$ only` };
        },
        function vennOfSets(rng) {
            const S = numberSets(rng); if (!S) return null;
            const r = S.U.filter(x => !S.A.includes(x) && !S.B.includes(x)), pick = (L) => String(L.length);
            return !r.length ? null : { clue: `The universal set is the whole numbers from $1$ to $${S.N}$. $A$ is the set of ${S.a} and $B$ is the set of ${S.b}. Draw a Venn diagram showing how many are in each region, and list $\\overline{A \\cup B}$.`, ...sayTex(set(r)), worked: `$A \\cap B = ${set(S.both)}$. Neither set holds $${r.join(', ')}$`, answerDiagram: { type: 'venn', essential: true, labels: ['A', 'B'], total: S.N, regions: { a: pick(S.A.filter(x => !S.B.includes(x))), ab: pick(S.both), b: pick(S.B.filter(x => !S.A.includes(x))), out: pick(r) } } };
        },
        function deMorgan(rng) {
            const [q, r] = rcFresh(rng, [['\\overline{A \\cup B}', '\\overline{A} \\cap \\overline{B}'], ['\\overline{A \\cap B}', '\\overline{A} \\cup \\overline{B}'], ['\\overline{A} \\cap \\overline{B}', '\\overline{A \\cup B}'], ['\\overline{A} \\cup \\overline{B}', '\\overline{A \\cap B}']], 'adv morgan'), both = /overline\{A \\cup|cap \\overline/.test(q);
            return { ...mcq(rng, `Which set is always equal to $${q}$?`, [`$${r}$`, ...['A \\cap B', 'A \\cup B', both ? '\\overline{A \\cap B}' : '\\overline{A \\cup B}'].map(t => `$${t}$`)]), worked: both ? 'Both name the elements that are in neither set' : 'Both name the elements that are not in the overlap' };
        },
        function probFromVenn(rng) {
            const V = count(rng), [t, v, w] = rcFresh(rng, [['A \\cap \\overline{B}', 'a', 'only in $A$'], ['\\overline{A}', 'na', 'outside $A$'], ['\\overline{A \\cup B}', 'out', 'outside both'], ['A \\cup B', 'u', 'in at least one']], 'adv pvenn'), k = { a: V.a, na: V.b + V.out, out: V.out, u: V.a + V.ab + V.b }[v];
            return { clue: `One element is chosen at random from those in the Venn diagram. Find $P(${t})$.`, ...fraction(k, V.N), worked: `$${k}$ of the $${V.N}$ are ${w}: $${simplest(k, V.N)}$`, diagram: venn(V) };
        },
        function surveySets(rng) {
            const V = count(rng), [who, x, y, X, Y] = rcFresh(rng, TWO, 'adv survey');
            return { clue: `Of $${V.N}$ ${who}, $${V.A}$ ${x} ($${X}$), $${V.B}$ ${y} ($${Y}$) and $${V.out}$ do neither. Find $n(${X} \\cap ${Y})$.`, ...amount(V.ab), worked: `$n(${X} \\cup ${Y}) = ${V.N} - ${V.out} = ${V.N - V.out}$. $${V.A} + ${V.B} - ${V.N - V.out} = ${V.ab}$`, answerDiagram: { ...venn(V), labels: [X, Y] } };
        },
    ],
    Hard: [
        function unknownRegions(rng) {
            const x = ri(rng, 3, 9), a = ri(rng, 2, 3), p = ri(rng, 2, 9), q = ri(rng, 2, 9), N = a * x + x + (x + p) + q;
            return { clue: `In a Venn diagram, $n(A \\cap B) = x$, $n(A \\cap \\overline{B}) = ${a}x$, $n(\\overline{A} \\cap B) = x + ${p}$ and $n(\\overline{A \\cup B}) = ${q}$. There are $${N}$ elements in all. Find $n(A)$.`, ...amount(a * x + x), worked: `$${a}x + x + (x + ${p}) + ${q} = ${N}$\n$${a + 2}x = ${(a + 2) * x}$, so $x = ${x}$\n$n(A) = ${a} \\times ${x} + ${x} = ${a * x + x}$` };
        },
        function leastOverlap(rng) {
            const N = 10 * ri(rng, 3, 9), A = ri(rng, Math.ceil(N * 0.55), N - 4), B = ri(rng, Math.ceil(N * 0.5), N - 3), [who, x, y] = rcFresh(rng, TWO, 'adv least');
            return A === B ? null : { clue: `Of $${N}$ ${who}, $${A}$ ${x} and $${B}$ ${y}. What are the least and greatest numbers that could do both?`, ...say(`Least $${A + B - N}$, greatest $${Math.min(A, B)}$`), worked: `Everyone in at least one group: $${A} + ${B} - ${N} = ${A + B - N}$\nThe smaller group inside the larger one: $${Math.min(A, B)}$` };
        },
        function subsets(rng) {
            const n = ri(rng, 3, 6), k = ri(rng, 1, 2), S = upTo(n);
            return { clue: `How many subsets does $${set(S)}$ have? How many of them contain ${k === 1 ? 'the element $1$' : 'both $1$ and $2$'}?`, ...say(`$${2 ** n}$ and $${2 ** (n - k)}$`), worked: `Each of the $${n}$ elements is in or out: $2^${n} = ${2 ** n}$\nWith ${k === 1 ? 'one element' : 'two elements'} fixed, $${n - k}$ are left to choose: $2^${n - k} = ${2 ** (n - k)}$` };
        },
        function intervalsSets(rng) {
            const a = ri(rng, -5, 0), b = a + ri(rng, 3, 6), c = ri(rng, a + 1, b - 1), d = b + ri(rng, 1, 5);
            return { clue: `$A = [${a}, ${b}]$ and $B = (${c}, ${d}]$ are sets of real numbers. Write $A \\cap B$ and $A \\cup B$ as intervals.`, ...say(`$(${c}, ${b}]$ and $[${a}, ${d}]$`), worked: `A number in both is more than $${c}$ and at most $${b}$\nTogether the intervals run from $${a}$ to $${d}$ with no gap\nA round bracket leaves its end out, and a square one keeps it` };
        },
    ],
};

// ── Addition rule, conditional probability and independence ─────────────────────
const dp = (v) => String(round(v, 4));
const CONDITIONAL = {
    Easy: [
        function additionRule(rng) {
            const ab = ri(rng, 5, 25), a = ab + ri(rng, 5, 30), b = ab + ri(rng, 5, 30), u = a + b - ab;
            return u > 97 ? null : { clue: `$P(A) = ${dp(a / 100)}$, $P(B) = ${dp(b / 100)}$ and $P(A \\cap B) = ${dp(ab / 100)}$. Find $P(A \\cup B)$.`, ...amount(dp(u / 100)), worked: `$P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$. $${dp(a / 100)} + ${dp(b / 100)} - ${dp(ab / 100)} = ${dp(u / 100)}$` };
        },
        function exclusive(rng) {
            const a = ri(rng, 10, 50), b = ri(rng, 10, 45);
            return a === b ? null : { clue: `$A$ and $B$ are mutually exclusive, $P(A) = ${dp(a / 100)}$ and $P(B) = ${dp(b / 100)}$. Find $P(A \\cup B)$.`, ...amount(dp((a + b) / 100)), worked: `They cannot both happen, so $P(A \\cap B) = 0$. $${dp(a / 100)} + ${dp(b / 100)} = ${dp((a + b) / 100)}$` };
        },
        function formulaGiven(rng) {
            const b = rc(rng, [20, 25, 40, 50, 60, 80]), p = rc(rng, [10, 20, 25, 30, 40, 50, 60, 75]), ab = b * p / 100;
            return !Number.isInteger(ab) ? null : { clue: `$P(A \\cap B) = ${dp(ab / 100)}$ and $P(B) = ${dp(b / 100)}$. Find $P(A | B)$.`, ...amount(dp(p / 100)), worked: `$P(A | B) = \\frac{P(A \\cap B)}{P(B)}$. $\\frac{${dp(ab / 100)}}{${dp(b / 100)}} = ${dp(p / 100)}$` };
        },
        function givenVenn(rng) {
            const V = count(rng), A = rng() < 0.5;
            return { clue: `One element is chosen at random from the Venn diagram. Find $P(${A ? 'B | A' : 'A | B'})$.`, ...fraction(V.ab, A ? V.A : V.B), worked: `Use only the $${A ? V.A : V.B}$ elements of $${A ? 'A' : 'B'}$. Of these, $${V.ab}$ are also in $${A ? 'B' : 'A'}$: $${simplest(V.ab, A ? V.A : V.B)}$`, diagram: venn(V) };
        },
        function diceGiven(rng) {
            const [g, G] = rcFresh(rng, [['even', [2, 4, 6]], ['odd', [1, 3, 5]], ['greater than $2$', [3, 4, 5, 6]], ['less than $5$', [1, 2, 3, 4]], ['at least $3$', [3, 4, 5, 6]]], 'adv die given'), [e, f] = rc(rng, [['a prime number', (x) => [2, 3, 5].includes(x)], ['greater than $3$', (x) => x > 3], ['a multiple of $3$', (x) => x % 3 === 0], ['a factor of $6$', (x) => 6 % x === 0]]), k = G.filter(f);
            return !k.length || k.length === G.length ? null : { clue: `A die is rolled and the number is ${g}. Given this, what is the probability that it is ${e}?`, ...fraction(k.length, G.length), worked: `The possible numbers are now $${G.join(', ')}$. Of these, $${k.join(', ')}$ ${k.length === 1 ? 'fits' : 'fit'}: $${simplest(k.length, G.length)}$` };
        },
    ],
    Medium: [
        function productForm(rng) {
            const a = rc(rng, [20, 30, 40, 50, 60, 70, 80]), p = rc(rng, [10, 20, 30, 40, 50, 60, 90]), ab = a * p / 100, b = ab + ri(rng, 4, 25);
            return b + a - ab > 95 ? null : { clue: `$P(A) = ${dp(a / 100)}$, $P(B) = ${dp(b / 100)}$ and $P(B | A) = ${dp(p / 100)}$. Find $P(A \\cup B)$.`, ...amount(dp((a + b - ab) / 100)), worked: `$P(A \\cap B) = ${dp(a / 100)} \\times ${dp(p / 100)} = ${dp(ab / 100)}$. $${dp(a / 100)} + ${dp(b / 100)} - ${dp(ab / 100)} = ${dp((a + b - ab) / 100)}$` };
        },
        function independentTest(rng) {
            const a = rc(rng, [20, 30, 40, 50, 60]), b = rc(rng, [10, 20, 30, 50, 70]), d = rc(rng, [0, 0, 2, -2, 5]), ab = a * b / 100 + d;
            return ab <= 0 || ab >= Math.min(a, b) ? null : { clue: `$P(A) = ${dp(a / 100)}$, $P(B) = ${dp(b / 100)}$ and $P(A \\cap B) = ${dp(ab / 100)}$. Are $A$ and $B$ independent? Show why.`, ...say(d ? 'No' : 'Yes'), worked: `$P(A) \\times P(B) = ${dp(a / 100)} \\times ${dp(b / 100)} = ${dp(a * b / 1e4)}$. This is ${d ? 'not ' : ''}equal to $P(A \\cap B)$` };
        },
        function independentUnion(rng) {
            const a = 10 * ri(rng, 2, 8), b = 10 * ri(rng, 2, 8);
            return { clue: `$A$ and $B$ are independent, $P(A) = ${dp(a / 100)}$ and $P(B) = ${dp(b / 100)}$. Find $P(A \\cup B)$.`, ...amount(dp((a + b) / 100 - a * b / 1e4)), worked: `$P(A \\cap B) = ${dp(a / 100)} \\times ${dp(b / 100)} = ${dp(a * b / 1e4)}$. $${dp(a / 100)} + ${dp(b / 100)} - ${dp(a * b / 1e4)} = ${dp((a + b) / 100 - a * b / 1e4)}$` };
        },
        function surveyGiven(rng) {
            const V = count(rng), [who, x, y] = rcFresh(rng, TWO, 'adv given');
            return { clue: `Of $${V.N}$ ${who}, $${V.A}$ ${x}, $${V.B}$ ${y} and $${V.ab}$ do both. One is chosen at random. Given that they ${y}, find the probability that they do not ${x}.`, ...fraction(V.b, V.B), worked: `$${V.B} - ${V.ab} = ${V.b}$ of the $${V.B}$ do not: $${simplest(V.b, V.B)}$` };
        },
        function twoDraws(rng) {
            const r = ri(rng, 3, 8), b = ri(rng, 3, 8), T = r + b, [c, d] = shuffled(rng, ['red', 'blue', 'green', 'white']);
            return { clue: `A bag holds $${r}$ ${c} and $${b}$ ${d} marbles. Two are drawn without replacement. Find the probability that the second is ${d}, given that the first is ${c}. Then find the probability that the first is ${c} and the second is ${d}.`, ...say(`$${fracTex(b, T - 1)}$ and $${fracTex(r * b, T * (T - 1))}$`), worked: `After one ${c} marble, $${b}$ of the $${T - 1}$ left are ${d}: $${simplest(b, T - 1)}$. $${over(r, T)} \\times ${over(b, T - 1)} = ${over(r * b, T * (T - 1))}$${gcd(r * b, T * (T - 1)) > 1 ? `, or $${fracTex(r * b, T * (T - 1))}$` : ''}` };
        },
    ],
    Hard: [
        function reverseTree(rng) {
            const p = rc(rng, [10, 20, 30, 40, 60]), a = rc(rng, [80, 90, 95, 70]), c = rc(rng, [5, 10, 20, 30]), x = p * a, y = (100 - p) * c, [t, G, E] = rcFresh(rng, [['machine X', 'parts', 'pass the test'], ['supplier X', 'seeds', 'sprout'], ['nursery X', 'plants', 'survive'], ['farm X', 'eggs', 'are large']], 'adv reverse'), O = t.replace('X', 'Y');
            return { clue: `${t[0].toUpperCase() + t.slice(1)} supplies $${p}$% of the ${G} and ${O} the rest. Of those from ${t}, $${a}$% ${E}; from ${O}, $${c}$% ${E}. One of the ${G} that ${E} is chosen. Find the probability that it came from ${t}.`, ...fraction(x, x + y), worked: `From ${t} and ${E}: $${p / 100} \\times ${a / 100} = ${x / 1e4}$\nFrom ${O} and ${E}: $${(100 - p) / 100} \\times ${c / 100} = ${y / 1e4}$\n$\\frac{${x / 1e4}}{${x / 1e4} + ${y / 1e4}} = ${fracTex(x, x + y)}$` };
        },
        function findForIndependent(rng) {
            const a = rc(rng, [20, 25, 40, 50, 60]), b = rc(rng, [20, 30, 40, 50, 70, 80]), u = (a + b) / 100 - a * b / 1e4;
            return { clue: `$A$ and $B$ are independent, $P(A) = ${dp(a / 100)}$ and $P(A \\cup B) = ${dp(u)}$. Find $P(B)$.`, ...amount(dp(b / 100)), worked: `Let $P(B) = p$. Then $${dp(u)} = ${dp(a / 100)} + p - ${dp(a / 100)}p$\n$${dp(u - a / 100)} = ${dp(1 - a / 100)}p$\n$p = ${dp(b / 100)}$` };
        },
        function exclusiveOrIndependent(rng) {
            const a = 10 * ri(rng, 2, 5), b = 10 * ri(rng, 2, 4);
            return a + b > 100 ? null : { clue: `$P(A) = ${dp(a / 100)}$ and $P(B) = ${dp(b / 100)}$. Find $P(A \\cup B)$ if $A$ and $B$ are (i) mutually exclusive, (ii) independent. Can they be both?`, ...say(`(i) $${dp((a + b) / 100)}$ (ii) $${dp((a + b) / 100 - a * b / 1e4)}$; no`), worked: `(i) $${dp(a / 100)} + ${dp(b / 100)} = ${dp((a + b) / 100)}$\n(ii) $${dp((a + b) / 100)} - ${dp(a / 100)} \\times ${dp(b / 100)} = ${dp((a + b) / 100 - a * b / 1e4)}$\nExclusive needs $P(A \\cap B) = 0$, but independent needs $${dp(a * b / 1e4)}$` };
        },
        function tableIndependent(rng) {
            const r = ri(rng, 2, 6), s = ri(rng, 2, 6), m = ri(rng, 2, 7), k = ri(rng, 2, 7), d = rc(rng, [0, 0, 3, -2]), a = r * m + d, b = r * k - d, c = s * m, e = s * k, N = a + b + c + e;
            return r === s || m === k || a < 2 || b < 2 ? null : { clue: 'The table counts some people by age group and by whether they vote early. Are "under 30" and "votes early" independent? Compare two probabilities.', ...say((a * N === (a + b) * (a + c)) ? 'Yes' : 'No'), worked: `$P(\\text{early} | \\text{under 30}) = ${over(a, a + b)}$\n$P(\\text{early}) = ${over(a + c, N)}$\n${a * N === (a + b) * (a + c) ? `Both are $${fracTex(a, a + b)}$, so being under $30$ makes no difference` : 'These are not equal, so the events depend on each other'}`, diagram: table(['', 'Early', 'Not early'], [['Under 30', a, b], ['30 or over', c, e]].map(R => R.map(String))) };
        },
        function atLeastGiven(rng) {
            const k = ri(rng, 2, 4), a = ri(rng, 1, 2);
            return { clue: `A fair coin is tossed $${k}$ times. Given that there is at least ${a === 1 ? 'one head' : 'two heads'}, find the probability that every toss is a head.`, ...fraction(1, a === 1 ? 2 ** k - 1 : 2 ** k - 1 - k), worked: `There are $2^${k} = ${2 ** k}$ equally likely results\n${a === 1 ? `Only $1$ has no heads, so $${2 ** k - 1}$ are left` : `$1$ has no heads and $${k}$ have one head, so $${2 ** k - 1 - k}$ are left`}\nOne of these is all heads` };
        },
    ],
};

// ── Random variables and data types ─────────────────────────────────────────────
const KINDS = [['the number of goals in a match', 'Discrete'], ['the time taken to run $100$ m', 'Continuous'], ['the number of emails in a day', 'Discrete'], ['the height of a tree', 'Continuous'], ['the mass of a parcel', 'Continuous'], ['the number of seeds that sprout', 'Discrete'], ['the temperature at noon', 'Continuous'], ['the number shown on a die', 'Discrete'], ['the volume of water in a dam', 'Continuous'], ['the number of cars in a street', 'Discrete']];
const DATA = [['the colour of a car', 'Categorical nominal'], ['a T-shirt size: S, M, L or XL', 'Categorical ordinal'], ['the number of siblings', 'Numerical discrete'], ['the length of a fish', 'Numerical continuous'], ['a rating of poor, fair or good', 'Categorical ordinal'], ['the country where someone was born', 'Categorical nominal'], ['the number of steps in a staircase', 'Numerical discrete'], ['the time spent on homework', 'Numerical continuous'], ['a belt colour in judo, from beginner to expert', 'Categorical ordinal'], ['a postcode', 'Categorical nominal']];
const TYPES = ['Categorical nominal', 'Categorical ordinal', 'Numerical discrete', 'Numerical continuous'];
const WHAT = [['heads in $3$ tosses', 'Heads', [0, 1, 2, 3], 'sets of tosses'], ['calls to a help desk each hour', 'Calls', [0, 1, 2, 3, 4], 'hours'], ['faults found in each batch', 'Faults', [0, 1, 2, 3], 'batches'], ['goals scored in each match', 'Goals', [0, 1, 2, 3, 4], 'matches'], ['passengers in each taxi', 'Passengers', [1, 2, 3, 4], 'taxis']];
const freq = (rng, key) => { const [text, head, xs, who] = rcFresh(rng, WHAT, `adv rv ${key}`), f = xs.map(() => ri(rng, 3, 24)); return { text, head, xs, who, f, N: sum(f) }; };
const row = (F, v) => table(['x', ...F.xs.map(String)], v);
const RANDOM = {
    Easy: [
        function whichKind(rng) {
            const [w, k] = rcFresh(rng, KINDS, 'adv rv kind');
            return { clue: `$X$ is ${w}. Is $X$ a discrete or a continuous random variable?`, ...say(k), worked: k === 'Discrete' ? 'Its values can be counted, with gaps between them' : 'It is measured, and can take any value in an interval' };
        },
        function dataKind(rng) {
            const [w, k] = rcFresh(rng, DATA, 'adv data kind');
            return { ...mcq(rng, `What type of data is ${w}?`, [k, ...TYPES.filter(t => t !== k)]), worked: { 'Categorical nominal': 'It names a group, and the groups have no order', 'Categorical ordinal': 'It names a group, and the groups have a natural order', 'Numerical discrete': 'It is a number that is counted', 'Numerical continuous': 'It is a number that is measured' }[k] };
        },
        function valuesOf(rng) {
            const n = ri(rng, 2, 6), [w, v] = rcFresh(rng, [[`the number of heads when $${n}$ coins are tossed`, upTo(n + 1).map(x => x - 1)], ['the total when two six-sided dice are rolled', null], [`the number of girls in a family of $${n}$ children`, upTo(n + 1).map(x => x - 1)], ['the difference between the numbers on two six-sided dice', [0, 1, 2, 3, 4, 5]], [`the number of correct answers in a $${n}$-question quiz`, upTo(n + 1).map(x => x - 1)]], 'adv rv values');
            return { clue: `$X$ is ${w}. List the values that $X$ can take.`, ...sayTex(v ? set(v) : '\\{2, 3, 4, \\ldots, 12\\}'), worked: v ? `Count up in whole steps from the least, $${v[0]}$, to the greatest: $${v.join(', ')}$` : 'The least total is $1 + 1 = 2$, then $3$, $4$ and so on to $6 + 6 = 12$' };
        },
        function relativeFreq(rng) {
            const F = freq(rng, 'rel'), i = ri(rng, 0, F.xs.length - 1);
            return { clue: `The table shows the number of ${F.text}. Find the relative frequency of $x = ${F.xs[i]}$.`, ...fraction(F.f[i], F.N), worked: `Total: $${F.f.join(' + ')} = ${F.N}$. $${simplest(F.f[i], F.N)}$`, diagram: row(F, [['Frequency', ...F.f.map(String)]]) };
        },
        function cumulativeAt(rng) {
            const F = freq(rng, 'cum'), i = ri(rng, 1, F.xs.length - 2);
            return { clue: `The table shows the number of ${F.text}. Find the cumulative frequency at $x = ${F.xs[i]}$.`, ...amount(sum(F.f.slice(0, i + 1))), worked: `Add the frequencies up to $x = ${F.xs[i]}$: $${F.f.slice(0, i + 1).join(' + ')} = ${sum(F.f.slice(0, i + 1))}$`, diagram: row(F, [['Frequency', ...F.f.map(String)]]) };
        },
    ],
    Medium: [
        function missingRelative(rng) {
            const k = rc(rng, [4, 5]), p = times(k - 1, () => 5 * ri(rng, 1, 6)), q = 100 - sum(p), i = ri(rng, 0, k - 1), all = [...p]; all.splice(i, 0, q);
            return q < 5 || q > 60 ? null : { clue: 'The table shows the relative frequency of each value of $X$. Find the missing value.', ...amount(q / 100), worked: `The relative frequencies add to $1$: $1 - (${p.map(v => v / 100).join(' + ')}) = ${q / 100}$`, diagram: row({ xs: upTo(k) }, [['Relative frequency', ...all.map((v, j) => (j === i ? '?' : String(v / 100)))]]) };
        },
        function atLeastEstimate(rng) {
            const F = freq(rng, 'least'), i = ri(rng, 1, F.xs.length - 1), up = rng() < 0.5, part = up ? F.f.slice(i) : F.f.slice(0, i + 1);
            return sum(part) === F.N ? null : { clue: `The table shows the number of ${F.text}. Use it to estimate $P(X ${up ? '\\ge' : '\\le'} ${F.xs[i]})$.`, ...fraction(sum(part), F.N), worked: `$${part.join(' + ')} = ${sum(part)}$ out of $${F.N}$: $${simplest(sum(part), F.N)}$`.replace(/^\$(\d+) = \1\$/, '$$$1$$'), diagram: row(F, [['Frequency', ...F.f.map(String)]]) };
        },
        function fromCumulative(rng) {
            const F = freq(rng, 'back'), c = F.f.map((_, i) => sum(F.f.slice(0, i + 1))), i = ri(rng, 1, F.xs.length - 1);
            return { clue: `The table shows the cumulative frequencies for the number of ${F.text}. Find the frequency of $x = ${F.xs[i]}$.`, ...amount(F.f[i]), worked: `$${c[i]} - ${c[i - 1]} = ${F.f[i]}$`, diagram: row(F, [['Cumulative frequency', ...c.map(String)]]) };
        },
        function expectCount(rng) {
            const F = freq(rng, 'exp'), i = ri(rng, 0, F.xs.length - 1), m = ri(rng, 3, 9), T = F.N * m;
            return { clue: `The table shows the number of ${F.text}. In the next $${T}$ ${F.who}, how many would you expect with $x = ${F.xs[i]}$?`, ...amount(F.f[i] * m), worked: `$\\frac{${F.f[i]}}{${F.N}} \\times ${T} = ${F.f[i] * m}$`, diagram: row(F, [['Frequency', ...F.f.map(String)]]) };
        },
        function theoretical(rng) {
            const [w, xs, p, d] = rcFresh(rng, [['the number of heads when two coins are tossed', [0, 1, 2], [1, 2, 1], 4], ['the number of heads when three coins are tossed', [0, 1, 2, 3], [1, 3, 3, 1], 8], ['the greater number when two four-sided dice are rolled', [1, 2, 3, 4], [1, 3, 5, 7], 16], ['the total of two four-sided dice', [2, 3, 4, 5, 6, 7, 8], [1, 2, 3, 4, 3, 2, 1], 16], ['the difference between the numbers on two six-sided dice', [0, 1, 2, 3, 4, 5], [6, 10, 8, 6, 4, 2], 36]], 'adv rv theory'), i = ri(rng, 0, xs.length - 1);
            return { clue: `$X$ is ${w}. Find $P(X = ${xs[i]})$.`, ...fraction(p[i], d), worked: `Of the $${d}$ equally likely results, $${p[i]}$ ${p[i] === 1 ? 'gives' : 'give'} $x = ${xs[i]}$: $${simplest(p[i], d)}$` };
        },
    ],
    Hard: [
        function buildDistribution(rng) {
            const r = ri(rng, 2, 5), b = ri(rng, 2, 5), T = r + b, D = T * (T - 1), p = [b * (b - 1), 2 * r * b, r * (r - 1)];
            return r === b ? null : { clue: `Two counters are drawn without replacement from $${r}$ red and $${b}$ blue. $X$ is the number of red counters. Complete the table.`, ...say(`$${p.map(v => fracTex(v, D)).join('$, $')}$`), worked: `$P(X = 0) = ${over(b, T)} \\times ${over(b - 1, T - 1)} = ${fracTex(p[0], D)}$\n$P(X = 2) = ${over(r, T)} \\times ${over(r - 1, T - 1)} = ${fracTex(p[2], D)}$\n$P(X = 1) = 1 - ${fracTex(p[0], D)} - ${fracTex(p[2], D)} = ${fracTex(p[1], D)}$`, diagram: table(['x', '0', '1', '2'], [['P(X = x)', '', '?', '']]) };
        },
        function unknownK(rng) {
            const m = shuffled(rng, [1, 2, 3, 4, 5]).slice(0, 4), T = sum(m), i = ri(rng, 1, 2), up = m.slice(i);
            return { clue: `The table gives the probability of each value of $X$. Find $k$ and $P(X \\ge ${i + 1})$.`, ...say(`$k = ${over(1, T)}$, $${fracTex(sum(up), T)}$`), worked: `$${m.map(v => (v === 1 ? 'k' : `${v}k`)).join(' + ')} = 1$\n$${T}k = 1$, so $k = ${over(1, T)}$\n$${up.map(v => (v === 1 ? 'k' : `${v}k`)).join(' + ')} = ${sum(up)}k = ${fracTex(sum(up), T)}$`, diagram: table(['x', '1', '2', '3', '4'], [['P(X = x)', ...m.map(v => (v === 1 ? 'k' : `${v}k`))]]) };
        },
        function meanUnknown(rng) {
            const F = freq(rng, 'mean'), i = ri(rng, 1, F.xs.length - 1), S = sum(F.xs.map((x, j) => x * F.f[j])), M = S / F.N;
            if (Math.abs(M * 4 - Math.round(M * 4)) > 1e-9 || M === F.xs[i]) return null;
            const rest = F.xs.map((x, j) => x * F.f[j]).filter((_, j) => j !== i), R = F.N - F.f[i];
            return { clue: `The mean number of ${F.text} is $${M}$. Find the missing frequency, $k$.`, ...amount(F.f[i]), worked: `Sum of $x \\times f$ without $k$: $${sum(rest)}$. Sum of $f$ without $k$: $${R}$\n$\\frac{${sum(rest)} + ${F.xs[i]}k}{${R} + k} = ${M}$\n$${sum(rest)} + ${F.xs[i] === 1 ? '' : F.xs[i]}k = ${M * R} + ${M === 1 ? '' : M}k$, so $k = ${F.f[i]}$`.replace(/\+ 1k\}/, '+ k}'), diagram: row(F, [['Frequency', ...F.f.map((v, j) => (j === i ? 'k' : String(v)))]]) };
        },
        function trialsCompare(rng) {
            const n = rc(rng, [200, 400, 500, 800]), p = rc(rng, [[1, 2, 'heads', 'coin'], [1, 6, 'sixes', 'die'], [1, 4, 'hearts', 'choice of one card from a full pack']]), e = n * p[0] / p[1], d = ri(rng, 2, 14), got = Math.round(e) + d * (rng() < 0.5 ? 1 : -1);
            return !Number.isInteger(e * 2) ? null : { clue: `In $${n}$ trials with a fair ${p[3]}, there were $${got}$ ${p[2]}. Find the relative frequency, compare it with the probability, and say what to expect with many more trials.`, ...say(`$${round(got / n, 4)}$ against $${over(p[0], p[1])}$; it should get closer`), worked: `$\\frac{${got}}{${n}} ${Math.abs(got / n - round(got / n, 4)) < 1e-9 ? '=' : '\\approx'} ${round(got / n, 4)}$\nThe probability is $${over(p[0], p[1])} ${Math.abs(p[0] / p[1] - round(p[0] / p[1], 4)) < 1e-9 ? '=' : '\\approx'} ${round(p[0] / p[1], 4)}$\nThe more trials, the closer the relative frequency tends to be to the probability` };
        },
    ],
};

export const CHANCE_A = {
    sets: merged(SETS, only(CHANCE_2.tables, 'vennBoth', 'vennFromCounts', 'overlap')),
    conditional: merged(CONDITIONAL, only(CHANCE_2.tables, 'fromGroup', 'insideCircle', 'testResults')),
    random: RANDOM,
    summary: merged(only(DATA_KINDS.displays, 'dotTotal', 'shape', 'ogiveMedian', 'ogiveBelow', 'percentAbove', 'ogivePercent'), only(SUMMARY_KINDS.centre, 'mean', 'deviation', 'tableMean', 'tableDeviation', 'groupedMean', 'unknownFrequency', 'deviationFalls', 'combined'), only(SUMMARY_KINDS.quartiles, 'readPlot', 'plotIqr', 'listIqr', 'fence', 'isOutlier', 'comparePlots', 'outlierEffect')),
};
