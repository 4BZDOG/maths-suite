// =============================================================
// test/question-focus.test.mjs — a measurement question belongs to the topic it is listed under, so
// its pill and outcome chip are right, and no diagram labels the answer it asks for.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { latexToText } from '../pdf/pdfHelpers.js';

const STAGES = ['Stage 4', 'Stage 5'];

function questions(topic, stage, ops, seeds = 40) {
    const out = [];
    for (const difficulty of ['Easy', 'Medium', 'Hard']) for (let s = 1; s <= seeds; s++) {
        out.push(...generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: ops }, difficulty, count: 12, seed: s * 389, stage }));
    }
    assert.ok(out.length > 500, `${topic}: only ${out.length} questions`);
    return out;
}
const plain = (q) => latexToText(String(q.answerDisplay ?? q.answer));

test('Area asks for an area or a cost per square metre, or gives an area and asks for a side', () => {
    for (const stage of STAGES) for (const q of questions('Area', stage, ['area-perimeter', 'circles'])) {
        const asked = plain(q);
        assert.ok(/²/.test(asked) || /^\$\d/.test(asked) || /²/.test(q.clue), `${stage}: ${q.clue} → ${asked}`);
        assert.ok(!/revolution|how much further|find its perimeter/i.test(q.clue), `${stage}: ${q.clue}`);
    }
});

test('Length never asks for an area or converts square units', () => {
    for (const q of questions('Length', 'Stage 4', SUB_OPS.Length.map(o => o.key))) {
        assert.ok(!/²|\bha\b|hectare/.test(plain(q)), `${q.clue} → ${plain(q)}`);
    }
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
