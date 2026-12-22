// renderers/problemSet.js — Renders a set of maths questions (Easy/Medium/Hard)
import { renderKaTeX } from './katexRender.js';
import { esc, escJsAttr, formatClue } from './htmlUtils.js';
import { getQuestionOutcomeCodes, getOutcomesForTopics, DEFAULT_STAGE } from '../core/outcomes.js';
import { codeChipsFor, anyCodeVisible } from '../core/codeSystems.js';
import { renderDiagramSVG } from './diagramSVG.js';
import { ink } from '../core/ink.js';
import { maxPerPage } from '../core/density.js';
import { setCuesShown } from '../core/semanticMarkup.js';
import { workedSegments, workedRowsForLines, workedAnswerText } from '../core/worked.js';
import { placementOrder } from './questionLayout.js';

const TOPIC_COLOURS = {
    'Number': '#3b82f6', 'Algebra': '#8b5cf6', 'Geometry': '#10b981',
    'Statistics': '#f59e0b', 'Financial Maths': '#ef4444',
    'Trigonometry': '#06b6d4', 'Probability': '#a855f7',
    'Integers': '#3b82f6', 'Decimals': '#3b82f6', 'Rounding': '#3b82f6',
    'Fractions': '#3b82f6', 'Percentages': '#3b82f6',
    'Ratios & Rates': '#0ea5e9',
};

// `startNum` is the question number to assign to the first question in this
// set, so numbering runs continuously across difficulties (Easy 1..n,
// Medium n+1.., Hard ..). Defaults to 1 for standalone use.
export function renderProblemSet(container, questions, settings, difficultyLabel, startNum = 1, _settled = false) {
    if (!container) return;
    setCuesShown(settings.showCues !== false);

    const cols               = settings.cols || 2;
    const showTopic          = settings.showTopic || false;
    // Each code system has its own worksheet switch (core/codeSystems.js). With
    // every system off there is nothing to show, so the chips and header are skipped.
    const showOutcomeChips   = !!settings.psShowOutcomeChips && anyCodeVisible(settings, 'worksheet');
    const showOutcomesHeader = !!settings.psShowOutcomesHeader && anyCodeVisible(settings, 'worksheet');
    const capPages           = settings.psCapPages || 0;
    const showDiagrams       = settings.showDiagrams !== false;   // default true
    const stage              = settings.stage || DEFAULT_STAGE;
    const activeTopics       = settings.activeTopics || [];
    // Worked answers view (Pro): each question's working and answer written in ink,
    // as the PDF's worked copy prints them. The caller checks the plan.
    const showWorked         = !!settings.previewWorked;

    if (!questions || questions.length === 0) {
        container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:40px;">
            No ${difficultyLabel || ''} questions generated yet.<br>
            <small>Select topics and click Generate.</small></div>`;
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
            ? `<span class="problem-tag" style="background:${topicColor}18; color:${ink(topicColor)}; border:1px solid ${topicColor}35;">${esc(item.badge || item.topic)}</span>`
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
        const diagramHtml = (showDiagrams || item.diagram?.essential) && item.diagram
            ? `<div class="problem-diagram">${renderDiagramSVG(item.diagram)}</div>`
            : '';

        // Working lines: Hard = 3, Medium = 2, Easy = 1
        // A question with noWorking: true has no working area at all.
        const workingCount = item.noWorking ? 0 : item.difficulty === 'Hard' ? 3 : item.difficulty === 'Medium' ? 2 : 1;
        const workingHtml = workingCount > 0
            ? `<div class="problem-working-area">
                <span class="problem-working-label">Working:</span>
                ${showWorked ? _workedLinesHtml(item, workingCount) : '<span class="problem-working-line"></span>'.repeat(workingCount)}
               </div>`
            : '';
        const answerInk = showWorked ? workedAnswerText(item) : '';
        const answerLineHtml = answerInk
            ? `<span class="problem-answer-line problem-answer-line--worked"><span class="problem-worked-answer katex-target">${formatClue(answerInk, { mcqGrid: false })}</span></span>`
            : '<span class="problem-answer-line"></span>';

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
            ${metaRowHtml}
        </div>`;
    });

    // Score bar — students fill in their mark and percentage
    const totalQ = questions.length;
    html += `</div><div class="problem-score-bar">
        <span class="problem-score-label">Score:</span>
        <span class="problem-score-blank"></span>
        <span class="problem-score-sep">/ <strong>${totalQ}</strong></span>
        <span class="problem-score-eq">=</span>
        <span class="problem-score-blank"></span>
        <span class="problem-score-pct">%</span>
    </div>`;

    container.innerHTML = html;
    renderKaTeX(container);

    // Cap-to-N-pages: hide items that overflow the specific page container amount
    if (capPages > 0) {
        // A question too tall for the room left is passed over for a shorter one behind it,
        // as the PDF does. The questions are then drawn again in that order, so the numbers
        // and the answer key follow them.
        const paperMm = settings.paperSize === 'letter' ? 279.4 : 297;
        const fit = _capToPages(container, questions.length, capPages, { reorder: !_settled, paperMm });
        if (fit.order) {
            const placed = fit.order.map(i => questions[i]);
            placed.forEach((item, k) => { questions[k] = item; });
            return renderProblemSet(container, questions, settings, difficultyLabel, startNum, true);
        }
        let visibleCount = fit.shown;
        // Standard density: no more than the per-page maximum on each page.
        const limit = maxPerPage(settings.questionDensity) * capPages;
        if (limit > 0 && visibleCount > limit) visibleCount = _hideBeyond(container, limit);
        const scoreSep = container.querySelector('.problem-score-sep');
        if (scoreSep) scoreSep.innerHTML = `/ <strong>${visibleCount}</strong>`;
        return visibleCount;
    }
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

