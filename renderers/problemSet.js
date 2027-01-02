// renderers/problemSet.js — Renders a set of maths questions (Easy/Medium/Hard)
import { topicPill } from '../core/topicPill.js';
import { renderKaTeX } from './katexRender.js';
import { esc, escJsAttr, formatClue } from './htmlUtils.js';
import { getQuestionOutcomeCodes, getOutcomesForTopics, getTopicsForStage, DEFAULT_STAGE } from '../core/outcomes.js';
import { stageHasCourses } from '../core/stages.js';
import { courseTitle } from '../core/senior.js';
import { codeChipsFor, anyCodeVisible } from '../core/codeSystems.js';
import { renderDiagramSVG } from './diagramSVG.js';
import { sketchOf } from './questionLayout.js';
import { ink } from '../core/ink.js';
import { setCuesShown } from '../core/semanticMarkup.js';
import { TICK_KEY, guideLines, markedSegments, marksText, ticksOf, totalMarks, withoutTicks, workingLines } from '../core/marks.js';
import { workedRowsForLines, workedAnswerText } from '../core/worked.js';

const TOPIC_COLOURS = {
    'Number': '#3b82f6', 'Algebra': '#8b5cf6', 'Geometry': '#10b981',
    'Statistics': '#f59e0b', 'Financial Maths': '#ef4444',
    'Trigonometry': '#06b6d4', 'Probability': '#a855f7',
    'Integers': '#3b82f6', 'Decimals': '#3b82f6', 'Rounding': '#3b82f6',
    'Fractions': '#3b82f6', 'Percentages': '#3b82f6',
    'Ratios & Rates': '#0ea5e9',
};

