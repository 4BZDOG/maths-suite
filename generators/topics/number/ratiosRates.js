// =============================================================
// generators/topics/number/ratiosRates.js
// Ratios & Rates: simplifying, equivalent ratios, unit conversion, sharing
// in a ratio, map scales, unit rates and speed, distance and time.
// Moved from generators/mathsQuestionGen.js (refactor step 3a).
// =============================================================

import { gcd, money, pickName, rc, rcFresh, ri, round, simplify } from '../../genUtils.js';
import { dollars, number } from '../../shared/answers.js';
import { RETRY, retry } from '../../shared/retry.js';
import { pickOp } from '../../shared/opPicker.js';

// ── Ratio-sharing draws ──────────────────────────────────────────────────────
// Every (total, parts…) that divides evenly, in simplest form and not equal
// sharing. Picking one of these at random gives each valid draw the same
// chance, as the old draw-and-reject loop did, without up to 60 redraws.
const SHARE_TOTALS = {
    Easy: [24, 30, 36, 40, 48, 60],
    Medium: [60, 80, 90, 120, 150, 180, 240],
    Hard: [200, 250, 300, 400, 500, 600, 800, 1000],
};
const SHARE_2 = {}, SHARE_3 = {};
for (const [diff, totals] of Object.entries(SHARE_TOTALS)) {
    const max2 = diff === 'Hard' ? 9 : diff === 'Medium' ? 6 : 4;
    const max3 = diff === 'Hard' ? 8 : 5;
    SHARE_2[diff] = [];
    SHARE_3[diff] = [];
    for (const total of totals) {
        for (let a = 1; a <= max2; a++) for (let b = 1; b <= max2; b++) {
            // 2 : 2 or 3 : 9 isn't in simplest form (and 1 : 1 is a plain halving)
            if (a !== b && gcd(a, b) === 1 && total % (a + b) === 0) SHARE_2[diff].push([total, a, b]);
        }
        for (let a = 1; a <= max3; a++) for (let b = 1; b <= max3; b++) for (let c = 1; c <= max3; c++) {
            // not equal sharing (4 : 4 : 4) and not a ratio that reduces (2 : 4 : 6)
            if (!(a === b && b === c) && [a, b, c].reduce(gcd) === 1 && total % (a + b + c) === 0) SHARE_3[diff].push([total, a, b, c]);
        }
    }
}

// ── Ratio-sharing scenarios ─────────────────────────────────────────────────
// Every stem states the total first ("$T$ …") so the amount can be re-derived from the clue, and
// keeps the ratio's order meaningful (first person / first ingredient takes the first part).
// Each stem asks for the amount each part gets, so its answer is a list of amounts (not a colon
// ratio). `n` is the noun the amounts are counted in; `money` marks a dollar stem.
const asStem = (o) => ({ clue: o.c, n: o.n, money: !!o.money, names: o.names || [] });

function ratioStem(rng, diff, T, parts, unitFallback) {
    const R = `$${parts.join(' : ')}$`;
    const [n1, n2, n3] = [pickName(rng), pickName(rng), pickName(rng)];
    const three = parts.length === 3;
    const thing = rc(rng, ['lollies', 'marbles', 'stickers', 'trading cards', 'pencils', 'shells', 'coins']);
    const names = [n1, n2, n3].slice(0, parts.length), who = three ? `${n1}, ${n2} and ${n3}` : `${n1} and ${n2}`;
    const generic = [
        { c: `Share $${T}$ ${unitFallback} in the ratio ${R}.`, n: unitFallback },
        { c: `Divide $${T}$ ${unitFallback} in the ratio ${R}.`, n: unitFallback },
    ];
    if (diff === 'Easy') {
        return asStem(rcFresh(rng, [
            ...generic,
            { c: `${who} share $${T}$ ${thing} in the ratio ${R}. How many does each person get?`, n: thing, names },
            { c: `A bag of $${T}$ ${thing} is divided ${three ? 'among' : 'between'} ${who} in the ratio ${R}. How many does each person receive?`, n: thing, names },
        ], 'ratio-easy'));
    }
    if (diff === 'Medium') {
        return asStem(rcFresh(rng, [
            ...generic,
            three ? { c: `A rope $${T}$ cm long is cut into three pieces in the ratio ${R}. Find the length of each piece.`, n: 'cm' }
                  : { c: `A rope $${T}$ cm long is cut into two pieces in the ratio ${R}. Find the length of each piece.`, n: 'cm' },
            three ? { c: `$${T}$ mL of paint is mixed from red, yellow and white in the ratio ${R}. How much of each colour is used?`, n: 'mL' }
                  : { c: `$${T}$ mL of paint is mixed from blue and white in the ratio ${R}. How much of each colour is used?`, n: 'mL' },
            { c: `${who} share $${T}$ ${thing} in the ratio ${R}. How many does each person get?`, n: thing, names },
        ], 'ratio-medium'));
    }
    return asStem(rcFresh(rng, [
        ...generic,
        three ? { c: `A business makes a profit of $\\$${T}$, shared among three partners in the ratio ${R}. How much does each partner receive?`, money: true }
              : { c: `A business makes a profit of $\\$${T}$, shared between two partners in the ratio ${R}. How much does each partner receive?`, money: true },
        three ? { c: `$${T}$ kg of mix is made from cement, sand and gravel in the ratio ${R}. How many kilograms of each are used?`, n: 'kg' }
              : { c: `$${T}$ kg of concrete mix is made from cement and sand in the ratio ${R}. How many kilograms of each are used?`, n: 'kg' },
        { c: `A fundraiser collects $\\$${T}$, which is split ${three ? 'between three charities' : 'between two charities'} in the ratio ${R}. Find each charity's share.`, money: true },
    ], 'ratio-hard'));
}

