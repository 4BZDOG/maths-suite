// generators/topics/senior/ext2Proof.js — Extension 2, The nature of proof (ME2-12-01).
//   Easy   — a term, a symbol, a counterexample, the first line of a proof
//   Medium — a short proof, or one that needs a known result
//   Hard   — a proof with more than one idea in it

import { mcq, rc, rcFresh, ri } from '../../genUtils.js';
import { amount, say } from '../../shared/senior.js';
import { coef, lin, poly, tex } from '../../shared/calcTex.js';

const PROOF = say('Proof in the working');
/** A question drawn from a list of [clue, answer or null for a proof, working], each in turn. */
const from = (list, key) => (rng) => { const [clue, a, worked] = rcFresh(rng, list, `ext2 ${key}`); return { clue, ...(a ? say(a) : PROOF), worked }; };
const named = (name, f) => Object.defineProperty(f, 'name', { value: name });
const PRIMES = [2, 3, 5, 7, 11, 13];

// ── Language and notation ───────────────────────────────────────────────────────
// [P, Q, not P, not Q, whether P ⇒ Q is true, whether Q ⇒ P is true, why the converse holds or fails]
const IFS = [
    ['a number is divisible by $6$', 'it is divisible by $3$', 'a number is not divisible by $6$', 'it is not divisible by $3$', 1, 0, '$9$ is divisible by $3$ but not by $6$'],
    ['a quadrilateral is a square', 'it is a rhombus', 'a quadrilateral is not a square', 'it is not a rhombus', 1, 0, 'A rhombus need not have right angles'],
    ['$x = 3$', '$x^2 = 9$', '$x \\ne 3$', '$x^2 \\ne 9$', 1, 0, '$x = -3$ also gives $x^2 = 9$'],
    ['a triangle is equilateral', 'it is isosceles', 'a triangle is not equilateral', 'it is not isosceles', 1, 0, 'Sides of $3$, $3$ and $4$ make an isosceles triangle that is not equilateral'],
    ['$n$ is even', '$n^2$ is even', '$n$ is odd', '$n^2$ is odd', 1, 1, 'If $n$ were odd, $n^2$ would be odd'],
    ['$x > 5$', '$x > 2$', '$x \\le 5$', '$x \\le 2$', 1, 0, '$x = 3$ is more than $2$ but not more than $5$'],
    ['two angles are vertically opposite', 'they are equal', 'two angles are not vertically opposite', 'they are not equal', 1, 0, 'The base angles of an isosceles triangle are equal but not vertically opposite'],
    ['$x$ and $y$ are both odd', '$x + y$ is even', '$x$ and $y$ are not both odd', '$x + y$ is odd', 1, 0, '$2 + 4 = 6$ is even, with neither number odd'],
    ['a number is a multiple of $4$', 'it is even', 'a number is not a multiple of $4$', 'it is not even', 1, 0, '$6$ is even but not a multiple of $4$'],
    ['a quadrilateral has four right angles', 'it is a rectangle', 'a quadrilateral does not have four right angles', 'it is not a rectangle', 1, 1, 'Every rectangle has four right angles'],
];
// [statement, its negation, why]
const NEGATE = [
    ['All prime numbers are odd', 'There is a prime number that is not odd', 'To deny "all", one exception is enough'],
    ['There is a real number with $x^2 = -1$', 'For every real number $x$, $x^2 \\ne -1$', 'To deny "there is", every case must fail'],
    ['$x > 2$ and $x < 7$', '$x \\le 2$ or $x \\ge 7$', 'The negation of "$P$ and $Q$" is "not $P$ or not $Q$"'],
    ['$x < 1$ or $x > 4$', '$x \\ge 1$ and $x \\le 4$', 'The negation of "$P$ or $Q$" is "not $P$ and not $Q$"'],
    ['Every student in the class passed', 'At least one student in the class did not pass', 'To deny "every", one exception is enough'],
    ['$\\forall n \\in \\mathbb{Z}, n^2 \\ge n$', '$\\exists n \\in \\mathbb{Z}, n^2 < n$', '"For all" becomes "there exists", and $\\ge$ becomes $<$'],
    ['$\\exists x \\in \\mathbb{R}, x^3 = 7$', '$\\forall x \\in \\mathbb{R}, x^3 \\ne 7$', '"There exists" becomes "for all", and $=$ becomes $\\ne$'],
    ['If it rains, the game is cancelled', 'It rains and the game is not cancelled', 'The negation of "$P$ implies $Q$" is "$P$ and not $Q$"'],
    ['If $n$ is prime, then $n$ is odd', '$n$ is prime and $n$ is even', 'The negation of "$P$ implies $Q$" is "$P$ and not $Q$"'],
];
export const LANGUAGE = {
    Easy: [
        function converse(rng) {
            const [p, q] = rcFresh(rng, IFS, 'ext2 converse'), y = q.replace(/^(it|they) (is|has|are)/, (_, t, v) => (/angles/.test(p) ? `two angles ${v}` : `${/number/.test(p) ? 'a number' : /quadrilateral/.test(p) ? 'a quadrilateral' : 'a triangle'} ${v}`)), z = p.replace(/^a (number|quadrilateral|triangle) /, 'it ').replace(/^two angles /, 'they ');
            return { clue: `Write the converse of "If ${p}, then ${q}".`, ...say(`If ${y}, then ${z}`), worked: 'The converse of "$P$ implies $Q$" is "$Q$ implies $P$", so swap the two parts' };
        },
        function symbols(rng) {
            const [s, w] = rcFresh(rng, [['P \\Rightarrow Q', 'If $P$ then $Q$'], ['P \\iff Q', '$P$ if and only if $Q$'], ['\\neg P', 'not $P$'], ['P \\land Q', '$P$ and $Q$'], ['P \\lor Q', '$P$ or $Q$'], ['\\neg Q \\Rightarrow \\neg P', 'If not $Q$ then not $P$']], 'ext2 symbols');
            return rc(rng, [0, 1]) ? { clue: `Write in words: $${s}$.`, ...say(w), worked: 'Write a word for each symbol: an arrow is "implies", a double arrow is "if and only if", $\\neg$ is "not", $\\land$ is "and", $\\lor$ is "or"' } : { clue: `Write in symbols: "${w}".`, ...tex(s), worked: '"Implies" is an arrow, "if and only if" is a double arrow, "not" is $\\neg$, "and" is $\\land$, "or" is $\\lor$' };
        },
        function quantifiers(rng) {
            const [s, w] = rcFresh(rng, [['\\forall x \\in \\mathbb{R}, x^2 \\ge 0', 'The square of every real number is at least $0$'], ['\\exists n \\in \\mathbb{Z}, n^2 = 16', 'There is an integer whose square is $16$'], ['\\forall n \\in \\mathbb{Z}, 2n \\text{ is even}', 'Twice any integer is even'], ['\\exists x \\in \\mathbb{R}, x + 5 = 0', 'There is a real number that gives $0$ when $5$ is added'], ['\\forall a, b \\in \\mathbb{R}, ab = ba', 'The order of multiplying two real numbers does not matter'], ['\\exists x \\in \\mathbb{R}, x^2 = x', 'There is a real number equal to its own square']], 'ext2 quant');
            return { clue: `Write in words: $${s}$.`, ...say(w), worked: '$\\forall$ is "for all" and $\\exists$ is "there exists". $\\mathbb{R}$ is the real numbers and $\\mathbb{Z}$ the integers' };
        },
        function negateSimple(rng) {
            const [s, v, why] = rcFresh(rng, NEGATE.slice(0, 5), 'ext2 neg1');
            return { clue: `Write the negation of: ${s}.`, ...say(v), worked: why };
        },
        function isStatement(rng) {
            const [s, v, why] = rcFresh(rng, [['$7$ is an even number', 'Yes', 'It is false, and a statement may be false'], ['Is $n$ prime?', 'No', 'A question is neither true nor false'], ['$2 + 2 = 4$', 'Yes', 'It is true'], ['Solve the equation', 'No', 'An instruction is neither true nor false'], ['Every square is a rectangle', 'Yes', 'It is true'], ['Draw a triangle', 'No', 'An instruction is neither true nor false'], ['There are infinitely many primes', 'Yes', 'It is true']], 'ext2 stmt');
            return { clue: `Is this a statement in the sense used in proofs: "${s}"? Give a reason.`, ...say(v), worked: `A statement is either true or false. ${why}` };
        },
    ],
    Medium: [
        function contrapositive(rng) {
            const [p, q, np, nq] = rcFresh(rng, IFS, 'ext2 contra'), who = /angles/.test(p) ? 'two angles' : /number/.test(p) ? 'a number' : /quadrilateral/.test(p) ? 'a quadrilateral' : 'a triangle';
            const a = nq.replace(/^(it|they) /, `${who} `), b = np.replace(/^(a number|a quadrilateral|a triangle) /, 'it ').replace(/^two angles /, 'they ');
            return { clue: `Write the contrapositive of "If ${p}, then ${q}".`, ...say(`If ${a}, then ${b}`), worked: 'The contrapositive of "$P$ implies $Q$" is "not $Q$ implies not $P$". Swap the parts and negate both' };
        },
        function converseTrue(rng) {
            const [p, q, , , , t, why] = rcFresh(rng, IFS, 'ext2 conv true');
            return { clue: `Is the converse of this statement true? If ${p}, then ${q}.`, ...say(t ? 'Yes' : 'No'), worked: `The converse says that the second part gives the first\n${why}` };
        },
        function equivalence(rng) {
            const [p, q, , , , t, why] = rcFresh(rng, IFS, 'ext2 equiv');
            return { clue: `$P$ is "${p}" and $Q$ is "${q}". Is $P \\iff Q$ true?`, ...say(t ? 'Yes' : 'No'), worked: `"$P$ implies $Q$" is true, so look at "$Q$ implies $P$"\n${why}` };
        },
        function negateSymbols(rng) {
            const [s, v, why] = rcFresh(rng, NEGATE.slice(5), 'ext2 neg2');
            return { clue: `Write the negation of: ${s}.`, ...say(v), worked: why };
        },
        function negateRule(rng) {
            const [s, v, why] = rcFresh(rng, [['\\neg(P \\land Q)', '\\neg P \\lor \\neg Q', '"$P$ and $Q$" fails when at least one of them fails'], ['\\neg(P \\lor Q)', '\\neg P \\land \\neg Q', '"$P$ or $Q$" fails only when both fail'], ['\\neg(P \\Rightarrow Q)', 'P \\land \\neg Q', 'An implication fails only when $P$ is true and $Q$ is false'], ['\\neg(\\neg P)', 'P', 'Denying a denial gives the statement back'], ['\\neg(P \\land \\neg Q)', '\\neg P \\lor Q', 'Negate both parts and change "and" to "or"'], ['\\neg(\\neg P \\lor Q)', 'P \\land \\neg Q', 'Negate both parts and change "or" to "and"']], 'ext2 neg rule');
            return { clue: `Write $${s}$ without the brackets.`, ...tex(v), worked: `${why}: $${v}$` };
        },
    ],
    Hard: [
        function equivalentForm(rng) {
            const [s, good, bad, why] = rcFresh(rng, [
                ['P \\Rightarrow Q', '\\neg Q \\Rightarrow \\neg P', ['Q \\Rightarrow P', '\\neg P \\Rightarrow \\neg Q', 'P \\land \\neg Q'], 'An implication is equivalent to its contrapositive'],
                ['P \\Rightarrow Q', '\\neg P \\lor Q', ['P \\land Q', 'P \\lor \\neg Q', 'Q \\Rightarrow P'], 'It fails only when $P$ is true and $Q$ is false, so it says "not $P$, or $Q$"'],
                ['\\neg P \\Rightarrow Q', '\\neg Q \\Rightarrow P', ['Q \\Rightarrow \\neg P', 'P \\Rightarrow \\neg Q', '\\neg P \\land Q'], 'Take the contrapositive: negate both parts and swap them'],
                ['P \\Rightarrow \\neg Q', 'Q \\Rightarrow \\neg P', ['\\neg Q \\Rightarrow P', '\\neg P \\Rightarrow Q', 'P \\land Q'], 'Take the contrapositive: negate both parts and swap them'],
            ], 'ext2 equiv form');
            return { ...mcq(rng, `Which statement is equivalent to $${s}$?`, [good, ...bad].map(t => `$${t}$`)), worked: why };
        },
        function negateNested(rng) {
            const [s, v, why] = rcFresh(rng, [['\\forall x \\in \\mathbb{R}, \\exists y \\in \\mathbb{R}, y > x', '\\exists x \\in \\mathbb{R}, \\forall y \\in \\mathbb{R}, y \\le x', 'The original says that no real number is the largest, which is true, so the negation is false'], ['\\exists m \\in \\mathbb{Z}, \\forall n \\in \\mathbb{Z}, mn = n', '\\forall m \\in \\mathbb{Z}, \\exists n \\in \\mathbb{Z}, mn \\ne n', 'The original is true, with $m = 1$, so the negation is false'], ['\\forall n \\in \\mathbb{Z}, \\exists m \\in \\mathbb{Z}, n = 2m', '\\exists n \\in \\mathbb{Z}, \\forall m \\in \\mathbb{Z}, n \\ne 2m', 'The original says that every integer is even, which is false, so the negation is true'], ['\\exists x \\in \\mathbb{R}, \\forall y \\in \\mathbb{R}, x < y', '\\forall x \\in \\mathbb{R}, \\exists y \\in \\mathbb{R}, x \\ge y', 'The original says that there is a smallest real number, which is false, so the negation is true']], 'ext2 nested');
            return { clue: `Write the negation of $${s}$, and say which of the two is true.`, ...say(`$${v}$; ${/negation is true/.test(why) ? 'the negation' : 'the original'}`), worked: `Change each quantifier and negate what follows: $${v}$\n${why}` };
        },
        function proveContra(rng) {
            const [c, w] = rcFresh(rng, [['if $n^2$ is even, then $n$ is even', 'Contrapositive: if $n$ is odd, then $n^2$ is odd\nLet $n = 2k + 1$. Then $n^2 = 4k^2 + 4k + 1$, which is $2(2k^2 + 2k) + 1$\nThis is odd, so the contrapositive is true, and so is the statement'], ['if $n^2$ is not divisible by $3$, then $n$ is not divisible by $3$', 'Contrapositive: if $n$ is divisible by $3$, then so is $n^2$\nLet $n = 3k$. Then $n^2 = 9k^2$, which is $3(3k^2)$\nThe contrapositive is true, and so is the statement'], ['if $x + y > 10$, then $x > 5$ or $y > 5$', 'Contrapositive: if $x \\le 5$ and $y \\le 5$, then $x + y \\le 10$\nAdding the two inequalities gives $x + y \\le 10$\nThe contrapositive is true, and so is the statement'], ['if $mn$ is odd, then $m$ and $n$ are both odd', 'Contrapositive: if $m$ or $n$ is even, then $mn$ is even\nLet $m = 2k$. Then $mn = 2(kn)$, which is even, and the same holds for $n$\nThe contrapositive is true, and so is the statement'], ['if $5n + 2$ is odd, then $n$ is odd', 'Contrapositive: if $n$ is even, then $5n + 2$ is even\nLet $n = 2k$. Then $5n + 2 = 10k + 2$, which is $2(5k + 1)$\nThe contrapositive is true, and so is the statement']], 'ext2 by contra');
            return { clue: `For integers and real numbers as needed, prove by the contrapositive: ${c}.`.replace('For integers and real numbers as needed, prove', /x \+ y/.test(c) ? 'For real $x$ and $y$, prove' : /mn/.test(c) ? 'For integers $m$ and $n$, prove' : 'For an integer $n$, prove'), ...PROOF, worked: w };
        },
        function proveIff(rng) {
            const d = rc(rng, [2, 3, 5]);
            return rcFresh(rng, [0, 1], 'ext2 iff') ? { clue: `Prove that, for an integer $n$, $n$ is divisible by $${d}$ if and only if $n + ${d * 2}$ is divisible by $${d}$.`, ...PROOF, worked: `If $n = ${d}k$, then $n + ${2 * d} = ${d}(k + 2)$, a multiple of $${d}$\nIf $n + ${2 * d} = ${d}m$, then $n = ${d}(m - 2)$, a multiple of $${d}$\nBoth directions hold, so the statements are equivalent` } : { clue: 'Prove that, for an integer $n$, $n$ is odd if and only if $n^2$ is odd.', ...PROOF, worked: 'If $n = 2k + 1$, then $n^2 = 2(2k^2 + 2k) + 1$, which is odd\nFor the other direction use the contrapositive: if $n = 2k$, then $n^2 = 2(2k^2)$, which is even\nBoth directions hold, so the statements are equivalent' };
        },
        function knights(rng) {
            const [c, a, w] = rcFresh(rng, [['"If I study, I pass." Lee did not pass. What can you conclude?', 'Lee did not study', 'The contrapositive is "If I do not pass, I did not study", and it is equivalent to the statement'], ['"If a shape is a kite, its diagonals are perpendicular." A shape has perpendicular diagonals. Must it be a kite?', 'No', 'That would use the converse, which need not be true\nA quadrilateral can have perpendicular diagonals of any lengths that do not bisect each other'], ['"If $n$ is a multiple of $4$, then $n$ is even." $n$ is odd. What can you conclude?', '$n$ is not a multiple of $4$', 'The contrapositive is "If $n$ is odd, then $n$ is not a multiple of $4$", and it is equivalent to the statement'], ['"If the alarm rings, the door is open." The alarm is not ringing. Must the door be closed?', 'No', 'The statement says nothing about what happens when the alarm is silent\n"Not $P$ implies not $Q$" is the contrapositive of the converse, which need not be true']], 'ext2 deduce');
            return { clue: c, ...say(a), worked: w };
        },
    ],
};

