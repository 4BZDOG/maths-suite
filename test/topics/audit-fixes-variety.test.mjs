// =============================================================
// test/topics/audit-fixes-variety.test.mjs
// Answer variety for five cells flagged by the content audit. Each cell is
// generated for 30 seeds x 12 questions (Stage 5, includePath true, the same
// call shape as difficulty-coverage.test.mjs), then:
//   - the most common answer's share and the distinct-answer count are checked;
//   - the answers are recomputed from the numbers quoted in the clue text.
//   1. Trigonometry find-angle Easy/Medium: no answer above 15%, >= 12 distinct.
//   2. Trigonometry trig-3d Hard: no answer above 15%.
//   3. Indices divisibility Easy/Medium: Yes between 40% and 60%.
//   4. Rounding measurement-error Easy: >= 8 distinct answers.
//   5. Non-linear identify-graph Easy/Medium/Hard: no graph type above 35%.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { answerWord } from '../_helpers.mjs';

const SEEDS = Array.from({ length: 30 }, (_, i) => (i + 1) * 7919);
const COUNT = 12;
const RAD = 180 / Math.PI;

// Same quiet-generation pattern as difficulty-coverage.test.mjs (the generator
// logs and skips failing attempts).
function questionsFor(topic, key, difficulty) {
    const out = [];
    const realError = console.error;
    console.error = () => {};
    try {
        for (const seed of SEEDS) {
            const qs = generateMathsQuestions({
                subTopic: topic,
                subOpsFilter: { [topic]: [key] },
                difficulty,
                count: COUNT,
                seed,
                stage: 'Stage 5',
                includePath: true,
            });
            assert.equal(qs.length, COUNT, `${key}/${difficulty} seed ${seed}: ${qs.length} questions`);
            out.push(...qs);
        }
    } finally {
        console.error = realError;
    }
    assert.equal(out.length, SEEDS.length * COUNT);
    return out;
}

function answerCounts(qs) {
    const counts = new Map();
    for (const q of qs) counts.set(q.answer, (counts.get(q.answer) ?? 0) + 1);
    return counts;
}

function maxShare(qs) {
    const counts = answerCounts(qs);
    return Math.max(...counts.values()) / qs.length;
}

// Numbers quoted as $n$ or $= n$ in a clue, in order.
const quoted = (clue) => [...clue.matchAll(/\$(?:=\s*)?(\d+(?:\.\d+)?)\$/g)].map(m => Number(m[1]));

// ---------------------------------------------------------------
// 1. find-angle Easy and Medium
// ---------------------------------------------------------------
for (const difficulty of ['Easy', 'Medium']) {
    test(`find-angle ${difficulty}: no answer above 15%, at least 12 distinct answers`, () => {
        const qs = questionsFor('Trigonometry', 'find-angle', difficulty);
        const share = maxShare(qs);
        assert.ok(share <= 0.15, `find-angle ${difficulty}: top answer share ${(share * 100).toFixed(1)}%`);
        const distinct = answerCounts(qs).size;
        assert.ok(distinct >= 12, `find-angle ${difficulty}: only ${distinct} distinct answers`);
    });

    test(`find-angle ${difficulty}: each answer recomputes from the clue's sides`, () => {
        for (const q of questionsFor('Trigonometry', 'find-angle', difficulty)) {
            const [x, y] = quoted(q.clue);
            let expected;
            if (!/hypotenuse/.test(q.clue)) {
                expected = Math.atan2(x, y) * RAD;                 // tan: opposite, adjacent (or legs)
            } else if (/\b(sides|legs)\b/.test(q.clue)) {
                // Easy: all three sides given (adjacent and opposite quoted first): tan
                const [adj, opp] = quoted(q.clue);
                expected = Math.atan2(opp, adj) * RAD;
            } else if (/opposite/.test(q.clue)) {
                expected = Math.asin(x / y) * RAD;                 // sin: opposite, hypotenuse
            } else if (/adjacent/.test(q.clue)) {
                expected = Math.acos(x / y) * RAD;                 // cos: adjacent, hypotenuse
            } else {
                assert.fail(`find-angle ${difficulty}: unrecognised clue "${q.clue}"`);
            }
            // degrees and minutes (exam variant, D°MM′) or decimal degrees
            const dm = q.answer.match(/^(\d+)°(\d{2})′$/);
            const got = dm ? Number(dm[1]) + Number(dm[2]) / 60 : Number(q.answer.replace('°', ''));
            assert.ok(Math.abs(got - expected) < 0.051,
                `find-angle ${difficulty}: "${q.clue}" answered ${q.answer}, expected ${expected.toFixed(2)}`);
        }
    });
}

