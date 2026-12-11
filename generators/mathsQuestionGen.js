// =============================================================

// generators/mathsQuestionGen.js
// Local maths question generator — no API required.
// Produces clue bank entries for: integers, decimals, rounding,
// fractions, percentages, algebra, statistics, financial maths,
// geometry.
// =============================================================

import { SUB_OPS, isSubOpAllowed } from './subOps.js';
import {
    mulberry32, ri, rc, rcFresh, pickName, resetFresh, polyStr, _are, _P, par, round, money, moneyAnswer,
    CALC_VERBS, MULT_VERBS, DIV_VERBS, BODMAS_VERBS, SOLVE_VERBS, gcd, lcm, simplify, fracStr, mcq,
    coprimeNum, eqChain, dropRepeatedSteps, fixedHU
} from './genUtils.js';
import { aAn } from './genUtils.js';
import { EXAM_OPS, EXAM_SHARE } from './exam/index.js';
import { repeatKey } from './repeatKey.js';







// ── "Fraction of an amount" and "percentage of an amount" scenes ─────────────
// Each returns { c: clue, u: noun for the answer line }. W is always large enough for plurals.
function fractionOfScene(rng, W, num, den) {
    const f = `$\\frac{${num}}{${den}}$`, n = pickName(rng);
    return rcFresh(rng, [
        { c: `A class has $${W}$ students. ${f} of them play sport. How many students play sport?`, u: 'students' },
        { c: `There are $${W}$ marbles in a bag. ${f} of them are red. How many red marbles are there?`, u: 'red marbles' },
        { c: `A pizza has $${W}$ slices. ${f} of the pizza is eaten. How many slices is that?`, u: 'slices' },
        { c: `${n} has $${W}$ stickers and gives ${f} of them to a friend. How many stickers does ${n} give away?`, u: 'stickers' },
        { c: `A farm has $${W}$ animals. ${f} of them are cows. How many cows are there?`, u: 'cows' },
        { c: `A bag holds $${W}$ lollies. ${n} eats ${f} of them. How many lollies does ${n} eat?`, u: 'lollies' },
        { c: `A school library has $${W}$ books. ${f} of them are fiction. How many fiction books is that?`, u: 'books' },
        { c: `A tank holds $${W}$ litres of water and ${f} of it is used. How many litres are used?`, u: 'litres' },
        { c: `A team plays $${W}$ games and wins ${f} of them. How many games does the team win?`, u: 'games' },
        { c: `${n} has $${W}$ pages to read and reads ${f} of them before dinner. How many pages is that?`, u: 'pages' },
    ], 'frac-of-scenes');
}
// A scene's unit agrees with the answer: "1 student", "3 students", "1 lolly".
const _unitFor = (n, u) => (Number(n) === 1 ? u.replace(/ies$/, 'y').replace(/s$/, '') : u);

// ── Units on bold answers ───────────────────────────────────────────────────
// A measured answer carries its unit: "78 m", "6.7 L". The unit is read from the clue
// (plain words and \text{} runs, not the maths), and only when the clue names exactly one
// unit and asks for that quantity. Counts, ratios, money, angles, percentages, rates and
// scalar unknowns ("Find x") are left alone, so "x = 4", never "4 cm".
const _UNIT_CANON = {
    cm: 'cm', mm: 'mm', km: 'km', m: 'm', metre: 'm', metres: 'm',
    mL: 'mL', ml: 'mL', L: 'L', litre: 'L', litres: 'L',
    kg: 'kg', g: 'g', gram: 'g', grams: 'g',
    'cm²': 'cm²', 'm²': 'm²', 'km²': 'km²', 'cm³': 'cm³', 'm³': 'm³',
    'km/h': 'km/h', 'm/s': 'm/s',
};
const _UNIT_RE = /(?:^|[^A-Za-z])(km\/h|m\/s|cm²|m²|km²|cm³|m³|mL|ml|cm|mm|km|kg|grams?|g|metres?|litres?|L|m)(?![A-Za-z])/g;
const _UNIT_SUFFIX = /\s*(km\/h|m\/s|cm²|m²|km²|cm³|m³|mL|cm|mm|km|kg|g|m|L)\s*$/;
function _clueUnit(clue) {
    const runs = [];
    const plain = clue.replace(/\\text\{([^}]*)\}/g, (_, t) => { runs.push(t); return ' '; })
        .replace(/\$[^$]*\$/g, ' ');
    const found = new Set();
    for (const hay of [plain, ...runs]) {
        for (const m of hay.matchAll(_UNIT_RE)) found.add(_UNIT_CANON[m[1]] || m[1]);
    }
    return found.size === 1 ? [...found][0] : null;
}
// Settles the unit on a bold answer: appends the clue's unit to a bare number, or strips it
// from a scalar unknown. `display` is the printed answer; the answer value itself is unchanged.
function _settleAnswerUnit(clue, display) {
    const bare = display.replace(/\$/g, '').trim();
    const scalarX = /\bFind (the value of )?\$?x\$?(\s|\.|,|\?|:|$)/.test(clue);
    if (scalarX) return display.replace(_UNIT_SUFFIX, '');
    if (/\$\\?\\\$|\\\$|dollar|\bcents?\b|%|°|\bper\b|\bratio\b|\bangle|\bYes\b|\bNo\b|\bdirected\b|\bEstimate\b|\bsolve\b|\bsimplify\b|\bexpand\b|\bfactor|\bindex\b|standard form|scientific/i.test(clue)) return display;
    if (!/^-?\d+(\.\d+)?$/.test(bare)) return display;
    const unit = _clueUnit(clue);
    if (!unit) return display;
    if (/How many/.test(clue) && !new RegExp(`How many\\s+(${unit.replace(/[²³]/g, '')}|litres?|metres?|grams?)`).test(clue)) return display;
    return `${display} ${unit}`;
}
function percentOfScene(rng, p, W) {
    const n = pickName(rng);
    return rcFresh(rng, [
        { c: `$${p}\\%$ of a class of $${W}$ students passed the test. How many students passed?`, u: 'students' },
        { c: `A bag has $${W}$ marbles and $${p}\\%$ of them are blue. How many blue marbles are there?`, u: 'blue marbles' },
        { c: `${n} answered $${p}\\%$ of the $${W}$ questions on a quiz correctly. How many questions is that?`, u: 'questions' },
        { c: `A tank holds $${W}$ litres and is $${p}\\%$ full. How many litres of water are in the tank?`, u: 'litres' },
        { c: `A town has $${W}$ residents and $${p}\\%$ of them are under 18. How many residents is that?`, u: 'residents' },
        { c: `A school has $${W}$ students and $${p}\\%$ walk to school. How many students walk?`, u: 'students' },
        { c: `${n} has read $${p}\\%$ of a $${W}$-page book. How many pages has ${n} read?`, u: 'pages' },
        { c: `A basketball player takes $${W}$ shots and $${p}\\%$ go in. How many shots go in?`, u: 'shots' },
    ], 'pct-of-scenes');
}

// ── Ratio-sharing scenarios ─────────────────────────────────────────────────
// Every stem states the total first ("$T$ …") so the amount can be re-derived from the clue, and
// keeps the ratio's order meaningful (first person / first ingredient takes the first part).
function ratioStem(rng, diff, T, parts, unitFallback) {
    const R = `$${parts.join(' : ')}$`;
    const [n1, n2, n3] = [pickName(rng), pickName(rng), pickName(rng)];
    const three = parts.length === 3;
    const thing = rc(rng, ['lollies', 'marbles', 'stickers', 'trading cards', 'pencils', 'shells', 'coins']);
    const who = three ? `${n1}, ${n2} and ${n3}` : `${n1} and ${n2}`;
    const generic = [
        `Share $${T}$ ${unitFallback} in the ratio ${R}.`,
        `Divide $${T}$ ${unitFallback} in the ratio ${R}.`,
    ];
    if (diff === 'Easy') {
        return rcFresh(rng, [
            ...generic,
            `${who} share $${T}$ ${thing} in the ratio ${R}. How many does each person get?`,
            `A bag of $${T}$ ${thing} is divided among ${who} in the ratio ${R}. How many does each person receive?`,
        ], 'ratio-easy');
    }
    if (diff === 'Medium') {
        return rcFresh(rng, [
            ...generic,
            three ? `A rope $${T}$ cm long is cut into three pieces in the ratio ${R}. Find the length of each piece.`
                  : `A rope $${T}$ cm long is cut into two pieces in the ratio ${R}. Find the length of each piece.`,
            three ? `$${T}$ mL of paint is mixed from red, yellow and white in the ratio ${R}. How much of each colour is used?`
                  : `$${T}$ mL of paint is mixed from blue and white in the ratio ${R}. How much of each colour is used?`,
            `${who} share $${T}$ ${thing} in the ratio ${R}. How many does each person get?`,
        ], 'ratio-medium');
    }
    return rcFresh(rng, [
        ...generic,
        three ? `A business makes a profit of $\\$${T}$, shared among three partners in the ratio ${R}. How much does each partner receive?`
              : `A business makes a profit of $\\$${T}$, shared between two partners in the ratio ${R}. How much does each partner receive?`,
        three ? `$${T}$ kg of mix is made from cement, sand and gravel in the ratio ${R}. How many kilograms of each are used?`
              : `$${T}$ kg of concrete mix is made from cement and sand in the ratio ${R}. How many kilograms of each are used?`,
        `A fundraiser collects $\\$${T}$, which is split ${three ? 'between three charities' : 'between two charities'} in the ratio ${R}. Find each charity's share.`,
    ], 'ratio-hard');
}

// ── Integer word problems ───────────────────────────────────────────────────
// Wide banks (names + settings) so a worksheet rarely repeats a scenario. Numbers are always wrapped
// in $…$ and singular/plural agree even when a quantity is 1.
// "1 is" / "5 are"
const WP_INT = {
    '+': {
        Easy: [
            (a, b, n) => `${n} has ${_P(a, 'sticker')} and is given ${b} more. How many stickers does ${n} have now?`,
            (a, b) => `A bakery sells ${_P(a, 'pie')} in the morning and ${b} in the afternoon. How many pies is that altogether?`,
            (a, b) => `A jar holds ${_P(a, 'red counter')} and ${_P(b, 'blue counter')}. How many counters are in the jar?`,
            (a, b, n) => `${n} reads ${_P(a, 'page')} on Saturday and ${_P(b, 'page')} on Sunday. How many pages is that in total?`,
            (a, b) => `A bus has ${_P(a, 'passenger')}. ${b === 1 ? '$1$ more passenger gets' : `$${b}$ more passengers get`} on at the next stop. How many passengers are on the bus now?`,
            (a, b) => `There are ${_P(a, 'student')} in class A and ${b} in class B. How many students are there altogether?`,
            (a, b, n) => `${n} scores ${_P(a, 'point')} in the first game and ${_P(b, 'point')} in the second. What is the total score?`,
            (a, b) => `A shop has ${_P(a, 'apple')} and receives ${b} more. How many apples are there in total?`,
        ],
        Hard: [
            (a, b) => `A school raised $\\$${a}$ in Term 1 and $\\$${b}$ in Term 2. Find the total amount raised.`,
            (a, b) => `A factory produces ${_P(a, 'item')} on Monday and ${b} on Tuesday. What is the total production?`,
            (a, b) => `Two towns have populations of $${a}$ and $${b}$. What is the combined population?`,
            (a, b) => `A library lends $${a}$ books in March and $${b}$ in April. How many books were lent altogether?`,
            (a, b, n) => `${n} walks ${_P(a, 'step')} before lunch and ${_P(b, 'step')} after lunch. How many steps is that in total?`,
            (a, b) => `A cinema sells ${_P(a, 'ticket')} on Friday and ${b} on Saturday. How many tickets are sold over the two days?`,
            (a, b) => `A farm collects ${_P(a, 'egg')} one week and ${b} the next. How many eggs is that altogether?`,
            (a, b, n) => `${n} raises $\\$${a}$ online and $\\$${b}$ at a school stall for charity. How much is raised in total?`,
        ],
    },
    '-': {
        Easy: [
            (a, b) => `A baker has ${_P(a, 'bun')} and sells ${b}. How many buns remain?`,
            (a, b) => `A class has ${_P(a, 'student')}. ${_are(b)} absent. How many are present?`,
            (a, b) => `A farmer has ${_P(a, 'egg')}. ${_are(b)} sold. How many are left?`,
            (a, b, n) => `${n} has ${_P(a, 'marble')} and loses ${b}. How many marbles are left?`,
            (a, b) => `A bus carries ${_P(a, 'passenger')}. ${b === 1 ? '$1$ gets' : `$${b}$ get`} off. How many are still on the bus?`,
            (a, b, n) => `A packet has ${_P(a, 'biscuit')}. ${n} eats ${b}. How many biscuits are left?`,
        ],
        Hard: [
            (a, b) => `A warehouse has ${_P(a, 'item')}. ${_are(b)} shipped. How many remain?`,
            (a, b) => `A school has $${a}$ students. ${b === 1 ? '$1$ leaves' : `$${b}$ leave`} during the year. How many are left?`,
            (a, b) => `A concert venue seats $${a}$. ${b === 1 ? '$1$ ticket is' : `$${b}$ tickets are`} unsold. How many are sold?`,
            (a, b) => `A tank holds $${a}$ litres. $${b}$ litres are used. How many litres remain?`,
            (a, b) => `A library has $${a}$ books and ${_are(b)} on loan. How many books are on the shelves?`,
            (a, b, n) => `${n} saves $\\$${a}$ and spends $\\$${b}$ on a new game. How much money is left?`,
        ],
    },
    '×': {
        Easy: [
            (a, b) => `A box contains ${_P(a, 'item')}. There are ${_P(b, 'box', 'boxes')}. How many items altogether?`,
            (a, b) => `Each row has ${_P(a, 'seat')} and there are ${_P(b, 'row')}. How many seats in total?`,
            (a, b) => `A pack of pencils contains ${_P(a, 'pencil')}. How many pencils in ${_P(b, 'pack')}?`,
            (a, b) => `A tray holds ${_P(a, 'cupcake')}. How many cupcakes are on ${_P(b, 'tray')}?`,
            (a, b, n) => `${n} buys ${_P(b, 'packet')} of stickers with ${_P(a, 'sticker')} in each. How many stickers is that?`,
            (a, b) => `A car park has ${_P(b, 'row')} with ${_P(a, 'space')} in each row. How many spaces are there?`,
        ],
        Hard: [
            (a, b) => `A hall has ${_P(a, 'row')} of ${_P(b, 'chair')}. How many chairs in total?`,
            (a, b) => `A factory makes ${_P(a, 'widget')} per hour. How many in ${_P(b, 'hour')}?`,
            (a, b) => `Each crate holds ${_P(a, 'bottle')}. How many bottles in ${_P(b, 'crate')}?`,
            (a, b) => `A train has ${_P(b, 'carriage')} with ${_P(a, 'seat')} each. How many seats are on the train?`,
            (a, b, n) => `${n} runs $${a}$ km each week for ${_P(b, 'week')}. How far is that in total?`,
            (a, b) => `Each packet contains ${_P(a, 'biscuit')}. How many biscuits are in ${_P(b, 'packet')}?`,
        ],
    },
    '÷': {
        Easy: [
            (t, b) => `$${t}$ lollies are shared equally among ${_P(b, 'child', 'children')}. How many does each child get?`,
            (t, b) => `A farmer packs $${t}$ eggs into boxes of $${b}$. How many boxes are needed?`,
            (t, b) => `$${t}$ students are split into ${_P(b, 'equal group')}. How many students are in each group?`,
            (t, b, n) => `${n} shares $${t}$ stickers equally among ${_P(b, 'friend')}. How many stickers does each friend get?`,
            (t, b) => `A teacher puts $${t}$ pencils into ${_P(b, 'equal bundle')}. How many pencils are in each bundle?`,
            (t, b) => `$${t}$ chairs are set out in rows of $${b}$. How many rows are there?`,
        ],
        Hard: [
            (t, b) => `$${t}$ books are packed into ${_P(b, 'box', 'boxes')}. How many books per box?`,
            (t, b) => `A $${t}$ km journey is split into ${_P(b, 'equal stage')}. How long is each stage?`,
            (t, b) => `$${t}$ students are divided into ${_P(b, 'equal team')}. How many per team?`,
            (t, b) => `A bakery packs $${t}$ muffins into trays of $${b}$. How many trays are needed?`,
            (t, b, n) => `${n} reads a $${t}$-page book in ${_P(b, 'equal session')}. How many pages is that per session?`,
            (t, b) => `$${t}$ cm of ribbon is cut into ${_P(b, 'equal piece')}. How long is each piece?`,
        ],
    },
};
const wpInt = (rng, op, diff, x, y) => {
    const band = diff === 'Easy' ? 'Easy' : 'Hard';
    return rcFresh(rng, WP_INT[op][band], `wp${op}${band}`)(x, y, pickName(rng));
};



// Tidy maths spans so generated expressions read the way a teacher would write them:
// no leading coefficient of 1 ("1x" → "x", "1\sqrt{5}" → "\sqrt{5}") and no "+ -3" ("x + -3" → "x - 3").
function tidyMath(str) {
    if (!str || str.indexOf('$') === -1) return str;
    return str.replace(/\$([^$]*)\$/g, (_, inner) => '$' + inner
        .replace(/(^|[^0-9A-Za-z.\\_^])1(?=[a-zA-Z](?![a-zA-Z])|\\(?:sqrt|pi|theta)\b)/g, '$1')
        .replace(/\+\s*-\s*(?=\d)/g, '- ')
        .replace(/-\s*-(\d+(?:\.\d+)?)/g, '- (-$1)')
        .replace(/(^|[=+\-]\s*|\s)1(?=\()/g, '$1')
        + '$');
}

// Prose clues end like sentences: "Round $4.7$ to the nearest whole number" → "… number.".
// Left alone: anything that already ends in . ? : ! ) or a quote, and clues that end on a maths
// expression (a full stop right after "$-10 + 8$" would read as part of it).
function endPunct(clue) {
    if (!clue) return clue;
    const lines = clue.split('\n');
    const t = lines[lines.length - 1].trimEnd();
    if (!t.trim()) return clue;
    if (/^\s*\$[^$]*\$\s*$/.test(t)) return clue;
    if (/^\([A-D]\) /.test(t)) return clue;  // multiple-choice option line (genUtils mcq): a full stop would join the option
    // A closing bracket ends a parenthetical aside, not the sentence: "(round to the nearest
    // litre)" still needs its full stop (MCQ option lines are caught above).
    if (/[.?:!"'…]$/.test(t)) return clue;
    if (/\$$/.test(t)) return clue;      // ends on a maths expression: a full stop there reads as part of it
    lines[lines.length - 1] = t + '.';
    return lines.join('\n');
}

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

// Exact decimal string for an integer scaled by 10^dp (e.g. (1388, 2) → "13.88").
// Integer digits only, so no float error. `strip` drops trailing zeros ("3.50" → "3.5").
function scaledDecimal(n, dp, strip = false) {
    const digits = String(Math.abs(n)).padStart(dp + 1, '0');
    let out = dp ? `${digits.slice(0, -dp)}.${digits.slice(-dp)}` : digits;
    if (strip && dp) out = out.replace(/\.?0+$/, '');
    return (n < 0 ? '-' : '') + out;
}



const ALGEBRA_VARS = ['x', 'n', 'm', 'k', 'p', 't'];
function _solveVerbsFor(v) {
    return [
        `Solve:`,
        `Find $${v}$:`,
        `Determine $${v}$:`,
        `Calculate $${v}$:`,
        `Find the value of $${v}$:`,
        `Solve for $${v}$:`,
        `What is $${v}$?`,
    ];
}
// Pairs [dependent, independent] for substitution questions
const SUBST_PAIRS = [['y', 'x'], ['A', 't'], ['P', 'n'], ['C', 'm'], ['V', 'r'], ['h', 't'], ['d', 'n']];
// Data contexts grouped by how they are collected, so the story always fits the data
// ("a nurse measures heart rates", never "a coach records prices").
const DATA_MEASURED = ['heights (cm)', 'temperatures (°C)', 'distances (m)', 'times (s)', 'weights (kg)', 'lengths (cm)', 'speeds (km/h)', 'rainfall (mm)', 'heart rates (bpm)', 'reaction times (ms)', 'water usage (L)'];
const DATA_SCORED = ['scores', 'marks', 'test results', 'quiz results', 'results', 'goals scored', 'points earned'];
const DATA_COUNTED = ['ages', 'shoe sizes', 'step counts', 'hours slept', 'sales figures', 'prices (in dollars)', 'values'];
const DATA_CONTEXTS = [...DATA_MEASURED, ...DATA_SCORED, ...DATA_COUNTED];
const DATA_INTRO = {
    measured: ['A scientist measures', 'A student measures', 'A technician records'],
    scored:   ['A teacher records', 'A coach records', 'A class records'],
    counted:  ['A survey collects', 'Students record', 'A shopkeeper records'],
};
const dataKind = (ctx) => DATA_MEASURED.includes(ctx) ? 'measured' : DATA_SCORED.includes(ctx) ? 'scored' : 'counted';
const dataIntro = (rng, ctx) => rc(rng, DATA_INTRO[dataKind(ctx)]);


// SUB_OPS (selectable sub-operations per topic) lives in ./subOps.js and is
// re-exported here so existing importers keep working.
export { SUB_OPS };

// Helper: check if a sub-op is allowed (null = all allowed)
function _ok(allowedOps, key) { return !allowedOps || allowedOps.includes(key); }

// Helper: filter a types array.
// Returns null when no filter (use original logic),
// or an array (possibly empty) when filter is active.
function _filterTypes(typeMap, allowedOps) {
    if (!allowedOps) return null; // null = use original ri() logic
    const types = [];
    for (const [key, indices] of Object.entries(typeMap)) {
        if (allowedOps.includes(key)) types.push(...indices);
    }
    return types; // may be empty → generator should return null
}

// Helper: pick from filtered types or fall back to ri()
function _pickType(rng, filtered, max) {
    if (Array.isArray(filtered) && filtered.length === 0) return -1; // signals "nothing available"
    return filtered ? rc(rng, filtered) : ri(rng, 0, max);
}

// ============================================================
// INTEGER arithmetic
// ============================================================
// Hard integer forms: missing values, multi-step contexts, error-spotting and
// explain-why items. Easy and Medium keep the direct calculations in genIntegers.
function genIntegersHard(rng, op) {
    if (op === '+') {
        const p = ri(rng, 2, 60), q = ri(rng, 2, 60), r = ri(rng, 2, 40);
        const form = ri(rng, 0, 4);
        if (form === 0) {
            const m = ri(rng, 1, 80), t = m - p;          // -p + box = t, so box = m
            const clue = rc(rng, [
                `The box hides a number. Complete the number sentence: $-${p} + \\square = ${t}$`,
                `Find the hidden number that makes this true: $-${p} + \\square = ${t}$`,
            ]);
            return { clue, answer: String(m), worked: `$${t} - (-${p}) = ${t} + ${p} = ${m}$` };
        }
        if (form === 1) {
            const ans = q - p - r;
            const clue = rc(rng, [
                `The temperature at midnight was $-${p}$°C. It rose ${q}°C by morning, then fell ${r}°C by noon. What was the temperature at noon?`,
                `Maya's bank account is overdrawn: its balance is $-${p}$ dollars. She deposits $${q}$ dollars, then pays a bill of $${r}$ dollars. What is her new balance?`,
            ]);
            return { clue, answer: String(ans), worked: `$-${p} + ${q} - ${r} = ${ans}$` };
        }
        if (form === 2) {
            const ans = q - p;
            return {
                clue: `Sam says $-${p} + ${q} = ${-p - q}$. Explain Sam's mistake, then give the correct answer.`,
                answer: String(ans),
                worked: `Sam treated $+${q}$ as $-${q}$: $-${p} + ${q} = ${ans}$`,
            };
        }
        if (form === 3) {
            let A = q - p;
            let B = ri(rng, 2, 60) - ri(rng, 2, 60);
            if (A === B) { A += 1; B -= 1; }
            const max = Math.max(A, B);
            const Bstr = B < 0 ? `(${B})` : String(B);
            return {
                clue: `Which is larger: $A = -${p} + ${q}$ or $B = ${Bstr}$? Give the value of the larger one.`,
                answer: String(max),
                worked: `Compare $${A}$ and $${B}$: the larger is $${max}$`,
            };
        }
        const ans = q - p - r;
        return {
            clue: `A lift starts on level $-${p}$ (below ground). It goes up ${q} levels, then down ${r} levels. Estimate first, then state the level it stops on.`,
            answer: String(ans),
            worked: `$-${p} + ${q} - ${r} = ${ans}$`,
        };
    }
    if (op === '-') {
        const a = ri(rng, 2, 60), b = ri(rng, 2, 60), c = ri(rng, 2, 40);
        const form = ri(rng, 0, 5);
        if (form === 0) {
            const x = ri(rng, -40, 60), t = x + a;       // x - (-a) = t, so box = x
            return {
                clue: `The box hides a number. Complete the number sentence: $\\square - (-${a}) = ${t}$`,
                answer: String(x),
                worked: `$\\square = ${t} - ${a} = ${x}$`,
            };
        }
        if (form === 1) {
            return {
                clue: `Alex says $${a} - (-${b}) = ${a - b}$. Explain the error, then give the correct answer.`,
                answer: String(a + b),
                worked: `Subtracting a negative adds: $${a} - (-${b}) = ${a} + ${b} = ${a + b}$`,
            };
        }
        if (form === 2) {
            return {
                clue: `At night the temperature was $-${a}$°C. In the afternoon it was $${b}$°C. By how many degrees did it rise?`,
                answer: String(a + b),
                worked: `$${b} - (-${a}) = ${b} + ${a} = ${a + b}$`,
            };
        }
        if (form === 3) {
            const s = ri(rng, 2, 60);
            let e = ri(rng, 2, 60);
            if (e === s) e += 1;
            const from = -s, to = -e;                    // finish minus start
            const ans = to - from;
            return {
                clue: `A submarine moves from depth $${from}$ m to depth $${to}$ m. What is the change in its position (finish minus start)?`,
                answer: String(ans),
                worked: `$${to} - (${from}) = ${to} + ${s} = ${ans}$`,
            };
        }
        if (form === 4) {
            return {
                clue: `Start at $${a}$. Subtract $-${b}$, then subtract $${c}$. What number do you finish on?`,
                answer: String(a + b - c),
                worked: `$${a} - (-${b}) - ${c} = ${a + b} - ${c} = ${a + b - c}$`,
            };
        }
        const d = ri(rng, 2, 60);
        return {
            clue: `What must be subtracted from $${a}$ to give $${d}$?`,
            answer: String(a - d),
            worked: `$x = ${a} - ${d} = ${a - d}$`,
        };
    }
    if (op === '×') {
        const a = ri(rng, 2, 12), b = ri(rng, 2, 12), c = ri(rng, 2, 12);
        const form = ri(rng, 0, 5);
        if (form === 5) {
            return {
                clue: `Find the product $(-${a}) \\times (-${b}) \\times (-${c})$.`,
                answer: String(-a * b * c),
                worked: `$(-${a}) \\times (-${b}) = ${a * b}$, then $${a * b} \\times (-${c}) = ${-a * b * c}$`,
            };
        }
        if (form === 0) {
            return {
                clue: `Sam says $(-${a}) \\times (-${b}) = ${-a * b}$. Explain the sign error, then give the correct answer.`,
                answer: String(a * b),
                worked: `Two negatives make a positive: $(-${a}) \\times (-${b}) = ${a * b}$`,
            };
        }
        if (form === 1) {
            const x = ri(rng, 2, 30);
            return {
                clue: `What number multiplied by $(-${a})$ gives $${-a * x}$?`,
                answer: String(x),
                worked: `$${-a * x} \\div (-${a}) = ${x}$`,
            };
        }
        if (form === 2) {
            return {
                clue: `The temperature drops by ${a}°C every hour for ${b} hours. What is the total change in temperature?`,
                answer: String(-a * b),
                worked: `$-${a} \\times ${b} = ${-a * b}$`,
            };
        }
        if (form === 3) {
            return {
                clue: `Find the product $(-${a}) \\times ${b} \\times (-${c})$.`,
                answer: String(a * b * c),
                worked: `$(-${a}) \\times ${b} = ${-a * b}$, then $${-a * b} \\times (-${c}) = ${a * b * c}$`,
            };
        }
        return {
            clue: `Evaluate $(-${a})^2 \\times (-${b})$.`,
            answer: String(-a * a * b),
            worked: `$(-${a})^2 = ${a * a}$, then $${a * a} \\times (-${b}) = ${-a * a * b}$`,
        };
    }
    if (op === '÷') {
        const a = ri(rng, 2, 12), b = ri(rng, 2, 12), c = ri(rng, 2, 12);
        const form = ri(rng, 0, 4);
        if (form === 0) {
            return {
                clue: `Ben says $${-a * b} \\div (-${b}) = ${-a}$. Is he correct? If not, give the correct answer.`,
                // Multi-part prompt: the bold answer carries the Yes/No AND the corrected value.
                answer: `No, ${a}`,
                answerDisplay: `No, $${a}$`,
                worked: `A negative divided by a negative is positive: $${-a * b} \\div (-${b}) = ${a}$, so Ben is not correct`,
            };
        }
        if (form === 1) {
            return {
                clue: `What number must $${-a * b}$ be divided by to give $${-a}$?`,
                answer: String(b),
                worked: `$${-a * b} \\div (${-a}) = ${b}$`,
            };
        }
        if (form === 2) {
            return {
                clue: `A bank balance changes by $-${a * b}$ dollars over ${b} equal months. What is the change each month?`,
                answer: String(-a),
                worked: `$-${a * b} \\div ${b} = ${-a}$`,
            };
        }
        if (form === 3) {
            return {
                clue: `Find $(-${a * b}) \\div ${b}$, then subtract $${c}$.`,
                answer: String(-a - c),
                worked: `$-${a * b} \\div ${b} = ${-a}$, then $${-a} - ${c} = ${-a - c}$`,
            };
        }
        return {
            clue: `What number divided by $(-${b})$ gives $${a}$?`,
            answer: String(-a * b),
            worked: `$${a} \\times (-${b}) = ${-a * b}$`,
        };
    }
    // bodmas
    const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 9), d = ri(rng, 2, 9), e = ri(rng, 2, 9);
    const form = ri(rng, 0, 5);
    if (form === 5) {
        const c2 = ri(rng, 2, 6), b2 = c2 + ri(rng, 1, 6);
        return {
            clue: `Evaluate $${a} \\times (${b2} - ${c2})^{2} + ${d}$`,
            answer: String(a * (b2 - c2) ** 2 + d),
            worked: `$${a} \\times (${b2} - ${c2})^2 + ${d} = ${a} \\times ${(b2 - c2) ** 2} + ${d} = ${a * (b2 - c2) ** 2 + d}$`,
        };
    }
    if (form === 0) {
        return {
            clue: `Insert one pair of brackets so this is true: $${a} + ${b} \\times ${c} = ${(a + b) * c}$`,
            answer: `(${a} + ${b}) × ${c}`,
            worked: `$(${a} + ${b}) \\times ${c} = ${a + b} \\times ${c} = ${(a + b) * c}$`,
        };
    }
    if (form === 1) {
        return {
            clue: `Sam says $${a} + ${b} \\times ${c} = ${(a + b) * c}$. Explain the error, then give the correct answer.`,
            answer: String(a + b * c),
            worked: `Multiplication first: $${a} + ${b} \\times ${c} = ${a} + ${b * c} = ${a + b * c}$`,
        };
    }
    if (form === 2) {
        const s = ri(rng, 5, 12);
        return {
            clue: `Evaluate $${s}^{2} - ${b} \\times (${c} + ${d})$`,
            answer: String(s * s - b * (c + d)),
            worked: `$${s}^{2} - ${b} \\times (${c} + ${d}) = ${s * s} - ${b * (c + d)} = ${s * s - b * (c + d)}$`,
        };
    }
    if (form === 3) {
        // Adult tickets cost more than child tickets; prices carry a dollar sign.
        const ad = Math.max(a, b) + 6, ch = Math.min(a, b);
        const tot = ad * c + ch * d;
        return {
            clue: `Tickets cost $\\$${ad}$ each for adults and $\\$${ch}$ each for children. What is the total cost for $${c}$ adults and $${d}$ children?`,
            answer: String(tot), answerDisplay: `$\\$${tot}$`,
            worked: `$${ad} \\times ${c} + ${ch} \\times ${d} = ${ad * c} + ${ch * d} = ${tot}$`,
        };
    }
    return {
        clue: `Estimate, then calculate exactly: $${a} \\times ${b} - ${c} \\times ${d} + ${e}$`,
        answer: String(a * b - c * d + e),
        worked: `$${a} \\times ${b} - ${c} \\times ${d} + ${e} = ${a * b} - ${c * d} + ${e} = ${a * b - c * d + e}$`,
    };
}

function genIntegers(rng, diff, allowedOps) {
    const OP_MAP = { '+': 'add', '-': 'subtract', '×': 'multiply', '÷': 'divide', 'bodmas': 'bodmas' };
    let pool = diff === 'Easy' ? ['+', '-', '×', '÷'] : ['+', '-', '×', '÷', 'bodmas'];
    if (allowedOps) pool = pool.filter(op => allowedOps.includes(OP_MAP[op]));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (diff === 'Hard') return genIntegersHard(rng, op);

    if (op === '+') {
        // ~22% chance: missing-number (inverse) variant — □ + b = total
        if (rng() < 0.22) {
            const hi = diff === 'Easy' ? 20 : diff === 'Medium' ? 100 : 500;
            const missing = ri(rng, 1, hi), b = ri(rng, 1, hi);
            const total = missing + b;
            const left = rng() < 0.5;
            const expr = left ? `\\square + ${b} = ${total}` : `${b} + \\square = ${total}`;
            const clue = rc(rng, [
                `Find the missing number: $${expr}$`,
                `What number goes in the box? $${expr}$`,
                `Solve for the missing value: $${expr}$`,
            ]);
            return { clue, answer: String(missing), worked: `$${total} - ${b} = ${missing}$` };
        }
        // Medium/Hard: 40% chance of a negative-integer variant
        if (diff !== 'Easy' && rng() < 0.4) {
            const lim = diff === 'Medium' ? 40 : 150;
            const a = ri(rng, 2, lim), b = ri(rng, 2, lim);
            const negA = rng() < 0.5;
            const [aa, bb] = negA ? [-a, b] : [a, -b];
            const expr = negA ? `${aa} + ${bb}` : `${aa} + (${bb})`;
            const clue = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${expr}$`,
                `What is $${expr}$?`,
                `Find the value of $${expr}$`,
            ]);
            return { clue, answer: String(aa + bb), worked: `$${expr} = ${aa + bb}$` };
        }
        // Easy: 25% chance of simple negative-integer addition (e.g. −3 + 7, 5 + (−2))
        if (diff === 'Easy' && rng() < 0.25) {
            const a = ri(rng, 1, 12), b = ri(rng, 1, 12);
            const negA = rng() < 0.5;
            const [aa, bb] = negA ? [-a, b] : [a, -b];
            const expr = negA ? `${aa} + ${bb}` : `${aa} + (${bb})`;
            const clue = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${expr}$`,
                `What is $${expr}$?`,
                `Find the value of $${expr}$`,
            ]);
            return { clue, answer: String(aa + bb), worked: `$${expr} = ${aa + bb}$` };
        }
        const max = diff === 'Easy' ? 50 : diff === 'Medium' ? 500 : 9999;
        const a = ri(rng, 1, max), b = ri(rng, 1, max);
        // 25-30% chance of a real-world context
        const wpChance = diff === 'Easy' ? 0.3 : 0.25;
        if (rng() < wpChance) {
            const clue = wpInt(rng, '+', diff, a, b);
            return { clue, answer: String(a + b), ...moneyAnswer(clue, a + b, { whole: true }), worked: `$${a} + ${b} = ${a + b}$` };
        }
        const clue = rc(rng, [
            `${rc(rng, CALC_VERBS)} $${a} + ${b}$`,
            `Find the *sum* of $${a}$ and $${b}$`,
            `What is the total of $${a}$ and $${b}$?`,
            `Add $${a}$ to $${b}$`,
            `${rc(rng, CALC_VERBS)} $${a} + ${b}$`,
        ]);
        return { clue, answer: String(a + b), worked: `$${a} + ${b} = ${a + b}$` };
    }
    if (op === '-') {
        // ~22% chance: missing-number (inverse) variant — a − □ = result
        if (rng() < 0.22) {
            const hi = diff === 'Easy' ? 20 : diff === 'Medium' ? 100 : 500;
            const missing = ri(rng, 1, hi);
            const result = ri(rng, 1, hi);
            const a = missing + result;            // a − missing = result
            const expr = rng() < 0.5
                ? `${a} - \\square = ${result}`     // missing subtrahend
                : `\\square - ${missing} = ${result}`; // missing minuend → answer a
            const isMinuend = expr.startsWith('\\square');
            const ans = isMinuend ? (missing + result) : missing;
            const clue = rc(rng, [
                `Find the missing number: $${expr}$`,
                `What number goes in the box? $${expr}$`,
                `Solve for the missing value: $${expr}$`,
            ]);
            const workedExpr = isMinuend ? `$${result} + ${missing} = ${ans}$` : `$${a} - ${result} = ${ans}$`;
            return { clue, answer: String(ans), worked: workedExpr };
        }
        // Medium/Hard: 40% chance of a negative-integer variant
        if (diff !== 'Easy' && rng() < 0.4) {
            const lim = diff === 'Medium' ? 40 : 150;
            const a = ri(rng, 2, lim), b = ri(rng, 2, lim);
            const form = ri(rng, 0, 1);
            if (form === 0) {
                // subtracting a negative: a − (−b) = a + b
                const clue = rc(rng, [
                    `${rc(rng, CALC_VERBS)} $${a} - (-${b})$`,
                    `What is $${a} - (-${b})$?`,
                    `Subtract $-${b}$ from $${a}$`,
                ]);
                return { clue, answer: String(a + b), worked: `$${a} - (-${b}) = ${a} + ${b} = ${a + b}$` };
            }
            // negative − positive: −a − b
            const clue = rc(rng, [
                `${rc(rng, CALC_VERBS)} $-${a} - ${b}$`,
                `What is $-${a} - ${b}$?`,
                `Find $-${a} - ${b}$`,
            ]);
            return { clue, answer: String(-a - b), worked: `$-${a} - ${b} = ${-a - b}$` };
        }
        // Easy: 20% chance of crossing zero (answer is negative) — introduces negatives gently
        if (diff === 'Easy' && rng() < 0.2) {
            const a2 = ri(rng, 1, 9), b2 = ri(rng, a2 + 1, a2 + 10);
            const clue = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a2} - ${b2}$`,
                `What is $${a2} - ${b2}$?`,
                `Subtract $${b2}$ from $${a2}$`,
            ]);
            return { clue, answer: String(a2 - b2), worked: `$${a2} - ${b2} = ${a2 - b2}$` };
        }
        // Easy also gets 3-digit take-aways (never crossing zero), so the Easy
        // pool carries the 3-digit subtraction that Medium has (review 5.1).
        if (diff === 'Easy' && rng() < 0.6) {
            const a3 = ri(rng, 100, 300), b3 = ri(rng, 10, 99);
            const clue = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a3} - ${b3}$`,
                `What is $${a3} - ${b3}$?`,
                `Subtract $${b3}$ from $${a3}$`,
            ]);
            return { clue, answer: String(a3 - b3), worked: `$${a3} - ${b3} = ${a3 - b3}$` };
        }
        const max = diff === 'Easy' ? 50 : diff === 'Medium' ? 500 : 9999;
        const a = ri(rng, 1, max), b = ri(rng, 1, a);
        if (rng() < 0.25) {
            const clue = wpInt(rng, '-', diff, a, b);
            return { clue, answer: String(a - b), ...moneyAnswer(clue, a - b, { whole: true }), worked: `$${a} - ${b} = ${a - b}$` };
        }
        const clue = rc(rng, [
            `${rc(rng, CALC_VERBS)} $${a} - ${b}$`,
            `Find the *difference* between $${a}$ and $${b}$`,
            `Subtract $${b}$ from $${a}$`,
            `What is $${a}$ minus $${b}$?`,
            `${rc(rng, CALC_VERBS)} $${a} - ${b}$`,
        ]);
        return { clue, answer: String(a - b), worked: `$${a} - ${b} = ${a - b}$` };
    }
    if (op === '×') {
        const [lo, hi] = diff === 'Easy' ? [2, 12] : diff === 'Medium' ? [3, 30] : [12, 60];
        // ~20% chance: square a single number instead of a × b (Medium/Hard only)
        if (diff !== 'Easy' && rng() < 0.20) {
            const base = diff === 'Medium' ? ri(rng, 4, 18) : ri(rng, 12, 35);
            const verb = rc(rng, CALC_VERBS);
            return { clue: `${verb}\n$${base}^2$`, answer: String(base * base), worked: `$${base}^2 = ${base} \\times ${base} = ${base * base}$` };
        }
        const a = ri(rng, lo, hi), b = ri(rng, lo, hi);
        // Easy: 25% word problem
        if (diff === 'Easy' && rng() < 0.25) {
            return { clue: wpInt(rng, '×', diff, a, b), answer: String(a * b), worked: `$${a} \\times ${b} = ${a * b}$` };
        }
        // Medium/Hard: 20% word problem
        if (diff !== 'Easy' && rng() < 0.2) {
            return { clue: wpInt(rng, '×', diff, a, b), answer: String(a * b), worked: `$${a} \\times ${b} = ${a * b}$` };
        }
        // Medium/Hard: 40% chance of negative operand(s)
        if (diff !== 'Easy' && rng() < 0.4) {
            const negForm = diff === 'Hard' ? ri(rng, 0, 2) : ri(rng, 0, 1);
            if (negForm === 0) {
                const clue = rc(rng, [
                    `${rc(rng, MULT_VERBS)} $(-${a}) \\times ${b}$`,
                    `Multiply $-${a}$ by $${b}$`,
                    `What is $(-${a}) \\times ${b}$?`,
                ]);
                return { clue, answer: String(-a * b), worked: `$(-${a}) \\times ${b} = ${-a * b}$` };
            }
            if (negForm === 1) {
                const clue = rc(rng, [
                    `${rc(rng, MULT_VERBS)} $${a} \\times (-${b})$`,
                    `Multiply $${a}$ by $-${b}$`,
                    `What is $${a} \\times (-${b})$?`,
                ]);
                return { clue, answer: String(-a * b), worked: `$${a} \\times (-${b}) = ${-a * b}$` };
            }
            // Hard only: negative × negative
            const clue = rc(rng, [
                `${rc(rng, MULT_VERBS)} $(-${a}) \\times (-${b})$`,
                `What is $(-${a}) \\times (-${b})$?`,
            ]);
            return { clue, answer: String(a * b), worked: `$(-${a}) \\times (-${b}) = ${a * b}$` };
        }
        // Easy: 20% chance of negative × positive (e.g. (−3) × 4)
        if (diff === 'Easy' && rng() < 0.2) {
            const clue = rc(rng, [
                `${rc(rng, MULT_VERBS)} $(-${a}) \\times ${b}$`,
                `Multiply $-${a}$ by $${b}$`,
                `What is $(-${a}) \\times ${b}$?`,
            ]);
            return { clue, answer: String(-a * b), worked: `$(-${a}) \\times ${b} = ${-a * b}$` };
        }
        const clue = rc(rng, [
            `${rc(rng, MULT_VERBS)} $${a} \\times ${b}$`,
            `Multiply $${a}$ by $${b}$`,
            `What is $${a}$ multiplied by $${b}$?`,
            `Find the *product* of $${a}$ and $${b}$`,
        ]);
        return { clue, answer: String(a * b), worked: `$${a} \\times ${b} = ${a * b}$` };
    }
    if (op === '÷') {
        const [lo, hi] = diff === 'Easy' ? [2, 12] : diff === 'Medium' ? [3, 25] : [8, 50];
        const b = ri(rng, lo, hi), ans = ri(rng, lo, hi);
        // Easy: directed-number division with exact integer quotients (−24 ÷ 6, 36 ÷ (−4), −36 ÷ (−4)).
        if (diff === 'Easy' && rng() < 0.5) {
            const d = ri(rng, 2, 9) * (rng() < 0.5 ? -1 : 1);     // divisor
            const q = ri(rng, 2, 12) * (rng() < 0.5 ? -1 : 1);    // quotient
            const n = q * d;                                       // dividend, so n ÷ d = q exactly
            const nStr = String(n);
            const dStr = d < 0 ? `(${d})` : String(d);
            // Negative dividend shared by a positive divisor: a change spread evenly over equal parts.
            if (n < 0 && d > 0 && rng() < 0.4) {
                const clue = rc(rng, [
                    `A submarine's depth changes by $${nStr}$ m in $${d}$ equal steps. What is the change in each step?`,
                    `The temperature changes by a total of $${nStr}$°C over $${d}$ equal hours. How much does it change each hour?`,
                    `A tank's water level changes by $${nStr}$ cm over $${d}$ equal hours. What is the change each hour?`,
                ]);
                return { clue, answer: String(q), worked: `$${nStr} \\div ${d} = ${q}$` };
            }
            const clue = rc(rng, [
                `${rc(rng, DIV_VERBS)} $${nStr} \\div ${dStr}$`,
                `Divide $${nStr}$ by $${dStr}$`,
                `What is $${nStr} \\div ${dStr}$?`,
                `Find the quotient of $${nStr}$ and $${d}$`,
            ]);
            return { clue, answer: String(q), worked: `$${nStr} \\div ${dStr} = ${q}$` };
        }
        // Easy: 25% word problem
        if (diff === 'Easy' && rng() < 0.25) {
            const total = b * ans;
            return { clue: wpInt(rng, '÷', diff, total, b), answer: String(ans), worked: `$${b * ans} \\div ${b} = ${ans}$` };
        }
        // Medium/Hard: 20% word problem
        if (diff !== 'Easy' && rng() < 0.2) {
            const total = b * ans;
            return { clue: wpInt(rng, '÷', diff, total, b), answer: String(ans), worked: `$${total} \\div ${b} = ${ans}$` };
        }
        // Medium/Hard: 40% chance of negative dividend
        if (diff !== 'Easy' && rng() < 0.4) {
            const dividend = -(b * ans);
            const clue = rc(rng, [
                `${rc(rng, DIV_VERBS)} $${dividend} \\div ${b}$`,
                `Divide $${dividend}$ by $${b}$`,
                `What is $${dividend}$ divided by $${b}$?`,
            ]);
            return { clue, answer: String(-ans), worked: `$${dividend} \\div ${b} = ${-ans}$` };
        }
        const clue = rc(rng, [
            `${rc(rng, DIV_VERBS)} $${b * ans} \\div ${b}$`,
            `Divide $${b * ans}$ by $${b}$`,
            `What is $${b * ans}$ divided by $${b}$?`,
            `Find the *quotient* of $${b * ans}$ and $${b}$`,
        ]);
        return { clue, answer: String(ans), worked: `$${b * ans} \\div ${b} = ${ans}$` };
    }
    if (op === 'bodmas') {
        const verb = rc(rng, BODMAS_VERBS);
        if (diff === 'Medium') {
            // Medium: forms 0–5 (mixed ops and brackets, no exponents)
            const form = ri(rng, 0, 5);
            if (form === 0) {
                const a = ri(rng, 2, 15), b = ri(rng, 2, 9), c = ri(rng, 2, 8);
                return { clue: `${verb}\n$${a} + ${b} \\times ${c}$`, answer: String(a + b * c), worked: `$${a} + ${b} \\times ${c} = ${a} + ${b * c} = ${a + b * c}$` };
            }
            if (form === 1) {
                const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 8);
                return { clue: `${verb}\n$(${a} + ${b}) \\times ${c}$`, answer: String((a + b) * c), worked: `$(${a} + ${b}) \\times ${c} = ${a + b} \\times ${c} = ${(a + b) * c}$` };
            }
            if (form === 2) {
                const a = ri(rng, 2, 9), b = ri(rng, 2, 8), c = ri(rng, 2, 9), d = ri(rng, 2, 6);
                return { clue: `${verb}\n$${a} \\times ${b} + ${c} \\times ${d}$`, answer: String(a * b + c * d), worked: `$${a} \\times ${b} + ${c} \\times ${d} = ${a * b} + ${c * d} = ${a * b + c * d}$` };
            }
            if (form === 3) {
                const b = ri(rng, 2, 12), c = ri(rng, 3, 10);
                const a = ri(rng, b + 1, b + 15);
                return { clue: `${verb}\n$(${a} - ${b}) \\times ${c}$`, answer: String((a - b) * c), worked: `$(${a} - ${b}) \\times ${c} = ${a - b} \\times ${c} = ${(a - b) * c}$` };
            }
            if (form === 4) {
                const a = ri(rng, 3, 20), b = ri(rng, 2, 10), c = ri(rng, 2, 8);
                return { clue: `${verb}\n$${a} - ${b} \\times ${c}$`, answer: String(a - b * c), worked: `$${a} - ${b} \\times ${c} = ${a} - ${b * c} = ${a - b * c}$` };
            }
            // form 5: division with addition/subtraction
            const a = ri(rng, 2, 8), b = ri(rng, 2, 8);
            const c = a * b;
            const d = ri(rng, 2, 15);
            return { clue: `${verb}\n$${c} \\div ${a} + ${d}$`, answer: String(b + d), worked: `$${c} \\div ${a} + ${d} = ${b} + ${d} = ${b + d}$` };
        }
    }
}

// ============================================================
// DECIMALS
// ============================================================
function genDecimals(rng, diff, allowedOps, _depth = 0) {
    if (_depth > 20) return null;
    // type → sub-op mapping per difficulty
    const maps = {
        Easy:   { 'add-subtract': [0, 3], 'multiply-divide': [1, 2] },
        Medium: { 'add-subtract': [0, 1, 3], 'multiply-divide': [2, 4] },
        Hard:   { 'multiply-divide': [1, 3, 4], 'add-subtract': [0, 2] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 3 : 4);
    if (type === -1) return null;

    if (diff === 'Easy') {
        if (type === 0) {
            const twoDigit = rng() < 0.4;
            const a = twoDigit ? ri(rng, 11, 99) / 10 : ri(rng, 1, 9) / 10;
            const b = twoDigit ? ri(rng, 11, 99) / 10 : ri(rng, 1, 9) / 10;
            const ans = round(a + b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `Sarah runs $${a}$ km on Monday and $${b}$ km on Tuesday. How far did she run in total?`,
                    `A jug holds $${a}$ L of water. $${b}$ L more is added. How much water is in the jug?`,
                    `Tom spends $\\$${money(a)}$ on a snack and $\\$${money(b)}$ on a drink. How much did he spend altogether?`,
                    `A plant is $${a}$ m tall and grows another $${b}$ m. What is its new height?`,
                    `Mia walks $${a}$ km, then $${b}$ km more. How far has she walked in total?`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans), worked: `$${a} + ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} + ${b}$`,
                `Add $${a}$ to $${b}$`,
                `Find the sum of $${a}$ and $${b}$`,
                `What is $${a} + ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} + ${b} = ${ans}$` };
        }
        // type 3: decimal subtraction
        if (type === 3) {
            const twoDigit3 = rng() < 0.4;
            const a = twoDigit3 ? ri(rng, 30, 99) / 10 : ri(rng, 3, 9) / 10;
            const b = twoDigit3 ? ri(rng, 10, Math.round(a * 10) - 1) / 10 : ri(rng, 1, Math.round(a * 10) - 1) / 10;
            const bR = round(b, 1);
            const ans = round(a - b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A bottle holds $${a}$ L of juice. $${bR}$ L is poured out. How much remains?`,
                    `A ribbon is $${a}$ m long. A piece of $${bR}$ m is cut off. What length is left?`,
                    `Sam has $\\$${money(a)}$ and spends $\\$${money(bR)}$. How much money is left?`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans), worked: `$${a} - ${bR} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} - ${bR}$`,
                `Subtract $${bR}$ from $${a}$`,
                `Find the difference between $${a}$ and $${bR}$`,
                `What is $${a} - ${bR}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} - ${bR} = ${ans}$` };
        }
        if (type === 1) {
            const a = ri(rng, 1, 9) / 10, b = ri(rng, 2, 9);
            const ans = round(a * b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A bottle holds $${a}$ L. How much do $${b}$ bottles hold?`,
                    `One ribbon is $${a}$ m long. What is the total length of $${b}$ ribbons?`,
                    `A snack costs $\\$${money(a)}$. Find the cost of $${b}$ snacks.`,
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans), worked: `$${a} \\times ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} \\times ${b}$`,
                `Multiply $${a}$ by $${b}$`,
                `Find the product of $${a}$ and $${b}$`,
                `What is $${a} \\times ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} \\times ${b} = ${ans}$` };
        }
        // type 2: simple division (whole ÷ integer → 1-dp result)
        const b2 = ri(rng, 2, 9);
        const ans2 = ri(rng, 1, 9) / 10;
        const dividend = round(b2 * ans2, 2);
        const ph2 = rc(rng, [
            `${rc(rng, DIV_VERBS)} $${dividend} \\div ${b2}$`,
            `Divide $${dividend}$ by $${b2}$`,
            `What is $${dividend}$ divided by $${b2}$?`,
            `Find the *quotient* of $${dividend}$ and $${b2}$`,
        ]);
        return { clue: ph2, answer: String(ans2), worked: `$${dividend} \\div ${b2} = ${ans2}$` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            // two-decimal-place addition (a genuine step up from one-dp Easy)
            const a = ri(rng, 105, 999) / 100, b = ri(rng, 105, 999) / 100;
            const ans = round(a + b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A recipe needs $${a}$ kg of flour and $${b}$ kg of sugar. What is the total mass of ingredients?`,
                    `On Monday a shop sold $${a}$ kg of cheese and on Tuesday $${b}$ kg. Find the total sales.`,
                    `Two lengths of timber measure $${a}$ m and $${b}$ m. What is their combined length?`,
                ]);
                return { clue: ctx, answer: String(ans), worked: `$${a} + ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} + ${b}$`,
                `Add $${a}$ to $${b}$`,
                `Find the sum of $${a}$ and $${b}$`,
                `What is $${a} + ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} + ${b} = ${ans}$` };
        }
        if (type === 1) {
            // two-decimal-place subtraction
            const a = ri(rng, 205, 999) / 100, b = ri(rng, 105, Math.floor(a * 100) - 5) / 100;
            const ans = round(a - b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A water tank holds $${a}$ L. $${b}$ L is used. How much remains?`,
                    `A plank is $${a}$ m long. A piece of $${b}$ m is cut off. What length is left?`,
                    `A bag weighs $${a}$ kg. After removing $${b}$ kg of contents, what is the new mass?`,
                ]);
                return { clue: ctx, answer: String(ans), worked: `$${a} - ${b} = ${ans}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} - ${b}$`,
                `Subtract $${b}$ from $${a}$`,
                `Find the difference of $${a}$ and $${b}$`,
                `What is $${a} - ${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} - ${b} = ${ans}$` };
        }
        if (type === 2) {
            // two-decimal-place number × small integer (exact, harder than 1dp×1dp)
            const a = ri(rng, 105, 999) / 100, b = ri(rng, 3, 12);
            const ansM = round(a * b, 2);
            if (rng() < 0.25) {
                const ctx = rc(rng, [
                    `A piece of fabric costs $\\$${money(a)}$ per metre. Find the cost of $${b}$ metres.`,
                    `Each bag weighs $${a}$ kg. What is the total mass of $${b}$ bags?`,
                    `A car uses $${a}$ L of fuel per trip. How much fuel is used in $${b}$ trips?`,
                ]);
                return { clue: ctx, answer: String(ansM), ...moneyAnswer(ctx, ansM), worked: `$${a} \\times ${b} = ${ansM}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, CALC_VERBS)} $${a} \\times ${b}$`,
                `Multiply $${a}$ by $${b}$`,
                `Find the product of $${a}$ and $${b}$`,
                `What is $${a} \\times ${b}$?`,
            ]);
            return { clue: ph, answer: String(ansM), worked: `$${a} \\times ${b} = ${ansM}$` };
        }
        if (type === 4) {
            // Medium division with exact terminating answers, built from scaled integers.
            if (rng() < 0.6) {
                // decimal ÷ whole number: a 2 d.p. quotient A/100 times b gives a 2 d.p. dividend.
                const A = ri(rng, 105, 999), b = ri(rng, 2, 9);
                const dvStr = scaledDecimal(A * b, 2);     // e.g. 13.88
                const ansStr = scaledDecimal(A, 2, true);  // e.g. 3.47 (or 3.5)
                if (rng() < 0.3) {
                    const ctx = rc(rng, [
                        `A rope of $${dvStr}$ m is cut into $${b}$ equal pieces. How long is each piece?`,
                        `$${b}$ friends share $\\$${money(A * b / 100)}$ equally. How much does each friend receive?`,
                        `A jug holds $${dvStr}$ L and is poured equally into $${b}$ bottles. How much goes in each bottle?`,
                    ]);
                    return { clue: ctx, answer: ansStr, ...moneyAnswer(ctx, A / 100), worked: `$${dvStr} \\div ${b} = ${ansStr}$` };
                }
                const ph = rc(rng, [
                    `${rc(rng, DIV_VERBS)} $${dvStr} \\div ${b}$`,
                    `Divide $${dvStr}$ by $${b}$`,
                    `What is $${dvStr} \\div ${b}$?`,
                    `Find the quotient of $${dvStr}$ and $${b}$`,
                ]);
                return { clue: ph, answer: ansStr, worked: `$${dvStr} \\div ${b} = ${ansStr}$` };
            }
            // decimal ÷ 0.1 … 0.9 or 0.01: the dividend is q × divisor, so the quotient q is a whole number.
            const DIVISORS = [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [1, 2]];
            const [dn, ddp] = rc(rng, DIVISORS);     // divisor = dn / 10^ddp
            const q = ri(rng, 2, 40);
            const dvStr = scaledDecimal(q * dn, ddp);  // e.g. 4.8, 0.37
            const dStr = scaledDecimal(dn, ddp);       // e.g. 0.4, 0.01
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `How many pieces of $${dStr}$ m can be cut from a $${dvStr}$ m rope?`,
                    `A rope of $${dvStr}$ m is cut into pieces of $${dStr}$ m. How many pieces are there?`,
                    `How many $${dStr}$ L portions can be filled from $${dvStr}$ L of juice?`,
                ]);
                return { clue: ctx, answer: String(q), worked: `$${dvStr} \\div ${dStr} = ${q}$` };
            }
            const ph = rc(rng, [
                `${rc(rng, DIV_VERBS)} $${dvStr} \\div ${dStr}$`,
                `Divide $${dvStr}$ by $${dStr}$`,
                `What is $${dvStr} \\div ${dStr}$?`,
                `Find the quotient of $${dvStr}$ and $${dStr}$`,
            ]);
            return { clue: ph, answer: String(q), worked: `$${dvStr} \\div ${dStr} = ${q}$` };
        }
        // type 3: money-context addition
        const dollars1 = ri(rng, 1, 49);
        const cents1   = rc(rng, [25, 50, 75, 0]);
        const dollars2 = ri(rng, 1, 49);
        const cents2   = rc(rng, [25, 50, 75, 0]);
        const p1 = dollars1 + cents1 / 100;
        const p2 = dollars2 + cents2 / 100;
        const total = round(p1 + p2, 2);
        const ph3 = rc(rng, [
            `A shopper buys items costing $\\$${fixedHU(p1, 2)}$ and $\\$${fixedHU(p2, 2)}$. Find the *total*.`,
            `Add $\\$${fixedHU(p1, 2)}$ and $\\$${fixedHU(p2, 2)}$`,
            `What is the total cost of items priced $\\$${fixedHU(p1, 2)}$ and $\\$${fixedHU(p2, 2)}$?`,
        ]);
        return { clue: ph3, answer: String(total), answerDisplay: `$${fixedHU(total, 2)}`, worked: `$${fixedHU(p1, 2)} + ${fixedHU(p2, 2)} = ${fixedHU(total, 2)}$` };
    }
    // Hard
    if (type === 0) {
        // three-number two-decimal-place addition (single span → harder mental arithmetic)
        const a = ri(rng, 105, 999) / 100, b = ri(rng, 105, 999) / 100, c = ri(rng, 105, 999) / 100;
        const ans = round(a + b + c, 2);
        if (rng() < 0.25) {
            const ctx = rc(rng, [
                `Three parcels weigh $${a}$ kg, $${b}$ kg and $${c}$ kg. Find the total mass.`,
                `A painter buys $${a}$ L, $${b}$ L and $${c}$ L of paint. How much paint in total?`,
                `Three runners complete times of $${a}$ s, $${b}$ s and $${c}$ s. Find the combined time.`,
            ]);
            return { clue: ctx, answer: String(ans), worked: `$${a} + ${b} + ${c} = ${ans}$` };
        }
        const ph = rc(rng, [
            `${rc(rng, CALC_VERBS)} $${a} + ${b} + ${c}$`,
            `Find the sum of $${a}$, $${b}$ and $${c}$`,
            `What is $${a} + ${b} + ${c}$?`,
        ]);
        return { clue: ph, answer: String(ans), worked: `$${a} + ${b} + ${c} = ${ans}$` };
    }
    if (type === 1) {
        // division giving a non-terminating quotient — round to 2 decimal places
        const a = ri(rng, 25, 99) / 10, b = ri(rng, 12, 39) / 10;
        const ans = round(a / b, 2);
        if (rng() < 0.25) {
            const ctx = rc(rng, [
                `A $${a}$ m length of wire is divided into $${b}$ m sections. How many sections? Round to {{constraint:2 d.p.}}`,
                `$${a}$ kg of flour is shared among $${b}$ recipes. How much per recipe? Round to {{constraint:2 d.p.}}`,
                `A journey of $${a}$ km takes $${b}$ hours. Find the speed in km/h, correct to {{constraint:2 d.p.}}`,
            ]);
            return { clue: ctx, answer: String(ans), worked: `$${a} \\div ${b} = ${ans}$` };
        }
        const ph = rc(rng, [
            `Calculate $${a} \\div ${b}$, giving your answer to {{constraint:2 decimal places}}.`,
            `Divide $${a}$ by $${b}$ and round the answer to {{constraint:2 decimal places}}.`,
            `Find $${a} \\div ${b}$ correct to {{constraint:2 decimal places}}.`,
        ]);
        return { clue: ph, answer: String(ans), worked: `$${a} \\div ${b} = ${ans}$` };
    }
    if (type === 2) {
        // Hard decimal subtraction: a missing addend, how much more, or Sam's error to explain.
        const a = ri(rng, 101, 999) / 100, b = ri(rng, 100, Math.floor(a * 100) - 1) / 100;
        const diffH2 = round(a - b, 2);
        const k2 = rng();
        if (k2 < 0.3) {
            const sumH2 = round(a + b, 2);
            return { clue: `The box hides a decimal. Find it: $${a} + \\square = ${sumH2}$`, answer: String(b),
                worked: `$${sumH2} - ${a} = ${b}$` };
        }
        if (k2 < 0.65) {
            const ctx = rc(rng, [
                `How much more is $${a}$ kg than $${b}$ kg?`,
                `A rope is $${a}$ m long and a second rope is $${b}$ m. By how many metres is the first rope longer?`,
            ]);
            return { clue: ctx, answer: String(diffH2), worked: `$${a} - ${b} = ${diffH2}$` };
        }
        const wrongH2 = round(diffH2 + 0.1, 2);
        return {
            clue: `Sam says $${a} - ${b} = ${wrongH2}$. Explain his error, then give the correct answer.`,
            answer: String(diffH2),
            worked: `Sam's answer is $0.1$ too large: $${a} - ${b} = ${diffH2}$`,
        };
    }
    if (type === 4) {
        // two-decimal-place number × small integer (exact, larger operands)
        const a = ri(rng, 105, 999) / 100, b = ri(rng, 4, 15);
        const ansH4 = round(a * b, 2);
        if (rng() < 0.25) {
            const ctx = rc(rng, [
                `A plumber charges $\\$${money(a)}$ per minute. Find the cost for $${b}$ minutes of work.`,
                `Each tile is $${a}$ m wide. What is the total width of $${b}$ tiles?`,
                `A jogger runs $${a}$ km each lap. How far in $${b}$ laps?`,
            ]);
            return { clue: ctx, answer: String(ansH4), ...moneyAnswer(ctx, ansH4), worked: `$${a} \\times ${b} = ${ansH4}$` };
        }
        const ph = rc(rng, [
            `${rc(rng, CALC_VERBS)} $${a} \\times ${b}$`,
            `Multiply $${a}$ by $${b}$`,
            `Find the product of $${a}$ and $${b}$`,
            `What is $${a} \\times ${b}$?`,
        ]);
        return { clue: ph, answer: String(ansH4), worked: `$${a} \\times ${b} = ${ansH4}$` };
    }
    // type 3: measurement-cost multiply — ensure len has a decimal part
    const lenTenths = ri(rng, 11, 99);
    if (lenTenths % 10 === 0) return genDecimals(rng, diff, allowedOps, _depth + 1);
    const len = lenTenths / 10;
    const rate = ri(rng, 2, 15);
    const cost3 = round(len * rate, 2);
    const { unit: unit3, item: item3 } = rc(rng, [
        { unit: 'metre', item: 'fabric' },
        { unit: 'kilogram', item: 'fruit' },
        { unit: 'litre', item: 'paint' },
    ]);
    const ph3h = rc(rng, [
        `$${len}$ ${unit3}s of ${item3} cost $\\$${rate}$ per ${unit3}. Find the *total cost*.`,
        `Calculate the cost of $${len}$ ${unit3}s of ${item3} at $\\$${rate}$ per ${unit3}.`,
        `Find the *total cost* of $${len}$ ${unit3}s of ${item3} at $\\$${rate}$ per ${unit3}.`,
    ]);
    return { clue: ph3h, answer: String(cost3), answerDisplay: `$${money(cost3)}`, worked: `$${len} \\times ${rate} = ${cost3}$` };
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
            answerDisplay: `$${fixedHU(mant, 2)} \\times 10^{${e3}}$`,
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
            answerDisplay: `$${fixedHU(mant, 2)} \\times 10^{${e}}$`,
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
        answerDisplay: `$${fixedHU(mant, 2)} \\times 10^{${e}}$`,
        worked: `Time: $(${dist}) \\div (${speed}) \\Rightarrow ${fixedHU(mant, 2)} \\times 10^{${e}}$ s`,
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
    ]);
    return { clue: `${sciStem}\n$${bracket(m1, e1)} ${op} ${bracket(m2, e2)}$`,
        answer: `${mStr}e${e}`, answerDisplay: `$${mStr} \\times 10^{${e}}$`,
        worked: `Mantissas: $${m1} ${op} ${m2}$; powers: $10^{${e1}} ${op} 10^{${e2}}$ $\\Rightarrow ${mStr} \\times 10^{${e}}$` };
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
            `A ${noun} is measured as $${measured}\\text{ ${u}}$ to the ${label}. State the *absolute error* of this measurement.`,
            `A ${noun} is recorded as $${measured}\\text{ ${u}}$ to the ${label}. Find the *absolute error*.`,
            `A ${noun} is given as $${measured}\\text{ ${u}}$ to the ${label}. What is the *absolute error* of this measurement?`,
        ]);
        return { clue: phAbs,
            answer: String(absErr), answerDisplay: `$${absErr}\\text{ ${u}}$`,
            worked: `Absolute error $= \\tfrac{1}{2} \\times ${unit} = ${absErr}\\text{ ${u}}$` };
    }
    if (diff !== 'Hard') {
        // upper / lower limits
        const lower = round(measured - absErr, 3);
        return { clue: `A ${noun} is recorded as $${measured}\\text{ ${u}}$ to the ${label}. State the *lower limit* of the true ${noun}.`,
            answer: String(lower), answerDisplay: `$${lower}\\text{ ${u}}$`,
            worked: `Lower limit $= ${measured} - ${absErr} = ${lower}\\text{ ${u}}$` };
    }
    // Hard: percentage error
    const pct = round(absErr / measured * 100, 2);
    const phPct = rc(rng, [
        `A ${noun} is measured as $${measured}\\text{ ${u}}$ to the ${label}. Calculate the *percentage error*, to 2 d.p.`,
        `A ${noun} is measured as $${measured}\\text{ ${u}}$ to the ${label}. Find the *percentage error*, correct to 2 d.p.`,
        `A ${noun} is recorded as $${measured}\\text{ ${u}}$ to the ${label}. Work out the *percentage error* to 2 d.p.`,
        `A ${noun} is given as $${measured}\\text{ ${u}}$ to the ${label}. Determine the *percentage error*, to 2 decimal places.`,
    ]);
    return { clue: phPct,
        answer: String(pct), answerDisplay: `$${pct}\\%$`,
        worked: `$\\frac{${absErr}}{${measured}} \\times 100 = ${pct}\\%$` };
}

function genRounding(rng, diff, allowedOps) {
    // Stage-5 magnitude sub-ops dispatched ahead of the rounding type-maps.
    const S5 = ['sci-notation', 'measurement-error'];
    const s5Active = S5.filter(k => allowedOps && allowedOps.includes(k));
    const s4Active = ['nearest', 'decimal-places', 'sig-figs'].filter(k => !allowedOps || allowedOps.includes(k));
    if (s5Active.length > 0 && (!s4Active.length || rng() < 0.5)) {
        const op = rc(rng, s5Active);
        return op === 'sci-notation' ? _genSciNotation(rng, diff) : _genMeasurementError(rng, diff);
    }
    const maps = {
        Easy:   { 'nearest': [0, 1, 2], 'decimal-places': [3], 'sig-figs': [4] },
        Medium: { 'nearest': [0, 3, 4, 5], 'decimal-places': [1, 2], 'sig-figs': [6] },
        Hard:   { 'nearest': [0, 4, 5], 'decimal-places': [1], 'sig-figs': [2, 3] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 4 : diff === 'Medium' ? 6 : 5);
    if (type === -1) return null;

    if (diff === 'Easy') {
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
                ]);
                return { clue: ctx, answer: String(ans), worked: wk0 };
            }
            const ph = rc(rng, [
                `Round $${n}$ to the nearest $10$`,
                `Write $${n}$ rounded to the nearest $10$`,
                `Round off $${n}$ to the nearest $10$`,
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
                    `A bag of flour weighs $${n}$ kg. Round this to the nearest *whole number*.`,
                    `A runner completes a lap in $${n}$ seconds. Round to the nearest *whole number*.`,
                    `A plank is $${n}$ m long. Round the length to the nearest *whole number*.`,
                ]);
                return { clue: ctx, answer: String(Math.round(n)), worked: `$${n} \\to ${Math.round(n)}$ (tenths digit $${frac}$ ${dir1})` };
            }
            const ph = rc(rng, [
                `Round $${n}$ to the nearest *whole number*`,
                `Write $${n}$ as a whole number (rounded)`,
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
                ]);
                return { clue: ctx, answer: ansE, worked };
            }
            const phE = rc(rng, [
                `Round $${displayE}$ to ${dpE} decimal place${s}`,
                `Write $${displayE}$ correct to ${dpE} decimal place${s}`,
                `Round $${displayE}$ to ${dpE} d.p.`,
                `Express $${displayE}$ correct to ${dpE} d.p.`,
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
            const edgeE = ansSf >= orderAboveE ? ' *Note: trailing zeros are not significant.*' : '';
            const decSf = Math.floor(nE / (factorE / 10)) % 10;
            const dirSf = decSf >= 5 ? '≥ 5, round up' : '< 5, round down';
            const worked = `$${nE} \\to ${ansSf}$ (next digit $${decSf}$ ${dirSf})`;
            if (rng() < 0.3) {
                const ctx = rc(rng, [
                    `About $${nE}$ people attended the fair. Round this to ${sfLabel}${edgeE}.`,
                    `A town has a population of $${nE}$. Give the population to ${sfLabel}${edgeE}.`,
                ]);
                return { clue: ctx, answer: String(ansSf), worked };
            }
            const phSf = rc(rng, [
                `Round $${nE}$ to *${sfLabel}*${edgeE}`,
                `Write $${nE}$ correct to ${sfLabel}${edgeE}`,
                `Express $${nE}$ to ${sfShort}${edgeE}`,
                `Round $${nE}$ to ${sfShort}${edgeE}`,
            ]);
            return { clue: phSf, answer: String(ansSf), worked };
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
            ]);
            return { clue: ctx, answer: String(ans2), ...moneyAnswer(ctx, ans2, { whole: true }), worked: `$${n2} \\to ${ans2}$ (tens digit $${d2}$ ${dir2})` };
        }
        const ph2 = rc(rng, [
            `Round $${n2}$ to the nearest $100$`,
            `Write $${n2}$ rounded to the nearest $100$`,
            `Approximate $${n2}$ to the nearest $100$`,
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
            ]);
            return { clue: ph, answer: String(ans), worked: `$${n} \\to ${ans}$ (tens digit $${dM0}$ ${dirM0})` };
        }
        if (type === 1) {
            const scaled1 = ri(rng, 100, 9999);
            const n = scaled1 / 100;
            const display = fixedHU(n, 2);
            const { deciding: deciding1, answer: ans1dp, dir: dir1dp } = roundHalfUp(scaled1, 1);
            const ph = rc(rng, [
                `Round $${display}$ to *1 decimal place*`,
                `Write $${display}$ correct to *1 decimal place*`,
                `Express $${display}$ to *1 decimal place*`,
            ]);
            return { clue: ph, answer: ans1dp, worked: `$${display} \\to ${ans1dp}$ (2nd d.p. digit $${deciding1}$ ${dir1dp})` };
        }
        if (type === 2) {
            const scaled2 = ri(rng, 1000, 99999);
            const n = scaled2 / 1000;
            const display = fixedHU(n, 3);
            const { deciding: deciding2, answer: ans2dp, dir: dir2dp } = roundHalfUp(scaled2, 2);
            const ph = rc(rng, [
                `Round $${display}$ to *2 decimal places*`,
                `Write $${display}$ correct to *2 decimal places*`,
                `Express $${display}$ to 2 d.p.`,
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
                ]);
                return { clue: ctx, answer: String(ans), ...moneyAnswer(ctx, ans, { whole: true }), worked: `$${a} \\times ${b} \\approx ${ra} \\times ${rb} = ${ans}$` };
            }
            const ph = rc(rng, [
                `*Estimate* $${a} \\times ${b}$ by rounding each number to the nearest $10$`,
                `By rounding each number to the nearest $10$, estimate $${a} \\times ${b}$`,
                `Use rounding to the nearest $10$ to *estimate* the product $${a} \\times ${b}$`,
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
            ]);
            return { clue: ph, answer: String(ans), worked: `$${n} \\to ${ans}$ (nearest $${factor}$)` };
        }
        if (type === 6) {
            // Round to 1 significant figure — bridges to the 2-3 s.f. work at Hard.
            const n = ri(rng, 100, 9999);
            const factor = Math.pow(10, Math.floor(Math.log10(n)));
            const ans = Math.round(n / factor) * factor;
            const orderAbove = Math.pow(10, Math.floor(Math.log10(n)) + 1);
            const edgeNote = ans >= orderAbove ? ' *Note: trailing zeros are not significant.*' : '';
            const ph = rc(rng, [
                `Round $${n}$ to *1 significant figure*${edgeNote}`,
                `Write $${n}$ correct to *1 significant figure*${edgeNote}`,
                `Express $${n}$ to 1 s.f.${edgeNote}`,
            ]);
            const d6 = Math.floor(n / (factor / 10)) % 10;
            const dir6 = d6 >= 5 ? '≥ 5, round up' : '< 5, round down';
            return { clue: ph, answer: String(ans), worked: `$${n} \\to ${ans}$ (2nd digit $${d6}$ ${dir6})` };
        }
        // type 3: nearest 5
        const n3 = ri(rng, 12, 295);
        const ans3 = Math.round(n3 / 5) * 5;
        const ph3 = rc(rng, [
            `Round $${n3}$ to the nearest $5$`,
            `Write $${n3}$ rounded to the nearest $5$`,
            `A crowd of $${n3}$ is reported to the nearest $5$. State the figure.`,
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
                worked: `$${n} \\to ${ans}$ (hundreds digit $${dH0}$ ${dirH0}); Sam rounded the wrong way`,
            };
        }
        const ph = rc(rng, [
            `A report says a town has about $${n}$ people. Round this to the nearest $1000$, naming the digit that decides it`,
            `The budget is $\\$${n}$. Give it correct to the nearest $1000$ for the summary page`,
        ]);
        return { clue: ph, answer: String(ans), ...moneyAnswer(ph, ans, { whole: true }), worked: `$${n} \\to ${ans}$ (hundreds digit $${dH0}$ ${dirH0})` };
    }
    if (type === 1) {
        // round to 3 or 4 decimal places (the source value carries one extra place)
        const dp = rc(rng, [3, 4]);
        const denom = Math.pow(10, dp + 1);
        const scaledDp = ri(rng, denom, denom * 100 - 1);
        const n = scaledDp / denom;
        const display = fixedHU(n, dp + 1);
        const { deciding: decidingDp, answer: ansDp, dir: dirDp } = roundHalfUp(scaledDp, dp);
        const ph = rc(rng, [
            `Round $${display}$ to ${dp} decimal places`,
            `Express $${display}$ correct to ${dp} decimal places`,
            `Write $${display}$ to ${dp} d.p.`,
            `Give $${display}$ correct to ${dp} decimal places`,
            `Round $${display}$ off to ${dp} decimal places`,
            `Find $${display}$ correct to ${dp} d.p.`,
        ]);
        return { clue: ph, answer: ansDp, worked: `$${display} \\to ${ansDp}$ (${dp + 1}th d.p. digit $${decidingDp}$ ${dirDp})` };
    }
    if (type === 2) {
        const sigFigs = rc(rng, [1, 2]);
        const n = sigFigs === 1 ? ri(rng, 100, 9999) : ri(rng, 1000, 99999);
        const factor = Math.pow(10, Math.floor(Math.log10(n)) - (sigFigs - 1));
        const ans = Math.round(n / factor) * factor;
        const sfLabel = `${sigFigs} significant figure${sigFigs > 1 ? 's' : ''}`;
        const orderAbove = Math.pow(10, Math.floor(Math.log10(n)) + 1);
        const edgeNote = ans >= orderAbove ? ' *Note: trailing zeros are not significant.*' : '';
        const decidingSf = Math.floor(n / (factor / 10)) % 10;
        const dirSf = decidingSf >= 5 ? '≥ 5, round up' : '< 5, round down';
        const ph = rc(rng, [
            `Round $${n}$ to ${sfLabel}${edgeNote}`,
            `Write $${n}$ correct to ${sfLabel}${edgeNote}`,
            `Express $${n}$ to ${sfLabel}${edgeNote}`,
        ]);
        return { clue: ph, answer: String(ans), worked: `$${n} \\to ${ans}$ (next digit $${decidingSf}$ ${dirSf})` };
    }
    if (type === 4) {
        // Multi-step estimate: round every number to the nearest 10 or 100 first.
        if (rng() < 0.5) {
            const a = ri(rng, 11, 89), b = ri(rng, 11, 89), c = ri(rng, 101, 899);
            const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10, rcc = Math.round(c / 10) * 10;
            const ans = ra * rb + rcc;
            const ph = rc(rng, [
                `*Estimate* $${a} \\times ${b} + ${c}$ by rounding each number to the nearest $10$`,
                `Use rounding to *estimate* the value of $${a} \\times ${b} + ${c}$, rounding each number to the nearest $10$ first`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${a} \\times ${b} + ${c} \\approx ${ra} \\times ${rb} + ${rcc} = ${ans}$` };
        }
        // A stadium context: rows times seats, rounded to the nearest 10 before multiplying.
        const rows = ri(rng, 11, 89), seats = ri(rng, 101, 899);
        const rr = Math.round(rows / 10) * 10, rs = Math.round(seats / 100) * 100;
        const ans = rr * rs;
        const ctx = `A stadium has $${rows}$ rows with $${seats}$ seats in each row. Estimate the total number of seats by rounding the rows to the nearest $10$ and the seats to the nearest $100$`;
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
            `*Estimate* $${D} \\div ${d}$ by first rounding each number to 1 significant figure`,
            `Round $${D}$ and $${d}$ to 1 significant figure, then estimate $${D} \\div ${d}$`,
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
        `Round $${n3sf}$ to *3 significant figures*`,
        `Write $${n3sf}$ correct to *3 significant figures*`,
        `Express $${n3sf}$ to 3 s.f.`,
    ]);
    return { clue: ph3sf, answer: String(ans3sf), worked: `$${n3sf} \\to ${ans3sf}$ (4th s.f. $${deciding3sf}$ ${dir3sf})` };
}

// ============================================================
// FRACTIONS — answers are always integers or simple decimals
// ============================================================
function genFractions(rng, diff, allowedOps, _depth = 0) {
    if (_depth > 20) return null;
    const maps = {
        Easy:   { 'fraction-of': [0, 3], 'add-subtract': [1], 'simplify-convert': [2] },
        Medium: { 'add-subtract': [0], 'multiply-divide': [1], 'simplify-convert': [2, 3, 4] },
        Hard:   { 'multiply-divide': [0], 'add-subtract': [1], 'simplify-convert': [2] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Hard' ? 2 : (diff === 'Medium' ? 4 : 3));
    if (type === -1) return null;

    const calcVerb = rc(rng, CALC_VERBS);
    if (diff === 'Easy') {
        if (type === 0) {
            const den = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
            const num = coprimeNum(rng, den);
            const whole = den * ri(rng, 3, 15);
            const ans = (num * whole) / den;
            // 35% chance real-world context. Pair each clue with its noun so the
            // worksheet answer line and answer key can show the unit (e.g.
            // "12 students") instead of a bare number.
            if (rng() < 0.4) {
                const wp = fractionOfScene(rng, whole, num, den);
                return { clue: wp.c, answer: String(ans), answerDisplay: `${ans} ${_unitFor(ans, wp.u)}`, unit: wp.u, worked: `$\\frac{${num}}{${den}} \\times ${whole} = ${ans}$` };
            }
            const ph = rc(rng, [
                `Find $\\frac{${num}}{${den}}$ of $${whole}$`,
                `Calculate $\\frac{${num}}{${den}}$ of $${whole}$`,
                `Determine $\\frac{${num}}{${den}}$ of $${whole}$`,
                `What is $\\frac{${num}}{${den}}$ of $${whole}$?`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$\\frac{${num}}{${den}} \\times ${whole} = ${ans}$` };
        }
        if (type === 1) {
            // ~40% unlike-denominator pairs where one divides the other
            if (rng() < 0.4) {
                const pairs = [[2, 4], [2, 6], [2, 8], [2, 10], [3, 6], [3, 9], [3, 12], [4, 8], [4, 12], [5, 10]];
                const [sd, ld] = rc(rng, pairs);
                const n1 = coprimeNum(rng, sd), n2 = coprimeNum(rng, ld);
                const e1 = n1 * (ld / sd), sumNum = e1 + n2;
                const { n: sn1, d: sd1 } = simplify(sumNum, ld);
                const ans = sd1 === 1 ? String(sn1) : `$\\frac{${sn1}}{${sd1}}$`;
                const inlineAns1 = sd1 === 1 ? String(sn1) : `\\frac{${sn1}}{${sd1}}`;
                const worked = `$${eqChain(`\\frac{${e1}}{${ld}} + \\frac{${n2}}{${ld}}`, `\\frac{${sumNum}}{${ld}}`, inlineAns1)}$`;
                return { clue: `${calcVerb} $\\frac{${n1}}{${sd}} + \\frac{${n2}}{${ld}}$`, answer: ans, worked };
            }
            const den = rc(rng, [3, 4, 5, 6, 8, 10, 12]);
            const n1 = ri(rng, 1, den - 2), n2 = ri(rng, 1, den - n1 - 1);
            const { n: sn1, d: sd1 } = simplify(n1 + n2, den);
            const ans = sd1 === 1 ? String(sn1) : `$\\frac{${sn1}}{${sd1}}$`;
            const inlineAns1 = sd1 === 1 ? String(sn1) : `\\frac{${sn1}}{${sd1}}`;
            const worked = `$${eqChain(`\\frac{${n1}}{${den}} + \\frac{${n2}}{${den}}`, `\\frac{${n1+n2}}{${den}}`, inlineAns1)}$`;
            return { clue: `${calcVerb} $\\frac{${n1}}{${den}} + \\frac{${n2}}{${den}}$`, answer: ans, worked };
        }
        if (type === 2) {
            const den = rc(rng, [4, 6, 8, 9, 10, 12, 14, 15, 18, 20]);
            // Pick a factor that truly divides den (guarantees GCD > 1 after reduction)
            const divisors = [];
            for (let f = 2; f <= den / 2; f++) { if (den % f === 0) divisors.push(f); }
            if (divisors.length === 0) return genFractions(rng, diff, allowedOps, _depth + 1);
            const factor = rc(rng, divisors);
            const maxMult = den / factor;
            if (maxMult < 2) return genFractions(rng, diff, allowedOps, _depth + 1);
            // k in [1, maxMult-1] ensures num < den (no n/n trivial case)
            const num = factor * ri(rng, 1, maxMult - 1);
            const ans = fracStr(num, den);
            if (den <= 12 && rng() < 0.4) {
                // Shaded fraction model: name the fraction, then simplify.
                const g0 = gcd(num, den);
                const inl = (den / g0) === 1 ? String(num / g0) : `\\frac{${num / g0}}{${den / g0}}`;
                return { clue: rc(rng, ['What fraction of the shape is shaded? Write your answer in *simplest form*.', 'Write the shaded part as a fraction in *lowest terms*.']),
                    answer: ans, worked: `$\\frac{${num}}{${den}} = \\frac{${num}\\div${g0}}{${den}\\div${g0}} = ${inl}$`,
                    diagram: { type: 'fraction', essential: true, kind: rc(rng, ['bar', 'pie']), parts: den, shaded: num } };
            }
            const ph = rc(rng, [
                `Simplify $\\frac{${num}}{${den}}$`,
                `Write $\\frac{${num}}{${den}}$ in its {{constraint:simplest form}}`,
                `Express $\\frac{${num}}{${den}}$ in {{constraint:lowest terms}}`,
                `Reduce $\\frac{${num}}{${den}}$ to its *simplest form*`,
            ]);
            const g = gcd(num, den);
            const inlineSimp = (den/g) === 1 ? String(num/g) : `\\frac{${num/g}}{${den/g}}`;
            return { clue: ph, answer: ans, worked: `$\\frac{${num}}{${den}} = \\frac{${num}\\div${g}}{${den}\\div${g}} = ${inlineSimp}$` };
        }
        // type 3: fraction-of with real-world context
        const den3 = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
        const num3 = coprimeNum(rng, den3);
        const whole3 = den3 * ri(rng, 3, 15);
        const ans3 = (num3 * whole3) / den3;
        const wp3 = fractionOfScene(rng, whole3, num3, den3);
        return { clue: wp3.c, answer: String(ans3), answerDisplay: `${ans3} ${_unitFor(ans3, wp3.u)}`, unit: wp3.u, worked: `$\\frac{${num3}}{${den3}} \\times ${whole3} = ${ans3}$` };
    }

    if (diff === 'Medium') {
        if (type === 0) {
            const d1 = rc(rng, [2, 3, 4, 5, 6, 7]), d2 = rc(rng, [3, 4, 5, 6, 7, 8]);
            const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
            const l = lcm(d1, d2);
            const e1 = n1 * (l / d1), e2 = n2 * (l / d2);
            // ~30% subtraction
            if (rng() < 0.3 && e1 !== e2) {
                const [bigE, smE] = e1 > e2 ? [e1, e2] : [e2, e1];
                const [bigN, bigD, smN, smD] = e1 > e2 ? [n1, d1, n2, d2] : [n2, d2, n1, d1];
                const { n: sn2, d: sd2 } = simplify(bigE - smE, l);
                const ans = sd2 === 1 ? String(sn2) : `$\\frac{${sn2}}{${sd2}}$`;
                const inlineAns2 = sd2 === 1 ? String(sn2) : `\\frac{${sn2}}{${sd2}}`;
                const worked = `LCD $= ${l}$: $${eqChain(`\\frac{${bigE}}{${l}} - \\frac{${smE}}{${l}}`, `\\frac{${bigE-smE}}{${l}}`, inlineAns2)}$`;
                if (rng() < 0.25) {
                    const wp = rc(rng, [
                        `A tank is $\\frac{${bigN}}{${bigD}}$ full. $\\frac{${smN}}{${smD}}$ is drained. What fraction remains?`,
                        `A ribbon is $\\frac{${bigN}}{${bigD}}$ m long. $\\frac{${smN}}{${smD}}$ m is cut off. What length is left?`,
                        `Jake eats $\\frac{${smN}}{${smD}}$ of a cake that was $\\frac{${bigN}}{${bigD}}$ left. How much cake remains?`,
                    ]);
                    return { clue: wp, answer: ans, worked };
                }
                return { clue: `${calcVerb} $\\frac{${bigN}}{${bigD}} - \\frac{${smN}}{${smD}}$`, answer: ans, worked };
            }
            const { n: sn2, d: sd2 } = simplify(e1 + e2, l);
            const ans = sd2 === 1 ? String(sn2) : `$\\frac{${sn2}}{${sd2}}$`;
            const inlineAns2 = sd2 === 1 ? String(sn2) : `\\frac{${sn2}}{${sd2}}`;
            const worked = `LCD $= ${l}$: $${eqChain(`\\frac{${e1}}{${l}} + \\frac{${e2}}{${l}}`, `\\frac{${e1+e2}}{${l}}`, inlineAns2)}$`;
            if (rng() < 0.25) {
                // A container holds at most one whole, so its wording is used only when the two parts
                // sum to 1 or less (3/4 + 1/3 = 13/12 is physically impossible).
                const fitsContainer = e1 + e2 <= l;
                const wp = rc(rng, [
                    `A recipe uses $\\frac{${n1}}{${d1}}$ cup of sugar and $\\frac{${n2}}{${d2}}$ cup of flour. How much is used in total?`,
                    `Sam walks $\\frac{${n1}}{${d1}}$ km then another $\\frac{${n2}}{${d2}}$ km. What is the total distance?`,
                    ...(fitsContainer ? [`A container is $\\frac{${n1}}{${d1}}$ full. Another $\\frac{${n2}}{${d2}}$ is added. What fraction is now full?`] : []),
                ]);
                return { clue: wp, answer: ans, worked };
            }
            return { clue: `${calcVerb} $\\frac{${n1}}{${d1}} + \\frac{${n2}}{${d2}}$`, answer: ans, worked };
        }
        if (type === 1) {
            const d1 = ri(rng, 2, 10), n1 = coprimeNum(rng, d1);
            const d2 = ri(rng, 2, 10), n2 = coprimeNum(rng, d2);
            const ans = fracStr(n1 * n2, d1 * d2);
            const { n: _mn, d: _md } = simplify(n1 * n2, d1 * d2);
            const _inlineMul = _md === 1 ? String(_mn) : `\\frac{${_mn}}{${_md}}`;
            if (rng() < 0.25) {
                const wp = rc(rng, [
                    `A garden bed is $\\frac{${n1}}{${d1}}$ m wide and $\\frac{${n2}}{${d2}}$ m long. What is its area?`,
                    `A recipe needs $\\frac{${n1}}{${d1}}$ of a cup. You are making $\\frac{${n2}}{${d2}}$ of the recipe. How much do you need?`,
                    `$\\frac{${n1}}{${d1}}$ of the students are girls. $\\frac{${n2}}{${d2}}$ of them play sport. What fraction play sport?`,
                ]);
                return { clue: wp, answer: ans, worked: `$${eqChain(`\\frac{${n1} \\times ${n2}}{${d1} \\times ${d2}}`, `\\frac{${n1*n2}}{${d1*d2}}`, _inlineMul)}$` };
            }
            const ph = rc(rng, [
                `${calcVerb} $\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}$`,
                `Multiply $\\frac{${n1}}{${d1}}$ by $\\frac{${n2}}{${d2}}$`,
                `Find the product of $\\frac{${n1}}{${d1}}$ and $\\frac{${n2}}{${d2}}$`,
                `What is $\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}$?`,
            ]);
            return { clue: ph, answer: ans, worked: `$${eqChain(`\\frac{${n1} \\times ${n2}}{${d1} \\times ${d2}}`, `\\frac{${n1*n2}}{${d1*d2}}`, _inlineMul)}$` };
        }
        if (type === 2) {
            // ~35% mixed number → improper fraction variant
            if (rng() < 0.35) {
                const denC = rc(rng, [2, 3, 4, 5, 6, 8]);
                const wholeC = ri(rng, 1, 6);
                const numC = ri(rng, 1, denC - 1);
                const improperAns = wholeC * denC + numC;
                const ph = rc(rng, [
                    `Convert $${wholeC}\\frac{${numC}}{${denC}}$ to an *improper fraction*`,
                    `Write $${wholeC}\\frac{${numC}}{${denC}}$ as an *improper fraction*`,
                    `Express $${wholeC}\\frac{${numC}}{${denC}}$ as an *improper fraction*`,
                ]);
                return { clue: ph, answer: `$\\frac{${improperAns}}{${denC}}$`, worked: `$${wholeC} \\times ${denC} + ${numC} = ${improperAns}$` };
            }
            const den = rc(rng, [2, 4, 5, 8, 10, 20, 25]);
            const num = ri(rng, 1, den - 1);
            const ans = round(num / den, 4);
            const ph = rc(rng, [
                `Convert $\\frac{${num}}{${den}}$ to a *decimal*`,
                `Express $\\frac{${num}}{${den}}$ as a *decimal*`,
                `Write $\\frac{${num}}{${den}}$ as a *decimal number*`,
            ]);
            return { clue: ph, answer: String(ans), worked: `$${num} \\div ${den} = ${ans}$` };
        }
        if (type === 4) {
            // fraction → percentage (denominators that divide 100 → clean %)
            const den = rc(rng, [2, 4, 5, 10, 20, 25, 50]);
            const num = ri(rng, 1, den - 1);
            const pct = num * (100 / den);
            const ph = rc(rng, [
                `Convert $\\frac{${num}}{${den}}$ to a *percentage*`,
                `Express $\\frac{${num}}{${den}}$ as a *percentage*`,
                `Write $\\frac{${num}}{${den}}$ as a *percentage*`,
            ]);
            return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked: `$\\frac{${num}}{${den}} \\times 100 = ${pct}\\%$` };
        }
        // type 3: improper fraction → mixed number
        const denM = rc(rng, [2, 3, 4, 5, 6, 7, 8, 10]);
        const wholeM = ri(rng, 2, 8);
        const numRem = ri(rng, 1, denM - 1);
        const improper = wholeM * denM + numRem;
        const { n: sn, d: sd } = simplify(numRem, denM);
        const mixedAns = sd === 1 ? `${wholeM + sn}` : `${wholeM} ${sn}/${sd}`;
        const ph3 = rc(rng, [
            `Write $\\frac{${improper}}{${denM}}$ as a *mixed number*`,
            `Convert $\\frac{${improper}}{${denM}}$ to a *mixed number*`,
            `Express $\\frac{${improper}}{${denM}}$ as a *mixed number*`,
        ]);
        return { clue: ph3, answer: mixedAns, worked: `$${improper} \\div ${denM} = ${wholeM}$ remainder $${numRem}$` };
    }

    // Hard
    if (type === 0) {
        // Build coprime fractions directly: pick d, then pick n from coprime candidates
        const d1 = ri(rng, 3, 12);
        const cops1 = Array.from({ length: d1 - 1 }, (_, i) => i + 1).filter(n => gcd(n, d1) === 1);
        const n1 = rc(rng, cops1);
        const d2 = ri(rng, 3, 12);
        const cops2 = Array.from({ length: d2 - 1 }, (_, i) => i + 1).filter(n => gcd(n, d2) === 1);
        const n2 = rc(rng, cops2);
        const ans = fracStr(n1 * d2, d1 * n2);
        const { n: _dn, d: _dd } = simplify(n1 * d2, d1 * n2);
        const _inlineDiv = _dd === 1 ? String(_dn) : `\\frac{${_dn}}{${_dd}}`;
        if (rng() < 0.2) {
            const wp = rc(rng, [
                `A rope $\\frac{${n1}}{${d1}}$ m long is cut into pieces of $\\frac{${n2}}{${d2}}$ m. How many pieces?`,
                `How many $\\frac{${n2}}{${d2}}$ L servings can be poured from $\\frac{${n1}}{${d1}}$ L?`,
                `A shelf $\\frac{${n1}}{${d1}}$ m wide holds books $\\frac{${n2}}{${d2}}$ m thick. How many books fit?`,
            ]);
            return { clue: wp, answer: ans, worked: `$${eqChain(`\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}}`, `\\frac{${n1*d2}}{${d1*n2}}`, _inlineDiv)}$` };
        }
        const ph = rc(rng, [
            `${calcVerb} $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$`,
            `Divide $\\frac{${n1}}{${d1}}$ by $\\frac{${n2}}{${d2}}$`,
            `Find the quotient of $\\frac{${n1}}{${d1}}$ and $\\frac{${n2}}{${d2}}$`,
            `What is $\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}$?`,
        ]);
        return { clue: ph, answer: ans, worked: `$${eqChain(`\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}}`, `\\frac{${n1*d2}}{${d1*n2}}`, _inlineDiv)}$` };
    }
    if (type === 1) {
        // Hard add-subtract: a missing fraction, Sam's error to explain, or how much more one person ate.
        const dPoolH = [3, 4, 5, 6, 7, 8, 9, 10, 12];
        const dA = rc(rng, dPoolH), dB = rc(rng, dPoolH.filter(d => d !== dA));
        const nA = coprimeNum(rng, dA), nB = coprimeNum(rng, dB);
        if (nA * dB === nB * dA) return genFractions(rng, diff, allowedOps, _depth + 1);
        const [nBig, dBig, nSm, dSm] = nA * dB > nB * dA ? [nA, dA, nB, dB] : [nB, dB, nA, dA];
        const numH = nBig * dSm - nSm * dBig, denH = dBig * dSm;
        const sH = simplify(numH, denH);
        const inlH = sH.d === 1 ? String(sH.n) : `\\frac{${sH.n}}{${sH.d}}`;
        const ansH = fracStr(numH, denH);
        const bigS = `\\frac{${nBig}}{${dBig}}`, smS = `\\frac{${nSm}}{${dSm}}`;
        const kH = rng();
        if (kH < 0.3) {
            const clue = rc(rng, [
                `The box hides a fraction. Find it: $${smS} + \\square = ${bigS}$`,
                `Find the missing fraction: $${smS} + \\square = ${bigS}$`,
            ]);
            return { clue, answer: ansH, worked: `$${bigS} - ${smS} = ${inlH}$` };
        }
        if (kH < 0.65 && nBig > nSm && dBig > dSm) {
            // Sam subtracts the tops and the bottoms; his fraction is not the true difference.
            const wrongTop = nBig - nSm, wrongBottom = dBig - dSm;
            const clue = rc(rng, [
                `Sam says $${bigS} - ${smS} = \\frac{${wrongTop}}{${wrongBottom}}$. Explain his error, then give the correct answer.`,
                `Sam works out $${bigS} - ${smS}$ as $\\frac{${wrongTop}}{${wrongBottom}}$. Explain the mistake and find the correct answer.`,
            ]);
            return { clue, answer: ansH, worked: `Subtract over a common denominator $${dBig * dSm}$: $${bigS} - ${smS} = ${inlH}$` };
        }
        const clue = rc(rng, [
            `Ali eats $${bigS}$ of a pizza and Ben eats $${smS}$ of it. How much more did Ali eat than Ben?`,
            `Ali eats $${bigS}$ of a cake and Ben eats $${smS}$ of it. How much more of the cake did Ali eat?`,
        ]);
        return { clue, answer: ansH, worked: `Common denominator $${dBig * dSm}$: $${bigS} - ${smS} = ${inlH}$` };
    }
    // type 2 (Hard): compare two fractions as percentages, order three fractions by their
    // percentages, or write a mixed number as a decimal correct to 2 d.p.
    const H2_DENS = [2, 4, 5, 8, 10, 20, 25, 50];   // percentages of these are exact
    const kind2 = rng();
    if (kind2 < 0.4) {
        const d1 = rc(rng, H2_DENS), d2 = rc(rng, H2_DENS);
        const n1 = ri(rng, 1, d1 - 1), n2 = ri(rng, 1, d2 - 1);
        const p1 = n1 * 100 / d1, p2 = n2 * 100 / d2;
        if (p1 === p2) return genFractions(rng, diff, allowedOps, _depth + 1);
        const [nL, dL, pL] = p1 > p2 ? [n1, d1, p1] : [n2, d2, p2];
        const [nA, dA, nB, dB] = [n1, d1, n2, d2];
        const clue = rc(rng, [
            `Which is larger, $\\frac{${nA}}{${dA}}$ or $\\frac{${nB}}{${dB}}$? Give the larger one as a percentage.`,
            `Which fraction is greater, $\\frac{${nA}}{${dA}}$ or $\\frac{${nB}}{${dB}}$? Write the greater one as a percentage.`,
        ]);
        return { clue, answer: String(pL), answerDisplay: `${pL}%`,
            worked: `$\\frac{${nL}}{${dL}} \\times 100 = ${pL}$` };
    }
    if (kind2 < 0.7) {
        const fr = [];
        while (fr.length < 3) {
            const d = rc(rng, H2_DENS), n = ri(rng, 1, d - 1);
            if (fr.some(f => f.p === n * 100 / d)) continue;
            fr.push({ n, d, p: n * 100 / d });
        }
        fr.sort((x, y) => x.p - y.p);
        const list = fr.map(f => `\\frac{${f.n}}{${f.d}}`).join(', ');
        const clue = rc(rng, [
            `Order these fractions from smallest to largest: $${list}$`,
            `Arrange $${list}$ in order, smallest first.`,
        ]);
        return { clue, answer: `$${list}$`, answerDisplay: `$${list}$`,
            worked: `As percentages: ${fr.map(f => `${f.p}%`).join(', ')}` };
    }
    const w = ri(rng, 1, 9), den = rc(rng, [3, 4, 6, 7, 9, 11, 12]), num = ri(rng, 1, den - 1);
    const val = w + num / den;
    const ans2 = fixedHU(val, 2);
    const clue = rc(rng, [
        `Convert $${w}\\frac{${num}}{${den}}$ to a decimal, correct to 2 decimal places.`,
        `Write $${w}\\frac{${num}}{${den}}$ as a decimal rounded to 2 d.p.`,
    ]);
    return { clue, answer: ans2, answerDisplay: `$${ans2}$`,
        worked: `$${w}\\frac{${num}}{${den}} \\approx ${ans2}$` };
}


// ============================================================
// PERCENTAGES
// ============================================================
function genPercentages(rng, diff, allowedOps, _depth = 0) {
    if (_depth > 25) return null;
    const maps = {
        Easy:   { 'find-pct': [0, 2], 'increase-decrease': [1], 'reverse-change': [3] },
        Medium: { 'find-pct': [0, 2], 'increase-decrease': [1, 3] },
        Hard:   { 'reverse-change': [0, 1], 'find-pct': [2], 'increase-decrease': [3, 4] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);

    if (diff === 'Easy') {
        const typeE = _pickType(rng, filtered, 3);
        if (typeE === -1) return null;
        if (typeE === 2 && rng() < 0.35) {
            const shaded = ri(rng, 5, 95);
            return { clue: rc(rng, ['What percentage of the grid is shaded?', 'The hundred-square is partly shaded. What *percentage* is shaded?']),
                answer: String(shaded), answerDisplay: `${shaded}%`,
                worked: `$${shaded}$ of the $100$ squares are shaded, so $${shaded}\\%$.`,
                diagram: { type: 'fraction', essential: true, kind: 'grid', shaded } };
        }
        if (typeE === 2) {
            // express "a out of b" as a percentage (b divides 100 → clean %)
            const b = rc(rng, [4, 5, 10, 20, 25, 50, 100]);
            const a = ri(rng, 1, b - 1);
            const pct = a * (100 / b);
            const ph = rc(rng, [
                `What percentage is $${a}$ out of $${b}$?`,
                `Express $${a}$ out of $${b}$ as a percentage`,
                `A student scored $${a}$ out of $${b}$. What percentage is this?`,
                `In a test, $${a}$ of $${b}$ questions were correct. What percentage is that?`,
            ]);
            const worked = `$\\frac{${a}}{${b}} \\times 100 = ${pct}$`;
            return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked };
        }
        if (typeE === 0) {
            const pct = rc(rng, [10, 20, 25, 50, 75]);
            const denominators = { 10: 10, 20: 5, 25: 4, 50: 2, 75: 4 };
            const mult = denominators[pct] || 10;
            const whole = ri(rng, 1, 20) * mult;
            const ans = Math.round((pct / 100) * whole);
            if (whole >= 8 && rng() < 0.4) {
                const sc = percentOfScene(rng, pct, whole);
                return { clue: sc.c, answer: String(ans), answerDisplay: `${ans} ${_unitFor(ans, sc.u)}`, unit: sc.u, worked: `$\\frac{${pct}}{100} \\times ${whole} = ${ans}$` };
            }
            const ph = rc(rng, [
                `Find $${pct}\\%$ of $${whole}$`,
                `Calculate $${pct}\\%$ of $${whole}$`,
                `Determine $${pct}\\%$ of $${whole}$`,
                `What is $${pct}\\%$ of $${whole}$?`,
                `Work out what $${pct}\\%$ of $${whole}$ is.`,
                `Evaluate $${pct}\\%$ of $${whole}$.`,
                `A discount of $${pct}\\%$ is applied to $\\$${whole}$. Find the discount amount.`,
                `$${pct}\\%$ of a class of $${whole}$ students passed. How many students passed?`,
            ]);
            const worked = `$\\frac{${pct}}{100} \\times ${whole} = ${ans}$`;
            return { clue: ph, answer: String(ans), answerDisplay: String(ans), ...moneyAnswer(ph, ans), worked };
        }
        if (typeE === 3) {
            // Reverse change, Easy: find the whole from a friendly percentage, or find a
            // percentage increase/decrease between two whole-number amounts (exact answers).
            if (rng() < 0.5) {
                // pct × (100 / pct) gives a whole number; `part` is then exactly the answer's pct share.
                const pctR = rc(rng, [10, 20, 25, 50]);
                const partR = ri(rng, 2, 20);
                const wholeR = partR * (100 / pctR);     // 10%: ×10, 20%: ×5, 25%: ×4, 50%: ×2
                const phR = rc(rng, [
                    `$${pctR}\\%$ of a number is $${partR}$. What is the number?`,
                    `$${pctR}\\%$ of a number is $${partR}$. Find the number.`,
                    `Find the number if $${pctR}\\%$ of it is $${partR}$.`,
                    `Taking $${pctR}\\%$ of a number gives $${partR}$. What is the original number?`,
                ]);
                return {
                    clue: phR,
                    answer: String(wholeR),
                    answerDisplay: String(wholeR),
                    worked: `$${partR} \\div \\frac{${pctR}}{100} = ${wholeR}$`,
                };
            }
            // Percentage increase or decrease from a friendly pair (old is a multiple of 20,
            // so old × pct / 100 is a whole number and the percentage is the answer).
            const pctC = rc(rng, [10, 20, 25, 50]);
            const oldC = 20 * ri(rng, 1, 5);
            const changeC = (oldC / 20) * (pctC / 5);     // = oldC × pctC / 100, exact
            const up = rng() < 0.5;
            const newC = up ? oldC + changeC : oldC - changeC;
            const worked = up
                ? `$\\frac{${newC} - ${oldC}}{${oldC}} \\times 100 = ${pctC}$`
                : `$\\frac{${oldC} - ${newC}}{${oldC}} \\times 100 = ${pctC}$`;
            const phC = up
                ? rc(rng, [
                    `A price rose from $\\$${oldC}$ to $\\$${newC}$. Find the percentage increase.`,
                    `The cost of a ticket went up from $\\$${oldC}$ to $\\$${newC}$. What is the percentage increase?`,
                    `A bike's price increased from $\\$${oldC}$ to $\\$${newC}$. Calculate the percentage increase.`,
                    `The number of students grew from $${oldC}$ to $${newC}$. What is the percentage increase?`,
                    `A plant grew from $${oldC}$ cm to $${newC}$ cm. Find the percentage increase.`,
                ])
                : rc(rng, [
                    `A price fell from $\\$${oldC}$ to $\\$${newC}$. Find the percentage decrease.`,
                    `The cost of a jacket dropped from $\\$${oldC}$ to $\\$${newC}$. What is the percentage decrease?`,
                    `A tank's water level fell from $${oldC}$ L to $${newC}$ L. Calculate the percentage decrease.`,
                    `The attendance dropped from $${oldC}$ to $${newC}$. Find the percentage decrease.`,
                    `A bag of rice went from $${oldC}$ kg to $${newC}$ kg. Find the percentage decrease.`,
                ]);
            return { clue: phC, answer: String(pctC), answerDisplay: `${pctC}%`, worked };
        }
        // typeE 1: sale-price after discount OR price increase
        if (rng() < 0.4) {
            // price increase variant (adds variety)
            const pctUp = rc(rng, [10, 20, 25, 50]);
            const denomUp = { 10: 10, 20: 5, 25: 4, 50: 2 };
            const wholeUp = ri(rng, 1, 20) * (denomUp[pctUp] || 10);
            const incAns = Math.round(wholeUp * (1 + pctUp / 100));
            const phUp = rc(rng, [
                `A $\\$${wholeUp}$ item is marked up by $${pctUp}\\%$. Find the new price.`,
                `Increase $\\$${wholeUp}$ by $${pctUp}\\%$.`,
                `A price of $\\$${wholeUp}$ rises by $${pctUp}\\%$. What is the new price?`,
            ]);
            const incAmt = Math.round(wholeUp * pctUp / 100);
            return { clue: phUp, answer: String(incAns), answerDisplay: `$${money(incAns)}`, worked: `$${wholeUp} + ${incAmt} = ${incAns}$` };
        }
        const pctD = rc(rng, [10, 20, 25, 50]);
        const denomD = { 10: 10, 20: 5, 25: 4, 50: 2 };
        const wholeD = ri(rng, 1, 20) * (denomD[pctD] || 10);
        const saleAns = Math.round(wholeD * (1 - pctD / 100));
        const phD = rc(rng, [
            `A $\\$${wholeD}$ item is reduced by $${pctD}\\%$. Find the *sale price*.`,
            `Calculate the price after a $${pctD}\\%$ discount on $\\$${wholeD}$.`,
            `A discount of $${pctD}\\%$ is applied to $\\$${wholeD}$. What is the *final price*?`,
        ]);
        const discAmtE = Math.round(wholeD * pctD / 100);
        return { clue: phD, answer: String(saleAns), answerDisplay: `$${money(saleAns)}`, worked: `$${wholeD} - ${discAmtE} = ${saleAns}$` };
    }
    if (diff === 'Medium') {
        const type = _pickType(rng, filtered, 3);
        if (type === -1) return null;
        if (type === 0) {
            const pct = rc(rng, [5, 10, 15, 20, 30, 35, 40, 60, 65, 70, 80]);
            const candidates = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 250, 300, 400, 500];
            for (let i = 0; i < 25; i++) {
                const whole = rc(rng, candidates);
                const ans = (pct / 100) * whole;
                if (Number.isInteger(ans)) {
                    if (rng() < 0.35) {
                        const sc = percentOfScene(rng, pct, whole);
                        return { clue: sc.c, answer: String(ans), answerDisplay: `${ans} ${_unitFor(ans, sc.u)}`, unit: sc.u, worked: `$${pct}\\% \\times ${whole} = \\frac{${pct}}{100} \\times ${whole} = ${ans}$` };
                    }
                    const ph = rc(rng, [
                        `Find $${pct}\\%$ of $${whole}$`,
                        `Calculate $${pct}\\%$ of $${whole}$`,
                        `Determine $${pct}\\%$ of $${whole}$`,
                        `What is $${pct}\\%$ of $${whole}$?`,
                        `Work out $${pct}\\%$ of $${whole}$.`,
                        `Evaluate $${pct}\\%$ of $${whole}$.`,
                    ]);
                    const worked = `$${pct}\\% \\times ${whole} = \\frac{${pct}}{100} \\times ${whole} = ${ans}$`;
                    return { clue: ph, answer: String(ans), worked };
                }
            }
            return genPercentages(rng, diff, allowedOps, _depth + 1);
        }
        if (type === 1) {
            // multiples of 20 guarantee integer results for the percentage pool
            const orig = ri(rng, 1, 20) * 20;
            const pct = rc(rng, [5, 10, 15, 20, 25, 40, 50]);
            const ans = Math.round(orig * (100 + pct)) / 100;
            const ctx = rc(rng, ['price', 'value', 'amount', 'score', 'population', 'membership']);
            const ph = rc(rng, [
                `Increase $${orig}$ by $${pct}\\%$`,
                `A ${ctx} of $${orig}$ is increased by $${pct}\\%$. Find the new ${ctx}.`,
                `Calculate the result of increasing $${orig}$ by $${pct}\\%$`,
                `A price of $\\$${orig}$ increases by $${pct}\\%$. Find the new price.`,
                `A score of $${orig}$ is raised by $${pct}\\%$. What is the new score?`,
            ]);
            const multiplier = (100 + pct) / 100;
            const worked = `$${orig} \\times ${multiplier} = ${ans}$`;
            return { clue: ph, answer: String(ans), ...moneyAnswer(ph, ans), worked };
        }
        if (type === 2) {
            const b = rc(rng, [8, 10, 16, 20, 25, 40, 50, 100]);
            const a = ri(rng, 1, b - 1);
            const ans = (a / b) * 100;
            if (!Number.isInteger(ans)) return genPercentages(rng, diff, allowedOps, _depth + 1);
            const ph = rc(rng, [
                `Express $${a}$ out of $${b}$ as a percentage`,
                `Write $${a}$ out of $${b}$ as a percentage`,
                `$${a}$ out of $${b}$ — calculate the percentage`,
                `What percentage is $${a}$ of $${b}$?`,
            ]);
            return { clue: ph, answer: String(ans), answerDisplay: `${ans}%`, worked: `$\\frac{${a}}{${b}} \\times 100 = ${ans}\\%$` };
        }
        // type 3: decrease/discount — multiples of 20 guarantee integer results
        const origDec = ri(rng, 1, 20) * 20;
        const pctDec = rc(rng, [5, 10, 15, 20, 25, 40, 50]);
        const ansDec = Math.round(origDec * (100 - pctDec)) / 100;
        const ctxDec = rc(rng, ['price', 'salary', 'value', 'cost', 'attendance']);
        // Money contexts carry a dollar sign; attendance is a head count.
        const ctxAmt = ctxDec === 'attendance' ? `$${origDec}$` : `$\\$${origDec}$`;
        const phDec = rc(rng, [
            `Decrease $${origDec}$ by $${pctDec}\\%$`,
            `${ctxDec === 'attendance' ? 'An' : 'A'} ${ctxDec} of ${ctxAmt} is reduced by $${pctDec}\\%$. Find the new ${ctxDec}.`,
            `A $\\$${origDec}$ item is discounted by $${pctDec}\\%$. Find the *sale price*.`,
            `Calculate the result of decreasing $${origDec}$ by $${pctDec}\\%$`,
        ]);
        const multDec = (100 - pctDec) / 100;
        return { clue: phDec, answer: String(ansDec), ...moneyAnswer(phDec, ansDec), worked: `$${origDec} \\times ${multDec} = ${ansDec}$` };
    }
    // Hard
    const type = _pickType(rng, filtered, 4);
    if (type === -1) return null;
    if (type === 0) {
        // reverse a percentage increase: find the original
        const orig = ri(rng, 5, 20) * 20;
        const pct = rc(rng, [10, 20, 25, 50]);
        const final = round(orig * (1 + pct / 100), 2);
        const ph = rc(rng, [
            `After a $${pct}\\%$ increase the value is $${final}$. Find the original.`,
            `A quantity increases by $${pct}\\%$ to become $${final}$. Determine the original value.`,
            `The result after a $${pct}\\%$ increase is $${final}$. Calculate the original amount.`,
        ]);
        const multRev = 1 + pct / 100;
        return { clue: ph, answer: String(orig), worked: `$${final} \\div ${multRev} = ${orig}$` };
    }
    if (type === 1) {
        // percentage change given before and after (increase or decrease)
        const orig = ri(rng, 4, 20) * 25;
        const pct = rc(rng, [10, 20, 25, 40, 50]);
        const goUp = rng() < 0.5;
        const newVal = round(orig * (goUp ? 1 + pct / 100 : 1 - pct / 100), 2);
        if (!Number.isInteger(newVal) || newVal <= 0) return genPercentages(rng, diff, allowedOps, _depth + 1);
        const ph = goUp
            ? rc(rng, [
                `A price rises from $\\$${orig}$ to $\\$${newVal}$. What is the *percentage increase*?`,
                `Calculate the *percentage increase* from $\\$${orig}$ to $\\$${newVal}$.`,
              ])
            : rc(rng, [
                `A price falls from $\\$${orig}$ to $\\$${newVal}$. What is the *percentage decrease*?`,
                `Calculate the *percentage decrease* from $\\$${orig}$ to $\\$${newVal}$.`,
              ]);
        const change = Math.abs(newVal - orig);
        return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked: `$\\frac{${change}}{${orig}} \\times 100 = ${pct}\\%$` };
    }
    if (type === 2) {
        // Hard percentages of amounts: a percentage of a percentage, which of two amounts is greater,
        // Sam's error to explain, and a decimal rate on a money amount.
        const k = rng();
        if (k < 0.3) {
            const a = rc(rng, [10, 20, 25, 30, 40, 50, 60, 75]), b = rc(rng, [10, 20, 25, 40, 50, 60, 80]);
            const N = rc(rng, [1000, 2000, 4000, 5000, 8000]);
            const mid = (b / 100) * N, ans = (a / 100) * mid;
            if (!Number.isInteger(ans)) return genPercentages(rng, diff, allowedOps, _depth + 1);
            const clue = rc(rng, [
                `Find $${a}\\%$ of $${b}\\%$ of $${N}$`,
                `Calculate $${a}\\%$ of $${b}\\%$ of $${N}$`,
            ]);
            return { clue, answer: String(ans), worked: `$\\frac{${b}}{100} \\times ${N} = ${mid}$, then $\\frac{${a}}{100} \\times ${mid} = ${ans}$` };
        }
        if (k < 0.55) {
            const p1 = rc(rng, [5, 15, 25, 35, 40, 45, 60, 65, 75, 85]), w1 = rc(rng, [200, 400, 600, 800, 1000]);
            const p2 = rc(rng, [5, 15, 25, 35, 40, 45, 60, 65, 75, 85]), w2 = rc(rng, [200, 400, 600, 800, 1000]);
            const v1 = (p1 * w1) / 100, v2 = (p2 * w2) / 100;
            if (v1 === v2) return genPercentages(rng, diff, allowedOps, _depth + 1);
            const [pG, wG, vG] = v1 > v2 ? [p1, w1, v1] : [p2, w2, v2];
            const clue = rc(rng, [
                `Which is greater: $${p1}\\%$ of $${w1}$ or $${p2}\\%$ of $${w2}$? Give the greater amount.`,
                `Find the larger amount, $${p1}\\%$ of $${w1}$ or $${p2}\\%$ of $${w2}$.`,
            ]);
            return { clue, answer: String(vG), worked: `$\\frac{${pG}}{100} \\times ${wG} = ${vG}$` };
        }
        if (k < 0.75) {
            const p = rc(rng, [20, 30, 40, 60, 70, 80]), w = rc(rng, [200, 300, 350, 400, 500, 600]);
            const ans = (p * w) / 100;
            const clue = rc(rng, [
                `Sam says $${p}\\%$ of $${w}$ is $${w / 10}$. Explain his error, then find the correct value.`,
                `Sam works out $${p}\\%$ of $${w}$ as $${w / 10}$. Explain the mistake and give the correct value.`,
            ]);
            return { clue, answer: String(ans), worked: `Sam found $10\\%$ of $${w}$ instead: $\\frac{${p}}{100} \\times ${w} = ${ans}$` };
        }
        const r = rc(rng, [0.5, 1.5, 2.5, 3.5, 7.5, 12.5]), P = rc(rng, [400, 600, 800, 1200, 2000]);
        const ansR = Math.round((r * P) / 100 * 100) / 100;
        if (!Number.isInteger(ansR)) return genPercentages(rng, diff, allowedOps, _depth + 1);
        const clueR = `A bank pays interest of $${r}\\%$ per year on $\\$${P}$. How much interest is earned in one year?`;
        return { clue: clueR, answer: String(ansR), ...moneyAnswer(clueR, ansR, { whole: true }),
            worked: `$\\frac{${r}}{100} \\times ${P} = ${ansR}$` };
    }
    if (type === 3) {
        // successive percentage change — multi-step
        const orig = ri(rng, 2, 10) * 100;
        const p1 = rc(rng, [10, 20, 25, 50]);
        const p2 = rc(rng, [10, 20, 25, 50]);
        const dir1 = rng() < 0.5 ? 'increased' : 'decreased';
        const dir2 = rng() < 0.5 ? 'increased' : 'decreased';
        const afterFirst = dir1 === 'increased' ? orig * (1 + p1 / 100) : orig * (1 - p1 / 100);
        const final = dir2 === 'increased' ? afterFirst * (1 + p2 / 100) : afterFirst * (1 - p2 / 100);
        if (!Number.isInteger(final) || final <= 0) return genPercentages(rng, diff, allowedOps, _depth + 1);
        const ph = rc(rng, [
            `A value of $${orig}$ is ${dir1} by $${p1}\\%$, then ${dir2} by $${p2}\\%$. Find the final value.`,
            `Starting at $${orig}$, a quantity is ${dir1} by $${p1}\\%$ and then ${dir2} by $${p2}\\%$. What is the final amount?`,
        ]);
        return { clue: ph, answer: String(final), worked: `$${orig} \\to ${afterFirst} \\to ${final}$` };
    }
    // type 4: percentage of a percentage (cascading)
    const pct1 = rc(rng, [10, 20, 25, 50]);
    const whole = ri(rng, 4, 20) * 100;
    const partial = (pct1 / 100) * whole;
    const pct2 = rc(rng, [10, 20, 25, 50]);
    const ans2 = (pct2 / 100) * partial;
    if (!Number.isInteger(ans2)) return genPercentages(rng, diff, allowedOps, _depth + 1);
    const ph = rc(rng, [
        `Find $${pct2}\\%$ of $${pct1}\\%$ of $${whole}$`,
        `Calculate $${pct2}\\%$ of $${pct1}\\%$ of $${whole}$`,
        `Determine $${pct2}\\%$ of $${pct1}\\%$ of $${whole}$`,
    ]);
    return { clue: ph, answer: String(ans2), worked: `$${pct1}\\% \\text{ of } ${whole} = ${partial}$, then $${pct2}\\% \\text{ of } ${partial} = ${ans2}$` };
}

// ============================================================
// ALGEBRA (Stage 4 core)
// ============================================================
function _genAlgebraCore(rng, diff, allowedOps) {
    const maps = {
        Easy:   { 'solve': [0, 1, 2] },
        Medium: { 'solve': [0, 1, 2, 3], 'substitution': [4] },
        Hard:   { 'solve': [0, 1, 2], 'substitution': [3] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 2 : diff === 'Medium' ? 4 : 3);
    if (type === -1) return null;

    const v = rc(rng, ALGEBRA_VARS);
    const solveVerb = rc(rng, _solveVerbsFor(v));

    if (diff === 'Easy') {
        if (type === 0) {
            const ans = ri(rng, 1, 25), a = ri(rng, 2, 30);
            // ~40% subtraction variant
            if (rng() < 0.4) {
                if (rng() < 0.35) {
                    const clue = rc(rng, [
                        `A number decreased by $${a}$ equals $${ans - a}$. Find the number.`,
                        `When $${a}$ is subtracted from a number, the result is $${ans - a}$. What is the number?`,
                        `A number minus $${a}$ gives $${ans - a}$. Find the number.`,
                    ]);
                    return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans - a} + ${a} = ${ans}$` };
                }
                return { clue: `${solveVerb}\n$${v} - ${a} = ${ans - a}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans - a} + ${a} = ${ans}$` };
            }
            if (rng() < 0.35) {
                const clue = rc(rng, [
                    `A number increased by $${a}$ equals $${ans + a}$. Find the number.`,
                    `When $${a}$ is added to a number, the result is $${ans + a}$. What is the number?`,
                    `A number plus $${a}$ gives $${ans + a}$. Find the number.`,
                    `Think of a number. Add $${a}$. The answer is $${ans + a}$. What is the number?`,
                ]);
                return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans + a} - ${a} = ${ans}$` };
            }
            return { clue: `${solveVerb}\n$${v} + ${a} = ${ans + a}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans + a} - ${a} = ${ans}$` };
        }
        if (type === 1) {
            const a = ri(rng, 2, 12), ans = ri(rng, 2, 15);
            if (rng() < 0.35) {
                const clue = rc(rng, [
                    `A number multiplied by $${a}$ gives $${a * ans}$. Find the number.`,
                    `When a number is multiplied by $${a}$, the result is $${a * ans}$. What is the number?`,
                    `$${a}$ times a number equals $${a * ans}$. Find the number.`,
                    `Think of a number. Multiply it by $${a}$. The answer is $${a * ans}$. What is the number?`,
                ]);
                return { clue, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${a * ans} \\div ${a} = ${ans}$` };
            }
            return { clue: `${solveVerb}\n$${a}${v} = ${a * ans}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${a * ans} \\div ${a} = ${ans}$` };
        }
        // type 2: simple two-step ax + b = c
        const a2 = ri(rng, 2, 4), ans2 = ri(rng, 1, 8), b2 = ri(rng, 1, 10);
        const worked = `$${a2}${v} = ${a2 * ans2 + b2} - ${b2} = ${a2 * ans2}$, so $${v} = ${ans2}$`;
        return { clue: `${solveVerb}\n$${a2}${v} + ${b2} = ${a2 * ans2 + b2}$`, answer: String(ans2), answerDisplay: `$${v} = ${ans2}$`, worked };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const a = ri(rng, 2, 9), ans = ri(rng, 2, 18), b = ri(rng, 3, 30);
            const worked = `$${a}${v} = ${a * ans + b} - ${b} = ${a * ans}$, so $${v} = ${ans}$`;
            return { clue: `${solveVerb}\n$${a}${v} + ${b} = ${a * ans + b}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked };
        }
        if (type === 1) {
            const a = ri(rng, 2, 9), ans = ri(rng, 2, 18), b = ri(rng, 3, 20);
            const worked = `$${a}${v} = ${a * ans - b} + ${b} = ${a * ans}$, so $${v} = ${ans}$`;
            return { clue: `${solveVerb}\n$${a}${v} - ${b} = ${a * ans - b}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked };
        }
        if (type === 2) {
            // variables on both sides (moderate coefficients)
            const ans = ri(rng, 1, 10);
            const a = ri(rng, 3, 7), c = ri(rng, 1, a - 1), b = ri(rng, 2, 20);
            const d = (a - c) * ans + b;
            return { clue: `${solveVerb}\n$${a}${v} + ${b} = ${c}${v} + ${d}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${a - c}${v} = ${d} - ${b} = ${d - b}$. $${v} = ${d - b} \\div ${a - c} = ${ans}$` };
        }
        if (type === 3) {
            // word-problem solve (linear)
            const a3 = ri(rng, 2, 8), ans3 = ri(rng, 2, 15), b3 = ri(rng, 1, 25);
            const R3 = a3 * ans3 + b3;
            const wp3 = rc(rng, [
                `A number is multiplied by $${a3}$ then $${b3}$ is added, giving $${R3}$. Find the number.`,
                `I think of a number, multiply it by $${a3}$, then add $${b3}$. The result is $${R3}$. What is the number?`,
                `When a number is multiplied by $${a3}$ and $${b3}$ is added, the answer is $${R3}$. Find the number.`,
            ]);
            return { clue: wp3, answer: String(ans3), answerDisplay: `$${v} = ${ans3}$`, worked: `$${a3}${v} + ${b3} = ${R3}$. $${a3}${v} = ${R3} - ${b3} = ${a3 * ans3}$. $${v} = ${a3 * ans3} \\div ${a3} = ${ans3}$` };
        }
        // type 4: substitution y = ax + b
        const [fv, iv] = rc(rng, SUBST_PAIRS);
        const a4 = ri(rng, 2, 8), b4 = ri(rng, 1, 15), n4 = ri(rng, 1, 10);
        const subVerb = rc(rng, [
            `If $${fv} = ${a4}${iv} + ${b4}$, find $${fv}$ when $${iv} = ${n4}$`,
            `Evaluate $${fv} = ${a4}${iv} + ${b4}$ when $${iv} = ${n4}$`,
            `Calculate $${fv}$ given $${fv} = ${a4}${iv} + ${b4}$ and $${iv} = ${n4}$`,
            `Substitute $${iv} = ${n4}$ into $${fv} = ${a4}${iv} + ${b4}$`,
            `Find the value of $${fv}$ if $${fv} = ${a4}${iv} + ${b4}$ and $${iv} = ${n4}$`,
        ]);
        return { clue: subVerb, answer: String(a4 * n4 + b4), worked: `$${fv} = ${a4}(${n4}) + ${b4} = ${a4 * n4} + ${b4} = ${a4 * n4 + b4}$` };
    }
    // Hard (Core, up to 3 steps): unknowns on both sides with brackets, a bracket
    // equation, or one algebraic fraction. Negative solutions come from the signs.
    if (type === 0) {
        // unknowns on both sides, with a bracket on the left: a(v + b) = cv + d
        const ans = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 12);
        const a = ri(rng, 3, 9), c = ri(rng, 1, a - 1), ab = ri(rng, 1, 8);
        const db = a * ab + (a - c) * ans;
        return { clue: `${solveVerb}\n$${a}(${v} + ${ab}) = ${c}${v} + ${db}$`, answer: String(ans), answerDisplay: `$${v} = ${ans}$`, worked: `$${a}${v} + ${a * ab} = ${c}${v} + ${db}$. $${a - c}${v} = ${db} - ${a * ab} = ${db - a * ab}$. $${v} = ${db - a * ab} \\div ${a - c} = ${ans}$` };
    }
    if (type === 1) {
        // bracket equation: a(v + b) = c
        const a1 = ri(rng, 2, 6), ans1 = ri(rng, 1, 10), b1 = ri(rng, 1, 8);
        const rhs = a1 * (ans1 + b1);
        return { clue: `${solveVerb}\n$${a1}(${v} + ${b1}) = ${rhs}$`, answer: String(ans1), answerDisplay: `$${v} = ${ans1}$`, worked: `$${v} + ${b1} = ${rhs} \\div ${a1} = ${ans1 + b1}$. $${v} = ${ans1 + b1} - ${b1} = ${ans1}$` };
    }
    if (type === 2) {
        // one algebraic fraction: (k v + b) / a = c, so k v = a c - b, then v = (a c - b) / k
        const k = ri(rng, 2, 5), a2 = ri(rng, 2, 6), ans2 = rng() < 0.4 ? -ri(rng, 1, 9) : ri(rng, 1, 12);
        const c2 = ri(rng, -6, 10);
        const b2 = a2 * c2 - k * ans2;
        if (b2 === 0) return null;
        const bs = b2 < 0 ? `- ${-b2}` : `+ ${b2}`;
        const ac = a2 * c2;
        return { clue: `${solveVerb}\n$\\dfrac{${k}${v} ${bs}}{${a2}} = ${c2}$`, answer: String(ans2), answerDisplay: `$${v} = ${ans2}$`,
            worked: `Multiply by $${a2}$: $${k}${v} ${bs} = ${ac}$. Then $${k}${v} = ${ac} ${b2 < 0 ? `+ ${-b2}` : `- ${b2}`} = ${k * ans2}$, so $${v} = ${ans2}$` };
    }
    // type 3: quadratic substitution
    const [fv, iv] = rc(rng, SUBST_PAIRS);
    const a3 = ri(rng, 1, 4), b3 = ri(rng, 1, 15), n3 = ri(rng, 2, 6);
    const coeff = a3 === 1 ? '' : String(a3);
    const subVerb = rc(rng, [
        `If $${fv} = ${coeff}${iv}^2 + ${b3}$, find $${fv}$ when $${iv} = ${n3}$`,
        `Evaluate $${fv} = ${coeff}${iv}^2 + ${b3}$ when $${iv} = ${n3}$`,
        `Calculate $${fv}$ given $${fv} = ${coeff}${iv}^2 + ${b3}$ and $${iv} = ${n3}$`,
        `Substitute $${iv} = ${n3}$ into $${fv} = ${coeff}${iv}^2 + ${b3}$`,
    ]);
    return { clue: subVerb, answer: String(a3 * n3 * n3 + b3), worked: `$${fv} = ${coeff}(${n3})^2 + ${b3} = ${a3 * n3 * n3} + ${b3} = ${a3 * n3 * n3 + b3}$` };
}

// ============================================================
// EQUATIONS — granular linear-equation types (NESA Equations
// focus area: MA4-EQU-C-01 / MA5-EQU-C-01). Breaks the broad
// "solve" skill into one-step / two-step / both-sides / brackets,
// adds fraction equations (Stage 5), and a "substitution" type
// where known values are substituted into a formula or
// relationship and the remaining unknown is then solved for.
// ============================================================

// Largest square dividing n → simplest surd √n = k√rad.
function _surd(n) {
    let k = 1, rad = n;
    for (let f = 2; f * f <= rad; f++) {
        while (rad % (f * f) === 0) { rad /= f * f; k *= f; }
    }
    return { k, rad };           // n = k²·rad, √n = k√rad
}
function _surdStr(k, rad) {
    if (rad === 1) return `${k}`;
    return k === 1 ? `\\sqrt{${rad}}` : `${k}\\sqrt{${rad}}`;
}

// Plain-text surd for answer keys: "√15" and "2√15" (never "1√15").
function _surdPlain(k, rad) {
    return k === 1 ? `√${rad}` : `${k}√${rad}`;
}

// Roots (p ± k√rad)/a in fully reduced form: divide p, k and a by their common gcd,
// then drop a denominator of 1. Returns the answer key string and the LaTeX.
// Requires a > 0 and rad square-free (so √rad is already in simplest form).
function _surdRoots(p, k, rad, a) {
    const g = gcd(gcd(Math.abs(p), k), a);
    const P = p / g, K = k / g, A = a / g;
    const surd = _surdStr(K, rad);
    const key = A === 1 ? `${P}±${K}√${rad}` : `(${P}±${K}√${rad})/${A}`;
    const tex = A === 1
        ? (P === 0 ? `\\pm ${surd}` : `${P} \\pm ${surd}`)
        : `\\dfrac{${P === 0 ? '' : `${P} `}\\pm ${surd}}{${A}}`;
    return { key, tex };
}

// "(2x - 3)" style binomial: coefficient of the variable (1 is implicit) and a
// non-zero constant, with the sign spaced so it never prints as "+ -3".
function _binomStr(coef, v, k) {
    return `(${coef === 1 ? '' : coef}${v} ${k < 0 ? '-' : '+'} ${Math.abs(k)})`;
}
// Number to exactly 2 d.p. without a negative zero ("-0.00").
function _n2(v) { return fixedHU((Math.abs(v) < 0.005 ? 0 : Math.round(v * 100) / 100), 2); }
// True when a value sits close enough to a rounding boundary that a student's
// answer could legitimately differ by 0.01 (keeps 2 d.p. answers unambiguous).
function _nearTie(v, dp = 2) {
    const f = Math.abs(v) * Math.pow(10, dp);
    return Math.abs((f - Math.floor(f)) - 0.5) < 0.04;
}
// Real roots of ax² + bx + c = 0 in ascending order.
function _quadRoots(a, b, c) {
    const d = b * b - 4 * a * c;
    if (d < 0) return [];
    if (d === 0) return [-b / (2 * a)];
    const sq = Math.sqrt(d);
    return [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].sort((x, y) => x - y);
}
const _pointStr = (x, y) => `(${x},${y})`;

// Completing the square (MA5-EQU / Stage 5.2–5.3).
//   Easy   — complete the square on x² + bx (even b)
//   Medium — write x² + bx + c as (x + p)² + q, or solve with integer roots
//   Hard   — a ≠ 1 (form a(x + p)² + q, or solve), or monic with surd roots
function _genCompleteSquare(rng, diff) {
    const sgn = (k) => `${k < 0 ? '-' : '+'} ${Math.abs(k)}`;
    const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
    const sqForm = (a, p, q) => `${a === 1 ? '' : a}(x ${sgn(p)})^2 ${sgn(q)}`;
    const sqAns = (a, p, q) => `${a === 1 ? '' : a}(x${p < 0 ? '-' : '+'}${Math.abs(p)})^2${q < 0 ? '-' : '+'}${Math.abs(q)}`;

    if (diff === 'Easy') {
        // Half the x-coefficient runs over ±1 to ±15 (30 values) and eight wordings: 240 questions.
        const half = ri(rng, 1, 15) * (rng() < 0.75 ? 1 : -1);
        const b = 2 * half;
        const sq = half * half;
        return {
            clue: rc(rng, [
                `Complete the square:\n$x^2 ${sgn(b)}x$`,
                `Complete the square of $x^2 ${sgn(b)}x$.`,
                `Complete the square for $x^2 ${sgn(b)}x$.`,
                `Complete the square of the expression $x^2 ${sgn(b)}x$.`,
                `Complete the square, giving $x^2 ${sgn(b)}x$ in completed square form.`,
                `Complete the square and express $x^2 ${sgn(b)}x$ as a single squared term plus a constant.`,
                `Complete the square of $x^2 ${sgn(b)}x$ in full.`,
                `Complete the square for the expression $x^2 ${sgn(b)}x$ and state the result.`,
            ]),
            answer: `(x${half < 0 ? '-' : '+'}${Math.abs(half)})^2-${sq}`,
            answerDisplay: `$(x ${sgn(half)})^2 - ${sq}$`,
            worked: `Half of $${b}$ is $${half}$, so $x^2 ${sgn(b)}x = (x ${sgn(half)})^2 - ${sq}$`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // x² + bx + c written as (x + p)² + q
            const p = nz(1, 6);
            const b = 2 * p;
            let c = ri(rng, -9, 9);
            if (c === p * p) c += 1;
            const q = c - p * p;
            return {
                clue: `Write $${polyStr([[1, 'x^2'], [b, 'x'], [c, '']])}$ in the form $(x + p)^2 + q$.`,
                answer: sqAns(1, p, q),
                answerDisplay: `$${sqForm(1, p, q)}$`,
                worked: `$x^2 ${sgn(b)}x ${sgn(c)} = (x ${sgn(p)})^2 - ${p * p} ${sgn(c)} = ${sqForm(1, p, q)}$`,
            };
        }
        // solve by completing the square, integer roots (b even)
        const r1 = ri(rng, -7, 3), r2 = r1 + 2 * ri(rng, 1, 4);
        const b = -(r1 + r2), c = r1 * r2;
        if (b === 0) return _genCompleteSquare(rng, diff);
        const p = b / 2, k = (r2 - r1) / 2;
        return {
            clue: `Solve by completing the square:\n$${polyStr([[1, 'x^2'], [b, 'x'], [c, '']])} = 0$`,
            answer: `x=${r1},${r2}`,
            answerDisplay: `$x = ${r1}$ or $x = ${r2}$`,
            worked: `$(x ${sgn(p)})^2 = ${p * p} ${sgn(-c)} = ${k * k} \\Rightarrow x ${sgn(p)} = \\pm ${k} \\Rightarrow x = ${r1}, ${r2}$`,
        };
    }

    // Hard
    const v = rng();
    if (v < 0.34) {
        // a(x + p)² + q for a ≠ 1
        const a = ri(rng, 2, 4), p = nz(1, 5);
        const b = 2 * a * p;
        let c = ri(rng, -9, 9);
        if (c === a * p * p) c += 1;
        const q = c - a * p * p;
        return {
            clue: `Write $${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])}$ in the form $a(x + p)^2 + q$.`,
            answer: sqAns(a, p, q),
            answerDisplay: `$${sqForm(a, p, q)}$`,
            worked: `$${a}(x^2 ${sgn(2 * p)}x) ${sgn(c)} = ${a}(x ${sgn(p)})^2 - ${a * p * p} ${sgn(c)} = ${sqForm(a, p, q)}$`,
        };
    }
    if (v < 0.67) {
        // non-monic equation: divide through by a, complete the square, surd roots
        const a = rc(rng, [2, 3]), p = nz(1, 4);
        const b = 2 * a * p;
        const c = nz(1, 8);
        const D = a * p * p - c;                     // a(x + p)² = D
        const { k, rad } = _surd(a * D);
        if (D <= 0 || rad === 1 || gcd(k, a) !== 1) return _genCompleteSquare(rng, diff);
        const num = -p * a;
        return {
            clue: `Solve by completing the square, leaving your answer in simplest surd form:\n$${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])} = 0$`,
            answer: `(${num} ± ${_surdPlain(k, rad)})/${a}`,
            answerDisplay: `$x = \\dfrac{${num} \\pm ${_surdStr(k, rad)}}{${a}}$`,
            worked: `Divide by $${a}$ and complete the square: $(x ${sgn(p)})^2 = \\dfrac{${D}}{${a}}$, so $x = ${-p} \\pm \\dfrac{\\sqrt{${a * D}}}{${a}} = \\dfrac{${num} \\pm ${_surdStr(k, rad)}}{${a}}$`,
        };
    }
    // monic with surd roots: x² + bx + c = 0, b even
    const half = ri(rng, 1, 6);
    const b = 2 * half;
    let c, disc;
    do { c = ri(rng, -8, half * half - 1); disc = half * half - c; }
    while (disc <= 0 || Number.isInteger(Math.sqrt(disc)));
    const { k, rad } = _surd(disc);
    const bStr = `+ ${b}`, cStr = c < 0 ? `- ${-c}` : `+ ${c}`;
    return {
        clue: `Solve by completing the square, leaving your answer in simplest surd form:\n$x^2 ${bStr}x ${cStr} = 0$`,
        answer: `-${half} ± ${_surdPlain(k, rad)}`,
        answerDisplay: `$x = -${half} \\pm ${_surdStr(k, rad)}$`,
        worked: `$(x + ${half})^2 = ${half * half} - (${c}) = ${disc}$, so $${eqChain('x', `-${half} \\pm \\sqrt{${disc}}`, `-${half} \\pm ${_surdStr(k, rad)}`)}$`,
    };
}

// Quadratic formula (Stage 5.2–5.3).
//   Easy   — a = 1, integer roots
//   Medium — exact surd answers, or decimals to 2 d.p.
//   Hard   — discriminant and number of solutions, rearrange first, or
//            "solve or state no real solutions" with a > 1
function _genQuadFormula(rng, diff) {
    const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
    const eqn = (a, b, c) => polyStr([[a, 'x^2'], [b, 'x'], [c, '']]);
    const decimalQ = (a, b, c, clue) => {
        const [lo, hi] = _quadRoots(a, b, c);
        if (_nearTie(lo) || _nearTie(hi)) return null;
        const sl = _n2(lo), sh = _n2(hi);
        return {
            clue,
            answer: `x=${sl},${sh}`,
            answerDisplay: `$x \\approx ${sl}$ or $x \\approx ${sh}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(${a})(${c})}}{2(${a})} = \\dfrac{${-b} \\pm \\sqrt{${b * b - 4 * a * c}}}{${2 * a}}$, so $x \\approx ${sl}$ or $x \\approx ${sh}$`,
        };
    };
    const nonSquare = (d) => d > 0 && !Number.isInteger(Math.sqrt(d));

    if (diff === 'Easy') {
        let r1 = nz(1, 6), r2 = nz(1, 6);
        if (r1 === r2) r2 = -r2;
        const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
        const b = -(r1 + r2), c = r1 * r2;
        return {
            clue: `Use the quadratic formula to solve:\n$${eqn(1, b, c)} = 0$`,
            answer: `x=${lo},${hi}`,
            answerDisplay: `$x = ${lo}$ or $x = ${hi}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(1)(${c})}}{2} = \\dfrac{${-b} \\pm \\sqrt{${b * b - 4 * c}}}{2}$, so $x = ${lo}$ or $x = ${hi}$`,
        };
    }

    if (diff === 'Medium' && rng() < 0.5) {
        // exact answers in surd form
        const a = ri(rng, 1, 3);
        let b, c, disc, guard = 0;
        do {
            b = ri(rng, -7, 7);
            c = ri(rng, -6, 6);
            disc = b * b - 4 * a * c;
            guard++;
        } while ((disc <= 0 || Number.isInteger(Math.sqrt(disc))) && guard < 60);
        if (disc <= 0 || Number.isInteger(Math.sqrt(disc))) { b = 5; c = -2; disc = b * b - 4 * a * c; }
        const { k, rad } = _surd(disc);
        const roots = _surdRoots(-b, k, rad, 2 * a);
        // working: √disc → k√rad (simplest surd), then cancel the common factor
        const simpleSurd = k === 1 ? `\\sqrt{${rad}}` : `${k}\\sqrt{${rad}}`;
        return {
            clue: `Use the quadratic formula to solve, giving exact answers:\n$${eqn(a, b, c)} = 0$`,
            answer: roots.key,
            answerDisplay: `$x = ${roots.tex}$`,
            worked: `$x = \\dfrac{${-b} \\pm \\sqrt{(${b})^2 - 4(${a})(${c})}}{2(${a})} = \\dfrac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}} = \\dfrac{${-b} \\pm ${simpleSurd}}{${2 * a}} = ${roots.tex}$`,
        };
    }
    if (diff === 'Medium') {
        const a = ri(rng, 1, 3), b = nz(1, 9), c = nz(1, 8);
        if (!nonSquare(b * b - 4 * a * c)) return _genQuadFormula(rng, diff);
        return decimalQ(a, b, c, `Use the quadratic formula to solve, correct to 2 decimal places:\n$${eqn(a, b, c)} = 0$`)
            || _genQuadFormula(rng, diff);
    }

    // Hard
    const v = rng();
    if (v < 0.34) {
        // discriminant and the number of real solutions
        const kind = rc(rng, ['none', 'one', 'two']);
        let a, b, c;
        if (kind === 'one') {
            const kk = ri(rng, 1, 2), u = ri(rng, 1, 3), w = ri(rng, 1, 3);
            a = kk * u * u; c = kk * w * w; b = 2 * kk * u * w * (rng() < 0.5 ? 1 : -1);
        } else {
            let guard = 0;
            do {
                a = ri(rng, 1, 4) * (rng() < 0.7 ? 1 : -1); b = nz(1, 9); c = nz(1, 8); guard++;
            } while (guard < 60 && (kind === 'none' ? b * b - 4 * a * c >= 0 : b * b - 4 * a * c <= 0));
        }
        const disc = b * b - 4 * a * c;
        const n = disc < 0 ? 'no real solutions' : disc === 0 ? 'one real solution' : 'two real solutions';
        const bp = b < 0 ? `(${b})` : `${b}`, cp = c < 0 ? `(${c})` : `${c}`;
        return {
            clue: `Calculate the discriminant of $${eqn(a, b, c)} = 0$ and state how many real solutions it has.`,
            answer: `${disc}, ${n}`,
            answerDisplay: `$\\Delta = ${disc}$, so ${n}`,
            worked: `$\\Delta = b^2 - 4ac = ${bp}^2 - 4(${a})(${cp}) = ${disc}$. ${disc < 0 ? 'Negative' : disc === 0 ? 'Zero' : 'Positive'} discriminant: ${n}.`,
        };
    }
    if (v < 0.67) {
        // rearrange to ax² + bx + c = 0 first:  a x² = b x + c  →  a x² − b x − c = 0
        const a = ri(rng, 1, 3), b = nz(1, 6), c = nz(1, 8);
        if (!nonSquare(b * b + 4 * a * c)) return _genQuadFormula(rng, diff);
        const q = decimalQ(a, -b, -c,
            `Rearrange, then use the quadratic formula to solve, correct to 2 decimal places:\n$${a === 1 ? '' : a}x^2 = ${polyStr([[b, 'x'], [c, '']])}$`);
        if (!q) return _genQuadFormula(rng, diff);
        q.worked = `$${eqn(a, -b, -c)} = 0$. ` + q.worked;
        return q;
    }
    // solve, or state that there are no real solutions
    const a = ri(rng, 2, 5), b = nz(1, 9), c = nz(1, 9);
    const disc = b * b - 4 * a * c;
    const clue = `Solve $${eqn(a, b, c)} = 0$ using the quadratic formula, correct to 2 decimal places. If there are no real solutions, say so.`;
    if (disc < 0) {
        return { clue, answer: 'no real solutions', answerDisplay: 'No real solutions',
            worked: `$\\Delta = (${b})^2 - 4(${a})(${c}) = ${disc} < 0$, so there are no real solutions.` };
    }
    if (!nonSquare(disc)) return _genQuadFormula(rng, diff);
    return decimalQ(a, b, c, clue) || _genQuadFormula(rng, diff);
}

// Simultaneous equations with a curve (Stage 5.2–5.3): a line with a parabola
// y = x² + q or with a circle x² + y² = r².
//   Easy   — y = x² with positive integer roots (x-values), or a circle cut by x = k / y = k
//   Medium — both intersection points (integer), parabola or circle with an oblique line
//   Hard   — tangent (one point), no real solution, or non-integer points to 2 d.p.
const _CIRCLE_RADII = [5, 10, 13, 15, 17, 25];
function _latticePoints(r) {
    const pts = [];
    for (let x = -r; x <= r; x++) {
        const y2 = r * r - x * x, y = Math.round(Math.sqrt(y2));
        if (y * y === y2) { pts.push([x, y]); if (y !== 0) pts.push([x, -y]); }
    }
    return pts;
}
function _genSimultaneousNonlinear(rng, diff) {
    const lineStr = (m, c) => polyStr([[m, 'x'], [c, '']]);
    const ptsAns = (pts) => pts.map(([x, y]) => _pointStr(x, y)).join(',');
    const ptsDisp = (pts) => pts.map(([x, y]) => `(${x}, ${y})`).join(' and ');
    const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
    const parab = (q) => `y = x^2${q === 0 ? '' : q < 0 ? ` - ${-q}` : ` + ${q}`}`;
    const sg = (k) => `${k < 0 ? '-' : '+'} ${Math.abs(k)}`;
    const quadTxt = (A, B, C) => `${A === 1 ? '' : A}x^2 ${B === 0 ? '' : `${B < 0 ? '-' : '+'} ${Math.abs(B) === 1 ? '' : Math.abs(B)}x `}${sg(C)}`;

    // circle cut by an axis-parallel line with integer points
    const axisCircle = () => {
        const r = rc(rng, _CIRCLE_RADII);
        const pts = _latticePoints(r).filter(([x, y]) => x !== 0 && y !== 0);
        const [x0, y0] = rc(rng, pts);
        const vertical = rng() < 0.5;
        const hit = vertical ? [[x0, y0], [x0, -y0]].sort((a, b) => a[1] - b[1])
            : [[x0, y0], [-x0, y0]].sort((a, b) => a[0] - b[0]);
        return {
            clue: `${rc(rng, ['Solve simultaneously to find the points of intersection', 'Solve these equations simultaneously to find the points of intersection',
                'Find where the circle and line meet by solving simultaneously', 'Solve simultaneously to find the coordinates of the intersection points'])}:\n$x^2 + y^2 = ${r * r}$\n$${vertical ? `x = ${x0}` : `y = ${y0}`}$`,
            answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
            worked: vertical
                ? `Substitute $x = ${x0}$: $y^2 = ${r * r} - ${x0 * x0} = ${y0 * y0}$, so $y = \\pm ${Math.abs(y0)}$.`
                : `Substitute $y = ${y0}$: $x^2 = ${r * r} - ${y0 * y0} = ${x0 * x0}$, so $x = \\pm ${Math.abs(x0)}$.`,
        };
    };

    if (diff === 'Easy') {
        if (rng() < 0.5) return axisCircle();
        let r1 = ri(rng, 1, 5), r2 = ri(rng, 1, 5);
        if (r1 === r2) r2 = r1 % 5 + 1;
        const m = r1 + r2, c = -r1 * r2;
        const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
        const line = lineStr(m, c);
        return {
            clue: `${rc(rng, ['Solve simultaneously, finding the $x$-coordinates of the intersection points', 'Solve these equations simultaneously and give the $x$-coordinates of the intersection points',
                'Find the $x$-coordinates where the parabola meets the line, solving simultaneously', 'Solve simultaneously for the $x$-values where the curve and line meet'])}:\n$y = x^2$\n$y = ${line}$`,
            answer: `x=${lo},${hi}`,
            answerDisplay: `$x = ${lo}$ or $x = ${hi}$`,
            worked: `$x^2 = ${line} \\Rightarrow x^2 - ${m}x + ${-c} = 0 \\Rightarrow (x - ${lo})(x - ${hi}) = 0$`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.55) {
            // parabola y = x² + q and a line through two integer points
            const q = ri(rng, -5, 5);
            let r1 = ri(rng, -4, 4), r2 = ri(rng, -4, 4);
            if (r1 === r2) r2 = r1 === 4 ? -4 : r1 + 1;
            const m = r1 + r2, n = q - r1 * r2;
            const hit = [r1, r2].sort((a, b) => a - b).map(x => [x, x * x + q]);
            return {
                clue: `Solve simultaneously to find both points of intersection:\n$${parab(q)}$\n$y = ${lineStr(m, n)}$`,
                answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
                worked: `$x^2 ${sg(q)} = ${lineStr(m, n)}$ gives $${quadTxt(1, -m, q - n)} = 0$, so $x = ${hit[0][0]}$ or $x = ${hit[1][0]}$; substitute to find $y$.`,
            };
        }
        // circle and an oblique line through two lattice points
        for (let t = 0; t < 40; t++) {
            const r = rc(rng, _CIRCLE_RADII);
            const pts = _latticePoints(r);
            const P = rc(rng, pts), Q = rc(rng, pts);
            if (P[0] === Q[0]) continue;
            const dy = Q[1] - P[1], dx = Q[0] - P[0];
            if (dy % dx !== 0) continue;
            const m = dy / dx, c = P[1] - m * P[0];
            if (m === 0 || Math.abs(m) > 4 || Math.abs(c) > 12) continue;
            const hit = [P, Q].sort((a, b) => a[0] - b[0]);
            return {
                clue: `Solve simultaneously to find both points of intersection:\n$x^2 + y^2 = ${r * r}$\n$y = ${lineStr(m, c)}$`,
                answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
                worked: `Substitute $y = ${lineStr(m, c)}$ into $x^2 + y^2 = ${r * r}$ and solve the quadratic in $x$: $x = ${hit[0][0]}$ or $x = ${hit[1][0]}$.`,
            };
        }
        return axisCircle();
    }

    // Hard
    const v = rng();
    if (v < 0.25) {
        if (rng() < 0.7) {
            // tangent line to the parabola y = x² + q
            const t = ri(rng, -4, 4), q = ri(rng, -4, 4);
            const m = 2 * t, n = q - t * t;
            const hit = [[t, t * t + q]];
            return {
                clue: `The line $y = ${lineStr(m, n)}$ touches the parabola $${parab(q)}$ at exactly one point. Find the point of contact.`,
                answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
                worked: `$x^2 ${sg(q)} = ${lineStr(m, n)}$ gives $${quadTxt(1, -m, q - n)} = 0$, which is $(x ${t < 0 ? '+' : '-'} ${Math.abs(t)})^2 = 0$, so $x = ${t}$ is a repeated root.`,
            };
        }
        // horizontal / vertical tangent to a circle
        const r = ri(rng, 2, 9), sign = rng() < 0.5 ? 1 : -1;
        const vertical = rng() < 0.5;
        const hit = vertical ? [[sign * r, 0]] : [[0, sign * r]];
        return {
            clue: `The line $${vertical ? 'x' : 'y'} = ${sign * r}$ touches the circle $x^2 + y^2 = ${r * r}$ at exactly one point. Find the point of contact.`,
            answer: ptsAns(hit), answerDisplay: `$${ptsDisp(hit)}$`,
            worked: `Substitute: $${vertical ? 'y' : 'x'}^2 = ${r * r} - ${r * r} = 0$, so $${vertical ? 'y' : 'x'} = 0$.`,
        };
    }
    const noRoots = v < 0.5;
    const useCircle = rng() < 0.45;
    const bad = (d) => (noRoots ? d >= 0 : (d <= 0 || Number.isInteger(Math.sqrt(d))));
    if (!useCircle) {
        const q = ri(rng, -4, 4);
        let m, n, d, guard = 0;
        do { m = ri(rng, -6, 6); n = ri(rng, -6, 6); d = m * m - 4 * (q - n); guard++; }
        while (guard < 80 && bad(d));
        if (bad(d)) return _genSimultaneousNonlinear(rng, diff);
        const lineEq = `y = ${lineStr(m, n)}`;
        if (noRoots) {
            return {
                clue: `Solve simultaneously, or state that there is no real solution:\n$${parab(q)}$\n$${lineEq}$`,
                answer: 'no real solutions', answerDisplay: 'No real solutions',
                worked: `$${quadTxt(1, -m, q - n)} = 0$ has $\\Delta = ${d} < 0$, so the line and parabola never meet.`,
            };
        }
        const xs = _quadRoots(1, -m, q - n);
        const hit = xs.map(x => [x, m * x + n]);
        if (hit.some(([x, y]) => _nearTie(x) || _nearTie(y))) return _genSimultaneousNonlinear(rng, diff);
        return {
            clue: `Solve simultaneously, giving the points of intersection correct to 2 decimal places:\n$${parab(q)}$\n$${lineEq}$`,
            answer: hit.map(([x, y]) => _pointStr(_n2(x), _n2(y))).join(','),
            answerDisplay: `$${hit.map(([x, y]) => `(${_n2(x)}, ${_n2(y)})`).join(' and ')}$`,
            worked: `$${quadTxt(1, -m, q - n)} = 0$ gives $x \\approx ${_n2(xs[0])}$ or $x \\approx ${_n2(xs[1])}$; substitute into the line to find $y$.`,
        };
    }
    // circle x² + y² = r² and y = mx + c
    const r = ri(rng, 3, 8);
    let m, c, A, B, C, d, guard = 0;
    do {
        m = rc(rng, [1, -1, 2, -2, 3]); c = nz(1, 9);
        A = 1 + m * m; B = 2 * m * c; C = c * c - r * r; d = B * B - 4 * A * C; guard++;
    } while (guard < 80 && bad(d));
    if (bad(d)) return _genSimultaneousNonlinear(rng, diff);
    const lineEq = `y = ${lineStr(m, c)}`;
    if (noRoots) {
        return {
            clue: `Solve simultaneously, or state that there is no real solution:\n$x^2 + y^2 = ${r * r}$\n$${lineEq}$`,
            answer: 'no real solutions', answerDisplay: 'No real solutions',
            worked: `Substituting gives $${quadTxt(A, B, C)} = 0$ with $\\Delta = ${d} < 0$, so the line misses the circle.`,
        };
    }
    const xs = _quadRoots(A, B, C);
    const hit = xs.map(x => [x, m * x + c]);
    if (hit.some(([x, y]) => _nearTie(x) || _nearTie(y))) return _genSimultaneousNonlinear(rng, diff);
    return {
        clue: `Solve simultaneously, giving the points of intersection correct to 2 decimal places:\n$x^2 + y^2 = ${r * r}$\n$${lineEq}$`,
        answer: hit.map(([x, y]) => _pointStr(_n2(x), _n2(y))).join(','),
        answerDisplay: `$${hit.map(([x, y]) => `(${_n2(x)}, ${_n2(y)})`).join(' and ')}$`,
        worked: `Substituting gives $${quadTxt(A, B, C)} = 0$, so $x \\approx ${_n2(xs[0])}$ or $x \\approx ${_n2(xs[1])}$; substitute into the line to find $y$.`,
    };
}

// Equations / simultaneous: set in contexts (the Algebra option keeps the bare pairs of
// equations, so the two sets differ). Each kind keeps the clue shape the progression
// tests parse: Easy = two linear equations, Medium = one equation multiplied first,
// Hard = a worded set-up or a rearrangement / two-way multiplication.
function _genEquationsSimultaneous(rng, diff) {
    const sol = (x, y) => ({ answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$` });
    const sgn = (k) => (k < 0 ? `- ${-k}` : `+ ${k}`);

    if (diff === 'Easy') {
        if (rng() < 0.3) {
            // graphical: read the intersection of two plotted lines
            const x = ri(rng, -4, 4), y = ri(rng, -4, 4);
            const SL = [-3, -2, -1, 1, 2, 3];
            const m1 = rc(rng, SL);
            let m2 = rc(rng, SL); if (m1 === m2) m2 = -m1;
            const c1 = y - m1 * x, c2 = y - m2 * x;
            if (Math.abs(c1) > 9 || Math.abs(c2) > 9) return _genEquationsSimultaneous(rng, diff);
            const e1 = _linEqStr(m1, c1).full, e2 = _linEqStr(m2, c2).full;
            return { clue: `The lines $y = ${e1}$ and $y = ${e2}$ are plotted on the grid. Read the point where they meet to solve the pair of equations.`,
                answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$`,
                worked: `The lines cross at $(${x}, ${y})$, so $x = ${x}$ and $y = ${y}$.`,
                diagram: { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -8, yMax: 8,
                    lines: [{ m: m1, c: c1, label: `y = ${e1}` }, { m: m2, c: c2, label: `y = ${e2}`, color: 'm' }], points: [[x, y, undefined]] } };
        }
        if (rng() < 0.5) {
            // Each equation has a meaning in the story: the pair costs $a altogether (x + y)
            // and a muffin costs $b more than a scone (x - y).
            const x = ri(rng, 2, 9), y = ri(rng, 1, x - 1), a = x + y, b = x - y;
            const lead = rc(rng, [
                `A café sells muffins for $x$ dollars and scones for $y$ dollars. A muffin and a scone together cost $\\$${a}$, and a muffin costs $\\$${b}$ more than a scone. Find both prices:`,
                `A muffin costs $x$ dollars and a scone costs $y$ dollars. Together they cost $\\$${a}$, and the muffin costs $\\$${b}$ more than the scone. Solve for both prices:`,
            ]);
            return { clue: `${lead}\n$x + y = ${a}$\n$x - y = ${b}$`, ...sol(x, y),
                worked: `Add the equations: $2x = ${a + b}$, so $x = ${x}$; then $y = ${a} - ${x} = ${y}$` };
        }
        const x = ri(rng, 1, 8), c = ri(rng, 1, 6), y = x + c, a = x + y;
        // Both equations mean something here: there are c more of the second kind than the first,
        // and a in total.
        const lead = rc(rng, [
            `A garden has $x$ rose bushes and $y$ tulip bushes. There are $${c}$ more tulip bushes than rose bushes, and $${a}$ bushes altogether. Solve for $x$ and $y$:`,
            `A class has $x$ boys and $y$ girls. There are $${c}$ more girls than boys, and $${a}$ students altogether. Find the number of each:`,
        ]);
        return { clue: `${lead}\n$y = x ${sgn(c)}$\n$x + y = ${a}$`, ...sol(x, y),
            worked: `Substitute $y = x ${sgn(c)}$ into $x + y = ${a}$: $2x ${sgn(c)} = ${a}$, so $x = ${x}$ and $y = ${x} ${sgn(c)} = ${y}$` };
    }

    if (diff === 'Medium') {
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const k = rc(rng, [2, 3]), a = rc(rng, [1, 2, 4, 5].filter(v => v !== k));
        const P = a * x + k * y, Q = x + y;
        // No story here: the equations are abstract, so the clue just asks for the solution.
        const lead = rc(rng, [
            'Solve these simultaneous equations:',
            'Solve simultaneously:',
            'Find $x$ and $y$ by solving these equations together:',
        ]);
        const first = `$${a === 1 ? '' : a}x + ${k}y = ${P}$`, second = `$x + y = ${Q}$`;
        const eqs = rng() < 0.5 ? `${second}\n${first}` : `${first}\n${second}`;
        return { clue: `${lead}\n${eqs}`, ...sol(x, y),
            worked: `Multiply $x + y = ${Q}$ by ${k}: $${k}x + ${k}y = ${k * Q}$; subtract from the first: $${a - k}x = ${P - k * Q}$, so $x = ${x}$ and $y = ${y}$` };
    }

    // Hard: one of six set-ups
    const kind = ri(rng, 0, 5);
    if (kind === 0) {
        const x = ri(rng, 2, 12), y = ri(rng, 2, 12);
        const pA = rc(rng, [6, 8, 10, 12]), pS = rc(rng, [3, 4, 5]), N = x + y, T = pA * x + pS * y;
        return { clue: `Adult tickets cost \\$${pA} and child tickets cost \\$${pS}. A total of ${N} tickets were sold for \\$${T}. Find the number of adult tickets, $x$, and child tickets, $y$.`,
            ...sol(x, y), worked: `$x + y = ${N}$ and $${pA}x + ${pS}y = ${T}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 1) {
        const x = ri(rng, 2, 9), y = ri(rng, 2, 9), N = x + y, V = 5 * x + 10 * y;
        return { clue: `A purse holds ${N} coins, all of them 5 cent or 10 cent coins, worth ${V} cents in total. Find $x$, the number of 5 cent coins, and $y$, the number of 10 cent coins.`,
            ...sol(x, y), worked: `$x + y = ${N}$ and $5x + 10y = ${V}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 2) {
        const y = ri(rng, 4, 15), N = ri(rng, 1, 6), x = 2 * y + N, S = x + y;
        return { clue: `The sum of their ages is ${S}. In ${N} ${N === 1 ? 'year' : 'years'}, the older person will be twice as old as the younger. Let $x$ be the older person's age and $y$ the younger person's age. Find $x$ and $y$.`,
            ...sol(x, y), worked: `$x + y = ${S}$ and $x - 2y = ${N}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 3) {
        const [a, b, L] = rc(rng, [[2, 3, 6], [3, 4, 12], [2, 5, 10]]);
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8), p = (L / a) * x + (L / b) * y, S = x + y;
        return { clue: `Solve simultaneously:\n$\\dfrac{x}{${a}} + \\dfrac{y}{${b}} = \\dfrac{${p}}{${L}}$\n$x + y = ${S}$`,
            ...sol(x, y), worked: `Multiply by ${L}: $${L / a}x + ${L / b}y = ${p}$ with $x + y = ${S}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (kind === 4) {
        const x = ri(rng, 2, 6), m = rc(rng, [2, 3]), a = ri(rng, 1, m * x - 1), y = m * x - a, S = x + y;
        return { clue: `Solve simultaneously:\n$y + ${a} = ${m}x$\n$x + y = ${S}$`,
            ...sol(x, y), worked: `Rearrange the first equation to $y = ${m}x ${sgn(-a)}$, then substitute into $x + y = ${S}$: $${m + 1}x ${sgn(-a)} = ${S}$, so $x = ${x}$ and $y = ${y}$` };
    }
    const x = ri(rng, 1, 6), y = ri(rng, 1, 6);
    const a = rc(rng, [2, 3, 4]), c = rc(rng, [2, 3]), b = rc(rng, [1, 2, 3]), d = rc(rng, [1, 2, 3]);
    const P = a * x + b * y, Q = c * x - d * y;
    return { clue: `Solve:\n$${a}x + ${b}y = ${P}$\n$${c}x - ${d}y = ${Q}$`, ...sol(x, y),
        worked: `Multiply the first equation by ${c} and the second by ${a}: $${a * c}x + ${b * c}y = ${P * c}$ and $${a * c}x - ${a * d}y = ${Q * a}$; subtract, so $x = ${x}$ and $y = ${y}$` };
}

// ---- Stage 5 Path: change of subject (MA5-EQU-P-02) ----------------------
// Each formula carries its own rearrangement, so the answer is correct by
// construction; test/topics/stage5-path-algebra.test.mjs substitutes numbers
// into the clue and the answer to confirm it.
function _genChangeSubject(rng, diff) {
    const phrase = (v, f) => rc(rng, [
        `Make $${v}$ the subject of $${f}$.`,
        `Rearrange $${f}$ to make $${v}$ the subject.`,
        `Change the subject of $${f}$ to $${v}$.`,
        `Make $${v}$ the subject of the formula $${f}$.`,
        `Rearrange $${f}$ to give $${v}$ as the subject.`,
        `Express $${v}$ in terms of the other letters, given $${f}$.`,
    ]);
    const sgn = (n) => (n < 0 ? '-' : '+');
    // t: { v: subject, f: formula TeX, a: plain answer, d: TeX of the right-hand side, w: working }
    let t;
    if (diff === 'Easy') {
        // one operation. The numeric templates take k = 2..15 (56 formulas on top of the 7 fixed ones).
        const k = ri(rng, 2, 15);
        const numeric = [
            { v: 's', f: `T = ${k}s`, a: `s=T/${k}`, d: `\\dfrac{T}{${k}}`, w: `Divide both sides by $${k}$` },
            { v: 'x', f: `y = x + ${k}`, a: `x=y-${k}`, d: `y - ${k}`, w: `Subtract $${k}$ from both sides` },
            { v: 'x', f: `y = x - ${k}`, a: `x=y+${k}`, d: `y + ${k}`, w: `Add $${k}$ to both sides` },
            { v: 'x', f: `y = ${k}x`, a: `x=y/${k}`, d: `\\dfrac{y}{${k}}`, w: `Divide both sides by $${k}$` },
        ];
        t = rc(rng, [
            ...numeric,
            { v: 'r', f: 'C = 2\\pi r', a: 'r=C/(2π)', d: '\\dfrac{C}{2\\pi}', w: 'Divide both sides by $2\\pi$' },
            { v: 'u', f: 'v = u + at', a: 'u=v-at', d: 'v - at', w: 'Subtract $at$ from both sides' },
            { v: 'w', f: 'A = lw', a: 'w=A/l', d: '\\dfrac{A}{l}', w: 'Divide both sides by $l$' },
            { v: 'R', f: 'V = IR', a: 'R=V/I', d: '\\dfrac{V}{I}', w: 'Divide both sides by $I$' },
            { v: 'm', f: 'F = ma', a: 'm=F/a', d: '\\dfrac{F}{a}', w: 'Divide both sides by $a$' },
            { v: 'c', f: 'y = mx + c', a: 'c=y-mx', d: 'y - mx', w: 'Subtract $mx$ from both sides' },
            { v: 'x', f: `y = \\dfrac{x}{${k}}`, a: `x=${k}y`, d: `${k}y`, w: `Multiply both sides by $${k}$` },
        ]);
    } else if (diff === 'Medium') {
        // two steps, including a squared or square-rooted variable
        const p = ri(rng, 2, 9), q = ri(rng, 1, 12) * (rng() < 0.5 ? -1 : 1);
        const step = q > 0 ? `Subtract $${q}$ from both sides` : `Add $${-q}$ to both sides`;
        t = rc(rng, [
            { v: 'x', f: `y = ${p}x ${sgn(q)} ${Math.abs(q)}`, a: `x=(y${q > 0 ? '-' : '+'}${Math.abs(q)})/${p}`,
                d: `\\dfrac{y ${q > 0 ? '-' : '+'} ${Math.abs(q)}}{${p}}`, w: `${step}, then divide both sides by $${p}$` },
            { v: 'r', f: 'A = \\pi r^2', a: 'r=√(A/π)', d: '\\sqrt{\\dfrac{A}{\\pi}}', w: 'Divide both sides by $\\pi$, then take the square root' },
            { v: 'v', f: 'E = \\dfrac{1}{2}mv^2', a: 'v=√(2E/m)', d: '\\sqrt{\\dfrac{2E}{m}}', w: 'Multiply by $2$ and divide by $m$, then take the square root' },
            { v: 's', f: 'v^2 = u^2 + 2as', a: 's=(v^2-u^2)/(2a)', d: '\\dfrac{v^2 - u^2}{2a}', w: 'Subtract $u^2$, then divide by $2a$' },
            { v: 'h', f: 'V = \\pi r^2 h', a: 'h=V/(πr²)', d: '\\dfrac{V}{\\pi r^2}', w: 'Divide both sides by $\\pi r^2$' },
            { v: 'C', f: 'F = \\dfrac{9}{5}C + 32', a: 'C=5(F-32)/9', d: '\\dfrac{5(F - 32)}{9}', w: 'Subtract $32$, then multiply by $\\dfrac{5}{9}$' },
            { v: 'r', f: 'S = 4\\pi r^2', a: 'r=√(S/(4π))', d: '\\sqrt{\\dfrac{S}{4\\pi}}', w: 'Divide by $4\\pi$, then take the square root' },
            { v: 'h', f: 'A = \\dfrac{1}{2}(a + b)h', a: 'h=2A/(a+b)', d: '\\dfrac{2A}{a + b}', w: 'Multiply by $2$, then divide by $a + b$' },
        ]);
    } else {
        // Hard: the subject appears twice, or sits in a fraction
        const a = ri(rng, 1, 6), b = ri(rng, 1, 6), m = ri(rng, 1, 6), kk = ri(rng, 2, 6);
        const bY = b === 1 ? 'y' : `${b}y`, mY = m === 1 ? 'y' : `${m}y`;
        const twice = rng() < 0.5
            ? { A: 'a', B: 'b', C: 'c', D: 'd' } : { A: 'p', B: 'q', C: 'm', D: 'n' };
        t = rc(rng, [
            { v: 'x', f: `y = \\dfrac{x + ${a}}{x - ${b}}`, a: `x=(${bY}+${a})/(y-1)`, d: `\\dfrac{${bY} + ${a}}{y - 1}`,
                w: `Cross-multiply: $y(x - ${b}) = x + ${a}$, so $x(y - 1) = ${bY} + ${a}$` },
            { v: 'x', f: `${twice.A}x + ${twice.B} = ${twice.C}x + ${twice.D}`, a: `x=(${twice.D}-${twice.B})/(${twice.A}-${twice.C})`,
                d: `\\dfrac{${twice.D} - ${twice.B}}{${twice.A} - ${twice.C}}`,
                w: `Collect the $x$ terms: $(${twice.A} - ${twice.C})x = ${twice.D} - ${twice.B}$` },
            { v: 'c', f: 'a = \\dfrac{b + c}{d}', a: 'c=ad-b', d: 'ad - b', w: 'Multiply both sides by $d$, then subtract $b$' },
            { v: 'a', f: 's = ut + \\dfrac{1}{2}at^2', a: 'a=2(s-ut)/t^2', d: '\\dfrac{2(s - ut)}{t^2}',
                w: 'Subtract $ut$, then multiply by $2$ and divide by $t^2$' },
            { v: 'v', f: '\\dfrac{1}{f} = \\dfrac{1}{u} + \\dfrac{1}{v}', a: 'v=uf/(u-f)', d: '\\dfrac{uf}{u - f}',
                w: 'Combine the right side: $\\dfrac{1}{v} = \\dfrac{u - f}{uf}$, then invert' },
            { v: 'x', f: `y = \\dfrac{${kk}x}{x + ${m}}`, a: `x=${m}y/(${kk}-y)`, d: `\\dfrac{${mY}}{${kk} - y}`,
                w: `Cross-multiply: $y(x + ${m}) = ${kk}x$, so $x(${kk} - y) = ${mY}$` },
        ]);
    }
    return {
        clue: phrase(t.v, t.f),
        answer: t.a,
        answerDisplay: `$${t.v} = ${t.d}$`,
        worked: `${t.w}, so $${t.v} = ${t.d}$`,
    };
}

// ---- Stage 5 Path: cubic equations ax³ = k (MA5-EQU-P-01) ------------------
function _genCubic(rng, diff) {
    const sv = rc(rng, _solveVerbsFor('x'));
    if (diff === 'Easy') {
        // x³ = k, perfect cubes including negatives
        const n = rc(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
        const k = n * n * n;
        return { clue: `${sv}\n$x^3 = ${k}$`, answer: `x=${n}`, answerDisplay: `$x = ${n}$`,
            worked: `$(${n})^3 = ${k}$, so $x = ${n}$` };
    }
    if (diff === 'Medium') {
        // a x³ = k or a x³ + b = c, integer answers
        const a = rc(rng, [2, 3, 4, 5, 6, -2, -3, -4]);
        const n = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        const b = rng() < 0.5 ? 0 : rc(rng, [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9]);
        const cube = n * n * n, rhs = a * cube + b;
        const lhs = b === 0 ? `${a}x^3` : `${a}x^3 ${b < 0 ? '-' : '+'} ${Math.abs(b)}`;
        const aTex = a < 0 ? `(${a})` : `${a}`;
        return { clue: `${sv}\n$${lhs} = ${rhs}$`, answer: `x=${n}`, answerDisplay: `$x = ${n}$`,
            worked: b === 0
                ? `$x^3 = ${rhs} \\div ${aTex} = ${cube}$, so $x = ${n}$`
                : `$${a}x^3 = ${rhs} ${b > 0 ? '-' : '+'} ${Math.abs(b)} = ${a * cube}$, so $x^3 = ${cube}$ and $x = ${n}$` };
    }
    // Hard: non-perfect cube to 2 d.p. (trailing zeros kept), (x - p)³ = k, or a cube's side from its volume
    const kind = ri(rng, 0, 2);
    const roundable = (v) => !_nearTie(v);
    if (kind === 2) {
        let k = null;
        for (let i = 0; i < 60 && k == null; i++) {
            const c = ri(rng, 2, 999), r = Math.cbrt(c);
            if (Math.round(r) ** 3 !== c && r >= 1.5 && roundable(r)) k = c;
        }
        if (k == null) return null;
        const s = fixedHU(Math.cbrt(k), 2);
        return { clue: `A cube has a volume of $${k}\\text{ cm}^3$. Find its side length, correct to 2 decimal places.`,
            answer: s, answerDisplay: `$${s}\\text{ cm}$`,
            worked: `Side $= \\sqrt[3]{${k}} \\approx ${s}$ cm` };
    }
    if (kind === 1) {
        const p = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        let k = null, total = null;
        for (let i = 0; i < 60 && k == null; i++) {
            const c = ri(rng, 2, 500), r = Math.cbrt(c);
            if (Math.round(r) ** 3 !== c && roundable(p + r)) { k = c; total = p + r; }
        }
        if (k == null) return null;
        const s = fixedHU(total, 2);
        return { clue: `${sv}\n$(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})^3 = ${k}$\nGive your answer correct to 2 decimal places.`,
            answer: `x=${s}`, answerDisplay: `$x \\approx ${s}$`,
            worked: `$x = ${p} + \\sqrt[3]{${k}} \\approx ${s}$` };
    }
    let k = null;
    for (let i = 0; i < 60 && k == null; i++) {
        const c = ri(rng, 2, 999), r = Math.cbrt(c);
        if (Math.round(r) ** 3 !== c && r >= 1.5 && roundable(r)) k = c;
    }
    if (k == null) return null;
    const s = fixedHU(Math.cbrt(k), 2);
    return { clue: `${sv}\n$x^3 = ${k}$\nGive your answer correct to 2 decimal places.`,
        answer: `x=${s}`, answerDisplay: `$x \\approx ${s}$`,
        worked: `$x = \\sqrt[3]{${k}} \\approx ${s}$` };
}

function genEquations(rng, diff, allowedOps) {
    const ALL = ['one-step', 'two-step', 'both-sides', 'brackets', 'substitution',
                 'fractions', 'quadratic-square', 'inequalities', 'simultaneous',
                 'complete-square', 'quad-formula', 'simultaneous-nonlinear',
                 'change-subject', 'cubic-equations'];
    const pool = ALL.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    // simultaneous equations in context (Algebra keeps the bare pairs)
    if (op === 'simultaneous') return _genEquationsSimultaneous(rng, diff);
    if (op === 'complete-square') return _genCompleteSquare(rng, diff);
    if (op === 'quad-formula') return _genQuadFormula(rng, diff);
    if (op === 'simultaneous-nonlinear') return _genSimultaneousNonlinear(rng, diff);
    if (op === 'change-subject') return _genChangeSubject(rng, diff);
    if (op === 'cubic-equations') return _genCubic(rng, diff);
    const v = rc(rng, ALGEBRA_VARS);
    const sv = rc(rng, _solveVerbsFor(v));
    // render "+ n" / "- |n|" so a negative constant never prints as "+ -5"
    const pm = (n) => n < 0 ? `- ${-n}` : `+ ${n}`;

    // -------- quadratic of the form x² = a  (MA4-EQU-C-01: ax² = c) --------
    if (op === 'quadratic-square') {
        const root = ri(rng, 2, diff === 'Easy' ? 9 : 12); // perfect square → exact ±root
        if (diff === 'Hard') {
            // a x² = c  →  x² = c/a  (choose a so c/a is a perfect square)
            const a = ri(rng, 2, 5);
            const c = a * root * root;
            return {
                clue: `${sv}\n$${a}${v}^2 = ${c}$`,
                answer: `±${root}`,
                answerDisplay: `$${v} = \\pm ${root}$`,
                worked: `$${v}^2 = \\dfrac{${c}}{${a}} = ${root * root}$, so $${v} = \\pm\\sqrt{${root * root}} = \\pm ${root}$`,
            };
        }
        const sq = root * root;
        return {
            clue: `${sv}\n$${v}^2 = ${sq}$`,
            answer: `±${root}`,
            answerDisplay: `$${v} = \\pm ${root}$`,
            worked: `$${v} = \\pm\\sqrt{${sq}} = \\pm ${root}$ (a positive and a negative root)`,
        };
    }

    // -------- one-step:  x + a = b,  ax = b,  x/a = b --------
    if (op === 'one-step') {
        if (diff === 'Easy') {
            const ans = ri(rng, 1, 20), a = ri(rng, 1, 15);
            if (rng() < 0.5) {
                return { clue: `${sv}\n$${v} + ${a} = ${ans + a}$`, answer: String(ans),
                    answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans + a} - ${a} = ${ans}$` };
            }
            return { clue: `${sv}\n$${v} - ${a} = ${ans - a}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${ans - a} + ${a} = ${ans}$` };
        }
        if (diff === 'Medium') {
            const ans = ri(rng, 2, 12), a = ri(rng, 2, 9);
            if (rng() < 0.5) {
                return { clue: `${sv}\n$${a}${v} = ${a * ans}$`, answer: String(ans),
                    answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${a * ans} \\div ${a} = ${ans}$` };
            }
            return { clue: `${sv}\n$\\dfrac{${v}}{${a}} = ${ans}$`, answer: String(a * ans),
                answerDisplay: `$${v} = ${a * ans}$`, worked: `$${v} = ${ans} \\times ${a} = ${a * ans}$` };
        }
        // Hard: the unknown is on the right, or the coefficient is negative, so
        // the answer can be negative. Forms: x + a = b (negative answer),
        // -ax = b, b = -ax (unknown on the right) and b = x / a (a negative
        // answer from a division on the right).
        const ans = ri(rng, 1, 12), a = ri(rng, 2, 9);
        const form = ri(rng, 0, 3);
        if (form === 0) {
            return { clue: `${sv}\n$${v} + ${a} = ${a - ans}$`, answer: String(-ans),
                answerDisplay: `$${v} = ${-ans}$`, worked: `$${v} = ${a - ans} - ${a} = ${-ans}$` };
        }
        if (form === 1) {
            // worded: a number multiplied by a negative gives a positive result
            return { clue: `${sv}\nA number $${v}$ is multiplied by $-${a}$ to give $${a * ans}$.`, answer: String(-ans),
                answerDisplay: `$${v} = ${-ans}$`,
                worked: `$-${a}${v} = ${a * ans}$, so $${v} = ${a * ans} \\div (-${a}) = ${-ans}$` };
        }
        if (form === 2) {
            // unknown on the right: the constant is first, with a negative coefficient
            return { clue: `${sv}\n$${-a * ans} = -${a}${v}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`, worked: `$${v} = ${-a * ans} \\div (-${a}) = ${ans}$` };
        }
        // unknown on the right of a division by a negative number
        return { clue: `${sv}\n$${-ans} = \\dfrac{${v}}{${-a}}$`, answer: String(-ans * -a),
            answerDisplay: `$${v} = ${-ans * -a}$`, worked: `$${v} = ${-ans} \\times (-${a}) = ${-ans * -a}$` };
    }

    // -------- two-step:  ax + b = c,  x/a + b = c --------
    if (op === 'two-step') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 5), ans = ri(rng, 1, 10), b = ri(rng, 1, 12);
            return { clue: `${sv}\n$${a}${v} + ${b} = ${a * ans + b}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${a}${v} = ${a * ans + b} - ${b} = ${a * ans}$, so $${v} = ${ans}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                const a = ri(rng, 2, 8), ans = ri(rng, 2, 12), b = ri(rng, 2, 20);
                return { clue: `${sv}\n$${a}${v} - ${b} = ${a * ans - b}$`, answer: String(ans),
                    answerDisplay: `$${v} = ${ans}$`,
                    worked: `$${a}${v} = ${a * ans - b} + ${b} = ${a * ans}$, so $${v} = ${ans}$` };
            }
            // x/a + b = c
            const a = ri(rng, 2, 6), t = ri(rng, 2, 9), b = ri(rng, 1, 12);
            const x = a * t, c = t + b;
            return { clue: `${sv}\n$\\dfrac{${v}}{${a}} + ${b} = ${c}$`, answer: String(x),
                answerDisplay: `$${v} = ${x}$`,
                worked: `$\\frac{${v}}{${a}} = ${c} - ${b} = ${t}$, so $${v} = ${t} \\times ${a} = ${x}$` };
        }
        // Hard: ax + b = c with a negative solution
        const a = ri(rng, 3, 9), ans = ri(rng, 1, 10), b = ri(rng, 5, 30);
        const rhs = a * (-ans) + b;
        return { clue: `${sv}\n$${a}${v} + ${b} = ${rhs}$`, answer: String(-ans),
            answerDisplay: `$${v} = ${-ans}$`,
            worked: `$${a}${v} = ${rhs} - ${b} = ${a * (-ans)}$, so $${v} = ${-ans}$` };
    }

    // -------- variables on both sides:  ax + b = cx + d --------
    if (op === 'both-sides') {
        if (diff === 'Hard') {
            // Hard: form the equation from a worded comparison of two costs, then solve it
            // for a positive whole number of units (the Medium "Solve for x" sentence is not used).
            const aH = ri(rng, 3, 9), cH = ri(rng, 1, aH - 1), bH = ri(rng, 1, 20);
            const nH = ri(rng, 2, 12), dH = (aH - cH) * nH + bH;
            const phH = rc(rng, [
                `A gym charges a $\\$${bH}$ joining fee plus $\\$${aH}$ per visit. Another gym charges $\\$${dH}$ plus $\\$${cH}$ per visit. After how many visits do the two gyms cost the same?`,
                `Plan A costs $\\$${bH}$ to join plus $\\$${aH}$ per month. Plan B costs $\\$${dH}$ to join plus $\\$${cH}$ per month. For how many months do the two plans cost the same?`,
                `Taxi A charges a $\\$${bH}$ flagfall plus $\\$${aH}$ per km. Taxi B charges $\\$${dH}$ plus $\\$${cH}$ per km. How many km gives the same fare?`,
                `Two printers have costs $\\$${bH} + \\$${aH}n$ and $\\$${dH} + \\$${cH}n$ for $n$ pages. For how many pages are the costs equal?`,
                `A mobile plan costs $\\$${bH}$ setup plus $\\$${aH}$ each week, and a rival plan costs $\\$${dH}$ setup plus $\\$${cH}$ each week. After how many weeks are their totals equal?`,
                `Cost A is $${aH}n + ${bH}$ dollars and cost B is $${cH}n + ${dH}$ dollars, where $n$ is the number of items. Find $n$ when the costs are equal.`,
            ]);
            return { clue: phH, answer: String(nH), answerDisplay: `$${nH}$`,
                worked: `Equal costs: $${aH}n + ${bH} = ${cH}n + ${dH}$, so $${aH - cH}n = ${dH - bH}$ and $n = ${nH}$` };
        }
        const ans = ri(rng, 1, diff === 'Easy' ? 8 : 12);
        const a = ri(rng, 3, 9);
        const c = ri(rng, 1, a - 1);
        const b = ri(rng, 1, diff === 'Easy' ? 10 : 20);
        const d = (a - c) * ans + b;
        if (d === 0) return null; // avoid a "+ 0" RHS constant
        return { clue: `${sv}\n$${a}${v} + ${b} = ${c}${v} ${pm(d)}$`, answer: String(ans),
            answerDisplay: `$${v} = ${ans}$`,
            worked: `$${a - c}${v} = ${d} - ${b} = ${d - b}$, so $${v} = ${d - b} \\div ${a - c} = ${ans}$` };
    }

    // -------- brackets:  a(x + b) = c  (Hard adds both sides) --------
    if (op === 'brackets') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 6), ans = ri(rng, 1, 9), b = ri(rng, 1, 8);
            const rhs = a * (ans + b);
            return { clue: `${sv}\n$${a}(${v} + ${b}) = ${rhs}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${v} + ${b} = ${rhs} \\div ${a} = ${ans + b}$, so $${v} = ${ans}$` };
        }
        if (diff === 'Medium') {
            const a = ri(rng, 2, 7), ans = ri(rng, 2, 10), b = ri(rng, 1, 6);
            const rhs = a * (ans - b);
            return { clue: `${sv}\n$${a}(${v} - ${b}) = ${rhs}$`, answer: String(ans),
                answerDisplay: `$${v} = ${ans}$`,
                worked: `$${v} - ${b} = ${rhs} \\div ${a} = ${ans - b}$, so $${v} = ${ans}$` };
        }
        // Hard: a(x + b) = cx + d
        const a = ri(rng, 3, 6), ans = ri(rng, 1, 8), b = ri(rng, 1, 7);
        const c = ri(rng, 1, a - 1);
        const d = (a - c) * ans + a * b;
        return { clue: `${sv}\n$${a}(${v} + ${b}) = ${c}${v} + ${d}$`, answer: String(ans),
            answerDisplay: `$${v} = ${ans}$`,
            worked: `$${a}${v} + ${a * b} = ${c}${v} + ${d}$, $${a - c}${v} = ${d - a * b}$, so $${v} = ${ans}$` };
    }

    // -------- equations with substitution: sub known values into a
    //          formula / relationship, then solve for the unknown --------
    if (op === 'substitution') {
        if (diff === 'Easy') {
            const [fv, iv] = rc(rng, SUBST_PAIRS);
            const a = ri(rng, 2, 6), x = ri(rng, 1, 9), b = ri(rng, 1, 12);
            const y = a * x + b;
            const clue = rc(rng, [
                `Given $${fv} = ${a}${iv} + ${b}$, find $${iv}$ when $${fv} = ${y}$.`,
                `If $${fv} = ${a}${iv} + ${b}$ and $${fv} = ${y}$, find $${iv}$.`,
                `Substitute $${fv} = ${y}$ into $${fv} = ${a}${iv} + ${b}$ and solve for $${iv}$.`,
            ]);
            return { clue, answer: String(x), answerDisplay: `$${iv} = ${x}$`,
                worked: `$${y} = ${a}${iv} + ${b}$, $${a}${iv} = ${y - b}$, so $${iv} = ${x}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                // v = u + at, solve for a
                const u = ri(rng, 1, 12), a = ri(rng, 2, 8), t = ri(rng, 2, 9);
                const vv = u + a * t;
                return {
                    clue: rc(rng, [
                        `Using $v = u + at$, find $a$ when $v = ${vv}$, $u = ${u}$ and $t = ${t}$.`,
                        `Given $v = u + at$, find $a$ when $v = ${vv}$, $u = ${u}$ and $t = ${t}$.`,
                        `If $v = u + at$, $v = ${vv}$, $u = ${u}$ and $t = ${t}$, find $a$.`,
                        `Find $a$ in $v = u + at$ when $v = ${vv}$, $u = ${u}$ and $t = ${t}$.`,
                    ]),
                    answer: String(a), answerDisplay: `$a = ${a}$`,
                    worked: `$${vv} = ${u} + ${t}a$, $${t}a = ${vv - u}$, so $a = ${a}$`,
                };
            }
            // P = 2(l + w), solve for l
            let l = ri(rng, 2, 15), w = ri(rng, 1, 12);
            if (w > l) [l, w] = [w, l];   // length >= width
            const P = 2 * (l + w);
            return {
                clue: rc(rng, [
                    `A rectangle has perimeter $P = 2(l + w)$. Find $l$ when $P = ${P}$ and $w = ${w}$.`,
                    `The perimeter of a rectangle is given by $P = 2(l + w)$. Find $l$ when $P = ${P}$ and $w = ${w}$.`,
                    `Using $P = 2(l + w)$, find $l$ when $P = ${P}$ and $w = ${w}$.`,
                ]),
                answer: String(l), answerDisplay: `$l = ${l}$`,
                worked: `$${P} = 2(l + ${w})$, $l + ${w} = ${P / 2}$, so $l = ${l}$`,
            };
        }
        // Hard
        if (rng() < 0.5) {
            // A = 1/2 b h, solve for h (b chosen even → integer answer)
            const b = ri(rng, 1, 7) * 2, h = ri(rng, 2, 12);
            const A = b * h / 2;
            return {
                clue: rc(rng, [
                    `The area of a triangle is $A = \\dfrac{1}{2}bh$. Find $h$ when $A = ${A}$ and $b = ${b}$.`,
                    `Using $A = \\dfrac{1}{2}bh$, find $h$ when $A = ${A}$ and $b = ${b}$.`,
                    `Given $A = \\dfrac{1}{2}bh$, find $h$ when $A = ${A}$ and $b = ${b}$.`,
                    `The area of a triangle is given by $A = \\dfrac{1}{2}bh$. Find $h$ when $A = ${A}$ and $b = ${b}$.`,
                ]),
                answer: String(h), answerDisplay: `$h = ${h}$`,
                worked: `$${A} = \\frac{1}{2}(${b})h = ${b / 2}h$, so $h = ${A} \\div ${b / 2} = ${h}$`,
            };
        }
        // d = s t, solve for s
        const s = ri(rng, 2, 9), t = ri(rng, 2, 12), d = s * t;
        return {
            clue: rc(rng, [
                `Using $d = st$ (distance = speed × time), find $s$ when $d = ${d}$ and $t = ${t}$.`,
                `Using $d = st$, find $s$ when $d = ${d}$ and $t = ${t}$.`,
                `Given $d = st$ (distance = speed × time), find $s$ when $d = ${d}$ and $t = ${t}$.`,
            ]),
            answer: String(s), answerDisplay: `$s = ${s}$`,
            worked: `$${d} = s \\times ${t}$, so $s = ${d} \\div ${t} = ${s}$`,
        };
    }

    // -------- equations with fractions (Stage 5) --------
    if (op === 'fractions') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 6), t = ri(rng, 2, 9), b = ri(rng, 1, 10);
            const x = a * t, c = t + b;
            return { clue: `${sv}\n$\\dfrac{${v}}{${a}} + ${b} = ${c}$`, answer: String(x),
                answerDisplay: `$${v} = ${x}$`,
                worked: `$\\frac{${v}}{${a}} = ${c} - ${b} = ${t}$, so $${v} = ${t} \\times ${a} = ${x}$` };
        }
        if (diff === 'Medium') {
            const b = ri(rng, 2, 6), c = ri(rng, 2, 9), a = ri(rng, 1, 10);
            const x = b * c - a;
            return { clue: `${sv}\n$\\dfrac{${v} + ${a}}{${b}} = ${c}$`, answer: String(x),
                answerDisplay: `$${v} = ${x}$`,
                worked: `$${v} + ${a} = ${c} \\times ${b} = ${b * c}$, so $${v} = ${b * c} - ${a} = ${x}$` };
        }
        // Hard: (ax + b)/c = d
        const aa = ri(rng, 2, 5), cc = ri(rng, 2, 5), x = ri(rng, 2, 8), d = ri(rng, 2, 9);
        const b = cc * d - aa * x;
        if (b < 1) return null; // keep the constant positive; engine retries
        return { clue: `${sv}\n$\\dfrac{${aa}${v} + ${b}}{${cc}} = ${d}$`, answer: String(x),
            answerDisplay: `$${v} = ${x}$`,
            worked: `$${aa}${v} + ${b} = ${cc} \\times ${d} = ${cc * d}$, $${aa}${v} = ${cc * d - b}$, so $${v} = ${x}$` };
    }

    // -------- linear inequalities (Stage 5) --------
    if (op === 'inequalities') {
        if (diff === 'Easy') {
            const a = ri(rng, 2, 6), x = ri(rng, 1, 9), b = ri(rng, 1, 12);
            const c = a * x + b;
            const lt = rng() < 0.5, sign = lt ? '<' : '>';
            return { clue: `${rc(rng, ['Solve the inequality:', 'Solve:'])}\n$${a}${v} + ${b} ${sign} ${c}$`,
                answer: `${v}${sign}${x}`, answerDisplay: `$${v} ${sign} ${x}$`,
                worked: `$${a}${v} ${sign} ${c} - ${b} = ${c - b}$, so $${v} ${sign} ${x}$` };
        }
        if (diff === 'Medium') {
            const a = ri(rng, 2, 6), x = ri(rng, 1, 9), b = ri(rng, 1, 12);
            if (rng() < 0.5) {
                // subtraction: a·v − b </> c
                const c = a * x - b;
                const lt = rng() < 0.5, sign = lt ? '<' : '>';
                return { clue: `Solve:\n$${a}${v} - ${b} ${sign} ${c}$`,
                    answer: `${v}${sign}${x}`, answerDisplay: `$${v} ${sign} ${x}$`,
                    worked: `$${a}${v} ${sign} ${c} + ${b} = ${c + b}$, so $${v} ${sign} ${x}$` };
            }
            // dividing by a negative reverses the inequality: −a·v + b </> c
            const c = -a * x + b;
            const lt = rng() < 0.5, sign = lt ? '<' : '>', flip = lt ? '>' : '<';
            return { clue: `Solve:\n$-${a}${v} + ${b} ${sign} ${c}$`,
                answer: `${v}${flip}${x}`, answerDisplay: `$${v} ${flip} ${x}$`,
                worked: `$-${a}${v} ${sign} ${c - b}$; dividing by $-${a}$ reverses the sign, so $${v} ${flip} ${x}$` };
        }
        // Hard: compound inequality  lo < a·v + b < hi
        const a = ri(rng, 2, 5), b = ri(rng, 1, 8);
        const xl = ri(rng, 1, 5), xh = xl + ri(rng, 2, 5);
        const lo = a * xl + b, hi = a * xh + b;
        return { clue: `Solve the inequality:\n$${lo} < ${a}${v} + ${b} < ${hi}$`,
            answer: `${xl}<${v}<${xh}`, answerDisplay: `$${xl} < ${v} < ${xh}$`,
            worked: `Subtract ${b}: $${lo - b} < ${a}${v} < ${hi - b}$; divide by ${a}: $${xl} < ${v} < ${xh}$` };
    }

    return null;
}

// Build a stem-and-leaf plot question (MA4-DAT-C-01). The full dataset is
// recoverable from the rendered plot, and an odd count keeps the median exact.
// Easy reads one value off the plot, Medium uses the standard median/range/mode,
// and Hard adds a second step (a filtered count or range, or two summaries combined).
function _genStemLeaf(rng, diff, _depth = 0) {
    if (_depth > 30) return null;
    const n = diff === 'Easy' ? 9 : diff === 'Medium' ? 11 : 13;
    const hi = diff === 'Easy' ? 49 : 69;
    const data = Array.from({ length: n }, () => ri(rng, 10, hi)).sort((a, b) => a - b);
    const stems = {};
    for (const v of data) { const s = Math.floor(v / 10); (stems[s] ||= []).push(v % 10); }
    const stemKeys = Object.keys(stems).map(Number).sort((a, b) => a - b);
    // Plain-text rows (no LaTeX) so the plot renders identically in the HTML
    // preview and the PDF text converter.
    const k0 = stemKeys[0], leaf0 = stems[k0][0];
    const plot = {
        type: 'stem-leaf', essential: true,
        rows: stemKeys.map(s => ({ stem: s, leaves: stems[s] })),
        key: `${k0} | ${leaf0} = ${k0 * 10 + leaf0}`,
    };

    const median = data[(n - 1) / 2];
    const range = data[n - 1] - data[0];
    // unique mode (rebuild on a tie so the answer is well defined)
    const counts = {};
    for (const v of data) counts[v] = (counts[v] || 0) + 1;
    const maxC = Math.max(...Object.values(counts));
    const modes = Object.keys(counts).filter(k => counts[k] === maxC).map(Number);

    const ctx = rc(rng, DATA_CONTEXTS);
    const intro = `The stem-and-leaf plot shows ${ctx}.`;
    const out = (clue, ans, worked) => ({ clue, answer: String(ans), answerDisplay: `$${ans}$`, worked, notes: 'Statistics', diagram: plot });

    if (diff === 'Easy') {
        // one direct step: read a count or an end value straight off the plot
        const k = rc(rng, ['count', 'min', 'max']);
        if (k === 'count') return out(`${intro} How many data values are shown in the plot?`, n, `Count every leaf on the plot: $${n}$ values.`);
        if (k === 'min') return out(`${intro} What is the *smallest* value shown?`, data[0], `The first leaf on the top row gives the smallest value, $${data[0]}$.`);
        return out(`${intro} What is the *largest* value shown?`, data[n - 1], `The last leaf on the bottom row gives the largest value, $${data[n - 1]}$.`);
    }

    if (diff === 'Hard') {
        // an extra step: a filtered count, the range of a filtered subset, or two summaries combined
        const k = rc(rng, ['atLeast', 'rangeAtLeast', 'modeMedian']);
        const T = 10 * ri(rng, 2, 5);
        if (k === 'atLeast') {
            const cnt = data.filter(v => v >= T).length;
            if (cnt < 2) return _genStemLeaf(rng, diff, _depth + 1);
            return out(`${intro} How many data values are at least $${T}$?`, cnt,
                `Count every leaf on the rows from stem $${T / 10}$ upwards: $${cnt}$.`);
        }
        if (k === 'rangeAtLeast') {
            const sub = data.filter(v => v >= T);
            if (sub.length < 2) return _genStemLeaf(rng, diff, _depth + 1);
            const r = sub[sub.length - 1] - sub[0];
            return out(`${intro} Work out the *range* of the data values that are at least $${T}$.`, r,
                `Values $\\geq ${T}$ run from $${sub[0]}$ to $${sub[sub.length - 1]}$, so the range is $${sub[sub.length - 1]} - ${sub[0]} = ${r}$.`);
        }
        if (modes.length !== 1) return _genStemLeaf(rng, diff, _depth + 1);
        return out(`${intro} Add the *mode* and the *median*.`, modes[0] + median,
            `Mode $= ${modes[0]}$ and median $= ${median}$, so $${modes[0]} + ${median} = ${modes[0] + median}$.`);
    }

    // Medium: the standard skill — median, range or mode
    const want = rc(rng, ['median', 'range', 'mode']);
    if (want === 'mode' && modes.length !== 1) return _genStemLeaf(rng, diff, _depth + 1);
    const stem = `${intro} Find the *${want}*.`;
    const ans = want === 'median' ? median : want === 'range' ? range : modes[0];
    const worked = want === 'median'
        ? `With $${n}$ ordered values, the median is the middle (${(n + 1) / 2}th) value $= ${median}$.`
        : want === 'range'
            ? `$\\text{range} = ${data[n - 1]} - ${data[0]} = ${range}$`
            : `The most frequent value is $${modes[0]}$ (appears $${maxC}$ times).`;
    return out(stem, ans, worked);
}

// ============================================================
// STATISTICS (Stage 4 core)
// ============================================================
function _genStatisticsCore(rng, diff, allowedOps, _depth = 0, opts = {}) {
    if (_depth > 30) return null;
    const maps = {
        Easy:   { 'mean-median': [0, 1], 'mode-range': [2, 3], 'iqr': [4], 'stem-leaf': [6] },
        Medium: { 'mode-range': [0, 1], 'mean-median': [2, 3, 4], 'iqr': [5], 'stem-leaf': [6] },
        Hard:   { 'iqr': [0], 'mean-median': [1, 2, 3, 5], 'mode-range': [4], 'stem-leaf': [6] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 4 : diff === 'Medium' ? 4 : 5);
    if (type === -1) return null;
    // stem-and-leaf plot (MA4-DAT-C-01) — handled before the per-difficulty
    // branches since it shares one builder across Easy/Medium/Hard.
    if (type === 6) return _genStemLeaf(rng, diff, _depth);

    const ctx = rc(rng, DATA_CONTEXTS);
    // Real-world narrative wrappers (30% chance per question)
    const STAT_STORIES = {
        mean: [
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Find the *mean*.`,
            (data, ctx) => `The ${ctx} for a week are $${data.join(', ')}$. Calculate the *mean*.`,
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. What is the *mean*?`,
            (data, ctx) => `In a class survey, the ${ctx} collected were $${data.join(', ')}$. Find the *mean*.`,
        ],
        median: [
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Find the *median*.`,
            (data, ctx) => `During a week, the ${ctx} were $${data.join(', ')}$. What is the *median*?`,
            (data, ctx) => `The ${ctx} measured in a study are $${data.join(', ')}$. Find the *median*.`,
        ],
        mode: [
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Find the *mode*.`,
            (data, ctx) => `The ${ctx} collected were $${data.join(', ')}$. What is the *mode*?`,
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Identify the *mode*.`,
        ],
        range: [
            (data, ctx) => `The ${ctx} recorded over several days are $${data.join(', ')}$. Find the *range*.`,
            (data, ctx) => `${dataIntro(rng, ctx)} ${ctx} of $${data.join(', ')}$. Calculate the *range*.`,
            (data, ctx) => `During an experiment the ${ctx} were $${data.join(', ')}$. What is the *range*?`,
        ],
    };
    if (diff === 'Easy') {
        if (type === 0) {
            const n = ri(rng, 3, 5);
            const meanV = ri(rng, 2, 12);
            const spread = Math.max(1, meanV - 1);
            const others = Array.from({ length: n - 1 }, () => meanV + ri(rng, -spread, spread));
            const last = meanV * n - others.reduce((a, b) => a + b, 0);
            if (last < 1 || last > 25) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const data = [...others, last].sort((a, b) => a - b);
            const fOn = opts.showFormulas?.['mean-median']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $\\overline{x} = \\text{sum} \\div n$.' : '';
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mean).call(null, data, ctx) + pf
                : rc(rng, [
                    `Find the *mean* of: $${data.join(', ')}$${pf}`,
                    `Calculate the *mean* of these ${ctx}: $${data.join(', ')}$${pf}`,
                    `Determine the *mean* of: $${data.join(', ')}$${pf}`,
                    `What is the *mean* of $${data.join(', ')}$?${pf}`,
                    `The ${ctx} recorded are $${data.join(', ')}$. Find the *mean*.${pf}`,
                ]);
            const sum = data.reduce((a, b) => a + b, 0);
            return { clue: ph, answer: String(meanV), worked: `$\\text{mean} = (${sum}) \\div ${n} = ${meanV}$` };
        }
        if (type === 1) {
            const n = (ri(rng, 2, 4) * 2) - 1;
            const data = Array.from({ length: n }, () => ri(rng, 1, 30)).sort((a, b) => a - b);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.median).call(null, data, ctx)
                : rc(rng, [
                    `Find the *median* of: $${data.join(', ')}$`,
                    `State the *median* of these ${ctx}: $${data.join(', ')}$`,
                    `Determine the *median* of: $${data.join(', ')}$`,
                    `What is the *median* of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the *median*.`,
                ]);
            return { clue: ph, answer: String(data[Math.floor(n / 2)]), worked: `$\\text{median: middle of } ${n} \\text{ values} = ${data[Math.floor(n / 2)]}$` };
        }
        if (type === 2) {
            const mode = ri(rng, 1, 10);
            const others = [];
            while (others.length < 3) {
                const v = ri(rng, 1, 15);
                if (v !== mode && !others.includes(v)) others.push(v);
            }
            const data = [...others, mode, mode].sort((a, b) => a - b);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mode).call(null, data, ctx)
                : rc(rng, [
                    `Find the *mode* of: $${data.join(', ')}$`,
                    `State the *mode* of these ${ctx}: $${data.join(', ')}$`,
                    `Identify the *mode* of: $${data.join(', ')}$`,
                    `What is the *mode* of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the *mode*.`,
                ]);
            return { clue: ph, answer: String(mode), worked: `$\\text{mode} = ${mode} \\text{ (appears most often)}$` };
        }
        if (type === 4) {
            // interquartile range on a small ordered set of 7 values. Odd count, so
            // Q1 and Q3 are whole data values: the median is excluded from both
            // halves (same convention as test/topics/statistics.test.mjs quartiles()).
            const pool4 = new Set();
            while (pool4.size < 7) pool4.add(ri(rng, 1, 20));
            const data4 = [...pool4].sort((a, b) => a - b);
            const lower4 = data4.slice(0, 3), upper4 = data4.slice(4);
            const q1e = lower4[1], q3e = upper4[1];
            const iqrE = q3e - q1e;
            const phE = rc(rng, [
                `Find the *interquartile range* of: $${data4.join(', ')}$`,
                `Calculate the *IQR* of these ${ctx}: $${data4.join(', ')}$`,
                `Determine the *interquartile range* of: $${data4.join(', ')}$`,
                `The ${ctx} are $${data4.join(', ')}$. Find the *IQR*.`,
            ]);
            return { clue: phE, answer: String(iqrE), worked: `$Q_1 = ${q1e},\\; Q_3 = ${q3e},\\; \\text{IQR} = ${q3e} - ${q1e} = ${iqrE}$` };
        }
        // type 3: range — small integer dataset
        const n3 = ri(rng, 4, 6);
        const data3 = Array.from({ length: n3 }, () => ri(rng, 1, 20));
        const range3 = Math.max(...data3) - Math.min(...data3);
        const ph3 = rng() < 0.3
            ? rc(rng, STAT_STORIES.range).call(null, data3, ctx)
            : rc(rng, [
                `Find the *range* of: $${data3.join(', ')}$`,
                `Calculate the *range* of these ${ctx}: $${data3.join(', ')}$`,
                `What is the *range* of $${data3.join(', ')}$?`,
                `The ${ctx} are $${data3.join(', ')}$. Find the *range*.`,
            ]);
        return { clue: ph3, answer: String(range3), worked: `$\\text{range} = ${Math.max(...data3)} - ${Math.min(...data3)} = ${range3}$` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const n = ri(rng, 5, 8);
            const data = Array.from({ length: n }, () => ri(rng, 1, 50));
            const range = Math.max(...data) - Math.min(...data);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.range).call(null, data, ctx)
                : rc(rng, [
                    `Find the *range* of: $${data.join(', ')}$`,
                    `Calculate the *range* of these ${ctx}: $${data.join(', ')}$`,
                    `Determine the *range* of: $${data.join(', ')}$`,
                    `What is the *range* of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the *range*.`,
                ]);
            return { clue: ph, answer: String(range), worked: `$\\text{range} = ${Math.max(...data)} - ${Math.min(...data)} = ${range}$` };
        }
        if (type === 1) {
            const mode = ri(rng, 1, 20);
            const usedVals = new Set([mode]);
            const nOthers = ri(rng, 4, 6);
            const others = Array.from({ length: nOthers }, () => {
                let v; do { v = ri(rng, 1, 30); } while (usedVals.has(v)); usedVals.add(v); return v;
            });
            const reps = ri(rng, 2, 3);
            const data = [...others, ...Array(reps).fill(mode)].sort((a, b) => a - b);
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mode).call(null, data, ctx)
                : rc(rng, [
                    `Identify the *mode* of: $${data.join(', ')}$`,
                    `State the *mode* of these ${ctx}: $${data.join(', ')}$`,
                    `Find the *mode* of: $${data.join(', ')}$`,
                    `What is the *mode* of $${data.join(', ')}$?`,
                    `The ${ctx} are $${data.join(', ')}$. Find the *mode*.`,
                ]);
            return { clue: ph, answer: String(mode), worked: `$\\text{mode} = ${mode} \\text{ (appears most often)}$` };
        }
        if (type === 2) {
            const n = ri(rng, 5, 8);
            const meanV = ri(rng, 5, 30);
            const offset = Math.max(1, Math.floor(meanV / n));
            const others = Array.from({ length: n - 1 }, () => meanV + ri(rng, -offset, offset));
            const last = meanV * n - others.reduce((a, b) => a + b, 0);
            if (last < 1 || last > 50) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const data = [...others, last].sort((a, b) => a - b);
            const fOn2 = opts.showFormulas?.['mean-median']?.[diff.toLowerCase()];
            const pf2 = fOn2 ? ' Use $\\overline{x} = \\text{sum} \\div n$.' : '';
            const ph = rng() < 0.3
                ? rc(rng, STAT_STORIES.mean).call(null, data, ctx) + pf2
                : rc(rng, [
                    `Calculate the *mean* of: $${data.join(', ')}$${pf2}`,
                    `Find the *mean* of these ${ctx}: $${data.join(', ')}$${pf2}`,
                    `Determine the *mean* of: $${data.join(', ')}$${pf2}`,
                    `The ${ctx} are $${data.join(', ')}$. Calculate the *mean*.${pf2}`,
                ]);
            const sum = data.reduce((a, b) => a + b, 0);
            return { clue: ph, answer: String(meanV), worked: `$\\text{mean} = (${sum}) \\div ${n} = ${meanV}$` };
        }
        if (type === 3) {
            // find missing value given mean
            const n3 = ri(rng, 4, 6);
            const mean3 = ri(rng, 5, 25);
            const spread3 = Math.max(2, Math.floor(mean3 * 0.5));
            const target3 = mean3 * n3;
            const known3 = Array.from({ length: n3 - 1 }, () => mean3 + ri(rng, -spread3, spread3));
            const missing3 = target3 - known3.reduce((a, b) => a + b, 0);
            if (missing3 < 1 || missing3 > 50) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const display3 = [...known3, '?'].join(', ');
            const fOn3 = opts.showFormulas?.['mean-median']?.[diff.toLowerCase()];
            const pf3 = fOn3 ? ' Use $\\overline{x} = \\text{sum} \\div n$.' : '';
            const ph3 = rng() < 0.3
                ? rc(rng, [
                    `${dataIntro(rng, ctx)} ${ctx} of $${known3.join(', ')}$ and one more value is missing. The *mean* is $${mean3}$. Find the missing value.${pf3}`,
                    ...(dataKind(ctx) === 'scored' ? [`In ${n3} tests, ${n3 - 1} results are $${known3.join(', ')}$. The *mean* is $${mean3}$. What is the missing result?${pf3}`] : []),
                ])
                : rc(rng, [
                    `The *mean* of $${display3}$ is $${mean3}$. Find the missing value.${pf3}`,
                    `${n3} ${ctx} have a *mean* of $${mean3}$. ${n3 - 1} are $${known3.join(', ')}$. Find the missing value.${pf3}`,
                    `Find the missing number if the *mean* of $${display3}$ is $${mean3}$.${pf3}`,
                    `The *mean* of these values is $${mean3}$: $${display3}$. What is the missing value?${pf3}`,
                ]);
            return { clue: ph3, answer: String(missing3), worked: `$\\text{missing} = ${mean3} \\times ${n3} - (${known3.join(' + ')}) = ${missing3}$` };
        }
        if (type === 5) {
            // interquartile range on an 8-value set (clean odd-length halves)
            const data = Array.from({ length: 8 }, () => ri(rng, 1, 25)).sort((a, b) => a - b);
            const lower = data.slice(0, 4), upper = data.slice(4);
            const q1 = (lower[1] + lower[2]) / 2, q3 = (upper[1] + upper[2]) / 2;
            const iqr = q3 - q1;
            if (iqr <= 0) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
            const ph = rc(rng, [
                `Find the *interquartile range* of: $${data.join(', ')}$`,
                `Calculate the *IQR* of these ${ctx}: $${data.join(', ')}$`,
                `The ${ctx} are $${data.join(', ')}$. Find the *interquartile range*.`,
            ]);
            return { clue: ph, answer: String(iqr), worked: `$Q_1 = ${q1},\\; Q_3 = ${q3},\\; \\text{IQR} = ${q3} - ${q1} = ${iqr}$` };
        }
        // type 4: median of even-count dataset (requires averaging middle two)
        const n4 = rc(rng, [6, 8]);
        const data4 = Array.from({ length: n4 }, () => ri(rng, 1, 20) * 2).sort((a, b) => a - b);
        const med4 = (data4[n4 / 2 - 1] + data4[n4 / 2]) / 2;
        const ph4 = rng() < 0.3
            ? rc(rng, STAT_STORIES.median).call(null, data4, ctx)
            : rc(rng, [
                `Find the *median* of: $${data4.join(', ')}$`,
                `Calculate the *median* of these ${ctx}: $${data4.join(', ')}$`,
                `Determine the *median* of: $${data4.join(', ')}$`,
            `The ${ctx} are $${data4.join(', ')}$. Find the *median*.`,
        ]);
        return { clue: ph4, answer: String(med4), worked: `$\\text{median} = (${data4[n4/2-1]} + ${data4[n4/2]}) \\div 2 = ${med4}$` };
    }
    // Hard
    if (type === 0) {
        const n0 = rc(rng, [10, 12]);
        const data = Array.from({ length: n0 }, () => ri(rng, 1, 25) * 2).sort((a, b) => a - b);
        const half = Math.floor(n0 / 2);
        const lower = data.slice(0, half);
        const upper = data.slice(half);
        const q1 = lower.length % 2 ? lower[Math.floor(lower.length / 2)] : (lower[lower.length / 2 - 1] + lower[lower.length / 2]) / 2;
        const q3 = upper.length % 2 ? upper[Math.floor(upper.length / 2)] : (upper[upper.length / 2 - 1] + upper[upper.length / 2]) / 2;
        const iqr = q3 - q1;
        if (iqr <= 0) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const ph = rng() < 0.3
            ? rc(rng, [
                `A class of ${n0} students recorded ${ctx} of $${data.join(', ')}$. Find the *interquartile range*.`,
                `In a study, the ${ctx} were $${data.join(', ')}$. Calculate the *IQR*.`,
            ])
            : rc(rng, [
                `Find the *interquartile range* of: $${data.join(', ')}$`,
                `Calculate the *IQR* of these ${ctx}: $${data.join(', ')}$`,
                `Determine the *interquartile range* of: $${data.join(', ')}$`,
                `The ${ctx} are $${data.join(', ')}$. Find the *IQR*.`,
            ]);
        return { clue: ph, answer: String(iqr), worked: `$Q_1 = ${q1}, Q_3 = ${q3}, \\text{IQR} = ${q3} - ${q1} = ${iqr}$` };
    }
    if (type === 1) {
        const n = rc(rng, [8, 10]);
        const data = Array.from({ length: n }, () => ri(rng, 1, 25) * 2).sort((a, b) => a - b);
        const med = (data[n / 2 - 1] + data[n / 2]) / 2;
        const ph = rng() < 0.3
            ? rc(rng, STAT_STORIES.median).call(null, data, ctx)
            : rc(rng, [
                `Find the *median* of: $${data.join(', ')}$`,
                `Calculate the *median* of these ${ctx}: $${data.join(', ')}$`,
                `Determine the *median* of: $${data.join(', ')}$`,
                `The ${ctx} are $${data.join(', ')}$. Find the *median*.`,
            ]);
        return { clue: ph, answer: String(med), worked: `$\\text{median} = (${data[n/2-1]} + ${data[n/2]}) \\div 2 = ${med}$` };
    }
    if (type === 2) {
        // find missing value given mean (harder dataset)
        const n2 = ri(rng, 6, 8);
        const mean2 = ri(rng, 15, 40);
        const spread2 = Math.floor(mean2 * 0.5);
        const target2 = mean2 * n2;
        const known2 = Array.from({ length: n2 - 1 }, () => mean2 + ri(rng, -spread2, spread2));
        const missing2 = target2 - known2.reduce((a, b) => a + b, 0);
        if (missing2 < 1 || missing2 > 80) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const display2 = [...known2, '?'].join(', ');
        const ph2 = rng() < 0.3
            ? rc(rng, [
                `A team records ${ctx} of $${known2.join(', ')}$ and one missing result. The *mean* is $${mean2}$. Find the missing value.`,
                `In ${n2} experiments, ${n2 - 1} ${ctx} are $${known2.join(', ')}$. The *mean* is $${mean2}$. Find the missing value.`,
            ])
            : rc(rng, [
                `The *mean* of $${display2}$ is $${mean2}$. Find the missing value.`,
                `Find the missing value if the *mean* of $${display2}$ is $${mean2}$.`,
                `The *mean* of these ${ctx} is $${mean2}$: $${display2}$. What is the missing value?`,
                `Determine the missing value given that the *mean* of $${display2}$ is $${mean2}$.`,
            ]);
        return { clue: ph2, answer: String(missing2), worked: `$\\text{missing} = ${mean2} \\times ${n2} - (${known2.join(' + ')}) = ${missing2}$` };
    }
    if (type === 3) {
        // effect on mean: "a value is added, find the new mean"
        const n3 = ri(rng, 5, 7);
        const meanV = ri(rng, 8, 25);
        const spread = Math.max(2, Math.floor(meanV * 0.4));
        const others = Array.from({ length: n3 - 1 }, () => meanV + ri(rng, -spread, spread));
        const last = meanV * n3 - others.reduce((a, b) => a + b, 0);
        if (last < 1 || last > 50) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const data = [...others, last].sort((a, b) => a - b);
        const extra = ri(rng, meanV + 3, meanV + 15);
        const newSum = data.reduce((a, b) => a + b, 0) + extra;
        const newMean = newSum / (n3 + 1);
        if (!Number.isInteger(newMean)) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
        const ph3 = rc(rng, [
            `The ${ctx} are $${data.join(', ')}$. A new value of $${extra}$ is added. Find the new *mean*.`,
            `Given the data $${data.join(', ')}$, a value of $${extra}$ is added. Calculate the new *mean*.`,
            `The *mean* of $${data.join(', ')}$ changes when $${extra}$ is included. Find the new *mean*.`,
        ]);
        return { clue: ph3, answer: String(newMean), worked: `$\\text{new sum} = ${newSum}, \\text{new mean} = ${newSum} \\div ${n3+1} = ${newMean}$` };
    }
    if (type === 4) {
        // Hard mode/range key: half the time ask for the range of an unsorted,
        // larger set with negatives and tenths (values held as integer tenths so
        // max − min is exact).
        if (rng() < 0.5) {
            const nR = ri(rng, 9, 11);
            const pool = new Set();
            while (pool.size < nR) pool.add(ri(rng, -150, 300));   // −15.0 to 30.0
            const tenths = [...pool];
            for (let i = tenths.length - 1; i > 0; i--) {          // shuffle: unsorted
                const j = Math.floor(rng() * (i + 1));
                [tenths[i], tenths[j]] = [tenths[j], tenths[i]];
            }
            const fmtT = t => fixedHU((t / 10), 1);
            const shownR = tenths.map(fmtT).join(', ');
            const maxT = Math.max(...tenths), minT = Math.min(...tenths);
            const rangeT = maxT - minT;
            const rctx = rc(rng, ['daily temperature readings', 'weekly changes in a share price', 'daily changes in a river level']);
            const phR = rc(rng, [
                `Find the *range* of: $${shownR}$`,
                `Calculate the *range* of these ${rctx}: $${shownR}$`,
                `Determine the *range* of: $${shownR}$`,
                `The ${rctx} recorded are $${shownR}$. What is the *range*?`,
                `During a trial, the ${rctx} were $${shownR}$. Calculate the *range*.`,
            ]);
            return { clue: phR, answer: fixedHU((rangeT / 10), 1), worked: `$\\text{range} = ${fmtT(maxT)} - (${fmtT(minT)}) = ${fixedHU((rangeT / 10), 1)}$` };
        }
        // mode with larger dataset
        const mode4 = ri(rng, 5, 30);
        const usedVals4 = new Set([mode4]);
        const nOthers4 = ri(rng, 6, 8);
        const others4 = Array.from({ length: nOthers4 }, () => {
            let v; do { v = ri(rng, 1, 40); } while (usedVals4.has(v)); usedVals4.add(v); return v;
        });
        const reps4 = 3;
        const data4 = [...others4, ...Array(reps4).fill(mode4)].sort((a, b) => a - b);
        const ph4 = rc(rng, [
            `Find the *mode* of: $${data4.join(', ')}$`,
            `Identify the *mode* of these ${ctx}: $${data4.join(', ')}$`,
            `What is the *mode* of $${data4.join(', ')}$?`,
            `The ${ctx} are $${data4.join(', ')}$. Find the *mode*.`,
        ]);
        return { clue: ph4, answer: String(mode4), worked: `$\\text{mode} = ${mode4} \\text{ (appears most often)}$` };
    }
    // type 5: mean from a frequency table  (mean = Σfx ÷ Σf), integer mean only
    const k = ri(rng, 3, 4);
    const vals5 = [];
    while (vals5.length < k) { const v = ri(rng, 1, 8); if (!vals5.includes(v)) vals5.push(v); }
    vals5.sort((a, b) => a - b);
    const freqs5 = Array.from({ length: k }, () => ri(rng, 1, 6));
    const sumF = freqs5.reduce((a, b) => a + b, 0);
    const sumFX = vals5.reduce((s, v, i) => s + v * freqs5[i], 0);
    if (sumFX % sumF !== 0) return _genStatisticsCore(rng, diff, allowedOps, _depth + 1, opts);
    const mean5 = sumFX / sumF;
    return {
        clue: `A frequency table shows the values $${vals5.join(', ')}$ occurring with frequencies $${freqs5.join(', ')}$ respectively. Find the *mean*.`,
        answer: String(mean5), answerDisplay: String(mean5),
        worked: `$\\overline{x} = \\dfrac{${vals5.map((v, i) => `${v}\\times${freqs5[i]}`).join(' + ')}}{${freqs5.join(' + ')}} = \\dfrac{${sumFX}}{${sumF}} = ${mean5}$`,
    };
}

// ============================================================
// FINANCIAL MATHS (Stage 4 core)
// ============================================================
// Exact compound amount in whole cents for principal P (whole dollars), rate r (%)
// and n years: A = P(1 + r/100)^n. Rounded half-up to the nearest cent ONCE, at the
// end (no intermediate rounding). Returns null on an exact half-cent tie so the
// generator never emits a value that float-based checks could round differently.
// Half-up rounding of a money value to the cent. Float error can leave an exact
// half-cent a fraction low (15000 × 0.85³ = 9211.875 printed as 9211.87), so the
// value is cleaned to 12 significant figures before rounding.
function _money2(x) {
    return Math.round(Number((x * 100).toPrecision(12))) / 100;
}

function _compoundCents(P, r, n) {
    const num = P * Math.pow(100 + r, n);   // cents = num / 100^(n-1)
    const den = Math.pow(100, n - 1);
    let q = Math.floor(num / den);
    while (q * den > num) q--;
    while ((q + 1) * den <= num) q++;
    const rem = num - q * den;
    if (2 * rem === den) return null;
    return rem * 2 > den ? q + 1 : q;
}

function _genFinancialCore(rng, diff, allowedOps, opts = {}, _depth = 0) {
    if (_depth > 20) return null;
    const maps = {
        Easy:   { 'simple-interest': [0], 'gst': [1], 'markup-profit': [2], 'compound-interest': [3] },
        Medium: { 'markup-profit': [0, 2], 'simple-interest': [1], 'gst': [3], 'compound-interest': [4] },
        Hard:   { 'compound-interest': [0], 'markup-profit': [1], 'simple-interest': [2, 3] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 3 : diff === 'Medium' ? 4 : 3);
    if (type === -1) return null;

    if (diff === 'Easy') {
        if (type === 0) {
            const P = ri(rng, 2, 20) * 100;
            const r = rc(rng, [5, 10]);
            const t = ri(rng, 1, 3);
            const I = P * r / 100 * t;
            const yrs = `$${t}$ year${t > 1 ? 's' : ''}`;
            const fOn = opts.showFormulas?.['simple-interest']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $I = Prn$.' : '';
            const ph = rc(rng, [
                `Calculate the *simple interest* on $\\$${P}$ at $${r}\\%$ p.a. for ${yrs}.${pf}`,
                `Find the *simple interest* earned on $\\$${P}$ invested at $${r}\\%$ per year for ${yrs}.${pf}`,
                `Determine the interest on $\\$${P}$ at $${r}\\%$ p.a. for ${yrs}.${pf}`,
            ]);
            const worked = `$I = Prn = ${P} \\times \\frac{${r}}{100} \\times ${t} = \\$${I}$`;
            return { clue: ph, answer: String(I), answerDisplay: `$${money(I)}`, worked };
        }
        if (type === 1) {
            const price = ri(rng, 5, 50) * 10;
            const ph = rc(rng, [
                `Find the price after $10\\%$ GST is added to $\\$${price}$`,
                `Calculate the GST-inclusive price for an item costing $\\$${price}$`,
                `A product costs $\\$${price}$ before GST. Find the total price including $10\\%$ GST.`,
                `Find the GST-inclusive price of an item costing $\\$${price}$ before GST is added.`,
                `What is the total cost of a $\\$${price}$ item after adding $10\\%$ GST?`,
                `Add $10\\%$ GST to $\\$${price}$. What is the final price?`,
            ]);
            const gstTotal = round(price * 1.1, 2);
            return { clue: ph, answer: String(gstTotal), answerDisplay: `$${money(gstTotal)}`, worked: `$\\$${price} \\times 1.1 = \\$${gstTotal}$` };
        }
        if (type === 3) {
            // compound interest over 2 years, whole-% rate, friendly principal.
            // Worked year by year: P is a multiple of 100, so year 1 is whole dollars
            // and year 2 is exact to the cent.
            const P = ri(rng, 2, 10) * 100, r = rc(rng, [5, 10]);
            const A1 = P * (100 + r) / 100;
            const A = round(_compoundCents(P, r, 2) / 100, 2);
            const fOnE = opts.showFormulas?.['compound-interest']?.[diff.toLowerCase()];
            const pfE = fOnE ? ' Use $A = P(1+r)^n$.' : '';
            const phE = rc(rng, [
                `Find the *total amount* after $\\$${P}$ is invested at $${r}\\%$ p.a. compound interest for $2$ years.${pfE}`,
                `$\\$${P}$ is invested at $${r}\\%$ p.a. compounded yearly for $2$ years. Find the *final value*.${pfE}`,
                `Calculate the *final value* of $\\$${P}$ compounded at $${r}\\%$ p.a. for $2$ years.${pfE}`,
                `An amount of $\\$${P}$ earns $${r}\\%$ p.a. compound interest for $2$ years. What is the *total amount* at the end?${pfE}`,
                `What is the *total amount* when $\\$${P}$ is invested at $${r}\\%$ p.a. compound interest for $2$ years?${pfE}`,
                `Find the *total amount* on a $\\$${P}$ investment earning $${r}\\%$ p.a. compounded yearly for $2$ years.${pfE}`,
                `A $\\$${P}$ investment earns $${r}\\%$ p.a. compound interest for $2$ years. Calculate its *total amount*.${pfE}`,
            ]);
            return { clue: phE, answer: String(A), answerDisplay: `$${money(A)}`, worked: `$\\text{Year 1: } ${P} \\times ${1 + r / 100} = \\$${A1}\\; \\text{Year 2: } ${A1} \\times ${1 + r / 100} = \\$${money(A)}$` };
        }
        // type 2: markup → selling price (easy numbers)
        const cost2 = ri(rng, 2, 10) * 10;
        const pct2 = rc(rng, [10, 20, 25, 50]);
        const sell2 = cost2 + cost2 * pct2 / 100;
        const ph2 = rc(rng, [
            `An item costs $\\$${cost2}$. It is marked up by $${pct2}\\%$. Find the selling price.`,
            `Find the selling price of a $\\$${cost2}$ item after a $${pct2}\\%$ mark-up.`,
            `A shopkeeper buys an item for $\\$${cost2}$ and marks it up by $${pct2}\\%$ on cost. What is the selling price?`,
            `Calculate the selling price of an item costing $\\$${cost2}$ after a $${pct2}\\%$ mark-up.`,
            `An item costing $\\$${cost2}$ is marked up by $${pct2}\\%$. What is the selling price?`,
            `A $\\$${cost2}$ item is sold after a $${pct2}\\%$ mark-up is added to its cost. Determine the selling price.`,
            `What is the selling price of a product whose cost is $\\$${cost2}$, after a $${pct2}\\%$ mark-up?`,
            `The cost price of a product is $\\$${cost2}$. A mark-up of $${pct2}\\%$ is applied. Find the selling price.`,
        ]);
        return { clue: ph2, answer: String(sell2), answerDisplay: `$${money(sell2)}`, worked: `$\\$${cost2} \\times ${1 + pct2 / 100} = \\$${sell2}$` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const cost = ri(rng, 5, 20) * 10;
            const pctProfit = rc(rng, [10, 20, 25, 50]);
            const sell = round(cost * (1 + pctProfit / 100), 2);
            if (!Number.isInteger(sell)) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
            const ph = rc(rng, [
                `Find the selling price: cost $\\$${cost}$, mark-up $${pctProfit}\\%$ on cost`,
                `An item costs $\\$${cost}$. Calculate the selling price after a $${pctProfit}\\%$ mark-up on cost.`,
                `Determine the selling price of a $\\$${cost}$ item marked up by $${pctProfit}\\%$ on cost.`,
            ]);
            return { clue: ph, answer: String(sell), answerDisplay: `$${money(sell)}`, worked: `$\\$${cost} \\times ${1 + pctProfit / 100} = \\$${sell}$` };
        }
        if (type === 1) {
            const P = ri(rng, 2, 12) * 1000, r = rc(rng, [4, 5, 6, 8, 10]), t = ri(rng, 1, 4);
            const I = P * r / 100 * t;
            const yrs = `$${t}$ year${t > 1 ? 's' : ''}`;
            const fOn = opts.showFormulas?.['simple-interest']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $I = Prn$.' : '';
            const ph = rc(rng, [
                `Calculate the *simple interest* on $\\$${P}$ at $${r}\\%$ p.a. for ${yrs}.${pf}`,
                `Find the *simple interest* earned on a $\\$${P}$ investment at $${r}\\%$ p.a. over ${yrs}.${pf}`,
                `Determine the interest on $\\$${P}$ at $${r}\\%$ per annum for ${yrs}.${pf}`,
            ]);
            const workedSI = `$I = Prn = ${P} \\times \\frac{${r}}{100} \\times ${t} = \\$${I}$`;
            return { clue: ph, answer: String(I), answerDisplay: `$${money(I)}`, worked: workedSI };
        }
        if (type === 2) {
            // discount → sale price
            const orig = ri(rng, 4, 20) * 25;
            const pctOff = rc(rng, [10, 15, 20, 25, 30, 50]);
            const sale = round(orig * (1 - pctOff / 100), 2);
            if (!Number.isInteger(sale)) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
            const ph = rc(rng, [
                `A $\\$${orig}$ item is discounted by $${pctOff}\\%$. Find the *sale price*.`,
                `An item originally priced at $\\$${orig}$ is on sale at $${pctOff}\\%$ off. What is the sale price?`,
                `Calculate the sale price of a $\\$${orig}$ item after a $${pctOff}\\%$ discount.`,
            ]);
            return { clue: ph, answer: String(sale), answerDisplay: `$${money(sale)}`, worked: `$\\$${orig} \\times ${1 - pctOff / 100} = \\$${sale}$` };
        }
        if (type === 4) {
            // compound interest over 3–4 years at a low whole-% rate, cents answers.
            // Half the time ask for the total amount A; half the time the interest
            // earned I = A − P.
            const P = ri(rng, 2, 20) * 100, r = rc(rng, [2, 3, 4, 5, 6]), n = ri(rng, 3, 4);
            const cents = _compoundCents(P, r, n);
            if (cents === null) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
            const A = round(cents / 100, 2);
            const I = round((cents - P * 100) / 100, 2);
            const fOnM = opts.showFormulas?.['compound-interest']?.[diff.toLowerCase()];
            const pfM = fOnM ? ' Use $A = P(1+r)^n$.' : '';
            if (rng() < 0.5) {
                const phA = rc(rng, [
                    `Calculate the *total amount* after compound interest: $\\$${P}$ at $${r}\\%$ p.a. for $${n}$ years.${pfM}`,
                    `$\\$${P}$ is invested at $${r}\\%$ p.a. compound interest for $${n}$ years. Find the *final value*.${pfM}`,
                    `Find the *final value* of $\\$${P}$ compounded at $${r}\\%$ p.a. for $${n}$ years.${pfM}`,
                    `$\\$${P}$ is invested at $${r}\\%$ p.a. compounded yearly for $${n}$ years. Determine the *total amount*.${pfM}`,
                ]);
                return { clue: phA, answer: String(A), answerDisplay: `$${money(A)}`, worked: `$A = ${P} \\times ${1 + r / 100}^{${n}} = \\$${money(A)}$` };
            }
            const phI = rc(rng, [
                `Calculate the *interest earned* on $\\$${P}$ invested at $${r}\\%$ p.a. compounded yearly for $${n}$ years.${pfM}`,
                `How much *compound interest* does $\\$${P}$ earn at $${r}\\%$ p.a. over $${n}$ years?${pfM}`,
                `Find the *interest earned* on $\\$${P}$ at $${r}\\%$ p.a. compound interest for $${n}$ years.${pfM}`,
            ]);
            return { clue: phI, answer: String(I), answerDisplay: `$${money(I)}`, worked: `$A = ${P} \\times ${1 + r / 100}^{${n}} = \\$${money(A)}\\; I = A - P = ${money(A)} - ${P} = \\$${money(I)}$` };
        }
        // type 3: GST-exclusive — find pre-GST price
        const gstInclusive = ri(rng, 5, 30) * 11;
        const preGst = round(gstInclusive / 1.1, 2);
        if (!Number.isInteger(preGst)) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
        const ph3 = rc(rng, [
            `A price including $10\\%$ GST is $\\$${gstInclusive}$. Find the *pre-GST* price.`,
            `An item costs $\\$${gstInclusive}$ including GST. What was the price *before* GST?`,
            `The GST-inclusive price is $\\$${gstInclusive}$. Calculate the pre-GST price.`,
            `An item costs $\\$${gstInclusive}$ including $10\\%$ GST. Find the *pre-GST* price.`,
            `Work out the price *before* GST of an item costing $\\$${gstInclusive}$ including $10\\%$ GST.`,
            `What is the pre-GST price of an item that costs $\\$${gstInclusive}$ including $10\\%$ GST?`,
        ]);
        return { clue: ph3, answer: String(preGst), answerDisplay: `$${money(preGst)}`, worked: `$\\$${gstInclusive} \\div 1.1 = \\$${preGst}$` };
    }
    // Hard
    if (type === 0) {
        const fOnH = opts.showFormulas?.['compound-interest']?.[diff.toLowerCase()];
        const pfH = fOnH ? ' Use $A = P(1+r)^n$.' : '';
        if (rng() < 0.5) {
            // Reverse: the final amount is given, find the principal. P is a multiple of
            // 100, so A is exact to the cent for every rate / year pair below.
            const [r, t] = rc(rng, [[10, 2], [20, 2], [5, 2], [8, 2], [10, 3]]);
            const P = ri(rng, 2, 20) * 100;
            const A = round(P * Math.pow(1 + r / 100, t), 2);
            if (Math.abs(A * 100 - Math.round(A * 100)) > 1e-6) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
            const yrsH = `$${t}$ years`;
            const ph = rc(rng, [
                `An investment earns $${r}\\%$ p.a. compound interest for ${yrsH}. Its total amount at the end is $\\$${money(A)}$. Find the *principal* (the amount originally invested).${pfH}`,
                `After ${yrsH} at $${r}\\%$ p.a. compound interest, an investment is worth $\\$${money(A)}$. Calculate the *original amount* invested.${pfH}`,
                `$\\$${money(A)}$ is the total amount after ${yrsH} of compound interest at $${r}\\%$ p.a. Find the *principal*.${pfH}`,
                `What sum of money, invested at $${r}\\%$ p.a. compound interest for ${yrsH}, grows to $\\$${money(A)}$? Find the *principal*.${pfH}`,
                `A lump sum earns $${r}\\%$ p.a. compound interest over ${yrsH} and is then worth $\\$${money(A)}$. How much was originally invested?${pfH}`,
            ]);
            return { clue: ph, answer: String(P), answerDisplay: `$${money(P)}`,
                worked: `$P = \\dfrac{A}{(1+r)^n} = \\dfrac{${money(A)}}{${1 + r / 100}^{${t}}} = \\$${money(P)}$` };
        }
        // Compare two accounts: the same principal and time at two rates, the difference in interest.
        const P = ri(rng, 2, 20) * 500, t = ri(rng, 2, 3);
        const [rHi, rLo] = rc(rng, [[10, 5], [8, 4], [10, 6], [6, 4]]);
        const cHi = _compoundCents(P, rHi, t), cLo = _compoundCents(P, rLo, t);
        if (cHi === null || cLo === null) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
        const gap = round((cHi - cLo) / 100, 2);
        const ph = rc(rng, [
            `Account X pays $${rHi}\\%$ p.a. compound interest and Account Y pays $${rLo}\\%$ p.a. compound interest. Each account starts with $\\$${P}$ and is left for $${t}$ years. How much more interest does the better account earn? Give your answer to the nearest cent.${pfH}`,
            `$\\$${P}$ is invested for $${t}$ years. Option 1 pays $${rHi}\\%$ p.a. compound interest and Option 2 pays $${rLo}\\%$ p.a. compound interest. Find the difference in the interest earned, to the nearest cent.${pfH}`,
            `Two savers each invest $\\$${P}$ for $${t}$ years. Saver A earns $${rHi}\\%$ p.a. compound interest and Saver B earns $${rLo}\\%$ p.a. compound interest. How much more interest does Saver A earn than Saver B? Give your answer to the nearest cent.${pfH}`,
            `A bank offers $${rHi}\\%$ p.a. or $${rLo}\\%$ p.a. compound interest on $\\$${P}$ held for $${t}$ years. Find how much extra interest the higher rate earns, to the nearest cent.${pfH}`,
        ]);
        return { clue: ph, answer: money(gap), answerDisplay: `$${money(gap)}`,
            worked: `$A_1 = ${P}(1 + ${rHi / 100})^{${t}} = \\$${money(cHi / 100)}$; $A_2 = ${P}(1 + ${rLo / 100})^{${t}} = \\$${money(cLo / 100)}$; difference $= \\$${money(gap)}$` };
    }
    if (type === 1) {
        // percentage profit given cost and selling price
        const cost = ri(rng, 2, 15) * 100;
        const pct = rc(rng, [5, 10, 20, 25, 50]);
        const sell = round(cost + cost * pct / 100, 2);
        const ph = rc(rng, [
            `An item costs $\\$${cost}$ and sells for $\\$${sell}$. Calculate the *percentage profit*.`,
            `Find the *percentage profit*: cost $\\$${cost}$, selling price $\\$${sell}$.`,
            `Determine the *profit percentage* given a cost of $\\$${cost}$ and a selling price of $\\$${sell}$.`,
            `Work out the *percentage profit* when an item costing $\\$${cost}$ sells for $\\$${sell}$.`,
            `A shop buys an item for $\\$${cost}$ and sells it for $\\$${sell}$. Calculate the *profit percentage*.`,
            `A shopkeeper pays $\\$${cost}$ for an item and sells it for $\\$${sell}$. Find the *percentage profit*.`,
            `What is the *percentage profit* on an item bought for $\\$${cost}$ and sold for $\\$${sell}$?`,
        ]);
        return { clue: ph, answer: String(pct), answerDisplay: `${pct}%`, worked: `$\\text{Profit} = \\$${sell} - \\$${cost} = \\$${sell - cost}$. $\\frac{${sell - cost}}{${cost}} \\times 100 = ${pct}\\%$` };
    }
    if (type === 2) {
        // simple interest with harder numbers and a wider rate pool
        // Multi-step: the total to repay or the total value (principal + simple interest),
        // so the clue is a loan or investment context, not the Medium "interest on" wording.
        const P = ri(rng, 2, 20) * 500, r = rc(rng, [4, 6, 7, 8, 12, 15]), t = ri(rng, 2, 5);
        const I = P * r / 100 * t;
        if (!Number.isInteger(I)) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
        const total = P + I;
        const yrsT = `$${t}$ year${t > 1 ? 's' : ''}`;
        const fOnT = opts.showFormulas?.['simple-interest']?.[diff.toLowerCase()];
        const pfT = fOnT ? ' Use $I = Prn$ and add $P$.' : '';
        const phT = rc(rng, [
            `A loan of $\\$${P}$ charges $${r}\\%$ simple interest per year for ${yrsT}. Find the *total amount to repay* (principal plus interest).${pfT}`,
            `Mia borrows $\\$${P}$ at $${r}\\%$ p.a. simple interest for ${yrsT}. How much must she repay altogether?${pfT}`,
            `Find the *total value* of a $\\$${P}$ investment earning $${r}\\%$ p.a. simple interest over ${yrsT}.${pfT}`,
            `$\\$${P}$ is borrowed for ${yrsT} at $${r}\\%$ p.a. simple interest. Calculate the *total repayment*.${pfT}`,
            `A $\\$${P}$ loan with $${r}\\%$ p.a. simple interest runs for ${yrsT}. What is the *total owed* at the end?${pfT}`,
            `Work out the *total* paid back on a $\\$${P}$ loan charging $${r}\\%$ p.a. simple interest over ${yrsT}.${pfT}`,
        ]);
        const workedT = `$I = Prn = ${P} \\times \\frac{${r}}{100} \\times ${t} = \\$${I}$; total $= ${P} + ${I} = \\$${total}$`;
        return { clue: phT, answer: String(total), answerDisplay: `$${money(total)}`, worked: workedT };
    }
    // type 3: inverse simple interest — find the rate or the time
    {
        const P = ri(rng, 2, 16) * 500, r = rc(rng, [4, 5, 6, 8, 10]), t = ri(rng, 2, 5);
        const I = P * r / 100 * t;
        if (!Number.isInteger(I)) return _genFinancialCore(rng, diff, allowedOps, opts, _depth + 1);
        const yrs = `$${t}$ year${t > 1 ? 's' : ''}`;
        if (rng() < 0.5) {
            // find the rate — clue carries no percentage so it is unambiguous
            const ph = rc(rng, [
                `An investment of $\\$${P}$ earns $\\$${I}$ *simple interest* over ${yrs}. Find the annual interest *rate*.`,
                `$\\$${P}$ earns $\\$${I}$ in *simple interest* after ${yrs}. What is the annual *rate*?`,
            ]);
            return { clue: ph, answer: String(r), answerDisplay: `${r}%`, worked: `$r = \\frac{${I}}{${P} \\times ${t}} \\times 100 = ${r}\\%$` };
        }
        // find the time — clue carries the rate but no "for N years" phrasing
        const ph = rc(rng, [
            `How many *years* will it take for $\\$${P}$ at $${r}\\%$ p.a. *simple interest* to earn $\\$${I}$?`,
            `$\\$${P}$ is invested at $${r}\\%$ p.a. *simple interest*. Find the *time* (in years) needed to earn $\\$${I}$.`,
        ]);
        return { clue: ph, answer: String(t), answerDisplay: `${t} years`, worked: `$n = \\frac{${I}}{${P} \\times ${r / 100}} = \\frac{${I}}{${P * r / 100}} = ${t}$ years` };
    }
}

// ============================================================
// GEOMETRY
// ============================================================

// Pick measurement unit appropriate to the magnitude.
// val ≤ 10 → mm (tiny), ≤ 100 → cm (classroom), ≤ 1000 → m (room/field), else km
function _geoUnit(maxVal) {
    if (maxVal <= 10) return 'mm';
    if (maxVal <= 100) return 'cm';
    if (maxVal <= 999) return 'm';
    return 'km';
}

// Compact circle area/circumference question for the Easy & Medium bands
// (the Hard band has its own richer circle types). π ≈ 3.14, answers to 2 dp.
function _circleQuestion(rng, diff, opts) {
    const r = ri(rng, 2, diff === 'Easy' ? 13 : 14);   // Easy: 12 radii, so 12 distinct questions
    const u = _geoUnit(r);
    const fOn = opts.showFormulas?.['circles']?.[diff.toLowerCase()];
    const pickArea = rng() < 0.5;
    if (pickArea || opts.circleOnly === 'area') {   // the Area topic's "Area of circles" never asks for a circumference
        const ans = round(3.14 * r * r, 2);
        const pf = fOn ? ' Use $A = \\pi r^2$.' : '';
        const ph = rc(rng, [
            `Find the *area* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `Calculate the *area* of a circle of radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `Determine the *area* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `What is the *area* of a circle with radius $${r}$ ${u}? Use $\\pi \\approx 3.14$.${pf}`,
            `A circular rug has a radius of $${r}$ ${u}. Find its *area*. Use $\\pi \\approx 3.14$.${pf}`,
            `A round table top has a radius of $${r}$ ${u}. Calculate its *area*. Use $\\pi \\approx 3.14$.${pf}`,
            `The radius of a circular pond is $${r}$ ${u}. What is the *area* of its surface? Use $\\pi \\approx 3.14$.${pf}`,
        ]);
        return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`,
            worked: `$A = \\pi r^2 \\approx 3.14 \\times ${r}^2 = ${ans}$ ${u}²`,
            diagram: { type: 'circle', r, missing: 'area' } };
    }
    const ans = round(2 * 3.14 * r, 2);
    const pf = fOn ? ' Use $C = 2\\pi r$.' : '';
    const ph = rc(rng, [
        `Find the *circumference* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
        `Calculate the *circumference* of a circle of radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
        `Determine the *circumference* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
        `What is the *circumference* of a circle with radius $${r}$ ${u}? Use $\\pi \\approx 3.14$.${pf}`,
    ]);
    return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}`,
        worked: `$C = 2\\pi r \\approx 2 \\times 3.14 \\times ${r} = ${ans}$ ${u}`,
        diagram: { type: 'circle', unit: u, r, missing: 'circumference' } };
}

// Algebra helpers for the Hard angle questions: a term "+ 5" / "- 5" / "" for a constant c.
function _algTerm(c) { return c === 0 ? '' : (c < 0 ? ` - ${-c}` : ` + ${c}`); }
// Expression p·x + k written as it appears inside brackets, e.g. "2x + 10", "x - 5", "3x".
function _algExpr(p, k) { return `${p === 1 ? 'x' : `${p}x`}${_algTerm(k)}`; }

function _genGeometryCore(rng, diff, allowedOps, opts = {}, _depth = 0) {
    if (_depth > 20) return null;
    const maps = {
        Easy:   { 'area-perimeter': [0, 1, 3], 'angles': [2], 'circles': [4], 'pythagoras': [5] },
        Medium: { 'area-perimeter': [0, 5, 6, 7], 'pythagoras': [1], 'angles': [2, 3, 4], 'circles': [8] },
        // The Area topic ("Area of circles", circleOnly) drops type 2 (circumference).
        // Types 10 and 11 are the non-parallel Hard angle questions (angles at a point,
        // isosceles triangle); they are only reachable through the 'angles' filter.
        Hard:   { 'circles': opts.circleOnly === 'area' ? [0, 5, 9] : [0, 2, 5, 9], 'pythagoras': [1], 'area-perimeter': [6, 7, 8], 'angles': [3, 4, 10, 11] },
    };
    const filtered = _filterTypes(maps[diff], allowedOps);
    const type = _pickType(rng, filtered, diff === 'Easy' ? 3 : diff === 'Medium' ? 7 : 9);
    if (type === -1) return null;

    if (diff === 'Easy') {
        if (type === 0) {
            const shapeForm = ri(rng, 0, 2);
            const u = 'cm';
            if (shapeForm === 1) {
                const base = ri(rng, 3, 15), height = ri(rng, 2, 10);
                const ans = base * height;
                const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
                const pf = fOn ? ' Use $A = b \\times h$.' : '';
                const ph = rc(rng, [
                    `Find the *area* of a parallelogram with base $${base}$ ${u} and perpendicular height $${height}$ ${u}.${pf}`,
                    `A parallelogram has base $${base}$ ${u} and height $${height}$ ${u}. Find its area.${pf}`,
                    `Calculate the *area* of a parallelogram: base $${base}$ ${u}, height $${height}$ ${u}.${pf}`,
                ]);
                return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = ${base} \\times ${height} = ${ans}$ ${u}²`, diagram: { type: 'parallelogram', unit: u, base, height, missing: 'area' } };
            }
            if (shapeForm === 2) {
                const a = ri(rng, 2, 10) * 2, bTrap = ri(rng, a / 2 + 2, a + 8), height = ri(rng, 2, 10);
                const ans = ((a + bTrap) * height) / 2;
                if (!Number.isInteger(ans)) return _genGeometryCore(rng, diff, allowedOps, opts, _depth + 1);
                const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
                const pf = fOn ? ' Use $A = \\frac{1}{2} \\times (a+b) \\times h$.' : '';
                const ph = rc(rng, [
                    `Find the *area* of a trapezium with parallel sides $${a}$ ${u} and $${bTrap}$ ${u}, and height $${height}$ ${u}.${pf}`,
                    `A trapezium has parallel sides of $${a}$ ${u} and $${bTrap}$ ${u} with a perpendicular height of $${height}$ ${u}. Find its area.${pf}`,
                    `Calculate the *area* of a trapezium: parallel sides $${a}$ ${u} and $${bTrap}$ ${u}, height $${height}$ ${u}.${pf}`,
                ]);
                const diagA = Math.min(a, bTrap), diagB = Math.max(a, bTrap);
                return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{1}{2} \\times (${a} + ${bTrap}) \\times ${height} = \\frac{1}{2} \\times ${a + bTrap} \\times ${height} = ${ans}$ ${u}²`, diagram: { type: 'trapezium', unit: u, a: diagA, b: diagB, height, missing: 'area' } };
            }
            // Length is never shorter than width (a 2 cm × 12 cm 'length' reads as a mistake).
            let l = ri(rng, 2, 15), w = ri(rng, 2, 12);
            if (w > l) [l, w] = [w, l];
            const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $A = l \\times w$.' : '';
            const ph = rc(rng, [
                `Find the *area* of a rectangle with length $${l}$ ${u} and width $${w}$ ${u}.${pf}`,
                `Calculate the *area* of a rectangle: length $${l}$ ${u}, width $${w}$ ${u}.${pf}`,
                `A rectangle has length $${l}$ ${u} and width $${w}$ ${u}. Determine its area.${pf}`,
                `What is the *area* of a rectangle measuring $${l}$ ${u} by $${w}$ ${u}?${pf}`,
            ]);
            return { clue: ph, answer: String(l * w), answerDisplay: `${l * w} ${u}²`, unit: `${u}²`, worked: `$A = ${l} \\times ${w} = ${l * w}$ ${u}²`, diagram: { type: 'rectangle', unit: u, l, w, missing: 'area' } };
        }
        if (type === 2) {
            const a = ri(rng, 25, 155);
            const form = ri(rng, 0, 1);
            if (form === 0) {
                const x = 180 - a;
                const ph = rc(rng, [
                    `Two angles on a straight line. One angle is $${a}$°. Find the other angle.`,
                    `Angles on a straight line sum to 180°. If one angle is $${a}$°, find the other.`,
                    `What angle is supplementary to $${a}$°?`,
                ]);
                return { clue: ph, answer: String(x), answerDisplay: `${x}°`, unit: '°', worked: `$x = 180 - ${a} = ${x}$°`, diagram: { type: 'straight-line-angles', a } };
            }
            const ph = rc(rng, [
                `Two straight lines intersect. One angle is $${a}$°. State the {{concept:vertically opposite}} angle.`,
                `Find the angle {{concept:vertically opposite}} to $${a}$°.`,
                `Two lines cross. One angle measures $${a}$°. What is the {{concept:vertically opposite}} angle?`,
            ]);
            return { clue: ph, answer: String(a), answerDisplay: `${a}°`, unit: '°', worked: `Vertically opposite angles are equal, so $x = ${a}$°`, diagram: { type: 'vertically-opposite', a } };
        }
        if (type === 1) {
            const l = ri(rng, 3, 15), w = ri(rng, 2, l);
            const u = _geoUnit(Math.max(l, w));
            const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $P = 2l + 2w$.' : '';
            const ph = rc(rng, [
                `Find the *perimeter* of a rectangle with length $${l}$ ${u} and width $${w}$ ${u}.${pf}`,
                `Calculate the *perimeter* of a rectangle: length $${l}$ ${u}, width $${w}$ ${u}.${pf}`,
                `A rectangle has length $${l}$ ${u} and width $${w}$ ${u}. Determine its perimeter.${pf}`,
                `What is the *perimeter* of a rectangle measuring $${l}$ ${u} by $${w}$ ${u}?${pf}`,
            ]);
            return { clue: ph, answer: String(2 * (l + w)), answerDisplay: `${2 * (l + w)} ${u}`, worked: `$P = 2(${l} + ${w}) = 2 \\times ${l + w} = ${2 * (l + w)}$ ${u}`, diagram: { type: 'rectangle', unit: u, l, w, missing: 'perimeter' } };
        }
        if (type === 4) return _circleQuestion(rng, diff, opts);
        if (type === 5) {
            // Easy Pythagoras: hypotenuse from a Pythagorean triad, so the answer is a whole number.
            const [a, b, c] = rc(rng, EASY_TRIPLES);
            const u = 'cm';
            const fOn = opts.showFormulas?.['pythagoras']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $a^2 + b^2 = c^2$.' : '';
            const ph = rc(rng, [
                `A right-angled triangle has legs $${a}$ ${u} and $${b}$ ${u}. Find the *hypotenuse*.${pf}`,
                `Calculate the *hypotenuse* of a right triangle with legs $${a}$ ${u} and $${b}$ ${u}.${pf}`,
                `Find the length of the *hypotenuse* of a right-angled triangle whose shorter sides are $${a}$ ${u} and $${b}$ ${u}.${pf}`,
                `A right triangle has two sides of $${a}$ ${u} and $${b}$ ${u} meeting at the right angle. Determine the *hypotenuse*.${pf}`,
                `The two shorter sides of a right-angled triangle are $${a}$ ${u} and $${b}$ ${u}. Find the length of the longest side, the *hypotenuse*.${pf}`,
                `A right-angled triangle has a horizontal side of $${a}$ ${u} and a vertical side of $${b}$ ${u}. Calculate the length of the slanted side (the *hypotenuse*).${pf}`,
                `Two perpendicular sides of a right triangle measure $${a}$ ${u} and $${b}$ ${u}. Use Pythagoras' theorem to find the *hypotenuse*.${pf}`,
                `Find the *hypotenuse* of a right triangle with legs $${a}$ ${u} and $${b}$ ${u}, meeting at a right angle.${pf}`,
            ]);
            return { clue: ph, answer: String(c), answerDisplay: `${c} ${u}`,
                worked: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}$ ${u}`,
                diagram: { type: 'right-triangle', unit: u, a, b, c, missing: 'c' } };
        }
        // type 3: find length given area and width (no diagram)
        const w2 = ri(rng, 2, 10), l2 = ri(rng, w2 + 1, 15);
        const area2 = l2 * w2;
        const u2 = _geoUnit(Math.max(l2, w2));
        const ph2 = rc(rng, [
            `A rectangle has area $${area2}$ ${u2}² and width $${w2}$ ${u2}. Find its length.`,
            `The area of a rectangle is $${area2}$ ${u2}² and its width is $${w2}$ ${u2}. What is the length?`,
            `Find the length of a rectangle with area $${area2}$ ${u2}² and width $${w2}$ ${u2}.`,
            `A rectangle with area $${area2}$ ${u2}² has a width of $${w2}$ ${u2}. Determine its length.`,
        ]);
        return { clue: ph2, answer: String(l2), answerDisplay: `${l2} ${u2}`, worked: `$l = ${area2} \\div ${w2} = ${l2}$ ${u2}` };
    }
    if (diff === 'Medium') {
        if (type === 0) {
            const b = ri(rng, 2, 14) * 2;
            const h = ri(rng, 3, 18);
            const u = _geoUnit(Math.max(b, h));
            const ans = (b * h) / 2;
            const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $A = \\frac{1}{2}bh$.' : '';
            const ph = rc(rng, [
                `Find the *area* of a triangle with base $${b}$ ${u} and perpendicular height $${h}$ ${u}.${pf}`,
                `Calculate the *area* of a triangle: base $${b}$ ${u}, height $${h}$ ${u}.${pf}`,
                `A triangle has base $${b}$ ${u} and height $${h}$ ${u}. Determine its area.${pf}`,
            ]);
            return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, worked: `$A = \\frac{1}{2} \\times ${b} \\times ${h} = ${ans}$ ${u}²`, diagram: { type: 'triangle-area', unit: u, base: b, height: h } };
        }
        if (type === 1) {
            const triples = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
            const [a, b, c] = rc(rng, triples);
            const scale = ri(rng, 1, 3);
            const u = _geoUnit(c * scale);
            const fOn = opts.showFormulas?.['pythagoras']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $a^2 + b^2 = c^2$.' : '';
            const A = a * scale, B = b * scale, C = c * scale;
            // ~40% chance: a real-world problem-solving context (find the
            // hypotenuse-length without naming "right triangle"/"hypotenuse").
            if (rng() < 0.4) {
                const ctx = rc(rng, [
                    { ph: `A ladder reaches $${B}$ m up a wall, with its foot $${A}$ m from the base of the wall. How long is the ladder?`, cu: 'm' },
                    { ph: `A rectangular screen is $${A}$ cm wide and $${B}$ cm tall. Find the length of its diagonal.`, cu: 'cm' },
                    { ph: `A rectangular park measures $${A}$ m by $${B}$ m. Find the distance walked diagonally from one corner to the opposite corner.`, cu: 'm' },
                    { ph: `A support wire runs from the top of a $${B}$ m pole to a point $${A}$ m from its base on the ground. Find the length of the wire.`, cu: 'm' },
                ]);
                return {
                    clue: ctx.ph, answer: String(C), answerDisplay: `${C} ${ctx.cu}`,
                    worked: `$c = \\sqrt{${A}^2 + ${B}^2} = \\sqrt{${A * A} + ${B * B}} = \\sqrt{${A * A + B * B}} = ${C}$ ${ctx.cu}`,
                    diagram: { type: 'right-triangle', unit: u, a: A, b: B, c: C, missing: 'c' },
                };
            }
            const ph = rc(rng, [
                `A right-angled triangle has legs $${a * scale}$ ${u} and $${b * scale}$ ${u}. Find the *hypotenuse*.${pf}`,
                `Calculate the *hypotenuse* of a right triangle with legs $${a * scale}$ ${u} and $${b * scale}$ ${u}.${pf}`,
                `Determine the *hypotenuse* given legs of $${a * scale}$ ${u} and $${b * scale}$ ${u}.${pf}`,
            ]);
            const worked = `$${a*scale}^2 + ${b*scale}^2 = ${(a*scale)**2} + ${(b*scale)**2} = ${(c*scale)**2}$, so $c = ${c*scale}$ ${u}`;
            return { clue: ph, answer: String(c * scale), answerDisplay: `${c * scale} ${u}`, worked, diagram: { type: 'right-triangle', unit: u, a: a * scale, b: b * scale, c: c * scale, missing: 'c' } };
        }
        if (type === 2) {
            const angles = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];
            const a1 = rc(rng, angles);
            const remaining = angles.filter(a => a < 180 - a1 && a !== a1);
            if (remaining.length === 0) return _genGeometryCore(rng, diff, allowedOps, opts, _depth + 1);
            const a2 = rc(rng, remaining);
            const a3 = 180 - a1 - a2;
            const ph = rc(rng, [
                `A triangle has angles $${a1}$° and $${a2}$°. Find the third angle.`,
                `Determine the missing angle in a triangle with angles $${a1}$° and $${a2}$°.`,
                `Calculate the third angle of a triangle given angles of $${a1}$° and $${a2}$°.`,
                `Two angles of a triangle are $${a1}$° and $${a2}$°. What is the third angle?`,
            ]);
            return { clue: ph, answer: String(a3), answerDisplay: `${a3}°`, worked: `$x = 180 - ${a1} - ${a2} = ${a3}$°`, diagram: { type: 'triangle-angles', a1, a2, a3, missing: 'a3' } };
        }
        if (type === 3) {
            const a = rc(rng, [40, 50, 55, 60, 65, 70, 80, 110, 120]);
            const x = 180 - a;
            const ph = rc(rng, [
                `Two parallel lines are cut by a transversal. One *co-interior* angle is $${a}$°. Find the other co-interior angle.`,
                `Co-interior angles between parallel lines sum to 180°. One angle is $${a}$°. Find the *other*.`,
                `A transversal crosses two parallel lines. If one co-interior angle is $${a}$°, find the *missing* angle.`,
            ]);
            return { clue: ph, answer: String(x), answerDisplay: `${x}°`, worked: `Co-interior angles sum to $180$°, so $x = 180 - ${a} = ${x}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'co-interior' } };
        }
        if (type === 4) {
            const a = rc(rng, [40, 50, 55, 60, 65, 70, 80, 110, 120]);
            const form = ri(rng, 0, 1);
            if (form === 0) {
                const ph = rc(rng, [
                    `Two parallel lines are cut by a transversal. The marked angle is $${a}$°. Find the angle $x$ that *corresponds* to it, giving a reason.`,
                    `A transversal crosses two parallel lines, making an angle of $${a}$°. Find the *corresponding* angle $x$ and name the angle relationship.`,
                    `On a pair of parallel lines, one angle is $${a}$°. Find the *corresponding* angle $x$, giving a reason.`,
                ]);
                // The value equals the given angle, so the reason is what the question tests.
                return { clue: ph, answer: String(a), answerDisplay: `${a}° (corresponding angles, parallel lines)`, worked: `Corresponding angles are equal, so $x = ${a}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'corresponding' } };
            }
            const ph = rc(rng, [
                `Two parallel lines are cut by a transversal. The marked angle is $${a}$°. Find the angle $x$ that is *alternate* to it, giving a reason.`,
                `A transversal crosses two parallel lines, making an angle of $${a}$°. Find the *alternate* angle $x$ and name the angle relationship.`,
                `On a pair of parallel lines, one angle is $${a}$°. Find the *alternate* angle $x$, giving a reason.`,
            ]);
            return { clue: ph, answer: String(a), answerDisplay: `${a}° (alternate angles, parallel lines)`, worked: `Alternate angles are equal, so $x = ${a}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'alternate' } };
        }
        if (type === 5) {
            // find area of rectangle given perimeter and width (no diagram)
            const w3 = ri(rng, 3, 10), l3 = ri(rng, w3 + 2, 18);
            const P3 = 2 * (l3 + w3);
            const u3 = _geoUnit(Math.max(l3, w3));
            const ph3 = rc(rng, [
                `A rectangle has perimeter $${P3}$ ${u3} and width $${w3}$ ${u3}. Find its area.`,
                `The perimeter of a rectangle is $${P3}$ ${u3} and its width is $${w3}$ ${u3}. Calculate the area.`,
                `Find the area of a rectangle with perimeter $${P3}$ ${u3} and width $${w3}$ ${u3}.`,
                `A rectangle with perimeter $${P3}$ ${u3} has a width of $${w3}$ ${u3}. What is its area?`,
            ]);
            return { clue: ph3, answer: String(l3 * w3), answerDisplay: `${l3 * w3} ${u3}²`, worked: `$l = ${P3} \\div 2 - ${w3} = ${l3}$. $A = ${l3} \\times ${w3} = ${l3 * w3}$ ${u3}²` };
        }
        if (type === 7) {
            // rhombus / kite area from diagonals: A = ½ d₁ d₂
            const shape = rc(rng, ['rhombus', 'kite']);
            let d1 = ri(rng, 4, 16), d2 = ri(rng, 4, 16);
            if ((d1 * d2) % 2 !== 0) d2 += 1;
            const ans = (d1 * d2) / 2;
            const u = _geoUnit(Math.max(d1, d2));
            const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $A = \\frac{1}{2} d_1 d_2$.' : '';
            const ph = rc(rng, [
                `Find the *area* of a ${shape} with diagonals $${d1}$ ${u} and $${d2}$ ${u}.${pf}`,
                `A ${shape} has diagonals of $${d1}$ ${u} and $${d2}$ ${u}. Calculate its area.${pf}`,
                `Calculate the *area* of a ${shape}: diagonals $${d1}$ ${u} and $${d2}$ ${u}.${pf}`,
            ]);
            return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{1}{2} \\times ${d1} \\times ${d2} = ${ans}$ ${u}²`, diagram: { type: shape, unit: u, d1, d2, missing: 'area' } };
        }
        if (type === 8) return _circleQuestion(rng, diff, opts);
        // type 6: parallelogram — find base given area and height (inverse)
        const h6 = ri(rng, 3, 12), b6 = ri(rng, 4, 15);
        const area6 = b6 * h6;
        const u6 = _geoUnit(Math.max(b6, h6));
        const ph6 = rc(rng, [
            `A parallelogram has area $${area6}$ ${u6}² and perpendicular height $${h6}$ ${u6}. Find its base.`,
            `The area of a parallelogram is $${area6}$ ${u6}² and its height is $${h6}$ ${u6}. Calculate the base.`,
            `Find the base of a parallelogram with area $${area6}$ ${u6}² and height $${h6}$ ${u6}.`,
        ]);
        return { clue: ph6, answer: String(b6), answerDisplay: `${b6} ${u6}`, worked: `$b = ${area6} \\div ${h6} = ${b6}$ ${u6}` };
    }
    // Hard
    if (type === 0) {
        // circle area — including from diameter
        const fromDiam = ri(rng, 0, 1);
        if (fromDiam) {
            const d = ri(rng, 4, 20) * 2;
            const r = d / 2;
            const u = _geoUnit(d);
            const ans = round(3.14 * r * r, 2);
            const fOn = opts.showFormulas?.['circles']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $A = \\pi r^2$.' : '';
            const ph = rc(rng, [
                `Find the *area* of a circle with diameter $${d}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
                `Calculate the *area* of a circle of diameter $${d}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
                `A circle has diameter $${d}$ ${u}. Find its area. Use $\\pi \\approx 3.14$.${pf}`,
            ]);
            const workedCircA = `$r = ${d} \\div 2 = ${r},\\; A = \\pi r^2 \\approx 3.14 \\times ${r}^2 = ${ans}$ ${u}²`;
            return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, worked: workedCircA, diagram: { type: 'circle', unit: u, r, missing: 'area' } };
        }
        const r = ri(rng, 2, 12);
        const u = _geoUnit(r);
        const ans = round(3.14 * r * r, 2);
        const fOn = opts.showFormulas?.['circles']?.[diff.toLowerCase()];
        const pf = fOn ? ' Use $A = \\pi r^2$.' : '';
        const ph = rc(rng, [
            `Find the *area* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `Calculate the *area* of a circle of radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `Determine the *area* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
        ]);
        const workedCircA = `$A = \\pi r^2 \\approx 3.14 \\times ${r}^2 = 3.14 \\times ${r*r} = ${ans}$ ${u}²`;
        return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, worked: workedCircA, diagram: { type: 'circle', unit: u, r, missing: 'area' } };
    }
    if (type === 1) {
        const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 40, 41]];
        const [a, b, c] = rc(rng, triples);
        const scale = ri(rng, 1, 3);
        const u = _geoUnit(c * scale);
        const fOn = opts.showFormulas?.['pythagoras']?.[diff.toLowerCase()];
        const pf = fOn ? ' Use $a^2 + b^2 = c^2$.' : '';
        const C = c * scale, A = a * scale, B = b * scale;
        // ~40% chance: real-world problem solving (find a leg given the
        // hypotenuse-length and one leg, without naming the triangle parts).
        if (rng() < 0.4) {
            const ctx = rc(rng, [
                { ph: `A $${C}$ m ladder leans against a wall with its foot $${A}$ m from the base of the wall. How far up the wall does it reach?`, cu: 'm' },
                { ph: `A $${C}$ m support wire is anchored $${A}$ m from the base of a pole and reaches the top. How tall is the pole?`, cu: 'm' },
                { ph: `A television screen has a diagonal of $${C}$ cm and a width of $${A}$ cm. Find its height.`, cu: 'cm' },
            ]);
            return {
                clue: ctx.ph, answer: String(B), answerDisplay: `${B} ${ctx.cu}`,
                worked: `$b = \\sqrt{${C}^2 - ${A}^2} = \\sqrt{${C * C} - ${A * A}} = \\sqrt{${C * C - A * A}} = ${B}$ ${ctx.cu}`,
                diagram: { type: 'right-triangle', unit: u, a: A, b: B, c: C, missing: 'b' },
            };
        }
        const ph = rc(rng, [
            `A right triangle has hypotenuse $${c * scale}$ ${u} and one leg $${a * scale}$ ${u}. Find the other leg.${pf}`,
            `Calculate the missing leg: hypotenuse $${c * scale}$ ${u}, known leg $${a * scale}$ ${u}.${pf}`,
            `Determine the unknown side of a right triangle with hypotenuse $${c * scale}$ ${u} and leg $${a * scale}$ ${u}.${pf}`,
        ]);
        const worked2 = `$${c*scale}^2 - ${a*scale}^2 = ${(c*scale)**2} - ${(a*scale)**2} = ${(b*scale)**2}$, so $b = ${b*scale}$ ${u}`;
        return { clue: ph, answer: String(b * scale), answerDisplay: `${b * scale} ${u}`, worked: worked2, diagram: { type: 'right-triangle', unit: u, a: a * scale, b: b * scale, c: c * scale, missing: 'b' } };
    }
    if (type === 3) {
        const a = rc(rng, [35, 48, 52, 67, 73, 112, 127]);
        const x = 180 - a;
        const ph = rc(rng, [
            `Two parallel lines are cut by a transversal. The co-interior angles are $${a}$° and $x$°. Find $x$.`,
            `Find the *co-interior* angle to $${a}$° when two parallel lines are cut by a transversal.`,
            `Co-interior angles sum to 180°. One angle measures $${a}$°. Find the *other*.`,
        ]);
        return { clue: ph, answer: String(x), answerDisplay: `${x}°`, worked: `Co-interior angles sum to $180$°, so $x = 180 - ${a} = ${x}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'co-interior' } };
    }
    if (type === 4) {
        const a = rc(rng, [38, 47, 53, 61, 74, 82, 119, 134]);
        const form = ri(rng, 0, 1);
        if (form === 0) {
            // Two steps, and the answer is not the given angle: the corresponding angle at
            // the lower intersection equals a, and its co-interior partner is 180° − a.
            const ph = rc(rng, [
                `Two parallel lines are cut by a transversal. An angle of $${a}$° is marked at the upper intersection. Find the *co-interior* angle to the *corresponding* angle at the lower intersection.`,
                `A transversal cuts two parallel lines, and one angle at the top intersection is $${a}$°. Find the angle co-interior to the angle corresponding to it at the bottom intersection.`,
                `Parallel lines are cut by a transversal. The upper angle shown is $${a}$°. Calculate the *co-interior* angle to the *corresponding* angle below it.`,
                `An angle of $${a}$° sits at the top of a transversal crossing two parallel lines. What is the angle co-interior to the angle corresponding to it at the bottom?`,
            ]);
            return { clue: ph, answer: String(180 - a), answerDisplay: `${180 - a}°`,
                worked: `Corresponding angles are equal, so the lower corresponding angle is $${a}$°. Co-interior angles sum to $180$°, so the answer is $180 - ${a} = ${180 - a}$°`,
                diagram: { type: 'parallel-transversal', a, angleType: 'co-interior' } };
        }
        const ph = rc(rng, [
            `Two parallel lines are cut by a transversal. An *alternate* angle is $${a}$°. Find the equal angle.`,
            `State the *alternate* angle to $${a}$° on a pair of parallel lines.`,
            `Alternate angles are equal. One measures $${a}$°. What is its *alternate* angle?`,
        ]);
        return { clue: ph, answer: String(a), answerDisplay: `${a}°`, worked: `Alternate angles are equal, so $x = ${a}$°`, diagram: { type: 'parallel-transversal', a, angleType: 'alternate' } };
    }
    if (type === 10) {
        // Angles at a point (a full revolution) with algebraic expressions. Answer: x (whole number).
        const x = ri(rng, 12, 60);
        const p = [ri(rng, 1, 3), ri(rng, 1, 3), ri(rng, 1, 3)];
        const k1 = rc(rng, [-10, -5, 5, 10, 15, 20]), k2 = rc(rng, [-10, -5, 5, 10, 15, 20]);
        const P = p[0] + p[1] + p[2];
        const k3 = 360 - P * x - k1 - k2;
        const angs = [p[0] * x + k1, p[1] * x + k2, p[2] * x + k3];
        if (angs.some(v => v < 10 || v > 250)) return _genGeometryCore(rng, diff, allowedOps, opts, _depth + 1);
        const e = [_algExpr(p[0], k1), _algExpr(p[1], k2), _algExpr(p[2], k3)];
        const K = k1 + k2 + k3;
        const ph = rc(rng, [
            `Three angles meet at a point and make a full revolution. They measure $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°. Find the value of $x$.`,
            `The angles around a point are $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°. Find $x$.`,
            `Three angles at a point measure $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°. Calculate the value of $x$.`,
            `Find $x$ given that three angles around a point are $(${e[0]})$°, $(${e[1]})$° and $(${e[2]})$°.`,
        ]);
        return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `Angles at a point sum to $360$°, so $(${e[0]}) + (${e[1]}) + (${e[2]}) = 360$. Collecting terms: $${P}x${_algTerm(K)} = 360$, so $${P}x = ${360 - K}$ and $x = ${x}$` };
    }
    if (type === 11) {
        // Isosceles triangle with algebraic base and apex angles. Answer: x (whole number).
        const x = ri(rng, 8, 25);
        const p = ri(rng, 1, 3), q = ri(rng, 1, 4);
        const k = rc(rng, [5, 10]);
        const m = 180 - (2 * p + q) * x - 2 * k;
        const base = p * x + k, apex = q * x + m;
        if (base < 10 || base >= 90 || apex < 10) return _genGeometryCore(rng, diff, allowedOps, opts, _depth + 1);
        const eB = _algExpr(p, k), eA = _algExpr(q, m);
        const C = 2 * k + m, A2 = 2 * p + q;
        const ph = rc(rng, [
            `An isosceles triangle has base angles of $(${eB})$° each and an apex angle of $(${eA})$°. Find the value of $x$.`,
            `In an isosceles triangle, the two equal angles are $(${eB})$° each and the third angle is $(${eA})$°. Find $x$.`,
            `Find $x$ in an isosceles triangle whose base angles are $(${eB})$° and whose apex angle is $(${eA})$°.`,
            `The base angles of an isosceles triangle are each $(${eB})$° and the apex angle is $(${eA})$°. Calculate $x$.`,
        ]);
        return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `Angles in a triangle sum to $180$°, so $2(${eB}) + (${eA}) = 180$. Collecting terms: $${A2}x${_algTerm(C)} = 180$, so $${A2}x = ${180 - C}$ and $x = ${x}$` };
    }
    if (type === 2) {
        // circumference — including from diameter
        const fromDiam = ri(rng, 0, 1);
        if (fromDiam) {
            const d = ri(rng, 4, 30) * 2;
            const r = d / 2;
            const u = _geoUnit(d);
            const ans = round(3.14 * d, 2);
            const fOn = opts.showFormulas?.['circles']?.[diff.toLowerCase()];
            const pf = fOn ? ' Use $C = \\pi d$.' : '';
            const ph = rc(rng, [
                `Find the *circumference* of a circle with diameter $${d}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
                `Calculate the *circumference* of a circle of diameter $${d}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
                `A circle has diameter $${d}$ ${u}. Find its circumference. Use $\\pi \\approx 3.14$.${pf}`,
            ]);
            const workedCircC = `$C = \\pi d \\approx 3.14 \\times ${d} = ${ans}$ ${u}`;
            return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}`, worked: workedCircC, diagram: { type: 'circle', unit: u, r, missing: 'circumference' } };
        }
        const r = ri(rng, 2, 18);
        const u = _geoUnit(r);
        const ans = round(2 * 3.14 * r, 2);
        const fOn = opts.showFormulas?.['circles']?.[diff.toLowerCase()];
        const pf = fOn ? ' Use $C = 2\\pi r$.' : '';
        const ph = rc(rng, [
            `Find the *circumference* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `Calculate the *circumference* of a circle of radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
            `Determine the *circumference* of a circle with radius $${r}$ ${u}. Use $\\pi \\approx 3.14$.${pf}`,
        ]);
        const workedCircC = `$C = 2\\pi r \\approx 2 \\times 3.14 \\times ${r} = ${ans}$ ${u}`;
        return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}`, worked: workedCircC, diagram: { type: 'circle', unit: u, r, missing: 'circumference' } };
    }
    if (type === 5) {
        // find radius given area
        const r3 = ri(rng, 2, 12);
        const u3 = _geoUnit(r3);
        const area3 = round(3.14 * r3 * r3, 2);
        const ph3 = rc(rng, [
            `The *area* of a circle is $${area3}$ ${u3}². Find its radius. Use $\\pi \\approx 3.14$.`,
            `A circle has area $${area3}$ ${u3}². Calculate its radius. Use $\\pi \\approx 3.14$.`,
            `Determine the radius of a circle with area $${area3}$ ${u3}². Use $\\pi \\approx 3.14$.`,
            `Find the radius of a circle whose area is $${area3}$ ${u3}². Use $\\pi \\approx 3.14$.`,
        ]);
        return { clue: ph3, answer: String(r3), answerDisplay: `${r3} ${u3}`, worked: `$r^2 = ${area3} \\div 3.14 = ${r3 * r3}$, so $r = ${r3}$ ${u3}` };
    }
    if (type === 6) {
        // find triangle height given area and base
        const b4 = ri(rng, 2, 14) * 2;
        const h4 = ri(rng, 3, 18);
        const area4 = (b4 * h4) / 2;
        const u4 = _geoUnit(Math.max(b4, h4));
        const fOn4 = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
        const pf4 = fOn4 ? ' Use $A = \\frac{1}{2}bh$.' : '';
        const ph4 = rc(rng, [
            `A triangle has area $${area4}$ ${u4}² and base $${b4}$ ${u4}. Find its *perpendicular height*.${pf4}`,
            `The area of a triangle is $${area4}$ ${u4}² and its base is $${b4}$ ${u4}. Calculate the *height*.${pf4}`,
            `Find the *height* of a triangle with area $${area4}$ ${u4}² and base $${b4}$ ${u4}.${pf4}`,
            `A triangle with base $${b4}$ ${u4} has area $${area4}$ ${u4}². Determine the *perpendicular height*.${pf4}`,
        ]);
        return { clue: ph4, answer: String(h4), answerDisplay: `${h4} ${u4}`, worked: `$h = 2 \\times ${area4} \\div ${b4} = ${2 * area4} \\div ${b4} = ${h4}$ ${u4}` };
    }
    if (type === 8) {
        // rhombus / kite area from diagonals (larger): A = ½ d₁ d₂
        const shape = rc(rng, ['rhombus', 'kite']);
        let d1 = ri(rng, 8, 30), d2 = ri(rng, 8, 30);
        if ((d1 * d2) % 2 !== 0) d2 += 1;
        const ans = (d1 * d2) / 2;
        const u = _geoUnit(Math.max(d1, d2));
        const fOn = opts.showFormulas?.['area-perimeter']?.[diff.toLowerCase()];
        const pf = fOn ? ' Use $A = \\frac{1}{2} d_1 d_2$.' : '';
        const ph = rc(rng, [
            `Find the *area* of a ${shape} with diagonals $${d1}$ ${u} and $${d2}$ ${u}.${pf}`,
            `A ${shape} has diagonals $${d1}$ ${u} and $${d2}$ ${u}. Calculate its area.${pf}`,
            `Calculate the *area* of a ${shape}: diagonals $${d1}$ ${u} and $${d2}$ ${u}.${pf}`,
        ]);
        return { clue: ph, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{1}{2} \\times ${d1} \\times ${d2} = ${ans}$ ${u}²`, diagram: { type: shape, unit: u, d1, d2, missing: 'area' } };
    }
    if (type === 9) {
        // sector of a circle: area = (θ/360)·πr², arc length = (θ/360)·2πr
        const theta = rc(rng, [30, 45, 60, 90, 120, 180, 270]);
        const r = ri(rng, 3, 14);
        const u = _geoUnit(r);
        const wantArc = rng() < 0.5;   // always draw, so seeds stay stable for Geometry
        if (wantArc && opts.circleOnly !== 'area') {
            const ans = round((theta / 360) * 2 * 3.14 * r, 2);
            const ph = rc(rng, [
                `A sector has radius $${r}$ ${u} and a centre angle of $${theta}$°. Find its *arc length*. Use $\\pi \\approx 3.14$.`,
                `Find the *arc length* of a sector with radius $${r}$ ${u} and angle $${theta}$°. Use $\\pi \\approx 3.14$.`,
            ]);
            return { clue: `${ph} Give your answer to 2 decimal places.`, answer: String(ans), answerDisplay: `${ans} ${u}`, worked: `$\\ell = \\frac{${theta}}{360} \\times 2\\pi r \\approx \\frac{${theta}}{360} \\times 2 \\times 3.14 \\times ${r} = ${ans}$ ${u}`, diagram: { type: 'sector', unit: u, r, theta, missing: 'arc' } };
        }
        const ans = round((theta / 360) * 3.14 * r * r, 2);
        const ph = rc(rng, [
            `A sector has radius $${r}$ ${u} and a centre angle of $${theta}$°. Find its *area*. Use $\\pi \\approx 3.14$.`,
            `Find the *area* of a sector with radius $${r}$ ${u} and angle $${theta}$°. Use $\\pi \\approx 3.14$.`,
        ]);
        return { clue: `${ph} Give your answer to 2 decimal places.`, answer: String(ans), answerDisplay: `${ans} ${u}²`, unit: `${u}²`, worked: `$A = \\frac{${theta}}{360} \\times \\pi r^2 \\approx \\frac{${theta}}{360} \\times 3.14 \\times ${r}^2 = ${ans}$ ${u}²`, diagram: { type: 'sector', unit: u, r, theta, missing: 'area' } };
    }
    // type 7: composite shape — rectangle + triangle or two rectangles
    const compForm = ri(rng, 0, 1);
    if (compForm === 0) {
        // L-shape: two rectangles
        const w1 = ri(rng, 3, 8), h1 = ri(rng, 4, 10);
        const w2 = ri(rng, 2, w1 - 1), h2 = ri(rng, 2, 6);
        const area = w1 * h1 + w2 * h2;
        const u = _geoUnit(Math.max(w1, h1));
        const ph = rc(rng, [
            `An L-shaped figure is formed by a $${w1}$ ${u} × $${h1}$ ${u} rectangle and a $${w2}$ ${u} × $${h2}$ ${u} rectangle. Find the total area.`,
            `Find the *area* of an L-shape made from rectangles measuring $${w1}$ ${u} × $${h1}$ ${u} and $${w2}$ ${u} × $${h2}$ ${u}.`,
            `Calculate the total *area* of a composite shape: rectangle $${w1}$ × $${h1}$ ${u} joined with rectangle $${w2}$ × $${h2}$ ${u}.`,
        ]);
        return { clue: ph, answer: String(area), answerDisplay: `${area} ${u}²`, worked: `$A = ${w1} \\times ${h1} + ${w2} \\times ${h2} = ${w1 * h1} + ${w2 * h2} = ${area}$ ${u}²` };
    }
    // rectangle + right triangle on top
    const rW = ri(rng, 4, 10), rH = ri(rng, 3, 8);
    const tH = ri(rng, 2, 6);
    const area = rW * rH + (rW * tH) / 2;
    if (!Number.isInteger(area)) return _genGeometryCore(rng, diff, allowedOps, opts, _depth + 1);
    const u = _geoUnit(Math.max(rW, rH));
    const ph = rc(rng, [
        `A shape is made of a $${rW}$ ${u} × $${rH}$ ${u} rectangle with a triangle (base $${rW}$ ${u}, height $${tH}$ ${u}) on top. Find the total area.`,
        `Find the *area* of a composite figure: a $${rW}$ × $${rH}$ ${u} rectangle plus a triangle with base $${rW}$ ${u} and height $${tH}$ ${u}.`,
        `Calculate the total *area*: rectangle $${rW}$ × $${rH}$ ${u}, triangle base $${rW}$ ${u} height $${tH}$ ${u}.`,
    ]);
    return { clue: ph, answer: String(area), answerDisplay: `${area} ${u}²`, worked: `$A = ${rW} \\times ${rH} + \\frac{1}{2} \\times ${rW} \\times ${tH} = ${rW * rH} + ${(rW * tH) / 2} = ${area}$ ${u}²` };
}

// ============================================================
// === STAGE 5 GENERATORS ===
// ============================================================

// ---- Algebra Stage 5 operations ----------------------------
// Simultaneous equations (the Algebra and Equations topics share this generator).
// Easy: one direct step (add/subtract, substitution, or a single add).
// Medium: one equation must be multiplied before eliminating.
// Hard: both equations multiplied, fractional or rearranged forms, or a worded set-up
// (tickets, coins, ages) that must be written as two equations first.
function _genSimultaneous(rng, diff) {
    const cf = (n) => (n === 1 ? '' : n === -1 ? '-' : String(n));
    const sol = (x, y) => ({ answer: `x=${x},y=${y}`, answerDisplay: `$x = ${x},\\ y = ${y}$` });

    if (diff === 'Easy') {
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const t = ri(rng, 0, 3);
        if (t === 0) {
            const a = x + y, b = x - y;
            return { clue: `Solve:\n$x + y = ${a}$\n$x - y = ${b}$`, ...sol(x, y),
                worked: `Add the equations: $2x = ${a + b}$, so $x = ${x}$; then $y = ${a} - ${x} = ${y}$` };
        }
        if (t === 1) {
            // substitution: y is given as y = x + c, so one substitution gives x
            const yy = y > x ? y : x + 1, c = yy - x, a = x + yy;
            return { clue: `Solve:\n$y = x + ${c}$\n$x + y = ${a}$`, ...sol(x, yy),
                worked: `Substitute $y = x + ${c}$ into $x + y = ${a}$: $2x + ${c} = ${a}$, so $x = ${x}$ and $y = ${x} + ${c} = ${yy}$` };
        }
        if (t === 2) {
            // substitution: y is given as a number
            const m = rc(rng, [2, 3]), a = m * x + y;
            return { clue: `Solve:\n$${m}x + y = ${a}$\n$y = ${y}$`, ...sol(x, y),
                worked: `Substitute $y = ${y}$ into $${m}x + y = ${a}$: $${m}x = ${a - y}$, so $x = ${x}$` };
        }
        // a single add eliminates y directly
        const m = rc(rng, [2, 3]), b = m * x - y, a = x + y;
        return { clue: `Solve:\n$${m}x - y = ${b}$\n$x + y = ${a}$`, ...sol(x, y),
            worked: `Add the equations: $${m + 1}x = ${a + b}$, so $x = ${x}$; then $y = ${a} - ${x} = ${y}$` };
    }

    if (diff === 'Medium') {
        // one equation is multiplied by k so that the y-terms can be eliminated
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const k = rc(rng, [2, 3]), a = rc(rng, [1, 2, 3, 4, 5].filter(v => v !== k));
        const t = ri(rng, 0, 3);
        if (t <= 1) {
            // a x + k y = P with x + y = Q (the second equation is multiplied by k)
            const P = a * x + k * y, Q = x + y;
            const first = `$${cf(a)}x + ${k}y = ${P}$`, second = `$x + y = ${Q}$`;
            const clue = t === 0 ? `Solve:\n${first}\n${second}` : `Solve:\n${second}\n${first}`;
            return { clue, ...sol(x, y),
                worked: `Multiply $x + y = ${Q}$ by ${k}: $${k}x + ${k}y = ${k * Q}$; subtract from $${cf(a)}x + ${k}y = ${P}$: $${cf(a - k)}x = ${P - k * Q}$, so $x = ${x}$ and $y = ${Q} - ${x} = ${y}$` };
        }
        if (t === 2) {
            // a x - k y = P with x + y = Q (the second equation is multiplied by k, then added)
            const P = a * x - k * y, Q = x + y;
            return { clue: `Solve:\n$${cf(a)}x - ${k}y = ${P}$\n$x + y = ${Q}$`, ...sol(x, y),
                worked: `Multiply $x + y = ${Q}$ by ${k}: $${k}x + ${k}y = ${k * Q}$; add to $${cf(a)}x - ${k}y = ${P}$: $${cf(a + k)}x = ${P + k * Q}$, so $x = ${x}$ and $y = ${Q} - ${x} = ${y}$` };
        }
        // a x + y = P with x + k y = Q (the first equation is multiplied by k)
        const P = a * x + y, Q = x + k * y;
        return { clue: `Solve:\n$${cf(a)}x + y = ${P}$\n$x + ${k}y = ${Q}$`, ...sol(x, y),
            worked: `Multiply $${cf(a)}x + y = ${P}$ by ${k}: $${k * a}x + ${k}y = ${k * P}$; subtract $x + ${k}y = ${Q}$: $${k * a - 1}x = ${k * P - Q}$, so $x = ${x}$ and $y = ${P} - ${a}\\times${x} = ${y}$` };
    }

    // Hard
    const t = ri(rng, 0, 5);
    if (t === 0) {
        // both equations multiplied: a x + b y = P and c x + d y = Q with b ≠ d
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const a = ri(rng, 1, 5), c = ri(rng, 1, 5), b = rc(rng, [2, 3]), d = rc(rng, [3, 4, 5]);
        if (a * d === c * b) return _genSimultaneous(rng, diff);
        const P = a * x + b * y, Q = c * x + d * y;
        return { clue: `Solve:\n$${cf(a)}x + ${b}y = ${P}$\n$${cf(c)}x + ${d}y = ${Q}$`, ...sol(x, y),
            worked: `Multiply the first equation by ${d} and the second by ${b}: $${a * d}x + ${b * d}y = ${d * P}$ and $${c * b}x + ${b * d}y = ${b * Q}$; subtract: $${cf(a * d - c * b)}x = ${d * P - b * Q}$, so $x = ${x}$ and $y = ${y}$` };
    }
    if (t === 1) {
        // fractional coefficients: x/p + y/q = S and x + y = T with x = p u, y = q v
        const p = rc(rng, [2, 3, 4]), q = rc(rng, [2, 3, 4, 5].filter(v => v !== p));
        const u = ri(rng, 1, 6), v = ri(rng, 1, 6);
        const X = p * u, Y = q * v, S = u + v, T = X + Y;
        return { clue: `Solve:\n$\\dfrac{x}{${p}} + \\dfrac{y}{${q}} = ${S}$\n$x + y = ${T}$`, ...sol(X, Y),
            worked: `Multiply the first equation by ${p * q} to clear fractions: $${q}x + ${p}y = ${p * q * S}$; multiply the second by ${p} and subtract: $${cf(q - p)}x = ${p * q * S - p * T}$, so $x = ${X}$ and $y = ${T} - ${X} = ${Y}$` };
    }
    if (t === 2) {
        // rearranged: a x = y + P and c y = x + Q
        const x = ri(rng, 1, 8), y = ri(rng, 1, 8);
        const a = rc(rng, [2, 3]), c = rc(rng, [2, 3]);
        const P = a * x - y, Q = c * y - x;
        if (P <= 0 || Q <= 0) return _genSimultaneous(rng, diff);
        return { clue: `Solve:\n$${a}x = y + ${P}$\n$${c}y = x + ${Q}$`, ...sol(x, y),
            worked: `Rearrange to $${a}x - y = ${P}$ and $-x + ${c}y = ${Q}$; multiply the first by ${c} and add: $${a * c - 1}x = ${c * P + Q}$, so $x = ${x}$ and $y = ${a}x - ${P} = ${y}$` };
    }
    if (t === 3) {
        // worded: tickets
        const [pA, pS] = rc(rng, [[12, 8], [15, 10], [10, 5], [18, 6]]);
        const xa = ri(rng, 2, 6), ys = ri(rng, 2, 6);
        const N = xa + ys, T = pA * xa + pS * ys;
        return { clue: `Adult tickets to a concert cost \\$${pA} and student tickets cost \\$${pS}. A total of ${N} tickets were sold for \\$${T}. Let $x$ be the number of adult tickets and $y$ the number of student tickets. Find $x$ and $y$.`, ...sol(xa, ys),
            worked: `Multiply $x + y = ${N}$ by ${pS}: $${pS}x + ${pS}y = ${pS * N}$; subtract from $${pA}x + ${pS}y = ${T}$: $${pA - pS}x = ${T - pS * N}$, so $x = ${xa}$ and $y = ${N} - ${xa} = ${ys}$` };
    }
    if (t === 4) {
        // worded: coins (x coins of c1 cents, y coins of c2 cents)
        const [c1, c2] = rc(rng, [[10, 20], [20, 50], [10, 50], [5, 20]]);
        const xa = ri(rng, 2, 7), ys = ri(rng, 2, 7);
        const N = xa + ys, V = c1 * xa + c2 * ys;
        return { clue: `A purse holds ${N} coins, all ${c1}-cent or ${c2}-cent coins, worth ${V} cents. Let $x$ be the number of ${c1}-cent coins and $y$ the number of ${c2}-cent coins. Find $x$ and $y$.`, ...sol(xa, ys),
            worked: `Multiply $x + y = ${N}$ by ${c1}: $${c1}x + ${c1}y = ${c1 * N}$; subtract from $${c1}x + ${c2}y = ${V}$: $${c2 - c1}y = ${V - c1 * N}$, so $y = ${ys}$ and $x = ${N} - ${ys} = ${xa}$` };
    }
    // worded: ages (x older, y younger); in N years x + N = 2(y + N), so x - 2y = N
    const yy = ri(rng, 3, 12), xx = 2 * yy + ri(rng, 1, 8);
    const S = xx + yy, N = xx - 2 * yy;
    return { clue: `The sum of two people's ages is ${S}. In ${N} ${N === 1 ? 'year' : 'years'}, the older person will be twice as old as the younger. Let $x$ be the older person's age and $y$ the younger person's age. Find $x$ and $y$.`, ...sol(xx, yy),
        worked: `The equations are $x + y = ${S}$ and $x - 2y = ${N}$; subtract: $3y = ${S - N}$, so $y = ${yy}$ and $x = ${S} - ${yy} = ${xx}$` };
}

// Lead-in wordings for the algebra clue types (the colon is added by each template).
const EXPAND_VERBS = ['Expand', 'Expand and simplify', 'Multiply out the brackets', 'Expand the brackets',
    'Remove the brackets and simplify', 'Use the distributive law to expand', 'Write without brackets', 'Expand the product'];
const FACTORISE_VERBS = ['Factorise', 'Factorise the expression', 'Factorise completely', 'Write in factorised form',
    'Factorise fully', 'Express in factorised form', 'Write as a product of factors', 'Fully factorise'];
const ALG_FRACTION_VERBS = ['Simplify', 'Simplify fully', 'Write as a single fraction in simplest form',
    'Simplify the algebraic fraction', 'Combine and simplify', 'Write in simplest form', 'Give as a single simplified fraction',
    'Express as a single fraction, simplified'];

// Linear expression k·x + e written in the house style: "x", "-x", "3x", "x + 4",
// "-x - 6", or just the constant when k = 0.
function _linearText(k, e) {
    if (k === 0) return String(e);
    const kx = k === 1 ? 'x' : k === -1 ? '-x' : `${k}x`;
    if (e === 0) return kx;
    return e > 0 ? `${kx} + ${e}` : `${kx} - ${-e}`;
}

function _genAlgebraOp(rng, diff, op) {
    const verb = rc(rng, EXPAND_VERBS) + ':';

    if (op === 'expand') {
        if (diff === 'Easy') {
            if (rng() < 0.4) {
                // perfect square (x + a)^2 = x² + 2a·x + a²
                const a = ri(rng, 1, 7), mid = 2 * a, last = a * a;
                return { clue: `${verb}\n$(x + ${a})^2$`, answer: `x²+${mid}x+${last}`, answerDisplay: `$x^2 + ${mid}x + ${last}$`,
                    worked: `$(x + ${a})(x + ${a}) = x^2 + ${a}x + ${a}x + ${last} = x^2 + ${mid}x + ${last}$` };
            }
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a + b, last = a * b;
            return { clue: `${verb}\n$(x + ${a})(x + ${b})$`, answer: `x²+${mid}x+${last}`, answerDisplay: `$x^2 + ${mid}x + ${last}$`,
                worked: `$x^2 + ${b}x + ${a}x + ${last} = x^2 + ${mid}x + ${last}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.4) {
                // difference of two squares (x + a)(x − a) = x² − a²
                const a = ri(rng, 2, 9);
                return { clue: `${verb}\n$(x + ${a})(x - ${a})$`, answer: `x²-${a * a}`, answerDisplay: `$x^2 - ${a * a}$`,
                    worked: `$x^2 - ${a}x + ${a}x - ${a * a} = x^2 - ${a * a}$` };
            }
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a - b, last = -a * b;
            const midPart  = mid === 0 ? '' : (mid > 0 ? `+${mid}x` : `${mid}x`);
            // Display signs always have a space on both sides: "x² - 2x - 15", never "x² -2x -15".
            const midDisp  = mid === 0 ? '' : (mid > 0 ? ` + ${mid}x` : ` - ${Math.abs(mid)}x`);
            const lStr = last >= 0 ? `+${last}` : `${last}`;
            const lDisp = last >= 0 ? ` + ${last}` : ` - ${Math.abs(last)}`;
            return { clue: `${verb}\n$(x + ${a})(x - ${b})$`, answer: `x²${midPart}${lStr}`, answerDisplay: `$x^2${midDisp}${lDisp}$`,
                worked: `$x^2 - ${b}x + ${a}x - ${a * b} = x^2${midDisp}${lDisp}$` };
        }
        // Hard: (ax + b)(cx + d) or a perfect square (ax + b)²
        if (rng() < 0.4) {
            const a = ri(rng, 2, 5), b = ri(rng, 1, 6);
            const lead = a * a, mid = 2 * a * b, last = b * b;
            return { clue: `${rc(rng, EXPAND_VERBS)}:\n$(${a}x + ${b})^2$`,
                answer: `${lead}x²+${mid}x+${last}`, answerDisplay: `$${lead}x^2 + ${mid}x + ${last}$`,
                worked: `$(${a}x + ${b})(${a}x + ${b}) = ${lead}x^2 + ${mid}x + ${last}$` };
        }
        const a = ri(rng, 2, 4), b = ri(rng, 1, 6), c = ri(rng, 2, 4), d = ri(rng, 1, 6);
        const lead = a * c, mid2 = a * d + b * c, last2 = b * d;
        const m2Str = mid2 >= 0 ? `+${mid2}` : `${mid2}`;
        const expandVerb = rc(rng, EXPAND_VERBS) + ':';
        // "8x^2 + 28x + 24": a space after the sign as well as before it (a bare "+28x" read as a typo)
        return { clue: `${expandVerb}\n$(${a}x + ${b})(${c}x + ${d})$`, answer: `${lead}x²${m2Str}x+${last2}`, answerDisplay: `$${lead}x^2 ${mid2 >= 0 ? '+' : '-'} ${Math.abs(mid2)}x + ${last2}$`,
            worked: `$${lead}x^2 + ${a * d}x + ${b * c}x + ${last2} = ${lead}x^2 + ${mid2}x + ${last2}$` };
    }

    if (op === 'factorise') {
        if (diff === 'Easy') {
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            const mid = a + b, last = a * b;
            return { clue: `${rc(rng, FACTORISE_VERBS)}:\n$x^2 + ${mid}x + ${last}$`, answer: `(x+${a})(x+${b})`, answerDisplay: `$(x + ${a})(x + ${b})$`,
                worked: `Two numbers that multiply to $${last}$ and add to $${mid}$ are $${a}$ and $${b}$, so $(x + ${a})(x + ${b})$` };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            const fmv = rc(rng, FACTORISE_VERBS) + ':';
            if (type === 0) {
                // Perfect square
                const a = ri(rng, 2, 7);
                return { clue: `${fmv}\n$x^2 + ${2 * a}x + ${a * a}$`, answer: `(x+${a})²`, answerDisplay: `$(x + ${a})^2$`,
                    worked: `$${a} + ${a} = ${2 * a}$ and $${a} \\times ${a} = ${a * a}$, so $(x + ${a})^2$` };
            }
            if (type === 1) {
                // Trinomial with one negative: (x+a)(x-b) = x² + (a-b)x - ab
                const a = ri(rng, 2, 7), b = ri(rng, 1, a - 1 || 1);
                const mid = a - b;
                const mStr = mid > 0 ? `+ ${mid}` : mid < 0 ? `- ${Math.abs(mid)}` : '';
                return { clue: `${fmv}\n$x^2 ${mStr}x - ${a * b}$`, answer: `(x+${a})(x-${b})`, answerDisplay: `$(x + ${a})(x - ${b})$`,
                    worked: `Numbers that multiply to $-${a * b}$ and add to $${mid}$ are $${a}$ and $-${b}$, so $(x + ${a})(x - ${b})$` };
            }
            // Common factor: ax² + bx = x(ax + b)
            const cf = ri(rng, 2, 5), coeff = ri(rng, 1, 6);
            return { clue: `${fmv}\n$${cf}x^2 + ${cf * coeff}x$`, answer: `${cf}x(x+${coeff})`, answerDisplay: `$${cf}x(x + ${coeff})$`,
                worked: `Take out the common factor $${cf}x$: $${cf}x(x + ${coeff})$` };
        }
        // Hard
        const fv = rc(rng, ['Factorise:', 'Factorise fully:', 'Factorise the expression:', 'Write in factorised form:']);
        const type = ri(rng, 0, 1);
        if (type === 0) {
            // Difference of two squares with larger numbers
            const n = ri(rng, 3, 12);
            return { clue: `${fv}\n$x^2 - ${n * n}$`, answer: `(x+${n})(x-${n})`, answerDisplay: `$(x + ${n})(x - ${n})$`,
                worked: `Difference of two squares: $x^2 - ${n * n} = (x + ${n})(x - ${n})$` };
        }
        // Trinomial with two negative roots: (x-a)(x-b) = x² - (a+b)x + ab
        const a = ri(rng, 2, 8), b = ri(rng, 1, 7);
        if (a === b) return _genAlgebraOp(rng, diff, op);
        const mid = a + b, last = a * b;
        return { clue: `${fv}\n$x^2 - ${mid}x + ${last}$`, answer: `(x-${a})(x-${b})`, answerDisplay: `$(x - ${a})(x - ${b})$`,
            worked: `Two numbers that multiply to $${last}$ and add to $-${mid}$ are $-${a}$ and $-${b}$, so $(x - ${a})(x - ${b})$` };
    }

    // ---- non-monic trinomial factorisation: ax² + bx + c (a ≠ 1) ----
    // Easy: a = 2, all positive. Medium: a up to 4 with negatives. Hard: a up to 6,
    // negatives, and sometimes a common factor to take out first.
    if (op === 'factorise-nonmonic') {
        const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
        const PAIRS_M = [[2, 1], [3, 1], [4, 1], [2, 2]];
        const PAIRS_H = [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [3, 2]];
        const pair = diff === 'Easy' ? [2, 1] : rc(rng, diff === 'Medium' ? PAIRS_M : PAIRS_H);
        const [p, r] = pair;
        const q = diff === 'Easy' ? 2 * ri(rng, 0, 3) + 1 : nz(1, diff === 'Medium' ? 6 : 7);
        const s = diff === 'Easy' ? ri(rng, 1, 8) : nz(1, diff === 'Medium' ? 6 : 7);
        const k = diff === 'Hard' && rng() < 0.5 ? rc(rng, [2, 3]) : 1;
        const a = p * r * k, b = (p * s + q * r) * k, c = q * s * k;
        // both binomials must be fully factorised (no hidden common factor)
        if (b === 0 || gcd(p, Math.abs(q)) !== 1 || gcd(r, Math.abs(s)) !== 1) return _genAlgebraOp(rng, diff, op);
        const trinomial = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]);
        const f1 = _binomStr(p, 'x', q), f2 = _binomStr(r, 'x', s);
        const pre = k > 1 ? String(k) : '';
        if (diff === 'Hard' && k === 1) {
            // Hard: one factor is given and the other must be found (the factor is a check
            // of the trinomial's roots). Not the Medium "Factorise:" sentence.
            const phG = rc(rng, [
                `Factorise $${trinomial}$, given that $${f1}$ is one of its factors.`,
                `One factor of $${trinomial}$ is $${f1}$. Find the other factor and write the trinomial in factorised form.`,
                `Write $${trinomial}$ as a product of two binomials, given that $${f1}$ is a factor.`,
            ]);
            return { clue: phG, answer: `${f1}${f2}`.replace(/\s/g, ''), answerDisplay: `$${f1}${f2}$`,
                worked: `Other factor: $${trinomial} \\div ${f1} = ${f2}$, so $${trinomial} = ${f1}${f2}$` };
        }
        return { clue: `${k > 1 ? 'Factorise fully' : rc(rng, FACTORISE_VERBS)}:\n$${trinomial}$`,
            answer: `${pre}${f1}${f2}`.replace(/\s/g, ''), answerDisplay: `$${pre}${f1}${f2}$`,
            worked: k > 1
                ? `Take out the common factor $${k}$: $${k}(${polyStr([[p * r, 'x^2'], [b / k, 'x'], [q * s, '']])}) = ${pre}${f1}${f2}$`
                : `$${trinomial} = ${f1}${f2}$` };
    }

    // ---- factorise by grouping in pairs ----
    // Easy: xy + nx + my + mn with positive numbers. Medium: signed numbers and a
    // coefficient on x. Hard: coefficients on both pronumerals, the four terms
    // given out of order (rearrange first), or the cubic x³ + ax² + bx + ab.
    if (op === 'factorise-grouping') {
        const sgn = (k) => k < 0 ? `- ${-k}` : `+ ${k}`;
        const nz = (lo, hi) => ri(rng, lo, hi) * (rng() < 0.5 ? 1 : -1);
        if (diff === 'Hard' && rng() < 0.35) {
            const a = ri(rng, 1, 5) * (rng() < 0.5 ? 1 : -1);
            const b = ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
            const ab = a * b;
            // x³ + a x² + b x + ab = x²(x + a) + b(x + a) = (x + a)(x² + b)
            const cubic = `x^3 ${sgn(a)}x^2 ${sgn(b)}x ${sgn(ab)}`;
            const ans = `(x ${a < 0 ? '- ' + (-a) : '+ ' + a})(x^2 ${b < 0 ? '- ' + (-b) : '+ ' + b})`;
            return { clue: `Factorise by grouping:\n$${cubic}$`,
                answer: ans.replace(/\s/g, ''), answerDisplay: `$${ans}$`,
                worked: `$x^2(x ${sgn(a)}) + ${b}(x ${sgn(a)}) = ${ans}$` };
        }
        let a = 1, b = 1, m, n;
        if (diff === 'Easy') { m = ri(rng, 1, 6); n = ri(rng, 1, 6); }
        else {
            m = nz(1, 6); n = nz(1, 6);
            if (diff === 'Medium') { if (m > 0 && n > 0) n = -n; a = ri(rng, 1, 3); }
            else { a = ri(rng, 2, 3); b = ri(rng, 1, 3); }
        }
        // (ax + m)(by + n) = ab·xy + an·x + bm·y + mn
        if (gcd(a, Math.abs(m)) !== 1 || gcd(b, Math.abs(n)) !== 1) return _genAlgebraOp(rng, diff, op);
        let terms = [[a * b, 'xy'], [a * n, 'x'], [b * m, 'y'], [m * n, '']];
        if (diff === 'Hard') {
            terms = rng() < 0.5 ? [terms[1], terms[2], terms[0], terms[3]] : [terms[3], terms[0], terms[2], terms[1]];
        }
        const expr = polyStr(terms);
        const fy = _binomStr(b, 'y', n), fx = _binomStr(a, 'x', m);
        const ax = a === 1 ? 'x' : `${a}x`;
        const mm = Math.abs(m) === 1 ? '' : String(Math.abs(m));
        const ans = `${fx}${fy}`;
        return { clue: `${diff === 'Hard' ? 'Rearrange and factorise by grouping' : rc(rng, ['Factorise by grouping', 'Factorise the expression by grouping'])}:\n$${expr}$`,
            answer: ans.replace(/\s/g, ''), answerDisplay: `$${ans}$`,
            worked: `$${ax}${fy} ${m < 0 ? '-' : '+'} ${mm}${fy} = ${ans}$` };
    }

    // ---- algebraic fractions ----
    if (op === 'alg-fractions') {
        if (diff === 'Easy') {
            // c1·x/p + c2·x/q over a common denominator → (Nx)/D simplified
            const p = rc(rng, [2, 3, 4, 5]), q = rc(rng, [2, 3, 4, 5].filter(d => d !== p));
            const c1 = ri(rng, 1, 5), c2 = ri(rng, 1, 5);
            const L = lcm(p, q);
            const num = c1 * (L / p) + c2 * (L / q);
            const g = gcd(num, L);
            const n2 = num / g, d2 = L / g;
            const coef = n2 === 1 ? '' : String(n2);
            const ansDisp = d2 === 1 ? `${coef}x` : `\\frac{${coef}x}{${d2}}`;
            return { clue: `${rc(rng, ALG_FRACTION_VERBS)}:\n$\\frac{${c1}x}{${p}} + \\frac{${c2}x}{${q}}$`,
                answer: `${coef}x/${d2}`, answerDisplay: `$${ansDisp}$`,
                worked: `Common denominator $${L}$: $${eqChain(`\\frac{${c1 * (L / p)}x + ${c2 * (L / q)}x}{${L}}`, `\\frac{${num}x}{${L}}`, ansDisp)}$` };
        }
        if (diff === 'Medium') {
            // a/(x+m) - b/(x+n) → combined over (x+m)(x+n)
            const m = ri(rng, 1, 5), n = ri(rng, 1, 5);
            if (m === n) return _genAlgebraOp(rng, diff, op);
            const a = ri(rng, 2, 6), b = ri(rng, 2, 6);
            // a(x+n) − b(x+m) = (a−b)x + (an−bm). The collected numerator never shares
            // a factor with (x+m)(x+n) (substituting either root gives a(n−m) or b(n−m) ≠ 0),
            // so this is the simplest form.
            // A negative x-term with a positive constant reads better as "2 - x" than "-x + 2".
            const cx = a - b, c0 = a * n - b * m;
            const numExp = cx < 0 && c0 > 0
                ? `${c0} - ${cx === -1 ? '' : -cx}x`
                : _linearText(cx, c0);
            const den = `(x + ${m})(x + ${n})`;
            return { clue: `${rc(rng, ALG_FRACTION_VERBS)}:\n$\\frac{${a}}{x + ${m}} - \\frac{${b}}{x + ${n}}$`,
                answer: 'expression',
                answerDisplay: `$\\dfrac{${numExp}}{${den}}$`,
                worked: `Common denominator $${den}$: $\\dfrac{${a}(x + ${n}) - ${b}(x + ${m})}{${den}} = \\dfrac{${numExp}}{${den}}$` };
        }
        // Hard: simplify (x² − a²) / (x² + (a+b)x + ab) = (x−a)/(x+b)
        const a = ri(rng, 2, 6); let b = ri(rng, 1, 6);
        if (b === a) b = a + 1;
        return { clue: `${rc(rng, ['Simplify by factorising', 'Simplify fully by factorising', 'Factorise and simplify', 'Simplify, factorising where possible', 'Factorise the numerator and denominator, then simplify', 'Reduce to simplest form by factorising', 'Cancel common factors after factorising', 'Simplify by factorising, where possible'])}:\n$\\dfrac{x^2 - ${a * a}}{x^2 + ${a + b}x + ${a * b}}$`,
            answer: `(x-${a})/(x+${b})`, answerDisplay: `$\\dfrac{x - ${a}}{x + ${b}}$`,
            worked: `$\\dfrac{(x-${a})(x+${a})}{(x+${a})(x+${b})} = \\dfrac{x-${a}}{x+${b}}$` };
    }

    if (op === 'quadratic-solve') {
        const sv = rc(rng, SOLVE_VERBS);
        if (diff === 'Easy') {
            // x² = n² → x = ±n (n = 2..12), or x² + k = n² + k with k = 1..9 (one step to undo the
            // constant, then the root): 11 + 72 = 83 equations, each with six verbs.
            if (rng() < 0.4) {
                const n = ri(rng, 2, 12);
                return { clue: `${sv}\n$x^2 = ${n * n}$`, answer: `±${n}`, answerDisplay: `$x = \\pm ${n}$`,
                    worked: `Take the square root of both sides: $x = \\pm\\sqrt{${n * n}} = \\pm ${n}$` };
            }
            const n = ri(rng, 2, 9), k = ri(rng, 1, 9), m = n * n + k;
            return { clue: `${sv}\n$x^2 + ${k} = ${m}$`, answer: `±${n}`, answerDisplay: `$x = \\pm ${n}$`,
                worked: `Subtract $${k}$ from both sides: $x^2 = ${n * n}$, so $x = \\pm\\sqrt{${n * n}} = \\pm ${n}$` };
        }
        if (diff === 'Medium') {
            // (x-a)(x-b) = 0 where a,b > 0, a ≠ b
            const a = ri(rng, 1, 7), b = ri(rng, 1, 7);
            if (a === b) {
                const b2 = a + 1;
                const mid = -(a + b2), last = a * b2;
                return { clue: `${sv}\n$x^2 ${mid}x + ${last} = 0$`, answer: `x=${a},${b2}`, answerDisplay: `$x = ${a}$ or $x = ${b2}$`,
                    worked: `$(x - ${a})(x - ${b2}) = 0$, so $x = ${a}$ or $x = ${b2}$` };
            }
            const mid = -(a + b), last = a * b;
            const mStr = mid >= 0 ? `+ ${mid}` : `- ${Math.abs(mid)}`;
            return { clue: `${sv}\n$x^2 ${mStr}x + ${last} = 0$`, answer: `x=${a},${b}`, answerDisplay: `$x = ${a}$ or $x = ${b}$`,
                worked: `$(x - ${a})(x - ${b}) = 0$, so $x = ${a}$ or $x = ${b}$` };
        }
        // Hard: (x-a)(x+b) = 0, one negative root; mid = b-a (coeff of x in expansion)
        const a = ri(rng, 2, 6), b = ri(rng, 1, 5);
        if (a === b) return _genAlgebraOp(rng, diff, op);
        const mid = b - a, last = -a * b;
        const mStr = mid >= 0 ? `+ ${mid}` : `- ${Math.abs(mid)}`;
        const lStr = last >= 0 ? `+ ${last}` : `- ${Math.abs(last)}`;
        return { clue: `${sv}\n$x^2 ${mStr}x ${lStr} = 0$`, answer: `x=${a},-${b}`, answerDisplay: `$x = ${a}$ or $x = -${b}$`,
            worked: `$(x - ${a})(x + ${b}) = 0$, so $x = ${a}$ or $x = -${b}$` };
    }

    if (op === 'indices-laws') {
        const sv = rc(rng, CALC_VERBS);
        if (diff === 'Easy') {
            const base = ri(rng, 2, 6), m = ri(rng, 2, 4), n = ri(rng, 1, 3);
            const sum = m + n;
            const ans = Math.pow(base, sum);
            if (ans > 99999) return null;
            return { clue: `${sv}\n$${base}^{${m}} \\times ${base}^{${n}}$`, answer: String(ans), answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                worked: `$${base}^{${m}+${n}} = ${base}^{${sum}} = ${ans}$` };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            if (type === 0) {
                const base = ri(rng, 2, 6), n2 = ri(rng, 2, 4), extra = ri(rng, 2, 4);
                const m2 = n2 + extra;
                return {
                    clue: rc(rng, [
                        `Simplify $${base}^{${m2}} \\div ${base}^{${n2}}$, writing your answer as a power of $${base}$.`,
                        `Write $${base}^{${m2}} \\div ${base}^{${n2}}$ as a single power of $${base}$.`,
                        `Simplify $${base}^{${m2}} \\div ${base}^{${n2}}$ and give your answer as a power of $${base}$.`,
                    ]),
                    answer: `${base}^${extra}`,
                    answerDisplay: `$${base}^{${extra}}$`,
                    worked: `Subtract the powers: $${base}^{${m2}-${n2}} = ${base}^{${extra}}$`,
                };
            }
            const base = ri(rng, 2, 5), m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const prod = m * n;
            return {
                clue: rc(rng, [
                    `Simplify $(${base}^{${m}})^{${n}}$, writing your answer as a power of $${base}$.`,
                    `Write $(${base}^{${m}})^{${n}}$ as a single power of $${base}$.`,
                    `Simplify $(${base}^{${m}})^{${n}}$ and give your answer as a power of $${base}$.`,
                ]),
                answer: `${base}^${prod}`,
                answerDisplay: `$${base}^{${prod}}$`,
                worked: `Multiply the powers: $${base}^{${m} \\times ${n}} = ${base}^{${prod}}$`,
            };
        }
        // Hard: combined laws — a^m × a^n ÷ a^p
        const base = ri(rng, 2, 5);
        const m = ri(rng, 2, 5), n = ri(rng, 2, 4), p = ri(rng, 1, 3);
        const total = m + n - p;
        if (total < 1) return null;
        return {
            clue: rc(rng, [
                `Simplify $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$, writing your answer as a power of $${base}$.`,
                `Write $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a single power of $${base}$.`,
                `Simplify $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ and give your answer as a power of $${base}$.`,
                `Express $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a single power of $${base}$.`,
                `Combine $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ into one power of $${base}$.`,
                `Use the index laws to write $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$ as a power of $${base}$.`,
                `Find a single index for $${base}$ equal to $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$.`,
                `What power of $${base}$ is equal to $${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$?`,
            ]),
            answer: `${base}^${total}`,
            answerDisplay: `$${base}^{${total}}$`,
            worked: `$${base}^{${m}+${n}-${p}} = ${base}^{${total}}$`,
        };
    }

    // Graph reading lives in Equations / simultaneous; this option is algebraic methods only.
    if (op === 'simultaneous') return _genSimultaneous(rng, diff);

    if (op === 'surds-simplify') {
        const sv = rc(rng, ['Simplify:', 'Simplify the surd:', 'Write in simplest form:', 'Express in simplest surd form:',
            'Write in simplest surd form:', 'Simplify this surd:', 'Express as a simplified surd:', 'Write as a surd in simplest form:']);
        // Hard: rationalise the denominator  a/√n = a√n / n
        if (diff === 'Hard' && rng() < 0.4) {
            const n = rc(rng, [2, 3, 5, 7]);
            const a = rc(rng, [1, 2, 3, 4, 5, 6].filter(v => gcd(v, n) === 1));
            return { clue: `Rationalise the denominator:\n$\\dfrac{${a}}{\\sqrt{${n}}}$`,
                answer: `${a}√${n}/${n}`, answerDisplay: `$\\dfrac{${a}\\sqrt{${n}}}{${n}}$`,
                worked: `$\\dfrac{${a}}{\\sqrt{${n}}} \\times \\dfrac{\\sqrt{${n}}}{\\sqrt{${n}}} = \\dfrac{${a}\\sqrt{${n}}}{${n}}$` };
        }
        // Hard (the rest): work backwards, collect like surds after simplifying, or find a
        // student's error. Medium only ever simplifies a single surd.
        if (diff === 'Hard') {
            const hv = ri(rng, 0, 2);
            const k = ri(rng, 2, 6), n = rc(rng, [2, 3, 5, 6, 7, 10, 11]);
            if (hv === 0) {
                // Two outer coefficients on unsimplified surds: simplify each, then add.
                const c1 = ri(rng, 2, 3), c2 = ri(rng, 1, 3);
                const k2 = ri(rng, 1, 3), k1 = k2 + ri(rng, 1, 2);
                const A = k1 * k1 * n, B = k2 * k2 * n;
                const coef = c1 * k1 + c2 * k2;
                const ph = rc(rng, [
                    `Simplify each surd first, then collect like terms: $${c1}\\sqrt{${A}} + ${c2}\\sqrt{${B}}$.`,
                    `Write $${c1}\\sqrt{${A}} + ${c2}\\sqrt{${B}}$ in simplest surd form.`,
                ]);
                return { clue: ph, answer: `${coef}√${n}`, answerDisplay: `$${coef}\\sqrt{${n}}$`,
                    worked: `$${c1}\\sqrt{${A}} = ${c1 * k1}\\sqrt{${n}}$ and $${c2}\\sqrt{${B}} = ${c2 * k2}\\sqrt{${n}}$, so the total is $${coef}\\sqrt{${n}}$` };
            }
            if (hv === 1) {
                const k2 = ri(rng, 1, 3), k1 = k2 + ri(rng, 1, 3), minus = rng() < 0.4;
                const A = k1 * k1 * n, B = k2 * k2 * n;
                const coef = minus ? k1 - k2 : k1 + k2;
                const op2 = minus ? '-' : '+';
                const ph = rc(rng, [
                    `Simplify each surd, then collect like terms: $\\sqrt{${A}} ${op2} \\sqrt{${B}}$.`,
                    `Write $\\sqrt{${A}} ${op2} \\sqrt{${B}}$ in simplest surd form.`,
                ]);
                return { clue: ph, answer: `${coef}√${n}`, answerDisplay: `$${coef}\\sqrt{${n}}$`,
                    worked: `$\\sqrt{${A}} = ${k1}\\sqrt{${n}}$ and $\\sqrt{${B}} = ${k2}\\sqrt{${n}}$, so $${k1}\\sqrt{${n}} ${op2} ${k2}\\sqrt{${n}} = ${coef}\\sqrt{${n}}$` };
            }
            const wrongVal = k * n;
            const ph = rc(rng, [
                `A student wrote $\\sqrt{${k * k * n}} = ${wrongVal}$. Find the correct answer in simplest surd form.`,
                `Find the error in this working, then give the correct simplest surd: $\\sqrt{${k * k * n}} = ${wrongVal}$.`,
            ]);
            return { clue: ph, answer: `${k}√${n}`, answerDisplay: `$${k}\\sqrt{${n}}$`,
                worked: `$\\sqrt{${k * k * n}} = \\sqrt{${k}^2 \\times ${n}} = ${k}\\sqrt{${n}}$; the student multiplied instead of taking the square root of $${k}^2$` };
        }
        // Difficulty scaling: Easy k=2-3, Medium k=2-5, Hard k=3-7
        const [kLo, kHi, nPool] = diff === 'Easy'
            ? [2, 4, [2, 3, 5, 6, 7]]
            : diff === 'Medium'
            ? [2, 5, [2, 3, 5, 6, 7]]
            : [3, 7, [2, 3, 5, 6, 7, 10, 11]];
        const k = ri(rng, kLo, kHi), n = rc(rng, nPool), radicand = k * k * n;
        // Medium/Hard: sometimes carry an outer coefficient  c·√(k²n) = (c·k)√n
        if (diff !== 'Easy' && rng() < 0.4) {
            const c = ri(rng, 2, 4);
            return { clue: `${sv}\n$${c}\\sqrt{${radicand}}$`, answer: `${c * k}√${n}`, answerDisplay: `$${c * k}\\sqrt{${n}}$`,
                worked: `$${c}\\sqrt{${radicand}} = ${c} \\times ${k}\\sqrt{${n}} = ${c * k}\\sqrt{${n}}$` };
        }
        return { clue: `${sv}\n$\\sqrt{${radicand}}$`, answer: `${k}√${n}`, answerDisplay: `$${k}\\sqrt{${n}}$`,
            worked: `$\\sqrt{${radicand}} = \\sqrt{${k * k} \\times ${n}} = ${k}\\sqrt{${n}}$` };
    }

    if (op === 'surds-operate') {
        const sv = rc(rng, ['Simplify:', 'Evaluate:']);
        if (diff === 'Easy') {
            const k1 = ri(rng, 1, 5), k2 = ri(rng, 1, 5), n = rc(rng, [2, 3, 5, 6, 7]);
            const sum = k1 + k2;
            return { clue: `${sv}\n$${k1}\\sqrt{${n}} + ${k2}\\sqrt{${n}}$`, answer: `${sum}√${n}`, answerDisplay: `$${sum}\\sqrt{${n}}$`,
                worked: `Like surds: add the coefficients, $${k1} + ${k2} = ${sum}$, so $${sum}\\sqrt{${n}}$` };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const k1 = ri(rng, 2, 6), k2 = ri(rng, 1, k1 - 1 || 1), n = rc(rng, [2, 3, 5, 6, 7]);
            if (type === 0) {
                // Subtraction
                const diff2 = k1 - k2;
                return { clue: `${sv}\n$${k1}\\sqrt{${n}} - ${k2}\\sqrt{${n}}$`, answer: `${diff2}√${n}`, answerDisplay: `$${diff2}\\sqrt{${n}}$`,
                    worked: `Like surds: subtract the coefficients, $${k1} - ${k2} = ${diff2}$, so $${diff2}\\sqrt{${n}}$` };
            }
            // Multiplication
            const prod = k1 * k2 * n;
            return { clue: `${sv}\n$${k1}\\sqrt{${n}} \\times ${k2}\\sqrt{${n}}$`, answer: String(prod), answerDisplay: `$${prod}$`,
                worked: `$\\sqrt{${n}} \\times \\sqrt{${n}} = ${n}$, so $${k1} \\times ${k2} \\times ${n} = ${prod}$` };
        }
        // Hard: multiply surds with different radicands (simplify result)
        const k1 = ri(rng, 1, 4), k2 = ri(rng, 1, 4);
        const n1 = rc(rng, [2, 3, 5]), n2 = rc(rng, [2, 3, 5, 6]);
        const prod = k1 * k2;
        const radicand = n1 * n2;
        // Simplest form: pull the largest square factor out of the radical (k·√r = (k·sq)·√rad).
        const { k: sq, rad } = _surd(radicand);
        const outer = prod * sq;
        if (rad === 1) {
            return { clue: `${sv}\n$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}}$`, answer: String(outer), answerDisplay: `$${outer}$`,
                worked: `$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}} = ${prod}\\sqrt{${radicand}} = ${prod} \\times ${sq} = ${outer}$` };
        }
        const simplified = sq === 1
            ? `${prod === 1 ? '' : prod}\\sqrt{${radicand}}`
            : `${prod}\\sqrt{${radicand}} = ${prod} \\times ${sq}\\sqrt{${rad}} = ${outer}\\sqrt{${rad}}`;
        return { clue: `${sv}\n$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}}$`, answer: outer === 1 ? `√${rad}` : `${outer}√${rad}`,
            answerDisplay: outer === 1 ? `$\\sqrt{${rad}}$` : `$${outer}\\sqrt{${rad}}$`,
            worked: `$${k1}\\sqrt{${n1}} \\times ${k2}\\sqrt{${n2}} = ${simplified}$` };
    }

    return null;
}

// ============================================================
// NEW ALGEBRA SUB-OPS — like terms, expand & simplify, factorise
// (HCF / common bracket), and writing expressions from words.
// Every answer is built constructively from the chosen coefficients,
// so it is correct by construction; the test suite re-checks each by
// substituting numbers into both the clue and the answer.
// ============================================================
const _ALG_VARS = ['x', 'y', 'a', 'b', 'm', 'n', 'p', 'k', 't'];
function _otherVar(rng, ...used) { let w; do { w = rc(rng, _ALG_VARS); } while (used.includes(w)); return w; }

// Format an ordered term list as a signed LaTeX string. Each term is
// { c: coefficient, v: variable string ('' for a constant, 'x', 'x^2', 'xy', …) }.
// Zero-coefficient terms are dropped; ±1 coefficients collapse (1x → x, -1x → -x).
function _polyLatex(terms) {
    let out = '';
    for (const { c, v } of terms) {
        if (c === 0) continue;
        const mag = Math.abs(c);
        const body = v === '' ? `${mag}` : (mag === 1 ? v : `${mag}${v}`);
        out += out === '' ? (c < 0 ? `-${body}` : body) : (c < 0 ? ` - ${body}` : ` + ${body}`);
    }
    return out === '' ? '0' : out;
}

// Sum an ordered term list by variable, drop zeros, and order canonically:
// squared terms first, then other variables alphabetically, constant last.
function _combineTerms(terms) {
    const m = new Map();
    for (const { c, v } of terms) m.set(v, (m.get(v) || 0) + c);
    const rank = v => (v === '' ? 2 : /\^2/.test(v) ? 0 : 1);
    return [...m.entries()].map(([v, c]) => ({ c, v }))
        .filter(t => t.c !== 0)
        .sort((a, b) => rank(a.v) - rank(b.v) || (a.v < b.v ? -1 : a.v > b.v ? 1 : 0));
}

// Build a {clue, answer, answerDisplay, worked} from a clue expression string
// and the fully simplified answer term list.
function _mkAlg(clueExpr, verb, answerTerms, worked) {
    const combined = _combineTerms(answerTerms);
    if (combined.length === 0) return null;          // everything cancelled — skip
    const ans = _polyLatex(combined);
    return {
        clue: `${verb}:\n$${clueExpr}$`,
        answer: ans.replace(/ /g, ''),
        answerDisplay: `$${ans}$`,
        worked: worked || `Collect like terms: $${_polyLatex(answerTerms)} = ${ans}$`,
    };
}

// Worked line for an expansion or collection: the expression, then its simplified form.
function _algWorked(lhs, terms) {
    return `$${lhs} = ${_polyLatex(_combineTerms(terms))}$`;
}

// ---- 1. Adding & subtracting like terms --------------------
function _genLikeTerms(rng, diff) {
    const v = rc(rng, _ALG_VARS);
    if (diff === 'Easy') {
        // a·v ± b·v with a positive result
        if (rng() < 0.5) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 9);
            const t = [{ c: a, v }, { c: b, v }];
            return _mkAlg(_polyLatex(t), 'Simplify', t, _algWorked(_polyLatex(t), t));
        }
        const a = ri(rng, 6, 12), b = ri(rng, 1, a - 1);
        const t = [{ c: a, v }, { c: -b, v }];
        return _mkAlg(_polyLatex(t), 'Simplify', t, _algWorked(_polyLatex(t), t));
    }
    if (diff === 'Medium') {
        // two variables, four terms scrambled; later occurrences may be negative
        const w = _otherVar(rng, v);
        const a1 = ri(rng, 2, 8), b1 = ri(rng, 2, 8);
        const a2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        const b2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        if (a1 + a2 === 0 || b1 + b2 === 0) return null;     // keep both variables present
        const terms = [{ c: a1, v }, { c: b1, v: w }, { c: a2, v }, { c: b2, v: w }];
        return _mkAlg(_polyLatex(terms), 'Simplify', terms, _algWorked(_polyLatex(terms), terms));
    }
    // Hard: a quadratic-ish mix — v², v and a constant, scrambled
    const sq1 = ri(rng, 1, 4), sq2 = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
    const l1 = ri(rng, 2, 6), l2 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
    const c1 = ri(rng, 1, 8), c2 = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
    if (sq1 + sq2 === 0) return null;                         // keep the v² term
    const sqv = `${v}^2`;
    const terms = [{ c: sq1, v: sqv }, { c: l1, v }, { c: c1, v: '' },
        { c: sq2, v: sqv }, { c: l2, v }, { c: c2, v: '' }];
    return _mkAlg(_polyLatex(terms), 'Simplify', terms, _algWorked(_polyLatex(terms), terms));
}

// ---- 2. Expand brackets and simplify -----------------------
function _genExpandSimplify(rng, diff) {
    if (diff === 'Easy') {
        // a(x ± b)
        const a = ri(rng, 2, 6), b = ri(rng, 1, 9), s = rng() < 0.5 ? 1 : -1;
        const clue = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s * b, v: '' }])})`;
        const terms = [{ c: a, v: 'x' }, { c: a * s * b, v: '' }];
        return _mkAlg(clue, rc(rng, ['Expand', 'Expand the brackets', 'Multiply out the brackets', 'Expand and simplify']), terms,
            `$${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s * b, v: '' }])}) = ${_polyLatex(terms)}$`);
    }
    if (diff === 'Medium') {
        const type = ri(rng, 0, 2);
        if (type === 0) {
            // a(bx ± c)
            const a = ri(rng, 2, 5), b = ri(rng, 2, 5), c = ri(rng, 1, 7), s = rng() < 0.5 ? 1 : -1;
            const clue = `${a}(${_polyLatex([{ c: b, v: 'x' }, { c: s * c, v: '' }])})`;
            const t = [{ c: a * b, v: 'x' }, { c: a * s * c, v: '' }];
            return _mkAlg(clue, 'Expand', t, _algWorked(clue, t));
        }
        if (type === 1) {
            // x(x ± b)  → x² ± bx
            const b = ri(rng, 1, 9), s = rng() < 0.5 ? 1 : -1;
            const clue = `x(${_polyLatex([{ c: 1, v: 'x' }, { c: s * b, v: '' }])})`;
            const t = [{ c: 1, v: 'x^2' }, { c: s * b, v: 'x' }];
            return _mkAlg(clue, 'Expand', t, _algWorked(clue, t));
        }
        // a(x ± b) ± c  (expand then collect the constant)
        const a = ri(rng, 2, 6), b = ri(rng, 1, 7), c = ri(rng, 1, 9);
        const s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1;
        const clue = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s1 * b, v: '' }])}) ${s2 > 0 ? '+' : '-'} ${c}`;
        const t = [{ c: a, v: 'x' }, { c: a * s1 * b, v: '' }, { c: s2 * c, v: '' }];
        return _mkAlg(clue, 'Expand and simplify', t, _algWorked(clue, t));
    }
    // Hard: a(x ± b) ± c(x ± d) → collect like terms
    const a = ri(rng, 2, 5), b = ri(rng, 1, 8), c = ri(rng, 2, 5), d = ri(rng, 1, 8);
    const s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1, sBracket = rng() < 0.5 ? 1 : -1;
    if (a + sBracket * c === 0) return null;                  // keep an x term in the answer
    const left = `${a}(${_polyLatex([{ c: 1, v: 'x' }, { c: s1 * b, v: '' }])})`;
    const right = `${c}(${_polyLatex([{ c: 1, v: 'x' }, { c: s2 * d, v: '' }])})`;
    const clue = `${left} ${sBracket > 0 ? '+' : '-'} ${right}`;
    const terms = [{ c: a, v: 'x' }, { c: a * s1 * b, v: '' },
        { c: sBracket * c, v: 'x' }, { c: sBracket * c * s2 * d, v: '' }];
    return _mkAlg(clue, 'Expand and simplify', terms, _algWorked(clue, terms));
}

// ---- 3. Factorise using the highest common factor ----------
// Builds the question by multiplying a factor (number, or number×variable)
// through a bracket whose terms are coprime, so the stated factor is exactly
// the HCF and the answer is guaranteed correct.
function _genFactoriseHCF(rng, diff) {
    const coprime = (...xs) => xs.reduce((g, x) => gcd(g, Math.abs(x)), 0) === 1;
    if (diff === 'Easy') {
        // h(px ± q),  gcd(p, q) = 1
        let p, q; do { p = ri(rng, 1, 6); q = ri(rng, 1, 9); } while (!coprime(p, q));
        const h = ri(rng, 2, 6), s = rng() < 0.5 ? 1 : -1;
        const clue = _polyLatex([{ c: h * p, v: 'x' }, { c: h * q * s, v: '' }]);
        const bracket = _polyLatex([{ c: p, v: 'x' }, { c: q * s, v: '' }]);
        return _mkFactorAns(clue, `${h}(${bracket})`,
            `$${h} \\text{ is the HCF}: \\; ${h}(${bracket})$`,
            rc(rng, ['Factorise', 'Factorise fully', 'Factorise the expression', 'Write in factorised form']));
    }
    if (diff === 'Medium') {
        // common variable factor: h·x(px ± q)  →  from h·p·x² ± h·q·x
        let p, q; do { p = ri(rng, 1, 5); q = ri(rng, 1, 8); } while (!coprime(p, q));
        const h = ri(rng, 1, 5), s = rng() < 0.5 ? 1 : -1;
        const clue = _polyLatex([{ c: h * p, v: 'x^2' }, { c: h * q * s, v: 'x' }]);
        const fac = `${h === 1 ? '' : h}x`;
        const bracket = _polyLatex([{ c: p, v: 'x' }, { c: q * s, v: '' }]);
        return _mkFactorAns(clue, `${fac}(${bracket})`,
            `$\\text{HCF} = ${fac}: \\; ${fac}(${bracket})$`);
    }
    // Hard: three coprime terms with a numeric HCF: h(px ± qy ± r)
    let p, q, r; do { p = ri(rng, 1, 6); q = ri(rng, 1, 6); r = ri(rng, 1, 8); } while (!coprime(p, q, r));
    const h = ri(rng, 2, 7), s1 = rng() < 0.5 ? 1 : -1, s2 = rng() < 0.5 ? 1 : -1;
    const y = _otherVar(rng, 'x');
    const clue = _polyLatex([{ c: h * p, v: 'x' }, { c: h * q * s1, v: y }, { c: h * r * s2, v: '' }]);
    const bracket = _polyLatex([{ c: p, v: 'x' }, { c: q * s1, v: y }, { c: r * s2, v: '' }]);
    return _mkFactorAns(clue, `${h}(${bracket})`,
        `$\\text{HCF} = ${h}: \\; ${h}(${bracket})$`);
}

// ---- 4. Factorise a common bracket / by grouping -----------
function _genFactoriseBracket(rng, diff) {
    if (diff === 'Hard') {
        if (rng() < 0.5) {
            // Grouping with a coefficient: (px + m)(y + n)
            //   = p·xy + p·n·x + m·y + m·n
            const p = ri(rng, 2, 4);
            const m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
            const n = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
            const clue = _polyLatex([{ c: p, v: 'xy' }, { c: p * n, v: 'x' }, { c: m, v: 'y' }, { c: m * n, v: '' }]);
            const ans = `(${_polyLatex([{ c: p, v: 'x' }, { c: m, v: '' }])})(${_polyLatex([{ c: 1, v: 'y' }, { c: n, v: '' }])})`;
            return _mkFactorAns(clue, ans, `$\\text{Group in pairs and factor}: \\; ${ans}$`);
        }
        // Grouping: (x + m)(y + n) = xy + n·x + m·y + m·n  (four terms)
        const x = 'x', y = 'y';
        const m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const n = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const clue = _polyLatex([{ c: 1, v: 'xy' }, { c: n, v: x }, { c: m, v: y }, { c: m * n, v: '' }]);
        const ans = `(${_polyLatex([{ c: 1, v: x }, { c: m, v: '' }])})(${_polyLatex([{ c: 1, v: y }, { c: n, v: '' }])})`;
        return _mkFactorAns(clue, ans,
            `$${x}(${_polyLatex([{ c: 1, v: y }, { c: n, v: '' }])}) ${m < 0 ? '-' : '+'} ${Math.abs(m)}(${_polyLatex([{ c: 1, v: y }, { c: n, v: '' }])}) = ${ans}$`);
    }
    const piece2 = (t, B) => `${t.v === '' ? Math.abs(t.c) : (t.c < 0 ? '-' : '') + (Math.abs(t.c) === 1 ? t.v : `${Math.abs(t.c)}${t.v}`)}(${B})`;
    if (diff === 'Medium' && rng() < 0.5) {
        // Three-term common bracket:  P(B) + Q(B) ± R(B) = (B)(P + Q ± R)
        const v2 = rc(rng, _ALG_VARS), v1 = _otherVar(rng, v2), v3 = _otherVar(rng, v1, v2);
        const nB = ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1);
        const B = _polyLatex([{ c: 1, v: v2 }, { c: nB, v: '' }]);
        const t1 = { c: 1, v: v1 }, t2 = { c: 1, v: v3 }, t3 = { c: ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1), v: '' };
        const clue = `${piece2(t1, B)} + ${piece2(t2, B)} ${t3.c < 0 ? '-' : '+'} ${piece2({ c: Math.abs(t3.c), v: '' }, B)}`;
        const ans = `(${B})(${_polyLatex([t1, t2, t3])})`;
        return _mkFactorAns(clue, ans, `$\\text{Common factor } (${B}): \\; ${ans}$`);
    }
    // Easy / Medium: a visible common bracket  P(B) ± Q(B) = (B)(P ± Q)
    const v2 = rc(rng, _ALG_VARS);
    const v1 = _otherVar(rng, v2);
    const nB = ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1);
    const B = _polyLatex([{ c: 1, v: v2 }, { c: nB, v: '' }]);
    // First multiplier is a variable; second is a constant (Easy) or another variable (Medium)
    const P = { c: 1, v: v1 };
    const Q = diff === 'Medium' && rng() < 0.5
        ? { c: 1, v: _otherVar(rng, v1, v2) }
        : { c: ri(rng, 2, 7) * (rng() < 0.5 ? -1 : 1), v: '' };
    const piece = (t) => `${t.v === '' ? Math.abs(t.c) : (t.c < 0 ? '-' : '') + (Math.abs(t.c) === 1 ? t.v : `${Math.abs(t.c)}${t.v}`)}(${B})`;
    const clue = `${piece(P)} ${Q.c < 0 ? '-' : '+'} ${piece({ c: Math.abs(Q.c), v: Q.v })}`;
    const ans = `(${B})(${_polyLatex([P, Q])})`;
    return _mkFactorAns(clue, ans, `$\\text{Common factor } (${B}): \\; ${ans}$`);
}

// Factorised answers are products of brackets, not a sum, so they use their own
// builder (the polynomial combiner would try to "simplify" them).
function _mkFactorAns(clueExpr, ansLatex, worked, verb = 'Factorise') {
    return {
        clue: `${verb}:\n$${clueExpr}$`,
        answer: ansLatex.replace(/ /g, ''),
        answerDisplay: `$${ansLatex}$`,
        ...(worked ? { worked } : {}),
    };
}

// ---- 6. Write an algebraic expression from words -----------
function _genWordExpression(rng, diff) {
    const v = rc(rng, _ALG_VARS);
    if (diff === 'Easy') {
        const n = ri(rng, 2, 12);
        const forms = [
            { c: `The sum of $${v}$ and $${n}$`,        a: _polyLatex([{ c: 1, v }, { c: n, v: '' }]), w: `Sum means add: $${v} + ${n}$` },
            { c: `$${n}$ more than $${v}$`,             a: _polyLatex([{ c: 1, v }, { c: n, v: '' }]), w: `More than means add: $${v} + ${n}$` },
            { c: `$${v}$ increased by $${n}$`,          a: _polyLatex([{ c: 1, v }, { c: n, v: '' }]), w: `Increased by means add: $${v} + ${n}$` },
            { c: `$${n}$ less than $${v}$`,             a: _polyLatex([{ c: 1, v }, { c: -n, v: '' }]), w: `"Less than" reverses the order: $${v} - ${n}$` },
            { c: `$${v}$ decreased by $${n}$`,          a: _polyLatex([{ c: 1, v }, { c: -n, v: '' }]), w: `Decreased by means subtract: $${v} - ${n}$` },
            { c: `The product of $${n}$ and $${v}$`,    a: _polyLatex([{ c: n, v }]), w: `Product means multiply: $${n}${v}$` },
            { c: `Twice the number $${v}$`,             a: _polyLatex([{ c: 2, v }]), w: `Twice means multiply by $2$: $2${v}$` },
            { c: `Half of $${v}$`,                      a: `\\frac{${v}}{2}`, w: `Half means divide by $2$: $\\frac{${v}}{2}$` },
        ];
        const f = rc(rng, forms);
        return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: _plainExpr(f.a), answerDisplay: `$${f.a}$`, worked: f.w };
    }
    if (diff === 'Medium') {
        const m = ri(rng, 2, 6), n = ri(rng, 2, 12);
        const forms = [
            { c: `$${n}$ more than $${m}$ times $${v}$`,                a: _polyLatex([{ c: m, v }, { c: n, v: '' }]), w: `Multiply first: $${m}${v}$, then add $${n}$` },
            { c: `$${n}$ less than the product of $${m}$ and $${v}$`,   a: _polyLatex([{ c: m, v }, { c: -n, v: '' }]), w: `Product first: $${m}${v}$, then take away $${n}$` },
            { c: `$${m}$ times $${v}$, then subtract $${n}$`,          a: _polyLatex([{ c: m, v }, { c: -n, v: '' }]), w: `Multiply first: $${m}${v}$, then subtract $${n}$` },
            { c: `The product of $${m}$ and $${v}$, increased by $${n}$`, a: _polyLatex([{ c: m, v }, { c: n, v: '' }]), w: `Product first: $${m}${v}$, then add $${n}$` },
        ];
        const f = rc(rng, forms);
        return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: f.a.replace(/ /g, ''), answerDisplay: `$${f.a}$`, worked: `${f.w}: $${f.a}$` };
    }
    // Hard: bracketed / fractional expressions
    const m = ri(rng, 2, 6), n = ri(rng, 2, 9);
    const sumStr = _polyLatex([{ c: 1, v }, { c: n, v: '' }]);
    const diffStr = _polyLatex([{ c: 1, v }, { c: -n, v: '' }]);
    const forms = [
        { c: `The product of $${m}$ and the sum of $${v}$ and $${n}$`,       a: `${m}(${sumStr})`, w: `Bracket the sum $(${sumStr})$, then multiply by $${m}$` },
        { c: `$${m}$ times the difference of $${v}$ and $${n}$`,             a: `${m}(${diffStr})`, w: `Bracket the difference $(${diffStr})$, then multiply by $${m}$` },
        { c: `The sum of $${v}$ and $${n}$, all divided by $${m}$`,          a: `\\frac{${sumStr}}{${m}}`, w: `Bracket the sum $(${sumStr})$ over $${m}$` },
    ];
    const f = rc(rng, forms);
    return { clue: `Write an algebraic expression for:\n${f.c}.`, answer: _plainExpr(f.a), answerDisplay: `$${f.a}$`, worked: `${f.w}: $${f.a}$` };
}

// Plain-text form of a display expression for the `answer` field — strips spaces
// and turns \frac{p}{q} into (p)/q so no raw LaTeX command lands in `answer`.
function _plainExpr(s) {
    return s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/$2').replace(/ /g, '');
}

// ---- Statistics Stage 5 operations -------------------------
// ---- Scatter plots & association (MA5-DAT-C-02) ----------------------
// Data are built from a line (or a curve) plus controlled noise. r is computed
// here only to pick the strength category; it is never written into a clue.
// Categories: strong |r| >= 0.8, moderate 0.5-0.8, weak 0.2-0.5, none < 0.2.
// Generated data sit well inside each band so the category is unambiguous.
const _SCATTER_BAND = { strong: [0.85, 0.99], moderate: [0.55, 0.75], weak: [0.25, 0.45], none: [0, 0.12] };
const _SCATTER_CTX = {
    pos: [['hours of study', 'test score'], ['hours of training each week', 'fitness score'],
          ['number of bedrooms', 'house price (thousands of dollars)'], ['age of a child (years)', 'height (cm)'],
          ['size of a family', 'weekly grocery bill (dollars)']],
    neg: [['age of a car (years)', 'resale value (thousands of dollars)'],
          ['hours of television each day', 'reading time (minutes)'],
          ['distance from the city centre (km)', 'weekly rent (dollars)'],
          ['minutes of exercise each day', 'resting heart rate']],
    none: [['shoe size', 'score on a memory test'], ['hours of sleep', 'number of siblings']],
    curve: [['speed of a car (km/h)', 'braking distance (metres)'], ['side length of a square (cm)', 'area (cm²)']],
};

function _pearsonR(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    return sxy / Math.sqrt(sxx * syy);
}
function _assocClass(r) {
    const a = Math.abs(r);
    return a >= 0.8 ? 'strong' : a >= 0.5 ? 'moderate' : a >= 0.2 ? 'weak' : 'none';
}
// Sum of squared residuals of the least-squares line through pts.
function _lsSSE(pts) {
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0;
    for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
    const b = sxy / sxx, a = my - b * mx;
    return pts.reduce((s, [x, y]) => s + (y - (a + b * x)) ** 2, 0);
}
// n distinct x-values from 1..xHi, sorted.
function _scatterXs(rng, n, xHi) {
    const pool = Array.from({ length: xHi }, (_, i) => i + 1), xs = [];
    while (xs.length < n) xs.push(pool.splice(ri(rng, 0, pool.length - 1), 1)[0]);
    return xs.sort((a, b) => a - b);
}
// Linear cloud with the requested strength band and direction (dir = +1 / -1),
// or a random cloud for 'none'. Rejection-samples the noise; null if it fails.
function _scatterLinearPts(rng, n, xHi, strength, dir) {
    const band = _SCATTER_BAND[strength];
    for (let t = 0; t < 300; t++) {
        const xs = _scatterXs(rng, n, xHi);
        let ys;
        if (strength === 'none') {
            ys = xs.map(() => ri(rng, 1, 25));
        } else {
            const m = dir * ri(rng, 2, 4), c = ri(rng, 2, 8), A = ri(rng, 1, 25);
            ys = xs.map(x => m * x + c + ri(rng, -A, A));
            const lo = Math.min(...ys);
            if (lo < 1) ys = ys.map(v => v + (1 - lo));
        }
        if (Math.max(...ys) > 60) continue;
        const pts = xs.map((x, i) => [x, ys[i]]);
        const r = _pearsonR(pts), a = Math.abs(r);
        if (a < band[0] || a > band[1]) continue;
        // Noise can flip the sign of a weak trend: the stated direction must match the data.
        if (strength !== 'none' && Math.sign(r) !== dir) continue;
        return pts;
    }
    return null;
}
// y = x^2 + c for x = 1..n: a clear non-linear (curved) association.
function _scatterCurvePts(rng) {
    const n = ri(rng, 6, 7), c = ri(rng, 0, 5);
    return Array.from({ length: n }, (_, i) => [i + 1, (i + 1) * (i + 1) + c]);
}
// A near-linear cloud with one far point. The outlier is the point whose
// removal leaves the best-fitting line (checked by residuals, so it is unambiguous).
function _scatterOutlierPts(rng) {
    for (let t = 0; t < 200; t++) {
        const n = ri(rng, 7, 8), xs = _scatterXs(rng, n, 12);
        const m = ri(rng, 2, 4), c = ri(rng, 2, 8);
        const ys = xs.map(x => m * x + c + ri(rng, -1, 1));
        const i = ri(rng, 0, n - 1);
        ys[i] += (rng() < 0.5 ? 1 : -1) * ri(rng, 10, 14);
        const lo = Math.min(...ys);
        const pts = xs.map((x, k) => [x, ys[k] + (lo < 1 ? 1 - lo : 0)]);
        if (Math.max(...pts.map(p => p[1])) > 60) continue;
        const sse = pts.map((_, k) => _lsSSE(pts.filter((_, j) => j !== k)));
        if (sse.indexOf(Math.min(...sse)) !== i) continue;
        if (sse[i] * 4 > Math.min(...sse.filter((_, k) => k !== i))) continue;
        return { pts, outlier: pts[i] };
    }
    return null;
}

function _genScatter(rng, diff) {
    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    const ctx = (group) => rc(rng, _SCATTER_CTX[group]);
    const xyList = (pts) => pts.map(([x, y]) => `(${x}, ${y})`).join(', ');
    const diagram = (pts) => ({
        type: 'scatter', pts,
        xMax: Math.ceil((Math.max(...pts.map(p => p[0])) + 1) / 2) * 2,
        yMax: Math.ceil((Math.max(...pts.map(p => p[1])) * 1.1) / 5) * 5,
        xTitle: 'x', yTitle: 'y',
    });
    const STRENGTH_PHRASE = {
        strong: 'lie very close to a straight line',
        moderate: 'follow a straight-line trend with some spread',
        weak: 'show only a faint trend, with the points widely spread',
    };
    const ALL_LABELS = ['Strong positive', 'Strong negative', 'Moderate positive', 'Moderate negative',
                        'Weak positive', 'Weak negative', 'No association'];
    const threeWrong = (correct, pool) => {
        const wrong = [];
        const others = pool.filter(l => l !== correct);
        while (wrong.length < 3) { const v = rc(rng, others); if (!wrong.includes(v)) wrong.push(v); }
        return wrong;
    };

    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Describe a scatter plot in words; choose the association from four options.
            const strength = rc(rng, ['strong', 'moderate', 'weak', 'none']);
            const dir = strength === 'none' ? 0 : rc(rng, [1, -1]);
            const [xName, yName] = ctx(dir > 0 ? 'pos' : dir < 0 ? 'neg' : 'none');
            const desc = strength === 'none'
                ? 'show no pattern at all'
                : `${dir > 0 ? 'rise' : 'fall'} from left to right and ${STRENGTH_PHRASE[strength]}`;
            const label = strength === 'none' ? 'No association' : `${cap(strength)} ${dir > 0 ? 'positive' : 'negative'}`;
            const m = mcq(rng, `On a scatter plot of ${yName} against ${xName}, the points ${desc}. Which best describes the association?`,
                [label, ...threeWrong(label, ALL_LABELS)]);
            return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay,
                worked: strength === 'none'
                    ? 'The points show no pattern, so there is no association.'
                    : `As $x$ increases, $y$ ${dir > 0 ? 'increases' : 'decreases'} and the trend is ${strength}, so the association is ${label.toLowerCase()}.` };
        }
        // Independent vs dependent variable, from a context with a real cause and
        // effect (the 'none' pairs, such as siblings and sleep, have none).
        const [xName, yName] = ctx(rc(rng, ['pos', 'neg']));
        const askX = rng() < 0.5;
        // Recall of a role, so a choice between the two variables (no working).
        const stem = rc(rng, askX ? [
            `A researcher investigates the effect of ${xName} on ${yName}. Which is the independent variable?`,
            `A student plots ${yName} against ${xName} on a scatter plot. Which is the independent variable?`,
            `A study looks at how ${yName} changes with ${xName}. Which variable belongs on the horizontal axis of a scatter plot?`,
        ] : [
            `A researcher investigates the effect of ${xName} on ${yName}. Which is the dependent variable?`,
            `A student plots ${yName} against ${xName} on a scatter plot. Which is the dependent variable?`,
            `A study looks at how ${yName} changes with ${xName}. Which variable belongs on the vertical axis of a scatter plot?`,
        ]);
        const ans = cap(askX ? xName : yName);
        const m = mcq(rng, stem, [ans, cap(askX ? yName : xName)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `The independent variable (horizontal axis) is ${xName}; the dependent variable (vertical axis) is ${yName}.` };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // Direction and strength from a table of points written in the clue.
            const strength = rc(rng, ['strong', 'moderate', 'weak']);
            const dir = rc(rng, [1, -1]);
            const pts = _scatterLinearPts(rng, ri(rng, 6, 8), 12, strength, dir);
            if (!pts) return null;
            const [xName, yName] = ctx(dir > 0 ? 'pos' : 'neg');
            const label = `${cap(strength)} ${dir > 0 ? 'positive' : 'negative'}`;
            return { clue: `${cap(xName)} ($x$) and ${yName} ($y$) for some people: $${xyList(pts)}$. Describe the direction and strength of the association.`,
                answer: label, answerDisplay: label,
                worked: `As $x$ increases, $y$ ${dir > 0 ? 'increases' : 'decreases'}; the points ${STRENGTH_PHRASE[strength]}, so the association is ${label.toLowerCase()}.`,
                diagram: diagram(pts) };
        }
        // Predict from a given line of best fit; say interpolation or extrapolation.
        const m = ri(rng, 2, 5), c = ri(rng, 1, 9), a = ri(rng, 2, 5), b = a + ri(rng, 5, 9);
        const inside = rng() < 0.5;
        const p = inside ? ri(rng, a + 1, b - 1) : b + ri(rng, 2, 8);
        const y = m * p + c, kind = inside ? 'interpolation' : 'extrapolation';
        const cStr = ` + ${c}`;
        return { clue: `The line of best fit for a set of data is $y = ${m}x${cStr}$. The $x$-values in the data ranged from $${a}$ to $${b}$. Use the line to predict $y$ when $x = ${p}$, and state whether this prediction is interpolation or extrapolation.`,
            answer: `y = ${y}; ${kind}`, answerDisplay: `$y = ${y}$; ${kind}`,
            worked: `$y = ${m}(${p})${cStr} = ${y}$; $x = ${p}$ is ${inside ? 'within' : 'outside'} the data range ${a} to ${b}, so this is ${kind}.` };
    }

    // Hard
    const kind = ri(rng, 0, 2);
    if (kind === 0) {
        // Judge reliability of a prediction from its position relative to the data range.
        const m = ri(rng, 2, 5), c = ri(rng, 1, 9), a = ri(rng, 2, 5), b = a + ri(rng, 5, 9);
        const inside = rng() < 0.5;
        const p = inside ? ri(rng, a + 1, b - 1) : b + ri(rng, 2, 8);
        const y = m * p + c;
        const ans = inside
            ? 'More reliable: interpolation, as the prediction is within the data range'
            : 'Less reliable: extrapolation, as the prediction is outside the data range';
        const stem = rc(rng, [
            `A line of best fit $y = ${m}x + ${c}$ was drawn from data with $x$-values between $${a}$ and $${b}$. Use the line to predict $y$ when $x = ${p}$. Is this prediction reliable? Give a reason.`,
            `The line of best fit $y = ${m}x + ${c}$ was found from data where $x$ ranged from $${a}$ to $${b}$. Predict $y$ when $x = ${p}$, then judge how reliable the prediction is.`,
        ]);
        return { clue: stem, answer: ans, answerDisplay: ans,
            worked: `$y = ${m}(${p}) + ${c} = ${y}$. Since $x = ${p}$ is ${inside ? 'inside' : 'outside'} ${a} to ${b}, this is ${inside ? 'interpolation' : 'extrapolation'}.` };
    }
    if (kind === 1) {
        // Outlier: removing it leaves the best-fitting line.
        const d = _scatterOutlierPts(rng);
        if (!d) return null;
        const [px, py] = d.outlier;
        return { clue: `Data for $${d.pts.length}$ people: $${xyList(d.pts)}$. One point is an outlier. Identify the outlier.`,
            answer: `(${px}, ${py})`, answerDisplay: `$(${px}, ${py})$`,
            worked: `The other points lie close to one straight line; the point $(${px}, ${py})$ lies far from it, so it is the outlier.`,
            diagram: diagram(d.pts) };
    }
    // Choose the description that fits a scatter plot.
    const linear = rng() < 0.75;
    let pts, label, worked, xName, yName;
    if (linear) {
        const strength = rc(rng, ['strong', 'moderate', 'weak']);
        const dir = rc(rng, [1, -1]);
        pts = _scatterLinearPts(rng, ri(rng, 6, 8), 12, strength, dir);
        if (!pts) return null;
        [xName, yName] = ctx(dir > 0 ? 'pos' : 'neg');
        label = `${cap(strength)}, ${dir > 0 ? 'positive' : 'negative'}, linear`;
        worked = `The points ${dir > 0 ? 'rise' : 'fall'} from left to right ${strength === 'strong' ? 'in a tight band' : strength === 'moderate' ? 'in a fairly tight band' : 'in a loose band'}, so the association is ${label.toLowerCase()}.`;
    } else {
        pts = _scatterCurvePts(rng);
        [xName, yName] = ctx('curve');
        label = 'Non-linear, positive';
        worked = 'The points curve upwards and get steeper as $x$ increases, so the association is non-linear and positive.';
    }
    const LINEAR_POOL = ['Strong, positive, linear', 'Strong, negative, linear', 'Moderate, positive, linear',
                         'Moderate, negative, linear', 'Weak, positive, linear', 'Weak, negative, linear', 'Non-linear, positive'];
    const m = mcq(rng, `${cap(xName)} ($x$) and ${yName} ($y$) for $${pts.length}$ people: $${xyList(pts)}$. Which description best fits the association?`,
        [label, ...threeWrong(label, LINEAR_POOL)]);
    return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, worked, diagram: diagram(pts) };
}

function _genStatisticsS5Op(rng, diff, op) {
    // population standard deviation (MA5-DAT-C-01), to 2 d.p.
    if (op === 'std-dev') {
        const sdOf = (xs) => {
            const m = xs.reduce((a, b) => a + b, 0) / xs.length;
            return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
        };
        if (diff === 'Hard') {
            // Hard is a step beyond one data set: compare the spread of two sets, or see
            // that adding a constant to every value leaves the standard deviation unchanged.
            if (rng() < 0.5) {
                const A = Array.from({ length: 6 }, () => ri(rng, 2, 30));
                const B = Array.from({ length: 6 }, () => ri(rng, 2, 30));
                const gapSd = Math.abs(sdOf(A) - sdOf(B));
                if (gapSd < 0.05) return null;
                const dctx = rc(rng, DATA_CONTEXTS);
                return { clue: `Set A and Set B show ${dctx}. Set A is $${A.join(', ')}$ and Set B is $${B.join(', ')}$. Find the difference between their *population standard deviations*, to 2 d.p.`,
                    answer: fixedHU(gapSd, 2), answerDisplay: `$${fixedHU(gapSd, 2)}$`,
                    worked: `$\\sigma_A = ${fixedHU(sdOf(A), 3)}$, $\\sigma_B = ${fixedHU(sdOf(B), 3)}$; difference $= ${fixedHU(gapSd, 2)}$` };
            }
            const C = Array.from({ length: 6 }, () => ri(rng, 2, 20));
            const addc = ri(rng, 2, 12);
            const sdC = sdOf(C);
            const dctx2 = rc(rng, DATA_CONTEXTS);
            return { clue: `The ${dctx2} $${C.join(', ')}$ are each increased by $${addc}$. Find the *population standard deviation* of the new values, to 2 d.p.`,
                answer: fixedHU(sdC, 2), answerDisplay: `$${fixedHU(sdC, 2)}$`,
                worked: `Adding $${addc}$ to every value shifts the mean by $${addc}$ but leaves the spread unchanged, so $\\sigma = ${fixedHU(sdC, 2)}$.` };
        }
        const n = diff === 'Easy' ? 5 : 6;
        const data = Array.from({ length: n }, () => ri(rng, 2, diff === 'Hard' ? 30 : 15));
        const mean = data.reduce((a, b) => a + b, 0) / n;
        const variance = data.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
        const sd = round(Math.sqrt(variance), 2);
        const dctx = rc(rng, DATA_CONTEXTS);
        return { clue: `Calculate the *population standard deviation* of the ${dctx} $${data.join(', ')}$ (to 2 d.p.).`,
            answer: String(sd), answerDisplay: `$${sd}$`,
            worked: `Mean $= ${round(mean, 2)}$, variance $= ${round(variance, 2)}$, so $\\sigma = ${sd}$ (population).` };
    }

    // box plots & the 1.5×IQR outlier rule (MA5-DAT-C-01)
    if (op === 'box-plot') {
        // Easy reads the summary straight off a drawn plot; Medium adds one step (range, IQR or
        // a fence from given quartiles); Hard adds a step beyond that (fences read off the plot,
        // an outlier test, or working back from a fence to Q3).
        if (diff === 'Easy' || (diff === 'Medium' && rng() < 0.5) || (diff === 'Hard' && rng() < 0.45)) {
            const big = diff !== 'Easy' && rng() < 0.5;
            const st = big ? 5 : 1;
            const mn = st * ri(rng, big ? 1 : 2, big ? 6 : 14);
            const q1v = mn + st * ri(rng, big ? 1 : 2, big ? 3 : 6);
            const medv = q1v + st * ri(rng, big ? 1 : 2, big ? 3 : 6);
            const q3v = medv + st * ri(rng, big ? 1 : 2, big ? 3 : 6);
            const mx = q3v + st * ri(rng, big ? 1 : 2, big ? 4 : 8);
            const ctx = rc(rng, ['the marks scored in a class test', 'the time (in minutes) students spent on homework', 'the heights (in cm) of plants in an experiment', 'the number of points scored by a team over a season']);
            const plot = { type: 'box-plot', essential: true, min: mn, q1: q1v, med: medv, q3: q3v, max: mx };
            const iqrv = q3v - q1v;
            const readAsks = [
                { q: 'Find the *median*.', a: medv, w: `The median is the line inside the box: $${medv}$.` },
                { q: 'Find the *range*.', a: mx - mn, w: `$\\text{range} = ${mx} - ${mn} = ${mx - mn}$` },
                { q: 'State the *upper quartile* ($Q_3$).', a: q3v, w: `$Q_3$ is the right-hand end of the box: $${q3v}$.` },
                { q: 'State the *lower quartile* ($Q_1$).', a: q1v, w: `$Q_1$ is the left-hand end of the box: $${q1v}$.` },
            ];
            const stepAsks = [
                { q: 'Find the *range*.', a: mx - mn, w: `$\\text{range} = ${mx} - ${mn} = ${mx - mn}$` },
                { q: 'Find the *interquartile range (IQR)*.', a: iqrv, w: `$\\text{IQR} = Q_3 - Q_1 = ${q3v} - ${q1v} = ${iqrv}$` },
            ];
            const fenceAsks = [
                { q: 'Calculate the *upper outlier fence* using the $1.5 \\times \\text{IQR}$ rule.', a: q3v + 1.5 * iqrv, w: `IQR $= ${iqrv}$; upper fence $= ${q3v} + 1.5(${iqrv}) = ${q3v + 1.5 * iqrv}$` },
                { q: 'Calculate the *lower outlier fence* using the $1.5 \\times \\text{IQR}$ rule.', a: q1v - 1.5 * iqrv, w: `IQR $= ${iqrv}$; lower fence $= ${q1v} - 1.5(${iqrv}) = ${q1v - 1.5 * iqrv}$` },
            ];
            const pick = rc(rng, diff === 'Easy' ? readAsks : diff === 'Medium' ? stepAsks : fenceAsks);
            return { clue: `The box plot summarises ${ctx}. ${pick.q}`, answer: String(pick.a), answerDisplay: `$${pick.a}$`, worked: pick.w, diagram: plot };
        }
        const q1 = ri(rng, 10, 40);
        const iqr = ri(rng, 8, 25);
        const q3 = q1 + iqr;
        const lower = q1 - 1.5 * iqr, upper = q3 + 1.5 * iqr;
        if (diff === 'Medium') {
            // compute one outlier fence from the given quartiles (IQR, then the fence)
            const wantUpper = rng() < 0.5;
            const ans = wantUpper ? upper : lower;
            return { clue: `A dataset has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Find the *${wantUpper ? 'upper' : 'lower'}* outlier fence using the $1.5 \\times \\text{IQR}$ rule.`,
                answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `IQR $= ${q3} - ${q1} = ${iqr}$; ${wantUpper ? `upper $= ${q3} + 1.5(${iqr}) = ${upper}$` : `lower $= ${q1} - 1.5(${iqr}) = ${lower}$`}` };
        }
        if (rng() < 0.6) {
            // Hard: test a candidate value against the 1.5×IQR fences
            const outlier = rng() < 0.5;
            const value = outlier
                ? (rng() < 0.5 ? Math.round(lower - ri(rng, 1, 8)) : Math.round(upper + ri(rng, 1, 8)))
                : Math.round((q1 + q3) / 2 + ri(rng, -iqr / 2, iqr / 2));
            const isOut = value < lower || value > upper;
            return { clue: `A dataset has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Using the $1.5 \\times \\text{IQR}$ rule, is $${value}$ an *outlier*? (Yes/No)`,
                answer: isOut ? 'Yes' : 'No', answerDisplay: isOut ? 'Yes' : 'No',
                worked: `IQR $= ${iqr}$; fences $[${lower}, ${upper}]$. $${value}$ is ${isOut ? 'outside' : 'inside'} ⇒ ${isOut ? 'outlier' : 'not an outlier'}.` };
        }
        // Hard, reverse: the IQR is 2.5 times the gap between the upper fence and Q1 (no Q3 given)
        const r1 = ri(rng, 10, 40), halfIqr = ri(rng, 3, 10), rIqr = 2 * halfIqr;
        const r3 = r1 + rIqr, rUpper = r3 + 1.5 * rIqr;
        return { clue: `A dataset has $Q_1 = ${r1}$, and its upper outlier fence is $${rUpper}$ using the $1.5 \\times \\text{IQR}$ rule. Find $Q_3$.`,
            answer: String(r3), answerDisplay: `$${r3}$`,
            worked: `$${rUpper} = Q_3 + 1.5(Q_3 - ${r1})$, so $${rUpper} - ${r1} = 2.5\\,\\text{IQR}$, IQR $= ${rIqr}$ and $Q_3 = ${r1} + ${rIqr} = ${r3}$` };
    }

    if (op === 'five-number-summary') {
        const n = diff === 'Easy' ? 8 : diff === 'Medium' ? 10 : 12;
        const hi = diff === 'Easy' ? 15 : diff === 'Medium' ? 25 : 40;
        const data = Array.from({ length: n }, () => ri(rng, 1, hi) * 2).sort((a, b) => a - b);
        const mid = Math.floor(n / 2);
        const lower = data.slice(0, mid);
        const upper = data.slice(n % 2 ? mid + 1 : mid);
        const medArr = n % 2 ? [data[mid]] : [data[mid - 1], data[mid]];
        const med = medArr.length === 1 ? medArr[0] : (medArr[0] + medArr[1]) / 2;
        const lMid = Math.floor(lower.length / 2);
        const q1 = lower.length % 2 ? lower[lMid] : (lower[lMid - 1] + lower[lMid]) / 2;
        const uMid = Math.floor(upper.length / 2);
        const q3 = upper.length % 2 ? upper[uMid] : (upper[uMid - 1] + upper[uMid]) / 2;
        const iqr = q3 - q1;
        if (iqr <= 0) return null;
        const choices = diff === 'Easy'
            ? ['Q1', 'Q3', 'median', 'min', 'max', 'range', 'five']
            : diff === 'Medium'
            ? ['Q1', 'Q3', 'median', 'IQR', 'min', 'max', 'range', 'five']
            : ['IQR', 'Q1', 'Q3', 'min', 'max', 'range', 'five'];
        const choice = rc(rng, choices);
        let ans, clueQ, wk;
        if (choice === 'five') {
            // The full summary, written in order: min, Q1, median, Q3, max.
            ans = `${data[0]}, ${q1}, ${med}, ${q3}, ${data[n - 1]}`;
            clueQ = 'Find the {{concept:five-number summary}} (minimum, Q1, median, Q3 and maximum)';
            wk = `Minimum $${data[0]}$, median $${med}$ and maximum $${data[n - 1]}$; Q_1 is the median of the lower half and Q_3 that of the upper half, giving $${ans}$.`;
        }
        else if (choice === 'Q1') { ans = q1; clueQ = 'Find Q1 (lower quartile)'; wk = `Lower half $${lower.join(', ')}$; its median $= ${q1}$, so $Q_1 = ${q1}$.`; }
        else if (choice === 'Q3') { ans = q3; clueQ = 'Find Q3 (upper quartile)'; wk = `Upper half $${upper.join(', ')}$; its median $= ${q3}$, so $Q_3 = ${q3}$.`; }
        else if (choice === 'median') { ans = med; clueQ = 'Find the {{concept:median}}'; wk = `Middle of the $${n}$ ordered values $${medArr.join(', ')}$, so median $= ${med}$.`; }
        else if (choice === 'IQR') { ans = iqr; clueQ = 'Find the interquartile range ({{concept:IQR}})'; wk = `$\\text{IQR} = Q_3 - Q_1 = ${q3} - ${q1} = ${iqr}$`; }
        else if (choice === 'min') { ans = data[0]; clueQ = 'Find the minimum value'; wk = `Smallest value in the ordered data: $${data[0]}$.`; }
        else if (choice === 'max') { ans = data[n - 1]; clueQ = 'Find the maximum value'; wk = `Largest value in the ordered data: $${data[n - 1]}$.`; }
        else { ans = data[n - 1] - data[0]; clueQ = 'Find the {{concept:range}}'; wk = `$\\text{range} = ${data[n - 1]} - ${data[0]} = ${ans}$`; }
        const dctx = rc(rng, DATA_CONTEXTS);
        const clue = rc(rng, [
            `${clueQ} of: $${data.join(', ')}$`,
            `A survey recorded ${dctx} of $${data.join(', ')}$. ${clueQ}.`,
            `For the ${dctx} $${data.join(', ')}$, ${clueQ.replace(/^Find /, 'find ')}.`,
        ]);
        return { clue, answer: String(ans), worked: wk };
    }

    if (op === 'scatter') return _genScatter(rng, diff);
    if (op === 'bivariate') {
        // Line of best fit questions — operand ranges scale with difficulty.
        const [mHi, cLo, cHi, xHi] = diff === 'Easy'   ? [3, 0,   8,  6]
                                    : diff === 'Medium'  ? [5, -5, 12, 12]
                                    :                      [8, -10, 20, 20];
        const m = ri(rng, 1, mHi), c = ri(rng, cLo, cHi), x = ri(rng, 2, xHi);
        const y = m * x + c;
        const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);

        // Easy: predict y only. Medium/Hard also draw from reverse-prediction
        // and gradient/intercept interpretation for variety.
        const variant = diff === 'Easy' ? 0 : ri(rng, 0, 4);

        // Scatter plot with the fitted line drawn (supportive) — needs c >= 0 so the
        // first-quadrant axes show everything.
        const scatterFor = () => {
            if (c < 0) return undefined;
            const xs = [1, 2, 3, 4, 5, 6, 7, 8].slice(0, 7);
            const jit = Math.max(1, Math.ceil(m / 2));
            const pts = xs.map((px, i) => [px, Math.max(1, m * px + c + ((i * 5 + m) % 3 - 1) * jit)]);
            const xMaxP = Math.max(8, x + 1) + (Math.max(8, x + 1) % 2);
            return { type: 'scatter', pts, line: { m, c }, xMax: xMaxP, yMax: Math.ceil((m * xMaxP + c) * 1.05), xTitle: 'x', yTitle: 'y' };
        };

        if (diff === 'Hard') {
            // Hard works with the model rather than just reading it: a residual, a reverse
            // prediction, a change over several units, the gradient from two predictions,
            // or an error to find. None of these is a Medium sentence.
            const dStep = ri(rng, 2, 5);
            if (variant === 0) {
                const res = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
                const actual = y + res;
                return { clue: rc(rng, [
                    `A point with $x = ${x}$ has actual $y = ${actual}$. Using $y = ${m}x${cStr}$, find the *residual* (actual minus predicted $y$).`,
                    `The line of best fit $y = ${m}x${cStr}$ predicts $y$ at $x = ${x}$. If the actual value is $y = ${actual}$, what is the residual?`,
                ]), answer: String(res), answerDisplay: `$${res}$`,
                    worked: `Predicted $y = ${m}(${x})${cStr} = ${y}$; residual $= ${actual} - ${y} = ${res}$` };
            }
            if (variant === 1) {
                const ph = rc(rng, [
                    `Using $y = ${m}x${cStr}$, what $x$-value gives a predicted $y$ of $${y}$?`,
                    `A model is $y = ${m}x${cStr}$. Work backwards: at what $x$ is the predicted $y$ equal to $${y}$?`,
                ]);
                return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
                    worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$` };
            }
            if (variant === 2) {
                const ph = rc(rng, [
                    `By how much does the predicted $y$ change when $x$ increases by $${dStep}$ units on $y = ${m}x${cStr}$?`,
                    `On the line of best fit $y = ${m}x${cStr}$, what is the change in predicted $y$ when $x$ goes up by $${dStep}$?`,
                ]);
                return { clue: ph, answer: String(m * dStep), answerDisplay: `$${m * dStep}$`,
                    worked: `Change $= ${m} \\times ${dStep} = ${m * dStep}$` };
            }
            if (variant === 3) {
                const x1 = ri(rng, 1, 6), x2 = x1 + dStep;
                const Y1 = m * x1 + c, Y2 = m * x2 + c;
                return { clue: `Predictions from a line of best fit give $y = ${Y1}$ when $x = ${x1}$ and $y = ${Y2}$ when $x = ${x2}$. Find the gradient of the line.`,
                    answer: String(m), answerDisplay: `$${m}$`,
                    worked: `Gradient $= \\frac{${Y2} - ${par(Y1)}}{${x2} - ${x1}} = \\frac{${Y2 - Y1}}{${dStep}} = ${m}$` };
            }
            // Error to find: a student's substitution is wrong.
            const err = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
            const wrong = y + err;
            return { clue: `A student substituted $x = ${x}$ into $y = ${m}x${cStr}$ and wrote $y = ${wrong}$. Find the correct predicted value of $y$.`,
                answer: String(y), answerDisplay: `$y = ${y}$`,
                worked: `Correct: $y = ${m}(${x})${cStr} = ${y}$, so the student's $${wrong}$ is wrong.` };
        }
        if (variant === 4) {
            // Describe the correlation shown on a scatter plot (data in the plot).
            const kind = rc(rng, ['positive', 'negative', 'none']);
            const base = [1, 2, 3, 4, 5, 6, 7, 8, 9];
            const pts = base.map((px, i) => {
                const wob = ((i * 7 + 3) % 5) - 2;
                if (kind === 'positive') return [px, Math.max(1, px + 1 + wob)];
                if (kind === 'negative') return [px, Math.max(1, 11 - px + wob)];
                return [px, 5 + ((i * 4 + 1) % 7) - 3 + (i % 2 ? 2 : -2)];
            });
            return { clue: rc(rng, ['What type of correlation does the scatter plot show?', 'Describe the relationship between $x$ and $y$ shown in the scatter plot (positive, negative or none).']),
                answer: kind, answerDisplay: kind,
                worked: kind === 'none' ? 'The points show no pattern: there is no correlation.' : `As $x$ increases, $y$ ${kind === 'positive' ? 'increases' : 'decreases'}: a ${kind} correlation.`,
                diagram: { type: 'scatter', essential: true, pts, xMax: 10, yMax: 14, xTitle: 'x', yTitle: 'y' } };
        }

        if (variant === 3) {
            // interpret the y-intercept (value of y when x = 0)
            const ph = rc(rng, [
                `A line of best fit is $y = ${m}x${cStr}$. What does the model predict for $y$ when $x = 0$ (the $y$-intercept)?`,
                `State the $y$-intercept of the line of best fit $y = ${m}x${cStr}$.`,
            ]);
            return { clue: ph, answer: String(c), answerDisplay: `$${c}$`,
                worked: `At $x = 0$, $y = ${m}(0)${cStr} = ${c}$.` };
        }
        if (variant === 1) {
            // Reverse: given y, find x. x is an integer by construction.
            const ph = rc(rng, [
                `A line of best fit is $y = ${m}x${cStr}$. Find $x$ when $y = ${y}$.`,
                `Using the line of best fit $y = ${m}x${cStr}$, find $x$ when $y = ${y}$.`,
                `For the line of best fit $y = ${m}x${cStr}$, what value of $x$ gives $y = ${y}$?`,
            ]);
            return { clue: ph, answer: String(x), answerDisplay: `$x = ${x}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$`, diagram: scatterFor() };
        }
        if (variant === 2) {
            // Interpret the gradient as a rate of change.
            const ph = rc(rng, [
                `A line of best fit is $y = ${m}x${cStr}$. By how much does $y$ change for each $1$-unit increase in $x$?`,
                `The line of best fit is $y = ${m}x${cStr}$. State the gradient (the increase in $y$ per unit of $x$).`,
            ]);
            return { clue: ph, answer: String(m), answerDisplay: `$${m}$`,
                worked: `The gradient is $${m}$: $y$ increases by $${m}$ for each $1$-unit increase in $x$.` };
        }
        const ph = rc(rng, [
            `A line of best fit is $y = ${m}x${cStr}$. Predict $y$ when $x = ${x}$.`,
            `The equation of the line of best fit is $y = ${m}x${cStr}$. Find $y$ when $x = ${x}$.`,
            `Using $y = ${m}x${cStr}$, calculate the predicted value of $y$ for $x = ${x}$.`,
        ]);
        return { clue: ph, answer: String(y), answerDisplay: `$y = ${y}$`,
            worked: `$y = ${m}(${x})${cStr} = ${y}$`, diagram: scatterFor() };
    }
    return null;
}

// ---- Geometry Stage 5 operations ----------------------------
function _genGeometryS5Op(rng, diff, op) {
    if (op === 'surface-area') {
        if (diff === 'Hard') {
            // Hard works backwards: the total surface area is given and a height is missing
            // (right prism, exact; or cylinder, to 1 d.p.). Core, MA5-ARE-C-01.
            if (rng() < 0.5) {
                const l = ri(rng, 2, 10), w = ri(rng, 2, 10), h = ri(rng, 2, 12);
                const S = 2 * (l * w + l * h + w * h);
                const ph = rc(rng, [
                    `A rectangular prism has length $${l}$ cm and width $${w}$ cm. Its total surface area is $${S}$ cm². Find its height.`,
                    `A closed rectangular box measures $${l}$ cm by $${w}$ cm by an unknown height. Its total surface area is $${S}$ cm². Calculate the height of the box.`,
                    `The total surface area of a rectangular prism with length $${l}$ cm and width $${w}$ cm is $${S}$ cm². Determine the prism's height.`,
                    `A cuboid has a base measuring $${l}$ cm by $${w}$ cm and a total surface area of $${S}$ cm². What is its height?`,
                    `A rectangular prism with a total surface area of $${S}$ cm² has length $${l}$ cm and width $${w}$ cm. Work out its height.`,
                ]);
                return { clue: ph, answer: String(h), answerDisplay: `${h} cm`,
                    worked: `$2(${l} \\times ${w}) + 2h(${l} + ${w}) = ${S}$, so $2h(${l + w}) = ${S - 2 * l * w}$ and $h = ${h}$ cm` };
            }
            const r = ri(rng, 2, 8), hc = ri(rng, 3, 12);
            const S1 = round(2 * Math.PI * r * r + 2 * Math.PI * r * hc, 1);
            const hAns = fixedHU((S1 / (2 * Math.PI * r) - r), 1);
            const ph = rc(rng, [
                `A cylinder has radius $${r}$ cm and total surface area $${fixedHU(S1, 1)}$ cm². Find its height, correct to 1 decimal place.`,
                `The total surface area of a cylinder with radius $${r}$ cm is $${fixedHU(S1, 1)}$ cm². Calculate its height, giving your answer to 1 decimal place.`,
                `A cylindrical tin has radius $${r}$ cm. Its total surface area is $${fixedHU(S1, 1)}$ cm². Find the height of the tin, to 1 decimal place.`,
                `Find the height of a cylinder with radius $${r}$ cm whose total surface area is $${fixedHU(S1, 1)}$ cm². Round your answer to 1 decimal place.`,
            ]);
            return { clue: ph, answer: hAns, answerDisplay: `${hAns} cm`,
                worked: `$h = \\dfrac{SA}{2\\pi r} - r = \\dfrac{${fixedHU(S1, 1)}}{2\\pi(${r})} - ${r} \\approx ${hAns}$ cm` };
        }
        const type = ri(rng, 0, 1);   // 0 = rectangular prism, 1 = cylinder (all bands)
        if (type === 0) {
            // Rectangular prism
            const [lHi, wHi, hHi] = diff === 'Easy' ? [6, 5, 5] : diff === 'Medium' ? [10, 8, 8] : [15, 12, 10];
            const l = ri(rng, 2, lHi), w = ri(rng, 2, wHi), h = ri(rng, 2, hHi);
            const u = _geoUnit(Math.max(l, w, h));
            const sa = 2 * (l * w + l * h + w * h);
            const saWorked = `$SA = 2(${l} \\times ${w} + ${l} \\times ${h} + ${w} \\times ${h}) = 2(${l*w} + ${l*h} + ${w*h}) = ${sa}$ ${u}²`;
            // ~35% chance: an applied "how much material to cover it" problem.
            if (rng() < 0.35) {
                // Real boxes aren't millimetres wide: applied problems are always in centimetres.
                const uc = 'cm';
                const ctx = rc(rng, [
                    `A gift box measures $${l}$ ${uc} by $${w}$ ${uc} by $${h}$ ${uc}. How much wrapping paper (in ${uc}²) is needed to cover it exactly, ignoring overlap?`,
                    `A closed box is made from sheet cardboard with dimensions $${l}$ ${uc} × $${w}$ ${uc} × $${h}$ ${uc}. What area of cardboard (${uc}²) is required?`,
                    `${pickName(rng)} is covering a $${l}$ ${uc} by $${w}$ ${uc} by $${h}$ ${uc} jewellery box in felt. What area of felt (in ${uc}²) is needed to cover every face?`,
                ]);
                return { clue: ctx, answer: String(sa), answerDisplay: `${sa} ${uc}²`, worked: saWorked.replace(new RegExp(` ${u}²$`), ` ${uc}²`), diagram: { type: 'solid', kind: 'prism', dims: { l, w, h }, unit: uc, find: 'SA' } };
            }
            const ph = rc(rng, [
                `Find the *surface area* of a rectangular prism: length $${l}$ ${u}, width $${w}$ ${u}, height $${h}$ ${u}.`,
                `Calculate the *total surface area* of a rectangular box with dimensions $${l}$ ${u} × $${w}$ ${u} × $${h}$ ${u}.`,
                `A rectangular prism has dimensions $${l}$ ${u} by $${w}$ ${u} by $${h}$ ${u}. Find its surface area.`,
            ]);
            return { clue: ph, answer: String(sa), answerDisplay: `${sa} ${u}²`, worked: `$SA = 2(${l} \\times ${w} + ${l} \\times ${h} + ${w} \\times ${h}) = 2(${l*w} + ${l*h} + ${w*h}) = ${sa}$ ${u}²`, diagram: { type: 'solid', kind: 'prism', dims: { l, w, h }, unit: u, find: 'SA' } };
        }
        if (diff === 'Easy') {
            // Easy cylinder: curved surface area only, π ≈ 3.14, exact to 2 d.p. (no SA = ? box:
            // the solid diagram's SA label would show the total-area formula).
            const r = ri(rng, 1, 5), h = ri(rng, 2, 8);
            const csa = round(2 * 3.14 * r * h, 2);
            const ph = rc(rng, [
                `Find the *curved surface area* of a cylinder with radius $${r}$ cm and height $${h}$ cm. Use $\\pi \\approx 3.14$.`,
                `Calculate the *curved surface area* of a cylinder with radius $${r}$ cm and height $${h}$ cm. Use $\\pi \\approx 3.14$.`,
                `A cylinder has radius $${r}$ cm and height $${h}$ cm. Find its *curved surface area*. Use $\\pi \\approx 3.14$.`,
                `Determine the *curved surface area* of a cylinder with radius $${r}$ cm and height $${h}$ cm. Use $\\pi \\approx 3.14$.`,
            ]);
            return {
                clue: ph, answer: String(csa), answerDisplay: `${csa} cm²`,
                worked: `$CSA = 2\\pi rh \\approx 2 \\times 3.14 \\times ${r} \\times ${h} = ${csa}$ cm²`,
                diagram: { type: 'solid', kind: 'cylinder', dims: { r, h }, find: undefined },
            };
        }
        if (diff === 'Medium') {
            // Medium cylinder: total surface area, answer to 1 d.p. (calculator π).
            const r = ri(rng, 2, 8), h = ri(rng, 3, 12);
            const sa = round(2 * Math.PI * r * r + 2 * Math.PI * r * h, 1);
            const ph = rc(rng, [
                `Find the *total surface area* of a cylinder with radius $${r}$ cm and height $${h}$ cm. Give your answer to 1 decimal place.`,
                `Calculate the *total surface area* of a cylinder with radius $${r}$ cm and height $${h}$ cm. Give your answer to 1 decimal place.`,
                `A cylinder has radius $${r}$ cm and height $${h}$ cm. Determine its *total surface area*, correct to 1 decimal place.`,
                `Find the total surface area of a closed cylinder with radius $${r}$ cm and height $${h}$ cm. Round your answer to 1 decimal place.`,
            ]);
            return {
                clue: ph, answer: String(sa), answerDisplay: `${sa} cm²`,
                worked: `$SA = 2\\pi r^2 + 2\\pi rh = 2\\pi(${r})^2 + 2\\pi(${r})(${h}) \\approx ${sa}$ cm²`,
                diagram: { type: 'solid', kind: 'cylinder', dims: { r, h }, find: 'SA' },
            };
        }
        // Hard cylinder: SA = 2πr² + 2πrh
        const r = ri(rng, 2, 8), h = ri(rng, 3, 12);
        const sa = round(2 * Math.PI * r * r + 2 * Math.PI * r * h, 2);
        return {
            clue: `Find the *surface area* of a cylinder with radius $${r}$ cm and height $${h}$ cm. Give your answer to 2 decimal places.`,
            answer: String(sa),
            answerDisplay: `${sa} cm²`,
            worked: `$SA = 2\\pi r^2 + 2\\pi rh = 2\\pi(${r})^2 + 2\\pi(${r})(${h}) = ${sa}$ cm²`,
            diagram: { type: 'solid', kind: 'cylinder', dims: { r, h }, find: 'SA' },
        };
    }

    if (op === 'composite-volume') {
        // Two rectangular prisms joined. Three different kinds of question:
        //   Easy   — one direct step: add the two given volumes (small whole numbers, no context).
        //   Medium — the standard skill: combined volume in context, or the same volume then a cost.
        //   Hard   — reverse: total volume and prism A given, find prism B's missing height.
        if (diff === 'Easy') {
            const l1 = ri(rng, 2, 5), w1 = ri(rng, 2, 4), h1 = ri(rng, 1, 3);
            const l2 = ri(rng, 1, 4), w2 = ri(rng, 1, 3), h2 = ri(rng, 1, 3);
            const va = l1 * w1 * h1, vb = l2 * w2 * h2, v = va + vb;
            const ph = rc(rng, [
                `Two rectangular blocks are joined together. Block A measures $${l1}$ m by $${w1}$ m by $${h1}$ m, and Block B measures $${l2}$ m by $${w2}$ m by $${h2}$ m. Find the *total volume*.`,
                `A solid is made of two rectangular prisms: $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Calculate its total volume.`,
                `Find the total volume of a solid built from two rectangular prisms with dimensions $${l1}\\times${w1}\\times${h1}$ m and $${l2}\\times${w2}\\times${h2}$ m.`,
                `A composite solid has two rectangular prisms, $${l1}$ m by $${w1}$ m by $${h1}$ m and $${l2}$ m by $${w2}$ m by $${h2}$ m. What is its combined volume?`,
                `Two prisms are stacked to form one solid: the first is $${l1}$ m × $${w1}$ m × $${h1}$ m and the second is $${l2}$ m × $${w2}$ m × $${h2}$ m. What is the total volume?`,
                `Two rectangular boxes are placed together. One box is $${l1}$ m × $${w1}$ m × $${h1}$ m and the other is $${l2}$ m × $${w2}$ m × $${h2}$ m. Work out the total volume of both boxes.`,
                `A composite solid is formed from a $${l1}\\times${w1}\\times${h1}$ m prism and a $${l2}\\times${w2}\\times${h2}$ m prism. Determine its total volume in cubic metres.`,
            ]);
            return { clue: ph, answer: String(v), answerDisplay: `${v} m³`,
                worked: `$V = ${l1} \\times ${w1} \\times ${h1} + ${l2} \\times ${w2} \\times ${h2} = ${va} + ${vb} = ${v}$ m³`,
                diagram: { type: 'composite-prism', unit: 'm', a: { l: l1, w: w1, h: h1 }, b: { l: l2, w: w2, h: h2 } } };
        }
        if (diff === 'Hard') {
            // Reverse: the total volume is known, so one prism's height is the unknown.
            const l1 = ri(rng, 3, 9), w1 = ri(rng, 2, 7), h1 = ri(rng, 2, 6);
            const l2 = ri(rng, 2, 8), w2 = ri(rng, 2, 6), h2 = ri(rng, 2, 9);
            const va = l1 * w1 * h1, total = va + l2 * w2 * h2, rest = total - va;
            const ph = rc(rng, [
                `A solid is made of two rectangular prisms. Prism A measures $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B has a base of $${l2}$ m × $${w2}$ m. The total volume of the solid is $${total}$ m³. Find the height of Prism B.`,
                `A solid made from two rectangular prisms has a total volume of $${total}$ m³. Prism A is $${l1}$ m long, $${w1}$ m wide and $${h1}$ m high, and Prism B has a base measuring $${l2}$ m by $${w2}$ m. Find the height of Prism B.`,
                `The combined volume of two joined prisms is $${total}$ m³. Prism A has dimensions $${l1}$ m by $${w1}$ m by $${h1}$ m. Prism B has length $${l2}$ m and width $${w2}$ m. Calculate the height of Prism B.`,
                `Two rectangular prisms form a solid of volume $${total}$ m³. The first prism is $${l1}\\times${w1}\\times${h1}$ m and the second has a $${l2}\\times${w2}$ m base. Determine the unknown height of the second prism.`,
                `A cement block is made from two prisms. Prism A measures $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B has a base of $${l2}$ m × $${w2}$ m. The total volume of the solid is $${total}$ m³. Find the height of Prism B.`,
                `Two joined prisms have a total volume of $${total}$ m³. Prism A is $${l1}$ m long, $${w1}$ m wide and $${h1}$ m high, and Prism B has a base measuring $${l2}$ m by $${w2}$ m. Find the height of Prism B.`,
                `Two prisms are joined to make one solid. Overall, the volume of two joined prisms is $${total}$ m³. Prism A has dimensions $${l1}$ m by $${w1}$ m by $${h1}$ m. Prism B has length $${l2}$ m and width $${w2}$ m. Find the height of Prism B.`,
            ]);
            return { clue: ph, answer: String(h2), answerDisplay: `${h2} m`,
                worked: `Prism B volume $= ${total} - ${va} = ${rest}$ m³, so $h = \\frac{${rest}}{${l2} \\times ${w2}} = ${h2}$ m`,
                diagram: null };
        }
        // Medium: the standard skill, moderate numbers.
        const l1 = ri(rng, 3, 10), w1 = ri(rng, 2, 8), h1 = ri(rng, 2, 6);
        const l2 = ri(rng, 2, l1), w2 = ri(rng, 2, w1), h2 = ri(rng, 2, Math.max(2, h1 - 1));
        const v = l1 * w1 * h1 + l2 * w2 * h2;
        const vWorked = `$V = ${l1} \\times ${w1} \\times ${h1} + ${l2} \\times ${w2} \\times ${h2} = ${l1*w1*h1} + ${l2*w2*h2} = ${v}$ m³`;
        const cvDiagram = { type: 'composite-prism', a: { l: l1, w: w1, h: h1 }, b: { l: l2, w: w2, h: h2 } };
        // ~35% chance: a two-step "volume then cost" applied problem.
        if (rng() < 0.35) {
            const cost = rc(rng, [40, 50, 60, 75, 80, 100]);
            const total = v * cost;
            const ph2 = rc(rng, [
                `A garden bed is built from two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Soil costs $\\$${cost}$ per cubic metre. Find the *total cost* to fill it.`,
                `Concrete costs $\\$${cost}$ per cubic metre. Two rectangular blocks measure $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Calculate the *total cost* of pouring both blocks.`,
            ]);
            return { clue: ph2, answer: String(total), answerDisplay: `$${money(total)}`,
                worked: `${vWorked.replace('$ m³', '$ m³,')} cost $= ${v} \\times ${cost} = \\$${money(total)}$`,
                diagram: cvDiagram };
        }
        // ~40% chance: an applied real-world volume context.
        if (rng() < 0.4) {
            const ph3 = rc(rng, [
                `A concrete step is formed from two rectangular blocks, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. Find the *volume of concrete* needed.`,
                `A raised garden bed has two rectangular sections, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. How many cubic metres of soil are needed to fill it?`,
                `A loading dock is made of two rectangular blocks, $${l1}$ m × $${w1}$ m × $${h1}$ m and $${l2}$ m × $${w2}$ m × $${h2}$ m. What volume of fill, in cubic metres, is needed to build it?`,
            ]);
            return { clue: ph3, answer: String(v), answerDisplay: `${v} m³`, worked: vWorked, diagram: cvDiagram };
        }
        const ph = rc(rng, [
            `A composite solid consists of two rectangular prisms. Prism A: $${l1}$ m × $${w1}$ m × $${h1}$ m. Prism B: $${l2}$ m × $${w2}$ m × $${h2}$ m. Find the *total volume*.`,
            `Find the *combined volume* of two rectangular prisms: Prism 1 has dimensions $${l1}\\times${w1}\\times${h1}$ m and Prism 2 has dimensions $${l2}\\times${w2}\\times${h2}$ m.`,
            `Two rectangular prisms are joined. Prism X measures $${l1}$ m by $${w1}$ m by $${h1}$ m, and Prism Y measures $${l2}$ m by $${w2}$ m by $${h2}$ m. Determine the *total volume* of the two prisms together.`,
        ]);
        return { clue: ph, answer: String(v), answerDisplay: `${v} m³`, worked: vWorked, diagram: cvDiagram };
    }

    if (op === 'similar-triangles') {
        // Two similar triangles. Three different kinds of question:
        //   Easy   — one direct step: the scale factor is stated, so multiply a side by it.
        //   Medium — the standard skill: find the scale factor from one matching pair, then apply it.
        //   Hard   — an extra step: scale every side of the small triangle, then add for the perimeter.
        if (diff === 'Easy') {
            const k = ri(rng, 2, 4), b = ri(rng, 2, 9);
            const ph = rc(rng, [
                `A triangle is enlarged with a scale factor $${k}$ to form a similar triangle. One side of the original triangle is $${b}$ cm. Find the length of the matching side in the enlarged triangle.`,
                `Two similar triangles have a scale factor $${k}$ from the small triangle to the large triangle. A side of the small triangle is $${b}$ cm. Calculate the corresponding side of the large triangle.`,
                `The larger of two similar triangles is built with a scale factor $${k}$. If a side of the smaller triangle is $${b}$ cm, what is the length of the corresponding side of the larger triangle?`,
                `Each side of a triangle is multiplied by the scale factor $${k}$ to make a similar triangle. Find the new length of a side that was $${b}$ cm.`,
                `Triangle XYZ is enlarged with scale factor $${k}$. One side of XYZ is $${b}$ cm. Find the length of the matching side in the enlarged triangle.`,
                `An enlargement with scale factor $${k}$ maps a triangle onto a larger, similar triangle. A side of the original triangle was $${b}$ cm. Determine the new length of that side.`,
                `A similar triangle is drawn with scale factor $${k}$. If a side of the first triangle is $${b}$ cm, find the length of the matching side in the second triangle.`,
            ]);
            return { clue: ph, answer: String(b * k), answerDisplay: `${b * k} cm`,
                worked: `$${b} \\times ${k} = ${b * k}$ cm`,
                diagram: { type: 'similar', small: [`${b} cm`, '', ''], big: ['? cm', '', ''] } };
        }
        if (diff === 'Hard') {
            // Perimeter of the larger triangle from the small triangle's three sides and one matching pair.
            const scale = ri(rng, 2, 5);
            let a, b, c;
            do { a = ri(rng, 3, 9); b = ri(rng, 3, 9); c = ri(rng, 3, 9); } while (a + b <= c || a + c <= b || b + c <= a);
            const per = (a + b + c) * scale;
            const ph = rc(rng, [
                `Triangle ABC has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle DEF has a side of $${a * scale}$ cm, which corresponds to the $${a}$ cm side of ABC. Find the *perimeter* of triangle DEF.`,
                `A small triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar, larger triangle has a side of $${a * scale}$ cm matching the $${a}$ cm side. Calculate the perimeter of the larger triangle.`,
                `The sides of a triangle are $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle has a side of $${a * scale}$ cm that matches the $${a}$ cm side. Find the *perimeter* of the similar triangle.`,
                `Two similar triangles: the smaller has sides $${a}$ cm, $${b}$ cm and $${c}$ cm, and the matching side of the larger one is $${a * scale}$ cm long. Determine the perimeter of the larger triangle.`,
                `The sides of triangle PQR are $${a}$ cm, $${b}$ cm and $${c}$ cm. A similar triangle has a corresponding side of $${a * scale}$ cm, matching the $${a}$ cm side of PQR. What is the perimeter of the similar triangle?`,
                `A triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm is enlarged to a similar triangle. A side of $${a * scale}$ cm is the enlarged version of the $${a}$ cm side. Find the perimeter of the enlarged triangle.`,
                `Triangle ABC has sides of $${a}$ cm, $${b}$ cm and $${c}$ cm. Triangle DEF is similar to ABC, and its side of $${a * scale}$ cm matches the $${a}$ cm side of ABC. Calculate the perimeter of DEF.`,
            ]);
            return { clue: ph, answer: String(per), answerDisplay: `${per} cm`,
                worked: `Scale factor $= \\frac{${a * scale}}{${a}} = ${scale}$. Perimeter $= ${scale} \\times (${a} + ${b} + ${c}) = ${per}$ cm`,
                diagram: null };
        }
        // Medium: find the scale factor from one matching pair, then apply it.
        const scale = ri(rng, 2, 4);
        const a = ri(rng, 3, 9);
        let b = ri(rng, 3, 9);
        // The asked side must differ from the given side, and its answer must not be a clue number.
        for (let t = 0; t < 12 && (b === a || [a, a * scale].includes(b * scale)); t++) b = ri(rng, 3, 9);
        if (b === a || [a, a * scale, b].includes(b * scale)) return null;
        const u = 'cm';
        const ph = rc(rng, [
            `Two similar triangles have corresponding sides. If one triangle has a side of $${a}$ ${u} and the *corresponding* side of the larger triangle is $${a * scale}$ ${u}, find the side corresponding to $${b}$ ${u}.`,
            `A triangle with a side of $${a}$ ${u} is similar to a larger triangle with a corresponding side of $${a * scale}$ ${u}. Find the length of the side that corresponds to $${b}$ ${u}.`,
            `A small triangle has a side of $${a}$ ${u}. The matching side in a similar, larger triangle is $${a * scale}$ ${u}. Find the length of the larger triangle's side that matches the $${b}$ ${u} side of the small triangle.`,
            `Triangle ABC is similar to a larger triangle DEF. If $AB = ${a}$ ${u} and $DE = ${a * scale}$ ${u}, find the length of the side in DEF that corresponds to the $${b}$ ${u} side of ABC.`,
            `Two similar triangles have matching sides of $${a}$ ${u} and $${a * scale}$ ${u}. Calculate the side in the larger triangle that matches the $${b}$ ${u} side in the smaller triangle.`,
            `Two triangles are similar. The sides $${a}$ ${u} and $${a * scale}$ ${u} correspond. Find the length that corresponds to the $${b}$ ${u} side.`,
            `A $${a}$ ${u} side in one triangle matches a $${a * scale}$ ${u} side in a similar triangle. Find the matching side for the $${b}$ ${u} side.`,
            `In two similar triangles, one side measures $${a}$ ${u} and its matching side measures $${a * scale}$ ${u}. What is the length, in ${u}, of the side matching the $${b}$ ${u} side?`,
        ]);
        return { clue: ph, answer: String(b * scale), answerDisplay: `${b * scale} ${u}`,
            worked: `Scale factor $= \\frac{${a * scale}}{${a}} = ${scale}$. Matching side $= ${b} \\times ${scale} = ${b * scale}$ ${u}`,
            diagram: { type: 'similar', small: [`${a} ${u}`, `${b} ${u}`, ''], big: [`${a * scale} ${u}`, `? ${u}`, ''] } };
    }
    return null;
}

// ---- Financial Stage 5 operations ---------------------------
// ---- Simple vs compound interest (MA5-FIN-C-02, Core, up to 3 years) ----
// Simple interest P·r·n; compound value by repeated multiplication, rounded to the
// cent once (_compoundCents). Easy: both for 2 years. Medium: the gap, or which of
// two options earns more. Hard: the first whole year compound overtakes a higher
// simple rate, or which of two offers is better over n years.
function _simpleVsCompound(rng, diff) {
    const cents = (x) => money(x / 100);
    if (diff === 'Easy') {
        const P = ri(rng, 2, 20) * 100;
        const r = rc(rng, [4, 5, 8, 10]);
        const A2 = _compoundCents(P, r, 2);
        if (A2 === null) return null;
        const siC = P * r * 2;
        const ciC = A2 - P * 100;
        return { clue: rc(rng, [
            `$\\$${P}$ is invested at $${r}\\%$ p.a. for $2$ years. Find the *simple interest* and the *compound interest* (compounded yearly).`,
            `Calculate the simple interest and the yearly compound interest earned on $\\$${P}$ invested at $${r}\\%$ p.a. for $2$ years.`,
            `Compare the simple and compound interest on $\\$${P}$ at $${r}\\%$ p.a. over $2$ years. Find both amounts of interest.`,
            `A $\\$${P}$ deposit earns $${r}\\%$ p.a. for $2$ years. Find the *simple interest*, then the *compound interest* if interest is compounded yearly.`,
            `Find the simple interest and the compound interest (compounded yearly) on $\\$${P}$ at $${r}\\%$ p.a. for $2$ years.`,
            `What interest does $\\$${P}$ earn over $2$ years at $${r}\\%$ p.a.: simple interest, and then compound interest compounded yearly?`,
        ]), answer: `SI=${cents(siC)}, CI=${cents(ciC)}`,
            answerDisplay: `$\\text{SI} = ${cents(siC)}, \\; \\text{CI} = ${cents(ciC)}$`,
            worked: `$SI = ${P} \\times \\frac{${r}}{100} \\times 2 = ${cents(siC)}$; $CI = ${P}\\left(1 + \\frac{${r}}{100}\\right)^2 - ${P} = ${cents(ciC)}$` };
    }
    if (diff === 'Medium') {
        const P = ri(rng, 2, 20) * 100;
        const r = rc(rng, [3, 4, 5, 6, 8, 10, 12]);
        const n = rc(rng, [2, 3]);
        const A = _compoundCents(P, r, n);
        if (A === null) return null;
        const siC = P * r * n;
        if (rng() < 0.5) {
            // the gap between compound and simple interest
            const gap = (A - P * 100) - siC;
            return { clue: rc(rng, [
                `$\\$${P}$ is invested at $${r}\\%$ p.a. for $${n}$ years. Find the difference between the compound interest (compounded yearly) and the simple interest. Give your answer to the nearest cent.`,
                `How much more interest does $\\$${P}$ earn over $${n}$ years at $${r}\\%$ p.a. compounded yearly than with simple interest? Round to the nearest cent.`,
                `Find the difference between yearly compound interest and simple interest on $\\$${P}$ at $${r}\\%$ p.a. over $${n}$ years. Give the answer to the nearest cent.`,
            ]), answer: cents(gap), answerDisplay: `$${cents(gap)}$`,
                worked: `Compound: $${P}\\left(1 + \\frac{${r}}{100}\\right)^{${n}} = \\$${cents(A)}$; simple: $${P} \\times \\frac{${r}}{100} \\times ${n} = \\$${cents(siC)}$; difference $= \\$${cents(gap)}$` };
        }
        // which option earns more: A simple at rA, B compound at rB (same principal and period)
        const rates = [4, 5, 6, 8, 10];
        const rA = rc(rng, rates);
        let rB = rc(rng, rates);
        while (rB === rA) rB = rc(rng, rates);
        const simpleTotal = P * 100 + P * rA * n;
        const compoundTotal = _compoundCents(P, rB, n);
        if (compoundTotal === null || compoundTotal === simpleTotal) return null;
        const d = Math.abs(compoundTotal - simpleTotal);
        const w = compoundTotal > simpleTotal ? 'B' : 'A';
        return { clue: rc(rng, [
            `Option A pays simple interest at $${rA}\\%$ p.a. and Option B pays compound interest at $${rB}\\%$ p.a., compounded yearly. Each option starts with $\\$${P}$ and runs for $${n}$ years. Which option earns more, and by how much? Round to the nearest cent.`,
            `Two investments of $\\$${P}$ run for $${n}$ years. Option A earns simple interest at $${rA}\\%$ p.a.; Option B earns compound interest at $${rB}\\%$ p.a. Which option earns more, and by how much? Round to the nearest cent.`,
            `Which earns more interest over $${n}$ years on $\\$${P}$: Option A, simple interest at $${rA}\\%$ p.a., or Option B, compound interest at $${rB}\\%$ p.a. (compounded yearly)? Give the difference to the nearest cent.`,
        ]), answer: `Option ${w}, ${cents(d)}`,
            answerDisplay: `$\\text{Option ${w}}, \\$${cents(d)}$`,
            worked: `A: $${P} + ${P} \\times \\frac{${rA}}{100} \\times ${n} = \\$${cents(simpleTotal)}$; B: $${P}\\left(1 + \\frac{${rB}}{100}\\right)^{${n}} = \\$${cents(compoundTotal)}$; difference $= \\$${cents(d)}$` };
    }
    // Hard
    if (rng() < 0.5) {
        // first whole year in which compound interest (rC, yearly) exceeds simple interest (rS > rC)
        let found = null;
        for (let tries = 0; tries < 80 && !found; tries++) {
            // compound grows exponentially, so it only overtakes a simple rate a little
            // above it: a compound rate of 8–15% against a simple rate 1–4 points higher
            const rC = rc(rng, [8, 10, 12, 15]);
            const rS = rC + ri(rng, 1, 4);
            const P = ri(rng, 1, 10) * 100;
            for (let yr = 1; yr <= 10; yr++) {
                const A = _compoundCents(P, rC, yr);
                if (A === null) break;
                if (A - P * 100 > P * rS * yr) {
                    if (yr >= 2) found = { rS, rC, P, yr };
                    break;
                }
            }
        }
        if (!found) return null;
        const { rS, rC, P, yr } = found;
        const ciPrev = _compoundCents(P, rC, yr - 1) - P * 100;
        const ciCur = _compoundCents(P, rC, yr) - P * 100;
        return { clue: rc(rng, [
            `Option A pays simple interest at $${rS}\\%$ p.a. Option B pays compound interest at $${rC}\\%$ p.a., compounded yearly. Both start with $\\$${P}$. After how many whole years does Option B first earn more interest than Option A?`,
            `An account pays $${rS}\\%$ p.a. simple interest, and another pays $${rC}\\%$ p.a. compound interest (compounded yearly). Each starts with $\\$${P}$. After how many whole years does the compound account first earn more interest?`,
            `A $\\$${P}$ investment earns simple interest at $${rS}\\%$ p.a., while a rival earns compound interest at $${rC}\\%$ p.a., compounded yearly. Find the smallest whole number of years for which the rival earns more interest.`,
        ]), answer: String(yr), answerDisplay: `$${yr}$`,
            worked: `After ${yr - 1} year${yr - 1 > 1 ? 's' : ''}: CI $= \\$${cents(ciPrev)}$ < SI $= \\$${cents(P * rS * (yr - 1))}$; after ${yr} years: CI $= \\$${cents(ciCur)}$ > SI $= \\$${cents(P * rS * yr)}$` };
    }
    // which of two offers is better over n years (simple at rS vs yearly compound at rC), and by how much
    const n = rc(rng, [4, 5, 6, 8, 10]);
    const rS = rc(rng, [4, 5, 6, 8]);
    const rC = rc(rng, [3, 4, 5, 6, 7]);
    const P = ri(rng, 2, 20) * 100;
    const A = _compoundCents(P, rC, n);
    if (A === null) return null;
    const simpleTotal = P * 100 + P * rS * n;
    if (A === simpleTotal) return null;
    const d = Math.abs(A - simpleTotal);
    const label = A > simpleTotal ? 'Compound' : 'Simple';
    return { clue: rc(rng, [
        `Offer 1 pays simple interest at $${rS}\\%$ p.a. Offer 2 pays compound interest at $${rC}\\%$ p.a., compounded yearly. Each starts with $\\$${P}$. Over $${n}$ years, which offer is better, and by how much? Round to the nearest cent.`,
        `Compare two offers on $\\$${P}$ for $${n}$ years: simple interest at $${rS}\\%$ p.a., or yearly compound interest at $${rC}\\%$ p.a. Which is better and by how much? Give the answer to the nearest cent.`,
        `A bank offers $${rS}\\%$ p.a. simple interest, and a second bank offers $${rC}\\%$ p.a. compounded yearly. For a $\\$${P}$ deposit held for $${n}$ years, which bank gives more, and by how much? Round to the nearest cent.`,
    ]), answer: `${label} offer, ${cents(d)}`,
        answerDisplay: `$\\text{${label} offer}, \\$${cents(d)}$`,
        worked: `Simple: $${P} + ${P} \\times \\frac{${rS}}{100} \\times ${n} = \\$${cents(simpleTotal)}$; compound: $${P}\\left(1 + \\frac{${rC}}{100}\\right)^{${n}} = \\$${cents(A)}$; difference $= \\$${cents(d)}$` };
}

function _genFinancialS5Op(rng, diff, op) {
    if (!op) op = diff === 'Hard' ? 'compound-period' : 'depreciation';
    if (op === 'simple-vs-compound') return _simpleVsCompound(rng, diff);
    if (op === 'loans-bnpl') return _genLoansBnpl(rng, diff);

    // ---- Earning money: wages, overtime, holiday loading (MA5-FIN-C-01) ----
    if (op === 'wages') {
        const rate = ri(rng, 36, 60) / 2;       // $18.00–$30.00 per hour, .0 or .5
        if (diff === 'Easy') {
            const hrs = ri(rng, 20, 40);
            const pay = round(rate * hrs, 2);
            const phWE = rc(rng, [
                `An employee works $${hrs}$ hours at $\\$${money(rate)}$ per hour. Calculate the weekly gross wage.`,
                `A worker is paid $\\$${money(rate)}$ per hour and works $${hrs}$ hours in a week. Find the gross weekly wage.`,
                `Find the gross weekly pay for an employee who works $${hrs}$ hours at $\\$${money(rate)}$ per hour.`,
                `Calculate the gross wage for a week in which an employee works $${hrs}$ hours at $\\$${money(rate)}$ per hour.`,
                `In one week, an employee works $${hrs}$ hours at $\\$${money(rate)}$ per hour. What is the gross pay?`,
                `Work out the gross pay for a week of $${hrs}$ hours at $\\$${money(rate)}$ per hour.`,
                `An employee earns $\\$${money(rate)}$ per hour and works $${hrs}$ hours this week. What is their gross pay?`,
            ]);
            return { clue: phWE,
                answer: String(pay), answerDisplay: `$${money(pay)}`,
                worked: `$${hrs} \\times ${money(rate)} = \\$${money(pay)}$` };
        }
        if (diff === 'Medium') {
            const normal = ri(rng, 30, 38), ot = ri(rng, 2, 8);
            const pay = round(rate * normal + rate * 1.5 * ot, 2);
            const phWM = rc(rng, [
                `An employee works $${normal}$ normal hours at $\\$${money(rate)}$ per hour, plus $${ot}$ hours of overtime at *time-and-a-half*. Find the total weekly pay.`,
                `A worker earns $\\$${money(rate)}$ per hour for $${normal}$ normal hours and $${ot}$ hours of overtime at *time-and-a-half*. Calculate the total weekly pay.`,
                `In a week, an employee works $${normal}$ ordinary hours at $\\$${money(rate)}$ per hour and $${ot}$ overtime hours at time-and-a-half. What is the total pay?`,
                `Find the total weekly wage of an employee paid $\\$${money(rate)}$ per hour for $${normal}$ normal hours plus $${ot}$ hours of overtime at *time-and-a-half*.`,
                `This week an employee works $${normal}$ normal hours at $\\$${money(rate)}$ per hour and $${ot}$ hours of overtime at *time-and-a-half*. Find the total pay.`,
                `Calculate the total pay for an employee with $${normal}$ ordinary hours at $\\$${money(rate)}$ per hour and $${ot}$ overtime hours paid at *time-and-a-half*.`,
                `Find the total weekly pay when $${normal}$ normal hours at $\\$${money(rate)}$ per hour are combined with $${ot}$ hours of overtime at *time-and-a-half*.`,
            ]);
            return { clue: phWM,
                answer: String(pay), answerDisplay: `$${money(pay)}`,
                worked: `$${normal}\\times${money(rate)} + ${ot}\\times${money(rate)}\\times1.5 = \\$${money(pay)}$` };
        }
        // Hard: holiday loading of 17.5% over a number of weeks
        const weekly = ri(rng, 18, 30) * 50;    // $900–$1500
        const weeks = ri(rng, 2, 4);
        const pay = round(weekly * weeks * 1.175, 2);
        const phWH = rc(rng, [
            `A worker's normal pay is $\\$${weekly}$ per week. For a $${weeks}$-week holiday they receive their normal pay plus a *holiday loading* of $17.5\\%$. Calculate the total holiday gross pay.`,
            `A worker's normal pay is $\\$${weekly}$ per week. Over a $${weeks}$-week holiday they receive normal pay plus a *holiday loading* of $17.5\\%$. Find the total gross holiday pay.`,
            `During a $${weeks}$-week holiday, a worker earns $\\$${weekly}$ per week and receives a *holiday loading* of $17.5\\%$ on top. What is the total holiday gross pay?`,
            `Over a $${weeks}$-week holiday, a worker's normal pay of $\\$${weekly}$ per week is increased by a *holiday loading* of $17.5\\%$. Determine the total gross pay.`,
            `A worker takes a $${weeks}$-week holiday on normal pay of $\\$${weekly}$ per week, plus a *holiday loading* of $17.5\\%$. Find the total gross holiday pay.`,
            `Calculate the total gross holiday pay for $${weeks}$ weeks at $\\$${weekly}$ per week, with a *holiday loading* of $17.5\\%$ added.`,
            `A worker's normal weekly pay is $\\$${weekly}$. They take $${weeks}$ weeks' holiday, receiving a *holiday loading* of $17.5\\%$ on top of normal pay. Calculate the total gross pay for the holiday.`,
        ]);
        return { clue: phWH,
            answer: String(pay), answerDisplay: `$${money(pay)}`,
            worked: `$${weekly}\\times${weeks}\\times1.175 = \\$${money(pay)}$` };
    }

    // ---- Commission (MA5-FIN-C-01): Easy fixed % of sales → Medium base + commission /
    // commission over a threshold → Hard working backwards (sales needed, rate) or net of PAYG tax.
    if (op === 'commission') {
        const rate = rc(rng, [2, 3, 4, 5, 6, 8, 10]);
        if (diff === 'Easy') {
            const sales = ri(rng, 4, 40) * 500;
            const comm = round(sales * rate / 100, 2);
            const phCE = rc(rng, [
                `A salesperson earns $${rate}\\%$ commission on sales of $\\$${sales}$. Calculate the commission.`,
                `Find the commission earned by a salesperson who receives $${rate}\\%$ commission on sales of $\\$${sales}$.`,
                `At $${rate}\\%$ commission, a salesperson makes sales of $\\$${sales}$. Find the commission earned.`,
                `Work out the commission at $${rate}\\%$ on sales of $\\$${sales}$.`,
                `A salesperson's sales total $\\$${sales}$. They are paid $${rate}\\%$ commission on these sales. What is the commission?`,
                `What commission does a salesperson earn at $${rate}\\%$ on sales of $\\$${sales}$?`,
                `Calculate the amount of commission earned on sales of $\\$${sales}$ at a rate of $${rate}\\%$.`,
            ]);
            return { clue: phCE,
                answer: String(comm), answerDisplay: `$${money(comm)}`,
                worked: `$${sales} \\times \\frac{${rate}}{100} = \\$${money(comm)}$` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                const base = ri(rng, 4, 12) * 100, sales = ri(rng, 4, 40) * 500;
                const comm = round(sales * rate / 100, 2), pay = round(base + comm, 2);
                const phCB = rc(rng, [
                    `A salesperson is paid a base salary of $\\$${base}$ per week plus $${rate}\\%$ commission on sales. In one week the sales were $\\$${sales}$. Calculate the total earnings for the week.`,
                    `A salesperson receives a base salary of $\\$${base}$ per week plus $${rate}\\%$ commission on sales. Last week's sales were $\\$${sales}$. Find the total earnings for the week.`,
                    `Each week a salesperson earns a base salary of $\\$${base}$, plus $${rate}\\%$ commission on sales. If sales were $\\$${sales}$ in one week, what were the total earnings?`,
                ]);
                return { clue: phCB,
                    answer: String(pay), answerDisplay: `$${money(pay)}`,
                    worked: `Commission $= ${sales} \\times \\frac{${rate}}{100} = \\$${money(comm)}$; total $= ${base} + ${money(comm)} = \\$${money(pay)}$` };
            }
            const thr = ri(rng, 4, 10) * 1000, sales = thr + ri(rng, 2, 20) * 500;
            const comm = round((sales - thr) * rate / 100, 2);
            const phCT = rc(rng, [
                `A salesperson earns $${rate}\\%$ commission on all sales above $\\$${thr}$. Sales for the month were $\\$${sales}$. Calculate the commission earned.`,
                `Commission of $${rate}\\%$ is paid on all sales above $\\$${thr}$. Sales for the month totalled $\\$${sales}$. Find the commission earned.`,
                `A salesperson is paid $${rate}\\%$ commission on sales above $\\$${thr}$. In a month they sold $\\$${sales}$. How much commission do they earn?`,
            ]);
            return { clue: phCT,
                answer: String(comm), answerDisplay: `$${money(comm)}`,
                worked: `Sales above $\\$${thr}$: $${sales} - ${thr} = \\$${sales - thr}$; commission $= ${sales - thr} \\times \\frac{${rate}}{100} = \\$${money(comm)}$` };
        }
        // Hard
        const r = rng();
        if (r < 0.3) {
            // find the sales needed to reach a target weekly income
            const base = ri(rng, 4, 12) * 100, sales = ri(rng, 4, 40) * 500;
            const target = round(base + sales * rate / 100, 2);
            return { clue: rc(rng, [
                `A salesperson is paid a base salary of $\\$${base}$ per week plus $${rate}\\%$ commission on sales. How much must they sell in a week to earn a total of $\\$${money(target)}$?`,
                `Each week a salesperson has a base salary of $\\$${base}$ plus $${rate}\\%$ commission on sales. Find the sales needed in one week for total earnings of $\\$${money(target)}$.`,
            ]),
                answer: String(sales), answerDisplay: `$${money(sales)}`,
                worked: `Commission needed $= ${money(target)} - ${base} = \\$${money(target - base)}$; sales $= ${money(target - base)} \\div \\frac{${rate}}{100} = \\$${money(sales)}$` };
        }
        if (r < 0.55) {
            // find the commission rate from earnings
            const sales = ri(rng, 4, 40) * 500, pct = rc(rng, [2.5, 3.5, 4, 5, 7.5, 12.5, 15]);
            const comm = round(sales * pct / 100, 2);
            return { clue: rc(rng, [
                `A salesperson earned $\\$${money(comm)}$ in commission on sales of $\\$${sales}$. Calculate the rate of commission as a percentage of sales.`,
                `A salesperson earned $\\$${money(comm)}$ in commission on sales of $\\$${sales}$. What percentage rate of commission was paid?`,
            ]),
                answer: String(pct), answerDisplay: `$${pct}\\%$`,
                worked: `Rate $= \\frac{${money(comm)}}{${sales}} \\times 100 = ${pct}\\%$` };
        }
        if (r < 0.8) {
            // commission only on sales above a threshold: find the total sales
            const thr = ri(rng, 4, 10) * 1000, extra = ri(rng, 2, 20) * 500, sales = thr + extra;
            const comm = round(extra * rate / 100, 2);
            return { clue: rc(rng, [
                `A salesperson earns $${rate}\\%$ commission on all sales above $\\$${thr}$. In one month the commission earned was $\\$${money(comm)}$. Calculate the total sales for the month.`,
                `Commission of $${rate}\\%$ is paid only on sales above $\\$${thr}$. In one month the commission earned was $\\$${money(comm)}$. What were the total sales for that month?`,
            ]),
                answer: String(sales), answerDisplay: `$${money(sales)}`,
                worked: `Sales above $\\$${thr}$ $= ${money(comm)} \\div \\frac{${rate}}{100} = \\$${extra}$; total sales $= ${thr} + ${extra} = \\$${sales}$` };
        }
        // commission then flat PAYG tax → net
        const sales = ri(rng, 4, 40) * 500, comm = round(sales * rate / 100, 2);
        const tax = rc(rng, [10, 15, 20, 25]);
        const net = round(comm * (1 - tax / 100), 2);
        return { clue: `A salesperson earns $${rate}\\%$ commission on $\\$${sales}$ of sales, then pays a flat $${tax}\\%$ PAYG tax on that commission. Calculate the *net* income from the commission.`,
            answer: String(net), answerDisplay: `$${money(net)}`,
            worked: `Commission $= \\$${money(comm)}$; net $= ${money(comm)} \\times (1 - ${tax / 100}) = \\$${money(net)}$` };
    }

    // ---- Term payments / hire purchase (MA5-FIN-C-01): deposit + instalments ----
    if (op === 'term-payments') {
        const item = rc(rng, ['A television', 'A laptop', 'A lounge suite', 'A washing machine', 'A bicycle']);
        const cash = ri(rng, 6, 40) * 100;       // cash price
        const weekly = rng() < 0.4;
        const per = weekly ? 'weekly' : 'monthly';
        const n = weekly ? rc(rng, [26, 39, 52]) : rc(rng, [12, 18, 24, 36]);
        // a sensible instalment: the balance plus a modest charge, spread over n payments, rounded to $5
        const mkInst = (deposit, count) => {
            const bal = cash - deposit;
            let i = Math.max(5, Math.round(bal * (1 + ri(rng, 5, 25) / 100) / count / 5) * 5);
            while (deposit + i * count <= cash) i += 5;       // terms always cost more than cash
            return i;
        };
        if (diff === 'Easy') {
            const depPct = rc(rng, [10, 20, 25]);
            const deposit = round(cash * depPct / 100, 2);
            const inst = mkInst(deposit, n);
            const total = round(deposit + inst * n, 2);
            return { clue: `${item} can be bought on terms with a deposit of $\\$${money(deposit)}$ and $${n}$ ${per} payments of $\\$${inst}$. Calculate the total cost on terms.`,
                answer: String(total), answerDisplay: `$${money(total)}`,
                worked: `Payments $= ${n} \\times ${inst} = \\$${n * inst}$; total $= ${money(deposit)} + ${n * inst} = \\$${money(total)}$` };
        }
        if (diff === 'Medium') {
            const r = rng();
            if (r < 0.5) {
                // extra cost compared with paying cash
                const depPct = rc(rng, [10, 15, 20, 25]);
                const deposit = round(cash * depPct / 100, 2);
                const inst = mkInst(deposit, n);
                const total = round(deposit + inst * n, 2);
                const extra = round(total - cash, 2);
                return { clue: `${item} has a cash price of $\\$${cash}$. On terms, the buyer pays a $${depPct}\\%$ deposit and $${n}$ ${per} payments of $\\$${inst}$. Calculate how much more the buyer pays on terms than the cash price.`,
                    answer: String(extra), answerDisplay: `$${money(extra)}`,
                    worked: `Deposit $= \\$${money(deposit)}$; total on terms $= ${money(deposit)} + ${n} \\times ${inst} = \\$${money(total)}$; extra $= ${money(total)} - ${cash} = \\$${money(extra)}$` };
            }
            // find each instalment from the terms price
            const depPct = rc(rng, [10, 15, 20, 25]);
            const deposit = round(cash * depPct / 100, 2);
            const inst = mkInst(deposit, n);
            const total = round(deposit + inst * n, 2);
            return { clue: `${item} has a terms price of $\\$${money(total)}$, which includes a deposit of $\\$${money(deposit)}$. The balance is paid in $${n}$ equal ${per} instalments. Calculate the amount of each instalment.`,
                answer: String(inst), answerDisplay: `$${money(inst)}`,
                worked: `Balance $= ${money(total)} - ${money(deposit)} = \\$${money(total - deposit)}$; instalment $= ${money(total - deposit)} \\div ${n} = \\$${money(inst)}$` };
        }
        // Hard
        const r = rng();
        const months = rc(rng, [12, 18, 24, 36]);
        if (r < 0.4) {
            // equivalent flat interest rate per annum on the balance financed
            const depPct = rc(rng, [10, 15, 20, 25]);
            const deposit = round(cash * depPct / 100, 2);
            const inst = mkInst(deposit, months);
            const total = round(deposit + inst * months, 2);
            const balance = round(cash - deposit, 2);
            const interest = round(total - cash, 2);
            const flat = round(interest / balance / (months / 12) * 100, 2);
            const years = months / 12;
            return { clue: `${item} with a cash price of $\\$${cash}$ is bought with a $${depPct}\\%$ deposit and $${months}$ monthly payments of $\\$${inst}$. Calculate the equivalent *flat interest rate* per annum charged on the balance, to 2 d.p.`,
                answer: String(flat), answerDisplay: `$${flat}\\%$`,
                worked: `Balance $=\\$${money(balance)}$, interest $=\\$${money(interest)}$; flat rate $=\\frac{${money(interest)}}{${money(balance)}\\times${years}}\\times100 = ${flat}\\%$` };
        }
        if (r < 0.75) {
            // monthly instalment when simple interest is charged on the balance
            const depPct = rc(rng, [10, 20, 25]), ir = rc(rng, [6, 8, 10, 12, 15]), yrs = rc(rng, [1, 2, 3]);
            const deposit = round(cash * depPct / 100, 2), balance = round(cash - deposit, 2);
            const repay = balance * (1 + ir * yrs / 100);
            const inst = round(repay / (12 * yrs), 2);
            return { clue: `${item} has a cash price of $\\$${cash}$. A buyer pays a $${depPct}\\%$ deposit, then repays the balance plus simple interest at $${ir}\\%$ p.a. over $${yrs}$ ${yrs === 1 ? 'year' : 'years'} in equal monthly instalments. Calculate the monthly instalment, to the nearest cent.`,
                answer: String(inst), answerDisplay: `$${money(inst)}`,
                worked: `Balance $= \\$${money(balance)}$; repayment $= ${money(balance)} \\times (1 + ${ir / 100} \\times ${yrs}) = \\$${money(repay)}$; instalment $= ${money(repay)} \\div ${12 * yrs} = \\$${money(inst)}$` };
        }
        // find the deposit as a percentage of the cash price
        const depPct = rc(rng, [10, 15, 20, 25, 30]);
        const deposit = round(cash * depPct / 100, 2);
        const inst = mkInst(deposit, n);
        const total = round(deposit + inst * n, 2);
        return { clue: `${item} has a cash price of $\\$${cash}$. On terms, the buyer pays a deposit and $${n}$ ${per} payments of $\\$${inst}$, a total of $\\$${money(total)}$. Calculate the deposit as a percentage of the cash price.`,
            answer: String(depPct), answerDisplay: `$${depPct}\\%$`,
            worked: `Payments $= ${n} \\times ${inst} = \\$${n * inst}$; deposit $= ${money(total)} - ${n * inst} = \\$${money(deposit)}$; $\\frac{${money(deposit)}}{${cash}} \\times 100 = ${depPct}\\%$` };
    }

    if (op === 'depreciation') {
        const P = ri(rng, 3, 25) * 1000, r = rc(rng, [5, 8, 10, 12, 15, 20, 25]), t = ri(rng, 1, diff === 'Hard' ? 5 : 3);
        if (diff === 'Easy') {
            // Straight-line: annual loss = P × r%
            const annualLoss = P * r / 100;
            const ph = rc(rng, [
                `A car worth $\\$${P}$ depreciates at $${r}\\%$ per year (straight-line). Find the *annual depreciation*.`,
                `Using straight-line depreciation, find the annual loss on $\\$${P}$ at $${r}\\%$ p.a.`,
                `Calculate the yearly straight-line depreciation on a $\\$${P}$ item that loses $${r}\\%$ of its value each year.`,
                `A $\\$${P}$ asset depreciates by $${r}\\%$ per year using the straight-line method. How much does it lose each year?`,
                `Find the amount of depreciation per year on $\\$${P}$ at $${r}\\%$ p.a. (straight-line).`,
                `What is the yearly loss in value of a $\\$${P}$ item that depreciates by $${r}\\%$ each year, using straight-line depreciation?`,
                `Determine the annual depreciation of an asset bought for $\\$${P}$, using a straight-line rate of $${r}\\%$ per year.`,
            ]);
            return { clue: ph, answer: String(annualLoss), answerDisplay: `$${money(annualLoss)}`,
                worked: `$\\$${P} \\times ${r}\\% = \\$${money(annualLoss)}$` };
        }
        if (diff === 'Hard') {
            // Working backwards and searching, both reducing balance (Core, MA5-FIN-C-02).
            if (rng() < 0.5) {
                // Find the original value from the value after t years. P is chosen so the
                // value is exact to the cent for each rate / year pair.
                const [rr, tt] = rc(rng, [[10, 2], [20, 2], [10, 3], [20, 3]]);
                const P0 = tt === 2 ? ri(rng, 2, 30) * 100 : ri(rng, 2, 20) * 1000;
                const V0 = _money2(P0 * Math.pow(1 - rr / 100, tt));
                if (Math.abs(V0 * 100 - Math.round(V0 * 100)) > 1e-6) return null;
                const ph0 = rc(rng, [
                    `A machine depreciates at $${rr}\\%$ p.a. (reducing balance). After $${tt}$ years its value is $\\$${money(V0)}$. Find its *original* value.`,
                    `An asset loses $${rr}\\%$ of its value each year (reducing balance). Its value after $${tt}$ years is $\\$${money(V0)}$. What was its *original* price?`,
                    `Find the purchase price of a vehicle that depreciates at $${rr}\\%$ p.a. on a reducing-balance basis, if its value after $${tt}$ years is $\\$${money(V0)}$.`,
                    `A piece of equipment depreciates at $${rr}\\%$ p.a. (reducing balance). Its value after $${tt}$ years is $\\$${money(V0)}$. Calculate the price it was bought for.`,
                ]);
                return { clue: ph0, answer: String(P0), answerDisplay: `$${money(P0)}`,
                    worked: `$P = \\dfrac{V}{(1 - r)^n} = \\dfrac{${money(V0)}}{${1 - rr / 100}^{${tt}}} = \\$${money(P0)}$` };
            }
            // The first whole number of years after which the value is below a threshold X
            const rS = rc(rng, [10, 15, 20, 25]), P1 = ri(rng, 3, 25) * 1000;
            const vals = [];
            for (let n = 0; n <= 8; n++) vals.push(P1 * Math.pow(1 - rS / 100, n));
            // the threshold sits midway between the values after kS-1 and kS years, so the
            // first year below it is kS (both values are at least $40 apart)
            const kS = ri(rng, 2, 6);
            const X = Math.round((vals[kS - 1] + vals[kS]) / 2);
            const ph1 = rc(rng, [
                `A vehicle worth $\\$${P1}$ depreciates by $${rS}\\%$ p.a. (reducing balance). After how many *whole* years will its value first be less than $\\$${X}$?`,
                `A machine bought for $\\$${P1}$ loses $${rS}\\%$ of its value each year (reducing balance). Find the first whole number of years after which its value is below $\\$${X}$.`,
                `An item costing $\\$${P1}$ depreciates by $${rS}\\%$ each year on a reducing-balance basis. How many whole years pass before its value drops below $\\$${X}$?`,
            ]);
            const steps = vals.slice(1, kS + 1).map((v, i) => `V_{${i + 1}} = ${money(v)}`).join(',\\; ');
            return { clue: ph1, answer: String(kS), answerDisplay: `${kS} years`,
                worked: `$${steps}$; the first value below $\\$${X}$ is after ${kS} years` };
        }
        if (diff === 'Medium' && rng() < 0.5) {
            // Straight-line book value after t years: V = P − (P·r%)·t
            const annualLoss = P * r / 100, V = P - annualLoss * t;
            const ph = rc(rng, [
                `A vehicle worth $\\$${P}$ depreciates by $${r}\\%$ of its *original* value each year (straight-line). Find its value after $${t}$ year${t > 1 ? 's' : ''}.`,
                `Using straight-line depreciation at $${r}\\%$ p.a. of the original price, find the value of a $\\$${P}$ asset after $${t}$ year${t > 1 ? 's' : ''}.`,
            ]);
            return { clue: ph, answer: String(V), answerDisplay: `$${money(V)}`,
                worked: `$\\$${P} - ${t} \\times \\$${money(annualLoss)} = \\$${money(V)}$` };
        }
        // Reducing balance: V = P(1-r/100)^t
        const V = _money2(P * Math.pow(1 - r / 100, t));
        const ph = rc(rng, [
            `A machine worth $\\$${P}$ depreciates at $${r}\\%$ p.a. (reducing balance). Find its value after $${t}$ year${t > 1 ? 's' : ''}.`,
            `Using $V = P(1 - r)^n$, find the value of $\\$${P}$ after $${t}$ year${t > 1 ? 's' : ''} at $${r}\\%$ p.a. depreciation.`,
            `A piece of equipment costing $\\$${P}$ loses $${r}\\%$ of its value each year (reducing balance). What is its value after $${t}$ year${t > 1 ? 's' : ''}?`,
            `Find the resale value after $${t}$ year${t > 1 ? 's' : ''} of a $\\$${P}$ vehicle that depreciates at $${r}\\%$ p.a. on a reducing-balance basis.`,
        ]);
        return { clue: ph, answer: String(V), answerDisplay: `$${money(V)}`,
            worked: `$\\$${P} \\times (1 - ${r / 100})^{${t}} = \\$${money(V)}$` };
    }

    // compound-period: compounding more than once per year
    if (diff === 'Hard') {
        // Hard works with the compounding period itself: the rate per period, the
        // principal from a quarterly / monthly final amount, or the gain on yearly
        // compounding (Core, MA5-FIN-C-02).
        const kindH = rng();
        if (kindH < 0.25) {
            // rate per period: the annual rate divided by the periods per year
            const nH = rc(rng, [2, 4]);
            const rH = nH === 2 ? rc(rng, [4, 6, 8, 10, 12]) : rc(rng, [4, 8, 12, 16, 20]);
            const per = nH === 2 ? 'half-yearly' : 'quarterly';
            const phRP = rc(rng, [
                `An investment earns $${rH}\\%$ p.a., compounded ${per}. What is the interest rate *per compounding period*? Give your answer as a percentage.`,
                `Interest of $${rH}\\%$ per year is compounded ${per}. Find the rate charged in each compounding period, as a percentage.`,
            ]);
            return { clue: phRP, answer: String(rH / nH), answerDisplay: `${rH / nH}%`,
                worked: `$\\frac{${rH}}{${nH}} = ${rH / nH}\\%$ per period` };
        }
        if (kindH < 0.6) {
            // the principal from the final amount (the factor is applied with the period count)
            const nH = rc(rng, [4, 12]), rH = rc(rng, [4, 8, 12]), tH = rc(rng, [1, 2]);
            const factor = Math.pow(1 + rH / (100 * nH), nH * tH);
            const PH = ri(rng, 2, 20) * 500;
            const AH = round(PH * factor, 2);
            const perH = nH === 4 ? 'quarterly' : 'monthly';
            const phPH = rc(rng, [
                `An investment earns $${rH}\\%$ p.a., compounded ${perH}. After $${tH}$ year${tH > 1 ? 's' : ''} its total value is $\\$${money(AH)}$. Find the original *principal*, to the nearest cent.`,
                `$\\$${money(AH)}$ is the total value after $${tH}$ year${tH > 1 ? 's' : ''} of an investment earning $${rH}\\%$ p.a. compounded ${perH}. Calculate the *principal*, to the nearest cent.`,
            ]);
            const PHans = round(AH / factor, 2);
            return { clue: phPH, answer: money(PHans), answerDisplay: `$${money(PHans)}`,
                worked: `$${nH * tH}$ periods: $P = \\dfrac{${money(AH)}}{\\left(1 + \\frac{${rH}}{${100 * nH}}\\right)^{${nH * tH}}} = \\$${money(PHans)}$` };
        }
        // the extra amount from compounding nH times a year instead of yearly
        const nH = rc(rng, [2, 4, 12]), rH = rc(rng, [6, 8, 10, 12]), tH = ri(rng, 1, 3);
        const PH = ri(rng, 2, 20) * 1000;
        const perH = nH === 2 ? 'half-yearly' : nH === 4 ? 'quarterly' : 'monthly';
        const yearly = PH * Math.pow(1 + rH / 100, tH);
        const periodic = PH * Math.pow(1 + rH / (100 * nH), nH * tH);
        const gapH = round(periodic - yearly, 2);
        const phG = rc(rng, [
            `$\\$${PH}$ is invested at $${rH}\\%$ p.a. for $${tH}$ year${tH > 1 ? 's' : ''}. How much more is it worth if the interest is compounded ${perH} rather than yearly? Give your answer to the nearest cent.`,
            `Compare $\\$${PH}$ invested for $${tH}$ year${tH > 1 ? 's' : ''} at $${rH}\\%$ p.a. compounded yearly with the same investment compounded ${perH}. What is the difference in the final values, to the nearest cent?`,
        ]);
        return { clue: phG, answer: money(gapH), answerDisplay: `$${money(gapH)}`,
            worked: `Yearly: $${PH}(1 + ${rH / 100})^{${tH}}$; ${perH}: $${PH}\\left(1 + \\frac{${rH}}{${100 * nH}}\\right)^{${nH * tH}}$; difference $= \\$${money(gapH)}$` };
    }
    const [P2Lo, P2Hi, nPerPool, t2Hi] =
        diff === 'Easy'   ? [1, 5,  [2, 4],     1] :
                            [2, 10, [2, 4, 12], 2];
    const P2 = ri(rng, P2Lo, P2Hi) * 1000;
    const rAnnual = rc(rng, [4, 5, 6, 8, 10, 12]);
    const nPer = rc(rng, nPerPool);
    const periodLabel = nPer === 2 ? 'half-yearly' : nPer === 4 ? 'quarterly' : 'monthly';
    const t2 = ri(rng, 1, t2Hi);
    const A = _money2(P2 * Math.pow(1 + rAnnual / 100 / nPer, nPer * t2));
    const ph = rc(rng, [
        `$\\$${P2}$ is invested at $${rAnnual}\\%$ p.a. compounded ${periodLabel} for $${t2}$ year${t2 > 1 ? 's' : ''}. Find the total amount.`,
        `Find the future value of $\\$${P2}$ compounded ${periodLabel} at $${rAnnual}\\%$ p.a. over $${t2}$ year${t2 > 1 ? 's' : ''}.`,
        `What is the future value of $\\$${P2}$ invested at $${rAnnual}\\%$ p.a., compounded ${periodLabel} over $${t2}$ year${t2 > 1 ? 's' : ''}?`,
        `A $\\$${P2}$ investment earns $${rAnnual}\\%$ p.a. compounded ${periodLabel}. Calculate its total value after $${t2}$ year${t2 > 1 ? 's' : ''}.`,
    ]);
    return { clue: ph, answer: String(A), answerDisplay: `$${money(A)}`,
        worked: `$\\$${P2} \\times \\left(1 + \\frac{${rAnnual}}{${100 * nPer}}\\right)^{${nPer * t2}} = \\$${money(A)}$` };
}

// ---- Trigonometry (Stage 5 new topic) -----------------------
const TRIG_TRIPLES = [
    { a: 3, b: 4, c: 5 }, { a: 5, b: 12, c: 13 }, { a: 6, b: 8, c: 10 },
    { a: 8, b: 15, c: 17 }, { a: 9, b: 12, c: 15 }, { a: 7, b: 24, c: 25 },
    { a: 9, b: 40, c: 41 }, { a: 12, b: 35, c: 37 }, { a: 15, b: 20, c: 25 },
];

// ---- Exact trigonometric values -----------------------------------------
// Exact arithmetic over {1, √2, √3, √6} with rational coefficients, so
// expressions such as sin 45° × cos 30° + tan 60° simplify exactly.
const _qn = (n, d = 1) => { const g = gcd(Math.abs(n), Math.abs(d)) || 1; const sg = d < 0 ? -1 : 1; return [sg * n / g, Math.abs(d) / g]; };
const _qadd = (p, q) => _qn(p[0] * q[1] + q[0] * p[1], p[1] * q[1]);
const _qmul = (p, q) => _qn(p[0] * q[0], p[1] * q[1]);
const _EV_BASES = [1, 2, 3, 6];
function _ev(map) {
    const r = {};
    for (const k of _EV_BASES) r[k] = map[k] || [0, 1];
    return r;
}
const _evAdd = (u, v) => { const r = _ev({}); for (const k of _EV_BASES) r[k] = _qadd(u[k], v[k]); return r; };
const _evScale = (u, n) => { const r = _ev({}); for (const k of _EV_BASES) r[k] = _qmul(u[k], [n, 1]); return r; };
function _evMul(u, v) {
    const r = _ev({});
    for (const a of _EV_BASES) for (const b of _EV_BASES) {
        if (u[a][0] === 0 || v[b][0] === 0) continue;
        const { k, rad } = _surd(a * b);
        r[rad] = _qadd(r[rad], _qmul(_qmul(u[a], v[b]), [k, 1]));
    }
    return r;
}
// divide by a single-term value r√n:  1 / (r√n) = √n / (r·n)
function _evDiv(u, v) {
    const n = _EV_BASES.find(k => v[k][0] !== 0);
    const inv = _ev({ [n]: _qn(v[n][1], v[n][0] * n) });
    return _evMul(u, inv);
}
const _evNum = (u) => _EV_BASES.reduce((s, k) => s + u[k][0] / u[k][1] * Math.sqrt(k), 0);
function _evFmt(u, tex) {
    const bases = _EV_BASES.filter(k => u[k][0] !== 0);
    if (!bases.length) return '0';
    let D = 1;
    for (const k of bases) D = lcm(D, u[k][1]);
    const rt = (k, n) => {
        const m = Math.abs(n);
        if (k === 1) return String(m);
        const r = tex ? `\\sqrt{${k}}` : `√${k}`;
        return m === 1 ? r : `${m}${r}`;
    };
    let num = '';
    bases.forEach((k, i) => {
        const n = u[k][0] * (D / u[k][1]);
        num += i === 0 ? `${n < 0 ? '-' : ''}${rt(k, n)}` : ` ${n < 0 ? '-' : '+'} ${rt(k, n)}`;
    });
    if (D === 1) return num;
    if (bases.length === 1) {
        const k = bases[0], n = u[k][0] * (D / u[k][1]);
        return tex ? `${n < 0 ? '-' : ''}\\frac{${rt(k, n)}}{${D}}` : `${n < 0 ? '-' : ''}${rt(k, n)}/${D}`;
    }
    return tex ? `\\frac{${num}}{${D}}` : `(${num})/${D}`.replace(/\s/g, '');
}
// sin / cos / tan of 30°, 45°, 60° (and their obtuse partners by reflection)
const _EX_ACUTE = {
    sin: { 30: _ev({ 1: [1, 2] }), 45: _ev({ 2: [1, 2] }), 60: _ev({ 3: [1, 2] }) },
    cos: { 30: _ev({ 3: [1, 2] }), 45: _ev({ 2: [1, 2] }), 60: _ev({ 1: [1, 2] }) },
    tan: { 30: _ev({ 3: [1, 3] }), 45: _ev({ 1: [1, 1] }), 60: _ev({ 3: [1, 1] }) },
};
function _exactTrig(f, ang) {
    if (ang <= 90) return _EX_ACUTE[f][ang];
    const base = _EX_ACUTE[f][180 - ang];
    return f === 'sin' ? base : _evScale(base, -1);
}
// How a recalled ratio is usually written when it is the *given* in an equation
const _EX_RATIO_TEX = {
    sin: { 30: '\\frac{1}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{\\sqrt{3}}{2}' },
    cos: { 30: '\\frac{\\sqrt{3}}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{1}{2}' },
    tan: { 30: '\\frac{1}{\\sqrt{3}}', 45: '1', 60: '\\sqrt{3}' },
};
// k·f(θ) = ±rhs forms for "rearrange first" equations
const _EX_REARR = {
    sin: { 30: ['2', '1'], 45: ['\\sqrt{2}', '1'], 60: ['2', '\\sqrt{3}'] },
    cos: { 30: ['2', '\\sqrt{3}'], 45: ['\\sqrt{2}', '1'], 60: ['2', '1'] },
    tan: { 30: ['\\sqrt{3}', '1'], 45: ['', '1'], 60: ['', '\\sqrt{3}'] },
};
// All solutions in [0°, 360°] of f θ = ±ratio with acute reference angle alpha
function _trigSolutions(f, neg, alpha) {
    const q = {
        sin: neg ? [180 + alpha, 360 - alpha] : [alpha, 180 - alpha],
        cos: neg ? [180 - alpha, 180 + alpha] : [alpha, 360 - alpha],
        tan: neg ? [180 - alpha, 360 - alpha] : [alpha, 180 + alpha],
    };
    return q[f].slice().sort((a, b) => a - b);
}
const _toRad = (d) => d * Math.PI / 180;
const _toDeg = (r) => r * 180 / Math.PI;

// ============================================================
// UNIT CIRCLE & TRIG GRAPHS (Stage 5 Path, MA5-TRG-P-02)
//   Easy   — coordinates on the unit circle, or the sign of a ratio in a quadrant
//   Medium — features of y = a sin x + c and y = a cos x + c for 0° ≤ x ≤ 360°
//   Hard   — the x-values where a sine or cosine graph meets a horizontal line
// ============================================================
function _trigQuadrant(th) { return th < 90 ? 1 : th < 180 ? 2 : th < 270 ? 3 : 4; }

function _genTrigGraphs(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // The point on the unit circle at 0°, 90°, 180°, 270°, 360° is (cos θ, sin θ)
            const th = rc(rng, [0, 90, 180, 270, 360]);
            const axis = rc(rng, ['x', 'y']);
            const rad = th * Math.PI / 180;
            const val = Math.round(axis === 'x' ? Math.cos(rad) : Math.sin(rad)) || 0;
            return {
                clue: rc(rng, [
                    `A point $P$ lies on the unit circle at angle $${th}$° measured anticlockwise from the positive $x$-axis. Find the $${axis}$-coordinate of $P$.`,
                    `The unit circle has centre $O$. Point $P$ is at $${th}$° anticlockwise from the positive $x$-axis. What is the $${axis}$-coordinate of $P$?`,
                ]),
                answer: String(val),
                answerDisplay: `$${val}$`,
                worked: `$P = (\\cos ${th}°, \\sin ${th}°)$, so the ${axis}-coordinate is ${val}.`,
            };
        }
        // Sign of a trig ratio from the quadrant (θ is never a multiple of 90°)
        const th = ri(rng, 91, 359);
        if (th % 90 === 0) return _genTrigGraphs(rng, diff);
        const f = rc(rng, ['sin', 'cos', 'tan']);
        const rad = th * Math.PI / 180;
        const v = f === 'sin' ? Math.sin(rad) : f === 'cos' ? Math.cos(rad) : Math.tan(rad);
        const sgn = v > 0 ? 'positive' : 'negative';
        return {
            clue: rc(rng, [
                `State whether $\\${f} ${th}$° is positive or negative.`,
                `Is $\\${f} ${th}$° positive or negative?`,
            ]),
            answer: sgn,
            answerDisplay: sgn.charAt(0).toUpperCase() + sgn.slice(1),
            noWorking: true,
            worked: `${th}° lies in quadrant ${_trigQuadrant(th)}, where $\\${f}$ is ${sgn}.`,
        };
    }

    if (diff === 'Medium') {
        const f = rc(rng, ['sin', 'cos']);
        const a = ri(rng, 2, 6), c = ri(rng, -4, 4);
        const fn = `$y = ${a}\\${f} x${_algTerm(c)}$`;
        const ff = `$y = \\${f} x$`;
        const fam = rc(rng, ['max', 'min', 'xmax', 'xmin', 'xint', 'amp']);
        const dom = '$0° \\le x \\le 360°$';
        if (fam === 'max') {
            return {
                clue: rc(rng, [`Find the maximum value of ${fn} for ${dom}.`, `State the greatest value of ${fn} for ${dom}.`]),
                answer: String(a + c), answerDisplay: `${a + c}`,
                worked: `The largest value of $\\${f} x$ is $1$, so the largest $y$ is $${a} \\times 1 ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${a + c}$.`,
            };
        }
        if (fam === 'min') {
            return {
                clue: rc(rng, [`Find the minimum value of ${fn} for ${dom}.`, `State the least value of ${fn} for ${dom}.`]),
                answer: String(c - a), answerDisplay: `${c - a}`,
                worked: `The smallest value of $\\${f} x$ is $-1$, so the smallest $y$ is $${a} \\times (-1) ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${c - a}$.`,
            };
        }
        if (fam === 'xmax' || fam === 'xmin') {
            const hi = fam === 'xmax';
            const ans = f === 'sin' ? (hi ? 90 : 270) : (hi ? 0 : 180);
            return {
                clue: rc(rng, [
                    `For ${dom}, find the smallest value of $x$ at which ${fn} reaches its ${hi ? 'maximum' : 'minimum'} value.`,
                    `On ${dom}, at what value of $x$ does ${fn} first reach its ${hi ? 'greatest' : 'least'} value?`,
                ]),
                answer: String(ans), answerDisplay: `$${ans}$°`,
                worked: `$\\${f} x$ is ${hi ? 'largest' : 'smallest'} at $x = ${ans}°$ in this range.`,
            };
        }
        if (fam === 'xint') {
            const n = f === 'sin' ? 3 : 2;
            return {
                clue: rc(rng, [
                    `How many $x$-intercepts does ${ff} have for ${dom}?`,
                    `Count the points where ${ff} crosses the $x$-axis for ${dom}.`,
                ]),
                answer: String(n), answerDisplay: `${n}`,
                worked: f === 'sin' ? `Sine is zero at $0°$, $180°$ and $360°$, so there are ${n} intercepts.` : `Cosine is zero at $90°$ and $270°$, so there are ${n} intercepts.`,
            };
        }
        return {
            clue: rc(rng, [`State the amplitude of ${fn}.`, `What is the amplitude of ${fn}?`]),
            answer: String(a), answerDisplay: `${a}`,
            worked: `The amplitude of $a\\${f} x + c$ is $|a| = ${a}$; the shift $c$ does not change it.`,
        };
    }

    // Hard: solve f(x) = k on the graph for 0° ≤ x ≤ 360° (two solutions)
    const f = rc(rng, ['sin', 'cos']);
    const neg = rng() < 0.5;
    let rhs, sols, alphaTxt;
    if (rng() < 0.4) {
        const alpha = rc(rng, [30, 45, 60]);
        sols = _trigSolutions(f, neg, alpha);
        rhs = `${neg ? '-' : ''}${_EX_RATIO_TEX[f][alpha]}`;
        alphaTxt = `${alpha}`;
    } else {
        const v = ri(rng, 10, 95) / 100;
        const alpha = _toDeg(f === 'sin' ? Math.asin(v) : Math.acos(v));
        if (Math.abs(alpha - Math.floor(alpha) - 0.5) < 0.05) return _genTrigGraphs(rng, diff);
        sols = _trigSolutions(f, neg, alpha).map(x => Math.round(x));
        rhs = `${neg ? '-' : ''}${v}`;
        alphaTxt = `${round(alpha, 1)}`;
    }
    return {
        clue: rc(rng, [
            `The graph of $y = \\${f} x$ for $0° \\le x \\le 360°$ meets the line $y = ${rhs}$ at two points. Find the $x$-coordinate of each point, smaller first, to the nearest degree.`,
            `Solve $\\${f} x = ${rhs}$ for $0° \\le x \\le 360°$, giving both answers to the nearest degree.`,
        ]),
        answer: sols.join(','),
        answerDisplay: `$x = ${sols.join('°, ')}°$`,
        worked: `The reference angle is $${alphaTxt}°$. Using symmetry of the ${f} graph, $x = ${sols.join('°$ and $x = ')}°$.`,
    };
}

function genTrigonometry(rng, diff, allowedOps) {
    const OPS = ['find-side', 'find-angle', 'applications', 'sine-rule', 'cosine-rule',
                 'area-rule', 'exact-values', 'trig-equations', 'trig-3d', 'obtuse-angles', 'bearings',
                 'trig-graphs'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'trig-graphs') return _genTrigGraphs(rng, diff);

    // ---- Sine rule (MA5-TRG-C-02) ----
    //   Easy   — two angles and a side: find a side
    //   Medium — two sides and a non-included angle (opposite the longer side): find an angle
    //   Hard   — the ambiguous case (two possible angles), or a side after finding the third angle
    if (op === 'sine-rule') {
        if (diff === 'Medium') {
            const A = ri(rng, 30, 100), a = ri(rng, 9, 20), b = ri(rng, 5, a - 2);
            const B = _toDeg(Math.asin(b * Math.sin(_toRad(A)) / a));   // b < a: B is acute and unique
            if (_nearTie(B, 1)) return genTrigonometry(rng, diff, allowedOps);
            const B1 = round(B, 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Use the *sine rule* to find $\\angle B$ (to 1 d.p.).`,
                `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Use the *sine rule* to find $\\angle B$ (to 1 d.p.).`,
                `Using the sine rule, find $\\angle B$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°.`,
                `In triangle ABC, $\\angle A = ${A}$°, $a = ${a}$ cm and $b = ${b}$ cm. Use the *sine rule* to find $\\angle B$ (to 1 d.p.).`,
                `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Apply the *sine rule* and find $\\angle B$ (to 1 d.p.).`,
                `Two sides of a triangle are $a = ${a}$ cm and $b = ${b}$ cm, with $\\angle A = ${A}$°. Use the sine rule to find $\\angle B$ (to 1 d.p.).`,
            ]);
            return { clue: ph,
                answer: String(B1), answerDisplay: `${B1}°`,
                worked: `$\\sin B = \\frac{${b}\\sin ${A}°}{${a}} \\Rightarrow B = ${B1}°$`,
                diagram: { type: 'general-triangle', sides: { a, b }, angles: { A } } };
        }
        if (diff === 'Hard') {
            if (rng() < 0.6) {
                // ambiguous case: A acute, a < b, b·sin A < a
                for (let t = 0; t < 40; t++) {
                    const A = ri(rng, 25, 50), a = ri(rng, 7, 14), b = ri(rng, a + 1, a + 8);
                    const sinB = b * Math.sin(_toRad(A)) / a;
                    if (sinB >= 0.97) continue;
                    const B1 = _toDeg(Math.asin(sinB)), B2 = 180 - B1;
                    if (_nearTie(B1, 1) || A + B2 >= 180) continue;
                    const r1 = round(B1, 1), r2 = round(B2, 1);
                    const ph = rc(rng, [
                        `In triangle ABC, $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Find the *two possible* sizes of $\\angle B$ (to 1 d.p.).`,
                        `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. There are *two possible* sizes for $\\angle B$: find both (to 1 d.p.).`,
                        `Using the sine rule, find the *two possible* sizes of $\\angle B$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°.`,
                    ]);
                    return { clue: ph,
                        answer: `${r1},${r2}`, answerDisplay: `$\\angle B = ${r1}°$ or $\\angle B = ${r2}°$`,
                        worked: `$\\sin B = \\frac{${b}\\sin ${A}°}{${a}}$ gives $B = ${r1}°$ or $B = 180° - ${r1}° = ${r2}°$ (both fit, since $${A}° + ${r2}° < 180°$).`,
                        diagram: { type: 'general-triangle', sides: { a, b }, angles: { A } } };
                }
            }
            // two angles given: find the third, then use the sine rule
            const B = ri(rng, 30, 80), C = ri(rng, 30, 80), a = ri(rng, 6, 20);
            const A3 = 180 - B - C;
            if (A3 < 20) return genTrigonometry(rng, diff, allowedOps);
            const b = round(a * Math.sin(_toRad(B)) / Math.sin(_toRad(A3)), 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $\\angle B = ${B}$° and $\\angle C = ${C}$°. Find side $b$ (to 1 d.p.).`,
                `Triangle ABC has $a = ${a}$ cm, $\\angle B = ${B}$° and $\\angle C = ${C}$°. Use the *sine rule* to find side $b$ (to 1 d.p.).`,
                `Using the sine rule, find side $b$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $\\angle B = ${B}$° and $\\angle C = ${C}$°.`,
                `A triangle has $\\angle B = ${B}$°, $\\angle C = ${C}$° and side $a = ${a}$ cm opposite $\\angle A$. Find side $b$ (to 1 d.p.).`,
            ]);
            return { clue: ph,
                answer: String(b), answerDisplay: `${b} cm`,
                worked: `$\\angle A = 180° - ${B}° - ${C}° = ${A3}°$, so $b = \\frac{${a}\\sin ${B}°}{\\sin ${A3}°} = ${b}$ cm`,
                diagram: { type: 'general-triangle', sides: { a }, angles: { B, C }, missing: 'b' } };
        }
        const A = rc(rng, [30, 40, 45, 50, 60, 70]);
        const B = rc(rng, [35, 40, 50, 55, 65, 75].filter(x => x + A < 170));
        const a = ri(rng, 6, 20);
        const b = round(a * Math.sin(B * Math.PI / 180) / Math.sin(A * Math.PI / 180), 1);
        const ph = rc(rng, [
            `In a triangle, $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Use the *sine rule* to find side $b$ (to 1 d.p.).`,
            `Triangle ABC has $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Using the *sine rule*, find side $b$ (to 1 d.p.).`,
            `Using the sine rule, find side $b$ (to 1 d.p.) in a triangle where $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°.`,
            `A triangle has $\\angle A = ${A}$° and $\\angle B = ${B}$°, with side $a = ${a}$ cm opposite $\\angle A$. Find side $b$ (to 1 d.p.) by the *sine rule*.`,
            `Triangle ABC has $\\angle A = ${A}$°, $\\angle B = ${B}$° and $a = ${a}$ cm. Use the *sine rule* to find side $b$ (to 1 d.p.).`,
            `Two angles of a triangle are $\\angle A = ${A}$° and $\\angle B = ${B}$°. The side opposite $\\angle A$ is $a = ${a}$ cm. Using the sine rule, find side $b$ (to 1 d.p.).`,
            `Using the sine rule, find side $b$ (to 1 d.p.) when $a = ${a}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°.`,
        ]);
        return { clue: ph,
            answer: String(b), answerDisplay: `${b} cm`,
            worked: `$b = \\frac{${a}\\sin ${B}°}{\\sin ${A}°} = ${b}$ cm`,
            diagram: { type: 'general-triangle', sides: { a }, angles: { A, B }, missing: 'b' } };
    }

    // ---- Cosine rule ----
    //   Easy   — two sides and the included acute angle: find the third side
    //   Medium — the same with any included angle, or the largest angle from three sides
    //   Hard   — any named angle from three sides, or side then angle (cosine then sine rule)
    if (op === 'cosine-rule') {
        const sasSide = (Cs) => {
            const a = ri(rng, diff === 'Easy' ? 5 : 6, diff === 'Easy' ? 12 : 16);
            const b = ri(rng, diff === 'Easy' ? 5 : 6, diff === 'Easy' ? 12 : 16);
            const C = rc(rng, Cs);
            const c = round(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C * Math.PI / 180)), 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and the included angle $C = ${C}$°. Use the *cosine rule* to find side $c$ (to 1 d.p.).`,
                `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $C = ${C}$°, where $C$ is the included angle. Use the *cosine rule* to find side $c$ (to 1 d.p.).`,
                `Two sides of a triangle are $a = ${a}$ cm and $b = ${b}$ cm, enclosing an angle $C = ${C}$°. Use the *cosine rule* to find side $c$ (to 1 d.p.).`,
                `Using the cosine rule, find side $c$ (to 1 d.p.) in a triangle with $a = ${a}$ cm, $b = ${b}$ cm and included angle $C = ${C}$°.`,
                `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle C = ${C}$° (the included angle). Use the cosine rule to find side $c$ (to 1 d.p.).`,
                `Sides $a = ${a}$ cm and $b = ${b}$ cm meet at an angle of $\\angle C = ${C}$°. Apply the cosine rule to find side $c$ (to 1 d.p.).`,
                `The included angle between sides $a = ${a}$ cm and $b = ${b}$ cm is $\\angle C = ${C}$°. Use the cosine rule: find side $c$ (to 1 d.p.).`,
            ]);
            return { clue: ph,
                answer: String(c), answerDisplay: `${c} cm`,
                worked: `$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${C}° \\Rightarrow c = ${c}$ cm`,
                diagram: { type: 'general-triangle', sides: { a, b }, angles: { C }, missing: 'c' } };
        };
        if (diff === 'Easy') return sasSide([35, 40, 50, 55, 60, 70, 75]);
        if (diff === 'Medium' && rng() < 0.6) return sasSide([40, 55, 70, 95, 110, 120, 125]);
        if (diff === 'Medium') {
            // find the largest angle from 3 sides (opposite the longest side)
            let x = ri(rng, 5, 9), y = ri(rng, 9, 12), z = ri(rng, 12, 16);
            if (x + y <= z) z = x + y - 1;
            const cosZ = (x * x + y * y - z * z) / (2 * x * y);
            const Z = round(Math.acos(cosZ) * 180 / Math.PI, 0);
            const ph = rc(rng, [
                `A triangle has sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Use the *cosine rule* to find the *largest* angle (to the nearest degree).`,
                `A triangle has sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Calculate the *largest* angle, to the nearest degree.`,
                `A triangle has sides $${x}$ cm, $${y}$ cm and $${z}$ cm. Using the cosine rule, find the size of its *largest* angle (to the nearest degree).`,
            ]);
            return { clue: ph,
                answer: String(Z), answerDisplay: `${Z}°`,
                worked: `$\\cos\\theta = \\frac{${x}^2 + ${y}^2 - ${z}^2}{2(${x})(${y})} \\Rightarrow \\theta = ${Z}°$` };
        }
        // Hard
        if (rng() < 0.6) {
            for (let t = 0; t < 40; t++) {
                const a = ri(rng, 5, 18), b = ri(rng, 5, 18), c = ri(rng, 5, 18);
                if (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1) continue;
                const want = rc(rng, ['A', 'B', 'C']);
                const [p, q, r] = want === 'A' ? [b, c, a] : want === 'B' ? [a, c, b] : [a, b, c];
                const cosX = (p * p + q * q - r * r) / (2 * p * q);
                if (Math.abs(cosX) > 0.95) continue;
                const X = _toDeg(Math.acos(cosX));
                if (_nearTie(X, 1)) continue;
                const X1 = round(X, 1);
                const cl3 = rc(rng, [
                    `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Use the *cosine rule* to find $\\angle ${want}$ (to 1 d.p.).`,
                    `Using the cosine rule, find $\\angle ${want}$ (to 1 d.p.) in a triangle with $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm.`,
                ]);
                return { clue: cl3,
                    answer: String(X1), answerDisplay: `${X1}°`,
                    worked: `$\\cos ${want} = \\frac{${p}^2 + ${q}^2 - ${r}^2}{2(${p})(${q})} \\Rightarrow ${want} = ${X1}°$`,
                    diagram: { type: 'general-triangle', sides: { a, b, c }, angles: {} } };
            }
        }
        // two steps: cosine rule for the third side, then the sine rule for the smaller angle
        for (let t = 0; t < 40; t++) {
            const a = ri(rng, 6, 16), b = ri(rng, 6, 16), C = rc(rng, [40, 55, 70, 100, 110, 120]);
            if (a === b) continue;
            const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(_toRad(C)));
            const small = a < b ? 'A' : 'B', sSide = Math.min(a, b);
            const X = _toDeg(Math.asin(sSide * Math.sin(_toRad(C)) / c));
            if (_nearTie(X, 1)) continue;
            const X1 = round(X, 1);
            const cl2 = rc(rng, [
                `In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and the included angle $C = ${C}$°. Find $\\angle ${small}$ (to 1 d.p.) by first finding side $c$.`,
                `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $C = ${C}$° (the included angle). Find $\\angle ${small}$ (to 1 d.p.) by first finding side $c$.`,
            ]);
            return { clue: cl2,
                answer: String(X1), answerDisplay: `${X1}°`,
                worked: `$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${C}° \\Rightarrow c = ${round(c, 2)}$ cm, then $\\sin ${small} = \\frac{${sSide}\\sin ${C}°}{c} \\Rightarrow ${small} = ${X1}°$`,
                diagram: { type: 'general-triangle', sides: { a, b }, angles: { C } } };
        }
        return sasSide([100, 110, 120]);
    }

    // ---- Area rule: A = ½·a·b·sin C ----
    //   Easy   — acute included angle
    //   Medium — any included angle (including obtuse)
    //   Hard   — find the acute angle from the area, or the area from three sides
    if (op === 'area-rule') {
        if (diff === 'Hard') {
            if (rng() < 0.5) {
                const a = ri(rng, 8, 20), b = ri(rng, 8, 20), C = ri(rng, 20, 80);
                const area = round(0.5 * a * b * Math.sin(_toRad(C)), 1);
                const X = _toDeg(Math.asin(2 * area / (a * b)));
                if (2 * area / (a * b) > 0.98 || _nearTie(X, 1)) return genTrigonometry(rng, diff, allowedOps);
                const X1 = round(X, 1);
                const ph = rc(rng, [
                    `A triangle has an area of $${area}$ cm². Two of its sides, $${a}$ cm and $${b}$ cm, enclose an *acute* angle $C$. Find $C$ (to 1 d.p.).`,
                    `A triangle has an area of $${area}$ cm². Its sides, $${a}$ cm and $${b}$ cm, enclose an *acute* angle $C$. Find $C$ (to 1 d.p.).`,
                    `A triangle with an area of $${area}$ cm² has sides, $${a}$ cm and $${b}$ cm, which enclose an *acute* angle $C$. Calculate $C$ (to 1 d.p.).`,
                    `A triangle has an area of $${area}$ cm². The sides, $${a}$ cm and $${b}$ cm, enclose an *acute* angle $C$. Calculate $C$ (to 1 d.p.).`,
                ]);
                return { clue: ph,
                    answer: String(X1), answerDisplay: `${X1}°`,
                    worked: `$${area} = \\tfrac{1}{2}(${a})(${b})\\sin C \\Rightarrow \\sin C = \\frac{${2 * area}}{${a * b}} \\Rightarrow C = ${X1}°$`,
                    diagram: { type: 'general-triangle', sides: { a, b }, angles: {} } };
            }
            for (let t = 0; t < 40; t++) {
                const a = ri(rng, 6, 16), b = ri(rng, 6, 16), c = ri(rng, 6, 16);
                if (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1) continue;
                const cosC = (a * a + b * b - c * c) / (2 * a * b);
                if (Math.abs(cosC) > 0.9) continue;
                const C = _toDeg(Math.acos(cosC));
                const area = round(0.5 * a * b * Math.sin(_toRad(C)), 1);
                const ph = rc(rng, [
                    `A triangle has sides $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Use the cosine rule to find $\\angle C$, then find the area of the triangle (to 1 d.p.).`,
                    `Triangle ABC has $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Find its area (to 1 d.p.), using the cosine rule to find $\\angle C$ first.`,
                    `A triangle has side lengths $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Calculate its area (to 1 d.p.).`,
                ]);
                return { clue: ph,
                    answer: String(area), answerDisplay: `${area} cm²`,
                    worked: `$\\cos C = \\frac{${a}^2 + ${b}^2 - ${c}^2}{2(${a})(${b})} \\Rightarrow C = ${round(C, 1)}°$, so $A = \\tfrac{1}{2}(${a})(${b})\\sin C = ${area}$ cm²`,
                    diagram: { type: 'general-triangle', sides: { a, b, c }, angles: {} } };
            }
        }
        const a = ri(rng, 6, 18), b = ri(rng, 6, 18);
        const C = rc(rng, diff === 'Easy' ? [30, 40, 48, 55, 70] : diff === 'Medium' ? [100, 110, 120, 135, 55, 70] : [100, 110, 120, 135]);
        const area = round(0.5 * a * b * Math.sin(C * Math.PI / 180), 1);
        const ph = rc(rng, [
            `Find the area of a triangle with sides $${a}$ cm and $${b}$ cm and an included angle of $${C}$° (to 1 d.p.).`,
            `A triangle has sides $${a}$ cm and $${b}$ cm with an included angle of $${C}$°. Find its area (to 1 d.p.).`,
            `Calculate the area of a triangle in which the sides $${a}$ cm and $${b}$ cm enclose an included angle of $${C}$° (to 1 d.p.).`,
            `Find the area (to 1 d.p.) of a triangle with sides $${a}$ cm and $${b}$ cm and an included angle of $${C}$°.`,
            `Calculate the area (to 1 d.p.) of a triangle whose sides $${a}$ cm and $${b}$ cm enclose an included angle of $${C}$°.`,
            `A triangle has sides $${a}$ cm and $${b}$ cm, with an included angle of $${C}$°. Determine its area, correct to 1 d.p.`,
            `What is the area (to 1 d.p.) of a triangle with sides $${a}$ cm and $${b}$ cm and an included angle of $${C}$°?`,
            `A triangle with sides $${a}$ cm and $${b}$ cm encloses an included angle of $${C}$°. Calculate the area of the triangle (to 1 d.p.).`,
        ]);
        return { clue: ph,
            answer: String(area), answerDisplay: `${area} cm²`,
            worked: `$A = \\tfrac{1}{2}(${a})(${b})\\sin ${C}° = ${area}$ cm²`,
            diagram: { type: 'general-triangle', sides: { a, b }, angles: { C } } };
    }

    // ---- Exact trig values (30°, 45°, 60° and their obtuse partners) ----
    //   Easy   — recall sin, cos or tan of 30°, 45° or 60°
    //   Medium — evaluate sums / differences such as sin 30° + cos 60°
    //   Hard   — products, squares, quotients (rationalise), obtuse angles, or find θ
    if (op === 'exact-values') {
        const FN = ['sin', 'cos', 'tan'];
        const ACUTE = [30, 45, 60];
        const t = (c, f, ang, sq) => `${c > 1 ? c : ''}\\${f}${sq ? '^2' : ''} ${ang}°`;
        const done = (exprTex, v, intro) => ({
            clue: `${intro} $${exprTex}$.`,
            answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
            worked: `$${exprTex} = ${_evFmt(v, true)}$`,
        });
        if (diff === 'Easy') {
            // Acute angles only: a coefficient of 1 to 4 on the exact ratio of 30°, 45° or 60°
            // gives 9 x 4 = 36 expressions in six wordings. Finding an angle from its ratio is
            // Hard only (it was the Easy inverse, which repeated the Hard question).
            const f = rc(rng, FN), ang = rc(rng, ACUTE), c = rc(rng, [1, 2, 3, 4]);
            const v = _evScale(_exactTrig(f, ang), c);
            const ph = rc(rng, [
                `Write the *exact value* of $${t(c, f, ang)}$.`,
                `State the *exact value* of $${t(c, f, ang)}$.`,
                `Find the *exact value* of $${t(c, f, ang)}$.`,
                `Give the *exact value* of $${t(c, f, ang)}$.`,
                `Determine the *exact value* of $${t(c, f, ang)}$.`,
                `Evaluate $${t(c, f, ang)}$ exactly.`,
            ]);
            return { clue: ph,
                answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
                worked: `$${t(c, f, ang)} = ${_evFmt(v, true)}$ (from the 30°–60°–90° and 45°–45°–90° triangles).` };
        }
        if (diff === 'Medium') {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const c1 = rc(rng, [1, 1, 2, 3]), c2 = rc(rng, [1, 1, 2, 3]);
            const minus = rng() < 0.5;
            if (f1 === f2 && a1 === a2) return genTrigonometry(rng, diff, allowedOps);
            const v = _evAdd(_evScale(_exactTrig(f1, a1), c1), _evScale(_exactTrig(f2, a2), minus ? -c2 : c2));
            return done(`${t(c1, f1, a1)} ${minus ? '-' : '+'} ${t(c2, f2, a2)}`, v, 'Find the *exact value* of');
        }
        const w = rng();
        if (w < 0.15) {
            const f = rc(rng, FN), ang = rc(rng, [120, 135, 150]);
            const v = _exactTrig(f, ang);
            return { clue: `Write the *exact value* of $\\${f} ${ang}°$.`,
                answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
                worked: `$\\${f} ${ang}° = ${f === 'sin' ? '' : '-'}\\${f} ${180 - ang}° = ${_evFmt(v, true)}$` };
        }
        if (w < 0.30) {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const v = _evMul(_exactTrig(f1, a1), _exactTrig(f2, a2));
            return done(`\\${f1} ${a1}° \\times \\${f2} ${a2}°`, v, 'Find the *exact value* of');
        }
        if (w < 0.50) {
            const [f1, f2, f3, f4] = [0, 1, 2, 3].map(() => rc(rng, FN));
            const [a1, a2, a3, a4] = [0, 1, 2, 3].map(() => rc(rng, ACUTE));
            const minus = rng() < 0.5;
            const p = _evMul(_exactTrig(f1, a1), _exactTrig(f2, a2));
            const q = _evMul(_exactTrig(f3, a3), _exactTrig(f4, a4));
            const v = _evAdd(p, minus ? _evScale(q, -1) : q);
            return done(`\\${f1} ${a1}° \\times \\${f2} ${a2}° ${minus ? '-' : '+'} \\${f3} ${a3}° \\times \\${f4} ${a4}°`, v, 'Find the *exact value* of');
        }
        if (w < 0.65) {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const minus = rng() < 0.5;
            const e1 = _exactTrig(f1, a1), e2 = _exactTrig(f2, a2);
            const v = _evAdd(_evMul(e1, e1), minus ? _evScale(_evMul(e2, e2), -1) : _evMul(e2, e2));
            return done(`${t(1, f1, a1, true)} ${minus ? '-' : '+'} ${t(1, f2, a2, true)}`, v, 'Find the *exact value* of');
        }
        if (w < 0.80) {
            const f1 = rc(rng, FN), f2 = rc(rng, FN), a1 = rc(rng, ACUTE), a2 = rc(rng, ACUTE);
            const v = _evDiv(_exactTrig(f1, a1), _exactTrig(f2, a2));
            return { clue: `Evaluate $\\dfrac{\\${f1} ${a1}°}{\\${f2} ${a2}°}$, leaving your answer with a *rationalised* denominator.`,
                answer: _evFmt(v, false), answerDisplay: `$${_evFmt(v, true)}$`,
                worked: `$\\dfrac{\\${f1} ${a1}°}{\\${f2} ${a2}°} = ${_evFmt(v, true)}$` };
        }
        // Hard: a negative ratio, so the sign and the quadrant give the angle. Sine is
        // negative in the third quadrant, so θ = 180° + the acute angle.
        const ang = rc(rng, ACUTE);
        const vNeg = _evScale(_exactTrig('sin', ang), -1);
        return { clue: `If $\\sin\\theta = ${_evFmt(vNeg, true)}$ and $180° < \\theta < 270°$, find $\\theta$.`,
            answer: String(180 + ang), answerDisplay: `$${180 + ang}$°`,
            worked: `$\\sin ${ang}° = ${_evFmt(_exactTrig('sin', ang), true)}$, and sine is negative in the third quadrant, so $\\theta = 180° + ${ang}° = ${180 + ang}°$.` };
    }

    // ---- Trig equations (Stage 5.3 Path) ----
    //   Easy   — acute solutions 0°–90° (exact ratios or calculator values)
    //   Medium — obtuse solutions 0°–180°, or both quadrants 0°–360° (positive ratio)
    //   Hard   — 0°–360° with negative ratios (two solutions), including rearranging first
    if (op === 'trig-equations') {
        if (diff === 'Hard' && rng() < 0.8) {
            // Hard: rearrange first (a constant to move, then divide by the coefficient),
            // so the ratio is not visible in the clue; the answers are all angles in 0°–360°.
            const [f2, alpha2, R2] = rc(rng, [['sin', 30, 0.5], ['cos', 60, 0.5], ['tan', 45, 1]]);
            const p2 = f2 === 'tan' ? rc(rng, [2, 3]) : 2;
            const k2 = rc(rng, [-5, -3, -1, 1, 3, 5]);
            const rhs2 = p2 * -R2 + k2;
            const sols2 = _trigSolutions(f2, true, alpha2).filter(x => x <= 360);
            if (sols2.length > 0) {
                const lhs2 = `${p2}\\${f2}\\theta ${k2 < 0 ? '-' : '+'} ${Math.abs(k2)}`;
                return { clue: `Solve $${lhs2} = ${rhs2}$ for $0° \\le \\theta \\le 360°$.`,
                    answer: sols2.join(','), answerDisplay: `$\\theta = ${sols2.join('°, ')}°$`,
                    worked: `Rearrange: $\\${f2}\\theta = \\frac{${rhs2 - k2}}{${p2}} = ${-R2}$. The reference angle is $${alpha2}°$ and the ratio is negative, so $\\theta = ${sols2.join('°, ')}°$.` };
            }
        }
        const f = rc(rng, ['sin', 'cos', 'tan']);
        const domain = diff === 'Easy' ? 90 : diff === 'Medium' ? (rng() < 0.5 ? 180 : 360) : 360;
        const neg = diff === 'Hard' ? true : diff === 'Medium' && domain === 180 && f !== 'sin' && rng() < 0.5;
        const exact = diff === 'Easy' ? rng() < 0.5 : diff === 'Medium' ? rng() < 0.6 : rng() < 0.65;
        let alpha, rhs, lhs = `\\${f}\\theta`;
        const sign = neg ? '-' : '';
        if (exact) {
            alpha = rc(rng, [30, 45, 60]);
            if (diff === 'Hard' && rng() < 0.5) {
                const [coef, mag] = _EX_REARR[f][alpha];
                lhs = `${coef}\\${f}\\theta`;
                rhs = `${sign}${mag}`;
            } else {
                rhs = `${sign}${_EX_RATIO_TEX[f][alpha]}`;
            }
        } else {
            const v = f === 'tan' ? ri(rng, 2, 40) / 10 : ri(rng, 10, 95) / 100;
            alpha = _toDeg(f === 'sin' ? Math.asin(v) : f === 'cos' ? Math.acos(v) : Math.atan(v));
            rhs = `${sign}${v}`;
        }
        const sols = _trigSolutions(f, neg, alpha).filter(x => x <= domain);
        const shown = exact ? sols : sols.map(x => round(x, 1));
        if (!exact && (_nearTie(alpha, 1) || shown.length === 0)) return genTrigonometry(rng, diff, allowedOps);
        if (shown.length === 0) return genTrigonometry(rng, diff, allowedOps);
        const refTxt = exact ? `${alpha}°` : `${round(alpha, 1)}°`;
        return { clue: `Solve $${lhs} = ${rhs}$ for $0° \\le \\theta \\le ${domain}°$.`,
            answer: shown.join(','), answerDisplay: `$\\theta = ${shown.join('°, ')}°$`,
            worked: `The reference angle is $${refTxt}$. ${neg ? 'The ratio is negative' : 'The ratio is positive'}, so $\\theta = ${shown.join('°, ')}°$ in $0° \\le \\theta \\le ${domain}°$.` };
    }

    // ---- 3D trig: angle a cuboid body diagonal makes with the base ----
    if (op === 'trig-3d' && diff === 'Easy') {
        // Easy: the base diagonal is given, so the only step is tan(θ) = h / base diagonal.
        const [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]);
        const h = ri(rng, 3, 12);
        const angle = round(Math.atan2(h, c) * 180 / Math.PI, 0);
        const ph = rc(rng, [
            `A cuboid has a base diagonal of $${c}$ cm and a height of $${h}$ cm. Find the angle the body diagonal makes with the base (to the nearest degree).`,
            `A rectangular box has a diagonal across its base of $${c}$ cm and a height of $${h}$ cm. Find the angle between the body diagonal and the base, to the nearest degree.`,
            `The base diagonal of a cuboid is $${c}$ cm and its height is $${h}$ cm. Calculate the angle the body diagonal makes with the base, correct to the nearest degree.`,
            `A storage box has a base diagonal of $${c}$ cm and is $${h}$ cm high. What angle does a straight rod from one bottom corner to the opposite top corner make with the base? Give your answer to the nearest degree.`,
            `The base diagonal of a cuboid measures $${c}$ cm and the cuboid is $${h}$ cm tall. Find the angle the body diagonal makes with the base, to the nearest degree.`,
            `A cuboid's diagonal across its base is $${c}$ cm long and its height is $${h}$ cm. Calculate, to the nearest degree, the angle the body diagonal makes with the base.`,
        ]);
        return { clue: ph,
            answer: String(angle), answerDisplay: `${angle}°`,
            worked: `$\\theta = \\tan^{-1}\\frac{${h}}{${c}} = ${angle}°$`,
            diagram: { type: 'cuboid-diag', unit: 'cm', l: a, w: b, h } };
    }

    if (op === 'trig-3d' && diff === 'Hard') {
        // Hard: base dimensions and the body diagonal are given. The height is unknown:
        // find the base diagonal, then the height from the body diagonal, then the angle.
        // Boxes whose base diagonal, height and body diagonal are all whole numbers. Boxes are
        // grouped by answer and one answer is picked at random first, so the old base-triple
        // list (which gave "67" in 44% of answers) cannot dominate: each answer is capped near 1/19.
        const byAngle = new Map();
        for (let l0 = 2; l0 <= 60; l0++) for (let w0 = l0; w0 <= 60; w0++) {
            const B0 = Math.sqrt(l0 * l0 + w0 * w0);
            if (!Number.isInteger(B0)) continue;
            for (let h0 = 2; h0 <= 120; h0++) {
                const D0 = Math.sqrt(B0 * B0 + h0 * h0);
                if (!Number.isInteger(D0)) continue;
                const ang0 = round(Math.atan2(h0, B0) * 180 / Math.PI, 0);
                if (!byAngle.has(ang0)) byAngle.set(ang0, []);
                byAngle.get(ang0).push([l0, w0, h0, D0]);
            }
        }
        const [l, w, h, D] = rc(rng, rc(rng, [...byAngle.values()]));
        const B = Math.sqrt(l * l + w * w);
        const angle = round(Math.atan2(h, B) * 180 / Math.PI, 0);
        const ph = rc(rng, [
            `A cuboid has a base of $${l}$ cm by $${w}$ cm and a body diagonal of $${D}$ cm. Find the angle the body diagonal makes with the base, to the nearest degree.`,
            `A rectangular box measures $${l}$ cm by $${w}$ cm across its base, and its longest internal diagonal is $${D}$ cm. Find the angle between that diagonal and the base (to the nearest degree).`,
            `The base of a cuboid is $${l}$ cm by $${w}$ cm and its body diagonal is $${D}$ cm long. Calculate the angle the body diagonal makes with the base, correct to the nearest degree.`,
            `A cuboid has base dimensions $${l}$ cm and $${w}$ cm and a body diagonal of length $${D}$ cm. What angle does the body diagonal make with the base? Give your answer to the nearest degree.`,
            `A storage crate has a rectangular base, $${l}$ cm by $${w}$ cm. Its longest internal diagonal is $${D}$ cm. Work out the angle this diagonal makes with the base, to the nearest degree.`,
            `A cuboid with a $${l}$ cm by $${w}$ cm base has a body diagonal of $${D}$ cm. Determine, correct to the nearest degree, the angle between the body diagonal and the base.`,
        ]);
        return { clue: ph,
            answer: String(angle), answerDisplay: `${angle}°`,
            worked: `Base diagonal $= \\sqrt{${l}^2 + ${w}^2} = ${B}$. Height $h = \\sqrt{${D}^2 - ${l}^2 - ${w}^2} = ${h}$. $\\theta = \\tan^{-1}\\frac{${h}}{${B}} = ${angle}°$`,
            diagram: null };
    }

    if (op === 'trig-3d') {
        const l = ri(rng, 4, 12), w = ri(rng, 3, 10), h = ri(rng, 3, 10);
        const base = Math.sqrt(l * l + w * w);
        const angle = round(Math.atan2(h, base) * 180 / Math.PI, 0);
        const dims = `$${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$`;
        const ph = rc(rng, [
            `A cuboid measures ${dims}. Find the angle the body diagonal makes with the base (to the nearest degree).`,
            `A rectangular box has dimensions ${dims}. Find the angle between the body diagonal and the base, to the nearest degree.`,
            `A cuboid has dimensions ${dims}. Calculate the angle that the diagonal from one bottom corner to the opposite top corner makes with the base (to the nearest degree).`,
            `A storage box is a cuboid, ${dims}. What angle does a straight rod from one bottom corner to the opposite top corner make with the base? Give your answer to the nearest degree.`,
            `A cuboid has dimensions ${dims}. Find the angle that the longest internal diagonal makes with the base, correct to the nearest degree.`,
            `A cuboid is ${dims} in size. Determine the angle between its longest internal diagonal and the base, to the nearest degree.`,
            `Consider a cuboid with dimensions ${dims}. What is the angle of elevation of its body diagonal above the base? Give your answer to the nearest degree.`,
        ]);
        return { clue: ph,
            answer: String(angle), answerDisplay: `${angle}°`,
            worked: `Base diagonal $= \\sqrt{${l}^2 + ${w}^2} = ${round(base, 2)}$. $\\theta = \\tan^{-1}\\frac{${h}}{${round(base, 2)}} = ${angle}°$`,
            diagram: { type: 'cuboid-diag', unit: 'cm', l, w, h } };
    }

    if (op === 'find-side') {
        const triple = rc(rng, TRIG_TRIPLES);
        const scale = diff === 'Easy' ? ri(rng, 1, 3) : diff === 'Medium' ? ri(rng, 2, 7) : ri(rng, 3, 10);
        const angle2 = round(Math.atan2(triple.a, triple.b) * 180 / Math.PI, 1);
        if (diff === 'Hard') {
            // Hard: a two-step area from the hypotenuse, or the hypotenuse with the unknown
            // as the denominator (opposite ÷ sin θ, adjacent ÷ cos θ). Answers to 1 d.p.
            const th = angle2 * Math.PI / 180;
            if (rng() < 0.5) {
                const hyp3 = triple.c * scale, u3 = _geoUnit(hyp3);
                const opp3 = hyp3 * Math.sin(th), adj3 = hyp3 * Math.cos(th);
                const area3 = fixedHU((0.5 * opp3 * adj3), 1);
                return {
                    clue: `A right-angled triangle has hypotenuse $${hyp3}$ ${u3} and an angle of $${angle2}$°. Find its *area*, correct to 1 decimal place.`,
                    answer: area3, answerDisplay: `${area3} ${u3}²`,
                    worked: `$\\text{opp} = ${hyp3}\\sin(${angle2}°) \\approx ${fixedHU(opp3, 2)}$, $\\text{adj} = ${hyp3}\\cos(${angle2}°) \\approx ${fixedHU(adj3, 2)}$; $A = \\frac{1}{2} \\times \\text{opp} \\times \\text{adj} \\approx ${area3}$ ${u3}²`,
                };
            }
            if (rng() < 0.5) {
                const opp3 = triple.a * scale, u3 = _geoUnit(triple.c * scale);
                const hyp3 = fixedHU((opp3 / Math.sin(th)), 1);
                return {
                    clue: `A right-angled triangle has opposite side $${opp3}$ ${u3} and an angle of $${angle2}$°. Find the *hypotenuse*, correct to 1 decimal place.`,
                    answer: hyp3, answerDisplay: `${hyp3} ${u3}`,
                    worked: `$\\text{hyp} = \\frac{${opp3}}{\\sin(${angle2}°)} \\approx ${hyp3}$ ${u3}`,
                };
            }
            const adj3 = triple.b * scale, u3 = _geoUnit(triple.c * scale);
            const hyp4 = fixedHU((adj3 / Math.cos(th)), 1);
            return {
                clue: `A right-angled triangle has adjacent side $${adj3}$ ${u3} and an angle of $${angle2}$°. Find the *hypotenuse*, correct to 1 decimal place.`,
                answer: hyp4, answerDisplay: `${hyp4} ${u3}`,
                worked: `$\\text{hyp} = \\frac{${adj3}}{\\cos(${angle2}°)} \\approx ${hyp4}$ ${u3}`,
            };
        }
        // Find-hypotenuse variant (Medium/Hard, 25%)
        if (diff !== 'Easy' && rng() < 0.25) {
            const opp2 = triple.a * scale, hyp2 = triple.c * scale;
            const u2 = _geoUnit(hyp2);
            const clue = rc(rng, [
                `Find the *hypotenuse* of a right triangle with opposite side $${opp2}$ ${u2} and angle $${angle2}$°.`,
                `A right-angled triangle has opposite side $${opp2}$ ${u2} and angle $${angle2}$°. Calculate the *hypotenuse*.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(hyp2), answerDisplay: `${hyp2} ${u2}`,
                worked: `$\\text{hyp} = \\frac{${opp2}}{\\sin(${angle2}°)} \\approx ${hyp2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: null, hyp: hyp2, angle: angle2, missing: 'hyp' },
            };
        }
        const choice = rc(rng, ['sin', 'cos', 'tan']);
        if (choice === 'sin') {
            const hyp2 = triple.c * scale, opp2 = triple.a * scale;
            const u2 = _geoUnit(hyp2);
            const clue = rc(rng, [
                `Find the *opposite* side of a right triangle with hypotenuse $${hyp2}$ ${u2} and angle $${angle2}$°.`,
                `A right-angled triangle has hypotenuse $${hyp2}$ ${u2} and an angle of $${angle2}$°. Find the *opposite* side.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(opp2), answerDisplay: `${opp2} ${u2}`,
                worked: `$\\text{opp} = ${hyp2} \\times \\sin(${angle2}°) \\approx ${opp2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: null, hyp: hyp2, angle: angle2, missing: 'opp' },
            };
        }
        if (choice === 'cos') {
            const hyp2 = triple.c * scale, adj2 = triple.b * scale;
            const u2 = _geoUnit(hyp2);
            const clue = rc(rng, [
                `Find the *adjacent* side of a right triangle with hypotenuse $${hyp2}$ ${u2} and angle $${angle2}$°.`,
                `A right-angled triangle has hypotenuse $${hyp2}$ ${u2} and an angle of $${angle2}$°. Calculate the *adjacent* side.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(adj2), answerDisplay: `${adj2} ${u2}`,
                worked: `$\\text{adj} = ${hyp2} \\times \\cos(${angle2}°) \\approx ${adj2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: null, adj: adj2, hyp: hyp2, angle: angle2, missing: 'adj' },
            };
        }
        // tan: find opp from adj, or find adj from opp
        const opp2 = triple.a * scale, adj2 = triple.b * scale;
        const u2 = _geoUnit(Math.max(opp2, adj2));
        if (diff !== 'Easy' && rng() < 0.4) {
            const clue = rc(rng, [
                `Find the *adjacent* side of a right triangle with opposite $${opp2}$ ${u2} and angle $${angle2}$°.`,
                `A right triangle has opposite side $${opp2}$ ${u2} and angle $${angle2}$°. Find the *adjacent* side.`,
            ]);
            return {
                clue: _toNearestWhole(clue), answer: String(adj2), answerDisplay: `${adj2} ${u2}`,
                worked: `$\\text{adj} = \\frac{${opp2}}{\\tan(${angle2}°)} \\approx ${adj2}$`,
                diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: adj2, hyp: null, angle: angle2, missing: 'adj' },
            };
        }
        // Easy names the ratio in half the wordings so the tan method is explicit at the first band.
        const clue = rc(rng, diff === 'Easy' ? [
            `Find the *opposite* side of a right triangle with adjacent $${adj2}$ ${u2} and angle $${angle2}$°.`,
            `A right triangle has adjacent side $${adj2}$ ${u2} and angle $${angle2}$°. Calculate the *opposite* side.`,
            `Using tangent, find the *opposite* side of a right triangle with adjacent $${adj2}$ ${u2} and angle $${angle2}$°.`,
            `A right-angled triangle has an adjacent side of $${adj2}$ ${u2} and an angle of $${angle2}$°. Use $\\tan$ to find the *opposite* side.`,
        ] : [
            `Find the *opposite* side of a right triangle with adjacent $${adj2}$ ${u2} and angle $${angle2}$°.`,
            `A right triangle has adjacent side $${adj2}$ ${u2} and angle $${angle2}$°. Calculate the *opposite* side.`,
        ]);
        return {
            clue: _toNearestWhole(clue), answer: String(opp2), answerDisplay: `${opp2} ${u2}`,
            worked: `$\\text{opp} = ${adj2} \\times \\tan(${angle2}°) \\approx ${opp2}$`,
            diagram: { type: 'right-triangle-trig', unit: u2, opp: opp2, adj: adj2, hyp: null, angle: angle2, missing: 'opp' },
        };
    }

    if (op === 'find-angle') {
        // Hard: a step up in kind from the direct ratio questions below
        if (diff === 'Hard') {
            const hk = rng();
            if (hk < 0.35) {
                // two-step: half the apex triangle (tan), then double it
                const t = rc(rng, TRIG_TRIPLES), k = ri(rng, 1, 2);
                const base = 2 * t.a * k, height = t.b * k;
                const apex = round(2 * Math.atan2(t.a * k, height) * 180 / Math.PI, 1);
                const u = _geoUnit(height);
                const ph = rc(rng, [
                    `An isosceles triangle has a base of $${base}$ ${u} and a perpendicular height of $${height}$ ${u}. Find the apex angle $\\theta$ (to 1 d.p.).`,
                    `The base of an isosceles triangle is $${base}$ ${u} long and its perpendicular height is $${height}$ ${u}. Calculate the angle $\\theta$ at the apex (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: `${apex}°`, answerDisplay: `$\\theta = ${apex}$°`,
                    worked: `$\\tan\\left(\\frac{\\theta}{2}\\right) =\\frac{${base / 2}}{${height}} \\Rightarrow \\theta = 2\\tan^{-1}\\left(\\frac{${base / 2}}{${height}}\\right) = ${apex}°$`,
                    diagram: null,
                };
            }
            if (hk < 0.6) {
                // context: angle of elevation of the sun from a shadow (one triangle, hidden in words)
                const t = rc(rng, TRIG_TRIPLES), k = ri(rng, 1, 3);
                const h = t.a * k, d = t.b * k;
                const theta = round(Math.atan2(h, d) * 180 / Math.PI, 1);
                const ph = rc(rng, [
                    `A $${h}$ m tall tree casts a shadow $${d}$ m long on level ground. Find the angle of elevation of the sun, $\\theta$ (to 1 d.p.).`,
                    `At one time of day, a $${h}$ m pole casts a shadow $${d}$ m long. Calculate the angle of elevation of the sun, $\\theta$ (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: `${theta}°`, answerDisplay: `$\\theta = ${theta}$°`,
                    worked: `$\\tan\\theta = \\frac{${h}}{${d}} \\Rightarrow \\theta = ${theta}°$`,
                    diagram: { type: 'scene', unit: 'm', kind: 'elevation', height: h, dist: d, angle: theta, missing: 'angle' },
                };
            }
            // two-step: the unseen leg by Pythagoras, then the angle opposite it
            const t = rc(rng, TRIG_TRIPLES), k = ri(rng, 1, 3);
            const a = t.a * k, b = t.b * k, c = t.c * k;
            const theta = round(Math.asin(b / c) * 180 / Math.PI, 1);
            const u = _geoUnit(c);
            const ph = rc(rng, [
                `A right-angled triangle has hypotenuse $${c}$ ${u} and a shorter leg of $${a}$ ${u}. Find the angle $\\theta$ opposite the longer leg (to 1 d.p.).`,
                `In a right triangle the hypotenuse is $${c}$ ${u} and one leg is $${a}$ ${u}. Find the angle $\\theta$ opposite the unknown leg (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: `${theta}°`, answerDisplay: `$\\theta = ${theta}$°`,
                worked: `$b = \\sqrt{${c}^2 - ${a}^2} = ${b}$ ${u}. $\\sin\\theta = \\frac{${b}}{${c}} \\Rightarrow \\theta = ${theta}°$`,
                // θ sits between the given leg (adj) and the hypotenuse; the unseen leg is not labelled
                diagram: { type: 'right-triangle-trig', unit: _geoUnit(c), opp: null, adj: a, hyp: c, angle: null, missing: 'angle' },
            };
        }
        // Easy/Medium sides. The 3-4-5 family gives 36.9° for every ratio (it was ~45% of answers),
        // so sides come from a wider set of Pythagorean triples (and doubles) or from non-triple
        // integers. Only the two sides the chosen ratio names are drawn.
        const ratio = rc(rng, diff === 'Easy' ? ['tan', 'sin'] : ['tan', 'sin', 'cos']);
        const FA_TRIPLES = [
            { a: 3, b: 4, c: 5 }, { a: 5, b: 12, c: 13 }, { a: 8, b: 15, c: 17 }, { a: 7, b: 24, c: 25 },
            { a: 20, b: 21, c: 29 }, { a: 9, b: 40, c: 41 }, { a: 12, b: 35, c: 37 },
        ];
        const ft = rc(rng, FA_TRIPLES);
        const fk = rng() < 0.5 && ft.c * 2 <= 40 ? 2 : 1;
        const fromTriple = rng() < 0.4;
        const lim = diff === 'Easy' ? 12 : 20;
        let opp, adj, hyp;
        if (ratio === 'tan') {
            opp = fromTriple ? ft.a * fk : ri(rng, 2, lim);
            adj = fromTriple ? ft.b * fk : ri(rng, 2, lim);
        } else {
            hyp = fromTriple ? ft.c * fk : ri(rng, 5, lim + 5);
            const leg = fromTriple ? (ratio === 'sin' ? ft.a : ft.b) * fk : ri(rng, 2, hyp - 1);
            if (ratio === 'sin') opp = leg; else adj = leg;
        }
        const u = _geoUnit(ratio === 'tan' ? Math.max(opp, adj) : hyp);
        let theta, ph, ratioStr;
        if (ratio === 'tan') {
            theta = round(Math.atan2(opp, adj) * 180 / Math.PI, 1);
            ratioStr = `\\frac{${opp}}{${adj}}`;
            // "smaller angle" is only the angle opposite the shorter leg when opp < adj
            ph = rc(rng, [
                `Find the angle $\\theta$ in a right triangle with opposite $${opp}$ ${u} and adjacent $${adj}$ ${u}.`,
                `Calculate the angle $\\theta$ given opposite $= ${opp}$ ${u} and adjacent $= ${adj}$ ${u} in a right triangle.`,
                ...(opp < adj ? [`A right triangle has legs $${opp}$ ${u} and $${adj}$ ${u}. Find the smaller angle $\\theta$.`] : []),
            ]);
        } else if (ratio === 'sin') {
            theta = round(Math.asin(opp / hyp) * 180 / Math.PI, 1);
            ratioStr = `\\frac{${opp}}{${hyp}}`;
            ph = rc(rng, [
                `Find angle $\\theta$ in a right triangle with opposite $${opp}$ ${u} and hypotenuse $${hyp}$ ${u}.`,
                `A right triangle has opposite side $${opp}$ ${u} and hypotenuse $${hyp}$ ${u}. Calculate $\\theta$.`,
            ]);
        } else {
            theta = round(Math.acos(adj / hyp) * 180 / Math.PI, 1);
            ratioStr = `\\frac{${adj}}{${hyp}}`;
            ph = rc(rng, [
                `Find angle $\\theta$ in a right triangle with adjacent $${adj}$ ${u} and hypotenuse $${hyp}$ ${u}.`,
                `A right triangle has adjacent side $${adj}$ ${u} and hypotenuse $${hyp}$ ${u}. Calculate $\\theta$.`,
            ]);
        }
        // Always show one decimal place (68.96° is "69.0°", not "69°").
        const shown = fixedHU(theta, 1);
        return {
            clue: ph.replace(/([.?])$/, ' (to 1 d.p.)$1'), answer: `${theta}°`, answerDisplay: `$\\theta = ${shown}$°`,
            worked: `$\\${ratio}(\\theta) = ${ratioStr} \\Rightarrow \\theta = ${shown}°$`,
            diagram: { type: 'right-triangle-trig', unit: _geoUnit(ratio === 'tan' ? Math.max(opp, adj) : hyp), opp: ratio === 'cos' ? null : opp, adj: ratio === 'sin' ? null : adj, hyp: ratio === 'tan' ? null : hyp, angle: theta, missing: 'angle' },
        };
    }

    if (op === 'applications') {
        const triple = rc(rng, TRIG_TRIPLES);
        const scale = diff === 'Easy' ? ri(rng, 1, 4) : diff === 'Medium' ? ri(rng, 3, 8) : ri(rng, 5, 12);
        const height = triple.a * scale, dist = triple.b * scale;
        const angle = round(Math.atan2(height, dist) * 180 / Math.PI, 1);
        // Hard: two right triangles (two viewing points, or a boat that has moved) or a reverse
        // question (find the height/distance). Never falls through to the shared scene list below.
        if (diff === 'Hard') {
            const hk = rng();
            if (hk < 0.35) {
                // two points d m apart on a line with the tower: h = d / (cot α − cot β), α < β
                const d = rc(rng, [20, 25, 30, 40, 50, 60]);
                const al = rc(rng, [20, 25, 30, 35, 40]);
                const be = al + rc(rng, [10, 15, 20, 25]);
                const cot = (x) => 1 / Math.tan(x * Math.PI / 180);
                const hh = round(d / (cot(al) - cot(be)), 1);
                if (!(hh >= 5 && hh <= 200)) return genTrigonometry(rng, diff, allowedOps);
                const ph = rc(rng, [
                    `A person walks $${d}$ m directly towards a tower. The *angle of elevation* to the top changes from $${al}$° to $${be}$°. Find the height of the tower (to 1 d.p.).`,
                    `Walking $${d}$ m straight towards a tower changes the *angle of elevation* to its top from $${al}$° to $${be}$°. Calculate the tower's height (to 1 d.p.).`,
                    `Two points, $${d}$ m apart and on the same line as the base of a tower, have angles of elevation $${al}$° (far point) and $${be}$° (near point) to the top. Find the height (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(hh), answerDisplay: `${hh} m`,
                    worked: `$d = h(\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}) \\Rightarrow h = \\frac{${d}}{\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}} = ${hh}$ m`,
                    diagram: null,
                };
            }
            if (hk < 0.7) {
                // the boat has sailed towards the cliff: d = h(cot α − cot β), α < β
                const h = rc(rng, [20, 25, 30, 40, 50, 60]);
                const al = rc(rng, [20, 25, 30, 35]);
                const be = al + rc(rng, [10, 15, 20, 25]);
                const cot = (x) => 1 / Math.tan(x * Math.PI / 180);
                const dd = round(h * (cot(al) - cot(be)), 1);
                if (!(dd >= 5 && dd <= 300)) return genTrigonometry(rng, diff, allowedOps);
                const ph = rc(rng, [
                    `From the top of a cliff $${h}$ m high, the *angle of depression* to a boat is $${al}$°. After the boat sails directly towards the cliff, the angle of depression is $${be}$°. How far did the boat sail (to 1 d.p.)?`,
                    `A lookout is $${h}$ m above sea level. A boat has an *angle of depression* of $${al}$°. It then sails straight towards the lookout until the angle of depression is $${be}$°. Find the distance sailed (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(dd), answerDisplay: `${dd} m`,
                    worked: `$d = h(\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}) = ${h}(\\frac{1}{\\tan ${al}°} - \\frac{1}{\\tan ${be}°}) = ${dd}$ m`,
                    diagram: null,
                };
            }
            // reverse: the height or distance is the unknown
            // The key works from the angle as printed (rounded to 1 d.p.), not from the exact
            // triangle, so the answer is rounded to the nearest metre and the clue says so.
            const tanShown = Math.tan(angle * Math.PI / 180);
            if (rng() < 0.5) {
                const hReal = Math.round(dist * tanShown);
                const ph = rc(rng, [
                    `From a point $${dist}$ m away from a tower, the *angle of elevation* to the top is $${angle}$°. Find the height of the tower, to the nearest metre.`,
                    `A surveyor stands $${dist}$ m from a building. The *angle of elevation* to the roof is $${angle}$°. How tall is the building, to the nearest metre?`,
                ]);
                return {
                    clue: ph, answer: String(hReal), answerDisplay: `${hReal} m`,
                    worked: `$h = ${dist} \\times \\tan(${angle}°) \\approx ${hReal}$ m`,
                    diagram: { type: 'scene', unit: 'm', kind: 'elevation', height, dist, angle, missing: 'height' },
                };
            }
            const dReal = Math.round(height / tanShown);
            const ph = `A tree is $${height}$ m tall. The *angle of elevation* from a point on the ground to the top is $${angle}$°. How far is the point from the base, to the nearest metre?`;
            return {
                clue: ph, answer: String(dReal), answerDisplay: `${dReal} m`,
                worked: `$d = \\frac{${height}}{\\tan(${angle}°)} \\approx ${dReal}$ m`,
                diagram: { type: 'scene', unit: 'm', kind: 'elevation', height, dist, angle, missing: 'dist' },
            };
        }
        const scenes = [
            ['ladder', `A ladder leans against a wall. The base is $${dist}$ m from the wall and the ladder reaches $${height}$ m up the wall. Find the angle the ladder makes with the ground.`],
            ['elevation', `From a point $${dist}$ m away from a building, the *angle of elevation* to the top is measured. If the building is $${height}$ m tall, find the angle of elevation.`],
            ['depression', `From the top of a cliff $${height}$ m high, the *angle of depression* to a boat $${dist}$ m offshore is measured. Find the angle of depression.`],
            ['drone', `A drone flies at a height of $${height}$ m and spots a marker $${dist}$ m away on the ground. Find the *angle of depression* from the drone to the marker.`],
            ['ramp', `A ramp rises $${height}$ m over a horizontal distance of $${dist}$ m. Find the angle the ramp makes with the ground.`],
            ['wire', `A guy wire supports a pole $${height}$ m tall. It is anchored $${dist}$ m from the base. Find the angle the wire makes with the ground.`],
        ];
        const [sceneKind, ph] = rc(rng, scenes);
        return {
            clue: ph.replace(/([.?])$/, ' (to 1 d.p.)$1'), answer: `${angle}°`, answerDisplay: `${angle}°`,
            worked: `$\\tan(\\theta) = \\frac{${height}}{${dist}} \\Rightarrow \\theta = ${angle}°$`,
            diagram: { type: 'scene', unit: 'm', kind: sceneKind, height, dist, angle, missing: 'angle' },
        };
    }

    if (op === 'obtuse-angles') {
        // Hard: the ambiguous case, or a triangle with an obtuse included angle (area / cosine rule).
        // Shares no templates with Easy (sine rule, acute angles) or Medium (acute area).
        if (diff === 'Hard') {
            const hk = rng();
            if (hk < 0.4) {
                // a < b: sin B = b sin A / a has an acute and an obtuse solution; the obtuse one
                // is valid when A is less than the acute value
                const A = rc(rng, [20, 25, 30, 35, 40]);
                const a = ri(rng, 6, 12), b = ri(rng, a + 2, a + 10);
                const s = b * Math.sin(A * Math.PI / 180) / a;
                if (s >= 1) return genTrigonometry(rng, diff, allowedOps);
                const acute = round(Math.asin(s) * 180 / Math.PI, 1);
                if (A >= acute) return genTrigonometry(rng, diff, allowedOps);
                const Bo = round(180 - acute, 1);
                const ph = rc(rng, [
                    `In triangle ABC, $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. There are two possible values for $\\angle B$. Find the *obtuse* value of $\\angle B$ (to 1 d.p.).`,
                    `A triangle has $a = ${a}$ cm, $b = ${b}$ cm and $\\angle A = ${A}$°. Use the *sine rule* to find the obtuse angle $B$ (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(Bo), answerDisplay: `${Bo}°`,
                    worked: `$\\sin B = \\frac{${b}\\sin ${A}°}{${a}} = ${round(s, 4)} \\Rightarrow B = 180° - ${acute}° = ${Bo}°$`,
                    diagram: { type: 'general-triangle', sides: { a, b }, angles: { A } },
                };
            }
            if (hk < 0.7) {
                // area with an obtuse included angle
                const a2 = ri(rng, 5, 20), b2 = ri(rng, 5, 20);
                const C = rc(rng, [100, 110, 120, 125, 135, 150]);
                const area = round(0.5 * a2 * b2 * Math.sin(C * Math.PI / 180), 1);
                const ph = rc(rng, [
                    `A triangle has sides $a = ${a2}$ cm and $b = ${b2}$ cm enclosing an *obtuse* angle $C = ${C}$°. Find its area (to 1 d.p.).`,
                    `Find the area of a triangle with $a = ${a2}$ cm, $b = ${b2}$ cm and an obtuse included angle $C = ${C}$° (to 1 d.p.).`,
                ]);
                return {
                    clue: ph, answer: String(area), answerDisplay: `${area} cm²`,
                    worked: `$A = \\tfrac{1}{2}ab\\sin C = \\tfrac{1}{2}(${a2})(${b2})\\sin(${C}°) = ${area}$ cm²`,
                    diagram: { type: 'general-triangle', sides: { a: a2, b: b2 }, angles: { C } },
                };
            }
            // cosine rule with an obtuse included angle
            const aV = ri(rng, 6, 20), bV = ri(rng, 5, 16);
            const C = rc(rng, [100, 110, 120, 135]);
            const c = round(Math.sqrt(aV * aV + bV * bV - 2 * aV * bV * Math.cos(C * Math.PI / 180)), 1);
            const ph = rc(rng, [
                `In a triangle, $a = ${aV}$ cm, $b = ${bV}$ cm and the *obtuse* included angle $C = ${C}$°. Use the *cosine rule* to find side $c$ (to 1 d.p.).`,
                `Using the cosine rule: $a = ${aV}$ cm, $b = ${bV}$ cm and $\\angle C = ${C}$° (obtuse). Find $c$ (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: String(c), answerDisplay: `${c} cm`,
                worked: `$c^2 = ${aV}^2 + ${bV}^2 - 2(${aV})(${bV})\\cos(${C}°) \\Rightarrow c = ${c}$ cm`,
                diagram: { type: 'general-triangle', sides: { a: aV, b: bV }, angles: { C }, missing: 'c' },
            };
        }
        // Easy and Medium: every question has an OBTUSE angle (B, or the included angle C
        // in the area branch), with A acute so that A + B < 180.
        const aAngles = diff === 'Easy' ? [20, 25, 30, 35, 40] : [25, 30, 35, 40, 45, 50];
        const A = rc(rng, aAngles);
        const aVal = diff === 'Easy' ? ri(rng, 4, 10) : ri(rng, 5, 15);
        // Medium: area of a triangle  A = ½·a·b·sin C  (obtuse included angle, sin C = sin(180° − C))
        if (diff === 'Medium' && rng() < 0.35) {
            const a2 = ri(rng, 5, 14), b2 = ri(rng, 5, 14);
            const C = rc(rng, [100, 110, 120, 125, 135]);
            const area = round(0.5 * a2 * b2 * Math.sin(C * Math.PI / 180), 1);
            const ph = rc(rng, [
                `A triangle has sides $a = ${a2}$ cm and $b = ${b2}$ cm with an *obtuse* included angle $C = ${C}$°. Find its area (to 1 d.p.).`,
                `Find the area of a triangle with $a = ${a2}$ cm, $b = ${b2}$ cm and obtuse included angle $C = ${C}$° (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: String(area), answerDisplay: `${area} cm²`,
                worked: `$A = \\tfrac{1}{2}ab\\sin C = \\tfrac{1}{2}(${a2})(${b2})\\sin(${C}°) = ${area}$ cm²`,
                diagram: { type: 'general-triangle', sides: { a: a2, b: b2 }, angles: { C } },
            };
        }
        const bAngles = diff === 'Easy' ? [100, 110, 120, 130] : [100, 105, 110, 115, 120, 125];
        const B = rc(rng, bAngles);
        if (A + B >= 180) return null;
        const b = round(aVal * Math.sin(B * Math.PI / 180) / Math.sin(A * Math.PI / 180), 1);
        if (b < 1 || b > 40) return null;
        const phSine = rc(rng, [
            `In a triangle, $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Use the *sine rule* to find side $b$.`,
            `Using the sine rule: $a = ${aVal}$ cm, $A = ${A}$°, $B = ${B}$°. Find $b$.`,
            `A triangle has $\\angle A = ${A}$°, $\\angle B = ${B}$° and side $a = ${aVal}$ cm. Calculate $b$ using the *sine rule*.`,
            `Find side $b$ in a triangle with $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°, using the *sine rule*.`,
            `Triangle ABC has $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°. Use the *sine rule* to calculate side $b$.`,
            `Given $a = ${aVal}$ cm, $\\angle A = ${A}$° and $\\angle B = ${B}$°, use the sine rule to find side $b$.`,
            `A triangle has side $a = ${aVal}$ cm opposite $\\angle A = ${A}$°, and $\\angle B = ${B}$°. Find side $b$ using the sine rule.`,
        ]);
        return {
            clue: phSine.replace(/([.?])$/, ' (to 1 d.p.)$1'), answer: String(b), answerDisplay: `${b} cm`,
            worked: `$\\frac{b}{\\sin(${B}°)} = \\frac{${aVal}}{\\sin(${A}°)} \\Rightarrow b = ${b}$ cm`,
            diagram: { type: 'general-triangle', sides: { a: aVal }, angles: { A, B }, missing: 'b' },
        };
    }

    if (op === 'bearings') {
        // Hard: two legs NOT at right angles. Interior angle at the turn is 180° − |t|: the cosine
        // rule gives the distance from the start, then the sine rule gives the bearing of the finish.
        if (diff === 'Hard') {
            const p3 = (n) => String(n).padStart(3, '0');
            const d1 = rc(rng, [40, 50, 60, 70, 80, 90, 100, 120]);
            const d2 = rc(rng, [20, 30, 40, 50, 60]);
            if (d2 >= d1) return genTrigonometry(rng, diff, allowedOps);
            const b1 = rc(rng, [20, 40, 60, 110, 130, 150, 200, 220, 240, 290, 310, 330]);
            const turn = rc(rng, [60, 70, 80, 100, 110, 120]) * (rng() < 0.5 ? 1 : -1);
            const b2 = (b1 + turn + 360) % 360;
            const ab = Math.abs(turn);
            const AE = Math.sqrt(d1 * d1 + d2 * d2 - 2 * d1 * d2 * Math.cos((180 - ab) * Math.PI / 180));
            const phi = round(Math.asin(d2 * Math.sin(ab * Math.PI / 180) / AE) * 180 / Math.PI, 1);
            const ex = d1 * Math.sin(b1 * Math.PI / 180) + d2 * Math.sin(b2 * Math.PI / 180);
            const ny = d1 * Math.cos(b1 * Math.PI / 180) + d2 * Math.cos(b2 * Math.PI / 180);
            const brg = (Math.atan2(ex, ny) * 180 / Math.PI + 360) % 360;
            if (Math.abs(brg % 1 - 0.5) < 0.05) return genTrigonometry(rng, diff, allowedOps);
            const legs = [{ bearing: b1, dist: d1 }, { bearing: b2, dist: d2 }];
            const sgn = turn > 0 ? '+' : '-';
            const ang = 180 - ab;
            if (rng() < 0.5) {
                const fin = Math.round(brg);
                const ph = rc(rng, [
                    `A hiker walks $${d1}$ km on a bearing of $${p3(b1)}$°T, then $${d2}$ km on a bearing of $${p3(b2)}$°T. Find the bearing of the hiker from the starting point (to the nearest degree).`,
                    `A yacht sails $${d1}$ km on a bearing of $${p3(b1)}$°T and then $${d2}$ km on a bearing of $${p3(b2)}$°T. Calculate the bearing of the yacht from its starting point (to the nearest degree).`,
                    `From a starting point, a drone flies $${d1}$ km on a bearing of $${p3(b1)}$°T, then $${d2}$ km on a bearing of $${p3(b2)}$°T. Find the bearing of the drone from the starting point, to the nearest degree.`,
                ]);
                return {
                    clue: ph, answer: `${p3(fin)}°`, answerDisplay: `${p3(fin)}°T`,
                    worked: `$AE^2 = ${d1}^2 + ${d2}^2 - 2(${d1})(${d2})\\cos(${ang}°) \\Rightarrow AE = ${round(AE, 1)}$ km; $\\frac{\\sin\\theta}{${d2}} = \\frac{\\sin(${ang}°)}{${round(AE, 1)}} \\Rightarrow \\theta = ${phi}°$; bearing $= ${b1} ${sgn} ${phi} \\approx ${fin}°$`,
                    diagram: { type: 'bearing', legs, names: ['Start', 'B', 'End'] },
                };
            }
            const ph = rc(rng, [
                `A hiker walks $${d1}$ km on a bearing of $${p3(b1)}$°T and then $${d2}$ km on a bearing of $${p3(b2)}$°T. How far is the hiker from the starting point (to 1 d.p.)?`,
                `A ship sails $${d1}$ km on a bearing of $${p3(b1)}$°T, then sails $${d2}$ km on a bearing of $${p3(b2)}$°T. Find the straight-line distance from the port to the ship (to 1 d.p.).`,
                `A cyclist rides $${d1}$ km on a bearing of $${p3(b1)}$°T and then $${d2}$ km on a bearing of $${p3(b2)}$°T. Calculate the direct distance back to the start (to 1 d.p.).`,
            ]);
            return {
                clue: ph, answer: String(round(AE, 1)), answerDisplay: `${round(AE, 1)} km`,
                worked: `$AE^2 = ${d1}^2 + ${d2}^2 - 2(${d1})(${d2})\\cos(${ang}°) \\Rightarrow AE = ${round(AE, 1)}$ km`,
                diagram: { type: 'bearing', legs, names: ['Start', 'B', 'End'], closing: true },
            };
        }
        const dist = diff === 'Easy' ? ri(rng, 2, 10) * 10 : ri(rng, 3, 20) * 10;
        const bearingPool = diff === 'Easy'
            ? [30, 45, 60, 120, 150, 210, 240, 300, 315, 330]
            : [20, 30, 40, 45, 55, 60, 70, 110, 120, 135, 150, 160, 200, 210, 225, 240, 250, 290, 300, 310, 315, 330, 340];
        const bearing = rc(rng, bearingPool);
        const pad3 = (n) => String(n).padStart(3, '0');
        const variant = rng();
        if (variant < 0.22) {
            // back bearing: bearing of A from B given the bearing of B from A
            const back = (bearing + 180) % 360;
            const [nA, nB] = rc(rng, [['A', 'B'], ['P', 'Q'], ['X', 'Y']]);
            return {
                clue: rc(rng, [
                    `The bearing of ${nB} from ${nA} is $${pad3(bearing)}$°T. Find the bearing of ${nA} from ${nB}.`,
                    `${nB} is on a bearing of $${pad3(bearing)}$°T from ${nA}. What is the *return* (back) bearing from ${nB} to ${nA}?`,
                ]),
                answer: `${pad3(back)}°`, answerDisplay: `${pad3(back)}°T`,
                worked: `${bearing < 180 ? `$${bearing} + 180 = ${back}$` : `$${bearing} - 180 = ${back}$`}, so the bearing of ${nA} from ${nB} is $${pad3(back)}$°T.`,
                diagram: { type: 'bearing', legs: [{ bearing }], names: [nA, nB], back: true },
            };
        }
        if (diff !== 'Easy' && variant < 0.45) {
            // two perpendicular legs → straight-line distance by Pythagoras
            const [ta, tb, tc] = rc(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]]);
            const k = ri(rng, 1, diff === 'Hard' ? 8 : 4) * (diff === 'Hard' ? 5 : 10);
            const d1 = ta * k, d2 = tb * k, total = tc * k;
            const turn = rng() < 0.5 ? 90 : -90;
            const b2 = (bearing + turn + 360) % 360;
            const veh = total <= 50 ? rc(rng, ['A hiker', 'A cyclist', 'A boat']) : rc(rng, ['A ship', 'A yacht', 'A plane']);
            return {
                clue: `${veh} travels $${d1}$ km on a bearing of $${pad3(bearing)}$°T, then turns and travels $${d2}$ km on a bearing of $${pad3(b2)}$°T. How far is it from its starting point?`,
                answer: String(total), answerDisplay: `${total} km`,
                worked: `The two legs are at right angles, so $d = \\sqrt{${d1}^2 + ${d2}^2} = ${total}$ km.`,
                diagram: { type: 'bearing', legs: [{ bearing, dist: d1 }, { bearing: b2, dist: d2 }], names: ['Start', 'B', 'End'], closing: true },
            };
        }
        const radians = bearing * Math.PI / 180;
        const eastward = round(dist * Math.sin(radians), 1);
        const northward = round(dist * Math.cos(radians), 1);
        const bStr = pad3(bearing);
        if (rng() < 0.5) {
            // The question asks for a distance and a direction, so the key states both.
            const ps = [
                [`A ship travels $${dist}$ km on a bearing of $${bStr}$°T. How far east or west of its starting point is it?`, ['Port', 'Ship']],
                [`From port, a vessel sails $${dist}$ km on a bearing of $${bStr}$°T. How far east or west of the port is the vessel?`, ['Port', 'Vessel']],
                [`A hiker walks $${dist}$ km on a bearing of $${bStr}$°T from the start. How far east or west of the start is the hiker?`, ['Start', 'Hiker']],
            ];
            const [ph, names] = rc(rng, ps);
            const absE = Math.abs(eastward);
            const dir = eastward >= 0 ? 'east' : 'west';
            return {
                clue: `${ph} Give the distance to 1 decimal place and the direction.`, answer: String(absE), answerDisplay: `${fixedHU(absE, 1)} km ${dir}`,
                worked: `$\\text{E/W} = ${dist} \\times \\sin(${bearing}°) = ${fixedHU(absE, 1)}$ km ${dir}`,
                diagram: { type: 'bearing', legs: [{ bearing, dist }], names, ask: 'east' },
            };
        }
        const ps = [
            [`A ship travels $${dist}$ km on a bearing of $${bStr}$°T. How far north or south of its starting point is it?`, ['Port', 'Ship']],
            [`An aircraft flies $${dist}$ km on a bearing of $${bStr}$°T from an airport. How far north or south of the airport is the plane?`, ['Airport', 'Plane']],
            [`A cyclist rides $${dist}$ km on a bearing of $${bStr}$°T from the start. How far north or south of the start is the cyclist?`, ['Start', 'Cyclist']],
        ];
        const [ph, names] = rc(rng, ps);
        const absN = Math.abs(northward);
        const dir = northward >= 0 ? 'north' : 'south';
        return {
            clue: `${ph} Give the distance to 1 decimal place and the direction.`, answer: String(absN), answerDisplay: `${fixedHU(absN, 1)} km ${dir}`,
            worked: `$\\text{N/S} = ${dist} \\times \\cos(${bearing}°) = ${fixedHU(absN, 1)}$ km ${dir}`,
            diagram: { type: 'bearing', legs: [{ bearing, dist }], names, ask: 'north' },
        };
    }

    return null;
}

// ---- Identify graph type, Core (MA5-NLI-C-02): straight lines, parabolas and exponentials only ----
//   Easy:   name the type from its equation.
//   Medium: name the type from a table of values (constant first differences = straight line,
//           constant second differences = parabola, constant ratio = exponential).
//   Hard:   multiple choice on a feature of the graph or on the form of the equation.
const _GRAPH_HINT = {
    'straight line': '$mx + c$ form',
    parabola: '$x^2$ term',
    exponential: '$a^x$ form',
    hyperbola: '$xy = k$ form',
    cubic: '$x^3$ term',
    'square root': '$\\sqrt{x}$ form',
    circle: '$x^2 + y^2$ form',
};
const _article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

function _lineEq(m, c) {
    const mStr = m === 1 ? '' : m === -1 ? '-' : `${m}`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return `y = ${mStr}x${cStr}`;
}

function _quadEq(a, c) {
    const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return `y = ${aStr}x^2${cStr}`;
}

// n distinct items from arr, in random order (Fisher-Yates on the seeded rng).
function _pickN(rng, arr, n) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
}

function _identifyGraphCore(rng, diff) {
    if (diff === 'Easy') {
        const type = rc(rng, ['straight line', 'parabola', 'exponential']);
        let eq;
        if (type === 'straight line') eq = _lineEq(rc(rng, [1, -1, 2, -2, 3]), ri(rng, -5, 5));
        else if (type === 'parabola') eq = _quadEq(rc(rng, [1, -1, 2, -2]), ri(rng, -5, 5));
        else {
            const base = rc(rng, [2, 3, 4, 5, 10]);
            eq = rng() < 0.3 ? `y = ${base}^{-x}` : `y = ${base}^x`;
        }
        const ph = rng() < 0.25
            ? rc(rng, [
                `A scientist models data with $${eq}$. What type of relationship is this?`,
                `An engineer uses $${eq}$ to model a system. Classify the graph type.`,
                `The equation $${eq}$ describes a pattern. What type of curve is it?`,
            ])
            : rc(rng, [
                `Identify the type of graph represented by $${eq}$.`,
                `What type of curve does $${eq}$ represent?`,
                `Name the graph: $${eq}$.`,
                `Classify the relationship: $${eq}$.`,
            ]);
        // Name plus a reason, so the working area stays.
        const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
        return {
            clue: `${ph} Give a reason.`, answer: named, answerDisplay: named,
            worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}`,
        };
    }

    if (diff === 'Medium') {
        const type = rc(rng, ['straight line', 'parabola', 'exponential']);
        const x0 = rc(rng, [0, 0, 1]);
        const xs = [0, 1, 2, 3, 4].map(i => x0 + i);
        let ys, worked;
        if (type === 'straight line') {
            const m = rc(rng, [-3, -2, -1, 1, 2, 3, 4]), c = ri(rng, -6, 6);
            ys = xs.map(x => m * x + c);
            worked = `Each step in $x$ changes $y$ by $${m}$, so the first differences are constant → straight line`;
        } else if (type === 'parabola') {
            const a = rc(rng, [1, -1, 2, -2]), c = ri(rng, -6, 6);
            ys = xs.map(x => a * x * x + c);
            const d1 = ys.slice(1).map((y, i) => y - ys[i]);
            const d2 = d1.slice(1).map((d, i) => d - d1[i]);
            worked = `First differences ${d1.map(d => `$${d}$`).join(', ')} are not constant; second differences are all $${d2[0]}$ → parabola`;
        } else {
            // Growth or decay, with a varied starting value, so the same five
            // points rarely repeat on a page.
            const base = rc(rng, [2, 3]), k = rc(rng, [1, 2, 3, 5]);
            const decay = rng() < 0.4;
            const pows = xs.map((_, i) => k * base ** i);
            ys = decay ? pows.reverse() : pows;
            worked = decay
                ? `Each $y$ is $\\frac{1}{${base}}$ of the one before (constant ratio) → exponential`
                : `Each $y$ is $${base}$ times the one before (constant ratio) → exponential`;
        }
        // The points are written in the clue (not only in a diagram) so each question's text is unique.
        const pts = xs.map((x, i) => `$(${x}, ${ys[i]})$`).join(', ');
        const ph = rc(rng, [
            `These points all lie on one type of graph: ${pts}. Identify the type of graph.`,
            `Use these points from a table of values to identify the type of graph: ${pts}.`,
            `A table of values gives the points ${pts}. Which type of graph do they lie on?`,
            `Which type of graph passes through all of the points ${pts}?`,
            `The points ${pts} lie on a single graph. Name the type of graph.`,
            `Classify the graph that passes through every one of the points ${pts}.`,
        ]);
        return { clue: ph, answer: type, answerDisplay: type, worked };
    }

    // Hard: multiple choice on a feature of the graph or on the form of the equation.
    const variant = ri(rng, 0, 2);
    if (variant === 0) {
        // Only an exponential has the x-axis as an asymptote and a y-intercept of 1.
        const correct = rc(rng, ['y = 2^x', 'y = 3^x', 'y = 5^x', 'y = 2^{-x}', 'y = 3^{-x}', 'y = (\\frac{1}{2})^x']);
        const pick = _pickN(rng, ['y = x^2 + 1', 'y = 2x + 1', 'y = -x + 1', 'y = x^2 - 1'], 3);
        const stem = rc(rng, [
            'Which equation could describe a curve with a $y$-intercept of $1$ and the $x$-axis as an asymptote?',
            'Which equation has a graph that crosses the $y$-axis at $1$ and approaches the $x$-axis as an asymptote?',
        ]);
        const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: 'Only an exponential ($a^x$) has the $x$-axis as an asymptote; parabolas and lines do not' };
    }
    if (variant === 1) {
        // Only a parabola has a turning point.
        const correct = _quadEq(rc(rng, [1, -1, 2, -2]), ri(rng, -6, 6));
        const pool = ['y = 2^x', 'y = (\\frac{1}{2})^x', 'y = 3x + 2', 'y = -2x + 5', 'y = 10^{-x}'];
        const pick = _pickN(rng, pool, 3);
        const stem = rc(rng, [
            'Which equation describes a graph with a turning point?',
            'Which of these graphs has a maximum or minimum point?',
        ]);
        const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: 'Only a parabola ($ax^2 + c$) has a turning point; exponentials and lines do not' };
    }
    // Which equation is an exponential, including disguised forms with a negative exponent or a fraction base?
    const correct = rc(rng, ['y = 2^{-x}', 'y = (\\frac{1}{2})^x', 'y = 5^x', 'y = 10^{-x}', 'y = 4^x']);
    const pool = ['y = x^2 - 4', 'y = 5x + 2', 'y = x^2 + x', 'y = -3x + 1', 'y = 2x^2'];
    const pick = _pickN(rng, pool, 3);
    const stem = rc(rng, [
        'Which of these is an exponential equation?',
        'Which of these equations describes an exponential relationship?',
    ]);
    const m = mcq(rng, stem, [`$${correct}$`, ...pick.map(p => `$${p}$`)]);
    return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
        worked: 'An exponential has the variable in the power ($a^x$); the others are parabolas or straight lines' };
}

// ---- Identify graph type, Path (MA5-NLI-P-01): cubic, hyperbola, square root and circle,
//      with the Core types mixed in ----
function _identifyGraphPath(rng, diff) {
    // One equal share per graph type: Easy 4 types, Medium 5, Hard 7.
    const KINDS = ['parabola', 'exponential', 'hyperbola', 'straight line', 'cubic', 'square root', 'circle'];
    const type = rc(rng, KINDS.slice(0, diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 7));
    let eq;
    if (type === 'straight line') {
        eq = _lineEq(rc(rng, [1, -1, 2, -2, 3]), ri(rng, -5, 5));
    } else if (type === 'parabola') {
        const a = rc(rng, diff === 'Easy' ? [1, -1] : [1, -1, 2, -2, 3]);
        const c = ri(rng, -5, 5);
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
        if (rng() < 0.4 && diff !== 'Easy') {
            const h = ri(rng, -3, 3);
            const hPart = h > 0 ? `(x - ${h})` : h < 0 ? `(x + ${Math.abs(h)})` : 'x';
            eq = `y = ${aStr}${hPart}^2${cStr}`;
        } else {
            eq = `y = ${aStr}x^2${cStr}`;
        }
    } else if (type === 'exponential') {
        const base = rc(rng, [2, 3, 4, 5, 10]);
        const neg = rng() < 0.3;
        const coeff = diff === 'Hard' && rng() < 0.3 ? rc(rng, [-1, 2, -2]) : null;
        const expPart = neg ? `${base}^{-x}` : `${base}^x`;
        eq = coeff ? `y = ${coeff === -1 ? '-' : coeff}${expPart}` : `y = ${expPart}`;
    } else if (type === 'hyperbola') {
        const k = rc(rng, diff === 'Easy' ? [1, 2, 4, 6] : [-8, -5, -3, -2, 2, 3, 5, 8, 10, 12]);
        eq = `xy = ${k}`;
    } else if (type === 'cubic') {
        const a = rc(rng, [1, -1, 2]);
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        eq = `y = ${aStr}x^3`;
    } else if (type === 'circle') {
        eq = `x^2 + y^2 = ${rc(rng, [4, 9, 16, 25, 36])}`;
    } else {
        eq = rc(rng, ['y = \\sqrt{x}', 'y = -\\sqrt{x}', 'y = \\sqrt{x + 1}']);
    }
    if (diff === 'Hard') {
        // Hard: a claim to check. A student (or label) names the wrong graph type and the
        // answer is the correct type with a reason, so the Medium "identify the type" wording is not used.
        const wrong = rc(rng, KINDS.filter(k => k !== type));
        const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
        const phH = rc(rng, [
            `A student says the graph of $${eq}$ is a ${wrong} graph. Identify the correct type of graph and give a reason.`,
            `Correct this claim: "$${eq}$ is a ${wrong} graph." Name the correct type of graph and give a reason.`,
            `Someone labels the graph of $${eq}$ as a ${wrong} graph. Which type is it really? Give a reason.`,
        ]);
        return { clue: phH, answer: named, answerDisplay: named,
            worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}, not ${_article(wrong)} ${wrong}` };
    }
    const ph = rng() < 0.25
        ? rc(rng, [
            `A scientist models data with $${eq}$. What type of relationship is this?`,
            `An engineer uses $${eq}$ to model a system. Classify the graph type.`,
            `The equation $${eq}$ describes a pattern. What type of curve is it?`,
        ])
        : rc(rng, [
            `Identify the type of graph represented by $${eq}$.`,
            `What type of curve does $${eq}$ represent?`,
            `Name the graph: $${eq}$.`,
            `Classify the relationship: $${eq}$.`,
        ]);
    // Name plus a reason, so the working area stays.
    const named = `${type[0].toUpperCase()}${type.slice(1)}: it has the ${_GRAPH_HINT[type]}.`;
    return { clue: `${ph} Give a reason.`, answer: named, answerDisplay: named,
        worked: `${_GRAPH_HINT[type]} indicates ${_article(type)} ${type}` };
}

// ---- Exponential graphs (MA5-NLI-C-02, Core) ----------------------
// y = a^x and y = (1/a)^x only (k·a^x + c is Path). Facts taught: the
// y-intercept is always 1, the asymptote is y = 0, growth or decay by a
// base, table values, and doubling / tripling in context.
function _exponentialGraph(rng, diff) {
    if (diff === 'Easy') {
        const kind = rc(rng, ['yint', 'asym', 'trend', 'eval']);
        if (kind === 'eval') {
            const b = rc(rng, [2, 3]);
            const xv = rc(rng, [-2, -1, 0, 1, 2, 3]);
            const ph = rc(rng, [
                `Evaluate $y = ${b}^x$ when $x = ${xv}$.`,
                `For $y = ${b}^x$, find $y$ when $x = ${xv}$.`,
                `Find the value of $y$ on the graph of $y = ${b}^x$ when $x = ${xv}$.`,
            ]);
            if (xv < 0) {
                const d = Math.pow(b, -xv);
                return { clue: ph, answer: `1/${d}`, answerDisplay: `$y = \\frac{1}{${d}}$`,
                    worked: `$${b}^{${xv}} = \\frac{1}{${b}^{${-xv}}} = \\frac{1}{${d}}$` };
            }
            const v = Math.pow(b, xv);
            return { clue: ph, answer: String(v), answerDisplay: `$y = ${v}$`,
                worked: `$${b}^{${xv}} = ${v}$` };
        }
        const b = rc(rng, [2, 3, 4, 5, 10]);
        const flip = rng() < 0.5;
        const eqB = flip ? `y = \\left(\\frac{1}{${b}}\\right)^x` : `y = ${b}^x`;
        if (kind === 'yint') {
            return { clue: rc(rng, [
                `State the $y$-intercept of $${eqB}$.`,
                `Find the $y$-intercept of the graph of $${eqB}$.`,
            ]), answer: '1', answerDisplay: '$y = 1$',
                worked: 'Any base to the power $0$ is $1$, so the $y$-intercept is $1$' };
        }
        if (kind === 'asym') {
            return { clue: rc(rng, [
                `State the equation of the horizontal asymptote of $${eqB}$.`,
                `What is the horizontal asymptote of $${eqB}$?`,
                `Find the equation of the asymptote of $${eqB}$.`,
            ]), answer: 'y=0', answerDisplay: '$y = 0$',
                worked: 'The graph approaches the $x$-axis but never touches it, so the asymptote is $y = 0$' };
        }
        // trend: base above 1 rises; base 1/b (below 1) falls
        return { clue: rc(rng, [
            `Is $${eqB}$ increasing or decreasing?`,
            `State whether the graph of $${eqB}$ is increasing or decreasing.`,
            `As $x$ increases, does $${eqB}$ increase or decrease?`,
        ]), answer: flip ? 'decreasing' : 'increasing', answerDisplay: flip ? 'decreasing' : 'increasing',
            worked: flip ? `Base $\\frac{1}{${b}} < 1$, so $y$ falls as $x$ increases`
                         : `Base $${b} > 1$, so $y$ rises as $x$ increases` };
    }

    if (diff === 'Medium') {
        const kind = rc(rng, ['table', 'check', 'growth']);
        if (kind === 'table') {
            const b = rc(rng, [2, 3, 4, 5]);
            const x0 = rc(rng, [0, 1, 2]);
            const xs = [0, 1, 2, 3].map(i => x0 + i);
            const ys = xs.map(x => Math.pow(b, x));
            const miss = rc(rng, [1, 2, 3]);
            const row = ys.map((v, i) => (i === miss ? '?' : String(v))).join(', ');
            return { clue: rc(rng, [
                `Complete the table of values for $y = ${b}^x$. For $x = ${xs.join(', ')}$, the values of $y$ are $${row}$. Find the missing value of $y$.`,
                `The table shows $y = ${b}^x$ for $x = ${xs.join(', ')}$, with $y = ${row}$. What is the missing $y$-value?`,
            ]), answer: String(ys[miss]), answerDisplay: `$y = ${ys[miss]}$`,
                worked: `$${b}^{${xs[miss]}} = ${ys[miss]}$, so the missing $y$-value is $${ys[miss]}$` };
        }
        if (kind === 'check') {
            const b = rc(rng, [2, 3, 4, 5]);
            const x = rc(rng, [1, 2, 3, 4]);
            const bx = Math.pow(b, x);
            const on = rng() < 0.5;
            const y = on ? bx : bx + rc(rng, [1, -1, 2]);
            return { clue: rc(rng, [
                `Does the point $(${x}, ${y})$ lie on the graph of $y = ${b}^x$? Answer yes or no.`,
                `Is $(${x}, ${y})$ a point on $y = ${b}^x$? Answer yes or no.`,
            ]), answer: on ? 'Yes' : 'No', answerDisplay: on ? 'Yes' : 'No',
                worked: `$${b}^{${x}} = ${bx}$, ${on ? `which matches $y = ${y}$` : `which does not equal $${y}$`}` };
        }
        // growth in context: value after n whole periods
        const b = rc(rng, [2, 3]);
        const P = rc(rng, [5, 10, 20, 25, 50, 100]);
        let n = ri(rng, 2, 6);
        while (P * Math.pow(b, n) > 10000) n--;
        const A = P * Math.pow(b, n);
        const verb = b === 2 ? 'doubles' : 'triples';
        const unit = rc(rng, ['hour', 'day', 'year']);
        return { clue: rc(rng, [
            `A colony starts with $${P}$ bacteria and ${verb} every ${unit}. How many bacteria are there after $${n}$ ${unit}s?`,
            `A sample starts with $${P}$ cells and ${verb} each ${unit}. Find the number of cells after $${n}$ ${unit}s.`,
            `A quantity starts at $${P}$ and ${verb} every ${unit}. What is its value after $${n}$ ${unit}s?`,
        ]), answer: String(A), answerDisplay: `$${A}$`,
            worked: `$${P} \\times ${b}^{${n}} = ${A}$` };
    }

    // Hard: compare two curves, find where they meet, find the base from a point,
    // or find when a doubling (or tripling) quantity first exceeds a value.
    const kind = rc(rng, ['compare', 'meet', 'base', 'exceed']);
    if (kind === 'compare' || kind === 'meet') {
        const bases = [2, 3, 4, 5, 10];
        const a = rc(rng, bases);
        let b = rc(rng, bases);
        while (b === a) b = rc(rng, bases);
        const hi = Math.max(a, b), lo = Math.min(a, b);
        if (kind === 'compare') {
            return { clue: rc(rng, [
                `The curves $y = ${a}^x$ and $y = ${b}^x$ both pass through $(0, 1)$. For $x > 0$, which curve is steeper?`,
                `Both $y = ${a}^x$ and $y = ${b}^x$ pass through $(0, 1)$. Which curve rises more steeply for $x > 0$?`,
            ]), answer: `y=${hi}^x`, answerDisplay: `$y = ${hi}^x$`,
                worked: `For $x > 0$ the larger base grows faster, and $${hi} > ${lo}$` };
        }
        return { clue: rc(rng, [
            `Find the coordinates of the point where $y = ${a}^x$ and $y = ${b}^x$ intersect.`,
            `At what point do the graphs of $y = ${a}^x$ and $y = ${b}^x$ meet?`,
        ]), answer: '(0,1)', answerDisplay: '$(0, 1)$',
            worked: 'Both equal $1$ when $x = 0$, since any base to the power $0$ is $1$' };
    }
    if (kind === 'base') {
        const x = rc(rng, [2, 3]);
        const a = x === 2 ? ri(rng, 2, 10) : ri(rng, 2, 6);
        const Y = Math.pow(a, x);
        return { clue: rc(rng, [
            `The curve $y = a^x$ passes through $(${x}, ${Y})$. Find the value of $a$.`,
            `A curve of the form $y = a^x$ passes through $(${x}, ${Y})$. What is $a$?`,
        ]), answer: `a=${a}`, answerDisplay: `$a = ${a}$`,
            worked: `$a^{${x}} = ${Y}$, so $a = ${a}$` };
    }
    // exceed: first whole period at which the quantity is more than T
    const P = rc(rng, [2, 3, 4, 5, 6]);
    const b = rc(rng, [2, 3]);
    const T = rc(rng, [50, 100, 200, 500, 1000, 2000]);
    const unit = rc(rng, ['hour', 'day']);
    const verb = b === 2 ? 'doubles' : 'triples';
    let n = 1;
    while (P * Math.pow(b, n) <= T) n++;
    return { clue: rc(rng, [
        `A culture starts with $${P}$ cells and ${verb} every ${unit}. After how many whole ${unit}s does it first contain more than $${T}$ cells?`,
        `A quantity starts at $${P}$ and ${verb} each ${unit}. Find the smallest whole number of ${unit}s after which the quantity exceeds $${T}$.`,
        `The number of items starts at $${P}$ and ${verb} every ${unit}. How many whole ${unit}s pass before there are more than $${T}$ items?`,
    ]), answer: String(n), answerDisplay: `$${n}$`,
        worked: `$${P} \\times ${b}^{${n - 1}} = ${P * Math.pow(b, n - 1)} \\le ${T}$, but $${P} \\times ${b}^{${n}} = ${P * Math.pow(b, n)} > ${T}$, so $n = ${n}$` };
}

// ---- Non-linear Relationships (Stage 5 new topic) -----------
function genNonLinear(rng, diff, allowedOps) {
    const OPS = ['parabola-features', 'parabola-sketch', 'identify-graph', 'exponential-graph', 'identify-graph-path'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'parabola-features') {
        const hPool = diff === 'Easy' ? [-3, -2, -1, 1, 2, 3, 4] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
        const h = rc(rng, hPool);
        const kRange = diff === 'Easy' ? [-3, 4] : diff === 'Medium' ? [-5, 5] : [-8, 8];
        const k = ri(rng, kRange[0], kRange[1]);
        const xPart = `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})`;
        const kPart = k === 0 ? '' : (k > 0 ? ` + ${k}` : ` - ${Math.abs(k)}`);
        const eq = `${xPart}^2${kPart}`;
        if (diff === 'Easy') {
            const yInt = h * h + k;
            // Alternate between vertex and y-intercept questions
            if (rng() < 0.35) {
                const ph = rng() < 0.3
                    ? `The height of a ball is modelled by $h = ${eq}$ where $x$ is the horizontal distance. Find the $y$-intercept.`
                    : rc(rng, [
                        `Find the $y$-intercept of $y = ${eq}$.`,
                        `What is the $y$-intercept of the parabola $y = ${eq}$?`,
                    ]);
                return {
                    clue: ph, answer: String(yInt), answerDisplay: `$y = ${yInt}$`,
                    worked: `$y\\text{-int: set } x = 0: ${eqChain(`y = (0 ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart}`, `${h * h}${kPart}`, `${yInt}`)}$`,
                    diagram: { type: 'parabola', h, k, a: 1 },
                };
            }
            const ph = rng() < 0.3
                ? `A projectile follows the path $y = ${eq}$. What is the *turning point*?`
                : rc(rng, [
                    `State the *vertex* of the parabola $y = ${eq}$.`,
                    `Find the *vertex* of $y = ${eq}$.`,
                    `What is the *turning point* of $y = ${eq}$?`,
                ]);
            return {
                clue: ph, answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `$y = (x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} \\Rightarrow \\text{vertex} = (${h}, ${k})$`,
                diagram: { type: 'parabola', h, k, a: 1, hideVertexLabel: true },
            };
        }
        if (diff === 'Medium') {
            // Alternate between axis of symmetry, y-intercept, and x-intercepts (factored form)
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                const ph = rc(rng, [
                    `State the *axis of symmetry* of $y = ${eq}$.`,
                    `Find the *axis of symmetry* of the parabola $y = ${eq}$.`,
                ]);
                return {
                    clue: ph, answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
                    worked: `$y = (x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} \\Rightarrow x = ${h}$`,
                    diagram: { type: 'parabola', h, k, a: 1, hideVertexLabel: true },
                };
            }
            if (variant === 1) {
                const yInt = h * h + k;
                const ph = `Find the $y$-intercept of $y = ${eq}$.`;
                return {
                    clue: ph, answer: String(yInt), answerDisplay: `$y = ${yInt}$`,
                    worked: `$y\\text{-int: } y = (0 ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2${kPart} = ${yInt}$`,
                    diagram: { type: 'parabola', h, k, a: 1 },
                };
            }
            // x-intercepts from factored form y = (x-r1)(x-r2)
            const r1 = ri(rng, -5, 5), r2 = ri(rng, -5, 5);
            if (r1 === r2) return genNonLinear(rng, diff, allowedOps);
            const r1Part = r1 > 0 ? `(x - ${r1})` : r1 < 0 ? `(x + ${Math.abs(r1)})` : 'x';
            const r2Part = r2 > 0 ? `(x - ${r2})` : r2 < 0 ? `(x + ${Math.abs(r2)})` : 'x';
            const ph = `Find the $x$-intercepts of $y = ${r1Part}${r2Part}$.`;
            const ans = r1 < r2 ? `x=${r1},x=${r2}` : `x=${r2},x=${r1}`;
            const disp = r1 < r2 ? `$x = ${r1}$ and $x = ${r2}$` : `$x = ${r2}$ and $x = ${r1}$`;
            return {
                clue: ph, answer: ans, answerDisplay: disp,
                worked: `$\\text{Set } y = 0: ${r1Part}${r2Part} = 0 \\Rightarrow x = ${r1} \\text{ or } x = ${r2}$`,
            };
        }
        // Hard: expanded form → find vertex or axis using x = -b/2a
        const a = rc(rng, [1, 1, 2, -1, -2]);
        const bCoeff = -2 * a * h, cCoeff = a * h * h + k;
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const bStr = bCoeff > 0 ? `+ ${bCoeff}x` : bCoeff < 0 ? `- ${Math.abs(bCoeff)}x` : '';
        const cStr = cCoeff === 0 ? '' : (cCoeff > 0 ? ` + ${cCoeff}` : ` - ${Math.abs(cCoeff)}`);
        const hp = h < 0 ? `(${h})` : `${h}`;   // bracket a negative vertex x-value: (−1)², never −1²
        if (rng() < 0.5) {
            const ph = `Find the *axis of symmetry* of $y = ${aStr}x^2 ${bStr}${cStr}$ using $x = -\\dfrac{b}{2a}$.`;
            return {
                clue: ph, answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
                worked: `$x = -\\frac{${bCoeff}}{2 \\times ${a}} = -\\frac{${bCoeff}}{${2 * a}} = ${h}$`,
            };
        }
        const ph = `Find the *vertex* of $y = ${aStr}x^2 ${bStr}${cStr}$ using $x = -\\dfrac{b}{2a}$.`;
        return {
            clue: ph, answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
            worked: `$x = -\\frac{${bCoeff}}{${2 * a}} = ${h}, \\; y = ${a === 1 ? '' : a + '\\times'}${hp}^2 ${bStr.replace('x', `\\times ${hp}`)}${cStr} = ${k}$`,
        };
    }

    if (op === 'parabola-sketch') {
        const aPool = diff === 'Easy' ? [1, -1] : diff === 'Medium' ? [1, -1, 2, -2] : [2, -2, 3, -3, 0.5, -0.5];
        const hPool = diff === 'Easy' ? [-3, -2, -1, 0, 1, 2, 3] : [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
        const [kLo, kHi] = diff === 'Easy' ? [-3, 5] : diff === 'Medium' ? [-6, 6] : [-8, 8];
        const a = rc(rng, aPool);
        const h2 = rc(rng, hPool);
        const k2 = a < 0 ? Math.max(0, ri(rng, kLo, kHi)) : ri(rng, kLo, kHi);
        const opens = a > 0 ? 'upward' : 'downward';
        const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
        const xPart = h2 === 0 ? 'x' : `(x ${h2 > 0 ? `- ${h2}` : `+ ${Math.abs(h2)}`})`;
        const kPart = k2 === 0 ? '' : (k2 > 0 ? ` + ${k2}` : ` - ${Math.abs(k2)}`);
        const eq = `${aStr}${xPart}^2${kPart}`;
        const yIntercept = a * h2 * h2 + k2;
        // y-intercept working substitutes x = 0 (not x = h): (0 - h)² for a shifted vertex
        const at0 = h2 === 0 ? '0' : `(0 ${h2 > 0 ? `- ${h2}` : `+ ${-h2}`})`;
        if (diff === 'Hard') {
            const ph = rc(rng, [
                `For $y = ${eq}$, state the vertex, direction it opens, and $y$-intercept.`,
                `Describe the key features of $y = ${eq}$: vertex, direction, and $y$-intercept.`,
                `For $y = ${eq}$, state the vertex, whether it has a maximum or minimum, and the $y$-intercept.`,
            ]);
            // The key answers every wording above: the turning point is a minimum when the
            // parabola opens upward (a > 0) and a maximum when it opens downward.
            const maxMin = a > 0 ? 'minimum' : 'maximum';
            const answerDisplay = `Vertex $(${h2}, ${k2})$, ${maxMin} (opens ${opens}), $y$-int $${yIntercept}$`;
            const answer = `(${h2},${k2}) ${maxMin} (opens ${opens}), y=${yIntercept}`;
            return { clue: ph, answer, answerDisplay, diagram: { type: 'parabola', h: h2, k: k2, a, hideVertexLabel: true },
                worked: `$\\text{Vertex } (${h2}, ${k2}), \\text{ opens ${opens} (${maxMin})}. \\text{Set } x = 0: y = ${a === 1 ? '' : a === -1 ? '-' : a + ' \\times '}${at0}^2${kPart} = ${yIntercept}$` };
        }
        const ph = rc(rng, [
            `For $y = ${eq}$, state the vertex and direction it opens.`,
            `State the vertex and concavity of $y = ${eq}$.`,
        ]);
        const answerDisplay = `Vertex $(${h2}, ${k2})$, opens ${opens}`;
        const answer = `(${h2},${k2})${opens[0].toUpperCase()}`;
        return { clue: ph, answer, answerDisplay, diagram: { type: 'parabola', h: h2, k: k2, a, hideVertexLabel: true }, worked: `Vertex $= (${h2}, ${k2})$, $a ${a > 0 ? '>' : '<'} 0$ so opens ${opens}` };
    }

    if (op === 'identify-graph') return _identifyGraphCore(rng, diff);
    if (op === 'identify-graph-path') return _identifyGraphPath(rng, diff);
    if (op === 'exponential-graph') return _exponentialGraph(rng, diff);

    return null;
}

// ============================================================
// PROBABILITY
// ============================================================
// Worked line for a prime factorisation: the division ladder, or the count of
// divisions by each prime when the ladder would run past one printed line.
function _primeLadder(n, f, tex) {
    const steps = [];
    let m = n;
    for (const { p, e } of f) for (let i = 0; i < e; i++) { if (m !== p) steps.push(`${m} \\div ${p} = ${m / p}`); m /= p; }
    if (steps.length <= 4) return `$${steps.join(',\\ ')}$ (prime), so $${n} = ${tex}$`;
    const times = ['once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times'];
    return `Divide by ${f.map(({ p, e }) => `$${p}$ ${times[e - 1]}`).join(', ')}, so $${n} = ${tex}$`;
}

function genProbability(rng, diff, allowedOps) {
    const OPS = ['theoretical', 'experimental', 'complementary', 'multi-event', 'replacement',
                 'conditional', 'venn', 'two-way'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    // simplified-fraction answer fields for a favourable / total pair (always a proper fraction)
    const pf = (fav, tot) => {
        const s = simplify(fav, tot);
        return { s, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$` };
    };

    // ---- conditional probability P(A|B) = n(A∩B)/n(B)  (MA5-PRO-P-01) ----
    // Easy: read a two-way table; Medium: counts in a group (both P(A|B) and P(B|A));
    // Hard: "given not", or conditional from probabilities.
    if (op === 'conditional') {
        if (diff === 'Easy') {
            const [A, B] = rc(rng, [['netball', 'basketball'], ['soccer', 'cricket'], ['tennis', 'swimming'], ['hockey', 'volleyball']]);
            const both = ri(rng, 4, 12), onlyA = ri(rng, 3, 12), onlyB = ri(rng, 3, 12), none = ri(rng, 3, 12);
            const T = both + onlyA + onlyB + none;
            const aGivenB = rng() < 0.5;            // P(A|B) or P(B|A)
            const [given, find] = aGivenB ? [B, A] : [A, B];
            const nGiven = aGivenB ? both + onlyB : both + onlyA;
            const p = pf(both, nGiven);
            const lead = rc(rng, [
                `In a year group of $${T}$ students, the two-way table shows how many play ${A} and ${B}.`,
                `The two-way table shows how many of the $${T}$ students in a year group play ${A} and ${B}.`,
                `A year group of $${T}$ students was asked which sports they play. The two-way table shows how many play ${A} and ${B}.`,
            ]);
            return { clue: `${lead} Given that a student plays ${given}, find the probability that they also play ${find}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `Only the ${nGiven} students who play ${given} count: $P = \\frac{${both}}{${nGiven}} = \\frac{${p.s.n}}{${p.s.d}}$`,
                diagram: { type: 'table', essential: true, head: ['', cap(B), `Not ${B}`, 'Total'],
                    rows: [[cap(A), both, onlyA, both + onlyA], [`Not ${A}`, onlyB, none, onlyB + none], ['Total', both + onlyB, onlyA + none, T]] } };
        }
        const [subjA, subjB] = rc(rng, [['History', 'Geography'], ['Music', 'Art'], ['French', 'Spanish'], ['Science', 'Drama']]);
        let total, both, nA, nB;
        do {
            total = rc(rng, [80, 100, 120, 150]);
            both = ri(rng, 10, 25);
            nA = both + ri(rng, 10, 30); nB = both + ri(rng, 10, 30);
        } while (nA + nB - both >= total);
        const venn = { type: 'venn', labels: [subjA, subjB], total, sets: { a: nA, b: nB }, regions: { a: '?', ab: both, b: '?', out: '?' } };
        const intro = `In a group of $${total}$ students, $${nA}$ study ${subjA}, $${nB}$ study ${subjB}, and $${both}$ study both.`;
        if (diff === 'Medium') {
            const aGivenB = rng() < 0.5;
            const [given, find, nGiven] = aGivenB ? [subjB, subjA, nB] : [subjA, subjB, nA];
            const p = pf(both, nGiven);
            return { clue: `${intro} Given that a student studies ${given}, find the probability that they also study ${find}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `$P = \\frac{n(\\text{both})}{n(${given})} = \\frac{${both}}{${nGiven}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: venn };
        }
        if (rng() < 0.5) {
            // given NOT: P(A | B′) = n(A only) / n(not B)
            const aGivenNotB = rng() < 0.5;
            const [given, find, nGiven, nFind] = aGivenNotB ? [subjB, subjA, nB, nA] : [subjA, subjB, nA, nB];
            const fav = nFind - both, tot = total - nGiven;
            const p = pf(fav, tot);
            return { clue: `${intro} Given that a student does *not* study ${given}, find the probability that they study ${find}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `Not ${given}: $${total} - ${nGiven} = ${tot}$; ${find} only: $${nFind} - ${both} = ${fav}$; $P = \\frac{${fav}}{${tot}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: venn };
        }
        // from probabilities (hundredths): P(A), P(B), P(A∩B)
        let a, b, ab, tries = 0;
        do {
            a = 5 * ri(rng, 4, 18); b = 5 * ri(rng, 4, 18); ab = 5 * ri(rng, 1, Math.min(a, b) / 5 - 1); tries++;
        } while (tries < 200 && (a + b - ab > 100 || ab >= Math.min(a, b)));
        if (tries >= 200) { a = 60; b = 50; ab = 30; }
        const dec = (v) => String(v / 100);
        const bGivenA = rng() < 0.5;
        const [num, den] = [ab, bGivenA ? a : b];
        const p = pf(num, den);
        return { clue: `Events $A$ and $B$ have $P(A) = ${dec(a)}$, $P(B) = ${dec(b)}$ and $P(A \\cap B) = ${dec(ab)}$. Given that ${bGivenA ? '$A$' : '$B$'} has occurred, find the probability that ${bGivenA ? '$B$' : '$A$'} also occurs.`,
            answer: p.answer, answerDisplay: p.answerDisplay,
            worked: `$P(${bGivenA ? 'B|A' : 'A|B'}) = \\frac{P(A \\cap B)}{P(${bGivenA ? 'A' : 'B'})} = \\frac{${dec(ab)}}{${dec(den)}} = \\frac{${p.s.n}}{${p.s.d}}$` };
    }

    // ---- Venn diagrams: Easy read a region; Medium union / complement / "but not";
    // Hard conditional probability read from the diagram ----
    if (op === 'venn') {
        let total, both, nA, nB;
        do {
            total = rc(rng, [50, 80, 100, 120]);
            both = ri(rng, 8, 20);
            nA = both + ri(rng, 10, 25); nB = both + ri(rng, 10, 25);
        } while (nA + nB - both >= total);
        const union = nA + nB - both;
        const onlyA = nA - both, onlyB = nB - both, out = total - union;
        const labelA = rc(rng, ['football', 'tennis', 'coffee', 'maths']);
        const labelB = rc(rng, ['basketball', 'cricket', 'tea', 'science']);
        const full = { type: 'venn', essential: true, labels: [cap(labelA), cap(labelB)], total, regions: { a: onlyA, ab: both, b: onlyB, out } };
        const partial = { type: 'venn', labels: [cap(labelA), cap(labelB)], total, sets: { a: nA, b: nB }, regions: { a: '?', ab: both, b: '?', out: '?' } };
        const survey = `The Venn diagram shows the results of a survey of $${total}$ people.`;
        if (diff === 'Easy') {
            // read the count straight off the diagram
            const asks = [
                { d: `likes ${labelA} *only*`, v: onlyA }, { d: `likes ${labelB} *only*`, v: onlyB },
                { d: `likes *both*`, v: both }, { d: `likes *neither*`, v: out },
                { d: `likes ${labelA} (in total)`, v: nA },
            ];
            const pick = rc(rng, asks);
            const p = pf(pick.v, total);
            return { clue: `${survey} Find the probability that a person chosen at random ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `$P = \\frac{${pick.v}}{${total}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: full };
        }
        if (diff === 'Medium') {
            const asks = [
                { d: `likes ${labelA} *or* ${labelB}`, v: union, w: `$n(A \\cup B) = ${nA} + ${nB} - ${both} = ${union}$` },
                { d: `likes *neither* ${labelA} *nor* ${labelB}`, v: out, w: `$n(A \\cup B) = ${union}$, so neither $= ${total} - ${union} = ${out}$` },
                { d: `does *not* like ${labelA}`, v: total - nA, w: `$n(A') = ${total} - ${nA} = ${total - nA}$` },
                { d: `likes ${labelB} but *not* ${labelA}`, v: onlyB, w: `$n(B \\cap A') = ${nB} - ${both} = ${onlyB}$` },
            ];
            const pick = rc(rng, asks);
            const p = pf(pick.v, total);
            const work = `${pick.w}; $P = \\frac{${pick.v}}{${total}} = \\frac{${p.s.n}}{${p.s.d}}$`;
            if (rng() < 0.5) {
                return { clue: `${survey} Find the probability that a person chosen at random ${pick.d}.`,
                    answer: p.answer, answerDisplay: p.answerDisplay, worked: work, diagram: full };
            }
            return { clue: `In a survey of $${total}$ people, $${nA}$ like ${labelA}, $${nB}$ like ${labelB}, and $${both}$ like both. Find the probability that a person chosen at random ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay, worked: work, diagram: partial };
        }
        // Hard: conditional probability from the Venn diagram
        const kind = ri(rng, 0, 2);
        let clue, fav, tot, why;
        if (kind === 0) {
            clue = `Given that a person likes ${labelA}, find the probability that they also like ${labelB}.`;
            fav = both; tot = nA; why = `The ${nA} people who like ${labelA} form the new sample space.`;
        } else if (kind === 1) {
            clue = `Given that a person likes ${labelB}, find the probability that they also like ${labelA}.`;
            fav = both; tot = nB; why = `The ${nB} people who like ${labelB} form the new sample space.`;
        } else {
            clue = `Given that a person does *not* like ${labelB}, find the probability that they like ${labelA}.`;
            fav = onlyA; tot = onlyA + out; why = `Outside ${cap(labelB)}: $${onlyA} + ${out} = ${tot}$ people.`;
        }
        const p = pf(fav, tot);
        return { clue: `${survey} ${clue}`,
            answer: p.answer, answerDisplay: p.answerDisplay,
            worked: `${why} $P = \\frac{${fav}}{${tot}} = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: full };
    }

    // ---- two-way tables: Easy a single cell; Medium "or" / complement; Hard "given that" ----
    if (op === 'two-way') {
        const bt = ri(rng, 8, 18), bn = ri(rng, 5, 15);   // boys tennis / not
        const gt = ri(rng, 6, 16), gn = ri(rng, 5, 15);   // girls tennis / not
        const total = bt + bn + gt + gn;
        const table = { type: 'table', essential: true, head: ['', 'Plays tennis', 'Does not', 'Total'],
            rows: [['Boys', bt, bn, bt + bn], ['Girls', gt, gn, gt + gn], ['Total', bt + gt, bn + gn, total]] };
        // The total sits in the clue so each question's text is unique (the
        // table alone carries the numbers); several leads vary the context.
        const lead = rc(rng, [
            `The two-way table shows how many of the $${total}$ students in a class play tennis.`,
            `$${total}$ students in a class were asked whether they play tennis. The two-way table shows the results.`,
            `A class of $${total}$ students was surveyed about tennis, and the results are in the two-way table.`,
            `The two-way table records $${total}$ students from one class and whether each one plays tennis.`,
        ]);
        if (diff === 'Easy') {
            const cells = [
                { d: `a *boy who plays tennis*`, v: bt },
                { d: `a *girl who plays tennis*`, v: gt },
                { d: `a *boy who does not play tennis*`, v: bn },
                { d: `a student who *plays tennis*`, v: bt + gt },
            ];
            const pick = rc(rng, cells);
            const p = pf(pick.v, total);
            return { clue: `${lead} A student is chosen at random. Find the probability of choosing ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `Total $= ${total}$; $${eqChain('P', `\\frac{${pick.v}}{${total}}`, `\\frac{${p.s.n}}{${p.s.d}}`)}$`, diagram: table };
        }
        if (diff === 'Medium') {
            const cells = [
                { d: `a student who is a *boy or plays tennis*`, v: bt + bn + gt, w: `Boys $${bt + bn}$ + girls who play $${gt}$` },
                { d: `a student who is a *girl or does not play tennis*`, v: gt + gn + bn, w: `Girls $${gt + gn}$ + boys who do not play $${bn}$` },
                { d: `a student who does *not* play tennis`, v: bn + gn, w: `$${bn} + ${gn}$` },
                { d: `a *girl*`, v: gt + gn, w: `$${gt} + ${gn}$` },
            ];
            const pick = rc(rng, cells);
            const p = pf(pick.v, total);
            return { clue: `${lead} A student is chosen at random. Find the probability of choosing ${pick.d}.`,
                answer: p.answer, answerDisplay: p.answerDisplay,
                worked: `${pick.w} $= ${pick.v}$ out of $${total}$: $P = \\frac{${p.s.n}}{${p.s.d}}$`, diagram: table };
        }
        const cond = [
            { c: 'Given that a student plays tennis, find the probability that the student is a girl.', fav: gt, tot: bt + gt },
            { c: 'Given that a student is a girl, find the probability that the student plays tennis.', fav: gt, tot: gt + gn },
            { c: 'Given that a student is a boy, find the probability that the student does not play tennis.', fav: bn, tot: bt + bn },
            { c: 'Given that a student does not play tennis, find the probability that the student is a boy.', fav: bn, tot: bn + gn },
        ];
        const pick = rc(rng, cond);
        const p = pf(pick.fav, pick.tot);
        return { clue: `${lead} ${pick.c}`,
            answer: p.answer, answerDisplay: p.answerDisplay,
            worked: `Restrict to the given group of $${pick.tot}$ students: $${eqChain('P', `\\frac{${pick.fav}}{${pick.tot}}`, `\\frac{${p.s.n}}{${p.s.d}}`)}$`, diagram: table };
    }

    // ---- experimental / relative frequency (MA4-PRO-C-01) ----
    if (op === 'experimental') {
        const outcomes = diff === 'Easy'
            ? [['Heads', 'Tails'], ['Win', 'Lose'], ['Red', 'Blue']]
            : [['Red', 'Blue', 'Green'], ['1', '2', '3', '4'], ['A', 'B', 'C', 'D']];
        const labels = rc(rng, outcomes);
        const lo = diff === 'Easy' ? 3 : diff === 'Medium' ? 8 : 12;
        const hi = diff === 'Easy' ? 20 : diff === 'Medium' ? 50 : 90;
        const freqs = labels.map(() => ri(rng, lo, hi));
        const total = freqs.reduce((a, b) => a + b, 0);
        const i = ri(rng, 0, labels.length - 1);
        const fav = freqs[i];
        const tableRows = labels.map((l, k) => `${l}: $${freqs[k]}$`).join(', ');
        if (diff === 'Hard') {
            // Hard: reverse (find the number of trials from a given relative frequency) or
            // multi-step (update the relative frequency after more trials). Neither is the
            // Medium table or expected-count wording.
            if (rng() < 0.5) {
                let q = ri(rng, 2, 9), p = ri(rng, 1, q - 1), guard = 0;
                while (simplify(p, q).d !== q && guard++ < 50) { q = ri(rng, 2, 9); p = ri(rng, 1, q - 1); }
                const k = ri(rng, 3, 15);
                const trials = q * k, count = p * k;
                const phR = rc(rng, [
                    `In an experiment, the outcome "${labels[i]}" occurred $${count}$ times. Its relative frequency was $\\frac{${p}}{${q}}$. How many trials were carried out altogether?`,
                    `"${labels[i]}" came up $${count}$ times in an experiment. If its relative frequency was $\\frac{${p}}{${q}}$, find the total number of trials.`,
                    `A relative frequency of $\\frac{${p}}{${q}}$ was recorded for "${labels[i]}", which occurred $${count}$ times. Find the number of trials in the experiment.`,
                ]);
                return {
                    clue: phR,
                    answer: String(trials),
                    answerDisplay: `$${trials}$`,
                    worked: `Total $= \\frac{${count}}{\\frac{${p}}{${q}}} = ${count} \\times \\frac{${q}}{${p}} = ${trials}$ trials`,
                };
            }
            const N = ri(rng, 2, 6) * 10, M = ri(rng, 1, N - 1);
            const T2 = total + N, F2 = fav + M;
            const sH = simplify(F2, T2);
            const phU = rc(rng, [
                `"${labels[i]}" occurred $${fav}$ times in $${total}$ trials. In $${N}$ more trials it occurred $${M}$ more times. Find the overall relative frequency of "${labels[i]}" as a fraction in simplest form.`,
                `After $${total}$ trials, "${labels[i]}" had appeared $${fav}$ times. A further $${N}$ trials produced $${M}$ more "${labels[i]}". Give the new relative frequency as a fraction in simplest form.`,
                `An experiment has run $${total}$ trials, with "${labels[i]}" appearing $${fav}$ times. Then $${N}$ more trials are done and "${labels[i]}" appears $${M}$ times. Write the overall relative frequency as a simplified fraction.`,
            ]);
            return {
                clue: phU,
                answer: fracStr(sH.n, sH.d),
                answerDisplay: `$\\frac{${sH.n}}{${sH.d}}$`,
                worked: `New total $= ${total} + ${N} = ${T2}$; new frequency $= ${fav} + ${M} = ${F2}$; $\\frac{${F2}}{${T2}} = \\frac{${sH.n}}{${sH.d}}$`,
            };
        }
        if (diff !== 'Easy' && rng() < 0.5) {
            // expected count in N further trials using the relative frequency
            const N = ri(rng, 2, 6) * 100;
            const expected = Math.round((fav / total) * N);
            return {
                clue: `An experiment was repeated $${total}$ times with these results — ${tableRows}. Based on this, how many times would you *expect* "${labels[i]}" in the next $${N}$ trials? Give your answer to the nearest whole number.`,
                answer: String(expected),
                answerDisplay: `$${expected}$`,
                worked: `Relative frequency $= \\frac{${fav}}{${total}}$, so expected $= \\frac{${fav}}{${total}} \\times ${N} \\approx ${expected}$`,
            };
        }
        const s = simplify(fav, total);
        return {
            clue: `An experiment was repeated $${total}$ times with these results — ${tableRows}. Find the *relative frequency* (experimental probability) of "${labels[i]}".`,
            answer: fracStr(s.n, s.d),
            answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `Relative frequency $${eqChain('= \\frac{\\text{frequency}}{\\text{total}}', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
        };
    }

    if (op === 'theoretical') {
        if (diff === 'Easy') {
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                const fav = ri(rng, 1, 5), other = ri(rng, 2, 8);
                const total = fav + other;
                const colour = rc(rng, ['red', 'blue', 'green', 'yellow', 'purple']);
                const other_colour = rc(rng, ['blue', 'green', 'orange', 'white'].filter(c => c !== colour));
                const s = simplify(fav, total);
                const ph = rc(rng, [
                    `A bag contains $${fav}$ ${colour} and $${other}$ ${other_colour} marbles. Find the probability of picking a ${colour} marble.`,
                    fav === 1
                        ? `There is $1$ ${colour} marble and there are $${other}$ ${other_colour} marbles in a bag. Find the probability of selecting a ${colour} marble.`
                        : `There are $${fav}$ ${colour} and $${other}$ ${other_colour} marbles in a bag. Find the probability of selecting a ${colour} marble.`,
                ]);
                return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                    worked: `$${fav}$ of the $${total}$ marbles ${fav === 1 ? 'is' : 'are'} ${colour}: $${eqChain('P', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
            }
            if (variant === 1) {
                const sides = rc(rng, [6, 8, 10]);
                const target = rc(rng, ['even', 'odd', 'greater than 3', 'less than 4']);
                let fav;
                if (target === 'even') fav = Math.floor(sides / 2);
                else if (target === 'odd') fav = Math.ceil(sides / 2);
                else if (target === 'greater than 3') fav = sides - 3;
                else fav = 3;
                const s = simplify(fav, sides);
                const spin = rng() < 0.5;
                const ph = spin
                    ? `A spinner has $${sides}$ equal sections numbered 1 to $${sides}$. Find P(${target}).`
                    : `A fair $${sides}$-sided die is rolled. Find P(${target}).`;
                return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                    worked: `$${fav}$ of the $${sides}$ equally likely numbers ${fav === 1 ? 'is' : 'are'} ${target}: $${eqChain('P', `\\frac{${fav}}{${sides}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
                    diagram: spin ? { type: 'spinner', sectors: Array.from({ length: sides }, (_, i) => ({ label: i + 1 })) } : undefined };
            }
            // Coin / simple spinner
            const sections = rc(rng, [4, 5, 6, 8]);
            const chosen = ri(rng, 1, sections - 1);
            const s = simplify(chosen, sections);
            const shadedVersion = rng() < 0.5;
            const ph = shadedVersion
                ? `A spinner has $${sections}$ equal sections, $${chosen}$ of which ${chosen === 1 ? 'is' : 'are'} shaded. Find the probability of landing on a shaded section.`
                : `A wheel is divided into $${sections}$ equal parts. $${chosen}$ ${chosen === 1 ? 'is' : 'are'} coloured red. What is the probability of spinning red?`;
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${chosen}$ of the $${sections}$ equal ${shadedVersion ? 'sections' : 'parts'} ${chosen === 1 ? 'is' : 'are'} ${shadedVersion ? 'shaded' : 'red'}: $${eqChain('P', `\\frac{${chosen}}{${sections}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
                diagram: { type: 'spinner', sectors: Array.from({ length: sections }, (_, i) => ({ label: '', color: i < chosen ? (shadedVersion ? 'grey' : 'red') : 'white' })) } };
        }
        if (diff === 'Medium') {
            const variant = ri(rng, 0, 2);
            if (variant <= 1) {
                const sides = rc(rng, [6, 8, 10, 12, 20]);
                const target = rc(rng, ['even', 'odd', 'greater than 4', 'a prime', 'less than 5', 'a multiple of 3', 'a multiple of 5', 'a perfect square']);
                let fav;
                const nums = Array.from({ length: sides }, (_, i) => i + 1);
                if (target === 'even') fav = nums.filter(n => n % 2 === 0).length;
                else if (target === 'odd') fav = nums.filter(n => n % 2 === 1).length;
                else if (target === 'greater than 4') fav = sides - 4;
                else if (target === 'a prime') fav = nums.filter(n => [2, 3, 5, 7, 11, 13, 17, 19].includes(n)).length;
                else if (target === 'less than 5') fav = 4;
                else if (target === 'a multiple of 3') fav = nums.filter(n => n % 3 === 0).length;
                else if (target === 'a multiple of 5') fav = nums.filter(n => n % 5 === 0).length;
                else fav = nums.filter(n => [1, 4, 9, 16].includes(n)).length;
                if (fav <= 0 || fav >= sides) return genProbability(rng, diff, allowedOps);
                const s = simplify(fav, sides);
                const phs = [
                    `A fair $${sides}$-sided die is rolled. Find P(${target}).`,
                    `Roll a fair $${sides}$-sided die numbered 1 to $${sides}$. What is P(${target})?`,
                    `A spinner has $${sides}$ equal sections numbered 1 to $${sides}$. Find P(${target}).`,
                ];
                const phIdx = ri(rng, 0, phs.length - 1);
                return { clue: phs[phIdx], answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                    worked: `$${eqChain('P', `\\frac{${fav}}{${sides}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
                    diagram: phIdx === 2 && sides <= 12 ? { type: 'spinner', sectors: Array.from({ length: sides }, (_, i) => ({ label: i + 1 })) } : undefined };
            }
            // 3-colour bag
            const c1 = ri(rng, 2, 7), c2 = ri(rng, 2, 7), c3 = ri(rng, 1, 6);
            const total = c1 + c2 + c3;
            const colours = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
            const col = rc(rng, colours);
            const others = colours.filter(c => c !== col);
            const col2 = rc(rng, others);
            const col3 = rc(rng, others.filter(c => c !== col2));
            const target = rc(rng, [col, `not ${col2}`, `${col} or ${col3}`]);
            let fav;
            if (target === col) fav = c1;
            else if (target === `not ${col2}`) fav = total - c2;
            else fav = c1 + c3;
            const s = simplify(fav, total);
            const ph = rc(rng, [
                `A bag has $${c1}$ ${col}, $${c2}$ ${col2} and $${c3}$ ${col3} marbles. Find P(${target}).`,
                `There are $${c1}$ ${col}, $${c2}$ ${col2} and $${c3}$ ${col3} balls in a bag. What is P(${target})?`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Hard
        const form = ri(rng, 0, 3);
        if (form === 0) {
            const cond = rc(rng, ['a face card', 'a number card (2–10)', 'a card less than 5', 'an ace or king',
                'a red face card', 'a black number card', 'a heart', 'a card greater than 9']);
            let fav;
            if (cond === 'a face card') fav = 12;
            else if (cond === 'a number card (2–10)') fav = 36;
            else if (cond === 'a card less than 5') fav = 12;
            else if (cond === 'an ace or king') fav = 8;
            else if (cond === 'a red face card') fav = 6;
            else if (cond === 'a black number card') fav = 18;
            else if (cond === 'a heart') fav = 13;
            else fav = 16;
            const total = 52;
            const s = simplify(fav, total);
            const ph = rc(rng, [
                `A standard deck of 52 cards is shuffled. Find P(drawing ${cond}).`,
                `One card is drawn from a standard 52-card deck. What is P(${cond})?`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${fav}}{52}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        if (form === 1) {
            const c1 = ri(rng, 2, 8), c2 = ri(rng, 2, 8), c3 = ri(rng, 2, 6), c4 = ri(rng, 1, 5);
            const total = c1 + c2 + c3 + c4;
            const colours = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
            const col = rc(rng, colours), col2 = rc(rng, colours.filter(c => c !== col));
            const col3 = rc(rng, colours.filter(c => c !== col && c !== col2));
            const col4 = rc(rng, colours.filter(c => c !== col && c !== col2 && c !== col3));
            const target = rc(rng, [`not ${col}`, `${col2} or ${col3}`]);
            let fav;
            if (target === `not ${col}`) fav = total - c1;
            else fav = c2 + c3;
            const s = simplify(fav, total);
            const ph = `A bag has $${c1}$ ${col}, $${c2}$ ${col2}, $${c3}$ ${col3} and $${c4}$ ${col4} marbles. Find P(${target}).`;
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${fav}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        if (form === 2) {
            const sides = rc(rng, [8, 10, 12, 20]);
            const cond = rc(rng, ['even and greater than 6', 'odd and less than 8', 'a prime greater than 5',
                'a multiple of 4', 'odd or greater than 10', 'even and a multiple of 3']);
            let fav;
            const nums = Array.from({ length: sides }, (_, i) => i + 1);
            if (cond === 'even and greater than 6') fav = nums.filter(n => n % 2 === 0 && n > 6).length;
            else if (cond === 'odd and less than 8') fav = nums.filter(n => n % 2 === 1 && n < 8).length;
            else if (cond === 'a prime greater than 5') fav = nums.filter(n => [7, 11, 13, 17, 19].includes(n)).length;
            else if (cond === 'a multiple of 4') fav = nums.filter(n => n % 4 === 0).length;
            else if (cond === 'odd or greater than 10') fav = nums.filter(n => n % 2 === 1 || n > 10).length;
            else fav = nums.filter(n => n % 2 === 0 && n % 3 === 0).length;
            if (fav <= 0 || fav >= sides) return genProbability(rng, diff, allowedOps);
            const s = simplify(fav, sides);
            const ph = rc(rng, [
                `A fair $${sides}$-sided die is rolled. Find P(${cond}).`,
                `A spinner has $${sides}$ equal sections numbered 1 to $${sides}$. Find P(${cond}).`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${fav}}{${sides}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // form 3: frequency table
        const outcomes = ri(rng, 3, 5);
        const freqs = Array.from({ length: outcomes }, () => ri(rng, 3, 15));
        const total = freqs.reduce((a, b) => a + b, 0);
        const idx = ri(rng, 0, outcomes - 1);
        const labels = ['A', 'B', 'C', 'D', 'E'].slice(0, outcomes);
        const freqStr = labels.map((l, i) => `${l}: $${freqs[i]}$`).join(', ');
        const s = simplify(freqs[idx], total);
        const ph = `In an experiment, the outcomes and frequencies are: ${freqStr}. Find P(${labels[idx]}).`;
        return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `$${eqChain('P', `\\frac{${freqs[idx]}}{${total}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
    }

    if (op === 'complementary') {
        if (diff === 'Easy') {
            const denoms = [3, 4, 5, 6, 8, 10];
            const d = rc(rng, denoms);
            const n = ri(rng, 1, d - 1);
            const s = simplify(n, d);
            const compS = simplify(d - n, d);
            const events = ['winning', 'rain', 'rolling a 6', 'picking red'];
            const event = rc(rng, events);
            const ph = rc(rng, [
                `The probability of ${event} is $\\frac{${s.n}}{${s.d}}$. Find the probability of NOT ${event}.`,
                `If the probability of ${event} is $\\frac{${s.n}}{${s.d}}$, what is the probability that it does not happen?`,
            ]);
            return { clue: ph, answer: fracStr(compS.n, compS.d), answerDisplay: `$\\frac{${compS.n}}{${compS.d}}$`,
                worked: `$P(\\text{not}) = 1 - \\frac{${s.n}}{${s.d}} = \\frac{${compS.n}}{${compS.d}}$` };
        }
        if (diff === 'Medium') {
            const variant = ri(rng, 0, 2);
            if (variant === 0) {
                // Percentage form
                const pct = ri(rng, 5, 19) * 5;
                const compPct = 100 - pct;
                const event = rc(rng, ['rain tomorrow', 'passing the test', 'a bus arriving on time', 'winning the game', 'a defective item']);
                const ph = rc(rng, [
                    `The probability of ${event} is $${pct}$%. What is the probability it does *not* happen?`,
                    `P(${event}) $= ${pct}$%. Find P(not ${event}).`,
                ]);
                return { clue: ph, answer: `${compPct}%`, answerDisplay: `$${compPct}$%`,
                    worked: `$P(\\text{not}) = 100\\% - ${pct}\\% = ${compPct}\\%$` };
            }
            if (variant === 1) {
                // Decimal form
                const dec = ri(rng, 1, 9) / 10;
                const compDec = round(1 - dec, 1);
                const event = rc(rng, ['rain', 'winning', 'selecting a blue marble', 'a defective item']);
                const ph = rc(rng, [
                    `P(${event}) $= ${dec}$. Find P(not ${event}).`,
                    `The probability of ${event} is $${dec}$. What is the probability it does *not* occur?`,
                ]);
                return { clue: ph, answer: String(compDec), answerDisplay: `$${compDec}$`,
                    worked: `$P(\\text{not}) = 1 - ${dec} = ${compDec}$` };
            }
            // Fraction form with word problem
            const d = rc(rng, [5, 6, 8, 10, 12]);
            const n = ri(rng, 1, d - 1);
            const s = simplify(n, d);
            const compS = simplify(d - n, d);
            const ph = rc(rng, [
                `A bag has $${d}$ marbles and $${n}$ are red. A marble is drawn at random. Find the probability it is *not* red.`,
                `$${n}$ out of $${d}$ students passed. Find the probability a randomly selected student did *not* pass.`,
            ]);
            return { clue: ph, answer: fracStr(compS.n, compS.d), answerDisplay: `$\\frac{${compS.n}}{${compS.d}}$`,
                worked: `$P(\\text{not}) = 1 - \\frac{${s.n}}{${s.d}} = \\frac{${compS.n}}{${compS.d}}$` };
        }
        // Hard: "at least one" using complementary method, or two-step
        if (rng() < 0.4) {
            // "At least one" in repeated trials
            const n = rc(rng, [2, 3]);
            const d = rc(rng, [4, 5, 6]);
            // success numerator coprime with d, so "$\frac{d-pFail}{d}$" in the clue is simplest
            const pFail = d - coprimeNum(rng, d);
            const sFail = simplify(pFail, d);
            const pNone = Math.pow(pFail / d, n);
            const pAtLeast = round(1 - pNone, 4);
            const failFrac = `\\frac{${sFail.n}}{${sFail.d}}`;
            const ph = rc(rng, [
                `A coin has P(heads) $= \\frac{${d - pFail}}{${d}}$. It is tossed $${n}$ times. Find P(*at least one* head). Round to 4 d.p.`,
                `The probability of success is $\\frac{${d - pFail}}{${d}}$ per trial. In $${n}$ trials, find P(at least one success). Round to 4 d.p.`,
            ]);
            return { clue: ph, answer: String(pAtLeast), answerDisplay: `$${pAtLeast}$`,
                worked: `$P(\\text{at least 1}) = 1 - (${failFrac})^{${n}} = 1 - ${round(pNone, 4)} = ${pAtLeast}$` };
        }
        const d = rc(rng, [10, 12, 15, 20, 25, 50, 100]);
        const n = ri(rng, 1, d - 1);
        const s = simplify(n, d);
        const compS = simplify(d - n, d);
        const events = ['winning', 'rain tomorrow', 'passing the test', 'a bus arriving on time', 'a defective item', 'selecting a green ball', 'an event occurring'];
        const event = rc(rng, events);
        const ph = rc(rng, [
            `P(${event}) $= \\frac{${s.n}}{${s.d}}$. Find P(not ${event}).`,
            `The probability of ${event} is $\\frac{${s.n}}{${s.d}}$. Find the *complementary* probability.`,
            `If $\\frac{${s.n}}{${s.d}}$ of items are defective, what fraction are *not* defective?`,
        ]);
        return { clue: ph, answer: fracStr(compS.n, compS.d), answerDisplay: `$\\frac{${compS.n}}{${compS.d}}$`,
            worked: `$P(\\text{not}) = 1 - \\frac{${s.n}}{${s.d}} = \\frac{${compS.n}}{${compS.d}}$` };
    }

    // ---- with / without replacement (MA5-PRO-C-01): one bag, two draws ----
    if (op === 'replacement') {
        const [c1, c2] = rc(rng, [['red', 'blue'], ['green', 'yellow'], ['white', 'black'], ['orange', 'purple']]);
        const other = rc(rng, ['green', 'pink', 'grey', 'brown'].filter(c => c !== c1 && c !== c2));
        const T = ri(rng, 8, 14);
        const r = ri(rng, 2, T - 2);              // c1 counters (at least 2 so "both c1" is possible)
        const b = ri(rng, 1, T - r - 1);          // c2 counters
        const o = T - r - b;                      // other counters (at least 1)
        const bag = `A bag contains $${T}$ counters: $${r}$ ${c1}, $${b}$ ${c2} and $${o}$ ${other}`;
        const rep = rng() < 0.5;

        if (diff === 'Easy') {
            // With replacement: the second draw has the same probabilities as the first.
            const both = rng() < 0.5;
            const fav = both ? r * r : r * b, tot = T * T;
            const s = simplify(fav, tot);
            const ask = both ? `P(both ${c1})` : `P(${c1} then ${c2})`;
            const lead = rc(rng, [
                `${bag}. A counter is taken at random, its colour is noted and it is put back. A second counter is then taken at random.`,
                `${bag}. One counter is drawn, its colour recorded and then replaced. A second counter is drawn in the same way.`,
            ]);
            const second = both ? r : b;
            return { clue: `${lead} Find ${ask}.`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${r}}{${T}} \\times \\frac{${second}}{${T}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }

        if (diff === 'Medium') {
            // Without replacement: the bag has one fewer counter for the second draw.
            const both = rng() < 0.5;
            const fav = both ? r * (r - 1) : r * b, tot = T * (T - 1);
            const s = simplify(fav, tot);
            const ask = both ? `P(both ${c1})` : `P(${c1} then ${c2})`;
            const second = both ? r - 1 : b;
            return { clue: `${bag}. Two counters are drawn at random, one after the other, *without replacement*: the first counter is not put back. Find ${ask}.`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${r}}{${T}} \\times \\frac{${second}}{${T - 1}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }

        // Hard
        const drawNote = rep ? 'The first counter is put back before the second is drawn.'
                             : 'The first counter is not put back before the second is drawn.';
        const kind = ri(rng, 0, 2);
        if (kind === 0) {
            // One of each colour, in either order.
            const T2 = rep ? T : T - 1;
            const fav = 2 * r * b, tot = T * T2;
            const s = simplify(fav, tot);
            return { clue: `${bag}. Two counters are drawn one after the other. ${drawNote} Find the probability of getting one ${c1} and one ${c2}, in either order.`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `Two orders, ${c1} then ${c2} or ${c2} then ${c1}: $${eqChain('P', `2 \\times \\frac{${r}}{${T}} \\times \\frac{${b}}{${T2}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        if (kind === 1) {
            // At least one c1, by the complement (no c1 on either draw).
            const nn = rep ? (T - r) * (T - r) : (T - r) * (T - r - 1);
            const tot = rep ? T * T : T * (T - 1);
            const fav = tot - nn;
            const s = simplify(fav, tot);
            return { clue: `${bag}. Two counters are drawn one after the other. ${drawNote} Find P(at least one ${c1}).`,
                answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `Complement: $${eqChain('P', `1 - \\frac{${nn}}{${tot}}`, `\\frac{${fav}}{${tot}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Independent or dependent, with a reason.
        const correct = rep
            ? 'Independent, because the first counter is put back, so the second draw has the same chances'
            : 'Dependent, because removing the first counter changes the chances for the second draw';
        const wrong = rep
            ? ['Dependent, because the first draw changes the number of counters left in the bag',
               'Dependent, because the second draw depends on the colour of the first',
               'Dependent, because the bag does not hold the same number of each colour']
            : ['Independent, because the first counter is put back before the second draw',
               'Independent, because the two draws come from the same bag',
               'Independent, because each counter is equally likely to be drawn'];
        const m = mcq(rng, `${bag}. Two counters are drawn one after the other. ${drawNote} Let event A be "the first counter is ${c1}" and event B be "the second counter is ${c1}". Are A and B independent or dependent?`,
            [correct, ...wrong]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay,
            worked: rep
                ? 'The first counter goes back, so the bag is unchanged for the second draw and the events are independent.'
                : 'The bag changes after the first draw, so the chance for the second draw depends on the first: the events are dependent.' };
    }

    // op === 'multi-event'
    if (diff === 'Easy') {
        const variant = ri(rng, 0, 1);
        if (variant === 0) {
            const d = rc(rng, [6, 8, 10, 12]);
            const a = ri(rng, 1, 4), b = ri(rng, 1, d - a - 1);
            if (b <= 0) return genProbability(rng, diff, allowedOps);
            const s = simplify(a + b, d);
            const col1 = rc(rng, ['red', 'blue', 'green']), col2 = rc(rng, ['yellow', 'white', 'purple'].filter(c => c !== col1));
            const col3 = rc(rng, ['black', 'orange', 'pink']);
            const ph = rc(rng, [
                `A bag has $${a}$ ${col1}, $${b}$ ${col2} and $${d - a - b}$ ${col3} marbles. Find P(${col1} *or* ${col2}).`,
                `A bag has $${a}$ ${col1}, $${b}$ ${col2} and $${d - a - b}$ ${col3} marbles. One marble is drawn. What is P(${col1} or ${col2})?`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${a} + ${b}}{${d}}`, `\\frac{${a + b}}{${d}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Two coin flips
        const ph = rc(rng, [
            `A fair coin is tossed twice. Find the probability of getting *two heads*.`,
            `Two fair coins are tossed. What is the probability of getting a head on *both*?`,
        ]);
        return { clue: ph, answer: fracStr(1, 4), answerDisplay: `$\\frac{1}{4}$`,
            worked: `$P = \\frac{1}{2} \\times \\frac{1}{2} = \\frac{1}{4}$`,
            diagram: { type: 'tree', first: [{ l: 'H', p: '1/2' }, { l: 'T', p: '1/2' }],
                second: [[{ l: 'H', p: '1/2' }, { l: 'T', p: '1/2' }], [{ l: 'H', p: '1/2' }, { l: 'T', p: '1/2' }]] } };
    }
    if (diff === 'Medium') {
        const variant = ri(rng, 0, 1);
        if (variant === 0) {
            const d1 = rc(rng, [4, 5, 6, 8]), d2 = rc(rng, [4, 5, 6, 8]);
            const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
            const numProd = n1 * n2, denProd = d1 * d2;
            const s = simplify(numProd, denProd);
            const col1 = rc(rng, ['red', 'blue', 'green']), col2 = rc(rng, ['yellow', 'white', 'purple']);
            const ph = rc(rng, [
                `A bag has $${n1}$ ${col1} out of $${d1}$ marbles and another bag has $${n2}$ ${col2} out of $${d2}$ marbles. Find P(${col1} *and* ${col2}).`,
                `P(${col1}) $= \\frac{${n1}}{${d1}}$ and P(${col2}) $= \\frac{${n2}}{${d2}}$. These are *independent*. Find P(${col1} and ${col2}).`,
            ]);
            return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
                worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
        }
        // Die + coin
        const sides = rc(rng, [6, 8]);
        const target = ri(rng, 1, sides);
        const s = simplify(1, sides * 2);
        const ph = rc(rng, [
            `A fair $${sides}$-sided die is rolled and a coin is tossed. Find P(rolling a $${target}$ *and* getting heads).`,
            `A fair coin and a $${sides}$-sided die are used. What is P(heads and a $${target}$)?`,
        ]);
        return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `$${eqChain('P', `\\frac{1}{${sides}} \\times \\frac{1}{2}`, `\\frac{1}{${sides * 2}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
    }
    // Hard
    const form = ri(rng, 0, 2);
    if (form === 0) {
        const d1 = rc(rng, [6, 8, 10, 12]), d2 = rc(rng, [6, 8, 10, 12]);
        const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2);
        const numProd = n1 * n2, denProd = d1 * d2;
        const s = simplify(numProd, denProd);
        const col1 = rc(rng, ['red', 'blue', 'white']), col2 = rc(rng, ['green', 'yellow', 'black']);
        const ph = rc(rng, [
            `P(${col1}) $= \\frac{${n1}}{${d1}}$ and P(${col2}) $= \\frac{${n2}}{${d2}}$. The events are *independent*. Find P(${col1} and ${col2}).`,
            `A spinner shows ${col1} with probability $\\frac{${n1}}{${d1}}$ and a die shows ${col2} with probability $\\frac{${n2}}{${d2}}$. Find P(both occur).`,
        ]);
        return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
    }
    if (form === 1) {
        // Without replacement
        const total = rc(rng, [8, 10, 12, 15]);
        const fav = ri(rng, 3, total - 2);
        const n1 = fav, d1 = total, n2 = fav - 1, d2 = total - 1;
        const numProd = n1 * n2, denProd = d1 * d2;
        const s = simplify(numProd, denProd);
        const colour = rc(rng, ['red', 'blue', 'green', 'yellow']);
        const ph = rc(rng, [
            `A bag has $${fav}$ ${colour} marbles out of $${total}$. Two are drawn *without replacement*. Find P(both ${colour}).`,
            `$${fav}$ of $${total}$ marbles are ${colour}. If two are drawn without replacement, find P(both ${colour}).`,
        ]);
        const c0 = colour[0].toUpperCase();
        const nn = total - fav;
        return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
            worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$`,
            diagram: { type: 'tree', first: [{ l: c0, p: `${fav}/${total}` }, { l: 'N', p: `${nn}/${total}` }],
                second: [[{ l: c0, p: `${fav - 1}/${total - 1}` }, { l: 'N', p: `${nn}/${total - 1}` }],
                         [{ l: c0, p: `${fav}/${total - 1}` }, { l: 'N', p: `${nn - 1}/${total - 1}` }]] } };
    }
    // Three independent events
    const d1 = rc(rng, [4, 5, 6]), d2 = rc(rng, [4, 5, 6]), d3 = rc(rng, [2, 3, 4]);
    const n1 = coprimeNum(rng, d1), n2 = coprimeNum(rng, d2), n3 = coprimeNum(rng, d3);
    const numProd = n1 * n2 * n3, denProd = d1 * d2 * d3;
    const s = simplify(numProd, denProd);
    const ph = rc(rng, [
        `Three *independent* events have probabilities $\\frac{${n1}}{${d1}}$, $\\frac{${n2}}{${d2}}$ and $\\frac{${n3}}{${d3}}$. Find P(all three occur).`,
        `P(A) $= \\frac{${n1}}{${d1}}$, P(B) $= \\frac{${n2}}{${d2}}$ and P(C) $= \\frac{${n3}}{${d3}}$. Events are *independent*. Find P(A and B and C).`,
    ]);
    return { clue: ph, answer: fracStr(s.n, s.d), answerDisplay: `$\\frac{${s.n}}{${s.d}}$`,
        worked: `$${eqChain('P', `\\frac{${n1}}{${d1}} \\times \\frac{${n2}}{${d2}} \\times \\frac{${n3}}{${d3}}`, `\\frac{${numProd}}{${denProd}}`, `\\frac{${s.n}}{${s.d}}`)}$` };
}

// ============================================================
// RATIOS & RATES
// ============================================================
function genRatiosRates(rng, diff, allowedOps) {
    const OPS = ['simplify', 'unit-ratio', 'divide-ratio', 'equivalent', 'unit-rate', 'speed'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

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
                const ph = rc(rng, [`Simplify the ratio $${a} : ${b} : ${c}$.`, `Write $${a} : ${b} : ${c}$ in its {{constraint:simplest form}}.`,
                    `Give the ratio $${a} : ${b} : ${c}$ in simplest form.`]);
                return { clue: ph, answer: `${a / g} : ${b / g} : ${c / g}`, answerDisplay: `$${a / g} : ${b / g} : ${c / g}$`,
                    worked: `$\\text{GCD} = ${g}, \\; ${a / g} : ${b / g} : ${c / g}$` };
            }
            const factor = ri(rng, 5, 18);
            const a = ri(rng, 3, 15) * factor, b = ri(rng, 3, 15) * factor;
            const s = simplify(a, b);
            const ph = rc(rng, [`Simplify $${a} : ${b}$.`, `Reduce $${a} : ${b}$ to its {{constraint:lowest terms}}.`,
                `The ratio of teeth on two gears is $${a} : ${b}$. Write it in simplest form.`,
                `Give $${a} : ${b}$ in simplest form.`]);
            return { clue: ph, answer: `${s.n} : ${s.d}`, answerDisplay: `$${s.n} : ${s.d}$`,
                worked: `$\\div ${gcd(a, b)} \\Rightarrow ${s.n} : ${s.d}$` };
        }
        const factor = ri(rng, 2, diff === 'Easy' ? 6 : 10);
        const aMax = diff === 'Easy' ? 8 : 12;
        const a = ri(rng, 1, aMax) * factor, b = ri(rng, 1, aMax) * factor;
        const s = simplify(a, b);
        const ph = rc(rng, [
            `Simplify the ratio $${a} : ${b}$.`,
            `Write $${a} : ${b}$ in its {{constraint:simplest form}}.`,
            `Reduce $${a} : ${b}$ to its {{constraint:lowest terms}}.`,
            `Give the ratio $${a} : ${b}$ in simplest form.`,
            `Find the simplest form of the ratio $${a} : ${b}$.`,
            `A recipe needs flour and sugar in the ratio $${a} : ${b}$. Write this ratio in simplest form.`,
        ]);
        return { clue: ph, answer: `${s.n} : ${s.d}`, answerDisplay: `$${s.n} : ${s.d}$`,
            worked: `$\\div ${gcd(a, b)} \\Rightarrow ${s.n} : ${s.d}$` };
    }

    if (op === 'divide-ratio') {
        const total = diff === 'Easy' ? rc(rng, [24, 30, 36, 40, 48, 60])
            : diff === 'Medium' ? rc(rng, [60, 80, 90, 120, 150, 180, 240])
            : rc(rng, [200, 250, 300, 400, 500, 600, 800, 1000]);
        const unit = diff === 'Easy' ? rc(rng, ['lollies', 'marbles', 'cards', 'stickers'])
            : diff === 'Medium' ? rc(rng, ['points', 'tiles', 'cm', 'mL', 'pages'])
            : rc(rng, ['dollars', 'grams', 'litres', 'kilograms', 'metres']);
        // Three-part ratio split — Medium 40%, Hard 60%
        if (diff !== 'Easy' && rng() < (diff === 'Hard' ? 0.6 : 0.4)) {
            const maxPart = diff === 'Hard' ? 8 : 5;
            const a = ri(rng, 1, maxPart), b = ri(rng, 1, maxPart), c = ri(rng, 1, maxPart);
            const denom = a + b + c;
            if (total % denom !== 0) return genRatiosRates(rng, diff, allowedOps);
            const share = total / denom;
            const A = share * a, B = share * b, C = share * c;
            if (diff === 'Hard' && rng() < 0.4) {
                // Ask for just ONE share instead of all three
                const which = rc(rng, ['first', 'second', 'third']);
                const ansVal = which === 'first' ? A : which === 'second' ? B : C;
                const ph = `$${total}$ ${unit} are shared in the ratio $${a} : ${b} : ${c}$. Find the *${which}* share.`;
                return { clue: ph, answer: String(ansVal), answerDisplay: `$${ansVal}$ ${unit}`,
                    worked: `$\\text{Total parts} = ${denom}, \\; \\text{each part} = ${share}, \\; \\text{${which}} = ${ansVal}$` };
            }
            const ph = ratioStem(rng, diff, total, [a, b, c], unit);
            return { clue: ph, answer: `${A} : ${B} : ${C}`, answerDisplay: `$${A} : ${B} : ${C}$`,
                worked: `$\\text{Total parts} = ${denom}, \\; \\text{each part} = ${share}, \\; ${A} : ${B} : ${C}$` };
        }
        const partsA = ri(rng, 1, diff === 'Hard' ? 9 : diff === 'Medium' ? 6 : 4);
        const partsB = ri(rng, 1, diff === 'Hard' ? 9 : diff === 'Medium' ? 6 : 4);
        const denomParts = partsA + partsB;
        // a ratio like 2 : 2 or 3 : 9 isn't in simplest form (and 1 : 1 is a plain halving): keep them rare
        if ((partsA === partsB || gcd(partsA, partsB) > 1) && rng() < 0.85) return genRatiosRates(rng, diff, allowedOps);
        if (total % denomParts !== 0) return genRatiosRates(rng, diff, allowedOps);
        const shareA = (total / denomParts) * partsA;
        const shareB = total - shareA;
        const ph = ratioStem(rng, diff, total, [partsA, partsB], unit);
        return { clue: ph, answer: `${shareA} : ${shareB}`, answerDisplay: `$${shareA} : ${shareB}$`,
            worked: `$\\text{Total parts} = ${denomParts}, \\; ${shareA} : ${shareB}$` };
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
            ]);
            return { clue: ph, answer: String(a * mult), answerDisplay: `$${a * mult}$`,
                worked: `$\\text{Scale} = ${b * mult} \\div ${b} = ${mult}, \\; x = ${a} \\times ${mult} = ${a * mult}$` };
        }
        const a = ri(rng, 1, diff === 'Easy' ? 5 : 8);
        let b = ri(rng, 1, diff === 'Easy' ? 5 : 8); while (b === a) b = ri(rng, 1, diff === 'Easy' ? 5 : 8);
        const mult = ri(rng, 2, diff === 'Easy' ? 5 : 9);
        const ph = rc(rng, [
            `Complete the equivalent ratio: $${a} : ${b} = \\square : ${b * mult}$.`,
            `If $${a} : ${b}$ is equivalent to $\\square : ${b * mult}$, find the missing number.`,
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
            `If $${c.qty}$ ${c.many} cost $\\$${money(c.price)}$, what is the *unit rate* (cost per ${c.per})?`,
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
            return { clue: `${prod.n[0].toUpperCase() + prod.n.slice(1)} comes in two sizes. Pack A: $${q1}$ ${prod.u} for $\\$${money(p1)}$. Pack B: $${q2}$ ${prod.u} for $\\$${money(p2)}$. Which is the *better buy*?`,
                answer: better, answerDisplay: better,
                worked: `Per $100$ ${prod.u}: A $= \\$${money(round(r1 * 100, 2))}$, B $= \\$${money(round(r2 * 100, 2))}$, so ${better} is cheaper.` };
        };
        const scaleQ = (hard) => {
            const scaleReal = hard ? rc(rng, [25, 50, 100, 200, 500]) : rc(rng, [10, 20, 25, 50, 100]);
            const drawCm = ri(rng, 3, hard ? 15 : 10);
            const real = drawCm * scaleReal;
            const km = hard && scaleReal >= 100;
            const thing = rc(rng, ['road', 'river', 'bridge', 'track', 'path']);
            return { clue: rc(rng, [
                    `A map uses the scale $1$ cm $= ${scaleReal}$ m. A ${thing} measures $${drawCm}$ cm on the map. What is the *actual* length${km ? ' in kilometres' : ' in metres'}?`,
                    `On a scale drawing $1$ cm represents $${scaleReal}$ m. A ${thing} is drawn as $${drawCm}$ cm. Find the *actual* length${km ? ' in kilometres' : ' in metres'}.`,
                ]),
                answer: String(km ? real / 1000 : real), answerDisplay: `${km ? real / 1000 : real} ${km ? 'km' : 'm'}`,
                worked: `$${drawCm} \\times ${scaleReal} = ${real}$ m${km ? ` $= ${real / 1000}$ km` : ''}` };
        };
        if (diff === 'Hard') {
            const r = rng();
            if (r < 0.3) { const bb = bestBuy({ q1: [300, 500, 750, 1000, 1500], q2: [200, 400, 600, 800, 1200, 2000], p: [3, 18] }); if (bb) return bb; }
            else if (r < 0.52) return scaleQ(true);
            return rateReturn(unitCtx(rc(rng, ['petrol', 'flour', 'fabric'])));
        }
        if (diff === 'Medium') {
            const r = rng();
            if (r < 0.25) return scaleQ(false);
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
    const hrs = (t) => `$${t}$ ${t === 1 ? 'hour' : 'hours'}`;

    const kmhToMs = (kmh) => {
        const ms = kmh / 3.6;
        return { clue: rc(rng, [
                `Convert $${kmh}$ km/h to *m/s*. ($1$ km/h $= \\frac{1}{3.6}$ m/s.)`,
                `A ${ctx.v} travels at $${kmh}$ km/h. Express this speed in *m/s*.`,
            ]), answer: String(ms), answerDisplay: `${ms} m/s`, worked: `$${kmh} \\div 3.6 = ${ms}$ m/s` };
    };
    // Each phrasing keeps the "d km in t hours" / "at s km/h for t hours" / "d km at s km/h" shapes.
    const speedQ = (hard) => {
        const t = hard ? rc(rng, [2, 3, 4, 5, 6, 8]) : ri(rng, 1, diff === 'Easy' ? 3 : 5);
        const sp = pickSpeed(), d = sp * t;
        return { clue: rc(rng, [
                `A ${ctx.v} travels $${d}$ km in ${hrs(t)}. Find its speed.`,
                `Find the speed of a ${ctx.v} that covers $${d}$ km in ${hrs(t)}.`,
                `${pickName(rng)} records a ${ctx.v} travelling $${d}$ km in ${hrs(t)}. Find its average speed.`,
            ]), answer: String(sp), answerDisplay: `${sp} km/h`, worked: `$s = ${d} \\div ${t} = ${sp}$ km/h` };
    };
    const distQ = (hard) => {
        const sp = pickSpeed(), t = hard ? rc(rng, [2, 3, 4, 5, 2.5, 3.5]) : ri(rng, 1, diff === 'Easy' ? 3 : 4);
        const d = sp * t;
        return { clue: rc(rng, [
                `A ${ctx.v} travels at $${sp}$ km/h for ${hrs(t)}. Find the distance.`,
                `How far does a ${ctx.v} travel at $${sp}$ km/h for ${hrs(t)}?`,
            ]), answer: String(d), answerDisplay: `${d} km`, worked: `$d = ${sp} \\times ${t} = ${d}$ km` };
    };
    const timeQ = (hard) => {
        const sp = pickSpeed(), t = ri(rng, hard ? 2 : 1, hard ? 6 : 5), d = sp * t;
        return { clue: rc(rng, [
                `A ${ctx.v} travels $${d}$ km at $${sp}$ km/h. How long does the journey take?`,
                `Find the *time* taken for a ${ctx.v} to travel $${d}$ km at $${sp}$ km/h.`,
            ]), answer: String(t), answerDisplay: `${t} h`, worked: `$t = ${d} \\div ${sp} = ${t}$ h` };
    };

    if (diff === 'Hard') {
        // 35%: combined-speed multi-step
        if (rng() < 0.35) {
            const s1 = ri(rng, 4, 12) * 10, s2 = ri(rng, 4, 12) * 10, t = ri(rng, 2, 6);
            const opposite = rng() < 0.5;
            if (!opposite && s1 === s2) return genRatiosRates(rng, diff, allowedOps);
            const apart = opposite ? (s1 + s2) * t : Math.abs(s1 - s2) * t;
            const dirText = opposite ? 'in opposite directions' : 'in the same direction';
            const ph = rc(rng, [
                `Two trains leave the same station ${dirText} at $${s1}$ km/h and $${s2}$ km/h. How far apart are they after ${hrs(t)}?`,
                `Two cars start together and travel ${dirText} at $${s1}$ km/h and $${s2}$ km/h. Find the distance between them after ${hrs(t)}.`,
            ]);
            return { clue: ph, answer: String(apart), answerDisplay: `${apart} km`,
                worked: `$\\text{Relative speed} = ${opposite ? s1 + s2 : Math.abs(s1 - s2)}, \; d = ${opposite ? s1 + s2 : Math.abs(s1 - s2)} \\times ${t} = ${apart}$ km` };
        }
        if (rng() < 0.25) return kmhToMs(rc(rng, [18, 36, 54, 72, 90, 108, 126, 144]));
        return rc(rng, [speedQ, distQ, timeQ])(true);
    }
    // Medium: km/h ↔ m/s conversion 20%
    if (diff === 'Medium' && rng() < 0.2) return kmhToMs(rc(rng, [18, 36, 54, 72, 90, 108]));
    const kind = rc(rng, diff === 'Easy' ? [speedQ, distQ] : [speedQ, distQ, timeQ]);
    return kind(false);
}

// ============================================================
// INDICES (Stage 4 introduces; Stage 5 adds zero + negative)
// ============================================================
// A product of powers of one base, written in index form when the value is above 1000:
// "Simplify … leaving your answer in index form", answer 5^8 (not 390 625).
function _indexFormProduct(base, exps, sum) {
    const clue = `Simplify $${exps.map(e => `${base}^{${e}}`).join(' \\times ')}$, leaving your answer in index form.`;
    return {
        clue,
        answer: `${base}^${sum}`,
        answerDisplay: `$${base}^{${sum}}$`,
        worked: `$${exps.map(e => `${base}^{${e}}`).join(' \\times ')} = ${base}^{${exps.join('+')}} = ${base}^{${sum}}$`,
    };
}
function genIndices(rng, diff, allowedOps) {
    const OPS = ['indices-evaluate', 'indices-multiply', 'indices-divide', 'indices-power',
                 'primes', 'hcf-lcm', 'divisibility',
                 'indices-zero', 'indices-fraction', 'indices-negative'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    const verb = rc(rng, CALC_VERBS);

    if (op === 'indices-evaluate') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 5), exp = ri(rng, 2, 4);
            const ans = Math.pow(base, exp);
            const expanded = Array(exp).fill(base).join(' \\times ');
            return {
                clue: `${verb}\n$${base}^{${exp}}$`,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${base}^{${exp}} = ${expanded} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const base = ri(rng, 3, 12), exp = ri(rng, 2, 3);
                const ans = Math.pow(base, exp);
                return {
                    clue: `${verb}\n$${base}^{${exp}}$`,
                    answer: String(ans),
                    answerDisplay: `$${ans}$`,
                    worked: `$${base}^{${exp}} = ${ans}$`,
                };
            }
            if (type === 1) {
                const n = ri(rng, 5, 15);
                return {
                    clue: `What is the *square* of $${n}$?`,
                    answer: String(n * n),
                    answerDisplay: `$${n * n}$`,
                    worked: `$${n}^2 = ${n} \\times ${n} = ${n * n}$`,
                };
            }
            const n = ri(rng, 3, 8);
            return {
                clue: `What is the *cube* of $${n}$?`,
                answer: String(n * n * n),
                answerDisplay: `$${n * n * n}$`,
                worked: `$${n}^3 = ${n} \\times ${n} \\times ${n} = ${n * n * n}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 2);
        if (type === 0) {
            const b1 = ri(rng, 2, 5), e1 = ri(rng, 2, 4);
            let b2 = ri(rng, 2, 5);
            if (b2 === b1) b2 = b1 < 5 ? b1 + 1 : 2;
            const e2 = ri(rng, 2, 3);
            const v1 = Math.pow(b1, e1), v2 = Math.pow(b2, e2);
            const ans = v1 * v2;
            if (ans > 999999) return null;
            return {
                clue: `${verb}\n$${b1}^{${e1}} \\times ${b2}^{${e2}}$`,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${b1}^{${e1}} \\times ${b2}^{${e2}} = ${v1} \\times ${v2} = ${ans}$`,
            };
        }
        if (type === 1) {
            const root = ri(rng, 4, 20);
            const sq = root * root;
            return {
                clue: `Find $\\sqrt{${sq}}$`,
                answer: String(root),
                answerDisplay: `$${root}$`,
                worked: `$\\sqrt{${sq}} = ${root}$ because $${root}^2 = ${sq}$`,
            };
        }
        const root = ri(rng, 2, 8);
        const cube = root * root * root;
        return {
            clue: `Find $\\sqrt[3]{${cube}}$`,
            answer: String(root),
            answerDisplay: `$${root}$`,
            worked: `$\\sqrt[3]{${cube}} = ${root}$ because $${root}^3 = ${cube}$`,
        };
    }

    if (op === 'indices-multiply') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 5);
            const m = ri(rng, 2, 3), n = ri(rng, 1, 2);
            const sum = m + n;
            const ans = Math.pow(base, sum);
            if (ans > 999999) return null;
            // Above 1000 the product is written in index form (5^8, not 390 625): "Simplify … in index form".
            if (ans > 1000) return _indexFormProduct(base, [m, n], sum);
            return {
                clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}}$`,
                answer: String(ans),
                answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m}+${n}} = ${base}^{${sum}} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const base = ri(rng, 2, 7);
                const m = ri(rng, 2, 5), n = ri(rng, 2, 4);
                const sum = m + n;
                const ans = Math.pow(base, sum);
                if (ans > 999999) return null;
                if (ans > 1000) return _indexFormProduct(base, [m, n], sum);
                return {
                    clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}}$`,
                    answer: String(ans),
                    answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                    worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m}+${n}} = ${base}^{${sum}} = ${ans}$`,
                };
            }
            if (type === 1) {
                const base = ri(rng, 2, 8);
                const m = ri(rng, 2, 5), n = ri(rng, 2, 4);
                const sum = m + n;
                return {
                    clue: `Simplify $${base}^{${m}} \\times ${base}^{${n}}$, writing your answer as a power of $${base}$.`,
                    answer: `${base}^${sum}`,
                    answerDisplay: `$${base}^{${sum}}$`,
                    worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m}+${n}} = ${base}^{${sum}}$`,
                };
            }
            const base = ri(rng, 2, 5);
            const m = ri(rng, 1, 3), n = ri(rng, 1, 3), p = ri(rng, 1, 3);
            const sum = m + n + p;
            const ans = Math.pow(base, sum);
            if (ans > 999999) return null;
            if (ans > 1000) return _indexFormProduct(base, [m, n, p], sum);
            return {
                clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}} \\times ${base}^{${p}}$`,
                answer: String(ans),
                answerDisplay: `$${base}^{${sum}} = ${ans}$`,
                worked: `$${base}^{${m}} \\times ${base}^{${n}} \\times ${base}^{${p}} = ${base}^{${m}+${n}+${p}} = ${base}^{${sum}} = ${ans}$`,
            };
        }
        // Hard: each type needs one more step than the Easy product — a missing index found from
        // the index law, coefficients and indices combined, or the index law worked back from an area.
        const type = ri(rng, 0, 2);
        if (type === 0) {
            const base = ri(rng, 2, 6);
            const missing = ri(rng, 2, 5), n = ri(rng, 2, 5);
            const total = missing + n;
            const phMissing = rc(rng, [
                `Find the missing index: $${base}^{?} \\times ${base}^{${n}} = ${base}^{${total}}$`,
                `What index should replace the ? so that $${base}^{?} \\times ${base}^{${n}} = ${base}^{${total}}$?`,
                `Find the value of $?$ in $${base}^{?} \\times ${base}^{${n}} = ${base}^{${total}}$.`,
            ]);
            return {
                clue: phMissing,
                answer: String(missing),
                answerDisplay: `$${missing}$`,
                worked: `$? + ${n} = ${total}$, so $? = ${total} - ${n} = ${missing}$`,
            };
        }
        if (type === 1) {
            const base = ri(rng, 2, 5), c = ri(rng, 2, 6), d = ri(rng, 2, 6);
            const m = ri(rng, 1, 3), n = ri(rng, 1, 3);
            const s = m + n;
            const ans = c * d * Math.pow(base, s);
            if (ans > 999999) return null;
            const phCoef = rc(rng, [
                `${verb}\n$${c} \\times ${base}^{${m}} \\times ${d} \\times ${base}^{${n}}$`,
                `Evaluate $${c} \\times ${base}^{${m}} \\times ${d} \\times ${base}^{${n}}$.`,
            ]);
            return {
                clue: phCoef,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${c} \\times ${d} = ${c * d}$ and $${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${s}}$, so the value is $${c * d} \\times ${base}^{${s}} = ${ans}$`,
            };
        }
        // square side: the area is base^(2s) written as base^m × base^n, so the side is base^s
        const base = ri(rng, 2, 9), s = ri(rng, 2, 3);
        const m = ri(rng, 1, s), n = 2 * s - m;
        const side = Math.pow(base, s);
        const phSquare = rc(rng, [
            `A square has an area of $${base}^{${m}} \\times ${base}^{${n}}$ cm². Find its side length in cm.`,
            `A square tile has an area of $${base}^{${m}} \\times ${base}^{${n}}$ cm². What is the length of one side, in cm?`,
        ]);
        return {
            clue: phSquare,
            answer: String(side),
            answerDisplay: `$${side}$`,
            worked: `$${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${2 * s}}$, so the side is $\\sqrt{${base}^{${2 * s}}} = ${base}^{${s}} = ${side}$ cm`,
        };
    }

    if (op === 'indices-divide') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 5);
            const n = ri(rng, 1, 2), extra = ri(rng, 1, 2);
            const m = n + extra;
            const ans = Math.pow(base, extra);
            if (ans > 999999) return null;
            return {
                clue: `${verb}\n$${base}^{${m}} \\div ${base}^{${n}}$`,
                answer: String(ans),
                answerDisplay: `$${base}^{${extra}} = ${ans}$`,
                worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${extra}} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const base = ri(rng, 2, 7);
            const n = ri(rng, 2, 4), extra = ri(rng, 2, 4);
            const m = n + extra;
            if (type === 0) {
                const ans = Math.pow(base, extra);
                if (ans > 999999) return null;
                return {
                    clue: `${verb}\n$${base}^{${m}} \\div ${base}^{${n}}$`,
                    answer: String(ans),
                    answerDisplay: `$${base}^{${extra}} = ${ans}$`,
                    worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${extra}} = ${ans}$`,
                };
            }
            return {
                clue: `Simplify $${base}^{${m}} \\div ${base}^{${n}}$, writing your answer as a power of $${base}$.`,
                answer: `${base}^${extra}`,
                answerDisplay: `$${base}^{${extra}}$`,
                worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${extra}}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 2);
        if (type === 0) {
            // Sam divides the indices instead of subtracting them: he writes a^k for a^(m - n).
            const base = ri(rng, 2, 5);
            const n = ri(rng, 2, 3), k = ri(rng, 2, 4);
            const m = n * k, correct = m - n;
            if (correct === k) return null;
            const ans = Math.pow(base, correct);
            if (ans > 999999) return null;
            const clue = rc(rng, [
                `Sam says $${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${k}}$. Explain his error, then give the correct answer as a number.`,
                `Sam divides ${base} to the power ${m} by ${base} to the power ${n} and gets ${base} to the power ${k}. Explain his mistake, then find the correct value.`,
            ]);
            return {
                clue,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$${base}^{${m}} \\div ${base}^{${n}} = ${base}^{${m}-${n}} = ${base}^{${correct}} = ${ans}$`,
            };
        }
        if (type === 1) {
            const base = ri(rng, 2, 6);
            const result = ri(rng, 1, 4), miss = ri(rng, 2, 5);
            const m = miss + result;
            return {
                clue: `Find the missing index: $${base}^{${m}} \\div ${base}^{?} = ${base}^{${result}}$`,
                answer: String(miss),
                answerDisplay: `$${miss}$`,
                worked: `$${m} - ? = ${result}$, so $? = ${m} - ${result} = ${miss}$`,
            };
        }
        // Combined multiply + divide
        const base = ri(rng, 2, 5);
        const m = ri(rng, 2, 4), n = ri(rng, 2, 4), p = ri(rng, 1, 3);
        const total = m + n - p;
        if (total < 1) return null;
        const ans = Math.pow(base, total);
        if (ans > 999999) return null;
        return {
            clue: `${verb}\n$${base}^{${m}} \\times ${base}^{${n}} \\div ${base}^{${p}}$`,
            answer: String(ans),
            answerDisplay: `$${base}^{${total}} = ${ans}$`,
            worked: `$${base}^{${m}+${n}-${p}} = ${base}^{${total}} = ${ans}$`,
        };
    }

    if (op === 'indices-power') {
        if (diff === 'Easy') {
            // 4 x 3 = 12 (base, m) pairs, so a page can hold 12 different questions.
            const base = ri(rng, 2, 5);
            const m = ri(rng, 2, 4), n = 2;
            const prod = m * n;
            const ans = Math.pow(base, prod);
            if (ans > 999999) return null;
            return {
                clue: `${verb}\n$(${base}^{${m}})^{${n}}$`,
                answer: String(ans),
                answerDisplay: `$${base}^{${prod}} = ${ans}$`,
                worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${prod}} = ${ans}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const base = ri(rng, 2, 5);
            const m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const prod = m * n;
            if (type === 0) {
                const ans = Math.pow(base, prod);
                if (ans > 999999) return null;
                return {
                    clue: `${verb}\n$(${base}^{${m}})^{${n}}$`,
                    answer: String(ans),
                    answerDisplay: `$${base}^{${prod}} = ${ans}$`,
                    worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${prod}} = ${ans}$`,
                };
            }
            return {
                clue: `Simplify $(${base}^{${m}})^{${n}}$, writing your answer as a power of $${base}$.`,
                answer: `${base}^${prod}`,
                answerDisplay: `$${base}^{${prod}}$`,
                worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${prod}}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 2);
        if (type === 0) {
            // Sam adds the indices instead of multiplying them: he writes a^(m + n) for a^(mn).
            const base = ri(rng, 2, 4);
            const m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const correct = m * n;
            if (correct === m + n) return null;
            const ans = Math.pow(base, correct);
            if (ans > 999999) return null;
            const clue = rc(rng, [
                `Sam says $(${base}^{${m}})^{${n}} = ${base}^{${m + n}}$. Explain his error, then give the correct answer as a number.`,
                `Sam works out $(${base}^{${m}})^{${n}}$ and says the answer is ${base} to the power ${m + n}. Explain the mistake and find the correct value.`,
            ]);
            return {
                clue,
                answer: String(ans),
                answerDisplay: `$${ans}$`,
                worked: `$(${base}^{${m}})^{${n}} = ${base}^{${m} \\times ${n}} = ${base}^{${correct}} = ${ans}$`,
            };
        }
        if (type === 1) {
            const base = ri(rng, 2, 5);
            const missing = ri(rng, 2, 4), n = ri(rng, 2, 3);
            const prod = missing * n;
            return {
                clue: `Find the missing index: $(${base}^{?})^{${n}} = ${base}^{${prod}}$`,
                answer: String(missing),
                answerDisplay: `$${missing}$`,
                worked: `$? \\times ${n} = ${prod}$, so $? = ${prod} \\div ${n} = ${missing}$`,
            };
        }
        // Combined: (a^m)^n × a^p
        const base = ri(rng, 2, 4);
        const m = ri(rng, 2, 3), n = ri(rng, 2, 3), p = ri(rng, 1, 3);
        const total = m * n + p;
        const ans = Math.pow(base, total);
        if (ans > 999999) return null;
        return {
            clue: `${verb}\n$(${base}^{${m}})^{${n}} \\times ${base}^{${p}}$`,
            answer: String(ans),
            answerDisplay: `$${base}^{${total}} = ${ans}$`,
            worked: `$(${base}^{${m}})^{${n}} \\times ${base}^{${p}} = ${base}^{${m * n}} \\times ${base}^{${p}} = ${base}^{${m * n}+${p}} = ${base}^{${total}} = ${ans}$`,
        };
    }

    if (op === 'indices-zero') {
        if (diff === 'Easy') {
            const base = ri(rng, 2, 10);
            if (rng() < 0.5) {
                // zero index inside a product: a^0 × b = b
                const b2 = ri(rng, 2, 10);
                return { clue: `${verb}\n$${base}^0 \\times ${b2}$`, answer: String(b2), answerDisplay: `$${b2}$`,
                    worked: `$${base}^0 \\times ${b2} = 1 \\times ${b2} = ${b2}$` };
            }
            return { clue: `${verb}\n$${base}^0$`, answer: '1', answerDisplay: '$1$',
                worked: `Any non-zero number to the power $0$ equals $1$.` };
        }
        if (diff === 'Medium') {
            const base = ri(rng, 2, 20), extra = ri(rng, 1, 5);
            if (rng() < 0.5) {
                // two zero-index terms: a^0 + b^0 + k = 2 + k
                const b2 = ri(rng, 2, 20), ans = 2 + extra;
                return { clue: `${verb}\n$${base}^0 + ${b2}^0 + ${extra}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                    worked: `$1 + 1 + ${extra} = ${ans}$` };
            }
            const ans = 1 + extra;
            return { clue: `${verb}\n$${base}^0 + ${extra}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `$${base}^0 + ${extra} = 1 + ${extra} = ${ans}$` };
        }
        // Hard: a zero index and a negative index together, with a pronumeral to substitute
        // (x⁰ = 1 and x⁻ⁿ = 1/xⁿ), so the working is more than Medium's numeric zero index
        const hx = rc(rng, [2, 3, 4]), hm = ri(rng, 2, 6), ha = ri(rng, 2, 9);
        if (rng() < 0.5) {
            const coef = hm * hx * hx, ans = ha + hm;
            return { clue: `${verb}\n$${ha}x^0 + ${coef}x^{-2}$, when $x = ${hx}$`, answer: String(ans), answerDisplay: `$${ans}$`,
                worked: `$${ha} \\times ${hx}^0 + ${coef} \\times ${hx}^{-2} = ${ha} \\times 1 + \\dfrac{${coef}}{${hx * hx}} = ${ha} + ${hm} = ${ans}$` };
        }
        const coef1 = hm * hx, ans1 = ha + hm;
        return { clue: `${verb}\n$${coef1}x^{-1} + ${ha}x^0$, when $x = ${hx}$`, answer: String(ans1), answerDisplay: `$${ans1}$`,
            worked: `$${coef1} \\times ${hx}^{-1} + ${ha} \\times ${hx}^0 = \\dfrac{${coef1}}{${hx}} + ${ha} \\times 1 = ${hm} + ${ha} = ${ans1}$` };
    }

    // ---- Number properties (MA4-IND-C-01): primes / HCF·LCM / divisibility ----
    if (op === 'primes') {
        // Trial-division prime factorisation → [{p, e}, …]
        const factorise = (n) => {
            const f = []; let m = n;
            for (let p = 2; p * p <= m; p++) {
                if (m % p === 0) { let e = 0; while (m % p === 0) { m /= p; e++; } f.push({ p, e }); }
            }
            if (m > 1) f.push({ p: m, e: 1 });
            return f;
        };
        const isPrime = (n) => n >= 2 && factorise(n).length === 1 && factorise(n)[0].e === 1;
        const idxForm = (f, sep) =>
            f.map(({ p, e }) => e === 1 ? `${p}` : `${p}${sep === 'tex' ? `^{${e}}` : `^${e}`}`)
             .join(sep === 'tex' ? ' \\times ' : '×');

        if (diff === 'Easy' && rng() < 0.5) {
            // classify prime vs composite
            const n = ri(rng, 2, 40);
            const prime = isPrime(n);
            const phPrime = rc(rng, [
                `Is $${n}$ a *prime* or *composite* number?`,
                `Is $${n}$ a prime or a composite number?`,
                `Is $${n}$ a *prime* number or a *composite* number?`,
            ]);
            return {
                clue: phPrime,
                answer: prime ? 'prime' : 'composite',
                answerDisplay: prime ? 'prime' : 'composite',
                worked: prime
                    ? `$${n}$ has no factors other than $1$ and itself, so it is prime.`
                    : `$${n} = ${idxForm(factorise(n), 'tex')}$, so it has factors other than $1$ and itself — composite.`,
            };
        }
        if (diff === 'Easy') {
            // one direct step: the smallest prime factor of a small composite
            let n = ri(rng, 4, 60);
            while (isPrime(n)) n = ri(rng, 4, 60);
            const f = factorise(n);
            const sp = f[0].p;
            const phSmall = rc(rng, [
                `What is the *smallest prime factor* of $${n}$?`,
                `Write down the smallest prime number that divides $${n}$.`,
                `Find the smallest prime factor of $${n}$.`,
            ]);
            return {
                clue: phSmall,
                answer: String(sp),
                answerDisplay: `$${sp}$`,
                worked: `$${n} = ${idxForm(f, 'tex')}$, so the smallest prime factor is $${sp}$.`,
            };
        }
        if (diff === 'Hard') {
            // Hard: a second step after factorising — count the factors, or add the distinct primes
            let n = ri(rng, 120, 600);
            while (isPrime(n)) n = ri(rng, 120, 600);
            const f = factorise(n);
            if (rng() < 0.5) {
                const nf = f.reduce((s, { e }) => s * (e + 1), 1);
                const phCount = rc(rng, [
                    `How many *factors* does $${n}$ have, including $1$ and $${n}$?`,
                    `Find the total number of factors of $${n}$, counting $1$ and $${n}$.`,
                    `How many different positive whole numbers divide exactly into $${n}$?`,
                ]);
                return {
                    clue: phCount,
                    answer: String(nf),
                    answerDisplay: `$${nf}$`,
                    worked: `$${n} = ${idxForm(f, 'tex')}$, so the number of factors is $${f.map(({ e }) => `(${e}+1)`).join(' \\times ')} = ${nf}$`,
                };
            }
            const sumP = f.reduce((s, { p }) => s + p, 0);
            const phSum = rc(rng, [
                `Find the sum of the *distinct* prime factors of $${n}$.`,
                `Add together the different prime numbers that divide $${n}$.`,
                `What is the total of the distinct prime factors of $${n}$?`,
            ]);
            return {
                clue: phSum,
                answer: String(sumP),
                answerDisplay: `$${sumP}$`,
                worked: `$${n} = ${idxForm(f, 'tex')}$, so the distinct primes add to $${eqChain(f.map(({ p }) => p).join(' + '), String(sumP))}$`,
            };
        }
        // prime factorisation in index form (Medium)
        const lo = 40, hi = 200;
        let n = ri(rng, lo, hi);
        while (isPrime(n)) n = ri(rng, lo, hi); // need a composite to factorise
        const f = factorise(n);
        // Index form only makes sense when some prime repeats (exponent ≥ 2); otherwise
        // ask for the plain product of the prime factors.
        const repeatedPrime = f.some(({ e }) => e >= 2);
        const phFactor = repeatedPrime
            ? rc(rng, [
                `Express $${n}$ as a product of its *prime factors* (use index notation).`,
                `Express $${n}$ as a product of primes, using index notation.`,
                `Express $${n}$ in index form as a product of its prime factors.`,
                `Express $${n}$ as a product of prime numbers in index form.`,
                `Express $${n}$ as a product of prime factors, using index notation.`,
                `Write $${n}$ as a product of primes in index notation.`,
                `What are the prime factors of $${n}$? Give your answer in index form.`,
            ])
            : rc(rng, [
                `Express $${n}$ as a product of its *prime factors*.`,
                `Express $${n}$ as a product of primes.`,
                `Write $${n}$ as a product of prime numbers.`,
                `What are the prime factors of $${n}$? Write them as a product.`,
            ]);
        return {
            clue: phFactor,
            answer: idxForm(f, 'plain'),
            answerDisplay: `$${n} = ${idxForm(f, 'tex')}$`,
            worked: _primeLadder(n, f, idxForm(f, 'tex')),
        };
    }

    if (op === 'hcf-lcm') {
        if (diff === 'Hard') {
            // Hard: three numbers, a worded problem, or a reverse problem that needs one more step
            const g = ri(rng, 2, 12), m1 = ri(rng, 2, 9);
            let m2 = ri(rng, 2, 9);
            while (m2 === m1) m2 = ri(rng, 2, 9);
            let m3 = ri(rng, 2, 9);
            while (m3 === m1 || m3 === m2) m3 = ri(rng, 2, 9);
            const a = g * m1, b = g * m2, c = g * m3;
            const kind = ri(rng, 0, 4);
            if (kind === 0) {
                const H3 = gcd(gcd(a, b), c);
                return { clue: rc(rng, [`Find the *highest common factor* (HCF) of $${a}$, $${b}$ and $${c}$.`,
                        `What is the HCF of $${a}$, $${b}$ and $${c}$?`]),
                    answer: String(H3), answerDisplay: `$${H3}$`,
                    worked: `$\\text{HCF}(${a}, ${b}, ${c}) = ${H3}$` };
            }
            if (kind === 1) {
                const L3 = lcm(lcm(a, b), c);
                return { clue: rc(rng, [`Find the *lowest common multiple* (LCM) of $${a}$, $${b}$ and $${c}$.`,
                        `Work out the LCM of $${a}$, $${b}$ and $${c}$.`]),
                    answer: String(L3), answerDisplay: `$${L3}$`,
                    worked: `$\\text{LCM}(${a}, ${b}, ${c}) = ${L3}$` };
            }
            if (kind === 2) {
                const Lb = lcm(a, b);
                return { clue: rc(rng, [`Two buses leave the depot every $${a}$ minutes and every $${b}$ minutes. After how many minutes will they next leave the depot together?`,
                        `Two ferries depart a wharf every $${a}$ minutes and every $${b}$ minutes. After how many minutes will they next depart together?`]),
                    answer: String(Lb), answerDisplay: `$${Lb}$`,
                    worked: `They leave together at multiples of both, so $\\text{LCM}(${a}, ${b}) = ${Lb}$ minutes` };
            }
            if (kind === 3) {
                const Hb = gcd(a, b);
                return { clue: rc(rng, [`A teacher has $${a}$ pencils and $${b}$ pens and wants to make as many identical packs as possible, using every pencil and every pen. What is the greatest number of packs?`,
                        `A coach has $${a}$ cones and $${b}$ balls to share into identical kits, using every cone and every ball. What is the greatest number of kits possible?`]),
                    answer: String(Hb), answerDisplay: `$${Hb}$`,
                    worked: `Each pack must share the same count, so $\\text{HCF}(${a}, ${b}) = ${Hb}$ packs` };
            }
            // reverse: HCF(a, x) = H and LCM(a, x) = L, so a × x = H × L and x = H × L ÷ a
            const Hr = gcd(a, b), Lr = lcm(a, b);
            return { clue: `The HCF of $${a}$ and an unknown number $x$ is $${Hr}$, and their LCM is $${Lr}$. Find $x$.`,
                answer: String(b), answerDisplay: `$${b}$`,
                worked: `$${a} \\times x = \\text{HCF} \\times \\text{LCM}$, so $x = \\frac{${Hr} \\times ${Lr}}{${a}} = ${b}$` };
        }
        // Numbers are built as g×m, g×n (g = a shared factor) so the HCF question is a real one;
        // an occasional coprime pair (Medium/Hard) keeps "HCF = 1" in the mix.
        const gMax = diff === 'Easy' ? 6 : diff === 'Medium' ? 9 : 12, mMax = diff === 'Easy' ? 5 : diff === 'Medium' ? 7 : 9;
        const distinct = (n0, taken) => { let n = n0; while (taken.includes(n)) n = ri(rng, 2, mMax); return n; };
        const g = ri(rng, 2, gMax);
        const m1 = ri(rng, 2, mMax), m2 = distinct(ri(rng, 2, mMax), [m1]);
        let a = g * m1, b = g * m2;
        if (diff !== 'Easy' && rng() < 0.12) { do { a = ri(rng, 6, 60); b = ri(rng, 6, 60); } while (gcd(a, b) !== 1); }
        const H = gcd(a, b), L = lcm(a, b);
        const wantHCF = rng() < 0.5;
        const phHCF = rc(rng, [
            `Find the *highest common factor* (HCF) of $${a}$ and $${b}$.`,
            `What is the *highest common factor* of $${a}$ and $${b}$?`,
            `Work out the highest common factor of $${a}$ and $${b}$.`,
        ]);
        const phLCM = rc(rng, [
            `Find the *lowest common multiple* (LCM) of $${a}$ and $${b}$.`,
            `What is the *lowest common multiple* of $${a}$ and $${b}$?`,
            `Work out the lowest common multiple of $${a}$ and $${b}$.`,
        ]);
        return wantHCF
            ? { clue: phHCF,
                answer: String(H), answerDisplay: `$${H}$`,
                worked: `$\\text{HCF}(${a}, ${b}) = ${H}$` }
            : { clue: phLCM,
                answer: String(L), answerDisplay: `$${L}$`,
                worked: `$\\text{LCM}(${a}, ${b}) = ${L}$` };
    }

    if (op === 'divisibility' && diff === 'Hard') {
        // Hard: reverse problem — one digit is missing; find the smallest digit that makes the number divisible.
        const d = rc(rng, [3, 4, 6, 8, 9]);
        for (let t = 0; t < 200; t++) {
            const len = ri(rng, 4, 5);
            const digits = [ri(rng, 1, 9)];
            for (let i = 1; i < len; i++) digits.push(ri(rng, 0, 9));
            const pos = ri(rng, 1, len - 1);          // blank is never the leading digit
            const build = (x) => digits.map((g, i) => (i === pos ? x : g)).join('');
            let x = -1;
            for (let v = 0; v <= 9 && x < 0; v++) if (Number(build(v)) % d === 0) x = v;
            if (x < 0) continue;
            const pat = digits.map((g, i) => (i === pos ? '?' : String(g))).join('');
            const full = build(x);
            const ph = rc(rng, [
                `Find the smallest digit that can replace the ? in $${pat}$ so that the number is divisible by $${d}$.`,
                `The number $${pat}$ has one missing digit (the ?). What is the smallest digit that makes the number divisible by $${d}$?`,
                `Find the smallest digit to put in place of the ? so that $${pat}$ is divisible by $${d}$.`,
                `Which is the smallest digit that can replace the ? in $${pat}$ to make it divisible by $${d}$?`,
            ]);
            return { clue: ph, answer: String(x), answerDisplay: String(x),
                worked: `$${full} = ${d} \\times ${Number(full) / d}$, so the smallest digit is $${x}$` };
        }
        return null;
    }

    if (op === 'divisibility') {
        const RULES = {
            2:  'the last digit is even',
            3:  'the digit sum is divisible by 3',
            4:  'the last two digits form a number divisible by 4',
            5:  'the last digit is 0 or 5',
            6:  'it is divisible by both 2 and 3',
            8:  'the last three digits form a number divisible by 8',
            9:  'the digit sum is divisible by 9',
            10: 'the last digit is 0',
        };
        const divisors = diff === 'Easy' ? [2, 5, 10] : diff === 'Medium' ? [2, 3, 4, 5, 9, 10] : [3, 4, 6, 8, 9];
        const d = rc(rng, divisors);
        const lo = diff === 'Easy' ? 20 : diff === 'Medium' ? 100 : 1000;
        const hi = diff === 'Easy' ? 200 : diff === 'Medium' ? 2000 : 99999;
        // Balance Yes and No: a uniform draw was divisible only 25-27% of the time at Easy/Medium.
        let n;
        if (rng() < 0.5) {
            n = d * ri(rng, Math.ceil(lo / d), Math.floor(hi / d));
        } else {
            do { n = ri(rng, lo, hi); } while (n % d === 0);
        }
        const yes = n % d === 0;
        const digitSum = String(n).split('').reduce((s, c) => s + Number(c), 0);
        let evidence = '';
        if (d === 3 || d === 9) evidence = ` (digit sum $= ${digitSum}$)`;
        const phDiv = rc(rng, [
            `Is $${n}$ divisible by $${d}$? Use a divisibility test (answer Yes or No).`,
            `Using a divisibility test, is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Without dividing, is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Without a calculator, is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Use a divisibility test: is $${n}$ divisible by $${d}$? Answer Yes or No.`,
            `Check with a divisibility test whether $${n}$ is a multiple of $${d}$. Answer Yes or No.`,
            `Is $${n}$ exactly divisible by $${d}$? Use a divisibility test and answer Yes or No.`,
            `Is $${n}$ a multiple of $${d}$? Use a divisibility rule to answer Yes or No.`,
        ]);
        return {
            clue: phDiv,
            answer: yes ? 'Yes' : 'No',
            answerDisplay: yes ? 'Yes' : 'No',
            worked: `A number is divisible by $${d}$ when ${RULES[d]}${evidence}. Therefore $${n}$ is ${yes ? '' : 'not '}divisible by $${d}$.`,
        };
    }

    // indices-fraction: a^(1/n) = ⁿ√a and a^(m/n); negative fractional on Hard
    if (op === 'indices-fraction') {
        // pools chosen so answers are exact integers
        const squares = [[4, 2], [9, 3], [16, 4], [25, 5], [36, 6], [49, 7], [64, 8], [100, 10]];
        const cubes = [[8, 2], [27, 3], [64, 4], [125, 5]];
        if (diff === 'Easy') {
            const useSq = rng() < 0.5;
            const [n, r] = rc(rng, useSq ? squares : cubes);
            const den = useSq ? 2 : 3;
            return { clue: `${verb}\n$${n}^{\\frac{1}{${den}}}$`, answer: String(r), answerDisplay: `$${r}$`,
                worked: `$${n}^{\\frac{1}{${den}}} = \\sqrt[${den}]{${n}} = ${r}$` };
        }
        // a^(m/n) = (ⁿ√a)^m
        const useSq = rng() < 0.5;
        const [n, r] = rc(rng, useSq ? squares : cubes);
        const den = useSq ? 2 : 3;
        // numerator never equals the denominator (8^(3/3) is just 8): 3/2 for roots, 2/3 or 4/3 for cube roots
        const num = useSq ? 3 : rc(rng, [2, 4]);
        const val = Math.pow(r, num);
        if (diff === 'Medium') {
            return { clue: `${verb}\n$${n}^{\\frac{${num}}{${den}}}$`, answer: String(val), answerDisplay: `$${val}$`,
                worked: `$${n}^{\\frac{${num}}{${den}}} = (\\sqrt[${den}]{${n}})^{${num}} = ${r}^{${num}} = ${val}$` };
        }
        // Hard: negative fractional → 1/val
        return { clue: `${verb}\n$${n}^{-\\frac{${num}}{${den}}}$`, answer: `1/${val}`, answerDisplay: `$\\frac{1}{${val}}$`,
            worked: `$${n}^{-\\frac{${num}}{${den}}} = \\frac{1}{(\\sqrt[${den}]{${n}})^{${num}}} = \\frac{1}{${val}}$` };
    }

    // indices-negative: a^(-n) = 1/a^n, plus reciprocal-base evaluation
    if (diff === 'Easy') {
        const base = ri(rng, 2, 9);   // 8 bases x 2 forms = 16 distinct questions
        if (rng() < 0.5) {
            // reciprocal base: (1/a)^(-1) = a
            return { clue: `${verb}\n$\\left(\\frac{1}{${base}}\\right)^{-1}$`, answer: String(base), answerDisplay: `$${base}$`,
                worked: `$\\left(\\frac{1}{${base}}\\right)^{-1} = ${base}$` };
        }
        return { clue: `${verb}\n$${base}^{-1}$`, answer: `1/${base}`, answerDisplay: `$\\frac{1}{${base}}$`,
            worked: `$${base}^{-1} = \\frac{1}{${base}}$` };
    }
    if (diff === 'Medium') {
        const base = ri(rng, 2, 5), n = ri(rng, 1, 3), denom = Math.pow(base, n);
        return { clue: `${verb}\n$${base}^{-${n}}$`, answer: `1/${denom}`, answerDisplay: `$\\frac{1}{${denom}}$`,
            worked: `$${base}^{-${n}} = \\frac{1}{${base}^${n}} = \\frac{1}{${denom}}$` };
    }
    // Hard: reciprocal-base power (1/a)^(-n) = a^n, or k ÷ a^(-n) = k·a^n
    const base = ri(rng, 2, 6), n = ri(rng, 2, 3), denom = Math.pow(base, n);
    if (rng() < 0.5) {
        return { clue: `${verb}\n$\\left(\\frac{1}{${base}}\\right)^{-${n}}$`, answer: String(denom), answerDisplay: `$${denom}$`,
            worked: `$\\left(\\frac{1}{${base}}\\right)^{-${n}} = ${base}^{${n}} = ${denom}$` };
    }
    const k = ri(rng, 2, 5), ans = k * denom;
    return { clue: `Find the value of $${k} \\div ${base}^{-${n}}$`, answer: String(ans), answerDisplay: `$${ans}$`,
        worked: `$${k} \\div ${base}^{-${n}} = ${k} \\times ${base}^{${n}} = ${k} \\times ${denom} = ${ans}$` };
}

// ============================================================
// ALGEBRAIC INDICES — index laws applied to variable bases
// (x^3 × x^4 = x^7, (2m^3)^2 = 4m^6, a^0 = 1, x^-2 = 1/x^2 …)
// Core laws (multiply / divide / power / coefficients) are Stage 4 + 5;
// zero and negative indices are gated to Stage 5 in SUB_OPS.
// ============================================================
function genAlgebraicIndices(rng, diff, allowedOps) {
    const ALL = ['alg-multiply', 'alg-divide', 'alg-power',
                 'alg-coefficients', 'alg-zero', 'alg-fraction', 'alg-negative'];
    const pool = ALL.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    const VARS = ['a', 'b', 'd', 'k', 'm', 'n', 'p', 'x', 'y'];
    const v = rc(rng, VARS);
    const simp = rc(rng, ['Simplify:', 'Simplify the expression:', 'Simplify:']);

    // base^e formatter — e=1 collapses to the bare base, e=0 to "1".
    const P = (b, e) => e === 0 ? '1' : e === 1 ? b : `${b}^{${e}}`;
    // a second variable distinct from v (for two-pronumeral questions)
    const other = () => { let w = rc(rng, VARS); while (w === v) w = rc(rng, VARS); return w; };

    // -------- fractional indices on a variable base --------
    if (op === 'alg-fraction') {
        if (diff === 'Easy') {
            // x^(1/2) × x^(3/2) = x^2  (half-integer indices summing to an integer)
            const a = rc(rng, [1, 3, 5]), b = rc(rng, [1, 3, 5]), s = (a + b) / 2;   // odd/2 + odd/2: genuine halves that sum to a whole number
            return { clue: `${simp}\n$${v}^{\\frac{${a}}{2}} \\times ${v}^{\\frac{${b}}{2}}$`,
                answer: `${v}^${s}`, answerDisplay: `$${P(v, s)}$`,
                worked: `$${v}^{\\frac{${a}}{2}+\\frac{${b}}{2}} = ${v}^{\\frac{${a + b}}{2}} = ${P(v, s)}$` };
        }
        if (diff === 'Hard') {
            // negative fractional index: (k·x^p)^(−1/n) = 1 / (k'·x^(p/n)), k a perfect n-th power
            const hroots = [[2, [[4, 2], [9, 3], [16, 4], [25, 5]]], [3, [[8, 2], [27, 3], [64, 4]]]];
            const [hn, hpool] = rc(rng, hroots);
            const [hk, hkr] = rc(rng, hpool);
            const hp = hn * ri(rng, 1, 3), houtP = hp / hn;
            const hAns = houtP === 1 ? `1/(${hkr}${v})` : `1/(${hkr}${v}^${houtP})`;
            return { clue: `${simp}\n$(${hk}${P(v, hp)})^{-\\frac{1}{${hn}}}$`,
                answer: hAns, answerDisplay: `$\\dfrac{1}{${hkr}${P(v, houtP)}}$`,
                worked: `A negative index means the reciprocal: $(${hk}${P(v, hp)})^{-\\frac{1}{${hn}}} = \\dfrac{1}{(${hk}${P(v, hp)})^{\\frac{1}{${hn}}}} = \\dfrac{1}{${hkr}${P(v, houtP)}}$` };
        }
        // (k·x^p)^(1/n) where k is a perfect n-th power and p divisible by n (Medium)
        const roots = [[2, [[4, 2], [9, 3], [16, 4], [25, 5]]], [3, [[8, 2], [27, 3], [64, 4]]]];
        const [n, pool2] = rc(rng, roots);
        const [k, kr] = rc(rng, pool2);
        const p = n * ri(rng, 1, 3);
        const outP = p / n;
        return { clue: `${simp}\n$(${k}${P(v, p)})^{\\frac{1}{${n}}}$`,
            answer: `${kr}${v}^${outP}`, answerDisplay: `$${kr}${P(v, outP)}$`,
            worked: `$(${k})^{\\frac{1}{${n}}} = ${kr}$ and $(${P(v, p)})^{\\frac{1}{${n}}} = ${P(v, outP)}$, so $= ${kr}${P(v, outP)}$` };
    }

    // -------- multiply: x^m × x^n = x^(m+n) --------
    if (op === 'alg-multiply') {
        if (diff === 'Easy') {
            const m = ri(rng, 2, 5), n = ri(rng, 2, 5), s = m + n;
            return {
                clue: `${simp}\n$${P(v, m)} \\times ${P(v, n)}$`,
                answer: `${v}^${s}`,
                answerDisplay: `$${P(v, s)}$`,
                worked: `$${P(v, m)} \\times ${P(v, n)} = ${v}^{${m}+${n}} = ${P(v, s)}$`,
            };
        }
        if (diff === 'Medium') {
            const a = ri(rng, 2, 4), b = ri(rng, 2, 4), c = ri(rng, 2, 4), s = a + b + c;
            return {
                clue: `${simp}\n$${P(v, a)} \\times ${P(v, b)} \\times ${P(v, c)}$`,
                answer: `${v}^${s}`,
                answerDisplay: `$${P(v, s)}$`,
                worked: `$${v}^{${a}+${b}+${c}} = ${P(v, s)}$`,
            };
        }
        // Hard: two different pronumerals
        const w = other();
        const a1 = ri(rng, 2, 4), b1 = ri(rng, 2, 3), a2 = ri(rng, 2, 3), b2 = ri(rng, 2, 4);
        const sv = a1 + a2, sw = b1 + b2;
        return {
            clue: `${simp}\n$${P(v, a1)}${P(w, b1)} \\times ${P(v, a2)}${P(w, b2)}$`,
            answer: `${v}^${sv}${w}^${sw}`,
            answerDisplay: `$${P(v, sv)}${P(w, sw)}$`,
            worked: `$${P(v, a1)}${P(w, b1)} \\times ${P(v, a2)}${P(w, b2)} = ${P(v, sv)}${P(w, sw)}$`,
        };
    }

    // -------- divide: x^m ÷ x^n = x^(m-n) --------
    if (op === 'alg-divide') {
        if (diff === 'Easy') {
            const n = ri(rng, 2, 4), d = ri(rng, 2, 4), m = n + d; // m > n keeps result positive
            return {
                clue: `${simp}\n$${P(v, m)} \\div ${P(v, n)}$`,
                answer: `${v}^${d}`,
                answerDisplay: `$${P(v, d)}$`,
                worked: `$${P(v, m)} \\div ${P(v, n)} = ${v}^{${m}-${n}} = ${P(v, d)}$`,
            };
        }
        if (diff === 'Medium') {
            const n = ri(rng, 2, 5), d = ri(rng, 1, 4), m = n + d;
            return {
                clue: `${simp}\n$\\dfrac{${P(v, m)}}{${P(v, n)}}$`,
                answer: `${v}^${d}`,
                answerDisplay: `$${P(v, d)}$`,
                worked: `$\\frac{${P(v, m)}}{${P(v, n)}} = ${v}^{${m}-${n}} = ${P(v, d)}$`,
            };
        }
        // Hard: coefficients that divide evenly
        const c2 = ri(rng, 2, 5), q = ri(rng, 2, 6), c1 = c2 * q;
        const n = ri(rng, 1, 4), d = ri(rng, 1, 4), m = n + d;
        return {
            clue: `${simp}\n$\\dfrac{${c1}${P(v, m)}}{${c2}${P(v, n)}}$`,
            answer: `${q}${v}^${d}`,
            answerDisplay: `$${q}${P(v, d)}$`,
            worked: `$\\frac{${c1}}{${c2}} = ${q}$, $${v}^{${m}-${n}} = ${P(v, d)}$, so $${q}${P(v, d)}$`,
        };
    }

    // -------- power of a power: (x^m)^n = x^(mn) --------
    if (op === 'alg-power') {
        if (diff === 'Easy') {
            const m = ri(rng, 2, 4), n = ri(rng, 2, 3), p = m * n;
            return {
                clue: `${simp}\n$(${P(v, m)})^{${n}}$`,
                answer: `${v}^${p}`,
                answerDisplay: `$${P(v, p)}$`,
                worked: `$(${P(v, m)})^{${n}} = ${v}^{${m} \\times ${n}} = ${P(v, p)}$`,
            };
        }
        if (diff === 'Medium') {
            // two pronumerals inside the bracket
            const w = other();
            const a = ri(rng, 2, 3), b = ri(rng, 2, 3), n = ri(rng, 2, 3);
            return {
                clue: `${simp}\n$(${P(v, a)}${P(w, b)})^{${n}}$`,
                answer: `${v}^${a * n}${w}^${b * n}`,
                answerDisplay: `$${P(v, a * n)}${P(w, b * n)}$`,
                worked: `$(${P(v, a)}${P(w, b)})^{${n}} = ${P(v, a * n)}${P(w, b * n)}$`,
            };
        }
        // Hard: product of two raised powers
        const a = ri(rng, 2, 4), na = ri(rng, 2, 3), b = ri(rng, 2, 4), nb = ri(rng, 2, 3);
        const tot = a * na + b * nb;
        return {
            clue: `${simp}\n$(${P(v, a)})^{${na}} \\times (${P(v, b)})^{${nb}}$`,
            answer: `${v}^${tot}`,
            answerDisplay: `$${P(v, tot)}$`,
            worked: `$${v}^{${a * na}} \\times ${v}^{${b * nb}} = ${P(v, tot)}$`,
        };
    }

    // -------- coefficients combined with the index laws --------
    if (op === 'alg-coefficients') {
        if (diff === 'Easy') {
            // c1·x^m × c2·x^n = (c1·c2)·x^(m+n)
            const c1 = ri(rng, 2, 5), c2 = ri(rng, 2, 5);
            const m = ri(rng, 2, 4), n = ri(rng, 1, 3), s = m + n, c = c1 * c2;
            return {
                clue: `${simp}\n$${c1}${P(v, m)} \\times ${c2}${P(v, n)}$`,
                answer: `${c}${v}^${s}`,
                answerDisplay: `$${c}${P(v, s)}$`,
                worked: `$${c1} \\times ${c2} = ${c}$, $${P(v, m)} \\times ${P(v, n)} = ${P(v, s)}$, so $${c}${P(v, s)}$`,
            };
        }
        if (diff === 'Medium') {
            // (c·x^m)^n = c^n·x^(mn)
            const c = ri(rng, 2, 5), m = ri(rng, 2, 3), n = ri(rng, 2, 3);
            const cp = Math.pow(c, n), p = m * n;
            return {
                clue: `${simp}\n$(${c}${P(v, m)})^{${n}}$`,
                answer: `${cp}${v}^${p}`,
                answerDisplay: `$${cp}${P(v, p)}$`,
                worked: `$(${c}${P(v, m)})^{${n}} = ${c}^{${n}}${v}^{${m} \\times ${n}} = ${cp}${P(v, p)}$`,
            };
        }
        // Hard: (c·x^m)^n × x^p
        const c = ri(rng, 2, 4), m = ri(rng, 2, 3), n = ri(rng, 2, 3), p = ri(rng, 1, 4);
        const cp = Math.pow(c, n), tot = m * n + p;
        return {
            clue: `${simp}\n$(${c}${P(v, m)})^{${n}} \\times ${P(v, p)}$`,
            answer: `${cp}${v}^${tot}`,
            answerDisplay: `$${cp}${P(v, tot)}$`,
            worked: `$(${c}${P(v, m)})^{${n}} = ${cp}${P(v, m * n)}$, then $\\times ${P(v, p)} = ${cp}${P(v, tot)}$`,
        };
    }

    // -------- zero index (Stage 5): x^0 = 1 --------
    if (op === 'alg-zero') {
        if (diff === 'Easy') {
            // A letter or a number base: each base gives a different question.
            const base = rng() < 0.5 ? v : String(ri(rng, 2, 9));
            return {
                clue: `${simp}\n$${base}^{0}$`,
                answer: '1',
                answerDisplay: '$1$',
                worked: `Any non-zero base to the power $0$ equals $1$, so $${base}^0 = 1$.`,
            };
        }
        if (diff === 'Medium') {
            // c·x^0 = c
            const c = ri(rng, 2, 9);
            return {
                clue: `${simp}\n$${c}${v}^{0}$`,
                answer: String(c),
                answerDisplay: `$${c}$`,
                worked: `$${v}^0 = 1$, so $${c}${v}^0 = ${c} \\times 1 = ${c}$.`,
            };
        }
        // Hard: (c·x^m)^0 + k = 1 + k
        const k = ri(rng, 1, 8), c = ri(rng, 2, 6), m = ri(rng, 2, 4);
        return {
            clue: `${simp}\n$(${c}${P(v, m)})^{0} + ${k}$`,
            answer: String(1 + k),
            answerDisplay: `$${1 + k}$`,
            worked: `$(${c}${P(v, m)})^0 = 1$, so $1 + ${k} = ${1 + k}$.`,
        };
    }

    // -------- negative index (Stage 5): x^-n = 1/x^n --------
    if (op === 'alg-negative') {
        if (diff === 'Easy') {
            const n = ri(rng, 2, 4);
            return {
                clue: `Express $${v}^{-${n}}$ with a positive index.`,
                answer: `1/${v}^${n}`,
                answerDisplay: `$\\dfrac{1}{${P(v, n)}}$`,
                worked: `$${v}^{-${n}} = \\frac{1}{${P(v, n)}}$`,
            };
        }
        if (diff === 'Medium') {
            // c·x^-n = c / x^n
            const c = ri(rng, 2, 6), n = ri(rng, 2, 4);
            return {
                clue: `Write $${c}${v}^{-${n}}$ with a positive index.`,
                answer: `${c}/${v}^${n}`,
                answerDisplay: `$\\dfrac{${c}}{${P(v, n)}}$`,
                worked: `$${c}${v}^{-${n}} = \\frac{${c}}{${P(v, n)}}$`,
            };
        }
        // Hard: x^m ÷ x^n with m < n → negative index → unit fraction
        const m = ri(rng, 1, 3), extra = ri(rng, 2, 4), n = m + extra;
        return {
            clue: `${simp}\n$${P(v, m)} \\div ${P(v, n)}$`,
            answer: `1/${v}^${extra}`,
            answerDisplay: `$\\dfrac{1}{${P(v, extra)}}$`,
            worked: `$${v}^{${m}-${n}} = ${v}^{-${extra}} = \\frac{1}{${P(v, extra)}}$`,
        };
    }

    return null;
}

// ============================================================
// LINEAR RELATIONSHIPS (Cartesian-plane work)
// ============================================================
function _linEqStr(m, c) {
    const mStr = m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
    const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`);
    return { mStr, cStr, full: `${mStr}${cStr}` };
}

// ---- Linear relationships: line-equation formatting helpers ----
// Signed rational n/d as LaTeX, e.g. (-3, 4) → "-\frac{3}{4}".
function _ltxFrac(n, d) {
    const s = simplify(n, d);
    const sg = (s.n < 0) !== (s.d < 0) ? '-' : '';
    const an = Math.abs(s.n), ad = Math.abs(s.d);
    return ad === 1 ? `${sg}${an}` : `${sg}\\frac{${an}}{${ad}}`;
}
// y = (mn/md)x + (cn/cd) as LaTeX (constant omitted when zero).
function _lineTex(mn, md, cn, cd = 1) {
    const m = simplify(mn, md), c = simplify(cn, cd);
    const mTxt = m.d === 1 && Math.abs(m.n) === 1 ? (m.n < 0 ? '-' : '') : _ltxFrac(m.n, m.d);
    const cTxt = c.n === 0 ? '' : ` ${c.n < 0 ? '-' : '+'} ${_ltxFrac(Math.abs(c.n), c.d)}`;
    return `y = ${mTxt}x${cTxt}`;
}
// Plain-text answer key form with an integer intercept: y=(-3/4)x+2, y=2x-5.
function _linePlain(mn, md, c) {
    const m = simplify(mn, md);
    const mTxt = m.d === 1 ? (m.n === 1 ? '' : m.n === -1 ? '-' : String(m.n)) : `(${m.n}/${m.d})`;
    return `y=${mTxt}x${c === 0 ? '' : (c > 0 ? '+' : '-') + Math.abs(c)}`;
}
// Ax + By + C = 0 with integer coefficients ("1x" / "1y" never printed).
function _generalForm(A, B, C, normalise = false) {
    if (normalise) {
        const g = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C)) || 1;
        A /= g; B /= g; C /= g;
        if (A < 0 || (A === 0 && B < 0)) { A = -A; B = -B; C = -C; }
    }
    const cx = (k, v) => (Math.abs(k) === 1 ? '' : String(Math.abs(k))) + v;
    const tex = `${A < 0 ? '-' : ''}${cx(A, 'x')} ${B < 0 ? '-' : '+'} ${cx(B, 'y')}${C === 0 ? '' : ` ${C < 0 ? '-' : '+'} ${Math.abs(C)}`} = 0`;
    return { A, B, C, tex, plain: tex.replace(/ /g, '') };
}

// Equation of a line, Core (MA5-LIN-C-02): horizontal y = c, vertical x = k and
// y = mx + c. Point-gradient and two-point forms are Path (equation-from-gp) and are not used.
function _genLineEquation(rng, diff) {
    if (diff === 'Easy') {
        const kind = rc(rng, ['horiz', 'vert', 'classify', 'grad']);
        const x = ri(rng, -6, 6), y = ri(rng, -6, 6);
        if (kind === 'horiz') {
            return { clue: rc(rng, [
                `Find the equation of the horizontal line through $(${x}, ${y})$.`,
                `Write the equation of the line through $(${x}, ${y})$ that is parallel to the $x$-axis.`,
            ]), answer: `y=${y}`, answerDisplay: `$y = ${y}$`,
                worked: `A horizontal line keeps the same $y$-value, so $y = ${y}$` };
        }
        if (kind === 'vert') {
            return { clue: rc(rng, [
                `Find the equation of the vertical line through $(${x}, ${y})$.`,
                `Write the equation of the line through $(${x}, ${y})$ that is parallel to the $y$-axis.`,
            ]), answer: `x=${x}`, answerDisplay: `$x = ${x}$`,
                worked: `A vertical line keeps the same $x$-value, so $x = ${x}$` };
        }
        if (kind === 'classify') {
            const horiz = rng() < 0.5;
            const k = ri(rng, -6, 6);
            const eq = horiz ? `y = ${k}` : `x = ${k}`;
            return { clue: rc(rng, [
                `Is the line $${eq}$ horizontal or vertical?`,
                `State whether $${eq}$ is a horizontal or a vertical line.`,
            ]), answer: horiz ? 'horizontal' : 'vertical', answerDisplay: horiz ? 'horizontal' : 'vertical',
                noWorking: true, worked: horiz ? '$y = c$ has no $x$ term, so the line is horizontal'
                              : '$x = k$ has no $y$ term, so the line is vertical' };
        }
        // gradient of a horizontal line (0) or a vertical line (undefined)
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `What is the gradient of the line $y = ${y}$?`,
                `Find the gradient of the horizontal line $y = ${y}$.`,
            ]), answer: '0', answerDisplay: '$m = 0$',
                noWorking: true, worked: 'A horizontal line has no rise, so $m = 0$' };
        }
        return { clue: rc(rng, [
            `What is the gradient of the line $x = ${x}$?`,
            `Find the gradient of the vertical line $x = ${x}$.`,
        ]), answer: 'undefined', answerDisplay: '$\\text{undefined}$',
            noWorking: true, worked: 'A vertical line has no run, so its gradient is not defined' };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // write y = mx + c from a gradient (integer or fraction) and a y-intercept
            const [n, d] = rc(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2],
                                    [1, 3], [-1, 3], [2, 3], [-2, 3], [1, 4], [-1, 4], [3, 4], [-3, 4]]);
            const c = ri(rng, -6, 6);
            const gTxt = _ltxFrac(n, d);
            const tex = _lineTex(n, d, c);
            return { clue: rc(rng, [
                `A line has gradient $${gTxt}$ and $y$-intercept $${c}$. Write its equation in the form $y = mx + c$.`,
                `Find the equation of the line with gradient $${gTxt}$ and $y$-intercept $${c}$.`,
                `Write the equation of the straight line with gradient $${gTxt}$ that crosses the $y$-axis at $(0, ${c})$.`,
            ]), answer: _linePlain(n, d, c), answerDisplay: `$${tex}$`,
                worked: `$m = ${gTxt}$ and $c = ${c}$, so $${tex}$` };
        }
        // state m and c from y = c ± kx
        const k = rc(rng, [1, 2, 3, 4, 5, 6]);
        const c = rc(rng, [-7, -5, -4, -3, -2, -1, 2, 3, 4, 5, 6, 7]);
        const minus = rng() < 0.5;
        const m = minus ? -k : k;
        const kTxt = k === 1 ? '' : String(k);
        const eq = `y = ${c} ${minus ? '-' : '+'} ${kTxt}x`;
        const mStr = m === 1 ? '' : m === -1 ? '-' : String(m);
        return { clue: rc(rng, [
            `State the gradient and the $y$-intercept of $${eq}$.`,
            `For the line $${eq}$, write down the gradient $m$ and the $y$-intercept $c$.`,
            `Identify $m$ and $c$ in the equation $${eq}$.`,
        ]), answer: `m=${m}, c=${c}`, answerDisplay: `$m = ${m}$, $c = ${c}$`,
            worked: `Rewrite as $y = ${mStr}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}$: gradient $${m}$, $y$-intercept $${c}$` };
    }

    // Hard: from a graph (number plane, one plotted point on the y-axis) or from a description.
    const [n, d] = rc(rng, [[1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2],
                            [2, 3], [-2, 3], [1, 3], [-1, 3]]);
    const c = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const cy = c + n;
    const gTxt = _ltxFrac(n, d);
    const tex = _lineTex(n, d, c);
    const ans = _linePlain(n, d, c);
    if (rng() < 0.5) {
        return { clue: rc(rng, [
            `The diagram shows a straight line through two marked points, one of which lies on the $y$-axis. Find the equation of the line in the form $y = mx + c$.`,
            `Use the graph to find the equation of the line. Give your answer in the form $y = mx + c$.`,
            `A straight line passes through the two plotted points. Write its equation in the form $y = mx + c$.`,
        ]), answer: ans, answerDisplay: `$${tex}$`,
            worked: `$y$-intercept $c = ${c}$; rise $${n}$ over run $${d}$ gives $m = ${gTxt}$, so $${tex}$`,
            diagram: { type: 'number-plane', pts: [[0, c], [d, cy]], line: true, essential: true } };
    }
    return { clue: rc(rng, [
        `A line passes through $(0, ${c})$ and $(${d}, ${cy})$. Find its equation in the form $y = mx + c$.`,
        `Find the equation of the straight line that passes through $(0, ${c})$ and $(${d}, ${cy})$.`,
        `The line joins $(0, ${c})$ to $(${d}, ${cy})$. Write its equation as $y = mx + c$.`,
    ]), answer: ans, answerDisplay: `$${tex}$`,
        worked: `$c = ${c}$ from $(0, ${c})$; gradient $= \\frac{${cy} - (${c})}{${d} - 0} = ${gTxt}$, so $${tex}$` };
}

// Parallel / perpendicular lines (MA5-LIN-C-02). Each difficulty uses its own templates.
// Easy: parallel through a point (one step: same gradient, then c).
// Medium: perpendicular from a given gradient (negative reciprocal, then c).
// Hard: the perpendicular needs an extra step first: its gradient from two points,
// from general form ax + by + c = 0, or through the intersection of two lines.
function _genParallelPerp(rng, diff) {
    if (diff === 'Easy') {
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? 1 : -1);
        const c0 = ri(rng, -6, 6);
        const c = y1 - m * x1;
        const { full } = _linEqStr(m, c0);
        const { full: ansFull } = _linEqStr(m, c);
        const pt = `$(${x1}, ${y1})$`, given = `$y = ${full}$`;
        const clue = rc(rng, [
            `Find the equation of the line *parallel* to ${given} that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `A line passes through ${pt} and is *parallel* to ${given}. Find its equation in the form $y = mx + c$.`,
            `Find the equation of the line through ${pt} that is *parallel* to ${given}. Write it as $y = mx + c$.`,
            `Write, as $y = mx + c$, the line through ${pt} with the same gradient as ${given}.`,
        ]);
        return {
            clue,
            answer: `y=${ansFull}`, answerDisplay: `$y = ${ansFull}$`,
            worked: `Parallel ⇒ same gradient $${m}$. $c = ${y1} - (${m})(${x1}) = ${c}$, so $y = ${ansFull}$.`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // gradient given as a fraction; perpendicular gradient is the integer p
            const p = ri(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
            const givenGrad = p < 0 ? `\\frac{1}{${-p}}` : `-\\frac{1}{${p}}`;
            const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
            const c = y1 - p * x1;
            const { full: ansFull } = _linEqStr(p, c);
            const pt = `$(${x1}, ${y1})$`, g = `$${givenGrad}$`;
            const clue = rc(rng, [
                `A line has gradient ${g}. Find the equation of the line *perpendicular* to it that passes through ${pt}, as $y = mx + c$.`,
                `Find the line *perpendicular* to a line of gradient ${g} that passes through ${pt}. Give it as $y = mx + c$.`,
            ]);
            return {
                clue,
                answer: `y=${ansFull}`, answerDisplay: `$y = ${ansFull}$`,
                worked: `Perpendicular gradient $= ${p}$. $c = ${y1} - (${p})(${x1}) = ${c}$, so $y = ${ansFull}$.`,
            };
        }
        // given gradient is an integer m, so the perpendicular gradient is -1/m; x1 = m·k keeps c integer
        const m = ri(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
        const k = ri(rng, -3, 3) || 1, x1 = m * k, y1 = ri(rng, -8, 8);
        const c0 = ri(rng, -6, 6);
        const C = y1 + k;                       // c = y1 - (-1/m)(x1) = y1 + k
        const pn = m < 0 ? 1 : -1, pd = Math.abs(m);   // perpendicular gradient pn/pd = -1/m
        const { full } = _linEqStr(m, c0);
        const pt = `$(${x1}, ${y1})$`;
        const clue = rc(rng, [
            `Find the equation of the line *perpendicular* to $y = ${full}$ that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `A line through ${pt} is *perpendicular* to $y = ${full}$. Find its equation in the form $y = mx + c$.`,
        ]);
        return {
            clue,
            answer: `${_linePlain(pn, pd, C)}`, answerDisplay: `$${_lineTex(pn, pd, C)}$`,
            worked: `Gradient of the given line $= ${m}$, so the perpendicular gradient is $${_ltxFrac(pn, pd)}$; $c = ${y1} ${k < 0 ? '-' : '+'} ${Math.abs(k)} = ${C}$ (since $x_1 \\div ${m} = ${k}$), so $${_lineTex(pn, pd, C)}$.`,
        };
    }

    // Hard
    const t = ri(rng, 0, 2);
    if (t === 0) {
        // perpendicular to the line through two points: gradient dy/dx = -1/M
        const M = rc(rng, [-3, -2, -1, 1, 2, 3]), s = rc(rng, [1, 2]);
        const dy = s, dx = -M * s;
        const x1 = ri(rng, -5, 2), y1 = ri(rng, -6, 6);
        const x2 = x1 + dx, y2 = y1 + dy;
        const x3 = ri(rng, -5, 5), y3 = ri(rng, -6, 6);
        const C = y3 - M * x3;
        const { full } = _linEqStr(M, C);
        const pts = `$(${x1}, ${y1})$ and $(${x2}, ${y2})$`, through = `$(${x3}, ${y3})$`;
        const clue = rc(rng, [
            `Find the equation of the line *perpendicular* to the line through ${pts} that passes through ${through}. Give your answer as $y = mx + c$.`,
            `The line through ${pts} is drawn. Find the equation, as $y = mx + c$, of the line through ${through} that is *perpendicular* to it.`,
        ]);
        return {
            clue,
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient of the given line $= \\frac{${y2} - (${y1})}{${x2} - (${x1})} = ${_ltxFrac(dy, dx)}$, so the perpendicular gradient is $${M}$; $c = ${y3} - (${M})(${x3}) = ${C}$, so $y = ${full}$.`,
        };
    }
    if (t === 1) {
        // perpendicular to a line in general form a x + (aM) y + c0 = 0, gradient -1/M
        const M = rc(rng, [-3, -2, -1, 1, 2, 3]), a = rc(rng, [1, 2, 3]);
        const c0 = ri(rng, -9, 9) || 4;
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -8, 8);
        const C = y1 - M * x1;
        const { full } = _linEqStr(M, C);
        const g = _generalForm(a, a * M, c0);
        const pt = `$(${x1}, ${y1})$`;
        const clue = rc(rng, [
            `Find the equation of the line *perpendicular* to $${g.tex}$ that passes through ${pt}. Give your answer as $y = mx + c$.`,
            `The line $${g.tex}$ is given. Find the equation of the line through ${pt} that is *perpendicular* to it, as $y = mx + c$.`,
        ]);
        return {
            clue,
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient of $${g.tex}$ is $${_ltxFrac(-a, a * M)}$, so the perpendicular gradient is $${M}$; $c = ${y1} - (${M})(${x1}) = ${C}$, so $y = ${full}$.`,
        };
    }
    // perpendicular to y = m1 x + c1 through the intersection with y = m2 x + c2
    const m1 = rc(rng, [-2, -1, 1, 2]);
    const m2 = rc(rng, [-3, -2, -1, 1, 2, 3].filter(v => v !== m1));
    const k = ri(rng, -3, 3), X = m1 * k, Y = ri(rng, -6, 6);
    const c1 = Y - m1 * X, c2 = Y - m2 * X;
    if (Math.abs(c1) > 12 || Math.abs(c2) > 12 || c1 === 0 || c2 === 0) return _genParallelPerp(rng, diff);
    const C = Y + k;                          // perpendicular gradient -1/m1 through (X, Y): c = Y + X/m1
    const pn = m1 < 0 ? 1 : -1, pd = Math.abs(m1);
    const f1 = _linEqStr(m1, c1).full, f2 = _linEqStr(m2, c2).full;
    const clue = rc(rng, [
        `Line $L_1$ has equation $y = ${f1}$ and line $L_2$ has equation $y = ${f2}$. Find the equation of the line *perpendicular* to $L_1$ that passes through the point where $L_1$ and $L_2$ intersect. Give your answer as $y = mx + c$.`,
        `The lines $y = ${f1}$ and $y = ${f2}$ meet at a point. Find the equation, as $y = mx + c$, of the line through that point that is *perpendicular* to $y = ${f1}$.`,
    ]);
    return {
        clue,
        answer: `${_linePlain(pn, pd, C)}`, answerDisplay: `$${_lineTex(pn, pd, C)}$`,
        worked: `Equate $${f1} = ${f2}$ to get $x = ${X}$, then $y = ${Y}$; the perpendicular gradient is $${_ltxFrac(pn, pd)}$, so $c = ${Y} ${k < 0 ? '-' : '+'} ${Math.abs(k)} = ${C}$, giving $${_lineTex(pn, pd, C)}$.`,
    };
}

function genLinear(rng, diff, allowedOps) {
    const OPS = ['plot-line', 'pattern-rule', 'gradient-two-points', 'midpoint', 'intercepts',
                 'distance', 'line-equation', 'equation-from-gp', 'parallel-perp', 'general-form'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'parallel-perp') return _genParallelPerp(rng, diff);
    if (op === 'line-equation') return _genLineEquation(rng, diff);

    // ---- general form Ax + By + C = 0 (MA5-LIN-C-01) ----
    // Easy: y = mx + c → general form; Medium: intercepts / rearrange to y = mx + c;
    // Hard: fractional and negative gradients in both directions.
    if (op === 'general-form') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 5), c = ri(rng, 1, 8) * (rng() < 0.5 ? 1 : -1);
            const g = _generalForm(m, -1, c);
            const { full } = _linEqStr(m, c);
            return { clue: rc(rng, [
                    `Rewrite $y = ${full}$ in the general form $ax + by + c = 0$.`,
                    `Write $y = ${full}$ in the form $ax + by + c = 0$.`,
                    `Express $y = ${full}$ in general form, $ax + by + c = 0$.`,
                    `Change $y = ${full}$ to the form $ax + by + c = 0$, using integer coefficients.`,
                    `Write the line $y = ${full}$ in general form, $ax + by + c = 0$.`,
                    `Rearrange $y = ${full}$ into the form $ax + by + c = 0$.`,
                    `Convert $y = ${full}$ to general form.`,
                    `Write the equation $y = ${full}$ with all terms on one side, in the form $ax + by + c = 0$.`,
                ]),
                answer: g.plain, answerDisplay: `$${g.tex}$`,
                worked: `Move every term to one side: $0 = ${m}x - y ${c < 0 ? '-' : '+'} ${Math.abs(c)}$, so $${g.tex}$.` };
        }
        if (diff === 'Medium') {
            if (rng() < 0.5) {
                let xInt = ri(rng, -6, 6); if (xInt === 0) xInt = 2;
                let yInt = ri(rng, -6, 6); if (yInt === 0) yInt = 3;
                // Line through (xInt,0) & (0,yInt): yInt·x + xInt·y − xInt·yInt = 0
                let A = yInt, B = xInt, C = -xInt * yInt;
                if (A < 0) { A = -A; B = -B; C = -C; }   // keep leading coeff positive
                const bSign = B < 0 ? `- ${-B}y` : `+ ${B}y`;
                const cSign = C < 0 ? `- ${-C}` : `+ ${C}`;
                const eqn = `${A}x ${bSign} ${cSign} = 0`;
                if (rng() < 0.5) {
                    return { clue: `Find the *x-intercept* of the line $${eqn}$.`,
                        answer: String(xInt), answerDisplay: `$(${xInt}, 0)$`,
                        worked: `Set $y = 0$: $${A}x ${cSign} = 0 \\Rightarrow x = ${xInt}$.` };
                }
                return { clue: `Find the *y-intercept* of the line $${eqn}$.`,
                    answer: String(yInt), answerDisplay: `$(0, ${yInt})$`,
                    worked: `Set $x = 0$: $${bSign} ${cSign} = 0 \\Rightarrow y = ${yInt}$.` };
            }
            // rearrange Ax ± y + C = 0 into y = mx + c (integer gradient, often negative)
            const A = ri(rng, 1, 6), B = rng() < 0.5 ? 1 : -1;
            const C = ri(rng, 1, 9) * (rng() < 0.5 ? 1 : -1);
            const g = _generalForm(A, B, C);
            const m = -A / B, c = -C / B;
            const { full } = _linEqStr(m, c);
            return { clue: `Rewrite $${g.tex}$ in the form $y = mx + c$.`,
                answer: `y=${_linEqStr(m, c).mStr}${_linEqStr(m, c).cStr.replace(/ /g, '')}`, answerDisplay: `$y = ${full}$`,
                worked: `Make $y$ the subject: $y = ${full}$.` };
        }
        // Hard
        if (rng() < 0.5) {
            // y = (p/q)x + c  (possibly fractional c) → integer general form
            let p = ri(rng, 1, 5) * (rng() < 0.5 ? 1 : -1), q = ri(rng, 2, 5);
            if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
            const fracC = rng() < 0.4;
            const cd = fracC ? rc(rng, [2, 3, 4]) : 1;
            const cn = fracC ? rc(rng, [1, 3, 5].filter(v => v % cd !== 0)) * (rng() < 0.5 ? 1 : -1) : ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
            const L = lcm(q, cd);
            const g = _generalForm(p * L / q, -L, cn * L / cd, true);
            const tex = _lineTex(p, q, cn, cd);
            return { clue: `Rewrite $${tex}$ in the general form $ax + by + c = 0$, where $a$, $b$ and $c$ are integers and $a$ is positive.`,
                answer: g.plain, answerDisplay: `$${g.tex}$`,
                worked: `Multiply both sides by $${L}$ to clear the fractions, then collect all terms on one side: $${g.tex}$.` };
        }
        // general form with a fractional gradient → y = mx + c
        let p = ri(rng, 1, 7) * (rng() < 0.5 ? 1 : -1), q = ri(rng, 2, 5);
        if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
        const c = ri(rng, 1, 6) * (rng() < 0.5 ? 1 : -1);
        const g = _generalForm(p, -q, q * c, true);       // p·x − q·y + q·c = 0
        return { clue: `Rewrite $${g.tex}$ in the form $y = mx + c$.`,
            answer: _linePlain(p, q, c), answerDisplay: `$${_lineTex(p, q, c)}$`,
            worked: `Make $y$ the subject: $${q}y = ${p}x ${c < 0 ? '-' : '+'} ${q * Math.abs(c)}$, so $${_lineTex(p, q, c)}$.` };
    }

    // ---- number-pattern rule  T = an + b  (MA4-LIN-C-01) ----
    if (op === 'pattern-rule') {
        const a = ri(rng, 2, diff === 'Easy' ? 4 : 6);            // common difference
        const b = diff === 'Easy' ? ri(rng, 0, 4) : ri(rng, -3, 6); // first-term offset
        const term = (n) => a * n + b;
        const fmtRule = (a === 1 ? 'n' : `${a}n`) + (b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`);
        const seq = [1, 2, 3, 4].map(term);
        // Easy: matchstick/toothpick context (the guide's hexagon style)
        if (diff === 'Easy' && rng() < 0.5) {
            const shape = rc(rng, ['squares', 'triangles', 'hexagons', 'pentagons', 'octagons']);
            return {
                clue: `A pattern of ${shape} is made from matchsticks. 1 shape uses $${term(1)}$, 2 use $${term(2)}$, 3 use $${term(3)}$. Write a rule for the number of matchsticks $T$ for $n$ shapes.`,
                answer: `T=${fmtRule}`,
                answerDisplay: `$T = ${fmtRule}$`,
                worked: `Each extra shape adds $${a}$ matchsticks, so $T = ${fmtRule}$ (check: $n=1 \\Rightarrow ${term(1)}$).`,
            };
        }
        if (diff === 'Hard') {
            // Hard works with the rule rather than just extending the pattern: which term
            // has a given value, is a value in the pattern (justify), the gap between two
            // terms, or a later term of the pattern.
            const seqTxt = `${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots`;
            const hv = ri(rng, 0, 3);
            if (hv === 0) {
                const k = ri(rng, 6, 20), V = term(k);
                return {
                    clue: rc(rng, [
                        `The $n$th term of a pattern is $T_n = ${fmtRule}$. Which term of the pattern has the value $${V}$?`,
                        `For the rule $T_n = ${fmtRule}$, find the position $n$ of the term whose value is $${V}$.`,
                    ]),
                    answer: String(k),
                    answerDisplay: `$n = ${k}$`,
                    worked: `$${V} = ${fmtRule}$, so $n = \\frac{${V - b}}{${a}} = ${k}$`,
                };
            }
            if (hv === 1) {
                const yes = rng() < 0.5;
                const V = yes ? term(ri(rng, 5, 15)) : (a >= 2 ? term(ri(rng, 5, 15)) + 1 : term(1) - 1);
                const isYes = yes || (V - b) / a >= 1 && Number.isInteger((V - b) / a);
                return {
                    clue: rc(rng, [
                        `Is $${V}$ a term of the pattern with $n$th term $T_n = ${fmtRule}$, for $n = 1, 2, 3, \\dots$? Answer *Yes* or *No*.`,
                        `Using $T_n = ${fmtRule}$ with $n = 1, 2, 3, \\dots$, could $${V}$ be a term of the pattern? Answer *Yes* or *No*.`,
                    ]),
                    answer: isYes ? 'Yes' : 'No',
                    answerDisplay: isYes ? 'Yes' : 'No',
                    worked: `$${V} = ${fmtRule}$ gives $n = \\frac{${V - b}}{${a}}$, which ${isYes ? 'is a whole number of at least $1$, so Yes' : 'is not a whole number of at least $1$, so No'}`,
                };
            }
            if (hv === 2) {
                const p = ri(rng, 8, 20), q = ri(rng, 2, 7);
                return {
                    clue: rc(rng, [
                        `For the pattern $${seqTxt}$, find the difference between the term in position $${p}$ and the term in position $${q}$.`,
                        `In the pattern $${seqTxt}$, how much larger is the term in position $${p}$ than the term in position $${q}$?`,
                    ]),
                    answer: String(a * (p - q)),
                    answerDisplay: `$${a * (p - q)}$`,
                    worked: `Common difference $= ${a}$, so $(T_{${p}} - T_{${q}}) = ${a} \\times (${p} - ${q}) = ${a * (p - q)}$`,
                };
            }
            const n = ri(rng, 8, 20);
            return {
                clue: `The pattern $${seqTxt}$ continues in the same way. What is term number $${n}$?`,
                answer: String(term(n)),
                answerDisplay: `$${term(n)}$`,
                worked: `Rule: $T_n = ${fmtRule}$. $T_{${n}} = ${a} \\times ${n}${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`} = ${term(n)}$`,
            };
        }
        return {
            clue: `${rc(rng, ['Write a rule for the $n$th term of the pattern', 'Find a rule for the $n$th term of the pattern',
                'Give a formula for the $n$th term of the pattern', 'Find the rule for the $n$th term of the number pattern'])} $${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, \\dots$`,
            answer: `T=${fmtRule}`,
            answerDisplay: `$T_n = ${fmtRule}$`,
            worked: `Common difference $= ${a}$, so $${eqChain('T_n', `${a}n${b === 0 ? '' : b > 0 ? ` + ${b}` : ` - ${-b}`}`, fmtRule)}$`,
        };
    }

    // Hard uses only the worded and reverse forms below, not the shared diagram sentences.
    if (op === 'plot-line' && diff !== 'Hard' && rng() < 0.45) {
        // Read a straight line drawn on a number plane (data lives in the graph).
        const mAbs = diff === 'Easy' ? ri(rng, 1, 2) : ri(rng, 1, 3);
        const m = diff === 'Easy' ? mAbs : mAbs * (rng() < 0.4 ? -1 : 1);
        const c = ri(rng, -3, 3);
        const k = Math.abs(m) >= 3 ? 1 : ri(rng, 1, 2);
        const line = { m, c };
        const win = { xMin: -5, xMax: 6, yMin: -8, yMax: 8 };
        const ptA = [0, c], ptB = [k, m * k + c];
        const kind = diff === 'Easy' ? rc(rng, ['gradient', 'intercept', 'read']) : rc(rng, ['gradient', 'intercept', 'read', 'equation']);
        const { full } = _linEqStr(m, c);
        if (kind === 'gradient') {
            return { clue: rc(rng, ['Find the *gradient* of the line shown.', 'What is the *gradient* of the straight line drawn on the number plane?']),
                answer: String(m), answerDisplay: `$${m}$`,
                worked: `Rise over run between $(${ptA}) $ and $(${ptB})$: $\\frac{${ptB[1] - ptA[1]}}{${k}} = ${m}$`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[ptA[0], ptA[1], 'coords'], [ptB[0], ptB[1], 'coords']] } };
        }
        if (kind === 'intercept') {
            return { clue: rc(rng, ['State the *y-intercept* of the line shown.', 'Where does the line cross the $y$-axis? Give the $y$-intercept.']),
                answer: String(c), answerDisplay: `$${c}$`, worked: `The line crosses the $y$-axis at $y = ${c}$.`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [] } };
        }
        if (kind === 'read') {
            // Only an x whose point lies inside the drawn window (y from -8 to 8);
            // x = 1 always qualifies, since |m| <= 3 and |c| <= 3.
            const xr = rc(rng, [1, 2, 3].filter(x => Math.abs(m * x + c) <= 7)), yr = m * xr + c;
            return { clue: `Use the graph to find the value of $y$ when $x = ${xr}$.`,
                answer: String(yr), answerDisplay: `$y = ${yr}$`, worked: `Reading up from $x = ${xr}$ to the line gives $y = ${yr}$.`,
                diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[xr, yr, undefined]] } };
        }
        return { clue: 'Write the *equation* of the line shown in the form $y = mx + c$.',
            answer: `y=${full}`, answerDisplay: `$y = ${full}$`,
            worked: `Gradient $m = ${m}$, $y$-intercept $c = ${c}$, so $y = ${full}$.`,
            diagram: { type: 'line-graph', essential: true, ...win, lines: [line], points: [[ptA[0], ptA[1], 'coords'], [ptB[0], ptB[1], 'coords']] } };
    }

    if (op === 'plot-line') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 3);
            const c = ri(rng, 0, 6);
            const x = ri(rng, 1, 5);
            const y = m * x + c;
            const { cStr, full } = _linEqStr(m, c);
            return {
                clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                answer: String(y),
                answerDisplay: `$y = ${y}$`,
                worked: `$y = ${m}(${x})${cStr} = ${y}$`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 1);
            const m = ri(rng, 1, 5) * (rng() < 0.4 ? -1 : 1);
            const c = ri(rng, -8, 8);
            const { cStr, full } = _linEqStr(m, c);
            if (type === 0) {
                const x = ri(rng, -4, 6);
                const y = m * x + c;
                return {
                    clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                    answer: String(y),
                    answerDisplay: `$y = ${y}$`,
                    worked: `$y = ${m}(${x})${cStr} = ${y}$`,
                };
            }
            // Inverse: find x given y
            const ans = ri(rng, -3, 5);
            const y = m * ans + c;
            return {
                clue: `Find $x$ when $y = ${y}$ for $y = ${full}$.`,
                answer: String(ans),
                answerDisplay: `$x = ${ans}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = ${ans}$`,
            };
        }
        // Hard: does point lie on line?
        const type = ri(rng, 0, 1);
        const m = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const c = ri(rng, -10, 10);
        const { full, cStr } = _linEqStr(m, c);
        if (type === 0 && rng() < 0.5) {
            // Hard: a point with one coordinate missing, or the x-coordinate for a given height.
            const x = ri(rng, -5, 8);
            const y = m * x + c;
            if (rng() < 0.5) {
                return {
                    clue: rc(rng, [
                        `The point $(${x}, \\_)$ lies on the line $y = ${full}$. Find the missing $y$-coordinate.`,
                        `Find the missing $y$-coordinate of the point $(${x}, ?)$ that lies on $y = ${full}$.`,
                    ]),
                    answer: String(y),
                    answerDisplay: `$y = ${y}$`,
                    worked: `$y = ${m}(${x})${cStr} = ${y}$, so the point is $(${x}, ${y})$`,
                };
            }
            return {
                clue: rc(rng, [
                    `The line $y = ${full}$ passes through the point $(\\_, ${y})$. Find the missing $x$-coordinate.`,
                    `A point on $y = ${full}$ has $y$-coordinate $${y}$. Find its $x$-coordinate.`,
                ]),
                answer: String(x),
                answerDisplay: `$x = ${x}$`,
                worked: `$${y} = ${m}x${cStr}$, so $x = \\frac{${y - c}}{${m}} = ${x}$`,
            };
        }
        if (type === 0) {
            const x = ri(rng, -5, 8);
            const y = m * x + c;
            return {
                clue: `Find $y$ when $x = ${x}$ for $y = ${full}$.`,
                answer: String(y),
                answerDisplay: `$y = ${y}$`,
                worked: `$y = ${m}(${x}) + ${c} = ${y}$`,
            };
        }
        // Check if point lies on line
        const px = ri(rng, -4, 6);
        const onLine = rng() < 0.5;
        const py = onLine ? (m * px + c) : (m * px + c + ri(rng, 1, 4));
        return {
            clue: `Check by substitution whether $(${px}, ${py})$ lies on $y = ${full}$. Justify, then state *Yes* or *No*.`,
            answer: onLine ? 'Yes' : 'No',
            answerDisplay: onLine ? 'Yes' : 'No',
            worked: `$y = ${m}(${px}) + ${c} = ${m * px + c}$. Since $${m * px + c}$ ${onLine ? 'matches' : 'does not match'} $${py}$, the answer is ${onLine ? 'Yes' : 'No'}.`,
        };
    }

    if (op === 'gradient-two-points') {
        if (diff === 'Easy') {
            const x1 = ri(rng, 0, 5), y1 = ri(rng, 0, 5);
            const dx = ri(rng, 1, 4);
            const m = ri(rng, 1, 4);
            const x2 = x1 + dx, y2 = y1 + m * dx;
            return {
                clue: rc(rng, [
                    `Find the *gradient* of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Calculate the *gradient* of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Find the gradient of the line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find its gradient.`,
                    `Work out the gradient of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Determine the gradient of the line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `A straight line joins $(${x1}, ${y1})$ to $(${x2}, ${y2})$. Calculate its gradient.`,
                    `What is the gradient of the line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
                ]),
                answer: String(m),
                answerDisplay: `$m = ${m}$`,
                worked: `$m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 2);
            if (type <= 1) {
                const x1 = ri(rng, -6, 6), y1 = ri(rng, -6, 6);
                const dx = ri(rng, 1, 6);
                const m = ri(rng, -4, 4) || 1;
                const x2 = x1 + dx, y2 = y1 + m * dx;
                if (type === 0) {
                    return {
                        clue: `Find the *gradient* of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                        answer: String(m),
                        answerDisplay: `$m = ${m}$`,
                        worked: `$m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
                        diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
                    };
                }
                // Parallel: what gradient is parallel?
                return {
                    clue: `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is the gradient of any line *parallel* to it?`,
                    answer: String(m),
                    answerDisplay: `$m = ${m}$`,
                    worked: `Gradient $= \\frac{${y2 - y1}}{${dx}} = ${m}$. Parallel lines have equal gradients.`,
                };
            }
            // Horizontal line (gradient 0)
            const y1 = ri(rng, -6, 6);
            const x1 = ri(rng, -5, 5), x2 = ri(rng, x1 + 1, x1 + 6);
            return {
                clue: `Find the *gradient* of the line through $(${x1}, ${y1})$ and $(${x2}, ${y1})$.`,
                answer: '0',
                answerDisplay: `$m = 0$`,
                worked: `$m = \\frac{${y1} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{0}{${x2 - x1}} = 0$`,
            };
        }
        // Hard: work backwards from the gradient to a missing coordinate, or find a
        // perpendicular gradient (the Medium gradient sentence is not used here).
        const hv = ri(rng, 0, 2);
        if (hv === 0 || hv === 1) {
            const x1 = ri(rng, -8, 8), y1 = ri(rng, -8, 8);
            const dx = ri(rng, 1, 6);
            const m = ri(rng, -5, 5) || -2;
            const x2 = x1 + dx, y2 = y1 + m * dx;
            if (hv === 0) {
                return {
                    clue: rc(rng, [
                        `A line with gradient $${m}$ passes through $(${x1}, ${y1})$ and $(${x2}, ?)$. Find the missing $y$-coordinate.`,
                        `The line through $(${x1}, ${y1})$ has gradient $${m}$. Find the $y$-value of its point with $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$m = \\frac{y - ${par(y1)}}{${x2} - ${par(x1)}} = ${m}$, so $y - ${par(y1)} = ${m * dx}$ and $y = ${y2}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `A line with gradient $${m}$ passes through $(${x1}, ${y1})$ and $(?, ${y2})$. Find the missing $x$-coordinate.`,
                    `The line through $(${x1}, ${y1})$ has gradient $${m}$. Find the $x$-value of its point with $y = ${y2}$.`,
                ]),
                answer: String(x2),
                answerDisplay: `$x = ${x2}$`,
                worked: `$m = \\frac{${y2} - ${par(y1)}}{x - ${par(x1)}} = ${m}$, so $x - ${par(x1)} = ${dx}$ and $x = ${x2}$`,
            };
        }
        // Perpendicular gradient
        const x1 = ri(rng, -5, 5), y1 = ri(rng, -5, 5);
        const dx = ri(rng, 1, 4);
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? -1 : 1);
        const x2 = x1 + dx, y2 = y1 + m * dx;
        const perpM = m === 1 ? -1 : m === -1 ? 1 : (Number.isInteger(-1 / m) ? -1 / m : null);
        if (perpM === null) {
            return {
                clue: `Find the *gradient* of the line through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                answer: String(m),
                answerDisplay: `$m = ${m}$`,
                worked: `$m = \\frac{${y2 - y1}}{${dx}} = ${m}$`,
            };
        }
        return {
            clue: `A line passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Find the gradient of a line *perpendicular* to it.`,
            answer: String(perpM),
            answerDisplay: `$m = ${perpM}$`,
            worked: `Original gradient $= ${m}$. Perpendicular gradient $= -\\frac{1}{${m}} = ${perpM}$.`,
        };
    }

    if (op === 'midpoint') {
        if (diff === 'Easy') {
            const x1 = ri(rng, 0, 8) * 2, y1 = ri(rng, 0, 8) * 2;
            const x2 = ri(rng, 0, 8) * 2, y2 = ri(rng, 0, 8) * 2;
            if (x1 === x2 && y1 === y2) return genLinear(rng, diff, allowedOps);
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            return {
                clue: rc(rng, [
                    `Find the *midpoint* of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Calculate the *midpoint* of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Determine the coordinates of the midpoint of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Find the midpoint of the line segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                    `Work out the midpoint of the segment joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `The points $(${x1}, ${y1})$ and $(${x2}, ${y2})$ are joined by a segment. Find its midpoint.`,
                    `Calculate the coordinates of the midpoint between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                    `Find the point halfway between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
                ]),
                answer: `(${mx},${my})`,
                answerDisplay: `$(${mx}, ${my})$`,
                worked: `$M = \\left(\\frac{${x1} + ${x2}}{2}, \\frac{${y1} + ${y2}}{2}\\right) = (${mx}, ${my})$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, mid: true },
            };
        }
        if (diff === 'Medium') {
            const x1 = ri(rng, -6, 6) * 2, y1 = ri(rng, -6, 6) * 2;
            const x2 = ri(rng, -6, 6) * 2, y2 = ri(rng, -6, 6) * 2;
            if (x1 === x2 && y1 === y2) return genLinear(rng, diff, allowedOps);
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            return {
                clue: `Find the *midpoint* of the segment from $(${x1}, ${y1})$ to $(${x2}, ${y2})$.`,
                answer: `(${mx},${my})`,
                answerDisplay: `$(${mx}, ${my})$`,
                worked: `$M = \\left(\\frac{${x1} + ${x2}}{2}, \\frac{${y1} + ${y2}}{2}\\right) = (${mx}, ${my})$`,
                diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true, mid: true },
            };
        }
        // Hard: find the other endpoint given midpoint and one endpoint
        const ax = ri(rng, -6, 6), ay = ri(rng, -6, 6);
        const mx = ri(rng, -4, 4), my = ri(rng, -4, 4);
        const bx = 2 * mx - ax, by = 2 * my - ay;
        return {
            clue: `The *midpoint* of $AB$ is $(${mx}, ${my})$. If $A = (${ax}, ${ay})$, find $B$.`,
            answer: `(${bx},${by})`,
            answerDisplay: `$(${bx}, ${by})$`,
            worked: `$B_x = 2(${mx}) - ${par(ax)} = ${bx}$, $B_y = 2(${my}) - ${par(ay)} = ${by}$`,
        };
    }

    if (op === 'intercepts') {
        if (diff === 'Easy') {
            const m = ri(rng, 1, 4) * (rng() < 0.3 ? -1 : 1);
            const c = ri(rng, -6, 8);
            const { full } = _linEqStr(m, c);
            return {
                clue: `What is the *y-intercept* of the line $y = ${full}$?`,
                answer: String(c),
                answerDisplay: `$${c}$`,
                worked: `The y-intercept is the constant term: $c = ${c}$`,
            };
        }
        if (diff === 'Medium') {
            // x-intercept: 0 = mx + c → x = −c/m. Ensure integer answer.
            const m = rc(rng, [1, -1, 2, -2, 3, -3, 4, -4, 5]);
            const ans = ri(rng, -5, 5) || 1;
            const c = -m * ans;
            const { full } = _linEqStr(m, c);
            return {
                clue: `Find the *x-intercept* of the line $y = ${full}$.`,
                answer: String(ans),
                answerDisplay: `$x = ${ans}$`,
                worked: `Set $y = 0$: $0 = ${m}x + ${c > 0 ? c : `(${c})`}$, so $x = ${ans}$`,
            };
        }
        // Hard: both intercepts, area of triangle with axes
        const m = rc(rng, [1, -1, 2, -2, 3, -3, 4, -4]);
        const xInt = ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
        const c = -m * xInt;
        const yInt = c;
        const area = Math.abs(xInt * yInt) / 2;
        const { full } = _linEqStr(m, c);
        return {
            clue: `The line $y = ${full}$ forms a triangle with the coordinate axes. Find the *area* of this triangle.`,
            answer: String(area),
            answerDisplay: `$${area}$ square units`,
            worked: `x-intercept $= ${xInt}$, y-intercept $= ${yInt}$. Area $= \\frac{1}{2} \\times |${xInt}| \\times |${yInt}| = ${area}$`,
            diagram: { type: 'number-plane', pts: [[xInt, 0], [0, yInt]], line: true, tri: true },
        };
    }

    // ---- distance between two points (MA5-LIN-C-01) ----
    // Easy: horizontal / vertical segments; Medium: integer answers (Pythagorean triples);
    // Hard: irrational distances as a simplest surd or a decimal.
    if (op === 'distance') {
        const sgn = () => (rng() < 0.5 ? 1 : -1);
        let x1, y1, x2, y2, tail = '', answer, answerDisplay, worked;
        if (diff === 'Easy') {
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            const len = ri(rng, 2, 9) * sgn();
            const horizontal = rng() < 0.5;
            x2 = horizontal ? x1 + len : x1; y2 = horizontal ? y1 : y1 + len;
            const d = Math.abs(len);
            answer = String(d); answerDisplay = `$d = ${d}$ units`;
            worked = horizontal
                ? `Both points have $y = ${y1}$, so $d = |${x2} - ${par(x1)}| = ${d}$`
                : `Both points have $x = ${x1}$, so $d = |${y2} - ${par(y1)}| = ${d}$`;
        } else if (diff === 'Medium') {
            const [a, b, c] = rc(rng, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]]);
            const [dx, dy] = rng() < 0.5 ? [a, b] : [b, a];
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            x2 = x1 + dx * sgn(); y2 = y1 + dy * sgn();
            answer = String(c); answerDisplay = `$d = ${c}$ units`;
            worked = `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${dx * dx + dy * dy}} = ${c}$`;
        } else {
            let dx, dy, n;
            do { dx = ri(rng, 1, 9); dy = ri(rng, 1, 9); n = dx * dx + dy * dy; } while (Number.isInteger(Math.sqrt(n)));
            x1 = ri(rng, -6, 6); y1 = ri(rng, -6, 6);
            x2 = x1 + dx * sgn(); y2 = y1 + dy * sgn();
            const sub = `\\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${n}}`;
            if (rng() < 0.6) {
                const { k, rad } = _surd(n);
                tail = ' Leave your answer in simplest surd form.';
                answer = k === 1 ? `√${rad}` : `${k}√${rad}`;
                answerDisplay = `$d = ${_surdStr(k, rad)}$ units`;
                worked = `$d = ${sub}${k === 1 ? '' : ` = ${_surdStr(k, rad)}`}$`;
            } else {
                const d = Math.round(Math.sqrt(n) * 10) / 10;
                tail = ' Give your answer correct to 1 decimal place.';
                answer = String(d); answerDisplay = `$d \\approx ${d}$ units`;
                worked = `$d = ${sub} \\approx ${d}$`;
            }
        }
        return {
            clue: `Find the *distance* between $(${x1}, ${y1})$ and $(${x2}, ${y2})$.${tail}`,
            answer, answerDisplay, worked,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true },
        };
    }

    // ---- equation of a line from a gradient and a point (MA5-LIN-C-01) ----
    // Easy: y-intercept given; Medium: integer gradient and point; Hard: fractional gradient.
    if (diff === 'Easy') {
        const m = ri(rng, 1, 4) * (rng() < 0.5 ? -1 : 1), c = ri(rng, 1, 8) * (rng() < 0.5 ? -1 : 1);
        const { full } = _linEqStr(m, c);
        return {
            clue: rc(rng, [
                `Find the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `Write the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `Determine the equation of the line that has gradient $${m}$ and $y$-intercept $${c}$.`,
                `Find the equation of the straight line with gradient $${m}$ and $y$-intercept $${c}$.`,
                `A line has gradient $${m}$ and $y$-intercept $${c}$. Write its equation.`,
                `A line has gradient $${m}$ and crosses the $y$-axis at $${c}$. Find its equation.`,
                `A line has gradient $${m}$ and cuts the $y$-axis at $${c}$. Give its equation.`,
                `State the equation of the line with gradient $${m}$ and $y$-intercept $${c}$.`,
            ]),
            answer: _linePlain(m, 1, c), answerDisplay: `$y = ${full}$`,
            worked: `Use $y = mx + c$ with $m = ${m}$ and $c = ${c}$: $y = ${full}$`,
        };
    }
    if (diff === 'Hard') {
        let p = ri(rng, 1, 7) * (rng() < 0.5 ? -1 : 1), q = ri(rng, 2, 4);
        if (gcd(Math.abs(p), q) !== 1) p = p > 0 ? 1 : -1;
        const k = ri(rng, 1, 3) * (rng() < 0.5 ? -1 : 1), x1 = q * k, y1 = ri(rng, -8, 8);
        const c = y1 - p * k;
        const mTex = _ltxFrac(p, q);
        return {
            clue: `Find the equation of the line with gradient $${mTex}$ passing through $(${x1}, ${y1})$. Give your answer in the form $y = mx + c$.`,
            answer: _linePlain(p, q, c), answerDisplay: `$${_lineTex(p, q, c)}$`,
            worked: `$c = ${y1} - (${mTex})(${x1}) = ${y1} - ${par(p * k)} = ${c}$, so $${_lineTex(p, q, c)}$`,
        };
    }
    const m = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
    const x1 = ri(rng, 1, 5) * (rng() < 0.5 ? -1 : 1), y1 = ri(rng, -6, 6);
    const c = y1 - m * x1;
    const { full } = _linEqStr(m, c);
    return {
        clue: `Find the equation of the line with gradient $${m}$ passing through $(${x1}, ${y1})$.`,
        answer: _linePlain(m, 1, c),
        answerDisplay: `$y = ${full}$`,
        worked: `$y - ${par(y1)} = ${m}(x - ${par(x1)})$, so $y = ${full}$`,
    };
}

// ---- Similar figures, Hard (Core, MA5-GEO-C-01): scale factors only, never area or volume ----
//   Four routines, each a different kind of problem from Medium (find a side from two matching sides):
//   a. two-step: the scale factor (as a fraction) is found from two matching sides, then used to reduce a side;
//   b. the scale factor as a decimal from two matching sides (terminating decimals only);
//   c. scale drawings / maps: 1 : n converted to a real distance, or a real distance to a map length;
//   d. two-step similar triangles: a line parallel to the base across a triangle, with a part-length given.
function _similarRatioHard(rng) {
    const v = ri(rng, 0, 3);

    if (v === 0) {
        const [p, q] = rc(rng, [[1, 2], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [3, 8], [5, 8], [3, 10], [7, 10], [2, 3], [3, 7]]);
        for (let t = 0; t < 8; t++) {
            const m = ri(rng, 2, 6);
            const big = q * m, small = p * m;
            const X = q * ri(rng, 2, 9);       // side on the large triangle, a multiple of q
            const ans = X / q * p;
            if ([big, small, X].includes(ans)) continue;
            const ph = rc(rng, [
                `A large triangle has a side of $${big}$ cm. A similar small triangle has the matching side $${small}$ cm. Using the scale factor from the large triangle to the small triangle, find the matching side on the small triangle for a side of $${X}$ cm on the large triangle.`,
                `Two similar triangles have matching sides of $${big}$ cm (large) and $${small}$ cm (small). Find the scale factor from large to small, then use it to reduce a side of $${X}$ cm on the large triangle.`,
                `A large figure is reduced to a similar small figure. A side of $${big}$ cm on the large figure matches a side of $${small}$ cm on the small figure. Work out the scale factor for the reduction, then find the small figure's length for a side of $${X}$ cm on the large figure.`,
            ]);
            return {
                clue: ph, answer: String(ans), answerDisplay: `${ans} cm`,
                worked: `Scale factor $= \\frac{${small}}{${big}} = \\frac{${p}}{${q}}$. Reduced side $= ${X} \\times \\frac{${p}}{${q}} = ${ans}$ cm.`,
            };
        }
        return null;
    }

    if (v === 1) {
        // Terminating decimal scale factors only (denominators 2, 4, 5, 8, 10, 20).
        const [p, q] = rc(rng, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [3, 8], [1, 8], [3, 10], [7, 10], [9, 10], [1, 20]]);
        const m = ri(rng, 2, 6);
        const big = q * m, small = p * m;
        const ans = String(p / q);
        const ph = rc(rng, [
            `A large triangle has a side of $${big}$ cm. The matching side of a similar small triangle is $${small}$ cm. Find the scale factor from the large triangle to the small triangle as a decimal.`,
            `Two similar figures have matching sides of $${big}$ cm and $${small}$ cm. Write the scale factor from the larger figure to the smaller figure as a decimal.`,
            `A large shape is reduced to a similar small shape. A side of $${big}$ cm on the large shape matches a side of $${small}$ cm on the small shape. Give the scale factor of the reduction as a decimal.`,
        ]);
        return {
            clue: ph, answer: ans, answerDisplay: ans,
            worked: `Scale factor $= \\frac{${small}}{${big}} = \\frac{${p}}{${q}} = ${ans}$`,
        };
    }

    if (v === 2) {
        // Scale drawing or map: 1 : n. Every answer is a whole number or a terminating decimal.
        // 1:100 000 is left out: there 1 cm = 1 km, so the answer would be printed in the question.
        const n = rc(rng, [10000, 20000, 25000, 50000]);
        if (rng() < 0.5) {
            // Map length (cm, one decimal place) to actual distance (km).
            const Lt = ri(rng, 12, 60);                 // map length in tenths of a cm
            const cm = Lt * n / 10;                     // actual length in cm (whole)
            const ans = Number(fixedHU((cm / 100000), 6));
            const ph = rc(rng, [
                `On a map drawn to a scale of $1:${n}$, two towns are $${Lt / 10}$ cm apart. Find the actual distance between the towns in km.`,
                `A map has a scale of $1:${n}$. Two landmarks are $${Lt / 10}$ cm apart on the map. How far apart are they in real life, in km?`,
                `Using a scale of $1:${n}$, a distance on a map is $${Lt / 10}$ cm. Calculate the real distance in kilometres.`,
            ]);
            return {
                clue: ph, answer: String(ans), answerDisplay: `${ans} km`,
                worked: `Actual distance $= ${Lt / 10} \\times ${n} = ${cm}$ cm, and $${cm} \\div 100\\,000 = ${ans}$ km.`,
            };
        }
        // Real distance (km, one decimal place) to a map length (cm).
        const Dt = ri(rng, 10, 90);                     // real distance in tenths of a km
        const mapCm = Number(fixedHU((Dt * 10000 / n), 6));
        const ph = rc(rng, [
            `A road is $${Dt / 10}$ km long. How long is it on a map drawn to a scale of $1:${n}$? Give your answer in cm.`,
            `A map is drawn to a scale of $1:${n}$. A walking track is $${Dt / 10}$ km long. Find its length on the map in cm.`,
        ]);
        return {
            clue: ph, answer: String(mapCm), answerDisplay: `${mapCm} cm`,
            worked: `$${Dt / 10}$ km $= ${Dt * 10000}$ cm, and $${Dt * 10000} \\div ${n} = ${mapCm}$ cm.`,
        };
    }

    // Two-step similar triangles: DE is parallel to BC, with D on AB and E on AC.
    const a = ri(rng, 2, 8), b = ri(rng, 2, 10), t = ri(rng, 2, 5);
    const d = a * t, bc = t * (a + b);              // DE = a t, so BC = DE × (a + b) / a = t (a + b)
    const ph = rc(rng, [
        `In triangle $ABC$, $D$ is on $AB$ and $E$ is on $AC$, with $DE$ parallel to $BC$. $AD = ${a}$ cm, $DB = ${b}$ cm and $DE = ${d}$ cm. Find the length of $BC$.`,
        `Triangle $ABC$ has $DE$ parallel to $BC$, with $D$ on $AB$ and $E$ on $AC$. If $AD = ${a}$ cm, $DB = ${b}$ cm and $DE = ${d}$ cm, calculate $BC$.`,
        `A line $DE$ is drawn parallel to the base $BC$ of triangle $ABC$, with $D$ on $AB$ and $E$ on $AC$. Given $AD = ${a}$ cm, $DB = ${b}$ cm and $DE = ${d}$ cm, find $BC$.`,
    ]);
    return {
        clue: ph, answer: String(bc), answerDisplay: `${bc} cm`,
        worked: `$AB = ${a} + ${b} = ${a + b}$ cm, so the scale factor is $\\frac{${a + b}}{${a}}$. $BC = ${d} \\times \\frac{${a + b}}{${a}} = ${bc}$ cm.`,
    };
}

// ---- Similar figures: area and volume ratios (Path, MA5-GEO-P-01) ----
//   Easy:   area of an enlargement from the linear scale factor k (answer k² × area).
//   Medium: volume from k (answer k³ × volume), or the linear scale factor k from two areas.
//   Hard:   go between area and volume ratios: area ratio -> volume, area ratio -> length,
//           volume ratio -> area.
function _similarAreaVolume(rng, diff) {
    if (diff === 'Easy') {
        const k = rc(rng, [2, 3, 4, 5]);
        const areaSmall = ri(rng, 5, 20);
        const areaLarge = areaSmall * k * k;
        const ph = rc(rng, [
            `Two similar figures have a scale factor of $${k}$. The area of the smaller figure is $${areaSmall}$ cm². Find the area of the larger figure.`,
            `A figure is enlarged by a scale factor of $${k}$ to give a similar figure. If the smaller figure has an area of $${areaSmall}$ cm², what is the area of the larger figure?`,
            `Two similar shapes have linear scale factor $${k}$. The smaller shape has area $${areaSmall}$ cm². Calculate the area of the larger shape.`,
            `The area of a small figure is $${areaSmall}$ cm². A similar, larger figure has a linear scale factor of $${k}$. Find the area of the larger figure.`,
            `A small figure has area $${areaSmall}$ cm². It is enlarged, with a linear scale factor of $${k}$, to a similar figure. What is the area of the enlarged figure?`,
            `The linear scale factor between two similar figures is $${k}$. If the smaller figure has area $${areaSmall}$ cm², find the area of the larger figure.`,
        ]);
        return {
            clue: ph, answer: String(areaLarge), answerDisplay: `$${areaLarge}$ cm²`,
            worked: `Area ratio $= ${k}^2 = ${k * k}$. Larger area $= ${areaSmall} \\times ${k * k} = ${areaLarge}$ cm².`,
        };
    }

    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // Volume from the linear scale factor.
            const k = rc(rng, [2, 3, 4]);
            const vSmall = ri(rng, 2, 20);
            const vLarge = vSmall * k * k * k;
            const ph = rc(rng, [
                `Two similar prisms have a linear scale factor of $${k}$. The smaller prism has a volume of $${vSmall}$ cm³. Find the volume of the larger prism.`,
                `A solid is enlarged by a linear scale factor of $${k}$ to give a similar solid. The original has a volume of $${vSmall}$ cm³. Calculate the volume of the enlarged solid.`,
                `Two similar containers have a linear scale factor of $${k}$ between them. The smaller container holds $${vSmall}$ cm³. What is the volume of the larger container?`,
                `The linear scale factor between two similar solids is $${k}$. If the smaller solid has a volume of $${vSmall}$ cm³, find the volume of the larger solid.`,
                `A small model has a volume of $${vSmall}$ cm³. The full-size model is similar, with a linear scale factor of $${k}$. Find the volume of the full-size model.`,
            ]);
            return {
                clue: ph, answer: String(vLarge), answerDisplay: `$${vLarge}$ cm³`,
                worked: `Volume ratio $= ${k}^3 = ${k ** 3}$. Larger volume $= ${vSmall} \\times ${k ** 3} = ${vLarge}$ cm³.`,
            };
        }
        // Linear scale factor from two areas: k = √(larger / smaller).
        const k = rc(rng, [2, 3, 4, 5]);
        const aSmall = ri(rng, 2, 20);
        const aLarge = aSmall * k * k;
        if (aSmall === k || aLarge === k) return null;
        const ph = rc(rng, [
            `Two similar figures have areas of $${aSmall}$ cm² and $${aLarge}$ cm². Find the linear scale factor from the smaller figure to the larger figure.`,
            `The areas of two similar shapes are $${aSmall}$ cm² and $${aLarge}$ cm². What is the linear scale factor between the shapes?`,
            `A shape with area $${aSmall}$ cm² is enlarged to a similar shape with area $${aLarge}$ cm². Find the linear scale factor of the enlargement.`,
            `Two similar figures have areas $${aSmall}$ cm² and $${aLarge}$ cm². Calculate the linear scale factor from the smaller to the larger figure.`,
        ]);
        return {
            clue: ph, answer: String(k), answerDisplay: String(k),
            worked: `Area ratio $= \\frac{${aLarge}}{${aSmall}} = ${k * k}$, so the linear scale factor $= \\sqrt{${k * k}} = ${k}$.`,
        };
    }

    // Hard
    const v = ri(rng, 0, 2);
    if (v === 0) {
        // Ratio of areas p² : q² gives k = p / q; the volume of the larger solid is V × (q / p)³.
        const [p, q] = rc(rng, [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [5, 6], [3, 7]]);
        const m = ri(rng, 1, 6);
        const V = p ** 3 * m, ans = q ** 3 * m;
        if ([V, p * p, q * q].includes(ans)) return null;
        const ph = rc(rng, [
            `Two similar prisms have surface areas in the ratio $${p * p} : ${q * q}$. The smaller prism has a volume of $${V}$ cm³. Find the volume of the larger prism.`,
            `The surface areas of two similar solids are in the ratio $${p * p}:${q * q}$. If the smaller solid has a volume of $${V}$ cm³, calculate the volume of the larger solid.`,
        ]);
        return {
            clue: ph, answer: String(ans), answerDisplay: `$${ans}$ cm³`,
            worked: `Linear scale factor $= \\sqrt{\\frac{${p * p}}{${q * q}}} = \\frac{${p}}{${q}}$. Larger volume $= ${V} \\times \\frac{${q ** 3}}{${p ** 3}} = ${ans}$ cm³.`,
        };
    }
    if (v === 1) {
        // Ratio of areas p² : q² and a side of the smaller figure: the matching side is side × q / p.
        const [p, q] = rc(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]]);
        const s = ri(rng, 2, 9);
        const side = p * s, ans = q * s;
        if ([side, p * p, q * q].includes(ans)) return null;
        const ph = rc(rng, [
            `Two similar shapes have areas in the ratio $${p * p} : ${q * q}$. A side of the smaller shape is $${side}$ cm. Find the length of the matching side on the larger shape.`,
            `The areas of two similar figures are in the ratio $${p * p}:${q * q}$. One side of the smaller figure measures $${side}$ cm. Calculate the matching side of the larger figure.`,
        ]);
        return {
            clue: ph, answer: String(ans), answerDisplay: `${ans} cm`,
            worked: `Length scale factor $= \\sqrt{\\frac{${p * p}}{${q * q}}} = \\frac{${p}}{${q}}$. Matching side $= ${side} \\times \\frac{${q}}{${p}} = ${ans}$ cm.`,
        };
    }
    // Ratio of volumes p³ : q³ gives k = p / q; the area of the smaller solid is A × (p / q)².
    const [p, q] = rc(rng, [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]]);
    const m = ri(rng, 1, 6);
    const A = q * q * m, ans = p * p * m;
    if ([A, p ** 3, q ** 3].includes(ans)) return null;
    const ph = rc(rng, [
        `Two similar containers have volumes in the ratio $${p ** 3} : ${q ** 3}$. The larger container has a surface area of $${A}$ cm². Find the surface area of the smaller container.`,
        `The volumes of two similar solids are in the ratio $${p ** 3}:${q ** 3}$. If the larger solid has a surface area of $${A}$ cm², calculate the surface area of the smaller solid.`,
    ]);
    return {
        clue: ph, answer: String(ans), answerDisplay: `$${ans}$ cm²`,
        worked: `Linear scale factor $= \\frac{${p}}{${q}}$. Smaller area $= ${A} \\times \\frac{${p * p}}{${q * q}} = ${ans}$ cm².`,
    };
}

// ============================================================
// PROPERTIES OF GEOMETRICAL FIGURES (Stage 5)
// Congruence tests, similarity ratio, quadrilateral properties
// ============================================================
// ============================================================
// CIRCLE GEOMETRY (Stage 5 Path, MA5-CIR-P-01)
// Circle theorems. Diagrams are drawn in units of the radius with centre O at (0,0);
// point index -1 in a diagram means O. Every answer gives the angle (or length) and
// the theorem that justifies it.
// ============================================================
const _onCirc = (deg) => ({ x: Math.cos(deg * Math.PI / 180), y: Math.sin(deg * Math.PI / 180) });

function _genCircleGeometry(rng, diff) {
    if (diff === 'Easy') {
        const k = ri(rng, 0, 3);
        if (k === 0) {
            // Angle at the centre is twice the angle at the circumference (one step)
            const t = ri(rng, 20, 75);
            const A = 200, B = 200 + 2 * t, C = 20 + t;
            const pA = _onCirc(A), pB = _onCirc(B), pC = _onCirc(C);
            return {
                clue: rc(rng, [
                    `$A$, $B$ and $C$ lie on a circle with centre $O$, and $\\angle ACB = ${t}$°. Find $\\angle AOB$.`,
                    `Points $A$, $B$ and $C$ are on a circle with centre $O$. $\\angle ACB = ${t}$°. Calculate $\\angle AOB$.`,
                    `The circle has centre $O$. $\\angle ACB = ${t}$° where $C$ is on the circle. Find $\\angle AOB$, the angle at the centre standing on the same arc $AB$.`,
                ]),
                answer: String(2 * t),
                answerDisplay: `$${2 * t}$° (angle at centre = 2 × circumference angle)`,
                worked: `Angle at the centre is twice the angle at the circumference: $\\angle AOB = 2 \\times ${t}° = ${2 * t}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ...pA }, { n: 'B', ...pB }, { n: 'C', ...pC }],
                    edges: [[0, 2], [2, 1], [-1, 0], [-1, 1]],
                    angles: [{ at: -1, from: 0, to: 1, v: '?' }, { at: 2, from: 0, to: 1, v: `${t}°` }] },
            };
        }
        if (k === 1) {
            // Angle in a semicircle is 90° (one step)
            const c = ri(rng, 50, 130);
            return {
                clue: rc(rng, [
                    `$AB$ is a diameter of a circle with centre $O$, and $C$ is another point on the circle. Find $\\angle ACB$.`,
                    `Points $A$, $B$ and $C$ lie on a circle. $AB$ is a diameter. Find $\\angle ACB$.`,
                    `$AB$ is a diameter of the circle, centre $O$. $C$ is any point on the circle, not $A$ or $B$. Find $\\angle ACB$.`,
                ]),
                answer: '90',
                answerDisplay: '$90$° (angle in a semicircle)',
                worked: 'An angle in a semicircle is a right angle, so $\\angle ACB = 90°$.',
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', x: -1, y: 0 }, { n: 'B', x: 1, y: 0 }, { n: 'C', ..._onCirc(c) }],
                    edges: [[0, 1], [0, 2], [2, 1]],
                    angles: [{ at: 2, from: 0, to: 1, v: '?' }] },
            };
        }
        if (k === 2) {
            // Opposite angles of a cyclic quadrilateral are supplementary (one step)
            const a = ri(rng, 60, 120);
            const x4 = Math.round((360 - 2 * a) * 0.4), x1 = Math.round(a * 0.6), x2 = 2 * a - x1;
            const pA = 200, pB = pA + x4, pC = pB + x1, pD = pC + x2;
            return {
                clue: rc(rng, [
                    `$ABCD$ is a cyclic quadrilateral (all four vertices lie on a circle). $\\angle DAB = ${a}$°. Find $\\angle BCD$.`,
                    `Quadrilateral $ABCD$ has all its vertices on a circle. $\\angle DAB = ${a}$°. Calculate $\\angle BCD$.`,
                    `$A$, $B$, $C$ and $D$ lie on a circle, in that order. $\\angle DAB = ${a}$°. Find the angle $\\angle BCD$.`,
                ]),
                answer: String(180 - a),
                answerDisplay: `$${180 - a}$° (opposite angles of a cyclic quad sum to 180°)`,
                worked: `Opposite angles of a cyclic quadrilateral add to $180°$: $\\angle BCD = 180 - ${a} = ${180 - a}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ..._onCirc(pA) }, { n: 'B', ..._onCirc(pB) }, { n: 'C', ..._onCirc(pC) }, { n: 'D', ..._onCirc(pD) }],
                    edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
                    angles: [{ at: 0, from: 3, to: 1, v: `${a}°` }, { at: 2, from: 1, to: 3, v: '?' }] },
            };
        }
        // Angles in the same segment are equal (one step)
        // Chord AB subtends 2t on the minor arc, so C and D (on the major arc) both see it at t
        const t = ri(rng, 25, 75);
        const pA = 200, pB = 200 + 2 * t, major = 360 - 2 * t;
        const pC = pB + ri(rng, Math.round(major * 0.15), Math.round(major * 0.4));
        const pD = pB + ri(rng, Math.round(major * 0.6), Math.round(major * 0.85));
        return {
            clue: rc(rng, [
                `$A$, $B$, $C$ and $D$ lie on a circle, and $\\angle ACB = ${t}$°. Find $\\angle ADB$.`,
                `Points $A$, $B$, $C$ and $D$ are on the same circle. $\\angle ACB = ${t}$°. Calculate $\\angle ADB$.`,
                `$C$ and $D$ are both on the same arc $AB$ of a circle. $\\angle ACB = ${t}$°. Find $\\angle ADB$.`,
            ]),
            answer: String(t),
            answerDisplay: `$${t}$° (angles in the same segment are equal)`,
            worked: `Angles subtended by the same arc $AB$ are equal, so $\\angle ADB = \\angle ACB = ${t}°$.`,
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ..._onCirc(pA) }, { n: 'B', ..._onCirc(pB) }, { n: 'C', ..._onCirc(pC) }, { n: 'D', ..._onCirc(pD) }],
                edges: [[0, 1], [0, 2], [2, 1], [0, 3], [3, 1]],
                angles: [{ at: 2, from: 0, to: 1, v: `${t}°` }, { at: 3, from: 0, to: 1, v: '?' }] },
        };
    }

    if (diff === 'Medium') {
        const k = ri(rng, 0, 2);
        if (k === 0) {
            // Isosceles triangle from two radii, then the angle at the circumference (two steps)
            const t = ri(rng, 15, 70);
            const a0 = ri(rng, 0, 359), arc = 180 - 2 * t;
            const bDeg = a0 + arc, cDeg = (bDeg + a0 + 360) / 2;
            return {
                clue: rc(rng, [
                    `$O$ is the centre of a circle, and $A$, $B$ and $C$ are points on it, with $C$ on the major arc $AB$. $OA$ and $OB$ are radii and $\\angle OAB = ${t}$°. Find $\\angle ACB$.`,
                    `The centre of a circle is $O$. $C$ lies on the major arc $AB$. Given $\\angle OAB = ${t}$° and $OA = OB$ (radii), find $\\angle ACB$.`,
                ]),
                answer: String(90 - t),
                answerDisplay: `$${90 - t}$° (half the angle at the centre)`,
                worked: `Triangle $OAB$ is isosceles, so $\\angle AOB = 180 - 2 \\times ${t} = ${arc}°$. Then $\\angle ACB = \\frac{1}{2} \\times ${arc} = ${90 - t}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ..._onCirc(a0) }, { n: 'B', ..._onCirc(bDeg) }, { n: 'C', ..._onCirc(cDeg) }],
                    edges: [[-1, 0], [-1, 1], [0, 1], [0, 2], [2, 1]],
                    angles: [{ at: 0, from: -1, to: 1, v: `${t}°` }, { at: 2, from: 0, to: 1, v: '?' }] },
            };
        }
        if (k === 1) {
            // Tangent is perpendicular to the radius, then the angle sum of triangle OAT (two steps)
            const t = ri(rng, 25, 55), a0 = ri(rng, 0, 359);
            const cs = Math.cos(t * Math.PI / 180);
            const T = { x: Math.cos((a0 + t) * Math.PI / 180) / cs, y: Math.sin((a0 + t) * Math.PI / 180) / cs };
            const A = _onCirc(a0);
            return {
                clue: rc(rng, [
                    `$AT$ is a tangent to a circle with centre $O$, touching the circle at $A$. $\\angle AOT = ${t}$°. Find $\\angle ATO$.`,
                    `$T$ is a point outside a circle with centre $O$. $TA$ is a tangent touching the circle at $A$. $\\angle AOT = ${t}$°. Calculate $\\angle ATO$.`,
                ]),
                answer: String(90 - t),
                answerDisplay: `$${90 - t}$° (tangent is perpendicular to the radius)`,
                worked: `The tangent is perpendicular to the radius, so $\\angle OAT = 90°$. Then $\\angle ATO = 180 - 90 - ${t} = ${90 - t}°$.`,
                diagram: { type: 'circle-theorem', essential: true,
                    pts: [{ n: 'A', ...A }, { n: 'T', ...T }],
                    edges: [[-1, 0], [0, 1], [-1, 1]],
                    angles: [{ at: 0, from: -1, to: 1, right: true }, { at: -1, from: 0, to: 1, v: `${t}°` }, { at: 1, from: -1, to: 0, v: '?' }] },
            };
        }
        // Two tangents from an external point are equal: kite OAPB has right angles (two steps)
        const p = ri(rng, 60, 120), c = 180 - p, h = c / 2;
        const pP = { x: 1 / Math.cos(h * Math.PI / 180), y: 0 };
        return {
            clue: rc(rng, [
                `$PA$ and $PB$ are tangents to a circle with centre $O$, touching the circle at $A$ and $B$. $\\angle APB = ${p}$°. Find $\\angle AOB$.`,
                `Two tangents from the point $P$ touch a circle, centre $O$, at $A$ and $B$. $\\angle APB = ${p}$°. Calculate $\\angle AOB$.`,
            ]),
            answer: String(c),
            answerDisplay: `$${c}$° (quadrilateral OAPB, right angles at A and B)`,
            worked: `Quadrilateral $OAPB$ has right angles at $A$ and $B$ (tangent perpendicular to radius), so $\\angle AOB = 360 - 90 - 90 - ${p} = ${c}°$.`,
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', ..._onCirc(-h) }, { n: 'B', ..._onCirc(h) }, { n: 'P', ...pP }],
                edges: [[-1, 0], [-1, 1], [2, 0], [2, 1], [-1, 2, 'dash']],
                angles: [{ at: 0, from: -1, to: 2, right: true }, { at: 1, from: -1, to: 2, right: true },
                    { at: 2, from: 0, to: 1, v: `${p}°` }, { at: -1, from: 0, to: 1, v: '?' }] },
        };
    }

    // Hard: a chord and Pythagoras, or a tangent length and Pythagoras
    // Triples with a/c >= 0.3, so the drawn chord keeps clear of the centre
    const [a, b, c] = rc(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [20, 21, 29]]);
    const kk = rc(rng, [1, 2]);
    if (rng() < 0.5) {
        // Chord: radius c, distance a from the centre to the chord, half-chord b (Pythagoras)
        const R = c * kk, dist = a * kk, half = b * kk;
        return {
            clue: rc(rng, [
                `A circle has centre $O$ and radius $${R}$ cm. A chord $AB$ is $${dist}$ cm from $O$, measured along the perpendicular from $O$ to the chord, which meets it at $M$. Find the length of $AB$.`,
                `The radius of a circle, centre $O$, is $${R}$ cm. The perpendicular from $O$ to the chord $AB$ has length $${dist}$ cm. Calculate the length of $AB$.`,
                `Chord $AB$ of a circle with centre $O$ is bisected by the perpendicular from $O$, which has length $${dist}$ cm. If the radius is $${R}$ cm, find the length of $AB$.`,
                `A chord $AB$ is $${dist}$ cm from the centre $O$ of a circle of radius $${R}$ cm. Find the full length of the chord $AB$.`,
            ]),
            answer: String(2 * half),
            answerDisplay: `${2 * half} cm`,
            worked: `The perpendicular from $O$ bisects the chord, so $\\frac{AB}{2} = \\sqrt{${R}^2 - ${dist}^2} = ${half}$ cm, and $AB = ${2 * half}$ cm.`,
            diagram: { type: 'circle-theorem', essential: true,
                pts: [{ n: 'A', x: -b / c, y: -a / c }, { n: 'B', x: b / c, y: -a / c }, { n: '', x: 0, y: -a / c }],
                edges: [[-1, 0], [-1, 1], [-1, 2, 'dash'], [0, 1]],
                angles: [{ at: 2, from: -1, to: 0, right: true }],
                lengths: [{ from: -1, to: 0, v: `${R} cm`, away: 2 }, { from: -1, to: 2, v: `${dist} cm`, away: 0 }, { from: 0, to: 1, v: '?' }] },
        };
    }
    // Tangent: radius a, centre-to-point distance c, tangent length b (Pythagoras)
    const r = a * kk, OP = c * kk, tl = b * kk;
    return {
        clue: rc(rng, [
            `$PT$ is a tangent to a circle with centre $O$, touching the circle at $T$. The radius is $${r}$ cm and $OP = ${OP}$ cm. Find the length of the tangent $PT$.`,
            `A tangent $PT$ touches a circle, centre $O$, at $T$. If $OT = ${r}$ cm and $OP = ${OP}$ cm, calculate $PT$.`,
            `From an external point $P$, a tangent $PT$ touches a circle with centre $O$ at $T$. Given $OT = ${r}$ cm and $OP = ${OP}$ cm, find the tangent length $PT$.`,
            `$P$ is $${OP}$ cm from the centre $O$ of a circle of radius $${r}$ cm. Find the length of the tangent from $P$ to the circle.`,
        ]),
        answer: String(tl),
        answerDisplay: `${tl} cm`,
        worked: `The tangent is perpendicular to the radius, so $PT = \\sqrt{${OP}^2 - ${r}^2} = ${tl}$ cm.`,
        diagram: { type: 'circle-theorem', essential: true,
            pts: [{ n: 'T', x: a / c, y: b / c }, { n: 'P', x: c / a, y: 0 }],
            edges: [[-1, 0], [0, 1], [-1, 1, 'dash']],
            angles: [{ at: 0, from: -1, to: 1, right: true }],
            lengths: [{ from: -1, to: 0, v: `${r} cm`, away: 1 }, { from: -1, to: 1, v: `${OP} cm`, away: 0 }, { from: 0, to: 1, v: '?' }] },
    };
}

function genPropsOfFigures(rng, diff, allowedOps) {
    const OPS = ['congruent-tests', 'similar-ratio', 'similar-area-volume', 'quad-properties', 'circle-geometry'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'circle-geometry') return _genCircleGeometry(rng, diff);

    if (op === 'congruent-tests') {
        const tests = [
            { name: 'SSS', desc: 'three pairs of equal sides' },
            { name: 'SAS', desc: 'two equal sides and the included angle' },
            { name: 'AAS', desc: 'two equal angles and a side that is not between them' },
            { name: 'RHS', desc: 'right angle, equal hypotenuse and one equal side' },
        ];
        if (diff === 'Easy') {
            const t = rc(rng, tests);
            // Named wordings: the triangle names are maths, so each name pair is its own question
            // (4 pairs x 4 tests = 16), on top of the four unnamed wordings.
            const [n1, n2] = rc(rng, [['ABC', 'DEF'], ['PQR', 'XYZ'], ['LMN', 'STU'], ['JKL', 'GHI']]);
            return {
                clue: rc(rng, [
                    `Two triangles share ${t.desc}. State the *congruence test* that applies.`,
                    `Two triangles have ${t.desc}. Which *congruence test* applies?`,
                    `Two triangles have ${t.desc}. Name the test that proves they are congruent.`,
                    `Triangles $${n1}$ and $${n2}$ share ${t.desc}. State the *congruence test* that applies.`,
                    `Triangles $${n1}$ and $${n2}$ have ${t.desc}. Which *congruence test* applies?`,
                ]),
                answer: t.name,
                answerDisplay: t.name,
                noWorking: true,
                worked: `${t.desc} → ${t.name}`,
                diagram: { type: 'congruent', test: t.name },
            };
        }
        if (diff === 'Medium') {
            // The matching marks on the two triangles are the evidence; name the test they prove.
            // Twelve vertex-letter pairs x five named wordings + two unnamed = 62 wordings per test.
            const t = rc(rng, tests);
            const [n1, n2] = rc(rng, [
                ['ABC', 'DEF'], ['PQR', 'XYZ'], ['LMN', 'STU'], ['JKL', 'GHI'],
                ['BCD', 'EFG'], ['KLM', 'NOP'], ['RST', 'UVW'], ['FGH', 'JKM'],
                ['TUV', 'WXY'], ['CDE', 'HIJ'], ['MNO', 'PQS'], ['ORS', 'ABX'],
            ]);
            return {
                clue: rc(rng, [
                    'The markings show the equal sides and angles in two triangles. Which *congruence test* proves the triangles are congruent?',
                    'Equal sides and angles are marked on each triangle. State the *congruence test* that proves they are congruent.',
                    `Triangles $${n1}$ and $${n2}$ are marked as shown. Which *congruence test* proves they are congruent?`,
                    `Triangles $${n1}$ and $${n2}$ have equal parts marked. State the *congruence test* that proves they are congruent.`,
                    `Use the markings on triangles $${n1}$ and $${n2}$ to name the *congruence test* that proves they are congruent.`,
                    `Triangles $${n1}$ and $${n2}$ are marked with equal sides and angles. Name the *congruence test* that proves they are congruent.`,
                    `The marks on triangles $${n1}$ and $${n2}$ show which parts are equal. Which *congruence test* proves they are congruent?`,
                ]),
                answer: t.name,
                answerDisplay: t.name,
                worked: `The marks show ${t.desc} → ${t.name}.`,
                diagram: { type: 'congruent', test: t.name, essential: true },
            };
        }
        // Hard: given measurements, identify the test and find a missing value
        const trip = rng() < 0.5 ? rc(rng, [[5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]]) : null;
        const a = trip ? trip[0] : ri(rng, 5, 12), b = trip ? trip[1] : ri(rng, 5, 12);
        const c = Math.round(Math.sqrt(a * a + b * b) * 100) / 100;
        const isClean = Number.isInteger(c);
        if (isClean) {
            return {
                clue: rc(rng, [
                    `Triangle PQR has a right angle at Q, with $PQ = ${a}$ cm and $QR = ${b}$ cm. Triangle XYZ has a right angle at Y with $XY = ${a}$ cm and hypotenuse $XZ = ${c}$ cm. Are these triangles congruent? State the test.`,
                    `Triangles ABC and DEF each have a right angle, at B and at E. In ABC, $AB = ${a}$ cm and $BC = ${b}$ cm. In DEF, $DE = ${a}$ cm and the hypotenuse $DF = ${c}$ cm. Are they congruent? State the test.`,
                    `Two right-angled triangles each have a hypotenuse of $${c}$ cm and a shorter side of $${a}$ cm. Are they congruent? State the test.`,
                ]),
                answer: 'Yes, RHS',
                answerDisplay: 'Yes, RHS',
                worked: `Both have a right angle, equal side ($${a}$ cm) and equal hypotenuse ($${c}$ cm) → RHS, so they are congruent.`,
            };
        }
        const ang = ri(rng, 30, 80);
        return {
            clue: rc(rng, [
                `Two triangles both have sides $${a}$ cm and $${b}$ cm with an included angle of $${ang}°$. Are they congruent? State the test.`,
                `Triangles ABC and DEF have $AB = ${a}$ cm, $AC = ${b}$ cm and $\\angle A = ${ang}$°, and $DE = ${a}$ cm, $DF = ${b}$ cm and $\\angle D = ${ang}$°. State the congruence test that applies.`,
                `Two triangles have two sides of $${a}$ cm and $${b}$ cm, with an included angle of $${ang}$° between them. Are they congruent? State the test.`,
                `Two triangles have a pair of sides $${a}$ cm and $${b}$ cm, with the angle of $${ang}$° held between them. What test, if any, shows they are congruent?`,
                `Triangle LMN has $LM = ${a}$ cm and $MN = ${b}$ cm, with $\\angle M = ${ang}$°. Triangle RST has $RS = ${a}$ cm and $ST = ${b}$ cm, with $\\angle S = ${ang}$°. Are they congruent? State the test.`,
            ]),
            answer: 'Yes, SAS',
            answerDisplay: 'Yes, SAS',
            worked: `Two equal sides ($${a}$ cm, $${b}$ cm) and the included angle ($${ang}°$) → SAS, so they are congruent.`,
        };
    }

    if (op === 'similar-ratio') {
        if (diff === 'Easy') {
            const k = rc(rng, [2, 3, 4, 5]);
            const orig = ri(rng, 3, 10);
            const image = orig * k;
            const ph = rc(rng, [
                `Two triangles are *similar* with scale factor $${k}$. A side on the smaller triangle is $${orig}$ cm. Find the matching side on the larger triangle.`,
                `Two similar triangles have scale factor $${k}$. A side on the smaller triangle measures $${orig}$ cm. What is the corresponding side on the larger triangle?`,
                `The larger of two similar triangles is an enlargement with scale factor $${k}$. A side of the smaller triangle is $${orig}$ cm. Find the matching side of the larger triangle.`,
                `A small triangle is enlarged by scale factor $${k}$ to form a similar large triangle. One side of the small triangle is $${orig}$ cm. Calculate the length of the matching side in the large triangle.`,
                `A small triangle is enlarged with scale factor $${k}$. One side of the small triangle is $${orig}$ cm. Find the matching side on the enlarged triangle.`,
                `Two similar triangles are related by scale factor $${k}$. A side of the smaller one measures $${orig}$ cm. Calculate the matching side on the larger one.`,
                `Two similar triangles have scale factor $${k}$ between them. If a side on the smaller triangle is $${orig}$ cm, what is the matching side on the larger triangle?`,
            ]);
            return {
                clue: ph,
                answer: String(image),
                answerDisplay: `${image} cm`,
                worked: `Scaled side $= ${orig} \\times ${k} = ${image}$ cm`,
                diagram: { type: 'similar', small: [`${orig} cm`, '', ''], big: ['? cm', '', ''] },
            };
        }
        if (diff === 'Medium') {
            // Find the scale factor, then a missing side
            // The asked side must be a different side of PQR from the given pair, and its
            // matching length must not already appear in the clue (else the answer is given).
            const k = rc(rng, [2, 3, 4, 1.5, 2.5]);
            const a = ri(rng, 4, 10);
            const aImg = a * k;
            if (!Number.isInteger(aImg)) return null;
            let b = ri(rng, 3, 8);
            for (let t = 0; t < 12 && (b === a || [a, aImg].includes(b * k) || !Number.isInteger(b * k)); t++) b = ri(rng, 3, 8);
            const bImg = b * k;
            if (b === a || !Number.isInteger(bImg) || [a, aImg, b].includes(bImg)) return null;
            const ph = rc(rng, [
                `Two similar triangles have corresponding sides $${a}$ cm and $${aImg}$ cm. Find the side corresponding to $${b}$ cm.`,
                `Two similar triangles have a pair of corresponding sides of $${a}$ cm and $${aImg}$ cm. What is the length of the side that corresponds to $${b}$ cm?`,
                `Triangles ABC and DEF are similar. If $${a}$ cm in ABC matches $${aImg}$ cm in DEF, find the length in DEF that matches $${b}$ cm in ABC.`,
                `Two similar triangles have corresponding sides $${a}$ cm and $${aImg}$ cm. Calculate the side corresponding to a side of $${b}$ cm.`,
                `Triangles PQR and STU are similar. The side $${a}$ cm in PQR matches the side $${aImg}$ cm in STU. Find the side in STU that matches the $${b}$ cm side of PQR.`,
                `The lengths $${a}$ cm and $${aImg}$ cm are matching sides of two similar triangles. Find the matching length for a side of $${b}$ cm.`,
            ]);
            return {
                clue: ph,
                answer: String(bImg),
                answerDisplay: `${bImg} cm`,
                worked: `Scale factor $= \\frac{${aImg}}{${a}} = ${k}$. Missing side $= ${b} \\times ${k} = ${bImg}$ cm.`,
                diagram: { type: 'similar', small: [`${a} cm`, `${b} cm`, ''], big: [`${aImg} cm`, '? cm', ''] },
            };
        }
        return _similarRatioHard(rng);
    }

    if (op === 'similar-area-volume') return _similarAreaVolume(rng, diff);

    // quad-properties
    // Each shape: Easy descriptions (each one true of that shape only, 23 in all) and the
    // Medium facts (sym = lines of symmetry, rot = order of rotational symmetry,
    // pairs = pairs of parallel sides, bisect / eqDiag = diagonals bisect / are equal).
    const quads = [
        { name: 'square', sym: 4, rot: 4, pairs: 2, bisect: true, eqDiag: true, descs: [
            'four equal sides and four right angles',
            'four right angles and all sides equal',
            'four equal sides and equal diagonals that meet at right angles',
            'four right angles and diagonals that bisect each other at right angles',
        ] },
        { name: 'rectangle', sym: 2, rot: 2, pairs: 2, bisect: true, eqDiag: true, descs: [
            'four right angles, two pairs of equal opposite sides and adjacent sides of different lengths',
            'four right angles and adjacent sides of different lengths',
            'four right angles and two pairs of parallel sides with unequal adjacent sides',
        ] },
        { name: 'rhombus', sym: 2, rot: 2, pairs: 2, bisect: true, eqDiag: false, descs: [
            'four equal sides and opposite angles equal but no right angles',
            'four equal sides and no right angles',
            'four equal sides and diagonals that bisect each other at right angles but are unequal',
            'four equal sides and two pairs of parallel sides with no right angles',
        ] },
        { name: 'parallelogram', sym: 0, rot: 2, pairs: 2, bisect: true, eqDiag: false, descs: [
            'two pairs of parallel sides with unequal adjacent sides and no right angles',
            'rotational symmetry of order 2 but no lines of symmetry',
            'opposite sides equal and parallel with no lines of symmetry',
            'two pairs of parallel sides and opposite angles equal, with no right angles and unequal adjacent sides',
        ] },
        { name: 'trapezium', sym: 0, rot: 1, pairs: 1, bisect: false, eqDiag: false, descs: [
            'exactly one pair of parallel sides',
            'one pair of parallel sides and diagonals that do not bisect each other',
            'exactly one pair of parallel sides and no equal sides',
        ] },
        { name: 'kite', sym: 1, rot: 1, pairs: 0, bisect: false, eqDiag: false, descs: [
            'two pairs of adjacent equal sides but not all four sides equal',
            'two pairs of adjacent equal sides and one diagonal that bisects the other at right angles',
            'two pairs of adjacent equal sides and no parallel sides',
            'one pair of opposite equal angles and two pairs of adjacent equal sides',
        ] },
    ];
    if (diff === 'Easy') {
        // 23 descriptions x 9 frames = 207 wordings, so a set of 12 seldom repeats one.
        const q = rc(rng, quads);
        const d = rc(rng, q.descs);
        const ph = rc(rng, [
            `Name the quadrilateral with ${d}.`,
            `Which quadrilateral has ${d}?`,
            `Identify the quadrilateral that has ${d}.`,
            `What is the name of the quadrilateral with ${d}?`,
            `A quadrilateral has ${d}. What is its name?`,
            `Which type of quadrilateral has ${d}?`,
            `Give the name of the quadrilateral that has ${d}.`,
            `Which quadrilateral is described as having ${d}?`,
            `Name the shape that is a quadrilateral with ${d}.`,
        ]);
        return { clue: ph, answer: q.name, answerDisplay: q.name, noWorking: true, worked: `${d} → ${q.name}` };
    }
    if (diff === 'Medium') {
        // Five facts about each shape, 168 wordings in all; the answer is a count or Yes / No.
        const form = ri(rng, 0, 4);
        const q = rc(rng, quads);
        const n = `**${q.name}**`;
        if (form === 0) {
            return {
                clue: rc(rng, [
                    `How many lines of *symmetry* does a ${n} have?`,
                    `Count the lines of *symmetry* in a ${n}.`,
                    `State the number of lines of *symmetry* of a ${n}.`,
                    `How many lines of *symmetry* are there in a ${n}?`,
                    `Find the number of lines of *symmetry* of a ${n}.`,
                    `What number of lines of *symmetry* does a ${n} have?`,
                ]),
                answer: String(q.sym),
                answerDisplay: `${q.sym}`,
                noWorking: true,
                worked: `A ${q.name} has ${q.sym} line${q.sym !== 1 ? 's' : ''} of symmetry.`,
            };
        }
        if (form === 1) {
            return {
                clue: rc(rng, [
                    `What is the order of *rotational symmetry* of a ${n}?`,
                    `State the order of *rotational symmetry* of a ${n}.`,
                    `Find the order of *rotational symmetry* of a ${n}.`,
                    `Give the order of *rotational symmetry* for a ${n}.`,
                    `Determine the order of *rotational symmetry* of a ${n}.`,
                    `What is the *rotational symmetry* order of a ${n}?`,
                ]),
                answer: String(q.rot),
                answerDisplay: `${q.rot}`,
                noWorking: true,
                worked: `A ${q.name} fits onto itself ${q.rot} time${q.rot !== 1 ? 's' : ''} in a full turn, so its order is ${q.rot}.`,
            };
        }
        if (form === 2) {
            return {
                clue: rc(rng, [
                    `How many pairs of *parallel* sides does a ${n} have?`,
                    `Count the pairs of *parallel* sides in a ${n}.`,
                    `State the number of pairs of *parallel* sides of a ${n}.`,
                    `How many pairs of *parallel* sides are there in a ${n}?`,
                    `Find the number of pairs of *parallel* sides in a ${n}.`,
                    `What number of pairs of *parallel* sides does a ${n} have?`,
                ]),
                answer: String(q.pairs),
                answerDisplay: `${q.pairs}`,
                noWorking: true,
                worked: `A ${q.name} has ${q.pairs} pair${q.pairs !== 1 ? 's' : ''} of parallel sides.`,
            };
        }
        if (form === 3) {
            return {
                clue: rc(rng, [
                    `Do the diagonals of a ${n} *bisect* each other? Answer yes or no.`,
                    `Do the diagonals of a ${n} cut each other in half? Answer yes or no.`,
                    `Does a ${n} have diagonals that *bisect* each other? Answer yes or no.`,
                    `Are the diagonals of a ${n} bisected by each other? Answer yes or no.`,
                    `Do the two diagonals of a ${n} bisect each other? Answer yes or no.`,
                    `Do the diagonals of a ${n} meet at their midpoints? Answer yes or no.`,
                ]),
                answer: q.bisect ? 'Yes' : 'No',
                answerDisplay: q.bisect ? 'Yes' : 'No',
                noWorking: true,
                worked: `The diagonals of a ${q.name} ${q.bisect ? 'bisect' : 'do not bisect'} each other.`,
            };
        }
        // "always" matters: an isosceles trapezium has equal diagonals, but not every trapezium does.
        return {
            clue: rc(rng, [
                `Are the diagonals of a ${n} always equal in length? Answer yes or no.`,
                `Do the diagonals of a ${n} always have equal lengths? Answer yes or no.`,
                `Is one diagonal of a ${n} always the same length as the other? Answer yes or no.`,
                `Are both diagonals of every ${n} the same length? Answer yes or no.`,
                `Do the diagonals of a ${n} always measure the same? Answer yes or no.`,
                `Are the two diagonals of a ${n} always equal? Answer yes or no.`,
            ]),
            answer: q.eqDiag ? 'Yes' : 'No',
            answerDisplay: q.eqDiag ? 'Yes' : 'No',
            noWorking: true,
            worked: `The diagonals of a ${q.name} ${q.eqDiag ? 'are always equal' : 'are not always equal'} in length${q.name === 'trapezium' ? ' (an isosceles trapezium has equal diagonals, but not every trapezium does)' : ''}.`,
        };
    }
    // Hard: find missing angle in a quadrilateral
    const a1 = ri(rng, 60, 110), a2 = ri(rng, 60, 110), a3 = ri(rng, 50, 100);
    const a4 = 360 - a1 - a2 - a3;
    if (a4 < 30 || a4 > 170) return genPropsOfFigures(rng, diff, allowedOps);
    const ph = rc(rng, [
        `A quadrilateral has angles $${a1}°$, $${a2}°$, and $${a3}°$. Find the *fourth angle*.`,
        `Three angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$. Calculate the *fourth angle*.`,
        `A quadrilateral has three angles of $${a1}°$, $${a2}°$ and $${a3}°$. Find the size of the *fourth angle*.`,
        `Find the *fourth angle* of a quadrilateral whose other three angles are $${a1}°$, $${a2}°$ and $${a3}°$.`,
        `Three angles of a quadrilateral measure $${a1}°$, $${a2}°$ and $${a3}°$. What is the *fourth angle*?`,
        `The angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$, and the fourth angle is unknown. Find the fourth angle.`,
        `Find the missing angle of a quadrilateral whose other three angles are $${a1}°$, $${a2}°$ and $${a3}°$. Give the *fourth angle* in degrees.`,
        `Three of the four interior angles of a quadrilateral are $${a1}°$, $${a2}°$ and $${a3}°$. Work out the size of the fourth angle.`,
    ]);
    return {
        clue: ph,
        answer: String(a4),
        answerDisplay: `$${a4}°$`,
        worked: `Angle sum $= 360°$. Fourth angle $= 360 - ${a1} - ${a2} - ${a3} = ${a4}°$.`,
        diagram: { type: 'quad-angles', angles: [a1, a2, a3, '?'] },
    };
}

// ============================================================
// VARIATION & RATES OF CHANGE (Stage 5)
// Direct: y = kx ; Inverse: y = k/x
// ============================================================
// ============================================================
// RATES OF CHANGE & DISTANCE–TIME GRAPHS (Stage 5 Path, MA5-RAT-P-02)
// Speed is the gradient of a distance–time graph; a stationary section has zero
// gradient; a curve's rate is read from its successive differences.
// ============================================================
const _RATE_PHRASES = {
    iir: 'increasing at an increasing rate',
    idr: 'increasing at a decreasing rate',
    con: 'increasing at a constant rate',
    dec: 'decreasing at a constant rate',
};

function _genRatesChange(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Speed on one straight section of a journey graph (gradient = speed)
            const t1 = ri(rng, 1, 2), dt = ri(rng, 1, 2), t2 = t1 + dt;
            const v = rc(rng, [20, 40, 60]);
            const d1 = rc(rng, [20, 40]), d2 = d1 + v * dt;
            if (d2 > 120) return _genRatesChange(rng, diff);
            const dEnd = Math.min(120, d2 + rc(rng, [0, 20]));
            return {
                clue: rc(rng, [
                    `The distance–time graph shows a journey. Find the speed, in km/h, between $${t1}$ h and $${t2}$ h.`,
                    `The graph shows the distance travelled over time. Calculate the speed in km/h from $t = ${t1}$ h to $t = ${t2}$ h.`,
                    `Use the distance–time graph to find the average speed (km/h) on the section from $${t1}$ h to $${t2}$ h.`,
                ]),
                answer: String(v),
                answerDisplay: `${v} km/h`,
                worked: `Speed $=$ gradient $= \\frac{${d2} - ${d1}}{${t2} - ${t1}} = ${v}$ km/h.`,
                diagram: { type: 'distance-time', essential: true, xMax: 6, yMax: 120,
                    pts: [[0, 0], [t1, d1], [t2, d2], [6, dEnd]] },
            };
        }
        // Rate of change of a linear table of values
        const v = rc(rng, [2, 3, 4, 5, 6]), d0 = rc(rng, [0, 5, 10]);
        const rows = [0, 1, 2, 3, 4].map(t => [t, d0 + v * t]);
        const t1 = ri(rng, 0, 1), t2 = t1 + ri(rng, 2, 3);
        const rate = (d0 + v * t2 - (d0 + v * t1)) / (t2 - t1);
        return {
            clue: rc(rng, [
                `The table shows the distance, $d$ km, travelled after $t$ hours. Find the rate of change of distance, in km/h, from $t = ${t1}$ to $t = ${t2}$.`,
                `The table gives distance against time for a cyclist. Find the average rate of change of distance between $t = ${t1}$ h and $t = ${t2}$ h.`,
                `Using the table, calculate the gradient of the distance–time relationship between $t = ${t1}$ and $t = ${t2}$ (in km/h).`,
            ]),
            answer: String(rate),
            answerDisplay: `${rate} km/h`,
            worked: `Rate $= \\frac{\\Delta d}{\\Delta t} = \\frac{${d0 + v * t2} - ${d0 + v * t1}}{${t2} - ${t1}} = ${rate}$ km/h.`,
            diagram: { type: 'table', essential: true, head: ['Time (h)', 'Distance (km)'], rows },
        };
    }

    if (diff === 'Medium') {
        // A multi-stage journey: moving, stationary, faster section, moving slowly
        const a = ri(rng, 1, 2), st = ri(rng, 1, 2), b = a + st, m = ri(rng, 1, 2), c = b + m;
        // The last leg always moves, so the only stationary time is the stop at b
        const d1 = rc(rng, [20, 40, 60]), d2 = d1 + 20 * ri(rng, 1, 3), dEnd = d2 + 20 * ri(rng, 1, 2);
        if (dEnd > 120 || c >= 6) return _genRatesChange(rng, diff);
        const s1 = d1 / a, s3 = (d2 - d1) / m, s5 = (dEnd - d2) / (6 - c);
        const fastest = Math.max(s1, s3, s5);
        if ([s1, s3, s5].filter(s => s === fastest).length !== 1) return _genRatesChange(rng, diff);
        const pts = [[0, 0], [a, d1], [b, d1], [c, d2], [6, dEnd]];
        const diagram = { type: 'distance-time', essential: true, xMax: 6, yMax: 120, pts };
        const variant = rc(rng, ['avg', 'avg', 'stop', 'fast']);
        if (variant === 'avg') {
            const avg = fixedHU((dEnd / 6), 1);
            return {
                clue: rc(rng, [
                    `The graph shows a cyclist's journey covering $${dEnd}$ km in 6 hours. Find the average speed for the whole journey, in km/h (to 1 d.p.).`,
                    `A cyclist covers $${dEnd}$ km in 6 hours, as shown on the distance–time graph. Calculate the average speed over the whole journey, to 1 decimal place.`,
                ]),
                answer: avg, answerDisplay: `${avg} km/h`,
                worked: `Average speed $= \\frac{\\text{total distance}}{\\text{total time}} = \\frac{${dEnd}}{6} = ${avg}$ km/h.`,
                diagram,
            };
        }
        if (variant === 'stop') {
            return {
                clue: rc(rng, [
                    `The graph shows a cyclist's journey of $${dEnd}$ km. For how many hours was the cyclist stationary?`,
                    `Use the distance–time graph of the $${dEnd}$ km trip to find how many hours the cyclist did not move.`,
                ]),
                answer: String(st), answerDisplay: `${st} h`,
                worked: `The graph is horizontal from $t = ${a}$ h to $t = ${b}$ h, so the stop lasts ${st} h.`,
                diagram,
            };
        }
        const fast = Number.isInteger(fastest) ? String(fastest) : fixedHU(fastest, 1);
        return {
            clue: rc(rng, [
                `The distance–time graph shows a $${dEnd}$ km journey. Find the speed, in km/h, of the fastest section.`,
                `Find the greatest speed (km/h) reached during the $${dEnd}$ km journey shown on the distance–time graph.`,
            ]),
            answer: fast, answerDisplay: `${fast} km/h`,
            worked: `Section speeds: ${s1}, ${s3}, ${s5} km/h (stopped sections are 0), so the fastest is ${fast} km/h.`,
            diagram,
        };
    }

    // Hard: two travellers meet, or read the rate of change from a table of values
    if (rng() < 0.5) {
        // Sam leaves A at 10:00; Ben leaves B at 11:00 towards A. Meeting time tm (hours after 10:00).
        const v1 = rc(rng, [20, 30, 40, 50, 60]), v2 = rc(rng, [20, 30, 40]), tm = ri(rng, 2, 4);
        const D = v1 * tm + v2 * (tm - 1);
        const ask = rng() < 0.5;
        const lead = rc(rng, [`Towns $A$ and $B$ are $${D}$ km apart.`, `The distance from $A$ to $B$ is $${D}$ km.`]);
        const clue = `${lead} Sam leaves $A$ at 10:00 and cycles towards $B$ at $${v1}$ km/h. Ben leaves $B$ at 11:00 and rides towards $A$ at $${v2}$ km/h. ` +
            (ask ? `How far from $A$ do they meet, in km?` : `At what time (24-hour clock) do they meet?`);
        if (ask) {
            return {
                clue, answer: String(v1 * tm), answerDisplay: `${v1 * tm} km`,
                worked: `Sam's distance from $A$ is $${v1}t$ and Ben's is $${D} - ${v2}(t - 1)$. Equal when $t = ${tm}$, so they meet ${v1 * tm} km from $A$.`,
            };
        }
        const hh = String(10 + tm).padStart(2, '0') + ':00';
        return {
            clue, answer: hh, answerDisplay: hh,
            worked: `Equal distances from $A$ when $${v1}t = ${D} - ${v2}(t - 1)$, giving $t = ${tm}$, so they meet at ${hh}.`,
        };
    }
    // Table of values: which phrase describes how the quantity is increasing
    const kind = rc(rng, ['iir', 'idr', 'con']);
    const x = ri(rng, 1, 2), s = ri(rng, 1, 2);
    const diffs = kind === 'iir' ? [x, x + s, x + 2 * s, x + 3 * s]
        : kind === 'idr' ? [x + 3 * s, x + 2 * s, x + s, x]
        : [x + s, x + s, x + s, x + s];
    const vols = [0];
    for (const dv of diffs) vols.push(vols[vols.length - 1] + dv);
    const rows = vols.map((vv, t) => [t, vv]);
    const correct = _RATE_PHRASES[kind];
    const others = ['iir', 'idr', 'con', 'dec'].filter(k => k !== kind).map(k => _RATE_PHRASES[k]);
    const why = kind === 'iir' ? 'the increases get larger' : kind === 'idr' ? 'the increases get smaller' : 'the increases are the same';
    const q = mcq(rng, rc(rng, [
        'The table shows the volume, $V$ litres, of water in a tank after $t$ minutes. Which best describes how the volume is changing?',
        'The table gives the volume $V$ (litres) at time $t$ (minutes). Which statement describes how the volume is changing?',
        'Volume $V$ (litres) is recorded at each time $t$ (minutes) in the table. Describe how the volume is changing.',
        'Study the table of volume $V$ against time $t$. Which statement best describes the rate at which the volume is changing?',
    ]), [correct, ...others]);
    return {
        ...q,
        worked: `The increases between readings are ${diffs.join(', ')}: ${why}, so the volume is ${correct}.`,
        diagram: { type: 'table', essential: true, head: ['Time (min)', 'Volume (L)'], rows },
    };
}

function genVariation(rng, diff, allowedOps) {
    const OPS = ['direct-variation', 'inverse-variation', 'rates-of-change'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'rates-of-change') return _genRatesChange(rng, diff);

    if (op === 'direct-variation') {
        if (diff === 'Easy') {
            const type = ri(rng, 0, 2);
            if (type === 0) {
                const k = ri(rng, 2, 6);
                const x1 = ri(rng, 2, 5), y1 = k * x1;
                let x2 = ri(rng, 2, 8); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y$ varies {{concept:directly}} with $x$. Given that $x = ${x1}$ when $y = ${y1}$, find $y$ when $x = ${x2}$.`,
                        `If $y \\propto x$ and $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
                };
            }
            if (type === 1) {
                const k = ri(rng, 2, 6);
                const x1 = ri(rng, 2, 6), y1 = k * x1;
                let x2f = ri(rng, 2, 8); if (x2f === x1) x2f = x1 + 1;
                const y2 = k * x2f;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                        `$y \\propto x$. If $y = ${y1}$ when $x = ${x1}$, what is $x$ when $y = ${y2}$?`,
                    ]),
                    answer: String(x2f),
                    answerDisplay: `$x = ${x2f}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $x = \\frac{${y2}}{${k}} = ${x2f}$`,
                };
            }
            const rate = ri(rng, 5, 12);
            const litres = ri(rng, 2, 8);
            const dist = rate * litres;
            return {
                clue: `A car uses fuel at a constant rate. It travels $${rate}$ km per litre. How far can it travel on $${litres}$ litres?`,
                answer: String(dist),
                answerDisplay: `$${dist}$ km`,
                worked: `$\\text{distance} = ${rate} \\times ${litres} = ${dist}$ km`,
            };
        }
        if (diff === 'Medium') {
            const type = ri(rng, 0, 3);
            if (type === 0) {
                const k = ri(rng, 3, 10);
                const x1 = ri(rng, 2, 8), y1 = k * x1;
                let x2 = ri(rng, 3, 12); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y \\propto x$. Given $y = ${y1}$ when $x = ${x1}$, calculate $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
                };
            }
            if (type === 1) {
                const k = ri(rng, 3, 8);
                const x1 = ri(rng, 2, 6), y1 = k * x1;
                let x2 = ri(rng, 3, 10); if (x2 === x1) x2 = x1 + 1;
                const y2 = k * x2;
                return {
                    clue: rc(rng, [
                        `The cost $C$ varies directly with the number of items $n$. $${x1}$ items cost $\\$${y1}$. Find the cost of $${x2}$ items.`,
                        `The cost $C$ is directly proportional to the number of items $n$. If $${x1}$ items cost $\\$${y1}$, what do $${x2}$ items cost?`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$\\$${y2}$`,
                    worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. Cost $= ${k} \\times ${x2} = \\$${y2}$`,
                };
            }
            if (type === 2) {
                const k = ri(rng, 2, 5);
                const w1 = ri(rng, 3, 8), ext1 = k * w1;
                let w2 = ri(rng, 4, 12); if (w2 === w1) w2 = w1 + 1;
                const ext2 = k * w2;
                return {
                    clue: rc(rng, [
                        `A spring stretches in {{concept:direct proportion}} to the weight applied. ${aAn(w1) === 'an' ? 'An' : 'A'} $${w1}$ kg weight stretches it $${ext1}$ cm. How far does ${aAn(w2)} $${w2}$ kg weight stretch it?`,
                        `The extension of a spring is directly proportional to the load. ${aAn(w1) === 'an' ? 'An' : 'A'} $${w1}$ kg load produces an extension of $${ext1}$ cm. Find the extension caused by ${aAn(w2)} $${w2}$ kg load.`,
                    ]),
                    answer: String(ext2),
                    answerDisplay: `$${ext2}$ cm`,
                    worked: `$k = \\frac{${ext1}}{${w1}} = ${k}$. Extension $= ${k} \\times ${w2} = ${ext2}$ cm`,
                };
            }
            const k = ri(rng, 3, 10);
            const x1 = ri(rng, 2, 6), y1 = k * x1;
            let x2f = ri(rng, 3, 10); if (x2f === x1) x2f = x1 + 1;
            const y2 = k * x2f;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                    `$y \\propto x$. If $y = ${y1}$ when $x = ${x1}$, what is $x$ when $y = ${y2}$?`,
                ]),
                answer: String(x2f),
                answerDisplay: `$x = ${x2f}$`,
                worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $x = \\frac{${y2}}{${k}} = ${x2f}$`,
            };
        }
        // Hard
        const type = ri(rng, 0, 3);
        if (type === 0) {
            const k = ri(rng, 2, 8);
            const x1 = ri(rng, 2, 5), y1 = k * x1 * x1;
            let x2 = ri(rng, 2, 6); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2 * x2;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x^2$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y \\propto x^2$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                    `$y$ varies directly as the square of $x$. When $x = ${x1}$, $y = ${y1}$. Calculate $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$y = kx^2$. $k = \\frac{${y1}}{${x1}^2} = \\frac{${y1}}{${x1 * x1}} = ${k}$. $y = ${k} \\times ${x2}^2 = ${k} \\times ${x2 * x2} = ${y2}$`,
            };
        }
        if (type === 1) {
            const k = ri(rng, 4, 15);
            const x1 = ri(rng, 2, 6), y1 = k * x1;
            let x2 = ri(rng, 3, 10); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2;
            return {
                clue: rc(rng, [
                    `$y \\propto x$. When $x = ${x1}$, $y = ${y1}$. Find the *constant of proportionality* $k$, then find $y$ when $x = ${x2}$.`,
                    `$y$ is directly proportional to $x$, with $y = ${y1}$ when $x = ${x1}$. Work out $k$, then find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$k = ${k},\\ y = ${y2}$`,
                worked: `$k = \\frac{${y1}}{${x1}} = ${k}$. $y = ${k} \\times ${x2} = ${y2}$`,
            };
        }
        if (type === 2) {
            const k = ri(rng, 1, 4);
            const x1 = ri(rng, 2, 4), y1 = k * x1 * x1 * x1;
            let x2 = ri(rng, 2, 5); if (x2 === x1) x2 = x1 + 1;
            const y2 = k * x2 * x2 * x2;
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:directly proportional}} to $x^3$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y \\propto x^3$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$y = kx^3$. $k = \\frac{${y1}}{${x1}^3} = \\frac{${y1}}{${x1 * x1 * x1}} = ${k}$. $y = ${k} \\times ${x2}^3 = ${k} \\times ${x2 * x2 * x2} = ${y2}$`,
            };
        }
        // type 3: y ∝ √x
        const k = rc(rng, [1, 4, 9, 16, 25]);
        const bases = [4, 9, 16, 25, 36, 49];
        const x1 = rc(rng, bases), y1 = k * Math.sqrt(x1);
        const x2 = rc(rng, bases.filter(b => b !== x1));
        const y2 = k * Math.sqrt(x2);
        if (!Number.isInteger(y1) || !Number.isInteger(y2)) return genVariation(rng, diff, allowedOps);
        return {
            clue: rc(rng, [
                `$y$ is {{concept:directly proportional}} to $\\sqrt{x}$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                `$y \\propto \\sqrt{x}$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
            ]),
            answer: String(y2),
            answerDisplay: `$y = ${y2}$`,
            worked: `$y = k\\sqrt{x}$. $k = \\frac{${y1}}{\\sqrt{${x1}}} = \\frac{${y1}}{${Math.sqrt(x1)}} = ${k}$. $y = ${k} \\times \\sqrt{${x2}} = ${k} \\times ${Math.sqrt(x2)} = ${y2}$`,
        };
    }

    // inverse-variation
    if (diff === 'Easy') {
        const type = ri(rng, 0, 1);
        const x1 = ri(rng, 2, 6), y1 = ri(rng, 2, 6);
        const k = x1 * y1;
        const divisors = [];
        for (let d = 2; d <= k; d++) if (k % d === 0 && d !== x1) divisors.push(d);
        if (divisors.length === 0) return genVariation(rng, diff, allowedOps);
        const x2 = rc(rng, divisors);
        const y2 = k / x2;
        if (type === 0) {
            return {
                clue: rc(rng, [
                    `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                    `$y$ varies {{concept:inversely}} with $x$. Given that $x = ${x1}$ when $y = ${y1}$, find $y$ when $x = ${x2}$.`,
                    `If $y \\propto \\frac{1}{x}$ and $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
                ]),
                answer: String(y2),
                answerDisplay: `$y = ${y2}$`,
                worked: `$k = ${x1} \\times ${y1} = ${k}$. $y = \\frac{${k}}{${x2}} = ${y2}$`,
            };
        }
        const speed = ri(rng, 40, 80);
        const time = ri(rng, 2, 6);
        const dist = speed * time;
        const speed2Arr = [50, 60, 70, 80, 100].filter(s => s !== speed && dist % s === 0);
        if (speed2Arr.length === 0) return genVariation(rng, diff, allowedOps);
        const speed2 = rc(rng, speed2Arr);
        const time2 = dist / speed2;
        return {
            clue: rc(rng, [
                `A car travelling at $${speed}$ km/h takes $${time}$ hours for a journey. How long would the journey take at $${speed2}$ km/h?`,
                `A bus travelling at $${speed}$ km/h takes $${time}$ hours to complete a trip. Find the time the same trip would take at $${speed2}$ km/h.`,
                `A ferry sails at $${speed}$ km/h and needs $${time}$ hours for a crossing. How many hours would the crossing take at $${speed2}$ km/h?`,
            ]),
            answer: String(time2),
            answerDisplay: `$${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
            worked: `$\\text{distance} = ${speed} \\times ${time} = ${dist}$ km. $\\text{time} = \\frac{${dist}}{${speed2}} = ${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
        };
    }
    if (diff === 'Medium') {
        const type = ri(rng, 0, 3);
        if (type <= 1) {
            const x1 = ri(rng, 2, 8), y1 = ri(rng, 2, 8);
            const k = x1 * y1;
            const divisors = [];
            for (let d = 2; d <= k; d++) if (k % d === 0 && d !== x1) divisors.push(d);
            if (divisors.length === 0) return genVariation(rng, diff, allowedOps);
            const x2 = rc(rng, divisors);
            const y2 = k / x2;
            if (type === 0) {
                return {
                    clue: rc(rng, [
                        `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
                        `$y \\propto \\frac{1}{x}$. Given $y = ${y1}$ when $x = ${x1}$, calculate $y$ when $x = ${x2}$.`,
                    ]),
                    answer: String(y2),
                    answerDisplay: `$y = ${y2}$`,
                    worked: `$k = ${x1} \\times ${y1} = ${k}$. $y = \\frac{${k}}{${x2}} = ${y2}$`,
                };
            }
            return {
                clue: rc(rng, [
                    `$${x1}$ workers can complete a job in $${y1}$ days. How many days would $${x2}$ workers take?`,
                    `A crew of $${x1}$ painters finishes a fence in $${y1}$ days. Working at the same rate, how many days would a crew of $${x2}$ painters need?`,
                    `It takes $${x1}$ pickers $${y1}$ days to harvest a field. If $${x2}$ pickers work at the same rate, how many days will the harvest take?`,
                ]),
                answer: String(y2),
                answerDisplay: `${y2} ${y2 === 1 ? 'day' : 'days'}`,
                worked: `$k = ${x1} \\times ${y1} = ${k}$. Days $= \\frac{${k}}{${x2}} = ${y2}$`,
            };
        }
        if (type === 2) {
            const speed1 = rc(rng, [40, 50, 60, 70, 80]);
            const time1 = ri(rng, 3, 8);
            const dist = speed1 * time1;
            const speed2Arr = [40, 50, 60, 80, 100, 120].filter(s => s !== speed1 && dist % s === 0);
            if (speed2Arr.length === 0) return genVariation(rng, diff, allowedOps);
            const speed2 = rc(rng, speed2Arr);
            const time2 = dist / speed2;
            return {
                clue: rc(rng, [
                    `A train travelling at $${speed1}$ km/h takes $${time1}$ hours. If the train travels at $${speed2}$ km/h instead, how long would the journey take?`,
                    `A coach covers a route at $${speed1}$ km/h in $${time1}$ hours. How long would the same trip take at $${speed2}$ km/h?`,
                ]),
                answer: String(time2),
                answerDisplay: `$${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
                worked: `$\\text{distance} = ${speed1} \\times ${time1} = ${dist}$ km. $\\text{time} = \\frac{${dist}}{${speed2}} = ${time2}$ ${time2 === 1 ? 'hour' : 'hours'}`,
            };
        }
        // type 3: find x given y
        const x1 = ri(rng, 2, 8), y1 = ri(rng, 2, 8);
        const k = x1 * y1;
        const y2 = ri(rng, 2, 8);
        if (k % y2 !== 0 || y2 === y1) return genVariation(rng, diff, allowedOps);
        const x2 = k / y2;
        return {
            clue: `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
            answer: String(x2),
            answerDisplay: `$x = ${x2}$`,
            worked: `$k = ${x1} \\times ${y1} = ${k}$. $x = \\frac{${k}}{${y2}} = ${x2}$`,
        };
    }
    // Hard
    const hType = ri(rng, 0, 2);
    if (hType === 0) {
        const x1 = ri(rng, 2, 10), y1 = ri(rng, 2, 10);
        const k = x1 * y1;
        const y2 = ri(rng, 2, 8);
        if (k % y2 !== 0 || y2 === y1) return genVariation(rng, diff, allowedOps);
        const x2 = k / y2;
        return {
            clue: rc(rng, [
                `$y$ is {{concept:inversely proportional}} to $x$. When $x = ${x1}$, $y = ${y1}$. Find $x$ when $y = ${y2}$.`,
                `$y \\propto \\frac{1}{x}$. Given $y = ${y1}$ when $x = ${x1}$, find $x$ when $y = ${y2}$.`,
            ]),
            answer: String(x2),
            answerDisplay: `$x = ${x2}$`,
            worked: `$k = ${x1} \\times ${y1} = ${k}$. $x = \\frac{${k}}{${y2}} = ${x2}$`,
        };
    }
    if (hType === 1) {
        // y ∝ 1/√x: choose the root s1 and y1 so that k = y1·s1 is a whole number
        const y1 = ri(rng, 2, 8), s1 = ri(rng, 2, 5);
        const k = y1 * s1;
        const sArr = [2, 3, 4, 5, 6, 8, 10].filter(s => s !== s1 && k % s === 0);
        if (sArr.length === 0) return genVariation(rng, diff, allowedOps);
        const s2 = rc(rng, sArr);
        const y2 = k / s2;
        return {
            clue: rc(rng, [
                `$y$ is {{concept:inversely proportional}} to $\\sqrt{x}$. When $x = ${s1 * s1}$, $y = ${y1}$. Find $y$ when $x = ${s2 * s2}$.`,
                `$y \\propto \\dfrac{1}{\\sqrt{x}}$. Given $y = ${y1}$ when $x = ${s1 * s1}$, find $y$ when $x = ${s2 * s2}$.`,
            ]),
            answer: String(y2),
            answerDisplay: `$y = ${y2}$`,
            worked: `$y = \\frac{k}{\\sqrt{x}}$. $k = ${y1} \\times \\sqrt{${s1 * s1}} = ${y1} \\times ${s1} = ${k}$. $y = \\frac{${k}}{\\sqrt{${s2 * s2}}} = \\frac{${k}}{${s2}} = ${y2}$`,
        };
    }
    // hType 2: y ∝ 1/x²
    const k = ri(rng, 10, 50);
    const x1Arr = [2, 3, 4, 5].filter(x => Number.isInteger(k / (x * x)));
    if (x1Arr.length === 0) return genVariation(rng, diff, allowedOps);
    const x1 = rc(rng, x1Arr);
    const y1 = k / (x1 * x1);
    const x2Arr = [2, 3, 4, 5, 6].filter(x => x !== x1 && Number.isInteger(k / (x * x)));
    if (x2Arr.length === 0) return genVariation(rng, diff, allowedOps);
    const x2 = rc(rng, x2Arr);
    const y2 = k / (x2 * x2);
    return {
        clue: rc(rng, [
            `$y$ is {{concept:inversely proportional}} to $x^2$. When $x = ${x1}$, $y = ${y1}$. Find $y$ when $x = ${x2}$.`,
            `$y \\propto \\frac{1}{x^2}$. Given $y = ${y1}$ when $x = ${x1}$, find $y$ when $x = ${x2}$.`,
        ]),
        answer: String(y2),
        answerDisplay: `$y = ${y2}$`,
        worked: `$y = \\frac{k}{x^2}$. $k = ${y1} \\times ${x1}^2 = ${y1} \\times ${x1 * x1} = ${k}$. $y = \\frac{${k}}{${x2}^2} = \\frac{${k}}{${x2 * x2}} = ${y2}$`,
    };
}

// ---- Stage 5 Path: special products (MA5-ALG-P-02) -------------------------
// Easy: expand the identities in two pronumerals. Medium: the same identities
// with coefficients. Hard: factorise with them, or evaluate a square / product
// mentally (51², 49 × 51). Answers are built from the identity, so they are
// correct by construction.
function _genSpecialProducts(rng, diff) {
    const expandVerb = rc(rng, EXPAND_VERBS) + ':';
    const factVerb = rc(rng, FACTORISE_VERBS) + ':';
    const [u, w] = rc(rng, [['x', 'y'], ['a', 'b'], ['m', 'n'], ['p', 'q']]);
    const term = (c, v) => (c === 1 ? v : `${c}${v}`);   // "x^2", "9x^2", never "1x^2"
    if (diff === 'Easy') {
        const f = ri(rng, 0, 2);
        if (f === 0) return { clue: `${expandVerb}\n$(${u} + ${w})^2$`,
            answer: `${u}²+2${u}${w}+${w}²`, answerDisplay: `$${u}^2 + 2${u}${w} + ${w}^2$`,
            worked: `$(${u} + ${w})(${u} + ${w}) = ${u}^2 + ${u}${w} + ${u}${w} + ${w}^2 = ${u}^2 + 2${u}${w} + ${w}^2$` };
        if (f === 1) return { clue: `${expandVerb}\n$(${u} - ${w})^2$`,
            answer: `${u}²-2${u}${w}+${w}²`, answerDisplay: `$${u}^2 - 2${u}${w} + ${w}^2$`,
            worked: `$(${u} - ${w})(${u} - ${w}) = ${u}^2 - ${u}${w} - ${u}${w} + ${w}^2 = ${u}^2 - 2${u}${w} + ${w}^2$` };
        return { clue: `${expandVerb}\n$(${u} + ${w})(${u} - ${w})$`,
            answer: `${u}²-${w}²`, answerDisplay: `$${u}^2 - ${w}^2$`,
            worked: `$${u}^2 - ${u}${w} + ${u}${w} - ${w}^2 = ${u}^2 - ${w}^2$` };
    }
    if (diff === 'Medium') {
        // coefficients: (p u ± q w)² and (p u + q w)(p u − q w)
        const p = ri(rng, 2, 5), q = ri(rng, 2, 5);
        const A = `${p}${u}`, B = `${q}${w}`;
        const f = ri(rng, 0, 2);
        if (f === 0) return { clue: `${expandVerb}\n$(${A} - ${B})^2$`,
            answer: `${p * p}${u}²-${2 * p * q}${u}${w}+${q * q}${w}²`,
            answerDisplay: `$${p * p}${u}^2 - ${2 * p * q}${u}${w} + ${q * q}${w}^2$`,
            worked: `Use $(A - B)^2 = A^2 - 2AB + B^2$ with $A = ${A}$ and $B = ${B}$` };
        if (f === 1) return { clue: `${expandVerb}\n$(${A} + ${B})^2$`,
            answer: `${p * p}${u}²+${2 * p * q}${u}${w}+${q * q}${w}²`,
            answerDisplay: `$${p * p}${u}^2 + ${2 * p * q}${u}${w} + ${q * q}${w}^2$`,
            worked: `Use $(A + B)^2 = A^2 + 2AB + B^2$ with $A = ${A}$ and $B = ${B}$` };
        return { clue: `${expandVerb}\n$(${A} + ${B})(${A} - ${B})$`,
            answer: `${p * p}${u}²-${q * q}${w}²`, answerDisplay: `$${p * p}${u}^2 - ${q * q}${w}^2$`,
            worked: `Use $(A + B)(A - B) = A^2 - B^2$ with $A = ${A}$ and $B = ${B}$` };
    }
    // Hard: factorise with an identity, or evaluate mentally with one
    if (rng() < 0.5) {
        const f = ri(rng, 0, 2);
        if (f === 0) {
            // difference of two squares: 9x² − 25y² = (3x + 5y)(3x − 5y)
            const p = ri(rng, 1, 6), q = ri(rng, 1, 6);
            const P = term(p, u), Q = term(q, w);
            return { clue: `${factVerb}\n$${term(p * p, `${u}^2`)} - ${term(q * q, `${w}^2`)}$`,
                answer: `(${P}+${Q})(${P}-${Q})`, answerDisplay: `$(${P} + ${Q})(${P} - ${Q})$`,
                worked: `Difference of squares: $A^2 - B^2 = (A + B)(A - B)$ with $A = ${P}$ and $B = ${Q}$` };
        }
        if (f === 1) {
            // perfect square trinomial: x² + 10x + 25 = (x + 5)²
            const a = ri(rng, 2, 9);
            return { clue: `${factVerb}\n$${u}^2 + ${2 * a}${u} + ${a * a}$`,
                answer: `(${u}+${a})²`, answerDisplay: `$(${u} + ${a})^2$`,
                worked: `$${a} + ${a} = ${2 * a}$ and $${a} \\times ${a} = ${a * a}$, so $(${u} + ${a})^2$` };
        }
        // 4x² − 12xy + 9y² = (2x − 3y)²
        const p = ri(rng, 2, 5), q = ri(rng, 2, 5);
        return { clue: `${factVerb}\n$${p * p}${u}^2 - ${2 * p * q}${u}${w} + ${q * q}${w}^2$`,
            answer: `(${p}${u}-${q}${w})²`, answerDisplay: `$(${p}${u} - ${q}${w})^2$`,
            worked: `$${p}${u}$ and $${q}${w}$ are the roots of the square: $(${p}${u} - ${q}${w})^2$` };
    }
    // mental arithmetic: n = 10m ± d, so n² = (10m ± d)² and (10m − d)(10m + d) = 100m² − d²
    const B = 10 * ri(rng, 3, 9), d = ri(rng, 1, 3);
    if (rng() < 0.5) {
        const sg = rng() < 0.5 ? '+' : '-';
        const n = sg === '+' ? B + d : B - d;
        const mid = sg === '+' ? `+ ${2 * B * d}` : `- ${2 * B * d}`;
        return { clue: rc(rng, [`Evaluate $${n}^2$ mentally.`, `Find $${n}^2$ mentally, using a special product.`]),
            answer: String(n * n), answerDisplay: `$${n * n}$`,
            worked: `$${n}^2 = (${B} ${sg} ${d})^2 = ${B * B} ${mid} + ${d * d} = ${n * n}$` };
    }
    return { clue: rc(rng, [`Evaluate $${B - d} \\times ${B + d}$ mentally, using a special product.`, `Use a special product to find $${B - d} \\times ${B + d}$.`]),
        answer: String(B * B - d * d), answerDisplay: `$${B * B - d * d}$`,
        worked: `$(${B} - ${d})(${B} + ${d}) = ${B * B} - ${d * d} = ${B * B - d * d}$` };
}

// ---- Stage 5 Path: rationalising the denominator (MA5-IND-P-02) ------------
// Easy: a/√b. Medium: a/(b√c) and (a + √b)/√c. Hard: binomial denominators,
// k/(p ± √q) and k/(√a + √b), rationalised with the conjugate. Answers are in
// simplest form (common factors cancelled, radicands square-free).
const _SQFREE = [2, 3, 5, 6, 7, 10, 11, 13];
function _genSurdsRationalise(rng, diff) {
    const v = rc(rng, ['Rationalise the denominator:', 'Rationalise the denominator of:',
        'Write with a rational denominator:', 'Express with a rational denominator, in simplest form:',
        'Rationalise the denominator and simplify:', 'Simplify by rationalising the denominator:']);
    const coef = (c) => (c === 1 ? '' : String(c));
    const sqTeX = (c, r) => `${coef(c)}\\sqrt{${r}}`;
    const sqPlain = (c, r) => `${coef(c)}√${r}`;
    if (diff === 'Easy') {
        // a/√b = a√b/b, reduced
        const a = ri(rng, 1, 9), b = rc(rng, [2, 3, 5, 6, 7, 10, 11]);
        const g = gcd(a, b), num = a / g, den = b / g;
        const disp = den === 1 ? sqTeX(num, b) : `\\dfrac{${sqTeX(num, b)}}{${den}}`;
        return {
            clue: `${v}\n$\\dfrac{${a}}{\\sqrt{${b}}}$`,
            answer: den === 1 ? sqPlain(num, b) : `${sqPlain(num, b)}/${den}`,
            answerDisplay: `$${disp}$`,
            worked: `Multiply top and bottom by $\\sqrt{${b}}$: $\\dfrac{${a}\\sqrt{${b}}}{${b}} = ${disp}$`,
        };
    }
    if (diff === 'Medium') {
        if (rng() < 0.5) {
            // a/(b√c) = a√c/(bc), reduced
            const a = ri(rng, 1, 9), b = ri(rng, 2, 6), c = rc(rng, [2, 3, 5, 6, 7, 10]);
            const g = gcd(a, b * c), num = a / g, den = (b * c) / g;
            const disp = den === 1 ? sqTeX(num, c) : `\\dfrac{${sqTeX(num, c)}}{${den}}`;
            return {
                clue: `${v}\n$\\dfrac{${a}}{${b}\\sqrt{${c}}}$`,
                answer: den === 1 ? sqPlain(num, c) : `${sqPlain(num, c)}/${den}`,
                answerDisplay: `$${disp}$`,
                worked: `Multiply top and bottom by $\\sqrt{${c}}$: $\\dfrac{${a}\\sqrt{${c}}}{${b} \\times ${c}} = ${disp}$`,
            };
        }
        // (a + √b)/√c = (a√c + √(bc))/c, with bc square-free
        const a = ri(rng, 1, 9), c = rc(rng, [2, 3, 5, 7]), b = rc(rng, [2, 3, 5, 7, 11].filter(x => x !== c));
        const disp = `\\dfrac{${sqTeX(a, c)} + \\sqrt{${b * c}}}{${c}}`;
        return {
            clue: `${v}\n$\\dfrac{${a} + \\sqrt{${b}}}{\\sqrt{${c}}}$`,
            answer: `(${sqPlain(a, c)}+√${b * c})/${c}`,
            answerDisplay: `$${disp}$`,
            worked: `Multiply top and bottom by $\\sqrt{${c}}$: $\\dfrac{${a}\\sqrt{${c}} + \\sqrt{${b}}\\sqrt{${c}}}{${c}} = ${disp}$`,
        };
    }
    if (rng() < 0.5) {
        // k/(p ± √q) → k(p ∓ √q)/(p² − q), reduced; p² > q keeps the denominator positive
        const p = rc(rng, [2, 3, 4, 5, 6]), q = rc(rng, _SQFREE.filter(x => x < p * p));
        const k = ri(rng, 1, 6), s = rng() < 0.5 ? 1 : -1;
        const sgn = s > 0 ? '+' : '-', conj = s > 0 ? '-' : '+';
        let A = k * p, B = -s * k, D = p * p - q;
        const g = gcd(gcd(Math.abs(A), Math.abs(B)), D);
        A /= g; B /= g; D /= g;
        const numTeX = `${A} ${B < 0 ? '-' : '+'} ${sqTeX(Math.abs(B), q)}`;
        const disp = D === 1 ? `$${numTeX}$` : `$\\dfrac{${numTeX}}{${D}}$`;
        const numPlain = `${A}${B < 0 ? '-' : '+'}${sqPlain(Math.abs(B), q)}`;
        return {
            clue: `${v}\n$\\dfrac{${k}}{${p} ${sgn} \\sqrt{${q}}}$`,
            answer: D === 1 ? numPlain : `(${numPlain})/${D}`,
            answerDisplay: disp,
            worked: `Multiply by the conjugate $${p} ${conj} \\sqrt{${q}}$: $\\dfrac{${k}(${p} ${conj} \\sqrt{${q}})}{${p * p} - ${q}} = ${disp.slice(1, -1)}$`,
        };
    }
    // k/(√a + √b) → k(√a − √b)/(a − b), reduced; a > b, both square-free
    const a = rc(rng, _SQFREE.slice(1)), b = rc(rng, _SQFREE.filter(x => x < a));
    const k = ri(rng, 1, 4);
    const D0 = a - b, g = gcd(k, D0), K = k / g, D = D0 / g;
    const numTeX = `${coef(K)}\\sqrt{${a}} - ${coef(K)}\\sqrt{${b}}`;
    const disp = D === 1 ? `$${numTeX}$` : `$\\dfrac{${numTeX}}{${D}}$`;
    return {
        clue: `${v}\n$\\dfrac{${k}}{\\sqrt{${a}} + \\sqrt{${b}}}$`,
        answer: D === 1 ? `${coef(K)}√${a}-${coef(K)}√${b}` : `(${coef(K)}√${a}-${coef(K)}√${b})/${D}`,
        answerDisplay: disp,
        worked: `Multiply by $\\sqrt{${a}} - \\sqrt{${b}}$, using $(a + b)(a - b) = a^2 - b^2$: denominator $${a} - ${b} = ${D0}$, so $${disp.slice(1, -1)}$`,
    };
}

// ---- Stage 5 wrappers for existing generators ---------------
// Each public function delegates S5-only ops to the Stage 5 helper,
// falling back to the original Stage 4 core for S4 ops.
function genAlgebra(rng, diff, allowedOps, opts = {}) {
    // Dedicated sub-ops, each with its own generator.
    const DEDICATED = {
        'like-terms':        () => _genLikeTerms(rng, diff),
        'expand-simplify':   () => _genExpandSimplify(rng, diff),
        'factorise-hcf':     () => _genFactoriseHCF(rng, diff),
        'factorise-bracket': () => _genFactoriseBracket(rng, diff),
        'word-expression':   () => _genWordExpression(rng, diff),
        'special-products':  () => _genSpecialProducts(rng, diff),
        'surds-rationalise': () => _genSurdsRationalise(rng, diff),
    };
    // Existing Stage 5 quadratic/index/surd ops routed through _genAlgebraOp.
    const S5_KEYS = ['expand', 'factorise', 'factorise-nonmonic', 'factorise-grouping', 'alg-fractions', 'quadratic-solve', 'indices-laws', 'simultaneous', 'surds-simplify', 'surds-operate'];

    // allowedOps is always the explicit list of stage-permitted keys. Build a
    // pool of generator thunks for everything the teacher has enabled, then pick
    // one (retrying a few times if a generator declines a degenerate case).
    const pool = [];
    for (const k of allowedOps) {
        if (DEDICATED[k]) pool.push(DEDICATED[k]);
        else if (S5_KEYS.includes(k)) pool.push(() => _genAlgebraOp(rng, diff, k));
    }
    const coreKeys = allowedOps.filter(k => k === 'solve' || k === 'substitution');
    if (coreKeys.length) pool.push(() => _genAlgebraCore(rng, diff, coreKeys));

    if (pool.length === 0) return _genAlgebraCore(rng, diff, allowedOps);
    for (let attempt = 0; attempt < 6; attempt++) {
        const q = rc(rng, pool)();
        if (q) return q;
    }
    return null;
}

// "Area" topic: same engine as Geometry, but its circle option is area-only (circumference belongs to Length).
function genArea(rng, diff, allowedOps, opts = {}) {
    return genGeometry(rng, diff, allowedOps, { ...opts, circleOnly: 'area' });
}

function genStatistics(rng, diff, allowedOps, opts = {}, _depth = 0) {
    const S5_KEYS = ['five-number-summary', 'std-dev', 'box-plot', 'bivariate', 'scatter'];
    const s5Active = S5_KEYS.filter(k => allowedOps && allowedOps.includes(k));
    const s4Active = ['mean-median', 'mode-range', 'iqr'].filter(k => !allowedOps || allowedOps.includes(k));
    if (s5Active.length > 0 && (!s4Active.length || rng() < 0.5)) {
        return _genStatisticsS5Op(rng, diff, rc(rng, s5Active));
    }
    return _genStatisticsCore(rng, diff, allowedOps, _depth, opts);
}

function genGeometry(rng, diff, allowedOps, opts = {}, _depth = 0) {
    // surface-area is Stage 4+5; composite-volume and similar-triangles are Stage 5 only
    const S5_ONLY = ['composite-volume', 'similar-triangles'];
    const EXTENDED = ['surface-area'];  // available to all stages via _genGeometryS5Op
    const s5Active  = S5_ONLY.filter(k => allowedOps && allowedOps.includes(k));
    const extActive = EXTENDED.filter(k => allowedOps && allowedOps.includes(k));
    const s4Active  = ['area-perimeter', 'pythagoras', 'angles', 'circles'].filter(k => !allowedOps || allowedOps.includes(k));
    const extPool   = [...s5Active, ...extActive];
    if (extPool.length > 0 && (!s4Active.length || rng() < 0.4)) {
        return _genGeometryS5Op(rng, diff, rc(rng, extPool));
    }
    return _genGeometryCore(rng, diff, allowedOps, opts, _depth);
}

// ---- Loans & buy now pay later (MA5-FIN-C-01) ----
// Easy: four equal fortnightly instalments, with or without a fixed fee on each.
// Medium: flat-rate loans (I = Prn, total repaid, monthly repayment to the cent) and a
// cash-versus-plan comparison. Hard: a missed-payment late fee against credit-card simple
// interest, or the flat rate found from the repayments.
function _genLoansBnpl(rng, diff) {
    if (diff === 'Easy') {
        const P = 4 * ri(rng, 20, 100);                 // $80–$400: each instalment is whole dollars
        const inst = P / 4;
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `A $\\$${P}$ purchase is paid for with buy now pay later in $4$ equal fortnightly instalments. Find the amount of each instalment.`,
                `Buy now pay later splits a $\\$${P}$ purchase into $4$ equal fortnightly instalments. What is each instalment?`,
                `An item costing $\\$${P}$ is paid off in $4$ equal fortnightly instalments. Calculate the size of each instalment.`,
            ]),
                answer: String(inst), answerDisplay: `$${money(inst)}`,
                worked: `$\\$${P} \\div 4 = \\$${money(inst)}$ per instalment` };
        }
        const fee = ri(rng, 2, 10), total = P + 4 * fee;
        return { clue: rc(rng, [
            `A $\\$${P}$ purchase is paid with buy now pay later in $4$ equal fortnightly instalments. Each instalment includes a fixed fee of $\\$${fee}$. Find the total amount paid.`,
            `Buy now pay later costs $\\$${P}$ for an item, paid in $4$ instalments, each with a $\\$${fee}$ fee. What is the total amount paid?`,
            `An item priced at $\\$${P}$ is bought in $4$ fortnightly instalments, each with a fixed fee of $\\$${fee}$ added. Calculate the total paid.`,
        ]),
            answer: String(total), answerDisplay: `$${money(total)}`,
            worked: `Fees $= 4 \\times \\$${fee} = \\$${4 * fee}$, so the total is $\\$${P} + \\$${4 * fee} = \\$${money(total)}$` };
    }
    if (diff === 'Medium') {
        const kind = rng();
        if (kind < 0.75) {
            // flat-rate loan: P is a multiple of $100, so the interest is whole dollars
            const P = 100 * ri(rng, 5, 60), r = ri(rng, 4, 12), t = rc(rng, [1, 2, 3, 4, 5]);
            const I = P * r * t / 100, total = P + I, n = 12 * t;
            const sub = rng();
            if (sub < 0.25) {
                return { clue: rc(rng, [
                    `A $\\$${P}$ loan is charged flat-rate interest of $${r}\\%$ per annum for $${t}$ year${t === 1 ? '' : 's'}. Find the total interest paid.`,
                    `Find the total interest on a $\\$${P}$ flat-rate loan at $${r}\\%$ per annum over $${t}$ year${t === 1 ? '' : 's'}.`,
                    `A flat-rate loan of $\\$${P}$ runs for $${t}$ year${t === 1 ? '' : 's'} at $${r}\\%$ per annum. How much interest is charged?`,
                ]),
                    answer: String(I), answerDisplay: `$${money(I)}`,
                    worked: `$I = Prn = ${P} \\times ${r}\\% \\times ${t} = \\$${money(I)}$` };
            }
            if (sub < 0.5) {
                return { clue: rc(rng, [
                    `A $\\$${P}$ loan at a flat rate of $${r}\\%$ per annum runs for $${t}$ year${t === 1 ? '' : 's'}. Find the total amount repaid.`,
                    `Find the total repaid on a $\\$${P}$ flat-rate loan at $${r}\\%$ per annum over $${t}$ year${t === 1 ? '' : 's'}.`,
                ]),
                    answer: String(total), answerDisplay: `$${money(total)}`,
                    worked: `$I = ${P} \\times ${r}\\% \\times ${t} = \\$${money(I)}$, so the total repaid is $\\$${P} + \\$${money(I)} = \\$${money(total)}$` };
            }
            if (sub < 0.75) {
                const monthly = Math.round(total * 100 / n) / 100;
                return { clue: rc(rng, [
                    `A $\\$${P}$ flat-rate loan at $${r}\\%$ per annum is repaid in $${n}$ equal monthly repayments. Find each repayment, rounded to the nearest cent.`,
                    `Find the monthly repayment on a $\\$${P}$ loan charged $${r}\\%$ flat per annum over $${t}$ year${t === 1 ? '' : 's'}. Round to the nearest cent.`,
                ]),
                    answer: String(monthly), answerDisplay: `$${money(monthly)}`,
                    worked: `Total repaid $= \\$${money(total)}$, so $\\$${money(total)} \\div ${n} = \\$${fixedHU((total / n), 4)}$, rounded to $\\$${money(monthly)}$` };
            }
        }
        // cash price against a payment plan with a deposit, monthly payments and a fee
        const C = 10 * ri(rng, 30, 200), D = 10 * ri(rng, 3, 15);
        const M = Math.ceil((C - D) / 12) + ri(rng, 10, 30), F = rc(rng, [50, 75, 99, 120, 150]);
        const planTotal = D + 12 * M + F, extra = planTotal - C;
        return { clue: rc(rng, [
            `A television costs $\\$${C}$ cash. A payment plan asks for a deposit of $\\$${D}$, then $12$ monthly payments of $\\$${M}$, plus a one-off plan fee of $\\$${F}$. How much more does the plan cost than paying cash?`,
            `Paying cash for an item costs $\\$${C}$. Instead, a plan requires a $\\$${D}$ deposit, $12$ monthly payments of $\\$${M}$ and a $\\$${F}$ fee. Find how much extra the plan costs.`,
        ]),
            answer: String(extra), answerDisplay: `$${money(extra)}`,
            worked: `Plan total $= ${D} + 12 \\times ${M} + ${F} = \\$${planTotal}$, and $${planTotal} - ${C} = \\$${money(extra)}$ more` };
    }
    // Hard
    if (rng() < 0.5) {
        // BNPL with one late fee, against a credit card at simple interest. Price is a multiple of
        // $200 and the rate a multiple of 6%, so the card interest is whole dollars.
        const j = ri(rng, 1, 10), P = 200 * j, r = rc(rng, [12, 18, 24]), m = rc(rng, [3, 6]);
        const I = j * r * m / 6, L = I + ri(rng, 5, 30);
        return { clue: rc(rng, [
            `An item priced at $\\$${P}$ is bought with buy now pay later in $4$ equal instalments. One instalment is paid late, so a late fee of $\\$${L}$ is charged. The alternative is a credit card charging $${r}\\%$ simple interest per annum on the price for $${m}$ months. How much more does the buy now pay later option cost than the credit card (beyond the price)?`,
            `Buy now pay later on a $\\$${P}$ item includes a $\\$${L}$ late fee for one missed instalment. A credit card at $${r}\\%$ simple interest per annum for $${m}$ months would charge interest on the $\\$${P}$ price. Find how much more the buy now pay later option costs.`,
        ]),
            answer: String(L - I), answerDisplay: `$${money(L - I)}`,
            worked: `Card interest $= \\$${P} \\times ${r}\\% \\times \\frac{${m}}{12} = \\$${I}$, and the late fee is $\\$${L}$, so the difference is $\\$${L} - \\$${I} = \\$${money(L - I)}$` };
    }
    // flat rate from repayments: P = 1200qt, so the monthly repayment is q(100 + tr) (whole dollars)
    const q = ri(rng, 1, 5), t = rc(rng, [1, 2]), r = ri(rng, 3, 15);
    const P = 1200 * q * t, n = 12 * t, M = q * (100 + t * r);
    return { clue: rc(rng, [
        `A flat-rate loan of $\\$${P}$ is repaid over ${t === 1 ? '1 year' : '2 years'} in $${n}$ equal monthly repayments of $\\$${M}$. Find the flat interest rate per annum.`,
        `A $\\$${P}$ loan is repaid in $${n}$ equal monthly repayments of $\\$${M}$ over ${t === 1 ? '1 year' : '2 years'}. Find the flat rate of interest per annum.`,
        `Each monthly repayment on a flat-rate loan of $\\$${P}$ is $\\$${M}$, with $${n}$ repayments in total. What is the flat interest rate per annum?`,
    ]),
        answer: String(r), answerDisplay: `$${r}\\%$`,
        worked: `Total repaid $= ${n} \\times \\$${M} = \\$${M * n}$, so $I = \\$${M * n - P}$ and $r = \\dfrac{${M * n - P} \\times 100}{${P} \\times ${t}} = ${r}\\%$` };
}

function genFinancial(rng, diff, allowedOps, opts = {}, _depth = 0) {
    const S5_KEYS = ['depreciation', 'compound-period', 'wages', 'commission', 'term-payments', 'simple-vs-compound', 'loans-bnpl'];
    const s5Active = S5_KEYS.filter(k => allowedOps && allowedOps.includes(k));
    const s4Active = ['simple-interest', 'compound-interest', 'markup-profit', 'gst'].filter(k => !allowedOps || allowedOps.includes(k));
    if (s5Active.length > 0 && (!s4Active.length || rng() < 0.5)) {
        return _genFinancialS5Op(rng, diff, rc(rng, s5Active));
    }
    return _genFinancialCore(rng, diff, allowedOps, opts, _depth);
}

// ============================================================
// MEASUREMENT & SPACE focus areas added to mirror the NESA
// structure. Area, Surface Area and Pythagoras' Theorem reuse the
// existing geometry engine via the dispatch table (each gets a
// sub-op subset in SUB_OPS); the generators below cover Length,
// Volume, Time, the Properties wrapper and the data-viz starter.
// ============================================================

// ---- Length: perimeter, circumference, unit conversion ----
function genLength(rng, diff, allowedOps) {
    const OPS = ['perimeter', 'circumference', 'unit-convert'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'perimeter') {
        if (diff === 'Easy') {
            let w = ri(rng, 2, 15), h = ri(rng, 2, 15);
            if (h > w) [w, h] = [h, w];   // length (w here) is never shorter than width (h)
            const rectClue = rc(rng, [
                `Find the perimeter of a rectangle $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide.`,
                `Calculate the perimeter of a rectangle $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide.`,
                `What is the perimeter of a rectangle with length $${w}\\text{ cm}$ and width $${h}\\text{ cm}$?`,
                `A rectangle has a length of $${w}\\text{ cm}$ and a width of $${h}\\text{ cm}$. Determine its perimeter.`,
                `A rectangular table is $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide. Find the perimeter of its top.`,
                `A rectangular sign is $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide. Find its perimeter.`,
                `Find the distance around a rectangular picture frame that is $${w}\\text{ cm}$ long and $${h}\\text{ cm}$ wide.`,
            ]);
            return { clue: rectClue,
                answer: String(2 * (w + h)), answerDisplay: `$${2 * (w + h)}\\text{ cm}$`,
                worked: `$P = 2(${w} + ${h}) = ${2 * (w + h)}\\text{ cm}$`,
                diagram: { type: 'rectangle', l: w, w: h, missing: 'perimeter' } };
        }
        if (diff === 'Medium') {
            const r = rng();
            if (r < 0.4) {
                const s = ri(rng, 3, 12), n = rc(rng, [3, 5, 6, 8]);
                const shape = { 3: 'triangle', 5: 'pentagon', 6: 'hexagon', 8: 'octagon' }[n];
                return { clue: `A regular ${shape} has sides of $${s}\\text{ cm}$. Find its perimeter.`,
                    answer: String(n * s), answerDisplay: `$${n * s}\\text{ cm}$`,
                    worked: `$P = ${n} \\times ${s} = ${n * s}\\text{ cm}$` };
            }
            if (r < 0.7) {
                const a = ri(rng, 4, 14), b = ri(rng, 3, 12);
                return { clue: `A parallelogram has side lengths $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Find its perimeter.`,
                    answer: String(2 * (a + b)), answerDisplay: `$${2 * (a + b)}\\text{ cm}$`,
                    worked: `$P = 2(${a} + ${b}) = ${2 * (a + b)}\\text{ cm}$` };
            }
            const a = ri(rng, 4, 12), b = ri(rng, 4, 12), c = ri(rng, 4, 12);
            return { clue: `A triangle has sides $${a}\\text{ cm}$, $${b}\\text{ cm}$ and $${c}\\text{ cm}$. Find its perimeter.`,
                answer: String(a + b + c), answerDisplay: `$${a + b + c}\\text{ cm}$`,
                worked: `$P = ${a} + ${b} + ${c} = ${a + b + c}\\text{ cm}$` };
        }
        // Hard
        const r = rng();
        if (r < 0.4) {
            // composite L-shape: six side lengths sum to the perimeter (= 2(W+H))
            const W = ri(rng, 8, 16), H = ri(rng, 6, 14), w = ri(rng, 2, W - 3), h = ri(rng, 2, H - 3);
            const sides = [W, h, w, H - h, W - w, H];
            const P = sides.reduce((x, y) => x + y, 0);
            const lClue = rc(rng, [
                `An L-shaped garden has sides of length $${sides.join(', ')}\\text{ m}$. Find its perimeter.`,
                `The L-shaped plot has sides of length $${sides.join(', ')}\\text{ m}$. Calculate its perimeter.`,
                `Find the perimeter of an L-shaped garden with sides of length $${sides.join(', ')}\\text{ m}$.`,
            ]);
            return { clue: lClue,
                answer: String(P), answerDisplay: `$${P}\\text{ m}$`,
                worked: `$P = ${sides.join(' + ')} = ${P}\\text{ m}$` };
        }
        if (r < 0.7) {
            // perimeter given area and one side
            const l = ri(rng, 4, 15), w = ri(rng, 3, 12), A = l * w;
            const areaClue = rc(rng, [
                `A rectangle has area $${A}\\text{ cm}^2$ and width $${w}\\text{ cm}$. Find its perimeter.`,
                `The area of a rectangle is $${A}\\text{ cm}^2$ and its width is $${w}\\text{ cm}$. Calculate its perimeter.`,
                `A rectangle with area $${A}\\text{ cm}^2$ has a width of $${w}\\text{ cm}$. Find the perimeter of the rectangle.`,
            ]);
            return { clue: areaClue,
                answer: String(2 * (l + w)), answerDisplay: `$${2 * (l + w)}\\text{ cm}$`,
                worked: `$l = ${A} \\div ${w} = ${l}$, so $P = 2(${l} + ${w}) = ${2 * (l + w)}\\text{ cm}$` };
        }
        // missing side from a known perimeter
        const w = ri(rng, 5, 20), h = ri(rng, 4, 15), P = 2 * (w + h);
        const lenClue = rc(rng, [
            `A rectangle has perimeter $${P}\\text{ cm}$ and width $${h}\\text{ cm}$. Find its length.`,
            `Find the length of a rectangle with perimeter $${P}\\text{ cm}$ and width $${h}\\text{ cm}$.`,
            `A rectangle has a perimeter of $${P}\\text{ cm}$. Its width is $${h}\\text{ cm}$. What is its length?`,
        ]);
        return { clue: lenClue,
            answer: String(w), answerDisplay: `$${w}\\text{ cm}$`,
            worked: `$l = \\frac{${P}}{2} - ${h} = ${P / 2} - ${h} = ${w}\\text{ cm}$` };
    }

    if (op === 'circumference') {
        const r = ri(rng, 2, diff === 'Easy' ? 9 : 20), d = 2 * r;
        if (diff === 'Hard') {
            if (rng() < 0.5) {
                const radiusClue = rc(rng, [
                    `A circle has circumference $${d}\\pi\\text{ cm}$. Find its radius.`,
                    `A circle has circumference $${d}\\pi\\text{ cm}$. Calculate its radius.`,
                    `A circle has circumference $${d}\\pi\\text{ cm}$. Determine the radius.`,
                    `A circle has circumference $${d}\\pi\\text{ cm}$. What is its radius?`,
                ]);
                return { clue: radiusClue,
                    answer: String(r), answerDisplay: `$${r}\\text{ cm}$`,
                    worked: `$r = \\frac{C}{2\\pi} = \\frac{${d}\\pi}{2\\pi} = ${r}\\text{ cm}$` };
            }
            // arc length of a semicircle = πr (leave in terms of π)
            const arcClue = rc(rng, [
                `Find the arc length (curved edge) of a semicircle with radius $${r}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                `Calculate the arc length of a semicircle with radius $${r}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                `Determine the arc length of a semicircle of radius $${r}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                `What is the arc length (curved edge) of a semicircle with radius $${r}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            ]);
            return { clue: arcClue,
                answer: `${r}π`, answerDisplay: `$${r}\\pi\\text{ cm}$`,
                worked: `Arc $= \\tfrac{1}{2}\\times 2\\pi r = \\pi r = ${r}\\pi\\text{ cm}$` };
        }
        if (diff === 'Medium' && rng() < 0.45) {
            // numeric answer using π ≈ 3.14, rounded to 1 dp
            const Cnum = Math.round(3.14 * d * 10) / 10;
            const numClue = rc(rng, [
                `Find the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `Calculate the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding your answer to 1 decimal place.`,
                `Determine the circumference of a circle with diameter $${d}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `What is the circumference of a circle with diameter $${d}\\text{ cm}$? Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
            ]);
            return { clue: numClue,
                answer: String(Cnum), answerDisplay: `$${Cnum}\\text{ cm}$`,
                worked: `$C = \\pi d \\approx 3.14 \\times ${d} = ${Cnum}\\text{ cm}$` };
        }
        const useD = rng() < 0.5;
        const what = useD ? `diameter $${d}` : `radius $${r}`;
        const exactClue = rc(rng, [
            `Find the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Calculate the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Determine the circumference of a circle with ${what}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `What is the circumference of a circle with ${what}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
        ]);
        return { clue: exactClue,
            answer: `${d}π`, answerDisplay: `$${d}\\pi\\text{ cm}$`,
            worked: `$C = \\pi d = ${d}\\pi\\text{ cm}$` };
    }

    // unit-convert — Easy: whole-number single-step; Medium: decimals, worded
    // contexts and mixed units; Hard: area-unit conversions.
    return _genLengthConvert(rng, diff);
}

// Thousands grouping for long numerals in a clue (thin space in maths mode).
function _grp(n) {
    const str = String(n);
    if (str.includes('.') || Math.abs(n) < 10000) return str;
    return str.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
}
const _LEN_NAMES = { mm: 'millimetres', cm: 'centimetres', m: 'metres', km: 'kilometres' };
const _LEN_UNITS = [['cm', 'mm', 10], ['m', 'cm', 100], ['km', 'm', 1000], ['m', 'mm', 1000]];
const _clean = (x) => Number(Math.round(x * 1e6) / 1e6);

function _genLengthConvert(rng, diff) {
    if (diff === 'Hard') {
        // Area units: 1 m² = 10 000 cm², 1 cm² = 100 mm², 1 km² = 1 000 000 m²,
        // 1 ha = 10 000 m², 1 km² = 100 ha
        const AREA = [
            [10000, '\\text{m}^2', '\\text{cm}^2', '1\\text{ m}^2 = 10\\,000\\text{ cm}^2'],
            [100, '\\text{cm}^2', '\\text{mm}^2', '1\\text{ cm}^2 = 100\\text{ mm}^2'],
            [1000000, '\\text{km}^2', '\\text{m}^2', '1\\text{ km}^2 = 1\\,000\\,000\\text{ m}^2'],
            [10000, '\\text{ha}', '\\text{m}^2', '1\\text{ ha} = 10\\,000\\text{ m}^2'],
            [100, '\\text{km}^2', '\\text{ha}', '1\\text{ km}^2 = 100\\text{ ha}'],
        ];
        const [factor, bigU, smallU, rule] = rc(rng, AREA);
        if (rng() < 0.5) {
            const val = rng() < 0.5 ? ri(rng, 2, 9) : ri(rng, 11, 99) / 10;
            const out = _clean(val * factor);
            return { clue: `Convert $${val}\\ ${bigU}$ to $${smallU}$.`,
                answer: String(out), answerDisplay: `$${_grp(out)}\\ ${smallU}$`,
                worked: `$${rule}$, so $${val} \\times ${_grp(factor)} = ${_grp(out)}\\ ${smallU}$` };
        }
        const m = rng() < 0.5 ? ri(rng, 2, 9) : ri(rng, 11, 99) / 10;
        const val = _clean(m * factor);
        return { clue: `Convert $${_grp(val)}\\ ${smallU}$ to $${bigU}$.`,
            answer: String(m), answerDisplay: `$${m}\\ ${bigU}$`,
            worked: `$${rule}$, so $${_grp(val)} \\div ${_grp(factor)} = ${m}\\ ${bigU}$` };
    }
    if (diff === 'Medium') {
        const r = rng();
        if (r < 0.25) {
            // mixed-unit conversion, e.g. "3 m 25 cm → cm"
            const mixed = [['m', 'cm', 100], ['km', 'm', 1000], ['cm', 'mm', 10]];
            const [big, small, factor] = rc(rng, mixed);
            const a = ri(rng, 1, 9), b = ri(rng, 1, factor - 1);
            const tot = a * factor + b;
            return { clue: `Convert $${a}\\text{ ${big}}\\ ${b}\\text{ ${small}}$ to ${small}.`,
                answer: String(tot), answerDisplay: `$${tot}\\text{ ${small}}$`,
                worked: `$${a} \\times ${factor} + ${b} = ${tot}\\text{ ${small}}$` };
        }
        const [big, small, factor] = rc(rng, _LEN_UNITS);
        const down = rng() < 0.5;                       // big → small, else small → big
        const from = down ? big : small, to = down ? small : big;
        let val, out;
        if (down) { val = ri(rng, 11, 99) / 10; out = _clean(val * factor); }
        else { const n = ri(rng, 11, 99); val = _clean(n * factor / 10); out = n / 10; }
        const worked = down ? `$${val} \\times ${factor} = ${out}\\text{ ${to}}$` : `$${val} \\div ${factor} = ${out}\\text{ ${to}}$`;
        if (r < 0.6) {
            return { clue: `Convert $${val}\\text{ ${from}}$ to ${to}.`,
                answer: String(out), answerDisplay: `$${out}\\text{ ${to}}$`, worked };
        }
        const scale = big + small;                       // choose a context that suits the unit size
        const thing = rc(rng, scale === 'kmm' ? ['A cycling path is', 'A river walk is', 'A hiking trail is']
            : scale === 'mcm' ? ['A piece of timber is', 'A ribbon is', 'A garden path is']
            : scale === 'cmmm' ? ['A pencil is', 'A leaf is', 'A screw is']
            : ['A metal rod is', 'A strip of tape is', 'A skirting board is']);
        return { clue: `${thing} $${val}\\text{ ${from}}$ long. Convert this length to ${_LEN_NAMES[to]}.`,
            answer: String(out), answerDisplay: `$${out}\\text{ ${to}}$`, worked };
    }
    // Easy: whole-number, single-step conversions
    const [big, small, factor] = rc(rng, _LEN_UNITS.slice(0, 3));
    if (rng() < 0.5) {
        const val = ri(rng, 2, 9);
        return { clue: `Convert $${val}\\text{ ${big}}$ to ${small}.`,
            answer: String(val * factor), answerDisplay: `$${val * factor}\\text{ ${small}}$`,
            worked: `$${val} \\times ${factor} = ${val * factor}\\text{ ${small}}$` };
    }
    const m = ri(rng, 1, 9), val = m * factor;
    return { clue: `Convert $${val}\\text{ ${small}}$ to ${big}.`,
        answer: String(m), answerDisplay: `$${m}\\text{ ${big}}$`,
        worked: `$${val} \\div ${factor} = ${m}\\text{ ${big}}$` };
}

// ---- Volume: prisms, cylinders & capacity (S4); pyramids & spheres (S5) ----
// ---- Composite solids with a part removed (MA5-VOL-C-01): right prisms and cylinders only ----
// Easy: a rectangular hole through a cuboid (whole numbers). Medium: a cylindrical hole in a
// cuboid, in terms of π or to 1 d.p. Hard: find the missing hole dimension from the remaining volume.
const _aBefore = n => ([8, 11, 18].includes(n) || String(n).startsWith('8') ? 'an' : 'a');   // "an 8 cm", "an 11 cm"
// Composite solids with a part removed. Every clue names its three dimensions
// (length, width, height) so the hole's orientation is never ambiguous; the hole
// is always a length × width rectangle that fits the base with walls left.
const _removedDims = (L, W, H) =>
    `length $${L}\\text{ cm}$, width $${W}\\text{ cm}$ and height $${H}\\text{ cm}$`;

function _genCompositeRemoved(rng, diff) {
    if (diff === 'Easy') {
        const L = ri(rng, 6, 12), W = ri(rng, 4, 9), H = ri(rng, 2, 8);
        const l = ri(rng, 1, L - 2), w = ri(rng, 1, W - 2);
        const outer = L * W * H, hole = l * w * H, V = outer - hole;
        const DIMS = _removedDims(L, W, H);
        return { clue: rc(rng, [
            `A solid cuboid has ${DIMS}. A rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is cut right through it, along the height. Find the volume of the remaining solid.`,
            `A block has ${DIMS}. A rectangular channel of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is cut through its full height. What volume remains?`,
            `From a cuboid with ${DIMS}, a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is removed through the full height. Calculate the remaining volume.`,
            `A cuboid with ${DIMS} has a rectangular prism of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ taken out, running its full height. Work out the volume of the solid that remains.`,
            `Find the volume left after a rectangular hole of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ is drilled through a solid with ${DIMS}, running along its height.`,
            `A solid with ${DIMS} has a rectangular section of length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$ removed right through it, parallel to its height. Calculate the volume that is left.`,
        ]),
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = ${L} \\times ${W} \\times ${H} - ${l} \\times ${w} \\times ${H} = ${outer} - ${hole} = ${V}\\text{ cm}^3$` };
    }
    if (diff === 'Medium') {
        const L = ri(rng, 8, 14), W = ri(rng, 6, 12), H = ri(rng, 3, 9);
        // the circular hole must fit the base (diameter 2r within the shorter side, with walls left)
        const r = ri(rng, 1, Math.min(4, Math.floor((Math.min(L, W) - 2) / 2)));
        const Vc = L * W * H, k = r * r * H;
        const clueStem = `A solid cuboid has ${_removedDims(L, W, H)}. A cylindrical hole of radius $${r}\\text{ cm}$ is drilled right through it, along the height`;
        if (rng() < 0.5) {
            return { clue: rc(rng, [
                `${clueStem}. Find the volume of the remaining solid in terms of $\\pi$.`,
                `${clueStem}. Give the remaining volume exactly, in terms of $\\pi$.`,
                `${clueStem}. Express the remaining volume in terms of $\\pi$.`,
                `${clueStem}. Leave your answer in terms of $\\pi$.`,
            ]),
                answer: `${Vc} - ${k}π`, answerDisplay: `$${Vc} - ${k}\\pi\\text{ cm}^3$`,
                worked: `$V = ${Vc} - \\pi(${r})^2(${H}) = ${Vc} - ${k}\\pi\\text{ cm}^3$` };
        }
        const v = Vc - k * Math.PI;
        return { clue: rc(rng, [
            `${clueStem}. Find the volume of the remaining solid, giving your answer to 1 decimal place.`,
            `${clueStem}. Calculate the remaining volume correct to 1 d.p.`,
            `${clueStem}. Give the remaining volume to 1 decimal place.`,
            `${clueStem}. Find the remaining volume, rounded to 1 d.p.`,
        ]),
            answer: fixedHU(v, 1), answerDisplay: `$${fixedHU(v, 1)}\\text{ cm}^3$`,
            worked: `$V = ${Vc} - \\pi(${r})^2(${H}) = ${Vc} - ${k}\\pi = ${fixedHU(v, 1)}\\text{ cm}^3$ (1 d.p.)` };
    }
    // Hard: the missing dimension, from the remaining volume
    const L = ri(rng, 8, 14), W = ri(rng, 6, 12), H = ri(rng, 2, 8);
    if (rng() < 0.5) {
        const l = ri(rng, 1, L - 2), w = ri(rng, 1, W - 2), R = H * (L * W - l * w);
        const DIMS = _removedDims(L, W, H);
        return { clue: rc(rng, [
            `A solid cuboid has ${DIMS}. A rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$ is cut right through it, along the height. The remaining volume is $${R}\\text{ cm}^3$. Find $w$.`,
            `A cuboid with ${DIMS} has a rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$ cut through its full height. The volume that remains is $${R}\\text{ cm}^3$. Calculate $w$.`,
            `A block with ${DIMS} is bored through its height with a rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$, leaving a volume of $${R}\\text{ cm}^3$. Find $w$.`,
            `Find $w$ when a rectangular hole of length $${l}\\text{ cm}$ and width $w\\text{ cm}$ is cut through a solid with ${DIMS}, running along its height, and the volume left is $${R}\\text{ cm}^3$.`,
        ]),
            answer: String(w), answerDisplay: `$w = ${w}\\text{ cm}$`,
            worked: `$${R} = ${H}(${L * W} - ${l}w)$, so $${l}w = ${L * W - R / H}$ and $w = ${w}\\text{ cm}$` };
    }
    // the hole's diameter must fit the shorter base side, with walls left (as in Medium)
    const r = ri(rng, 1, Math.min(4, Math.floor((Math.min(L, W) - 2) / 2))), k = r * r * H, Vc = L * W * H;
    const DIMS = _removedDims(L, W, H);
    return { clue: rc(rng, [
        `A solid cuboid has ${DIMS}. A cylindrical hole of height $${H}\\text{ cm}$ is drilled right through it, and the remaining volume is $${Vc} - ${k}\\pi\\text{ cm}^3$. Find the radius of the hole.`,
        `A solid with ${DIMS} has a cylindrical hole drilled along its height. The volume left, exactly, is $${Vc} - ${k}\\pi\\text{ cm}^3$. Find the radius of the hole.`,
        `A cuboid with ${DIMS} has a cylindrical hole of height $${H}\\text{ cm}$ drilled through it. Its remaining volume is $${Vc} - ${k}\\pi\\text{ cm}^3$. Calculate the radius of the hole.`,
        `Find the radius of a cylindrical hole drilled through a cuboid with ${DIMS}, along its height, if the volume remaining is $${Vc} - ${k}\\pi\\text{ cm}^3$.`,
    ]),
        answer: String(r), answerDisplay: `$r = ${r}\\text{ cm}$`,
        worked: `$${k} = r^2 \\times ${H}$, so $r^2 = ${r * r}$ and $r = ${r}\\text{ cm}$` };
}

function genVolume(rng, diff, allowedOps) {
    const OPS = ['prism', 'cylinder', 'capacity', 'pyramid', 'cone', 'sphere', 'composite-removed'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'composite-removed') return _genCompositeRemoved(rng, diff);
    const solid = (kind, dims, find, extra) => ({ type: 'solid', kind, dims, find, ...extra });

    // cone: V = ⅓πr²h (r²h divisible by 3 → integer coefficient of π). Easy: radius + height in terms of π;
    // Medium: diameter given, or a numeric answer with π ≈ 3.14; Hard: find the height from the volume,
    // or the slant height by Pythagoras.
    if (op === 'cone') {
        const nicePair = (rLo, rHi, hLo, hHi) => { const r = ri(rng, rLo, rHi); let h = ri(rng, hLo, hHi); while ((r * r * h) % 3 !== 0) h += 1; return [r, h]; };
        if (diff === 'Hard') {
            if (rng() < 0.5) {
                const [r, h] = nicePair(3, 9, 3, 12), coeff = r * r * h / 3;
                const coneHClue = rc(rng, [
                    `A cone has volume $${coeff}\\pi\\text{ cm}^3$ and base radius $${r}\\text{ cm}$. Find its perpendicular height.`,
                    `A cone has volume $${coeff}\\pi\\text{ cm}^3$ and base radius $${r}\\text{ cm}$. Calculate its perpendicular height.`,
                    `The volume of a cone is $${coeff}\\pi\\text{ cm}^3$ and its base radius is $${r}\\text{ cm}$. Find the perpendicular height.`,
                ]);
                return { clue: coneHClue,
                    answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                    worked: `$${coeff}\\pi = \\tfrac{1}{3}\\pi (${r})^2 h \\Rightarrow h = \\dfrac{3 \\times ${coeff}}{${r * r}} = ${h}\\text{ cm}$`,
                    diagram: solid('cone', { r, h }, 'h', { given: `V = ${coeff}π cm³` }) };
            }
            const [r, h, l] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
            const coneSClue = rc(rng, [
                `A cone has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its *slant height*.`,
                `Calculate the *slant height* of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$.`,
                `A cone has a base radius of $${r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find its *slant height*.`,
            ]);
            return { clue: coneSClue,
                answer: String(l), answerDisplay: `$${l}\\text{ cm}$`,
                worked: `$l = \\sqrt{r^2 + h^2} = \\sqrt{${r}^2 + ${h}^2} = \\sqrt{${r * r + h * h}} = ${l}\\text{ cm}$` };
        }
        if (diff === 'Medium') {
            const [r, h] = nicePair(2, 7, 3, 12), coeff = r * r * h / 3;
            if (rng() < 0.5) {
                const coneDClue = rc(rng, [
                    `A cone has a base diameter of $${2 * r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find its volume, leaving your answer in terms of $\\pi$.`,
                    `Find the volume of a cone with a base diameter of $${2 * r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
                    `A cone has base diameter $${2 * r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Calculate its volume in terms of $\\pi$.`,
                ]);
                return { clue: coneDClue,
                    answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ cm}^3$`,
                    worked: `$r = ${2 * r} \\div 2 = ${r}$; $V = \\tfrac{1}{3}\\pi (${r})^2(${h}) = ${coeff}\\pi\\text{ cm}^3$` };
            }
            const num = Math.round(3.14 * coeff * 10) / 10;
            const coneNClue = rc(rng, [
                `Find the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `Calculate the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding to 1 decimal place.`,
                `A cone has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$ and give the volume to 1 decimal place.`,
            ]);
            return { clue: coneNClue,
                answer: String(num), answerDisplay: `$${num}\\text{ cm}^3$`,
                worked: `$V = \\tfrac{1}{3}\\pi r^2 h \\approx \\tfrac{1}{3} \\times 3.14 \\times ${r * r} \\times ${h} = ${num}\\text{ cm}^3$`,
                diagram: solid('cone', { r, h }, 'V') };
        }
        const [r, h] = nicePair(2, 9, 2, 12), coeff = r * r * h / 3;
        const coneClue = rc(rng, [
            `Find the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Calculate the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Determine the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `A cone has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its volume, leaving your answer in terms of $\\pi$.`,
            `What is the volume of a cone with base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            `Find the volume of a cone with a base radius of $${r}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `A conical cup has base radius $${r}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Calculate its volume in terms of $\\pi$.`,
        ]);
        return { clue: coneClue,
            answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{3}\\pi r^2 h = \\tfrac{1}{3}\\pi (${r})^2(${h}) = ${coeff}\\pi\\text{ cm}^3$`,
            diagram: solid('cone', { r, h }, 'V') };
    }

    if (op === 'prism') {
        if (diff === 'Easy') {
            const l = ri(rng, 2, 10), w = ri(rng, 2, 10), h = ri(rng, 2, 10);
            const prismClue = rc(rng, [
                `Find the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `Calculate the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `Determine the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$.`,
                `What is the volume of a rectangular prism $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$?`,
                `A rectangular box measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Find its volume.`,
                `A rectangular box has dimensions $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. What is its volume?`,
                `What is the volume of a rectangular box measuring $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$?`,
            ]);
            return { clue: prismClue,
                answer: String(l * w * h), answerDisplay: `$${l * w * h}\\text{ cm}^3$`,
                worked: `$V = ${l} \\times ${w} \\times ${h} = ${l * w * h}\\text{ cm}^3$`,
                diagram: solid('prism', { l, w, h }, 'V') };
        }
        if (diff === 'Hard') {
            const r = rng();
            if (r < 0.45) {
                // composite "L-shaped" solid: two stacked rectangular prisms
                const l1 = ri(rng, 4, 10), w1 = ri(rng, 3, 8), h1 = ri(rng, 2, 6);
                const l2 = ri(rng, 2, l1 - 1), h2 = ri(rng, 2, 6);
                const V1 = l1 * w1 * h1, V2 = l2 * w1 * h2, V = V1 + V2;
                const lower = `$${l1}\\text{ cm} \\times ${w1}\\text{ cm} \\times ${h1}\\text{ cm}$`;
                const upper = `$${l2}\\text{ cm} \\times ${w1}\\text{ cm} \\times ${h2}\\text{ cm}$`;
                const compClue = rc(rng, [
                    `A solid is made of two rectangular blocks sharing a width of $${w1}\\text{ cm}$. The lower block is ${lower} and the upper block is ${upper}. Find the total volume.`,
                    `A solid is built from two rectangular blocks that share a width of $${w1}\\text{ cm}$. The lower block measures ${lower} and the upper block measures ${upper}. Calculate the total volume.`,
                    `A solid consists of two rectangular blocks with a common width of $${w1}\\text{ cm}$. The lower block is ${lower} and the upper block is ${upper}. Find the total volume of the solid.`,
                ]);
                return { clue: compClue,
                    answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
                    worked: `$V = ${V1} + ${V2} = ${V}\\text{ cm}^3$` };
            }
            // inverse: missing dimension given the volume of a rectangular prism
            const l = ri(rng, 2, 10), w = ri(rng, 2, 10), h = ri(rng, 2, 10), V = l * w * h;
            const invClue = rc(rng, [
                `A rectangular prism has volume $${V}\\text{ cm}^3$, length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$. Find its height.`,
                `A rectangular prism has volume $${V}\\text{ cm}^3$, length $${l}\\text{ cm}$ and width $${w}\\text{ cm}$. Calculate its height.`,
                `A rectangular prism has volume $${V}\\text{ cm}^3$. Its length is $${l}\\text{ cm}$ and its width is $${w}\\text{ cm}$. Find its height.`,
            ]);
            return { clue: invClue,
                answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                worked: `$h = ${V} \\div (${l} \\times ${w}) = ${V} \\div ${l * w} = ${h}\\text{ cm}$`,
                diagram: solid('prism', { l, w, h }, 'h', { given: `V = ${V} cm³` }) };
        }
        // Medium: triangular prism
        const b = ri(rng, 1, 6) * 2, ht = ri(rng, 2, 9), L = ri(rng, 3, 12);
        const V = (b * ht / 2) * L;
        const triClue = rc(rng, [
            `A triangular prism has a cross-section of base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and length $${L}\\text{ cm}$. Find its volume.`,
            `Find the volume of a triangular prism with a cross-section of base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and length $${L}\\text{ cm}$.`,
            `A triangular prism has base $${b}\\text{ cm}$, height $${ht}\\text{ cm}$ and length $${L}\\text{ cm}$. Calculate its volume.`,
            `Calculate the volume of a triangular prism whose triangular cross-section has base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and whose length is $${L}\\text{ cm}$.`,
            `A triangular prism has a cross-section with base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$. Its length is $${L}\\text{ cm}$. Calculate its volume.`,
            `Find the volume of a triangular prism: the triangular cross-section has base $${b}\\text{ cm}$ and height $${ht}\\text{ cm}$, and the length is $${L}\\text{ cm}$.`,
        ]);
        return { clue: triClue,
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{2} \\times ${b} \\times ${ht} \\times ${L} = ${V}\\text{ cm}^3$`,
            diagram: solid('tri-prism', { b, ht, L }, 'V') };
    }

    if (op === 'cylinder') {
        const r = ri(rng, 2, 9), h = ri(rng, 2, 12), V = r * r * h;
        if (diff === 'Hard' && rng() < 0.5) {
            // inverse: find the height given the volume in terms of π
            const cylInvClue = rc(rng, [
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$ and radius $${r}\\text{ cm}$. Find its height.`,
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$ and radius $${r}\\text{ cm}$. Calculate its height.`,
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$ and a radius of $${r}\\text{ cm}$. Find the height.`,
                `A cylinder has volume $${V}\\pi\\text{ cm}^3$. Its radius is $${r}\\text{ cm}$. How tall is the cylinder?`,
            ]);
            return { clue: cylInvClue,
                answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                worked: `$h = \\dfrac{${V}\\pi}{\\pi \\times ${r}^2} = \\dfrac{${V}}{${r * r}} = ${h}\\text{ cm}$`,
                diagram: solid('cylinder', { r, h }, 'h', { given: `V = ${V}π cm³` }) };
        }
        if (diff === 'Hard') {
            // Multi-step: the diameter is halved, the height is in metres, and the answer is in litres.
            // No diagram: a printed formula would give the method away (Medium gives the diameter too).
            const d = 2 * r, hM = rc(rng, [0.5, 0.8, 1.2, 1.5, 2.5]), hCm = Math.round(hM * 100);
            const Vcm = Math.round(3.14 * r * r * hCm * 100) / 100;
            const litres = Math.round(Vcm / 10) / 100;
            const cylLitresClue = rc(rng, [
                `A cylindrical tank has a diameter of $${d}$ cm and a height of $${hM}$ m. Find its capacity in litres, using $\\pi \\approx 3.14$. Give your answer correct to 2 decimal places.`,
                `A cylindrical drum is $${d}$ cm across and $${hM}$ m tall. Calculate its capacity in litres, using $\\pi \\approx 3.14$, correct to 2 decimal places.`,
                `A cylinder has diameter $${d}$ cm and height $${hM}$ m. Use $\\pi \\approx 3.14$ to find its volume in litres, correct to 2 decimal places.`,
            ]);
            return { clue: cylLitresClue,
                answer: String(litres), answerDisplay: `$${litres}\\text{ L}$`,
                worked: `$r = ${d} \\div 2 = ${r}$ cm and $h = ${hM} \\times 100 = ${hCm}$ cm, so $V \\approx 3.14 \\times ${r * r} \\times ${hCm} = ${Vcm}\\text{ cm}^3 = ${litres}\\text{ L}$` };
        }
        if (diff === 'Medium' && rng() < 0.4) {
            // numeric answer using π ≈ 3.14, rounded to 1 dp
            const Vnum = Math.round(V * 3.14 * 10) / 10;
            const cylNumClue = rc(rng, [
                `Find the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
                `Calculate the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding to 1 decimal place.`,
                `A cylinder has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its volume, using $\\pi \\approx 3.14$ and rounding to 1 decimal place.`,
            ]);
            return { clue: cylNumClue,
                answer: String(Vnum), answerDisplay: `$${Vnum}\\text{ cm}^3$`,
                worked: `$V = \\pi r^2 h \\approx 3.14 \\times ${r * r} \\times ${h} = ${Vnum}\\text{ cm}^3$`,
                diagram: solid('cylinder', { r, h }, 'V') };
        }
        const cylClue = rc(rng, [
            `Find the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Calculate the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `Determine the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Leave your answer in terms of $\\pi$.`,
            `A cylinder has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Find its volume, leaving your answer in terms of $\\pi$.`,
            `A cylindrical tin has radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$. Calculate its volume in terms of $\\pi$.`,
            `What is the volume of a cylinder with radius $${r}\\text{ cm}$ and height $${h}\\text{ cm}$? Leave your answer in terms of $\\pi$.`,
            `A cylinder has a radius of $${r}\\text{ cm}$ and a height of $${h}\\text{ cm}$. Determine its volume in terms of $\\pi$.`,
        ]);
        return { clue: cylClue,
            answer: `${V}π`, answerDisplay: `$${V}\\pi\\text{ cm}^3$`,
            worked: `$V = \\pi r^2 h = \\pi \\times ${r * r} \\times ${h} = ${V}\\pi\\text{ cm}^3$`,
            diagram: solid('cylinder', { r, h }, 'V') };
    }

    if (op === 'capacity') {
        // 1 cm³ = 1 mL, 1000 mL = 1 L, 1000 cm³ = 1 L
        if (diff === 'Easy') {
            // direct cm³ → mL (1:1) or mL ↔ L
            if (rng() < 0.5) {
                const v = ri(rng, 50, 900);
                const mlClue = rc(rng, [
                    `A container holds $${v}\\text{ cm}^3$ of water. What is this in millilitres (mL)?`,
                    `A jug holds $${v}\\text{ cm}^3$ of water. What is this in millilitres (mL)?`,
                    `A bottle contains $${v}\\text{ cm}^3$ of juice. What is this in millilitres (mL)?`,
                    `A beaker has $${v}\\text{ cm}^3$ of water in it. What is this in millilitres (mL)?`,
                ]);
                return { clue: mlClue,
                    answer: String(v), answerDisplay: `$${v}\\text{ mL}$`,
                    worked: `$1\\text{ cm}^3 = 1\\text{ mL}$, so $${v}\\text{ cm}^3 = ${v}\\text{ mL}$` };
            }
            const L = ri(rng, 1, 9);
            const lClue = rc(rng, [
                `Convert $${L}\\text{ L}$ to millilitres (mL).`,
                `Convert $${L}\\text{ L}$ into millilitres (mL).`,
                `Write $${L}\\text{ L}$ in millilitres (mL).`,
                `Change $${L}\\text{ L}$ to millilitres (mL).`,
            ]);
            return { clue: lClue,
                answer: String(L * 1000), answerDisplay: `$${L * 1000}\\text{ mL}$`,
                worked: `$${L} \\times 1000 = ${L * 1000}\\text{ mL}$` };
        }
        if (diff === 'Medium') {
            // cm³ → L (÷1000), exact multiples
            const k = ri(rng, 1, 12), v = k * 1000;
            const tankClue = rc(rng, [
                `A tank has a volume of $${v}\\text{ cm}^3$. What is its capacity in litres (L)?`,
                `A water tank has a volume of $${v}\\text{ cm}^3$. What is its capacity in litres (L)?`,
                `A storage tank has a volume of $${v}\\text{ cm}^3$. Express its capacity in litres (L).`,
                `A rainwater tank has a volume of $${v}\\text{ cm}^3$. Calculate its capacity in litres (L).`,
                `A drum has a volume of $${v}\\text{ cm}^3$. Convert this volume into litres (L).`,
                `A tank holds $${v}\\text{ cm}^3$ of water. What is this capacity in litres (L)?`,
            ]);
            return { clue: tankClue,
                answer: String(k), answerDisplay: `$${k}\\text{ L}$`,
                worked: `$${v} \\div 1000 = ${k}\\text{ L}$` };
        }
        // Hard: rectangular prism volume → capacity in litres
        const l = ri(rng, 10, 30), w = ri(rng, 10, 30), h = ri(rng, 10, 30);
        // scale so the volume is a whole number of litres
        const Vraw = l * w * h;
        const V = Math.round(Vraw / 1000) * 1000 || 1000;
        const Ldisp = V / 1000;
        const fishClue = rc(rng, [
            `A fish tank measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately how many litres of water does it hold? (round to the nearest litre)`,
            `A fish tank has internal dimensions $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately how many litres of water can it hold? (round to the nearest litre)`,
            `A glass fish tank measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately what is its capacity in litres? (round to the nearest litre)`,
            `A fish tank is $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ high. Approximately how many litres of water does it hold? (round to the nearest litre)`,
            `An aquarium measures $${l}\\text{ cm} \\times ${w}\\text{ cm} \\times ${h}\\text{ cm}$. Approximately how many litres of water does it hold? (round to the nearest litre)`,
            `A rectangular aquarium is $${l}\\text{ cm}$ long, $${w}\\text{ cm}$ wide and $${h}\\text{ cm}$ high. To the nearest litre, how much water can it hold?`,
        ]);
        return { clue: fishClue,
            answer: String(Ldisp), answerDisplay: `$${Ldisp}\\text{ L}$`,
            worked: `$V = ${l} \\times ${w} \\times ${h} = ${Vraw}\\text{ cm}^3 \\approx ${V}\\text{ cm}^3 = ${Ldisp}\\text{ L}$`,
            diagram: solid('prism', { l, w, h }, 'V') };
    }

    // pyramid: Easy square base; Medium rectangular base; Hard find the height from the volume.
    if (op === 'pyramid') {
        if (diff === 'Hard') {
            const s0 = ri(rng, 3, 9); let h = ri(rng, 3, 12); while ((s0 * s0 * h) % 3 !== 0) h += 1;
            const V = s0 * s0 * h / 3;
            const pyrInvClue = rc(rng, [
                `A square pyramid has base side $${s0}\\text{ cm}$ and volume $${V}\\text{ cm}^3$. Find its perpendicular height.`,
                `A square pyramid has base side $${s0}\\text{ cm}$ and volume $${V}\\text{ cm}^3$. Calculate its perpendicular height.`,
                `The volume of a square pyramid is $${V}\\text{ cm}^3$ and its base side is $${s0}\\text{ cm}$. Find its perpendicular height.`,
                `Determine the perpendicular height of a square pyramid with base side $${s0}\\text{ cm}$ and volume $${V}\\text{ cm}^3$.`,
                `A square-based pyramid has volume $${V}\\text{ cm}^3$ and base side $${s0}\\text{ cm}$. What is its perpendicular height?`,
                `The base of a square pyramid has side $${s0}\\text{ cm}$ and its volume is $${V}\\text{ cm}^3$. Work out its perpendicular height.`,
            ]);
            return { clue: pyrInvClue,
                answer: String(h), answerDisplay: `$${h}\\text{ cm}$`,
                worked: `$${V} = \\tfrac{1}{3} \\times ${s0 * s0} \\times h \\Rightarrow h = \\dfrac{3 \\times ${V}}{${s0 * s0}} = ${h}\\text{ cm}$`,
                diagram: solid('pyramid', { s: s0, h }, 'h', { given: `V = ${V} cm³` }) };
        }
        if (diff === 'Medium') {
            let l = ri(rng, 3, 10), w = ri(rng, 2, 9); if (w === l) w += 1;
            let h = ri(rng, 3, 12); while ((l * w * h) % 3 !== 0) h += 1;
            const V = l * w * h / 3;
            return { clue: rc(rng, [
                    `A pyramid has a rectangular base $${l}\\text{ cm}$ by $${w}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find its volume.`,
                    `Find the volume of a rectangular-based pyramid with base $${l}\\text{ cm} \\times ${w}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$.`,
                    `Calculate the volume of a pyramid with a rectangular base of $${l}\\text{ cm} \\times ${w}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$.`,
                    `A rectangular-based pyramid has base $${l}\\text{ cm} \\times ${w}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its volume.`,
                    `A pyramid has a rectangular base measuring $${l}\\text{ cm}$ by $${w}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. What is its volume?`,
                    `Calculate the volume of a rectangular-based pyramid whose base is $${l}\\text{ cm}$ by $${w}\\text{ cm}$, with perpendicular height $${h}\\text{ cm}$.`,
                ]),
                answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
                worked: `$V = \\tfrac{1}{3} \\times ${l} \\times ${w} \\times ${h} = ${V}\\text{ cm}^3$`,
                diagram: solid('pyramid', { l, w, h }, 'V') };
        }
        const base = ri(rng, 2, 9), h0 = ri(rng, 3, 12), baseArea = base * base;
        const h = (baseArea * h0) % 3 === 0 ? h0 : h0 + (3 - (baseArea * h0) % 3);
        const V = baseArea * h / 3;
        const pyrClue = rc(rng, [
            `A square pyramid has base side $${base}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$. Find its volume.`,
            `Find the volume of a square pyramid with base side $${base}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$.`,
            `Calculate the volume of a square-based pyramid with a base side of $${base}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$.`,
            `A square pyramid has a base side of $${base}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Determine its volume.`,
            `What is the volume of a square pyramid with base side $${base}\\text{ cm}$ and perpendicular height $${h}\\text{ cm}$?`,
            `A square pyramid has a base side of $${base}\\text{ cm}$ and a perpendicular height of $${h}\\text{ cm}$. Find the volume of the pyramid.`,
            `Find the volume of a pyramid whose square base has side $${base}\\text{ cm}$ and whose perpendicular height is $${h}\\text{ cm}$.`,
        ]);
        return { clue: pyrClue,
            answer: String(V), answerDisplay: `$${V}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{1}{3} \\times ${baseArea} \\times ${h} = ${V}\\text{ cm}^3$`,
            diagram: solid('pyramid', { s: base, h }, 'V') };
    }

    // sphere: V = 4/3 π r³ (r a multiple of 3 → integer coefficient of π).
    // Easy: radius; Medium: diameter, or numeric with π ≈ 3.14; Hard: hemisphere, or find the radius from the volume.
    // r a multiple of 3 (so the π coefficient is whole); twelve radii give twelve distinct questions.
    // Easy keeps the radius small (≤ 18) and varies the unit so a page has 12
    // different spheres; Medium and Hard go up to 30 (ten radii, units and wordings).
    const r = rc(rng, diff === 'Easy' ? [3, 6, 9, 12, 15, 18] : [3, 6, 9, 12, 15, 18, 21, 24, 27, 30]), coeff = 4 * r * r * r / 3;
    if (diff === 'Hard') {
        // Hemisphere (ten radii x three units x five wordings = 150) or the radius from the volume
        // (ten radii x three units x five wordings = 150). Units in the clue are written in full.
        const hu = rc(rng, ['cm', 'mm', 'm']);
        if (rng() < 0.5) {
            const hc = 2 * r * r * r / 3;
            const hemiClue = rc(rng, [
                `Find the volume of a hemisphere with radius $${r}\\text{ ${hu}}$. Leave your answer in terms of $\\pi$.`,
                `Calculate the volume of a hemisphere with radius $${r}\\text{ ${hu}}$. Leave your answer in terms of $\\pi$.`,
                `A hemisphere has radius $${r}\\text{ ${hu}}$. Find its volume, leaving your answer in terms of $\\pi$.`,
                `Determine the volume of a hemisphere of radius $${r}\\text{ ${hu}}$, in terms of $\\pi$.`,
                `A hemisphere has a radius of $${r}\\text{ ${hu}}$. Calculate its volume, leaving your answer in terms of $\\pi$.`,
            ]);
            return { clue: hemiClue,
                answer: `${hc}π`, answerDisplay: `$${hc}\\pi\\text{ ${hu}}^3$`,
                worked: `$V = \\tfrac{1}{2} \\times \\tfrac{4}{3}\\pi r^3 = \\tfrac{2}{3}\\pi \\times ${r * r * r} = ${hc}\\pi\\text{ ${hu}}^3$` };
        }
        const sphRClue = rc(rng, [
            `A sphere has volume $${coeff}\\pi\\text{ ${hu}}^3$. Find its radius.`,
            `A sphere has volume $${coeff}\\pi\\text{ ${hu}}^3$. Calculate its radius.`,
            `The volume of a sphere is $${coeff}\\pi\\text{ ${hu}}^3$. Find the radius.`,
            `A sphere has a volume of $${coeff}\\pi\\text{ ${hu}}^3$. Determine its radius.`,
            `The volume of a sphere is $${coeff}\\pi\\text{ ${hu}}^3$. Work out the radius.`,
        ]);
        return { clue: sphRClue,
            answer: String(r), answerDisplay: `$${r}\\text{ ${hu}}$`,
            worked: `$${coeff}\\pi = \\tfrac{4}{3}\\pi r^3 \\Rightarrow r^3 = \\dfrac{3 \\times ${coeff}}{4} = ${r * r * r} \\Rightarrow r = ${r}\\text{ ${hu}}$`,
            ...(hu === 'cm' ? { diagram: solid('sphere', { r }, 'r', { given: `V = ${coeff}π cm³` }) } : {}) };
    }
    if (diff === 'Medium') {
        // Diameter (ten radii x three units x five wordings = 150) or the π ≈ 3.14 numeric form,
        // which rounds, so its radius runs over 2..24 (23 radii x five wordings = 115).
        if (rng() < 0.5) {
            const du = rc(rng, ['cm', 'mm', 'm']);
            const sphDClue = rc(rng, [
                `A sphere has a diameter of $${2 * r}\\text{ ${du}}$. Find its volume, leaving your answer in terms of $\\pi$.`,
                `Find the volume of a sphere with a diameter of $${2 * r}\\text{ ${du}}$. Leave your answer in terms of $\\pi$.`,
                `A sphere has diameter $${2 * r}\\text{ ${du}}$. Calculate its volume in terms of $\\pi$.`,
                `Determine the volume, in terms of $\\pi$, of a sphere with diameter $${2 * r}\\text{ ${du}}$.`,
                `A ball is a sphere with diameter $${2 * r}\\text{ ${du}}$. Find its volume in terms of $\\pi$.`,
            ]);
            return { clue: sphDClue,
                answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ ${du}}^3$`,
                worked: `$r = ${2 * r} \\div 2 = ${r}$; $V = \\tfrac{4}{3}\\pi (${r})^3 = ${coeff}\\pi\\text{ ${du}}^3$` };
        }
        const rn = ri(rng, 2, 24);
        const num = Math.round(3.14 * (4 * rn * rn * rn / 3) * 10) / 10;
        const sphNClue = rc(rng, [
            `Find the volume of a sphere with radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
            `Calculate the volume of a sphere with radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$, rounding to 1 decimal place.`,
            `A sphere has radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$ and give its volume to 1 decimal place.`,
            `Work out the volume of a sphere of radius $${rn}\\text{ cm}$. Use $\\pi \\approx 3.14$ and round to 1 decimal place.`,
            `Find, to 1 decimal place, the volume of a sphere with radius $${rn}\\text{ cm}$. Take $\\pi \\approx 3.14$.`,
        ]);
        return { clue: sphNClue,
            answer: String(num), answerDisplay: `$${num}\\text{ cm}^3$`,
            worked: `$V = \\tfrac{4}{3}\\pi r^3 \\approx \\tfrac{4}{3} \\times 3.14 \\times ${rn * rn * rn} = ${num}\\text{ cm}^3$`,
            diagram: solid('sphere', { r: rn }, 'V') };
    }
    const u = rc(rng, ['mm', 'cm', 'm']);
    const sphClue = rc(rng, [
        `Find the volume of a sphere with radius $${r}\\text{ ${u}}$. Leave your answer in terms of $\\pi$.`,
        `Calculate the volume of a sphere with radius $${r}\\text{ ${u}}$. Leave your answer in terms of $\\pi$.`,
        `Determine the volume of a sphere of radius $${r}\\text{ ${u}}$. Leave your answer in terms of $\\pi$.`,
        `What is the volume of a sphere with radius $${r}\\text{ ${u}}$? Leave your answer in terms of $\\pi$.`,
        `A sphere has a radius of $${r}\\text{ ${u}}$. Find its volume, leaving your answer in terms of $\\pi$.`,
        `A spherical ball has radius $${r}\\text{ ${u}}$. Calculate its volume in terms of $\\pi$.`,
        `What is the volume of a sphere of radius $${r}\\text{ ${u}}$? Leave your answer in terms of $\\pi$.`,
        `A sphere has a radius of $${r}\\text{ ${u}}$. Calculate its volume, leaving your answer in terms of $\\pi$.`,
    ]);
    return { clue: sphClue,
        answer: `${coeff}π`, answerDisplay: `$${coeff}\\pi\\text{ ${u}}^3$`,
        worked: `$V = \\tfrac{4}{3}\\pi r^3 = \\tfrac{4}{3}\\pi \\times ${r * r * r} = ${coeff}\\pi\\text{ ${u}}^3$`,
        diagram: solid('sphere', { r }, 'V', { unit: u }) };
}

// ---- Time: 24-hour conversion, elapsed time, time zones ----
function genTime(rng, diff, allowedOps) {
    const OPS = ['convert', 'duration', 'zones'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    const pad = (n) => String(n).padStart(2, '0');
    const norm = (m) => ((m % 1440) + 1440) % 1440;
    const hm = (m) => { m = norm(m); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
    const disp = (m) => `$${hm(m).replace(':', '{:}')}$`;

    // 12-hour helpers (am/pm) used by the 24-hour conversion tiers
    const to12 = (m) => { m = norm(m); const h24 = Math.floor(m / 60); return { h: h24 % 12 || 12, min: m % 60, ap: h24 < 12 ? 'am' : 'pm', h24 }; };
    const d12 = (m) => { const t = to12(m); return `$${t.h}{:}${pad(t.min)}\\text{ ${t.ap}}$`; };
    const ans12 = (m) => { const t = to12(m); return { answer: `${t.h}:${pad(t.min)} ${t.ap}`, answerDisplay: `$${t.h}{:}${pad(t.min)}\\text{ ${t.ap}}$` }; };
    const noEdge = (m) => { const h = Math.floor(norm(m) / 60); return h !== 0 && h !== 12; };   // not 12 am / 12 pm
    const durTxt = (n) => `$${Math.floor(n / 60)}$ ${Math.floor(n / 60) === 1 ? 'hour' : 'hours'}${n % 60 ? ` $${n % 60}$ ${n % 60 === 1 ? 'minute' : 'minutes'}` : ''}`;

    // ---- Hard: noon / midnight edge cases (12:xx am = 00:xx, 12:xx pm = 12:xx, 24:00 = 00:00) ----
    if (op === 'convert' && diff === 'Hard') {
        // Multi-step only: each clue needs a noon / midnight conversion AND an elapsed-time step.
        // A bare 12-hour <-> 24-hour conversion is Easy / Medium work, so it is not asked for here.
        const r = rng();
        if (r < 0.4) {
            // a trip that starts at 12:xx am or 12:xx pm; the answer is the finishing time in 24-hour time
            const startM = (rng() < 0.5 ? 0 : 12) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 12, 60);
            const endM = startM + dur;
            return { clue: rc(rng, [
                    `A tour starts at ${d12(startM)} and lasts ${durTxt(dur)}. What time does it finish? Give your answer in 24-hour time.`,
                    `A quiz starts at ${d12(startM)} and goes for ${durTxt(dur)}. Write its finishing time in 24-hour time.`,
                ]),
                answer: hm(endM), answerDisplay: disp(endM),
                worked: `${d12(startM)} is ${disp(startM)} in 24-hour time, and ${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)}` };
        }
        if (r < 0.7) {
            // a trip that starts just before noon or midnight and lands after it; the answer is 12-hour time
            const startM = (rng() < 0.5 ? 11 : 23) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 13, 50);
            const endM = startM + dur;
            return { clue: rc(rng, [
                    `A flight leaves at ${disp(startM)} and lasts ${durTxt(dur)}. Give the landing time as 12-hour time (include am or pm).`,
                    `A ferry sets off at ${disp(startM)} and the crossing takes ${durTxt(dur)}. Write the arrival time in 12-hour time (include am or pm).`,
                ]),
                ...ans12(endM),
                worked: `${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)} $\\rightarrow$ ${d12(endM)}` };
        }
        const r2 = rng();
        if (r2 < 0.5) {
            // Sam's noon / midnight mistake: the student explains and corrects it.
            const min = ri(rng, 0, 59);
            if (rng() < 0.5) {
                return { clue: `Sam says $12{:}${pad(min)}\\text{ pm}$ is $00{:}${pad(min)}$ in 24-hour time. Explain his error, then give the correct 24-hour time.`,
                    answer: `12:${pad(min)}`, answerDisplay: `$12{:}${pad(min)}$`,
                    worked: `12 pm is noon, so the hour stays $12$ $\\rightarrow 12{:}${pad(min)}$` };
            }
            return { clue: `Ali says $12{:}${pad(min)}\\text{ am}$ is $12{:}${pad(min)}$ in 24-hour time. Explain why he is wrong and give the correct 24-hour time.`,
                answer: `00:${pad(min)}`, answerDisplay: `$00{:}${pad(min)}$`,
                worked: `12 am is just after midnight, so the hour becomes $00$ $\\rightarrow 00{:}${pad(min)}$` };
        }
        // Elapsed time where one end is 12:xx am or 12:xx pm (the trip crosses noon or midnight).
        const endM = rc(rng, [0, 12]) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 12, 40);
        const startM = norm(endM - dur), crosses = startM + dur >= 1440;
        const nd = crosses ? ' the next day' : '';
        return { clue: rc(rng, [
                `A bus leaves at ${disp(startM)} and arrives at ${d12(endM)}${nd}. How many minutes does the trip take?`,
                `A train departs at ${disp(startM)} and reaches its stop at ${d12(endM)}${nd}. How long is the journey in minutes?`,
                `Sam's coach leaves at ${disp(startM)} and arrives at ${d12(endM)}${nd}. How many minutes is the journey?`,
            ]),
            answer: String(dur), answerDisplay: `$${dur}\\text{ min}$`,
            worked: `${disp(startM)} to ${disp(endM)} $= ${dur}$ minutes` };
    }

    // ---- Medium: durations that cross noon / midnight (12-hour times, never 12 am / 12 pm) ----
    if (op === 'convert' && diff === 'Medium') {
        const r = rng();
        let startM, dur, endM;
        const overnight = rng() < 0.5;            // half the questions cross midnight
        do {
            startM = ri(rng, overnight ? 21 : 1, 23) * 60 + 5 * ri(rng, 0, 11);
            dur = 5 * ri(rng, overnight ? 36 : 12, 60);
            endM = startM + dur;
        } while (!noEdge(startM) || !noEdge(endM));
        if (r < 0.35) {
            return { clue: `A bus leaves at ${d12(startM)} and the trip takes ${durTxt(dur)}. Write the arrival time in 24-hour time.`,
                answer: hm(endM), answerDisplay: disp(endM),
                worked: `${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)}` };
        }
        if (r < 0.7) {
            const crosses = norm(startM) + dur >= 1440;
            return { clue: `A shift starts at ${d12(startM)} and finishes at ${d12(endM)}${crosses ? ' the next day' : ''}. Convert both times to 24-hour time, then calculate how many minutes the shift lasts.`,
                answer: String(dur), answerDisplay: `${disp(startM)} to ${disp(endM)}; $${dur}\\text{ min}$`,
                worked: `${disp(startM)} to ${disp(endM)} $= ${dur}$ minutes` };
        }
        return { clue: `A train departs at ${disp(startM)} and the journey takes ${durTxt(dur)}. Write the arrival time as 12-hour time (include am or pm).`,
            ...ans12(endM),
            worked: `${disp(startM)} $+ ${dur}\\text{ min} = $ ${disp(endM)} $\\rightarrow$ ${d12(endM)}` };
    }

    // ---- Easy: straightforward am / pm conversions (no 12 am / 12 pm) ----
    if (op === 'convert' && rng() < 0.4) {
        // Read an analogue clock, then give the 24-hour time.
        const h12 = ri(rng, 1, 11), min = 5 * ri(rng, 0, 11), pm = rng() < 0.5;
        const h24 = pm ? h12 + 12 : h12;
        return { clue: `The clock shows a time in the ${pm ? 'afternoon' : 'morning'}. Write this time in 24-hour time.`,
            answer: `${pad(h24)}:${pad(min)}`, answerDisplay: `$${pad(h24)}{:}${pad(min)}$`,
            worked: `The clock reads $${h12}{:}${pad(min)}$ ${pm ? '(pm): add 12 hours' : '(am): the hour is unchanged'} $\\rightarrow ${pad(h24)}{:}${pad(min)}$`,
            diagram: { type: 'clock', essential: true, faces: [{ h: h12, m: min }] } };
    }
    if (op === 'convert') {
        if (rng() < 0.5) {
            // 12-hour → 24-hour
            const h12 = ri(rng, 1, 11), min = ri(rng, 0, 59), pm = rng() < 0.5;
            const h24 = pm ? h12 + 12 : h12;
            const T = `$${h12}{:}${pad(min)}\\text{ ${pm ? 'pm' : 'am'}}$`;
            return { clue: rc(rng, [
                    `Write ${T} in 24-hour time.`,
                    `What is ${T} in 24-hour time?`,
                    `A film starts at ${T}. Write the start time in 24-hour time.`,
                    `A shop opens at ${T}. What is this in 24-hour time?`,
                ]),
                answer: `${pad(h24)}:${pad(min)}`, answerDisplay: `$${pad(h24)}{:}${pad(min)}$`,
                worked: `${pm ? `Add 12 hours: ${h12} + 12 = ${h24}` : 'Morning hours are unchanged'} $\\rightarrow ${pad(h24)}{:}${pad(min)}$` };
        }
        // 24-hour → 12-hour (morning or afternoon, avoiding the 12 edge)
        const h24 = rng() < 0.7 ? ri(rng, 13, 23) : ri(rng, 1, 11), min = ri(rng, 0, 59);
        const pm = h24 > 12, h12 = pm ? h24 - 12 : h24;
        const to12Clue = rc(rng, [
            `Write $${pad(h24)}{:}${pad(min)}$ as 12-hour time (include am or pm).`,
            `A bus timetable shows $${pad(h24)}{:}${pad(min)}$. Write this as 12-hour time (include am or pm).`,
            `A digital clock reads $${pad(h24)}{:}${pad(min)}$. Write this as 12-hour time (include am or pm).`,
        ]);
        return { clue: to12Clue,
            answer: `${h12}:${pad(min)} ${pm ? 'pm' : 'am'}`, answerDisplay: `$${h12}{:}${pad(min)}\\text{ ${pm ? 'pm' : 'am'}}$`,
            worked: pm ? `Subtract 12: $${h24} - 12 = ${h12}$, afternoon $\\rightarrow ${h12}{:}${pad(min)}\\text{ pm}$`
                : `Morning hours are unchanged $\\rightarrow ${h12}{:}${pad(min)}\\text{ am}$` };
    }

    // ---- Hard: two-part trips, a missing start time, and Sam's wrong length (not the Medium film / lesson wordings) ----
    if (op === 'duration' && diff === 'Hard') {
        const r = rng();
        if (r < 0.35) {
            const a = 5 * ri(rng, 4, 20), H = ri(rng, 1, 3), M = 5 * ri(rng, 1, 11), total = a + 60 * H + M;
            return { clue: rc(rng, [
                    `A trip has two parts. The first part takes $${a}$ minutes and the second part takes $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. How many minutes is the whole trip?`,
                    `Sam's journey has two legs: $${a}$ minutes, then $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. How many minutes does the whole journey take?`,
                    `A two-part tour takes $${a}$ minutes for the first part and $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes for the second. What is the total time in minutes?`,
                ]),
                answer: String(total), answerDisplay: `$${total}\\text{ min}$`,
                worked: `$${a} + ${60 * H} + ${M} = ${total}$ minutes` };
        }
        if (r < 0.7) {
            const H = ri(rng, 1, 3), M = 5 * ri(rng, 1, 11), dur = 60 * H + M;
            const endM = ri(rng, 7, 22) * 60 + 5 * ri(rng, 0, 11), startM = endM - dur;
            return { clue: rc(rng, [
                    `Ali finished his run at ${disp(endM)} after running for $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. What time did he start?`,
                    `A tour ends at ${disp(endM)}. It lasted $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. At what time did it start?`,
                    `A concert finished at ${disp(endM)}. The concert lasted $${H}$ ${H === 1 ? 'hour' : 'hours'} $${M}$ minutes. What time did it begin?`,
                ]),
                answer: hm(startM), answerDisplay: disp(startM),
                worked: `${disp(endM)} $- ${dur}\\text{ min} = $ ${disp(startM)}` };
        }
        const s = ri(rng, 6, 19) * 60 + 5 * ri(rng, 0, 11), dur = 5 * ri(rng, 7, 48), e = s + dur;
        const wrongLen = dur + rc(rng, [40, 20, -20]);
        const gap = Math.abs(wrongLen - dur), tooLong = wrongLen > dur;
        const hrs = Math.floor(dur / 60), mins = dur % 60;
        const span = hrs
            ? `$${hrs}$ ${hrs === 1 ? 'hour' : 'hours'}${mins ? ` $${mins}$ minutes` : ''} $= ${dur}$ minutes`
            : `$${mins}$ minutes`;
        const who = rng() < 0.5 ? 'Sam' : 'Mia';
        const clue = who === 'Sam'
            ? rc(rng, [`Sam says the film from ${disp(s)} to ${disp(e)} lasts $${wrongLen}$ minutes. Explain his mistake, then give the correct length of the film in minutes.`])
            : rc(rng, [`Mia works out that the lesson from ${disp(s)} to ${disp(e)} lasts $${wrongLen}$ minutes. Explain her error and give the correct number of minutes.`]);
        return { clue,
            answer: String(dur),
            // Short on purpose: the dispatcher drops any answer display over 60 characters.
            answerDisplay: `$${dur}\\text{ min}$: ${who}'s answer is ${gap} min ${tooLong ? 'too long' : 'too short'}`,
            worked: `${who}'s $${wrongLen}$ minutes is $${gap}$ minutes ${tooLong ? 'too long' : 'too short'}. The correct length, from ${disp(s)} to ${disp(e)}, is ${span}.` };
    }

    if (op === 'duration' && rng() < 0.35) {
        // Two analogue clocks: how long between the start and finish times?
        const startH = ri(rng, 1, 9), startM = 5 * ri(rng, 0, 11);
        const addMin = diff === 'Easy' ? 15 * ri(rng, 1, 8) : 5 * ri(rng, 4, diff === 'Medium' ? 36 : 48);
        const total = startH * 60 + startM + addMin;
        const eh = Math.floor(total / 60) % 12 || 12, em = total % 60;
        const hh = Math.floor(addMin / 60), mm = addMin % 60;
        const ask = diff !== 'Easy' && addMin >= 60 && rng() < 0.5;
        return { clue: ask
                ? 'A bus trip starts at the time shown on the first clock and finishes at the time on the second clock. How many minutes does the trip take?'
                : rc(rng, [
                    'The first clock shows when a lesson starts and the second clock shows when it ends. How many minutes does the lesson last?',
                    'A lesson starts at the time on the first clock and finishes at the time on the second clock. How many minutes does the lesson last?',
                ]),
            answer: String(addMin), answerDisplay: `$${addMin}\\text{ min}$`,
            worked: `From $${startH}{:}${pad(startM)}$ to $${eh}{:}${pad(em)}$ is ${hh > 0 ? `$${hh}$ h ` : ''}$${mm}$ min $= ${addMin}$ minutes.`,
            diagram: { type: 'clock', essential: true, faces: [{ h: startH, m: startM, label: 'Start' }, { h: eh, m: em, label: 'Finish' }] } };
    }
    if (op === 'duration') {
        if (diff === 'Hard' && rng() < 0.45) {
            // timetable: latest departure to arrive by a target time
            const trip = ri(rng, 35, 110);
            const arrM = ri(rng, 9, 18) * 60 + rc(rng, [0, 15, 30, 45]);
            const depM = arrM - trip;
            return { clue: `A train journey takes $${trip}$ minutes. To arrive by ${disp(arrM)}, what is the latest you can depart?`,
                answer: hm(depM), answerDisplay: disp(depM),
                worked: `${disp(arrM)} $- ${trip}\\text{ min} = $ ${disp(depM)}` };
        }
        const startM = ri(rng, 6, 21) * 60 + ri(rng, 0, 59);
        const addMin = ri(rng, 10, diff === 'Easy' ? 45 : diff === 'Medium' ? 180 : 600);
        const endM = startM + addMin;            // Hard may cross midnight
        if (rng() < 0.5) {
            // express the duration as "h min" at Medium/Hard for variety
            const durTxt = (diff !== 'Easy' && addMin >= 60)
                ? `$${Math.floor(addMin / 60)}$ ${Math.floor(addMin / 60) === 1 ? 'hour' : 'hours'}${addMin % 60 ? ` $${addMin % 60}$ ${addMin % 60 === 1 ? 'minute' : 'minutes'}` : ''}`
                : `$${addMin}$ minutes`;
            const filmClue = rc(rng, [
                `A film starts at ${disp(startM)} and runs for ${durTxt}. What time does it finish?`,
                `A movie starts at ${disp(startM)} and runs for ${durTxt}. At what time does it finish?`,
                `A film begins at ${disp(startM)} and runs for ${durTxt}. What time will it finish?`,
                `A show starts at ${disp(startM)} and runs for ${durTxt}. Find the time it will finish.`,
            ]);
            return { clue: filmClue,
                answer: hm(endM), answerDisplay: disp(endM),
                worked: `${disp(startM)} $+ ${addMin}\\text{ min} = $ ${disp(endM)}` };
        }
        const elapsedClue = rc(rng, [
            `How many minutes are there from ${disp(startM)} to ${disp(endM)}?`,
            `How many minutes are there from ${disp(startM)} until ${disp(endM)}?`,
            `Find the number of minutes from ${disp(startM)} to ${disp(endM)}.`,
        ]);
        return { clue: elapsedClue,
            answer: String(addMin), answerDisplay: `$${addMin}\\text{ min}$`,
            worked: `$${addMin}\\text{ minutes}$` };
    }

    // zones — standard time throughout (no daylight saving, so every offset is fixed):
    // Sydney is 2 h ahead of Perth, 30 min ahead of Adelaide and Darwin, and Adelaide is 1.5 h ahead of Perth.
    const PAIRS = [['Sydney', 'Perth', 120], ['Sydney', 'Adelaide', 30], ['Sydney', 'Darwin', 30], ['Adelaide', 'Perth', 90]];
    const [cityA, cityB, offMin] = rc(rng, PAIRS);   // A is offMin minutes ahead of B
    const offTxt = offMin % 60 === 0 ? `$${offMin / 60}$ ${offMin === 60 ? 'hour' : 'hours'}` : `$${offMin}$ minutes`;
    const STD = ' (standard time)';

    if (diff === 'Hard') {
        const askAhead = rng() < 0.5;            // destination ahead (+) or behind (−) the given city
        const given = askAhead ? cityB : cityA;
        const dest = askAhead ? cityA : cityB;
        const sign = askAhead ? 1 : -1;
        if (rng() < 0.6) {
            // flight with hours and minutes, departing late enough to cross midnight in some cases
            const startM = ri(rng, 6, 23) * 60 + 5 * ri(rng, 0, 11);
            const flightMin = 60 * ri(rng, 2, 6) + 5 * ri(rng, 0, 11);
            const arrM = startM + flightMin + sign * offMin;
            const fTxt = `$${Math.floor(flightMin / 60)}$ hours${flightMin % 60 ? ` $${flightMin % 60}$ minutes` : ''}`;
            const clue = rc(rng, [
                `A flight leaves ${given} at ${disp(startM)} and lasts ${fTxt}. ${dest} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}. What is the local arrival time in ${dest}?`,
                `A plane takes off from ${given} at ${disp(startM)}. The flight time is ${fTxt} and ${dest} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}. Give the local arrival time in ${dest} in 24-hour time.`,
                `A flight departs ${given} at ${disp(startM)} and flies for ${fTxt}. Allowing for the time difference (${dest} is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}), what is the arrival time in ${dest}?`,
            ]);
            return { clue, answer: hm(arrM), answerDisplay: disp(arrM),
                worked: `${disp(startM)} $+ ${flightMin}\\text{ min} = $ ${disp(startM + flightMin)}, then $${sign > 0 ? '+' : '-'} ${offMin}\\text{ min} = $ ${disp(arrM)}` };
        }
        // Sam uses the wrong offset (an hour out): he has to be corrected.
        const T = ri(rng, 6, 22) * 60 + 5 * ri(rng, 0, 11);
        const correct = T + sign * offMin;
        const wrong = correct + rc(rng, [60, -60]);
        const clue = rc(rng, [
            `Sam says that when it is ${disp(T)} in ${given}, it is ${disp(wrong)} in ${dest}${STD}. Explain his error, then give the correct time in ${dest} in 24-hour time.`,
            `Alex works out the time in ${dest} as ${disp(wrong)} when it is ${disp(T)} in ${given}${STD}. Explain the mistake and give the correct time in ${dest}.`,
            `A call is made from ${given} at ${disp(T)}. Jo says the time in ${dest} is ${disp(wrong)}${STD}. Explain why Jo is wrong and give the correct time in ${dest}.`,
        ]);
        return { clue, answer: hm(correct), answerDisplay: disp(correct),
            worked: `${disp(T)} $${sign > 0 ? '+' : '-'} ${offMin}\\text{ min} = $ ${disp(correct)}; the time given is one hour out` };
    }

    const askAhead = rng() < 0.5;
    const given = askAhead ? cityB : cityA;
    const asked = askAhead ? cityA : cityB;
    const baseM = ri(rng, 6, 20) * 60 + (offMin % 60 === 0 ? 0 : rc(rng, [0, 30]));
    const targetM = baseM + (askAhead ? offMin : -offMin);
    return { clue: `When it is ${disp(baseM)} in ${given}, what is the time in ${asked}, which is ${offTxt} ${askAhead ? 'ahead' : 'behind'}${STD}?`,
        answer: hm(targetM), answerDisplay: disp(targetM),
        worked: `${disp(baseM)} ${askAhead ? '+' : '-'} ${offTxt} $= $ ${disp(targetM)}` };
}

// ---- Data classification & visualisation ----
function genDataViz(rng, diff, allowedOps) {
    const OPS = ['frequency-total', 'tally', 'dot-plot-read', 'graph-choice', 'data-type'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'frequency-total') {
        const n = diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 6;
        const freqs = Array.from({ length: n }, () => ri(rng, 1, 12));
        const total = freqs.reduce((a, b) => a + b, 0);
        const r = rng();
        // The frequency table is drawn (essential: the data lives in it).
        const CAT_SETS = [
            ['Football', 'Netball', 'Tennis', 'Swimming', 'Cricket', 'Hockey'],
            ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'],
            ['Pizza', 'Pasta', 'Burgers', 'Sushi', 'Salad', 'Tacos'],
            ['Bus', 'Train', 'Car', 'Walk', 'Bike', 'Tram'],
        ];
        // Each category set carries its own survey context, so the clue text
        // varies with the data (a number-free clue is otherwise a duplicate).
        const FREQ_CTX = [
            'a class survey of favourite sports',
            'a class survey of favourite colours',
            'a class survey of favourite foods',
            'a survey of how students travel to school',
        ];
        const catSet = rc(rng, CAT_SETS);
        const ctx = FREQ_CTX[CAT_SETS.indexOf(catSet)];
        const cats = catSet.slice(0, n);
        const header = rc(rng, [['Category', 'Frequency'], ['Favourite', 'Frequency'], ['Item', 'Number of students']]);
        const freqTable = { type: 'table', essential: true, head: header, rows: cats.map((c, i) => [c, freqs[i]]) };
        if (diff === 'Hard' && r < 0.33) {
            // Hard: the gap between the most and least popular categories (two reads, one subtraction).
            const maxF = Math.max(...freqs), minF = Math.min(...freqs);
            if (freqs.filter(f => f === maxF).length === 1 && freqs.filter(f => f === minF).length === 1) {
                const cMax = cats[freqs.indexOf(maxF)], cMin = cats[freqs.indexOf(minF)];
                return { clue: `The frequency table shows ${ctx}. How many more responses does the most popular category have than the least popular category?`,
                    answer: String(maxF - minF), answerDisplay: `$${maxF - minF}$`,
                    worked: `Most: $${maxF}$ (${cMax}); least: $${minF}$ (${cMin}). Difference $= ${maxF} - ${minF} = ${maxF - minF}$`, diagram: freqTable };
            }
        }
        if (diff === 'Hard' && r >= 0.66) {
            // Hard: one frequency is blank and the total is given; work it out.
            const mi = ri(rng, 0, n - 1);
            const others = freqs.filter((_, i) => i !== mi);
            return { clue: `The frequency table shows ${ctx}, but one frequency is missing. The total number of responses is $${total}$. Find the missing frequency for *${cats[mi]}*.`,
                answer: String(freqs[mi]), answerDisplay: `$${freqs[mi]}$`,
                worked: `$${total} - (${others.join(' + ')}) = ${freqs[mi]}$`,
                diagram: { type: 'table', essential: true, head: header, rows: cats.map((c, i) => [c, i === mi ? '?' : freqs[i]]) } };
        }
        if (diff !== 'Easy' && r < 0.33) {
            // which category has the highest frequency (the mode)?
            const maxF = Math.max(...freqs);
            // ensure a unique maximum so the answer is well defined
            if (freqs.filter(f => f === maxF).length === 1) {
                const cat = cats[freqs.indexOf(maxF)];
                const ask = rc(rng, ['Which category is the mode?', 'Use the frequency table to find the *mode* (the most popular category).', 'Find the *mode*, the category with the highest frequency.']);
                return { clue: `The frequency table shows ${ctx}. ${ask}`,
                    answer: cat, answerDisplay: cat,
                    worked: `The mode is the category with the highest frequency ($${maxF}$) → ${cat}.`, diagram: freqTable };
            }
        }
        if (diff === 'Hard' && r < 0.66) {
            // what fraction of the data is in the first category?
            const g = gcd(freqs[0], total);
            const intro = rc(rng, [`The frequency table shows ${ctx}.`, 'Refer to the frequency table.', `The table below summarises ${ctx}.`]);
            return { clue: `${intro} What fraction of the data is in the *${cats[0]}* category? Give your answer in simplest form.`,
                answer: `${freqs[0] / g}/${total / g}`, answerDisplay: `$\\frac{${freqs[0] / g}}{${total / g}}$`,
                worked: `$\\frac{${freqs[0]}}{${total}} = \\frac{${freqs[0] / g}}{${total / g}}$`, diagram: freqTable };
        }
        const totalAsk = rc(rng, [
            'How many data values are there in total in the frequency table?',
            'Use the frequency table to find the *total* number of responses.',
            'Find the *total* number of responses in the frequency table.',
            'Add up the frequencies to find the *total* number of responses.',
        ]);
        return { clue: `The frequency table shows ${ctx}. ${totalAsk}`,
            answer: String(total), answerDisplay: `$${total}$`,
            worked: `$${freqs.join(' + ')} = ${total}$`, diagram: freqTable };
    }

    if (op === 'tally') {
        if (diff === 'Hard') {
            // Two categories counted from their tally marks, then combined
            // (a difference or a total): one more step than reading one row.
            const pets = rc(rng, [['Dog', 'Cat', 'Fish', 'Bird'], ['Red', 'Blue', 'Green', 'Yellow'], ['Walk', 'Bus', 'Car', 'Bike']]);
            let vals, i, j;
            do {
                vals = pets.map(() => ri(rng, 2, 15));
                i = ri(rng, 0, 3); j = ri(rng, 0, 3);
            } while (i === j || vals[i] === vals[j]);
            if (vals[i] < vals[j]) [i, j] = [j, i];
            const A = pets[i], B = pets[j], va = vals[i], vb = vals[j];
            const diagram = { type: 'table', essential: true, head: ['Category', 'Tally'],
                rows: pets.map((nm, t) => [nm, { tally: vals[t] }]) };
            if (rng() < 0.5) {
                const ask = rc(rng, [
                    `Refer to the tally chart. What is the total number of responses for *${A}* and *${B}* together?`,
                    `Refer to the tally chart. Find the combined frequency of *${A}* and *${B}*.`,
                ]);
                return { clue: ask, answer: String(va + vb), answerDisplay: `$${va + vb}$`,
                    worked: `Count the tally marks: $${va} + ${vb} = ${va + vb}$.`, diagram };
            }
            const ask = rc(rng, [
                `Refer to the tally chart. How many more responses were recorded for *${A}* than for *${B}*?`,
                `Refer to the tally chart. What is the difference between the frequencies of *${A}* and *${B}*?`,
            ]);
            return { clue: ask, answer: String(va - vb), answerDisplay: `$${va - vb}$`,
                worked: `Count the tally marks: $${va} - ${vb} = ${va - vb}$.`, diagram };
        }
        if (diff === 'Medium' && rng() < 0.5) {
            // reverse: frequency → groups of five + extras
            const f = ri(rng, 6, 29), groups = Math.floor(f / 5), rem = f % 5;
            return { clue: `A category in a tally chart has a frequency of $${f}$. How many complete groups of five marks does it have?`,
                answer: String(groups), answerDisplay: `$${groups}$`,
                worked: `$${f} \\div 5 = ${groups}$ remainder $${rem}$` };
        }
        const f = diff === 'Easy' ? ri(rng, 2, 9) : ri(rng, 3, 18), groups = Math.floor(f / 5), rem = f % 5;
        const pets = rc(rng, [['Dog', 'Cat', 'Fish', 'Bird'], ['Red', 'Blue', 'Green', 'Yellow'], ['Walk', 'Bus', 'Car', 'Bike']]);
        const others = pets.slice(1).map(() => ri(rng, 2, 14));
        const which = ri(rng, 0, 3);
        const tallies = pets.map((_, i) => (i === which ? f : others[i > which ? i - 1 : i]));
        const who = pets[which];
        const readAsk = diff === 'Easy'
            ? rc(rng, [`What is the *frequency* of ${who}?`, `Use the tally marks to find how many responses were recorded for ${who}.`,
                `Count the tally marks for ${who}. What is its *frequency*?`, `How many responses are recorded for ${who}?`])
            : `What is the *frequency* of ${who}?`;
        return { clue: `The tally chart shows a class survey. ${readAsk}`,
            answer: String(f), answerDisplay: `$${f}$`,
            worked: `$5 \\times ${groups} + ${rem} = ${f}$`,
            diagram: { type: 'table', essential: true, head: ['Category', 'Tally', 'Frequency'],
                rows: pets.map((nm, i) => [nm, { tally: tallies[i] }, i === which ? { q: true } : tallies[i]]) } };
    }

    if (op === 'dot-plot-read') {
        // A dot plot is drawn (essential); the student reads mode/range/total/counts from it.
        const n = diff === 'Easy' ? 6 : diff === 'Medium' ? 9 : 12;
        const lo = ri(rng, 0, 3), hi = lo + ri(rng, 3, 6);
        const data = Array.from({ length: n }, () => ri(rng, lo, hi)).sort((a, b) => a - b);
        // guarantee both extremes appear so range is well defined
        data[0] = lo; data[data.length - 1] = hi;
        // Medium: plant a clear mode now and then, so "What is the mode?" has a unique answer
        if (diff === 'Medium' && rng() < 0.4) {
            const M = ri(rng, lo + 1, hi - 1);
            data[1] = M; data[2] = M; data[3] = M;
            data.sort((a, b) => a - b);
        }
        const counts = {};
        for (const v of data) counts[v] = (counts[v] || 0) + 1;
        const [what, axis] = rc(rng, [
            ['the number of siblings each student has', 'Number of siblings'],
            ['the goals scored by a team in each match', 'Goals scored'],
            ['the books read by each student this month', 'Books read'],
            ['the pets owned by each student', 'Pets owned'],
        ]);
        const plot = { type: 'dot-plot', essential: true, counts, lo: Math.max(0, lo - 1), hi: hi + 1, title: axis };
        const intro = `The dot plot shows ${what}.`;
        const maxC = Math.max(...Object.values(counts));
        const modes = Object.keys(counts).filter(k => counts[k] === maxC).map(Number);
        // Easy reads one thing off the plot, Medium uses the standard mode/range/count-above,
        // Hard adds a step (a mean, a sum of value × frequency, or a comparison of two counts).
        const kinds = diff === 'Easy' ? ['total', 'count', 'max']
            : diff === 'Medium' ? ['mode', 'range', 'more'] : ['mean', 'sum', 'diff'];
        let want = rc(rng, kinds);
        if (want === 'mode' && modes.length !== 1) want = 'range';
        if (want === 'total') {
            return { clue: `${intro} How many data values are shown in total?`,
                answer: String(n), answerDisplay: `$${n}$`, worked: `Count the dots: $${n}$.`, diagram: plot };
        }
        if (want === 'range') {
            return { clue: `${intro} What is the range?`,
                answer: String(hi - lo), answerDisplay: `$${hi - lo}$`,
                worked: `$${hi} - ${lo} = ${hi - lo}$`, diagram: plot };
        }
        if (want === 'count') {
            const vs = Object.keys(counts).map(Number);
            const v = rc(rng, vs);
            return { clue: `${intro} How many data values are equal to $${v}$?`,
                answer: String(counts[v]), answerDisplay: `$${counts[v]}$`,
                worked: `Count the dots above $${v}$: $${counts[v]}$.`, diagram: plot };
        }
        if (want === 'max') {
            return { clue: `${intro} What is the *largest* value shown?`,
                answer: String(hi), answerDisplay: `$${hi}$`,
                worked: `The rightmost dot is at $${hi}$, the largest value.`, diagram: plot };
        }
        if (want === 'more') {
            const v = ri(rng, lo, hi - 1);
            const k = data.filter(x => x > v).length;
            return { clue: `${intro} How many data values are *greater than* $${v}$?`,
                answer: String(k), answerDisplay: `$${k}$`,
                worked: `Count the dots to the right of $${v}$: $${k}$.`, diagram: plot };
        }
        if (want === 'mode') {
            return { clue: `${intro} What is the mode?`,
                answer: String(modes[0]), answerDisplay: `$${modes[0]}$`,
                worked: `The most frequent value is $${modes[0]}$ (appears $${maxC}$ times).`, diagram: plot };
        }
        if (want === 'mean') {
            const sum = data.reduce((s, x) => s + x, 0);
            const mean1 = fixedHU((Math.round((sum / n) * 10) / 10), 1);
            return { clue: `${intro} What is the *mean* of the data values? Give your answer to 1 decimal place.`,
                answer: mean1, answerDisplay: `$${mean1}$`,
                worked: `The values add to $${sum}$, and $${sum} \\div ${n} \\approx ${mean1}$.`, diagram: plot };
        }
        if (want === 'sum') {
            const sum = data.reduce((s, x) => s + x, 0);
            return { clue: `${intro} What is the *sum* of all the data values?`,
                answer: String(sum), answerDisplay: `$${sum}$`,
                worked: `Add every value, counting repeats: $${sum}$.`, diagram: plot };
        }
        // diff: how many more dots sit at one value than at another
        const vals = [];
        for (let v = lo; v <= hi; v++) vals.push(v);
        let pa = null, pb = null;
        for (let t = 0; t < 20 && pa === null; t++) {
            const x = rc(rng, vals), y = rc(rng, vals);
            if ((counts[x] || 0) > (counts[y] || 0)) { pa = x; pb = y; }
        }
        if (pa === null) {
            const sum = data.reduce((s, x) => s + x, 0);
            return { clue: `${intro} What is the *sum* of all the data values?`,
                answer: String(sum), answerDisplay: `$${sum}$`,
                worked: `Add every value, counting repeats: $${sum}$.`, diagram: plot };
        }
        const gap = (counts[pa] || 0) - (counts[pb] || 0);
        return { clue: `${intro} How many more data values have the value $${pa}$ than have the value $${pb}$?`,
            answer: String(gap), answerDisplay: `$${gap}$`,
            worked: `Dots at $${pa}$: $${counts[pa] || 0}$; dots at $${pb}$: $${counts[pb] || 0}$; difference $= ${gap}$.`, diagram: plot };
    }

    const graphLabel = t => t[0].toUpperCase() + t.slice(1);
    if (op === 'graph-choice' && diff === 'Easy') {
        // one direct step: a familiar purpose matched to its graph (three types)
        const c = rc(rng, [
            ['the favourite colours of a class', 'column graph'],
            ['the number of pets owned by each student', 'column graph'],
            ['how temperature changes over a day', 'line graph'],
            ['a plant’s height measured each week', 'line graph'],
            ['the percentage of students in each house team', 'sector (pie) graph'],
            ['the share of a budget spent in each category', 'sector (pie) graph'],
        ]);
        const ask = rc(rng, ['Which graph best displays', 'Which type of graph would be most suitable to show', 'What type of graph best shows']);
        // A choice between three graph types, so nothing to work out.
        const m = mcq(rng, `${ask} *${c[0]}*?`, [c[1], ...['column graph', 'sector (pie) graph', 'line graph'].filter(t => t !== c[1])].map(graphLabel));
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `A ${c[1]} is the most appropriate display here.` };
    }
    if (op === 'graph-choice' && diff === 'Hard') {
        // worded purpose, no graph named: the student reasons from what the graph must show
        const [purpose, type, why] = rc(rng, [
            ['how a plant’s height grows over several weeks', 'line graph', 'a line graph shows change over time'],
            ['the marks each student scored in a test, so the spread of the scores is visible', 'dot plot', 'a dot plot shows every value and the spread of the data'],
            ['what fraction of a family’s budget goes to food, rent and transport', 'sector (pie) graph', 'a sector graph shows each part as a share of the whole'],
            ['how many students chose each sport, so the sports can be compared', 'column graph', 'a column graph compares separate categories'],
            ['how the temperature changes through a day', 'line graph', 'a line graph shows change over time'],
            ['what share of a class walks, rides or catches the bus to school', 'sector (pie) graph', 'a sector graph shows each part as a share of the whole'],
            ['the heights of 20 students, measured to the nearest centimetre, so every value is visible', 'dot plot', 'a dot plot shows every value and the spread of the data'],
            ['how many goals each team scored in a season, so the teams can be compared', 'column graph', 'a column graph compares separate categories'],
        ]);
        const stem = rc(rng, [
            `Which graph is the best choice to show ${purpose}?`,
            `A teacher wants a graph to show ${purpose}. Which graph should be used?`,
            `Which graph would most clearly show ${purpose}?`,
            `Choose the most suitable graph to show ${purpose}.`,
        ]);
        const TYPES = ['column graph', 'sector (pie) graph', 'line graph', 'dot plot'];
        const m = mcq(rng, stem, [type, ...TYPES.filter(t => t !== type)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `${why}, so a ${type} is the best choice.` };
    }
    if (op === 'graph-choice') {
        const c = rc(rng, [
            ['the favourite colours of a class', 'column graph'],
            ['the number of pets owned by each student', 'column graph'],
            ['the proportion of a budget spent in each category', 'sector (pie) graph'],
            ['the percentage of students in each house team', 'sector (pie) graph'],
            ['how temperature changes over a day', 'line graph'],
            ['a plant’s height measured each week', 'line graph'],
            ['the spread of a set of test scores', 'dot plot'],
            ['the times for a class to run 100 m', 'dot plot'],
            ['the number of votes each candidate received in a school election', 'column graph'],
            ['the number of students who walk, ride or catch the bus to school', 'column graph'],
            ['the share of a family’s weekly budget spent on food, rent and transport', 'sector (pie) graph'],
            ['how a day’s 24 hours are split between sleep, school and other activities', 'sector (pie) graph'],
            ['the number of visitors to a museum each month for a year', 'line graph'],
            ['the balance of a savings account at the end of each month', 'line graph'],
            ['the heights of 20 students measured to the nearest centimetre', 'dot plot'],
            ['the minutes each student spent on homework last night', 'dot plot'],
        ]);
        const ask = rc(rng, ['Which graph best displays', 'Which type of graph would be most suitable to show', 'Which graph would be the best choice to display']);
        // A choice between the four graph types, so nothing to work out.
        const m = mcq(rng, `${ask} *${c[0]}*?`, [c[1], ...['column graph', 'sector (pie) graph', 'line graph', 'dot plot'].filter(t => t !== c[1])].map(graphLabel));
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true,
            worked: `A ${c[1]} is the most appropriate display here.` };
    }

    // data-type. Easy and Medium: categorical or numerical. Hard: numerical
    // data sorted further as discrete (counted) or continuous (measured).
    // Each question is either multiple choice (noWorking: nothing to work out)
    // or asks for the classification and a reason (the working area stays).
    const DATA_ITEMS = diff === 'Hard' ? [
        ['the number of siblings a student has', 'discrete', 'siblings are counted in whole numbers'],
        ['the number of goals scored in a match', 'discrete', 'goals are counted in whole numbers'],
        ['the number of books read by a student this term', 'discrete', 'books are counted in whole numbers'],
        ['the number of pets a family owns', 'discrete', 'pets are counted in whole numbers'],
        ['the mass of a parcel in kg', 'continuous', 'mass is measured and can take any value'],
        ['the time taken to finish a puzzle', 'continuous', 'time is measured and can take any value'],
        ['the height of a plant in cm', 'continuous', 'height is measured and can take any value'],
        ['the temperature of a room in degrees Celsius', 'continuous', 'temperature is measured on a smooth scale'],
    ] : [
        ['a person’s eye colour', 'categorical', 'eye colours are labels, such as brown or blue'],
        ['the brand of a car', 'categorical', 'car brands are names, not amounts'],
        ['a student’s favourite sport', 'categorical', 'sports are named categories, not amounts'],
        ['the postcode someone lives in', 'categorical', 'a postcode is a label for a place'],
        ['the type of pet a family owns', 'categorical', 'pet types are names, such as dog or cat'],
        ['the number of siblings a student has', 'numerical', 'the number of siblings is a count'],
        ['the mass of a parcel in kg', 'numerical', 'mass is measured, so it is an amount'],
        ['the number of goals scored in a match', 'numerical', 'goals are counted in whole numbers'],
        ['the time taken to finish a puzzle', 'numerical', 'time is measured, so it is an amount'],
        ['the height of a plant in cm', 'numerical', 'height is measured, so it is an amount'],
    ];
    const [item, kind, clause] = rc(rng, DATA_ITEMS);
    const cap = s => s[0].toUpperCase() + s.slice(1);
    const worked = `This data is ${kind}, because ${clause}.`;
    // Two options, the correct one first (mcq() shuffles them onto A-B).
    const other = kind === 'discrete' ? 'continuous' : kind === 'continuous' ? 'discrete'
        : kind === 'categorical' ? 'numerical' : 'categorical';
    const survey = diff === 'Medium';
    if (rng() < 0.5) {
        const stem = diff === 'Hard'
            ? rc(rng, [`Which type of numerical data is *${item}*?`,
                `Is the numerical data *${item}* discrete or continuous? Choose one.`])
            : survey
                ? rc(rng, [`A class survey records *${item}*. Which type of data is this?`,
                    `A researcher collects data on *${item}*. Which type of data is it?`])
                : rc(rng, [`Which type of data is *${item}*?`, `Choose the correct type of data for *${item}*.`]);
        const m = mcq(rng, stem, [cap(kind), cap(other)]);
        return { clue: m.clue, answer: m.answer, answerDisplay: m.answerDisplay, noWorking: true, worked };
    }
    const clueText = diff === 'Hard'
        ? rc(rng, [`Classify the numerical data *${item}* as discrete or continuous, and give a reason.`,
            `State whether the numerical data *${item}* is discrete or continuous, and give a reason.`,
            `Is the numerical data *${item}* discrete or continuous? Give a reason.`])
        : survey
            ? rc(rng, [`A class survey records *${item}*. Is this data categorical or numerical? Give a reason.`,
                `A researcher collects data on *${item}*. State whether it is categorical or numerical, and give a reason.`])
            : rc(rng, [`Classify the data *${item}* as categorical or numerical. Give a reason.`,
                `Is the data *${item}* categorical or numerical? Give a reason.`,
                `State whether the data *${item}* is categorical or numerical, and give a reason.`]);
    // The answer gives the classification and a short model reason (at most 60 characters).
    const full = `${cap(kind)}: ${clause}.`;
    return { clue: clueText, answer: full, answerDisplay: full, worked };
}

// ---- Pythagoras' Theorem ----
// A fresh integer triple every call (Euclid's formula) instead of a fixed list
// of 8, plus several question families across 4 sub-ops:
//   'identify'   — state the theorem, or name the hypotenuse from a diagram.
//   'hypotenuse' — find c (rectangle diagonal, distance between points,
//                  two-step perimeter, irrational/rounded). Easy also has a
//                  context-free "square, add, root" warm-up.
//   'short-side' — find a or b (applied ladder, two-step area).
//   'triads'     — verify whether 3 given side lengths satisfy a²+b²=c².
// Fixed triples (a, b, c), a < b < c, each checked as a²+b²=c². Easy uses the
// first 13 (c ≤ 35); Medium uses all of them. Each triple is a distinct question,
// so a page can fill 12 without repeating a question.
const EASY_TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25],
    [15, 20, 25], [10, 24, 26], [18, 24, 30], [20, 21, 29], [21, 28, 35], [16, 30, 34]];
const TRIPLES = [...EASY_TRIPLES, [9, 40, 41], [11, 60, 61], [16, 63, 65], [20, 48, 52], [28, 45, 53]];

function _pythagTriple(rng, maxM) {
    // m > n > 0 → a = m²−n², b = 2mn, c = m²+n² is always a Pythagorean triple.
    for (let t = 0; t < 30; t++) {
        const m = ri(rng, 2, maxM), n = ri(rng, 1, m - 1);
        let a = m * m - n * n, b = 2 * m * n;
        const c = m * m + n * n;
        if (a > b) { const tmp = a; a = b; b = tmp; }
        if (a >= 3 && b !== a) return [a, b, c];
    }
    return [3, 4, 5];
}

// 'identify': state the theorem as an equation, or name the hypotenuse from
// a (genuine) right-triangle diagram. No difficulty tiering — both are
// introductory, conceptual checks appropriate at any level.
function _genPythagIdentify(rng, diff) {
    if (diff === 'Medium') {
        // Name the hypotenuse from the vertex letters: it is the side joining the two vertices
        // that are not at the right angle.
        const [p, q, r] = rc(rng, [['P', 'Q', 'R'], ['A', 'B', 'C'], ['D', 'E', 'F'], ['K', 'L', 'M'], ['X', 'Y', 'Z'], ['S', 'T', 'U']]);
        const verts = [p, q, r];
        const ri0 = ri(rng, 0, 2);
        const right = verts[ri0];
        const hyp = verts.filter((_, i) => i !== ri0).join('');
        const tri = verts.join('');
        const ph = rc(rng, [
            `In triangle $${tri}$, the right angle is at $${right}$. Name the hypotenuse.`,
            `Triangle $${tri}$ has a right angle at $${right}$. Name the hypotenuse using two vertex letters.`,
            `In $\\triangle ${tri}$, $\\angle ${right} = 90$°. Name the side that is the hypotenuse.`,
            `A right-angled triangle $${tri}$ has its right angle at $${right}$. Give the hypotenuse, using two of its vertex letters.`,
        ]);
        return { clue: ph,
            answer: hyp, answerDisplay: hyp, noWorking: true,
            worked: `The right angle is at $${right}$, so the hypotenuse is the side opposite it, $${hyp}$.` };
    }
    if (diff === 'Hard') {
        // Rearrange the theorem to make a different side the subject, then evaluate it with the
        // other two sides given (reverse of the usual use). Numeric, so each clue is distinct.
        const [a, b, c] = _pythagTriple(rng, 5);
        // Each entry: [prompt, the value asked for, the rearranged formula, worked line]. The bold
        // answer prints the formula AND the value, because "make b² the subject, then find b" asks for both.
        const [ph, ans, formula, work, subj] = rc(rng, [
            [`Rearrange Pythagoras' theorem to make $a^2$ the subject, then find $a$ when $b = ${b}$ and $c = ${c}$.`, a,
                `a^2 = c^2 - b^2`, `$a^2 = c^2 - b^2 = ${c * c} - ${b * b} = ${a * a}$, so $a = ${a}$`, 'a'],
            [`Rearrange Pythagoras' theorem to make $b^2$ the subject, then find $b$ when $a = ${a}$ and $c = ${c}$.`, b,
                `b^2 = c^2 - a^2`, `$b^2 = c^2 - a^2 = ${c * c} - ${a * a} = ${b * b}$, so $b = ${b}$`, 'b'],
            [`Rearrange Pythagoras' theorem to make $c^2$ the subject, then find $c$ when $a = ${a}$ and $b = ${b}$.`, c,
                `c^2 = a^2 + b^2`, `$c^2 = a^2 + b^2 = ${a * a} + ${b * b} = ${c * c}$, so $c = ${c}$`, 'c'],
            [`Make $b$ the subject of Pythagoras' theorem, with $c$ the hypotenuse, then find $b$ when $a = ${a}$ and $c = ${c}$.`, b,
                `b = \\sqrt{c^2 - a^2}`, `$b = \\sqrt{c^2 - a^2} = \\sqrt{${c * c} - ${a * a}} = ${b}$`, 'b'],
            [`Make $a$ the subject of Pythagoras' theorem, with $c$ the hypotenuse, then find $a$ when $b = ${b}$ and $c = ${c}$.`, a,
                `a = \\sqrt{c^2 - b^2}`, `$a = \\sqrt{c^2 - b^2} = \\sqrt{${c * c} - ${b * b}} = ${a}$`, 'a'],
            [`Make $c$ the subject of Pythagoras' theorem, then find $c$ when $a = ${a}$ and $b = ${b}$.`, c,
                `c = \\sqrt{a^2 + b^2}`, `$c = \\sqrt{a^2 + b^2} = \\sqrt{${a * a} + ${b * b}} = ${c}$`, 'c'],
        ]);
        // Both parts in the bold answer: the rearranged formula, then the value asked for.
        return { clue: ph, answer: String(ans), answerDisplay: `$${formula}$; $${subj} = ${ans}$`, worked: work };
    }
    if (rng() < 0.5) {
        const eqClue = rc(rng, [
            `State Pythagoras' theorem as an equation, using $a$ and $b$ for the two shorter sides and $c$ for the hypotenuse.`,
            `State Pythagoras' theorem using $a$ and $b$ for the shorter sides and $c$ for the hypotenuse.`,
            `State Pythagoras' theorem as an equation, where $c$ is the hypotenuse and $a$ and $b$ are the two shorter sides.`,
            `State Pythagoras' theorem in algebraic form, using $a$ and $b$ for the shorter sides and $c$ for the hypotenuse.`,
        ]);
        return { clue: eqClue,
            answer: 'a²+b²=c²', answerDisplay: '$a^2+b^2=c^2$',
            worked: `Pythagoras' theorem: $a^2+b^2=c^2$.` };
    }
    // The triangle clue states its side lengths so each wording is a distinct question.
    const [a, b, c] = rc(rng, EASY_TRIPLES);
    const hypClue = rc(rng, [
        `The right-angled triangle shown has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Which side is the hypotenuse?`,
        `A right-angled triangle has sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Which side is the hypotenuse?`,
        `Look at the right-angled triangle with sides $${a}$ cm, $${b}$ cm and $${c}$ cm. Which side is the hypotenuse?`,
        `Sides of $${a}$ cm, $${b}$ cm and $${c}$ cm form a right-angled triangle. Which side is the hypotenuse?`,
        `In a right-angled triangle with side lengths $${a}$ cm, $${b}$ cm and $${c}$ cm, which side is the hypotenuse?`,
    ]);
    return { clue: hypClue,
        answer: 'hypotenuse', answerDisplay: 'hypotenuse',
        worked: `The hypotenuse is the longest side — the one opposite the right angle.`,
        diagram: { type: 'right-triangle', a, b, c, missing: null } };
}

// 'triads': verify a²+b²=c² for 3 given side lengths. Roughly half the time
// perturb c so a genuine "No" case exists too — always computed live, never
// assumed, so a wrong perturbation can never silently produce a false "Yes".
// No diagram: a right-angle diagram would visually assert the very fact
// (is this a right triangle?) the question asks the student to determine.
function _isTriangle(a, b, c) {
    const [p, q, r] = [a, b, c].sort((x, y) => x - y);
    return p + q > r;   // equal to the longest side means a flat line, not a triangle
}

function _genPythagTriad(rng, diff) {
    if (diff === 'Hard') {
        // Decimal side lengths in a context: scale a triple by a tenth-multiplier, so the check
        // needs the extra step of squaring decimals. Integers in tenths keep the test exact.
        const [a0, b0, c0] = _pythagTriple(rng, 4);
        const s = ri(rng, 1, 9);
        let A = a0 * s, B = b0 * s, C = c0 * s;
        if (rng() < 0.5) C += 1;                       // a 0.1 m near miss
        const f = (t) => fixedHU((t / 10), 1);
        const isTriad = A * A + B * B === C * C;
        const x = f(A), y = f(B), z = f(C);
        const triadClue = rc(rng, [
            `A builder checks a corner of a frame. The sides of the triangle are $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Using Pythagoras' theorem, is the corner a right angle?`,
            `A carpenter measures a triangular brace with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Does it contain a right angle? Use Pythagoras' theorem.`,
            `A triangular garden bed has sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Check with Pythagoras' theorem whether one of its angles is a right angle.`,
            `Test whether a triangle with side lengths $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, is right-angled, using Pythagoras' theorem.`,
            `A carpenter tests a triangle with sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$. Is it right-angled, according to Pythagoras' theorem?`,
            `Use Pythagoras' theorem to decide whether a triangle with side lengths $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, has a right angle.`,
            `Check whether the sides $${x}$ m, $${y}$ m and $${z}$ m, i.e. $(${x}, ${y}, ${z})$, of a triangle form a right-angled triangle by Pythagoras' theorem.`,
        ]);
        const sq = (t) => fixedHU((t * t / 100), 2);
        return { clue: triadClue,
            answer: isTriad ? 'Yes' : 'No', answerDisplay: isTriad ? 'Yes' : 'No',
            worked: `$${x}^2 + ${y}^2 = ${fixedHU(((A * A + B * B) / 100), 2)}$ and $${z}^2 = ${sq(C)}$ — ${isTriad ? 'equal, so the corner is a right angle.' : 'not equal, so the corner is not a right angle.'}` };
    }

    // Easy: small triples, longest side last. Medium: the same check, but the three sides are
    // listed in a shuffled order, so the longest side has to be identified before comparing.
    let a, b, c;
    if (diff === 'Easy') {
        // Easy: sides at most 15. Half the time a Pythagorean triple, otherwise a near miss
        // with fresh whole numbers, so each question has its own sides.
        if (rng() < 0.5) [a, b, c] = rc(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]);
        else {
            // A near miss must still be a triangle (see _isTriangle), so redraw until it is.
            do { a = ri(rng, 3, 12); b = ri(rng, a + 1, 13); c = ri(rng, b + 1, 15); } while (!_isTriangle(a, b, c));
        }
    } else {
        [a, b, c] = _pythagTriple(rng, 5);
        // The +1 / +2 near miss keeps a triangle: (3, 4, 5) + 2 would be the flat 3, 4, 7.
        if (rng() < 0.5) { const bump = ri(rng, 1, 2); c += _isTriangle(a, b, c + bump) ? bump : 1; }
    }
    let sides = [a, b, c];
    if (diff === 'Medium') {
        for (let i = sides.length - 1; i > 0; i--) { const j = ri(rng, 0, i); [sides[i], sides[j]] = [sides[j], sides[i]]; }
    }
    const [s1, s2, s3] = sides;
    const [m1, m2, m3] = [a, b, c].sort((p, q) => p - q);       // independent of the listing order
    const isTriad = m1 * m1 + m2 * m2 === m3 * m3;
    const triadClue = rc(rng, [
        `Determine whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ satisfies Pythagoras' theorem (i.e. is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?).`,
        `Decide whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ is right-angled, using Pythagoras' theorem (i.e. is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?).`,
        `A triangle has sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$. Use Pythagoras' theorem to check whether it is right-angled (i.e. is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?).`,
        `Show whether the sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ form a right-angled triangle by checking if $(${s1}, ${s2}, ${s3})$ is a Pythagorean triad.`,
        `Check whether a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ satisfies Pythagoras' theorem: is $(${s1}, ${s2}, ${s3})$ a Pythagorean triad?`,
        `Is a triangle with sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$ right-angled? Justify your answer with Pythagoras' theorem, using $(${s1}, ${s2}, ${s3})$.`,
        `Does Pythagoras' theorem hold for sides $${s1}\\text{ cm}$, $${s2}\\text{ cm}$ and $${s3}\\text{ cm}$? Decide by checking whether $(${s1}, ${s2}, ${s3})$ is a Pythagorean triad.`,
    ]);
    return { clue: triadClue,
        answer: isTriad ? 'Yes' : 'No', answerDisplay: isTriad ? 'Yes' : 'No',
        worked: `$${m1}^2 + ${m2}^2 = ${m1 * m1 + m2 * m2}$ and $${m3}^2 = ${m3 * m3}$ — ${isTriad ? 'equal, so it is a Pythagorean triad.' : 'not equal, so it is not a Pythagorean triad.'}` };
}

// Two numbers whose squares sum to a non-perfect-square, for the rounded
// "square, add, root" warm-up. Retries a bounded number of times rather than
// recursing, since a fallback pair is always available.
function _pythagRoundedPair(rng) {
    for (let t = 0; t < 20; t++) {
        const a = ri(rng, 2, 10), b = ri(rng, 2, 10);
        const root = Math.sqrt(a * a + b * b);
        if (!Number.isInteger(root)) return [a, b, root];
    }
    return [2, 3, Math.sqrt(13)];
}

// 'hypotenuse': find the hypotenuse, c = √(a²+b²). Easy also includes a
// context-free "square, add, root" warm-up (half exact, half needing
// rounding) before the triangle-context version.
function _genPythagHypotenuse(rng, diff) {
    if (diff === 'Easy') {
        if (rng() < 0.5) {
            // Pure computation warm-up: no triangle framing, just the arithmetic
            // that finding a hypotenuse boils down to.
            if (rng() < 0.5) {
                const [a, b, c] = _pythagTriple(rng, 3);
                const ph = rc(rng, [
                    `Calculate $\\sqrt{${a}^2 + ${b}^2}$.`,
                    `Find the value of $\\sqrt{${a}^2 + ${b}^2}$.`,
                    `Square $${a}$ and $${b}$, add the results, then find the square root.`,
                ]);
                return { clue: ph, answer: String(c), answerDisplay: `${c}`,
                    worked: `$\\sqrt{${a}^2+${b}^2} = \\sqrt{${a * a + b * b}} = ${c}$` };
            }
            const [a, b, root] = _pythagRoundedPair(rng);
            const r = Math.round(root * 10) / 10;
            const ph = rc(rng, [
                `Calculate $\\sqrt{${a}^2 + ${b}^2}$, correct to 1 decimal place.`,
                `Find the value of $\\sqrt{${a}^2 + ${b}^2}$, correct to 1 decimal place.`,
                `Square $${a}$ and $${b}$, add the results, then find the square root, correct to 1 decimal place.`,
            ]);
            return { clue: ph, answer: String(r), answerDisplay: `${r}`,
                worked: `$\\sqrt{${a}^2+${b}^2} = \\sqrt{${a * a + b * b}} \\approx ${r}$` };
        }
        const [a, b, c] = _pythagTriple(rng, 3);
        return { clue: `Find the hypotenuse of a right-angled triangle with the two shorter sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$.`,
            answer: String(c), answerDisplay: `$${c}\\text{ cm}$`,
            worked: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
    }

    if (diff === 'Medium') {
        const [a, b, c] = _pythagTriple(rng, 4);
        const fam = ri(rng, 0, 2);
        if (fam === 0) {
            return { clue: `Find the hypotenuse of a right-angled triangle with the two shorter sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$.`,
                answer: String(c), answerDisplay: `$${c}\\text{ cm}$`,
                worked: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}$`,
                diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
        }
        if (fam === 1) {
            return { clue: `A rectangle is $${a}\\text{ cm}$ long and $${b}\\text{ cm}$ wide. Find the length of its diagonal.`,
                answer: String(c), answerDisplay: `$${c}\\text{ cm}$`,
                worked: `$d = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}$`,
                diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
        }
        // distance between two grid points whose offsets are the triple legs
        const x1 = ri(rng, -4, 2), y1 = ri(rng, -4, 2);
        const x2 = x1 + a, y2 = y1 + b;
        return { clue: `Use Pythagoras' theorem to find the distance between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
            answer: String(c), answerDisplay: `$${c}$ units`,
            worked: `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${a}^2 + ${b}^2} = ${c}$`,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true } };
    }

    // Hard: two-step perimeter, distance (larger offsets), irrational (rounded).
    const [a, b, c] = _pythagTriple(rng, 5);
    const fam = ri(rng, 0, 2);
    if (fam === 0) {
        const P = a + b + c;
        return { clue: `A right-angled triangle has shorter sides $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Find its perimeter.`,
            answer: String(P), answerDisplay: `$${P}\\text{ cm}$`,
            worked: `$c = \\sqrt{${a}^2 + ${b}^2} = ${c}$, so $P = ${a} + ${b} + ${c} = ${P}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'c' } };
    }
    if (fam === 1) {
        const x1 = ri(rng, -5, 1), y1 = ri(rng, -5, 1);
        const x2 = x1 + a, y2 = y1 + b;
        return { clue: `Use Pythagoras' theorem to find the distance between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
            answer: String(c), answerDisplay: `$${c}$ units`,
            worked: `$d = \\sqrt{(${x2} - ${par(x1)})^2 + (${y2} - ${par(y1)})^2} = \\sqrt{${a}^2 + ${b}^2} = ${c}$`,
            diagram: { type: 'number-plane', pts: [[x1, y1], [x2, y2]], line: true } };
    }
    // irrational hypotenuse, rounded to 1 dp
    const ia = ri(rng, 4, 12), ib = ri(rng, 4, 14);
    const hr = Math.round(Math.sqrt(ia * ia + ib * ib) * 10) / 10;
    return { clue: `A right-angled triangle has the two shorter sides $${ia}\\text{ cm}$ and $${ib}\\text{ cm}$. Find the hypotenuse, correct to 1 decimal place.`,
        answer: String(hr), answerDisplay: `$${hr}\\text{ cm}$`,
        worked: `$c = \\sqrt{${ia}^2 + ${ib}^2} = \\sqrt{${ia * ia + ib * ib}} \\approx ${hr}\\text{ cm}$`,
        diagram: { type: 'right-triangle', a: ia, b: ib, c: hr, missing: 'c' } };
}

// 'short-side': find a leg, b = √(c²-a²).
// Wordings for the Easy / Medium leg question: hypotenuse c, given shorter side a.
function _pythagLegClue(rng, a, c) {
    return rc(rng, [
        `A right-angled triangle has hypotenuse $${c}\\text{ cm}$ and one shorter side $${a}\\text{ cm}$. Find the length of the other side.`,
        `A right-angled triangle has a hypotenuse of $${c}\\text{ cm}$ and a shorter side of $${a}\\text{ cm}$. Find the length of the third side.`,
        `The hypotenuse of a right-angled triangle is $${c}\\text{ cm}$ and one of the shorter sides is $${a}\\text{ cm}$. Calculate the length of the other shorter side.`,
        `A right-angled triangle has hypotenuse $${c}\\text{ cm}$. One shorter side measures $${a}\\text{ cm}$. Find the length of the remaining side.`,
        `Find the missing shorter side of a right-angled triangle with hypotenuse $${c}\\text{ cm}$ and another shorter side of $${a}\\text{ cm}$.`,
        `A right-angled triangle has a hypotenuse of $${c}\\text{ cm}$. One shorter side is $${a}\\text{ cm}$. What is the length of the other shorter side?`,
        `Given a right-angled triangle with hypotenuse $${c}\\text{ cm}$ and a shorter side of $${a}\\text{ cm}$, find the other shorter side.`,
        `Find the unknown shorter side of a right-angled triangle whose hypotenuse is $${c}\\text{ cm}$ and whose other shorter side is $${a}\\text{ cm}$.`,
    ]);
}

function _genPythagShortSide(rng, diff) {
    if (diff === 'Easy') {
        // Small Pythagorean triples (c at most 35), so Easy has enough distinct questions.
        const [a, b, c] = rc(rng, EASY_TRIPLES);
        return { clue: _pythagLegClue(rng, a, c),
            answer: String(b), answerDisplay: `$${b}\\text{ cm}$`,
            worked: `$b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
    }

    if (diff === 'Medium') {
        const [a, b, c] = rc(rng, TRIPLES);
        return { clue: _pythagLegClue(rng, a, c),
            answer: String(b), answerDisplay: `$${b}\\text{ cm}$`,
            worked: `$b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ cm}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
    }

    // Hard: applied ladder problem, or a two-step area problem.
    const [a, b, c] = _pythagTriple(rng, 5);
    if (rng() < 0.5) {
        const ladderClue = rc(rng, [
            `A $${c}\\text{ m}$ ladder leans against a wall with its base $${a}\\text{ m}$ from the wall. How high up the wall does it reach?`,
            `A $${c}\\text{ m}$ ladder is placed against a wall, with its foot $${a}\\text{ m}$ from the base of the wall. How high up the wall does the top of the ladder reach?`,
            `The top of a $${c}\\text{ m}$ ladder rests against a vertical wall. The bottom of the ladder is $${a}\\text{ m}$ from the wall. How high up the wall is the top of the ladder?`,
            `A $${c}\\text{ m}$ ladder leans against a wall. Its base is $${a}\\text{ m}$ away from the wall. Find the height the ladder reaches up the wall.`,
        ]);
        return { clue: ladderClue,
            answer: String(b), answerDisplay: `$${b}\\text{ m}$`,
            worked: `$h = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ m}$`,
            diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
    }
    const A = a * b / 2;
    const areaClue = rc(rng, [
        `A right-angled triangle has hypotenuse $${c}\\text{ cm}$ and one shorter side $${a}\\text{ cm}$. Find its area.`,
        `A right-angled triangle has a hypotenuse of $${c}\\text{ cm}$ and a shorter side of $${a}\\text{ cm}$. Calculate its area.`,
        `Find the area of a right-angled triangle with hypotenuse $${c}\\text{ cm}$ and one shorter side $${a}\\text{ cm}$.`,
        `The hypotenuse of a right-angled triangle is $${c}\\text{ cm}$ and one shorter side is $${a}\\text{ cm}$. Determine the area of the triangle.`,
    ]);
    return { clue: areaClue,
        answer: String(A), answerDisplay: `$${A}\\text{ cm}^2$`,
        worked: `$b = \\sqrt{${c}^2 - ${a}^2} = ${b}$, so $A = \\tfrac{1}{2}\\times${a}\\times${b} = ${A}\\text{ cm}^2$`,
        diagram: { type: 'right-triangle', a, b, c, missing: 'b' } };
}

function genPythagoras(rng, diff, allowedOps) {
    const wantIdentify   = !allowedOps || allowedOps.includes('identify');
    const wantHypotenuse = !allowedOps || allowedOps.includes('hypotenuse');
    const wantShortSide  = !allowedOps || allowedOps.includes('short-side');
    const wantTriads     = !allowedOps || allowedOps.includes('triads');
    if (!wantIdentify && !wantHypotenuse && !wantShortSide && !wantTriads) return null;

    const families = [];
    if (wantIdentify)   families.push('identify');
    if (wantHypotenuse) families.push('hypotenuse');
    if (wantShortSide)  families.push('short-side');
    if (wantTriads)      families.push('triads');
    const family = rc(rng, families);

    if (family === 'identify')    return _genPythagIdentify(rng, diff);
    if (family === 'triads')      return _genPythagTriad(rng, diff);
    if (family === 'hypotenuse')  return _genPythagHypotenuse(rng, diff);
    return _genPythagShortSide(rng, diff);
}

// ---- Properties of Geometrical Figures: angle relationships (S4)
//      + congruence / similarity / quadrilateral properties (S5) ----
function genProperties(rng, diff, allowedOps, opts = {}) {
    const GEO = ['angles'];
    const PROP = ['congruent-tests', 'similar-ratio', 'similar-area-volume', 'quad-properties', 'circle-geometry'];
    const a = allowedOps || [...GEO, ...PROP];
    const useGeo = GEO.filter(k => a.includes(k));
    const useProp = PROP.filter(k => a.includes(k));
    if (useProp.length && (!useGeo.length || rng() < 0.5)) {
        return genPropsOfFigures(rng, diff, useProp, opts);
    }
    if (useGeo.length) return genGeometry(rng, diff, useGeo, opts);
    return null;
}

// ============================================================
// DISPATCH table
// ============================================================
// ============================================================
// STAGE 5 PATH new topics: Networks, Polynomials, Logarithms,
// Functions. Every sub-op is pathway:'path' (see SUB_OPS), so they
// only generate when "Include Path content" is enabled.
// ============================================================

// ---- Networks: Euler's formula, degree sum, Eulerian trails ----
// Realise a degree sequence as a simple graph (Havel–Hakimi). Returns an edge
// list [[i,j],…] with vertex i having the requested degree, or null if the
// sequence is not graphical.
function _realiseGraph(deg) {
    const nodes = deg.map((d, i) => ({ d, i }));
    const edges = [];
    for (;;) {
        nodes.sort((a, b) => b.d - a.d);
        if (nodes[0].d === 0) return edges;
        const v = nodes[0], need = v.d;
        if (need > nodes.length - 1) return null;
        v.d = 0;
        for (let j = 1; j <= need; j++) {
            if (nodes[j].d <= 0) return null;
            nodes[j].d -= 1;
            edges.push([v.i, nodes[j].i]);
        }
    }
}
// True if the graph on n vertices with the given edges is connected.
function _graphConnected(n, edges) {
    if (n === 0) return false;
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]); const stack = [0];
    while (stack.length) { const v = stack.pop(); for (const w of adj[v]) if (!seen.has(w)) { seen.add(w); stack.push(w); } }
    return seen.size === n;
}
// Build a {type:'network'} diagram for a degree list, or undefined if the
// sequence can't be drawn as a connected simple graph.
function _networkDiagram(degrees) {
    const edges = _realiseGraph(degrees);
    if (!edges || !_graphConnected(degrees.length, edges)) return undefined;
    return { type: 'network', degrees: [...degrees], edges };
}

function genNetworks(rng, diff, allowedOps) {
    const OPS = ['euler', 'degree-sum', 'euler-trail'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);

    if (op === 'euler') {
        // V + F - E = 2 for a connected planar graph. A simple connected planar
        // graph with V >= 3 has V - 1 <= E <= 3V - 6 (K5 has 10 edges and is not
        // planar), so every drawn (V, E) pair must sit inside that band.
        const V = ri(rng, 4, diff === 'Easy' ? 7 : 10);
        const eLo = V - 1 + (diff === 'Easy' ? 1 : 2);
        const eHi = Math.min(V + (diff === 'Hard' ? 8 : 5), 3 * V - 6);
        const E = ri(rng, eLo, eHi);
        const F = 2 - V + E;
        // Hard rearranges the formula (find V or E); Easy and Medium find F.
        const ask = diff === 'Hard' ? rc(rng, ['V', 'E']) : 'F';
        // Each ask has several wordings (numbers stay in the same order, so the
        // clue still reads as V/E, E/F or V/F for each ask).
        if (ask === 'V') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${E}$ edges and $${F}$ faces. Use Euler's formula to find the number of *vertices*.`,
                    `A connected planar network has $${E}$ edges and $${F}$ faces. Find the number of *vertices*.`,
                    `For a connected planar graph with $${E}$ edges and $${F}$ faces, use Euler's formula to calculate the number of *vertices*.`,
                    `A road map is drawn as a connected planar graph with $${E}$ edges and $${F}$ faces, counting the outside region. Find the number of *vertices*.`,
                ]),
                answer: String(V), answerDisplay: `$${V}$`,
                worked: `$V = 2 - F + E = 2 - ${F} + ${E} = ${V}$` };
        }
        if (ask === 'E') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${V}$ vertices and $${F}$ faces. Use Euler's formula to find the number of *edges*.`,
                    `A connected planar network has $${V}$ vertices and $${F}$ faces. Find the number of *edges*.`,
                    `For a connected planar graph with $${V}$ vertices and $${F}$ faces, calculate the number of *edges*.`,
                    `A connected planar graph has $${V}$ vertices and divides the plane into $${F}$ faces, counting the outside region. Find the number of *edges*.`,
                ]),
                answer: String(E), answerDisplay: `$${E}$`,
                worked: `$E = V + F - 2 = ${V} + ${F} - 2 = ${E}$` };
        }
        return { clue: rc(rng, [
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Use Euler's formula $V + F - E = 2$ to find the number of *faces*.`,
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Find the number of *faces* it has.`,
                `Euler's formula links the vertices, faces and edges of a connected planar graph. A graph has $${V}$ vertices and $${E}$ edges. Find the number of *faces*.`,
                `For a connected planar graph with $${V}$ vertices and $${E}$ edges, use $V + F - E = 2$ to find the number of *faces*.`,
                `A planar graph is connected and has $${V}$ vertices and $${E}$ edges. Calculate the number of *faces*.`,
                `A connected planar network has $${V}$ vertices and $${E}$ edges. Calculate how many *faces* it has.`,
                `A connected planar graph with $${V}$ vertices and $${E}$ edges has how many *faces*? Use Euler's formula.`,
            ]),
            answer: String(F), answerDisplay: `$${F}$`,
            worked: `$F = 2 - V + E = 2 - ${V} + ${E} = ${F}$` };
    }

    if (op === 'degree-sum') {
        // sum of degrees = 2 × edges (handshaking lemma)
        const n = diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 6;
        const degrees = Array.from({ length: n }, () => ri(rng, 1, 5));
        let sum = degrees.reduce((a, b) => a + b, 0);
        if (sum % 2 !== 0) { degrees[0] += 1; sum += 1; }   // even sum ⇒ whole edges
        // Easy gives the edge count directly (3-16 gives 14 distinct questions).
        const E = diff === 'Easy' ? ri(rng, 3, 16) : sum / 2;
        if (diff === 'Easy') {
            return { clue: rc(rng, [
                    `A network has $${E}$ edges. What is the *sum of the degrees* of all its vertices?`,
                    `A network has $${E}$ edges. Find the *sum of the degrees* of all its vertices.`,
                    `A network contains $${E}$ edges. What is the *sum of the degrees* of its vertices?`,
                    `Each edge joins two vertices. A network has $${E}$ edges. What is the *sum of the degrees* of all its vertices?`,
                    `Every edge contributes to two vertex degrees. A network has $${E}$ edges. Find the *sum of the degrees* of its vertices.`,
                    `A network has $${E}$ edges. Add up the degree of every vertex. What is the *sum of the degrees*?`,
                ]),
                answer: String(2 * E), answerDisplay: `$${2 * E}$`,
                worked: `Sum of degrees $= 2 \\times \\text{edges} = 2 \\times ${E} = ${2 * E}$` };
        }
        // The degree list is always written out (it is the data), so each question's
        // text is unique; the drawn network is a bonus when one can be realised.
        const dgm = _networkDiagram(degrees);
        const degList = degrees.join(', ');
        const clue = dgm
            ? rc(rng, [
                `The network drawn below has vertices with degrees $${degList}$. How many *edges* does it have?`,
                `The network drawn below has vertex degrees $${degList}$. Find the number of *edges*.`,
                `A network is drawn below. Its vertices have degrees $${degList}$. How many *edges* does the network have?`,
                `Look at the network drawn below, whose vertex degrees are listed as $${degList}$. How many *edges* does it have?`,
            ])
            : rc(rng, [
                `The vertices of a network have degrees $${degList}$. How many *edges* does the network have?`,
                `A network has vertices of degrees $${degList}$. How many *edges* does it have?`,
                `A network has vertex degrees $${degList}$. Find the number of *edges*.`,
                `A network with degrees $${degList}$ has how many *edges*?`,
            ]);
        return { clue, answer: String(E), answerDisplay: `$${E}$`,
            worked: `Edges $= \\tfrac{1}{2}\\sum\\deg = \\tfrac{1}{2}(${sum}) = ${E}$`, diagram: dgm };
    }

    if (diff === 'Hard') {
        // Hard is a different question from Medium's classification: how many edges
        // must be added so every vertex has even degree (an Eulerian circuit). Each
        // added edge fixes two odd vertices, so the answer is (odd vertices) / 2.
        const nH = ri(rng, 4, 6);
        const oddH = rc(rng, [2, 4]);
        const degH = [];
        for (let i = 0; i < nH; i++) degH.push(i < oddH ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
        for (let i = degH.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degH[i], degH[j]] = [degH[j], degH[i]]; }
        const addH = oddH / 2;
        const dgmH = _networkDiagram(degH);
        const listH = degH.join(', ');
        const clueH = dgmH
            ? rc(rng, [
                `The connected network drawn below has vertices of degree $${listH}$. What is the least number of *edges* that must be added so that it has an *Eulerian circuit*?`,
                `Look at the network drawn below, whose vertices have degrees $${listH}$. Find the fewest *new edges* needed to make every vertex even, so that an *Eulerian circuit* exists.`,
            ])
            : rc(rng, [
                `A connected network has vertices of degree $${listH}$. What is the least number of *edges* that must be added so that it has an *Eulerian circuit*?`,
                `A connected network has vertices of degree $${listH}$. Find the fewest *new edges* needed to make every vertex even, so that an *Eulerian circuit* exists.`,
            ]);
        return { clue: clueH, answer: String(addH), answerDisplay: `$${addH}$`,
            worked: `$${oddH}$ odd-degree vertices; each new edge joins two of them, so $\\tfrac{${oddH}}{2} = ${addH}$ edge${addH === 1 ? '' : 's'} must be added.`,
            diagram: dgmH };
    }

    // euler-trail: classify by the count of odd-degree vertices (Easy and Medium)
    const n = diff === 'Easy' ? 4 : ri(rng, 4, 6);
    const kind = rc(rng, ['circuit', 'trail', 'neither']);
    // build a degree list with the required number of odd-degree vertices
    const oddCount = kind === 'circuit' ? 0 : kind === 'trail' ? 2 : 4;
    const degrees = [];
    for (let i = 0; i < n; i++) degrees.push(i < oddCount ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
    // shuffle
    for (let i = degrees.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degrees[i], degrees[j]] = [degrees[j], degrees[i]]; }
    const odd = degrees.filter(d => d % 2 === 1).length;
    const ans = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
    // The degree list is always written out so each question's text is unique.
    const dgm = _networkDiagram(degrees);
    const degList = degrees.join(', ');
    const clue = dgm
        ? rc(rng, [
            `For the connected network drawn below, with vertices of degree $${degList}$, does it have an *Eulerian circuit*, an *Eulerian trail*, or *neither*?`,
            `The connected network drawn below has vertices of degree $${degList}$. Does it have an *Eulerian circuit*, an *Eulerian trail*, or *neither*?`,
            `Look at the connected network drawn below, whose vertices have degree $${degList}$. Is it an *Eulerian circuit*, an *Eulerian trail*, or *neither*?`,
            `A connected network is drawn below, with vertices of degree $${degList}$. Classify it as an *Eulerian circuit*, an *Eulerian trail*, or *neither*.`,
        ])
        : rc(rng, [
            `A connected network has vertices of degree $${degList}$. Does it have an *Eulerian circuit*, an *Eulerian trail*, or *neither*?`,
            `A connected network has vertices of degree $${degList}$. Classify it as an *Eulerian circuit*, an *Eulerian trail*, or *neither*.`,
            `Consider a connected network with vertices of degree $${degList}$. Is it an *Eulerian circuit*, an *Eulerian trail*, or *neither*?`,
            `For a connected network with vertices of degree $${degList}$, does it have an *Eulerian circuit*, an *Eulerian trail*, or *neither*?`,
        ]);
    return { clue, answer: ans, answerDisplay: ans,
        worked: `It has $${odd}$ odd-degree vertices ⇒ ${odd === 0 ? '0 odd ⇒ Eulerian circuit' : odd === 2 ? '2 odd ⇒ Eulerian trail' : 'more than 2 odd ⇒ neither'}.`,
        diagram: dgm };
}

// ---- Polynomials: degree, remainder theorem, factor theorem ----
function genPolynomials(rng, diff, allowedOps) {
    const OPS = ['degree', 'remainder', 'factor-theorem'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    // Clean term: drops zero terms and "1" coefficients on x-powers.
    const _term = (coef, suffix) => {
        if (coef === 0) return '';
        const sign = coef < 0 ? ' - ' : ' + ';
        const mag = Math.abs(coef);
        const num = (suffix && mag === 1) ? '' : mag;
        return `${sign}${num}${suffix}`;
    };
    const _poly = (a, b, c, d) => `${a === 1 ? '' : a === -1 ? '-' : a}x^3${_term(b, 'x^2')}${_term(c, 'x')}${_term(d, '')}`;
    // Easy and Hard have their own templates; Medium (the standard cubic
    // skill, below) keeps the original wording.
    // Expanded polynomial from coefficients, highest power first: [c_n, …, c_0].
    const _polyOf = (cs) => {
        const n = cs.length - 1;
        let s = '';
        cs.forEach((c, i) => {
            if (c === 0) return;
            const pw = n - i, mag = Math.abs(c);
            const body = pw === 0 ? `${mag}` : `${mag === 1 ? '' : mag}x${pw === 1 ? '' : `^${pw}`}`;
            s = s === '' ? (c < 0 ? `-${body}` : body) : `${s}${c < 0 ? ' - ' : ' + '}${body}`;
        });
        return s || '0';
    };
    const _at = (cs, x) => cs.reduce((acc, c) => acc * x + c, 0);
    const _nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const _sg = (v) => (v < 0 ? '-' : '+');
    const _co = (v) => (Math.abs(v) === 1 ? '' : `${Math.abs(v)}`);
    const _div = (r) => (r < 0 ? `(x + ${-r})` : `(x - ${r})`);   // divisor / factor for root r
    const _root = () => rc(rng, [-2, -1, 1, 2]);

    if (diff === 'Easy' && op === 'degree') {
        // Expanded quadratic or cubic with small coefficients: read off one feature.
        const n = rc(rng, [2, 3]);
        const cs = [ri(rng, 1, 3)];
        for (let i = 0; i < n; i++) cs.push(ri(rng, -5, 5));
        const pTxt = _polyOf(cs);
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? n : ask === 'leading coefficient' ? cs[0] : cs[cs.length - 1];
        const clue = rc(rng, {
            'degree': [
                `For $P(x) = ${pTxt}$, state the *degree* of the polynomial.`,
                `Write down the *degree* of $P(x) = ${pTxt}$.`,
            ],
            'leading coefficient': [
                `For $P(x) = ${pTxt}$, state the *leading coefficient*.`,
                `Write down the *leading coefficient* of $P(x) = ${pTxt}$.`,
            ],
            'constant term': [
                `For $P(x) = ${pTxt}$, state the *constant term*.`,
                `Write down the *constant term* of $P(x) = ${pTxt}$.`,
            ],
        }[ask]);
        const worked = ask === 'degree' ? `The highest power of $x$ is $x^{${n}}$, so the degree is $${n}$.`
            : ask === 'leading coefficient' ? `The coefficient of $x^{${n}}$ is $${cs[0]}$.`
            : `The term with no $x$ is $${cs[cs.length - 1]}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, noWorking: true, worked };
    }

    if (diff === 'Hard' && op === 'degree') {
        const kind = rc(rng, ['lc', 'const', 'pq-deg', 'pq-lc']);
        if (kind === 'lc' || kind === 'const') {
            // Expand (mx + n)(px² + q): the leading coefficient is m·p, the constant term n·q.
            const m = _nz(-3, 3), p = _nz(-3, 3), n = _nz(-6, 6), q = _nz(-6, 6);
            const lin = _polyOf([m, n]), quad = _polyOf([p, 0, q]);
            const isLc = kind === 'lc';
            const ans = isLc ? m * p : n * q;
            const clue = isLc
                ? rc(rng, [
                    `Expand $(${lin})(${quad})$. State the *leading coefficient* of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the *leading coefficient*?`,
                ])
                : rc(rng, [
                    `Expand $(${lin})(${quad})$. State the *constant term* of the expanded polynomial.`,
                    `When $(${lin})(${quad})$ is expanded, what is the *constant term*?`,
                ]);
            const worked = isLc ? `Leading coefficient $= ${m} \\times ${p} = ${ans}$.`
                : `Constant term $= ${n} \\times ${q} = ${ans}$.`;
            return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
        }
        // Two given polynomials: deg(PQ) = deg P + deg Q, lc(PQ) = lc(P) × lc(Q).
        const isDeg = kind === 'pq-deg';
        const dp = rc(rng, [2, 3]), dq = rc(rng, [1, 2]);
        const Pc = [_nz(-3, 3), ...Array.from({ length: dp }, () => ri(rng, -5, 5))];
        const Qc = [_nz(-3, 3), ...Array.from({ length: dq }, () => ri(rng, -5, 5))];
        const pTxt = _polyOf(Pc), qTxt = _polyOf(Qc);
        const ans = isDeg ? dp + dq : Pc[0] * Qc[0];
        const clue = isDeg
            ? rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the *degree* of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the *degree* of the product $P(x)Q(x)$.`,
            ])
            : rc(rng, [
                `Let $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$. State the *leading coefficient* of $P(x)Q(x)$.`,
                `Given $P(x) = ${pTxt}$ and $Q(x) = ${qTxt}$, find the *leading coefficient* of $P(x)Q(x)$ without expanding.`,
            ]);
        const worked = isDeg ? `$\\deg(PQ) = \\deg P + \\deg Q = ${dp} + ${dq} = ${ans}$.`
            : `Leading coefficient $= ${Pc[0]} \\times ${Qc[0]} = ${ans}$.`;
        return { clue, answer: String(ans), answerDisplay: `$${ans}$`, worked };
    }

    if (diff === 'Easy' && op === 'remainder') {
        // Monic quadratic divided by (x ∓ a) with a small: one substitution.
        const a = _root();
        const cs = [1, ri(rng, -5, 5), ri(rng, -6, 6)];
        const pTxt = _polyOf(cs);
        const rem = _at(cs, a);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$.`,
            `When $P(x) = ${pTxt}$ is divided by $${_div(a)}$, what is the remainder?`,
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${_div(a)}$, using the remainder theorem.`,
        ]);
        return { clue, answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${a}) = ${rem}$.` };
    }

    if (diff === 'Hard' && op === 'remainder') {
        if (rng() < 0.5) {
            // Unknown coefficient k of x; the remainder is given, so solve for k.
            const a = _root();
            const b = _nz(-6, 6), d = _nz(-6, 6), K = _nz(-5, 5);
            const Z = a ** 3 + b * a * a + d;      // P(a) without the kx term
            const R = Z + K * a;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 + kx ${_sg(d)} ${Math.abs(d)}`;
            const clue = rc(rng, [
                `The remainder when $P(x) = ${pk}$ is divided by $${_div(a)}$ is $${R}$. Find the value of $k$.`,
                `When $P(x) = ${pk}$ is divided by $${_div(a)}$, the remainder is $${R}$. Find $k$.`,
                `Given that $P(x) = ${pk}$ leaves a remainder of $${R}$ when divided by $${_div(a)}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$${a}k = ${R} - (${Z}) = ${R - Z}$, so $k = ${K}$.` };
        }
        // Divide by (2x - e): P(x) = (2x - e)Q(x) + R, so the remainder is P(e/2) = R.
        const e = rc(rng, [1, -1]);
        const q2 = _nz(-3, 3), q1 = ri(rng, -4, 4), q0 = ri(rng, -4, 4), R = _nz(-5, 5);
        const cs = [2 * q2, 2 * q1 - e * q2, 2 * q0 - e * q1, R - e * q0];
        const div = `(2x ${_sg(-e)} 1)`;
        const pTxt = _polyOf(cs);
        const clue = rc(rng, [
            `Find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
            `Use the remainder theorem to find the remainder when $P(x) = ${pTxt}$ is divided by $${div}$.`,
        ]);
        return { clue, answer: String(R), answerDisplay: `$${R}$`,
            worked: `Remainder $= P\\left(\\tfrac{${e}}{2}\\right) = ${R}$.` };
    }

    if (diff === 'Easy' && op === 'factor-theorem') {
        // Monic quadratic: test (x - a) with a small; Yes/No from P(a) = 0.
        const a = _root();
        const b = ri(rng, -4, 4);
        const makeFactor = rng() < 0.5;
        let c = ri(rng, -5, 5);
        if (makeFactor) c = -(a * a + b * a);
        else if (a * a + b * a + c === 0) c += 1;
        const pTxt = _polyOf([1, b, c]);
        const Pa = _at([1, b, c], a);
        const clue = rc(rng, [
            `Test whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer Yes or No.`,
            `Is $${_div(a)}$ a factor of $P(x) = ${pTxt}$? Answer Yes or No.`,
            `Substitute to decide whether $${_div(a)}$ is a factor of $P(x) = ${pTxt}$. Answer Yes or No.`,
            `Does $${_div(a)}$ divide $P(x) = ${pTxt}$ exactly? Answer Yes or No.`,
        ]);
        const isFactor = Pa === 0;
        return { clue, answer: isFactor ? 'Yes' : 'No', answerDisplay: isFactor ? 'Yes' : 'No',
            worked: isFactor ? `$P(${a}) = 0$, so $${_div(a)}$ is a factor.`
                : `$P(${a}) = ${Pa} \\ne 0$, so $${_div(a)}$ is not a factor.` };
    }

    if (diff === 'Hard' && op === 'factor-theorem') {
        if (rng() < 0.5) {
            // Find k so that (x - a) is a factor: P(a) = Z + k = 0.
            const a = _root();
            const b = _nz(-4, 4), c = _nz(-4, 4);
            const Z = a ** 3 + b * a * a + c * a;
            const K = -Z;
            const pk = `x^3 ${_sg(b)} ${_co(b)}x^2 ${_sg(c)} ${_co(c)}x + k`;
            const clue = rc(rng, [
                `Find the value of $k$ so that $${_div(a)}$ is a factor of $P(x) = ${pk}$.`,
                `For $${_div(a)}$ to be a factor of $P(x) = ${pk}$, find $k$.`,
                `Given that $${_div(a)}$ is a factor of $P(x) = ${pk}$, find the value of $k$.`,
            ]);
            return { clue, answer: String(K), answerDisplay: `$${K}$`,
                worked: `$P(${a}) = ${Z} + k = 0$, so $k = ${K}$.` };
        }
        // Cubic with three distinct non-zero integer roots: find every linear factor.
        const roots = [];
        while (roots.length < 3) { const r = _nz(-3, 3); if (!roots.includes(r)) roots.push(r); }
        roots.sort((x, y) => x - y);
        const [r1, r2, r3] = roots;
        const pTxt = _polyOf([1, -(r1 + r2 + r3), r1 * r2 + r1 * r3 + r2 * r3, -(r1 * r2 * r3)]);
        const ans = roots.map(r => _div(r)).join('');
        const clue = rc(rng, [
            `Find all the linear factors of $P(x) = ${pTxt}$.`,
            `Use the factor theorem to factorise $P(x) = ${pTxt}$ completely.`,
            `Factorise $P(x) = ${pTxt}$ fully into linear factors.`,
        ]);
        return { clue, answer: ans, answerDisplay: `$${ans}$`,
            worked: `$P(${r1}) = P(${r2}) = P(${r3}) = 0$, so $P(x) = ${ans}$.` };
    }

    // P(x) = ax³ + bx² + cx + d
    const a = ri(rng, 1, 4), b = ri(rng, -4, 4), c = ri(rng, -5, 5), d = ri(rng, -6, 6);
    const poly = _poly(a, b, c, d);
    const P = (x) => a * x ** 3 + b * x ** 2 + c * x + d;

    if (op === 'degree') {
        const ask = rc(rng, ['degree', 'leading coefficient', 'constant term']);
        const ans = ask === 'degree' ? 3 : ask === 'leading coefficient' ? a : d;
        return { clue: `For the polynomial $P(x) = ${poly}$, state the *${ask}*.`,
            answer: String(ans), answerDisplay: `$${ans}$`,
            worked: ask === 'degree' ? `The highest power is $x^3$, so the degree is $3$.`
                : ask === 'leading coefficient' ? `The coefficient of the highest power is $${a}$.`
                : `The constant term is $${d}$.` };
    }

    if (op === 'remainder') {
        const k = ri(rng, -3, 3) || 2;
        const rem = P(k);
        const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
        return { clue: `Find the remainder when $P(x) = ${poly}$ is divided by $${div}$ (use the remainder theorem).`,
            answer: String(rem), answerDisplay: `$${rem}$`,
            worked: `Remainder $= P(${k}) = ${rem}$.` };
    }

    // factor-theorem: is (x-k) a factor?  (x-k) is a factor ⇔ P(k)=0
    const makeFactor = rng() < 0.5;
    let k = ri(rng, -3, 3) || 2, dd = d;
    if (makeFactor) {
        // adjust the constant so that P(k) = 0
        dd = d - P(k);
    }
    const Pk = a * k ** 3 + b * k ** 2 + c * k + dd;
    const poly2 = _poly(a, b, c, dd);
    const div = k < 0 ? `(x + ${-k})` : `(x - ${k})`;
    return { clue: `Using the factor theorem, is $${div}$ a *factor* of $P(x) = ${poly2}$? Answer Yes or No.`,
        answer: Pk === 0 ? 'Yes' : 'No', answerDisplay: Pk === 0 ? 'Yes' : 'No',
        worked: Pk === 0
            ? `$P(${k}) = 0$, so $${div}$ is a factor.`
            : `$P(${k}) = ${Pk} \\ne 0$, so $${div}$ is not a factor.` };
}

// ---- Logarithms: evaluate, log laws, solve equations ----
// ---- Exponential equations using logs (MA5-LOG-P-01) ----
// Easy: isolate the power, then write x as a logarithm with an exact value.
// Medium: b^x = N, x to 1 d.p. (N is not a power of b). Hard: a·b^x = c, x to 2 d.p.
// (2^x = 10 is always possible). Rounded answers keep their trailing zeros.
function _genExpLogs(rng, diff) {
    if (diff === 'Easy') {
        const b = rc(rng, [2, 3, 5]), x = ri(rng, 2, 4), a = rc(rng, [2, 3, 4, 5]), k = ri(rng, 1, 9);
        const N = a * b ** x + k;
        return { clue: rc(rng, [
            `Solve for $x$: $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Find $x$ if $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Solve $${a}\\times ${b}^{x} + ${k} = ${N}$, writing $x$ as a logarithm where needed.`,
            `Find the exact value of $x$ if $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Determine $x$, given that $${a}\\times ${b}^{x} + ${k} = ${N}$.`,
            `Solve $${a}\\times ${b}^{x} + ${k} = ${N}$ exactly, using logarithms.`,
        ]),
            answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `$${a}\\times ${b}^{x} = ${N - k}$, so $${b}^{x} = ${b ** x}$ and $x = \\log_{${b}}(${b ** x}) = ${x}$` };
    }
    if (diff === 'Medium') {
        for (;;) {
            const b = rc(rng, [2, 3, 5]), N = ri(rng, 3, 80);
            let p = 1; while (p < N) p *= b;
            if (p === N) continue;                       // a power of b is an integer answer: Easy's job
            const x = Math.log(N) / Math.log(b), s = x * 10;
            if (Math.abs(s - Math.floor(s) - 0.5) < 0.01) continue;   // avoid a rounding tie
            return { clue: rc(rng, [
                `Solve $${b}^{x} = ${N}$, giving $x$ to 1 decimal place.`,
                `Find $x$ if $${b}^{x} = ${N}$. Give your answer to 1 d.p.`,
                `Solve for $x$: $${b}^{x} = ${N}$. Round your answer to 1 decimal place.`,
                `Determine $x$, given $${b}^{x} = ${N}$, to 1 d.p.`,
                `Solve $${b}^{x} = ${N}$, correct to 1 decimal place.`,
                `Find the value of $x$ when $${b}^{x} = ${N}$, rounded to 1 decimal place.`,
            ]),
                answer: fixedHU(x, 1), answerDisplay: `$x = ${fixedHU(x, 1)}$`,
                worked: `$x = \\dfrac{\\log ${N}}{\\log ${b}} = ${fixedHU(x, 1)}$ (1 d.p.)` };
        }
    }
    // Hard: a·b^x = c with a non-integer answer to 2 d.p.
    for (;;) {
        const literal = rng() < 0.25;                    // 2^x = 10 on a quarter of the draws
        const a = literal ? 1 : rc(rng, [1, 2, 3, 5]), b = literal ? 2 : rc(rng, [2, 3, 5, 10]);
        const c = literal ? 10 : ri(rng, 2, 90);
        const x = Math.log(c / a) / Math.log(b);
        const isInt = Math.abs(x - Math.round(x)) < 1e-9;
        const s = x * 100;
        if (isInt || Math.abs(s - Math.floor(s) - 0.5) < 0.01) continue;
        const lhs = a === 1 ? `${b}^{x}` : `${a}\\times ${b}^{x}`;
        return { clue: rc(rng, [
            `Solve $${lhs} = ${c}$ for $x$, giving your answer to 2 decimal places.`,
            `Find $x$ if $${lhs} = ${c}$. Give $x$ correct to 2 d.p.`,
            `Solve $${lhs} = ${c}$, rounding $x$ to 2 decimal places.`,
        ]),
            answer: fixedHU(x, 2), answerDisplay: `$x = ${fixedHU(x, 2)}$`,
            worked: a === 1
                ? `$${b}^{x} = ${c}$, so $x = \\dfrac{\\log ${c}}{\\log ${b}} = ${fixedHU(x, 2)}$ (2 d.p.)`
                : `$${b}^{x} = \\dfrac{${c}}{${a}}$, so $x = \\dfrac{\\log\\left(\\frac{${c}}{${a}}\\right)}{\\log ${b}} = ${fixedHU(x, 2)}$ (2 d.p.)` };
    }
}

function genLogarithms(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'laws', 'solve', 'exp-equations-logs'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    if (op === 'exp-equations-logs') return _genExpLogs(rng, diff);

    if (op === 'evaluate') {
        // Easy: nine bases x powers 2..4 x seven wordings = 189 questions (bases 2..10).
        const base = diff === 'Easy' ? rc(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]) : rc(rng, [2, 3, 5, 10]);
        const ev = rc(rng, ['Evaluate', 'Find the value of', 'Calculate', 'Determine']);
        if (diff === 'Hard') {
            // log_b(b^m) + log_c(c^-n)  → m - n
            const c2 = rc(rng, [2, 3, 5].filter(x => x !== base));
            const m = ri(rng, 2, 4), n = ri(rng, 1, 3);
            const X2 = `\\log_{${base}}(${base ** m}) + \\log_{${c2}}\\left(\\frac{1}{${c2 ** n}}\\right)`;
            return { clue: rc(rng, [`${ev} $${X2}$.`, `Work out $${X2}$.`, `What is the value of $${X2}$?`]),
                answer: String(m - n), answerDisplay: `$${m - n}$`,
                worked: `$\\log_{${base}}(${base ** m}) = ${m}$ and $\\log_{${c2}}(${c2}^{-${n}}) = -${n}$, sum $= ${m - n}$.` };
        }
        const m = ri(rng, 2, diff === 'Easy' ? 4 : 6);
        const neg = diff !== 'Easy' && rng() < 0.4;
        if (neg) {
            return { clue: `${ev} $\\log_{${base}}\\left(\\frac{1}{${base ** m}}\\right)$.`,
                answer: String(-m), answerDisplay: `$${-m}$`,
                worked: `$\\frac{1}{${base ** m}} = ${base}^{-${m}}$, so the value is $-${m}$.` };
        }
        const X1 = `\\log_{${base}}(${base ** m})`;
        return { clue: rc(rng, [`${ev} $${X1}$.`, `What is $${X1}$?`, `Write down the value of $${X1}$.`, `Work out $${X1}$.`,
                `State the value of $${X1}$.`, `Find $${X1}$.`, `Evaluate $${X1}$ without a calculator.`]),
            answer: String(m), answerDisplay: `$${m}$`,
            worked: `$${base}^{${m}} = ${base ** m}$, so $\\log_{${base}}(${base ** m}) = ${m}$.` };
    }

    if (op === 'laws' && diff === 'Easy') {
        // one direct step: the sum law with small powers of the base
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 2), j = ri(rng, 1, 2);
        const Ep = `\\log_{${base}}(${base ** i}) + \\log_{${base}}(${base ** j})`;
        return { clue: rc(rng, [`Evaluate $${Ep}$ using the log laws.`, `Use the log laws to evaluate $${Ep}$.`, `Find the value of $${Ep}$ using the log laws.`, `Simplify $${Ep}$ and evaluate.`,
                `Combine $${Ep}$ into one logarithm, then evaluate it.`, `Use the addition law to find the value of $${Ep}$.`]),
            answer: String(i + j), answerDisplay: `$${i + j}$`,
            worked: `$\\log_{${base}}(${base ** i} \\times ${base ** j}) = \\log_{${base}}(${base ** (i + j)}) = ${i + j}$.` };
    }
    if (op === 'laws' && diff === 'Hard') {
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 3), j = ri(rng, 1, 3);
        if (rng() < 0.5) {
            // power law first: c·log_b(b^i) = c·i, then the sum law
            const c = rc(rng, [2, 3]);
            const Hp = `${c}\\log_{${base}}(${base ** i}) + \\log_{${base}}(${base ** j})`;
            return { clue: rc(rng, [`Evaluate $${Hp}$.`, `Use the log laws to evaluate $${Hp}$.`, `Simplify and evaluate $${Hp}$.`, `Find the value of $${Hp}$.`]),
                answer: String(c * i + j), answerDisplay: `$${c * i + j}$`,
                worked: `$${c}\\log_{${base}}(${base ** i}) = ${c}\\log_{${base}}(${base}^{${i}}) = ${c * i}$, and $\\log_{${base}}(${base ** j}) = ${j}$, so the total is $${c * i + j}$.` };
        }
        // unknown in a different place: solve for the argument of the second log
        const Hu = `\\log_{${base}}(${base ** i}) + \\log_{${base}}(x) = ${i + j}`;
        return { clue: rc(rng, [`Solve for $x$: $${Hu}$.`, `Find $x$ if $${Hu}$.`, `Given $${Hu}$, find the value of $x$.`]),
            answer: String(base ** j), answerDisplay: `$x = ${base ** j}$`,
            worked: `$${i} + \\log_{${base}}(x) = ${i + j}$, so $\\log_{${base}}(x) = ${j}$ and $x = ${base}^{${j}} = ${base ** j}$.` };
    }
    if (op === 'laws') {
        // log_b(m) + log_b(n) = log_b(mn); choose so the product is a power of b → integer
        const base = rc(rng, [2, 3, 5]);
        const i = ri(rng, 1, 3), j = ri(rng, 1, 3);
        const m = base ** i, n = base ** j;
        if (rng() < 0.5) {
            const Ep = `\\log_{${base}}(${m}) + \\log_{${base}}(${n})`;
            return { clue: rc(rng, [`Evaluate $${Ep}$ using the log laws.`, `Use the log laws to evaluate $${Ep}$.`, `Find the value of $${Ep}$ using the log laws.`, `Simplify $${Ep}$ and evaluate.`]),
                answer: String(i + j), answerDisplay: `$${i + j}$`,
                worked: `$\\log_{${base}}(${m} \\times ${n}) = \\log_{${base}}(${m * n}) = ${i + j}$.` };
        }
        const bigger = Math.max(i, j), smaller = Math.min(i, j);
        const Em = `\\log_{${base}}(${base ** bigger}) - \\log_{${base}}(${base ** smaller})`;
        return { clue: rc(rng, [`Evaluate $${Em}$ using the log laws.`, `Use the log laws to evaluate $${Em}$.`, `Find the value of $${Em}$ using the log laws.`, `Simplify $${Em}$ and evaluate.`]),
            answer: String(bigger - smaller), answerDisplay: `$${bigger - smaller}$`,
            worked: `$\\log_{${base}}\\left(\\frac{${base ** bigger}}{${base ** smaller}}\\right) = \\log_{${base}}(${base ** (bigger - smaller)}) = ${bigger - smaller}$.` };
    }

    // solve
    const base = rc(rng, [2, 3, 5]);
    if (diff === 'Hard') {
        // log_b(x) + log_b(x - k) = c  →  x(x - k) = b^c, so x and y = x - k are a factor pair of b^c with x > y ≥ 1
        const pool = [];
        for (const b of [2, 3, 5]) for (const c of [2, 3]) {
            const T = b ** c;
            for (let y = 1; y * y < T; y++) if (T % y === 0 && T / y - y <= 30) pool.push({ b, c, T, root: T / y, k: T / y - y });
        }
        const { b, c, T, root, k } = rc(rng, pool);
        const lhs = `\\log_{${b}}(x) + \\log_{${b}}(x - ${k}) = ${c}`;
        return { clue: rc(rng, [`Solve for $x$: $${lhs}$.`, `Solve $${lhs}$ for $x$.`, `Find $x$ if $${lhs}$.`, `Solve for $x$ given that $${lhs}$.`,
                `Find the value of $x$ if $${lhs}$.`, `Determine $x$, given $${lhs}$.`]),
            answer: String(root), answerDisplay: `$x = ${root}$`,
            worked: `$x(x - ${k}) = ${b}^{${c}} = ${T} \\Rightarrow x = ${root}$ (reject the negative root).` };
    }
    if (diff === 'Easy') {
        // exponential equation with a whole-number solution: b^x = b^k
        const x = ri(rng, 2, 5);
        return { clue: rc(rng, [`Solve for $x$: $${base}^x = ${base ** x}$.`, `Find $x$ if $${base}^x = ${base ** x}$.`, `Solve $${base}^x = ${base ** x}$ for $x$.`,
                `Solve the equation $${base}^x = ${base ** x}$.`, `Find the value of $x$ when $${base}^x = ${base ** x}$.`, `Determine $x$, given that $${base}^x = ${base ** x}$.`]),
            answer: String(x), answerDisplay: `$x = ${x}$`,
            worked: `$${base}^x = ${base}^{${x}} \\Rightarrow x = ${x}$.` };
    }
    // Medium: a logarithm with a linear argument, log_b(ax + c) = n → write as an exponential first
    const a = rc(rng, [1, 2, 3]), x0 = ri(rng, 1, 6), n = rc(rng, [2, 3]);
    const N = base ** n, c = N - a * x0;
    if (c === 0) return genLogarithms(rng, diff, allowedOps);
    const arg = `${a === 1 ? '' : a}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
    return { clue: rc(rng, [`Solve for $x$: $\\log_{${base}}(${arg}) = ${n}$.`, `Find $x$ if $\\log_{${base}}(${arg}) = ${n}$.`, `Solve $\\log_{${base}}(${arg}) = ${n}$ for $x$.`,
            `Solve the equation $\\log_{${base}}(${arg}) = ${n}$.`, `Find the value of $x$ when $\\log_{${base}}(${arg}) = ${n}$.`, `Determine $x$, given that $\\log_{${base}}(${arg}) = ${n}$.`]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        worked: a === 1
            ? `$${arg} = ${base}^{${n}} = ${N}$, so $x = ${x0}$.`
            : `$${arg} = ${base}^{${n}} = ${N}$, so $${a}x = ${N - c}$ and $x = ${x0}$.` };
}

// ---- Functions: notation, domain/range, circles, hyperbolas ----
// ---- Inverse & composite functions (MA5-FNC-P-01), linear f and g ----
// Easy: f(g(k)) for a number k. Medium: the inverse f⁻¹(x) of f(x) = ax + b.
// Hard: f(g(x)) as a linear expression, or solve f(g(x)) = k for x.
function _genInverseComposite(rng, diff) {
    const sg = (k) => (k < 0 ? `- ${-k}` : `+ ${k}`);
    const nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
    const lin = (a, b) => polyStr([[a, 'x'], [b, '']]);
    if (diff === 'Easy') {
        const a = ri(rng, 1, 4), b = nz(-5, 5), c = ri(rng, 1, 4), d = nz(-5, 5), k = ri(rng, -2, 3);
        const F = lin(a, b), G = lin(c, d), gk = c * k + d, val = a * gk + b;
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(${k}))$.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, evaluate $f(g(${k}))$.`,
            `Let $f(x) = ${F}$ and $g(x) = ${G}$. Find $f(g(${k}))$.`,
        ]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${gk}$, so $f(${gk}) = ${a}\\times(${gk}) ${sg(b)} = ${val}$` };
    }
    if (diff === 'Medium') {
        const a = rc(rng, [2, 3, 4, 5, 6]), b = nz(-9, 9), F = lin(a, b);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$, find the inverse function $f^{-1}(x)$.`,
            `Find $f^{-1}(x)$ when $f(x) = ${F}$.`,
            `Write down $f^{-1}(x)$ for $f(x) = ${F}$.`,
            `The function $f(x) = ${F}$ has an inverse $f^{-1}$. Find $f^{-1}(x)$.`,
        ]),
            answer: `(x ${sg(-b)})/${a}`, answerDisplay: `$f^{-1}(x) = \\dfrac{x ${sg(-b)}}{${a}}$`,
            worked: `Let $y = ${F}$. Swap to $x = ${a}y ${sg(b)}$, so $y = \\dfrac{x ${sg(-b)}}{${a}}$` };
    }
    const a = ri(rng, 1, 4), b = nz(-6, 6), c = ri(rng, 1, 4), d = nz(-6, 6);
    const F = lin(a, b), G = lin(c, d), K = a * d + b;
    if (rng() < 0.5) {
        const ans = polyStr([[a * c, 'x'], [K, '']]);
        return { clue: rc(rng, [
            `If $f(x) = ${F}$ and $g(x) = ${G}$, find $f(g(x))$ in simplest form.`,
            `Given $f(x) = ${F}$ and $g(x) = ${G}$, write $f(g(x))$ as a linear expression.`,
            `Simplify $f(g(x))$ when $f(x) = ${F}$ and $g(x) = ${G}$.`,
        ]),
            answer: ans, answerDisplay: `$${ans}$`,
            worked: `$f(g(x)) = ${a}(${G}) ${sg(b)} = ${ans}$` };
    }
    // solve f(g(x)) = k for an integer x
    const x0 = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), kk = a * (c * x0 + d) + b;
    return { clue: rc(rng, [
        `If $f(x) = ${F}$ and $g(x) = ${G}$, solve $f(g(x)) = ${kk}$.`,
        `Given $f(x) = ${F}$ and $g(x) = ${G}$, find $x$ if $f(g(x)) = ${kk}$.`,
    ]),
        answer: String(x0), answerDisplay: `$x = ${x0}$`,
        worked: `$${a * c}x ${sg(K)} = ${kk}$, so $${a * c}x = ${kk - K}$ and $x = ${x0}$` };
}

function genFunctions(rng, diff, allowedOps) {
    const OPS = ['evaluate', 'inverse-composite', 'domain-range', 'circle', 'hyperbola'];
    const pool = OPS.filter(k => !allowedOps || allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = rc(rng, pool);
    const sgn = (k) => k < 0 ? `- ${-k}` : `+ ${k}`;
    if (op === 'inverse-composite') return _genInverseComposite(rng, diff);

    if (op === 'evaluate' && diff === 'Easy') {
        // one direct step: substitute into a linear rule
        const a = ri(rng, 1, 4), b = rc(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), k = ri(rng, -3, 3);
        const val = a * k + b, L = polyStr([[a, 'x'], [b, '']]);
        return { clue: rc(rng, [`If $f(x) = ${L}$, evaluate $f(${k})$.`, `Given $f(x) = ${L}$, find $f(${k})$.`,
                `Let $f(x) = ${L}$. Evaluate $f(${k})$.`, `Find $f(${k})$ when $f(x) = ${L}$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${a}(${k}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${val}$.` };
    }
    if (op === 'evaluate' && diff === 'Hard') {
        // composition f(g(k)) with g(x) = x²: square k, then substitute the result into a
        // quadratic f (a different skill from evaluating one quadratic at k)
        const a = rc(rng, [1, 2]), b = ri(rng, -3, 3), c = ri(rng, -3, 3), k = rc(rng, [-3, -2, -1, 1, 2, 3]);
        const Lf = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]), G = k * k;
        const val = a * G * G + b * G + c;
        return { clue: rc(rng, [`If $f(x) = ${Lf}$ and $g(x) = x^2$, evaluate $f(g(${k}))$.`, `Given $f(x) = ${Lf}$ and $g(x) = x^2$, find $f(g(${k}))$.`]),
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$g(${k}) = ${G}$, so $f(${G}) = ${a}(${G})^2${b === 0 ? '' : ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${G})`}${c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}`} = ${val}$.` };
    }
    if (op === 'evaluate') {
        const a = ri(rng, 1, 3), b = ri(rng, -4, 4), c = ri(rng, -5, 5);
        const k = ri(rng, -3, 3);
        const val = a * k * k + b * k + c;
        return { clue: `If $f(x) = ${polyStr([[a, 'x^2'], [b, 'x'], [c, '']])}$, evaluate $f(${k})$.`,
            answer: String(val), answerDisplay: `$${val}$`,
            worked: `$f(${k}) = ${polyStr([[a, `(${k})^2`], [b, `(${k})`], [c, '']])} = ${val}$.` };
    }

    if (op === 'domain-range' && diff === 'Easy') {
        // one direct step: the denominator cannot be zero. h = ±1..15 (30 values) x eight
        // wordings = 240 questions. (Range and root forms would clash with the Hard shapes.)
        const h = ri(rng, 1, 15) * (rng() < 0.5 ? -1 : 1);
        return { clue: rc(rng, [`State the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Write the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Give the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `State the set of allowed $x$-values for $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`,
                `Determine the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `Identify the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.` };
    }
    if (op === 'domain-range' && diff === 'Hard') {
        // an extra step: a vertical shift changes the range, or a root or a root in a
        // denominator restricts the domain
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), A = ri(rng, 1, 4);
        const sel = ri(rng, 0, 3);
        if (sel === 0) return { clue: `State the *range* of $f(x) = \\dfrac{${A}}{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≠${k}`, answerDisplay: `$y \\ne ${k}$`,
            worked: `The horizontal asymptote is $y = ${k}$ and the graph never reaches it, so $y \\ne ${k}$.` };
        if (sel === 1) return { clue: `State the *range* of $f(x) = \\sqrt{x ${sgn(-h)}} ${sgn(k)}$.`,
            answer: `y≥${k}`, answerDisplay: `$y \\ge ${k}$`,
            worked: `The root is never negative, so the least value is $${k}$ (at $x = ${h}$): $y \\ge ${k}$.` };
        if (sel === 2) return { clue: `State the *domain* of $f(x) = \\sqrt{x ${sgn(-h)}}$.`,
            answer: `x≥${h}`, answerDisplay: `$x \\ge ${h}$`,
            worked: `The expression under the root must be non-negative: $x ${sgn(-h)} \\ge 0$, so $x \\ge ${h}$.` };
        return { clue: `State the *domain* of $f(x) = \\dfrac{1}{\\sqrt{x ${sgn(-h)}}}$.`,
            answer: `x>${h}`, answerDisplay: `$x > ${h}$`,
            worked: `The root is in the denominator, so it must be positive: $x ${sgn(-h)} > 0$, so $x > ${h}$.` };
    }
    if (op === 'domain-range') {
        const a = ri(rng, 2, 6);
        if (rng() < 0.5) {
            // y = √(a² − x²): domain −a ≤ x ≤ a, range 0 ≤ y ≤ a
            const wantRange = rng() < 0.5;
            const lead = wantRange
                ? rc(rng, ['State the *range* of', 'What is the *range* of', 'Find the *range* of'])
                : rc(rng, ['State the *domain* of', 'What is the *domain* of', 'Find the *domain* of']);
            return { clue: `${lead} $f(x) = \\sqrt{${a * a} - x^2}$${lead.startsWith('What') ? '?' : '.'}`,
                answer: wantRange ? `0<=y<=${a}` : `-${a}<=x<=${a}`,
                answerDisplay: wantRange ? `$0 \\le y \\le ${a}$` : `$-${a} \\le x \\le ${a}$`,
                worked: wantRange ? `The semicircle reaches from $0$ up to $${a}$.` : `Need $${a * a} - x^2 \\ge 0 \\Rightarrow -${a} \\le x \\le ${a}$.`,
                diagram: { type: 'semicircle', a } };
        }
        // y = 1/(x − h): domain x ≠ h, range y ≠ 0
        const h = ri(rng, -4, 4);
        return { clue: rc(rng, [`State the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`, `What is the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$?`,
                `Find the *domain* of $f(x) = \\dfrac{1}{x ${sgn(-h)}}$.`]),
            answer: `x≠${h}`, answerDisplay: `$x \\ne ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so $x \\ne ${h}$.`,
            diagram: { type: 'hyperbola', a: 1, h, k: 0 } };
    }

    if (op === 'circle' && diff === 'Easy') {
        // one direct step: read the centre, or take the root of r², from (x−h)²+(y−k)²=r²
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), r = ri(rng, 2, 6);
        const eq = `(x ${sgn(-h)})^2 + (y ${sgn(-k)})^2 = ${r * r}`;
        if (rng() < 0.5) {
            return { clue: rc(rng, [`State the *centre* of the circle $${eq}$.`, `Write down the centre of the circle $${eq}$.`]),
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `The equation is $(x - h)^2 + (y - k)^2 = r^2$, so the centre is $(${h}, ${k})$.` };
        }
        return { clue: rc(rng, [`Find the *radius* of the circle $${eq}$.`, `What is the radius of the circle $${eq}$?`]),
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `$r^2 = ${r * r}$, so $r = \\sqrt{${r * r}} = ${r}$.` };
    }
    if (op === 'circle' && diff === 'Hard') {
        // an extra step: the constant F from centre and radius, or r² from a point on the circle
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4);
        if (rng() < 0.5) {
            const r = ri(rng, 2, 6), F = h * h + k * k - r * r;
            return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and radius $${r}$. Its equation is $x^2 + y^2 + Dx + Ey + F = 0$. Find $F$.`,
                    `The circle with centre $(${h}, ${k})$ and radius $${r}$ is written as $x^2 + y^2 + Dx + Ey + F = 0$. Find the value of $F$.`]),
                answer: String(F), answerDisplay: `$${F}$`,
                worked: `$F = h^2 + k^2 - r^2 = (${h})^2 + (${k})^2 - ${r * r} = ${F}$.` };
        }
        const dx = rc(rng, [-3, -2, -1, 1, 2, 3]), dy = ri(rng, -3, 3);
        const px = h + dx, py = k + dy, R2 = dx * dx + dy * dy;
        return { clue: rc(rng, [`A circle has centre $(${h}, ${k})$ and passes through $(${px}, ${py})$. Find $r^2$.`,
                `The circle with centre $(${h}, ${k})$ passes through the point $(${px}, ${py})$. What is the value of $r^2$?`]),
            answer: String(R2), answerDisplay: `$${R2}$`,
            worked: `$r^2 = (${px} - (${h}))^2 + (${py} - (${k}))^2 = ${dx * dx} + ${dy * dy} = ${R2}$.` };
    }
    if (op === 'circle') {
        // (x−h)² + (y−k)² = r² ⇒ x²+y²+Dx+Ey+F=0
        const h = ri(rng, -4, 4), k = ri(rng, -4, 4), r = ri(rng, 2, 6);
        const D = -2 * h, E = -2 * k, F = h * h + k * k - r * r;
        const eqn = `${polyStr([[1, 'x^2'], [1, 'y^2'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
        const diagram = { type: 'coord-circle', h, k, r };
        if (rng() < 0.5) {
            return { clue: `Find the *centre* of the circle $${eqn}$ (complete the square).`,
                answer: `(${h},${k})`, answerDisplay: `$(${h}, ${k})$`,
                worked: `Centre $= (-\\tfrac{D}{2}, -\\tfrac{E}{2}) = (${h}, ${k})$.`, diagram };
        }
        return { clue: `Find the *radius* of the circle $${eqn}$ (complete the square).`,
            answer: String(r), answerDisplay: `$${r}$`,
            worked: `$r = \\sqrt{(\\tfrac{D}{2})^2 + (\\tfrac{E}{2})^2 - F} = \\sqrt{${h * h} + ${k * k} - (${F})} = ${r}$.`, diagram };
    }

    if (op === 'hyperbola' && diff === 'Easy') {
        // one direct step: the vertical asymptote is where the denominator is zero
        const a = ri(rng, 1, 4), h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        return { clue: rc(rng, [`State the *vertical asymptote* of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`,
                `What is the equation of the vertical asymptote of $y = \\dfrac{${a}}{x ${sgn(-h)}}$?`,
                `Find the *vertical asymptote* of $y = \\dfrac{${a}}{x ${sgn(-h)}}$.`]),
            answer: `x=${h}`, answerDisplay: `$x = ${h}$`,
            worked: `The denominator is zero at $x = ${h}$, so the vertical asymptote is $x = ${h}$.` };
    }
    if (op === 'hyperbola' && diff === 'Hard') {
        // reverse: a point on the curve fixes the unknown a (substitute, then solve)
        const d = rc(rng, [-3, -2, -1, 1, 2, 3]), q = ri(rng, 1, 4);
        const h = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), k = rc(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
        const a = d * q, x0 = h + d, y0 = q + k;
        const body = `\\dfrac{a}{x ${sgn(-h)}} ${sgn(k)}`, pt = `(${x0}, ${y0})`;
        return { clue: rc(rng, [`The curve $y = ${body}$ passes through $${pt}$. Find $a$.`,
                `Find $a$ if $y = ${body}$ passes through $${pt}$.`,
                `The point $${pt}$ lies on $y = ${body}$. Find the value of $a$.`,
                `Given that $y = ${body}$ passes through $${pt}$, find $a$.`]),
            answer: String(a), answerDisplay: `$a = ${a}$`,
            worked: `Substitute $(${x0}, ${y0})$: $${y0} ${sgn(-k)} = \\dfrac{a}{${d}}$, so $a = ${q} \\times (${d}) = ${a}$.` };
    }
    // hyperbola y = a/(x − h) + k: asymptotes x = h, y = k
    const a = ri(rng, 1, 6), h = ri(rng, -4, 4), k = ri(rng, -4, 4);
    const wantV = rng() < 0.5;
    const body = `\\dfrac{${a}}{x ${sgn(-h)}} ${sgn(k)}`;
    return { clue: `State the *${wantV ? 'vertical' : 'horizontal'} asymptote* of $y = ${body}$.`,
        answer: wantV ? `x=${h}` : `y=${k}`,
        answerDisplay: wantV ? `$x = ${h}$` : `$y = ${k}$`,
        worked: wantV ? `Vertical asymptote where the denominator is zero: $x = ${h}$.` : `Horizontal asymptote at the vertical shift: $y = ${k}$.`,
        diagram: { type: 'hyperbola', a, h, k } };
}

const GENERATORS = {
    'Integers':                 genIntegers,
    'Decimals':                 genDecimals,
    'Rounding':                 genRounding,
    'Fractions':                genFractions,
    'Percentages':              genPercentages,
    'Algebra':                  genAlgebra,
    'Geometry':                 genGeometry,
    'Statistics':               genStatistics,
    'Financial Maths':          genFinancial,
    'Trigonometry':             genTrigonometry,
    'Non-linear Relationships': genNonLinear,
    'Probability':              genProbability,
    'Ratios & Rates':           genRatiosRates,
    // 2022-syllabus focus areas (additive — see comment near SUB_OPS)
    'Indices':                          genIndices,
    'Algebraic Indices':                genAlgebraicIndices,
    'Equations':                        genEquations,
    'Linear Relationships':             genLinear,
    'Properties of Geometrical Figures': genProperties,
    'Variation & Rates of Change':      genVariation,
    // Measurement & Space focus areas (NESA structure). Area / Pythagoras
    // reuse the geometry engine; Length / Volume / Time are standalone.
    'Length':                           genLength,
    'Area':                             genArea,
    'Volume':                           genVolume,
    'Time':                             genTime,
    "Pythagoras' Theorem":              genPythagoras,
    // Statistics & Probability focus areas
    'Data Classification and Visualisation': genDataViz,
    // Stage 5 Path new topics
    'Networks':                 genNetworks,
    'Polynomials':              genPolynomials,
    'Logarithms':               genLogarithms,
    'Functions':                genFunctions,
};

// Map generator sub-topic → clue bank topic field
const TOPIC_MAP = {
    'Integers':                 'Number',
    'Decimals':                 'Number',
    'Rounding':                 'Number',
    'Fractions':                'Number',
    'Percentages':              'Number',
    'Algebra':                  'Algebra',
    'Geometry':                 'Geometry',
    'Statistics':               'Statistics',
    'Financial Maths':          'Financial Maths',
    'Trigonometry':             'Trigonometry',
    'Non-linear Relationships': 'Algebra',
    'Probability':              'Probability',
    'Ratios & Rates':           'Number',
    'Indices':                          'Algebra',
    'Algebraic Indices':                'Algebra',
    'Equations':                        'Algebra',
    'Linear Relationships':             'Algebra',
    'Properties of Geometrical Figures': 'Geometry',
    'Variation & Rates of Change':      'Algebra',
    'Length':                           'Geometry',
    'Area':                             'Geometry',
    'Volume':                           'Geometry',
    'Time':                             'Geometry',
    "Pythagoras' Theorem":              'Geometry',
    'Data Classification and Visualisation': 'Statistics',
    'Networks':                 'Algebra',
    'Polynomials':              'Algebra',
    'Logarithms':               'Algebra',
    'Functions':                'Algebra',
};

// ---- Stated rounding -------------------------------------------------------
// A decimal answer must say how it was rounded: a student cannot match a key
// that was rounded without being told the accuracy. Topics whose answers are
// rounded (money, rates, trig, statistics and the like) pass through
// _stateRounding(): when the answer is a decimal and the clue states no accuracy,
// the clue gets "Give your answer to the nearest cent." (money) or
// "Give your answer to n decimal place(s)." (n = the key's decimal places).
// Clue-specific wording (a whole-number rounding, a trig reverse calculation)
// is written in its generator instead.
const STATED_ROUNDING = /nearest|decimal place|d\.p\.|significant figure|s\.f\.|correct to|whole number/i;
const ROUNDING_TOPICS = ['Financial Maths', 'Trigonometry', 'Ratios & Rates', 'Statistics',
    'Volume', "Pythagoras' Theorem", 'Equations', 'Linear Relationships',
    'Variation & Rates of Change', 'Logarithms'];

// Trig side questions use a Pythagorean triple with the angle rounded to 1 d.p., so the
// side they ask for is the exact length rounded to a whole number: say so in the clue.
function _toNearestWhole(clue) {
    const base = clue.replace(/\s+$/, '');
    return `${/[.?!:]$/.test(base) ? base : base + '.'} Give your answer to the nearest whole number.`;
}

function _stateRounding(q) {
    if (!q || typeof q.clue !== 'string' || q.answer == null) return q;
    const dp = String(q.answer).match(/\d\.(\d+)/);
    if (!dp || STATED_ROUNDING.test(q.clue) || /\n\([A-D]\) /.test(q.clue)) return q;
    if (/\\sqrt|surd/.test(String(q.answerDisplay || ''))) return q;       // an exact surd, not a rounded value
    const money = /\\\$/.test(q.clue) || /\$/.test(String(q.answerDisplay || ''));
    const note = money && dp[1].length <= 2
        ? 'Give your answer to the nearest cent.'
        : `Give your answer to ${dp[1].length} decimal place${dp[1].length === 1 ? '' : 's'}.`;
    const base = q.clue.replace(/\s+$/, '');
    return { ...q, clue: `${/[.?!:]$/.test(base) ? base : base + '.'} ${note}` };
}

const ALL_SUBTOPICS = Object.keys(GENERATORS);

/**
 * Generate maths questions.
 * @param {object} opts
 * @param {string}  opts.subTopic    - 'All' | any key of GENERATORS
 * @param {string}  opts.difficulty  - 'All' | 'Easy' | 'Medium' | 'Hard'
 * @param {number}  opts.count       - number of questions to generate
 * @param {number}  [opts.seed]      - optional seed (uses Date.now() if omitted)
 * @param {object}  [opts.subOpsFilter] - { topic: [allowedOpKeys] } or null for all
 * @param {string}  [opts.stage]     - 'Stage 4' | 'Stage 5' (default 'Stage 4')
 * @param {boolean} [opts.includePath] - include Stage 5 Path ops (default false)
 * @returns {Array} clue bank items
 */
// A precision stated in the clue ("to 1 d.p.", "correct to 2 decimal places") fixes the
// decimals every number in the displayed answer must show, trailing zeros included:
// 16 cm -> 16.0 cm, 3.5 -> 3.50. Numbers inside maths powers, subscripts or braces
// (x^2, \frac{3}{4}) are left alone.
function _applyStatedDp(clue, display) {
    const m = String(clue).match(/\b(\d+)\s*(?:d\.p\.|decimal places?)/i);
    if (!m || display == null) return display;
    const dp = Number(m[1]);
    return String(display).replace(/(?<![A-Za-z_^{\\.\d])-?\d+(?:\.\d+)?(?!\d)/g,
        (tok) => fixedHU(Number(tok), dp));
}

export function generateMathsQuestions({ subTopic = 'All', subTopics = null, subOpsFilter = null, difficulty = 'All', count = 10, seed, showFormulas, stage = 'Stage 4', includePath = false, avoidKeys = null } = {}) {
    const rng = mulberry32(seed != null ? seed : Date.now());
    resetFresh();   // context variety is per worksheet

    // subTopics array takes priority over subTopic string
    let subtopics;
    if (subTopics && subTopics.length > 0) {
        subtopics = subTopics.filter(t => GENERATORS[t]);
        if (subtopics.length === 0) subtopics = ALL_SUBTOPICS;
    } else {
        subtopics = subTopic === 'All' ? ALL_SUBTOPICS : [subTopic];
    }

    // Filter to topics that have at least one op available for the current stage.
    // Stage 4 review ops (Stage 5 only) count only when named in subOpsFilter.
    subtopics = subtopics.filter(t => {
        const ops = SUB_OPS[t];
        if (!ops) return false;
        const named = subOpsFilter?.[t] || [];
        return ops.some(op => isSubOpAllowed(op, stage, includePath, named.includes(op.key)));
    });

    const diffs = difficulty === 'All' ? ['Easy', 'Medium', 'Hard'] : [difficulty];

    // Build a balanced topic plan: cycle through shuffled topics so every
    // topic appears roughly equally — avoids 4× rounding with 0× algebra.
    function shuffled(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    const topicPlan = [];
    if (subtopics.length === 0) return [];
    while (topicPlan.length < count) topicPlan.push(...shuffled(subtopics));

    const results = [];
    const seenClues = new Set();
    // Maths key + answer of each accepted question. `avoidKeys` holds the keys of
    // questions already printed elsewhere in the same export (other sets), so the
    // batch does not repeat a template.
    const seenRepeatKeys = new Set(avoidKeys || []);
    const shapeCount = {};
    // Variety floor: at most 3 questions per "shape" (clue with digits
    // wildcarded) per set, so one template can't dominate a page. 3 balances
    // variety against generation failures for topics whose enabled sub-ops
    // produce few distinct templates.
    const MAX_SAME_SHAPE = 3;
    let attempts = 0;
    let planIdx = 0;
    const maxAttempts = count * 20;

    while (results.length < count && attempts < maxAttempts) {
        attempts++;
        // Advance planIdx on every attempt so a failing topic doesn't block the whole run
        const st = topicPlan[planIdx % topicPlan.length];
        planIdx++;
        const diff = rc(rng, diffs);
        const gen = GENERATORS[st];
        if (!gen) continue;

        // Compute stage-allowed keys for this topic. A Stage 4 review op is
        // allowed only when the caller names it in subOpsFilter.
        const userFilter = subOpsFilter?.[st] || null;
        const stageAllowedKeys = (SUB_OPS[st] || [])
            .filter(op => isSubOpAllowed(op, stage, includePath, !!userFilter?.includes(op.key)))
            .map(op => op.key);

        // Intersect with user's sub-op filter if present.
        // Always pass an explicit list (never null) so wrappers don't
        // mis-detect "no filter" as "S4-only" for Stage 5 topics.
        const allowedOps = userFilter
            ? userFilter.filter(k => stageAllowedKeys.includes(k))
            : stageAllowedKeys;
        if (allowedOps.length === 0) continue;

        let q = null;
        let pickedKey = null;
        try {
            // Pick one allowed op first, uniformly and in canonical (teaching)
            // order, so every ticked op gets a fair share of the page whatever
            // the generator's internal weighting, and tick order never changes
            // a seed's output. Then:
            // - exam-style variants (generators/exam/): an exclusive op (one the
            //   topic's own generator does not know) always routes to its exam
            //   generator; an extra variant of an existing op does so
            //   EXAM_SHARE of the time;
            // - otherwise the topic's own generator makes a question for that op;
            // - if it has nothing at this difficulty, the exam variant gets a
            //   second chance, so a difficulty only the exam module covers
            //   still fills the page.
            const key = rc(rng, stageAllowedKeys.filter(k => allowedOps.includes(k)));
            pickedKey = key;
            const entry = EXAM_OPS[st]?.[key] || null;
            let examTried = false;
            if (entry && (entry.exclusive || rng() < EXAM_SHARE)) { examTried = true; q = entry.fn(rng, diff, { stage }); }
            if (!q && !entry?.exclusive) q = gen(rng, diff, [key], { showFormulas, stage, includePath });
            if (!q && entry && !examTried) q = entry.fn(rng, diff, { stage });
        } catch (e) { console.error(e); continue; }
        if (!q) continue;
        if (ROUNDING_TOPICS.includes(st)) q = _stateRounding(q);

        // Normalise how maths reads (no "1x", no "+ -3") before duplicate / shape checks.
        q.clue = endPunct(tidyMath(q.clue));
        if (q.answerDisplay) q.answerDisplay = _applyStatedDp(q.clue, tidyMath(String(q.answerDisplay)));
        if (q.worked) q.worked = dropRepeatedSteps(tidyMath(q.worked));
        if (typeof q.answer === 'string' && q.answer.includes('$')) q.answer = tidyMath(q.answer);

        const ans = String(q.answer);
        const displayStr = _settleAnswerUnit(q.clue, _applyStatedDp(q.clue, String(q.answerDisplay || ans)));
        if (!ans || displayStr.length > 60 || ans === 'NaN' || ans === 'Infinity' || ans === '-Infinity') continue;

        if (seenClues.has(q.clue)) continue;

        // Same maths and same answer as a question already on the page (e.g.
        // "Evaluate $5^0$" and "Find the value of $5^0$"): redraw. Bounded by
        // maxAttempts, so a small pool yields a shorter page instead of looping.
        const rk = repeatKey({ clue: q.clue, answer: ans, answerDisplay: displayStr, diagram: q.diagram });
        if (rk != null && seenRepeatKeys.has(rk)) continue;

        const shape = q.clue.replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');
        shapeCount[shape] = (shapeCount[shape] || 0) + 1;
        if (shapeCount[shape] > MAX_SAME_SHAPE) continue;

        seenClues.add(q.clue);
        if (rk != null) seenRepeatKeys.add(rk);
        results.push({
            id: 'gen_' + results.length + '_' + (seed || Date.now()),
            topic: st,                          // the topic the user selected (SUB_OPS key)
            category: TOPIC_MAP[st] || 'Number', // colour group for the sheet's topic pill
            difficulty: diff,
            clue: q.clue || '',
            answer: ans,
            answerDisplay: displayStr,
            notes: st,
            subOp: pickedKey,
            diagram: q.diagram || null,
            worked: q.worked || null,
            unit: q.unit || null,
            ...noWorkingField(q),
        });
    }

    results._requested = count;
    results._failCount = count - results.length;
    return results;
}

/**
 * Carries a generator's `noWorking: true` flag onto the dispatcher's question
 * record. The field is spread in only when set, so other records are unchanged.
 * noWorking means the question needs no working area (PDF and preview).
 */
export function noWorkingField(q) {
    return q && q.noWorking ? { noWorking: true } : {};
}

export { ALL_SUBTOPICS };
