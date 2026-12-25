// generators/topics/algebra/patterns.js — number patterns that change by the same amount (MA4-LIN-C-01),
// for Linear Relationships: pattern-rule. The drawn patterns are in generators/exam/patternPictures.js.
// Easy continues a pattern or uses a rule that is given. Medium finds the rule, or a term a long way along.
// Hard finds the rule first and then works backwards, or has only two terms to start from.

import { mcq, rc, ri } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { number, word } from '../../shared/answers.js';
import { ruleAnswer, ruleAt, ruleOf, ruleSteps } from '../../shared/growingPatterns.js';

const attempt = firstOf(300);
const terms = (a, b, k = 4) => Array.from({ length: k }, (_, i) => a * (i + 1) + b);
const shown = (list) => `$${list.join(', ')}, \\dots$`;
const up = (rng, top = 9) => [ri(rng, 2, top), ri(rng, -4, 12)];
const step = (a) => `The pattern goes ${a < 0 ? 'down' : 'up'} by $${Math.abs(a)}$ each time`;
const th = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const SHAPES = [['triangles', 3], ['squares', 4], ['pentagons', 5], ['hexagons', 6], ['octagons', 8]];
// Rows, weeks or days that each have the same number more than the one before: [first, more, words].
const STORIES = [
    { first: [14, 24], more: [2, 4], V: 'S', of: 'the number of seats in row $n$', say: (f, a) => `The front row of a theatre has $${f}$ seats, and each row has $${a}$ more seats than the row in front of it.`, back: (v) => `Which row has $${v}$ seats?`, at: 'Row' },
    { first: [10, 20], more: [5, 10], V: 'M', of: 'the number of minutes a day in week $n$', say: (f, a) => `A runner trains for $${f}$ minutes a day in week $1$ and adds $${a}$ minutes a day each week.`, back: (v) => `In which week does the runner train for $${v}$ minutes a day?`, at: 'Week' },
    { first: [20, 40], more: [5, 9], V: 'P', of: 'the number of pages read on day $n$', say: (f, a) => `A student reads $${f}$ pages of a novel on day $1$, and each day reads $${a}$ more pages than the day before.`, back: (v) => `On which day does the student read $${v}$ pages?`, at: 'Day' },
    { first: [11, 17], more: [2, 3], V: 'B', of: 'the number of bricks in row $n$', say: (f, a) => `The top row of a wall has $${f}$ bricks, and each row has $${a}$ more bricks than the row above it.`, back: (v) => `Counting from the top, which row has $${v}$ bricks?`, at: 'Row' },
];
const story = (rng) => { const S = rc(rng, STORIES), f = ri(rng, ...S.first), a = ri(rng, ...S.more); return { S, a, b: f - a, says: S.say(f, a) }; };

