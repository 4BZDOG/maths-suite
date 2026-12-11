// The PDF export carries the formula hints when their switch is on, and the
// cue switch removes cues from the printed question text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from './_pdfHarness.mjs';

const onAll = g => ({ showFormulas: { [g]: { easy: true, medium: true, hard: true } } });

test('PDF export runs with the volume hint on and cues off', () => {
    const r = runExport({ fixture: 'core', count: 1, questionsPerSet: 1, settings: { ...onAll('volume'), showCues: false } });
    assert.ok(r.total > 0, 'exported no pages');
});

test('PDF export runs with every new hint group on', () => {
    const r = runExport({ fixture: 'core', count: 1, questionsPerSet: 1, settings: {
        showFormulas: {
            volume: { easy: true, medium: true, hard: true },
            'surface-area': { easy: true, medium: true, hard: true },
            trigonometry: { easy: true, medium: true, hard: true },
            probability: { easy: true, medium: true, hard: true },
            iqr: { easy: true, medium: true, hard: true },
        },
    } });
    assert.ok(r.total > 0, 'exported no pages');
});
