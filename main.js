// =============================================================
// main.js — Application entry point (Maths Question Sets Edition)
// =============================================================
import { state, ALL_SUBTOPICS, SUB_OPS, setGeneratedSets, setActivePage, applyStateToDOM, syncSettingsFromDOM, topicSlug, sanitizeImportedState } from './core/state.js';
import { esc, escJsAttr } from './renderers/htmlUtils.js';
import { getOutcomesForTopics, getTopicsForOutcomeCodes, getTopicsForStage, getReviewTopics, STAGE_OUTCOMES, STAGE_TOPICS, STRANDS, TOPIC_STRAND_MAP } from './core/outcomes.js';
import { stageInfo, stageHasPath, stageHasCourses, reviewStageOf, stageRank } from './core/stages.js';
import { plannedFocusAreas, focusAreaForTopic, unbuiltSubtopics } from './core/focusAreas.js';
import { splitSavedTicks, swapSharedTicks } from './core/courseTicks.js';
import { courseInfo, courseLabel, coursesForYear, courseForYear, isKnownCourse, reviewCourseOf } from './core/senior.js';
import { courseHasQuestions, openCourse, movedCourseNote } from './core/openCourse.js';
import { pushHistory, undo, redo, restoreSnapshot } from './core/history.js';
import { findPreset, presetSelection } from './core/presets.js';
import { readSetups, writeSetups, saveSetup, deleteSetup, setupSnapshotFrom, hiddenSubOpsIn } from './core/savedSetups.js';
import { renderPresetOptions, renderPresetDetail, renderSetupOptions } from './ui/presetsPanel.js';
import { saveState, loadRawState, hardReset } from './core/storage.js';

import { renderProblemSet } from './renderers/problemSet.js';
import { previewPageFit, ensurePreviewPageFit } from './ui/previewPlan.js';
import { renderKeys } from './renderers/keys.js';
import { renderSpectrumHtml, renderDifficultyKey } from './renderers/spectrum.js';
import { CODE_SYSTEMS, CODE_SCOPES, codeVisible, anyCodeVisible, codeChipsFor } from './core/codeSystems.js';
import { acTitleFor } from './core/acara.js';
import { acCodesForOps, acCodesOfOp, acDescriptor } from './core/acFilter.js';
import { spectrumLayout, difficultyLine, guideNote } from './core/spectrum.js';
import { autoTitle, autoSubtitle, isAutomatic, sourceLabel, SOURCE_FOOT_CHARS, DEFAULT_TITLE, LEGACY_TITLE, LEGACY_SUBTITLE } from './core/autoTitle.js';
import { activeTopicsOf, guideOf, sheetContents } from './core/selection.js';

import { exportPDF, keyPlan, workedPlan, printedPagesOf } from './pdf/pdfExport.js';
import { makeExportId, exportIdText } from './pdf/pdfHelpers.js';
import { planExport, pageNumberText, splitForCopies } from './core/exportPlan.js';
import { openPrintOverview, updatePrintOverview } from './ui/printOverview.js';
import { overviewPages } from './ui/overviewPages.js';
import { drawClassSizes } from './ui/classSizes.js';
import { CLASS_SIZES_KEY, readClassSizes, rememberClassSize } from './core/classSizes.js';
import { applyFormulaHints } from './generators/formulaHints.js';

import { showToast } from './ui/toast.js';
import { generateMathsQuestions, generateSetBands } from './generators/mathsQuestionGen.js';
import { groupSubOps, subOpTiers, defaultSubOpKeys, isReviewOnlyTopic } from './generators/subOps.js';
import { lockScopeOf, carryLocks } from './core/locks.js';
import { openModal, closeModal } from './ui/modal.js';
import { setupSidebarResize, setupDrawerDismiss, toggleSidebar, switchTab, setupTablistKeys, closeSidebarOnNarrow } from './ui/sidebar.js';
import { toggleDarkMode } from './ui/darkMode.js';
import { adjustZoom, resetZoom, setupZoomAutoFit, applyZoom } from './ui/zoom.js';
import { setupSortableList } from './ui/pageOrder.js';
import { pageTabOrder } from './core/pageTabs.js';
import { printableWatermark, WATERMARK_MAX_BYTES } from './core/watermark.js';
import { checkedNote } from './core/checked.js';
import { setupDragAndDrop } from './ui/dropZone.js';

import { downloadConfig } from './import-export/exportConfig.js';
import { hasFeature, requireFeature, FEATURE, TIER, GROUPS, ADMIN_KEY, FREE_LIMITS, SAME_COPIES, quotaUnits, isAdmin, enableAdminMode, disableAdminMode, getActiveGroupId, getCurrentTier, requestedExportCopies, requestedSameCopies, sameCopiesLimit } from './payments/access.js';
import { copyLimitMessage } from './payments/copies.js';
import { usageView, readLocalUsage, recordLocalExport, LOCAL_USAGE_KEY, OVERVIEW_PREF_KEY, readOverviewFirst, afterExportText } from './payments/usage.js';
import { renderPlanUI, setPlanHandlers, openPlanDialog, closePlanDialog, setPlanInterval, bindPlanDialog } from './ui/planDashboard.js';
import { initAiDialog } from './ui/aiDialog.js';
import { handleSignInReturn, requestEmailLink, providerSignInUrl, signOut, deleteAccount, signedInEmail, signInAvailable } from './payments/signin.js';
import { isPlanConfigured } from './payments/plans.js';
import { applyEntitlements, bindLockedClicks, setLockedHandler } from './ui/entitlementsUI.js';
import { pruneExpiredSession } from './payments/session.js';
import { handleCheckoutReturn, initiateCheckout, openCustomerPortal, refreshSession, reserveCopies, releaseCopies, getCopyStatus } from './payments/stripe.js';
import {
    openAccessPanel, closeAccessPanel,
    applyGroupPreset, acpFeatureChange,
    applyAccessOverrides, resetAccessOverrides,
} from './ui/accessPanel.js';

// =============================================================
// Constants
// =============================================================
// The footer Regenerate button's resting label (same icon as the footer everywhere).
const REGENERATE_HTML = '<i class="fas fa-sync-alt" aria-hidden="true"></i> Regenerate';

// Stacked a/b fraction, drawn as text so it reads as a fraction at sidebar size.
const FRAC_GLYPH = '<span class="glyph-frac"><span>a</span><span>b</span></span>';

// Labels follow the NESA Mathematics K–10 (2022) focus-area names. A topic
// shows a Font Awesome `icon`, or a typographic `glyph` (HTML, trusted static
// text) where no icon says the concept: ".1" style decimals, ≈ rounding, aⁿ, a/b.
const TOPIC_META = {
    // ── Number and Algebra ──
    'Integers':                 { label: 'Computation with Integers',  icon: 'fas fa-hashtag' },
    'Decimals':                 { label: 'Decimals',                    glyph: '0.1' },
    'Rounding':                 { label: 'Rounding',                    glyph: '≈' },
    'Fractions':                { label: 'Fractions',                   glyph: FRAC_GLYPH },
    'Percentages':              { label: 'Percentages',                  icon: 'fas fa-percent' },
    'Financial Maths':          { label: 'Financial Mathematics',        icon: 'fas fa-dollar-sign' },
    'Ratios & Rates':           { label: 'Ratios and Rates',             icon: 'fas fa-balance-scale' },
    'Algebra':                  { label: 'Algebraic Expressions',        icon: 'fas fa-x' },
    'Indices':                  { label: 'Indices',                      icon: 'fas fa-superscript' },
    'Algebraic Indices':        { label: 'Algebraic Indices',            glyph: 'a<sup>n</sup>' },
    'Equations':                { label: 'Equations',                    icon: 'fas fa-equals' },
    'Linear Relationships':     { label: 'Linear Relationships',         icon: 'fas fa-chart-line' },
    'Non-linear Relationships': { label: 'Non-Linear Relationships',     icon: 'fas fa-bezier-curve' },
    'Variation & Rates of Change': { label: 'Variation and Rates of Change', icon: 'fas fa-arrow-trend-up' },
    // ── Measurement and Space ──
    'Length':                   { label: 'Length',                       icon: 'fas fa-ruler-horizontal' },
    'Area':                     { label: 'Area and Surface Area',        icon: 'fas fa-vector-square' },
    'Volume':                   { label: 'Volume',                       icon: 'fas fa-cube' },
    'Time':                     { label: 'Time',                         icon: 'fas fa-clock' },
    'Properties of Geometrical Figures': { label: 'Properties of Geometrical Figures', icon: 'fas fa-shapes' },
    "Pythagoras' Theorem":      { label: "Pythagoras' Theorem",          icon: 'fas fa-draw-polygon' },
    'Trigonometry':             { label: 'Right-Angled Triangles (Trigonometry)', icon: 'fas fa-drafting-compass' },
    // ── Statistics and Probability ──
    'Data Classification and Visualisation': { label: 'Data Classification and Visualisation', icon: 'fas fa-table-list' },
    'Statistics':               { label: 'Data Analysis',                icon: 'fas fa-chart-bar' },
    'Probability':              { label: 'Probability',                  icon: 'fas fa-dice' },
    // ── Primary stages: the sidebar shows the stage's focus-area name (_topicLabel) ──
    'Whole Numbers':            { label: 'Whole Numbers',                icon: 'fas fa-list-ol' },
    'Shapes and Area':          { label: 'Shapes and Area',              icon: 'fas fa-shapes' },
    'Length and Perimeter':     { label: 'Length and Perimeter',         icon: 'fas fa-ruler-horizontal' },
    'Addition and Subtraction': { label: 'Addition and Subtraction',     icon: 'fas fa-plus-minus' },
    'Multiplication and Division': { label: 'Multiplication and Division', icon: 'fas fa-xmark' },
    'Primary Fractions':        { label: 'Fractions',                    icon: 'fas fa-chart-pie' },
    'Primary Data':             { label: 'Data',                         icon: 'fas fa-chart-column' },
    'Primary Chance':           { label: 'Chance',                       icon: 'fas fa-dice' },
    'Primary Time and Mass':    { label: 'Time and Mass',                icon: 'fas fa-clock' },
    'Primary 3D Shapes':        { label: '3D Shapes',                    icon: 'fas fa-cube' },
    // ── Stage 6: the sidebar shows the course's focus-area name (_topicLabel) ──
    'Std 11 Formulas':          { label: 'Formulas and equations',       icon: 'fas fa-square-root-variable' },
    'Std 11 Data':              { label: 'Data analysis',                icon: 'fas fa-chart-column' },
    'Std 11 Earning':           { label: 'Earning money',                icon: 'fas fa-money-check-dollar' },
    'Std 11 Linear':           { label: 'Linear relationships', icon: 'fas fa-chart-line' },
    'Std 11 Managing':         { label: 'Managing money', icon: 'fas fa-wallet' },
    'Std 11 Measurement':      { label: 'Applications of measurement', icon: 'fas fa-ruler-combined' },
    'Std 11 Networks':         { label: 'Networks, paths and trees', icon: 'fas fa-diagram-project' },
    'Std 11 Time':             { label: 'Time and location', icon: 'fas fa-earth-oceania' },
    'Std 1 Bivariate': { label: 'Bivariate data analysis', icon: 'fas fa-chart-line' },
    'Std 2 Bivariate': { label: 'Bivariate data analysis', icon: 'fas fa-chart-line' },
    'Std 1 Algebra': { label: 'Algebraic relationships', icon: 'fas fa-chart-line' },
    'Std 2 Algebra': { label: 'Algebraic relationships', icon: 'fas fa-chart-line' },
    'Std 1 Ratios': { label: 'Ratios and rates', icon: 'fas fa-balance-scale' },
    'Std 2 Ratios': { label: 'Ratios and rates', icon: 'fas fa-balance-scale' },
    'Std 2 Flow': { label: 'Network flow', icon: 'fas fa-diagram-project' },
    'Std 2 Critical Path': { label: 'Critical path analysis', icon: 'fas fa-diagram-project' },
    'Std 1 Investment': { label: 'Investment', icon: 'fas fa-piggy-bank' },
    'Std 1 Loans': { label: 'Depreciation and loans', icon: 'fas fa-credit-card' },
    'Std 2 Investment': { label: 'Investment and loans', icon: 'fas fa-piggy-bank' },
    'Std 2 Annuities': { label: 'Annuities', icon: 'fas fa-coins' },
    'Std 1 Triangles': { label: 'Right-angled triangles', icon: 'fas fa-drafting-compass' },
    'Std 2 Trigonometry': { label: 'Trigonometry', icon: 'fas fa-drafting-compass' },
    'Std 1 Probability': { label: 'Probability', icon: 'fas fa-dice' },
    'Std 2 Probability': { label: 'Probability', icon: 'fas fa-dice' },
    'Std 2 Normal Distribution': { label: 'The normal distribution', icon: 'fas fa-chart-area' },
    'Adv 11 Functions': { label: 'Working with functions', icon: 'fas fa-chart-line' },
    'Adv 11 Trigonometry': { label: 'Trigonometry and measure of angles', icon: 'fas fa-drafting-compass' },
    'Adv 11 Identities': { label: 'Trigonometric identities and equations', icon: 'fas fa-wave-square' },
    'Adv 11 Differentiation': { label: 'Introduction to differentiation', icon: 'fas fa-arrow-trend-up' },
    'Adv 11 Logarithms': { label: 'Exponential and logarithmic functions', icon: 'fas fa-chart-line' },
    'Adv 11 Transformations': { label: 'Graph transformations', icon: 'fas fa-up-down-left-right' },
    'Adv 11 Probability': { label: 'Probability and data', icon: 'fas fa-dice' },
    'Adv 12 Waves and Scales': { label: 'Further graph transformations and modelling', icon: 'fas fa-wave-square' },
    'Adv 12 Series': { label: 'Sequences and series', icon: 'fas fa-list-ol' },
    'Adv 12 Differentiation': { label: 'Differential calculus', icon: 'fas fa-arrow-trend-up' },
    'Adv 12 Integration': { label: 'Integral calculus', icon: 'fas fa-chart-area' },
    'Adv 12 Calculus Applications': { label: 'Applications of calculus', icon: 'fas fa-chart-line' },
    'Adv 12 Random Variables': { label: 'Random variables', icon: 'fas fa-chart-column' },
    'Adv 12 Finance': { label: 'Financial mathematics', icon: 'fas fa-piggy-bank' },
    'Ext 11 Functions': { label: 'Further work with functions', icon: 'fas fa-right-left' },
    'Ext 11 Polynomials': { label: 'Polynomials', icon: 'fas fa-superscript' },
    'Ext 11 Trigonometry': { label: 'Further trigonometry', icon: 'fas fa-wave-square' },
    'Ext 11 Counting': { label: 'Permutations and combinations', icon: 'fas fa-list-ol' },
    'Ext 11 Binomial Theorem': { label: 'The binomial theorem', icon: 'fas fa-layer-group' },
    'Ext 12 Proof by Induction': { label: 'Proof by mathematical induction', icon: 'fas fa-stairs' },
    'Ext 12 Vectors': { label: 'Introduction to vectors', icon: 'fas fa-location-arrow' },
    'Ext 12 Inverse Trigonometry': { label: 'Inverse trigonometric functions', icon: 'fas fa-rotate-left' },
    'Ext 12 Calculus Skills': { label: 'Further calculus skills', icon: 'fas fa-wave-square' },
    'Ext 12 Applications of Calculus': { label: 'Further applications of calculus', icon: 'fas fa-chart-area' },
    'Ext 12 Binomial Distribution': { label: 'The binomial distribution and sampling distribution of the mean', icon: 'fas fa-chart-column' },
    'Ext 2 Proof': { label: 'The nature of proof', icon: 'fas fa-scale-balanced' },
    'Ext 2 Vectors': { label: 'Further work with vectors', icon: 'fas fa-globe' },
    'Ext 2 Complex Numbers': { label: 'Introduction to complex numbers', icon: 'fas fa-compass' },
    'Ext 2 Integration': { label: 'Further integration', icon: 'fas fa-wave-square' },
    'Ext 2 Mechanics': { label: 'Applications of calculus to mechanics', icon: 'fas fa-weight-hanging' },
};

const debounceFn = (func, wait) => {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => func(...args), wait); };
};

// =============================================================
// Generation
// =============================================================
function getActiveTopics() {
    return activeTopicsOf(state);
}

