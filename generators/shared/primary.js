// =============================================================
// generators/shared/primary.js — what the primary-stage topics share.
//
// One generator per focus-area family serves Stages 1, 2 and 3: each question kind is
// written once and sized by the stage's level below (the numbers a stage works with, the
// places it names, the facts it knows). A new primary topic reads `levelFor(ctx.stage)`
// rather than branching on the stage, so Early Stage 1 or a Stage 3 extension is one row.
// =============================================================

import { ri, rc } from '../genUtils.js';
import { pickOp } from './opPicker.js';

/**
 * The number range and vocabulary of each primary stage.
 *   digits     largest whole number, in digits (3 → up to 999)
 *   minDigits  smallest whole number usually asked about, in digits
 *   addMax     largest sum or starting number in addition and subtraction
 *   bonds      number bonds the stage knows (to 10, 20, …)
 *   facts      multiplication tables the stage uses (×2, ×5 …)
 *   factMax    largest factor in a multiplication fact
 *   divisorMax largest divisor in short division
 *   rank       1, 2 or 3: a kind that suits only some stages checks it
 *   year       a short word for the stage's learners in contexts ("Year 2")
 */
export const PRIMARY_LEVELS = {
    'Stage 1': { rank: 1, digits: 3, minDigits: 2, addMax: 100, bonds: [10, 20], facts: [2, 5, 10], factMax: 10, divisorMax: 5, year: 'Year 2' },
    'Stage 2': { rank: 2, digits: 5, minDigits: 3, addMax: 999, bonds: [10, 20, 100], facts: [2, 3, 4, 5, 6, 7, 8, 9, 10], factMax: 10, divisorMax: 10, year: 'Year 4' },
    'Stage 3': { rank: 3, digits: 7, minDigits: 4, addMax: 99999, bonds: [100, 1000], facts: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], factMax: 12, divisorMax: 9, year: 'Year 6' },
};

/** The level for a stage; Stage 1's when the stage has none (a safe, small range). */
export const levelFor = (stage) => PRIMARY_LEVELS[stage] ?? PRIMARY_LEVELS['Stage 1'];

/** Place names from ones upwards. */
export const PLACE_NAMES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'];
/** The singular of a place name ("hundred", "ten thousand"). */
export const placeUnit = (i) => ['one', 'ten', 'hundred', 'thousand', 'ten thousand', 'hundred thousand', 'million'][i];

/** A whole number with `d` digits (no leading zero). */
export const numberWithDigits = (rng, d) => ri(rng, 10 ** (d - 1), 10 ** d - 1);

/** A number size for the stage: between its usual smallest and its largest number of digits. */
export const stageDigits = (rng, lvl, { min = lvl.minDigits, max = lvl.digits } = {}) => ri(rng, Math.max(1, min), Math.max(min, max));

/** Digits of n from ones upwards: 347 → [7, 4, 3]. */
export const digitsUp = (n) => String(n).split('').reverse().map(Number);

/** The number as maths: 4 digits and more grouped with a thin space (12 345). */
export const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');

/** An answer and its printed form: a number of 4 or more digits prints grouped. */
export const numAnswer = (n) => (Math.abs(n) >= 1000 ? { answer: String(n), answerDisplay: `$${fmt(n)}$` } : { answer: String(n) });

/** Expanded form parts, largest first, zeros left out: 3047 → [3000, 40, 7]. */
export const expandedParts = (n) => digitsUp(n).map((d, i) => d * 10 ** i).filter(Boolean).reverse();

/** A number whose digits are all different and none is zero, for "which place is the 4 in". */
export function distinctDigitNumber(rng, d) {
    const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const out = [];
    for (let i = 0; i < d; i++) out.push(pool.splice(ri(rng, 0, pool.length - 1), 1)[0]);
    return Number(out.join(''));
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function underThousand(n) {
    const h = Math.floor(n / 100), r = n % 100;
    const rest = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : '');
    if (!h) return rest;
    return `${ONES[h]} hundred` + (r ? ` and ${rest}` : '');
}

/** A whole number in words, Australian style: 3047 → "three thousand and forty-seven". */
export function numberWords(n) {
    if (n === 0) return 'zero';
    const parts = [];
    const m = Math.floor(n / 1e6), t = Math.floor((n % 1e6) / 1000), u = n % 1000;
    if (m) parts.push(`${underThousand(m)} million`);
    if (t) parts.push(`${underThousand(t)} thousand`);
    if (u) parts.push(u < 100 && parts.length ? `and ${underThousand(u)}` : underThousand(u));
    return parts.join(' ').replace(/ and and /g, ' and ');
}

