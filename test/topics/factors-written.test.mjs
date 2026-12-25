// The written questions on divisibility tests, primes, and HCF and LCM (generators/topics/algebra/factors.js). Every
// answer is worked out again from the words of the clue, with trial division only. A clue that no rule here can read
// fails, so a new wording needs its own check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { ladder, why } from '../../generators/shared/factors.js';
import { TOPICS } from '../../generators/topics/index.js';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 1200, OPS = TOPICS.Indices.ops;
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const divides = (d) => (n) => n % d === 0;
const factors = (n) => range(1, n).filter(d => n % d === 0);
const prime = (n) => factors(n).length === 2;
const primesIn = (n) => factors(n).filter(prime);
const hcf = (...v) => factors(Math.min(...v)).filter(d => v.every(divides(d))).pop();
const lcm = (...v) => { const top = Math.max(...v); for (let m = top; ; m += top) if (v.every(d => m % d === 0)) return m; };
/** A clue with its maths written plainly: $2^{3} \times 5$ becomes 2^3 × 5. */
const plain = (s) => String(s).replace(/\{\{\w+:([^}]*)\}\}/g, '$1').replace(/\\\$|\\,|\$/g, '').replace(/\\times/g, '×').replace(/\\square ?/g, '□').replace(/\\sqrt\{(\d+)\}/g, '√$1').replace(/\^\{(\d+|□)\}/g, '^$1');
/** The factors in "2^3 × 5", as [base, index] pairs. */
const parts = (s) => s.split('×').map(p => p.trim().split('^').map(Number)).map(([b, e = 1]) => [b, e]);
const worth = (s) => parts(s).reduce((t, [b, e]) => t * b ** e, 1);
const nums = (s) => (s.match(/\d+/g) || []).map(Number);
const list = (v) => v.join(', ');
const mins = (h, m, half) => (Number(h) % 12 + (half === 'pm' ? 12 : 0)) * 60 + Number(m);
const PROD = String.raw`(\d+(?:\^\d+)?(?: × \d+(?:\^\d+)?)*)`;
const isIndexForm = (s, n) => worth(s) === n && parts(s).every(([b]) => prime(b)) && parts(s).every(([b], i, v) => !i || v[i - 1][0] < b);
const UNIT = /^\d+ (?:cm|seconds|minutes?|days)$/;
const picks = (q) => plain(q.clue).split('\n').filter(l => /^\([A-D]\) /.test(l)).map(l => l.slice(4));

