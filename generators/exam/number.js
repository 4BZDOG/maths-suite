// generators/exam/number.js — exam-style variants (see ./index.js for the contract).
// Integers, Decimals, Fractions, Percentages, Financial Maths and Indices.

import { ri, rc, rcFresh, round, gcd, fracStr, simplify, money, mcq, coprimeNum, CALC_VERBS, MULT_VERBS, DIV_VERBS, fixedHU } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';

// ── Small helpers ─────────────────────────────────────────────────────────────
const sgn = (n) => (n < 0 ? `-${Math.abs(n)}` : `${n}`);          // plain signed integer
const parN = (n) => (n < 0 ? `(-${Math.abs(n)})` : `${n}`);        // bracketed when negative
// Exact decimal from a scaled integer: value = N * 10^e (e may be negative). Returns a string.
function decStr(N, e) {
    const neg = N < 0;
    let s = String(Math.abs(N));
    if (e >= 0) s += '0'.repeat(e);
    else {
        const k = -e;
        s = s.padStart(k + 1, '0');
        s = `${s.slice(0, s.length - k)}.${s.slice(s.length - k)}`;
        s = s.replace(/0+$/, '').replace(/\.$/, '');
    }
    return (neg && s !== '0' ? '-' : '') + s;
}
const fromTry = firstOf(200);

// ── Integers / order-compare (exclusive) ──────────────────────────────────────
function ordSorted(rng, n, lo, hi, distinct = true) {
    return fromTry(() => {
        const set = [];
        while (set.length < n) {
            const v = ri(rng, lo, hi);
            if (distinct && set.includes(v)) continue;
            set.push(v);
        }
        return set;
    }, 500);
}
function orderCompare(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            const list = ordSorted(rng, 5, -10, 10);
            const asc = [...list].sort((a, b) => a - b);
            return {
                clue: `Write from smallest to largest: $${list.join(', ')}$`,
                answer: `$${asc.join(', ')}$`, answerDisplay: `$${asc.join(', ')}$`,
                worked: `Reading the number line from left to right: $${asc.join(', ')}$`,
            };
        }
        const a = ri(rng, -15, 15);
        let b = ri(rng, -15, 15);
        while (b === a) b = ri(rng, -15, 15);
        return {
            clue: `Write < or > between $${a}$ and $${b}$ to make a true statement.`,
            answer: a < b ? '<' : '>', answerDisplay: `$${a} ${a < b ? '<' : '>'} ${b}$`,
            worked: `$${a}$ is ${a < b ? 'left' : 'right'} of $${b}$ on the number line, so $${a} ${a < b ? '<' : '>'} ${b}$`,
        };
    }
    if (diff === 'Medium') {
        const list = ordSorted(rng, 6, -60, 60);
        const desc = rng() < 0.4;
        const sorted = [...list].sort((a, b) => (desc ? b - a : a - b));
        const word = desc ? 'largest to smallest' : 'smallest to largest';
        return {
            clue: `Write from ${word}: $${list.join(', ')}$`,
            answer: `$${sorted.join(', ')}$`, answerDisplay: `$${sorted.join(', ')}$`,
            worked: `Reading the number line ${desc ? 'from right to left' : 'from left to right'}: $${sorted.join(', ')}$`,
        };
    }
    // Hard: order the values of expressions
    return fromTry(() => {
        const items = [];
        const vals = [];
        while (items.length < 5) {
            const k = rng();
            let txt, v;
            if (k < 0.2) { const a = ri(rng, 2, 5), e = ri(rng, 2, 3); txt = `-${a}^{${e}}`; v = -(a ** e); }
            else if (k < 0.4) { const a = ri(rng, 2, 5), e = ri(rng, 2, 3); txt = `(-${a})^{${e}}`; v = (-a) ** e; }
            else if (k < 0.6) { const c = ri(rng, 1, 20); txt = `-${c}`; v = -c; }
            else if (k < 0.8) { const p = ri(rng, 0, 9), q = ri(rng, 1, 12); txt = `${p} - ${q}`; v = p - q; }
            else { const n = ri(rng, 1, 6); txt = `(-1)^{${n}}`; v = (-1) ** n; }
            if (vals.includes(v)) continue;
            vals.push(v); items.push({ txt, v });
        }
        const sorted = [...items].sort((x, y) => x.v - y.v);
        const shown = items.map(i => i.txt).join(', ');
        const ans = sorted.map(i => i.txt).join(', ');
        return {
            clue: `Write from smallest to largest: $${shown}$`,
            answer: `$${ans}$`, answerDisplay: `$${ans}$`,
            worked: `Evaluate each, then order by value: ${items.map(i => `$${i.txt} = ${i.v}$`).join(', ')}`,
        };
    }, 500);
}

// ── Integers / directed-context (exclusive) ───────────────────────────────────
const DIR_CONTEXTS = [
    { t: (n) => `a profit of $\\$${n}$`, s: 1 },
    { t: (n) => `a deposit of $\\$${n}$`, s: 1 },
    { t: (n) => `a temperature rise of $${n}°$C`, s: 1 },
    { t: (n) => `$${n}$ m above sea level`, s: 1 },
    { t: (n) => `going up $${n}$ floors`, s: 1 },
    { t: (n) => `a gain of $${n}$ kg`, s: 1 },
    { t: (n) => `a loss of $${n}$ goals`, s: -1 },
    { t: (n) => `going down $${n}$ floors`, s: -1 },
    { t: (n) => `spending $\\$${n}$`, s: -1 },
    { t: (n) => `$${n}$ m below sea level`, s: -1 },
    { t: (n) => `a temperature drop of $${n}°$C`, s: -1 },
    { t: (n) => `a withdrawal of $\\$${n}$`, s: -1 },
];
function directedContext(rng, diff) {
    if (diff === 'Easy') {
        const c = rcFresh(rng, DIR_CONTEXTS, 'dir-ctx');
        const n = ri(rng, 2, 30);
        // A directed number shows its sign: +28 for a gain, -28 for a loss.
        const signed = c.s > 0 ? `+${n}` : `-${n}`;
        return {
            clue: `Write a directed number for: ${c.t(n)}.`, answer: signed,
            worked: `${c.s > 0 ? 'A gain, rise or above zero is positive' : 'A loss, drop or below zero is negative'}: $${signed}$`,
        };
    }
    if (diff === 'Medium') {
        const k = rng();
        if (k < 0.25) {
            const start = -ri(rng, 5, 30) * 10;
            const dive = ri(rng, 2, 9) * 5;
            const subClue = rc(rng, [
                `A submarine is at $${start}$ m. It dives down $${dive}$ m more. What is its new depth?`,
                `A submarine is at $${start}$ m. It dives a further $${dive}$ m. What is its new depth?`,
                `A submarine is at $${start}$ m. It then dives $${dive}$ m deeper. What is its new depth?`,
                `A submarine is at $${start}$ m and dives a further $${dive}$ m. What depth is it now at?`,
            ]);
            return {
                clue: subClue,
                answer: String(start - dive), answerDisplay: `$${start - dive}$ m`,
                worked: `$${start} - ${dive} = ${start - dive}$`,
            };
        }
        if (k < 0.5) {
            const f = ri(rng, 1, 12), below = ri(rng, 1, 6);
            return {
                clue: rc(rng, [
                    `A lift starts on floor $${f}$ and goes down to ${below === 1 ? '$1$ floor' : `$${below}$ floors`} below ground level. How many floors does it travel down?`,
                    `A lift starts on floor $${f}$ and descends to ${below === 1 ? '$1$ floor' : `$${below}$ floors`} below ground. How many floors does it go down?`,
                ]),
                answer: String(f + below), answerDisplay: `${f + below} floors`,
                worked: `$${f} - (-${below}) = ${f + below}$`,
            };
        }
        if (k < 0.75) {
            const a = ri(rng, 1, 12), b = ri(rng, 2, 15);
            const tempClue = rc(rng, [
                `The temperature changes from $-${a}°$C to $${b}°$C. By how many degrees does it rise?`,
                `At dawn the temperature is $-${a}°$C. By midday it has risen to $${b}°$C. By how many degrees has it risen?`,
                `At dawn the temperature is $-${a}°$C, and by midday it has risen to $${b}°$C. How many degrees has it risen?`,
            ]);
            return {
                clue: tempClue,
                answer: String(a + b), answerDisplay: `$${a + b}°$C`,
                worked: `$${b} - (-${a}) = ${a + b}$`,
            };
        }
        const s = ri(rng, 20, 150), b = ri(rng, 1, Math.min(60, s - 1));
        return {
            clue: rc(rng, [
                `I spent $\\$${s}$ on a helmet. My balance is now $-\\$${b}$. How much was in the account before?`,
                `I spent $\\$${s}$ on a helmet, and my balance is now $-\\$${b}$. How much was in the account before?`,
            ]),
            answer: String(s - b), answerDisplay: `$\\$${s - b}$`,
            worked: `$${s} - ${b} = ${s - b}$`,
        };
    }
    // Hard
    const k = rng();
    if (k < 0.4) {
        const q = ri(rng, 8, 20), p = ri(rng, 2, 5), m = ri(rng, 1, 2), w = ri(rng, 1, 4);
        if (w >= q) return null;
        const total = (q - w) * p - w * m;
        if (total <= 0) return null;
        const wrongClue = rc(rng, [
            `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers all questions and gets $${w}$ wrong. How many points does the student get?`,
            `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers every question and has $${w}$ incorrect. How many points does the student get?`,
            `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers every question, with $${w}$ incorrect. How many points does the student score in total?`,
            `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers all of them and gets $${w}$ wrong. How many points does the student get altogether?`,
        ]);
        return {
            clue: wrongClue,
            answer: String(total), worked: `$(${q} - ${w}) \\times ${p} + ${w} \\times (-${m}) = ${total}$`,
        };
    }
    if (k < 0.7) {
        const q = ri(rng, 8, 20), p = ri(rng, 2, 5), m = ri(rng, 1, 2), c = ri(rng, 3, q - 1);
        const total = c * p - (q - c) * m;
        return {
            clue: rc(rng, [
                `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers all questions and scores $${total}$ points. How many questions did the student answer correctly?`,
                `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers all questions and finishes with $${total}$ points. How many questions did the student get right?`,
                `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers all questions and gets $${total}$ points overall. How many questions did the student answer correctly?`,
                `A test has $${q}$ questions. $${p}$ points for each correct answer and $-${m}$ for each incorrect answer. A student answers all questions and scores $${total}$ points altogether. How many questions were answered correctly?`,
            ]),
            answer: String(c),
            worked: `Let $c$ be the number correct: $${p}c - ${m}(${q} - c) = ${total}$, so $c = ${c}$`,
        };
    }
    const h = ri(rng, 100, 900), t = ri(rng, 100, 900);
    const mtnClue = rc(rng, [
        `A mountain top is at $${h}$ m above sea level. An ocean trench is at $-${t}$ m. What is the difference in height between the two?`,
        `A mountain peak rises to $${h}$ m above sea level, and the bottom of an ocean trench is at $-${t}$ m. Find the vertical distance between them.`,
        `The highest point of a mountain is $${h}$ m above sea level, and the deepest point of a trench is $-${t}$ m. What is the difference in height between these two points?`,
        `A mountain top is $${h}$ m above sea level and an ocean trench floor is $-${t}$ m. Find the vertical distance between them.`,
    ]);
    return {
        clue: mtnClue,
        answer: String(h + t), answerDisplay: `$${h + t}$ m`, worked: `$${h} - (-${t}) = ${h + t}$`,
    };
}

