// =============================================================
// ui/aiDialog.js — "Generate with AI": ask the worker for drafts for the ticked
// skills, let the teacher keep or drop each one, and add the kept drafts to the
// worksheet as locked questions.
//
// The app shows drafts; the worker checks their layout (core/aiQuestions.js).
// Nothing reaches a worksheet until the teacher presses the button, and nothing
// is requested while AI_CONFIG.enabled is false.
// =============================================================

import { state, setGeneratedSets } from '../core/state.js';
import { AI_CONFIG, FEATURE, STRIPE_CONFIG } from '../payments/config.js';
import { requireFeature } from '../payments/access.js';
import { requestAiDrafts } from '../payments/aiClient.js';
import { getSession } from '../payments/session.js';
import { AI_DIFFICULTIES } from '../core/aiQuestions.js';
import { aiSkillsAll, aiSkillsFor, aiErrorMessage, placeDrafts } from '../core/aiDrafts.js';
import { AI_MAX_SKILLS } from '../core/aiQuestions.js';
import { friendlyTopicName } from '../core/autoTitle.js';
import { TOPICS } from '../generators/topics/index.js';
import { SUB_OPS } from '../generators/subOps.js';
import { esc, formatClue } from '../renderers/htmlUtils.js';
import { renderKaTeX } from '../renderers/katexRender.js';
import { showToast } from './toast.js';

const COUNT_CHOICES = [3, 6, 9, 12];

/** Drafts from this session, per level: { Easy: [...], Medium: [...], Hard: [...] }. Not saved. */
let drafts = { Easy: [], Medium: [], Hard: [] };
/** Keys of the drafts the teacher keeps: `${level}|${id}`. */
let kept = new Set();
let busy = false;
let onApplied = () => {};

const $ = id => document.getElementById(id);
const keyOf = (level, draft) => `${level}|${draft.id}`;

/** Show the entry button only when the app's switch is on; the plan check happens on press. */
export function applyAiAvailability() {
    const btn = $('btn-ai-generate');
    if (btn) btn.hidden = !AI_CONFIG.enabled;
}

/**
 * Wire the dialog once at start-up.
 * @param {object} opts
 * @param {Function} opts.onApplied - called after kept drafts are placed, so the preview re-renders
 */
export function initAiDialog({ onApplied: applied } = {}) {
    if (applied) onApplied = applied;
    applyAiAvailability();
    $('btn-ai-generate')?.addEventListener('click', openAiDialog);
    $('ai-close')?.addEventListener('click', closeAiDialog);
    $('ai-cancel')?.addEventListener('click', closeAiDialog);
    $('ai-draft-btn')?.addEventListener('click', runDrafts);
    $('ai-apply')?.addEventListener('click', applyKept);
    $('ai-results')?.addEventListener('change', e => {
        const box = e.target;
        if (!box.matches?.('[data-ai-keep]')) return;
        if (box.checked) kept.add(box.dataset.aiKeep);
        else kept.delete(box.dataset.aiKeep);
        updateApply();
    });
    $('ai-levels')?.addEventListener('change', updateDraftButton);
    const select = $('ai-count');
    if (select && !select.options.length) {
        for (const n of COUNT_CHOICES) select.add(new Option(`${n} per level`, String(n), false, n === 6));
    }
}

/** The stage, Path setting and skills the next request will use. */
function requestBase() {
    return {
        stage: state.stage,
        includePath: !!state.includePath,
        subOps: aiSkillsFor(skillInput()),
    };
}

function skillInput() {
    return {
        selectedTopics: state.selectedTopics,
        selectedSubOps: state.selectedSubOps,
        stage: state.stage,
        includePath: state.includePath,
    };
}

function levelsTicked() {
    return AI_DIFFICULTIES.filter(l => $(`ai-level-${l.toLowerCase()}`)?.checked);
}

function updateDraftButton() {
    const btn = $('ai-draft-btn');
    if (!btn) return;
    const all = aiSkillsAll(skillInput()).length;
    btn.disabled = busy || all === 0 || levelsTicked().length === 0;
    const lead = $('ai-lead');
    if (lead) {
        if (all === 0) {
            lead.textContent = 'Tick at least one skill in the sidebar first. Drafts are made for the skills ticked there.';
        } else {
            const cap = all > AI_MAX_SKILLS ? ` Only the first ${AI_MAX_SKILLS} of them are used.` : '';
            lead.textContent = `Drafts questions for the ${all} ${all === 1 ? 'skill' : 'skills'} ticked in the sidebar.${cap} The app checks each draft's layout, units and working, but not the mathematics, so read every draft before you add it to the worksheet.`;
        }
    }
}

/** Open the dialog, if the plan allows it and the app's switch is on. */
export function openAiDialog() {
    const dlg = $('ai-dialog');
    if (!dlg || !AI_CONFIG.enabled) return;
    if (!requireFeature(FEATURE.AI_GENERATION, showToast)) return;
    updateDraftButton();
    setNotice('');
    if (!dlg.open) dlg.showModal();
}

