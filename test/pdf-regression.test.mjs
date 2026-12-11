// =============================================================
// test/pdf-regression.test.mjs — the output regression sweep (see test/regression/).
//
// Generates worksheet exports in four modes (Stage 4, Stage 5, Path, Review),
// 20 random seeds each, plus one fixed single-topic review export per review
// topic. Every printed page and every question set is checked for the defects
// listed in test/regression/checks.mjs.
//
// Known failures live in test/regression/known-failures.json with the thread or
// plan item that owns them. A finding that no entry covers fails its mode's test.
// An entry that no longer matches anything also fails, so the list shrinks as
// fixes land: delete the entry in the same change that fixes the bug.
//
// Run just this file with `node --test test/pdf-regression.test.mjs`, or the
// report with `npm run check:regression`.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sweep, unexpectedFindings, unusedAllowances, MODES, reviewOps } from './regression/sweep.mjs';

const KNOWN = JSON.parse(readFileSync(new URL('./regression/known-failures.json', import.meta.url), 'utf8'));
const RUNS = sweep();
const FINDINGS = RUNS.flatMap(r => r.findings);

const describe = (fs) => fs.slice(0, 25).map(f => `  - [${f.check}] ${f.where}: ${f.detail}`).join('\n')
    + (fs.length > 25 ? `\n  … ${fs.length - 25} more` : '');

for (const mode of Object.keys(MODES)) {
    test(`pdf regression: ${mode} exports print clean output, apart from known failures`, () => {
        const mine = RUNS.filter(r => r.mode === mode);
        assert.ok(mine.length >= 20, `${mode}: only ${mine.length} exports ran`);
        const unexpected = unexpectedFindings(mine.flatMap(r => r.findings), KNOWN);
        assert.equal(unexpected.length, 0, `${unexpected.length} unexpected finding(s) in ${mode}:\n${describe(unexpected)}`);
    });
}

test('pdf regression: every known failure still occurs (delete the entries that no longer do)', () => {
    const unused = unusedAllowances(FINDINGS, KNOWN);
    assert.deepEqual(unused.map(a => `${a.check}${a.match ? ` (match "${a.match}")` : ''}`), [],
        'these known failures no longer occur; remove them from test/regression/known-failures.json');
});

test('pdf regression: every known failure names its owner or the plan item it comes from', () => {
    for (const a of KNOWN) assert.ok(a.issue && a.issue.length > 20, `no issue for ${a.check}`);
});

test('pdf regression: the sweep covers every mode, every random seed, and every fixed review topic', () => {
    const david = RUNS.filter(r => r.where.startsWith('review-ten'));
    assert.equal(david.length, 1, 'the ten-set Stage 4 review export');
    const random = RUNS.filter(r => typeof r.where === 'string' && !r.where.includes('single') && !r.where.startsWith('review-ten'));
    assert.equal(random.length, Object.keys(MODES).length * 20, 'random exports');
    const fixed = RUNS.filter(r => r.where.includes('single'));
    assert.equal(fixed.length, Object.keys(reviewOps()).length, 'fixed single-topic review exports');
});

test('pdf regression: the sweep looked at enough output to mean something', () => {
    const total = RUNS.reduce((a, r) => {
        for (const k of Object.keys(r.stats)) a[k] = (a[k] || 0) + r.stats[k];
        return a;
    }, {});
    assert.ok(total.pages > 2000, `only ${total.pages} pages checked`);
    assert.ok(total.questions > 30000, `only ${total.questions} questions checked`);
    assert.ok(total.triangles > 100, `only ${total.triangles} triangle diagrams checked`);
    assert.ok(total.centNotes > 100, `only ${total.centNotes} "nearest cent" notes checked`);
});
