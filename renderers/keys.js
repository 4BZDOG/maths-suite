// renderers/keys.js — Answer Key: lists all questions with answers across 3 difficulty sets
import { renderKaTeX } from './katexRender.js';
import { esc, formatClue } from './htmlUtils.js';
import { plainText } from '../core/semanticMarkup.js';
import { getOutcomesForTopics, DEFAULT_STAGE } from '../core/outcomes.js';
import { codeChipsFor, anyCodeVisible, codeVisible } from '../core/codeSystems.js';
import { ink } from '../core/ink.js';
import { splitAnswerList, isLongKeyAnswer, keyDrawingMM } from './questionLayout.js';
import { renderDiagramSVG } from './diagramSVG.js';
import { marksText } from '../core/marks.js';

// `startNums` maps each difficulty to its first question number so the key's
// numbering matches the worksheet's continuous run (Easy 1.., Medium n+1..,
// Hard ..). Defaults to 1 per section for standalone use.
export function renderKeys(container, generatedSets, settings, startNums = {}) {
    if (!container) return;

    // The header shows whichever code systems are on for the worksheet (core/codeSystems.js).
    const showOutcomesHeader = !!settings?.psShowOutcomesHeader && anyCodeVisible(settings, 'worksheet');
    const activeTopics       = settings?.activeTopics         || [];
    const stage              = settings?.stage                || DEFAULT_STAGE;
    const showWorked         = settings?.keyShowWorked        || false;

    const sets = [
        { label: 'EASY',   icon: 'fa-seedling', color: '#10b981', questions: generatedSets.easy   || [], start: startNums.easy   || 1 },
        { label: 'MEDIUM', icon: 'fa-bolt',     color: '#f59e0b', questions: generatedSets.medium || [], start: startNums.medium || 1 },
        { label: 'HARD',   icon: 'fa-fire',     color: '#ef4444', questions: generatedSets.hard   || [], start: startNums.hard   || 1 },
    ].filter(s => s.questions.length > 0);

    if (sets.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-muted);">No questions generated yet.</div>';
        return;
    }

    let html = '';
    const drawingMM = keyDrawingMM(generatedSets);

    // ── Outcomes summary header (key page only) ──────────────
    if (showOutcomesHeader && activeTopics.length > 0) {
        const outcomes = getOutcomesForTopics(activeTopics, stage);
        if (outcomes.length > 0) {
            const isLong = outcomes.length > 4;
            html += `<details class="outcomes-ws-header outcomes-ws-collapsible"${isLong ? '' : ' open'}>
                <summary class="outcomes-ws-summary">
                    <span class="outcomes-ws-title">${codeVisible(settings, 'nesa', 'worksheet') ? 'NESA ' : ''}${esc(stage)} Outcomes</span>
                    <span class="outcomes-ws-count">${outcomes.length}</span>
                </summary>
                <div class="outcomes-ws-list">${outcomes.map(o => `
                    <div class="outcomes-ws-row${o.appliesAll ? ' outcomes-ws-row--wm' : ''}">
                        ${codeChipsFor(o.code, settings, 'worksheet').map(chip =>
                            `<span class="outcomes-ws-pill${chip.chipClass ? ` outcomes-ws-pill${chip.chipClass}` : ''}"${chip.title ? ` title="${esc(chip.title)}"` : ''}>${esc(chip.text)}</span>`
                        ).join(' ')}
                        <span class="outcomes-ws-desc"><strong>${esc(o.contentLabel)}</strong> — ${esc(o.statement)}</span>
                    </div>`).join('')}
                </div>
            </details>`;
        }
    }

    html += '<div class="key-sets-grid">';

    sets.forEach(set => {
        html += `<div class="key-section" style="background:${set.color}0a; border:1px solid ${set.color}26;">
            <div class="key-section-title" style="color:${ink(set.color)}; border-bottom: 2px solid ${set.color}40;"><i class="fas ${set.icon}" style="margin-right:5px; opacity:.85;"></i>${set.label}</div>
            <ol class="key-list" start="${set.start}">`;
        set.questions.forEach((q, i) => {
            const rawAns = q.answerDisplay || q.answer || '';
            // A comma list becomes one maths span per item so KaTeX can break
            // between them; a long answer takes a full-width line under the clue.
            // Two or more equations (a simultaneous pair) are split on a newline or
            // a LaTeX row break and each sits on its own line.
            const rows = rawAns.split(/\n|\\\\/).map(r => r.trim()).filter(Boolean);
            const parts = rows.length > 1 ? null : splitAnswerList(rawAns);
            const ans = rows.length > 1
                ? rows.map(r => `<span class="key-answer-row">${esc(r)}</span>`).join('')
                : parts ? parts.map(p => esc(p)).join(', ') : esc(rawAns);
            const longAns = rows.length > 1 || isLongKeyAnswer(rawAns);
            const workedHtml = showWorked && q.worked
                ? `<div class="key-worked katex-target">${esc(q.worked)}</div>`
                : '';
            // A question answered with a drawing shows the finished one.
            const drawingHtml = q.answerDiagram ? `<div class="key-drawing">${renderDiagramSVG(q.answerDiagram, drawingMM)}</div>` : '';
            html += `<li class="key-item">
                <div class="key-item-row${longAns ? ' key-item-row--long' : ''}">
                    <span class="key-num">${set.start + i}.</span>
                    <span class="key-clue katex-target">${q.marks ? `<b class="key-marks">(${marksText(q)})</b> ` : ''}${formatClue(plainText(q.clue), { mcqGrid: false, keywords: false })}</span>
                    <span class="key-answer${longAns ? ' key-answer--long' : ''}">${ans}</span>
                </div>
                ${drawingHtml}
                ${workedHtml}
            </li>`;
        });
        html += '</ol></div>';
    });

    html += '</div>';
    const note = [settings?.checkedNote, settings?.showBandGuide === false ? '' : settings?.guideNote].filter(Boolean).join(' ');
    if (note) html += `<p class="key-guide-note">${esc(note)}</p>`;
    container.innerHTML = html;
    renderKaTeX(container);
}
