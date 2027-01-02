// generators/topics/senior/ext11Counting.js — Year 11 Extension 1, Permutations and combinations (ME1-11-04) and
// The binomial theorem (ME1-11-05).
//   Easy   — one count, or one term of an expansion
//   Medium — a restriction, or a coefficient to find
//   Hard   — cases, a complement, or an identity to prove

import { rc, rcFresh, ri, shuffled } from '../../genUtils.js';
import { amount, n as num, say, thin } from '../../shared/senior.js';
import { br, ratio } from '../../shared/lineTex.js';
import { coef, join, pow, tex } from '../../shared/calcTex.js';
import { choose } from '../../../core/distributions.js';

const signed = (rng, a, b) => ri(rng, a, b) * (rng() < 0.5 ? -1 : 1);
const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
const perm = (n, r) => fact(n) / fact(n - r);
const P = (n, r) => `^{${n}}P_{${r}}`, C = (n, r) => `^{${n}}C_{${r}}`;
const count = (v) => ({ answer: String(v), answerDisplay: num(v) });
const T = (v) => thin(v);
const range = (k, f) => Array.from({ length: k }, (_, i) => f(i));

// ── Words, with their repeated letters ──────────────────────────────────────────
const WORDS = [['PARABOLA', { A: 3 }], ['BANANA', { A: 3, N: 2 }], ['LETTER', { T: 2, E: 2 }], ['COFFEE', { F: 2, E: 2 }], ['SUCCESS', { S: 3, C: 2 }], ['KOOKABURRA', { K: 2, O: 2, A: 2, R: 2 }], ['GOOGLE', { G: 2, O: 2 }], ['WOLLONGONG', { O: 3, L: 2, N: 2, G: 2 }], ['BALLOON', { L: 2, O: 2 }], ['ALGEBRA', { A: 2 }], ['CALCULUS', { C: 2, L: 2, U: 2 }], ['TOMORROW', { O: 3, R: 2 }]];
const arrange = (w, rep) => Object.values(rep).reduce((v, k) => v / fact(k), fact(w.length));
const under = (rep) => Object.values(rep).map(k => `${k}!`).join(' \\times ');
const DISTINCT = ['PRISM', 'CUBIT', 'FACTOR', 'NUMBER', 'VECTOR', 'SAMPLE', 'DOMAIN', 'CHORDS', 'POINTS', 'TRIANGLE', 'SQUARE', 'RHOMBUS', 'PROBLEM'].filter(w => new Set(w).size === w.length);
const vowels = (w) => [...w].filter(c => 'AEIOU'.includes(c));

// ── Factorials and the multiplication principle ─────────────────────────────────
export const FACTORIALS = {
    Easy: [
        function valueOf(rng) {
            const k = ri(rng, 3, 7), m = ri(rng, 1, 3), s = rc(rng, ['+', '-']), v = s === '+' ? fact(k) + fact(m) : fact(k) - fact(m), one = ri(rng, 0, 4);
            return one === 0 ? { clue: `Find the value of $\\frac{${k}!}{0!}$.`, ...count(fact(k)), worked: `$0! = 1$ by definition, and $${k}! = ${T(fact(k))}$` } : one === 1 ? { clue: `Find the value of $${k}!$.`, ...count(fact(k)), worked: `$${range(k, i => k - i).join(' \\times ')} = ${T(fact(k))}$` } : { clue: `Find the value of $${k}! ${s} ${m}!$.`, ...count(v), worked: `$${k}! = ${T(fact(k))}$ and $${m}! = ${fact(m)}$. $${T(fact(k))} ${s} ${fact(m)} = ${T(v)}$` };
        },
        function cancel(rng) {
            const k = ri(rng, 6, 20), r = ri(rng, 1, k > 12 ? 2 : 3), v = range(r, i => k - i).reduce((a, b) => a * b, 1);
            return { clue: `Evaluate $\\frac{${k}!}{${k - r}!}$ without a calculator.`, ...count(v), worked: r === 1 ? `$${k}! = ${k} \\times ${k - 1}!$, so the fraction is $${k}$` : `Everything from $${k - r}$ down cancels: $${range(r, i => k - i).join(' \\times ')} = ${T(v)}$` };
        },
        function choices(rng) {
            const [a, b, c] = [ri(rng, 2, 6), ri(rng, 3, 8), ri(rng, 2, 5)], t = rcFresh(rng, [`A café sells $${a}$ soups, $${b}$ mains and $${c}$ desserts. How many three-course meals are possible?`, `A student has $${a}$ hats, $${b}$ shirts and $${c}$ pairs of shoes. How many outfits with one of each are possible?`, `A bike comes in $${a}$ sizes, $${b}$ colours and $${c}$ styles. How many different bikes can be ordered?`], 'ext11 choices');
            return { clue: t, ...count(a * b * c), worked: `Each choice can go with every other: $${a} \\times ${b} \\times ${c} = ${a * b * c}$` };
        },
        function codes(rng) {
            const [k, r, what] = rc(rng, [[10, 3, 'digits'], [10, 4, 'digits'], [26, 2, 'letters'], [26, 3, 'letters'], [6, 3, 'colours'], [5, 4, 'colours']]), rep = rng() < 0.5, v = rep ? k ** r : perm(k, r);
            return { clue: `A code uses $${r}$ ${what} in order, chosen from $${k}$, and ${what} ${rep ? 'can' : 'cannot'} be repeated. How many codes are possible?`, ...count(v), worked: rep ? `There are $${k}$ choices each time: $${k}^${r} = ${T(v)}$` : `There is one choice fewer each time: $${range(r, i => k - i).join(' \\times ')} = ${T(v)}$` };
        },
        function lineUp(rng) {
            const k = ri(rng, 4, 8), [a, b] = rcFresh(rng, [['people stand', 'in a line'], ['different books be placed', 'on a shelf'], ['runners finish', 'a race with no ties'], ['different songs be played', 'one after another']], 'ext11 line');
            return { clue: `In how many ways can $${k}$ ${a} ${b}?`, ...count(fact(k)), worked: `$${k}$ choices for the first place, then one fewer each time: $${k}! = ${T(fact(k))}$` };
        },
        function plates(rng) {
            const a = ri(rng, 1, 2), b = ri(rng, 2, 3), v = 26 ** a * 10 ** b;
            return { clue: `A locker label has ${a === 1 ? 'one letter' : 'two letters'} followed by ${b === 2 ? 'two' : 'three'} digits, and repeats are allowed. How many labels are possible?`, ...count(v), worked: `$${a === 1 ? '26' : '26^2'} \\times 10^${b} = ${T(v)}$` };
        },
    ],
    Medium: [
        function simplify(rng) {
            const k = ri(rng, 1, 4), [t, v, w] = rcFresh(rng, [[`\\frac{(n + ${k})!}{(n + ${k - 1})!}`, `n + ${k}`, `$(n + ${k})! = (n + ${k})(n + ${k - 1})!$`], ['\\frac{(n + 1)!}{(n - 1)!}', 'n(n + 1)', '$(n + 1)! = (n + 1)n(n - 1)!$'], ['\\frac{n!}{(n - 2)!}', 'n(n - 1)', '$n! = n(n - 1)(n - 2)!$'], [`\\frac{(n + 2)!}{n!}`, '(n + 2)(n + 1)', '$(n + 2)! = (n + 2)(n + 1)n!$']], 'ext11 fsimp');
            return { clue: `Simplify $${t}$.`.replace(/n \+ 0/g, 'n'), ...tex(v), worked: `${w}, and the common factorial cancels`.replace(/n \+ 0/g, 'n') };
        },
        function endsFixed(rng) {
            const d = shuffled(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, ri(rng, 4, 6)).sort((a, b) => a - b), even = rng() < 0.5, e = d.filter(x => (x % 2 === 0) === even).length, k = d.length, v = e * fact(k - 1);
            return !e || e === k ? null : { clue: `The digits $${d.join('$, $')}$ are each used once to make a $${k}$-digit number. How many of the numbers are ${even ? 'even' : 'odd'}?`, ...count(v), worked: `The last digit must be ${even ? 'even' : 'odd'}: $${e}$ choice${e > 1 ? 's' : ''}. The other $${k - 1}$ digits go in $${k - 1}!$ orders. $${e} \\times ${fact(k - 1)} = ${T(v)}$` };
        },
        function noLeadingZero(rng) {
            const r = ri(rng, 3, 4), rep = rng() < 0.5, v = rep ? 9 * 10 ** (r - 1) : 9 * perm(9, r - 1);
            return { clue: `How many $${r}$-digit numbers are there ${rep ? 'if digits can be repeated' : 'with no digit repeated'}? The first digit can't be $0$.`, ...count(v), worked: `The first digit has $9$ choices. ${rep ? `The others have $10$ each: $9 \\times 10^${r - 1} = ${T(v)}$` : `Then $0$ is allowed again: $9 \\times ${range(r - 1, i => 9 - i).join(' \\times ')} = ${T(v)}$`}` };
        },
        function greaterThan(rng) {
            const k = 5, d = shuffled(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k).sort((a, b) => a - b), i = ri(rng, 1, 3), m = d[i] * 1000, e = k - i, v = e * perm(4, 3);
            return { clue: `$4$-digit numbers are made from the digits $${d.join('$, $')}$ with no repeats. How many are greater than $${T(m)}$?`, ...count(v), worked: `The first digit must be one of $${d.slice(i).join('$, $')}$, so $${e}$ choices. The rest: $4 \\times 3 \\times 2 = 24$. $${e} \\times 24 = ${v}$` };
        },
        function solveFactorial(rng) {
            const k = ri(rng, 4, 20);
            return { clue: `Solve $\\frac{n!}{(n - 2)!} = ${k * (k - 1)}$.`, ...tex(`n = ${k}`), worked: `$n(n - 1) = ${k * (k - 1)}$, so $n^2 - n - ${k * (k - 1)} = 0$ and $(n - ${k})(n + ${k - 1}) = 0$. $n$ can't be negative, so $n = ${k}$` };
        },
        function atLeastOneWay(rng) {
            const k = ri(rng, 2, 9);
            return rng() < 0.5 ? { clue: `There are $${k}$ roads from $A$ to $B$ and $${k + 1}$ from $B$ to $C$. How many ways are there to go from $A$ to $C$ and back, without using any road twice?`, ...count(k * (k + 1) * k * (k - 1)), worked: `Going: $${k} \\times ${k + 1}$. Coming back, one road of each kind is used up: $${k} \\times ${k - 1}$. Total: $${k * (k + 1)} \\times ${k * (k - 1)} = ${T(k * (k + 1) * k * (k - 1))}$` } : { clue: `A test has $${k + 2}$ true or false questions. In how many ways can it be completed if every question is answered?`, ...count(2 ** (k + 2)), worked: `There are $2$ choices for each question: $2^{${k + 2}} = ${T(2 ** (k + 2))}$` };
        },
    ],
    Hard: [
        function addFactorials(rng) {
            const k = ri(rng, 3, 9);
            return rng() < 0.5 ? { clue: `Show that $\\frac{1}{${k}!} - \\frac{1}{${k + 1}!} = \\frac{${k}}{${k + 1}!}$.`, ...say('Proof in the working'), worked: `$\\frac{1}{${k}!} = \\frac{${k + 1}}{${k + 1}!}$, since $${k + 1}! = ${k + 1} \\times ${k}!$\n$\\frac{${k + 1}}{${k + 1}!} - \\frac{1}{${k + 1}!}$\n$= \\frac{${k}}{${k + 1}!}$` } : { clue: `Write $${k}! + ${k + 1}!$ as a product of a whole number and $${k}!$.`, ...tex(`${k + 2} \\times ${k}!`), worked: `$${k + 1}! = ${k + 1} \\times ${k}!$\n$${k}! + ${k + 1} \\times ${k}! = (1 + ${k + 1}) \\times ${k}!$\nThis is $${k + 2} \\times ${k}!$` };
        },
        function evenNoRepeat(rng) {
            const r = ri(rng, 3, 4), a = perm(9, r - 1), b = 4 * 8 * perm(8, r - 2);
            const five = rng() < 0.5, f = perm(9, r - 1), g = 8 * perm(8, r - 2);
            return five ? { clue: `How many $${r}$-digit numbers with no repeated digits are divisible by $5$?`, ...count(f + g), worked: `Ends in $0$: $${range(r - 1, i => 9 - i).join(' \\times ')} = ${f}$\nEnds in $5$: the first digit can't be $0$ or $5$, so $${[8, ...range(r - 2, i => 8 - i)].join(' \\times ')} = ${g}$\n$${f} + ${g} = ${f + g}$` } : { clue: `How many even $${r}$-digit numbers have no repeated digits?`, ...count(a + b), worked: `Ends in $0$: $${range(r - 1, i => 9 - i).join(' \\times ')} = ${a}$\nEnds in $2$, $4$, $6$ or $8$: the first digit can't be $0$, so $4 \\times ${[8, ...range(r - 2, i => 8 - i)].join(' \\times ')} = ${b}$\n$${a} + ${b} = ${T(a + b)}$` };
        },
        function numbersBetween(rng) {
            const k = ri(rng, 5, 7), v3 = perm(k, 3), v4 = perm(k, 4), v2 = perm(k, 2);
            return { clue: `How many numbers can be made from the digits $1$ to $${k}$ if each digit is used at most once and the number has $2$, $3$ or $4$ digits?`, ...count(v2 + v3 + v4), worked: `$2$ digits: $${k} \\times ${k - 1} = ${v2}$\n$3$ digits: $${v2} \\times ${k - 2} = ${v3}$. $4$ digits: $${v3} \\times ${k - 3} = ${v4}$\nThese are separate cases, so add: $${v2} + ${v3} + ${v4} = ${T(v2 + v3 + v4)}$` };
        },
        function complementCodes(rng) {
            const r = ri(rng, 3, 5), d = ri(rng, 1, 9), v = 10 ** r - 9 ** r;
            return { clue: `A PIN has $${r}$ digits from $0$ to $9$, with repeats allowed. How many PINs have at least one $${d}$?`, ...count(v), worked: `All PINs: $10^${r} = ${T(10 ** r)}$\nPINs with no $${d}$: $9^${r} = ${T(9 ** r)}$\n$${T(10 ** r)} - ${T(9 ** r)} = ${T(v)}$` };
        },
        function trailingEquation(rng) {
            const k = ri(rng, 3, 12), v = (k + 1) * k;
            return { clue: `Solve $(n + 1)! = ${v} \\times (n - 1)!$ for a whole number $n$.`, ...tex(`n = ${k}`), worked: `$(n + 1)! = (n + 1)n(n - 1)!$, so $n(n + 1) = ${v}$\n$n^2 + n - ${v} = 0$, so $(n - ${k})(n + ${k + 1}) = 0$\n$n$ is not negative, so $n = ${k}$` };
        },
    ],
};

