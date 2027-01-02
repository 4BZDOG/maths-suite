// =============================================================
// generators/topics/primary/timeMass.js
// Time and mass for Stages 1 to 3 (Non-spatial measure).
//
//   Stage 1 (MA1-NSM-01, -02): heavier and lighter on a balance, mass in informal units (cubes);
//     o'clock, half past, quarter past and quarter to; days, weeks, months and a calendar.
//   Stage 2 (MA2-NSM-01, -02): kilograms and grams on kitchen scales; time to five minutes and to the
//     minute, analog and digital, minutes later; units of time and calendars.
//   Stage 3 (MA3-NSM-01, -02): grams, kilograms and tonnes with decimals and loads; 12- and 24-hour
//     time; durations and timetables.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, shuffled, andList } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const two = (rng) => { const a = who(rng); let b = who(rng); while (b === a) b = who(rng); return [a, b]; };
const byRank = (table) => {
    const op = {};
    for (const d of ['Easy', 'Medium', 'Hard']) op[d] = Array.from({ length: Math.max(...Object.values(table).map(t => t[d].length)) }, (_, i) => i).map(i => (rng, lvl) => { const k = table[lvl.rank]?.[d]?.[i]; return k ? k(rng, lvl) : null; });
    return op;
};
const dec = (x) => Math.round(x * 1000) / 1000;
const g = (n) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,')}\\text{ g}$`;
const kgs = (n) => `$${dec(n)}\\text{ kg}$`;
/** Grams as kilograms and grams: 2350 → "2 kg 350 g", 2000 → "2 kg", 350 → "350 g". */
const kgg = (n) => (n < 1000 ? `${n} g` : n % 1000 ? `${Math.floor(n / 1000)} kg ${n % 1000} g` : `${n / 1000} kg`);
const ans = (v, unit) => ({ answer: String(dec(v)), answerDisplay: `${String(dec(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009')} ${unit}`, unit });

// ─── Mass ────────────────────────────────────────────────────────────────────
const THINGS = ['Apple', 'Ball', 'Book', 'Shoe', 'Cup', 'Toy car', 'Teddy', 'Pencil case'];
const REAL = [['a feather', 'a brick'], ['a pencil', 'a school bag'], ['a leaf', 'a watermelon'], ['a balloon', 'a bowling ball'], ['a sheet of paper', 'a dictionary'], ['a grape', 'a pineapple']];
const balance = (left, right, heavier) => ({ type: 'balance', essential: true, left, right, ...(heavier ? { heavier } : {}) });
const cubes = (n) => Array(n).fill(1);
const dial = (max, step, minor, value, unit) => ({ type: 'scale-dial', essential: true, max, step, minor, value, unit });
const UNIT_FIT = [['an apple', 'g'], ['a dog', 'kg'], ['a slice of bread', 'g'], ['a bag of potatoes', 'kg'], ['a pencil', 'g'], ['a child', 'kg'], ['a letter', 'g'], ['a bike', 'kg']];
const UNIT_FIT3 = [...UNIT_FIT, ['a truck', 't'], ['an elephant', 't'], ['a loaded ship', 't']];
const UNAME = { g: 'grams', kg: 'kilograms', t: 'tonnes' };

const massS1 = {
    Easy: [
        (rng) => { const [a, b] = shuffled(rng, THINGS), h = rc(rng, ['left', 'right']); return { clue: 'Which object is heavier?', answer: h === 'left' ? a : b, diagram: balance([a], [b], h), worked: `The heavier side goes down: the ${(h === 'left' ? a : b).toLowerCase()}` }; },
        (rng) => { const [a, b] = shuffled(rng, THINGS), h = rc(rng, ['left', 'right']); return { clue: 'Which object is lighter?', answer: h === 'left' ? b : a, diagram: balance([a], [b], h), worked: `The lighter side goes up: the ${(h === 'left' ? b : a).toLowerCase()}` }; },
        (rng) => { const t = rc(rng, THINGS), n = ri(rng, 3, 9); return { clue: `How many cubes balance the ${t.toLowerCase()}?`, answer: String(n), diagram: balance([t], cubes(n)), worked: `The pans are level with $${n}$ cubes: $${n}$` }; },
        (rng) => { const [a, b] = shuffled(rng, THINGS), level = rng() < 0.5; return { clue: `Do the ${a.toLowerCase()} and the ${b.toLowerCase()} have the same mass?`, answer: level ? 'Yes' : 'No', diagram: balance([a], [b], level ? null : rc(rng, ['left', 'right'])), worked: level ? 'The balance is level: yes' : 'The balance tips to one side: no' }; },
        (rng) => { const [l, h] = rc(rng, REAL), [x, y] = shuffled(rng, [l, h]); return { clue: `Which is heavier: ${x} or ${y}?`, answer: h, worked: `${h[0].toUpperCase() + h.slice(1)} is heavier than ${l}` }; },
        (rng) => { const t = rc(rng, THINGS), n = ri(rng, 2, 6), m = n + ri(rng, 1, 3); return { clue: `The ${t.toLowerCase()} is on one side and $${n}$ cubes on the other. The ${t.toLowerCase()} goes down. Is it heavier or lighter than $${n}$ cubes?`, answer: 'Heavier', diagram: balance([t], cubes(n), 'left'), worked: `The side that goes down is heavier: heavier (about $${m}$ cubes or more)` }; },
    ],
    Medium: [
        (rng) => { const [a, b] = shuffled(rng, THINGS), x = ri(rng, 3, 9), y = ri(rng, 3, 9); if (x === y) return null; return { clue: `The ${a.toLowerCase()} balances $${x}$ cubes and the ${b.toLowerCase()} balances $${y}$ cubes. Which is heavier, and by how many cubes?`, answer: `${x > y ? a : b}, ${Math.abs(x - y)}`, worked: `$${Math.max(x, y)} - ${Math.min(x, y)} = ${Math.abs(x - y)}$ cubes` }; },
        (rng) => { const t = rc(rng, THINGS), n = ri(rng, 2, 5); return { clue: `One ${t.toLowerCase()} balances $${n}$ cubes. How many cubes balance $2$ of them?`, answer: String(2 * n), diagram: balance([t], cubes(n)), worked: `$${n} + ${n} = ${2 * n}$ cubes` }; },
        (rng) => { const t = rc(rng, THINGS), k = ri(rng, 1, 3), n = ri(rng, k + 2, 9); return { clue: `The balance is level. How many cubes is the ${t.toLowerCase()} worth?`, answer: String(n - k), diagram: balance([t, ...cubes(k)], cubes(n)), worked: `$${n} - ${k} = ${n - k}$ cubes` }; },
        (rng) => { const ts = shuffled(rng, THINGS).slice(0, 3), ns = [ri(rng, 2, 4), ri(rng, 5, 7), ri(rng, 8, 10)]; const list = shuffled(rng, [0, 1, 2]); return { clue: `${list.map(i => `The ${ts[i].toLowerCase()} balances $${ns[i]}$ cubes`).join('. ')}. Order them from lightest to heaviest.`, answer: ts.join(', '), worked: `$${ns.join(' < ')}$: ${ts.join(', ')}` }; },
        (rng) => { const n = 2 * ri(rng, 3, 8); return { clue: `A bag of apples balances $${n}$ cubes. Half of the apples are taken out. About how many cubes balance the bag now?`, answer: String(n / 2), worked: `Half of $${n}$ is $${n / 2}$` }; },
        (rng) => { const [p, q] = two(rng), [u1, u2] = rc(rng, [['pegs', 'cubes'], ['marbles', 'blocks']]), a = ri(rng, 12, 20), b = ri(rng, 4, 8); return { clue: `${p} weighs a book with ${u1} and needs $${a}$. ${q} weighs the same book with ${u2} and needs $${b}$. Which is heavier: one of the ${u1} or one of the ${u2}?`, answer: `One of the ${u2}`, worked: `Fewer ${u2} were needed, so each one is heavier: one of the ${u2}` }; },
    ],
    Hard: [
        (rng) => { const [a, b, c] = shuffled(rng, THINGS); return { clue: `The ${a.toLowerCase()} is heavier than the ${b.toLowerCase()}. The ${b.toLowerCase()} is heavier than the ${c.toLowerCase()}. Order them from heaviest to lightest.`, answer: `${a}, ${b}, ${c}`, worked: `${a} > ${b} and ${b} > ${c}, so ${a}, ${b}, ${c}` }; },
        (rng) => { const t = rc(rng, THINGS), n = ri(rng, 3, 6), k = ri(rng, 3, 4); return { clue: `One ${t.toLowerCase()} balances $${n}$ cubes. How many cubes balance $${k}$ of them?`, answer: String(k * n), worked: `$${k} \\times ${n} = ${k * n}$ cubes` }; },
        (rng) => { const t = rc(rng, THINGS), m = ri(rng, 2, 5); return { clue: `Two ${t.toLowerCase()}s balance $${2 * m}$ cubes. How many cubes does one ${t.toLowerCase()} balance?`, answer: String(m), diagram: balance([t, t], cubes(2 * m)), worked: `Share $${2 * m}$ between $2$: $${m}$` }; },
        (rng) => { const [a, b] = shuffled(rng, THINGS), x = ri(rng, 3, 6), y = x + ri(rng, 1, 3); return { clue: `The ${a.toLowerCase()} balances $${x}$ cubes. The ${b.toLowerCase()} balances $${y}$ cubes. How many cubes must go with the ${a.toLowerCase()} to balance the ${b.toLowerCase()}?`, answer: String(y - x), worked: `$${y} - ${x} = ${y - x}$ cubes` }; },
        (rng) => { const t = rc(rng, THINGS), k = ri(rng, 1, 3), n = ri(rng, k + 3, 10); return { clue: `The ${t.toLowerCase()} and $${k}$ cubes balance $${n}$ cubes. How many cubes would balance the ${t.toLowerCase()} on its own?`, answer: String(n - k), diagram: balance([t, ...cubes(k)], cubes(n)), worked: `Take $${k}$ cubes off each side: $${n} - ${k} = ${n - k}$` }; },
        (rng) => { const [p] = two(rng), [l, h] = rc(rng, [['a big box of feathers', 'a small rock'], ['a large pillow', 'a tin of beans'], ['a big balloon', 'an apple']]); return { clue: `${p} says the bigger thing is always heavier. Is ${h} lighter than ${l}?`, answer: 'No', answerDisplay: `No: ${h} is small but heavier, so bigger is not always heavier`, worked: `${h[0].toUpperCase() + h.slice(1)} is heavier although it is smaller: no` }; },
    ],
};

