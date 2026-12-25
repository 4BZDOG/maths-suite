// =============================================================
// test/topics/measurement-contexts.test.mjs — Length and Area use sizes and shapes that could exist,
// give exact answers unless the question rounds, and come with a picture.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS } from '../_helpers.mjs';

function collect(topic, op, difficulty, seeds = 60) {
    const out = [];
    for (let s = 1; s <= seeds; s++) out.push(...gen({ topic, difficulty, count: 12, seed: s * 613, subOpsFilter: { [topic]: [op] } }));
    return out;
}

test('at least nine in ten questions about a shape or a solid have a picture', () => {
    const SHAPES = [['Length', 'perimeter'], ['Area', 'area-perimeter'], ['Area', 'circles'], ['Area', 'surface-area'],
        ['Volume', 'prism'], ['Volume', 'composite-removed'], ['Volume', 'cone'], ['Volume', 'sphere'], ['Volume', 'pyramid']];
    for (const [topic, op] of SHAPES) for (const diff of DIFFS) {
        const qs = collect(topic, op, diff, 30), n = qs.filter(q => q.diagram).length;
        assert.ok(n >= 0.9 * qs.length, `${topic}/${op}/${diff}: ${n} of ${qs.length} have a picture`);
    }
    for (const [topic, op] of [['Length', 'circumference'], ['Volume', 'cylinder']]) for (const diff of ['Easy', 'Medium']) {
        assert.ok(collect(topic, op, diff, 30).every(q => q.diagram), `${op}/${diff}`);
    }
});

test('an everyday object has an everyday size', () => {
    // object → the least and greatest measurement, in metres, that a question may give it
    const SIZES = [
        [/\btable/, 0.25, 2.5], [/vegetable (patch|garden)/, 1, 30], [/picture frame/, 0.05, 1.5], [/pizza/, 0.1, 0.6],
        [/cake tin/, 0.08, 0.4], [/bicycle/, 0.2, 0.8], [/Ferris wheel/, 10, 150], [/trundle wheel/, 0.1, 1], [/trolley wheel/, 0.05, 0.3],
        [/pond|garden bed/, 0.5, 40], [/lawn/, 1, 60],
    ];
    const M = { mm: 0.001, cm: 0.01, m: 1 };
    let checked = 0;
    for (const [topic, op] of [['Length', 'perimeter'], ['Length', 'circumference'], ['Area', 'area-perimeter'], ['Area', 'circles']]) {
        for (const diff of DIFFS) for (const q of collect(topic, op, diff, 40)) {
            const size = SIZES.find(([re]) => re.test(q.clue));
            if (!size || /rolls|further|revolutions/.test(q.clue)) continue;
            const given = [...q.clue.matchAll(/\$([\d.]+)(?:\\text\{ (mm|cm|m)\}\$|\$ (mm|cm|m)\b)(?!\^|²)/g)].map(m => Number(m[1]) * M[m[2] ?? m[3]]);
            for (const v of given) assert.ok(v >= size[1] && v <= size[2], `${v} m: ${q.clue}`);
            checked += given.length;
        }
    }
    assert.ok(checked > 200, `only ${checked} sizes checked`);
});

test('the area of a tiled floor or wall is exact, and big enough to be one', () => {
    let checked = 0;
    for (const q of collect('Area', 'area-units', 'Hard', 80)) {
        const n = q.clue.match(/\$(\d+)\$ (?:rectangular )?tiles/), t = q.clue.match(/\$(\d+)\$ cm by \$(\d+)\$ cm/);
        if (!n || !t) continue;
        const area = n[1] * t[1] * t[2] / 1e4;
        assert.ok(Math.abs(Number(q.answer) - area) < 1e-9, `${q.clue} → ${q.answer}, exactly ${area}`);
        assert.ok(area >= 1, `${area} m²: ${q.clue}`);
        checked++;
    }
    assert.ok(checked > 100, `only ${checked} tile questions checked`);
});

test('an answer asked for to a number of decimal places shows that many', () => {
    let checked = 0;
    for (const [topic, op] of [['Length', 'circumference'], ['Area', 'circles'], ['Area', 'surface-area']]) for (const diff of DIFFS) {
        for (const q of collect(topic, op, diff, 40)) {
            const dp = q.clue.match(/to (\d) decimal places?/) || q.worked?.match(/to (\d) d\.p\./);
            if (!dp || !/^\d/.test(String(q.answer))) continue;
            assert.equal((String(q.answer).split('.')[1] || '').length, Number(dp[1]), `${q.clue} → ${q.answer}`);
            checked++;
        }
    }
    assert.ok(checked > 200, `only ${checked} rounded answers checked`);
});