// ── Permutations ────────────────────────────────────────────────────────────────
export const PERMUTATIONS = {
    Easy: [
        function evaluateP(rng) {
            const k = ri(rng, 5, 12), r = ri(rng, 2, k > 9 ? 3 : 4);
            return { clue: `Evaluate $${P(k, r)}$.`, ...count(perm(k, r)), worked: `$\\frac{${k}!}{${k - r}!}$ is $${range(r, i => k - i).join(' \\times ')} = ${T(perm(k, r))}$` };
        },
        function podium(rng) {
            const k = ri(rng, 6, 15), [c, r] = rcFresh(rng, [[`$${k}$ runners are in a race. In how many ways can first, second and third place be filled?`, 3], [`A club of $${k}$ people chooses a captain and a vice-captain. In how many ways can this be done?`, 2], [`In how many ways can $3$ of $${k}$ different paintings be hung in a row?`, 3], [`$${k}$ songs are entered in a contest. In how many ways can the top two be ranked?`, 2]], 'ext11 podium');
            return { clue: c, ...count(perm(k, r)), worked: `The order matters: $${P(k, r)} = ${range(r, i => k - i).join(' \\times ')} = ${T(perm(k, r))}$` };
        },
        function allLetters(rng) {
            const w = rcFresh(rng, DISTINCT, 'ext11 word');
            return { clue: `In how many ways can the letters of the word ${w} be arranged?`, ...count(fact(w.length)), worked: `The $${w.length}$ letters are all different: $${w.length}! = ${T(fact(w.length))}$` };
        },
        function inCircle(rng) {
            const k = ri(rng, 4, 9), who = rcFresh(rng, ['friends sit round a circular table', 'children hold hands in a circle', 'dancers form a ring', 'delegates sit at a round table'], 'ext11 circle');
            return { clue: `In how many ways can $${k}$ ${who}?`, ...count(fact(k - 1)), worked: `Turning the circle does not change the order, so fix one person and arrange the rest: $${k - 1}! = ${T(fact(k - 1))}$` };
        },
        function repeatedLetters(rng) {
            const [w, rep] = rcFresh(rng, WORDS.filter(x => x[0].length < 9), 'ext11 rep');
            return { clue: `How many different arrangements are there of the letters of ${w}?`, ...count(arrange(w, rep)), worked: `There are $${w.length}$ letters, and ${Object.entries(rep).map(([c, k]) => `${c} is used $${k}$ times`).join(', ')}: $\\frac{${w.length}!}{${under(rep)}} = ${T(arrange(w, rep))}$` };
        },
    ],
    Medium: [
        function together(rng) {
            const k = ri(rng, 5, 8), g = ri(rng, 2, 3), v = fact(k - g + 1) * fact(g), [who, grp] = rcFresh(rng, [['people stand in a line', 'friends'], ['different books go on a shelf', 'of the books, a set,'], ['cars park in a row of bays', 'of the cars, all red,']], 'ext11 tog');
            return { clue: who.startsWith('people') ? `$${k}$ people stand in a line. In how many ways can this be done if $${g}$ friends must stand together?` : `$${k}$ ${who}. In how many ways can this be done if $${g}$ ${grp} must be together?`, ...count(v), worked: `Treat the $${g}$ as one block: $${k - g + 1}$ things to arrange in $${k - g + 1}!$ ways. The block can be arranged in $${g}!$ ways. $${T(fact(k - g + 1))} \\times ${fact(g)} = ${T(v)}$` };
        },
        function apart(rng) {
            const k = ri(rng, 5, 8), v = fact(k) - 2 * fact(k - 1);
            return { clue: `$${k}$ people stand in a line, but two of them refuse to stand next to each other. How many orders are possible?`, ...count(v), worked: `All orders: $${k}! = ${T(fact(k))}$. Orders with the two together: $2 \\times ${k - 1}! = ${T(2 * fact(k - 1))}$. $${T(fact(k))} - ${T(2 * fact(k - 1))} = ${T(v)}$` };
        },
        function vowelEnds(rng) {
            const w = rcFresh(rng, DISTINCT.filter(x => vowels(x).length >= 2), 'ext11 vowel'), m = vowels(w).length, L = w.length, v = perm(m, 2) * fact(L - 2);
            return { clue: `In how many arrangements of the letters of ${w} are the first and last letters both vowels?`, ...count(v), worked: `There are $${m}$ vowels, so the ends can be filled in $${m} \\times ${m - 1} = ${m * (m - 1)}$ ways. The other $${L - 2}$ letters go in $${L - 2}!$ ways. $${m * (m - 1)} \\times ${T(fact(L - 2))} = ${T(v)}$` };
        },
        function circleTogether(rng) {
            const k = ri(rng, 5, 9), apartQ = rng() < 0.4, t = 2 * fact(k - 2), v = apartQ ? fact(k - 1) - t : t;
            return { clue: `$${k}$ people sit round a circular table. In how many ways can they sit if two of them must ${apartQ ? 'not sit' : 'sit'} next to each other?`, ...count(v), worked: `As a block there are $${k - 1}$ things in a circle: $${k - 2}! \\times 2! = ${T(t)}$${apartQ ? `. Without the condition there are $${k - 1}! = ${T(fact(k - 1))}$. $${T(fact(k - 1))} - ${T(t)} = ${T(v)}$` : ''}` };
        },
        function solveP(rng) {
            const k = ri(rng, 4, 20);
            return { clue: `Find $n$ if $^{n}P_{2} = ${k * (k - 1)}$.`, ...tex(`n = ${k}`), worked: `$n(n - 1) = ${k * (k - 1)}$, and $${k} \\times ${k - 1} = ${k * (k - 1)}$, so $n = ${k}$` };
        },
        function startsWith(rng) {
            const [w, rep] = rcFresh(rng, WORDS.filter(x => x[0].length < 9), 'ext11 starts'), c = Object.keys(rep)[0], left = { ...rep, [c]: rep[c] - 1 }; for (const k of Object.keys(left)) if (left[k] < 2) delete left[k];
            const v = arrange(w.slice(1), left);
            return { clue: `How many different arrangements of the letters of ${w} begin with ${c}?`, ...count(v), worked: `Put one ${c} first. That leaves $${w.length - 1}$ letters${Object.keys(left).length ? `, with repeats: $\\frac{${w.length - 1}!}{${under(left)}} = ${T(v)}$` : `, all different: $${w.length - 1}! = ${T(v)}$`}` };
        },
    ],
    Hard: [
        function alternate(rng) {
            const a = ri(rng, 3, 5), circle = rng() < 0.5, same = rng() < 0.5, b = circle || same ? a : a - 1, v = circle ? fact(a - 1) * fact(a) : same ? 2 * fact(a) ** 2 : fact(a) * fact(b);
            return { clue: `$${a}$ boys and $${b}$ girls ${circle ? 'sit in a circle' : 'stand in a line'}. In how many ways can boys and girls alternate?`, ...count(v), worked: circle ? `Seat the boys in a circle first: $${a - 1}! = ${fact(a - 1)}$\nThe girls go in the $${a}$ gaps: $${a}! = ${fact(a)}$\n$${fact(a - 1)} \\times ${fact(a)} = ${T(v)}$` : same ? `Either a boy or a girl can be first: $2$ patterns\nBoys: $${a}! = ${fact(a)}$. Girls: $${b}! = ${fact(b)}$\n$2 \\times ${fact(a)} \\times ${fact(b)} = ${T(v)}$` : `With one more boy than girls, a boy must be first and last\nBoys: $${a}! = ${fact(a)}$. Girls: $${b}! = ${fact(b)}$\n$${fact(a)} \\times ${fact(b)} = ${T(v)}$` };
        },
        function noTwoTogether(rng) {
            const g = ri(rng, 4, 6), b = ri(rng, 2, g > 4 ? 3 : 4), v = fact(g) * perm(g + 1, b);
            return { clue: `$${g}$ girls and $${b}$ boys stand in a line. In how many ways can this be done if no two boys are next to each other?`, ...count(v), worked: `Arrange the girls: $${g}! = ${fact(g)}$\nThere are $${g + 1}$ gaps, counting the ends, for the $${b}$ boys: $${range(b, i => g + 1 - i).join(' \\times ')} = ${perm(g + 1, b)}$\n$${fact(g)} \\times ${perm(g + 1, b)} = ${T(v)}$` };
        },
        function repeatsApart(rng) {
            const [w, rep] = rcFresh(rng, WORDS.filter(x => x[0].length < 9 && Object.values(x[1]).includes(2)), 'ext11 apart'), c = Object.keys(rep).find(k => rep[k] === 2), rest = Object.fromEntries(Object.entries(rep).filter(([k]) => k !== c)), all = arrange(w, rep), tog = arrange(w.slice(1), rest);
            return { clue: `In how many arrangements of the letters of ${w} are the two ${c}s not next to each other?`, ...count(all - tog), worked: `All arrangements: $\\frac{${w.length}!}{${under(rep)}} = ${T(all)}$\nWith the two ${c}s as one block: $${Object.keys(rest).length ? `\\frac{${w.length - 1}!}{${under(rest)}}` : `${w.length - 1}!`} = ${T(tog)}$\n$${T(all)} - ${T(tog)} = ${T(all - tog)}$` };
        },
        function dictionaryOrder(rng) {
            const w = rcFresh(rng, ['PRISM', 'CHORD', 'PLANE', 'POINT', 'GRAPH', 'RADIX', 'CUBIT'], 'ext11 dict'), s = [...w].sort(), used = [], parts = [];
            [...w].forEach((c, i) => { const before = s.filter(x => x < c && !used.includes(x)).length; used.push(c); parts.push(before * fact(w.length - 1 - i)); });
            const v = parts.reduce((a, b) => a + b, 0) + 1;
            return { clue: `All the arrangements of the letters of ${w} are listed in alphabetical order. In which position is ${w}?`, ...count(v), worked: `The letters in order are ${s.join(', ')}\nCount the words before it, by the first place where they differ: $${parts.filter(Boolean).join(' + ')} = ${v - 1}$\nSo it is in position $${v}$` };
        },
        function orderedPair(rng) {
            const k = ri(rng, 5, 9), three = rng() < 0.5;
            return { clue: `$${k}$ people, including ${three ? 'Ali, Bea and Cam' : 'Ali and Bea'}, stand in a line. In how many orders is ${three ? 'Ali ahead of Bea, and Bea ahead of Cam' : 'Ali somewhere ahead of Bea'}?`, ...count(fact(k) / (three ? 6 : 2)), worked: `There are $${k}! = ${T(fact(k))}$ orders altogether\nThe ${three ? 'three' : 'two'} people appear in $${three ? '3! = 6' : '2! = 2'}$ possible orders, all equally often\n$${T(fact(k))} \\div ${three ? 6 : 2} = ${T(fact(k) / (three ? 6 : 2))}$` };
        },
    ],
};

