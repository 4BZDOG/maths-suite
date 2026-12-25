// Growing patterns, graphs and tables of straight lines (generators/exam/patternPictures.js and linePictures.js).
// The matchsticks, tiles and seats are counted again from the drawing, a line is read from its own points, and every
// answer is worked out from those numbers and the clue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { GROWING } from '../../generators/shared/growingPatterns.js';
import { EXAM_OPS as PATTERNS } from '../../generators/exam/patternPictures.js';
import { EXAM_OPS as LINES } from '../../generators/exam/linePictures.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { maths, value } from '../_drawings.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], STAGES = ['Stage 4', 'Stage 5'], SEEDS = 900, OPS = { ...PATTERNS['Linear Relationships'], ...LINES['Linear Relationships'] };
const each = (op, check, stages = STAGES) => {
    for (const stage of stages) for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = OPS[op].fn(mulberry32(s * 7919), diff, { stage });
        assert.ok(q, `${op} ${diff} ${stage} is empty for seed ${s}`);
        check(q, `${op} ${stage} ${diff}: ${q.clue} → ${q.answerDisplay} [${JSON.stringify(q.diagram).slice(0, 300)}]`, diff, stage);
    }
};
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b));
const close = (a, b, msg) => assert.ok(near(a, b), `${msg}: ${a} is not ${b}`);
const plain = (s) => String(s).replace(/\\\$|\\,|\\%/g, '').replace('−', '-');
const counts = (s) => maths(s).filter(m => /^-?\d+$/.test(m)).map(Number);
const money = (s) => maths(s).filter(m => /^\\\$/.test(m)).map(m => Number(plain(m)));
const right = (eq) => { const r = eq.replace(/\s/g, '').split('=')[1], v = r.match(/[a-z]/)?.[0]; return (x) => value(r, v ? { [v]: x } : {}); };
const same = (eq, f, note) => { const r = right(eq); for (const n of [0, 1, 2, 7]) close(r(n), f(n), note); };
const option = (q) => q.clue.split('\n').find(l => l.startsWith(`(${q.answer})`)).slice(4);
const options = (q) => q.clue.split('\n').filter(l => /^\([A-D]\) /.test(l)).map(l => l.slice(4));
const sum = (list) => list.reduce((t, v) => t + v, 0);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// ── Growing patterns ─────────────────────────────────────────────────────────
const key = (p) => p.map(v => (v + 0).toFixed(3)).join();
/** How many matchsticks, tiles or seats a figure has, checking that none is drawn twice. */
function count({ sticks = [], tiles = [], shaded = [], tables = [], seats = [] }, what) {
    const ends = sticks.map(([a, b, c, d]) => [key([a, b]), key([c, d])].sort().join(' '));
    assert.equal(new Set(ends).size, sticks.length, 'a matchstick is drawn twice');
    sticks.forEach(([a, b, c, d]) => close(Math.hypot(a - c, b - d), 1, 'a matchstick has length 1'));
    const squares = [...tiles, ...shaded];
    assert.equal(new Set(squares.map(key)).size, squares.length, 'a tile is drawn twice');
    seats.forEach(([x, y], i) => {
        for (const [p, r] of seats.slice(i + 1)) assert.ok(Math.hypot(x - p, y - r) > 0.55, 'two seats touch');
        assert.ok(tables.every(([p, r, w]) => x < p || x > p + w || y < r || y > r + 1), 'a seat is on a table');
    });
    return { matchsticks: sticks.length, 'shaded tiles': shaded.length, tiles: squares.length, seats: seats.length }[what];
}
/** The distance round the tiles, from the edges that belong to one tile only. */
function round({ tiles = [], shaded = [] }) {
    const edges = new Map();
    for (const [x, y] of [...tiles, ...shaded]) for (const e of [[x, y, x + 1, y], [x, y + 1, x + 1, y + 1], [x, y, x, y + 1], [x + 1, y, x + 1, y + 1]]) edges.set(String(e), (edges.get(String(e)) || 0) + 1);
    return [...edges.values()].filter(n => n === 1).length;
}
const cells = (row) => row.map(c => (typeof c === 'object' ? null : Number(plain(c))));
/** The straight-line rule through the numbers that are shown. */
function through(xs, ys, note) {
    const pts = xs.map((x, i) => [x, ys[i]]).filter(p => p[1] !== null), [[a, b], [c, d]] = pts, m = (d - b) / (c - a);
    for (const [x, y] of pts) close(y, b + m * (x - a), `${note}: the numbers go up evenly`);
    return (x) => b + m * (x - a);
}
const noun = (clue) => clue.match(/shaded tiles|matchsticks|seats?|people|tiles?/i)?.[0].toLowerCase().replace(/^(seat|tile)$/, '$1s').replace('people', 'seats');
function ruleOf(q, note) {
    const d = q.diagram;
    if (d.type === 'pattern') {
        const what = d.figures[0].tables ? 'seats' : d.figures[0].tiles ? 'shaded tiles' : noun(q.clue);
        return through([1, 2, 3], d.figures.map(f => count(f, what)), note);
    }
    if (d.type === 'machine') return (n) => value(d.steps.reduce((e, s) => `(${e}) ${s}`, String(n)));
    if (d.type === 'line-graph') { assert.equal(d.lines.length, 0, note); return through(d.points.map(p => p[0]), d.points.map(p => p[1]), note); }
    return through(cells(d.head.slice(1)), cells(d.rows[0].slice(1)), note);
}
test('growing patterns: each drawing has a × n + b parts', () => {
    for (const P of GROWING) for (let n = 1; n <= 8; n++) assert.equal(count(P.of(n), P.what), P.a * n + P.b, `${P.made}, Shape ${n}`);
});
test('growing patterns: every answer follows from the drawing, table or graph', () => {
    const drawings = new Set();
    each('pattern-rule', (q, note) => {
        const { clue, answer, diagram: d } = q, f = ruleOf(q, note), n = counts(clue), first = Number(answer.match(/-?\d+(?:\.\d+)?/)?.[0]);
        drawings.add(d.type);
        if (/^\(A\)/m.test(clue)) {
            const good = option(q);
            if (/^\$T = /.test(good)) { same(good.replace(/\$/g, ''), f, note); for (const o of options(q)) if (o !== good) assert.ok([1, 2, 3].some(k => right(o.replace(/\$/g, ''))(k) !== f(k)), `${note}: ${o} fits too`); return; }
            const asked = Number(clue.match(/does the \$(\d+)\$ tell/)[1]);
            return close(asked, /more than a multiple/.test(good) ? f(0) : f(1) - f(0), note);
        }
        if (d.rows?.length === 2) { const g = through(cells(d.head.slice(1)), cells(d.rows[1].slice(1)), note); return close(f(first), g(first), note); }
        if (/perimeter/.test(clue)) {
            const s = n[0], p = through([1, 2, 3], d.figures.map(x => round(x) * s), note);
            return /=/.test(answer) ? same(answer, p, note) : close(first, p(n[1]), note);
        }
        if (/area of/.test(clue)) { const s = n[0] ** 2; return /Which shape/.test(clue) ? close(f(first) * s, n[1], note) : close(first, f(n[1]) * s, note); }
        if (/box\b/.test(clue) && /square/.test(clue)) return close(first, f(0), note);
        if (/=/.test(answer)) return same(answer, f, note);
        if (/added to make|go up each time/.test(clue)) return close(first, f(1) - f(0), note);
        if (/cost/.test(clue)) { const each1 = /cents/.test(clue) ? n[0] / 100 : money(clue)[0], k = n.at(-1); return close(first, f(k) * each1, note); }
        if (/boxes of/.test(clue)) { const [per, k] = n; return assert.ok(first * per >= f(k) && (first - 1) * per < f(k), note); }
        if (/largest shape/.test(clue)) { const left = Number(answer.match(/, (\d+) left/)[1]); close(f(first) + left, n[0], note); return assert.ok(left < f(1) - f(0), note); }
        if (/smallest number of tables/.test(clue)) return assert.ok(f(first) >= n[0] && f(first - 1) < n[0], note);
        if (/exactly|What is its number/.test(clue)) return close(f(first), n[0], note);
        if (/at the same time/.test(clue)) return close(first, sum(Array.from({ length: n[1] }, (_, i) => f(i + 1))), note);
        if (/percentage/.test(clue)) return close(first, 100 * f(n[0]) / (f(n[0]) + n[0]), note);
        if (/ratio/.test(clue)) { const [a, b] = answer.split(':').map(Number); close(a / b, f(n[0]) / n[0], note); return assert.equal(gcd(a, b), 1, note); }
        if (/too many/.test(clue)) { close(n[1], f(n[0]), note); return close(first, 2 * n[1] - f(n[2]), note); }
        if (/missing number|Complete the table/.test(clue)) return close(first, f(Number(d.head[d.rows[0].findIndex(c => c?.q)])), note);
        const k = Number(clue.match(/\$x = (\d+)\$/)?.[1] ?? n.at(-1));
        close(first, f(k), note);
    }, ['Stage 4']);
    assert.deepEqual([...drawings].sort(), ['line-graph', 'machine', 'pattern', 'table']);
});

