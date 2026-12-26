// The written questions on powers, square and cube roots, and the zero index (generators/topics/algebra/powers.js). Every
// answer is worked out again from the words of the clue. A clue that no rule here can read fails, so a new wording needs
// its own check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { TOPICS } from '../../generators/topics/index.js';
import { plain, solutions, spans, valueOf } from '../_indexMaths.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 1200, OPS = TOPICS.Indices.ops;
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const last = (v) => v[v.length - 1];
const list = (v) => v.join(', ');
const only = (v, why) => { assert.equal(v.length, 1, why); return v[0]; };
const nums = (s) => (s.match(/\d+/g) || []).map(Number);
const picks = (q) => q.clue.split('\n').filter(l => /^\([A-D]\) /.test(l)).map(l => l.replace(/^\([A-D]\) |\$/g, ''));
const inOrder = (q) => { const t = spans(q.clue), s = [...t].sort((a, b) => valueOf(a) - valueOf(b)); assert.notDeepEqual(s, t, `already in order: ${q.clue}`); assert.equal(new Set(t.map(x => valueOf(x))).size, t.length, q.clue); return s.map(plain).join(', '); };
const names = { square: 2, squared: 2, cube: 3, cubed: 3 };
const rootOf = (N, n) => only(range(1, 1000).filter(r => r ** n === N), `${N} has a whole root`);
const largest = (q) => { const t = spans(q.clue), v = t.map(x => valueOf(x)), m = Math.max(...v); assert.equal(v.filter(x => x === m).length, 1, q.clue); return t[v.indexOf(m)]; };
const power = (b, e) => `${b}^${e}`;

