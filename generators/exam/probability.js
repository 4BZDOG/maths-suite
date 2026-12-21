// generators/exam/probability.js — exam-style variants (see ./index.js for the contract).
// Modelled on the school's Year 9 / Year 10 Core assessment tasks.
//   tree-grid (exclusive, Stage 5): two-stage tree diagrams, sample-space grids with and without
//     replacement, a coin with a spinner, and chains of independent or without-replacement events.
//     Trees are two-stage only (the 'tree' builder has no third stage), so three-stage items are
//     written in words.
//   two-way (Path, Medium/Hard): complete a two-way table from its totals, then a probability.
//   venn (Path, Medium/Hard): two sets described in words, drawn as a two-set Venn diagram with '?' regions.
//     Also (Year 9 Path styles 9A): Medium reverse, where the overlap is found from the total and the
//     "neither" count; Hard algebra, where neither = k × both fixes the overlap before a conditional.
//   tree-grid (9B): Medium reverse (n from the ordered pairs), Medium MC (two-digit numbers from cards
//     without replacement), Hard named pair (two named people both chosen).
//   complementary (Easy, Stage 4): letters of a word, counting every repeated letter.
//   experimental (Easy, Stage 4): relative frequency, and the expected count in N whole trials.
//   multi-event (Easy, Stage 5): relative frequency and expected count of "A or B" (mutually exclusive).
//   conditional (Medium, Path): multiple choice, with misconception distractors (e.g. 14/60 for 14/30).

import { ri, rc, simplify, gcd, mcq, fixedHU } from '../genUtils.js';
import { capitalise as cap } from '../shared/number.js';

// ── Helpers ──────────────────────────────────────────────────────────────────
// Simplified fraction as TeX (no dollar signs), or a whole number.
const fracTex = (n, d) => { const s = simplify(n, d); return s.d === 1 ? String(s.n) : `\\frac{${s.n}}{${s.d}}`; };
const fr = (n, d) => `$${fracTex(n, d)}$`;               // answer / display form
const tex = ([n, d]) => `\\frac{${n}}{${d}}`;             // an unsimplified pool fraction in a clue
// Worked-line probability (no dollar signs): "P = \frac{n}{d}", with "= simplified" only when it differs.
const pEq = (n, d) => { const raw = `\\frac{${n}}{${d}}`, s = fracTex(n, d); return s === raw ? `P = ${raw}` : `P = ${raw} = ${s}`; };
const binom = (n, k) => {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;   // stays an integer at each step
    return Math.round(r);
};
// Decimal text from a scaled integer: int × 10^-dp, trailing zeros trimmed.
function decOf(int, dp) {
    let s = String(int).padStart(dp + 1, '0');
    if (dp) s = `${s.slice(0, -dp)}.${s.slice(-dp)}`.replace(/0+$/, '').replace(/\.$/, '');
    return s;
}
// Distinct elements drawn at random, in random order.
function distinct(rng, pool, k) {
    const a = [...pool], out = [];
    while (out.length < k) out.push(a.splice(Math.floor(rng() * a.length), 1)[0]);
    return out;
}

const PROBS = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10]];
const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const CONSONANTS = ['B', 'C', 'D', 'F', 'G', 'H', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'T'];
const ON_TIME = ['0.6', '0.7', '0.8', '0.9', '0.85', '0.75', '0.65', '0.4', '0.3', '0.2'];

// Four distinct letter cards holding exactly `v` vowels, in random order.
function letterSet(rng, v) {
    return distinct(rng, [...distinct(rng, VOWELS, v), ...distinct(rng, CONSONANTS, 4 - v)], 4);
}
const listLetters = (L) => `$${L[0]}$, $${L[1]}$, $${L[2]}$ and $${L[3]}$`;

// ── Two-stage tree (Easy: both / neither; Medium: exactly one) ────────────────
const TREE_CONTEXTS = [
    { intro: (a, b) => `A netball player takes two penalty shots. The probability she scores on the first shot is ${a} and on the second shot is ${b}.`,
        both: 'she scores on both shots', neither: 'she misses both shots', one: 'she scores on exactly one shot' },
    { intro: (a, b) => `A dart player throws two darts. The probability of hitting the bullseye with the first dart is ${a} and with the second dart is ${b}.`,
        both: 'both darts hit the bullseye', neither: 'both darts miss the bullseye', one: 'exactly one dart hits the bullseye' },
    { intro: (a, b) => `Two machines each run a test. The probability that the first machine passes is ${a} and that the second machine passes is ${b}.`,
        both: 'both machines pass', neither: 'both machines fail', one: 'exactly one machine passes' },
    { intro: (a, b) => `A basketball player takes two free throws. The probability she makes the first is ${a} and the probability she makes the second is ${b}.`,
        both: 'she makes both free throws', neither: 'she misses both free throws', one: 'she makes exactly one free throw' },
    { intro: (a, b) => `In a quiz, Sam answers two questions. The probability of a correct answer on the first question is ${a} and on the second question is ${b}.`,
        both: 'both answers are correct', neither: 'both answers are wrong', one: 'exactly one answer is correct' },
    { intro: (a, b) => `A factory checks two items in turn. The probability that the first item is faulty is ${a} and that the second item is faulty is ${b}.`,
        both: 'both items are faulty', neither: 'neither item is faulty', one: 'exactly one item is faulty' },
];

