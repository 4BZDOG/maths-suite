// =============================================================
// test/key-file.test.mjs — answer keys in their own PDF (Print Options → Answer Keys).
//
// A batch for a class prints one sheet per student. With "Separate PDF" the sheets go
// out without their keys, and the keys come in a second file: one key per set, headed
// with the set number and the worksheet ID that is also printed on the sheet, so each
// key is matched to its sheet by ID. The default ("With each set") is unchanged, and the
// separate file is part of batch export, so the free plan keeps the keys with each set.
// =============================================================
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';
import { keyPlan, effectiveKeyPlacement } from '../pdf/pdfExport.js';
import { makeExportId } from '../pdf/pdfHelpers.js';
import { state } from '../core/state.js';
import { KEY_PLACEMENTS } from '../core/state.js';

// Session store, as in copies.test.mjs: the tier and feature overrides the gate reads.
const SESSION_KEY = 'puzzleSuiteSession_v1';
const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
        getItem: k => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(k, String(v)); },
        removeItem: k => { store.delete(k); },
    },
});
beforeEach(() => store.clear());
afterEach(() => store.clear());

const ALL = { easy: true, medium: true, hard: true, key: true };
const SEED = 11;
const BATCH = { generate: true, seed: SEED, count: 3, opts: ALL, pageOrder: ['easy', 'medium', 'hard', 'key'] };
// The harness numbers copy i with exportBase + i × 1,000,000; the ID is a hash of that seed.
const idOf = (i) => makeExportId(SEED + i * 1_000_000);
const idsOf = (n) => Array.from({ length: n }, (_, i) => idOf(i));
const hasText = (page, s) => page.text.some(t => t.includes(s));
const footerIds = (pages) => pages.map(p => p.text.find(t => t.startsWith('ID: ')) || '').map(t => t.slice(4, 12));

test('the default placement is with each set', () => {
    assert.deepEqual(KEY_PLACEMENTS, ['each', 'file']);
    assert.equal(state.settings.keyPlacement, 'each');
});

test('keyPlan: a separate key PDF needs a question page ticked with the key', () => {
    const withSheets = ['easy', 'medium', 'hard', 'key'];
    assert.deepEqual(keyPlan({ keyPlacement: 'file' }, withSheets), { each: false, file: true });
    assert.deepEqual(keyPlan({ keyPlacement: 'each' }, withSheets), { each: true, file: false });
    // The key alone is the whole PDF, so it stays where it is.
    assert.deepEqual(keyPlan({ keyPlacement: 'file' }, ['key']), { each: true, file: false });
    // No key ticked: nothing to place.
    assert.deepEqual(keyPlan({ keyPlacement: 'file' }, ['easy', 'hard']), { each: false, file: false });
});

test('the free plan keeps the keys with each set (the separate PDF is batch export, Pro)', () => {
    store.set(SESSION_KEY, JSON.stringify({ tier: 'free', userId: null, token: null, expiresAt: null, featureOverrides: { bulk_export: false } }));
    assert.equal(effectiveKeyPlacement({ keyPlacement: 'file' }), 'each');
    assert.deepEqual(keyPlan({ keyPlacement: 'file' }, ['easy', 'key']), { each: true, file: false });
});

test('separate PDF: the sheets carry no key, and the key PDF has one key per sheet', () => {
    const r = runExport({ ...BATCH, keyPlacement: 'file' });
    assert.ok(r.keys, 'a key PDF is written');
    assert.ok(!r.pages.some(p => hasText(p, 'ANSWER KEY')), 'no key page in the sheet PDF');
    assert.equal(r.keys.total, BATCH.count, 'one key page per sheet');
    assert.ok(r.keys.pages.every(p => hasText(p, 'ANSWER KEY')), 'every key page is headed as a key');
});

test('separate PDF: each key carries the set number and the worksheet ID of its sheet', () => {
    const r = runExport({ ...BATCH, keyPlacement: 'file' });
    const ids = idsOf(BATCH.count);
    // The sheets print their set's ID on every page of the set.
    assert.deepEqual(
        [...new Set(footerIds(r.pages))],
        ids,
        'sheet IDs, in set order',
    );
    r.keys.pages.forEach((p, i) => {
        assert.ok(hasText(p, `SET ${i + 1}`), `key ${i + 1} is headed SET ${i + 1}`);
        assert.ok(hasText(p, `ID ${ids[i]}`), `key ${i + 1} is headed with ID ${ids[i]}`);
        assert.ok(hasText(p, `ID: ${ids[i]}`), `key ${i + 1} footer carries ID ${ids[i]}`);
    });
});

test('separate PDF: the sheets print their ID even when Export ID in Footer is off', () => {
    const off = { settings: { showExportId: false } };
    const each = runExport({ ...BATCH, keyPlacement: 'each', ...off });
    assert.equal(footerIds(each.pages).filter(Boolean).length, 0, 'with keys in place the footer toggle still rules');
    const file = runExport({ ...BATCH, keyPlacement: 'file', ...off });
    assert.deepEqual([...new Set(footerIds(file.pages))], idsOf(BATCH.count), 'the keys need the sheets\' IDs to match');
});

test('separate PDF: with a worked-answers copy in its own file too, all three PDFs follow the same sets', () => {
    const r = runExport({ ...BATCH, keyPlacement: 'file', workedPlacement: 'file',
        opts: { ...ALL, worked: true }, pageOrder: ['easy', 'medium', 'hard', 'key', 'worked'] });
    assert.ok(r.keys && r.keys.total === BATCH.count);
    assert.ok(r.worked && r.worked.total > 0);
    assert.ok(!r.pages.some(p => hasText(p, 'ANSWER KEY')));
    assert.deepEqual(r.copies.length, BATCH.count, 'each set is drawn once');
});

test('with the key alone, the key stays in the PDF even when the file option is chosen', () => {
    const r = runExport({ ...BATCH, count: 1, keyPlacement: 'file', opts: { easy: false, medium: false, hard: false, key: true }, pageOrder: ['easy', 'medium', 'hard', 'key'] });
    assert.equal(r.keys, null);
    assert.ok(r.pages.length > 0 && r.pages.every(p => hasText(p, 'ANSWER KEY')));
});

test('with each set (the default), the key stays in the sheet PDF and no key file is made', () => {
    const r = runExport({ ...BATCH, keyPlacement: 'each' });
    assert.equal(r.keys, null);
    assert.equal(r.pages.filter(p => hasText(p, 'ANSWER KEY')).length, BATCH.count);
});
