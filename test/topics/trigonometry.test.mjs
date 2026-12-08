// =============================================================
// test/topics/trigonometry.test.mjs — Trigonometry verifiers.
//
// The generator is built on Pythagorean triples; "find-angle" and
// "find-side" answers can be recomputed from the cited sides/angles.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS, approxEqual } from '../_helpers.mjs';

function round1(x) { return Math.round(x * 10) / 10; }
function nums(clue) {
    return [...clue.matchAll(/\$(-?\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
}

test('Trig find-angle: tan/sin/cos answer matches recomputed θ from cited legs/hyp', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({
                topic: 'Trigonometry', difficulty: diff, count: 8, seed,
                subOpsFilter: { Trigonometry: ['find-angle'] },
            });
            for (const q of qs) {
                if (!q.diagram || q.diagram.type !== 'right-triangle-trig') continue;
                const { opp, adj, hyp } = q.diagram;
                // The clue says either "opposite ... adjacent" — we always have the triple.
                const ans = Number(String(q.answer).replace('°', ''));
                if (!Number.isFinite(ans)) continue;
                // The generator picks one of tan/sin/cos at random; whichever produces θ
                // from the triple's correct ratio will match.
                const candidates = [
                    round1(Math.atan2(opp, adj) * 180 / Math.PI),
                    round1(Math.asin(opp / hyp) * 180 / Math.PI),
                    round1(Math.acos(adj / hyp) * 180 / Math.PI),
                ];
                assert.ok(candidates.some(c => approxEqual(c, ans, 0.05)),
                    `${diff}/seed${seed}: θ=${ans}° not in {${candidates.join(', ')}} for triple ${opp},${adj},${hyp}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 30, `only ${checked} find-angle questions verified`);
});

test('Trig application: angle of elevation matches atan2(height, distance)', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({
                topic: 'Trigonometry', difficulty: diff, count: 8, seed,
                subOpsFilter: { Trigonometry: ['applications'] },
            });
            for (const q of qs) {
                if (!String(q.answer).includes('°')) continue;
                const ns = nums(q.clue);
                if (ns.length < 2) continue;
                const ans = Number(String(q.answer).replace('°', ''));
                if (!Number.isFinite(ans)) continue;
                // The clue uses "distance ... height" OR "base ... reaches" — both orderings
                // place the two values consistently. Try both atan2 orderings.
                const c1 = round1(Math.atan2(ns[1], ns[0]) * 180 / Math.PI);
                const c2 = round1(Math.atan2(ns[0], ns[1]) * 180 / Math.PI);
                // exam variant (ladder against a wall) gives the nearest degree
                const tol = /\./.test(String(q.answer)) ? 0.05 : 0.51;
                assert.ok(approxEqual(c1, ans, tol) || approxEqual(c2, ans, tol),
                    `${diff}/seed${seed}: elevation ${ans}° not in {${c1},${c2}} for ${ns[0]},${ns[1]}`);
                checked++;
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} application questions verified`);
});

// ---- Stage 5 obtuse-angles: sine rule, cosine rule and area of a triangle ----
test('Trig (Stage 5) obtuse-angles: sine/cosine rule & area answers match', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: 'Trigonometry', difficulty: diff, count: 6, seed,
                subOpsFilter: { Trigonometry: ['obtuse-angles'] } });
            for (const q of qs) {
                const c = q.clue, ans = Number(q.answer);
                const get = (re) => { const m = c.match(re); return m ? Number(m[1]) : null; };
                const aV = get(/a = (\d+)/), bV = get(/b = (\d+)/);
                const AA = get(/A = (\d+)/), BB = get(/B = (\d+)/), CC = get(/C = (\d+)/);
                const L = `${diff}/seed${seed}: "${c.slice(0, 80)}…" → ${q.answer}`;
                let exp = null;
                if (/area/i.test(c) && aV && bV && CC != null) {
                    exp = round1(0.5 * aV * bV * Math.sin(CC * Math.PI / 180));
                } else if (/cosine rule/i.test(c) && aV && bV && CC != null) {
                    exp = round1(Math.sqrt(aV * aV + bV * bV - 2 * aV * bV * Math.cos(CC * Math.PI / 180)));
                } else if (/sine rule/i.test(c) && aV && AA != null && BB != null) {
                    exp = round1(aV * Math.sin(BB * Math.PI / 180) / Math.sin(AA * Math.PI / 180));
                }
                if (exp === null) continue;
                assert.ok(approxEqual(ans, exp, 0.05), `${L} (expected ${exp})`);
                checked++;
            }
        }
    }
    assert.ok(checked > 150, `only ${checked} obtuse-angles questions verified`);
});

// ---- Easy find-side now includes tan: opposite from adjacent (and the tangent wording) ----
test('Trig find-side Easy: tan questions recompute opposite = adjacent × tan θ', () => {
    let checked = 0, named = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({
            topic: 'Trigonometry', difficulty: 'Easy', count: 8, seed,
            subOpsFilter: { Trigonometry: ['find-side'] },
        });
        for (const q of qs) {
            // Tan branch: no hypotenuse in the data; adjacent and opposite both present.
            if (!q.diagram || q.diagram.type !== 'right-triangle-trig' || q.diagram.hyp !== null) continue;
            const [adj, angle] = nums(q.clue);
            const ans = Number(q.answer);
            const L = `Easy/seed${seed}: "${q.clue}" → ${q.answer}`;
            assert.ok(Number.isInteger(ans), `${L}: opposite not a whole number`);
            assert.equal(q.diagram.missing, 'opp', `${L}: expected opposite as the missing side`);
            // The angle is shown to 1 d.p., so allow for that rounding.
            assert.ok(Math.abs(adj * Math.tan(angle * Math.PI / 180) - ans) < 0.15, `${L}: tan check failed`);
            if (/tangent|\\tan/.test(q.clue)) named++;
            checked++;
        }
    }
    assert.ok(checked > 40, `only ${checked} Easy tan questions verified`);
    assert.ok(named > 10, `only ${named} Easy tan questions name the tangent ratio`);
});
