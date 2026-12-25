// generators/exam/inequalityPictures.js — linear inequalities with a drawing (MA5-EQU-P-01).
// Extra variants of Equations: inequalities. The set of values is read from a number line, or the inequality comes
// from a tipped scale, a length, an angle, a graph, a budget or a mean.
// Easy has one step, Medium two steps or a set with two ends, and Hard a set built from two conditions, letters on
// both sides, a negative coefficient or a missing number.

import { pickName, ri, rc } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { nonZero } from '../shared/number.js';
import { number, word } from '../shared/answers.js';
import { polygonShape, straight } from '../shared/compoundShapes.js';
import { letter, signed, tex, turn, say } from '../shared/expressions.js';
import { FLIP, SIGNS, TEX, claim, oneEnd, strict, twoEnds, undo, up } from '../shared/inequalities.js';
import { bar, box, given, inScale } from '../shared/algebraShapes.js';

const attempt = firstOf(400);
const range = (n) => Array.from({ length: n }, (_, i) => i);
const line = (v, a, b = 0) => ({ [v]: a, '': b });
const table = (head, rows) => ({ type: 'table', essential: true, head, rows });
const angles = (span, parts) => ({ type: 'angle-parts', essential: true, span, parts });

const list = (from, to) => range(to - from + 1).map(i => from + i);

// ── Drawings ─────────────────────────────────────────────────────────────────
/** A number line from just below the ends of the set to just above, with every whole number marked. */
const numberLine = (lo, hi, sets) => ({ type: 'number-line', essential: true, from: lo, to: hi, step: 1, ranges: sets });
function ray(rng, n, r) {
    const k = ri(rng, 3, 5), lo = up(r) ? n - k : n - 9 + k;
    return numberLine(lo, lo + 9, [up(r) ? { from: n, to: null, open: [strict(r)] } : { from: null, to: n, open: [false, strict(r)] }]);
}
const stretch = (rng, a, r, s, b) => { const lo = a - ri(rng, 1, 2); return numberLine(lo, Math.max(b + 1, lo + 8), [{ from: a, to: b, open: [strict(r), strict(s)] }]); };
const tipped = (left, right, heavier) => ({ type: 'balance', essential: true, left, right, heavier });
/** The heavier pan is on the left or the right. */
const tip = (rng, heavy, light) => (rng() < 0.5 ? tipped(heavy, light, 'left') : tipped(light, heavy, 'right'));
const circleSays = (r, n) => `The circle at $${n}$ is ${strict(r) ? 'open, so' : 'filled, so'} $${n}$ is ${strict(r) ? 'not ' : ''}included`;

