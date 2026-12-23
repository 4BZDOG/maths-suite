// Settings uses one word for the middle difficulty: "Medium", as the page-size
// slider and the Output tab already do. The formula hint rows and their column
// toggle used the short form "Med", so the same level read two ways on one card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', 'puzzle-suite.html'), 'utf8');

test('Settings never shortens Medium to "Med"', () => {
    const short = [...html.matchAll(/(?:^|>|\s)Med(?=<\/(?:label|button)>)/gm)];
    assert.equal(short.length, 0, `found ${short.length} "Med" labels in the markup`);
});

test('the formula hint rows spell out Medium for every topic', () => {
    const rows = [...html.matchAll(/<input type="checkbox" id="form-[a-z-]+-medium"[^>]*>\s*([A-Za-z]+)\s*<\/label>/g)];
    assert.equal(rows.length, 11, 'eleven topics carry a Medium hint box');
    for (const [, text] of rows) assert.equal(text, 'Medium');
});
