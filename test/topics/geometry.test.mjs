// =============================================================
// test/topics/geometry.test.mjs — Geometry verifiers.
//
// Re-derives the canonical answer for the most common shapes from
// numbers extracted from the clue, then compares to the generator.
// Covers: rectangle area/perimeter, triangle area, Pythagoras, circle
// area/circumference, triangle angle sum, supplementary / vertically
// opposite / parallel-line angles.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS, approxEqual, checkStructure } from '../_helpers.mjs';

// Pull all "$<number>$" inline-math spans (numbers only, may be decimals).
function nums(clue) {
    return [...clue.matchAll(/\$(-?\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
}

test('Geometry: structural answers (area/perimeter/Pythagoras/angles) match recomputed values', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: 'Geometry', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                const ns = nums(q.clue);
                const ans = Number(q.answer);
                if (!Number.isFinite(ans)) continue;
                const c = q.clue;

                // --- Rectangle area: "length L cm and width W cm" → L*W
                if (/rectangle/i.test(c) && /\barea\b/i.test(c)
                    && /length .*width|measuring.*by/i.test(c) && !/perimeter|circumference/i.test(c)
                    && q.diagram?.missing === 'area') {
                    if (ns.length >= 2) {
                        const exp = ns[0] * ns[1];
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: rectangle area "${c.slice(0,60)}…" → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Rectangle perimeter
                if (/rectangle/i.test(c) && /\bperimeter\b/i.test(c)
                    && q.diagram?.missing === 'perimeter') {
                    if (ns.length >= 2) {
                        const exp = 2 * (ns[0] + ns[1]);
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: rectangle perimeter "${c.slice(0,60)}…" → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Triangle area: A = ½ b h
                if (/triangle/i.test(c) && /\barea\b/i.test(c) && /base .*height|height .*base/i.test(c)
                    && q.diagram?.type === 'triangle-area' && q.diagram.missing !== 'height'
                    && !(/ m\b/.test(c) && / cm\b/.test(c))) {   // mixed units: exam-measurement-core
                    if (ns.length >= 2) {
                        const exp = (ns[0] * ns[1]) / 2;
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: triangle area → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Triangle angle sum: third angle = 180 − a − b
                if (/triangle/i.test(c) && /third angle|missing.*angle|third\b/i.test(c)
                    && q.diagram?.type === 'triangle-angles') {
                    if (ns.length >= 2) {
                        const exp = 180 - ns[0] - ns[1];
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: triangle angles → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Pythagoras hypotenuse (3 inline numbers: 2 legs + a scaled one not present;
                // but the clue cites only the two legs)
                if (/right.*triangle/i.test(c) && /hypotenuse/i.test(c)
                    && q.diagram?.type === 'right-triangle' && q.diagram?.missing === 'c') {
                    if (ns.length >= 2) {
                        const exp = Math.sqrt(ns[0] ** 2 + ns[1] ** 2);
                        assert.ok(approxEqual(ans, exp, 1e-4),
                            `${diff}/seed${seed}: Pythagoras → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Supplementary angle (one given, find the other; answer = 180 − a)
                if (q.diagram?.type === 'straight-line-angles') {
                    if (ns.length >= 1) {
                        const exp = 180 - ns[0];
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: supplementary → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
                // --- Vertically opposite (answer = same angle)
                if (q.diagram?.type === 'vertically-opposite') {
                    if (ns.length >= 1) {
                        assert.ok(approxEqual(ans, ns[0]),
                            `${diff}/seed${seed}: vert-opposite → ${ans} (expected ${ns[0]})`);
                        checked++; continue;
                    }
                }
                // --- Co-interior on parallel lines (sum 180)
                if (q.diagram?.angleType === 'co-interior') {
                    if (ns.length >= 1) {
                        const exp = 180 - ns[0];
                        assert.ok(approxEqual(ans, exp),
                            `${diff}/seed${seed}: co-interior → ${ans} (expected ${exp})`);
                        checked++; continue;
                    }
                }
            }
        }
    }
    assert.ok(checked > 100, `only ${checked} geometry questions verified`);
});

// ---- Stage 5 composite-volume: combined volume + composite-prism diagram ----
test('Geometry (Stage 5) composite-volume: volume matches the two prisms & carries a diagram', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = genStage5({ topic: 'Geometry', difficulty: diff, count: 6, seed,
                subOpsFilter: { Geometry: ['composite-volume'] } });
            for (const q of qs) {
                checkStructure(q, `composite-volume/${diff}/seed${seed}`, assert);
                if (q.diagram === null) continue;   // Hard reverse (missing height): verified in progression-geometry-trig-ratios-indices-pythagoras.test.mjs
                assert.equal(q.diagram?.type, 'composite-prism',
                    `${diff}/seed${seed}: missing composite-prism diagram`);
                const { a, b } = q.diagram;
                const vol = a.l * a.w * a.h + b.l * b.w * b.h;
                const ans = Number(q.answer), c = q.clue;
                const L = `${diff}/seed${seed}: "${c.slice(0, 70)}…" → ${q.answer}`;
                if (/per cubic metre|costs/.test(c)) {
                    const cm = c.match(/\\\$(\d+)\$ per cubic metre/);
                    if (cm) { assert.ok(approxEqual(ans, vol * Number(cm[1])), L); checked++; }
                } else {
                    assert.ok(approxEqual(ans, vol), L); checked++;
                }
            }
        }
    }
    assert.ok(checked > 200, `only ${checked} composite-volume questions verified`);
});

// ---- rhombus / kite area: A = ½ d₁ d₂ -------------------------
test('Geometry rhombus/kite: area = ½ d₁ d₂', () => {
    let checked = 0;
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({ topic: 'Geometry', difficulty: diff, count: 8, seed,
                subOpsFilter: { Geometry: ['area-perimeter'] } });
            for (const q of qs) {
                if (!/rhombus|kite/.test(q.clue) || !/diagonals/.test(q.clue)) continue;
                const [d1, d2] = nums(q.clue);
                // Hard gives the area and one diagonal, and asks for the other
                if (q.diagram?.missing === 'd2') {
                    assert.equal(Number(q.answer), (2 * Math.max(d1, d2)) / Math.min(d1, d2), `${diff}/seed${seed}: "${q.clue}" → ${q.answer}`);
                    checked++;
                    continue;
                }
                assert.equal(Number(q.answer), (d1 * d2) / 2,
                    `${diff}/seed${seed}: "${q.clue}" → ${q.answer}`);
                assert.ok(q.diagram && (q.diagram.type === 'rhombus' || q.diagram.type === 'kite'),
                    `${diff}/seed${seed}: missing rhombus/kite diagram`);
                checked++;
            }
        }
    }
    assert.ok(checked > 20, `only ${checked} rhombus/kite questions verified`);
});

// ---- circle sector: area = θ/360·πr², arc = θ/360·2πr ---------
test('Geometry sector: area / arc length match (π ≈ 3.14)', () => {
    let checked = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({ topic: 'Geometry', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { Geometry: ['circles'] } });
        for (const q of qs) {
            if (!/sector/.test(q.clue)) continue;
            const [r, theta] = nums(q.clue);
            const expected = /arc length/.test(q.clue)
                ? Math.round((theta / 360) * 2 * 3.14 * r * 100) / 100
                : Math.round((theta / 360) * 3.14 * r * r * 100) / 100;
            assert.ok(approxEqual(Number(q.answer), expected),
                `seed${seed}: "${q.clue}" → ${q.answer} (expected ${expected})`);
            assert.equal(q.diagram?.type, 'sector', `seed${seed}: missing sector diagram`);
            checked++;
        }
    }
    assert.ok(checked > 20, `only ${checked} sector questions verified`);
});

// ---- circles now also generate at Easy & Medium (π ≈ 3.14) ----
test('Geometry circles: available at Easy/Medium with valid area/circumference', () => {
    for (const diff of ['Easy', 'Medium']) {
        let checked = 0;
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({ topic: 'Geometry', difficulty: diff, count: 8, seed,
                subOpsFilter: { Geometry: ['circles'] } });
            for (const q of qs) {
                const [v] = nums(q.clue), r = /diameter/.test(q.clue) ? v / 2 : v;
                const part = /semicircle/.test(q.clue) ? 2 : /quadrant/.test(q.clue) ? 4 : 1;
                assert.equal(/diameter/.test(q.clue) || part > 1, diff === 'Medium', `${diff}: ${q.clue}`);
                const expected = /circumference/.test(q.clue)
                    ? Math.round(2 * 3.14 * r * 100) / 100
                    : Math.round(3.14 * r * r * 100 / part) / 100;
                assert.ok(approxEqual(Number(q.answer), expected),
                    `${diff}/seed${seed}: "${q.clue}" → ${q.answer} (expected ${expected})`);
                assert.equal(q.diagram?.type, part > 1 ? 'sector' : 'circle', `${diff}/seed${seed}: missing circle diagram`);
                checked++;
            }
        }
        assert.ok(checked > 20, `${diff}: only ${checked} circle questions verified`);
    }
});

// ---- Easy pythagoras: hypotenuse from a Pythagorean triad (whole-number answer) ----
test('Geometry Easy pythagoras: hypotenuse of a triad is a whole number and recomputes', () => {
    let checked = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const qs = gen({ topic: 'Geometry', difficulty: 'Easy', count: 8, seed,
            subOpsFilter: { Geometry: ['pythagoras'] } });
        for (const q of qs) {
            const L = `Easy/seed${seed}: "${q.clue}" → ${q.answer}`;
            checkStructure(q, L, assert);
            assert.equal(q.diagram?.type, 'right-triangle', `${L}: missing right-triangle diagram`);
            assert.equal(q.diagram.missing, 'c', `${L}: hypotenuse should be the missing side`);
            const [a, b] = nums(q.clue);
            const c = Number(q.answer);
            assert.ok(Number.isInteger(c), `${L}: hypotenuse not a whole number`);
            assert.equal(a * a + b * b, c * c, `${L}: a² + b² ≠ c²`);
            assert.equal(q.diagram.c, c, `${L}: diagram c disagrees with answer`);
            checked++;
        }
    }
    assert.ok(checked > 100, `only ${checked} Easy pythagoras questions verified`);
});

// ---- Pythagoras diagrams use the unit the question is asked in ----
test('Geometry pythagoras: the diagram unit matches the unit in the question and answer', () => {
    const units = { mm: 0, cm: 0, m: 0, km: 0 };
    for (const difficulty of DIFFS) {
        for (let seed = 1; seed <= 300; seed++) {
            const qs = gen({ topic: 'Geometry', difficulty, count: 8, seed, subOpsFilter: { Geometry: ['pythagoras'] } });
            for (const q of qs) {
                if (q.diagram?.type !== 'right-triangle') continue;
                const u = q.diagram.unit;
                const L = `${difficulty}/seed${seed}: "${q.clue}" → ${q.answerDisplay}, diagram in ${u}`;
                assert.match(q.clue, new RegExp(`\\$ ${u}\\b`), `${L}: the question uses another unit`);
                assert.equal(q.answerDisplay.split(' ').pop(), u, `${L}: the answer uses another unit`);
                units[u]++;
            }
        }
    }
    assert.ok(units.m > 50 && units.cm > 50 && units.km > 5, `coverage ${JSON.stringify(units)}`);
});

// ---- Hard angles: non-parallel-line types (angles at a point, isosceles triangle) ----
// Evaluates a linear term such as "2x+10", "x-5" or "x" at x.
function linVal(term, x) {
    const m = term.replace(/\s+/g, '').match(/^(\d*)x([+-]\d+)?$/);
    assert.ok(m, `unparsed angle expression "${term}"`);
    const coef = m[1] === '' ? 1 : Number(m[1]);
    return coef * x + (m[2] ? Number(m[2]) : 0);
}

test('Geometry Hard angles: algebraic angle types solve to whole-number x', () => {
    let point = 0, iso = 0, existing = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const qs = gen({ topic: 'Geometry', difficulty: 'Hard', count: 8, seed,
            subOpsFilter: { Geometry: ['angles'] } });
        for (const q of qs) {
            const L = `Hard/seed${seed}: "${q.clue}" → ${q.answer}`;
            const x = Number(q.answer);
            const exprs = [...q.clue.matchAll(/\$\(([^)]*)\)\$/g)].map(m => m[1]);
            if (/around a point|at a point/i.test(q.clue)) {
                assert.ok(Number.isInteger(x) && x > 0, `${L}: x not a positive whole number`);
                assert.equal(exprs.length, 3, `${L}: expected three angle expressions`);
                assert.equal(exprs.reduce((s, e) => s + linVal(e, x), 0), 360, `${L}: angles at a point ≠ 360`);
                point++;
            } else if (/isosceles/i.test(q.clue)) {
                assert.ok(Number.isInteger(x) && x > 0, `${L}: x not a positive whole number`);
                assert.equal(exprs.length, 2, `${L}: expected base and apex expressions`);
                assert.equal(2 * linVal(exprs[0], x) + linVal(exprs[1], x), 180, `${L}: triangle angles ≠ 180`);
                assert.ok(linVal(exprs[0], x) < 90, `${L}: base angle must be acute`);
                iso++;
            } else if (/straight line|complementary|vertically opposite/i.test(q.clue)) {
                // Existing exam-measurement algebra variants (straight line = 180, complementary = 90,
                // vertically opposite = equal). Each is verified against its own rule.
                assert.ok(Number.isInteger(x) && x > 0, `${L}: x not a positive whole number`);
                assert.equal(exprs.length, 2, `${L}: expected two angle expressions`);
                const sum = linVal(exprs[0], x) + linVal(exprs[1], x);
                if (/vertically opposite/i.test(q.clue)) {
                    assert.equal(linVal(exprs[0], x), linVal(exprs[1], x), `${L}: vertically opposite angles not equal`);
                } else {
                    assert.equal(sum, /straight line/i.test(q.clue) ? 180 : 90, `${L}: angle sum wrong`);
                }
                existing++;
            } else {
                // Everything else at Hard is the existing parallel-line family.
                assert.match(q.clue, /parallel|co-interior|corresponding|alternate/i, `${L}: unexpected Hard angle clue`);
                existing++;
            }
        }
    }
    assert.ok(point > 20, `only ${point} angles-at-a-point questions verified`);
    assert.ok(iso > 20, `only ${iso} isosceles questions verified`);
    assert.ok(existing > 0, 'the existing Hard angle families should still appear');
});

// ---- Surface area of a cylinder: Easy = curved SA (π ≈ 3.14); Medium = total SA (1 d.p.) ----
test('Geometry surface-area cylinders: Easy and Medium recompute', () => {
    for (const diff of ['Easy', 'Medium']) {
        let checked = 0;
        for (let seed = 1; seed <= 200; seed++) {
            const qs = gen({ topic: 'Geometry', difficulty: diff, count: 8, seed,
                subOpsFilter: { Geometry: ['surface-area'] } });
            for (const q of qs) {
                if (!/cylinder/.test(q.clue)) continue;
                // Open cylinders (no lid, 2 d.p.) are exam-style variants verified in
                // test/topics/exam-measurement-core.test.mjs.
                if (/no lid|open at the top|with no top/.test(q.clue)) continue;
                const L = `${diff}/seed${seed}: "${q.clue}" → ${q.answer}`;
                const [r, h] = nums(q.clue);
                const ans = Number(q.answer);
                if (diff === 'Easy') {
                    assert.match(q.clue, /curved surface area/, L);
                    assert.ok(approxEqual(ans, Math.round(2 * 3.14 * r * h * 100) / 100, 1e-9), L);
                } else {
                    assert.match(q.clue, /total surface area/, L);
                    assert.ok(approxEqual(ans, Math.round(2 * Math.PI * (r * r + r * h) * 10) / 10, 1e-9), L);
                }
                assert.equal(q.diagram?.kind, 'cylinder', `${L}: missing cylinder diagram`);
                checked++;
            }
        }
        assert.ok(checked > 20, `${diff}: only ${checked} cylinder surface-area questions verified`);
    }
});