// ── Combinations ────────────────────────────────────────────────────────────────
export const COMBINATIONS = {
    Easy: [
        function evaluateC(rng) {
            const k = ri(rng, 5, 12), r = ri(rng, 2, 4);
            return { clue: `Evaluate $${C(k, r)}$.`, ...count(choose(k, r)), worked: `$\\frac{${range(r, i => k - i).join(' \\times ')}}{${r}!} = \\frac{${T(perm(k, r))}}{${fact(r)}} = ${T(choose(k, r))}$` };
        },
        function team(rng) {
            const k = ri(rng, 7, 14), r = ri(rng, 2, 5), t = rcFresh(rng, [`In how many ways can a team of $${r}$ be chosen from $${k}$ people?`, `A student must answer $${r}$ of $${k}$ questions. How many choices are there?`, `How many different hands of $${r}$ cards can be dealt from $${k}$ different cards?`, `A reader picks $${r}$ books from a list of $${k}$. In how many ways can this be done?`], 'ext11 team');
            return { clue: t, ...count(choose(k, r)), worked: `The order does not matter: $${C(k, r)}$ is $\\frac{${k}!}{${r}!\\,${k - r}!} = ${T(choose(k, r))}$` };
        },
        function symmetry(rng) {
            const k = ri(rng, 8, 30), r = ri(rng, 1, Math.min(7, Math.floor(k / 2) - 1));
            return { clue: `$${C(k, r)} = ^{${k}}C_{m}$, where $m \\ne ${r}$. What is the value of $m$?`, ...amount(k - r), worked: `Choosing $${r}$ to keep is the same as choosing the rest to leave: $${k} - ${r} = ${k - r}$` };
        },
        function orderMatters(rng) {
            const [t, perms, w] = rcFresh(rng, [['choosing a president and a secretary from a club', true, 'The two jobs are different'], ['choosing three toppings for a pizza', false, 'The same toppings in another order make the same pizza'], ['awarding gold, silver and bronze', true, 'The medals are different'], ['choosing five players for a team', false, 'A team is the same whatever order it is picked in'], ['setting a four-digit PIN', true, 'The same digits in another order give another PIN'], ['dealing a hand of seven cards', false, 'A hand is the same whatever order it arrives in'], ['placing books in order on a shelf', true, 'Each order looks different']], 'ext11 order');
            return { clue: `Is ${t} a permutation or a combination?`, ...say(perms ? 'A permutation' : 'A combination'), worked: w };
        },
        function geometryCount(rng) {
            const k = ri(rng, 5, 14), [what, r] = rcFresh(rng, [['straight lines can be drawn through pairs of', 2], ['triangles can be drawn with their corners at', 3]], 'ext11 pts'), ans = choose(k, r);
            return { clue: `$${k}$ points are marked on a circle. How many ${what} these points?`, ...count(ans), worked: `No three are in a line, so any $${r}$ will do: $${C(k, r)}$ is $\\frac{${range(r, i => k - i).join(' \\times ')}}{${fact(r)}} = ${ans}$` };
        },
    ],
    Medium: [
        function twoGroups(rng) {
            const m = ri(rng, 4, 8), w = ri(rng, 4, 8), a = ri(rng, 1, 3), b = ri(rng, 2, 3), v = choose(m, a) * choose(w, b), [p, q] = rcFresh(rng, [['teachers', 'students'], ['backs', 'forwards'], ['pianists', 'singers']], 'ext11 groups');
            return { clue: `A group of $${a + b}$ is chosen from $${m}$ ${p} and $${w}$ ${q}. In how many ways can it have exactly $${a}$ ${a === 1 ? p.slice(0, -1) : p}?`, ...count(v), worked: `Choose the ${p}, then $${b}$ ${q}: $${C(m, a)} \\times ${C(w, b)} = ${choose(m, a)} \\times ${choose(w, b)} = ${T(v)}$` };
        },
        function includePerson(rng) {
            const k = ri(rng, 8, 13), r = ri(rng, 3, 6), inc = rng() < 0.5, v = inc ? choose(k - 1, r - 1) : choose(k - 1, r);
            return { clue: `A committee of $${r}$ is chosen from $${k}$ people. How many committees ${inc ? 'include' : 'leave out'} one particular person?`, ...count(v), worked: inc ? `That person is in, so choose $${r - 1}$ from the other $${k - 1}$: $${C(k - 1, r - 1)}$, which is $${T(v)}$` : `Choose all $${r}$ from the other $${k - 1}$: $${C(k - 1, r)}$, which is $${T(v)}$` };
        },
        function pascalRule(rng) {
            const k = ri(rng, 5, 20), r = ri(rng, 2, Math.min(k - 2, 8));
            return { clue: `Write $${C(k, r - 1)} + ${C(k, r)}$ as a single combination.`, ...tex(C(k + 1, r)), worked: `Pascal's identity: to choose $${r}$ from $${k + 1}$ things, either one chosen thing is in or it is out. The two counts add to $${C(k + 1, r)}$` };
        },
        function solveC(rng) {
            const k = ri(rng, 5, 20);
            return { clue: `Find $n$ if $^{n}C_{2} = ${choose(k, 2)}$.`, ...tex(`n = ${k}`), worked: `$\\frac{n(n - 1)}{2} = ${choose(k, 2)}$, so $n(n - 1) = ${k * (k - 1)}$. $${k} \\times ${k - 1} = ${k * (k - 1)}$, so $n = ${k}$` };
        },
        function handshakes(rng) {
            const k = ri(rng, 6, 20), back = rng() < 0.5, v = choose(k, 2);
            return back ? { clue: `Everyone at a meeting shakes hands once with everyone else. There are $${v}$ handshakes. How many people are there?`, ...count(k), worked: `$\\frac{n(n - 1)}{2} = ${v}$, so $n(n - 1) = ${2 * v}$. $${k} \\times ${k - 1} = ${2 * v}$, so $n = ${k}$` } : { clue: `How many diagonals does a polygon with $${k}$ sides have?`, ...count(v - k), worked: `Join any two corners: $${C(k, 2)}$ is $${v}$. Take away the $${k}$ sides: $${v} - ${k} = ${v - k}$` };
        },
        function splitGroups(rng) {
            const a = ri(rng, 3, 5), b = ri(rng, 2, 4), c = a + b, same = a === b, v = choose(c, a) / (same ? 2 : 1);
            return { clue: `In how many ways can $${c}$ people be split into a group of $${a}$ and ${same ? 'another group of' : 'a group of'} $${b}$?`, ...count(v), worked: `Choose the first group, and the rest make the second: $${C(c, a)}$ is $${choose(c, a)}$${same ? `. The groups are the same size, so halve it: $${choose(c, a)} \\div 2 = ${v}$` : ''}` };
        },
    ],
    Hard: [
        function atLeast(rng) {
            const m = ri(rng, 4, 7), w = ri(rng, 4, 7), r = 4, lo = 2, L = [2, 3, 4].map(i => choose(m, i) * choose(w, r - i)), v = L.reduce((a, b) => a + b, 0);
            return { clue: `A committee of $${r}$ is chosen from $${m}$ women and $${w}$ men. How many committees have at least $${lo}$ women?`, ...count(v), worked: `$2$ women: $${choose(m, 2)} \\times ${choose(w, 2)} = ${L[0]}$. $3$ women: $${choose(m, 3)} \\times ${w} = ${L[1]}$\n$4$ women: $${L[2]}$\n$${L.join(' + ')} = ${v}$` };
        },
        function complementC(rng) {
            const m = ri(rng, 4, 8), w = ri(rng, 5, 8), r = ri(rng, 3, 4), no = choose(w, r), all = choose(m + w, r);
            return { clue: `$${r}$ students are chosen from $${m}$ in Year 11 and $${w}$ in Year 12. In how many ways can at least one be from Year 11?`, ...count(all - no), worked: `All choices: $${C(m + w, r)}$ is $${T(all)}$\nChoices with nobody from Year 11: $${C(w, r)}$ is $${no}$\n$${T(all)} - ${no} = ${T(all - no)}$` };
        },
        function chooseThenArrange(rng) {
            const c = ri(rng, 5, 8), v = ri(rng, 3, 5), a = ri(rng, 2, 3), b = 2, t = choose(c, a) * choose(v, b) * fact(a + b);
            return { clue: `How many "words" with $${a}$ different consonants and $${b}$ different vowels can be made from $${c}$ consonants and $${v}$ vowels?`, ...count(t), worked: `Choose the letters: $${C(c, a)}$ is $${choose(c, a)}$ and $${C(v, b)}$ is $${choose(v, b)}$\nArrange the $${a + b}$ letters: $${a + b}! = ${fact(a + b)}$\n$${choose(c, a)} \\times ${choose(v, b)} \\times ${fact(a + b)} = ${T(t)}$` };
        },
        function provePascal(rng) {
            const k = rcFresh(rng, [0, 1, 2], 'ext11 pascal proof');
            return [{ clue: 'Use factorials to prove that $^{n}C_{r} = ^{n}C_{n - r}$.', ...say('Proof in the working'), worked: '$^{n}C_{n - r}$ is $\\frac{n!}{(n - r)!(n - (n - r))!}$\nSince $n - (n - r) = r$, this is $\\frac{n!}{(n - r)!\\,r!}$\nThat is $^{n}C_{r}$' },
                { clue: 'Explain, by counting committees, why $^{n}C_{r} = ^{n - 1}C_{r - 1} + ^{n - 1}C_{r}$.', ...say('Explanation in the working'), worked: '$^{n}C_{r}$ counts committees of $r$ from $n$ people. Pick out one person\nCommittees with that person: choose the other $r - 1$ from $n - 1$ people\nCommittees without: choose all $r$ from $n - 1$ people. These are the only two cases, so add' },
                { clue: 'Explain, by counting, why $^{n}C_{0} + ^{n}C_{1} + \\ldots + ^{n}C_{n} = 2^n$.', ...say('Explanation in the working'), worked: 'The left side counts all the groups that can be chosen from $n$ people, by size\nAnother way: each person is either in or out, so there are $2$ choices for each of the $n$ people\nThat is $2^n$ groups, so the two sides are equal' }][k];
        },
        function equalSplit(rng) {
            const g = ri(rng, 2, 4), k = 3, c = g * k, names = rng() < 0.5, prod = range(k, i => choose(c - i * g, g)), v = prod.reduce((a, b) => a * b, 1);
            return { clue: `In how many ways can $${c}$ students be put into three groups of $${g}$ ${names ? 'if the groups are called red, green and blue' : 'if the groups have no names'}?`, ...count(names ? v : v / 6), worked: `Choose each group in turn: $${C(c, g)} \\times ${C(c - g, g)} \\times ${C(g, g)}$\n$${prod.join(' \\times ')} = ${T(v)}$${names ? '\nThe groups have names, so each one is a different result' : `\nThe $3$ groups can be picked in $3! = 6$ orders: $${T(v)} \\div 6 = ${T(v / 6)}$`}` };
        },
        function ratioC(rng) {
            const k = ri(rng, 5, 14), a = choose(k, 3), b = choose(k, 2);
            return { clue: `Find $n$ if $^{n}C_{3} = ${ratio(a, b).includes('frac') ? `${ratio(a, b)} \\times ` : a / b === 1 ? '' : `${a / b} \\times `}^{n}C_{2}$.`, ...tex(`n = ${k}`), worked: `$\\frac{n(n - 1)(n - 2)}{6}$ is $${ratio(a, b)}$ times $\\frac{n(n - 1)}{2}$\nDivide both by $\\frac{n(n - 1)}{2}$: $\\frac{n - 2}{3} = ${ratio(a, b)}$\n$n - 2 = ${k - 2}$, so $n = ${k}$` };
        },
    ],
};