// ── Decimals / place-value (exclusive) ────────────────────────────────────────
const POS_NAME = { 2: 'hundreds', 1: 'tens', 0: 'ones', '-1': 'tenths', '-2': 'hundredths', '-3': 'thousandths' };
// The place word for a count: "3 tenths", but "1 tenth".
const placeWord = (n, name) => (n === 1 ? name.slice(0, -1) : name);
// Place value of a digit position as a plain decimal string: 100, 10, 1, 0.1, 0.01, 0.001.
const placeUnit = (pos) => (pos >= 0 ? String(10 ** pos) : fixedHU((0.1 ** -pos), -pos));
// Each wording is a separate clue shape, so the worksheet cap spreads the questions across them.
const DIGIT_VALUE_Q = [
    (d, t) => `What is the value of the digit $${d}$ in $${t}$?`,
    (d, t) => `Find the value of the digit $${d}$ in $${t}$.`,
    (d, t) => `In the number $${t}$, what is the value of the digit $${d}$?`,
    (d, t) => `State the value of the digit $${d}$ in $${t}$.`,
    (d, t) => `Write the value of the digit $${d}$ in $${t}$.`,
    (d, t) => `What is the worth of the digit $${d}$ in $${t}$?`,
];
const DIGIT_NAME_Q = [
    (d, t) => `What is the place value of the digit $${d}$ in $${t}$?`,
    (d, t) => `In the number $${t}$, which place is the digit $${d}$ in?`,
    (d, t) => `Name the place value of the digit $${d}$ in $${t}$.`,
];
// A 3-digit whole part and 3 decimal places; picks a digit (in one of `positions`) that appears once.
function digitInNumber(rng, positions) {
    return fromTry(() => {
        const pos = rc(rng, positions);
        const ip = ri(rng, 100, 999);
        const N = ip * 1000 + ri(rng, 1, 999);
        if (N % 10 === 0) return null;   // no trailing zero ("766.720")
        const intPart = String(Math.floor(N / 1000)), fracPart = String(N % 1000).padStart(3, '0');
        let d;
        if (pos >= 0) {
            const idx = intPart.length - 1 - pos;
            if (idx < 0) return null;
            d = Number(intPart[idx]);
        } else {
            d = Number(fracPart[-pos - 1]);
        }
        if (!d) return null;
        if (`${intPart}${fracPart}`.split(String(d)).length - 1 !== 1) return null;
        return { pos, d, txt: `${intPart}.${fracPart}` };
    }, 200);
}
function digitQuestion(rng, positions, kind) {
    const q = digitInNumber(rng, positions);
    if (!q) return null;
    if (kind === 'name') return { clue: rc(rng, DIGIT_NAME_Q)(q.d, q.txt), answer: POS_NAME[q.pos], answerDisplay: POS_NAME[q.pos],
        worked: `$${q.txt}$: the digit $${q.d}$ is in the ${POS_NAME[q.pos]} place` };
    const value = q.d * 10 ** q.pos;
    const valStr = q.pos >= 0 ? String(value) : fixedHU(value, -q.pos);
    return {
        clue: rc(rng, DIGIT_VALUE_Q)(q.d, q.txt),
        answer: valStr,
        answerDisplay: `$${valStr}$ (${q.d} ${placeWord(q.d, POS_NAME[q.pos])})`,
        worked: `$${q.d} \\times ${placeUnit(q.pos)} = ${valStr}$`,
    };
}
// "Write 7 hundredths as a decimal."
function unitDecimal(rng) {
    const [unit, k, hi] = rc(rng, [['tenths', 1, 9], ['hundredths', 2, 99]]);
    const n = ri(rng, 1, hi);
    const v = decStr(n, -k);
    return { clue: rc(rng, [`Write $${n}$ ${placeWord(n, unit)} as a decimal.`, `Write $${n}$ ${placeWord(n, unit)} as a decimal number.`]), answer: v, answerDisplay: `$${v}$`,
        worked: `$\\frac{${n}}{${10 ** k}} = ${v}$` };
}
function decimalSet(rng, n, dpLo, dpHi) {
    const set = [];
    while (set.length < n) {
        const dp = ri(rng, dpLo, dpHi), N = ri(rng, 1, 10 ** dp - 1);
        const v = N / 10 ** dp;
        if (set.some(s => Math.abs(s.v - v) < 1e-12)) continue;
        set.push({ v, txt: decStr(N, -dp) });
    }
    return set;
}
function orderDecimals(rng, dpLo, dpHi, desc) {
    const set = decimalSet(rng, 4, dpLo, dpHi);
    const sorted = [...set].sort((a, b) => (desc ? b.v - a.v : a.v - b.v)).map(x => x.txt);
    const word = desc ? 'largest to smallest' : 'smallest to largest';
    const lead = rc(rng, [`Write from ${word}:`, `Order these decimals from ${word}:`]);
    return {
        clue: `${lead} $${set.map(x => x.txt).join(', ')}$`,
        answer: `$${sorted.join(', ')}$`, answerDisplay: `$${sorted.join(', ')}$`,
        worked: `Compare digits place by place, ${desc ? 'largest' : 'smallest'} first: $${sorted.join(', ')}$`,
    };
}
function largestOrSmallest(rng, wantMax) {
    // Hard: the options share their tenths digit and differ in length (0.6, 0.65, 0.605,
    // 0.598), so "the longest is largest" and "the shortest is smallest" both fail.
    const d = ri(rng, 2, 8), e = ri(rng, 1, 9), f = ri(rng, 1, 9), g = ri(rng, 1, 9), h = ri(rng, 1, 9);
    const pool = [d * 100, d * 100 + e * 10, d * 100 + f, (d - 1) * 100 + 90 + g, d * 100 + e * 10 + h, d * 100 + 10 * ((e + 4) % 10)];
    const vals = [];
    for (const N of pool) {
        if (vals.length === 4) break;
        if (vals.some(x => x.N === N)) continue;
        vals.push({ N, v: N / 1000, txt: String(N / 1000) });
    }
    if (vals.length < 4) return null;
    const best = vals.reduce((a, b) => (wantMax ? (b.v > a.v ? b : a) : (b.v < a.v ? b : a)));
    const mc = mcq(rng, wantMax ? 'Which is the largest?' : 'Which is the smallest?',
        [`$${best.txt}$`, ...vals.filter(x => x !== best).map(x => `$${x.txt}$`)]);
    return { ...mc, worked: `Compare digits place by place: $${best.txt}$ is the ${wantMax ? 'largest' : 'smallest'}, so answer ${mc.answer}` };
}
// Hard place value: counting units of a place, adding hundredths and finding a decimal
// halfway between two others. Medium digit and ordering wordings are not used here.
function countUnits(rng) {
    if (rng() < 0.5) {
        const N = ri(rng, 101, 9999);                 // thousandths
        const txt = decStr(N, -3);
        return { clue: rc(rng, [`How many thousandths are in $${txt}$?`, `How many thousandths make up $${txt}$?`, `How many thousandths would you need to make $${txt}$?`]),
            answer: String(N), answerDisplay: `$${N}$`, worked: `$${txt} \\times 1000 = ${N}$` };
    }
    const N = ri(rng, 101, 999);                      // hundredths
    const txt = decStr(N, -2);
    return { clue: rc(rng, [`How many hundredths are in $${txt}$?`, `How many hundredths make up $${txt}$?`, `How many hundredths would you need to make $${txt}$?`]),
        answer: String(N), answerDisplay: `$${N}$`, worked: `$${txt} \\times 100 = ${N}$` };
}
function addHundredths(rng) {
    const X = ri(rng, 101, 9999), k = ri(rng, 2, 99);   // X hundredths plus k hundredths
    const sum = (X + k) / 100;
    return { clue: rc(rng, [`What is $${decStr(X, -2)}$ plus $${k}$ hundredths?`, `Add $${k}$ hundredths to $${decStr(X, -2)}$.`]), answer: String(sum), answerDisplay: `$${sum}$`,
        worked: `$${decStr(X, -2)} + ${decStr(k, -2)} = ${sum}$` };
}
function halfwayDecimal(rng) {
    const A = ri(rng, 101, 9899), B = ri(rng, 101, 9899);
    if (A === B) return null;
    const a = Math.min(A, B), b = Math.max(A, B);
    const mid = (a + b) / 200;                          // exact to three decimal places
    return { clue: rc(rng, [`What decimal is exactly halfway between $${decStr(a, -2)}$ and $${decStr(b, -2)}$?`, `Find the decimal halfway between $${decStr(a, -2)}$ and $${decStr(b, -2)}$.`]),
        answer: String(mid), answerDisplay: `$${mid}$`,
        worked: `$(${decStr(a, -2)} + ${decStr(b, -2)}) \\div 2 = ${mid}$` };
}
function placeValue(rng, diff) {
    if (diff === 'Easy') {
        const k = rng();
        const q = k < 0.45 ? digitQuestion(rng, [1, 0, -1, -2], 'value')
            : k < 0.65 ? digitQuestion(rng, [1, 0, -1, -2], 'name') : null;
        return q || unitDecimal(rng);
    }
    if (diff === 'Medium') {
        const k = rng();
        if (k < 0.25) return orderDecimals(rng, 1, 4, false);
        if (k < 0.4) return orderDecimals(rng, 1, 4, true);
        const q = k < 0.7 ? digitQuestion(rng, [-2, -3, 2], 'value') : digitQuestion(rng, [-2, -3, 2], 'name');
        return q || orderDecimals(rng, 1, 4, false);
    }
    // Hard: largest / smallest (multiple choice), counting units of a place, adding hundredths,
    // and a decimal halfway between two others.
    const k = rng();
    if (k < 0.2) return largestOrSmallest(rng, true) || countUnits(rng);
    if (k < 0.4) return largestOrSmallest(rng, false) || countUnits(rng);
    if (k < 0.55) return countUnits(rng);
    if (k < 0.7) return addHundredths(rng);
    return halfwayDecimal(rng) || countUnits(rng);
}

