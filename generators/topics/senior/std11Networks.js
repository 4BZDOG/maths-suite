// generators/topics/senior/std11Networks.js — Year 11 Standard, Networks, paths and trees (MST-11-07).
// A network is drawn from one of the layouts below with weights chosen at random; core/networks.js finds
// its shortest path and its minimum spanning tree. A question is asked only when that answer is the one
// answer, so a student who finds another path or tree of the same length can't be marked wrong.
//   Easy   — networks of 5 vertices, and the words for them
//   Medium — up to 8 vertices, networks given as tables
//   Hard   — up to 10 vertices, a road that is closed, an edge that has to be used

import { mcq, rc, rcFresh, ri, shuffled } from '../../genUtils.js';
import { amount, cash, cashAnswer, cashTex, n, say, step, table } from '../../shared/senior.js';
import { networkTable, shortestPath, spanningTree, verticesOf } from '../../../core/networks.js';

// ── Layouts ─────────────────────────────────────────────────────────────────────
// The first vertex is on the left and the last on the right. No two edges of a layout cross.
const LAYOUTS = {
    5: [
        { at: { A: [0, 1], B: [1.6, 2.1], C: [1.6, -0.1], D: [3.6, 2.1], E: [3.6, -0.1] }, edges: 'AB AC BC BD CE DE BE' },
        { at: { A: [0, 1], B: [1.8, 2.2], C: [1.8, 0.9], D: [1.8, -0.4], E: [3.8, 1] }, edges: 'AB AC AD BC CD BE DE' },
    ],
    6: [
        { at: { A: [0, 1], B: [1.5, 2.1], C: [1.5, -0.1], D: [3.5, 2.1], E: [3.5, -0.1], F: [5, 1] }, edges: 'AB AC BC BD CD CE DE DF EF' },
        { at: { A: [0, 2], B: [0, 0], C: [2, 2.2], D: [2, -0.2], E: [4, 2], F: [4, 0] }, edges: 'AB AC BD AD CD CE DF CF EF' },
    ],
    7: [
        { at: { A: [0, 1], B: [1.5, 2.3], C: [1.5, -0.3], D: [2.6, 1], E: [3.8, 2.3], F: [3.8, -0.3], G: [5.3, 1] }, edges: 'AB AC AD BD CD BE DE DF CF EG FG' },
        { at: { A: [0, 1], B: [1.5, 2.2], C: [1.5, -0.2], D: [3.3, 2.2], E: [3.3, -0.2], F: [4.9, 2.2], G: [4.9, -0.2] }, edges: 'AB AC BC BD BE CE DE DF EG DG FG' },
    ],
    8: [
        { at: { A: [0, 1], B: [1.4, 2.3], C: [1.4, -0.3], D: [2.5, 1], E: [3.6, 2.3], F: [3.6, -0.3], G: [4.9, 1], H: [6.4, 1] }, edges: 'AB AC BD CD BE CF DE DF EG FG EH FH GH' },
        { at: { A: [0, 2.2], B: [0, 0], C: [1.9, 2.2], D: [1.9, 0], E: [3.8, 2.2], F: [3.8, 0], G: [5.7, 2.2], H: [5.7, 0] }, edges: 'AB AC BD AD CD CE DF DE EF EG FH EH GH' },
    ],
    9: [
        { at: { A: [0, 1.2], B: [1.5, 2.6], C: [1.5, -0.2], D: [2.4, 1.2], E: [3.6, 2.6], F: [3.6, -0.2], G: [4.6, 1.2], H: [6, 2.6], I: [6, -0.2] }, edges: 'AB AC AD BD CD BE CF DE DF EG FG EH FI GH GI HI' },
    ],
    10: [
        { at: { A: [0, 1.2], B: [1.4, 2.6], C: [1.4, -0.2], D: [3.1, 2.6], E: [3.1, 1.2], F: [3.1, -0.2], G: [4.8, 2.6], H: [4.8, 1.2], I: [4.8, -0.2], J: [6.3, 1.2] }, edges: 'AB AC BD BE CE CF DE EF DG EH FI GH HI GJ HJ IJ' },
    ],
};
const degree = (net, v) => net.edges.filter(e => e[0] === v || e[1] === v).length;
/** A network of `size` vertices with weights from lo to hi, upside down half of the time. */
function network(rng, size, [lo, hi, s = 1]) {
    const L = rc(rng, LAYOUTS[size]), up = rng() < 0.5, weights = [];
    const at = Object.fromEntries(Object.entries(L.at).map(([k, [x, y]]) => [k, [x, up ? y : 2 - y]]));
    const edges = L.edges.split(' ').map(([a, b]) => { let w; do w = step(rng, lo, hi, s); while (weights.slice(-2).includes(w)); weights.push(w); return [a, b, w]; });
    return { at, edges };
}
const last = (net) => verticesOf(net).at(-1);
const draw = (net, more = {}) => ({ type: 'weighted-network', essential: true, net, ...more });
const without = (net, ...skip) => ({ ...net, edges: net.edges.filter((_, i) => !skip.includes(i)) });
const weightsOf = (net, list) => list.map(i => net.edges[i][2]);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const edgeName = (net, i) => net.edges[i][0] + net.edges[i][1];
const edgeOf = (net, a, b) => net.edges.findIndex(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));

