// =============================================================
// test/semantic-markup.test.mjs — {{concept:…}} and {{constraint:…}} markup.
//
// - parsing: plain and tagged segments; malformed markup throws
// - validation: tag count, span length, share of prompt words
// - difficulty fading: Easy both, Medium constraint only, Hard neither
// - HTML: concept spans and constraint strongs carry their classes; text is escaped
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    parseSemantic, plainText, validateSemantic, fadeForDifficulty, semanticHtml, pdfMarkup,
} from '../core/semanticMarkup.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

test('parses plain and tagged segments in order', () => {
    const segs = parseSemantic('Find the {{concept:percentage decrease}} of $80$, {{constraint:to 2 d.p.}}.');
    assert.deepEqual(segs.map(s => s.kind), ['plain', 'concept', 'plain', 'constraint', 'plain']);
    assert.equal(segs[1].text, 'percentage decrease');
    assert.equal(segs[3].text, 'to 2 d.p.');
});

test('plainText removes the tags and keeps their words', () => {
    assert.equal(plainText('Find the {{concept:mean}} of the data.'), 'Find the mean of the data.');
});

test('malformed markup is rejected', () => {
    assert.throws(() => parseSemantic('Find the {{concept:mean of the data.'), /unclosed or nested/);
    assert.throws(() => parseSemantic('A {{concept:outer {{constraint:inner}} }}'), /unclosed or nested/);
    assert.throws(() => parseSemantic('A {{colour:red}} word'), /unknown tag/);
    assert.throws(() => parseSemantic('A {{concept:}} word'), /empty/);
});

test('validate: clean prompt has no problems', () => {
    assert.deepEqual(validateSemantic('Find the {{concept:percentage decrease}} of $80$, to the nearest whole number.'), []);
});

test('validate: more than two tags is a problem', () => {
    const problems = validateSemantic('{{concept:mean}} and {{concept:median}} and {{constraint:to 2 d.p.}}');
    assert.ok(problems.some(p => /3 tags/.test(p)), problems.join('; '));
});

test('validate: a span longer than four words is a problem', () => {
    const problems = validateSemantic('Use the {{concept:one two three four five}} method on the data.');
    assert.ok(problems.some(p => /5 words/.test(p)), problems.join('; '));
});

test('validate: with two tags, tagged words must stay under 30% of the prompt', () => {
    const problems = validateSemantic('{{concept:mean}} {{constraint:to 2 d.p.}} of 1 2');
    assert.ok(problems.some(p => /%/.test(p)), problems.join('; '));
});

test('validate: one tag may be any share of a short prompt', () => {
    assert.deepEqual(validateSemantic('{{concept:mean median}} of 1 2'), []);
    assert.deepEqual(validateSemantic('Round $3.456$ {{constraint:to 2 d.p.}}'), []);
});

test('validate: malformed markup is reported, not thrown', () => {
    const problems = validateSemantic('Find {{concept:mean');
    assert.equal(problems.length, 1);
});

test('fading: Easy shows concept and constraint', () => {
    const kinds = fadeForDifficulty('Find the {{concept:mean}} {{constraint:to 2 d.p.}}', 'Easy').map(s => s.kind);
    assert.deepEqual(kinds, ['plain', 'concept', 'plain', 'constraint']);
});

test('fading: Medium strips the concept and keeps the constraint', () => {
    const kinds = fadeForDifficulty('Find the {{concept:mean}} {{constraint:to 2 d.p.}}', 'Medium').map(s => s.kind);
    assert.deepEqual(kinds, ['plain', 'plain', 'plain', 'constraint']);
});

test('fading: Hard strips both', () => {
    const kinds = fadeForDifficulty('Find the {{concept:mean}} {{constraint:to 2 d.p.}}', 'Hard').map(s => s.kind);
    assert.ok(kinds.every(k => k === 'plain'), kinds.join(','));
});

test('HTML: classes on tagged spans, escaped text, no tags left', () => {
    const html = semanticHtml('A & B: {{concept:mean}} {{constraint:<2 d.p.>}}', 'Easy', esc);
    assert.match(html, /<span class="sem-concept">mean<\/span>/);
    assert.match(html, /<strong class="sem-constraint">&lt;2 d\.p\.&gt;<\/strong>/);
    assert.match(html, /A &amp; B:/);
    assert.doesNotMatch(html, /\{\{|\}\}/);
});

test('HTML: Hard output has no cue classes and no bold keywords', () => {
    const html = semanticHtml('Find the {{concept:ogive}} {{constraint:to 2 d.p.}}', 'Hard', esc);
    assert.doesNotMatch(html, /sem-concept|sem-constraint|<strong/);
    assert.equal(html, 'Find the ogive to 2 d.p.');
    assert.match(semanticHtml('Find the {{concept:ogive}}', 'Easy', esc), /<strong>Find<\/strong>/);
});

test('PDF form: concept and constraint become bold keywords, by difficulty', () => {
    const text = 'Consider the {{concept:ogive}} {{constraint:to 2 d.p.}}.';
    assert.equal(pdfMarkup(text, 'Easy'), 'Consider the **ogive** **to 2 d.p.**.');
    assert.equal(pdfMarkup(text, 'Medium'), 'Consider the ogive **to 2 d.p.**.');
    assert.equal(pdfMarkup(text, 'Hard'), 'Consider the ogive to 2 d.p..');
});

test('PDF form: text without cues keeps its words; keywords are bold at Easy, plain at Hard', () => {
    assert.equal(pdfMarkup('Evaluate $2^3$.', 'Easy'), '**Evaluate** $2^3$.');
    assert.equal(pdfMarkup('Evaluate $2^3$.', 'Hard'), 'Evaluate $2^3$.');
    assert.equal(pdfMarkup('The ball is red.', 'Easy'), 'The ball is red.');
});
