// The square and cube pictures for the index laws (generators/exam/squareCubePictures.js). Each answer is worked out
// again with a value for the letter, and checked against the drawing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/squareCubePictures.js';
import { buildPrims } from '../../renderers/diagramPrims.js';

const OPS = EXAM_OPS['Algebraic Indices'], AT = 7;
const value = (s) => { const m = /^(\d*)([a-z])(?:\^(\d))?$/.exec(s); assert.ok(m, s); return Number(m[1] || 1) * AT ** Number(m[3] || 1); };

/** What the drawing and the words give, with the letter worth AT. */
function fromDrawing(q) {
    const d = q.diagram;
    if (d.type === 'cubes') { const n = d.heights.length; assert.equal(d.heights.flat().reduce((a, b) => a + b, 0), n ** 3); return n ** 3 * AT ** 3; }
    if (d.type === 'compound') {
        const side = d.sides[0].s, k = Number(side.slice(0, -1) || 1);
        assert.equal(d.splits?.length ?? 0, 2 * (k - 1), 'the square is cut to match its side');
        return value(side) ** 2;
    }
    assert.equal(d.type, 'solid');
    assert.equal(d.dims.l, d.dims.h);
    if (/Find the length of an edge/.test(q.clue)) return AT;
    if (/Find the area of one face/.test(q.clue)) return AT ** 2;
    return AT ** 3;
}

test('every answer matches the square or cube drawn, and no power is above 3', () => {
    for (const [op, level] of [['alg-multiply', 'Easy'], ['alg-divide', 'Easy'], ['alg-coefficients', 'Medium']]) {
        let drawn = 0;
        for (let s = 1; s <= 600; s++) {
            const q = OPS[op].fn(mulberry32(s * 7907), level);
            if (!q) continue;
            drawn++;
            assert.equal(value(q.answer), fromDrawing(q), q.clue);
            assert.doesNotMatch(q.clue + q.answer + q.worked, /\^\{?([4-9]|\d\d)/);
            const { w, h } = buildPrims(q.diagram);
            assert.ok(w >= 60 && w <= 340 && h >= 40 && h <= 200, `${w} by ${h}`);
        }
        assert.ok(drawn > 200 && drawn < 400, `${op} draws about half the time: ${drawn}`);
        for (const other of ['Easy', 'Medium', 'Hard'].filter(l => l !== level)) assert.equal(OPS[op].fn(mulberry32(1), other), null);
    }
});