// ── Percentages / fdp-convert-order (exclusive) ───────────────────────────────
// Easy: each conversion direction is worded three ways (each wording is its own clue shape).
function fdpEasy(rng) {
    const k = rng();
    if (k < 0.4) {
        // Numerator coprime with the denominator, so the clue's fraction is already in simplest form.
        const den = rc(rng, [2, 4, 5, 10, 20, 25, 50]);
        const num = coprimeNum(rng, den);
        const pct = (num * 100) / den;
        const f = `$\\frac{${num}}{${den}}$`;
        return { clue: rc(rng, [`Change ${f} to a percentage.`, `Write ${f} as a percentage.`, `Express ${f} as a percentage.`, `What percentage is ${f}?`]),
            answer: String(pct), answerDisplay: `$${pct}\\%$`,
            worked: `$\\frac{${num}}{${den}} \\times 100\\% = ${num} \\times ${100 / den} = ${pct}\\%$` };
    }
    if (k < 0.7) {
        const p = ri(rng, 1, 99);
        const x = p / 100;
        return { clue: rc(rng, [`Change $${x}$ to a percentage.`, `Write $${x}$ as a percentage.`, `Express $${x}$ as a percentage.`, `What percentage is $${x}$?`]),
            answer: String(p), answerDisplay: `$${p}\\%$`,
            worked: `$${x} \\times 100\\% = ${p}\\%$` };
    }
    const p = ri(rng, 1, 99);
    const dec = Number(fixedHU((p / 100), 2));
    return { clue: rc(rng, [`Write $${p}\\%$ as a decimal.`, `Express $${p}\\%$ as a decimal.`, `Change $${p}\\%$ to a decimal.`, `What is $${p}\\%$ as a decimal?`]),
        answer: String(dec), answerDisplay: `$${dec}$`,
        worked: `$${p}\\% = \\frac{${p}}{100} = ${dec}$` };
}
// Decimal form of an ordering value: exact when it terminates, otherwise an approximation.
function fdpDecTxt(v) {
    const r = Number(fixedHU(v, 4));
    return Math.abs(r - v) < 1e-9 ? `${r}` : `\\approx ${fixedHU(v, 3)}`;
}
function fdpOrder(rng, diff) {
    if (diff === 'Easy') return fdpEasy(rng);
    const ITEMS = [];
    const values = [];
    const forms = diff === 'Medium' ? 3 : 5;
    while (ITEMS.length < forms) {
        const k = rng();
        let txt, v;
        if (diff === 'Hard' && k < 0.2) {
            const w = ri(rng, 1, 2), den = ri(rng, 2, 9), num = ri(rng, 1, den - 1);
            if (gcd(num, den) !== 1) continue;
            v = w + num / den; txt = `$${w}\\frac{${num}}{${den}}$`;
        } else if (diff === 'Hard' && k < 0.4) {
            const p = ri(rng, 101, 250); v = p / 100; txt = `$${p}\\%$`;
        } else if (k < 0.6) {
            const den = ri(rng, 2, diff === 'Hard' ? 9 : 10), num = ri(rng, 1, den - 1);
            if (gcd(num, den) !== 1) continue;
            v = num / den; txt = `$\\frac{${num}}{${den}}$`;
        } else if (k < 0.8) {
            const p = ri(rng, 1, 99); v = p / 100; txt = `$${p / 100}$`;
        } else {
            const p = ri(rng, 1, 99); v = p / 100; txt = `$${p}\\%$`;
        }
        if (values.some(x => Math.abs(x - v) < 1e-9)) continue;
        values.push(v); ITEMS.push({ txt, v });
    }
    const down = rng() < 0.4;
    const sorted = [...ITEMS].sort((a, b) => (down ? b.v - a.v : a.v - b.v));
    if (sorted.every((x, i) => x === ITEMS[i])) sorted.reverse();   // never print the list in its answer's order
    const falling = sorted[0].v > sorted[1].v;
    const ans = sorted.map(x => x.txt.replace(/^\$|\$$/g, '')).join(', ');
    const shown = ITEMS.map(x => x.txt).join(', ');
    return { clue: rc(rng, falling
        ? [`Write in descending order: ${shown}`, `Arrange these numbers from largest to smallest: ${shown}`, `Put these in order, largest first: ${shown}`]
        : [`Write in ascending order: ${shown}`, `Arrange these numbers from smallest to largest: ${shown}`, `Put these in order, smallest first: ${shown}`]),
        answer: `$${ans}$`, answerDisplay: `$${ans}$`,
        worked: `As decimals, ${falling ? 'largest' : 'smallest'} first: ${sorted.map(x => `$${fdpDecTxt(x.v)}$`).join(', ')}` };
}

