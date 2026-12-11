// generators/exam/stage5extra.js — exam-style variants (see ./index.js for the contract).
// Stage 5 and data topics whose existing sub-ops gained exam-style wording: Variation & Rates
// of Change, Data Classification and Visualisation, Networks, Polynomials and Functions.
// Every entry is a NON-exclusive variant of an existing sub-op key (no new keys). Each fn
// returns null for a difficulty it does not cover, and the topic's own generator fills in.
// Where the existing suite pins a difficulty to one wording (see test/topics/*), that
// difficulty is left to the topic's own generator rather than duplicated here.
//
// Contract used by the tests: the clue carries every number needed to recompute the
// answer (numbers appear in the order the test reads them), and a drawn network carries
// its own degrees and edges.

import { ri, rc, polyStr, mcq } from '../genUtils.js';

const sgn = (v) => (v < 0 ? '-' : '+');
const nz = (rng, lo, hi) => { let v = 0; while (v === 0) v = ri(rng, lo, hi); return v; };
// Divisor / factor for root r: (x - r), or (x + |r|) when r is negative.
const factorTxt = (r) => (r < 0 ? `(x + ${-r})` : `(x - ${r})`);

// ── Variation & Rates of Change ──────────────────────────────────────────────
// Templates state the given values in the order (x1, y1) and then the query x2,
// so the numbers in the clue read back as [x1, y1, x2].

const DIRECT_EASY = [
    { u: 'L', t: (x1, y1, x2) => `A boat travels $${x1}$ km using $${y1}$ litres of fuel. Its fuel use varies directly with distance. How many litres does it use to travel $${x2}$ km?` },
    { u: 'L', t: (x1, y1, x2) => `A ride-on mower runs for $${x1}$ hours and uses $${y1}$ litres of fuel. Fuel use varies directly with time. How much fuel does it use in $${x2}$ hours?` },
    { u: 'L', t: (x1, y1, x2) => `In $${x1}$ hours a generator burns $${y1}$ litres of diesel. The fuel burnt varies directly with time. How many litres are burnt in $${x2}$ hours?` },
    { u: 'L', t: (x1, y1, x2) => `A delivery van travels $${x1}$ km on $${y1}$ litres of fuel. Fuel use is directly proportional to distance. Find the fuel used over $${x2}$ km.` },
    { u: 'mL', t: (x1, y1, x2) => `Printing $${x1}$ pages uses $${y1}$ mL of ink. Ink use varies directly with the number of pages. How much ink is used to print $${x2}$ pages?` },
    { u: 'kWh', t: (x1, y1, x2) => `A pool pump runs for $${x1}$ hours and uses $${y1}$ kWh of electricity. Electricity use varies directly with run time. How many kWh does it use in $${x2}$ hours?` },
];

function directEasy(rng) {
    const r = ri(rng, 2, 8), x1 = ri(rng, 2, 9);
    let x2 = ri(rng, 2, 12); if (x2 === x1) x2 = x1 + 1;
    const y1 = r * x1, ans = r * x2;
    const T = rc(rng, DIRECT_EASY);
    return {
        clue: T.t(x1, y1, x2), answer: String(ans), answerDisplay: `$${ans}$ ${T.u}`,
        worked: `$k = \\frac{${y1}}{${x1}} = ${r}$, so $${r} \\times ${x2} = ${ans}$ ${T.u}`,
    };
}

