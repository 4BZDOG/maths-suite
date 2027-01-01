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
    assert.equal(dropRepeatedSteps('$4x - 3x > 24$. $x > 24$. $x > 24$'), '$4x - 3x > 24$. $x > 24$');
    assert.equal(dropRepeatedSteps('$k = -2 - (1) = -3$, so $k = -3$.'), '$k = -2 - (1) = -3$.');
    assert.equal(dropRepeatedSteps('$x = \\ln 57$, so $x = \\ln 57 \\approx 4.04$'), '$x = \\ln 57 \\approx 4.04$');
    for (const s of ['$5 \\times 3 = 15$, $5 \\times 3 = 15$', '$2a = 6$, so $a = 3$', '$y = 2$. $x = 2$']) assert.equal(dropRepeatedSteps(s), s);
});

test('no generator puts a power or a subscript under a bar, which prints with a raw ^', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const root = new URL('../generators/', import.meta.url);
    for (const f of readdirSync(root, { recursive: true }).filter(f => f.endsWith('.js'))) {
        assert.doesNotMatch(readFileSync(new URL(f, root), 'utf8'), /overline\{[^{}]*[\^_]/, f);
    }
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
