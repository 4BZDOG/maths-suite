// =============================================================
// test/generator-snapshot.test.mjs — the generators' output must not change by accident.
//
// Compares a hash of every sub-op's questions (each stage mode, Easy/Medium/Hard,
// two seeds) and of a few mixed-topic worksheets against
// test/fixtures/generator-snapshot.json. A refactor that only moves code must
// keep this green without touching the fixture. When a change is meant to alter
// questions, run `npm run snapshot:update` and commit the new fixture with it,
// so the review shows which sub-ops changed.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { snapshotHashes, FIXTURE_URL } from '../tools/generator-snapshot.mjs';

const expected = JSON.parse(readFileSync(FIXTURE_URL, 'utf8'));
const actual = snapshotHashes();

test('generator snapshot covers the same sub-ops as the fixture', () => {
    const missing = Object.keys(expected).filter((k) => !(k in actual));
    const added = Object.keys(actual).filter((k) => !(k in expected));
    assert.deepEqual({ missing, added }, { missing: [], added: [] },
        'Sub-ops were added or removed. If that is intended, run `npm run snapshot:update`.');
});

test('every sub-op generates exactly the questions in the fixture', () => {
    const changed = Object.keys(expected).filter((k) => k in actual && actual[k] !== expected[k]);
    assert.deepEqual(changed, [],
        `Generator output changed for ${changed.length} sub-op(s). If that is intended, run \`npm run snapshot:update\`.`);
});
