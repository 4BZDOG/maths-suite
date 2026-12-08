// =============================================================
// test/topics/exam-stage5extra.test.mjs — verifies the exam-style variants in
// generators/exam/stage5extra.js. Every answer is recomputed from the clue text
// (numbers, polynomials and functions parsed back out) or from the drawn network
// (its degrees and edges), never trusted from the generator. A difficulty with no
// form of its own must return null, so the topic's own generator covers it.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/stage5extra.js';
import { mulberry32 } from '../../generators/genUtils.js';

const SEEDS = 120;

// ---- parsing helpers -----------------------------------------------------------
const nums = (text) => (text.match(/\d+/g) || []).map(Number);
const shape = (clue) => clue.replace(/-?\d+(\.\d+)?/g, '#');

// Evaluate a polynomial written as in the clues ("x^3 + kx^2 - 5x - 4", "-t^2 + 4t + 3").
// A coefficient letter (k, p, q) takes its value from `env`.
function polyFn(src, env = {}) {
    const terms = src.replace(/\s+/g, '').replace(/-/g, '+-').split('+').filter(Boolean).map((t) => {
        const m = t.match(/^(-?)(\d+|[kpq])?(x|t|n)?(?:\^(\d))?$/);
        assert.ok(m, `term parses: "${t}" in "${src}"`);
        const base = m[2] === undefined ? 1 : /\d/.test(m[2]) ? Number(m[2]) : env[m[2]];
        const sign = m[1] === '-' ? -1 : 1;
        const exp = m[3] ? (m[4] === undefined ? 1 : Number(m[4])) : 0;
        return { c: sign * base, exp };
    });
    return (v) => terms.reduce((s, { c, exp }) => s + c * v ** exp, 0);
}
// Divisor "(x - r)" or "(x + r)" → root r.
function rootOf(divisor) {
    const m = divisor.match(/\(x ([+-]) (\d+)\)/);
    assert.ok(m, `divisor parses: "${divisor}"`);
    return m[1] === '-' ? Number(m[2]) : -Number(m[2]);
}
// Multiple choice clue: a stem and four option lines "(A) ...".
function mcqOptions(clue) {
    const lines = clue.split('\n');
    assert.equal(lines.length, 5, `MC clue has a stem and four option lines: "${clue}"`);
    return lines.slice(1).map((l) => {
        const m = l.match(/^\(([A-D])\) (.*)$/);
        assert.ok(m, `option line parses: "${l}"`);
        return { letter: m[1], text: m[2] };
    });
}

// Drawn network: degrees and edges must agree, the graph must be simple and connected.
function checkNetwork(diagram, clue) {
    assert.equal(diagram.type, 'network', `diagram is a network: "${clue}"`);
    const { degrees, edges } = diagram;
    const n = degrees.length;
    const deg = Array(n).fill(0);
    const seen = new Set();
    for (const [a, b] of edges) {
        assert.notEqual(a, b, `no loops: "${clue}"`);
        const key = [Math.min(a, b), Math.max(a, b)].join('-');
        assert.ok(!seen.has(key), `no repeated road: "${clue}"`);
        seen.add(key);
        deg[a] += 1; deg[b] += 1;
    }
    assert.deepEqual(deg, degrees, `drawn degrees match the edges: "${clue}"`);
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
    const reach = new Set([0]); const stack = [0];
    while (stack.length) { const v = stack.pop(); for (const w of adj[v]) if (!reach.has(w)) { reach.add(w); stack.push(w); } }
    assert.equal(reach.size, n, `network is connected: "${clue}"`);
    return degrees;
}

