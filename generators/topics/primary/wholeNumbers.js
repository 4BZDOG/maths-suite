// =============================================================
// generators/topics/primary/wholeNumbers.js
// Whole numbers for Stages 1 to 3: place value, ordering and comparing, and partitioning.
// One set of question kinds serves all three stages; the stage's level (shared/primary.js)
// sets how big the numbers are and which places are named. The focus areas this answers:
// Representing whole numbers (Stage 1), Representing numbers using place value (Stage 2)
// and Represents numbers (Stage 3).
//
// Each op lists its kinds per difficulty. A kind is (rng, lvl) => question, or null when it
// does not suit the stage (base-ten blocks above 3 digits, number words above 6 digits).
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';
import {
    levelFor, PLACE_NAMES, placeUnit, numberWithDigits, stageDigits, digitsUp, fmt, numAnswer, expandedParts,
    distinctDigitNumber, numberWords, shuffled, distinctInts, digitArrangements, andList,
} from '../../shared/primary.js';

const OPS = ['place-value', 'order-compare', 'partition'];

export function genWholeNumbers(rng, diff, allowedOps, ctx = {}) {
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
    const lvl = levelFor(ctx.stage);
    const kinds = KINDS[op][diff];
    for (let tries = 0; tries < 12; tries++) {
        const q = rc(rng, kinds)(rng, lvl);
        if (q) return singularOnes(q);
    }
    return null;
}

// "$1$ tens" reads "$1$ ten": the kinds build counts from variables, so the one case is fixed here.
const ONE_UNIT = /(\$1\$|\b1) (one|ten|hundred|thousand|million)s\b/g;
function singularOnes(q) {
    for (const k of ['clue', 'answer', 'answerDisplay', 'worked']) {
        if (typeof q[k] === 'string') q[k] = q[k].replace(ONE_UNIT, '$1 $2');
    }
    return q;
}

// A number for the stage with a non-zero digit in each place it is asked about.
const stageNumber = (rng, lvl, opts) => numberWithDigits(rng, stageDigits(rng, lvl, opts));
// The place of a digit that occurs once in n, picked at random (ones place excluded when `notOnes`).
function uniquePlace(rng, n, { notOnes = false } = {}) {
    const ds = digitsUp(n);
    const places = ds.map((_, i) => i).filter(i => ds[i] !== 0 && ds.filter(x => x === ds[i]).length === 1 && !(notOnes && i === 0));
    return places.length ? rc(rng, places) : -1;
}
const expandedTex = (n) => expandedParts(n).map(fmt).join(' + ');
const partsText = (n) => digitsUp(n).map((d, i) => [d, i]).filter(([d]) => d).reverse()
    .map(([d, i]) => `$${d}$ ${d === 1 ? placeUnit(i) : PLACE_NAMES[i]}`);
const wordsFit = (n) => n < 1e6;
// "$1$ ten", "$3$ tens".
const count = (k, unit) => `$${k}$ ${unit}${k === 1 ? '' : 's'}`;

