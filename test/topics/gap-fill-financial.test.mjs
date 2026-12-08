// =============================================================
// test/topics/gap-fill-financial.test.mjs — compound interest at Easy and Medium.
//
// Easy: 2 years, whole-% rate, friendly principal, worked year by year.
// Medium: 3–4 years, low whole-% rate; asks for the total amount A or the
// interest earned I = A − P. Amounts are recomputed here with exact BigInt
// arithmetic, rounded once to the nearest cent at the end.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, approxEqual } from '../_helpers.mjs';

const RE_DOLLAR = /\$\\\$(\d+(?:\.\d+)?)\$/g;     // "$\$900$" → 900
const RE_PCT    = /\$(\d+(?:\.\d+)?)\\%\$/g;       // "$5\%$" → 5
const dollars = c => [...c.matchAll(RE_DOLLAR)].map(m => Number(m[1]));
const pcts    = c => [...c.matchAll(RE_PCT)].map(m => Number(m[1]));

// A = P(1 + r/100)^n in whole cents: P·(100+r)^n / 100^(n−1), half-up at the end.
function exactCents(P, r, n) {
    const num = BigInt(P) * BigInt(100 + r) ** BigInt(n);
    const den = 100n ** BigInt(n - 1);
    let q = num / den;
    if (2n * (num % den) >= den) q += 1n;
    return Number(q);
}

test('Financial (Easy) compound interest: 2 years, year-by-year, exact to the cent', () => {
    let checked = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({ topic: 'Financial Maths', difficulty: 'Easy', count: 8, seed,
            subOpsFilter: { 'Financial Maths': ['compound-interest'] } });
        for (const q of qs) {
            const L = `Easy/seed${seed}: "${q.clue}"`;
            const D = dollars(q.clue), P = pcts(q.clue);
            assert.ok(D.length >= 1 && P.length >= 1, `${L} — missing principal or rate`);
            assert.ok(/for \$2\$ years/.test(q.clue), `${L} — expected 2 years`);
            const Pr = D[0], r = P[0];
            assert.equal(Pr % 100, 0, `${L} — principal should be a multiple of 100`);
            assert.ok([5, 10].includes(r), `${L} — rate should be 5% or 10%`);
            const A1 = Pr * (100 + r) / 100;                        // year 1, whole dollars
            assert.ok(q.worked.includes(`${A1} \\times`), `${L} — worked should show year 1 = ${A1}`);
            assert.equal(Math.round(Number(q.answer) * 100), exactCents(Pr, r, 2), `${L} → ${q.answer}`);
            checked++;
        }
    }
    assert.ok(checked > 150, `only ${checked} Easy compound questions verified`);
});

test('Financial (Medium) compound interest: total amount and interest earned, exact to the cent', () => {
    let amounts = 0, interests = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({ topic: 'Financial Maths', difficulty: 'Medium', count: 8, seed,
            subOpsFilter: { 'Financial Maths': ['compound-interest'] } });
        for (const q of qs) {
            const L = `Medium/seed${seed}: "${q.clue}"`;
            const D = dollars(q.clue), P = pcts(q.clue);
            const nm = q.clue.match(/(?:for|over) \$(\d+)\$ years?/);
            assert.ok(D.length >= 1 && P.length >= 1 && nm, `${L} — could not parse`);
            const Pr = D[0], r = P[0], n = Number(nm[1]);
            assert.ok(n >= 3 && n <= 4, `${L} — expected 3–4 years`);
            assert.ok(r >= 2 && r <= 6, `${L} — expected a low rate`);
            const cents = exactCents(Pr, r, n);
            if (/interest earned|How much \*compound interest\* does/.test(q.clue)) {
                interests++;
                assert.ok(approxEqual(Number(q.answer), (cents - Pr * 100) / 100), `${L} → ${q.answer}`);
            } else {
                amounts++;
                assert.ok(approxEqual(Number(q.answer), cents / 100), `${L} → ${q.answer}`);
            }
        }
    }
    assert.ok(amounts > 80, `only ${amounts} Medium total-amount questions verified`);
    assert.ok(interests > 80, `only ${interests} Medium interest-earned questions verified`);
});

test('Financial: compound interest appears at Easy and Medium in the unfiltered Stage 5 mix', () => {
    for (const diff of ['Easy', 'Medium']) {
        let found = 0;
        for (let seed = 1; seed <= 120; seed++) {
            found += genStage5({ topic: 'Financial Maths', difficulty: diff, count: 8, seed })
                .filter(q => /compound/i.test(q.clue)).length;
        }
        assert.ok(found > 0, `${diff}: compound interest never generated`);
    }
});