// Medium: find the constant of proportionality, with its unit, from a rate story. Order (t1, v1).
const RATE_CTX = [
    { u: 'litres per minute', t: (t1, v1) => `A tap fills a bucket at a constant rate. In $${t1}$ minutes it puts $${v1}$ litres of water into the bucket. The volume varies directly with time. Find the rate of flow in litres per minute.` },
    { u: 'boxes per minute', t: (t1, v1) => `A conveyor belt packs boxes at a steady rate. In $${t1}$ minutes it packs $${v1}$ boxes. The number of boxes varies directly with time. Find the rate in boxes per minute.` },
    { u: 'loaves per hour', t: (t1, v1) => `A bakery oven makes bread at a constant rate. In $${t1}$ hours it makes $${v1}$ loaves. The number of loaves varies directly with time. Find the rate in loaves per hour.` },
    { u: 'pages per minute', t: (t1, v1) => `A printer prints at a constant speed. In $${t1}$ minutes it prints $${v1}$ pages. The number of pages varies directly with time. Find the printing rate in pages per minute.` },
    { u: 'cups per hour', t: (t1, v1) => `A café's coffee machine makes cups at a steady pace. In $${t1}$ hours it makes $${v1}$ cups. The number of cups varies directly with time. Find the rate in cups per hour.` },
    { u: 'kilolitres per day', t: (t1, v1) => `A water pump delivers water at a fixed rate. In $${t1}$ days it delivers $${v1}$ kilolitres. The volume varies directly with time. Find the rate in kilolitres per day.` },
];

function directMedium(rng) {
    const k = ri(rng, 2, 9), t1 = rc(rng, [2, 3, 4, 5]), v1 = k * t1;
    const T = rc(rng, RATE_CTX);
    return {
        clue: T.t(t1, v1), answer: String(k), answerDisplay: `$${k}$ ${T.u}`,
        worked: `$k = \\frac{${v1}}{${t1}} = ${k}$ ${T.u}`,
    };
}

// Hard: which point lies on the direct-variation line through a given point? (four options)
const DIRECT_HARD_STEMS = [
    (x1, y1) => `The variable $y$ varies directly with $x$, and the point $(${x1}, ${y1})$ lies on the graph. Which of these points also lies on the graph?`,
    (x1, y1) => `$y$ is directly proportional to $x$. The point $(${x1}, ${y1})$ is on its graph. Which of the following points is also on the graph?`,
    (x1, y1) => `A straight line through the origin shows $y$ varying directly with $x$. It passes through $(${x1}, ${y1})$. Which point also lies on this line?`,
    (x1, y1) => `Given that $y \\propto x$ and $(${x1}, ${y1})$ satisfies the rule, which of these points also satisfies it?`,
    (x1, y1) => `The graph of $y$ against $x$ is a line through the origin passing through $(${x1}, ${y1})$. Which point also lies on the line?`,
    (x1, y1) => `If $y$ varies directly with $x$ and $x = ${x1}$ gives $y = ${y1}$, which of these pairs $(x, y)$ also fits the same rule?`,
];

function directHard(rng) {
    const k = ri(rng, 2, 6), x1 = ri(rng, 1, 6), y1 = k * x1;
    let x2 = ri(rng, 2, 9); if (x2 === x1) x2 = x1 + 1;
    const on = `$(${x2}, ${k * x2})$`;
    const off = [
        `$(${x2}, ${k * x2 + rc(rng, [-1, 1])})$`,
        `$(${x2 + 1}, ${k * x2})$`,
        `$(${x2}, ${k * (x2 + 1)})$`,
    ];
    const m = mcq(rng, rc(rng, DIRECT_HARD_STEMS)(x1, y1), [on, ...off]);
    return {
        clue: m.clue, answer: m.answer, answerDisplay: `(${m.answer}) ${on}`,
        worked: `$k = \\frac{${y1}}{${x1}} = ${k}$, so $y = ${k}x$ and only $(${x2}, ${k * x2})$ fits.`,
        noWorking: true,
    };
}

