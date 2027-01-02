// =============================================================
// generators/topics/primary/chancePrimary.js
// Chance for Stages 1 to 3.
//
//   Stage 1 (MA1-CHAN-01): will happen, might happen, will not happen; possible and impossible.
//   Stage 2 (MA2-CHAN-01): certain, likely, even chance, unlikely and impossible; listing outcomes;
//     recording and comparing the results of chance experiments.
//   Stage 3 (MA3-CHAN-01): the probability scale from 0 to 1, probability as a fraction, decimal or
//     percentage, and expected against observed results.
//
// A chance is held as a number from 0 to 1 and worded by the stage: `say(p, lvl)` gives Stage 1's
// three phrases or the five words of Stages 2 and 3, so one kind serves every stage.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, shuffled, andList } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** The stage's words for a chance p from 0 to 1. */
function say(p, lvl) {
    if (lvl.rank < 2) return p === 1 ? 'will happen' : p === 0 ? 'will not happen' : 'might happen';
    return p === 1 ? 'certain' : p === 0 ? 'impossible' : p === 0.5 ? 'even chance' : p > 0.5 ? 'likely' : 'unlikely';
}
/** The question for a chance, asked the way the stage asks it: s1 is a question ("Will you roll a 6?"), s2 a clause ("you roll a 6"). */
const ask = (lvl, s1, s2) => (lvl.rank < 2 ? `${s1} Choose: will happen, might happen or will not happen.` : `How likely is it that ${s2}? Choose: certain, likely, even chance, unlikely or impossible.`);
const parts = (n) => `$${n}$ ${n === 1 ? 'part' : 'parts'}`;
const why = (p, lvl, part, whole) => (p === 1 ? `Every counter is ${part}` : p === 0 ? `None of the counters is ${part}` : `$${Math.round(p * whole)}$ of the $${whole}$ counters ${Math.round(p * whole) === 1 ? 'is' : 'are'} ${part}`) + `: ${say(p, lvl)}`;

const COLOURS = ['red', 'blue', 'green', 'yellow'];
const bag = (counters, s) => ({ s, counters: counters.filter(c => c.n > 0) });
const bags = (...list) => ({ type: 'bag', essential: true, bags: list });
const spinner = (cols) => ({ type: 'spinner', essential: true, sectors: cols.map(c => ({ label: cap(c), color: c })) });
const scale = (marks) => ({ type: 'number-line', essential: true, from: 0, to: 1, step: 0.1, labelEvery: 10, ends: true, marks });

/** A bag of two or three colours with these counts. */
function bagOf(rng, lvl, { allowZero = true } = {}) {
    const k = lvl.rank < 2 ? 2 : rc(rng, [2, 3]), cols = shuffled(rng, COLOURS).slice(0, k);
    const ns = cols.map(() => ri(rng, allowZero ? 0 : 1, lvl.rank < 2 ? 4 : 6));
    if (ns.every(n => n === 0) || ns.reduce((a, b) => a + b, 0) > 12) return null;
    return { cols, ns, total: ns.reduce((a, b) => a + b, 0), counters: cols.map((c, i) => ({ color: c, n: ns[i] })) };
}
/** A spinner of n equal parts, k of them in one colour. */
function spinOf(rng, lvl) {
    const n = rc(rng, lvl.rank < 2 ? [2, 4] : [4, 5, 6, 8]), [a, b] = shuffled(rng, COLOURS), k = ri(rng, 0, n);
    const cols = shuffled(rng, [...Array(k).fill(a), ...Array(n - k).fill(b)]);
    return { n, k, a, b, cols, diagram: spinner(cols) };
}

const EVENTS = [
    ['the sun will rise tomorrow', 1], ['next week will have seven days', 1], ['a dog will fly to school', 0], ['a cat will grow wings', 0],
    ['you will roll a 7 on a normal die', 0], ['it will be summer and winter on the same day', 0], ['you will eat something today', 0.9],
    ['it will snow at the beach in summer', 0.05], ['a coin will land on heads', 0.5], ['your teacher will read to the class this week', 0.8],
    ['you will see a bird today', 0.8], ['you will win a raffle with one ticket out of 500', 0.002], ['a baby will be born somewhere today', 1],
];
const DIE = [
    ['a number less than $7$', 6], ['a $6$', 1], ['an even number', 3], ['a number greater than $1$', 5], ['a $0$', 0], ['a $1$ or a $2$', 2], ['a number from $1$ to $6$', 6], ['an $8$', 0],
];

