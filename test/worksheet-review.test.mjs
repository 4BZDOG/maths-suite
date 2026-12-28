// =============================================================
// test/worksheet-review.test.mjs — checks asked for by the Stage 1–4 worksheet reviews.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSetBands, generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { isSubOpActive } from '../generators/subOps.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { topicPill } from '../core/topicPill.js';
import { getQuestionOutcomeCodes } from '../core/outcomes.js';

const SEEDS = 60;
const PRIMARY = ['Whole Numbers', 'Addition and Subtraction', 'Multiplication and Division', 'Primary Fractions',
    'Length and Perimeter', 'Shapes and Area', 'Primary Data', 'Primary Chance', 'Primary Time and Mass', 'Primary 3D Shapes'];

/** Every question of many sets of each primary topic in a stage. */
function* primary(stage) {
    for (const topic of PRIMARY) {
        const ops = SUB_OPS[topic].filter(o => isSubOpActive(o, stage, false)).map(o => o.key);
        if (!ops.length) continue;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const bands = generateSetBands({ subTopics: [topic], subOpsFilter: { [topic]: ops }, stage, count: 12, seed: seed * 101 });
            for (const q of [...bands.easy, ...bands.medium, ...bands.hard]) yield q;
        }
    }
}
const shown = (q) => String(q.answerDisplay ?? q.answer);

test('primary wording: one is singular', () => {
    const bad = [];
    for (const stage of ['Stage 1', 'Stage 2', 'Stage 3']) {
        for (const q of primary(stage)) {
            const text = `${q.clue} ${shown(q)} ${q.worked}`;
            if (/(?<![\d.,])\$?1\$? more (?:children|students|plates|vases|boxes|bags|packets|tables|marks)\b/.test(text)
                || /(?<![\d.,])\$?1\$? (?:tenths|jumps|marks)\b/.test(text) || /their how\b/.test(text)) bad.push(text);
        }
    }
    assert.deepEqual(bad.slice(0, 5), []);
});

test('Stage 1 never asks for a negative number', () => {
    const bad = [];
    for (const q of primary('Stage 1')) if (/^\$?-\s?\d/.test(shown(q))) bad.push(`${q.clue} → ${q.answer}`);
    assert.deepEqual(bad.slice(0, 5), []);
});

test('spinner "most and least likely": one colour each', () => {
    let checked = 0;
    for (const stage of ['Stage 1', 'Stage 2']) {
        for (const q of primary(stage)) {
            if (!/most likely to land on, and which least/.test(q.clue)) continue;
            const counts = Object.values(q.diagram.sectors.reduce((m, s) => ({ ...m, [s.color]: (m[s.color] || 0) + 1 }), {}));
            for (const end of [Math.max(...counts), Math.min(...counts)]) assert.equal(counts.filter(c => c === end).length, 1, JSON.stringify(counts));
            checked++;
        }
    }
    assert.ok(checked > 0);
});

test('scale step: the answer gives the line count nearest ten', () => {
    let checked = 0;
    for (const stage of ['Stage 2', 'Stage 3']) {
        for (let seed = 1; seed <= 400; seed++) {
            for (const q of generateMathsQuestions({ subTopic: 'Primary Data', stage, difficulty: 'Hard', count: 12, seed })) {
                const m = /column graph is \$(\d+)\$.*: \$(.*?)\? Explain/.exec(q.clue);
                if (!m) continue;
                const off = (s) => Math.abs(Math.ceil(Number(m[1]) / s) - 10);
                const options = m[2].match(/\d+/g).map(Number);
                assert.equal(off(Number(q.answer)), Math.min(...options.map(off)), q.clue);
                checked++;
            }
        }
    }
    assert.ok(checked > 0);
});

test('"how many <unit>" answers carry the unit; counts of shapes carry none', () => {
    for (const stage of ['Stage 1', 'Stage 2', 'Stage 3']) {
        for (const q of primary(stage)) {
            const asked = /how many (?:more )?(litres|minutes)\b/i.exec(q.clue);
            if (asked && /^\$?\d+\$?$/.test(shown(q))) assert.fail(`${q.clue} → ${shown(q)}`);
            if (/how many different rectangles/.test(q.clue)) assert.doesNotMatch(shown(q), /cm|\bm\b/, q.clue);
        }
    }
});

test('topic pill names the skill, and summary statistics carry DAT-C-02', () => {
    assert.equal(topicPill({ topic: 'Length and Perimeter', subOp: 'position' }), 'Position');
    assert.equal(topicPill({ topic: 'Whole Numbers', subOp: 'percentages' }), 'Percentages');
    assert.equal(topicPill({ topic: 'Primary 3D Shapes', subOp: 'capacity' }), 'Volume and Capacity');
    assert.equal(topicPill({ topic: 'Primary Data', subOp: 'picture' }), 'Data');
    assert.deepEqual(getQuestionOutcomeCodes({ notes: 'Statistics', subOp: 'frequency-histogram', clue: 'Find the mean from the table.' }, 'Stage 4'), ['MA4-DAT-C-02']);
});