// ─── Place value ─────────────────────────────────────────────────────────────
const placeValue = {
    Easy: [
        // Base-ten blocks (up to 3 digits).
        (rng, lvl) => {
            if (lvl.digits > 5) return null;
            const h = lvl.digits >= 3 ? ri(rng, 0, 4) : 0, t = ri(rng, 1, 9), o = ri(rng, 0, 9), n = h * 100 + t * 10 + o;
            return {
                clue: rc(rng, ['What number do the base-ten blocks show?', 'Write the number shown by the blocks.']),
                ...numAnswer(n), worked: `${h ? `${count(h, 'hundred')}, ` : ''}${count(t, 'ten')} and ${count(o, 'one')} make $${n}$`,
                diagram: { type: 'base-ten', essential: true, hundreds: h, tens: t, ones: o },
            };
        },
        (rng, lvl) => {
            const n = distinctDigitNumber(rng, stageDigits(rng, lvl)), i = uniquePlace(rng, n, { notOnes: true });
            if (i < 0) return null;
            const d = digitsUp(n)[i];
            return {
                clue: rc(rng, [`What is the value of the $${d}$ in $${fmt(n)}$?`, `In the number $${fmt(n)}$, what is the $${d}$ worth?`]),
                ...numAnswer(d * 10 ** i), worked: `The $${d}$ is in the ${PLACE_NAMES[i]} place, so it is worth $${fmt(d * 10 ** i)}$`,
            };
        },
        (rng, lvl) => {
            const n = distinctDigitNumber(rng, stageDigits(rng, lvl)), i = uniquePlace(rng, n);
            if (i < 0) return null;
            const d = digitsUp(n)[i];
            return {
                clue: `Which place is the $${d}$ in, in the number $${fmt(n)}$?`,
                answer: PLACE_NAMES[i], worked: `Reading from the right: ${PLACE_NAMES.slice(0, i + 1).join(', ')}. The $${d}$ is in the ${PLACE_NAMES[i]} place`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl);
            return {
                clue: `Write ${andList(partsText(n))} as a number.`,
                ...numAnswer(n), worked: `$${expandedTex(n)} = ${fmt(n)}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl);
            if (expandedParts(n).length < 2) return null;
            return {
                clue: rc(rng, [`What number is $${expandedTex(n)}$?`, `Write $${expandedTex(n)}$ as one number.`]),
                ...numAnswer(n), worked: `$${expandedTex(n)} = ${fmt(n)}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { max: Math.min(lvl.digits, 6) });
            if (!wordsFit(n)) return null;
            return {
                clue: `Write in numerals: ${numberWords(n)}.`,
                ...numAnswer(n), worked: `${numberWords(n)} $= ${fmt(n)}$`,
            };
        },
    ],
    Medium: [
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { min: Math.max(3, lvl.minDigits) }), i = ri(rng, 1, Math.min(3, String(n).length - 1));
            const count = Math.floor(n / 10 ** i);
            return {
                clue: rc(rng, [`How many ${PLACE_NAMES[i]} are there in $${fmt(n)}$ altogether?`, `How many groups of $${fmt(10 ** i)}$ can be made from $${fmt(n)}$?`]),
                ...numAnswer(count), worked: `$${fmt(n)} = ${fmt(count)}$ ${PLACE_NAMES[i]} and $${fmt(n % 10 ** i)}$ left over, so there are $${fmt(count)}$ ${PLACE_NAMES[i]}`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl), step = 10 ** ri(rng, 1, Math.min(3, lvl.digits - 1)), more = rng() < 0.5;
            const r = more ? n + step : n - step;
            if (r <= 0 || String(r).length > lvl.digits) return null;
            return {
                clue: rc(rng, [
                    `What number is $${fmt(step)}$ ${more ? 'more' : 'less'} than $${fmt(n)}$?`,
                    `Find the number that is $${fmt(step)}$ ${more ? 'more' : 'less'} than $${fmt(n)}$.`,
                ]),
                ...numAnswer(r), worked: `Only the ${PLACE_NAMES[Math.round(Math.log10(step))]} digit changes: $${fmt(n)} ${more ? '+' : '-'} ${fmt(step)} = ${fmt(r)}$`,
            };
        },
        (rng, lvl) => {
            const n = distinctDigitNumber(rng, stageDigits(rng, lvl, { min: Math.max(3, lvl.minDigits) })), i = ri(rng, 1, String(n).length - 1);
            return {
                clue: `Which digit is in the ${PLACE_NAMES[i]} place of $${fmt(n)}$?`,
                answer: String(digitsUp(n)[i]), worked: `$${fmt(n)}$: the ${PLACE_NAMES[i]} digit is $${digitsUp(n)[i]}$`,
            };
        },
        (rng, lvl) => {
            // Words for a number (the key keeps to 60 characters, so up to five digits).
            const n = stageNumber(rng, lvl, { min: 2, max: Math.min(lvl.digits, 5) }), words = numberWords(n);
            if (words.length > 60) return null;
            return { clue: `Write $${fmt(n)}$ in words.`, answer: words, worked: `$${fmt(n)}$ is ${andList(partsText(n))}: ${words}` };
        },
    ],
    Hard: [
        (rng, lvl) => {
            const k = Math.min(lvl.digits, ri(rng, 3, 5) + (lvl.digits > 5 ? 1 : 0)), ds = shuffled(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k);
            if (!ds.includes(0) && rng() < 0.6) ds[k - 1] = 0;
            const all = digitArrangements(ds), big = rng() < 0.5, ans = big ? Math.max(...all) : Math.min(...all);
            return {
                clue: `Use each of the digits $${ds.join(',\\ ')}$ once to make the ${big ? 'largest' : 'smallest'} possible number.`,
                ...numAnswer(ans), worked: big ? `Put the digits from largest to smallest: $${fmt(ans)}$` : `Smallest non-zero digit first, then the rest from smallest up: $${fmt(ans)}$`,
            };
        },
        (rng, lvl) => {
            const d = Math.min(lvl.digits, 4), n = distinctDigitNumber(rng, d), ds = digitsUp(n);
            const clues = ds.map((x, i) => `my ${PLACE_NAMES[i]} digit is $${x}$`).reverse();
            const sw = shuffled(rng, clues);
            return {
                clue: `I am a ${d}-digit number. ${sw[0][0].toUpperCase() + sw[0].slice(1)}, ${andList(sw.slice(1))}. What number am I?`,
                ...numAnswer(n), worked: `Put each digit in its place: $${fmt(n)}$`,
            };
        },
        (rng, lvl) => {
            const n = distinctDigitNumber(rng, stageDigits(rng, lvl, { min: 3 })), i = uniquePlace(rng, n, { notOnes: true });
            if (i < 1) return null;
            const d = digitsUp(n)[i], wrongI = i > 1 ? i - 1 : i + 1;
            if (wrongI >= String(n).length) return null;
            const who = rc(rng, ['Sam', 'Ava', 'Leo', 'Ruby', 'Omar', 'Isla']);
            return {
                clue: `${who} says the $${d}$ in $${fmt(n)}$ is worth $${fmt(d * 10 ** wrongI)}$. Is ${who} correct? Explain.`,
                answer: `No, ${d * 10 ** i}`, answerDisplay: `No, $${fmt(d * 10 ** i)}$`,
                worked: `The $${d}$ is in the ${PLACE_NAMES[i]} place, so it is worth $${fmt(d * 10 ** i)}$, not $${fmt(d * 10 ** wrongI)}$`,
            };
        },
        (rng, lvl) => {
            const d = stageDigits(rng, lvl, { min: 3 }), digit = ri(rng, 1, 9);
            const ds = digitsUp(numberWithDigits(rng, d));
            const [a, b] = shuffled(rng, ds.map((x, i) => i)).slice(0, 2).sort((x, y) => y - x);
            ds[a] = digit; ds[b] = digit;
            if (ds.filter(x => x === digit).length !== 2 || ds[d - 1] === 0) return null;
            const n = Number(ds.slice().reverse().join('')), diffV = digit * 10 ** a - digit * 10 ** b;
            return {
                clue: `What is the difference between the values of the two $${digit}$s in $${fmt(n)}$?`,
                ...numAnswer(diffV), worked: `$${fmt(digit * 10 ** a)} - ${fmt(digit * 10 ** b)} = ${fmt(diffV)}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { min: 3 }), i = ri(rng, 1, Math.min(3, String(n).length - 1)), k = ri(rng, 2, 9);
            const r = n + k * 10 ** i;
            if (String(r).length > lvl.digits) return null;
            return {
                clue: `A number is increased by $${k}$ ${PLACE_NAMES[i]} to make $${fmt(r)}$. What was the number?`,
                ...numAnswer(n), worked: `$${k}$ ${PLACE_NAMES[i]} $= ${fmt(k * 10 ** i)}$, and $${fmt(r)} - ${fmt(k * 10 ** i)} = ${fmt(n)}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { max: Math.min(lvl.digits, 6) });
            if (!wordsFit(n) || !digitsUp(n).includes(0)) return null;
            const who = rc(rng, ['Kai', 'Zara', 'Noah', 'Mila']), bad = Number(String(n).replace(/0/g, ''));
            if (bad === n || bad < 10) return null;
            return {
                clue: `${who} writes "${numberWords(n)}" as $${fmt(bad)}$. What should ${who} have written?`,
                ...numAnswer(n), worked: `Zeros hold the empty places: ${numberWords(n)} $= ${fmt(n)}$`,
            };
        },
    ],
};

