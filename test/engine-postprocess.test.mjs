// Direct tests for the finishing pass in generators/engine/postprocess.js.
// Each case pins behaviour the dispatcher already relied on before the move (refactor step 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    clueUnit, settleAnswerUnit, tidyMath, endPunct, stateRounding, ROUNDING_TOPICS,
    applyStatedDp, alignWorkedDp, tagConstraints, anArticles, finishQuestion, isPrintableAnswer,
} from '../generators/engine/postprocess.js';

test('tidyMath drops a coefficient of 1 and turns "+ -" into "-"', () => {
    assert.equal(tidyMath('Simplify $1x + -3$'), 'Simplify $x - 3$');
    assert.equal(tidyMath('$1\\sqrt{5}$'), '$\\sqrt{5}$');
    assert.equal(tidyMath('$x - -4$'), '$x - (-4)$');
    assert.equal(tidyMath('$1(x + 2)$'), '$(x + 2)$');
    assert.equal(tidyMath('$11x$ and $0.1x$'), '$11x$ and $0.1x$');
    assert.equal(tidyMath('no maths 1x'), 'no maths 1x');
});

test('endPunct ends prose with a full stop but leaves maths-only lines and options alone', () => {
    assert.equal(endPunct('Round $4.7$ to the nearest whole number'), 'Round $4.7$ to the nearest whole number.');
    assert.equal(endPunct('Find the sum of $5.4$ and $3.17$'), 'Find the sum of $5.4$ and $3.17$.');
    assert.equal(endPunct('What is $3 + 4$?'), 'What is $3 + 4$?');
    assert.equal(endPunct('Evaluate:\n$-10 + 8$'), 'Evaluate:\n$-10 + 8$');
    assert.equal(endPunct('Pick one:\n(A) $2$\n(B) $3$'), 'Pick one:\n(A) $2$\n(B) $3$');
    assert.equal(endPunct('Find the volume (round to the nearest litre)'), 'Find the volume (round to the nearest litre).');
});

test('clueUnit finds the one unit outside the maths', () => {
    assert.equal(clueUnit('A rope is $12$ metres long. How long is half of it?'), 'm');
    assert.equal(clueUnit('Find the area in $\\text{cm²}$.'), 'cm²');
    assert.equal(clueUnit('A $3$ km walk and a $400$ m swim.'), null);
    assert.equal(clueUnit('Find $x$.'), null);
});

test('settleAnswerUnit adds the clue unit to a bare number only', () => {
    assert.equal(settleAnswerUnit('A rectangle is $4$ cm by $3$ cm. Find its perimeter.', '$14$'), '$14$ cm');
    assert.equal(settleAnswerUnit('Find the value of $x$ in cm.', '$4$ cm'), '$4$');
    assert.equal(settleAnswerUnit('Find the angle in a $5$ cm triangle.', '$40$'), '$40$');
    assert.equal(settleAnswerUnit('How many students are in $3$ m?', '$12$'), '$12$');
    assert.equal(settleAnswerUnit('Temperatures (°C): $4, 7, 9$. Find the mean.', '$6.7$'), '$6.7$°C');
    assert.equal(settleAnswerUnit('Prices (in dollars): $4, 6$. Find the mean.', '$5$'), '$\\$5$');
});

test('stateRounding adds an accuracy note to an unrounded decimal answer', () => {
    const q = (clue, answer, answerDisplay) => stateRounding({ clue, answer, answerDisplay });
    assert.equal(q('Find the length', 4.37).clue, 'Find the length. Give your answer to 2 decimal places.');
    assert.equal(q('Find the cost of $\\$3.20$ each', 6.4).clue,
        'Find the cost of $\\$3.20$ each. Give your answer to the nearest cent.');
    assert.equal(q('Convert 500 JPY', 3.5).clue, 'Convert 500 JPY. Give your answer to the nearest yen.');
    assert.equal(q('Round to 1 decimal place', 4.4).clue, 'Round to 1 decimal place');   // already stated
    assert.equal(q('Find the median of $3, 4$', 3.5).clue, 'Find the median of $3, 4$');  // exact
    assert.equal(q('Find the side', 7.07, '$5\\sqrt{2}$').clue, 'Find the side');          // surd
    assert.equal(q('Find the side', 7).clue, 'Find the side');                               // integer
    assert.ok(ROUNDING_TOPICS.includes('Trigonometry'));
});

