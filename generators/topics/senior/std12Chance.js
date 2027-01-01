// generators/topics/senior/std12Chance.js — Year 12 Standard, relative frequency and probability
// (MST-12-S1-07, MST-12-S2-09). Standard 1 stops at two stages with equally likely outcomes and
// replacement; Standard 2 multiplies along the branches of a tree, to three stages, without
// replacement too, and reads two-way tables and Venn diagrams. Fractions are given in simplest form.
//   Easy   — one probability, one branch, one cell
//   Medium — several outcomes to add, a complement, a missing part
//   Hard   — a decision, a third stage, a table to build first

import { gcd, mcq, pickName, rc, rcFresh, ri, round, shuffled } from '../../genUtils.js';
import { fraction, fracTex } from '../../shared/answers.js';
import { amount, cash, cashAnswer, cashTex, eq, merged, n, onEdge, only, say, shown, table } from '../../shared/senior.js';

const over = (a, b) => `\\frac{${a}}{${b}}`;
/** a out of b as working: \frac{6}{12} = \frac{1}{2}, or just \frac{5}{12}. */
const reduced = (a, b) => (gcd(a, b) > 1 ? `${over(a, b)} = ${fracTex(a, b)}` : over(a, b));
const P = (event) => `P(\\text{${event}})`;
const percentOf = (v, dp = 0) => amount(round(v * 100, dp), '%');

const COLOURS = ['red', 'blue', 'green', 'yellow', 'white', 'black', 'orange', 'purple'];
const THINGS = [['bag', 'counters'], ['box', 'balls'], ['bag', 'marbles'], ['jar', 'beads'], ['drawer', 'pens'], ['tub', 'tokens'], ['basket', 'pegs']];
/** A container of things in `k` colours, the counts all different: { box, many, one, cols, m, N }. */
function bag(rng, key, k, lo = 2, hi = 9) {
    const [box, many] = rcFresh(rng, THINGS, `s12 bag ${key}`), cols = shuffled(rng, COLOURS).slice(0, k), m = shuffled(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, k);
    return { box, many, one: many.slice(0, -1), cols, m, N: m.reduce((s, x) => s + x, 0) };
}
const inside = (B) => `${B.m.slice(0, -1).map((x, i) => `${n(x)} ${B.cols[i]}`).join(', ')} and ${n(B.m.at(-1))} ${B.cols[B.cols.length - 1]} ${B.many}`;
const up = (s) => s[0].toUpperCase() + s.slice(1), initial = (s) => s[0].toUpperCase();