// A bar model of the share: one box for each part, under a "?" for each amount to find.
const barModel = (stem, T, parts) => ({
    type: 'divided-bar', cells: true, total: `${stem.money ? '$' : ''}${T}${stem.n ? ` ${stem.n}` : ''}`,
    parts: parts.map((share, i) => ({ share, name: stem.names[i] ?? '', s: '?' })),
});

// The answer to a ratio share: the amounts in order, as plain text for the answer and as
// maths spans (with the dollar sign for money) for the display, then the stem's noun.
function _shareAnswer(amounts, stem) {
    const join = (items) => (items.length === 2
        ? `${items[0]} and ${items[1]}`
        : `${items[0]}, ${items[1]} and ${items[2]}`);
    const plain = amounts.map(String);
    const shown = amounts.map((v) => `$${stem.money ? '\\$' : ''}${v}$`);
    const noun = stem.n ? ` ${stem.n}` : '';
    return { answer: join(plain), display: `${join(shown)}${noun}` };
}

// ============================================================
// RATIOS & RATES
// ============================================================
const hoursAndMinutes = (mins) => {
    const [h, m] = [Math.floor(mins / 60), mins % 60];
    return [h && `$${h}$ hour${h === 1 ? '' : 's'}`, m && `$${m}$ minutes`].filter(Boolean).join(' ');
};

export function genRatiosRates(rng, diff, allowedOps) {
    return retry(() => genRatiosRatesOnce(rng, diff, allowedOps), 100);
}