// ── Probability using counting ──────────────────────────────────────────────────
const prob = (a, b) => tex(ratio(a, b));
export const COUNT_PROB = {
    Easy: [
        function teamIncludes(rng) {
            const k = ri(rng, 6, 12), r = ri(rng, 2, 4);
            return { clue: `$${r}$ people are chosen at random from $${k}$. Find the probability that one particular person is chosen.`, ...prob(r, k), worked: `$\\frac{${C(k - 1, r - 1)}}{${C(k, r)}}$ is $\\frac{${choose(k - 1, r - 1)}}{${choose(k, r)}} = ${ratio(r, k)}$` };
        },
        function bothRed(rng) {
            const a = ri(rng, 3, 7), b = ri(rng, 3, 7), v = [choose(a, 2), choose(a + b, 2)];
            return { clue: `A bag has $${a}$ red and $${b}$ blue counters. Two are taken at once. Find the probability that both are red.`, ...prob(...v), worked: `$\\frac{${C(a, 2)}}{${C(a + b, 2)}}$ is $\\frac{${v[0]}}{${v[1]}}${ratio(...v) === `\\frac{${v[0]}}{${v[1]}}` ? '' : ` = ${ratio(...v)}`}$` };
        },
        function startsLetter(rng) {
            const w = rcFresh(rng, DISTINCT, 'ext11 pstart'), m = vowels(w).length;
            return !m ? null : { clue: `The letters of ${w} are arranged at random. Find the probability that the first letter is a vowel.`, ...prob(m, w.length), worked: `Each of the $${w.length}$ letters is equally likely to be first, and $${m}$ ${m === 1 ? 'is a vowel' : 'are vowels'}: $${ratio(m, w.length)}$` };
        },
        function guessOrder(rng) {
            const k = ri(rng, 3, 6), [who, what] = rcFresh(rng, [['runners finish a race. A fan', 'finishing order'], ['songs are played at random. A listener', 'order of the songs'], ['students give speeches in a random order. A classmate', 'speaking order']], 'ext11 guess');
            return { clue: `$${k}$ ${who} guesses the whole ${what}. What is the probability that the guess is right?`, ...prob(1, fact(k)), worked: `There are $${k}! = ${fact(k)}$ equally likely orders and only $1$ is right` };
        },
        function lottery(rng) {
            const k = ri(rng, 8, 20), r = ri(rng, 2, 4);
            return { clue: `In a game, $${r}$ different numbers are drawn from $1$ to $${k}$. Find the probability that one ticket with $${r}$ numbers matches them all.`, answer: `1/${choose(k, r)}`, answerDisplay: `$\\frac{1}{${choose(k, r)}}$`, worked: `There are $${C(k, r)}$ equally likely draws, which is $${choose(k, r)}$` };
        },
        function pinGuess(rng) {
            const r = ri(rng, 2, 4), k = ri(rng, 5, 9);
            return { clue: `A code is $${r}$ different digits from $1$ to $${k}$, in order. What is the probability of guessing it in one try?`, ...prob(1, perm(k, r)), worked: `The number of codes is $${range(r, i => k - i).join(' \\times ')} = ${perm(k, r)}$` };
        },
    ],
    Medium: [
        function exactlyCommittee(rng) {
            const m = ri(rng, 4, 7), w = ri(rng, 4, 7), a = ri(rng, 1, 2), r = 3, v = [choose(m, a) * choose(w, r - a), choose(m + w, r)];
            return { clue: `$${r}$ people are chosen at random from $${m}$ women and $${w}$ men. Find the probability that exactly $${a}$ ${a === 1 ? 'is a woman' : 'are women'}.`, ...prob(...v), worked: `Ways: $${choose(m, a)} \\times ${choose(w, r - a)} = ${v[0]}$. All choices: $${C(m + w, r)}$ is $${v[1]}$. The probability is $${ratio(...v)}$` };
        },
        function togetherProb(rng) {
            const k = ri(rng, 4, 10), apartQ = rng() < 0.5;
            return { clue: `$${k}$ people stand in a line at random. Find the probability that two particular people are ${apartQ ? 'not next to each other' : 'next to each other'}.`, ...prob(apartQ ? k - 2 : 2, k), worked: `Together: $\\frac{2 \\times ${k - 1}!}{${k}!} = ${ratio(2, k)}$${apartQ ? `. Not together: $1 - ${ratio(2, k)} = ${ratio(k - 2, k)}$` : ''}` };
        },
        function sameColour(rng) {
            const a = ri(rng, 3, 7), b = ri(rng, 3, 7), all = choose(a + b, 2), s = choose(a, 2) + choose(b, 2);
            return { clue: `A drawer has $${a}$ black and $${b}$ white socks. Two are taken at random. Find the probability that they match.`, ...prob(s, all), worked: `Two black: $${choose(a, 2)}$ ways. Two white: $${choose(b, 2)}$ ways. All pairs: $${all}$. $\\frac{${choose(a, 2)} + ${choose(b, 2)}}{${all}} = ${ratio(s, all)}$` };
        },
        function wordProb(rng) {
            const w = rcFresh(rng, DISTINCT.filter(x => vowels(x).length === 2), 'ext11 pword'), L = w.length;
            return { clue: `The letters of ${w} are arranged at random. Find the probability that the two vowels are together.`, ...prob(2, L), worked: `As one block: $${L - 1}! \\times 2! = ${T(2 * fact(L - 1))}$. All arrangements: $${L}! = ${T(fact(L))}$. The probability is $${ratio(2, L)}$` };
        },
        function circleProb(rng) {
            const k = ri(rng, 4, 11);
            return { clue: `$${k}$ people sit at random round a circular table. Find the probability that two particular people sit next to each other.`, ...prob(2, k - 1), worked: `Together: $2 \\times ${k - 2}!$. All seatings: $${k - 1}!$. The fraction is $${ratio(2, k - 1)}$` };
        },
        function evenNumber(rng) {
            const k = ri(rng, 5, 9), e = Math.floor(k / 2), r = ri(rng, 3, 4);
            return { clue: `A $${r}$-digit number is made at random from the digits $1$ to $${k}$ with no repeats. Find the probability that it is even.`, ...prob(e, k), worked: `Every digit is equally likely to be last. $${e}$ of the $${k}$ digits are even, so the probability is $${ratio(e, k)}$` };
        },
    ],
    Hard: [
        function atLeastOne(rng) {
            const a = ri(rng, 3, 6), b = ri(rng, 4, 7), r = 3, no = choose(b, r), all = choose(a + b, r);
            return { clue: `A box holds $${a}$ faulty and $${b}$ good globes. $${r}$ are chosen at random. Find the probability that at least one is faulty.`, ...prob(all - no, all), worked: `All choices: $${C(a + b, r)}$ is $${all}$\nNo faulty globes: $${C(b, r)}$ is $${no}$, with probability $${ratio(no, all)}$\n$1 - ${ratio(no, all)} = ${ratio(all - no, all)}$` };
        },
        function cards(rng) {
            const [t, v, w] = rcFresh(rng, [['all three are hearts', 286, '$^{13}C_{3}$ is $286$'], ['all three are aces', 4, '$^{4}C_{3}$ is $4$'], ['exactly two are kings', 288, 'Two kings and one other: $6 \\times 48 = 288$'], ['there is one each of an ace, a king and a queen', 64, '$4 \\times 4 \\times 4 = 64$'], ['all three are the same suit', 1144, 'Choose the suit, then the cards: $4 \\times 286 = 1144$'], ['all three are picture cards', 220, 'There are $12$ picture cards, and $^{12}C_{3}$ is $220$']], 'ext11 cards');
            return { clue: `Three cards are dealt from a pack of $52$. Find the probability that ${t}.`, ...prob(v, 22100), worked: `All hands: $^{52}C_{3}$ is $\\frac{52 \\times 51 \\times 50}{6} = ${T(22100)}$\n${w}\nThe probability is $\\frac{${v}}{22100} = ${ratio(v, 22100)}$` };
        },
        function alternateProb(rng) {
            const a = ri(rng, 3, 5), v = 2 * fact(a) ** 2, all = fact(2 * a);
            return { clue: `$${a}$ adults and $${a}$ children stand in a line at random. Find the probability that adults and children alternate.`, ...prob(v, all), worked: `All orders: $${2 * a}! = ${T(all)}$\nAn adult or a child can be first: $2 \\times ${a}! \\times ${a}! = ${T(v)}$\n$${ratio(v, all)}$ is the probability` };
        },
        function endsProb(rng) {
            const a = ri(rng, 3, 6), b = ri(rng, 3, 6), N = a + b;
            return { clue: `$${a}$ girls and $${b}$ boys stand in a line at random. Find the probability that there is a girl at each end.`, ...prob(a * (a - 1), N * (N - 1)), worked: `Fill the ends with girls: $${a} \\times ${a - 1} = ${a * (a - 1)}$ ways. The others stand in $${N - 2}!$ orders\nAll orders: $${N}! = ${N} \\times ${N - 1} \\times ${N - 2}!$\n$\\frac{${a * (a - 1)}}{${N * (N - 1)}} = ${ratio(a * (a - 1), N * (N - 1))}$` };
        },
        function birthdays(rng) {
            const k = ri(rng, 3, 5), [N, what] = rc(rng, [[12, 'months'], [7, 'days of the week']]), no = perm(N, k), all = N ** k;
            return { clue: `$${k}$ people are each equally likely to be born in any of the $${N}$ ${what}. Find the probability that at least two share one.`.replace('born in any of the $7$', 'born on any of the $7$'), ...prob(all - no, all), worked: `All outcomes: $${N}^${k} = ${T(all)}$\nAll different: $${range(k, i => N - i).join(' \\times ')} = ${T(no)}$\n$1 - \\frac{${no}}{${all}} = ${ratio(all - no, all)}$` };
        },
        function orderedNumbers(rng) {
            const r = ri(rng, 3, 4), k = ri(rng, 6, 9);
            return { clue: `$${r}$ different digits are picked one at a time from $1$ to $${k}$. Find the probability that they come out in increasing order.`, ...prob(1, fact(r)), worked: `Any set of $${r}$ digits can come out in $${r}! = ${fact(r)}$ orders, all equally likely\nOnly $1$ of them is increasing\nSo the probability is $\\frac{1}{${fact(r)}}$, whatever the set` };
        },
    ],
};

