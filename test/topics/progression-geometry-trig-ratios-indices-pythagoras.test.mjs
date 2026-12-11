// =============================================================
// test/topics/progression-geometry-trig-ratios-indices-pythagoras.test.mjs
//
// Easy / Medium / Hard must differ in *kind* (see difficulty-progression.test.mjs).
// For each sub-op below this file recomputes every answer independently from the
// numbers in the clue text, checks the branch that each difficulty uses, and asserts
// that Easy and Hard share no clue shapes (digits wildcarded to #).
//
// Covered: Geometry composite-volume & similar-triangles, Trigonometry trig-3d,
// Ratios & Rates unit-ratio, Indices divisibility, Pythagoras' Theorem identify & triads.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS, checkStructure } from '../_helpers.mjs';

const shapeOf = (c) => c.replace(/\d+(\.\d+)?/g, '#');

// Generate many questions for one sub-op at one difficulty; structure-check each.
function collect(fn, topic, op, diff, seeds = 150, count = 6) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        const qs = fn({ topic, difficulty: diff, count, seed, subOpsFilter: { [topic]: [op] } });
        for (const q of qs) {
            checkStructure(q, `${topic}/${op}/${diff}/seed${seed}`, assert);
            assert.ok(q.worked && q.worked.length > 0, `${topic}/${op}/${diff}/seed${seed}: missing worked solution for "${q.clue}"`);
            out.push({ q, seed });
        }
    }
    assert.ok(out.length > 50, `${topic}/${op}/${diff}: only ${out.length} questions`);
    return out;
}
const shapesOf = (rows) => new Set(rows.map(({ q }) => shapeOf(q.clue)));
function assertDisjointEasyHard(rowsByDiff, label) {
    const e = shapesOf(rowsByDiff.Easy), h = shapesOf(rowsByDiff.Hard);
    const shared = [...e].filter((s) => h.has(s));
    assert.deepEqual(shared, [], `${label}: Easy and Hard share clue shapes`);
    assert.ok(e.size >= 4 && h.size >= 4, `${label}: need >= 4 shapes (Easy ${e.size}, Hard ${h.size})`);
}
const must = (re, s, label) => { const m = s.match(re); assert.ok(m, `${label}: unrecognised clue "${s}"`); return m; };

