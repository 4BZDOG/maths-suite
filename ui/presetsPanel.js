// =============================================================
// ui/presetsPanel.js — The "Curriculum presets" card in the Editor tab
//
// Draws the preset picker, the preset's detail line and the list of the
// teacher's saved setups. It reads core/presets.js and core/savedSetups.js and
// writes only its own markup. main.js applies a selection, saves one and
// deletes one, and calls these functions to redraw.
// =============================================================
import { CURRICULUM_PRESETS, presetGroup, presetFocusAreas, presetSummary, findPreset } from '../core/presets.js';
import { friendlyTopicName } from '../core/autoTitle.js';
import { esc } from '../renderers/htmlUtils.js';

const GROUP_ORDER = ['Stage 4', 'Stage 5 Core', 'Stage 5 Path'];
const GROUP_LABEL = {
    'Stage 4':      'Stage 4 · Years 7–8',
    'Stage 5 Core': 'Stage 5 Core · Years 9–10',
    'Stage 5 Path': 'Stage 5 Path · Stage 6 pathways',
};

/** Fill the preset picker, one optgroup per stage and Path. */
export function renderPresetOptions(select) {
    if (!select) return;
    select.innerHTML = GROUP_ORDER.map(group => {
        const items = CURRICULUM_PRESETS
            .filter(p => presetGroup(p) === group)
            .map(p => `<option value="${esc(p.id)}">${esc(p.label)}</option>`)
            .join('');
        return `<optgroup label="${esc(GROUP_LABEL[group])}">${items}</optgroup>`;
    }).join('');
}

/**
 * Say what the picked preset turns on: its topics, how many question types, and
 * the focus areas it teaches. `showCodes` follows the sidebar's NESA switch.
 */
export function renderPresetDetail(el, presetId, { showCodes = true } = {}) {
    if (!el) return;
    const preset = findPreset(presetId);
    if (!preset) { el.textContent = ''; return; }
    const { topics, questionTypes } = presetSummary(preset);
    const topicNames = topics.map(friendlyTopicName).join(', ');
    const types = `${questionTypes} question ${questionTypes === 1 ? 'type' : 'types'}`;
    const areas = showCodes
        ? presetFocusAreas(preset).map(a =>
            `<li><span class="outcome-chip">${esc(a.code)}</span> ${esc(a.name)}</li>`).join('')
        : '';
    el.innerHTML = `<span class="preset-detail-line">Turns on ${esc(topicNames)} (${esc(types)}).</span>`
        + (areas ? `<ul class="preset-areas">${areas}</ul>` : '');
}

/**
 * Fill the saved-setups list. An empty list shows one disabled line and
 * disables the controls that act on a saved setup.
 * @param {{select: HTMLSelectElement|null, controls: HTMLButtonElement[]}} parts
 * @param {{id: string, name: string}[]} setups
 * @param {string} [selectId] the setup to show as chosen
 */
export function renderSetupOptions({ select, controls = [] }, setups, selectId = null) {
    if (!select) return;
    const empty = setups.length === 0;
    select.disabled = empty;
    select.innerHTML = empty
        ? '<option value="">No saved setups yet</option>'
        : setups.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    if (!empty && selectId && setups.some(s => s.id === selectId)) select.value = selectId;
    for (const btn of controls) btn.disabled = empty;
}
