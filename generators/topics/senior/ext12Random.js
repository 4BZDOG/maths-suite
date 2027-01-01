// generators/topics/senior/ext12Random.js — Year 12 Extension 1, The binomial distribution and sampling
// distribution of the mean (ME1-12-06).
//   Easy   — recognise it, one formula
//   Medium — a probability or a parameter in context
//   Hard   — several terms, unknowns, a sample size to find

import { mcq, rc, rcFresh, ri, round } from '../../genUtils.js';
import { amount, eq, n, onEdge, say, table } from '../../shared/senior.js';
import { choose, normalBelow, outcomesOf } from '../../../core/distributions.js';
import { ratio } from '../../shared/lineTex.js';
import { tex } from '../../shared/calcTex.js';

const B = (k, p) => `X \\sim \\operatorname{Bin}(${k}, ${p})`;
const pmf = (k, r, p) => choose(k, r) * p ** r * (1 - p) ** (k - r);
const q1 = (p) => round(1 - p, 4);
const f4 = (v) => v.toFixed(4);
const pw = (b, e) => (e === 0 ? '' : e === 1 ? ` \\times ${b}` : ` \\times ${b}^{${e}}`);
/** nCr p^r q^(n−r), written out. */
const term = (k, r, p) => `{}^{${k}}C_{${r}}${pw(p, r)}${pw(q1(p), k - r)}`;
const close = (v, dp = 4) => `${eq(v, round(v, dp))} ${v.toFixed(dp)}`;
// [the story, one success, its probabilities, the trial]
const STORY = [
    (k, p) => [`A seed has a probability of $${p}$ of growing. A gardener plants $${k}$ seeds.`, 'seeds grow', 'seeds'],
    (k, p) => [`A goal shooter scores with probability $${p}$ on each shot, and takes $${k}$ shots.`, 'shots score', 'shots'],
    (k, p) => [`The probability that a bus is on time is $${p}$. Jo catches $${k}$ buses.`, 'buses are on time', 'buses'],
    (k, p) => [`$${round(p * 100, 2)}\\%$ of people in a large town have a library card. $${k}$ people are chosen at random.`, 'have a card', 'people'],
    (k, p) => [`A spinner lands on red with probability $${p}$. It is spun $${k}$ times.`, 'spins are red', 'spins'],
    (k, p) => [`$${round(p * 100, 2)}\\%$ of the eggs from a large farm are brown. $${k}$ eggs are chosen at random.`, 'eggs are brown', 'eggs'],
];
const story = (rng, key, k, p) => rcFresh(rng, STORY, `ext12 bin ${key}`)(k, p);
const PS = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9];
const num3 = (v) => round(v, 4);
/** A number for use inside a formula, with its thousands spaced. */
const big = (v) => n(v).replace(/\$/g, '');
/** A unit that agrees with its number: 1 hour, 2 hours. */
const unit = (v, u) => (v === 1 ? { hours: 'hour', seconds: 'second', marks: 'mark', loaves: 'loaf' }[u] ?? u : u);

