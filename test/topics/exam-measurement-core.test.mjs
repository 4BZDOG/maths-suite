// =============================================================
// test/topics/exam-measurement-core.test.mjs — exam-style composite area, surface
// area and volume variants (generators/exam/measurement.js). Every answer is
// recomputed from the numbers in the clue text (and diagram dims), never trusted.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/measurement.js';
import { mulberry32 } from '../../generators/genUtils.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = 60;

// Plain numbers written as $n$ inside the clue, in order of appearance.
const mathNums = (c) => [...c.matchAll(/\$(\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));
const close = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;

// Each recomputer returns the expected numeric answer (or null when the clue is a
// wording this checker does not parse; the test then insists the structure is valid).
const RECOMPUTE = {
    // Easy: a worded rectangle or triangle.
    worded: (c) => {
        if (/triangular (flag|tile)/.test(c)) { const [b, h] = mathNums(c); return { v: b * h / 2 }; }
        if (/lawn is|Carpet|courtyard is \$|vegetable garden/.test(c)) { const [l, w] = mathNums(c); return { v: l * w }; }
        return null;
    },
    // Hard: a border of width b around an l by w rectangle.
    border: (c) => {
        if (!/path \$|gravel border|concrete edge/.test(c)) return null;
        const [l, w, b] = mathNums(c);
        return { v: (l + 2 * b) * (w + 2 * b) - l * w };
    },
    // Medium: square notch (cm) or L-shape (m): area = outer − notch.
    notchCm: (c) => {
        if (!/cm/.test(c) || !/square|corner/.test(c)) return null;
        const [W, H, s] = mathNums(c);
        return { v: W * H - s * s };
    },
    notchM: (c) => {
        if (/clockwise|perimeter/.test(c)) return null;
        if (!/L-shaped|corner missing|corner out of/.test(c) || !/ m/.test(c)) return null;
        const m = c.match(/cutting a \$(\d+)\$ m by \$(\d+)\$ m corner out of a \$(\d+)\$ m by \$(\d+)\$ m/);
        const [p, q, W, H] = m ? m.slice(1).map(Number) : (() => {
            const [W2, H2, p2, q2] = mathNums(c);
            return [p2, q2, W2, H2];
        })();
        return { v: W * H - p * q };
    },
    // Hard: lawn = backyard − patio − path.
    backyard: (c) => {
        if (!/backyard/.test(c)) return null;
        const [L, W, a, b, cc, d] = mathNums(c);
        return { v: L * W - a * b - cc * d };
    },
    // Existing two-rectangle and triangle variants (kept in the same op).
    twoRect: (c) => {
        if (!/composite shape is made of two rectangles|deck is built in two/.test(c)) return null;
        const [a, b, cc, d] = mathNums(c);
        return { v: a * b + cc * d };
    },
    triangle: (c) => {
        if (!/perpendicular height/.test(c) || !/triangle/.test(c)) return null;
        const m = c.match(/base of \$(\d+)\$ m and a perpendicular height of \$([\d\\,]+)\$ cm/);
        if (!m) return null;
        return { v: (Number(m[1]) * Number(m[2].replace(/\\,/g, '')) / 100) / 2 };
    },
};

function areaPerimeterExpect(c) {
    for (const fn of [RECOMPUTE.worded, RECOMPUTE.border, RECOMPUTE.notchCm, RECOMPUTE.notchM,
        RECOMPUTE.backyard, RECOMPUTE.twoRect, RECOMPUTE.triangle]) {
        const r = fn(c);
        if (r) return r.v;
    }
    return null;
}

// Find the right-angled cross-section among four numbers: legs p, q and hypotenuse c,
// plus the prism length L (the remaining number). Returns [p, q, c, L].
function rightPrismNumbers(nums) {
    for (let ci = 0; ci < 4; ci++) {
        for (let li = 0; li < 4; li++) {
            if (li === ci) continue;
            const [p, q] = nums.filter((_, i) => i !== ci && i !== li);
            if (p * p + q * q === nums[ci] * nums[ci]) return [p, q, nums[ci], nums[li]];
        }
    }
    return null;
}

function checkQuestion(q, label) {
    assert.ok(q.clue && typeof q.clue === 'string', `${label}: clue`);
    assert.ok(q.answer !== undefined && q.answer !== null && String(q.answer).length > 0, `${label}: answer`);
    assert.ok(typeof q.worked === 'string' && q.worked.length > 0, `${label}: worked line`);
    assert.ok(!/NaN|undefined|Infinity/.test(q.answer + q.worked), `${label}: NaN in output`);
}

// ---- Area: composite area ------------------------------------------

test('exam area-perimeter (Area and Geometry): composite answers recompute from the clue', () => {
    for (const topic of ['Area', 'Geometry']) {
        const entry = EXAM_OPS[topic]['area-perimeter'];
        assert.ok(entry && entry.exclusive === false, `${topic}/area-perimeter registered as an extra`);
        let checked = 0;
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= SEEDS; seed++) {
                const q = entry.fn(mulberry32(seed), diff, {});
                assert.ok(q, `${topic}/${diff}/seed${seed}: always produces a question`);
                const label = `${topic}/${diff}/seed${seed}`;
                checkQuestion(q, label);
                const exp = areaPerimeterExpect(q.clue);
                assert.ok(exp !== null, `${label}: unparsed clue "${q.clue}"`);
                assert.ok(close(Number(q.answer), exp), `${label}: ${q.answer} ≠ ${exp} | ${q.clue}`);
                checked++;
            }
        }
        assert.ok(checked >= DIFFS.length * SEEDS, `${topic}: every item recomputed`);
    }
});

