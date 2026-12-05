// =============================================================
// test/topics/money-format.test.mjs — money clues and money answers.
//
// A clue that shows dollars (a literal \$ in the clue) must:
//   - show any cents to 2 d.p. in the clue ("$\$8.10", never "$\$8.1"), and
//   - give a dollar answer in the key ("$14.40"), never a bare number or 1 d.p.
// Whole-dollar answers may stay whole ("$1200"). Integers/directed-context is
// excluded: its "a profit of $12" is a directed number, not money.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, DIFFS, STAGE4_TOPICS, STAGE5_TOPICS } from '../_helpers.mjs';

const CLUE_CENTS = /\\\$\s*\d+\.(\d+)/g;        // "$\$8.1" → group "1"
const KEY_MONEY  = /^\$\\?\$?\d+(\.\d{2})?\$?$/; // "$14.40", "$1200", "$6.00", and "$\$6.00$" (maths form)
const AMOUNT     = /^\$?\\?\$?-?\d+(\.\d+)?\$?$/; // a bare or dollar-marked number (not a ratio, %, or unit)

test('Money: clue amounts show cents to 2 d.p. and money answers carry $ and 2 d.p.', () => {
    let checked = 0;
    const topics = [
        ...STAGE4_TOPICS.map(t => ({ t, run: gen })),
        ...STAGE5_TOPICS.map(t => ({ t, run: genStage5 })),
    ];
    for (const { t, run } of topics) {
        for (const diff of DIFFS) {
            for (let seed = 1; seed <= 30; seed++) {
                for (const q of run({ topic: t, difficulty: diff, count: 12, seed })) {
                    if (!q.clue.includes('\\$') || /directed number/i.test(q.clue)) continue;
                    const where = `${t}/${diff}/seed ${seed}: ${q.clue}`;
                    for (const m of q.clue.matchAll(CLUE_CENTS)) {
                        assert.equal(m[1].length, 2, `clue money not 2 d.p. — ${where}`);
                    }
                    const key = String(q.answerDisplay ?? q.answer).trim();
                    // Only plain amounts are dollar answers; ratios, percentages and other units
                    // ("50%", "1 : 4", "91 JPY") are left alone.
                    if (!AMOUNT.test(key)) continue;
                    checked++;
                    assert.match(key, KEY_MONEY, `money answer "${key}" is not "$" + 2 d.p. (or whole) — ${where}`);
                }
            }
        }
    }
    assert.ok(checked > 100, `expected many money questions, saw ${checked}`);
});
