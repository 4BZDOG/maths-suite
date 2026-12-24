// =============================================================
// test/topics/exam-nets.test.mjs — nets of solids (generators/exam/nets.js, Area 'nets') and the
// 'net' diagram (renderers/diagramNets.js). Answers are worked out again from the measurements in
// the diagram, cube nets are folded here by turning vectors in space, and the area of every drawn
// net is measured against the surface area of its solid.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5 } from '../_helpers.mjs';
import { CUBE_NETS, NOT_NETS, foldCube } from '../../generators/exam/nets.js';
import { buildPrims } from '../../renderers/diagramPrims.js';

const num = (s) => Number(String(s).replace(/\\,/g, '').replace(/[^\d.]/g, ''));
const pages = (difficulty, seeds = 40) => Array.from({ length: seeds }, (_, i) => genStage5({ topic: 'Area', difficulty, count: 12, seed: 100 + i * 37, subOpsFilter: { Area: ['nets'] } })).flat();

// Folds squares into a cube with vectors: each square's outward normal, or null when two agree.
function normals(cells) {
    const at = (x, y) => cells.findIndex(c => c[0] === x && c[1] === y);
    const neg = (v) => v.map(n => -n), out = [], seen = new Set([0]);
    const walk = (i, right, down, n) => {
        out[i] = n;
        const [x, y] = cells[i];
        // stepping over an edge folds the next square by 90° away from the normal
        for (const [dx, dy, r, d, m] of [
            [1, 0, neg(n), down, right], [-1, 0, n, down, neg(right)], [0, 1, right, neg(n), down], [0, -1, right, n, neg(down)],
        ]) {
            const j = at(x + dx, y + dy);
            if (j >= 0 && !seen.has(j)) { seen.add(j); walk(j, r, d, m); }
        }
    };
    walk(0, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    return out.length === cells.length && !out.includes(undefined) ? out : null;
}
const folds = (cells) => { const n = normals(cells); return cells.length === 6 && !!n && new Set(n.map(String)).size === 6; };
const shapeKey = (cells) => {
    const views = [];
    for (let turn = 0; turn < 8; turn++) {
        let c = cells.map(([x, y]) => (turn & 4 ? [y, x] : [x, y])).map(([x, y]) => [turn & 1 ? -x : x, turn & 2 ? -y : y]);
        const [mx, my] = [Math.min(...c.map(p => p[0])), Math.min(...c.map(p => p[1]))];
        views.push(c.map(([x, y]) => `${x - mx},${y - my}`).sort().join(' '));
    }
    return views.sort()[0];
};

test('the eleven cube nets are all different and all fold; the decoys are six joined squares that do not', () => {
    // every arrangement of six joined squares, grown one square at a time
    let all = new Map([['0,0', [[0, 0]]]]);
    for (let n = 1; n < 6; n++) {
        const next = new Map();
        for (const cells of all.values()) for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const c = [x + dx, y + dy];
            if (cells.some(p => p[0] === c[0] && p[1] === c[1])) continue;
            const grown = [...cells, c];
            next.set(shapeKey(grown), grown);
        }
        all = next;
    }
    assert.equal(all.size, 35);
    const good = [...all].filter(([, c]) => folds(c)).map(([k]) => k).sort();
    assert.equal(good.length, 11);
    assert.deepEqual(CUBE_NETS.map(shapeKey).sort(), good);
    for (const c of NOT_NETS) {
        assert.ok(all.has(shapeKey(c)), `not six joined squares: ${JSON.stringify(c)}`);
        assert.ok(!folds(c) && foldCube(c) === null, `folds to a cube: ${JSON.stringify(c)}`);
    }
    assert.equal(new Set(NOT_NETS.map(shapeKey)).size, NOT_NETS.length, 'two decoys are the same shape');
});

const SA = {
    cube: ({ s }) => 6 * s * s,
    prism: ({ l, w, h }) => 2 * (l * w + w * h + h * l),
    'tri-prism': ({ a, b, c, L }) => { const p = (a + b + c) / 2; return 2 * Math.sqrt(p * (p - a) * (p - b) * (p - c)) + (a + b + c) * L; },
    cylinder: ({ r, h }) => 2 * Math.PI * r * r + 2 * Math.PI * r * h,
    pyramid: ({ s, sl }) => s * s + 2 * s * sl,
    cone: ({ r, sl }) => Math.PI * r * r + Math.PI * r * sl,
    tetrahedron: ({ s }) => Math.sqrt(3) * s * s,
    'open-box': ({ L, W, x }) => L * W - 4 * x * x,
};
const COUNTS = { prism: [6, 12, 8], 'tri-prism': [5, 9, 6], pyramid: [5, 8, 5], tetrahedron: [4, 6, 4] };
const NAMES = { prism: 'rectangular prism', 'tri-prism': 'triangular prism', cylinder: 'cylinder', pyramid: 'square pyramid', cone: 'cone', tetrahedron: 'triangular pyramid' };