const SKILL = {
    Easy: [
        function nextTwo(rng) {
            const down = rng() < 0.4, a = down ? -ri(rng, 2, 9) : ri(rng, 2, 12), b = down ? ri(rng, 60, 90) : ri(rng, -1, 20), t = terms(a, b, 6);
            return {
                clue: rc(rng, [`Write the next two numbers in the pattern ${shown(t.slice(0, 4))}`, `Continue the pattern ${shown(t.slice(0, 4))} by writing two more numbers.`, `What are the next two numbers in the pattern ${shown(t.slice(0, 4))}?`]),
                ...word(`${t[4]}, ${t[5]}`), answerDisplay: `$${t[4]}, ${t[5]}$`, worked: `${step(a)}: $${t[3]} ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${t[4]}$ and $${t[4]} ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${t[5]}$`,
            };
        },
        function gap(rng) {
            const down = rng() < 0.3, a = down ? -ri(rng, 2, 9) : ri(rng, 3, 12), b = down ? ri(rng, 60, 90) : ri(rng, 0, 20), t = terms(a, b, 5), i = ri(rng, 1, 3), s = t.map((v, j) => (j === i ? '\\square' : v)).join(', ');
            return {
                clue: rc(rng, [`What number belongs in the box? $${s}$`, `Find the missing number in the pattern $${s}$.`]),
                ...number(t[i]), worked: `${step(a)}, so the missing number is $${t[i - 1]} ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${t[i]}$`,
            };
        },
        function useRule(rng) {
            const [a, b] = up(rng, 6), n = ri(rng, 5, 12), v = a * n + b;
            return b && v < 80 ? {
                clue: rc(rng, [`A pattern has the rule $T = ${ruleOf(a, b)}$, where $n$ is the position of the term. Find the term in position $${n}$.`, `Use the rule $T = ${ruleOf(a, b)}$ to find $T$ when $n = ${n}$.`, `The number in position $n$ of a pattern is $${ruleOf(a, b)}$. What number is in position $${n}$?`]),
                ...number(v), worked: `$T = ${ruleAt(a, b, n)} = ${v}$`,
            } : null;
        },
        function firstThree(rng) {
            const [a, b] = up(rng, 6), t = terms(a, b, 3);
            return b && t[0] > 0 ? {
                clue: rc(rng, [`Write the first three terms of the pattern with the rule $T = ${ruleOf(a, b)}$.`, `The rule for a pattern is $T = ${ruleOf(a, b)}$. Find $T$ when $n = 1$, $n = 2$ and $n = 3$.`]),
                ...word(t.join(', ')), answerDisplay: `$${t.join(', ')}$`, worked: t.map((v, i) => `$${ruleAt(a, b, i + 1)} = ${v}$`).join(', '),
            } : null;
        },
        function multiples(rng) {
            const a = ri(rng, 3, 12);
            return {
                clue: rc(rng, [`Write a rule for $T$, the term in position $n$, of the pattern ${shown(terms(a, 0))}`, `The pattern ${shown(terms(a, 0))} starts with $n = 1$. Write a rule for $T$ in terms of $n$.`]),
                ...ruleAnswer(a, 0), worked: `Each term is $${a}$ times its position: $${a} \\times 1$, $${a} \\times 2$, $${a} \\times 3$. So $T = ${a}n$`,
            };
        },
        function pickRule(rng) {
            const [a, b] = up(rng, 6);
            return b > 0 && b !== a ? {
                ...mcq(rng, rc(rng, [`Which rule gives the pattern ${shown(terms(a, b))}?`, `Which rule fits all of the terms in the pattern ${shown(terms(a, b))}?`]), [ruleOf(a, b), ruleOf(1, a + b - 1), ruleOf(a + b, 0), ruleOf(a, a + b)].map(r => `$T = ${r}$`)),
                worked: `${step(a)}, so the rule has $${a}n$ in it. When $n = 1$, $${ruleAt(a, b, 1)} = ${a + b}$, which is the first term`,
            } : null;
        },
        function shapeCount(rng) {
            const [shape, s] = rc(rng, SHAPES), n = ri(rng, 4, 6), t = terms(s - 1, 1, 6);
            return {
                clue: rc(rng, [`A row of ${shape} is made from matchsticks. $1$ needs $${t[0]}$ matchsticks, $2$ need $${t[1]}$ and $3$ need $${t[2]}$. How many matchsticks do $${n}$ need?`, `Matchsticks are used to make a row of ${shape}: $${t[0]}$ for the first, $${t[1]}$ for two and $${t[2]}$ for three. How many are used for a row of $${n}$?`]),
                ...number(t[n - 1]), worked: `Each new shape needs $${s - 1}$ more, so $${n}$ ${shape} need $${t[2]} + ${n - 3 === 1 ? '' : `${n - 3} \\times `}${s - 1} = ${t[n - 1]}$ matchsticks`,
            };
        },
    ],
    Medium: [
        function findRule(rng) {
            const [a, b] = up(rng);
            return b ? {
                clue: rc(rng, [
                    `Write a rule for the $n$th term of the pattern ${shown(terms(a, b))}`, `Find a rule for $T$, the term in position $n$, of the pattern ${shown(terms(a, b))}`,
                    `The pattern ${shown(terms(a, b))} goes up by the same amount each time. Write an expression for the $n$th term.`, `Give a formula for the term in position $n$ of the pattern ${shown(terms(a, b))}`,
                ]), ...ruleAnswer(a, b), worked: ruleSteps(a, b),
            } : null;
        },
        function findRuleDown(rng) {
            const a = -ri(rng, 2, 9), b = ri(rng, 30, 80);
            return {
                clue: rc(rng, [`The pattern ${shown(terms(a, b))} goes down by the same amount each time. Write a rule for the $n$th term.`, `Find a rule for the $n$th term of the decreasing pattern ${shown(terms(a, b))}`]),
                ...ruleAnswer(a, b), worked: ruleSteps(a, b),
            };
        },
        function farTerm(rng) {
            const [a, b] = up(rng), n = rc(rng, [20, 25, 30, 40, 50, 100]), v = a * n + b;
            return b ? {
                clue: rc(rng, [`Find the $${n}$th term of the pattern ${shown(terms(a, b))}`, `The pattern ${shown(terms(a, b))} continues in the same way. What is the term in position $${n}$?`, `What is the $${n}$th number in the pattern ${shown(terms(a, b))}?`]),
                ...number(v), worked: `${ruleSteps(a, b)}. Then $T = ${ruleAt(a, b, n)} = ${v}$`,
            } : null;
        },
        function shapesRule(rng) {
            const [shape, s] = rc(rng, SHAPES), a = s - 1, t = terms(a, 1, 3);
            return {
                clue: rc(rng, [
                    `A row of ${shape} is made from matchsticks, and each new shape shares one side with the last. One shape needs $${t[0]}$, two need $${t[1]}$ and three need $${t[2]}$. Write a rule for $T$, the number of matchsticks for $n$ shapes.`,
                    `Matchsticks make ${shape} in a line, where shapes next to each other share a side. Find a rule for $T$, the number of matchsticks needed for $n$ ${shape}.`,
                ]), ...ruleAnswer(a, 1), worked: `The first shape needs $${s}$ matchsticks and each new one needs $${a}$ more, because one side is shared. $${s} = ${a} + 1$, so $T = ${a}n + 1$`,
            };
        },
        function storyRule(rng) {
            const { S, a, b, says } = story(rng);
            return { clue: rc(rng, [`${says} Write a rule for $${S.V}$, ${S.of}.`, `${says} Find a formula for ${S.of}, using $${S.V}$ for the number.`]), ...ruleAnswer(a, b, S.V), worked: ruleSteps(a, b, S.V) };
        },
        function storyTerm(rng) {
            const { S, a, b, says } = story(rng), n = ri(rng, 8, 14), v = a * n + b;
            return { clue: `${says} Find ${S.of.replace('$n$', `$${n}$`)}.`, ...number(v), worked: `The first number is $${a + b}$ and there are $${n - 1}$ steps of $${a}$ after it: $${a + b} + ${n - 1} \\times ${a} = ${v}$` };
        },
    ],
    Hard: [
        function whichTerm(rng) {
            const [a, b] = up(rng), n = ri(rng, 15, 40), v = a * n + b;
            return b && a > 2 ? {
                clue: rc(rng, [`Which term of the pattern ${shown(terms(a, b))} is equal to $${v}$?`, `What is the position of $${v}$ in the pattern ${shown(terms(a, b))}?`, `In what position of the pattern ${shown(terms(a, b))} does $${v}$ appear?`]),
                ...number(n), worked: `The rule is $T = ${ruleOf(a, b)}$. Solve $${ruleOf(a, b)} = ${v}$: $${a}n = ${v - b}$, so $n = ${n}$`,
            } : null;
        },
        function isTerm(rng) {
            const [a, b] = up(rng), n = ri(rng, 12, 40), off = rng() < 0.5 ? 0 : ri(rng, 1, a - 1), v = a * n + b + off;
            return b && a > 2 ? {
                clue: rc(rng, [`Is $${v}$ a number in the pattern ${shown(terms(a, b))}? Answer {{constraint:yes or no}}, and give a reason.`, `The pattern ${shown(terms(a, b))} continues in the same way. Will it ever reach exactly $${v}$? Answer {{constraint:yes or no}}, and give a reason.`]),
                ...word(off ? 'No' : 'Yes'), answerDisplay: off ? `No, because $n$ would not be a whole number` : `Yes, it is term $${n}$`,
                worked: `The rule is $T = ${ruleOf(a, b)}$. Solving $${ruleOf(a, b)} = ${v}$ gives $${a}n = ${v - b}$, and $${v - b} \\div ${a}$ is ${off ? 'not a whole number' : `$${n}$`}`,
            } : null;
        },
        function twoTerms(rng) {
            const [a, b] = up(rng), p = ri(rng, 2, 5), q = p + ri(rng, 3, 7), P = a * p + b, Q = a * q + b;
            return b && P > 0 ? {
                clue: rc(rng, [`A pattern goes up by the same amount each time. Its ${th(p)} term is $${P}$ and its ${th(q)} term is $${Q}$. Write a rule for the $n$th term.`, `In a pattern that grows by equal steps, term $${p}$ is $${P}$ and term $${q}$ is $${Q}$. Find a rule for term $n$.`]),
                ...ruleAnswer(a, b), worked: `There are $${q - p}$ steps from $${P}$ to $${Q}$, so each step is $${Q - P} \\div ${q - p} = ${a}$. Then $${a} \\times ${p} = ${a * p}$, and $${P}$ is $${Math.abs(b)}$ ${b < 0 ? 'less' : 'more'}, so $T = ${ruleOf(a, b)}$`,
            } : null;
        },
        function boxes(rng) {
            const a = ri(rng, 3, 12), first = ri(rng, 2, 20), k = ri(rng, 2, 3), t = Array.from({ length: k + 2 }, (_, i) => first + a * i);
            return {
                clue: rc(rng, [`The numbers $${[first, ...Array(k).fill('\\square'), t[k + 1]].join(', ')}$ go up by equal steps. Find the missing numbers.`, `Fill in the boxes so that the pattern $${[first, ...Array(k).fill('\\square'), t[k + 1]].join(', ')}$ goes up by the same amount each time.`]),
                ...word(t.slice(1, -1).join(', ')), answerDisplay: `$${t.slice(1, -1).join(', ')}$`, worked: `There are $${k + 1}$ equal steps from $${first}$ to $${t[k + 1]}$, so each step is $${t[k + 1] - first} \\div ${k + 1} = ${a}$. The missing numbers are $${t.slice(1, -1).join(', ')}$`,
            };
        },
        function passes(rng) {
            const [a, b] = up(rng), top = rc(rng, [100, 150, 200, 250, 500]), n = Math.floor((top - b) / a) + 1, v = a * n + b;
            return b && a > 2 && (top - b) % a ? {
                clue: rc(rng, [`What is the first number greater than $${top}$ in the pattern ${shown(terms(a, b))}?`, `The pattern ${shown(terms(a, b))} continues in the same way. Find the first term that is more than $${top}$.`]),
                ...number(v), worked: `The rule is $T = ${ruleOf(a, b)}$. $${ruleOf(a, b)} = ${top}$ gives $n \\approx ${((top - b) / a).toFixed(1)}$, so use $n = ${n}$: $${ruleAt(a, b, n)} = ${v}$`,
            } : null;
        },
        function storyBack(rng) {
            const { S, a, b, says } = story(rng), n = ri(rng, 9, 16), v = a * n + b;
            return { clue: `${says} ${S.back(v)}`, ...word(`${S.at} ${n}`), answerDisplay: `${S.at} $${n}$`, worked: `The rule is $${S.V} = ${ruleOf(a, b)}$. Solve $${ruleOf(a, b)} = ${v}$: $${a}n = ${v - b}$, so $n = ${n}$` };
        },
        function storyTotal(rng) {
            const { S, a, b, says } = story(rng), k = rc(rng, [6, 8, 10]), first = a + b, last = a * k + b, total = (first + last) * k / 2;
            const ask = { S: `How many seats are there in the first $${k}$ rows altogether?`, P: `How many pages does the student read in the first $${k}$ days altogether?`, B: `How many bricks are there in the top $${k}$ rows altogether?` }[S.V];
            return ask ? { clue: `${says} ${ask}`, ...number(total), worked: `The last of these numbers is $${first} + ${k - 1} \\times ${a} = ${last}$. Pair the first with the last: $${k / 2}$ pairs of $${first} + ${last} = ${first + last}$ make $${total}$` } : null;
        },
        function lastPositive(rng) {
            const a = ri(rng, 4, 9), b = ri(rng, 70, 130), n = Math.ceil(b / a) - 1, v = b - a * n;
            return {
                clue: rc(rng, [`What is the last positive number in the pattern ${shown(terms(-a, b))}?`, `The pattern ${shown(terms(-a, b))} keeps going down. Find the last term that is greater than $0$.`]),
                ...number(v), worked: `The rule is $T = ${b} - ${a}n$. $${b} \\div ${a}$ is $${Math.floor(b / a)}$${b % a ? ` with $${b % a}$ left over` : ' exactly'}, so the last positive term is number $${n}$: $${b} - ${a} \\times ${n} = ${v}$`,
            };
        },
    ],
};

/** Linear Relationships: pattern-rule. */
export const numberPattern = (rng, diff) => { const kind = rc(rng, SKILL[diff]); const q = attempt(() => kind(rng)); return q && { ...q, exact: true }; };
