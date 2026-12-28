// =============================================================
// test/networks.test.mjs — network solvers against brute force, and drawings read back.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortestPath, spanningTree, maxFlow, cutCapacity, criticalPath, networkTable, precedenceTable, verticesOf } from '../core/networks.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramProblems } from '../renderers/diagramCheck.js';
import { placeVertices, separate } from '../renderers/diagramNetwork.js';
import { SENIOR_SAMPLES } from '../tools/diagram-samples-senior.mjs';

const sample = (name) => SENIOR_SAMPLES.find(([n]) => n === name)[1];
let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
const V = ['A', 'B', 'C', 'D', 'E', 'F'];
const randomNet = (directed) => ({ directed, at: Object.fromEntries(V.map((v, i) => [v, [i, (i * 5) % 3]])), edges: V.flatMap((a, i) => V.slice(i + 1).flatMap(b => (rnd(10) < 6 ? [rnd(4) || !directed ? [a, b, 1 + rnd(9)] : [b, a, 1 + rnd(9)]] : []))) });
const subsets = (list) => list.reduce((all, x) => [...all, ...all.map(s => [...s, x])], [[]]);

test('shortest paths and spanning trees match every possibility tried by hand', () => {
    for (let k = 0; k < 60; k++) {
        const net = randomNet(false), best = [];
        const walk = (v, seen, len) => { if (v === 'F') { best.push(len); return; } net.edges.forEach(([a, b, w]) => { const u = a === v ? b : b === v ? a : null; if (u && !seen.includes(u)) walk(u, [...seen, u], len + w); }); };
        walk('A', ['A'], 0);
        const got = shortestPath(net, 'A', 'F'), min = Math.min(...best);
        if (!best.length) { assert.equal(got, null); continue; }
        assert.equal(got.length, min);
        assert.equal(got.count, best.filter(l => l === min).length);
        assert.equal(got.edges.reduce((s, i) => s + net.edges[i][2], 0), min);
        if (net.edges.length > 11 || new Set(net.edges.flat().filter(x => V.includes(x))).size < 6) continue;
        const trees = subsets(net.edges.map((_, i) => i)).filter(s => s.length === 5 && spanningTree({ ...net, edges: s.map(i => net.edges[i]) })).map(s => s.reduce((t, i) => t + net.edges[i][2], 0));
        const tree = spanningTree(net);
        assert.equal(tree?.weight ?? Infinity, Math.min(...trees));
        if (tree) assert.equal(tree.unique, trees.filter(w => w === tree.weight).length === 1);
    }
});

test('the greatest flow equals the smallest cut, and flows balance', () => {
    for (let k = 0; k < 60; k++) {
        const net = randomNet(true), { value, flows, side, unique } = maxFlow(net, 'A', 'F');
        const cuts = subsets(['B', 'C', 'D', 'E']).map(s => cutCapacity(net, ['A', ...s]));
        assert.equal(value, Math.min(...cuts));
        assert.equal(cutCapacity(net, side), value);
        if (net.edges.length && V.every(v => net.edges.some(e => e[0] === v || e[1] === v))) assert.equal(unique, cuts.filter(c => c === value).length === 1);
        for (const v of ['B', 'C', 'D', 'E']) assert.equal(net.edges.reduce((s, [a, b], i) => s + (b === v) * flows[i] - (a === v) * flows[i], 0), 0);
    }
});

test('a project: scans, floats, precedence through dummies and the critical path', () => {
    const { net } = sample('activity network'), p = criticalPath(net);
    assert.equal(p.time, 16);
    assert.deepEqual(p.paths, [['B', 'D', 'F', 'G']]);
    assert.deepEqual(p.activities.map(a => [a.name, a.est, a.lst, a.float]), [['A', 0, 2, 2], ['B', 0, 0, 0], ['C', 3, 8, 5], ['D', 5, 5, 0], ['E', 7, 12, 5], ['F', 11, 11, 0], ['G', 14, 14, 0]]);
    assert.deepEqual(precedenceTable(net).rows.map(r => r[2]), ['–', '–', 'A', 'A, B', 'C', 'D', 'E, F']);
    assert.deepEqual(networkTable(sample('flow network').net).rows[0], ['S', '–', '10', '8', '–', '–', '–']);
});

test('the drawing highlights the shortest path and nothing else, and prints every weight once', () => {
    const d = sample('shortest path'), P = buildPrims(d), pos = [...P.items.filter(it => it.t === 'circle')], names = P.items.filter(it => it.t === 'text' && /^[A-G]$/.test(it.s)).map(t => t.s);
    const at = (q) => names[pos.map((c, i) => [Math.hypot(c.cx - q[0], c.cy - q[1]), i]).sort((a, b) => a[0] - b[0])[0][1]];
    const red = P.items.filter(it => it.t === 'path' && it.sw === 4).map(it => [at(it.pts[0]), at(it.pts[it.pts.length - 1])].sort().join('')).sort();
    const { path } = shortestPath(d.net, 'A', 'G');
    assert.deepEqual(red, path.slice(1).map((v, i) => [path[i], v].sort().join('')).sort());
    assert.deepEqual(P.items.filter(it => it.t === 'text' && /^\d+$/.test(it.s)).map(t => +t.s).sort((a, b) => a - b), d.net.edges.map(e => e[2]).sort((a, b) => a - b));
});

