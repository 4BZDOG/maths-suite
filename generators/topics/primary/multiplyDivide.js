// =============================================================
// generators/topics/primary/multiplyDivide.js
// Multiplication and division for Stages 1 to 3: skip counting, equal groups and arrays (Stages 1
// and 2), facts and missing numbers, sharing and grouping up to division with remainders,
// written multiplication, decimals multiplied and divided (Stage 3) and the order of operations
// (Stage 3). The focus areas this answers: Forming groups (Stage 1) and Multiplicative relations
// (Stages 2 and 3).
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, fmt, numAnswer } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const dec = (x) => Math.round(x * 10000) / 10000;
const THINGS = [['bags', 'apples'], ['boxes', 'pencils'], ['plates', 'biscuits'], ['vases', 'flowers'], ['packets', 'stickers'], ['tables', 'children']];
const fact = (rng, lvl) => rc(rng, lvl.facts);
const factor = (rng, lvl) => ri(rng, 2, lvl.factMax);
const array = (rows, cols) => ({ type: 'array', essential: true, rows, cols });
const groups = (g, each) => ({ type: 'array', essential: true, groups: g, cols: each });
const onlyFrom = (rank, kinds) => kinds.map(k => (rng, lvl) => (lvl.rank < rank ? null : k(rng, lvl)));

