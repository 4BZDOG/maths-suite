// generators/topics/algebra/inequalities.js — linear inequalities in one letter (MA5-EQU-P-01), for Equations: inequalities.
// Easy keeps the sign the right way round. Medium divides by a negative number, opens a bracket or comes from a short
// story. Hard has two ends, letters on both sides, a fraction with a negative coefficient, or asks for whole numbers.

import { rc, ri } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { nonZero } from '../../shared/number.js';
import { fracTex, number, word } from '../../shared/answers.js';
import { letter, plus, product, signed, tex } from '../../shared/expressions.js';
import { FLIP, SIGNS, TEX, claim, oneEnd, strict, twoEnds, undo, up } from '../../shared/inequalities.js';

const attempt = firstOf(200);
const line = (v, a, b = 0) => ({ [v]: a, '': b });
const LEADS = ['Solve:', 'Solve the inequality:', 'Find all the solutions:', 'Solve this inequality:'];
const ask = (rng, body) => `${rc(rng, LEADS)}\n$${body}$`;
/** The working once the letters are on both sides: cv is taken away, which leaves kv + b r d. */
const gather = (v, c, k, b, r, d) => `Subtract $${tex(line(v, c))}$: ${k < 0 ? `$${claim(line(v, k, b), r, d)}$. ` : ''}${undo(v, k, b, r, d)}`;
/** b − av, with the number first. */
const from = (b, a, v) => `${b} - ${a === 1 ? '' : a}${v}`;

