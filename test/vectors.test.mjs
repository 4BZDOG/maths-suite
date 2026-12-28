// =============================================================
// test/vectors.test.mjs — vectors, complex numbers and the unit circle, and their drawings read back.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vectorOf, angleBetween, projection, linesInSpace, rootsOf, cTimes, argOf, satisfies, lengthOf } from '../core/vectors.js';
import { relatedAngle, exactPoint, complexText, onPage } from '../renderers/diagramVectors.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramProblems } from '../renderers/diagramCheck.js';
import { SENIOR_SAMPLES } from '../tools/diagram-samples-senior.mjs';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} is not ${b}`);
const sample = (name) => SENIOR_SAMPLES.find(([n]) => n === name)[1];
const defs = { a: [4, 1], b: [1, 3] };

test('vectors are read from the words a question prints', () => {
    assert.deepEqual(vectorOf(defs, 'a + 2b'), [6, 7]);
    assert.deepEqual(vectorOf(defs, '0.5a − b'), [1, -2.5]);
    assert.deepEqual(vectorOf(defs, '-a'), [-4, -1]);
    assert.deepEqual(vectorOf(defs, 'O'), [0, 0]);
    assert.deepEqual(vectorOf(defs, 'proj a on b'), projection([4, 1], [1, 3]));
    assert.throws(() => vectorOf(defs, 'a + c'), /no vector called "c"/);
    assert.throws(() => vectorOf(defs, 'a * b'), /can't read/);
    close(angleBetween([1, 0], [1, 1]), 45);
});

test('two lines in space: same, parallel, meeting or skew', () => {
    assert.equal(linesInSpace([[0, 0, 0], [1, 2, 3]], [[1, 2, 3], [2, 4, 6]]).kind, 'same');
    assert.equal(linesInSpace([[0, 0, 0], [1, 2, 3]], [[1, 0, 0], [2, 4, 6]]).kind, 'parallel');
    assert.equal(linesInSpace([[0, 0, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0]]).kind, 'skew');
    const m = linesInSpace([[1, 1, 0], [1, 0, 1]], [[3, 0, 2], [0, 1, 0]]);
    assert.equal(m.kind, 'meet'); assert.deepEqual(m.at, [3, 1, 2]);
});

test('roots, arguments and conditions on z', () => {
    for (const w of rootsOf([-8, 0], 3)) { const c = cTimes(w, cTimes(w, w)); close(c[0], -8, 1e-9); close(c[1], 0, 1e-9); }
    close(argOf([-1, 0]), Math.PI); close(argOf([-1, -1]), -3 * Math.PI / 4);
    assert.ok(satisfies({ mod: [1, 1], op: '<=', r: 2 }, [3, 1]) && !satisfies({ mod: [1, 1], op: '<', r: 2 }, [3, 1]));
    assert.ok(satisfies({ closer: [0, 0], than: [2, 2], op: '=' }, [2, 0]) && satisfies({ arg: [1, -1], is: Math.PI / 4 }, [2, 0]));
    assert.deepEqual([[3, -2], [0, -1], [4, 0], [1, 1]].map(complexText), ['3 - 2i', '-i', '4', '1 + i']);
});

test('arrows are drawn from tail to head of the vectors they name, to one scale', () => {
    const P = buildPrims(sample('parallelogram of vectors')), tips = P.items.filter(it => it.t === 'poly' && it.pts.length === 3).map(it => it.pts[0]), O = P.items.find(it => it.t === 'circle');
    const k = (tips[0][0] - O.cx) / 4;
    [[4, 1], [1, 3], [5, 4], [4, 1]].forEach(([x, y], i) => { close(tips[i][0], O.cx + k * x, 1e-6); close(tips[i][1], O.cy - k * y, 1e-6); });
});

test('a printed magnitude is the vector\'s, and a point in space sits where its dashed lines lead', () => {
    assert.ok(buildPrims(sample('relative velocity')).items.some(it => it.s === '12 m/s'));
    const p = onPage([3, 4, 3]), f = onPage([3, 4, 0]);
    close(p[0], f[0]); close(f[1] - p[1], 3);
});

test('hatching covers exactly the region of the complex plane', () => {
    for (const name of ['region: a disc cut by a line', 'region between two rays']) {
        const d = sample(name), P = buildPrims(d), nums = P.items.filter(it => it.t === 'text' && it.anchor === 'middle' && /^-?\d$/.test(it.s)), [p, q] = [nums[0], nums[nums.length - 1]];
        // the scale from the numbers along the real axis, the origin from the marked centre
        const k = (q.x - p.x) / (q.s - p.s), c = P.items.find(it => it.t === 'circle'), [a, b] = d.region.find(q => q.mod).mod, z = ([x, y]) => [a + (x - c.cx) / k, b - (y - c.cy) / k];
        const lines = P.items.filter(it => it.hatch);
        assert.ok(lines.length > 5);
        for (const l of lines) for (const t of [0.05, 0.5, 0.95]) { const q = z(l.pts[0].map((v, i) => v + (l.pts[1][i] - v) * t)); assert.ok(d.region.every(c => satisfies(c, q)), `${name}: hatched at ${q}`); }
    }
});

test('the unit circle: related angles, exact values and where P is drawn', () => {
    assert.deepEqual([150, 240, -45, 330, 90, 400].map(relatedAngle), [30, 60, 45, 30, 90, 40]);
    assert.deepEqual([exactPoint(150), exactPoint(240), exactPoint(90), exactPoint(20)], [['-√3/2', '1/2'], ['-1/2', '-√3/2'], ['0', '1'], null]);
    const P = buildPrims(sample('unit circle, second quadrant')), [c, p] = P.items.filter(it => it.t === 'circle');
    close((p.cx - c.cx) / c.r, Math.cos(5 * Math.PI / 6), 1e-9); close((c.cy - p.cy) / c.r, 0.5, 1e-9);
    close(lengthOf([p.cx - c.cx, p.cy - c.cy]), c.r);
});

test('a vector or complex diagram that contradicts itself is reported', () => {
    const says = (d, re) => assert.match(diagramProblems(d).join('; '), re);
    says({ type: 'vectors', defs, arrows: [{ v: 'a + c' }] }, /no vector called "c"/);
    says({ type: 'vectors', defs, angles: [{ of: ['a', 'b'], label: '40°' }] }, /labelled 40°/);
    says({ type: 'vectors', defs: { u: [3, 0], w: [0, 4] }, arrows: [{ v: 'u', label: '6 N' }, { v: 'w', label: '12 N' }] }, /proportion/);
    says({ type: 'axes-3d', size: [4, 4, 4], points: [{ at: [1, 2, 3], label: 'P(1, 3, 2)' }] }, /labelled/);
    says({ type: 'complex-plane', x: [-3, 3], y: [-3, 3], points: [{ z: [2, 1], label: '1 + 2i' }] }, /labelled 1 \+ 2i/);
    says({ type: 'complex-plane', x: [-3, 3], y: [-3, 3], region: [{ mod: [0, 0], op: '<', r: 1 }, { re: 2, op: '>' }] }, /nothing/);
    says({ type: 'unit-circle', angle: 20, point: 'exact' }, /no exact values/);
});
