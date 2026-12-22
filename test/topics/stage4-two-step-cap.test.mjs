// =============================================================
// test/topics/stage4-two-step-cap.test.mjs — Stage 4 equations stay within two steps.
//
// MA4-EQU-C-01 (NESA Stage 4): linear equations of up to 2 steps. On Stage 4 the brackets,
// fractions and Algebra solve questions must have the unknown on one side only, no two
// brackets and no two-sided fractions, and the Stage 4 Hard forms carry a negative
// coefficient. Stage 5 keeps the longer forms.
//
// There is no solver here, so these are structural checks on the printed clue. Each one
// fails on the old code, which put both-sides, two-bracket and two-sided fraction forms on
// Stage 4 sheets.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS } from '../_helpers.mjs';
import { SUB_OPS, isSubOpActive } from '../../generators/subOps.js';

const SEEDS = 60;

// The equation spans of a clue: each $...$ span with a single "=".
const equationSpans = (clue) => [...clue.matchAll(/\$([^$]*=[^$]*)\$/g)].map((m) => m[1]);

// LaTeX commands removed, so a letter left over is a variable.
const bare = (s) => s.replace(/\\[a-zA-Z]+/g, '');

function stage4(topic, key, diff, seeds = SEEDS) {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) {
        out.push(...gen({ topic, difficulty: diff, count: 12, seed, subOpsFilter: { [topic]: [key] } }));
    }
    return out;
}

// ---- both-sides is Stage 5 only, so it is not in the Stage 4 pool -----------------------------

test('Equations both-sides is Stage 5 only (three steps), so Stage 4 does not offer it', () => {
    const op = SUB_OPS.Equations.find((o) => o.key === 'both-sides');
    assert.deepEqual(op.stages, ['Stage 5']);
    assert.equal(isSubOpActive(op, 'Stage 4', false), false);
});

// ---- the unknown is on one side only --------------------------------------------------------

for (const [topic, key] of [['Equations', 'brackets'], ['Equations', 'fractions'], ['Algebra', 'solve']]) {
    for (const diff of DIFFS) {
        test(`Stage 4 ${topic}/${key} ${diff}: the unknown is on one side of the equation`, () => {
            let checked = 0;
            for (const q of stage4(topic, key, diff)) {
                for (const eq of equationSpans(q.clue)) {
                    const [, rhs] = eq.split('=');
                    assert.ok(!/[a-zA-Z]/.test(bare(rhs)),
                        `${diff}: unknown on both sides in "${eq}" (${q.clue.replace(/\n/g, ' ')})`);
                    checked++;
                }
            }
            assert.ok(checked > 100, `only ${checked} equations checked`);
        });
    }
}

// ---- Hard fractions: one fraction, a single letter on top ----------------------------------

for (const [topic, key] of [['Equations', 'fractions'], ['Algebra', 'solve']]) {
    test(`Stage 4 ${topic}/${key} Hard: one fraction with a single letter on top`, () => {
        let checked = 0;
        for (const q of stage4(topic, key, 'Hard')) {
            assert.ok((q.clue.match(/\\d?frac\{/g) || []).length <= 1,
                `two fractions in "${q.clue.replace(/\n/g, ' ')}"`);
            for (const m of q.clue.matchAll(/\\d?frac\{([^{}]*)\}\{/g)) {
                assert.ok(/^-?[a-z]$/.test(m[1]),
                    `numerator "${m[1]}" is more than one letter in "${q.clue.replace(/\n/g, ' ')}"`);
                checked++;
            }
        }
        assert.ok(checked > 50, `only ${checked} fractions checked`);
    });
}

// ---- Hard brackets: one bracket, a negative coefficient outside it ------------------------

test('Stage 4 Equations brackets Hard: one bracket, with a negative factor outside it', () => {
    let checked = 0;
    for (const q of stage4('Equations', 'brackets', 'Hard')) {
        for (const eq of equationSpans(q.clue)) {
            assert.equal((eq.match(/\(/g) || []).length, 1, `two brackets in "${eq}"`);
            assert.match(eq, /^-\d+\([a-z] \+ \d+\) = -?\d+$/, `not the negative-factor form: "${eq}"`);
            checked++;
        }
    }
    assert.ok(checked > 100, `only ${checked} bracket equations checked`);
});

// ---- Hard Algebra solve: the two Stage 4 forms only ----------------------------------------

test('Stage 4 Algebra solve Hard: a bracket (2 steps) or a negative fraction (2 steps)', () => {
    const bracket = /^\d+\([a-z] \+ \d+\) = -?\d+$/;
    const fraction = /^-\\dfrac\{[a-z]\}\{\d+\} (\+|-) \d+ = -?\d+$/;
    let checked = 0;
    for (const q of stage4('Algebra', 'solve', 'Hard')) {
        for (const eq of equationSpans(q.clue)) {
            assert.ok(bracket.test(eq) || fraction.test(eq), `three-step form in "${eq}"`);
            checked++;
        }
    }
    assert.ok(checked > 100, `only ${checked} equations checked`);
});

// ---- Hard worded rectangle: the length has no coefficient ----------------------------------

test('Stage 4 Equations word-problems Hard: a rectangle length is (x + b), not (ax + b)', () => {
    let rectangles = 0;
    for (const q of stage4('Equations', 'word-problems', 'Hard')) {
        if (!/rectangle/.test(q.clue)) continue;
        rectangles++;
        assert.ok(!/\$\(\d+x \+/.test(q.clue), `coefficient on the length: "${q.clue}"`);
    }
    assert.ok(rectangles > 0, 'no Hard rectangle questions were generated');
});

// ---- Stage 5 keeps the longer forms ----------------------------------------------------------

test('Stage 5 Equations keeps both-sides and the two-sided Hard brackets', () => {
    let bothSides = 0, twoBrackets = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of genStage5({ topic: 'Equations', difficulty: 'Easy', count: 12, seed, subOpsFilter: { Equations: ['both-sides'] } })) {
            if (equationSpans(q.clue).some((eq) => /[a-z]/.test(bare(eq.split('=')[1])))) bothSides++;
        }
        for (const q of genStage5({ topic: 'Equations', difficulty: 'Hard', count: 12, seed, subOpsFilter: { Equations: ['brackets'] } })) {
            if (equationSpans(q.clue).some((eq) => /[a-z]/.test(bare(eq.split('=')[1])))) twoBrackets++;
        }
    }
    assert.ok(bothSides > 100, `Stage 5 both-sides produced ${bothSides} two-sided equations`);
    assert.ok(twoBrackets > 0, 'Stage 5 Hard brackets lost the two-sided form');
});
