// =============================================================
// test/topics/exam-mensuration.test.mjs — exam-style mensuration variants
// (generators/exam/mensuration.js; spec sections 7A and 7B). Every answer is
// recomputed from the clue text, never trusted from the generator.
// detect() names a question's family from its wording; check() recomputes it.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/mensuration.js';
import { mulberry32 } from '../../generators/genUtils.js';

const SEEDS = 200;
const num = (s) => Number(String(s).replace(/\\,/g, '').replace(/\s/g, ''));
// Every plain-number maths span in the clue, in reading order.
const spans = (clue) => [...clue.matchAll(/\$(\d[\d\\,]*(?:\.\d+)?)\$/g)].map((m) => num(m[1]));
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const wordingOf = (clue) => clue.replace(/\$[^$]*\$/g, '#');
const MC = /\n\([A-D]\) /;

// Name the family from the wording. Null for a base-generator clue.
function detect(c) {
    if (/\$[\d\\,]+\$ mm²/.test(c)) return 'mm2';
    if (/\$[\d\\,]+\$ mm³/.test(c)) return 'mm3';
    if (/semicircle/.test(c) && MC.test(c)) return 'semicircle';
    if (/triangle/.test(c) && /rectangle|rectangular card/.test(c) && /remain|left|leaves|removed|cut/.test(c)
        && !MC.test(c)) return 'triangle';
    if (/pool|tank/.test(c) && MC.test(c)) return 'pool-mc';
    if (/litre/.test(c)) return 'litres';
    if (/\$\([\d\\,]+ - \d+\\pi\)\$ cm³/.test(c)) return 'hole';
    if (/roof/.test(c) && /\$\d+\$ mm/.test(c)) return 'rain';
    if (/half/.test(c) && /volume/i.test(c)) return 'half-cylinder';
    if (/further|difference in distance|how many more metres/i.test(c)) return 'tyre';   // two wheels compared
    return null;
}

