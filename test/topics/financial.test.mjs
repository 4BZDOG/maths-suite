// =============================================================
// test/topics/financial.test.mjs — Financial Maths verifiers.
//
// Re-derive simple/compound interest, GST, markup, discount answers
// from numbers extracted from the clue. Each shape uses a targeted
// regex so percentage / dollar / count values are not confused.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS, approxEqual } from '../_helpers.mjs';

const RE_DOLLAR = /\$\\\$(\d+(?:\.\d+)?)\$/g;     // matches "$\$123$" → 123
const RE_PCT    = /\$(\d+(?:\.\d+)?)\\%\$/g;       // matches "$10\%$" → 10

function dollars(c) { return [...c.matchAll(RE_DOLLAR)].map(m => Number(m[1])); }
function pcts(c)    { return [...c.matchAll(RE_PCT)].map(m => Number(m[1])); }

test('Financial: SI, GST, markup, discount, compound answers match recomputed values', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: 'Financial Maths', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                const c = q.clue;
                const ans = Number(q.answer);
                if (!Number.isFinite(ans)) continue;
                const D = dollars(c), P = pcts(c);

                // --- Simple interest, principal form: I = Prn, so P = I ÷ (r% × t)
                if (/simple interest/i.test(c) && D.length >= 1 && P.length >= 1 && /principal|amount (?:originally )?invested/i.test(c)) {
                    const tm = c.match(/\$(\d+)\$ years?/);
                    if (tm) {
                        const exp = D[0] / (P[0] / 100 * +tm[1]);
                        assert.ok(approxEqual(ans, exp, 0.01),
                            `${diff}/seed${seed}: SI principal "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Simple interest: I = Prn  (P=$, r=%, t=years)
                if (/simple interest/i.test(c) && D.length >= 1 && P.length >= 1) {
                    const tm = c.match(/for \$(\d+)\$ year/);
                    if (tm) {
                        const Pr = D[0], r = P[0], t = +tm[1];
                        const exp = Pr * r / 100 * t;
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: SI "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Hard GST two-step: two GST-inclusive items, the GST in the total is sum ÷ 11
                if (/printer costs/.test(c) && D.length >= 2) {
                    const exp = Math.round((D[0] + D[1]) / 11 * 100) / 100;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: GST pair "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Hard GST two-step: a GST-inclusive sale price (marked − reduction), then ÷ 1.1
                if (/is reduced by/.test(c) && D.length >= 2) {
                    const exp = Math.round((D[0] - D[1]) / 1.1 * 100) / 100;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: GST sale "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Hard GST: the GST component is given, the inclusive price is 11 times it
                if (/of \$10\\%\$ GST|is \$10\\%\$ GST/.test(c) && D.length >= 1) {
                    assert.ok(approxEqual(ans, D[0] * 11), `${diff}/seed${seed}: GST component "${c.slice(0,70)}…" → ${ans} (expected ${D[0] * 11})`);
                    checked++; continue;
                }
                // --- Hard markup, reverse: cost = sell ÷ (1 + pct/100)
                if (/cost price|cost the shop/.test(c) && /markup|adds/.test(c) && D.length >= 1 && P.length >= 1) {
                    const exp = D[0] / (1 + P[0] / 100);
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: reverse markup "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Hard markup then discount: profit = cost (1 + m)(1 − d) − cost
                if (/profit/i.test(c) && /discount|off the marked/.test(c) && D.length >= 1 && P.length >= 2) {
                    const exp = D[0] * (1 + P[0] / 100) * (1 - P[1] / 100) - D[0];
                    assert.ok(exp > 0 && approxEqual(ans, exp, 0.011), `${diff}/seed${seed}: markup then discount "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Two items and GST: the total with GST added, or the total before GST
                if (/GST/.test(c) && /costs? \$\\\$\d+\$ and a |is \$\\\$\d+\$ and a /.test(c) && D.length >= 2) {
                    const pre = /both including|^Including/.test(c);
                    const exp = pre ? (D[0] + D[1]) / 1.1 : (D[0] + D[1]) * 1.1;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: GST two items "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Profit in dollars: sell − cost, times the number of items when there are several
                if (/profit/i.test(c) && !/percentage/i.test(c) && P.length === 0 && D.length >= 2) {
                    const n = /each/.test(c) ? Number(c.match(/(?:buys|buys) \$(\d+)\$/)[1]) : 1;
                    const exp = n * (D[1] - D[0]);
                    assert.ok(exp > 0 && approxEqual(ans, exp), `${diff}/seed${seed}: profit "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Percentage discount from the marked and sale prices
                if (/percentage discount/.test(c) && D.length >= 2) {
                    const exp = (D[0] - D[1]) / D[0] * 100;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: percentage discount "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Easy GST on a quantity: n items at a price before GST, the total with GST
                if (/GST/.test(c) && /\$[2-5]\$ (?:caps|books|lamps|meals)\b/.test(c) && D.length >= 1) {
                    const n = Number(c.match(/\$([2-5])\$ (?:caps|books|lamps|meals)\b/)[1]);
                    const exp = Math.round(n * D[0] * 1.1 * 100) / 100;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: GST quantity "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Medium GST: the pre-GST price of one of n items, from their total with GST
                if (/GST/.test(c) && /one item/.test(c) && /(?:\$(\d+)\$|\b(\d+)) (?:identical )?items/.test(c) && D.length >= 1) {
                    const n = Number(c.match(/(?:\$(\d+)\$|\b(\d+)) (?:identical )?items/).slice(1).find(Boolean));
                    const exp = Math.round(D[0] / 1.1 / n * 100) / 100;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: GST one of ${n} "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Pre-GST: pre = total / 1.1.  Discriminator: the question asks
                // for the pre-GST / *before* GST price explicitly. Check this FIRST
                // because the "before GST" setup also appears in GST-add clues.
                if (/GST/i.test(c) && /pre-GST|\*before\*/i.test(c) && D.length >= 1) {
                    const exp = Math.round(D[0] / 1.1 * 100) / 100;
                    assert.ok(approxEqual(ans, exp),
                        `${diff}/seed${seed}: pre-GST "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Hard GST: a percentage off first (a single item, or n items on their total), then 10% GST
                if (/GST/.test(c) && /reduced by \$\d+\\%\$|discounted by \$\d+\\%\$|takes \$\d+\\%\$ off|after a \$\d+\\%\$ discount/.test(c) && D.length >= 1) {
                    const d = Number(c.match(/(?:reduced by|discounted by|takes|after a) \$(\d+)\\%\$/)[1]);
                    const nm = c.match(/\$(\d+)\$ (?:identical )?items/);
                    const n = nm ? Number(nm[1]) : 1;
                    const exp = Math.round(n * D[0] * (1 - d / 100) * 1.1 * 100) / 100;
                    assert.ok(approxEqual(ans, exp), `${diff}/seed${seed}: GST after ${d}% off "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- GST add: total = price * 1.1
                if (/GST/i.test(c) && /add|including|inclusive price|after.*GST|total price including/i.test(c)
                    && D.length >= 1) {
                    const exp = Math.round(D[0] * 1.1 * 100) / 100;
                    assert.ok(approxEqual(ans, exp),
                        `${diff}/seed${seed}: GST add "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Markup → sell: sell = cost * (1 + pct/100)
                if (/mark-?up|profit margin/i.test(c) && /selling price|sell/i.test(c)
                    && !/percentage profit|profit %|profit percentage/i.test(c)
                    && D.length >= 1 && P.length >= 1) {
                    const cost = D[0], pct = P[0];
                    const exp = cost * (1 + pct / 100);
                    assert.ok(approxEqual(ans, exp),
                        `${diff}/seed${seed}: markup "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Discount → sale price: sale = orig * (1 − pct/100)
                if (/discount|on sale|reduced/i.test(c) && /sale price|sale at/i.test(c)
                    && D.length >= 1 && P.length >= 1) {
                    const orig = D[0], pct = P[0];
                    const exp = orig * (1 - pct / 100);
                    assert.ok(approxEqual(ans, exp),
                        `${diff}/seed${seed}: discount "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Compound interest, reverse: the final amount is given, P = A / (1+r/100)^n
                if (/compound/i.test(c) && /principal|originally invested|original amount|sum of money/i.test(c)
                    && D.length >= 1 && P.length >= 1) {
                    const tm = c.match(/(?:for|after|After) \$(\d+)\$ year/);
                    if (tm) {
                        const A = D[0], r = P[0], t = +tm[1];
                        const exp = Math.round(A / Math.pow(1 + r / 100, t) * 100) / 100;
                        assert.ok(approxEqual(ans, exp, 0.011),
                            `${diff}/seed${seed}: compound principal "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Compound interest amount: A = P(1+r/100)^n
                if (/compound/i.test(c) && /total amount|final value/i.test(c)
                    && D.length >= 1 && P.length >= 1) {
                    const tm = c.match(/for \$(\d+)\$ year/);
                    if (tm) {
                        const Pr = D[0], r = P[0], t = +tm[1];
                        const exp = Math.round(Pr * Math.pow(1 + r / 100, t) * 100) / 100;
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: compound "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
            }
        }
    }
    assert.ok(checked > 80, `only ${checked} financial questions verified`);
});

test('Financial (Hard): inverse simple interest — find rate / find time', () => {
    let checked = 0;
    for (let seed = 1; seed <= 250; seed++) {
        const qs = gen({
            topic: 'Financial Maths', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { 'Financial Maths': ['simple-interest'] },
        });
        for (const q of qs) {
            const c = q.clue;
            const ans = Number(q.answer);
            if (!Number.isFinite(ans)) continue;
            const D = dollars(c), P = pcts(c);

            // --- Find the rate: two dollars (P, I), no percent, "over/after N years"
            if (/simple interest/i.test(c) && /rate/i.test(c) && D.length >= 2 && P.length === 0) {
                const tm = c.match(/(?:over|after) \$(\d+)\$ year/);
                if (tm) {
                    const Pr = D[0], I = D[1], t = +tm[1];
                    const exp = I * 100 / (Pr * t);
                    assert.ok(approxEqual(ans, exp),
                        `seed${seed}: find-rate "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                    checked++; continue;
                }
            }
            // --- Find the time: two dollars (P, I), one percent (rate), asks for years
            if (/simple interest/i.test(c) && /\byears?\b/i.test(c) && /time|How many/i.test(c)
                && D.length >= 2 && P.length >= 1) {
                const Pr = D[0], I = D[1], r = P[0];
                const exp = I * 100 / (Pr * r);
                assert.ok(approxEqual(ans, exp),
                    `seed${seed}: find-time "${c.slice(0,70)}…" → ${ans} (expected ${exp})`);
                checked++; continue;
            }
        }
    }
    assert.ok(checked > 10, `only ${checked} inverse-SI questions verified`);
});

// ---- Depreciation (Stage 5): straight-line book value ----
// V = P − (P·r%)·t for the "original value each year (straight-line)" form.
test('Financial Maths: straight-line depreciation book value matches', () => {
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: 'Financial Maths', difficulty: diff, count: 6, seed,
                subOpsFilter: { 'Financial Maths': ['depreciation'] } });
            for (const q of qs) {
                if (!/original.*value each year \(straight-line\)|straight-line depreciation.*original/.test(q.clue)) continue;
                const P = dollars(q.clue)[0];
                const r = pcts(q.clue)[0];
                const tm = q.clue.match(/after \$(\d+)\$ year/);
                if (P == null || r == null || !tm) continue;
                const t = Number(tm[1]);
                const expected = P - (P * r / 100) * t;
                assert.ok(approxEqual(Number(q.answer), expected),
                    `${diff}/seed${seed}: "${q.clue.slice(0, 80)}…" → ${q.answer} (expected ${expected})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} straight-line depreciation questions verified`);
});