/** Each rule reads one kind of clue and gives the answer it should have (a string or a number), or a test of the answer. */
const RULES = {
    divisibility: [
        [/^Can (\d+) \w+ all be put into pairs/, ([, n]) => (n % 2 ? 'No' : 'Yes')],
        [/^\D*(\d+)\D+(\d+)\D*Are any left over\?/, ([, n, d]) => (n % d ? 'Yes' : 'No')],
        [/divisible by both (\d+) and (\d+) must be divisible by (\d+)/, ([, a, b, c]) => (lcm(+a, +b) % c ? 'No' : 'Yes')],
        [/^(?:Add the digits of|Find the sum of the digits of) (\d+)/, ([, n]) => { const s = [...n].reduce((t, c) => t + Number(c), 0); return `${s}, ${n % 3 ? 'no' : 'yes'}`; }],
        [/^(?:Which one of|One of|Only one of) the numbers (.+?) is (?:divisible by|a multiple of) (\d+)/, ([, v, d]) => list(nums(v).filter(divides(d)))],
        [/^How many of the numbers (.+?) are divisible by (\d+)/, ([, v, d]) => nums(v).filter(divides(d)).length],
        [/^Which of the numbers (.+?) divide exactly into (\d+)/, ([, v, n]) => list(nums(v).filter(d => n % d === 0))],
        [/^Test (\d+) for divisibility by (.+?)\. /, ([, n, v]) => list(nums(v).filter(d => n % d === 0))],
        [/first number after (\d+) that is divisible by (\d+)/, ([, n, d]) => range(+n + 1, +n + 20).find(divides(d))],
        [/last number before (\d+) that is divisible by (\d+)/, ([, n, d]) => range(+n - 20, +n - 1).reverse().find(divides(d))],
        [/smallest number that can be added to (\d+) to make a multiple of (\d+)/, ([, n, d]) => range(1, 20).find(k => (+n + k) % d === 0)],
        [/smallest number that can be taken from (\d+) to leave a multiple of (\d+)/, ([, n, d]) => range(1, 20).find(k => (n - k) % d === 0)],
        [/largest number less than (\d+) that is divisible by (?:both )?(\d+)(?: and (\d+))?/, ([, n, a, b = 1]) => range(1, n - 1).reverse().find(x => x % a === 0 && x % b === 0)],
        [/smallest number greater than (\d+) that is divisible by (?:both )?(\d+)(?: and (\d+))?/, ([, n, a, b = 1]) => range(+n + 1, +n + 200).find(x => x % a === 0 && x % b === 0)],
        [/^Which number is divisible by (\d+) but not by (\d+)\?/, ([, a, b], q) => { const good = picks(q).map((s, i) => [Number(s), 'ABCD'[i]]).filter(([n]) => n % a === 0 && n % b); assert.equal(good.length, 1, q.clue); return good[0][1]; }],
        [/^(\d+) .+ cost (\d)□(\d) altogether/, ([, k, a, b]) => { const good = range(0, 9).filter(x => Number(a + x + b) % k === 0); assert.equal(good.length, 1); return `${good[0]}, $${Number(a + good[0] + b) / k}`; }],
        [/(\d+□\d*).*(?:divisible by|a multiple of|multiple of) (?:both )?(\d+)(?: and (\d+))?/, ([, n, a, b = 1]) => list(range(0, 9).filter(x => { const v = Number(n.replace('□', x)); return v % a === 0 && v % b === 0; }))],
        [/^Use each of the digits (.+) once to make the (largest|smallest) number that is divisible by (\d+)/, ([, v, end, d]) => {
            const [x, y, z] = nums(v), all = [[x, y, z], [x, z, y], [y, x, z], [y, z, x], [z, x, y], [z, y, x]].map(k => Number(k.join(''))).filter(divides(d));
            return end === 'largest' ? Math.max(...all) : Math.min(...all);
        }],
        [/^A number between (\d+) and (\d+) is divisible by (\d+) and by (\d+), but not by (\d+)/, ([, lo, hi, a, b, c]) => list(range(+lo + 1, hi - 1).filter(n => n % a === 0 && n % b === 0 && n % c))],
        [/^(?:Is|Without dividing, is|Without dividing, decide whether|Use a divisibility test: is|Use a divisibility test to decide whether|Can) (\d+)\D+(\d+)\D*$/, ([, n, d]) => (n % d ? 'No' : 'Yes')],
    ],
    primes: [
        [/^Is (\d+) /, ([, n]) => (prime(+n) ? 'prime' : 'composite')],
        [/one of the numbers (.+?) is (?:a )?prime/, ([, v]) => list(nums(v).filter(prime))],
        [/^(?:List all the factors|Write down every factor) of (\d+)/, ([, n]) => list(factors(+n))],
        [/smallest prime factor of (\d+)|smallest prime number that divides exactly into (\d+)/, ([, a, b]) => primesIn(+(a || b))[0]],
        [/first prime number after (\d+)/, ([, n]) => range(+n + 1, +n + 30).find(prime)],
        [/largest prime number less than (\d+)/, ([, n]) => range(2, n - 1).filter(prime).pop()],
        [/^List the prime numbers between (\d+) and (\d+)/, ([, a, b]) => list(range(+a + 1, b - 1).filter(prime))],
        [/^Which of these shows (\d+) as a product/, ([, n], q) => { const good = picks(q).map((s, i) => [s, 'ABCD'[i]]).filter(([s]) => worth(s) === +n && parts(s).every(([b]) => prime(b))); assert.equal(good.length, 1, q.clue); return good[0][1]; }],
        [new RegExp(`missing index in (\\d+) = (\\d+)\\^□ × ${PROD}|box in (\\d+) = (\\d+)\\^□ × ${PROD}`), ([, a, b, c, d, e, f]) => { const [n, p, rest] = a ? [a, b, c] : [d, e, f]; return range(1, 12).find(k => p ** k * worth(rest) === +n); }],
        [new RegExp(`missing prime number: (\\d+) = ${PROD} × □`), ([, n, rest]) => { const p = n / worth(rest); assert.ok(prime(p)); return p; }],
        [new RegExp(`^(\\d+) = ${PROD}\\. Use this to find √(\\d+)`), ([, n, s, m]) => { assert.equal(n, m); assert.equal(worth(s), +n); return Math.sqrt(n); }],
        [new RegExp(`^(\\d+) = ${PROD}\\. Use this to write (\\d+) as`), ([, n, s, m]) => { assert.equal(worth(s), +n); return (a) => isIndexForm(a, +m); }],
        [new RegExp(`^N = ${PROD}\\. Without working out N, decide whether (\\d+) is a factor`), ([, s, d]) => (worth(s) % d ? 'No' : 'Yes')],
        [new RegExp(`writes (\\d+) = ${PROD} as a product of prime factors\\. What is the mistake`), ([, n, s], q) => { assert.equal(worth(s), +n); const bad = parts(s).filter(([b]) => !prime(b)); assert.equal(bad.length, 1); assert.ok(q.answerDisplay.startsWith(`$${bad[0][0]}$ is not prime`)); return (a) => isIndexForm(a, +n); }],
        [new RegExp(`has the prime factor(?:s|isation) ${PROD}\\?|(?:product of its prime factors:|in index form as) ${PROD}\\. What is the number`), ([, a, b]) => worth(a || b)],
        [/how many factors (\d+) has|How many factors does (\d+) have|prime factorisation of (\d+) to find its total number of factors/, (m) => factors(+(m[1] || m[2] || m[3])).length],
        [/sum of the different prime factors of (\d+)|different prime numbers that divide exactly into (\d+) add to/, ([, a, b]) => primesIn(+(a || b)).reduce((x, y) => x + y)],
        [/^List the different prime factors of (\d+)|^Which prime numbers divide exactly into (\d+)/, ([, a, b]) => list(primesIn(+(a || b)))],
        [/smallest whole number that (\d+) can be multiplied by to give a square|^(\d+) is multiplied by a whole number and the answer is a square/, ([, a, b]) => range(1, 400).find(k => Number.isInteger(Math.sqrt((a || b) * k)))],
        [/every pair of different prime numbers that add to (\d+)/, ([, n]) => range(2, Math.ceil(n / 2) - 1).filter(p => prime(p) && prime(n - p)).map(p => `${p} and ${n - p}`).join(', ')],
        [/aged from 11 to 17\. Their ages multiply to (\d+)/, ([, n]) => { const all = range(11, 17).flatMap(a => range(a, 17).flatMap(b => range(b, 17).map(c => [a, b, c]))).filter(([a, b, c]) => a * b * c === +n); assert.equal(all.length, 1); return list(all[0]); }],
        [/(?:Write|Express) (\d+) as a product|prime factorisation of (\d+)\?/, ([, a, b]) => (s) => isIndexForm(s, +(a || b))],
    ],
    'hcf-lcm': [
        [/^Find the HCF and the LCM of (\d+) and (\d+)/, ([, a, b]) => `HCF ${hcf(+a, +b)}, LCM ${lcm(+a, +b)}`],
        [/^The HCF of (\d+) and another number is (\d+), and their LCM is (\d+)|HCF of (\d+) and an LCM of (\d+)\. One of them is (\d+)/, ([, a, H, L, H2, L2, a2]) => { const [n, h, l] = [a || a2, H || H2, L || L2].map(Number), v = factors(l).filter(x => hcf(x, n) === h && lcm(x, n) === l); assert.equal(v.length, 1, `only one other number: ${v}`); return v[0]; }],
        [/^The LCM of (\d+) and a whole number n is (\d+)/, ([, a, L]) => list(factors(+L).filter(n => lcm(n, +a) === +L))],
        [/^List all the common factors of (\d+) and (\d+)|factors of both (\d+) and (\d+)/, ([, a, b, c, d]) => list(factors(+(a || c)).filter(x => (b || d) % x === 0))],
        [/first three common multiples of (\d+) and (\d+)/, ([, a, b]) => list([1, 2, 3].map(k => k * lcm(+a, +b)))],
        [/lights flash every (\d+), (\d+) and (\d+) seconds/, ([, ...v]) => { const m = lcm(...v.slice(0, 3).map(Number)) / 60; return `${m} ${m === 1 ? 'minute' : 'minutes'}`; }],
        [/ribbon, (\d+) cm and (\d+) cm long.+Each piece sells for (\d+)/, ([, a, b, p]) => (+a + +b) / hcf(+a, +b) * p],
        [/^Two lengths of \w+, (\d+) cm and (\d+) cm/, ([, a, b]) => `${hcf(+a, +b)} cm`],
        [/^One tower is built from blocks (\d+) cm high and another from blocks (\d+) cm/, ([, a, b]) => `${lcm(+a, +b)} cm`],
        [/every (\d+) minutes, and on another every (\d+) minutes\. Both leave at (\d+):(\d+) (am|pm)/, ([, a, b, h, m, half]) => (s) => { const t = s.match(/^(\d+):(\d+) (am|pm)$/); return mins(t[1], t[2], t[3]) - mins(h, m, half) === lcm(+a, +b); }],
        [/shared equally among (\d+) people, (\d+) (?:is|are) left over, and the same happens with (\d+) people/, ([, a, r, b]) => range(+r + 1, 400).find(n => n % a === +r && n % b === +r)],
        [/in packs of (\d+) and \w+ in packs of (\d+)/, ([, a, b]) => `${lcm(+a, +b) / a} and ${lcm(+a, +b) / b}`],
        [/^(\d+) (\w+) and (\d+) (\w+) are shared equally between as many/, ([, a, x, b, y]) => { const H = hcf(+a, +b); return `${a / H} ${x} and ${b / H} ${y}`; }],
        [/^(\d+) \w+ and (\d+) \w+ are shared equally between .+ greatest number/, ([, a, b]) => hcf(+a, +b)],
        [/every (\d+) (seconds|minutes|days) and (?:another|the cactus) every (\d+)|every (\d+) (minutes), and on another route every (\d+)|takes (\d+) (minutes) for a lap of a park and another takes (\d+)/, (m) => { const [a, unit, b] = m.slice(1).filter(Boolean); return `${lcm(+a, +b)} ${unit}`; }],
        [/(highest common factor|HCF|largest number that divides exactly into|lowest common multiple|LCM|smallest number that is a multiple of)/, ([, what], q, T) => { const v = [...new Set(nums(T.includes('=') ? T.split('. Find')[1] : T))]; assert.ok(v.length > 1); return (/highest|HCF|largest/.test(what) ? hcf : lcm)(...v); }],
    ],
};

