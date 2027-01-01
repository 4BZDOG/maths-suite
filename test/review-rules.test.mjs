// Rules from the worksheet reviews: articles, repeated steps, units on answers, paired values and graph labels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { anArticles } from '../generators/engine/postprocess.js';
import { dropRepeatedSteps } from '../generators/genUtils.js';
import { readOff, unitIn } from '../generators/shared/senior.js';
import { graphName } from '../generators/shared/calcTex.js';
import { workedSegments } from '../core/worked.js';
import { buildPrims } from '../renderers/diagramPrims.js';
import { latexToText } from '../pdf/pdfHelpers.js';

test('a word that opens with a vowel sound takes "an", and a letter that names something is left alone', () => {
    assert.equal(anArticles('A exam starts at noon.'), 'An exam starts at noon.');
    assert.equal(anArticles('It holds a ice cube.'), 'It holds an ice cube.');
    for (const s of ['A and B are towns.', 'Use a once-only code.', 'Town A is 5 km away.', 'A one-to-one function']) assert.equal(anArticles(s), s);
});

test('a line that repeats the one above is dropped', () => {
    assert.equal(dropRepeatedSteps('$3a = 6$, so $a = 2$\n$a = 2$\n$b = 1$'), '$3a = 6$, so $a = 2$\n$b = 1$');
});

test('a value read from an axis carries the unit in its title', () => {
    assert.equal(unitIn('Age (years)'), ' years');
    assert.equal(unitIn('Test mark'), '');
    assert.match(readOff(45, 'Age (years)').answerDisplay, /45\$? years$/);
    assert.match(readOff(45, 'Postage ($)').answerDisplay, /\\\$45/);
});

test('two values of one letter stay on a line, and two statements do not', () => {
    const lines = (t) => workedSegments(t).map(s => s.text);
    assert.equal(lines('$x(x - 2) = 0$ at $x = 0$ and $x = 2$').length, 1);
    assert.equal(lines('$a = 2$ and $b = 3$').length, 2);
});

test('a shaded region names its boundary, and a graph its equation', () => {
    const shown = buildPrims({ type: 'normal-curve', shade: [{ from: 1.5 }] }).items.filter(i => i.t === 'text').map(i => String(i.s));
    assert.ok(shown.includes('1.5') && shown.includes('z') && !shown.includes('1'), shown.join(' '));
    assert.equal(graphName([0, 4, -1]), 'y = −x² + 4x');
    assert.equal(latexToText('Find $a \\text{ and } b$.').replace(/\s+/g, ' '), 'Find a and b.');
});
