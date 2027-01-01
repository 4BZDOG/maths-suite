// How numbers, units and steps print: grouped thousands, kept decimal places, and lines that break between steps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { trueMinus } from '../core/minus.js';
import { glue, pieces, ungluedText } from '../pdf/pdfWrap.js';
import { alignWorkedDp, groupThousands, padStatedDp } from '../generators/engine/postprocess.js';

test('a minus sign in a diagram is a true minus, and a hyphen in a word stays', () => {
    assert.equal(trueMinus('-3'), '−3');
    assert.equal(trueMinus('x-axis'), 'x-axis');
});

test('thousands are grouped in words and in maths, and years are not', () => {
    assert.equal(groupThousands('$480 \\times 1008 = 483840$'), '$480 \\times 1\\,008 = 483\\,840$');
    assert.match(groupThousands('In 2026 it cost $\\$20000$.'), /In 2026 .*20\\,000/);
});

test('the decimal places asked for are kept, in the answer and at the end of the working', () => {
    assert.equal(padStatedDp('Find it to four decimal places.', '$0.352$'), '$0.3520$');
    assert.equal(alignWorkedDp('$1940 \\div 100 = 1018.5$', '$\\$1\\,018.50$'), '$1940 \\div 100 = 1018.50$');
    assert.equal(alignWorkedDp('The next digit is $0$ ($< 5$, round down)', '$5.0$'), 'The next digit is $0$ ($< 5$, round down)', 'a 5 that is not the answer');
});

test('a line breaks after an operator, and never inside a number or before its unit', () => {
    const width = (n) => (t) => ungluedText(t).length <= n;
    assert.equal(glue('12 000 m').split(' ').length, 1);
    for (const p of glue('A = 3 000 cm + 250 cm').split(' ').flatMap(t => pieces(t, width(12)))) assert.doesNotMatch(ungluedText(p), /^\s*(?:000|cm)\b|[^\s]\s=$/);
});
