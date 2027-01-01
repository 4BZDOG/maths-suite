// =============================================================
// generators/genUtils.js
// Shared, DOM-free helpers for the question generators: the seeded PRNG,
// random picks, fraction/number formatting and the NESA verb pools.
// Imported by mathsQuestionGen.js and the exam-style modules in
// generators/exam/. rcFresh()'s memory belongs to the rng it is given, so
// each worksheet (one rng) has its own and nothing carries over between calls.
// =============================================================

// Seeded PRNG (Mulberry32)
export function mulberry32(seed) {
    return function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

export function ri(rng, min, max) { return Math.floor(rng() * (max - min + 1)) + min; }
export function rc(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
/** A shuffled copy of a list. */
export function shuffled(rng, list) {
    const left = [...list], out = [];
    while (left.length) out.push(left.splice(ri(rng, 0, left.length - 1), 1)[0]);
    return out;
}

// ── Text-quality helpers ─────────────────────────────────────────────────────
// Given names for word problems. Varied backgrounds, short, no gendered pronoun is
// ever needed because problems repeat the name instead of using "he"/"she".
export const NAMES = ['Mia', 'Liam', 'Aarav', 'Chloe', 'Noah', 'Priya', 'Jack', 'Zara', 'Ethan', 'Amelia', 'Kai', 'Sofia',
    'Omar', 'Lucy', 'Wei', 'Isla', 'Tom', 'Hana', 'Oliver', 'Grace', 'Dylan', 'Anika', 'Leo', 'Maya', 'Ravi', 'Ella'];

// "Fresh" random pick: like rc() but avoids re-using an item from the same pool until the
// pool is exhausted, so one worksheet doesn't repeat the same context (pizza, pizza, pizza).
// Costs exactly one rng() call, same as rc(), so seeds stay deterministic.
// The memory is kept per rng: a worksheet's generator calls share one rng, so
// they share one memory, and a new rng (a new worksheet or a test) starts empty.
const _freshByRng = new WeakMap();
export function rcFresh(rng, arr, key) {
    const k = key || arr.map(String).join('|').slice(0, 80);
    let pools = _freshByRng.get(rng);
    if (!pools) { pools = new Map(); _freshByRng.set(rng, pools); }
    let used = pools.get(k);
    if (!used) { used = new Set(); pools.set(k, used); }
    let idx = [];
    for (let i = 0; i < arr.length; i++) if (!used.has(i)) idx.push(i);
    if (idx.length === 0) { used.clear(); idx = arr.map((_, i) => i); }
    const pick = idx[Math.floor(rng() * idx.length)];
    used.add(pick);
    return arr[pick];
}
export const pickName = (rng) => rcFresh(rng, NAMES, 'names');

// Build "3x^2 - x + 4" from [[coef, 'x^2'], [coef, 'x'], [coef, '']]: zero terms vanish and a
// coefficient of 1 is implicit, so a generated polynomial reads the way a teacher would write it.
export function polyStr(terms) {
    let out = '';
    for (const [c, v] of terms) {
        if (c === 0) continue;
        const mag = Math.abs(c);
        const body = v ? (mag === 1 ? v : `${mag}${v}`) : String(mag);
        out += out === '' ? (c < 0 ? `-${body}` : body) : ` ${c < 0 ? '-' : '+'} ${body}`;
    }
    return out || '0';
}

export const _are = (v) => (v === 1 ? '$1$ is' : `$${v}$ are`);
export const _P = (v, noun, many) => `$${v}$ ${v === 1 ? noun : (many || noun + 's')}`;

// Negative numbers get brackets when they follow a minus sign: 5 - (-3), never 5 - -3.
// "a" or "an" before a number read aloud: an 8, an 11, an 18, an 80, an 11 000.
export function aAn(n) {
    const s = String(Math.abs(Math.trunc(Number(n))));
    if (s[0] === '8') return 'an';
    if (s.length % 3 === 2 && (s.startsWith('11') || s.startsWith('18'))) return 'an';
    return 'a';
}
export const par = (n) => (n < 0 ? `(${n})` : `${n}`);

// Multiply by 10^k on the printed decimal, not the binary double: 2.385 * 100 is
// 238.49999999999997 in IEEE-754, so Math.round(2.385 * 100) / 100 gives 2.38, not 2.39.
function shiftDecimal(x, k) {
    const [mantissa, exp = '0'] = String(x).split('e');
    return Number(`${mantissa}e${Number(exp) + k}`);
}

// ROUND_HALF_UP to dp decimal places (ties go away from zero, as in the Formula Sheet rule
// "if the next digit is 5 or more, round up"). Returns a number.
export function round(n, dp) {
    const sign = n < 0 ? -1 : 1;
    return sign * shiftDecimal(Math.round(shiftDecimal(Math.abs(n), dp)), -dp);
}

// The same rounding, as the fixed-point string a worksheet prints. toFixed rounds the binary
// value, so (2.385).toFixed(2) is "2.38"; this gives "2.39".
export function fixedHU(n, dp) {
    return round(Number(n), dp).toFixed(dp);
}

// Format a number as a 2-decimal-place currency string. Used in answerDisplay
// so dollar amounts always render as "$17.40" (not "$17.4").
export function money(n) { return Number(n).toFixed(2); }

// answerDisplay fields for a money answer. Spread into the question object: returns
// { answerDisplay: '$17.40' } when the clue shows dollars (a literal \$ in the clue), else {}.
// Cents always show (2 d.p.) unless `whole` is set (whole-dollar estimates and counts: '$1200').
export function moneyAnswer(clue, value, { whole = false } = {}) {
    if (!clue.includes('\\$')) return {};
    return { answerDisplay: whole ? `$${value}` : `$${money(value)}` };
}

// Verb pools — the imperative that opens each clue. The base list matches the
// NESA Mathematics K-10 (2022) syllabus voice (Calculate / Evaluate / Find /
// Determine), broadened with the syllabus-prominent verbs Apply, Compute,
// Verify, Show so the same skill reads in a few different ways.
export const CALC_VERBS   = ['Calculate:', 'Evaluate:', 'Find the value of:', 'Work out:', 'Determine:', 'Compute:'];
export const MULT_VERBS   = ['Calculate:', 'Evaluate:', 'Find the product of:', 'Work out:', 'Find the result of:', 'Compute:'];
export const DIV_VERBS    = ['Calculate:', 'Evaluate:', 'Find the quotient of:', 'Work out:', 'Divide:', 'Compute:'];
export const BODMAS_VERBS = ['Evaluate:', 'Calculate:', 'Apply order of operations to find:', 'Work out:', 'Simplify:', 'Compute:'];
export const SOLVE_VERBS  = ['Solve:', 'Find $x$:', 'Determine $x$:', 'Calculate $x$:', 'Find the value of $x$:', 'Solve for $x$:'];

export function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
export function lcm(a, b) { return (a * b) / gcd(a, b); }

// Simplify fraction; return {n, d}
export function simplify(n, d) {
    const g = gcd(Math.abs(n), Math.abs(d));
    return { n: n / g, d: d / g };
}
// Join worked-solution steps with " = ", leaving out any step identical to the
// one before it. A step that is already in its final form (e.g. 5/6 after
// 5/6) would otherwise print as "5/6 = 5/6" in the key.
export function eqChain(...steps) {
    const out = [];
    for (const s of steps) if (out.length === 0 || out[out.length - 1] !== s) out.push(s);
    return out.join(' = ');
}

// Safety net for worked text built elsewhere (e.g. the exam variants): inside
// each $…$ span, drop any " = " step that repeats the step before it.
export function dropRepeatedSteps(text) {
    // A statement that only says again what the one before it arrived at is dropped: "$x > 6$. $x > 6$",
    // "$a = 6 \div 3 = 2$, so $a = 2$". Two equal parts of a list ("$5 \times 3 = 15$, $5 \times 3 = 15$") both stay.
    const SAID = /(\$(?:\\.|[^\\$])*\$)((?:\.\s+|\n)(?:so |and )?|, so )(\$(?:\\.|[^\\$])*\$)/g;
    const arrives = (a, b) => {
        const [p, q] = [a, b].map(t => t.slice(1, -1).trim()), at = q.indexOf(' = ');
        return p === q || (at > 0 && !q.includes(' = ', at + 1) && p.startsWith(q.slice(0, at + 3)) && p.endsWith(q.slice(at)));
    };
    let kept = text, m;
    SAID.lastIndex = 0;
    while ((m = SAID.exec(kept))) {
        const [whole, a, , b] = m, end = m.index + whole.length;
        if (arrives(a, b)) kept = kept.slice(0, m.index + a.length) + kept.slice(end);
        else if (b.startsWith(`${a.slice(0, -1)} \\approx `)) kept = kept.slice(0, m.index) + kept.slice(end - b.length);   // "$x = \ln 57$, so $x = \ln 57 \approx 4.04$"
        else { SAID.lastIndex = end - b.length; continue; }
        SAID.lastIndex = m.index;   // the next one may repeat it too
    }
    return kept.replace(/\$([^$]*)\$/g, (whole, inner) => {
        const parts = inner.split(' = ');
        const out = [];
        for (const p of parts) if (out.length === 0 || out[out.length - 1].trim() !== p.trim()) out.push(p);
        return out.length === parts.length ? whole : `$${out.join(' = ')}$`;
    });
}

// Random numerator in 1..d-1 coprime with d, so a clue's n/d is already in
// simplest form (use when the question is not about simplifying).
export function coprimeNum(rng, d) {
    const cands = [];
    for (let n = 1; n < d; n++) if (gcd(n, d) === 1) cands.push(n);
    return rc(rng, cands);
}
// Render an answer fraction in the same math-mode form as the question
// (\frac{n}{d}) so HTML preview and answer key both show stacked fractions
// rather than mixing "2/5" with the question's $\frac{2}{5}$.
export function fracStr(n, d) {
    const s = simplify(n, d);
    return s.d === 1 ? String(s.n) : `$\\frac{${s.n}}{${s.d}}$`;
}

// Multiple-choice helper, matching the school papers' "circle one answer"
// items: four options labelled A–D, one per line under the stem (so a long
// option never wraps into the next one). `options[0]`
// must be the correct option; the order is shuffled with `rng`. Options are
// strings (wrap maths in $…$). Returns { clue, answer: 'B', answerDisplay }.
export function mcq(rng, stem, options) {
    const order = options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    const letters = 'ABCD';
    const line = order.map((o, i) => `(${letters[i]}) ${options[o]}`).join('\n');
    const letter = letters[order.indexOf(0)];
    return { clue: `${stem}\n${line}`, answer: letter, answerDisplay: `(${letter}) ${options[0]}` };
}
