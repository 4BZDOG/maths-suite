// When a PDF leaves out a difficulty, the warning says what the PDF has and how to add
// the rest. It used to read "Uncheck fix: Page Order → tick Hard", which means nothing
// to a teacher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'pdf', 'pdfExport.js'), 'utf8');

test('the warning no longer contains the garbled "Uncheck fix" wording', () => {
    assert.doesNotMatch(src, /Uncheck fix/);
    assert.doesNotMatch(src, /Page Order →/);
});

test('the warning says what the PDF has and how to add the rest', () => {
    assert.match(src, /This PDF has \$\{join\(included\)\} questions only\. To add \$\{join\(skipped\)\}, tick/);
    assert.match(src, /under Output, Pages\./);
});