// ── Sample spaces and simple events ─────────────────────────────────────────────
const LIKELY = [['It will rain tomorrow', 'it will not rain'], ['A train is late', 'it is not late'], ['A seed grows', 'it does not grow'], ['A team wins its next match', 'it does not win'], ['A light bulb is faulty', 'it is not faulty'], ['A driver stops at a set of lights', 'the driver does not stop'], ['A flight is full', 'it is not full']];
const NUMBERED = [['a multiple of', (k) => (x) => x % k === 0, [3, 4, 5, 6, 7]], ['a factor of', (k) => (x) => k % x === 0, [12, 18, 20, 24, 30]], ['greater than', (k) => (x) => x > k, [8, 11, 13, 14]], ['less than', (k) => (x) => x < k, [6, 7, 9, 12]]];
const SIMPLE = {
    Easy: [
        function onePick(rng) {
            const B = bag(rng, 'one', 3), i = ri(rng, 0, 2);
            return { clue: `A ${B.box} holds ${inside(B)}. One is taken out at random. Find the probability that it is ${B.cols[i]}.`, ...fraction(B.m[i], B.N), worked: `There are $${B.m.join(' + ')} = ${B.N}$ ${B.many}, and $${B.m[i]}$ are ${B.cols[i]}: $${reduced(B.m[i], B.N)}$` };
        },
        function sampleSpace(rng) {
            const cols = shuffled(rng, ['red', 'green', 'blue', 'yellow', 'white']).slice(0, 3), m = shuffled(rng, rc(rng, [[1, 2, 3], [1, 1, 4], [2, 2, 2], [1, 3, 4], [2, 3, 3]])), L = cols.map(initial), all = cols.flatMap((c, i) => Array.from({ length: m[i] }, () => ({ label: initial(c), color: c })));
            const S = `{${L.join(', ')}}`;
            return { clue: 'The spinner is spun and the colour is written down. Write the sample space, $S$, using the letters on the spinner.', answer: S, answerDisplay: `$S = \\{${L.join(', ')}\\}$`, worked: `Each different outcome is listed once, however many parts it has: $\\{${L.join(', ')}\\}$`, diagram: { type: 'spinner', essential: true, sectors: all } };
        },
        function complement(rng) {
            const [what, not] = rcFresh(rng, LIKELY, 's12 chance not'), p = ri(rng, 3, 92) / 100, pc = rng() < 0.5;
            const v = round(1 - p, 2);
            return { clue: `${what} with a probability of ${pc ? `${n(Math.round(p * 100))}%` : n(p)}. What is the probability that ${not}?`, ...(pc ? percentOf(v) : amount(v)), worked: pc ? `$100 - ${Math.round(p * 100)} = ${Math.round(v * 100)}$` : `$1 - ${p} = ${v}$` };
        },
        function notPossible(rng) {
            const good = shuffled(rng, ['$\\frac{3}{4}$', '$0.05$', '$0$', '$1$', '$37$%', '$\\frac{1}{100}$', '$0.99$', '$100$%']).slice(0, 3), a = ri(rng, 4, 9), bad = rc(rng, [`$\\frac{${a}}{${a - ri(rng, 1, 3)}}$`, `$${100 + 5 * ri(rng, 1, 9)}$%`, `$${round(1 + ri(rng, 1, 9) / 10, 1)}$`, `$-0.${ri(rng, 1, 9)}$`]);
            return { ...mcq(rng, 'Which of these cannot be a probability?', [bad, ...good]), worked: 'Every probability is from 0 (impossible) to 1 (certain), or from 0% to 100%' };
        },
        function asPercent(rng) {
            const b = rc(rng, [4, 5, 10, 20, 25, 50]), a = ri(rng, 1, b - 1), what = rcFresh(rng, ['winning a prize', 'being chosen for a team', 'drawing a blue counter', 'missing a bus', 'getting a green light', 'finding a double-yolk egg'], 's12 chance percent');
            return gcd(a, b) === 1 ? { clue: `The probability of ${what} is $${over(a, b)}$. Write this as a decimal and as a percentage.`, ...say(`${n(a / b)} and ${n(round(a / b * 100, 2))}%`), worked: `$${a} \\div ${b} = ${a / b}$, and $${a / b} \\times 100 = ${round(a / b * 100, 2)}$` } : null;
        },
        function numbered(rng) {
            const N = rc(rng, [12, 15, 20, 24, 30]), [text, make, ks] = rcFresh(rng, NUMBERED, 's12 chance number'), k = rc(rng, ks), test = make(k), list = Array.from({ length: N }, (_, i) => i + 1).filter(test);
            return list.length > 1 && list.length < 9 ? { clue: `Cards numbered from $1$ to $${N}$ are shuffled and one is chosen. Find the probability that its number is ${text} $${k}$.`, ...fraction(list.length, N), worked: `The numbers are $${list.join(', ')}$, so $${list.length}$ of the $${N}$ cards: $${reduced(list.length, N)}$` } : null;
        },
        function howSure(rng) {
            const [event, v, why] = rcFresh(rng, [['rolling a number less than $7$ on an ordinary die', 1, 'Every number on the die is less than $7$, so it is certain: $1$'], ['rolling a $0$ on an ordinary die', 0, 'There is no $0$ on the die, so it is impossible: $0$'], ['taking a red pen from a box of blue pens', 0, 'There are no red pens, so it is impossible: $0$'], ['tossing a coin and getting a head or a tail', 1, 'These are the only two outcomes, so it is certain: $1$'], ['choosing a month with more than $31$ days', 0, 'No month has more than $31$ days, so it is impossible: $0$'], ['choosing a day of the week that ends in the letter y', 1, 'All seven days end in y, so it is certain: $1$']], 's12 chance sure');
            return { clue: `What is the probability of ${event}?`, ...amount(v), worked: why };
        },
    ],
    Medium: [
        function notColour(rng) {
            const B = bag(rng, 'not', 4), i = ri(rng, 0, 3);
            return { clue: `A ${B.box} holds ${inside(B)}. One is chosen at random. Find the probability that it is not ${B.cols[i]}.`, ...fraction(B.N - B.m[i], B.N), worked: `$${P(B.cols[i])} = ${over(B.m[i], B.N)}$. $1 - ${over(B.m[i], B.N)} = ${reduced(B.N - B.m[i], B.N)}$` };
        },
        function howMany(rng) {
            const b = ri(rng, 3, 9), a = ri(rng, 1, b - 1), k = ri(rng, 3, 9), [box, many] = rcFresh(rng, THINGS, 's12 chance many'), c = rc(rng, COLOURS);
            return gcd(a, b) === 1 ? { clue: `A ${box} holds ${n(b * k)} ${many}. The probability of choosing a ${c} one is $${over(a, b)}$. How many of the ${many} are ${c}?`, ...amount(a * k), worked: `$${over(a, b)} \\times ${b * k} = ${a * k}$` } : null;
        },
        function missingChance(rng) {
            const cols = shuffled(rng, ['Red', 'Blue', 'Green', 'White', 'Gold']).slice(0, 4), p = [ri(rng, 10, 35), ri(rng, 8, 30), ri(rng, 5, 25)], q = 100 - p.reduce((s, x) => s + x, 0), i = ri(rng, 0, 3), all = [...p]; all.splice(i, 0, q);
            return q > 4 ? { clue: 'The table shows the probability of each colour on a spinner. Find the missing probability.', ...amount(q / 100), worked: `The probabilities add to $1$: $1 - (${p.map(x => x / 100).join(' + ')}) = 1 - ${round(p.reduce((s, x) => s + x, 0) / 100, 2)} = ${q / 100}$`, diagram: table(['Colour', ...cols], [['Probability', ...all.map((x, j) => (j === i ? '?' : String(x / 100)))]]) } : null;
        },
        function fromTable(rng) {
            const [title, rows] = rcFresh(rng, [['how students travel to school', ['Bus', 'Car', 'Train', 'Walk']], ['the pets of families in a street', ['Dog', 'Cat', 'Bird', 'None']], ['the drinks sold at a kiosk', ['Tea', 'Coffee', 'Juice', 'Water']], ['the sports chosen by a year group', ['Tennis', 'Netball', 'Soccer', 'Swimming']], ['the subjects students like best', ['Maths', 'Art', 'Music', 'Science']]], 's12 chance table'), m = rows.map(() => ri(rng, 5, 40)), N = m.reduce((s, x) => s + x, 0), [i, j] = shuffled(rng, [0, 1, 2, 3]).slice(0, 2);
            return { clue: `The table shows ${title}. One entry is chosen at random. Find the probability that it is ${rows[i]} or ${rows[j]}.`, ...fraction(m[i] + m[j], N), worked: `Total: $${m.join(' + ')} = ${N}$. $\\frac{${m[i]} + ${m[j]}}{${N}} = ${reduced(m[i] + m[j], N)}$`, diagram: table(['Type', ...rows], [['Number', ...m.map(String)]]) };
        },
        function angleSpinner(rng) {
            const cols = shuffled(rng, ['red', 'blue', 'green', 'yellow']).slice(0, 3), a = 10 * ri(rng, 6, 16), b = 10 * ri(rng, 6, 16), c = 360 - a - b, i = ri(rng, 0, 2), S = [a, b, c];
            return c >= 60 ? { clue: `Find the probability that this spinner lands on ${cols[i]}.`, ...fraction(S[i], 360), worked: `${i === 2 ? `The angle is $360^\\circ - ${a}^\\circ - ${b}^\\circ = ${c}^\\circ$. ` : ''}The chance is the angle out of $360^\\circ$: $${reduced(S[i], 360)}$`, diagram: { type: 'spinner', essential: true, sectors: S.map((v, j) => ({ label: up(cols[j]), color: cols[j], share: v, ...(j < 2 ? { s: `${v}°` } : {}) })) } } : null;
        },
        function afterOne(rng) {
            const B = bag(rng, 'after', 2, 4, 12), i = ri(rng, 0, 1);
            return { clue: `A ${B.box} holds ${inside(B)}. A ${B.cols[i]} ${B.one} is taken out and kept. A second one is then chosen at random. Find the probability that it is also ${B.cols[i]}.`, ...fraction(B.m[i] - 1, B.N - 1), worked: `$${B.m[i] - 1}$ ${B.cols[i]} ${B.many} are left out of $${B.N - 1}$: $${reduced(B.m[i] - 1, B.N - 1)}$` };
        },
    ],
    Hard: [
        function addSome(rng) {
            const [box, many] = rcFresh(rng, THINGS, 's12 chance add'), [c, d] = shuffled(rng, COLOURS), b = rc(rng, [4, 6, 8, 9, 10, 12]), [p, q] = rc(rng, [[1, 2], [3, 5], [2, 3], [3, 4], [3, 7], [2, 5]]), total = b * q / (q - p), a = ri(rng, 1, 6), x = total - b - a;
            return Number.isInteger(total) && x > 0 ? { clue: `A ${box} holds ${n(a)} ${c} and ${n(b)} ${d} ${many}. How many ${c} ${many} must be added so that the probability of choosing a ${c} one becomes $${over(p, q)}$?`, ...amount(x), worked: `The ${n(b)} ${d} ones become $1 - ${over(p, q)} = ${over(q - p, q)}$ of the total\nNew total: $${b} \\div ${over(q - p, q)} = ${total}$\n$${total} - ${b} - ${a} = ${x}$` } : null;
        },
        function wholeFromPart(rng) {
            const [[a, b], [c, d]] = shuffled(rng, [[1, 4], [2, 5], [1, 3], [1, 6], [3, 10], [1, 5], [3, 8]]), L = b * d / gcd(b, d), rest = L - a * L / b - c * L / d, k = ri(rng, 2, 5), [box, many] = rcFresh(rng, THINGS, 's12 chance whole'), [x, y, z] = shuffled(rng, COLOURS);
            return rest > 0 && L * k < 150 ? { clue: `The ${many} in a ${box} are ${x}, ${y} or ${z}. The probability of ${x} is $${over(a, b)}$ and the probability of ${y} is $${over(c, d)}$. There are ${n(rest * k)} ${z} ${many}. How many ${many} are there altogether?`, ...amount(L * k), worked: `$${P(x)} + ${P(y)} = ${over(a, b)} + ${over(c, d)} = ${fracTex(L - rest, L)}$\n$${P(z)} = 1 - ${fracTex(L - rest, L)} = ${fracTex(rest, L)}$\n$${rest * k} \\div ${fracTex(rest, L)} = ${L * k}$` } : null;
        },
        function timesAsLikely(rng) {
            const k = ri(rng, 2, 5), j = ri(rng, 2, 4), [x, y, z] = shuffled(rng, ['red', 'blue', 'green', 'yellow', 'white']), T = 1 + k + j;
            return k !== j ? { clue: `On a spinner, ${x} is $${k}$ times as likely as ${y}, and ${z} is $${j}$ times as likely as ${y}. There are no other colours. Find the probability of ${x}.`, ...fraction(k, T), worked: `Let the probability of ${y} be $p$. Then $${k}p + p + ${j}p = 1$\n$${T}p = 1$, so $p = ${over(1, T)}$\n$${P(x)} = ${k} \\times ${over(1, T)} = ${reduced(k, T)}$` } : null;
        },
        function betterBag(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, 3, 9), c = ri(rng, 3, 9), d = ri(rng, 3, 9), [u, v] = shuffled(rng, COLOURS), p = a / (a + b), q = c / (c + d);
            return Math.abs(p - q) > 0.03 && Math.abs(p - q) < 0.25 && !onEdge(p, 3) && !onEdge(q, 3) ? { clue: `Bag A holds ${n(a)} ${u} and ${n(b)} ${v} counters. Bag B holds ${n(c)} ${u} and ${n(d)} ${v} counters. You win if you draw a ${u} counter. Which bag gives the better chance?`, ...say(`Bag ${p > q ? 'A' : 'B'}`), worked: `Bag A: $${over(a, a + b)} ${eq(p, round(p, 3))} ${round(p, 3)}$\nBag B: $${over(c, c + d)} ${eq(q, round(q, 3))} ${round(q, 3)}$\n$${round(Math.max(p, q), 3)} > ${round(Math.min(p, q), 3)}$, so choose bag ${p > q ? 'A' : 'B'}` } : null;
        },
        function takenAway(rng) {
            const [c, d] = shuffled(rng, COLOURS), [box, many] = rcFresh(rng, THINGS, 's12 chance taken'), N = rc(rng, [20, 24, 30, 36, 40]), [p, q] = rc(rng, [[1, 4], [3, 4], [1, 3], [2, 3], [1, 2], [2, 5], [5, 6]]), r = N * p / q, x = ri(rng, 2, 6), y = ri(rng, 2, 6);
            return Number.isInteger(r) && r > x && N - r > y && x !== y ? { clue: `A ${box} holds ${n(N)} ${many}, some ${c} and the rest ${d}. The probability of choosing a ${c} one is $${over(p, q)}$. Then ${n(x)} ${c} and ${n(y)} ${d} ${many} are taken out. What is the probability of choosing a ${c} one now?`, ...fraction(r - x, N - x - y), worked: `At first there are $${over(p, q)} \\times ${N} = ${r}$ ${c} ${many}\nNow there are $${r} - ${x} = ${r - x}$ out of $${N} - ${x} - ${y} = ${N - x - y}$\n$${reduced(r - x, N - x - y)}$` } : null;
        },
        function threeStatements(rng) {
            const a = 5 * ri(rng, 3, 9), b = 5 * ri(rng, 2, 7), c = 100 - a - b, what = rcFresh(rng, [['A bus', 'early', 'on time', 'late'], ['A match', 'won', 'drawn', 'lost'], ['A parcel', 'light', 'medium', 'heavy'], ['A day', 'sunny', 'cloudy', 'wet']], 's12 chance three'), k = ri(rng, 2, 8) * 20;
            return c >= 10 && a !== b ? { clue: `${what[0]} can be ${what[1]}, ${what[2]} or ${what[3]}. The probability that it is ${what[1]} is ${n(a / 100)}, and that it is ${what[2]} is ${n(b / 100)}. Out of ${n(k)}, how many more would you expect to be ${a > c ? what[1] : what[3]} than ${a > c ? what[3] : what[1]}?`, ...amount(round(Math.abs(a - c) * k / 100, 2)), worked: `${up(what[3])}: $1 - ${a / 100} - ${b / 100} = ${c / 100}$\nExpected: $${a / 100} \\times ${k} = ${round(a * k / 100, 2)}$ and $${c / 100} \\times ${k} = ${round(c * k / 100, 2)}$\nDifference: $${round(Math.max(a, c) * k / 100, 2)} - ${round(Math.min(a, c) * k / 100, 2)} = ${round(Math.abs(a - c) * k / 100, 2)}$` } : null;
        },
    ],
};

