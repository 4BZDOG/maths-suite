// =============================================================
// test/topics/exam-polish-measure.test.mjs — verifies the exam-style variants added for
//   • Pythagoras extras (measurement.js): naming the hypotenuse without a diagram, and
//     estimating a surd between consecutive whole numbers;
//   • Ratios & Rates extras (measurement.js): speed (walk / jog / cycle, m/s, hours-and-minutes)
//     and fuel (km/L, L/100 km, fuel cost, Medium);
//   • Hard break-even word problems (algebra.js): h in 2–10, several contexts.
// Every answer is recomputed from the clue text, not from the generator's own values.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, approxEqual } from '../_helpers.mjs';
import { mulberry32, NAMES } from '../../generators/genUtils.js';
import { EXAM_OPS as MEAS } from '../../generators/exam/measurement.js';
import { EXAM_OPS as ALG } from '../../generators/exam/algebra.js';

const PYTH = "Pythagoras' Theorem";
const SEEDS = 40;
const DEEP = 300;

// Strip digits, maths spans and names so the same sentence with new numbers / names counts once.
const shape = (clue) => clue
    .replace(/\$[^$]*\$/g, '#')
    .replace(new RegExp(`\\b(${NAMES.join('|')})\\b`, 'g'), 'N');

const isTwoDp = (x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9;

// ── Pythagoras: naming the hypotenuse (Easy, no diagram) ────────────────────
test('Pythagoras naming: the hypotenuse is the side joining the two non-right vertices', () => {
    let naming = 0, mcq = 0;
    const triangles = new Set(), rights = new Set(), wordings = new Set();
    for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = gen({ topic: PYTH, difficulty: 'Easy', count: 8, seed, subOpsFilter: { [PYTH]: ['hypotenuse'] } });
        for (const q of qs) {
            if (!/\$[A-Z]{3}\$/.test(q.clue) || !/right/.test(q.clue)) continue;
            const tri = q.clue.match(/\$([A-Z]{3})\$/)[1];
            const right = q.clue.match(/at \$([A-Z])\$/)[1];
            const expected = tri.split('').filter((x) => x !== right).join('');
            assert.ok(tri.includes(right), `seed${seed}: right-angle vertex ${right} not in ${tri}`);
            if (/^\(A\) /m.test(q.clue)) {
                const opts = [...q.clue.matchAll(/^\([A-D]\) \$([A-Z]{2})\$$/gm)].map((m) => m[1]);
                assert.equal(opts.length, 3, `seed${seed}: MCQ needs 3 options: "${q.clue}"`);
                assert.equal(opts['ABCD'.indexOf(q.answer)], expected, `seed${seed}: MCQ "${q.clue}" → ${q.answer}`);
                assert.equal(opts.filter((o) => o === expected).length, 1, `seed${seed}: duplicate correct option`);
                mcq++;
            } else {
                assert.equal(q.answer, expected, `seed${seed}: "${q.clue}" → "${q.answer}"`);
            }
            assert.equal(q.worked, `The hypotenuse is opposite the right angle at ${right}, so it is ${expected}.`,
                `seed${seed}: worked line`);
            triangles.add(tri);
            rights.add(right);
            wordings.add(shape(q.clue.split('\n')[0]));
            naming++;
        }
    }
    assert.ok(naming >= 20, `only ${naming} naming items across ${SEEDS} seeds`);
    assert.ok(mcq >= 1, 'no MCQ naming item generated');
    assert.ok(triangles.size >= 4, `only ${triangles.size} triangle name(s) used`);
    assert.ok(rights.size >= 3, `right angle only ever at ${[...rights]}`);
    assert.ok(wordings.size >= 4, `only ${wordings.size} naming wordings`);
});

