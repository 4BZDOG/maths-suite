// =============================================================
// test/topics/exam-trigonometry.test.mjs — verifies the exam-style Trigonometry
// variants in generators/exam/trigonometry.js. Every answer is recomputed from
// the numbers quoted in the clue and from the diagram data, never trusted from
// the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/trigonometry.js';
import { mulberry32 } from '../../generators/genUtils.js';
import { latexToText, setLatexAsciiFallback } from '../../pdf/pdfHelpers.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 200;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const T = EXAM_OPS.Trigonometry;

// Numbers quoted in maths spans ("$12$"), in order.
const dollarNums = (c) => [...c.matchAll(/\$(\d+)\$/g)].map(m => Number(m[1]));
const pad3 = (n) => String(n).padStart(3, '0');
const gcdN = (a, b) => (b === 0 ? a : gcdN(b, a % b));

// Every fn is called directly over many seeds; each answer is checked against the clue.
function produce(key, diff) {
    const out = [];
    let nulls = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = T[key].fn(mulberry32(seed), diff, {});
        if (q) out.push(q); else nulls++;
    }
    return { out, nulls };
}

// ---- Write trig ratios -----------------------------------------------------------
function verifyRatioEasy(q) {
    const which = [...q.clue.matchAll(/\\(sin|cos|tan)\\theta/g)].pop()[1];
    let opp, adj, hyp;
    if (q.diagram) {
        ({ opp, adj, hyp } = q.diagram);
        assert.equal(q.diagram.type, 'right-triangle-trig');
    } else {
        const n = dollarNums(q.clue);
        if (which === 'sin') [opp, hyp] = n;
        else if (which === 'cos') [adj, hyp] = n;
        else [opp, adj] = n;
    }
    const [num, den] = which === 'sin' ? [opp, hyp] : which === 'cos' ? [adj, hyp] : [opp, adj];
    const g = gcdN(num, den);
    assert.equal(q.answer, `${num / g}/${den / g}`, `ratio answer: "${q.clue}"`);
}

