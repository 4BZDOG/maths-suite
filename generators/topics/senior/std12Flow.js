// generators/topics/senior/std12Flow.js — Year 12 Standard 2, Network flow (MST-12-S2-06): flow networks
// and their terms, the maximum flow and the minimum cut, and what a change of capacity does.
// core/networks.js finds the greatest flow. A question about "the" minimum cut is asked only when no
// other cut is as small. The source is S and the sink is T.
//   Easy   — read the network, one cut, one path
//   Medium — networks of 5 or 6 vertices, inflow and outflow, one change
//   Hard   — 6 or 7 vertices, two missing flows, which edge to upgrade

import { mcq, rc, rcFresh, ri, shuffled } from '../../genUtils.js';
import { amount, eq, hoursMinutes, merged, n, say, thin } from '../../shared/senior.js';
import { cutCapacity, maxFlow, networkTable, verticesOf } from '../../../core/networks.js';
import { placeVertices, separate } from '../../../renderers/diagramNetwork.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const LAYOUTS = {
    4: [{ at: { S: [0, 1], A: [1.8, 2.1], B: [1.8, -0.1], T: [3.6, 1] }, edges: 'SA SB AB AT BT' }],
    5: [
        { at: { S: [0, 1], A: [1.7, 2.1], B: [1.7, -0.1], C: [2.9, 1], T: [5.2, 1] }, edges: 'SA SB AC BC AT BT CT' },
        { at: { S: [0, 1], A: [1.6, 2.2], B: [1.6, -0.2], C: [3.4, 2.2], T: [4.6, 0.6] }, edges: 'SA SB AB AC BC CT BT' },
    ],
    6: [
        { at: { S: [0, 1], A: [1.7, 2.1], B: [1.7, -0.1], C: [3.5, 2.1], D: [3.5, -0.1], T: [5.2, 1] }, edges: 'SA SB AB AC AD BD DC CT DT' },
        { at: { S: [0, 1], A: [1.7, 2.3], B: [1.7, 1], C: [1.7, -0.3], D: [3.6, 1.8], E: [3.6, 0], T: [5.2, 0.9] }, edges: 'SA SB SC AD BD BE CE DT ET' },
    ],
    7: [
        { at: { S: [0, 1], A: [1.5, 2.3], B: [1.5, -0.3], C: [2.7, 1], D: [4, 2.3], E: [4, -0.3], T: [5.4, 1] }, edges: 'SA SB SC AC BC AD CD CE BE DT ET' },
    ],
};
const FLOWS = [
    { is: 'The network shows water pipes, with capacities in litres per second.', unit: ' L/s', of: 'water', range: [4, 30], many: 'litres', per: 'second' },
    { is: 'The network shows one-way roads, with capacities in cars per minute.', unit: ' cars per minute', of: 'traffic', range: [5, 40], many: 'cars', per: 'minute' },
    { is: 'The network shows data cables, with capacities in terabytes per hour.', unit: ' terabytes per hour', of: 'data', range: [3, 25], many: 'terabytes', per: 'hour' },
    { is: 'The network shows gas pipes, with capacities in cubic metres per minute.', unit: ' m³ per minute', of: 'gas', range: [10, 60, 5], many: 'cubic metres', per: 'minute' },
    { is: 'The network shows walkways at a stadium, with capacities in people per minute.', unit: ' people per minute', of: 'people', range: [20, 120, 10], many: 'people', per: 'minute' },
];
/** A network with capacities, its greatest flow, and what it stands for. Null when a side of it is idle. */
function flowNet(rng, key, size) {
    const c = rcFresh(rng, FLOWS, `s12 flow ${key}`), L = rc(rng, LAYOUTS[size]), up = rng() < 0.5, [lo, hi, s = 1] = c.range;
    const at = Object.fromEntries(Object.entries(L.at).map(([k, [x, y]]) => [k, [x, up ? y : 2 - y]])), used = [];
    const edges = L.edges.split(' ').map(([a, b]) => { let w; do w = lo + s * ri(rng, 0, Math.round((hi - lo) / s)); while (used.slice(-2).includes(w)); used.push(w); return [a, b, w]; });
    const net = { at, edges, directed: true }, max = maxFlow(net, 'S', 'T');
    return { c, net, max };
}
const draw = (net, more = {}) => ({ type: 'weighted-network', essential: true, net, ...more });
/** An edge by its two ends, in the direction of its flow: S→A. */
const nameOf = (net, i) => `${net.edges[i][0]}→${net.edges[i][1]}`;
const list = (names) => (names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const drawable = (net, side) => !!separate(placeVertices(net), side);
/** The edges a cut stops, from the source's side to the sink's, as indices. */
const across = (net, side) => net.edges.flatMap(([a, b], i) => (side.includes(a) && !side.includes(b) ? [i] : []));
const back = (net, side) => net.edges.flatMap(([a, b], i) => (!side.includes(a) && side.includes(b) ? [i] : []));
const addUp = (net, edges) => (edges.length > 1 ? `$${edges.map(i => net.edges[i][2]).join(' + ')} = ${sum(edges.map(i => net.edges[i][2]))}$` : `$${net.edges[edges[0]][2]}$`);
/** Every cut that a straight line can show. */
function cuts(net) {
    const inner = verticesOf(net).filter(v => v !== 'S' && v !== 'T'), out = [];
    for (let m = 0; m < 1 << inner.length; m++) { const side = ['S', ...inner.filter((_, i) => m >> i & 1)]; if (drawable(net, side)) out.push(side); }
    return out;
}
/** Edges written as they flow, each with a flow that keeps every vertex in balance. */
const flowing = (net, flows) => ({ ...net, edges: net.edges.map(([a, b, w], i) => [a, b, w, { flow: flows[i] }]) });
const minWork = (F) => { const e = across(F.net, F.max.side); return `The cut through ${list(e.map(i => nameOf(F.net, i)))} has a capacity of ${addUp(F.net, e)}, and a flow of $${F.max.value}$ can be sent`; };
const maxDiagram = (F) => draw(F.net, { flow: ['S', 'T'], ...(F.max.unique && drawable(F.net, F.max.side) ? { cut: { min: ['S', 'T'] } } : {}) });
const single = (F) => F.max.unique && drawable(F.net, F.max.side) && !F.net.edges.some((e, i) => F.max.flows[i] === 0);
/** Flows that pass every vertex but are not all as large as they could be. */
function someFlow(rng, F) {
    const less = { ...F.net, edges: F.net.edges.map(([a, b, w]) => [a, b, Math.max(1, Math.round(w * (0.5 + 0.5 * rng())))]) }, m = maxFlow(less, 'S', 'T');
    return m.flows.some(f => f === 0) ? null : m;
}

// ── Flow networks and terms ─────────────────────────────────────────────────────
const WORDS = [
    ['the vertex where a flow starts', 'Source'], ['the vertex where a flow ends', 'Sink'], ['the greatest amount that can flow along an edge', 'Capacity'],
    ['the total flow that enters a vertex', 'Inflow'], ['the total flow that leaves a vertex', 'Outflow'], ['a line that separates the source from the sink', 'Cut'],
    ['a network whose edges have a direction', 'Directed network'], ['an edge that is carrying its full capacity', 'Saturated edge'],
];
const TERMS = {
    Easy: [
        function word(rng) {
            const [what, w] = rcFresh(rng, WORDS, 's12 flow words'), wrong = shuffled(rng, WORDS.map(x => x[1]).filter(x => x !== w)).slice(0, 3);
            return { ...mcq(rng, `In a flow network, what is the name for ${what}?`, [w, ...wrong]), worked: `${w}: ${what}` };
        },
        function sourceOrSink(rng) {
            const F = flowNet(rng, 'ends', 5), source = rng() < 0.5;
            return { clue: `Which vertex of this flow network is the ${source ? 'source' : 'sink'}?`, ...say(source ? 'S' : 'T'), worked: source ? 'Every edge at S points away from it' : 'Every edge at T points towards it', diagram: draw(F.net) };
        },
        function edgeCapacity(rng) {
            const F = flowNet(rng, 'cap', rc(rng, [5, 6])), i = ri(rng, 0, F.net.edges.length - 1), [a, b, w] = F.net.edges[i];
            return { clue: `${F.c.is} What is the capacity of the edge from ${a} to ${b}?`, ...amount(w, F.c.unit), worked: `The number on the edge from ${a} to ${b} is $${w}$`, diagram: draw(F.net) };
        },
        function outOfSource(rng) {
            const F = flowNet(rng, 'out', rc(rng, [5, 6])), v = rc(rng, ['S', 'T']), e = F.net.edges.flatMap((x, i) => (x[v === 'S' ? 0 : 1] === v ? [i] : []));
            return { clue: `${F.c.is} Find the total capacity of the edges that ${v === 'S' ? 'leave the source, S' : 'enter the sink, T'}.`, ...amount(sum(e.map(i => F.net.edges[i][2])), F.c.unit), worked: `The edges are ${list(e.map(i => nameOf(F.net, i)))}: ${addUp(F.net, e)}`, diagram: draw(F.net) };
        },
        function balance(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow balance'), a = ri(rng, 4, 30), b = ri(rng, 4, 30), x = ri(rng, 3, a + b - 3), out = rng() < 0.5;
            return { clue: `At a vertex, flows of ${n(a)}${c.unit} and ${n(b)}${c.unit} ${out ? 'enter' : 'leave'}. One edge ${out ? 'leaving' : 'entering'} it carries ${n(x)}${c.unit}. How much does the only other edge ${out ? 'leaving' : 'entering'} it carry?`, ...amount(a + b - x, c.unit), worked: `The inflow equals the outflow. $${a} + ${b} - ${x} = ${a + b - x}$` };
        },
        function spareOnEdge(rng) {
            const F = flowNet(rng, 'spare', 5), m = someFlow(rng, F);
            if (!m) return null;
            const ok = F.net.edges.flatMap((e, i) => (m.flows[i] < e[2] ? [i] : []));
            if (!ok.length) return null;
            const i = rc(rng, ok), w = F.net.edges[i][2], f = m.flows[i];
            return { clue: `Each edge is marked with its flow, then its capacity. How much more can flow along ${nameOf(F.net, i)}?`, ...amount(w - f), worked: `${nameOf(F.net, i)} carries $${f}$ and can carry $${w}$: $${w} - ${f} = ${w - f}$`, diagram: draw(flowing(F.net, m.flows), { flow: true }) };
        },
    ],
    Medium: [
        function missingFlow(rng) {
            const F = flowNet(rng, 'miss', 6), m = someFlow(rng, F);
            if (!m) return null;
            const v = rc(rng, verticesOf(F.net).filter(x => x !== 'S' && x !== 'T')), into = F.net.edges.flatMap((e, i) => (e[1] === v ? [i] : [])), from = F.net.edges.flatMap((e, i) => (e[0] === v ? [i] : []));
            if (into.length + from.length < 3) return null;
            const side = rng() < 0.5 ? into : from, i = rc(rng, side), A = side === into ? from : into, B = side.filter(j => j !== i), at = (l) => l.map(j => m.flows[j]).join(' + ');
            return { clue: `The table shows the flow along each edge that meets the vertex ${v}. Find the missing flow.`, ...amount(m.flows[i]), worked: `The inflow equals the outflow. $${at(A)}${B.map(j => ` - ${m.flows[j]}`).join('')} = ${m.flows[i]}$`,
                diagram: { type: 'table', essential: true, head: ['Edge', ...[...into, ...from].map(j => nameOf(F.net, j))], rows: [['Flow', ...[...into, ...from].map(j => (j === i ? { q: true } : String(m.flows[j])))]] } };
        },
        function tableToEdge(rng) {
            const F = flowNet(rng, 'table', 5), v = rc(rng, verticesOf(F.net).filter(x => x !== 'S' && x !== 'T')), into = F.net.edges.flatMap((e, i) => (e[1] === v ? [i] : []));
            return { clue: `The table shows the capacities of a flow network, from the vertex on the left to the vertex at the top. Find the total capacity of the edges that enter ${v}.`, ...amount(sum(into.map(i => F.net.edges[i][2]))), worked: `Column ${v} shows ${list(into.map(i => nameOf(F.net, i)))}: ${addUp(F.net, into)}`, diagram: networkTable(F.net) };
        },
        function drawFromTable(rng) {
            const F = flowNet(rng, 'draw', rc(rng, [4, 5]));
            return { clue: 'The table shows capacities, from the vertex on the left to the vertex at the top. Draw the flow network with its arrows. How many edges does it have?', ...amount(F.net.edges.length), worked: `Each number is one edge, with its arrow from the row to the column: ${list(F.net.edges.map((_, i) => nameOf(F.net, i)))}. That is $${F.net.edges.length}$ edges`, diagram: networkTable(F.net), answerDiagram: draw(F.net) };
        },
        function totalFlow(rng) {
            const F = flowNet(rng, 'total', 6), m = someFlow(rng, F);
            if (!m) return null;
            const e = F.net.edges.flatMap((x, i) => (x[0] === 'S' ? [i] : []));
            return { clue: 'Each edge is marked with its flow, then its capacity. Find the total flow from S to T.', ...amount(m.value), worked: `Add the flows that leave S, on ${list(e.map(i => nameOf(F.net, i)))}: $${e.map(i => m.flows[i]).join(' + ')} = ${m.value}$`, diagram: draw(flowing(F.net, m.flows), { flow: true }) };
        },
        function saturated(rng) {
            const F = flowNet(rng, 'full', 6), m = F.max;
            if (m.flows.some(f => f === 0)) return null;
            const full = m.flows.flatMap((f, i) => (f === F.net.edges[i][2] ? [i] : []));
            return full.length > 1 && full.length < 6 ? { clue: 'Each edge is marked with its flow, then its capacity. Name every saturated edge.', ...say(list(full.map(i => nameOf(F.net, i)))), worked: 'On a saturated edge, the flow equals the capacity', diagram: draw(flowing(F.net, m.flows), { flow: true }) } : null;
        },
        function shareOfInflow(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow share'), v = rc(rng, ['A', 'B', 'C', 'D']), T = rc(rng, [20, 25, 40, 50, 80, 100]), a = ri(rng, 2, T / 2 - 1), b = ri(rng, 2, T / 2 - 1), x = T - a - b;
            return Number.isInteger(x / T * 100) ? { clue: `The edges that leave the vertex ${v} carry ${n(T)}${c.unit} in total. Three edges enter ${v}. Two of them carry ${n(a)} and ${n(b)}${c.unit}. What percentage of the inflow comes along the third edge?`, ...amount(x / T * 100, '%'), worked: `The inflow is also $${T}$, so the third edge carries $${T} - ${a} - ${b} = ${x}$. $\\frac{${x}}{${T}} \\times 100 = ${x / T * 100}$` } : null;
        },
        function onePath(rng) {
            const F = flowNet(rng, 'path', 6), P = [['S', 'A'], ['A', 'D'], ['D', 'T']], ix = P.map(([a, b]) => F.net.edges.findIndex(e => e[0] === a && e[1] === b));
            if (ix.includes(-1)) return null;
            const w = ix.map(i => F.net.edges[i][2]), v = Math.min(...w);
            return new Set(w).size === 3 ? { clue: `${F.c.is} Find the greatest flow along the path S to A to D to T alone.`, ...amount(v, F.c.unit), worked: `The capacities along the path are $${w.join('$, $')}$. The smallest one limits the flow: $${v}$`, diagram: draw(F.net) } : null;
        },
    ],
    Hard: [
        function twoMissing(rng) {
            const F = flowNet(rng, 'two', 6), m = someFlow(rng, F);
            if (!m || !F.net.at.D || F.net.at.E) return null;
            const f = Object.fromEntries(F.net.edges.map((e, i) => [nameOf(F.net, i).replace('→', ''), m.flows[i]])), T = m.value;
            return { clue: `A flow of ${n(T)} goes from S to T in this network. The flows are SA $= ${f.SA}$, AB $= ${f.AB}$, AD $= ${f.AD}$ and DT $= ${f.DT}$. Find the flows in SB and AC.`, ...say(`SB: $${f.SB}$, AC: $${f.AC}$`), worked: `At S, the outflow is $${T}$, so SB is $${T} - ${f.SA} = ${f.SB}$\nAt A, the inflow is $${f.SA}$\nSo AC is $${f.SA} - ${f.AB} - ${f.AD} = ${f.AC}$`, diagram: draw(F.net) };
        },
        function findError(rng) {
            const F = flowNet(rng, 'err', 5), m = someFlow(rng, F);
            if (!m) return null;
            const inner = verticesOf(F.net).filter(x => x !== 'S' && x !== 'T'), v = rc(rng, inner), i = F.net.edges.findIndex(e => e[0] === v && e[1] === 'T');
            if (i < 0) return null;
            const into = F.net.edges.flatMap((e, j) => (e[1] === v ? [j] : [])), from = F.net.edges.flatMap((e, j) => (e[0] === v ? [j] : [])), k = ri(rng, 1, 3), bad = m.flows.map((f, j) => (j === i ? f + k : f)), tot = (l) => sum(l.map(j => bad[j])), adds = (l) => (l.length > 1 ? `$${l.map(j => bad[j]).join(' + ')} = ${tot(l)}$` : `$${tot(l)}$`);
            return { clue: `The table shows the flow recorded on each edge of a network from S to T. The flow on one edge that enters T is recorded wrongly. At which vertex do the inflow and outflow not match?`, ...say(v), worked: `At ${v}, the inflow is ${adds(into)}\nThe outflow is ${adds(from)}\nAt every other vertex between S and T, they are equal`, diagram: { type: 'table', essential: true, head: ['Edge', 'Flow'], rows: bad.map((f, j) => [nameOf(F.net, j), String(f)]) } };
        },
        function drawBig(rng) {
            const F = flowNet(rng, 'big', 6), e = F.net.edges.flatMap((x, i) => (x[0] === 'S' ? [i] : [])), t = F.net.edges.flatMap((x, i) => (x[1] === 'T' ? [i] : [])), a = sum(e.map(i => F.net.edges[i][2])), b = sum(t.map(i => F.net.edges[i][2]));
            return a === b ? null : { clue: 'The table shows capacities, from the vertex on the left to the vertex at the top. Draw the flow network. Is more capacity leaving S or entering T, and by how much?', ...say(`${a > b ? 'Leaving S' : 'Entering T'}, by $${Math.abs(a - b)}$`), worked: `Leaving S: ${addUp(F.net, e)}\nEntering T: ${addUp(F.net, t)}\n$${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(a - b)}$`, diagram: networkTable(F.net), answerDiagram: draw(F.net) };
        },
        function canItCarry(rng) {
            const F = flowNet(rng, 'bound', 6), t = F.net.edges.flatMap((x, i) => (x[1] === 'T' ? [i] : [])), s = F.net.edges.flatMap((x, i) => (x[0] === 'S' ? [i] : [])), a = sum(s.map(i => F.net.edges[i][2])), b = sum(t.map(i => F.net.edges[i][2])), k = Math.min(a, b) + (F.c.range[2] ?? 1) * ri(rng, 1, 3);
            return a !== b ? { clue: `${F.c.is} Someone says that ${n(k)}${F.c.unit} can flow from S to T. Use the edges at S and at T to explain why this is impossible.`, ...say(`No more than ${n(Math.min(a, b))}${F.c.unit} can ${a < b ? 'leave S' : 'enter T'}`), worked: `Capacity leaving S: ${addUp(F.net, s)}\nCapacity entering T: ${addUp(F.net, t)}\nThe flow can't be more than the smaller of these, $${Math.min(a, b)}$`, diagram: draw(F.net) } : null;
        },
        function unknownFlows(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow unknown'), x = ri(rng, 4, 20), k = ri(rng, 2, 4), T = (k + 1) * x, a = ri(rng, 3, T - 3), v = rc(rng, ['A', 'B', 'C', 'D']);
            return { clue: `Two edges enter the vertex ${v}. One carries $${k}$ times as much as the other. The edges that leave ${v} carry ${n(a)}${c.unit} and ${n(T - a)}${c.unit}. Find the two flows that enter ${v}.`, ...say(`$${x}$ and $${k * x}$${c.unit}`), worked: `Outflow: $${a} + ${T - a} = ${T}$, so the inflow is also $${T}$\nThis is $1 + ${k} = ${k + 1}$ equal parts: $${T} \\div ${k + 1} = ${x}$\nThe flows are $${x}$ and $${k} \\times ${x} = ${k * x}$` };
        },
        function countSpare(rng) {
            const F = flowNet(rng, 'most', 6), m = someFlow(rng, F);
            if (!m) return null;
            const gap = F.net.edges.map((e, i) => e[2] - m.flows[i]), top = Math.max(...gap), i = gap.indexOf(top);
            return top > 0 && gap.filter(g => g === top).length === 1 ? { clue: 'Each edge is marked with its flow, then its capacity. Which edge has the most spare capacity, and how much is it?', ...say(`${nameOf(F.net, i)}, with $${top}$ to spare`), worked: `Spare capacity is the capacity minus the flow\n${nameOf(F.net, i)}: $${F.net.edges[i][2]} - ${m.flows[i]} = ${top}$\nEvery other edge has less than this to spare`, diagram: draw(flowing(F.net, m.flows), { flow: true }) } : null;
        },
    ],
};

// ── Maximum flow and minimum cut ────────────────────────────────────────────────
const MAXIMUM = {
    Easy: [
        function cutValue(rng) {
            const F = flowNet(rng, 'cut', rc(rng, [5, 6])), side = rc(rng, cuts(F.net).filter(s => !back(F.net, s).length && across(F.net, s).length > 1));
            if (!side) return null;
            const e = across(F.net, side);
            return { clue: `Find the capacity of the cut shown.`, ...amount(sum(e.map(i => F.net.edges[i][2]))), worked: `The cut passes through ${list(e.map(i => nameOf(F.net, i)))}: ${addUp(F.net, e)}`, diagram: draw(F.net, { cut: side }) };
        },
        function cutNames(rng) {
            const F = flowNet(rng, 'names', rc(rng, [5, 6])), side = rc(rng, cuts(F.net).filter(s => !back(F.net, s).length));
            return side && { clue: 'Name the edges that the cut passes through.', ...say(list(across(F.net, side).map(i => nameOf(F.net, i)))), worked: `The dashed line separates ${list(side)} from ${list(verticesOf(F.net).filter(v => !side.includes(v)))}`, diagram: draw(F.net, { cut: side }) };
        },
        function theorem(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow theorem'), v = c.range[0] * ri(rng, 3, 9), ask = rng() < 0.5;
            return { clue: ask ? `The minimum cut of a flow network has a capacity of ${n(v)}${c.unit}. What is the maximum flow?` : `The maximum flow through a network is ${n(v)}${c.unit}. What is the capacity of its minimum cut?`, ...amount(v, c.unit), worked: `The maximum flow always equals the capacity of the minimum cut, so it is $${v}$` };
        },
        function smallest(rng) {
            const v = shuffled(rng, Array.from({ length: 30 }, (_, i) => i + 12)).slice(0, 4), m = Math.min(...v);
            return { clue: `A flow network has cuts with capacities of $${v.slice(0, 3).join('$, $')}$ and $${v[3]}$. These are all of its cuts. What is the maximum flow?`, ...amount(m), worked: `The maximum flow equals the smallest cut, $${m}$` };
        },
        function tinyNetwork(rng) {
            const F = flowNet(rng, 'tiny', 4);
            return F.max.unique && !F.max.flows.includes(0) ? { clue: `${F.c.is} Find the maximum flow from S to T.`, ...amount(F.max.value, F.c.unit), worked: minWork(F), diagram: draw(F.net), answerDiagram: maxDiagram(F) } : null;
        },
    ],
    Medium: [
        function maximumFlow(rng) {
            const F = flowNet(rng, 'max', 5);
            return single(F) ? { clue: `${F.c.is} Find the maximum flow from S to T.`, ...amount(F.max.value, F.c.unit), worked: minWork(F), diagram: draw(F.net), answerDiagram: maxDiagram(F) } : null;
        },
        function backwardEdge(rng) {
            const F = flowNet(rng, 'back', rc(rng, [5, 6])), side = rc(rng, cuts(F.net).filter(s => back(F.net, s).length));
            if (!side) return null;
            const e = across(F.net, side), b = back(F.net, side).map(i => nameOf(F.net, i));
            return { clue: 'Find the capacity of the cut shown.', ...amount(sum(e.map(i => F.net.edges[i][2]))), worked: `${list(b)} ${b.length > 1 ? 'point' : 'points'} back to the source's side, so ${b.length > 1 ? 'they are' : 'it is'} not counted. ${list(e.map(i => nameOf(F.net, i)))}: ${addUp(F.net, e)}`, diagram: draw(F.net, { cut: side }) };
        },
        function compareCuts(rng) {
            const F = flowNet(rng, 'two cuts', 6), all = cuts(F.net).filter(s => !back(F.net, s).length && across(F.net, s).length > 1), [a, b] = shuffled(rng, all);
            if (!b) return null;
            const A = across(F.net, a), B = across(F.net, b), x = cutCapacity(F.net, a), y = cutCapacity(F.net, b), nm = (e) => list(e.map(i => nameOf(F.net, i)));
            return x !== y ? { clue: `One cut passes through ${nm(A)}. Another passes through ${nm(B)}. Which has the smaller capacity?`, ...say(`The cut through ${nm(x < y ? A : B)}`), worked: `The first is ${addUp(F.net, A)}. The second is ${addUp(F.net, B)}`, diagram: draw(F.net) } : null;
        },
        function spareInCuts(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow cuts'), s = c.range[2] ?? 1, w = shuffled(rng, Array.from({ length: 16 }, (_, i) => c.range[0] * 3 + s * i)).slice(0, 4), m = Math.min(...w), f = m - s * ri(rng, 1, Math.max(1, Math.floor(m / s / 3)));
            return { clue: `The cuts of a flow network have capacities of $${w[0]}$, $${w[1]}$, $${w[2]}$ and $${w[3]}$${c.unit}. These are all of its cuts. The flow is ${n(f)}${c.unit} now. By how much can it be increased?`, ...amount(m - f, c.unit), worked: `The maximum flow equals the smallest cut, $${m}$. $${m} - ${f} = ${m - f}$` };
        },
        function isItMaximum(rng) {
            const F = flowNet(rng, 'is max', 5), m = rng() < 0.5 ? F.max : someFlow(rng, F);
            if (!m || m.flows.includes(0) || !F.max.unique) return null;
            const yes = m.value === F.max.value, e = across(F.net, F.max.side), nm = list(e.map(i => nameOf(F.net, i)));
            return { clue: 'Each edge is marked with its flow, then its capacity. Is this the maximum flow?', ...say(yes ? 'Yes' : 'No'), worked: yes ? `The flow is $${m.value}$. The cut through ${nm} also has a capacity of ${addUp(F.net, e)}, so no more can flow` : `The flow is $${m.value}$. The smallest cut, through ${nm}, has a capacity of ${addUp(F.net, e)}, so more can flow`, diagram: draw(flowing(F.net, m.flows), { flow: true }) };
        },
        function boundFromCut(rng) {
            const F = flowNet(rng, 'bound', 6), side = rc(rng, cuts(F.net).filter(s => !back(F.net, s).length && across(F.net, s).length > 1 && cutCapacity(F.net, s) > F.max.value));
            if (!side) return null;
            const v = cutCapacity(F.net, side);
            return { ...mcq(rng, `The cut shown has a capacity of ${n(v)}. What does this say about the maximum flow?`, [`At most $${v}$`, `At least $${v}$`, `Exactly $${v}$`, 'Nothing']), worked: 'All of the flow has to pass through every cut, so the flow can\'t be more than the capacity of any cut', diagram: draw(F.net, { cut: side }) };
        },
    ],
    Hard: [
        function maximumFlow(rng) {
            const F = flowNet(rng, 'max big', rc(rng, [6, 7]));
            if (!single(F)) return null;
            const e = across(F.net, F.max.side);
            return { clue: `${F.c.is} Find the maximum flow from S to T.`, ...amount(F.max.value, F.c.unit), worked: `Look for the cut with the smallest capacity\nThrough ${list(e.map(i => nameOf(F.net, i)))}: ${addUp(F.net, e)}\nA flow of $${F.max.value}$ can be sent, so this is the maximum`, diagram: draw(F.net), answerDiagram: maxDiagram(F) };
        },
        function minimumCut(rng) {
            const F = flowNet(rng, 'min cut', rc(rng, [6, 7]));
            if (!single(F)) return null;
            const e = across(F.net, F.max.side), b = back(F.net, F.max.side).length;
            return b ? null : { clue: `Which edges does the minimum cut of this network pass through?`, ...say(list(e.map(i => nameOf(F.net, i)))), worked: `Compare the capacities of the cuts\nThe smallest is ${addUp(F.net, e)}\nNo other cut is as small, and the maximum flow is also $${F.max.value}$`, diagram: draw(F.net), answerDiagram: maxDiagram(F) };
        },
        function missingCapacity(rng) {
            const F = flowNet(rng, 'unknown', 6);
            if (!single(F)) return null;
            const e = across(F.net, F.max.side), i = rc(rng, e), rest = e.filter(j => j !== i);
            return rest.length && !back(F.net, F.max.side).length ? { clue: `The minimum cut of this network passes through ${list(e.map(j => nameOf(F.net, j)))}, and the maximum flow is ${n(F.max.value)}${F.c.unit}. Find the capacity of ${nameOf(F.net, i)}.`, ...amount(F.net.edges[i][2], F.c.unit), worked: `The minimum cut has a capacity of $${F.max.value}$\nThe other ${rest.length === 1 ? 'edge carries' : 'edges carry'} ${addUp(F.net, rest)}\n$${F.max.value} - ${sum(rest.map(j => F.net.edges[j][2]))} = ${F.net.edges[i][2]}$`, diagram: draw(F.net, { hide: [i] }) } : null;
        },
        function timeToSend(rng) {
            const F = flowNet(rng, 'time', 6), t = 10 * ri(rng, 3, 24);
            return single(F) && F.c.per === 'minute' ? { clue: `${F.c.is} What is the shortest time, in hours and minutes, for ${n(F.max.value * t)} ${F.c.many} to go from S to T?`, answer: hoursMinutes(t).replace(/\$/g, ''), answerDisplay: hoursMinutes(t), worked: `${minWork(F)}\n$${thin(F.max.value * t)} \\div ${F.max.value} = ${t}$ minutes\nThis is ${hoursMinutes(t)}`, diagram: draw(F.net), answerDiagram: maxDiagram(F) } : null;
        },
        function mostInTime(rng) {
            const c = rcFresh(rng, FLOWS.filter(f => f.per !== 'hour'), 's12 flow most'), s = c.range[2] ?? 1, w = shuffled(rng, Array.from({ length: 20 }, (_, i) => c.range[0] * 3 + s * i)).slice(0, 3), m = Math.min(...w), second = c.per === 'second', t = second ? ri(rng, 2, 9) : ri(rng, 2, 5), k = 60 * t;
            return { clue: `A flow network has exactly three cuts, with capacities of $${w[0]}$, $${w[1]}$ and $${w[2]}$${c.unit}. What is the greatest number of ${c.many} that can go from the source to the sink in ${n(t)} ${second ? 'minutes' : 'hours'}?`, ...amount(m * k, ` ${c.many}`), worked: `The maximum flow equals the smallest cut, $${m}$${c.unit}\n$${t}$ ${second ? 'minutes' : 'hours'} is $${t} \\times 60 = ${k}$ ${second ? 'seconds' : 'minutes'}\n$${m} \\times ${k} = ${thin(m * k)}$` };
        },
        function tableMax(rng) {
            const F = flowNet(rng, 'table max', 5);
            if (!single(F)) return null;
            const e = across(F.net, F.max.side);
            return { clue: 'The table shows the capacities of a flow network, from the vertex on the left to the vertex at the top. Draw the network and find the maximum flow from S to T.', ...amount(F.max.value), worked: `Draw an edge with an arrow for each number\nThe smallest cut passes through ${list(e.map(i => nameOf(F.net, i)))}: ${addUp(F.net, e)}\nA flow of $${F.max.value}$ can be sent, so this is the maximum`, diagram: networkTable(F.net), answerDiagram: maxDiagram(F) };
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const MAXIMUM_MORE = {
    Easy: [
        /** The cut that separates the source from the rest of the network: the edges that leave S. */
        function sourceCut(rng) {
            const F = flowNet(rng, 'source cut', 4), out = across(F.net, ['S']);
            if (!drawable(F.net, ['S']) || out.length < 2) return null;
            return { clue: `${F.c.is} Find the capacity of the cut shown, which separates S from the other vertices.`, ...amount(sum(out.map(i => F.net.edges[i][2])), F.c.unit), worked: `The cut passes through ${list(out.map(i => nameOf(F.net, i)))}: ${addUp(F.net, out)}`, diagram: draw(F.net, { cut: ['S'] }) };
        },
    ],
};

// ── Changes of capacity, and demand ─────────────────────────────────────────────
const changed = (net, i, w) => ({ ...net, edges: w ? net.edges.map((e, j) => (j === i ? [e[0], e[1], w] : e)) : net.edges.filter((_, j) => j !== i) });
const CHANGE = {
    Easy: [
        function meets(rng) {
            const c = rcFresh(rng, FLOWS, 's12 demand'), s = c.range[2] ?? 1, v = s * ri(rng, 15, 60), d = v + s * ri(rng, 1, 12) * rc(rng, [-1, 1]), ok = v > d;
            return { clue: `The maximum flow through a network is ${n(v)}${c.unit}. The demand at the sink is ${n(d)}${c.unit}. Is the demand met? State the spare or missing amount.`, ...say(`${ok ? 'Yes' : 'No'}, ${n(Math.abs(v - d))}${c.unit} ${ok ? 'spare' : 'short'}`), worked: `$${Math.max(v, d)} - ${Math.min(v, d)} = ${Math.abs(v - d)}$` };
        },
        function percentUsed(rng) {
            const cap = 20 * ri(rng, 2, 12), p = 5 * ri(rng, 5, 19);
            return { clue: `A pipe with a capacity of ${n(cap)} L/s carries ${n(cap * p / 100)} L/s. What percentage of its capacity is used?`, ...amount(p, '%'), worked: `$\\frac{${cap * p / 100}}{${cap}} \\times 100 = ${p}$` };
        },
        function newCut(rng) {
            const w = [ri(rng, 6, 25), ri(rng, 6, 25), ri(rng, 6, 25)], i = ri(rng, 0, 2), k = ri(rng, 3, 15), T = sum(w), nm = ['AC', 'BD', 'BE'];
            return { clue: `A cut passes through AC, BD and BE, with capacities of $${w[0]}$, $${w[1]}$ and $${w[2]}$. The capacity of ${nm[i]} is raised by $${k}$. Find the new capacity of the cut.`, ...amount(T + k), worked: `Before: $${w.join(' + ')} = ${T}$. After: $${T} + ${k} = ${T + k}$` };
        },
        function raiseWhere(rng) {
            const F = flowNet(rng, 'where', 5);
            if (!single(F)) return null;
            const inCut = across(F.net, F.max.side), rest = F.net.edges.map((_, i) => i).filter(i => !inCut.includes(i));
            return rest.length < 3 ? null : { ...mcq(rng, 'The dashed line is the minimum cut. Raising the capacity of which edge could increase the maximum flow?', [nameOf(F.net, rc(rng, inCut)), ...shuffled(rng, rest).slice(0, 3).map(i => nameOf(F.net, i))]), worked: `The flow is limited by the edges in the minimum cut: ${list(inCut.map(i => nameOf(F.net, i)))}`, diagram: draw(F.net, { cut: F.max.side }) };
        },
        function spareTotal(rng) {
            const c = rcFresh(rng, FLOWS, 's12 now'), s = c.range[2] ?? 1, v = s * ri(rng, 20, 60), f = v - s * ri(rng, 2, 15);
            return { clue: `A network can carry at most ${n(v)}${c.unit}. It now carries ${n(f)}${c.unit}. How much more can it carry?`, ...amount(v - f, c.unit), worked: `$${v} - ${f} = ${v - f}$` };
        },
    ],
    Medium: [
        function closeEdge(rng) {
            const F = flowNet(rng, 'close', 5), i = ri(rng, 0, F.net.edges.length - 1), net = changed(F.net, i, 0), m = maxFlow(net, 'S', 'T'), e = across(net, m.side);
            return single(F) && m.unique && m.value > 0 && m.value < F.max.value ? { clue: `${F.c.is} The maximum flow is ${n(F.max.value)}${F.c.unit}. Then ${nameOf(F.net, i)} is closed. Find the new maximum flow.`, ...amount(m.value, F.c.unit), worked: `Without ${nameOf(F.net, i)}, the smallest cut passes through ${list(e.map(j => nameOf(net, j)))}: ${addUp(net, e)}`, diagram: draw(F.net), answerDiagram: draw(net, { flow: ['S', 'T'] }) } : null;
        },
        function upgrade(rng) {
            const F = flowNet(rng, 'upgrade', 5);
            if (!single(F)) return null;
            const i = rc(rng, across(F.net, F.max.side)), k = (F.c.range[2] ?? 1) * ri(rng, 2, 6), net = changed(F.net, i, F.net.edges[i][2] + k), m = maxFlow(net, 'S', 'T'), e = across(net, m.side);
            return m.unique && m.value > F.max.value ? { clue: `${F.c.is} The maximum flow is ${n(F.max.value)}${F.c.unit}. The capacity of ${nameOf(F.net, i)} is raised to ${n(net.edges[i][2])}. Find the new maximum flow.`, ...amount(m.value, F.c.unit), worked: `Now the smallest cut passes through ${list(e.map(j => nameOf(net, j)))}: ${addUp(net, e)}`, diagram: draw(F.net), answerDiagram: draw(net, { flow: ['S', 'T'] }) } : null;
        },
        function noEffect(rng) {
            const F = flowNet(rng, 'useless', 6);
            if (!single(F)) return null;
            const inCut = across(F.net, F.max.side), i = rc(rng, F.net.edges.map((_, j) => j).filter(j => !inCut.includes(j))), k = (F.c.range[2] ?? 1) * ri(rng, 3, 8);
            return { clue: `The dashed line is the minimum cut, and the maximum flow is ${n(F.max.value)}${F.c.unit}. The capacity of ${nameOf(F.net, i)} is raised by $${k}$. What is the maximum flow now?`, ...amount(F.max.value, F.c.unit), worked: `${nameOf(F.net, i)} is not in the minimum cut, so the cut still has a capacity of $${F.max.value}$`, diagram: draw(F.net, { cut: F.max.side }) };
        },
        function nextCut(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow next cut'), s = c.range[2] ?? 1, a = c.range[0] * 3 + s * ri(rng, 0, 9), b = a + s * ri(rng, 2, 6), d = b + s * ri(rng, 1, 6), k = s * ri(rng, 1, 9), w = shuffled(rng, [a, b, d]), m = Math.min(a + k, b);
            return a + k !== b ? { clue: `A flow network has exactly three cuts, with capacities of $${w[0]}$, $${w[1]}$ and $${w[2]}$${c.unit}. An edge that is only in the smallest cut has its capacity raised by ${n(k)}. Find the new maximum flow.`, ...amount(m, c.unit), worked: `The smallest cut becomes $${a} + ${k} = ${a + k}$. The cuts are now $${a + k}$, $${b}$ and $${d}$, and the smallest is $${m}$` } : null;
        },
        function demandMet(rng) {
            const F = flowNet(rng, 'demand', 5), s = F.c.range[2] ?? 1, d = F.max.value + s * ri(rng, 1, 8) * rc(rng, [-1, 1]), ok = F.max.value > d;
            return single(F) && d > 0 ? { clue: `${F.c.is} The demand at T is ${n(d)}${F.c.unit}. Can the network meet it?`, ...say(`${ok ? 'Yes' : 'No'}, the maximum flow is ${n(F.max.value)}${F.c.unit}`), worked: minWork(F), diagram: draw(F.net), answerDiagram: maxDiagram(F) } : null;
        },
        function spareEdge(rng) {
            const F = flowNet(rng, 'spare max', 5);
            if (!single(F)) return null;
            const ok = F.net.edges.flatMap((e, i) => (F.max.flows[i] < e[2] ? [i] : [])), i = ok.length && rc(rng, ok), [, , w] = F.net.edges[i], f = F.max.flows[i];
            return ok.length ? { clue: `The network carries its maximum flow. Each edge is marked with its flow, then its capacity. What percentage of the capacity of ${nameOf(F.net, i)} is used, to the nearest whole number?`, ...amount(Math.round(f / w * 100), '%'), worked: `$\\frac{${f}}{${w}} \\times 100 ${Number.isInteger(f / w * 100) ? '=' : '\\approx'} ${Math.round(f / w * 100)}$`, diagram: draw(flowing(F.net, F.max.flows), { flow: true }) } : null;
        },
    ],
    Hard: [
        function whichUpgrade(rng) {
            const F = flowNet(rng, 'which', 6), k = (F.c.range[2] ?? 1) * ri(rng, 3, 6);
            if (!single(F)) return null;
            const gain = F.net.edges.map((e, i) => maxFlow(changed(F.net, i, e[2] + k), 'S', 'T').value - F.max.value), inCut = across(F.net, F.max.side), good = inCut.filter(i => gain[i] > 0), rest = shuffled(rng, gain.flatMap((g, i) => (g ? [] : [i]))).slice(0, 3);
            return good.length && rest.length === 3 ? { ...mcq(rng, `${F.c.is} One edge can have its capacity raised by $${k}$. Which one gives a greater maximum flow?`, [nameOf(F.net, good[0]), ...rest.map(i => nameOf(F.net, i))]), worked: `The minimum cut passes through ${list(inCut.map(i => nameOf(F.net, i)))}: ${addUp(F.net, inCut)}\nOnly an edge in this cut can raise the flow\nWith ${nameOf(F.net, good[0])} raised, the maximum flow is $${F.max.value + gain[good[0]]}$`, diagram: draw(F.net) } : null;
        },
        function usefulRaise(rng) {
            const F = flowNet(rng, 'useful', 6);
            if (!single(F)) return null;
            const inCut = across(F.net, F.max.side), i = rc(rng, inCut), m = maxFlow(changed(F.net, i, 9999), 'S', 'T'), g = m.value - F.max.value, big = changed(F.net, i, F.net.edges[i][2] + g), e2 = across(changed(F.net, i, 9999), m.side);
            return g > 0 && !e2.includes(i) ? { clue: `${F.c.is} The maximum flow is ${n(F.max.value)}${F.c.unit}. The capacity of ${nameOf(F.net, i)} will be raised. What is the greatest useful increase?`, ...amount(g, F.c.unit), worked: `${nameOf(F.net, i)} is in the minimum cut, so raising it raises the flow at first\nThe next limit is the cut through ${list(e2.map(j => nameOf(F.net, j)))}: ${addUp(F.net, e2)}\n$${m.value} - ${F.max.value} = ${g}$`, diagram: draw(F.net), answerDiagram: draw(big, { flow: ['S', 'T'] }) } : null;
        },
        function growingDemand(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow growing'), s = c.range[2] ?? 1, M = s * ri(rng, 40, 80), g = s * ri(rng, 2, 6), k = ri(rng, 2, 8), d = M - g * k + s * ri(rng, 1, Math.max(1, g / s - 1)), t = (M - d) / g, y = Math.floor(t) + 1;
            return d > 0 && !Number.isInteger(t) ? { clue: `The maximum flow through a network is ${n(M)}${c.unit}. The demand at the sink is ${n(d)}${c.unit} now and grows by ${n(g)}${c.unit} every year. In how many years will the network first fail to meet the demand?`, ...amount(y, ' years'), worked: `Spare capacity now: $${M} - ${d} = ${M - d}$\nThis lasts $${M - d} \\div ${g} ${eq(t, Math.round(t * 10) / 10)} ${Math.round(t * 10) / 10}$ years\nSo the demand is first too great after $${y}$ years: $${d} + ${y} \\times ${g} = ${d + y * g}$` } : null;
        },
        function closeOne(rng) {
            const F = flowNet(rng, 'loss', 6), i = ri(rng, 0, F.net.edges.length - 1), net = changed(F.net, i, 0), m = maxFlow(net, 'S', 'T'), e = across(net, m.side);
            return single(F) && m.unique && m.value > 0 && m.value < F.max.value ? { clue: `${F.c.is} By how much does the maximum flow fall if ${nameOf(F.net, i)} is closed?`, ...amount(F.max.value - m.value, F.c.unit), worked: `Before: the smallest cut is ${addUp(F.net, across(F.net, F.max.side))}\nAfter: it passes through ${list(e.map(j => nameOf(net, j)))}, with a capacity of ${addUp(net, e)}\n$${F.max.value} - ${m.value} = ${F.max.value - m.value}$`, diagram: draw(F.net), answerDiagram: draw(net, { flow: ['S', 'T'] }) } : null;
        },
        function meetDemand(rng) {
            const F = flowNet(rng, 'raise to', 5);
            if (!single(F)) return null;
            const inCut = across(F.net, F.max.side), i = rc(rng, inCut), k = (F.c.range[2] ?? 1) * ri(rng, 2, 6), D = F.max.value + k, m = maxFlow(changed(F.net, i, F.net.edges[i][2] + k), 'S', 'T');
            return m.value === D ? { clue: `${F.c.is} The demand at T is ${n(D)}${F.c.unit}. To what capacity must ${nameOf(F.net, i)} be raised so that the network just meets it?`, ...amount(F.net.edges[i][2] + k, F.c.unit), worked: `The minimum cut, through ${list(inCut.map(j => nameOf(F.net, j)))}, is ${addUp(F.net, inCut)}\nThe network is short by $${D} - ${F.max.value} = ${k}$\n${nameOf(F.net, i)} needs $${F.net.edges[i][2]} + ${k} = ${F.net.edges[i][2] + k}$`, diagram: draw(F.net), answerDiagram: draw(changed(F.net, i, F.net.edges[i][2] + k), { flow: ['S', 'T'] }) } : null;
        },
        function twoProjects(rng) {
            const F = flowNet(rng, 'projects', 5), k = (F.c.range[2] ?? 1) * ri(rng, 3, 7), [i, j] = shuffled(rng, F.net.edges.map((_, a) => a)), after = (e) => maxFlow(changed(F.net, e, F.net.edges[e][2] + k), 'S', 'T').value, a = after(i), b = after(j);
            return single(F) && a !== b ? { clue: `${F.c.is} The capacity of either ${nameOf(F.net, i)} or ${nameOf(F.net, j)} can be raised by $${k}$. Which choice gives the greater maximum flow, and what is it?`, ...say(`${nameOf(F.net, a > b ? i : j)}, with ${n(Math.max(a, b))}${F.c.unit}`), worked: `The maximum flow now is $${F.max.value}$\nWith ${nameOf(F.net, i)} raised, it is $${a}$\nWith ${nameOf(F.net, j)} raised, it is $${b}$`, diagram: draw(F.net), answerDiagram: draw(changed(F.net, a > b ? i : j, F.net.edges[a > b ? i : j][2] + k), { flow: ['S', 'T'] }) } : null;
        },
    ],
};

// Further kinds: each level has six or more, as the plan asks
const CHANGE_MORE = {
    Easy: [
        /** An edge's capacity raised by a percentage. */
        function percentUpgrade(rng) {
            const c = rcFresh(rng, FLOWS, 's12 flow upgrade'), w = 20 * ri(rng, 2, 9), p = rc(rng, [10, 20, 25, 50]), inc = w * p / 100;
            return { clue: `An edge has a capacity of ${n(w)}${c.unit}. It is upgraded to increase its capacity by $${p}\\%$. What is its new capacity?`, ...amount(w + inc, c.unit), worked: `$\\frac{${p}}{100} \\times ${w} = ${inc}$\n$${w} + ${inc} = ${w + inc}$` };
        },
    ],
};

export const FLOW_2 = { terms: TERMS, maximum: merged(MAXIMUM, MAXIMUM_MORE), capacity: merged(CHANGE, CHANGE_MORE) };

// Shared with std12Long.js
export { flowNet, draw as drawFlow, minWork, maxDiagram, single, changed, nameOf };