test('"which is more, and by how much" never goes negative', () => {
    let checked = 0;
    for (const stage of ['Stage 2', 'Stage 3']) {
        for (let seed = 1; seed <= 300; seed++) {
            for (const q of generateMathsQuestions({ subTopic: 'Primary Fractions', stage, difficulty: 'Medium', count: 12, seed })) {
                const m = /Which is more: \$\\frac\{1\}\{(\d+)\}\$ of \$(\d+)\$ or \$\\frac\{1\}\{(\d+)\}/.exec(q.clue);
                if (!m) continue;
                const [a, n, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
                assert.equal(q.answer, `1/${Math.min(a, b)}, ${Math.abs(n / a - n / b)}`, q.clue);
                checked++;
            }
        }
    }
    assert.ok(checked > 0);
});

test('diagrams agree with their answers: dot plots, cube stacks and half squares', () => {
    let dots = 0, cubes = 0, halves = 0;
    for (const stage of ['Stage 1', 'Stage 2', 'Stage 3']) {
        for (const q of primary(stage)) {
            const out = /^(\d+) out of (\d+)$/.exec(shown(q));
            if (out && q.diagram?.type === 'dot-plot') {
                assert.equal(buildPrims(q.diagram).items.filter(p => p.t === 'circle').length, Number(out[2]), q.clue);
                dots++;
            }
            const block = /same volume as a (\d+) × (\d+) × (\d+) block/.exec(q.clue);
            if (block) {
                const n = q.diagram.heights.flat().reduce((a, b) => a + b, 0);
                assert.equal(q.answer, n === block[1] * block[2] * block[3] ? 'Yes' : 'No', q.clue);
                cubes++;
            }
            if (/says the area of this shape/.test(q.clue)) {
                const d = q.diagram, keys = [...d.cells, ...d.halves].map(([x, y]) => `${x},${y}`);
                assert.equal(new Set(keys).size, keys.length, 'no square is drawn twice');
                assert.match(shown(q), new RegExp(`; ${d.cells.length + d.halves.length / 2} cm`), q.clue);
                halves++;
            }
        }
    }
    assert.ok(cubes + halves + dots > 0);
});

test('Stage 4 time questions carry the Stage 3 time code, except time zones', () => {
    for (const subOp of ['convert', 'duration']) assert.deepEqual(getQuestionOutcomeCodes({ notes: 'Time', subOp }, 'Stage 4'), ['MA3-NSM-02']);
    assert.deepEqual(getQuestionOutcomeCodes({ notes: 'Time', subOp: 'zones' }, 'Stage 4'), []);
});

test('Stage 4 integer ordering and division always involve a negative number', () => {
    for (const difficulty of ['Easy', 'Medium']) {
        for (let seed = 1; seed <= 150; seed++) {
            for (const q of generateMathsQuestions({ subTopic: 'Integers', stage: 'Stage 4', difficulty, count: 12, seed })) {
                if (q.subOp !== 'order-compare' && q.subOp !== 'divide') continue;
                assert.match(`${q.clue} ${q.answer}`, /-/, q.clue);
            }
        }
    }
});

test('a number line never labels the point it asks about', () => {
    for (const s of ['?']) {
        const prims = buildPrims({ type: 'number-line', essential: true, from: 0, to: 1, denom: 5, fracLabels: true, ends: true, marks: [{ v: 2 / 5, s }] });
        const dot = prims.items.find(i => i.t === 'circle');
        assert.equal(prims.items.filter(i => i.t === 'text' && Math.abs(i.x - dot.cx) < 5 && i.y > dot.cy).length, 0);
    }
});

test('"kilograms and grams" is only asked of a kilogram or more', () => {
    for (let seed = 1; seed <= 200; seed++) {
        for (const q of generateMathsQuestions({ subTopic: 'Primary Time and Mass', stage: 'Stage 2', difficulty: 'Hard', count: 12, seed })) {
            if (/kilograms and grams/.test(q.clue) && /apples/.test(q.clue)) assert.ok(Number(String(q.answer)) >= 1000, q.clue);
        }
    }
});

test('a question that gives a parabola its equation draws no parabola', () => {
    for (let seed = 1; seed <= 200; seed++) {
        for (const q of generateMathsQuestions({ subTopic: 'Non-linear Relationships', stage: 'Stage 5', difficulty: 'Medium', count: 12, seed })) {
            if (/state the vertex/i.test(q.clue)) assert.ok(!q.diagram, q.clue);
        }
    }
});
