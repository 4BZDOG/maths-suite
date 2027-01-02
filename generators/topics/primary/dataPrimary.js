// =============================================================
// generators/topics/primary/dataPrimary.js
// Data for Stages 1 to 3: gathering and sorting, tallies and tables, picture graphs, column graphs,
// dot plots, line graphs and timelines, and reading what a display does and does not show.
//
//   Stage 1 (MA1-DATA-01, -02): sort and tally a small set, picture graphs where one picture is one
//     item, most, fewest and how many more.
//   Stage 2 (MA2-DATA-01, -02): tallies to frequency tables, picture graphs with a key of 1 or 2,
//     column graphs with a scale of 1, 2, 5 or 10, dot plots, and statements the data supports.
//   Stage 3 (MA3-DATA-01, -02): many-to-one picture graphs (half symbols), column graphs with larger
//     scales and side-by-side columns, line graphs and timelines, and misleading displays.
//
// Each kind builds its data first and reads every answer from it, so a graph never disagrees with
// its question.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, shuffled, distinctInts } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);

// A survey: what was asked, the column heading, the categories and who answered.
const CTX = [
    { title: 'Favourite pet', asked: 'their favourite pet', head: 'Pet', cats: ['Dog', 'Cat', 'Fish', 'Bird', 'Rabbit'], unit: 'children', thing: 'pet' },
    { title: 'Favourite fruit', asked: 'their favourite fruit', head: 'Fruit', cats: ['Apple', 'Banana', 'Orange', 'Grapes', 'Mango'], unit: 'children', thing: 'fruit' },
    { title: 'Favourite sport', asked: 'their favourite sport', head: 'Sport', cats: ['Soccer', 'Netball', 'Cricket', 'Swimming', 'Tennis'], unit: 'children', thing: 'sport' },
    { title: 'How we get to school', asked: 'how they get to school', head: 'Travel', cats: ['Walk', 'Bus', 'Car', 'Bike', 'Scooter'], unit: 'children', thing: 'way to get to school' },
    { title: 'Favourite colour', asked: 'their favourite colour', head: 'Colour', cats: ['Red', 'Blue', 'Green', 'Yellow', 'Purple'], unit: 'children', thing: 'colour' },
];

/** A data set: n categories with different counts, each a multiple of `mult`, between lo and hi. */
function survey(rng, n, lo, hi, mult = 1, unit = null) {
    const ctx = rc(rng, CTX.filter(c => c.cats.length >= n));
    const vals = distinctInts(rng, n, Math.ceil(lo / mult), Math.floor(hi / mult)).map(v => v * mult);
    if (vals.length < n) return null;
    const cats = shuffled(rng, ctx.cats).slice(0, n);
    const at = (c) => vals[cats.indexOf(c)];
    const order = [...cats].sort((a, b) => at(b) - at(a));
    return { ctx, cats, vals, at, most: order[0], least: order.at(-1), second: order[1], order, total: vals.reduce((s, v) => s + v, 0), unit: unit ?? ctx.unit };
}
/** "$1$ more child chooses", "$3$ more children choose". */
const moreChoose = (n, unit) => (n === 1 ? `$1$ more ${unit === 'children' ? 'child' : unit.replace(/s$/, '')} chooses` : `$${n}$ more ${unit} choose`);
const two = (rng, d) => shuffled(rng, d.cats).slice(0, 2);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** a/b in simplest form, as an answer, with its maths. */
const frac = (a, b) => { const g = gcd(a, b) || 1, tex = b / g === 1 ? String(a / g) : `\\frac{${a / g}}{${b / g}}`; return { answer: b / g === 1 ? String(a / g) : `${a / g}/${b / g}`, answerDisplay: `$${tex}$`, tex }; };
const big = (d, a, b) => (d.at(a) > d.at(b) ? a : b);

// ─── The displays ────────────────────────────────────────────────────────────
const tallyTable = (d, { ask = null, numbers = false } = {}) => ({
    type: 'table', essential: true, head: numbers ? [d.ctx.head, 'Tally', 'Number'] : [d.ctx.head, 'Tally'],
    rows: d.cats.map(c => (numbers ? [c, { tally: d.at(c) }, c === ask ? { q: true } : d.at(c)] : [c, { tally: d.at(c) }])),
});
const numTable = (d, ask = null) => ({ type: 'table', essential: true, head: [d.ctx.head, `Number of ${d.unit}`], rows: d.cats.map(c => [c, c === ask ? { q: true } : d.at(c)]) });
const picture = (d, key = 1, ask = null) => ({ type: 'picture-graph', essential: true, key, unit: key === 1 ? '' : d.unit, rows: d.cats.map(c => ({ name: c, n: c === ask ? '?' : d.at(c) / key })) });
const column = (d, step, ask = null) => ({ type: 'data-graph', kind: 'column', essential: true, step, top: step * Math.max(2, Math.ceil(Math.max(...d.vals) / step)), minor: false, yTitle: `Number of ${d.unit}`, points: d.cats.map(c => ({ x: c, v: c === ask ? null : d.at(c) })) });

/** Sizes by stage: categories, counts, picture keys and column scales. */
const SIZE = {
    1: { n: 3, lo: 2, hi: 9, keys: [1], steps: [1], unit: 'children', group: 'class' },
    2: { n: 4, lo: 3, hi: 19, keys: [1, 2], steps: [1, 2, 5], unit: 'children', group: 'class' },
    3: { n: 4, lo: 10, hi: 90, keys: [2, 4, 5, 10], steps: [5, 10, 20], unit: 'students', group: 'school' },
};
const sz = (lvl) => SIZE[lvl.rank] ?? SIZE[1];
const onlyRank = (ranks, op) => { for (const k of Object.keys(op)) op[k] = op[k].map(f => (rng, lvl) => (ranks.includes(lvl.rank) ? f(rng, lvl) : null)); return op; };