// Branches Y (success, p) and N (complement); the second stage is the same for both first branches.
function twoStageTree(p, q) {
    const br = (x) => [{ l: 'Y', p: `${x[0]}/${x[1]}` }, { l: 'N', p: `${x[1] - x[0]}/${x[1]}` }];
    return { type: 'tree', first: br(p), second: [br(q), br(q)] };
}

function easyTree(rng) {
    const ctx = rc(rng, TREE_CONTEXTS);
    const p = rc(rng, PROBS), q = rc(rng, PROBS);
    const ask = rng() < 0.5 ? 'both' : 'neither';
    const n = ask === 'both' ? p[0] * q[0] : (p[1] - p[0]) * (q[1] - q[0]);
    const d = p[1] * q[1];
    const step = ask === 'both'
        ? `$${tex(p)} \\times ${tex(q)}$`
        : `$${tex([p[1] - p[0], p[1]])} \\times ${tex([q[1] - q[0], q[1]])}$`;
    return {
        clue: `${ctx.intro(`$${tex(p)}$`, `$${tex(q)}$`)} Find the probability that ${ctx[ask]}.`,
        answer: fr(n, d), answerDisplay: fr(n, d),
        worked: `Multiply along the branches: ${step} = $${fracTex(n, d)}$`,
        diagram: twoStageTree(p, q),
    };
}

function medTree(rng) {
    const ctx = rc(rng, TREE_CONTEXTS);
    const p = rc(rng, PROBS), q = rc(rng, PROBS);
    const n = p[0] * (q[1] - q[0]) + (p[1] - p[0]) * q[0];
    const d = p[1] * q[1];
    return {
        clue: `${ctx.intro(`$${tex(p)}$`, `$${tex(q)}$`)} Find the probability that ${ctx.one}.`,
        answer: fr(n, d), answerDisplay: fr(n, d),
        worked: `Two routes: $${tex(p)} \\times ${tex([q[1] - q[0], q[1]])} + ${tex([p[1] - p[0], p[1]])} \\times ${tex(q)} = ${fracTex(n, d)}$`,
        diagram: twoStageTree(p, q),
    };
}

// ── Sample-space grids (letter cards) ────────────────────────────────────────
// Grid rows and columns are the card letters; each cell is the pair drawn.
function letterGrid(L, blankDiagonal) {
    return {
        type: 'table', head: ['', ...L],
        rows: L.map((x) => [x, ...L.map((y) => (blankDiagonal && x === y ? '' : x + y))]),
    };
}

function easyGrid(rng) {
    const v = ri(rng, 1, 3);
    const L = letterSet(rng, v);
    const lead = rc(rng, [
        `Four cards show the letters ${listLetters(L)}.`,
        `A bag holds four letter cards: ${listLetters(L)}.`,
        `Four cards are labelled ${listLetters(L)}.`,
    ]);
    const tail = 'A card is drawn at random, put back, and then a second card is drawn at random.';
    const ask = rc(rng, ['both', 'mixed', 'double']);
    const cases = {
        both: { n: v * v, q: 'Find the probability that both cards are vowels.', w: `$${v} \\times ${v}$ vowel pairs out of $16$` },
        mixed: { n: v * (4 - v), q: 'Find the probability that the first card is a vowel and the second card is a consonant.', w: `$${v} \\times ${4 - v}$ vowel-consonant pairs out of $16$` },
        double: { n: 4, q: 'Find the probability that both cards show the same letter.', w: '$4$ matching pairs out of $16$' },
    };
    const c = cases[ask];
    return {
        clue: `${lead} ${tail} ${c.q}`,
        answer: fr(c.n, 16), answerDisplay: fr(c.n, 16),
        worked: `${c.w}: $${pEq(c.n, 16)}$`,
        diagram: letterGrid(L, false),
    };
}

function medGrid(rng) {
    const v = ri(rng, 1, 3);
    const L = letterSet(rng, v);
    const asks = { vowels: { ok: v >= 2, n: v * (v - 1), q: 'both cards are vowels' },
        consonants: { ok: 4 - v >= 2, n: (4 - v) * (3 - v), q: 'both cards are consonants' },
        mixed: { ok: true, n: v * (4 - v), q: 'the first card is a vowel and the second card is a consonant' } };
    const key = rc(rng, Object.keys(asks).filter(k => asks[k].ok));
    const a = asks[key];
    return {
        clue: `Four cards show the letters ${listLetters(L)}. Two cards are picked at random, one after the other, without replacement, so the first card is not put back. Find the probability that ${a.q}.`,
        answer: fr(a.n, 12), answerDisplay: fr(a.n, 12),
        worked: `Without replacement there are $4 \\times 3 = 12$ equally likely pairs, of which $${a.n}$ fit: $${pEq(a.n, 12)}$`,
        diagram: letterGrid(L, true),
    };
}

