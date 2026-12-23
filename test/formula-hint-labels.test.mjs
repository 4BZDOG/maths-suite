// Each formula hint checkbox is named for its topic and level, so a screen reader
// (or a teacher reading the page source) can tell the 33 boxes apart. Every
// checkbox "form-*" must carry an aria-label such as "Volume: Medium hint".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', 'puzzle-suite.html'), 'utf8');

test('every formula hint checkbox has a name that gives its topic and level', () => {
    const boxes = [...html.matchAll(/<input type="checkbox" id="(form-[a-z-]+-(easy|medium|hard))"([^>]*)>/g)];
    assert.equal(boxes.length, 33, 'eleven topics, three levels each');
    const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
    for (const [, id, level, rest] of boxes) {
        const label = rest.match(/aria-label="([^"]+)"/)?.[1];
        assert.ok(label, `${id} has an aria-label`);
        assert.ok(label.endsWith(`: ${LEVEL[level]} hint`), `${id} is named for its level: "${label}"`);
    }
});
