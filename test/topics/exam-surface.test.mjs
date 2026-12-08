// =============================================================
// test/topics/exam-surface.test.mjs — exam-style Stage 5 Path variants
// (generators/exam/surface.js): 'surface-area-path' (Area) and 'circle-reasons'
// (Properties of Geometrical Figures). Every answer is recomputed here from the
// clue text and the diagram's own coordinates or dimensions, never trusted from
// the generator. Pi comes from Math.PI; rounding follows the clue (1 d.p. or 2 d.p.).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/surface.js';
import { mulberry32 } from '../../generators/genUtils.js';

const SEEDS = 200;
const DIFFS = ['Easy', 'Medium', 'Hard'];
const numOf = (s) => Number(String(s).replace(/\\,/g, '').replace(/\s/g, ''));
// Every plain-number maths span in the clue, in reading order.
const spans = (clue) => [...clue.matchAll(/\$(\d+(?:\.\d+)?)\$/g)].map((m) => numOf(m[1]));
const fmt = (v, dp) => v.toFixed(dp);
const PI = Math.PI;

// Interior angle (degrees) at vertex V between rays to P and Q, from coordinates.
function angleAt(V, P, Q) {
    const u = [P.x - V.x, P.y - V.y], w = [Q.x - V.x, Q.y - V.y];
    const dot = u[0] * w[0] + u[1] * w[1];
    const cos = dot / (Math.hypot(...u) * Math.hypot(...w));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / PI;
}
const dist = (P, Q) => Math.hypot(P.x - Q.x, P.y - Q.y);
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

// ── Surface area ─────────────────────────────────────────────────────────────

// Name the family from the diagram (or, with no diagram, from the wording).
function surfaceFamily(q) {
    const d = q.diagram;
    if (d && d.type === 'solid') {
        if (d.kind === 'sphere' && d.find === 'r') return 'sphere-reverse';
        if (d.kind === 'sphere') return 'sphere';
        if (d.kind === 'hemisphere') return 'hemisphere';
        if (d.kind === 'cone' && !d.find) return 'cone-curved';
        if (d.kind === 'cone') return 'cone-total';
        if (d.kind === 'pyramid' && d.dims.h == null) return 'pyramid-easy';
        if (d.kind === 'pyramid') return 'pyramid-slant';
    }
    if (/exposed/.test(q.clue) && /hemisphere/.test(q.clue)) return 'dome-spire';
    if (/exposed/.test(q.clue) && /cube/.test(q.clue)) return 'cube-pyramid';
    if (/paint/.test(q.clue)) return 'dome-paint';
    return null;
}

// Recompute the answer from the clue's own numbers and assert it matches.
function checkSurface(q, label) {
    const fam = surfaceFamily(q);
    const n = spans(q.clue);
    const ans = q.answer;
    let want;
    switch (fam) {
        case 'pyramid-easy': {
            const [s, l] = n;
            want = String(s * s + 2 * s * l);
            assert.equal(ans, want, `${label}: pyramid ${s},${l}`);
            return fam;
        }
        case 'sphere': {
            const [r] = n;
            want = fmt(4 * PI * r * r, 1);
            assert.equal(ans, want, `${label}: sphere r=${r}`);
            assert.equal(q.diagram.dims.r, r, `${label}: diagram radius matches clue`);
            return fam;
        }
        case 'cone-curved': {
            const [r, l] = n;
            want = fmt(PI * r * l, 1);
            assert.equal(ans, want, `${label}: cone curved r=${r} l=${l}`);
            assert.equal(q.diagram.dims.r, r, `${label}: diagram radius matches clue`);
            return fam;
        }
        case 'cone-total': {
            const [r, h] = n;
            const l = Math.sqrt(r * r + h * h);
            want = fmt(PI * r * r + PI * r * l, 1);
            assert.equal(ans, want, `${label}: cone total r=${r} h=${h}`);
            assert.deepEqual([q.diagram.dims.r, q.diagram.dims.h], [r, h], `${label}: diagram dims match`);
            return fam;
        }
        case 'pyramid-slant': {
            const [s, h] = n;
            const l = Math.sqrt((s / 2) * (s / 2) + h * h);
            want = fmt(s * s + 2 * s * l, 1);
            assert.equal(ans, want, `${label}: pyramid slant s=${s} h=${h}`);
            assert.deepEqual([q.diagram.dims.s, q.diagram.dims.h], [s, h], `${label}: diagram dims match`);
            return fam;
        }
        case 'hemisphere': {
            const [r] = n;
            want = fmt(3 * PI * r * r, 1);
            assert.equal(ans, want, `${label}: hemisphere r=${r}`);
            assert.equal(q.diagram.dims.r, r, `${label}: diagram radius matches clue`);
            return fam;
        }
        case 'dome-spire': {
            // The base radius may be stated twice; the slant height is always the last number.
            const r = n[0], l = n[n.length - 1];
            want = fmt(2 * PI * r * r + PI * r * l, 1);
            assert.equal(ans, want, `${label}: dome spire r=${r} l=${l}`);
            return fam;
        }
        case 'cube-pyramid': {
            const [a, l] = n;
            want = String(4 * a * a + 2 * a * l);
            assert.equal(ans, want, `${label}: cube-pyramid a=${a} l=${l}`);
            return fam;
        }
        case 'sphere-reverse': {
            const S = n[0];
            const r = Math.sqrt(S / (4 * PI));
            want = fmt(r, 1);
            assert.equal(ans, want, `${label}: reverse S=${S}`);
            // The stated area must be the surface area of a sphere of the drawn radius (to the nearest whole number).
            assert.ok(Math.abs(4 * PI * q.diagram.dims.r * q.diagram.dims.r - S) <= 0.5 + 1e-9,
                `${label}: stated area ${S} is the sphere's area`);
            return fam;
        }
        case 'dome-paint': {
            const [r] = n;
            const price = Number(q.clue.match(/\\\$(\d+(?:\.\d+)?)/)[1]);
            want = (2 * PI * r * r * price).toFixed(2);
            assert.equal(ans, want, `${label}: paint r=${r} price=${price}`);
            assert.match(ans, /^\d+\.\d{2}$/, `${label}: money to 2 d.p.`);
            assert.equal(q.answerDisplay, `$${want}`, `${label}: money display`);
            return fam;
        }
        default:
            assert.fail(`${label}: unknown surface family for clue ${q.clue}`);
    }
}