// ── Coin then spinner (Medium) ───────────────────────────────────────────────
function coinSpinner(rng) {
    const n = rc(rng, [4, 5, 6, 8]);
    const r = ri(rng, 1, n - 2);
    const b = ri(rng, 1, n - r - 1);
    const g = n - r - b;
    const sectors = [
        ...Array.from({ length: r }, () => ({ label: 'R', color: 'red' })),
        ...Array.from({ length: b }, () => ({ label: 'B', color: 'blue' })),
        ...Array.from({ length: g }, () => ({ label: 'G', color: 'green' })),
    ];
    const ask = rc(rng, [
        { words: 'a tail and a sector that is not red', k: n - r },
        { words: 'a head and a blue sector', k: b },
        { words: 'a tail and a green sector', k: g },
    ]);
    return {
        clue: `A fair coin is tossed and a spinner with $${n}$ equal sectors is spun at the same time. The spinner has $${r}$ red, $${b}$ blue and $${g}$ green sectors. Find the probability of getting ${ask.words}.`,
        answer: fr(ask.k, 2 * n), answerDisplay: fr(ask.k, 2 * n),
        worked: `$P = \\frac{1}{2} \\times \\frac{${ask.k}}{${n}} = ${fracTex(ask.k, 2 * n)}$`,
        diagram: { type: 'spinner', essential: false, sectors },
    };
}

// ── Three stages (Hard): words only, because the tree builder is two-stage ───
// Each context names its own event pair, so the question reads naturally.
const THREE_CONTEXTS = [
    { lead: (s) => `Three trains run on separate lines, and each one is independent of the others. The probability that a train arrives on time is $${s}$.`,
        all: 'all three arrive on time', some: 'at least one is late' },
    { lead: (s) => `Three machines each run a check on their own. The probability that a machine passes is $${s}$, and the three machines are independent.`,
        all: 'all three pass', some: 'at least one fails' },
    { lead: (s) => `Three students each take a free throw, independently of each other. The probability that a student scores is $${s}$.`,
        all: 'all three score', some: 'at least one misses' },
    { lead: (s) => `A delivery is made by three drivers, each working independently. The probability that a driver arrives on schedule is $${s}$.`,
        all: 'all three arrive on schedule', some: 'at least one arrives late' },
];
// "≈ v" only when rounding to 3 d.p. changes the exact value.
const roundNote = (exact, v) => (Number(exact) === Number(fixedHU(v, 3)) ? '' : ` \\approx ${fixedHU(v, 3)}`);

function threeIndependent(rng) {
    const s = rc(rng, ON_TIME);
    const dp = s.split('.')[1].length;
    const pInt = Number(s.replace('.', ''));
    const D = 10 ** (3 * dp);
    const cube = pInt ** 3;
    const ctx = rc(rng, THREE_CONTEXTS);
    const lead = ctx.lead(s);
    const cubeStr = decOf(cube, 3 * dp);
    if (rng() < 0.5) {
        const v = Math.round((1000 * cube) / D) / 1000;
        return {
            clue: `${lead} Find the probability that ${ctx.all}. Give your answer correct to $3$ decimal places.`,
            answer: fixedHU(v, 3), answerDisplay: fixedHU(v, 3),
            worked: `$P = ${s}^3 = ${cubeStr}${roundNote(cubeStr, v)}$`,
        };
    }
    const late = D - cube;
    const lateStr = decOf(late, 3 * dp);
    const v = Math.round((1000 * late) / D) / 1000;
    return {
        clue: `${lead} Find the probability that ${ctx.some}. Give your answer correct to $3$ decimal places.`,
        answer: fixedHU(v, 3), answerDisplay: fixedHU(v, 3),
        worked: `$P = 1 - ${s}^3 = 1 - ${cubeStr} = ${lateStr}${roundNote(lateStr, v)}$`,
    };
}

// Three draws without replacement from r red and b blue counters.
function threeDraws(rng) {
    const r = ri(rng, 3, 8), b = ri(rng, 2, 7), N = r + b;
    const total = binom(N, 3);
    const lead = rc(rng, [
        `A bag contains $${r}$ red counters and $${b}$ blue counters.`,
        `A box holds $${r}$ red and $${b}$ blue counters.`,
        `There are $${r}$ red counters and $${b}$ blue counters in a bag.`,
    ]);
    const tail = 'Three counters are taken out at random, one at a time, without replacement.';
    if (rng() < 0.5) {
        const n = binom(r, 2) * b;
        return {
            clue: `${lead} ${tail} Find the probability of taking exactly two red counters.`,
            answer: fr(n, total), answerDisplay: fr(n, total),
            worked: `Ways to take 2 red and 1 blue: $${n}$ out of $${total}$ ways to take 3 counters, so $${pEq(n, total)}$`,
        };
    }
    const n = total - binom(r, 3);
    return {
        clue: `${lead} ${tail} Find the probability of taking at least one blue counter.`,
        answer: fr(n, total), answerDisplay: fr(n, total),
        worked: `All $${total}$ ways to take 3 counters, except the $${binom(r, 3)}$ all-red ways: $${pEq(n, total)}$`,
    };
}

