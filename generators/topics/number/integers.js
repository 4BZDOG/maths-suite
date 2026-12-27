// =============================================================
// generators/topics/number/integers.js
// Integers: ordering, the four operations, BODMAS and directed numbers in
// context. genIntegersHard holds the Hard forms.
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3a).
// =============================================================

import { BODMAS_VERBS, CALC_VERBS, DIV_VERBS, MULT_VERBS, _P, _are, moneyAnswer, pickName, rc, rcFresh, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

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
            const shown = /°C/.test(clue) ? `$${ans}$°C` : (ans < 0 ? `$-\\$${-ans}$` : `$\\$${ans}$`);
            return { clue, answer: String(ans), answerDisplay: shown, worked: `$-${p} + ${q} - ${r} = ${ans}$` };
        }
        if (form === 2) {
            const ans = q - p;
            const who = rc(rng, ['Sam', 'Ava']);
            const why = `${who} treated $+${q}$ as $-${q}$`;
            return {
                clue: who === 'Sam'
                    ? `Sam says $-${p} + ${q} = ${-p - q}$. Explain Sam's mistake, then give the correct answer.`
                    : `Ava says $-${p} + ${q} = ${-p - q}$. Explain Ava's mistake, then find the correct answer.`,
                answer: String(ans),
                // The key answers both parts: the mistake, then the correct value.
                answerDisplay: `$${ans}$ (${why})`,
                worked: `${why}: $-${p} + ${q} = ${ans}$`,
            };
        }
        if (form === 3) {
            let A = q - p;
            let s = ri(rng, 2, 60), t = ri(rng, 2, 60);
            if (A === s - t) t += 1;
            const B = s - t;
            const max = Math.max(A, B);
            const Bstr = `${s} - ${t}`;
            return {
                clue: rc(rng, [
                    `Which is larger: $A = -${p} + ${q}$ or $B = ${Bstr}$? Give the value of the larger one.`,
                    `Compare $A = -${p} + ${q}$ with $B = ${Bstr}$. Which is greater, and what is its value?`,
                ]),
                answer: String(max),
                worked: `Compare $${A}$ and $${B}$: the larger is $${max}$`,
            };
        }
        const ans = q - p - r;
        return {
            clue: rc(rng, [
                `A lift starts on level $-${p}$ (below ground). It goes up ${q} levels, then down ${r} levels. Which level does it stop on?`,
                `A lift starts at level $-${p}$, below ground. It rises ${q} levels, then falls ${r} levels. Which level does it stop on?`,
            ]),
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
                answerDisplay: `$${a + b}$ (subtracting a negative adds)`,
                worked: `Subtracting a negative adds: $${a} - (-${b}) = ${a} + ${b} = ${a + b}$`,
            };
        }
        if (form === 2) {
            return {
                clue: `At night the temperature was $-${a}$°C. In the afternoon it was $${b}$°C. By how many degrees did it rise?`,
                answer: String(a + b), answerDisplay: `$${a + b}$°C`,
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
        const d = -ri(rng, 2, 60);
        return {
            clue: `What must be subtracted from $${a}$ to give $${d}$?`,
            answer: String(a - d),
            worked: `$x = ${a} - (${d}) = ${a - d}$`,
        };
    }
    if (op === '×') {
        const a = ri(rng, 2, 12), b = ri(rng, 2, 12), c = ri(rng, 2, 12);
        const form = ri(rng, 0, 5);
        if (form === 5) {
            return {
                clue: rc(rng, [
                    `Find the product $(-${a}) \\times (-${b}) \\times (-${c})$.`,
                    `Work out $(-${a}) \\times (-${b}) \\times (-${c})$, giving the sign of the answer.`,
                ]),
                answer: String(-a * b * c),
                worked: `$(-${a}) \\times (-${b}) = ${a * b}$, then $${a * b} \\times (-${c}) = ${-a * b * c}$`,
            };
        }
        if (form === 0) {
            return {
                clue: rc(rng, [
                    `Sam says $(-${a}) \\times (-${b}) = ${-a * b}$. Explain the sign error, then give the correct answer.`,
                    `Alex says $(-${a}) \\times (-${b}) = ${-a * b}$. Explain what has gone wrong, then find the correct product.`,
                ]),
                answer: String(a * b),
                answerDisplay: `$${a * b}$ (two negatives multiply to a positive)`,
                worked: `Two negatives make a positive: $(-${a}) \\times (-${b}) = ${a * b}$`,
            };
        }
        if (form === 1) {
            const x = ri(rng, 2, 30);
            return {
                clue: rc(rng, [
                    `What number multiplied by $(-${a})$ gives $${-a * x}$?`,
                    `What number multiplied by $(-${a})$ gives $${-a * x}$, as a whole number?`,
                ]),
                answer: String(x),
                worked: `$${-a * x} \\div (-${a}) = ${x}$`,
            };
        }
        if (form === 2) {
            return {
                clue: rc(rng, [
                    `The temperature drops by ${a}°C every hour for ${b} hours. What is the total change in temperature?`,
                    `Each hour for ${b} hours, the temperature falls by ${a}°C. What is the total change in temperature?`,
                ]),
                answer: String(-a * b), answerDisplay: `$${-a * b}$°C`,
                worked: `$-${a} \\times ${b} = ${-a * b}$`,
            };
        }
        if (form === 3) {
            return {
                clue: rc(rng, [
                    `Find the product $(-${a}) \\times ${b} \\times (-${c})$.`,
                    `Calculate $(-${a}) \\times ${b} \\times (-${c})$.`,
                ]),
                answer: String(a * b * c),
                worked: `$(-${a}) \\times ${b} = ${-a * b}$, then $${-a * b} \\times (-${c}) = ${a * b * c}$`,
            };
        }
        return {
            clue: rc(rng, [
                `Evaluate $(-${a})^2 \\times (-${b})$.`,
                `Work out $(-${a})^2 \\times (-${b})$.`,
            ]),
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
                answer: String(-a), answerDisplay: (-a < 0 ? `$-\\$${a}$` : `$\\$${-a}$`),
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
            answerDisplay: `$${a + b * c}$ (multiply before adding)`,
            worked: `Multiplication first: $${a} + ${b} \\times ${c} = ${a} + ${b * c} = ${a + b * c}$`,
        };
    }
    if (form === 2) {
        const s = ri(rng, 5, 12);
        return {
            clue: rc(rng, [
                `Evaluate $${s}^{2} - ${b} \\times (${c} + ${d})$`,
                `Work out $${s}^{2} - ${b} \\times (${c} + ${d})$.`,
            ]),
            answer: String(s * s - b * (c + d)),
            worked: `$${s}^{2} - ${b} \\times (${c} + ${d}) = ${s * s} - ${b * (c + d)} = ${s * s - b * (c + d)}$`,
        };
    }
    if (form === 3) {
        // Adult tickets cost more than child tickets; prices carry a dollar sign.
        const ad = Math.max(a, b) + 6, ch = Math.min(a, b);
        const tot = ad * c + ch * d;
        return {
            clue: rc(rng, [
                `Tickets cost $\\$${ad}$ each for adults and $\\$${ch}$ each for children. What is the total cost for $${c}$ adults and $${d}$ children?`,
                `Tickets cost $\\$${ad}$ each for adults and $\\$${ch}$ each for children. Work out the total cost for $${c}$ adults and $${d}$ children.`,
            ]),
            answer: String(tot), answerDisplay: `$\\$${tot}$`,
            worked: `$${ad} \\times ${c} + ${ch} \\times ${d} = ${ad * c} + ${ch * d} = ${tot}$`,
        };
    }
    return {
        clue: rc(rng, [
            `Work out $${a} \\times ${b} - ${c} \\times ${d} + ${e}$`,
            `Evaluate $${a} \\times ${b} - ${c} \\times ${d} + ${e}$`,
        ]),
        answer: String(a * b - c * d + e),
        worked: `$${a} \\times ${b} - ${c} \\times ${d} + ${e} = ${a * b} - ${c * d} + ${e} = ${a * b - c * d + e}$`,
    };
}