// ── Financial Maths / currency (exclusive) ────────────────────────────────────
// Foreign currencies quoted against $1 AUD. lo/hi bound the rate (hundredths, or whole yen for JPY).
const FX = {
    USD: { lo: 60, hi: 80, dp: 2, sym: '\\$' },
    NZD: { lo: 105, hi: 120, dp: 2, sym: '\\$' },
    GBP: { lo: 48, hi: 56, dp: 2, sym: '' },
    EUR: { lo: 55, hi: 65, dp: 2, sym: '' },
    JPY: { lo: 90, hi: 110, dp: 0, sym: '' },
};
const fxRate = (rng, code) => (FX[code].dp === 0 ? ri(rng, FX[code].lo, FX[code].hi) : ri(rng, FX[code].lo, FX[code].hi) / 100);
const rateStr = (code, r) => (FX[code].dp === 0 ? String(r) : money(r));
const numStr = (code, v) => (FX[code].dp === 0 ? String(v) : money(v));
// Amount in maths with its currency symbol, e.g. $\$36.00$ USD or $95$ JPY.
const curTxt = (code, v) => `$${FX[code].sym}${numStr(code, v)}$ ${code}`;
// How a converted amount is rounded: cents for the decimal currencies, pence as 2 d.p., whole yen.
const roundNote = (code) => (code === 'JPY' ? 'Give your answer to the nearest yen.'
    : code === 'GBP' ? 'Give your answer to 2 decimal places.' : 'Give your answer to the nearest cent.');
const audRate = (code, r) => `$\\$1$ AUD $= ${FX[code].sym}${rateStr(code, r)}$ ${code}`;
function currency(rng, diff) {
    if (diff === 'Easy') {
        const code = rc(rng, Object.keys(FX));
        const r = fxRate(rng, code);
        const amt = ri(rng, 2, 50) * 10;
        const v = FX[code].dp === 0 ? amt * r : Number(fixedHU((amt * r), 2));
        const lead = rc(rng, [
            `${audRate(code, r)}. Convert $\\$${amt}$ AUD to ${code}.`,
            `${audRate(code, r)}. How many ${code} is $\\$${amt}$ AUD worth?`,
        ]);
        return { clue: lead, answer: String(v), answerDisplay: curTxt(code, v),
            worked: `$\\$${amt} \\times ${rateStr(code, r)} = ${numStr(code, v)}$ ${code}` };
    }
    if (diff === 'Medium' && rng() < 1 / 3) {
        // AUD out, less a flat fee charged in the foreign currency.
        const code = rc(rng, ['USD', 'NZD', 'GBP', 'EUR']);
        const r = fxRate(rng, code);
        const amt = ri(rng, 10, 50) * 10, fee = ri(rng, 2, 8);
        const gross = round(amt * r, 2), net = round(gross - fee, 2);
        return { clue: rc(rng, [
            `Sam changes $\\$${amt}$ AUD into ${code} at ${audRate(code, r)}. The exchange keeps a fee of ${curTxt(code, fee)}. How many ${code} does Sam receive?`,
            `${audRate(code, r)}. A traveller converts $\\$${amt}$ AUD to ${code}, and a fee of ${curTxt(code, fee)} is taken off. How many ${code} are left?`,
        ]), answer: String(net), answerDisplay: curTxt(code, net),
            worked: `$\\$${amt} \\times ${rateStr(code, r)} = ${numStr(code, gross)}$ ${code}, then $${numStr(code, gross)} - ${numStr(code, fee)} = ${numStr(code, net)}$ ${code}` };
    }
    if (diff === 'Medium') {
        const code = rc(rng, ['USD', 'NZD', 'GBP', 'EUR', 'JPY']);
        const r = fxRate(rng, code);
        const amt = FX[code].dp === 0 ? ri(rng, 20, 400) * 100 : ri(rng, 20, 400);
        const v = Number(fixedHU((amt / r), 2));
        const amtTxt = `$${FX[code].sym}${amt}$ ${code}`;
        const lead = rc(rng, [
            `${audRate(code, r)}. Convert ${amtTxt} to AUD. Round your answer to the nearest cent.`,
            `${audRate(code, r)}. Find the AUD value of ${amtTxt}. Round your answer to the nearest cent.`,
            `${audRate(code, r)}. Convert ${amtTxt} to AUD, rounding to the nearest cent.`,
        ]);
        return { clue: lead, answer: String(v), answerDisplay: `$\\$${money(v)}$ AUD`,
            worked: `$${amt} \\div ${rateStr(code, r)} \\approx \\$${money(v)}$ AUD` };
    }
    // Hard: GST-inclusive price converted to AUD, a round trip, a price comparison,
    // or a sale price converted to a foreign currency.
    if (rng() < 0.25) {
        const ex = ri(rng, 100, 600);
        const incl = Number(fixedHU((ex * 1.15), 2));
        const rate = fixedHU((ri(rng, 85, 99) / 100), 2);
        const v = Number(fixedHU((ex * Number(rate)), 2));
        return {
            clue: rc(rng, [
                `A pair of shoes costs $\\$${money(incl)}$ NZD, which includes $15\\%$ GST. Find the price excluding GST, then convert it to AUD at $\\$1$ NZD $= \\$${rate}$ AUD. Give your answer to the nearest cent.`,
                `A pair of shoes costs $\\$${money(incl)}$ NZD, with $15\\%$ GST already included. Find the price excluding GST, then convert it to AUD at $\\$1$ NZD $= \\$${rate}$ AUD. Give your answer to the nearest cent.`,
            ]),
            answer: String(v), answerDisplay: `$\\$${money(v)}$ AUD`,
            worked: `$${money(incl)} \\div 1.15 = ${ex}$, then $${ex} \\times ${rate} = ${money(v)}$`,
        };
    }
    const pick = rng();
    if (pick < 1 / 3) {
        // Round trip: change AUD out, spend some, change the rest back at a different rate.
        const code = rc(rng, ['USD', 'EUR', 'GBP', 'NZD']);
        const r1 = fxRate(rng, code);
        const r2 = round(r1 + ri(rng, 2, 5) / 100, 2);
        const amt = ri(rng, 3, 10) * 100;
        const foreign = round(amt * r1, 2);
        const spend = ri(rng, 1, Math.floor(foreign / 20) - 1) * 10;
        const rest = round(foreign - spend, 2);
        const back = Number(fixedHU(rest / r2, 2));
        return {
            clue: rc(rng, [
                `Before a trip, Mia changes $\\$${amt}$ AUD into ${code} at ${audRate(code, r1)}. She spends ${curTxt(code, spend)} and changes the rest back at ${audRate(code, r2)}. How many AUD does she get back? Give your answer to the nearest cent.`,
                `Jack changes $\\$${amt}$ AUD to ${code} when ${audRate(code, r1)}. After spending ${curTxt(code, spend)}, he changes what is left back to AUD when ${audRate(code, r2)}. How much AUD does he receive? Give your answer to the nearest cent.`,
            ]),
            answer: String(back), answerDisplay: `$\\$${money(back)}$ AUD`,
            worked: `$${amt} \\times ${rateStr(code, r1)} = ${numStr(code, foreign)}$ ${code}; $${numStr(code, foreign)} - ${numStr(code, spend)} = ${numStr(code, rest)}$ ${code}; $${numStr(code, rest)} \\div ${rateStr(code, r2)} \\approx \\$${money(back)}$ AUD`,
        };
    }
    if (pick < 2 / 3) {
        // Compare a local AUD price with an overseas price: the saving in AUD.
        const code = rc(rng, ['USD', 'EUR', 'GBP']);
        const r = fxRate(rng, code);
        const aud = ri(rng, 15, 60) * 10;
        let f = ri(rng, Math.round(aud * r * 0.8), Math.round(aud * r * 1.2));
        if (Math.abs(aud - f / r) < 5) f = Math.round(aud * r * 0.85);   // keep a clear gap
        const conv = f / r;
        const gap = Number(fixedHU(Math.abs(aud - conv), 2));
        const overseas = curTxt(code, f);
        return {
            clue: rc(rng, [
                `Headphones cost $\\$${aud}$ AUD in an Australian shop and ${overseas} on an overseas website. ${audRate(code, r)}. Ignoring postage, how much cheaper in AUD is the lower price? Give your answer to the nearest cent.`,
                `A game console is $\\$${aud}$ AUD locally or ${overseas} from an overseas store. ${audRate(code, r)}. Find the difference between the two prices in AUD, to the nearest cent.`,
            ]),
            answer: String(gap), answerDisplay: `$\\$${money(gap)}$ AUD`,
            worked: `$${numStr(code, f)} \\div ${rateStr(code, r)} \\approx \\$${money(conv)}$ AUD; difference $= \\$${money(gap)}$ AUD`,
        };
    }
    const code = rc(rng, Object.keys(FX));
    const r = fxRate(rng, code);
    const P = ri(rng, 1, 8) * 100;
    const d = rc(rng, [10, 20, 25, 30, 40]);
    const sale = P * (100 - d) / 100;                     // whole dollars
    const v = FX[code].dp === 0 ? sale * r : Number(fixedHU((sale * r), 2));
    return {
        clue: rc(rng, [
            `A camera is marked at $\\$${P}$ AUD and is on sale for $${d}\\%$ off. ${audRate(code, r)}. Convert the discounted price to ${code}. ${roundNote(code)}`,
            `A camera marked at $\\$${P}$ AUD is on sale for $${d}\\%$ off. ${audRate(code, r)}. Convert the discounted price to ${code}. ${roundNote(code)}`,
            `A camera marked at $\\$${P}$ AUD goes on sale for $${d}\\%$ off. ${audRate(code, r)}. What is the discounted price in ${code}? ${roundNote(code)}`,
        ]),
        answer: String(v), answerDisplay: curTxt(code, v),
        worked: `$${P} \\times ${100 - d}\\% = ${sale}$, then $${sale} \\times ${rateStr(code, r)} = ${numStr(code, v)}$ ${code}`,
    };
}

