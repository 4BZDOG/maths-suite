// =============================================================
// test/preview-semantic.test.mjs — the preview draws {{concept}} / {{constraint}} cues
// by difficulty, and no longer colours command verbs by keyword.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatClue } from '../renderers/htmlUtils.js';

const CLUE = 'Find the {{concept:percentage decrease}} of $80$, {{constraint:to 2 d.p.}}.';

test('Easy: concept and constraint are both drawn', () => {
    const html = formatClue(CLUE, { difficulty: 'Easy' });
    assert.match(html, /<span class="sem-concept">percentage decrease<\/span>/);
    assert.match(html, /<strong class="sem-constraint">to 2 d\.p\.<\/strong>/);
});

test('Medium: concept fades to plain text, constraint stays bold', () => {
    const html = formatClue(CLUE, { difficulty: 'Medium' });
    assert.doesNotMatch(html, /sem-concept/);
    assert.match(html, /percentage decrease/);
    assert.match(html, /<strong class="sem-constraint">to 2 d\.p\.<\/strong>/);
});

test('Hard: neither cue is drawn, the words remain, and no keyword is bold', () => {
    const html = formatClue(CLUE, { difficulty: 'Hard' });
    assert.doesNotMatch(html, /sem-concept|sem-constraint|<strong/);
    assert.match(html, /percentage decrease/);
    assert.match(html, /to 2 d\.p\./);
});

test('a leading command verb and a keyword are bold at Easy and Medium, and plain at Hard', () => {
    const clue = 'Calculate: the area of the rectangle.';
    for (const difficulty of ['Easy', 'Medium']) {
        const html = formatClue(clue, { difficulty });
        assert.match(html, /<strong>Calculate<\/strong>: the <strong>area<\/strong> of the rectangle\./, difficulty);
    }
    assert.equal(formatClue(clue, { difficulty: 'Hard' }), 'Calculate: the area of the rectangle.');
    assert.doesNotMatch(formatClue(clue, { difficulty: 'Easy' }), /clue-verb/);
});

test('existing **bold** emphasis still renders in the preview', () => {
    const html = formatClue('Write the **simplest form** of $\\frac{2}{4}$.', { difficulty: 'Easy' });
    assert.match(html, /<strong>simplest form<\/strong>/);
});

test('a clue with no tags or keywords is unchanged by the difficulty argument', () => {
    assert.equal(formatClue('The value is $2^3$.', { difficulty: 'Hard' }), formatClue('The value is $2^3$.', { difficulty: 'Easy' }));
    // A keyword is bold at Easy but not at Hard, so there the difficulty does matter.
    assert.notEqual(formatClue('Evaluate $2^3$.', { difficulty: 'Hard' }), formatClue('Evaluate $2^3$.', { difficulty: 'Easy' }));
});