for (const [op, rules] of Object.entries(RULES)) test(`${op}: every written answer follows from the words of the clue`, () => {
    const used = Object.fromEntries(LEVELS.map(d => [d, new Set()]));
    for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = OPS[op](mulberry32(s * 7919), diff, { stage: 'Stage 4' });
        assert.ok(q, `${op} ${diff} is empty for seed ${s}`);
        const T = plain(q.clue), note = `${diff}: ${T} → ${q.answer}`, i = rules.findIndex(([re]) => re.test(T));
        assert.ok(i >= 0, `no rule reads "${T}"`);
        used[diff].add(i);
        const [re, solve] = rules[i], want = solve(T.match(re), q, T);
        if (typeof want === 'function') assert.ok(want(q.answer), note); else if (UNIT.test(want)) assert.equal(plain(q.answerDisplay), want, note); else assert.equal(q.answer, String(want), note);
        // The numbers of the answer that is printed are those of the plain answer.
        if (!/^\([A-D]\)|^[A-D]$/.test(q.answer)) for (const n of nums(q.answer.replace(/\^/g, ' '))) assert.ok(nums(plain(q.answerDisplay).replace(/\^/g, ' ')).includes(n), `${note}: ${n} is not in ${q.answerDisplay}`);
    }
    const seen = (i) => LEVELS.filter(d => used[d].has(i));
    assert.deepEqual(rules.filter((r, i) => !seen(i).length).map(([re]) => re), [], 'rules that read nothing');
    // Hard asks other kinds of question than Easy, not the same ones with larger numbers.
    assert.deepEqual(rules.filter((r, i) => used.Easy.has(i) && used.Hard.has(i)).map(([re]) => re), [], 'kinds at both Easy and Hard');
    for (const d of LEVELS) assert.ok(used[d].size > 4, `${d} has ${used[d].size} kinds`);
});

