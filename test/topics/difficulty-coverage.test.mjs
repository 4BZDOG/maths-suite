// =============================================================
// test/topics/difficulty-coverage.test.mjs
// Pins every sub-op x difficulty pair. Most existing tests generate at
// difficulty "All", so an option that yields nothing at one level goes
// unnoticed. Sections:
//   A) every topic / sub-op / difficulty fills at least MIN_FILL of a
//      12-question page, all tagged with the requested difficulty, for five
//      fixed seeds;
//   B) feature checks: specific wording shows up across ~40 seeds;
//   C) the original generator alone (exam-variant layer removed).
// Section C is last: it mutates EXAM_OPS and restores it before returning.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS, generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { EXAM_OPS } from '../../generators/exam/index.js';
import { DIFFS, STAGE5_TOPICS, primaryStagesOf } from '../_helpers.mjs';

const SEEDS = [1, 2, 3, 4, 5].map(i => i * 7919);
const FEATURE_SEEDS = Array.from({ length: 40 }, (_, i) => (i + 1) * 7919);
const COUNT = 12;
// A page allows at most 3 questions per clue shape (digits wildcarded), so an
// option with one or two wordings fills only 3-6 of 12. Each option must fill
// at least MIN_FILL of a 12-question page at every difficulty.
const MIN_FILL = 10;

// Stage for a single sub-op: Stage 5 for Stage 5 topics, or for an op whose
// `stages` excludes Stage 4; otherwise Stage 4.
function stageFor(topic, key) {
    if (STAGE5_TOPICS.includes(topic)) return 'Stage 5';
    const op = SUB_OPS[topic].find(o => o.key === key);
    return op?.stages && !op.stages.includes('Stage 4') ? 'Stage 5' : 'Stage 4';
}

// Generate with console.error muted. The generator logs and skips failing
// attempts, so the captured errors are returned for use in failure messages.
function generateQuietly(opts) {
    const errors = [];
    const realError = console.error;
    console.error = (...args) => { errors.push(args.map(String).join(' ')); };
    try {
        return { qs: generateMathsQuestions(opts), errors };
    } finally {
        console.error = realError;
    }
}

function genFor({ topic, keys, difficulty, seed, stage }) {
    return generateQuietly({
        subTopic: topic,
        subOpsFilter: { [topic]: keys },
        difficulty,
        count: COUNT,
        seed,
        stage,
        includePath: true,
    });
}

// All clues produced by one sub-op set at one difficulty, across seeds.
function cluesFor({ topic, keys, difficulty, stage, seeds = FEATURE_SEEDS }) {
    const clues = [];
    for (const seed of seeds) {
        clues.push(...genFor({ topic, keys, difficulty, seed, stage }).qs.map(q => q.clue));
    }
    return clues;
}

function assertSomeClue(clues, re, label) {
    assert.ok(clues.length > 0, `${label}: no questions generated`);
    assert.ok(clues.some(c => re.test(c)),
        `${label}: no clue matched ${re} (of ${clues.length}); sample: ${clues.slice(0, 3).join(' | ')}`);
}

// ---------------------------------------------------------------
// A) Every topic x sub-op x difficulty fills a page for every seed.
// ---------------------------------------------------------------
for (const topic of Object.keys(SUB_OPS)) {
    test(`A: every ${topic} sub-op fills a page at Easy, Medium and Hard`, () => {
        const failures = [];
        for (const op of SUB_OPS[topic]) for (const stage of (primaryStagesOf(op).length ? primaryStagesOf(op) : [stageFor(topic, op.key)])) {
            for (const difficulty of DIFFS) {
                for (const seed of SEEDS) {
                    const { qs, errors } = genFor({ topic, keys: [op.key], difficulty, seed, stage });
                    const wrong = qs.filter(q => q.difficulty !== difficulty).length;
                    if (qs.length >= MIN_FILL && wrong === 0) continue;
                    const why = qs.length < MIN_FILL
                        ? `only ${qs.length}/${COUNT} questions (needs more clue wordings?)`
                        : `${wrong} question(s) tagged with the wrong difficulty`;
                    const err = errors.length ? ` [${errors.length} error(s), first: ${errors[0].slice(0, 120)}]` : '';
                    failures.push(`${topic} / ${op.key} / ${difficulty} / seed ${seed} (${stage}): ${why}${err}`);
                }
            }
        }
        assert.equal(failures.length, 0,
            `${failures.length} failure(s) in ${topic}:\n  ${failures.join('\n  ')}`);
    });
}