// ── Integers / subtract (extra) ───────────────────────────────────────────────
function subtractChain(rng, diff) {
    const n = diff === 'Easy' ? 3 : diff === 'Medium' ? 4 : 5;
    const lim = diff === 'Easy' ? 9 : diff === 'Medium' ? 20 : 50;
    const start = ri(rng, diff === 'Easy' ? -9 : -lim, diff === 'Easy' ? 9 : lim);
    let expr = sgn(start);
    let total = start;
    for (let i = 0; i < n - 1; i++) {
        const b = ri(rng, diff === 'Hard' ? -lim : 1, lim);
        if (b === 0) return null;
        total -= b;
        expr += b < 0 ? ` - (${b})` : ` - ${b}`;
    }
    return { clue: `${rc(rng, CALC_VERBS)} $${expr}$`, answer: String(total), worked: `$${expr} = ${total}$` };
}
function subtractNeg(rng, diff) {
    const lim = diff === 'Medium' ? 20 : 40;
    const a = ri(rng, -lim, lim), b = ri(rng, -lim, lim);
    if (a === b || b === 0 || (a > 0 && b > 0)) return null;   // keep a negative in play
    return { clue: `${rc(rng, CALC_VERBS)} $${sgn(a)} - ${parN(b)}$`, answer: String(a - b), worked: `$${sgn(a)} - ${parN(b)} = ${a - b}$` };
}
function integerSubtract(rng, diff) {
    if (diff === 'Hard') return subtractChain(rng, 'Hard');
    if (diff === 'Easy') return subtractChain(rng, 'Easy');
    return rng() < 0.5 ? subtractNeg(rng, diff) : subtractChain(rng, diff);
}

// ── Integers / divide (extra) ─────────────────────────────────────────────────
function integerDivide(rng, diff) {
    if (diff === 'Hard') {
        // chained: a ÷ b ÷ c with an integer result at each step
        const c = ri(rng, 2, 8) * (rng() < 0.5 ? -1 : 1);
        const b = ri(rng, 2, 8) * (rng() < 0.5 ? -1 : 1);
        const q = ri(rng, 2, 12) * (rng() < 0.5 ? -1 : 1);
        const a = q * b * c;
        return { clue: `${rc(rng, DIV_VERBS)} $${sgn(a)} \\div ${parN(b)} \\div ${parN(c)}$`, answer: String(q), worked: `$${sgn(a)} \\div ${parN(b)} \\div ${parN(c)} = ${q}$` };
    }
    const lim = diff === 'Easy' ? 12 : diff === 'Medium' ? 20 : 30;
    const d = ri(rng, 2, lim) * (rng() < 0.5 ? -1 : 1);
    const q = ri(rng, 2, lim) * (rng() < 0.5 ? -1 : 1);
    const a = q * d;
    return { clue: `${rc(rng, DIV_VERBS)} $${sgn(a)} \\div ${parN(d)}$`, answer: String(q), worked: `$${sgn(a)} \\div ${parN(d)} = ${q}$` };
}

// ── Integers / bodmas (extra) ─────────────────────────────────────────────────
function integerBodmas(rng, diff) {
    const verb = rc(rng, ['Evaluate:', 'Calculate:', 'Work out:', 'Simplify:']);
    if (diff === 'Easy') {
        const k = rng();
        if (k < 0.5) {
            const a = ri(rng, 1, 15), b = ri(rng, 2, 9), c = ri(rng, 2, 9);
            return { clue: `${verb}\n$${a} - ${b} \\times ${c}$`, answer: String(a - b * c),
                worked: `$${a} - ${b} \\times ${c} = ${a} - ${b * c} = ${a - b * c}$` };
        }
        if (k < 0.75) {
            const a = ri(rng, 1, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 6);
            return { clue: `${verb}\n$-${a} + ${b} \\times (-${c})$`, answer: String(-a - b * c),
                worked: `$-${a} + ${b} \\times (-${c}) = -${a} - ${b * c} = ${-a - b * c}$` };
        }
        return integerPowers(rng, 'Easy', verb);
    }
    if (diff === 'Medium') return integerPowers(rng, 'Medium', verb);
    // Hard: [(-a)^2 - b] ÷ (-c) with an integer result
    if (rng() < 0.5) {
        const a = ri(rng, 2, 7), c = ri(rng, 2, 6), k = ri(rng, 1, 8) * (rng() < 0.5 ? -1 : 1);
        const b = a * a - c * k;
        if (b < 1 || b > 40) return null;
        return { clue: `${verb}\n$[(-${a})^2 - ${b}] \\div (-${c})$`, answer: String(-k), worked: `$[(-${a})^2 - ${b}] \\div (-${c}) = ${-k}$` };
    }
    return null;
}
function integerPowers(rng, diff, verb) {
    const b = diff === 'Hard' ? ri(rng, 2, 9) : ri(rng, 2, 5);
    const e = diff === 'Hard' ? ri(rng, 2, 4) : ri(rng, 2, 3);
    const k = rng();
    if (k < 0.5) return { clue: `${verb}\n$(-${b})^{${e}}$`, answer: String((-b) ** e),
        worked: `$(-${b})^{${e}} = ${Array(e).fill(`(-${b})`).join(' \\times ')} = ${(-b) ** e}$` };
    return { clue: `${verb}\n$-${b}^{${e}}$`, answer: String(-(b ** e)),
        worked: `$-${b}^{${e}} = -(${Array(e).fill(b).join(' \\times ')}) = ${-(b ** e)}$` };
}