// ── Direct proof, contradiction and counterexample ──────────────────────────────
export const METHODS = {
    Easy: [
        named('counterexample', from([
            ['Give a counterexample: all prime numbers are odd.', '$2$', '$2$ is prime and even'], ['Give a counterexample: $n^2 > n$ for every integer $n$.', '$n = 1$', '$1^2 = 1$, which is not more than $1$. $n = 0$ works too'],
            ['Give a counterexample: if $a > b$, then $a^2 > b^2$.', '$a = 1$, $b = -2$', '$1 > -2$, but $1^2 = 1$ and $(-2)^2 = 4$'], ['Give a counterexample: the sum of two irrational numbers is irrational.', '$\\sqrt{2}$ and $-\\sqrt{2}$', '$\\sqrt{2} + (-\\sqrt{2})$ is $0$, which is rational'],
            ['Give a counterexample: $\\sqrt{x^2} = x$ for every real $x$.', '$x = -3$', '$\\sqrt{(-3)^2} = 3$, which is not $-3$'], ['Give a counterexample: if $ab$ is a multiple of $6$, then $a$ or $b$ is a multiple of $6$.', '$a = 2$, $b = 3$', '$2 \\times 3 = 6$, but neither number is a multiple of $6$'],
            ['Give a counterexample: $(a + b)^2 = a^2 + b^2$ for all real $a$ and $b$.', '$a = 1$, $b = 1$', '$(1 + 1)^2 = 4$, but $1^2 + 1^2 = 2$'],
        ], 'counter')),
        function setUpParity(rng) {
            const [w, v] = rcFresh(rng, [['an even integer', '2k'], ['an odd integer', '2k + 1'], ['a multiple of $3$', '3k'], ['a multiple of $5$', '5k'], ['one more than a multiple of $4$', '4k + 1'], ['two more than a multiple of $3$', '3k + 2'], ['the square of an even integer', '(2k)^2'], ['the square of an odd integer', '(2k + 1)^2']], 'ext2 let');
            return { clue: `To begin a proof, write ${w} in terms of an integer $k$.`, ...tex(v), worked: `Every such number has the form $${v}$ for some integer $k$` };
        },
        function assumeFor(rng) {
            const [c, a] = rcFresh(rng, [['$\\sqrt{2}$ is irrational', '$\\sqrt{2} = \\frac{p}{q}$, where $p$ and $q$ are integers with no common factor'], ['there is no largest integer', 'There is a largest integer, $N$'], ['$\\log_2 3$ is irrational', '$\\log_2 3 = \\frac{p}{q}$, where $p$ and $q$ are positive integers'], ['there are infinitely many primes', 'There are finitely many primes'], ['if $n^2$ is even, then $n$ is even', '$n^2$ is even and $n$ is odd'], ['there is no smallest positive real number', 'There is a smallest positive real number, $x$']], 'ext2 assume');
            return { clue: `You are proving by contradiction that ${c}. What do you assume?`, ...say(a), worked: 'Assume the negation of the result, and look for something impossible' };
        },
        function trueOrFalse(rng) {
            const [c, a, w] = rcFresh(rng, [['The product of two odd integers is odd.', 'True', '$(2a + 1)(2b + 1) = 2(2ab + a + b) + 1$, which is odd'], ['The sum of two primes is even.', 'False', '$2 + 3 = 5$, which is odd'], ['The sum of three consecutive integers is a multiple of $3$.', 'True', '$n + (n + 1) + (n + 2) = 3(n + 1)$'], ['$n^2 + n + 11$ is prime for every positive integer $n$.', 'False', '$n = 11$ gives $121 + 11 + 11 = 143$, and $143 = 11 \\times 13$'], ['The difference of two odd integers is even.', 'True', '$(2a + 1) - (2b + 1) = 2(a - b)$'], ['Every rational number has a rational square root.', 'False', '$2$ is rational, but $\\sqrt{2}$ is irrational']], 'ext2 tf');
            return { clue: `True or false? Give a proof or a counterexample. ${c}`, ...say(a), worked: w };
        },
        function consecutiveSum(rng) {
            const k = rc(rng, [3, 5, 7, 9]), s = k * (k - 1) / 2;
            return { clue: `Prove that the sum of $${k}$ consecutive integers is a multiple of $${k}$.`, ...PROOF, worked: `Let the first be $n$. The sum is $${k}n + ${s}$, which is $${k}(n + ${s / k})$. This is a multiple of $${k}$` };
        },
    ],
    Medium: [
        named('directProof', from([
            ['Prove that the square of an odd integer is one more than a multiple of $8$.', null, 'Let $n = 2k + 1$. Then $n^2 = 4k^2 + 4k + 1$, which is $4k(k + 1) + 1$\nOne of $k$ and $k + 1$ is even, so $4k(k + 1)$ is a multiple of $8$'],
            ['Prove that $n^3 - n$ is divisible by $6$ for every integer $n$.', null, '$n^3 - n = (n - 1)n(n + 1)$, the product of three consecutive integers\nOne of them is a multiple of $3$ and at least one is even, so the product is a multiple of $6$'],
            ['Prove that the difference of the squares of two consecutive integers is odd.', null, 'Let the integers be $n$ and $n + 1$\n$(n + 1)^2 - n^2 = 2n + 1$, which is odd'],
            ['Prove that if $a$ divides $b$ and $a$ divides $c$, then $a$ divides $b + c$.', null, 'Let $b = ma$ and $c = na$ for integers $m$ and $n$\n$b + c = (m + n)a$, and $m + n$ is an integer, so $a$ divides $b + c$'],
            ['Prove that the product of two rational numbers is rational.', null, 'Let the numbers be $\\frac{a}{b}$ and $\\frac{c}{d}$, with integers $a, b, c, d$ and $b, d \\ne 0$\nTheir product is $\\frac{ac}{bd}$, where $ac$ and $bd$ are integers and $bd \\ne 0$'],
            ['Prove that a two-digit number minus the number with its digits reversed is a multiple of $9$.', null, 'Let the digits be $a$ and $b$. The numbers are $10a + b$ and $10b + a$\nTheir difference is $9a - 9b$, which is $9(a - b)$'],
        ], 'direct')),
        function surdProof(rng) {
            const p = rc(rng, PRIMES);
            return { clue: `Prove by contradiction that $\\sqrt{${p}}$ is irrational.`, ...PROOF, worked: `Assume $\\sqrt{${p}} = \\frac{a}{b}$ with integers that share no common factor. Then $a^2 = ${p}b^2$, so $${p}$ divides $a^2$, and $${p}$ divides $a$\nLet $a = ${p}c$. Then $${p * p}c^2 = ${p}b^2$, so $b^2 = ${p}c^2$ and $${p}$ divides $b$ too\n$a$ and $b$ share the factor $${p}$, which is a contradiction` };
        },
        function logProof(rng) {
            const [a, b] = rcFresh(rng, [[2, 3], [2, 5], [3, 5], [2, 7], [3, 7], [5, 2], [10, 3]], 'ext2 log irr');
            return { clue: `Prove by contradiction that $\\log_{${a}} ${b}$ is irrational.`, ...PROOF, worked: `Assume $\\log_{${a}} ${b} = \\frac{p}{q}$ with positive integers $p$ and $q$. Then $${a}^p = ${b}^q$\n${a === 10 ? 'The left side is even and the right side is odd' : `The left side has only the prime factor $${a}$, and the right side only $${b}$`}\nThis is impossible, so $\\log_{${a}} ${b}$ is irrational` };
        },
        function irrationalSum(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 2, 7), p = rc(rng, PRIMES);
            return { clue: `Given that $\\sqrt{${p}}$ is irrational, prove that $${a} + ${b}\\sqrt{${p}}$ is irrational.`, ...PROOF, worked: `Assume $${a} + ${b}\\sqrt{${p}} = r$, where $r$ is rational\nThen $\\sqrt{${p}} = \\frac{r - ${a}}{${b}}$, which is rational\nThis contradicts $\\sqrt{${p}}$ being irrational` };
        },
        named('disprove', from([
            ['Prove or disprove: if $n$ is an integer and $n^2$ is divisible by $4$, then $n$ is divisible by $4$.', 'False', 'Take $n = 2$. $n^2 = 4$ is divisible by $4$\n$2$ is not divisible by $4$, so this is a counterexample'],
            ['Prove or disprove: $2^n + 1$ is prime for every positive integer $n$.', 'False', 'Take $n = 3$. $2^3 + 1 = 9$\n$9 = 3 \\times 3$ is not prime, so this is a counterexample'],
            ['Prove or disprove: the product of an irrational number and a non-zero rational number is irrational.', 'True', 'Let $x$ be irrational and $r \\ne 0$ rational. Assume $rx = s$, with $s$ rational\nThen $x = \\frac{s}{r}$ is rational, which is a contradiction'],
            ['Prove or disprove: the product of two irrational numbers is irrational.', 'False', 'Take $\\sqrt{2}$ and $\\sqrt{8}$\n$\\sqrt{2} \\times \\sqrt{8} = 4$, which is rational'],
            ['Prove or disprove: $n^2 + 3n$ is even for every integer $n$.', 'True', '$n^2 + 3n = n(n + 3)$\n$n$ and $n + 3$ differ by $3$, so one of them is even, and the product is even'],
        ], 'disprove')),
    ],
    Hard: [
        named('deeper', from([
            ['Prove that there are infinitely many prime numbers.', null, 'Assume there are finitely many: $p_1, p_2, \\ldots, p_n$. Let $N = p_1p_2 \\ldots p_n + 1$\nDividing $N$ by any $p_i$ leaves a remainder of $1$, so no prime in the list divides $N$\n$N > 1$ has a prime factor, which is not in the list. This is a contradiction'],
            ['Prove that there are no integers $a$ and $b$ with $a^2 - 4b = 2$.', null, 'Assume there are. Then $a^2 = 2 + 4b$ is even, so $a$ is even. Let $a = 2c$\n$4c^2 - 4b = 2$, so $2(c^2 - b) = 1$\nThe left side is even and $1$ is odd, which is a contradiction'],
            ['Prove that $a^2 + b^2$ is never $3$ more than a multiple of $4$, for integers $a$ and $b$.', null, '$(2k)^2 = 4k^2$ and $(2k + 1)^2 = 4(k^2 + k) + 1$\nSo a square leaves a remainder of $0$ or $1$ when divided by $4$\nThe sum of two squares leaves $0$, $1$ or $2$, and never $3$'],
            ['Prove that if $a$, $b$ and $c$ are odd integers, then $ax^2 + bx + c = 0$ has no rational root.', null, 'Assume a root $\\frac{p}{q}$ with no common factor. Then $ap^2 + bpq + cq^2 = 0$\nIf $p$ and $q$ are both odd, each term is odd, and three odd numbers cannot add to $0$\nIf just one is even, exactly one term is odd, and the sum is odd. Both cases contradict the sum being $0$'],
            ['Prove that $\\sqrt{2} + \\sqrt{3}$ is irrational. You may use the fact that $\\sqrt{6}$ is irrational.', null, 'Assume $\\sqrt{2} + \\sqrt{3} = r$, where $r$ is rational\nSquare both sides: $5 + 2\\sqrt{6} = r^2$, so $\\sqrt{6} = \\frac{r^2 - 5}{2}$\nThe right side is rational, which contradicts $\\sqrt{6}$ being irrational'],
        ], 'deep')),
        function composite(rng) {
            const a = ri(rng, 2, 5);
            return { clue: `Prove that $n^2 - ${a * a}$ is never prime for an integer $n > ${a + 1}$.`, ...PROOF, worked: `$n^2 - ${a * a} = (n - ${a})(n + ${a})$\n$n > ${a + 1}$ gives $n - ${a} > 1$ and $n + ${a} > 1$\nSo it is a product of two integers that are both more than $1$, and is not prime` };
        },
        function divisibility(rng) {
            const m = rc(rng, [3, 5]);
            return m === 3 ? { clue: 'Prove that if an integer $n$ is not a multiple of $3$, then $n^2 - 1$ is a multiple of $3$.', ...PROOF, worked: 'If $n = 3k + 1$, then $n^2 - 1 = 9k^2 + 6k$, which is $3(3k^2 + 2k)$\nIf $n = 3k + 2$, then $n^2 - 1 = 9k^2 + 12k + 3$, which is $3(3k^2 + 4k + 1)$\nThese are the only cases, so the result is true' } : { clue: 'Prove that the square of an integer is never $2$ or $3$ more than a multiple of $5$.', ...PROOF, worked: 'Every integer is $5k$, $5k \\pm 1$ or $5k \\pm 2$\nThe squares are $25k^2$, $25k^2 \\pm 10k + 1$ and $25k^2 \\pm 20k + 4$\nThey leave remainders of $0$, $1$ and $4$ when divided by $5$, never $2$ or $3$' };
        },
        function findError(rng) {
            const [c, a, w] = rcFresh(rng, [['Let $a = b$. Then $a^2 = ab$, so $a^2 - b^2 = ab - b^2$ and $(a - b)(a + b) = b(a - b)$. So $a + b = b$, and $2 = 1$.', 'It divides by $a - b$, which is $0$', '$a = b$, so $a - b = 0$\nDividing both sides by $0$ is not allowed, so the last step fails'], ['To prove $n^2 \\ge n$ for all real $n$: it is true for $n = 1, 2, 3, 4$ and $5$, so it is always true.', 'Examples do not prove a general statement', 'It was checked only for five values\n$n = 0.5$ gives $0.25 \\ge 0.5$, which is false'], ['To prove that $x = 2$ is the only solution of $x^2 = 4$: put $x = 2$, and $2^2 = 4$.', 'It shows that $2$ is a solution, not the only one', 'It proves "if $x = 2$ then $x^2 = 4$", which is the converse of what is needed\n$x = -2$ is also a solution'], ['$\\sqrt{x + 2} = x$, so $x + 2 = x^2$ and $x = 2$ or $x = -1$. So the equation has two solutions.', 'Squaring is not reversible, and $x = -1$ fails', 'Each step says "if", not "if and only if"\n$x = -1$ gives $\\sqrt{1} = 1$, which is not $-1$, so $x = 2$ is the only solution']], 'ext2 error');
            return { clue: `What is wrong with this argument? ${c}`, ...say(a), worked: w };
        },
    ],
};