// ─── Equal groups, arrays, skip counting (Stages 1 and 2) ────────────────────
const groupsOp = {
    Easy: [
        (rng, lvl) => { const s = fact(rng, lvl), start = s * ri(rng, 0, 4), seq = [0, 1, 2, 3].map(i => start + i * s); return { clue: `Skip count by $${s}$s. What comes next: $${seq.join(',\\ ')},\\ \\square$?`, answer: String(start + 4 * s), worked: `Add $${s}$ each time: $${seq[3]} + ${s} = ${start + 4 * s}$` }; },
        (rng, lvl) => { const g = ri(rng, 2, lvl.rank === 1 ? 5 : 6), e = ri(rng, 2, lvl.rank === 1 ? 5 : 6); return { clue: 'How many dots are there altogether?', answer: String(g * e), diagram: groups(g, e), worked: `$${g}$ groups of $${e}$: $${Array.from({ length: g }, () => e).join(' + ')} = ${g * e}$` }; },
        (rng, lvl) => { const r = ri(rng, 2, lvl.rank === 1 ? 4 : 6), c = ri(rng, 2, lvl.rank === 1 ? 5 : 8); return { clue: 'How many rows, how many in each row, and how many dots altogether?', answer: `${r}, ${c}, ${r * c}`, answerDisplay: `$${r}$ rows of $${c}$: $${r * c}$`, diagram: array(r, c), worked: `$${r}$ rows of $${c}$ is $${r * c}$` }; },
        (rng, lvl) => { const g = ri(rng, 2, 5), e = fact(rng, lvl), [box, item] = rc(rng, THINGS); return { clue: `There are $${g}$ ${box} with $${e}$ ${item} in each. How many ${item} are there?`, answer: String(g * e), worked: `$${Array.from({ length: g }, () => e).join(' + ')} = ${g * e}$` }; },
        (rng, lvl) => { const g = ri(rng, 2, 5), e = ri(rng, 2, lvl.rank === 1 ? 5 : 9); return { clue: `Write $${Array.from({ length: g }, () => e).join(' + ')}$ as a multiplication.`, answer: `${g} x ${e}`, answerDisplay: `$${g} \\times ${e} = ${g * e}$`, worked: `$${g}$ groups of $${e}$: $${g} \\times ${e} = ${g * e}$` }; },
        (rng, lvl) => { const s = fact(rng, lvl), k = ri(rng, 3, 10); return { clue: `Is $${s * k}$ in the count by $${s}$s, starting at $0$?`, answer: 'Yes', answerDisplay: `Yes, it is $${k}$ jumps of $${s}$`, worked: `$${k} \\times ${s} = ${s * k}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const s = fact(rng, lvl), start = s * ri(rng, 2, 8), seq = [0, 1, 2, 3, 4].map(i => start - i * s); if (seq[4] < 0) return null; return { clue: `Count back by $${s}$s: $${seq.slice(0, 4).join(',\\ ')},\\ \\square$.`, answer: String(seq[4]), worked: `Take away $${s}$ each time: $${seq[3]} - ${s} = ${seq[4]}$` }; },
        (rng, lvl) => { const r = ri(rng, 2, lvl.rank === 1 ? 4 : 6), c = ri(rng, 3, lvl.rank === 1 ? 5 : 8); if (r === c) return null; return { clue: 'Write two multiplications for this array.', answer: `${r} x ${c} = ${r * c}, ${c} x ${r} = ${r * c}`, answerDisplay: `$${r} \\times ${c} = ${r * c}$ and $${c} \\times ${r} = ${r * c}$`, diagram: array(r, c), worked: `$${r}$ rows of $${c}$, or $${c}$ columns of $${r}$: both make $${r * c}$` }; },
        (rng, lvl) => { const e = fact(rng, lvl), g = ri(rng, 3, 6), [box, item] = rc(rng, THINGS); return { clue: `$${g * e}$ ${item} are put into ${box} of $${e}$. How many ${box} are needed?`, answer: String(g), worked: `Count by $${e}$s to $${g * e}$: that is $${g}$ groups` }; },
        (rng, lvl) => { const s = fact(rng, lvl), k = ri(rng, 4, 10), n = s * k + ri(rng, 1, s - 1); if (s < 2) return null; return { clue: `Is $${n}$ in the count by $${s}$s, starting at $0$? Explain.`, answer: 'No', answerDisplay: `No, it falls between $${s * k}$ and $${s * (k + 1)}$`, worked: `$${k} \\times ${s} = ${s * k}$ and $${k + 1} \\times ${s} = ${s * (k + 1)}$` }; },
        (rng, lvl) => { const legs = rc(rng, [['bird', 2], ['dog', 4], ['spider', 8], ['three-legged stool', 3]]), n = ri(rng, 3, lvl.rank === 1 ? 5 : 9); if (lvl.rank === 1 && legs[1] === 8) return null; return { clue: `How many legs do $${n}$ ${legs[0]}s have?`, answer: String(n * legs[1]), worked: `$${n}$ lots of $${legs[1]}$: $${n} \\times ${legs[1]} = ${n * legs[1]}$` }; },
        (rng, lvl) => { const a = ri(rng, 2, lvl.rank === 1 ? 4 : 6), b = ri(rng, 2, lvl.rank === 1 ? 5 : 9); return { clue: `Draw an array to show $${a} \\times ${b}$. How many dots does it have?`, answer: String(a * b), worked: `$${a}$ rows of $${b}$: $${a * b}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const a = fact(rng, lvl), b = fact(rng, lvl); if (a === b) return null; const l = a * b / gcd(a, b); return { clue: `What is the first number after $0$ that is in both the count by $${a}$s and the count by $${b}$s?`, answer: String(l), worked: `Count by $${Math.max(a, b)}$s until you reach a number in the count by $${Math.min(a, b)}$s: $${l}$` }; },
        (rng, lvl) => { const g = ri(rng, 3, 5), e = ri(rng, 2, 5), add = ri(rng, 1, 2), [box, item] = rc(rng, THINGS); return { clue: `There are $${g}$ ${box} of $${e}$ ${item}, and $${add}$ more ${add === 1 ? `${box.replace(/(x)es$|s$/, '$1')} is` : `${box} are`} added. How many ${item} are there now?`, answer: String((g + add) * e), worked: `$${g + add}$ ${box} of $${e}$: $${(g + add) * e}$` }; },
        (rng, lvl) => { const n = rc(rng, lvl.rank === 1 ? [6, 8, 10, 12] : [12, 16, 18, 20, 24]), ways = []; for (let r = 2; r * r <= n; r++) if (n % r === 0 && r < n) ways.push(`${r} by ${n / r}`); return { clue: `List the ways to arrange $${n}$ counters in equal rows, with at least $2$ rows and $2$ in each row (a turned array counts once).`, answer: ways.join(', '), worked: `Pairs that multiply to $${n}$: ${ways.join(', ')}` }; },
        (rng, lvl) => { const r = ri(rng, 3, 5), c = ri(rng, 3, 6), gone = ri(rng, 1, c - 1); return { clue: `An array has $${r}$ rows of $${c}$. One row loses $${gone}$ counters. How many counters are left?`, answer: String(r * c - gone), worked: `$${r} \\times ${c} = ${r * c}$, and $${r * c} - ${gone} = ${r * c - gone}$` }; },
        (rng, lvl) => { const s = fact(rng, lvl), k = ri(rng, 3, 8), p = who(rng); return { clue: `${p} skip counts by $${s}$s from $0$ and stops at $${s * k}$. How many numbers did ${p} say after $0$?`, answer: String(k), worked: `$${s * k} \\div ${s} = ${k}$` }; },
        (rng, lvl) => { const e = ri(rng, 2, 5), g1 = ri(rng, 2, 5), g2 = ri(rng, 2, 5); return { clue: `One shelf has $${g1}$ rows of $${e}$ books and another has $${g2}$ rows of $${e}$ books. How many books are there altogether?`, answer: String((g1 + g2) * e), worked: `$${g1} \\times ${e} + ${g2} \\times ${e} = ${g1 * e} + ${g2 * e} = ${(g1 + g2) * e}$` }; },
    ],
};
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
for (const d of Object.keys(groupsOp)) groupsOp[d] = groupsOp[d].map(k => (rng, lvl) => (lvl.rank > 2 ? null : k(rng, lvl)));

// ─── Facts and missing numbers (Stages 2 and 3) ──────────────────────────────
const facts = {
    Easy: [
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `What is $${a} \\times ${b}$?`, answer: String(a * b), worked: `$${a} \\times ${b} = ${a * b}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `What is $${a * b} \\div ${a}$?`, answer: String(b), worked: `$${a} \\times ${b} = ${a * b}$, so $${a * b} \\div ${a} = ${b}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Find the missing number: $${a} \\times \\square = ${a * b}$.`, answer: String(b), worked: `$${a * b} \\div ${a} = ${b}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Write the two division facts that go with $${a} \\times ${b} = ${a * b}$.`, answer: `${a * b} / ${a} = ${b}, ${a * b} / ${b} = ${a}`, answerDisplay: `$${a * b} \\div ${a} = ${b}$, $${a * b} \\div ${b} = ${a}$`, worked: `Share the product by either factor to get the other` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Double $${a} \\times ${b}$ to find $${a} \\times ${2 * b}$.`, answer: String(2 * a * b), worked: `$${a} \\times ${b} = ${a * b}$, and double is $${2 * a * b}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Find the missing number: $\\square \\div ${a} = ${b}$.`, answer: String(a * b), worked: `$${b} \\times ${a} = ${a * b}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), c = rc(rng, [10, 100]); return { clue: `Use $${a} \\times ${b} = ${a * b}$ to find $${a} \\times ${b * c}$.`, ...numAnswer(a * b * c), worked: `$${b * c}$ is $${c}$ times $${b}$, so the answer is $${a * b} \\times ${c} = ${fmt(a * b * c)}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), n = a * b, cs = []; for (let c = 2; c <= lvl.factMax; c++) if (n % c === 0 && c !== a && c !== b && n / c >= 2) cs.push(c); if (!cs.length) return null; const c = rc(rng, cs); return { clue: `Find the missing number: $${a} \\times ${b} = ${c} \\times \\square$.`, answer: String(n / c), worked: `$${a} \\times ${b} = ${n}$, and $${n} \\div ${c} = ${n / c}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), c = ri(rng, 2, 5); return { clue: `Find the missing number: $${a} \\times ${b} \\times ${c} = \\square$.`, ...numAnswer(a * b * c), worked: `$${a} \\times ${b} = ${a * b}$, and $${a * b} \\times ${c} = ${a * b * c}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), n = a * b; if (a === b) return null; const odd = [a + 1, a + 2, b + 1, b + 2].find(x => n % x !== 0); return { clue: `$${n}$ is a multiple of which of these numbers: $${Math.min(a, b)}$, $${odd}$, $${Math.max(a, b)}$?`, answer: `${Math.min(a, b)}, ${Math.max(a, b)}`, answerDisplay: `$${Math.min(a, b)}$ and $${Math.max(a, b)}$`, worked: `$${a} \\times ${b} = ${n}$, and $${n}$ does not divide exactly by $${odd}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Use a known fact: if $${a} \\times ${b} = ${a * b}$, what is $${a} \\times ${b + 1}$?`, answer: String(a * (b + 1)), worked: `One more lot of $${a}$: $${a * b} + ${a} = ${a * (b + 1)}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Find the missing number: $${a * b} \\div \\square = ${b}$.`, answer: String(a), worked: `$${b} \\times ${a} = ${a * b}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), c = fact(rng, lvl); if ((a * b) % c || (a * b) / c < 2 || c === a || c === b) return null; return { clue: `Find the missing number: $${a} \\times ${b} = ${(a * b) / c} \\times \\square$.`, answer: String(c), worked: `$${a * b} \\div ${(a * b) / c} = ${c}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), c = ri(rng, 2, 4); return { clue: `Find the missing number: $${a * b * c} \\div ${c} = ${a} \\times \\square$.`, answer: String(b), worked: `$${a * b * c} \\div ${c} = ${a * b}$, and $${a * b} \\div ${a} = ${b}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), p = who(rng); return { clue: `${p} says $${a} \\times ${b} = ${a * b + a}$. Show how to check this with division, and give the right answer.`, answer: String(a * b), answerDisplay: `$${a * b}$`, worked: `$${a * b + a} \\div ${a} = ${b + 1}$, not $${b}$, so the answer is $${a * b}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl); return { clue: `Use $${a} \\times ${b} = ${a * b}$ to find $${a * b * 10} \\div ${a}$.`, answer: String(b * 10), worked: `$${a * b * 10}$ is $10$ times $${a * b}$, so the answer is $${b} \\times 10 = ${b * 10}$` }; },
        (rng, lvl) => { const a = fact(rng, lvl), b = factor(rng, lvl), c = factor(rng, lvl); return { clue: `Find the missing number: $${a} \\times ${b} + ${a} \\times ${c} = ${a} \\times \\square$.`, answer: String(b + c), worked: `$${b}$ lots of $${a}$ and $${c}$ more lots make $${b + c}$ lots of $${a}$` }; },
        (rng, lvl) => { const a = lvl.rank >= 3 ? ri(rng, 13, 29) : fact(rng, lvl), b = lvl.rank >= 3 ? ri(rng, 12, 25) : factor(rng, lvl); return { clue: `Use $${a} \\times ${b}$ to work out $${a} \\times ${b - 1}$.`, answer: String(a * (b - 1)), worked: `$${a * b} - ${a} = ${a * (b - 1)}$` }; },
    ],
};
for (const d of Object.keys(facts)) facts[d] = onlyFrom(2, facts[d]);