function verifyRatioMedium(q) {
    const d = q.diagram;
    assert.equal(d?.type, 'right-triangle-trig', q.clue);
    const phi = q.clue.includes('\\varphi');
    // Pair (numerator side, denominator side) of each option, by the triangle's sides.
    const { opp, adj, hyp } = d;
    const pairs = phi
        ? { '\\cos\\varphi': [opp, hyp], '\\sin\\varphi': [adj, hyp], '\\tan\\varphi': [adj, opp], '\\cos\\theta': [adj, hyp] }
        : { '\\sin\\theta': [opp, hyp], '\\cos\\theta': [adj, hyp], '\\tan\\theta': [opp, adj], [`\\frac{${adj}}{${opp}}`]: [adj, opp] };
    const lines = q.clue.split('\n');
    assert.equal(lines.length, 5, `MC has stem + 4 options: "${q.clue}"`);
    const opts = lines.slice(1).map(l => { const m = l.match(/^\(([A-D])\) \$(.*)\$$/); assert.ok(m, l); return { letter: m[1], expr: m[2] }; });
    // The target ratio in the stem is the opposite over the hypotenuse.
    const target = q.clue.match(/equals \$\\frac\{(\w)\}\{(\w)\}\$/);
    assert.ok(target, `target in stem: "${q.clue}"`);
    assert.equal(target[1], opp, `target numerator is the opposite side: "${q.clue}"`);
    assert.equal(target[2], hyp, `target denominator is the hypotenuse: "${q.clue}"`);
    const matching = opts.filter(o => {
        const p = pairs[o.expr];
        assert.ok(p, `known option "${o.expr}": "${q.clue}"`);
        return p[0] === opp && p[1] === hyp;
    });
    assert.equal(matching.length, 1, `exactly one option equals the target: "${q.clue}"`);
    assert.equal(q.answer, matching[0].letter, `answer letter: "${q.clue}"`);
    assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `));
}

function verifyRatioHard(q) {
    const triple = q.answer.match(/^(\d+)\/(\d+), (\d+)\/(\d+)$/);
    const surd = q.answer.match(/^√(\d+)\/(\d+), (\d*)√(\d+)\/(\d+)$/);
    if (triple) {
        // answer "b/c, a/b": cos θ = b/c and tan θ = a/b, with sin θ = a/c given.
        const [cosNum, cosDen, tanNum, tanDen] = triple.slice(1).map(Number);
        const sinM = q.clue.match(/\\sin\\theta = \\frac\{(\d+)\}\{(\d+)\}/);
        assert.ok(sinM, `sin given: "${q.clue}"`);
        const a = Number(sinM[1]), c = Number(sinM[2]);
        assert.equal(cosDen, c, `cos denominator is the hypotenuse: "${q.clue}"`);
        assert.equal(tanNum, a, `tan numerator is the opposite side: "${q.clue}"`);
        assert.equal(tanDen, cosNum, `tan denominator is the adjacent side: "${q.clue}"`);
        assert.equal(cosNum * cosNum + a * a, c * c, `Pythagorean triple: "${q.clue}"`);
        return;
    }
    if (surd) {
        const c = Number(surd[2]);
        const sinM = q.clue.match(/\\sin\\theta = \\frac\{(\d+)\}\{(\d+)\}/);
        assert.ok(sinM, q.clue);
        const a = Number(sinM[1]);
        assert.equal(Number(sinM[2]), c, q.clue);
        const s = c * c - a * a;
        assert.equal(Number(surd[1]), s, `radicand c²−a²: "${q.clue}"`);
        const cosVal = Math.sqrt(s) / c;
        const tanCoef = surd[3] === '' ? 1 : Number(surd[3]);
        const tanVal = tanCoef * Math.sqrt(Number(surd[4])) / Number(surd[5]);
        assert.ok(Math.abs(cosVal - Math.sqrt(s) / c) < 1e-12);
        assert.ok(Math.abs(tanVal - a / Math.sqrt(s)) < 1e-12, `tan = a/√s: "${q.clue}" → ${q.answer}`);
        assert.equal(Number(surd[4]), s, 'tan surd radicand matches');
        return;
    }
    // Missing side from a ratio: answer = given length × ratio, exact.
    const m = q.clue.match(/\\(sin|cos|tan)\\theta = \\frac\{(\d+)\}\{(\d+)\}\$/);
    assert.ok(m, `ratio given: "${q.clue}"`);
    const given = Number(q.clue.match(/(?:hypotenuse|adjacent) side(?: is)? \$(\d+)\$/)?.[1]);
    assert.ok(Number.isFinite(given), `given side parsed: "${q.clue}"`);
    const exact = given * Number(m[2]) / Number(m[3]);
    assert.ok(Number.isInteger(exact), `exact side: "${q.clue}"`);
    assert.equal(Number(q.answer), exact, `missing side: "${q.clue}"`);
}

// ---- angles to the nearest minute ----------------------------------------------
function verifyAngleDM(q) {
    const m = q.answer.match(/^(\d+)°(\d{2})′$/);
    assert.ok(m, `deg-min answer format: ${q.answer}`);
    let theta;
    if (q.diagram) {
        const { opp, adj } = q.diagram;
        assert.equal(q.diagram.missing, 'angle');
        theta = Math.atan2(opp, adj) * DEG;
    } else assert.fail(`no diagram: ${q.clue}`);
    const total = Math.round(theta * 60);
    assert.equal(Number(m[1]) * 60 + Number(m[2]), total, `${q.clue} → ${q.answer} (exact ${theta.toFixed(4)}°)`);
    assert.ok(Number(m[2]) < 60);
}

// ---- sides with a given angle in degrees and minutes -----------------------------
function verifySideDM(q) {
    const [L, D, M] = dollarNums(q.clue);
    const th = (D + M / 60) * RAD;
    const exp = /ladder|foot/.test(q.clue) ? L * Math.cos(th) : L * Math.sin(th);
    assert.equal(q.answer, (Math.round(exp * 10) / 10).toFixed(1), `${q.clue} → ${q.answer} (exact ${exp.toFixed(3)})`);
    assert.ok(M >= 1 && M <= 59, 'minutes in range');
}

// ---- applications ---------------------------------------------------------------------
function verifyLadderWall(q) {
    const [d, h] = dollarNums(q.clue);
    const psi = Math.atan2(d, h) * DEG;
    assert.equal(q.answer, `${Math.round(psi)}°`, `${q.clue} → ${q.answer} (exact ${psi.toFixed(3)})`);
}

function verifyDepression(q) {
    const [h, al] = dollarNums(q.clue);
    const exp = Math.round(h / Math.tan(al * RAD));
    assert.equal(q.answer, String(exp), `${q.clue} → ${q.answer} (exact ${(h / Math.tan(al * RAD)).toFixed(2)})`);
    assert.equal(q.diagram?.type, 'scene');
    assert.equal(q.diagram.dist, exp, 'diagram distance is the answer');
    assert.equal(q.diagram.height, h);
    assert.equal(q.diagram.angle, al);
}

// ---- bearings ---------------------------------------------------------------------------
function verifyBearingComponent(q) {
    const [d, th] = dollarNums(q.clue);
    const ask = q.diagram.ask;
    const comp = ask === 'east' ? d * Math.sin(th * RAD) : d * Math.cos(th * RAD);
    assert.ok(Math.abs(Number(q.answer) - Math.abs(comp)) <= 0.05 + 1e-9, `${q.clue} → ${q.answer} (exact ${comp.toFixed(3)})`);
    const dir = ask === 'east' ? (comp > 0 ? 'east' : 'west') : (comp > 0 ? 'north' : 'south');
    assert.equal(q.answerDisplay, `${q.answer} km ${dir}`, q.clue);
    assert.equal(q.diagram.legs[0].bearing, th);
}

function verifyBearingCardinal(q) {
    const [dN, b1, dE, b2] = dollarNums(q.clue);
    const E = dE * Math.sin(b2 * RAD), N = dN * Math.cos(b1 * RAD);
    const dist = Math.hypot(E, N);
    assert.ok(Math.abs(Number(q.answer) - dist) < 1e-6, `distance: "${q.clue}" → ${q.answer}`);
    assert.ok(Number.isInteger(Math.round(dist)) && Math.abs(dist - Math.round(dist)) < 1e-6, 'exact distance expected');
    const brg = Math.round((Math.atan2(E, N) * DEG + 360) % 360);
    assert.ok(q.answerDisplay.includes(`$${pad3(brg)}$°T`), `bearing ${pad3(brg)}°T in display: "${q.answerDisplay}" for "${q.clue}"`);
    const [l1, l2] = q.diagram.legs;
    assert.equal(Math.abs(l2.bearing - l1.bearing) % 180, 90, 'legs are at a right angle');
    assert.ok(q.diagram.closing);
}

// ---- per-key dispatch -------------------------------------------------------------------
const VERIFY = {
    'trig-ratios/Easy': verifyRatioEasy,
    'trig-ratios/Medium': verifyRatioMedium,
    'trig-ratios/Hard': verifyRatioHard,
    'find-angle/Medium': verifyAngleDM,
    'find-angle/Hard': verifyAngleDM,
    'find-side/Medium': verifySideDM,
    'find-side/Hard': verifySideDM,
    'applications/Medium': verifyLadderWall,
    'applications/Hard': verifyDepression,
    'bearings/Medium': verifyBearingComponent,
    'bearings/Hard': verifyBearingCardinal,
};

// trig-ratios: every difficulty, through the generator (exclusive op).
for (const diff of DIFFS) {
    test(`trig-ratios / ${diff}: exclusive variant always generates and verifies`, () => {
        let total = 0;
        for (let seed = 1; seed <= 20; seed++) {
            const qs = generateMathsQuestions({
                subTopic: 'Trigonometry', subOpsFilter: { Trigonometry: ['trig-ratios'] }, difficulty: diff,
                count: 10, seed, stage: 'Stage 5', includePath: false,
            });
            assert.ok(qs.length > 0, `${diff}/seed${seed}: no questions`);
            for (const q of qs) { VERIFY[`trig-ratios/${diff}`](q); total++; }
        }
        assert.ok(total >= 200, `only ${total} questions verified`);
    });
}

// Extra variants: called directly over many seeds; Easy returns null for the non-exclusive ops.
const EXTRA = {
    'find-angle': ['Medium', 'Hard'],
    'find-side': ['Medium', 'Hard'],
    'applications': ['Medium', 'Hard'],
    'bearings': ['Medium', 'Hard'],
};
for (const [key, supported] of Object.entries(EXTRA)) {
    for (const diff of DIFFS) {
        test(`${key} / ${diff}: extra variant answers verify over many seeds`, () => {
            const { out, nulls } = produce(key, diff);
            if (supported.includes(diff)) {
                assert.ok(out.length > 100, `${key}/${diff}: only ${out.length} produced`);
                for (const q of out) VERIFY[`${key}/${diff}`](q);
            } else {
                assert.equal(out.length, 0, `${key}/${diff}: should return null`);
                assert.equal(nulls, SEEDS);
            }
        });
    }
}

test('trig-ratios: Hard and Medium clue shapes are distinct from Easy', () => {
    const shape = (c) => c.replace(/\d+(\.\d+)?/g, '#');
    const shapesOf = (diff) => new Set(produce('trig-ratios', diff).out.map(q => shape(q.clue)));
    const e = shapesOf('Easy');
    for (const diff of ['Medium', 'Hard']) {
        assert.ok(shapesOf(diff).size >= 6, `${diff} has >= 6 shapes`);
        for (const s of shapesOf(diff)) assert.ok(!e.has(s), `${diff} shares a shape with Easy: ${s}`);
    }
    assert.ok(e.size >= 6, 'Easy has >= 6 shapes');
});

test('prime minutes: the PDF text keeps 36°52′ readable (ASCII apostrophe without a glyph)', () => {
    try {
        setLatexAsciiFallback(true);
        assert.equal(latexToText('$36$°$52$′'), "36°52'");
    } finally {
        setLatexAsciiFallback(false);
    }
});
