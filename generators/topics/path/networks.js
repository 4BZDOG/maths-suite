// =============================================================
// generators/topics/path/networks.js
// Networks: degree sum, Euler's formula and Eulerian trails.
// Every sub-op is Stage 5 Path content (pathway: 'path' in SUB_OPS).
// Moved unchanged from generators/mathsQuestionGen.js (refactor step 3f).
// =============================================================

import { rc, ri } from '../../genUtils.js';
import { pickOp } from '../../shared/opPicker.js';

// ---- Networks: Euler's formula, degree sum, Eulerian trails ----
// Realise a degree sequence as a simple graph (Havel–Hakimi). Returns an edge
// list [[i,j],…] with vertex i having the requested degree, or null if the
// sequence is not graphical.
function _realiseGraph(deg) {
    const nodes = deg.map((d, i) => ({ d, i }));
    const edges = [];
    for (;;) {
        nodes.sort((a, b) => b.d - a.d);
        if (nodes[0].d === 0) return edges;
        const v = nodes[0], need = v.d;
        if (need > nodes.length - 1) return null;
        v.d = 0;
        for (let j = 1; j <= need; j++) {
            if (nodes[j].d <= 0) return null;
            nodes[j].d -= 1;
            edges.push([v.i, nodes[j].i]);
        }
    }
}

// True if the graph on n vertices with the given edges is connected.
function _graphConnected(n, edges) {
    if (n === 0) return false;
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]); const stack = [0];
    while (stack.length) { const v = stack.pop(); for (const w of adj[v]) if (!seen.has(w)) { seen.add(w); stack.push(w); } }
    return seen.size === n;
}

// Build a {type:'network'} diagram for a degree list, or undefined if the
// sequence can't be drawn as a connected simple graph.
function _networkDiagram(degrees) {
    const edges = _realiseGraph(degrees);
    if (!edges || !_graphConnected(degrees.length, edges)) return undefined;
    return { type: 'network', degrees: [...degrees], edges };
}

// Graphs where every vertex has the same degree d (V vertices, d) that can be
// drawn as connected planar graphs: E = Vd/2 stays within 3V - 6.
const EQUAL_DEGREE_GRAPHS = [[6, 3], [8, 3], [10, 3], [12, 3], [6, 4], [8, 4], [10, 4], [12, 4], [12, 5]];

// Hard Euler's formula questions beyond finding V or E (v is the draw that chose them, 0.4 to 1).
function _eulerHardExtra(rng, v, V, E, F) {
    if (v < 0.6) {
        // is a claimed (V, E, F) possible? Half the claims are off by 1 or 2 faces.
        const ok = rng() < 0.5;
        const Fc = ok ? F : Math.max(1, F + rc(rng, [-2, -1, 1, 2]));
        const yes = V - E + Fc === 2;
        const clue = rc(rng, [
            `A student says they have drawn a connected planar graph with $${V}$ vertices, $${E}$ edges and $${Fc}$ faces. Use Euler's formula to decide whether this is possible. Answer yes or no.`,
            `Could a connected planar graph have $${V}$ vertices, $${E}$ edges and $${Fc}$ faces? Check with Euler's formula and answer yes or no.`,
        ]);
        const sum = V + Fc - E;
        return { clue, answer: yes ? 'Yes' : 'No', answerDisplay: yes ? 'Yes' : 'No',
            worked: `$V + F - E = ${V} + ${Fc} - ${E} = ${sum}$${yes ? ', which is $2$, so it is possible' : `, not $2$, so it is not possible`}` };
    }
    if (v < 0.8) {
        // every vertex has the same degree: edges from the degree sum, then faces
        const [n, d] = rc(rng, EQUAL_DEGREE_GRAPHS);
        const e = n * d / 2, f = 2 - n + e;
        const clue = rc(rng, [
            `A connected planar graph has $${n}$ vertices, each of degree $${d}$. Find the number of {{concept:faces}}.`,
            `In a connected planar network, every one of the $${n}$ vertices has degree $${d}$. How many {{concept:faces}} does it have?`,
        ]);
        return { clue, answer: String(f), answerDisplay: `$${f}$`,
            worked: `Edges $= \\tfrac{1}{2}(${n} \\times ${d}) = ${e}$, so $F = 2 - ${n} + ${e} = ${f}$` };
    }
    // edges added without crossings: each new edge splits a face, so F grows by one per edge
    // a graph already at the planar limit (E = 3V - 6) takes no more edges: ask the claim instead
    if (E >= 3 * V - 6) return _eulerHardExtra(rng, 0.5, V, E, F);
    const k = Math.min(rc(rng, [1, 2, 3]), 3 * V - 6 - E);
    const clue = rc(rng, [
        `A connected planar graph has $${V}$ vertices and $${E}$ edges. Then $${k}$ more ${k === 1 ? 'edge is' : 'edges are'} drawn between existing vertices, with no edges crossing. How many {{concept:faces}} does the graph have now?`,
        `A connected planar network with $${V}$ vertices and $${E}$ edges has $${k}$ more ${k === 1 ? 'edge' : 'edges'} added between its vertices, keeping it planar. Find the new number of {{concept:faces}}.`,
    ]);
    return { clue, answer: String(F + k), answerDisplay: `$${F + k}$`,
        worked: `Now $E = ${E} + ${k} = ${E + k}$, so $F = 2 - ${V} + ${E + k} = ${F + k}$` };
}