/** `returningLocks`: the locks noted with the selection Undo or Redo has just restored. */
function generateAll({ returningLocks } = {}) {
    syncSettingsFromDOM();
    const topics = getActiveTopics();
    refreshAutoTitles();

    if (topics.length === 0) {
        const allSelected = ALL_SUBTOPICS.filter(t => state.selectedTopics[t]);
        const hasOutcomeFilter = Object.values(state.selectedOutcomes).some(Boolean);
        // The unlocked questions on screen came from a selection that is now empty, so
        // drop them rather than leave a preview that no longer matches the sidebar. Locked
        // questions stay, so ticking their topic again brings them back.
        const elsewhere = q => stageHasCourses(state.stage) && !_stageTopics().includes(q.notes);
        const locked = key => (state.generatedSets[key] || []).filter(q => q?._locked).filter(q => !elsewhere(q));
        setGeneratedSets({ easy: locked('easy'), medium: locked('medium'), hard: locked('hard') });
        renderActivePage();
        _updateTopicWarnings(state.generatedSets);   // the per-topic "N Qs" counts follow the preview
        _pendingTopicChange = false;
        _updateGenerateButtonState(0);
        if (allSelected.length > 0 && hasOutcomeFilter) {
            showToast('Outcome filter excluded all selected topics. Clear filters or select matching topics.', 'warning');
        } else {
            showToast('Select at least one topic to generate questions.', 'warning');
        }
        saveState();
        return;
    }

    // Show loading state only when we will actually generate
    const btn = document.getElementById('btn-generate');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Generating…'; }

    // Always generate enough questions to fill the selected number of pages
    const GENERATE_COUNT = 30;
    const seedInput = document.getElementById('seed-input');
    // Only treat the seed as locked when the user typed it themselves —
    // not when we auto-filled it after the previous Generate. Otherwise
    // Regenerate would reuse the same seed and produce identical questions.
    const userTyped = seedInput && seedInput.dataset.auto !== 'true' && seedInput.value.trim() !== '';
    const lockedSeed = userTyped ? parseInt(seedInput.value, 10) : null;
    const seed = lockedSeed != null && !isNaN(lockedSeed)
        ? lockedSeed
        : Date.now() + (state.settings.exportCount || 0) * 1_000_000;
    if (seedInput) {
        seedInput.value = seed;
        seedInput.dataset.auto = 'true';
    }
    state.settings.previewSeed = seed;

    // Sub-op filter for the selected topics: each topic's saved selection, or its
    // stage default. Explicit for every topic so Stage 4 review ops (Stage 5 only,
    // unticked by default) generate only when the teacher has ticked them.
    const subOpsFilter = Object.fromEntries(topics.map(t => [t, _effectiveSubOpKeys(t)]));

    const sets = generateSetBands({
        subTopics: topics, subOpsFilter, count: GENERATE_COUNT, seed,
        showFormulas: state.settings.showFormulas, stage: state.stage, includePath: state.includePath,
    });

    // Preserve locked questions that still match the selection; clear the rest, so a
    // lock made under another stage, Path setting, topic or skill never reappears.
    const clearedLocks = carryLocks(sets, state.generatedSets, {
        topics, stage: state.stage, includePath: state.includePath,
        subOpsFor: _effectiveSubOpKeys,
    }, returningLocks);
    if (clearedLocks > 0) {
        const one = clearedLocks === 1;
        const undoTip = returningLocks ? '' : ` Undo brings ${one ? 'it' : 'them'} back.`;
        showToast(`${clearedLocks} locked ${one ? 'question was' : 'questions were'} cleared because the stage, Path, topic or skill changed.${undoTip}`, 'warning');
    }

    setGeneratedSets(sets);
    renderActivePage();
    saveState();
    _updateTopicWarnings(sets);

    const total = (sets.easy?.length || 0) + (sets.medium?.length || 0) + (sets.hard?.length || 0);
    if (total === 0) {
        showToast('No questions generated. Enable at least one operation per topic.', 'warning');
    } else {
        const totalFailed = (sets.easy?._failCount || 0) + (sets.medium?._failCount || 0) + (sets.hard?._failCount || 0);
        if (totalFailed > 5) showToast(`${totalFailed} question slots couldn't be filled — try enabling more operations or topics.`, 'warning');
    }

    _pendingTopicChange = false;
    _updateGenerateButtonState(getActiveTopics().length);
    if (btn) { btn.disabled = false; btn.innerHTML = REGENERATE_HTML; }
}

const debouncedGenerate = debounceFn(generateAll, 300);
const debouncedUpdateUI = debounceFn(() => { saveState(); updateUI(); }, 500);

// ─── Per-question reroll and lock ────────────────────────────────────────────
function rerollQuestion(diffLabel, index) {
    const key = diffLabel.toLowerCase();
    const arr = state.generatedSets[key];
    if (!arr || index < 0 || index >= arr.length) return;
    const original = arr[index];
    if (original._locked) return;

    const subTopic  = original.notes;  // e.g. 'Integers'
    const subOpsFilter = { [subTopic]: _effectiveSubOpKeys(subTopic) };
    const existingClues = new Set(arr.map((q, i) => (i !== index ? q.clue : null)).filter(Boolean));

    let newQ = null;
    for (let attempt = 0; attempt < 25; attempt++) {
        const candidates = generateMathsQuestions({
            subTopics: [subTopic], subOpsFilter, difficulty: diffLabel, count: 1,
            seed: Date.now() + attempt * 997,
            showFormulas: state.settings.showFormulas, stage: state.stage, includePath: state.includePath,
        });
        if (candidates.length && !existingClues.has(candidates[0].clue)) {
            newQ = candidates[0];
            break;
        }
    }
    if (!newQ) { showToast('Could not find a unique replacement — try enabling more operations.', 'warning'); return; }
    arr[index] = newQ;
    renderActivePage();
    saveState();
}

function toggleLockQuestion(diffLabel, index) {
    const key = diffLabel.toLowerCase();
    const arr = state.generatedSets[key];
    if (!arr || index < 0 || index >= arr.length) return;
    const q = arr[index];
    q._locked = !q._locked;
    if (q._locked) q._lockScope = lockScopeOf({ stage: state.stage, includePath: state.includePath });
    else delete q._lockScope;
    renderActivePage();
    saveState();
}

// Stores the last rendered visible question counts; read by renderExportPreview()
let _lastRenderedCounts = { easy: 0, medium: 0, hard: 0 };
// Tracks whether topic/sub-op changes have been made since the last generateAll()
let _pendingTopicChange = false;

// =============================================================
// Status badge
// =============================================================
// =============================================================
// Rendering
// =============================================================
// Page heads, as in the PDF: the first printed band page (in page order, among
// the enabled pages) carries the hero head — title, subtitle, Name/Class/Date;
// every other page shows a one-line running head so questions get the room.
const _PAGE_IDS = { easy: 'page1', medium: 'page2', hard: 'page3', key: 'page4', blank: 'page6' };
/** The preview's page tabs follow Page Order, as the PDF's pages do (core/pageTabs.js). */
function _applyPageTabOrder(s) {
    const strip = document.querySelector('.page-tabs');
    if (!strip) return;
    for (const tab of pageTabOrder(s.pageOrder || ['easy', 'medium', 'hard', 'key'])) {
        const btn = strip.querySelector(`.page-btn[data-page="${tab}"]`);
        if (btn) strip.appendChild(btn);   // moving each tab to the end, in order, sorts the strip
    }
}

function _applyPageHeads(s) {
    _applyPageTabOrder(s);
    const order = s.pageOrder || ['easy', 'medium', 'hard', 'key'];
    const lead = order.find(p => p !== 'key' && p !== 'worked' && s.opts?.[p] !== false);
    Object.entries(_PAGE_IDS).forEach(([key, id]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle('page--lead', key === lead);
        el.classList.toggle('page--running', key !== lead);
    });
    _renderHeadLogos();
}

/** The school logo at the top left of each page head in the preview, as the PDF's first page has it. */
function _renderHeadLogos() {
    const logo = hasFeature(FEATURE.HEADER_LOGO) ? state.headerLogo : null;
    document.querySelectorAll('.page .page-header').forEach(header => {
        let img = header.querySelector('.head-logo');
        if (!logo) { img?.remove(); return; }
        if (!img) {
            img = Object.assign(document.createElement('img'), { className: 'head-logo', alt: 'School logo' });
            header.prepend(img);
        }
        if (img.getAttribute('src') !== logo.src) img.src = logo.src;
    });
}

/**
 * The blank working page: ruled lines or a 5 mm grid, one wide area or two
 * columns, drawn in CSS so the preview's pitches are the PDF's (8 mm lines,
 * 5 mm grid). The data attributes are what the stylesheet reads.
 */
function _renderBlankWork(s) {
    const area = document.getElementById('blank-work-area');
    if (!area) return;
    const pattern = s.blankWorkPattern === 'grid' ? 'grid' : 'lines';
    const layout  = s.blankWorkLayout  === 'two'  ? 'two'  : 'full';
    area.dataset.pattern = pattern;
    area.dataset.layout  = layout;
    const panes = layout === 'two' ? 2 : 1;
    if (area.children.length !== panes) {
        area.innerHTML = Array.from({ length: panes }, () => '<div class="blank-work-pane"></div>').join('');
    }
}

/** The settings with what a page of questions also needs to know (renderProblemSet). */
function _sheetSettings() {
    return {
        ...state.settings,
        activeTopics: Object.keys(state.selectedTopics).filter(t => state.selectedTopics[t]),
        stage: state.stage,
        course: state.course,
        guideNote: guideNote(guideOf(state)),
        previewWorked: !!state.previewWorked,   // the preview's worked answers toggle (session only)
    };
}

function renderActivePage() {
    syncSettingsFromDOM();
    applyFormulaHints(state.generatedSets, state.settings.showFormulas);   // the hint switches act on the sheet at once
    _applyPageHeads(state.settings);
    _renderBlankWork(state.settings);
    const sets = state.generatedSets;
    const s    = state.settings;

    const sWithTopics = _sheetSettings();

    // Which questions each band page shows, and their numbers, come from the PDF's own
    // layout (ui/previewPlan.js), so the preview matches the printed sheet. Until the PDF
    // engine has loaded the page keeps what it showed; it is re-rendered when it is ready.
    const fit = previewPageFit(s, () => renderActivePage());
    if (fit.status === 'loading') return;
    const { visible, startNum, printed } = fit.layout;
    _renderDifficultyKey();
    _renderSpectrum('p1-spectrum', 'easy');
    _renderSpectrum('p2-spectrum', 'medium');
    _renderSpectrum('p3-spectrum', 'hard');
    const nEasy   = renderProblemSet(document.getElementById('p1-area'), (sets.easy   || []).slice(0, visible.easy),   sWithTopics, 'Easy',   startNum.easy);
    const nMedium = renderProblemSet(document.getElementById('p2-area'), (sets.medium || []).slice(0, visible.medium), sWithTopics, 'Medium', startNum.medium);
    const nHard   = renderProblemSet(document.getElementById('p3-area'), (sets.hard   || []).slice(0, visible.hard),   sWithTopics, 'Hard',   startNum.hard);
    // A band with no visible question has no grade guide on its page.
    if (!nEasy)   document.getElementById('p1-spectrum').innerHTML = '';
    if (!nMedium) document.getElementById('p2-spectrum').innerHTML = '';
    if (!nHard)   document.getElementById('p3-spectrum').innerHTML = '';

    // The answer key lists the printed questions only, with the sheet's numbering.
    const keyPart = (band) => printed.has(band) ? (sets[band] || []).slice(0, visible[band]) : [];
    const keySets = { easy: keyPart('easy'), medium: keyPart('medium'), hard: keyPart('hard') };
    const id = state.settings.showExportId === false || state.settings.previewSeed == null ? '' : makeExportId(state.settings.previewSeed);
    const note = checkedNote(Object.values(keySets).flat(), id);
    renderKeys(document.getElementById('key-container'), keySets, { ...sWithTopics, checkedNote: note }, { ...startNum });

    _lastRenderedCounts = { easy: nEasy, medium: nMedium, hard: nHard };
    _updateQuestionsPerPageSummary(nEasy, nMedium, nHard, state.questionsPerSet || 1);
    _updatePageButtonLabels(nEasy, nMedium, nHard);
    renderExportPreview();
    applyZoom();   // pages may have just changed visibility/size — keep fit-to-width margins right
}

/** The Editor's key to Easy, Medium and Hard, in the words the footer prints. */
function _renderDifficultyKey() {
    const el = document.getElementById('difficulty-key');
    if (!el) return;
    el.innerHTML = renderDifficultyKey(guideOf(state));
    _renderGradeLines();
}

/** The same guide above each topic's question types: it follows the whole sheet, as the key and footer do. */
function _renderGradeLines() {
    const grade = difficultyLine(guideOf(state));
    document.querySelectorAll('.topic-subtypes .grade-band').forEach(el => { el.textContent = grade.text; el.title = grade.title; });
}

/** Fill one question page's grade guide. `band` is its difficulty. */
function _renderSpectrum(elId, band) {
    const el = document.getElementById(elId);
    const layout = state.settings.showBandGuide === false ? null : spectrumLayout(band, guideOf(state));
    if (el) el.innerHTML = renderSpectrumHtml(layout);
}

/** One line under Pages per difficulty: how many questions print in each band. */
function _updateQuestionsPerPageSummary(nEasy, nMedium, nHard, pages) {
    const el = document.getElementById('questions-per-page-summary');
    if (!el) return;
    const total = nEasy + nMedium + nHard;
    if (total === 0) {
        const generated = ['easy', 'medium', 'hard'].some(k => state.generatedSets[k]?.length);
        el.classList.toggle('qpp-summary--warn', generated);
        el.textContent = generated ? 'No questions fit. Use smaller text or larger paper.' : 'Tick a topic to make questions.';
        return;
    }
    el.classList.remove('qpp-summary--warn');
    const bands = [['Easy', 'fa-seedling', nEasy], ['Medium', 'fa-bolt', nMedium], ['Hard', 'fa-fire', nHard]]
        .filter(([, , n]) => n > 0)
        .map(([label, icon, n]) => `<span class="qpp-band"><i class="fas ${icon} qpp-icon" aria-hidden="true"></i>${label} ${n}</span>`);
    el.innerHTML = `<strong>${total} question${total === 1 ? '' : 's'}</strong>${bands.join('')}`
        + (pages > 1 ? '<span class="qpp-band">over 2 pages each</span>' : '');
}

function _updatePageButtonLabels(nEasy, nMedium, nHard) {
    // The tabs are found by their data-page number: their order follows Page Order (_applyPageTabOrder).
    // The Blank-sheet tab (data-page 5) keeps its own label. A page that is not ticked to print
    // keeps its tab, so it can be checked first, and says "Off".
    const opts = state.settings.opts || {};
    const labels = {
        1: ['fa-seedling', 'Easy',   nEasy,   opts.easy],
        2: ['fa-bolt',     'Medium', nMedium, opts.medium],
        3: ['fa-fire',     'Hard',   nHard,   opts.hard],
        4: ['fa-key',      'Key',    0,       opts.key],
    };
    for (const [page, [icon, name, n, on]] of Object.entries(labels)) {
        const btn = document.querySelector(`.page-tabs .page-btn[data-page="${page}"]`);
        if (!btn) continue;
        const prints = on !== false;
        const count = n > 0 ? ` (${n})` : '';
        btn.innerHTML = `<i class="fas ${icon}" aria-hidden="true"></i> ${name}${prints ? count : ' <span class="off-tag">Off</span>'}`;
        btn.classList.toggle('page-btn--off', !prints);
        btn.title = prints ? '' : 'Not in the PDF. To print it, tick it under Output, Pages.';
        btn.setAttribute('aria-label', `${name}${count}${name === 'Key' ? ', answer key' : ''} page${prints ? '' : ', off: not in the PDF'}`);
    }
}

function renderTierUI() {
    const isPro   = hasFeature(FEATURE.TWO_PAGE_MODE);
    const adminOn = isAdmin();

    // Admin indicator banner
    const adminBanner = document.getElementById('admin-mode-banner');
    if (adminBanner) {
        adminBanner.style.display = adminOn ? '' : 'none';
        const bannerBody = adminBanner.querySelector('.admin-banner-body');
        if (bannerBody) {
            const groupId = getActiveGroupId();
            if (!groupId) {
                bannerBody.textContent = 'All Pro features unlocked. Use Access Control to test different user groups.';
            } else if (groupId === 'custom') {
                bannerBody.textContent = 'Custom feature overrides active.';
            } else {
                bannerBody.textContent = `Simulating: ${GROUPS[groupId]?.label ?? groupId}.`;
            }
        }
    }

    // Paid controls, options and PRO pills follow the entitlements config
    // (data-feature in the markup; see ui/entitlementsUI.js).
    applyEntitlements();
    const sameHint = document.getElementById('same-hint');
    if (sameHint) sameHint.textContent = `The same questions for the whole class. ${SAME_COPIES.PER_UNIT} extra copies use 1 of your quota, and the answers print once.`;
    _refreshPresetList();   // which presets are locked follows the plan
    syncQuickWorked();

    // A free session cannot stay on 2 pages per difficulty.
    const qpsEl = document.getElementById('questionsPerSet');
    if (qpsEl && !isPro && qpsEl.value === '2') {
        qpsEl.value = '1';
        setPagesPerDifficulty(1);
    }

    // Plan pill, usage meter and the Plan and usage dialog (ui/planDashboard.js).
    // The account card lives in that dialog.
    renderAccountPanel(adminOn);
    refreshUsage();


    renderExportPreview();
}

/**
 * Toggle admin mode on/off. Persists across reloads.
 * Call from the browser console: setAdminMode(true) / setAdminMode(false)
 */
function setAdminMode(on) {
    if (on) enableAdminMode(); else disableAdminMode();
    renderTierUI();
    showToast(on ? 'Admin mode enabled — all features unlocked.' : 'Admin mode disabled — reverted to free tier.', on ? 'success' : 'info');
}

/**
 * Prompt for the admin key and, if correct, switch on Admin mode so every
 * option is unlocked for testing. Triggered by Ctrl/Cmd+Shift+A or the
 * "Enter admin key" affordance. Not a security boundary — tier logic is
 * client-side — just a convenience gate.
 */
