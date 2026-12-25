// =============================================================
// test/topics/length.test.mjs — Length verifiers.
//
// Recomputes perimeter (rectangle / polygon / parallelogram / triangle /
// corner cut off / area-given), circumference (exact & 1 d.p.), parts of circles and
// unit conversions (single & mixed) from the numbers in the clue.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, approxEqual, checkStructure } from '../_helpers.mjs';

// integers in the clue, exponents (e.g. "cm^2") stripped first
const ints = (c) => [...c.replace(/\^\d/g, '').matchAll(/(\d+)/g)].map(m => Number(m[1]));

test('Length: every question is structurally valid', () => {
    for (const diff of DIFFS) {
        let total = 0;
        for (let seed = 1; seed <= 40; seed++) {
            const qs = gen({ topic: 'Length', difficulty: diff, count: 6, seed });
            total += qs.length;
            for (const q of qs) checkStructure(q, `Length/${diff}/seed${seed}`, assert);
        }
        assert.ok(total >= 30, `Length/${diff}: only ${total} questions`);
    }
});

test('Length: recomputed answers match the generator', () => {
    let checked = 0;
    const POLY = { pentagon: 5, hexagon: 6, octagon: 8 };
    for (const diff of DIFFS) {
        for (let seed = 1; seed <= 250; seed++) {
            const qs = gen({ topic: 'Length', difficulty: diff, count: 8, seed });
            for (const q of qs) {
                const c = q.clue;
                const ns = ints(c);
                const a = Number(q.answer);
                const L = `${diff}/seed${seed}: "${c.slice(0, 70)}…" → ${q.answer}`;

                if (/perimeter of a rectangle|^A rectangle has a length of|^A rectangular \w+ is \$|distance around a rectangular/.test(c)) {
                    assert.ok(approxEqual(a, 2 * (ns[0] + ns[1])), L); checked++; continue;
                }
                if (/(quadrilateral|pentagon|hexagon)/.test(c) && /has side lengths|with sides of .* and |^The sides of a \w+ measure/.test(c)) {
                    // the sides must be able to close up: none is as long as the others together
                    const sum = ns.reduce((x, y) => x + y, 0);
                    assert.ok(Math.max(...ns) < sum / 2, `the sides can't close up: ${L}`);
                    assert.ok(approxEqual(a, sum), L); checked++; continue;
                }
                let m = c.match(/regular (\w+) (?:has|with) sides of \$(\d+)/) || c.match(/^Each side of a regular (\w+) is \$(\d+)/);
                if (m) { assert.ok(approxEqual(a, POLY[m[1]] * Number(m[2])), L); checked++; continue; }
                m = c.match(/equilateral triangle/) && c.match(/\$(\d+)/);
                if (m) { assert.ok(approxEqual(a, 3 * Number(m[1])), L); checked++; continue; }
                if (/parallelogram/.test(c)) {
                    assert.ok(approxEqual(a, 2 * (ns[0] + ns[1])), L); checked++; continue;
                }
                if (/triangle has sides|triangle with sides|triangle whose sides/.test(c)) {
                    assert.ok(Math.max(...ns) < (ns[0] + ns[1] + ns[2]) / 2, `no such triangle: ${L}`);
                    assert.ok(approxEqual(a, ns[0] + ns[1] + ns[2]), L); checked++; continue;
                }
                // a corner cut from a rectangle leaves the perimeter as it was: the two longest pairs
                if (/cut from one corner|corner is removed|fenced off in one corner|by paving an? /.test(c)) {
                    const cornerFirst = /corner is removed|by paving/.test(c);
                    const [W, H] = cornerFirst ? ns.slice(2) : ns;
                    const [p, q2] = cornerFirst ? ns : ns.slice(2);
                    assert.ok(p < W && q2 < H, `the corner doesn't fit: ${L}`);
                    assert.ok(approxEqual(a, 2 * (W + H)), L); checked++; continue;
                }
                if (/rectangle has area \$\d+.*and width.*Find its perimeter|area of a rectangle is \$\d+.*width is|rectangle with area \$\d+.*width of|rectangle covers/.test(c)) {
                    const [A, w] = ns;
                    assert.ok(approxEqual(a, 2 * (A / w + w)), L); checked++; continue;
                }
                if (/rectangle has perimeter \$\d+.*Find its length|length of a rectangle with perimeter|rectangle has a perimeter of \$\d+/.test(c)) {
                    const [P, w] = ns;
                    assert.ok(approxEqual(a, P / 2 - w), L); checked++; continue;
                }
                // one turn, once around, or the circumference itself, to 1 decimal place
                if (/3\.14/.test(c) && /1 decimal place/.test(c)) {
                    const v = ints(c.replace('3.14', ''))[0], d = /radius/.test(c) ? 2 * v : v;
                    assert.match(String(q.answer), /^\d+\.\d$/, L);
                    assert.ok(approxEqual(a, Math.round(3.14 * d * 10) / 10), L); checked++; continue;
                }
                // whole turns made over a distance
                if (/3\.14/.test(c) && /rolls/.test(c)) {
                    const d = Number(c.match(/\$(\d+)\\text\{ cm\}/)[1]), dist = Number(c.match(/rolls \$([\d.]+)/)[1]);
                    assert.ok(Number.isInteger(a) && approxEqual(a * 3.14 * d / 100, dist, 1e-6), L); checked++; continue;
                }
                if (/semicircle|quadrant/.test(c) && /[\dπ] \+ \d+$/.test(String(q.answer))) {
                    const part = /quadrant/.test(c) ? 2 : 1, coeff = ns[0] / part;
                    assert.equal(String(q.answer), `${coeff === 1 ? '' : coeff}π + ${2 * ns[0]}`, L); checked++; continue;
                }
                if (/circumference of a circle/.test(c) && /π$/.test(String(q.answer))) {
                    // leave-in-π: coeff = diameter (= 2r if radius given)
                    const coeff = Number(String(q.answer).replace('π', ''));
                    const d = /diameter/.test(c) ? ns[0] : 2 * ns[0];
                    assert.ok(approxEqual(coeff, d), L); checked++; continue;
                }
                if (/arc length .*(semicircle|quadrant)/.test(c)) {
                    const coeff = Number(String(q.answer).replace('π', '') || 1);
                    assert.ok(approxEqual(coeff, /quadrant/.test(c) ? ns[0] / 2 : ns[0]), L); checked++; continue;   // πr or πr/2
                }
                if (/circle has circumference \$\d+\\pi.*(Find|Calculate|Determine|What is) (its|the) radius/.test(c)) {
                    assert.ok(approxEqual(a, ns[0] / 2), L); checked++; continue;
                }
                // mixed-unit conversion "a big b small → small"
                m = c.match(/Convert \$(\d+)\\text\{ (\w+)\}\\ (\d+)\\text\{ (\w+)\}\$ to (\w+)/);
                if (m) {
                    const factor = { 'cm-mm': 10, 'm-cm': 100, 'km-m': 1000 }[`${m[2]}-${m[4]}`];
                    assert.ok(approxEqual(a, Number(m[1]) * factor + Number(m[3])), L); checked++; continue;
                }
                // single conversion (mirrors the generator's big↔small pairs)
                m = c.match(/Convert \$(\d+)\\text\{ (\w+)\}\$ to (\w+)/);
                if (m) {
                    const PAIRS = [['cm', 'mm', 10], ['m', 'cm', 100], ['km', 'm', 1000], ['m', 'mm', 1000]];
                    const val = Number(m[1]), from = m[2], to = m[3];
                    const big2small = PAIRS.find(([b, s]) => b === from && s === to);
                    const small2big = PAIRS.find(([b, s]) => b === to && s === from);
                    if (big2small) { assert.ok(approxEqual(a, val * big2small[2]), L); checked++; continue; }
                    if (small2big) { assert.ok(approxEqual(a, val / small2big[2]), L); checked++; continue; }
                }
            }
        }
    }
    assert.ok(checked > 3000, `only ${checked} Length questions verified`);
});
