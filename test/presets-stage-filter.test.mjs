// The preset picker lists only the presets for the stage on screen. Before, Stage 5
// listed Stage 4 presets too, and applying one silently switched the stage back to
// Stage 4. Stage 5 shows its Core and Path presets; Stage 4 shows its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CURRICULUM_PRESETS, presetsForStage } from '../core/presets.js';
import { renderPresetOptions } from '../ui/presetsPanel.js';

const here = dirname(fileURLToPath(import.meta.url));
const main = readFileSync(join(here, '..', 'main.js'), 'utf8');

test('Stage 4 lists only Stage 4 presets', () => {
    const list = presetsForStage('Stage 4');
    assert.ok(list.length > 0);
    for (const p of list) assert.equal(p.stage, 'Stage 4', p.id);
});

test('Stage 5 lists only Stage 5 presets, Core and Path', () => {
    const list = presetsForStage('Stage 5');
    assert.ok(list.some(p => !p.path), 'has Core presets');
    assert.ok(list.some(p => p.path), 'has Path presets');
    for (const p of list) assert.equal(p.stage, 'Stage 5', p.id);
});

test('every preset is listed under its own stage and no other', () => {
    assert.equal(presetsForStage('Stage 4').length + presetsForStage('Stage 5').length, CURRICULUM_PRESETS.length);
});

test('the picker draws only the stage on screen', () => {
    const onStage5 = { innerHTML: '' };
    renderPresetOptions(onStage5, 'Stage 5');
    assert.doesNotMatch(onStage5.innerHTML, /Stage 4 · Years 7–8/);
    assert.match(onStage5.innerHTML, /Stage 5 Core · Years 9–10/);
    const onStage4 = { innerHTML: '' };
    renderPresetOptions(onStage4, 'Stage 4');
    assert.doesNotMatch(onStage4.innerHTML, /Stage 5/);
});

test('the list is redrawn when the stage changes', () => {
    const start = main.indexOf('function setStage(newStage) {');
    const body = main.slice(start, main.indexOf('\n}\n', start));
    assert.match(body, /state\.stage = newStage;\s*_refreshPresetList\(\);/);
});

test('a redraw keeps the chosen preset while the stage still offers it', () => {
    const [, second] = presetsForStage('Stage 4');
    const sel = { innerHTML: '', value: 'first' };
    renderPresetOptions(sel, 'Stage 4', second.id);
    assert.equal(sel.value, second.id);
    const other = { innerHTML: '', value: 'first' };
    renderPresetOptions(other, 'Stage 5', second.id);
    assert.equal(other.value, 'first', 'a preset from the other stage is not kept');
});
