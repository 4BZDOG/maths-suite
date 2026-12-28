// =============================================================
// test/functions.test.mjs — core/functions.js against known results.
//
// Graphs and answer keys both read these functions, so each rule is checked against a value worked
// out another way: by hand, by a difference quotient or from a standard integral.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valueAt, slopeAt, bendAt, zeroesOf, stationaryOf, inflectionsOf, crossingsOf, asymptotesOf, integralOf, areaBetween, trapezoidal, volumeAboutX, BASIC_NAMES } from '../core/functions.js';

const near = (got, want, tol = 1e-6, msg = '') => assert.ok(Math.abs(got - want) <= tol, `${msg} got ${got}, want ${want}`);
const PI = Math.PI;

test('each function has the value and gradient its formula gives', () => {
    const at = { exp: Math.exp, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs, recip: (x) => 1 / x, square: (x) => x * x, cube: (x) => x ** 3,
        sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: (x) => 1 / Math.cos(x), cosec: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x), asin: Math.asin, acos: Math.acos, atan: Math.atan };
    assert.deepEqual(Object.keys(at).sort(), [...BASIC_NAMES].sort());
    for (const [f, g] of Object.entries(at)) {
        const s = { f, a: -2, b: 0.5, h: -0.3, k: 4 }, y = (x) => -2 * g(0.5 * (x + 0.3)) + 4, x = 0.8, e = 1e-4;
        near(valueAt(s, x), y(x), 1e-12, f);
        near(slopeAt(s, x), (y(x + e) - y(x - e)) / (2 * e), 1e-5, `${f}′`);
        near(bendAt(s, x), (y(x + e) - 2 * y(x) + y(x - e)) / e ** 2, 1e-4, `${f}″`);
    }
    near(valueAt({ f: 'exp', base: 2 }, 5), 32, 1e-9); near(valueAt({ f: 'log', base: 2 }, 32), 5, 1e-12);
    assert.ok(Number.isNaN(valueAt({ f: 'ln' }, -1)) && Number.isNaN(valueAt({ f: 'recip' }, 0)) && Number.isNaN(valueAt({ f: 'asin' }, 1.2)));
});

test('functions made from others follow the product, quotient and chain rules', () => {
    const x2 = { f: 'poly', c: [0, 0, 1] }, sin = { f: 'sin' };
    near(slopeAt({ f: 'prod', p: [x2, sin] }, 1.1), 2.2 * Math.sin(1.1) + 1.21 * Math.cos(1.1), 1e-12);
    near(slopeAt({ f: 'quot', p: [sin, x2] }, 1.1), (1.21 * Math.cos(1.1) - 2.2 * Math.sin(1.1)) / 1.21 ** 2, 1e-12);
    near(slopeAt({ f: 'of', p: [sin, x2] }, 1.1), 2.2 * Math.cos(1.21), 1e-12);
    near(bendAt({ f: 'of', p: [sin, x2] }, 1.1), 2 * Math.cos(1.21) - 4 * 1.21 * Math.sin(1.21), 1e-12);
    near(valueAt({ f: 'slope-of', p: { f: 'poly', c: [7, 1, 0, 2] } }, 3), 55, 1e-12);
    near(slopeAt({ f: 'slope-of', p: { f: 'cube' } }, 3), 18, 1e-12);
    near(valueAt({ f: 'even-of', p: { f: 'poly', c: [1, 1] } }, -4), 5, 1e-12); near(slopeAt({ f: 'even-of', p: { f: 'poly', c: [1, 1] } }, -4), -1, 1e-12);
    near(valueAt({ f: 'semicircle', r: 5, h: 1 }, 4), 4, 1e-12); near(slopeAt({ f: 'semicircle', r: 5 }, 3), -0.75, 1e-12);
    const p = { f: 'pieces', p: [{ to: 0, is: { f: 'poly', c: [2] } }, { from: 0, is: x2 }] };
    assert.deepEqual([-3, 0, 3].map(x => valueAt(p, x)), [2, 0, 9]);
    assert.throws(() => valueAt({ f: 'sine' }, 1), /no function called/);
});