const massS2 = {
    Easy: [
        (rng) => { const v = 100 * ri(rng, 1, 9); return { clue: 'What mass do the scales show?', ...ans(v, 'g'), diagram: dial(1000, 200, 100, v, 'g'), worked: `The needle points to $${v}$: ${g(v)}` }; },
        (rng) => { const v = 0.5 * ri(rng, 1, 9); return { clue: 'What mass do the scales show, in kilograms?', ...ans(v, 'kg'), diagram: dial(5, 1, 0.5, v, 'kg'), worked: `The needle is at ${kgs(v)}` }; },
        (rng) => { const k = ri(rng, 2, 9); return { clue: `How many grams are in $${k}$ kilograms?`, ...ans(1000 * k, 'g'), worked: `$1\\text{ kg} = 1000\\text{ g}$, so $${k} \\times 1000 = ${1000 * k}$ g` }; },
        (rng) => { const [thing, u] = rc(rng, UNIT_FIT); return { clue: `Would you measure the mass of ${thing} in grams or kilograms?`, answer: u === 'g' ? 'Grams' : 'Kilograms', worked: u === 'g' ? 'It is light: grams' : 'It is heavy: kilograms' }; },
        (rng) => { const k = ri(rng, 2, 9); return { clue: `How many kilograms is ${g(1000 * k)}?`, ...ans(k, 'kg'), worked: `$${1000 * k} \\div 1000 = ${k}$ kg` }; },
        (rng) => { const x = 100 * ri(rng, 6, 9), y = 100 * ri(rng, 11, 15), [a, b] = shuffled(rng, [`${g(x)}`, `$1\\text{ kg}$`]); return { clue: `Which is heavier: ${a} or ${b}? Then which is heavier: $1\\text{ kg}$ or ${g(y)}?`, answer: `1 kg, ${y} g`, answerDisplay: `1 kg; then ${y} g`, worked: `$1\\text{ kg} = 1000\\text{ g}$: more than $${x}$ g but less than $${y}$ g` }; },
    ],
    Medium: [
        (rng) => { const v = 50 * ri(rng, 1, 19); if (v % 100 === 0) return null; return { clue: 'What mass do the scales show?', ...ans(v, 'g'), diagram: dial(1000, 200, 50, v, 'g'), worked: `Each small mark is $50$ g: ${g(v)}` }; },
        (rng) => { const k = ri(rng, 1, 4), r = 50 * ri(rng, 1, 19); return { clue: `Write $${k}\\text{ kg } ${r}\\text{ g}$ in grams.`, ...ans(1000 * k + r, 'g'), worked: `$${k * 1000} + ${r} = ${1000 * k + r}$ g` }; },
        (rng) => { const list = shuffled(rng, [[ri(rng, 4, 9) * 100, 'g'], [1, 'kg'], [1000 + 50 * ri(rng, 1, 9), 'g'], [2, 'kg']]); const v = (x) => (x[1] === 'kg' ? x[0] * 1000 : x[0]), s = [...list].sort((a, b) => v(a) - v(b)), show = (x) => (x[1] === 'kg' ? `$${x[0]}\\text{ kg}$` : g(x[0])); return { clue: `Order from lightest to heaviest: ${andList(list.map(show))}.`, answer: s.map(x => `${x[0]} ${x[1]}`).join(', '), answerDisplay: s.map(show).join(', '), worked: `In grams: $${s.map(v).join(' < ')}$` }; },
        (rng) => { const v = 50 * ri(rng, 2, 18); return { clue: `A bag of flour has ${g(v)}. How much more flour makes $1\\text{ kg}$?`, ...ans(1000 - v, 'g'), worked: `$1000 - ${v} = ${1000 - v}$ g` }; },
        (rng) => { const a = 50 * ri(rng, 2, 9), b = 50 * ri(rng, 2, 9); return { clue: `A tin has a mass of ${g(a)} and a box ${g(b)}. What is their total mass?`, ...ans(a + b, 'g'), worked: `$${a} + ${b} = ${a + b}$ g` }; },
        (rng) => { const p = rc(rng, [100, 200, 250, 500]); return { clue: `How many $${p}\\text{ g}$ packets make $1\\text{ kg}$?`, answer: String(1000 / p), worked: `$1000 \\div ${p} = ${1000 / p}$` }; },
        (rng) => { const a = 100 * ri(rng, 12, 28), b = 100 * ri(rng, 3, 9); return { clue: `A watermelon is $${Math.floor(a / 1000)}\\text{ kg } ${a % 1000}\\text{ g}$ and a pineapple ${g(b)}. How much heavier is the watermelon, in grams?`, ...ans(a - b, 'g'), worked: `$${a} - ${b} = ${a - b}$ g` }; },
    ],
    Hard: [
        (rng) => { const lim = rc(rng, [15, 20, 23]), items = [ri(rng, 3, 7), ri(rng, 2, 6), ri(rng, 1, 5)], half = rng() < 0.5 ? 500 : 0, tot = items.reduce((a, b) => a + b, 0) * 1000 + half; return { clue: `A suitcase can hold up to $${lim}\\text{ kg}$. It has items of $${items[0]}\\text{ kg}$, $${items[1]}\\text{ kg}$ and $${items[2]}\\text{ kg}${half ? ` ${half}\\text{ g}` : ''}$. How much more mass can go in?`, answer: String(lim * 1000 - tot), answerDisplay: kgg(lim * 1000 - tot), worked: `$${items.join(' + ')}${half ? ' + 0.5' : ''} = ${tot / 1000}$ kg; $${lim} - ${tot / 1000} = ${(lim * 1000 - tot) / 1000}$ kg, or $${lim * 1000 - tot}$ g` }; },
        (rng) => { const v = 100 * ri(rng, 1, 6), add = 50 * ri(rng, 2, 6); return { clue: `The scales show a bowl. ${g(add)} of sugar is added. What will the scales show then?`, ...ans(v + add, 'g'), diagram: dial(1000, 200, 100, v, 'g'), worked: `$${v} + ${add} = ${v + add}$ g` }; },
        (rng) => { const each = rc(rng, [125, 150, 200, 250]), n = Math.floor(1000 / each) + ri(rng, 1, 4); return { clue: `Each apple has a mass of about ${g(each)}. What is the mass of $${n}$ apples, in kilograms and grams?`, answer: String(n * each), answerDisplay: kgg(n * each), worked: `$${n} \\times ${each} = ${n * each}$ g, which is ${kgg(n * each)}` }; },
        (rng) => { const [p, q] = two(rng), a = 50 * ri(rng, 15, 35), b = 1000 * ri(rng, 1, 3) + 50 * ri(rng, 1, 9); return { clue: `${p}'s bag is ${g(a)}. ${q}'s bag is $${Math.floor(b / 1000)}\\text{ kg } ${b % 1000}\\text{ g}$. Whose is heavier, and by how much?`, answer: `${a > b ? p : q}, ${Math.abs(a - b)}`, answerDisplay: `${a > b ? p : q}'s, by ${Math.abs(a - b)} g`, worked: `$${a}$ g and $${b}$ g: the difference is $${Math.abs(a - b)}$ g` }; },
        (rng) => { const lim = rc(rng, [2, 3]), each = rc(rng, [250, 400, 500]); return { clue: `A shelf can hold $${lim}\\text{ kg}$. How many ${g(each)} jars can it hold?`, answer: String(Math.floor(lim * 1000 / each)), worked: `$${lim * 1000} \\div ${each} = ${dec(lim * 1000 / each)}$, so $${Math.floor(lim * 1000 / each)}$ jars` }; },
        (rng) => { const v = 0.5 * ri(rng, 2, 8), x = 0.5 * ri(rng, 1, 2); return { clue: `The scales show some potatoes. If ${kgs(x)} of potatoes are taken off, what will the scales show in grams?`, ...ans((v - x) * 1000, 'g'), diagram: dial(5, 1, 0.5, v, 'kg'), worked: `$${dec(v)} - ${dec(x)} = ${dec(v - x)}$ kg $= ${(v - x) * 1000}$ g` }; },
    ],
};