// ── Bernoulli and binomial ──────────────────────────────────────────────────────
export const BINOMIAL = {
    Easy: [
        function bernoulliMean(rng) {
            const p = rc(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]), v = rc(rng, [0, 1]), k = num3(p * (1 - p));
            return v ? { clue: `$X$ is a Bernoulli random variable with $P(X = 1) = ${p}$. Find $\\operatorname{Var}(X)$.`, ...amount(k), worked: `$\\operatorname{Var}(X) = p(1 - p)$: $${p} \\times ${q1(p)} = ${k}$` } : { clue: `$X$ is a Bernoulli random variable with $P(X = 0) = ${q1(p)}$. Find $E(X)$.`, ...amount(p), worked: `$E(X) = p$, and $p = 1 - ${q1(p)}$, which is $${p}$` };
        },
        function meanOfBin(rng) {
            const p = rc(rng, PS), k = 20 * ri(rng, 1, 10);
            return { clue: `$${B(k, p)}$. Find $E(X)$.`, ...amount(num3(k * p)), worked: `$E(X) = np$: $${k} \\times ${p} = ${num3(k * p)}$` };
        },
        function varianceOfBin(rng) {
            const p = rc(rng, PS), k = 20 * ri(rng, 1, 10), v = num3(k * p * (1 - p));
            return { clue: `$${B(k, p)}$. Find $\\operatorname{Var}(X)$.`, ...amount(v), worked: `$\\operatorname{Var}(X) = np(1 - p)$: $${k} \\times ${p} \\times ${q1(p)} = ${v}$` };
        },
        function recognise(rng) {
            const [good, why] = rcFresh(rng, [['The number of sixes in $10$ rolls of a die', 'Ten independent rolls, each with the same chance of a six'], ['The number of heads in $20$ tosses of a coin', 'Twenty independent tosses, each with the same chance of a head'], ['The number of correct guesses in $15$ multiple-choice questions', 'Fifteen independent guesses, each with the same chance of being right'], ['The number of red spins in $8$ turns of a spinner', 'Eight independent spins, each with the same chance of red']], 'ext12 bin which');
            return { ...mcq(rng, 'Which random variable has a binomial distribution?', [good, rc(rng, ['The number of rolls of a die until the first six', 'The number of tosses of a coin until the third head']), rc(rng, ['The number of aces in $5$ cards dealt without replacement', 'The number of girls when $4$ are chosen from a group of $9$ students']), rc(rng, ['The height of a student chosen at random', 'The time it takes to run $100$ m'])]), worked: `${why}` };
        },
        function oneTerm(rng) {
            const k = ri(rng, 3, 8), p = rc(rng, PS), r = ri(rng, 1, k - 1), v = pmf(k, r, p);
            return onEdge(v, 4) ? null : { clue: `$${B(k, p)}$. Find $P(X = ${r})$, to four decimal places.`, ...say(`$${f4(v)}$`), worked: `$P(X = ${r})$ is $${term(k, r, p)} ${close(v)}$` };
        },
        function namePart(rng) {
            const k = ri(rng, 5, 20), p = rc(rng, PS), [s] = story(rng, 'name', k, p);
            return { clue: `${s} $X$ is the number of successes. Write the distribution of $X$.`, ...tex(B(k, p)), worked: `There are $n = ${k}$ independent trials, each with a probability of success of $p = ${p}$` };
        },
    ],
    Medium: [
        function exactly(rng) {
            const k = ri(rng, 4, 12), p = rc(rng, PS), r = ri(rng, 1, k - 1), v = pmf(k, r, p), [s, w] = story(rng, 'exact', k, p);
            return v < 0.005 || onEdge(v, 4) ? null : { clue: `${s} Find the probability that exactly $${r}$ ${w}, to four decimal places.`.replace(/\$1\$ (shots score|spins are|eggs are|buses are|seeds grow|have a card)/, (_, t) => `$1$ ${{ 'shots score': 'shot scores', 'spins are': 'spin is', 'eggs are': 'egg is', 'buses are': 'bus is', 'seeds grow': 'seed grows', 'have a card': 'has a card' }[t]}`), ...say(`$${f4(v)}$`), worked: `$${B(k, p)}$\n$P(X = ${r})$ is $${term(k, r, p)} ${close(v)}$` };
        },
        function atLeastOne(rng) {
            const k = ri(rng, 3, 12), p = rc(rng, [0.1, 0.2, 0.25, 0.3, 0.4]), z = q1(p) ** k, v = 1 - z, [s, , t] = story(rng, 'one', k, p);
            return onEdge(v, 4) || onEdge(z, 4) ? null : { clue: `${s} Find the probability that at least one of the ${t} is a success, to four decimal places.`, ...say(`$${f4(v)}$`), worked: `$P(X \\ge 1) = 1 - P(X = 0)$\n$1 - ${q1(p)}^{${k}} ${close(v)}$` };
        },
        function expectedFrequency(rng) {
            const k = ri(rng, 3, 5), p = rc(rng, [0.2, 0.4, 0.5, 0.6]), r = ri(rng, 1, k - 1), N = rc(rng, [50, 100, 200, 400]), P = round(pmf(k, r, p), 6), v = N * P;
            return onEdge(v, 0) ? null : { clue: `$${k}$ biased coins, each with a probability of heads of $${p}$, are tossed together $${N}$ times. How many times would you expect exactly $${r}$ head${r > 1 ? 's' : ''}, to the nearest whole number?`, ...amount(Math.round(v)), worked: `$P(X = ${r})$ is $${term(k, r, p)} = ${P}$\nExpected frequency: $${N} \\times ${P} ${eq(v, Math.round(v))} ${Math.round(v)}$` };
        },
        function findNP(rng) {
            const p = rc(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8]), k = 20 * ri(rng, 1, 8), m = num3(k * p), v = num3(m * (1 - p));
            return { clue: `A binomial random variable has a mean of $${m}$ and a variance of $${v}$. Find $n$ and $p$.`, ...say(`$n = ${k}$ and $p = ${p}$`), worked: `$np = ${m}$ and $np(1 - p) = ${v}$, so $1 - p = ${v} \\div ${m}$, which is $${q1(p)}$\n$p = ${p}$ and $n = ${m} \\div ${p}$, which is $${k}$` };
        },
        function readGraph(rng) {
            const k = ri(rng, 4, 6), p = rc(rng, [0.2, 0.3, 0.7, 0.8]), low = p < 0.5, o = outcomesOf({ f: 'binomial', n: k, p }), top = o.reduce((a, b) => (b.p > a.p ? b : a)).x;
            return { ...mcq(rng, `The graph shows a binomial distribution with $n = ${k}$. Which value of $p$ matches it?`, [`$${p}$`, '$0.5$', `$${q1(p)}$`, `$${low ? 0.95 : 0.05}$`]), worked: `The tallest column is at $x = ${top}$, close to the mean $${k} \\times ${p} = ${num3(k * p)}$. The ${low ? 'longer tail is on the right, so $p$ is less' : 'longer tail is on the left, so $p$ is more'} than $0.5$`, diagram: { type: 'prob-bars', dist: { f: 'binomial', n: k, p }, essential: true } };
        },
        function useTable(rng) {
            const k = ri(rng, 3, 4), p = rc(rng, [0.2, 0.3, 0.4, 0.6, 0.7]), o = outcomesOf({ f: 'binomial', n: k, p }).map(x => round(x.p, 4)), a = ri(rng, 1, k - 1), from = o.slice(a), v = round(from.reduce((s, x) => s + x, 0), 4);
            return { clue: `The table gives $${B(k, p)}$, to four decimal places. Find $P(X \\ge ${a})$.`, ...amount(v), worked: `Add the columns from $x = ${a}$: $${from.join(' + ')} = ${v}$`, diagram: table(['x', ...o.map((_, i) => String(i))], [['P(X = x)', ...o.map(f4)]]) };
        },
    ],
    Hard: [
        function atLeastTwo(rng) {
            const k = ri(rng, 5, 12), p = rc(rng, [0.1, 0.2, 0.25, 0.3, 0.4]), a = pmf(k, 0, p), b = pmf(k, 1, p), v = 1 - a - b, [s, w] = story(rng, 'two', k, p);
            return onEdge(v, 4) ? null : { clue: `${s} Find the probability that at least two ${w}, to four decimal places.`, ...say(`$${f4(v)}$`), worked: `$P(X \\ge 2) = 1 - P(X = 0) - P(X = 1)$\n$P(X = 0) = ${q1(p)}^{${k}}$ and $P(X = 1) = ${k}${pw(p, 1)}${pw(q1(p), k - 1)}$\n$1 - ${q1(p)}^{${k}} - ${k}${pw(p, 1)}${pw(q1(p), k - 1)} ${close(v)}$` };
        },
        function howMany(rng) {
            const p = rc(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.4]), c = rc(rng, [0.9, 0.95, 0.99]), x = Math.log(1 - c) / Math.log(1 - p), k = Math.ceil(x), r = round(1 - c, 2), what = rcFresh(rng, [['A claw machine pays out', 'plays', 'win'], ['A free throw goes in', 'throws', 'score'], ['A scratch card wins', 'cards', 'winning card'], ['A seed grows', 'seeds', 'growing seed']], 'ext12 bin many');
            return Math.abs(x - Math.round(x)) < 0.03 ? null : { clue: `${what[0]} with probability $${p}$. What is the least number of ${what[1]} that gives more than a $${round(c * 100, 0)}\\%$ chance of at least one ${what[2]}?`, ...amount(k), worked: `$1 - ${q1(p)}^n > ${c}$, so $${q1(p)}^n < ${r}$\n$\\ln ${q1(p)}$ is negative, so the sign turns: $n > \\frac{\\ln ${r}}{\\ln ${q1(p)}}$\n$\\frac{\\ln ${r}}{\\ln ${q1(p)}} \\approx ${x.toFixed(2)}$, so $n = ${k}$` };
        },
        function between(rng) {
            const k = ri(rng, 6, 10), p = rc(rng, [0.3, 0.4, 0.5, 0.6, 0.7]), a = ri(rng, 2, k - 3), v = pmf(k, a, p) + pmf(k, a + 1, p), [s, w] = story(rng, 'btw', k, p);
            return onEdge(v, 4) ? null : { clue: `${s} Find the probability that $${a}$ or $${a + 1}$ ${w}, to four decimal places.`, ...say(`$${f4(v)}$`), worked: `$P(X = ${a})$ is $${term(k, a, p)}$\n$P(X = ${a + 1})$ is $${term(k, a + 1, p)}$\nTheir sum is $${f4(v)}$ to four decimal places` };
        },
        function findP(rng) {
            const k = ri(rng, 3, 8), r = ri(rng, 1, k - 2), c = ri(rng, 1, 4), A = choose(k, r + 1), D = choose(k, r);   // P(X=r+1) = c P(X=r) → p/q = cD/A
            return { clue: `$X \\sim \\operatorname{Bin}(${k}, p)$, with $0 < p < 1$, and $P(X = ${r + 1}) = ${c === 1 ? '' : `${c}`}P(X = ${r})$. Find $p$.`, ...tex(`p = ${ratio(c * D, c * D + A)}`), worked: `$${A}p^{${r + 1}}(1 - p)^{${k - r - 1}} = ${c * D}p^{${r}}(1 - p)^{${k - r}}$\nDivide by $p^{${r}}(1 - p)^{${k - r - 1}}$: $${A}p = ${c * D}(1 - p)$\n$${A + c * D}p = ${c * D}$, so $p = ${ratio(c * D, c * D + A)}$`.replace(/p\^\{1\}/g, 'p').replace(/\(1 - p\)\^\{1\}/g, '(1 - p)') };
        },
        function repeated(rng) {
            const p = rc(rng, [0.1, 0.2, 0.25]), k = ri(rng, 4, 6), a = round(1 - q1(p) ** k, 4), N = ri(rng, 4, 6), v = pmf(N, 2, a);
            return onEdge(v, 3) || onEdge(1 - q1(p) ** k, 4) ? null : { clue: `Boxes hold $${k}$ light globes each, and each globe is faulty with probability $${p}$. A shop opens $${N}$ boxes. Find the probability that exactly two boxes hold at least one faulty globe, to three decimal places.`, ...say(`$${v.toFixed(3)}$`), worked: `One box: $1 - ${q1(p)}^{${k}} ${eq(1 - q1(p) ** k, a)} ${f4(a)}$\nThe number of such boxes is $Y \\sim \\operatorname{Bin}(${N}, ${f4(a)})$\n${`$P(Y = 2)$ is $${choose(N, 2)} \\times ${f4(a)}^2 \\times ${f4(round(1 - a, 4))}${N - 2 > 1 ? `^${N - 2}` : ''} \\approx ${v.toFixed(3)}$`}` };
        },
        function proveMean(rng) {
            const k = rcFresh(rng, [0, 1], 'ext12 bin proof');
            return [{ clue: '$X$ is the sum of $n$ independent Bernoulli random variables, each with probability of success $p$. Prove that $E(X) = np$ and $\\operatorname{Var}(X) = np(1 - p)$.', ...say('Proof in the working'), worked: 'One trial has $E = 0 \\times (1 - p) + 1 \\times p$, which is $p$\nIts variance is $E(X^2) - p^2 = p - p^2$, which is $p(1 - p)$\nAdd $n$ independent trials: the means give $np$ and the variances give $np(1 - p)$' },
                { clue: 'Use the binomial theorem to show that the probabilities of $X \\sim \\operatorname{Bin}(n, p)$ add to $1$.', ...say('Proof in the working'), worked: 'The sum of $^{n}C_r p^r(1 - p)^{n - r}$ for $r = 0$ to $n$ is the expansion of $(p + (1 - p))^n$\n$p + (1 - p) = 1$\n$1^n = 1$, so the probabilities add to $1$' }][k];
        },
    ],
};