// ── Decimals / multiply-divide (extra) ────────────────────────────────────────
function decimalMulDiv(rng, diff) {
    if (diff === 'Easy') {
        const dp = ri(rng, 1, 3), N = ri(rng, 11, 99999);
        const x = decStr(N, -dp);
        const k = ri(rng, 1, 3), f = 10 ** k;
        if (rng() < 0.5) return { clue: `${rc(rng, MULT_VERBS)} $${x} \\times ${f}$`, answer: decStr(N, k - dp),
            worked: `$${x} \\times ${f} = ${decStr(N, k - dp)}$` };
        return { clue: `${rc(rng, DIV_VERBS)} $${x} \\div ${f}$`, answer: decStr(N, -k - dp),
            worked: `$${x} \\div ${f} = ${decStr(N, -k - dp)}$` };
    }
    if (diff === 'Medium') {
        const k = rng();
        if (k < 0.4) {
            const d1 = ri(rng, 1, 2), d2 = ri(rng, 1, 2);
            const N1 = ri(rng, 2, 10 ** d1 * 9), N2 = ri(rng, 2, 10 ** d2 * 9);
            return { clue: `${rc(rng, MULT_VERBS)} $${decStr(N1, -d1)} \\times ${decStr(N2, -d2)}$`, answer: decStr(N1 * N2, -(d1 + d2)),
                worked: `$${decStr(N1, -d1)} \\times ${decStr(N2, -d2)} = ${decStr(N1 * N2, -(d1 + d2))}$` };
        }
        // ÷ a decimal with an exact quotient: dividend = q × divisor
        const dv = ri(rng, 1, 2), Nv = ri(rng, 2, 10 ** dv * 9);
        const qN = ri(rng, 2, 99), dq = rng() < 0.5 ? 0 : 1;
        const dividend = qN * Nv;               // scale 10^-(dv+dq)
        return {
            clue: `${rc(rng, DIV_VERBS)} $${decStr(dividend, -(dv + dq))} \\div ${decStr(Nv, -dv)}$`,
            answer: decStr(qN, -dq),
            worked: `$${decStr(dividend, -(dv + dq))} \\div ${decStr(Nv, -dv)} = ${decStr(qN, -dq)}$`,
        };
    }
    // Hard: money unit price
    const item = rcFresh(rng, [
        { n: 'petrol', unit: 'litre', pre: 'A petrol station charges' },
        { n: 'bulk milk', unit: 'litre', pre: 'A dairy charges' },
        { n: 'fabric', unit: 'metre', pre: 'A shop charges' },
    ], 'unit-items');
    if (rng() < 0.5) {
        const price = ri(rng, 150, 320) / 100;
        const qty = ri(rng, 10, 100);
        const total = Number(fixedHU((price * qty), 2));
        return {
            clue: `${item.pre} $\\$${fixedHU(price, 2)}$ per ${item.unit}. Find the cost of $${qty}$ ${item.unit}s.`,
            answer: String(total), answerDisplay: `$\\$${money(total)}$`,
            worked: `$${fixedHU(price, 2)} \\times ${qty} = ${fixedHU(total, 2)}$`,
        };
    }
    const cents = ri(rng, 1000, 9000);
    const qty = ri(rng, 3, 12);
    if ((2 * cents) % qty === 0 && ((2 * cents) / qty) % 2 === 1) return null;   // exact half-cent tie
    const cost = cents / 100;
    const unit = Number(fixedHU((cost / qty), 2));
    return {
        clue: `$${qty}$ ${item.unit}s of ${item.n} cost $\\$${fixedHU(cost, 2)}$ in total. Find the cost of one ${item.unit}, correct to the nearest cent.`,
        answer: String(unit), answerDisplay: `$\\$${money(unit)}$`,
        worked: `$${fixedHU(cost, 2)} \\div ${qty} ${cents % qty === 0 ? '=' : '\\approx'} ${fixedHU(unit, 2)}$`,
    };
}

// ── Fractions / simplify-convert (extra: equivalent box, MC improper) ─────────
// Hard: neither denominator is a multiple of the other, so the first fraction is simplified, then scaled up.
function fracViaSimplest(rng) {
    const n = ri(rng, 1, 7), d = ri(rng, n + 1, 11), k = ri(rng, 2, 8), m = ri(rng, 2, 8);
    if (gcd(n, d) !== 1 || k % m === 0 || m % k === 0 || d * Math.max(k, m) > 80) return null;
    const top = rng() < 0.5, ans = top ? n * m : d * m;
    const eq = `$\\frac{${n * k}}{${d * k}} = ${top ? `\\frac{\\square}{${d * m}}` : `\\frac{${n * m}}{\\square}`}$`;
    return {
        clue: rc(rng, [
            `Find the value of the box that makes these fractions equal: ${eq}`,
            `Work out the number in the box so that the fractions are equivalent: ${eq}`,
            `Which value in the box gives equal fractions? ${eq}`,
            `Simplify the first fraction, then find the missing number: ${eq}`,
            `Calculate the missing value that makes these two fractions equivalent: ${eq}`,
        ]),
        answer: String(ans),
        worked: `$\\frac{${n * k}}{${d * k}} = \\frac{${n}}{${d}}$, then multiply top and bottom by ${m}: $${top ? n : d} \\times ${m} = ${ans}$`,
    };
}
function fracEquivalent(rng, diff) {
    if (diff === 'Hard') return fracViaSimplest(rng);
    const lim = diff === 'Easy' ? 8 : 12;
    const n = ri(rng, 1, 5), d = ri(rng, n + 1, lim), k = ri(rng, 2, diff === 'Easy' ? 4 : 9);
    if (gcd(n, d) !== 1) return null;
    const boxTop = rng() < 0.5;
    const eq = boxTop
        ? `$\\frac{${n}}{${d}} = \\frac{\\square}{${d * k}}$`
        : `$\\frac{${n}}{${d}} = \\frac{${n * k}}{\\square}$`;
    const ans = boxTop ? n * k : d * k;
    const worked = `Multiply top and bottom by ${k}: $${boxTop ? n : d} \\times ${k} = ${ans}$`;
    const frames = diff === 'Medium' ? [
        `Find the missing number: ${eq}`,
    ] : [
        `Find the missing number: ${eq}`,
        `What number goes in the box? ${eq}`,
        `Complete the equivalent fraction: ${eq}`,
        `Fill in the box to make this equivalent: ${eq}`,
        `Find the value of the box so that the two fractions are equal: ${eq}`,
        `Which number belongs in the box? ${eq}`,
    ];
    return { clue: rc(rng, frames), answer: String(ans), worked };
}
function fracImproper(rng) {
    const d = ri(rng, 2, 9), n = ri(rng, d + 1, d * 2 - 1);
    if (gcd(n, d) !== 1) return null;
    const wrong = [];
    while (wrong.length < 3) {
        const wd = ri(rng, 3, 12), wn = ri(rng, 1, wd - 1);
        const s = `$\\frac{${wn}}{${wd}}$`;
        if (wrong.includes(s) || gcd(wn, wd) !== 1) continue;
        wrong.push(s);
    }
    const q = mcq(rng, 'Which of these is an improper fraction?', [`$\\frac{${n}}{${d}}$`, ...wrong]);
    return { ...q, noWorking: true, worked: `$\\frac{${n}}{${d}}$ is improper: the numerator ${n} is greater than the denominator ${d}` };
}
function fractionsSimplifyConvert(rng, diff) {
    if (diff === 'Easy' && rng() < 0.5) return fracImproper(rng);
    return fracEquivalent(rng, diff);
}