// ── Two-stage events with equally likely outcomes ───────────────────────────────
/** Two number spinners as an array of totals or products. */
function grid(rng, op) {
    const A = rc(rng, [[1, 2, 3], [1, 2, 3, 4], [2, 4, 6], [1, 3, 5]]), B = rc(rng, [[1, 2, 3, 4], [1, 2, 3, 4, 5], [2, 3, 4, 5], [1, 2, 3]]), f = op === '×' ? (x, y) => x * y : (x, y) => x + y;
    return { A, B, op, cells: A.map(x => B.map(y => f(x, y))), all: A.flatMap(x => B.map(y => f(x, y))), N: A.length * B.length };
}
const gridOf = (G, gap = () => null) => table([G.op, ...G.B.map(String)], G.cells.map((r, i) => [String(G.A[i]), ...r.map((v, j) => gap(i, j) ?? String(v))]));
const BLANK = '\u00a0'.repeat(4);
const evenTree = (L, k) => (k ? L.map(l => ({ l, p: `1/${L.length}`, next: evenTree(L, k - 1) })).map(({ next, ...b }) => (next ? { ...b, next } : b)) : null);
const TESTS = [['an even total', (v) => v % 2 === 0], ['an odd total', (v) => v % 2 === 1]];
const TWO = {
    Easy: [
        function countOutcomes(rng) {
            const list = [['a coin is tossed', 2], ['a die is rolled', 6], ['a day of the week is chosen', 7], ['a letter from A to E is chosen', 5], ['a spinner with $4$ equal parts is spun', 4], ['a spinner with $3$ equal parts is spun', 3], ['a month is chosen', 12]], [[a, x], [b, y]] = shuffled(rng, list);
            return { clue: `In an experiment, ${a} and then ${b}. How many outcomes are possible?`, ...amount(x * y), worked: `$${x} \\times ${y} = ${x * y}$` };
        },
        function listThem(rng) {
            const [text, L] = rcFresh(rng, [['A coin is tossed twice', ['H', 'T']], ['A spinner with equal parts marked A and B is spun twice', ['A', 'B']], ['A family has two children, and each is a boy (B) or a girl (G)', ['B', 'G']], ['Two seeds are planted, and each one grows (G) or fails (F)', ['G', 'F']], ['A card marked X or Y is drawn, put back, and drawn again', ['X', 'Y']]], 's12 two list'), out = L.flatMap(x => L.map(y => x + y));
            return { clue: `${text}. List the sample space.`, answer: out.join(', '), answerDisplay: `$\\{${out.join(', ')}\\}$`, worked: `Each first result goes with each second result: $2 \\times 2 = 4$ outcomes, $${out.join(', ')}$` };
        },
        function readArray(rng) {
            const G = grid(rng, '+'), v = rc(rng, G.all), k = G.all.filter(x => x === v).length;
            return k > 1 ? { clue: `Two number spinners are spun and the results are added. The array shows every total. Find the probability of a total of ${n(v)}.`, ...fraction(k, G.N), worked: `$${v}$ appears $${k}$ times in $${G.N}$ equally likely outcomes: $${reduced(k, G.N)}$`, diagram: gridOf(G) } : null;
        },
        function readTree(rng) {
            const [text, L] = rcFresh(rng, [['a coin that is tossed twice', ['H', 'T']], ['two spins of a spinner with equal parts R, G and B', ['R', 'G', 'B']], ['two draws from cards X, Y and Z, putting the first card back', ['X', 'Y', 'Z']], ['two spins of a spinner with equal halves P and Q', ['P', 'Q']]], 's12 two tree'), N = L.length ** 2, a = rc(rng, L), same = rng() < 0.5;
            return { clue: `The tree diagram shows ${text}. All the outcomes are equally likely. Find the probability of ${same ? 'getting the same result twice' : `getting ${a} both times`}.`, ...fraction(same ? L.length : 1, N), worked: same ? `$${L.map(x => x + x).join(', ')}$ are $${L.length}$ of the $${N}$ outcomes: $${reduced(L.length, N)}$` : `$${a}${a}$ is $1$ of the $${N}$ outcomes: $${over(1, N)}$`, diagram: { type: 'tree', essential: true, stages: evenTree(L, 2) } };
        },
        function twoCoins(rng) {
            const [event, k, why] = rcFresh(rng, [['two heads', 1, 'HH'], ['two tails', 1, 'TT'], ['one head and one tail', 2, 'HT, TH'], ['no heads', 1, 'TT'], ['two results that match', 2, 'HH, TT']], 's12 two coins'), who = pickName(rng);
            return { clue: `${who} tosses two coins. The sample space is $\\{HH, HT, TH, TT\\}$. What is the probability of ${event}?`, ...fraction(k, 4), worked: `$${why}$ ${k > 1 ? `are $${k}$` : 'is $1$'} of the $4$ outcomes: $${reduced(k, 4)}$` };
        },
        function coinAndDie(rng) {
            const v = ri(rng, 1, 6), h = rc(rng, ['a head', 'a tail']);
            return { clue: `A coin is tossed and a die is rolled. What is the probability of ${h} and a $${v}$?`, ...fraction(1, 12), worked: `There are $2 \\times 6 = 12$ equally likely outcomes and this is one of them: $${over(1, 12)}$` };
        },
    ],
    Medium: [
        function arrayAtLeast(rng) {
            const G = grid(rng, rc(rng, ['+', '×'])), s = [...new Set(G.all)].sort((x, y) => x - y), v = rc(rng, s.slice(2, -1)), more = rng() < 0.5, k = G.all.filter(x => (more ? x >= v : x < v)).length;
            return k > 1 && k < G.N ? { clue: `Two number spinners are spun and the results are ${G.op === '+' ? 'added' : 'multiplied'}. The array shows every ${G.op === '+' ? 'total' : 'product'}. Find the probability that it is ${more ? 'at least' : 'less than'} ${n(v)}.`, ...fraction(k, G.N), worked: `Count the results that are ${more ? `$${v}$ or more` : `less than $${v}$`}: $${k}$ of $${G.N}$. $${reduced(k, G.N)}$`, diagram: gridOf(G) } : null;
        },
        function twoDice(rng) {
            const v = ri(rng, 3, 11), pairs = []; for (let i = 1; i <= 6; i++) if (v - i >= 1 && v - i <= 6) pairs.push(`(${i}, ${v - i})`);
            return { clue: `Two standard six-sided dice are rolled. Find the probability that the two numbers add to ${n(v)}.`, ...fraction(pairs.length, 36), worked: `$${pairs.join(', ')}$ ${pairs.length > 1 ? `are $${pairs.length}$` : 'is $1$'} of the $6 \\times 6 = 36$ outcomes. $${reduced(pairs.length, 36)}$` };
        },
        function twoDigits(rng) {
            const D = shuffled(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort((a, b) => a - b), all = D.flatMap(a => D.map(b => 10 * a + b)), [text, f] = rcFresh(rng, [['is even', (x) => x % 2 === 0], ['is greater than $50$', (x) => x > 50], ['is a multiple of $3$', (x) => x % 3 === 0], ['is less than $45$', (x) => x < 45], ['is odd', (x) => x % 2 === 1]], 's12 two digit'), hit = all.filter(f);
            return hit.length > 1 && hit.length < 9 ? { clue: `Three cards show the digits $${D[0]}$, $${D[1]}$ and $${D[2]}$. One card is drawn for the tens digit and put back. Another is drawn for the units digit. Find the probability that the two-digit number ${text}.`, ...fraction(hit.length, 9), worked: `There are $3 \\times 3 = 9$ numbers. $${hit.join(', ')}$ fit, so $${reduced(hit.length, 9)}$` } : null;
        },
        function atLeastOne(rng) {
            const k = ri(rng, 3, 6), v = ri(rng, 1, k), N = k * k, w = N - (k - 1) ** 2;
            return { clue: `A spinner has ${n(k)} equal parts numbered $1$ to $${k}$. It is spun twice. Find the probability of getting a $${v}$ at least once.`, ...fraction(w, N), worked: `No $${v}$ at all: $${k - 1} \\times ${k - 1} = ${(k - 1) ** 2}$ of the $${N}$ outcomes. $1 - ${over((k - 1) ** 2, N)} = ${reduced(w, N)}$` };
        },
        function oneOfEach(rng) {
            const [c, d] = shuffled(rng, COLOURS), a = ri(rng, 1, 3), b = ri(rng, 1, 3), N = a + b, [box, many] = rcFresh(rng, THINGS, 's12 two each');
            return N > 2 && N < 6 && initial(c) !== initial(d) ? { clue: `A ${box} holds ${n(a)} ${c} and ${n(b)} ${d} ${many}. One is chosen, its colour is written down and it is put back. Then another is chosen. Complete the array to find the probability of one of each colour.`, ...fraction(2 * a * b, N * N), worked: `There are $${N} \\times ${N} = ${N * N}$ outcomes. ${up(c)} then ${d}: $${a} \\times ${b} = ${a * b}$, and the other order: $${a * b}$. $${reduced(2 * a * b, N * N)}$`, diagram: pairsOf(c, a, d, b, () => ''), answerDiagram: pairsOf(c, a, d, b, (p, q) => `${p}, ${q}`) } : null;
        },
        function expectedPairs(rng) {
            const G = grid(rng, '+'), [text, f] = rc(rng, TESTS), k = G.all.filter(f).length, t = G.N * ri(rng, 4, 15);
            return k && k < G.N ? { clue: `Two number spinners are spun and the results are added. The array shows every total. How many times would you expect ${text} in ${n(t)} turns?`, ...amount(k * t / G.N), worked: `$${over(k, G.N)}$ of the outcomes fit. $${over(k, G.N)} \\times ${t} = ${k * t / G.N}$`, diagram: gridOf(G) } : null;
        },
    ],
    Hard: [
        function buildArray(rng) {
            const G = grid(rng, rc(rng, ['+', '×'])), s = [...new Set(G.all)].sort((x, y) => x - y), v = rc(rng, s.slice(2, -2)), k = G.all.filter(x => x > v).length;
            return v && k > 1 ? { clue: `Two number spinners are spun and the results are ${G.op === '+' ? 'added' : 'multiplied'}. Complete the array. Find the probability of a result greater than ${n(v)}.`, ...fraction(k, G.N), worked: `There are $${G.A.length} \\times ${G.B.length} = ${G.N}$ equally likely results\n$${k}$ of them are greater than $${v}$\n$${reduced(k, G.N)}$`, diagram: gridOf(G, () => BLANK), answerDiagram: gridOf(G) } : null;
        },
        function isItFair(rng) {
            const [p, q] = rcFresh(rng, [['Ava', 'Ben'], ['Mia', 'Leo'], ['Zoe', 'Sam'], ['Ruby', 'Kai']], 's12 two fair'), t = ri(rng, 5, 9); let lo = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j < t) lo++;
            return { clue: `Two six-sided dice are rolled and the numbers are added. ${p} wins if the total is less than ${n(t)}. Otherwise ${q} wins. Who is more likely to win, and what is the probability that they win?`, ...(lo === 18 ? say('Neither: each has a probability of $\\frac{1}{2}$') : say(`${lo > 18 ? p : q}, $${fracTex(Math.max(lo, 36 - lo), 36)}$`)), worked: `$${lo}$ of the $36$ outcomes have a total less than $${t}$\n${p}: $${reduced(lo, 36)}$\n${q}: $1 - ${fracTex(lo, 36)} = ${fracTex(36 - lo, 36)}$` };
        },
        function sameColour(rng) {
            const cols = shuffled(rng, COLOURS).slice(0, 3), m = [ri(rng, 1, 4), ri(rng, 1, 4), ri(rng, 1, 4)], N = m.reduce((s, x) => s + x, 0), k = m.reduce((s, x) => s + x * x, 0), [box, many] = rcFresh(rng, THINGS, 's12 two same');
            return N > 4 && new Set(m).size > 1 ? { clue: `A ${box} holds ${n(m[0])} ${cols[0]}, ${n(m[1])} ${cols[1]} and ${n(m[2])} ${cols[2]} ${many}. One is drawn, put back, and another is drawn. Find the probability that both are the same colour.`, ...fraction(k, N * N), worked: `There are $${N} \\times ${N} = ${N * N}$ equally likely outcomes\nSame colour: $${m.map(x => `${x} \\times ${x}`).join(' + ')} = ${k}$\n$${reduced(k, N * N)}$` } : null;
        },
        function gameValue(rng) {
            const v = ri(rng, 4, 10), k = 6 - Math.abs(7 - v), t = 36 * ri(rng, 2, 6), fee = ri(rng, 1, 3), prize = ri(rng, 4, 9), won = k * t / 36, gain = t * fee - won * prize;
            return gain > 0 ? { clue: `At a school fair, players pay ${cash(fee)} to roll two six-sided dice. A total of ${n(v)} wins ${cash(prize)}. If ${n(t)} people play, how much profit should the school expect?`, ...cashAnswer(gain), worked: `$${k}$ of the $36$ outcomes win, so expect $${over(k, 36)} \\times ${t} = ${won}$ winners\nMoney in: $${t} \\times ${fee} = ${cashTex(t * fee)}$, prizes: $${won} \\times ${prize} = ${cashTex(won * prize)}$\n$${t * fee} - ${won * prize} = ${cashTex(gain)}$` } : null;
        },
        function differentParts(rng) {
            const a = ri(rng, 3, 5), b = ri(rng, 4, 6), hit = []; for (let i = 1; i <= a; i++) for (let j = 1; j <= b; j++) if (i > j) hit.push(`(${i}, ${j})`);
            return a !== b ? { clue: `Spinner A has equal parts numbered $1$ to $${a}$ and spinner B has equal parts numbered $1$ to $${b}$. Both are spun. Find the probability that A shows a larger number than B.`, ...fraction(hit.length, a * b), worked: `There are $${a} \\times ${b} = ${a * b}$ equally likely outcomes\nA is larger in $${hit.join(', ')}$\nThis is $${hit.length}$ outcomes: $${reduced(hit.length, a * b)}$` } : null;
        },
        function secondNumber(rng) {
            const k = ri(rng, 4, 6), lo = k * (k - 1) / 2, what = rcFresh(rng, ['spinner', 'set of cards', 'wheel'], 's12 two second'), verb = what === 'set of cards' ? 'One card is drawn and put back, then another is drawn' : 'It is used twice';
            return { clue: `A ${what} has the numbers $1$ to $${k}$, all equally likely. ${verb}. Find the probability that the second number is greater than the first.`, ...fraction(lo, k * k), worked: `There are $${k} \\times ${k} = ${k * k}$ outcomes\n$${k}$ have two equal numbers, which leaves $${k * k} - ${k} = ${k * k - k}$\nHalf of these have a greater second number: $${over(lo, k * k)}${gcd(lo, k * k) > 1 ? ` = ${fracTex(lo, k * k)}` : ''}$` };
        },
    ],
};