// ── Circle theorems ──────────────────────────────────────────────────────────

const THEOREM_OF = {
    centre: 'angle at the centre is twice the circumference angle',
    segment: 'angles in the same segment are equal',
    semicircle: 'angle in a semicircle is a right angle',
    cyclic: 'opposite angles of a cyclic quad are supplementary',
    tangentRadius: 'a tangent is perpendicular to the radius',
    tangentsEqual: 'tangents from a point are equal in length',
};

// The theorem a diagram shows, read from its structure.
function theoremOf(d) {
    const nE = d.edges.length, nP = d.pts.length;
    if (nP === 2) return THEOREM_OF.tangentRadius;
    if (d.lengths && d.lengths.length) return THEOREM_OF.tangentsEqual;
    if (d.angles.some((a) => a.right && a.at === 2) && d.edges.some(([i, j]) => i === 0 && j === 1)) {
        return THEOREM_OF.semicircle;
    }
    if (nP === 4 && nE === 4) return THEOREM_OF.cyclic;
    if (nP === 4 && nE === 5) return THEOREM_OF.segment;
    if (nP === 3 && d.angles.some((a) => a.at === -1)) return THEOREM_OF.centre;
    return null;
}

function mcqOptions(clue) {
    return clue.split('\n').filter((l) => /^\([A-D]\) /.test(l)).map((l) => ({ letter: l[1], text: l.slice(4) }));
}

function checkEasy(q, label) {
    const opts = mcqOptions(q.clue);
    assert.equal(opts.length, 4, `${label}: four options`);
    const want = theoremOf(q.diagram);
    assert.ok(want, `${label}: a theorem is recognised from the diagram`);
    const right = opts.find((o) => o.letter === q.answer);
    assert.ok(right, `${label}: answer letter names an option`);
    assert.equal(right.text, want, `${label}: correct option is the diagram's theorem`);
    assert.equal(opts.filter((o) => o.text === want).length, 1, `${label}: one correct option`);
    // Diagram values: centre angle is twice the circumference angle; the same-segment pair is equal.
    const vals = (q.diagram.angles || []).map((a) => a.v).filter((v) => v && /°$/.test(v)).map((v) => parseFloat(v));
    if (want === THEOREM_OF.centre) assert.equal(vals[0], 2 * vals[1], `${label}: centre angle = 2 x circumference angle`);
    if (want === THEOREM_OF.segment) assert.equal(vals[0], vals[1], `${label}: same-segment angles equal`);
}

function checkMediumSemicircle(q, label) {
    const a = numOf(q.clue.match(/\\angle CAB = (\d+)/)[1]);
    const [xv, yv] = [90 - a, 90];
    assert.equal(q.answer, `x = ${xv}, y = ${yv}`, `${label}: x and y`);
    // Recompute the angles from the drawn coordinates: angle CAB = a, angle ACB = 90.
    const [A, B, C] = q.diagram.pts;
    assert.ok(near(angleAt(A, C, B), a, 1e-6), `${label}: drawn angle CAB = ${a}`);
    assert.ok(near(angleAt(C, A, B), 90, 1e-6), `${label}: drawn angle ACB = 90`);
    assert.ok(near(angleAt(B, A, C), xv, 1e-6), `${label}: drawn angle ABC = ${xv}`);
}