// ── tree-grid (exclusive) ────────────────────────────────────────────────────
function treeGrid(rng, diff) {
    if (diff === 'Easy') return rng() < 0.5 ? easyTree(rng) : easyGrid(rng);
    if (diff === 'Medium') return rc(rng, [() => medTree(rng), () => coinSpinner(rng), () => medGrid(rng),
        () => orderedPairsFind(rng), () => twoDigitMC(rng)])();
    return rc(rng, [() => threeIndependent(rng), () => threeDraws(rng), () => namedPair(rng)])();
}

// ── tree-grid 9B S2 (Medium, reverse): the group size from the ordered pairs ──
// Ordered pairs of different people without replacement: n × (n − 1). The answer is the group size.
function orderedPairsFind(rng) {
    const n = ri(rng, 3, 9), k = n * (n - 1);
    const clue = rc(rng, [
        `A prize is given to two different students, first and second place, from a group of students. There are $${k}$ different ways to award first and second place. How many students are in the group?`,
        `Two different students from a class are chosen one after the other, without replacement, and the order matters. There are $${k}$ possible ordered outcomes. How many students are in the class?`,
        `Two different people are picked in order from a team, without replacement, and there are $${k}$ possible ordered choices. How many people are on the team?`,
        `A raffle draws a first and a second winner, two different people, from everyone who entered. There are $${k}$ possible ordered outcomes for the two winners. How many people entered the raffle?`,
        `Two different cards are drawn one after the other from a set of cards, without replacement. There are $${k}$ equally likely ordered outcomes. How many cards are in the set?`,
        `Two different students are chosen in order from a group, without replacement, giving $${k}$ ordered pairs. How many students are in the group?`,
    ]);
    return {
        clue, answer: String(n), answerDisplay: `$${n}$`,
        worked: `Ordered pairs without replacement: $${n} \\times ${n - 1} = ${k}$, so there are $${n}$ in the group.`,
    };
}

