// =============================================================
// generators/topics/number/rounding.js
// Rounding: to the nearest 10, 100 or 1000, decimal places, significant
// figures, scientific notation and measurement error.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3a).
// =============================================================

import { fixedHU, mcq, moneyAnswer, rc, ri, round } from '../../genUtils.js';
import { scaledDecimal } from '../../shared/number.js';
import { _filterTypes, _pickType, pickOp } from '../../shared/opPicker.js';

// The significant-figure edge note is its own sentence after the question, whatever the
// question ends with (no doubled full stop, no missing one before "Note:").
const SF_EDGE_NOTE = 'Note: trailing zeros are not significant.';

function sfClue(clue, on) { return on ? `${clue.replace(/\.\s*$/, '')}. ${SF_EDGE_NOTE}` : clue; }

// Round a value given as an integer scaled by 10^(dp+1) down to `dp` decimal
// places, half-up, using exact integer arithmetic — and report the deciding
// digit alongside it. Doing this on the float breaks both halves of a rounding
// question: Math.floor(40.358 * 10000) % 10 is 9 (the double is 40.35799999…),
// so the key printed "4th d.p. 9 ≥ 5, round up" for a trailing 0; and
// Math.round(2.0115 * 1000) is 2011, rounding a deciding 5 *down* against the
// stated rule. Keeping it in integers keeps answer and explanation in step.
function roundHalfUp(scaled, dp) {
    const deciding = scaled % 10;
    const answer = (Math.floor(scaled / 10) + (deciding >= 5 ? 1 : 0)) / Math.pow(10, dp);
    return { deciding, answer: fixedHU(answer, dp), dir: deciding >= 5 ? '≥ 5, round up' : '< 5, round down' };
}

// ============================================================
// ROUNDING
// ============================================================
// Scientific notation (MA5-MAG-C-01): write / convert / operate.
// Hard scientific notation: error-spotting on a product or quotient that needs
// renormalising, and a rate in a worded context. Powers of ten stay bracketed.
// Medium keeps the single product or quotient of two numbers below.
function _sciHard(rng) {
    const form = ri(rng, 0, 3);
    if (form <= 1) {
        // Sam multiplies the mantissas but does not renormalise: the product is >= 10.
        let M1, M2;
        do { M1 = ri(rng, 12, 95); M2 = ri(rng, 12, 95); } while (M1 * M2 < 1000);
        const e1 = ri(rng, 3, 7), e2 = ri(rng, 2, 6);
        const P = (M1 * M2) / 100, e = e1 + e2;           // mantissa product, two decimals
        const mant = round(P / 10, 2), e3 = e + 1;
        const who = form === 0 ? 'Sam' : 'Ali';
        return {
            clue: `${who} calculates $(${M1 / 10} \\times 10^{${e1}}) \\times (${M2 / 10} \\times 10^{${e2}})$ and writes the answer as $${fixedHU(P, 2)} \\times 10^{${e}}$. Explain the error, then write the correct answer in scientific notation to 3 significant figures.`,
            answer: `${fixedHU(mant, 2)}e${e3}`,
            answerDisplay: `$${fixedHU(mant, 2)} \\times 10^{${e3}}$ (the first part must be under 10)`,
            worked: `Mantissa must lie in $[1, 10)$: $${fixedHU(P, 2)} \\times 10^{${e}} \\Rightarrow ${fixedHU(mant, 2)} \\times 10^{${e3}}$`,
        };
    }
    if (form === 2) {
        // Sam divides the mantissas and gets a value below 1, so the power of ten is one short.
        const M1 = ri(rng, 12, 60), M2 = ri(rng, 62, 95);
        const e1 = ri(rng, 4, 8), e2 = ri(rng, 2, 6);
        const q = M1 / M2;                                // < 1
        const mant = round(q * 10, 2), e = e1 - e2 - 1;
        return {
            clue: `Sam calculates $(${M1 / 10} \\times 10^{${e1}}) \\div (${M2 / 10} \\times 10^{${e2}})$ and writes the answer as $${fixedHU(q, 3)} \\times 10^{${e1 - e2}}$. Explain the error, then write the correct answer in scientific notation to 3 significant figures.`,
            answer: `${fixedHU(mant, 2)}e${e}`,
            answerDisplay: `$${fixedHU(mant, 2)} \\times 10^{${e}}$ (the first part must be at least 1)`,
            worked: `Mantissa must lie in $[1, 10)$: $${fixedHU(q, 3)} \\times 10^{${e1 - e2}} \\Rightarrow ${fixedHU(mant, 2)} \\times 10^{${e}}$`,
        };
    }
    // A signal travels a distance at a speed, both in scientific notation: find the time.
    const Mv = ri(rng, 15, 95), Md = ri(rng, 12, 95);
    const ev = ri(rng, 6, 8), ed = ri(rng, 9, 12);
    let mant = Md / Mv, e = ed - ev;
    while (mant >= 10) { mant /= 10; e += 1; }
    while (mant < 1) { mant *= 10; e -= 1; }
    mant = round(mant, 2);
    const dist = `${Md / 10} \\times 10^{${ed}}`, speed = `${Mv / 10} \\times 10^{${ev}}`;
    const clue = rc(rng, [
        `A signal travels $${dist}$ m at $${speed}$ m/s. Calculate $(${dist}) \\div (${speed})$ to find the time in seconds, in scientific notation to 3 significant figures.`,
        `A pulse moves $${speed}$ m each second over a distance of $${dist}$ m. Work out $(${dist}) \\div (${speed})$ to find the time in seconds, giving your answer in scientific notation to 3 significant figures.`,
    ]);
    return {
        clue,
        answer: `${fixedHU(mant, 2)}e${e}`,
        answerDisplay: `$${fixedHU(mant, 2)} \\times 10^{${e}}\\text{ s}$`,
        worked: `Time: $(${dist}) \\div (${speed}) \\approx ${fixedHU(mant, 2)} \\times 10^{${e}}$ s`,
    };
}