// Recompute the answer from the clue's own numbers and assert it matches.
function check(q, fam, label) {
    const c = q.clue, ans = q.answer;
    switch (fam) {
        case 'mm2': {
            const v = num(c.match(/\$([\d\\,]+)\$ mm²/)[1]);
            assert.equal(Number(ans), v / 100, `${label}: mm²→cm² ${c}`);
            assert.match(q.answerDisplay, /cm/, label);
            return;
        }
        case 'mm3': {
            const v = num(c.match(/\$([\d\\,]+)\$ mm³/)[1]);
            assert.equal(Number(ans), v / 1000, `${label}: mm³→cm³ ${c}`);
            return;
        }
        case 'semicircle': {
            const [a, b] = spans(c);
            const r = Math.sqrt(a * a + b * b) / 2;
            const opts = [...c.matchAll(/\(([A-D])\) \$([\d.]+)\\pi\$ cm²/g)].map((x) => ({ L: x[1], v: Number(x[2]) }));
            assert.equal(opts.length, 4, `${label}: options in ${c}`);
            const correct = opts.find((o) => o.L === ans);
            assert.ok(correct, `${label}: answer letter ${ans} not among options`);
            assert.ok(near(correct.v, r * r / 2), `${label}: area ${correct.v}π ≠ ${r * r / 2}π for ${c}`);
            // Distractors: the arc length, the whole circle, the diameter used as the radius.
            const wrong = opts.filter((o) => o.L !== ans).map((o) => o.v).sort((x, y) => x - y);
            assert.deepEqual(wrong, [r, r * r, 2 * r * r], `${label}: distractors ${c}`);
            assert.match(q.answerDisplay, /^\([A-D]\) /, label);
            return;
        }
        case 'triangle': {
            const [L, W, base, R] = spans(c);
            assert.equal(base, L, `${label}: base must equal the rectangle length in ${c}`);
            const h = (2 * (L * W - R)) / L;
            assert.ok(near(Number(ans), h), `${label}: height ${ans} ≠ ${h} for ${c}`);
            assert.ok(h > 0 && h <= W, `${label}: height ${h} does not fit a ${W} cm side`);
            return;
        }
        case 'pool-mc': {
            const [d, h] = spans(c);
            const r = d / 2;
            const good = r * r + 2 * r * h;
            const opts = [...c.matchAll(/\(([A-D])\) \$([\d.]+)\\pi\$ m²/g)].map((x) => ({ L: x[1], v: Number(x[2]) }));
            assert.equal(opts.length, 4, `${label}: pool options in ${c}`);
            const correct = opts.find((o) => o.L === ans);
            assert.ok(correct, `${label}: answer letter ${ans}`);
            assert.ok(near(correct.v, good), `${label}: area ${correct.v}π ≠ ${good}π for ${c}`);
            const wrong = opts.filter((o) => o.L !== ans).map((o) => o.v).sort((x, y) => x - y);
            assert.deepEqual(wrong, [2 * r * r + 2 * r * h, r * r * h, 2 * r * h].sort((x, y) => x - y), `${label}: distractors ${c}`);
            return;
        }
        case 'litres': {
            const [d, h] = spans(c);
            const r = d / 2;
            const area = Math.PI * (r * r + 2 * r * h);
            assert.equal(Number(ans), Math.ceil(area / 9), `${label}: litres ${ans} for ${c}`);
            assert.ok(Number(ans) - area / 9 >= 0 && Number(ans) - area / 9 < 1, `${label}: not a round-up`);
            return;
        }
        case 'hole': {
            const [a, b, h] = c.match(/\$(\d+)\$ cm by \$(\d+)\$ cm by \$(\d+)\$ cm/).slice(1).map(Number);
            const m = c.match(/\$\(([\d\\,]+) - (\d+)\\pi\)\$ cm³/);
            assert.equal(num(m[1]), a * b * h, `${label}: cuboid volume in ${c}`);
            const r = Number(ans), M = Number(m[2]);
            assert.ok(near(r * r * h, M), `${label}: r²h = ${r * r * h} ≠ ${M} for ${c}`);
            assert.ok(2 * r < Math.min(a, b), `${label}: hole of radius ${r} does not fit ${a}×${b}`);
            return;
        }
        case 'rain': {
            const [L, W] = c.match(/\$(\d+)\$ m by \$(\d+)\$ m/).slice(1).map(Number);
            const R = Number(c.match(/\$(\d+)\$ mm/)[1]);
            const d = Number(c.match(/diameter \$(\d+)\$ m/)[1]);
            const rise = (L * W * R) / (Math.PI * (d / 2) * (d / 2));
            assert.equal(Number(ans), Math.round(rise), `${label}: rise ${ans} ≠ ${rise} for ${c}`);
            return;
        }
        case 'half-cylinder': {
            const [d, h] = spans(c);
            const exact = (Math.PI * (d / 2) * (d / 2) * h) / 2;
            assert.match(ans, /^\d+\.\d$/, `${label}: must be 1 d.p.: ${ans}`);
            assert.ok(Math.abs(Number(ans) - exact) <= 0.05 + 1e-9, `${label}: ${ans} ≠ ${exact} for ${c}`);
            return;
        }
        case 'tyre': {
            const [d1, d2, n] = spans(c);
            assert.ok(d1 > d2, `${label}: first diameter must be the larger in ${c}`);
            const expect = Math.round((Math.PI * (d1 - d2) * n) / 100);
            assert.equal(Number(ans), expect, `${label}: metres ${ans} ≠ ${expect} for ${c}`);
            // the sizes suit the wheel: a car tyre is 58 to 68 cm across, a bicycle wheel up to 72, a tractor tyre at least 140
            if (/car's/.test(c)) assert.ok(d2 >= 58 && d1 <= 68, `${label}: ${c}`);
            if (/bicycle/.test(c)) assert.ok(d1 <= 72, `${label}: ${c}`);
            if (/tractor/.test(c)) assert.ok(d2 >= 140, `${label}: ${c}`);
            return;
        }
        default:
            assert.fail(`${label}: unknown family ${fam} for "${c}"`);
    }
}

const verify = (q, label) => {
    const fam = detect(q.clue);
    assert.ok(fam, `${label}: unrecognised clue "${q.clue}"`);
    check(q, fam, label);
    return fam;
};

// Which entry produces which families at which (difficulty, stage). `on` lists, per difficulty,
// the stages it applies to and the families it may produce; any other combination must be null.
const CASES = [
    { topic: 'Area', key: 'area-units', on: { Easy: { stages: ['Stage 4', 'Stage 5'], families: ['mm2'] } } },
    { topic: 'Area', key: 'area-perimeter', on: {
        Medium: { stages: ['Stage 4', 'Stage 5'], families: ['triangle'] },
        Hard: { stages: ['Stage 4', 'Stage 5'], families: ['semicircle'] } } },
    { topic: 'Area', key: 'surface-area', on: {
        Medium: { stages: ['Stage 4', 'Stage 5'], families: ['pool-mc'] },
        Hard: { stages: ['Stage 4', 'Stage 5'], families: ['litres'] } } },
    { topic: 'Volume', key: 'capacity', on: { Easy: { stages: ['Stage 4', 'Stage 5'], families: ['mm3'] } } },
    { topic: 'Volume', key: 'cylinder', on: {
        Medium: { stages: ['Stage 4', 'Stage 5'], families: ['half-cylinder'] },
        Hard: { stages: ['Stage 4', 'Stage 5'], families: ['rain'] } } },
    { topic: 'Volume', key: 'composite-removed', on: { Hard: { stages: ['Stage 4', 'Stage 5'], families: ['hole'] } } },
    { topic: 'Geometry', key: 'area-perimeter', on: {
        Medium: { stages: ['Stage 4', 'Stage 5'], families: ['triangle'] },
        Hard: { stages: ['Stage 4', 'Stage 5'], families: ['semicircle'] } } },
    { topic: 'Geometry', key: 'circles', on: { Hard: { stages: ['Stage 4', 'Stage 5'], families: ['tyre'] } } },
    { topic: 'Geometry', key: 'surface-area', on: {
        Medium: { stages: ['Stage 4', 'Stage 5'], families: ['pool-mc'] },
        Hard: { stages: ['Stage 4', 'Stage 5'], families: ['litres'] } } },
    { topic: 'Length', key: 'circumference', on: { Hard: { stages: ['Stage 4', 'Stage 5'], families: ['tyre'] } } },
];

test('exam mensuration: every entry is wired to an existing sub-op key', () => {
    for (const { topic, key } of CASES) {
        assert.ok(EXAM_OPS[topic]?.[key], `${topic} / ${key} missing from EXAM_OPS`);
    }
});

test('exam mensuration: answers recompute from each clue, and entries only fire where declared', () => {
    for (const { topic, key, on } of CASES) {
        const entry = EXAM_OPS[topic][key];
        for (const diff of ['Easy', 'Medium', 'Hard']) {
            for (const stage of ['Stage 4', 'Stage 5']) {
                const rule = on[diff];
                const live = !!rule && rule.stages.includes(stage);
                const label = `${topic}/${key} ${diff} ${stage}`;
                for (let seed = 1; seed <= SEEDS; seed++) {
                    const q = entry.fn(mulberry32(seed), diff, { stage });
                    if (!live) {
                        assert.equal(q, null, `${label} seed ${seed}: should fall back to the topic generator`);
                        continue;
                    }
                    assert.ok(q, `${label} seed ${seed}: no question`);
                    assert.ok(q.answer != null && String(q.answer).length > 0, `${label}: empty answer`);
                    assert.ok(q.worked && q.worked.length > 0, `${label} seed ${seed}: missing worked line`);
                    const fam = verify(q, `${label} seed ${seed}`);
                    assert.ok(rule.families.includes(fam), `${label}: family ${fam} not declared (${q.clue})`);
                }
            }
        }
    }
});

test('exam mensuration: area of plane shapes gets no unit conversion, and circle areas get no wheel question', () => {
    for (const stage of ['Stage 4', 'Stage 5']) for (let seed = 1; seed <= 50; seed++) {
        assert.equal(EXAM_OPS.Area['area-perimeter'].fn(mulberry32(seed), 'Easy', { stage }), null);
    }
    assert.equal(EXAM_OPS.Area.circles, undefined);
});

test('exam mensuration: each family has ≥ 12 distinct questions and ≥ 6 wordings per difficulty', () => {
    const groups = [
        ['mm2', 'Easy', 'Stage 4', EXAM_OPS.Area['area-units']],
        ['mm3', 'Easy', 'Stage 4', EXAM_OPS.Volume.capacity],
        ['triangle', 'Medium', 'Stage 4', EXAM_OPS.Geometry['area-perimeter']],
        ['semicircle', 'Hard', 'Stage 4', EXAM_OPS.Area['area-perimeter']],
        ['half-cylinder', 'Medium', 'Stage 4', EXAM_OPS.Volume.cylinder],
        ['rain', 'Hard', 'Stage 4', EXAM_OPS.Volume.cylinder],
        ['hole', 'Hard', 'Stage 5', EXAM_OPS.Volume['composite-removed']],
        ['pool-mc', 'Medium', 'Stage 5', EXAM_OPS.Area['surface-area']],
        ['litres', 'Hard', 'Stage 5', EXAM_OPS.Area['surface-area']],
        ['tyre', 'Hard', 'Stage 4', EXAM_OPS.Length.circumference],
    ];
    for (const [fam, diff, stage, entry] of groups) {
        const clues = new Set();
        const wordings = new Set();
        for (let seed = 1; seed <= 400; seed++) {
            const q = entry.fn(mulberry32(seed), diff, { stage });
            if (!q || detect(q.clue) !== fam) continue;
            check(q, fam, `${fam} ${diff} seed ${seed}`);
            clues.add(q.clue);
            wordings.add(wordingOf(q.clue));
        }
        assert.ok(clues.size >= 12, `${fam} ${diff}: only ${clues.size} distinct questions`);
        assert.ok(wordings.size >= 6, `${fam} ${diff}: only ${wordings.size} wordings`);
    }
});

test('exam mensuration: variants reach generated worksheets, and every one recomputes from its clue', () => {
    const cases = [
        { subTopic: 'Volume', subOpsFilter: { Volume: ['composite-removed'] }, difficulty: 'Hard', stage: 'Stage 5', want: 'hole' },
        { subTopic: 'Volume', subOpsFilter: { Volume: ['cylinder'] }, difficulty: 'Hard', stage: 'Stage 4', want: 'rain' },
        { subTopic: 'Volume', subOpsFilter: { Volume: ['cylinder'] }, difficulty: 'Medium', stage: 'Stage 4', want: 'half-cylinder' },
        { subTopic: 'Area', subOpsFilter: { Area: ['surface-area'] }, difficulty: 'Hard', stage: 'Stage 5', want: 'litres' },
        { subTopic: 'Area', subOpsFilter: { Area: ['surface-area'] }, difficulty: 'Medium', stage: 'Stage 5', want: 'pool-mc' },
        { subTopic: 'Geometry', subOpsFilter: { Geometry: ['area-perimeter'] }, difficulty: 'Medium', stage: 'Stage 4', want: 'triangle' },
        { subTopic: 'Length', subOpsFilter: { Length: ['circumference'] }, difficulty: 'Hard', stage: 'Stage 4', want: 'tyre' },
        { subTopic: 'Volume', subOpsFilter: { Volume: ['capacity'] }, difficulty: 'Easy', stage: 'Stage 4', want: 'mm3' },
    ];
    for (const { want, ...spec } of cases) {
        let found = 0;
        for (let seed = 1; seed <= 150; seed++) {
            const qs = generateMathsQuestions({ ...spec, count: 10, seed, includePath: true });
            for (const q of qs) {
                if (detect(q.clue) !== want) continue;
                check(q, want, `${spec.subTopic}/${spec.difficulty} seed ${seed}`);
                found++;
            }
        }
        assert.ok(found > 5, `${spec.subTopic}/${spec.difficulty}: only ${found} ${want} questions`);
    }
});
