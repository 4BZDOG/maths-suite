// =============================================================
// test/topics/journeys.test.mjs — Ratios & Rates: distance–time graphs. Every answer is worked out
// again from the points of the graph and the words of the question.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, checkStructure } from '../_helpers.mjs';
import { buildPrims } from '../../renderers/diagramPrims.js';

const TOPIC = 'Ratios & Rates', OP = 'distance-time-graph';
const collect = (difficulty, seeds = 60) => {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) out.push(...gen({ topic: TOPIC, difficulty, count: 12, seed: seed * 23, stage: 'Stage 4', subOpsFilter: { [TOPIC]: [OP] } }));
    return out;
};
const sections = (d) => d.pts.slice(1).map(([t, y], i) => ({ s: 'ABCDE'[i], from: d.pts[i][0], to: t, h: t - d.pts[i][0], km: Math.abs(y - d.pts[i][1]), up: y - d.pts[i][1], d1: y }));
const clock = (d, t) => { const m = Math.round((d.start + t) * 60), h = Math.floor(m / 60); return `${(h + 11) % 12 + 1}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };
const hourOf = (d, text) => { const [, h, ap] = /(\d+) (am|pm)/.exec(text); return (+h % 12) + (ap === 'pm' ? 12 : 0) - d.start; };
const near = (a, b) => Math.abs(Number(a) - b) < 0.006;
const numbers = (text) => [...text.replace(/\\,/g, '').matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]));

// What the graph says, for each kind of question.
function expected(q) {
    const c = q.clue, d = q.diagram, L = sections(d), T = d.pts.at(-1)[0], far = Math.max(...d.pts.map(p => p[1])), total = L.reduce((t, l) => t + l.km, 0);
    const moving = L.filter(l => l.km), stop = L.find(l => !l.km), named = /section ([A-E])\b/.exec(c)?.[1], of = (s) => L.find(l => l.s === s), v = (l) => l.km / l.h;
    if (d.other) {
        const [a, b] = [d.pts.at(-1), d.other.pts.at(-1)], late = d.other.pts[0][0], [va, vb] = [a[1] / a[0], (b[1]) / (b[0] - late)], meet = vb * late / (vb - va);
        if (/How much faster|difference between their speeds/.test(c)) return { n: vb - va };
        if (/How far apart/.test(c)) { const t = hourOf(d, /at (\d+ [ap]m)\?/.exec(c)[1]); return { n: Math.abs(vb * (t - late) - va * t) }; }
        return { s: `${va * late} km, ${clock(d, meet)}` };
    }
    if (d.xTitle === 'Time (min)') return { n: v(of(named)) * (/km\/h/.test(c) ? 0.06 : 1) };
    if (/true\?|is correct\?/.test(c)) return { mcq: true };
    if (/petrol/.test(c)) { const [use] = numbers(/uses \$(\d+)\$/.exec(c)[0]), price = Number(/\\\$(\d+\.\d\d)\$ per litre/.exec(c)[1]); return { n: total * use / 100 * price }; }
    if (/average speed/.test(c)) return { n: total / T };
    if (/percentage/.test(c)) return { n: (T - stop.h) / T * 100 };
    if (/fraction/.test(c)) return { frac: stop.h / T };
    if (/earlier|have saved/.test(c)) return { n: T - far / v(L[0]) };
    if (/get home\?|arrived home/.test(c) && /km\/h/.test(c)) { const [wait, speed] = [/for \$(\d)\$ hour|After \$(\d)\$ hour/.exec(c), /\$(\d+)\$ km\/h/.exec(c)[1]]; return { s: clock(d, T + Number(wait[1] ?? wait[2]) + far / speed) }; }
    if (/get home\?/.test(c)) return { s: clock(d, T) };
    if (/first reach the furthest/.test(c)) return { s: clock(d, d.pts.find(p => p[1] === far)[0]) };
    if (/shows \w+ stopped/.test(c)) return { s: stop.s };
    if (/back towards home/.test(c)) return { s: L.find(l => l.up < 0).s };
    if (/fastest|slowest|most slowly/.test(c)) { const order = [...moving].sort((x, y) => v(y) - v(x)), l = /fastest/.test(c) ? order[0] : order.at(-1); return { s: `${l.s}, ${v(l)} km/h` }; }
    const pair = [...c.matchAll(/section ([A-E])|sections ([A-E]) and ([A-E])/g)].flatMap(m => m.slice(1).filter(Boolean));
    if (/faster|difference|exceed/.test(c)) return { n: Math.abs(v(of(pair[0])) - v(of(pair[1]))) };
    if (named) return { n: v(of(named)) };
    if (/speed/.test(c)) { const [a, b] = [...c.matchAll(/\d+ [ap]m/g)].map(m => hourOf(d, m[0])); return { n: v(L.find(l => l.from === a && l.to === b)) }; }
    if (/altogether|total distance/.test(c)) return { n: 2 * far };
    if (/greatest distance|furthest point/.test(c)) return { n: far };
    if (/stop/.test(c)) return { n: stop.h };
    if (/first (hour|\$\d\$ hours)|before/.test(c)) return { n: L[0].d1 };
    if (/How far|how far|distance from home at/.test(c)) return { n: d.pts.find(p => p[0] === hourOf(d, c.match(/\d+ [ap]m/g).at(-1)))[1] };
    return null;
}

test('distance–time graphs: every answer works out again from the graph', () => {
    const kinds = {};
    for (const difficulty of DIFFS) for (const q of collect(difficulty)) {
        const L = `${difficulty}: ${q.clue} → ${q.answer}`, e = expected(q);
        checkStructure(q, L, assert);
        assert.ok(e, `unknown question. ${L}`);
        assert.ok(q.diagram.essential, L);
        if (e.n != null) assert.ok(near(q.answer, e.n), `expected ${e.n}. ${L}`);
        else if (e.s) assert.equal(q.answer, e.s, L);
        else if (e.frac) { const [a, b] = q.answer.split('/').map(Number); assert.ok(near(a / b, e.frac), L); }
        (kinds[difficulty] ||= new Set()).add(Object.keys(e)[0] + q.clue.replace(/\d+|\b[A-Z]\w+/g, '').slice(0, 30));
    }
    for (const d of DIFFS) assert.ok(kinds[d].size >= 6, `${d}: only ${kinds[d].size} kinds of question`);
});

test('distance–time graphs: exactly one statement in a multiple choice question is true', () => {
    const say = (d, text) => {
        const L = sections(d), T = d.pts.at(-1)[0], far = Math.max(...d.pts.map(p => p[1])), stop = L.find(l => !l.km), n = numbers(text)[0], first = L[0].km / L[0].h, last = L.at(-1).km / L.at(-1).h;
        if (/stopped/.test(text)) return stop.h === n;
        if (/got home/.test(text)) return hourOf(d, text) === T;
        if (/furthest/.test(text)) return n === far;
        if (/at first/.test(text)) return n === first;
        if (/in total/.test(text)) return n === 2 * far;
        if (/first section is faster/.test(text)) return first > last;
        if (/last section is faster/.test(text)) return last > first;
        assert.fail(`unknown statement: ${text}`);
    };
    let checked = 0;
    for (const q of collect('Medium', 120)) {
        const options = [...q.clue.matchAll(/^\(([A-D])\) (.+)$/gm)];
        if (!options.length) continue;
        assert.equal(options.length, 4, q.clue);
        assert.deepEqual(options.filter(([, , text]) => say(q.diagram, text)).map(o => o[1]), [q.answer], q.clue);
        checked++;
    }
    assert.ok(checked > 40, `only ${checked} multiple choice questions`);
});

test('distance–time graphs: corners sit on gridlines, and nobody walks, rides or drives too fast', () => {
    for (const difficulty of DIFFS) for (const q of collect(difficulty, 40)) {
        const d = q.diagram;
        for (const [t, y] of [...d.pts, ...(d.other?.pts ?? [])]) {
            assert.ok(Number.isInteger(t / d.xStep), `${t} is between gridlines: ${q.clue}`);
            assert.ok(Number.isInteger(y / d.yStep), `${y} is between gridlines: ${q.clue}`);
        }
        const top = Math.max(...[d.pts, d.other?.pts ?? []].flatMap(p => p.slice(1).map(([t, y], i) => Math.abs(y - p[i][1]) / (t - p[i][0]))));
        const limit = /walk/.test(q.clue) ? 5 : /cycle|bike/.test(q.clue) ? 20 : /drive|drove/.test(q.clue) ? 100 : d.xTitle ? 160 : 100;
        assert.ok(top <= limit, `${top} is too fast: ${q.clue}`);
    }
});

test('a second traveller is drawn dashed, and each name is nearer its own line', () => {
    const d = { type: 'distance-time', start: 8, xMax: 5, yMax: 60, xStep: 1, yStep: 10, name: 'Ava', pts: [[0, 0], [5, 50]], other: { name: 'Ben', pts: [[2, 0], [5, 60]] } };
    const items = buildPrims(d).items, dashed = items.find(i => i.dash), solid = items.find(i => i.t === 'path' && i.sw === 2.2 && !i.dash);
    assert.ok(dashed && solid, 'one solid and one dashed line');
    const gap = (label, line) => {
        const [[x1, y1], [x2, y2]] = line.pts, t = items.find(i => i.s === label);
        return Math.abs((y2 - y1) * t.x - (x2 - x1) * t.y + x2 * y1 - y2 * x1) / Math.hypot(x2 - x1, y2 - y1);
    };
    assert.ok(gap('Ava', solid) < gap('Ava', dashed), 'Ava is named beside the dashed line');
    assert.ok(gap('Ben', dashed) < gap('Ben', solid), 'Ben is named beside the solid line');
});
