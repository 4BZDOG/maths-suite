// Topics that once had one or two question kinds per tier, so a band of 10 repeated itself.
// Each now mixes enough kinds that no kind appears more than twice in a band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSetBands } from '../../generators/mathsQuestionGen.js';
import { templateSig } from '../../generators/engine/variety.js';

function bandStats(topic, stage, band, seeds = 6) {
    const out = [];
    for (let s = 1; s <= seeds; s++) {
        const r = generateSetBands({ subTopics: [topic], count: 10, seed: s * 101, stage, includePath: false });
        const qs = r[band];
        const c = {};
        for (const q of qs) {
            const k = templateSig(q.subOp, q.clue, q.answerDisplay, q.diagram);
            c[k] = (c[k] || 0) + 1;
        }
        out.push({ n: qs.length, kinds: Object.keys(c).length, most: Math.max(...Object.values(c)) });
    }
    return out;
}

const CASES = [
    ['Properties of Geometrical Figures', 'Stage 5', 'easy', 5],
    ['Properties of Geometrical Figures', 'Stage 5', 'medium', 4],
    ['Properties of Geometrical Figures', 'Stage 5', 'hard', 8],
    ['Rounding', 'Stage 4', 'easy', 6],
    ['Volume', 'Stage 4', 'easy', 9],
    ['Financial Maths', 'Stage 4', 'easy', 7],
    ['Financial Maths', 'Stage 4', 'medium', 6],
    ['Financial Maths', 'Stage 4', 'hard', 8],
    ['Indices', 'Stage 5', 'hard', 6],
];

for (const [topic, stage, band, minKinds] of CASES) {
    test(`${stage} ${topic} ${band}: a band of 10 mixes at least ${minKinds} kinds, none more than twice`, () => {
        for (const st of bandStats(topic, stage, band)) {
            assert.equal(st.n, 10);
            assert.ok(st.kinds >= minKinds, `only ${st.kinds} kinds`);
            assert.ok(st.most <= 2, `a kind appears ${st.most} times`);
        }
    });
}