const kinds = {
    Easy: [
        function readRay(rng) {
            const v = letter(rng), r = rc(rng, SIGNS), n = ri(rng, -6, 8);
            return {
                clue: rc(rng, [`Write an inequality for the values of $${v}$ shown on this number line.`, `Which values of $${v}$ does this number line show? Write your answer as an inequality.`]),
                ...oneEnd(v, r, n), worked: `${circleSays(r, n)}. The arrow points to ${up(r) ? 'larger' : 'smaller'} numbers, so $${claim(v, r, n)}$`, diagram: ray(rng, n, r),
            };
        },
        function firstInteger(rng) {
            const r = rc(rng, SIGNS), n = ri(rng, -7, 7), x = strict(r) ? n + (up(r) ? 1 : -1) : n, w = up(r) ? 'smallest' : 'largest';
            return {
                clue: rc(rng, [`What is the ${w} integer in the set shown on this number line?`, `This number line shows the values of $x$ that solve an inequality. Find the ${w} integer solution.`]),
                ...number(x), worked: `${circleSays(r, n)}. The ${w} integer in the set is $${x}$`, diagram: ray(rng, n, r),
            };
        },
        function whichAreIn(rng) {
            const r = rc(rng, SIGNS), n = ri(rng, -4, 6), left = rc(rng, [0, 1, 3, 4]), shown = [n - ri(rng, 2, 3), n - 1, n, n + 1, n + ri(rng, 2, 4)].filter((_, i) => i !== left);
            const inside = shown.filter(x => ({ '<': x < n, '>': x > n, '≤': x <= n, '≥': x >= n }[r]));
            return {
                clue: `${rc(rng, ['Which of these numbers are in the set shown on the number line?', 'Choose every number that belongs to the set on this number line.'])} $${shown.join(', ')}$`,
                ...word(inside.join(', ')), answerDisplay: `$${inside.join(', ')}$`, worked: `${circleSays(r, n)}, and the arrow points to ${up(r) ? 'larger' : 'smaller'} numbers. In the set: $${inside.join(', ')}$`, diagram: ray(rng, n, r),
            };
        },
        function tippedOnce(rng) {
            const v = letter(rng), b = ri(rng, 2, 9), x = ri(rng, 2, 12), c = x + b;
            return {
                clue: rc(rng, [`This scale tips towards the box marked $${v}$. Write an inequality for the scale, then solve it.`, `The pan with the box is heavier. For which values of $${v}$ is this true?`]),
                ...oneEnd(v, '>', x), worked: undo(v, 1, b, '>', c), diagram: tip(rng, [v, b], [c]),
            };
        },
        function longerThan(rng) {
            const v = letter(rng), b = ri(rng, 4, 15), x = ri(rng, 4, 15), c = b + x, most = rng() < 0.5, shown = x + (most ? 0 : 2);
            if (!inScale([shown, b], 2.4)) return null;
            const parts = [{ share: shown, s: `${v} cm` }, { share: b, s: `${b} cm` }];
            return {
                clue: most ? `This rod must be no longer than $${c}$ cm. ${rc(rng, [`Solve an inequality for $${v}$.`, `Write an inequality for $${v}$ and solve it.`])}` : `This rod is longer than $${c}$ cm. ${rc(rng, [`Solve an inequality for $${v}$.`, `Write an inequality for $${v}$ and solve it.`])}`,
                ...oneEnd(v, most ? '≤' : '>', x), worked: undo(v, 1, b, most ? '≤' : '>', c), diagram: bar(rng() < 0.5 ? parts : parts.reverse()),
            };
        },
        function equalSides(rng) {
            const v = letter(rng), [n, name] = rc(rng, [[3, 'equilateral triangle'], [4, 'square'], [5, 'regular pentagon'], [6, 'regular hexagon']]), x = ri(rng, 3, 15), r = rc(rng, ['≤', '≥']);
            return {
                clue: `The perimeter of this ${name} is ${r === '≤' ? 'at most' : 'at least'} $${n * x}$ cm. ${rc(rng, [`What values can $${v}$ have?`, `Write an inequality for $${v}$ and solve it.`])}`,
                ...oneEnd(v, r, x), worked: undo(v, n, 0, r, n * x), diagram: given(polygonShape(range(n).map(() => 1), '', { show: [0], names: { 0: `${v} cm` } })),
            };
        },
    ],
    Medium: [
        function readStretch(rng) {
            const v = letter(rng), a = ri(rng, -7, 3), b = a + ri(rng, 3, 7), r = rc(rng, ['<', '≤']), s = rc(rng, ['<', '≤']);
            return {
                clue: rc(rng, [`Write one inequality with two signs for the values of $${v}$ shown.`, `This set has two ends. Write it as an inequality in $${v}$.`]),
                ...twoEnds(a, r, v, s, b), worked: `${circleSays(r, a)}. ${circleSays(s, b)}. So $${a} ${TEX[r]} ${v} ${TEX[s]} ${b}$`, diagram: stretch(rng, a, r, s, b),
            };
        },
        function integersIn(rng) {
            const a = ri(rng, -7, 3), b = a + ri(rng, 3, 7), r = rc(rng, ['<', '≤']), s = rc(rng, ['<', '≤']), lo = a + strict(r), hi = b - strict(s), all = list(lo, hi), count = rng() < 0.4;
            return {
                clue: count ? 'How many integers are in the set shown on this number line?' : rc(rng, ['List the integers in the set shown on this number line.', 'Which integers are solutions of the inequality shown here?']),
                ...(count ? number(all.length, ' integers') : { answer: all.join(', '), answerDisplay: `$${all.join(', ')}$` }),
                worked: `${circleSays(r, a)}. ${circleSays(s, b)}. The integers are $${all.join(', ')}$${count ? `, which is $${all.length}$ integers` : ''}`, diagram: stretch(rng, a, r, s, b),
            };
        },
        function tippedTwice(rng) {
            const v = letter(rng), k = ri(rng, 2, 4), b = ri(rng, 1, 9), x = ri(rng, 2, 9), c = k * x + b;
            return {
                clue: rc(rng, [`The pan with the boxes is heavier. Write an inequality for the scale, then solve it.`, `This scale has $${k}$ equal boxes on its heavier pan. What values can $${v}$ have?`]),
                ...oneEnd(v, '>', x), worked: undo(v, k, b, '>', c), diagram: tip(rng, [...range(k).map(() => v), b], [c]),
            };
        },
        function around(rng) {
            const v = letter(rng), w = ri(rng, 3, 12), x = ri(rng, 4, 15), r = rc(rng, ['≤', '≥', '<', '>']), P = 2 * (x + w);
            const says = { '≤': 'at most', '≥': 'at least', '<': 'less than', '>': 'more than' }[r];
            if (!inScale([x, w], 2.6) || Math.max(x, w) < 1.15 * Math.min(x, w)) return null;
            return {
                clue: `The perimeter of this rectangle is ${says} $${P}$ cm. ${rc(rng, [`What values can $${v}$ have?`, `Write an inequality for $${v}$ and solve it.`])}`,
                ...oneEnd(v, r, x), worked: undo(v, 2, 2 * w, r, P), diagram: given(straight('R', { W: x, H: w }, '', [0, 1], { 0: `${v} cm`, 1: `${w} cm` })),
            };
        },
        function budget(rng) {
            const [fixed, item, one, f, p] = rc(rng, [['Entry', 'Ride', 'rides', [5, 20], [4, 9]], ['Hire of the hall', 'Pizza', 'pizzas', [30, 60], [9, 15]], ['Bus fare', 'Game', 'games', [4, 12], [6, 12]], ['Delivery', 'Book', 'books', [5, 12], [7, 15]]]);
            const F = ri(rng, ...f), P = ri(rng, ...p), n = ri(rng, 3, 9), B = F + P * n + ri(rng, 0, P - 1);
            const most = (B - F) / P, whole = Number.isInteger(most), who = pickName(rng);
            return {
                clue: `${who} can spend at most $\\$${B}$. ${rc(rng, [`Write an inequality to find the greatest number of ${one} ${who} can buy.`, `How many ${one} can ${who} buy? Give the greatest number.`])}`,
                ...number(n, ` ${one}`), worked: `$${claim(line('n', P, F), '≤', B)}$, so $${P}n \\leq ${B - F}$ and $n \\leq ${whole ? most : most.toFixed(2)}$. The greatest whole number is $${n}$`,
                diagram: table(['Item', 'Cost'], [[fixed, `$${F}`], [`Each ${item.toLowerCase()}`, `$${P}`]]),
            };
        },
        function aboveALevel(rng) {
            const m = rc(rng, [1, 2, 3, -1, -2]), c = ri(rng, -4, 4), x = ri(rng, -3, 3), k = m * x + c, above = rng() < 0.5, r = above === m > 0 ? '>' : '<';
            if (Math.abs(k) > 5 || k === 0) return null;
            const L = { x: m, '': c };
            return {
                clue: rc(rng, [`For which values of $x$ is the line $y = ${tex(L)}$ ${above ? 'above' : 'below'} the line $y = ${k}$?`, `Use this graph to solve $${claim(L, above ? '>' : '<', k)}$.`]),
                ...oneEnd('x', r, x), worked: `The lines meet at $(${x}, ${k})$. The line $y = ${tex(L)}$ is ${above ? 'above' : 'below'} $y = ${k}$ to the ${r === '>' ? 'right' : 'left'} of that point, so $${claim('x', r, x)}$`,
                diagram: { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -6, yMax: 6, lines: [{ m, c, label: `y = ${say(L)}` }, { m: 0, c: k, label: `y = ${say({ '': k })}`, color: 'm' }], points: [[x, k, undefined]] },
            };
        },
        function holds(rng) {
            const v = letter(rng), l = ri(rng, 4, 12), w = ri(rng, 3, 9), x = ri(rng, 3, 12), V = l * w * x, d = box({ '': l }, { '': w }, { [v]: 1 }, { [v]: x }), r = rc(rng, ['≤', '≥']);
            return d && {
                clue: `${r === '≥' ? `This box must hold at least $${V}$ cm³.` : `The volume of this box can be no more than $${V}$ cm³.`} Its lengths are in centimetres. What values can $${v}$ have?`,
                ...oneEnd(v, r, x), worked: `Volume is length times width times height: ${undo(v, l * w, 0, r, V)}`, diagram: d,
            };
        },
    ],
    Hard: [
        function twoLimits(rng) {
            const v = letter(rng), w = ri(rng, 3, 10), a = ri(rng, 2, 9), b = a + ri(rng, 2, 6), [P, Q] = [2 * (a + w), 2 * (b + w)], x = (a + b) / 2;
            if (!inScale([x, w], 2.6) || Math.max(x, w) < 1.15 * Math.min(x, w)) return null;
            return {
                clue: `The perimeter of this rectangle is more than $${P}$ cm but less than $${Q}$ cm. ${rc(rng, [`What values can $${v}$ have?`, `Write one inequality for $${v}$ and solve it.`])}`,
                ...twoEnds(a, '<', v, '<', b), worked: `$${P} < 2${v} + ${2 * w} < ${Q}$, so $${P - 2 * w} < 2${v} < ${Q - 2 * w}$ and $${a} < ${v} < ${b}$`,
                diagram: given(straight('R', { W: x, H: w }, '', [0, 1], { 0: `${v} cm`, 1: `${w} cm` })),
            };
        },
        function closesUp(rng) {
            const v = letter(rng), a = ri(rng, 4, 12), b = a + ri(rng, 1, 6), x = ri(rng, b - a + 2, a + b - 2);
            if (!inScale([a, b, x], 2)) return null;
            return {
                clue: `Any two sides of a triangle are together longer than the third side. ${rc(rng, [`What values can $${v}$ have in this triangle?`, `Write an inequality for all the possible values of $${v}$.`])}`,
                ...twoEnds(b - a, '<', v, '<', a + b), worked: `$${v} < ${a} + ${b} = ${a + b}$, and $${v} + ${a} > ${b}$, so $${v} > ${b - a}$. Together, $${b - a} < ${v} < ${a + b}$`,
                diagram: given({ ...polygonShape([b, x, a], '', { names: { 0: `${b} cm`, 1: `${v} cm`, 2: `${a} cm` } }) }),
            };
        },
        function neededMark(rng) {
            const marks = range(rc(rng, [3, 4])).map(() => ri(rng, 55, 95)), n = marks.length + 1, goal = 5 * ri(rng, 13, 17), sum = marks.reduce((t, m) => t + m, 0), x = goal * n - sum, lowest = rng() < 0.5, who = pickName(rng);
            if (x > 97 || x < 60 || x === goal) return null;
            return {
                clue: `${who} wants a mean mark of at least $${goal}$ for $${n}$ tests. ${lowest ? `What is the lowest mark that ${who} can get in the last test?` : `Write and solve an inequality for the mark $m$ in test $${n}$.`}`,
                ...(lowest ? number(x) : oneEnd('m', '≥', x)), worked: `$\\frac{${sum} + m}{${n}} \\geq ${goal}$, so $${sum} + m \\geq ${goal * n}$ and $m \\geq ${x}$${lowest ? `. The lowest mark is $${x}$` : ''}`,
                diagram: table(['Test', ...range(n).map(i => String(i + 1))], [['Mark', ...marks.map(String), 'm']]),
            };
        },
        function firstAbove(rng) {
            const m = rc(rng, [1, 2, 3]), n = rc(rng, [-2, -1, 1, 2]), x = ri(rng, -3, 3), y = ri(rng, -4, 4), c = y - m * x, k = y - n * x, above = rng() < 0.5;
            if (m <= n || Math.abs(c) > 6 || Math.abs(k) > 6) return null;
            const L = { x: m, '': c }, M = { x: n, '': k }, r = above ? '>' : '<';
            return {
                clue: rc(rng, [`Use this graph to solve $${tex(L)} ${r} ${tex(M)}$.`, `For which values of $x$ is $y = ${tex(L)}$ ${above ? 'above' : 'below'} $y = ${tex(M)}$? Use where the lines cross.`]),
                ...oneEnd('x', r, x), worked: `The lines meet at $(${x}, ${y})$. The line $y = ${tex(L)}$ is steeper, so it is ${above ? 'above' : 'below'} the other line to the ${above ? 'right' : 'left'} of that point: $${claim('x', r, x)}$`,
                diagram: { type: 'line-graph', essential: true, xMin: -6, xMax: 6, yMin: -6, yMax: 6, lines: [{ m, c, label: `y = ${say(L)}` }, { m: n, c: k, label: `y = ${say(M)}`, color: 'm' }], points: [[x, y, undefined]] },
            };
        },
        function boxesOnBoth(rng) {
            const v = letter(rng), a = ri(rng, 2, 4), b = ri(rng, 1, a - 1), x = ri(rng, 2, 9), c = ri(rng, 1, 8), d = (a - b) * x + c;
            return {
                clue: rc(rng, [`Both sides of this scale have boxes marked $${v}$, and the scale is not balanced. What values can $${v}$ have?`, `Write an inequality with $${v}$ on both sides for this scale. Then solve it.`]),
                ...oneEnd(v, '>', x), worked: `$${tex(line(v, a, c))} > ${tex(line(v, b, d))}$, so $${a - b === 1 ? '' : `${a - b}${v} > ${d - c}$ and $`}${v} > ${x}$`,
                diagram: tip(rng, [...range(a).map(() => v), c], [...range(b).map(() => v), d]),
            };
        },
        function cutPieces(rng) {
            const L = 10 * ri(rng, 6, 15), k = ri(rng, 6, 15), n = ri(rng, 3, 8), left = L - k * n, c = left - ri(rng, 0, k - 1), most = (L - c) / k;
            if (c < 5 || left < 1.2 * k || n * k > 0.8 * L) return null;
            return {
                clue: `Pieces $${k}$ cm long are cut from a $${L}$ cm ribbon, starting as shown. At least $${c}$ cm must be left. ${rc(rng, ['What is the greatest number of pieces?', 'Write an inequality to find how many pieces can be cut.'])}`,
                ...number(n, ' pieces'), answerDisplay: `At most $${n}$ pieces`, worked: `For $n$ pieces, $${L} - ${k}n \\geq ${c}$, so $-${k}n \\geq ${c - L}$. Divide by $-${k}$ and reverse the sign: $n \\leq ${Number.isInteger(most) ? most : most.toFixed(2)}$. The greatest whole number is $${n}$`,
                diagram: bar([{ share: k, s: `${k} cm` }, { share: k }, { share: L - 2 * k }], `${L} cm`),
            };
        },
        function missingNumber(rng) {
            const r = rc(rng, SIGNS), n = nonZero(rng, -5, 7), a = ri(rng, 2, 6), back = rng() < 0.5, k = ri(rng, 2, 15), c = back ? k - a * n : a * n + k, sign = back ? FLIP[r] : r;
            const E = back ? `k - ${a}x` : `${a}x + k`;
            return {
                clue: rc(rng, [`This number line shows the solution of $${E} ${TEX[sign]} ${c}$. Find the value of $k$.`, `The set shown is the solution of $${E} ${TEX[sign]} ${c}$, where $k$ is a number. What is $k$?`]),
                answer: `k = ${k}`, answerDisplay: `$k = ${k}$`, worked: `The end of the set is $x = ${n}$, where $${E} = ${c}$. So $${back ? `k ${signed(-a * n)}` : `${a * n} + k`} = ${c}$ and $k = ${k}$`, diagram: ray(rng, n, r),
            };
        },
        function betterDeal(rng) {
            const [one, many, A, B] = rc(rng, [['visit', 'visits', 'With a pass', 'No pass'], ['class', 'classes', 'Member', 'Non-member'], ['ride', 'rides', 'Travel card', 'Single tickets']]), p = ri(rng, 3, 9), q = p + ri(rng, 2, 6), n = ri(rng, 4, 12), F = (q - p) * n - ri(rng, 0, q - p - 1);
            const cut = F / (q - p), first = Math.floor(cut) + 1;
            if (F % 5 && rng() < 0.8) return null;
            return {
                clue: `${rc(rng, [`From how many ${many} is it cheaper to choose "${A}"?`, `What is the smallest number of ${many} that makes "${A}" the cheaper choice?`])}`,
                ...number(first, ` ${many}`), worked: `For $n$ ${many}, $${F} + ${p}n < ${q}n$, so $${F} < ${q - p}n$ and $n > ${Number.isInteger(cut) ? cut : cut.toFixed(2)}$. The smallest whole number is $${first}$`,
                diagram: table(['', 'To join', `Each ${one}`], [[A, `$${F}`, `$${p}`], [B, '$0', `$${q}`]]),
            };
        },
        function obtuse(rng) {
            const v = letter(rng), a = ri(rng, 2, 5), lo = ri(rng, 8, 40), c = 90 - a * lo, hi = (180 - c) / a, x = Math.round((2 * lo + hi) / 3), size = a * x + c;
            if (c < 5 || c > 60 || !Number.isInteger(hi) || size < 100 || size > 150) return null;
            const parts = [{ a: size, s: turn(line(v, a, c)) }, { a: 180 - size }];
            return {
                clue: rc(rng, [`The marked angle is obtuse. Between which two values is $${v}$?`, `An obtuse angle is between $90$° and $180$°. What values of $${v}$ make this angle obtuse?`]),
                ...twoEnds(lo, '<', v, '<', hi), worked: `$90 < ${tex(line(v, a, c))} < 180$, so $${90 - c} < ${a}${v} < ${180 - c}$ and $${lo} < ${v} < ${hi}$`, diagram: angles(180, parts),
            };
        },
    ],
};
const generate = (rng, diff) => {
    const kind = rc(rng, kinds[diff] || kinds.Medium);
    return attempt(() => {
        const q = kind(rng);
        return q ? { ...q, exact: true } : null;
    });
};

export const EXAM_OPS = { 'Equations': { 'inequalities': { fn: generate, exclusive: false } } };
