// =============================================================
// test/topics/data-viz.test.mjs — Data Classification and Visualisation: types of data, tally
// charts, frequency tables and choosing a display. Every answer is worked out again from the
// wording and from what the drawing shows, and each level asks a different kind of question.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, answerWord, checkStructure } from '../_helpers.mjs';
import { buildPrims } from '../../renderers/diagramPrims.js';

const TOPIC = 'Data Classification and Visualisation';
const collect = (op, difficulty, seeds = 80) => {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) for (const q of gen({ topic: TOPIC, difficulty, count: 12, seed: seed * 17, stage: 'Stage 4', subOpsFilter: { [TOPIC]: [op] } })) {
        checkStructure(q, `${op}/${difficulty}: ${q.clue}`, assert);
        out.push(q);
    }
    return out;
};
const options = (q) => Object.fromEntries([...q.clue.matchAll(/^\(([A-D])\) (.+)$/gm)].map(m => [m[1], m[2]]));
const seen = (map, key) => map.set(key, (map.get(key) || 0) + 1);

// ---- Types of data ----
const TRUTH = {
    categorical: ['eye colour', 'brand of a car', 'favourite sport', 'type of pet', 'language', 'way a student travels', 'month a person', 'postcode', 'jersey number', 'phone number', 'route number'],
    discrete: ['number of siblings', 'number of goals', 'number of books', 'number of pets', 'number of messages', 'number of students', 'number of cars'],
    continuous: ['mass of', 'time taken', 'height of', 'temperature of', 'length of', 'distance', 'amount of water'],
};
const typesIn = (text) => Object.entries(TRUTH).flatMap(([type, keys]) => keys.filter(k => text.toLowerCase().includes(k)).map(k => ({ type, at: text.toLowerCase().indexOf(k) }))).sort((a, b) => a.at - b.at).map(x => x.type);

test('types of data: Easy sorts categorical from numerical, Medium sorts discrete from continuous, Hard does both', () => {
    for (const q of collect('data-type', 'Easy')) {
        const [type, ...more] = typesIn(q.clue.split('\n')[0]);
        assert.ok(type && !more.length, `one kind of data in: ${q.clue}`);
        assert.equal(answerWord(q), type === 'categorical' ? type : 'numerical', q.clue);
    }
    for (const q of collect('data-type', 'Medium')) {
        const [type, ...more] = typesIn(q.clue.split('\n')[0]);
        assert.ok(['discrete', 'continuous'].includes(type) && !more.length, `one kind of numerical data in: ${q.clue}`);
        assert.equal(answerWord(q), type, q.clue);
    }
    const kinds = new Map();
    for (const q of collect('data-type', 'Hard')) {
        const stem = q.clue.split('\n')[0];
        if (/example of/.test(stem)) {
            seen(kinds, 'item');
            const want = stem.match(/categorical|discrete|continuous/)[0], fits = Object.entries(options(q)).filter(([, text]) => typesIn(text)[0] === want);
            assert.deepEqual(fits.map(([letter]) => letter), [q.answer], `exactly one ${want} option: ${q.clue}`);
            assert.equal(new Set(Object.values(options(q))).size, 4, q.clue);
        } else if (/written with digits|mean of some/.test(stem)) {
            seen(kinds, 'wrong');
            const label = stem.match(/postcode|jersey number|phone number|route number/)[0];
            assert.ok(/^Categorical: a /.test(q.answer) && q.answer.includes(label), `${q.clue} | ${q.answer}`);
        } else if (/which is continuous/.test(stem)) {
            seen(kinds, 'two');
            const both = typesIn(stem);
            assert.deepEqual([...both].sort(), ['continuous', 'discrete'], q.clue);
            assert.equal(q.answer, both[0] === 'discrete' ? 'The first is discrete and the second is continuous.' : 'The second is discrete and the first is continuous.', q.clue);
        } else {
            seen(kinds, 'classify');
            assert.equal(answerWord(q), typesIn(stem)[0], q.clue);
        }
    }
    for (const kind of ['item', 'wrong', 'two', 'classify']) assert.ok(kinds.get(kind) >= 20, `${kind}: ${kinds.get(kind)}`);
});

