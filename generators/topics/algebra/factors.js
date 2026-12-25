// =============================================================
// generators/topics/algebra/factors.js
// The written questions on divisibility tests, primes and prime factors, and HCF and LCM (Indices, Stage 4).
//   Easy   — use one test, one definition or a short list
//   Medium — write a number as a product of its primes, use two facts together, give a reason
//   Hard   — work backwards, or work out which idea a story needs
// =============================================================
import { gcd, lcm, mcq, pickName, rc, ri, shuffled } from '../../genUtils.js';
import { firstOf } from '../../shared/retry.js';
import { dollars, number, word } from '../../shared/answers.js';
import { groupThin } from '../../shared/number.js';
import { andList, digitSum, factorisation, factorise, factorsOf, hcfSteps, indexTex, isPrime, ladder, lcmSteps, listed, maybeMultiple, pairOf, primesOf, productTex, soDigits, why } from '../../shared/factors.js';

const attempt = firstOf(400);
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const yesNo = (yes, reason = '') => ({ answer: yes ? 'Yes' : 'No', answerDisplay: `${yes ? 'Yes' : 'No'}${reason}` });
const so = (n, d) => `${why(n, d).replace(/^t/, 'T')}, so $${n}$ is ${n % d ? 'not ' : ''}divisible by $${d}$`;
const time = (mins) => { const h = Math.floor(mins / 60), m = mins % 60; return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

// ── Divisibility tests ───────────────────────────────────────────────────────
const TESTS = [2, 3, 4, 5, 6, 9, 10];
const GROUPS = {
    2: [(n) => `Can $${n}$ students all be put into pairs?`, (n) => `Can $${n}$ socks all be put into pairs?`],
    3: [(n) => `Can $${n}$ stickers be shared equally among $3$ friends?`, (n) => `Can $${n}$ students be put into groups of $3$ with nobody left over?`, (n) => `Can $${n}$ cards be dealt equally to $3$ players?`],
    5: [(n) => `Can $${n}$ chairs be put in rows of $5$ with none left over?`, (n) => `Can $${n}$ students be put into teams of $5$ with nobody left over?`, (n) => `Can $\\$${n}$ be made with $\\$5$ notes only?`],
    10: [(n) => `Can $${n}$ pencils be packed in boxes of $10$ with none left over?`, (n) => `Can $\\$${n}$ be made with $\\$10$ notes only?`],
};
const PACKS = [['muffins', 'boxes', [4, 6, 9]], ['eggs', 'cartons', [6]], ['tennis balls', 'tubes', [3, 4]], ['pens', 'packs', [4, 6, 9]], ['oranges', 'bags', [6, 9]], ['cans', 'trays', [4, 6, 9]]];

const DIVISIBILITY = {
    Easy: [
        function oneTest(rng) {
            const d = rc(rng, [2, 3, 5, 10]), n = maybeMultiple(rng, d, 20, 200);
            return n ? {
                clue: rc(rng, [`Is $${n}$ divisible by $${d}$? Answer yes or no.`, `Without dividing, is $${n}$ divisible by $${d}$? Answer yes or no.`, `Use a divisibility test: is $${n}$ a multiple of $${d}$? Answer yes or no.`, `Can $${n}$ be divided by $${d}$ with no remainder? Answer yes or no.`]),
                ...yesNo(n % d === 0), worked: so(n, d),
            } : null;
        },
        function story(rng) {
            const d = rc(rng, [2, 3, 5, 10]), n = maybeMultiple(rng, d, 24, 130);
            return n ? { clue: `${rc(rng, GROUPS[d])(n)} Answer yes or no.`, ...yesNo(n % d === 0), worked: so(n, d) } : null;
        },
        function oneOf(rng) {
            const d = rc(rng, [3, 3, 5, 10, 2]), v = Array.from({ length: 4 }, () => ri(rng, 20, 130)), good = v.filter(n => n % d === 0);
            return good.length === 1 && new Set(v).size === 4 ? {
                clue: rc(rng, [`Which one of the numbers ${andList(v)} is divisible by $${d}$?`, `One of the numbers ${andList(v)} is a multiple of $${d}$. Which one?`]),
                ...number(good[0]), worked: so(good[0], d),
            } : null;
        },
        function whichTests(rng) {
            const n = 5 * ri(rng, 5, 40), tests = [2, 3, 5, 10], good = tests.filter(d => n % d === 0);
            return { clue: rc(rng, [`Which of the numbers $2$, $3$, $5$ and $10$ divide exactly into $${n}$?`, `Test $${n}$ for divisibility by $2$, $3$, $5$ and $10$. Which of them divide into it exactly?`]), ...listed(good), worked: `The last digit is $${n % 10}$ and the digits add to $${digitSum(n)}$, so $${n}$ is divisible by ${andList(good)}` };
        },
        function next(rng) {
            const d = rc(rng, [3, 4, 5, 10]), n = ri(rng, 21, 150), up = rng() < 0.6, v = up ? d * (Math.floor(n / d) + 1) : d * (Math.ceil(n / d) - 1);
            return n % d ? { clue: `What is the ${up ? 'first number after' : 'last number before'} $${n}$ that is divisible by $${d}$?`, ...number(v), worked: `$${v} = ${d} \\times ${v / d}$, and $${n}$ is between $${Math.min(v, up ? v - d : v + d)}$ and $${Math.max(v, up ? v - d : v + d)}$` } : null;
        },
        function digits(rng) {
            const n = ri(rng, 102, 399), s = digitSum(n), yes = s % 3 === 0;
            return { clue: rc(rng, [`Add the digits of $${n}$. Is $${n}$ divisible by $3$?`, `Find the sum of the digits of $${n}$, then say whether $${n}$ is divisible by $3$.`]), answer: `${s}, ${yes ? 'yes' : 'no'}`, answerDisplay: `$${s}$, ${yes ? 'yes' : 'no'}`, worked: `$${[...String(n)].join(' + ')} = ${s}$, which is ${yes ? '' : 'not '}a multiple of $3$` };
        },
        function howMany(rng) {
            const d = rc(rng, [2, 3, 5]), v = Array.from({ length: 6 }, () => ri(rng, 11, 99)).sort((a, b) => a - b), good = v.filter(n => n % d === 0);
            return good.length > 1 && good.length < 5 && new Set(v).size === 6 ? { clue: `How many of the numbers ${andList(v)} are divisible by $${d}$?`, ...number(good.length), worked: `${andList(good)} are multiples of $${d}$, so there are $${good.length}$` } : null;
        },
    ],
    Medium: [
        function withReason(rng) {
            const d = rc(rng, [3, 4, 6, 6, 9]), n = maybeMultiple(rng, d, 102, 1999);
            return n ? {
                clue: rc(rng, [`Is $${n}$ divisible by $${d}$? Give a reason.`, `Without dividing, decide whether $${n}$ is divisible by $${d}$. Give a reason.`, `Use a divisibility test to decide whether $${n}$ is a multiple of $${d}$. Give a reason.`]),
                ...yesNo(n % d === 0, `: ${why(n, d)}`), worked: so(n, d),
            } : null;
        },
        function packed(rng) {
            const [what, into, sizes] = rc(rng, PACKS), d = rc(rng, sizes), n = maybeMultiple(rng, d, 110, 990);
            return n ? { clue: `$${n}$ ${what} are put into ${into} of $${d}$. Are any left over? Use a divisibility test and give a reason.`, ...yesNo(n % d !== 0, `: ${why(n, d)}`), worked: so(n, d) } : null;
        },
        function whichTests(rng) {
            const n = rc(rng, [12, 18, 20, 30, 36]) * ri(rng, 7, 30), good = TESTS.filter(d => n % d === 0);
            return n > 120 && good.length > 2 && good.length < 7 ? { clue: rc(rng, [`Which of the numbers $2$, $3$, $4$, $5$, $6$, $9$ and $10$ divide exactly into $${n}$?`, `Test $${n}$ for divisibility by $2$, $3$, $4$, $5$, $6$, $9$ and $10$. List the ones that work.`]), ...listed(good), worked: `The last digit is $${n % 10}$, the last two digits make $${String(n % 100).padStart(2, '0')}$ and the digits add to $${digitSum(n)}$` } : null;
        },
        function toAdd(rng) {
            const d = rc(rng, [4, 6, 9]), n = ri(rng, 150, 1500), r = n % d, more = rng() < 0.6;
            return r ? {
                clue: more ? `What is the smallest number that can be added to $${n}$ to make a multiple of $${d}$?` : `What is the smallest number that can be taken from $${n}$ to leave a multiple of $${d}$?`,
                ...number(more ? d - r : r), worked: `$${n} \\div ${d}$ has a remainder of $${r}$. ${more ? `$${n} + ${d - r} = ${n + d - r}$` : `$${n} - ${r} = ${n - r}$`}, which is $${d} \\times ${(more ? n + d - r : n - r) / d}$`,
            } : null;
        },
        function edge(rng) {
            const d = rc(rng, [4, 6, 9]), top = rc(rng, [200, 250, 300, 350, 400, 500, 600, 700, 800, 900]), below = rng() < 0.5, v = below ? d * (Math.ceil(top / d) - 1) : d * (Math.floor(top / d) + 1);
            return { clue: `Find the ${below ? 'largest number less' : 'smallest number greater'} than $${top}$ that is divisible by $${d}$.`, ...number(v), worked: `$${v} = ${d} \\times ${v / d}$, and the ${below ? 'next' : 'one before'} is $${below ? v + d : v - d}$` };
        },
        function oneNot(rng) {
            const [a, b] = rc(rng, [[3, 9], [2, 4], [3, 6], [2, 6]]), good = a * ri(rng, 30, 300);
            if (good % b === 0) return null;
            const wrong = [b * ri(rng, 20, 120), b * ri(rng, 20, 120), ri(rng, 100, 900)];
            return wrong[2] % a && new Set([good, ...wrong]).size === 4 && wrong.every(w => w > 99) ? { ...mcq(rng, `Which number is divisible by $${a}$ but not by $${b}$?`, [`$${good}$`, ...wrong.map(w => `$${w}$`)]), worked: `${why(good, a).replace(/^t/, 'T')}, but ${why(good, b)}` } : null;
        },
        function oneOf(rng) {
            const d = rc(rng, [4, 6, 9]), v = Array.from({ length: 4 }, () => ri(rng, 102, 980)), good = v.filter(n => n % d === 0);
            return good.length === 1 && v.filter(n => n % 2 === 0).length > 1 ? { clue: `Only one of the numbers ${andList(v)} is divisible by $${d}$. Which one is it?`, ...number(good[0]), worked: so(good[0], d) } : null;
        },
    ],
    Hard: [
        function everyDigit(rng) {
            const d = rc(rng, [3, 4, 6, 9]), v = [ri(rng, 1, 9), ri(rng, 0, 9), ri(rng, 0, 9), ri(rng, 0, 9)], i = ri(rng, 1, 3), put = (x) => v.map((c, j) => (j === i ? x : c)).join('');
            const good = range(0, 9).filter(x => put(x) % d === 0);
            return good.length > 1 && good.length < 5 ? {
                clue: rc(rng, [`The number $${put('\\square ')}$ is divisible by $${d}$. Find every digit that could go in the box.`, `Which digits can go in the box to make $${put('\\square ')}$ a multiple of $${d}$? List them all.`]),
                ...listed(good), worked: `${andList(good.map(put))} are multiples of $${d}$${soDigits(good)}`,
            } : null;
        },
        function twoTests(rng) {
            const [a, b] = rc(rng, [[2, 3], [2, 9], [3, 4], [3, 5], [4, 9], [5, 9], [4, 5], [9, 10], [3, 10]]), n = ri(rng, 10, 199), good = range(0, 9).filter(x => (10 * n + x) % a === 0 && (10 * n + x) % b === 0);
            return good.length === 1 ? { clue: rc(rng, [`The number $${n}\\square$ is divisible by both $${a}$ and $${b}$. What is the missing digit?`, `Find the last digit of $${n}\\square$, which is a multiple of both $${a}$ and $${b}$.`]), ...number(good[0]), worked: `$${n}${good[0]}$: ${why(10 * n + good[0], a)}, and ${why(10 * n + good[0], b)}` } : null;
        },
        function edgeOfTwo(rng) {
            const [a, b] = rc(rng, [[4, 6], [4, 9], [6, 9], [5, 6], [4, 5], [6, 10], [4, 10], [5, 9], [9, 10], [3, 4]]), L = lcm(a, b), top = rc(rng, [100, 200, 300, 400, 500, 600, 800]), big = rng() < 0.5, v = big ? L * (Math.ceil(top / L) - 1) : L * (Math.floor(top / L) + 1);
            return v > L ? { clue: `Find the ${big ? 'largest number less' : 'smallest number greater'} than $${top}$ that is divisible by both $${a}$ and $${b}$.`, ...number(v), worked: `A number divisible by both is a multiple of $${L}$. $${L} \\times ${v / L} = ${v}$ and $${L} \\times ${v / L + (big ? 1 : -1)} = ${v + (big ? L : -L)}$` } : null;
        },
        function arrange(rng) {
            const v = shuffled(rng, range(1, 9)).slice(0, 3), d = rc(rng, [4, 6, 5, 2]), big = rng() < 0.6;
            const all = v.flatMap(x => v.filter(y => y !== x).map(y => 100 * x + 10 * y + v.find(z => z !== x && z !== y))).filter(n => n % d === 0).sort((x, y) => (big ? y - x : x - y));
            return all.length > 1 ? { clue: `Use each of the digits ${andList(v)} once to make the ${big ? 'largest' : 'smallest'} number that is divisible by $${d}$.`, ...number(all[0]), worked: `The multiples of $${d}$ that can be made are ${andList(all)}` } : null;
        },
        function riddle(rng) {
            const lo = 10 * ri(rng, 3, 15), hi = lo + rc(rng, [20, 30, 40]), [a, b, not] = rc(rng, [[3, 5, 2], [2, 9, 4], [3, 4, 5], [5, 4, 3], [6, 5, 4], [3, 7, 2], [4, 7, 3], [2, 5, 3], [9, 2, 5]]);
            const good = range(lo + 1, hi - 1).filter(n => n % a === 0 && n % b === 0), v = good.filter(n => n % not);
            return v.length === 1 && good.length > 1 ? { clue: `A number between $${lo}$ and $${hi}$ is divisible by $${a}$ and by $${b}$, but not by $${not}$. What is the number?`, ...number(v[0]), worked: `The multiples of $${a}$ and $${b}$ in this range are ${andList(good)}. Only $${v[0]}$ is not divisible by $${not}$` } : null;
        },
        function claim(rng) {
            const a = ri(rng, 2, 9), b = ri(rng, a + 1, 10), L = lcm(a, b), ok = L === a * b;
            return b % a && !(ok && rng() < 0.7) ? { clue: `${pickName(rng)} says that a number divisible by both $${a}$ and $${b}$ must be divisible by $${a * b}$. Is this true? Give a reason.`, ...yesNo(ok, ok ? `: $${a}$ and $${b}$ have no common factor except $1$` : `: $${L}$ is divisible by both, but not by $${a * b}$`), worked: ok ? `The lowest common multiple of $${a}$ and $${b}$ is $${L}$, so every number divisible by both is a multiple of $${L}$` : `$${L} = ${a} \\times ${L / a}$ and $${L} = ${b} \\times ${L / b}$, but $${L}$ is less than $${a * b}$` } : null;
        },
        function tickets(rng) {
            const k = 9, [what, lo, hi] = rc(rng, [['concert tickets', 45, 95], ['calculators', 25, 60], ['museum tickets', 15, 32], ['basketballs', 25, 50]]), each = ri(rng, lo, hi), total = k * each, t = String(total);
            if (total > 999 || total < 100) return null;
            const good = range(0, 9).filter(x => Number(t[0] + x + t[2]) % k === 0);
            return good.length === 1 ? { clue: `$${k}$ ${what} cost $\\$${t[0]}\\square ${t[2]}$ altogether. Each one costs the same whole number of dollars. Find the missing digit and the cost of one.`, answer: `${t[1]}, $${each}`, answerDisplay: `$${t[1]}$, and one costs $\\$${each}$`, worked: `The total must be divisible by $${k}$, so it is $\\$${total}$: ${why(total, k)}. $${total} \\div ${k} = ${each}$` } : null;
        },
    ],
};

// ── Primes and prime factors ─────────────────────────────────────────────────
const PRIMES = range(2, 100).filter(isPrime);
const small = (n, most = 23) => primesOf(n).every(p => p <= most);
const composite = (rng, lo, hi, test = () => true) => { const n = ri(rng, lo, hi); return !isPrime(n) && small(n) && test(n) ? n : null; };

const PRIME = {
    Easy: [
        function primeOr(rng) {
            const n = ri(rng, 2, 60), yes = isPrime(n);
            if (!yes && rng() < 0.45) return null;
            return {
                clue: rc(rng, [`Is $${n}$ a {{concept:prime}} number or a {{concept:composite}} number?`, `Is $${n}$ prime or composite?`, `Is $${n}$ a prime number, or is it composite?`]),
                ...word(yes ? 'prime' : 'composite'), worked: yes ? `$${n}$ has no factors other than $1$ and itself, so it is prime` : `$${n} = ${primesOf(n)[0]} \\times ${n / primesOf(n)[0]}$, so it has more than two factors and is composite`,
            };
        },
        function primeOf(rng) {
            const v = Array.from({ length: 4 }, () => 2 * ri(rng, 4, 30) + 1), good = v.filter(isPrime);
            return good.length === 1 && new Set(v).size === 4 ? { clue: rc(rng, [`Which one of the numbers ${andList(v)} is a {{concept:prime}} number?`, `Only one of the numbers ${andList(v)} is prime. Which one?`]), ...number(good[0]), worked: v.filter(n => n !== good[0]).map(n => `$${n} = ${primesOf(n)[0]} \\times ${n / primesOf(n)[0]}$`).join(', ') + `, so $${good[0]}$ is the prime number` } : null;
        },
        function allFactors(rng) {
            const n = ri(rng, 10, 60), f = factorsOf(n);
            return f.length > 3 && f.length < 9 ? { clue: rc(rng, [`List all the factors of $${n}$.`, `Write down every factor of $${n}$.`]), ...listed(f), worked: `The pairs that multiply to $${n}$ are $${f.filter(d => d * d <= n).map(d => `${d} \\times ${n / d}`).join('$, $')}$` } : null;
        },
        function smallest(rng) {
            const n = composite(rng, 15, 99, x => x % 2 || x % 5 === 0);
            return n ? { clue: rc(rng, [`What is the {{concept:smallest prime factor}} of $${n}$?`, `Find the smallest prime number that divides exactly into $${n}$.`]), ...number(primesOf(n)[0]), worked: `$${n} = ${productTex(n)}$, so the smallest prime factor is $${primesOf(n)[0]}$` } : null;
        },
        function nextPrime(rng) {
            const n = ri(rng, 8, 70), up = rng() < 0.7, v = up ? PRIMES.find(p => p > n) : PRIMES.filter(p => p < n).pop(), between = range(Math.min(n, v) + 1, Math.max(n, v) - 1);
            return between.length ? { clue: `What is the ${up ? 'first prime number after' : 'largest prime number less than'} $${n}$?`, ...number(v), worked: `${andList(between)} ${between.length > 1 ? 'are' : 'is'} composite, and $${v}$ has no factors other than $1$ and itself` } : null;
        },
        function between(rng) {
            const lo = 5 * ri(rng, 0, 12), hi = lo + rc(rng, [10, 15, 20]), v = PRIMES.filter(p => p > lo && p < hi);
            return v.length > 1 && v.length < 6 ? { clue: `List the prime numbers between $${lo}$ and $${hi}$.`, ...listed(v), worked: `Cross out the multiples of $2$, $3$, $5$ and $7$. The numbers left are ${andList(v)}` } : null;
        },
        function product(rng) {
            const v = Array.from({ length: 3 }, () => rc(rng, [2, 2, 3, 5, 7])).sort((a, b) => a - b), n = v.reduce((a, b) => a * b);
            return { clue: rc(rng, [`Which number has the prime factors $${v.join(' \\times ')}$?`, `A number is written as a product of its prime factors: $${v.join(' \\times ')}$. What is the number?`]), ...number(n), worked: `$${v.join(' \\times ')} = ${v[0] * v[1]} \\times ${v[2]} = ${n}$` };
        },
    ],
    Medium: [
        function write(rng) {
            const n = composite(rng, 36, 200, x => primesOf(x).length > 2);
            if (!n) return null;
            const repeats = factorise(n).some(({ e }) => e > 1);
            return {
                clue: rc(rng, repeats ? [`Write $${n}$ as a product of its {{concept:prime factors}}, using {{constraint:index form}}.`, `Express $${n}$ as a product of primes in index form.`, `What is the prime factorisation of $${n}$? Use index form.`]
                    : [`Write $${n}$ as a product of its {{concept:prime factors}}.`, `Express $${n}$ as a product of prime numbers.`]),
                ...factorisation(n), worked: ladder(n),
            };
        },
        function fromIndex(rng) {
            const n = composite(rng, 40, 600, x => factorise(x).length > 1 && factorise(x).some(({ e }) => e > 1) && small(x, 7));
            return n ? { clue: rc(rng, [`Which number has the prime factorisation $${indexTex(n)}$?`, `A number is written in index form as $${indexTex(n)}$. What is the number?`]), ...number(n), worked: `$${indexTex(n)} = ${factorise(n).map(({ p, e }) => p ** e).join(' \\times ')} = ${n}$` } : null;
        },
        function missingIndex(rng) {
            const n = composite(rng, 48, 500, x => factorise(x).length > 1 && factorise(x)[0].e > 1 && small(x, 11));
            if (!n) return null;
            const f = factorise(n), [{ p, e }, ...rest] = f, others = rest.map(({ p: q, e: k }) => (k > 1 ? `${q}^{${k}}` : q)).join(' \\times ');
            return { clue: rc(rng, [`Find the missing index in $${n} = ${p}^{\\square} \\times ${others}$.`, `What index belongs in the box in $${n} = ${p}^{\\square} \\times ${others}$?`]), ...number(e), worked: `$${n} \\div ${n / p ** e} = ${p ** e}$ and $${p ** e} = ${p}^{${e}}$` };
        },
        function missingPrime(rng) {
            const n = composite(rng, 60, 700, x => factorise(x).length > 2 && factorise(x).pop().e === 1 && small(x, 19));
            if (!n) return null;
            const q = primesOf(n).pop(), rest = n / q;
            return { clue: `Find the missing prime number: $${n} = ${indexTex(rest)} \\times \\square$`, ...number(q), worked: `$${indexTex(rest)} = ${rest}$ and $${n} \\div ${rest} = ${q}$` };
        },
        function choose(rng) {
            const n = composite(rng, 36, 180, x => primesOf(x).length > 3 && small(x, 7));
            if (!n) return null;
            const v = primesOf(n), flat = [v[0] * v[1], ...v.slice(2)].sort((a, b) => a - b).join(' \\times '), f = factorise(n);
            const swapped = f.map(({ p }, i) => { const k = f[(i + 1) % f.length].e; return k > 1 ? `${p}^{${k}}` : p; }).join(' \\times '), sums = f.map(({ p, e }) => p * e).join(' \\times '), all = [indexTex(n), flat, swapped, sums];
            return new Set(all).size === 4 ? { ...mcq(rng, `Which of these shows $${n}$ as a product of its prime factors?`, all.map(s => `$${s}$`)), worked: `$${indexTex(n)} = ${n}$, and every factor in it is prime` } : null;
        },
        function different(rng) {
            const n = composite(rng, 60, 400, x => factorise(x).length > 1 && primesOf(x).length > 3);
            return n ? { clue: rc(rng, [`List the different prime factors of $${n}$.`, `Which prime numbers divide exactly into $${n}$?`]), ...listed(factorise(n).map(({ p }) => p)), worked: ladder(n) } : null;
        },
        function howMany(rng) {
            const n = ri(rng, 24, 100), f = factorsOf(n);
            return f.length > 5 && f.length < 11 ? { clue: `How many factors does $${n}$ have?`, ...number(f.length), worked: `The factors are $${f.join(', ')}$, so there are $${f.length}$` } : null;
        },
    ],
    Hard: [
        function countFactors(rng) {
            const n = composite(rng, 120, 900, x => factorise(x).length > 1 && small(x, 11) && primesOf(x).length > 3);
            if (!n) return null;
            const f = factorise(n), k = f.reduce((s, { e }) => s * (e + 1), 1);
            return { clue: rc(rng, [`Write $${n}$ as a product of its prime factors, then use it to find how many factors $${n}$ has.`, `Use the prime factorisation of $${n}$ to find its total number of factors.`]), ...number(k), worked: `$${n} = ${indexTex(n)}$. Add $1$ to each index and multiply: $${f.map(({ e }) => e + 1).join(' \\times ')} = ${k}$` };
        },
        function sumPrimes(rng) {
            const n = composite(rng, 120, 900, x => factorise(x).length > 2);
            if (!n) return null;
            const v = factorise(n).map(({ p }) => p), s = v.reduce((a, b) => a + b);
            return { clue: rc(rng, [`Find the sum of the different prime factors of $${n}$.`, `What do the different prime numbers that divide exactly into $${n}$ add to?`]), ...number(s), worked: `$${n} = ${indexTex(n)}$, and $${v.join(' + ')} = ${s}$` };
        },
        function toSquare(rng) {
            const n = composite(rng, 18, 300, x => small(x, 7)), odd = n ? factorise(n).filter(({ e }) => e % 2).map(({ p }) => p) : [], k = odd.reduce((a, b) => a * b, 1);
            return n && k > 1 && k < 40 && k !== n ? { clue: rc(rng, [`What is the smallest whole number that $${n}$ can be multiplied by to give a square number?`, `$${n}$ is multiplied by a whole number and the answer is a square number. What is the smallest number that works?`]), ...number(k), worked: `$${n} = ${indexTex(n)}$. A square number has only even indices, so multiply by $${odd.join(' \\times ')}${odd.length > 1 ? ` = ${k}` : ''}$: $${n} \\times ${k} = ${n * k} = ${Math.sqrt(n * k)}^{2}$` } : null;
        },
        function rootFrom(rng) {
            const r = ri(rng, 12, 45), n = r * r;
            return !isPrime(r) && small(r, 7) && factorise(r).length > 1 ? { clue: `$${groupThin(n)} = ${indexTex(n)}$. Use this to find $\\sqrt{${groupThin(n)}}$.`, ...number(r), worked: `Halve each index: $${indexTex(r)} = ${r}$` } : null;
        },
        function scaled(rng) {
            const n = composite(rng, 60, 400, x => factorise(x).length > 1 && primesOf(x).length > 3 && small(x, 7)), k = rc(rng, [2, 3, 6, 10, 100, 15]), m = n * k;
            return n && m < 40000 ? { clue: `$${n} = ${indexTex(n)}$. Use this to write $${groupThin(m)}$ as a product of its prime factors in index form.`, answer: factorisation(m).answer, answerDisplay: `$${groupThin(m)} = ${indexTex(m)}$`, worked: `$${groupThin(m)} = ${n} \\times ${k}$${isPrime(k) ? '' : ` and $${k} = ${indexTex(k)}$`}, so $${groupThin(m)} = ${indexTex(m)}$` } : null;
        },
        function isFactor(rng) {
            const n = Array.from({ length: ri(rng, 5, 7) }, () => rc(rng, [2, 2, 3, 3, 5, 7, 11])).reduce((a, b) => a * b), d = ri(rng, 12, 99);
            if (n < 400 || n > 9000 || factorise(n).length < 3 || isPrime(d) || !small(d, 11) || factorise(d).length < 2 || (n % d && rng() < 0.6)) return null;
            const bad = factorise(d).find(({ p, e }) => n % p ** e), has = bad && (factorise(n).find(({ p }) => p === bad.p) || { e: 0 }).e, lacks = bad && (has ? `only $${bad.p}${has > 1 ? `^{${has}}` : ''}$, not $${bad.p}^{${bad.e}}$` : `no factor of $${bad.p}$`);
            return {
                clue: `$N = ${indexTex(n)}$. Without working out $N$, decide whether $${d}$ is a factor of $N$. Give a reason.`,
                ...yesNo(!bad, bad ? `: $N$ has ${lacks}` : `: $${d} = ${indexTex(d)}$, and $N$ has all of these factors`),
                worked: bad ? `$${d} = ${indexTex(d)}$, but $N$ has ${lacks}` : `$${d} = ${indexTex(d)}$, and $N = ${d} \\times ${groupThin(n / d)}$`,
            };
        },
        function addTo(rng) {
            const n = 2 * ri(rng, 8, 30), v = PRIMES.filter(p => p < n / 2 && isPrime(n - p)).map(p => [p, n - p]);
            return v.length > 1 && v.length < 5 ? { clue: `Find every pair of different prime numbers that add to $${n}$.`, answer: v.map(p => p.join(' and ')).join(', '), answerDisplay: v.map(([p, q]) => `$${p}$ and $${q}$`).join(', '), worked: `Subtract each prime number from $${n}$ and keep the ones that leave a prime: $${v.map(([p, q]) => `${n} - ${p} = ${q}`).join('$, $')}$` } : null;
        },
        function mistake(rng) {
            const n = composite(rng, 60, 300, x => primesOf(x).length > 3 && factorise(x).some(({ e }) => e > 1) && factorise(x).length > 1 && small(x, 7)), v = n ? primesOf(n) : [], i = ri(rng, 0, 1), c = v[i] * v[i + 1];
            if (!n) return null;
            const rest = [...v.slice(0, i), ...v.slice(i + 2)], shown = [c, ...rest].sort((a, b) => a - b).join(' \\times ');
            return { clue: `${pickName(rng)} writes $${n} = ${shown}$ as a product of prime factors. What is the mistake? Write the correct answer in index form.`, answer: factorisation(n).answer, answerDisplay: `$${c}$ is not prime; $${n} = ${indexTex(n)}$`, worked: `$${c} = ${v[i]} \\times ${v[i + 1]}$, so $${n} = ${productTex(n)} = ${indexTex(n)}$` };
        },
        function ages(rng) {
            const v = [ri(rng, 11, 17), ri(rng, 11, 17), ri(rng, 11, 17)].sort((a, b) => a - b), n = v[0] * v[1] * v[2], same = [];
            for (let a = 11; a < 18; a++) for (let b = a; b < 18; b++) for (let c = b; c < 18; c++) if (a * b * c === n) same.push([a, b, c]);
            return same.length === 1 && new Set(v).size === 3 ? { clue: `Three students are aged from $11$ to $17$. Their ages multiply to $${groupThin(n)}$. Use prime factors to find the three ages.`, ...listed(v), worked: `$${groupThin(n)} = ${indexTex(n)}$, which can be grouped as $${v.join(' \\times ')}$` } : null;
        },
    ],
};

// ── HCF and LCM ──────────────────────────────────────────────────────────────
const upTo = (n, top) => Array.from({ length: top / n }, (_, i) => n * (i + 1)).join(', ');
const countUp = (a, b, L) => { const m = Math.max(a, b), o = Math.min(a, b); return `Count up in $${m}$s: $${upTo(m, L)}$. $${L}$ is the first that $${o}$ divides into`; };
const byFactors = (a, b, H) => { const lo = Math.min(a, b), hi = Math.max(a, b); return `The factors of $${lo}$ are $${factorsOf(lo).join(', ')}$. The largest that also divides $${hi}$ is $${H}$`; };
const BAGS = [['party bags', 'bags', 'chocolates', 'lollies'], ['first aid kits', 'kits', 'bandages', 'plasters'], ['gift boxes', 'boxes', 'candles', 'soaps'], ['craft packs', 'packs', 'beads', 'buttons'], ['fruit bowls', 'bowls', 'apples', 'pears'], ['pencil cases', 'cases', 'pens', 'pencils']];
// Two things that happen every few minutes, seconds or days, and the sizes that suit them.
const EVERY = [
    { says: (a, b) => `One light flashes every $${a}$ seconds and another every $${b}$ seconds. They have just flashed together.`, ask: 'How long is it until they next flash together?', unit: 'seconds', sizes: [3, 4, 5, 6, 8, 9, 10, 12, 15] },
    { says: (a, b) => `Buses on one route leave every $${a}$ minutes, and on another route every $${b}$ minutes. Two buses have just left together.`, ask: 'How long is it until two buses next leave together?', unit: 'minutes', sizes: [6, 8, 10, 12, 15, 20, 30] },
    { says: (a, b) => `A gardener waters the ferns every $${a}$ days and the cactus every $${b}$ days. Both were watered today.`, ask: 'In how many days will both be watered on the same day again?', unit: 'days', sizes: [2, 3, 4, 5, 6, 10, 14, 15, 21] },
    { says: (a, b) => `One runner takes $${a}$ minutes for a lap of a park and another takes $${b}$ minutes. They start together.`, ask: 'After how many minutes are they next at the start together?', unit: 'minutes', sizes: [4, 5, 6, 8, 9, 10, 12] },
];
const every = (rng, most) => { const E = rc(rng, EVERY), a = rc(rng, E.sizes), b = rc(rng, E.sizes), L = lcm(a, b); return a < b && b % a && L <= most ? { ...E, a, b, L } : null; };

const HCF_LCM = {
    Easy: [
        function hcf(rng) {
            const P = pairOf(rng, { shared: [2, 8], times: [2, 5], most: 40 });
            return P ? { clue: rc(rng, [`Find the {{concept:highest common factor}} (HCF) of $${P.a}$ and $${P.b}$.`, `What is the largest number that divides exactly into both $${P.a}$ and $${P.b}$?`, `What is the HCF of $${P.a}$ and $${P.b}$?`]), ...number(P.H), worked: byFactors(P.a, P.b, P.H) } : null;
        },
        function lcmOf(rng) {
            const a = ri(rng, 3, 12), b = ri(rng, 3, 12), L = lcm(a, b);
            return a !== b && L <= 60 && L > Math.max(a, b) ? { clue: rc(rng, [`Find the {{concept:lowest common multiple}} (LCM) of $${a}$ and $${b}$.`, `What is the smallest number that is a multiple of both $${a}$ and $${b}$?`, `What is the LCM of $${a}$ and $${b}$?`]), ...number(L), worked: countUp(a, b, L) } : null;
        },
        function commonFactors(rng) {
            const P = pairOf(rng, { shared: [4, 12], times: [2, 5], most: 60 }), f = P && factorsOf(P.H);
            return P && f.length > 2 ? { clue: rc(rng, [`List all the common factors of $${P.a}$ and $${P.b}$.`, `Which numbers are factors of both $${P.a}$ and $${P.b}$?`]), ...listed(f), worked: `The factors of $${Math.min(P.a, P.b)}$ are $${factorsOf(Math.min(P.a, P.b)).join(', ')}$. Keep the ones that divide $${Math.max(P.a, P.b)}$` } : null;
        },
        function commonMultiples(rng) {
            const a = ri(rng, 2, 10), b = ri(rng, 3, 12), L = lcm(a, b);
            return a < b && b % a && L <= 40 ? { clue: `Write the first three common multiples of $${a}$ and $${b}$.`, ...listed([L, 2 * L, 3 * L]), worked: `The first number in both lists of multiples is $${L}$, and the others are its multiples` } : null;
        },
        function bags(rng) {
            const P = pairOf(rng, { shared: [3, 10], times: [2, 5], most: 48 }), [made, one, x, y] = rc(rng, BAGS);
            return P ? { clue: `$${P.a}$ ${x} and $${P.b}$ ${y} are shared equally between ${made}, with none left over. What is the greatest number of ${one}?`, ...number(P.H), worked: byFactors(P.a, P.b, P.H) } : null;
        },
        function together(rng) {
            const E = every(rng, 40);
            return E ? { clue: `${E.says(E.a, E.b)} ${E.ask}`, ...number(E.L, ` ${E.unit}`), worked: countUp(E.a, E.b, E.L) } : null;
        },
    ],
    Medium: [
        function hcfPrimes(rng) {
            const P = pairOf(rng, { shared: [6, 24], times: [2, 9], most: 180, long: 5000 });
            return P && small(P.a, 11) && small(P.b, 11) ? { clue: rc(rng, [`Use prime factors to find the {{concept:highest common factor}} of $${P.a}$ and $${P.b}$.`, `Write $${P.a}$ and $${P.b}$ as products of their prime factors, and so find their HCF.`]), ...number(P.H), worked: hcfSteps(P.a, P.b) } : null;
        },
        function lcmPrimes(rng) {
            const P = pairOf(rng, { shared: [4, 15], times: [2, 7], most: 90, long: 500 });
            return P && P.L > 100 ? { clue: rc(rng, [`Use prime factors to find the {{concept:lowest common multiple}} of $${P.a}$ and $${P.b}$.`, `Write $${P.a}$ and $${P.b}$ as products of their prime factors, and so find their LCM.`]), ...number(P.L), worked: lcmSteps(P.a, P.b) } : null;
        },
        function fromForms(rng) {
            const P = pairOf(rng, { shared: [6, 30], times: [2, 9], most: 250, long: 2000 }), high = rng() < 0.5;
            if (!P || ![P.a, P.b].every(n => small(n, 7) && primesOf(n).length > 2)) return null;
            return { clue: `$${P.a} = ${indexTex(P.a)}$ and $${P.b} = ${indexTex(P.b)}$. Find the ${high ? 'highest common factor' : 'lowest common multiple'} of $${P.a}$ and $${P.b}$.`, ...number(high ? P.H : P.L), worked: high ? `Both have $${indexTex(P.H)}$, so the HCF is $${P.H}$` : `The higher power of each prime gives $${indexTex(P.L)} = ${P.L}$` };
        },
        function both(rng) {
            const P = pairOf(rng, { shared: [3, 9], times: [2, 6], most: 45, long: 200 });
            return P ? { clue: `Find the HCF and the LCM of $${P.a}$ and $${P.b}$.`, answer: `HCF ${P.H}, LCM ${P.L}`, answerDisplay: `HCF $${P.H}$, LCM $${P.L}$`, worked: `$${P.a} = ${indexTex(P.a)}$ and $${P.b} = ${indexTex(P.b)}$. They share $${indexTex(P.H)}$, and the higher powers give $${indexTex(P.L)}$` } : null;
        },
        function three(rng) {
            const g = ri(rng, 4, 15), v = shuffled(rng, range(2, 7)).slice(0, 3).map(k => g * k), H = v.reduce(gcd);
            return H < Math.min(...v) && Math.max(...v) < 91 ? { clue: rc(rng, [`Find the highest common factor of ${andList(v)}.`, `What is the largest number that divides exactly into all of ${andList(v)}?`]), ...number(H), worked: `$${v.map(n => `${n} = ${H} \\times ${n / H}`).join('$, $')}$, and ${andList(v.map(n => n / H))} have no common factor except $1$` } : null;
        },
        function ribbons(rng) {
            const P = pairOf(rng, { shared: [6, 25], times: [3, 9], most: 180, long: 5000 }), what = rc(rng, ['ribbon', 'rope', 'wire', 'timber']);
            return P ? { clue: `Two lengths of ${what}, $${P.a}$ cm and $${P.b}$ cm, are cut into equal pieces with none left over. What is the longest each piece can be?`, ...number(P.H, ' cm'), worked: hcfSteps(P.a, P.b) } : null;
        },
        function towers(rng) {
            const a = ri(rng, 4, 16), b = ri(rng, 4, 16), L = lcm(a, b);
            return a < b && b % a && L > 40 && L <= 180 ? { clue: `One tower is built from blocks $${a}$ cm high and another from blocks $${b}$ cm high. What is the smallest height at which the towers are level?`, ...number(L, ' cm'), worked: lcmSteps(a, b) } : null;
        },
        function wait(rng) {
            const E = every(rng, 120);
            return E && E.L > 40 ? { clue: `${E.says(E.a, E.b)} ${E.ask}`, ...number(E.L, ` ${E.unit}`), worked: lcmSteps(E.a, E.b) } : null;
        },
    ],
    Hard: [
        function eachBag(rng) {
            const P = pairOf(rng, { shared: [6, 18], times: [2, 7], most: 120, long: 5000 }), [made, , x, y] = rc(rng, BAGS);
            return P ? { clue: `$${P.a}$ ${x} and $${P.b}$ ${y} are shared equally between as many ${made} as possible, with none left over. What is in each one?`, answer: `${P.a / P.H} ${x} and ${P.b / P.H} ${y}`, answerDisplay: `$${P.a / P.H}$ ${x} and $${P.b / P.H}$ ${y}`, worked: `The greatest number is the HCF, $${P.H}$. $${P.a} \\div ${P.H} = ${P.a / P.H}$ and $${P.b} \\div ${P.H} = ${P.b / P.H}$` } : null;
        },
        function clockTime(rng) {
            const a = rc(rng, [6, 8, 9, 10, 12, 15, 18, 20, 24, 25]), b = rc(rng, [8, 9, 10, 12, 14, 15, 18, 20, 24, 25, 30, 35, 40]), L = lcm(a, b), start = 60 * ri(rng, 6, 9) + rc(rng, [0, 15, 30]), what = rc(rng, [['Buses', 'route', 'station'], ['Ferries', 'line', 'wharf'], ['Trains', 'line', 'station']]);
            return a < b && b % a && L >= 60 && L <= 200 ? { clue: `${what[0]} on one ${what[1]} leave a ${what[2]} every $${a}$ minutes, and on another every $${b}$ minutes. Both leave at ${time(start)}. When do they next leave together?`, ...word(time(start + L)), worked: `The LCM of $${a}$ and $${b}$ is $${L}$. $${L}$ minutes after ${time(start)} is ${time(start + L)}` } : null;
        },
        function other(rng) {
            const P = pairOf(rng, { shared: [3, 12], times: [2, 7], most: 90, long: 500 });
            return P ? { clue: rc(rng, [`The HCF of $${P.a}$ and another number is $${P.H}$, and their LCM is $${P.L}$. Find the other number.`, `Two numbers have an HCF of $${P.H}$ and an LCM of $${P.L}$. One of them is $${P.a}$. What is the other?`]), ...number(P.b), worked: `The product of two numbers is $\\text{HCF} \\times \\text{LCM}$, so the other is $${P.H} \\times ${P.L} \\div ${P.a} = ${P.b}$` } : null;
        },
        function leftOver(rng) {
            const a = ri(rng, 3, 12), b = ri(rng, 4, 15), r = ri(rng, 1, 3), L = lcm(a, b), what = rc(rng, ['marbles', 'stickers', 'shells', 'coins']);
            return a < b && b % a && r < a && L > 11 && L <= 120 ? { clue: `A bag holds more than $${r}$ ${what}. When they are shared equally among $${a}$ people, $${r === 1 ? '1$ is' : `${r}$ are`} left over, and the same happens with $${b}$ people. What is the smallest number of ${what} in the bag?`, ...number(L + r), worked: `$${r}$ less than the number is a multiple of both. The LCM of $${a}$ and $${b}$ is $${L}$, and $${L} + ${r} = ${L + r}$` } : null;
        },
        function packsOfEach(rng) {
            const [x, y, sx, sy] = rc(rng, [['bread rolls', 'patties', [6, 12], [4, 8, 10]], ['cups', 'lids', [20, 25, 50], [15, 40, 30]], ['envelopes', 'cards', [10, 20, 25], [6, 8, 12, 15]], ['nuts', 'bolts', [12, 20, 50], [8, 15, 30]]]), a = rc(rng, sx), b = rc(rng, sy), L = lcm(a, b);
            return a % b && b % a && L <= 300 ? { clue: `${x.charAt(0).toUpperCase() + x.slice(1)} are sold in packs of $${a}$ and ${y} in packs of $${b}$. What is the smallest number of packs of each to buy to have the same number of ${x} and ${y}?`, answer: `${L / a} and ${L / b}`, answerDisplay: `$${L / a}$ packs of ${x}, $${L / b}$ packs of ${y}`, worked: `The LCM of $${a}$ and $${b}$ is $${L}$. $${L} \\div ${a} = ${L / a}$ and $${L} \\div ${b} = ${L / b}$` } : null;
        },
        function whichNumbers(rng) {
            const a = ri(rng, 4, 20), L = a * ri(rng, 2, 6), good = factorsOf(L).filter(n => lcm(n, a) === L);
            return good.length > 1 && good.length < 6 && L <= 80 ? { clue: `The LCM of $${a}$ and a whole number $n$ is $${L}$. Find every possible value of $n$.`, ...listed(good), worked: `$n$ must be a factor of $${L}$. $${L} = ${indexTex(L)}$ and $${a} = ${indexTex(a)}$, so try each factor of $${L}$ and keep the ones that give an LCM of $${L}$` } : null;
        },
        function threeTimes(rng) {
            const v = shuffled(rng, [4, 5, 6, 8, 9, 10, 12, 15]).slice(0, 3).sort((a, b) => a - b), L = v.reduce(lcm), mins = L / 60;
            return Number.isInteger(mins) && L > Math.max(...v) && mins < 7 ? { clue: `Three lights flash every ${andList(v)} seconds. They all flash together now. After how many minutes do they next all flash together?`, ...number(mins, mins === 1 ? ' minute' : ' minutes'), worked: `The LCM of ${andList(v)} is $${indexTex(L)} = ${L}$ seconds, which is $${mins}$ ${mins === 1 ? 'minute' : 'minutes'}` } : null;
        },
        function piecesSold(rng) {
            const P = pairOf(rng, { shared: [10, 40], times: [3, 8], most: 280, long: 9000 }), price = ri(rng, 2, 5), k = P && (P.a + P.b) / P.H;
            return P ? { clue: `A shop cuts two rolls of ribbon, $${P.a}$ cm and $${P.b}$ cm long, into equal pieces that are as long as possible, with none left over. Each piece sells for $\\$${price}$. How much do all the pieces sell for?`, ...dollars(k * price), worked: `The HCF is $${P.H}$, so there are $${P.a / P.H} + ${P.b / P.H} = ${k}$ pieces. $${k} \\times \\$${price} = \\$${k * price}$` } : null;
        },
    ],
};

const from = (table) => (rng, diff) => { const kind = rc(rng, table[diff]), q = attempt(() => kind(rng)); return q && { ...q, exact: true }; };
/** Indices: divisibility, primes and hcf-lcm. */
export const divisibilityTest = from(DIVISIBILITY);
export const primeFactors = from(PRIME);
export const hcfLcm = from(HCF_LCM);