// ── Binomial expansions ─────────────────────────────────────────────────────────
/** (a x + b)^n as TeX, term by term, highest power first. */
const expansion = (a, b, k, x = 'x') => join(range(k + 1, r => coef(choose(k, r) * a ** (k - r) * b ** r, pow(k - r, x))));
const binom = (a, b, k, x = 'x') => `(${join(coef(a, x), b)})^${k > 9 ? `{${k}}` : k}`;
export const PASCAL = {
    Easy: [
        function nextRow(rng) {
            const k = ri(rng, 3, 7), row = range(k + 1, r => choose(k, r)), next = range(k + 2, r => choose(k + 1, r));
            return { clue: `One row of Pascal's triangle is $${row.join('$, $')}$. Write the next row.`, ...say(next.map(v => `$${v}$`).join(', ')), worked: `Start and end with $1$, and add each pair of neighbours: ${range(Math.ceil(k / 2), i => `$${row[i]} + ${row[i + 1]} = ${row[i] + row[i + 1]}$`).join(', ')}. The row is symmetrical` };
        },
        function termCount(rng) {
            const k = ri(rng, 4, 15), [a, b] = rc(rng, [['x', 'y'], ['2x', '3'], ['a', 'b'], ['1', 'x']]), s = rng() < 0.5;
            return s ? { clue: `How many terms are in the expansion of $(${a} + ${b})^{${k}}$?`, ...amount(k + 1), worked: `The powers of the second part go from $0$ to $${k}$, so there are $${k} + 1 = ${k + 1}$ terms` } : { clue: `What is the sum of the numbers in the row of Pascal's triangle that starts $1$, $${k}$?`, ...count(2 ** k), worked: `Put $a = b = 1$ in $(a + b)^{${k}}$: $2^{${k}} = ${T(2 ** k)}$` };
        },
        function expandSmall(rng) {
            const k = ri(rng, 3, 4), b = signed(rng, 1, 3);
            return { clue: `Expand $${binom(1, b, k)}$.`, ...tex(expansion(1, b, k)), worked: `Use the row $${range(k + 1, r => choose(k, r)).join('$, $')}$ with powers of $${b}$: $${range(k + 1, r => `${choose(k, r)} \\times ${br(b ** r)}`).slice(1, -1).join('$, $')}$ give the middle coefficients, and the constant is $${b ** k}$` };
        },
        function expandLetters(rng) {
            const k = ri(rng, 3, 5), s = rc(rng, [1, -1]), [a, b] = rc(rng, [['a', 'b'], ['x', 'y'], ['p', 'q']]);
            return { clue: `Expand $(${a} ${s > 0 ? '+' : '-'} ${b})^${k}$.`, ...tex(join(range(k + 1, r => coef(choose(k, r) * s ** r, `${pow(k - r, a)}${pow(r, b)}`)))), worked: `The coefficients are $${range(k + 1, r => choose(k, r)).join('$, $')}$. ${s > 0 ? `The powers of $${a}$ go down as the powers of $${b}$ go up` : 'The signs alternate, because odd powers of a negative are negative'}` };
        },
        function pascalEntry(rng) {
            const k = ri(rng, 6, 12), r = ri(rng, 2, 4);
            return { clue: `What is the coefficient of $${pow(r)}$ in the expansion of $(1 + x)^{${k}}$?`, ...count(choose(k, r)), worked: `It is $${C(k, r)}$: $\\frac{${range(r, i => k - i).join(' \\times ')}}{${fact(r)}} = ${choose(k, r)}$` };
        },
    ],
    Medium: [
        function expandTwo(rng) {
            const k = ri(rng, 3, 4), a = ri(rng, 2, 3), b = signed(rng, 1, 3);
            return { clue: `Expand and simplify $${binom(a, b, k)}$.`, ...tex(expansion(a, b, k)), worked: `The coefficients are $${range(k + 1, r => `${choose(k, r) === 1 ? '' : `${choose(k, r)} \\times `}${r === k ? '' : `${a ** (k - r)}`}${r && r < k ? ' \\times ' : ''}${r ? br(b ** r) : ''}`).join('$, $')}$, with the powers of $x$ going down from $${k}$`.replace(/\$\((-?\d+)\)\$/g, '$$$1$$') };
        },
        function firstTerms(rng) {
            const k = ri(rng, 6, 12), a = signed(rng, 1, 3), c = range(3, r => choose(k, r) * a ** r);
            return { clue: `Write the first three terms of $(1 ${a < 0 ? '-' : '+'} ${coef(Math.abs(a), 'x')})^{${k}}$ in ascending powers of $x$.`, ...tex(join(c[0], coef(c[1], 'x'), coef(c[2], 'x^2'))), worked: `$${C(k, 1)} \\times ${br(a)} = ${c[1]}$ and $${C(k, 2)} \\times ${br(a)}^2 = ${choose(k, 2)} \\times ${a * a} = ${T(c[2])}$` };
        },
        function surdPower(rng) {
            const s = rc(rng, [2, 3, 5]), a = ri(rng, 1, 3), k = 3, p = a ** 3 + 3 * a * s, q = 3 * a * a + s, m = rc(rng, [1, -1]);
            return { clue: `Expand $(${a} ${m > 0 ? '+' : '-'} \\sqrt{${s}})^${k}$ and simplify.`, ...tex(join(p, coef(m * q, `\\sqrt{${s}}`))), worked: `Whole numbers: $${a}^3 + 3 \\times ${a} \\times ${s} = ${p}$. Coefficient of $\\sqrt{${s}}$: $3 \\times ${a}^2 + ${s} = ${q}$${m < 0 ? ', and these terms are taken away' : ''}` };
        },
        function estimate(rng) {
            const k = ri(rng, 4, 8), d = rc(rng, [0.01, 0.02, -0.01]), c = [1, k * d, choose(k, 2) * d * d], v = +(c[0] + c[1] + c[2]).toFixed(4);
            return { clue: `Use the first three terms of $(1 + x)^${k}$ to estimate $${1 + d}^${k}$.`, ...tex(`${v}`), worked: `Put $x = ${d}$ in $1 + ${k}x + ${choose(k, 2)}x^2$: $1 ${d < 0 ? '-' : '+'} ${+Math.abs(c[1]).toFixed(4)} + ${+c[2].toFixed(4)} = ${v}$` };
        },
        function findPower(rng) {
            const k = ri(rng, 5, 15);
            return { clue: `The third term of $(1 + x)^n$ is $${choose(k, 2)}x^2$. Find $n$.`, ...tex(`n = ${k}`), worked: `$^{n}C_{2}$ is $\\frac{n(n - 1)}{2} = ${choose(k, 2)}$, so $n(n - 1) = ${k * (k - 1)}$. $${k} \\times ${k - 1} = ${k * (k - 1)}$, so $n = ${k}$` };
        },
    ],
    Hard: [
        function sumOfPair(rng) {
            const k = rc(rng, [4, 5]), b = ri(rng, 1, 3), minus = rng() < 0.5, c = range(k + 1, r => coef((r % 2 === 1) === minus ? 2 * choose(k, r) * b ** r : 0, pow(k - r)));
            return { clue: `Simplify $(x + ${b})^${k} ${minus ? '-' : '+'} (x - ${b})^${k}$.`, ...tex(join(c)), worked: `The two expansions differ only in the sign of the odd powers of $${b}$\n${minus ? 'Taking away, the even powers cancel and the odd powers double' : 'Adding, the odd powers cancel and the even powers double'}\nThe coefficients are $${range(k + 1, r => r).filter(r => (r % 2 === 1) === minus).map(r => `2 \\times ${choose(k, r)} \\times ${b}${r === 1 ? '' : `^${r}`}`).join('$, $')}$`.replace(/ \\times \d\^0/g, '') };
        },
        function surdSum(rng) {
            const a = ri(rng, 1, 3), s = rc(rng, [2, 3, 5]), k = 4, v = 2 * (a ** 4 + 6 * a * a * s + s * s);
            return { clue: `Without a calculator, find $(${a} + \\sqrt{${s}})^${k} + (${a} - \\sqrt{${s}})^${k}$.`, ...count(v), worked: `The odd powers of $\\sqrt{${s}}$ cancel, and the even powers double\n$2(${a}^4 + 6 \\times ${a}^2 \\times ${s} + ${s}^2)$\n$2 \\times ${v / 2} = ${v}$` };
        },
        function productTerm(rng) {
            const k = ri(rng, 4, 7), a = signed(rng, 1, 4), b = ri(rng, 1, 3), r = 2, c1 = choose(k, r) * b ** r, c0 = choose(k, r - 1) * b, v = c1 + a * c0;
            return !v ? null : { clue: `Find the coefficient of $x^2$ in $(1 ${a < 0 ? '-' : '+'} ${coef(Math.abs(a), 'x')})(1 + ${coef(b, 'x')})^${k}$.`, ...count(v), worked: `In the power, the coefficient of $x$ is $${c0}$ and of $x^2$ is $${c1}$\n$x^2$ comes from $1 \\times ${c1}x^2$ and $${coef(a, 'x')} \\times ${c0}x$\n$${c1} + ${br(a)} \\times ${c0} = ${v}$` };
        },
        function twoUnknownsB(rng) {
            const k = ri(rng, 4, 10), a = ri(rng, 2, 5);
            return { clue: `$(1 + ax)^n = 1 + ${k * a}x + ${choose(k, 2) * a * a}x^2 + \\ldots$ Find $a$ and $n$.`, ...say(`$a = ${a}$, $n = ${k}$`), worked: `$na = ${k * a}$ and $\\frac{n(n - 1)}{2}a^2 = ${choose(k, 2) * a * a}$\nDivide the second by the square of the first: $\\frac{n - 1}{2n} = ${ratio(k - 1, 2 * k)}$\nSo $n = ${k}$, and $a = ${k * a} \\div ${k} = ${a}$` };
        },
        function expandThree(rng) {
            const k = ri(rng, 3, 4), c = k === 3 ? '8' : '16';
            const [t, v] = k === 3 ? [`\\left(2x - \\frac{1}{x}\\right)^3`, '8x^3 - 12x + \\frac{6}{x} - \\frac{1}{x^3}'] : [`\\left(2x - \\frac{1}{x}\\right)^4`, '16x^4 - 32x^2 + 24 - \\frac{8}{x^2} + \\frac{1}{x^4}'], p = rng() < 0.5 ? null : ri(rng, 2, 4);
            return p ? { clue: `Expand $\\left(x + \\frac{${p}}{x}\\right)^3$.`, ...tex(`x^3 + ${3 * p}x + \\frac{${3 * p * p}}{x} + \\frac{${p ** 3}}{x^3}`), worked: `Use the coefficients $1$, $3$, $3$, $1$\n$x^3 + 3x^2 \\times \\frac{${p}}{x} + 3x \\times \\frac{${p * p}}{x^2} + \\frac{${p ** 3}}{x^3}$\n$3 \\times ${p} = ${3 * p}$ and $3 \\times ${p * p} = ${3 * p * p}$` } : { clue: `Expand $${t}$.`, ...tex(v), worked: k === 3 ? `Use the coefficients $1$, $3$, $3$, $1$ with $(2x)^3 = ${c}x^3$\n$3(2x)^2\\left(-\\frac{1}{x}\\right) = -12x$\n$3(2x)\\left(\\frac{1}{x^2}\\right) = \\frac{6}{x}$, and the last term is $-\\frac{1}{x^3}$` : `Use the coefficients $1$, $4$, $6$, $4$, $1$ with $(2x)^4 = ${c}x^4$\n$4(2x)^3\\left(-\\frac{1}{x}\\right) = -32x^2$ and $6(2x)^2\\left(\\frac{1}{x^2}\\right) = 24$\n$4(2x)\\left(-\\frac{1}{x^3}\\right) = -\\frac{8}{x^2}$, and the last term is $\\frac{1}{x^4}$` };
        },
    ],
};