test('types of data: the item is part of a sentence', () => {
    for (const diff of DIFFS) for (const q of collect('data-type', diff, 40)) {
        assert.doesNotMatch(q.clue, /\bdata (the|a|an) /i, q.clue);
    }
});

// ---- Tally charts and frequency tables ----
// The rows as { name, v } and the row(s) the clue names, in the order it names them.
const read = (q) => {
    const rows = q.diagram.rows.map(r => ({ name: String(r[0]), v: r[1]?.tally ?? (typeof r[1] === 'number' ? r[1] : null) }));
    const named = rows.filter(r => new RegExp(`\\b${r.name}\\b`).test(q.clue)).sort((a, b) => q.clue.indexOf(a.name) - q.clue.indexOf(b.name));
    const known = rows.reduce((t, r) => t + (r.v ?? 0), 0);
    return { rows, named, known, hidden: rows.filter(r => r.v == null) };
};
function value(answer) {
    const m = String(answer).match(/^(\d+)([/:])(\d+)$/);
    if (!m) return Number(answer);
    const [a, b] = [Number(m[1]), Number(m[3])];
    let [x, y] = [a, b];
    while (y) [x, y] = [y, x % y];
    assert.equal(x, 1, `${answer} is in simplest form`);
    return a / b;
}
// What the clue asks for, worked out from the table.
function expected(q) {
    const { rows, named, known, hidden } = read(q), c = q.clue, [A, B] = named, vs = rows.map(r => r.v);
    const given = Number(c.match(/\$(\d+)\$ (?:responses|students)/)?.[1]);
    if (hidden.length) {
        assert.equal(hidden.length, 1, c);
        const pc = Number(c.match(/\$(\d+)\\%\$/)?.[1]);
        return pc ? ['share', known * pc / (100 - pc)] : ['hidden', given - known];
    }
    if (/percentage/.test(c)) return ['percent', 100 * A.v / known];
    if (/angle/i.test(c)) return ['angle', 360 * A.v / known];
    if (/ratio/.test(c)) return ['ratio', A.v / B.v];
    if (/fraction/.test(c)) return ['fraction', A.v / known];
    if (/\bmean\b/.test(c)) return ['mean', rows.reduce((t, r) => t + Number(r.name) * r.v, 0) / known];
    if (/altogether\?$/.test(c) && !/students were asked/.test(c) || /for all \$/.test(c)) return ['scores', rows.reduce((t, r) => t + Number(r.name) * r.v, 0)];
    if (/most popular answer|highest and lowest/.test(c)) return ['gap', Math.max(...vs) - Math.min(...vs)];
    if (/mode|most popular/.test(c)) return ['most', rows[vs.indexOf(Math.max(...vs))].name];
    if (/least popular/.test(c)) return ['least', rows[vs.indexOf(Math.min(...vs))].name];
    if (/did not choose|other than/.test(c)) return ['others', known - A.v];
    if (/more students|difference/.test(c)) return ['more', A.v - B.v];
    if (/ or |combined/.test(c) && B) return ['both', A.v + B.v];
    if (A) return ['one', A.v];
    return ['total', known];
}
const KINDS = {
    tally: { Easy: ['one'], Medium: ['both', 'more', 'others', 'total'], Hard: ['hidden', 'percent', 'angle', 'ratio', 'fraction'] },
    'frequency-total': { Easy: ['total', 'most', 'least'], Medium: ['gap', 'hidden', 'others', 'fraction'], Hard: ['share', 'percent', 'angle', 'scores', 'mean'] },
};
for (const [op, levels] of Object.entries(KINDS)) test(`${op}: every answer works out again from the table, and each level has its own kinds of question`, () => {
    for (const [diff, kinds] of Object.entries(levels)) {
        const found = new Map();
        for (const q of collect(op, diff)) {
            // the frequency beside the tally marks is hidden, not the marks
            const [kind, want] = expected(diff === 'Easy' && op === 'tally' ? { ...q, diagram: { rows: q.diagram.rows.map(r => r.slice(0, 2)) } } : q);
            seen(found, kind);
            assert.ok(kinds.includes(kind), `${diff}: a "${kind}" question | ${q.clue}`);
            if (typeof want === 'string') assert.equal(q.answer, want, q.clue);
            else assert.ok(Math.abs(value(q.answer) - want) < 1e-9, `${q.answer} is not ${want} | ${q.clue}`);
            // gen() writes a cue tag as *text*, so only an answer in asterisks is a slip
            assert.doesNotMatch(q.clue + q.worked, new RegExp(`→|\\*(${read(q).rows.map(r => r.name).join('|')})\\*`), q.clue);
        }
        for (const kind of kinds) assert.ok(found.get(kind) >= 15, `${diff}/${kind}: ${found.get(kind)}`);
    }
});