// ── Relative and expected frequency ─────────────────────────────────────────────
/** Every pair of colours when one thing is chosen twice, a of colour c and b of colour d: first choice down the side. */
const pairsOf = (c, a, d, b, cell) => { const all = [...Array(a).fill(initial(c)), ...Array(b).fill(initial(d))]; return table(['', ...all], all.map(p => [p, ...all.map(q => cell(p, q))])); };
const TRIALS = [['A drawing pin is dropped', 'lands point up', 'times'], ['A bent coin is tossed', 'shows a head', 'times'], ['A bottle is flipped', 'lands upright', 'times'], ['A basketballer takes free throws', 'scores', 'times'], ['A paper cup is thrown', 'lands on its side', 'times'], ['A machine fills jars', 'leaves one underweight', 'times'], ['A bus route is checked', 'has a late bus', 'times']];
const EXPECT = [['A die is rolled', 'a $4$', 1, 6], ['A coin is tossed', 'a head', 1, 2], ['A card is drawn from a full pack and put back', 'a heart', 1, 4], ['A die is rolled', 'a number greater than $4$', 1, 3], ['A spinner with $5$ equal parts, one of them red, is spun', 'red', 1, 5], ['A spinner with $8$ equal parts, three of them blue, is spun', 'blue', 3, 8]];
const FREQUENCY = {
    Easy: [
        function relative(rng) {
            const [what, event] = rcFresh(rng, TRIALS, 's12 freq rel'), N = rc(rng, [20, 25, 40, 50, 80, 100, 200]), k = ri(rng, Math.ceil(N * 0.1), Math.floor(N * 0.9));
            return { clue: `${what} ${n(N)} times, and ${event.replace(/^(shows|lands|scores|leaves|has)/, 'it $1')} ${n(k)} of these times. Find the relative frequency, as a decimal.`.replace('takes free throws', 'takes a free throw').replace(/fills jars (\S+) times, and it leaves one underweight (\S+) of these times\./, 'fills $1 jars, and $2 of them are underweight.'), ...amount(k / N), worked: `$${k} \\div ${N} = ${k / N}$` };
        },
        function expected(rng) {
            const [what, event, a, b] = rcFresh(rng, EXPECT, 's12 freq exp'), t = b * ri(rng, 5, 40);
            return { clue: `${what} ${n(t)} times. How many times would you expect ${event}?`, ...amount(a * t / b), worked: `$np = ${t} \\times ${over(a, b)} = ${a * t / b}$` };
        },
        function expectedDecimal(rng) {
            const [who, p] = rcFresh(rng, [['a seed will grow', 0.85], ['a bus will be late', 0.15], ['a customer will buy a drink', 0.6], ['a phone will be returned', 0.04], ['a voter will vote early', 0.35], ['a flight will be delayed', 0.12], ['a visitor will use the car park', 0.45]], 's12 freq decimal'), t = 100 * ri(rng, 2, 15);
            return { clue: `The probability that ${who} is ${n(p)}. How many would you expect out of ${n(t)}?`, ...amount(round(p * t, 2)), worked: `$np = ${t} \\times ${p} = ${round(p * t, 2)}$` };
        },
        function moreTrials(rng) {
            const what = rcFresh(rng, [['a die is rolled', 'a $6$'], ['a coin is tossed', 'a head'], ['a spinner is spun', 'red'], ['a card is drawn and put back', 'a club']], 's12 freq more'), who = pickName(rng);
            return { ...mcq(rng, `${who} records how often ${what[1]} comes up as ${what[0]} many times. What should happen to the relative frequency as the number of trials grows?`, ['It gets closer to the theoretical probability', 'It gets closer to $1$', 'It keeps getting larger', 'It becomes exactly $\\frac{1}{2}$']), worked: 'With more trials, the relative frequency settles close to the theoretical probability' };
        },
        function bestEstimate(rng) {
            const N = shuffled(rng, [20, 50, 100, 500, 1000]).slice(0, 3), names = shuffled(rng, ['Ava', 'Ben', 'Mia', 'Leo', 'Zoe', 'Sam']).slice(0, 3), i = N.indexOf(Math.max(...N)), r = N.map(x => Math.round(x * (0.55 + 0.1 * rng())));
            return { clue: 'Three students drop the same drawing pin and count how often it lands point up. Whose results give the best estimate of the probability?', ...say(names[i]), worked: `${names[i]} did the most trials, $${N[i]}$, so that relative frequency should be closest to the real probability`, diagram: table(['Student', ...names], [['Drops', ...N.map(String)], ['Point up', ...r.map(String)]]) };
        },
        function fromTable(rng) {
            const cols = shuffled(rng, ['Red', 'Blue', 'Green', 'White']), N = rc(rng, [50, 100, 200]), m = [0.2 + 0.15 * rng(), 0.15 + 0.15 * rng(), 0.1 + 0.15 * rng()].map(x => Math.round(x * N)), all = [...m, N - m.reduce((s, x) => s + x, 0)], i = ri(rng, 0, 3);
            return { clue: `A spinner is spun ${n(N)} times and the results are recorded. Find the relative frequency of ${cols[i].toLowerCase()}, as a percentage.`, ...amount(round(all[i] / N * 100, 2), '%'), worked: `$${over(all[i], N)} \\times 100 = ${round(all[i] / N * 100, 2)}$`, diagram: table(['Colour', ...cols], [['Frequency', ...all.map(String)]]) };
        },
    ],
    Medium: [
        function fromSample(rng) {
            const [a, b, c] = rcFresh(rng, [['light globes', 'are faulty', 'made in a week'], ['voters', 'support a new park', 'in the town'], ['apples', 'are bruised', 'in a shipment'], ['students', 'walk to school', 'in the region'], ['parcels', 'arrive late', 'sent in a month'], ['shoppers', 'pay by phone', 'in a day']], 's12 freq sample'), N = rc(rng, [40, 50, 80, 100, 200]), k = ri(rng, 3, Math.floor(N * 0.6)), T = N * ri(rng, 6, 60);
            return { clue: `In a sample of ${n(N)} ${a}, ${n(k)} ${b}. Estimate how many of the ${n(T)} ${a} ${c} ${b}.`, ...amount(k * T / N), worked: `Relative frequency: $${k} \\div ${N} = ${k / N}$. $${k / N} \\times ${T} = ${k * T / N}$` };
        },
        function howManyTrials(rng) {
            const [what, event, a, b] = rcFresh(rng, EXPECT, 's12 freq trials'), k = a * ri(rng, 8, 45);
            return { clue: `${what} many times. ${up(event.replace(/^\$/, 'a $'))} is expected ${n(k)} times. How many trials is this?`.replace('A number', 'A number').replace('a a', 'a'), ...amount(k * b / a), worked: `$n \\times ${over(a, b)} = ${k}$, so $n = ${k} \\div ${over(a, b)} = ${k * b / a}$` };
        },
        function dieTable(rng) {
            const N = 60 * ri(rng, 1, 4), e = N / 6, m = Array.from({ length: 5 }, () => Math.round(e * (0.75 + 0.5 * rng()))), last = N - m.reduce((s, x) => s + x, 0), all = [...m, last], i = ri(rng, 0, 5), d = Math.abs(all[i] - e);
            return last > e * 0.6 && last < e * 1.5 && d ? { clue: `A die is rolled ${n(N)} times. How many ${all[i] > e ? 'more' : 'fewer'} ${['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'][i]} were rolled than expected?`, ...amount(d), worked: `Expected: $${N} \\times ${over(1, 6)} = ${e}$. $${Math.max(all[i], e)} - ${Math.min(all[i], e)} = ${d}$`, diagram: table(['Number', '1', '2', '3', '4', '5', '6'], [['Frequency', ...all.map(String)]]) } : null;
        },
        function missingFrequency(rng) {
            const N = rc(rng, [50, 80, 100, 200]), cols = shuffled(rng, ['Red', 'Blue', 'Green', 'White']), m = [ri(rng, 15, 30), ri(rng, 10, 25), ri(rng, 10, 25)].map(x => Math.round(x * N / 100)), q = N - m.reduce((s, x) => s + x, 0), i = ri(rng, 0, 3), all = [...m]; all.splice(i, 0, q);
            return { clue: `A spinner was spun ${n(N)} times, but one frequency is missing. Find the relative frequency of ${cols[i].toLowerCase()}, as a decimal.`, ...amount(q / N), worked: `$${N} - (${m.join(' + ')}) = ${q}$. $${q} \\div ${N} = ${q / N}$`, diagram: table(['Colour', ...cols], [['Frequency', ...all.map((x, j) => (j === i ? '?' : String(x)))]]) };
        },
        function twoTrials(rng) {
            const [what, event] = rcFresh(rng, TRIALS.slice(0, 5), 's12 freq two'), a = 10 * ri(rng, 2, 9), b = 10 * ri(rng, 10, 30), p = 0.25 + 0.4 * rng(), x = Math.round(a * p), y = Math.round(b * (p + 0.05)), r = (x + y) / (a + b);
            return !onEdge(r, 2) ? { clue: `${what.replace('takes free throws', 'takes a free throw')} ${n(a)} times and ${event.replace(/^(shows|lands|scores)/, 'it $1').replace('it scores', 'scores')} ${n(x)} times. In another ${n(b)} trials this happens ${n(y)} times. Use all the results to estimate the probability, to 2 decimal places.`, ...amount(round(r, 2)), worked: `$\\frac{${x} + ${y}}{${a} + ${b}} = ${over(x + y, a + b)} ${eq(r, round(r, 2))} ${round(r, 2)}$` } : null;
        },
        function weatherDays(rng) {
            const [month, d] = rcFresh(rng, [['April', 30], ['June', 30], ['September', 30], ['November', 30]], 's12 freq month'), y = rc(rng, [5, 8, 10, 20]), k = ri(rng, Math.round(y * 5), Math.round(y * 14)), p = k / (d * y), e = p * d;
            return { clue: `Over the last ${n(y)} years, it rained on ${n(k)} of the days in ${month}. ${month} has $${d}$ days. On how many days of ${month} next year would you expect rain, to the nearest day?`, ...amount(Math.round(e), ' days'), worked: `Rain fell on $${over(k, d * y)}$ of the days. $${d} \\times ${over(k, d * y)} ${eq(e, Math.round(e))} ${Math.round(e)}$`, _edge: onEdge(e, 0) };
        },
    ],
    Hard: [
        function insurance(rng) {
            const what = rcFresh(rng, [['bicycles', 'is stolen'], ['phones', 'is broken'], ['laptops', 'is lost'], ['cameras', 'is damaged']], 's12 freq insure'), p = rc(rng, [0.02, 0.03, 0.04, 0.05]), N = 100 * ri(rng, 8, 40), v = 100 * ri(rng, 6, 20), fee = Math.ceil(p * v * rc(rng, [1.4, 1.6, 1.9]) / 5) * 5, out = N * p * v, gain = N * fee - out;
            return gain > 0 ? { clue: `A company insures ${n(N)} ${what[0]} for a year at ${cash(fee)} each. The probability that one ${what[1]} is ${n(p)}, and the company then pays ${cash(v)}. How much should it expect to have left after paying claims?`, ...cashAnswer(round(gain, 2)), worked: `Expected claims: $${N} \\times ${p} = ${round(N * p, 2)}$\nPaid in: $${N} \\times ${fee} = ${cashTex(N * fee)}$, paid out: $${round(N * p, 2)} \\times ${v} = ${cashTex(round(out, 2))}$\n$${N * fee} - ${round(out, 2)} = ${cashTex(round(gain, 2))}$` } : null;
        },
        function twoMachines(rng) {
            const a = 100 * ri(rng, 3, 9), b = 100 * ri(rng, 3, 9), x = ri(rng, 6, 40), y = ri(rng, 6, 40), p = x / a, q = y / b, what = rcFresh(rng, ['bolts', 'bottles', 'batteries', 'tiles'], 's12 freq machine'), T = 1000 * ri(rng, 2, 9), lo = Math.min(p, q), e = lo * T;
            return a !== b && Math.abs(p - q) > 0.005 && Number.isInteger(round(p * 10000, 6)) && Number.isInteger(round(q * 10000, 6)) && Number.isInteger(round(e, 6)) ? { clue: `Machine A made ${n(x)} faulty ${what} out of ${n(a)}. Machine B made ${n(y)} faulty ${what} out of ${n(b)}. The better machine is chosen to make ${n(T)} ${what}. How many of these are expected to be faulty?`, ...amount(round(e, 0)), worked: `A: $${x} \\div ${a} = ${p}$\nB: $${y} \\div ${b} = ${q}$, so ${p < q ? 'A' : 'B'} is better\n$${lo} \\times ${T} = ${round(e, 0)}$` } : null;
        },
        function fairDie(rng) {
            const N = rc(rng, [120, 180, 240, 300, 600]), biased = rng() < 0.5, r = biased ? rc(rng, [0.27, 0.3, 0.32, 0.35]) : rc(rng, [0.15, 0.16, 0.17, 0.18]), k = Math.round(N * r), f = k / N;
            return !onEdge(f, 2) ? { clue: `A die is rolled ${n(N)} times and a six comes up ${n(k)} times. Compare the relative frequency, to 2 decimal places, with the theoretical probability. Does the die seem fair?`, ...say(biased ? `No, $${round(f, 2)}$ is much more than $0.17$` : `Yes, $${round(f, 2)}$ is close to $0.17$`), worked: `Relative frequency: $${k} \\div ${N} ${eq(f, round(f, 2))} ${round(f, 2)}$\nTheoretical probability: $1 \\div 6 \\approx 0.17$\n${biased ? 'With so many rolls, a difference this large suggests that the die is not fair' : 'The two are close, so the die seems fair'}` } : null;
        },
        function stallProfit(rng) {
            const [a, b] = rc(rng, [[1, 4], [1, 5], [1, 6], [3, 10], [1, 8], [2, 9]]), t = b * ri(rng, 10, 30), fee = ri(rng, 2, 5), prize = ri(rng, fee + 2, fee * 3), w = a * t / b, gain = t * fee - w * prize, what = rcFresh(rng, ['hoopla', 'a lucky dip', 'a dart game', 'a duck pond'], 's12 freq stall');
            return gain > 0 ? { clue: `A charity runs ${what} at ${cash(fee)} a turn. The probability of winning is $${over(a, b)}$ and each winner gets a prize that costs ${cash(prize)}. What profit is expected from ${n(t)} turns?`, ...cashAnswer(gain), worked: `Expected winners: $${t} \\times ${over(a, b)} = ${w}$\nMoney in: $${t} \\times ${fee} = ${cashTex(t * fee)}$, prizes: $${w} \\times ${prize} = ${cashTex(w * prize)}$\n$${t * fee} - ${w * prize} = ${cashTex(gain)}$` } : null;
        },
        function sowEnough(rng) {
            const p = rc(rng, [0.6, 0.75, 0.8, 0.85, 0.9]), w = ri(rng, 40, 300), v = w / p, N = Math.ceil(v - 1e-9), pack = rc(rng, [20, 25, 50]), k = Math.ceil(N / pack), what = rcFresh(rng, ['tomato', 'sunflower', 'bean', 'pumpkin'], 's12 freq sow');
            return !onEdge(v, 1) && v % pack > 1 ? { clue: `The probability that a ${what} seed grows is ${n(p)}. A gardener wants to expect at least ${n(w)} plants. Seeds come in packets of ${n(pack)}. How many packets are needed?`, ...amount(k, ' packets'), worked: `Seeds needed: $${w} \\div ${p} ${eq(v, round(v, 1))} ${round(v, 1)}$\nPackets: $${round(v, 1)} \\div ${pack} ${eq(round(v, 1) / pack, round(round(v, 1) / pack, 2))} ${round(round(v, 1) / pack, 2)}$\nRound up to $${k}$ packets` } : null;
        },
        function whichClaim(rng) {
            const N = 100 * ri(rng, 2, 6), claim = rc(rng, [0.9, 0.95, 0.98]), k = Math.round(N * (claim - rc(rng, [0.06, 0.08, 0.11]))), f = round(k / N * 100, 1), what = rcFresh(rng, [['An airline', 'flights', 'leave on time'], ['A courier', 'parcels', 'arrive the next day'], ['A shop', 'orders', 'are correct'], ['A phone company', 'calls', 'are answered in a minute']], 's12 freq claim'), e = round(N * claim, 1);
            return Number.isInteger(e) ? { clue: `${what[0]} claims that ${n(round(claim * 100, 0))}% of its ${what[1]} ${what[2]}. In a survey of ${n(N)} ${what[1]}, ${n(k)} did. How many fewer is this than the claim predicts, and what was the relative frequency as a percentage?`, ...say(`${n(e - k)} fewer, ${n(f)}%`), worked: `Expected: $${N} \\times ${claim} = ${e}$\n$${e} - ${k} = ${e - k}$\n$${over(k, N)} \\times 100 ${eq(k / N * 100, f)} ${f}$` } : null;
        },
    ],
};