function expected(q) {
    const d = q.diagram, D = d.dims, clue = q.clue;
    if (d.kind === 'choice') {
        const ok = D.nets.map(folds);
        assert.equal(ok.filter(Boolean).length, 1, `not exactly one net: ${clue}`);
        return 'ABCD'[ok.indexOf(true)];
    }
    if (d.letters) {
        const n = normals(D.cells), i = d.letters.indexOf(/face ([A-F])\b|opposite ([A-F])\b/.exec(clue).slice(1).find(Boolean));
        return d.letters[n.findIndex(v => v.every((c, k) => c === -n[i][k]))];
    }
    const many = /(faces|edges|vertices)/.exec(clue);
    if (many && COUNTS[d.kind] && !Object.keys(d.show).length) return COUNTS[d.kind][['faces', 'edges', 'vertices'].indexOf(many[1])];
    if (/solid/.test(clue) && !Object.keys(d.show).length) {
        const opt = new RegExp(`\\(([A-D])\\) ${NAMES[d.kind]}$`, 'm').exec(clue);
        return opt ? `(${opt[1]}) ${NAMES[d.kind]}` : NAMES[d.kind];
    }
    const total = SA[d.kind](D), x = Object.keys(d.show).find(k => d.show[k] === 'x');
    if (x) {
        const given = /\$([\d\\,]+)\$ cm²/.exec(clue);
        if (given) assert.equal(num(given[1]), total, clue);
        else assert.equal(num(d.show.strip), 2 * (D.l + D.w), clue);
        return D[x];
    }
    if (d.show.len === '?') return (2 * Math.PI * D.r).toFixed(1);
    if (/left over|not used/.test(clue)) return 2 * (D.l + D.w) * (D.h + 2 * D.w) - total;
    if (/volume|hold/.test(clue)) return (D.L - 2 * D.x) * (D.W - 2 * D.x) * D.x;
    return d.kind === 'cylinder' ? total.toFixed(1) : Math.round(total * 1e6) / 1e6;
}

for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    test(`${difficulty} answers match the measurements on the net`, () => {
        for (const q of pages(difficulty)) {
            const want = expected(q), shown = q.answerDisplay;
            assert.equal(q.diagram.essential, true);
            if (typeof want === 'number') assert.equal(num(shown.replace(/^\$x = /, '$').replace(/ cm[²³]?$/, '')), want, `${q.clue} → ${shown}`);
            else if (/^\d/.test(want)) assert.equal(num(shown.replace(/ cm²?$/, '')).toFixed(1), want, `${q.clue} → ${shown}`);
            else assert.equal(shown, want, q.clue);
            // a labelled measurement is the real one
            for (const [k, v] of Object.entries(q.diagram.show)) if (/^\d+ cm$/.test(v) && k !== 'strip' && k !== 'ht') assert.equal(num(v), q.diagram.dims[k], `${k} in ${q.clue}`);
        }
    });
}

test('Easy never asks for the surface area of a pyramid or a cone (Path content)', () => {
    for (const d of ['Easy', 'Medium', 'Hard']) for (const q of pages(d, 20)) {
        if (['pyramid', 'cone', 'tetrahedron'].includes(q.diagram.kind)) assert.doesNotMatch(q.clue, /area/i);
    }
});

// The drawn faces, in the solid's own units, add up to its surface area: nothing missing, nothing doubled.
test('every net is drawn to scale with all of its faces', () => {
    const area = (pts) => Math.abs(pts.reduce((t, [x, y], i) => { const [p, q] = pts[(i + 1) % pts.length]; return t + x * q - p * y; }, 0)) / 2;
    const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    // a pixel length of the drawing that is known in the solid's units
    const known = {
        cube: (F, D) => len(F[0][0], F[0][1]) / D.s, prism: (F, D) => len(F[0][0], F[0][1]) / D.l, 'tri-prism': (F, D) => len(F[0][0], F[0][1]) / D.a,
        pyramid: (F, D) => len(F[0][0], F[0][1]) / D.s, tetrahedron: (F, D) => len(F[0][0], F[0][1]) / D.s, 'open-box': (F, D) => len(F[0][0], F[0][1]) / (D.L - 2 * D.x),
        cylinder: (F, D) => len(F[0][1], F[0][2]) / D.h, cone: (F, D) => len(F[0][0], F[0][1]) / D.sl,
    };
    const seen = new Set();
    for (const d of ['Easy', 'Medium', 'Hard']) for (const { diagram } of pages(d, 25)) {
        if (diagram.kind === 'choice' || (diagram.kind === 'cube' && !diagram.dims.s)) continue;
        seen.add(diagram.kind);
        const { items } = buildPrims(diagram);
        const faces = items.filter(p => p.t === 'poly' && p.fill === 'gtint').map(p => p.pts), discs = items.filter(p => p.t === 'circle' && p.fill === 'gtint');
        const k = known[diagram.kind](faces, diagram.dims);
        const drawn = (faces.reduce((t, F) => t + area(F), 0) + discs.reduce((t, c) => t + Math.PI * c.r ** 2, 0)) / (k * k), want = SA[diagram.kind](diagram.dims);
        assert.ok(Math.abs(drawn - want) < want * 0.01, `${diagram.kind} ${JSON.stringify(diagram.dims)}: drawn ${drawn.toFixed(1)}, surface area ${want.toFixed(1)}`);
    }
    assert.deepEqual([...seen].sort(), ['cone', 'cube', 'cylinder', 'open-box', 'prism', 'pyramid', 'tetrahedron', 'tri-prism']);
});
