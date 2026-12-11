// =============================================================
// test/topics/audit-invariants.test.mjs — property checks over many seeds.
//
// Each test generates 1,000 seeds (8 questions a seed) for one template family and checks
// an invariant that the printed clue and answer must satisfy, recomputed from the clue text:
//   - ratio:    a : b = c : □  →  a·□ = b·c, and a ≠ b (not a trivial 1 : 1)
//   - fractions: part-whole "is now full" sums stay within one whole, 0 < result ≤ 1
//   - rectangles: length ≥ width in every area / perimeter / algebra prompt
//   - rounding: fixedHU / round() are ROUND_HALF_UP on the printed decimal
//   - units:    a measured answer carries its unit; "Find x" answers carry none
//   - index form: products above 1000 are written as a single power
//   - answer shape: multi-part prompts return both parts; Yes/No corrections return "No, value"
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen } from '../_helpers.mjs';
import { round, fixedHU } from '../../generators/genUtils.js';

const SEEDS = 1000;
const COUNT = 8;

function each(topic, diffs, fn) {
    for (const difficulty of diffs) {
        for (let seed = 1; seed <= SEEDS; seed++) {
            for (const q of gen({ topic, difficulty, count: COUNT, seed })) fn(q, difficulty, seed);
        }
    }
}

// ---- rounding ----------------------------------------------------------------------
test('rounding: round() and fixedHU are ROUND_HALF_UP on the printed decimal', () => {
    assert.equal(round(2.385, 2), 2.39);          // 2.385 * 100 is 238.49999… in binary
    assert.equal(fixedHU(2.385, 2), '2.39');
    assert.equal(fixedHU(3.865, 2), '3.87');
    assert.equal(fixedHU(1.005, 2), '1.01');
    assert.equal(round(0.1 + 0.2, 2), 0.3);
    assert.equal(round(-2.5, 0), -3);             // ties go away from zero
    assert.equal(fixedHU(-0.001, 2), '0.00');
    // Exhaustive check against the decimal string: n.xyz rounded to 2 d.p.
    for (let k = 0; k < 20000; k++) {
        const scaled = k * 5 + 1;                    // 0.001 … 100.000 in steps of 0.005
        const text = (scaled / 1000).toFixed(3);      // exact three-place decimal
        const [whole, frac] = text.split('.');
        const third = Number(frac[2]);
        let cents = Number(whole) * 100 + Number(frac.slice(0, 2)) + (third >= 5 ? 1 : 0);
        const expected = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
        assert.equal(fixedHU(Number(text), 2), expected, `rounding ${text}`);
    }
});

// ---- ratios ------------------------------------------------------------------------
// Reads "$p : q = r : s$" with one \square or x, and returns the value of the missing term.
function solveRatio(clue) {
    const m = clue.match(/\$\s*(\d+)\s*:\s*(\d+)\s*=\s*(\d+|\\square|x)\s*:\s*(\d+|\\square|x)\s*\$/) ||
              clue.match(/\$\s*(\d+)\s*:\s*(\\square|x|\d+)\s*=\s*(\d+)\s*:\s*(\d+)\s*\$/);
    if (!m) return null;
    const isMissing = t => t === '\\square' || t === 'x';
    const t = [m[1], m[2], m[3], m[4]];
    const idx = t.findIndex(isMissing);
    const v = t.map(x => (isMissing(x) ? null : Number(x)));
    if (idx === 0) return { a: null, b: v[1], c: v[2], d: v[3], missing: 'a' };
    if (idx === 1) return { a: v[0], b: null, c: v[2], d: v[3], missing: 'b' };
    if (idx === 2) return { a: v[0], b: v[1], c: null, d: v[3], missing: 'c' };
    return { a: v[0], b: v[1], c: v[2], d: null, missing: 'd' };
}

test('ratios: equivalent-ratio answers satisfy a·d = b·c, with a ≠ b (1,000 seeds)', () => {
    let checked = 0;
    each('Ratios & Rates', ['Easy', 'Medium', 'Hard'], (q, diff, seed) => {
        if (!/equivalent|missing value|Complete/i.test(q.clue)) return;
        const r = solveRatio(q.clue);
        if (!r) return;
        const ans = Number(q.answer);
        const L = `${diff}/seed${seed}: ${q.clue} → ${q.answer}`;
        // a : b = c : d  ⇒  a·d = b·c; solve for whichever term is missing
        const { a, b, c, d } = r;
        if (r.missing === 'd') assert.equal(a * ans, b * c, L);
        if (r.missing === 'c') assert.equal(a * d, b * ans, L);
        if (r.missing === 'b') assert.equal(ans * c, a * d, L);
        if (r.missing === 'a') assert.equal(ans * d, b * c, L);
        // the ratio is not 1 : 1 (the two given terms differ)
        if (a !== null && b !== null) assert.notEqual(a, b, L);
        checked++;
    });
    assert.ok(checked > 1000, `only ${checked} equivalent-ratio questions checked`);
});