// ── Intercepts ───────────────────────────────────────────────────────────────
const points = (s) => [...s.matchAll(/\((-?[\d.]+),\s?(-?[\d.]+)\)/g)].map(m => [Number(m[1]), Number(m[2])]);
/** Each line of a graph or a table, as its rule with its two intercepts. */
function linesOf(d, note) {
    const of = (f) => { const c = f(0), m = f(1) - c; return { at: f, c, m, p: -c / m }; };
    if (d.type === 'line-graph') return d.lines.map(({ m, c, label }) => ({ ...of(x => m * x + c), label }));
    if (d.type === 'table') return d.rows.map(r => of(through(cells(d.head.slice(1)), cells(r.slice(1)), note)));
    return [d, ...(d.other ? [d.other] : [])].map(L => ({ ...of(through(L.pts.map(p => p[0]), L.pts.map(p => p[1]), note)), label: L.name }));
}
const whole = (v) => near(v, Math.round(v));
/** Both intercepts are whole numbers inside the window, so nothing has to be estimated. */
const readable = (d, L, note) => { assert.ok(whole(L.p) && whole(L.c), `${note}: the intercepts are on the grid`); assert.ok(Math.round(L.p) >= d.xMin && Math.round(L.p) <= d.xMax && Math.round(L.c) >= d.yMin && Math.round(L.c) <= d.yMax, `${note}: the intercepts are in the window`); };
test('intercepts: every answer is where the drawn line meets the axes', () => {
    each('intercepts', (q, note, diff, stage) => {
        const { clue, answer, diagram: d } = q, [A, B] = linesOf(d, note), n = Number(answer.match(/-?\d+(?:\.\d+)?/)?.[0]);
        if (d.type === 'line-graph') [A, B].filter(Boolean).forEach(L => readable(d, L, note));
        if (/form \$y = mx|to find the equation|parallel/.test(clue)) assert.equal(stage, 'Stage 5', note);
        if (/^\(A\)/m.test(clue)) { const fits = options(q).filter(o => { const f = right(o.replace(/\$/g, '')); return near(f(0), A.c) && near(f(A.p) + 1, 1); }); return assert.deepEqual(fits, [option(q)], note); }
        if (/\by=/.test(answer)) return same(answer, A.at, note);
        if (/line A or line B/.test(clue)) { const y = /y\$-intercept/.test(clue), want = counts(clue)[0], hit = [A, B].filter(L => near(y ? L.c : L.p, want)); assert.equal(hit.length, 1, note); return assert.equal(answer, `Line ${hit[0].label}`, note); }
        if (/how much sooner/.test(clue)) { const [, who, gap] = answer.match(/^([AB]), (\d+)/); assert.equal(who, A.p < B.p ? 'A' : 'B', note); return close(Number(gap), Math.abs(A.p - B.p), note); }
        if (/parallel/.test(clue)) { const c = counts(clue)[0]; return close(n, -c / A.m, note); }
        if (/quadrilateral/.test(clue)) { const t = [A.p, A.c, B.p, B.c].map(Math.abs); assert.ok(A.p * B.p < 0 && A.c * B.c < 0, note); return close(n, (t[0] + t[2]) * (t[1] + t[3]) / 2, note); }
        if (/two lines and the \$x\$-axis/.test(clue)) { close(A.c, B.c, note); return close(n, Math.abs((A.p - B.p) * A.c) / 2, note); }
        if (/triangle/.test(clue)) return close(n, Math.abs(A.p * A.c) / 2, note);
        if (/length of/.test(clue)) return close(n, Math.hypot(A.p, A.c), note);
        if (/How far apart|distance along/.test(clue)) return close(n, /\$y\$/.test(clue) ? Math.abs(A.c - B.c) : Math.abs(A.p - B.p), note);
        if (points(answer).length === 2) { const [[p, z], [w, c]] = points(answer); close(p, A.p, note); close(c, A.c, note); return assert.ok(z === 0 && w === 0, note); }
        if (/breaks even|After how many|equal to \$0\$|x\$?-intercept|\$x\$-axis/.test(clue)) return close(n, A.p, note);
        close(n, A.c, note);
    });
});