function promptAdminKey() {
    if (isAdmin()) { openAccessPanelUI(); return; }
    const key = window.prompt('Enter admin key to unlock all options:');
    if (key == null) return;                       // cancelled
    if (key.trim() === ADMIN_KEY) {
        enableAdminMode();
        renderTierUI();
        showToast('Admin mode enabled — all features unlocked.', 'success');
    } else {
        showToast('Incorrect admin key.', 'error');
    }
}

/** Unlock admin mode silently from a ?admin=<key> URL parameter (testing). */
function _checkAdminKeyParam() {
    try {
        const k = new URLSearchParams(window.location.search).get('admin');
        if (k && k === ADMIN_KEY && !isAdmin()) { enableAdminMode(); }
    } catch (_e) { /* ignore */ }
}

/** Open the access-control panel (admin only). */
function openAccessPanelUI() {
    openAccessPanel(() => renderTierUI());
}

// ---- Copy usage: plan pill, sidebar meter, Plan and usage dialog ----------
// The worker's count (GET /api/copies) once the payment server is deployed;
// otherwise the tally this browser keeps (payments/usage.js). The meter also draws what the
// next export would use, from the Different worksheets and Copies of each fields.
let _usageStatus = null;

function _localUsage() {
    try { return readLocalUsage(localStorage.getItem(LOCAL_USAGE_KEY)); } catch { return null; }
}

/** What the two count fields ask for, within the plan's limits: the PDF makes the same numbers. */
function _exportCounts() {
    const different = requestedExportCopies(document.getElementById('bulkCount')?.value);
    return { different, each: requestedSameCopies(document.getElementById('sameCount')?.value, different) };
}

function _pendingUnits() {
    // With nothing to export (Stage 6, or no topic ticked) the next export uses nothing.
    if (document.getElementById('export-btn-main')?.disabled) return 0;
    const { different, each } = _exportCounts();
    return quotaUnits(different, each);
}

/** What usageView() needs to know, apart from the export in hand. */
const _usageNow = () => ({ tier: getCurrentTier(), status: _usageStatus, local: _localUsage() });

/** Redraw the pill, meter and dialog from the last known usage (no network). */
function drawUsage() {
    const now = _usageNow();
    renderPlanUI(now.tier, usageView({ ...now, pending: _pendingUnits() }));
}

/** Ask the worker for this week's and month's usage, then redraw. */
async function refreshUsage() {
    drawUsage();
    _usageStatus = await getCopyStatus();
    drawUsage();
}

/** Count an export in this browser's tally (used while the worker is not answering). */
function _recordExportLocally(copies, worked) {
    try {
        localStorage.setItem(LOCAL_USAGE_KEY, recordLocalExport(localStorage.getItem(LOCAL_USAGE_KEY), { copies, worked }));
    } catch { /* storage full or blocked: the meter just shows less */ }
}

/**
 * Account card: sign in by email link, Google or Microsoft, or the signed-in email
 * with Sign out. Hidden in admin mode. The sign-in buttons are disabled until a
 * worker is configured.
 */
function renderAccountPanel(adminOn) {
    const panel = document.getElementById('account-panel');
    if (!panel) return;
    panel.hidden = adminOn;
    if (adminOn) return;

    const email = signedInEmail();
    const ready = signInAvailable();
    const out = document.getElementById('account-out');
    const inn = document.getElementById('account-in');
    if (out) out.style.display = email ? 'none' : '';
    if (inn) inn.style.display = email ? '' : 'none';
    const who = document.getElementById('account-email');
    if (who) who.textContent = email ?? '';
    for (const id of ['signin-email-btn', 'signin-google-btn', 'signin-microsoft-btn']) {
        const btn = document.getElementById(id);
        if (btn) btn.disabled = !ready;
    }
    const note = document.getElementById('account-note');
    if (note) note.textContent = ready ? '' : 'Sign-in is not available yet.';
}

function setSigninStatus(message, ok) {
    const el = document.getElementById('signin-status');
    if (!el) return;
    el.textContent = message;
    el.dataset.state = ok ? 'ok' : 'error';
}

/** Emails a sign-in link to the address typed in the account card. */
async function handleSignInEmail() {
    const input = document.getElementById('signin-email');
    const btn   = document.getElementById('signin-email-btn');
    if (btn) btn.disabled = true;
    try {
        const r = await requestEmailLink(input?.value ?? '');
        setSigninStatus(r.message, r.ok);
    } finally {
        if (btn) btn.disabled = !signInAvailable();
    }
}

/** Sends the browser to Google or Microsoft to sign in. */
async function handleProviderSignIn(provider) {
    const r = await providerSignInUrl(provider);
    if (!r.ok) { setSigninStatus(r.message, false); return; }
    window.location.assign(r.url);
}

/** Signs this browser out and returns it to the free plan. */
async function handleSignOut() {
    await signOut();
    renderTierUI();
    showToast('Signed out. This browser is now on the free plan.', 'success');
}

/**
 * Deletes the signed-in account once the person has typed DELETE. The worker cancels
 * any Pro subscription first. If that fails, nothing is deleted and this browser
 * stays signed in, so the person can try again.
 */
async function handleDeleteAccount() {
    const input = document.getElementById('delete-confirm');
    const btn   = document.getElementById('delete-account-btn');
    if ((input?.value ?? '').trim() !== 'DELETE') {
        setSigninStatus('Type DELETE in capitals to confirm. Nothing has been deleted.', false);
        input?.focus();
        return;
    }
    if (btn) btn.disabled = true;
    try {
        const r = await deleteAccount();
        setSigninStatus(r.message, r.ok);
        if (r.ok) {
            if (input) input.value = '';
            renderTierUI();
            showToast('Your account is deleted. This browser is now on the free plan.', 'success');
        }
    } finally {
        if (btn) btn.disabled = false;
    }
}

/**
 * Start Stripe Checkout for a Pro plan. Shows "coming soon" when that plan
 * has no Price ID or worker yet.
 * @param {HTMLButtonElement} btn
 * @param {'monthly'|'yearly'} [interval='monthly']
 */
async function _handleUpgradeClick(btn, interval = 'monthly') {
    if (!isPlanConfigured(interval)) {
        showToast('Pro is not available yet. Check back soon.', 'info');
        return;
    }
    const label = btn.textContent;
    btn.disabled    = true;
    btn.textContent = 'Opening checkout…';
    try {
        await initiateCheckout(TIER.PRO, interval);
    } catch (_e) {
        showToast('Could not start checkout. Please try again.', 'error');
        btn.disabled    = false;
        btn.textContent = label;
    }
}

/** Open the Stripe billing portal for a Pro subscriber (cancel, card, plan). */
async function _handleManageBilling(btn) {
    const label = btn.textContent;
    btn.disabled    = true;
    btn.textContent = 'Opening billing…';
    try {
        await openCustomerPortal();
    } catch (_e) {
        showToast('Could not open billing. Please try again.', 'error');
        btn.disabled    = false;
        btn.textContent = label;
    }
}

function _setExportEnabled(enabled, reason) {
    const btn = document.getElementById('export-btn-main');
    if (!btn) return;
    const changed = btn.disabled === enabled;
    btn.disabled = !enabled;
    if (changed) drawUsage();   // the meter counts this export only while there is one
    btn.title = enabled ? 'Export PDF' : (reason || '');
    btn.style.cursor = enabled ? '' : 'not-allowed';
    btn.style.opacity = enabled ? '' : '0.55';
}

/**
 * Duplex padding in the web preview: when the export would insert a blank sheet
 * after each set (more than one copy, and the Blank Page for Duplex mode applies
 * to this set's page count), reveal a "Blank" tab showing a dashed placeholder
 * sheet; the faint "intentionally left blank" line follows the
 * "Leave Blank Pages Fully Empty" setting, exactly as in the PDF.
 */
function _syncBlankPreview(show, mode = 'off', setPages = 0) {
    const btn  = document.getElementById('page-btn-blank');
    const page = document.getElementById('page5');
    if (!btn || !page) return;
    btn.hidden = !show;
    if (!show) {
        if (state.activePage === 5) showPage(1);
        return;
    }
    const empty = document.getElementById('blankPageEmpty')?.checked ?? false;
    const footer = document.getElementById('blank-sheet-footer');
    if (footer) footer.hidden = empty;
    const reason = document.getElementById('blank-sheet-reason');
    if (reason) {
        reason.textContent = mode === 'odd'
            ? `Added because each set is ${setPages} page${setPages === 1 ? '' : 's'} (odd), so the next set starts on a fresh sheet.`
            : 'Added after each set so the next one starts on a fresh sheet.';
    }
}

/** Refresh just the blank-sheet preview (called when the "fully empty" toggle changes). */
function updateBlankPagePreview() {
    syncSettingsFromDOM();
    renderExportPreview();
}

/** Show the working-page options and its preview tab only while the page is ticked. */
function _syncBlankWorkUI(on) {
    const opts = document.getElementById('blank-work-options');
    if (opts) opts.hidden = !on;
    const btn = document.getElementById('page-btn-work');
    if (btn) btn.hidden = !on;
    if (!on && state.activePage === 6) showPage(1);
}

/** The fully-empty option only applies when a duplex blank page is on. */
function _syncPrintOptionsUI() {
    const off = (document.getElementById('blankPageMode')?.value || 'off') === 'off';
    const row = document.getElementById('row-blank-empty');
    if (row) row.hidden = off;
    const { different, each } = _exportCounts();
    const turn = document.getElementById('row-copies-turn');
    if (turn) turn.hidden = !(different > 1 && each > 1);
    drawClassSizes(document.getElementById('same-sizes'), _classSizes(), each, _setCopies);
}

/** The class sizes printed before, for a plan that can make copies. */
function _classSizes() {
    if (!hasFeature(FEATURE.SAME_COPIES)) return [];
    try { return readClassSizes(localStorage.getItem(CLASS_SIZES_KEY)); } catch { return []; }
}

function _setCopies(n) {
    const el = document.getElementById('sameCount');
    el.value = n;
    onCopiesChange(el);
}

/** A page was moved, ticked or unticked: the tabs, heads, numbering and key all follow. */
function onPageOrderChange() {
    saveState();
    renderExportPreview();
    renderActivePage();
}

/** One line of the export summary: an icon and name, and how much of it prints. */
const _epRow = (icon, tone, name, detail) =>
    `<div class="ep-row"><span class="ep-name"><i class="fas ${icon} ep-icon ep-icon--${tone}" aria-hidden="true"></i>${name}</span><span class="ep-detail">${detail}</span></div>`;
const _count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// The export as it stands, for the print overview: null while there is nothing to print.
let _printJob = null;

/** What the export holds: every page is counted from the PDF's own layout (core/exportPlan.js). */
function renderExportPreview() {
    _syncPrintOptionsUI();
    syncWorkedOrderState();
    // Page selection/order decides which preview page carries the hero head.
    syncSettingsFromDOM();
    _applyPageHeads(state.settings);
    _syncBlankWorkUI(!!state.settings.opts?.blank);
    // The meter shows what this export will use.
    drawUsage();
    const body = document.getElementById('export-preview-body');
    if (!body) return;

    const cfg = state.settings;
    const stop = (message, why) => {
        _syncBlankPreview(false);
        _renderPageFeet(null);
        _setExportPages('');
        _printJob = null;
        body.innerHTML = `<p class="ep-note">${message}</p>`;
        _setExportEnabled(false, why);
    };
    const { easy, medium, hard } = _lastRenderedCounts;
    if (easy + medium + hard === 0) {
        return stop('Tick a topic in the Editor, then press Regenerate.', 'Generate questions before exporting');
    }
    const printed = printedPagesOf(cfg);
    if (printed.length === 0) {
        return stop('Nothing is ticked. Tick at least one page under Pages.', 'Tick at least one page to export');
    }
    const fit = previewPageFit(cfg, () => renderActivePage());
    if (fit.status === 'loading') return;   // redrawn when the PDF engine is ready

    const askedOf = id => Math.max(1, parseInt(document.getElementById(id)?.value, 10) || 1);
    const { different, each } = _exportCounts();
    const blankMode = cfg.blankPageMode || 'off';
    const keyFile = keyPlan(cfg, printed).file;
    const worked = workedPlan(cfg, printed);
    const plan = planExport({ runs: fit.layout.runs, copies: different, each, blankMode, worked, keyFile });

    // Each part that prints: how much of it, and where it goes: in every copy, once after the
    // copies, or somewhere else (after all the sets, or a separate PDF).
    const bands = { easy: ['fa-seedling', 'Easy', easy], medium: ['fa-bolt', 'Medium', medium], hard: ['fa-fire', 'Hard', hard] };
    const questions = printed.reduce((n, p) => n + (bands[p]?.[2] || 0), 0);
    const inSet = fit.layout.runs.map(r => r.part).filter(p => !(p === 'key' && keyFile) && !(p === 'worked' && !worked.each));
    const { answers } = splitForCopies(inSet, each);
    const parts = [];
    const add = (part, icon, name, how) => {
        const pages = plan.pagesOf(part);
        if (!pages) return;
        const place = !inSet.includes(part) ? 'apart' : answers.includes(part) ? 'once' : 'copy';
        const where = place !== 'apart' ? '' : part === 'key' ? 'separate PDF' : WORKED_PLACE_TEXT[cfg.workedPlacement || 'each'];
        parts.push({ part, icon, name, pages, place, detail: [how, _count(pages, 'page'), where].filter(Boolean).join(' · ') });
    };
    add('formula', 'fa-square-root-variable', 'Formula sheet');
    for (const part of printed) {
        if (bands[part]) add(part, bands[part][0], bands[part][1], _count(bands[part][2], 'question'));
        else if (part === 'blank') add(part, 'fa-note-sticky', 'Working page');
        else if (part === 'key') add(part, 'fa-key', 'Answer key');
        else if (part === 'worked') add(part, 'fa-pen-nib', 'Worked answers');
    }
    const rows = parts.map(p => _epRow(p.icon, bands[p.part] ? p.part : 'plain', p.name, p.place === 'once' ? `${p.detail} · once, after the copies` : p.detail));
    if (cfg.showFormulaSheet && !plan.pagesOf('formula')) rows.unshift(_epRow('fa-square-root-variable', 'plain', 'Formula sheet', 'none: these questions need no formulas'));
    if (plan.blanks) rows.push(_epRow('fa-book', 'plain', 'Blank pages', `${plan.blanks} in all`));

    const many = [different > 1 ? `${different} worksheets` : '', each > 1 ? `${each} copies${different > 1 ? ' of each' : ''}` : ''].filter(Boolean);
    const total = [_count(plan.total, 'page'), ...(many.length ? many : questions ? [_count(questions, 'question')] : [])].join(' · ');
    let html = rows.join('') + '<hr class="ep-divider">';
    if (many.length) {
        const inCopy = [_count(plan.perCopy, 'page'), ...(questions ? [_count(questions, 'question')] : [])].join(' · ');
        html += `<div class="ep-row"><span>${each > 1 ? 'Each copy' : 'Each worksheet'}</span><span>${inCopy}</span></div>`;
    }
    html += `<div class="ep-row ep-total"><span>PDF total</span><span>${total}</span></div>`;
    const warning = _countsWarning(askedOf('bulkCount'), askedOf('sameCount'), different, each);
    if (warning) html += `<p class="ep-note ep-note--warn"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i> ${warning}</p>`;
    html += '<p class="ep-note">Paper size and text size decide how many questions fit on a page.</p>';
    body.innerHTML = html;
    _printJob = { different, each, plan, parts, blankMode, warning, paper: cfg.paperSize || 'a4', inTurn: !!cfg.copiesInTurn, sizes: _classSizes() };
    updatePrintOverview(_printJob, _usageNow());

    _syncBlankPreview(plan.blanks > 0, blankMode, plan.perCopy);
    _renderPageFeet(plan, keyFile);
    _setExportPages(_count(plan.total, 'page'));
    _setExportEnabled(true);
}

/** Why the export makes fewer than the count fields ask for, or ''. */
function _countsWarning(askedDifferent, askedEach, different, each) {
    if (different < askedDifferent) {
        return askedDifferent > FREE_LIMITS.BULK_EXPORT_MAX && different === FREE_LIMITS.BULK_EXPORT_MAX
            ? `One export holds up to ${different} different worksheets.`
            : `Your plan exports ${different === 1 ? '1 worksheet' : `${different} worksheets`} at a time.`;
    }
    if (each < askedEach) {
        return hasFeature(FEATURE.SAME_COPIES)
            ? `One PDF holds up to ${SAME_COPIES.MAX_SHEETS} worksheets, so ${different > 1 ? `each of these ${different} prints` : 'this one prints'} ${each} ${each === 1 ? 'copy' : 'copies'}.`
            : 'Copies of the same worksheet are on the Pro plan.';
    }
    return '';
}

/** Does Export PDF open the overview first? The teacher's choice in this browser. */
function _overviewFirst() {
    try { return readOverviewFirst(localStorage.getItem(OVERVIEW_PREF_KEY)); } catch { return true; }
}

