// =============================================================
// test/keywords.test.mjs — maths keywords and directive terms are bold in every
// question prompt, at every difficulty, in the preview and the PDF (core/keywords.js).
// They do not fade with the {{concept}} / {{constraint}} cues.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { boldKeywords, DIRECTIVE_TERMS, MATHS_KEYWORDS } from '../core/keywords.js';
import { pdfMarkup, setCuesShown } from '../core/semanticMarkup.js';
import { formatClue } from '../renderers/htmlUtils.js';
import { runExport } from './_pdfHarness.mjs';

// The words the worksheet owner asked for, by name.
const REQUESTED = ['mode', 'median', 'find', 'duration', 'size', 'simplify', 'area', 'side', 'profit', 'evaluate'];

test('the requested words are in the keyword lists', () => {
    const all = new Set([...DIRECTIVE_TERMS, ...MATHS_KEYWORDS].map(t => t.toLowerCase()));
    for (const w of REQUESTED) assert.ok(all.has(w), `"${w}" is bold`);
});

test('directive terms and maths keywords are wrapped in ** at the start, middle and end of a prompt', () => {
    assert.equal(boldKeywords('Find the median of 3, 5, 9.'), '**Find** the **median** of 3, 5, 9.');
    assert.equal(boldKeywords('Simplify $2x + 3x$.'), '**Simplify** $2x + 3x$.');
    assert.equal(boldKeywords('Work out the profit.'), '**Work out** the **profit**.');
});

test('matching is whole-word and case-insensitive, with a plural s on a maths keyword', () => {
    assert.equal(boldKeywords('calculate the areas and sides'), '**calculate** the **areas** and **sides**');
    assert.equal(boldKeywords('The Mode is ordinary.'), 'The **Mode** is ordinary.');
    // Words that only contain a keyword stay plain.
    assert.equal(boldKeywords('inside the findings, calculated later'), 'inside the findings, calculated later');
});

test('a keyword joined to maths by a hyphen stays plain, so no word is half bold', () => {
    assert.equal(boldKeywords('Find the $x$-intercept of the line.'), '**Find** the $x$-intercept of the line.');
    assert.equal(boldKeywords('$t$ is the time - distance is $d$'), '$t$ is the time - **distance** is $d$');
});

test('a directive term is bold only where it is an instruction', () => {
    // As a noun or a description it stays plain.
    for (const s of ['The line graph shows the rainfall.', 'A round table has $4$ seats.', 'Marks show the equal parts.',
        'The box plot shows the scores.', 'Each wall measures $3$ m.', 'Which graph is it?', 'The lines $a$ and $b$ measure the same.']) {
        assert.equal(boldKeywords(s), s);
    }
    // The same words as instructions are bold: at the start, after punctuation, and after a word that leads in.
    assert.equal(boldKeywords('Graph the line, then plot $P$.'), '**Graph** the line, then **plot** $P$.');
    assert.equal(boldKeywords('Expand and simplify: $2(x + 1)$'), '**Expand** and **simplify**: $2(x + 1)$');
    assert.equal(boldKeywords('If $x = 2$, find $y$. Round your answer.'), 'If $x = 2$, **find** $y$. **Round** your answer.');
    assert.equal(boldKeywords('Solve $x^2 = 9$ (complete the square).'), '**Solve** $x^2 = 9$ (**complete** the square).');
    // Text that follows a cue is not the start of the prompt, in the preview or the PDF.
    const clue = 'The {{concept:scatter}} plot shows two scores. Find the {{concept:trend}} and describe it.';
    assert.equal(pdfMarkup(clue, 'Easy'), 'The **scatter** plot shows two scores. **Find** the **trend** and **describe** it.');
    assert.equal((formatClue(clue, { difficulty: 'Easy' }).match(/<strong>[^<]*<\/strong>/g) || []).join(), '<strong>Find</strong>,<strong>describe</strong>');
});

test('a phrase is one bold run, so "surface area" is not split', () => {
    assert.equal(boldKeywords('Find the surface area of a cube.'), '**Find** the **surface area** of a cube.');
    assert.equal(boldKeywords('Use the factor tree to list the prime factors.'), 'Use the **factor tree** to **list** the **prime factors**.');
    assert.equal(boldKeywords('What is the interquartile range?'), 'What is the **interquartile range**?');
    assert.equal(boldKeywords('Percentage increase of $20\\%$.'), '**Percentage increase** of $20\\%$.');
});

test('text inside $…$ maths and existing **bold** is left alone', () => {
    assert.equal(boldKeywords('Find $\\text{area}$ of $x$.'), '**Find** $\\text{area}$ of $x$.');
    assert.equal(boldKeywords('Write the **simplest form**.'), '**Write** the **simplest form**.');
});