/** Rules that several skills use: work out one expression, solve for n, put values in order. */
const COMMON = [
    [/^(?:Find the value of n if|What value of n makes) /, (_, q) => only(solutions(spans(q.clue).find(s => s.includes('=')), 'n', 1800), q.clue)],
    [/in order(?:,| from smallest)/, (_, q) => inOrder(q)],
    [/^(?:Evaluate|What is|What is the value of|Work out|Find the value of) (?:\\d?frac|\\sqrt|[^a-z"])*[.?](?: Show each step\.)?$/, (_, q) => valueOf(only(spans(q.clue), q.clue))],
];
/** Each rule reads one kind of clue and gives the answer it should have. */
const RULES = {
    'indices-evaluate': [
        ...COMMON,
        [/^(?:Write|Use an index to write) (\d+(?: × \d+)+) in (?:index form|a shorter way)/, ([, s]) => power(only([...new Set(nums(s))]), nums(s).length)],
        [/^Write (\d+)\^(\d+) as a product without an index/, ([, b, e]) => Array(Number(e)).fill(b).join(' × ')],
        [/^Which number is the base and which is the index in (\d+)\^(\d+)/, ([, b, e]) => `base ${b}, index ${e}`],
        [/^What is (\d+) (squared|cubed)/, ([, b, w]) => b ** names[w]],
        [/^What is the (square|cube) of (\d+)/, ([, w, b]) => b ** names[w]],
        [/^Write (\d+)\^(\d+) as an ordinary number/, ([, b, e]) => b ** e],
        [/^Write (\d+) as a power of (\d+)/, ([, v, b]) => power(b, only(range(1, 20).filter(e => b ** e === Number(v))))],
        [/^Which power of (\d+) is equal to (\d+)/, ([, b, v]) => power(b, only(range(1, 20).filter(e => b ** e === Number(v))))],
        [/^Write "(\d+) to the power of (\d+)" in index form, then find its value/, ([, b, e]) => b ** e],
        [/^Which is larger, /, (_, q) => plain(largest(q))],
        [/box to make □\^(\d+) = (\d+) true/, ([, e, v]) => only(range(0, 100).filter(b => b ** e === Number(v)))],
        [/^A cell splits into 2 cells every hour\. How many cells are there (\d+) hours after there was one cell/, ([, n]) => 2 ** n],
        [/folded in half again and again\. How many layers are there after (\d+) folds/, ([, n]) => 2 ** n],
        [/sent to 3 people.* to 3 new people\. How many people get it on day (\d+)/, ([, n]) => 3 ** n],
        [/cut into 4 equal squares, and so on\. How many squares are there after (\d+) rounds/, ([, n]) => 4 ** n],
        [/^A plant has 5 branches\..* 5 stems, .* 5 twigs .* 5 leaves/, () => 5 ** 4],
        [/uses the digits 0 to 9.* How many codes have (\d+) digits/, ([, n]) => 10 ** n],
        [/end in the digits (.+?), \\dots What is the last digit of (\d+)\^(\d+)/, ([, seen, b, n]) => {
            const ends = range(1, 60).reduce((v) => [...v, (last(v) * b) % 10], [1]).slice(1);
            assert.deepEqual(nums(seen), ends.slice(0, 6));
            return ends[n - 1];
        }],
        [/says that (\d+)\^(\d+) = (\d+)\. What mistake/, ([, b, e, w]) => { assert.equal(b * e, Number(w)); assert.notEqual(b ** e, Number(w)); return b ** e; }],
        [/chain letter, one person writes to (\d+) people.* in the first (\d+) rounds/, ([, b, n]) => range(1, +n).reduce((t, i) => t + b ** i, 0)],
        [/^What is the smallest power of (\d+) that is greater than (\d+)/, ([, b, top]) => range(1, 20).map(e => b ** e).find(v => v > top)],
    ],
    roots: [
        ...COMMON,
        [/^What is the (square|cube) root of (\d+)/, ([, w, N]) => rootOf(+N, names[w])],
        [/^Which number, cubed, gives (\d+)/, ([, N]) => rootOf(+N, 3)],
        [/^Which positive number, multiplied by itself, gives (\d+)/, ([, N]) => rootOf(+N, 2)],
        [/^(\d+\^\d) = (\d+)\. What is [√∛]\d+\?/, ([, , v], q) => { const [, r] = spans(q.clue), [p] = spans(q.clue); assert.equal(valueOf(p.split('=')[0]), +v); return valueOf(r); }],
        [/^Which one of the numbers (.+) is a (square|cube) number/, ([, v, w]) => only(nums(v).filter(N => range(1, 30).some(r => r ** names[w] === N)))],
        [/^List the square numbers between (\d+) and (\d+)/, ([, a, b]) => list(range(+a + 1, b - 1).filter(N => Number.isInteger(Math.sqrt(N))))],
        [/^A square has an area of (\d+) \w+²\. How long is each side/, ([, A]) => rootOf(+A, 2)],
        [/^A cube has a volume of (\d+) \w+³\. How long is each edge/, ([, V]) => rootOf(+V, 3)],
        [/two consecutive whole numbers is/, (_, q) => { const r = valueOf(spans(q.clue)[0]); assert.ok(!Number.isInteger(r)); return `${Math.floor(r)} and ${Math.ceil(r)}`; }],
        [/^(?:Which whole number is closest to|Estimate) .*(?:\?|to the nearest whole number\.)$/, (_, q) => Math.round(valueOf(spans(q.clue)[0]))],
        [/^(?:Find .* without multiplying first|Use .* and .* to find )/, (_, q) => valueOf(last(spans(q.clue)))],
        [/^Which is larger, /, (_, q) => { const t = largest(q); return plain(t); }],
        [/^A square \w+ has an area of (\d+) \w+²\. What is its perimeter/, ([, A]) => 4 * rootOf(+A, 2)],
        [/^(\d+) = (.+)\. Use this to find /, ([, N], q) => { const [eq, r] = spans(q.clue), [l, p] = eq.split('='); assert.equal(valueOf(l), valueOf(p)); assert.equal(valueOf(l), +N); return valueOf(r); }],
        [/correct to one decimal place/, (_, q) => { const [a, b, r] = spans(q.clue); for (const s of [a, b]) { const [l, v] = s.split('='); assert.ok(Math.abs(valueOf(l) - valueOf(v)) < 1e-9, s); } return Number(valueOf(r).toFixed(1)); }],
        [/^(How many whole numbers are|List every whole number) between /, ([, how], q) => { const [a, b] = spans(q.clue).map(s => valueOf(s)), all = range(1, 40).filter(n => n > a && n < b); return how[0] === 'H' ? all.length : list(all); }],
        [/says that .* is equal to .*Is this correct/, (_, q) => { const [a, b] = spans(q.clue).map(s => valueOf(s)); return Math.abs(a - b) < 1e-9 ? 'Yes' : 'No'; }],
        [/^Each face of a cube has an area of (\d+) cm²\. What is the volume/, ([, A]) => rootOf(+A, 2) ** 3],
        [/^A square garden has an area of (\d+) m²\. Fencing costs \$(\d+) a metre/, ([, A, c]) => 4 * rootOf(+A, 2) * c],
    ],
    'indices-zero': [
        ...COMMON,
        [/^Simplify .* where [a-z]( and [a-z] are| is) not zero|^Simplify \\dfrac/, (_, q) => {
            const [t] = spans(q.clue), at = (v) => valueOf(t, Object.fromEntries('abmnpqxy'.split('').map((c, i) => [c, v + i])));
            assert.equal(at(2), at(5), q.clue);
            return at(2);
        }],
        [/^(\d+)\^3 = (\d+), \1\^2 = (\d+) and \1\^1 = \1\. Follow the pattern to find \1\^0/, ([, b, c, s]) => { assert.equal(b ** 3, +c); assert.equal(b ** 2, +s); return 1; }],
        [/^The numbers (.+) are (.+)\. What comes next, and which power/, (_, q) => { const [v, p] = spans(q.clue).map(s => s.split(', ').map(x => valueOf(x))); assert.deepEqual(v, p); return 1; }],
        [/^(?:Write|Simplify) .* (?:as a power of \d+, )?then find its value/, (_, q) => valueOf(spans(q.clue)[0])],
        [/^(?:Which of these is equal to|Which one has a value of) 1\?/, (_, q) => 'ABCD'[only(picks(q).map((s, i) => i).filter(i => valueOf(picks(q)[i]) === 1), q.clue)]],
        [/^What is the value of .*\?\s*\(A\)/s, (_, q) => { const v = valueOf(spans(q.clue)[0]); return 'ABCD'[only(range(0, 3).filter(i => valueOf(picks(q)[i]) === v), q.clue)]; }],
        [/^(?:What is the difference between|How much larger is) /, (_, q) => { const [a, b] = spans(q.clue).map(s => valueOf(s)); return a - b; }],
        [/^Which has the largest value/, (_, q) => largest(q)],
        [/thinks that (\d+)\^0 = 0\. Use (\d+)\^(\d+) ÷ \2\^\3 to explain/, ([, b, c]) => { assert.equal(b, c); return 1; }],
        [/writes (\d+) × (\d+)\^0 = (\d+)\^0 = 1\. What is the mistake/, ([, a, b, c]) => { assert.equal(a * b, +c); return +a; }],
        [/as an improper fraction/, (_, q) => { const [, b, k] = /\^0 \+ (\d+)\^-(\d+)/.exec(plain(q.clue)); return `${b ** k + 1}/${b ** k}`; }],
    ],
};

function each(op, stage, diff, check) {
    for (let s = 1; s <= SEEDS; s++) {
        const q = OPS[op](mulberry32(s * 6151), diff, { stage });
        assert.ok(q, `${op} ${diff} seed ${s} is empty`);
        check(q, s);
    }
}

for (const op of Object.keys(RULES)) for (const stage of op === 'indices-zero' ? ['Stage 4', 'Stage 5'] : ['Stage 4']) {
    test(`${op}, ${stage}: every answer matches the words of the clue`, () => {
        for (const diff of LEVELS) each(op, stage, diff, (q) => {
            const clue = plain(q.clue), hit = RULES[op].map(([re, f]) => [re.exec(clue), f]).find(([m]) => m);
            assert.ok(hit, `no rule reads: ${q.clue}`);
            const right = String(hit[1](hit[0], q));
            assert.equal(q.answer, right, `${diff}: ${q.clue}`);
            if (!/^[A-D]$/.test(q.answer)) assert.ok(plain(q.answerDisplay).replace(/ /g, '').includes(plain(right).replace(/ /g, '')), `${q.answerDisplay} shows ${right}`);
        });
    });
    test(`${op}, ${stage}: the working is true and ends at the answer`, () => {
        for (const diff of LEVELS) each(op, stage, diff, (q) => {
            for (const span of spans(q.worked)) {
                const sides = span.split('=').map(t => t.trim());
                if (sides.length < 2 || /[a-z]|\\approx/.test(span.replace(/\\[a-z]+/g, ''))) continue;
                const v = sides.map(t => valueOf(t));
                assert.ok(v.every(x => Math.abs(x - v[0]) < 1e-9), `${q.clue}\n${q.worked}`);
            }
            if (/^-?\d+$/.test(q.answer)) assert.ok(new RegExp(`(^|\\D)${q.answer}(\\D|$)`).test(plain(q.worked).replace(/ /g, ' ')), `${q.worked} states ${q.answer}`);
        });
    });
}

test('Stage 4 uses only numbers with positive and zero indices', () => {
    for (const op of Object.keys(RULES)) for (const diff of LEVELS) each(op, 'Stage 4', diff, (q) => {
        const maths = spans(`${q.clue} ${q.answerDisplay} ${q.worked}`).join(' ').replace(/\\[a-z]+/g, '');
        assert.ok(!/\^\{-/.test(maths), `a negative index: ${q.clue}`);
        assert.ok(!/[a-mo-z]/.test(maths), `a pronumeral other than an unknown index: ${q.clue}`);
    });
});

test('a yes or no question can not be guessed', () => {
    const v = { Yes: 0, No: 0 };
    each('roots', 'Stage 4', 'Hard', (q) => { if (q.answer in v) v[q.answer]++; });
    assert.ok(v.Yes / (v.Yes + v.No) > 0.35 && v.Yes / (v.Yes + v.No) < 0.65, JSON.stringify(v));
});