// ---------------------------------------------------------------
// 2. trig-3d Hard
// ---------------------------------------------------------------
test('trig-3d Hard: no answer above 15%', () => {
    const qs = questionsFor('Trigonometry', 'trig-3d', 'Hard');
    const share = maxShare(qs);
    assert.ok(share <= 0.15, `trig-3d Hard: top answer share ${(share * 100).toFixed(1)}%`);
});

test('trig-3d Hard: each answer recomputes from base sides and body diagonal', () => {
    for (const q of questionsFor('Trigonometry', 'trig-3d', 'Hard')) {
        const [l, w, D] = quoted(q.clue);
        const h = Math.sqrt(D * D - l * l - w * w);
        assert.ok(Number.isInteger(h), `trig-3d Hard: height ${h} not whole in "${q.clue}"`);
        const expected = Math.round(Math.atan2(h, Math.sqrt(l * l + w * w)) * RAD);
        assert.equal(Number(q.answer), expected, `trig-3d Hard: "${q.clue}" answered ${q.answer}`);
    }
});

// ---------------------------------------------------------------
// 3. divisibility Easy and Medium
// ---------------------------------------------------------------
for (const difficulty of ['Easy', 'Medium']) {
    test(`divisibility ${difficulty}: Yes and No each between 40% and 60%`, () => {
        const qs = questionsFor('Indices', 'divisibility', difficulty).filter(q => /^(Yes|No)$/.test(q.answer));
        assert.ok(qs.length > 80, `only ${qs.length} yes or no questions`);
        const yes = qs.filter(q => q.answer === 'Yes').length / qs.length;
        assert.ok(yes >= 0.4 && yes <= 0.6, `divisibility ${difficulty}: Yes share ${(yes * 100).toFixed(1)}%`);
    });

    test(`divisibility ${difficulty}: each Yes/No recomputes from the clue`, () => {
        for (const q of questionsFor('Indices', 'divisibility', difficulty).filter(x => /^(?:Is|Without dividing, is) \$\d+\$ divisible by/.test(x.clue))) {
            const [n, d] = quoted(q.clue);
            assert.equal(q.answer, n % d === 0 ? 'Yes' : 'No', `divisibility: "${q.clue}" answered ${q.answer}`);
        }
    });
}

// ---------------------------------------------------------------
// 4. measurement-error Easy
// ---------------------------------------------------------------
test('measurement-error Easy: at least 8 distinct answers', () => {
    const qs = questionsFor('Rounding', 'measurement-error', 'Easy');
    const distinct = answerCounts(qs).size;
    assert.ok(distinct >= 8, `measurement-error Easy: only ${distinct} distinct answers`);
});

test('measurement-error Easy: absolute error is half the stated precision, and the value fits it', () => {
    for (const q of questionsFor('Rounding', 'measurement-error', 'Easy')) {
        const measured = Number(q.clue.match(/\$(\d+(?:\.\d+)?)\\text/)[1]);
        const p = /nearest whole unit/.test(q.clue) ? 1 : Number(q.clue.match(/nearest (\d+(?:\.\d+)?)/)[1]);
        assert.ok(Math.abs(measured / p - Math.round(measured / p)) < 1e-6,
            `measurement-error: ${measured} is not a multiple of ${p} in "${q.clue}"`);
        assert.equal(Number(q.answer), p / 2, `measurement-error: "${q.clue}" answered ${q.answer}`);
    }
});

// ---------------------------------------------------------------
// 5. identify-graph (Core: three types) Easy, Medium and Hard. A fair share is 33%, so the
//    guard allows sampling noise up to 40%; the old 35% was set for four types.
// ---------------------------------------------------------------
for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    test(`identify-graph ${difficulty}: no graph type above 40%`, () => {
        const qs = questionsFor('Non-linear Relationships', 'identify-graph', difficulty);
        const share = maxShare(qs);
        assert.ok(share <= 0.40, `identify-graph ${difficulty}: top type share ${(share * 100).toFixed(1)}%`);
    });
}

test('identify-graph: straight-line answers are exactly the y = mx + c equations', () => {
    let lines = 0;
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        for (const q of questionsFor('Non-linear Relationships', 'identify-graph', difficulty)) {
            // Hard is multiple choice (answer is a letter) and Medium gives points; both are checked in
            // test/topics/stage5-split-ops.test.mjs. This test covers the Easy equations.
            if (/\(A\) /.test(q.clue)) continue;
            const eq = q.clue.match(/\$([^$]+)\$/)?.[1];
            if (!eq || !/^y = /.test(eq)) continue;
            const isLine = /^y = -?\d*x( [+-] \d+)?$/.test(eq);
            assert.equal(answerWord(q) === 'straight line', isLine, `identify-graph: "${eq}" answered ${q.answer}`);
            if (isLine) lines++;
        }
    }
    assert.ok(lines > 0, 'identify-graph: no straight-line questions generated');
});