const _classify = (odd) => (odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither');

// A degree list with `odd` odd entries that can be drawn as a connected simple
// graph, shuffled; null if none turns up in a few tries.
function _connectedDegrees(rng, n, odd) {
    for (let tries = 0; tries < 30; tries++) {
        const deg = [];
        for (let i = 0; i < n; i++) deg.push(i < odd ? rc(rng, [1, 3]) : rc(rng, [2, 4]));
        for (let i = deg.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deg[i], deg[j]] = [deg[j], deg[i]]; }
        if (_networkDiagram(deg)) return deg;
    }
    return null;
}

// Hard Eulerian trail questions beyond "edges to add for a circuit" (v is the
// draw that chose them, 0.4 to 1). Vertices are named A, B, C, … in the clue.
function _trailHardExtra(rng, v) {
    const n = ri(rng, 5, 6);
    const names = 'ABCDEF'.slice(0, n).split('');
    const nameList = `${names.slice(0, -1).map(x => `$${x}$`).join(', ')} and $${names[n - 1]}$`;
    if (v < 0.6) {
        // which two vertices must an Eulerian trail start and finish at?
        const deg = _connectedDegrees(rng, n, 2);
        if (!deg) return null;
        const ends = names.filter((_, i) => deg[i] % 2 === 1);
        const clue = rc(rng, [
            `A connected network has vertices ${nameList} with degrees $${deg.join(', ')}$ respectively. An {{concept:Eulerian trail}} uses every edge once. At which two vertices must it start and finish?`,
            `The vertices ${nameList} of a connected network have degrees $${deg.join(', ')}$ in that order. Which two vertices are the ends of any {{concept:Eulerian trail}}?`,
        ]);
        return { clue, answer: `${ends[0]} and ${ends[1]}`, answerDisplay: `$${ends[0]}$ and $${ends[1]}$`,
            worked: `$${ends[0]}$ and $${ends[1]}$ are the only odd-degree vertices, so a trail must start at one and finish at the other.` };
    }
    if (v < 0.8) {
        // least edges to add for a trail (two odd vertices may stay odd)
        const odd = rc(rng, [4, 6].filter(o => o <= n));
        const deg = _connectedDegrees(rng, n, odd);
        if (!deg) return null;
        const add = (odd - 2) / 2;
        const clue = rc(rng, [
            `A connected network has vertices of degree $${deg.join(', ')}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian trail}}? The trail does not need to finish where it starts.`,
            `A route must use every edge of a connected network once, but may finish anywhere. The vertices have degrees $${deg.join(', ')}$. Find the fewest {{concept:edges}} to add so that such a route exists.`,
        ]);
        return { clue, answer: String(add), answerDisplay: `$${add}$`,
            worked: `$${odd}$ odd-degree vertices; a trail allows $2$, and each new edge fixes $2$, so $\\tfrac{${odd} - 2}{2} = ${add}$` };
    }
    // one edge is added between two named vertices: classify the new network
    const deg = _connectedDegrees(rng, n, rc(rng, [0, 2, 2, 4]));
    if (!deg) return null;
    const i = ri(rng, 0, n - 1);
    let j = ri(rng, 0, n - 2);
    if (j >= i) j++;
    const [a, b] = i < j ? [i, j] : [j, i];
    const after = deg.map((d, k) => (k === a || k === b ? d + 1 : d));
    const odd = after.filter(d => d % 2 === 1).length;
    const ans = _classify(odd);
    const clue = rc(rng, [
        `A connected network has vertices ${nameList} with degrees $${deg.join(', ')}$ respectively. A new edge is added joining $${names[a]}$ and $${names[b]}$. Does the new network have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
        `The vertices ${nameList} of a connected network have degrees $${deg.join(', ')}$ in that order. After an edge from $${names[a]}$ to $${names[b]}$ is added, is there an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
    ]);
    return { clue, answer: ans, answerDisplay: ans,
        worked: `$${names[a]}$ and $${names[b]}$ each gain $1$, giving degrees $${after.join(', ')}$: $${odd}$ odd ⇒ ${ans}.` };
}