function genRatiosRatesOnce(rng, diff, allowedOps) {
    const OPS = ['simplify', 'unit-ratio', 'divide-ratio', 'equivalent', 'unit-rate', 'speed'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'unit-ratio') {
        // A ratio whose two quantities are in DIFFERENT units of the same kind:
        // convert to the smaller unit, then simplify. Built backwards from a
        // chosen coprime answer n:d so the simplified ratio is exact, with side A
        // an exact whole number of the BIG unit (the part that needs converting).
        // Each entry: [bigUnit, smallUnit, smallPerBig]
        const FAMILIES = [
            [['km', 'm', 1000], ['m', 'cm', 100], ['cm', 'mm', 10]],   // length
            [['kg', 'g', 1000], ['t', 'kg', 1000]],                    // mass
            [['L', 'mL', 1000]],                                       // volume
            [['h', 'min', 60], ['min', 's', 60]],                      // time
            [['$', 'c', 100]],                                         // money
        ];
        // Easy: only the simple factors (10, 100). Hard: no money (its reverse answer is a plain amount).
        const PAIRS = FAMILIES.flat().filter(([b, , f]) => diff === 'Easy' ? (f === 10 || f === 100) : diff === 'Hard' ? b !== '$' : true);
        const [big, small, factor] = rc(rng, PAIRS);
        const fmt = (val, unit) => unit === '$' ? `\\$${val}` : `${val}\\text{ ${unit}}`;

        // Target simplified ratio n : d (coprime, not equal).
        const hi = diff === 'Easy' ? 5 : diff === 'Medium' ? 8 : 11;
        let n, d; do { n = ri(rng, 1, hi); d = ri(rng, 1, hi); } while (gcd(n, d) !== 1 || n === d);
        // Scale k so side A (n·k small units) is a whole number of big units.
        const kBase = factor / gcd(n, factor);
        const k = kBase * (diff === 'Hard' ? ri(rng, 1, 2) : 1);
        const aSmall = n * k, bSmall = d * k, aBig = aSmall / factor;
        if (aBig < 1 || bSmall < 1) return null;
        // answerDisplay guard — keep the printed amounts sensible.
        if (aBig > 2000 || bSmall > 5000) return null;

        if (diff === 'Hard') {
            // Reverse: the ratio is in simplest form and the rope is given in the big unit;
            // convert the rope, scale the ratio back up, and give the cable in the small unit.
            // A real context per kind of measure, and the answer unit written in full.
            const NAME = { km: 'kilometres', m: 'metres', cm: 'centimetres', mm: 'millimetres', kg: 'kilograms', g: 'grams',
                t: 'tonnes', L: 'litres', mL: 'millilitres', h: 'hours', min: 'minutes', s: 'seconds' };
            // Contexts sized for each unit pair, so a 4 cm item is a pencil, not a path.
            const LEN = ['length', 'lengths'], MASS = ['mass', 'masses'], CAP = ['capacity', 'capacities'], DUR = ['duration', 'durations'];
            const [[M, Ms], pairs] = {
                'km>m': [LEN, [['the red trail', 'the blue trail'], ['a morning walk', 'an evening walk'], ['the first road', 'the second road']]],
                'm>cm': [LEN, [['a rope', 'a cable'], ['a red ribbon', 'a blue ribbon'], ['a plank', 'a rod']]],
                'cm>mm': [LEN, [['a red pencil', 'a blue pencil'], ['a nail', 'a screw'], ['a crayon', 'an eraser']]],
                'kg>g': [MASS, [['a bag of flour', 'a bag of sugar'], ['a red parcel', 'a blue parcel'], ['a puppy', 'a kitten']]],
                't>kg': [MASS, [['a truck', 'a van'], ['a red container', 'a blue container'], ['an elephant', 'a rhinoceros']]],
                'L>mL': [CAP, [['a jug', 'a bottle'], ['a red bucket', 'a blue bucket'], ['a fish tank', 'an aquarium']]],
                'h>min': [DUR, [['a bus trip', 'a train trip'], ['a morning shift', 'an afternoon shift'], ['a hike', 'a bike ride']]],
                'min>s': [DUR, [['the first video', 'the second video'], ['a song', 'a podcast clip'], ['a warm-up', 'a sprint session']]],
            }[`${big}>${small}`];
            const [a, b] = rc(rng, pairs);
            const A = a[0].toUpperCase() + a.slice(1), X = `$${fmt(aBig, big)}$`, unitName = NAME[small];
            const ph = rc(rng, [
                `The ${Ms} of ${a} and ${b} are in the ratio $${n}$ to $${d}$. The ${M} of ${a} is ${X}. Find the ${M} of ${b} in ${unitName}.`,
                `${A} and ${b} have ${Ms} in the ratio $${n}$ to $${d}$. If ${a} has a ${M} of ${X}, what is the ${M} of ${b} in ${unitName}?`,
                `The ratio of the ${M} of ${a} to the ${M} of ${b} is $${n}$ to $${d}$. ${A} has a ${M} of ${X}. Calculate the ${M} of ${b} in ${unitName}.`,
                `Comparing ${Ms}, ${a} and ${b} are in the ratio $${n}$ to $${d}$. Given ${a} has a ${M} of ${X}, find the ${M} of ${b} in ${unitName}.`,
            ]);
            return {
                clue: ph,
                answer: String(bSmall),
                answerDisplay: `${bSmall} ${small}`,
                worked: `$${fmt(aBig, big)} = ${aSmall}\\text{ ${small}}$, so the second amount is $${aSmall} \\times \\frac{${d}}{${n}} = ${bSmall}\\text{ ${small}}$`,
            };
        }
        const ph = rc(rng, [
            `Express $${fmt(aBig, big)} : ${fmt(bSmall, small)}$ in its {{constraint:simplest form}}.`,
            `Write the ratio $${fmt(aBig, big)} : ${fmt(bSmall, small)}$ in {{constraint:simplest form}}.`,
            `Simplify the ratio $${fmt(aBig, big)} : ${fmt(bSmall, small)}$ (convert to the same unit first).`,
            `Convert to the same unit, then write $${fmt(aBig, big)} : ${fmt(bSmall, small)}$ in simplest form.`,
            `Find the ratio in simplest form of $${fmt(aBig, big)}$ to $${fmt(bSmall, small)}$, converting to the same unit first.`,
        ]);
        return {
            clue: ph,
            answer: `${n} : ${d}`,
            answerDisplay: `$${n} : ${d}$`,
            worked: `$${fmt(aBig, big)} = ${aSmall}\\text{ ${small}}, \\; ${aSmall} : ${bSmall} = ${n} : ${d}$`,
        };
    }

    if (op === 'simplify') {
        if (diff === 'Hard') {
            // Three-term ratio or large two-term
            if (rng() < 0.4) {
                const factor = ri(rng, 4, 15);
                const a = ri(rng, 2, 9) * factor, b = ri(rng, 2, 9) * factor, c = ri(rng, 2, 9) * factor;
                const g = gcd(gcd(a, b), c);
                if (new Set([a, b, c]).size < 3) return RETRY;
                const ph = rc(rng, [`Simplify the ratio $${a} : ${b} : ${c}$.`, `Write $${a} : ${b} : ${c}$ in its {{constraint:simplest form}}.`,
                    `Give the ratio $${a} : ${b} : ${c}$ in simplest form.`,
                    `Find the ratio $${a} : ${b} : ${c}$ in its lowest terms.`,
                    `Reduce $${a} : ${b} : ${c}$ to the smallest whole-number ratio.`]);
                return { clue: ph, answer: `${a / g} : ${b / g} : ${c / g}`, answerDisplay: `$${a / g} : ${b / g} : ${c / g}$`,
                    worked: `$\\text{GCD} = ${g}, \\; ${a / g} : ${b / g} : ${c / g}$` };
            }
            const factor = ri(rng, 5, 18);
            const a = ri(rng, 3, 15) * factor, b = ri(rng, 3, 15) * factor;
            if (a === b) return RETRY;
            const s = simplify(a, b);
            const ph = rc(rng, [`Simplify $${a} : ${b}$.`, `Reduce $${a} : ${b}$ to its {{constraint:lowest terms}}.`,
                `The ratio of teeth on two gears is $${a} : ${b}$. Write it in simplest form.`,
                `Give $${a} : ${b}$ in simplest form.`,
                `Find the simplest form of $${a} : ${b}$.`,
                `Write $${a} : ${b}$ with the smallest possible whole numbers.`,
                `Simplify the ratio of $${a}$ to $${b}$.`]);
            return { clue: ph, answer: `${s.n} : ${s.d}`, answerDisplay: `$${s.n} : ${s.d}$`,
                worked: `$\\div ${gcd(a, b)} \\Rightarrow ${s.n} : ${s.d}$` };
        }
        const factor = ri(rng, 2, diff === 'Easy' ? 6 : 10);
        const aMax = diff === 'Easy' ? 8 : 12;
        const a = ri(rng, 1, aMax) * factor, b = ri(rng, 1, aMax) * factor;
        if (a === b) return RETRY;
        const s = simplify(a, b);
        const ph = rc(rng, [
            `Simplify the ratio $${a} : ${b}$.`,
            `Write $${a} : ${b}$ in its {{constraint:simplest form}}.`,
            `Reduce $${a} : ${b}$ to its {{constraint:lowest terms}}.`,
            `Give the ratio $${a} : ${b}$ in simplest form.`,
            `Find the simplest form of the ratio $${a} : ${b}$.`,
            `A recipe needs flour and sugar in the ratio $${a} : ${b}$. Write this ratio in simplest form.`,
            `Write the ratio $${a} : ${b}$ using the smallest whole numbers.`,
            `Divide both parts of $${a} : ${b}$ by their highest common factor. What is the ratio?`,
            `What is $${a} : ${b}$ written with the smallest possible whole numbers?`,
            `Find the simplest ratio equivalent to $${a} : ${b}$.`,
            `A paint mix uses $${a}$ parts blue to $${b}$ parts white. Write this ratio in lowest terms.`,
        ]);
        return { clue: ph, answer: `${s.n} : ${s.d}`, answerDisplay: `$${s.n} : ${s.d}$`,
            worked: `$\\div ${gcd(a, b)} \\Rightarrow ${s.n} : ${s.d}$` };
    }

    if (op === 'divide-ratio') {
        const unit = diff === 'Easy' ? rc(rng, ['lollies', 'marbles', 'cards', 'stickers'])
            : diff === 'Medium' ? rc(rng, ['points', 'tiles', 'cm', 'mL', 'pages'])
            : rc(rng, ['dollars', 'grams', 'litres', 'kilograms', 'metres']);
        // Three-part ratio split — Medium 40%, Hard 60%
        if (diff !== 'Easy' && rng() < (diff === 'Hard' ? 0.6 : 0.4)) {
            const [total, a, b, c] = rc(rng, SHARE_3[diff]);
            const denom = a + b + c;
            const share = total / denom;
            const A = share * a, B = share * b, C = share * c;
            if (diff === 'Hard' && rng() < 0.4) {
                // Ask for just ONE share instead of all three
                const which = rc(rng, ['first', 'second', 'third']);
                const ansVal = which === 'first' ? A : which === 'second' ? B : C;
                const ph = `$${total}$ ${unit} are shared in the ratio $${a} : ${b} : ${c}$. Find the {{constraint:${which}}} share.`;
                return { clue: ph, answer: String(ansVal), answerDisplay: `$${ansVal}$ ${unit}`,
                    worked: `$\\text{Total parts} = ${denom}, \\; \\text{each part} = ${share}, \\; \\text{${which}} = ${ansVal}$` };
            }
            const st = ratioStem(rng, diff, total, [a, b, c], unit);
            const sh = _shareAnswer([A, B, C], st);
            return { clue: st.clue, answer: sh.answer, answerDisplay: sh.display, ...(diff === 'Medium' && denom <= 12 && rng() < 0.5 ? { diagram: barModel(st, total, [a, b, c]) } : {}),
                worked: `$\\text{Total parts} = ${denom}, \\; \\text{each part} = ${share}, \\; \\text{shares} = ${A}, ${B} \\text{ and } ${C}$` };
        }
        const [total, partsA, partsB] = rc(rng, SHARE_2[diff]);
        const denomParts = partsA + partsB;
        const shareA = (total / denomParts) * partsA;
        const shareB = total - shareA;
        const st = ratioStem(rng, diff, total, [partsA, partsB], unit);
        const sh = _shareAnswer([shareA, shareB], st);
        return { clue: st.clue, answer: sh.answer, answerDisplay: sh.display, ...(diff !== 'Hard' && denomParts <= 12 && rng() < (diff === 'Easy' ? 0.7 : 0.4) ? { diagram: barModel(st, total, [partsA, partsB]) } : {}),
            worked: `$\\text{Total parts} = ${denomParts}, \\; \\text{shares} = ${shareA} \\text{ and } ${shareB}$` };
    }

    if (op === 'equivalent') {
        // a : b = c : d is an equivalent ratio only when a·d = b·c. Every missing-term answer
        // below is derived from that identity, and a ≠ b so the ratio is not simply 1 : 1.
        if (diff === 'Hard') {
            // Scaled-down ratio given: the missing term is on the LEFT of the bare ratio.
            if (rng() < 0.4) {
                const a = ri(rng, 2, 8);
                let b = ri(rng, 2, 8); while (b === a) b = ri(rng, 2, 8);
                const mult = ri(rng, 3, 12);
                if (rng() < 0.5) {
                    // a·mult : b·mult = a : □   →  □ = b (the scale factor is 1 ÷ mult)
                    const ph = rc(rng, [
                        `If $${a * mult} : ${b * mult} = ${a} : \\square$, find the missing value.`,
                        `Equivalent ratios: $${a * mult} : ${b * mult} = ${a} : \\square$. Find the missing value.`,
                        `Find the missing value: $${a * mult} : ${b * mult} = ${a} : \\square$.`,
                        `Which number goes in the box? $${a * mult} : ${b * mult} = ${a} : \\square$.`,
                    ]);
                    return { clue: ph, answer: String(b), answerDisplay: `$${b}$`,
                        worked: `$\\text{Scale factor} = ${mult}$, so $\\square = ${b * mult} \\div ${mult} = ${b}$` };
                }
                // a·mult : □ = a : b   →  □ = b·mult
                return { clue: `$${a * mult} : \\square = ${a} : ${b}$. Find the missing value.`,
                    answer: String(b * mult), answerDisplay: `$${b * mult}$`,
                    worked: `$\\text{Scale factor} = ${mult}$, so $\\square = ${b} \\times ${mult} = ${b * mult}$` };
            }
            const a = ri(rng, 3, 12);
            let b = ri(rng, 3, 12); while (b === a) b = ri(rng, 3, 12);
            const mult = ri(rng, 4, 15);
            const ph = rc(rng, [
                `Complete: $${a} : ${b} = \\square : ${b * mult}$.`,
                `Find $x$: $${a} : ${b} = x : ${b * mult}$.`,
                `Equivalent ratios: $${a} : ${b} = \\square : ${b * mult}$. Find the missing value.`,
                `Find the missing value in $${a} : ${b} = \\square : ${b * mult}$.`,
                `Find the value of the missing term in $${a} : ${b} = \\square : ${b * mult}$.`,
                `Which number replaces the square to make $${a} : ${b} = \\square : ${b * mult}$ equivalent?`,
                `Work out the missing number in $${a} : ${b} = \\square : ${b * mult}$.`,
            ]);
            return { clue: ph, answer: String(a * mult), answerDisplay: `$${a * mult}$`,
                // Name the unknown the way the clue does (x or the empty square).
                worked: `$\\text{Scale} = ${b * mult} \\div ${b} = ${mult}, \\; ${ph.includes('= x :') ? 'x' : '\\square'} = ${a} \\times ${mult} = ${a * mult}$` };
        }
        const a = ri(rng, 1, diff === 'Easy' ? 5 : 8);
        let b = ri(rng, 1, diff === 'Easy' ? 5 : 8); while (b === a) b = ri(rng, 1, diff === 'Easy' ? 5 : 8);
        const mult = ri(rng, 2, diff === 'Easy' ? 5 : 9);
        const ph = rc(rng, [
            `Complete the equivalent ratio: $${a} : ${b} = \\square : ${b * mult}$.`,
            `If $${a} : ${b}$ is equivalent to $\\square : ${b * mult}$, find the missing number.`,
            `Find the missing number so that $${a} : ${b} = \\square : ${b * mult}$.`,
            `Work out the missing value in $${a} : ${b} = \\square : ${b * mult}$.`,
            `The ratio $${a} : ${b}$ is equal to $\\square : ${b * mult}$. What is the missing number?`,
            `Which number goes in the box to make $${a} : ${b} = \\square : ${b * mult}$ equivalent?`,
            `Complete the equivalent ratios: $${a} : ${b} = \\square : ${b * mult}$.`,
        ]);
        return { clue: ph, answer: String(a * mult), answerDisplay: `$${a * mult}$`,
            worked: `$\\text{Scale} = ${b * mult} \\div ${b} = ${mult}, \\; \\square = ${a} \\times ${mult} = ${a * mult}$` };
    }

    if (op === 'unit-rate') {
        // A priced item or measured quantity. `per` is the singular unit the rate is quoted in, so the
        // question asks for "cost per litre" / "cost per apple", never a generic "per item".
        const unitCtx = (kind) => {
            if (kind === 'petrol') { const q = rc(rng, [20, 25, 30, 40, 50]); const u = ri(rng, 178, 236) / 100; return { many: 'litres of petrol', per: 'litre', qty: q, price: round(q * u, 2) }; }
            if (kind === 'flour')  { const q = rc(rng, [2, 4, 5, 8, 10]); return { many: 'kilograms of flour', per: 'kilogram', qty: q, price: q * ri(rng, 2, 4) + (rng() < 0.5 ? 0 : rc(rng, [1, 2, 3])) }; }
            if (kind === 'fabric') { const q = rc(rng, [3, 4, 5, 6, 8]); return { many: 'metres of fabric', per: 'metre', qty: q, price: q * ri(rng, 5, 12) }; }
            if (kind === 'water')  { const q = rc(rng, [6, 8, 12, 24]); return { many: 'bottles of water', per: 'bottle', qty: q, price: q * ri(rng, 1, 3) + rc(rng, [0, 0, 2, 3]) }; }
            if (kind === 'apples') { const q = rc(rng, [3, 4, 6, 8, 12]); return { many: 'apples', per: 'apple', qty: q, price: q * ri(rng, 1, 2) + rc(rng, [0, 1, 2]) }; }
            if (kind === 'oranges') { const q = rc(rng, [2, 3, 4, 5, 6]); return { many: 'oranges', per: 'orange', qty: q, price: q * ri(rng, 1, 2) + rc(rng, [0, 1]) }; }
            if (kind === 'pencils') { const q = rc(rng, [5, 8, 10, 12, 20]); return { many: 'pencils', per: 'pencil', qty: q, price: q + rc(rng, [0, 2, 3, 5]) }; }
            if (kind === 'stickers') { const q = rc(rng, [4, 5, 10, 20]); return { many: 'stickers', per: 'sticker', qty: q, price: q * ri(rng, 1, 3) }; }
            const q = rc(rng, [3, 6, 12]); return { many: 'muffins', per: 'muffin', qty: q, price: q * ri(rng, 2, 4) };
        };
        // Every phrasing keeps "$qty$ <things> ... $\$price$" so the answer can be re-derived from the clue.
        const rateClue = (c) => rcFresh(rng, [
            `$${c.qty}$ ${c.many} cost $\\$${money(c.price)}$. Find the cost per ${c.per}.`,
            `If $${c.qty}$ ${c.many} cost $\\$${money(c.price)}$, what is the {{concept:unit rate}} (cost per ${c.per})?`,
            `${pickName(rng)} pays $\\$${money(c.price)}$ for $${c.qty}$ ${c.many}. What is the cost of one ${c.per}?`,
            `A shop sells $${c.qty}$ ${c.many} for $\\$${money(c.price)}$. How much is that per ${c.per}?`,
        ], 'unit-rate-phrases');
        const rateReturn = (c) => {
            const unitPrice = round(c.price / c.qty, 2);
            return { clue: rateClue(c), answer: String(unitPrice), answerDisplay: `$\\$${money(unitPrice)}$ per ${c.per}`,
                worked: `$\\$${money(c.price)} \\div ${c.qty} = \\$${money(unitPrice)}$ per ${c.per}` };
        };
        // Best buy: compare the cost per 100 g / 100 mL.
        const bestBuy = (range) => {
            const prod = rc(rng, [{ n: 'cereal', u: 'g' }, { n: 'shampoo', u: 'mL' }, { n: 'detergent', u: 'mL' }, { n: 'rice', u: 'g' }, { n: 'juice', u: 'mL' }]);
            const q1 = rc(rng, range.q1), q2 = rc(rng, range.q2);
            const p1 = ri(rng, range.p[0], range.p[1]), p2 = ri(rng, range.p[0], range.p[1] + 6);
            const r1 = p1 / q1, r2 = p2 / q2;
            if (Math.abs(r1 - r2) < 1e-9) return null;
            const better = r1 < r2 ? 'Pack A' : 'Pack B';
            return { clue: `${prod.n[0].toUpperCase() + prod.n.slice(1)} comes in two sizes. Pack A: $${q1}$ ${prod.u} for $\\$${money(p1)}$. Pack B: $${q2}$ ${prod.u} for $\\$${money(p2)}$. Which is the {{concept:better buy}}?`,
                answer: better, answerDisplay: better,
                worked: `Per $100$ ${prod.u}: A $= \\$${money(round(r1 * 100, 2))}$, B $= \\$${money(round(r2 * 100, 2))}$, so ${better} is cheaper.` };
        };
        const scaleQ = () => {
            const scaleReal = rc(rng, [10, 20, 25, 50, 100]), drawCm = ri(rng, 3, 10), real = drawCm * scaleReal;
            const thing = rc(rng, ['road', 'river', 'bridge', 'track', 'path']);
            return { clue: rc(rng, [
                    `A map uses the scale $1$ cm $= ${scaleReal}$ m. A ${thing} measures $${drawCm}$ cm on the map. What is the actual length in metres?`,
                    `On a scale drawing $1$ cm represents $${scaleReal}$ m. A ${thing} is drawn as $${drawCm}$ cm. Find the actual length in metres.`,
                ]),
                answer: String(real), answerDisplay: `${real} m`, worked: `$${drawCm} \\times ${scaleReal} = ${real}$ m` };
        };
        // Hard joins two rates: the scale gives the distance, then the walking speed gives the time.
        const walkIt = () => {
            const m = rc(rng, [200, 250, 500]), cm = ri(rng, 4, 18), v = rc(rng, [3, 4, 5]), km = cm * m / 1000, mins = km / v * 60;
            if (mins < 30 || mins > 240 || mins % 15) return RETRY;
            const time = hoursAndMinutes(mins);
            return { clue: rc(rng, [
                    `On a map, $1$ cm represents $${m}$ m. A walking track is $${cm}$ cm long on the map. How long would it take to walk the track at $${v}$ km/h?`,
                    `A bushwalk measures $${cm}$ cm on a map with a scale of $1$ cm to $${m}$ m. Find the time needed to walk it at $${v}$ km/h.`,
                ]),
                exact: true, answer: time.replace(/\$/g, ''), answerDisplay: time,
                worked: `$${cm} \\times ${m} = ${cm * m}$ m $= ${km}$ km. Time: $${km} \\div ${v} = ${km / v}$ ${mins === 60 ? 'hour' : 'hours'}${mins % 60 ? `, which is ${time}` : ''}` };
        };
        // Two steps: the rate for one, then the amount asked for (or how much the money buys).
        const unitary = () => {
            if (rng() < 0.4) {
                const per = ri(rng, 5, 12), [d1, d2] = [ri(rng, 2, 9) * 50, ri(rng, 3, 12) * 50], [f1, f2] = [per * d1 / 100, per * d2 / 100];
                if (d1 === d2 || !Number.isInteger(f1) || !Number.isInteger(f2)) return RETRY;
                const back = rng() < 0.4;
                return { clue: back
                    ? `A car uses $${f1}$ L of petrol to travel $${d1}$ km. At this rate, how far can it travel on $${f2}$ L?`
                    : rc(rng, [`A car uses $${f1}$ L of petrol to travel $${d1}$ km. At this rate, how much petrol does it need for a trip of $${d2}$ km?`,
                        `On a trip of $${d1}$ km a car used $${f1}$ L of petrol. How many litres would it use to travel $${d2}$ km?`]),
                answer: String(back ? d2 : f2), answerDisplay: back ? `$${d2}$ km` : `$${f2}$ L`,
                worked: back ? `$${f1} \\div ${d1} \\times 100 = ${per}$ L per $100$ km. $${f2} \\div ${per} \\times 100 = ${d2}$ km` : `$${f1} \\div ${d1} \\times 100 = ${per}$ L per $100$ km. $${per} \\times ${d2} \\div 100 = ${f2}$ L` };
            }
            const [what, lo, hi] = rc(rng, [['m of fabric', 8, 24], ['kg of apples', 3, 6], ['kg of cheese', 14, 28], ['L of paint', 12, 30], ['m of timber', 6, 18], ['kg of prawns', 26, 40]]);
            const p = ri(rng, lo * 2, hi * 2) / 2, [q1, q2] = [ri(rng, 3, 9), ri(rng, 2, 12)], back = rng() < 0.35;
            if (q1 === q2) return RETRY;
            return { clue: back
                ? `$${q1}$ ${what} cost $\\$${money(p * q1)}$. How many ${what[0] === 'm' ? 'metres' : what[0] === 'L' ? 'litres' : 'kilograms'} can be bought for $\\$${money(p * q2)}$?`
                : rc(rng, [`$${q1}$ ${what} cost $\\$${money(p * q1)}$. Find the cost of $${q2}$ ${what.split(' ')[0]}.`,
                    `${pickName(rng)} paid $\\$${money(p * q1)}$ for $${q1}$ ${what}. At the same price, how much would $${q2}$ ${what.split(' ')[0]} cost?`]),
            ...(back ? number(q2, ` ${what.split(' ')[0]}`) : dollars(p * q2)),
            worked: `$\\$${money(p * q1)} \\div ${q1} = \\$${money(p)}$ for one. ${back ? `$${money(p * q2)} \\div ${money(p)} = ${q2}$` : `$${money(p)} \\times ${q2} = \\$${money(p * q2)}$`}` };
        };
        if (diff === 'Hard') {
            const r = rng();
            if (r < 0.3) { const bb = bestBuy({ q1: [300, 500, 750, 1000, 1500], q2: [200, 400, 600, 800, 1200, 2000], p: [3, 18] }); if (bb) return bb; }
            else if (r < 0.5) return walkIt();
            return unitary();
        }
        if (diff === 'Medium') {
            const r = rng();
            if (r < 0.25) return scaleQ();
            if (r < 0.5) { const bb = bestBuy({ q1: [250, 500, 750, 1000], q2: [200, 400, 600, 800], p: [2, 10] }); if (bb) return bb; }
            return rateReturn(unitCtx(rc(rng, ['apples', 'petrol', 'water', 'pencils', 'muffins'])));
        }
        return rateReturn(unitCtx(rc(rng, ['apples', 'oranges', 'pencils', 'stickers'])));
    }

    // op === 'speed'
    // Each vehicle gets a believable speed range, so "a cyclist at 110 km/h" can't happen.
    const VEHICLES = [
        { v: 'car',       lo: 50, hi: 110, step: 10 },
        { v: 'train',     lo: 60, hi: 140, step: 20 },
        { v: 'bus',       lo: 40, hi: 80,  step: 10 },
        { v: 'truck',     lo: 50, hi: 90,  step: 10 },
        { v: 'cyclist',   lo: 10, hi: 30,  step: 5 },
        { v: 'runner',    lo: 8,  hi: 16,  step: 2 },
        { v: 'motorbike', lo: 60, hi: 100, step: 10 },
        { v: 'ferry',     lo: 20, hi: 40,  step: 5 },
    ];
    const ctx = rcFresh(rng, VEHICLES, 'vehicles');
    const pickSpeed = () => ctx.lo + ctx.step * ri(rng, 0, Math.floor((ctx.hi - ctx.lo) / ctx.step));
    const farRun = (d) => ctx.v === 'runner' && d > 42;   // no further than a marathon
    const hrs = (t) => `$${t}$ ${t === 1 ? 'hour' : 'hours'}`;

    const kmhToMs = (kmh) => {
        const ms = kmh / 3.6, v = rc(rng, VEHICLES.filter(x => kmh >= x.lo && kmh <= x.hi)).v;   // no cyclist at 108 km/h
        return { clue: rc(rng, [
                `Given that $1$ km/h $= \\frac{1}{3.6}$ m/s, convert $${kmh}$ km/h to m/s.`,
                `A ${v} travels at $${kmh}$ km/h. Express this speed in m/s.`,
            ]), answer: String(ms), answerDisplay: `${ms} m/s`, worked: `$${kmh} \\div 3.6 = ${ms}$ m/s` };
    };
    // Hard: two parts of a trip, clock times, and times that are not whole hours.
    const at = (mins) => { const [h, m] = [Math.floor(mins / 60), mins % 60]; return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
    const twoParts = () => {
        const [s1, s2, t1, t2] = [pickSpeed(), pickSpeed(), ri(rng, 1, 4), ri(rng, 1, 4)], d = s1 * t1 + s2 * t2, v = d / (t1 + t2);
        if (s1 === s2 || t1 === t2 || !Number.isInteger(v * 2) || farRun(d)) return RETRY;
        const who = `A ${ctx.v}`;
        return { clue: rc(rng, [
                `${who} travels at $${s1}$ km/h for ${hrs(t1)}, then at $${s2}$ km/h for ${hrs(t2)}. Find the average speed for the whole trip.`,
                `${who} covers $${s1 * t1}$ km in the first ${hrs(t1)} and $${s2 * t2}$ km in the next ${hrs(t2)}. What is its average speed overall?`,
            ]), answer: String(v), answerDisplay: `$${v}$ km/h`, worked: `Distance: $${s1 * t1} + ${s2 * t2} = ${d}$ km. Time: $${t1} + ${t2} = ${t1 + t2}$ hours. $${d} \\div ${t1 + t2} = ${v}$ km/h` };
    };
    const arrivesAt = () => {
        const sp = pickSpeed(), mins = rc(rng, [90, 105, 135, 150, 165, 195, 210]), d = sp * mins / 60, start = ri(rng, 7 * 4, 14 * 4) * 15;
        if (!Number.isInteger(d) || farRun(d)) return RETRY;
        return { clue: rc(rng, [
                `A ${ctx.v} leaves at ${at(start)} and travels $${d}$ km at $${sp}$ km/h. At what time does it arrive?`,
                `A trip of $${d}$ km by a ${ctx.v} at an average speed of $${sp}$ km/h starts at ${at(start)}. Find the arrival time.`,
            ]), answer: at(start + mins), answerDisplay: at(start + mins), worked: `Time: $${d} \\div ${sp} = ${mins / 60}$ hours, which is ${hoursAndMinutes(mins)}. ${at(start)} plus ${hoursAndMinutes(mins)} is ${at(start + mins)}.` };
    };
    // Each phrasing keeps the "d km in t hours" / "at s km/h for t hours" / "d km at s km/h" shapes.
    const speedQ = () => {
        // Medium starts at 2 hours: "80 km in 1 hour" reads the answer off the clue.
        const t = ri(rng, diff === 'Easy' ? 1 : 2, diff === 'Easy' ? 3 : 5);
        const sp = pickSpeed(), d = sp * t;
        if (farRun(d)) return RETRY;
        return { clue: rc(rng, [
                `A ${ctx.v} travels $${d}$ km in ${hrs(t)}. Find its speed.`,
                `Find the speed of a ${ctx.v} that covers $${d}$ km in ${hrs(t)}.`,
                `${pickName(rng)} records a ${ctx.v} travelling $${d}$ km in ${hrs(t)}. Find its average speed.`,
            ]), answer: String(sp), answerDisplay: `${sp} km/h`, worked: `$s = ${d} \\div ${t} = ${sp}$ km/h` };
    };
    const distQ = () => {
        const sp = pickSpeed();
        if (diff === 'Hard') {
            const mins = rc(rng, [45, 75, 90, 105, 135, 150, 165, 195]), d = sp * mins / 60;
            if (!Number.isInteger(d) || farRun(d)) return RETRY;
            return { clue: rc(rng, [`A ${ctx.v} travels at $${sp}$ km/h for ${hoursAndMinutes(mins)}. Find the distance.`, `How far does a ${ctx.v} go in ${hoursAndMinutes(mins)} at an average speed of $${sp}$ km/h?`]),
                answer: String(d), answerDisplay: `$${d}$ km`, worked: `${hoursAndMinutes(mins)} is $${mins / 60}$ hours. $d = ${sp} \\times ${mins / 60} = ${d}$ km` };
        }
        const t = ri(rng, diff === 'Easy' ? 1 : 2, diff === 'Easy' ? 3 : 4);
        const d = sp * t;
        if (farRun(d)) return RETRY;
        return { clue: rc(rng, [
                `A ${ctx.v} travels at $${sp}$ km/h for ${hrs(t)}. Find the distance.`,
                `How far does a ${ctx.v} travel at $${sp}$ km/h for ${hrs(t)}?`,
            ]), answer: String(d), answerDisplay: `${d} km`, worked: `$d = ${sp} \\times ${t} = ${d}$ km` };
    };
    const timeQ = () => {
        const sp = pickSpeed();
        if (diff === 'Hard') {
            const mins = rc(rng, [45, 75, 90, 105, 135, 150, 165, 195]), d = sp * mins / 60;
            if (!Number.isInteger(d) || farRun(d)) return RETRY;
            return { clue: rc(rng, [`A ${ctx.v} travels $${d}$ km at $${sp}$ km/h. Find the time taken in hours and minutes.`, `How long does a ${ctx.v} take to cover $${d}$ km at $${sp}$ km/h? Answer in hours and minutes.`].map(c => (mins < 60 ? c.replace('hours and ', '') : c))),
                answer: hoursAndMinutes(mins).replace(/\$/g, ''), answerDisplay: hoursAndMinutes(mins), worked: `$t = ${d} \\div ${sp} = ${mins / 60}$ hours, which is ${hoursAndMinutes(mins)}` };
        }
        const t = ri(rng, diff === 'Medium' ? 2 : 1, 5), d = sp * t;
        if (farRun(d)) return RETRY;
        return { clue: rc(rng, [
                `A ${ctx.v} travels $${d}$ km at $${sp}$ km/h. How long does the journey take?`,
                `Find the time taken for a ${ctx.v} to travel $${d}$ km at $${sp}$ km/h.`,
            ]), answer: String(t), answerDisplay: `${t} h`, worked: `$t = ${d} \\div ${sp} = ${t}$ h` };
    };

    if (diff === 'Hard') {
        // 35%: combined-speed multi-step
        if (rng() < 0.35) {
            const s1 = ri(rng, 4, 11) * 10, s2 = ri(rng, 4, 11) * 10, t = ri(rng, 2, 6);
            const opposite = rng() < 0.5;
            if (!opposite && s1 === s2) return RETRY;
            const apart = opposite ? (s1 + s2) * t : Math.abs(s1 - s2) * t;
            const dirText = opposite ? 'in opposite directions' : 'in the same direction';
            const ph = rc(rng, [
                `Two trains leave the same station ${dirText} at $${s1}$ km/h and $${s2}$ km/h. How far apart are they after ${hrs(t)}?`,
                `Two cars start together and travel ${dirText} at $${s1}$ km/h and $${s2}$ km/h. Find the distance between them after ${hrs(t)}.`,
            ]);
            return { clue: ph, answer: String(apart), answerDisplay: `${apart} km`,
                worked: `$\\text{Relative speed} = ${opposite ? s1 + s2 : Math.abs(s1 - s2)}, \\; d = ${opposite ? s1 + s2 : Math.abs(s1 - s2)} \\times ${t} = ${apart}$ km` };
        }
        if (rng() < 0.25) return kmhToMs(rc(rng, [18, 36, 54, 72, 90, 108, 126]));
        return rc(rng, [twoParts, arrivesAt, distQ, timeQ])();
    }
    // Medium: km/h ↔ m/s conversion 20%
    if (diff === 'Medium' && rng() < 0.2) return kmhToMs(rc(rng, [18, 36, 54, 72, 90, 108]));
    const kind = rc(rng, diff === 'Easy' ? [speedQ, distQ] : [speedQ, distQ, timeQ]);
    return kind();
}
