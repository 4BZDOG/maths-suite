// generators/exam/patternPictures.js — growing patterns made from matchsticks, tiles and tables, and patterns in a
// table or on a graph (Linear Relationships: pattern-rule, MA4-LIN-C-01).
//   Easy   — count on to the next shapes, read a table or a graph, choose a rule, use a rule that is given
//   Medium — write the rule for the drawing, table or graph, and use it for a shape far along
//   Hard   — find the rule and then work backwards, or join it to perimeter, area, money, percentages and ratios
// Every number comes from counting the drawing: a × n + b in generators/shared/growingPatterns.js.

import { gcd, mcq, pickName, rc, rcFresh, ri } from '../genUtils.js';
import { firstOf } from '../shared/retry.js';
import { dollars, number, percent, ratio } from '../shared/answers.js';
import { GROWING, drawn, ruleAnswer, ruleAt, ruleOf, ruleSteps } from '../shared/growingPatterns.js';

const attempt = firstOf(400);
const pattern = (rng, test = () => true) => rcFresh(rng, GROWING.filter(test), 'growing pattern');
const seats = (P) => P.what === 'seats', sticks = (P) => P.what === 'matchsticks', tiles = (P) => P.what === 'tiles';
const shows = (P) => `The pattern shows ${P.made}.${seats(P) ? ' Each circle is a seat.' : ''}`;
const at = (P, n) => P.a * n + P.b;
const list = (v) => `$${v.slice(0, -1).join('$, $')}$ and $${v[v.length - 1]}$`;
const grows = (P) => `The shapes have ${list([1, 2, 3].map(n => at(P, n)))} ${P.what}, so $${P.a}$ are added each time`;
/** The rule, found from the number in Shape 1 and the number added. */
const rule = (P) => `${grows(P)} and the rule has $${P.a}n$ in it. ${P.b ? `Shape $1$ has $${at(P, 1)}$, which is $${P.b}$ more than $${P.a}$, so` : 'Shape $1$ has the same number, so'} $T = ${ruleOf(P.a, P.b)}$`;
const T = (P) => `$T$, the number of ${P.what} in Shape $n$`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** The distance round a figure made of unit squares, counted from the drawing. */
function perimeter({ shaded }) {
    const on = new Set(shaded.map(String));
    return shaded.reduce((t, [x, y]) => t + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([p, q]) => !on.has(String([x + p, y + q]))).length, 0);
}
const table = (first, second, xs, ys) => ({ type: 'table', essential: true, head: [first, ...xs.map(String)], rows: [[second, ...ys.map(v => (v === '?' ? { q: true } : String(v).replace('-', '−')))]] });
const dots = (a, b, k, hide) => ({ type: 'line-graph', essential: true, xMin: 0, xMax: k + 1, yMin: 0, yMax: Math.max(a + b, a * k + b) + 1, lines: [], points: Array.from({ length: k }, (_, i) => [i + 1, a * (i + 1) + b]).filter(([x]) => x !== hide) });

// Amounts that change by the same number each week, day or hour, for tables.
const STORIES = [
    { x: 'Week', y: 'Savings ($)', V: 'S', of: 'the savings in dollars after week $n$', a: [5, 10, 15, 20, 25], b: [10, 20, 30, 40, 50] },
    { x: 'Week', y: 'Height (cm)', V: 'h', of: 'the height of the plant in cm in week $n$', a: [2, 3, 4, 5, 6], b: [4, 5, 7, 8, 11] },
    { x: 'Hour', y: 'Charge (%)', V: 'B', of: 'the charge in the phone after $n$ hours, as a percentage', a: [-5, -6, -8, -9, -12], b: [98, 100, 94, 90, 85] },
    { x: 'Minute', y: 'Water (L)', V: 'W', of: 'the number of litres left in the tank after $n$ minutes', a: [-20, -25, -30, -15], b: [300, 400, 250, 360] },
    { x: 'Day', y: 'Pages left', V: 'P', of: 'the number of pages left to read after day $n$', a: [-12, -15, -20, -25], b: [180, 240, 260, 310] },
];