// Solids whose vertices and edges form a connected planar graph, so V + F - E = 2.
// [name, vertices, edges, faces]
const EULER_SOLIDS = [
    ['triangular pyramid', 4, 6, 4], ['cube', 8, 12, 6], ['rectangular prism', 8, 12, 6],
    ['triangular prism', 6, 9, 5], ['square pyramid', 5, 8, 5], ['pentagonal prism', 10, 15, 7],
    ['hexagonal prism', 12, 18, 8], ['pentagonal pyramid', 6, 10, 6], ['hexagonal pyramid', 7, 12, 7],
    ['octahedron', 6, 12, 8], ['octagonal prism', 16, 24, 10], ['heptagonal pyramid', 8, 14, 8],
];

// Easy and Medium: Euler's formula for a named solid. Easy finds the faces;
// Medium may find the vertices or the edges instead.
function _eulerSolid(rng, diff) {
    const [name, V, E, F] = rc(rng, EULER_SOLIDS);
    const ask = diff === 'Easy' ? 'F' : rc(rng, ['F', 'V', 'E']);
    if (ask === 'F') {
        return { clue: rc(rng, [
                `A ${name} has $${V}$ vertices and $${E}$ edges. Use Euler's formula to find the number of {{concept:faces}}.`,
                `The corners and edges of a ${name} form a connected planar graph with $${V}$ vertices and $${E}$ edges. Work out how many {{concept:faces}} the ${name} has.`,
                `Count the faces of a ${name} with Euler's formula: it has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}}.`,
            ]),
            answer: String(F), answerDisplay: `$${F}$`,
            worked: `$F = 2 - V + E = 2 - ${V} + ${E} = ${F}$` };
    }
    if (ask === 'V') {
        return { clue: rc(rng, [
                `A ${name} has $${E}$ edges and $${F}$ faces. Use Euler's formula to find the number of {{concept:vertices}}.`,
                `Without counting corners, use Euler's formula: a ${name} has $${E}$ edges and $${F}$ faces. Find the number of {{concept:vertices}}.`,
            ]),
            answer: String(V), answerDisplay: `$${V}$`,
            worked: `$V = 2 - F + E = 2 - ${F} + ${E} = ${V}$` };
    }
    return { clue: rc(rng, [
            `A ${name} has $${V}$ vertices and $${F}$ faces. Use Euler's formula to work out its number of {{concept:edges}}.`,
            `Use Euler's formula on a ${name}, which has $${V}$ vertices and $${F}$ faces. How many {{concept:edges}} does it have?`,
        ]),
        answer: String(E), answerDisplay: `$${E}$`,
        worked: `$E = V + F - 2 = ${V} + ${F} - 2 = ${E}$` };
}