const kinds = {
    Easy: [
        function addOn(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -6, 9), b = nonZero(rng, -9, 12);
            return x + b ? { clue: ask(rng, claim(line(v, 1, b), r, x + b)), ...oneEnd(v, r, x), worked: undo(v, 1, b, r, x + b) } : null;
        },
        function timesOnly(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -6, 9), a = ri(rng, 2, 9);
            return { clue: ask(rng, claim(line(v, a), r, a * x)), ...oneEnd(v, r, x), worked: `Divide both sides by $${a}$: $${claim(v, r, x)}$` };
        },
        function dividedBy(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), k = nonZero(rng, -5, 9), a = ri(rng, 2, 9);
            return { clue: ask(rng, claim(`\\dfrac{${v}}{${a}}`, r, k)), ...oneEnd(v, r, a * k), worked: `Multiply both sides by $${a}$: $${claim(v, r, a * k)}$` };
        },
        function twoSteps(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = ri(rng, 1, 9), a = ri(rng, 2, 6), b = nonZero(rng, -9, 12), c = a * x + b;
            return c > 0 ? { clue: ask(rng, claim(line(v, a, b), r, c)), ...oneEnd(v, r, x), worked: undo(v, a, b, r, c) } : null;
        },
        function inWords(rng) {
            const v = letter(rng), x = ri(rng, 2, 12), b = ri(rng, 3, 15), most = rng() < 0.5, r = most ? '≤' : '≥';
            return {
                clue: `When $${b}$ is added to a number $${v}$, the answer is at ${most ? 'most' : 'least'} $${x + b}$. ${rc(rng, [`Write an inequality for $${v}$ and solve it.`, `What values can $${v}$ have?`])}`,
                ...oneEnd(v, r, x), worked: undo(v, 1, b, r, x + b),
            };
        },
    ],
    Medium: [
        function negative(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -6, 9), a = ri(rng, 1, 6), b = ri(rng, 1, 15), c = b - a * x;
            return c ? { clue: ask(rng, claim(from(b, a, v), r, c)), ...oneEnd(v, FLIP[r], x), worked: undo(v, -a, b, r, c) } : null;
        },
        function negativeOnly(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -8, 9), a = ri(rng, 2, 9), split = rng() < 0.4;
            const c = split ? -x : -a * x;
            return split
                ? { clue: ask(rng, claim(`-\\dfrac{${v}}{${a}}`, r, c)), ...oneEnd(v, FLIP[r], a * x), worked: `Multiply both sides by $-${a}$, which reverses the sign: $${claim(v, FLIP[r], a * x)}$` }
                : { clue: ask(rng, claim(line(v, -a), r, c)), ...oneEnd(v, FLIP[r], x), worked: `Divide both sides by $-${a}$, which reverses the sign: $${claim(v, FLIP[r], x)}$` };
        },
        function bracket(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -5, 9), a = ri(rng, 2, 6), b = nonZero(rng, -8, 8), c = a * (x + b);
            return c ? { clue: ask(rng, claim(product(a, line(v, 1, b)), r, c)), ...oneEnd(v, r, x), worked: `Divide both sides by $${a}$: ${undo(v, 1, b, r, c / a)}` } : null;
        },
        function shared(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), k = nonZero(rng, -4, 8), a = ri(rng, 2, 6), b = nonZero(rng, -9, 9), c = k + b;
            return c ? { clue: ask(rng, claim(`\\dfrac{${v}}{${a}} ${signed(b)}`, r, c)), ...oneEnd(v, r, a * k), worked: `$${claim(`\\frac{${v}}{${a}}`, r, `${c} ${signed(-b)} = ${k}`)}$, so $${claim(v, r, a * k)}$` } : null;
        },
        function budget(rng) {
            const [who, thing, one, things, price, fee] = rc(rng, [
                ['Kai', 'a book', 'pen', 'pens', [2, 4], [12, 25]], ['Zara', 'a ticket', 'ride', 'rides', [3, 7], [10, 20]],
                ['Noah', 'a pizza', 'drink', 'drinks', [3, 5], [14, 24]], ['Priya', 'a bus fare', 'game', 'games', [4, 9], [4, 9]]]);
            const p = ri(rng, ...price), f = ri(rng, ...fee), n = ri(rng, 3, 9), B = p * n + f;
            return B % 5 === 0 ? {
                clue: `${who} has $\\$${B}$ to spend on ${thing} for $\\$${f}$ and some ${things} at $\\$${p}$ each. ${rc(rng, [`Write and solve an inequality for the number of ${things}, $n$.`, `Solve an inequality to find how many ${things}, $n$, ${who} can buy.`])}`,
                ...oneEnd('n', '≤', n), worked: `Each ${one} costs $\\$${p}$, so ${undo('n', p, f, '≤', B)}`,
            } : null;
        },
    ],
    Hard: [
        function between(rng) {
            const v = letter(rng), a = ri(rng, 2, 5), b = nonZero(rng, -9, 9), lo = ri(rng, -4, 4), hi = lo + ri(rng, 2, 6), [r, s] = [rc(rng, ['<', '≤']), rc(rng, ['<', '≤'])], [P, Q] = [a * lo + b, a * hi + b];
            return {
                clue: ask(rng, `${P} ${TEX[r]} ${tex(line(v, a, b))} ${TEX[s]} ${Q}`), ...twoEnds(lo, r, v, s, hi),
                worked: `${b > 0 ? `Subtract $${b}$` : `Add $${-b}$`}: $${a * lo} ${TEX[r]} ${a}${v} ${TEX[s]} ${a * hi}$. Divide by $${a}$: $${lo} ${TEX[r]} ${v} ${TEX[s]} ${hi}$`,
            };
        },
        function betweenNegative(rng) {
            const v = letter(rng), a = ri(rng, 2, 4), b = ri(rng, 1, 12), lo = ri(rng, -4, 4), hi = lo + ri(rng, 2, 6), [r, s] = [rc(rng, ['<', '≤']), rc(rng, ['<', '≤'])], [P, Q] = [b - a * hi, b - a * lo];
            return {
                clue: ask(rng, `${P} ${TEX[r]} ${from(b, a, v)} ${TEX[s]} ${Q}`), ...twoEnds(lo, s, v, r, hi),
                worked: `Subtract $${b}$: $${-a * hi} ${TEX[r]} -${a}${v} ${TEX[s]} ${-a * lo}$. Dividing by $-${a}$ reverses both signs, so $${lo} ${TEX[s]} ${v} ${TEX[r]} ${hi}$`,
            };
        },
        function bothSides(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -6, 8), a = ri(rng, 1, 7), c = ri(rng, 1, 7), b = nonZero(rng, -9, 12), d = (a - c) * x + b, k = a - c;
            if (!k || !d || Math.abs(d) > 30) return null;
            const flips = k < 0, [L, R] = [line(v, a, b), line(v, c, d)];
            return {
                clue: ask(rng, claim(L, r, R)), ...oneEnd(v, flips ? FLIP[r] : r, x),
                worked: gather(v, c, k, b, r, d),
            };
        },
        function bothBrackets(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -5, 8), a = ri(rng, 2, 6), c = ri(rng, 2, 6), b = nonZero(rng, -6, 6), top = a * (x + b), d = top / c - x, k = a - c;
            if (!k || !d || d === b || !Number.isInteger(d) || Math.abs(d) > 12) return null;
            return {
                clue: ask(rng, `${product(a, line(v, 1, b))} ${TEX[r]} ${product(c, line(v, 1, d))}`), ...oneEnd(v, k < 0 ? FLIP[r] : r, x),
                worked: `Expand: $${claim(line(v, a, a * b), r, line(v, c, c * d))}$. ${gather(v, c, k, a * b, r, c * d)}`,
            };
        },
        function overNumber(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -5, 9), a = ri(rng, 2, 5), n = ri(rng, 2, 5), b = ri(rng, 1, 15), k = (b - a * x) / n;
            if (!k || !Number.isInteger(k)) return null;
            return {
                clue: ask(rng, claim(`\\dfrac{${from(b, a, v)}}{${n}}`, r, k)), ...oneEnd(v, FLIP[r], x),
                worked: `Multiply by $${n}$: $${claim(from(b, a, v), r, n * k)}$. ${undo(v, -a, b, r, n * k)}`,
            };
        },
        function howMany(rng) {
            const v = letter(rng), a = ri(rng, 2, 4), b = nonZero(rng, -9, 9), lo = ri(rng, -4, 3), hi = lo + ri(rng, 3, 6), [r, s] = [rc(rng, ['<', '≤']), rc(rng, ['<', '≤'])], first = lo + strict(r), last = hi - strict(s);
            const all = Array.from({ length: last - first + 1 }, (_, i) => first + i), count = rng() < 0.5, set = `${a * lo + b} ${TEX[r]} ${tex(line(v, a, b))} ${TEX[s]} ${a * hi + b}`;
            if (all.length < 3) return null;
            return {
                clue: count ? rc(rng, [`How many integers $${v}$ satisfy $${set}$?`, `Count the integer solutions of $${set}$.`]) : `List the integers $${v}$ that satisfy $${set}$.`,
                ...(count ? number(all.length) : { ...word(all.join(', ')), answerDisplay: `$${all.join(', ')}$` }),
                worked: `$${a * lo} ${TEX[r]} ${a}${v} ${TEX[s]} ${a * hi}$, so $${lo} ${TEX[r]} ${v} ${TEX[s]} ${hi}$. The integers are $${all.join(', ')}$${count ? `, which is $${all.length}$ integers` : ''}`,
            };
        },
        function limit(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), x = nonZero(rng, -5, 9), a = ri(rng, 2, 5), b = ri(rng, 2, 20), spare = ri(rng, 1, a - 1), s = FLIP[r];
            // the end of the set is not a whole number, so the last integer has to be chosen
            const c = up(s) ? b - a * x + spare : b - a * x - spare, end = (b - c) / a, w = up(s) ? 'smallest' : 'largest';
            if (!c || Math.abs(c) > 25 || b === c || !(up(s) ? end < x : end > x)) return null;
            return {
                clue: rc(rng, [`What is the ${w} integer $${v}$ for which $${claim(from(b, a, v), r, c)}$?`, `Find the ${w} integer that satisfies $${claim(from(b, a, v), r, c)}$.`]),
                ...number(x), worked: `$${claim(line(v, -a), r, c - b)}$, so $${claim(v, s, fracTex(b - c, a))} ${a === 3 ? `\\approx ${end.toFixed(2)}` : `= ${end}`}$. The ${w} integer is $${x}$`,
            };
        },
        function plans(rng) {
            const [a, c] = [ri(rng, 2, 9), ri(rng, 2, 9)], x = ri(rng, 4, 15), f = 5 * ri(rng, 2, 9), g = f + (a - c) * x;
            if (a >= c || g < 3 || g % 1) return null;
            const [what, one] = rc(rng, [['gym', 'visit'], ['bike hire shop', 'hour'], ['phone plan', 'gigabyte'], ['printing shop', 'poster']]), cost = plus(line('n', a), { '': f });
            return {
                clue: `One ${what} charges $\\$${f}$ plus $\\$${a}$ per ${one}. Another charges $\\$${g}$ plus $\\$${c}$ per ${one}. ${rc(rng, [`For which numbers of ${one}s, $n$, is the first one cheaper?`, `Write and solve an inequality to find when the first one costs less. Let $n$ be the number of ${one}s.`])}`,
                ...oneEnd('n', '>', x), worked: `$${claim(cost, '<', line('n', c, g))}$. ${gather('n', c, a - c, f, '<', g)}`,
            };
        },
    ],
};

export function inequality(rng, diff) {
    const make = rc(rng, kinds[diff] || kinds.Medium);
    return attempt(() => make(rng));
}