const massS3 = {
    Easy: [
        (rng) => { const k = dec(ri(rng, 11, 95) / 10); return { clue: `Write ${kgs(k)} in grams.`, ...ans(k * 1000, 'g'), worked: `$${k} \\times 1000 = ${dec(k * 1000)}$ g` }; },
        (rng) => { const v = 25 * ri(rng, 41, 199); return { clue: `Write ${g(v)} in kilograms.`, ...ans(v / 1000, 'kg'), worked: `$${v} \\div 1000 = ${dec(v / 1000)}$ kg` }; },
        (rng) => { const t = dec(ri(rng, 11, 80) / 10); return { clue: `How many kilograms are in $${t}\\text{ t}$?`, ...ans(t * 1000, 'kg'), worked: `$1\\text{ t} = 1000\\text{ kg}$: $${t} \\times 1000 = ${dec(t * 1000)}$ kg` }; },
        (rng) => { const v = 100 * ri(rng, 15, 90); return { clue: `How many tonnes is $${v}\\text{ kg}$?`, ...ans(v / 1000, 't'), worked: `$${v} \\div 1000 = ${dec(v / 1000)}$ t` }; },
        (rng) => { const [thing, u] = rc(rng, UNIT_FIT3); return { clue: `Would you measure the mass of ${thing} in grams, kilograms or tonnes?`, answer: UNAME[u][0].toUpperCase() + UNAME[u].slice(1), worked: `${thing[0].toUpperCase() + thing.slice(1)}: ${UNAME[u]}` }; },
        (rng) => { const v = dec(ri(rng, 2, 18) / 4); return { clue: 'What mass do the scales show, in kilograms?', ...ans(v, 'kg'), diagram: dial(5, 1, 0.25, v, 'kg'), worked: `Each small mark is $0.25$ kg: ${kgs(v)}` }; },
    ],
    Medium: [
        (rng) => { const a = dec(ri(rng, 11, 29) / 10 + 0.05 * ri(rng, 0, 1)), b = 50 * ri(rng, 22, 58); if (a * 1000 === b) return null; return { clue: `Which is heavier: ${kgs(a)} or ${g(b)}?`, answer: a * 1000 > b ? `${a} kg` : `${b} g`, answerDisplay: a * 1000 > b ? `${a} kg` : `${b} g`, worked: `${kgs(a)} $= ${dec(a * 1000)}$ g, against $${b}$ g` }; },
        (rng) => { const list = shuffled(rng, [[dec(ri(rng, 11, 19) / 10), 'kg'], [50 * ri(rng, 21, 39), 'g'], [dec(ri(rng, 5, 9) / 10), 'kg'], [1, 't']]); const v = (x) => (x[1] === 'kg' ? x[0] * 1000 : x[1] === 't' ? x[0] * 1e6 : x[0]); if (new Set(list.map(v)).size < 4) return null; const s = [...list].sort((a, b) => v(a) - v(b)), show = (x) => `$${x[0]}\\text{ ${x[1]}}$`; return { clue: `Order from lightest to heaviest: ${andList(list.map(show))}.`, answer: s.map(x => `${x[0]} ${x[1]}`).join(', '), answerDisplay: s.map(show).join(', '), worked: `In grams: $${s.map(v).join(' < ')}$` }; },
        (rng) => { const a = dec(ri(rng, 12, 35) / 10), b = 50 * ri(rng, 3, 19); return { clue: `A box has a mass of ${kgs(a)} and a bag ${g(b)}. What is the total mass in kilograms?`, ...ans(a + b / 1000, 'kg'), worked: `${g(b)} $= ${dec(b / 1000)}$ kg; $${a} + ${dec(b / 1000)} = ${dec(a + b / 1000)}$ kg` }; },
        (rng) => { const per = rc(rng, [3, 4, 5, 6]), m = dec(ri(rng, 3, 9) / 2); return { clue: `Apples cost $\\$${per}$ per kilogram. How much do ${kgs(m)} of apples cost?`, answer: String(dec(per * m)), answerDisplay: `$${(per * m).toFixed(2)}`, worked: `$${m} \\times \\$${per} = \\$${(per * m).toFixed(2)}$` }; },
        (rng) => { const n = rc(rng, [8, 12, 16, 20]), each = rc(rng, [125, 250, 375]); return { clue: `Each tin has a mass of ${g(each)}. What is the mass of $${n}$ tins in kilograms?`, ...ans(n * each / 1000, 'kg'), worked: `$${n} \\times ${each} = ${n * each}$ g $= ${dec(n * each / 1000)}$ kg` }; },
        (rng) => { const k = dec(ri(rng, 15, 45) / 10), part = 50 * ri(rng, 3, 15); return { clue: `${who(rng)} has ${kgs(k)} of clay and uses ${g(part)} for a pot. How much clay is left, in kilograms?`, ...ans(k - part / 1000, 'kg'), worked: `${g(part)} $= ${dec(part / 1000)}$ kg; $${k} - ${dec(part / 1000)} = ${dec(k - part / 1000)}$ kg` }; },
        (rng) => { const t = dec(ri(rng, 20, 60) / 10), load = 100 * ri(rng, 5, 15); return { clue: `A truck with no load is $${t}\\text{ t}$. It carries $${load}\\text{ kg}$ of sand. What is its total mass in tonnes?`, ...ans(t + load / 1000, 't'), worked: `$${load}$ kg $= ${dec(load / 1000)}$ t; $${t} + ${dec(load / 1000)} = ${dec(t + load / 1000)}$ t` }; },
    ],
    Hard: [
        (rng) => { const lim = rc(rng, [600, 800, 1000]), avg = rc(rng, [70, 75, 80]); return { clue: `A lift can carry $${lim}\\text{ kg}$. If people have an average mass of $${avg}\\text{ kg}$, how many people can it carry at most?`, answer: String(Math.floor(lim / avg)), worked: `$${lim} \\div ${avg} = ${dec(lim / avg)}$, so $${Math.floor(lim / avg)}$ people` }; },
        (rng) => { const box = rc(rng, [35, 45, 55]), lim = rc(rng, [750, 900, 1200]); return { clue: `A trailer can carry $${lim}\\text{ kg}$. Each box has a mass of $${box}\\text{ kg}$. How many boxes can it carry, and how much spare mass is left?`, answer: `${Math.floor(lim / box)}, ${lim % box}`, answerDisplay: `${Math.floor(lim / box)} boxes, ${lim % box} kg spare`, worked: `$${lim} \\div ${box} = ${Math.floor(lim / box)}$ remainder $${lim % box}$` }; },
        (rng) => { const base = rc(rng, [300, 350, 450]), from = 4, to = rc(rng, [6, 10]); return { clue: `A recipe for $${from}$ people uses ${g(base)} of pasta. How much pasta is needed for $${to}$ people, in kilograms?`, ...ans(base / from * to / 1000, 'kg'), worked: `$${base} \\div ${from} = ${dec(base / from)}$ g each; $${dec(base / from)} \\times ${to} = ${dec(base / from * to)}$ g $= ${dec(base / from * to / 1000)}$ kg` }; },
        (rng) => { const t = dec(ri(rng, 21, 45) / 10), k = 50 * ri(rng, 5, 19); return { clue: `Find the difference between $${t}\\text{ t}$ and $${k}\\text{ kg}$, in kilograms.`, ...ans(t * 1000 - k, 'kg'), worked: `$${t}\\text{ t} = ${dec(t * 1000)}$ kg; $${dec(t * 1000)} - ${k} = ${dec(t * 1000 - k)}$ kg` }; },
        (rng) => { const crates = ri(rng, 8, 15), each = rc(rng, [120, 150, 180, 240]), truck = dec(ri(rng, 30, 50) / 10), lim = rc(rng, [6, 7, 8]); const tot = dec(truck + crates * each / 1000); return { clue: `A $${truck}\\text{ t}$ truck carries $${crates}$ crates of $${each}\\text{ kg}$ each. A bridge has a limit of $${lim}\\text{ t}$. Can the truck cross?`, answer: tot <= lim ? 'Yes' : 'No', answerDisplay: `${tot <= lim ? 'Yes' : 'No'}: the total is ${tot} t`, worked: `$${crates} \\times ${each} = ${crates * each}$ kg $= ${dec(crates * each / 1000)}$ t; $${truck} + ${dec(crates * each / 1000)} = ${tot}$ t` }; },
        (rng) => { const each = rc(rng, [125, 250, 400]), tot = rc(rng, [2, 3, 5]); return { clue: `How many ${g(each)} bags can be filled from $${tot}\\text{ kg}$ of rice?`, answer: String(Math.floor(tot * 1000 / each)), worked: `$${tot * 1000} \\div ${each} = ${dec(tot * 1000 / each)}$, so $${Math.floor(tot * 1000 / each)}$ bags` }; },
    ],
};
const mass = byRank({ 1: massS1, 2: massS2, 3: massS3 });

