// =============================================================
// test/topics/worked-remaining.test.mjs — every generated question carries a
// `worked` solution (shown in the answer key when "Show worked solutions" is
// ticked). Covers every sub-op at every difficulty, Stage 5 where it applies.
// Where the answer is a plain number, the worked solution must contain it.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../../generators/mathsQuestionGen.js';
import { primaryStagesOf } from '../_helpers.mjs';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const SEEDS = [977, 1954, 2931, 3908, 4885, 5862];
const S5_TOPICS = ['Trigonometry', 'Non-linear Relationships',
    'Properties of Geometrical Figures', 'Variation & Rates of Change'];
// Surd answers: the Hard hypotenuse asks for the answer "as a surd", so `answer` holds the
// decimal of √65 while the worked line gives the exact surd. Only the numeric check is skipped.
const SURD_ANSWER = new Set(["Pythagoras' Theorem / hypotenuse"]);

const secondaryStageFor = (topic, op) =>
    (op.stages && !op.stages.includes('Stage 4')) || S5_TOPICS.includes(topic) ? 'Stage 5' : 'Stage 4';
// A primary op is checked in each primary stage it is offered in: its numbers change by stage.
const stagesFor = (topic, op) => {
    const primary = primaryStagesOf(op);
    return primary.length ? primary : [secondaryStageFor(topic, op)];
};

const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;
// Numbers written in the worked text, with LaTeX/thousands spacing removed (1\,200 and 1,200 read as 1200).
const numbersIn = (text) => {
    const plain = text.replace(/\\[,; ]/g, '').replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
    return [...plain.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
};
// The answer is reached when some number in the worked text equals it at the answer's precision.
const reachesAnswer = (worked, answer) => {
    const ans = Number(answer);
    const dp = (answer.split('.')[1] || '').length;
    const tol = dp > 0 ? 0.5 * 10 ** -dp + 1e-9 : 1e-9;
    return numbersIn(worked).some(v => Math.abs(v - ans) <= tol);
};

for (const [topic, ops] of Object.entries(SUB_OPS)) {
    for (const op of ops) {
        const label = `${topic} / ${op.key}`;
        for (const diff of DIFFS) {
            test(`${label} / ${diff}: every question has a worked solution`, () => {
                for (const seed of SEEDS) for (const stage of stagesFor(topic, op)) {
                    const qs = generateMathsQuestions({
                        subTopic: topic, subOpsFilter: { [topic]: [op.key] }, difficulty: diff,
                        count: 12, seed, stage, includePath: true,
                    });
                    assert.ok(qs.length > 0, `no questions for seed ${seed} in ${stage}`);
                    for (const q of qs) {
                        assert.equal(typeof q.worked, 'string', `no worked solution for clue: ${q.clue}`);
                        assert.ok(q.worked.trim().length > 0, `empty worked solution for clue: ${q.clue}`);
                        assert.doesNotMatch(q.worked, /undefined|NaN/, `bad worked text: ${q.worked}`);
                        if (!SURD_ANSWER.has(label) && PLAIN_NUMBER.test(String(q.answer))) {
                            assert.ok(reachesAnswer(q.worked, String(q.answer)),
                                `worked solution does not reach the answer ${q.answer}: ${q.worked}`);
                        }
                    }
                }
            });
        }
    }
}
