// =============================================================
// test/topics/exam-views.test.mjs — solids made from cubes and their views.
//
// Every answer is worked out again from the cubes in the diagram, one cube at a time, without the
// generator's own helpers. The drawing itself is checked against the three views.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { cubeRange } from '../../generators/exam/views.js';
import { visibleFaces, readsClearly } from '../../renderers/diagramCubes.js';
import { buildPrims } from '../../renderers/diagramPrims.js';

const cubesOf = (H) => H.flatMap((row, r) => row.flatMap((h, c) => Array.from({ length: h }, (_, z) => [c, r, z])));
// The squares a view shows, as 'across up': front (c, z), right side (r, z), top (c, r).
const viewOf = {
    front: (cubes) => new Set(cubes.map(([c, , z]) => `${c} ${z}`)),
    right: (cubes) => new Set(cubes.map(([, r, z]) => `${r} ${z}`)),
    top: (cubes) => new Set(cubes.map(([c, r]) => `${c} ${r}`)),
};
// The same squares read off a flat drawing, whose rows run from top to bottom.
const drawn = (rows) => new Set(rows.flatMap((row, j) => row.flatMap((v, i) => (v ? [`${i} ${rows.length - 1 - j}`] : []))));
const equal = (a, b) => a.size === b.size && [...a].every(v => b.has(v));
const planHeights = (rows) => [...rows].reverse().map(row => row.map(Number));
const side = (clue) => (/right side/.test(clue) ? 'right' : /above|top view \(plan\)/.test(clue) ? 'top' : 'front');

function sample(difficulty, seeds = 40) {
    const out = [];
    for (let s = 1; s <= seeds; s++) {
        out.push(...generateMathsQuestions({ subTopic: 'Volume', subOpsFilter: { Volume: ['views'] }, difficulty, count: 12, seed: s * 137, stage: 'Stage 4' }));
    }
    return out;
}
const QS = Object.fromEntries(['Easy', 'Medium', 'Hard'].map(d => [d, sample(d)]));

test('the drawing shows each square of the three views once', () => {
    // On a stack that steps down towards the viewer no face is covered, so the visible faces are
    // the squares of the front, right and top views. Each square is two triangles.
    for (const H of [[[1]], [[2, 1], [3, 2]], [[2, 1, 1], [3, 2, 1], [3, 3, 2]], [[3, 3, 3], [3, 3, 3], [3, 3, 3]]]) {
        const cubes = cubesOf(H), sides = [...visibleFaces(H).values()].map(f => f.side);
        for (const v of ['front', 'right', 'top']) assert.equal(sides.filter(x => x === v).length, 2 * viewOf[v](cubes).size, `${JSON.stringify(H)} ${v}`);
    }
});

test('a stack that hides a column, or could hide one, is not readable', () => {
    assert.equal(readsClearly([[2, 1], [3, 2]]), true);
    assert.equal(readsClearly([[1, 3], [1, 1]]), false, 'the back left column is behind the tall one');
    assert.equal(readsClearly([[2, 2], [0, 2]]), false, 'a cube could stand unseen on the empty square');
});

test('every stack that is drawn can be read from the drawing', () => {
    for (const q of Object.values(QS).flat()) {
        const { w, h } = buildPrims(q.diagram);
        assert.ok(w >= 60 && w <= 340 && h >= 40 && h <= 200, `drawing ${w} by ${h}: ${JSON.stringify(q.diagram)}`);
        assert.equal(q.diagram.type, 'cubes');
        assert.ok(q.diagram.essential, 'the question needs its drawing');
        if (q.diagram.heights) assert.ok(readsClearly(q.diagram.heights), JSON.stringify(q.diagram.heights));
    }
});

test('matching a view: exactly one drawing is right, and all four differ', () => {
    let n = 0;
    for (const q of [...QS.Easy, ...QS.Medium]) {
        const four = (q.diagram.views || []).filter(v => /^[A-D]$/.test(v.s));
        if (!four.length) continue;
        n++;
        const plan = q.diagram.views.find(v => v.s === 'Top view');
        const want = viewOf[side(q.clue.replace(/top view( is|\.| shows)/g, ''))](cubesOf(q.diagram.heights || planHeights(plan.rows)));
        const right = four.filter(v => equal(drawn(v.rows), want)).map(v => v.s);
        assert.deepEqual(right, [q.answer], q.clue);
        assert.equal(new Set(four.map(v => JSON.stringify(v.rows))).size, 4, q.clue);
    }
    assert.ok(n > 100, `only ${n} matching questions`);
});

