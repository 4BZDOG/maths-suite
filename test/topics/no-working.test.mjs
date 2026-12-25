// =============================================================
// test/topics/no-working.test.mjs
//
// The data-classification op (Data Classification and Visualisation / data-type)
// comes in two forms, so a worksheet never asks a student to show working for a
// bare choice:
//   - multiple choice (mcq): answer is a letter, the clue has "(A) …" "(B) …"
//     lines, and the question carries noWorking: true;
//   - classification plus a reason: the clue asks "… Give a reason.", the answer is
//     "<Classification>: <short model reason>" (at most 60 characters), and the
//     question has no noWorking (the working area stays).
// The classification itself is recomputed from the item named in the clue.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, DIFFS, checkStructure } from '../_helpers.mjs';

const TOPIC = 'Data Classification and Visualisation';
const OP = 'data-type';
const SEEDS = 60;

function questionsFor(diff) {
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: TOPIC, difficulty: diff, count: 12, seed, subOpsFilter: { [TOPIC]: [OP] } })) {
            checkStructure(q, `${diff}/seed${seed}`, assert);
            out.push({ q, seed });
        }
    }
    return out;
}

const isMcq = q => /\n\([A-D]\) /.test(q.clue);

for (const diff of DIFFS) {
    test(`data-type ${diff}: both the multiple-choice and the reason form appear`, () => {
        const qs = questionsFor(diff).map(({ q }) => q);
        assert.ok(qs.some(isMcq), `${diff}: no multiple-choice question`);
        assert.ok(qs.some(q => !isMcq(q)), `${diff}: no classification-with-reason question`);
    });

    test(`data-type ${diff}: multiple choice is noWorking, with the correct option as the answer`, () => {
        let checked = 0;
        for (const { q, seed } of questionsFor(diff)) {
            if (!isMcq(q)) continue;
            const label = `${diff}/seed${seed}: ${q.clue}`;
            assert.equal(q.noWorking, true, `${label}: MCQ must set noWorking`);
            assert.match(q.answer, /^[A-D]$/, `${label}: answer must be a letter`);
            const options = [...q.clue.matchAll(/^\(([A-D])\) (.+)$/gm)].map(m => [m[1], m[2]]);
            // Easy and Medium give two options; Hard gives three types of data, or four things to choose from.
            assert.equal(options.length, diff !== 'Hard' ? 2 : /example of/.test(q.clue) ? 4 : 3, `${label}: options`);
            const chosen = options.find(([letter]) => letter === q.answer);
            assert.ok(chosen, `${label}: answer ${q.answer} is not one of the options`);
            assert.equal(q.answerDisplay, `(${q.answer}) ${chosen[1]}`, `${label}: answerDisplay mismatch`);
            checked++;
        }
        assert.ok(checked > 40, `${diff}: only ${checked} multiple-choice questions checked`);
    });

    test(`data-type ${diff}: reason form has no noWorking, and its answer gives the classification and a reason`, () => {
        let checked = 0;
        for (const { q, seed } of questionsFor(diff)) {
            if (isMcq(q)) continue;
            const label = `${diff}/seed${seed}: ${q.clue}`;
            assert.ok(!('noWorking' in q) || q.noWorking !== true, `${label}: reason form must keep the working area`);
            if (/which is continuous\?$/.test(q.clue)) continue;   // two items to sort: data-viz.test.mjs
            assert.match(q.clue, /[Gg]ive a reason\.$|^\w+ plans .*Explain why/, `${label}: clue must ask for a reason`);
            assert.match(q.answer, /^(Categorical|Numerical|Discrete|Continuous): .+\.$/, `${label}: answer shape`);
            assert.ok(String(q.answerDisplay).length <= 60, `${label}: answerDisplay over 60 characters`);
            assert.ok(q.worked && !q.worked.includes('\n'), `${label}: one-line worked`);
            checked++;
        }
        assert.ok(checked > 40, `${diff}: only ${checked} reason questions checked`);
    });
}

test('noWorking questions always carry a one-line worked solution', () => {
    for (const diff of DIFFS) {
        for (const { q } of questionsFor(diff)) {
            if (q.noWorking !== true) continue;
            assert.ok(q.worked && !q.worked.includes('\n'), `${diff}: noWorking question without a one-line worked: ${q.clue}`);
        }
    }
});