// ─── Sharing, grouping and division with remainders ──────────────────────────
const divide = {
    Easy: [
        (rng, lvl) => { const g = ri(rng, 2, lvl.rank === 1 ? 5 : 9), e = ri(rng, 2, lvl.rank === 1 ? 5 : 9), [box, item] = rc(rng, THINGS); return { clue: `Share $${g * e}$ ${item} equally between $${g}$ ${box}. How many go in each?`, answer: String(e), worked: `$${g * e} \\div ${g} = ${e}$` }; },
        (rng, lvl) => { const e = ri(rng, 2, lvl.rank === 1 ? 5 : 9), g = ri(rng, 2, lvl.rank === 1 ? 5 : 9); return { clue: `How many groups of $${e}$ can be made from $${g * e}$?`, answer: String(g), worked: `$${g * e} \\div ${e} = ${g}$` }; },
        (rng, lvl) => { const g = ri(rng, 2, 4), e = ri(rng, 2, 5); return { clue: `The dots are shared into $${g}$ equal groups. How many are in each group?`, answer: String(e), diagram: groups(g, e), worked: `$${g * e}$ shared into $${g}$ groups: $${e}$ each` }; },
        (rng, lvl) => { const d = lvl.rank === 1 ? 2 : fact(rng, lvl), q = ri(rng, 2, lvl.rank === 1 ? 10 : 9), r = lvl.rank === 1 ? 0 : ri(rng, 1, d - 1); if (d < 2 || (lvl.rank > 1 && !r)) return null; return { clue: lvl.rank === 1 ? `What is half of $${d * q}$?` : `Divide $${d * q + r}$ by $${d}$. Give the remainder.`, answer: lvl.rank === 1 ? String(q) : `${q} r ${r}`, answerDisplay: lvl.rank === 1 ? undefined : `$${q}$ remainder $${r}$`, worked: lvl.rank === 1 ? `Share $${d * q}$ into $2$ equal groups: $${q}$` : `$${d} \\times ${q} = ${d * q}$, and $${d * q + r} - ${d * q} = ${r}$ left over` }; },
        (rng, lvl) => { const d = lvl.rank === 1 ? rc(rng, [2, 5, 10]) : fact(rng, lvl), q = ri(rng, 2, 10); return { clue: `What is $${d * q} \\div ${d}$?`, answer: String(q), worked: `$${d} \\times ${q} = ${d * q}$` }; },
        (rng, lvl) => { const n = lvl.rank === 1 ? 2 * ri(rng, 3, 10) : ri(rng, 20, 99), half = n / 2; if (!Number.isInteger(half)) return null; return { clue: `${who(rng)} and a friend share $${n}$ marbles equally. How many does each get?`, answer: String(half), worked: `$${n} \\div 2 = ${half}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const d = lvl.rank === 1 ? rc(rng, [2, 5, 10]) : fact(rng, lvl), q = ri(rng, 2, lvl.rank === 1 ? 5 : 9), r = ri(rng, 1, d - 1); if (lvl.rank === 1 && d === 10) return null; const [box, item] = rc(rng, THINGS); return { clue: `$${d * q + r}$ ${item} are shared equally between $${d}$ ${box}. How many go in each, and how many are left over?`, answer: `${q}, ${r}`, answerDisplay: `$${q}$ each, $${r}$ left over`, worked: `$${d} \\times ${q} = ${d * q}$, so $${q}$ each and $${r}$ left over` }; },
        (rng, lvl) => { const d = lvl.rank === 1 ? rc(rng, [2, 5]) : fact(rng, lvl), q = ri(rng, 3, 9), r = ri(rng, 1, d - 1); const cap = rc(rng, [['cars', 'people'], ['boats', 'children'], ['tables', 'guests']]); return { clue: `Each of the ${cap[0]} holds $${d}$ ${cap[1]}. How many ${cap[0]} are needed for $${d * q + r}$ ${cap[1]}?`, answer: String(q + 1), worked: `$${d * q + r} \\div ${d} = ${q}$ remainder $${r}$, so one more is needed for the $${r}$ left: $${q + 1}$` }; },
        (rng, lvl) => { if (lvl.rank === 1) return null; const d = ri(rng, 2, lvl.divisorMax), q = ri(rng, 11, lvl.rank === 2 ? 30 : 300); return { clue: `What is $${fmt(d * q)} \\div ${d}$?`, ...numAnswer(q), worked: `Split $${fmt(d * q)}$: $${fmt(d * (q - (q % 10)))} \\div ${d} = ${q - (q % 10)}$ and $${d * (q % 10)} \\div ${d} = ${q % 10}$, so $${q}$` }; },
        (rng, lvl) => { const g = ri(rng, 2, 5), e = ri(rng, 2, 6), extra = ri(rng, 1, g - 1 || 1); if (extra >= g) return null; return { clue: `$${g * e + extra}$ counters are put into groups of $${g}$. How many full groups are there, and how many counters are left?`, answer: `${e}, ${extra}`, answerDisplay: `$${e}$ groups, $${extra}$ left`, worked: `$${e} \\times ${g} = ${g * e}$, and $${extra}$ more` }; },
        (rng, lvl) => { const d = lvl.rank === 1 ? 2 : fact(rng, lvl), q = ri(rng, 3, lvl.rank === 1 ? 10 : 12), n = d * q; return { clue: `Is $${n}$ shared equally between $${d}$ with none left over? How many each?`, answer: String(q), answerDisplay: `Yes, $${q}$ each`, worked: `$${d} \\times ${q} = ${n}$` }; },
        (rng, lvl) => { const per = lvl.rank === 1 ? rc(rng, [2, 5, 10]) : rc(rng, [3, 4, 6, 8]), packs = ri(rng, 3, 8); return { clue: `Pencils come in packs of $${per}$. How many packs give exactly $${per * packs}$ pencils?`, answer: String(packs), worked: `$${per * packs} \\div ${per} = ${packs}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const d = lvl.rank === 1 ? rc(rng, [2, 5]) : fact(rng, lvl), q = ri(rng, 3, 9), r = ri(rng, 1, d - 1); return { clue: `${who(rng)} has $${d * q + r}$ cards and wants to share them equally between $${d}$ friends. How many more cards are needed so none are left over?`, answer: String(d - r), worked: `$${d * q + r} \\div ${d} = ${q}$ remainder $${r}$; $${d - r}$ more makes $${d * (q + 1)}$` }; },
        (rng, lvl) => { if (lvl.rank === 1) return null; const d = ri(rng, 3, lvl.divisorMax), q = ri(rng, lvl.rank === 2 ? 12 : 120, lvl.rank === 2 ? 40 : 999), r = ri(rng, 1, d - 1); return { clue: `Divide $${fmt(d * q + r)}$ by $${d}$. Give the remainder.`, answer: `${q} r ${r}`, answerDisplay: `$${fmt(q)}$ remainder $${r}$`, worked: `$${d} \\times ${fmt(q)} = ${fmt(d * q)}$, and $${fmt(d * q + r)} - ${fmt(d * q)} = ${r}$` }; },
        (rng, lvl) => { const d = lvl.rank === 1 ? 5 : fact(rng, lvl), q = ri(rng, 3, 9), r = ri(rng, 1, d - 1); return { clue: `I am a number between $${d * q}$ and $${d * (q + 1)}$. When I am shared between $${d}$, $${r}$ ${r === 1 ? 'is' : 'are'} left over. What number am I?`, answer: String(d * q + r), worked: `$${d * q} + ${r} = ${d * q + r}$` }; },
        (rng, lvl) => { const n = rc(rng, lvl.rank === 1 ? [12, 18, 20] : [24, 36, 48, 60]), opts = []; for (let k = 2; k <= Math.min(10, n / 2); k++) if (n % k === 0) opts.push(k); return { clue: `$${n}$ children make equal teams with no one left out. List all the team sizes from $2$ to $10$ that work.`, answer: opts.join(', '), worked: `Sizes that divide $${n}$ exactly: ${opts.join(', ')}` }; },
        (rng, lvl) => { const d = lvl.rank === 1 ? 2 : fact(rng, lvl), q = ri(rng, 4, 10); const p = who(rng); return { clue: `${p} shares some strawberries equally between $${d}$ bowls and puts $${q}$ in each. How many strawberries were there?`, answer: String(d * q), worked: `$${d} \\times ${q} = ${d * q}$` }; },
        (rng, lvl) => { const d1 = lvl.rank === 1 ? 2 : fact(rng, lvl), d2 = lvl.rank === 1 ? 5 : fact(rng, lvl); if (d1 === d2) return null; const l = (d1 * d2) / gcd(d1, d2); return { clue: `What is the smallest number of lollies that can be shared equally between $${d1}$ children or between $${d2}$ children with none left over?`, answer: String(l), worked: `The first number in both the count by $${d1}$s and the count by $${d2}$s: $${l}$` }; },
    ],
};

// ─── Written multiplication (Stages 2 and 3) ─────────────────────────────────
function splitWorked(a, b) {
    const tens = b - (b % 10), ones = b % 10;
    if (!ones) return `$${a} \\times ${b / 10} = ${fmt(a * (b / 10))}$, so $${a} \\times ${b} = ${fmt(a * b)}$`;
    return `$${a} \\times ${b} = ${a} \\times ${tens} + ${a} \\times ${ones} = ${fmt(a * tens)} + ${fmt(a * ones)} = ${fmt(a * b)}$`;
}
function areaWorked(a, b) {
    const parts = String(a).split('').reverse().map((d, i) => Number(d) * 10 ** i).filter(Boolean).reverse();
    if (parts.length < 2) return `$${fmt(a)} \\times ${b} = ${fmt(a * b)}$`;
    return `$${fmt(a)} \\times ${b} = ${parts.map(p => `${fmt(p)} \\times ${b}`).join(' + ')} = ${parts.map(p => fmt(p * b)).join(' + ')} = ${fmt(a * b)}$`;
}
const multiply = {
    Easy: [
        (rng, lvl) => { const a = ri(rng, 12, lvl.rank === 2 ? 49 : 99), b = ri(rng, 2, lvl.rank === 2 ? 5 : 9); return { clue: `Multiply: $${a} \\times ${b}$.`, ...numAnswer(a * b), worked: areaWorked(a, b) }; },
        (rng, lvl) => { const a = 10 * ri(rng, 2, 9), b = ri(rng, 2, 9); return { clue: `What is $${a} \\times ${b}$?`, ...numAnswer(a * b), worked: `$${a / 10} \\times ${b} = ${(a / 10) * b}$, so $${a} \\times ${b} = ${a * b}$` }; },
        (rng, lvl) => { const a = ri(rng, 11, 39), b = ri(rng, 2, 5); if (a % 10 === 0) return null; return { clue: `Split $${a}$ into tens and ones to work out $${a} \\times ${b}$.`, ...numAnswer(a * b), worked: areaWorked(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 12, 60), b = ri(rng, 2, 6), [box, item] = rc(rng, THINGS); return { clue: `There are $${b}$ ${box} with $${a}$ ${item} in each. How many ${item} altogether?`, ...numAnswer(a * b), worked: areaWorked(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 12, 45); return { clue: `Double $${a}$, then double again. What is $${a} \\times 4$?`, ...numAnswer(4 * a), worked: `$${a} \\times 2 = ${2 * a}$, and $${2 * a} \\times 2 = ${4 * a}$` }; },
        (rng, lvl) => { const a = ri(rng, 12, 99), b = rc(rng, [10, 100]); return { clue: `What is $${a} \\times ${b}$?`, ...numAnswer(a * b), worked: `Each digit moves ${b === 10 ? 'one place' : 'two places'} to the left: $${fmt(a * b)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const a = ri(rng, 105, lvl.rank === 2 ? 399 : 999), b = ri(rng, 2, lvl.rank === 2 ? 5 : 9); return { clue: `Multiply: $${a} \\times ${b}$.`, ...numAnswer(a * b), worked: areaWorked(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 12, 99), b = rc(rng, [9, 11, 19, 21]); return { clue: `Work out $${a} \\times ${b}$ using a nearby multiple of ten.`, ...numAnswer(a * b), worked: `$${a} \\times ${Math.round(b / 10) * 10} = ${fmt(a * Math.round(b / 10) * 10)}$, then ${b % 10 === 9 ? 'take away' : 'add'} $${a}$: $${fmt(a * b)}$` }; },
        (rng, lvl) => { const a = ri(rng, 13, 49), b = ri(rng, 12, lvl.rank === 2 ? 15 : 49); if ((lvl.rank === 2 && b > 12) || b % 10 === 0) return null; return { clue: `Partition $${b}$ into tens and ones to find $${a} \\times ${b}$.`, ...numAnswer(a * b), worked: splitWorked(a, b) }; },
        (rng, lvl) => { const c = 5 * ri(rng, 30, 300), n = ri(rng, 3, 8); return { clue: `One ticket costs $\\$${(c / 100).toFixed(2)}$. What do $${n}$ tickets cost?`, answer: String((c * n) / 100), answerDisplay: `$${((c * n) / 100).toFixed(2)}`, worked: `$${n} \\times \\$${(c / 100).toFixed(2)} = \\$${((c * n) / 100).toFixed(2)}$` }; },
        (rng, lvl) => { const a = ri(rng, 15, 60), b = 2 * ri(rng, 2, 6); return { clue: `Use halving and doubling: $${a} \\times ${b} = ${2 * a} \\times ${b / 2}$. What is the answer?`, ...numAnswer(a * b), worked: `$${2 * a} \\times ${b / 2} = ${fmt(a * b)}$` }; },
        (rng, lvl) => { const a = ri(rng, 21, 99), b = ri(rng, 3, 9), e = Math.round(a / 10) * 10 * b; return { clue: `Estimate $${a} \\times ${b}$ by rounding, then find the exact answer.`, ...numAnswer(a * b), answerDisplay: `About $${fmt(e)}$; exactly $${fmt(a * b)}$`, worked: `$${Math.round(a / 10) * 10} \\times ${b} = ${fmt(e)}$. ${areaWorked(a, b)}` }; },
    ],
    Hard: [
        (rng, lvl) => { const a = ri(rng, 1000, lvl.rank === 2 ? 2999 : 9999), b = ri(rng, 3, lvl.rank === 2 ? 5 : 9); return { clue: `Multiply: $${fmt(a)} \\times ${b}$.`, ...numAnswer(a * b), worked: areaWorked(a, b) }; },
        (rng, lvl) => { if (lvl.rank < 3) return null; const a = ri(rng, 105, 999), b = ri(rng, 12, 49); return { clue: `Multiply: $${a} \\times ${b}$.`, ...numAnswer(a * b), worked: splitWorked(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 12, 40), b = ri(rng, 3, 9), c = ri(rng, 2, 5); return { clue: `A school orders $${c}$ boxes, each with $${b}$ packs of $${a}$ pens. How many pens is that?`, ...numAnswer(a * b * c), worked: `$${a} \\times ${b} = ${a * b}$ pens a box, and $${a * b} \\times ${c} = ${fmt(a * b * c)}$` }; },
        (rng, lvl) => { const a = ri(rng, 12, 99), b = ri(rng, 3, 9), wrong = a * b + (a * b > 200 ? 100 * rc(rng, [1, -1]) : 100); const p = who(rng), t = Math.round(a / 10) * 10; return { clue: `${p} says $${a} \\times ${b} = ${fmt(wrong)}$. Is that right? Explain with an estimate.`, ...numAnswer(a * b), answerDisplay: `No, $${fmt(a * b)}$`, worked: `Estimate: $${t} \\times ${b} = ${fmt(t * b)}$, and $${fmt(wrong)}$ is too far from it. ${areaWorked(a, b)}` }; },
        (rng, lvl) => { const n = ri(rng, 3, 9), p = 5 * ri(rng, 60, 400), have = Math.round((n * p) / 1000) * 1000 || 1000, diff = have - n * p; if (!diff) return null; return { clue: `$${n}$ books cost $\\$${(p / 100).toFixed(2)}$ each. Is $\\$${(have / 100).toFixed(2)}$ enough? How much is left over or still needed?`, answer: String(Math.abs(diff) / 100), answerDisplay: diff > 0 ? `Yes, $${(diff / 100).toFixed(2)} left` : `No, $${(-diff / 100).toFixed(2)} short`, worked: `$${n} \\times \\$${(p / 100).toFixed(2)} = \\$${((n * p) / 100).toFixed(2)}$, and the gap is $\\$${(Math.abs(diff) / 100).toFixed(2)}$` }; },
        (rng, lvl) => { const a = ri(rng, 12, 30), b = ri(rng, 12, 30); return { clue: `A rectangle of tiles is $${a}$ tiles long and $${b}$ tiles wide. How many tiles is that?`, ...numAnswer(a * b), worked: splitWorked(a, b) }; },
    ],
};
for (const d of Object.keys(multiply)) multiply[d] = onlyFrom(2, multiply[d]);

// ─── Decimals multiplied and divided (Stage 3) ───────────────────────────────
const d2 = (rng, lo, hi) => dec(ri(rng, lo * 100, hi * 100) / 100);
const decimalsX = {
    Easy: [
        (rng) => { const a = d2(rng, 0.1, 9.9), k = rc(rng, [10, 100, 1000]); return { clue: `What is $${a} \\times ${fmt(k)}$?`, answer: String(dec(a * k)), worked: `Each digit moves ${k === 10 ? 'one place' : k === 100 ? 'two places' : 'three places'} to the left: $${fmt(dec(a * k))}$` }; },
        (rng) => { const a = ri(rng, 3, 999), k = rc(rng, [10, 100, 1000]); return { clue: `What is $${a} \\div ${fmt(k)}$?`, answer: String(dec(a / k)), worked: `Each digit moves ${k === 10 ? 'one place' : k === 100 ? 'two places' : 'three places'} to the right: $${dec(a / k)}$` }; },
        (rng) => { const a = dec(ri(rng, 11, 99) / 10), b = ri(rng, 2, 9); return { clue: `Multiply: $${a} \\times ${b}$.`, answer: String(dec(a * b)), worked: `$${Math.round(a * 10)} \\times ${b} = ${Math.round(a * 10) * b}$, and divide by $10$: $${dec(a * b)}$` }; },
        (rng) => { const a = d2(rng, 1, 9), k = rc(rng, [10, 100]); return { clue: `Find the missing number: $${a} \\times \\square = ${fmt(dec(a * k))}$.`, answer: String(k), worked: `The digits moved ${k === 10 ? 'one place' : 'two places'} to the left, so it is $\\times ${k}$` }; },
        (rng) => { const c = rc(rng, [1.5, 2.25, 3.4, 0.75, 4.2]), n = ri(rng, 2, 6); return { clue: `A drink bottle holds $${c}$ L. How much do $${n}$ bottles hold?`, answer: String(dec(c * n)), answerDisplay: `${dec(c * n)} L`, worked: `$${c} \\times ${n} = ${dec(c * n)}$` }; },
        (rng) => { const m = ri(rng, 120, 9800); return { clue: `Write $${fmt(m)}$ grams in kilograms ($1$ kg $= 1\\,000$ g).`, answer: String(dec(m / 1000)), answerDisplay: `${dec(m / 1000)} kg`, worked: `$${fmt(m)} \\div 1\\,000 = ${dec(m / 1000)}$` }; },
    ],
    Medium: [
        (rng) => { const a = d2(rng, 1, 9), b = ri(rng, 3, 9); return { clue: `Multiply: $${a} \\times ${b}$.`, answer: String(dec(a * b)), worked: `$${Math.round(a * 100)} \\times ${b} = ${fmt(Math.round(a * 100) * b)}$, and divide by $100$: $${dec(a * b)}$` }; },
        (rng) => { const a = d2(rng, 0.01, 0.99), k = rc(rng, [100, 1000]); return { clue: `What is $${a} \\times ${fmt(k)}$?`, answer: String(dec(a * k)), worked: `$${a} \\times ${fmt(k)} = ${fmt(dec(a * k))}$` }; },
        (rng) => { const a = dec(ri(rng, 12, 980) / 10), k = rc(rng, [100, 1000]); return { clue: `What is $${a} \\div ${fmt(k)}$?`, answer: String(dec(a / k)), worked: `Move each digit ${k === 100 ? 'two' : 'three'} places to the right: $${dec(a / k)}$` }; },
        (rng) => { const c = 5 * ri(rng, 30, 400), n = ri(rng, 3, 9); return { clue: `One metre of rope costs $\\$${(c / 100).toFixed(2)}$. What do $${n}$ metres cost?`, answer: String((c * n) / 100), answerDisplay: `$${((c * n) / 100).toFixed(2)}`, worked: `$${n} \\times \\$${(c / 100).toFixed(2)} = \\$${((c * n) / 100).toFixed(2)}$` }; },
        (rng) => { const a = d2(rng, 1, 9), b = ri(rng, 2, 9), e = Math.round(a) * b; return { clue: `Estimate $${a} \\times ${b}$ by rounding, then find the exact answer.`, answer: String(dec(a * b)), answerDisplay: `About ${e}; exactly ${dec(a * b)}`, worked: `$${Math.round(a)} \\times ${b} = ${e}$, and $${a} \\times ${b} = ${dec(a * b)}$` }; },
        (rng) => { const km = dec(ri(rng, 12, 95) / 10), days = ri(rng, 3, 7); return { clue: `${who(rng)} runs $${km}$ km a day for $${days}$ days. How far is that?`, answer: String(dec(km * days)), answerDisplay: `${dec(km * days)} km`, worked: `$${km} \\times ${days} = ${dec(km * days)}$` }; },
    ],
    Hard: [
        (rng) => { const a = d2(rng, 10, 99), b = ri(rng, 3, 9); return { clue: `Multiply: $${a} \\times ${b}$.`, answer: String(dec(a * b)), worked: `$${fmt(Math.round(a * 100))} \\times ${b} = ${fmt(Math.round(a * 100) * b)}$, and divide by $100$: $${dec(a * b)}$` }; },
        (rng) => { const a = d2(rng, 1, 9), p = who(rng); if (Math.round(a * 100) % 10 === 0) return null; return { clue: `${p} says $${a} \\times 10 = ${a}0$. Is that right? Explain.`, answer: String(dec(a * 10)), answerDisplay: `No, $${dec(a * 10)}$`, worked: `Multiplying by $10$ moves each digit one place to the left; it does not just add a zero: $${dec(a * 10)}$` }; },
        (rng) => { const a = d2(rng, 1, 5), b = ri(rng, 3, 8), c = d2(rng, 1, 5); return { clue: `Work out $${a} \\times ${b} + ${c}$.`, answer: String(dec(a * b + c)), worked: `$${a} \\times ${b} = ${dec(a * b)}$, and $${dec(a * b)} + ${c} = ${dec(a * b + c)}$` }; },
        (rng) => { const c = 5 * ri(rng, 40, 300), n = ri(rng, 4, 9), pay = Math.ceil((c * n) / 1000) * 1000; return { clue: `$${n}$ notebooks cost $\\$${(c / 100).toFixed(2)}$ each. You pay with $\\$${(pay / 100).toFixed(2)}$. How much change do you get?`, answer: String((pay - c * n) / 100), answerDisplay: `$${((pay - c * n) / 100).toFixed(2)}`, worked: `$${n} \\times \\$${(c / 100).toFixed(2)} = \\$${((c * n) / 100).toFixed(2)}$, and the change is $\\$${((pay - c * n) / 100).toFixed(2)}$` }; },
        (rng) => { const a = dec(ri(rng, 101, 999) / 100), k = rc(rng, [10, 100, 1000]); return { clue: `Find the missing number: $\\square \\div ${fmt(k)} = ${dec(a / k)}$.`, answer: String(a), worked: `$${dec(a / k)} \\times ${fmt(k)} = ${a}$` }; },
        (rng) => { const mass = rc(rng, [0.25, 0.4, 1.25, 0.75]), n = ri(rng, 4, 12); return { clue: `A bag of rice is $${mass}$ kg. How many kilograms are in $${n}$ bags, and how many grams is that?`, answer: String(dec(mass * n)), answerDisplay: `${dec(mass * n)} kg, ${fmt(dec(mass * n * 1000)).replace(/\\,/g, ' ')} g`, worked: `$${mass} \\times ${n} = ${dec(mass * n)}$ kg $= ${fmt(dec(mass * n * 1000))}$ g` }; },
    ],
};
for (const d of Object.keys(decimalsX)) decimalsX[d] = onlyFrom(3, decimalsX[d]);

// ─── Order of operations (Stage 3) ───────────────────────────────────────────
const orderOps = {
    Easy: [
        (rng) => { const a = ri(rng, 2, 20), b = ri(rng, 2, 9), c = ri(rng, 2, 9); return { clue: `Work out $${a} + ${b} \\times ${c}$.`, answer: String(a + b * c), worked: `Multiply first: $${b} \\times ${c} = ${b * c}$, then $${a} + ${b * c} = ${a + b * c}$` }; },
        (rng) => { const b = ri(rng, 2, 9), c = ri(rng, 2, 9), a = ri(rng, b * c + 1, b * c + 30); return { clue: `Work out $${a} - ${b} \\times ${c}$.`, answer: String(a - b * c), worked: `Multiply first: $${b * c}$, then $${a} - ${b * c} = ${a - b * c}$` }; },
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9); return { clue: `Work out $(${a} + ${b}) \\times ${c}$.`, answer: String((a + b) * c), worked: `Brackets first: $${a + b}$, then $${a + b} \\times ${c} = ${(a + b) * c}$` }; },
        (rng) => { const c = ri(rng, 2, 9), q = ri(rng, 2, 9), a = ri(rng, 2, 30); return { clue: `Work out $${a} + ${c * q} \\div ${c}$.`, answer: String(a + q), worked: `Divide first: $${c * q} \\div ${c} = ${q}$, then $${a} + ${q} = ${a + q}$` }; },
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), d = ri(rng, 2, 9); return { clue: `Work out $${a} \\times ${b} + ${c} \\times ${d}$.`, answer: String(a * b + c * d), worked: `$${a * b} + ${c * d} = ${a * b + c * d}$` }; },
        (rng) => { const a = ri(rng, 10, 40), b = ri(rng, 2, 9), c = ri(rng, 2, 9); if (b + c >= a) return null; return { clue: `Work out $${a} - (${b} + ${c})$.`, answer: String(a - b - c), worked: `Brackets first: $${b + c}$, then $${a} - ${b + c} = ${a - b - c}$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), p = who(rng); return { clue: `${p} says $${a} + ${b} \\times ${c} = ${(a + b) * c}$. Is that right? Explain.`, answer: String(a + b * c), answerDisplay: `No, $${a + b * c}$`, worked: `Multiplication comes before addition: $${a} + ${b * c} = ${a + b * c}$` }; },
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), d = ri(rng, 2, 9); return { clue: `Work out $(${a} + ${b}) \\times (${c} + ${d})$.`, answer: String((a + b) * (c + d)), worked: `$${a + b} \\times ${c + d} = ${(a + b) * (c + d)}$` }; },
        (rng) => { const c = ri(rng, 2, 9), q = ri(rng, 2, 9), a = ri(rng, 2, 9), b = ri(rng, 2, 9); return { clue: `Work out $${c * q} \\div ${c} + ${a} \\times ${b}$.`, answer: String(q + a * b), worked: `$${q} + ${a * b} = ${q + a * b}$` }; },
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), t = a + b * c; return { clue: `Add brackets to make this true: $${a} + ${b} \\times ${c} = ${(a + b) * c}$.`, answer: `(${a} + ${b}) x ${c}`, answerDisplay: `$(${a} + ${b}) \\times ${c}$`, worked: `Without brackets it is $${t}$; adding first gives $${a + b} \\times ${c} = ${(a + b) * c}$` }; },
        (rng) => { const a = ri(rng, 20, 60), b = ri(rng, 2, 6), c = ri(rng, 2, 6), d = ri(rng, 2, 9); if (b * c >= a) return null; return { clue: `Work out $${a} - ${b} \\times ${c} + ${d}$.`, answer: String(a - b * c + d), worked: `$${b} \\times ${c} = ${b * c}$; then left to right: $${a} - ${b * c} + ${d} = ${a - b * c + d}$` }; },
        (rng) => { const n = ri(rng, 3, 6), p = ri(rng, 2, 5), e = ri(rng, 3, 9); return { clue: `${who(rng)} buys $${n}$ packs of $${p}$ stickers and gets $${e}$ more free. Write one number sentence and find the total.`, answer: String(n * p + e), answerDisplay: `$${n} \\times ${p} + ${e} = ${n * p + e}$`, worked: `$${n} \\times ${p} + ${e} = ${n * p} + ${e} = ${n * p + e}$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 5), d = ri(rng, 2, 5); return { clue: `Work out $${a} \\times (${b} + ${c}) - ${d} \\times ${c}$.`, answer: String(a * (b + c) - d * c), worked: `$${a} \\times ${b + c} = ${a * (b + c)}$, $${d} \\times ${c} = ${d * c}$, and $${a * (b + c)} - ${d * c} = ${a * (b + c) - d * c}$` }; },
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9); const t = a * b + c; return { clue: `Find the missing number: $${a} \\times \\square + ${c} = ${t}$.`, answer: String(b), worked: `$${t} - ${c} = ${a * b}$, and $${a * b} \\div ${a} = ${b}$` }; },
        (rng) => { const q = ri(rng, 2, 9), c = ri(rng, 2, 9), a = ri(rng, 2, 9); return { clue: `Work out $(${c * q} + ${c * a}) \\div ${c}$.`, answer: String(q + a), worked: `$${c * q + c * a} \\div ${c} = ${q + a}$` }; },
        (rng) => { const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), d = ri(rng, 2, 9); const v1 = (a + b) * (c - d), v2 = a + b * c - d; if (c <= d) return null; return { clue: `Which is larger: $(${a} + ${b}) \\times (${c} - ${d})$ or $${a} + ${b} \\times ${c} - ${d}$?`, answer: v1 > v2 ? 'First' : v1 < v2 ? 'Second' : 'Equal', answerDisplay: `${v1 > v2 ? 'The first' : v1 < v2 ? 'The second' : 'They are equal'} ($${v1}$ and $${v2}$)`, worked: `$${a + b} \\times ${c - d} = ${v1}$ and $${a} + ${b * c} - ${d} = ${v2}$` }; },
        (rng) => { const adults = ri(rng, 2, 4), kids = ri(rng, 2, 5), pa = rc(rng, [12, 15, 18, 20]), pk = rc(rng, [6, 8, 9, 10]); return { clue: `Entry costs $\\$${pa}$ for an adult and $\\$${pk}$ for a child. Write one number sentence for $${adults}$ adults and $${kids}$ children, and find the cost.`, answer: String(adults * pa + kids * pk), answerDisplay: `$${adults} \\times ${pa} + ${kids} \\times ${pk} = ${adults * pa + kids * pk}$`, worked: `$${adults * pa} + ${kids * pk} = \\$${adults * pa + kids * pk}$` }; },
        (rng) => { const a = ri(rng, 3, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 4); const [x, y, z] = [a, b, c].sort((p, q) => p - q), best = (x + y) * z; return { clue: `Use the numbers $${a}$, $${b}$ and $${c}$ once each, with one $+$ and one $\\times$ (brackets are allowed), to make the largest total you can.`, answer: String(best), answerDisplay: `$(${x} + ${y}) \\times ${z} = ${best}$`, worked: `Add the two smaller numbers, then multiply by the largest: $(${x} + ${y}) \\times ${z} = ${x + y} \\times ${z} = ${best}$` }; },
    ],
};
for (const d of Object.keys(orderOps)) orderOps[d] = onlyFrom(3, orderOps[d]);

const KINDS = { groups: groupsOp, facts, divide, multiply, 'decimals-x': decimalsX, 'order-ops': orderOps };

export const genMultiplyDivide = primaryGenerator(KINDS);
