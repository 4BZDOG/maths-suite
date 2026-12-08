// =============================================================
// test/topics/progression-trig.test.mjs
//
// Easy / Medium / Hard must differ in *kind*, not just in number size (see
// difficulty-progression.test.mjs). For the Trigonometry sub-ops below:
//   1. Easy and Hard share no clue shapes (clue text with numbers replaced by #),
//      and Hard shares none with Medium either;
//   2. every Hard question is recomputed here, independently of the generator,
//      from the numbers quoted in its clue.
// Covered: find-angle, applications, bearings, obtuse-angles (Hard branches).
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5 } from '../_helpers.mjs';

const TOPIC = 'Trigonometry';
const SEEDS = 200;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const TOL = 0.051;   // answers are given to 1 d.p.

// numbers in a clue, in order, ignoring the "(to 1 d.p.)" / "(to the nearest degree)" instructions
const nums = (c) => [...c.replace(/\(?to 1 d\.p\.\)?/g, '').replace(/\(to the nearest degree\)/g, '')
    .matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
const shape = (c) => c.replace(/\d+(\.\d+)?/g, '#');
const pad3 = (n) => String(n).padStart(3, '0');
const cot = (x) => 1 / Math.tan(x * RAD);

function collect(op, diff) {
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genStage5({ topic: TOPIC, difficulty: diff, count: 6, seed, subOpsFilter: { [TOPIC]: [op] } })) {
            assert.equal(typeof q.worked, 'string', `no worked solution: ${q.clue}`);
            assert.ok(q.worked.trim().length > 0, `empty worked solution: ${q.clue}`);
            out.push(q);
        }
    }
    assert.ok(out.length > 100, `${op}/${diff}: only ${out.length} questions`);
    return out;
}
const shapesOf = (qs) => new Set(qs.map(q => shape(q.clue)));

for (const op of ['find-angle', 'applications', 'bearings', 'obtuse-angles']) {
    test(`${op}: Easy, Medium and Hard clue shapes are disjoint at Hard, and each has >= 4 shapes`, () => {
        const e = shapesOf(collect(op, 'Easy'));
        const m = shapesOf(collect(op, 'Medium'));
        const h = shapesOf(collect(op, 'Hard'));
        assert.ok(e.size >= 4, `${op} Easy: only ${e.size} shapes`);
        assert.ok(h.size >= 4, `${op} Hard: only ${h.size} shapes`);
        assert.deepEqual([...h].filter(s => e.has(s)), [], `${op}: Easy and Hard share clue shapes`);
        assert.deepEqual([...h].filter(s => m.has(s)), [], `${op}: Medium and Hard share clue shapes`);
    });
}

test('find-angle Hard: apex, shadow, joined-triangle and Pythagoras-first angles recompute from the clue', () => {
    const counts = { apex: 0, shadow: 0, joined: 0, leg: 0 };
    for (const q of collect('find-angle', 'Hard')) {
        const dmA = q.answer.match(/^(\d+)°(\d{2})′$/);   // exam variant: degrees and minutes
        const ans = dmA ? Number(dmA[1]) + Number(dmA[2]) / 60 : Number(q.answer.replace('°', ''));
        const [x, y] = nums(q.clue);
        let exp;
        if (/ABCD/.test(q.clue)) {
            // joined right triangles: AC = √(AD² + DC²), then cos∠BAC = AB / AC
            const lab = (l) => Number(q.clue.match(new RegExp(`${l} = (\\d+)`))[1]);
            const AD = lab('AD'), DC = lab('DC'), AB = lab('AB');
            exp = Math.acos(AB / Math.hypot(AD, DC)) * DEG; counts.joined++;
        } else if (/isosceles/.test(q.clue)) {
            // base x, perpendicular height y: apex = 2·atan((x/2)/y)
            exp = 2 * Math.atan2(x / 2, y) * DEG; counts.apex++;
        } else if (/shadow/.test(q.clue)) {
            // height x, shadow y: angle of elevation = atan(x/y)
            exp = Math.atan2(x, y) * DEG; counts.shadow++;
        } else if (/hypotenuse/.test(q.clue)) {
            // hypotenuse x, shorter leg y: the other leg b = √(x² − y²), θ opposite b
            const b = Math.sqrt(x * x - y * y);
            assert.ok(b > y, `leg ${b} should be longer than ${y}: ${q.clue}`);
            exp = Math.asin(b / x) * DEG; counts.leg++;
        } else {
            assert.fail(`unrecognised Hard find-angle clue: ${q.clue}`);
        }
        assert.ok(/°$|′$/.test(q.answer), q.answer);
        assert.ok(Math.abs(ans - exp) <= TOL, `${q.clue} → ${q.answer} (expected ${exp.toFixed(2)})`);
    }
    assert.ok(counts.apex > 10 && counts.joined > 10 && counts.leg > 10, `coverage thin: ${JSON.stringify(counts)}`);
});

