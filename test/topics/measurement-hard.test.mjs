// =============================================================
// test/topics/measurement-hard.test.mjs — Hard tier for Measurement & Space.
//
// Hard must ask for more than one step, so these tests fail if a single
// conversion, a printed formula or an over-scaffolded prompt comes back:
//   - no bare 12-hour <-> 24-hour conversion at Hard;
//   - no single-step metric area conversion at Hard;
//   - the Hard cylinder gives a diameter and a height in metres (no formula printed);
//   - no Pythagoras prompt that hands over the rearranged formula;
//   - the Hard angle question solves x from an angle sum (no "which set adds to 180").
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { gen } from '../_helpers.mjs';

const SEEDS = 40;

test('Time (Hard): no bare 12-hour <-> 24-hour conversion', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Time', difficulty: 'Hard', count: 30, seed, subOpsFilter: { Time: ['convert'] } })) {
            checked++;
            assert.ok(!/^Write \$\d{1,2}\{:\}\d{2}\\text\{ (am|pm)\}\$ in 24-hour time\.$/.test(q.clue), `bare conversion: ${q.clue}`);
            assert.ok(!/^Write \$24\{:\}00\$ as 12-hour/.test(q.clue), `bare 24:00 conversion: ${q.clue}`);
        }
    }
    assert.ok(checked > 200, `only ${checked} Hard time-convert questions`);
});

test('Area (Hard): no single metric conversion', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Area', difficulty: 'Hard', count: 30, seed, subOpsFilter: { Area: ['area-units'] } })) {
            checked++;
            assert.ok(!/^(Convert|Express|How many|Change|Write)\b/.test(q.clue),
                `single conversion at Hard: ${q.clue}`);
        }
    }
    assert.ok(checked > 200, `only ${checked} Hard area-unit questions`);
});

test('Volume (Hard): cylinder gives a diameter and a height in metres, with no printed formula', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Volume', difficulty: 'Hard', count: 30, seed, subOpsFilter: { Volume: ['cylinder'] } })) {
            if (!/cylinder|cylindrical/.test(q.clue) || !/in litres/.test(q.clue)) continue;
            checked++;
            assert.match(q.clue, /diameter|across/, `radius given at Hard: ${q.clue}`);
            assert.match(q.clue, /\$[\d.]+\$ m\b/, `height not in metres: ${q.clue}`);
            const shown = buildPrims(q.diagram).items.filter(it => it.t === 'text').map(it => it.s);
            assert.ok(shown.every(s => /^[dh] = [\d.]+ c?m$/.test(s)), `Hard cylinder prints only the two measurements: ${shown}`);
        }
    }
    assert.ok(checked > 20, `only ${checked} Hard litre questions`);
});

test("Pythagoras (Hard): no prompt that hands over b² = c² − a²", () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: "Pythagoras' Theorem", difficulty: 'Hard', count: 30, seed,
            subOpsFilter: { "Pythagoras' Theorem": ['identify'] } })) {
            checked++;
            assert.ok(!/^Using \$b\^2 = c\^2 - a\^2\$/.test(q.clue), `formula given in the prompt: ${q.clue}`);
        }
    }
    assert.ok(checked > 100, `only ${checked} Hard identify questions`);
});

test('Angles (Hard): the answer solves an angle sum for x', () => {
    let solved = 0, sets = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Properties of Geometrical Figures', difficulty: 'Hard', count: 30, seed,
            subOpsFilter: { 'Properties of Geometrical Figures': ['classify-shapes'] } })) {
            if (/set of angles/.test(q.clue)) sets++;
            if (/Which value of \$x\$ is correct/.test(q.clue)) solved++;
        }
    }
    assert.equal(sets, 0, 'Hard should no longer ask which set of angles adds to 180');
    assert.ok(solved > 20, `only ${solved} Hard angle-sum questions`);
});
