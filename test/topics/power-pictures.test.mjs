// Powers, square and cube roots and the zero index read from a drawing (generators/exam/powerPictures.js). Every answer is
// worked out again from the drawing's own numbers and the words of the clue. A clue that no rule here can read fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/powerPictures.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { labelTex, plain, solutions, spans, valueOf } from '../_indexMaths.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 900, OPS = EXAM_OPS.Indices;
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (v) => v.reduce((a, b) => a + b, 0), times = (v) => v.reduce((a, b) => a * b, 1);
const only = (v, why) => { assert.equal(v.length, 1, why); return v[0]; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a), lowest = (a, b) => `${a / gcd(a, b)}/${b / gcd(a, b)}`;
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is ${b}: ${why}`);
const val = (label) => valueOf(labelTex(label));
const whole = (x) => { assert.ok(Math.abs(x - Math.round(x)) < 1e-9, `${x} is whole`); return Math.round(x); };
const rootOf = (N, n = 2) => only(range(1, 200).filter(r => r ** n === N), `${N} has a whole root`);
const isSquare = (n) => Number.isInteger(Math.sqrt(n));

// ── What a drawing says ──────────────────────────────────────────────────────
const side = (P, i) => Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1]);
const around = (P) => sum(P.map((_, i) => side(P, i)));
const area = (P) => Math.abs(sum(P.map(([x, y], i) => { const [p, q] = P[(i + 1) % P.length]; return x * q - p * y; }))) / 2;
/** The sides of a shape that have a number on them, each checked against its length. */
const sidesOf = (d) => d.sides.filter(({ s }) => !/[?ⁿ]/.test(s)).map(({ i, s }) => { near(val(s), side(d.pts, i), s); return val(s); });
/** The areas written inside the squares of a drawing. */
const areasIn = (d) => (d.lines || []).filter(({ s }) => /²$/.test(s)).map(({ a, b, s }) => { const A = Number(/^\d+/.exec(s)[0]); near((b[0] - a[0]) ** 2, A, 'the square is drawn to its area'); return A; });
const edges = (d) => ['l', 'w', 'h'].map(k => { const n = d.names[k]; if (n && n !== '?') near(val(n), d.dims[k], n); return d.dims[k]; });
const volumeGiven = (d) => { const V = Number(/V = (\d+) /.exec(d.given)[1]); near(times(edges(d)), V, d.given); return V; };
const spun = (d) => d.sectors.map(s => (typeof s.label === 'number' ? s.label : val(s.label)));
const stack = (d) => sum(d.heights.flat());
const STEPS = { square: x => x * x, cube: x => x ** 3, 'square root': Math.sqrt, 'cube root': x => Math.round(Math.cbrt(x) * 1e9) / 1e9 };
const run = (d, x) => d.steps.reduce((v, s) => (STEPS[s] ? STEPS[s](v) : s[0] === '+' ? v + Number(s.slice(2)) : v * Number(s.slice(2))), x);
const forwards = (d) => { assert.equal(d.output, '?'); return whole(run(d, val(d.input))); };
const backwards = (d) => { assert.equal(d.input, '?'); return only(range(1, 100).filter(n => run(d, n) === Number(d.output))); };
/** A table written across: its heads with the values under them, and the one that is missing. */
const across = (d) => d.head.slice(1).map((h, i) => ({ h, v: d.rows[0][i + 1] }));
const missing = (c) => c.v?.q === true;
/** What a table or a graph multiplies by each time, and its first number. */
const growth = (v) => { const b = v[1] / v[0]; assert.ok(v.every((x, i) => !i || x === v[i - 1] * b)); return { a: v[0], b }; };
const nth = (v, n) => { const { a, b } = growth(v); return a * b ** (n - 1); };
const money = (s) => Number(String(s).replace('$', ''));
const lastNumber = (s) => Number(s.match(/\d+/g).pop());
const outline = (d) => { sidesOf(d); return d.pts; };
const twoOnly = (d) => { assert.equal(d.splits.length, 1); return d; };
const wrongIn = (pairs) => only(pairs.filter(([s, v]) => val(s) !== v), 'exactly one value is wrong')[0];

/** Each rule: the words it reads, the type of drawing, and the answer that the drawing gives. */
const RULES = {
    'indices-evaluate': [
        [/number of small squares|How many small squares/, 'grid-shape', (m, d) => { assert.equal(d.cols, d.rows); assert.equal(new Set(d.cells.map(String)).size, d.cols * d.rows); return d.cells.length; }],
        [/How many small cubes make up|number of small cubes in/, 'cubes', (m, d) => stack(d)],
        [/area of this square/, 'compound', (m, d) => whole(area(outline(d)))],
        [/volume of this cube/, 'solid', (m, d) => { const e = edges(d); assert.ok(e.every(x => x === e[0])); return times(e); }],
        [/in place of the question mark|Find the missing number/, 'table', (m, d) => { across(d).forEach(c => missing(c) || assert.equal(val(c.h), c.v)); return val(only(across(d).filter(missing)).h); }],
        [/comes out/, 'machine', (m, d) => forwards(d)],
        [/(?:greater than|more than) (\d+)\?$/, 'spinner', ([, k], d) => spun(d).filter(v => v > k).length],
        [/factor tree/, 'factor-tree', (m, d) => { const ends = []; const walk = (t) => { if (!Array.isArray(t)) { ends.push(t); return t; } assert.equal(walk(t[1]) * walk(t[2]), t[0]); return t[0]; }; walk(d.trees[0]); return `${only([...new Set(ends)])}^${ends.length}`; }],
        [/ (?:(?:first with more than|first go over) (\d+))/, 'table', ([, top], d) => { const v = d.rows[0].slice(1); return range(1, 30).find(n => nth(v, n) > top); }],
        [/altogether after (\d+) weeks|total saved in the first (\d+) weeks/, 'table', ([, a, b], d) => sum(range(1, Number(a ?? b)).map(n => nth(d.rows[0].slice(1).map(money), n)))],
        [/One value in this table is wrong|Find the mistake/, 'table', (m, d) => { const s = wrongIn(across(d).map(c => [c.h, c.v])); return `${plain(`$${labelTex(s)}$`)} = ${val(s)}`; }],
        [/^The number of (?:cells|layers of paper|messages|views)/, 'table', (m, d, clue) => nth(d.rows[0].slice(1), lastNumber(clue.replace(/^.*?\. /, '')))],
        [/^The (?:number of|graph shows)/, 'data-graph', (m, d, clue) => nth(d.points.map(p => p.v), lastNumber(clue))],
        [/total area|Find its area/, 'compound', (m, d) => whole(area(outline(twoOnly(d))))],
        [/What area is left|shaded area between/, 'compound', (m, d) => { const [h] = d.holes; const labels = d.lines.map(l => { near(val(l.s), Math.hypot(l.a[0] - l.b[0], l.a[1] - l.b[1]), l.s); return l; }); assert.equal(labels.length, 2); return whole(area(outline(d)) - area(h.pts)); }],
        [/spun (\d+) times/, 'spinner', ([, n], d) => { assert.equal(new Set(d.sectors.map(s => s.label)).size, d.sectors.length); return d.sectors.length ** n; }],
        [/more than (\d+) possible lists/, 'spinner', ([, top], d) => range(1, 12).find(n => d.sectors.length ** n > top)],
        [/What is the volume of this box|Some of the edges of this box .* Find its volume/, 'solid', (m, d) => times(edges(d))],
        [/edges of (\d+) cm/, 'solid', ([, s], d) => times(edges(d).map(e => whole(e / s)))],
        [/painted .* have (no|some) paint/, 'cubes', ([, how], d) => { const n = d.heights.length, inside = (k) => k > 1 && k < n, all = range(1, n).flatMap(x => range(1, n).flatMap(y => range(1, n).map(z => [x, y, z]))); assert.equal(stack(d), n ** 3); return all.filter(c => c.every(inside) === (how === 'no')).length; }],
        [/volume of this box, in cubic centimetres, (?:as|is) a power of (\d+)/, 'solid', ([, b], d) => `${b}^${only(range(1, 20).filter(n => b ** n === times(edges(d))))}`],
    ],
    roots: [
        [/How long is each side of this square|written inside it\. Find the length of each side/, 'compound', (m, d) => rootOf(only(areasIn(d)))],
        [/How long is each edge of this cube|Find the length of each edge\./, 'solid', (m, d) => rootOf(volumeGiven(d), 3)],
        [/in the table is (?:equal to)|Use the table to find [√\d]+\.$/, 'table', (m, d, c, q) => only(across(d).filter(x => { assert.equal(x.h ** 2, x.v); return x.v === valueOf(spans(q.clue)[0]) ** 2; })).h],
        [/one decimal place/, 'table', (m, d, c, q) => { d.rows.forEach(([n, s]) => near(n * n, s, 'the table')); return Number(valueOf(spans(q.clue).find(s => s.includes('sqrt'))).toFixed(1)); }],
        [/number line/, 'number-line', (m, d, c, q) => only(d.marks.filter(k => Math.abs(k.v - valueOf(spans(q.clue)[0])) < 0.01)).s],
        [/went in/, 'machine', (m, d) => backwards(d)],
        [/comes? out/, 'machine', (m, d) => forwards(d)],
        [/^How many/, 'spinner', (m, d) => spun(d).filter(isSquare).length],
        [/probability/, 'spinner', (m, d) => lowest(spun(d).filter(isSquare).length, d.sectors.length)],
        [/perimeter of this square|area of a square is written inside it\. What is its perimeter/, 'compound', (m, d) => 4 * rootOf(only(areasIn(d)))],
        [/bottom edge|the length marked/, 'compound', (m, d) => { assert.equal(only(d.sides).i, 0); near(side(d.pts, 0), sum(areasIn(twoOnly(d)).map(A => rootOf(A))), 'the bottom'); return whole(side(d.pts, 0)); }],
        [/same area as this rectangle/, 'compound', (m, d) => rootOf(times(sidesOf(d)))],
        [/area of one face/, 'solid', (m, d) => rootOf(volumeGiven(d), 3) ** 2],
        [/(?:shaded area|area between the two squares) is (\d+) /, 'compound', ([, A], d) => { const [a, b] = sidesOf(d); assert.equal(a, b); assert.ok(d.lines.some(l => l.s === '?')); const s = rootOf(a * a - A); near(area(d.holes[0].pts), s * s, 'the hole'); return s; }],
        [/perimeter of the whole shape|perimeter of this shape/, 'compound', (m, d) => { assert.equal(areasIn(twoOnly(d)).length, 2); return whole(around(d.pts)); }],
        [/^(?:This rectangle is made from )?(\d+) equal squares.*(?:area is|area of) (\d+) /, 'compound', ([, n, A], d) => { assert.equal(d.splits.length + 1, Number(n)); const s = rootOf(A / n); return 2 * (n * s + s); }],
        [/(\d+) equal cubes.* (\d+) cm³/, 'cubes', ([, n, V], d) => { assert.equal(stack(d), Number(n)); return n * rootOf(V / n, 3); }],
        [/same volume as this box|reshaped to make a cube/, 'solid', (m, d) => rootOf(times(edges(d)), 3)],
        [/all of its edges/, 'solid', (m, d) => 12 * rootOf(volumeGiven(d), 3)],
        [/\$(\d+) a metre/, 'compound', ([, c], d) => 4 * rootOf(only(areasIn(d))) * c],
    ],
    'indices-zero': [
        [/in place of the question mark|Use the pattern to find/, 'table', (m, d) => { d.rows.forEach(([p, v]) => (v.q ? assert.equal(val(p), 1) : assert.equal(val(p), v))); return 1; }],
        [/^How many .*(?:equal to|value of) 1\?/, 'spinner', (m, d) => spun(d).filter(v => v === 1).length],
        [/What is the area of this rectangle|as a power\. Find its area/, 'compound', (m, d) => { assert.equal(sidesOf(d).length, 2); return whole(area(d.pts)); }],
        [/Which column shows 2\^(\d)/, 'data-graph', ([, n], d) => { d.points.forEach((p, i) => assert.equal(p.v, 2 ** i)); return only(d.points.filter(p => p.v === 2 ** n)).x; }],
        [/2\^0/, 'data-graph', (m, d) => { assert.equal(d.points[0].x, '0 h'); return d.points[0].v; }],
        [/comes out of|comes out\?|find what comes out/, 'machine', (m, d) => forwards(d)],
        [/value of n/, 'machine', (m, d) => only(range(0, 12).filter(n => run(d, valueOf(labelTex(d.input), { n })) === Number(d.output)))],
        [/^Which power in the table|^One of the powers in this table/, 'table', (m, d) => plain(`$${labelTex(only(d.rows[0].filter(s => val(s) === 1)))}$`)],
        [/probability.* (?:equal to|value of) 1[.?]/, 'spinner', (m, d) => lowest(spun(d).filter(v => v === 1).length, d.sectors.length)],
        [/probability.* less than (\d+)/, 'spinner', ([, k], d) => lowest(spun(d).filter(v => v < k).length, d.sectors.length)],
        [/volume/, 'solid', (m, d) => times(edges(d))],
        [/(\d+) × (\d+)\^n/, 'table', ([, k, b], d) => { across(d).forEach(({ h, v }) => (v.q ? assert.equal(h, 0) : assert.equal(k * b ** h, v))); return +k; }],
        [/What is the perimeter of this rectangle|written as powers\. Find its perimeter/, 'compound', (m, d) => { assert.equal(sidesOf(d).length, 2); return whole(around(d.pts)); }],
        [/add all of the values|total of all the values/, 'table', (m, d) => { across(d).forEach(c => missing(c) || assert.equal(val(c.h), c.v)); return sum(across(d).map(c => val(c.h))); }],
        [/One value in this table is wrong|Find the mistake/, 'table', (m, d) => { const s = wrongIn(d.rows); return `${plain(`$${labelTex(s)}$`)} = ${val(s)}`.replace(/ /g, ''); }],
        [/multiplied by the same/, 'table', (m, d) => { const c = across(d), [p, q] = c.filter(x => !missing(x)), b = q.v / p.v; assert.equal(c[0].h, 0); assert.equal(q.h, p.h + 1); return p.v / b ** p.h; }],
        [/The (area|perimeter) of this rectangle is (\d+)/, 'compound', ([, what, given], d) => { const l = only(sidesOf(d)), h = only(d.sides.filter(s => /ⁿ/.test(s.s))).s, n = only(solutions(what === 'area' ? `${l} \\times ${labelTex(h)} = ${given}` : `2 \\times (${l} + ${labelTex(h)}) = ${given}`)); near(valueOf(labelTex(h), { n }), side(d.pts, 1), 'the height'); return n; }],
        [/mean/, 'spinner', (m, d) => whole(sum(spun(d)) / d.sectors.length)],
        [/total area|Find its area/, 'compound', (m, d) => { assert.equal(sidesOf(d).length, 2); return whole(area(twoOnly(d).pts)); }],
        [/perimeter of the whole shape|two squares\. Find its perimeter/, 'compound', (m, d) => { assert.equal(sidesOf(d).length, 2); return whole(around(twoOnly(d).pts)); }],
    ],
};

function each(op, diff, check) {
    for (let s = 1; s <= SEEDS; s++) {
        const q = OPS[op].fn(mulberry32(s * 7907), diff, { stage: 'Stage 4' });
        assert.ok(q, `${op} ${diff} seed ${s} is empty`);
        check(q);
    }
}

for (const op of Object.keys(RULES)) {
    test(`${op}: every answer matches the drawing`, () => {
        for (const diff of LEVELS) each(op, diff, (q) => {
            const clue = plain(q.clue), hit = RULES[op].map(([re, type, f]) => [q.diagram.type === type && re.exec(clue), f]).find(([m]) => m);
            assert.ok(hit, `no rule reads a ${q.diagram.type}: ${q.clue}`);
            const right = String(hit[1](hit[0], q.diagram, clue, q));
            assert.equal(q.answer.replace(/ /g, ''), right.replace(/ /g, ''), `${diff}: ${q.clue}`);
            assert.ok(plain(q.answerDisplay).replace(/ /g, '').includes(right.replace(/ /g, '')), `${q.answerDisplay} shows ${right}`);
        });
    });
    test(`${op}: the working is true, states the answer and the drawing fits`, () => {
        const sizes = new Map();
        for (const diff of LEVELS) each(op, diff, (q) => {
            for (const span of spans(q.worked)) {
                const parts = span.split('=').map(t => t.trim()).filter(Boolean);
                if (parts.length < 2 || /[a-z]|\\approx/.test(span.replace(/\\[a-z]+/g, ''))) continue;
                parts.forEach(p => near(valueOf(p), valueOf(parts[0]), `${q.clue}\n${q.worked}`));
            }
            if (/^\d+$/.test(q.answer)) assert.ok(new RegExp(`(^|\\D)${q.answer}(\\D|$)`).test(plain(q.worked)), `${q.worked} states ${q.answer}`);
            assert.ok(q.diagram.essential, q.clue);
            const key = JSON.stringify(q.diagram);
            if (!sizes.has(key)) { const { w: W, h: H } = buildPrims(q.diagram); sizes.set(key, true); assert.ok(W >= 60 && W <= 340 && H >= 40 && H <= 200, `${Math.round(W)} by ${Math.round(H)}: ${key}`); }
        });
    });
}