export function genNetworks(rng, diff, allowedOps) {
    const OPS = ['euler', 'degree-sum', 'euler-trail'];
    const pool = OPS.filter(k => allowedOps.includes(k));
    if (pool.length === 0) return null;
    const op = pickOp(rng, pool);

    if (op === 'euler') {
        // V + F - E = 2 for a connected planar graph. A simple connected planar
        // graph with V >= 3 has V - 1 <= E <= 3V - 6 (K5 has 10 edges and is not
        // planar), so every drawn (V, E) pair must sit inside that band.
        const V = ri(rng, 4, diff === 'Easy' ? 7 : 10);
        const eLo = V - 1 + (diff === 'Easy' ? 1 : 2);
        const eHi = Math.min(V + (diff === 'Hard' ? 8 : 5), 3 * V - 6);
        const E = ri(rng, eLo, eHi);
        const F = 2 - V + E;
        // Hard rearranges the formula (find V or E), checks a claimed graph, finds
        // the edges from equal degrees first, or adds edges; Easy and Medium find F.
        if (diff === 'Hard') {
            const v = rng();
            if (v >= 0.4) return _eulerHardExtra(rng, v, V, E, F);
        } else {
            // Easy: 40% a named solid. Medium: 30% a named solid, 30% the faces
            // inside the graph (the outside region is not counted).
            const v = rng();
            if (v < (diff === 'Easy' ? 0.4 : 0.3)) return _eulerSolid(rng, diff);
            if (diff === 'Medium' && v < 0.6) {
                return { clue: rc(rng, [
                        `A connected planar graph has $${V}$ vertices and $${E}$ edges. How many of its {{concept:faces}} are enclosed, not counting the outside region?`,
                        `A connected planar network with $${V}$ vertices and $${E}$ edges is drawn with no edges crossing. Not counting the outside region, how many enclosed {{concept:faces}} are there?`,
                        `Euler's formula counts the outside region as a face. A connected planar graph has $${V}$ vertices and $${E}$ edges. How many {{concept:faces}} does it have, not counting the outside region?`,
                    ]),
                    answer: String(F - 1), answerDisplay: `$${F - 1}$`,
                    worked: `$F = 2 - ${V} + ${E} = ${F}$, and one face is the outside region, so $${F} - 1 = ${F - 1}$` };
            }
        }
        const ask = diff === 'Hard' ? rc(rng, ['V', 'E']) : 'F';
        // Each ask has several wordings (numbers stay in the same order, so the
        // clue still reads as V/E, E/F or V/F for each ask).
        if (ask === 'V') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${E}$ edges and $${F}$ faces. Use Euler's formula to find the number of {{concept:vertices}}.`,
                    `A connected planar network has $${E}$ edges and $${F}$ faces. Find the number of {{concept:vertices}}.`,
                    `For a connected planar graph with $${E}$ edges and $${F}$ faces, use Euler's formula to calculate the number of {{concept:vertices}}.`,
                    `A road map is drawn as a connected planar graph with $${E}$ edges and $${F}$ faces, counting the outside region. Find the number of {{concept:vertices}}.`,
                ]),
                answer: String(V), answerDisplay: `$${V}$`,
                worked: `$V = 2 - F + E = 2 - ${F} + ${E} = ${V}$` };
        }
        if (ask === 'E') {
            return { clue: rc(rng, [
                    `A connected planar graph has $${V}$ vertices and $${F}$ faces. Use Euler's formula to find the number of {{concept:edges}}.`,
                    `A connected planar network has $${V}$ vertices and $${F}$ faces. Find the number of {{concept:edges}}.`,
                    `For a connected planar graph with $${V}$ vertices and $${F}$ faces, calculate the number of {{concept:edges}}.`,
                    `A connected planar graph has $${V}$ vertices and divides the plane into $${F}$ faces, counting the outside region. Find the number of {{concept:edges}}.`,
                ]),
                answer: String(E), answerDisplay: `$${E}$`,
                worked: `$E = V + F - 2 = ${V} + ${F} - 2 = ${E}$` };
        }
        return { clue: rc(rng, [
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Use Euler's formula $V + F - E = 2$ to find the number of {{concept:faces}}.`,
                `A connected planar graph has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}} it has.`,
                `Euler's formula links the vertices, faces and edges of a connected planar graph. A graph has $${V}$ vertices and $${E}$ edges. Find the number of {{concept:faces}}.`,
                `For a connected planar graph with $${V}$ vertices and $${E}$ edges, use $V + F - E = 2$ to find the number of {{concept:faces}}.`,
                `A planar graph is connected and has $${V}$ vertices and $${E}$ edges. Calculate the number of {{concept:faces}}.`,
                `A connected planar network has $${V}$ vertices and $${E}$ edges. Calculate how many {{concept:faces}} it has.`,
                `A connected planar graph with $${V}$ vertices and $${E}$ edges has how many {{concept:faces}}? Use Euler's formula.`,
            ]),
            answer: String(F), answerDisplay: `$${F}$`,
            worked: `$F = 2 - V + E = 2 - ${V} + ${E} = ${F}$` };
    }

    if (op === 'degree-sum') {
        // sum of degrees = 2 × edges (handshaking lemma)
        const n = diff === 'Easy' ? 4 : diff === 'Medium' ? 5 : 6;
        const degrees = Array.from({ length: n }, () => ri(rng, 1, 5));
        let sum = degrees.reduce((a, b) => a + b, 0);
        if (sum % 2 !== 0) { degrees[0] += 1; sum += 1; }   // even sum ⇒ whole edges
        // Easy gives the edge count directly (3-16 gives 14 distinct questions).
        const E = diff === 'Easy' ? ri(rng, 3, 16) : sum / 2;
        if (diff === 'Easy') {
            return { clue: rc(rng, [
                    `A network has $${E}$ edges. What is the {{concept:sum of the degrees}} of all its vertices?`,
                    `A network has $${E}$ edges. Find the {{concept:sum of the degrees}} of all its vertices.`,
                    `A network contains $${E}$ edges. What is the {{concept:sum of the degrees}} of its vertices?`,
                    `Each edge joins two vertices. A network has $${E}$ edges. What is the {{concept:sum of the degrees}} of all its vertices?`,
                    `Every edge contributes to two vertex degrees. A network has $${E}$ edges. Find the {{concept:sum of the degrees}} of its vertices.`,
                    `A network has $${E}$ edges. Add up the degree of every vertex. What is the {{concept:sum of the degrees}}?`,
                ]),
                answer: String(2 * E), answerDisplay: `$${2 * E}$`,
                worked: `Sum of degrees $= 2 \\times \\text{edges} = 2 \\times ${E} = ${2 * E}$` };
        }
        // The degree list is always written out (it is the data), so each question's
        // text is unique; the drawn network is a bonus when one can be realised.
        const dgm = _networkDiagram(degrees);
        const degList = degrees.join(', ');
        const clue = dgm
            ? rc(rng, [
                `The network drawn below has vertices with degrees $${degList}$. How many {{concept:edges}} does it have?`,
                `The network drawn below has vertex degrees $${degList}$. Find the number of {{concept:edges}}.`,
                `A network is drawn below. Its vertices have degrees $${degList}$. How many {{concept:edges}} does the network have?`,
                `Look at the network drawn below, whose vertex degrees are listed as $${degList}$. How many {{concept:edges}} does it have?`,
            ])
            : rc(rng, [
                `The vertices of a network have degrees $${degList}$. How many {{concept:edges}} does the network have?`,
                `A network has vertices of degrees $${degList}$. How many {{concept:edges}} does it have?`,
                `A network has vertex degrees $${degList}$. Find the number of {{concept:edges}}.`,
                `A network with degrees $${degList}$ has how many {{concept:edges}}?`,
            ]);
        return { clue, answer: String(E), answerDisplay: `$${E}$`,
            worked: `Edges $= \\tfrac{1}{2}\\sum \\deg = \\tfrac{1}{2}(${sum}) = ${E}$`, diagram: dgm };
    }

    if (diff === 'Hard') {
        const v = rng();
        if (v >= 0.4) {
            const extra = _trailHardExtra(rng, v);
            if (extra) return extra;
        }
        // Hard is a different question from Medium's classification: how many edges
        // must be added so every vertex has even degree (an Eulerian circuit). Each
        // added edge fixes two odd vertices, so the answer is (odd vertices) / 2.
        const nH = ri(rng, 4, 6);
        const oddH = rc(rng, [2, 4]);
        const degH = [];
        for (let i = 0; i < nH; i++) degH.push(i < oddH ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
        for (let i = degH.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degH[i], degH[j]] = [degH[j], degH[i]]; }
        const addH = oddH / 2;
        const dgmH = _networkDiagram(degH);
        const listH = degH.join(', ');
        const clueH = dgmH
            ? rc(rng, [
                `The connected network drawn below has vertices of degree $${listH}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian circuit}}?`,
                `Look at the network drawn below, whose vertices have degrees $${listH}$. Find the fewest new edges needed to make every vertex even, so that an {{concept:Eulerian circuit}} exists.`,
            ])
            : rc(rng, [
                `A connected network has vertices of degree $${listH}$. What is the least number of {{concept:edges}} that must be added so that it has an {{concept:Eulerian circuit}}?`,
                `A connected network has vertices of degree $${listH}$. Find the fewest new edges needed to make every vertex even, so that an {{concept:Eulerian circuit}} exists.`,
            ]);
        return { clue: clueH, answer: String(addH), answerDisplay: `$${addH}$`,
            worked: `$${oddH}$ odd-degree vertices; each new edge joins two of them, so $\\tfrac{${oddH}}{2} = ${addH}$ edge${addH === 1 ? '' : 's'} must be added.`,
            diagram: dgmH };
    }

    // euler-trail: classify by the count of odd-degree vertices (Easy and Medium)
    const n = diff === 'Easy' ? 4 : ri(rng, 4, 6);
    const kind = rc(rng, ['circuit', 'trail', 'neither']);
    // build a degree list with the required number of odd-degree vertices
    const oddCount = kind === 'circuit' ? 0 : kind === 'trail' ? 2 : 4;
    const degrees = [];
    for (let i = 0; i < n; i++) degrees.push(i < oddCount ? ri(rng, 1, 2) * 2 - 1 : ri(rng, 1, 3) * 2);
    // shuffle
    for (let i = degrees.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [degrees[i], degrees[j]] = [degrees[j], degrees[i]]; }
    const odd = degrees.filter(d => d % 2 === 1).length;
    const ans = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
    // The degree list is always written out so each question's text is unique.
    const dgm = _networkDiagram(degrees);
    const degList = degrees.join(', ');
    const clue = dgm
        ? rc(rng, [
            `For the connected network drawn below, with vertices of degree $${degList}$, does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `The connected network drawn below has vertices of degree $${degList}$. Does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `Look at the connected network drawn below, whose vertices have degree $${degList}$. Is it an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `A connected network is drawn below, with vertices of degree $${degList}$. Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.`,
        ])
        : rc(rng, [
            `A connected network has vertices of degree $${degList}$. Does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `A connected network has vertices of degree $${degList}$. Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.`,
            `Consider a connected network with vertices of degree $${degList}$. Is it an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
            `For a connected network with vertices of degree $${degList}$, does it have an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?`,
        ]);
    return { clue, answer: ans, answerDisplay: ans,
        worked: `It has $${odd}$ odd-degree vertices ⇒ ${odd === 0 ? '0 odd ⇒ Eulerian circuit' : odd === 2 ? '2 odd ⇒ Eulerian trail' : 'more than 2 odd ⇒ neither'}.`,
        diagram: dgm };
}