// ── Sampling distribution of the mean ───────────────────────────────────────────
const POP = [['The masses of bags of rice', 'g', 500, [6, 12, 24]], ['The heights of trees in a plantation', 'm', 18, [1.2, 2.4]], ['The times to serve a customer', 'seconds', 90, [12, 24, 36]], ['The lives of a brand of battery', 'hours', 40, [3, 6]], ['The marks in a large test', 'marks', 62, [9, 12, 18]], ['The daily sales of a shop', 'loaves', 150, [18, 30]]];
const pop = (rng, key) => { const [t, u, mu, s] = rcFresh(rng, POP, `ext12 pop ${key}`); return { t, u, mu: mu + ri(rng, -3, 3), sd: rc(rng, s) }; };
const SQ = [4, 9, 16, 25, 36, 64, 100, 144];
const has = (O) => `${O.t} have a mean of $${O.mu}$ ${O.u} and a standard deviation of $${O.sd}$ ${O.u}.`;
export const SAMPLING = {
    Easy: [
        function meanOfMean(rng) {
            const O = pop(rng, 'm'), k = ri(rng, 5, 60);
            return { clue: `${has(O)} Random samples of $${k}$ are taken. What is the mean of the sample means, $E(\\bar{X})$?`, ...amount(O.mu, ` ${O.u}`), worked: `$E(\\bar{X}) = \\mu$ for any sample size, so it is $${O.mu}$ ${O.u}` };
        },
        function standardError(rng) {
            const O = pop(rng, 'se'), k = rc(rng, SQ), v = round(O.sd / Math.sqrt(k), 4), x = O.sd / Math.sqrt(k); if (Math.abs(v - x) > 1e-9) return null;
            return { clue: `${has(O)} Find the standard deviation of the mean of a random sample of $${k}$.`, ...amount(v, ` ${unit(v, O.u)}`), worked: `$\\frac{\\sigma}{\\sqrt{n}}$ is $\\frac{${O.sd}}{\\sqrt{${k}}}$, and $${O.sd} \\div ${Math.sqrt(k)} = ${v}$` };
        },
        function varianceOfMean(rng) {
            const s2 = 10 * ri(rng, 2, 40), k = rc(rng, [4, 5, 8, 10, 20, 25, 40, 50]), v = round(s2 / k, 4);
            return { clue: `A population has a variance of $${s2}$. Find the variance of the mean of a random sample of $${k}$.`, ...amount(v), worked: `$\\operatorname{Var}(\\bar{X}) = \\frac{\\sigma^2}{n}$: $${s2} \\div ${k} = ${v}$` };
        },
        function effectOfSize(rng) {
            const m = ri(rng, 2, 9), what = rc(rng, [0, 1]);
            return what ? { clue: `The sample size is made $${m * m}$ times as large. What happens to the standard deviation of the sample mean?`, ...say(`It is divided by $${m}$`), worked: `It is $\\frac{\\sigma}{\\sqrt{n}}$, and $\\sqrt{${m * m}} = ${m}$` } : { clue: `The sample size is made $${m}$ times as large. What happens to the variance of the sample mean?`, ...say(`It is divided by $${m}$`), worked: `It is $\\frac{\\sigma^2}{n}$, so a sample $${m}$ times as large divides it by $${m}$` };
        },
        function sampleMean(rng) {
            const k = ri(rng, 4, 5), x = Array.from({ length: k }, () => ri(rng, 11, 39)), t = x.reduce((a, b) => a + b, 0);
            return t % k ? null : { clue: `A random sample gives the values $${x.join(',\\ ')}$. Find the sample mean $\\bar{x}$.`, ...amount(t / k), worked: `$${x.join(' + ')} = ${t}$, and $${t} \\div ${k} = ${t / k}$` };
        },
    ],
    Medium: [
        function bothParameters(rng) {
            const O = pop(rng, 'both'), k = rc(rng, SQ), v = round(O.sd / Math.sqrt(k), 4); if (Math.abs(v - O.sd / Math.sqrt(k)) > 1e-9) return null;
            return { clue: `${has(O)} Describe the centre and spread of the means of random samples of $${k}$.`, ...say(`Mean $${O.mu}$ ${O.u}, standard deviation $${v}$ ${unit(v, O.u)}`), worked: `$E(\\bar{X}) = \\mu$, which is $${O.mu}$\n$\\frac{\\sigma}{\\sqrt{n}}$ is $\\frac{${O.sd}}{\\sqrt{${k}}}$, and $${O.sd} \\div ${Math.sqrt(k)} = ${v}$` };
        },
        function sizeFromSE(rng) {
            const r = ri(rng, 3, 12), e = rc(rng, [0.5, 1, 1.5, 2, 2.5]), s = r * e;
            return { clue: `A population has a standard deviation of $${s}$. The means of its random samples have a standard deviation of $${e}$. Find the sample size.`, ...tex(`n = ${r * r}`), worked: `$\\frac{${s}}{\\sqrt{n}} = ${e}$, so $\\sqrt{n} = ${s} \\div ${e}$, which is $${r}$\n$n = ${r}^2 = ${r * r}$` };
        },
        function popFromSE(rng) {
            const k = rc(rng, [16, 25, 36, 49, 64, 81, 100]), e = rc(rng, [0.4, 0.5, 0.8, 1.2, 1.5, 2]), r = Math.sqrt(k), s = round(e * r, 2);
            return { clue: `The means of random samples of $${k}$ have a standard deviation of $${e}$. Find the standard deviation of the population.`, ...tex(`\\sigma = ${s}`), worked: `$\\frac{\\sigma}{\\sqrt{${k}}} = ${e}$, so $\\sigma = ${e} \\times ${r} = ${s}$` };
        },
        function dieMean(rng) {
            const k = ri(rng, 2, 40), f = rc(rng, [0, 1]);
            return f ? { clue: `The score on a fair die has a mean of $3.5$ and a variance of $\\frac{35}{12}$. Find the exact variance of the mean score of $${k}$ rolls.`, ...tex(ratio(35, 12 * k)), worked: `$\\frac{\\sigma^2}{n}$: $\\frac{35}{12} \\div ${k} = ${ratio(35, 12 * k)}$` } : { clue: `A fair coin is scored $1$ for a head and $0$ for a tail. Find the exact variance of the mean score of $${k}$ tosses.`, ...tex(ratio(1, 4 * k)), worked: `One toss has a variance of $p(1 - p)$, which is $\\frac{1}{4}$\n$\\frac{\\sigma^2}{n}$: $\\frac{1}{4} \\div ${k} = ${ratio(1, 4 * k)}$` };
        },
        function whichSpread(rng) {
            const s = ri(rng, 4, 20), ns = rc(rng, [[10, 40, 90], [5, 20, 80], [16, 25, 100], [30, 50, 120]]);
            return { clue: `Samples of $${ns[0]}$, $${ns[1]}$ and $${ns[2]}$ are taken from a population with $\\sigma = ${s}$. Which size gives sample means that vary least, and why?`, ...say(`$${ns[2]}$, because $\\frac{\\sigma}{\\sqrt{n}}$ is smallest`), worked: `$\\frac{${s}}{\\sqrt{n}}$ falls as $n$ grows, so the largest sample, $n = ${ns[2]}$, has the smallest spread` };
        },
    ],
    Hard: [
        function leastSize(rng) {
            const s = ri(rng, 5, 30), e = rc(rng, [0.5, 1, 1.5, 2, 3]), x = (s / e) ** 2, k = Math.ceil(x - 1e-9);
            return { clue: `A population has a standard deviation of $${s}$. Find the least sample size for which the standard deviation of the sample mean is at most $${e}$.`, ...tex(`n = ${big(k)}`), worked: `$\\frac{${s}}{\\sqrt{n}} \\le ${e}$, so $\\sqrt{n} \\ge ${s} \\div ${e}$\n$n \\ge \\left(\\frac{${s}}{${e}}\\right)^2$, and $${s ** 2} \\div ${e * e} ${eq(x, round(x, 2))} ${big(round(x, 2))}$\nSo $n = ${big(k)}$` };
        },
        function fromTable(rng) {
            const x = [0, 1, 2], w = rc(rng, [[2, 5, 3], [1, 6, 3], [4, 4, 2], [5, 2, 3], [3, 3, 4], [2, 4, 4], [6, 2, 2]]), p = w.map(v => v / 10), m = round(p[1] + 2 * p[2], 2), sq = round(p[1] + 4 * p[2], 2), v = round(sq - m * m, 4), k = rc(rng, [4, 5, 10, 20]), r = round(v / k, 6);
            return { clue: `Samples of $${k}$ are taken from a population with this distribution. Find the mean and variance of the sample mean $\\bar{X}$.`, ...say(`Mean $${m}$, variance $${r}$`), worked: `$\\mu = ${p[1]} + 2 \\times ${p[2]}$, which is $${m}$\n$E(X^2) = ${p[1]} + 4 \\times ${p[2]}$, which is $${sq}$, so $\\sigma^2 = ${sq} - ${m}^2 = ${v}$\n$\\operatorname{Var}(\\bar{X})$ is $${v} \\div ${k} = ${r}$`, diagram: table(['x', ...x.map(String)], [['P(X = x)', ...p.map(String)]]) };
        },
        function samplesOfTwo(rng) {
            const a = ri(rng, 1, 4), d = ri(rng, 1, 3) * 2, v = [a, a + d, a + 2 * d];
            return { clue: `A bag holds three cards marked $${v[0]}$, $${v[1]}$ and $${v[2]}$. Two are drawn with replacement, and $\\bar{X}$ is their mean. Find $P(\\bar{X} = ${v[1]})$ and $E(\\bar{X})$.`, ...say(`$\\frac{1}{3}$ and $${v[1]}$`), worked: `There are $9$ equally likely pairs\nA mean of $${v[1]}$ comes from $(${v[1]}, ${v[1]})$, $(${v[0]}, ${v[2]})$ and $(${v[2]}, ${v[0]})$: $\\frac{3}{9} = \\frac{1}{3}$\n$E(\\bar{X}) = \\mu$, and $(${v.join(' + ')}) \\div 3 = ${v[1]}$` };
        },
        function proveVariance(rng) {
            return { ...rcFresh(rng, [
                { clue: 'Independent random variables $X_1, X_2, \\ldots, X_n$ each have variance $\\sigma^2$. Use $\\operatorname{Var}(aX) = a^2\\operatorname{Var}(X)$ to show that $\\operatorname{Var}(\\bar{X}) = \\frac{\\sigma^2}{n}$.', worked: '$\\bar{X} = \\frac{1}{n}(X_1 + X_2 + \\ldots + X_n)$\nThe variances of independent variables add, so the sum has variance $n\\sigma^2$\n$\\frac{1}{n^2} \\times n\\sigma^2 = \\frac{\\sigma^2}{n}$' },
                { clue: 'Random variables $X_1, X_2, \\ldots, X_n$ each have mean $\\mu$. Use $E(aX) = aE(X)$ to show that $E(\\bar{X}) = \\mu$.', worked: '$\\bar{X} = \\frac{1}{n}(X_1 + X_2 + \\ldots + X_n)$\nExpected values add, so the sum has mean $n\\mu$\n$\\frac{1}{n} \\times n\\mu = \\mu$' },
            ], 'ext12 samp proof'), ...say('Proof in the working') };
        },
        function twoSizes(rng) {
            const m = ri(rng, 2, 5), e = rc(rng, [1.2, 2.4, 3, 4.5, 6]), k = rc(rng, [10, 20, 25, 30, 40]), v = round(e / m, 4); if (Math.abs(v * m - e) > 1e-9) return null;
            return { clue: `Means of samples of $${k}$ have a standard deviation of $${e}$. What sample size would give a standard deviation of $${v}$?`, ...tex(`n = ${k * m * m}`), worked: `The standard deviation is divided by $${e} \\div ${v} = ${m}$\nIt is $\\frac{\\sigma}{\\sqrt{n}}$, so $n$ is multiplied by $${m}^2 = ${m * m}$\n$${k} \\times ${m * m} = ${k * m * m}$` };
        },
    ],
};

