// core/networks.js
// Networks written once as data. The drawing (renderers/diagramNetwork.js), the table and the answer
// key all read the same object, so none of them can disagree.
//
//   { at: { A: [0, 1], B: [2, 0], … }, edges: [['A', 'B', 5], …], directed?: true }
//       `at` places each vertex (x to the right, y up, any unit). An edge is [from, to, weight, extra?];
//       the weight is a length, a cost or a capacity. extra: { flow, bend }.
//   { at, edges: [[1, 2, 3, { name: 'A' }], [2, 3, 0, { dummy: true }], …] }
//       a project: activities on the edges, vertices are events, a dummy takes no time.
//
// Nothing here draws or touches the DOM.

/** Neighbours of a vertex as [vertex, weight, edge index]. */
const steps = (net, v) => net.edges.flatMap(([a, b, w], i) => (a === v ? [[b, w, i]] : b === v && !net.directed ? [[a, w, i]] : []));
/** The vertices, as written in `at` (project vertices are numbers there and in the edges). */
export const verticesOf = (net) => {
    const used = net.edges.flatMap(([a, b]) => [a, b]);
    return Object.keys(net.at).map(k => used.find(v => String(v) === k) ?? k);
};

/** The shortest route: { length, path: [vertices], edges: [indices], count } with how many routes tie, or null. */
export function shortestPath(net, from, to) {
    const dist = new Map([[from, 0]]), ways = new Map([[from, 1]]), back = new Map(), done = new Set();
    for (;;) {
        const v = [...dist.keys()].filter(k => !done.has(k)).sort((p, q) => dist.get(p) - dist.get(q))[0];
        if (v === undefined) break;
        done.add(v);
        for (const [u, w, i] of steps(net, v)) {
            const d = dist.get(v) + w;
            if (!dist.has(u) || d < dist.get(u) - 1e-9) { dist.set(u, d); ways.set(u, ways.get(v)); back.set(u, [v, i]); }
            else if (!done.has(u) && Math.abs(d - dist.get(u)) < 1e-9) ways.set(u, ways.get(u) + ways.get(v));
        }
    }
    if (!dist.has(to)) return null;
    const path = [to], edges = [];
    while (path[0] !== from) { const [v, i] = back.get(path[0]); path.unshift(v); edges.unshift(i); }
    return { length: dist.get(to), path, edges, count: ways.get(to) };
}

/** A minimum spanning tree: { weight, edges: [indices in the order Kruskal's method takes them], unique }, or null when the network is in pieces. */
export function spanningTree(net, skip = -1) {
    const root = new Map(verticesOf(net).map(v => [v, v])), find = (v) => (root.get(v) === v ? v : find(root.get(v)));
    const edges = [];
    net.edges.map((e, i) => i).filter(i => i !== skip).sort((i, j) => net.edges[i][2] - net.edges[j][2] || i - j).forEach(i => {
        const [a, b] = net.edges[i], p = find(a), q = find(b);
        if (p !== q) { root.set(p, q); edges.push(i); }
    });
    if (edges.length !== root.size - 1) return null;
    const weight = edges.reduce((s, i) => s + net.edges[i][2], 0);
    if (skip >= 0) return { weight, edges };
    // Another tree is as light only if one of these edges can be done without.
    return { weight, edges, unique: edges.every(i => { const t = spanningTree(net, i); return !t || t.weight > weight; }) };
}

/** What a cut can carry: the capacities of the edges that leave `side` (the source's side). */
export const cutCapacity = (net, side) => net.edges.reduce((s, [a, b, w]) => s + (side.includes(a) && !side.includes(b) ? w : 0), 0);
/** Every edge between the two sides of a cut, whichever way it runs. */
export const cutEdges = (net, side) => net.edges.flatMap(([a, b], i) => (side.includes(a) !== side.includes(b) ? [i] : []));

