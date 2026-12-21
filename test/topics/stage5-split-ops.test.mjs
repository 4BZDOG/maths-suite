// =============================================================
// test/topics/stage5-split-ops.test.mjs — the Stage 5 ops split in the NESA 2022
// Core / Path review.
//   identify-graph (Core) and identify-graph-path (Path, MA5-NLI-P-01)
//   general-form (Path, MA5-LIN-P-01)
//   similar-ratio (Core, Hard reworked) and similar-area-volume (Path, MA5-GEO-P-01)
//
// For each op and difficulty, ~60 questions are generated (6 seeds x 10) and each
// answer is recomputed from its clue: the equation's family, the points of a table,
// the options of a multiple-choice question, or the arithmetic of the numbers in the
// clue. Every question must carry a one-line worked solution.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../../generators/mathsQuestionGen.js';
import { DIFFS, answerWord } from '../_helpers.mjs';

const NLI = 'Non-linear Relationships';
const GEO = 'Properties of Geometrical Figures';
const LIN = 'Linear Relationships';
const SEEDS = [1, 2, 3, 4, 5, 6];
const COUNT = 10;
const MIN_PER_OPTION = 50;   // of 60 requested; a few seeds may fail to build a question

function sample(topic, key, difficulty, includePath = true) {
    const realError = console.error;
    console.error = () => {};
    try {
        const out = [];
        for (const seed of SEEDS) {
            out.push(...generateMathsQuestions({
                subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty,
                count: COUNT, seed, stage: 'Stage 5', includePath,
            }));
        }
        assert.ok(out.length >= MIN_PER_OPTION, `${topic}/${key}/${difficulty}: only ${out.length} questions`);
        return out;
    } finally {
        console.error = realError;
    }
}

