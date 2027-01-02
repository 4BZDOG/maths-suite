// =============================================================
// generators/topics/primary/numberMore.js
// More of Represents numbers for Stages 1 to 3, as ops of Whole Numbers:
//   rounding (Stages 1 to 3): nearest ten, then 10, 100 and 1000, then any place and decimals; estimating.
//   decimals (Stages 2 and 3): tenths and hundredths, then thousandths; place value, comparing and ordering.
//   factors (Stage 3): factors and multiples, primes and composites, square numbers.
//   negatives (Stage 3): negative numbers on a number line and in temperatures.
//   percentages (Stage 3): benchmark percentages, fractions and decimals; percentage of a quantity.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { fmt, shuffled } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const byRank = (table) => {
    const op = {};
    for (const d of ['Easy', 'Medium', 'Hard']) op[d] = Array.from({ length: Math.max(...Object.values(table).map(t => t[d].length)) }, (_, i) => i).map(i => (rng, lvl) => { const k = table[lvl.rank]?.[d]?.[i]; return k ? k(rng, lvl) : null; });
    return op;
};
const dec = (x) => Math.round(x * 1e6) / 1e6;
const D = (x) => String(dec(x));
const num = (n) => (Math.abs(n) >= 1000 ? { answer: String(n), answerDisplay: `$${fmt(n)}$` } : { answer: String(n) });
const near = (n, p) => Math.round(n / p) * p;
const nearD = (x, dp) => dec(Math.round(x * 10 ** dp + 1e-9) / 10 ** dp);
const line = (from, to, step, marks, labelEvery = 1) => ({ type: 'number-line', essential: true, from, to, step, labelEvery, marks });
const frac = (a, b) => ({ answer: `${a}/${b}`, answerDisplay: `$\\frac{${a}}{${b}}$` });
const pct = (v) => ({ answer: String(v), answerDisplay: `${v}%`, unit: '%' });
const money = (v) => ({ answer: String(v), answerDisplay: `$${v}`, unit: '$' });
const notFive = (rng, lo, hi) => { let n; do n = ri(rng, lo, hi); while (n % 10 === 5 || n % 10 === 0); return n; };