test('yes and no come up about equally often, so a guess is not rewarded', () => {
    for (const [op, diff, re] of [['divisibility', 'Easy', /./], ['divisibility', 'Medium', /./], ['divisibility', 'Hard', /must be divisible by/], ['primes', 'Hard', /is a factor of/]]) {
        const all = range(1, 3000).map(s => OPS[op](mulberry32(s * 31), diff, {})).filter(q => /^(Yes|No)$/.test(q.answer) && re.test(q.clue)), yes = all.filter(q => q.answer === 'Yes').length / all.length;
        assert.ok(all.length > 100 && yes > 0.4 && yes < 0.6, `${op} ${diff}: ${yes.toFixed(2)} of ${all.length} are yes`);
    }
});

test('the reason for a divisibility test says the right thing for every number', () => {
    for (const d of [2, 3, 4, 5, 6, 9, 10]) for (let n = 1; n < 2000; n++) {
        const s = why(n, d), no = /\bnot\b|odd/.test(s);
        assert.equal(no, n % d !== 0, `${n} and ${d}: ${s}`);
        if (d === 3 || d === 9) assert.ok(s.includes(`$${[...String(n)].reduce((t, c) => t + Number(c), 0)}$`), s);
    }
});

test('the division ladder divides by primes until a prime is left', () => {
    for (let n = 4; n < 400; n++) {
        if (prime(n)) continue;
        const w = plain(ladder(n)), end = w.match(/so (\d+) = (.+)$/);
        assert.equal(Number(end[1]), n);
        assert.ok(isIndexForm(end[2], n), w);
    }
});
