// =============================================================
// generators/topics/primary/addSubtract.js
// Addition and subtraction for Stages 1 to 3: number bonds and counting on (Stage 1), mental
// strategies, written methods, missing numbers, word problems with money and estimation, and
// decimals (Stage 3). The focus areas this answers: Combining and separating quantities (Stage 1)
// and Additive relations (Stages 2 and 3).
//
// Numbers are sized by the stage's level (shared/primary.js): sums to 100 in Stage 1, to 999 in
// Stage 2 for mental work and four digits for written work, and to six digits in Stage 3.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, fmt, numAnswer, shuffled } from '../../shared/primary.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const money = (c) => `\\$${(c / 100).toFixed(2)}`;
const moneyPlain = (c) => `$${(c / 100).toFixed(2)}`;
const dec = (x) => Math.round(x * 1000) / 1000;

// A sum split by place value: 347 + 285 = 500 + 120 + 12 = 632.
function splitAdd(a, b) {
    const places = [];
    for (let p = 10 ** (String(Math.max(a, b)).length - 1); p >= 1; p /= 10) {
        const x = Math.floor(a / p) % 10 * p, y = Math.floor(b / p) % 10 * p;
        if (x + y) places.push(x + y);
    }
    return places.length > 1 ? `$${fmt(a)} + ${fmt(b)} = ${places.map(fmt).join(' + ')} = ${fmt(a + b)}$` : `$${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}$`;
}
// A difference found by counting up from the smaller number to the next round number, then to the larger.
function countUp(a, b) {
    const step = 10 ** Math.max(1, String(b).length - 1), r = Math.ceil(b / step) * step;
    if (r === b || r >= a) return `$${fmt(b)} + ${fmt(a - b)} = ${fmt(a)}$, so $${fmt(a)} - ${fmt(b)} = ${fmt(a - b)}$`;
    return `Count up: $${fmt(b)} + ${fmt(r - b)} = ${fmt(r)}$, then $${fmt(r)} + ${fmt(a - r)} = ${fmt(a)}$. The difference is $${fmt(r - b)} + ${fmt(a - r)} = ${fmt(a - b)}$`;
}

// The written-method range for a stage: Stage 2 adds 2- to 4-digit numbers, Stage 3 up to 6 digits.
const writtenRange = (lvl) => (lvl.rank === 2 ? [100, 9999] : [1000, 999999]);

// ─── Mental strategies (number bonds and counting in Stage 1) ────────────────
const mentalS1 = {
    Easy: [
        (rng) => { const a = ri(rng, 1, 9); return { clue: `How many more counters are needed to fill the ten frame?`, answer: String(10 - a), diagram: { type: 'ten-frame', essential: true, counts: [a] }, worked: `$${a} + ${10 - a} = 10$` }; },
        (rng) => { const a = ri(rng, 1, 9); return { clue: `Complete the number bond: $${a} + \\square = 10$.`, answer: String(10 - a), worked: `$${a} + ${10 - a} = 10$` }; },
        (rng) => { const a = ri(rng, 6, 15), b = ri(rng, 2, 4); return { clue: `Count on from $${a}$: what is $${a} + ${b}$?`, answer: String(a + b), worked: `Start at $${a}$ and count on $${b}$: ${Array.from({ length: b }, (_, i) => `$${a + i + 1}$`).join(', ')}` }; },
        (rng) => { const a = ri(rng, 8, 20), b = ri(rng, 2, 4); return { clue: `Count back from $${a}$: what is $${a} - ${b}$?`, answer: String(a - b), worked: `Start at $${a}$ and count back $${b}$: ${Array.from({ length: b }, (_, i) => `$${a - i - 1}$`).join(', ')}` }; },
        (rng) => { const a = ri(rng, 3, 10), b = ri(rng, 3, 10); return { clue: 'How many counters are there altogether in the two ten frames?', answer: String(a + b), diagram: { type: 'ten-frame', essential: true, counts: [a, b] }, worked: `$${a} + ${b} = ${a + b}$` }; },
        (rng) => { const a = 10 * ri(rng, 1, 8), b = 10 * ri(rng, 1, 9 - a / 10); return { clue: `What is $${a} + ${b}$?`, answer: String(a + b), worked: `$${a / 10}$ tens and $${b / 10}$ tens make $${(a + b) / 10}$ tens: $${a + b}$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 11, 19); return { clue: `Complete the number bond: $${a} + \\square = 20$.`, answer: String(20 - a), worked: `$${a} + ${20 - a} = 20$` }; },
        (rng) => { const a = ri(rng, 20, 70), b = ri(rng, 3, 9), j = rc(rng, [10, 10, 20]); return { clue: `Use the jumps on the number line to find $${a} + ${j + b}$.`, answer: String(a + j + b), diagram: { type: 'number-line', essential: true, from: a - 2, to: a + j + b + 2, step: 1, labelEvery: 2, jumps: [{ from: a, to: a + j, s: `+${j}` }, { from: a + j, to: a + j + b, s: `+${b}` }], marks: [{ v: a + j + b, s: '?' }] }, worked: `$${a} + ${j} = ${a + j}$, then $${a + j} + ${b} = ${a + j + b}$` }; },
        (rng) => { const a = ri(rng, 21, 69), b = ri(rng, 12, 29); if (a % 10 + b % 10 >= 10) return null; return { clue: `Split into tens and ones to add: $${a} + ${b}$.`, answer: String(a + b), worked: splitAdd(a, b) }; },
        (rng) => { const a = ri(rng, 30, 99), b = ri(rng, 11, a - 10); if (a % 10 < b % 10) return null; return { clue: `What is $${a} - ${b}$?`, answer: String(a - b), worked: b % 10 ? `Take away the tens, then the ones: $${a} - ${b - (b % 10)} = ${a - b + (b % 10)}$, then $${a - b + (b % 10)} - ${b % 10} = ${a - b}$` : `Take away the tens: $${a} - ${b} = ${a - b}$` }; },
        (rng) => { const a = rc(rng, [6, 7, 8, 9]), b = ri(rng, 11 - a, 9); return { clue: `Make ten to add: $${a} + ${b}$.`, answer: String(a + b), worked: `$${a} + ${10 - a} = 10$, and $${b} - ${10 - a} = ${b - 10 + a}$ more makes $${a + b}$` }; },
        (rng) => { const a = 10 * ri(rng, 3, 10), b = 10 * ri(rng, 1, a / 10 - 1); return { clue: `Take $${b}$ away from $${a}$.`, answer: String(a - b), worked: `$${a / 10}$ tens take away $${b / 10}$ tens is $${(a - b) / 10}$ tens: $${a - b}$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 25, 75), b = ri(rng, 15, 99 - a); return { clue: `Add $${a} + ${b}$. Show how you split the numbers.`, answer: String(a + b), worked: splitAdd(a, b) }; },
        (rng) => { const a = ri(rng, 40, 99), b = ri(rng, 15, a - 12); return { clue: `Find the difference between $${a}$ and $${b}$.`, answer: String(a - b), worked: countUp(a, b) }; },
        (rng) => { const a = ri(rng, 30, 90), b = rc(rng, [9, 19, 29]); return { clue: `Add $${b}$ to $${a}$ by adding $${b + 1}$ and taking away $1$.`, answer: String(a + b), worked: `$${a} + ${b + 1} = ${a + b + 1}$, and $${a + b + 1} - 1 = ${a + b}$` }; },
        (rng) => { const ns = [ri(rng, 3, 9), ri(rng, 3, 9), ri(rng, 3, 9)]; const s = ns[0] + ns[1] + ns[2]; return { clue: `Find $${ns.join(' + ')}$. Look for a pair that makes $10$ first.`, answer: String(s), worked: `$${ns.join(' + ')} = ${s}$` }; },
        (rng) => { const a = ri(rng, 12, 19), b = ri(rng, 3, 9), p = who(rng); return { clue: `${p} says $${a} - ${b}$ is the same as counting on from $${b}$ to $${a}$. Is ${p} right? What is the answer?`, answer: String(a - b), answerDisplay: `Yes, $${a - b}$`, worked: countUp(a, b) }; },
        (rng) => { const a = ri(rng, 20, 60), b = ri(rng, 10, 30), c = ri(rng, 5, 20); return { clue: `What is $${a} + ${b} - ${c}$?`, answer: String(a + b - c), worked: `$${a} + ${b} = ${a + b}$, and $${a + b} - ${c} = ${a + b - c}$` }; },
    ],
};