// ─── Clock time (Stages 1 and 2) ─────────────────────────────────────────────
const clock = (h, m, label) => ({ type: 'clock', essential: true, faces: [{ h, m, ...(label ? { label } : {}) }] });
const nextH = (h) => (h % 12) + 1, prevH = (h) => ((h + 10) % 12) + 1;
const digital = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
function words(h, m) {
    if (m === 0) return `${h} o'clock`;
    if (m === 30) return `half past ${h}`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 45) return `quarter to ${nextH(h)}`;
    return m < 30 ? `${m} past ${h}` : `${60 - m} to ${nextH(h)}`;
}
const add = (h, m, d) => { const t = (h % 12) * 60 + m + d, hh = Math.floor(((t % 720) + 720) % 720 / 60), mm = ((t % 60) + 60) % 60; return [hh === 0 ? 12 : hh, mm]; };
const tAns = (h, m) => ({ answer: digital(h, m), answerDisplay: `${digital(h, m)} (${words(h, m)})` });

const clockS1 = {
    Easy: [
        (rng) => { const h = ri(rng, 1, 12); return { clue: 'What time does the clock show?', ...tAns(h, 0), diagram: clock(h, 0), worked: `The long hand is on $12$ and the short hand on $${h}$: ${words(h, 0)}` }; },
        (rng) => { const h = ri(rng, 1, 12); return { clue: 'What time does the clock show?', ...tAns(h, 30), diagram: clock(h, 30), worked: `The long hand is on $6$ and the short hand is past $${h}$: half past ${h}` }; },
        (rng) => { const [m, at] = rc(rng, [[0, 12], [30, 6], [15, 3], [45, 9]]), h = ri(rng, 1, 12); return { clue: `Where does the long (minute) hand point at ${words(h, m)}?`, answer: String(at), worked: `At ${words(h, m)} the minute hand is on the $${at}$` }; },
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [0, 30]); return { clue: `Write ${words(h, m)} as a digital time.`, answer: digital(h, m), worked: `${words(h, m)[0].toUpperCase() + words(h, m).slice(1)} is ${digital(h, m)}` }; },
        (rng) => { const h = ri(rng, 1, 11); return { clue: `What time is half an hour after ${h} o'clock?`, ...tAns(h, 30), worked: `Half an hour after ${h} o'clock is half past ${h}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [0, 30]); return { clue: `What time is it one hour after ${words(h, m)}?`, ...tAns(nextH(h), m), worked: `The hour goes on by one: ${words(nextH(h), m)}` }; },
    ],
    Medium: [
        (rng) => { const h = ri(rng, 1, 12); return { clue: 'What time does the clock show?', ...tAns(h, 15), diagram: clock(h, 15), worked: `The minute hand is on $3$: quarter past ${h}` }; },
        (rng) => { const h = ri(rng, 1, 12); return { clue: 'What time does the clock show?', ...tAns(h, 45), diagram: clock(h, 45), worked: `The minute hand is on $9$ and the hour hand is nearly at $${nextH(h)}$: quarter to ${nextH(h)}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [15, 45]); return { clue: `Write ${words(h, m)} as a digital time.`, answer: digital(h, m), worked: `${words(h, m)[0].toUpperCase() + words(h, m).slice(1)} is ${digital(h, m)}` }; },
        (rng) => { const h = ri(rng, 1, 11), [a, b] = shuffled(rng, [[h, 15], [h, 30]]); return { clue: `Which is later: ${words(...a)} or ${words(...b)}?`, answer: words(h, 30), worked: `Half past comes after quarter past: ${words(h, 30)}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [0, 15, 30, 45]); return { clue: 'What time will it be in one hour?', ...tAns(nextH(h), m), diagram: clock(h, m), worked: `Now ${words(h, m)}; one hour later is ${words(nextH(h), m)}` }; },
        (rng) => { const h = ri(rng, 2, 12), m = rc(rng, [0, 30]); return { clue: `What time was it one hour before ${words(h, m)}?`, ...tAns(prevH(h), m), worked: `One hour back: ${words(prevH(h), m)}` }; },
    ],
    Hard: [
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [0, 15, 30]); const [H, M] = add(h, m, 30); return { clue: 'What time will it be half an hour after the time on the clock?', ...tAns(H, M), diagram: clock(h, m), worked: `${words(h, m)[0].toUpperCase() + words(h, m).slice(1)} and $30$ minutes more: ${words(H, M)}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [0, 30]); const [H, M] = add(h, m, -15); return { clue: `What time is a quarter of an hour before ${words(h, m)}?`, ...tAns(H, M), worked: `$15$ minutes back: ${words(H, M)}` }; },
        (rng) => { const s = ri(rng, 11, 12), [H, M] = add(s, 0, 30), p = who(rng); return { clue: `${p}'s lunch starts at ${s} o'clock and lasts half an hour. When does it end?`, ...tAns(H, M), worked: `Half an hour after ${s} o'clock: ${words(H, M)}` }; },
        (rng) => { const h = ri(rng, 1, 11); return { clue: `At half past ${h}, where is the short (hour) hand?`, answer: `Between ${h} and ${h + 1}`, worked: `It has gone half way from $${h}$ towards $${h + 1}$` }; },
        (rng) => { const [a, b] = rc(rng, [[15, 30], [0, 15], [30, 45], [0, 30], [15, 45]]), h = ri(rng, 1, 11); return { clue: `How many minutes is it from ${words(h, a)} to ${words(h, b)}?`, answer: String(b - a), worked: `$${b} - ${a} = ${b - a}$ minutes` }; },
        (rng) => { const h = ri(rng, 2, 10), list = shuffled(rng, [[h, 45], [h, 30], [h + 1, 0]]); return { clue: `Order from earliest to latest: ${andList(list.map(t => words(...t)))}.`, answer: [words(h, 30), words(h, 45), words(h + 1, 0)].join(', '), worked: `${digital(h, 30)}, ${digital(h, 45)}, ${digital(h + 1, 0)}` }; },
    ],
};