// Numbers written as $n$ in a clue, in order.
const dollarNums = (s) => [...s.matchAll(/\$(\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
// The first $...$ maths in a clue (the equation for the identify-graph questions).
const firstMaths = (clue) => clue.match(/\$([^$]+)\$/)?.[1] ?? null;

// Graph family of an equation as the generators write it.
function family(eq) {
    if (/xy\s*=/.test(eq)) return 'hyperbola';
    if (/x\^2 \+ y\^2/.test(eq)) return 'circle';
    if (/\\sqrt/.test(eq)) return 'square root';
    if (/x\^3/.test(eq)) return 'cubic';
    if (/\^\{?-?x\}?/.test(eq)) return 'exponential';
    if (/\^2/.test(eq)) return 'parabola';
    if (/^y = -?\d*x( [+-] \d+)?$/.test(eq)) return 'straight line';
    return null;
}

// ---------------------------------------------------------------
// identify-graph (Core): straight lines, parabolas and exponentials only
// ---------------------------------------------------------------
test('identify-graph (Core): no cubic, hyperbola, circle or square root in any clue or worked line', () => {
    for (const diff of DIFFS) {
        for (const q of sample(NLI, 'identify-graph', diff, false)) {
            assert.ok(q.worked && !q.worked.includes('\n'), `${diff}: one-line worked for "${q.clue}"`);
            const text = `${q.clue}\n${q.worked}`;
            assert.doesNotMatch(text, /cubic|hyperbola|circle|square root|\\sqrt|x\^3|xy\s*=|x\^2 \+ y/i, `${diff}: ${q.clue}`);
        }
    }
});

test('identify-graph (Core) Easy: the named type matches the equation, and all three types appear', () => {
    const seen = new Set();
    for (const q of sample(NLI, 'identify-graph', 'Easy', false)) {
        const eq = firstMaths(q.clue);
        assert.equal(answerWord(q), family(eq), `Easy: ${q.clue} → ${q.answer}`);
        seen.add(answerWord(q));
    }
    assert.deepEqual([...seen].sort(), ['exponential', 'parabola', 'straight line']);
});

// Medium: points (x, y) written in the clue, for x = 0..4.
const pointsIn = (clue) => [...clue.matchAll(/\$\((-?\d+), (-?\d+)\)\$/g)].map(m => [Number(m[1]), Number(m[2])]);
const diffsOf = (xs) => xs.slice(1).map((v, i) => v - xs[i]);
function typeFromPoints(pts) {
    const ys = pts.map(p => p[1]);
    const d1 = diffsOf(ys);
    if (d1.every(d => d === d1[0])) return 'straight line';
    const d2 = diffsOf(d1);
    if (d2.every(d => d === d2[0])) return 'parabola';
    const r = ys.slice(1).map((v, i) => v / ys[i]);
    if (ys.every(v => v !== 0) && r.every(x => x === r[0])) return 'exponential';
    return null;
}

test('identify-graph (Core) Medium: the table of points is classified by its differences or ratios', () => {
    const seen = new Set();
    for (const q of sample(NLI, 'identify-graph', 'Medium', false)) {
        const pts = pointsIn(q.clue);
        assert.equal(pts.length, 5, `Medium: 5 points in "${q.clue}"`);
        const x0 = pts[0][0];
        assert.deepEqual(pts.map(p => p[0]), [0, 1, 2, 3, 4].map(i => x0 + i), `Medium: consecutive x in "${q.clue}"`);
        assert.equal(q.answer, typeFromPoints(pts), `Medium: ${q.clue} → ${q.answer}`);
        seen.add(q.answer);
    }
    assert.deepEqual([...seen].sort(), ['exponential', 'parabola', 'straight line']);
});

// Hard: multiple choice, four options, exactly one of which fits the stem.
const optionsIn = (clue) => [...clue.matchAll(/^\(([ABCD])\) \$([^$]+)\$$/gm)].map(m => ({ letter: m[1], eq: m[2] }));
function targetOf(clue) {
    if (/asymptote/.test(clue)) return 'exponential';
    if (/turning point|maximum or minimum/.test(clue)) return 'parabola';
    if (/exponential/.test(clue)) return 'exponential';
    return null;
}

test('identify-graph (Core) Hard: exactly one option fits the stem, and it is the answer', () => {
    const stems = new Set();
    for (const q of sample(NLI, 'identify-graph', 'Hard', false)) {
        const opts = optionsIn(q.clue);
        assert.equal(opts.length, 4, `Hard: four options in "${q.clue}"`);
        const target = targetOf(q.clue);
        assert.ok(target, `Hard: unknown stem "${q.clue}"`);
        const fits = opts.filter(o => family(o.eq) === target);
        assert.equal(fits.length, 1, `Hard: ${fits.length} options fit "${q.clue}"`);
        assert.equal(q.answer, fits[0].letter, `Hard: answer for "${q.clue}"`);
        // An exponential has no additive constant: the y-intercept of the correct answer is 1.
        if (target === 'exponential' && /asymptote/.test(q.clue)) assert.doesNotMatch(fits[0].eq, /[+-] \d/);
        stems.add(target === 'exponential' ? (/asymptote/.test(q.clue) ? 'asymptote' : 'exponential') : 'turning');
    }
    assert.equal(stems.size, 3, 'Hard: all three question forms appear');
});

// ---------------------------------------------------------------
// identify-graph-path (Path): the wider set, with the Core types mixed in
// ---------------------------------------------------------------
test('identify-graph-path (Path): the answer is the family of the equation, at every difficulty', () => {
    for (const diff of DIFFS) {
        for (const q of sample(NLI, 'identify-graph-path', diff)) {
            assert.equal(answerWord(q), family(firstMaths(q.clue)), `${diff}: ${q.clue} → ${q.answer}`);
            assert.ok(q.worked && !q.worked.includes('\n'), `${diff}: one-line worked`);
        }
    }
});

test('identify-graph-path Hard: circles, cubics and square roots are all in the mix', () => {
    const seen = new Set(sample(NLI, 'identify-graph-path', 'Hard').map(answerWord));
    for (const t of ['circle', 'cubic', 'square root', 'hyperbola']) assert.ok(seen.has(t), `Hard missing ${t}`);
});

// ---------------------------------------------------------------
// general-form (Path, MA5-LIN-P-01): Path content only
// ---------------------------------------------------------------
test('general-form is Path content: it generates only with the Path switch on', () => {
    const op = SUB_OPS[LIN].find(o => o.key === 'general-form');
    assert.equal(op.pathway, 'path');
    assert.equal(op.outcome, 'MA5-LIN-P-01');
    assert.deepEqual(op.pathTags, ['Adv']);
    for (const diff of DIFFS) {
        const off = generateMathsQuestions({ subTopic: LIN, subOpsFilter: { [LIN]: ['general-form'] }, difficulty: diff, count: COUNT, seed: 3, stage: 'Stage 5', includePath: false });
        assert.equal(off.length, 0, `${diff}: general-form leaked into Core`);
        const on = sample(LIN, 'general-form', diff);
        assert.ok(on.every(q => q.worked && !q.worked.includes('\n')), `${diff}: one-line worked`);
    }
});

// ---------------------------------------------------------------
// similar-ratio (Core): Hard is scale factors, never area or volume
// ---------------------------------------------------------------
test('similar-ratio Hard: no area or volume in the clue or the working', () => {
    for (const q of sample(GEO, 'similar-ratio', 'Hard', false)) {
        assert.doesNotMatch(`${q.clue} ${q.worked}`, /area|volume/i, q.clue);
    }
});

test('similar-ratio Hard: each answer is recomputed from the clue', () => {
    const kinds = new Set();
    for (const q of sample(GEO, 'similar-ratio', 'Hard', false)) {
        const c = q.clue;
        if (/decimal/.test(c)) {
            // Scale factor as a decimal: small / big, and it terminates.
            const [big, small] = dollarNums(c);
            assert.equal(q.answer, String(small / big), c);
            assert.equal(String(Number(q.answer)), q.answer, `terminating: ${q.answer}`);
            kinds.add('decimal');
        } else if (/with \$[A-Z]\$ matching|match in order/.test(c)) {
            // Named similar triangles: QR = BC × PQ / AB (the second and third lengths over the first).
            const [AB, BC, PQ] = [...c.matchAll(/= (\d+)\$ cm/g)].map(m => Number(m[1]));
            assert.equal(q.answer, String(BC * PQ / AB), c);
            kinds.add('named');
        } else if (/shadow/.test(c)) {
            // Height = the small height × (big shadow ÷ small shadow).
            const [h0, s0, S] = dollarNums(c);
            assert.ok(Math.abs(Number(q.answer) - h0 * S / s0) < 1e-9, c);
            kinds.add('shadow');
        } else if (/1 : n/.test(c)) {
            // The scale 1 : n from D km drawn as L cm: n = D × 10⁵ ÷ L.
            const [D, L] = dollarNums(c);
            assert.equal(q.answer, `1:${Math.round(D * 100000 / L)}`, c);
            kinds.add('map-scale');
        } else if (/perimeter/.test(c)) {
            // Perimeter of the similar triangle: (a + b + c) × s ÷ a.
            const [a, b, cc, s] = dollarNums(c);
            assert.equal(q.answer, String((a + b + cc) * s / a), c);
            kinds.add('perimeter');
        } else if (/parallel/.test(c)) {
            // Two-step similar triangles: BC = DE × (AD + DB) / AD.
            const AD = Number(c.match(/AD = (\d+)/)[1]), DB = Number(c.match(/DB = (\d+)/)[1]), DE = Number(c.match(/DE = (\d+)/)[1]);
            assert.equal(q.answer, String(DE * (AD + DB) / AD), c);
            kinds.add('parallel');
        } else if (/1 : \d/.test(c) && /in cm/.test(c)) {
            // Real distance in km → map length in cm: D km = D × 10⁵ cm, divided by n.
            const n = Number(c.match(/1 : ([\d\\,]+)/)[1].replace(/\\,/g, ''));
            const D = Number(c.match(/\$(\d+(?:\.\d+)?)\$ km/)[1]);
            assert.equal(Number(q.answer), Number((D * 100000 / n).toFixed(6)), c);
            kinds.add('map-cm');
        } else if (/1 : \d/.test(c)) {
            // Map length in cm → real distance in km: L × n cm, then ÷ 100 000.
            const n = Number(c.match(/1 : ([\d\\,]+)/)[1].replace(/\\,/g, ''));
            const L = Number(c.match(/\$(\d+(?:\.\d+)?)\$ cm/)[1]);
            assert.equal(Number(q.answer), Number((L * n / 100000).toFixed(6)), c);
            kinds.add('map-km');
        } else {
            // Reduction: find the scale factor from big : small, then reduce X on the large figure.
            const [big, small, X] = dollarNums(c);
            assert.equal(q.answer, String(X * small / big), c);
            kinds.add('reduce');
        }
        assert.ok(q.worked && !q.worked.includes('\n'), `one-line worked: ${q.worked}`);
    }
    assert.deepEqual([...kinds].sort(), ['decimal', 'map-cm', 'map-km', 'map-scale', 'named', 'parallel', 'perimeter', 'reduce', 'shadow']);
});

// ---------------------------------------------------------------
// similar-area-volume (Path, MA5-GEO-P-01)
// ---------------------------------------------------------------
// The scale factor is the first $n$ after "scale factor" (wordings vary: "of $k$", "is $k$", "between ... is $k$").
const scaleFactorIn = (clue) => Number(clue.match(/scale factor[^$]*\$(\d+)\$/)[1]);

test('similar-area-volume Easy: answer = k² × area, with k and the area read from the clue', () => {
    for (const q of sample(GEO, 'similar-area-volume', 'Easy')) {
        const k = scaleFactorIn(q.clue);
        const A = Number(q.clue.match(/\$(\d+)\$ cm²/)[1]);
        assert.equal(q.answer, String(k * k * A), q.clue);
    }
});

test('similar-area-volume Medium: volume from k (k³ × V), or k from two areas (B = k² × A)', () => {
    const kinds = new Set();
    for (const q of sample(GEO, 'similar-area-volume', 'Medium')) {
        if (/cm³/.test(q.clue)) {
            const k = scaleFactorIn(q.clue);
            const V = Number(q.clue.match(/\$(\d+)\$ cm³/)[1]);
            assert.equal(q.answer, String(k ** 3 * V), q.clue);
            kinds.add('volume');
        } else {
            // k from two areas: the clue has no scale factor value, only the areas.
            const [A, B] = [...q.clue.matchAll(/\$(\d+)\$ cm²/g)].map(m => Number(m[1]));
            const kk = Math.round(Math.sqrt(B / A));
            assert.equal(kk * kk * A, B, q.clue);
            assert.equal(q.answer, String(kk), q.clue);
            kinds.add('k-from-areas');
        }
    }
    assert.deepEqual([...kinds].sort(), ['k-from-areas', 'volume']);
});

test('similar-area-volume Hard: area and volume ratios are converted through the linear scale factor', () => {
    const kinds = new Set();
    for (const q of sample(GEO, 'similar-area-volume', 'Hard')) {
        const c = q.clue;
        if (/surface areas? (of two similar solids )?(are )?in the ratio|surface areas in the ratio/.test(c)) {
            // Area ratio p² : q² → the larger volume is V × (q / p)³.
            const [a, b] = c.match(/ratio \$(\d+) ?: ?(\d+)\$/).slice(1).map(Number);
            const V = Number(c.match(/\$(\d+)\$ cm³/)[1]);
            const p = Math.round(Math.sqrt(a)), q2 = Math.round(Math.sqrt(b));
            assert.equal(p * p, a, c); assert.equal(q2 * q2, b, c);
            assert.equal(q.answer, String(V * q2 ** 3 / p ** 3), c);
            kinds.add('area→volume');
        } else if (/volumes (of two similar solids )?(are )?in the ratio|volumes in the ratio/.test(c)) {
            // Volume ratio P : Q → the smaller area is A × (p / q)².
            const [P, Q] = c.match(/ratio \$(\d+) ?: ?(\d+)\$/).slice(1).map(Number);
            const A = Number(c.match(/\$(\d+)\$ cm²/)[1]);
            const p = Math.round(Math.cbrt(P)), qq = Math.round(Math.cbrt(Q));
            assert.equal(p ** 3, P, c); assert.equal(qq ** 3, Q, c);
            assert.equal(q.answer, String(A * p * p / (qq * qq)), c);
            kinds.add('volume→area');
        } else {
            // Area ratio a : b and a side s of the smaller figure → the matching side s × √b / √a.
            const [a, b] = c.match(/ratio \$(\d+) ?: ?(\d+)\$/).slice(1).map(Number);
            const s = Number(c.match(/side of the smaller (?:shape|figure) (?:is|measures) \$(\d+)\$ cm/)[1]);
            const p = Math.round(Math.sqrt(a)), qq = Math.round(Math.sqrt(b));
            assert.equal(q.answer, String(s * qq / p), c);
            kinds.add('area→length');
        }
    }
    assert.deepEqual([...kinds].sort(), ['area→length', 'area→volume', 'volume→area']);
});

test('similar-area-volume: answers are whole numbers, with units in the display', () => {
    for (const diff of DIFFS) {
        for (const q of sample(GEO, 'similar-area-volume', diff)) {
            assert.ok(Number.isInteger(Number(q.answer)), `${diff}: non-integer answer ${q.answer} for "${q.clue}"`);
            // A scale factor is a plain number; every area or volume answer carries its unit.
            if (!/(?:find|calculate|what is)[^.?]*scale factor/i.test(q.clue)) {
                assert.match(q.answerDisplay, /cm|cm²|cm³/, `${diff}: units in "${q.answerDisplay}"`);
            }
            assert.ok(q.worked && !q.worked.includes('\n'), `${diff}: one-line worked`);
        }
    }
});

test('no answer is printed in its own clue (similar-ratio Hard and similar-area-volume)', () => {
    // A decimal scale factor is a ratio of two clue numbers, so it is not checked here.
    for (const q of sample(GEO, 'similar-ratio', 'Hard', false).filter(q => !/decimal/.test(q.clue))) {
        assert.ok(!dollarNums(q.clue).includes(Number(q.answer)), `${q.answer} is given in "${q.clue}"`);
    }
    for (const diff of DIFFS) {
        for (const q of sample(GEO, 'similar-area-volume', diff)) {
            assert.ok(!dollarNums(q.clue).includes(Number(q.answer)), `${diff}: ${q.answer} given in "${q.clue}"`);
        }
    }
});