// ── Pythagoras: estimating a surd between consecutive whole numbers ─────────
test('Pythagoras surd estimate: the bounds bracket the square root, Easy and Medium', () => {
    const fn = MEAS[PYTH].hypotenuse.fn;
    let checked = 0;
    const ns = new Set(), wordings = new Set();
    for (const diff of ['Easy', 'Medium']) {
        for (let seed = 1; seed <= DEEP; seed++) {
            const q = fn(mulberry32(seed), diff, {});
            if (!q || !/consecutive whole numbers/.test(q.clue)) continue;
            const n = Number(q.clue.match(/sqrt\{(\d+)\}/)[1]);
            assert.ok(n >= 2 && n <= 150, `${diff}/seed${seed}: n=${n} out of range`);
            assert.ok(!Number.isInteger(Math.sqrt(n)), `${diff}/seed${seed}: ${n} is a perfect square`);
            const k = Math.floor(Math.sqrt(n));
            assert.ok(k * k < n && n < (k + 1) ** 2, `${diff}/seed${seed}: ${n} not between ${k}² and ${(k + 1) ** 2}`);
            assert.equal(q.answer, `${k} and ${k + 1}`, `${diff}/seed${seed}: "${q.clue}" → "${q.answer}"`);
            assert.equal(q.worked, `$${k}^2 = ${k * k}$ and $${k + 1}^2 = ${(k + 1) ** 2}$, so $\\sqrt{${n}}$ lies between $${k}$ and $${k + 1}$`,
                `${diff}/seed${seed}: worked line`);
            ns.add(n);
            wordings.add(shape(q.clue));
            checked++;
        }
    }
    assert.ok(checked >= 40, `only ${checked} surd estimates recomputed`);
    assert.ok(ns.size >= 20, `only ${ns.size} distinct radicands`);
    assert.ok(wordings.size >= 4, `only ${wordings.size} surd wordings`);
});

test('Pythagoras naming extra (direct): no diagram, answer is the side opposite the right angle', () => {
    const fn = MEAS[PYTH].hypotenuse.fn;
    let checked = 0;
    for (let seed = 1; seed <= DEEP; seed++) {
        const q = fn(mulberry32(seed), 'Easy', {});
        if (!q || !/right angle/.test(q.clue) || /consecutive/.test(q.clue)) continue;
        assert.equal(q.diagram, undefined, `seed${seed}: naming extra should have no diagram: "${q.clue}"`);
        const tri = q.clue.match(/\$([A-Z]{3})\$/)[1];
        const right = q.clue.match(/at \$([A-Z])\$/)[1];
        const expected = tri.split('').filter((x) => x !== right).join('');
        const got = /^\(A\) /m.test(q.clue)
            ? [...q.clue.matchAll(/^\([A-D]\) \$([A-Z]{2})\$$/gm)].map((m) => m[1])['ABCD'.indexOf(q.answer)]
            : q.answer;
        assert.equal(got, expected, `seed${seed}: "${q.clue}" → "${q.answer}"`);
        checked++;
    }
    assert.ok(checked >= 40, `only ${checked} naming extras checked`);
});

test('Pythagoras extras appear at Easy: both the naming and the surd item are drawn', () => {
    let naming = 0, surd = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: PYTH, difficulty: 'Easy', count: 8, seed, subOpsFilter: { [PYTH]: ['hypotenuse'] } })) {
            if (/consecutive whole numbers/.test(q.clue)) surd++;
            else if (/\$[A-Z]{3}\$/.test(q.clue) && /right/.test(q.clue)) naming++;
        }
    }
    assert.ok(naming > 0, 'no naming item drawn at Easy');
    assert.ok(surd > 0, 'no surd-estimate item drawn at Easy');
});