// ---- per-form verifiers ---------------------------------------------------------
// Keyed "topic/op/difficulty". A form absent here must return null at that difficulty.
const VERIFY = {
    'Variation & Rates of Change/direct-variation/Easy': (q) => {
        const [x1, y1, x2] = nums(q.clue);
        assert.equal(y1 % x1, 0, `direct Easy: constant is whole: "${q.clue}"`);
        assert.equal(q.answer, String((y1 / x1) * x2), `direct Easy answer: "${q.clue}"`);
        assert.match(q.answerDisplay, /^\$\d+\$ (L|mL|kWh)$/, `direct Easy unit: "${q.answerDisplay}"`);
    },
    'Variation & Rates of Change/direct-variation/Medium': (q) => {
        const [t1, v1] = nums(q.clue);
        assert.equal(v1 % t1, 0, `direct Medium: rate is whole: "${q.clue}"`);
        assert.equal(q.answer, String(v1 / t1), `direct Medium answer: "${q.clue}"`);
    },
    'Variation & Rates of Change/direct-variation/Hard': (q) => {
        const opts = mcqOptions(q.clue);
        const [x1, y1] = nums(q.clue.split('\n')[0]);
        const k = y1 / x1;
        const onLine = opts.filter((o) => {
            const m = o.text.match(/\$\((-?\d+), (-?\d+)\)\$/);
            assert.ok(m, `point parses: "${o.text}"`);
            return Number(m[2]) === k * Number(m[1]);
        });
        assert.equal(onLine.length, 1, `exactly one option lies on y = ${k}x: "${q.clue}"`);
        assert.equal(onLine[0].letter, q.answer, `direct Hard answer letter: "${q.clue}"`);
    },
    'Variation & Rates of Change/inverse-variation/Easy': (q) => {
        const [a, b, r] = nums(q.clue);
        const v = (a * r) / b;
        assert.ok(Number.isInteger(v), `gear answer whole: "${q.clue}"`);
        assert.equal(q.answer, String(v), `gear answer: "${q.clue}"`);
        assert.match(q.clue, /varies inversely/, `gear wording is explicit inverse: "${q.clue}"`);
    },
    'Variation & Rates of Change/inverse-variation/Medium': (q) => {
        const vals = [...q.clue.matchAll(/= (\d+)\$/g)].map((m) => Number(m[1]));
        assert.equal(vals.length, 3, `Boyle clue gives V, P, P: "${q.clue}"`);
        const [v1, p1, p2] = vals;
        const v2 = (v1 * p1) / p2;
        assert.ok(Number.isInteger(v2), `Boyle answer whole: "${q.clue}"`);
        assert.equal(q.answer, String(v2), `Boyle answer: "${q.clue}"`);
    },
    'Variation & Rates of Change/inverse-variation/Hard': (q) => {
        const [x1, y1, x2] = nums(q.clue);
        const k = y1 * x1 * x1;
        assert.equal(k % (x2 * x2), 0, `inverse square answer whole: "${q.clue}"`);
        assert.equal(q.answer, String(k / (x2 * x2)), `inverse square answer: "${q.clue}"`);
    },
    'Data Classification and Visualisation/graph-choice/Medium': (q) => {
        const opts = mcqOptions(q.clue);
        assert.equal(new Set(opts.map((o) => o.text)).size, 4, `graph options distinct: "${q.clue}"`);
        const correct = opts.find((o) => o.letter === q.answer);
        assert.ok(correct, `graph answer letter present: "${q.clue}"`);
        assert.equal(correct.text, 'Histogram', `grouped continuous measurements need a histogram: "${q.clue}"`);
    },
    'Networks/degree-sum/Easy': (q) => {
        assert.ok(!/sum of the degrees/.test(q.clue), `degree form is not the pinned wording: "${q.clue}"`);
        const degrees = checkNetwork(q.diagram, q.clue);
        const sum = degrees.reduce((s, d) => s + d, 0);
        assert.equal(sum % 2, 0, `degree sum is even: "${q.clue}"`);
        assert.equal(q.answer, String(sum / 2), `degree-sum answer: "${q.clue}"`);
    },
    'Networks/euler-trail/Easy': (q) => {
        const degrees = checkNetwork(q.diagram, q.clue);
        const odd = degrees.filter((d) => d % 2 === 1).length;
        const exp = odd === 0 ? 'Eulerian circuit' : odd === 2 ? 'Eulerian trail' : 'neither';
        assert.equal(q.answer, exp, `Eulerian classification (odd=${odd}): "${q.clue}"`);
    },
    'Polynomials/remainder/Easy': (q) => {
        const P = polyFn(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
        const root = rootOf(q.clue.match(/\$(\(x [+-] \d+\))\$/)[1]);
        assert.equal(q.answer, String(P(root)), `remainder Easy: "${q.clue}"`);
    },
    'Polynomials/remainder/Medium': (q) => {
        const P = polyFn(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
        const root = rootOf(q.clue.match(/\$(\(x [+-] \d+\))\$/)[1]);
        assert.equal(q.answer, String(P(root)), `remainder Medium: "${q.clue}"`);
    },
    'Polynomials/factor-theorem/Easy': (q) => {
        const P = polyFn(q.clue.match(/P\(x\) = ([^$]+)\$/)[1]);
        const root = rootOf(q.clue.match(/\$(\(x [+-] \d+\))\$/)[1]);
        assert.equal(q.answer, P(root) === 0 ? 'Yes' : 'No', `factor Easy: "${q.clue}"`);
    },
    'Polynomials/factor-theorem/Medium': (q) => {
        const src = q.clue.match(/(x\^2 \+ kx [+-] \d+)/)[1];
        const root = rootOf(q.clue.match(/\$(\(x [+-] \d+\))\$/)[1]);
        const ks = [];
        for (let k = -60; k <= 60; k++) if (polyFn(src, { k })(root) === 0) ks.push(k);
        assert.equal(ks.length, 1, `exactly one k makes the factor: "${q.clue}"`);
        assert.equal(q.answer, String(ks[0]), `factor Medium answer: "${q.clue}"`);
    },
    'Functions/evaluate/Easy': (q) => {
        const expr = polyFn(q.clue.match(/f\(x\) = ([^$]+)\$/)[1]);
        const k = Number(q.clue.match(/Find \$f\((-?\d+)\)\$|Evaluate \$f\((-?\d+)\)\$|Calculate \$f\((-?\d+)\)\$/).slice(1).find(Boolean));
        assert.equal(q.answer, String(expr(k)), `evaluate Easy: "${q.clue}"`);
    },
    'Functions/evaluate/Medium': (q) => {
        const expr = polyFn(q.clue.match(/\$P\(n\) = ([^$]+)\$/)[1]);
        const v = Number(q.clue.match(/\$P\(n\) = (-?\d+)\$/)[1]);
        const ns = [];
        for (let n = -300; n <= 300; n++) if (expr(n) === v) ns.push(n);
        assert.equal(ns.length, 1, `exactly one n: "${q.clue}"`);
        assert.equal(q.answer, String(ns[0]), `evaluate Medium answer: "${q.clue}"`);
    },
    'Functions/domain-range/Medium': (q) => {
        const expr = polyFn(q.clue.match(/\$f\(x\) = ([^$]+)\$/)[1]);
        const [lo, hi] = q.clue.match(/\$(-?\d+) \\le x \\le (-?\d+)\$/).slice(1).map(Number);
        const a = expr(lo), b = expr(hi);
        assert.equal(q.answer, `${Math.min(a, b)} ≤ y ≤ ${Math.max(a, b)}`, `range Medium: "${q.clue}"`);
    },
};

// ---- tests ---------------------------------------------------------------------
const DIFFS = ['Easy', 'Medium', 'Hard'];

for (const [topic, ops] of Object.entries(EXAM_OPS)) {
    for (const [key, entry] of Object.entries(ops)) {
        test(`stage5extra: ${topic}/${key} is a non-exclusive variant`, () => {
            assert.equal(entry.exclusive, false);
        });
        for (const diff of DIFFS) {
            const id = `${topic}/${key}/${diff}`;
            const verify = VERIFY[id];
            test(`stage5extra: ${id} ${verify ? 'recomputes every answer' : 'has no form here (returns null)'}`, () => {
                const rng = mulberry32(20260101);
                let made = 0;
                const shapes = new Set();
                for (let s = 0; s < SEEDS; s++) {
                    const q = entry.fn(rng, diff, { stage: 'Stage 5' });
                    if (q === null) continue;
                    assert.ok(verify, `${id} should return null, got: "${q.clue}"`);
                    made += 1;
                    assert.ok(typeof q.clue === 'string' && q.clue.length > 0, `clue present (${id})`);
                    assert.ok(q.answer !== undefined && q.answer !== '', `answer present (${id}): "${q.clue}"`);
                    assert.ok(typeof q.worked === 'string' && q.worked.length > 0, `worked line present (${id}): "${q.clue}"`);
                    assert.doesNotMatch(q.clue + q.worked, /undefined|NaN|Infinity/, `no broken text (${id})`);
                    verify(q);
                    shapes.add(shape(q.clue));
                }
                if (!verify) return;
                assert.ok(made >= SEEDS * 0.5, `${id} makes questions for most seeds (${made}/${SEEDS})`);
                assert.ok(shapes.size >= 6, `${id} has >= 6 distinct clue shapes (${shapes.size})`);
            });
        }
    }
}

// The variants reach real pages through the dispatcher, with the topic's own forms filling the rest.
const PAGE_CASES = [
    ['Variation & Rates of Change', 'Stage 5'],
    ['Networks', 'Stage 5'],
    ['Polynomials', 'Stage 5'],
    ['Functions', 'Stage 5'],
    ['Data Classification and Visualisation', 'Stage 4'],
];
for (const [topic, stage] of PAGE_CASES) {
    for (const difficulty of DIFFS) {
        test(`stage5extra: generateMathsQuestions fills a page for ${topic} at ${difficulty}`, () => {
            const realError = console.error;
            console.error = () => {};
            let qs;
            try {
                qs = generateMathsQuestions({ subTopic: topic, difficulty, count: 12, seed: 4242, stage, includePath: true });
            } finally { console.error = realError; }
            assert.ok(qs.length >= 10, `${topic}/${difficulty} fills a page: ${qs.length}`);
            for (const q of qs) assert.ok(q.answer !== undefined && q.worked, `question complete: "${q.clue}"`);
        });
    }
}
