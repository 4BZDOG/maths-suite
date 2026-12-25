// =============================================================
// test/topics/measurement-keys.test.mjs — Measurement & Space answer keys.
//
// The bold answer and working line must show what the question asks for:
//   - a "explain the mistake" question states the error and the correct length;
//   - a "convert both times" question shows the two 24-hour times;
//   - a "find x, then the perimeter" question shows x (with its unit) too.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen } from '../_helpers.mjs';

const SEEDS = 40;

test('Time (Hard): a mistake question names the error in the key', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Time', difficulty: 'Hard', count: 40, seed,
            subOpsFilter: { Time: ['duration'] } })) {
            if (!/(film|lesson) from .* lasts \$\d+\$ minutes\. Explain/.test(q.clue)) continue;
            checked++;
            const who = q.clue.startsWith('Sam') ? 'Sam' : 'Mia';
            assert.match(q.answerDisplay, new RegExp(`${who}'s answer is \\d+ min too (long|short)`),
                `seed${seed}: key does not name the error: ${q.answerDisplay}`);
            assert.match(q.worked, /correct length/, `seed${seed}: working line gives no correction: ${q.worked}`);
            const wrong = Number(q.clue.match(/lasts \$(\d+)\$ minutes/)[1]);
            const correct = Number(q.answer);
            assert.ok(q.answerDisplay.includes(`${Math.abs(wrong - correct)} min`),
                `seed${seed}: key gap does not match ${wrong} vs ${correct}`);
        }
    }
    assert.ok(checked > 40, `only ${checked} mistake questions`);
});

test('Time (Medium): the shift key shows both 24-hour times', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Time', difficulty: 'Medium', count: 40, seed,
            subOpsFilter: { Time: ['convert'] } })) {
            if (!/Convert both times to 24-hour time/.test(q.clue)) continue;
            checked++;
            assert.match(q.answerDisplay, /^\$\d{2}\{:\}\d{2}\$ to \$\d{2}\{:\}\d{2}\$; \$\d+\\text\{ min\}\$$/,
                `seed${seed}: key omits the 24-hour times: ${q.answerDisplay}`);
        }
    }
    assert.ok(checked > 20, `only ${checked} shift questions`);
});

test('Length (Hard): the L-shape key gives x with its unit, then the perimeter', () => {
    let checked = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
        for (const q of gen({ topic: 'Length', difficulty: 'Hard', count: 40, seed,
            subOpsFilter: { Length: ['perimeter'] } })) {
            if (!/clockwise/.test(q.clue) || !/Find \$x\$|Find the value of \$x\$|Work out \$x\$/.test(q.clue)) continue;
            checked++;
            assert.match(q.answerDisplay, /^\$x = \d+\\text\{ m\}\$; perimeter \$= \d+\\text\{ m\}\$$/,
                `seed${seed}: key omits x or its unit: ${q.answerDisplay}`);
        }
    }
    assert.ok(checked > 10, `only ${checked} L-shape questions with x`);
});