// ─── Rounding ────────────────────────────────────────────────────────────────
const roundS1 = {
    Easy: [
        (rng) => { const n = notFive(rng, 11, 99), t = Math.floor(n / 10) * 10; return { clue: `Is $${n}$ closer to $${t}$ or $${t + 10}$?`, ...num(near(n, 10)), diagram: line(t, t + 10, 1, [{ v: n, s: String(n) }]), worked: `$${n}$ is ${n % 10 < 5 ? `$${n % 10}$ from $${t}$` : `$${10 - (n % 10)}$ from $${t + 10}$`}: $${near(n, 10)}$` }; },
        (rng) => { const n = notFive(rng, 11, 99); return { clue: `Round $${n}$ to the nearest ten.`, ...num(near(n, 10)), worked: `The ones digit is $${n % 10}$, so round ${n % 10 < 5 ? 'down' : 'up'}: $${near(n, 10)}$` }; },
        (rng) => { const n = notFive(rng, 11, 99), t = Math.floor(n / 10) * 10; return { clue: `Between which two tens is $${n}$?`, answer: `${t} and ${t + 10}`, worked: `$${t} < ${n} < ${t + 10}$` }; },
        (rng) => { const n = notFive(rng, 11, 99), t = rc(rng, ['marbles', 'stickers', 'shells', 'beads']); return { clue: `${who(rng)} has $${n}$ ${t}. About how many is that, to the nearest ten?`, ...num(near(n, 10)), worked: `$${n}$ rounds to $${near(n, 10)}$` }; },
        (rng) => { const n = notFive(rng, 11, 99), t = Math.floor(n / 10) * 10; return { clue: 'Which ten is the marked number nearest to?', ...num(near(n, 10)), diagram: line(t, t + 10, 1, [{ v: n, s: '?' }]), worked: `The mark is at $${n}$, which is nearer $${near(n, 10)}$` }; },
        (rng) => { const t = 10 * ri(rng, 2, 9); return { clue: `Round $${t + 5}$ to the nearest ten.`, ...num(t + 10), worked: `A $5$ in the ones place rounds up: $${t + 10}$` }; },
    ],
    Medium: [
        (rng) => { const n = notFive(rng, 101, 999); return { clue: `Round $${n}$ to the nearest ten.`, ...num(near(n, 10)), worked: `Look at the ones digit, $${n % 10}$: $${near(n, 10)}$` }; },
        (rng) => { const a = notFive(rng, 11, 59), b = notFive(rng, 11, 39); return { clue: `Estimate $${a} + ${b}$ by rounding each number to the nearest ten.`, ...num(near(a, 10) + near(b, 10)), worked: `$${near(a, 10)} + ${near(b, 10)} = ${near(a, 10) + near(b, 10)}$` }; },
        (rng) => { const t = 10 * ri(rng, 3, 8), L = shuffled(rng, [t - 3, t + 2, t + 7, t - 8]); const y = L.filter(n => near(n, 10) === t); return { clue: `Which of these round to $${t}$: ${L.map(n => `$${n}$`).join(', ')}?`, answer: y.sort((a, b) => a - b).join(', '), worked: `Numbers from $${t - 5}$ to $${t + 4}$ round to $${t}$: ${y.join(', ')}` }; },
        (rng) => { const t = 10 * ri(rng, 2, 8), L = shuffled(rng, [t - 4, t + 6, t + 9]); const ok = L.find(n => near(n, 10) === t); return { clue: `A number rounds to $${t}$. Could it be ${L.map(n => `$${n}$`).join(', ')}? Pick the one that works.`, ...num(ok), worked: `$${ok}$ is within $4$ of $${t}$: $${ok}$` }; },
        (rng) => { const n = notFive(rng, 21, 99); return { clue: `About how many tens are in $${n}$, to the nearest ten?`, ...num(near(n, 10) / 10), worked: `$${n}$ rounds to $${near(n, 10)}$, which is $${near(n, 10) / 10}$ tens` }; },
        (rng) => { const a = notFive(rng, 41, 99), b = notFive(rng, 11, a - 15); return { clue: `Estimate $${a} - ${b}$ by rounding to the nearest ten.`, ...num(near(a, 10) - near(b, 10)), worked: `$${near(a, 10)} - ${near(b, 10)} = ${near(a, 10) - near(b, 10)}$` }; },
    ],
    Hard: [
        (rng) => { const t = 10 * ri(rng, 3, 9); return { clue: `What is the smallest whole number that rounds to $${t}$ to the nearest ten?`, ...num(t - 5), worked: `$${t - 5}$ rounds up to $${t}$, but $${t - 6}$ rounds down: $${t - 5}$` }; },
        (rng) => { const t = 10 * ri(rng, 3, 9); return { clue: `What is the largest whole number that rounds to $${t}$ to the nearest ten?`, ...num(t + 4), worked: `$${t + 4}$ rounds down to $${t}$, but $${t + 5}$ rounds up: $${t + 4}$` }; },
        (rng) => { const L = [notFive(rng, 11, 39), notFive(rng, 11, 39), notFive(rng, 11, 39)]; const s = L.reduce((x, y) => x + near(y, 10), 0); return { clue: `Estimate $${L.join(' + ')}$ by rounding each number to the nearest ten.`, ...num(s), worked: `$${L.map(x => near(x, 10)).join(' + ')} = ${s}$` }; },
        (rng) => { const a = notFive(rng, 31, 59), b = notFive(rng, 21, 49), t = 10 * ri(rng, 7, 11); const e = near(a, 10) + near(b, 10); if (e === t) return null; return { clue: `Use rounding to decide: is $${a} + ${b}$ more or less than $${t}$?`, answer: e > t ? 'More' : 'Less', worked: `About $${near(a, 10)} + ${near(b, 10)} = ${e}$, which is ${e > t ? 'more' : 'less'} than $${t}$; exactly $${a + b}$` }; },
        (rng) => { const n = notFive(rng, 101, 199); return { clue: `${who(rng)} counted $${n}$ cars. Round the number to the nearest ten.`, ...num(near(n, 10)), worked: `The ones digit is $${n % 10}$: $${near(n, 10)}$` }; },
        (rng) => { const p = notFive(rng, 11, 29), n = ri(rng, 2, 4); return { clue: `A toy costs $\\$${p}$. About how much do $${n}$ toys cost, rounding the price to the nearest ten dollars?`, ...money(near(p, 10) * n), worked: `$\\$${near(p, 10)} \\times ${n} = \\$${near(p, 10) * n}$` }; },
    ],
};
const roundS2 = {
    Easy: [
        (rng) => { const n = ri(rng, 101, 999); if (n % 10 === 5) return null; return { clue: `Round $${n}$ to the nearest ten.`, ...num(near(n, 10)), worked: `Look at the ones digit: $${near(n, 10)}$` }; },
        (rng) => { const n = ri(rng, 101, 999); if (Math.floor(n / 10) % 10 === 5) return null; return { clue: `Round $${n}$ to the nearest hundred.`, ...num(near(n, 100)), worked: `Look at the tens digit, $${Math.floor(n / 10) % 10}$: $${near(n, 100)}$` }; },
        (rng) => { const n = ri(rng, 1001, 9999); if (Math.floor(n / 100) % 10 === 5) return null; return { clue: `Round $${fmt(n)}$ to the nearest thousand.`, ...num(near(n, 1000)), worked: `Look at the hundreds digit, $${Math.floor(n / 100) % 10}$: $${fmt(near(n, 1000))}$` }; },
        (rng) => { const h = 100 * ri(rng, 1, 8), n = h + 10 * ri(rng, 1, 9); if (n % 100 === 50) return null; return { clue: 'Round the marked number to the nearest hundred.', ...num(near(n, 100)), diagram: line(h, h + 100, 10, [{ v: n, s: String(n) }], 5), worked: `$${n}$ is nearer $${near(n, 100)}$` }; },
        (rng) => { const n = ri(rng, 101, 999), h = Math.floor(n / 100) * 100; return { clue: `Between which two hundreds is $${n}$?`, answer: `${h} and ${h + 100}`, worked: `$${h} < ${n} < ${h + 100}$` }; },
        (rng) => { const k = ri(rng, 1, 8), n = 1000 * k + 100 * ri(rng, 1, 9) + ri(rng, 0, 99); if (Math.floor(n / 100) % 10 === 5) return null; const c = near(n, 1000); return { clue: `Is $${fmt(n)}$ closer to $${fmt(1000 * k)}$ or $${fmt(1000 * (k + 1))}$?`, ...num(c), worked: `The hundreds digit is $${Math.floor(n / 100) % 10}$: $${fmt(c)}$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 110, 480), b = ri(rng, 110, 480); if (a % 100 === 50 || b % 100 === 50) return null; const e = near(a, 100) + near(b, 100); return { clue: `Estimate $${a} + ${b}$ by rounding to the nearest hundred.`, ...num(e), worked: `$${near(a, 100)} + ${near(b, 100)} = ${e}$` }; },
        (rng) => { const a = rc(rng, [19, 29, 31, 49, 51, 61, 79, 98]), b = ri(rng, 3, 9); const e = near(a, 10) * b; return { clue: `Estimate $${a} \\times ${b}$ by rounding $${a}$ to the nearest ten.`, ...num(e), worked: `$${near(a, 10)} \\times ${b} = ${e}$` }; },
        (rng) => { const h = 100 * ri(rng, 2, 8), L = shuffled(rng, [h - 30, h + 40, h + 60, h - 70]); const y = L.filter(n => near(n, 100) === h).sort((a, b) => a - b); return { clue: `Which of these round to $${h}$ to the nearest hundred: ${L.map(n => `$${n}$`).join(', ')}?`, answer: y.join(', '), worked: `From $${h - 50}$ to $${h + 49}$ rounds to $${h}$: ${y.join(', ')}` }; },
        (rng) => { const n = ri(rng, 10001, 99999); if (Math.floor(n / 100) % 10 === 5) return null; return { clue: `Round $${fmt(n)}$ to the nearest thousand.`, ...num(near(n, 1000)), worked: `The hundreds digit is $${Math.floor(n / 100) % 10}$: $${fmt(near(n, 1000))}$` }; },
        (rng) => { const n = ri(rng, 12001, 48999); if (Math.floor(n / 100) % 10 === 5) return null; return { clue: `A crowd of $${fmt(n)}$ people came to a game. Round the crowd to the nearest thousand.`, ...num(near(n, 1000)), worked: `$${fmt(n)}$ rounds to $${fmt(near(n, 1000))}$` }; },
        (rng) => { const k = ri(rng, 1, 8), n = 1000 * k + 950 + ri(rng, 0, 4); return { clue: `Round $${fmt(n)}$ to the nearest hundred.`, ...num(near(n, 100)), worked: `The tens digit is $5$, so round up to $${fmt(near(n, 100))}$` }; },
    ],
    Hard: [
        (rng) => { const h = 100 * ri(rng, 3, 9); return { clue: `What is the smallest whole number that rounds to $${h}$ to the nearest hundred?`, ...num(h - 50), worked: `$${h - 50}$ rounds up to $${h}$: $${h - 50}$` }; },
        (rng) => { const h = 100 * ri(rng, 3, 9); return { clue: `What is the largest whole number that rounds to $${h}$ to the nearest hundred?`, ...num(h + 49), worked: `$${h + 49}$ rounds down; $${h + 50}$ would round up: $${h + 49}$` }; },
        (rng) => { const t = 10 * ri(rng, 20, 60); return { clue: `A number rounded to the nearest ten is $${t}$. What is the smallest it could be?`, ...num(t - 5), worked: `$${t - 5}$ rounds up to $${t}$: $${t - 5}$` }; },
        (rng) => { const n = 1000 * ri(rng, 2, 8) - ri(rng, 1, 4); return { clue: `Round $${fmt(n)}$ to the nearest ten.`, ...num(near(n, 10)), worked: `Rounding up carries into the thousands: $${fmt(near(n, 10))}$` }; },
        (rng) => { const a = ri(rng, 510, 890), b = ri(rng, 210, 480); if (a % 100 === 50 || b % 100 === 50) return null; const e = near(a, 100) - near(b, 100); return { clue: `Estimate $${a} - ${b}$ to the nearest hundred, then work it out exactly.`, answer: `${e}, ${a - b}`, answerDisplay: `About $${e}$; exactly $${a - b}$`, worked: `$${near(a, 100)} - ${near(b, 100)} = ${e}$; exactly $${a - b}$` }; },
        (rng) => { const p = rc(rng, [19, 29, 39, 49]), n = ri(rng, 3, 6); return { clue: `${who(rng)} buys $${n}$ games at $\\$${p}$ each. Round the price to estimate the total cost.`, ...money(near(p, 10) * n), worked: `$\\$${near(p, 10)} \\times ${n} = \\$${near(p, 10) * n}$` }; },
    ],
};
const roundS3 = {
    Easy: [
        (rng) => { const [p, w] = rc(rng, [[1000, 'thousand'], [10000, 'ten thousand'], [100000, 'hundred thousand']]), n = ri(rng, 100000, 9999999); if (Math.floor(n / (p / 10)) % 10 === 5) return null; return { clue: `Round $${fmt(n)}$ to the nearest ${w}.`, ...num(near(n, p)), worked: `Look at the digit to the right of the ${w}s: $${fmt(near(n, p))}$` }; },
        (rng) => { const x = dec(ri(rng, 11, 99) + ri(rng, 1, 9) / 10); if (Math.round(x * 10) % 10 === 5) return null; return { clue: `Round $${x}$ to the nearest whole number.`, ...num(Math.round(x)), worked: `The tenths digit is $${Math.round(x * 10) % 10}$: $${Math.round(x)}$` }; },
        (rng) => { const x = dec(ri(rng, 1, 30) + ri(rng, 1, 99) / 100); if (Math.round(x * 100) % 10 === 5) return null; return { clue: `Round $${x}$ to one decimal place.`, answer: D(nearD(x, 1)), worked: `Look at the hundredths digit: $${nearD(x, 1)}$` }; },
        (rng) => { const n = ri(rng, 1000000, 9999999); if (Math.floor(n / 100000) % 10 === 5) return null; return { clue: `Round $${fmt(n)}$ to the nearest million.`, ...num(near(n, 1e6)), worked: `The hundred thousands digit is $${Math.floor(n / 100000) % 10}$: $${fmt(near(n, 1e6))}$` }; },
        (rng) => { const c = ri(rng, 1001, 9999) / 100; if (Math.round(c * 100) % 100 === 50) return null; return { clue: `Round $\\$${c.toFixed(2)}$ to the nearest dollar.`, ...money(Math.round(c)), worked: `$${Math.round(c * 100) % 100}$ cents ${Math.round(c * 100) % 100 < 50 ? 'rounds down' : 'rounds up'}: $\\$${Math.round(c)}$` }; },
        (rng) => { const n = ri(rng, 10001, 99999); if (Math.floor(n / 1000) % 10 === 5) return null; return { clue: `Round $${fmt(n)}$ to the nearest ten thousand.`, ...num(near(n, 10000)), worked: `The thousands digit is $${Math.floor(n / 1000) % 10}$: $${fmt(near(n, 10000))}$` }; },
    ],
    Medium: [
        (rng) => { const x = dec(ri(rng, 1, 20) + ri(rng, 1, 999) / 1000); if (Math.round(x * 1000) % 10 === 5 || Math.round(x * 1000) % 10 === 0) return null; return { clue: `Round $${x}$ to two decimal places.`, answer: D(nearD(x, 2)), worked: `Look at the thousandths digit: $${nearD(x, 2)}$` }; },
        (rng) => { const a = dec(ri(rng, 2, 9) + rc(rng, [0.8, 0.9, 0.1, 0.2])), b = ri(rng, 3, 9); return { clue: `Estimate $${a} \\times ${b}$ by rounding $${a}$ to the nearest whole number.`, ...num(Math.round(a) * b), worked: `$${Math.round(a)} \\times ${b} = ${Math.round(a) * b}$` }; },
        (rng) => { const n = ri(rng, 1200000, 8900000), t = rc(rng, ['Brisbane', 'Perth', 'a state', 'a city']); if (Math.floor(n / 10000) % 10 === 5) return null; return { clue: `The population of ${t} is $${fmt(n)}$. Round it to the nearest hundred thousand.`, ...num(near(n, 100000)), worked: `The ten thousands digit is $${Math.floor(n / 10000) % 10}$: $${fmt(near(n, 100000))}$` }; },
        (rng) => { const x = dec(ri(rng, 10, 99) / 10 + ri(rng, 1, 9) / 100); if (Math.round(x * 100) % 10 === 5) return null; return { clue: `Round $${x}$ to the nearest tenth.`, answer: D(nearD(x, 1)), worked: `The hundredths digit is $${Math.round(x * 100) % 10}$: $${nearD(x, 1)}$` }; },
        (rng) => { const a = ri(rng, 1, 9) * 100 + ri(rng, 1, 9) * 10 + ri(rng, 1, 4), b = ri(rng, 2, 6) * 100 - ri(rng, 1, 4); const e = near(a, 100) + near(b, 100); return { clue: `Estimate $${a} + ${b}$ by rounding to the nearest hundred.`, ...num(e), worked: `$${near(a, 100)} + ${near(b, 100)} = ${e}$` }; },
        (rng) => { const L = [ri(rng, 3, 9) + rc(rng, [0.95, 0.2, 0.15, 0.8]), ri(rng, 3, 9) + rc(rng, [0.1, 0.9, 0.3, 0.75])].map(dec); const e = L.reduce((t, v) => t + Math.round(v), 0); return { clue: `Estimate $\\$${L[0].toFixed(2)} + \\$${L[1].toFixed(2)}$ to the nearest dollar.`, ...money(e), worked: `$\\$${Math.round(L[0])} + \\$${Math.round(L[1])} = \\$${e}$` }; },
    ],
    Hard: [
        (rng) => { const x = dec(ri(rng, 2, 9) + ri(rng, 1, 9) / 10); return { clue: `What is the smallest number with two decimal places that rounds to $${x}$ to one decimal place?`, answer: D(dec(x - 0.05)), worked: `$${dec(x - 0.05)}$ rounds up to $${x}$: $${dec(x - 0.05)}$` }; },
        (rng) => { const m = ri(rng, 2, 9); return { clue: `What is the largest whole number that rounds to $${fmt(m * 1e6)}$ to the nearest million?`, ...num(m * 1e6 + 499999), worked: `Anything below $${fmt(m * 1e6 + 500000)}$ rounds down: $${fmt(m * 1e6 + 499999)}$` }; },
        (rng) => { const a = 100 * ri(rng, 2, 6) - ri(rng, 1, 3), b = 10 * ri(rng, 3, 8) + rc(rng, [1, -1]); const e = near(a, 100) * near(b, 10); return { clue: `Estimate $${a} \\times ${b}$ by rounding $${a}$ to the nearest hundred and $${b}$ to the nearest ten.`, ...num(e), worked: `$${near(a, 100)} \\times ${near(b, 10)} = ${fmt(e)}$` }; },
        (rng) => { const w = ri(rng, 2, 8), x = dec(w + 0.995 + ri(rng, 0, 4) / 1000); return { clue: `Round $${x}$ to two decimal places.`, answer: D(w + 1), answerDisplay: `${w + 1}.00`, worked: `Rounding up carries all the way: $${w + 1}.00$, that is $${w + 1}$` }; },
        (rng) => { const d = ri(rng, 3, 9), q = 100 * ri(rng, 3, 9), n = d * q + ri(rng, -20, 20); return { clue: `Estimate $${fmt(n)} \\div ${d}$ by rounding $${fmt(n)}$ to a number that divides easily by $${d}$.`, ...num(q), worked: `$${fmt(d * q)} \\div ${d} = ${q}$` }; },
        (rng) => { const p = dec(ri(rng, 3, 9) + 0.95), n = ri(rng, 4, 9); return { clue: `${who(rng)} buys $${n}$ books at $\\$${p.toFixed(2)}$ each. Round the price to the nearest dollar to estimate the total.`, ...money(Math.round(p) * n), worked: `$\\$${Math.round(p)} \\times ${n} = \\$${Math.round(p) * n}$` }; },
    ],
};
export const rounding = byRank({ 1: roundS1, 2: roundS2, 3: roundS3 });

// ─── Decimals ────────────────────────────────────────────────────────────────
const grid = (n, shade) => ({ type: 'decimal-grid', essential: true, n, shade });
const decS2 = {
    Easy: [
        (rng) => { const k = ri(rng, 1, 9); return { clue: 'The strip is cut into tenths. What decimal is shaded?', answer: D(k / 10), diagram: grid(10, k), worked: `$${k}$ ${k === 1 ? 'tenth is' : 'tenths are'} shaded: $${D(k / 10)}$` }; },
        (rng) => { const k = ri(rng, 1, 9), w = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][k - 1]; return { clue: `Write ${w} ${k === 1 ? 'tenth' : 'tenths'} as a decimal.`, answer: D(k / 10), worked: `One place after the point: $${D(k / 10)}$` }; },
        (rng) => { const k = ri(rng, 11, 99); if (k % 10 === 0) return null; return { clue: `How many hundredths are in $${D(k / 100)}$?`, ...num(k), worked: `$${D(k / 100)}$ is $${k}$ hundredths` }; },
        (rng) => { const k = ri(rng, 1, 9); return { clue: 'What decimal does the mark show?', answer: D(k / 10), diagram: line(0, 1, 0.1, [{ v: k / 10, s: '?' }], 10), worked: `Each step is $0.1$: $${k}$ steps is $${D(k / 10)}$` }; },
        (rng) => { const w = ri(rng, 1, 9), t = ri(rng, 1, 9), h = ri(rng, 1, 9), x = dec(w + t / 10 + h / 100), p = rc(rng, [['tenths', t], ['hundredths', h]]); return { clue: `What is the digit in the ${p[0]} place of $${x}$?`, ...num(p[1]), worked: `${p[0] === 'tenths' ? 'First' : 'Second'} digit after the point: $${p[1]}$` }; },
        (rng) => { const [a, b] = shuffled(rng, [ri(rng, 1, 4), ri(rng, 5, 9)]); return { clue: `Which is larger, $${D(a / 10)}$ or $${D(b / 10)}$?`, answer: D(Math.max(a, b) / 10), worked: `$${Math.max(a, b)}$ tenths is more than $${Math.min(a, b)}$ ${Math.min(a, b) === 1 ? 'tenth' : 'tenths'}: $${D(Math.max(a, b) / 10)}$` }; },
    ],
    Medium: [
        (rng) => { const t = ri(rng, 1, 8), x = dec(t / 10 + 0.09); return { clue: `Count on in hundredths from $${D(x - 0.02)}$: $${D(x - 0.02)}$, $${D(x - 0.01)}$, $${x}$. What comes next?`, answer: D(x + 0.01), worked: `Add one hundredth: $${x} + 0.01 = ${D(x + 0.01)}$` }; },
        (rng) => { const k = ri(rng, 1, 9); return { clue: `Are $${D(k / 10)}$ and $${D(k / 10)}0$ the same amount?`, answer: 'Yes', worked: `$${k}$ tenths is $${10 * k}$ hundredths: yes` }; },
        (rng) => { const k = ri(rng, 11, 89); if (k % 10 === 0) return null; return { clue: 'The square is cut into hundredths. What decimal is shaded?', answer: D(k / 100), diagram: grid(100, k), worked: `$${k}$ of $100$ are shaded: $${D(k / 100)}$` }; },
        (rng) => { const t = ri(rng, 3, 8), h = ri(rng, 10 * t - 9, 10 * t + 9); if (h % 10 === 0) return null; const a = t / 10, b = h / 100; return { clue: `Which is larger, $${D(a)}$ or $${D(b)}$?`, answer: D(Math.max(a, b)), worked: `Write both in hundredths: $${10 * t}$ and $${h}$: $${D(Math.max(a, b))}$` }; },
        (rng) => { const L = shuffled(rng, [ri(rng, 1, 3) / 10, ri(rng, 41, 59) / 100, ri(rng, 7, 9) / 10].map(dec)); const o = [...L].sort((a, b) => a - b); return { clue: `Order from smallest to largest: ${L.map(x => `$${x}$`).join(', ')}.`, answer: o.map(D).join(', '), worked: `In hundredths: ${L.map(x => `$${Math.round(x * 100)}$`).join(', ')}: ${o.map(D).join(', ')}` }; },
        (rng) => { const k = ri(rng, 1, 9); return { clue: `A ribbon is $\\frac{${k}}{10}$ of a metre long. Write its length in metres using a decimal point.`, answer: D(k / 10), answerDisplay: `${D(k / 10)} m`, unit: 'm', worked: `$${k}$ tenths of a metre: $${D(k / 10)}$ m` }; },
        (rng) => { const k = ri(rng, 11, 99); if (k % 10 === 0) return null; return { clue: `Write $\\frac{${k}}{100}$ as a decimal.`, answer: D(k / 100), worked: `$${k}$ hundredths: $${D(k / 100)}$` }; },
        (rng) => { const k = ri(rng, 1, 9); return { clue: 'What decimal does the mark show?', answer: D(1 + k / 10), diagram: line(1, 2, 0.1, [{ v: 1 + k / 10, s: '?' }], 10), worked: `$1$ and $${k}$ tenths: $${D(1 + k / 10)}$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 6, 8), L = shuffled(rng, [a / 10, (10 * a - ri(rng, 1, 9)) / 100, a / 100].map(dec)); const o = [...L].sort((x, y) => x - y); return { clue: `Order from smallest to largest: ${L.map(x => `$${x}$`).join(', ')}.`, answer: o.map(D).join(', '), worked: `In hundredths: ${L.map(x => `$${Math.round(x * 100)}$`).join(', ')}: ${o.map(D).join(', ')}` }; },
        (rng) => { const w = ri(rng, 1, 5), x = dec(w + 0.9 + ri(rng, 1, 9) / 100); return { clue: `What is $0.1$ more than $${x}$?`, answer: D(x + 0.1), worked: `Add one tenth: $${x} + 0.1 = ${D(x + 0.1)}$` }; },
        (rng) => { const a = dec(1 - ri(rng, 1, 3) / 10), b = dec(1 + ri(rng, 11, 29) / 100); const c = Math.abs(1 - a) < Math.abs(b - 1) ? a : b; return { clue: `Which is closer to $1$: $${a}$ or $${b}$?`, answer: D(c), worked: `$${a}$ is $${D(1 - a)}$ away and $${b}$ is $${D(b - 1)}$ away: $${D(c)}$` }; },
        (rng) => { const w = ri(rng, 1, 6), t = ri(rng, 1, 9); return { clue: `How many tenths are in $${w}.${t}$?`, ...num(10 * w + t), worked: `$${w}$ wholes are $${10 * w}$ tenths, plus $${t}$: $${10 * w + t}$` }; },
        (rng) => { const w = ri(rng, 1, 5), a = ri(rng, 6, 9), b = ri(rng, 1, 4), x = dec(w + a / 10), y = dec(w + 1 + b / 10); return { clue: `A plank is $${x}$ m long and a second plank is $${y}$ m long. How many tenths of a metre longer is the second plank?`, ...num(10 + b - a), worked: `$${10 * (w + 1) + b}$ tenths take away $${10 * w + a}$ tenths is $${10 + b - a}$ tenths` }; },
        (rng) => { const w = ri(rng, 1, 8), t = ri(rng, 2, 7); return { clue: `I have one decimal place. I am $${D(0.1)}$ less than $${w}.${t}$. What number am I?`, ...num((10 * w + t - 1) / 10), worked: `One tenth less than $${w}.${t}$ is $${w}.${t - 1}$` }; },
    ],
};
const decS3 = {
    Easy: [
        (rng) => { const x = dec(ri(rng, 1, 9) + ri(rng, 101, 999) / 1000); const th = Math.round(x * 1000) % 10; if (!th) return null; return { clue: `What is the digit in the thousandths place of $${x}$?`, ...num(th), worked: `Third digit after the point: $${th}$` }; },
        (rng) => { const k = ri(rng, 1, 9); return { clue: `Write $0.00${k}$ as a fraction.`, ...frac(k, 1000), worked: `$${k}$ thousandths: $\\frac{${k}}{1000}$` }; },
        (rng) => { const a = ri(rng, 41, 49) / 100, b = dec(a + ri(rng, -8, -1) / 1000 + 0.01); if (a === b) return null; return { clue: `Which is larger, $${D(a)}$ or $${D(b)}$?`, answer: D(Math.max(a, b)), worked: `In thousandths: $${Math.round(a * 1000)}$ and $${Math.round(b * 1000)}$: $${D(Math.max(a, b))}$` }; },
        (rng) => { const w = ri(rng, 1, 9), k = ri(rng, 11, 99); if (k % 10 === 0) return null; return { clue: `Write ${w} and ${k} thousandths as a decimal.`, answer: D(w + k / 1000), worked: `$${k}$ thousandths is $0.0${k}$: $${D(w + k / 1000)}$` }; },
        (rng) => { const x = dec(ri(rng, 1, 9) + ri(rng, 1, 9) / 10 + ri(rng, 1, 9) / 100 + ri(rng, 1, 9) / 1000), dg = Math.round(x * 100) % 10; return { clue: `What is the value of the digit $${dg}$ in the hundredths place of $${x}$?`, answer: D(dg / 100), worked: `$${dg}$ hundredths: $${D(dg / 100)}$` }; },
        (rng) => { const d = ri(rng, 2, 4), L = shuffled(rng, [d / 10, (11 * d) / 100, (101 * d) / 1000].map(dec)); const o = [...L].sort((a, b) => a - b); return { clue: `Order from smallest to largest: ${L.map(x => `$${x}$`).join(', ')}.`, answer: o.map(D).join(', '), worked: `In thousandths: ${L.map(x => `$${Math.round(x * 1000)}$`).join(', ')}: ${o.map(D).join(', ')}` }; },
    ],
    Medium: [
        (rng) => { const k = ri(rng, 1, 9); return { clue: 'What decimal does the mark show?', answer: D(k / 100), diagram: line(0, 0.1, 0.01, [{ v: k / 100, s: '?' }], 5), worked: `Each step is $0.01$: $${D(k / 100)}$` }; },
        (rng) => { const x = dec(ri(rng, 1, 5) + ri(rng, 1, 9) / 10 + 0.09 + 0.009); return { clue: `What is $0.001$ more than $${x}$?`, answer: D(x + 0.001), worked: `$${x} + 0.001 = ${D(x + 0.001)}$` }; },
        (rng) => { const L = shuffled(rng, [ri(rng, 1, 9) / 10, ri(rng, 11, 99) / 100, ri(rng, 101, 999) / 1000, ri(rng, 1, 9) / 1000].map(dec)); if (new Set(L).size < 4) return null; const o = [...L].sort((a, b) => a - b); return { clue: `Order from smallest to largest: ${L.map(x => `$${x}$`).join(', ')}.`, answer: o.map(D).join(', '), worked: `Write each with three places: ${L.map(x => `$${(x).toFixed(3)}$`).join(', ')}: ${o.map(D).join(', ')}` }; },
        (rng) => { const x = dec(ri(rng, 1, 9) + ri(rng, 1, 9) / 10 + ri(rng, 1, 9) / 100 + ri(rng, 1, 9) / 1000), dg = Math.floor(x * 1000) % 10; return { clue: `What is the value of the digit in the thousandths place of $${x}$?`, answer: D(dg / 1000), worked: `$${dg}$ thousandths: $${D(dg / 1000)}$` }; },
        (rng) => { const t = ri(rng, 2, 7), L = shuffled(rng, [dec(t / 10 + 0.05), dec((t + 1) / 10 + 0.04), dec(t / 10 + 0.005 + 0.1)]); const ok = L.find(x => x > t / 10 && x < (t + 1) / 10); return { clue: `Which number is between $${D(t / 10)}$ and $${D((t + 1) / 10)}$: ${L.map(x => `$${x}$`).join(', ')}?`, answer: D(ok), worked: `Only $${ok}$ is more than $${D(t / 10)}$ and less than $${D((t + 1) / 10)}$` }; },
        (rng) => { const [x, a, b] = rc(rng, [[0.25, 1, 4], [0.5, 1, 2], [0.75, 3, 4], [0.2, 1, 5], [0.4, 2, 5], [0.125, 1, 8]]); return { clue: `Write $${x}$ as a fraction in simplest form.`, ...frac(a, b), worked: `$${x} = \\frac{${Math.round(x * 1000)}}{1000} = \\frac{${a}}{${b}}$` }; },
    ],
    Hard: [
        (rng) => { const k = ri(rng, 1, 9); return { clue: `How many thousandths are in $${D(k / 10)}$?`, ...num(100 * k), worked: `One tenth is $100$ thousandths: $${k} \\times 100 = ${100 * k}$` }; },
        (rng) => { const a = ri(rng, 3, 9) / 10, b = dec(a - ri(rng, 1, 9) / 100); return { clue: `What is the difference between $${D(a)}$ and $${D(b)}$?`, answer: D(a - b), worked: `$${D(a)} - ${D(b)} = ${D(a - b)}$` }; },
        (rng) => { const ds = shuffled(rng, [ri(rng, 1, 3), ri(rng, 4, 6), ri(rng, 7, 9)]); const s = [...ds].sort((a, b) => a - b); return { clue: `Use the digits ${ds.join(', ')} once each to make the smallest decimal with three decimal places that is less than $1$.`, answer: D(Number(`0.${s.join('')}`)), worked: `Put the smallest digit first after the point: $0.${s.join('')}$` }; },
        (rng) => { const a = dec(ri(rng, 1, 4) + ri(rng, 1, 9) / 10), b = ri(rng, 1, 9) / 1000; return { clue: `Work out $${a} - ${D(b)}$.`, answer: D(a - b), worked: `$${a.toFixed(3)} - ${D(b)} = ${D(a - b)}$` }; },
        (rng) => { const [a, b] = shuffled(rng, [0.099, 0.1]); return { clue: `Which is larger: $${a}$ or $${b}$?`, answer: '0.1', worked: '$0.1 = 0.100$, which is more than $0.099$: $0.1$' }; },
        (rng) => { const n = ri(rng, 2, 9), x = dec(n / 1000); return { clue: `How many times smaller is $${D(x)}$ than $${n}$?`, ...num(1000), worked: `$${n} \\div 1000 = ${D(x)}$: $1000$ times smaller` }; },
    ],
};
export const decimals = byRank({ 2: decS2, 3: decS3 });