// ------------------------------------------------------------------
// Geometry: composite-volume
// ------------------------------------------------------------------
test('Geometry composite-volume: Easy adds the two prisms; Hard recovers the missing height', () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(genStage5, 'Geometry', 'composite-volume', diff, 150, 6);

    for (const { q, seed } of rows.Easy) {
        const d = q.diagram, L = `Easy/seed${seed}: ${q.clue}`;
        assert.equal(d?.type, 'composite-prism', L);
        assert.equal(Number(q.answer), d.a.l * d.a.w * d.a.h + d.b.l * d.b.w * d.b.h, L);
        assert.ok(!/cost|height/i.test(q.clue), `${L}: Easy is a single volume step`);
    }

    const hardKinds = new Set();
    for (const { q, seed } of rows.Hard) {
        const L = `Hard/seed${seed}: ${q.clue} → ${q.answer}`;
        assert.equal(q.diagram, null, `${L}: unknown height has no diagram`);
        const c = q.clue;
        let v;
        if ((v = c.match(/Prism A measures \$(\d+)\$ m × \$(\d+)\$ m × \$(\d+)\$ m\. Prism B has a base of \$(\d+)\$ m × \$(\d+)\$ m\. The total volume of the solid is \$(\d+)\$ m³/))) {
            v = { l1: +v[1], w1: +v[2], h1: +v[3], l2: +v[4], w2: +v[5], total: +v[6] };
            hardKinds.add('measures');
        } else if ((v = c.match(/total volume of \$(\d+)\$ m³\. Prism A is \$(\d+)\$ m long, \$(\d+)\$ m wide and \$(\d+)\$ m high, and Prism B has a base measuring \$(\d+)\$ m by \$(\d+)\$ m/))) {
            v = { total: +v[1], l1: +v[2], w1: +v[3], h1: +v[4], l2: +v[5], w2: +v[6] };
            hardKinds.add('long-wide-high');
        } else if ((v = c.match(/volume of two joined prisms is \$(\d+)\$ m³\. Prism A has dimensions \$(\d+)\$ m by \$(\d+)\$ m by \$(\d+)\$ m\. Prism B has length \$(\d+)\$ m and width \$(\d+)\$ m/))) {
            v = { total: +v[1], l1: +v[2], w1: +v[3], h1: +v[4], l2: +v[5], w2: +v[6] };
            hardKinds.add('by-by');
        } else if ((v = c.match(/volume \$(\d+)\$ m³\. The first prism is \$(\d+)\\times(\d+)\\times(\d+)\$ m and the second has an? \$(\d+)\\times(\d+)\$ m base/))) {
            v = { total: +v[1], l1: +v[2], w1: +v[3], h1: +v[4], l2: +v[5], w2: +v[6] };
            hardKinds.add('times');
        } else {
            // Any other wording: the six numbers (total, prism A's three sides, prism B's base) come in
            // any order, so accept when some reading of them reproduces the answer.
            const trip = [...c.matchAll(/\$(\d+)\\times(\d+)\\times(\d+)\$/g)].flatMap((m) => [+m[1], +m[2], +m[3]]);
            const pair = [...c.matchAll(/\$(\d+)\\times(\d+)\$/g)].flatMap((m) => [+m[1], +m[2]]);
            const plain = c.replace(/\$(\d+)\\times(\d+)(?:\\times(\d+))?\$/g, '');
            const nums = [...trip, ...pair, ...[...plain.matchAll(/\$(\d+)\$/g)].map((m) => +m[1])];
            const ans = Number(q.answer);
            const fits = nums.length === 6 && nums.some((total, t0) => {
                const others = nums.filter((_, i) => i !== t0);
                for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) {
                    const base = others.filter((_, idx) => idx !== i && idx !== j && idx !== k);
                    const pa = others[i] * others[j] * others[k];
                    if (base[0] * base[1] > 0 && total - pa === ans * base[0] * base[1]) return true;
                }
                return false;
            });
            assert.ok(fits, `${L}: no reading of the clue's six numbers gives the answer`);
            hardKinds.add('other wording');
            continue;
        }
        const rest = v.total - v.l1 * v.w1 * v.h1;
        assert.ok(rest > 0 && rest % (v.l2 * v.w2) === 0, `${L}: height must be a whole number`);
        assert.equal(Number(q.answer), rest / (v.l2 * v.w2), L);
    }
    assert.ok(hardKinds.size >= 4, `Hard composite templates seen: ${[...hardKinds]}`);

    assertDisjointEasyHard(rows, 'composite-volume');
});

// ------------------------------------------------------------------
// Geometry: similar-triangles
// ------------------------------------------------------------------
test('Geometry similar-triangles: Easy applies a stated scale factor; Hard finds the perimeter', () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(genStage5, 'Geometry', 'similar-triangles', diff, 150, 6);

    for (const { q, seed } of rows.Easy) {
        const L = `Easy/seed${seed}: ${q.clue} → ${q.answer}`;
        const k = Number(must(/scale factor \$(\d+)\$/, q.clue, L)[1]);
        const b = Number(must(/(?:is|was) \$(\d+)\$ cm/, q.clue, L)[1]);
        assert.equal(Number(q.answer), b * k, L);
        assert.equal(q.diagram?.type, 'similar', `${L}: Easy keeps the similar-triangle diagram`);
    }

    for (const { q, seed } of rows.Hard) {
        const L = `Hard/seed${seed}: ${q.clue} → ${q.answer}`;
        assert.equal(q.diagram, null, `${L}: perimeter question has no diagram`);
        const n = [...q.clue.matchAll(/\$(\d+)\$ cm/g)].map((m) => Number(m[1]));
        const [a, b, c, big] = n;
        assert.ok(n.length >= 4, `${L}: expected the side lengths in the clue`);
        assert.ok(a + b > c && a + c > b && b + c > a, `${L}: sides must form a triangle`);
        assert.ok(big % a === 0, `${L}: scale factor must be whole`);
        const scale = big / a;
        assert.equal(Number(q.answer), (a + b + c) * scale, L);
    }

    assertDisjointEasyHard(rows, 'similar-triangles');
});