/** Open the print overview: what the PDF holds, and what it uses of the quota. */
async function showPrintOverview() {
    // Topics changed since the last Regenerate: the export prints what is ticked now, so show that.
    if (_pendingTopicChange) generateAll();
    syncSettingsFromDOM();
    await ensurePreviewPageFit(state.settings);   // a new font may still be loading
    renderExportPreview();
    if (!_printJob) return;
    openPrintOverview(_printJob, _usageNow(), {
        first: _overviewFirst(),
        drawPart: part => overviewPages(part, {
            sets: state.generatedSets, layout: previewPageFit(state.settings).layout, settings: _sheetSettings(),
        }),
        onTurn: (on) => {
            document.getElementById('copiesInTurn').checked = on;
            saveState();
            renderExportPreview();
        },
        onExport: () => window._puzzleApp.exportPDF(),
        onCounts: ({ different, each }) => {
            document.getElementById('bulkCount').value = different;
            document.getElementById('sameCount').value = each;
            renderExportPreview();
        },
        onDuplex: () => {
            document.getElementById('blankPageMode').value = 'odd';
            saveState();
            renderExportPreview();
        },
        onAsk: (first) => {
            try { localStorage.setItem(OVERVIEW_PREF_KEY, JSON.stringify({ first })); } catch { /* choice not kept */ }
        },
    });
}

/** Export PDF: the overview first, unless the teacher turned that off and one worksheet prints. */
async function startExport() {
    const { different, each } = _exportCounts();
    if (_overviewFirst() || different * each > 1) return showPrintOverview();
    return window._puzzleApp.exportPDF();
}

/** The line above Export PDF opens with the size of the PDF. */
function _setExportPages(text) {
    const el = document.getElementById('export-pages-text');
    if (el) el.textContent = text ? `${text}.` : '';
}

/**
 * The footer of each preview page, as the PDF prints it: the title, "Page 2 of 6" and the
 * worksheet ID with today's date. A page that is not ticked says that it is not in the PDF.
 */
function _renderPageFeet(plan, keyFile = false) {
    const s = state.settings;
    const id = s.showExportId === false || s.previewSeed == null ? '' : exportIdText(makeExportId(s.previewSeed));
    for (const [part, pageId] of Object.entries(_PAGE_IDS)) {
        const page = document.getElementById(pageId);
        if (!page) continue;
        const number = plan ? pageNumberText(plan, part, keyFile) || 'Not in this PDF' : '';
        for (const [cls, text] of [['title', s.title || DEFAULT_TITLE], ['page', number], ['id', id]]) {
            let el = page.querySelector(`.sheet-foot--${cls}`);
            if (!el) {
                el = document.createElement('div');
                el.className = `sheet-foot sheet-foot--${cls}`;
                page.appendChild(el);
            }
            el.textContent = text;
        }
    }
}

function _titleToFilename(t) {
    return (t || 'MathsQuiz').replace(/[^a-z0-9-_\s]/gi, '').trim().replace(/\s+/g, '_').replace(/_+/g, '_').slice(0, 40) || 'MathsQuiz';
}

function updateUI() {
    const fsEl = document.getElementById('fontSelect');
    if (fsEl) document.documentElement.style.setProperty('--user-font', fsEl.value);
    const t = document.getElementById('titleInput')?.value || DEFAULT_TITLE;
    const sub = document.getElementById('subInput')?.value || state.stage;
    document.querySelectorAll('.disp-title').forEach(el => el.innerText = t);
    document.querySelectorAll('.disp-sub').forEach(el => el.innerText = sub);
    const filenameEl = document.getElementById('exportFilename');
    // The file name follows the title until the teacher types one.
    if (filenameEl && !filenameEl.dataset.edited) filenameEl.value = _titleToFilename(t);
    _updateWatermarkUI();
    _updateLogoUI();
    // Marking guidelines follow Stage 6 marks.
    const guideRow = document.getElementById('row-guidelines');
    if (guideRow) guideRow.hidden = state.stage !== 'Stage 6';
    _syncAutoTitleHints();
    _syncFormulaStageRows();
}

/** A typed file name stays. Clearing the box hands it back to the title. */
function onFilenameInput(el) {
    if (el.value.trim()) el.dataset.edited = 'true';
    else delete el.dataset.edited;
}

/** Leaving the file name empty puts the title's name back: a PDF needs a name. */
function onFilenameBlur(el) {
    if (!el.value.trim()) updateUI();
}

/** Different worksheets and Copies of each hold a whole number from 1 to the most one export makes. */
function onCopiesChange(el) {
    const most = el.id === 'sameCount' ? sameCopiesLimit(_exportCounts().different) : FREE_LIMITS.BULK_EXPORT_MAX;
    el.value = Math.min(most, Math.max(1, parseInt(el.value, 10) || 1));
    saveState();
    renderExportPreview();
}

let _titleTimer = null;
/** Typing a title: the page shows it at once, and the page fit follows when the typing stops. */
function onTitleInput() {
    updateUI();
    saveState();
    clearTimeout(_titleTimer);
    _titleTimer = setTimeout(renderActivePage, 300);
}

/** Title and subtitle: say whether the field follows the Editor, and offer a reset when it does not. */
function _syncAutoTitleHints() {
    const s = state.settings;
    [
        ['titleInput', 'titleAutoText', 'titleAutoReset', s.titleAutoValue, LEGACY_TITLE],
        ['subInput',   'subAutoText',   'subAutoReset',   s.subAutoValue,   LEGACY_SUBTITLE],
    ].forEach(([inputId, textId, btnId, lastAuto, legacy]) => {
        const el = document.getElementById(inputId);
        if (!el) return;
        const auto = isAutomatic(el.value, lastAuto, legacy);
        const txt = document.getElementById(textId);
        if (txt) txt.textContent = auto
            ? 'Follows the topics you tick.'
            : 'Your own words.';
        const btn = document.getElementById(btnId);
        if (btn) btn.hidden = auto;
    });
}

/**
 * Hand a title or subtitle back to the automatic text. A blank field counts as
 * automatic, so refreshAutoTitles() writes the current Editor text into it.
 */
function resetAutoTitle(which) {
    const el = document.getElementById(which === 'sub' ? 'subInput' : 'titleInput');
    if (!el) return;
    el.value = '';
    if (which === 'sub') state.settings.subAutoValue = ''; else state.settings.titleAutoValue = '';
    refreshAutoTitles();
    saveState();
    _syncAutoTitleHints();
    renderActivePage();
}

/** Formula hint rows: some skills start in Stage 5, and Stages 1 to 3 and Stage 6 have no hints at all. */
function _syncFormulaStageRows() {
    const stage5 = stageRank(state.stage) >= stageRank('Stage 5');
    document.querySelectorAll('.formula-row-stage5').forEach(el => { el.hidden = !stage5; });
    const none = !['Stage 4', 'Stage 5'].includes(state.stage);
    const table = document.getElementById('formula-table');
    if (table) table.hidden = none;
    const hint = document.getElementById('formula-none-hint');
    if (hint) { hint.hidden = !none; hint.textContent = `${state.stage} questions have no formula hints.`; }
}

/** The set's stage and topics at the head and foot of each preview page, as the PDF prints them. */
function _renderSourceLabels(contents) {
    const head = sourceLabel(contents), foot = sourceLabel(contents, SOURCE_FOOT_CHARS);
    document.querySelectorAll('.page:not(.page-blank)').forEach(page => {
        for (const [cls, text] of [['sheet-source--head', head], ['sheet-source--foot', foot]]) {
            let el = page.querySelector(`.${cls}`);
            if (!el) {
                el = document.createElement('div');
                el.className = `sheet-source ${cls}`;
                page.appendChild(el);
            }
            el.textContent = text;
        }
    });
}

/**
 * Keep the title and subtitle in step with the generator menus while they are
 * still automatic (see core/autoTitle.js). Returns true if anything changed.
 */
function refreshAutoTitles() {
    const titleEl = document.getElementById('titleInput');
    const subEl = document.getElementById('subInput');
    if (!titleEl || !subEl) return false;
    const s = state.settings;
    const contents = sheetContents(state);
    const topics = getActiveTopics();
    _renderSourceLabels(contents);
    let changed = false;
    if (isAutomatic(titleEl.value, s.titleAutoValue, LEGACY_TITLE)) {
        const next = autoTitle(topics);
        if (titleEl.value !== next || s.titleAutoValue !== next) changed = true;
        titleEl.value = next;
        s.titleAutoValue = next;
    }
    if (isAutomatic(subEl.value, s.subAutoValue, LEGACY_SUBTITLE)) {
        const next = autoSubtitle(contents);
        if (subEl.value !== next || s.subAutoValue !== next) changed = true;
        subEl.value = next;
        s.subAutoValue = next;
    }
    if (changed) updateUI();
    return changed;
}

function updateGlobalFontScale() {
    const el = document.getElementById('globalFontScale');
    if (el) {
        const v = parseFloat(el.value);
        if (isNaN(v)) return;
        const valDisp = document.getElementById('globalFontScaleVal');
        if (valDisp) valDisp.innerText = v.toFixed(2) + 'x';
        document.documentElement.style.setProperty('--global-font-scale', v);
        saveState();
        renderActivePage();
    }
}

/** Put the global and per-page text sizes back to 1.00x. */
function resetFontScales() {
    ['globalFontScale', 'scaleEasyFont', 'scaleMediumFont', 'scaleHardFont', 'scaleKeyFont'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = 1;
    });
    updateGlobalFontScale();
    updatePageScales();
}

function updateTitleScale() {
    const el = document.getElementById('titleScale');
    if (!el) return;
    const v = parseFloat(el.value);
    if (isNaN(v)) return;
    const disp = document.getElementById('titleScaleVal');
    if (disp) disp.innerText = v.toFixed(2) + 'x';
    document.documentElement.style.setProperty('--title-scale', v);
    saveState();
    renderActivePage();   // a bigger title leaves less room for questions
}

function updatePaperSize() {
    const v = document.getElementById('paperSize')?.value || 'a4';
    const isLetter = v === 'letter';
    document.documentElement.style.setProperty('--page-width',  isLetter ? '215.9mm' : '210mm');
    document.documentElement.style.setProperty('--page-height', isLetter ? '279.4mm' : '297mm');
    saveState();
    renderActivePage();
}

function updatePageScales() {
    [['Easy', 'easy'], ['Medium', 'medium'], ['Hard', 'hard'], ['Key', 'key']].forEach(([suffix, cssKey]) => {
        const el = document.getElementById('scale' + suffix + 'Font');
        if (el) {
            const v = parseFloat(el.value);
            if (isNaN(v)) return;
            const dispEl = document.getElementById('scale' + suffix + 'FontVal');
            if (dispEl) dispEl.innerText = v.toFixed(2) + 'x';
            document.documentElement.style.setProperty('--scale-' + cssKey, v.toFixed(2));
        }
    });
    saveState();
    renderActivePage();
}

function showPage(n) {
    setActivePage(n);
    document.querySelectorAll('.page').forEach(p => p.classList.remove('visible'));
    const pEl = document.getElementById('page' + n);
    if (pEl) pEl.classList.add('visible');
    document.querySelectorAll('.page-btn').forEach((b) => {
        const active = Number(b.dataset.page) === n;
        b.classList.toggle('active', active);
        if (active) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
        b.setAttribute('aria-selected', active ? 'true' : 'false');
        b.tabIndex = active ? 0 : -1;   // roving tabindex for the tablist
        if (active && b.scrollIntoView) b.scrollIntoView({ inline: 'nearest', block: 'nearest' });   // narrow screens: the tab strip scrolls
    });
    renderActivePage();
    document.querySelector('.viewport')?.scrollTo({ top: 0, behavior: 'smooth' });
}

function focusPage(n) {
    if (state.activePage !== n) showPage(n);
}

// =============================================================
// Topic toggles
// =============================================================
/**
 * The sub-op keys a topic's sub-op selection currently holds: the saved list
 * if the user has changed it, otherwise the stage's default (Core and Path
 * ops; Stage 4 review ops only when a topic has nothing else to make).
 */
function _effectiveSubOpKeys(topicName) {
    return state.selectedSubOps[topicName] ?? defaultSubOpKeys(topicName, state.stage, state.includePath);
}

/**
 * Switch a topic's sub-ops on (its defaults) or off (none), updating the
 * checkboxes. Storing nothing means "the default", so turning a topic on
 * clears any saved list.
 */
function _setTopicSubOps(topicName, on) {
    const ops = SUB_OPS[topicName];
    if (!ops) return;
    const topicId = topicSlug(topicName);
    const keys = on ? defaultSubOpKeys(topicName, state.stage, state.includePath) : [];
    ops.forEach(op => {
        const el = document.getElementById('subop-' + topicId + '-' + op.key);
        if (el) el.checked = keys.includes(op.key);
    });
    if (on) delete state.selectedSubOps[topicName];
    else state.selectedSubOps[topicName] = [];
}

function toggleTopic(topicName) {
    const newVal = !state.selectedTopics[topicName];
    state.selectedTopics[topicName] = newVal;
    // When toggling the parent checkbox, set the sub-ops to their defaults (or none)
    if (SUB_OPS[topicName]) {
        _setTopicSubOps(topicName, newVal);
        // Reset indeterminate state
        const parentEl = document.getElementById('topic-' + topicSlug(topicName));
        if (parentEl) parentEl.indeterminate = false;
    }
    _updateSubOpBadge(topicName);
    saveState();
    if (refreshAutoTitles()) saveState();
    _pendingTopicChange = true;
    updateTopicCount();
    renderOutcomes();
    pushHistory();
}

function setTopicsAll(enabled) {
    // While a filter is typed, All and None act on the topics it shows.
    const hiddenByFilter = t => !!document.getElementById('topic-' + topicSlug(t))?.closest('.topic-group')?.hidden;
    // All leaves a Year 12 course's Year 11 review alone, unless a filter is showing it.
    const filtering = !!document.querySelector('#topic-toggles .topic-group[hidden]');
    const earlier = new Set(enabled && !filtering ? getReviewTopics(state.stage, openCourse(state.course)) : []);
    _stageTopics().filter(t => !hiddenByFilter(t) && !earlier.has(t)).forEach(t => {
        state.selectedTopics[t] = enabled;
        const id = 'topic-' + topicSlug(t);
        const el = document.getElementById(id);
        if (el) { el.checked = enabled; el.indeterminate = false; }
        if (SUB_OPS[t]) _setTopicSubOps(t, enabled);
    });
    _updateAllSubOpBadges();
    if (refreshAutoTitles()) saveState();
    _pendingTopicChange = true;
    updateTopicCount();
    renderOutcomes();
    saveState();
    pushHistory();
}

function updateTopicCount() {
    const stageTopics = _stageTopics();
    const rawSelected = stageTopics.filter(t => state.selectedTopics[t]).length;
    const active = getActiveTopics().length;
    const el = document.getElementById('topic-count');
    if (el) {
        const filtered = rawSelected - active;
        if (filtered > 0 && active === 0) {
            el.innerHTML = `<span style="color:var(--warning-text);" title="${rawSelected} topic${rawSelected !== 1 ? 's' : ''} selected, all excluded by outcome filter">none active (all filtered)</span>`;
        } else if (filtered > 0) {
            el.innerHTML = `${active} active <span style="color:var(--warning-text);" title="${rawSelected} selected · ${filtered} excluded by outcome filter">(${filtered} filtered)</span>`;
        } else if (rawSelected === 0) {
            el.innerHTML = `<span style="color:var(--warning-text);">none selected</span>`;
        } else {
            el.textContent = `${rawSelected} of ${stageTopics.length} selected`;
        }
    }
    _updateStrandCounts();
    _updateGenerateButtonState(active);
}

function _updateGenerateButtonState(active) {
    const btn = document.getElementById('btn-generate');
    if (!btn) return;
    btn.classList.toggle('no-topics', active === 0);
    btn.classList.toggle('pending', active > 0 && _pendingTopicChange);
}

/**
 * Re-render the NESA outcomes panel to reflect the currently active topics.
 * Each row includes a filter checkbox so the user can target specific outcomes.
 * Reads `state.selectedTopics` / `state.selectedOutcomes` directly.
 */
