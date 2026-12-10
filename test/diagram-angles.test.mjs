// =============================================================
// test/diagram-angles.test.mjs — the drawn angle matches the value it labels.
//
// For parallel-transversal diagrams the transversal's slope is computed from the given angle, so
// the sector that carries the label has exactly that size. This reads the transversal back out of
// the primitives and measures the sector at the top line, for every angle type across the range
// the generator uses (35° to 145°), so a 145° label can never sit in an acute sector.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../renderers/diagramPrims.js';

const DEG = 180 / Math.PI;
const angleBetween = (V, p, q) => {
    const u = (w) => { const L = Math.hypot(w[0], w[1]); return [w[0] / L, w[1] / L]; };
    const d1 = u([p[0] - V[0], p[1] - V[1]]), d2 = u([q[0] - V[0], q[1] - V[1]]);
    return Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]))) * DEG;
};

// The transversal is the one line whose stroke is the light 'l' colour and that is not horizontal.
function transversal(prims) {
    const lines = prims.items.filter(it => it.t === 'path' && it.stroke === 'l' && it.pts.length === 2);
    assert.equal(lines.length, 1, 'one transversal');
    return lines[0].pts;
}

// Intersection of the transversal with the top line (y = 40): the vertex P1.
function topVertex([a, b]) {
    const t = (40 - a[1]) / (b[1] - a[1]);
    return [a[0] + t * (b[0] - a[0]), 40];
}

for (const angleType of ['co-interior', 'corresponding', 'alternate']) {
    test(`parallel-transversal ${angleType}: the drawn top sector equals the labelled angle (35°–145°)`, () => {
        for (let a = 35; a <= 145; a += 5) {
            const prims = buildPrims({ type: 'parallel-transversal', a, angleType });
            assert.ok(prims, `prims for ${a}`);
            const [down, up] = transversal(prims);        // one end is below the bottom line, one above the top
            const downEnd = down[1] > up[1] ? down : up;  // the end lower on the page
            const upEnd = downEnd === down ? up : down;
            const P1 = topVertex([upEnd, downEnd]);
            const rightRay = [P1[0] + 50, P1[1]], leftRay = [P1[0] - 50, P1[1]];
            const downDir = [downEnd[0], downEnd[1]], upDir = [upEnd[0], upEnd[1]];
            let measured;
            if (angleType === 'co-interior') measured = angleBetween(P1, rightRay, downDir);
            else if (angleType === 'corresponding') measured = angleBetween(P1, rightRay, upDir);
            else measured = angleBetween(P1, leftRay, downDir);
            assert.ok(Math.abs(measured - a) < 0.5, `${angleType} a=${a}: sector measures ${measured.toFixed(2)}°`);
        }
    });
}

test('parallel-transversal: an obtuse value is drawn obtuse and an acute value acute', () => {
    const top = (a, angleType) => {
        const prims = buildPrims({ type: 'parallel-transversal', a, angleType });
        const [down, up] = transversal(prims);
        const downEnd = down[1] > up[1] ? down : up, upEnd = downEnd === down ? up : down;
        const P1 = topVertex([upEnd, downEnd]);
        return angleBetween(P1, [P1[0] + 50, P1[1]], downEnd);
    };
    assert.ok(top(145, 'co-interior') > 90, 'co-interior 145 is obtuse');
    assert.ok(top(40, 'co-interior') < 90, 'co-interior 40 is acute');
});

test('parallel-transversal with two given expressions keeps the labels and draws no "?"', () => {
    const prims = buildPrims({ type: 'parallel-transversal', a: 60, angleType: 'corresponding', labels: ['(7y + 19)°', '(3x - 2)°'] });
    const texts = prims.items.filter(it => it.t === 'text').map(it => it.s);
    assert.ok(texts.includes('(7y + 19)°') && texts.includes('(3x - 2)°'), JSON.stringify(texts));
    assert.ok(!texts.includes('?'), 'no unknown marker when both angles are given');
});

test('static figures whose angles or sides are not drawn to measure carry a "Not to scale" caption', () => {
    const STATIC = [
        { type: 'quad-angles', angles: [58, 61, '?', 120] },
        { type: 'triangle-angles', a1: 60, a2: 70, a3: '?', missing: 'a3' },
        { type: 'general-triangle', sides: { a: 5, b: 6, c: 7 }, angles: { A: 40 }, missing: 'b' },
        { type: 'composite-prism', a: { l: 4, w: 3, h: 2 }, b: { l: 2, w: 2, h: 2 } },
    ];
    for (const d of STATIC) {
        const texts = buildPrims(d).items.filter(it => it.t === 'text').map(it => it.s);
        assert.ok(texts.includes('Not to scale'), `${d.type} has no "Not to scale" caption: ${JSON.stringify(texts)}`);
    }
});
