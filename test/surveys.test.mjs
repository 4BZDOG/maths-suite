// =============================================================
// test/surveys.test.mjs — surveys, places on the Earth, towers, forces and solids: the arithmetic,
// and the drawings read back.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cornersOf, trianglesOf, radialArea, radialPerimeter, offsetArea, greatCircle, latText, lonText, observersOf, baseline } from '../core/surveys.js';
import { trapezoidal, volumeAboutX, valueAt } from '../core/functions.js';
import { globePoint } from '../renderers/diagramSurvey.js';
import { forceWay } from '../renderers/diagramMechanics.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { diagramProblems } from '../renderers/diagramCheck.js';
import { SENIOR_SAMPLES } from '../tools/diagram-samples-senior.mjs';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} is not ${b}`);
const sample = (name) => SENIOR_SAMPLES.find(([n]) => n === name)[1];
const label = (P, s) => P.items.find(it => it.t === 'text' && it.s === s);

test('a radial survey: area and perimeter agree with the corners', () => {
    const d = sample('radial survey with bearings'), C = cornersOf(d);
    const shoelace = Math.abs(C.reduce((s, [x, y], i) => { const [p, q] = C[(i + 1) % C.length]; return s + x * q - p * y; }, 0)) / 2;
    close(radialArea(d), shoelace, 1e-9);
    close(radialPerimeter(d), C.reduce((s, p, i) => s + Math.hypot(p[0] - C[(i + 1) % C.length][0], p[1] - C[(i + 1) % C.length][1]), 0), 1e-9);
    assert.deepEqual(trianglesOf(d).map(t => [t.names, t.angle]), [['AB', 85], ['BC', 95], ['CD', 95], ['DA', 85]]);
});

test('a radial survey is drawn to scale, on its bearings', () => {
    const d = sample('radial survey with bearings'), P = buildPrims(d), O = P.items.find(it => it.t === 'circle'), pts = P.items.find(it => it.t === 'poly').pts;
    const k = Math.hypot(pts[0][0] - O.cx, pts[0][1] - O.cy) / d.stations[0].dist;
    d.stations.forEach((s, i) => { const x = pts[i][0] - O.cx, y = O.cy - pts[i][1]; close(Math.hypot(x, y) / k, s.dist, 1e-6); close((Math.atan2(x, y) * 180 / Math.PI + 360) % 360, s.bearing, 1e-6); });
});

test('offsets: evenly spaced ones give the trapezoidal rule', () => {
    close(offsetArea({ at: [0, 1, 2, 3], above: [0, 1, 4, 9] }), trapezoidal({ f: 'square' }, 0, 3, 3));
    close(offsetArea(sample('offsets from a straight line')), 84 + 288 + 135 + 60 + 90);
});

test('the Earth: distances along a meridian and the equator, and which side faces the reader', () => {
    close(greatCircle({ lat: 40, lon: 20 }, { lat: -25, lon: 20 }), 65 / 360 * 2 * Math.PI * 6400, 1e-6);
    close(greatCircle({ lat: 0, lon: -10 }, { lat: 0, lon: 80 }), 6400 * Math.PI / 2, 1e-6);
    assert.deepEqual([latText(-34), latText(0), lonText(151), lonText(-70), lonText(180)], ['34°S', '0°', '151°E', '70°W', '180°']);
    const [x, y, z] = globePoint({ lat: 0, lon: 50 }, 50, 0); close(x, 0); close(y, 0); close(z, 1);
    assert.ok(globePoint({ lat: 0, lon: 60 }, 50, 0)[0] > 0 && globePoint({ lat: 10, lon: 50 }, 50, 0)[1] < 0);
});

test('a tower: the printed distance is the one its angles give', () => {
    const d = sample('tower from two points'), [a, b] = observersOf(d), { length, angle } = baseline(d);
    close(angle, 90); close(length, Math.hypot(a.dist, b.dist)); close(60 / a.dist, Math.tan(38 * Math.PI / 180));
    const P = buildPrims(d), s = label(P, `${Math.round(length * 10) / 10} m`), A = label(P, 'A'), B = label(P, 'B'), F = label(P, 'F');
    // below the line AB, away from F, so it can't be read as the length of FB
    const over = (t) => t.y - (A.y + (B.y - A.y) * (t.x - A.x) / (B.x - A.x));
    assert.ok(over(s) > 0 && over(F) < 0);
});

test('forces point the way they are named', () => {
    const near = (p, q) => { close(p[0], q[0]); close(p[1], q[1]); };
    near(forceWay('down', 30), [0, 1]); near(forceWay('normal', 30), [-0.5, -Math.sqrt(3) / 2]); near(forceWay('up-slope', 30), [Math.sqrt(3) / 2, -0.5]); near(forceWay(90), [0, -1]);
    const P = buildPrims(sample('block on an inclined plane')), slope = P.items.find(it => it.t === 'poly').pts;
    close(Math.atan2(slope[1][1] - slope[2][1], slope[2][0] - slope[0][0]) * 180 / Math.PI, 30, 1e-9);
});

test('a solid of revolution has the circles its curve sweeps out', () => {
    const d = sample('solid about the x-axis'), P = buildPrims(d), num = (s) => P.items.find(it => it.t === 'text' && it.s === s && it.anchor === 'middle').x, k = num('5') - num('4');
    close(volumeAboutX(d.of, 1, 4), Math.PI * 2.25 * 7.5, 1e-9);
    const end = P.items.filter(it => it.t === 'path' && it.sw === 1.5 && Math.abs((it.pts[0][0] + it.pts[28][0]) / 2 - num('4')) < 0.01);
    assert.equal(end.length, 2);
    const tall = Math.abs(end[0].pts[0][1] - end[0].pts[28][1]), grid = P.items.filter(it => it.stroke === 'f').flatMap(it => it.pts.map(p => p[1]));
    close(tall / (Math.max(...grid) - Math.min(...grid)) * 8, 2 * valueAt(d.of, 4), 1e-6);
    assert.ok(k > 0);
});

test('a survey, globe, tower, force diagram or solid that contradicts itself is reported', () => {
    const says = (d, re) => assert.match(diagramProblems(d).join('; '), re);
    says({ type: 'radial-survey', stations: [{ name: 'A', bearing: 0, dist: 1 }, { name: 'B', bearing: 200, dist: 1 }, { name: 'C', bearing: 90, dist: 1 }] }, /once round/);
    says({ type: 'offset-survey', at: [0, 10], above: [1, 2, 3] }, /place along the line/);
    says({ type: 'floor-plan', rooms: [{ name: 'P', x: 0, y: 0, w: 3, h: 3 }, { name: 'Q', x: 2, y: 0, w: 3, h: 3 }], doors: [{ x: 1, y: 1, w: 1 }] }, /overlap.*not in a wall/);
    says({ type: 'globe', face: 0, places: [{ name: 'Sydney', lat: -34, lon: 151 }] }, /far side/);
    says({ type: 'tower-3d', h: 10, from: [{ name: 'A', bearing: 0, elevation: 30 }, { name: 'B', bearing: 90, elevation: 40 }], show: { elevation: ['35°', '40°'] } }, /labelled 35°/);
    says({ type: 'forces', scene: 'incline', angle: 30, angleLabel: '40°', forces: [] }, /labelled 40°/);
    says({ type: 'revolution', of: { f: 'poly', c: [1] }, inner: { f: 'poly', c: [2] }, on: [0, 1], x: [0, 2], y: [-3, 3] }, /outside the hole/);
});