test('applyStatedDp pads every plain number to the stated decimal places', () => {
    assert.equal(applyStatedDp('Give your answer to 1 d.p.', '$16$ cm'), '$16.0$ cm');
    assert.equal(applyStatedDp('correct to 2 decimal places', '$3.5$'), '$3.50$');
    assert.equal(applyStatedDp('to 2 decimal places', '$x^2 = 3.5$'), '$x^2 = 3.50$');
    assert.equal(applyStatedDp('Find the area.', '$3.5$'), '$3.5$');
});

test('alignWorkedDp makes the working end with the answer\'s decimals', () => {
    assert.equal(alignWorkedDp('$35 \\times 2.5 = 87.5$', '$87.50$'), '$35 \\times 2.5 = 87.50$');
    assert.equal(alignWorkedDp('$= 87.5$', '$90.00$'), '$= 87.5$');
    assert.equal(alignWorkedDp(null, '$1.0$'), null);
});

test('tagConstraints bolds an answer-form phrase only where the markup limits allow', () => {
    assert.equal(tagConstraints('Write the fraction twelve over sixteen from the recipe card in simplest form.'),
        'Write the fraction twelve over sixteen from the recipe card {{constraint:in simplest form}}.');
    assert.equal(tagConstraints('Make x the subject and write it in terms of the other letters given here.'),
        'Make x the subject and write it {{constraint:in terms of}} the other letters given here.');
    // A short clue still gets its one cue, but not a second: two tags may not be 30% of its words.
    assert.equal(tagConstraints('Write $0.75$ as a fraction in simplest form.'), 'Write $0.75$ as a fraction {{constraint:in simplest form}}.');
    assert.equal(tagConstraints('Round $3.456$ to 2 d.p.'), 'Round $3.456$ {{constraint:to 2 d.p.}}');
    assert.equal(tagConstraints('Write $3$ tenths as a decimal number.'), 'Write $3$ tenths {{constraint:as a decimal number}}.');
    // An escaped dollar sign in a money amount is not a maths delimiter.
    assert.equal(tagConstraints('A phone costs $\\$249$ plus GST. Find the total price, correct to the nearest cent.'),
        'A phone costs $\\$249$ plus GST. Find the total price, correct to {{constraint:the nearest cent}}.');
    // Inside a maths span: never tagged.
    assert.equal(tagConstraints('Simplify $\\text{in simplest form}$ for the class today please.'),
        'Simplify $\\text{in simplest form}$ for the class today please.');
});

test('anArticles writes "an" before eight, eleven and eighteen', () => {
    assert.equal(anArticles('A 8 cm rod and a $11$ m pole'), 'An 8 cm rod and an $11$ m pole');
    assert.equal(anArticles('a 110 cm rod and a 18-sided shape'), 'a 110 cm rod and an 18-sided shape');
});

test('finishQuestion runs the pass in order and returns the printed answer', () => {
    const { q, ans, displayStr } = finishQuestion(
        { clue: 'A rope is $1x$ metres long and costs $\\$4.37$', answer: 4.37, worked: '$= 4.37$' },
        'Financial Maths', 'any', 'Easy', null);
    // The note is added and tagged: the escaped dollar in $\\$4.37$ is a dollar sign, not a maths delimiter.
    assert.equal(q.clue, 'A rope is $x$ metres long and costs $\\$4.37$. Give your answer to {{constraint:the nearest cent}}.');
    assert.equal(ans, '4.37');
    assert.equal(displayStr, '4.37');
    // A topic outside ROUNDING_TOPICS gets no note.
    assert.equal(finishQuestion({ clue: 'Find it', answer: 2.5 }, 'Integers', 'any', 'Easy', null).q.clue, 'Find it.');
});

test('isPrintableAnswer rejects empty, infinite and over-long answers', () => {
    assert.ok(isPrintableAnswer('4', '$4$'));
    assert.ok(!isPrintableAnswer('', '$$'));
    assert.ok(!isPrintableAnswer('NaN', '$NaN$'));
    assert.ok(!isPrintableAnswer('-Infinity', 'x'));
    assert.ok(!isPrintableAnswer('1', 'x'.repeat(61)));
});