// ─── Factors, primes and squares (Stage 3) ───────────────────────────────────
const factorsOf = (n) => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0);
const isPrime = (n) => n > 1 && factorsOf(n).length === 2;
const factS3 = {
    Easy: [
        (rng) => { const n = rc(rng, [12, 18, 20, 24, 15, 16, 28, 30]); const f = factorsOf(n); return { clue: `List all the factors of $${n}$.`, answer: f.join(', '), worked: `In pairs that multiply to $${n}$: ${f.slice(0, Math.ceil(f.length / 2)).map(d => `$${d} \\times ${n / d}$`).join(', ')}` }; },
        (rng) => { const n = ri(rng, 11, 49); const p = isPrime(n); return { clue: `Is $${n}$ a prime number?`, answer: p ? 'Yes' : 'No', worked: p ? `Its only factors are $1$ and $${n}$: yes` : `$${n} = ${factorsOf(n)[1]} \\times ${n / factorsOf(n)[1]}$: no` }; },
        (rng) => { const n = ri(rng, 2, 12); return { clue: `What is $${n}^2$?`, ...num(n * n), worked: `$${n} \\times ${n} = ${n * n}$` }; },
        (rng) => { const k = ri(rng, 3, 9), n = k * ri(rng, 3, 12) + rc(rng, [0, 0, 1, 2]); const y = n % k === 0; return { clue: `Is $${n}$ a multiple of $${k}$?`, answer: y ? 'Yes' : 'No', worked: y ? `$${k} \\times ${n / k} = ${n}$: yes` : `$${n} \\div ${k}$ leaves a remainder of $${n % k}$: no` }; },
        (rng) => { const k = ri(rng, 3, 12); return { clue: `Write the first five multiples of $${k}$.`, answer: [1, 2, 3, 4, 5].map(i => i * k).join(', '), worked: `$${k} \\times 1$ to $${k} \\times 5$: ${[1, 2, 3, 4, 5].map(i => i * k).join(', ')}` }; },
        (rng) => { const p = rc(rng, [23, 29, 31, 37, 41, 43, 47]), L = shuffled(rng, [p, p - 2 === 21 || isPrime(p - 2) ? p + 2 : p - 2, p + 4].filter(x => !isPrime(x) || x === p)); if (L.length < 3) return null; return { clue: `Which of these is prime: ${L.map(x => `$${x}$`).join(', ')}?`, ...num(p), worked: `${L.filter(x => x !== p).map(x => `$${x} = ${factorsOf(x)[1]} \\times ${x / factorsOf(x)[1]}$`).join(', ')}; $${p}$ has only two factors` }; },
    ],
    Medium: [
        (rng) => { const [a, b, h] = rc(rng, [[12, 18, 6], [16, 24, 8], [15, 25, 5], [20, 30, 10], [14, 21, 7], [18, 24, 6], [24, 36, 12]]); return { clue: `What is the highest common factor of $${a}$ and $${b}$?`, ...num(h), worked: `Factors of $${a}$: ${factorsOf(a).join(', ')}; of $${b}$: ${factorsOf(b).join(', ')}. The highest in both is $${h}$` }; },
        (rng) => { const [a, b, l] = rc(rng, [[4, 6, 12], [3, 5, 15], [6, 8, 24], [4, 10, 20], [6, 9, 18], [8, 12, 24]]); return { clue: `What is the smallest number that is a multiple of both $${a}$ and $${b}$?`, ...num(l), worked: `Multiples of $${b}$: ${[1, 2, 3, 4].map(i => i * b).join(', ')}; the first that $${a}$ divides is $${l}$` }; },
        (rng) => { const n = rc(rng, [36, 24, 30, 48, 16, 40]), f = factorsOf(n); return { clue: `How many factors does $${n}$ have?`, ...num(f.length), worked: `${f.join(', ')}: $${f.length}$ factors` }; },
        (rng) => { const s = ri(rng, 4, 9) ** 2, L = shuffled(rng, [s, s - 1, s + rc(rng, [2, 3, 5])]); return { clue: `Which of these is a square number: ${L.map(x => `$${x}$`).join(', ')}?`, ...num(s), worked: `$${Math.sqrt(s)} \\times ${Math.sqrt(s)} = ${s}$` }; },
        (rng) => { const n = rc(rng, [51, 57, 91, 87, 39, 49, 53, 59, 61, 67]), p = isPrime(n); return { clue: `Is $${n}$ prime or composite?`, answer: p ? 'Prime' : 'Composite', worked: p ? `No whole number from $2$ to $7$ divides it: prime` : `$${n} = ${factorsOf(n)[1]} \\times ${n / factorsOf(n)[1]}$: composite` }; },
        (rng) => { const [a, b] = rc(rng, [[20, 30], [30, 40], [10, 20], [40, 50], [50, 60]]); const ps = Array.from({ length: b - a }, (_, i) => a + i).filter(isPrime); return { clue: `List the prime numbers between $${a}$ and $${b}$.`, answer: ps.join(', '), worked: `Check each odd number: ${ps.join(', ')}` }; },
    ],
    Hard: [
        (rng) => { const k = ri(rng, 3, 6), ps = [2, 3, 5, 7, 11, 13].slice(0, k), s = ps.reduce((a, b) => a + b, 0); return { clue: `What is the sum of the first $${k}$ prime numbers?`, ...num(s), worked: `$${ps.join(' + ')} = ${s}$` }; },
        (rng) => { const L = shuffled(rng, [rc(rng, [9, 25, 49, 4]), rc(rng, [12, 15, 18, 10]), rc(rng, [16, 20, 21, 14])]); const t = L.find(x => factorsOf(x).length === 3); if (!t) return null; return { clue: `Which of these has exactly three factors: ${L.map(x => `$${x}$`).join(', ')}?`, ...num(t), worked: `$${t}$ has factors ${factorsOf(t).join(', ')}` }; },
        (rng) => { const [s, a] = rc(rng, [[20, 7], [24, 5], [30, 7], [18, 5], [26, 3], [36, 13]]); return { clue: `Two prime numbers add to $${s}$. One of them is $${a}$. What is the other?`, ...num(s - a), worked: `$${s} - ${a} = ${s - a}$, which is prime` }; },
        (rng) => { const [a, b] = rc(rng, [[50, 70], [70, 90], [30, 40], [100, 130], [130, 160]]); const sq = Array.from({ length: 15 }, (_, i) => (i + 1) ** 2).filter(x => x > a && x < b); if (sq.length !== 1) return null; return { clue: `Which square number is between $${a}$ and $${b}$?`, ...num(sq[0]), worked: `$${Math.sqrt(sq[0])} \\times ${Math.sqrt(sq[0])} = ${sq[0]}$` }; },
        () => ({ clue: 'Is $1$ a prime number?', answer: 'No', worked: 'A prime has exactly two factors, and $1$ has only one: no' }),
        (rng) => { const m = rc(rng, [50, 100, 30, 80]), n = Math.floor(Math.sqrt(m)); return { clue: `How many square numbers are there from $1$ to $${m}$?`, ...num(n), worked: `$1^2$ up to $${n}^2 = ${n * n}$: $${n}$` }; },
    ],
};
export const factors = byRank({ 3: factS3 });