// ── A particular term or coefficient ────────────────────────────────────────────
export const PARTICULAR = {
    Easy: [
        function coefficientSimple(rng) {
            const k = ri(rng, 5, 10), b = signed(rng, 1, 3), r = ri(rng, 1, 3), v = choose(k, r) * b ** r;
            return { clue: `Find the coefficient of $${pow(k - r)}$ in the expansion of $${binom(1, b, k)}$.`, ...count(v), worked: `The term is $${C(k, r)}x^{${k - r}}(${b})^${r}$: $${choose(k, r)} \\times ${br(b ** r)} = ${T(v)}$` };
        },
        function generalTerm(rng) {
            const k = ri(rng, 5, 12), a = ri(rng, 2, 5), b = ri(rng, 2, 7);
            return { clue: `Write the general term of $(${a}x + ${b})^{${k}}$, using $r$ for the power of $${b}$.`, ...tex(`${C(k, 'r')}(${a}x)^{${k} - r} \\cdot ${b}^r`), worked: `The two powers add to $${k}$, and the number in front is $${C(k, 'r')}$: $${C(k, 'r')}(${a}x)^{${k} - r} \\cdot ${b}^r$` };
        },
        function powerInTerm(rng) {
            const k = ri(rng, 6, 12), r = ri(rng, 1, 5);
            return rng() < 0.5 ? { clue: `The term $${C(k, r)}x^{${k} - 2r}$ comes from $\\left(x + \\frac{1}{x}\\right)^{${k}}$.`.replace(C(k, r), C(k, 'r')) + ` What is the power of $x$ when $r = ${r}$?`, ...amount(k - 2 * r), worked: `$${k} - 2 \\times ${r} = ${k - 2 * r}$` } : { clue: `In $\\left(x + \\frac{1}{x}\\right)^{${k}}$, the power of $x$ in the general term is $${k} - 2r$. Which value of $r$ gives $${pow(k - 2 * r)}$?`.replace('gives $$', 'gives the constant term'), ...tex(`r = ${r}`), worked: `$${k} - 2r = ${k - 2 * r}$, so $2r = ${2 * r}$ and $r = ${r}$` };
        },
        function constantTerm(rng) {
            const h = ri(rng, 2, 5), k = 2 * h;
            return { clue: `Find the constant term in the expansion of $\\left(x + \\frac{1}{x}\\right)^{${k}}$.`, ...count(choose(k, h)), worked: `The powers cancel when half the brackets give each part: $${C(k, h)}$ is $${choose(k, h)}$` };
        },
        function middleTerm(rng) {
            const h = ri(rng, 2, 5), k = 2 * h;
            return { clue: `Write the middle term of $(a + b)^{${k}}$.`, ...tex(`${choose(k, h)}${pow(h, 'a')}${pow(h, 'b')}`), worked: `There are $${k + 1}$ terms, so the middle one has equal powers of $${h}$. Its coefficient is $${C(k, h)}$, which is $${choose(k, h)}$` };
        },
    ],
    Medium: [
        function coefficientScaled(rng) {
            const k = ri(rng, 5, 8), a = ri(rng, 2, 3), b = signed(rng, 1, 3), r = ri(rng, 2, 3), v = choose(k, r) * a ** (k - r) * b ** r;
            return Math.abs(v) > 99999 ? null : { clue: `Find the coefficient of $${pow(k - r)}$ in the expansion of $${binom(a, b, k)}$.`, ...count(v), worked: `The term is $${C(k, r)}(${a}x)^${k - r}(${b})^${r}$. Its coefficient is $${choose(k, r)} \\times ${a ** (k - r)} \\times ${br(b ** r)} = ${T(v)}$` };
        },
        function constantScaled(rng) {
            const a = ri(rng, 1, 3), b = signed(rng, 2, 3), h = ri(rng, 2, 3), k = 2 * h, v = choose(k, h) * a ** h * b ** h;
            return { clue: `Find the constant term in the expansion of $\\left(${coef(a, 'x')} ${b < 0 ? '-' : '+'} \\frac{${Math.abs(b)}}{x}\\right)^${k}$.`, ...count(v), worked: `The power of $x$ is $${k} - 2r$, which is $0$ when $r = ${h}$. The term is $${choose(k, h)} \\times ${a}^${h} \\times ${br(b)}^${h} = ${T(v)}$` };
        },
        function nthTermB(rng) {
            const k = ri(rng, 6, 10), b = signed(rng, 1, 3), t = ri(rng, 3, 5), r = t - 1, v = choose(k, r) * b ** r, name = ['', '', '', 'third', 'fourth', 'fifth'][t];
            return { clue: `Find the ${name} term of $${binom(1, b, k)}$ in descending powers of $x$.`, ...tex(coef(v, pow(k - r))), worked: `The first term has $r = 0$, so the ${name} has $r = ${r}$: $${choose(k, r)} \\times ${br(b)}^${r} = ${v}$, with $${pow(k - r)}$` };
        },
        function unknownInside(rng) {
            const k = ri(rng, 4, 8), a = ri(rng, 2, 5), r = 2, v = choose(k, r) * a * a;
            return { clue: `The coefficient of $x^2$ in $(1 + ax)^${k}$ is $${v}$, and $a > 0$. Find $a$.`, ...tex(`a = ${a}`), worked: `$${C(k, 2)}a^2 = ${v}$, so $${choose(k, 2)}a^2 = ${v}$ and $a^2 = ${a * a}$. Since $a > 0$, $a = ${a}$` };
        },
        function powerOfSquare(rng) {
            const k = ri(rng, 4, 8), b = signed(rng, 1, 3), r = ri(rng, 1, 3), e = 2 * (k - r), v = choose(k, r) * b ** r;
            return { clue: `Find the coefficient of $${pow(e)}$ in $(x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)})^${k}$.`, ...count(v), worked: `$(x^2)^{${k} - r}$ has power $${2 * k} - 2r = ${e}$, so $r = ${r}$. $${choose(k, r)} \\times ${br(b)}^${r} = ${T(v)}$` };
        },
    ],
    Hard: [
        function constantUneven(rng) {
            const [p, q, k, r] = rc(rng, [[2, 1, 6, 4], [1, 2, 6, 2], [2, 1, 9, 6], [1, 2, 9, 3], [3, 1, 4, 3], [3, 1, 8, 6], [1, 3, 8, 2]]), a = k > 7 ? 1 : ri(rng, 1, 2), b = signed(rng, 1, k > 7 ? 2 : 3), v = choose(k, r) * a ** (k - r) * b ** r, L = coef(a, pow(p)), R = `\\frac{${Math.abs(b)}}{${pow(q)}}`;
            return { clue: `Find the constant term in $\\left(${L} ${b < 0 ? '-' : '+'} ${R}\\right)^${k}$.`, ...count(v), worked: `The general term has $x$ to the power $${p === 1 ? '' : p}(${k} - r) - ${q === 1 ? '' : q}r$, which is $${p * k} - ${p + q}r$\n$${p * k} - ${p + q}r = 0$, so $r = ${r}$\n$${choose(k, r)} \\times ${a}^${k - r} \\times ${br(b)}^${r} = ${T(v)}$` };
        },
        function powerUneven(rng) {
            const k = ri(rng, 5, 8), r = ri(rng, 1, 3), b = signed(rng, 1, 3), e = 2 * k - 3 * r, v = choose(k, r) * b ** r;
            return e === 0 ? null : { clue: `Find the coefficient of $${e < 0 ? `x^{${e}}` : pow(e)}$ in $\\left(x^2 ${b < 0 ? '-' : '+'} \\frac{${Math.abs(b)}}{x}\\right)^${k}$.`, ...count(v), worked: `The general term is $${C(k, 'r')}(x^2)^{${k} - r}\\left(${ratio(b, 1)}x^{-1}\\right)^r$, with power $${2 * k} - 3r$\n$${2 * k} - 3r = ${e}$, so $r = ${r}$\n$${choose(k, r)} \\times ${br(b)}^${r} = ${T(v)}$`.replace('(1x', '(x').replace('(-1x', '(-x') };
        },
        function equalCoefficients(rng) {
            const k = ri(rng, 5, 14), r = ri(rng, 1, 4), q = (r + 1);   // C(k, r)a^r = C(k, r + 1)a^(r + 1) at a = (r + 1)/(k − r)
            return k - r === q || k - r === 1 ? null : { clue: `In the expansion of $(1 + ax)^{${k}}$, the coefficients of $${pow(r)}$ and $${pow(r + 1)}$ are equal, and $a \\ne 0$. Find $a$.`, ...tex(`a = ${ratio(q, k - r)}`), worked: `$${C(k, r)}${pow(r, 'a')} = {}${C(k, r + 1)}${pow(r + 1, 'a')}$, so $${choose(k, r)} = ${coef(choose(k, r + 1), 'a')}$\n$a = \\frac{${choose(k, r)}}{${choose(k, r + 1)}}$\nIn simplest form this is $${ratio(q, k - r)}$` };
        },
        function productConstant(rng) {
            const h = ri(rng, 2, 4), k = 2 * h, a = signed(rng, 1, 4), c0 = choose(k, h), c2 = choose(k, h + 1), v = c0 * a + c2;
            return !v ? null : { clue: `Find the constant term in $(x^2 ${a < 0 ? '-' : '+'} ${Math.abs(a)})\\left(x + \\frac{1}{x}\\right)^${k}$.`, ...count(v), worked: `From $x^2$: multiply by the $x^{-2}$ term, whose coefficient is $${C(k, h + 1)}$, or $${c2}$\nFrom $${a}$: multiply by the constant term, $${C(k, h)}$, or $${c0}$\n$${c2} + ${br(a)} \\times ${c0} = ${v}$` };
        },
        function greatestPair(rng) {
            const k = ri(rng, 4, 9), a = ri(rng, 2, 4), r = ri(rng, 1, 2), v1 = choose(k, r) * a ** r, v2 = choose(k, r + 1) * a ** (r + 1), g = ratio(v2, v1);
            return { clue: `Find the ratio of the coefficient of $${pow(r + 1)}$ to the coefficient of $${pow(r)}$ in $(1 + ${a}x)^${k}$.`, ...tex(g), worked: `Coefficient of $${pow(r + 1)}$: $${choose(k, r + 1)} \\times ${a}${r + 1 > 1 ? `^${r + 1}` : ''} = ${v2}$\nCoefficient of $${pow(r)}$: $${choose(k, r)} \\times ${a}${r > 1 ? `^${r}` : ''} = ${v1}$\n$\\frac{${v2}}{${v1}} = ${g}$` };
        },
    ],
};