// What a network stands for: the vertices, the numbers on the edges, their unit and their range.
const ROUTES = [
    { is: 'The network shows roads between towns, with distances in kilometres.', unit: 'km', range: [4, 28], go: 'drive' },
    { is: 'The network shows walking tracks between huts, with times in minutes.', unit: 'minutes', range: [10, 75, 5], go: 'walk' },
    { is: 'The network shows bike paths between parks, with distances in kilometres.', unit: 'km', range: [2, 15], go: 'ride' },
    { is: 'The network shows paths in a zoo, with times in minutes.', unit: 'minutes', range: [2, 14], go: 'walk' },
];
const LINKS = [
    { is: 'The network shows the lengths, in metres, of cables that could join some offices.', unit: 'm', range: [12, 60, 2], thing: 'cable' },
    { is: 'The network shows the lengths, in metres, of pipes that could join some taps.', unit: 'm', range: [10, 48, 2], thing: 'pipe' },
    { is: 'The network shows the lengths, in kilometres, of power lines that could join some towns.', unit: 'km', range: [4, 26], thing: 'power line' },
    { is: 'The network shows the lengths, in kilometres, of fibre that could join some schools.', unit: 'km', range: [2, 18], thing: 'fibre' },
];
/** A route question's network: its one shortest path has at least `least` edges. */
function route(rng, key, size, least = 2) {
    const c = rcFresh(rng, ROUTES, `s6 net ${key}`), net = network(rng, size, c.range), from = 'A', to = last(net), best = shortestPath(net, from, to);
    return best.count === 1 && best.edges.length >= least ? { c, net, from, to, best, name: best.path.join('') } : null;
}
const pathWork = (r) => `The shortest path is ${r.name}. $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$`;
/** Every path from a to b that visits no vertex twice, as lists of vertices. */
function paths(net, a, b, seen = [a]) {
    if (a === b) return [seen];
    return net.edges.flatMap(([p, q]) => (p === a ? [q] : q === a && !net.directed ? [p] : [])).filter(v => !seen.includes(v)).flatMap(v => paths(net, v, b, [...seen, v]));
}
const lengthOf = (net, path) => sum(path.slice(1).map((v, i) => net.edges[edgeOf(net, path[i], v)][2]));
/** A connector question's network and its one minimum spanning tree. */
function connector(rng, key, size) {
    const c = rcFresh(rng, LINKS, `s6 net ${key}`), net = network(rng, size, c.range), tree = spanningTree(net);
    return tree.unique ? { c, net, tree } : null;
}
const treeWork = (net, tree) => `Take the shortest edges that close no cycle. $${weightsOf(net, tree.edges).join(' + ')} = ${tree.weight}$`;

// ── Terms and diagrams ──────────────────────────────────────────────────────────
const WORDS = [
    ['a point in a network, often drawn as a dot', 'Vertex'], ['a line that joins two vertices', 'Edge'], ['the number of edges that meet at a vertex', 'Degree'],
    ['a number on an edge, such as a distance', 'Weight'], ['a network whose edges have arrows', 'Directed network'], ['a route that visits no vertex twice', 'Path'],
    ['a path that ends where it started', 'Cycle'], ['a connected network with no cycles', 'Tree'],
];
/** The same layout with a few edges left out, still in one piece. */
function thinned(rng, size, range) {
    const net = network(rng, size, range), out = without(net, ri(rng, 0, net.edges.length - 1));
    return spanningTree(out) ? out : net;
}
const bare = (net) => ({ ...net, edges: net.edges.map(([a, b]) => [a, b]) });
const ONE_WAY = { 5: 'AB AC BC BD CE DE BE', 6: 'AB AC BC BD CD CE DE DF EF' };

