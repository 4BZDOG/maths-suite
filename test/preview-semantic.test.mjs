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

test('Hard: neither cue is drawn; the words remain, and the keywords stay bold', () => {
    const html = formatClue(CLUE, { difficulty: 'Hard' });
    assert.doesNotMatch(html, /sem-concept|sem-constraint/);
    // "percentage decrease" is a keyword (bold at every level); "to 2 d.p." is a constraint and fades.
    assert.match(html, /<strong>percentage decrease<\/strong>/);
    assert.match(html, /to 2 d\.p\./);
    assert.doesNotMatch(html, /<strong>to 2/);
});

test('a leading command verb and a keyword are bold, as keywords, at every difficulty', () => {
    const clue = 'Calculate: the area of the rectangle.';
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        const html = formatClue(clue, { difficulty });
        assert.match(html, /<strong>Calculate<\/strong>: the <strong>area<\/strong> of the rectangle\./, difficulty);
    }
    assert.doesNotMatch(formatClue(clue, { difficulty: 'Easy' }), /clue-verb/);
});

test('existing **bold** emphasis still renders in the preview', () => {
    const html = formatClue('Write the **simplest form** of $\\frac{2}{4}$.', { difficulty: 'Easy' });
    assert.match(html, /<strong>simplest form<\/strong>/);
});

test('a clue with no tags is unchanged by the difficulty argument', () => {
    assert.equal(formatClue('Evaluate $2^3$.', { difficulty: 'Hard' }), formatClue('Evaluate $2^3$.', { difficulty: 'Easy' }));
});