function renderOutcomes() {
    // Clear all existing outcome containers
    ALL_SUBTOPICS.forEach(t => {
        const topicId = topicSlug(t);
        const container = document.getElementById('outcomes-for-' + topicId);
        if (container) container.innerHTML = '';
    });
    // No code system on in the sidebar: no outcome list, so no filter either.
    if (!anyCodeVisible(state.settings, 'sidebar')) {
        const notice = document.getElementById('global-outcome-notice');
        if (notice) notice.innerHTML = '';
        return;
    }

    const activeTopics = Object.keys(state.selectedTopics).filter(t => state.selectedTopics[t]);

    // Global filter notice above the topic list, where it is seen without scrolling
    let noticeContainer = document.getElementById('global-outcome-notice');
    if (!noticeContainer) {
        noticeContainer = document.createElement('div');
        noticeContainer.id = 'global-outcome-notice';
        const toggles = document.getElementById('topic-toggles');
        if (toggles) toggles.parentNode.insertBefore(noticeContainer, toggles);
    }
    
    const activeFilterCodes = Object.keys(state.selectedOutcomes).filter(c => state.selectedOutcomes[c]);
    if (activeFilterCodes.length > 0) {
        const pillsHtml = activeFilterCodes.map(c =>
            `<span class="outcome-chip">${esc(c)}</span>`
        ).join(' ');
        noticeContainer.innerHTML = `<div class="outcome-filter-notice">
            <i class="fas fa-filter" aria-hidden="true"></i>
            <span>Only questions for</span>${pillsHtml}
            <button type="button" class="outcome-filter-clear" onclick="clearOutcomeFilter()">Clear filter</button>
        </div>`;
    } else {
        noticeContainer.innerHTML = '';
    }

    if (activeTopics.length === 0) return;

    // Render per-topic outcomes
    activeTopics.forEach(t => {
        const topicId = topicSlug(t);
        const container = document.getElementById('outcomes-for-' + topicId);
        if (!container) return;
        
        const outcomes = getOutcomesForTopics([t], state.stage, state.includePath);
        if (outcomes.length === 0) return;

        const stageYears = STAGE_OUTCOMES[state.stage]?.years ?? '';
        let html = `<div class="outcomes-heading"><i class="fas fa-graduation-cap" aria-hidden="true"></i>${esc(state.stage)} outcomes${stageYears ? ` (${esc(stageYears)})` : ''}</div>`;
        
        html += outcomes.map(o => {
            const isSelected = !!state.selectedOutcomes[o.code];
            const cls = o.appliesAll ? 'outcome-row outcome-wm' : 'outcome-row';
            // Outcome data is static (core/outcomes.js) but escape anyway so
            // this renderer stays safe if outcomes ever become configurable.
            const code = esc(o.code);
            const chkHtml = o.appliesAll ? '<span class="outcome-filter-spacer"></span>' : `<input
                type="checkbox"
                class="outcome-filter-chk"
                data-outcome-key="filter-${code}"
                aria-label="Filter generation to outcome ${code}"
                title="Filter generation to this outcome"
                ${isSelected ? 'checked' : ''}
                onchange="toggleOutcomeFilter('${code}', this.checked)">`;
            const focusBtn = o.appliesAll ? '' : `<button type="button"
                class="outcome-focus-btn"
                data-outcome-key="focus-${code}"
                title="Tick only the topics that teach ${code}"
                aria-label="Tick only the topics that teach ${code}"
                onclick="focusOutcome('${code}')">Only this</button>`;
            // Each code system on in the sidebar: NESA as the pill, the others as a line under the statement.
            const sidebarChips = codeChipsFor(o.code, state.settings, 'sidebar', { nesaTitle: `${o.contentLabel}: ${o.statement}` });
            const nesaChip = sidebarChips.find(c => c.systemId === 'nesa');
            return `<div class="${cls}">
                ${chkHtml}
                ${nesaChip ? `<span class="outcome-code-pill">${esc(nesaChip.text)}</span>` : ''}
                <div class="outcome-text">
                    <div class="outcome-content-label">${esc(o.contentLabel)}</div>
                    <div class="outcome-statement">${esc(o.statement)}</div>
                    ${sidebarChips.filter(c => c.systemId !== 'nesa').map(c =>
                        `<div class="outcome-ac${c.chipClass ? ` outcome-ac${c.chipClass}` : ''}" title="${esc(c.title)}">${esc(c.prefix)}: ${esc(c.text)}</div>`
                    ).join('')}
                </div>
                ${focusBtn}
            </div>`;
        }).join('');
        
        container.innerHTML = html;
    });
}

/** Redraw the outcome lists, keeping the keyboard on the control that was just used. */
function _redrawOutcomesKeepingFocus() {
    const used = document.activeElement;
    const box = used?.closest?.('.topic-outcomes-wrapper');
    const key = used?.dataset?.outcomeKey;
    renderOutcomes();
    if (box && key) box.querySelector(`[data-outcome-key="${key}"]`)?.focus();
}

function toggleOutcomeFilter(code, checked) {
    state.selectedOutcomes[code] = checked;
    _redrawOutcomesKeepingFocus();
    updateTopicCount();
    if (refreshAutoTitles()) saveState();
    debouncedGenerate();
    saveState();
    pushHistory();
}

/**
 * "Focus" a single outcome code: enable only the topics that map to it,
 * disable all others, and clear any existing outcome filter.
 */
function focusOutcome(code) {
    const matchingTopics = getTopicsForOutcomeCodes([code], state.stage);
    if (matchingTopics.length === 0) {
        showToast(`No topics found for ${code} at ${state.stage}`, 'warning');
        return;
    }
    // Tick the matching topics and untick the rest. The question types go with their topic,
    // because a topic's tick follows them. One already ticked keeps its question types.
    _stageTopics().forEach(t => {
        const on = matchingTopics.includes(t);
        if (!on || !state.selectedTopics[t]) _setTopicSubOps(t, on);
        state.selectedTopics[t] = on;
        const el = document.getElementById('topic-' + topicSlug(t));
        if (el) el.checked = on;
    });
    // Clear outcome filter so the focus is purely topic-driven
    Object.keys(state.selectedOutcomes).forEach(k => { state.selectedOutcomes[k] = false; });
    _updateAllParentCheckboxes();
    _updateAllSubOpBadges();
    updateTopicCount();
    _redrawOutcomesKeepingFocus();
    showToast(`Ticked only the topics for ${code}: ${matchingTopics.map(_topicLabel).join(', ')}.`, 'success');
    if (refreshAutoTitles()) saveState();
    debouncedGenerate();
    saveState();
    pushHistory();
}

function clearOutcomeFilter() {
    Object.keys(state.selectedOutcomes).forEach(k => { state.selectedOutcomes[k] = false; });
    renderOutcomes();
    updateTopicCount();
    if (refreshAutoTitles()) saveState();
    debouncedGenerate();
    saveState();
    pushHistory();
}

function toggleSubOp(topic) {
    const wasOn = !!state.selectedTopics[topic];
    syncSettingsFromDOM();
    _updateParentCheckbox(topic);
    if (!!state.selectedTopics[topic] !== wasOn) renderOutcomes();   // the outcomes show under ticked topics
    _updateSubOpBadge(topic);
    if (refreshAutoTitles()) saveState();
    _pendingTopicChange = true;
    updateTopicCount();
    saveState();
    pushHistory();
}

/** Open one topic's panel and close the rest, or close them all (null). */
function _openTopicPanel(id) {
    document.querySelectorAll('.topic-subtypes').forEach(p => {
        const open = p.id === id;
        p.style.display = open ? 'block' : 'none';
        const btn = p.previousElementSibling?.querySelector('.topic-expand-btn');
        btn?.classList.toggle('open', open);
        btn?.setAttribute('aria-expanded', String(open));
    });
}
/** The id of the open panel, or null. */
function _openTopicPanelId() {
    return [...document.querySelectorAll('.topic-subtypes')].find(p => p.style.display !== 'none')?.id ?? null;
}
function _toggleTopicPanel(id) { _openTopicPanel(_openTopicPanelId() === id ? null : id); }
function toggleTopicExpand(topicName) { _toggleTopicPanel('subs-' + topicSlug(topicName)); }

function _updateParentCheckbox(topicName) {
    if (!SUB_OPS[topicName]) return;
    const { core, path, review } = subOpTiers(topicName, state.stage, state.includePath);
    const visible = [...core, ...path, ...review];
    const id = 'topic-' + topicSlug(topicName);
    const parentEl = document.getElementById(id);
    if (!parentEl) return;
    const isChecked = op => {
        const el = document.getElementById('subop-' + topicSlug(topicName) + '-' + op.key);
        return !!(el && el.checked);
    };
    const checked = visible.filter(isChecked).length;
    // Partial (dash) means the same as the x/y pill: some but not all of the
    // topic's question types are on.
    parentEl.checked = checked > 0;
    parentEl.indeterminate = checked > 0 && checked < visible.length;
    state.selectedTopics[topicName] = checked > 0;
}

function _updateAllParentCheckboxes() {
    ALL_SUBTOPICS.forEach(t => _updateParentCheckbox(t));
}

function _updateSubOpBadge(topicName) {
    if (!SUB_OPS[topicName]) return;
    const topicId = topicSlug(topicName);
    const badgeEl = document.getElementById('sub-badge-' + topicId);
    if (!badgeEl) return;
    const { core, path, review } = subOpTiers(topicName, state.stage, state.includePath);
    const visible = [...core, ...path, ...review];
    if (visible.length === 0) { badgeEl.hidden = true; return; }
    // Always show x/y so the count of active question types is visible in every
    // state. data-state picks the colour: none (muted), partial (amber), full (teal).
    const effective = _effectiveSubOpKeys(topicName);
    const enabled = visible.filter(op => effective.includes(op.key)).length;
    badgeEl.textContent = `${enabled}/${visible.length}`;
    badgeEl.dataset.state = enabled === 0 ? 'none' : enabled === visible.length ? 'full' : 'partial';
    badgeEl.title = `${enabled} of ${visible.length} question types enabled`;
    badgeEl.hidden = false;
}

function _updateAllSubOpBadges() {
    ALL_SUBTOPICS.forEach(t => _updateSubOpBadge(t));
}

function _updateTopicWarnings(sets) {
    const allQuestions = [...(sets.easy || []), ...(sets.medium || []), ...(sets.hard || [])];
    const topicCounts = {};
    allQuestions.forEach(q => {
        const st = q.notes;
        if (st) topicCounts[st] = (topicCounts[st] || 0) + 1;
    });
    // A topic the outcome filter leaves out has nothing wrong with it, so it gets no warning.
    const active = new Set(getActiveTopics());
    const stageTopics = _stageTopics();
    stageTopics.forEach(t => {
        const topicId = topicSlug(t);
        const subsEl = document.getElementById('subs-' + topicId);
        const groupEl = subsEl?.closest('.topic-group');
        if (!groupEl) return;
        const isSelected = active.has(t);
        const count = topicCounts[t] || 0;
        groupEl.classList.toggle('topic-warn', isSelected && count === 0);
        // Update per-topic question count badge
        const countEl = document.getElementById('topic-qcount-' + topicId);
        if (countEl) {
            if (isSelected && count > 0) {
                countEl.textContent = `${count} ${count === 1 ? 'Q' : 'Qs'}`;
                countEl.title = `${count} question${count !== 1 ? 's' : ''} generated for this topic`;
                countEl.hidden = false;
            } else {
                countEl.hidden = true;
            }
        }
    });
}

function _buildSubOpsPanels() {
    const stageTopics = _stageTopics();
    stageTopics.forEach(t => {
        const { core, path, review } = subOpTiers(t, state.stage, state.includePath);
        const topicId = topicSlug(t);
        const container = document.getElementById('subs-' + topicId);
        if (!container) return;

        let html = '';
        const acCodes = _acPickerOn() ? _topicAcCodes(t) : [];
        // Drop ticked codes the topic no longer teaches (stage change, AC switched off), so no row is left hidden.
        const ticked = _acFilter.get(t);
        if (ticked) {
            for (const c of [...ticked]) if (!acCodes.includes(c)) ticked.delete(c);
            if (!ticked.size) _acFilter.delete(t);
        }
        if (acCodes.length) html += _acPickerHtml(t, acCodes);
        if (core.length + path.length + review.length > 0) {
            const effective = _effectiveSubOpKeys(t);
            // Every question type shares the same difficulty bands, so one line above the rows says them.
            const grade = difficultyLine(guideOf(state));
            const renderRow = op => {
                const checked = effective.includes(op.key);
                const pathBadge = op.pathway === 'path'
                    ? ' <span class="path-badge" title="Path content: NESA 2022 Stage 5 Path focus area ' + op.outcome + '">Path</span>'
                    : '';
                return `<label class="sub-op-row" data-ac="${acCodesOfOp(op, { topic: t, stage: state.stage }).join(' ')}">
                    <input type="checkbox" id="subop-${topicId}-${op.key}" ${checked ? 'checked' : ''}
                           onchange="toggleSubOp('${escJsAttr(t)}', '${escJsAttr(op.key)}')">
                    <span class="sub-op-name"><span>${op.label}</span>${pathBadge}</span>
                </label>`;
            };

            // Core, then Path (when the Path switch is on), then Stage 4 review
            // ops (Stage 5 only, unticked by default). Optional `group` metadata
            // (generators/subOps.js) adds sub-headings within each tier.
            const renderList = list => groupSubOps(list).map(run =>
                (run.group ? `<div class="subop-group-heading">${esc(run.group)}</div>` : '') +
                run.ops.map(renderRow).join('')
            ).join('');
            html += `<p class="grade-band" title="${esc(grade.title)}">${esc(grade.text)}</p>`;
            html += renderList(core);
            if (path.length > 0) {
                html += `<div class="subop-path-divider"><i class="fas fa-road" aria-hidden="true"></i>Path</div>`;
                html += renderList(path);
            }
            if (review.length > 0) {
                html += `<div class="subop-review-divider"><i class="fas fa-rotate-left" aria-hidden="true"></i>${esc(_reviewGroupName())}</div>`;
                html += renderList(review);
            }
        }

        // The focus area's sub-topics with no question type yet, greyed out (core/focusAreas.js).
        const soon = unbuiltSubtopics(focusAreaForTopic(state.stage, t));
        if (soon.length) {
            html += `<div class="subop-review-divider subop-soon-divider"><i class="fas fa-ban" aria-hidden="true"></i>No questions</div>`
                + soon.map(st => `<div class="sub-op-row sub-op-row--planned" aria-disabled="true">
                    <input type="checkbox" disabled tabindex="-1" aria-hidden="true">
                    <span class="sub-op-name"><span>${esc(st.label)}</span></span>
                </div>`).join('');
        }

        html += `<div id="outcomes-for-${topicId}" class="topic-outcomes-wrapper"></div>`;
        container.innerHTML = html;
        container.closest('.topic-group').dataset.search = _topicSearchText(t);   // the Path switch changes the types on show
        _applyAcFilter(t);
    });
    _updateAllSubOpBadges();
}

/** The AC codes a topic's question types teach, for the current stage and Path setting. */
function _topicAcCodes(t) {
    const { core, path, review } = subOpTiers(t, state.stage, state.includePath);
    return acCodesForOps([...core, ...path, ...review], { topic: t, stage: state.stage });
}

/** The AC picker under a topic: a disclosure listing the topic's AC codes with their descriptors. */
function _acPickerHtml(t, codes) {
    const selected = _acFilter.get(t) ?? new Set();
    const rows = codes.map(c =>
        `<label class="ac-filter-row"><input type="checkbox" value="${esc(c)}"${selected.has(c) ? ' checked' : ''} ` +
        `onchange="toggleAcFilter('${escJsAttr(t)}', '${escJsAttr(c)}', this.checked)">` +
        `<span class="ac-filter-code">${esc(c)}</span><span class="ac-filter-text">${esc(acDescriptor(c))}</span></label>`
    ).join('');
    const count = selected.size ? ` · ${selected.size} selected` : '';
    return `<details class="ac-filter"${selected.size ? ' open' : ''}>` +
        `<summary>Filter by AC code${count}</summary><div class="ac-filter-list">${rows}</div></details>`;
}

/**
 * Hide the question types under a topic that do not teach a ticked AC code, and
 * any group heading or divider left with nothing under it. Nothing is hidden
 * when no code is ticked.
 */
function _applyAcFilter(t) {
    const panel = document.getElementById('subs-' + topicSlug(t));
    if (!panel) return;
    const selected = _acFilter.get(t) ?? new Set();
    // A group heading covers the rows down to the next heading; a divider (Path, review) covers
    // everything down to the next divider, the headings under it included.
    const DIVIDER = '.subop-path-divider, .subop-review-divider';
    const SECTION = `.subop-group-heading, ${DIVIDER}`;
    panel.querySelectorAll('.sub-op-row').forEach(row => {
        const codes = (row.dataset.ac || '').split(' ').filter(Boolean);
        row.hidden = selected.size > 0 && !codes.some(c => selected.has(c));
    });
    panel.querySelectorAll(SECTION).forEach(heading => {
        let visible = false;
        const end = heading.matches(DIVIDER) ? DIVIDER : SECTION;
        for (let next = heading.nextElementSibling; next && !next.matches(end); next = next.nextElementSibling) {
            if (next.matches('.sub-op-row') && !next.hidden) visible = true;
        }
        heading.hidden = !visible;
    });
}

/** Tick or untick one AC code in a topic's picker, and filter that topic's question types. */
function toggleAcFilter(topicName, code, checked) {
    let selected = _acFilter.get(topicName);
    if (!selected) { selected = new Set(); _acFilter.set(topicName, selected); }
    if (checked) selected.add(code); else selected.delete(code);
    if (!selected.size) _acFilter.delete(topicName);
    _applyAcFilter(topicName);
    const summary = document.querySelector(`#subs-${topicSlug(topicName)} details.ac-filter > summary`);
    if (summary) summary.textContent = `Filter by AC code${selected.size ? ` · ${selected.size} selected` : ''}`;
}