// Gears: speed × teeth is constant (inverse variation). Order (a, b, r).
const GEAR_CTX = [
    (a, b, r) => `Gear A has $${a}$ teeth and is meshed with gear B, which has $${b}$ teeth. Gear A turns at $${r}$ revolutions per minute. How fast does gear B turn, in revolutions per minute?`,
    (a, b, r) => `A bicycle's front chainring has $${a}$ teeth and the rear sprocket has $${b}$ teeth. The chainring turns at $${r}$ revolutions per minute. How many revolutions per minute does the sprocket turn?`,
    (a, b, r) => `Pulley A has $${a}$ teeth and drives pulley B, which has $${b}$ teeth. Pulley A turns at $${r}$ rpm. Find the speed of pulley B in rpm.`,
    (a, b, r) => `A pair of meshed gears has $${a}$ and $${b}$ teeth. The first gear turns at $${r}$ revolutions per minute and drives the second. How fast does the second gear turn?`,
    (a, b, r) => `The driving gear has $${a}$ teeth and meshes with a driven gear of $${b}$ teeth. The driving gear turns at $${r}$ revolutions per minute. Find the speed of the driven gear in revolutions per minute.`,
    (a, b, r) => `A gear with $${a}$ teeth drives a gear with $${b}$ teeth. The driving gear turns at $${r}$ revolutions per minute. How fast does the driven gear turn?`,
];

function inverseEasy(rng) {
    for (let tries = 0; tries < 40; tries++) {
        const a = ri(rng, 8, 30), r = ri(rng, 2, 12) * 10, k = a * r;
        const bs = [];
        for (let b = 6; b <= 40; b++) if (k % b === 0 && b !== a) bs.push(b);
        if (bs.length === 0) continue;
        const b = rc(rng, bs), ans = k / b;
        return {
            clue: `${rc(rng, GEAR_CTX)(a, b, r)} The speed varies inversely with the number of teeth.`,
            answer: String(ans), answerDisplay: `$${ans}$ rpm`,
            worked: `Speed $\\times$ teeth is constant: $${r} \\times ${a} = ${k}$, so $${k} \\div ${b} = ${ans}$ rpm`,
        };
    }
    return null;
}

// Boyle-style: P V is constant. Order (v1, p1, p2), each read back as "= n$" in the clue.
const BOYLE_CTX = [
    { u: 'cm³', t: (v1, p1, p2) => `The pressure $P$ of a fixed mass of gas varies inversely with its volume $V$. When $V = ${v1}$ cm³, $P = ${p1}$ kPa. Find $V$ when $P = ${p2}$ kPa.` },
    { u: 'mL', t: (v1, p1, p2) => `A syringe holds a fixed amount of air. The pressure $P$ is inversely proportional to the volume $V$. When $V = ${v1}$ mL, $P = ${p1}$ kPa. What is $V$ when $P = ${p2}$ kPa?` },
    { u: 'litres', t: (v1, p1, p2) => `A balloon's gas pressure varies inversely with its volume. At $V = ${v1}$ litres the pressure is $P = ${p1}$ atmospheres. Find $V$ when $P = ${p2}$ atmospheres.` },
    { u: 'L', t: (v1, p1, p2) => `Boyle's law says that, for a fixed mass of gas at constant temperature, the pressure varies inversely with the volume, so $PV$ is constant. When $V = ${v1}$ L, $P = ${p1}$ atm. Find $V$ when $P = ${p2}$ atm.` },
    { u: 'cm³', t: (v1, p1, p2) => `A sealed flask of gas has pressure inversely proportional to volume. $V = ${v1}$ and $P = ${p1}$ are measured. Calculate $V$ when $P = ${p2}$.` },
    { u: 'cm³', t: (v1, p1, p2) => `Gas in a cylinder is compressed. Its pressure $P$ varies inversely with its volume $V$: $V = ${v1}$ cm³ gives $P = ${p1}$ kPa. Find the volume when $P = ${p2}$ kPa.` },
];

