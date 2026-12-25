// =============================================================
// test/topics/stage5-wording.test.mjs — regression checks for the Stage 5 wording and key fixes.
//
//  1. Scientific notation: each power of ten is bracketed; mantissa shown to 3 s.f.
//  2. Parabola key says maximum/minimum (as asked) and the direction.
//  3. Bearing displacement: "north or south" / "east or west" with the distance to 1 d.p.
//  4. Simultaneous equations: a context only where every equation means something.
//  5. Money answers carry a dollar sign; depreciation is rounded half-up to the cent exactly.
//  6. Signs in expressions are spaced on both sides ("x² + 28x + 24", "x² - 2x - 15").
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { plainText } from '../../core/semanticMarkup.js';

function gen(topic, op, difficulty, { count = 12, seeds = 6, stage = 'Stage 5' } = {}) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        out.push(...generateMathsQuestions({ subTopic: topic, difficulty, count, seed,
            subOpsFilter: { [topic]: [op] }, stage, includePath: true }));
    }
    return out;
}

test('Scientific notation: powers of ten are bracketed, mantissa keeps 3 s.f.', () => {
    let checked = 0;
    for (const difficulty of ['Medium', 'Hard']) {
        for (const q of gen('Rounding', 'sci-notation', difficulty)) {
            if (/10\^\{k\}/.test(q.clue)) {
                // exam variant (generators/exam/indices.js): "$plain = m × 10^{k}$", answer is the integer k
                assert.match(q.answer, /^-?\d+$/, `integer power of ten: ${q.answer}`);
                assert.equal(q.answerDisplay, `$k = ${q.answer}$`, q.answerDisplay);
                assert.match(q.worked, new RegExp(`k = ${q.answer}\\$`), q.worked);
                checked++;
                continue;
            }
            // "(a × 10^{e}) ÷ (b × 10^{f})" inside one maths span, never "a × 10^{e} ÷ b × 10^{f}"
            const m = q.clue.match(/\$\(\d+(?:\.\d+)?\s*\\times 10\^\{-?\d+\}\)\s*(\\div|\\times)\s*\(\d+(?:\.\d+)?\s*\\times 10\^\{-?\d+\}\)\$/);
            assert.ok(m, `brackets around each power of ten: ${q.clue}`);
            // answer: mantissa in [1, 10) with two decimals (3 s.f.), or one decimal when the clue
            // asks for 2 significant figures (exam variant); exponent an integer
            const twoSf = /2 significant figures/.test(q.clue);
            const a = q.answer.match(twoSf ? /^(\d\.\d)e(-?\d+)$/ : /^(\d\.\d{2})e(-?\d+)$/);
            assert.ok(a, `${twoSf ? '2' : '3'} s.f. mantissa: ${q.answer}`);
            assert.ok(Number(a[1]) >= 1 && Number(a[1]) < 10, `mantissa in [1,10): ${q.answer}`);
            const dp = twoSf ? '\\d\\.\\d' : '\\d\\.\\d{2}';
            assert.match(q.answerDisplay, new RegExp(`^\\$${dp} \\\\times 10\\^\\{-?\\d+\\}(\\\\text\\{ s\\})?\\$( \\(.+\\))?$`), q.answerDisplay);
            assert.match(q.worked, new RegExp(`(\\\\Rightarrow|\\\\approx|=) ${dp} \\\\times 10\\^\\{-?\\d+\\}`), q.worked);
            checked++;
        }
    }
    assert.ok(checked > 80, `only ${checked} questions checked`);
});