// `questions` are the questions this band shows, in order: the caller has already
// decided how many fit each page (planPreviewPages, the export's own layout), so
// nothing is hidden here. `startNum` is the number of the first one; numbering
// runs continuously across difficulties (Easy 1..n, Medium n+1.., Hard ..).
// Defaults to 1 for standalone use.
export function renderProblemSet(container, questions, settings, difficultyLabel, startNum = 1) {
    if (!container) return;
    setCuesShown(settings.showCues !== false);

    const cols               = settings.cols || 2;
    const showTopic          = settings.showTopic || false;
    // Each code system has its own worksheet switch (core/codeSystems.js). With
    // every system off there is nothing to show, so the chips and header are skipped.
    const showOutcomeChips   = !!settings.psShowOutcomeChips && anyCodeVisible(settings, 'worksheet');
    const showOutcomesHeader = !!settings.psShowOutcomesHeader && anyCodeVisible(settings, 'worksheet');
    const showDiagrams       = settings.showDiagrams !== false;   // default true
    const stage              = settings.stage || DEFAULT_STAGE;
    const activeTopics       = settings.activeTopics || [];
    // Worked answers view (Pro): each question's working and answer written in ink,
    // as the PDF's worked copy prints them. The caller checks the plan.
    const showWorked         = !!settings.previewWorked;

    if (!questions || questions.length === 0) {
        // A stage whose topics are only mapped so far (Stage 6) has nothing to tick yet.
        const what = stageHasCourses(stage) ? courseTitle(settings.course) : stage;
        const mappedOnly = getTopicsForStage(stage, settings.course).length === 0;
        const hint = mappedOnly
            ? `${esc(what)} questions are coming soon. Its syllabus outline is in the sidebar.`
            : 'Select topics and click Generate.';
        container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:40px;">
            ${mappedOnly ? `No ${esc(what)} questions yet.` : `No ${difficultyLabel || ''} questions generated yet.`}<br>
            <small>${hint}</small></div>`;
        return 0;
    }

    // Optional outcomes header — compact strip of NESA outcome pills
    let outcomesHeaderHtml = '';
    if (showOutcomesHeader && activeTopics.length > 0) {
        const outcomes = getOutcomesForTopics(activeTopics, stage);
        if (outcomes.length > 0) {
            const pillsHtml = outcomes.map(o => {
                const pillColor = o.appliesAll ? '#6366f1' : '#10b981';
                // One pill per code system that is on for the worksheet, NESA first.
                return codeChipsFor(o.code, settings, 'worksheet', { nesaTitle: `${o.contentLabel}: ${o.statement}` })
                    .map(chip => chip.systemId === 'nesa'
                        ? `<span style="display:inline-block;background:${pillColor}15;color:${ink(pillColor)};border:1px solid ${pillColor}30;border-radius:4px;padding:1px 6px;font-size:9.5px;font-weight:700;white-space:nowrap;" title="${esc(chip.title)}">${esc(chip.text)}</span>`
                        : `<span class="code-pill code-pill${chip.chipClass}" title="${esc(chip.title)}">${esc(chip.text)}</span>`)
                    .join(' ');
            }).join(' ');
            outcomesHeaderHtml = `<div style="margin-bottom:8px;padding:5px 8px;background:var(--bg-page,#f8fafc);border:1px solid var(--border,#e2e8f0);border-radius:6px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;">
                <span style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--text-muted,#94a3b8);margin-right:2px;white-space:nowrap;">Outcomes</span>
                ${pillsHtml}
            </div>`;
        }
    }

    let html = outcomesHeaderHtml + `<div class="problem-set-grid${showWorked ? ' problem-set-grid--worked' : ''}" data-cols="${cols}">`;

    questions.forEach((item, i) => {
        const topicColor = TOPIC_COLOURS[item.category || item.topic] || '#64748b';
        const topicBadge = showTopic
            ? `<span class="problem-tag" style="background:${topicColor}18; color:${ink(topicColor)}; border:1px solid ${topicColor}35;">${esc(topicPill(item))}</span>`
            : '';

        // item.notes holds the specific sub-topic key (e.g. 'Integers') which maps to outcomes;
        // (item.topic is the same key; item.category is only the colour group, e.g. 'Number').
        // The chip is the outcome of the op that made the question, when it has one.
        const outcomeCodes = showOutcomeChips && item.notes
            ? getQuestionOutcomeCodes(item, stage)
            : [];
        // One chip per code system on for the worksheet, NESA first, then the
        // other systems' codes for the same focus area.
        const outcomeChipsHtml = outcomeCodes.map(c => codeChipsFor(c, settings, 'worksheet').map(chip =>
            `<span class="q-outcome-chip${chip.chipClass ? ` q-outcome-chip${chip.chipClass}` : ''}"${chip.title ? ` title="${esc(chip.title)}"` : ''}>${esc(chip.text)}</span>`
        ).join('')).join('');

        // Topic badge and outcome chips share one centered row beneath the answer line
        const metaRowHtml = (topicBadge || outcomeChipsHtml)
            ? `<div class="problem-meta-row">${topicBadge}${outcomeChipsHtml}</div>`
            : '';

        // AI drafts are labelled on screen only: the PDF never draws this flag.
        const aiFlag = aiDraftFlagHtml(item);

        // Diagram (geometry questions only, when enabled)
        // A question that asks for a sketch has an empty box, as tall as the finished drawing.
        const sketch = sketchOf(item);
        const diagramHtml = sketch ? `<div class="problem-diagram${showWorked ? '' : ' problem-sketch-box'}">${renderDiagramSVG(sketch)}</div>`
            : (showDiagrams || item.diagram?.essential) && item.diagram
            ? `<div class="problem-diagram">${renderDiagramSVG((showWorked && item.answerDiagram) || item.diagram)}</div>`
            : '';

        const workingCount = workingLines(item), marks = showWorked || settings?.showMarks !== false ? marksText(item) : '';
        const workingHtml = workingCount > 0
            ? `<div class="problem-working-area">
                <span class="problem-working-label">Working:${marks ? `<b class="problem-marks">${marks}</b>` : ''}</span>
                ${showWorked ? _workedLinesHtml(item, workingCount) : '<span class="problem-working-line"></span>'.repeat(workingCount)}
               </div>`
            : '';
        const answerInk = showWorked ? workedAnswerText(item) : '';
        const answerLineHtml = answerInk
            ? `<span class="problem-answer-line problem-answer-line--worked"><span class="problem-worked-answer katex-target">${formatClue(answerInk, { mcqGrid: false, keywords: false })}</span></span>`
            : '<span class="problem-answer-line"></span>';

        const guide = showWorked ? guideLines(item) : [];
        const guideHtml = guide.length
            ? `<ul class="marking-guide">${guide.map(g => `<li class="katex-target">${g.tick ? `${_TICK_HTML} ` : ''}${formatClue(g.text, { mcqGrid: false, keywords: false })}</li>`).join('')}</ul>` : '';

        const isLocked = item._locked === true;
        const qNum = startNum + i;
        const lockVerb = isLocked ? 'Unlock' : 'Lock';
        const actionsHtml =
            `<div class="problem-actions">` +
            `<button type="button" class="prob-btn prob-reroll" onclick="window.rerollQuestion('${escJsAttr(item.difficulty)}',${i})" title="Re-roll this question" aria-label="Re-roll question ${qNum}"><i class="fas fa-sync-alt" aria-hidden="true"></i></button>` +
            `<button type="button" class="prob-btn prob-lock${isLocked ? ' is-locked' : ''}" onclick="window.toggleLockQuestion('${escJsAttr(item.difficulty)}',${i})" title="${lockVerb} this question" aria-label="${lockVerb} question ${qNum}" aria-pressed="${isLocked}"><i class="fas fa-${isLocked ? 'lock' : 'lock-open'}" aria-hidden="true"></i></button>` +
            `</div>`;

        html += `<div class="problem-item${isLocked ? ' is-locked' : ''}">
            <div class="problem-clue-row">
                <span class="problem-num">${startNum + i}.</span>
                <div class="problem-clue katex-target">${formatClue(item.clue, { difficulty: item.difficulty })}</div>
                ${actionsHtml}
            </div>
            ${aiFlag}
            ${diagramHtml}
            ${workingHtml}
            <div class="problem-answer-box">
                <span class="problem-answer-label">Answer:</span>
                ${answerLineHtml}
            </div>
            ${guideHtml}
            ${metaRowHtml}
        </div>`;
    });

    // Score bar — students fill in their mark and percentage
    const totalQ = totalMarks(questions);
    const tickKey = showWorked && questions.some(q => q.marks > 1) ? `<span class="tick-key">${_TICK_HTML} ${TICK_KEY}</span>` : '';
    html += `</div><div class="problem-score-bar">${tickKey}
        <span class="problem-score-label">Score:</span>
        <span class="problem-score-blank"></span>
        <span class="problem-score-sep">/ <strong>${totalQ}</strong></span>
        <span class="problem-score-eq">=</span>
        <span class="problem-score-blank"></span>
        <span class="problem-score-pct">%</span>
    </div>`;

    container.innerHTML = html;
    renderKaTeX(container);

    return questions.length;
}

/**
 * The working lines of the worked view: one step per line, the steps written in
 * ink. More steps than lines close up inside the same height, each on a rule of
 * its own, as in the PDF.
 */
/**
 * The on-screen flag for a drafted question (source 'ai', see core/aiQuestions.js).
 * It tells the teacher which drafts were worked out and which still need checking.
 * The printed sheet hides it (print CSS), and the PDF does not use this renderer.
 */
export function aiDraftFlagHtml(item) {
    if (item?.source !== 'ai') return '';
    const text = item.checked === true
        ? 'AI draft: maths checked'
        : 'AI draft: maths not checked, check before printing';
    return `<div class="problem-ai-flag" role="note">${esc(text)}</div>`;
}

const _TICK_HTML = '<i class="fas fa-check mark-tick" role="img" aria-label="1 mark"></i>';
function _workedLinesHtml(item, lines) {
    const rows = workedRowsForLines(markedSegments(item), lines);
    const ink = (t) => `<span class="problem-worked-row katex-target">${_TICK_HTML.repeat(ticksOf(t))}${formatClue(withoutTicks(t), { mcqGrid: false, keywords: false })}</span>`;
    if (rows.length <= lines) {
        return Array.from({ length: lines }, (_, i) =>
            `<span class="problem-working-line">${rows[i] ? ink(rows[i]) : ''}</span>`).join('');
    }
    return `<span class="problem-working-closed" style="--worked-lines:${lines};--worked-rows:${rows.length}">${rows
        .map(r => `<span class="problem-working-line problem-working-line--closed">${ink(r)}</span>`).join('')}</span>`;
}