// ─── Words for chance (Stages 1 to 3) ────────────────────────────────────────
const words = {
    Easy: [
        (rng, lvl) => { const [e, p] = rc(rng, EVENTS); return { clue: ask(lvl, `Think about this: ${e}.`, e.replace(/ will /, ' will ')), answer: cap(say(p, lvl)), worked: `${cap(e)}: ${say(p, lvl)}` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl); if (!b) return null; const c = rc(rng, [...b.cols, ...(lvl.rank < 2 ? [] : COLOURS.filter(x => !b.cols.includes(x)))]), n = b.ns[b.cols.indexOf(c)] ?? 0, p = n / b.total; return { clue: ask(lvl, `You take one counter from the bag without looking. Will it be ${c}?`, `a counter taken from the bag without looking is ${c}`), answer: cap(say(p, lvl)), diagram: bags(bag(b.counters)), worked: why(p, lvl, c, b.total) }; },
        (rng, lvl) => { const s = spinOf(rng, lvl), p = s.k / s.n; return { clue: ask(lvl, `Will the spinner land on ${s.a}?`, `the spinner lands on ${s.a}`), answer: cap(say(p, lvl)), diagram: s.diagram, worked: `$${s.k}$ of the $${s.n}$ equal parts ${s.k === 1 ? 'is' : 'are'} ${s.a}: ${say(p, lvl)}` }; },
        (rng, lvl) => { const [e, n] = rc(rng, DIE), p = n / 6; return { clue: ask(lvl, `You roll a normal die. Will you roll ${e}?`, `you roll ${e} on a normal die`), answer: cap(say(p, lvl)), worked: `$${n}$ of the $6$ faces ${n === 1 ? 'gives' : 'give'} ${e}: ${say(p, lvl)}` }; },
        (rng, lvl) => { const [e, p] = rc(rng, [['heads or tails', 1], ['heads', 0.5], ['a 5', 0], ['tails', 0.5]]); return { clue: ask(lvl, `You toss a coin. Will you get ${e}?`, `a tossed coin gives ${e}`), answer: cap(say(p, lvl)), worked: p === 1 ? `A coin always lands on heads or tails: ${say(p, lvl)}` : p === 0 ? `A coin only has heads and tails: ${say(p, lvl)}` : `One of the $2$ sides: ${say(p, lvl)}` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl, { allowZero: false }); if (!b) return null; const [x, y] = b.cols; if (b.ns[0] === b.ns[1]) return null; const more = b.ns[0] > b.ns[1] ? x : y; return { clue: `Are you more likely to take a ${x} counter or a ${y} counter?`, answer: cap(more), diagram: bags(bag(b.counters)), worked: `There are more ${more} counters: $${Math.max(b.ns[0], b.ns[1])}$ against $${Math.min(b.ns[0], b.ns[1])}$, so ${more}` }; },
    ],
    Medium: [
        (rng, lvl) => { const picks = shuffled(rng, [rc(rng, EVENTS.filter(e => e[1] === 0)), rc(rng, EVENTS.filter(e => e[1] > 0 && e[1] < 1)), rc(rng, EVENTS.filter(e => e[1] === 1))]); const s = [...picks].sort((a, b) => a[1] - b[1]); return { clue: `Order from least likely to most likely: ${andList(picks.map(e => `"${e[0]}"`))}.`, answer: s.map(e => e[0]).join('; '), answerDisplay: s.map(e => `"${e[0]}"`).join(', then '), worked: `${s.map(e => `${cap(e[0])} (${say(e[1], lvl)})`).join(', ')}` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl, { allowZero: false }); if (!b) return null; const c = b.cols[0]; return { clue: `How could you change the bag so that taking a ${c} counter ${lvl.rank < 2 ? 'will happen' : 'is certain'}?`, answer: `Take out the ${andList(b.cols.slice(1))} counters`, answerDisplay: b.total - b.ns[0] === 1 ? `Take out the ${andList(b.cols.slice(1))} counter` : `Take out all ${b.total - b.ns[0]} of the ${andList(b.cols.slice(1))} counters`, diagram: bags(bag(b.counters)), worked: `If every counter is ${c}, you must take ${c}: remove the other $${b.total - b.ns[0]}$` }; },
        (rng, lvl) => { const n = rc(rng, [5, 6, 8]), [a, b, c] = shuffled(rng, COLOURS), na = ri(rng, 3, n - 2), nb = ri(rng, 1, n - na - 1), nc = n - na - nb; if (nb === nc || na <= nb || na <= nc) return null; const cols = shuffled(rng, [...Array(na).fill(a), ...Array(nb).fill(b), ...Array(nc).fill(c)]); return { clue: 'Which colour is the spinner most likely to land on, and which least likely?', answer: `${cap(a)}, ${cap(nb < nc ? b : c)}`, diagram: spinner(cols), worked: `${cap(a)} has $${na}$ parts, ${b} $${nb}$ and ${c} $${nc}$: most likely ${a}, least likely ${nb < nc ? b : c}` }; },
        (rng, lvl) => { const [[e1, n1], [e2, n2]] = shuffled(rng, DIE.filter(d => !d[0].includes(' or '))).slice(0, 2); if (n1 === n2) return null; return { clue: `On a normal die, which is more likely: rolling ${e1} or rolling ${e2}?`, answer: (n1 > n2 ? e1 : e2).replace(/\$/g, ''), answerDisplay: cap(n1 > n2 ? e1 : e2), worked: `${cap(e1)}: $${n1}$ of $6$ faces; ${e2}: $${n2}$ of $6$, so ${n1 > n2 ? e1 : e2}` }; },
        (rng, lvl) => { const c = rc(rng, COLOURS), o = rc(rng, COLOURS.filter(x => x !== c)), a = ri(rng, 3, 5), b = ri(rng, 1, 2); const [A, B] = shuffled(rng, [[a, b], [b, a]]); return { clue: `From which bag are you more likely to take a ${c} counter?`, answer: A[0] > B[0] ? 'A' : 'B', diagram: bags(bag([{ color: c, n: A[0] }, { color: o, n: A[1] }], 'A'), bag([{ color: c, n: B[0] }, { color: o, n: B[1] }], 'B')), worked: `Bag ${A[0] > B[0] ? 'A' : 'B'} has more ${c} than ${o} counters: bag ${A[0] > B[0] ? 'A' : 'B'}` }; },
        (rng, lvl) => { if (lvl.rank >= 3) { const [e, p] = rc(rng, [['impossible', 0], ['certain', 1], ['even chance', 0.5]]); return { clue: `Where on a probability scale from $0$ to $1$ does an event with ${e === 'even chance' ? 'an even chance' : `a chance that is ${e}`} go?`, answer: String(p), diagram: scale([]), worked: `${cap(e)} is $${p}$ on the scale` }; } const p = who(rng), [e, n] = rc(rng, [['a 1', 1], ['a 6', 1], ['an even number', 3]]); return { idea: 'says-never', clue: lvl.rank < 2 ? `${p} says you will never roll ${e} on a die. Is ${p} right?` : `${p} says it is impossible to roll ${e} on a die. Is ${p} right?`, answer: 'No', answerDisplay: `No, it ${lvl.rank < 2 ? 'might happen' : n === 3 ? 'is an even chance' : 'is unlikely but possible'}`, worked: `${cap(e)} is on ${n === 1 ? 'one face' : `${n} faces`}, so it can happen: no` }; },
    ],
    Hard: [
        (rng, lvl) => { const c = rc(rng, COLOURS), o = rc(rng, COLOURS.filter(x => x !== c)), a = ri(rng, 1, 3), b = ri(rng, a + 1, 6); return { clue: `How many ${c} counters must you add so that ${c} and ${o} have the same chance?`, answer: String(b - a), diagram: bags(bag([{ color: c, n: a }, { color: o, n: b }])), worked: `Make them equal: $${b} - ${a} = ${b - a}$ more ${c}` }; },
        (rng, lvl) => { const n = lvl.rank < 3 ? 4 : rc(rng, [4, 8]), want = lvl.rank < 3 ? 'likely but not certain' : null; if (want) { return { clue: `A spinner has $${n}$ equal parts. How many should be red so that red is ${lvl.rank < 2 ? 'the most likely, but might not happen' : 'likely but not certain'}?`, answer: '3', worked: `More than half but not all of $${n}$: $3$ parts` }; } const k = rc(rng, [1, 3, 5, 7].filter(x => x < n)); const g = gcd(k, n); return { clue: `A spinner has $${n}$ equal parts. How many parts should be red so that the probability of red is $\\frac{${k / g}}{${n / g}}$?`, answer: String(k), worked: `$\\frac{${k / g}}{${n / g}} = \\frac{${k}}{${n}}$: $${k}$ parts` }; },
        (rng, lvl) => { const s = spinOf(rng, lvl); if (s.k === 0 || s.k === s.n) return null; const fair = 2 * s.k === s.n, [p, q] = [who(rng), who(rng)]; if (p === q) return null; return { clue: `${p} wins on ${s.a} and ${q} wins on ${s.b}. Is this a fair game? Explain.`, answer: fair ? 'Yes' : 'No', answerDisplay: fair ? `Yes, ${s.a} and ${s.b} have the same number of parts` : `No, ${s.k > s.n / 2 ? s.a : s.b} has more parts`, diagram: s.diagram, worked: `${cap(s.a)} ${parts(s.k)}, ${s.b} ${parts(s.n - s.k)}: ${fair ? 'equal, so fair' : 'not equal, so not fair'}` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl, { allowZero: false }); if (!b) return null; const missing = COLOURS.filter(c => !b.cols.includes(c)); const opts = shuffled(rng, [...b.cols.slice(0, 2), missing[0]]); return { clue: `Which colour is ${lvl.rank < 2 ? 'not going to come out of' : 'impossible to take from'} the bag: ${andList(opts).replace(/ and /, ' or ')}?`, answer: cap(missing[0]), diagram: bags(bag(b.counters)), worked: `There are no ${missing[0]} counters in the bag, so ${missing[0]}` }; },
        (rng, lvl) => { const p = who(rng), [e, n] = rc(rng, [['a 6', 1], ['a 1', 1], ['a 3', 1]]); return { idea: 'says-never', clue: `${p} says rolling ${e} is ${lvl.rank < 2 ? 'hard to get' : 'unlikely'}, so it will never happen. Is ${p} right? Explain.`, answer: 'No', answerDisplay: `No, ${lvl.rank < 2 ? 'it might happen' : 'unlikely things still happen sometimes'}`, worked: `${cap(e)} is on $${n}$ face of $6$, so it can happen: no` }; },
        (rng, lvl) => { const c = rc(rng, COLOURS), o = rc(rng, COLOURS.filter(x => x !== c)), k = ri(rng, 1, 3), sets = shuffled(rng, [[k, k], [k + 2, k], [k, k + 2]]); const lab = ['A', 'B', 'C'], ans = lab[sets.findIndex(([x, y]) => x === y)]; return { clue: `Which bag gives ${lvl.rank < 2 ? `the same chance of ${c} and ${o}` : `an even chance of taking ${c}`}?`, answer: ans, diagram: bags(...sets.map(([x, y], i) => bag([{ color: c, n: x }, { color: o, n: y }], lab[i]))), worked: `Bag ${ans} has the same number of ${c} and ${o} counters: ${ans}` }; },
    ],
};