// Stable DOM-id fragment for a NESA strand name (e.g. "Number and Algebra"
// → "number-and-algebra"), mirroring the topicSlug() pattern.
function _strandSlug(strand) {
    return strand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Refresh the "selected/total" pill on each strand heading in place — the topic
// list is not re-rendered on every toggle (preserves accordion state), so this
// keeps the counts live. Called from updateTopicCount().
function _updateStrandCounts() {
    _strandGroups().forEach(({ strand, topics: inStrand }) => {
        if (inStrand.length === 0) return;
        const el = document.getElementById('strand-count-' + _strandSlug(strand));
        if (!el) return;
        const sel = inStrand.filter(t => state.selectedTopics[t]).length;
        el.textContent = `${sel}/${inStrand.length}`;
        el.title = `${sel} of ${inStrand.length} topics selected in this strand`;
    });
}

// Stage 5 lists the topics made only of Stage 4 content in a "Stage 4 review"
// group at the end of the topic list (unticked by default). The review stage
// comes from core/stages.js. Year 12 Standard does the same with Year 11's topics
// (`reviews` in core/senior.js).
function _reviewGroupName() {
    const earlier = stageHasCourses(state.stage) && reviewCourseOf(openCourse(state.course));
    return `${earlier ? courseLabel(earlier) : reviewStageOf(state.stage)} review`;
}
function _reviewTopics(stageTopics) {
    if (stageHasCourses(state.stage)) return getReviewTopics(state.stage, openCourse(state.course));
    return reviewStageOf(state.stage) ? stageTopics.filter(t => isReviewOnlyTopic(t)) : [];
}

/**
 * The sidebar's topic groups for the stage on screen, in order: one per strand
 * with its live topics and its planned focus areas (core/focusAreas.js, greyed
 * out), then the review group. Strands with neither are left out. A stage with
 * courses (Stage 6) groups the chosen course's areas of study instead.
 * @returns {{ strand: string, topics: string[], planned: object[] }[]}
 */
function _strandGroups() {
    const stageTopics = _stageTopics();
    const reviewTopics = _reviewTopics(stageTopics);
    const planned = plannedFocusAreas(state.stage, state.course);
    const strands = stageHasCourses(state.stage) ? courseInfo(openCourse(state.course)).areas : STRANDS;
    const groups = strands.map(strand => ({
        strand,
        topics: stageTopics.filter(t => TOPIC_STRAND_MAP[t] === strand && !reviewTopics.includes(t)),
        planned: planned.filter(fa => fa.strand === strand),
    }));
    if (reviewTopics.length) groups.push({ strand: _reviewGroupName(), topics: reviewTopics, planned: [] });
    return groups.filter(g => g.topics.length + g.planned.length > 0);
}

/** The topics that make questions in the stage on screen (in Stage 6, in the chosen course). */
function _stageTopics() {
    return getTopicsForStage(state.stage, openCourse(state.course));
}

// Strands the user has collapsed in the topic list. Module-level so the state
// survives the in-place re-renders of renderTopicTogglesByStrand() (e.g. on a
// stage switch). Ephemeral within the session — mirrors the topic accordions.
const _collapsedStrands = new Set();

// AC codes ticked in each topic's picker (topic name → Set of codes). Ephemeral, like the strand collapse state.
const _acFilter = new Map();
/** The AC picker and its row count show only while the Australian Curriculum is on in the sidebar. */
const _acPickerOn = () => codeVisible(state.settings, 'acara', 'sidebar');

function toggleStrandCollapse(strand) {
    const group = document.querySelector(`.strand-group[data-strand="${_strandSlug(strand)}"]`);
    if (!group) return;
    const collapsed = !_collapsedStrands.has(strand);
    if (collapsed) _collapsedStrands.add(strand);
    else _collapsedStrands.delete(strand);
    group.classList.toggle('collapsed', collapsed);
    const btn = group.querySelector('.strand-heading');
    if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    _syncStrandsButton();
}

/** The one button that folds every strand, or opens them all once they are folded. */
function _syncStrandsButton() {
    const btn = document.getElementById('strands-toggle');
    if (!btn) return;
    const shown = [...document.querySelectorAll('#topic-toggles .strand-group:not([hidden])')];
    const allFolded = shown.length > 0 && shown.every(g => g.classList.contains('collapsed'));
    btn.dataset.folded = String(allFolded);
    btn.title = allFolded ? 'Open every strand' : 'Fold every strand';
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = `<i class="fas fa-angles-${allFolded ? 'down' : 'up'}" aria-hidden="true"></i>`;
}
function toggleAllStrands() {
    setStrandsCollapsed(document.getElementById('strands-toggle')?.dataset.folded !== 'true');
}

function renderTopicTogglesByStrand() {
    const container   = document.getElementById('topic-toggles');
    if (!container) return;
    const openPanel = _openTopicPanelId();   // still open after the redraw (Undo, a code switch, a config)

    let html = '<div class="topic-toggles">';

    _strandGroups().forEach(({ strand, topics: topicsInStrand, planned }) => {
        const sel = topicsInStrand.filter(t => state.selectedTopics[t]).length;
        const collapsed = _collapsedStrands.has(strand);
        // A strand with no live topic has nothing to count: its rows say so.
        const count = topicsInStrand.length
            ? `<span class="strand-count" id="strand-count-${_strandSlug(strand)}" `
              + `title="${sel} of ${topicsInStrand.length} topics selected in this strand">`
              + `${sel}/${topicsInStrand.length}</span>`
            : '';
        html += `<div class="strand-group${collapsed ? ' collapsed' : ''}" data-strand="${_strandSlug(strand)}" data-strand-name="${esc(strand)}">`
              + `<h3 class="strand-title"><button type="button" class="strand-heading" aria-expanded="${collapsed ? 'false' : 'true'}" `
              + `onclick="toggleStrandCollapse('${escJsAttr(strand)}')">`
              + `<i class="strand-chevron fas fa-chevron-down" aria-hidden="true"></i><span class="strand-name">${esc(strand)}</span>`
              + count + `</button></h3>`
              + `<div class="strand-topics">`;

        topicsInStrand.forEach(t => {
            const base    = TOPIC_META[t] || { label: t, icon: 'fas fa-circle' };
            // A primary topic reads as the stage's focus area ("Represents numbers" in Stage 3).
            const meta    = { ...base, label: _topicLabel(t) };
            const topicId = topicSlug(t);
            const checked = state.selectedTopics[t] ? 'checked' : '';

            // The row shows the NESA chip and, when AC is on in the sidebar, a short AC count.
            // The AC codes themselves are picked under the topic (see _acPickerHtml).
            const primary = getOutcomesForTopics([t], state.stage, state.includePath).filter(o => !o.appliesAll)[0];
            const nesaChips = primary
                ? codeChipsFor(primary.code, state.settings, 'sidebar', { systems: CODE_SYSTEMS.filter(s => s.id === 'nesa'), nesaTitle: primary.contentLabel })
                : [];
            const acCodes = _topicAcCodes(t);
            const chipHtml = nesaChips.map(c => `<span class="outcome-chip"${c.title ? ` title="${esc(c.title)}"` : ''}>${esc(c.text)}</span>`).join('')
                + (_acPickerOn() && acCodes.length
                    ? `<span class="outcome-chip outcome-chip--ac" title="${esc(acTitleFor(acCodes))}">AC ${acCodes.length}</span>`
                    : '');

            html += `<div class="topic-group" data-search="${esc(_topicSearchText(t))}">
                <label class="topic-toggle-row">
                    <input type="checkbox" id="topic-${topicId}" ${checked}
                           aria-label="${esc(meta.label)}"
                           onchange="toggleTopic('${escJsAttr(t)}')">
                    <span class="topic-toggle-name">${_topicIconHtml(meta)}${meta.label}</span>
                    <span class="topic-codes">${chipHtml}</span>
                    <span class="topic-qcount" id="topic-qcount-${topicId}" hidden></span>
                    <span class="sub-op-badge" id="sub-badge-${topicId}" hidden></span>
                    <button class="topic-expand-btn" type="button" aria-label="Question types for ${esc(meta.label)}" aria-expanded="false" aria-controls="subs-${topicId}" onclick="event.preventDefault();toggleTopicExpand('${escJsAttr(t)}')">
                        <i class="fas fa-chevron-down" aria-hidden="true"></i>
                    </button>
                </label>
                <div class="topic-subtypes" id="subs-${topicId}" style="display:none;"></div>
            </div>`;
        });

        planned.forEach(fa => { html += _plannedFocusAreaHtml(fa); });

        html += `</div></div>`; // .strand-topics, .strand-group
    });

    html += '</div>';
    container.innerHTML = html;
    if (openPanel) _openTopicPanel(openPanel);

    _buildSubOpsPanels();
    _updateAllParentCheckboxes();
    renderOutcomes();
    updateTopicCount();
    _applyTopicFilter();
}

/**
 * A focus area with no questions (core/focusAreas.js): a grey row with a disabled tick box
 * and the words "No questions", so the state does not rest on colour. It turns into a topic
 * row by itself when its `topic` is set.
 */
function _plannedFocusAreaHtml(fa) {
    const codes = codeVisible(state.settings, 'nesa', 'sidebar') ? fa.codes.map(code => `<span class="outcome-chip">${esc(code)}</span>`).join('') : '';
    const search = [fa.name, ...fa.codes, ...fa.subtopics.map(st => st.label)].join(' ').toLowerCase();
    return `<div class="topic-group topic-group--planned" data-search="${esc(search)}" data-focus-area="${esc(fa.id)}">
        <label class="topic-toggle-row topic-toggle-row--planned">
            <input type="checkbox" disabled aria-label="${esc(fa.name)}, no questions">
            <span class="topic-toggle-name">${esc(fa.name)}</span>
            <span class="topic-codes">${codes}</span>
            <span class="planned-pill">No questions</span>
        </label>
    </div>`;
}

/** The name a topic has in the sidebar: the stage's focus area, else its label. */
function _topicLabel(t) {
    return focusAreaForTopic(state.stage, t)?.name ?? TOPIC_META[t]?.label ?? t;
}

/** Search text for a topic row: its names, the question types on show, and its syllabus codes, lower-cased. */
function _topicSearchText(t) {
    const { core, path, review } = subOpTiers(t, state.stage, state.includePath);
    const ops = [...core, ...path, ...review];
    const nesa = getOutcomesForTopics([t], state.stage, state.includePath).filter(o => !o.appliesAll).map(o => o.code);
    return [t, _topicLabel(t), TOPIC_META[t]?.label, ...ops.flatMap(op => [op.group, op.label]), ...nesa, ..._topicAcCodes(t)]
        .filter(Boolean).join(' ').toLowerCase();
}

/** A topic's icon: a Font Awesome icon, or a typographic glyph where no icon says the concept. */
function _topicIconHtml(meta) {
    return meta.glyph
        ? `<span class="topic-icon topic-icon--glyph" aria-hidden="true">${meta.glyph}</span>`
        : `<i class="${meta.icon} topic-icon" aria-hidden="true"></i>`;
}

// The topic filter text. Ephemeral, like the strand collapse state; it lives in
// the search box, which survives the re-renders of renderTopicTogglesByStrand().
let _topicQuery = '';

/** Show only the topics whose name or question types match the filter text. */
function filterTopics(query) {
    _topicQuery = (query || '').trim().toLowerCase();
    _applyTopicFilter();
}

/**
 * Apply the filter: hide non-matching topics and any strand left empty. While a
 * filter is typed, matching strands open so their topics show, unless
 * `respectCollapse` is set (Collapse all, typed over a filter). The saved
 * collapse state returns when the filter clears.
 */
function _applyTopicFilter(respectCollapse = false) {
    const container = document.getElementById('topic-toggles');
    if (!container) return;
    const filtering = _topicQuery !== '';
    let shown = 0;
    container.querySelectorAll('.strand-group').forEach(group => {
        let inStrand = 0;
        group.querySelectorAll(':scope > .strand-topics > .topic-group').forEach(row => {
            const match = !filtering || (row.dataset.search || '').includes(_topicQuery);
            row.hidden = !match;
            if (match) inStrand++;
        });
        group.hidden = inStrand === 0;
        shown += inStrand;
        const collapsed = (respectCollapse || !filtering) && _collapsedStrands.has(group.dataset.strandName);
        group.classList.toggle('collapsed', collapsed);
        const btn = group.querySelector('.strand-heading');
        if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
    const empty = document.getElementById('topic-filter-empty');
    if (empty) empty.hidden = !(filtering && shown === 0);
    // All and None act on the topics the filter shows, and their names say so.
    for (const [id, word] of [['topics-all', 'Tick'], ['topics-none', 'Untick']]) {
        const btn = document.getElementById(id);
        if (!btn) continue;
        btn.title = `${word} every topic${filtering ? ' the filter shows' : ''}`;
        btn.setAttribute('aria-label', btn.title);
    }
    _syncStrandsButton();
}

/** Collapse or expand every strand's topics at once. Ticks are untouched. */
function setStrandsCollapsed(collapse) {
    document.querySelectorAll('#topic-toggles .strand-group').forEach(group => {
        const name = group.dataset.strandName;
        if (collapse) _collapsedStrands.add(name); else _collapsedStrands.delete(name);
        group.classList.toggle('collapsed', collapse);
        const btn = group.querySelector('.strand-heading');
        if (btn) btn.setAttribute('aria-expanded', collapse ? 'false' : 'true');
    });
    _applyTopicFilter(true);
}

// state.leftStage is the stage left for one with courses (Stage 6), with its Path switch and
// outcome filter. Its ticks stay in state, so coming back, even after a reload, finds everything
// as it was. The Stage 6 ticks stay too: no topic is in both, so neither shows in the other.

function setStage(newStage) {
    if (newStage === state.stage || !stageInfo(newStage)) return;
    const newTopics = new Set(getTopicsForStage(newStage, openCourse(state.course)));
    const visit = stageHasCourses(newStage);
    if (visit) {
        state.leftStage = { stage: state.stage, includePath: state.includePath, outcomes: { ...state.selectedOutcomes } };
    }
    // The stage the ticks belong to: a visit to Stage 6 does not count as leaving it.
    const fromStage = stageHasCourses(state.stage) ? state.leftStage?.stage : state.stage;
    const cameBack = fromStage === newStage;

    // Drop topics the new stage does not offer, except on a visit to Stage 6 and back.
    if (!visit) {
        const senior = new Set(STAGE_TOPICS['Stage 6']);
        const dropped = Object.keys(state.selectedTopics)
            .filter(t => state.selectedTopics[t] && !newTopics.has(t) && !senior.has(t));
        const shown = new Set(getTopicsForStage(fromStage ?? state.stage));
        dropped.forEach(t => { delete state.selectedTopics[t]; delete state.selectedSubOps[t]; });
        const named = dropped.filter(t => shown.has(t)).map(t => TOPIC_META[t]?.label ?? t);
        if (named.length > 3) {
            // Moving between primary and secondary drops most topics: say how many, not every name.
            showToast(`${named.length} ticked topics from ${fromStage} are not in ${newStage}, so they were unticked.`, 'warning');
        } else if (named.length) {
            const list = named.length === 1 ? named[0] : `${named.slice(0, -1).join(', ')} and ${named.at(-1)}`;
            showToast(`${list} ${named.length === 1 ? 'is' : 'are'} not in ${newStage}, so ${named.length === 1 ? 'it was' : 'they were'} unticked.`, 'warning');
        }
    }

    // Topics made only of Stage 4 content sit in Stage 5's "Stage 4 review"
    // group, unticked: a teacher ticks them deliberately. Back in Stage 4 they
    // are core content again, so they come back ticked. Not when this stage's own ticks are
    // still here, and not when a reload on Stage 6 has lost which stage they came from.
    const keepReviewTicks = t => cameBack || (!fromStage && !reviewStageOf(newStage) && t in state.selectedTopics);
    if (!visit) getTopicsForStage(newStage).filter(t => isReviewOnlyTopic(t) && !keepReviewTicks(t)).forEach(t => {
        // An explicit empty list, not "default": a review-only topic's
        // default is all its review ops, which would tick it straight back.
        if (reviewStageOf(newStage)) { state.selectedSubOps[t] = []; delete state.selectedTopics[t]; }
        else { delete state.selectedSubOps[t]; state.selectedTopics[t] = true; }
    });

    state.stage = newStage;
    _refreshPresetList();
    state.includePath = cameBack && state.leftStage ? state.leftStage.includePath : false;
    Object.keys(state.selectedOutcomes).forEach(k => { state.selectedOutcomes[k] = false; });
    if (cameBack && state.leftStage) Object.assign(state.selectedOutcomes, state.leftStage.outcomes);
    if (!visit) state.leftStage = null;

    const pathChk = document.getElementById('include-path-toggle');
    if (pathChk) pathChk.checked = state.includePath;
    _syncStageUI();

    renderTopicTogglesByStrand();
    saveState();
    if (refreshAutoTitles()) saveState();
    debouncedGenerate();
    pushHistory();
}

/**
 * The controls that follow the stage: the Path switch (stages with Path focus areas),
 * the Stage 5 formula rows and the Stage 6 course picker.
 */
function _syncStageUI() {
    _renderDifficultyKey();
    const radio = document.querySelector(`input[name="stage-selector"][value="${state.stage}"]`);
    if (radio && !radio.checked) radio.checked = true;
    const pathWrapper = document.getElementById('path-toggle-wrapper');
    if (pathWrapper) pathWrapper.style.display = stageHasPath(state.stage) ? 'block' : 'none';
    _syncFormulaStageRows();
    _syncCoursePicker();
}

/**
 * The year and course controls of a stage with courses (Stage 6). The course
 * radios are redrawn only when the year changes, so arrow keys keep their place.
 */
function _syncCoursePicker() {
    const picker = document.getElementById('course-picker');
    if (!picker) return;
    if (!courseHasQuestions(state.course)) state.course = _courseToShow(state.course);
    picker.hidden = !stageHasCourses(state.stage);
    if (picker.hidden) return;
    const course = courseInfo(openCourse(state.course));
    const yearRadio = picker.querySelector(`input[name="course-year"][value="${course.year}"]`);
    if (yearRadio) yearRadio.checked = true;
    const list = document.getElementById('course-list');
    if (list.dataset.year !== String(course.year)) {
        list.dataset.year = String(course.year);
        // A course with no questions is greyed out and can't be chosen: a disabled radio, skipped by
        // the arrow keys, with the reason in words.
        list.innerHTML = coursesForYear(course.year).map(c => (courseHasQuestions(c.id)
            ? `<label class="course-btn"><input type="radio" name="course-selector" value="${c.id}" onchange="setCourse('${c.id}')"><span>${esc(c.name)}</span></label>`
            : `<label class="course-btn course-btn--closed"><input type="radio" name="course-selector" value="${c.id}" disabled><span>${esc(c.name)}</span> <small>No questions</small></label>`)).join('');
    }
    const radio = list.querySelector(`input[value="${course.id}"]`);
    if (radio) radio.checked = true;
    const note = [_moved?.to === course.id && _moved.note, course.note].filter(Boolean).join(' ');
    document.getElementById('course-note').textContent = note;
}

// A course with no questions can still be asked for, by the year switch, a saved worksheet or a
// config. The nearest open course shows in its place, and the note under the picker says so.
let _moved = null;   // { to, note }
function _courseToShow(asked) {
    const to = openCourse(asked);
    _moved = to === asked ? null : { to, note: movedCourseNote(asked, to) };
    return to;
}

/**
 * Choose a Stage 6 course: the sidebar then lists that course's focus areas. The ticks of the
 * course left stay for the trip back, out of sight. The outcome filter goes, because its codes
 * belong to that course. A topic that Year 12 lists as review is ticked in each course on its
 * own (core/courseTicks.js): it starts unticked in Year 12, and Year 11 gets its own ticks back.
 */
function setCourse(asked) {
    if (!isKnownCourse(asked)) return;
    const id = _courseToShow(asked);
    if (id === state.course) { _syncCoursePicker(); return; }
    swapSharedTicks(state, openCourse(state.course), id);
    state.course = id;
    Object.keys(state.selectedOutcomes).forEach(k => { state.selectedOutcomes[k] = false; });
    _syncStageUI();
    renderTopicTogglesByStrand();
    saveState();
    if (refreshAutoTitles()) saveState();
    debouncedGenerate();
    pushHistory();
}

/** Switch between Year 11 and Year 12, keeping the same subject where there is one. */
function setCourseYear(year) {
    setCourse(courseForYear(state.course, year));
}

/**
 * Toggle "NESA syllabus links" mode. When OFF: hide the per-topic outcomes
 * accordion, strip NESA branding from labels, hide the outcome-header /
 * outcome-chip toggles in Settings. When ON: restore the syllabus-aware UI.
 * The underlying outcome data is preserved either way — flipping back ON
 * brings everything back without re-selecting topics or filters.
 */
/**
 * Build one row per code system (core/codeSystems.js): a worksheet switch and a
 * sidebar switch, ticked from state.settings. Also marks the body when the NESA
 * sidebar switch is off, which drops the "NESA" prefix from the Stage label.
 */
function renderCodeVisibility() {
    const host = document.getElementById('codeVisibilityRows');
    if (host) {
        host.innerHTML = CODE_SYSTEMS.map(sys => `
            <div class="code-vis-row">
                <span class="code-vis-name">${esc(sys.name)}</span>
                ${CODE_SCOPES.map(scope => `
                <label class="switch code-vis-switch">
                    <input type="checkbox" data-code-system="${esc(sys.id)}" data-scope="${scope}"
                           aria-label="${esc(sys.name)} codes on the ${scope}"
                           ${codeVisible(state.settings, sys.id, scope) ? 'checked' : ''}
                           onchange="setCodeVisibility()">
                    <span class="slider-switch"></span>
                </label>`).join('')}
            </div>`).join('');
    }
    document.body.classList.toggle('nesa-sidebar-off', !codeVisible(state.settings, 'nesa', 'sidebar'));
    _syncCodePlacementUI();
}

/**
 * Outcome codes print only when a worksheet code is on (the renderers check the
 * same thing), so the two placement switches are disabled until one is.
 * Topic Badge is not a code, so it stays available.
 */
function _syncCodePlacementUI() {
    const on = anyCodeVisible(state.settings, 'worksheet');
    ['psShowOutcomesHeader', 'psShowOutcomeChips'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = !on;
    });
    const hint = document.getElementById('placement-hint');
    if (hint) hint.hidden = on;
}

/** A code switch changed: re-draw the sidebar and the worksheet that read it. */
function setCodeVisibility() {
    syncSettingsFromDOM();
    renderCodeVisibility();
    renderTopicTogglesByStrand();
    renderOutcomes();
    _updateTopicWarnings(state.generatedSets);   // the redrawn rows need their question counts back
    showPresetDetail(document.getElementById('preset-select')?.value);
    renderActivePage();
    saveState();
}

function setIncludePath(checked) {
    if (!checked) {
        // Remove any currently selected Path ops (saved as an explicit list so
        // a later switch-on does not re-tick them)
        const stageTopics = _stageTopics();
        const removedFrom = [];
        stageTopics.forEach(t => {
            const pathKeys = (SUB_OPS[t] || []).filter(op => op.pathway === 'path').map(op => op.key);
            if (pathKeys.length === 0) return;
            const current = _effectiveSubOpKeys(t);
            const next = current.filter(k => !pathKeys.includes(k));
            if (next.length < current.length) {
                state.selectedSubOps[t] = next;
                if (state.selectedTopics[t]) removedFrom.push(_topicLabel(t));
            }
        });
        if (removedFrom.length) {
            const where = removedFrom.length > 3 ? `${removedFrom.length} topics` : removedFrom.join(', ');
            showToast(`Path question types were unticked in ${where}.`, 'info');
        }
    }

    state.includePath = checked;
    _buildSubOpsPanels();
    _applyTopicFilter();
    _updateAllParentCheckboxes();
    renderOutcomes();
    updateTopicCount();
    saveState();
    if (refreshAutoTitles()) saveState();
    debouncedGenerate();
    pushHistory();
}

/**
 * Re-render everything that depends on the restored snapshot (stage, path,
 * topics, sub-ops, outcome filter). state + stage/path/pages controls are
 * already set by core/history.js; this rebuilds the topic list (and, through
 * it, sub-op panels, outcome chips and counts) then regenerates the sets.
 */
function _afterHistoryRestore(snap) {
    state.leftStage = null;   // the snapshot brings its own ticks, Path switch and filter
    _syncStageUI();
    renderTopicTogglesByStrand();
    _updateAllSubOpBadges();
    _refreshPresetList();
    saveState();
    generateAll({ returningLocks: snap?.locks });
}

// =============================================================
// Curriculum presets and saved setups (core/presets.js, core/savedSetups.js)
// =============================================================

/** Redraw the preset picker for the stage on screen, keeping its choice, and its detail line. */
function _refreshPresetList() {
    const sel = document.getElementById('preset-select');
    if (!sel) return;
    renderPresetOptions(sel, state.stage, sel.value, _isPresetLocked);
    showPresetDetail(sel.value);
}

/** True for a preset this session cannot apply: all but FREE_LIMITS.PRESETS need the feature. */
function _isPresetLocked(presetId) {
    return !hasFeature(FEATURE.CURRICULUM_PRESETS) && !FREE_LIMITS.PRESETS.includes(presetId);
}

/** Apply greys out, like any paid control, while a locked preset is picked. */
function _syncPresetLock(presetId) {
    const btn = document.getElementById('preset-apply');
    if (!btn) return;
    // ALL_TOPICS is free, so it unlocks the button and puts its own tooltip back.
    btn.dataset.feature = _isPresetLocked(presetId) ? FEATURE.CURRICULUM_PRESETS : FEATURE.ALL_TOPICS;
    applyEntitlements(btn.parentElement);
}

/** This browser's localStorage, or null where the browser blocks it. */
function _setupStorage() {
    try { return window.localStorage; } catch { return null; }
}

/**
 * Apply a stored selection (a preset or a saved setup) through the undo
 * restore, then record it so Undo returns to the selection before. Pages per
 * difficulty are the teacher's own setting, so they are kept.
 */
function _applySelection(selection, message, type = 'success') {
    restoreSnapshot({ ...selection, questionsPerSet: state.questionsPerSet }, () => {
        _syncFormulaStageRows();
        _afterHistoryRestore();
    });
    pushHistory();
    if (message) showToast(message, type);
}

function showPresetDetail(presetId) {
    renderPresetDetail(document.getElementById('preset-detail'), presetId, {
        showCodes: codeVisible(state.settings, 'nesa', 'sidebar'),
    });
    _syncPresetLock(presetId);
}

function applyCurriculumPreset() {
    const id = document.getElementById('preset-select')?.value;
    if (_isPresetLocked(id) && !requireFeature(FEATURE.CURRICULUM_PRESETS, showToast)) return;
    const preset = findPreset(id);
    if (!preset) { showToast('Choose a preset first.', 'warning'); return; }
    _applySelection(presetSelection(preset), `Set up "${preset.label}". Undo returns your last selection.`);
}

function _renderSavedSetups(selectId = null) {
    onSavedSetupChange();   // the list may show another setup now, so disarm Delete
    const setups = readSetups(_setupStorage());
    renderSetupOptions({
        select: document.getElementById('setup-select'),
        controls: [document.getElementById('setup-load'), document.getElementById('setup-delete')],
    }, setups, selectId);
    return setups;
}

function saveCurrentSetup() {
    syncSettingsFromDOM();
    const nameEl = document.getElementById('setup-name');
    const name = (nameEl?.value ?? '').trim();
    if (!name) { showToast('Name the setup first.', 'warning'); nameEl?.focus(); return; }
    if (!getActiveTopics().length) { showToast('Select at least one topic before saving a setup.', 'warning'); return; }
    const storage = _setupStorage();
    const before = readSetups(storage);
    const { list, setup, replaced } = saveSetup(before, name, setupSnapshotFrom(state));
    if (!setup) { showToast('That name could not be saved.', 'warning'); return; }
    // Updating a setup is always allowed; a new one beyond the free allowance is Pro.
    if (!replaced && before.length >= FREE_LIMITS.SAVED_SETUPS && !hasFeature(FEATURE.SAVED_SETUPS)) {
        openPlanDialog({ feature: FEATURE.SAVED_SETUPS });
        return;
    }
    if (!writeSetups(storage, list)) {
        showToast('This browser would not store the setup. Check that browser storage is allowed.', 'warning');
        return;
    }
    if (nameEl) nameEl.value = '';
    _renderSavedSetups(setup.id);
    showToast(replaced ? `Updated "${setup.name}".` : `Saved "${setup.name}".`, 'success');
}

function loadSavedSetup() {
    onSavedSetupChange();
    const id = document.getElementById('setup-select')?.value;
    const setup = readSetups(_setupStorage()).find(s => s.id === id);
    if (!setup) { showToast('Choose a saved setup to load.', 'warning'); return; }
    const hidden = hiddenSubOpsIn(setup.selection);
    if (hidden.length) {
        _applySelection(setup.selection,
            `Loaded "${setup.name}", but these ticked types are not offered at ${setup.selection.stage}, so they make no questions: ${hidden.join('; ')}. Undo returns your last selection.`,
            'warning');
        return;
    }
    _applySelection(setup.selection, `Loaded "${setup.name}". Undo returns your last selection.`);
}

/**
 * Delete the chosen saved setup. The first press asks for a second press on the
 * same button. Choosing, loading or saving a setup cancels it, and so does waiting.
 */
const DELETE_ARMED_MS = 6000;
let _pendingSetupDelete = null;
let _setupDeleteTimer = null;
function onSavedSetupChange() {
    _pendingSetupDelete = null;
    clearTimeout(_setupDeleteTimer);
    const btn = document.getElementById('setup-delete');
    if (btn) btn.innerHTML = '<i class="fas fa-trash-can" aria-hidden="true"></i> Delete';
}
function deleteSavedSetup() {
    const storage = _setupStorage();
    const id = document.getElementById('setup-select')?.value;
    const btn = document.getElementById('setup-delete');
    const setup = readSetups(storage).find(s => s.id === id);
    if (!setup) return;
    if (_pendingSetupDelete !== id) {
        _pendingSetupDelete = id;
        if (btn) btn.innerHTML = '<i class="fas fa-trash-can" aria-hidden="true"></i> Confirm delete';
        clearTimeout(_setupDeleteTimer);
        _setupDeleteTimer = setTimeout(onSavedSetupChange, DELETE_ARMED_MS);
        showToast(`Press Confirm delete to remove "${setup.name}".`, 'info');
        return;
    }
    writeSetups(storage, deleteSetup(readSetups(storage), id));
    _renderSavedSetups();
    showToast(`Deleted "${setup.name}".`, 'info');
}

function setPagesPerDifficulty(n) {
    let pages = (parseInt(n, 10) === 2) ? 2 : 1;
    if (pages === 2 && !hasFeature(FEATURE.TWO_PAGE_MODE)) pages = 1;
    state.questionsPerSet = pages;
    saveState();
    generateAll();
    pushHistory();
}

// =============================================================
// Watermark
// =============================================================
// The sidebar card and every preview page. updateUI() calls it, so a loaded config shows its picture too.
function _updateWatermarkUI() {
    document.querySelectorAll('.watermark-img').forEach(img => {
        if (img.getAttribute('src') !== state.watermarkSrc) img.src = state.watermarkSrc;
        img.style.display = state.watermarkSrc ? 'block' : 'none';
    });
    // Opacity and Remove only mean something once an image is uploaded.
    const hasWm = !!state.watermarkSrc;
    const opacityRow = document.getElementById('wmOpacityRow');
    if (opacityRow) opacityRow.style.display = hasWm ? '' : 'none';
    const removeBtn = document.getElementById('btnRemoveWatermark');
    if (removeBtn) removeBtn.style.display = hasWm ? '' : 'none';
    const wrapper = document.getElementById('bgUpload')?.closest('.file-upload-wrapper');
    const icon    = wrapper?.querySelector('.file-upload-icon');
    const subtext = wrapper?.querySelector('.file-upload-subtext');
    if (!wrapper) return;
    if (state.watermarkSrc) {
        wrapper.classList.add('has-watermark');
        if (icon)    icon.innerHTML = '<i class="fas fa-check-circle" aria-hidden="true"></i>';
        if (subtext) subtext.innerHTML = '<strong>Picture added.</strong> Choose another to replace it.';
    } else {
        wrapper.classList.remove('has-watermark');
        if (icon)    icon.innerHTML = '<i class="fas fa-image" aria-hidden="true"></i>';
        if (subtext) subtext.innerHTML = '<strong>Choose a picture</strong> such as your school crest (up to 10 MB)';
    }
}

/** Pixel sizes to try for a header logo: it prints small, and is kept in the browser. */
const LOGO_SIDES = [600, 400, 250];

function _updateLogoUI() {
    const remove = document.getElementById('btnRemoveLogo');
    if (remove) remove.style.display = state.headerLogo ? '' : 'none';
    const text = document.getElementById('logo-upload-text');
    if (text) text.innerHTML = state.headerLogo ? '<strong>Logo added.</strong> Choose another to replace it.'
        : '<strong>Choose a picture</strong> for the top left of each worksheet';
    _renderHeadLogos();
}

async function handleLogo(inp) {
    const file = inp.files[0];
    inp.value = '';
    if (!file || !requireFeature(FEATURE.HEADER_LOGO, showToast)) return;
    if (file.size > WATERMARK_MAX_BYTES) { showToast('Choose a picture smaller than 10 MB.', 'error'); return; }
    try {
        const src = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(r.error);
            r.readAsDataURL(file);
        });
        state.headerLogo = await printableWatermark(src, LOGO_SIDES);
    } catch {
        showToast("That picture can't be opened. Try a PNG or JPEG file.", 'error');
        return;
    }
    _updateLogoUI();
    renderActivePage();
    saveState();
    showToast('Logo added');
}