// ─── Order and compare ───────────────────────────────────────────────────────
function nearPair(rng, lvl) {
    const d = stageDigits(rng, lvl), a = numberWithDigits(rng, d);
    // A neighbour that shares the leading digits, so the comparison needs place value.
    const i = ri(rng, 0, Math.max(0, d - 2)), b = a + (rng() < 0.5 ? -1 : 1) * ri(rng, 1, 9) * 10 ** i;
    if (b <= 0 || String(b).length !== d || b === a) return null;
    return [a, b];
}
const orderCompare = {
    Easy: [
        (rng, lvl) => {
            const p = nearPair(rng, lvl); if (!p) return null;
            const big = rng() < 0.5, ans = big ? Math.max(...p) : Math.min(...p);
            return {
                clue: rc(rng, [`Which is ${big ? 'larger' : 'smaller'}: $${fmt(p[0])}$ or $${fmt(p[1])}$?`, `Circle the ${big ? 'larger' : 'smaller'} number: $${fmt(p[0])}$, $${fmt(p[1])}$.`]),
                ...numAnswer(ans), worked: `Compare from the left: the first different digit decides, so $${fmt(ans)}$ is ${big ? 'larger' : 'smaller'}`,
            };
        },
        (rng, lvl) => {
            const p = nearPair(rng, lvl); if (!p) return null;
            const sym = p[0] > p[1] ? '>' : '<';
            return {
                clue: `Write $<$ or $>$ in the box: $${fmt(p[0])} \\square ${fmt(p[1])}$`,
                answer: sym, answerDisplay: `$${fmt(p[0])} ${sym} ${fmt(p[1])}$`,
                worked: `$${fmt(p[0])}$ is ${sym === '>' ? 'greater' : 'less'} than $${fmt(p[1])}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl), before = rng() < 0.5, r = before ? n - 1 : n + 1;
            if (r <= 0) return null;
            return {
                clue: before ? `What number comes just before $${fmt(n)}$?` : `What number comes just after $${fmt(n)}$?`,
                ...numAnswer(r), worked: `$${fmt(n)} ${before ? '-' : '+'} 1 = ${fmt(r)}$`,
            };
        },
        (rng, lvl) => {
            // A marked point on a number line labelled in its own steps.
            const step = 10 ** ri(rng, 0, Math.max(0, Math.min(3, lvl.digits - 2)));
            const start = step * 10 * ri(rng, 0, lvl.digits >= 3 ? 9 : 4), k = ri(rng, 1, 9);
            const v = start + k * step;
            return {
                clue: rc(rng, ['What number is marked by the ? on the number line?', 'Count the steps along the number line. What number is at the ?']),
                ...numAnswer(v), worked: `The marks go up in $${fmt(step)}$s: $${fmt(start)} + ${k} \\times ${fmt(step)} = ${fmt(v)}$`,
                diagram: { type: 'number-line', essential: true, from: start, to: start + 10 * step, step, labelEvery: 10, marks: [{ v, s: '?' }] },
            };
        },
    ],
    Medium: [
        (rng, lvl) => {
            // Four numbers with the same first digit, so each comparison needs a later place.
            const d = stageDigits(rng, lvl, { min: Math.max(2, lvl.minDigits) }), lo = ri(rng, 1, 9) * 10 ** (d - 1);
            const nums = distinctInts(rng, 4, lo, lo + 10 ** (d - 1) - 1);
            if (nums.length < 4) return null;
            const up = rng() < 0.5, sorted = [...nums].sort((a, b) => (up ? a - b : b - a));
            return {
                clue: `Order from ${up ? 'smallest to largest' : 'largest to smallest'}: $${nums.map(fmt).join(',\\ ')}$`,
                answer: sorted.join(', '), answerDisplay: `$${sorted.map(fmt).join(',\\ ')}$`,
                worked: `Compare the digits from the left in each place: $${sorted.map(fmt).join(up ? ' < ' : ' > ')}$`,
            };
        },
        (rng, lvl) => {
            // A number line labelled every fifth tick: count on from a labelled mark.
            const step = 10 ** ri(rng, 0, Math.max(0, Math.min(3, lvl.digits - 2)));
            const room = Math.floor((10 ** lvl.digits - 1 - 20 * step) / (5 * step));
            if (room < 0) return null;
            const start = step * 5 * ri(rng, 0, Math.min(18, room)), k = rc(rng, [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19]);
            const v = start + k * step;
            return {
                clue: rc(rng, ['The number line goes up in equal steps. What number is at the ?', 'Only some marks on this number line are labelled. What number does the ? show?']),
                ...numAnswer(v), worked: `Each small step is $${fmt(step)}$, so the ? is $${fmt(start)} + ${k} \\times ${fmt(step)} = ${fmt(v)}$`,
                diagram: { type: 'number-line', essential: true, from: start, to: start + 20 * step, step, labelEvery: 5, marks: [{ v, s: '?' }] },
            };
        },
        (rng, lvl) => {
            const step = 10 ** ri(rng, 0, Math.max(0, Math.min(3, lvl.digits - 2))), a = step * ri(rng, 1, 40), gap = step * 2 * ri(rng, 2, 9);
            const b = a + gap, mid = a + gap / 2;
            if (String(b).length > lvl.digits) return null;
            return {
                clue: `What number is halfway between $${fmt(a)}$ and $${fmt(b)}$?`,
                ...numAnswer(mid), worked: `The gap is $${fmt(gap)}$; half of it is $${fmt(gap / 2)}$, and $${fmt(a)} + ${fmt(gap / 2)} = ${fmt(mid)}$`,
            };
        },
        (rng, lvl) => {
            const d = stageDigits(rng, lvl, { min: 2 }), a = numberWithDigits(rng, d), span = 10 ** Math.max(1, d - 1);
            const b = a + span;
            if (String(b).length > lvl.digits) return null;
            const inside = ri(rng, a + 1, b - 1), outside = shuffled(rng, [a - ri(rng, 1, span), b + ri(rng, 1, span), b]).filter(x => x > 0).slice(0, 2);
            const opts = shuffled(rng, [inside, ...outside]);
            return {
                clue: `Which of these numbers is between $${fmt(a)}$ and $${fmt(b)}$: $${opts.map(fmt).join(',\\ ')}$?`,
                ...numAnswer(inside), worked: `$${fmt(a)} < ${fmt(inside)} < ${fmt(b)}$`,
            };
        },
    ],
    Hard: [
        (rng, lvl) => {
            const d = stageDigits(rng, lvl, { min: Math.max(2, lvl.minDigits) }), sorted = distinctInts(rng, 5, 10 ** (d - 1), 10 ** d - 1).sort((a, b) => a - b);
            if (sorted.length < 5) return null;
            const from = ri(rng, 0, 4), to = (from + ri(rng, 2, 3)) % 5, list = [...sorted];
            const [x] = list.splice(from, 1); list.splice(to, 0, x);
            const wrong = list.findIndex((v, i) => v !== sorted[i]);
            if (wrong < 0) return null;
            // The number that is out of place is the one that moved.
            return {
                clue: `These numbers should go from smallest to largest, but one is in the wrong place: $${list.map(fmt).join(',\\ ')}$. Which number is in the wrong place?`,
                ...numAnswer(x), worked: `In order: $${sorted.map(fmt).join(',\\ ')}$. $${fmt(x)}$ has moved`,
            };
        },
        (rng, lvl) => {
            const d = stageDigits(rng, lvl, { min: 2 }), a = numberWithDigits(rng, d), gap = ri(rng, 5, 60);
            const b = a + gap;
            return {
                clue: `How many whole numbers are there between $${fmt(a)}$ and $${fmt(b)}$ (not counting $${fmt(a)}$ and $${fmt(b)}$)?`,
                answer: String(gap - 1), worked: `$${fmt(b)} - ${fmt(a)} = ${gap}$, and leaving out both ends gives $${gap} - 1 = ${gap - 1}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { min: 2 }), even = rng() < 0.5;
            const r = even ? (n % 2 === 0 ? n - 2 : n - 1) : (n % 2 === 1 ? n + 2 : n + 1);
            return {
                clue: even ? `What is the largest even number less than $${fmt(n)}$?` : `What is the smallest odd number greater than $${fmt(n)}$?`,
                ...numAnswer(r), worked: even ? `Count back from $${fmt(n)}$ to the first even number: $${fmt(r)}$` : `Count on from $${fmt(n)}$ to the first odd number: $${fmt(r)}$`,
            };
        },
        (rng, lvl) => {
            const k = Math.min(lvl.digits, ri(rng, 3, 4)), ds = shuffled(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k);
            const all = digitArrangements(ds).sort((a, b) => a - b), limit = all[ri(rng, 2, all.length - 2)] + ri(rng, 1, 9);
            const under = all.filter(v => v < limit);
            if (!under.length) return null;
            const ans = under.at(-1);
            return {
                clue: `Use each of the digits $${ds.join(',\\ ')}$ once to make the largest number that is less than $${fmt(limit)}$.`,
                ...numAnswer(ans), worked: `Try the arrangements just below $${fmt(limit)}$: the largest is $${fmt(ans)}$`,
            };
        },
        (rng, lvl) => {
            const d = stageDigits(rng, lvl, { min: 2 }), sorted = distinctInts(rng, 4, 10 ** (d - 1), 10 ** d - 1).sort((a, b) => b - a);
            if (sorted.length < 4) return null;
            const i = ri(rng, 0, 2), list = [...sorted];
            [list[i], list[i + 1]] = [list[i + 1], list[i]];
            const who = rc(rng, ['Mia', 'Jack', 'Priya', 'Ethan']);
            return {
                clue: `${who} writes these numbers from largest to smallest: $${list.map(fmt).join(',\\ ')}$. Which two numbers are in the wrong order?`,
                answer: `${list[i]} and ${list[i + 1]}`, answerDisplay: `$${fmt(list[i])}$ and $${fmt(list[i + 1])}$`,
                worked: `$${fmt(list[i + 1])} > ${fmt(list[i])}$, so they swap: $${sorted.map(fmt).join(',\\ ')}$`,
            };
        },
        (rng, lvl) => {
            const step = 10 ** ri(rng, 1, Math.max(1, Math.min(3, lvl.digits - 1))), n = ri(rng, 3, 5);
            const top = Math.floor((10 ** lvl.digits - 1) / step) - n;
            if (top < 2) return null;
            // Start off the decade, so the pattern is not just the place-value counting sequence.
            const a = step * ri(rng, 1, Math.min(top, 60)) + (rng() < 0.6 ? ri(rng, 1, step - 1) : 0);
            const seq = Array.from({ length: n + 1 }, (_, k) => a + k * step), hole = ri(rng, 1, n - 1);
            if (String(seq.at(-1)).length > lvl.digits) return null;
            const shown = seq.map((v, k) => (k === hole ? '\\square' : fmt(v)));
            return {
                clue: `The numbers go up by the same amount each time. Find the missing number: $${shown.join(',\\ ')}$`,
                ...numAnswer(seq[hole]), worked: `They go up by $${fmt(step)}$: $${fmt(seq[hole - 1])} + ${fmt(step)} = ${fmt(seq[hole])}$`,
            };
        },
    ],
};

