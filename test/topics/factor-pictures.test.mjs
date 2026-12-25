// Divisibility, primes, HCF and LCM read from a drawing (generators/exam/factorPictures.js). Every answer is worked out
// again from the drawing's own numbers and the words of the clue, with trial division only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/factorPictures.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { dist } from '../_drawings.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 900, OPS = EXAM_OPS.Indices;
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (v) => v.reduce((a, b) => a + b, 0), times = (v) => v.reduce((a, b) => a * b, 1);
const divides = (d) => (n) => n % d === 0;
const factors = (n) => range(1, n).filter(d => n % d === 0);
const prime = (n) => factors(n).length === 2;
const hcf = (...v) => factors(Math.min(...v)).filter(d => v.every(divides(d))).pop();
const lcm = (...v) => { const top = Math.max(...v); for (let m = top; ; m += top) if (v.every(d => m % d === 0)) return m; };
const plain = (s) => String(s).replace(/\\\$|\\,|\$/g, '').replace(/\\times/g, '×').replace(/\\square ?/g, '□').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '$1/$2').replace(/\^\{(\d+)\}/g, '^$1');
const nums = (s) => (String(s).match(/\d+/g) || []).map(Number);
const list = (v) => v.join(', ');
const lowest = (a, b) => { const g = hcf(a, b) || 1; return `${a / g}/${b / g}`; };

// ── What a drawing says ──────────────────────────────────────────────────────
/** The test that a circle of a Venn diagram is named after. */
const member = (label) => {
    const n = nums(label)[0];
    if (/^Divisible by/.test(label)) return divides(n);
    if (/^Factors of/.test(label)) return (x) => n % x === 0;
    return { Prime: prime, Even: (x) => x % 2 === 0, Odd: (x) => x % 2 === 1 }[label];
};
const partOf = (d, n) => { const [a, b] = d.labels.map(l => member(l)(n)); return a ? (b ? 'B' : 'A') : (b ? 'C' : 'D'); };
const spun = (d) => d.sectors.map(s => s.label);
const inTable = (d, test) => d.rows.filter(([, v]) => test(v)).map(([name]) => name);
/** A factor tree with every "?" and letter worked out from the numbers around it, listed from the top. */
function solved(tree) {
    const known = (v) => typeof v === 'number', copy = (n) => (Array.isArray(n) ? { v: n[0], kids: [copy(n[1]), copy(n[2])] } : { v: n });
    const root = copy(tree), all = [];
    const walk = (n) => { all.push(n); n.kids?.forEach(walk); };
    walk(root);
    const label = all.map(n => n.v);
    for (let pass = 0; pass < 9; pass++) for (const n of all) if (n.kids) {
        const [a, b] = n.kids;
        if (known(a.v) && known(b.v)) { if (!known(n.v)) n.v = a.v * b.v; assert.equal(n.v, a.v * b.v); } else if (known(n.v) && known(a.v)) b.v = n.v / a.v; else if (known(n.v) && known(b.v)) a.v = n.v / b.v;
    }
    assert.ok(all.every(n => Number.isInteger(n.v)), `every number in the tree can be found: ${JSON.stringify(tree)}`);
    for (const n of all) assert.equal(prime(n.v), !n.kids, 'the ends of a tree are its primes');
    return { top: root.v, ends: all.filter(n => !n.kids).map(n => n.v), found: Object.fromEntries(all.map((n, i) => [label[i], n.v]).filter(([s]) => typeof s === 'string')) };
}
/** The two sides of a rectangle from its labels, in centimetres. Each label is checked against its side. */
function sides(d) {
    const len = d.pts.map((p, i) => dist(p, d.pts[(i + 1) % d.pts.length])), said = d.sides.map(({ i, s }) => [len[i], parseFloat(s) * (/ m$/.test(s) ? 100 : 1)]);
    for (const [drawn, v] of said) assert.ok(Math.abs(drawn / said[0][0] - v / said[0][1]) < 1e-6, `drawn to scale: ${JSON.stringify(d.sides)}`);
    return said.map(([, v]) => Math.round(v));
}
/** Every number in a Venn diagram is in the part it belongs to. */
const sorted = (d, skip = []) => [['a', 'A'], ['ab', 'B'], ['b', 'C'], ['out', 'D']].every(([k, part]) => (d.in[k] || []).every(n => skip.includes(n) || partOf(d, n) === part));
const oneOf = (v, note) => { assert.equal(v.length, 1, `${note}: ${v}`); return v[0]; };