// ─── Negative numbers (Stage 3) ──────────────────────────────────────────────
const neg = (n) => (n < 0 ? `-${-n}` : String(n));
const temp = (n) => `$${neg(n)}\\,°\\text{C}$`;
const negS3 = {
    Easy: [
        (rng) => { const v = ri(rng, -9, -1); return { clue: 'What number does the mark show?', ...num(v), diagram: line(-10, 10, 1, [{ v, s: '?' }], 2), worked: `It is $${-v}$ to the left of $0$: $${neg(v)}$` }; },
        (rng) => { const a = ri(rng, -8, -1), b = ri(rng, 1, 8); const [x, y] = shuffled(rng, [a, b]); return { clue: `Which is colder: ${temp(x)} or ${temp(y)}?`, answer: neg(a), answerDisplay: `${neg(a)} °C`, worked: `Below zero is colder: $${neg(a)}$ °C` }; },
        (rng) => { const L = shuffled(rng, [ri(rng, -9, -5), ri(rng, -4, -1), ri(rng, 1, 9)]); const o = [...L].sort((a, b) => a - b); return { clue: `Order from smallest to largest: ${L.map(x => `$${neg(x)}$`).join(', ')}.`, answer: o.map(neg).join(', '), worked: `Further left on the number line is smaller: ${o.map(neg).join(', ')}` }; },
        (rng) => { const a = ri(rng, 0, 4), b = ri(rng, a + 1, a + 6); return { clue: `What number is $${b}$ less than $${a}$?`, ...num(a - b), worked: `Count back $${b}$ from $${a}$: $${neg(a - b)}$` }; },
        (rng) => { const t = ri(rng, 1, 6), f = ri(rng, t + 1, t + 6); return { clue: `The temperature is ${temp(t)}. It falls by $${f}$ degrees. What is it now?`, ...num(t - f), answerDisplay: `${neg(t - f)} °C`, worked: `$${t} - ${f} = ${neg(t - f)}$ °C` }; },
        (rng) => { const [a, b] = shuffled(rng, [ri(rng, -9, -5), ri(rng, -4, -1)]); return { clue: `Which is greater, $${neg(a)}$ or $${neg(b)}$?`, ...num(Math.max(a, b)), worked: `$${neg(Math.max(a, b))}$ is closer to $0$, so it is greater: $${neg(Math.max(a, b))}$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, -8, -1), b = ri(rng, 1, 9); return { clue: `How many degrees warmer is ${temp(b)} than ${temp(a)}?`, ...num(b - a), worked: `$${-a}$ up to $0$, then $${b}$ more: $${-a} + ${b} = ${b - a}$` }; },
        (rng) => { const s = ri(rng, -6, -2), u = ri(rng, 3, 9); return { clue: `Start at $${neg(s)}$ on a number line and move $${u}$ to the right. Where do you land?`, ...num(s + u), diagram: line(-10, 10, 1, [{ v: s, s: neg(s) }], 2), worked: `$${neg(s)} + ${u} = ${neg(s + u)}$` }; },
        (rng) => { const s = ri(rng, 1, 4), d = ri(rng, s + 2, s + 7); return { clue: `Start at $${s}$ and count back $${d}$. Where do you finish?`, ...num(s - d), worked: `$${s} - ${d} = ${neg(s - d)}$` }; },
        (rng) => { const L = shuffled(rng, [ri(rng, -9, -7), ri(rng, -6, -4), ri(rng, -3, -1), ri(rng, 0, 5)]); const o = [...L].sort((a, b) => a - b); return { clue: `Order from largest to smallest: ${L.map(x => `$${neg(x)}$`).join(', ')}.`, answer: [...o].reverse().map(neg).join(', '), worked: `Furthest right first: ${[...o].reverse().map(neg).join(', ')}` }; },
        (rng) => { const a = ri(rng, -8, -2), h = ri(rng, 2, 5); const b = a + 2 * h; return { clue: `What number is halfway between $${neg(a)}$ and $${neg(b)}$?`, ...num(a + h), worked: `They are $${2 * h}$ apart, so go $${h}$ from $${neg(a)}$: $${neg(a + h)}$` }; },
        (rng) => { const f = ri(rng, -3, -1), u = ri(rng, 3, 8); return { clue: `A lift is on level $${neg(f)}$ below the ground floor (level $0$). It goes up $${u}$ levels. Which level is it on now?`, ...num(f + u), worked: `$${neg(f)} + ${u} = ${f + u}$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, -9, -6), b = ri(rng, -5, -1); return { clue: `What is the difference between $${neg(a)}$ and $${neg(b)}$?`, ...num(b - a), worked: `Count up from $${neg(a)}$ to $${neg(b)}$: $${b - a}$` }; },
        (rng) => { const t = ri(rng, 1, 6), e = ri(rng, -7, -1); return { clue: `Overnight the temperature went from ${temp(t)} to ${temp(e)}. By how many degrees did it fall?`, ...num(t - e), worked: `$${t}$ down to $0$, then $${-e}$ more: $${t} + ${-e} = ${t - e}$` }; },
        (rng) => { const o = ri(rng, 10, 40), d = ri(rng, o + 10, o + 60); return { clue: `A bank account has $\\$${o}$. ${who(rng)} spends $\\$${d}$. What is the balance now?`, answer: neg(o - d), answerDisplay: `-$${d - o}`, worked: `$${o} - ${d} = ${neg(o - d)}$, so $\\$${d - o}$ is owed` }; },
        (rng) => { const c = ri(rng, -4, 2), k = ri(rng, 3, 5); return { clue: `Which two numbers are $${k}$ away from $${neg(c)}$ on a number line?`, answer: `${neg(c - k)} and ${neg(c + k)}`, worked: `$${neg(c)} - ${k} = ${neg(c - k)}$ and $${neg(c)} + ${k} = ${neg(c + k)}$` }; },
        (rng) => { const s = ri(rng, 4, 8), k = ri(rng, 2, 3); const seq = [0, 1, 2, 3].map(i => s - k * i); return { clue: `Continue the pattern: ${seq.map(x => `$${neg(x)}$`).join(', ')}, …. What comes next?`, ...num(s - 4 * k), worked: `Subtract $${k}$ each time: $${neg(s - 3 * k)} - ${k} = ${neg(s - 4 * k)}$` }; },
        (rng) => { const a = ri(rng, -12, -5), b = ri(rng, 15, 30); return { clue: `The coldest day was ${temp(a)} and the hottest was ${temp(b)}. What was the range of temperatures?`, ...num(b - a), worked: `$${b} - (${neg(a)}) = ${b} + ${-a} = ${b - a}$ degrees` }; },
    ],
};
export const negatives = byRank({ 3: negS3 });