/** Shuffle a copy of a list. */
export function shuffled(rng, list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/** `k` different numbers from lo to hi (fewer only if the range is too small). */
export function distinctInts(rng, k, lo, hi) {
    const seen = new Set();
    for (let tries = 0; seen.size < k && tries < k * 40; tries++) seen.add(ri(rng, lo, hi));
    return [...seen];
}

/** Every number made by using each digit once (no leading zero). */
export function digitArrangements(digits) {
    const out = new Set();
    const go = (left, acc) => {
        if (!left.length) { if (acc[0] !== '0') out.add(Number(acc)); return; }
        left.forEach((d, i) => go([...left.slice(0, i), ...left.slice(i + 1)], acc + d));
    };
    go(digits.map(String), '');
    return [...out];
}

/** A list read aloud: "a, b and c". */
export const andList = (items) => (items.length < 2 ? String(items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** One of a list, as rc() does; re-exported so primary topics import from one place. */
export const pick = rc;

/**
 * A topic generator from its question kinds: KINDS[op][difficulty] is a list of
 * (rng, lvl) => question | null. A kind returns null when it does not suit the stage, and
 * another kind is tried. `finish` tidies every question (wording fixes shared by the kinds).
 */
// "$1$ cubes" reads "$1$ cube": kinds build counts from variables, so the one case is mended
// here for every primary topic. It covers $1$, "= 1$" at the end of a sum, and a bare 1.
const COUNT_NOUNS = 'marks|jumps|tenths|units|cubes|counters|days|tens|ones|hundreds|thousands|squares|blocks|cups|glasses|minutes|hours|layers|rows|columns|jugs|spoons|sides|triangles|rectangles|faces|edges|stickers|marbles|beads|shells|steps|moves|tiles|groups|towers|balls|apples|pieces|parts|weeks|months|years|seconds|vertices';
const ONE_COUNT = new RegExp(`(\\$1\\$|(?<![\\d.,])1\\$|(?<![\\d.,$\\\\])\\b1) (${COUNT_NOUNS})\\b`, 'g');
const singular = (w) => (w === 'vertices' ? 'vertex' : w.replace(/s$/, ''));
export function oneCount(q) {
    for (const k of ['clue', 'answer', 'answerDisplay', 'worked']) {
        if (typeof q[k] === 'string') q[k] = q[k].replace(ONE_COUNT, (_, one, w) => `${one} ${singular(w)}`);
    }
    return q;
}

// "How many litres …?" and "How many minutes …?" are answered with the unit, not a bare number.
const ASKED_UNIT = /how many\s+(?:more\s+)?(millilitres|litres|minutes|hours|seconds|millimetres|centimetres|kilometres|metres|kilograms|grams|degrees|dollars)\b/i;
const BARE = /^\$?-?\d+(?:\\,\d{3})*(?:\.\d+)?\$?$/;
export function askedUnit(q) {
    const clue = String(q.clue || ''), shown = String(q.answerDisplay ?? q.answer);
    if (!BARE.test(shown)) return q;
    const num = shown.replace(/\$/g, '');
    const asked = ASKED_UNIT.exec(clue);
    if (/temperature/i.test(clue) && /range|how many degrees/i.test(clue)) q.answerDisplay = `$${num}$ °C`;
    else if (asked) {
        const unit = asked[1].toLowerCase();
        q.answerDisplay = unit === 'dollars' ? `$\\$${num}$` : `$${num}$ ${unit === 'degrees' ? '°C' : num === '1' ? unit.replace(/s$/, '') : unit}`;
        if (unit === 'degrees' && !/temperature|°C/i.test(clue)) q.answerDisplay = `$${num}$°`;
    }
    return q;
}

export function primaryGenerator(kinds, finish = (q) => q) {
    const ops = Object.keys(kinds);
    return (rng, diff, allowedOps, ctx = {}) => {
        const pool = ops.filter(k => allowedOps.includes(k));
        if (pool.length === 0) return null;
        const list = kinds[pickOp(rng, pool)][diff], lvl = levelFor(ctx.stage);
        for (let tries = 0; tries < 16; tries++) {
            const q = rc(rng, list)(rng, lvl);
            if (q) return oneCount(askedUnit(finish(q)));
        }
        return null;
    };
}