// ── Fractions / fraction-of (extra: Medium and Hard) ──────────────────────────
function fractionOf(rng, diff) {
    if (diff === 'Easy') return null;
    if (diff === 'Medium') {
        const den = ri(rng, 2, 8), num = coprimeNum(rng, den), k = ri(rng, 2, 12);
        const X = den * k * 10;
        const part = (num * X) / den, how = rng();
        if (how < 0.3) {
            const f = `\\frac{${num}}{${den}}`, all = X / 10, some = part / 10;
            return {
                clue: rc(rng, [
                    `What fraction of $${all}$ is $${some}$? Give your answer in simplest form.`,
                    `Write $${some}$ as a fraction of $${all}$, in simplest form.`,
                    `Out of $${all}$ questions, $${some}$ were correct. What fraction is that, in simplest form?`,
                ].slice(0, num * 2 > den && all <= 60 ? 3 : 2)),
                answer: `$${f}$`, worked: `$\\frac{${some}}{${all}} = ${f}$ (divide top and bottom by ${k})`,
            };
        }
        if (how < 0.65) {
            const phDec = rc(rng, [
                `Decrease $\\$${X}$ by $\\frac{${num}}{${den}}$.`,
                `Decrease $\\$${X}$ by $\\frac{${num}}{${den}}$ of its value.`,
                `Decrease the price $\\$${X}$ by $\\frac{${num}}{${den}}$ of the price.`,
                `Decrease $\\$${X}$ by $\\frac{${num}}{${den}}$, giving your answer in dollars.`,
            ]);
            return { clue: phDec, answer: String(X - part), answerDisplay: `$\\$${X - part}$`,
                worked: `$\\frac{${num}}{${den}} \\times \\$${X} = \\$${part}$, so $\\$${X} - \\$${part} = \\$${X - part}$` };
        }
        const phInc = rc(rng, [
            `Increase $\\$${X}$ by $\\frac{${num}}{${den}}$.`,
            `Increase $\\$${X}$ by $\\frac{${num}}{${den}}$ of its value.`,
            `Increase the price $\\$${X}$ by $\\frac{${num}}{${den}}$ of the price.`,
            `Increase $\\$${X}$ by $\\frac{${num}}{${den}}$, giving your answer in dollars.`,
        ]);
        return { clue: phInc, answer: String(X + part), answerDisplay: `$\\$${X + part}$`,
            worked: `$\\frac{${num}}{${den}} \\times \\$${X} = \\$${part}$, so $\\$${X} + \\$${part} = \\$${X + part}$` };
    }
    // Hard: what fraction of one quantity is another, in different units, so the student
    // converts first ("What fraction of 2 hours is 40 minutes?"). Same units is a Medium skill.
    const UNITS = [
        { big: ['hour', 'hours'], small: 'minutes', k: 60, step: 5 },
        { big: ['day', 'days'], small: 'hours', k: 24, step: 1 },
        { big: ['kilogram', 'kilograms'], small: 'grams', k: 1000, step: 50 },
        { big: ['metre', 'metres'], small: 'centimetres', k: 100, step: 5 },
        { big: ['litre', 'litres'], small: 'millilitres', k: 1000, step: 50 },
        { big: ['dollar', 'dollars'], small: 'cents', k: 100, step: 5 },
    ];
    const u = rc(rng, UNITS);
    const X = ri(rng, 2, 4), whole = X * u.k;
    const Y = ri(rng, 1, Math.floor((whole - 1) / u.step)) * u.step;
    if (Y <= 0 || Y >= whole) return null;
    const g = gcd(whole, Y);
    if (g === 1) return null;
    const big = `$${X}$ ${X === 1 ? u.big[0] : u.big[1]}`, small = `$${Y}$ ${u.small}`;
    const phFrac = rc(rng, [
        `What fraction of ${big} is ${small}? Give your answer in simplest form.`,
        `Write ${small} as a fraction of ${big}, in simplest form.`,
        `Express ${small} as a fraction of ${big}. Simplify your answer.`,
        `What fraction of ${big} is ${small}? Write it in its simplest form.`,
    ]);
    return {
        clue: phFrac,
        answer: fracStr(Y, whole),
        worked: `${big} $= ${whole}$ ${u.small}, so $\\frac{${Y}}{${whole}} = \\frac{${Y / g}}{${whole / g}}$ (divide top and bottom by ${g})`,
    };
}

// ── Fractions / multiply-divide (extra: Easy whole × fraction) ────────────────
function fractionWholeMul(rng) {
    const d = ri(rng, 2, 8), n = coprimeNum(rng, d), w = ri(rng, 2, 24);
    const ans = fracStr(n * w, d);
    const s = simplify(n * w, d);
    const wk = `$\\frac{${n}}{${d}} \\times ${w} = \\frac{${n * w}}{${d}} = ${s.d === 1 ? s.n : `\\frac{${s.n}}{${s.d}}`}$`;
    if (rng() < 0.5) return { clue: `${rc(rng, MULT_VERBS)} $\\frac{${n}}{${d}} \\times ${w}$`, answer: ans, worked: wk };
    return { clue: `${rc(rng, MULT_VERBS)} $${w} \\times \\frac{${n}}{${d}}$`, answer: ans, worked: wk };
}

// ── Percentages / reverse-change (extra: Medium and Hard) ─────────────────────
// [item, lowest price, highest price], the prices in tens of dollars
const PRICED = [['washing machine', 50, 150], ['bicycle', 20, 120], ['laptop', 60, 240], ['couch', 60, 250], ['microwave', 10, 40], ['pair of headphones', 5, 40], ['tent', 10, 60]];
function pctReverse(rng, diff) {
    if (diff === 'Easy') return null;
    if (diff === 'Medium') {
        const a = ri(rng, 2, 20) * 5, b = ri(rng, 2, 40) * 5;
        if (a === b || b > 2.5 * a) return null;
        // The clue names the direction, so the answer is always a positive percentage.
        const up = b > a;
        const word = up ? 'increase' : 'decrease';
        const v = (Math.abs(b - a) * 100) / a;
        const rounded = Number.isInteger(v) ? null : Number(fixedHU(v, 1));
        const tail = rounded === null ? '' : ' Give your answer correct to $1$ decimal place.';
        const phChange = rc(rng, [
            `Calculate the percentage ${word} from $\\$${a}$ to $\\$${b}$.${tail}`,
            `Find the percentage ${word} from $\\$${a}$ to $\\$${b}$.${tail}`,
            `Determine the percentage ${word} from $\\$${a}$ to $\\$${b}$.${tail}`,
            `What is the percentage ${word} from $\\$${a}$ to $\\$${b}$?${tail}`,
        ]);
        const shown = rounded === null ? v : rounded;
        const diffTxt = up ? `${b} - ${a}` : `${a} - ${b}`;
        return {
            clue: phChange,
            answer: String(shown), answerDisplay: `$${shown}\\%$`,
            worked: `$\\frac{${diffTxt}}{${a}} \\times 100 ${rounded === null ? '=' : '\\approx'} ${shown}\\%$`,
        };
    }
    if (rng() < 0.5) {
        const [item, lo, hi] = rcFresh(rng, PRICED, 'disc-items'), marked = 10 * ri(rng, lo, hi), off = 5 * ri(rng, 1, 80), sold = marked - off;
        if (off < marked * 0.05 || off > marked * 0.6) return null;
        const v = Number(fixedHU((((marked - sold) / marked) * 100), 1));
        return {
            clue: `A ${item} marked at $\\$${marked}$ is sold for $\\$${sold}$. Find the percentage discount, correct to $1$ decimal place.`,
            answer: String(v), answerDisplay: `$${fixedHU(v, 1)}\\%$`,
            worked: `$\\frac{${marked} - ${sold}}{${marked}} \\times 100 ${off * 1000 % marked ? '\\approx' : '='} ${fixedHU(v, 1)}\\%$`,
        };
    }
    const p = rc(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60]);
    const [item, lo, hi] = rcFresh(rng, PRICED, 'disc-items'), orig = 10 * ri(rng, lo, hi);
    const sale = orig * (100 - p) / 100;
    if (!Number.isInteger(sale)) return null;
    return {
        clue: rc(rng, [
            `A ${item} was discounted by $${p}\\%$ and is now priced at $\\$${sale}$. What was the original price?`,
            `After $${p}\\%$ is taken off, a ${item} costs $\\$${sale}$. Find its price before the discount.`,
        ]),
        answer: String(orig), answerDisplay: `$\\$${orig}$`,
        worked: `Sale price is $${100 - p}\\%$ of the original: $${sale} \\div ${(100 - p) / 100} = ${orig}$`,
    };
}

