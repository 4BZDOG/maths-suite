// =============================================================
// test/mcq-layout.test.mjs — pure layout helpers (renderers/questionLayout.js):
// MCQ option detection (2×2 grid vs one-per-line), answer-list splitting and
// splitting a plain number list in a clue into one maths span per item.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    parseMcqOptions, isMcqGrid, plainLength, splitAnswerList, isLongKeyAnswer,
    splitMathList, MCQ_GRID_MAX_CHARS,
} from '../renderers/questionLayout.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { mcq, mulberry32 } from '../generators/genUtils.js';

test('parseMcqOptions reads a genUtils.mcq clue back into stem + options', () => {
    const rng = mulberry32(7);
    const q = mcq(rng, 'Which is the largest?', ['$\\frac{3}{4}$', '0.7', '$45\\%$', '1']);
    const p = parseMcqOptions(q.clue);
    assert.ok(p, 'mcq clue should parse');
    assert.equal(p.stem, 'Which is the largest?');
    assert.deepEqual(p.options.map(o => o.letter), ['A', 'B', 'C', 'D']);
    // The options are a permutation of the originals, in display order.
    assert.deepEqual([...p.options.map(o => o.text)].sort(), ['$\\frac{3}{4}$', '$45\\%$', '0.7', '1'].sort());
});

test('parseMcqOptions rejects non-MCQ clues', () => {
    assert.equal(parseMcqOptions('Calculate $3 + 4$.'), null);
    assert.equal(parseMcqOptions('Solve:\n$x+1=2$'), null);
    // Wrong letter order.
    assert.equal(parseMcqOptions('Stem?\n(B) x\n(A) y\n(C) z\n(D) w'), null);
    // A single option is not multiple choice.
    assert.equal(parseMcqOptions('Stem?\n(A) x'), null);
    // Options with no stem.
    assert.equal(parseMcqOptions('(A) x\n(B) y\n(C) z\n(D) w'), null);
});

test('parseMcqOptions accepts two or three options', () => {
    assert.equal(parseMcqOptions('Which type?\n(A) Discrete\n(B) Continuous').options.length, 2);
    const p = parseMcqOptions('Which graph?\n(A) Column\n(B) Sector\n(C) Line');
    assert.equal(p.stem, 'Which graph?');
    assert.deepEqual(p.options.map(o => o.letter), ['A', 'B', 'C']);
});

test('parseMcqOptions keeps a multi-line stem intact', () => {
    const p = parseMcqOptions('Which equation?\n$y=2x$\n(A) a\n(B) b\n(C) c\n(D) d');
    assert.equal(p.stem, 'Which equation?\n$y=2x$');
    assert.equal(p.options.length, 4);
});

test('plainLength strips $, LaTeX commands and grouping braces', () => {
    assert.equal(plainLength('$\\frac{3}{4}$'), 2);
    assert.equal(plainLength('$45\\%$'), 3);
    assert.equal(plainLength('12 cm²'), 6);
    assert.equal(plainLength('$\\sqrt{2}$'), 1);
});

test('isMcqGrid: short options share a grid, long ones stay one per line', () => {
    const short = parseMcqOptions('Stem?\n(A) 3\n(B) 4\n(C) $\\frac{1}{2}$\n(D) 12 cm²');
    assert.equal(isMcqGrid(short), true);
    const longOpt = 'x'.repeat(MCQ_GRID_MAX_CHARS + 1);
    const long = parseMcqOptions(`Stem?\n(A) 3\n(B) ${longOpt}\n(C) 1\n(D) 2`);
    assert.equal(isMcqGrid(long), false);
    // Exactly at the threshold still fits.
    const edge = parseMcqOptions(`Stem?\n(A) ${'x'.repeat(MCQ_GRID_MAX_CHARS)}\n(B) 1\n(C) 1\n(D) 1`);
    assert.equal(isMcqGrid(edge), true);
    assert.equal(isMcqGrid(null), false);
});

test('splitAnswerList splits a top-level comma list into one maths span per item', () => {
    assert.deepEqual(
        splitAnswerList('$\\frac{2}{7}, 0.31, 45\\%, 1\\frac{1}{3}, 150\\%$'),
        ['$\\frac{2}{7}$', '$0.31$', '$45\\%$', '$1\\frac{1}{3}$', '$150\\%$'],
    );
});