const TERMS = {
    Easy: [
        function word(rng) {
            const [what, right] = rcFresh(rng, WORDS, 's6 net word'), wrong = shuffled(rng, WORDS.filter(w => w[1] !== right).map(w => w[1])).slice(0, 3);
            return { ...mcq(rng, `What is the name for ${what}?`, [right, ...wrong]), worked: `${right}: ${what}` };
        },
        function countVertices(rng) {
            const net = bare(thinned(rng, rc(rng, [5, 6, 7]), [1, 9])), k = verticesOf(net).length;
            return { clue: 'How many vertices does the network have?', ...amount(k), worked: `The vertices are ${verticesOf(net).join(', ')}, which makes $${k}$`, diagram: draw(net) };
        },
        function countEdges(rng) {
            const net = bare(thinned(rng, rc(rng, [5, 6]), [1, 9]));
            return { clue: 'How many edges does the network have?', ...amount(net.edges.length), worked: `The edges are ${net.edges.map((_, i) => edgeName(net, i)).join(', ')}, which makes $${net.edges.length}$`, diagram: draw(net) };
        },
        function degreeOf(rng) {
            const net = bare(thinned(rng, rc(rng, [5, 6, 7]), [1, 9])), v = rc(rng, verticesOf(net)), k = degree(net, v);
            return { clue: `Find the degree of vertex ${v}.`, ...amount(k), worked: `The edges at ${v} are ${net.edges.flatMap((e, i) => (e[0] === v || e[1] === v ? [edgeName(net, i)] : [])).join(', ')}, which makes $${k}$`, diagram: draw(net) };
        },
        function pathLength(rng) {
            const c = rcFresh(rng, ROUTES, 's6 net along'), net = network(rng, 5, c.range), p = rc(rng, paths(net, 'A', 'E').filter(q => q.length >= 3));
            return { clue: `${c.is} Find the length of the path ${p.join('')}.`, ...amount(lengthOf(net, p), ` ${c.unit}`), worked: `$${p.slice(1).map((v, i) => net.edges[edgeOf(net, p[i], v)][2]).join(' + ')} = ${lengthOf(net, p)}$`, diagram: draw(net) };
        },
        function fromTable(rng) {
            const net = thinned(rng, 5, [3, 19]), i = ri(rng, 0, net.edges.length - 1), [a, b, w] = net.edges[i];
            return { clue: `The table shows the distances, in kilometres, along the roads between towns. How long is the road from ${a} to ${b}?`, ...amount(w, ' km'), worked: `Row ${a} meets column ${b} at $${w}$`, diagram: networkTable(net) };
        },
        function heaviest(rng) {
            const c = rcFresh(rng, ROUTES, 's6 net edge'), net = network(rng, 6, c.range), ws = net.edges.map(e => e[2]), big = rng() < 0.5, w = (big ? Math.max : Math.min)(...ws), i = ws.indexOf(w);
            return ws.lastIndexOf(w) === i ? { clue: `${c.is} Which edge has the ${big ? 'greatest' : 'least'} weight?`, ...say(edgeName(net, i)), worked: `The ${big ? 'greatest' : 'least'} weight is $${w}$, on ${edgeName(net, i)}`, diagram: draw(net) } : null;
        },
    ],
    Medium: [
        function edgesInTable(rng) {
            const net = thinned(rng, rc(rng, [5, 6]), [3, 19]);
            return { clue: 'The table shows the roads between towns, in kilometres. How many edges will its network have?', ...amount(net.edges.length), worked: `The table has $${2 * net.edges.length}$ distances, and each edge is in it twice. $${2 * net.edges.length} \\div 2 = ${net.edges.length}$`, diagram: networkTable(net) };
        },
        function drawIt(rng) {
            const net = thinned(rng, 5, [3, 19]);
            return { clue: 'The table shows the distances, in kilometres, along the roads between towns. Draw the network.', ...say('See the diagram'), worked: `The network has $${verticesOf(net).length}$ vertices and $${net.edges.length}$ edges, each with its distance`, diagram: networkTable(net), answerDiagram: draw(net) };
        },
        function missingInTable(rng) {
            const net = thinned(rng, 5, [3, 19]), t = networkTable(net), i = ri(rng, 0, net.edges.length - 1), [a, b, w] = net.edges[i], vs = verticesOf(net), row = vs.indexOf(a), col = vs.indexOf(b);
            const others = net.edges.filter((_, j) => j !== i).map(e => e[2]);
            if (others.includes(w)) return null;
            const total = sum(net.edges.map(e => e[2]));
            const rows = t.rows.map((r, y) => r.map((cell, x) => ((y === row && x === col + 1) || (y === col && x === row + 1) ? '?' : cell)));
            return { clue: `The table shows the roads between towns, in kilometres. The roads are ${n(total)} km long altogether. Find the missing distance.`, ...amount(w, ' km'), worked: `The other roads are $${others.join(' + ')} = ${total - w}$. $${total} - ${total - w} = ${w}$`, diagram: table(t.head, rows) };
        },
        function sumOfDegrees(rng) {
            const e = ri(rng, 6, 24), ask = rng() < 0.5;
            return ask
                ? { clue: `A network has ${n(e)} edges. What is the sum of the degrees of its vertices?`, ...amount(2 * e), worked: `Each edge has two ends: $2 \\times ${e} = ${2 * e}$` }
                : { clue: `The degrees of the vertices of a network add to ${n(2 * e)}. How many edges does it have?`, ...amount(e), worked: `Each edge has two ends: $${2 * e} \\div 2 = ${e}$` };
        },
        function oneWay(rng) {
            const size = rc(rng, [5, 6]), base = LAYOUTS[size][0], net = { directed: true, at: base.at, edges: ONE_WAY[size].split(' ').map(([a, b]) => (rng() < 0.35 ? [b, a] : [a, b])) }, vs = verticesOf(net), from = rc(rng, vs);
            const next = net.edges.filter(e => e[0] === from).map(e => e[1]).sort();
            return next.length ? { clue: `The arrows show one-way streets. From ${from}, which vertices can be reached along one edge?`, ...say(next.join(', ')), worked: `The arrows that leave ${from} go to ${next.join(', ')}`, diagram: draw(net) } : null;
        },
        function whichDegree(rng) {
            const net = bare(thinned(rng, rc(rng, [7, 8]), [1, 9])), vs = verticesOf(net), ds = vs.map(v => degree(net, v)), top = Math.max(...ds);
            return ds.filter(d => d === top).length === 1 ? { clue: 'Which vertex has the greatest degree, and what is its degree?', ...say(`${vs[ds.indexOf(top)]}, with degree $${top}$`), worked: `The degrees of ${vs.join(', ')} are $${ds.join('$, $')}$`, diagram: draw(net) } : null;
        },
        function whichIsPath(rng) {
            const net = bare(network(rng, 6, [1, 9])), all = paths(net, 'A', 'F').filter(p => p.length >= 4), right = rc(rng, all).join(''), vs = verticesOf(net), wrong = new Set();
            for (let i = 0; i < 60 && wrong.size < 3; i++) {
                const p = ['A', ...shuffled(rng, vs.filter(v => v !== 'A' && v !== 'F')).slice(0, 3), 'F'];
                if (p.slice(1).some((v, j) => edgeOf(net, p[j], v) < 0)) wrong.add(p.join(''));
            }
            return wrong.size === 3 ? { ...mcq(rng, 'Which of these is a path in the network from A to F?', [right, ...wrong]), worked: `Every step of ${right} runs along an edge. Each of the others has a step with no edge`, diagram: draw(net) } : null;
        },
    ],
    Hard: [
        function countPaths(rng) {
            const size = rc(rng, [5, 6]), base = LAYOUTS[size][0], net = { directed: true, at: base.at, edges: ONE_WAY[size].split(' ').map(([a, b]) => [a, b]) };
            const less = without(net, ri(rng, 0, net.edges.length - 1)), all = paths(less, 'A', last(net)).map(p => p.join(''));
            return all.length > 1 && all.length < 7 ? { clue: `The arrows show one-way streets. How many different paths are there from A to ${last(net)}?`, ...amount(all.length), worked: `They are ${all.join(', ')}, which makes $${all.length}$`, diagram: draw(less) } : null;
        },
        function everyPair(rng) {
            const k = ri(rng, 5, 14), [who, line] = rcFresh(rng, [['teams', 'game'], ['players', 'match'], ['friends', 'message']], 's6 net pairs');
            return { clue: `Each of ${n(k)} ${who} has one ${line} with every other. In a network, each of the ${who} is a vertex and each ${line} is an edge. How many edges are there?`, ...amount(k * (k - 1) / 2), worked: `Each vertex has degree $${k} - 1 = ${k - 1}$. The degrees add to $${k} \\times ${k - 1} = ${k * (k - 1)}$. $${k * (k - 1)} \\div 2 = ${k * (k - 1) / 2}$` };
        },
        function missingDegree(rng) {
            const v = ri(rng, 5, 7), ds = Array.from({ length: v }, () => ri(rng, 1, 4)), total = sum(ds);
            if (total % 2 || total / 2 < v - 1 || Math.max(...ds) >= v) return null;
            const x = ds.at(-1), rest = ds.slice(0, -1);
            return { clue: `A network has ${n(total / 2)} edges and ${n(v)} vertices. The degrees of all but one of the vertices are $${rest.join('$, $')}$. Find the degree of the last vertex.`, ...amount(x), worked: `The degrees add to $2 \\times ${total / 2} = ${total}$. The ones given add to $${rest.join(' + ')} = ${total - x}$. $${total} - ${total - x} = ${x}$` };
        },
        function inspect(rng) {
            const c = rcFresh(rng, ROUTES, 's6 net all'), net = thinned(rng, rc(rng, [6, 7]), c.range), total = sum(net.edges.map(e => e[2])), k = c.unit === 'km' ? rc(rng, [20, 25, 40, 50]) : 0;
            return k
                ? { clue: `${c.is} Every edge is inspected once, at a cost of ${cash(k)} a kilometre. Find the total cost.`, ...cashAnswer(total * k), worked: `$${net.edges.map(e => e[2]).join(' + ')} = ${total}$. $${total} \\times ${k} = ${cashTex(total * k)}$`, diagram: draw(net) }
                : { clue: `${c.is} A ranger has to inspect every edge. Find the sum of the weights.`, ...amount(total, ' minutes'), worked: `$${net.edges.map(e => e[2]).join(' + ')} = ${total}$`, diagram: draw(net) };
        },
        function impossible(rng) {
            const v = 5, good = rc(rng, [[2, 2, 2, 3, 3], [1, 2, 2, 2, 3], [2, 2, 3, 3, 4], [1, 1, 2, 2, 2], [2, 3, 3, 3, 3]]), odd = [[1, 2, 2, 3, 3], [2, 2, 2, 2, 3], [2, 3, 3, 3, 4], [1, 1, 1, 2, 2], [1, 2, 2, 2, 2], [3, 3, 3, 2, 2]].filter(d => sum(d) % 2), wrong = shuffled(rng, odd).slice(0, 3), text = (d) => `$${shuffled(rng, d).join('$, $')}$`;
            return { ...mcq(rng, `Which of these could be the degrees of the vertices of a network with ${n(v)} vertices?`, [text(good), ...wrong.map(text)]), worked: `The degrees have to add to an even number, since each edge adds $2$. Only $${good.join(' + ')} = ${sum(good)}$ is even` };
        },
        function twoLayouts(rng) {
            const net = bare(network(rng, 6, [1, 9])), i = ri(rng, 0, net.edges.length - 1), other = shuffled(rng, verticesOf(net)), pairs = other.flatMap((a, x) => other.slice(x + 1).map(b => [a, b])).filter(([a, b]) => edgeOf(net, a, b) < 0), extra = rc(rng, pairs);
            const [a, b] = net.edges[i], v = rc(rng, [a, b, ...extra]), d = degree(net, v) - (v === a || v === b ? 1 : 0) + (extra.includes(v) ? 1 : 0);
            return { clue: `In this network, the edge ${a}${b} is taken away and a new edge ${[...extra].sort().join('')} is added. What is the degree of vertex ${v} now?`, ...amount(d), worked: `Vertex ${v} starts with degree $${degree(net, v)}$. ${v === a || v === b ? `It loses ${a}${b}` : `It keeps all of its edges`}${extra.includes(v) ? ` and gains ${[...extra].sort().join('')}` : ''}, which leaves $${d}$`, diagram: draw(net) };
        },
        function betterRoute(rng) {
            const c = ROUTES[rc(rng, [0, 2])], net = network(rng, 6, c.range), two = shuffled(rng, paths(net, 'A', 'F').filter(p => p.length >= 4)).slice(0, 2), [p, q] = two.map(x => lengthOf(net, x));
            return p !== q ? { clue: `${c.is} Which is shorter, ${two[0].join('')} or ${two[1].join('')}, and by how much?`, ...say(`${two[p < q ? 0 : 1].join('')}, by $${Math.abs(p - q)}$ km`), worked: `${two[0].join('')} is $${two[0].slice(1).map((v, i) => net.edges[edgeOf(net, two[0][i], v)][2]).join(' + ')} = ${p}$. ${two[1].join('')} is $${two[1].slice(1).map((v, i) => net.edges[edgeOf(net, two[1][i], v)][2]).join(' + ')} = ${q}$. $${Math.max(p, q)} - ${Math.min(p, q)} = ${Math.abs(p - q)}$`, diagram: draw(net) } : null;
        },
    ],
};

