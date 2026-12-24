// =============================================================
// test/topics/volume.test.mjs — Volume & capacity verifiers.
//
// Re-derives the answer from the dimensions in the clue for each template
// family (rectangular / triangular / composite / inverse prisms, cylinders
// in-π and numeric, and capacity conversions) and compares to the generator.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, approxEqual, checkStructure } from '../_helpers.mjs';

// All integers (no sign) appearing in the clue, in order. Exponents (the "3"
// in "cm^3", "2" in "r^2") are stripped first so they don't leak in as values.
function ints(c) { return [...c.replace(/\^\d/g, '').matchAll(/(\d+)/g)].map(m => Number(m[1])); }

test('Volume: every question is structurally valid', () => {
    for (const diff of DIFFS) {
        let total = 0;
        for (let seed = 1; seed <= 40; seed++) {
            const qs = gen({ topic: 'Volume', difficulty: diff, count: 6, seed });
            total += qs.length;
            for (const q of qs) checkStructure(q, `Volume/${diff}/seed${seed}`, assert);
        }
        assert.ok(total >= 30, `Volume/${diff}: only ${total} questions`);
    }
});

test('Volume: recomputed answers match the generator', () => {
    let checked = 0;
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: 'Volume', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                // a stack of cubes: the numbers are on the drawing, and exam-views.test.mjs recounts them there
                if (q.diagram?.type === 'cubes') continue;
                const c = q.clue;
                const ns = ints(c);
                const ans = Number(q.answer);
                const label = `${diff}/seed${seed}: "${c.slice(0, 70)}…" → ${q.answer}`;

                // --- rectangular prism (Easy): "L cm × W cm × H cm"
                if (/rectangular (prism|box)( (measures|measuring|has dimensions))? \$\d+\\text\{ cm\} \\times/.test(c)) {
                    const [l, w, h] = ns;
                    assert.ok(approxEqual(ans, l * w * h), `${label} (expected ${l * w * h})`);
                    checked++; continue;
                }
                // --- Easy: a cube from one edge
                if (/cube has edges|edge of a cube/.test(c)) {
                    assert.ok(approxEqual(ans, ns[0] ** 3), `${label} (expected ${ns[0] ** 3})`);
                    checked++; continue;
                }
                // --- Easy: unit cubes filling a box (the "1 cm" cube is not a box side)
                if (/\$1\\text\{ cm\}\$ cubes/.test(c)) {
                    const dims = ns.filter(n => n !== 1);   // box sides are at least 2
                    const exp = dims[0] * dims[1] * dims[2];
                    assert.equal(dims.length, 3, label);
                    assert.ok(approxEqual(ans, exp), `${label} (expected ${exp})`);
                    checked++; continue;
                }
                // --- Easy: V = Ah from a base or cross-sectional area
                if (/cross-sectional area|base area/.test(c)) {
                    const A = Number(c.match(/\$(\d+)\\text\{ cm\}\^2/)[1]), h = Number(c.match(/height of \$(\d+)/)[1]);
                    assert.ok(approxEqual(ans, A * h), `${label} (expected ${A * h})`);
                    checked++; continue;
                }
                // --- Easy: a box's capacity in millilitres (1 cm³ = 1 mL)
                if (/long, \$\d+\\text\{ cm\}\$ wide and/.test(c) && /millilitres/.test(c)) {
                    const [l, w, h] = ns;
                    assert.ok(approxEqual(ans, l * w * h), `${label} (expected ${l * w * h})`);
                    checked++; continue;
                }
                // --- Easy: millilitres to litres
                if (/\\text\{ mL\}\$/.test(c) && /litres/.test(c)) {
                    assert.ok(approxEqual(ans, ns[0] / 1000), `${label} (expected ${ns[0] / 1000})`);
                    checked++; continue;
                }
                // --- triangular prism: base / height / length
                if (/triangular prism/.test(c)) {
                    const [b, ht, L] = ns;
                    assert.ok(approxEqual(ans, b * ht / 2 * L), `${label} (expected ${b * ht / 2 * L})`);
                    checked++; continue;
                }
                // --- composite two-block solid
                if (/two rectangular blocks/.test(c)) {
                    const [w1, l1, , h1, l2, , h2] = ns;
                    const exp = l1 * w1 * h1 + l2 * w1 * h2;
                    assert.ok(approxEqual(ans, exp), `${label} (expected ${exp})`);
                    checked++; continue;
                }
                // --- prism inverse: missing height from volume
                if (/rectangular prism has volume/.test(c)) {
                    const [V, l, w] = ns;
                    assert.ok(approxEqual(l * w * ans, V), `${label}: ${l}×${w}×${ans} ≠ ${V}`);
                    checked++; continue;
                }
                // --- cylinder inverse: height from V in terms of π
                if (/cylinder has volume \$\d+\\pi/.test(c)) {
                    const [V, r] = ns;
                    assert.ok(approxEqual(r * r * ans, V), `${label}: ${r}²×${ans} ≠ ${V}`);
                    checked++; continue;
                }
                // --- Hard cylinder: diameter in cm, height in m, capacity in litres to 2 d.p.
                if (/cylinder/.test(c) && /in litres/.test(c)) {
                    const d = Number(c.match(/\$(\d+)\$ cm/)[1]);
                    const hM = Number(c.match(/\$([\d.]+)\$ m\b/)[1]);
                    const exp = Math.round(3.14 * (d / 2) ** 2 * (hM * 100) / 10) / 100;   // cm³ → litres
                    assert.ok(approxEqual(ans, exp, 0.0051), `${label} (expected ${exp})`);
                    checked++; continue;
                }
                // --- cylinder numeric (π ≈ 3.14)
                if (/cylinder/.test(c) && /3\.14/.test(c)) {
                    const [r, h] = ns;   // "3" and "14" filtered below
                    void r; void h;
                    const [rr, hh] = ints(c.replace('3.14', ''));
                    const exp = Math.round(rr * rr * hh * 3.14 * 10) / 10;
                    assert.ok(approxEqual(ans, exp), `${label} (expected ${exp})`);
                    checked++; continue;
                }
                // --- cylinder leave-in-π: answer "<coeff>π"
                if (/cylinder/.test(c) && /\\pi/.test(c) && /π$/.test(String(q.answer))) {
                    const coeff = Number(String(q.answer).replace('π', ''));
                    const [r, h] = ns;
                    assert.ok(approxEqual(coeff, r * r * h), `${label}: ${r}²×${h} ≠ ${coeff}π`);
                    checked++; continue;
                }
                // --- capacity: cm³ → mL (1:1)
                if (/millilitres/.test(c) && /\\text\{ cm\}\^3/.test(c) && /What is this/.test(c)) {
                    assert.ok(approxEqual(ans, ns[0]), `${label} (expected ${ns[0]})`);
                    checked++; continue;
                }
                // --- capacity: L → mL
                if (/(Convert|Write|Change) \$\d+\\text\{ L\} (to|into|in) millilitres/.test(c)) {
                    assert.ok(approxEqual(ans, ns[0] * 1000), `${label} (expected ${ns[0] * 1000})`);
                    checked++; continue;
                }
                // --- capacity: cm³ → L
                if (/(tank|drum) (has|with) a volume of \$\d+\\text\{ cm\}\^3.*litres/.test(c)) {
                    assert.ok(approxEqual(ans, ns[0] / 1000), `${label} (expected ${ns[0] / 1000})`);
                    checked++; continue;
                }
                // --- capacity: fish tank → litres (nearest)
                if (/fish tank|aquarium/.test(c)) {
                    const [l, w, h] = ns;
                    const exp = Math.round(l * w * h / 1000) || 1;
                    assert.ok(approxEqual(ans, exp), `${label} (expected ${exp})`);
                    checked++; continue;
                }
            }
        }
    }
    assert.ok(checked > 200, `only ${checked} Volume questions verified`);
});