test('splitAnswerList leaves commas inside braces alone and ignores non-lists', () => {
    assert.equal(splitAnswerList('$\\frac{1,2}{3}$'), null);
    assert.equal(splitAnswerList('$50\\%$'), null);
    assert.equal(splitAnswerList('(B) 3 cm'), null);
    assert.equal(splitAnswerList('$a$, $b$'), null);
    assert.equal(splitAnswerList(''), null);
    assert.deepEqual(splitAnswerList('$\\frac{1,2}{3}, 4$'), ['$\\frac{1,2}{3}$', '$4$']);
});

test('splitAnswerList keeps a thousands space and a bracketed pair whole', () => {
    assert.equal(splitAnswerList('$13\\,750\\text{ L}$'), null);
    assert.equal(splitAnswerList('$4\\,000\\,000\\text{ m}^2$'), null);
    assert.equal(splitAnswerList('$1 : 12\\,500$'), null);
    assert.equal(splitAnswerList('$(8, -1)$'), null);
    assert.equal(splitAnswerList('$\\{1, 2\\}$'), null);
    assert.deepEqual(splitAnswerList('$4\\,000, 15\\,656$'), ['$4\\,000$', '$15\\,656$']);
    assert.deepEqual(splitAnswerList('$x = 7,\\ y = 5$'), ['$x = 7$', '$\\ y = 5$']);
});

test('splitAnswerList never cuts a generated answer inside a command or a bracket', () => {
    const topics = ['Volume', 'Area', 'Whole Numbers', 'Addition and Subtraction', 'Linear Relationships'];
    let split = 0, large = 0;
    for (const topic of topics) {
        for (const stage of ['Stage 2', 'Stage 3', 'Stage 4']) {
            for (let seed = 1; seed <= 6; seed++) {
                const qs = generateMathsQuestions({ subTopic: topic, difficulty: 'Hard', count: 12, seed, stage, includePath: false });
                for (const q of qs) {
                    const ans = q.answerDisplay || q.answer;
                    if (String(ans).includes('\\,')) large++;
                    for (const part of splitAnswerList(ans) || []) {
                        split++;
                        assert.doesNotMatch(part, /(^|[^\\])(\\\\)*\\\$$/, `${topic}: "${ans}" left a lone backslash`);
                        assert.equal((part.match(/\(/g) || []).length, (part.match(/\)/g) || []).length, `${topic}: "${ans}" split inside brackets`);
                    }
                }
            }
        }
    }
    assert.ok(large > 0, `no answer with a thousands space was sampled (${split} parts)`);
});

test('isLongKeyAnswer: a five-item ordering list is long, a single value is not', () => {
    assert.equal(isLongKeyAnswer('$\\frac{2}{7}, 0.31, 45\\%, 1\\frac{1}{3}, 150\\%$'), true);
    assert.equal(isLongKeyAnswer('$50\\%$'), false);
});

test('splitMathList splits a plain number list into one maths span per item', () => {
    assert.deepEqual(
        splitMathList('$-10.1, 27.2, -3.1, 10.1, 19.6$'),
        ['$-10.1$', '$27.2$', '$-3.1$', '$10.1$', '$19.6$'],
    );
    assert.deepEqual(splitMathList('$4, ?, 9$'), ['$4$', '$?$', '$9$']);
    assert.deepEqual(splitMathList('$1\\,000, 2$'), ['$1\\,000$', '$2$']);
});

test('splitMathList leaves thousands separators, words and symbols alone', () => {
    assert.equal(splitMathList('$1,000$'), null);
    assert.equal(splitMathList('$1,000,000$'), null);
    assert.equal(splitMathList('$50\\%$'), null);
    assert.equal(splitMathList('$x, y$'), null);
    assert.equal(splitMathList('$\\frac{2}{7}, 3$'), null);
    assert.equal(splitMathList('$2, 3\\pi$'), null);
    assert.equal(splitMathList('$4$'), null);
    assert.equal(splitMathList('4, 5'), null);
    assert.equal(splitMathList('$4, 5$ cm'), null);
});