// ─── Percentages (Stage 3) ───────────────────────────────────────────────────
const BENCH = [[50, 1, 2, '0.5'], [25, 1, 4, '0.25'], [75, 3, 4, '0.75'], [10, 1, 10, '0.1'], [20, 1, 5, '0.2'], [100, 1, 1, '1']];
const pctS3 = {
    Easy: [
        (rng) => { const [p, a, b] = rc(rng, BENCH.slice(0, 5)); return { clue: `Write $${p}\\%$ as a fraction in simplest form.`, ...frac(a, b), worked: `$${p}\\% = \\frac{${p}}{100} = \\frac{${a}}{${b}}$` }; },
        (rng) => { const [p, , , d] = rc(rng, BENCH); return { clue: `Write $${p}\\%$ as a decimal.`, answer: d, worked: `$${p} \\div 100 = ${d}$` }; },
        (rng) => { const [p, a, b] = rc(rng, BENCH.slice(0, 5)); return { clue: `Write $\\frac{${a}}{${b}}$ as a percentage.`, ...pct(p), worked: `$\\frac{${a}}{${b}} = \\frac{${p}}{100} = ${p}\\%$` }; },
        (rng) => { const k = ri(rng, 11, 89); if (k % 10 === 0) return null; return { clue: 'What percentage of the square is shaded?', ...pct(k), diagram: grid(100, k), worked: `$${k}$ of $100$ squares: $${k}\\%$` }; },
        (rng) => { const k = ri(rng, 1, 9); return { clue: `What percentage is $${D(k / 10)}$?`, ...pct(10 * k), worked: `$${D(k / 10)} \\times 100 = ${10 * k}\\%$` }; },
        (rng) => { const k = ri(rng, 11, 99); return { clue: `Write $${D(k / 100)}$ as a percentage.`, ...pct(k), worked: `$${D(k / 100)} = \\frac{${k}}{100} = ${k}\\%$` }; },
    ],
    Medium: [
        (rng) => { const n = 2 * ri(rng, 10, 90); return { clue: `Find $50\\%$ of $${n}$.`, ...num(n / 2), worked: `Half of $${n}$ is $${n / 2}$` }; },
        (rng) => { const n = 4 * ri(rng, 5, 40); return { clue: `${who(rng)} has $${n}$ stickers and gives away $25\\%$ of them. How many stickers is that?`, ...num(n / 4), worked: `A quarter of $${n}$: $${n} \\div 4 = ${n / 4}$` }; },
        (rng) => { const n = 10 * ri(rng, 3, 90); return { clue: `A tank holds $${n}$ litres. How many litres is $10\\%$ of the tank?`, ...num(n / 10), worked: `$${n} \\div 10 = ${n / 10}$` }; },
        (rng) => { const n = 4 * ri(rng, 5, 30); return { clue: `A runner has finished $75\\%$ of a $${n}$ km race. How many kilometres is that?`, ...num(3 * n / 4), worked: `$\\frac{1}{4}$ of $${n}$ is $${n / 4}$, so $\\frac{3}{4}$ is $${3 * n / 4}$` }; },
        (rng) => { const n = 5 * ri(rng, 4, 40); return { clue: `A school has $${n}$ students and $20\\%$ of them ride a bike to school. How many students is that?`, ...num(n / 5), worked: `$20\\% = \\frac{1}{5}$: $${n} \\div 5 = ${n / 5}$` }; },
        (rng) => { const p = 10 * ri(rng, 2, 15); return { clue: `A shirt costs $\\$${p}$. It has $10\\%$ off. How much is taken off the price?`, ...money(p / 10), worked: `$10\\%$ of $\\$${p}$ is $\\$${p / 10}$` }; },
    ],
    Hard: [
        (rng) => { const p = 4 * ri(rng, 5, 30); return { clue: `A game costs $\\$${p}$. It is $25\\%$ off. What is the sale price?`, ...money(3 * p / 4), worked: `$25\\%$ of $\\$${p}$ is $\\$${p / 4}$; $\\$${p} - \\$${p / 4} = \\$${3 * p / 4}$` }; },
        (rng) => { const [p, a, b] = rc(rng, [[30, 1, 4], [20, 1, 4], [60, 1, 2], [40, 1, 2], [70, 3, 4], [80, 3, 4]]); const fv = (100 * a) / b; return { clue: `Which is larger: $${p}\\%$ or $\\frac{${a}}{${b}}$?`, answer: p > fv ? `${p}%` : `${a}/${b}`, answerDisplay: p > fv ? `${p}%` : `$\\frac{${a}}{${b}}$`, worked: `$\\frac{${a}}{${b}} = ${fv}\\%$, so ${p > fv ? `$${p}\\%$` : `$\\frac{${a}}{${b}}$`} is larger` }; },
        (rng) => { const v = shuffled(rng, [[0.4, '0.4'], [0.45, '45%'], [0.3, '3/10']]); const o = [...v].sort((a, b) => a[0] - b[0]).map(x => x[1]); return { clue: `Order from smallest to largest: ${v.map(x => (x[1] === '3/10' ? '$\\frac{3}{10}$' : x[1] === '45%' ? '$45\\%$' : '$0.4$')).join(', ')}.`, answer: o.join(', '), worked: 'As percentages: $\\frac{3}{10} = 30\\%$, $0.4 = 40\\%$, $45\\%$' }; },
        (rng) => { const [a, b] = rc(rng, [[12, 20], [9, 25], [18, 50], [7, 10], [3, 5], [16, 40]]); const p = (100 * a) / b; return { clue: `${who(rng)} scored $${a}$ out of $${b}$ on a quiz. What percentage is that?`, ...pct(p), worked: `$\\frac{${a}}{${b}} = \\frac{${p}}{100} = ${p}\\%$` }; },
        (rng) => { const [n, p] = rc(rng, [[25, 40], [30, 20], [20, 35], [40, 25], [50, 30]]); const k = (n * p) / 100; return { clue: `In a class of $${n}$ students, $${p}\\%$ walk to school. How many students walk?`, ...num(k), worked: `$${p}\\%$ of $${n} = ${k}$` }; },
        (rng) => { const [n, k] = rc(rng, [[50, 15], [40, 10], [20, 5], [80, 20], [60, 12]]); const p = (100 * k) / n; return { clue: `What percentage of $${n}$ is $${k}$?`, ...pct(p), worked: `$\\frac{${k}}{${n}} = \\frac{${p}}{100} = ${p}\\%$` }; },
    ],
};
export const percentages = byRank({ 3: pctS3 });