const SKILL = {
    Easy: [
        function nextShape(rng) {
            const P = pattern(rng), n = ri(rng, 4, 5), v = at(P, n);
            return {
                clue: rc(rng, [`${shows(P)} How many ${P.what} are in Shape $${n}$?`, `The pattern continues in the same way. How many ${P.what} are there in Shape $${n}$?`, `Draw or imagine the next shapes in this pattern. How many ${P.what} does Shape $${n}$ have?`]),
                ...number(v), worked: `${grows(P)}. Shape $${n}$ has $${at(P, 3)} + ${n === 4 ? '' : `${n - 3} \\times `}${P.a} = ${v}$ ${P.what}`, diagram: drawn(P),
            };
        },
        function added(rng) {
            const P = pattern(rng);
            return {
                clue: rc(rng, [`${shows(P)} How many ${P.what} are added to make each new shape?`, `Count the ${P.what} in each shape. By how many does the number go up each time?`]),
                ...number(P.a), worked: `${grows(P)}`, diagram: drawn(P),
            };
        },
        function missingConstant(rng) {
            const P = pattern(rng, p => p.b > 0);
            return {
                clue: rc(rng, [`${shows(P)} The rule for the number of ${P.what} in Shape $n$ is $T = ${P.a}n + \\square$. What number goes in the box?`, `Shape $n$ of this pattern has $${P.a}n + \\square$ ${P.what}. Find the number that belongs in the box.`]),
                ...number(P.b), worked: `Shape $1$ has $${at(P, 1)}$ ${P.what}, and $${P.a} \\times 1 + ${P.b} = ${at(P, 1)}$. Check with Shape $2$: $${ruleAt(P.a, P.b, 2)} = ${at(P, 2)}$`, diagram: drawn(P),
            };
        },
        function chooseRule(rng) {
            const P = pattern(rng, p => p.b > 0 && p.b !== p.a), wrong = [ruleOf(1, at(P, 1) - 1), ruleOf(at(P, 1), 0), ruleOf(P.a, at(P, 1))];
            return { ...mcq(rng, rc(rng, [`${shows(P)} Which rule gives ${T(P)}?`, `Which rule matches the number of ${P.what}, $T$, in Shape $n$ of this pattern?`]), [ruleOf(P.a, P.b), ...wrong].map(r => `$T = ${r}$`)), worked: `Try $n = 1$, $2$ and $3$ in each rule. $T = ${ruleOf(P.a, P.b)}$ gives ${list([1, 2, 3].map(n => at(P, n)))}, the numbers in the drawing`, diagram: drawn(P) };
        },
        function apart(rng) {
            const P = pattern(rng, p => p.apart), n = ri(rng, 6, 20), ask = rng() < 0.5;
            return ask ? { clue: `${shows(P)} Write a rule for ${T(P)}.`, ...ruleAnswer(P.a, 0), worked: `Each ${P.each} has $${P.a}$ ${P.what}, so Shape $n$ has $n$ lots of $${P.a}$: $T = ${P.a}n$`, diagram: drawn(P) }
                : { clue: `${shows(P)} How many ${P.what} are needed for $${n}$ ${P.each}s?`, ...number(P.a * n), worked: `Each ${P.each} has $${P.a}$ ${P.what}: $${n} \\times ${P.a} = ${P.a * n}$`, diagram: drawn(P) };
        },
        function machineRule(rng) {
            const P = pattern(rng, p => p.b > 0), n = ri(rng, 4, 9);
            return {
                clue: rc(rng, [`This machine works out the number of ${P.what} in Shape $n$ of a pattern. How many ${P.what} are in Shape $${n}$?`, `Put the shape number into the machine to get the number of ${P.what}. How many are in Shape $${n}$?`]),
                ...number(at(P, n)), worked: `$${ruleAt(P.a, P.b, n)} = ${at(P, n)}$`, diagram: { type: 'machine', essential: true, input: 'n', steps: [`× ${P.a}`, `+ ${P.b}`], output: 'T' },
            };
        },
        function tableGap(rng) {
            const P = pattern(rng), i = ri(rng, 1, 4), xs = [1, 2, 3, 4, 5];
            return {
                clue: rc(rng, [`The table shows the number of ${P.what} in each shape of a pattern. The number goes up by the same amount each time. What is the missing number?`, `Complete the table for a pattern made from ${P.what}, where the same number is added each time.`]),
                ...number(at(P, i + 1)), worked: `The numbers go up by $${P.a}$ each time: $${at(P, i)} + ${P.a} = ${at(P, i + 1)}$`, diagram: table('Shape', cap(P.what), xs, xs.map((n, j) => (j === i ? '?' : at(P, n)))),
            };
        },
        function readDots(rng) {
            const a = ri(rng, 1, 3), b = ri(rng, 0, 4), k = a === 3 ? 3 : 4, n = ri(rng, 1, k), next = rng() < 0.5;
            return a * k + b < 14 ? {
                clue: next ? `The points show a pattern that goes up by the same amount each time. What is the value of $y$ when $x = ${k + 1}$?` : rc(rng, [`The points show a pattern. What is the value of $y$ when $x = ${n}$?`, `Each point shows a term of a pattern: $x$ is its position and $y$ is the term. What is term $${n}$?`]),
                ...number(a * (next ? k + 1 : n) + b), worked: next ? `The points go up by $${a}$ each time, and the last one is at $${a * k + b}$: $${a * k + b} + ${a} = ${a * (k + 1) + b}$` : `The point above $x = ${n}$ is at $y = ${a * n + b}$`, diagram: dots(a, b, k),
            } : null;
        },
        function timesTable(rng) {
            const a = ri(rng, 2, 9), xs = rng() < 0.5 ? [0, 1, 2, 3, 4] : [1, 2, 3, 4, 5];
            return { clue: rc(rng, ['Write a rule for $y$ in terms of $x$ for the table of values.', 'Each $y$ value is the $x$ value times the same number. Write the rule for $y$.']), ...ruleAnswer(a, 0, 'y', 'x'), worked: `When $x = 1$, $y = ${a}$, and each $y$ is $${a}$ times $x$. So $y = ${a}x$`, diagram: table('x', 'y', xs, xs.map(x => a * x)) };
        },
    ],
    Medium: [
        function writeRule(rng) {
            const P = pattern(rng, p => p.b > 0);
            return { clue: rc(rng, [`${shows(P)} Write a rule for ${T(P)}.`, `Find a rule for ${T(P)}.`, `Use the drawing to write a formula for ${T(P)}.`]), ...ruleAnswer(P.a, P.b), worked: rule(P), diagram: drawn(P) };
        },
        function farShape(rng) {
            const P = pattern(rng, p => p.b > 0), n = rc(rng, [10, 12, 15, 20, 25, 30, 40, 50]);
            return {
                clue: seats(P) ? `${shows(P)} How many people can sit at $${n}$ tables joined in the same way?` : rc(rng, [`${shows(P)} How many ${P.what} are in Shape $${n}$?`, `The pattern continues in the same way. Find the number of ${P.what} in Shape $${n}$.`]),
                ...number(at(P, n)), worked: `${rule(P)}. When $n = ${n}$, $T = ${ruleAt(P.a, P.b, n)} = ${at(P, n)}$`, diagram: drawn(P),
            };
        },
        function whyConstant(rng) {
            const P = pattern(rng, p => p.a !== p.b && p.b > 0 && sticks(p)), first = rng() < 0.5;
            return {
                ...mcq(rng, `${shows(P)} The rule for the number of ${P.what} is $T = ${ruleOf(P.a, P.b)}$. What does the $${first ? P.a : P.b}$ tell you?`,
                    first ? [`$${P.a}$ ${P.what} are added for each new shape.`, `Shape $1$ has $${P.a}$ ${P.what}.`, `There are $${P.a}$ shapes in the drawing.`, `$${P.a}$ ${P.what} are the same in every shape.`]
                        : [`$${P.b}$ more than a multiple of $${P.a}$ ${P.b === 1 ? 'is' : 'are'} needed in every shape.`, `$${P.b}$ ${P.b === 1 ? 'is' : 'are'} added for each new shape.`, `Shape $1$ has $${P.b}$ of the ${P.what}.`, `Shape $${P.b}$ comes first.`]),
                worked: `${grows(P)}: that is the $${P.a}n$. The $+ ${P.b}$ stays the same in every shape`, diagram: drawn(P),
            };
        },
        function tableRule(rng) {
            const a = ri(rng, 2, 7) * (rng() < 0.3 ? -1 : 1), b = a < 0 ? ri(rng, 12, 40) : ri(rng, -6, 12), xs = rc(rng, [[0, 1, 2, 3], [1, 2, 3, 4], [1, 2, 3, 4, 5], [-1, 0, 1, 2]]), zero = xs.includes(0);
            return b ? {
                clue: rc(rng, ['Write a rule for $y$ in terms of $x$ for the table of values.', 'Find the equation that connects $x$ and $y$ in the table.', 'The points in the table lie on a straight line. Find its equation.']),
                ...ruleAnswer(a, b, 'y', 'x'), worked: `As $x$ goes up by $1$, $y$ goes ${a < 0 ? 'down' : 'up'} by $${Math.abs(a)}$, so the rule has $${ruleOf(a, 0, 'x')}$ in it. ${zero ? `When $x = 0$, $y = ${b}$` : `When $x = 1$, $${ruleOf(a, 0, 'x')} = ${a}$ and $y = ${a + b}$, which is $${Math.abs(b)}$ ${b < 0 ? 'less' : 'more'}`}, so $y = ${ruleOf(a, b, 'x')}$`,
                diagram: table('x', 'y', xs.map(x => String(x).replace('-', '−')), xs.map(x => a * x + b)),
            } : null;
        },
        function storyTable(rng) {
            const S = rc(rng, STORIES), a = rc(rng, S.a), b = rc(rng, S.b), xs = [1, 2, 3, 4];
            return a * 4 + b > 0 ? { clue: rc(rng, [`Write a rule for $${S.V}$, ${S.of}.`, `The numbers in the table change by the same amount each time. Find a formula for $${S.V}$, ${S.of}.`]), ...ruleAnswer(a, b, S.V), worked: ruleSteps(a, b, S.V), diagram: table(S.x, S.y, xs, xs.map(n => a * n + b)) } : null;
        },
        function dotsRule(rng) {
            const down = rng() < 0.35, a = down ? -ri(rng, 1, 3) : ri(rng, 1, 3), k = Math.abs(a) === 3 ? 3 : 4, b = down ? ri(rng, 9, 12) : ri(rng, 1, 4), ends = [a + b, a * k + b];
            return Math.min(...ends) >= 0 && Math.max(...ends) < 13 ? { clue: rc(rng, ['Write a rule for $y$ in terms of $x$ for the points on the graph.', 'The points show a pattern. Find the equation that connects $x$ and $y$.']), ...ruleAnswer(a, b, 'y', 'x'), worked: ruleSteps(a, b, 'y', 'x'), diagram: dots(a, b, k) } : null;
        },
        function tilesRound(rng) {
            const P = GROWING.find(p => p.frame), w = ri(rng, 8, 30);
            return { clue: `Shaded tiles go round a row of white tiles. How many shaded tiles are needed for a row of $${w}$ white tiles?`, ...number(at(P, w)), worked: `There are $${w} + 2 = ${w + 2}$ shaded tiles along the top, $${w + 2}$ along the bottom and $1$ at each end: $2 \\times ${w + 2} + 2 = ${at(P, w)}$`, diagram: drawn(P) };
        },
        function costOf(rng) {
            const P = pattern(rng, p => tiles(p) || sticks(p)), n = ri(rng, 6, 12), c = sticks(P) ? rc(rng, [5, 10]) : rc(rng, [150, 200, 250, 300, 400]), total = at(P, n) * c / 100;
            return P.b ? { clue: `${shows(P)} ${sticks(P) ? 'Matchsticks' : 'Tiles'} cost ${c < 100 ? `$${c}$ cents` : `$\\$${c % 100 ? (c / 100).toFixed(2) : c / 100}$`} each. How much do the ${P.what} for Shape $${n}$ cost?`, ...dollars(total), worked: `${rule(P)}. Shape $${n}$ has $${ruleAt(P.a, P.b, n)} = ${at(P, n)}$ ${P.what}, which cost $${at(P, n)} \\times ${c / 100} = ${Number.isInteger(total) ? total : total.toFixed(2)}$ dollars`, diagram: drawn(P) } : null;
        },
    ],
    Hard: [
        function whichShape(rng) {
            const P = pattern(rng, p => p.b > 0), n = ri(rng, 12, 40), v = at(P, n);
            return {
                clue: seats(P) ? `${shows(P)} How many tables are joined in this way to seat exactly $${v}$ people?` : rc(rng, [`${shows(P)} Which shape has exactly $${v}$ ${P.what}?`, `One shape in this pattern has $${v}$ ${P.what}. What is its number?`]),
                ...(seats(P) ? number(n, ' tables') : { answer: `Shape ${n}`, answerDisplay: `Shape $${n}$` }), worked: `${rule(P)}. Solve $${ruleOf(P.a, P.b)} = ${v}$: $${P.a}n = ${v - P.b}$, so $n = ${n}$`, diagram: drawn(P),
            };
        },
        function largest(rng) {
            const P = pattern(rng, p => p.b > 0 && !seats(p) && !p.frame), N = ri(rng, 50, 200), n = Math.floor((N - P.b) / P.a), left = N - at(P, n), name = pickName(rng);
            return left ? {
                clue: `${name} has $${N}$ ${P.what}. What is the largest shape in this pattern that ${name} can make, and how many ${P.what} are left over?`,
                answer: `Shape ${n}, ${left} left over`, answerDisplay: `Shape $${n}$, with $${left}$ left over`, worked: `${rule(P)}. $${N} - ${P.b} = ${N - P.b}$ and $${N - P.b} \\div ${P.a}$ is $${n}$ with $${N - P.b - P.a * n}$ left over. Shape $${n}$ uses $${at(P, n)}$, which leaves $${left}$`, diagram: drawn(P),
            } : null;
        },
        function boxes(rng) {
            const P = pattern(rng, p => p.b > 0 && !seats(p) && !p.frame), n = ri(rng, 20, 60), per = sticks(P) ? rc(rng, [40, 45, 50]) : rc(rng, [12, 15, 20]), v = at(P, n), k = Math.ceil(v / per);
            return k > 1 && v % per ? { clue: `${shows(P)} The ${P.what} come in boxes of $${per}$. How many boxes are needed to make Shape $${n}$?`, ...number(k, ' boxes'), worked: `${rule(P)}. Shape $${n}$ needs $${ruleAt(P.a, P.b, n)} = ${v}$ ${P.what}. $${v} \\div ${per}$ is more than $${k - 1}$, so $${k}$ boxes are needed`, diagram: drawn(P) } : null;
        },
        function total(rng) {
            const P = pattern(rng, p => p.b > 0 && !seats(p)), k = ri(rng, 5, 6), counts = Array.from({ length: k }, (_, i) => at(P, i + 1)), sum = counts.reduce((a, b) => a + b, 0);
            return { clue: `${shows(P)} How many ${P.what} are needed to make all of the shapes from Shape $1$ to Shape $${k}$ at the same time?`, ...number(sum), worked: `${grows(P)}. The shapes need $${counts.join(' + ')} = ${sum}$ ${P.what}`, diagram: drawn(P) };
        },
        function perimeterRule(rng) {
            const P = pattern(rng, tiles), s = ri(rng, 1, 5), p = [1, 2, 3].map(n => perimeter(P.of(n)) * s), a = p[1] - p[0], b = p[0] - a, n = ri(rng, 10, 20);
            const steps = `The perimeters are ${list(p)} cm, so they go up by $${a}$ each time and $P = ${ruleOf(a, b)}$`, each = `Each tile is a square with sides of $${s}$ cm.`;
            return rng() < 0.5 ? { clue: `${each} Write a rule for $P$, the perimeter of Shape $n$ in centimetres.`, ...ruleAnswer(a, b, 'P'), worked: steps, diagram: drawn(P) }
                : { clue: `${each} Find the perimeter of Shape $${n}$ in this pattern.`, ...number(a * n + b, ' cm'), worked: `${steps}. When $n = ${n}$, $P = ${ruleAt(a, b, n)} = ${a * n + b}$`, diagram: drawn(P) };
        },
        function areaOf(rng) {
            const P = pattern(rng, tiles), s = rc(rng, [2, 3, 5, 10]), n = ri(rng, 6, 15), v = at(P, n), back = rng() < 0.4;
            return back ? { clue: `Each tile is a square with sides of $${s}$ cm. Which shape in this pattern has an area of $${v * s * s}$ cm²?`, answer: `Shape ${n}`, answerDisplay: `Shape $${n}$`, worked: `Each tile is $${s * s}$ cm², so there are $${v * s * s} \\div ${s * s} = ${v}$ tiles. ${rule(P)}. $${P.a}n = ${v - P.b}$, so $n = ${n}$`, diagram: drawn(P) }
                : { clue: `Each tile is a square with sides of $${s}$ cm. Find the area of Shape $${n}$ in this pattern.`, ...number(v * s * s, ' cm²'), worked: `${rule(P)}. Shape $${n}$ has $${ruleAt(P.a, P.b, n)} = ${v}$ tiles of $${s * s}$ cm² each: $${v} \\times ${s * s} = ${v * s * s}$ cm²`, diagram: drawn(P) };
        },
        function fewestTables(rng) {
            const P = pattern(rng, p => seats(p) && p.b), N = ri(rng, 25, 110), n = Math.ceil((N - P.b) / P.a), spare = at(P, n) - N;
            return spare ? { clue: `${shows(P)} What is the smallest number of tables, joined in the same way, that will seat $${N}$ people?`, ...number(n, ' tables'), worked: `${rule(P)}. $${N} - ${P.b} = ${N - P.b}$ and $${N - P.b} \\div ${P.a}$ is more than $${n - 1}$, so $${n}$ tables are needed. They have $${at(P, n)}$ seats`, diagram: drawn(P) } : null;
        },
        function gaps(rng) {
            const a = ri(rng, 3, 9), b = ri(rng, -5, 12), xs = rc(rng, [[2, 5, 9], [3, 7, 10], [2, 6, 8], [4, 6, 11], [3, 5, 12]]), ys = xs.map(x => a * x + b), n = rc(rng, [15, 20, 30, 50]), far = rng() < 0.5;
            return b ? {
                clue: far ? `The numbers in this pattern go up by the same amount each time, but only some of the terms are shown. Find term $${n}$.` : 'The numbers in this pattern go up by the same amount each time, but only some of the terms are shown. Write a rule for $T$, term number $n$.',
                ...(far ? number(a * n + b) : ruleAnswer(a, b)), worked: `From term $${xs[0]}$ to term $${xs[1]}$ is $${xs[1] - xs[0]}$ steps and $${ys[1] - ys[0]}$ more, so each step is $${a}$. $${a} \\times ${xs[0]} = ${a * xs[0]}$ and the term is $${ys[0]}$, so $T = ${ruleOf(a, b)}$${far ? `. Then $T = ${ruleAt(a, b, n)} = ${a * n + b}$` : ''}`,
                diagram: table('Term', 'Number', xs, ys),
            } : null;
        },
        function shadedShare(rng) {
            const P = GROWING.find(p => p.frame), w = rc(rng, [4, 6, 8, 9, 10, 12, 14, 18, 24]), s = at(P, w), whole = s + w, pc = 100 * s / whole;
            return Number.isInteger(pc) && rng() < 0.6 ? { clue: `Shaded tiles go round a row of white tiles. What percentage of all the tiles in Shape $${w}$ are shaded?`, ...percent(pc), worked: `Shape $${w}$ has $${w}$ white tiles and $2 \\times ${w} + 6 = ${s}$ shaded tiles, $${whole}$ altogether. $\\frac{${s}}{${whole}} = ${pc}\\%$`, diagram: drawn(P) }
                : { clue: `Shaded tiles go round a row of white tiles. Find the ratio of shaded tiles to white tiles in Shape $${w}$, in simplest form.`, ...ratio(s, w), worked: `Shape $${w}$ has $${w}$ white tiles and $2 \\times ${w} + 6 = ${s}$ shaded tiles. $${s}:${w} = ${s / gcd(s, w)}:${w / gcd(s, w)}$`, diagram: drawn(P) };
        },
        function doubling(rng) {
            const P = pattern(rng, p => p.b > 0 && !seats(p)), n = ri(rng, 4, 8), name = pickName(rng), v = at(P, n);
            return { clue: `${shows(P)} ${name} finds that Shape $${n}$ has $${v}$ ${P.what} and says that Shape $${2 * n}$ must have $${2 * v}$. How many too many is this?`, ...number(P.b), worked: `${rule(P)}. Shape $${2 * n}$ has $${ruleAt(P.a, P.b, 2 * n)} = ${at(P, 2 * n)}$, and $${2 * v} - ${at(P, 2 * n)} = ${P.b}$. Doubling counts the extra $${P.b}$ twice`, diagram: drawn(P) };
        },
        function samePlace(rng) {
            const a = ri(rng, 4, 8), c = ri(rng, 1, a - 2), n = ri(rng, 6, 12), b = ri(rng, -2, 6), d = (a - c) * n + b, row = (p, q) => [1, 2, 3].map(x => p * x + q);
            return b && a + b > 0 && d < 50 ? { clue: 'Both patterns in the table go up by the same amount each time. In which term do the two patterns have the same number?', answer: `Term ${n}`, answerDisplay: `Term $${n}$`, worked: `At term $1$ they are $${c + d - a - b}$ apart, and the gap closes by $${a} - ${c} = ${a - c}$ each time. $${c + d - a - b} \\div ${a - c} = ${n - 1}$ more terms, so it is term $${n}$, where both are $${a * n + b}$`, diagram: { type: 'table', essential: true, head: ['Term', '1', '2', '3'], rows: [['Pattern A', ...row(a, b).map(String)], ['Pattern B', ...row(c, d).map(String)]] } } : null;
        },
    ],
};

export const EXAM_OPS = {
    'Linear Relationships': {
        'pattern-rule': { fn: (rng, diff) => { const kind = rc(rng, SKILL[diff]); const q = attempt(() => kind(rng)); return q && { ...q, exact: true }; }, exclusive: false },
    },
};