// ── Proving identities ──────────────────────────────────────────────────────────
const nC = (r) => `^{n}C_{${r}}`;
const ID = '(1 + x)^n = {}^{n}C_{0} + {}^{n}C_{1}x + \\ldots + {}^{n}C_{n}x^n';
export const IDENTITIES_B = {
    Easy: [
        function sumOfRow(rng) {
            const k = ri(rng, 4, 12);
            return { clue: `Find the value of $${C(k, 0)} + ${C(k, 1)} + \\ldots + ${C(k, k)}$.`, ...count(2 ** k), worked: `Put $x = 1$ in the expansion of $(1 + x)^{${k}}$: $2^{${k}} = ${T(2 ** k)}$` };
        },
        function whatToSubstitute(rng) {
            const k = ri(rng, 2, 6), [x, v, w] = rcFresh(rng, [['1', '2^n', `${nC(0)} + ${nC(1)} + \\ldots + ${nC('n')}`], ['-1', '0', `${nC(0)} - ${nC(1)} + ${nC(2)} - \\ldots + (-1)^n${nC('n')}`], [`${k}`, `${k + 1}^n`, `${nC(0)} + ${k}${nC(1)} + ${k}^2${nC(2)} + \\ldots + ${k}^n${nC('n')}`]], 'ext11 subst');
            return { clue: `Which value of $x$, put into the expansion of $(1 + x)^n$, gives $${w}$?`, ...tex(`x = ${x}`), worked: `Each $x^r$ must become the number beside $${nC('r')}$. The left side is then $${v}$` };
        },
        function alternating(rng) {
            const k = ri(rng, 4, 11);
            return { clue: `Find the value of $${range(k + 1, r => C(k, r)).slice(0, 3).join(' - ').replace(/( - .*?) - /, '$1 + ')} - \\ldots ${k % 2 ? '-' : '+'} ${C(k, k)}$.`, ...amount(0), worked: `Put $x = -1$ in the expansion of $(1 + x)^{${k}}$: $(1 - 1)^{${k}} = 0$` };
        },
        function weightedRow(rng) {
            const k = ri(rng, 3, 7), m = ri(rng, 2, 4);
            return { clue: `Write $${C(k, 0)} + ${m} \\times ${C(k, 1)} + ${m}^2 \\times ${C(k, 2)} + \\ldots + ${m}^${k} \\times ${C(k, k)}$ as a single power, and evaluate it.`, ...say(`$${m + 1}^${k}$, which is $${T((m + 1) ** k)}$`), worked: `Put $x = ${m}$ in the expansion of $(1 + x)^${k}$: $(1 + ${m})^${k} = ${m + 1}^${k}$, and this is $${T((m + 1) ** k)}$` };
        },
        function coefficientMatch(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, 3, 9), r = ri(rng, 2, 3);
            return { clue: `$(1 + x)^${a}(1 + x)^${b} = (1 + x)^{${a + b}}$. What is the coefficient of $${pow(r)}$ on the right side?`, ...count(choose(a + b, r)), worked: `It is $${C(a + b, r)}$, which is $${choose(a + b, r)}$` };
        },
        function halfRow(rng) {
            const k = ri(rng, 4, 11), even = rng() < 0.5;
            return { clue: `In the expansion of $(1 + x)^{${k}}$, what is the sum of the coefficients of the ${even ? 'even powers of $x$, counting the constant term' : 'odd powers of $x$'}?`, ...count(2 ** (k - 1)), worked: `$x = 1$ gives a total of $2^{${k}}$, and $x = -1$ shows that the even and odd sums are equal. Half of it is $2^{${k - 1}} = ${T(2 ** (k - 1))}$` };
        },
    ],
    Medium: [
        function proveBySubstitution(rng) {
            const k = ri(rng, 2, 6), t = ri(rng, 0, 2), [lhs, rhs, x] = [[`${nC(0)} + ${nC(1)} + ${nC(2)} + \\ldots + ${nC('n')}`, '2^n', '1'], [`${nC(0)} - ${nC(1)} + ${nC(2)} - \\ldots + (-1)^n${nC('n')}`, '0', '-1'], [`${nC(0)} + ${k}${nC(1)} + ${k}^2${nC(2)} + \\ldots + ${k}^n${nC('n')}`, `${k + 1}^n`, `${k}`]][t];
            return { clue: `Use the expansion of $(1 + x)^n$ to prove that $${lhs} = ${rhs}$${t === 1 ? ', for $n \\ge 1$' : ''}.`, ...say('Proof in the working'), worked: `$${ID}$\nPut $x = ${x}$. The left side becomes $(1 ${x === '-1' ? '- 1' : `+ ${x}`})^n$, which is $${rhs}$\nThe right side becomes the sum in the question, so the two are equal` };
        },
        function useIdentityB(rng) {
            const a = ri(rng, 3, 6), b = ri(rng, 3, 6), r = 2, v = choose(a + b, 2);
            return { clue: `By comparing coefficients of $x^2$ in $(1 + x)^${a}(1 + x)^${b} = (1 + x)^{${a + b}}$, show that $${C(a, 0)} \\times ${C(b, 2)} + ${C(a, 1)} \\times ${C(b, 1)} + ${C(a, 2)} \\times ${C(b, 0)} = {}${C(a + b, 2)}$.`, ...say('Proof in the working'), worked: `On the left, $x^2$ comes from powers that add to $${r}$: $0$ and $2$, $1$ and $1$, $2$ and $0$. This gives the sum shown\nOn the right, its coefficient is $${C(a + b, 2)}$. Check: $${choose(b, 2)} + ${a * b} + ${choose(a, 2)} = ${v}$` };
        },
        function oddSum(rng) {
            const k = 2 * ri(rng, 2, 5), odd = rng() < 0.5;
            return { clue: `Evaluate $${odd ? `${C(k, 1)} + ${C(k, 3)} + \\ldots + ${C(k, k - 1)}` : `${C(k, 0)} + ${C(k, 2)} + \\ldots + ${C(k, k)}`}$ without working out each term.`, ...count(2 ** (k - 1)), worked: `$x = 1$ gives a total of $2^{${k}} = ${2 ** k}$. $x = -1$ gives a difference of $0$ between the even and odd terms, so each half is $${2 ** k} \\div 2 = ${2 ** (k - 1)}$` };
        },
        function missingFirst(rng) {
            const k = ri(rng, 5, 12), from = ri(rng, 1, 2), less = from === 1 ? 1 : 1 + k, v = 2 ** k - less;
            return { clue: `Evaluate $${C(k, from)} + ${C(k, from + 1)} + \\ldots + ${C(k, k)}$.`, ...count(v), worked: `The whole row adds to $2^{${k}} = ${T(2 ** k)}$. Take away the missing ${from === 1 ? 'term' : 'terms'}: $${T(2 ** k)} - ${from === 1 ? '1' : `1 - ${k}`} = ${T(v)}$` };
        },
        function subsetsStory(rng) {
            const k = ri(rng, 5, 10), m = ri(rng, 1, 2), v = 2 ** k - (m === 1 ? 1 : 1 + k);
            return { clue: `A shop sells $${k}$ toppings. Show that the number of ways to choose at least ${m === 1 ? 'one' : 'two'} is $2^{${k}} - ${m === 1 ? 1 : 1 + k}$, and evaluate it.`, ...count(v), worked: `Each topping is in or out, so there are $2^{${k}} = ${T(2 ** k)}$ choices. Leave out the $${m === 1 ? 1 : 1 + k}$ with ${m === 1 ? 'none' : `none or one: $1 + ${k} = ${1 + k}$`}. $${T(2 ** k)} - ${m === 1 ? 1 : 1 + k} = ${T(v)}$` };
        },
        function pascalAlgebra() {
            return { clue: 'Compare coefficients of $x^r$ in $(1 + x)^{n + 1} = (1 + x)(1 + x)^n$ to prove that $^{n + 1}C_{r} = {}^{n}C_{r} + {}^{n}C_{r - 1}$.', ...say('Proof in the working'), worked: 'On the left, the coefficient of $x^r$ is $^{n + 1}C_{r}$\nOn the right it comes from $1 \\times {}^{n}C_{r}x^r$ and from $x \\times {}^{n}C_{r - 1}x^{r - 1}$, which add to $^{n}C_{r} + {}^{n}C_{r - 1}$' };
        },
    ],
    Hard: [
        function absorption(rng) {
            const k = ri(rng, 0, 1);
            return k ? { clue: 'Use factorials to prove that $r \\times {}^{n}C_{r} = n \\times {}^{n - 1}C_{r - 1}$.', ...say('Proof in the working'), worked: '$r \\times \\frac{n!}{r!(n - r)!}$ is $\\frac{n!}{(r - 1)!(n - r)!}$\n$n! = n(n - 1)!$, so this is $n \\times \\frac{(n - 1)!}{(r - 1)!(n - r)!}$\n$n - r = (n - 1) - (r - 1)$, so it is $n \\times {}^{n - 1}C_{r - 1}$' } : { clue: 'Explain, by choosing a team of $r$ with a captain from $n$ people, why $r \\times {}^{n}C_{r} = n \\times {}^{n - 1}C_{r - 1}$.', ...say('Explanation in the working'), worked: 'Choose the team in $^{n}C_{r}$ ways, then one of its $r$ members as captain: $r \\times {}^{n}C_{r}$\nOr choose the captain first in $n$ ways, then the other $r - 1$ from the $n - 1$ people left\nThat is $n \\times {}^{n - 1}C_{r - 1}$. Both count the same thing, so they are equal' };
        },
        function sumOfSquaresC(rng) {
            const k = ri(rng, 3, 7), g = rng() < 0.4;
            return g ? { clue: `By comparing coefficients of $x^n$ in $(1 + x)^n(1 + x)^n = (1 + x)^{2n}$, prove that $(${nC(0)})^2 + (${nC(1)})^2 + \\ldots + (${nC('n')})^2 = {}^{2n}C_{n}$.`, ...say('Proof in the working'), worked: `On the left, the coefficient of $x^n$ adds the products $${nC('r')} \\times {}${nC('n - r')}$ for $r$ from $0$ to $n$\n$${nC('n - r')} = {}${nC('r')}$, so each product is $(${nC('r')})^2$\nOn the right the coefficient is $^{2n}C_{n}$, so the two are equal` } : { clue: `Use $(1 + x)^${k}(1 + x)^${k} = (1 + x)^{${2 * k}}$ to evaluate $(${C(k, 0)})^2 + (${C(k, 1)})^2 + \\ldots + (${C(k, k)})^2$.`, ...count(choose(2 * k, k)), worked: `Compare the coefficients of $x^${k}$. On the left they are products such as $${C(k, 1)} \\times {}${C(k, k - 1)}$\n$${C(k, k - 1)} = {}${C(k, 1)}$, so each product is a square\nOn the right the coefficient is $${C(2 * k, k)}$, which is $${T(choose(2 * k, k))}$` };
        },
        function findNFromSum(rng) {
            const k = ri(rng, 5, 12), e = rng() < 0.5, v = e ? 2 ** (k - 1) : 2 ** k - 1;
            return { clue: e ? `Find $n$ if $${nC(0)} + ${nC(2)} + ${nC(4)} + \\ldots = ${v}$.` : `Find $n$ if $${nC(1)} + ${nC(2)} + \\ldots + ${nC('n')} = ${v}$.`, ...tex(`n = ${k}`), worked: e ? `The even and odd terms have equal sums, and together they make $2^n$\n$2^{n - 1} = ${v}$, and $${v} = 2^{${k - 1}}$\n$n - 1 = ${k - 1}$, so $n = ${k}$` : `With the first term, $1$, the sum is $2^n$\n$2^n = ${v} + 1 = ${v + 1}$, and $${v + 1} = 2^{${k}}$\nSo $n = ${k}$` };
        },
        function hockeyStick(rng) {
            const r = ri(rng, 2, 3), k = ri(rng, r + 3, 10), L = range(k - r + 1, i => choose(r + i, r));
            return { clue: `Use Pascal's identity to show that $${C(r, r)} + ${C(r + 1, r)} + \\ldots + ${C(k, r)} = {}${C(k + 1, r + 1)}$, and evaluate the sum.`, ...count(choose(k + 1, r + 1)), worked: `Replace $${C(r, r)}$ by $${C(r + 1, r + 1)}$, since both are $1$\nAdd the next term each time: $${C(r + 1, r + 1)} + {}${C(r + 1, r)} = {}${C(r + 2, r + 1)}$, and so on, which ends at $${C(k + 1, r + 1)}$\n$${L.join(' + ')} = ${T(choose(k + 1, r + 1))}$` };
        },
        function vandermonde(rng) {
            const m = ri(rng, 4, 8), w = ri(rng, 4, 8), v = choose(m + w, 3);
            return { clue: `A committee of $3$ is chosen from $${m}$ women and $${w}$ men. By counting in two ways, show that $${range(4, i => `${C(m, i)} \\times {}${C(w, 3 - i)}`).join(' + ')} = {}${C(m + w, 3)}$.`, ...say('Explanation in the working'), worked: `The right side counts all committees of $3$ from $${m + w}$ people, which is $${v}$\nThe left side counts them by the number of women: $0$, $1$, $2$ or $3$\n$${range(4, i => choose(m, i) * choose(w, 3 - i)).join(' + ')} = ${v}$, so the two counts agree` };
        },
    ],
};