test('an escaped dollar inside maths does not end the maths span', () => {
    assert.equal(boldKeywords('$\\$7500$ is invested. Find the interest.'), '$\\$7500$ is invested. **Find** the **interest**.');
    assert.equal(boldKeywords('Costs \\$5 so find the area.'), 'Costs \\$5 so **find** the **area**.');
});

test('text with no keywords is returned unchanged', () => {
    assert.equal(boldKeywords('The ball is red.'), 'The ball is red.');
    assert.equal(boldKeywords('How many are present?'), 'How many are present?');
});

test('the preview bolds keywords at Easy and Medium, not at Hard, and cues still fade', () => {
    const clue = 'Find the {{concept:ogive}} of the data, {{constraint:to 2 d.p.}}.';
    for (const difficulty of ['Easy', 'Medium']) {
        assert.match(formatClue(clue, { difficulty }), /<strong>Find<\/strong>/, `Find bold at ${difficulty}`);
    }
    assert.doesNotMatch(formatClue(clue, { difficulty: 'Hard' }), /<strong|sem-concept|sem-constraint/, 'Hard: no bold, no cue classes');
    assert.match(formatClue(clue, { difficulty: 'Easy' }), /sem-concept/, 'Easy still shows the concept cue');
});

test('the PDF form bolds keywords at Easy and Medium, not at Hard, and cues still fade', () => {
    const clue = 'Consider the {{concept:ogive}} of the data, {{constraint:to 2 d.p.}}.';
    assert.equal(pdfMarkup(clue, 'Easy'), 'Consider the **ogive** of the data, **to 2 d.p.**.');
    assert.equal(pdfMarkup(clue, 'Medium'), 'Consider the ogive of the data, **to 2 d.p.**.');
    assert.equal(pdfMarkup(clue, 'Hard'), 'Consider the ogive of the data, to 2 d.p..');
    assert.equal(pdfMarkup('Find the area of the {{concept:ogive}}.', 'Easy'), '**Find** the **area** of the **ogive**.');
    assert.equal(pdfMarkup('Find the area of the {{concept:ogive}}.', 'Hard'), 'Find the area of the ogive.');
});

test('the Highlight Concepts & Constraints switch also turns keyword bold off', () => {
    setCuesShown(false);
    try {
        assert.equal(pdfMarkup('Find the area.', 'Easy'), 'Find the area.');
        assert.equal(formatClue('Find the area.', { difficulty: 'Easy' }), 'Find the area.');
    } finally {
        setCuesShown(true);
    }
});

test('the answer key summary, answers and working print plain, in the preview and the PDF', () => {
    // PDF: the key's clue summaries are drawn in the regular weight.
    const res = runExport({ fixture: 'core', opts: { easy: true, medium: false, hard: false, key: true } });
    const keyPages = res.pages.filter(p => p.text.some(t => /ANSWER KEY/.test(t)));
    assert.ok(keyPages.length > 0, 'the answer key is printed');
    const finds = keyPages.flatMap(p => p.boxes).filter(b => /^Find\b/.test(b.s));
    assert.ok(finds.length > 0, 'the key summary has a "Find"');
    assert.ok(finds.every(b => !b.bold), 'no keyword bold in the key');
    // Preview: formatClue with keywords off leaves the same words plain.
    assert.doesNotMatch(formatClue('Find the area.', { difficulty: 'Hard', keywords: false }), /<strong>/);
    assert.match(formatClue('Find the area.', { difficulty: 'Easy' }), /<strong>Find<\/strong>/);
});

test('a fraction clue prints its keywords bold, as a plain clue does', () => {
    // "Calculate: 5/12 + 5/12" is a stacked-fraction clue in the core fixture.
    const res = runExport({ fixture: 'core', opts: { easy: true, medium: false, hard: false, key: false } });
    const calculate = res.pages.flatMap(p => p.boxes).filter(b => b.s === 'Calculate');
    assert.ok(calculate.length > 0, 'the fraction clue is drawn');
    assert.ok(calculate.every(b => b.bold), 'Calculate is bold in the fraction clue');
});

test('a prompt drawn in the PDF: keywords bold at Easy, plain at Hard', () => {
    const easy = runExport({ fixture: 'core', opts: { easy: true, medium: false, hard: false, key: false } });
    const easyFind = easy.pages.flatMap(p => p.boxes).filter(b => b.s === 'Find');
    assert.ok(easyFind.length > 0 && easyFind.every(b => b.bold), 'Find is bold at Easy');
    const hard = runExport({ fixture: 'core', opts: { easy: false, medium: false, hard: true, key: false } });
    const hardFind = hard.pages.flatMap(p => p.boxes).filter(b => b.s === 'Find');
    assert.ok(hardFind.length > 0, 'a Hard prompt starts with Find');
    assert.ok(hardFind.every(b => !b.bold), 'Find is plain at Hard');
});