function _genSciNotation(rng, diff) {
    const fmt = (m, e) => `$${m} \\times 10^{${e}}$`;
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // write a large/small number in scientific notation
            const big = rng() < 0.5;
            const m = ri(rng, 11, 99) / 10;            // 1.1–9.9
            const e = big ? ri(rng, 4, 9) : -ri(rng, 3, 7);
            const num = big ? m * Math.pow(10, e) : m * Math.pow(10, e);
            const plain = big ? String(Math.round(num)) : fixedHU(num, -e + 1).replace(/0+$/, '');
            const phSci = rc(rng, [
                `Write $${plain}$ in scientific notation.`,
                `Express $${plain}$ in scientific notation.`,
                `Write $${plain}$ in the form $a \\times 10^{n}$.`,
                `Convert $${plain}$ to scientific notation.`,
            ]);
            return { clue: phSci,
                answer: `${m}e${e}`, answerDisplay: fmt(m, e),
                worked: `$${plain} = ${m} \\times 10^{${e}}$` };
        }
        // convert scientific notation back to a decimal
        const m = ri(rng, 11, 99) / 10, e = ri(rng, 2, 5);
        const num = Math.round(m * Math.pow(10, e));
        const phOrd = rc(rng, [
            `Write ${fmt(m, e)} as an ordinary number.`,
            `Express ${fmt(m, e)} as an ordinary number.`,
            `Convert ${fmt(m, e)} to an ordinary (non-scientific) number.`,
        ]);
        return { clue: phOrd,
            answer: String(num), answerDisplay: `$${num}$`,
            worked: `$${m} \\times 10^{${e}} = ${num}$` };
    }
    if (diff === 'Hard') return _sciHard(rng);
    // Medium: multiply/divide two numbers in scientific notation (3 s.f.)
    const m1 = ri(rng, 12, 95) / 10, e1 = ri(rng, 3, 8);
    const m2 = ri(rng, 12, 95) / 10, e2 = (rng() < 0.5 ? 1 : -1) * ri(rng, 2, 6);
    const mult = rng() < 0.5;
    let m = mult ? m1 * m2 : m1 / m2;
    let e = mult ? e1 + e2 : e1 - e2;
    // The product or quotient before it is rewritten with one digit in front of the point.
    const raw = Number(m.toPrecision(12)), rawE = e, shortRaw = Number(raw.toFixed(3));
    const between = raw >= 10 || raw < 1 ? `${shortRaw === raw ? '=' : '\\approx'} ${shortRaw} \\times 10^{${rawE}} ` : '';
    // normalise mantissa to [1,10), then round to 3 s.f. (2 dp) and re-normalise
    // in case rounding carried it up to 10.00
    while (m >= 10) { m /= 10; e += 1; }
    while (m < 1)  { m *= 10; e -= 1; }
    m = round(m, 2);
    if (m >= 10) { m = round(m / 10, 2); e += 1; }
    const mStr = fixedHU(m, 2);            // 3 s.f. always shows two decimals (4.50, not 4.5)
    const op = mult ? '\\times' : '\\div';
    // Each power of ten is bracketed so the order of operations is unambiguous
    // (otherwise "5 × 10³ ÷ 5.8 × 10⁴" reads left to right).
    const bracket = (mm, ee) => `(${mm} \\times 10^{${ee}})`;
    const sciStem = rc(rng, [
        'Evaluate, giving your answer in scientific notation to 3 significant figures:',
        'Calculate, giving your answer in scientific notation correct to 3 significant figures:',
        'Work out the following. Write your answer in scientific notation to 3 significant figures:',
        'Simplify, giving your answer in scientific notation to 3 significant figures:',
        'Evaluate, writing the answer in scientific notation with 3 significant figures:',
        'Find the value, giving the answer in scientific notation to 3 significant figures:',
    ]);
    return { clue: `${sciStem}\n$${bracket(m1, e1)} ${op} ${bracket(m2, e2)}$`,
        answer: `${mStr}e${e}`, answerDisplay: `$${mStr} \\times 10^{${e}}$`,
        worked: `Mantissas: $${m1} ${op} ${m2}$; powers: $10^{${e1}} ${op} 10^{${e2}}$. So $${bracket(m1, e1)} ${op} ${bracket(m2, e2)} ${between}${between ? (Number(mStr) * 10 ** (e - rawE) === shortRaw ? '=' : '\\approx') : '\\approx'} ${mStr} \\times 10^{${e}}$` };
}

// Measurement error & limits (MA5-MAG-C-01).
function _genMeasurementError(rng, diff) {
    // measured value to a stated precision → absolute error = half the unit.
    // Precision, quantity and unit all vary (Easy had only 3 distinct answers before).
    const PRECISIONS = [1, 2, 5, 10, 50, 0.1, 0.2, 0.5, 0.01];
    const QUANTITIES = [
        { noun: 'length', u: 'cm' }, { noun: 'length', u: 'm' },
        { noun: 'mass', u: 'kg' }, { noun: 'volume', u: 'mL' },
    ];
    const unit = rc(rng, PRECISIONS);
    const { noun, u } = rc(rng, QUANTITIES);
    const label = unit === 1 ? 'nearest whole unit' : `nearest ${unit}`;
    // The measured value must carry the stated precision (e.g. a whole number to the nearest 1).
    const dp = unit >= 1 ? 0 : String(unit).split('.')[1].length;
    const [lo, hi] = unit < 1 ? [3, 25] : [30, 250];
    const measured = round(Math.round((lo + rng() * (hi - lo)) / unit) * unit, dp);
    const absErr = round(unit / 2, 3);
    if (diff === 'Easy' || (diff === 'Medium' && rng() < 0.5)) {
        const phAbs = rc(rng, [
            `A ${noun} is measured as $${measured}\\text{ ${u}}$ to the ${label}. State the {{concept:absolute error}} of this measurement.`,
            `A ${noun} is recorded as $${measured}\\text{ ${u}}$ to the ${label}. Find the {{concept:absolute error}}.`,
            `A ${noun} is given as $${measured}\\text{ ${u}}$ to the ${label}. What is the {{concept:absolute error}} of this measurement?`,
        ]);
        return { clue: phAbs,
            answer: String(absErr), answerDisplay: `$${absErr}\\text{ ${u}}$`,
            worked: `Absolute error $= \\tfrac{1}{2} \\times ${unit} = ${absErr}\\text{ ${u}}$` };
    }
    if (diff !== 'Hard') {
        // upper / lower limits
        const lower = round(measured - absErr, 3);
        return { clue: `A ${noun} is recorded as $${measured}\\text{ ${u}}$ to the ${label}. State the lower limit of the true ${noun}.`,
            answer: String(lower), answerDisplay: `$${lower}\\text{ ${u}}$`,
            worked: `Lower limit $= ${measured} - ${absErr} = ${lower}\\text{ ${u}}$` };
    }
    // Hard: percentage error
    const pct = round(absErr / measured * 100, 2);
    const phPct = rc(rng, [
        `A ${noun} is measured as $${measured}\\text{ ${u}}$ to the ${label}. Calculate the {{concept:percentage error}}, to 2 d.p.`,
        `A ${noun} is measured as $${measured}\\text{ ${u}}$ to the ${label}. Find the {{concept:percentage error}}, correct to 2 d.p.`,
        `A ${noun} is recorded as $${measured}\\text{ ${u}}$ to the ${label}. Work out the {{concept:percentage error}} to 2 d.p.`,
        `A ${noun} is given as $${measured}\\text{ ${u}}$ to the ${label}. Determine the {{concept:percentage error}}, to 2 decimal places.`,
    ]);
    return { clue: phPct,
        answer: String(pct), answerDisplay: `$${pct}\\%$`,
        worked: `$\\frac{${absErr}}{${measured}} \\times 100 = ${pct}\\%$` };
}

