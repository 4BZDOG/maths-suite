// =============================================================
// test/topics/gap-branches.test.mjs — verifiers for the Easy / Medium branches
// added to fill per-difficulty gaps in the ORIGINAL topic generators:
//
//   Integers      divide            (Easy: signed division, exact quotients)
//   Decimals      multiply-divide   (Medium: decimal division, terminating answers)
//   Rounding      decimal-places    (Easy: 1 or 2 d.p.)
//   Rounding      sig-figs          (Easy: 1 or 2 s.f.)
//   Percentages   reverse-change    (Easy: find the whole; percentage increase/decrease)
//
// Each answer is recomputed here from the numbers printed in the clue (or the
// worked line), using independent BigInt / integer arithmetic, not the generator's.
//
// The exam-style variants in generators/exam/ share these sub-op keys. They are
// removed for this file (as the coverage probe does) so the tests exercise the
// original generators only. node --test runs each file in its own process, so
// this does not leak into other suites.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, ungroup } from '../_helpers.mjs';
import { EXAM_OPS } from '../../generators/exam/index.js';

for (const topic of Object.keys(EXAM_OPS)) {
    for (const key of Object.keys(EXAM_OPS[topic])) {
        if (!EXAM_OPS[topic][key].exclusive) delete EXAM_OPS[topic][key];
    }
}

const SEEDS = 300;
const COUNT = 8;

// Every requested question must come back (an option that returns null would
// silently shrink a page).
function genAll(topic, difficulty, key, seed) {
    const qs = gen({ topic, difficulty, count: COUNT, seed, subOpsFilter: { [topic]: [key] } });
    assert.equal(qs.length, COUNT, `${topic}/${key}/${difficulty} seed ${seed}: returned ${qs.length}/${COUNT}`);
    return qs;
}

// Shape = clue with every number wildcarded. Needs ≥ 4 for a page to fill.
function shapesOf(qs) {
    return new Set(qs.map(q => q.clue.replace(/-?\d+(\.\d+)?/g, '#')));
}

// Exact decimal → { n: BigInt, dp } so comparisons never touch floats.
function toScaled(str) {
    const neg = str.startsWith('-');
    const [ip, fp = ''] = str.replace('-', '').split('.');
    const n = BigInt(ip + fp) * (neg ? -1n : 1n);
    return { n, dp: fp.length };
}

// Exact check that quotient × divisor === dividend, all as scaled decimals.
function quotientHolds(quot, div, dividend) {
    const a = toScaled(quot), b = toScaled(div), c = toScaled(dividend);
    // a.n/10^a.dp × b.n/10^b.dp === c.n/10^c.dp
    const lhs = a.n * b.n * (10n ** BigInt(c.dp));
    const rhs = c.n * (10n ** BigInt(a.dp + b.dp));
    return lhs === rhs;
}

// ---------------- Integers: Easy divide ------------------------
test('Integers divide Easy: exact integer quotient, recomputed from the clue', () => {
    let checked = 0, signed = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genAll('Integers', 'Easy', 'divide', seed)) {
            const label = `seed${seed}: "${q.clue}" → ${q.answer}`;
            // The first two integers in the clue are the dividend and the divisor, in that order.
            const nums = [...q.clue.matchAll(/-?\d+/g)].map(m => Number(m[0]));
            assert.ok(nums.length >= 2, `need dividend and divisor — ${label}`);
            const [n, d] = nums;
            const ans = Number(q.answer);
            assert.ok(Number.isInteger(ans), `non-integer answer — ${label}`);
            assert.notEqual(d, 0, `zero divisor — ${label}`);
            assert.equal(n, d * ans, `wrong quotient (expected ${n / d}) — ${label}`);
            if (n < 0 || d < 0) signed++;
            checked++;
        }
    }
    assert.ok(checked >= 2000, `only ${checked} Easy divide questions checked`);
    assert.ok(signed > checked * 0.3, `signed (negative) divisions too rare: ${signed}/${checked}`);
});

test('Integers divide Easy: at least 4 clue shapes', () => {
    const shapes = new Set();
    for (let seed = 1; seed <= 40; seed++) for (const s of shapesOf(genAll('Integers', 'Easy', 'divide', seed))) shapes.add(s);
    assert.ok(shapes.size >= 4, `only ${shapes.size} distinct Easy divide shapes`);
});

