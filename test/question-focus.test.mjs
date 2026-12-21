// =============================================================
// test/question-focus.test.mjs — the topic pill and outcome chip follow what a measurement
// question asks (generators/engine/focus.js), and no diagram labels the answer it asks for.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { getQuestionOutcomeCodes } from '../core/outcomes.js';
import { measurementFocus } from '../generators/engine/focus.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { latexToText } from '../pdf/pdfHelpers.js';

const STAGES = ['Stage 4', 'Stage 5'];
const PERIMETER = /perimeter|circumference|fenc|total length of all the walls|turns|revolutions/i;

function questions(topic, stage, seeds = 30) {
    const out = [];
    for (let s = 1; s <= seeds; s++) out.push(...generateMathsQuestions({ subTopic: topic, difficulty: 'All', count: 15, seed: s * 389, stage, includePath: true }));
    return out;
}

test('measurementFocus: perimeter in Area is Length, a square-unit conversion in Length is Area', () => {
    assert.deepEqual(measurementFocus('Area', 'MA4-ARE-C-01', 'Find the perimeter of a rectangle 4 mm by 4 mm.', '16 mm'), { badge: 'Length', outcome: 'MA4-LEN-C-01' });
    assert.equal(measurementFocus('Area', 'MA4-ARE-C-01', 'A rectangle has perimeter $46$ cm and width $9$ cm. Find its area.', '126 cm²'), null);
    assert.equal(measurementFocus('Area', 'MA4-ARE-C-01', 'Find the length of a rectangle with area $45$ mm² and width $5$ mm.', '9 mm'), null);
    assert.deepEqual(measurementFocus('Length', 'MA4-LEN-C-01', 'Change $6$ m² to cm².', '$60\\,000\\text{ cm}^2$'), { badge: 'Area', outcome: 'MA4-ARE-C-01' });
    assert.equal(measurementFocus('Length', 'MA4-LEN-C-01', 'A rectangle with area $150\\text{ cm}^2$ has a width of $10\\text{ cm}$. Find the perimeter.', '$50\\text{ cm}$'), null);
    assert.equal(measurementFocus('Volume', 'MA4-VOL-C-01', 'Find the perimeter.', '5 cm'), null);
});

test('perimeter and wheel-distance questions from Area carry the Length pill and code', () => {
    for (const stage of STAGES) {
        let seen = 0;
        for (const q of questions('Area', stage)) {
            const d = String(q.answerDisplay);
            if (!PERIMETER.test(q.clue) || /²|\^2|\^\{2\}/.test(d)) continue;
            seen++;
            assert.equal(q.badge, 'Length', `${stage}: ${q.clue}`);
            assert.deepEqual(getQuestionOutcomeCodes(q, stage), ['MA4-LEN-C-01'], q.clue);
        }
        assert.ok(seen > 0, `${stage}: no perimeter questions seen`);
    }
});

test('square-unit conversions from Length carry the Area pill and code', () => {
    let seen = 0;
    for (const q of questions('Length', 'Stage 4')) {
        if (!/²|\^2|\^\{2\}|\bha\b/.test(String(q.answerDisplay)) || PERIMETER.test(q.clue)) continue;
        seen++;
        assert.equal(q.badge, 'Area', q.clue);
        assert.deepEqual(getQuestionOutcomeCodes(q, 'Stage 4'), ['MA4-ARE-C-01'], q.clue);
    }
    assert.ok(seen > 0, 'no square-unit conversions seen');
});

// A graph must not print the point or equation a question asks the student to find.
test('no diagram labels the point or equation that is the answer', () => {
    const norm = (s) => String(s).replace(/\s+/g, '').replace(/−/g, '-');
    for (const stage of STAGES) {
        for (const topic of Object.keys(SUB_OPS)) {
            for (let s = 1; s <= 4; s++) {
                let qs;
                try { qs = generateMathsQuestions({ subTopic: topic, difficulty: 'All', count: 20, seed: s * 131, stage, includePath: true }); } catch { continue; }
                for (const q of qs) {
                    if (!q.diagram) continue;
                    const ans = norm(latexToText(String(q.answerDisplay ?? q.answer)));
                    if (!/=|≠|^\(-?\d+,-?\d+\)$/.test(ans)) continue;     // equations and points only
                    if (norm(latexToText(q.clue)).includes(ans)) continue;   // given in the clue itself
                    const labels = (buildPrims(q.diagram)?.items || []).filter(p => p.t === 'text').map(p => norm(p.s));
                    assert.ok(!labels.includes(ans), `${stage} ${topic}/${q.subOp}: the diagram labels the answer ${ans}: ${q.clue}`);
                }
            }
        }
    }
});