// ─── Sort, tally and record (Stages 1 and 2) ─────────────────────────────────
const listOf = (rng, d) => shuffled(rng, d.cats.flatMap(c => Array.from({ length: d.at(c) }, () => c)));
const sortTally = onlyRank([1, 2], {
    Easy: [
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = rc(rng, d.cats); return { clue: `The tally shows the ${d.ctx.title.toLowerCase()} of a class. How many ${d.unit} chose ${c}?`, answer: String(d.at(c)), diagram: tallyTable(d), worked: `Count the tally marks for ${c}, in fives: $${d.at(c)}$` }; },
        (rng, lvl) => { const d = survey(rng, 3, 1, lvl.rank < 2 ? 4 : 6); if (!d) return null; const list = listOf(rng, d), c = rc(rng, d.cats); return { clue: `${who(rng)} asked friends ${d.ctx.asked}: ${list.join(', ')}. How many said ${c}?`, answer: String(d.at(c)), worked: `Count each time ${c} is said: $${d.at(c)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `Which ${d.ctx.thing} was chosen the most?`, answer: d.most, diagram: tallyTable(d), worked: `${d.most} has the most tally marks: $${d.at(d.most)}$, so ${d.most}` }; },
        (rng, lvl) => { const n = ri(rng, 3, lvl.rank < 2 ? 9 : 19); return { idea: 'read-tally', clue: 'What number do these tally marks show?', answer: String(n), diagram: { type: 'table', essential: true, head: null, rowHead: false, rows: [[{ tally: n }]] }, worked: `$${Math.floor(n / 5)}$ ${Math.floor(n / 5) === 1 ? 'group' : 'groups'} of five and $${n % 5}$ more: $${5 * Math.floor(n / 5)} + ${n % 5} = ${n}$` }; },
        (rng, lvl) => { const a = ri(rng, 2, lvl.rank < 2 ? 6 : 9), b = ri(rng, 2, lvl.rank < 2 ? 6 : 9), [p, q] = rc(rng, [['balls', 'blocks'], ['red cubes', 'blue cubes'], ['shells', 'stones'], ['cars', 'trucks']]); const list = shuffled(rng, [...Array(a).fill(p.replace(/s$/, '')), ...Array(b).fill(q.replace(/s$/, ''))]); return { clue: `Sort these into ${p} and ${q}: ${list.join(', ')}. How many are in each group?`, answer: `${a}, ${b}`, answerDisplay: `${a} ${p}, ${b} ${q}`, worked: `Count each kind: $${a}$ ${p} and $${b}$ ${q}` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `How many ${d.unit} are in the tally altogether?`, answer: String(d.total), diagram: tallyTable(d), worked: `$${d.vals.join(' + ')} = ${d.total}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = rc(rng, d.cats); return { clue: 'Find the missing number in the table.', answer: String(d.at(c)), diagram: tallyTable(d, { ask: c, numbers: true }), worked: `The tally for ${c} shows $${d.at(c)}$` }; },
        (rng, lvl) => { const d = survey(rng, 3, 2, lvl.rank < 2 ? 5 : 7); if (!d) return null; const list = listOf(rng, d); return { clue: `Make a tally of these answers: ${list.join(', ')}. Which answer was the most common, and how many gave it?`, answer: `${d.most}, ${d.at(d.most)}`, answerDisplay: `${d.most}, ${d.at(d.most)}`, worked: `Tallies: ${d.cats.map(c => `${c} $${d.at(c)}$`).join(', ')}; the most is ${d.most} with $${d.at(d.most)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d), hi = big(d, a, b), lo = hi === a ? b : a; return { clue: `How many more ${d.unit} chose ${hi} than ${lo}?`, answer: String(d.at(hi) - d.at(lo)), diagram: tallyTable(d), worked: `$${d.at(hi)} - ${d.at(lo)} = ${d.at(hi) - d.at(lo)}$` }; },
        (rng, lvl) => { const g = ri(rng, 2, lvl.rank < 2 ? 3 : 5), r = ri(rng, 1, 4); return { idea: 'read-tally', clue: `A tally has $${g}$ groups of five and $${r}$ more ${r === 1 ? 'mark' : 'marks'}. What number does it show?`, answer: String(5 * g + r), worked: `$${g} \\times 5 + ${r} = ${5 * g + r}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d); return { clue: `How many ${d.unit} chose ${a} or ${b}?`, answer: String(d.at(a) + d.at(b)), diagram: tallyTable(d), worked: `$${d.at(a)} + ${d.at(b)} = ${d.at(a) + d.at(b)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: 'Order the answers from most chosen to least chosen.', answer: d.order.join(', '), worked: `$${d.order.map(d.at).join(' > ')}$: ${d.order.join(', ')}` , diagram: tallyTable(d) }; },
    ],
    Hard: [
        (rng) => { const [good, bad] = rc(rng, [['What is your favourite fruit?', 'Do you like fruit?'], ['How do you get to school?', 'Is school far away?'], ['Which sport do you play most?', 'Is sport fun?'], ['What pet do you have?', 'Do you want a pet?'], ['What is your favourite colour?', 'Is blue a nice colour?']]); const [a, b] = shuffled(rng, [good, bad]); return { clue: `Which survey question gives more answers to sort and tally: "${a}" or "${b}"? Explain.`, answer: good, answerDisplay: `"${good}", because it has several answers to count`, worked: `"${bad}" only gets yes or no, so the answer is "${good}"` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = rc(rng, d.cats); return { clue: `$${d.total}$ ${d.unit} were asked. The tally for ${c} is missing. How many chose ${c}?`, answer: String(d.at(c)), diagram: { ...tallyTable(d), rows: d.cats.map(x => [x, x === c ? { q: true } : { tally: d.at(x) }]) }, worked: `$${d.total} - (${d.cats.filter(x => x !== c).map(d.at).join(' + ')}) = ${d.at(c)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a] = two(rng, d), rest = d.cats.filter(x => x !== a), sum = rest.reduce((t, x) => t + d.at(x), 0), p = who(rng); return { clue: `${p} says more ${d.unit} chose ${a} than all the others put together. Is ${p} right?`, answer: d.at(a) > sum ? 'Yes' : 'No', diagram: tallyTable(d), worked: `${a} has $${d.at(a)}$ and the others have $${rest.map(d.at).join(' + ')} = ${sum}$: ${d.at(a) > sum ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = d.second, add = d.at(d.most) - d.at(c) + ri(rng, 1, 2); return { clue: `${moreChoose(add, d.unit)} ${c}. How many have chosen ${c} now, and is it now the most chosen?`, answer: `${d.at(c) + add}, Yes`, answerDisplay: `${d.at(c) + add}, yes`, diagram: tallyTable(d), worked: `$${d.at(c)} + ${add} = ${d.at(c) + add}$, which is more than ${d.most}'s $${d.at(d.most)}$: yes` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: 'How many fewer chose the least popular answer than the most popular one?', answer: String(d.at(d.most) - d.at(d.least)), diagram: tallyTable(d), worked: `${d.most} $${d.at(d.most)}$ and ${d.least} $${d.at(d.least)}$: $${d.at(d.most)} - ${d.at(d.least)} = ${d.at(d.most) - d.at(d.least)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = rc(rng, d.cats); return { clue: `Another class has twice as many for every answer. How many in that class chose ${c}, and how many were asked altogether?`, answer: `${2 * d.at(c)}, ${2 * d.total}`, diagram: tallyTable(d), worked: `$2 \\times ${d.at(c)} = ${2 * d.at(c)}$ and $2 \\times ${d.total} = ${2 * d.total}$` }; },
    ],
});

// ─── Picture graphs (Stages 1 to 3) ──────────────────────────────────────────
/** A picture graph's data: whole symbols, or half symbols too in Stage 3. */
function picData(rng, lvl) {
    const key = rc(rng, sz(lvl).keys), halves = lvl.rank >= 3 && key % 2 === 0 && rng() < 0.6;
    const mult = halves ? key / 2 : key, n = lvl.rank < 2 ? 3 : 4;
    const d = survey(rng, n, mult, 8 * key, mult, sz(lvl).unit);
    return d && { d, key };
}
const perKey = (key) => (key === 1 ? 'One picture is one' : `Each picture is $${key}$`);
const read = (d, key, c) => (key === 1 ? `Count the pictures for ${c}: $${d.at(c)}$` : `${c} has $${d.at(c) / key}$ ${d.at(c) === key ? 'picture' : 'pictures'} and each is $${key}$: $${d.at(c) / key} \\times ${key} = ${d.at(c)}$`);
const pictureOp = {
    Easy: [
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, c = rc(rng, d.cats); return { clue: `How many ${d.unit} chose ${c}?`, answer: String(d.at(c)), diagram: picture(d, key), worked: read(d, key, c) }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; return { clue: `Which ${d.ctx.thing} was chosen by the most ${d.unit}?`, answer: d.most, diagram: picture(d, key), worked: `${d.most} has the longest row: ${d.most}` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; return { clue: `Which ${d.ctx.thing} was chosen by the fewest ${d.unit}?`, answer: d.least, diagram: picture(d, key), worked: `${d.least} has the shortest row: ${d.least}` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, c = rc(rng, d.cats); if (d.at(c) % key) return null; return { clue: `How many pictures are in the row for ${c}?`, answer: String(d.at(c) / key), diagram: picture(d, key), worked: `Count them: $${d.at(c) / key}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; return { clue: lvl.rank < 2 ? 'How many children does one picture stand for?' : 'What does each picture stand for?', answer: String(key), answerDisplay: key === 1 ? `1 ${d.unit === 'days' ? 'day' : 'child'}` : `${key} ${d.unit}`, diagram: picture(d, key), worked: key === 1 ? 'There is no key, so one picture is one: $1$' : `The key shows each picture is $${key}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, [a, b] = two(rng, d); return { clue: `How many ${d.unit} chose ${a} or ${b}?`, answer: String(d.at(a) + d.at(b)), diagram: picture(d, key), worked: `$${d.at(a)} + ${d.at(b)} = ${d.at(a) + d.at(b)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, [a, b] = two(rng, d), hi = big(d, a, b), lo = hi === a ? b : a; return { clue: `How many more ${d.unit} chose ${hi} than ${lo}?`, answer: String(d.at(hi) - d.at(lo)), diagram: picture(d, key), worked: `${hi} $${d.at(hi)}$, ${lo} $${d.at(lo)}$: $${d.at(hi)} - ${d.at(lo)} = ${d.at(hi) - d.at(lo)}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; return { clue: `How many ${d.unit} were asked altogether?`, answer: String(d.total), diagram: picture(d, key), worked: `$${d.vals.join(' + ')} = ${d.total}$` }; },
        (rng, lvl) => { const key = rc(rng, sz(lvl).keys), n = key * ri(rng, 3, 8); return { clue: `${perKey(key)} ${key === 1 ? 'child' : 'children'}. How many pictures show $${n}$ children?`, answer: String(n / key), worked: key === 1 ? `One picture for each child: $${n}$` : `$${n} \\div ${key} = ${n / key}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; return { clue: 'Order the rows from most to fewest.', answer: d.order.join(', '), diagram: picture(d, key), worked: `$${d.order.map(d.at).join(' > ')}$: ${d.order.join(', ')}` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, c = rc(rng, d.cats); return { clue: `Write the number for ${c} in a table of the same data.`, answer: String(d.at(c)), diagram: picture(d, key), worked: read(d, key, c) }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; return { clue: `How many more ${d.unit} chose the most popular ${d.ctx.thing} than the least popular?`, answer: String(d.at(d.most) - d.at(d.least)), diagram: picture(d, key), worked: `$${d.at(d.most)} - ${d.at(d.least)} = ${d.at(d.most) - d.at(d.least)}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, c = rc(rng, d.cats); return { clue: `Altogether $${d.total}$ ${d.unit} voted. How many chose ${c}?`, answer: String(d.at(c)), diagram: picture(d, key, c), worked: `$${d.total} - (${d.cats.filter(x => x !== c).map(d.at).join(' + ')}) = ${d.at(c)}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, [a, b] = two(rng, d), q = who(rng), claim = d.at(a) === 2 * d.at(b); return { clue: `${q} says twice as many ${d.unit} chose ${a} as ${b}. Is that true?`, answer: claim ? 'Yes' : 'No', diagram: picture(d, key), worked: `${a} $${d.at(a)}$ and ${b} $${d.at(b)}$; $2 \\times ${d.at(b)} = ${2 * d.at(b)}$: ${claim ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, c = rc(rng, d.cats), add = key * ri(rng, 1, 3); return { clue: `${moreChoose(add, d.unit)} ${c}. How many pictures will the row for ${c} have then?`, answer: String((d.at(c) + add) / key), diagram: picture(d, key), worked: key === 1 ? `One picture each: $${d.at(c)} + ${add} = ${d.at(c) + add}$` : `$${d.at(c)} + ${add} = ${d.at(c) + add}$, and $${d.at(c) + add} \\div ${key} = ${(d.at(c) + add) / key}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p; const half = d.total - d.at(d.most); return { clue: `Did more ${d.unit} choose ${d.most} than all the others together?`, answer: d.at(d.most) > half ? 'Yes' : 'No', diagram: picture(d, key), worked: `${d.most} $${d.at(d.most)}$; the others $${half}$: ${d.at(d.most) > half ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const key = rc(rng, lvl.rank >= 3 ? [4, 10] : lvl.rank === 2 ? [2] : [1]); if (key === 1) { const d = survey(rng, 3, 2, 9); if (!d) return null; const c = rc(rng, d.cats); return { clue: `Each child put one picture on the graph. ${who(rng)} forgot to add a picture for ${c}. How many children chose ${c} once it is added?`, answer: String(d.at(c) + 1), diagram: picture(d, 1), worked: `$${d.at(c)} + 1 = ${d.at(c) + 1}$` }; } return { clue: `Each picture stands for $${key}$ children. How many children does half a picture stand for?`, answer: String(key / 2), worked: `Half of $${key}$ is $${key / 2}$` }; },
        (rng, lvl) => { const p = picData(rng, lvl); if (!p) return null; const { d, key } = p, [a, b] = two(rng, d); return { clue: `How many ${d.unit} did not choose ${a} or ${b}?`, answer: String(d.total - d.at(a) - d.at(b)), diagram: picture(d, key), worked: `$${d.total} - ${d.at(a)} - ${d.at(b)} = ${d.total - d.at(a) - d.at(b)}$` }; },
    ],
};

// ─── Column graphs (Stages 2 and 3) ──────────────────────────────────────────
function colData(rng, lvl) {
    const step = rc(rng, sz(lvl).steps), mult = lvl.rank >= 3 && step % 2 === 0 && rng() < 0.5 ? step / 2 : step;
    const d = survey(rng, 4, mult, 8 * step, mult, sz(lvl).unit);
    return d && { d, step };
}
const colRead = (d, step, c) => `The top of the ${c} column is at $${d.at(c)}$${d.at(c) % step ? `, halfway between $${d.at(c) - (d.at(c) % step)}$ and $${d.at(c) - (d.at(c) % step) + step}$` : ''}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const columnOp = onlyRank([2, 3], {
    Easy: [
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, c = rc(rng, d.cats); return { clue: `How many ${d.unit} chose ${c}?`, answer: String(d.at(c)), diagram: column(d, step), worked: colRead(d, step, c) }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: `Which ${d.ctx.thing} has the tallest column, and how many ${d.unit} is that?`, answer: `${d.most}, ${d.at(d.most)}`, diagram: column(d, step), worked: `${d.most} is tallest: $${d.at(d.most)}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: `Which ${d.ctx.thing} was chosen by the fewest ${d.unit}?`, answer: d.least, diagram: column(d, step), worked: `${d.least} has the shortest column, $${d.at(d.least)}$: ${d.least}` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: 'How much does each line on the scale go up by?', answer: String(step), diagram: column(d, step), worked: `The scale reads $0, ${step}, ${2 * step}, \\ldots$: it goes up by $${step}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, [a, b] = two(rng, d); return { clue: `How many ${d.unit} chose ${a} or ${b}?`, answer: String(d.at(a) + d.at(b)), diagram: column(d, step), worked: `$${d.at(a)} + ${d.at(b)} = ${d.at(a) + d.at(b)}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, [a, b] = two(rng, d), hi = big(d, a, b), lo = hi === a ? b : a; return { clue: `How many more ${d.unit} chose ${hi} than ${lo}?`, answer: String(d.at(hi) - d.at(lo)), diagram: column(d, step), worked: `$${d.at(hi)} - ${d.at(lo)} = ${d.at(hi) - d.at(lo)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, c = rc(rng, d.cats); return { clue: `$${d.total}$ ${d.unit} were asked. Find the height of the missing column for ${c}.`, answer: String(d.at(c)), diagram: column(d, step, c), worked: `$${d.total} - (${d.cats.filter(x => x !== c).map(d.at).join(' + ')}) = ${d.at(c)}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: `How many ${d.unit} were asked altogether?`, answer: String(d.total), diagram: column(d, step), worked: `$${d.vals.join(' + ')} = ${d.total}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, t = step * ri(rng, 2, 5); const n = d.vals.filter(v => v > t).length; return { clue: `How many columns are taller than $${t}$?`, answer: String(n), diagram: column(d, step), worked: `Columns above $${t}$: ${d.cats.filter(c => d.at(c) > t).join(', ') || 'none'}, so $${n}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: 'Order the columns from tallest to shortest.', answer: d.order.join(', '), diagram: column(d, step), worked: `$${d.order.map(d.at).join(' > ')}$: ${d.order.join(', ')}` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: `How many more ${d.unit} chose ${d.most} than ${d.least}?`, answer: String(d.at(d.most) - d.at(d.least)), diagram: column(d, step), worked: `$${d.at(d.most)} - ${d.at(d.least)} = ${d.at(d.most) - d.at(d.least)}$` }; },
        (rng, lvl) => { if (lvl.rank < 3) { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, c = rc(rng, d.cats); return { clue: `The ${c} column is moved up $${step}$ to fix a mistake. What does it show now?`, answer: String(d.at(c) + step), diagram: column(d, step), worked: `$${d.at(c)} + ${step} = ${d.at(c) + step}$` }; } const step = rc(rng, [5, 10]), a = MONTHS.slice(0, 3), v = a.map(() => step * ri(rng, 1, 6)), v2 = a.map(() => step * ri(rng, 1, 6)); const i = ri(rng, 0, 2); return { clue: `How many books did the two classes read altogether in ${a[i]}?`, answer: String(v[i] + v2[i]), diagram: { type: 'data-graph', kind: 'column', essential: true, step, top: step * 7, yTitle: 'Books read', legend: ['Class A', 'Class B'], points: a.map((x, k) => ({ x, v: v[k], v2: v2[k] })) }, worked: `Class A $${v[i]}$ and Class B $${v2[i]}$: $${v[i] + v2[i]}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const [top, opts] = rc(rng, lvl.rank < 3 ? [[9, [1, 10, 100]], [18, [2, 20, 100]], [45, [1, 5, 50]], [80, [1, 10, 100]]] : [[70, [1, 10, 100]], [180, [2, 20, 200]], [450, [5, 50, 500]], [900, [10, 100, 1000]]]); const lines = (s) => Math.ceil(top / s), ok = opts.reduce((best, s) => (Math.abs(lines(s) - 10) < Math.abs(lines(best) - 10) ? s : best)); return { clue: `The largest number to show on a column graph is $${top}$. Which scale step fits best for about $10$ lines: $${opts.join('$, $')}$? Explain.`, answer: String(ok), worked: `${opts.map(s => `Steps of $${s}$ need $${lines(s)}$ ${lines(s) === 1 ? 'line' : 'lines'}`).join('. ')}. The closest to $10$ is $${ok}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, [a, b] = two(rng, d), q = who(rng), claim = d.at(a) + d.at(b) > d.total / 2; return { clue: `${q} says ${a} and ${b} together got more than half of the votes. Is that right?`, answer: claim ? 'Yes' : 'No', diagram: column(d, step), worked: `$${d.at(a)} + ${d.at(b)} = ${d.at(a) + d.at(b)}$, and half of $${d.total}$ is $${d.total / 2}$: ${claim ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, c = d.least, add = d.at(d.most) - d.at(c) + step; return { clue: `${moreChoose(add, d.unit)} ${c}. Which column is the tallest now?`, answer: c, diagram: column(d, step), worked: `$${d.at(c)} + ${add} = ${d.at(c) + add}$, more than ${d.most}'s $${d.at(d.most)}$: ${c}` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p; return { clue: `How many ${d.unit} did not choose ${d.most}?`, answer: String(d.total - d.at(d.most)), diagram: column(d, step), worked: `$${d.total} - ${d.at(d.most)} = ${d.total - d.at(d.most)}$` }; },
        (rng, lvl) => { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, [a, b] = two(rng, d), x = d.at(a) / d.at(b); if (!Number.isInteger(x) || x < 2) return null; return { clue: `How many times as many ${d.unit} chose ${a} as ${b}?`, answer: String(x), diagram: column(d, step), worked: `$${d.at(a)} \\div ${d.at(b)} = ${x}$` }; },
        (rng, lvl) => { if (lvl.rank < 3) { const p = colData(rng, lvl); if (!p) return null; const { d, step } = p, [a, b] = two(rng, d); return { clue: `What is the total for ${a} and ${b}, and is it more than the total for the other answers?`, answer: `${d.at(a) + d.at(b)}, ${d.at(a) + d.at(b) > d.total - d.at(a) - d.at(b) ? 'Yes' : 'No'}`, diagram: column(d, step), worked: `$${d.at(a) + d.at(b)}$ against $${d.total - d.at(a) - d.at(b)}$` }; } const step = rc(rng, [5, 10]), a = MONTHS.slice(0, 4), v = a.map(() => step * ri(rng, 1, 6)), v2 = a.map(() => step * ri(rng, 1, 6)); const gaps = a.map((_, k) => Math.abs(v[k] - v2[k])), best = gaps.indexOf(Math.max(...gaps)); if (gaps.filter(g => g === gaps[best]).length > 1) return null; return { clue: 'In which month was the difference between the two classes the greatest, and what was it?', answer: `${a[best]}, ${gaps[best]}`, diagram: { type: 'data-graph', kind: 'column', essential: true, step, top: step * 7, yTitle: 'Books read', legend: ['Class A', 'Class B'], points: a.map((x, k) => ({ x, v: v[k], v2: v2[k] })) }, worked: `Differences: ${a.map((x, k) => `${x} $${gaps[k]}$`).join(', ')}; the greatest is ${a[best]}, $${gaps[best]}$` }; },
    ],
});

// ─── Dot plots (Stages 2 and 3) ──────────────────────────────────────────────
const DOTS = [['Pets at home', 'pets'], ['Goals scored in a game', 'goals'], ['Books read this week', 'books'], ['Brothers and sisters', 'brothers and sisters']];
/** "1 pet", "3 pets", "1 brother or sister". */
const ofN = (d, v) => `$${v}$ ${v === 1 ? { pets: 'pet', goals: 'goal', books: 'book', 'brothers and sisters': 'brother or sister' }[d.what] : d.what}`;
function dotData(rng, lvl) {
    const [title, what] = rc(rng, DOTS), hi = lvl.rank < 3 ? 5 : 6, counts = {};
    for (let v = 0; v <= hi; v++) counts[v] = ri(rng, 0, lvl.rank < 3 ? 5 : 7);
    const vals = Object.keys(counts).map(Number), n = vals.reduce((s, v) => s + counts[v], 0), top = Math.max(...vals.map(v => counts[v]));
    if (vals.filter(v => counts[v] === top).length > 1 || n < 8) return null;
    const mode = vals.find(v => counts[v] === top), sum = vals.reduce((s, v) => s + v * counts[v], 0), used = vals.filter(v => counts[v] > 0);
    return { title, what, counts, vals, n, mode, sum, min: Math.min(...used), max: Math.max(...used), plot: { type: 'dot-plot', essential: true, counts, lo: 0, hi, title } };
}
const cnt = (d, f) => d.vals.filter(f).reduce((s, v) => s + d.counts[v], 0);
const dotOp = onlyRank([2, 3], {
    Easy: [
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = rc(rng, d.vals); return { clue: `How many students had ${ofN(d, v)}?`, answer: String(d.counts[v]), diagram: d.plot, worked: `Count the dots above $${v}$: $${d.counts[v]}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; return { clue: 'Which value has the most dots?', answer: String(d.mode), diagram: d.plot, worked: `The tallest stack is above $${d.mode}$, with $${d.counts[d.mode]}$ dots` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; return { clue: 'How many students are shown on the dot plot?', answer: String(d.n), diagram: d.plot, worked: `One dot is one student: $${d.vals.map(v => d.counts[v]).join(' + ')} = ${d.n}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; return { clue: `What is the largest number of ${d.what} any student had?`, answer: String(d.max), diagram: d.plot, worked: `The dot furthest right is above $${d.max}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = ri(rng, 1, 3); return { clue: `How many students had more than ${ofN(d, v)}?`, answer: String(cnt(d, x => x > v)), diagram: d.plot, worked: `Add the dots above $${d.vals.filter(x => x > v).join(', ')}$: $${cnt(d, x => x > v)}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; return { clue: `How many students had no ${d.what}?`, answer: String(d.counts[0]), diagram: d.plot, worked: `Count the dots above $0$: $${d.counts[0]}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = ri(rng, 2, 4); return { clue: `How many students had at least $${v}$ ${d.what}?`, answer: String(cnt(d, x => x >= v)), diagram: d.plot, worked: `$${v}$ or more: $${d.vals.filter(x => x >= v).map(x => d.counts[x]).join(' + ')} = ${cnt(d, x => x >= v)}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = ri(rng, 2, 4); return { clue: `How many students had fewer than ${ofN(d, v)}?`, answer: String(cnt(d, x => x < v)), diagram: d.plot, worked: `Below $${v}$: $${d.vals.filter(x => x < v).map(x => d.counts[x]).join(' + ')} = ${cnt(d, x => x < v)}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; return { clue: 'What is the difference between the largest and smallest values shown?', answer: String(d.max - d.min), diagram: d.plot, worked: `$${d.max} - ${d.min} = ${d.max - d.min}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const [a, b] = shuffled(rng, d.vals).slice(0, 2); if (d.counts[a] === d.counts[b]) return null; const hi = d.counts[a] > d.counts[b] ? a : b, lo = hi === a ? b : a; return { clue: `How many more students had ${ofN(d, hi)} than ${ofN(d, lo)}?`, answer: String(d.counts[hi] - d.counts[lo]), diagram: d.plot, worked: `$${d.counts[hi]} - ${d.counts[lo]} = ${d.counts[hi] - d.counts[lo]}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const even = cnt(d, x => x % 2 === 0); return { clue: `How many students had an even number of ${d.what} (count $0$ as even)?`, answer: String(even), diagram: d.plot, worked: `$${d.vals.filter(x => x % 2 === 0).map(x => d.counts[x]).join(' + ')} = ${even}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = rc(rng, d.vals.filter(x => d.counts[x] > 0)); return { clue: lvl.rank < 3 ? `Out of the students shown, how many had exactly ${ofN(d, v)}?` : `What fraction of the students had exactly ${ofN(d, v)}?`, ...(lvl.rank < 3 ? { answer: String(d.counts[v]), answerDisplay: `${d.counts[v]} out of ${d.n}` } : frac(d.counts[v], d.n)), diagram: d.plot, worked: `$${d.counts[v]}$ of the $${d.n}$ students${lvl.rank < 3 ? '' : `: $\\frac{${d.counts[v]}}{${d.n}} = ${frac(d.counts[v], d.n).tex}$`}` }; },
    ],
    Hard: [
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; return { clue: `How many ${d.what} do the students have altogether?`, answer: String(d.sum), diagram: d.plot, worked: `$${d.vals.filter(v => d.counts[v]).map(v => `${d.counts[v]} \\times ${v}`).join(' + ')} = ${d.sum}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const second = [...d.vals].sort((a, b) => d.counts[b] - d.counts[a])[1], add = d.counts[d.mode] - d.counts[second] + 1; return { clue: `$${add}$ more students with ${ofN(d, second)} join the survey. Which value has the most dots now?`, answer: String(second), diagram: d.plot, worked: `$${d.counts[second]} + ${add} = ${d.counts[second] + add}$, more than the $${d.counts[d.mode]}$ above $${d.mode}$: $${second}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = ri(rng, 2, 3), more = cnt(d, x => x > v), rest = d.n - more, q = who(rng); return { clue: `${q} says most students had more than ${ofN(d, v)}. Is that right?`, answer: more > rest ? 'Yes' : 'No', diagram: d.plot, worked: `$${more}$ had more than $${v}$ and $${rest}$ did not: ${more > rest ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = ri(rng, 1, 3), k = cnt(d, x => x > v); return { clue: lvl.rank < 3 ? `How many students had more than ${ofN(d, v)}, and how many did not?` : `What fraction of the students had more than ${ofN(d, v)}?`, ...(lvl.rank < 3 ? { answer: `${k}, ${d.n - k}`, answerDisplay: `${k} did, ${d.n - k} did not` } : frac(k, d.n)), diagram: d.plot, worked: `$${k}$ of the $${d.n}$ students had more than $${v}$${lvl.rank < 3 ? `; $${d.n} - ${k} = ${d.n - k}$ did not` : ''}` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const v = rc(rng, d.vals.filter(x => d.counts[x] > 0)); return { clue: `Every student with ${ofN(d, v)} gets one more. How many students have ${ofN(d, v + 1)} now?`, answer: String(d.counts[v] + (d.counts[v + 1] ?? 0)), diagram: d.plot, worked: `$${d.counts[v]}$ move up to join the $${d.counts[v + 1] ?? 0}$ already above $${v + 1}$: $${d.counts[v] + (d.counts[v + 1] ?? 0)}$` }; },
        (rng, lvl) => { const d = dotData(rng, lvl); if (!d) return null; const lo = cnt(d, x => x <= 2), hi = d.n - lo; return { clue: `Are there more students with $2$ or fewer ${d.what}, or with $3$ or more? By how many?`, answer: lo === hi ? 'Same, 0' : `${lo > hi ? '2 or fewer' : '3 or more'}, ${Math.abs(lo - hi)}`, diagram: d.plot, worked: `$2$ or fewer: $${lo}$; $3$ or more: $${hi}$; difference $${Math.abs(lo - hi)}$` }; },
    ],
});

// ─── Line graphs and timelines (Stage 3) ─────────────────────────────────────
const SERIES = [
    { yTitle: 'Temperature (°C)', xs: ['6 am', '8 am', '10 am', '12 pm', '2 pm', '4 pm'], lo: 8, hi: 32, step: 5, what: 'temperature', unit: '°C' },
    { yTitle: 'Height of a plant (cm)', xs: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6'], lo: 2, hi: 30, step: 5, what: 'height', unit: 'cm', rise: true },
    { yTitle: 'Visitors to a park', xs: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], lo: 10, hi: 90, step: 10, what: 'number of visitors', unit: '' },
];
function lineData(rng) {
    const s = rc(rng, SERIES), m = s.step;
    let v = s.rise ? [m * ri(rng, 0, 1) + m] : [m * ri(rng, Math.ceil(s.lo / m), Math.floor(s.hi / m))];
    for (let i = 1; i < s.xs.length; i++) {
        const next = s.rise ? v[i - 1] + m * ri(rng, 0, 2) : v[i - 1] + m * ri(rng, -2, 2);
        v.push(Math.max(m, Math.min(m * Math.floor(s.hi / m) + m, next)));
    }
    const top = m * Math.ceil(Math.max(...v) / m + 0.01);
    const graph = { type: 'data-graph', kind: 'line', essential: true, step: m, top, yTitle: s.yTitle, points: s.xs.map((x, i) => ({ x, v: v[i] })) };
    const hiI = v.indexOf(Math.max(...v)), loI = v.indexOf(Math.min(...v));
    if (v.filter(x => x === v[hiI]).length > 1 || v.filter(x => x === v[loI]).length > 1) return null;
    return { s, v, graph, hiI, loI, u: s.unit ? (s.unit === '°C' ? '°C' : ` ${s.unit}`) : '' };
}
const timeline = (from, to, step, marks) => ({ type: 'number-line', essential: true, from, to, step, labelEvery: 2, ends: true, marks });
const lineOp = onlyRank([3], {
    Easy: [
        (rng) => { const L = lineData(rng); if (!L) return null; const i = ri(rng, 0, 5); return { clue: `What was the ${L.s.what} at ${L.s.xs[i]}?`, answer: String(L.v[i]), answerDisplay: `${L.v[i]}${L.u}`, diagram: L.graph, worked: `Go up from ${L.s.xs[i]} to the line and across to the scale: $${L.v[i]}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; return { clue: `When was the ${L.s.what} highest?`, answer: L.s.xs[L.hiI], diagram: L.graph, worked: `The highest point is at ${L.s.xs[L.hiI]}, $${L.v[L.hiI]}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; return { clue: `When was the ${L.s.what} lowest?`, answer: L.s.xs[L.loI], diagram: L.graph, worked: `The lowest point is at ${L.s.xs[L.loI]}, $${L.v[L.loI]}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; return { clue: 'How much does each line on the scale go up by?', answer: String(L.s.step), diagram: L.graph, worked: `The scale reads $0, ${L.s.step}, ${2 * L.s.step}, \\ldots$: $${L.s.step}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const d = L.v[5] - L.v[0]; return { clue: `How much did the ${L.s.what} change from ${L.s.xs[0]} to ${L.s.xs[5]}?`, answer: String(Math.abs(d)), answerDisplay: `${d >= 0 ? 'Up' : 'Down'} ${Math.abs(d)}${L.u}`, diagram: L.graph, worked: `$${L.v[0]}$ to $${L.v[5]}$: ${d >= 0 ? 'up' : 'down'} $${Math.abs(d)}$` }; },
        (rng) => { const y0 = 5 * ri(rng, 396, 402), k = ri(rng, 1, 7); return { clue: 'Which year does point A show on the timeline?', answer: String(y0 + 5 * k), diagram: timeline(y0, y0 + 40, 5, [{ v: y0 + 5 * k, s: 'A' }]), worked: `Each space is $5$ years: $${y0} + ${k} \\times 5 = ${y0 + 5 * k}$` }; },
    ],
    Medium: [
        (rng) => { const L = lineData(rng); if (!L) return null; const ups = L.v.slice(1).map((x, i) => x - L.v[i]), best = ups.indexOf(Math.max(...ups)); if (ups[best] <= 0 || ups.filter(u => u === ups[best]).length > 1) return null; return { clue: `Between which two readings did the ${L.s.what} go up the most?`, answer: `${L.s.xs[best]}, ${L.s.xs[best + 1]}`, answerDisplay: `${L.s.xs[best]} to ${L.s.xs[best + 1]}`, diagram: L.graph, worked: `The steepest rise is ${L.s.xs[best]} to ${L.s.xs[best + 1]}: $${L.v[best]}$ to $${L.v[best + 1]}$, up $${ups[best]}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const i = ri(rng, 0, 3), j = ri(rng, i + 1, 5); return { clue: `How much did the ${L.s.what} change between ${L.s.xs[i]} and ${L.s.xs[j]}?`, answer: String(Math.abs(L.v[j] - L.v[i])), diagram: L.graph, worked: `$${L.v[i]}$ to $${L.v[j]}$: a change of $${Math.abs(L.v[j] - L.v[i])}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const flat = L.v.slice(1).map((x, i) => x === L.v[i]).indexOf(true); if (flat < 0) return null; return { clue: `Between which two readings did the ${L.s.what} stay the same?`, answer: `${L.s.xs[flat]}, ${L.s.xs[flat + 1]}`, answerDisplay: `${L.s.xs[flat]} to ${L.s.xs[flat + 1]}`, diagram: L.graph, worked: `The line is flat from ${L.s.xs[flat]} to ${L.s.xs[flat + 1]}, at $${L.v[flat]}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const n = L.v.slice(1).filter((x, i) => x < L.v[i]).length; return { clue: `How many times did the ${L.s.what} go down from one reading to the next?`, answer: String(n), diagram: L.graph, worked: `Count the parts of the line that slope down: $${n}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; return { clue: `What is the difference between the highest and lowest ${L.s.what}?`, answer: String(L.v[L.hiI] - L.v[L.loI]), diagram: L.graph, worked: `$${L.v[L.hiI]} - ${L.v[L.loI]} = ${L.v[L.hiI] - L.v[L.loI]}$` }; },
        (rng) => { const y0 = 10 * ri(rng, 195, 200), a = ri(rng, 1, 3), b = ri(rng, a + 2, 7); return { clue: 'How many years are there between points A and B on the timeline?', answer: String(10 * (b - a)), answerDisplay: `$${10 * (b - a)}$ years`, diagram: timeline(y0, y0 + 80, 10, [{ v: y0 + 10 * a, s: 'A' }, { v: y0 + 10 * b, s: 'B' }]), worked: `A is $${y0 + 10 * a}$ and B is $${y0 + 10 * b}$: $${10 * (b - a)}$ years` }; },
    ],
    Hard: [
        (rng) => { const y0 = 5 * ri(rng, 394, 400), k = ri(rng, 2, 6), lab = shuffled(rng, ['A', 'B', 'C']), ks = shuffled(rng, [k, k + 1 > 8 ? k - 2 : k + 1, k - 1 < 1 ? k + 2 : k - 1]); const marks = ks.map((x, i) => ({ v: y0 + 5 * x, s: lab[i] })); const ans = lab[ks.indexOf(k)]; return { clue: `An event happened $${5 * k}$ years after $${y0}$. Which letter on the timeline shows it?`, answer: ans, diagram: timeline(y0, y0 + 40, 5, marks), worked: `$${y0} + ${5 * k} = ${y0 + 5 * k}$, which is point ${ans}` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const i = ri(rng, 0, 4), q = who(rng), claim = L.v[i + 1] > L.v[i]; return { clue: `${q} says the ${L.s.what} went up between ${L.s.xs[i]} and ${L.s.xs[i + 1]}. Is that right?`, answer: claim ? 'Yes' : 'No', diagram: L.graph, worked: `$${L.v[i]}$ to $${L.v[i + 1]}$: ${claim ? 'up, so yes' : L.v[i + 1] === L.v[i] ? 'no change, so no' : 'down, so no'}` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const i = ri(rng, 0, 4), mid = (L.v[i] + L.v[i + 1]) / 2; return { clue: `Estimate the ${L.s.what} halfway between ${L.s.xs[i]} and ${L.s.xs[i + 1]}.`, answer: String(mid), diagram: L.graph, worked: `Halfway between $${L.v[i]}$ and $${L.v[i + 1]}$ on a straight line: $${mid}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const total = L.v.reduce((a, b) => a + b, 0); if (L.s.what !== 'number of visitors') return null; return { clue: 'How many visitors came to the park over the six days?', answer: String(total), diagram: L.graph, worked: `$${L.v.join(' + ')} = ${total}$` }; },
        (rng) => { const L = lineData(rng); if (!L) return null; const ch = L.v.slice(1).map((x, i) => Math.abs(x - L.v[i])), best = ch.indexOf(Math.max(...ch)); if (ch.filter(c => c === ch[best]).length > 1) return null; return { clue: `Between which two readings did the ${L.s.what} change the most, and by how much?`, answer: `${L.s.xs[best]}, ${L.s.xs[best + 1]}, ${ch[best]}`, answerDisplay: `${L.s.xs[best]} to ${L.s.xs[best + 1]}, by ${ch[best]}`, diagram: L.graph, worked: `Changes: $${ch.join(',\\ ')}$; the largest is $${ch[best]}$, from ${L.s.xs[best]} to ${L.s.xs[best + 1]}` }; },
        (rng) => { const [thing, kind] = rc(rng, [['the temperature over a day', 'line graph'], ['favourite fruits in a class', 'column graph'], ['a plant\'s height each week', 'line graph'], ['how students travel to school', 'column graph'], ['rainfall each month for a year', 'line graph or column graph']]); return { clue: `Which display would you choose for ${thing}: a line graph or a column graph? Explain.`, answer: kind.includes('or') ? 'Either' : kind === 'line graph' ? 'Line graph' : 'Column graph', answerDisplay: kind.includes('or') ? 'Either works: a line graph shows the change, a column graph compares months' : `${kind[0].toUpperCase() + kind.slice(1)}, because ${kind === 'line graph' ? 'it shows change over time' : 'the data is in separate categories'}`, worked: kind === 'line graph' ? 'The data changes over time, so a line graph' : kind === 'column graph' ? 'The data is in categories, so a column graph' : 'It is over time and by month, so either' }; },
    ],
});

// ─── Interpreting displays (Stages 2 and 3) ──────────────────────────────────
const interpret = onlyRank([2, 3], {
    Easy: [
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `How many ${d.unit} were asked in this survey?`, answer: String(d.total), diagram: numTable(d), worked: `$${d.vals.join(' + ')} = ${d.total}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `Which ${d.ctx.thing} is the most popular?`, answer: d.most, diagram: numTable(d), worked: `${d.most} has the largest number, $${d.at(d.most)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d); return { clue: `Is ${a} more popular than ${b}?`, answer: d.at(a) > d.at(b) ? 'Yes' : 'No', diagram: numTable(d), worked: `${a} $${d.at(a)}$ and ${b} $${d.at(b)}$: ${d.at(a) > d.at(b) ? 'yes' : 'no'}` }; },
        (rng) => { const [thing, kind] = rc(rng, [['the number of each kind of pet in a class', 'column graph'], ['how a puppy\'s mass changes each month', 'line graph'], ['the number of goals each player scored', 'column graph'], ['the temperature every hour', 'line graph']]); return { clue: `Would a column graph or a line graph be better to show ${thing}?`, answer: kind === 'line graph' ? 'Line graph' : 'Column graph', worked: kind === 'line graph' ? 'It changes over time: a line graph' : 'It compares separate groups: a column graph' }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `What was the survey about, and what does each row of the table count?`, answer: d.ctx.title, answerDisplay: `${d.ctx.title}; each row counts the ${d.unit} who gave that answer`, diagram: { ...numTable(d), head: [d.ctx.title, `Number of ${d.unit}`] }, worked: `The heading says "${d.ctx.title}", and the numbers are ${d.unit}` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `Which ${d.ctx.thing} is the least popular, and how many ${d.unit} chose it?`, answer: `${d.least}, ${d.at(d.least)}`, diagram: numTable(d), worked: `The smallest number is ${d.least}, $${d.at(d.least)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit), e = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d || !e) return null; const c = rc(rng, d.cats), y = e.vals[d.cats.indexOf(c)]; if (y === d.at(c)) return null; return { clue: lvl.rank < 3 ? `Class A had $${d.at(c)}$ ${d.unit} choose ${c} and Class B had $${y}$. Which class had more, and by how many?` : `In a school survey, $${d.at(c)}$ Year 5 students chose ${c} and $${y}$ Year 6 students did. Which year had more, and by how many?`, answer: `${d.at(c) > y ? (lvl.rank < 3 ? 'Class A' : 'Year 5') : (lvl.rank < 3 ? 'Class B' : 'Year 6')}, ${Math.abs(d.at(c) - y)}`, worked: `$${Math.max(d.at(c), y)} - ${Math.min(d.at(c), y)} = ${Math.abs(d.at(c) - y)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d); return { clue: `How many more ${d.unit} chose ${big(d, a, b)} than ${big(d, a, b) === a ? b : a}?`, answer: String(Math.abs(d.at(a) - d.at(b))), diagram: numTable(d), worked: `$${Math.max(d.at(a), d.at(b))} - ${Math.min(d.at(a), d.at(b))} = ${Math.abs(d.at(a) - d.at(b))}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = lvl.rank < 3 ? survey(rng, s.n, s.lo, s.hi, 1, s.unit) : survey(rng, 4, 2, 12, 2, s.unit); if (!d) return null; const c = rc(rng, d.cats); return { clue: lvl.rank < 3 ? `How many ${d.unit} out of the whole survey chose ${c}?` : `What fraction of the ${d.unit} chose ${c}? Give it in simplest form.`, ...(lvl.rank < 3 ? { answer: String(d.at(c)), answerDisplay: `${d.at(c)} out of ${d.total}` } : frac(d.at(c), d.total)), diagram: numTable(d), worked: `$${d.at(c)}$ out of $${d.total}$${lvl.rank < 3 ? '' : `: $\\frac{${d.at(c)}}{${d.total}} = ${frac(d.at(c), d.total).tex}$`}` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d), q = who(rng), claim = d.at(a) > d.at(b); return { clue: `${q} says "More ${d.unit} chose ${a} than ${b}." Does the table support this?`, answer: claim ? 'Yes' : 'No', diagram: numTable(d), worked: `${a} $${d.at(a)}$, ${b} $${d.at(b)}$: ${claim ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = rc(rng, d.cats); return { clue: `The table is missing the number for ${c}. $${d.total}$ ${d.unit} were asked. Find it.`, answer: String(d.at(c)), diagram: numTable(d, c), worked: `$${d.total} - (${d.cats.filter(x => x !== c).map(d.at).join(' + ')}) = ${d.at(c)}$` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `How many ${d.unit} did not choose ${d.most}?`, answer: String(d.total - d.at(d.most)), diagram: numTable(d), worked: `$${d.total} - ${d.at(d.most)} = ${d.total - d.at(d.most)}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const a = lvl.rank < 3 ? ri(rng, 12, 16) : 10 * ri(rng, 4, 6), b = a + (lvl.rank < 3 ? ri(rng, 1, 3) : 10), from = lvl.rank < 3 ? a - 2 : a - 10, p = who(rng); const ratio = Math.round((b - from) / (a - from)); return { clue: `A column graph starts its scale at $${from}$, not $0$. One column shows $${a}$ and another $${b}$. ${p} says the second is about ${ratio} times the first because it looks ${ratio} times as tall. Is that right?`, answer: 'No', answerDisplay: `No, $${b}$ is only $${b - a}$ more than $${a}$`, diagram: { type: 'data-graph', kind: 'column', essential: true, step: lvl.rank < 3 ? 1 : 5, top: b + (lvl.rank < 3 ? 1 : 5), from, yTitle: 'Number sold', points: [{ x: 'A', v: a }, { x: 'B', v: b }] }, worked: `The scale starts at $${from}$, so heights mislead: $${b} - ${a} = ${b - a}$, not ${ratio} times` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; return { clue: `This survey was of one ${s.group}. Does it show that ${d.most} is the favourite in every school in Australia? Explain.`, answer: 'No', answerDisplay: `No, one ${s.group} is too small a sample to tell`, diagram: numTable(d), worked: `Only $${d.total}$ ${d.unit} in one ${s.group} were asked, so no` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d), sum = d.at(a) + d.at(b), claim = sum > d.total - sum; return { clue: `Did ${a} and ${b} together get more votes than all the other answers?`, answer: claim ? 'Yes' : 'No', diagram: numTable(d), worked: `$${d.at(a)} + ${d.at(b)} = ${sum}$, others $${d.total - sum}$: ${claim ? 'yes' : 'no'}` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const [a, b] = two(rng, d), x = d.at(a) / d.at(b); if (!Number.isInteger(x) || x < 2) return null; return { clue: `How many times as many ${d.unit} chose ${a} as ${b}?`, answer: String(x), diagram: numTable(d), worked: `$${d.at(a)} \\div ${d.at(b)} = ${x}$` }; },
        (rng) => { const [good, bad, why] = rc(rng, [['Ask every class in the school', 'Ask only your friends', 'friends may like the same things'], ['Ask people at different times of day', 'Ask only at lunch', 'one time may give the same kind of answers'], ['Ask a mix of years', 'Ask only Year 6', 'one year group does not stand for the school']]); const [a, b] = shuffled(rng, [good, bad]); return { clue: `You want to know the school's favourite lunch. Which is the better plan: "${a}" or "${b}"? Explain.`, answer: good, answerDisplay: `"${good}", because ${why}`, worked: `"${bad}" is not fair because ${why}, so "${good}"` }; },
        (rng, lvl) => { const s = sz(lvl), d = survey(rng, s.n, s.lo, s.hi, 1, s.unit); if (!d) return null; const c = rc(rng, d.cats), k = ri(rng, 2, 4); return { clue: `A school with $${k}$ times as many ${d.unit} answers in the same way. How many would choose ${c}?`, answer: String(k * d.at(c)), diagram: numTable(d), worked: `$${k} \\times ${d.at(c)} = ${k * d.at(c)}$` }; },
    ],
});

const KINDS = { 'sort-tally': sortTally, 'picture-graph': pictureOp, 'column-graph': columnOp, 'dot-plot': dotOp, 'line-graph': lineOp, interpret };

export const genDataPrimary = primaryGenerator(KINDS);