// ---------------- Decimals: Medium division ---------------------
test('Decimals multiply-divide Medium: division answers are exact quotients', () => {
    let divs = 0, muls = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genAll('Decimals', 'Medium', 'multiply-divide', seed)) {
            const label = `seed${seed}: "${q.clue}" → ${q.answer} (${q.worked})`;
            const w = q.worked.match(/\$([\d.]+) \\div ([\d.]+) = ([\d.]+)\$/);
            if (!w) {
                // Not a division worked line: must then be a multiplication.
                assert.match(q.worked, /\\times/, `neither division nor multiplication — ${label}`);
                muls++;
                continue;
            }
            const [, dividend, divisor, quot] = w;
            // Same value; the working may carry the answer's money places (1.20 for $1.20).
            assert.equal(Number(quot), Number(q.answer), `worked result differs from answer — ${label}`);
            assert.ok(quotientHolds(quot, divisor, dividend), `quotient × divisor ≠ dividend — ${label}`);
            // The clue must carry the same dividend and divisor.
            assert.ok(q.clue.includes(dividend) && q.clue.includes(divisor), `clue numbers differ from working — ${label}`);
            divs++;
        }
    }
    assert.ok(divs > 300, `only ${divs} Medium decimal divisions checked`);
    assert.ok(muls > 0, 'Medium multiplication should still appear alongside division');
});

test('Decimals multiply-divide Medium: at least 4 clue shapes for division', () => {
    const shapes = new Set();
    for (let seed = 1; seed <= 40; seed++) {
        for (const q of genAll('Decimals', 'Medium', 'multiply-divide', seed)) {
            if (/\\div/.test(q.worked)) shapes.add(q.clue.replace(/-?\d+(\.\d+)?/g, '#'));
        }
    }
    assert.ok(shapes.size >= 4, `only ${shapes.size} distinct Medium division shapes`);
});

// ---------------- Rounding: Easy decimal places -----------------
// Independent half-up rounding of a decimal string to dp places, via BigInt.
function roundHalfUpStr(src, dp) {
    const [ip, fp] = src.split('.');
    const digits = ip + fp;                       // scaled by 10^(dp+1)
    const keepLen = ip.length + dp;
    const next = Number(digits[keepLen]);
    const v = BigInt(digits.slice(0, keepLen)) + (next >= 5 ? 1n : 0n);
    const s = v.toString().padStart(dp + 1, '0');
    return { answer: `${s.slice(0, -dp)}.${s.slice(-dp)}`, deciding: next };
}

test('Rounding decimal-places Easy: answer and deciding digit recomputed', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genAll('Rounding', 'Easy', 'decimal-places', seed)) {
            const label = `seed${seed}: "${q.clue}" → ${q.answer} / ${q.worked}`;
            const div = q.clue.match(/\$(\d+) \\div (\d+)/);
            const disp = q.clue.match(/(\d+\.\d+)\\ldots/);
            const dpc = q.clue.match(/(\d) (?:decimal places?|d\.p\.)/);
            if (disp) {
                // Calculator display: check the shown digits against p ÷ q, then round p ÷ q itself.
                assert.ok(div && dpc, `unparseable calculator clue — ${label}`);
                const [, p, d] = div;
                const shown = disp[1];
                const dpTxt = dpc[1];
                const dp = Number(dpTxt);
                const P = BigInt(p), D = BigInt(d);
                const places = shown.split('.')[1].length;
                const trunc = (P * 10n ** BigInt(places)) / D;
                const tStr = trunc.toString().padStart(places + 1, '0');
                assert.equal(shown, `${tStr.slice(0, -places)}.${tStr.slice(-places)}`, `display digits wrong — ${label}`);
                const { answer } = roundHalfUpStr(shown.slice(0, shown.indexOf('.') + dp + 2), dp);
                assert.equal(q.answer, answer, `wrong answer — ${label}`);
                checked++;
                continue;
            }
            const which = q.clue.match(/^Which .*?\$(\d+\.\d)\$.*?\$1\$ decimal place\?/);
            if (which) {
                // Multiple choice: exactly the keyed option rounds to the target.
                const opts = [...q.clue.matchAll(/\(([A-D])\) \$(\d+\.\d\d)\$/g)];
                assert.equal(opts.length, 4, `expected four options — ${label}`);
                const hits = opts.filter((o) => roundHalfUpStr(o[2], 1).answer === which[1]).map((o) => o[1]);
                assert.deepEqual(hits, [q.answer], `keyed option is not the only match — ${label}`);
                checked++;
                continue;
            }
            const src = q.clue.match(/\$(\d+\.\d+)\$/);
            const dpm = q.clue.match(/(\d) (?:decimal places?|d\.p\.)/);
            assert.ok(src && dpm, `unparseable clue — ${label}`);
            const dp = Number(dpm[1]);
            assert.equal(src[1].split('.')[1].length, dp + 1, `source must carry one extra place — ${label}`);
            const { answer, deciding } = roundHalfUpStr(src[1], dp);
            assert.equal(q.answer, answer, `wrong answer — ${label}`);
            const note = q.worked.match(/d\.p\. digit \$(\d)\$ (≥ 5, round up|< 5, round down)/);
            assert.ok(note, `no deciding-digit note — ${label}`);
            assert.equal(Number(note[1]), deciding, `wrong deciding digit — ${label}`);
            assert.equal(note[2] === '≥ 5, round up', deciding >= 5, `wrong direction — ${label}`);
            checked++;
        }
    }
    assert.ok(checked > 1500, `only ${checked} decimal-place questions verified`);
});