// ─── Outcomes (Stages 2 and 3) ───────────────────────────────────────────────
const only = (ranks, op) => { for (const d of Object.keys(op)) op[d] = op[d].map(f => (rng, lvl) => (ranks.includes(lvl.rank) ? f(rng, lvl) : null)); return op; };
const outcomes = only([2, 3], {
    Easy: [
        (rng) => { const n = ri(rng, 3, 8); return { clue: `List all the outcomes of a spinner with $${n}$ equal parts numbered $1$ to $${n}$.`, answer: Array.from({ length: n }, (_, i) => i + 1).join(', '), worked: `One outcome for each part: $${Array.from({ length: n }, (_, i) => i + 1).join(', ')}$` }; },
        (rng) => { const n = ri(rng, 0, 9); const ok = n >= 1 && n <= 6; return { clue: `Is rolling a $${n}$ on a normal die possible or impossible?`, answer: ok ? 'Possible' : 'Impossible', worked: `A die shows $1$ to $6$: ${ok ? 'possible' : 'impossible'}` }; },
        (rng) => { const [thing, list] = rc(rng, [['toss a coin', ['heads', 'tails']], ['roll a normal die', ['1', '2', '3', '4', '5', '6']], ['pick a day of the weekend', ['Saturday', 'Sunday']], ['pick a season', ['summer', 'autumn', 'winter', 'spring']]]); return { clue: `How many different outcomes are there when you ${thing}? Name them.`, answer: String(list.length), answerDisplay: `$${list.length}$: ${list.join(', ')}`, worked: `${cap(list.join(', '))}: $${list.length}$ outcomes` }; },
        (rng, lvl) => { const s = spinOf(rng, lvl), list = [...new Set(s.cols)]; return { clue: 'List the outcomes for this spinner.', answer: list.map(cap).join(', '), diagram: s.diagram, worked: `The colours on the spinner: ${andList(list)}` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl, { allowZero: false }); if (!b) return null; return { clue: 'You take one counter from the bag. List the possible colours.', answer: b.cols.map(cap).join(', '), diagram: bags(bag(b.counters)), worked: `The bag holds ${andList(b.cols)} counters: those are the outcomes` }; },
        (rng) => { const n = rc(rng, [4, 5, 6, 8]), k = ri(rng, 1, n - 1); return { clue: `A spinner is numbered $1$ to $${n}$. How many outcomes are greater than $${k}$?`, answer: String(n - k), worked: `$${Array.from({ length: n - k }, (_, i) => k + 1 + i).join(', ')}$: $${n - k}$ ${n - k === 1 ? 'outcome' : 'outcomes'}` }; },
    ],
    Medium: [
        (rng, lvl) => { const s = spinOf(rng, lvl); if (s.k === 0 || s.k === s.n) return null; const eq = 2 * s.k === s.n; return { clue: `Are ${s.a} and ${s.b} equally likely on this spinner? Explain.`, answer: eq ? 'Yes' : 'No', answerDisplay: eq ? 'Yes, they have the same number of equal parts' : `No, ${s.k > s.n - s.k ? s.a : s.b} has more parts`, diagram: s.diagram, worked: `${cap(s.a)} ${parts(s.k)}, ${s.b} ${parts(s.n - s.k)}: ${eq ? 'yes' : 'no'}` }; },
        () => ({ clue: 'How many outcomes on a normal die are even numbers? List them.', answer: '3', answerDisplay: '$3$: $2, 4, 6$', worked: 'Even faces: $2, 4, 6$, so $3$' }),
        (rng) => { const n = rc(rng, [6, 8, 10]), odd = Math.ceil(n / 2); return { clue: `A spinner is numbered $1$ to $${n}$. List the odd outcomes.`, answer: Array.from({ length: odd }, (_, i) => 2 * i + 1).join(', '), worked: `$${Array.from({ length: odd }, (_, i) => 2 * i + 1).join(', ')}$: $${odd}$ odd outcomes` }; },
        (rng) => { const k = rc(rng, [3, 4, 5]); return { clue: `You toss a coin and spin a spinner with $${k}$ colours. How many different results are there?`, answer: String(2 * k), worked: `Each side of the coin goes with each of the $${k}$ colours: $2 \\times ${k} = ${2 * k}$` }; },
        (rng) => { const c = rc(rng, [['a 3', ['1', '2', '4', '5', '6']], ['an even number', ['1', '3', '5']], ['a number less than 3', ['3', '4', '5', '6']]]); return { clue: `Which outcomes of a normal die are not ${c[0]}?`, answer: c[1].join(', '), worked: `Take ${c[0]} away from $1$ to $6$: $${c[1].join(', ')}$` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl, { allowZero: false }); if (!b) return null; const eq = b.ns.every(n => n === b.ns[0]); return { clue: 'Is each colour equally likely to be taken from this bag?', answer: eq ? 'Yes' : 'No', diagram: bags(bag(b.counters)), worked: `${b.cols.map((c, i) => `${c} $${b.ns[i]}$`).join(', ')}: ${eq ? 'all the same, yes' : 'not all the same, no'}` }; },
    ],
    Hard: [
        (rng) => { const three = rng() < 0.4; return three ? { clue: 'How many outcomes are there when you toss three coins? Explain.', answer: '8', worked: 'Each coin doubles the outcomes: $2 \\times 2 \\times 2 = 8$' } : { clue: `List all the outcomes when you toss ${rc(rng, ['two coins', 'a coin twice'])}.`, answer: 'HH, HT, TH, TT', answerDisplay: 'HH, HT, TH, TT (4 outcomes)', worked: 'First toss H or T, each with second toss H or T: HH, HT, TH, TT' }; },
        (rng) => { const p = who(rng); return { clue: `${p} says there are $3$ outcomes when two coins are tossed: two heads, two tails, or one of each. Explain why "one of each" is more likely than two heads.`, answer: 'HT and TH', answerDisplay: '"One of each" happens two ways, HT and TH; two heads only one way', worked: 'HH, HT, TH, TT: one of each happens $2$ ways out of $4$' }; },
        (rng) => { const a = rc(rng, [2, 3]), b = rc(rng, [3, 4]); return { clue: `A café has $${a}$ sandwiches and $${b}$ drinks. How many ways can you choose one sandwich and one drink?`, answer: String(a * b), worked: `Each sandwich goes with each drink: $${a} \\times ${b} = ${a * b}$` }; },
        (rng) => { const k = rc(rng, [2, 3, 4]); return { clue: `You roll a die and spin a spinner with $${k}$ equal colours. How many outcomes are there?`, answer: String(6 * k), worked: `$6$ faces for each of $${k}$ colours: $6 \\times ${k} = ${6 * k}$` }; },
        (rng) => { const t = rc(rng, [3, 4, 11, 12, 7]); const ways = []; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === t) ways.push(`${i}+${j}`); return { clue: `Two dice are rolled and added. In how many ways can the total be $${t}$?`, answer: String(ways.length), answerDisplay: `$${ways.length}$: ${ways.join(', ')}`, worked: `List the pairs: ${ways.join(', ')}, so $${ways.length}$` }; },
        (rng) => { const [x, y] = shuffled(rng, ['red', 'blue', 'green']).slice(0, 2); return { clue: `A spinner is half ${x} and half ${y}. You spin it twice. List the outcomes.`, answer: `${x}-${x}, ${x}-${y}, ${y}-${x}, ${y}-${y}`, answerDisplay: `${cap(x)} then ${x}, ${x} then ${y}, ${y} then ${x}, ${y} then ${y}`, worked: 'Each first spin goes with each second spin: $2 \\times 2 = 4$ outcomes' }; },
    ],
});