// ---- Rounding, Easy: kinds beside "round n to ..." (Stage 4, MA4-FRC-C-01) ----
//   7  estimate a sum or difference by rounding each number to the nearest 100 first
//   8  cash rounding: a bill paid in cash is rounded to the nearest 5 cents
//   9  round a calculator display (a recurring decimal) to 1 or 2 decimal places
//   10 multiple choice: which number rounds to a given 1 d.p. value
function _roundingEasyMore(rng, type) {
    const r100 = (n) => Math.round(n / 100) * 100;
    if (type === 7) {
        let a = ri(rng, 120, 980), b = ri(rng, 120, 980);
        if (a % 100 === 50) a += 1;
        if (b % 100 === 50) b += 1;
        const minus = rng() < 0.4 && r100(a) !== r100(b);
        if (minus && a < b) [a, b] = [b, a];
        const ra = r100(a), rb = r100(b), est = minus ? ra - rb : ra + rb;
        const sign = minus ? '-' : '+';
        const clue = rc(rng, [
            `Estimate $${a} ${sign} ${b}$ by first rounding each number to the nearest $100$.`,
            `Round each number to the nearest $100$, then estimate $${a} ${sign} ${b}$.`,
            `By rounding both numbers to the nearest $100$, estimate the value of $${a} ${sign} ${b}$.`,
        ]);
        return { clue, answer: String(est), worked: `$${a} \\to ${ra}$ and $${b} \\to ${rb}$, so $${ra} ${sign} ${rb} = ${est}$` };
    }
    if (type === 8) {
        const dollars = ri(rng, 2, 49);
        let cents = ri(rng, 1, 98);
        if (cents % 5 === 0) cents += 1;
        const last = cents % 10;
        const roundedCents = Math.round(cents / 5) * 5;
        const total = dollars * 100 + roundedCents;
        const shown = `${dollars}.${String(cents).padStart(2, '0')}`;
        const paid = `${Math.floor(total / 100)}.${String(total % 100).padStart(2, '0')}`;
        const clue = rc(rng, [
            `A shopping bill comes to $\\$${shown}$. Cash payments are rounded to the nearest $5$ cents. How much is paid in cash?`,
            `Lunch costs $\\$${shown}$, paid in cash. Cash totals are rounded to the nearest $5$ cents. What amount is paid?`,
            `A bus fare of $\\$${shown}$ is paid in coins, so it is rounded to the nearest $5$ cents. How much is paid?`,
        ]);
        const dir = [1, 2, 6, 7].includes(last) ? 'down' : 'up';
        return { clue, answer: paid, answerDisplay: `$${paid}`,
            worked: `The cents end in $${last}$, which rounds ${dir} to the nearest $5$ cents: $\\$${shown} \\to \\$${paid}$` };
    }
    if (type === 9) {
        const q = rc(rng, [3, 6, 7, 9, 11]);
        let p = ri(rng, q + 1, 9 * q);
        if (p % q === 0) p += 1;
        if (q === 6 && p % 3 === 0) p += 1;   // keep the decimal recurring
        const dp = rc(rng, [1, 2]);
        const shown = (Math.floor((p / q) * 1e6) / 1e6).toFixed(6);
        const ans = (Math.round((p / q) * 10 ** dp) / 10 ** dp).toFixed(dp);
        const s = dp > 1 ? 's' : '';
        const clue = rc(rng, [
            `A calculator shows $${p} \\div ${q} = ${shown}\\ldots$ Round the answer to ${dp} decimal place${s}.`,
            `Ali works out $${p} \\div ${q}$ on a calculator and gets $${shown}\\ldots$ Write the answer correct to ${dp} d.p.`,
            `The screen shows $${shown}\\ldots$ after working out $${p} \\div ${q}$. Give the answer to ${dp} decimal place${s}.`,
        ]);
        const dec = shown.split('.')[1][dp];
        return { clue, answer: ans, worked: `The next digit after ${dp} d.p. is $${dec}$, so $${shown}\\ldots \\to ${ans}$` };
    }
    // type 10: which number rounds to t (1 d.p.)?
    const T = ri(rng, 1, 9) * 100 + ri(rng, 1, 8) * 10;           // t in hundredths, e.g. 350 = 3.5
    const pickFrom = (offs) => T + rc(rng, offs);
    const right = pickFrom([-5, -4, -3, -2, -1, 1, 2, 3, 4]);
    const wrong = new Set();
    for (const offs of [[-9, -8, -7, -6], [5, 6, 7, 8, 9], [11, 12, 13, 14, -12, -13]]) wrong.add(pickFrom(offs));
    const fmt = (h) => `$${(h / 100).toFixed(2)}$`;
    const t = (T / 100).toFixed(1);
    const m = mcq(rng, rc(rng, [
        `Which number rounds to $${t}$ correct to $1$ decimal place?`,
        `Which of these is $${t}$ when rounded to $1$ decimal place?`,
    ]), [fmt(right), ...[...wrong].map(fmt)]);
    return { ...m, worked: `${fmt(right)} has hundredths digit $${Math.abs(right) % 10}$, so it rounds to $${t}$; each of the others rounds to a different value` };
}