test('Rounding decimal-places Easy: at least 4 clue shapes', () => {
    const shapes = new Set();
    for (let seed = 1; seed <= 40; seed++) for (const s of shapesOf(genAll('Rounding', 'Easy', 'decimal-places', seed))) shapes.add(s);
    assert.ok(shapes.size >= 4, `only ${shapes.size} distinct Easy decimal-place shapes`);
});

// ---------------- Rounding: Easy significant figures -------------
// Independent round-half-up to k significant figures of a positive integer string.
function roundSigFiguresStr(nStr, k) {
    const keep = nStr.slice(0, k);
    const next = Number(nStr[k] ?? 0);
    const v = BigInt(keep) + (next >= 5 ? 1n : 0n);
    return { answer: (v * 10n ** BigInt(nStr.length - k)).toString(), next };
}

test('Rounding sig-figs Easy: answer and next-digit note recomputed', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genAll('Rounding', 'Easy', 'sig-figs', seed)) {
            const label = `seed${seed}: "${q.clue}" → ${q.answer} / ${q.worked}`;
            const nm = ungroup(q.clue).match(/\$(\d+)\$/);
            const km = q.clue.match(/(\d) (?:significant figures?|s\.f\.)/);
            assert.ok(nm && km, `unparseable clue — ${label}`);
            const k = Number(km[1]);
            assert.ok(k === 1 || k === 2, `Easy should use 1 or 2 s.f. — ${label}`);
            const { answer, next } = roundSigFiguresStr(nm[1], k);
            assert.equal(q.answer, answer, `wrong answer — ${label}`);
            const note = q.worked.match(/next digit \$(\d)\$ (≥ 5, round up|< 5, round down)/);
            assert.ok(note, `no next-digit note — ${label}`);
            assert.equal(Number(note[1]), next, `wrong next digit — ${label}`);
            checked++;
        }
    }
    assert.ok(checked > 1500, `only ${checked} sig-fig questions verified`);
});

test('Rounding sig-figs Easy: at least 4 clue shapes', () => {
    const shapes = new Set();
    for (let seed = 1; seed <= 40; seed++) for (const s of shapesOf(genAll('Rounding', 'Easy', 'sig-figs', seed))) shapes.add(s);
    assert.ok(shapes.size >= 4, `only ${shapes.size} distinct Easy sig-fig shapes`);
});

// ---------------- Percentages: Easy reverse-change ----------------
test('Percentages reverse-change Easy: whole and percentage change recomputed', () => {
    let wholes = 0, changes = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genAll('Percentages', 'Easy', 'reverse-change', seed)) {
            const label = `seed${seed}: "${q.clue}" → ${q.answer} (${q.worked})`;
            const nums = [...q.clue.matchAll(/\d+/g)].map(m => Number(m[0]));
            const ans = Number(q.answer);
            assert.ok(Number.isInteger(ans) && ans > 0, `answer not a positive whole number — ${label}`);
            if (/of a number|of it is|Taking/.test(q.clue)) {
                // "p% of a number is x": whole × p / 100 = x, so whole × p = x × 100 exactly.
                const [pct, part] = nums;
                assert.equal(ans * pct, part * 100, `wrong whole number — ${label}`);
                wholes++;
            } else {
                // "from old to new … percentage increase/decrease": |new − old| × 100 / old = answer.
                const [old, nw] = nums;
                const up = /percentage increase/.test(q.clue);
                const down = /percentage decrease/.test(q.clue);
                assert.ok(up !== down, `direction unclear — ${label}`);
                assert.ok(up ? nw > old : nw < old, `direction does not match the numbers — ${label}`);
                assert.equal(Math.abs(nw - old) * 100, ans * old, `wrong percentage change — ${label}`);
                assert.equal(q.answerDisplay, `${ans}%`, `display should read as a percentage — ${label}`);
                changes++;
            }
        }
    }
    assert.ok(wholes > 300 && changes > 300, `coverage too low: wholes ${wholes}, changes ${changes}`);
});

test('Percentages reverse-change Easy: at least 4 clue shapes', () => {
    const shapes = new Set();
    for (let seed = 1; seed <= 40; seed++) for (const s of shapesOf(genAll('Percentages', 'Easy', 'reverse-change', seed))) shapes.add(s);
    assert.ok(shapes.size >= 4, `only ${shapes.size} distinct Easy reverse-change shapes`);
});