test('zeroes, turning points, inflections and crossings', () => {
    const cubic = { f: 'zeros', z: [[-2], [1, 2]] };                              // (x + 2)(x − 1)² = x³ − 3x + 2
    assert.deepEqual(zeroesOf(cubic, -5, 5), [-2, 1]);                            // the touch at 1 counts
    assert.deepEqual(stationaryOf(cubic, -5, 5), [{ x: -1, y: 4, kind: 'max' }, { x: 1, y: 0, kind: 'min' }]);
    assert.deepEqual(inflectionsOf(cubic, -5, 5), [{ x: 0, y: 2 }]);
    assert.deepEqual(stationaryOf({ f: 'cube' }, -2, 2), [{ x: 0, y: 0, kind: 'inflection' }]);
    assert.deepEqual(inflectionsOf({ f: 'poly', c: [0, 0, 0, 0, 1] }, -2, 2), []);   // x⁴ doesn't change concavity at 0
    assert.deepEqual(crossingsOf({ f: 'square' }, { f: 'poly', c: [2, 1] }, -5, 5), [{ x: -1, y: 1 }, { x: 2, y: 4 }]);
    assert.deepEqual(zeroesOf({ f: 'recip' }, -3, 3), []);                        // no zero where it jumps through an asymptote
    assert.deepEqual(zeroesOf({ f: 'tan' }, -4, 4).map(x => Math.round(x / PI * 1e6) / 1e6), [-1, 0, 1]);
    assert.deepEqual(zeroesOf({ f: 'exp' }, -9, 9), []);
});

test('asymptotes', () => {
    assert.deepEqual(asymptotesOf({ f: 'recip', h: 2, k: -1 }, -5, 5), { x: [2], y: [-1] });
    assert.deepEqual(asymptotesOf({ f: 'exp', k: 3 }, -5, 5), { x: [], y: [3] });
    assert.deepEqual(asymptotesOf({ f: 'ln', h: -1 }, -5, 5), { x: [-1], y: [] });
    asymptotesOf({ f: 'tan' }, -5, 5).x.forEach((x, i) => near(x, [-1.5, -0.5, 0.5, 1.5][i] * PI, 1e-6));
    assert.deepEqual(asymptotesOf({ f: 'recip-of', p: { f: 'poly', c: [-4, 0, 1] } }, -5, 5), { x: [-2, 2], y: [0] });
    assert.deepEqual(asymptotesOf({ f: 'quot', p: [{ f: 'poly', c: [1, 2] }, { f: 'poly', c: [-3, 1] }] }, -5, 5), { x: [3], y: [2] });
    assert.deepEqual(asymptotesOf({ f: 'sin' }, -5, 5), { x: [], y: [] });
});

test('integrals, areas, the trapezoidal rule and volumes', () => {
    near(integralOf({ f: 'poly', c: [1, 0, 3] }, 0, 2), 10, 1e-12);
    near(integralOf({ f: 'sin' }, 0, PI), 2, 1e-9); near(integralOf({ f: 'recip' }, 1, Math.E), 1, 1e-9);
    near(integralOf({ f: 'semicircle', r: 2 }, -2, 2), 2 * PI, 1e-5);
    near(integralOf({ f: 'normal', mu: 60, sigma: 8 }, 52, 68), 0.6826895, 1e-6);
    near(areaBetween({ f: 'sin' }, null, 0, 2 * PI), 4, 1e-8);
    near(areaBetween({ f: 'square' }, { f: 'poly', c: [2, 1] }, -1, 2), 4.5, 1e-9);
    near(trapezoidal({ f: 'square' }, 0, 4, 2), 24, 1e-12);
    near(volumeAboutX({ f: 'sqrt' }, 0, 4), 8 * PI, 1e-7);
});

test('a function survives being saved as JSON', () => {
    const s = { f: 'quot', p: [{ f: 'zeros', a: 2, z: [[1, 2]] }, { f: 'exp', b: -1 }] };
    assert.equal(valueAt(JSON.parse(JSON.stringify(s)), 1.7), valueAt(s, 1.7));
});