test('exam area-perimeter: each difficulty has at least six distinct wordings', () => {
    for (const diff of DIFFS) {
        const shapes = new Set();
        for (let seed = 1; seed <= 200; seed++) {
            const q = EXAM_OPS.Area['area-perimeter'].fn(mulberry32(seed), diff, {});
            shapes.add(q.clue.replace(/\$[^$]*\$/g, '#'));
        }
        assert.ok(shapes.size >= 6, `${diff}: only ${shapes.size} wordings`);
    }
});

test('exam Length perimeter Hard missing-side: the found side is consistent with the outline', () => {
    let found = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const q = EXAM_OPS.Length.perimeter.fn(mulberry32(seed), 'Hard', {});
        if (!/clockwise/.test(q.clue)) continue;
        found++;
        const [W, rightLow, p, top, H] = mathNums(q.clue);
        const x = H - rightLow;
        const q2 = W - p;
        assert.equal(top, q2, `top edge ${top} ≠ W − p ${q2}: ${q.clue}`);
        assert.equal(Number(q.answer), 2 * (W + H), `perimeter 2(W+H): ${q.clue}`);
        assert.ok(q.worked.includes(`x = ${H} - ${rightLow} = ${x}`), `worked line shows x = ${x}: ${q.worked}`);
    }
    assert.ok(found >= 20, `only ${found} missing-side items in 200 seeds`);
});

// ---- Surface area -----------------------------------------------------------

