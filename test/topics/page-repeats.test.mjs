// =============================================================
// test/topics/page-repeats.test.mjs
// No page may ask the same maths twice. For every topic x sub-op x difficulty
// allowed in Stage 4 and Stage 5 (Path on), a 12-question page is generated
// for five seeds. Two questions repeat when they share a maths key (see
// generators/repeatKey.js) and the same answer. Single-option pages used to
// repeat things like "Evaluate $5^0$" and "Find the value of $5^0$".
//
// ALLOW lists the only exceptions. Each entry needs a reason; an entry is for
// an option that cannot make 12 distinct questions at that difficulty.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS, generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { isSubOpAllowed } from '../../generators/subOps.js';
import { repeatKey, mathsKey, answerIdentity } from '../../generators/repeatKey.js';
import { DIFFS } from '../_helpers.mjs';
import { STAGE_IDS } from '../../core/stages.js';

const SEEDS = [1, 2, 3, 4, 5].map(i => i * 7919);
const COUNT = 12;
const STAGES = STAGE_IDS;

// Exceptions, keyed "stage / topic / sub-op / difficulty". Keep this list short.
const ALLOW = new Map([
    // 'Stage 4 / Topic / op-key / Easy': 'one-line reason',
]);

// Enumerate allowed options with the same predicate the dispatcher uses.
// explicit=true so Stage 4 review ops count as allowed in Stage 5.
const CASES = [];
for (const stage of STAGES) {
    for (const topic of Object.keys(SUB_OPS)) {
        for (const op of SUB_OPS[topic]) {
            if (!isSubOpAllowed(op, stage, true, true)) continue;
            for (const difficulty of DIFFS) {
                CASES.push({ stage, topic, key: op.key, difficulty });
            }
        }
    }
}

function generateQuietly(opts) {
    const realError = console.error;
    console.error = () => {};
    try {
        return generateMathsQuestions(opts);
    } finally {
        console.error = realError;
    }
}

// Every repeated pair on a page, as [first, second] question objects.
function findRepeats(qs) {
    const seen = new Map();
    const pairs = [];
    for (const q of qs) {
        const k = repeatKey(q);
        if (k == null) continue;
        if (seen.has(k)) pairs.push([seen.get(k), q]);
        else seen.set(k, q);
    }
    return pairs;
}

for (const { stage, topic, key, difficulty } of CASES) {
    const label = `${stage} / ${topic} / ${key} / ${difficulty}`;
    test(`no repeated maths on a page: ${label}`, () => {
        if (ALLOW.has(label)) return;
        const failures = [];
        for (const seed of SEEDS) {
            const qs = generateQuietly({
                subTopic: topic,
                subOpsFilter: { [topic]: [key] },
                difficulty,
                count: COUNT,
                seed,
                stage,
                includePath: true,
            });
            for (const [a, b] of findRepeats(qs)) {
                failures.push(
                    `${label} / seed ${seed}: maths key "${mathsKey(a)}" repeated\n` +
                    `      1: ${a.clue.replace(/\n/g, ' ⏎ ')}\n` +
                    `      2: ${b.clue.replace(/\n/g, ' ⏎ ')}`);
            }
        }
        assert.equal(failures.length, 0,
            `${failures.length} repeated pair(s):\n    ${failures.join('\n    ')}`);
    });
}

// The helper is shared with the dispatcher; pin its basic behaviour here.
test('repeat key: identical maths with the same answer is a repeat; different answers are not', () => {
    const a = { clue: 'Evaluate $5^0$', answer: '1' };
    const b = { clue: 'Find the value of $5^0$', answer: '1' };
    const c = { clue: 'Find the value of $5^0$', answer: '5' };
    assert.equal(repeatKey(a), repeatKey(b));
    assert.notEqual(repeatKey(a), repeatKey(c));
    assert.equal(repeatKey({ clue: 'Which is larger?', answer: 'A' }), null);
});

test('repeat key: multiple choice compares the correct option text, not the letter', () => {
    const q1 = { clue: 'Pick one\n(A) $2$\n(B) $3$', answer: 'A', answerDisplay: '(A) $2$' };
    const q2 = { clue: 'Pick one\n(A) $3$\n(B) $2$', answer: 'B', answerDisplay: '(B) $2$' };
    assert.equal(answerIdentity(q1), answerIdentity(q2));
});
