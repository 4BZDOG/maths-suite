// =============================================================
// test/topics/average-pictures.test.mjs — generators/exam/averagePictures.js
// Reads the data off each drawing and works every mode, range, mean and median out again.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/averagePictures.js';
import { renderDiagramSVG } from '../../renderers/diagramSVG.js';

const LEVELS = ['Easy', 'Medium', 'Hard'];
const cue = (s) => s.replace(/\{\{\w+:([^}]*)\}\}/g, '$1');
const sum = (v) => v.reduce((t, x) => t + x, 0);
const mean = (v) => sum(v) / v.length;
const range = (v) => Math.max(...v) - Math.min(...v);
const median = (v) => { const s = [...v].sort((a, b) => a - b), h = Math.floor(s.length / 2); return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const close = (a, b) => Math.abs(a - b) < 1e-9;
const numbers = (s) => String(s).split(/, | or /).map(Number);
const last = (s) => Number([...cue(s).matchAll(/\$(-?[\d.]+)\$/g)].pop()[1]);
/** The one name with the largest value; fails when two are equal. */
function mode(pairs) {
    const m = Math.max(...pairs.map(p => p[1])), best = pairs.filter(p => p[1] === m);
    assert.equal(best.length, 1, `the mode is not unique: ${JSON.stringify(pairs)}`);
    return best[0][0];
}

/** What a drawing shows: `pairs` of [value or name, frequency], or `v`, a list of numbers. */
function read(g) {
    if (g.type === 'dot-plot') return { pairs: Object.entries(g.counts).map(([x, f]) => [Number(x), f]).sort((a, b) => a[0] - b[0]) };
    if (g.type === 'table') return { pairs: g.head.slice(1).map((x, j) => [x, g.rows[0][j + 1]]) };
    if (g.type === 'data-graph') return { pairs: g.points.map(p => [p.x, p.v]), v: g.points.map(p => p.v) };
    if (g.type === 'sector-graph') return { pairs: g.parts.map(p => [p.name, p.share]) };
    if (g.type === 'cubes') return { v: g.heights[0] };
    if (g.type === 'number-line') return { v: g.marks.map(m => m.v) };
    if (g.type === 'triangle-angles') return { v: [g.a1, g.a2, 180 - g.a1 - g.a2] };
    if (g.type === 'quad-angles') { const a = g.angles.slice(0, 3); return { v: [...a, 360 - sum(a)] }; }
    if (g.type === 'compound') return { known: g.sides.filter(s => s.s !== '?').map(s => parseFloat(s.s)), n: g.sides.length };
    if (g.type === 'divided-bar') return { terms: g.parts.map(p => { const m = /^(\d*)x(?: \+ (\d+))?$/.exec(p.s); return [Number(m[1] || 1), Number(m[2] || 0)]; }) };
    throw new Error(`no reader for ${g.type}`);
}
const spread = (pairs) => pairs.flatMap(([x, f]) => Array(f).fill(x));

/** Works the answer out again and returns the kind of question, or fails. */
function check(q, L) {
    const c = cue(q.clue), g = q.diagram, D = read(g), a = numbers(q.answer);
    const totalInClue = () => Number(c.match(/\$(\d+)\$ (?:students|matches|cars)/)[1]);
    const eq = (got, want, kind) => { assert.ok([got].flat().length === [want].flat().length && [got].flat().every((x, i) => close(x, [want].flat()[i])), `${L}: ${q.answer}, expected ${want}`); return kind; };

    // unknowns first: something on the drawing is missing or in terms of x
    if (g.type === 'divided-bar') {
        const m = last(c.replace(/Find the value.*/, '')), x = a[0];
        return eq(mean(D.terms.map(([k, b]) => k * x + b)), m, 'rods');
    }
    if (g.type === 'compound') {
        const side = /perimeter/.test(c) ? last(c) - sum(D.known) : last(c) * D.n - sum(D.known);
        assert.ok(side > 0, L);
        return /perimeter/.test(c) ? eq(a[0], range([...D.known, side]), 'side range') : eq(a[0], side, 'side from mean');
    }
    if (g.type === 'triangle-angles') return eq(a, [D.v[2], /range/.test(c) ? range(D.v) : median(D.v)], /range/.test(c) ? 'angle range' : 'angle median');
    if (g.type === 'quad-angles') return eq(a[0], median(D.v), 'four angles');
    if (g.type === 'table' && D.pairs.some(p => /x/.test(p[1]))) {
        const x = a[0], f = D.pairs.map(([v, s]) => [v, typeof s === 'number' ? s : (([, k, b]) => Number(k || 1) * x + Number(b || 0))(/^(\d*)x(?: \+ (\d+))?$/.exec(s))]);
        assert.equal(sum(f.map(p => p[1])), totalInClue(), `${L}: the total`);
        return eq(a[1], mode(f), 'frequencies in x');
    }
    if (g.type === 'table' && D.pairs.some(p => typeof p[1] === 'object')) {
        const known = D.pairs.filter(p => typeof p[1] === 'number'), x = D.pairs.find(p => typeof p[1] === 'object')[0];
        if (/mean/.test(c)) return eq(mean([...spread(known), ...Array(a[0]).fill(x)]), last(c), 'frequency from mean');
        const f = totalInClue() - sum(known.map(p => p[1]));
        return eq(a, [f, mode([...known, [x, f]])], 'missing frequency');
    }
    if (g.type === 'data-graph' && D.v.includes(null)) {
        const known = D.v.filter(v => v != null);
        assert.equal(D.v.length - known.length, 1, L);
        if (/mean/.test(c)) return eq(a[0], last(c) * D.v.length - sum(known), 'column from mean');
        const big = /largest value is missing/.test(c), x = big ? Math.min(...known) + last(c) : Math.max(...known) - last(c);
        assert.ok(big ? x > Math.max(...known) : x < Math.min(...known) && x >= 0, `${L}: the missing value is the ${big ? 'largest' : 'smallest'}`);
        return eq(a[0], x, 'column from range');
    }
    if (/One more/.test(c)) {
        const v = [...spread(D.pairs), last(c)];
        return eq(a, [mean(v), median(v)], 'one more, mean and median');
    }
    if (/one more .* goes up by/.test(c)) {
        const v = spread(D.pairs);
        for (const x of a) assert.ok(x >= 0 && range([...v, x]) === range(v) + last(c), `${L}: ${x}`);
        assert.equal(new Set(a).size, 2, L);
        return 'one more, range';
    }

    // everything is on the drawing
    if (/sector graph/.test(c) && g.type === 'data-graph') {
        const N = sum(D.v), angles = D.pairs.map(([x, f]) => [x, 360 * f / N]);
        return /range/.test(c) ? eq(a[0], range(angles.map(p => p[1])), 'range of sectors') : eq(a[0], angles.find(p => p[0] === mode(D.pairs))[1], 'sector of the mode');
    }
    if (/On Tuesday/.test(c)) {
        const [lo, hi] = [...c.matchAll(/\$(\d+)\$°C/g)].map(m => Number(m[1])), gap = (hi - lo) - range(D.v), [day, by] = q.answer.split(', ');
        assert.equal(day, gap > 0 ? 'Tuesday' : 'Monday', L);
        return eq(Number(by), Math.abs(gap), 'two days');
    }
    if (/ says /.test(c)) {
        const said = Number(c.match(/ is \$([\d.]+)\$/)[1]);
        if (/median/.test(c)) { assert.equal(said, D.v[2], L); assert.notEqual(said, median(D.v), L); return eq(a[0], median(D.v), 'median mistake'); }
        const f = D.pairs.map(p => p[1]), r = range(D.pairs.map(p => p[0]));
        if (/says the mode/.test(c)) { assert.equal(said, Math.max(...f), L); assert.notEqual(said, mode(D.pairs), L); return eq(a, [mode(D.pairs), r], 'mode mistake'); }
        assert.equal(said, range(f), L); assert.notEqual(said, r, L);
        return eq(a[0], r, 'range mistake');
    }
    if (/percentage/.test(c)) return eq(a[0], 100 * Math.max(...D.pairs.map(p => p[1])) / sum(D.pairs.map(p => p[1])), mode(D.pairs) !== undefined && 'percentage');
    if (/above the mean|more than the mean/.test(c)) return eq(a[0], D.v.filter(v => v > mean(D.v)).length, 'above the mean');
    if (/mode and the data range|mode, then/.test(c)) return eq(a, [mode(D.pairs), range(D.pairs.filter(p => p[1]).map(p => p[0]))], 'mode and range');
    if (/mode/.test(c)) {
        const m = mode(D.pairs);
        if (typeof m === 'string') { assert.equal(q.answer, m, L); return `mode, ${g.type}`; }
        return eq(a[0], m, `mode, ${g.type}`);
    }
    if (g.type === 'sector-graph') {
        const N = totalInClue(), f = D.pairs.map(([name, pc]) => [parseInt(name, 10), pc * N / 100]);
        assert.ok(f.every(p => Number.isInteger(p[1])), `${L}: whole frequencies`);
        assert.equal(sum(g.parts.map(p => p.share)), 100, L);
        return eq(a[0], mean(spread(f)), 'mean of sectors');
    }
    const v = D.v ?? spread(D.pairs);
    if (D.pairs && /\$\d+\$ (students|matches|cars)/.test(c)) assert.equal(v.length, totalInClue(), `${L}: the number of values`);
    if (/\brange\b/.test(c)) return eq(a[0], range(v), `range, ${g.type}`);
    if (/median/.test(c)) return eq(a[0], median(v), `median, ${g.type}`);
    return eq(a[0], mean(v), `mean, ${g.type}`);
}

const KINDS = {
    'mode-range Easy': ['mode, dot-plot', 'range, dot-plot', 'mode, data-graph', 'mode, table', 'mode, sector-graph', 'range, data-graph'],
    'mode-range Medium': ['mode and range', 'percentage', 'column from range', 'missing frequency', 'angle range', 'range, number-line', 'side range'],
    'mode-range Hard': ['range mistake', 'mode mistake', 'one more, range', 'sector of the mode', 'range of sectors', 'frequencies in x', 'two days'],
    'mean-median Easy': ['mean, data-graph', 'median, data-graph', 'median, dot-plot', 'mean, cubes', 'mean, number-line'],
    'mean-median Medium': ['mean, dot-plot', 'median, dot-plot', 'column from mean', 'above the mean', 'side from mean', 'angle median'],
    'mean-median Hard': ['mean, table', 'frequency from mean', 'mean of sectors', 'one more, mean and median', 'median mistake', 'rods', 'four angles'],
};
for (const [op, { fn }] of Object.entries(EXAM_OPS.Statistics)) for (const diff of LEVELS) {
    test(`${op} (${diff}): every answer follows from the drawing, and every kind keeps its share`, () => {
        const seen = {};
        let made = 0;
        for (let seed = 1; seed <= 500; seed++) {
            const q = fn(mulberry32(seed * 7919), diff, { stage: 'Stage 4' });
            if (!q) continue;
            const L = `${op}/${diff}/seed${seed}: ${cue(q.clue)}`, kind = check(q, L);
            seen[kind] = (seen[kind] || 0) + 1;
            made++;
            assert.equal(q.diagram.essential, true, `${L}: the data is on the drawing`);
            assert.ok(q.worked && q.exact, L);
            const svg = renderDiagramSVG(q.diagram);
            assert.ok(svg.includes('<svg'), L);
            // x and x + 4 are both given lengths: neither is red, the colour of a missing value
            if (kind === 'rods') assert.ok(!svg.includes('#b91c1c'), `${L}: a rod's length is marked as missing`);
        }
        assert.ok(made > 450, `only ${made} questions of 500`);
        assert.deepEqual(Object.keys(seen).sort(), [...KINDS[`${op} ${diff}`]].sort());
        for (const [k, n] of Object.entries(seen)) assert.ok(n >= 12, `only ${n} of the kind "${k}"`);
    });
}

test('a car never holds more than 8 people, and an answer about a car, a side or a temperature is possible', () => {
    for (const { fn } of Object.values(EXAM_OPS.Statistics)) for (const diff of LEVELS) for (let seed = 1; seed <= 400; seed++) {
        const q = fn(mulberry32(seed * 104729), diff, { stage: 'Stage 4' });
        if (!q || !/people in each of/.test(q.clue)) continue;
        const D = read(q.diagram), most = Math.max(...D.pairs.map(p => parseInt(p[0], 10)));
        assert.ok(most <= 8, `${q.clue}: ${most} people`);
        if (/goes up/.test(cue(q.clue))) assert.ok(numbers(q.answer).every(x => x >= 1 && x <= 8), `${q.clue} → ${q.answer}`);
    }
});

test('a missing side is never the leg of a corner that only looks like a right angle', () => {
    let n = 0;
    for (const { fn } of Object.values(EXAM_OPS.Statistics)) for (let seed = 1; seed <= 800; seed++) {
        const q = fn(mulberry32(seed), 'Medium', { stage: 'Stage 4' });
        if (q?.diagram.type !== 'compound') continue;
        n++;
        const P = q.diagram.pts, N = P.length;
        P.forEach((V, i) => {
            const [A, B] = [P[(i + N - 1) % N], P[(i + 1) % N]], dot = (A[0] - V[0]) * (B[0] - V[0]) + (A[1] - V[1]) * (B[1] - V[1]);
            const cos = dot / (Math.hypot(A[0] - V[0], A[1] - V[1]) * Math.hypot(B[0] - V[0], B[1] - V[1]));
            assert.ok(Math.abs(cos) > 1e-3, `${q.clue}: a right angle at corner ${i}`);
        });
    }
    assert.ok(n > 60, `only ${n} polygons`);
});