// ------------------------------------------------------------------
// Trigonometry: trig-3d
// ------------------------------------------------------------------
test('Trigonometry trig-3d: Easy gives the base diagonal; Hard gives base sides and body diagonal', () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(genStage5, 'Trigonometry', 'trig-3d', diff, 150, 6);

    for (const { q, seed } of rows.Easy) {
        const L = `Easy/seed${seed}: ${q.clue} → ${q.answer}`;
        const [c, h] = [...q.clue.matchAll(/\$(\d+)\$ cm/g)].map((m) => Number(m[1]));
        const exp = Math.round(Math.atan2(h, c) * 180 / Math.PI);
        assert.equal(Number(q.answer), exp, L);
        const d = q.diagram;
        assert.equal(d?.type, 'cuboid-diag', `${L}: Easy keeps the cuboid diagram`);
        assert.equal(Math.hypot(d.l, d.w), c, `${L}: diagram base diagonal matches the clue`);
        assert.equal(d.h, h, `${L}: diagram height matches the clue`);
    }

    for (const { q, seed } of rows.Hard) {
        const L = `Hard/seed${seed}: ${q.clue} → ${q.answer}`;
        assert.equal(q.diagram, null, `${L}: unknown height has no diagram`);
        const [l, w, D] = [...q.clue.matchAll(/\$(\d+)\$ cm/g)].map((m) => Number(m[1]));
        const B2 = l * l + w * w, h2 = D * D - B2;
        const B = Math.sqrt(B2), h = Math.sqrt(h2);
        assert.ok(Number.isInteger(B) && Number.isInteger(h), `${L}: base diagonal and height are whole`);
        assert.equal(Number(q.answer), Math.round(Math.atan2(h, B) * 180 / Math.PI), L);
    }

    assertDisjointEasyHard(rows, 'trig-3d');
});

// ------------------------------------------------------------------
// Ratios & Rates: unit-ratio
// ------------------------------------------------------------------
const UNIT = { mm: 1, cm: 10, m: 1000, km: 1000000, g: 1, kg: 1000, t: 1000000, mL: 1, L: 1000, s: 1, min: 60, h: 3600 };

test('Ratios unit-ratio: Easy uses the simple factors; Hard recovers the second amount in the small unit', () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(gen, 'Ratios & Rates', 'unit-ratio', diff, 150, 6);

    for (const { q, seed } of rows.Easy) {
        const L = `Easy/seed${seed}: ${q.clue} → ${q.answer}`;
        // Easy converts only by a factor of 10 or 100 (cm/m, mm/cm or cents/dollars).
        const units = [...q.clue.matchAll(/\\text\{ ?(\w+)\}/g)].map((x) => x[1]);
        const money = /\\\$/.test(q.clue);
        const pair = money ? ['$', units[0]] : units.slice(0, 2);
        assert.equal(pair.length, 2, `${L}: two units`);
        const U = { ...UNIT, $: 100, c: 1 };                 // dollars in cents
        const f = Math.max(U[pair[0]], U[pair[1]]) / Math.min(U[pair[0]], U[pair[1]]);
        assert.ok(f === 10 || f === 100, `${L}: Easy factor ${f}`);
    }

    const seenKinds = new Set();
    for (const { q, seed } of rows.Hard) {
        const L = `Hard/seed${seed}: ${q.clue} → ${q.answer}`;
        const [n, d] = [Number(must(/\$(\d+)\$ to \$(\d+)\$/, q.clue, L)[1]), Number(must(/\$(\d+)\$ to \$(\d+)\$/, q.clue, L)[2])];
        const first = must(/\$(\d+)\\text\{ (\w+)\}\$/, q.clue, L);
        const aBig = Number(first[1]), big = first[2];
        const NAMES = { kilometres: 'km', metres: 'm', centimetres: 'cm', millimetres: 'mm', kilograms: 'kg', grams: 'g',
            tonnes: 't', litres: 'L', millilitres: 'mL', hours: 'h', minutes: 'min', seconds: 's' };
        const small = NAMES[must(/in (\w+)[.?]$/, q.clue, L)[1]];
        assert.ok(UNIT[big] && UNIT[small], `${L}: unit`);
        const base = aBig * UNIT[big];                       // first amount in the smallest unit
        const second = base * d / n;                         // second = first × d / n
        assert.ok(Number.isInteger(second / UNIT[small]), `${L}: whole answer`);
        assert.equal(Number(q.answer), second / UNIT[small], L);
        seenKinds.add(`${big}->${small}`);
    }
    assert.ok(seenKinds.size >= 3, `Hard conversions seen: ${[...seenKinds]}`);

    assertDisjointEasyHard(rows, 'unit-ratio');
});