function inverseMedium(rng) {
    const p1 = ri(rng, 2, 9), v1 = ri(rng, 2, 12), k = p1 * v1;
    const ps = [];
    // p2 divides k with k / p2 >= 2, so the answer is a whole volume and reads in the plural.
    for (let p = 2; p <= 24; p++) if (k % p === 0 && p !== p1 && k / p >= 2) ps.push(p);
    if (ps.length === 0) return null;
    const p2 = rc(rng, ps), v2 = k / p2;
    const T = rc(rng, BOYLE_CTX);
    return {
        clue: T.t(v1, p1, p2), answer: String(v2), answerDisplay: `$${v2}$ ${T.u}`,
        worked: `$PV = ${p1} \\times ${v1} = ${k}$, so $V = \\frac{${k}}{${p2}} = ${v2}$`,
    };
}

// Inverse square law: y = k / x². Order (x1, y1, x2).
const SQUARE_CTX = [
    (x1, y1, x2) => `At a distance of $${x1}$ m from a lamp, the brightness is $${y1}$ lux. Brightness varies inversely with the square of the distance. Find the brightness at $${x2}$ m.`,
    (x1, y1, x2) => `At $${x1}$ m from its source, a sound has an intensity of $${y1}$ units. The intensity varies inversely with the square of the distance from the source. What is the intensity at $${x2}$ m?`,
    (x1, y1, x2) => `At a distance of $${x1}$ m from a source, a radiation dose is $${y1}$ units. The dose is inversely proportional to the square of the distance. Find the dose at $${x2}$ m.`,
    (x1, y1, x2) => `At $${x1}$ m from a wifi router, the signal strength is $${y1}$. Signal strength varies inversely with the square of distance. Find the strength at $${x2}$ m.`,
    (x1, y1, x2) => `A torch's brightness at $${x1}$ m is $${y1}$ lux. Its brightness varies inversely with the square of the distance from the torch. Find the brightness at $${x2}$ m.`,
    (x1, y1, x2) => `At $${x1}$ m, light from a spotlight has intensity $${y1}$. The intensity varies inversely with the square of the distance. Calculate the intensity at $${x2}$ m.`,
];

function inverseHard(rng) {
    const x2 = rc(rng, [2, 3, 4, 5]), y2 = ri(rng, 2, 12), k = y2 * x2 * x2;
    const xs = [1, 2, 3, 4, 6, 8].filter(x => x !== x2 && k % (x * x) === 0);
    if (xs.length === 0) return null;
    const x1 = rc(rng, xs), y1 = k / (x1 * x1);
    return {
        clue: rc(rng, SQUARE_CTX)(x1, y1, x2), answer: String(y2), answerDisplay: `$${y2}$`,
        worked: `$k = ${y1} \\times ${x1}^2 = ${k}$, so $y = \\frac{${k}}{${x2}^2} = ${y2}$`,
    };
}

// ── Data Classification and Visualisation ────────────────────────────────────
// Choosing a display: a purpose matched to its graph type, with one fixed answer type.
// Only the Medium form is offered; the Easy and Hard forms are pinned to their own wording.
const GRAPH_MEDIUM = {
    correct: 'Histogram',
    wrong: ['Sector (pie) graph', 'Line graph', 'Pictogram'],
    stems: [
        'The heights of 40 students were measured to the nearest centimetre. Which graph shows how the heights are spread across class intervals of measured values?',
        'The times of 30 runners were recorded to the nearest tenth of a second. Which graph shows the frequency of these continuous times grouped into intervals?',
        'The masses of 25 school bags were weighed to the nearest tenth of a kilogram. Which graph shows how often each range of masses occurs?',
        'The lengths of 50 leaves were measured in millimetres. Which graph displays the grouped measurements as bars with no gaps between them?',
        'The distances students jumped were measured to the nearest centimetre and grouped into classes. Which graph shows the frequency in each class?',
        'The ages of 60 people at a concert were recorded and grouped into age bands. Which graph shows the frequency of each band?',
    ],
};

function graphChoiceMedium(rng) {
    const m = mcq(rng, rc(rng, GRAPH_MEDIUM.stems), [GRAPH_MEDIUM.correct, ...GRAPH_MEDIUM.wrong]);
    return {
        clue: m.clue, answer: m.answer, answerDisplay: `(${m.answer}) ${GRAPH_MEDIUM.correct}`,
        noWorking: true, worked: `${GRAPH_MEDIUM.correct} shows grouped continuous measurements as bars with no gaps.`,
    };
}