// ── Ratios & Rates: speed ───────────────────────────────────────────────────
test('speed: Medium and Hard answers recompute from the clue and are exact to 2 dp', () => {
    const fn = MEAS['Ratios & Rates'].speed.fn;
    const shapes = new Set();
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= DEEP; seed++) {
            const q = fn(mulberry32(seed), diff, {});
            if (!q) continue;
            const c = q.clue;
            let exp;
            let m;
            if ((m = c.match(/covers \$(\d+)\$ km in \$(\d+)\$ hours? and \$(\d+)\$ minutes/)
                || c.match(/completes a \$(\d+)\$ km course in \$(\d+)\$ hours? and \$(\d+)\$ minutes/))) {
                const d = Number(m[1]), T = Number(m[2]) * 60 + Number(m[3]);
                exp = d * 60 / T;
            } else if ((m = c.match(/\$([\d.]+)\$ m\/s/))) {
                exp = Number(m[1]) * 3.6;
            } else {
                const d = Number(c.match(/\$(\d+)\$ m\b/)[1]);
                const t = Number(c.match(/\$(\d+)\$-?\s?minute/)[1]);
                exp = (d / 1000) / (t / 60);
            }
            assert.ok(approxEqual(Number(q.answer), exp, 1e-9), `${diff}/seed${seed}: ${q.answer} ≠ ${exp} | ${c}`);
            assert.ok(isTwoDp(Number(q.answer)), `${diff}/seed${seed}: ${q.answer} is not exact to 2 dp`);
            assert.ok(/km\/h/.test(q.answerDisplay), `${diff}/seed${seed}: answerDisplay "${q.answerDisplay}"`);
            shapes.add(shape(c));
            checked++;
        }
    }
    assert.ok(checked >= 120, `only ${checked} speed answers recomputed`);
    assert.ok(shapes.size >= 8, `only ${shapes.size} speed wordings across the four families`);
});

test('speed: walk, jog and cycle metres-per-minute items are all drawn over seeds', () => {
    const fn = MEAS['Ratios & Rates'].speed.fn;
    const seen = { walk: 0, jog: 0, cycle: 0 };
    for (let seed = 1; seed <= DEEP; seed++) {
        const q = fn(mulberry32(seed), seed % 2 ? 'Medium' : 'Hard', {});
        if (!q || !/minutes?\./.test(q.clue)) continue;
        if (/walks|walk\b/.test(q.clue)) seen.walk++;
        else if (/jogs|jog\b/.test(q.clue)) seen.jog++;
        else if (/cycles|ride\b/.test(q.clue)) seen.cycle++;
    }
    assert.ok(seen.walk > 0 && seen.jog > 0 && seen.cycle > 0, `families drawn: ${JSON.stringify(seen)}`);
});

