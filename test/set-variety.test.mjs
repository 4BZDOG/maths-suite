// =============================================================
// test/set-variety.test.mjs — one worksheet set does not repeat a question
// template. Within a set (Easy, Medium and Hard together) no two questions
// share a clue shape (digits wildcarded), a question family (see questionFamily), or the same
// sub-op with the same numbers. Every band still fills its page.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSetBands, questionFamily as family } from '../generators/mathsQuestionGen.js';
import { SUB_OPS } from '../generators/subOps.js';

const shape = (c) => c.replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');

const pathTopics = Object.keys(SUB_OPS).filter((t) => SUB_OPS[t].some((o) => o.pathway === 'path'));
const LISTS = [
    { label: 'Stage 5 Path topics', subTopics: pathTopics, stage: 'Stage 5', includePath: true },
    { label: 'Stage 4 core topics', subTopics: ['Fractions', 'Ratios & Rates', 'Algebra', 'Geometry', 'Statistics', 'Probability'], stage: 'Stage 4', includePath: false },
];

for (const list of LISTS) {
    test(`set variety: no repeated template or family within a set (${list.label})`, () => {
        for (let seed = 1; seed <= 6; seed++) {
            const { easy, medium, hard } = generateSetBands({ subTopics: list.subTopics, count: 12, seed: seed * 37, stage: list.stage, includePath: list.includePath, showFormulas: false });
            const shapes = new Set(), families = new Set(), numbered = new Set();
            for (const [band, qs] of Object.entries({ easy, medium, hard })) {
                assert.ok(qs.length >= 12, `${band} band fills its page (seed ${seed}): ${qs.length}`);
                for (const q of qs) {
                    const s = shape(q.clue), f = family(q.clue);
                    assert.ok(!shapes.has(s), `repeated shape in ${band} (seed ${seed}): ${q.clue}`);
                    assert.ok(!families.has(f), `repeated family in ${band} (seed ${seed}): ${q.clue}`);
                    shapes.add(s); families.add(f);
                    // The same sub-op with the same numbers is one question asked twice (across tiers).
                    const nums = (q.clue.match(/\d+(?:\.\d+)?/g) || []).join(',');
                    if (nums) {
                        const key = `${q.subOp}|${nums}`;
                        assert.ok(!numbered.has(key), `same numbers in ${band} (seed ${seed}): ${q.clue}`);
                        numbered.add(key);
                    }
                }
            }
        }
    });
}

// A narrow pool (one topic, few wordings) can run out of templates. Whatever it does
// within a band, it must not reuse a template that an earlier band of the same set printed.
const NARROW = ['Area', 'Rounding', 'Linear Relationships', 'Geometry'];
test('set variety: a template printed in one band is not reused in another band of the set (narrow pools)', () => {
    for (const topic of NARROW) {
        for (const stage of ['Stage 4', 'Stage 5']) {
            for (let seed = 1; seed <= 6; seed++) {
                const { easy, medium, hard } = generateSetBands({ subTopics: [topic], count: 12, seed: seed * 41, stage, includePath: false, showFormulas: false });
                const bandOf = new Map();
                for (const [band, qs] of Object.entries({ easy, medium, hard })) {
                    for (const q of qs) {
                        const s = shape(q.clue);
                        const prior = bandOf.get(s);
                        assert.ok(prior === undefined || prior === band,
                            `${topic} ${stage} (seed ${seed}): "${s.slice(0, 60)}" in ${prior} and ${band}`);
                        bandOf.set(s, band);
                    }
                }
            }
        }
    }
});
