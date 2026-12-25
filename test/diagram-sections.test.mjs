// =============================================================
// test/diagram-sections.test.mjs — solids drawn from a cross-section (renderers/diagramSections.js):
// every measurement is labelled, the unknown one is marked, the end is drawn to scale, and hidden
// edges are dashed.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramLabelFindings } from './regression/checks.mjs';
import { ri, rc, mulberry32 } from '../generators/genUtils.js';

const solid = (kind, dims, find = 'V', extra = {}) => ({ type: 'solid', kind, dims, find, ...extra });
const texts = (d) => buildPrims(d).items.filter(it => it.t === 'text').map(it => it.s);
const size = (pts) => [0, 1].map(i => Math.max(...pts.map(p => p[i])) - Math.min(...pts.map(p => p[i])));
const face = (d) => buildPrims(d).items.find(it => it.t === 'poly' && it.fill === 'gtint').pts;

// One random solid of each kind, over the sizes the questions use, with its labels.
const KINDS = {
    'trapezium-prism': (r) => { const a = ri(r, 5, 20), b = a + rc(r, [-4, -2, 2, 6, 12]), ht = ri(r, 4, 15), L = ri(r, 8, 60); return [{ a, b, ht, L }, [a, b, ht, L], [Math.max(a, b), ht]]; },
    'right-prism': (r) => { const [a, b, c] = rc(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15]]), L = ri(r, 3, 15); return [{ a, b, c, L }, [a, b, c, L], [a, b]]; },
    'half-cylinder': (r) => { const q = ri(r, 2, 15), L = ri(r, 4, 80); return [{ r: q, L }, [q, L], [2 * q, q]]; },
    pipe: (r) => { const R = ri(r, 3, 8), q = R - ri(r, 1, 2), L = ri(r, 2, 60); return [{ R, r: q, L }, [R, q, L], [R, R]]; },
    steps: (r) => { const l1 = ri(r, 4, 10), l2 = ri(r, 2, l1 - 1), h1 = ri(r, 2, 6), h2 = ri(r, 2, 6), w = ri(r, 3, 8); return [{ l1, h1, l2, h2, w }, [l1, h1, l2, h2, w], [l1, h1 + h2]]; },
    groove: (r) => { const l = ri(r, 8, 15), w = ri(r, 6, 12), h = ri(r, 4, 9), b = 2 * ri(r, 1, Math.floor((w - 2) / 2)), t = ri(r, 1, h - 2); return [{ l, w, h, b, t }, [l, w, h, b, t], [w, h]]; },
};
const shows = (all, n, unit = 'cm') => all.some(s => new RegExp(`(^|[^\\d.])${n} ${unit}`).test(s));

test('every measurement of a solid is labelled, clear of the outline and of the other labels', () => {
    for (const [kind, make] of Object.entries(KINDS)) for (let seed = 1; seed <= 60; seed++) {
        const [dims, labels] = make(mulberry32(seed)), d = solid(kind, dims), all = texts(d);
        for (const n of labels) assert.ok(shows(all, n), `${kind} ${JSON.stringify(dims)} has no label ${n} cm: ${all}`);
        assert.deepEqual(diagramLabelFindings(d), [], `${kind} ${JSON.stringify(dims)}`);
    }
});

test('the end of each solid is drawn to scale', () => {
    for (const [kind, make] of Object.entries(KINDS)) for (let seed = 1; seed <= 30; seed++) {
        const [dims, , [w, h]] = make(mulberry32(seed)), [W, H] = size(face(solid(kind, dims)));
        assert.ok(Math.abs(W / H - w / h) < 0.02 * w / h, `${kind} ${JSON.stringify(dims)}: ${W} by ${H}`);
    }
});

test('the measurement to find is marked with "?" and its value is not given away', () => {
    const cases = [
        [solid('trapezium-prism', { a: 7, b: 11, ht: 13, L: 29 }, 'ht'), 'h = ?', 13], [solid('half-cylinder', { r: 9, L: 31 }, 'L'), 'L = ?', 31],
        [solid('end-area', { A: 52, L: 15, n: 6 }, 'L'), 'L = ?', 15], [solid('bored', { l: 10, w: 8, h: 6, hole: { r: '?' } }, 'hole'), 'hole: r = ?', null],
        [solid('tank', { l: 80, w: 40, h: 50, depth: '?', water: '96 L' }, 'depth'), 'depth = ?', null],
    ];
    for (const [d, mark, hidden] of cases) {
        const all = texts(d);
        assert.ok(all.includes(mark), `${d.kind}: ${all}`);
        if (hidden) assert.ok(!shows(all, hidden), `${d.kind} shows ${hidden}`);
    }
});

test('a box with a hole shows the hole, with the edges that are out of sight dashed', () => {
    const paths = (d) => buildPrims(d).items.filter(it => it.t === 'path');
    const dashed = (d) => paths(d).filter(it => it.dash).length, l = { l: 12, w: 9, h: 7 };
    const box = dashed(solid('bored', { ...l, hole: { l: 1, w: 1 } })), wide = dashed(solid('bored', { ...l, hole: { l: 6, w: 5 } }));
    assert.ok(box >= 7, `${box} dashed edges: three of the box and at least four of the hole`);
    assert.ok(wide >= 7, `${wide} dashed edges`);
    assert.equal(paths(solid('pipe', { R: 5, r: 3, L: 20 })).filter(it => it.dash && it.pts.length > 3).length, 0, 'a pipe is drawn without its hidden rim');
});

test('a cylinder can show its diameter, the area of its base, an open top or a height in metres', () => {
    assert.ok(texts(solid('cylinder', { d: 8, h: 11 })).includes('d = 8 cm'));
    assert.ok(texts(solid('cylinder', { A: 22, h: 9 })).includes('A = 22 cm²'));
    assert.ok(texts(solid('cylinder', { A: 22, h: 9 })).includes('V = A × h'), 'the hint suits the base area');
    assert.ok(texts(solid('cylinder', { d: 60, h: '1.2 m' }, 'litres')).includes('h = 1.2 m'));
    const open = texts(solid('cylinder', { r: 6, h: 10 }, 'SA', { open: true }));
    assert.ok(open.includes('open top') && open.includes('SA = πr² + 2πrh'), String(open));
    assert.ok(texts(solid('cone', { d: 8, h: 9 })).includes('d = 8 cm'));
    assert.ok(texts(solid('sphere', { d: 14 })).includes('d = 14 cm'));
});