// ── Ratios & Rates: fuel ────────────────────────────────────────────────────
test('fuel: Easy km/L and Medium L/100 km / cost answers recompute from the clue', () => {
    const fn = MEAS['Ratios & Rates']['unit-rate'].fn;
    const per100Shapes = new Set();
    const counts = { far: 0, perLitre: 0, grass: 0, per100: 0, cost: 0 };
    for (const diff of ['Easy', 'Medium']) {
        for (let seed = 1; seed <= DEEP; seed++) {
            const q = fn(mulberry32(seed), diff, {});
            if (!q) continue;
            const c = q.clue;
            const ans = Number(q.answer);
            if (/is paid/.test(c)) continue; // pay-rate comparison (existing unit-rate item)
            if (/Grass/.test(c)) {
                const [p, n] = [Number(c.match(/\\\$([\d.]+)\$ per/)[1]), Number(c.match(/cover \$(\d+)\$/)[1])];
                assert.ok(approxEqual(ans, Math.round(p * n * 100) / 100), `grass ${ans} | ${c}`);
                counts.grass++;
            } else if (/How far/.test(c)) {
                const [r, v] = [...c.matchAll(/\$(\d+)\$/g)].map((x) => Number(x[1]));
                assert.equal(ans, r * v, `far: ${c}`);
                counts.far++;
            } else if (/Petrol|Fuel costs|fuel for a/.test(c) && /\\\$/.test(c)) {
                const p = Number(c.match(/\\\$([\d.]+)\$/)[1]);
                const u = Number(c.match(/\$([\d.]+)\$ L/)[1]);
                const k = Number(c.match(/\$(\d+)\$ km trip/)[1]) / 100;
                assert.ok(Number.isInteger(k) && k >= 1, `trip not a multiple of 100 km: ${c}`);
                assert.ok(approxEqual(ans, Math.round(p * u * k * 100) / 100, 1e-9), `cost ${ans} | ${c}`);
                assert.ok(isTwoDp(ans), `cost ${ans} not exact to 2 dp`);
                counts.cost++;
            } else if (/\$([\d.]+)\$ L/.test(c) && /100/.test(c) && /L\/100|per \$100\$ km|for every \$100\$ km/.test(c)) {
                const u = Number(c.match(/\$([\d.]+)\$ L/)[1]);
                const ds = [...c.matchAll(/\$(\d+)\$ km/g)].map((x) => Number(x[1])).filter((x) => x !== 100);
                assert.equal(ds.length, 1, `trip distance not found: ${c}`);
                assert.ok(approxEqual(ans, Math.round(u * ds[0] / 100 * 100) / 100, 1e-9), `per100 ${ans} | ${c}`);
                assert.ok(isTwoDp(ans), `per100 ${ans} not exact to 2 dp`);
                per100Shapes.add(shape(c));
                counts.per100++;
            } else {
                // Easy per-litre: "$r$ km per litre" / "$r$ km/L" with the trip or fuel as the other number.
                const nums = [...c.matchAll(/\$(\d+)\$/g)].map((x) => Number(x[1]));
                const [X, r] = /drives/.test(c) ? [nums[0], nums[1]] : [nums[1], nums[0]];
                assert.equal(ans, X / r, `per-litre ${ans} | ${c}`);
                counts.perLitre++;
            }
        }
    }
    assert.ok(counts.per100 >= 20, `only ${counts.per100} L/100 km items`);
    assert.ok(counts.cost >= 10, `only ${counts.cost} fuel-cost items`);
    assert.ok(counts.far >= 10 && counts.perLitre >= 10, `Easy km/L items: ${JSON.stringify(counts)}`);
    assert.ok(per100Shapes.size >= 4, `only ${per100Shapes.size} L/100 km wordings`);
});

// ── Algebra: Hard break-even ────────────────────────────────────────────────
test('break-even (Hard): h is 2–10 (never 1), both totals agree at h, several contexts', () => {
    const fn = ALG.Equations['word-problems'].fn;
    const hs = new Set(), units = new Set();
    let checked = 0;
    for (let seed = 1; seed <= 1500; seed++) {
        const q = fn(mulberry32(seed), 'Hard', {});
        if (!q || !/After how many|For how many/.test(q.clue) || !/charges/.test(q.clue)) continue;
        const h = Number(q.answer);
        assert.ok(h >= 2 && h <= 10 && Number.isInteger(h), `seed${seed}: h=${h} | ${q.clue}`);
        const firms = [...q.clue.matchAll(/charges (?:an? [\w-]+ fee of \$\\\$(\d+)\$ plus )?\$\\\$(\d+)\$/g)]
            .map((m) => ({ fee: Number(m[1] || 0), rate: Number(m[2]) }));
        assert.equal(firms.length, 2, `seed${seed}: two firms expected | ${q.clue}`);
        assert.equal(firms[0].fee + firms[0].rate * h, firms[1].fee + firms[1].rate * h,
            `seed${seed}: totals differ at h=${h} | ${q.clue}`);
        assert.ok(firms.some((f) => f.fee > 0), `seed${seed}: no fee in ${q.clue}`);
        // Unit word and pluralisation in the answer display.
        const unit = q.answerDisplay.replace(/^\$\d+\$ /, '');
        assert.ok(/^(hours|visits|GB|days)$/.test(unit), `seed${seed}: unit "${unit}"`);
        hs.add(h);
        units.add(unit);
        checked++;
    }
    assert.ok(checked >= 150, `only ${checked} break-even items recomputed`);
    assert.ok(hs.size >= 3, `only ${hs.size} distinct h values: ${[...hs]}`);
    assert.ok(units.size === 4, `units seen: ${[...units]}`);
});
