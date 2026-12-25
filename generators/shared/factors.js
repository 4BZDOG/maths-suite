// =============================================================
// generators/shared/factors.js
// Factors, multiples and primes for every topic that uses them: prime factorisations and how they are written,
// the divisibility tests, factor trees and the numbers in a Venn diagram of prime factors.
// =============================================================
import { gcd, lcm, rc, ri } from '../genUtils.js';

/** 72 as its prime factors with their powers: [{ p: 2, e: 3 }, { p: 3, e: 2 }]. */
export function factorise(n) {
    const f = [];
    for (let p = 2, m = n; m > 1; p++) {
        if (p * p > m) p = m;
        let e = 0;
        while (m % p === 0) { m /= p; e++; }
        if (e) f.push({ p, e });
    }
    return f;
}
/** 72 as a list of primes, smallest first: [2, 2, 2, 3, 3]. */
export const primesOf = (n) => factorise(n).flatMap(({ p, e }) => Array(e).fill(p));
export const isPrime = (n) => n > 1 && primesOf(n).length === 1;
export const factorsOf = (n) => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0);
/** 72 as it is written in index form inside maths: 2^{3} \times 3^{2}. */
export const indexTex = (n) => factorise(n).map(({ p, e }) => (e > 1 ? `${p}^{${e}}` : p)).join(' \\times ') || '1';
export const productTex = (n) => primesOf(n).join(' \\times ');
/** The answer to "write n as a product of its prime factors". */
export const factorisation = (n) => ({ answer: factorise(n).map(({ p, e }) => (e > 1 ? `${p}^${e}` : p)).join('×'), answerDisplay: `$${n} = ${indexTex(n)}$` });
/** "$2$, $3$ and $5$". */
export const andList = (v) => (v.length === 1 ? `$${v[0]}$` : `$${v.slice(0, -1).join('$, $')}$ and $${v[v.length - 1]}$`);
/** The end of the working for a missing digit: ", so the digit can be $1$, $4$ or $7$". */
export const soDigits = (v) => (v.length > 1 ? `, so the digit can be ${andList(v).replace(' and ', ' or ')}` : `, so the digit is $${v[0]}$`);
/** The answer to "list all the …", as one list that can wrap. */
export const listed = (v) => ({ answer: v.join(', '), answerDisplay: `$${v.join(', ')}$` });

// Working for a prime factorisation: the division ladder, or the count of divisions by each prime when the
// ladder would run past one printed line.
export function ladder(n) {
    const f = factorise(n), steps = [];
    let m = n;
    for (const p of primesOf(n)) { if (m !== p) steps.push(`${m} \\div ${p} = ${m / p}`); m /= p; }
    if (steps.length <= 4) return `$${steps.join(',\\ ')}$ (prime), so $${n} = ${indexTex(n)}$`;
    const times = ['once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times'];
    return `Divide by ${f.map(({ p, e }) => `$${p}$ ${times[e - 1]}`).join(', ')}, so $${n} = ${indexTex(n)}$`;
}
/** Working for a highest common factor from the prime factors that both numbers have. */
export const hcfSteps = (a, b) => {
    const H = gcd(a, b), shared = indexTex(H);
    return `$${a} = ${indexTex(a)}$ and $${b} = ${indexTex(b)}$. ${H === 1 ? 'They share no prime factors, so the HCF is $1$' : `Both have $${shared}${shared === String(H) ? '' : ` = ${H}`}$, so the HCF is $${H}$`}`;
};
/** Working for a lowest common multiple from the higher power of each prime. */
export const lcmSteps = (a, b) => (gcd(a, b) === 1 ? `$${a}$ and $${b}$ have no common factor except $1$, so the LCM is $${a} \\times ${b} = ${a * b}$` : `$${a} = ${indexTex(a)}$ and $${b} = ${indexTex(b)}$. The higher power of each prime gives $${indexTex(lcm(a, b))} = ${lcm(a, b)}$`);

// ── Divisibility tests ───────────────────────────────────────────────────────
/** A number from lo to hi that is a multiple of d half of the time, so that a guess is right half of the time. */
export const maybeMultiple = (rng, d, lo, hi) => {
    if (rng() < 0.5) return d * ri(rng, Math.ceil(lo / d), Math.floor(hi / d));
    const n = ri(rng, lo, hi);
    return n % d ? n : n - 1;
};
export const digitSum = (n) => [...String(n)].reduce((s, c) => s + Number(c), 0);
/** Why n is, or is not, divisible by d, from the test for d. */
export function why(n, d) {
    const yes = n % d === 0, last = n % 10, is = yes ? 'is' : 'is not', s = digitSum(n);
    const end = (v) => String(v).padStart(d === 4 ? 2 : 3, '0');
    if (d === 2) return `the last digit, $${last}$, is ${yes ? 'even' : 'odd'}`;
    if (d === 5) return `the last digit is $${last}$${yes ? '' : ', not $0$ or $5$'}`;
    if (d === 10) return `the last digit is $${last}$${yes ? '' : ', not $0$'}`;
    if (d === 3 || d === 9) return `the digits add to $${s}$, which ${is} a multiple of $${d}$`;
    if (d === 4 || d === 8) return `the last ${d === 4 ? 'two' : 'three'} digits make $${end(n % (d === 4 ? 100 : 1000))}$, which ${is} a multiple of $${d}$`;
    if (yes) return `the last digit, $${last}$, is even and the digits add to $${s}$, a multiple of $3$`;
    return last % 2 ? `the last digit, $${last}$, is odd` : `the digits add to $${s}$, which is not a multiple of $3$`;
}

// ── Drawings ─────────────────────────────────────────────────────────────────
/** A factor tree of n. `side` splits off one prime at a time; otherwise each number is split into any two factors. */
export function treeOf(rng, n, side = false) {
    if (isPrime(n)) return n;
    const pairs = factorsOf(n).filter(d => d > 1 && d * d <= n), a = side ? primesOf(n)[0] : rc(rng, pairs), b = n / a;
    return [n, treeOf(rng, a, side), treeOf(rng, b, side)];
}
/** How many levels a tree has under its top number. */
export const depth = (node) => (Array.isArray(node) ? 1 + Math.max(depth(node[1]), depth(node[2])) : 0);
export const factorTree = (...trees) => ({ type: 'factor-tree', essential: true, trees });
/** The tree with some of its values written another way: `name(v, isEnd, i)` gives the label of the i-th value, or undefined. */
export function relabel(tree, name) {
    let i = 0;
    const walk = (node) => {
        const v = Array.isArray(node) ? node[0] : node, label = name(v, !Array.isArray(node), i++) ?? v;
        return Array.isArray(node) ? [label, walk(node[1]), walk(node[2])] : label;
    };
    return walk(tree);
}
/** The prime factors only a has, those both have, and those only b has. */
export function sharedPrimes(a, b) {
    const H = gcd(a, b);
    return { a: primesOf(a / H), ab: primesOf(H), b: primesOf(b / H) };
}
export const numberVenn = (labels, parts, extra = {}) => ({ type: 'number-venn', essential: true, labels, in: parts, ...extra });
/** Two different multiples of a shared factor: { a, b, H, L }. */
export function pairOf(rng, { shared = [2, 9], times = [2, 7], most = 60, long = 400 } = {}) {
    const g = ri(rng, ...shared), a = g * ri(rng, ...times), b = g * ri(rng, ...times), H = gcd(a, b), L = lcm(a, b);
    return a !== b && a <= most && b <= most && H > 1 && L <= long && H < Math.min(a, b) ? { a, b, H, L } : null;
}