function clearLogo() {
    state.headerLogo = null;
    _updateLogoUI();
    renderActivePage();
    saveState();
    showToast('Logo removed');
}

async function handleImage(inp) {
    const file = inp.files[0];
    if (!file) return;
    if (file.size > WATERMARK_MAX_BYTES) {
        showToast('Choose a picture smaller than 10 MB.', 'error');
        inp.value = ''; return;
    }
    try {
        const src = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(r.error);
            r.readAsDataURL(file);
        });
        state.watermarkSrc = (await printableWatermark(src)).src;
    } catch {
        showToast("That picture can't be opened. Try a PNG or JPEG file.", 'error');
        inp.value = ''; return;
    }
    _updateWatermarkUI();
    saveState();
    showToast('Watermark added');
}

function updateOpacity(v) {
    document.documentElement.style.setProperty('--wm-opacity', v);
    const disp = document.getElementById('wmOpacityVal');
    if (disp) disp.innerText = parseFloat(v).toFixed(2);
    saveState();
}

function clearWatermark() {
    state.watermarkSrc = '';
    const bgU = document.getElementById('bgUpload');
    if (bgU) bgU.value = '';
    _updateWatermarkUI();
    saveState();
    showToast('Watermark removed');
}

/**
 * Put a config file's settings and selection on the page: the Load button and a dropped
 * file both come here. Throws when the text is not a config. Undo returns to what was
 * on the page before it.
 */