// ── The central limit theorem ───────────────────────────────────────────────────
const P4 = (z) => round(normalBelow(z), 4);
const given = (z) => `$P(Z < ${z}) = ${f4(P4(z))}$`;
/** A population, a square sample size of 30 or more and a mean z standard errors from μ. */
const setCLT = (rng, key, zs = [0.5, 1, 1.5, 2, 2.5]) => {
    const O = pop(rng, key), k = rc(rng, [36, 64, 100, 144]), se = O.sd / Math.sqrt(k), z = rc(rng, zs), x = O.mu + z * se; if (Math.abs(round(se, 3) - se) > 1e-9 || Math.abs(round(x, 3) - x) > 1e-9) return null;
    return { ...O, k, se: round(se, 3), z, x: round(x, 3) };
};
const bell = (from, to, marks) => ({ type: 'normal-curve', essential: true, W: 176, shade: [{ ...(from === null ? {} : { from }), ...(to === null ? {} : { to }) }], ...(marks ? { marks } : {}) });
export const CLT = {
    Easy: [
        function largeEnough(rng) {
            const k = rc(rng, [5, 8, 10, 12, 15, 30, 36, 40, 50, 64, 100]), ok = k >= 30, pops = rcFresh(rng, ['strongly skewed', 'uniform', 'far from normal', 'skewed to the left', 'of unknown shape'], 'ext12 clt shape');
            return { clue: `A population is ${pops}. Samples of $${k}$ are taken. Is the sample size large enough to treat the sample mean as approximately normal?`, ...say(ok ? 'Yes' : 'No'), worked: `The usual guide is $n \\ge 30$, and $${k} ${ok ? '\\ge' : '<'} 30$` };
        },
        function statement(rng) {
            const [good, why] = rcFresh(rng, [['The means of large random samples are approximately normal', 'The theorem is about the sample mean, whatever the shape of the population'], ['Means of large samples are near normal, with variance $\\frac{\\sigma^2}{n}$', 'It gives the shape of the distribution of $\\bar{X}$, and its variance is the usual one']], 'ext12 clt says');
            return { ...mcq(rng, 'Which statement describes the central limit theorem?', [good, 'Every large population is approximately normal', 'The values in a large sample are approximately normal', 'The mean of a large sample always equals $\\mu$']), worked: why };
        },
        function zOfMean(rng) {
            const O = setCLT(rng, 'z', [-2, -1.5, -1, 1, 1.5, 2, 2.5]); if (!O) return null;
            return { clue: `Sample means have a mean of $${O.mu}$ and a standard deviation of $${O.se}$. Find the $z$-score of a sample mean of $${O.x}$.`, ...amount(O.z), worked: `$${O.se}$ is already the standard deviation of the sample means, so divide by it\n$z = (${O.x} - ${O.mu}) \\div ${O.se} = ${O.z}$` };
        },
        function describeDist(rng) {
            const O = setCLT(rng, 'desc'); if (!O) return null;
            return { clue: `${has(O)} Describe the distribution of the means of random samples of $${O.k}$.`, ...say(`Approximately normal, mean $${O.mu}$, standard deviation $${O.se}$`), worked: `$${O.k} \\ge 30$, so the central limit theorem applies. $\\frac{\\sigma}{\\sqrt{n}}$: $${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$` };
        },
        function emp(rng) {
            const O = setCLT(rng, 'rule'); if (!O) return null; const k = rc(rng, [1, 2, 3]), pc = { 1: 68, 2: 95, 3: '99.7' }[k];
            return { clue: `The means of samples of $${O.k}$ are approximately normal, with a mean of $${O.mu}$ ${O.u} and a standard deviation of $${O.se}$ ${unit(O.se, O.u)}. About what percentage lie between $${round(O.mu - k * O.se, 3)}$ and $${round(O.mu + k * O.se, 3)}$ ${O.u}?`, ...amount(Number(pc), '%'), worked: `These are $${k}$ standard deviation${k > 1 ? 's' : ''} either side of the mean, which holds about $${pc}$%` };
        },
    ],
    Medium: [
        function below(rng) {
            const O = setCLT(rng, 'below'); if (!O) return null;
            return { clue: `${has(O)} Find the probability that the mean of a random sample of $${O.k}$ is less than $${O.x}$ ${O.u}. Use ${given(O.z)}.`, ...say(`$${f4(P4(O.z))}$`), worked: `$\\frac{\\sigma}{\\sqrt{n}}$: $${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$\n$z = (${O.x} - ${O.mu}) \\div ${O.se}$, which is $${O.z}$, so the probability is $${f4(P4(O.z))}$`, answerDiagram: bell(null, O.z) };
        },
        function above(rng) {
            const O = setCLT(rng, 'above'); if (!O) return null; const v = round(1 - P4(O.z), 4);
            return { clue: `${has(O)} Find the probability that the mean of a random sample of $${O.k}$ is more than $${O.x}$ ${O.u}. Use ${given(O.z)}.`, ...say(`$${f4(v)}$`), worked: `$\\frac{\\sigma}{\\sqrt{n}}$: $${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$, so $z = (${O.x} - ${O.mu}) \\div ${O.se}$, which is $${O.z}$\n$1 - ${f4(P4(O.z))} = ${f4(v)}$`, answerDiagram: bell(O.z, null) };
        },
        function belowMinus(rng) {
            const O = setCLT(rng, 'minus', [-0.5, -1, -1.5, -2, -2.5]); if (!O) return null; const v = round(1 - P4(-O.z), 4);
            return { clue: `${has(O)} Find the probability that the mean of a random sample of $${O.k}$ is less than $${O.x}$ ${O.u}. Use ${given(-O.z)}.`, ...say(`$${f4(v)}$`), worked: `$z = (${O.x} - ${O.mu}) \\div ${O.se}$, which is $${O.z}$, since $${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$\nBy symmetry it is $1 - ${f4(P4(-O.z))} = ${f4(v)}$`, answerDiagram: bell(null, O.z) };
        },
        function oneOrMany(rng) {
            const O = setCLT(rng, 'one', [1, 1.5, 2]); if (!O) return null;
            return { clue: `${has(O)} Their distribution is skewed. Can a normal distribution be used for one value? Can it be used for the mean of $${O.k}$ values?`, ...say(`Not for one value, but yes for the mean of $${O.k}$`), worked: `One value has the skewed shape of the population\nThe mean of $${O.k} \\ge 30$ values is approximately normal, by the central limit theorem` };
        },
        function compareShapes(rng) {
            const s = ri(rng, 4, 20), m = ri(rng, 30, 90), [a, b] = rc(rng, [[30, 120], [36, 144], [50, 200], [40, 160]]);
            return { clue: `A skewed population has $\\mu = ${m}$ and $\\sigma = ${s}$. How do the sampling distributions of the mean for $n = ${a}$ and $n = ${b}$ compare?`, ...say(`Both near normal with mean $${m}$; the second has half the spread`), worked: `Both sizes are at least $30$ and both means are $${m}$\n$${b} = 4 \\times ${a}$, so $\\frac{\\sigma}{\\sqrt{n}}$ is divided by $\\sqrt{4} = 2$` };
        },
    ],
    Hard: [
        function withinMean(rng) {
            const O = setCLT(rng, 'within'); if (!O) return null; const d = round(O.z * O.se, 3), v = round(2 * P4(O.z) - 1, 4);
            return { clue: `${has(O)} Find the probability that the mean of a random sample of $${O.k}$ is within $${d}$ ${unit(d, O.u)} of the population mean. Use ${given(O.z)}.`, ...say(`$${f4(v)}$`), worked: `$\\frac{\\sigma}{\\sqrt{n}}$: $${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$\n$z = \\pm\\left(${d} \\div ${O.se}\\right)$, which is $\\pm ${O.z}$\n$2 \\times ${f4(P4(O.z))} - 1 = ${f4(v)}$`, answerDiagram: bell(-O.z, O.z) };
        },
        function betweenTwo(rng) {
            const O = setCLT(rng, 'btw', [1, 1.5, 2, 2.5]); if (!O) return null; const w = rc(rng, [0.5, 1, 1.5].filter(t => t !== O.z)), y = round(O.mu - w * O.se, 3), v = round(P4(O.z) + P4(w) - 1, 4); if (Math.abs(y - O.mu + w * O.se) > 1e-9) return null;
            return { clue: `${has(O)} Find the probability that the mean of a random sample of $${O.k}$ is between $${y}$ and $${O.x}$ ${O.u}. Use ${given(w)} and ${given(O.z)}.`, ...say(`$${f4(v)}$`), worked: `$${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$, so the $z$-scores are $-${w}$ and $${O.z}$\n$P(Z < -${w})$ is $1 - ${f4(P4(w))} = ${f4(round(1 - P4(w), 4))}$\n$${f4(P4(O.z))} - ${f4(round(1 - P4(w), 4))} = ${f4(v)}$`, answerDiagram: bell(-w, O.z) };
        },
        function totalLoad(rng) {
            const [what, mu, sd, k] = rcFresh(rng, [['passengers', 78, 12, 36], ['parcels', 14, 3, 36], ['boxes of fruit', 21, 4, 64], ['suitcases', 19, 5, 100], ['bags of cement', 20, 1.2, 36], ['crates', 32, 6, 144]], 'ext12 clt load'), z = rc(rng, [1, 1.5, 2, 2.5]), r = Math.sqrt(k), se = round(sd / r, 4), x = round(mu + z * se, 4), total = round(k * x, 2), v = round(1 - P4(z), 4);
            return Math.abs(total / k - x) > 1e-9 ? null : { clue: `The masses of ${what} have a mean of $${mu}$ kg and a standard deviation of $${sd}$ kg. A lift or trolley holds $${big(total)}$ kg. Find the probability that $${k}$ ${what} chosen at random are too heavy for it. Use ${given(z)}.`.replace('A lift or trolley holds', what === 'passengers' ? 'A ferry ramp holds' : 'A truck carries up to'), ...say(`$${f4(v)}$`), worked: `Too heavy means a sample mean over $${big(total)} \\div ${k} = ${x}$ kg\n$\\frac{\\sigma}{\\sqrt{n}}$: $${sd} \\div ${r} = ${se}$, so $z = (${x} - ${mu}) \\div ${se}$, which is $${z}$\n$1 - ${f4(P4(z))} = ${f4(v)}$` };
        },
        function sizeForChance(rng) {
            const s = ri(rng, 4, 20), d = rc(rng, [1, 1.5, 2, 3]), [pc, z] = rc(rng, [[95, 1.96], [90, 1.645], [99, 2.576]]), x = (z * s / d) ** 2, k = Math.ceil(x);
            return k < 30 || k > 2000 || Math.abs(x - Math.round(x)) < 0.02 ? null : { clue: `A population has $\\sigma = ${s}$. What sample size gives a $${pc}\\%$ chance that the sample mean is within $${d}$ of $\\mu$? Use $P(-${z} < Z < ${z}) = ${pc / 100}$.`, ...tex(`n = ${big(k)}`), worked: `$${z} \\times \\frac{${s}}{\\sqrt{n}} \\le ${d}$\n$\\sqrt{n} \\ge ${z} \\times ${s} \\div ${d}$, and $${z} \\times ${s} \\div ${d} ${eq(Math.sqrt(x), round(Math.sqrt(x), 2))} ${Math.sqrt(x).toFixed(2)}$\nSquare it and round up: $n = ${big(k)}$, which is at least $30$` };
        },
        function claim(rng) {
            const O = setCLT(rng, 'claim', [2, 2.5, 3]); if (!O) return null; const v = round(1 - P4(O.z), 4), lo = round(O.mu - O.z * O.se, 3); if (Math.abs(lo - O.mu + O.z * O.se) > 1e-9) return null;
            return { clue: `A maker says: "${has(O)}" A random sample of $${O.k}$ has a mean of $${lo}$ ${O.u}. Use ${given(O.z)} to find how likely a mean this low is, and comment on the claim.`, ...say(`$${f4(v)}$, so the claim is doubtful`), worked: `$\\frac{\\sigma}{\\sqrt{n}}$: $${O.sd} \\div ${Math.sqrt(O.k)} = ${O.se}$\n$z = (${lo} - ${O.mu}) \\div ${O.se}$, which is $-${O.z}$\n$1 - ${f4(P4(O.z))} = ${f4(v)}$. A mean this low would be very unlikely if the claim were true` };
        },
    ],
};