// ── Standard 2: multistage events ───────────────────────────────────────────────
const dec = (v) => round(v, 4);
/** The same two outcomes at every stage: a tree with decimals. */
const repeatTree = (l, m, p, k, gap = () => null, at = '') => (k ? [[l, p], [m, round(1 - p, 4)]].map(([x, q]) => ({ l: x, p: gap(at + x) ?? String(q), ...(k > 1 ? { next: repeatTree(l, m, p, k - 1, gap, at + x) } : {}) })) : null);
/** Draws without replacement from a of one kind and b of another. */
function drawTree(l, m, a, b, k, gap = () => null, at = '') {
    return [[l, a], [m, b]].filter(([, x]) => x > 0).map(([x, c]) => ({ l: x, p: gap(at + x) ?? `${c}/${a + b}`, ...(k > 1 ? { next: x === l ? drawTree(l, m, a - 1, b, k - 1, gap, at + x) : drawTree(l, m, a, b - 1, k - 1, gap, at + x) } : {}) }));
}
const tree = (stages) => ({ type: 'tree', essential: true, stages });
const CHANCES = [['A goalkeeper saves a penalty', 'S', 'M', 'saves', 'penalties'], ['A bus is late', 'L', 'T', 'late buses', 'days'], ['A seed grows', 'G', 'F', 'seeds that grow', 'seeds'], ['A player scores from a free throw', 'S', 'M', 'scores', 'throws'], ['It rains', 'R', 'D', 'wet days', 'days'], ['An archer hits the centre', 'H', 'M', 'hits', 'arrows']];
const PAIRS = [['Mia passes a driving test', 'Leo passes', 0], ['a train is late', 'a bus is late', 0], ['the home team wins', 'the visiting team in another match wins', 0], ['the first alarm works', 'the second alarm works', 0], ['Ava arrives early', 'Ben arrives early', 0], ['a printer jams', 'a scanner fails', 0]];
const tenth = (rng, lo = 2, hi = 8) => ri(rng, lo, hi) / 10;
const MULTI = {
    Easy: [
        function bothHappen(rng) {
            const [a, b] = rcFresh(rng, PAIRS, 's12 multi both'), p = tenth(rng), q = tenth(rng, 1, 9);
            return { clue: `The probability that ${a} is ${n(p)}. The probability that ${b} is ${n(q)}. One does not affect the other. Find the probability that both happen.`, ...amount(dec(p * q)), worked: `$P(A \\text{ and } B) = P(A) \\times P(B) = ${p} \\times ${q} = ${dec(p * q)}$` };
        },
        function missingBranch(rng) {
            const [what, l, m] = rcFresh(rng, CHANCES, 's12 multi branch'), p = ri(rng, 12, 88) / 100;
            return { clue: `${what} with a probability of ${n(p)}. Find the probability that belongs at ? on this tree diagram.`, ...amount(round(1 - p, 2)), worked: `The branches from a point add to $1$: $1 - ${p} = ${round(1 - p, 2)}$`, diagram: tree(repeatTree(l, m, p, 2, (at) => (at === m ? '?' : at.length > 1 ? '' : null))) };
        },
        function alongBranches(rng) {
            const [what, l, m, , tries] = rcFresh(rng, CHANCES, 's12 multi along'), p = tenth(rng), end = rc(rng, [l + l, l + m, m + m]), f = (c) => (c === l ? p : round(1 - p, 1));
            return { clue: `${what} with a probability of ${n(p)}. The tree diagram shows two ${tries}. Find the probability of ${end[0]} then ${end[1]}.`, ...amount(dec(f(end[0]) * f(end[1]))), worked: `Multiply along the branches: $${f(end[0])} \\times ${f(end[1])} = ${dec(f(end[0]) * f(end[1]))}$`, diagram: tree(repeatTree(l, m, p, 2)) };
        },
        function threeStages(rng) {
            const list = [['$3$ entrees', 3], ['$4$ main courses', 4], ['$5$ main courses', 5], ['$2$ desserts', 2], ['$3$ desserts', 3], ['$6$ drinks', 6]], [[a, x], [b, y], [c, z]] = shuffled(rng, list), who = pickName(rng);
            return a.slice(3) !== b.slice(3) && b.slice(3) !== c.slice(3) && a.slice(3) !== c.slice(3) ? { clue: `${who} chooses one of ${a}, one of ${b} and one of ${c}. How many different choices are possible?`, ...amount(x * y * z), worked: `$${x} \\times ${y} \\times ${z} = ${x * y * z}$` } : null;
        },
        function secondDraw(rng) {
            const B = bag(rng, 'second', 2, 3, 9), i = ri(rng, 0, 1), j = ri(rng, 0, 1), k = B.m[j] - (i === j ? 1 : 0);
            return { clue: `A ${B.box} holds ${inside(B)}. Two are drawn, one after the other, without replacement. The first is ${B.cols[i]}. What is the probability that the second is ${B.cols[j]}?`, ...fraction(k, B.N - 1), worked: `$${B.N - 1}$ ${B.many} are left and $${k}$ of them are ${B.cols[j]}: $${reduced(k, B.N - 1)}$` };
        },
        function threeCoins(rng) {
            const [event, k, list] = rcFresh(rng, [['three heads', 1, 'HHH'], ['no heads', 1, 'TTT'], ['exactly one head', 3, 'HTT, THT, TTH'], ['exactly two heads', 3, 'HHT, HTH, THH'], ['three results the same', 2, 'HHH, TTT']], 's12 multi coins');
            return { clue: `A coin is tossed three times. Use the tree diagram to find the probability of ${event}.`, ...fraction(k, 8), worked: `There are $8$ equally likely outcomes and $${list}$ ${k > 1 ? `are $${k}$` : 'is $1$'} of them: $${reduced(k, 8)}$`, diagram: tree(evenTree(['H', 'T'], 3)) };
        },
    ],
    Medium: [
        function oneOfTwo(rng) {
            const [what, l, m, , tries] = rcFresh(rng, CHANCES, 's12 multi one'), p = tenth(rng), q = round(1 - p, 1);
            return p !== 0.5 ? { clue: `${what} with a probability of ${n(p)}. The tree diagram shows two ${tries}. Find the probability of one ${l} and one ${m}, in either order.`, ...amount(dec(2 * p * q)), worked: `$${l}${m}$: $${p} \\times ${q} = ${dec(p * q)}$. $${m}${l}$: $${q} \\times ${p} = ${dec(p * q)}$. $${dec(p * q)} + ${dec(p * q)} = ${dec(2 * p * q)}$`, diagram: tree(repeatTree(l, m, p, 2)) } : null;
        },
        function bothSame(rng) {
            const B = bag(rng, 'both', 2, 2, 7), [a, b] = B.m, N = B.N, i = ri(rng, 0, 1), x = B.m[i], [l, m] = B.cols.map(initial);
            return l !== m ? { clue: `A ${B.box} holds ${inside(B)}. Two are drawn without replacement. Find the probability that both are ${B.cols[i]}.`, ...fraction(x * (x - 1), N * (N - 1)), worked: `$${over(x, N)} \\times ${over(x - 1, N - 1)} = ${reduced(x * (x - 1), N * (N - 1))}$`, diagram: tree(drawTree(l, m, a, b, 2)) } : null;
        },
        function atLeastOne(rng) {
            const [a, b] = rcFresh(rng, PAIRS, 's12 multi least'), p = tenth(rng), q = tenth(rng), v = dec(1 - (1 - p) * (1 - q));
            return { clue: `The probability that ${a} is ${n(p)}, and the probability that ${b} is ${n(q)}. The two are not connected. Find the probability that at least one of them happens.`, ...amount(v), worked: `Neither happens: $${round(1 - p, 1)} \\times ${round(1 - q, 1)} = ${dec((1 - p) * (1 - q))}$. $1 - ${dec((1 - p) * (1 - q))} = ${v}$` };
        },
        function differentColours(rng) {
            const B = bag(rng, 'differ', 2, 2, 8), [a, b] = B.m, N = B.N;
            return { clue: `Two ${B.many} are taken from a ${B.box} without replacement. The ${B.box} holds ${inside(B)}. Find the probability that they are different colours.`, ...fraction(2 * a * b, N * (N - 1)), worked: `$${over(a, N)} \\times ${over(b, N - 1)} + ${over(b, N)} \\times ${over(a, N - 1)} = ${reduced(2 * a * b, N * (N - 1))}$` };
        },
        function threeInARow(rng) {
            const [what, , , many, tries] = rcFresh(rng, CHANCES, 's12 multi row'), p = rc(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
            return { clue: `${what} with a probability of ${n(p)} each time. Three ${tries} are chosen at random. Find the probability of three ${many}.`, ...amount(dec(p ** 3)), worked: `$${p} \\times ${p} \\times ${p} = ${dec(p ** 3)}$` };
        },
        function findBranch(rng) {
            const p = tenth(rng), q = tenth(rng), [l, m] = rc(rng, [['W', 'L'], ['Y', 'N'], ['A', 'B']]);
            return p !== q ? { clue: `The probability of ${l}${l} on this tree diagram is ${n(dec(p * q))}. Find the probability that belongs at ?.`, ...amount(q), worked: `$${p} \\times x = ${dec(p * q)}$, so $x = ${dec(p * q)} \\div ${p} = ${q}$`, diagram: tree([{ l, p: String(p), next: [{ l, p: '?' }, { l: m, p: '' }] }, { l: m, p: String(round(1 - p, 1)), next: [{ l, p: '' }, { l: m, p: '' }] }]) } : null;
        },
    ],
    Hard: [
        function exactlyOne(rng) {
            const [what, l, m, many, tries] = rcFresh(rng, CHANCES, 's12 multi exact'), p = rc(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7]), q = round(1 - p, 1), two = rng() < 0.4, one = two ? dec(p * p * q) : dec(p * q * q), list = two ? [l + l + m, l + m + l, m + l + l] : [l + m + m, m + l + m, m + m + l];
            return { clue: `${what} with a probability of ${n(p)}. The tree diagram shows three ${tries}. Find the probability of exactly ${two ? `two ${many}` : `one ${l}`}.`, ...amount(dec(3 * one)), worked: `The outcomes are $${list.join(', ')}$\nEach has a probability of $${two ? `${p} \\times ${p} \\times ${q}` : `${p} \\times ${q} \\times ${q}`} = ${one}$\n$3 \\times ${one} = ${dec(3 * one)}$`, diagram: tree(repeatTree(l, m, p, 3)) };
        },
        function threeDraws(rng) {
            const B = bag(rng, 'three', 2, 3, 7), i = ri(rng, 0, 1), x = B.m[i], N = B.N, t = x * (x - 1) * (x - 2), d = N * (N - 1) * (N - 2);
            return { clue: `A ${B.box} holds ${inside(B)}. Three are drawn, one after another, without replacement. Find the probability that at least one of them is not ${B.cols[i]}.`, ...fraction(d - t, d), worked: `All three ${B.cols[i]}: $${over(x, N)} \\times ${over(x - 1, N - 1)} \\times ${over(x - 2, N - 2)} = ${reduced(t, d)}$\nThe opposite of this is that at least one is not ${B.cols[i]}\n$1 - ${fracTex(t, d)} = ${fracTex(d - t, d)}$` };
        },
        function atLeastOneOfThree(rng) {
            const [what, p] = rcFresh(rng, [['A phone call is answered', 0.4], ['A set of lights is green', 0.6], ['A ticket wins a prize', 0.1], ['A test finds a fault', 0.7], ['A door-to-door sale is made', 0.2], ['An alarm sounds in time', 0.8]], 's12 multi three'), v = dec((1 - p) ** 3);
            return { clue: `${what} with a probability of ${n(p)}, whatever happened before. Find the probability that this happens at least once in three tries.`, ...amount(dec(1 - v)), worked: `It fails with a probability of $1 - ${p} = ${round(1 - p, 1)}$\nThree failures: $${round(1 - p, 1)} \\times ${round(1 - p, 1)} \\times ${round(1 - p, 1)} = ${v}$\n$1 - ${v} = ${dec(1 - v)}$` };
        },
        function dependsOnFirst(rng) {
            const [day, x, y] = rcFresh(rng, [['it rains', 'Tom drives to work', 'Tom drives to work'], ['the match is at home', 'the team wins', 'the team wins'], ['the road is busy', 'the bus is late', 'the bus is late'], ['it is a weekend', 'the pool is full', 'the pool is full']], 's12 multi depends'), p = tenth(rng), a = tenth(rng, 5, 9), b = tenth(rng, 1, 4), v = dec(p * a + (1 - p) * b);
            return { clue: `The probability that ${day} is ${n(p)}. If so, the probability that ${x} is ${n(a)}. If not, it is ${n(b)}. Draw a tree diagram to find the probability that ${y}.`, ...amount(v), worked: `First branch: $${p} \\times ${a} = ${dec(p * a)}$\nSecond branch: $${round(1 - p, 1)} \\times ${b} = ${dec((1 - p) * b)}$\n$${dec(p * a)} + ${dec((1 - p) * b)} = ${v}$`, answerDiagram: tree([{ l: 'Y', p: String(p), next: [{ l: 'Y', p: String(a) }, { l: 'N', p: String(round(1 - a, 1)) }] }, { l: 'N', p: String(round(1 - p, 1)), next: [{ l: 'Y', p: String(b) }, { l: 'N', p: String(round(1 - b, 1)) }] }]) };
        },
        function committee(rng) {
            const g = ri(rng, 3, 8), b = ri(rng, 3, 8), N = g + b, [x, y] = rcFresh(rng, [['Year 11', 'Year 12'], ['junior', 'senior'], ['new', 'returning'], ['full-time', 'part-time']], 's12 multi committee'), k = 2 * g * b, d = N * (N - 1);
            return g !== b ? { clue: `A club has ${n(g)} ${x} and ${n(b)} ${y} members. Two are chosen at random to be captain and vice-captain. Which is more likely, that they are both from the same group or from different groups? Give the probability of the more likely one.`, ...(k * 2 === d ? say('They are equally likely, $\\frac{1}{2}$') : say(`${k * 2 > d ? 'Different groups' : 'The same group'}, $${fracTex(Math.max(k, d - k), d)}$`)), worked: `Different: $${over(g, N)} \\times ${over(b, N - 1)} + ${over(b, N)} \\times ${over(g, N - 1)} = ${reduced(k, d)}$\nSame: $1 - ${fracTex(k, d)} = ${fracTex(d - k, d)}$\nCompare the two fractions: ${k * 2 === d ? 'they are equal' : `$${fracTex(Math.max(k, d - k), d)}$ is more than half`}` } : null;
        },
        function expectedPairs(rng) {
            const p = tenth(rng), q = round(1 - p, 1), N = 100 * ri(rng, 2, 12), [what, , , many, tries] = rcFresh(rng, CHANCES, 's12 multi expect'), both = rng() < 0.5, v = dec(both ? p * p : q * q);
            return p !== 0.5 && Number.isInteger(round(v * N, 6)) ? { clue: `${what} with a probability of ${n(p)}. In ${n(N)} separate pairs of ${tries}, how many pairs would you expect to have ${both ? 'two' : 'no'} ${many}?`, ...amount(round(v * N, 0)), worked: `${both ? 'Two in a pair' : `The opposite has a probability of $1 - ${p} = ${q}$, so none in a pair`}: $${both ? p : q} \\times ${both ? p : q} = ${v}$\nExpected number: $np$\n$${N} \\times ${v} = ${round(v * N, 0)}$` } : null;
        },
    ],
};