function _applyConfig(text, fileName) {
    const parsed = sanitizeImportedState(JSON.parse(text));
    if (!parsed) throw new Error('not a config object');
    applyStateToDOM(parsed);
    state.leftStage = null;
    delete document.getElementById('exportFilename')?.dataset.edited;
    _syncStageUI();
    renderCodeVisibility();
    renderTopicTogglesByStrand();
    _refreshPresetList();
    syncQuickDiagramsFromState();
    // The sliders' numbers, the text sizes and the paper follow their controls.
    updateGlobalFontScale();
    updatePageScales();
    updateTitleScale();
    updatePaperSize();
    updateUI();
    renderTierUI();   // a paid choice in the file waits for the plan
    generateAll();
    pushHistory();
    showToast(`Config loaded from ${fileName}`);
}

function loadConfigFromFile(input) {
    const f = input.files?.[0];
    if (!f) return;
    input.value = '';
    if (!f.name.toLowerCase().endsWith('.json')) {
        showToast('Only .json config files are supported.', 'error');
        return;
    }
    const r = new FileReader();
    r.onload = e => {
        try { _applyConfig(e.target.result, f.name); }
        catch { showToast('Invalid JSON — not a valid config file.', 'error'); }
    };
    r.onerror = () => showToast('Failed to read file.', 'error');
    r.readAsText(f);
}

function processImport() {
    showToast('Custom question import coming soon.', 'info');
}

// =============================================================
// Formula hints bulk toggles
// =============================================================
const FORMULA_GROUPS = ['area-perimeter', 'pythagoras', 'circles', 'simple-interest', 'compound-interest', 'mean-median', 'volume', 'surface-area', 'trigonometry', 'probability', 'iqr'];
const FORMULA_DIFFS  = ['easy', 'medium', 'hard'];

function _setFormulaCheckbox(group, diff, val) {
    const el = document.getElementById(`form-${group}-${diff}`);
    if (el) el.checked = !!val;
}

function setAllFormulaHints(scope, val) {
    if (scope === 'all') {
        FORMULA_GROUPS.forEach(g => FORMULA_DIFFS.forEach(d => _setFormulaCheckbox(g, d, val)));
    } else if (FORMULA_DIFFS.includes(scope)) {
        FORMULA_GROUPS.forEach(g => _setFormulaCheckbox(g, scope, val));
    }
    saveState();
    renderActivePage();
}

const FORMULA_PRESETS = {
    progressive: { easy: true, medium: true, hard: false },
};

function applyFormulaPreset(name) {
    const preset = FORMULA_PRESETS[name];
    if (!preset) return;
    FORMULA_GROUPS.forEach(g => FORMULA_DIFFS.forEach(d => _setFormulaCheckbox(g, d, preset[d])));
    saveState();
    renderActivePage();
}

function toggleFormulaHintColumn(diff) {
    if (!FORMULA_DIFFS.includes(diff)) return;
    // If any in this column is unchecked, turn them all on; otherwise turn all off
    const anyUnchecked = FORMULA_GROUPS.some(g => {
        const el = document.getElementById(`form-${g}-${diff}`);
        return el && !el.checked;
    });
    setAllFormulaHints(diff, anyUnchecked);
}

// Seed input: clear the auto-fill marker so the next Generate respects the
// user-typed value (locked seed) instead of treating it as a stale auto-fill.
function syncSeedInput() {
    const el = document.getElementById('seed-input');
    if (el) el.dataset.auto = 'false';
}

/**
 * Toggle whether geometry diagrams are shown — surfaced as the quick toggle
 * in the preview toolbar. Stays in sync with the Settings panel's checkbox
 * (`#psShowDiagrams`) and the canonical `state.settings.showDiagrams`.
 */
function toggleQuickDiagrams() {
    const checkbox = document.getElementById('psShowDiagrams');
    const btn      = document.getElementById('quick-diagrams');
    const nowOn    = !(checkbox ? checkbox.checked : true);
    if (checkbox) checkbox.checked = nowOn;
    if (btn) {
        btn.setAttribute('aria-pressed', String(nowOn));
        btn.classList.toggle('quick-toggle--off', !nowOn);
    }
    renderActivePage();
    saveState();
}

/**
 * Preview toolbar "Worked" toggle: show the question pages with each question's
 * working and answer written in, as the PDF's worked-answers copy prints them.
 * Free for every plan. Preview only, not saved.
 */
/** How the export summary names each worked-answers place. */
const WORKED_PLACE_TEXT = {
    each: 'with each set', end: 'after all sets', file: 'separate PDF', 'end-file': 'after all sets + separate PDF',
};

/**
 * Output → Answers → Worked Answers: Off, or where the copy goes. This is the
 * only control for the setting. "With each set" uses the row's place in the page order.
 */
function onWorkedPlacementChange() {
    saveState();
    renderExportPreview();
}

/** The page order's Worked Answers row names the placement chosen under Answers. */
function syncWorkedOrderState() {
    const sel = document.getElementById('workedPlacement');
    const out = document.getElementById('worked-order-state');
    if (!sel || !out) return;
    out.textContent = sel.value === 'off' ? 'Off' : sel.options[sel.selectedIndex].text;
    // The line above Export PDF says whether this export carries worked answers, or why there is nothing to export.
    const note = document.getElementById('export-worked-text');
    if (note) note.textContent = sel.value === 'off'
        ? 'Worked answers: not included'
        : `Worked answers: ${WORKED_PLACE_TEXT[sel.value]}`;
}

/** The line above Export PDF opens the one Worked Answers setting. */
function showWorkedSetting() {
    switchTab('export');
    const card = document.getElementById('answers-card');
    if (card) card.open = true;
    document.getElementById('workedPlacement')?.focus();
}

/** Output → Answers → Answer Keys: with each set, or one separate PDF (batch export, Pro). */
function onKeyPlacementChange() {
    saveState();
    renderExportPreview();
}

function toggleQuickWorked() {
    state.previewWorked = !state.previewWorked;
    syncQuickWorked();
    renderActivePage();
}

function syncQuickWorked() {
    const btn = document.getElementById('quick-worked');
    if (!btn) return;
    const on = !!state.previewWorked;
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('quick-toggle--off', !on);
}

/** Sync the quick-toggle UI to the canonical setting on load / restore. */
function syncQuickDiagramsFromState() {
    const checkbox = document.getElementById('psShowDiagrams');
    const btn      = document.getElementById('quick-diagrams');
    if (!btn) return;
    const on = checkbox ? checkbox.checked : true;
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('quick-toggle--off', !on);
}

function copySeedToClipboard() {
    const el = document.getElementById('seed-input');
    const val = el && el.value.trim();
    if (!val) { showToast('Generate questions first to get a seed.', 'info'); return; }
    // Briefly flash a tick on the button itself so the copy registers even if
    // the toast is missed (e.g. on rapid repeat clicks).
    const flashCopied = () => {
        const btn = document.getElementById('copy-seed-btn');
        const icon = btn && btn.querySelector('i');
        if (!icon) return;
        icon.className = 'fas fa-check';
        btn.classList.add('copied');
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
            icon.className = 'fas fa-copy';
            btn.classList.remove('copied');
        }, 1300);
    };
    navigator.clipboard?.writeText(val)
        .then(() => { flashCopied(); showToast(`Seed ${val} copied to clipboard.`, 'success'); })
        .catch(() => showToast(`Seed: ${val}`, 'info'));
}

// =============================================================
// Expose public API on window
// =============================================================
window._puzzleApp = {
    generateAll,
    processImport,
    loadConfigFromFile,
    toggleTopic,
    toggleSubOp,
    toggleTopicExpand,
    toggleStrandCollapse,
    filterTopics,
    setStrandsCollapsed,
    toggleAllStrands,
    onFilenameInput,
    setTopicsAll,
    setPagesPerDifficulty,
    openModal: (el) => openModal(el),
    closeModal,
    downloadConfig,
    // Copies are reserved on the server before the PDF is built. A refusal stops
    // the export and says when the allowance resets. A failed export, or one that
    // never ran, gives its copies back.
    exportPDF: async (...args) => {
        const counts = _exportCounts();
        // Versions A to D: four different worksheets, whatever the count box says.
        const different = args[0]?.versions ? requestedExportCopies(4) : counts.different;
        const each = args[0]?.versions ? requestedSameCopies(document.getElementById('sameCount')?.value, different) : counts.each;
        // Each worksheet with a worked-answers copy (in the PDF or a separate one) is also
        // counted on the account, for usage and billing (WORKED_ALLOWANCE).
        syncSettingsFromDOM();
        const worked = state.settings.opts?.worked ? different : 0;
        const r = await reserveCopies(different, { each, worked });
        if (r.status === 'limit') {
            // The refusal carries this week's and month's counts: show them on the meter.
            if (r.body?.used) { _usageStatus = r.body; drawUsage(); }
            openPlanDialog({ notice: copyLimitMessage(r.body) });
            return false;
        }
        // Topics or options changed since the last "Regenerate": export what is
        // ticked now, not the stale preview (a PDF of unticked topics otherwise).
        if (_pendingTopicChange) generateAll();
        const done = await exportPDF(...args);
        if (!done) await releaseCopies(r.token, 0);
        // No worker answered, so nothing counted the export: count it in this browser.
        const units = quotaUnits(different, each);
        if (done && r.status === 'unchecked' && getCurrentTier() !== TIER.ADMIN) _recordExportLocally(units, worked);
        if (done && each > 1) {
            try { localStorage.setItem(CLASS_SIZES_KEY, rememberClassSize(localStorage.getItem(CLASS_SIZES_KEY), each)); } catch { /* not kept */ }
            renderExportPreview();
        }
        await refreshUsage();
        // The PDF is saved: say what it was, what it used and what is left.
        if (done) showToast([`${done}.`, afterExportText(usageView(_usageNow()), units)].filter(Boolean).join(' '), 'success', 6000);
        return !!done;
    },
    startExport,
    exportVersions: () => {
        // Plan gates first: the feature itself, and four worksheets at once (bulk export).
        if (!requireFeature(FEATURE.VERSIONS, showToast) || !requireFeature(FEATURE.BULK_EXPORT, showToast)) return;
        if (document.getElementById('export-btn-main')?.disabled) { showToast('Select at least one topic to export.', 'error'); return; }
        return window._puzzleApp.exportPDF({ versions: true });
    },
    showPrintOverview,
    closeSidebarOnNarrow,
    toggleDarkMode,
    toggleSidebar,
    switchTab,
    adjustZoom: (d) => adjustZoom(d),
    resetZoom,
    showPage,
    focusPage,
    updateUI,
    onTitleInput,
    onFilenameBlur,
    onCopiesChange,
    renderTierUI,
    renderExportPreview,
    openPlanDialog,
    closePlanDialog,
    setPlanInterval,
    updateBlankPagePreview,
    updateGlobalFontScale,
    updateTitleScale,
    updatePaperSize,
    updatePageScales,
    handleImage,
    handleLogo,
    clearLogo,
    updateOpacity,
    clearWatermark,
    toggleOutcomeFilter,
    toggleAcFilter,
    focusOutcome,
    clearOutcomeFilter,
    hardReset: () => hardReset(),
    undo: () => undo(_afterHistoryRestore),
    redo: () => redo(_afterHistoryRestore),
    debouncedGenerate,
    renderActivePage,
    debouncedUpdateUI,
    saveState,
    renderOutcomes,
    setStage,
    setCourse,
    setCourseYear,
    setIncludePath,
    renderTopicTogglesByStrand,
    setAdminMode,
    promptAdminKey,
    openAccessPanel: openAccessPanelUI,
    closeAccessPanel,
    applyGroupPreset,
    acpFeatureChange,
    applyAccessOverrides,
    resetAccessOverrides,
    initiateCheckout,
    openCustomerPortal,
    _handleUpgradeClick,
    _handleManageBilling,
    handleSignInEmail,
    handleProviderSignIn,
    handleSignOut,
    handleDeleteAccount,
    setAllFormulaHints,
    applyFormulaPreset,
    toggleFormulaHintColumn,
    resetAutoTitle,
    resetFontScales,
    syncSeedInput,
    copySeedToClipboard,
    toggleQuickDiagrams,
    toggleQuickWorked,
    onWorkedPlacementChange,
    showWorkedSetting,
    onPageOrderChange,
    onKeyPlacementChange,
    syncQuickDiagramsFromState,
    setCodeVisibility,
    rerollQuestion,
    toggleLockQuestion,
    applyCurriculumPreset,
    showPresetDetail,
    saveCurrentSetup,
    loadSavedSetup,
    deleteSavedSetup,
    onSavedSetupChange,
};

Object.assign(window, window._puzzleApp);

// =============================================================
// Initialisation
// =============================================================
window.addEventListener('load', async () => {
    const overlay  = document.getElementById('loading-overlay');
    const loadText = document.getElementById('loading-text');
    const loadBar  = document.getElementById('loading-progress');
    const _step = (msg, pct) => {
        if (loadText) loadText.textContent = msg;
        if (loadBar)  loadBar.style.width  = pct + '%';
    };
    try {
        _step('Restoring saved state…', 15);
        pruneExpiredSession();

        // Finish a sign-in from an email link or a Google / Microsoft redirect (?signin=… / ?signin_error=…).
        const signin = await handleSignInReturn({
            search:  window.location.search,
            replace: () => window.history.replaceState({}, '', window.location.pathname + window.location.hash),
        });
        if (signin.status !== 'none') {
            showToast(signin.message, signin.status === 'error' ? 'warning' : 'success');
        }

        // Handle Stripe Checkout return (?stripe_session=...) before restoring state
        // so renderTierUI() below reflects the newly-purchased tier immediately.
        const didCheckout = await handleCheckoutReturn();
        if (didCheckout) {
            showToast('Subscription activated — welcome to Pro!', 'success');
        } else {
            // Re-validate the stored JWT in the background so subscription
            // cancellations or renewals (processed server-side via webhooks)
            // are reflected on next page load without blocking the UI.
            refreshSession().then(() => renderTierUI()).catch(() => {});
        }

        // Honour a ?admin=<key> URL parameter for one-click admin testing.
        _checkAdminKeyParam();

        const saved = loadRawState();
        if (saved) applyStateToDOM(splitSavedTicks(saved));
        // Mirror the canonical Settings checkbox into the preview-toolbar quick toggle.
        syncQuickDiagramsFromState();
        // Build the curriculum-code switches from the saved choices.
        renderCodeVisibility();

        // Clone the Name/Class/Date strip into each problem page's header.
        // Lives once in the HTML as a <template>; we hydrate it here.
        const phrTpl = document.getElementById('page-header-right-tpl');
        if (phrTpl) {
            ['page1', 'page2', 'page3'].forEach(id => {
                const header = document.querySelector(`#${id} .page-header`);
                if (header && !header.querySelector('.page-header-right')) {
                    header.appendChild(phrTpl.content.cloneNode(true));
                }
            });
        }

        _step('Loading watermark…', 30);
        _updateWatermarkUI();

        _step('Building topic panels…', 45);
        // Restore the stage's controls (Path switch, note) before rendering topics
        _syncStageUI();
        renderTopicTogglesByStrand();
        pushHistory();
        _refreshPresetList();
        _renderSavedSetups();
        bindLockedClicks();
        setPlanHandlers({ upgrade: _handleUpgradeClick, manageBilling: _handleManageBilling });
        bindPlanDialog();
        // Generate with AI: the drafts go into the sets, so the preview re-renders and the state is saved.
        initAiDialog({ onApplied: () => { renderActivePage(); saveState(); } });
        setLockedHandler(feature => openPlanDialog({ feature }));
        renderTierUI();

        _step('Loading the PDF engine…', 50);
        await ensurePreviewPageFit(state.settings);   // the preview's page fit is the PDF's layout
        _step('Generating questions…', 65);
        generateAll();
        updatePageScales();
        updateGlobalFontScale();
        updateTitleScale();
        updatePaperSize();
        updateUI();
        updateTopicCount();
        renderOutcomes();
        adjustZoom(0); // sync zoom display with restored state

        _step('Setting up…', 90);
        setupSidebarResize();
        setupDrawerDismiss();
        setupZoomAutoFit();
        setupTablistKeys();
        // Phones/tablets: open on the worksheet, not on top of it (the drawer is one tap away).
        closeSidebarOnNarrow();
        setupSortableList(onPageOrderChange);
        setupDragAndDrop((f) => {
            if (!f.name.toLowerCase().endsWith('.json')) {
                showToast('Only .json config files are supported. Drop a file saved via Export Config.', 'error');
                return;
            }
            const r = new FileReader();
            r.onload = e => {
                try { _applyConfig(e.target.result, f.name); }
                catch { showToast('Invalid JSON — not a valid config file.', 'error'); }
            };
            r.onerror = () => showToast('Failed to read file.', 'error');
            r.readAsText(f);
        });

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') closeModal();
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') { e.preventDefault(); undo(_afterHistoryRestore); }
            if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redo(_afterHistoryRestore); }
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 's') { e.preventDefault(); downloadConfig(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); generateAll(); }
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) { e.preventDefault(); promptAdminKey(); }
        });

        _step('Ready!', 100);
        await new Promise(r => setTimeout(r, 250));
        if (overlay) overlay.style.opacity = '0';
        setTimeout(() => { if (overlay) overlay.style.display = 'none'; }, 600);

    } catch (err) {
        console.error('Init error', err);
        if (overlay) overlay.style.display = 'none';
    }
});
