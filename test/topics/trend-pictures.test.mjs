// =============================================================
// test/topics/trend-pictures.test.mjs — generators/exam/trendPictures.js
// Reads the points and the line off each scatter plot and works every answer out again.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/trendPictures.js';
import { renderDiagramSVG } from '../../renderers/diagramSVG.js';

const LEVELS = ['Easy', 'Medium', 'Hard'];
const cue = (s) => s.replace(/\{\{\w+:([^}]*)\}\}/g, '$1');
const inClue = (c) => [...c.matchAll(/\$(?:\\\$)?(-?[\d.]+)\$/g)].map(m => Number(m[1]));
const close = (a, b) => Math.abs(a - b) < 1e-6;
/** The gradient and intercept of "y = mx + c". */
function model(s) {
    const [, m, sign, c] = /y = (-?[\d.]*)x(?: ([+-]) ([\d.]+))?/.exec(s);
    return { m: m === '' ? 1 : m === '-' ? -1 : Number(m), c: Number(c || 0) * (sign === '-' ? -1 : 1) };
}

/** Works the answer out again and returns the kind of question, or fails. */
function check(q, L) {
    const c = cue(q.clue), g = q.diagram, said = inClue(c), got = q.answer.split(', ');
    const eq = (want, kind) => { assert.ok(got.length === [want].flat().length && got.every((x, i) => close(Number(x), [want].flat()[i])), `${L}: ${q.answer}, expected ${want}`); return kind; };
    if (g.type === 'table') {
        const M = model(c), xs = g.rows[0].slice(1), off = g.rows[1].slice(1).map((y, i) => y - (M.m * xs[i] + M.c)), far = Math.max(...off.map(Math.abs)), i = off.findIndex(r => Math.abs(r) === far);
        assert.equal(off.filter(r => Math.abs(r) === far).length, 1, `${L}: one value is furthest`);
        assert.ok(q.answerDisplay.endsWith(off[i] > 0 ? 'above' : 'below'), L);
        return eq([xs[i], far], 'worst prediction');
    }
    const on = (x) => g.line.m * x + g.line.c, inv = (y) => (y - g.line.c) / g.line.m, lattice = (y) => Number.isInteger(y / g.yStep);
    const readable = (...ys) => ys.forEach(y => assert.ok(lattice(y) && y >= 0 && y <= g.yMax, `${L}: ${y} is not on a gridline`));
    assert.ok(g.pts.every(([x, y]) => x > 0 && x <= g.xMax && y > 0 && y <= g.yMax), `${L}: a point is off the graph`);
    if (g.line) {
        assert.ok(g.pts.every(([x, y]) => Math.abs(y - on(x)) >= 0.3 * g.yStep), `${L}: every point is clearly above or below the line`);
        assert.ok([0, g.xMax].every(x => on(x) >= 0 && on(x) <= g.yMax), `${L}: the line runs right across the graph`);
    }
    // a test mark is never more than 100
    const possible = (y) => assert.ok(y >= 0 && (y <= 100 || !/test mark/i.test(g.yTitle)), `${L}: ${y} is not possible`);
    possible(g.yMax);

    if (/tend to increase or decrease/.test(c)) {
        const n = g.pts.length, mx = g.pts.reduce((t, p) => t + p[0], 0) / n, my = g.pts.reduce((t, p) => t + p[1], 0) / n, r = g.pts.reduce((t, [x, y]) => t + (x - mx) * (y - my), 0);
        assert.equal(q.answer, r > 0 ? 'increase' : 'decrease', L);
        return 'direction';
    }
    if (/interpolation or extrapolation/.test(c)) {
        const xs = g.pts.map(p => p[0]), x = said[0];
        assert.ok(!xs.includes(x), L);
        assert.equal(q.answer, x > Math.min(...xs) && x < Math.max(...xs) ? 'interpolation' : 'extrapolation', L);
        return `${q.answer}`;
    }
    if (/equation/.test(c)) {
        const M = model(got[0]);
        assert.ok(close(M.m, g.line.m) && close(M.c, g.line.c), `${L}: ${q.answer}`);
        readable(g.line.c);
        if (got.length === 1) return 'equation';
        possible(/to predict the/.test(c) ? Number(got[1]) : said[0]);
        if (/to predict the/.test(c)) { assert.ok(said[0] > g.xMax && close(Number(got[1]), on(said[0])), `${L}: ${q.answer}`); return 'equation, predict'; }
        assert.ok(close(on(Number(got[1])), said[0]) && Number(got[1]) > g.xMax, `${L}: ${q.answer}`);
        return 'equation, solve';
    }
    if (/gradient/.test(c)) return eq(g.line.m, 'gradient');
    if (/for each extra/.test(c)) { assert.match(c, g.line.m > 0 ? /rise/ : /fall/, L); return eq(Math.abs(g.line.m), 'change for each unit'); }
    if (/residual/.test(c)) {
        const p = g.pts.find(([x]) => x === said[0]);
        readable(p[1], on(p[0]));
        return eq(p[1] - on(p[0]), 'residual');
    }
    if (/has an actual/.test(c)) {
        const [x, y] = said;
        readable(on(x));
        possible(y);
        assert.match(c, y > on(x) ? /above/ : /below/, L);
        return eq(100 * Math.abs(y - on(x)) / on(x), 'percentage from the line');
    }
    if (/By what percentage is the predicted/.test(c)) {
        const [to, from] = said.length === 2 ? said : /than that of .*\$\d/.test(c) ? [0, said[0]] : [said[0], 0];
        readable(on(to), on(from));
        assert.match(c, on(to) > on(from) ? /greater/ : /less/, L);
        return eq(100 * Math.abs(on(to) - on(from)) / on(from), 'percentage change');
    }
    if (/How much greater is the predicted/.test(c)) {
        const [a, b] = said.length === 2 ? said : /than that of .*\$\d/.test(c) ? [0, said[0]] : [said[0], 0];
        readable(on(a), on(b));
        assert.ok(on(a) > on(b), L);
        return eq(on(a) - on(b), 'difference of predictions');
    }
    if (/percentage of/.test(c)) return eq(100 * g.pts.filter(([x, y]) => (/above/.test(c) ? y > on(x) : y < on(x))).length / g.pts.length, 'percentage on one side');
    if (/range/.test(c)) { const y = g.pts.map(p => p[1]); readable(Math.max(...y), Math.min(...y)); return eq(Math.max(...y) - Math.min(...y), 'range'); }
    if (/How many .* have a/.test(c)) { readable(said[0]); return eq(g.pts.filter(p => (/more than/.test(c) ? p[1] > said[0] : p[1] < said[0])).length, 'count'); }
    if (/predicted .* of /.test(c)) { readable(said[0]); return eq(inv(said[0]), 'read back'); }
    if (/^Each point.*What is the/.test(c)) { const p = g.pts.find(([x]) => x === said[0]); readable(p[1]); return eq(p[1], 'read a point'); }
    const x = said[0] ?? 0;
    readable(on(x));
    return eq(on(x), x ? 'read the line' : 'intercept');
}