/** Each rule reads one kind of clue with its drawing and gives the answer it should have. */
const RULES = {
    divisibility: [
        [/(?:does (\d+) belong|is for (\d+)[?.])/, ([, a, b], { diagram }) => partOf(diagram, +(a || b))],
        [/^How many of the numbers on this spinner are divisible by (\d+)/, ([, d], q) => spun(q.diagram).filter(divides(d)).length],
        [/Which column shows a number that is divisible by (\d+)/, ([, d], q) => (a) => { const x = oneOf(q.diagram.points.filter(p => p.v % d === 0), 'one column').x; return a.startsWith(x) || a === x; }],
        [/perimeter of (\d+) .?m\. Is the length of each side a whole number/, ([, P], q) => { assert.equal(q.diagram.equal.length, q.diagram.pts.length); return P % q.diagram.pts.length ? 'No' : 'Yes'; }],
        [/split into (pairs|teams of (\d+)) with nobody left over/, ([, , d = 2], q) => oneOf(inTable(q.diagram, divides(d)), 'one club')],
        [/split into teams of (\d+), and also into teams of (\d+)/, ([, a, b], q) => oneOf(inTable(q.diagram, n => n % a === 0 && n % b === 0), 'one club')],
        [/^One number is in the wrong part/, (m, { diagram: d }) => oneOf(Object.values(d.in).flat().filter(n => sorted(d, [n])), 'one wrong number')],
        [/probability that it lands on a number that is divisible by (\d+)/, ([, d], q) => lowest(spun(q.diagram).filter(divides(d)).length, 8)],
        [/Is the total divisible by (\d+)/, ([, d], q) => (sum(q.diagram.points.map(p => p.v)) % d ? 'No' : 'Yes')],
        [/angle of each section a whole number of degrees/, (m, q) => (360 % q.diagram.sectors.length ? 'No' : 'Yes')],
        [/perimeter of this .+ is (\d)□(\d) cm, and each side is a whole number/, ([, a, b], q) => list(range(0, 9).filter(x => Number(a + x + b) % q.diagram.pts.length === 0))],
        [/numbers in this diagram are between (\d+) and (\d+)/, ([, lo, hi], { diagram: d }) => { const known = Object.values(d.in).flat().filter(n => n !== '?'); assert.ok(known.every(n => n > lo && n < hi) && sorted(d, ['?']) && d.in.ab[0] === '?'); return oneOf(range(+lo + 1, hi - 1).filter(n => partOf(d, n) === 'B' && !known.includes(n)), 'one number'); }],
        [/area of this rectangle is (\d)□(\d) cm\^2/, ([, a, b], q) => { const w = Math.min(...q.diagram.sides.map(({ s }) => parseFloat(s)).filter(Boolean)), x = oneOf(range(0, 9).filter(k => Number(a + k + b) % w === 0), 'one digit'); return `${x}, ${Number(a + x + b) / w} cm`; }],
        [/scores on (\d+) tests\. The mean is a whole number, and the missing score is between (\d+) and (\d+)/, ([, k, lo, hi], q) => { const row = q.diagram.rows[0].slice(1); assert.equal(row.length, +k); return list(range(+lo + 1, hi - 1).filter(x => (sum(row.filter(n => n !== '?')) + x) % k === 0)); }],
        [/is spun (\d+) times\. About how many times should it land on a number that is divisible by (\d+)/, ([, N, d], q) => spun(q.diagram).filter(divides(d)).length * N / 8],
        [/volume of this box is (\d)□(\d) cm\^3/, ([, a, b], q) => { const { l, w } = q.diagram.dims, x = oneOf(range(0, 9).filter(k => Number(a + k + b) % (l * w) === 0), 'one digit'); assert.equal(q.diagram.find, 'h'); return `${x}, ${Number(a + x + b) / l / w} cm`; }],
    ],
    primes: [
        [/number at the top of this factor tree, and write it/, (m, q) => { const T = solved(q.diagram.trees[0]); return (a) => sameProduct(a, T.top); }],
        [/number (?:belongs )?at the top of this factor tree/, (m, q) => solved(q.diagram.trees[0]).top],
        [/missing (?:number in|from) this factor tree/, (m, q) => solved(q.diagram.trees[0]).found['?']],
        [/numbers A and B in|What are A and B|numbers A, B and C/, (m, q) => list(Object.entries(solved(q.diagram.trees[0]).found).sort().map(([k, v]) => `${k} = ${v}`))],
        [/rectangles? that can be made with (\d+) squares/, ([, n], { diagram: d }) => {
            for (const g of d.groups) { const xs = g.cells.map(c => c[0]), ys = g.cells.map(c => c[1]), w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1; assert.equal(w * h, +n); assert.equal(g.cells.length, +n); }
            assert.equal(d.groups.length, factors(+n).filter(x => x * x <= n).length, 'every rectangle is drawn');
            return list(factors(+n));
        }],
        [/How many of the numbers on this spinner are prime|^Count the prime numbers/, (m, q) => spun(q.diagram).filter(prime).length],
        [/Which column shows a prime number/, (m, q) => (a) => a.startsWith(oneOf(q.diagram.points.filter(p => prime(p.v)), 'one column').x)],
        [/^In which part of the diagram does (\d+) belong/, ([, n], q) => partOf(q.diagram, +n)],
        [/whole numbers from 1 to (\d+) are sorted .+ part ([ABC])/, ([, n, k], q) => list(range(1, +n).filter(x => partOf(q.diagram, x) === k))],
        [/factor tree to write (\d+) as a product|Write (\d+) as a product of primes/, ([, a, b], q) => { const T = solved(q.diagram.trees[0]); assert.equal(T.top, +(a || b)); return (s) => sameProduct(s, T.top); }],
        [/probability that it lands on a prime number/, (m, q) => lowest(spun(q.diagram).filter(prime).length, 8)],
        [/area of this rectangle is (\d+) cm\^2\. Both sides/, ([, A]) => { const [a, b] = oneOf(factors(+A).filter(x => x > 1 && x * x < A).map(x => [x, A / x]), 'one pair of sides'); return `${a} cm and ${b} cm`; }],
        [/area of this rectangle is (\d+) cm\^2, and its sides are whole numbers/, ([, A]) => { const a = oneOf(factors(+A).filter(x => x > 1 && x * x < A), 'one pair of sides'); return 2 * (a + A / a); }],
        [/find how many factors (\d+) has/, ([, n], q) => { assert.equal(solved(q.diagram.trees[0]).top, +n); return factors(+n).length; }],
        [/smallest whole number that (\d+) can be multiplied by to give a square/, ([, n], q) => { assert.equal(solved(q.diagram.trees[0]).top, +n); return range(1, 400).find(k => Number.isInteger(Math.sqrt(n * k))); }],
        [/square has an area of (\d+) cm\^2/, ([, n], q) => { assert.equal(solved(q.diagram.trees[0]).top, +n); return 4 * Math.sqrt(n); }],
        [/volume of this box is (\d+) cm\^3/, ([, V]) => { const all = factors(+V).filter(x => x > 1).flatMap(a => factors(V / a).filter(b => b > a).map(b => [a, b, V / a / b])).filter(([, b, c]) => c > b); return sum(oneOf(all, 'one box')); }],
        [/is spun (\d+) times\. About how many times should it land on a prime number/, ([, N], q) => spun(q.diagram).filter(prime).length * N / 8],
    ],
    'hcf-lcm': [
        [/shows the factors of (\d+) and (\d+)\. Which factor is missing/, ([, a, b], { diagram: d }) => { const shown = Object.values(d.in).flat(); assert.ok(sorted(d, ['?'])); return oneOf([...new Set([...factors(+a), ...factors(+b)])].filter(n => !shown.includes(n)), 'one missing factor'); }],
        [/^The diagram shows the factors of|^Use the diagram to find the HCF/, (m, { diagram: d }) => { assert.ok(sorted(d)); return hcf(...d.labels.map(l => nums(l)[0])); }],
        [/^Blocks (\d+) cm long and blocks (\d+)|^Two rows of blocks start together/, (m, { diagram: d }) => { const [x, y] = d.rows; assert.equal(x.each * x.n, y.each * y.n); assert.equal(x.each * x.n, lcm(x.each, y.each), 'the rows stop the first time that they line up'); if (m[1]) assert.deepEqual([x.each, y.each], [+m[1], +m[2]]); return x.each * x.n; }],
        [/table shows multiples|^Use the table to find the LCM/, (m, { diagram: d }) => { const [x, y] = d.rows.map(r => r.slice(1)); d.rows.forEach(([n, ...v]) => assert.deepEqual(v, v.map((_, i) => n * (i + 1)))); return x.find(n => y.includes(n)); }],
        [/prime factors of (\d+) and (\d+)\. Use it to find their (HCF|LCM)|^Use the diagram to find the (highest|lowest) common (?:factor|multiple) of (\d+) and (\d+)/, (m, { diagram: { in: p } }) => {
            const [a, b, what] = m[1] ? [m[1], m[2], m[3]] : [m[5], m[6], m[4]];
            assert.deepEqual([times([...p.a, ...p.ab]), times([...p.ab, ...p.b])], [+a, +b]);
            return /HCF|highest/.test(what) ? hcf(+a, +b) : lcm(+a, +b);
        }],
        [/prime factors of two numbers, M and N/, (m, { diagram: { in: p } }) => { const M = times([...p.a, ...p.ab]), N = times([...p.ab, ...p.b]); assert.equal(times(p.ab), hcf(M, N)); return `M = ${M}, N = ${N}`; }],
        [/factor trees to find the (lowest|highest) common \w+ of (\d+) and (\d+)/, ([, what, a, b], q) => { assert.deepEqual(q.diagram.trees.map(t => solved(t).top), [+a, +b]); return (what === 'lowest' ? lcm : hcf)(+a, +b); }],
        [/prime factors of two numbers\. Their (HCF|LCM) is (\d+)/, ([, what, v], { diagram: { in: p } }) => {
            const inside = what === 'HCF' ? p.ab : [...p.a, ...p.ab, ...p.b], x = v / times(inside.filter(n => n !== '?')), fill = (k) => p[k].map(n => (n === '?' ? x : n));
            assert.ok(prime(x) && inside.includes('?'));
            const M = times([...fill('a'), ...fill('ab')]), N = times([...fill('ab'), ...fill('b')]);
            assert.equal((what === 'HCF' ? hcf : lcm)(M, N), +v);
            return `${x}, ${M} and ${N}`;
        }],
        [/How many squares are there/, (m, q) => { const [a, b] = sides(q.diagram), H = hcf(a, b); return a / H * b / H; }],
        [/How many tiles are used/, (m, q) => { const [a, b] = sides(q.diagram), L = lcm(a, b); return L / a * L / b; }],
        [/How many cubes are there/, (m, q) => { const v = Object.values(q.diagram.dims); return times(v) / hcf(...v) ** 3; }],
        [/How many posts are there/, (m, q) => { const v = q.diagram.sides.map(({ s }) => parseFloat(s)); assert.equal(v.length, q.diagram.pts.length); return sum(v) / hcf(...v); }],
        [/Each tile costs (\d+)/, ([, p], q) => { const [a, b] = sides(q.diagram), H = hcf(a, b); return a / H * b / H * p; }],
        [/until they are ([\d.]+) m long\. How many times do the ends line up/, ([, L], { diagram: d }) => Math.round(L * 100) / lcm(...d.rows.map(r => r.each))],
        [/largest (?:possible )?squares|longest the side of a tile/, (m, q) => hcf(...sides(q.diagram))],
        [/smallest (?:possible )?square/, (m, q) => lcm(...sides(q.diagram))],
    ],
};
const sameProduct = (s, n) => { const v = s.split('×').map(p => p.split('^').map(Number)); return times(v.map(([b, e = 1]) => b ** e)) === n && v.every(([b], i) => prime(b) && (!i || v[i - 1][0] < b)); };