test('exam surface-area (Area and Geometry): answers recompute from the clue and diagram', () => {
    for (const topic of ['Area', 'Geometry']) {
        const entry = EXAM_OPS[topic]['surface-area'];
        assert.ok(entry && entry.exclusive === false, `${topic}/surface-area registered as an extra`);
        for (const diff of DIFFS) {
            let n = 0;
            for (let seed = 1; seed <= SEEDS; seed++) {
                const q = entry.fn(mulberry32(seed), diff, {});
                const label = `${topic}/${diff}/seed${seed}`;
                if (!q) continue;
                n++;
                checkQuestion(q, label);
                const c = q.clue, nums = mathNums(c), ans = Number(q.answer);
                let exp = null;
                if (/cube/.test(c)) {
                    const e = nums[0];
                    exp = 6 * e * e;
                    assert.ok(/cm/.test(q.answerDisplay), label);
                } else if (/cuboid|rectangular prism measuring|box that is/.test(c)) {
                    const [l, w, h] = nums;
                    exp = 2 * (l * w + l * h + w * h);
                    if (q.diagram) assert.deepEqual([q.diagram.dims.l, q.diagram.dims.w, q.diagram.dims.h], [l, w, h], label);
                } else if (/right-angled/.test(c) && /triangular prism/.test(c)) {
                    const [p, qq, cc, L] = rightPrismNumbers(nums) || assert.fail(`${label}: no right-triangle reading of ${nums} in "${c}"`);
                    exp = p * qq + (p + qq + cc) * L;
                    const { a, b, c: hyp, L: len } = q.diagram.dims;
                    assert.deepEqual([q.diagram.kind, a * b, hyp, len], ['right-prism', p * qq, cc, L], `${label}: the drawing matches`);
                } else if (/no lid|no top|open at the top/.test(c)) {
                    const [r, h] = nums;
                    exp = Math.PI * r * r + 2 * Math.PI * r * h;
                    assert.ok(close(ans, exp, 0.011), `${label}: open cylinder ${ans} ≠ ${exp} | ${c}`);
                    assert.deepEqual([q.diagram.open, q.diagram.dims], [true, { r, h }], `${label}: drawn with an open top`);
                    continue;
                } else if (/half-cylinder/.test(c)) {
                    const [r, L] = nums;
                    exp = Math.PI * r * L + Math.PI * r * r + 2 * r * L;
                    assert.deepEqual([q.diagram.kind, q.diagram.dims], ['half-cylinder', { r, L }], `${label}: the drawing matches`);
                } else if (/isosceles/.test(c)) {
                    const [b, ht, L] = nums;
                    const half = b / 2;
                    const s = Math.sqrt(half * half + ht * ht);
                    assert.ok(Number.isInteger(s), `${label}: sloping side ${s} not whole (${c})`);
                    exp = b * ht + (b + 2 * s) * L;
                    if (q.diagram) assert.deepEqual([q.diagram.dims.b, q.diagram.dims.ht, q.diagram.dims.L], [b, ht, L], label);
                } else {
                    assert.fail(`${label}: unrecognised surface-area clue "${c}"`);
                }
                assert.ok(close(ans, exp, 0.011), `${label}: ${ans} ≠ ${exp} | ${c}`);
            }
            assert.ok(n > 0, `${topic}/${diff}: produced questions`);
        }
    }
});

test('exam surface-area: the half-cylinder and isosceles prism are Hard; right prism and open cylinder are Medium', () => {
    const seen = { Medium: new Set(), Hard: new Set() };
    for (const diff of ['Medium', 'Hard']) {
        for (let seed = 1; seed <= 120; seed++) {
            const q = EXAM_OPS.Area['surface-area'].fn(mulberry32(seed), diff, {});
            if (/half-cylinder/.test(q.clue)) seen[diff].add('half');
            else if (/isosceles/.test(q.clue)) seen[diff].add('isosceles');
            else if (/right-angled/.test(q.clue)) seen[diff].add('right');
            else if (/no lid|no top|open at the top/.test(q.clue)) seen[diff].add('open');
        }
    }
    assert.deepEqual([...seen.Medium].sort(), ['open', 'right']);
    assert.deepEqual([...seen.Hard].sort(), ['half', 'isosceles']);
});

test('exam surface-area: at least six distinct wordings per difficulty', () => {
    for (const diff of DIFFS) {
        const shapes = new Set();
        for (let seed = 1; seed <= 200; seed++) {
            const q = EXAM_OPS.Area['surface-area'].fn(mulberry32(seed), diff, {});
            shapes.add(q.clue.replace(/\$[^$]*\$/g, '#'));
        }
        assert.ok(shapes.size >= 6, `${diff}: only ${shapes.size} wordings`);
    }
});

// ---- Volume -------------------------------------------------------------------

