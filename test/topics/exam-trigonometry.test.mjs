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
// The number in a labelled span, e.g. "$AD = 5$".
const labelled = (c, label) => {
    const m = c.match(new RegExp(`\\$${label} = (\\d+)\\$`));
    assert.ok(m, `${label} given in "${c}"`);
    return Number(m[1]);
};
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
// find-angle Easy (8A S1): all three sides given, angle opposite the 'opp' side to 1 d.p.
function verifyAngleEasy(q) {
    const { opp, adj, hyp } = q.diagram;
    assert.equal(q.diagram.missing, 'angle');
    assert.deepEqual(dollarNums(q.clue).slice(0, 3).sort((x, y) => x - y), [adj, opp, hyp].sort((x, y) => x - y), q.clue);
    assert.ok(hyp > opp && hyp > adj, 'hypotenuse is the longest side');
    assert.equal(opp * opp + adj * adj, hyp * hyp, `Pythagorean triple: "${q.clue}"`);
    const v = (Math.round(Math.atan2(opp, adj) * DEG * 10) / 10).toFixed(1);
    assert.equal(q.answer, `${v}°`, `${q.clue} → ${q.answer} (exact ${(Math.atan2(opp, adj) * DEG).toFixed(4)}°)`);
}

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

// find-angle Hard (8A S4, joined triangles): AC = √(AD² + DC²), then cos∠BAC = AB / AC.
function verifyJoined(q) {
    const m = q.answer.match(/^(\d+)°(\d{2})′$/);
    assert.ok(m, `deg-min answer format: ${q.answer}`);
    const AD = labelled(q.clue, 'AD'), DC = labelled(q.clue, 'DC'), AB = labelled(q.clue, 'AB');
    const AC = Math.hypot(AD, DC);
    assert.ok(Math.abs(AC - Math.round(AC)) < 1e-9, `AC is a whole number: "${q.clue}"`);
    assert.ok(AB < AC, `AB is shorter than the diagonal AC: "${q.clue}"`);
    const theta = Math.acos(AB / AC) * DEG;
    assert.equal(Number(m[1]) * 60 + Number(m[2]), Math.round(theta * 60), `${q.clue} → ${q.answer} (exact ${theta.toFixed(4)}°)`);
    // The figure shows where B and D lie, with the clue's three lengths (not AC, the first step).
    assert.deepEqual(q.diagram, { type: 'joined-right-triangles', AD, DC, AB, AC: Math.round(AC), unit: 'cm' });
}

// ---- sides with a given angle in degrees and minutes -----------------------------
function verifySideDM(q) {
    const [L, D, M] = dollarNums(q.clue);
    const th = (D + M / 60) * RAD;
    const exp = /ladder|foot/.test(q.clue) ? L * Math.cos(th) : L * Math.sin(th);
    assert.equal(q.answer, (Math.round(exp * 10) / 10).toFixed(1), `${q.clue} → ${q.answer} (exact ${exp.toFixed(3)})`);
    assert.ok(M >= 1 && M <= 59, 'minutes in range');
}