function checkMediumExterior(q, label) {
    const a = numOf(q.clue.match(/\\angle DAB = (\d+)/)[1]);
    assert.equal(q.answer, `x = ${180 - a}, y = ${a}`, `${label}: x and y`);
    const [A, B, C, D] = q.diagram.pts;
    assert.ok(near(angleAt(A, D, B), a, 1e-6), `${label}: drawn angle DAB = ${a}`);
    assert.ok(near(angleAt(C, B, D), 180 - a, 1e-6), `${label}: drawn angle BCD = ${180 - a}`);
    // The exterior angle DCE, with E on the line BC beyond C.
    const E = q.diagram.pts[4];
    assert.ok(near(angleAt(C, D, E), a, 1e-6), `${label}: drawn exterior angle DCE = ${a}`);
}

// Parse an expression like "2x + 10" or "3x - 20" (coefficient may be absent, i.e. 1).
function parseLinear(s) {
    const m = s.match(/(-?\d*)x\s*([+-])\s*(\d+)/);
    const c = m[1] === '' ? 1 : m[1] === '-' ? -1 : Number(m[1]);
    return { c, k: (m[2] === '-' ? -1 : 1) * Number(m[3]) };
}

function checkHardAlgebra(q, label) {
    const exprs = [...q.clue.matchAll(/\(([^()]*x[^()]*)\)\$°/g)].map((m) => parseLinear(m[1]));
    assert.equal(exprs.length, 2, `${label}: two angle expressions`);
    const [e1, e2] = exprs;
    // c1 x + k1 = c2 x + k2
    const x = (e2.k - e1.k) / (e1.c - e2.c);
    const V = e1.c * x + e1.k;
    assert.equal(q.answer, `x = ${x}, ${V}`, `${label}: x and angle`);
    assert.ok(Number.isInteger(x) && V > 0, `${label}: whole x and positive angle`);
    assert.equal(e2.c * x + e2.k, V, `${label}: both expressions give the angle`);
}

function checkHardTangentSecant(q, label) {
    const R = numOf(q.clue.match(/radius (?:of )?\$(\d+)\$ cm/)[1]);
    const a = numOf(q.clue.match(/PN = \$?(\d+)/)[1]);
    const want = fmt(Math.sqrt(a * (a + 2 * R)), 1);
    assert.equal(q.answer, want, `${label}: PT for R=${R}, PN=${a}`);
    // Drawn coordinates (unit circle): PN and PT, scaled by R, must agree with the clue.
    const [P, N, F, T] = q.diagram.pts;
    const O = { x: 0, y: 0 };
    assert.ok(near(dist(P, N) * R, a, 1e-6), `${label}: drawn PN = ${a}`);
    assert.ok(near(dist(O, T), 1, 1e-6), `${label}: T on the circle`);
    assert.ok(near(angleAt(T, O, P), 90, 1e-6), `${label}: OT perpendicular to PT`);
    assert.ok(near(dist(P, T) * R, Math.sqrt(a * (a + 2 * R)), 1e-6), `${label}: drawn PT matches`);
    assert.ok(near(dist(F, O), 1, 1e-6), `${label}: F on the circle`);
}

function checkHardNotTrue(q, label) {
    const a = numOf(q.clue.match(/\\angle DAB = (\d+)/)[1]);
    const b = numOf(q.clue.match(/\\angle ABC = (\d+)/)[1]);
    const [A, B, C, D] = q.diagram.pts;
    // Interior angles, recomputed from the drawn coordinates.
    const ang = { DAB: angleAt(A, D, B), ABC: angleAt(B, A, C), BCD: angleAt(C, B, D), ADC: angleAt(D, C, A) };
    assert.ok(near(ang.DAB, a, 1e-6) && near(ang.ABC, b, 1e-6), `${label}: drawn angles match the clue`);
    const truth = {
        'DAB + BCD = 180': near(ang.DAB + ang.BCD, 180, 1e-6),
        'ABC + ADC = 180': near(ang.ABC + ang.ADC, 180, 1e-6),
        'DAB and BCD are opposite angles': true,
        'ABC and ADC are opposite angles': true,
        'ADC = ABC': near(ang.ADC, ang.ABC, 1e-6),
        'DAB = ABC': near(ang.DAB, ang.ABC, 1e-6),
        'BCD = DAB': near(ang.BCD, ang.DAB, 1e-6),
    };
    const keyOf = (text) => {
        if (/DAB \+ \\angle BCD|DAB \+ \\angle BCD/.test(text)) return 'DAB + BCD = 180';
        if (/ABC \+ \\angle ADC/.test(text)) return 'ABC + ADC = 180';
        if (/\\angle DAB\$ and \$\\angle BCD/.test(text)) return 'DAB and BCD are opposite angles';
        if (/\\angle ABC\$ and \$\\angle ADC/.test(text)) return 'ABC and ADC are opposite angles';
        if (/\\angle ADC = \\angle ABC/.test(text)) return 'ADC = ABC';
        if (/\\angle DAB = \\angle ABC/.test(text)) return 'DAB = ABC';
        if (/\\angle BCD = \\angle DAB/.test(text)) return 'BCD = DAB';
        return null;
    };
    const opts = mcqOptions(q.clue);
    assert.equal(opts.length, 4, `${label}: four statements`);
    const falses = opts.filter((o) => {
        const k = keyOf(o.text);
        assert.ok(k && k in truth, `${label}: recognised statement "${o.text}"`);
        return !truth[k];
    });
    assert.equal(falses.length, 1, `${label}: exactly one statement is not true`);
    assert.equal(falses[0].letter, q.answer, `${label}: the answer is the untrue statement`);
}