// ─── Experiments: recording, expected and observed results (Stages 2 and 3) ──
const tallyTable = (head, rows) => ({ type: 'table', essential: true, head: [head, 'Tally', 'Number'], rows: rows.map(([a, n]) => [a, { tally: n }, n]) });
const experiments = only([2, 3], {
    Easy: [
        (rng) => { const n = rc(rng, [20, 30]), h = ri(rng, Math.round(n * 0.3), Math.round(n * 0.7)); return { clue: `A coin was tossed $${n}$ times. How many tails were there?`, answer: String(n - h), diagram: { type: 'table', essential: true, head: ['Outcome', 'Tally'], rows: [['Heads', { tally: h }], ['Tails', { tally: n - h }]] }, worked: `Count the tally for tails: $${n - h}$` }; },
        (rng) => { const cols = shuffled(rng, COLOURS).slice(0, 3), ns = cols.map(() => ri(rng, 3, 14)); if (new Set(ns).size < 3) return null; const best = cols[ns.indexOf(Math.max(...ns))]; return { clue: 'Which colour came up the most in these spins?', answer: cap(best), diagram: tallyTable('Colour', cols.map((c, i) => [cap(c), ns[i]])), worked: `${cap(best)}: $${Math.max(...ns)}$` }; },
        (rng) => { const cols = shuffled(rng, COLOURS).slice(0, 3), ns = cols.map(() => ri(rng, 3, 14)); return { clue: 'How many spins were there altogether?', answer: String(ns.reduce((a, b) => a + b, 0)), diagram: tallyTable('Colour', cols.map((c, i) => [cap(c), ns[i]])), worked: `$${ns.join(' + ')} = ${ns.reduce((a, b) => a + b, 0)}$` }; },
        (rng) => { const ns = [1, 2, 3, 4, 5, 6].map(() => ri(rng, 1, 8)), f = ri(rng, 1, 6); return { clue: `A die was rolled many times. How many times did it show $${f}$?`, answer: String(ns[f - 1]), diagram: tallyTable('Face', ns.map((n, i) => [String(i + 1), n])), worked: `Read the row for $${f}$: $${ns[f - 1]}$` }; },
        (rng) => { const [a, b] = shuffled(rng, COLOURS).slice(0, 2), na = ri(rng, 6, 15), nb = ri(rng, 2, na - 1); return { clue: `How many more times did the spinner land on ${a} than ${b}?`, answer: String(na - nb), diagram: tallyTable('Colour', [[cap(a), na], [cap(b), nb]]), worked: `$${na} - ${nb} = ${na - nb}$` }; },
        (rng) => { const n = 2 * ri(rng, 5, 25); return { clue: `About how many heads would you expect if you toss a coin $${n}$ times?`, answer: String(n / 2), worked: `Heads is half of the outcomes: $${n} \\div 2 = ${n / 2}$` }; },
    ],
    Medium: [
        (rng) => { const parts = rc(rng, [2, 4, 5]), k = 1, n = parts * ri(rng, 4, 10); return { clue: `A spinner has $${parts}$ equal parts and $${k}$ is red. About how many reds would you expect in $${n}$ spins?`, answer: String(n / parts), worked: `$${F(1, parts)}$ of $${n}$ spins: $${n} \\div ${parts} = ${n / parts}$` }; },
        (rng) => { const n = rc(rng, [20, 40]), h = n / 2 + rc(rng, [-4, -3, 3, 4]); return { clue: `A coin landed on heads $${h}$ times in $${n}$ tosses. How many heads would you expect, and how far off was the result?`, answer: `${n / 2}, ${Math.abs(h - n / 2)}`, worked: `Expect half: $${n / 2}$; $${Math.max(h, n / 2)} - ${Math.min(h, n / 2)} = ${Math.abs(h - n / 2)}$` }; },
        (rng) => { const n = 6 * ri(rng, 3, 8); return { clue: `About how many times would you expect to roll a $6$ in $${n}$ rolls of a die?`, answer: String(n / 6), worked: `One face in six: $${n} \\div 6 = ${n / 6}$` }; },
        (rng, lvl) => { const cols = shuffled(rng, COLOURS).slice(0, 2), total = rc(rng, [20, 40]), a = ri(rng, total / 2 - 5, total / 2 + 5); const c = cols[0]; return { clue: lvl.rank < 3 ? `A spinner is half ${cols[0]} and half ${cols[1]}. In $${total}$ spins it landed on ${c} $${a}$ times. How many is that out of $${total}$, and how many would you expect?` : `A spinner is half ${cols[0]} and half ${cols[1]}. In $${total}$ spins it landed on ${c} $${a}$ times. What fraction of the spins was ${c}, and what fraction would you expect? Give both out of $${total}$.`, answer: lvl.rank < 3 ? `${a}, ${total / 2}` : `${a}/${total}, ${total / 2}/${total}`, answerDisplay: lvl.rank < 3 ? `${a} out of ${total}; expect ${total / 2}` : `$${F(a, total)}$; expect $${F(total / 2, total)}$`, worked: lvl.rank < 3 ? `Half of $${total}$ is $${total / 2}$` : `$${F(a, total)}$ against $\\frac{1}{2} = ${F(total / 2, total)}$` }; },
        (rng) => { const p = who(rng); return { clue: `${p} tossed a coin $10$ times and got $7$ heads. If ${p} does it again, will there be exactly $7$ heads again? Explain.`, answer: 'No', answerDisplay: 'Not for certain: each set of tosses can differ by chance', worked: 'Each toss is chance, so the count can change: no' }; },
        (rng) => { const cols = shuffled(rng, COLOURS).slice(0, 4), n = 4 * ri(rng, 5, 10), exp = n / 4, ns = cols.map(() => exp + ri(rng, -3, 3)); const s = ns.reduce((a, b) => a + b, 0); if (s !== n) ns[3] += n - s; if (ns[3] < 1) return null; const over = cols.filter((c, i) => ns[i] > exp); return { clue: `A spinner has $4$ equal colours and was spun $${n}$ times. Which colours came up more often than expected?`, answer: over.length ? over.map(cap).join(', ') : 'None', diagram: tallyTable('Colour', cols.map((c, i) => [cap(c), ns[i]])), worked: `Expect $${n} \\div 4 = ${exp}$ each; more than $${exp}$: ${over.length ? andList(over) : 'none'}` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 13, 16), b = ri(rng, 6, 9); return { clue: `Two classes each tossed a coin $20$ times. One got $${a}$ heads and the other $${b}$. Why are the results different, and which number is closer to what you would expect?`, answer: `Chance, ${Math.abs(a - 10) < Math.abs(b - 10) ? a : b}`, answerDisplay: `By chance, since $20$ tosses is a small number of trials; $${Math.abs(a - 10) < Math.abs(b - 10) ? a : b}$ is closer to $10$`, worked: `Expect $10$; $${a}$ is $${a - 10}$ away and $${b}$ is $${10 - b}$ away` }; },
        (rng) => { const a = ri(rng, 6, 14), b = ri(rng, 6, 14); return { clue: `Two groups each tossed a coin $20$ times, getting $${a}$ and $${b}$ heads. Put the results together. How many heads out of $40$, and how many would you expect?`, answer: `${a + b}, 20`, worked: `$${a} + ${b} = ${a + b}$ heads out of $40$; expect half, $20$` }; },
        (rng) => { const [x, y] = shuffled(rng, COLOURS).slice(0, 2), n = 20, a = ri(rng, 15, 18); return { clue: `A spinner was meant to be half ${x} and half ${y}. In $${n}$ spins it landed on ${x} $${a}$ times. Does it look fair? Explain.`, answer: 'No', answerDisplay: `Probably not: $${a}$ is far from the expected $10$`, diagram: tallyTable('Colour', [[cap(x), a], [cap(y), n - a]]), worked: `Expect about $10$ of each; $${a}$ and $${n - a}$ are far apart, so it may not be fair` }; },
        (rng, lvl) => { const n = rc(rng, [20, 40, 50]), r = ri(rng, 2, n / 2), big = rc(rng, [100, 200]); if ((r * big) % n) return null; return { clue: `A bag was sampled $${n}$ times (putting the counter back each time) and red came out $${r}$ times. About how many reds would you predict in $${big}$ goes?`, answer: String(r * big / n), worked: `${lvl.rank < 3 ? `$${big}$ is $${big / n}$ lots of $${n}$` : `$${F(r, n)}$ of $${big}$`}: $${r} \\times ${big / n} = ${r * big / n}$` }; },
        (rng) => { const p = who(rng), k = rc(rng, [5, 6]); return { clue: `${p} rolled a die $${k * 2}$ times and never got a $6$. ${p} says the next roll must be a $6$. Is that right? Explain.`, answer: 'No', answerDisplay: 'No, every roll still has the same chance of a 6', worked: 'The die does not remember earlier rolls: still $1$ in $6$, so no' }; },
        (rng) => { const n = rc(rng, [10, 100]); return { clue: `Which would give a result closer to half heads: tossing a coin $${n}$ times or $${n * 10}$ times? Explain.`, answer: String(n * 10), answerDisplay: `$${n * 10}$ times, because more trials usually come closer to the expected result`, worked: `More tosses even out the chance: $${n * 10}$` }; },
    ],
});
const F = (a, b) => `\\frac{${a}}{${b}}`;