const mentalS2S3 = {
    Easy: [
        (rng, lvl) => { const a = lvl.rank === 2 ? 10 * ri(rng, 12, 89) : 100 * ri(rng, 12, 89), b = lvl.rank === 2 ? 10 * ri(rng, 2, 9) : 100 * ri(rng, 2, 9); return { clue: `What is $${fmt(a)} + ${fmt(b)}$?`, ...numAnswer(a + b), worked: splitAdd(a, b) }; },
        (rng, lvl) => { const k = lvl.rank === 2 ? 100 : 1000, a = ri(rng, 1, k - 1); return { clue: `Complete: $${fmt(a)} + \\square = ${fmt(k)}$.`, ...numAnswer(k - a), worked: `$${fmt(a)} + ${fmt(k - a)} = ${fmt(k)}$` }; },
        (rng, lvl) => { const a = ri(rng, 100, lvl.rank === 2 ? 900 : 9000), b = rc(rng, [99, 199, 98]); return { clue: `Add $${b}$ to $${fmt(a)}$ by adding a round number and adjusting.`, ...numAnswer(a + b), worked: `$${fmt(a)} + ${b + (100 - (b % 100))} = ${fmt(a + b + (100 - (b % 100)))}$, then take away $${100 - (b % 100)}$: $${fmt(a + b)}$` }; },
        (rng, lvl) => { const a = ri(rng, lvl.rank === 2 ? 200 : 2000, lvl.rank === 2 ? 999 : 9999), b = rc(rng, [99, 199, 98, 999].filter(x => x < a)); return { clue: `Subtract $${fmt(b)}$ from $${fmt(a)}$ using a round number.`, ...numAnswer(a - b), worked: `$${fmt(a)} - ${fmt(b + 1 + (b % 100 === 98 ? 1 : 0))} = ${fmt(a - b - 1 - (b % 100 === 98 ? 1 : 0))}$, then add back $${1 + (b % 100 === 98 ? 1 : 0)}$: $${fmt(a - b)}$` }; },
        (rng, lvl) => { const a = ri(rng, 25, 75) * (lvl.rank === 2 ? 1 : 10), b = ri(rng, 25, 75) * (lvl.rank === 2 ? 1 : 10); return { clue: `Double $${fmt(a)}$, then add $${fmt(b)}$.`, ...numAnswer(2 * a + b), worked: `$${fmt(a)} + ${fmt(a)} = ${fmt(2 * a)}$, and $${fmt(2 * a)} + ${fmt(b)} = ${fmt(2 * a + b)}$` }; },
        (rng, lvl) => { const a = ri(rng, 300, lvl.rank === 2 ? 900 : 9000), b = 10 * ri(rng, 3, 25); return { clue: `What is $${fmt(a)} - ${fmt(b)}$?`, ...numAnswer(a - b), worked: countUp(a, b) }; },
    ],
    Medium: [
        (rng, lvl) => { const a = ri(rng, 120, lvl.rank === 2 ? 600 : 6000), b = ri(rng, 110, lvl.rank === 2 ? 390 : 3900); return { clue: `Use a jump strategy to add $${fmt(a)} + ${fmt(b)}$.`, ...numAnswer(a + b), worked: splitAdd(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 400, lvl.rank === 2 ? 999 : 9999), b = ri(rng, 150, a - 100); return { clue: `Find the difference between $${fmt(a)}$ and $${fmt(b)}$ by counting up.`, ...numAnswer(a - b), worked: countUp(a, b) }; },
        (rng, lvl) => { const ns = shuffled(rng, [ri(rng, 15, 85), 0, 0]); const a = ns[0], b = 100 - a, c = ri(rng, 20, 90); const k = lvl.rank === 2 ? 1 : 10; return { clue: `Find $${fmt(a * k)} + ${fmt(c * k)} + ${fmt(b * k)}$. Look for numbers that make a round total.`, ...numAnswer((a + b + c) * k), worked: `$${fmt(a * k)} + ${fmt(b * k)} = ${fmt(100 * k)}$, and $${fmt(100 * k)} + ${fmt(c * k)} = ${fmt((100 + c) * k)}$` }; },
        (rng, lvl) => { const a = ri(rng, 1000, lvl.rank === 2 ? 9000 : 90000), b = (lvl.rank === 2 ? 100 : 1000) * ri(rng, 1, 9); return { clue: `What is $${fmt(a)} + ${fmt(b)}$?`, ...numAnswer(a + b), worked: splitAdd(a, b) }; },
        (rng, lvl) => { const a = 1000 * ri(rng, 2, lvl.rank === 2 ? 9 : 90), b = ri(rng, 150, 950); return { clue: `What is $${fmt(a)} - ${fmt(b)}$?`, ...numAnswer(a - b), worked: countUp(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 210, lvl.rank === 2 ? 790 : 7900), d = ri(rng, 1, 4) * (lvl.rank === 2 ? 1 : 10), b = a - d; return { clue: `Which is the quickest way to find $${fmt(a)} - ${fmt(b)}$? Work it out.`, ...numAnswer(d), worked: `The numbers are close, so count up from $${fmt(b)}$: $${fmt(b)} + ${d} = ${fmt(a)}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const a = ri(rng, 1200, lvl.rank === 2 ? 4999 : 49999), b = ri(rng, 900, lvl.rank === 2 ? 4999 : 49999); return { clue: `Add $${fmt(a)} + ${fmt(b)}$ in your head, then explain your strategy.`, ...numAnswer(a + b), worked: splitAdd(a, b) }; },
        (rng, lvl) => { const a = (lvl.rank === 2 ? 1000 : 10000) * ri(rng, 1, 9), b = ri(rng, a / 5, a - 50); return { clue: `What is $${fmt(a)} - ${fmt(b)}$? Count up from $${fmt(b)}$.`, ...numAnswer(a - b), worked: countUp(a, b) }; },
        (rng, lvl) => { const a = ri(rng, 200, lvl.rank === 2 ? 800 : 8000), b = ri(rng, 100, 400), c = ri(rng, 50, 300); return { clue: `What is $${fmt(a)} + ${fmt(b)} - ${fmt(c)}$?`, ...numAnswer(a + b - c), worked: `$${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}$, and $${fmt(a + b)} - ${fmt(c)} = ${fmt(a + b - c)}$` }; },
        (rng, lvl) => { const a = ri(rng, 300, lvl.rank === 2 ? 999 : 9999), b = ri(rng, 101, 199), p = who(rng); return { clue: `${p} works out $${fmt(a)} - ${b}$ as $${fmt(a)} - 100 - ${b - 100}$. Is that right? What is the answer?`, ...numAnswer(a - b), answerDisplay: `Yes, $${fmt(a - b)}$`, worked: `$${fmt(a)} - 100 = ${fmt(a - 100)}$, and $${fmt(a - 100)} - ${b - 100} = ${fmt(a - b)}$` }; },
        (rng, lvl) => { const t = (lvl.rank === 2 ? 1000 : 10000), a = ri(rng, t / 4, t / 2), b = ri(rng, t / 5, t - a - 1); return { clue: `How much more than $${fmt(a + b)}$ is $${fmt(t)}$?`, ...numAnswer(t - a - b), worked: countUp(t, a + b) }; },
        (rng, lvl) => { const ns = [ri(rng, 101, 499), ri(rng, 101, 499), ri(rng, 101, 499)].map(x => x * (lvl.rank === 2 ? 1 : 10)); const s = ns.reduce((t, x) => t + x, 0); return { clue: `Add $${ns.map(fmt).join(' + ')}$.`, ...numAnswer(s), worked: `$${fmt(ns[0])} + ${fmt(ns[1])} = ${fmt(ns[0] + ns[1])}$, and $${fmt(ns[0] + ns[1])} + ${fmt(ns[2])} = ${fmt(s)}$` }; },
    ],
};
const mental = {};
for (const d of ['Easy', 'Medium', 'Hard']) mental[d] = [0, 1, 2, 3, 4, 5].map(i => (rng, lvl) => (lvl.rank === 1 ? mentalS1 : mentalS2S3)[d][i](rng, lvl));

// ─── Written methods (Stages 2 and 3) ────────────────────────────────────────
function writtenPair(rng, lvl, { carry = null, sub = false } = {}) {
    const [lo, hi] = writtenRange(lvl);
    for (let t = 0; t < 30; t++) {
        let a = ri(rng, lo, hi), b = ri(rng, lo, hi);
        if (sub && a < b) [a, b] = [b, a];
        if (a === b) continue;
        const da = String(a).split('').reverse(), db = String(b).split('').reverse();
        const regroups = sub ? da.some((x, i) => Number(x) < Number(db[i] || 0)) : da.some((x, i) => Number(x) + Number(db[i] || 0) >= 10);
        if (carry === null || regroups === carry) return [a, b];
    }
    return null;
}
const written = {
    Easy: [
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: false }); if (!p) return null; return { clue: `Use a written method: $${fmt(p[0])} + ${fmt(p[1])}$.`, ...numAnswer(p[0] + p[1]), worked: splitAdd(p[0], p[1]) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: false, sub: true }); if (!p) return null; return { clue: `Use a written method: $${fmt(p[0])} - ${fmt(p[1])}$.`, ...numAnswer(p[0] - p[1]), worked: `Subtract each place: $${fmt(p[0])} - ${fmt(p[1])} = ${fmt(p[0] - p[1])}$` }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true }); if (!p) return null; return { clue: `Add: $${fmt(p[0])} + ${fmt(p[1])}$.`, ...numAnswer(p[0] + p[1]), worked: splitAdd(p[0], p[1]) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true, sub: true }); if (!p) return null; return { clue: `Subtract: $${fmt(p[0])} - ${fmt(p[1])}$.`, ...numAnswer(p[0] - p[1]), worked: countUp(p[0], p[1]) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl); if (!p) return null; return { clue: `Find the sum of $${fmt(p[0])}$ and $${fmt(p[1])}$.`, ...numAnswer(p[0] + p[1]), worked: splitAdd(p[0], p[1]) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { sub: true }); if (!p) return null; return { clue: `Find the difference between $${fmt(p[0])}$ and $${fmt(p[1])}$.`, ...numAnswer(p[0] - p[1]), worked: countUp(p[0], p[1]) }; },
    ],
    Medium: [
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true, sub: true }); if (!p) return null; const a = p[0] - (p[0] % 100), b = p[1]; if (a <= b) return null; return { clue: `Subtract, trading across the zeros: $${fmt(a)} - ${fmt(b)}$.`, ...numAnswer(a - b), worked: countUp(a, b) }; },
        (rng, lvl) => { const [lo, hi] = writtenRange(lvl), ns = [ri(rng, lo, hi), ri(rng, lo, hi), ri(rng, lo / 10, hi / 10)]; const s = ns.reduce((t, x) => t + x, 0); return { clue: `Add: $${ns.map(fmt).join(' + ')}$.`, ...numAnswer(s), worked: `$${fmt(ns[0])} + ${fmt(ns[1])} = ${fmt(ns[0] + ns[1])}$, then $+ ${fmt(ns[2])} = ${fmt(s)}$` }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true }); if (!p) return null; const s = p[0] + p[1]; return { clue: `Check this answer by subtracting: $${fmt(p[0])} + ${fmt(p[1])} = ${fmt(s)}$. What subtraction checks it?`, answer: `${s} - ${p[1]} = ${p[0]}`, answerDisplay: `$${fmt(s)} - ${fmt(p[1])} = ${fmt(p[0])}$`, worked: `Taking one part from the total gives the other part: $${fmt(s)} - ${fmt(p[1])} = ${fmt(p[0])}$` }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true, sub: true }); if (!p) return null; const wrong = p[0] - p[1] + rc(rng, [10, 100, -10]); const who1 = who(rng); return { clue: `${who1} worked out $${fmt(p[0])} - ${fmt(p[1])} = ${fmt(wrong)}$. Check it by adding. Is it correct? What is the right answer?`, ...numAnswer(p[0] - p[1]), answerDisplay: `No, $${fmt(p[0] - p[1])}$`, worked: `$${fmt(wrong)} + ${fmt(p[1])} = ${fmt(wrong + p[1])}$, not $${fmt(p[0])}$. ${countUp(p[0], p[1])}` }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true }); if (!p) return null; return { clue: `Find the total of $${fmt(p[0])}$ and $${fmt(p[1])}$.`, ...numAnswer(p[0] + p[1]), worked: splitAdd(p[0], p[1]) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true, sub: true }); if (!p) return null; return { clue: `How much greater is $${fmt(p[0])}$ than $${fmt(p[1])}$?`, ...numAnswer(p[0] - p[1]), worked: countUp(p[0], p[1]) }; },
    ],
    Hard: [
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true }); if (!p) return null; const s = p[0] + p[1]; return { clue: `Find the missing number: $${fmt(p[0])} + \\square = ${fmt(s)}$.`, ...numAnswer(p[1]), worked: countUp(s, p[0]) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true, sub: true }); if (!p) return null; return { clue: `Find the missing number: $\\square - ${fmt(p[1])} = ${fmt(p[0] - p[1])}$.`, ...numAnswer(p[0]), worked: `Add back: $${fmt(p[0] - p[1])} + ${fmt(p[1])} = ${fmt(p[0])}$` }; },
        (rng, lvl) => { const [lo, hi] = writtenRange(lvl), a = ri(rng, hi / 2, hi), b = ri(rng, lo, a / 3), c = ri(rng, lo, a / 3); return { clue: `Start with $${fmt(a)}$, subtract $${fmt(b)}$, then subtract $${fmt(c)}$. What is left?`, ...numAnswer(a - b - c), worked: `$${fmt(a)} - ${fmt(b)} = ${fmt(a - b)}$, and $${fmt(a - b)} - ${fmt(c)} = ${fmt(a - b - c)}$` }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { carry: true }); if (!p) return null; const r = lvl.rank === 2 ? 100 : 1000, e = Math.round(p[0] / r) * r + Math.round(p[1] / r) * r; return { clue: `Estimate $${fmt(p[0])} + ${fmt(p[1])}$ by rounding to the nearest ${r === 100 ? 'hundred' : 'thousand'}, then find the exact answer.`, ...numAnswer(p[0] + p[1]), answerDisplay: `About $${fmt(e)}$; exactly $${fmt(p[0] + p[1])}$`, worked: `$${fmt(Math.round(p[0] / r) * r)} + ${fmt(Math.round(p[1] / r) * r)} = ${fmt(e)}$. ${splitAdd(p[0], p[1])}` }; },
        (rng, lvl) => { const [, hi] = writtenRange(lvl), d = String(hi).length, a = ri(rng, 10 ** (d - 1), hi), b = 10 ** d - a; return { clue: `What must be added to $${fmt(a)}$ to make $${fmt(10 ** d)}$?`, ...numAnswer(b), worked: countUp(10 ** d, a) }; },
        (rng, lvl) => { const p = writtenPair(rng, lvl, { sub: true }), q = writtenPair(rng, lvl, { sub: true }); if (!p || !q) return null; const x = p[0] - p[1], y = q[0] - q[1]; if (x === y) return null; return { clue: `Which difference is larger: $${fmt(p[0])} - ${fmt(p[1])}$ or $${fmt(q[0])} - ${fmt(q[1])}$? By how much?`, answer: `${x > y ? 'First' : 'Second'}, ${Math.abs(x - y)}`, answerDisplay: `${x > y ? 'The first' : 'The second'}, by $${fmt(Math.abs(x - y))}$`, worked: `$${fmt(p[0])} - ${fmt(p[1])} = ${fmt(x)}$ and $${fmt(q[0])} - ${fmt(q[1])} = ${fmt(y)}$` }; },
    ],
};
for (const d of Object.keys(written)) written[d] = written[d].map(k => (rng, lvl) => (lvl.rank < 2 ? null : k(rng, lvl)));

// ─── Missing numbers and related facts ───────────────────────────────────────
const maxFor = (lvl) => (lvl.rank === 1 ? 20 : lvl.rank === 2 ? 999 : 99999);
const missing = {
    Easy: [
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 2, Math.floor(m / 2)), b = ri(rng, 2, Math.floor(m / 2)); return { clue: `Find the missing number: $\\square + ${fmt(b)} = ${fmt(a + b)}$.`, ...numAnswer(a), worked: `$${fmt(a + b)} - ${fmt(b)} = ${fmt(a)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 2, Math.floor(m / 2)), b = ri(rng, 2, Math.floor(m / 2)); return { clue: `Find the missing number: $${fmt(a)} + \\square = ${fmt(a + b)}$.`, ...numAnswer(b), worked: `$${fmt(a + b)} - ${fmt(a)} = ${fmt(b)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, Math.floor(m / 3), m), b = ri(rng, 1, a - 1); return { clue: `Find the missing number: $${fmt(a)} - \\square = ${fmt(a - b)}$.`, ...numAnswer(b), worked: `$${fmt(a)} - ${fmt(a - b)} = ${fmt(b)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 10 : lvl.rank === 2 ? 100 : 1000, a = ri(rng, 2, m - 2); return { clue: `Write the subtraction fact that goes with $${fmt(a)} + ${fmt(m - a)} = ${fmt(m)}$.`, answer: `${m} - ${a} = ${m - a}`, answerDisplay: `$${fmt(m)} - ${fmt(a)} = ${fmt(m - a)}$`, worked: `Take one part from the whole: $${fmt(m)} - ${fmt(a)} = ${fmt(m - a)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 2, Math.floor(m / 2)), b = ri(rng, 2, Math.floor(m / 2)); return { clue: 'Find the missing part.', ...numAnswer(b), diagram: { type: 'bar-model', essential: true, whole: fmt(a + b).replace(/\\,/g, ' '), parts: [{ v: a, s: fmt(a).replace(/\\,/g, ' ') }, { v: b, s: '?' }] }, worked: `Whole take away the part: $${fmt(a + b)} - ${fmt(a)} = ${fmt(b)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, Math.floor(m / 3), m), b = ri(rng, 1, a - 1); return { clue: `Find the missing number: $\\square - ${fmt(b)} = ${fmt(a - b)}$.`, ...numAnswer(a), worked: `$${fmt(a - b)} + ${fmt(b)} = ${fmt(a)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, Math.floor(m / 4), Math.floor(m / 2)), d = ri(rng, 1, Math.floor(m / 10) + 2); return { clue: `Without working out both sides, find the missing number: $${fmt(a)} + ${fmt(a + d)} = ${fmt(a + d)} + \\square$.`, ...numAnswer(a), worked: `The order of adding does not change the total, so the box is $${fmt(a)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 20 : maxFor(lvl), a = ri(rng, 3, Math.floor(m / 2)), b = ri(rng, 3, Math.floor(m / 2)), s = a + b; return { clue: `Write the four facts in the family for $${fmt(a)}$, $${fmt(b)}$ and $${fmt(s)}$.`, answer: `${a} + ${b} = ${s}, ${b} + ${a} = ${s}, ${s} - ${a} = ${b}, ${s} - ${b} = ${a}`, answerDisplay: a === b ? `$${fmt(a)} + ${fmt(a)} = ${fmt(s)}$, $${fmt(s)} - ${fmt(a)} = ${fmt(a)}$` : `$${fmt(a)} + ${fmt(b)} = ${fmt(s)}$, $${fmt(b)} + ${fmt(a)} = ${fmt(s)}$, $${fmt(s)} - ${fmt(a)} = ${fmt(b)}$, $${fmt(s)} - ${fmt(b)} = ${fmt(a)}$`, worked: `Two additions make $${fmt(s)}$, and taking either part from $${fmt(s)}$ leaves the other` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 3, Math.floor(m / 2)), b = ri(rng, 3, Math.floor(m / 2)); return { clue: `$${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}$. Use this to find $${fmt(a + b)} - ${fmt(b)}$.`, ...numAnswer(a), worked: `It is the same family: $${fmt(a + b)} - ${fmt(b)} = ${fmt(a)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 3, Math.floor(m / 3)), b = ri(rng, 3, Math.floor(m / 3)), c = ri(rng, 3, a + b - 1); return { clue: `Make both sides equal: $${fmt(a)} + ${fmt(b)} = \\square + ${fmt(c)}$.`, ...numAnswer(a + b - c), worked: `The left side is $${fmt(a + b)}$, and $${fmt(a + b)} - ${fmt(c)} = ${fmt(a + b - c)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 3, Math.floor(m / 2)), b = ri(rng, 3, Math.floor(m / 2)); return { clue: 'The bar shows the whole and its parts. Find the whole.', ...numAnswer(a + b), diagram: { type: 'bar-model', essential: true, whole: '?', parts: [{ v: a, s: fmt(a).replace(/\\,/g, ' ') }, { v: b, s: fmt(b).replace(/\\,/g, ' ') }] }, worked: `$${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, Math.floor(m / 3), m), b = ri(rng, 2, a - 2), c = ri(rng, 2, a - b); return { clue: `Find the missing number: $${fmt(a)} - ${fmt(b)} = \\square + ${fmt(c)}$.`, ...numAnswer(a - b - c), worked: `$${fmt(a)} - ${fmt(b)} = ${fmt(a - b)}$, and $${fmt(a - b)} - ${fmt(c)} = ${fmt(a - b - c)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), s = ri(rng, Math.floor(m / 4), m), a = ri(rng, 2, s - 2); return { clue: `Is $${fmt(s)} - ${fmt(a)} = ${fmt(s - a)}$ in the same fact family as $${fmt(a)} + ${fmt(s - a)} = ${fmt(s)}$? Explain.`, answer: 'Yes', answerDisplay: 'Yes, the same three numbers', worked: `Both use $${fmt(a)}$, $${fmt(s - a)}$ and $${fmt(s)}$: the parts make the whole` }; },
    ],
    Hard: [
        (rng, lvl) => { const m = maxFor(lvl), x = ri(rng, 3, Math.floor(m / 4)), y = ri(rng, 3, Math.floor(m / 4)), n = ri(rng, x + y + 1, Math.floor(m / 2) + x + y); return { clue: `A jar had some shells. ${who(rng)} took out $${fmt(x)}$, then took out $${fmt(y)}$ more, and $${fmt(n - x - y)}$ were left. How many shells were there to start with?`, ...numAnswer(n), worked: `Put them back: $${fmt(n - x - y)} + ${fmt(y)} + ${fmt(x)} = ${fmt(n)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), n = ri(rng, Math.floor(m / 4), Math.floor(m / 2)), x = ri(rng, 3, Math.floor(m / 4)), y = ri(rng, 2, n + x - 1), r = n + x - y; return { clue: `${who(rng)} thinks of a number, adds $${fmt(x)}$, then takes away $${fmt(y)}$ and gets $${fmt(r)}$. What was the number?`, ...numAnswer(n), worked: `Work backwards: $${fmt(r)} + ${fmt(y)} = ${fmt(r + y)}$, then $${fmt(r + y)} - ${fmt(x)} = ${fmt(n)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 3, Math.floor(m / 3)), b = ri(rng, 3, Math.floor(m / 3)), c = ri(rng, a + b + 1, a + b + Math.floor(m / 3)); return { clue: `Find the missing number: $${fmt(a)} + \\square = ${fmt(c)} - ${fmt(b)}$.`, ...numAnswer(c - b - a), worked: `The right side is $${fmt(c - b)}$, so the box is $${fmt(c - b)} - ${fmt(a)} = ${fmt(c - b - a)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, 3, Math.floor(m / 2)), b = ri(rng, 3, Math.floor(m / 2)), s = a + b; return { clue: `Which fact does not belong with the others: $${fmt(a)} + ${fmt(b)} = ${fmt(s)}$, $${fmt(s)} - ${fmt(b)} = ${fmt(a)}$, $${fmt(s)} + ${fmt(a)} = ${fmt(s + a)}$, $${fmt(b)} + ${fmt(a)} = ${fmt(s)}$?`, answer: `${s} + ${a} = ${s + a}`, answerDisplay: `$${fmt(s)} + ${fmt(a)} = ${fmt(s + a)}$`, worked: `The others use only the parts $${fmt(a)}$ and $${fmt(b)}$ and the whole $${fmt(s)}$; $${fmt(s)} + ${fmt(a)} = ${fmt(s + a)}$ does not` }; },
        (rng, lvl) => { const m = maxFor(lvl), t = ri(rng, Math.floor(m / 3), m), a = ri(rng, 2, Math.floor(t / 3)), b = ri(rng, 2, Math.floor(t / 3)); return { clue: 'Find the missing part.', ...numAnswer(t - a - b), diagram: { type: 'bar-model', essential: true, whole: fmt(t).replace(/\\,/g, ' '), parts: [{ v: a, s: fmt(a).replace(/\\,/g, ' ') }, { v: b, s: fmt(b).replace(/\\,/g, ' ') }, { v: t - a - b, s: '?' }] }, worked: `$${fmt(t)} - ${fmt(a)} - ${fmt(b)} = ${fmt(t - a - b)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, Math.floor(m / 4), Math.floor(m / 2)), b = ri(rng, 2, Math.floor(m / 4)), k = ri(rng, 1, Math.min(b - 1, Math.floor(m / 20) + 3)); return { clue: `Find the missing number: $${fmt(a)} + ${fmt(b)} = ${fmt(a + k)} + \\square$.`, ...numAnswer(b - k), worked: `$${fmt(a + k)}$ is $${k}$ more than $${fmt(a)}$, so the box is $${k}$ less than $${fmt(b)}$: $${fmt(b - k)}$` }; },
        (rng, lvl) => { const m = maxFor(lvl), a = ri(rng, Math.floor(m / 3), m), b = ri(rng, 2, Math.floor(a / 2)), k = ri(rng, 1, Math.floor(b / 2) + 1); return { clue: `Find the missing number: $${fmt(a)} - ${fmt(b)} = ${fmt(a + k)} - \\square$.`, ...numAnswer(b + k), worked: `Both numbers go up by $${k}$, so the difference stays the same: $${fmt(b)} + ${k} = ${fmt(b + k)}$` }; },
    ],
};

// ─── Word problems, money and estimation ─────────────────────────────────────
// Counts in a story stay believable: up to 999 in Stage 2 and 9 999 in Stage 3.
const ctxMax = (lvl) => (lvl.rank === 1 ? 20 : lvl.rank === 2 ? 999 : 9999);
const problems = {
    Easy: [
        (rng, lvl) => { const m = lvl.rank === 1 ? 20 : ctxMax(lvl), a = ri(rng, 5, Math.floor(m / 2)), b = ri(rng, 2, a - 1); const [where, who2, leave] = lvl.rank === 1 ? ['on a bus', 'children', 'get off'] : lvl.rank === 2 ? ['at a school concert', 'people', 'leave at half time'] : ['at a football match', 'fans', 'leave early']; return { clue: `There are $${fmt(a)}$ ${who2} ${where}. $${fmt(b)}$ ${leave}. How many are still there?`, ...numAnswer(a - b), worked: `$${fmt(a)} - ${fmt(b)} = ${fmt(a - b)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 20 : ctxMax(lvl), a = ri(rng, 3, Math.floor(m / 2)), b = ri(rng, 3, Math.floor(m / 2)), p = who(rng); return { clue: `${p} has $${fmt(a)}$ stickers and is given $${fmt(b)}$ more. How many stickers does ${p} have now?`, ...numAnswer(a + b), worked: `$${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}$` }; },
        (rng, lvl) => { const c = lvl.rank === 1 ? 10 * ri(rng, 2, 9) : 5 * ri(rng, 21, 199), d = lvl.rank === 1 ? 10 * ri(rng, 1, 5) : 5 * ri(rng, 21, 199); return { clue: `A drink costs $${money(c)}$ and a snack costs $${money(d)}$. What do they cost together?`, answer: String((c + d) / 100), answerDisplay: moneyPlain(c + d), worked: `$${money(c)} + ${money(d)} = ${money(c + d)}$` }; },
        (rng, lvl) => { const pay = lvl.rank === 1 ? 100 : rc(rng, [500, 1000, 2000]), cost = lvl.rank === 1 ? 10 * ri(rng, 1, 9) : 5 * ri(rng, 20, pay / 5 - 10); return { clue: `You pay with $${money(pay)}$ for something that costs $${money(cost)}$. How much change do you get?`, answer: String((pay - cost) / 100), answerDisplay: moneyPlain(pay - cost), worked: `$${money(pay)} - ${money(cost)} = ${money(pay - cost)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 50 : ctxMax(lvl), a = ri(rng, 5, Math.floor(m / 2)), b = ri(rng, a + 3, m); return { clue: `One class read $${fmt(a)}$ books and another read $${fmt(b)}$. How many more books did the second class read?`, ...numAnswer(b - a), worked: countUp(b, a) }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 30 : ctxMax(lvl), a = ri(rng, 3, Math.floor(m / 3)), b = ri(rng, 3, Math.floor(m / 3)), c = ri(rng, 3, Math.floor(m / 3)); return { clue: `A farm has $${fmt(a)}$ cows, $${fmt(b)}$ sheep and $${fmt(c)}$ goats. How many animals is that?`, ...numAnswer(a + b + c), worked: `$${fmt(a)} + ${fmt(b)} + ${fmt(c)} = ${fmt(a + b + c)}$` }; },
    ],
    Medium: [
        (rng, lvl) => { const m = lvl.rank === 1 ? 30 : ctxMax(lvl), a = ri(rng, 10, m), b = ri(rng, 2, Math.floor(a / 2)), c = ri(rng, 2, Math.floor(a / 2)); return { clue: `A shop has $${fmt(a)}$ apples. It sells $${fmt(b)}$ in the morning and $${fmt(c)}$ in the afternoon. How many are left?`, ...numAnswer(a - b - c), worked: `$${fmt(a)} - ${fmt(b)} - ${fmt(c)} = ${fmt(a - b - c)}$` }; },
        (rng, lvl) => { const items = [['a book', 5 * ri(rng, 100, 400)], ['a pen', 5 * ri(rng, 30, 120)], ['a ruler', 5 * ri(rng, 20, 90)]]; const pick2 = shuffled(rng, items).slice(0, lvl.rank === 1 ? 2 : 3), tot = pick2.reduce((t, [, c]) => t + c, 0), pay = Math.ceil(tot / 1000) * 1000 + (lvl.rank === 3 ? 1000 : 0); if (lvl.rank === 1) return null; return { clue: `You buy ${pick2.map(([n, c]) => `${n} for $${money(c)}$`).join(', ')}. You pay with $${money(pay)}$. How much change do you get?`, answer: String((pay - tot) / 100), answerDisplay: moneyPlain(pay - tot), worked: `Total $${money(tot)}$, and $${money(pay)} - ${money(tot)} = ${money(pay - tot)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 50 : ctxMax(lvl), b = ri(rng, 3, Math.floor(m / 3)), now = ri(rng, b + 3, m), p = who(rng); return { clue: `${p} spent some money and has $\\$${fmt(now - b)}$ left. ${p} spent $\\$${fmt(b)}$. How much did ${p} start with?`, ...numAnswer(now), answerDisplay: `$\\$${fmt(now)}$`, worked: `Add back what was spent: $${fmt(now - b)} + ${fmt(b)} = ${fmt(now)}$` }; },
        (rng, lvl) => { if (lvl.rank === 1) return null; const [lo, hi] = writtenRange(lvl), a = ri(rng, lo, hi), b = ri(rng, lo, hi), r = lvl.rank === 2 ? 100 : 1000, e = Math.round(a / r) * r + Math.round(b / r) * r; return { clue: `Estimate $${fmt(a)} + ${fmt(b)}$ by rounding each number to the nearest ${r === 100 ? 'hundred' : 'thousand'}.`, ...numAnswer(e), worked: `$${fmt(Math.round(a / r) * r)} + ${fmt(Math.round(b / r) * r)} = ${fmt(e)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 100 : ctxMax(lvl), t = ri(rng, Math.floor(m / 2), m), g = ri(rng, Math.floor(t / 4), Math.floor(t / 2)); return { clue: `A school has $${fmt(t)}$ students. $${fmt(g)}$ are in the junior years. How many are in the other years?`, ...numAnswer(t - g), diagram: { type: 'bar-model', essential: true, whole: fmt(t).replace(/\\,/g, ' '), parts: [{ v: g, s: fmt(g).replace(/\\,/g, ' ') }, { v: t - g, s: '?' }] }, worked: `$${fmt(t)} - ${fmt(g)} = ${fmt(t - g)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 50 : ctxMax(lvl), a = ri(rng, 10, Math.floor(m / 2)), d = ri(rng, 3, Math.floor(m / 4)), p = who(rng), q = who(rng); if (p === q) return null; return { clue: `${p} scored $${fmt(a)}$ points. ${q} scored $${fmt(d)}$ more than ${p}. How many points did they score together?`, ...numAnswer(2 * a + d), worked: `${q} scored $${fmt(a + d)}$, and $${fmt(a)} + ${fmt(a + d)} = ${fmt(2 * a + d)}$` }; },
    ],
    Hard: [
        (rng, lvl) => { const m = lvl.rank === 1 ? 60 : ctxMax(lvl), t = ri(rng, Math.floor(m / 2), m), a = ri(rng, 5, Math.floor(t / 3)), b = ri(rng, 5, Math.floor(t / 3)); return { clue: `A $${fmt(t)}$ piece puzzle is being built. $${fmt(a)}$ pieces were placed on Monday and $${fmt(b)}$ on Tuesday. How many pieces are still to place?`, ...numAnswer(t - a - b), worked: `$${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}$, and $${fmt(t)} - ${fmt(a + b)} = ${fmt(t - a - b)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 50 : ctxMax(lvl), a = ri(rng, 10, Math.floor(m / 2)), diff = ri(rng, 2, Math.floor(m / 5)); return { clue: `Two numbers add to $${fmt(2 * a + diff)}$. One is $${fmt(diff)}$ more than the other. What are the numbers?`, answer: `${a}, ${a + diff}`, answerDisplay: `$${fmt(a)}$ and $${fmt(a + diff)}$`, worked: `Take away the difference and halve: $(${fmt(2 * a + diff)} - ${fmt(diff)}) \\div 2 = ${fmt(a)}$, and $${fmt(a)} + ${fmt(diff)} = ${fmt(a + diff)}$` }; },
        (rng, lvl) => { if (lvl.rank === 1) return null; const budget = 100 * rc(rng, [50, 100, 200]), items = [5 * ri(rng, 300, 1200), 5 * ri(rng, 300, 1200), 5 * ri(rng, 200, 800)]; const tot = items.reduce((t, x) => t + x, 0); return { clue: `${who(rng)} has $${money(budget)}$ to spend on gifts costing $${items.map(money).join('$, $')}$. Is that enough for all three? How much over or under is it?`, answer: tot <= budget ? `Yes, ${(budget - tot) / 100}` : `No, ${(tot - budget) / 100}`, answerDisplay: tot <= budget ? `Yes, ${moneyPlain(budget - tot)} left` : `No, ${moneyPlain(tot - budget)} short`, worked: `Total $${money(tot)}$, compared with $${money(budget)}$` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 40 : ctxMax(lvl), a = ri(rng, 10, Math.floor(m / 2)), b = ri(rng, 3, Math.floor(a / 2)), c = ri(rng, 3, Math.floor(m / 3)); return { clue: `A library had $${fmt(a)}$ books on a shelf. $${fmt(b)}$ were borrowed and $${fmt(c)}$ were returned. How many books are on the shelf now?`, ...numAnswer(a - b + c), worked: `$${fmt(a)} - ${fmt(b)} + ${fmt(c)} = ${fmt(a - b + c)}$` }; },
        (rng, lvl) => { if (lvl.rank === 1) return null; const [lo, hi] = writtenRange(lvl), a = ri(rng, lo, hi), b = ri(rng, lo, hi), wrong = a + b + rc(rng, [-1, 1]) * (lvl.rank === 2 ? 1000 : 10000); if (wrong <= 0) return null; const p = who(rng); return { clue: `${p} says $${fmt(a)} + ${fmt(b)} = ${fmt(wrong)}$. Use an estimate to decide whether that is reasonable, then give the right answer.`, ...numAnswer(a + b), answerDisplay: `Not reasonable; $${fmt(a + b)}$`, worked: `Rounded, the sum is about $${fmt(Math.round(a / 100) * 100 + Math.round(b / 100) * 100)}$, far from $${fmt(wrong)}$. ${splitAdd(a, b)}` }; },
        (rng, lvl) => { const m = lvl.rank === 1 ? 50 : ctxMax(lvl), a = ri(rng, 10, Math.floor(m / 2)), b = ri(rng, a + 5, m); const p = who(rng); return { clue: `${p} needs $${fmt(b)}$ points to win. ${p} has $${fmt(a)}$ and then scores $${fmt(Math.floor((b - a) / 2))}$ more. How many more points are needed?`, ...numAnswer(b - a - Math.floor((b - a) / 2)), worked: `$${fmt(a)} + ${fmt(Math.floor((b - a) / 2))} = ${fmt(a + Math.floor((b - a) / 2))}$, and $${fmt(b)} - ${fmt(a + Math.floor((b - a) / 2))} = ${fmt(b - a - Math.floor((b - a) / 2))}$` }; },
    ],
};

// ─── Decimals (Stage 3) ──────────────────────────────────────────────────────
const d1 = (rng, lo, hi) => dec(ri(rng, lo * 10, hi * 10) / 10);
const d2 = (rng, lo, hi) => dec(ri(rng, lo * 100, hi * 100) / 100);
const decimals = {
    Easy: [
        (rng) => { const a = d1(rng, 1, 20), b = d1(rng, 1, 20); return { clue: `Add: $${a} + ${b}$.`, answer: String(dec(a + b)), worked: `Line up the decimal points: $${a} + ${b} = ${dec(a + b)}$` }; },
        (rng) => { const a = d1(rng, 5, 30), b = d1(rng, 1, a - 1); return { clue: `Subtract: $${a} - ${b}$.`, answer: String(dec(a - b)), worked: `Line up the decimal points: $${a} - ${b} = ${dec(a - b)}$` }; },
        (rng) => { const a = d2(rng, 1, 9), b = d2(rng, 1, 9); return { clue: `Find the total of $${a}$ and $${b}$.`, answer: String(dec(a + b)), worked: `$${a} + ${b} = ${dec(a + b)}$` }; },
        (rng) => { const a = d1(rng, 0.1, 0.9); return { clue: `What must be added to $${a}$ to make $1$?`, answer: String(dec(1 - a)), worked: `$${a} + ${dec(1 - a)} = 1$` }; },
        (rng) => { const c = 5 * ri(rng, 100, 900), d = 5 * ri(rng, 100, 900); return { clue: `Add $${money(c)} + ${money(d)}$.`, answer: String((c + d) / 100), answerDisplay: moneyPlain(c + d), worked: `$${money(c)} + ${money(d)} = ${money(c + d)}$` }; },
        (rng) => { const a = d1(rng, 2, 9), b = d2(rng, 0.1, 1.9); return { clue: `Work out $${a} + ${b}$, lining up the decimal points.`, answer: String(dec(a + b)), worked: `Write $${a}$ as $${a.toFixed(2)}$: $${a.toFixed(2)} + ${b} = ${dec(a + b)}$` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 3, 20), b = d2(rng, 0.1, a - 0.5); return { clue: `Subtract: $${a} - ${b}$.`, answer: String(dec(a - b)), worked: `Write $${a}$ as $${a.toFixed(2)}$: $${a.toFixed(2)} - ${b} = ${dec(a - b)}$` }; },
        (rng) => { const ns = [d1(rng, 1, 9), d2(rng, 1, 9), d1(rng, 1, 9)]; const s = dec(ns[0] + ns[1] + ns[2]); return { clue: `Add: $${ns.join(' + ')}$.`, answer: String(s), worked: `$${dec(ns[0] + ns[1])} + ${ns[2]} = ${s}$` }; },
        (rng) => { const a = d2(rng, 1.2, 3), b = d2(rng, 0.5, 2); return { clue: `A bag of rice is $${a}$ kg and a bag of flour is $${b}$ kg. What is their total mass?`, answer: String(dec(a + b)), answerDisplay: `${dec(a + b)} kg`, worked: `$${a} + ${b} = ${dec(a + b)}$ kg` }; },
        (rng) => { const a = d2(rng, 10, 30), b = d2(rng, 5, 9.9); return { clue: `A runner's time was $${a}$ seconds. Another runner was $${b}$ seconds faster. What was the other runner's time?`, answer: String(dec(a - b)), answerDisplay: `${dec(a - b)} s`, worked: `$${a} - ${b} = ${dec(a - b)}$` }; },
        (rng) => { const c = 5 * ri(rng, 200, 1500), pay = Math.ceil(c / 1000) * 1000 + 1000; return { clue: `A meal costs $${money(c)}$. You pay with $${money(pay)}$. How much change do you get?`, answer: String((pay - c) / 100), answerDisplay: moneyPlain(pay - c), worked: `$${money(pay)} - ${money(c)} = ${money(pay - c)}$` }; },
        (rng) => { const a = d1(rng, 1, 9), b = d2(rng, 1, 9); const r = Math.round(a) + Math.round(b); return { clue: `Estimate $${a} + ${b}$ by rounding each to the nearest whole number, then find the exact sum.`, answer: String(dec(a + b)), answerDisplay: `About ${r}; exactly ${dec(a + b)}`, worked: `$${Math.round(a)} + ${Math.round(b)} = ${r}$, and $${a} + ${b} = ${dec(a + b)}$` }; },
    ],
    Hard: [
        (rng) => { const a = d2(rng, 1, 9), s = dec(a + d2(rng, 1, 9)); return { clue: `Find the missing number: $${a} + \\square = ${s}$.`, answer: String(dec(s - a)), worked: `$${s} - ${a} = ${dec(s - a)}$` }; },
        (rng) => { const a = d2(rng, 20, 50), b = d2(rng, 5, 15), c = d2(rng, 5, 15); return { clue: `A plank is $${a}$ m long. Two pieces, $${b}$ m and $${c}$ m, are cut off. How much is left?`, answer: String(dec(a - b - c)), answerDisplay: `${dec(a - b - c)} m`, worked: `$${b} + ${c} = ${dec(b + c)}$, and $${a} - ${dec(b + c)} = ${dec(a - b - c)}$` }; },
        (rng) => { const items = [5 * ri(rng, 100, 900), 5 * ri(rng, 100, 900), 5 * ri(rng, 100, 900)], tot = items.reduce((t, x) => t + x, 0), budget = Math.ceil(tot / 1000) * 1000; return { clue: `Three items cost $${items.map(money).join('$, $')}$. How much more than the total is $${money(budget)}$?`, answer: String((budget - tot) / 100), answerDisplay: moneyPlain(budget - tot), worked: `Total $${money(tot)}$, and $${money(budget)} - ${money(tot)} = ${money(budget - tot)}$` }; },
        (rng) => { const a = d1(rng, 1, 9), b = d2(rng, 1, 9), wrong = dec(a * 10 + b * 100) / 100; const p = who(rng); return { clue: `${p} added $${a} + ${b}$ by lining up the last digits and got $${wrong}$. What went wrong, and what is the right sum?`, answer: String(dec(a + b)), answerDisplay: `Decimal points not lined up; ${dec(a + b)}`, worked: `Line up the decimal points, not the last digits: $${a.toFixed(2)} + ${b} = ${dec(a + b)}$` }; },
        (rng) => { const t = d1(rng, 5, 20), a = d2(rng, 1, t / 3), b = d2(rng, 1, t / 3); return { clue: `Three parcels weigh $${t}$ kg together. Two weigh $${a}$ kg and $${b}$ kg. What does the third weigh?`, answer: String(dec(t - a - b)), answerDisplay: `${dec(t - a - b)} kg`, worked: `$${t} - ${a} - ${b} = ${dec(t - a - b)}$ kg` }; },
        (rng) => { const a = d2(rng, 1, 5), b = d2(rng, 1, 5); const x = dec(a + b), y = dec(Math.abs(a - b)); return { clue: `Find the sum and the difference of $${a}$ and $${b}$.`, answer: `${x}, ${y}`, answerDisplay: `Sum ${x}, difference ${y}`, worked: `$${a} + ${b} = ${x}$ and $${Math.max(a, b)} - ${Math.min(a, b)} = ${y}$` }; },
    ],
};
for (const d of Object.keys(decimals)) decimals[d] = decimals[d].map(k => (rng, lvl) => (lvl.rank < 3 ? null : k(rng, lvl)));

const KINDS = { mental, written, missing, problems, decimals };

export const genAddSubtract = primaryGenerator(KINDS);