// ── Shortest paths ──────────────────────────────────────────────────────────────
const shown = (r) => ({ diagram: draw(r.net), answerDiagram: draw(r.net, { path: [r.from, r.to] }) });
const NOT_BEST = [
    ['has a toll', 'It avoids paying a toll', 'costs'], ['is a steep dirt track', 'It is safer and easier to drive', 'conditions'], ['is often blocked by traffic', 'It can take less time', 'time'], ['floods after rain', 'It stays open in wet weather', 'weather'],
];
const SHORTEST = {
    Easy: [
        function length(rng) {
            const r = route(rng, 'short', 5);
            return r && { clue: `${r.c.is} Find the length of the shortest path from ${r.from} to ${r.to}.`, ...amount(r.best.length, ` ${r.c.unit}`), worked: pathWork(r), ...shown(r) };
        },
        function name(rng) {
            const r = route(rng, 'short name', 5);
            return r && { clue: `${r.c.is} Write down the shortest path from ${r.from} to ${r.to}.`, ...say(r.name), worked: pathWork(r), ...shown(r) };
        },
        function choose(rng) {
            const r = route(rng, 'short choice', 5);
            if (!r) return null;
            const wrong = shuffled(rng, paths(r.net, r.from, r.to).map(p => p.join('')).filter(p => p !== r.name)).slice(0, 3);
            return { ...mcq(rng, `${r.c.is} Which is the shortest path from ${r.from} to ${r.to}?`, [r.name, ...wrong]), worked: pathWork(r), ...shown(r) };
        },
        function twoWays(rng) {
            const a = ri(rng, 6, 24), b = ri(rng, 6, 24), c = ri(rng, 10, 45), [p, q, s] = rcFresh(rng, [['Ayr', 'Bega', 'Cobar'], ['Dubbo', 'Eden', 'Forbes'], ['Gosford', 'Hay', 'Inverell']], 's6 net three');
            return Math.abs(a + b - c) > 1 ? { clue: `On a made-up map, the road from ${p} to ${q} is ${n(a)} km, from ${q} to ${s} is ${n(b)} km, and from ${p} straight to ${s} is ${n(c)} km. How long is the shortest path from ${p} to ${s}?`, ...amount(Math.min(a + b, c), ' km'), worked: `Through ${q} it is $${a} + ${b} = ${a + b}$ km. The other road is $${c}$ km` } : null;
        },
        function middle(rng) {
            const r = route(rng, 'short other', 5), v = 'D';
            if (!r) return null;
            const b = shortestPath(r.net, 'A', v);
            return b.count === 1 && b.edges.length > 1 ? { clue: `${r.c.is} Find the length of the shortest path from A to ${v}.`, ...amount(b.length, ` ${r.c.unit}`), worked: `The shortest path is ${b.path.join('')}. $${weightsOf(r.net, b.edges).join(' + ')} = ${b.length}$`, diagram: draw(r.net), answerDiagram: draw(r.net, { path: ['A', v] }) } : null;
        },
        function bothWays(rng) {
            const r = route(rng, 'return', 5);
            return r && { clue: `${r.c.is} How far is it from ${r.from} to ${r.to} and back again, by the shortest path?`.replace(/How far/, r.c.unit === 'km' ? 'How far' : 'How long'), ...amount(2 * r.best.length, ` ${r.c.unit}`), worked: `The shortest path is ${r.name}, of $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$. $2 \\times ${r.best.length} = ${2 * r.best.length}$`, ...shown(r) };
        },
    ],
    Medium: [
        function length(rng) {
            const r = route(rng, 'med', rc(rng, [6, 7, 8]), 3);
            return r && { clue: `${r.c.is} Find the shortest path from ${r.from} to ${r.to}, and its length.`, ...say(`${r.name}, $${r.best.length}$ ${r.c.unit}`), worked: pathWork(r), ...shown(r) };
        },
        function saving(rng) {
            const r = route(rng, 'med saving', rc(rng, [6, 7]), 2);
            if (!r) return null;
            const p = rc(rng, paths(r.net, r.from, r.to).filter(x => x.join('') !== r.name && x.length <= 6)), L = lengthOf(r.net, p);
            return { clue: `${r.c.is} Noah takes the path ${p.join('')}. How much shorter is the shortest path from ${r.from} to ${r.to}?`, ...amount(L - r.best.length, ` ${r.c.unit}`), worked: `${p.join('')} is $${p.slice(1).map((v, i) => r.net.edges[edgeOf(r.net, p[i], v)][2]).join(' + ')} = ${L}$. The shortest path is ${r.name}, of $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$. $${L} - ${r.best.length} = ${L - r.best.length}$`, ...shown(r) };
        },
        function fromTable(rng) {
            const net = thinned(rng, 5, [3, 24]), best = shortestPath(net, 'A', 'E');
            return best.count === 1 && best.edges.length >= 2 ? { clue: 'The table shows the distances, in kilometres, along the roads between towns. Find the length of the shortest path from A to E.', ...amount(best.length, ' km'), worked: `The shortest path is ${best.path.join('')}. $${weightsOf(net, best.edges).join(' + ')} = ${best.length}$`, diagram: networkTable(net), answerDiagram: draw(net, { path: ['A', 'E'] }) } : null;
        },
        function cost(rng) {
            const r = route(rng, 'med cost', rc(rng, [6, 7]), 3), k = rc(rng, [0.5, 0.8, 1.2, 1.5, 2]);
            if (!r || r.c.unit !== 'km') return null;
            const v = Math.round(r.best.length * k * 100) / 100;
            return { clue: `${r.c.is} A courier is paid ${cash(k)} a kilometre and takes the shortest path from ${r.from} to ${r.to}. How much is the courier paid?`, ...cashAnswer(v), worked: `The shortest path is ${r.name}, of $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$ km. $${r.best.length} \\times ${k} = ${cashTex(v)}$`, ...shown(r) };
        },
        function through(rng) {
            const r = route(rng, 'med via', rc(rng, [6, 7]), 2);
            if (!r) return null;
            const v = rc(rng, verticesOf(r.net).filter(x => !r.best.path.includes(x))), a = v && shortestPath(r.net, r.from, v), b = v && shortestPath(r.net, v, r.to);
            if (!v || a.count > 1 || b.count > 1 || a.path.slice(0, -1).some(x => b.path.includes(x))) return null;
            return { clue: `${r.c.is} Find the length of the shortest path from ${r.from} to ${r.to} that goes through ${v}.`, ...amount(a.length + b.length, ` ${r.c.unit}`), worked: `${r.from} to ${v} is $${a.length}$, along ${a.path.join('')}. ${v} to ${r.to} is $${b.length}$, along ${b.path.join('')}. $${a.length} + ${b.length} = ${a.length + b.length}$`, diagram: draw(r.net) };
        },
        function notBest(rng) {
            const [why, right] = rcFresh(rng, NOT_BEST, 's6 net not best'), a = ri(rng, 12, 40), b = a + ri(rng, 3, 9);
            return { ...mcq(rng, `The shortest path between two towns is ${n(a)} km, but it ${why}. Another path is ${n(b)} km. Why might a driver choose the longer path?`, [right, 'It has the smaller weight', 'It has fewer vertices', 'It is part of every spanning tree']), worked: `The weights show distance only. ${right}` };
        },
        function speed(rng) {
            const r = route(rng, 'med speed', rc(rng, [6, 7, 8]), 3), v = rc(rng, [30, 40, 60, 80]);
            if (!r || r.c !== ROUTES[0] || (r.best.length * 60) % v) return null;
            return { clue: `${r.c.is} Find the time taken, in minutes, to drive the shortest path from ${r.from} to ${r.to} at ${n(v)} km/h.`, ...amount(r.best.length * 60 / v, ' minutes'), worked: `The shortest path is ${r.name}, of $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$ km. $${r.best.length} \\div ${v} \\times 60 = ${r.best.length * 60 / v}$`, ...shown(r) };
        },
    ],
    Hard: [
        function big(rng) {
            const r = route(rng, 'hard', rc(rng, [9, 10]), 4);
            return r && { clue: `${r.c.is} Find the shortest path from ${r.from} to ${r.to}, and its length.`, ...say(`${r.name}, $${r.best.length}$ ${r.c.unit}`), worked: pathWork(r), ...shown(r) };
        },
        function closed(rng) {
            const r = route(rng, 'closed', rc(rng, [7, 8]), 3);
            if (!r) return null;
            const i = rc(rng, r.best.edges), net = without(r.net, i), b = shortestPath(net, r.from, r.to);
            return b && b.count === 1 && b.length > r.best.length ? { clue: `${r.c.is} The edge ${edgeName(r.net, i)} is closed. How much longer does this make the shortest path from ${r.from} to ${r.to}?`, ...amount(b.length - r.best.length, ` ${r.c.unit}`), worked: `Before, ${r.name} was $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$. Now ${b.path.join('')} is $${weightsOf(net, b.edges).join(' + ')} = ${b.length}$. $${b.length} - ${r.best.length} = ${b.length - r.best.length}$`, ...shown(r) } : null;
        },
        function newRoad(rng) {
            const r = route(rng, 'new road', rc(rng, [6, 7]), 3);
            if (!r) return null;
            const best = r.best.length, save = ri(rng, 2, Math.max(3, Math.floor(best / 4))), c = r.c;
            return best - save > c.range[0] ? { clue: `${c.is} A new edge is planned straight from ${r.from} to ${r.to}. It has to beat the shortest path by at least ${n(save)} ${c.unit}. What is the greatest weight it can have?`, ...amount(best - save, ` ${c.unit}`), worked: `The shortest path is ${r.name}, of $${weightsOf(r.net, r.best.edges).join(' + ')} = ${best}$. $${best} - ${save} = ${best - save}$`, ...shown(r) } : null;
        },
        function missing(rng) {
            const r = route(rng, 'missing', rc(rng, [6, 7]), 3);
            if (!r) return null;
            const i = rc(rng, r.best.edges), w = r.net.edges[i][2], rest = weightsOf(r.net, r.best.edges.filter(j => j !== i));
            const other = shortestPath(without(r.net, i), r.from, r.to);
            // The path has to be shorter than every way round the missing edge, whatever its weight is.
            return other && other.length > r.best.length ? { clue: `${r.c.is} The shortest path from ${r.from} to ${r.to} is ${r.name}, with a length of ${n(r.best.length)} ${r.c.unit}. Find the missing weight.`, ...amount(w, ` ${r.c.unit}`), worked: `The other edges of the path add to $${rest.join(' + ')} = ${sum(rest)}$. $${r.best.length} - ${sum(rest)} = ${w}$`, diagram: draw(r.net, { hide: [i] }), answerDiagram: draw(r.net, { path: [r.from, r.to] }) } : null;
        },
        function delivery(rng) {
            const r = route(rng, 'delivery', rc(rng, [7, 8]), 3), wait = rc(rng, [5, 10, 15]), v = rc(rng, [30, 40, 60]);
            if (!r || r.c !== ROUTES[0] || (r.best.length * 60) % v) return null;
            const stops = r.best.path.length - 2, drive = r.best.length * 60 / v;
            return { clue: `${r.c.is} A van takes the shortest path from ${r.from} to ${r.to} at ${n(v)} km/h, and stops for ${n(wait)} minutes at each town on the way. How many minutes does the trip take?`, ...amount(drive + stops * wait, ' minutes'), worked: `${r.name} is $${weightsOf(r.net, r.best.edges).join(' + ')} = ${r.best.length}$ km. Driving takes $${r.best.length} \\div ${v} \\times 60 = ${drive}$ minutes. With $${stops}$ stops, $${drive} + ${stops} \\times ${wait} = ${drive + stops * wait}$`, ...shown(r) };
        },
        function tableHard(rng) {
            const net = thinned(rng, 6, [3, 24]), best = shortestPath(net, 'A', 'F');
            return best.count === 1 && best.edges.length >= 3 ? { clue: 'The table shows the distances, in kilometres, along the roads between towns. Find the shortest path from A to F, and its length.', ...say(`${best.path.join('')}, $${best.length}$ km`), worked: `The shortest path is ${best.path.join('')}. $${weightsOf(net, best.edges).join(' + ')} = ${best.length}$`, diagram: networkTable(net), answerDiagram: draw(net, { path: ['A', 'F'] }) } : null;
        },
        function toll(rng) {
            const r = route(rng, 'toll', rc(rng, [6, 7]), 3);
            if (!r || r.c.unit !== 'km') return null;
            const i = rc(rng, r.best.edges), t = rc(rng, [2, 3, 4, 5, 6]), b = shortestPath(without(r.net, i), r.from, r.to);
            if (!b || b.count > 1) return null;
            const k = 0.5, x = r.best.length * k + t, y = b.length * k;
            if (Math.abs(x - y) < 0.01) return null;
            return { clue: `${r.c.is} Driving costs ${cash(k)} a kilometre, and ${edgeName(r.net, i)} has a toll of ${cash(t)}. What is the least it can cost to go from ${r.from} to ${r.to}?`, ...cashAnswer(Math.min(x, y)), worked: `With the toll, ${r.name} costs $${r.best.length} \\times ${k} + ${t} = ${cashTex(x)}$. Without it, ${b.path.join('')} costs $${b.length} \\times ${k} = ${cashTex(y)}$. The least is $${cashTex(Math.min(x, y))}$`, diagram: draw(r.net) };
        },
    ],
};