test('applications Hard: two-triangle and reverse questions recompute from the clue', () => {
    const counts = { tower: 0, cliff: 0, reverse: 0 };
    for (const q of collect('applications', 'Hard')) {
        const ans = Number(q.answer);
        const [x, y, z] = nums(q.clue);
        let exp, tol = TOL;
        if (/Walking|walks/.test(q.clue) && /tower/.test(q.clue)) {
            // d = h(cot α − cot β): walk d m towards a tower, elevation α (far) then β (near)
            exp = x / (cot(y) - cot(z)); counts.tower++;
        } else if (/Two points/.test(q.clue)) {
            exp = x / (cot(y) - cot(z)); counts.tower++;
        } else if (/cliff|lookout|lighthouse/.test(q.clue)) {
            // distance sailed = h(cot α − cot β): cliff/lookout/lighthouse height x, depressions y then z
            exp = x * (cot(y) - cot(z)); counts.cliff++;
        } else if (/tree is/.test(q.clue)) {
            // tree x m tall, elevation y°: distance from the base = x / tan y (angle is rounded, so allow 0.5 m)
            exp = x / Math.tan(y * RAD); counts.reverse++;
            tol = x / Math.sin(y * RAD) ** 2 * 0.000873 + 0.01;   // |d(exp)/dθ| × (0.05° rounding of θ)
        } else if (/elevation/.test(q.clue)) {
            // distance x m, elevation y°: height = x tan y (angle is rounded, so allow 0.5 m)
            exp = x * Math.tan(y * RAD); counts.reverse++;
            tol = x / Math.cos(y * RAD) ** 2 * 0.000873 + 0.01;   // |d(exp)/dθ| × (0.05° rounding of θ)
        } else if (/boat/.test(q.clue) && /depression/.test(q.clue)) {
            // one angle of depression from a tower of height x: distance = x / tan y (nearest metre)
            exp = x / Math.tan(y * RAD); tol = 0.5;
        } else {
            assert.fail(`unrecognised Hard application clue: ${q.clue}`);
        }
        assert.match(q.answerDisplay, / m$/, q.answerDisplay);
        assert.ok(Math.abs(ans - exp) <= tol, `${q.clue} → ${q.answer} (expected ${exp.toFixed(2)})`);
    }
    assert.ok(counts.tower > 10 && counts.cliff > 10 && counts.reverse > 10, `coverage thin: ${JSON.stringify(counts)}`);
});

test('bearings Hard: resultant bearing and distance recompute from both legs (vector sum)', () => {
    let bearings = 0, dists = 0;
    for (const q of collect('bearings', 'Hard')) {
        const [d1, b1, d2, b2] = nums(q.clue);
        // independent of the generator: displacement = d1·(sin b1, cos b1) + d2·(sin b2, cos b2)
        const E = d1 * Math.sin(b1 * RAD) + d2 * Math.sin(b2 * RAD);
        const N = d1 * Math.cos(b1 * RAD) + d2 * Math.cos(b2 * RAD);
        // right-angled legs (exam variant, closing distance) are verified in exam-trigonometry.test.mjs
        if (Math.abs((b2 - b1 + 360) % 360 - 90) <= 1 || Math.abs((b1 - b2 + 360) % 360 - 90) <= 1) {
            dists++;
            assert.ok(Math.abs(Number(q.answer) - Math.hypot(E, N)) <= TOL, `${q.clue} → ${q.answer}`);
            continue;
        }
        assert.ok(Math.abs((b2 - b1 + 360) % 360 - 90) > 1 && Math.abs((b1 - b2 + 360) % 360 - 90) > 1,
            `legs should not be perpendicular: ${q.clue}`);
        if (q.answer.includes('°')) {
            const brg = Math.round((Math.atan2(E, N) * DEG + 360) % 360);
            assert.equal(q.answer, `${pad3(brg)}°`, `${q.clue} → ${q.answer} (vector bearing ${brg})`);
            bearings++;
        } else {
            const dist = Math.hypot(E, N);
            assert.ok(Math.abs(Number(q.answer) - dist) <= TOL, `${q.clue} → ${q.answer} (expected ${dist.toFixed(2)})`);
            dists++;
        }
    }
    assert.ok(bearings > 10 && dists > 10, `coverage thin: bearings ${bearings}, distances ${dists}`);
});

test('obtuse-angles Hard: ambiguous sine rule, obtuse area and cosine rule recompute from the clue', () => {
    const counts = { ambiguous: 0, area: 0, cosine: 0 };
    for (const q of collect('obtuse-angles', 'Hard')) {
        const ans = Number(q.answer);
        const [x, y, z] = nums(q.clue);
        let exp;
        if (/angle B|\$B\$/.test(q.clue)) {
            // a = x, b = y, A = z: sin B = b sin A / a; the obtuse B = 180° − sin⁻¹(…), valid only if A < sin⁻¹(…)
            const acute = Math.asin(y * Math.sin(z * RAD) / x) * DEG;
            assert.ok(z < acute, `obtuse B not valid (A ${z} ≥ ${acute.toFixed(1)}): ${q.clue}`);
            exp = 180 - acute; counts.ambiguous++;
        } else if (/area/.test(q.clue)) {
            // a = x, b = y, obtuse included angle C = z
            assert.ok(z > 90, `included angle should be obtuse: ${q.clue}`);
            exp = 0.5 * x * y * Math.sin(z * RAD); counts.area++;
        } else if (/cosine rule/.test(q.clue)) {
            assert.ok(z > 90, `included angle should be obtuse: ${q.clue}`);
            exp = Math.sqrt(x * x + y * y - 2 * x * y * Math.cos(z * RAD)); counts.cosine++;
        } else {
            assert.fail(`unrecognised Hard obtuse-angles clue: ${q.clue}`);
        }
        assert.ok(Math.abs(ans - exp) <= TOL, `${q.clue} → ${q.answer} (expected ${exp.toFixed(2)})`);
    }
    assert.ok(counts.ambiguous > 10 && counts.area > 10 && counts.cosine > 10, `coverage thin: ${JSON.stringify(counts)}`);
});