const KINDS = {
    'bivariate Easy': ['read a point', 'count', 'read the line'],
    'bivariate Medium': ['read back', 'percentage on one side', 'range', 'difference of predictions'],
    'bivariate Hard': ['residual', 'worst prediction', 'percentage from the line'],
    'line-of-best-fit Easy': ['direction', 'read the line'],
    'line-of-best-fit Medium': ['gradient', 'change for each unit', 'intercept', 'interpolation', 'extrapolation'],
    'line-of-best-fit Hard': ['equation', 'equation, predict', 'equation, solve', 'percentage change'],
};
for (const [op, { fn }] of Object.entries(EXAM_OPS.Statistics)) for (const diff of LEVELS) {
    test(`${op} (${diff}): every answer follows from the graph, and every kind keeps its share`, () => {
        const seen = {};
        let made = 0;
        for (let seed = 1; seed <= 500; seed++) {
            const q = fn(mulberry32(seed * 7919), diff, { stage: 'Stage 5' });
            if (!q) continue;
            const L = `${op}/${diff}/seed${seed}: ${cue(q.clue)}`, kind = check(q, L);
            seen[kind] = (seen[kind] || 0) + 1;
            made++;
            assert.equal(q.diagram.essential, true, `${L}: the question needs the graph`);
            assert.ok(q.worked && q.exact && !/undefined|NaN/.test(q.clue + q.worked + q.answerDisplay), L);
            assert.ok(renderDiagramSVG(q.diagram).includes('<svg'), L);
        }
        assert.ok(made > 450, `only ${made} questions of 500`);
        assert.deepEqual(Object.keys(seen).sort(), [...KINDS[`${op} ${diff}`]].sort());
        for (const [k, n] of Object.entries(seen)) assert.ok(n >= 40, `only ${n} of the kind "${k}"`);
    });
}

test('the graph is long enough for a point near the title of its axis', () => {
    for (const { fn } of Object.values(EXAM_OPS.Statistics)) for (let seed = 1; seed <= 400; seed++) {
        const g = fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' })?.diagram;
        for (const [x, y] of g?.pts ?? []) if (x < 5) assert.ok(y <= g.yMax - g.yStep / 3, `(${x}, ${y}) is under the title of the axis`);
    }
});