test('a cut line crosses exactly the edges of its cut', () => {
    const cross = ([a, b], [c, d]) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
    const { net } = sample('flow network'), pos = placeVertices(net);
    let drawn = 0;
    for (const s of subsets(['A', 'B', 'C', 'D'])) {
        const side = ['S', ...s], l = separate(pos, side);
        if (!l) { assert.match(diagramProblems({ type: 'weighted-network', net, cut: side }).join(), /no straight line/); continue; }
        drawn++;
        assert.deepEqual(net.edges.map(([a, b]) => cross([l.a, l.b], [pos.get(a), pos.get(b)])), net.edges.map(([a, b]) => side.includes(a) !== side.includes(b)), side.join(''));
    }
    assert.ok(drawn >= 8, `${drawn} cuts drawn`);
    assert.equal(verticesOf(net).length, 6);
});

test('a Gantt chart starts and ends each bar on its times', () => {
    const d = sample('Gantt chart'), P = buildPrims(d), nums = P.items.filter(it => it.t === 'text' && /^\d+$/.test(it.s));
    const t = (x) => +nums[0].s + (x - nums[0].x) * (+nums[nums.length - 1].s - nums[0].s) / (nums[nums.length - 1].x - nums[0].x);
    for (const a of criticalPath(d.net).activities) {
        const name = P.items.find(it => it.t === 'text' && it.s === a.name), bars = P.items.filter(it => it.t === 'poly' && Math.abs((it.pts[0][1] + it.pts[2][1]) / 2 - name.y) < 6);
        const spans = bars.map(b => [Math.round(t(b.pts[0][0]) * 10) / 10, Math.round(t(b.pts[1][0]) * 10) / 10]);
        assert.deepEqual(spans, [...(a.float ? [[a.eft, a.lft]] : []), [a.est, a.eft]], a.name);
    }
});

test('a network that contradicts itself is reported', () => {
    const { net } = sample('flow network'), says = (d, re) => assert.match(diagramProblems(d).join('; '), re);
    says({ type: 'weighted-network', net: { ...net, edges: [...net.edges, ['S', 'Z', 3]] } }, /no place/);
    says({ type: 'weighted-network', net: { at: { A: [0, 0], B: [1, 0], C: [2, 0] }, edges: [['A', 'C', 3], ['A', 'B', 1]] } }, /runs through B/);
    says({ type: 'weighted-network', flow: true, net: { directed: true, at: { S: [0, 0], A: [1, 0], T: [2, 0] }, edges: [['S', 'A', 5, { flow: 4 }], ['A', 'T', 5, { flow: 3 }]] } }, /into A is 4/);
    const p = sample('activity network').net;
    says({ type: 'activity-network', net: { ...p, edges: [...p.edges, [7, 1, 1, { name: 'H' }]] } }, /loop/);
    says({ type: 'gantt', net: { ...p, edges: [...p.edges, [1, 2, 1, { name: 'A' }]] } }, /same name.*dummy/);
});

test('a marked answer that is one of several is reported', () => {
    const says = (d, re) => { assert.match(diagramProblems(d).join('; '), re); assert.deepEqual(diagramProblems({ ...d, ties: true }), []); };
    const at = { A: [0, 1], B: [2, 2], C: [2, 0], D: [4, 1] }, square = (w, directed) => ({ at, directed, edges: [['A', 'B', w[0]], ['A', 'C', w[1]], ['B', 'D', w[2]], ['C', 'D', w[3]]] });
    says({ type: 'weighted-network', net: square([1, 2, 3, 2]), path: ['A', 'D'] }, /2 routes from A to D are equally short/);
    says({ type: 'weighted-network', net: square([3, 3, 1, 2]), tree: true }, /another spanning tree/);
    says({ type: 'weighted-network', net: square([2, 2, 2, 2], true), cut: { min: ['A', 'D'] } }, /another cut/);
    const job = (names, w) => ({ at: { 1: [0, 1], 2: [2, 2], 3: [2, 0], 4: [4, 1] }, edges: [[1, 2, w[0]], [1, 3, w[1]], [2, 4, w[2]], [3, 4, w[3]]].map((e, i) => [...e, { name: names[i] }]) });
    says({ type: 'activity-network', critical: true, net: job('ABCD', [1, 2, 3, 2]) }, /more than one critical path/);
    assert.deepEqual(diagramProblems({ type: 'activity-network', net: job('ABCD', [1, 2, 3, 2]) }), []);
});