const clockS2 = {
    Easy: [
        (rng) => { const h = ri(rng, 1, 12), m = 5 * ri(rng, 1, 11); return { clue: 'What time does the clock show? Write it as a digital time.', ...tAns(h, m), diagram: clock(h, m), worked: `The minute hand is on the $${m / 5}$, which is $${m}$ minutes: ${digital(h, m)}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = 5 * ri(rng, 1, 11); if (m === 15 || m === 30 || m === 45) return null; return { clue: `Write ${digital(h, m)} in words, using "past" or "to".`, answer: words(h, m), worked: `$${m}$ minutes ${m < 30 ? 'past' : `is $${60 - m}$ minutes to`} the hour: ${words(h, m)}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = 5 * ri(rng, 7, 11); return { clue: `Write ${words(h, m)} as a digital time.`, answer: digital(h, m), worked: `$60 - ${60 - m} = ${m}$ minutes past ${h}: ${digital(h, m)}` }; },
        (rng) => { const [what, n] = rc(rng, [['an hour', 60], ['half an hour', 30], ['a quarter of an hour', 15], ['two hours', 120], ['three quarters of an hour', 45]]); return { clue: `How many minutes are in ${what}?`, answer: String(n), worked: `$60$ minutes in an hour: ${what} is $${n}$ minutes` }; },
        (rng) => { const m = 5 * ri(rng, 1, 11); return { clue: `At $${m}$ minutes past the hour, which number does the minute hand point to?`, answer: String(m / 5), worked: `Each number is $5$ minutes: $${m} \\div 5 = ${m / 5}$` }; },
        (rng) => { const h = ri(rng, 1, 12), m = rc(rng, [15, 45]); return { clue: `Write ${digital(h, m)} using "quarter past" or "quarter to".`, answer: words(h, m), worked: `${digital(h, m)} is ${words(h, m)}` }; },
    ],
    Medium: [
        (rng) => { const h = ri(rng, 1, 12), m = ri(rng, 1, 59); if (m % 5 === 0) return null; return { clue: 'What time does the clock show, to the minute?', ...tAns(h, m), diagram: clock(h, m), worked: `Count on from the last five-minute mark: ${digital(h, m)}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = 5 * ri(rng, 0, 6), d = 5 * ri(rng, 2, 5); const [H, M] = add(h, m, d); if (H !== h) return null; return { clue: `What time is it $${d}$ minutes after ${digital(h, m)}?`, ...tAns(H, M), worked: `$${m} + ${d} = ${M}$ minutes: ${digital(H, M)}` }; },
        (rng) => { const [act, part] = rc(rng, [['eating breakfast', 'am'], ['eating dinner', 'pm'], ['going to bed', 'pm'], ['arriving at school', 'am'], ['watching the sunset', 'pm'], ['waking up', 'am']]); return { clue: `Is ${act} more likely to be at $7$ am or $7$ pm?`, answer: `7 ${part}`, worked: `${act[0].toUpperCase() + act.slice(1)} is usually in the ${part === 'am' ? 'morning' : 'evening'}: $7$ ${part}` }; },
        (rng) => { const h = ri(rng, 1, 12), m = 5 * ri(rng, 7, 11); return { clue: 'What time does the clock show? Use "to".', answer: words(h, m), diagram: clock(h, m), worked: `$${m}$ minutes past is $${60 - m}$ minutes to $${nextH(h)}$: ${words(h, m)}` }; },
        (rng) => { const h = ri(rng, 1, 11), a = 5 * ri(rng, 0, 5), b = 5 * ri(rng, a / 5 + 2, 11); return { clue: `How many minutes is it from ${digital(h, a)} to ${digital(h, b)}?`, answer: String(b - a), worked: `$${b} - ${a} = ${b - a}$ minutes` }; },
        (rng) => { const [x, y] = shuffled(rng, [[ri(rng, 1, 11), 5 * ri(rng, 0, 11)], [ri(rng, 1, 11), 5 * ri(rng, 0, 11)]]); const vx = x[0] * 60 + x[1], vy = y[0] * 60 + y[1]; if (vx === vy) return null; const late = vx > vy ? x : y; return { clue: `Which time is later in the morning: ${words(...x)} or ${digital(...y)}?`, answer: digital(...late), worked: `${words(...x)} is ${digital(...x)}; the later is ${digital(...late)}` }; },
    ],
    Hard: [
        (rng) => { const h = ri(rng, 1, 11), m = 5 * ri(rng, 7, 11), d = 5 * ri(rng, 3, 8); const [H, M] = add(h, m, d); return { clue: `What time is it $${d}$ minutes after ${digital(h, m)}?`, ...tAns(H, M), worked: `$${60 - m}$ minutes to $${H}$:00, then $${d - (60 - m)}$ more: ${digital(H, M)}` }; },
        (rng) => { const h = ri(rng, 1, 10), m = 5 * ri(rng, 0, 11), d = 5 * ri(rng, 4, 14); const [H, M] = add(h, m, d); return { clue: 'How long is it from the start time to the finish time?', answer: String(d), answerDisplay: d >= 60 ? `${d} minutes (1 hour ${d - 60} minutes)` : `${d} minutes`, diagram: { type: 'clock', essential: true, faces: [{ h, m, label: 'Start' }, { h: H, m: M, label: 'Finish' }] }, worked: `${digital(h, m)} to ${digital(H, M)}: $${d}$ minutes` }; },
        (rng) => { const h = ri(rng, 8, 11), m = 5 * ri(rng, 4, 10), d = rc(rng, [40, 45, 50]); const [H, M] = add(h, m, d); return { clue: `A ${d}-minute lesson starts at ${digital(h, m)} am. When does it end?`, ...tAns(H, M), answerDisplay: `${digital(H, M)} ${H === 12 || H < h ? 'pm' : 'am'}`, worked: `${digital(h, m)} + $${d}$ minutes $= ${digital(H, M)}$` }; },
        (rng) => { const h = ri(rng, 5, 7), m = 5 * ri(rng, 6, 11), dh = 1, dm = 5 * ri(rng, 2, 9); const [H, M] = add(h, m, 60 * dh + dm); return { clue: `A film starts at ${digital(h, m)} pm and runs for $1$ hour $${dm}$ minutes. When does it finish?`, answer: digital(H, M), answerDisplay: `${digital(H, M)} pm`, worked: `One hour later is ${digital(nextH(h), m)}, then $${dm}$ more minutes: ${digital(H, M)} pm` }; },
        (rng) => { const h = ri(rng, 7, 9), a = 5 * ri(rng, 6, 10), d = 5 * ri(rng, 5, 9); const [H, M] = add(h, a, d); return { clue: `How long is it from ${digital(h, a)} am to ${digital(H, M)} am?`, answer: String(d), answerDisplay: `${d} minutes`, worked: `$${60 - a}$ minutes to ${digital(h + 1, 0)}, then $${M}$ more: $${d}$ minutes` }; },
        (rng) => { const p = who(rng), h = ri(rng, 1, 11), m = 5 * ri(rng, 2, 11), f = rc(rng, [5, 10, 15]); const [H, M] = add(h, m, -f); return { clue: `${p}'s clock is $${f}$ minutes fast. It shows the time on the clock face. What is the real time?`, ...tAns(H, M), diagram: clock(h, m), worked: `${digital(h, m)} take away $${f}$ minutes: ${digital(H, M)}` }; },
    ],
};
const clockTime = byRank({ 1: clockS1, 2: clockS2 });

// ─── Units of time and calendars (Stages 1 and 2) ────────────────────────────
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LONGER = [['brushing your teeth', 'a school day'], ['a blink', 'eating lunch'], ['a weekend', 'a school term'], ['tying a shoelace', 'a movie'], ['a sneeze', 'a soccer game'], ['a lunch break', 'a summer holiday']];
const ord = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
function month(rng) { const mi = ri(rng, 0, 11), start = ri(rng, 0, 6); return { mi, name: MONTHS[mi], start, days: MDAYS[mi], day: (d) => DAYS[(start + d - 1) % 7] }; }
const cal = (M, marks = []) => ({ type: 'calendar', essential: true, title: M.name, start: M.start, days: M.days, marks });
const UNITS = [['blinking your eyes', 'Seconds'], ['a school day', 'Hours'], ['brushing your teeth', 'Minutes'], ['a school holiday', 'Weeks'], ['a car trip to the next town', 'Hours'], ['growing from a baby to a teenager', 'Years'], ['boiling an egg', 'Minutes'], ['a clap', 'Seconds']];

const unitsS1 = {
    Easy: [
        (rng) => { const [s, l] = rc(rng, LONGER), [a, b] = shuffled(rng, [s, l]); return { clue: `Which takes longer: ${a} or ${b}?`, answer: l, worked: `${l[0].toUpperCase() + l.slice(1)} takes much longer` }; },
        (rng) => { const i = ri(rng, 0, 6); return { clue: `What day comes after ${DAYS[i]}?`, answer: DAYS[(i + 1) % 7], worked: `The days go ${DAYS[i]}, ${DAYS[(i + 1) % 7]}` }; },
        (rng) => { const [n, w, a] = rc(rng, [['days', 'a week', 7], ['days', 'a weekend', 2], ['school days', 'a week', 5], ['months', 'a year', 12]]); return { clue: `How many ${n} are there in ${w}?`, answer: String(a), worked: `There are $${a}$ ${n} in ${w}` }; },
        (rng) => { const i = ri(rng, 0, 10); return { clue: `Which month comes after ${MONTHS[i]}?`, answer: MONTHS[i + 1], worked: `${MONTHS[i]}, then ${MONTHS[i + 1]}` }; },
        (rng) => { const i = ri(rng, 1, 6); return { clue: `What day comes before ${DAYS[i]}?`, answer: DAYS[i - 1], worked: `The days go ${DAYS[i - 1]}, ${DAYS[i]}` }; },
        (rng) => { const [a, b] = shuffled(rng, rc(rng, [['a day', 'a week'], ['a week', 'a month'], ['an hour', 'a day'], ['a month', 'a year']])); const order = ['an hour', 'a day', 'a week', 'a month', 'a year']; return { clue: `Which is longer: ${a} or ${b}?`, answer: order.indexOf(a) > order.indexOf(b) ? a : b, worked: `${order.indexOf(a) > order.indexOf(b) ? a : b} is longer` }; },
    ],
    Medium: [
        (rng) => { const w = ri(rng, 2, 4); return { clue: `How many weeks are in $${7 * w}$ days?`, answer: String(w), worked: `$7$ days in a week: $${7 * w} \\div 7 = ${w}$` }; },
        (rng) => { const ps = shuffled(rng, [['a sneeze', 0], ['eating lunch', 1], ['a school day', 2]]); return { clue: `Order from shortest to longest: ${andList(ps.map(p => p[0]))}.`, answer: 'a sneeze, eating lunch, a school day', worked: 'A sneeze takes seconds, lunch takes minutes and a school day takes hours' }; },
        (rng) => { const i = ri(rng, 0, 6), k = rc(rng, [2, 3]); return { clue: `What day is it ${k} days after ${DAYS[i]}?`, answer: DAYS[(i + k) % 7], worked: `Count on ${k}: ${Array.from({ length: k }, (_, j) => DAYS[(i + j + 1) % 7]).join(', ')}` }; },
        (rng) => { const i = ri(rng, 0, 6), w = rc(rng, ['tomorrow', 'yesterday']); return { clue: w === 'tomorrow' ? `If today is ${DAYS[i]}, what day will it be tomorrow?` : `If today is ${DAYS[i]}, what day was it yesterday?`, answer: DAYS[(i + (w === 'tomorrow' ? 1 : 6)) % 7], worked: `${w === 'tomorrow' ? 'One day on' : 'One day back'} from ${DAYS[i]}: ${DAYS[(i + (w === 'tomorrow' ? 1 : 6)) % 7]}` }; },
        (rng) => { const i = ri(rng, 1, 10); return { clue: `Which month comes before ${MONTHS[i]}, and which comes after it?`, answer: `${MONTHS[i - 1]}, ${MONTHS[i + 1]}`, worked: `${MONTHS[i - 1]}, ${MONTHS[i]}, ${MONTHS[i + 1]}` }; },
        (rng) => { const M = month(rng), d = ri(rng, 2, M.days); return { clue: `On this calendar, what day of the week is the ${ord(d)}?`, answer: M.day(d), diagram: cal(M), worked: `Find $${d}$ and read the day at the top: ${M.day(d)}` }; },
        (rng) => { const M = month(rng), di = ri(rng, 0, 6), n = Array.from({ length: M.days }, (_, k) => k + 1).filter(d => M.day(d) === DAYS[di]).length; return { clue: `How many ${DAYS[di]}s are in this month?`, answer: String(n), diagram: cal(M), worked: `Count down the ${DAYS[di].slice(0, 3)} column: $${n}$` }; },
    ],
    Hard: [
        (rng) => { const M = month(rng), di = ri(rng, 0, 6), list = Array.from({ length: M.days }, (_, k) => k + 1).filter(d => M.day(d) === DAYS[di]); return { clue: `What is the date of the second ${DAYS[di]} in this month?`, answer: String(list[1]), answerDisplay: `The ${ord(list[1])}`, diagram: cal(M), worked: `${DAYS[di]}s fall on the ${list.slice(0, 2).map(ord).join(' and ')}: the ${ord(list[1])}` }; },
        (rng) => { const M = month(rng), a = ri(rng, 1, 15), b = a + ri(rng, 3, 12); return { clue: `How many days is it from the ${ord(a)} to the ${ord(b)}?`, answer: String(b - a), diagram: cal(M, [{ d: a }, { d: b }]), worked: `$${b} - ${a} = ${b - a}$ days` }; },
        (rng) => { const M = month(rng), d = ri(rng, 1, M.days - 7); return { clue: `Today is the ${ord(d)}. What date is it one week later?`, answer: String(d + 7), answerDisplay: `The ${ord(d + 7)}`, diagram: cal(M, [{ d }]), worked: `One week is $7$ days: $${d} + 7 = ${d + 7}$` }; },
        (rng) => { const i = ri(rng, 0, 6), k = ri(rng, 4, 6), p = who(rng); return { clue: `${p}'s party is in $${k}$ days. Today is ${DAYS[i]}. What day is the party?`, answer: DAYS[(i + k) % 7], worked: `Count on $${k}$ days from ${DAYS[i]}: ${DAYS[(i + k) % 7]}` }; },
        (rng) => { const [q, a, w] = rc(rng, [['Which month has the fewest days?', 'February', 'February has $28$ days, or $29$ in a leap year'], ['Which season comes after winter?', 'Spring', 'Summer, autumn, winter, spring'], ['Which month is the last of the year?', 'December', 'The year ends in December']]); return { clue: q, answer: a, worked: w }; },
    ],
};
const unitsS2 = {
    Easy: [
        (rng) => { const [act, u] = rc(rng, UNITS); return { clue: `Which unit would you use to time ${act}: seconds, minutes, hours, days, weeks or years?`, answer: u, worked: `${act[0].toUpperCase() + act.slice(1)} is best timed in ${u.toLowerCase()}` }; },
        (rng) => { const [n, w, a] = rc(rng, [['seconds', 'a minute', 60], ['minutes', 'an hour', 60], ['hours', 'a day', 24], ['days', 'a fortnight', 14], ['days', 'a year', 365], ['days', 'a leap year', 366]]); return { clue: `How many ${n} are there in ${w}?`, answer: String(a), worked: `There are $${a}$ ${n} in ${w}` }; },
        (rng) => { const M = month(rng), d = ri(rng, 1, M.days); return { clue: `What day of the week is the ${ord(d)} of ${M.name}?`, answer: M.day(d), diagram: cal(M), worked: `Find $${d}$ on the calendar: ${M.day(d)}` }; },
        (rng) => { const mi = rc(rng, [3, 5, 8, 10, 0, 6, 1]); return { clue: `How many days does ${MONTHS[mi]} have${mi === 1 ? ' (not in a leap year)' : ''}?`, answer: String(MDAYS[mi]), worked: `${MONTHS[mi]} has $${MDAYS[mi]}$ days` }; },
        (rng) => { const M = month(rng), d = ri(rng, 1, M.days); return { clue: `In this ${M.name}, what is the date of the last ${M.day(d)}?`, answer: String(Array.from({ length: M.days }, (_, k) => k + 1).filter(x => M.day(x) === M.day(d)).at(-1)), diagram: cal(M), worked: `Go to the bottom of the ${M.day(d).slice(0, 3)} column: the ${ord(Array.from({ length: M.days }, (_, k) => k + 1).filter(x => M.day(x) === M.day(d)).at(-1))}` }; },
        (rng) => { const w = ri(rng, 2, 5); return { clue: `How many days are in $${w}$ weeks?`, answer: String(7 * w), worked: `$${w} \\times 7 = ${7 * w}$` }; },
    ],
    Medium: [
        (rng) => { const h = ri(rng, 1, 3), m = 5 * ri(rng, 2, 11); return { clue: `How many minutes is $${h}$ ${h === 1 ? 'hour' : 'hours'} and $${m}$ minutes?`, answer: String(60 * h + m), worked: `$${h} \\times 60 + ${m} = ${60 * h + m}$` }; },
        (rng) => { const M = month(rng), di = ri(rng, 0, 6), n = rc(rng, [2, 3]), list = Array.from({ length: M.days }, (_, k) => k + 1).filter(d => M.day(d) === DAYS[di]); return { clue: `What is the date of the ${n === 2 ? 'second' : 'third'} ${DAYS[di]} in ${M.name}?`, answer: String(list[n - 1]), answerDisplay: `${list[n - 1]} ${M.name}`, diagram: cal(M), worked: `${DAYS[di]}s: ${list.slice(0, n).map(ord).join(', ')}` }; },
        (rng) => { const h = ri(rng, 2, 5); return { clue: `How many minutes are in $${h}$ hours?`, answer: String(60 * h), worked: `$${h} \\times 60 = ${60 * h}$` }; },
        (rng) => { const w = ri(rng, 1, 3), d = ri(rng, 1, 6); return { clue: `How many days are in $${w}$ ${w === 1 ? 'week' : 'weeks'} and $${d}$ ${d === 1 ? 'day' : 'days'}?`, answer: String(7 * w + d), worked: `$${w} \\times 7 + ${d} = ${7 * w + d}$` }; },
        (rng) => { const mi = ri(rng, 0, 10), a = ri(rng, MDAYS[mi] - 12, MDAYS[mi] - 2), b = ri(rng, 1, 10); const n = MDAYS[mi] - a + b; return { clue: `How many days is it from ${a} ${MONTHS[mi]} to ${b} ${MONTHS[mi + 1]}${mi === 1 ? ' in 2027' : ''}?`, answer: String(n), worked: `$${MDAYS[mi] - a}$ days to the end of ${MONTHS[mi]}, then $${b}$ more: $${n}$` }; },
        (rng) => { const s = 60 * ri(rng, 2, 6); return { clue: `How many minutes is $${s}$ seconds?`, answer: String(s / 60), worked: `$${s} \\div 60 = ${s / 60}$` }; },
        (rng) => { const M = month(rng), a = ri(rng, 1, M.days - 10), k = ri(rng, 5, 10); return { clue: `A school camp starts on the ${ord(a)} and lasts $${k}$ days, including the first day. On what date does it end?`, answer: String(a + k - 1), answerDisplay: `The ${ord(a + k - 1)}`, diagram: cal(M, [{ d: a }]), worked: `The first day is the ${ord(a)}, so the last is $${a} + ${k} - 1 = ${a + k - 1}$` }; },
    ],
    Hard: [
        (rng) => { const M = month(rng), d = ri(rng, M.days - 5, M.days); const next = d + 7 - M.days; return { clue: `Today is ${d} ${M.name}${M.mi === 1 ? ' 2027' : ''}. What date is it one week later?`, answer: `${next} ${MONTHS[(M.mi + 1) % 12]}`, diagram: cal(M, [{ d }]), worked: `${M.name} has $${M.days}$ days: $${d} + 7 - ${M.days} = ${next}$, so ${next} ${MONTHS[(M.mi + 1) % 12]}` }; },
        (rng) => { const i = ri(rng, 0, 6), d = rc(rng, [8, 15, 22, 10, 20]); return { clue: `If the 1st of a month is a ${DAYS[i]}, what day is the ${ord(d)}?`, answer: DAYS[(i + d - 1) % 7], worked: `$${d} - 1 = ${d - 1}$ days later; $${d - 1} \\div 7$ leaves $${(d - 1) % 7}$: ${DAYS[(i + d - 1) % 7]}` }; },
        (rng) => { const [a, b] = shuffled(rng, [0, 1, 2, 3, 4]).slice(0, 2).sort(); return { clue: `How many hours is it from $9$ am on ${DAYS[a]} to $9$ am on ${DAYS[b]}?`, answer: String(24 * (b - a)), worked: `$${b - a}$ days of $24$ hours: $${24 * (b - a)}$` }; },
        (rng) => { const y = rc(rng, [2024, 2028, 2025, 2026, 2032]); const leap = y % 4 === 0; return { clue: `A leap year divides exactly by $4$. How many days does February have in ${y}?`, answer: leap ? '29' : '28', worked: `$${y} \\div 4 ${leap ? `= ${y / 4}$ exactly` : '$ leaves a remainder'}: $${leap ? 29 : 28}$ days` }; },
        (rng) => { const M = month(rng), a = ri(rng, 1, 10), b = ri(rng, a + 8, M.days); const n = Array.from({ length: b - a + 1 }, (_, k) => a + k).filter(d => !['Saturday', 'Sunday'].includes(M.day(d))).length; return { clue: `How many school days (Monday to Friday) are there from the ${ord(a)} to the ${ord(b)}, counting both days?`, answer: String(n), diagram: cal(M, [{ d: a }, { d: b }]), worked: `Count the weekdays from $${a}$ to $${b}$ on the calendar: $${n}$` }; },
    ],
};
const timeUnits = byRank({ 1: unitsS1, 2: unitsS2 });

// ─── 12- and 24-hour time (Stage 3) ──────────────────────────────────────────
const hm = (d) => (d >= 60 ? `${Math.floor(d / 60)} h ${d % 60} min` : `${d} min`);
const t24 = (H, M) => `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`;
const t12 = (H, M) => `${H % 12 === 0 ? 12 : H % 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`;
const rt = (rng, lo = 0, hi = 23) => [ri(rng, lo, hi), 5 * ri(rng, 0, 11)];
const only3 = (op) => byRank({ 3: op });
const time24 = only3({
    Easy: [
        (rng) => { const [H, M] = rt(rng, 13, 23); return { clue: `Write ${t12(H, M)} in 24-hour time.`, answer: t24(H, M), worked: `Afternoon and evening: add $12$ to the hour, $${H - 12} + 12 = ${H}$: ${t24(H, M)}` }; },
        (rng) => { const [H, M] = rt(rng, 13, 23); return { clue: `Write ${t24(H, M)} in 12-hour time with am or pm.`, answer: t12(H, M), worked: `$${H} - 12 = ${H - 12}$: ${t12(H, M)}` }; },
        (rng) => { const [H, M] = rt(rng, 1, 11); return { clue: `Write ${t12(H, M)} in 24-hour time.`, answer: t24(H, M), worked: `A morning time keeps its hour, with a $0$ in front: ${t24(H, M)}` }; },
        (rng) => { const [q, a] = rc(rng, [['What is midnight in 24-hour time?', '00:00'], ['What is midday (noon) in 24-hour time?', '12:00'], ['What is 12:30 am in 24-hour time?', '00:30'], ['What is 12:45 pm in 24-hour time?', '12:45']]); return { clue: q, answer: a, worked: `The 24-hour day starts at 00:00 at midnight and reaches 12:00 at noon: ${a}` }; },
        (rng) => { const [H, M] = rt(rng, 0, 23); return { clue: `Is ${t24(H, M)} in the morning (am) or after noon (pm)?`, answer: H < 12 ? 'am' : 'pm', worked: `${H < 12 ? `$${H} < 12$: am` : `$${H} \\ge 12$: pm`}` }; },
        (rng) => { const [H, M] = rt(rng, 13, 23); return { clue: `A train leaves at ${t24(H, M)}. How long after noon is that?`, answer: hm((H - 12) * 60 + M), worked: `From 12:00 to ${t24(H, M)}: ${hm((H - 12) * 60 + M)}` }; },
    ],
    Medium: [
        (rng) => { const M = 5 * ri(rng, 1, 11); return { clue: `Write 00:${String(M).padStart(2, '0')} in 12-hour time.`, answer: `12:${String(M).padStart(2, '0')} am`, worked: `The hour 00 is just after midnight, written 12 am: 12:${String(M).padStart(2, '0')} am` }; },
        (rng) => { const [H, M] = rt(rng, 20, 23); return { clue: `Write ${t12(H, M)} in 24-hour time.`, answer: t24(H, M), worked: `$${H - 12} + 12 = ${H}$: ${t24(H, M)}` }; },
        (rng) => { const a = rt(rng, 6, 11), b = [a[0] + ri(rng, 1, 8), 5 * ri(rng, 0, 11)]; const d = (b[0] * 60 + b[1]) - (a[0] * 60 + a[1]); return { clue: `How long is it from ${t24(...a)} to ${t24(...b)}?`, answer: hm(d), worked: `${t24(...a)} to ${t24(...b)}: $${Math.floor(d / 60)}$ h $${d % 60}$ min` }; },
        (rng) => { const a = rt(rng, 1, 11), b = [a[0] + 12, a[1]]; const [x, y] = shuffled(rng, [t24(...a), t12(...b)]); return { clue: `Which is later in the day: ${x} or ${y}?`, answer: t12(...b), answerDisplay: `${t12(...b)} (${t24(...b)})`, worked: `${t12(...b)} is ${t24(...b)}, later than ${t24(...a)}` }; },
        (rng) => { const ts = [rt(rng, 0, 7), rt(rng, 9, 13), rt(rng, 15, 23)]; const sh = shuffled(rng, ts.map((t, i) => (i === 1 ? t12(...t) : t24(...t)))); return { clue: `Order from earliest to latest: ${andList(sh)}.`, answer: [t24(...ts[0]), t12(...ts[1]), t24(...ts[2])].join(', '), worked: `In 24-hour time: ${ts.map(t => t24(...t)).join(', ')}` }; },
        (rng) => { const [H, M] = rt(rng, 0, 23), add = 60 * ri(rng, 1, 3) + 5 * ri(rng, 1, 11); const tot = (H * 60 + M + add) % 1440; return { clue: `What is the time $${Math.floor(add / 60)}$ h $${add % 60}$ min after ${t24(H, M)}? Give it in 24-hour time.`, answer: t24(Math.floor(tot / 60), tot % 60), worked: `${t24(H, M)} + ${Math.floor(add / 60)} h ${add % 60} min $=$ ${t24(Math.floor(tot / 60), tot % 60)}` }; },
    ],
    Hard: [
        (rng) => { const p = who(rng), [H, M] = rt(rng, 13, 21), wrong = String(H + 10).padStart(2, '0') + ':' + String(M).padStart(2, '0'); return { clue: `${p} wrote ${t12(H, M)} as ${wrong}. What is the mistake, and what is the right 24-hour time?`, answer: t24(H, M), answerDisplay: `${p} added 22 instead of 12; ${t24(H, M)}`, worked: `Add $12$, not $22$: $${H - 12} + 12 = ${H}$, so ${t24(H, M)}` }; },
        (rng) => { const [bad, why] = rc(rng, [['13:75', 'there are only 60 minutes in an hour'], ['25:10', 'there are only 24 hours in a day'], ['24:30', 'after 23:59 comes 00:00'], ['9:70', 'there are only 60 minutes in an hour']]); return { clue: `Why can ${bad} not be a real 24-hour time?`, answer: why, worked: `${why[0].toUpperCase() + why.slice(1)}` }; },
        (rng) => { const a = [ri(rng, 21, 23), 5 * ri(rng, 0, 11)], b = [ri(rng, 0, 3), 5 * ri(rng, 0, 11)]; const d = (24 * 60 - (a[0] * 60 + a[1])) + b[0] * 60 + b[1]; return { clue: `How long is it from ${t24(...a)} one night to ${t24(...b)} the next morning?`, answer: String(d), answerDisplay: `${Math.floor(d / 60)} h ${d % 60} min`, worked: `To midnight: $${24 * 60 - (a[0] * 60 + a[1])}$ min; then $${b[0] * 60 + b[1]}$ min; total $${d}$ min $= ${Math.floor(d / 60)}$ h $${d % 60}$ min` }; },
        (rng) => { const a = [ri(rng, 22, 23), 5 * ri(rng, 0, 11)], f = 60 * ri(rng, 1, 3) + 5 * ri(rng, 1, 11), tot = (a[0] * 60 + a[1] + f) % 1440; return { clue: `A flight leaves at ${t24(...a)} and takes $${Math.floor(f / 60)}$ h $${f % 60}$ min. When does it land, in 24-hour time?`, answer: t24(Math.floor(tot / 60), tot % 60), worked: `${t24(...a)} + ${Math.floor(f / 60)} h ${f % 60} min, past midnight: ${t24(Math.floor(tot / 60), tot % 60)}` }; },
        (rng) => { const m1 = 5 * ri(rng, 6, 11), m2 = 5 * ri(rng, 1, 8); const d = (60 - m1) + m2; return { clue: `How many minutes is it from 11:${String(m1).padStart(2, '0')} am to 12:${String(m2).padStart(2, '0')} pm?`, answer: String(d), worked: `$${60 - m1}$ minutes to noon, then $${m2}$: $${d}$` }; },
        (rng) => { const [H, M] = rt(rng, 13, 23), [h2, m2] = rt(rng, 1, 11); return { clue: `A shop opens at ${t12(h2, m2)} and closes at ${t24(H, M)}. How long is it open?`, answer: hm(H * 60 + M - (h2 * 60 + m2)), worked: `${t24(h2, m2)} to ${t24(H, M)}: $${Math.floor((H * 60 + M - (h2 * 60 + m2)) / 60)}$ h $${(H * 60 + M - (h2 * 60 + m2)) % 60}$ min` }; },
    ],
});

// ─── Durations and timetables (Stage 3) ──────────────────────────────────────
const STOPS = [['Beach Road', 'Town Hall', 'Station', 'Hospital'], ['North Park', 'Library', 'Market', 'Airport'], ['School', 'Pool', 'Mall', 'Harbour']];
function timetable(rng) {
    const stops = rc(rng, STOPS), gaps = [ri(rng, 6, 15), ri(rng, 8, 20), ri(rng, 5, 14)], starts = [ri(rng, 7 * 12, 8 * 12) * 5];
    starts.push(starts[0] + 5 * ri(rng, 4, 8), starts[0] + 5 * ri(rng, 10, 14));
    const times = starts.map(s => [s, s + gaps[0], s + gaps[0] + gaps[1], s + gaps[0] + gaps[1] + gaps[2]]);
    const f = (m) => t24(Math.floor(m / 60), m % 60);
    return { stops, times, f, table: { type: 'table', essential: true, head: ['Stop', 'Bus 1', 'Bus 2', 'Bus 3'], rows: stops.map((s, i) => [s, ...times.map(t => f(t[i]))]) } };
}
const duration = only3({
    Easy: [
        (rng) => { const h = ri(rng, 1, 11), a = 5 * ri(rng, 0, 5), b = a + 5 * ri(rng, 2, 6); return { clue: `How long is it from ${h}:${String(a).padStart(2, '0')} to ${h}:${String(b).padStart(2, '0')}?`, answer: String(b - a), answerDisplay: `${b - a} min`, worked: `$${b} - ${a} = ${b - a}$ minutes` }; },
        (rng) => { const T = timetable(rng), b = ri(rng, 0, 2), s = ri(rng, 1, 3); return { clue: `When does Bus ${b + 1} reach the ${T.stops[s]} stop?`, answer: T.f(T.times[b][s]), diagram: T.table, worked: `Read across from ${T.stops[s]} to the Bus ${b + 1} column: ${T.f(T.times[b][s])}` }; },
        (rng) => { const [h, m] = rc(rng, [[1, 30], [2, 15], [1, 45], [2, 30], [3, 20]]); return { clue: `How many minutes is $${h}$ h $${m}$ min?`, answer: String(60 * h + m), worked: `$${h} \\times 60 + ${m} = ${60 * h + m}$` }; },
        (rng) => { const h = ri(rng, 1, 10), m = 5 * ri(rng, 0, 6), d = 5 * ri(rng, 4, 8), end = m + d; return { clue: `A task takes $${d}$ minutes and starts at ${h}:${String(m).padStart(2, '0')} pm. When does it finish?`, answer: end < 60 ? `${h}:${String(end).padStart(2, '0')} pm` : `${h + 1}:${String(end - 60).padStart(2, '0')} pm`, worked: `$${m} + ${d} = ${end}$ minutes past ${h}${end >= 60 ? `, which is ${end - 60} past ${h + 1}` : ''}` }; },
        (rng) => { const T = timetable(rng), b = ri(rng, 0, 2); const d = T.times[b][1] - T.times[b][0]; return { clue: `How long does Bus ${b + 1} take from ${T.stops[0]} to ${T.stops[1]}?`, answer: String(d), answerDisplay: `${d} min`, diagram: T.table, worked: `${T.f(T.times[b][1])} - ${T.f(T.times[b][0])}: $${d}$ minutes` }; },
        (rng) => { const n = rc(rng, [90, 75, 150, 105, 135]); return { clue: `Write $${n}$ minutes in hours and minutes.`, answer: hm(n), worked: `$${n} = ${Math.floor(n / 60)} \\times 60 + ${n % 60}$: ${hm(n)}` }; },
    ],
    Medium: [
        (rng) => { const T = timetable(rng), b = ri(rng, 0, 2); const d = T.times[b][3] - T.times[b][0]; return { clue: `How long is the whole trip on Bus ${b + 1}, from ${T.stops[0]} to ${T.stops[3]}?`, answer: String(d), answerDisplay: `${d} min`, diagram: T.table, worked: `${T.f(T.times[b][3])} - ${T.f(T.times[b][0])} = $${d}$ minutes` }; },
        (rng) => { const T = timetable(rng), s = ri(rng, 1, 3), lim = T.times[1][s] + 2; const ok = T.times.map((t, i) => (t[s] <= lim ? i + 1 : null)).filter(Boolean); return { clue: `You need to be at ${T.stops[s]} by ${T.f(lim)}. Which is the latest bus you can catch?`, answer: `Bus ${ok.at(-1)}`, diagram: T.table, worked: `Buses reaching ${T.stops[s]} by ${T.f(lim)}: ${ok.map(b => `Bus ${b}`).join(', ')}; the latest is Bus ${ok.at(-1)}` }; },
        (rng) => { const a = [ri(rng, 8, 14), 5 * ri(rng, 0, 11)], d = 5 * ri(rng, 16, 40); const e = a[0] * 60 + a[1] + d; return { clue: `A game starts at ${t24(...a)} and lasts ${hm(d)}. When does it finish?`, answer: t24(Math.floor(e / 60), e % 60), worked: `${t24(...a)} + ${hm(d)} = ${t24(Math.floor(e / 60), e % 60)}` }; },
        (rng) => { const e = [ri(rng, 12, 17), 5 * ri(rng, 0, 11)], d = 5 * ri(rng, 14, 30), s = e[0] * 60 + e[1] - d; return { clue: `A show ends at ${t24(...e)} after running for ${hm(d)}. When did it start?`, answer: t24(Math.floor(s / 60), s % 60), worked: `${t24(...e)} - ${hm(d)} = ${t24(Math.floor(s / 60), s % 60)}` }; },
        (rng) => { const ds = [5 * ri(rng, 4, 11), 5 * ri(rng, 6, 15), 5 * ri(rng, 3, 9)]; const t = ds.reduce((x, y) => x + y, 0); return { clue: `${who(rng)} spends $${ds[0]}$ min on homework, $${ds[1]}$ min at sport and $${ds[2]}$ min reading. How long is that altogether, in hours and minutes?`, answer: hm(t), worked: `$${ds.join(' + ')} = ${t}$ min $=$ ${hm(t)}` }; },
        (rng) => { const T = timetable(rng), s = ri(rng, 1, 2), arr = T.times[0][s] + ri(rng, 1, 4); const next = T.times.find(t => t[s] >= arr); if (!next) return null; return { clue: `You arrive at ${T.stops[s]} at ${T.f(arr)}. How long do you wait for the next bus?`, answer: String(next[s] - arr), answerDisplay: `${next[s] - arr} min`, diagram: T.table, worked: `The next bus is at ${T.f(next[s])}: $${next[s] - arr}$ minutes` }; },
    ],
    Hard: [
        (rng) => { const T = timetable(rng), meet = T.times[2][3] - ri(rng, 3, 25); const ok = T.times.map((t, i) => (t[3] <= meet ? i : null)).filter(x => x !== null); if (!ok.length) return null; const b = ok.at(-1); return { clue: `You must be at ${T.stops[3]} by ${T.f(meet)}. Which bus should you catch from ${T.stops[0]}, and when does it leave?`, answer: `Bus ${b + 1}, ${T.f(T.times[b][0])}`, diagram: T.table, worked: `Bus ${b + 1} reaches ${T.stops[3]} at ${T.f(T.times[b][3])}, in time; it leaves at ${T.f(T.times[b][0])}` }; },
        (rng) => { const T = timetable(rng), b = ri(rng, 0, 2), late = ri(rng, 5, 15); return { clue: `Bus ${b + 1} is running $${late}$ minutes late. When will it reach ${T.stops[3]}?`, answer: T.f(T.times[b][3] + late), diagram: T.table, worked: `${T.f(T.times[b][3])} + ${late} min = ${T.f(T.times[b][3] + late)}` }; },
        (rng) => { const a = [ri(rng, 20, 22), 5 * ri(rng, 0, 11)], b = [ri(rng, 5, 7), 5 * ri(rng, 0, 11)]; const d = 1440 - (a[0] * 60 + a[1]) + b[0] * 60 + b[1]; return { clue: `${who(rng)} goes to sleep at ${t24(...a)} and wakes at ${t24(...b)}. How long is that?`, answer: hm(d), worked: `To midnight ${hm(1440 - (a[0] * 60 + a[1]))}, then ${hm(b[0] * 60 + b[1])}: ${hm(d)}` }; },
        (rng) => { const T = timetable(rng), g1 = T.times[0][2] - T.times[0][1], g2 = T.times[1][2] - T.times[1][1]; return { clue: `Do Bus 1 and Bus 2 take the same time from ${T.stops[1]} to ${T.stops[2]}?`, answer: g1 === g2 ? 'Yes' : 'No', diagram: T.table, worked: `Bus 1: $${g1}$ min; Bus 2: $${g2}$ min: ${g1 === g2 ? 'yes' : 'no'}` }; },
        (rng) => { const a = [ri(rng, 8, 10), 5 * ri(rng, 0, 11)], legs = [5 * ri(rng, 5, 12), 5 * ri(rng, 2, 4), 5 * ri(rng, 6, 14)]; const e = a[0] * 60 + a[1] + legs.reduce((x, y) => x + y, 0); return { clue: `A trip leaves at ${t24(...a)}: ${hm(legs[0])} on a train, a ${hm(legs[1])} wait, then ${hm(legs[2])} on a bus. When does it end?`, answer: t24(Math.floor(e / 60), e % 60), worked: `Total ${hm(legs.reduce((x, y) => x + y, 0))}; ${t24(...a)} + that $=$ ${t24(Math.floor(e / 60), e % 60)}` }; },
        (rng) => { const per = rc(rng, [12, 15, 20]), first = [7, 5 * ri(rng, 0, 3)], last = [9, first[1]]; const n = (last[0] * 60 + last[1] - first[0] * 60 - first[1]) / per + 1; if (!Number.isInteger(n)) return null; return { clue: `Buses leave every $${per}$ minutes from ${t24(...first)} to ${t24(...last)}, including both. How many buses leave?`, answer: String(n), worked: `$${(last[0] - first[0]) * 60} \\div ${per} = ${n - 1}$ gaps, so $${n}$ buses` }; },
    ],
});

const KINDS = { mass, 'clock-time': clockTime, 'time-units': timeUnits, 'time-24': time24, duration };

export const genTimeMass = primaryGenerator(KINDS);