// ── Standard 2: two-way tables and Venn diagrams ────────────────────────────────
const GROUPS = [['students', 'Year 11', 'Year 12', 'Licence', 'No licence'], ['members', 'Adults', 'Juniors', 'Swim', 'Do not swim'], ['workers', 'Office', 'Workshop', 'Drive', 'Do not drive'], ['patients', 'Under 50', '50 or over', 'Vaccinated', 'Not vaccinated'], ['tourists', 'Local', 'Overseas', 'Took a tour', 'No tour'], ['shoppers', 'Morning', 'Evening', 'Paid cash', 'Paid by card']];
/** A two-way table of counts: rows A, B and columns C, D, with its totals. */
function twoWay(rng, key, lo = 6, hi = 48) {
    const [who, A, B, C, D] = rcFresh(rng, GROUPS, `s12 way ${key}`), [a, b, c, d] = [0, 1, 2, 3].map(() => ri(rng, lo, hi));
    return { who, A, B, C, D, a, b, c, d, r: [a + b, c + d], k: [a + c, b + d], N: a + b + c + d };
}
const wayTable = (W, gap = () => null) => table(['', W.C, W.D, 'Total'], [[W.A, W.a, W.b, W.r[0]], [W.B, W.c, W.d, W.r[1]], ['Total', W.k[0], W.k[1], W.N]].map((r, i) => [r[0], ...r.slice(1).map((v, j) => gap(i, j) ?? String(v))]));
const SETS = [['students', 'Music', 'Sport', 'study music', 'play sport'], ['people', 'Tea', 'Coffee', 'drink tea', 'drink coffee'], ['families', 'Cat', 'Dog', 'have a cat', 'have a dog'], ['travellers', 'Bus', 'Train', 'use the bus', 'use the train'], ['campers', 'Kayak', 'Climb', 'kayak', 'climb'], ['readers', 'Print', 'Online', 'read in print', 'read online']];
function sets(rng, key) {
    const [who, A, B, isA, isB] = rcFresh(rng, SETS, `s12 venn ${key}`), a = ri(rng, 4, 24), ab = ri(rng, 3, 15), b = ri(rng, 4, 24), out = ri(rng, 2, 14);
    return { who, one: who.replace(/ies$/, 'y').replace('people', 'person').replace(/s$/, ''), A, B, isA, isB, a, ab, b, out, N: a + ab + b + out, regions: { a, ab, b, out } };
}
const venn = (V, regions = V.regions, more = {}) => ({ type: 'venn', essential: true, labels: [V.A, V.B], regions, total: V.N, ...more });
const TABLES = {
    Easy: [
        function oneCell(rng) {
            const W = twoWay(rng, 'cell'), [r, c, v] = rc(rng, [[W.A, W.C, W.a], [W.A, W.D, W.b], [W.B, W.C, W.c], [W.B, W.D, W.d]]);
            return { clue: `The table sorts some ${W.who} into groups. One is chosen at random. Find the probability that this person is in both "${r}" and "${c}".`, ...fraction(v, W.N), worked: `The cell for both groups holds $${v}$ of the $${W.N}$ people: $${reduced(v, W.N)}$`, diagram: wayTable(W) };
        },
        function oneTotal(rng) {
            const W = twoWay(rng, 'total'), [c, v] = rc(rng, [[W.A, W.r[0]], [W.B, W.r[1]], [W.C, W.k[0]], [W.D, W.k[1]]]);
            return { clue: `The two-way table shows some ${W.who}. What is the probability that one chosen at random is counted under "${c}"?`, ...fraction(v, W.N), worked: `The total for "${c}" is $${v}$ out of $${W.N}$: $${reduced(v, W.N)}$`, diagram: wayTable(W) };
        },
        function missingCell(rng) {
            const W = twoWay(rng, 'missing'), i = ri(rng, 0, 1), j = ri(rng, 0, 1), v = [[W.a, W.b], [W.c, W.d]][i][j], o = [[W.a, W.b], [W.c, W.d]][i][1 - j];
            return { clue: `Find the missing number in this two-way table of ${W.who}.`, ...amount(v), worked: `Use the total of the row: $${W.r[i]} - ${o} = ${v}$`, diagram: wayTable(W, (r, c) => (r === i && c === j ? '?' : null)) };
        },
        function vennBoth(rng) {
            const V = sets(rng, 'both');
            return { clue: `The Venn diagram shows how many ${V.who} ${V.isA} and how many ${V.isB}. One is chosen at random. Find the probability that they do both.`, ...fraction(V.ab, V.N), worked: `The overlap holds $${V.ab}$ of the $${V.a} + ${V.ab} + ${V.b} + ${V.out} = ${V.N}$ ${V.who}: $${reduced(V.ab, V.N)}$`, diagram: venn(V) };
        },
        function vennCount(rng) {
            const V = sets(rng, 'count'), first = rng() < 0.5;
            return { clue: `Use the Venn diagram to find how many ${V.who} ${first ? V.isA : V.isB}.`, ...amount((first ? V.a : V.b) + V.ab), worked: `Add both parts of that circle: $${first ? V.a : V.b} + ${V.ab} = ${(first ? V.a : V.b) + V.ab}$`, diagram: venn(V) };
        },
        function vennNeither(rng) {
            const V = sets(rng, 'neither');
            return { clue: `The Venn diagram is about ${n(V.N)} ${V.who}. What is the probability that one of them, chosen at random, does neither thing?`, ...fraction(V.out, V.N), worked: `$${V.out}$ are outside both circles: $${reduced(V.out, V.N)}$`, diagram: venn(V) };
        },
    ],
    Medium: [
        function fromGroup(rng) {
            const W = twoWay(rng, 'group'), i = ri(rng, 0, 1), r = [W.A, W.B][i], v = [W.a, W.c][i];
            return { clue: `The table shows some ${W.who}. One is chosen from the "${r}" group only. Find the probability that this person is also in "${W.C}".`, ...fraction(v, W.r[i]), worked: `Use only the "${r}" row, which has $${W.r[i]}$ people: $${reduced(v, W.r[i])}$`, diagram: wayTable(W) };
        },
        function vennFromCounts(rng) {
            const V = sets(rng, 'counts');
            return { clue: `In a group of ${n(V.N)} ${V.who}, ${n(V.a + V.ab)} ${V.isA}, ${n(V.b + V.ab)} ${V.isB} and ${n(V.ab)} do both. Draw a Venn diagram. How many do neither?`, ...amount(V.out), worked: `Only the first: $${V.a + V.ab} - ${V.ab} = ${V.a}$. Only the second: $${V.b + V.ab} - ${V.ab} = ${V.b}$. $${V.N} - ${V.a} - ${V.ab} - ${V.b} = ${V.out}$`, answerDiagram: venn(V) };
        },
        function eitherOne(rng) {
            const V = sets(rng, 'either'), k = V.a + V.ab + V.b;
            return { clue: `The Venn diagram shows some ${V.who}. Find the probability that one chosen at random does at least one of the two things.`, ...fraction(k, V.N), worked: `$${V.a} + ${V.ab} + ${V.b} = ${k}$ are inside the circles, out of $${V.N}$: $${reduced(k, V.N)}$`, diagram: venn(V) };
        },
        function twoGaps(rng) {
            const W = twoWay(rng, 'gaps');
            return { clue: `Some numbers are missing from this table of ${W.who}. Find the probability that one chosen at random is in both "${W.B}" and "${W.D}".`, ...fraction(W.d, W.N), worked: `"${W.B}" total: $${W.N} - ${W.r[0]} = ${W.r[1]}$. $${W.r[1]} - ${W.c} = ${W.d}$. $${reduced(W.d, W.N)}$`, diagram: wayTable(W, (r, c) => ((r === 1 && c !== 0) || (r === 2 && c < 2) ? (r === 1 && c === 1 ? '?' : '') : null)) };
        },
        function onlyOne(rng) {
            const V = sets(rng, 'only'), k = V.a + V.b;
            return { clue: `One of the ${V.who} in this Venn diagram is chosen at random. What is the probability that they do exactly one of the two things, as a percentage to 1 decimal place?`, ...amount(round(k / V.N * 100, 1), '%'), worked: `$${V.a} + ${V.b} = ${k}$ out of $${V.N}$. $${over(k, V.N)} \\times 100 ${eq(k / V.N * 100, round(k / V.N * 100, 1))} ${round(k / V.N * 100, 1)}$`, diagram: venn(V) };
        },
        function insideCircle(rng) {
            const V = sets(rng, 'inside'), first = rng() < 0.5, T = (first ? V.a : V.b) + V.ab;
            return { clue: `The Venn diagram shows some ${V.who}. One is chosen from those who ${first ? V.isA : V.isB}. Find the probability that they also ${first ? V.isB : V.isA}.`, ...fraction(V.ab, T), worked: `That circle holds $${first ? V.a : V.b} + ${V.ab} = ${T}$, and $${V.ab}$ of them do both: $${reduced(V.ab, T)}$`, diagram: venn(V) };
        },
    ],
    Hard: [
        function testResults(rng) {
            const N = 1000 * rc(rng, [1, 2, 5]), s = N * rc(rng, [0.02, 0.04, 0.05, 0.1]), t = rc(rng, [0.8, 0.9, 0.95]), f = rc(rng, [0.05, 0.1]), a = round(s * t, 6), c = round((N - s) * f, 6), p = a / (a + c), what = rcFresh(rng, [['athletes', 'use a banned drug'], ['parts', 'have a crack'], ['animals', 'carry a disease'], ['emails', 'are spam']], 's12 way test');
            return Number.isInteger(a) && Number.isInteger(c) && !onEdge(p * 100, 0) ? { clue: `Of ${n(N)} ${what[0]}, ${n(s)} ${what[1]}. A test is positive for ${n(round(t * 100, 0))}% of these, and by mistake for ${n(round(f * 100, 0))}% of the others. What percentage of the positive tests are correct, to the nearest whole number?`, ...amount(Math.round(p * 100), '%'), worked: `Correct: $${t} \\times ${s} = ${a}$. By mistake: $${f} \\times ${N - s} = ${c}$\nPositive tests: $${a} + ${c} = ${a + c}$\n$${over(a, a + c)} \\times 100 ${eq(p * 100, Math.round(p * 100))} ${Math.round(p * 100)}$` } : null;
        },
        function overlap(rng) {
            const V = sets(rng, 'overlap');
            return { clue: `Of ${n(V.N)} ${V.who}, ${n(V.a + V.ab)} ${V.isA}, ${n(V.b + V.ab)} ${V.isB} and ${n(V.out)} do neither. Find the probability that one chosen at random does both.`, ...fraction(V.ab, V.N), worked: `At least one: $${V.N} - ${V.out} = ${V.N - V.out}$\nBoth: $${V.a + V.ab} + ${V.b + V.ab} - ${V.N - V.out} = ${V.ab}$\n$${reduced(V.ab, V.N)}$`, answerDiagram: venn(V) };
        },
        function moreLikely(rng) {
            const W = twoWay(rng, 'likely', 8, 60), p = W.a / W.r[0], q = W.c / W.r[1];
            return Math.abs(p - q) > 0.04 && !onEdge(p * 100, 1) && !onEdge(q * 100, 1) ? { clue: `The table shows some ${W.who}. Which of the two groups, "${W.A}" or "${W.B}", has the greater proportion in "${W.C}"? Give both percentages to 1 decimal place.`, ...say(`"${p > q ? W.A : W.B}": $${(Math.max(p, q) * 100).toFixed(1)}$% against $${(Math.min(p, q) * 100).toFixed(1)}$%`), worked: `"${W.A}": $${over(W.a, W.r[0])} \\times 100 ${eq(p * 100, round(p * 100, 1))} ${shown(p * 100, 1)}$%\n"${W.B}": $${over(W.c, W.r[1])} \\times 100 ${eq(q * 100, round(q * 100, 1))} ${shown(q * 100, 1)}$%\n$${round(Math.max(p, q) * 100, 1)} > ${round(Math.min(p, q) * 100, 1)}$`, diagram: wayTable(W) } : null;
        },
        function buildTable(rng) {
            const W = twoWay(rng, 'build', 10, 40);
            return { clue: `There are ${n(W.N)} ${W.who}. In all, ${n(W.r[0])} are in "${W.A}" and the rest in "${W.B}". Of the ${n(W.k[0])} in "${W.C}", ${n(W.a)} are in "${W.A}". Complete the table and find the probability that one chosen at random is in both "${W.B}" and "${W.D}".`, ...fraction(W.d, W.N), worked: `"${W.B}": $${W.N} - ${W.r[0]} = ${W.r[1]}$, and $${W.k[0]} - ${W.a} = ${W.c}$ of them are in "${W.C}"\n$${W.r[1]} - ${W.c} = ${W.d}$\n$${reduced(W.d, W.N)}$`, diagram: wayTable(W, () => BLANK), answerDiagram: wayTable(W) };
        },
        function percentages(rng) {
            const V = sets(rng, 'percent'), a = 5 * ri(rng, 6, 12), b = 5 * ri(rng, 5, 11), ab = 5 * ri(rng, 2, 5), out = 100 - (a + b - ab), N = 20 * ri(rng, 3, 20);
            return out > 0 && a > ab && b > ab ? { clue: `In a survey, ${n(a)}% of ${V.who} ${V.isA}, ${n(b)}% ${V.isB} and ${n(ab)}% do both. In a town of ${n(N * 5)} ${V.who}, how many would you expect to do neither?`, ...amount(out * N * 5 / 100), worked: `At least one: $${a} + ${b} - ${ab} = ${a + b - ab}$%\nNeither: $100 - ${a + b - ab} = ${out}$%\n$${out / 100} \\times ${N * 5} = ${out * N * 5 / 100}$` } : null;
        },
        function twoChosen(rng) {
            const W = twoWay(rng, 'two', 4, 14), k = W.k[0], N = W.N, v = k * (k - 1) / (N * (N - 1));
            if (onEdge(v, 3) || eq(v, round(v, 3)) === '=') return null;
            return { clue: `Two of the ${W.who} in this table are chosen at random, one after the other. Find the probability that both are in "${W.C}", to 3 decimal places.`, ...amount(v.toFixed(3)), worked: `First: $${over(k, N)}$\nSecond, with one fewer to choose from: $${over(k - 1, N - 1)}$\n$${over(k, N)} \\times ${over(k - 1, N - 1)} \\approx ${v.toFixed(3)}$`, diagram: wayTable(W) };
        },
    ],
};
export const CHANCE_1 = { simple: SIMPLE, 'two-stage': TWO, frequency: FREQUENCY };
export const CHANCE_2 = {
    multistage: MULTI, tables: TABLES,
    frequency: merged(FREQUENCY, only(SIMPLE, 'missingChance', 'wholeFromPart')),
};