// ── Networks ─────────────────────────────────────────────────────────────────

// Havel–Hakimi: a simple graph with the given degrees (vertex i has degree deg[i]), or null.
function realise(deg) {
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
function connected(n, edges) {
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]); const stack = [0];
    while (stack.length) { const v = stack.pop(); for (const w of adj[v]) if (!seen.has(w)) { seen.add(w); stack.push(w); } }
    return seen.size === n;
}
function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

// A drawn connected network with the given degree sequence, or null.
function drawnNetwork(rng, degrees) {
    const d2 = shuffle(rng, degrees);
    const edges = realise(d2.slice());
    if (!edges || !connected(d2.length, edges)) return null;
    return { type: 'network', essential: true, degrees: d2, edges };
}

// Degree sum (Easy): the drawn network's edges are half the sum of its degrees.
function degreeSumNetwork(rng, diff) {
    if (diff !== 'Easy') return null;
    for (let tries = 0; tries < 40; tries++) {
        const n = ri(rng, 4, 6);
        const deg = Array.from({ length: n }, () => ri(rng, 1, 4));
        let sum = deg.reduce((a, b) => a + b, 0);
        if (sum % 2 !== 0) { deg[0] += 1; sum += 1; }
        const diagram = drawnNetwork(rng, deg);
        if (!diagram) continue;
        const E = sum / 2;
        return {
            clue: rc(rng, [
                'The network drawn below has junctions joined by roads. How many roads does it have?',
                'Look at the road network drawn below. Each road joins two junctions. How many roads are there in total?',
                'The network below shows junctions and the roads between them. Find the number of roads.',
                'Each road in the network drawn below joins two junctions. Count the roads altogether.',
                'A council map shows junctions linked by roads, drawn below. How many roads link the junctions?',
                'Use the drawing of the road network below to find how many roads there are. Each road has a junction at each end.',
            ]),
            answer: String(E), answerDisplay: `$${E}$`,
            worked: `Each road is counted at both of its ends, so the edges are half the sum of the degrees: $${sum} \\div 2 = ${E}$.`,
            diagram,
        };
    }
    return null;
}

// Eulerian classification of a drawn postie network (Easy): circuit, trail, or neither.
function postieNetwork(rng, diff) {
    if (diff !== 'Easy') return null;
    for (let tries = 0; tries < 60; tries++) {
        const n = ri(rng, 4, 6);
        const odd = rc(rng, [0, 2, 4]);
        const deg = [];
        for (let i = 0; i < n; i++) deg.push(i < odd ? rc(rng, [1, 3]) : rc(rng, [2, 4]));
        const diagram = drawnNetwork(rng, deg);
        if (!diagram) continue;
        const ans = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
        const why = odd === 0 ? 'Every junction has an even number of streets, so the route is an Eulerian circuit.'
            : odd === 2 ? 'Exactly two junctions have an odd number of streets, so the route is an Eulerian trail.'
                : `There are ${odd} junctions with an odd number of streets, which is more than two, so neither.`;
        return {
            clue: rc(rng, [
                'A postie must walk every street in the network drawn below exactly once. Junctions are the vertices and streets the edges. Classify the route as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.',
                'Look at the street network below. Can a postie walk every street once? Classify it as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.',
                'For the network of streets drawn below, classify the postie\'s route as an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.',
                'The postie needs to cover each street of the network below exactly once. Is this an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither?',
                'A postie\'s round is drawn below as a network of junctions and streets. Which of {{concept:Eulerian circuit}}, {{concept:Eulerian trail}} or neither describes it?',
                'Streets in the drawing below must each be walked once. Decide whether the route is an {{concept:Eulerian circuit}}, an {{concept:Eulerian trail}}, or neither.',
            ]),
            answer: ans, answerDisplay: ans, worked: why, diagram,
        };
    }
    return null;
}