// ── Inequalities ────────────────────────────────────────────────────────────────
export const INEQUALITY = {
    Easy: [
        function squareForm(rng) {
            const k = ri(rng, 1, 9);
            return { clue: `Prove that $x^2 + ${k * k} \\ge ${2 * k}x$ for every real $x$.`, ...PROOF, worked: `$x^2 - ${2 * k}x + ${k * k} = (x - ${k})^2$, which is at least $0$. So $x^2 + ${k * k} \\ge ${2 * k}x$` };
        },
        function whenEqual(rng) {
            const k = ri(rng, 1, 9);
            return { clue: `$x^2 + ${k * k} \\ge ${2 * k}x$ for every real $x$. When are the two sides equal?`, ...tex(`x = ${k}`), worked: `The difference is $(x - ${k})^2$, which is $0$ only when $x = ${k}$` };
        },
        function amgmValue(rng) {
            const [a, b] = rcFresh(rng, [[4, 9], [1, 9], [4, 16], [2, 8], [3, 27], [5, 20], [9, 16], [2, 18], [4, 25]], 'ext2 amgm'), m = (a + b) / 2, g = Math.sqrt(a * b);
            return { clue: `Find the arithmetic mean and the geometric mean of $${a}$ and $${b}$, and write the inequality between them.`, ...say(`$${m} \\ge ${g}$`), worked: `$\\frac{${a} + ${b}}{2} = ${m}$ and $\\sqrt{${a} \\times ${b}} = ${g}$` };
        },
        function completeSquare(rng) {
            const h = ri(rng, 1, 6), c = ri(rng, 1, 9), s = rc(rng, [1, -1]);
            return { clue: `Prove that $${poly([h * h + c, 2 * h * s, 1])} > 0$ for every real $x$.`, ...PROOF, worked: `It equals $(${lin(1, h * s)})^2 + ${c}$. The square is at least $0$, so the total is at least $${c}$` };
        },
        function properties(rng) {
            const [q, a, w] = rcFresh(rng, [['If $a > b$ and $c < 0$, which is greater, $ac$ or $bc$?', '$bc$', 'Multiplying by a negative number turns the inequality round'], ['If $a > b > 0$, which is greater, $\\frac{1}{a}$ or $\\frac{1}{b}$?', '$\\frac{1}{b}$', 'Divide both sides of $a > b$ by $ab$, which is positive: $\\frac{1}{b} > \\frac{1}{a}$'], ['If $a > b$, must $a - c > b - c$?', 'Yes', 'Taking the same number from both sides keeps the order'], ['If $a > b$, must $a^2 > b^2$?', 'No', '$a = 1$ and $b = -2$ give $1 < 4$. It holds when $a > b \\ge 0$'], ['If $a > b$ and $c > d$, must $a + c > b + d$?', 'Yes', '$a + c > b + c$, and $b + c > b + d$'], ['If $a > b$ and $c > d$, must $a - c > b - d$?', 'No', '$a = 2, b = 1, c = 5, d = 0$ give $-3 < 1$']], 'ext2 ineq props');
            return { clue: q, ...say(a), worked: w };
        },
    ],
    Medium: [
        named('standard', from([
            ['Prove that $a^2 + b^2 \\ge 2ab$ for all real $a$ and $b$.', null, '$a^2 + b^2 - 2ab = (a - b)^2$\nA square is at least $0$, so $a^2 + b^2 \\ge 2ab$'],
            ['Prove that $\\frac{a + b}{2} \\ge \\sqrt{ab}$ for $a, b \\ge 0$.', null, '$(\\sqrt{a} - \\sqrt{b})^2 \\ge 0$, so $a - 2\\sqrt{ab} + b \\ge 0$\n$a + b \\ge 2\\sqrt{ab}$. Divide by $2$'],
            ['Prove that $\\frac{a}{b} + \\frac{b}{a} \\ge 2$ for $a, b > 0$.', null, '$\\frac{a}{b} + \\frac{b}{a} - 2 = \\frac{a^2 + b^2 - 2ab}{ab}$, which is $\\frac{(a - b)^2}{ab}$\nThe top is at least $0$ and $ab > 0$, so the difference is at least $0$'],
            ['Prove that $(a + b)^2 \\le 2(a^2 + b^2)$ for all real $a$ and $b$.', null, '$2(a^2 + b^2) - (a + b)^2 = a^2 - 2ab + b^2$\nThis is $(a - b)^2$, which is at least $0$'],
            ['Prove that $a^2 + b^2 + c^2 \\ge ab + bc + ca$ for all real $a$, $b$ and $c$.', null, '$(a - b)^2 + (b - c)^2 + (c - a)^2 \\ge 0$\nExpand: $2(a^2 + b^2 + c^2) - 2(ab + bc + ca) \\ge 0$. Divide by $2$'],
            ['Prove that $\\frac{1}{a} + \\frac{1}{b} \\ge \\frac{4}{a + b}$ for $a, b > 0$.', null, 'The left side is $\\frac{a + b}{ab}$, so multiply both sides by $ab(a + b)$, which is positive\nIt becomes $(a + b)^2 \\ge 4ab$, which is $(a - b)^2 \\ge 0$. This is true, and each step can be reversed'],
        ], 'std ineq')),
        function useAmgm(rng) {
            const k = ri(rng, 1, 9), m = rc(rng, [1, 4, 9]), g = 2 * Math.sqrt(k * k * m);
            return { clue: `Use the arithmetic and geometric means to find the least value of $${coef(m, 'x')} + \\frac{${k * k}}{x}$ for $x > 0$.`, ...amount(g), worked: `The sum of two positive numbers is at least twice their geometric mean\n$2\\sqrt{${coef(m, 'x')} \\times \\frac{${k * k}}{x}} = 2\\sqrt{${m * k * k}}$, which is $${g}$` };
        },
        function bestRectangle(rng) {
            const s = ri(rng, 3, 15), P = 4 * s;
            return { clue: `Use the arithmetic and geometric means to prove that a rectangle of perimeter $${P}$ cm has an area of at most $${s * s}$ cm².`, ...PROOF, worked: `Let the sides be $a$ and $b$, so $a + b = ${2 * s}$\n$\\sqrt{ab} \\le \\frac{a + b}{2}$, which is $${s}$, so the area $ab$ is at most $${s}^2 = ${s * s}$` };
        },
        function squeeze(rng) {
            const [c, a, w] = rcFresh(rng, [['\\lim_{x \\to 0} x^2\\sin\\left(\\frac{1}{x}\\right)', '0', '$-1 \\le \\sin\\left(\\frac{1}{x}\\right) \\le 1$, so $-x^2 \\le x^2\\sin\\left(\\frac{1}{x}\\right) \\le x^2$\nBoth ends go to $0$ as $x \\to 0$, so the limit is $0$'], ['\\lim_{x \\to \\infty} \\frac{\\sin x}{x}', '0', '$-1 \\le \\sin x \\le 1$, so $-\\frac{1}{x} \\le \\frac{\\sin x}{x} \\le \\frac{1}{x}$ for $x > 0$\nBoth ends go to $0$, so the limit is $0$'], ['\\lim_{x \\to \\infty} \\frac{2x + \\cos x}{x}', '2', '$2 - \\frac{1}{x} \\le \\frac{2x + \\cos x}{x} \\le 2 + \\frac{1}{x}$ for $x > 0$\nBoth ends go to $2$, so the limit is $2$'], ['\\lim_{x \\to 0} x^2\\cos\\left(\\frac{2}{x}\\right)', '0', '$-1 \\le \\cos\\left(\\frac{2}{x}\\right) \\le 1$, so $-x^2 \\le x^2\\cos\\left(\\frac{2}{x}\\right) \\le x^2$\nBoth ends go to $0$ as $x \\to 0$, so the limit is $0$']], 'ext2 squeeze');
            return { clue: `Use the squeeze theorem to find $${c}$.`, ...amount(+a), worked: w };
        },
        function triangleUse(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, 1, a - 1) + a;
            return { clue: `$|x| \\le ${a}$ and $|y| \\le ${b}$. Use the triangle inequality to find the greatest possible value of $|x + y|$.`, ...amount(a + b), worked: `$|x + y| \\le |x| + |y|$, so it is at most $${a} + ${b} = ${a + b}$\n$x = ${a}$ and $y = ${b}$ reach it` };
        },
    ],
    Hard: [
        named('harder', from([
            ['Prove that $(a + b)(b + c)(c + a) \\ge 8abc$ for $a, b, c > 0$.', null, '$a + b \\ge 2\\sqrt{ab}$, $b + c \\ge 2\\sqrt{bc}$ and $c + a \\ge 2\\sqrt{ca}$\nAll are positive, so multiply them: the right side is $8\\sqrt{a^2b^2c^2}$\nThis is $8abc$'],
            ['Prove that $|a + b| \\le |a| + |b|$ for all real $a$ and $b$.', null, '$|a + b|^2 = a^2 + 2ab + b^2$\n$ab \\le |a||b|$, so this is at most $a^2 + 2|a||b| + b^2$, which is $(|a| + |b|)^2$\nBoth $|a + b|$ and $|a| + |b|$ are at least $0$, so the square roots are in the same order'],
            ['Prove that $a^4 + b^4 \\ge a^3b + ab^3$ for all real $a$ and $b$.', null, 'The difference is $a^3(a - b) - b^3(a - b)$, which is $(a - b)(a^3 - b^3)$\n$(a - b)(a^3 - b^3) = (a - b)^2(a^2 + ab + b^2)$\n$a^2 + ab + b^2 = \\left(a + \\frac{b}{2}\\right)^2 + \\frac{3b^2}{4}$, so both factors are at least $0$'],
            ['$a + b + c = 1$, with $a, b, c > 0$. Prove that $\\frac{1}{a} + \\frac{1}{b} + \\frac{1}{c} \\ge 9$.', null, 'Multiply by $a + b + c$, which is $1$: the left side is $3 + \\left(\\frac{a}{b} + \\frac{b}{a}\\right) + \\left(\\frac{b}{c} + \\frac{c}{b}\\right) + \\left(\\frac{c}{a} + \\frac{a}{c}\\right)$\nEach bracket is at least $2$\n$3 + 2 + 2 + 2 = 9$'],
            ['$a$, $b$ and $c$ are the sides of a triangle. Prove that $a^2 + b^2 + c^2 < 2(ab + bc + ca)$.', null, 'Each side is less than the sum of the other two: $a < b + c$, $b < c + a$ and $c < a + b$\nMultiply by $a$, $b$ and $c$: $a^2 < ab + ac$, $b^2 < bc + ab$ and $c^2 < ca + bc$\nAdd the three inequalities'],
        ], 'hard ineq')),
        named('byCalculus', from([
            ['Use calculus to prove that $e^x \\ge 1 + x$ for every real $x$.', null, 'Let $f(x) = e^x - 1 - x$, so $f\'(x) = e^x - 1$\n$f\'(x) < 0$ for $x < 0$ and $f\'(x) > 0$ for $x > 0$, so the least value is $f(0)$\n$f(0) = 0$, so $f(x) \\ge 0$'],
            ['Use calculus to prove that $\\ln x \\le x - 1$ for $x > 0$.', null, 'Let $f(x) = x - 1 - \\ln x$, so $f\'(x) = 1 - \\frac{1}{x}$\n$f\'(x) < 0$ for $0 < x < 1$ and $f\'(x) > 0$ for $x > 1$, so the least value is $f(1)$\n$f(1) = 0$, so $f(x) \\ge 0$'],
            ['Use calculus to prove that $\\sin x < x$ for $x > 0$.', null, 'Let $f(x) = x - \\sin x$, so $f\'(x) = 1 - \\cos x$\n$f\'(x) \\ge 0$, and it is $0$ only at separate points, so $f$ is increasing\n$f(0) = 0$, so $f(x) > 0$ for $x > 0$'],
            ['Use calculus to prove that $\\tan^{-1} x < x$ for $x > 0$.', null, 'Let $f(x) = x - \\tan^{-1} x$, so $f\'(x) = 1 - \\frac{1}{1 + x^2}$\nThis is $\\frac{x^2}{1 + x^2}$, which is positive for $x > 0$, so $f$ is increasing\n$f(0) = 0$, so $f(x) > 0$ for $x > 0$'],
        ], 'calc ineq')),
        function areaSum(rng) {
            const k = ri(rng, 4, 20);
            return { clue: `Compare areas under $y = \\frac{1}{x}$ to prove that $\\frac{1}{2} + \\frac{1}{3} + \\ldots + \\frac{1}{${k}} < \\ln ${k}$.`, ...PROOF, worked: `For $r - 1 \\le x \\le r$, $\\frac{1}{x} \\ge \\frac{1}{r}$, so a rectangle of width $1$ and height $\\frac{1}{r}$ fits under the curve\nAdd the rectangles from $r = 2$ to $r = ${k}$: the sum is less than $\\int_1^{${k}} \\frac{1}{x}\\,dx$\nThe integral is $\\ln ${k}$` };
        },
        function deduce(rng) {
            const k = ri(rng, 2, 9);
            return { clue: `Prove that $x^2 + y^2 \\ge 2xy$, and use it to prove that if $x + y = ${2 * k}$, then $x^2 + y^2 \\ge ${2 * k * k}$.`, ...PROOF, worked: `$x^2 + y^2 - 2xy = (x - y)^2$, which is at least $0$\nAdd $x^2 + y^2$ to both sides: $2(x^2 + y^2) \\ge (x + y)^2$\n$(x + y)^2 = ${4 * k * k}$, so $x^2 + y^2 \\ge ${2 * k * k}$` };
        },
        function boxVolume(rng) {
            const s = ri(rng, 2, 9);
            return { clue: `$\\frac{a + b + c}{3} \\ge \\sqrt[3]{abc}$ for $a, b, c \\ge 0$. Use it to find the greatest volume of a box whose edges have a total length of $${12 * s}$ cm.`, ...amount(s ** 3, ' cm³'), worked: `There are four of each edge, so $a + b + c = ${12 * s} \\div 4$, which is $${3 * s}$\n$\\sqrt[3]{abc} \\le ${3 * s} \\div 3$, which is $${s}$\n$abc \\le ${s}^3 = ${s ** 3}$, and a cube reaches it` };
        },
    ],
};