// ── Linear models ────────────────────────────────────────────────────────────
test('linear models: every answer is on the drawn line, or follows from it', () => {
    each('linear-models', (q, note) => {
        const { clue, answer, diagram: d } = q, [A, B] = linesOf(d, note), n = counts(clue), n0 = Number(answer.match(/-?\d+(?:\.\d+)?/)?.[0]), $ = money(clue);
        if (/=/.test(answer)) return same(answer, A.at, note);
        if (/Income/.test(d.name || '')) return close(n0, A.at(n[0]) - B.at(n[0]), note);
        if (B) {
            const t = n[0], low = A.at(t) < B.at(t) ? 'A' : 'B', gap = Math.abs(A.at(t) - B.at(t));
            if (/Which company is cheaper/.test(clue) && !/how much/.test(clue)) return assert.equal(answer, `Company ${low}`, note);
            if (/how much\?$/.test(clue)) { assert.ok(t > d.xMax, note); return assert.equal(answer, `${low}, $${gap}`, note); }
            if (/saved/.test(clue)) return close(n0, gap, note);
            const [, k, cost] = answer.match(/^(\d+) \w+, \$(\d+)$/).map(Number);
            close(A.at(k), cost, note);
            return close(B.at(k), cost, note);
        }
        if (/missing cost/.test(clue)) return close(n0, A.at(Number(d.head[d.rows[0].findIndex(c => c?.q)])), note);
        if (/greatest whole number/.test(clue)) return assert.ok(A.at(n0) <= $[0] && A.at(n0 + 1) > $[0], note);
        if (/discount/.test(clue)) return close(n0, A.at(n[0]) * (100 - Number(clue.match(/(\d+)\\%/)[1])) / 100, note);
        if (/friends share/.test(clue)) return close(n0 * n[0], A.at(n[1]), note);
        if (/starting value/.test(clue)) return close(A.at(n0), A.c * Number(clue.match(/(\d+)\\%/)[1]) / 100, note);
        if (/By what percentage/.test(clue)) return close(n0, 100 * (A.c - A.at(n[0])) / A.c, note);
        if (/What fraction/.test(clue)) { const [p, r] = answer.split('/').map(Number); close(p / r, A.at(n[0]) / A.c, note); return assert.equal(gcd(p, r), 1, note); }
        if (/each extra|go up for each/.test(clue)) return close(n0, A.m, note);
        if (/After how many/.test(clue)) return close(A.at(n0), Number(plain(maths(clue).at(-1))), note);
        if ($.length) return close(A.at(n0), $[0], note);
        close(n0, n.length ? A.at(n.at(-1)) : A.c, note);
    });
});
test('a graph of an everyday amount is on a gridline at every whole unit', () => {
    for (const op of ['intercepts', 'linear-models']) each(op, (q, note) => {
        const d = q.diagram;
        if (d.type !== 'distance-time' || d.name === 'Income') return;
        for (const L of linesOf(d, note)) for (let x = 0; x <= d.xMax; x += d.xStep) if (L.at(x) >= 0) assert.ok(whole(L.at(x) / d.yStep), `${note}: at ${x}`);
        assert.ok(d.yMax / d.yStep <= 14, `${note}: too many gridlines`);
    });
});
test('the working is tidy, and every drawing can be drawn', () => {
    for (const op of Object.keys(OPS)) { const drawn = new Set(); each(op, (q, note) => {
        for (const s of [q.clue, q.worked, q.answerDisplay]) assert.doesNotMatch(s, /[+-] -|\+ 0(?![\d.])|\b1[a-z]\b|undefined|NaN|\\pm/, note);
        assert.ok(q.diagram.essential, note);
        const k = JSON.stringify(q.diagram);
        if (drawn.size < 120 && !drawn.has(k)) { drawn.add(k); const p = buildPrims(q.diagram); assert.ok(p.w >= 60 && p.w <= 345 && p.h >= 34 && p.h <= 260, `${note}: ${p.w} by ${p.h}`); }
    }, op === 'pattern-rule' ? ['Stage 4'] : STAGES); }
});