// ── Polynomials ──────────────────────────────────────────────────────────────
const POLY_CTX = [
    'A profit model, in thousands of dollars, is',
    'A model for the volume of water in a tank is',
    'The height of a ball above the ground is modelled by',
    'A population model, in thousands, is',
    'The revenue of a small business is modelled by',
    'A model for the area of a garden bed is',
];

// Remainder theorem: the remainder on division by (x - r) is P(r). Easy is a quadratic with a
// positive or negative root; Medium is a cubic whose divisor may be (x + a).
function remainderEasy(rng) {
    const b = ri(rng, -5, 5), c = ri(rng, -6, 6), a = rc(rng, [-3, -2, -1, 1, 2, 3]);
    const poly = polyStr([[1, 'x^2'], [b, 'x'], [c, '']]);
    const ans = a * a + b * a + c;
    const pa = a < 0 ? `(${a})` : `${a}`;
    return {
        clue: `${rc(rng, POLY_CTX)} $P(x) = ${poly}$. Find the remainder when $P(x)$ is divided by $${factorTxt(a)}$.`,
        answer: String(ans), answerDisplay: `$${ans}$`,
        // A negative root is bracketed ("(-3)^2", not "-3^2"); a zero term is left out.
        worked: `Remainder $= P(${a}) = ${pa}^2${b ? ` ${sgn(b)} ${Math.abs(b)} \\times ${pa}` : ''}${c ? ` ${sgn(c)} ${Math.abs(c)}` : ''} = ${ans}$`,
    };
}

function remainderMedium(rng) {
    const b = ri(rng, -4, 4), c = ri(rng, -4, 4), d = ri(rng, -5, 5);
    const r = rc(rng, [-3, -2, -1, 1, 2, 3]);
    const poly = polyStr([[1, 'x^3'], [b, 'x^2'], [c, 'x'], [d, '']]);
    const ans = r ** 3 + b * r * r + c * r + d;
    return {
        clue: `${rc(rng, POLY_CTX)} $P(x) = ${poly}$. Find the remainder when $P(x)$ is divided by $${factorTxt(r)}$.`,
        answer: String(ans), answerDisplay: `$${ans}$`,
        worked: `Remainder $= P(${r}) = ${ans}$`,
    };
}

// Factor theorem: yes / no for a given factor.
function factorEasy(rng) {
    const r = rc(rng, [-3, -2, -1, 1, 2, 3]), s = ri(rng, -3, 3);
    const yes = rng() < 0.5;
    const b = s - r;
    const c = -r * s + (yes ? 0 : rc(rng, [-1, 1]));
    const poly = polyStr([[1, 'x^2'], [b, 'x'], [c, '']]);
    const val = r * r + b * r + c;
    const ans = val === 0 ? 'Yes' : 'No';
    return {
        clue: rc(rng, [
            `Decide whether $${factorTxt(r)}$ is a factor of $P(x) = ${poly}$. Answer yes or no.`,
            `Is $${factorTxt(r)}$ a factor of $P(x) = ${poly}$? Answer yes or no.`,
            `Use the factor theorem to decide if $${factorTxt(r)}$ divides $P(x) = ${poly}$ exactly. Answer yes or no.`,
            `Does $${factorTxt(r)}$ divide $P(x) = ${poly}$ with zero remainder? Answer yes or no.`,
            `State whether $${factorTxt(r)}$ is a factor of the polynomial $P(x) = ${poly}$. Answer yes or no.`,
            `Without long division, decide whether $P(x) = ${poly}$ has $${factorTxt(r)}$ as a factor. Answer yes or no.`,
        ]),
        answer: ans, answerDisplay: ans,
        worked: `$P(${r}) = ${val}$. ${val === 0 ? 'Zero remainder, so it is a factor.' : 'The remainder is not zero, so it is not a factor.'}`,
    };
}