// Stage 4 integers are directed numbers, powers and order of operations. A positive one-step
// sum (17 + □ = 27, 28 ÷ 4) is Stage 2 work, so Easy and Medium redraw until one of these shows.
const DIRECTED = /(?:^|[\s$({\[=+×÷\\])-\s?\\?\$?\d|\^|below|temperature|depth|overdrawn/;
export function genIntegers(rng, diff, allowedOps) {
    let q = null;
    for (let tries = 0; tries < 80; tries++) {
        q = drawIntegers(rng, diff, allowedOps);
        if (!q || diff === 'Hard' || DIRECTED.test(q.clue) || String(q.answer).startsWith('-')) return q;
    }
    return q;
}

function drawIntegers(rng, diff, allowedOps) {
    const OP_MAP = { '+': 'add', '-': 'subtract', '×': 'multiply', '÷': 'divide', 'bodmas': 'bodmas' };
    let pool = diff === 'Easy' ? ['+', '-', '×', '÷'] : ['+', '-', '×', '÷', 'bodmas'];
    if (allowedOps) pool = pool.filter(op => allowedOps.includes(OP_MAP[op]));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);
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
            `Find the {{constraint:sum}} of $${a}$ and $${b}$`,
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
            `Find the difference between $${a}$ and $${b}$`,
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
            `Find the product of $${a}$ and $${b}$`,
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
            `Find the quotient of $${b * ans}$ and $${b}$`,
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