// ---------------------------------------------------------------
// B) Feature checks: specific wording must appear somewhere in the output.
// ---------------------------------------------------------------
test('B: Trigonometry find-side / find-angle at Easy (Stage 5) includes a tan question', () => {
    const clues = cluesFor({
        topic: 'Trigonometry', keys: ['find-side', 'find-angle'],
        difficulty: 'Easy', stage: 'Stage 5',
    });
    assertSomeClue(clues, /\btan\b|tan/, 'Trigonometry find-side/find-angle Easy');
});

test('B: Statistics mode-range at Hard asks for the range', () => {
    const clues = cluesFor({ topic: 'Statistics', keys: ['mode-range'], difficulty: 'Hard', stage: 'Stage 4' });
    assertSomeClue(clues, /range/i, 'Statistics mode-range Hard');
});

for (const difficulty of ['Easy', 'Medium']) {
    test(`B: Financial Maths compound-interest at ${difficulty} mentions compound or interest`, () => {
        const clues = cluesFor({
            topic: 'Financial Maths', keys: ['compound-interest'], difficulty, stage: 'Stage 5',
        });
        assertSomeClue(clues, /compound|interest/i, `Financial Maths compound-interest ${difficulty}`);
    });

    test(`B: Geometry surface-area at ${difficulty} (Stage 5) includes a cylinder question`, () => {
        const clues = cluesFor({
            topic: 'Geometry', keys: ['surface-area'], difficulty, stage: 'Stage 5',
        });
        assertSomeClue(clues, /cylinder/i, `Geometry surface-area ${difficulty}`);
    });
}

test('B: Geometry angles at Hard includes a question that does not mention parallel lines', () => {
    const clues = cluesFor({ topic: 'Geometry', keys: ['angles'], difficulty: 'Hard', stage: 'Stage 4' });
    assert.ok(clues.length > 0, 'Geometry angles Hard: no questions generated');
    assert.ok(clues.some(c => !/parallel/i.test(c)),
        `Geometry angles Hard: every clue mentions "parallel" (of ${clues.length}); sample: ${clues.slice(0, 3).join(' | ')}`);
});

test('B: Geometry pythagoras at Easy produces questions', () => {
    const clues = cluesFor({ topic: 'Geometry', keys: ['pythagoras'], difficulty: 'Easy', stage: 'Stage 4' });
    assert.ok(clues.length > 0, 'Geometry pythagoras Easy: no questions generated');
});

// ---------------------------------------------------------------
// C) Original generator alone: remove every non-exclusive EXAM_OPS entry.
// Kept last because it mutates the shared EXAM_OPS table; each test
// restores it in a finally block.
// ---------------------------------------------------------------
function withoutExamVariants(fn) {
    const saved = {};
    for (const [topic, ops] of Object.entries(EXAM_OPS)) {
        saved[topic] = { ...ops };
        for (const [key, entry] of Object.entries(ops)) {
            if (!entry.exclusive) delete ops[key];
        }
    }
    try {
        // Sanity check: only exclusive (exam-only) entries may remain.
        const remaining = Object.values(EXAM_OPS).flatMap(ops => Object.values(ops));
        assert.ok(remaining.every(e => e.exclusive), 'withoutExamVariants: non-exclusive entry left in EXAM_OPS');
        return fn();
    } finally {
        // Restore in place (identity and key order) so the generator sees the originals.
        for (const [topic, ops] of Object.entries(saved)) {
            for (const key of Object.keys(EXAM_OPS[topic])) delete EXAM_OPS[topic][key];
            Object.assign(EXAM_OPS[topic], ops);
        }
    }
}

test('C: original generator, Integers divide at Easy produces questions for every seed', () => {
    withoutExamVariants(() => {
        for (const seed of SEEDS) {
            const { qs, errors } = genFor({ topic: 'Integers', keys: ['divide'], difficulty: 'Easy', seed, stage: 'Stage 4' });
            assert.ok(qs.length >= 1,
                `Integers divide Easy, seed ${seed}: 0 questions` +
                (errors.length ? ` [${errors.length} error(s), first: ${errors[0].slice(0, 120)}]` : ''));
        }
    });
});

test('C: original generator, Decimals multiply-divide at Medium includes division questions', () => {
    withoutExamVariants(() => {
        const clues = cluesFor({
            topic: 'Decimals', keys: ['multiply-divide'], difficulty: 'Medium', stage: 'Stage 4',
            seeds: Array.from({ length: 20 }, (_, i) => (i + 1) * 7919),
        });
        assertSomeClue(clues, /\\div|÷|divide|quotient/i, 'Decimals multiply-divide Medium (original generator)');
    });
});