test('Parabola (Hard): the key answers maximum or minimum as asked, with the direction', () => {
    let checked = 0;
    for (const q of gen('Non-linear Relationships', 'parabola-sketch', 'Hard', { count: 10 })) {
        // the clue's leading sign decides the shape: "y = -(x…)² …" opens downward
        const downward = /y = -(?:0\.5|\d*)?\(?x|y = -\(|y = -x|y = -\d/.test(q.clue) || /y = -[^(]*\(x/.test(q.clue);
        const word = downward ? 'maximum' : 'minimum';
        const dir = downward ? 'downward' : 'upward';
        assert.ok(q.answerDisplay.includes(`${word} (opens ${dir})`), `${q.clue} → ${q.answerDisplay}`);
        assert.ok(q.answer.includes(`${word} (opens ${dir})`), `${q.clue} → ${q.answer}`);
        checked++;
    }
    assert.ok(checked > 40, `only ${checked} parabola questions checked`);
});

test('Bearing displacement: asks for north/south or east/west, distance to 1 d.p., direction', () => {
    let checked = 0;
    for (const difficulty of ['Medium', 'Hard']) {
        for (const q of gen('Trigonometry', 'bearings', difficulty, { count: 16 })) {
            if (!/displacement|How far (north|east|south|west)|north or south|east or west/.test(q.clue)) continue;
            const ns = /north or south/.test(q.clue), ew = /east or west/.test(q.clue);
            if (ns || ew) {
                // The constraint "to 1 decimal place" may carry a tag; the wording is the same.
                assert.match(plainText(q.clue), /Give the distance to 1 decimal place and the direction\.$/, q.clue);
                assert.match(q.answerDisplay, ns ? /^\d+\.\d km (north|south)$/ : /^\d+\.\d km (east|west)$/, q.answerDisplay);
                checked++;
            }
        }
    }
    assert.ok(checked > 5, `only ${checked} displacement questions checked`);
});

test('Simultaneous equations: no story whose equations do not match it', () => {
    // contexts that do not fit their equations (a hall or stall with x and y as prices, say)
    const SUSPECT = /\bhall\b|\bstall\b|pens for|small bags|large bags/i;
    let checked = 0;
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        for (const q of gen('Equations', 'simultaneous', difficulty, { count: 12 })) {
            assert.ok(!SUSPECT.test(q.clue), `disconnected context: ${q.clue}`);
            if (/muffin/.test(q.clue) && !q.diagram) {
                assert.match(q.clue, /together (they )?cost|altogether/i, q.clue);
                assert.match(q.clue, /more than (a|the) scone/, q.clue);
            }
            if (/garden|boys and/.test(q.clue)) {
                assert.match(q.clue, /more (tulip bushes|girls) than/, q.clue);
                assert.match(q.clue, /altogether/, q.clue);
            }
            checked++;
        }
    }
    assert.ok(checked > 60, `only ${checked} simultaneous questions checked`);
});

test('Money answers carry the dollar sign', () => {
    const ops = [['Financial Maths', 'loans-bnpl'], ['Financial Maths', 'compound-period'], ['Financial Maths', 'depreciation'],
        ['Financial Maths', 'wages'], ['Financial Maths', 'markup-profit'], ['Financial Maths', 'gst'],
        ['Financial Maths', 'term-payments'], ['Ratios & Rates', 'unit-rate']];
    let checked = 0;
    for (const [topic, op] of ops) {
        for (const difficulty of ['Easy', 'Medium', 'Hard']) {
            for (const q of gen(topic, op, difficulty, { count: 10, seeds: 4 })) {
                if (!/\\\$/.test(q.clue)) continue;          // money clues only
                const disp = String(q.answerDisplay ?? q.answer);
                if (/%/.test(disp)) continue;                 // percentages are not money
                if (/year|month|week|how many|number of|whole number|better|cheaper/i.test(q.clue)) continue; // counts, comparisons
                if (!/\d/.test(disp)) continue;               // a word answer ("Pack A") is not a sum of money
                assert.ok(disp.includes('$'), `money answer without $: "${q.clue}" → ${disp}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 80, `only ${checked} money questions checked`);
});

test('Depreciation (reducing balance) rounds half-up to the cent, exactly', () => {
    let checked = 0;
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        for (const q of gen('Financial Maths', 'depreciation', difficulty, { count: 12, seeds: 8 })) {
            const m = q.clue.match(/\\\$(\d+)\$[^$]*?\$(\d+)\\%\$/) || q.clue.match(/worth \$\\\$(\d+)\$ depreciates at \$(\d+)\\%\$/);
            if (!m || !/reducing balance|reducing-balance|each year|p\.a\./.test(q.clue)) continue;
            if (/straight-line|original|whole/.test(q.clue)) continue;
            const yr = q.clue.match(/after \$?(\d+)\$? years?/) || q.clue.match(/(\d+) years?/);
            if (!yr) continue;
            const P = BigInt(m[1]), r = BigInt(m[2]), t = BigInt(yr[1]);
            // exact V = P(100 - r)^t / 100^t, in cents: N·100 / D, rounded half-up
            const N = P * (100n - r) ** t, D = 100n ** t;
            const cents = (2n * N * 100n + D) / (2n * D);
            const expected = `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
            const got = String(q.answerDisplay).replace(/[^0-9.]/g, '');
            assert.equal(got, expected, `${q.clue} → ${q.answerDisplay}`);
            checked++;
        }
    }
    assert.ok(checked > 20, `only ${checked} reducing-balance questions checked`);
});

test('Expressions: a sign has a space on both sides between terms', () => {
    const BAD = /[0-9a-zA-Z²³)}]\s[+\-−](?=[0-9a-zA-Z(\\])|[0-9a-zA-Z²³)}][+\-−](?=\s?[0-9a-zA-Z])/;
    let checked = 0;
    for (const op of ['expand', 'expand-simplify', 'special-products', 'factorise', 'like-terms']) {
        for (const difficulty of ['Easy', 'Medium', 'Hard']) {
            for (const q of gen('Algebra', op, difficulty, { count: 12, seeds: 4 })) {
                const disp = String(q.answerDisplay ?? q.answer);
                assert.ok(!BAD.test(disp), `sign spacing in key: "${disp}" (${op}, ${difficulty})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 200, `only ${checked} expression answers checked`);
});

test('Expansion (Hard): "(ax + b)(cx + d)" keys read x² + 28x + 24, not +28x', () => {
    const seen = gen('Algebra', 'expand', 'Hard', { count: 12, seeds: 10 })
        .filter(q => /\(\d+x \+ \d+\)\(\d+x \+ \d+\)/.test(q.clue));
    assert.ok(seen.length > 10, `only ${seen.length} Hard two-bracket expansions`);
    for (const q of seen) {
        assert.match(q.answerDisplay, /^\$\d+x\^2 \+ \d+x \+ \d+\$$/, q.answerDisplay);
    }
});

test('Complete the square (surd roots): keys read "-4 ± √15", never "±1√15"', () => {
    let checked = 0;
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        for (const q of gen('Equations', 'complete-square', difficulty, { count: 12, seeds: 8 })) {
            if (!/simplest surd form/.test(q.clue)) continue;
            assert.ok(!/(^|[^\d])1√/.test(String(q.answer)), `coefficient 1 shown on surd: ${q.answer}`);
            assert.match(String(q.answer), /^-?\d+ ± (\d+)?√\d+$|^\(-?\d+ ± (\d+)?√\d+\)\/\d+$/, q.answer);
            checked++;
        }
    }
    assert.ok(checked > 10, `only ${checked} surd-root completions checked`);
});

test('Hard fractional index: plain-text key brackets the denominator, "1/(3p)"', () => {
    const qs = gen('Algebraic Indices', 'alg-fraction', 'Hard', { count: 12, seeds: 6 });
    assert.ok(qs.length > 20, `only ${qs.length} Hard fractional-index questions`);
    for (const q of qs) {
        assert.match(String(q.answer), /^1\/\(\d+[a-z](\^\d+)?\)$/, `${q.clue} → ${q.answer}`);
    }
});