// ── Tests ────────────────────────────────────────────────────────────────────

test('surface-area-path: every answer is recomputed from its clue and diagram', () => {
    const fn = EXAM_OPS.Area['surface-area-path'].fn;
    const seen = {};
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            const q = fn(mulberry32(seed), diff, { stage: 'Stage 5' });
            assert.ok(q, `${diff} seed ${seed} returned a question`);
            assert.ok(q.worked && q.worked.length > 10, `${diff} seed ${seed}: worked line`);
            const fam = checkSurface(q, `${diff} seed ${seed}`);
            seen[`${diff}/${fam}`] = (seen[`${diff}/${fam}`] || 0) + 1;
        }
    }
    // Every family is reached at its own difficulty.
    assert.ok(seen['Easy/pyramid-easy'] && seen['Easy/sphere'] && seen['Easy/cone-curved']);
    assert.ok(seen['Medium/cone-total'] && seen['Medium/pyramid-slant'] && seen['Medium/hemisphere']);
    assert.ok(seen['Hard/dome-spire'] && seen['Hard/cube-pyramid'] && seen['Hard/sphere-reverse'] && seen['Hard/dome-paint']);
});

test('circle-reasons: every answer is recomputed from its clue and diagram', () => {
    const fn = EXAM_OPS['Properties of Geometrical Figures']['circle-reasons'].fn;
    const seenEasy = new Set();
    for (let seed = 1; seed <= SEEDS; seed++) {
        const e = fn(mulberry32(seed), 'Easy', { stage: 'Stage 5' });
        checkEasy(e, `Easy seed ${seed}`);
        seenEasy.add(theoremOf(e.diagram));

        const m = fn(mulberry32(seed), 'Medium', { stage: 'Stage 5' });
        if (m.answer.startsWith('x = ') && m.answerDisplay.includes('semicircle')) checkMediumSemicircle(m, `Medium seed ${seed}`);
        else checkMediumExterior(m, `Medium seed ${seed}`);

        const h = fn(mulberry32(seed), 'Hard', { stage: 'Stage 5' });
        if (/NOT true/.test(h.clue)) checkHardNotTrue(h, `Hard seed ${seed}`);
        else if (/tangent|PN/.test(h.clue)) checkHardTangentSecant(h, `Hard seed ${seed}`);
        else checkHardAlgebra(h, `Hard seed ${seed}`);
    }
    // All six theorems are asked at Easy.
    assert.equal(seenEasy.size, 6, 'every Easy theorem appears');
});

test('surface-area-path and circle-reasons generate through generateMathsQuestions', () => {
    const cases = [
        { subTopic: 'Area', key: 'surface-area-path', check: (q) => checkSurface(q, 'worksheet') },
        { subTopic: 'Properties of Geometrical Figures', key: 'circle-reasons', check: null },
    ];
    for (const c of cases) {
        for (const difficulty of DIFFS) {
            for (let seed = 101; seed <= 110; seed++) {
                const qs = generateMathsQuestions({
                    subTopic: c.subTopic, difficulty, count: 12, seed, stage: 'Stage 5', includePath: true,
                    subOpsFilter: { [c.subTopic]: [c.key] },
                });
                assert.ok(qs.length >= 10, `${c.key} ${difficulty} seed ${seed}: fills a page`);
                for (const q of qs) {
                    assert.equal(q.topic, c.subTopic, `${c.key}: topic`);
                    if (c.check) c.check(q);
                }
            }
        }
    }
});