// Factor theorem: a factor given, find the unknown coefficient k of x².
function factorMedium(rng) {
    let a, k, c;
    do {
        a = rc(rng, [-3, -2, -1, 1, 2, 3]);
        k = nz(rng, -5, 5);
        c = a * a + k * a;
    } while (c === 0);
    const cTxt = `${c < 0 ? '+' : '-'} ${Math.abs(c)}`;
    return {
        clue: rc(rng, [
            `The polynomial $P(x) = x^2 + kx ${cTxt}$ has $${factorTxt(a)}$ as a factor. Find the value of $k$.`,
            `Given that $${factorTxt(a)}$ is a factor of $x^2 + kx ${cTxt}$, find $k$.`,
            `For $P(x) = x^2 + kx ${cTxt}$, the expression $${factorTxt(a)}$ divides $P(x)$ exactly. Determine $k$.`,
            `A polynomial $x^2 + kx ${cTxt}$ is known to have a factor of $${factorTxt(a)}$. Work out the value of $k$.`,
            `If $${factorTxt(a)}$ is a factor of $P(x) = x^2 + kx ${cTxt}$, what is $k$?`,
            `Use the factor theorem to find $k$, given that $P(x) = x^2 + kx ${cTxt}$ has the factor $${factorTxt(a)}$.`,
        ]),
        answer: String(k), answerDisplay: `$k = ${k}$`,
        worked: `Since $P(${a}) = 0$: $${a * a} ${sgn(a)} ${Math.abs(a)}k ${sgn(-c)} ${Math.abs(c)} = 0$, so $k = ${k}$`,
    };
}

// ── Functions ────────────────────────────────────────────────────────────────
const MONEY_CTX = [
    (f, k) => `A hire company charges $f(x)$ dollars to hire a kayak for $x$ hours, where $f(x) = ${f}$. Find $f(${k})$.`,
    (f, k) => `A plumber charges $f(x)$ dollars for a job lasting $x$ hours, where $f(x) = ${f}$. Find $f(${k})$.`,
    (f, k) => `The cost in dollars of a mobile plan for $x$ gigabytes is $f(x) = ${f}$. Find $f(${k})$.`,
    (f, k) => `A printing shop charges $f(x)$ dollars to print $x$ posters, with $f(x) = ${f}$. Find $f(${k})$.`,
    (f, k) => `A cleaning service charges $f(x)$ dollars for $x$ rooms, given by $f(x) = ${f}$. Evaluate $f(${k})$.`,
    (f, k) => `The cost of running a stall for $x$ days is $f(x)$ dollars, where $f(x) = ${f}$. Calculate $f(${k})$.`,
];

// Linear function notation in context: evaluate f(k) for a given k.
function evaluateEasy(rng) {
    const a = ri(rng, 2, 9), b = ri(rng, 1, 20), k = ri(rng, 1, 12);
    const f = polyStr([[a, 'x'], [b, '']]);
    const ans = a * k + b;
    return {
        clue: rc(rng, MONEY_CTX)(f, k),
        answer: String(ans), answerDisplay: `$\\$${ans}$`,
        worked: `$f(${k}) = ${a} \\times ${k} ${sgn(b)} ${Math.abs(b)} = ${ans}$`,
    };
}

// Inverse: P(n) = v, find n. Linear, so one step back from the value.
const INVERSE_CTX = [
    (f, v) => `A shop's profit, in dollars, from selling $n$ items is $P(n) = ${f}$. When $P(n) = ${v}$, find $n$.`,
    (f, v) => `A club earns $P(n)$ dollars from $n$ memberships, where $P(n) = ${f}$. Find $n$ when $P(n) = ${v}$.`,
    (f, v) => `The net profit $P(n)$ from $n$ tours is given by $P(n) = ${f}$ dollars. Find the value of $n$ for which $P(n) = ${v}$.`,
    (f, v) => `A bakery's profit is $P(n) = ${f}$ dollars, where $n$ is the number of cakes sold. Find $n$ when $P(n) = ${v}$.`,
    (f, v) => `A farm earns $P(n)$ dollars from $n$ crates of fruit, with $P(n) = ${f}$. Find $n$ if $P(n) = ${v}$.`,
    (f, v) => `The profit from $n$ workshops is $P(n) = ${f}$ dollars. For what value of $n$ is $P(n) = ${v}$?`,
];