// ─── Partition and regroup ───────────────────────────────────────────────────
const partition = {
    Easy: [
        (rng, lvl) => {
            const n = stageNumber(rng, lvl), parts = expandedParts(n);
            if (parts.length < 3) return null;
            const hole = ri(rng, 0, parts.length - 1);
            const shown = parts.map((p, i) => (i === hole ? '\\square' : fmt(p)));
            return {
                clue: `Find the missing number: $${fmt(n)} = ${shown.join(' + ')}$`,
                ...numAnswer(parts[hole]), worked: `$${fmt(n)} = ${expandedTex(n)}$, so the box is $${fmt(parts[hole])}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl);
            if (expandedParts(n).length < 2) return null;
            return {
                clue: rc(rng, [`Write $${fmt(n)}$ in expanded form.`, `Partition $${fmt(n)}$ into its place values.`]),
                answer: expandedParts(n).join(' + '), answerDisplay: `$${expandedTex(n)}$`,
                worked: `${andList(partsText(n))}: $${expandedTex(n)}$`,
            };
        },
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, 3)), t = Math.floor(n / 10) % 10, o = n % 10;
            if (!t || n < 100) return null;
            return {
                clue: `Complete: $${n} = ${Math.floor(n / 100)}$ hundreds $+ \\square$ tens $+ ${o}$ ones`,
                answer: String(t), worked: `$${n} = ${Math.floor(n / 100) * 100} + ${t * 10} + ${o}$, so there are $${t}$ tens`,
            };
        },
        (rng, lvl) => {
            const n = numberWithDigits(rng, 2), t = Math.floor(n / 10), o = n % 10;
            if (lvl.digits > 5) return null;
            return {
                clue: `How many tens and ones make $${n}$?`, answer: `${t} tens and ${o} ones`,
                answerDisplay: `$${t}$ tens and $${o}$ ones`, worked: `$${n} = ${t * 10} + ${o}$`,
                ...(rng() < 0.5 ? { diagram: { type: 'base-ten', essential: false, tens: t, ones: o } } : {}),
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { min: 3 }), parts = expandedParts(n);
            if (parts.length < 2) return null;
            const order = shuffled(rng, parts);
            return {
                clue: `What number is $${order.map(fmt).join(' + ')}$?`,
                ...numAnswer(n), worked: `Put the parts in place-value order: $${expandedTex(n)} = ${fmt(n)}$`,
            };
        },
        (rng, lvl) => {
            const n = stageNumber(rng, lvl, { min: 3, max: Math.min(lvl.digits, 4) });
            return {
                clue: `Partition $${fmt(n)}$ into ${PLACE_NAMES.slice(0, String(n).length).reverse().join(', ').replace(/, ([^,]*)$/, ' and $1')}.`,
                answer: partsText(n).join(', ').replace(/\$/g, ''), answerDisplay: andList(partsText(n)),
                worked: `$${fmt(n)} = ${expandedTex(n)}$`,
            };
        },
    ],
    Medium: [
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, ri(rng, 3, 4))), t = Math.floor(n / 10), o = n % 10;
            if (!o) return null;
            return {
                clue: `Complete: $${fmt(n)} = \\square$ tens $+ ${o}$ ones`,
                ...numAnswer(t), worked: `$${fmt(n)} = ${fmt(t * 10)} + ${o}$, and $${fmt(t * 10)}$ is $${fmt(t)}$ tens`,
            };
        },
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, ri(rng, 3, 4))), h = Math.floor(n / 100), r = n % 100;
            if (r < 10) return null;
            return {
                clue: `Complete: $${fmt(n)} = ${h}$ hundreds $+ \\square$ ones`,
                answer: String(r), worked: `$${h}$ hundreds $= ${fmt(h * 100)}$, and $${fmt(n)} - ${fmt(h * 100)} = ${r}$`,
            };
        },
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, 3)), t = Math.floor(n / 10), o = n % 10;
            return {
                clue: `Write $${n}$ as tens and ones only.`, answer: `${t} tens and ${o} ones`,
                answerDisplay: `$${t}$ tens and $${o}$ ones`, worked: `$${n} = ${t * 10} + ${o}$, and $${t * 10}$ is $${t}$ tens`,
            };
        },
        (rng, lvl) => {
            const h = ri(rng, 1, lvl.digits >= 3 ? 7 : 0), t = ri(rng, 11, 19), o = ri(rng, 1, 9), n = h * 100 + t * 10 + o;
            if (!h) return null;
            return {
                clue: `What number is $${h}$ hundreds, $${t}$ tens and $${o}$ ones?`,
                ...numAnswer(n), worked: `$${t}$ tens $= ${t * 10}$, so $${h * 100} + ${t * 10} + ${o} = ${n}$`,
            };
        },
        (rng, lvl) => {
            const t = ri(rng, 12, lvl.digits >= 3 ? 95 : 9), o = ri(rng, 1, 9), n = t * 10 + o;
            if (t < 12) return null;
            return {
                clue: `What number is $${t}$ tens and $${o}$ ones?`, ...numAnswer(n), worked: `$${t}$ tens $= ${t * 10}$, and $${t * 10} + ${o} = ${n}$`,
            };
        },
        (rng, lvl) => {
            // Renaming a larger place: thousands as hundreds, or ten thousands as thousands.
            const i = lvl.digits >= 5 ? ri(rng, 2, 3) : 2, n = numberWithDigits(rng, Math.min(lvl.digits, i + 2));
            const big = Math.floor(n / 10 ** i), rest = n % 10 ** i;
            return {
                clue: `Complete: $${fmt(n)} = \\square$ ${PLACE_NAMES[i]} $+ ${fmt(rest)}$`,
                ...numAnswer(big), worked: `$${fmt(n)} = ${fmt(big * 10 ** i)} + ${fmt(rest)}$, and $${fmt(big * 10 ** i)}$ is $${fmt(big)}$ ${PLACE_NAMES[i]}`,
            };
        },
    ],
    Hard: [
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, ri(rng, 3, 4))), box = rng() < 0.5 ? 100 : 10;
            const item = rc(rng, [['pencils', 'boxes'], ['stickers', 'sheets'], ['beads', 'bags'], ['cards', 'packs']]);
            const full = Math.floor(n / box);
            return {
                clue: `There are $${fmt(n)}$ ${item[0]}. They are packed into ${item[1]} of $${box}$. How many full ${item[1]} can be made?`,
                ...numAnswer(full), worked: `$${fmt(n)}$ is $${fmt(full)}$ ${box === 100 ? 'hundreds' : 'tens'} and $${n % box}$ more, so $${fmt(full)}$ full ${item[1]}`,
            };
        },
        (rng, lvl) => {
            const h = ri(rng, 2, 8), t = ri(rng, 0, 9), o = ri(rng, 0, 9), n = h * 100 + t * 10 + o;
            if (lvl.digits < 3) return null;
            const give = ri(rng, 1, h - 1), parts = [give * 100, (h - give) * 100 + t * 10, o].filter(Boolean);
            const hole = parts.length > 2 ? 1 : 0;
            const shown = parts.map((p, i) => (i === hole ? '\\square' : fmt(p)));
            return {
                clue: `Find the missing number: $${n} = ${shown.join(' + ')}$`,
                ...numAnswer(parts[hole]), worked: `$${n} - ${parts.filter((_, i) => i !== hole).join(' - ')} = ${parts[hole]}$`,
            };
        },
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, 3)), h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10;
            if (h < 2) return null;
            const who = rc(rng, ['Ella', 'Max', 'Sofia', 'Jai']), right = rng() < 0.5;
            const tensShown = right ? t + 10 : t + ri(rng, 1, 9);
            const hShown = h - 1;
            const ok = hShown * 100 + tensShown * 10 + o === n;
            return {
                clue: `${who} says $${n} = ${hShown}$ hundreds $+ ${tensShown}$ tens $+ ${o}$ ones. Is ${who} correct? Explain.`,
                answer: ok ? 'Yes' : `No, ${hShown * 100 + tensShown * 10 + o}`,
                answerDisplay: ok ? 'Yes' : `No, it makes $${hShown * 100 + tensShown * 10 + o}$`,
                worked: `$${hShown * 100} + ${tensShown * 10} + ${o} = ${hShown * 100 + tensShown * 10 + o}$${ok ? ', which is correct' : `, not $${n}$`}`,
            };
        },
        (rng, lvl) => {
            const t = ri(rng, 12, 38), o = ri(rng, 0, 9), h = ri(rng, 1, 5), n = h * 100 + t * 10 + o;
            if (lvl.digits < 3) return null;
            return {
                clue: `Find the missing number: $\\square$ hundreds $+ ${t}$ tens $+ ${o}$ ones $= ${n}$`,
                answer: String(h), worked: `$${t}$ tens $= ${t * 10}$, and $${n} - ${t * 10} - ${o} = ${h * 100}$, which is $${h}$ hundreds`,
            };
        },
        (rng, lvl) => {
            const n = numberWithDigits(rng, Math.min(lvl.digits, ri(rng, 3, 4))), item = rc(rng, [['$\\$100$ notes', 100], ['$\\$10$ notes', 10]]);
            const k = Math.floor(n / item[1]), left = n - k * item[1];
            return {
                clue: `A shop has $\\$${fmt(n)}$ in its till. How many ${item[0]} could it be changed into, and how many dollars would be left over?`,
                answer: `${k}, ${left}`, answerDisplay: `$${fmt(k)}$ notes, $\\$${left}$ left`,
                worked: `$${fmt(n)} = ${fmt(k)} \\times ${item[1]} + ${left}$`,
            };
        },
        (rng, lvl) => {
            // Rename one unit of a place as ten of the place below: 34 567 = 30 000 + 3 thousands + 15 hundreds + 67.
            const d = Math.min(lvl.digits, ri(rng, 4, 6)), n = numberWithDigits(rng, d), i = ri(rng, 1, d - 3);
            if (d < 4 || i < 1) return null;
            const ds = digitsUp(n), up = ds[i + 1];
            if (!up) return null;
            const higher = n - (n % 10 ** (i + 2)), ten = ds[i] + 10, left = n % 10 ** i;
            if (!higher || !left) return null;
            return {
                clue: `Complete by renaming one ${placeUnit(i + 1)}: $${fmt(n)} = ${fmt(higher)} + ${up - 1}$ ${PLACE_NAMES[i + 1]} $+ \\square$ ${PLACE_NAMES[i]} $+ ${fmt(left)}$`,
                ...numAnswer(ten), worked: `One ${placeUnit(i + 1)} is ten ${PLACE_NAMES[i]}, so the ${PLACE_NAMES[i]} become $${ds[i]} + 10 = ${ten}$`,
            };
        },
    ],
};

const KINDS = { 'place-value': placeValue, 'order-compare': orderCompare, partition };