// ── Further induction ───────────────────────────────────────────────────────────
// uₙ₊₁ = p·uₙ + q, with fixed point f and uₙ = A·pⁿ⁻¹ + f
const recurrence = (rng) => { const p = ri(rng, 2, 4), f = ri(rng, -4, 4), A = ri(rng, 1, 4), q = f * (1 - p); return f && A + f > 0 ? { p, q, f, A, u1: A + f } : null; };
const plus = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`);
const closed = (R, n) => `${R.A === 1 ? '' : `${R.A} \\times `}${R.p}^{${n}} ${plus(R.f)}`;
export const INDUCTION_2 = {
    Easy: [
        function terms(rng) {
            const R = recurrence(rng); if (!R) return null; const u = [R.u1]; while (u.length < 4) u.push(R.p * u.at(-1) + R.q);
            return { clue: `$u_1 = ${R.u1}$ and $u_{n + 1} = ${R.p}u_n ${plus(R.q)}$. Find $u_4$.`, ...amount(u[3]), worked: `$u_2 = ${u[1]}$, $u_3 = ${u[2]}$, and $${R.p} \\times ${u[2]} ${plus(R.q)} = ${u[3]}$` };
        },
        function firstCase(rng) {
            const [c, n, w] = rcFresh(rng, [['2^n > n^2', 5, '$2^4 = 16$ and $4^2 = 16$ are equal. $2^5 = 32$ and $5^2 = 25$'], ['n! > 2^n', 4, '$3! = 6$ and $2^3 = 8$. $4! = 24$ and $2^4 = 16$'], ['3^n > n^3', 4, '$3^3 = 27$ is equal to $3^3$. $3^4 = 81$ and $4^3 = 64$'], ['2^n > 5n', 5, '$2^4 = 16$ and $5 \\times 4 = 20$. $2^5 = 32$ and $5 \\times 5 = 25$'], ['n! > 3^n', 7, '$6! = 720$ and $3^6 = 729$. $7! = 5040$ and $3^7 = 2187$'], ['2^n > 10n', 6, '$2^5 = 32$ and $10 \\times 5 = 50$. $2^6 = 64$ and $10 \\times 6 = 60$']], 'ext2 base');
            return { clue: `$${c}$ is true for all integers $n \\ge N$. What is the least value of $N$ with $N > 1$ that a proof by induction can start from?`.replace(' with $N > 1$', ''), ...tex(`N = ${n}`), worked: `${w}. So the base case is $n = ${n}$` };
        },
        function checkBase(rng) {
            const [c, l, r, n] = rcFresh(rng, [['(\\cos\\theta + i\\sin\\theta)^n = \\cos n\\theta + i\\sin n\\theta', '\\cos\\theta + i\\sin\\theta', '\\cos\\theta + i\\sin\\theta', 1], ['\\frac{d}{dx}(x^n) = nx^{n - 1}', '1', '1 \\times x^0', 1], ['(1 + x)^n \\ge 1 + nx \\text{ for } x > -1', '1 + x', '1 + x', 1], ['\\sin(\\theta + n\\pi) = (-1)^n\\sin\\theta', '\\sin(\\theta + \\pi)', '-\\sin\\theta', 1]], 'ext2 base check');
            return { clue: `You are proving $${c}$ by induction. Show that it is true for $n = ${n}$.`, ...say('Shown in the working'), worked: `Left side: $${l}$. Right side: $${r}$. ${l === r ? 'They are the same' : 'They are equal'}` };
        },
        function assumption(rng) {
            const [c, a] = rcFresh(rng, [['2^n > n^2 \\text{ for } n \\ge 5', '2^k > k^2'], ['n! > 2^n \\text{ for } n \\ge 4', 'k! > 2^k'], ['(1 + x)^n \\ge 1 + nx', '(1 + x)^k \\ge 1 + kx'], ['u_n = 3^n - 1', 'u_k = 3^k - 1'], ['\\frac{d}{dx}(x^n) = nx^{n - 1}', '\\frac{d}{dx}(x^k) = kx^{k - 1}'], ['\\cos n\\pi = (-1)^n', '\\cos k\\pi = (-1)^k']], 'ext2 assume k');
            return { clue: `Write the assumption for the step in a proof by induction that $${c}$.`, ...tex(a), worked: 'Assume that the statement is true for $n = k$: replace $n$ by $k$' };
        },
        function polygon(rng) {
            const k = ri(rng, 5, 15);
            return { clue: `The angles of a convex polygon with $n$ sides add to $180(n - 2)^\\circ$. What does adding one more vertex to a polygon with $${k}$ sides add to the sum?`, ...say('$180^\\circ$'), worked: `The new vertex adds one triangle. $180 \\times ${k - 1} - 180 \\times ${k - 2} = 180$` };
        },
    ],
    Medium: [
        function recursion(rng) {
            const R = recurrence(rng); if (!R) return null;
            return { clue: `$u_1 = ${R.u1}$ and $u_{n + 1} = ${R.p}u_n ${plus(R.q)}$. Prove by induction that $u_n = ${closed(R, 'n - 1')}$.`, ...PROOF, worked: `$n = 1$: $${closed(R, '0')} = ${R.u1}$, which is $u_1$. Assume $u_k = ${closed(R, 'k - 1')}$\n$u_{k + 1} = ${R.p}(${closed(R, 'k - 1')}) ${plus(R.q)}$\n$= ${closed(R, 'k')}$, since $${R.p} \\times ${R.f < 0 ? `(${R.f})` : R.f} ${plus(R.q)} = ${R.f}$. So it is true for all $n \\ge 1$` };
        },
        named('inequalities', from([
            ['Prove by induction that $2^n > n$ for all integers $n \\ge 1$.', null, '$n = 1$: $2 > 1$. Assume $2^k > k$\n$2^{k + 1} = 2 \\times 2^k$, which is more than $2k$\n$2k \\ge k + 1$ for $k \\ge 1$, so $2^{k + 1} > k + 1$, and it is true for all $n \\ge 1$'],
            ['Prove by induction that $n! > 2^n$ for all integers $n \\ge 4$.', null, '$n = 4$: $24 > 16$. Assume $k! > 2^k$, with $k \\ge 4$\n$(k + 1)! = (k + 1)k!$, which is more than $(k + 1)2^k$\n$k + 1 > 2$, so $(k + 1)! > 2^{k + 1}$, and it is true for all $n \\ge 4$'],
            ['Prove by induction that $3^n \\ge 2n + 1$ for all integers $n \\ge 1$.', null, '$n = 1$: $3 \\ge 3$. Assume $3^k \\ge 2k + 1$\n$3^{k + 1} \\ge 3(2k + 1)$, which is $6k + 3$\n$6k + 3 \\ge 2k + 3$, which is $2(k + 1) + 1$, so it is true for all $n \\ge 1$'],
            ['Prove by induction that $4^n > 3n$ for all integers $n \\ge 1$.', null, '$n = 1$: $4 > 3$. Assume $4^k > 3k$\n$4^{k + 1} = 4 \\times 4^k$, which is more than $12k$\n$12k \\ge 3k + 3$ for $k \\ge 1$, so $4^{k + 1} > 3(k + 1)$, and it is true for all $n \\ge 1$'],
        ], 'ind ineq')),
        named('identities', from([
            ['Prove by induction that $\\cos(\\theta + n\\pi) = (-1)^n\\cos\\theta$ for all integers $n \\ge 1$.', null, '$n = 1$: $\\cos(\\theta + \\pi) = -\\cos\\theta$. Assume $\\cos(\\theta + k\\pi) = (-1)^k\\cos\\theta$\n$\\cos(\\theta + (k + 1)\\pi) = -\\cos(\\theta + k\\pi)$\nThis is $(-1)^{k + 1}\\cos\\theta$, so it is true for all $n \\ge 1$'],
            ['Use the product rule to prove by induction that $\\frac{d}{dx}(x^n) = nx^{n - 1}$ for all integers $n \\ge 1$.', null, '$n = 1$: the derivative of $x$ is $1$, which is $1 \\times x^0$. Assume it is true for $n = k$\n$\\frac{d}{dx}(x \\times x^k) = x^k + x \\times kx^{k - 1}$\nThis is $(k + 1)x^k$, so it is true for all $n \\ge 1$'],
            ['Prove by induction that the $n$th derivative of $xe^x$ is $(x + n)e^x$ for all integers $n \\ge 1$.', null, '$n = 1$: the product rule gives $e^x + xe^x$, which is $(x + 1)e^x$. Assume it is true for $n = k$\nDifferentiate $(x + k)e^x$: $e^x + (x + k)e^x$\nThis is $(x + k + 1)e^x$, so it is true for all $n \\ge 1$'],
            ['Use $\\ln(ab) = \\ln a + \\ln b$ to prove by induction that $\\ln(x^n) = n\\ln x$ for $x > 0$ and integers $n \\ge 1$.', null, '$n = 1$: both sides are $\\ln x$. Assume $\\ln(x^k) = k\\ln x$\n$\\ln(x^{k + 1}) = \\ln(x^k) + \\ln x$\nThis is $(k + 1)\\ln x$, so it is true for all $n \\ge 1$'],
        ], 'ind ident')),
        function expDerivative(rng) {
            const a = ri(rng, 2, 9);
            return { clue: `Prove by induction that the $n$th derivative of $e^{${a}x}$ is $${a}^n e^{${a}x}$ for all integers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: the derivative of $e^{${a}x}$ is $${a}e^{${a}x}$. Assume the $k$th derivative is $${a}^k e^{${a}x}$\nDifferentiate again: $${a}^k \\times ${a}e^{${a}x}$\nThis is $${a}^{k + 1}e^{${a}x}$, so it is true for all $n \\ge 1$` };
        },
        function boundedStep(rng) {
            const c = ri(rng, 2, 6), a = c * (c - 1);   // u' = √(a + u), limit c
            return { clue: `$u_1 = 1$ and $u_{n + 1} = \\sqrt{${a} + u_n}$. Prove by induction that $u_n < ${c}$ for all integers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: $1 < ${c}$. Assume $u_k < ${c}$\n$${a} + u_k < ${a + c}$, so $u_{k + 1} < \\sqrt{${a + c}}$\n$\\sqrt{${a + c}} = ${c}$, so $u_{k + 1} < ${c}$, and it is true for all $n \\ge 1$` };
        },
    ],
    Hard: [
        named('harder', from([
            ['Prove by induction that $2^n > n^2$ for all integers $n \\ge 5$.', null, '$n = 5$: $32 > 25$. Assume $2^k > k^2$, with $k \\ge 5$. Then $2^{k + 1} > 2k^2$\n$2k^2 - (k + 1)^2 = (k - 1)^2 - 2$, which is positive for $k \\ge 5$\nSo $2^{k + 1} > (k + 1)^2$, and it is true for all $n \\ge 5$'],
            ['Prove by induction that $(1 + x)^n \\ge 1 + nx$ for $x > -1$ and all integers $n \\ge 1$.', null, '$n = 1$: both sides are $1 + x$. Assume $(1 + x)^k \\ge 1 + kx$. Since $1 + x > 0$, multiply both sides by it\n$(1 + x)^{k + 1} \\ge (1 + kx)(1 + x)$, which is $1 + (k + 1)x + kx^2$\n$kx^2 \\ge 0$, so $(1 + x)^{k + 1} \\ge 1 + (k + 1)x$, and it is true for all $n \\ge 1$'],
            ['Prove by induction that the angles of a convex polygon with $n$ sides add to $180(n - 2)^\\circ$ for $n \\ge 3$.', null, '$n = 3$: a triangle has $180^\\circ$. Assume it is true for every convex polygon with $k$ sides\nA diagonal cuts a polygon with $k + 1$ sides into a polygon with $k$ sides and a triangle\nThe sum is $180(k - 2) + 180$, which is $180(k - 1)$, so it is true for all $n \\ge 3$'],
            ['Prove by induction that $n$ lines in a plane, no two parallel and no three through one point, make $\\frac{n(n + 1)}{2} + 1$ regions.', null, '$n = 1$: one line makes $2$ regions, and $\\frac{1 \\times 2}{2} + 1 = 2$. Assume it is true for $k$ lines\nA new line crosses the other $k$ lines at $k$ points, which cut it into $k + 1$ parts. Each part splits a region in two\n$\\frac{k(k + 1)}{2} + 1 + (k + 1) = \\frac{(k + 1)(k + 2)}{2} + 1$, so it is true for all $n \\ge 1$'],
            ['Prove by induction that a convex polygon with $n$ sides has $\\frac{n(n - 3)}{2}$ diagonals, for $n \\ge 3$.', null, '$n = 3$: a triangle has none, and $\\frac{3 \\times 0}{2} = 0$. Assume it is true for $n = k$\nA new vertex joins to $k - 2$ vertices by new diagonals, and one old side becomes a diagonal: $k - 1$ more\n$\\frac{k(k - 3)}{2} + k - 1 = \\frac{(k + 1)(k - 2)}{2}$, so it is true for all $n \\ge 3$'],
            ['Prove by induction that $\\frac{1}{1^2} + \\frac{1}{2^2} + \\ldots + \\frac{1}{n^2} \\le 2 - \\frac{1}{n}$ for all integers $n \\ge 1$.', null, '$n = 1$: both sides are $1$. Assume it is true for $n = k$. Add $\\frac{1}{(k + 1)^2}$: the sum is at most $2 - \\frac{1}{k} + \\frac{1}{(k + 1)^2}$\n$\\frac{1}{(k + 1)^2} < \\frac{1}{k(k + 1)}$, which is $\\frac{1}{k} - \\frac{1}{k + 1}$\nSo the sum is at most $2 - \\frac{1}{k + 1}$, and it is true for all $n \\ge 1$'],
        ], 'ind hard')),
        function twoParts(rng) {
            const R = recurrence(rng); if (!R) return null;
            return { clue: `$u_1 = ${R.u1}$ and $u_{n + 1} = ${R.p}u_n ${plus(R.q)}$. Write $u_n$ in the form $A \\times ${R.p}^{n - 1} + B$, and prove your formula by induction.`, ...tex(`u_n = ${closed(R, 'n - 1')}`), worked: `$u_2 = ${R.p * R.u1 + R.q}$, so $A + B = ${R.u1}$ and $${R.p}A + B = ${R.p * R.u1 + R.q}$, which give $A = ${R.A}$ and $B = ${R.f}$\nAssume $u_k = ${closed(R, 'k - 1')}$. Then $u_{k + 1} = ${R.p}(${closed(R, 'k - 1')}) ${plus(R.q)}$\n$= ${closed(R, 'k')}$. It is true for $n = 1$, so it is true for all $n \\ge 1$` };
        },
        function increasing(rng) {
            const c = ri(rng, 2, 6), a = c * (c - 1);
            return { clue: `$u_1 = 1$ and $u_{n + 1} = \\sqrt{${a} + u_n}$. Prove by induction that $u_{n + 1} > u_n$ for all integers $n \\ge 1$.`, ...PROOF, worked: `$n = 1$: $u_2 = \\sqrt{${a + 1}}$, which is more than $1$. Assume $u_{k + 1} > u_k$\n$${a} + u_{k + 1} > ${a} + u_k$, and both sides are positive\nTake square roots: $u_{k + 2} > u_{k + 1}$, so it is true for all $n \\ge 1$` };
        },
        function reductionValue(rng) {
            const m = ri(rng, 3, 5), f = [1, 1, 2, 6, 24, 120][m];
            return { clue: `$I_0 = 1$ and $I_n = nI_{n - 1}$ for integers $n \\ge 1$. Prove by induction that $I_n = n!$, and find $I_{${m}}$.`, ...amount(f), worked: `$n = 0$: $0! = 1$, which is $I_0$. Assume $I_k = k!$\n$I_{k + 1} = (k + 1)I_k$, which is $(k + 1)k!$, or $(k + 1)!$. So it is true for all $n \\ge 0$\n$${m}! = ${f}$` };
        },
    ],
};