// ------------------------------------------------------------------
// Indices: divisibility
// ------------------------------------------------------------------
test('Indices divisibility: Easy tests the last digit; Hard finds the smallest missing digit', () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(gen, 'Indices', 'divisibility', diff, 150, 6);

    for (const { q, seed } of rows.Easy) {
        const L = `Easy/seed${seed}: ${q.clue} → ${q.answer}`;
        const m = q.clue.match(/\$(\d+)\$/g).map((s) => Number(s.slice(1, -1)));   // [number, divisor]
        assert.ok([2, 5, 10].includes(m[1]), `${L}: Easy divisors are 2, 5 or 10`);
        assert.equal(q.answer, m[0] % m[1] === 0 ? 'Yes' : 'No', L);
    }

    for (const { q, seed } of rows.Hard) {
        const L = `Hard/seed${seed}: ${q.clue} → ${q.answer}`;
        const pat = [...q.clue.matchAll(/\$([^$]+)\$/g)].map((x) => x[1]).find((s) => s.includes('?'));
        assert.ok(pat, `${L}: no pattern with a missing digit`);
        assert.equal(pat.split('?').length - 1, 1, `${L}: exactly one missing digit`);
        assert.notEqual(pat[0], '?', `${L}: blank is not the leading digit`);
        const d = Number(must(/divisible by \$(\d+)\$/, q.clue, L)[1]);
        let smallest = null;
        for (let x = 0; x <= 9 && smallest === null; x++) if (Number(pat.replace('?', String(x))) % d === 0) smallest = x;
        assert.equal(Number(q.answer), smallest, `${L}: smallest digit`);
    }

    assertDisjointEasyHard(rows, 'divisibility');
});

// ------------------------------------------------------------------
// Pythagoras' Theorem: identify (Medium named vertices; Hard rearrange)
// ------------------------------------------------------------------
test("Pythagoras identify: Medium names the hypotenuse from vertices; Hard rearranges the theorem", () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(gen, "Pythagoras' Theorem", 'identify', diff, 150, 6);

    for (const { q, seed } of rows.Medium) {
        const L = `Medium/seed${seed}: ${q.clue} → ${q.answer}`;
        const tri = must(/\b([A-Z]{3})\b/, q.clue, L)[1];
        const right = must(/angle(?: is)? (?:at )?\$?([A-Z])\b/, q.clue, L)[1];
        assert.ok(tri.includes(right), `${L}: right angle must be a vertex`);
        assert.equal(q.answer, tri.split('').filter((x) => x !== right).join(''), L);
    }

    const hardKinds = new Set();
    for (const { q, seed } of rows.Hard) {
        const L = `Hard/seed${seed}: ${q.clue} → ${q.answer}`;
        const target = must(/find \$([abc])\$/, q.clue, L)[1];
        const given = {};
        for (const k of ['a', 'b', 'c']) { const m = q.clue.match(new RegExp(`\\$${k} = (\\d+)\\$`)); if (m) given[k] = +m[1]; }
        hardKinds.add(target);
        const exp = target === 'c'
            ? Math.sqrt(given.a ** 2 + given.b ** 2)
            : Math.sqrt(given.c ** 2 - given[Object.keys(given).find((k) => k !== 'c')] ** 2);
        assert.ok(Number.isInteger(exp), `${L}: whole answer`);
        assert.equal(Number(q.answer), exp, L);
        assert.ok(!q.diagram, `${L}: no diagram needed`);
    }
    assert.deepEqual([...hardKinds].sort(), ['a', 'b', 'c'], 'Hard finds a, b and c');

    assertDisjointEasyHard(rows, 'identify');
});

// ------------------------------------------------------------------
// Pythagoras' Theorem: triads (Medium shuffled sides; Hard decimals)
// ------------------------------------------------------------------
test('Pythagoras triads: Medium lists sides in any order; Hard checks decimal sides in tenths', () => {
    const rows = {};
    for (const diff of DIFFS) rows[diff] = collect(gen, "Pythagoras' Theorem", 'triads', diff, 150, 6);

    for (const diff of DIFFS) for (const { q, seed } of rows[diff]) {
        const L = `${diff}/seed${seed}: ${q.clue} → ${q.answer}`;
        const m = must(/\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\s*\)/, q.clue, L);
        const [s1, s2, s3] = m.slice(1, 4).map((x) => Math.round(Number(x) * 10));
        const [a, b, c] = [s1, s2, s3].sort((p, r) => p - r);
        assert.equal(q.answer, a * a + b * b === c * c ? 'Yes' : 'No', L);
        if (diff === 'Hard') assert.match(m[0], /\./, `${L}: Hard sides are decimals`);
        if (diff === 'Easy') assert.ok(!/\./.test(m[0]) && c <= 150, `${L}: Easy sides are small whole numbers (c ≤ 15 after ×10 scaling)`);
    }

    assertDisjointEasyHard(rows, 'triads');
});
