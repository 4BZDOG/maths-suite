import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FREE_LIMITS } from '../payments/config.js';
import { findPreset } from '../core/presets.js';
import { renderPresetOptions } from '../ui/presetsPanel.js';

test('every free preset is a real preset, with some in Stage 4 and Stage 5', () => {
    const stages = FREE_LIMITS.PRESETS.map(id => findPreset(id)?.stage);
    assert.ok(stages.every(Boolean), 'unknown preset id in FREE_LIMITS.PRESETS');
    assert.ok(stages.includes('Stage 4') && stages.includes('Stage 5'));
});

test('the preset picker marks locked presets as Pro and leaves free ones plain', () => {
    const select = { value: '' };
    renderPresetOptions(select, 'Stage 4', null, id => !FREE_LIMITS.PRESETS.includes(id));
    assert.match(select.innerHTML, /Integers, BODMAS and divisibility<\/option>/);
    assert.match(select.innerHTML, /Ratios and rates \(Pro\)<\/option>/);
});
