// =============================================================
// test/hsc-diagrams.test.mjs — the diagrams added from past HSC papers: figures and solids drawn from
// their measurements, joined round solids, Pareto charts, launch angles, curves in space, spreadsheets
// and unfinished networks. Each one is read back from what it draws.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramProblems } from '../renderers/diagramCheck.js';
import { isRoomy, shadedArea, outlineOf } from '../renderers/diagramGeometry.js';
import { insidePoly } from '../renderers/diagramPlane.js';
import { HSC_SAMPLES } from '../tools/diagram-samples-hsc.mjs';
import {
    angleAt, areaOfFace, between, cuboid, degMin, depthOf, distance, footOf, heightOfParts, lyingPrism, meetOf,
    onBearing, polar, prism, pyramid, radiusOfPart, heightOfPart, regularPolygon, triangleFrom, turned, volumeOfFaces, volumeOfParts,
} from '../core/figures.js';

const near = (a, b, tol = 1e-6, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg ?? ''} ${a} is not ${b}`);
const sample = (name) => { const s = HSC_SAMPLES.find(([n]) => n === name); assert.ok(s, `no sample called ${name}`); return s[1]; };
const texts = (p) => p.items.filter(it => it.t === 'text').map(it => it.s);
const lines = (p) => p.items.filter(it => it.t === 'path' && it.pts.length === 2);
const toLine = ([x, y], [a, b], [c, d]) => { const L2 = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L2)); return Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t); };

test('a triangle comes back with the measurements it was made from', () => {
    const measure = ({ A, B, C }) => ({ a: distance(B, C), b: distance(A, C), c: distance(A, B), A: angleAt(A, B, C), B: angleAt(B, A, C), C: angleAt(C, A, B) });
    const cases = [{ a: 7, b: 8, c: 9 }, { b: 9, c: 12, A: 48 }, { a: 5, c: 11, B: 130 }, { A: 40, B: 75, c: 10 }, { A: 40, C: 25, b: 6 }, { a: 8, b: 10, A: 50 }, { a: 8, b: 10, A: 50, obtuse: true }, { a: 12, b: 5, A: 90 }, { b: 6, c: 9, C: 70 }];
    for (const { obtuse, ...given } of cases) {
        const m = measure(triangleFrom({ ...given, obtuse }));
        for (const [k, v] of Object.entries(given)) near(m[k], v, 1e-9, `${JSON.stringify(given)} ${k}:`);
        if (given.A === 50) assert.equal(m.B > 90, !!obtuse);
    }
    for (const none of [{ a: 1, b: 2, c: 5 }, { a: 2, b: 10, A: 50 }, { A: 100, B: 90, c: 4 }, { A: 60, B: 60, C: 60 }]) assert.equal(triangleFrom(none), null, JSON.stringify(none));
});

test('points, polygons and angles are placed as asked', () => {
    near(distance(...Object.values(regularPolygon(8, 5)).slice(1, 3)), 2 * 5 * Math.sin(Math.PI / 8));
    const [x, y] = onBearing([0, 0], 10, 150); near(x, 5); near(y, -8.660254037844387);
    const f = footOf([3, 4], [0, 0], [10, 0]); near(f[0], 3); near(f[1], 0);
    assert.deepEqual(meetOf([0, 0], [2, 2], [0, 2], [2, 0]).map(v => Math.round(v * 1e9) / 1e9), [1, 1]);
    assert.equal(meetOf([0, 0], [1, 1], [0, 1], [1, 2]), null);
    near(angleAt([0, 0], [1, 0], turned({ P: [1, 0] }, 37).P), 37);
    assert.equal(degMin(36.86989764584402), "36°52'"); assert.equal(degMin(59.9999), "60°00'"); assert.equal(degMin(7.05), "7°03'");
});

test('volumes agree with the solid cut into thin slices, and a depth gives back its volume', () => {
    near(volumeOfFaces(cuboid(12, 5, 6)), 360); near(volumeOfFaces(pyramid([[0, 0], [10, 0], [10, 10], [0, 10]], 12)), 400);
    near(volumeOfFaces(lyingPrism([[0, 0], [3, 0], [1.5, 2]], 4.2)), 12.6); near(areaOfFace([[0, 0, 5], [4, 0, 5], [4, 3, 5]]), 6);
    const all = [{ kind: 'hemisphere', r: 3, down: true }, { kind: 'cylinder', d: 6, h: 4 }, { kind: 'frustum', r: 3, top: 1, h: 5 }, { kind: 'cone', r: 1, h: 2 }], up = [{ kind: 'cone', r: 4, h: 9, down: true }, { kind: 'hemisphere', r: 4 }];
    for (const parts of [all, up]) {
        const n = 4000; let sum = 0;
        for (const p of parts) { const h = heightOfPart(p); for (let i = 0; i < n; i++) sum += Math.PI * radiusOfPart(p, (i + 0.5) * h / n) ** 2 * h / n; }
        near(volumeOfParts(parts), sum, 1e-5);
        for (const t of [0.2, 0.5, 0.9]) near(depthOf(parts, volumeOfParts(parts, t * heightOfParts(parts))), t * heightOfParts(parts), 1e-9);
    }
});

test('every sample draws true, and none has a label that disagrees with it', () => {
    for (const [name, d] of HSC_SAMPLES) assert.deepEqual(diagramProblems(d), [], name);
});

test('a wrong label, angle, arc or point is caught', () => {
    const T = triangleFrom({ b: 9, c: 12, A: 48 }), g = (o) => ({ type: 'geometry', pts: T, segs: ['AB', 'BC', 'CA'], ...o }), box = cuboid(8, 4, 3), s = (o) => ({ type: 'solid-figure', ...box, ...o });
    const wrong = [
        g({ segs: [{ of: 'AB', label: '13 cm' }] }), g({ segs: [{ of: 'BC', label: '9.2 cm' }] }), g({ angles: [{ at: 'A', from: 'B', to: 'C', label: '50°' }] }), g({ angles: [{ at: 'A', from: 'B', to: 'C', label: "48°10'" }] }),
        g({ angles: [{ at: 'A', from: 'B', to: 'C', right: true }] }), g({ segs: ['AD'] }), g({ arcs: [{ of: ['A', 'B', 'C'] }] }), g({ segs: [{ of: 'AB', ticks: 1 }, { of: 'AC', ticks: 1 }] }),
        g({ segs: [{ of: 'AB', arrows: 1 }, { of: 'AC', arrows: 1 }] }), g({ pts: { ...T, D: T.A } }), s({ segs: [{ of: 'AG', label: '10 cm' }] }), s({ angles: [{ at: 'A', from: 'B', to: 'G', right: true }] }), s({ faces: [['A', 'B', 'C', 'H'], ...box.faces] }),
        s({ view: { turn: -90, tilt: 0 } }), { type: 'round-solid', parts: [{ kind: 'cone', r: 3, h: 4 }, { kind: 'cylinder', r: 3, h: 4 }] }, { type: 'round-solid', parts: [{ kind: 'cylinder', r: 3, h: 4 }], water: { depth: 5 } },
        { type: 'round-solid', parts: [{ kind: 'cylinder', r: 3, h: 4, show: { h: '5 cm' } }] }, { type: 'pareto', step: 20, bars: [{ x: 'a', freq: 30 }, { x: 'b', freq: 20 }] }, { ...sample('Pareto chart'), read: 20 },
        { ...sample('launch speed and angle'), launch: [{ speed: '20 m/s' }] }, { ...sample('launch speed and angle'), launch: [{ angle: '45°' }] }, { ...sample('helix'), size: [2, 4, 6], low: [2, 2, 0] },
        { type: 'scatter', pts: [] }, { ...sample('network to finish from a table'), omit: [20] }, { type: 'table', head: ['a'], rows: [[1, 2]] },
    ];
    for (const d of wrong) assert.notDeepEqual(diagramProblems(d), [], JSON.stringify(d).slice(0, 200));
    assert.deepEqual(diagramProblems(g({ nts: true, segs: [{ of: 'AB', label: '20 m' }], angles: [{ at: 'A', from: 'B', to: 'C', label: '50°' }] })), [], 'a figure that says it is not to scale may differ');
});

test('a figure is drawn to scale: its lines keep their lengths and its angles their size', () => {
    const d = sample('two legs with bearings'), p = buildPrims(d), drawn = lines(p).filter(l => l.sw >= 1.3).map(l => Math.hypot(l.pts[1][0] - l.pts[0][0], l.pts[1][1] - l.pts[0][1])), real = [12, 9, distance(d.pts.P, d.pts.R)];
    for (const [i, L] of real.entries()) near(drawn[i] / drawn[0], L / 12, 1e-6);
    assert.ok(['58°', '142°', '12 km', '9 km', 'N'].every(s => texts(p).includes(s)), texts(p).join());
    assert.ok(texts(buildPrims(sample('bearing past 180°'))).includes('235°'), 'a bearing can pass 180°');
    assert.ok(texts(buildPrims(sample('two triangles that share a height'))).includes("51°32'"), 'degrees and minutes');
});

test('the shading covers the region it names, and can be measured', () => {
    const rad = (v) => v * Math.PI / 180, seg = (r, deg) => r * r / 2 * (rad(deg) - Math.sin(rad(deg)));
    near(shadedArea(sample('wiper blade: part of a sector')), 110 / 360 * Math.PI * (24 ** 2 - 9 ** 2), 0.004);
    near(shadedArea(sample('water in a pipe: a segment')), seg(25, 2 * 53.13010235), 0.004);
    near(shadedArea(sample('semicircle with a triangle cut out')), Math.PI * 6.5 ** 2 / 2 - 10.8 * 7.2 / 2, 0.01);
    near(shadedArea(sample('two circles that overlap')), 2 * seg(6, 120), 0.004);
    for (const name of ['wiper blade: part of a sector', 'two circles that overlap']) {
        const d = sample(name), p = buildPrims(d), hatching = p.items.filter(it => it.hatch); assert.ok(hatching.length > 8, name);
        const big = p.items.find(it => (it.t === 'poly' || it.t === 'circle') && it.sw === 1.8), box = big.t === 'circle' ? { x: big.cx - big.r, y: big.cy } : null;
        assert.ok(hatching.every(h => h.pts.every(([x, y]) => (box ? x >= box.x : insidePoly(big.pts, x, y) || big.pts.some((q, i) => toLine([x, y], q, big.pts[(i + 1) % big.pts.length]) < 0.5)))), `${name}: hatching outside the outline`);
    }
    assert.ok(outlineOf(sample('wall with an arc on top'), ['A', 'B', 'C', ['O', 'C', 'D']]).every(([, y]) => y >= 0));
});

test('a solid dashes exactly the edges behind it', () => {
    const dashed = (d) => lines(buildPrims({ type: 'solid-figure', names: Object.fromEntries(Object.keys(d.pts).map(n => [n, null])), ...d })).filter(l => l.dash).length;
    assert.equal(dashed(cuboid(12, 5, 6)), 3); assert.equal(dashed(cuboid(4, 9, 3)), 3);
    assert.equal(dashed(lyingPrism([[0, 0], [3, 0], [1.5, 2]], 4.2)), 3);
    assert.equal(dashed(prism(Array.from({ length: 6 }, (_, i) => polar([0, 0], 4, 60 * i)), 5)), 5, 'a hexagonal prism hides two uprights and three edges of its base');
    const cube = cuboid(5, 5, 5), inside = { type: 'solid-figure', ...cube, segs: ['AG', 'BG'] }, plain = lines(buildPrims({ type: 'solid-figure', ...cube })).filter(l => l.dash).length;
    assert.equal(lines(buildPrims(inside)).filter(l => l.dash).length, plain + 1, 'the diagonal through the middle is dashed and the one on the front is not');
});

test('a length is written beside its own line, nearer than to any other', () => {
    for (const name of ['pyramid with its height', 'box and its long diagonal', 'tent: a triangular prism', 'triangle from two sides and an angle', 'water in a pipe: a segment']) {
        const d = sample(name), p = buildPrims(d), named = new Map(p.items.filter(it => it.t === 'text' && it.bold).map(it => [it.s, [it.x, it.y - 4]]));
        for (const s of d.segs.filter(q => q.label === 'len')) {
            const [a, b] = [...s.of], L = distance(d.pts[a], d.pts[b]), label = p.items.find(it => it.t === 'text' && it.s === `${Math.round(L * 10) / 10} ${d.unit}`);
            assert.ok(label, `${name}: ${s.of}`);
            // the drawn line this label belongs to runs between the two names
            const at = [label.x, label.y - 3], ls = p.items.filter(it => it.t === 'path' && it.pts.length === 2 && Math.hypot(it.pts[1][0] - it.pts[0][0], it.pts[1][1] - it.pts[0][1]) > 14 && !it.hatch).map(it => it.pts).concat(p.items.filter(it => it.t === 'poly' && it.stroke !== 'none').flatMap(it => it.pts.map((q, i) => [q, it.pts[(i + 1) % it.pts.length]])));
            const best = ls.sort((u, v) => toLine(at, ...u) - toLine(at, ...v))[0], [A, B] = [named.get(a), named.get(b)], close = (q) => Math.min(toLine(q, ...best));
            assert.ok(close(A) < 24 && close(B) < 24, `${name}: ${label.s} is beside another line, not ${s.of}`);
        }
    }
});

test('the parts of a round solid keep their proportions, and the water stands at its depth', () => {
    const d = sample('container made of two cylinders'), p = buildPrims(d), up = lines(p).filter(l => l.sw === 1.8 && Math.abs(l.pts[0][0] - l.pts[1][0]) < 0.01).map(l => [l.pts[0][0], Math.abs(l.pts[0][1] - l.pts[1][1])]);
    assert.equal(up.length, 4); near(up[0][1] / up[2][1], 6 / 10); near((up[1][0] - up[0][0]) / (up[3][0] - up[2][0]), 9 / 4);
    assert.deepEqual(texts(p).sort(), ['10 cm', '4 cm', '6 cm', '9 cm']);
    assert.deepEqual(texts(buildPrims(sample('silo: a cylinder and a hemisphere'))), ['8 m', '5 m'], 'a shared diameter is printed once');
    const cone = buildPrims(sample('cone filling with water')), wet = cone.items.find(it => it.t === 'poly' && it.fill === 'gtint'), sides = lines(cone).filter(l => l.sw === 1.8), tip = Math.max(...sides.flatMap(l => l.pts.map(q => q[1]))), top = Math.min(...sides.flatMap(l => l.pts.map(q => q[1])));
    near((tip - wet.pts[1][1]) / (tip - top), 9 / 15, 1e-3);
});

test('a Pareto chart sorts its columns and lines both scales up', () => {
    const d = sample('Pareto chart'), p = buildPrims({ ...d, bars: [...d.bars].reverse() }), cols = p.items.filter(it => it.t === 'poly').map(it => it.pts[2][1] - it.pts[0][1]), line_ = p.items.find(it => it.t === 'path' && it.stroke === 'm').pts;
    [48, 30, 18, 12, 7, 5].forEach((f, i) => near(cols[i] / cols[0], f / 48));
    const base = p.items.find(it => it.t === 'poly').pts[2][1], per = cols[0] / 48;
    [48, 78, 96, 108, 115, 120].forEach((c, i) => near(base - line_[i][1], c * per, 1e-6));
    const y = (s) => p.items.find(it => it.t === 'text' && it.s === s).y; near(y('100%'), y('120')); near(y('0%'), y('0'));
    const blank = buildPrims(sample('Pareto chart to complete')); assert.equal(blank.items.filter(it => it.t === 'poly').length, 3); assert.ok(!blank.items.some(it => it.stroke === 'm'));
});

test('a projectile leaves along its path at the angle printed', () => {
    const d = { ...sample('thrown from a cliff'), launch: [{ speed: 'V', angle: 'deg' }] }, p = buildPrims(d), v = p.items.find(it => it.t === 'path' && it.stroke === 'm').pts, deg = Math.atan2(v[0][1] - v[1][1], v[1][0] - v[0][0]) * 180 / Math.PI;
    near(deg, Math.atan2(10, 18) * 180 / Math.PI, 1e-6); assert.ok(texts(p).includes('29.1°'));
});

test('a curve on a sphere stays inside its outline and is dashed behind it', () => {
    const p = buildPrims(sample('spiral on a sphere')), ball = p.items.find(it => it.t === 'circle' && it.sw === 1.8), runs = p.items.filter(it => it.t === 'path' && it.pts.length > 3 && (it.sw === 2 || it.sw === 1.4));
    assert.ok(runs.some(r => r.dash) && runs.some(r => !r.dash));
    assert.ok(runs.every(r => r.pts.every(([x, y]) => Math.hypot(x - ball.cx, y - ball.cy) <= ball.r + 0.2)));
});

test('spreadsheets have lettered columns and numbered rows, and long headings wrap', () => {
    const p = buildPrims(sample('spreadsheet with cells to find')); for (const s of ['A', 'B', 'C', '1', '5', 'Weekly', '21320']) assert.ok(texts(p).includes(s), s);
    const wide = buildPrims(sample('loan repayment table')); assert.ok(wide.w <= 340, `${wide.w} wide`); assert.ok(texts(wide).includes('Repayment') && !texts(wide).includes('Amount owing at start'));
});

test('a bearings figure of any size fits its page, and isRoomy() turns down a cramped one', () => {
    const legs = (a, b, c, e) => { const Q = onBearing([0, 0], a, b); return { type: 'geometry', unit: 'km', pts: { P: [0, 0], Q, R: onBearing(Q, c, e) }, segs: [{ of: 'PQ', label: 'len' }, { of: 'QR', label: 'len' }, 'PR'], north: ['P', 'Q'], angles: [{ at: 'P', from: 'N', to: 'Q', turn: -1 }] }; };
    let roomy = 0;
    for (let a = 5; a < 360; a += 25) for (let b = 10; b < 360; b += 25) {
        if (Math.abs(((a - b) % 360 + 360) % 360 - 180) < 5) continue;
        const d = legs(12, a, 9, b), p = buildPrims(d);
        assert.ok(p.w <= 340 && p.h <= 200, `${a}° then ${b}°: ${Math.round(p.w)} × ${Math.round(p.h)}`);
        if (isRoomy(d)) roomy++;
    }
    assert.ok(roomy > 60, `${roomy} of the bearings are roomy`);
    assert.ok(isRoomy(legs(12, 60, 9, 150)) && !isRoomy(legs(12, 5, 9, 150)) && !isRoomy(legs(12, 60, 1, 150)) && !isRoomy(legs(12, 170, 9, 185)));
});
test('an unfinished network leaves out what a student adds', () => {
    const d = sample('network to finish from a table'), p = buildPrims(d), full = buildPrims({ ...d, omit: [], blank: [] }), bare = buildPrims({ ...d, omit: true });
    assert.equal(lines(full).length - lines(p).length, 2); assert.equal(lines(bare).length, 0);
    assert.deepEqual(texts(full).filter(s => !texts(p).includes(s)).sort(), ['14', '8', '9']);
    assert.ok(Math.abs(p.w - full.w) < 4 && Math.abs(p.h - full.h) < 4, 'the finished network is the size of the unfinished one');
});

test('two groups on a scatter plot are told apart without colour', () => {
    const p = buildPrims(sample('scatter plot of two groups')), dots = p.items.filter(it => it.t === 'circle');
    assert.equal(dots.filter(c => c.fill === 'm').length, 6); assert.equal(dots.filter(c => c.fill === 'white').length, 6); assert.ok(texts(p).includes('Rowers') && texts(p).includes('Runners'));
    assert.equal(between([0, 0], [4, 2])[0], 2);
});