// ── tree-grid 9B S3 (Medium, MC): two-digit numbers from cards, without replacement ──
// With a zero card, a number cannot start with 0, so the count is (n − 1)². The distractors are the
// usual slips: n² (with replacement), n(n − 1) (ignoring the zero rule), and n(n − 1) ÷ 2 (ignoring order).
const DIGITS_1_9 = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
function twoDigitMC(rng) {
    const zero = rng() < 0.6;
    const n = zero ? ri(rng, 3, 5) : ri(rng, 4, 5);
    const digits = zero ? ['0', ...distinct(rng, DIGITS_1_9, n - 1)] : distinct(rng, DIGITS_1_9, n);
    const list = digits.map((d) => `$${d}$`);
    const listTxt = `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
    const correct = zero ? (n - 1) * (n - 1) : n * (n - 1);
    const wrong = zero ? [n * n, n * (n - 1), (n * (n - 1)) / 2] : [n * n, (n * (n - 1)) / 2, factorial(n)];
    const stem = rc(rng, [
        `Cards show the digits ${listTxt}. Two different cards are drawn, one after the other, without replacement, and their digits are placed side by side to make a two-digit number. How many different two-digit numbers can be made?`,
        `A set of cards shows ${listTxt}. Two cards are picked in turn without replacement, and the first card picked gives the tens digit. How many different two-digit numbers are possible?`,
        `Digit cards ${listTxt} are shuffled. Two cards are taken one after the other, without replacement, and placed side by side to make a two-digit number. How many different two-digit numbers can be made?`,
    ]);
    const res = mcq(rng, stem, [correct, ...wrong].map((v) => `$${v}$`));
    const worked = zero
        ? `$${n} \\times ${n - 1} = ${n * (n - 1)}$ ordered pairs, minus the $${n - 1}$ that start with $0$, leaves $${correct}$, so (${res.answer}).`
        : `$${n} \\times ${n - 1} = ${correct}$ two-digit numbers, so (${res.answer}).`;
    return { ...res, worked };
}

// ── tree-grid 9B S4 (Hard): two named people both chosen, drawn in order without replacement ──
// n people give n × (n − 1) ordered pairs. Both named people: 2 pairs. Exactly one of them: 4(n − 2).
const PEOPLE = ['Ana', 'Ben', 'Chen', 'Dara', 'Eli', 'Fay', 'Gus'];
function namedPair(rng) {
    const n = ri(rng, 4, 7);
    const group = distinct(rng, PEOPLE, n);
    const [A, B] = group;
    const names = `${group.slice(0, -1).join(', ')} and ${group[group.length - 1]}`;
    const tot = n * (n - 1);
    const ask = rc(rng, [
        { q: `Find the probability that ${A} and ${B} are both picked.`, cnt: 2, why: `both ${A} and ${B} in the pair` },
        { q: `Find the probability that exactly one of ${A} and ${B} is picked.`, cnt: 4 * (n - 2), why: `exactly one of ${A} and ${B} in the pair` },
        { q: `Find the probability that ${A} is picked first.`, cnt: n - 1, why: `${A} picked first` },
    ]);
    const ctx = rc(rng, [
        `Two people are picked one after the other, without replacement, from a group of $${n}$ people: ${names}.`,
        `A teacher picks two different students in order from $${n}$ students named ${names}. The first student is not put back.`,
    ]);
    return {
        clue: `${ctx} ${ask.q}`,
        answer: fr(ask.cnt, tot), answerDisplay: fr(ask.cnt, tot),
        worked: `$${n} \\times ${n - 1} = ${tot}$ ordered pairs, and $${ask.cnt}$ of them have ${ask.why}, so $${pEq(ask.cnt, tot)}$`,
    };
}

// ── two-way (Path, Medium/Hard): complete the table from its totals ─────────
function twoWayFill(rng, diff) {
    if (diff === 'Easy') return null;
    const b1 = ri(rng, 5, 20), b2 = ri(rng, 5, 20), g1 = ri(rng, 5, 20), g2 = ri(rng, 5, 20);
    const T = b1 + b2 + g1 + g2, B = b1 + b2, G = g1 + g2, U = b1 + g1;
    const diagram = {
        type: 'table', essential: true, head: ['', 'Bus', 'No bus', 'Total'],
        rows: [['Boys', { q: true }, { q: true }, B], ['Girls', { q: true }, g2, G], ['Total', U, T - U, T]],
    };
    const lead = `In a year group of $${T}$ students, $${B}$ are boys and $${U}$ take the bus. The two-way table is incomplete: use the totals to fill in the missing cells. $${g2}$ girls do not take the bus.`;
    if (diff === 'Medium') {
        const union = B + U - b1;           // boys, plus bus riders, minus the boys who ride the bus
        return {
            clue: `${lead} Find the probability that a student chosen at random is a boy or takes the bus.`,
            answer: fr(union, T), answerDisplay: fr(union, T),
            worked: `Girls who take the bus: $${G} - ${g2} = ${g1}$; boys who take the bus: $${U} - ${g1} = ${b1}$. Boys or bus riders: $${B} + ${U} - ${b1} = ${union}$, so $${pEq(union, T)}$`,
            diagram,
        };
    }
    return {
        clue: `${lead} Given that a student is a girl, find the probability that she takes the bus.`,
        answer: fr(g1, G), answerDisplay: fr(g1, G),
        worked: `Girls who take the bus: $${G} - ${g2} = ${g1}$ out of $${G}$ girls, so $${pEq(g1, G)}$`,
        diagram,
    };
}

// ── venn (Path, Medium/Hard): two sets in words, two-set Venn diagram ───────
// Regions are '?' on the diagram: the student derives them from the set sizes and the overlap.
const VENN_SETS = [
    { L: 'Netball', P: 'netball team' }, { L: 'Hockey', P: 'hockey team' },
    { L: 'Choir', P: 'school choir' }, { L: 'Drama', P: 'drama club' },
    { L: 'Chess', P: 'chess club' }, { L: 'Debating', P: 'debating team' },
    { L: 'Swim', P: 'swim squad' }, { L: 'Soccer', P: 'soccer team' },
];

function vennWords(rng, diff) {
    if (diff === 'Easy') return null;
    if (diff === 'Medium' && rng() < 0.5) return vennReverse(rng);
    if (diff === 'Hard' && rng() < 0.5) return vennAlgebra(rng);
    const [A, B] = distinct(rng, VENN_SETS, 2);
    const both = ri(rng, 4, 12), onlyA = ri(rng, 3, 15), onlyB = ri(rng, 3, 15), none = ri(rng, 3, 12);
    const T = both + onlyA + onlyB + none, nA = both + onlyA, nB = both + onlyB;
    const lead = `In a group of $${T}$ students, $${nA}$ are in the ${A.P}, $${nB}$ are in the ${B.P} and $${both}$ are in both.`;
    const diagram = { type: 'venn', labels: [A.L, B.L], total: T, sets: { a: nA, b: nB }, regions: { a: '?', ab: both, b: '?', out: '?' } };
    if (diff === 'Medium') {
        const ask = rc(rng, [
            { q: `is in the ${A.P} only`, n: onlyA },
            { q: `is in the ${B.P} only`, n: onlyB },
            { q: `is in neither the ${A.P} nor the ${B.P}`, n: none },
            { q: `is in either the ${A.P} or the ${B.P}, or both`, n: T - none },
        ]);
        return {
            clue: `${lead} A student is chosen at random. Find the probability that the student ${ask.q}.`,
            answer: fr(ask.n, T), answerDisplay: fr(ask.n, T),
            worked: `$${ask.n}$ of the $${T}$ students, so $${pEq(ask.n, T)}$`,
            diagram,
        };
    }
    // Hard: conditional, in each direction, from the same regions.
    const ask = rc(rng, [
        { clue: `Given that the student is in the ${A.P}, find the probability that they are also in the ${B.P}.`,
            n: both, d: nA, w: `$${both}$ of the $${nA}$ students in the ${A.P} are also in the ${B.P}, so $${pEq(both, nA)}$` },
        { clue: `Given that the student is in the ${B.P}, find the probability that they are also in the ${A.P}.`,
            n: both, d: nB, w: `$${both}$ of the $${nB}$ students in the ${B.P} are also in the ${A.P}, so $${pEq(both, nB)}$` },
        { clue: `Given that the student is not in the ${B.P}, find the probability that they are in the ${A.P}.`,
            n: onlyA, d: T - nB, w: `$${T} - ${nB} = ${T - nB}$ students are not in the ${B.P}, and $${onlyA}$ of them are in the ${A.P}, so $${pEq(onlyA, T - nB)}$` },
        { clue: `Given that the student is not in the ${A.P}, find the probability that they are in the ${B.P}.`,
            n: onlyB, d: T - nA, w: `$${T} - ${nA} = ${T - nA}$ students are not in the ${A.P}, and $${onlyB}$ of them are in the ${B.P}, so $${pEq(onlyB, T - nA)}$` },
    ]);
    return {
        clue: `${lead} A student is chosen at random. ${ask.clue}`,
        answer: fr(ask.n, ask.d), answerDisplay: fr(ask.n, ask.d),
        worked: ask.w,
        diagram,
    };
}

// ── venn 9A S2 (Medium, reverse): the overlap from the total and the neither count ──
// The lead gives the total, the two set sizes and the neither count (in that order); the overlap is
// the missing quantity: both = |A| + |B| − (total − neither).
function vennReverse(rng) {
    const [A, B] = distinct(rng, VENN_SETS, 2);
    const both = ri(rng, 2, 9), onlyA = ri(rng, 3, 14), onlyB = ri(rng, 3, 14), out = ri(rng, 3, 9);
    const T = both + onlyA + onlyB + out, nA = both + onlyA, nB = both + onlyB, u = T - out;
    const lead = rc(rng, [
        `In a group of $${T}$ students, $${nA}$ are in the ${A.P} and $${nB}$ are in the ${B.P}. $${out}$ students are in neither of the two groups.`,
        `A survey of $${T}$ students found that $${nA}$ are in the ${A.P}, $${nB}$ are in the ${B.P}, and $${out}$ are in neither of the two groups.`,
        `Of $${T}$ students, $${nA}$ are in the ${A.P} and $${nB}$ are in the ${B.P}. The number in neither of the two groups is $${out}$.`,
    ]);
    const ask = rc(rng, [
        'A student is chosen at random. Find the probability that they are in both groups.',
        'Find the probability that a student chosen at random is in both groups.',
    ]);
    return {
        clue: `${lead} ${ask}`,
        answer: fr(both, T), answerDisplay: fr(both, T),
        worked: `$${T} - ${out} = ${u}$ students are in at least one group, and $${nA} + ${nB} - ${u} = ${both}$ are in both, so $${pEq(both, T)}$`,
        diagram: { type: 'venn', labels: [A.L, B.L], total: T, sets: { a: nA, b: nB }, regions: { a: '?', ab: '?', b: '?', out } },
    };
}

// ── venn 9A S4 (Hard, algebra): neither = k × both fixes the overlap; then a conditional ──
// Let x play both. Then |A| + |B| − x + k·x = total, so x = (total − |A| − |B|) ÷ (k − 1).
const INSTRUMENTS = [['piano', 'guitar'], ['violin', 'flute'], ['drums', 'trumpet'], ['cello', 'clarinet'], ['recorder', 'ukulele']];
function vennAlgebra(rng) {
    const [a, b] = rc(rng, INSTRUMENTS);
    const x = ri(rng, 2, 6), k = rc(rng, [2, 3]), onlyA = ri(rng, 3, 10), onlyB = ri(rng, 3, 10);
    const nA = x + onlyA, nB = x + onlyB, T = onlyA + onlyB + x + k * x;
    const lead = rc(rng, [
        `In a group of $${T}$ students, $${nA}$ play ${a} and $${nB}$ play ${b}. The number who play neither instrument is $${k}$ times the number who play both.`,
        `A music class has $${T}$ students. $${nA}$ students play ${a}, $${nB}$ students play ${b}, and the number who play neither instrument is $${k}$ times the number who play both.`,
        `Of $${T}$ students, $${nA}$ play ${a} and $${nB}$ play ${b}. Exactly $${k}$ times as many students play neither instrument as play both.`,
    ]);
    // [favourable, not-group size, question, the instrument not played, the instrument played, its set size]
    const [fav, tot, ask, notIt, playIt, nNot] = rc(rng, [
        [nB - x, T - nA, `A student is chosen at random. Given that the student does not play ${a}, find the probability that they play ${b}.`, a, b, nA],
        [nA - x, T - nB, `A student is chosen at random. Given that the student does not play ${b}, find the probability that they play ${a}.`, b, a, nB],
    ]);
    return {
        clue: `${lead} ${ask}`,
        answer: fr(fav, tot), answerDisplay: fr(fav, tot),
        worked: `Let $x$ play both: $${nA} + ${nB} - x + ${k}x = ${T}$, so $x = ${x}$. Then $${T} - ${nNot} = ${tot}$ students do not play ${notIt}, and $${fav}$ of them play ${playIt}, so $${pEq(fav, tot)}$`,
        diagram: { type: 'venn', labels: [cap(a), cap(b)], total: T, sets: { a: nA, b: nB }, regions: { a: '?', ab: '?', b: '?', out: '?' } },
    };
}

// ── complementary 9A S1 (Easy, Stage 4): a letter of a word, each tile counted ──
// Repeated letters add to the count (PROBABILITY has two B's and two I's).
const LETTER_WORDS = ['PROBABILITY', 'MATHEMATICS', 'STATISTICS', 'ARRANGEMENT', 'COINCIDENCE'];
const isVowel = (L) => 'AEIOU'.includes(L);
function letterComplement(rng, diff) {
    if (diff !== 'Easy') return null;
    const W = rc(rng, LETTER_WORDS), L = [...W], N = L.length;
    const count = (pred) => L.filter(pred).length;
    if (rng() < 0.4) {
        const v = count(isVowel);
        const clue = rc(rng, [
            `A letter is picked at random from the word $\\text{${W}}$. Find the probability that the letter is not a vowel.`,
            `A letter of $\\text{${W}}$ is chosen at random, counting every letter in the word. What is the probability that it is not a vowel?`,
            `One letter card is drawn from the letters of $\\text{${W}}$, one card per letter. Find the probability that the card does not show a vowel.`,
        ]);
        return {
            clue, answer: fr(N - v, N), answerDisplay: fr(N - v, N),
            worked: `$${v}$ of the $${N}$ letters ${v === 1 ? 'is a vowel' : 'are vowels'}, so $${pEq(N - v, N)}$`,
        };
    }
    const distinctLetters = [...new Set(L)];
    const repeated = distinctLetters.filter((c) => count((x) => x === c) >= 2);
    const X = rng() < 0.7 && repeated.length ? rc(rng, repeated) : rc(rng, distinctLetters);
    const c = count((x) => x === X);
    const clue = rc(rng, [
        `A letter is picked at random from the word $\\text{${W}}$. Find the probability that the letter is not $\\text{${X}}$.`,
        `A letter of $\\text{${W}}$ is chosen at random, counting every letter in the word. What is the probability that it is not $\\text{${X}}$?`,
        `One letter card is drawn from the letters of $\\text{${W}}$, one card per letter. Find the probability that the card does not show $\\text{${X}}$.`,
    ]);
    return {
        clue, answer: fr(N - c, N), answerDisplay: fr(N - c, N),
        worked: `$${c}$ of the $${N}$ letters ${c === 1 ? 'is' : 'are'} $\\text{${X}}$, so $${pEq(N - c, N)}$`,
    };
}

// ── experimental 9B S1 (Easy, Stage 4) and multi-event Easy (Stage 5): relative frequency ──
// Expected counts use N = 100 × b, where b is the denominator of the simplified relative frequency,
// so every expected count is a whole number and the answer is exact.
const EXPERIMENTS = [
    { intro: (T) => `A die was rolled $${T}$ times with these results`, unit: 'rolls', t: 'Six', o: 'Other' },
    { intro: (T) => `A coin was tossed $${T}$ times with these results`, unit: 'tosses', t: 'Heads', o: 'Tails' },
];
const TRIAL_TOTALS = [20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200];
// Relative frequency as worked text: "\frac{s}{T}", with "= simplified" only when that changes it.
const rfEq = (s, T) => { const raw = `\\frac{${s}}{${T}}`, sm = fracTex(s, T); return sm === raw ? raw : `${raw} = ${sm}`; };

function rfEasy(rng, diff) {
    if (diff !== 'Easy') return null;
    for (let tries = 0; tries < 200; tries++) {
        const ex = rc(rng, EXPERIMENTS), T = rc(rng, TRIAL_TOTALS);
        const s = ri(rng, Math.ceil(T / 10), Math.floor(T / 2)), o = T - s;
        const g = gcd(s, T), a = s / g, b = T / g;
        if (b > 10) continue;
        const N = 100 * b, tally = `${ex.intro(T)}: ${ex.t}: $${s}$, ${ex.o}: $${o}$.`;
        if (rng() < 0.5) {
            const clue = rc(rng, [
                `${tally} Find the {{concept:relative frequency}} of "${ex.t}".`,
                `${tally} Write the experimental probability of "${ex.t}" as a simplified fraction.`,
                `${tally} What is the relative frequency of "${ex.t}"?`,
            ]);
            return { clue, answer: fr(s, T), answerDisplay: fr(s, T), worked: `Relative frequency $= ${rfEq(s, T)}$` };
        }
        const clue = rc(rng, [
            `${tally} Based on these results, how many times would you expect "${ex.t}" in the next $${N}$ ${ex.unit}?`,
            `${tally} Using the relative frequency, predict how many "${ex.t}" results you would expect in the next $${N}$ ${ex.unit}.`,
            `${tally} Using these results, how many "${ex.t}" would you expect in the next $${N}$ ${ex.unit}?`,
        ]);
        return {
            clue, answer: String(100 * a), answerDisplay: `$${100 * a}$`,
            worked: `Relative frequency $= ${rfEq(s, T)}$, so in $${N}$ ${ex.unit} expect $${N} \\times \\frac{${a}}{${b}} = ${100 * a}$`,
        };
    }
    return null;
}

// Stage 5 home: "one or a six" is two mutually exclusive outcomes, so the frequencies add.
function multiEventRF(rng, diff) {
    if (diff !== 'Easy') return null;
    for (let tries = 0; tries < 200; tries++) {
        const T = rc(rng, TRIAL_TOTALS);
        const one = ri(rng, 3, Math.floor(T / 4)), six = ri(rng, 3, Math.floor(T / 4));
        const f = one + six, other = T - f;
        const g = gcd(f, T), a = f / g, b = T / g;
        if (b > 10 || other < 1) continue;
        const N = 100 * b;
        const tally = `A die was rolled $${T}$ times with these results: One: $${one}$, Six: $${six}$, Other: $${other}$.`;
        if (rng() < 0.5) {
            return {
                clue: rc(rng, [
                    `${tally} Find the relative frequency of rolling a one or a six.`,
                    `${tally} What is the relative frequency of a one or a six? Give your answer as a simplified fraction.`,
                    `${tally} Write the experimental probability of rolling a one or a six as a simplified fraction.`,
                ]),
                answer: fr(f, T), answerDisplay: fr(f, T),
                worked: `Ones and sixes together: $${one} + ${six} = ${f}$, so the relative frequency is $${rfEq(f, T)}$`,
            };
        }
        return {
            clue: rc(rng, [
                `${tally} Based on these results, how many times would you expect a one or a six in the next $${N}$ rolls?`,
                `${tally} Using the relative frequency, predict how many times you would expect to roll a one or a six in the next $${N}$ rolls.`,
                `${tally} Using these results, how many times would you expect to roll a one or a six in the next $${N}$ rolls?`,
            ]),
            answer: String(100 * a), answerDisplay: `$${100 * a}$`,
            worked: `Ones and sixes together: $${one} + ${six} = ${f}$, so in $${N}$ rolls expect $${N} \\times \\frac{${f}}{${T}} = ${100 * a}$`,
        };
    }
    return null;
}

// ── conditional 9A S3 (Medium, Path, MC): misconception distractors ──────────
// The correct answer divides by the students who study the given subject. The distractors are the
// common slips: dividing by the whole group (14/60), taking the complement, and reversing the condition.
const SUBJECTS = ['Latin', 'Music', 'Art', 'French', 'Drama', 'Dance', 'German', 'Spanish'];
const fracKey = (n, d) => { const s = simplify(n, d); return `${s.n}/${s.d}`; };
function conditionalMC(rng, diff) {
    if (diff !== 'Medium') return null;
    const [A, B] = distinct(rng, SUBJECTS, 2);
    for (let tries = 0; tries < 100; tries++) {
        const both = ri(rng, 6, 16), onlyA = ri(rng, 4, 20), onlyB = ri(rng, 4, 20), out = ri(rng, 3, 15);
        const nA = both + onlyA, nB = both + onlyB, T = nA + onlyB + out;
        const [gName, fName, gN, fN] = rng() < 0.5 ? [A, B, nA, nB] : [B, A, nB, nA];
        const right = [both, gN], wrong = [[both, T], [gN - both, gN], [both, fN]];
        if (new Set([right, ...wrong].map(([n, d]) => fracKey(n, d))).size !== 4) continue;
        const opt = ([n, d]) => `$${fracTex(n, d)}$`;
        const res = mcq(rng,
            `In a group of $${T}$ students, $${nA}$ study ${A}, $${nB}$ study ${B}, and $${both}$ study both. Given that a student studies ${gName}, find the probability that they also study ${fName}.`,
            [opt(right), ...wrong.map(opt)]);
        return {
            ...res,
            worked: `$${both}$ of the $${gN}$ students who study ${gName} also study ${fName}, so $${pEq(both, gN)}$, which is (${res.answer}).`,
        };
    }
    return null;
}

export const EXAM_OPS = {
    Probability: {
        'tree-grid': { fn: treeGrid, exclusive: true },
        'two-way': { fn: twoWayFill, exclusive: false },
        venn: { fn: vennWords, exclusive: false },
        complementary: { fn: letterComplement, exclusive: false },
        experimental: { fn: rfEasy, exclusive: false },
        'multi-event': { fn: multiEventRF, exclusive: false },
        conditional: { fn: conditionalMC, exclusive: false },
    },
};