// ─── Probability as a number (Stage 3) ───────────────────────────────────────
const simp = (a, b) => { const g = gcd(a, b) || 1; return b / g === 1 ? String(a / g) : F(a / g, b / g); };
const ans = (a, b) => { const g = gcd(a, b) || 1; return { answer: b / g === 1 ? String(a / g) : `${a / g}/${b / g}`, answerDisplay: `$${simp(a, b)}$` }; };
const dec = (x) => Math.round(x * 1000) / 1000;
const probability = only([3], {
    Easy: [
        (rng) => { const [e, n] = rc(rng, DIE.filter(d => d[1] > 0 && d[1] < 6)); return { clue: `What is the probability of rolling ${e} on a normal die? Give it as a fraction.`, ...ans(n, 6), worked: `$${n}$ of $6$ faces: $${F(n, 6)}${gcd(n, 6) > 1 ? ` = ${simp(n, 6)}` : ''}$` }; },
        (rng, lvl) => { const s = spinOf(rng, lvl); if (s.k === 0 || s.k === s.n) return null; return { clue: `What is the probability that the spinner lands on ${s.a}?`, ...ans(s.k, s.n), diagram: s.diagram, worked: `$${s.k}$ of $${s.n}$ equal parts: $${F(s.k, s.n)}${gcd(s.k, s.n) > 1 ? ` = ${simp(s.k, s.n)}` : ''}$` }; },
        (rng, lvl) => { const b = bagOf(rng, lvl, { allowZero: false }); if (!b) return null; const i = ri(rng, 0, b.cols.length - 1); return { clue: `What is the probability of taking a ${b.cols[i]} counter?`, ...ans(b.ns[i], b.total), diagram: bags(bag(b.counters)), worked: `$${b.ns[i]}$ ${b.cols[i]} of $${b.total}$ counters: $${F(b.ns[i], b.total)}${gcd(b.ns[i], b.total) > 1 ? ` = ${simp(b.ns[i], b.total)}` : ''}$` }; },
        () => ({ clue: 'What is the probability of a coin landing on heads, as a fraction and as a decimal?', answer: '1/2, 0.5', answerDisplay: '$\\frac{1}{2}$, $0.5$', worked: 'One of two sides: $\\frac{1}{2} = 0.5$' }),
        (rng) => { const [e, p] = rc(rng, [['an impossible event', 0], ['a certain event', 1], ['an event with an even chance', 0.5]]); return { clue: `What is the probability of ${e}?`, answer: String(p), worked: `On the scale from $0$ to $1$: $${p}$` }; },
        (rng) => { const v = rc(rng, [0.1, 0.25, 0.5, 0.75, 0.9]), lab = shuffled(rng, ['A', 'B', 'C']), others = shuffled(rng, [0.1, 0.25, 0.5, 0.75, 0.9].filter(x => x !== v)).slice(0, 2), vs = [v, ...others]; const marks = vs.map((x, i) => ({ v: x, s: lab[i] })); return { clue: `Which letter on the probability scale shows a chance of $${v}$?`, answer: lab[0], diagram: scale(marks), worked: `$${v}$ is ${v < 0.5 ? 'nearer $0$' : v > 0.5 ? 'nearer $1$' : 'halfway'}: ${lab[0]}` }; },
    ],
    Medium: [
        (rng) => { const n = rc(rng, [4, 5, 10]), k = ri(rng, 1, n - 1); const p = k / n; return { clue: `A spinner has $${n}$ equal parts and $${k}$ ${k === 1 ? 'is' : 'are'} blue. Write the probability of blue as a fraction, a decimal and a percentage.`, answer: `${simp(k, n).replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2')}, ${dec(p)}, ${dec(p * 100)}%`, answerDisplay: `$${simp(k, n)}$, $${dec(p)}$, $${dec(p * 100)}\\%$`, diagram: spinner(shuffled(rng, [...Array(k).fill('blue'), ...Array(n - k).fill('yellow')])), worked: `$${F(k, n)} = ${dec(p)} = ${dec(p * 100)}\\%$` }; },
        (rng) => { const n = rc(rng, [10, 20]), r = ri(rng, 1, n - 1); return { clue: `A bag has $${n}$ counters and $${r}$ are red. What is the probability of not taking a red counter?`, ...ans(n - r, n), worked: `$${n} - ${r} = ${n - r}$ are not red: $${F(n - r, n)}${gcd(n - r, n) > 1 ? ` = ${simp(n - r, n)}` : ''}$` }; },
        (rng) => { const [a, b] = rc(rng, [[0.3, [2, 5]], [0.7, [3, 4]], [0.45, [1, 2]], [0.6, [5, 8]], [0.2, [1, 4]]]); const bv = b[0] / b[1]; return { clue: `Which is more likely: an event with probability $${a}$ or one with probability $${F(...b)}$?`, answer: a > bv ? String(a) : `${b[0]}/${b[1]}`, answerDisplay: a > bv ? `$${a}$` : `$${F(...b)}$`, worked: `$${F(...b)} = ${dec(bv)}$, and $${Math.max(a, bv)} > ${Math.min(a, bv)}$` }; },
        (rng) => { const n = rc(rng, [4, 5, 10, 20]), k = ri(rng, 1, n - 1); return { clue: `The probability of rain is $${F(k, n)}$. Write it as a percentage.`, answer: `${dec(k / n * 100)}%`, answerDisplay: `$${dec(k / n * 100)}\\%$`, worked: `$${F(k, n)} = ${dec(k / n)} = ${dec(k / n * 100)}\\%$` }; },
        (rng) => { const r = ri(rng, 1, 5), b = ri(rng, 1, 5), g = ri(rng, 1, 5), t = r + b + g; return { clue: `A bag has $${r}$ red, $${b}$ blue and $${g}$ green counters. What is the probability of taking red or blue?`, ...ans(r + b, t), diagram: bags(bag([{ color: 'red', n: r }, { color: 'blue', n: b }, { color: 'green', n: g }])), worked: `$${r} + ${b} = ${r + b}$ of $${t}$: $${F(r + b, t)}${gcd(r + b, t) > 1 ? ` = ${simp(r + b, t)}` : ''}$` }; },
        (rng) => { const p = rc(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]); return { clue: `The probability that a bus is late is $${p}$. What is the probability that it is not late?`, answer: String(dec(1 - p)), worked: `$1 - ${p} = ${dec(1 - p)}$` }; },
    ],
    Hard: [
        (rng) => { const p = rc(rng, [15, 35, 45, 65, 85]); return { clue: `The chance of a team winning is $${p}\\%$. What is the chance that it does not win, as a percentage and a decimal?`, answer: `${100 - p}%, ${dec((100 - p) / 100)}`, answerDisplay: `$${100 - p}\\%$, $${dec((100 - p) / 100)}$`, worked: `$100\\% - ${p}\\% = ${100 - p}\\% = ${dec((100 - p) / 100)}$` }; },
        (rng) => { const n = rc(rng, [10, 20]), p = rc(rng, [0.1, 0.2, 0.3, 0.4, 0.6]); return { clue: `A bag of $${n}$ counters has a probability of $${p}$ of giving red. How many red counters are there?`, answer: String(dec(p * n)), worked: `$${p} \\times ${n} = ${dec(p * n)}$` }; },
        (rng) => { const n = 8, k = rc(rng, [2, 4, 6]); return { clue: `A spinner has $8$ equal parts. Design it so that the probability of blue is $${simp(k, n)}$. How many parts are blue?`, answer: String(k), worked: `$${simp(k, n)} = ${F(k, n)}$: $${k}$ of the $8$ parts` }; },
        (rng) => { const r = ri(rng, 1, 4), b = ri(rng, r + 1, 8); return { clue: `A bag has $${r}$ red and $${b}$ blue counters. How many red counters must be added to make the probability of red $\\frac{1}{2}$?`, answer: String(b - r), worked: `Red must equal blue: $${b} - ${r} = ${b - r}$` }; },
        (rng) => { const a = [ri(rng, 1, 4), ri(rng, 5, 8)], bb = [ri(rng, 1, 4), ri(rng, 5, 8)]; const pa = a[0] / (a[0] + a[1]), pb = bb[0] / (bb[0] + bb[1]); if (pa === pb) return null; return { clue: `Bag A has $${a[0]}$ red and $${a[1]}$ blue counters. Bag B has $${bb[0]}$ red and $${bb[1]}$ blue. Which bag gives the better chance of red?`, answer: pa > pb ? 'A' : 'B', worked: `A: $${F(a[0], a[0] + a[1])}$, B: $${F(bb[0], bb[0] + bb[1])}$; ${pa > pb ? 'A' : 'B'} is larger (about $${dec(Math.max(pa, pb))}$)` }; },
        (rng) => { const k = ri(rng, 1, 9), [c] = shuffled(rng, COLOURS); return { clue: `A spinner has $10$ equal parts. The probability of ${c} is $${dec(k / 10)}$. How many parts are ${c}, and what is the probability of not landing on ${c}?`, answer: `${k}, ${dec(1 - k / 10)}`, worked: `$${dec(k / 10)} \\times 10 = ${k}$ parts, and $1 - ${dec(k / 10)} = ${dec(1 - k / 10)}$` }; },
        (rng) => { const p = who(rng), n = rc(rng, [3, 4, 5]); return { clue: `${p} says a spinner with $${n}$ colours always gives each colour a probability of $${F(1, n)}$. When is that wrong?`, answer: 'Unequal parts', answerDisplay: `When the parts are not equal in size, the colours are not equally likely`, worked: `$${F(1, n)}$ each only holds when the $${n}$ parts are equal` }; },
    ],
});

const KINDS = { 'chance-words': words, outcomes, experiments, probability };

export const genChancePrimary = primaryGenerator(KINDS);