export function genRounding(rng, diff, allowedOps) {
    // Stage-5 magnitude sub-ops dispatched ahead of the rounding type-maps.
    const S5 = ['sci-notation', 'measurement-error'];
    const s5Active = S5.filter(k => allowedOps.includes(k));
    const s4Active = ['nearest', 'decimal-places', 'sig-figs'].filter(k => allowedOps.includes(k));
    if (s5Active.length > 0 && (!s4Active.length || rng() < 0.5)) {
        const op = pickOp(rng, s5Active);
        return op === 'sci-notation' ? _genSciNotation(rng, diff) : _genMeasurementError(rng, diff);
    }
    const maps = {
        Easy:   { 'nearest': [0, 1, 2, 7, 8], 'decimal-places': [3, 9, 10], 'sig-figs': [4] },
        Medium: { 'nearest': [0, 3, 4, 5], 'decimal-places': [1, 2], 'sig-figs': [6] },
        Hard:   { 'nearest': [0, 4, 5], 'decimal-places': [1], 'sig-figs': [2, 3] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered);
    if (type === -1) return null;

    if (diff === 'Easy') {
        if (type >= 7) return _roundingEasyMore(rng, type);
        if (type === 0) {
            const n = ri(rng, 100, 9999);
            const ans = Math.round(n / 10) * 10;
            // 30% chance real-world context
            const d0 = n % 10;
            const dir0 = d0 >= 5 ? '≥ 5, round up' : '< 5, round down';
            const wk0 = `$${n} \\to ${ans}$ (ones digit ${d0} ${dir0})`;
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `A car park has $${n}$ spaces. Round this to the nearest $10$.`,
                    `A school has $${n}$ students. Round to the nearest $10$.`,
                    `A town has a population of $${n}$. Round to the nearest $10$.`,
                `A library has $${n}$ books. Round the number to the nearest $10$.`,
                `A club has $${n}$ members. Estimate this to the nearest $10$.`,
                ]);
                return { clue: ctx, answer: String(ans), worked: wk0 };
            }
            const ph = rc(rng, [
                `Round $${n}$ to the nearest $10$`,
                `Write $${n}$ rounded to the nearest $10$`,
                `Round off $${n}$ to the nearest $10$`,
                `What is $${n}$ to the nearest $10$?`,
                `Approximate $${n}$ to the nearest $10$`,
            ]);
            return { clue: ph, answer: String(ans), worked: wk0 };
        }
        if (type === 1) {
            // Guarantee a non-zero decimal part so the question isn't nonsensical
            const whole = ri(rng, 1, 99);
            const frac = ri(rng, 1, 9);
            const n = whole + frac / 10;   // e.g. 7.3, 42.8 — always has .1–.9
            const dir1 = frac >= 5 ? '≥ 5, round up' : '< 5, round down';
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `A bag of flour weighs $${n}$ kg. Round this to the nearest {{constraint:whole number}}.`,
                    `A runner completes a lap in $${n}$ seconds. Round to the nearest {{constraint:whole number}}.`,
                    `A plank is $${n}$ m long. Round the length to the nearest {{constraint:whole number}}.`,
                `A parcel weighs $${n}$ kg. Round this to the nearest {{constraint:whole number}}.`,
                `A tap drips $${n}$ mL per minute. Give this to the nearest {{constraint:whole number}}.`,
                `A bottle holds $${n}$ litres. Round the volume to the nearest {{constraint:whole number}}.`,
                ]);
                return { clue: ctx, answer: String(Math.round(n)), worked: `$${n} \\to ${Math.round(n)}$ (tenths digit $${frac}$ ${dir1})` };
            }
            const ph = rc(rng, [
                `Round $${n}$ to the nearest {{constraint:whole number}}`,
                `Write $${n}$ as a whole number (rounded)`,
                `What is $${n}$ rounded to the nearest {{constraint:whole number}}?`,
                `Approximate $${n}$ to the nearest {{constraint:whole number}}`,
                `Round off $${n}$ to a whole number`,
            ]);
            return { clue: ph, answer: String(Math.round(n)), worked: `$${n} \\to ${Math.round(n)}$ (tenths digit $${frac}$ ${dir1})` };
        }
        if (type === 3) {
            // Easy decimal places: a 2 d.p. number to 1 d.p., or a 3 d.p. number to 2 d.p.
            // Single-digit whole part, so the only thing to decide is the deciding digit.
            const dpE = rc(rng, [1, 2]);
            let scaledE = dpE === 1 ? ri(rng, 110, 999) : ri(rng, 1001, 9999);   // hundredths / thousandths
            if (scaledE % 10 === 0) scaledE += ri(rng, 1, 9);   // the last digit decides: never "8.200 to 2 d.p."
            const displayE = scaledDecimal(scaledE, dpE + 1);
            const { deciding: decE, answer: ansE, dir: dirE } = roundHalfUp(scaledE, dpE);
            const s = dpE > 1 ? 's' : '';
            const ordE = dpE === 1 ? '2nd' : '3rd';
            const worked = `$${displayE} \\to ${ansE}$ (${ordE} d.p. digit $${decE}$ ${dirE})`;
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `A runner's time is $${displayE}$ seconds. Round this to ${dpE} decimal place${s}.`,
                    `A bag of sugar weighs $${displayE}$ kg. Round the mass to ${dpE} d.p.`,
                    `A plank is $${displayE}$ m long. Give its length correct to ${dpE} decimal place${s}.`,
                    `The width of a shelf is $${displayE}$ m. Give the width correct to ${dpE} d.p.`,
                    `A jug holds $${displayE}$ L. Round the volume to ${dpE} decimal place${s}.`,
                    `A pencil case is $${displayE}$ cm long. Round this to ${dpE} d.p.`,
                    `A tin holds $${displayE}$ kg. Round this to ${dpE} decimal place${s}.`,
                ]);
                return { clue: ctx, answer: ansE, worked };
            }
            const phE = rc(rng, [
                `Round $${displayE}$ to ${dpE} decimal place${s}`,
                `Write $${displayE}$ correct to ${dpE} decimal place${s}`,
                `Round $${displayE}$ to ${dpE} d.p.`,
                `Express $${displayE}$ correct to ${dpE} d.p.`,
                `What is $${displayE}$ correct to ${dpE} decimal place${s}?`,
                `Approximate $${displayE}$ to ${dpE} d.p.`,
                `Give $${displayE}$ to ${dpE} decimal place${s}`,
                `Write $${displayE}$ to ${dpE} decimal place${s}`,
                `Give $${displayE}$ correct to ${dpE} d.p.`,
            ]);
            return { clue: phE, answer: ansE, worked };
        }
        if (type === 4) {
            // Easy significant figures: 1 s.f. of a 4-digit whole number (nearest thousand),
            // or 2 s.f. of a 3-digit whole number (nearest ten). Integer arithmetic throughout.
            const sfE = rc(rng, [1, 2]);
            const nE = sfE === 1 ? ri(rng, 1000, 9999) : ri(rng, 100, 999);
            const factorE = sfE === 1 ? 1000 : 10;
            const lowE = Math.floor(nE / factorE), remE = nE % factorE;
            const ansSf = (lowE + (remE * 2 >= factorE ? 1 : 0)) * factorE;   // half-up, exact
            const sfLabel = `${sfE} significant figure${sfE > 1 ? 's' : ''}`;
            const sfShort = `${sfE} s.f.`;
            const orderAboveE = Math.pow(10, String(nE).length);            // 10^(number of digits)
            const sfOnE = ansSf >= orderAboveE;
            const decSf = Math.floor(nE / (factorE / 10)) % 10;
            const dirSf = decSf >= 5 ? '≥ 5, round up' : '< 5, round down';
            const worked = `$${nE} \\to ${ansSf}$ (next digit $${decSf}$ ${dirSf})`;
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `About $${nE}$ people attended the fair. Round this to ${sfLabel}.`,
                    `A town has a population of $${nE}$. Give the population to ${sfLabel}.`,
                    `A stadium holds $${nE}$ people. Give the number to ${sfLabel}.`,
                    `A village has $${nE}$ residents. Round the figure to ${sfLabel}.`,
                    `Sales last year were $${nE}$ units. Estimate this to ${sfLabel}.`,
                ]);
                return { clue: sfClue(ctx, sfOnE), answer: String(ansSf), worked };
            }
            const phSf = rc(rng, [
                `Round $${nE}$ to ${sfLabel}`,
                `Write $${nE}$ correct to ${sfLabel}`,
                `Express $${nE}$ to ${sfShort}`,
                `Round $${nE}$ to ${sfShort}`,
                `What is $${nE}$ to ${sfShort}?`,
                `Approximate $${nE}$ to ${sfLabel}`,
                `Write $${nE}$ to ${sfShort}`,
                `Give $${nE}$ to ${sfShort}`,
            ]);
            return { clue: sfClue(phSf, sfOnE), answer: String(ansSf), worked };
        }
        // type 2: nearest 100
        const n2 = ri(rng, 150, 9850);
        const ans2 = Math.round(n2 / 100) * 100;
        const d2 = Math.floor(n2 / 10) % 10;
        const dir2 = d2 >= 5 ? '≥ 5, round up' : '< 5, round down';
        if (rng() < 0.3) {
            const ctx = rc(rng, [
                `A stadium holds $${n2}$ people. Round the capacity to the nearest $100$.`,
                `A school raised $\\$${n2}$. Estimate to the nearest $100$.`,
                `A farm has $${n2}$ trees. Round to the nearest $100$.`,
                `A council planted $${n2}$ trees. Round this to the nearest $100$.`,
                `A theatre sold $${n2}$ tickets. Estimate the number to the nearest $100$.`,
            ]);
            return { clue: ctx, answer: String(ans2), ...moneyAnswer(ctx, ans2, { whole: true }), worked: `$${n2} \\to ${ans2}$ (tens digit $${d2}$ ${dir2})` };
        }
        const ph2 = rc(rng, [
            `Round $${n2}$ to the nearest $100$`,
            `Write $${n2}$ rounded to the nearest $100$`,
            `Approximate $${n2}$ to the nearest $100$`,
            `What is $${n2}$ to the nearest $100$?`,
            `Round off $${n2}$ to the nearest $100$`,
        ]);
        return { clue: ph2, answer: String(ans2), worked: `$${n2} \\to ${ans2}$ (tens digit $${d2}$ ${dir2})` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const n = ri(rng, 1000, 99999);
            const ans = Math.round(n / 100) * 100;
            const dM0 = Math.floor(n / 10) % 10;
            const dirM0 = dM0 >= 5 ? '≥ 5, round up' : '< 5, round down';
            const ph = rc(rng, [
                `Round $${n}$ to the nearest $100$`,
                `Approximate $${n}$ to the nearest $100$`,
                `Write $${n}$ correct to the nearest $100$`,
            `What is $${n}$ to the nearest $100$?`,
            `Round off $${n}$ to the nearest $100$`,
            `Give $${n}$ correct to the nearest $100$`,
            `Estimate $${n}$ to the nearest $100$`,
            `Round $${n}$ to the nearest hundred`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${n} \\to ${ans}$ (tens digit $${dM0}$ ${dirM0})` };
        }
        if (type === 1) {
            const scaled1 = ri(rng, 100, 9999);
            const n = scaled1 / 100;
            const display = fixedHU(n, 2);
            const { deciding: deciding1, answer: ans1dp, dir: dir1dp } = roundHalfUp(scaled1, 1);
            const ph = rc(rng, [
                `Round $${display}$ to {{constraint:1 decimal place}}`,
                `Write $${display}$ correct to {{constraint:1 decimal place}}`,
                `Express $${display}$ to {{constraint:1 decimal place}}`,
                `What is $${display}$ correct to {{constraint:1 decimal place}}?`,
                `Give $${display}$ to {{constraint:1 decimal place}}`,
                `Approximate $${display}$ to {{constraint:1 decimal place}}`,
                `Round $${display}$ off to {{constraint:1 decimal place}}`,
                `Correct $${display}$ to {{constraint:1 decimal place}}`,
                `Give the value of $${display}$ correct to {{constraint:1 decimal place}}`,
                `Round $${display}$ to one decimal place`,
                `What is $${display}$ to 1 d.p.?`,
                `Write $${display}$ to one decimal place`,
                `Give $${display}$ to 1 d.p.`,
            ]);
            return { clue: ph, answer: ans1dp, worked: `$${display} \\to ${ans1dp}$ (2nd d.p. digit $${deciding1}$ ${dir1dp})` };
        }
        if (type === 2) {
            const scaled2 = ri(rng, 1000, 99999);
            const n = scaled2 / 1000;
            const display = fixedHU(n, 3);
            const { deciding: deciding2, answer: ans2dp, dir: dir2dp } = roundHalfUp(scaled2, 2);
            const ph = rc(rng, [
                `Round $${display}$ to 2 decimal places`,
                `Write $${display}$ correct to 2 decimal places`,
                `Express $${display}$ to 2 d.p.`,
                `What is $${display}$ correct to 2 decimal places?`,
                `Give $${display}$ to 2 decimal places`,
                `Approximate $${display}$ to 2 d.p.`,
                `Round $${display}$ off to 2 decimal places`,
                `Correct $${display}$ to 2 d.p.`,
                `Give the value of $${display}$ correct to 2 decimal places`,
                `Round $${display}$ to two decimal places`,
                `What is $${display}$ to 2 d.p.?`,
                `Write $${display}$ to two decimal places`,
                `Give $${display}$ to 2 d.p.`,
            ]);
            return { clue: ph, answer: ans2dp, worked: `$${display} \\to ${ans2dp}$ (3rd d.p. digit $${deciding2}$ ${dir2dp})` };
        }
        if (type === 4) {
            // Estimation by rounding each factor to the nearest 10, then multiplying.
            const a = ri(rng, 11, 89), b = ri(rng, 11, 89);
            const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10;
            const ans = ra * rb;
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `A class of $${a}$ students each donates $\\$${b}$. Estimate the total by rounding to the nearest $10$.`,
                    `A garden has $${a}$ rows of $${b}$ plants. Estimate the total by rounding each to the nearest $10$.`,
                    `Tickets cost $\\$${b}$ each and $${a}$ are sold. Estimate the revenue by rounding to the nearest $10$.`,
                    `A theatre has $${a}$ rows of $${b}$ seats. Estimate the total by rounding each to the nearest $10$.`,
                    `A shop sells $${a}$ boxes, each holding $${b}$ pens. Estimate the total by rounding to the nearest $10$.`,
                    `Each of $${a}$ volunteers raises $\\$${b}$. Estimate the total by rounding each to the nearest $10$.`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans, { whole: true }), worked: `$${a} \\times ${b} \\approx ${ra} \\times ${rb} = ${ans}$` };
            }
            const ph = rc(rng, [
                `{{constraint:Estimate}} $${a} \\times ${b}$ by rounding each number to the nearest $10$`,
                `By rounding each number to the nearest $10$, estimate $${a} \\times ${b}$`,
                `Use rounding to the nearest $10$ to {{constraint:estimate}} the product $${a} \\times ${b}$`,
                `Estimate $${a} \\times ${b}$ by rounding each number to the nearest $10$ first`,
            ]);
            const worked = `$${a} \\times ${b} \\approx ${ra} \\times ${rb} = ${ans}$`;
            return { clue: ph, answer: String(ans), worked };
        }
        if (type === 5) {
            // Round to nearest 25 (common in time / currency / measurement).
            const factor = rc(rng, [25, 50]);
            const n = ri(rng, factor * 2, factor * 80);
            const ans = Math.round(n / factor) * factor;
            const ph = rc(rng, [
                `Round $${n}$ to the nearest $${factor}$`,
                `Write $${n}$ correct to the nearest $${factor}$`,
                `Approximate $${n}$ to the nearest $${factor}$`,
                `What is $${n}$ to the nearest $${factor}$?`,
                `Round off $${n}$ to the nearest $${factor}$`,
                `Give $${n}$ correct to the nearest $${factor}$`,
                `Estimate $${n}$ to the nearest $${factor}$`,
                `What number is $${n}$ when rounded to the nearest $${factor}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${n} \\to ${ans}$ (nearest $${factor}$)` };
        }
        if (type === 6) {
            // Round to 1 significant figure — bridges to the 2-3 s.f. work at Hard.
            const n = ri(rng, 100, 9999);
            const factor = Math.pow(10, Math.floor(Math.log10(n)));
            const ans = Math.round(n / factor) * factor;
            const orderAbove = Math.pow(10, Math.floor(Math.log10(n)) + 1);
            const sfOn = ans >= orderAbove;
            const ph = rc(rng, [
                `Round $${n}$ to 1 significant figure`,
                `Write $${n}$ correct to 1 significant figure`,
                `Express $${n}$ to 1 s.f.`,
                `What is $${n}$ to 1 significant figure?`,
                `Give $${n}$ correct to 1 significant figure`,
                `Approximate $${n}$ to 1 significant figure`,
                `Round off $${n}$ to 1 s.f.`,
                `Write $${n}$ to 1 s.f.`,
                `Give $${n}$ to one significant figure`,
                `Round $${n}$ to one significant figure`,
                `Express $${n}$ correct to 1 s.f.`,
                `Approximate $${n}$ to 1 s.f.`,
                `Give $${n}$ to 1 s.f.`,
            ]);
            const d6 = Math.floor(n / (factor / 10)) % 10;
            const dir6 = d6 >= 5 ? '≥ 5, round up' : '< 5, round down';
            return { clue: sfClue(ph, sfOn), answer: String(ans), worked: `$${n} \\to ${ans}$ (2nd digit $${d6}$ ${dir6})` };
        }
        // type 3: nearest 5
        const n3 = ri(rng, 12, 295);
        const ans3 = Math.round(n3 / 5) * 5;
        const ph3 = rc(rng, [
            `Round $${n3}$ to the nearest $5$`,
            `Write $${n3}$ rounded to the nearest $5$`,
            `A crowd of $${n3}$ is reported to the nearest $5$. State the figure.`,
            `What is $${n3}$ correct to the nearest $5$?`,
            `Round $${n3}$ off to the nearest $5$`,
            `Give $${n3}$ to the nearest $5$`,
            `Approximate $${n3}$ to the nearest $5$`,
        ]);
        return { clue: ph3, answer: String(ans3), worked: `$${n3} \\to ${ans3}$ (nearest $5$)` };
    }
    // Hard
    if (type === 0) {
        // Round to the nearest 1000 in a report, or explain a wrong rounding (Sam) and correct it.
        let n = ri(rng, 10000, 999999);
        while (n % 1000 === 0) n = ri(rng, 10000, 999999);
        const ans = Math.round(n / 1000) * 1000;
        const dH0 = Math.floor(n / 100) % 10;
        const dirH0 = dH0 >= 5 ? '≥ 5, round up' : '< 5, round down';
        if (rng() < 0.4) {
            const floor = Math.floor(n / 1000) * 1000;
            const wrong = ans === floor ? floor + 1000 : floor;
            return {
                clue: `Sam rounds $${n}$ to the nearest $1000$ and gets $${wrong}$. Explain his error, then give the correct answer.`,
                answer: String(ans),
                answerDisplay: `$${ans}$ (hundreds digit is ${dH0}, so round ${dH0 >= 5 ? 'up' : 'down'})`,
                worked: `$${n} \\to ${ans}$ (hundreds digit $${dH0}$ ${dirH0}); Sam rounded the wrong way`,
            };
        }
        const ph = rc(rng, [
            `A report says a town has about $${n}$ people. Round this to the nearest $1000$, naming the digit that decides it`,
            `The budget is $\\$${n}$. Give it correct to the nearest $1000$ for the summary page`,
            `A council reports $${n}$ residents. Round this to the nearest $1000$, naming the digit that decides it`,
            `A survey counts $${n}$ visitors. Round the total to the nearest $1000$, naming the deciding digit`,
            `The population is recorded as $${n}$. Round it to the nearest $1000$ and name the digit that decides it`,
            `The fund holds $\\$${n}$. Give this correct to the nearest $1000$ for the annual report`,
            `A company has $${n}$ employees. Round this to the nearest $1000$, saying which digit decides it`,
            `The crowd was $${n}$ people. Round this to the nearest $1000$, naming the digit that decides it`,
            `Round the figure $${n}$ to the nearest $1000$, naming the digit that decides it`,
            `A report gives $${n}$ spectators. Round to the nearest $1000$, naming the digit that decides it`,
        ]);
        const named = /digit/.test(ph) ? { answerDisplay: `$${ans}$, hundreds digit $${dH0}$` } : {};
        return { clue: ph, answer: String(ans), ...moneyAnswer(ph, ans, { whole: true }), ...named, worked: `$${n} \\to ${ans}$ (hundreds digit $${dH0}$ ${dirH0})` };
    }
    if (type === 1) {
        // Two steps: multiply two measured decimals in a context, then round the product. The
        // product is exact in integers (each side has 2 d.p., so the product has 4), so the
        // half-up rounding is exact.
        const dpA = rc(rng, [1, 2]);
        const li = ri(rng, 150, 950), wi = ri(rng, 120, 890);      // sides in hundredths
        const N = li * wi;                                          // product in ten-thousandths
        const drop = Math.pow(10, 4 - dpA);
        let q = Math.floor(N / drop);
        const rem = N % drop;
        if (2 * rem >= drop) q += 1;                                 // half up
        const scaleA = Math.pow(10, dpA);
        const ansA = `${Math.floor(q / scaleA)}.${String(q % scaleA).padStart(dpA, '0')}`;
        const deciding = Math.floor(N / (drop / 10)) % 10;
        const dirA = deciding >= 5 ? '≥ 5, round up' : '< 5, round down';
        const exactInt = Math.floor(N / 10000);
        const exactFrac = String(N % 10000).padStart(4, '0').replace(/0+$/, '');
        const exactStr = exactFrac ? `${exactInt}.${exactFrac}` : `${exactInt}`;
        const lenS = (li / 100).toFixed(2), widS = (wi / 100).toFixed(2);
        const dpWord = dpA > 1 ? 'decimal places' : 'decimal place';
        const ph = rc(rng, [
            `A rectangle is $${lenS}$ m long and $${widS}$ m wide. Find its area, correct to ${dpA} ${dpWord}.`,
            `A rectangular tile measures $${lenS}$ m by $${widS}$ m. Calculate its area correct to ${dpA} d.p.`,
            `A rectangular garden is $${lenS}$ m by $${widS}$ m. Work out its area, giving your answer to ${dpA} ${dpWord}.`,
            `A rectangular sign has sides $${lenS}$ m and $${widS}$ m. Find the area, correct to ${dpA} d.p.`,
            `Find the area of a rectangle with length $${lenS}$ m and width $${widS}$ m, correct to ${dpA} ${dpWord}.`,
            `A rectangular floor is $${lenS}$ m long and $${widS}$ m wide. Calculate its area to ${dpA} ${dpWord}.`,
            `A rectangular rug is $${lenS}$ m by $${widS}$ m. Work out its area, correct to ${dpA} ${dpWord}.`,
            `A rectangular pond measures $${lenS}$ m by $${widS}$ m. Find its area to ${dpA} ${dpWord}.`,
            `A rectangular lawn has sides $${lenS}$ m and $${widS}$ m. Calculate the area, giving ${dpA} ${dpWord}.`,
            `A rectangular room is $${lenS}$ m long and $${widS}$ m wide. What is its floor area to ${dpA} ${dpWord}?`,
            `A rectangular board is $${lenS}$ m by $${widS}$ m. Find the area correct to ${dpA} d.p.`,
            `Find the area of a rectangular mat, $${lenS}$ m by $${widS}$ m, correct to ${dpA} ${dpWord}.`,
            `A rectangular panel has length $${lenS}$ m and width $${widS}$ m. Calculate its area to ${dpA} d.p.`,
            `A rectangular deck measures $${lenS}$ m by $${widS}$ m. Work out the area, giving your answer to ${dpA} d.p.`,
            `A rectangular paddock is $${lenS}$ m long and $${widS}$ m wide. Find its area to ${dpA} ${dpWord}.`,
            `The area of a rectangle measuring $${lenS}$ m by $${widS}$ m, correct to ${dpA} ${dpWord}, is what?`,
            `A rectangular garden bed is $${lenS}$ m by $${widS}$ m. Calculate its area to ${dpA} ${dpWord}.`,
            `A rectangular billboard measures $${lenS}$ m by $${widS}$ m. Find the area, correct to ${dpA} d.p.`,
            `A rectangular courtyard is $${lenS}$ m by $${widS}$ m. Give its area to ${dpA} ${dpWord}.`,
            `A rectangular shelf has sides $${lenS}$ m and $${widS}$ m. Find the area, correct to ${dpA} ${dpWord}.`,
        ]);
        return {
            clue: ph,
            answer: ansA,
            answerDisplay: `$${ansA}$ m²`,
            worked: `$${lenS} \\times ${widS} = ${exactStr} \\to ${ansA}$, and the ${dpA + 1}${dpA + 1 === 2 ? 'nd' : 'rd'} decimal place digit is $${deciding}$ (${dirA})`,
        };
    }
    if (type === 2) {
        const sigFigs = rc(rng, [1, 2]);
        const n = sigFigs === 1 ? ri(rng, 100, 9999) : ri(rng, 1000, 99999);
        const factor = Math.pow(10, Math.floor(Math.log10(n)) - (sigFigs - 1));
        const ans = Math.round(n / factor) * factor;
        const sfLabel = `${sigFigs} significant figure${sigFigs > 1 ? 's' : ''}`;
        const orderAbove = Math.pow(10, Math.floor(Math.log10(n)) + 1);
        const sfOn = ans >= orderAbove;
        const decidingSf = Math.floor(n / (factor / 10)) % 10;
        const dirSf = decidingSf >= 5 ? '≥ 5, round up' : '< 5, round down';
        const ph = rc(rng, [
            `Round $${n}$ to ${sfLabel}`,
            `Write $${n}$ correct to ${sfLabel}`,
            `Express $${n}$ to ${sfLabel}`,
            `What is $${n}$ to ${sfLabel}?`,
            `Give $${n}$ correct to ${sfLabel}`,
            `Approximate $${n}$ to ${sfLabel}`,
            `Round off $${n}$ to ${sfLabel}`,
            `Give $${n}$ to ${sfLabel}`,
            `Write $${n}$ to ${sfLabel}`,
        ]);
        return { clue: sfClue(ph, sfOn), answer: String(ans), worked: `$${n} \\to ${ans}$ (next digit $${decidingSf}$ ${dirSf})` };
    }
    if (type === 4) {
        // Multi-step estimate: round every number to the nearest 10 or 100 first.
        if (rng() < 0.5) {
            const a = ri(rng, 11, 89), b = ri(rng, 11, 89), c = ri(rng, 101, 899);
            const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10, rcc = Math.round(c / 10) * 10;
            const ans = ra * rb + rcc;
            const ph = rc(rng, [
                `{{constraint:Estimate}} $${a} \\times ${b} + ${c}$ by rounding each number to the nearest $10$`,
                `Use rounding to {{constraint:estimate}} the value of $${a} \\times ${b} + ${c}$, rounding each number to the nearest $10$ first`,
                `{{constraint:Estimate}} $${a} \\times ${b} + ${c}$ by first rounding each number to the nearest $10$`,
                `Estimate $${a} \\times ${b} + ${c}$ by rounding every number to the nearest $10$ first`,
                `By rounding each number to the nearest $10$, estimate $${a} \\times ${b} + ${c}$`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} \\times ${b} + ${c} \\approx ${ra} \\times ${rb} + ${rcc} = ${ans}$` };
        }
        // A stadium context: rows times seats, rounded to the nearest 10 before multiplying.
        const rows = ri(rng, 11, 89), seats = ri(rng, 101, 899);
        const rr = Math.round(rows / 10) * 10, rs = Math.round(seats / 100) * 100;
        const ans = rr * rs;
        const ctx = rc(rng, [
            `A stadium has $${rows}$ rows with $${seats}$ seats in each row. Estimate the total number of seats by rounding the rows to the nearest $10$ and the seats to the nearest $100$`,
            `A hall has $${rows}$ rows of $${seats}$ chairs. Estimate the number of chairs by rounding the rows to the nearest $10$ and the chairs to the nearest $100$`,
            `Each of $${rows}$ rows in a stadium seats $${seats}$ people. Estimate the total by rounding the rows to the nearest $10$ and the seats to the nearest $100$`,
            `A stadium has $${rows}$ rows and $${seats}$ seats per row. Estimate the total seats by rounding the rows to the nearest $10$ and the seats to the nearest $100$`,
        ]);
        return { clue: ctx, answer: String(ans), worked: `$${rows} \\times ${seats} \\approx ${rr} \\times ${rs} = ${ans}$` };
    }
    if (type === 5) {
        // Estimate a division by rounding both numbers to 1 significant figure.
        const j = rc(rng, [2, 3, 4, 5]);
        const q = ri(rng, 1, Math.floor(9 / j));
        const D = j * q * 100 + ri(rng, 0, 49);       // 1 s.f. of D is j*q*100
        const d = j * 10 + ri(rng, 0, 4);             // 1 s.f. of d is j*10
        const rD = j * q * 100, rd = j * 10;
        const ans = rD / rd;
        const ph = rc(rng, [
            `{{constraint:Estimate}} $${D} \\div ${d}$ by first rounding each number to 1 significant figure`,
            `Round $${D}$ and $${d}$ to 1 significant figure, then estimate $${D} \\div ${d}$`,
            `Estimate $${D} \\div ${d}$ by rounding $${D}$ and $${d}$ to 1 significant figure first`,
            `Round each of $${D}$ and $${d}$ to 1 significant figure, then estimate the quotient $${D} \\div ${d}$`,
            `Using 1 significant figure for each number, estimate $${D} \\div ${d}$`,
            `{{constraint:Estimate}} $${D} \\div ${d}$ by rounding both numbers to 1 significant figure`,
        ]);
        return { clue: ph, answer: String(ans), worked: `$${D} \\to ${rD}$ and $${d} \\to ${rd}$, so $\\approx ${rD} \\div ${rd} = ${ans}$` };
    }
    // type 3: 3 significant figures
    const n3sf = ri(rng, 10000, 999999);
    const f3   = Math.pow(10, Math.floor(Math.log10(n3sf)) - 2);
    const ans3sf = Math.round(n3sf / f3) * f3;
    const deciding3sf = Math.floor(n3sf / (f3 / 10)) % 10;
    const dir3sf = deciding3sf >= 5 ? '≥ 5, round up' : '< 5, round down';
    const ph3sf = rc(rng, [
        `Round $${n3sf}$ to 3 significant figures`,
        `Write $${n3sf}$ correct to 3 significant figures`,
        `Express $${n3sf}$ to 3 s.f.`,
        `What is $${n3sf}$ to 3 significant figures?`,
        `Give $${n3sf}$ correct to 3 significant figures`,
        `Approximate $${n3sf}$ to 3 significant figures`,
        `Round off $${n3sf}$ to 3 s.f.`,
        `Give $${n3sf}$ to 3 s.f.`,
        `Write $${n3sf}$ to 3 significant figures`,
    ]);
    return { clue: ph3sf, answer: String(ans3sf), worked: `$${n3sf} \\to ${ans3sf}$ (4th s.f. $${deciding3sf}$ ${dir3sf})` };
}