test('exam Volume prism: trapezium cross-section volume recomputes (Medium cm, Hard litres)', () => {
    const entry = EXAM_OPS.Volume.prism;
    assert.ok(entry && entry.exclusive === false, 'Volume/prism registered as an extra');
    assert.equal(entry.fn(mulberry32(1), 'Easy', {}), null, 'Easy falls back to the topic generator');
    let med = 0, hard = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        const m = entry.fn(mulberry32(seed), 'Medium', {});
        checkQuestion(m, `Medium/seed${seed}`);
        const [a, b, h, L] = mathNums(m.clue);
        assert.equal(Number(m.answer), 0.5 * (a + b) * h * L, `Medium/seed${seed}: ${m.answer} | ${m.clue}`);
        assert.ok(Number.isInteger(Number(m.answer)), 'Medium trapezium volume is whole');
        assert.deepEqual(m.diagram.dims, { a, b, ht: h, L }, `Medium/seed${seed}: the drawing matches`);
        med++;

        const hd = entry.fn(mulberry32(seed), 'Hard', {});
        checkQuestion(hd, `Hard/seed${seed}`);
        const [am, bm, hm, Lh] = mathNums(hd.clue);
        const litres = 0.5 * (am + bm) * hm * Lh * 1000;
        assert.ok(close(Number(hd.answer), litres, 1e-6), `Hard/seed${seed}: ${hd.answer} ≠ ${litres} | ${hd.clue}`);
        assert.ok(Number.isInteger(Number(hd.answer)), `Hard litres whole: ${hd.answer}`);
        assert.ok(/litres/.test(hd.clue), 'Hard asks for litres');
        assert.ok(/trough|bin|channel/.test(hd.clue), 'Hard asks for litres of something that holds them');
        assert.deepEqual(hd.diagram.dims, { a: am, b: bm, ht: hm, L: Lh }, `Hard/seed${seed}: the drawing matches`);
        hard++;
    }
    assert.ok(med > 50 && hard > 50, `coverage: ${med} medium, ${hard} hard`);
});

test('exam Volume cylinder: volume from a diameter, to 1 d.p. (Medium only)', () => {
    const entry = EXAM_OPS.Volume.cylinder;
    assert.ok(entry && entry.exclusive === false, 'Volume/cylinder registered as an extra');
    for (const diff of ['Easy', 'Hard']) assert.equal(entry.fn(mulberry32(3), diff, {}), null, `${diff} falls back`);
    for (let seed = 1; seed <= SEEDS; seed++) {
        const q = entry.fn(mulberry32(seed), 'Medium', {});
        checkQuestion(q, `Medium/seed${seed}`);
        assert.match(q.clue, /diameter/, 'clue gives a diameter, not a radius');
        const [d, h] = mathNums(q.clue);
        const exp = Math.PI * (d / 2) ** 2 * h;
        assert.ok(close(Number(q.answer), exp, 0.051), `seed${seed}: ${q.answer} ≠ ${exp.toFixed(3)} | ${q.clue}`);
        assert.match(q.answer, /\.\d$/, 'one decimal place shown');
        assert.deepEqual(q.diagram.dims, { d, h }, 'the drawing shows the diameter, not the radius');
    }
});

// ---- Wiring through the dispatcher -----------------------------------------------

test('exam measurement core ops generate through generateMathsQuestions', () => {
    const cases = [
        ['Area', 'area-perimeter', 'Medium'],
        ['Area', 'surface-area', 'Hard'],
        ['Geometry', 'surface-area', 'Medium'],
        ['Geometry', 'area-perimeter', 'Hard'],
        ['Volume', 'prism', 'Hard'],
        ['Volume', 'cylinder', 'Medium'],
    ];
    for (const [topic, key, difficulty] of cases) {
        let total = 0;
        for (let seed = 1; seed <= 8; seed++) {
            const qs = generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty, count: 10, seed, stage: 'Stage 5', includePath: false });
            assert.ok(qs.length > 0, `${topic}/${key}/${difficulty}/seed${seed}: no questions`);
            for (const q of qs) {
                total++;
                checkQuestion(q, `${topic}/${key}/${difficulty}/seed${seed}`);
            }
        }
        assert.ok(total > 0, `${topic}/${key}`);
    }
});
