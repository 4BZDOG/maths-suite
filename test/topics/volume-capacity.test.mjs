// =============================================================
// test/topics/volume-capacity.test.mjs — Volume → "Volume / Capacity".
// Every question is worked out again from its own wording, and the water in each drawing
// stands at the level the question describes.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, approxEqual } from '../_helpers.mjs';
import { buildPrims } from '../../renderers/diagramPrims.js';

const collect = (difficulty, seeds = 80) => {
    const out = [];
    for (let s = 1; s <= seeds; s++) out.push(...gen({ topic: 'Volume', difficulty, count: 12, seed: s * 271, subOpsFilter: { Volume: ['capacity'] } }));
    return out;
};
// Every measurement in the clue, as { v, u }: "$80\text{ cm}$" → { v: 80, u: 'cm' }.
const measures = (clue) => [...clue.replace(/\\,/g, '').matchAll(/([\d.]+)(?:\\text\{ (mL|kL|L|cm|m)\}(\^3)?|\$ (mm³))/g)].map(x => ({ v: Number(x[1]), u: x[4] || x[2] + (x[3] ? '3' : '') }));

function expected(clue) {
    const all = measures(clue), of = (u) => all.filter(x => x.u === u).map(x => x.v);
    const [l, w, h, extra] = of('cm'), [litres] = of('L'), [ml] = of('mL');
    // Hard
    if (/per minute/.test(clue)) return l * w * h / 1000 / litres;
    if (/per kilolitre/.test(clue)) { const [a, b, d] = of('m'); return a * b * d * Number(clue.match(/\\\$([\d.]+)/)[1]); }
    if (/\brock\b/.test(clue)) return l * w * h;
    if (/below the top|from the top/.test(clue)) return l * w * (h - extra) / 1000;
    if (/more litres|extra water/.test(clue)) return l * w * (h - extra) / 1000;
    if (/ full\b/.test(clue) && /\\frac|\\%/.test(clue)) {
        const f = clue.match(/\\frac\{(\d)\}\{(\d)\}/), p = clue.match(/(\d+)\\%/);
        return l * w * h / 1000 * (f ? f[1] / f[2] : p[1] / 100);
    }
    if (/[Hh]ow deep is|depth of the water/.test(clue)) return litres * 1000 / (l * w);
    if (/nearest litre/.test(clue)) return Math.round(l * w * h / 1000);
    // Medium and Easy
    if (/can be filled/.test(clue)) return litres * 1000 / ml;
    if (h != null) return /millilitres/.test(clue) ? l * w * h : l * w * h / 1000;
    if (of('mm³').length) return of('mm³')[0] / 1000;
    if (/kilolitres \(kL\)/.test(clue)) return of('m3')[0];
    if (/cubic metres/.test(clue)) return litres / 1000;
    if (of('m3').length) return of('m3')[0] * 1000;
    if (of('kL').length) return of('kL')[0] * 1000;
    if (of('cm3').length) return /millilitres/.test(clue) ? of('cm3')[0] : of('cm3')[0] / 1000;
    if (ml != null) return ml / 1000;
    return litres * 1000;
}

test('capacity: every answer works out again from the clue', () => {
    for (const diff of DIFFS) {
        const qs = collect(diff);
        assert.ok(qs.length > 500, `${diff}: ${qs.length} questions`);
        for (const q of qs) assert.ok(approxEqual(Number(q.answer), expected(q.clue), 0.005), `${diff}: ${q.answer} is not ${expected(q.clue)} | ${q.clue}`);
    }
});

test('capacity: an exact answer is not said to be rounded', () => {
    for (const diff of DIFFS) for (const q of collect(diff, 40)) {
        if (/nearest litre/.test(q.clue)) assert.match(q.worked, /\\approx/, q.clue);
        else assert.doesNotMatch(q.clue, /decimal place|nearest/, q.clue);
        assert.equal('exact' in q, false, 'the flag stays inside the generator');
    }
});

test('capacity: containers have real sizes', () => {
    const between = (v, lo, hi, clue) => assert.ok(v >= lo && v <= hi, `${v} is not ${lo} to ${hi}: ${clue}`);
    for (const diff of DIFFS) for (const q of collect(diff, 60)) {
        const V = measures(q.clue), cm = V.filter(x => x.u === 'cm').map(x => x.v), mL = V.filter(x => x.u === 'mL').map(x => x.v)[0];
        if (/fish tank|aquarium/.test(q.clue)) { between(cm[0], 40, 120, q.clue); between(cm[1], 20, 50, q.clue); }
        if (/drink bottle holds/.test(q.clue)) between(mL, 300, 1500, q.clue);
        if (/bucket holds/.test(q.clue)) between(mL, 3000, 9500, q.clue);
        if (/pool that is|rectangular pool/.test(q.clue)) between(V.filter(x => x.u === 'm')[2].v, 1, 2, q.clue);
    }
});

test('capacity: Hard questions use rates, fractions, percentages and money as well as volume', () => {
    const clues = collect('Hard').map(q => q.clue);
    for (const [what, re] of [['a rate', /per minute/], ['a fraction', /\\frac.* full/], ['a percentage', /\\%\$ full/], ['money', /\\\$/], ['a depth', /How deep/]]) {
        assert.ok(clues.filter(c => re.test(c)).length >= 10, `few questions with ${what}`);
    }
});

test('capacity: the water in a drawing stands at the level in the question', () => {
    let checked = 0;
    for (const q of collect('Hard')) {
        const d = q.diagram;
        if (!d || d.dims.depth == null || d.dims.depth === '?') continue;
        const { dims } = d, items = buildPrims(d).items.filter(it => it.t === 'poly');
        // the water's front and side is one shape; the outline of the front of the tank gives the full height
        const water = items.find(it => it.fill === 'gshade').pts.map(p => p[1]), top = items.find(it => it.fill === 'gtint').pts.map(p => p[1]);
        const front = Math.max(...water) - Math.max(...top), walls = items.filter(it => it.fill === 'tint').map(it => it.pts.map(p => p[1])).map(ys => Math.max(...ys) - Math.min(...ys));
        const full = Math.min(...walls);
        const at = dims.gap ? measures(q.clue).filter(x => x.u === 'cm').at(-1).v : dims.h - dims.depth;
        assert.ok(Math.abs(front / full - dims.depth / dims.h) < 0.02, `${front} of ${full} for ${JSON.stringify(dims)}`);
        assert.ok(Math.abs(at - (dims.h - dims.depth)) < 1e-9, q.clue);
        checked++;
    }
    assert.ok(checked > 60, `${checked} drawings`);
});