export function closeAiDialog() {
    const dlg = $('ai-dialog');
    if (dlg?.open) dlg.close();
}

function setNotice(text) {
    const el = $('ai-notice');
    if (!el) return;
    el.textContent = text;
    el.hidden = !text;
}

function setStatus(text) {
    const el = $('ai-status');
    if (el) el.textContent = text;
}

/** Ask the worker for each ticked level in turn. Stops at the first refusal, and keeps what came back. */
async function runDrafts() {
    if (busy) return;
    const base = requestBase();
    const levels = levelsTicked();
    if (!base.subOps.length || !levels.length) return;

    busy = true;
    setNotice('');
    updateDraftButton();
    const count = Number($('ai-count')?.value) || 6;
    const session = getSession();
    let rejectedTotal = 0;
    let failed = false;
    try {
        for (let i = 0; i < levels.length; i++) {
            const level = levels[i];
            setStatus(`Drafting ${level} questions (${i + 1} of ${levels.length})…`);
            const res = await requestAiDrafts({
                workerUrl: STRIPE_CONFIG.workerUrl,
                token: session.token,
                request: { ...base, difficulty: level, count },
            });
            if (!res.ok) {
                failed = true;
                setNotice(aiErrorMessage(res.status, res.body));
                break;
            }
            drafts[level] = (res.body?.questions ?? []).map(q => ({ ...q, category: TOPICS[q.topic]?.category ?? null }));
            for (const d of drafts[level]) kept.add(keyOf(level, d));
            rejectedTotal += res.body?.rejected?.length ?? 0;
            renderResults();
        }
        if (rejectedTotal && !failed) {
            setNotice(`${rejectedTotal} ${rejectedTotal === 1 ? 'draft did' : 'drafts did'} not pass the checks and ${rejectedTotal === 1 ? 'is' : 'are'} left out.`);
        }
    } finally {
        busy = false;
        setStatus('');
        updateDraftButton();
        updateApply();
    }
}

function skillLabel(topic, key) {
    const op = (SUB_OPS[topic] || []).find(o => o.key === key);
    return `${friendlyTopicName(topic)}: ${op?.label ?? key}`;
}

/** Draw the drafts, grouped by level, each with a keep box. */
function renderResults() {
    const wrap = $('ai-results');
    const section = $('ai-results-section');
    if (!wrap) return;
    let html = '';
    for (const level of AI_DIFFICULTIES) {
        const list = drafts[level];
        if (!list.length) continue;
        html += `<h4 class="ai-level-title">${esc(level)}</h4><ol class="ai-draft-list">`;
        list.forEach((d, i) => {
            const key = keyOf(level, d);
            html += `<li class="ai-draft">
                <label class="ai-keep"><input type="checkbox" data-ai-keep="${esc(key)}"${kept.has(key) ? ' checked' : ''}> Keep draft ${i + 1}</label>
                <div class="ai-draft-clue">${formatClue(d.clue, { difficulty: level })}</div>
                <p class="ai-draft-answer"><span class="ai-draft-label">Answer</span> ${formatClue(d.answerDisplay || d.answer, { difficulty: level, keywords: false })}</p>
                <p class="ai-draft-working"><span class="ai-draft-label">Working</span> ${formatClue(d.worked, { difficulty: level, keywords: false })}</p>
                <p class="ai-draft-skill">${esc(skillLabel(d.topic, d.subOp))}</p>
                <p class="ai-draft-skill">${d.checked === true ? 'Maths checked: the answer was worked out independently.' : 'Maths not checked: work it through before printing.'}</p>
            </li>`;
        });
        html += '</ol>';
    }
    wrap.innerHTML = html;
    if (section) section.hidden = !html;
    renderKaTeX(wrap);
    updateApply();
}

function updateApply() {
    const btn = $('ai-apply');
    if (!btn) return;
    const n = kept.size;
    btn.disabled = busy || n === 0;
    btn.textContent = n === 1 ? 'Add 1 kept draft to the worksheet' : `Add ${n} kept drafts to the worksheet`;
}

/** Place the kept drafts in the sets (into unlocked slots first), lock them, and close. */
function applyKept() {
    if (busy || kept.size === 0) return;
    const scope = { stage: state.stage, includePath: !!state.includePath, category: t => TOPICS[t]?.category ?? null };
    let sets = state.generatedSets;
    let added = 0;
    for (const level of AI_DIFFICULTIES) {
        const chosen = drafts[level].filter(d => kept.has(keyOf(level, d)));
        if (!chosen.length) continue;
        const result = placeDrafts(sets, level, chosen, scope);
        sets = result.sets;
        added += chosen.length;
    }
    setGeneratedSets(sets);
    onApplied();
    showToast(`Added ${added} AI ${added === 1 ? 'draft' : 'drafts'}. They are locked, so Generate keeps them.`, 'success');
    drafts = { Easy: [], Medium: [], Hard: [] };
    kept = new Set();
    renderResults();
    closeAiDialog();
}
