// =============================================================
// test/diagram-shapes.test.mjs — a figure is drawn to the numbers it carries.
//
// Triangles, quadrilaterals and sketches used to be fixed drawings: a 125° angle was drawn acute, a
// 69° angle of elevation at 33°. Each now takes its shape from its labels, and says "Not to scale"
// when an angle had to be widened to hold its label. Angle labels sit inside the angle they name.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrims } from '../renderers/diagramPrims.js';
import { renderDiagramSVG } from '../renderers/diagramSVG.js';
import { drawPrimDiagramPDF } from '../pdf/pdfPrims.js';
import { diagramLabelFindings } from './regression/checks.mjs';
import { SAMPLES } from '../tools/diagram-samples.mjs';
import { genStage5 } from './_helpers.mjs';

const DEG = 180 / Math.PI;
const angleAt = (V, P, Q) => {
    const a = Math.atan2(P[1] - V[1], P[0] - V[0]) - Math.atan2(Q[1] - V[1], Q[0] - V[0]);
    const d = Math.abs(a * DEG) % 360;
    return d > 180 ? 360 - d : d;
};
const outline = (p) => p.items.find(it => it.t === 'poly').pts;
const corners = (pts) => pts.map((V, i) => angleAt(V, pts[(i + 1) % pts.length], pts[(i + pts.length - 1) % pts.length]));
const labels = (p) => p.items.filter(it => it.t === 'text');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: drawn ${a.toFixed(1)}, given ${b}`);
const centre = (t) => [t.x, t.y - t.size * 0.275];
// The vertex a letter names is the one nearest to it.
const vertexNamed = (p, n) => {
    const c = centre(labels(p).find(t => t.s === n));
    const pts = outline(p), d = pts.map(v => Math.hypot(v[0] - c[0], v[1] - c[1]));
    return pts.indexOf(pts[d.indexOf(Math.min(...d))]);
};
const byName = (d) => { const p = buildPrims(d), a = corners(outline(p)); return Object.fromEntries(['A', 'B', 'C'].map(n => [n, a[vertexNamed(p, n)]])); };

test('a general triangle is drawn with the angles its question gives', () => {
    let d = byName({ type: 'general-triangle', sides: { a: 10, b: 11 }, angles: { C: 115 }, missing: 'c' });   // two sides and the angle between
    near(d.C, 115, 0.5, 'C (an obtuse angle was drawn acute)');
    d = byName({ type: 'general-triangle', sides: { a: 9 }, angles: { A: 45, B: 65 }, missing: 'b' });          // two angles
    near(d.A, 45, 0.5, 'A'); near(d.B, 65, 0.5, 'B');
    d = byName({ type: 'general-triangle', sides: { a: 9, b: 12, c: 15 }, angles: {} });                         // three sides: right-angled at C
    near(d.C, 90, 0.5, 'C'); near(d.A, 36.87, 0.5, 'A');
    d = byName({ type: 'general-triangle', sides: { a: 8, b: 12 }, angles: { A: 35, B: '?' }, obtuse: 'B' });    // the obtuse solution
    assert.ok(d.B > 115, `B is asked for as obtuse, drawn ${d.B.toFixed(1)}`);
    d = byName({ type: 'general-triangle', sides: { a: 12, b: 9 }, angles: { A: 70, B: '?' } });                 // a side opposite a given angle
    near(d.A, 70, 0.5, 'A'); near(d.B, 44.8, 0.5, 'B');
});

test('a general triangle names its vertices, and each side sits opposite its letter', () => {
    const p = buildPrims({ type: 'general-triangle', sides: { a: 14, b: 11, c: 9 }, angles: {} }), pts = outline(p);
    for (const n of ['A', 'B', 'C']) {
        const v = vertexNamed(p, n), M = [(pts[(v + 1) % 3][0] + pts[(v + 2) % 3][0]) / 2, (pts[(v + 1) % 3][1] + pts[(v + 2) % 3][1]) / 2];
        const c = centre(labels(p).find(t => t.s.startsWith(`${n.toLowerCase()} =`)));
        const nearestSide = [0, 1, 2].map(i => [(pts[(i + 1) % 3][0] + pts[(i + 2) % 3][0]) / 2, (pts[(i + 1) % 3][1] + pts[(i + 2) % 3][1]) / 2])
            .map(q => Math.hypot(q[0] - c[0], q[1] - c[1]));
        assert.equal(nearestSide.indexOf(Math.min(...nearestSide)), v, `side ${n.toLowerCase()} is not opposite ${n} (${M})`);
    }
});

test('the angle a triangle question asks for is marked "?"', () => {
    for (const op of ['sine-rule', 'cosine-rule', 'area-rule', 'obtuse-angles']) for (const diff of ['Medium', 'Hard']) {
        for (const q of genStage5({ topic: 'Trigonometry', difficulty: diff, count: 12, seed: 5, subOpsFilter: { Trigonometry: [op] } })) {
            if (q.diagram?.type !== 'general-triangle' || !/find (?:both|the (?:\{\{\w+:)?(?:obtuse|two)|\$\\angle|\$C\$)/i.test(q.clue) || /area of the triangle|find its area/i.test(q.clue)) continue;
            assert.ok(q.diagram.missing || Object.values(q.diagram.angles).includes('?'), q.clue);
        }
    }
});

test('triangle-angles and quad-angles are drawn with the angles they label', () => {
    for (const [a1, a2] of [[98, 47], [72, 44], [35, 110], [73, 82], [60, 60]]) {
        const got = corners(outline(buildPrims({ type: 'triangle-angles', a1, a2, a3: 180 - a1 - a2, missing: 'a3' }))).sort((x, y) => x - y);
        const want = [a1, a2, 180 - a1 - a2].sort((x, y) => x - y);
        if (want[0] >= 28) want.forEach((w, i) => near(got[i], w, 0.5, `${a1}, ${a2}`));
        else assert.ok(got[2] > 60);
    }
    for (const angles of [[79, 101, 62, '?'], [58, '?', 45, 147], [84, 85, 84, '?'], ['?', 71, 138, 55]]) {
        const full = angles.map(v => v === '?' ? 360 - angles.filter(x => x !== '?').reduce((t, x) => t + x, 0) : v);
        corners(outline(buildPrims({ type: 'quad-angles', angles }))).forEach((g, i) => near(g, full[i], 0.5, JSON.stringify(angles)));
    }
});

test('a right-angled triangle and a sketch are drawn at their own angle, or say "Not to scale"', () => {
    const cases = [
        [{ type: 'right-triangle-trig', opp: 9, adj: 40, hyp: 41, missing: 'angle' }, Math.atan2(9, 40) * DEG],
        [{ type: 'right-triangle-trig', opp: 18, adj: 14, missing: 'angle' }, Math.atan2(18, 14) * DEG],
        [{ type: 'right-triangle-trig', adj: 24, angle: 52, missing: 'opp' }, 52],
        [{ type: 'right-triangle-trig', hyp: 9, opp: 4, missing: 'angle' }, Math.asin(4 / 9) * DEG],
    ];
    for (const [d, want] of cases) {
        const p = buildPrims(d), sharp = corners(outline(p)), noted = labels(p).some(t => t.s === 'Not to scale');
        const drawn = sharp.filter(v => Math.abs(v - 90) > 0.5).map(v => Math.abs(v - want));
        assert.ok(noted || Math.min(...drawn) <= 1, `${JSON.stringify(d)}: drawn ${sharp.map(v => v.toFixed(0))}, wanted ${want.toFixed(0)}`);
    }
    for (const kind of ['elevation', 'depression', 'ladder', 'ramp']) for (const [height, dist] of [[151, 58], [24, 45], [12, 35], [27, 120]]) {
        const p = buildPrims({ type: 'scene', kind, height, dist, angle: Math.round(Math.atan2(height, dist) * DEG), missing: 'height', unit: 'm' });
        const slopes = p.items.filter(it => it.t === 'path' && it.pts.length === 2 && it.sw > 1.5)
            .map(({ pts: [a, b] }) => Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * DEG).filter(s => s > 2 && s < 88);
        const noted = labels(p).some(t => t.s === 'Not to scale');
        const want = Math.atan2(height, dist) * DEG;
        assert.ok(noted ? slopes.some(s => Math.abs(s - want) < 8) : slopes.some(s => Math.abs(s - want) < 1), `${kind} ${want.toFixed(0)}°: drawn at ${slopes.map(s => s.toFixed(0))}`);
    }
});

test('a rhombus and a kite are drawn to their diagonals', () => {
    for (const type of ['rhombus', 'kite']) for (const [d1, d2] of [[6, 14], [10, 10], [14, 6]]) {
        const pts = outline(buildPrims({ type, d1, d2, missing: 'area' }));
        const span = (k) => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k]));
        near(100 * span(0) / span(1), 100 * d1 / d2, 5, `${type} with diagonals ${d1} and ${d2}: width over height (%)`);
    }
});

test('a drawing for a reverse question shows what is given, never the measurement asked for', () => {
    const cases = [
        [{ type: 'rectangle', l: 13, w: 4, area: 52, missing: 'l' }, 52, 13],
        [{ type: 'rectangle', l: 13, w: 4, perimeter: 34, missing: 'w' }, 34, 4],
        [{ type: 'parallelogram', base: 13, height: 4, area: 52, missing: 'base' }, 52, 13],
        [{ type: 'triangle-area', base: 14, height: 6, area: 42, missing: 'height' }, 42, 6],
        [{ type: 'rhombus', d1: 14, d2: 6, area: 42, missing: 'd2' }, 42, 6],
        [{ type: 'circle', C: '18π', size: 9, missing: 'r' }, 18, 9],
        [{ type: 'circle', A: 78.5, missing: 'r' }, 78.5, 5],
        [{ type: 'circle', d: 14, missing: 'area' }, 14, 7],
    ];
    for (const [d, given, hidden] of cases) {
        const text = labels(buildPrims(d)).map(t => t.s).join(' | '), numbers = (text.match(/\d+(?:\.\d+)?/g) || []).map(Number);
        assert.ok(numbers.includes(given), `${d.type}: ${given} is not on the drawing: ${text}`);
        assert.ok(!numbers.includes(hidden), `${d.type}: the drawing gives away ${hidden}: ${text}`);
        if (d.missing !== 'area') assert.match(text, /\?/, `${d.type}: nothing marks the unknown: ${text}`);
    }
});

test('similar triangles take their shape and size from the lengths given', () => {
    const p = buildPrims({ type: 'similar', small: ['4 cm', '3 cm', '5 cm'], big: ['8 cm', '? cm', ''] });
    const [T1, T2] = p.items.filter(it => it.t === 'poly').map(it => it.pts);
    const len = (T, i) => Math.hypot(T[i][0] - T[(i + 1) % 3][0], T[i][1] - T[(i + 1) % 3][1]);
    near(len(T1, 1) / len(T1, 0), 0.75, 0.01, 'BC : AB'); near(len(T1, 2) / len(T1, 0), 1.25, 0.01, 'CA : AB');
    near(len(T2, 0) / len(T1, 0), 2, 0.01, 'scale factor');
});

test('circle-theorem angle labels sit inside the angle they name', () => {
    let inside = 0, short = 0;
    for (const diff of ['Easy', 'Medium', 'Hard']) for (const op of ['circle-geometry', 'circle-reasons']) for (let seed = 1; seed <= 6; seed++) {
        for (const q of genStage5({ topic: 'Properties of Geometrical Figures', difficulty: diff, count: 12, seed, subOpsFilter: { 'Properties of Geometrical Figures': [op] } })) {
            const d = q.diagram;
            if (d?.type !== 'circle-theorem') continue;
            assert.deepEqual(diagramLabelFindings(d), [], JSON.stringify(d));
            const p = buildPrims(d), dots = p.items.filter(it => it.t === 'circle' && it.fill === 'g');
            const at = (i) => { const c = dots[i < 0 ? 0 : i + 1]; return [c.cx, c.cy]; };
            const names = new Set(['O', ...d.pts.map(x => x.n)]);
            let texts = labels(p).filter(t => !names.has(t.s));
            for (const a of d.angles) {
                if (a.v === undefined) continue;
                const t = texts.find(x => x.s === a.v); assert.ok(t, `${a.v} is not drawn`);
                texts = texts.filter(x => x !== t);
                if (a.v.length > 4) continue;             // a long expression may sit outside the vertex
                short++;
                const V = at(a.at), c = centre(t), full = angleAt(V, at(a.from), at(a.to));
                if (angleAt(V, at(a.from), c) + angleAt(V, c, at(a.to)) <= full + 1) inside++;
            }
        }
    }
    assert.ok(short > 200, `only ${short} labels checked`);
    assert.ok(inside / short > 0.96, `${inside} of ${short} labels are inside their angle`);
});

test('the numbers along a number plane never run into each other', () => {
    for (let a = 1; a <= 12; a += 2) for (let b = 3; b <= 14; b += 2) for (let c = 1; c <= 12; c++) for (let e = 3; e <= 14; e++) {
        const d = { type: 'line-graph', xMin: -a, xMax: b, yMin: -c, yMax: e, lines: [{ m: 1, c: 1 }], points: [] };
        assert.deepEqual(diagramLabelFindings(d).filter(f => f.check === 'label-on-label'), [], JSON.stringify(d));
    }
});

test('no sample diagram has a label on a line or on another label', () => {
    for (const [name, d] of SAMPLES) assert.deepEqual(diagramLabelFindings(d), [], name);
});

test('shading is see-through in the PDF, so hidden edges and the axes under it still print', () => {
    const calls = [];
    const doc = new Proxy({}, { get: (_t, name) => {
        if (name === 'getFont') return () => ({ fontName: 'helvetica', fontStyle: 'normal' });
        if (name === 'getTextWidth') return (t) => String(t).length * 2;
        if (name === 'GState') return class { constructor(o) { this.o = o; } };
        return (...args) => { calls.push([name, args]); };
    } });
    let shaded = 0;
    for (const d of [{ type: 'solid', kind: 'prism', dims: { l: 6, w: 3, h: 4 }, find: 'V' }, { type: 'venn', labels: ['A', 'B'], regions: { a: 1, b: 2, ab: 3, out: 4 } }, { type: 'coord-circle', h: 1, k: 1, r: 3 }]) {
        calls.length = 0;
        drawPrimDiagramPDF(doc, d, 0, 0, 80, 50, 1, 'helvetica');
        let alpha = 1;
        for (const [name, args] of calls) {
            if (name === 'setGState') alpha = args[0].o.opacity;
            if (name === 'text') assert.equal(alpha, 1, `${d.type}: text is printed at full strength`);
            const style = name === 'lines' && d.type === 'solid' ? args[4] : name === 'circle' && args[2] > 2 ? args[3] : null;   // not a dot or an arrowhead
            if (/F/.test(style || '')) { shaded++; assert.ok(alpha < 0.2, `${d.type}: a shape is filled at opacity ${alpha}, hiding what is under it`); }
        }
        assert.equal(alpha, 1, `${d.type}: opacity is put back`);
    }
    assert.ok(shaded > 3);
});

test('a filled arrowhead is filled in the preview too', () => {
    const svg = renderDiagramSVG({ type: 'spinner', sectors: [{ label: 1 }, { label: 2 }] });
    const pointer = [...svg.matchAll(/<polygon [^>]*>/g)].at(-1)[0];
    assert.match(pointer, /fill="currentColor"/);
});

test('a diagram has a text description of its type and labels', () => {
    const svg = renderDiagramSVG({ type: 'right-triangle-trig', opp: 9, adj: 40, missing: 'angle' });
    assert.match(svg, /role="img" aria-label="Diagram: right-angled triangle\. Labels: [^"]*adj = 40/);
    for (const [name, d] of SAMPLES) assert.match(renderDiagramSVG(d), /aria-label="Diagram: [^"<>]+"/, name);
});

test('a sketch is never called a graph or a grid', () => {
    for (const diff of ['Easy', 'Medium', 'Hard']) for (let seed = 1; seed <= 8; seed++) {
        for (const q of genStage5({ topic: 'Trigonometry', difficulty: diff, count: 12, seed, subOpsFilter: { Trigonometry: ['elevation-depression'] } })) {
            assert.doesNotMatch(q.clue, /\b(?:graph|grid)\b/i);
        }
    }
});