// find-side Medium, multiple choice (8A S3): only the division by sin gives x.
function verifySideMC(q) {
    const stemM = q.clue.match(/\\sin (\d+)° = \\frac\{([\d.]+)\}\{x\}/);
    assert.ok(stemM, `sin equation in stem: "${q.clue}"`);
    const A = Number(stemM[1]), L = Number(stemM[2]);
    const truth = L / Math.sin(A * RAD);
    const lines = q.clue.split('\n');
    assert.equal(lines.length, 5, `MC has stem + 4 options: "${q.clue}"`);
    const matches = [];
    for (const line of lines.slice(1)) {
        const m = line.match(/^\(([A-D])\) \$(.*)\$$/);
        assert.ok(m, line);
        const e = m[2];
        let v;
        let p;
        if ((p = e.match(/^x = ([\d.]+) \\div \\sin (\d+)°$/))) v = Number(p[1]) / Math.sin(Number(p[2]) * RAD);
        else if ((p = e.match(/^x = ([\d.]+) \\times \\sin (\d+)°$/))) v = Number(p[1]) * Math.sin(Number(p[2]) * RAD);
        else if ((p = e.match(/^x = \\sin (\d+)° \\div ([\d.]+)$/))) v = Math.sin(Number(p[1]) * RAD) / Number(p[2]);
        else if ((p = e.match(/^x = ([\d.]+) \\div \\cos (\d+)°$/))) v = Number(p[1]) / Math.cos(Number(p[2]) * RAD);
        else assert.fail(`known option form: "${e}"`);
        if (Math.abs(v - truth) < 1e-9) matches.push(m[1]);
    }
    assert.deepEqual(matches, [q.answer], `exactly the option x = L ÷ sin A is correct: "${q.clue}"`);
    assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `));
    assert.equal(q.diagram, null);
}

// ---- applications ---------------------------------------------------------------------
function verifyLadderWall(q) {
    const [d, h] = dollarNums(q.clue);
    const psi = Math.atan2(d, h) * DEG;
    assert.equal(q.answer, `${Math.round(psi)}°`, `${q.clue} → ${q.answer} (exact ${psi.toFixed(3)})`);
    // Realistic ladder: the foot is nearer the wall than the top, and the ladder is at least about 60° to the ground.
    assert.ok(d < h, `foot nearer the wall than the top: "${q.clue}"`);
    const toGround = Math.atan2(h, d) * DEG;
    assert.ok(toGround >= 60, `ladder at ${toGround.toFixed(2)}° to the ground: "${q.clue}"`);
}

// Medium (8B S1): sloping pipe, vertical drop L sin α, nearest mm.
function verifyPipe(q) {
    const [L, al] = dollarNums(q.clue);
    assert.ok(al >= 1 && al <= 8, `small depression: "${q.clue}"`);
    const drop = L * Math.sin(al * RAD);
    assert.equal(q.answer, String(Math.round(drop)), `${q.clue} → ${q.answer} (exact ${drop.toFixed(3)})`);
    assert.equal(q.answerDisplay, `${q.answer} mm`);
}

function verifyDepression(q) {
    const [h, al] = dollarNums(q.clue);
    const exp = Math.round(h / Math.tan(al * RAD));
    assert.equal(q.answer, String(exp), `${q.clue} → ${q.answer} (exact ${(h / Math.tan(al * RAD)).toFixed(2)})`);
    assert.notEqual(al, 45, 'a 45° depression is trivial (distance = height)');
    assert.notEqual(exp, h, 'the answer is not just the given height');
    assert.equal(q.diagram?.type, 'scene');
    assert.equal(q.diagram.dist, exp, 'diagram distance is the answer');
    assert.equal(q.diagram.height, h);
    assert.equal(q.diagram.angle, al);
}

// Hard (8B S4): two depressions from the top of a lighthouse; distance sailed to 1 d.p.
function verifyLighthouse(q) {
    const [h, a1, a2] = dollarNums(q.clue);
    assert.ok(a1 < a2, `the boat comes closer (depression grows): "${q.clue}"`);
    const dist = h / Math.tan(a1 * RAD) - h / Math.tan(a2 * RAD);
    assert.ok(Math.abs(Number(q.answer) - dist) <= 0.05 + 1e-9, `${q.clue} → ${q.answer} (exact ${dist.toFixed(3)})`);
    assert.equal(q.answer, dist.toFixed(1), `one decimal place: "${q.clue}"`);
}

// ---- bearings ---------------------------------------------------------------------------
// Medium (8B S2): reverse bearing, θ ± 180°.
function verifyBackBearing(q) {
    const [th] = dollarNums(q.clue);
    const rev = (th + 180) % 360;
    assert.equal(q.answer, `${pad3(rev)}°T`, `${q.clue} → ${q.answer}`);
    assert.equal(q.answerDisplay, `$${pad3(rev)}$°T`);
    assert.equal(q.diagram.back, true);
    assert.equal(q.diagram.legs[0].bearing, th);
}

// Medium: travel d km on a bearing; the east/west or north/south component to 1 d.p.
function verifyBearingComponent(q) {
    const [d, th] = dollarNums(q.clue);
    const ask = q.diagram.ask;
    const horizontal = ask === 'east' || ask === 'west';
    const comp = horizontal ? d * Math.sin(th * RAD) : d * Math.cos(th * RAD);
    const dir = horizontal ? (comp > 0 ? 'east' : 'west') : (comp > 0 ? 'north' : 'south');
    assert.equal(ask, dir, `diagram asks the direction of the answer: "${q.clue}"`);
    assert.ok(Math.abs(Number(q.answer) - Math.abs(comp)) <= 0.05 + 1e-9, `${q.clue} → ${q.answer} (exact ${comp.toFixed(3)})`);
    assert.equal(q.answerDisplay, `${q.answer} km ${dir}`, q.clue);
    assert.equal(q.diagram.legs[0].bearing, th);
}

// Easy, multiple choice (8B S3): south component is d cos(180° − θ).
function verifySouthMC(q) {
    const [d, th] = dollarNums(q.clue);
    const A = 180 - th;
    const truth = d * Math.cos(A * RAD);
    assert.equal(q.diagram.ask, 'south');
    assert.equal(q.diagram.legs[0].dist, d);
    const matches = [];
    for (const line of q.clue.split('\n').slice(1)) {
        const m = line.match(/^\(([A-D])\) \$(.*)\$$/);
        assert.ok(m, line);
        const e = m[2];
        let v;
        let p;
        if ((p = e.match(/^(\d+) \\(cos|sin|tan) (\d+)°$/))) {
            const f = { cos: Math.cos, sin: Math.sin, tan: Math.tan }[p[2]];
            v = Number(p[1]) * f(Number(p[3]) * RAD);
        } else if ((p = e.match(/^(\d+) \\div \\cos (\d+)°$/))) v = Number(p[1]) / Math.cos(Number(p[2]) * RAD);
        else assert.fail(`known option form: "${e}"`);
        if (Math.abs(v - truth) < 1e-9) matches.push(m[1]);
    }
    assert.deepEqual(matches, [q.answer], `exactly one option is d cos(180° − θ): "${q.clue}"`);
    assert.ok(q.answerDisplay.startsWith(`(${q.answer}) `));
    assert.ok(truth > 0, 'south of the start');
}

// Hard: a north/south leg then an east/west leg. Each leg within the traveller's range.
const CAPS = { hiker: 40, cyclist: 120, car: 500, ship: 600, plane: 2000 };
function verifyBearingCardinal(q) {
    const who = q.clue.match(/^A (hiker|cyclist|car|ship|plane) /)?.[1];
    assert.ok(who, `traveller named: "${q.clue}"`);
    const [dN, b1, dE, b2] = dollarNums(q.clue);
    assert.ok(dN <= CAPS[who] && dE <= CAPS[who], `legs within a ${who}'s range: "${q.clue}"`);
    assert.ok([0, 180].includes(b1) && [90, 270].includes(b2), `legs at a right angle: "${q.clue}"`);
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

// ---- 3D diagonals (Path, Medium) ------------------------------------------------------
function verifyTrig3d(q) {
    if (/cuboid|box/.test(q.clue)) {
        const [a, b] = dollarNums(q.clue);
        const N = Number(q.clue.match(/\\sqrt\{(\d+)\}/)[1]);
        const h = Number(q.answer);
        assert.equal(a * a + b * b + h * h, N, `a² + b² + h² = N: "${q.clue}"`);
        assert.ok(Number.isInteger(h) && h > 0, 'whole height');
        assert.ok(!Number.isInteger(Math.sqrt(N)), 'the diagonal is a surd');
    } else {
        // The clue's diagonal is coef√3, so the edge e must satisfy e√3 = coef√3.
        const coef = Number(q.clue.match(/\$(\d+)\\sqrt\{3\}\$/)[1]);
        assert.ok(Math.abs(Number(q.answer) * Math.sqrt(3) - coef * Math.sqrt(3)) < 1e-9, `${q.clue} → ${q.answer}`);
    }
}

// ---- per-key dispatch -------------------------------------------------------------------
const VERIFY = {
    'trig-ratios/Easy': verifyRatioEasy,
    'trig-ratios/Medium': verifyRatioMedium,
    'trig-ratios/Hard': verifyRatioHard,
    'find-angle/Easy': verifyAngleEasy,
    'find-angle/Medium': verifyAngleDM,
    'find-angle/Hard': verifyJoined,
    'find-side/Medium': (q) => (/\(A\)/.test(q.clue) ? verifySideMC(q) : verifySideDM(q)),
    'find-side/Hard': verifySideDM,
    'applications/Medium': (q) => (/ladder/.test(q.clue) ? verifyLadderWall(q) : verifyPipe(q)),
    'applications/Hard': (q) => (/sail/.test(q.clue) ? verifyLighthouse(q) : verifyDepression(q)),
    'bearings/Easy': verifySouthMC,
    'bearings/Medium': (q) => (q.diagram.back ? verifyBackBearing(q) : verifyBearingComponent(q)),
    'bearings/Hard': verifyBearingCardinal,
    'trig-3d/Medium': verifyTrig3d,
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

// Extra variants: called directly over many seeds; unsupported difficulties return null.
const EXTRA = {
    'find-angle': ['Easy', 'Medium', 'Hard'],
    'find-side': ['Medium', 'Hard'],
    'applications': ['Medium', 'Hard'],
    'bearings': ['Easy', 'Medium', 'Hard'],
    'trig-3d': ['Medium'],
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

test('find-side Medium: both the kite and the rearrangement forms appear', () => {
    const { out } = produce('find-side', 'Medium');
    assert.ok(out.some(q => /\(A\)/.test(q.clue)), 'MC rearrangement produced');
    assert.ok(out.some(q => !/\(A\)/.test(q.clue)), 'kite height produced');
});

test('bearings Medium: both the component and the back-bearing forms appear', () => {
    const { out } = produce('bearings', 'Medium');
    assert.ok(out.some(q => q.diagram.back), 'back bearing produced');
    assert.ok(out.some(q => !q.diagram.back), 'component produced');
});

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
