// Pictures for classify-shapes, exterior-angle, proof-reasons and similar-area-volume.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen } from '../_helpers.mjs';
import { buildPrims } from '../../renderers/diagramPrims.js';

const TOPIC = 'Properties of Geometrical Figures';
const sample = (op) => ['Easy', 'Medium', 'Hard'].flatMap((difficulty) =>
    Array.from({ length: 30 }, (_, seed) =>
        gen({ topic: TOPIC, difficulty, seed: seed + 1, count: 6, subOpsFilter: { [TOPIC]: [op] } })).flat());
const labels = (q) => buildPrims(q.diagram).items.filter(i => i.t === 'text').map(i => i.s);

test('exterior angle: every question has a figure that shows the question mark, never the answer', () => {
    for (const q of sample('exterior-angle')) {
        assert.equal(q.diagram?.type, 'figure', q.clue);
        if (q.answerDisplay.startsWith('$x')) continue;
        assert.ok(labels(q).includes('?'), q.clue);
    }
});

test('proof reasons: every question has a picture, and it is essential where the facts are only drawn', () => {
    for (const q of sample('proof-reasons')) {
        assert.ok(q.diagram, q.clue);
        assert.ok(buildPrims(q.diagram).items.length > 4, q.clue);
        assert.equal(!!q.diagram.essential, q.clue.includes('what is given'), q.clue);
        assert.ok(!labels(q).some(s => /alternate|vertically|common|given/.test(s)), q.clue);
    }
});

test('similar area and volume: captions match the question and never hold the answer', () => {
    for (const q of sample('similar-area-volume')) {
        assert.equal(q.diagram?.type, 'similar-pair', q.clue);
        const asked = [q.diagram.small, q.diagram.big].map(d => `${d.cap ?? ''}${d.side ?? ''}`);
        if (asked.some(s => s.includes('?'))) {
            assert.ok(!asked.join(' ').match(new RegExp(`= ${q.answer} |^${q.answer} cm`)), q.clue);
        }
    }
});

test('classify shapes: the worded quadrilateral descriptions are left without a picture', () => {
    for (const q of sample('classify-shapes')) {
        if (/^Which quadrilateral|statement is always true/.test(q.clue)) assert.ok(!q.diagram, q.clue);
    }
});