function evaluateMedium(rng) {
    const a = ri(rng, 2, 9), n0 = ri(rng, 3, 25), b = nz(rng, -40, 40);
    const f = polyStr([[a, 'n'], [b, '']]);
    const v = a * n0 + b;
    return {
        clue: rc(rng, INVERSE_CTX)(f, v),
        answer: String(n0), answerDisplay: `$${n0}$`,
        worked: `$${a}n ${sgn(b)} ${Math.abs(b)} = ${v}$, so $${a}n = ${v - b}$ and $n = ${n0}$`,
    };
}

// Domain and range in context (Medium): the range of a linear rule on an interval.
const RANGE_CTX = [
    'A shop models its daily sales with the rule',
    'The output of a machine, in units per hour, is modelled by',
    'A school tracks the average test score with the rule',
    'A tank of water is drained according to the rule',
    'A model for the temperature of a room is',
    'The distance a cyclist has covered is modelled by',
];

function rangeMedium(rng) {
    const a = nz(rng, -4, 4), b = ri(rng, -6, 6), lo = ri(rng, -4, 0), hi = lo + ri(rng, 3, 7);
    const v1 = a * lo + b, v2 = a * hi + b;
    const min = Math.min(v1, v2), max = Math.max(v1, v2);
    const expr = polyStr([[a, 'x'], [b, '']]);
    return {
        clue: `${rc(rng, RANGE_CTX)} $f(x) = ${expr}$ for $${lo} \\le x \\le ${hi}$. State the {{concept:range}} of $f(x)$.`,
        answer: `${min} ≤ y ≤ ${max}`, answerDisplay: `$${min} \\le y \\le ${max}$`,
        worked: `$f(${lo}) = ${v1}$ and $f(${hi}) = ${v2}$, so the range is $${min} \\le y \\le ${max}$.`,
    };
}

// ── Exported entries ─────────────────────────────────────────────────────────
// Each fn is called as fn(rng, diff, { stage }); the tables below pick the difficulty's form.
const by = (forms) => (rng, diff) => (forms[diff] ? forms[diff](rng) : null);

export const EXAM_OPS = {
    'Variation & Rates of Change': {
        'direct-variation': {
            fn: by({ Easy: directEasy, Medium: directMedium, Hard: directHard }),
            exclusive: false,
        },
        'inverse-variation': {
            fn: by({ Easy: inverseEasy, Medium: inverseMedium, Hard: inverseHard }),
            exclusive: false,
        },
    },
    'Data Classification and Visualisation': {
        'graph-choice': {
            fn: by({ Medium: graphChoiceMedium }),
            exclusive: false,
        },
    },
    'Networks': {
        'degree-sum': {
            fn: (rng, diff) => degreeSumNetwork(rng, diff),
            exclusive: false,
        },
        'euler-trail': {
            fn: (rng, diff) => postieNetwork(rng, diff),
            exclusive: false,
        },
    },
    'Polynomials': {
        'remainder': {
            fn: by({ Easy: remainderEasy, Medium: remainderMedium }),
            exclusive: false,
        },
        'factor-theorem': {
            fn: by({ Easy: factorEasy, Medium: factorMedium }),
            exclusive: false,
        },
    },
    'Functions': {
        'evaluate': {
            fn: by({ Easy: evaluateEasy, Medium: evaluateMedium }),
            exclusive: false,
        },
        'domain-range': {
            fn: by({ Medium: rangeMedium }),
            exclusive: false,
        },
    },
};