// ── Minimum spanning trees ──────────────────────────────────────────────────────
const grown = (t) => ({ diagram: draw(t.net), answerDiagram: draw(t.net, { tree: true }) });
const SPANNING = {
    Easy: [
        function edgesInTree(rng) {
            const k = ri(rng, 6, 40), up = rng() < 0.6;
            return up
                ? { clue: `A network has ${n(k)} vertices. How many edges does a spanning tree of it have?`, ...amount(k - 1), worked: `A tree has one edge fewer than its vertices: $${k} - 1 = ${k - 1}$` }
                : { clue: `A spanning tree of a network has ${n(k - 1)} edges. How many vertices does the network have?`, ...amount(k), worked: `A tree has one edge fewer than its vertices: $${k - 1} + 1 = ${k}$` };
        },
        function least(rng) {
            const t = connector(rng, 'easy', 5);
            return t && { clue: `${t.c.is} Find the weight of the minimum spanning tree.`, ...amount(t.tree.weight, ` ${t.c.unit}`), worked: treeWork(t.net, t.tree), ...grown(t) };
        },
        function takeAway(rng) {
            const net = bare(thinned(rng, rc(rng, [5, 6, 7]), [1, 9])), v = verticesOf(net).length, e = net.edges.length;
            return { clue: 'How many edges have to be taken out of this network to leave a spanning tree?', ...amount(e - v + 1), worked: `It has $${e}$ edges and $${v}$ vertices. A tree needs $${v} - 1 = ${v - 1}$ edges. $${e} - ${v - 1} = ${e - v + 1}$`, diagram: draw(net) };
        },
        function meaning(rng) {
            const [stem, right, wrong] = rcFresh(rng, [
                ['Which statement about a spanning tree is always true?', 'It joins every vertex and has no cycles', ['It uses every edge of the network', 'It has as many edges as vertices', 'It starts and ends at the same vertex']],
                ['What does a minimum spanning tree show?', 'The least total weight that joins every vertex', ['The shortest path between two vertices', 'The fewest vertices in the network', 'The edge with the least weight']],
                ['Which problem does a minimum spanning tree solve?', 'Joining every house to a pipe with the least pipe', ['Finding the fastest drive between two towns', 'Visiting every shop and coming home', 'Counting the roads in a town']],
                ['When an edge would close a cycle, what is done with it while a minimum spanning tree is built?', 'It is left out', ['It is counted twice', 'It is always used', 'Its weight is halved']],
            ], 's6 net meaning');
            return { ...mcq(rng, stem, [right, ...wrong]), worked: right };
        },
        function first(rng) {
            const t = connector(rng, 'first', 6), k = 2;
            if (!t) return null;
            const two = t.tree.edges.slice(0, k), ws = t.net.edges.map(e => e[2]).sort((a, b) => a - b);
            return ws[1] !== ws[2] && ws[0] !== ws[1] ? { clue: `${t.c.is} A minimum spanning tree is built by taking the shortest edges first. Which two edges are taken first?`, ...say(two.map(i => edgeName(t.net, i)).join(' and ')), worked: `They have weights of $${ws[0]}$ and $${ws[1]}$, the least in the network`, diagram: draw(t.net) } : null;
        },
        function drawTree(rng) {
            const t = connector(rng, 'easy draw', 5);
            return t && { clue: `${t.c.is} Shade the edges of the minimum spanning tree.`, ...say(t.tree.edges.map(i => edgeName(t.net, i)).sort().join(', ')), worked: treeWork(t.net, t.tree), ...grown(t) };
        },
    ],
    Medium: [
        function length(rng) {
            const t = connector(rng, 'med', rc(rng, [6, 7, 8]));
            return t && { clue: `${t.c.is} Find the least length of ${t.c.thing} that joins them all.`, ...amount(t.tree.weight, ` ${t.c.unit}`), worked: treeWork(t.net, t.tree), ...grown(t) };
        },
        function cost(rng) {
            const t = connector(rng, 'med cost', rc(rng, [6, 7])), metres = t?.c.unit === 'm', k = metres ? rc(rng, [8, 12, 15, 20]) : rc(rng, [500, 800, 1200, 2000]);
            return t && { clue: `${t.c.is} ${t.c.thing[0].toUpperCase() + t.c.thing.slice(1)} costs ${cash(k)} a ${metres ? 'metre' : 'kilometre'}. Find the least cost of joining them all.`, ...cashAnswer(t.tree.weight * k), worked: `${treeWork(t.net, t.tree)}. $${t.tree.weight} \\times ${k} = ${cashTex(t.tree.weight * k)}$`, ...grown(t) };
        },
        function fromTable(rng) {
            const net = thinned(rng, 5, [4, 28]), tree = spanningTree(net);
            return tree.unique ? { clue: 'The table shows the lengths, in metres, of the cables that could join some rooms. Find the least length of cable that joins every room.', ...amount(tree.weight, ' m'), worked: treeWork(net, tree), diagram: networkTable(net), answerDiagram: draw(net, { tree: true }) } : null;
        },
        function drawTree(rng) {
            const t = connector(rng, 'med draw', rc(rng, [6, 7]));
            return t && { clue: `${t.c.is} Shade the edges of the minimum spanning tree and find its weight.`, ...amount(t.tree.weight, ` ${t.c.unit}`), worked: treeWork(t.net, t.tree), ...grown(t) };
        },
        function notUsed(rng) {
            const t = connector(rng, 'med out', 6);
            if (!t) return null;
            const out = t.net.edges.map((_, i) => i).filter(i => !t.tree.edges.includes(i)), right = rc(rng, out), wrong = shuffled(rng, t.tree.edges).slice(0, 3);
            return { ...mcq(rng, `${t.c.is} Which edge is not in the minimum spanning tree?`, [edgeName(t.net, right), ...wrong.map(i => edgeName(t.net, i))]), worked: `The tree is ${t.tree.edges.map(i => edgeName(t.net, i)).join(', ')}. Adding ${edgeName(t.net, right)} would close a cycle`, ...grown(t) };
        },
        function saved(rng) {
            const t = connector(rng, 'med saved', 6);
            if (!t) return null;
            const all = sum(t.net.edges.map(e => e[2]));
            return { clue: `${t.c.is} How much less ${t.c.thing} is used by the minimum spanning tree than by every edge?`, ...amount(all - t.tree.weight, ` ${t.c.unit}`), worked: `Every edge comes to $${all}$. The tree is $${weightsOf(t.net, t.tree.edges).join(' + ')} = ${t.tree.weight}$. $${all} - ${t.tree.weight} = ${all - t.tree.weight}$`, ...grown(t) };
        },
        function longest(rng) {
            const t = connector(rng, 'med longest', rc(rng, [6, 7]));
            if (!t) return null;
            const i = t.tree.edges.at(-1), ws = weightsOf(t.net, t.tree.edges);
            return ws.at(-1) !== ws.at(-2) ? { clue: `${t.c.is} Which edge of the minimum spanning tree has the greatest weight?`, ...say(edgeName(t.net, i)), worked: `The tree is ${t.tree.edges.map(j => edgeName(t.net, j)).join(', ')}. ${edgeName(t.net, i)} has the greatest weight, $${ws.at(-1)}$`, ...grown(t) } : null;
        },
    ],
    Hard: [
        function big(rng) {
            const t = connector(rng, 'hard', rc(rng, [9, 10]));
            return t && { clue: `${t.c.is} Find the weight of the minimum spanning tree, and how many edges it leaves out.`, ...say(`$${t.tree.weight}$ ${t.c.unit}, leaving out $${t.net.edges.length - t.tree.edges.length}$ edges`), worked: `${treeWork(t.net, t.tree)}. $${t.net.edges.length} - ${t.tree.edges.length} = ${t.net.edges.length - t.tree.edges.length}$ edges are left out`, ...grown(t) };
        },
        function forced(rng) {
            const t = connector(rng, 'forced', rc(rng, [6, 7]));
            if (!t) return null;
            const i = rc(rng, t.net.edges.map((_, j) => j).filter(j => !t.tree.edges.includes(j))), free = { ...t.net, edges: t.net.edges.map((e, j) => (j === i ? [e[0], e[1], 0] : e)) }, f = spanningTree(free), w = t.net.edges[i][2];
            if (!f.unique) return null;
            const total = f.weight + w, rest = weightsOf(t.net, f.edges.filter(j => j !== i));
            return { clue: `${t.c.is} One edge, ${edgeName(t.net, i)}, is already in place and has to be used. Find the least total length that joins them all, with ${edgeName(t.net, i)}.`, ...amount(total, ` ${t.c.unit}`), worked: `Start with ${edgeName(t.net, i)}, then take the shortest edges that close no cycle. $${w} + ${rest.join(' + ')} = ${total}$`, diagram: draw(t.net) };
        },
        function newPlace(rng) {
            const t = connector(rng, 'new place', rc(rng, [6, 7]));
            if (!t) return null;
            const vs = shuffled(rng, verticesOf(t.net)).slice(0, 3).sort(), ws = vs.map(() => step(rng, ...t.c.range)), m = Math.min(...ws), top = Math.max(...weightsOf(t.net, t.tree.edges));
            // One new edge is enough only when no second new edge could replace an edge of the tree.
            if (new Set(ws).size < 3 || [...ws].sort((a, b) => a - b)[1] <= top) return null;
            return { clue: `${t.c.is} A new vertex X is added. Its edges to ${vs[0]}, ${vs[1]} and ${vs[2]} have weights of $${ws.join('$, $').replace(/, (\$\d+)$/, ' and $1')}$. Find the weight of the new minimum spanning tree.`, ...amount(t.tree.weight + m, ` ${t.c.unit}`), worked: `The old tree is $${weightsOf(t.net, t.tree.edges).join(' + ')} = ${t.tree.weight}$. X joins it by the edge of $${m}$. $${t.tree.weight} + ${m} = ${t.tree.weight + m}$`, ...grown(t) };
        },
        function missing(rng) {
            const t = connector(rng, 'tree missing', rc(rng, [6, 7]));
            if (!t) return null;
            const i = rc(rng, t.tree.edges), w = t.net.edges[i][2], rest = weightsOf(t.net, t.tree.edges.filter(j => j !== i)), other = spanningTree(t.net, i);
            // The edge is in the tree only if every tree without it is heavier.
            return other && other.weight > t.tree.weight ? { clue: `${t.c.is} The minimum spanning tree has a weight of ${n(t.tree.weight)} ${t.c.unit}, and ${edgeName(t.net, i)} is one of its edges. Find the weight of ${edgeName(t.net, i)}.`, ...amount(w, ` ${t.c.unit}`), worked: `The other edges of the tree are $${rest.join(' + ')} = ${sum(rest)}$. $${t.tree.weight} - ${sum(rest)} = ${w}$`, diagram: draw(t.net, { hide: [i] }), answerDiagram: draw(t.net, { tree: true }) } : null;
        },
        function pathInTree(rng) {
            const t = connector(rng, 'tree path', rc(rng, [6, 7]));
            if (!t) return null;
            const to = last(t.net), best = shortestPath(t.net, 'A', to), inTree = shortestPath({ ...t.net, edges: t.tree.edges.map(i => t.net.edges[i]) }, 'A', to);
            return best.count === 1 && inTree.length > best.length ? { clue: `${t.c.is} How much longer is the way from A to ${to} along the minimum spanning tree than the shortest path?`, ...amount(inTree.length - best.length, ` ${t.c.unit}`), worked: `Along the tree, ${inTree.path.join('')} is $${inTree.length}$. The shortest path, ${best.path.join('')}, is $${weightsOf(t.net, best.edges).join(' + ')} = ${best.length}$. $${inTree.length} - ${best.length} = ${inTree.length - best.length}$`, ...grown(t) } : null;
        },
        function tableHard(rng) {
            const net = thinned(rng, 6, [4, 28]), tree = spanningTree(net), k = rc(rng, [15, 20, 25, 30]);
            return tree.unique ? { clue: `The table shows the lengths, in metres, of the pipes that could join some taps. Pipe costs ${cash(k)} a metre. Find the least cost of joining every tap.`, ...cashAnswer(tree.weight * k), worked: `${treeWork(net, tree)}. $${tree.weight} \\times ${k} = ${cashTex(tree.weight * k)}$`, diagram: networkTable(net), answerDiagram: draw(net, { tree: true }) } : null;
        },
        function budget(rng) {
            const t = connector(rng, 'tree budget', rc(rng, [7, 8])), metres = t?.c.unit === 'm', k = metres ? rc(rng, [8, 12, 15, 20]) : rc(rng, [500, 800, 1200]);
            if (!t) return null;
            const c = t.tree.weight * k, unit = metres ? 100 : 5000, b = (Math.ceil(c / unit) + ri(rng, 1, 4)) * unit;
            return { clue: `${t.c.is} The budget is ${cash(b)}, and each ${metres ? 'metre' : 'kilometre'} costs ${cash(k)}. How much is left after joining them all at the least cost?`, ...cashAnswer(b - c), worked: `${treeWork(t.net, t.tree)}. $${b} - ${t.tree.weight} \\times ${k} = ${cashTex(b - c)}$`, ...grown(t) };
        },
    ],
};

export const NETWORK_KINDS = { terms: TERMS, shortest: SHORTEST, spanning: SPANNING };
