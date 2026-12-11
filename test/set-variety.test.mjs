// =============================================================
// test/set-variety.test.mjs — one worksheet set does not repeat a question
// template. Within a set (Easy, Medium and Hard together) no two questions
// share a clue shape (digits wildcarded) or a family (the first six words, with
// each maths span kept as its shape). Every band still fills its page.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSetBands } from '../generators/mathsQuestionGen.js';
import { SUB_OPS } from '../generators/subOps.js';

const shape = (c) => c.replace(/\d+(\.\d+)?/g, '#').replace(/\\square/g, '□');
const family = (c) => c.replace(/\$([^$]*)\$/g, (_, m) => ' ' + m.replace(/\d+(\.\d+)?/g, '#').replace(/\s+/g, '') + ' ')
    .replace(/\d+(\.\d+)?/g, '#').split(/\s+/).filter(Boolean).slice(0, 6)
    .map((t) => t.toLowerCase().replace(/[.,:;?!]+$/, '')).join(' ');

const pathTopics = Object.keys(SUB_OPS).filter((t) => SUB_OPS[t].some((o) => o.pathway === 'path'));
const LISTS = [
    { label: 'Stage 5 Path topics', subTopics: pathTopics, stage: 'Stage 5', includePath: true },
    { label: 'Stage 4 core topics', subTopics: ['Fractions', 'Ratios & Rates', 'Algebra', 'Geometry', 'Statistics', 'Probability'], stage: 'Stage 4', includePath: false },
];

for (const list of LISTS) {
    test(`set variety: no repeated template or family within a set (${list.label})`, () => {
        for (let seed = 1; seed <= 6; seed++) {
            const { easy, medium, hard } = generateSetBands({ subTopics: list.subTopics, count: 12, seed: seed * 37, stage: list.stage, includePath: list.includePath, showFormulas: false });
            const shapes = new Set(), families = new Set();
            for (const [band, qs] of Object.entries({ easy, medium, hard })) {
                assert.ok(qs.length >= 12, `${band} band fills its page (seed ${seed}): ${qs.length}`);
                for (const q of qs) {
                    const s = shape(q.clue), f = family(q.clue);
                    assert.ok(!shapes.has(s), `repeated shape in ${band} (seed ${seed}): ${q.clue}`);
                    assert.ok(!families.has(f), `repeated family in ${band} (seed ${seed}): ${q.clue}`);
                    shapes.add(s); families.add(f);
                }
            }
        }
    });
}