// ── Percentages / increase-decrease (extra: Hard successive change) ───────────
function pctSuccessive(rng, diff) {
    if (diff !== 'Hard') return null;
    const P = ri(rng, 10, 200) * 100;
    const up = ri(rng, 5, 30), down = ri(rng, 5, 30);
    const v = (P * (100 + up) * (100 - down)) / 10000;
    return {
        clue: `An investment of $\\$${P}$ increases by $${up}\\%$, then decreases by $${down}\\%$ the next month. What is it worth now?`,
        answer: money(v), answerDisplay: `$\\$${money(v)}$`,
        worked: `$${P} \\times ${(100 + up) / 100} \\times ${(100 - down) / 100} = ${money(v)}$`,
    };
}

// ── Financial Maths / gst (extra: Hard) ───────────────────────────────────────
// Hard works one step beyond the Medium pre-GST price (Core, MA5-FIN-C-01):
// the GST in a two-item total (sum, then ÷ 11), or a GST-inclusive sale price
// (subtract the reduction, then take the pre-GST price).
function gstHard(rng, diff) {
    if (diff !== 'Hard') return null;
    const item = rcFresh(rng, ['laptop', 'bicycle', 'desk', 'camera', 'sofa'], 'gst-items');
    const kind = rng();
    if (kind < 0.34) {
        // Working back from the GST amount: GST is one-eleventh of the inclusive price.
        const g = ri(rng, 12, 250);
        return {
            clue: rc(rng, [
                `The price of a ${item} includes $\\$${g}$ of $10\\%$ GST. Find the price of the ${item} including GST.`,
                `A receipt shows that $\\$${g}$ of the price of a ${item} is $10\\%$ GST. What is the full price including GST?`,
            ]),
            answer: String(11 * g), answerDisplay: `$\\$${11 * g}$`,
            worked: `GST is $10\\%$ of the pre-GST price, so the pre-GST price is $\\$${g} \\times 10 = \\$${10 * g}$ and the full price is $\\$${10 * g} + \\$${g} = \\$${11 * g}$`,
        };
    }
    if (kind < 0.67) {
        const k1 = ri(rng, 20, 300), k2 = ri(rng, 20, 300);   // inclusive prices 11k1 and 11k2
        const a = 11 * k1, b = 11 * k2, total = a + b;
        return {
            clue: rc(rng, [
                `A ${item} costs $\\$${a}$ and a printer costs $\\$${b}$, both including $10\\%$ GST. How much of the total cost is GST?`,
                `A ${item} is priced at $\\$${a}$ and a printer costs $\\$${b}$, both including $10\\%$ GST. Find how much of the total is GST.`,
            ]),
            answer: String(k1 + k2), answerDisplay: `$\\$${k1 + k2}$`,
            worked: `Total $= \\$${total}$; GST $= \\$${total} \\div 11 = \\$${k1 + k2}$`,
        };
    }
    const k = ri(rng, 30, 300);       // sale price (incl. GST) = 11k, so pre-GST = 10k
    const cut = 11 * ri(rng, 5, 60);  // reduction, also GST-inclusive
    const marked = 11 * k + cut;
    return {
        clue: rc(rng, [
            `A ${item} is priced at $\\$${marked}$ including $10\\%$ GST. It is reduced by $\\$${cut}$ (including GST). Find the {{concept:pre-GST}} sale price.`,
            `A ${item} is marked at $\\$${marked}$ including $10\\%$ GST and is reduced by $\\$${cut}$ (including GST). Find the {{concept:pre-GST}} sale price.`,
        ]),
        answer: String(10 * k), answerDisplay: `$\\$${10 * k}$`,
        worked: `Sale price $= \\$${marked} - \\$${cut} = \\$${11 * k}$ (including GST); pre-GST $= \\$${11 * k} \\div 1.1 = \\$${10 * k}$`,
    };
}

// ── Indices / indices-evaluate (extra: Medium and Hard) ───────────────────────
// Hard: a product of two powers of negative bases (the sign depends on both exponents);
// otherwise null, so the topic's own Hard forms (roots, products of powers) are used.
function indicesNegHard(rng) {
    if (rng() < 0.4) return null;
    const verb = rc(rng, CALC_VERBS);
    const b = ri(rng, 2, 5), e = ri(rng, 2, 4), c = ri(rng, 2, 4), f = ri(rng, 2, 3);
    const v1 = (-b) ** e, v2 = (-c) ** f, ans = v1 * v2;
    return { clue: `${verb} $(-${b})^{${e}} \\times (-${c})^{${f}}$`, answer: String(ans),
        worked: `$(-${b})^{${e}} \\times (-${c})^{${f}} = ${v1} \\times (${v2}) = ${ans}$` };
}
function indicesNegBase(rng, diff) {
    if (diff === 'Easy') return null;
    if (diff === 'Hard') return indicesNegHard(rng);
    const b = ri(rng, 2, 5);
    const e = ri(rng, 2, 4);
    const verb = rc(rng, CALC_VERBS);
    if (rng() < 0.5) return { clue: `${verb} $(-${b})^{${e}}$`, answer: String((-b) ** e),
        worked: `$(-${b})^{${e}} = ${Array(e).fill(`(-${b})`).join(' \\times ')} = ${(-b) ** e}$` };
    return { clue: `${verb} $-${b}^{${e}}$`, answer: String(-(b ** e)),
        worked: `$-${b}^{${e}} = -(${Array(e).fill(b).join(' \\times ')}) = ${-(b ** e)}$` };
}

export const EXAM_OPS = {
    'Integers': {
        'order-compare': { fn: (rng, diff) => orderCompare(rng, diff), exclusive: true },
        'directed-context': { fn: (rng, diff) => directedContext(rng, diff), exclusive: true },
        'subtract': { fn: (rng, diff) => integerSubtract(rng, diff), exclusive: false },
        'divide': { fn: (rng, diff) => integerDivide(rng, diff), exclusive: false },
        'bodmas': { fn: (rng, diff) => integerBodmas(rng, diff), exclusive: false },
    },
    'Decimals': {
        'place-value': { fn: (rng, diff) => placeValue(rng, diff), exclusive: true },
        'multiply-divide': { fn: (rng, diff) => decimalMulDiv(rng, diff), exclusive: false },
    },
    'Fractions': {
        'simplify-convert': { fn: (rng, diff) => fractionsSimplifyConvert(rng, diff), exclusive: false },
        'fraction-of': { fn: (rng, diff) => fractionOf(rng, diff), exclusive: false },
        'multiply-divide': { fn: (rng, diff) => (diff === 'Easy' ? fractionWholeMul(rng) : null), exclusive: false },
    },
    'Percentages': {
        'fdp-convert-order': { fn: (rng, diff) => fdpOrder(rng, diff), exclusive: true },
        'reverse-change': { fn: (rng, diff) => pctReverse(rng, diff), exclusive: false },
        'increase-decrease': { fn: (rng, diff) => pctSuccessive(rng, diff), exclusive: false },
    },
    'Financial Maths': {
        'currency': { fn: (rng, diff) => currency(rng, diff), exclusive: true },
        'gst': { fn: (rng, diff) => gstHard(rng, diff), exclusive: false },
    },
    'Indices': {
        'indices-evaluate': { fn: (rng, diff) => indicesNegBase(rng, diff), exclusive: false },
    },
};