test('Easy: cubes, volumes and squares counted one at a time', () => {
    for (const q of QS.Easy) {
        if (q.diagram.views) continue;
        const cubes = cubesOf(q.diagram.heights);
        const want = /square/.test(q.clue) ? viewOf[side(q.clue)](cubes).size : cubes.length;
        assert.equal(Number(q.answer), want, q.clue);
    }
});

const boxOf = (cubes) => [0, 1, 2].map(k => Math.max(...cubes.map(c => c[k])) + 1);
const numbers = (clue) => [...clue.matchAll(/\$([\d\\,]+)\$/g)].map(m => Number(m[1].replace(/\\,/g, '')));

test('Medium: volumes, missing cubes and plans', () => {
    for (const q of QS.Medium) {
        const { heights, views } = q.diagram;
        if (views && views.length > 1) continue;
        const cubes = cubesOf(heights || planHeights(views[0].rows)), [w, d, h] = boxOf(cubes);
        const layer = /second layer/.test(q.clue) ? 1 : /third layer/.test(q.clue) ? 2 : null;
        const want = views ? (layer === null ? cubes.length : cubes.filter(c => c[2] === layer).length)
            : /rectangular (prism|box)/.test(q.clue) ? w * d * h - cubes.length
                : cubes.length * numbers(q.clue)[0] ** 3;
        assert.equal(Number(q.answer), want, q.clue);
    }
});

test('Hard: reverse questions and boxes', () => {
    for (const q of QS.Hard) {
        const { heights } = q.diagram;
        if (!heights) continue;
        const cubes = cubesOf(heights), [w, d, h] = boxOf(cubes), n = cubes.length, [v] = numbers(q.clue);
        let want;
        if (/larger cube|one solid cube/.test(q.clue)) want = Math.max(w, d, h) ** 3 - n;
        else if (/empty space|foam/.test(q.clue)) want = (w * d * h - n) * v ** 3;
        else if (/wide/.test(q.clue)) want = n * (v / w) ** 3;
        else if (/cm tall|above the ground/.test(q.clue)) want = n * (v / h) ** 3;
        else {
            const e = Math.round(Math.cbrt(v / n));
            assert.equal(e ** 3 * n, v, `${q.clue}: the cubes have whole-number edges`);
            want = /How tall|height/.test(q.clue) ? e * h : e;
        }
        assert.equal(Number(q.answer), want, q.clue);
    }
});

// Every stack with the same three views, tried in turn.
function rangeBySearch(views) {
    const [front, right, top] = views.map(v => drawn(v.rows)), cells = [...top].map(k => k.split(' ').map(Number));
    let most = 0, fewest = Infinity;
    const go = (i, cubes) => {
        if (i === cells.length) {
            if (equal(viewOf.front(cubes), front) && equal(viewOf.right(cubes), right)) { most = Math.max(most, cubes.length); fewest = Math.min(fewest, cubes.length); }
            return;
        }
        for (let h = 1; h <= 3; h++) go(i + 1, [...cubes, ...Array.from({ length: h }, (_, z) => [cells[i][0], cells[i][1], z])]);
    };
    go(0, []);
    return { most, fewest };
}

test('Hard: the greatest and least number of cubes, by trying every stack', () => {
    let n = 0;
    for (const q of QS.Hard) {
        const { views } = q.diagram;
        if (!views || drawn(views[2].rows).size > 6) continue;
        const { most, fewest } = rangeBySearch(views);
        assert.equal(Number(q.answer), /greatest|largest|as many/.test(q.clue) ? most : fewest, q.clue);
        n++;
    }
    assert.ok(n > 20, `only ${n} checked`);
});

test('cubeRange on a known stack', () => {
    // Front 3, 1 and right side 1, 3 over a full 2 by 2 plan.
    assert.deepEqual(cubeRange([[1, 1], [3, 1]]), { most: 6, fewest: 6 });
    assert.deepEqual(cubeRange([[2, 2], [2, 2]]), { most: 8, fewest: 6 });
});