function _workedLinesHtml(item, lines) {
    const rows = workedRowsForLines(workedSegments(item.worked), lines);
    const ink = (t) => `<span class="problem-worked-row katex-target">${formatClue(t, { mcqGrid: false })}</span>`;
    if (rows.length <= lines) {
        return Array.from({ length: lines }, (_, i) =>
            `<span class="problem-working-line">${rows[i] ? ink(rows[i]) : ''}</span>`).join('');
    }
    return `<span class="problem-working-closed" style="--worked-lines:${lines};--worked-rows:${rows.length}">${rows
        .map(r => `<span class="problem-working-line problem-working-line--closed">${ink(r)}</span>`).join('')}</span>`;
}

/**
 * Hide the questions past the first `limit` that are still showing, from the
 * end, so the numbering stays contiguous. Returns how many remain shown.
 */
function _hideBeyond(container, limit) {
    let shown = 0;
    container.querySelectorAll('.problem-item').forEach(item => {
        if (item.style.display === 'none') return;
        if (shown < limit) shown++;
        else item.style.display = 'none';
    });
    return shown;
}

/**
 * After render, measure which grid items overflow the page container and
 * remove them, replacing with an overflow notice.
 */
function _capToPages(container, total, capPages, { reorder = false, paperMm = 297 } = {}) {
    const page = container.closest('.page');
    if (!page) return { order: null, shown: total };

    const wasHidden = !page.classList.contains('visible');
    const prevStyle = wasHidden ? {
        display: page.style.display,
        visibility: page.style.visibility,
        position: page.style.position,
        zIndex: page.style.zIndex,
    } : null;

    // The zoom (ui/zoom.js) scales the page with a CSS transform. getBoundingClientRect()
    // reports scaled rects while getComputedStyle() reports the unscaled min-height, so
    // the cut-off line moved with the zoom level: the same seed gave 9 Easy questions at
    // 100% and 2 at 200%. Measure untransformed. The page also has a transform transition,
    // so the transition is switched off too: otherwise the rects read mid-animation.
    const prevTransform = page.style.transform;
    const prevTransition = page.style.transition;
    page.style.transition = 'none';
    page.style.transform = 'none';

    // Temporarily show the page to measure rects accurately if it is hidden
    if (wasHidden) {
        page.style.display = 'block';
        page.style.visibility = 'hidden';
        page.style.position = 'absolute';
        page.style.zIndex = '-9999';
    }

    const pageTop = page.getBoundingClientRect().top;
    // Use the resolved paper-size min-height, not the rect height: when items
    // overflow, .page expands and bottom-top would no longer be the paper size,
    // so nothing would ever be considered "off-page".
    const cs = getComputedStyle(page);
    const cssMinH = parseFloat(cs.minHeight);
    const pageHeight = (cssMinH > 0 && Number.isFinite(cssMinH))
        ? cssMinH
        : (page.getBoundingClientRect().bottom - pageTop);
    // Reserve a little room at the bottom so the score bar stays on the page,
    // and the difficulty spectrum below the questions keeps its height too.
    const SCORE_RESERVE = 34;
    // The PDF's later pages start their body 25 mm down (MARGIN + 15 mm, see drawQuestionPage).
    const RUNNING_HEAD_MM = 25;
    const spectrumEl = page.querySelector('.p-spectrum');
    const spectrumH = spectrumEl ? spectrumEl.getBoundingClientRect().height : 0;
    const limitBottom = pageTop + (pageHeight * capPages) - SCORE_RESERVE - spectrumH;

    const restore = () => {
        page.style.transform = prevTransform;
        page.style.transition = prevTransition;
        if (wasHidden) {
            page.style.display = prevStyle.display;
            page.style.visibility = prevStyle.visibility;
            page.style.position = prevStyle.position;
            page.style.zIndex = prevStyle.zIndex;
        }
    };

    const grid = container.querySelector('.problem-set-grid');
    if (!grid) {
        restore();
        return { order: null, shown: total };
    }

    // Fill the columns top-to-bottom (column-major, "newspaper" style) to match
    // the PDF export. CSS's default `column-fill: balance` would spread the questions
    // evenly across both columns, so the grid is held to the available height with
    // `column-fill: auto`: column 1 fills to the page bottom, then column 2.
    const gridTop = grid.getBoundingClientRect().top;
    const availH  = Math.max(0, limitBottom - gridTop);
    grid.style.height     = availH + 'px';
    grid.style.columnFill = 'auto';
    grid.style.overflow   = 'hidden';
    const items = Array.from(grid.querySelectorAll('.problem-item'));

    // Page by page, as the PDF lays a band out: page 1 has room down to the score bar and
    // spectrum; later pages start below a running head. A question too tall for the room left
    // moves aside for the first later one that fits (placementOrder, the PDF's rule). The
    // questions that do not fit are hidden; the placed ones are the first `placed` in order.
    const cols = Number(grid.dataset.cols) === 2 ? 2 : 1;
    // The PDF's body ends 26.5 mm above the foot of the sheet: 10 mm margin, 9 mm for the score
    // line, the 5 mm spectrum and its 2.5 mm gap (pdf/pdfExport.js pageBottom).
    const bodyBottom = pageTop + pageHeight * (paperMm - 26.5) / paperMm;
    const laterCapacity = pageHeight - SCORE_RESERVE - spectrumH - RUNNING_HEAD_MM * pageHeight / paperMm;
    const capacities = Array.from({ length: capPages }, (_, p) => (p === 0 ? bodyBottom - gridTop : laterCapacity));
    const heights = items.map(item => item.getBoundingClientRect().height + (parseFloat(getComputedStyle(item).marginBottom) || 0));
    const { order, placed } = placementOrder(heights, { cols, capacities });
    if (reorder && order.some((idx, p) => idx !== p)) {
        restore();
        return { order, shown: placed };
    }
    items.forEach((item, i) => { if (i >= placed) item.style.display = 'none'; });

    restore();

    return { order: null, shown: placed };
}