/** The greatest flow: { value, flows: [per edge], side: [vertices on the source's side of a minimum cut], unique: no other cut is as small }. */
export function maxFlow(net, source, sink) {
    const flows = net.edges.map(() => 0), cap = net.edges.map(e => e[2]);
    for (;;) {
        const back = new Map([[source, null]]), queue = [source];
        while (queue.length && !back.has(sink)) {
            const v = queue.shift();
            net.edges.forEach(([a, b], i) => {
                if (a === v && !back.has(b) && flows[i] < cap[i]) { back.set(b, [v, i, 1]); queue.push(b); }
                else if (b === v && !back.has(a) && flows[i] > 0) { back.set(a, [v, i, -1]); queue.push(a); }
            });
        }
        if (!back.has(sink)) {
            // The smallest cut nearest the sink: everything that can't still send flow to it. Any other
            // smallest cut lies between that one and the one nearest the source.
            const late = new Set([sink]), wait = [sink];
            while (wait.length) { const v = wait.pop(); net.edges.forEach(([a, b], i) => { for (const [u, ok] of [[a, b === v && flows[i] < cap[i]], [b, a === v && flows[i] > 0]]) if (ok && !late.has(u)) { late.add(u); wait.push(u); } }); }
            return { value: net.edges.reduce((s, [a, b], i) => s + (b === sink ? flows[i] : a === sink ? -flows[i] : 0), 0), flows, side: [...back.keys()], unique: back.size + late.size === verticesOf(net).length };
        }
        const route = [];
        for (let v = sink; v !== source; v = back.get(v)[0]) route.push(back.get(v));
        const add = Math.min(...route.map(([, i, s]) => (s > 0 ? cap[i] - flows[i] : flows[i])));
        route.forEach(([, i, s]) => { flows[i] += s * add; });
    }
}

// ─── Projects ──────────────────────────────────────────────────────────────
/** An order of the vertices with every edge pointing forward, or null when activities wait on each other in a loop. */
export function eventOrder(net) {
    const left = new Set(verticesOf(net)), out = [];
    while (left.size) {
        const v = [...left].find(u => !net.edges.some(([a, b]) => b === u && left.has(a)));
        if (v === undefined) return null;
        left.delete(v); out.push(v);
    }
    return out;
}
/**
 * Forward and backward scans of a project. Returns { time: minimum completion time,
 *   events: Map vertex → { early, late },
 *   activities: [{ name, time, est, lst, eft, lft, float, critical, after: [names] }] in order of EST,
 *   paths: [each critical path, as activity names], edges: [critical edge indices] }.
 */
export function criticalPath(net) {
    const order = eventOrder(net);
    if (!order) return null;
    const early = new Map(), late = new Map();
    for (const v of order) early.set(v, Math.max(0, ...net.edges.filter(e => e[1] === v).map(([a, , w]) => early.get(a) + w)));
    const time = Math.max(...early.values());
    for (const v of [...order].reverse()) late.set(v, Math.min(time, ...net.edges.filter(e => e[0] === v).map(([, b, w]) => late.get(b) - w)));
    const tight = net.edges.flatMap(([a, b, w], i) => (early.get(a) + w === late.get(b) && early.get(a) === late.get(a) ? [i] : []));
    // What must be finished first: the activities that end at the start of this one, through dummies.
    const before = (v) => net.edges.flatMap(([a, b, , o = {}]) => (b !== v ? [] : o.dummy ? before(a) : [o.name]));
    const activities = net.edges.flatMap(([a, b, w, o = {}], i) => (o.dummy ? [] : [{
        name: o.name, time: w, est: early.get(a), lst: late.get(b) - w, eft: early.get(a) + w, lft: late.get(b),
        float: late.get(b) - w - early.get(a), critical: tight.includes(i), after: [...new Set(before(a))].sort(),
    }])).sort((p, q) => p.est - q.est || (p.name < q.name ? -1 : 1));
    const walk = (v) => (v === order[order.length - 1] ? [[]] : tight.filter(i => net.edges[i][0] === v).flatMap(i => walk(net.edges[i][1]).map(r => [...(net.edges[i][3]?.dummy ? [] : [net.edges[i][3].name]), ...r])));
    return { time, events: new Map(order.map(v => [v, { early: early.get(v), late: late.get(v) }])), activities, paths: walk(order[0]), edges: tight };
}

// ─── The same data as a table ─────────────────────────────────────────────
/** A table of the edges, as a `table` diagram: a grid with a dash where no edge joins two vertices. */
export function networkTable(net) {
    const vs = verticesOf(net), w = (a, b) => { const all = net.edges.filter(([p, q]) => p === a && q === b || !net.directed && p === b && q === a).map(e => e[2]); return all.length ? all.join(', ') : '–'; };
    return { type: 'table', essential: true, head: [net.directed ? 'From / to' : '', ...vs.map(String)], rows: vs.map(a => [String(a), ...vs.map(b => String(w(a, b)))]) };
}
/** The precedence table of a project; `times` adds EST, LST and float for an answer. */
export function precedenceTable(net, { unit = 'days', times = false } = {}) {
    const rows = [...criticalPath(net).activities].sort((p, q) => (p.name < q.name ? -1 : 1));
    return { type: 'table', essential: true, head: ['Activity', `Time (${unit})`, 'After', ...(times ? ['EST', 'LST', 'Float'] : [])],
        rows: rows.map(a => [a.name, String(a.time), a.after.join(', ') || '–', ...(times ? [a.est, a.lst, a.float].map(String) : [])]) };
}