// ---- fractions ---------------------------------------------------------------------
test('fractions: container part-whole sums stay within one whole (1,000 seeds)', () => {
    let checked = 0;
    each('Fractions', ['Medium'], (q, diff, seed) => {
        if (!/is now full|fraction is now full/i.test(q.clue)) return;
        const fr = [...q.clue.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)].map(m => [Number(m[1]), Number(m[2])]);
        assert.equal(fr.length, 2, `${q.clue}`);
        const [[n1, d1], [n2, d2]] = fr;
        const sum = n1 / d1 + n2 / d2;
        assert.ok(sum > 0 && sum <= 1 + 1e-12, `${diff}/seed${seed}: ${q.clue} sums to ${sum}`);
        checked++;
    });
    assert.ok(checked > 0, 'the container wording never appeared');
});

// ---- rectangles --------------------------------------------------------------------
test('rectangles: length is never shorter than width (area, perimeter, algebra)', () => {
    let checked = 0;
    for (const topic of ['Length', 'Area', 'Algebra']) {
        each(topic, ['Easy', 'Medium', 'Hard'], (q, diff, seed) => {
            // Only prompts that name a length and a width (a "measuring a by b" figure is not a rule of its own)
            const m = q.clue.match(/length \$(\d+)\$ [a-zA-Z²]+,? (?:and )?width \$(\d+)\$/);
            if (!m) return;
            checked++;
            assert.ok(Number(m[1]) >= Number(m[2]), `${diff}/seed${seed}: ${q.clue}`);
        });
    }
    assert.ok(checked > 200, `only ${checked} rectangles checked`);
});

test('rectangles: the P = 2(l + w) solve-for-l prompt gives l ≥ w', () => {
    let checked = 0;
    each('Equations', ['Easy', 'Medium', 'Hard'], (q, diff, seed) => {
        const m = q.clue.match(/Find \$l\$ when \$P = (\d+)\$ and \$w = (\d+)\$/);
        if (!m) return;
        checked++;
        assert.ok(Number(q.answer) >= Number(m[2]), `${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
    });
    assert.ok(checked > 0, 'the solve-for-l prompt never appeared');
});

// ---- units -------------------------------------------------------------------------
test('units: measured word problems carry their unit; "Find x" answers carry none (1,000 seeds)', () => {
    const UNIT = /\s(cm²|m²|km²|cm³|m³|mL|cm|mm|km|kg|m|L)$/;
    let withUnit = 0, findX = 0;
    for (const topic of ['Length', 'Area', 'Volume']) {
        each(topic, ['Easy', 'Medium', 'Hard'], (q, diff, seed) => {
            if (/\bFind (the value of )?\$?x\$?(\s|\.|,|\?|$)/.test(q.clue)) {
                findX++;
                assert.ok(!UNIT.test(String(q.answerDisplay)), `${diff}/seed${seed}: ${q.clue} → ${q.answerDisplay}`);
            }
            if (/\bhow many\b|\bpercent|\bdiscount|\bper\b/i.test(q.clue)) return;
            if (/Find (the value of )?\$?x\$?/.test(q.clue)) return;
            if (/^\$?-?[\d.]+\$?$/.test(String(q.answerDisplay).trim()) && /\b(cm|km|kg)\b/.test(q.clue.replace(/\$[^$]*\$/g, ' '))) {
                // every bare number here should have been given the clue's unit
                assert.fail(`${diff}/seed${seed}: no unit on "${q.answerDisplay}" for ${q.clue}`);
            }
            if (UNIT.test(String(q.answerDisplay))) withUnit++;
        });
    }
    assert.ok(withUnit > 200, `only ${withUnit} unit answers checked`);
    assert.ok(findX > 20, `only ${findX} "Find x" questions checked`);
});

// ---- index form ---------------------------------------------------------------------
test('indices: products above 1000 are written as one power (1,000 seeds)', () => {
    let checked = 0;
    each('Indices', ['Easy', 'Medium', 'Hard'], (q, diff, seed) => {
        if (!/leaving your answer (?:\*|\{\{constraint:)?in index form/.test(q.clue)) return;
        checked++;
        assert.match(String(q.answer), /^\d+\^\d+$/, `${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
        const [base, sum] = String(q.answer).split('^').map(Number);
        assert.ok(base ** sum > 1000, `${diff}/seed${seed}: ${q.answer} is not above 1000 — it should be a number`);
    });
    assert.ok(checked > 20, `only ${checked} index-form answers checked`);
});

// ---- answer shape --------------------------------------------------------------------
test('answer shape: Pythagoras rearrangements print the formula and the value (1,000 seeds)', () => {
    let checked = 0;
    each("Pythagoras' Theorem", ['Hard'], (q, diff, seed) => {
        if (!/Rearrange Pythagoras|Make .* the subject/.test(q.clue)) return;
        checked++;
        assert.ok(/;/.test(String(q.answerDisplay)), `${diff}/seed${seed}: ${q.clue} → ${q.answerDisplay}`);
        assert.ok(/=/.test(String(q.answerDisplay)), `${q.answerDisplay}`);
    });
    assert.ok(checked > 50);
});

test('answer shape: Yes/No "is he correct?" answers return "No, value" (1,000 seeds)', () => {
    let checked = 0;
    each('Integers', ['Easy', 'Medium', 'Hard'], (q, diff, seed) => {
        if (!/Is he correct\? If not/.test(q.clue)) return;
        checked++;
        assert.match(String(q.answer), /^No, \d+$/, `${diff}/seed${seed}: ${q.clue} → ${q.answer}`);
    });
    assert.ok(checked > 20, `only ${checked} yes/no corrections checked`);
});