test('frequency tables: the most and least popular answers are never tied', () => {
    for (const q of collect('frequency-total', 'Easy')) {
        if (!/popular|mode/.test(q.clue)) continue;
        const { rows, named } = read({ ...q, clue: q.answer });
        assert.equal(rows.filter(r => r.v === named[0].v).length, 1, `${q.clue} ${JSON.stringify(rows)}`);
    }
});

// ---- Choosing a display ----
const SUITS = [[/each week|each month|over a day|through a day|every hour|over several weeks/, 'line graph'], [/compared/, 'column graph'], [/siblings each/, 'column graph'],
    [/part of the whole|share of|split between/, 'sector (pie) graph'], [/every value is visible|spread of the scores|individual time/, 'dot plot'],
    [/intervals?\b|class|range of masses|no gaps|age bands/, 'histogram']];

test('choosing a display: the purpose decides the graph', () => {
    for (const diff of DIFFS) for (const q of collect('graph-choice', diff)) {
        if (q.diagram) continue;
        const [, want] = SUITS.find(([re]) => re.test(q.clue));
        const opts = options(q);
        assert.equal(opts[q.answer].toLowerCase(), want, q.clue);
        assert.equal(new Set(Object.values(opts)).size, Object.keys(opts).length, q.clue);
    }
});

const NAMES = { 'sector-graph': 'sector (pie) graph', 'divided-bar': 'divided bar graph', 'dot-plot': 'dot plot', 'stem-leaf': 'stem-and-leaf plot' };
const drawn = (d) => (d.type === 'data-graph' ? `${d.kind} graph` : NAMES[d.type]);

test('choosing a display: Easy names the graph drawn, and Hard says why one does not suit its data', () => {
    const named = new Map(), better = new Map();
    for (const q of collect('graph-choice', 'Easy')) {
        if (!q.diagram) continue;
        assert.equal(answerWord(q), drawn(q.diagram), q.clue);
        assert.ok(q.diagram.essential && buildPrims(q.diagram), q.clue);
        seen(named, drawn(q.diagram));
    }
    assert.equal(named.size, 6, `all six displays appear: ${[...named.keys()]}`);
    for (const q of collect('graph-choice', 'Hard')) {
        if (!q.diagram) continue;
        const is = drawn(q.diagram), names = (q.diagram.points || q.diagram.parts).map(p => p.x ?? p.name);
        const want = names.includes('Noon') ? 'line graph' : 'column graph';
        assert.equal(answerWord(q), want, q.clue);
        assert.notEqual(is, want, `a ${is} is not the better graph: ${q.clue}`);
        if (/drew this|Explain why/.test(q.clue)) assert.ok(q.clue.includes(is), `the clue names the graph drawn (${is}): ${q.clue}`);
        assert.ok(q.answer.length <= 70 && /: .+\.$/.test(q.answer), q.answer);
        seen(better, want);
    }
    assert.ok(better.get('line graph') >= 10 && better.get('column graph') >= 10, JSON.stringify([...better]));
});

test('how finely data was measured is not marked as an instruction to round', () => {
    for (const q of collect('graph-choice', 'Medium')) assert.doesNotMatch(q.clue, /constraint:the nearest/, q.clue);
});
