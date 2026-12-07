// =============================================================
// test/topics/stage5-path-geometry.test.mjs
// Stage 5 Path ops added for geometry, rates and trigonometry:
//   Properties of Geometrical Figures / circle-geometry  (MA5-CIR-P-01)
//   Variation & Rates of Change       / rates-of-change  (MA5-RAT-P-02)
//   Trigonometry                      / trig-graphs      (MA5-TRG-P-02)
// For each op and difficulty, ~80 questions are generated and every answer is
// recomputed independently: from the diagram coordinates (circles, graphs,
// tables) or from the numbers written in the clue (trigonometry, meeting
// journeys). Nothing is read back from the generator's own worked line.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
// Pages are 12 questions; a page's shape cap (3 per wording) means one seed rarely
// yields 80 of a single op, so 8 page-sized worksheets are pooled to reach ~80.
const SEEDS = [2468, 7919, 15838, 23757, 31676, 39595, 47514, 55433];
const PAGE = 12;

function gen(topic, key, difficulty) {
    const qs = [];
    for (const seed of SEEDS) {
        qs.push(...generateMathsQuestions({
            subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty,
            count: PAGE, seed, stage: 'Stage 5', includePath: true,
        }));
    }
    assert.ok(qs.length >= 70, `${topic}/${key}/${difficulty}: only ${qs.length} questions over ${SEEDS.length} pages`);
    return qs;
}

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: got ${a}, expected ${b}`);

// ---------------------------------------------------------------
// Circle geometry: geometry of the diagram must match the answer.
// Points are in units of the radius with centre O at (0, 0); index -1 is O.
// ---------------------------------------------------------------
const pt = (d, i) => (i < 0 ? [0, 0] : [d.pts[i].x, d.pts[i].y]);

function angleAt(d, at, from, to) {
    const V = pt(d, at), A = pt(d, from), B = pt(d, to);
    const u = [A[0] - V[0], A[1] - V[1]], w = [B[0] - V[0], B[1] - V[1]];
    const c = (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w));
    return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
}

function checkCircle(q) {
    const d = q.diagram;
    assert.equal(d?.type, 'circle-theorem', `${q.clue}: expected a circle-theorem diagram`);
    const ans = Number(q.answer);
    const unknownAngles = (d.angles || []).filter(a => !a.right && a.v === '?');
    for (const a of d.angles || []) {
        const got = angleAt(d, a.at, a.from, a.to);
        if (a.right) close(got, 90, 0.01, `right angle in "${q.clue}"`);
        else if (a.v === '?') close(got, ans, 0.01, `missing angle in "${q.clue}"`);
        else close(got, parseFloat(a.v), 0.01, `given angle ${a.v} in "${q.clue}"`);
    }
    const lens = d.lengths || [];
    if (lens.length) {
        // The radius label fixes the scale (cm per unit of radius).
        const radius = lens.find(l => l.from === -1 && l.to === 0);
        const R = parseFloat(radius.v);
        for (const L of lens) {
            const A = pt(d, L.from), B = pt(d, L.to);
            const len = Math.hypot(A[0] - B[0], A[1] - B[1]) * R;
            if (L.v === '?') close(len, ans, 0.01, `missing length in "${q.clue}"`);
            else close(len, parseFloat(L.v), 0.01, `given length ${L.v} in "${q.clue}"`);
        }
    }
    assert.ok(unknownAngles.length + lens.filter(l => l.v === '?').length === 1, `"${q.clue}": one unknown expected`);
}

for (const diff of DIFFS) {
    test(`circle-geometry / ${diff}: every answer matches the diagram geometry`, () => {
        for (const q of gen('Properties of Geometrical Figures', 'circle-geometry', diff)) {
            assert.equal(q.difficulty, diff);
            checkCircle(q);
            assert.ok(q.worked, `no worked line: ${q.clue}`);
        }
    });
}

test('circle-geometry: Hard chord and tangent answers follow Pythagoras', () => {
    const qs = gen('Properties of Geometrical Figures', 'circle-geometry', 'Hard');
    let chords = 0, tangents = 0;
    for (const q of qs) {
        if (/chord|bisected/i.test(q.clue)) {
            chords++;
            const r = q.diagram.lengths.find(l => l.from === -1 && l.to === 0);
            const dist = q.diagram.lengths.find(l => l.from === -1 && l.to === 2);
            const half = Math.sqrt(parseFloat(r.v) ** 2 - parseFloat(dist.v) ** 2);
            close(Number(q.answer), 2 * half, 1e-9, `chord in "${q.clue}"`);
        } else {
            tangents++;
            const r = parseFloat(q.diagram.lengths[0].v), op = parseFloat(q.diagram.lengths[1].v);
            close(Number(q.answer), Math.sqrt(op ** 2 - r ** 2), 1e-9, `tangent in "${q.clue}"`);
        }
    }
    assert.ok(chords > 0 && tangents > 0, `chords ${chords}, tangents ${tangents}`);
});

// ---------------------------------------------------------------
// Rates of change and distance–time graphs
// ---------------------------------------------------------------
// Distance at time t on a piecewise-linear journey (or table) given as [t, d] rows.
function distanceAt(rows, t) {
    for (let i = 0; i < rows.length - 1; i++) {
        const [t0, d0] = rows[i], [t1, d1] = rows[i + 1];
        if (t >= t0 && t <= t1) return d0 + (d1 - d0) * (t - t0) / (t1 - t0);
    }
    throw new Error(`time ${t} outside the graph`);
}

for (const diff of DIFFS) {
    test(`rates-of-change / ${diff}: every answer is recomputed from the graph or table`, () => {
        for (const q of gen('Variation & Rates of Change', 'rates-of-change', diff)) {
            if (diff === 'Hard') continue;   // Hard is checked in its own test below
            const d = q.diagram;
            assert.ok(d && (d.type === 'distance-time' || d.type === 'table'), `no graph or table: ${q.clue}`);
            const ans = q.answer;
            if (diff === 'Easy' && d.type === 'distance-time') {
                const [t1, t2] = [...q.clue.matchAll(/\$(?:t = )?(\d+)\$/g)].map(m => +m[1]);
                const speed = (distanceAt(d.pts, t2) - distanceAt(d.pts, t1)) / (t2 - t1);
                close(Number(ans), speed, 1e-9, `speed in "${q.clue}"`);
            } else if (diff === 'Easy') {
                const rows = d.rows;
                const [t1, t2] = [...q.clue.matchAll(/\$(?:t = )?(\d+)\$/g)].map(m => +m[1]);
                const rate = (distanceAt(rows, t2) - distanceAt(rows, t1)) / (t2 - t1);
                close(Number(ans), rate, 1e-9, `table rate in "${q.clue}"`);
            } else if (diff === 'Medium') {
                const pts = d.pts;
                const segs = pts.slice(1).map((p, i) => ({ dt: p[0] - pts[i][0], dd: p[1] - pts[i][1] }));
                const speeds = segs.map(s => s.dd / s.dt);
                if (/average/i.test(q.clue)) {
                    const avg = (pts[pts.length - 1][1] - pts[0][1]) / (pts[pts.length - 1][0] - pts[0][0]);
                    close(Number(ans), avg, 0.051, `average in "${q.clue}"`);
                } else if (/stationary|did not move/i.test(q.clue)) {
                    const stop = segs.filter(s => s.dd === 0).reduce((s, x) => s + x.dt, 0);
                    close(Number(ans), stop, 1e-9, `stationary time in "${q.clue}"`);
                } else {
                    assert.ok(/fastest|greatest speed/i.test(q.clue), `unknown Medium wording: ${q.clue}`);
                    close(Number(ans), Math.max(...speeds), 0.051, `fastest in "${q.clue}"`);
                }
            } else {
                assert.fail(`unexpected Hard diagram ${d.type}`);
            }
        }
    });
}

test('rates-of-change / Hard: meeting journeys and table descriptions are correct', () => {
    const qs = gen('Variation & Rates of Change', 'rates-of-change', 'Hard');
    let meets = 0, mcq = 0;
    const PHRASE = { inc: 'increasing at an increasing rate', dec: 'increasing at a decreasing rate', con: 'increasing at a constant rate' };
    for (const q of qs) {
        if (q.diagram?.type === 'table') {
            mcq++;
            const v = q.diagram.rows.map(r => r[1]);
            const diffs = v.slice(1).map((x, i) => x - v[i]);
            const kind = diffs.every((x, i) => i === 0 || x === diffs[i - 1]) ? 'con'
                : diffs.every((x, i) => i === 0 || x > diffs[i - 1]) ? 'inc'
                : diffs.every((x, i) => i === 0 || x < diffs[i - 1]) ? 'dec' : null;
            assert.ok(kind, `no pattern in ${diffs}`);
            const expected = kind === 'inc' ? PHRASE.inc : kind === 'dec' ? PHRASE.dec : PHRASE.con;
            const options = q.clue.split('\n').filter(l => /^\([A-D]\) /.test(l));
            const hit = options.find(o => o.slice(4) === expected);
            assert.ok(hit, `expected option "${expected}" missing from "${q.clue}"`);
            assert.equal(q.answer, hit[1], `letter in "${q.clue}"`);
            assert.equal(q.answerDisplay, `(${hit[1]}) ${expected}`);
        } else {
            meets++;
            const [D, v1, v2] = [...q.clue.matchAll(/\$(\d+)\$/g)].map(m => +m[1]);
            const t = (D + v2) / (v1 + v2);     // hours after 10:00
            assert.ok(Number.isInteger(t), `meeting time not whole in "${q.clue}"`);
            if (/How far/.test(q.clue)) close(Number(q.answer), v1 * t, 1e-9, `distance in "${q.clue}"`);
            else assert.equal(q.answer, `${String(10 + t).padStart(2, '0')}:00`, `clock time in "${q.clue}"`);
        }
    }
    assert.ok(meets > 0 && mcq > 0, `meeting ${meets}, table ${mcq}`);
});

// ---------------------------------------------------------------
// Unit circle and trig graphs
// ---------------------------------------------------------------
const deg = (x) => x * Math.PI / 180;

test('trig-graphs / Easy: unit-circle coordinates and quadrant signs are correct', () => {
    let coords = 0, signs = 0;
    for (const q of gen('Trigonometry', 'trig-graphs', 'Easy')) {
        const coord = q.clue.match(/\$(x|y)\$-coordinate/);
        if (coord) {
            coords++;
            const th = +q.clue.match(/\$(\d+)\$/)[1];
            const expected = Math.round(coord[1] === 'x' ? Math.cos(deg(th)) : Math.sin(deg(th))) || 0;
            assert.equal(Number(q.answer), expected, `coordinate in "${q.clue}"`);
        } else {
            signs++;
            const [, f, th] = q.clue.match(/\\(sin|cos|tan) (\d+)\$/);
            assert.notEqual(Number(th) % 90, 0, `multiple of 90 in "${q.clue}"`);
            const v = f === 'sin' ? Math.sin(deg(+th)) : f === 'cos' ? Math.cos(deg(+th)) : Math.tan(deg(+th));
            assert.equal(q.answer, v > 0 ? 'positive' : 'negative', `sign in "${q.clue}"`);
        }
    }
    assert.ok(coords > 0 && signs > 0, `coords ${coords}, signs ${signs}`);
});

test('trig-graphs / Medium: maxima, minima, intercepts and amplitude are correct', () => {
    const seen = new Set();
    for (const q of gen('Trigonometry', 'trig-graphs', 'Medium')) {
        const f = q.clue.match(/\\(sin|cos) x/)[1];
        const ab = q.clue.match(/y = (\d+)\\(?:sin|cos) x(?: ([+-]) (\d+))?/);
        const a = ab ? +ab[1] : null;
        const c = ab && ab[3] ? (ab[2] === '-' ? -1 : 1) * +ab[3] : 0;
        if (/intercepts|crosses the \$x\$-axis/.test(q.clue)) {
            seen.add('intercepts');
            assert.equal(Number(q.answer), f === 'sin' ? 3 : 2, `intercepts in "${q.clue}"`);
        } else if (/amplitude/.test(q.clue)) {
            seen.add('amplitude');
            assert.equal(Number(q.answer), a, `amplitude in "${q.clue}"`);
        } else if (/value of \$x\$/.test(q.clue)) {
            seen.add('where');
            const hi = /maximum|greatest/.test(q.clue);
            const expected = f === 'sin' ? (hi ? 90 : 270) : (hi ? 0 : 180);
            assert.equal(Number(q.answer), expected, `location in "${q.clue}"`);
        } else if (/maximum|greatest/.test(q.clue)) {
            seen.add('max');
            assert.equal(Number(q.answer), a + c, `maximum in "${q.clue}"`);
        } else {
            seen.add('min');
            assert.match(q.clue, /minimum|least/, q.clue);
            assert.equal(Number(q.answer), c - a, `minimum in "${q.clue}"`);
        }
    }
    assert.ok(seen.size >= 5, `families seen: ${[...seen]}`);
});

// Decimal or exact right-hand sides used by the Hard solve questions.
const EXACT = { '\\frac{1}{2}': 0.5, '\\frac{\\sqrt{2}}{2}': Math.SQRT1_2, '\\frac{\\sqrt{3}}{2}': Math.sqrt(3) / 2 };
function rhsValue(s) {
    const neg = s.startsWith('-');
    const body = neg ? s.slice(1) : s;
    const v = EXACT[body] ?? Number(body);
    assert.ok(Number.isFinite(v), `cannot read right-hand side "${s}"`);
    return neg ? -v : v;
}

test('trig-graphs / Hard: the two x-values solve the equation and are the only solutions', () => {
    for (const q of gen('Trigonometry', 'trig-graphs', 'Hard')) {
        const f = q.clue.match(/\\(sin|cos) ?x/)[1];
        const rhs = (q.clue.match(/meets the line \$y = ([^$]+)\$/) || q.clue.match(/Solve \$\\(?:sin|cos) x = ([^$]+)\$/))[1];
        const k = rhsValue(rhs);
        const sols = q.answer.split(',').map(Number);
        assert.equal(sols.length, 2, `two solutions expected in "${q.clue}"`);
        assert.ok(sols[0] < sols[1] && sols[0] >= 0 && sols[1] <= 360, `order/range in "${q.clue}"`);
        for (const x of sols) {
            const val = f === 'sin' ? Math.sin(deg(x)) : Math.cos(deg(x));
            // Rounding to the nearest degree moves the value by at most about 0.009
            assert.ok(Math.abs(val - k) < 0.02, `x = ${x} gives ${val}, not ${k}, in "${q.clue}"`);
        }
        // Count sign changes of f(x) - k on a fine grid over 0° to 360°
        let crossings = 0, prev = null;
        for (let x = 0; x <= 360; x += 0.05) {
            const g = (f === 'sin' ? Math.sin(deg(x)) : Math.cos(deg(x))) - k;
            if (prev !== null && Math.sign(g) !== Math.sign(prev) && g !== 0 && prev !== 0) crossings++;
            prev = g;
        }
        assert.equal(crossings, 2, `solution count for "${q.clue}"`);
    }
});