for (const [op, rules] of Object.entries(RULES)) test(`${op}: every answer follows from the drawing`, () => {
    const used = new Set();
    for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = OPS[op].fn(mulberry32(s * 7919), diff, { stage: 'Stage 4' });
        assert.ok(q?.diagram, `${op} ${diff} is empty for seed ${s}`);
        const T = plain(q.clue), note = `${diff}: ${T} → ${q.answer}`, i = rules.findIndex(([re]) => re.test(T));
        assert.ok(i >= 0, `no rule reads "${T}"`);
        used.add(i);
        const [re, solve] = rules[i], want = solve(T.match(re), q);
        if (typeof want === 'function') assert.ok(want(q.answer), note); else assert.equal(q.answer, String(want), note);
        for (const n of nums(q.answer.replace(/\^/g, ' '))) assert.ok(nums(plain(q.answerDisplay).replace(/\^/g, ' ')).includes(n), `${note}: ${n} is not in ${q.answerDisplay}`);
    }
    assert.equal(used.size, rules.length, `rules that read nothing: ${rules.filter((r, i) => !used.has(i)).map(([re]) => re)}`);
});

test('a question that asks for a length has its unit, and one that asks how many does not', () => {
    for (const op of Object.keys(OPS)) for (const diff of LEVELS) for (let s = 1; s <= 300; s++) {
        const q = OPS[op].fn(mulberry32(s * 104729), diff, {}), T = plain(q.clue);
        if (/side length|How long|Find its perimeter|find its perimeter|the side of a tile/.test(T)) assert.match(q.answerDisplay, / cm$/, T);
        if (/^How many|How many \w+ (?:are|do)/.test(T)) assert.match(q.answerDisplay, /^\$[\d\\,]+\$$/, T);
    }
});

test('the drawings of factors stay clear and inside their frame', () => {
    const texts = (d) => buildPrims(d).items.filter(p => p.t === 'text' || p.type === 'text');
    const venn = { type: 'number-venn', labels: ['Prime factors of 120', 'Prime factors of 180'], in: { a: [2], ab: [2, 2, 3, 5], b: [3] } };
    const tree = { type: 'factor-tree', trees: [[72, [8, 2, [4, 2, 2]], [9, 3, 3]]] };
    const rows = { type: 'block-rows', rows: [{ each: 8, n: 3, s: '8 cm' }, { each: 12, n: 2, s: '12 cm' }], total: '? cm' };
    for (const [d, n] of [[venn, 8], [tree, 9], [rows, 6]]) {
        const { w, h } = buildPrims(d), all = texts(d);
        assert.ok(all.length >= n, `${d.type}: ${all.length} labels`);
        for (const { x, y } of all) assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, `${d.type}: a label is outside the drawing`);
    }
});
