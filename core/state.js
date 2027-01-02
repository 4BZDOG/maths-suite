// =============================================================
// core/state.js — Single source of truth for all app state
// =============================================================

// Derived from the generator's topic registry (generators/topics/index.js) so the two
// can never drift out of sync when new topics are added.
import { ALL_SUBTOPICS, SUB_OPS } from '../generators/mathsQuestionGen.js';
export { ALL_SUBTOPICS, SUB_OPS };
import { STAGE_OUTCOMES } from './outcomes.js';
export { STAGE_OUTCOMES };
import { defaultSubOpKeys } from '../generators/subOps.js';
import { isKnownStage } from './stages.js';
import { validSharedTicks } from './courseTicks.js';
import { DEFAULT_COURSE, validCourse, isKnownCourse } from './senior.js';

/** Where the worked-answers copy can go (settings.workedPlacement). */
export const WORKED_PLACEMENTS = ['each', 'end', 'file', 'end-file'];

/** Where the answer keys go (settings.keyPlacement): inside each set, or one separate PDF. */
export const KEY_PLACEMENTS = ['each', 'file'];

// Canonical topic → DOM-id slug. Every element id derived from a topic name
// ('topic-…', 'subop-…', 'subs-…', 'outcomes-for-…') MUST go through this —
// a divergent copy of the regex silently breaks state restore and undo/redo
// for topics with punctuation (e.g. 'Ratios & Rates').
export function topicSlug(t) {
    return t.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '');
}
export function subOpDomId(t, opKey) {
    return 'subop-' + topicSlug(t) + '-' + opKey;
}

// Formula-sheet group ids — single source for syncSettingsFromDOM and
// applyStateToDOM (the two previously held separate copies that had to match).
export const FORMULA_GROUPS = ['area-perimeter', 'pythagoras', 'circles', 'simple-interest', 'compound-interest', 'mean-median', 'volume', 'surface-area', 'trigonometry', 'probability', 'iqr'];

export const state = {
    // Which subtopics are enabled for generation (includes Stage 5-only topics, defaulting true)
    // Defaults follow the NESA focus-area structure. Topics omitted here render
    // unselected; the user enables them per stage in the selector.
    selectedTopics: {
        // Number and Algebra
        'Integers': true,
        'Decimals': true,
        'Rounding': true,
        'Fractions': true,
        'Percentages': true,
        'Ratios & Rates': true,
        'Algebra': true,
        'Equations': true,
        'Linear Relationships': true,
        // Measurement and Space
        'Length': true,
        'Area': true,
        'Properties of Geometrical Figures': true,
        "Pythagoras' Theorem": true,
        // Statistics and Probability
        'Statistics': true,
        'Probability': true,
    },

    // Granular sub-operation selection per topic (null entry or missing = all enabled)
    selectedSubOps: {},

    // Active NESA stage: one of STAGE_IDS (core/stages.js)
    stage: 'Stage 4',

    // Stage 6 course (core/senior.js); only used while Stage 6 is selected
    course: DEFAULT_COURSE,
    sharedTicks: {},              // each course's ticks for topics that two courses list (core/courseTicks.js)
    leftStage: null,              // what a visit to a stage with no questions gives back: setStage() in main.js

    // Whether to include Stage 5 Path content (extends Core; 2022 syllabus naming)
    includePath: false,

    // Outcome filter: keyed by NESA outcome code, true = selected for generation filter.
    // Empty (all false) means no filter — all selected topics are used.
    selectedOutcomes: {},

    // Pages per difficulty level (1 or 2); questions are generated to fill these pages
    questionsPerSet: 1,

    // Generated question sets (arrays of {id,topic,difficulty,clue,answer,answerDisplay,notes})
    generatedSets: { easy: [], medium: [], hard: [] },

    // UI navigation
    activePage: 1,
    currentZoom: 1,

    // Watermark
    watermarkSrc: '',
    headerLogo: null,      // { src, format, width, height }: the school logo in the page header

    // Settings (mirrors sidebar controls)
    settings: {
        theme:           'light',
        title:           'Maths quiz',
        sub:             'Stage 4 review',
        titleAutoValue:  '',   // last automatic title written (core/autoTitle.js)
        subAutoValue:    '',   // last automatic subtitle written
        font:            "'Inter', sans-serif",
        globalFontScale: 1,
        scales:          { easy: 1, medium: 1, hard: 1, key: 1 },
        titleScale:      1,
        paperSize:       'a4',
        questionDensity: 'compact', // 'compact' (as many as fit) | 'standard' (max 6 per page), core/density.js
        blankPageMode:   'off',   // 'off' | 'odd' (pad odd sets) | 'always' — back-to-back printing
        // Where the worked-answers copy goes when opts.worked is on: 'each' (inside each
        // set, at its place in pageOrder), 'end' (after all the sets), 'file' (a separate
        // PDF) or 'end-file' (both). Output → Answers → Worked answers.
        workedPlacement: 'each',
        // Where the answer keys go: 'each' (in each set, at its place in pageOrder) or 'file'
        // (a separate PDF, one key per sheet, matched to its sheet by worksheet ID). Pro-gated
        // with bulk export through effectiveKeyPlacement() (pdf/pdfExport.js).
        keyPlacement: 'each',
        copiesInTurn:    false,   // true → several worksheets with copies print 1, 2, 3, 1, 2, 3 instead of 1, 1, 2, 2, 3, 3
        blankPageEmpty:  false,   // true → duplex padding pages carry no "intentionally left blank" line
        showAnswerKey:   true,
        showExportId:    true,
        showMarks:       true,   // Stage 6 mark labels on the student sheet
        showBandGuide:   true,   // the grade or band guide at the foot of each question page
        guidelinesPdf:   false,  // Stage 6: marking guidelines as a PDF of their own
        showTopic:             false,
        // Curriculum code switches: { [systemId]: { worksheet, sidebar } }.
        // A missing choice is on (core/codeSystems.js). `nesaMode` is the
        // old single NESA switch, kept so saved configs still read.
        codeVisibility:        {},
        nesaMode:              true,
        psShowOutcomesHeader:  false,
        psShowOutcomeChips:    false,
        keyShowWorked:         false,
        showFormulaSheet:      false,
        cols:                  2,
        wmOpacity:       0.15,
        showCues:        true,   // Formulas & Hints: concept and constraint cues (core/semanticMarkup.js)
        showFormulas: {
            'area-perimeter': { easy: true, medium: false, hard: false },
            'pythagoras': { easy: false, medium: false, hard: false },
            'circles': { easy: false, medium: false, hard: false },
            'simple-interest': { easy: false, medium: false, hard: false },
            'compound-interest': { easy: false, medium: false, hard: false },
            'volume': { easy: false, medium: false, hard: false },
            'surface-area': { easy: false, medium: false, hard: false },
            'trigonometry': { easy: false, medium: false, hard: false },
            'probability': { easy: false, medium: false, hard: false },
            'iqr': { easy: false, medium: false, hard: false }
        },
        opts:            { easy: true, medium: true, hard: true, key: true, blank: false, worked: false },
        // 'worked' is the worked-answers teacher copy: the question pages again with the working filled in.
        pageOrder:       ['easy', 'medium', 'hard', 'blank', 'key', 'worked'],
        // Blank working page (opts.blank): ruled lines or a 5 mm grid, one or two columns.
        blankWorkPattern: 'lines',
        blankWorkLayout:  'full',
        sidebarWidth:    '480px',
        exportCount:     0,
        previewSeed:     null,
    },
};

// ---- Mutation helpers ----------------------------------------

export function setGeneratedSets(sets) {
    state.generatedSets = sets;
}

export function setActivePage(n) {
    state.activePage = n;
}

export function setZoom(z) {
    // Relative to the auto-fit factor (ui/zoom.js), so on a narrow pane a
    // 100 %-on-screen zoom is > 2; ui/zoom.js clamps what is SHOWN to 25–200 %.
    state.currentZoom = Math.max(0.25, Math.min(8, z));
}

export function setWatermark(src) {
    state.watermarkSrc = src;
}

export function updateSetting(key, value) {
    state.settings[key] = value;
}

// ---- DOM sync helpers ----------------------------------------
export function syncSettingsFromDOM() {
    const getVal = (id, def) => { const el = document.getElementById(id); return el ? el.value : def; };
    const getChk = (id, def) => { const el = document.getElementById(id); return el ? el.checked : def; };

    const s = state.settings;
    s.theme          = document.body.getAttribute('data-theme') || 'light';
    s.title          = getVal('titleInput', s.title);
    s.sub            = getVal('subInput', s.sub);
    s.font           = getVal('fontSelect', s.font);
    s.globalFontScale= parseFloat(getVal('globalFontScale', s.globalFontScale));
    s.scales = {
        easy:   parseFloat(getVal('scaleEasyFont',   s.scales.easy)),
        medium: parseFloat(getVal('scaleMediumFont', s.scales.medium)),
        hard:   parseFloat(getVal('scaleHardFont',   s.scales.hard)),
        key:    parseFloat(getVal('scaleKeyFont',    s.scales.key)),
    };
    s.titleScale     = parseFloat(getVal('titleScale', s.titleScale));
    s.paperSize      = getVal('paperSize', s.paperSize);
    s.blankPageMode  = getVal('blankPageMode', s.blankPageMode);
    // "Off" in the Worked Answers select only turns the copy off; the last place stays.
    const wp = getVal('workedPlacement', s.workedPlacement);
    if (WORKED_PLACEMENTS.includes(wp)) s.workedPlacement = wp;
    const kp = getVal('keyPlacement', s.keyPlacement);
    if (KEY_PLACEMENTS.includes(kp)) s.keyPlacement = kp;
    s.copiesInTurn   = getChk('copiesInTurn', s.copiesInTurn);
    s.blankPageEmpty = getChk('blankPageEmpty', s.blankPageEmpty);
    s.blankWorkPattern = getVal('blankWorkPattern', s.blankWorkPattern);
    s.blankWorkLayout  = getVal('blankWorkLayout',  s.blankWorkLayout);
    s.showAnswerKey  = getChk('showAnswerKey', s.showAnswerKey);
    s.showExportId   = getChk('showExportId', s.showExportId);
    s.showMarks      = getChk('showMarks', s.showMarks);
    s.showBandGuide  = getChk('showBandGuide', s.showBandGuide);
    s.guidelinesPdf  = getChk('guidelinesPdf', s.guidelinesPdf);
    s.showTopic             = getChk('psShowTopic',            s.showTopic);
    // Curriculum code switches: one checkbox per system and scope (rows built by renderCodeVisibility in main.js)
    const codeSwitches = document.querySelectorAll('input[data-code-system]');
    if (codeSwitches.length) {
        const cv = {};
        codeSwitches.forEach(el => { (cv[el.dataset.codeSystem] ??= {})[el.dataset.scope] = el.checked; });
        s.codeVisibility = cv;
    }
    s.psShowOutcomesHeader  = getChk('psShowOutcomesHeader',   s.psShowOutcomesHeader);
    s.psShowOutcomeChips    = getChk('psShowOutcomeChips',     s.psShowOutcomeChips);
    s.keyShowWorked         = getChk('keyShowWorked',          s.keyShowWorked);
    s.showCues              = getChk('showCues',               s.showCues);
    s.showFormulaSheet      = getChk('showFormulaSheet',       s.showFormulaSheet);
    s.showDiagrams          = getChk('psShowDiagrams',         s.showDiagrams);
    s.cols                  = parseInt(getVal('psCols', s.cols), 10);
    s.questionDensity       = getVal('psDensity', s.questionDensity);
    s.wmOpacity      = parseFloat(
        document.documentElement.style.getPropertyValue('--wm-opacity') || s.wmOpacity
    );
    s.opts = {
        easy:   getChk('sel-easy',   s.opts.easy),
        medium: getChk('sel-medium', s.opts.medium),
        hard:   getChk('sel-hard',   s.opts.hard),
        key:    getChk('sel-key',    s.opts.key),
        blank:  getChk('sel-blank',  s.opts.blank),
        // One setting: Off under Answers means no worked copy, any other placement means one.
        worked: getVal('workedPlacement', s.opts.worked ? 'each' : 'off') !== 'off',
    };

    // Sync formulas
    FORMULA_GROUPS.forEach(g => {
        if (!s.showFormulas[g]) s.showFormulas[g] = {};
        s.showFormulas[g].easy   = getChk(`form-${g}-easy`,   s.showFormulas[g].easy);
        s.showFormulas[g].medium = getChk(`form-${g}-medium`, s.showFormulas[g].medium);
        s.showFormulas[g].hard   = getChk(`form-${g}-hard`,   s.showFormulas[g].hard);
    });

    const pol = document.querySelectorAll('#page-order-list .sortable-item');
    if (pol.length) s.pageOrder = Array.from(pol).map(el => el.dataset.page);
    s.sidebarWidth = document.documentElement.style.getPropertyValue('--sidebar-width') || s.sidebarWidth;

    // Sync stage and includePath
    const stageEl = document.querySelector('input[name="stage-selector"]:checked');
    if (stageEl) state.stage = stageEl.value;
    const pathEl = document.getElementById('include-path-toggle');
    if (pathEl) state.includePath = pathEl.checked;

    // Sync selectedTopics from checkboxes
    ALL_SUBTOPICS.forEach(t => {
        const el = document.getElementById('topic-' + topicSlug(t));
        if (el) state.selectedTopics[t] = el.checked;
    });

    // Sync selectedSubOps from checkboxes. A list is stored only when it differs
    // from the stage's default (the default is "nothing saved"), so defaults
    // stay defaults. A topic not on screen keeps its saved selection.
    ALL_SUBTOPICS.forEach(t => {
        const ops = SUB_OPS[t];
        if (!ops) return;
        const rendered = ops.filter(op => document.getElementById(subOpDomId(t, op.key)));
        if (rendered.length === 0) return;
        const enabled = rendered
            .filter(op => document.getElementById(subOpDomId(t, op.key)).checked)
            .map(op => op.key);
        const defaults = defaultSubOpKeys(t, state.stage, state.includePath);
        const isDefault = enabled.length === defaults.length && defaults.every(k => enabled.includes(k));
        if (isDefault) delete state.selectedSubOps[t];
        else state.selectedSubOps[t] = enabled;
    });

    // The Stage 6 course is set by setCourse() in main.js, not read back from its
    // radios: they are redrawn from state, so reading them could undo a load.

    // Selected outcomes are synced purely through toggleOutcomeFilter in main.js
    // to avoid issues with duplicated checkboxes across topic accordions.

    // Sync pagesPerDifficulty (stored as questionsPerSet, value is 1 or 2)
    const qps = document.getElementById('questionsPerSet');
    if (qps) state.questionsPerSet = Math.min(2, Math.max(1, parseInt(qps.value, 10) || 1));
}

export function applyStateToDOM(s) {
    const setVal = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined) el.value = val; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined) el.checked = val; };

    // Restore stage + includePath
    if (isKnownStage(s.stage)) {
        state.stage = s.stage;
        const radio = document.querySelector(`input[name="stage-selector"][value="${s.stage}"]`);
        if (radio) radio.checked = true;
    }
    if (s.course !== undefined) state.course = validCourse(s.course);
    if (s.sharedTicks !== undefined) state.sharedTicks = validSharedTicks(s.sharedTicks);
    state.leftStage = isKnownStage(s.leftStage?.stage)
        ? { stage: s.leftStage.stage, includePath: !!s.leftStage.includePath, outcomes: { ...s.leftStage.outcomes } } : null;
    if (s.includePath !== undefined) {
        state.includePath = !!s.includePath;
        const pathEl = document.getElementById('include-path-toggle');
        if (pathEl) pathEl.checked = state.includePath;
    }

    // Restore selectedTopics
    if (s.selectedTopics) {
        Object.assign(state.selectedTopics, s.selectedTopics);
        ALL_SUBTOPICS.forEach(t => {
            const el = document.getElementById('topic-' + topicSlug(t));
            if (el) el.checked = state.selectedTopics[t] !== false;
        });
    }

    // Restore selectedSubOps
    if (s.selectedSubOps) {
        state.selectedSubOps = { ...s.selectedSubOps };
        ALL_SUBTOPICS.forEach(t => {
            const ops = SUB_OPS[t];
            if (!ops) return;
            // Saved list, else the stage default (Stage 4 review ops start unticked)
            const effective = state.selectedSubOps[t] ?? defaultSubOpKeys(t, state.stage, state.includePath);
            ops.forEach(op => {
                const el = document.getElementById(subOpDomId(t, op.key));
                if (el) el.checked = effective.includes(op.key);
            });
        });
    }

    if (s.questionsPerSet !== undefined) {
        // Legacy: old saves stored a question count (5-30); treat only exact 1/2 as valid page counts
        const rawVal = parseInt(s.questionsPerSet, 10);
        state.questionsPerSet = (rawVal === 1 || rawVal === 2) ? rawVal : 1;
        setVal('questionsPerSet', state.questionsPerSet);
    }

    if (s.generatedSets) state.generatedSets = s.generatedSets;

    // Restore selectedOutcomes (checkbox elements may not exist yet; renderOutcomes() re-applies).
    // Only codes that still exist: a retired code (e.g. MA4-TIM-C-01) has no checkbox
    // to untick, so keeping it would filter out every topic.
    // The saved filter replaces the one on screen, so a loaded config never keeps an old filter.
    if (s.selectedOutcomes) {
        Object.keys(state.selectedOutcomes).forEach(k => { delete state.selectedOutcomes[k]; });
        const known = new Set(Object.values(STAGE_OUTCOMES).flatMap(st => st.outcomes.map(o => o.code)));
        for (const [code, on] of Object.entries(s.selectedOutcomes)) {
            if (known.has(code)) state.selectedOutcomes[code] = on;
        }
    }

    // Restore watermark
    const wSrc = s.watermarkSrc || s.settings?.watermarkSrc;
    if (wSrc !== undefined) state.watermarkSrc = wSrc;
    if (s.headerLogo !== undefined) state.headerLogo = isLogo(s.headerLogo) ? s.headerLogo : null;

    // Merge settings
    if (s.settings || s) {
        const src = s.settings || s;
        Object.assign(state.settings, src);
        if (src.scales) Object.assign(state.settings.scales, src.scales);
        if (src.opts)   Object.assign(state.settings.opts, src.opts);
        // Legacy: map old puzzle-page opts
        if (src.opts?.ps !== undefined && state.settings.opts.easy === undefined) {
            state.settings.opts.easy = state.settings.opts.medium = state.settings.opts.hard = true;
        }
        if (state.settings.pageOrder) {
            // migrate old page names
            const validPages = ['easy','medium','hard','blank','key','worked'];
            const migrated = state.settings.pageOrder
                .map(p => ({ ps:'easy', ws:'medium', cw:'hard', scr:null, notes:'easy' }[p] || p))
                .filter((p, i, a) => p && validPages.includes(p) && a.indexOf(p) === i);
            // Keep the order the user dragged to (a reload used to reset it to the
            // canonical order). Pages missing from a saved list are added: the
            // working page before the key, the rest at the end.
            for (const p of validPages) {
                if (migrated.includes(p)) continue;
                const k = migrated.indexOf('key');
                if (p === 'blank' && k >= 0) migrated.splice(k, 0, p);
                else migrated.push(p);
            }
            state.settings.pageOrder = migrated.length ? migrated : validPages.slice();
        }
    }

    const cfg = state.settings;

    if (cfg.theme) {
        document.body.setAttribute('data-theme', cfg.theme);
        const bd = document.getElementById('btn-dark');
        if (bd) bd.innerHTML = cfg.theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }

    setVal('titleInput',      cfg.title);
    setVal('subInput',        cfg.sub);
    setVal('fontSelect',      cfg.font);
    setVal('globalFontScale', cfg.globalFontScale);

    if (cfg.scales) {
        setVal('scaleEasyFont',   cfg.scales.easy);
        setVal('scaleMediumFont', cfg.scales.medium);
        setVal('scaleHardFont',   cfg.scales.hard);
        setVal('scaleKeyFont',    cfg.scales.key);
    }

    setVal('titleScale',  cfg.titleScale);
    setVal('paperSize',   cfg.paperSize);
    setVal('blankPageMode', cfg.blankPageMode || 'off');
    if (!WORKED_PLACEMENTS.includes(cfg.workedPlacement)) cfg.workedPlacement = 'each';
    if (!KEY_PLACEMENTS.includes(cfg.keyPlacement)) cfg.keyPlacement = 'each';
    setVal('keyPlacement', cfg.keyPlacement);
    setVal('workedPlacement', cfg.opts?.worked ? cfg.workedPlacement : 'off');
    setChk('copiesInTurn', cfg.copiesInTurn);
    setChk('blankPageEmpty', cfg.blankPageEmpty);
    setChk('showAnswerKey', cfg.showAnswerKey);
    setChk('showExportId',  cfg.showExportId);
    setChk('showMarks',     cfg.showMarks !== false);
    setChk('showBandGuide', cfg.showBandGuide !== false);
    setChk('guidelinesPdf', cfg.guidelinesPdf === true);

    if (cfg.showFormulas) {
        FORMULA_GROUPS.forEach(g => {
            if (cfg.showFormulas[g]) {
                setChk(`form-${g}-easy`,   cfg.showFormulas[g].easy);
                setChk(`form-${g}-medium`, cfg.showFormulas[g].medium);
                setChk(`form-${g}-hard`,   cfg.showFormulas[g].hard);
            }
        });
    }
    setChk('psShowTopic',           cfg.showTopic);
    document.querySelectorAll('input[data-code-system]').forEach(el => {
        const v = cfg.codeVisibility?.[el.dataset.codeSystem]?.[el.dataset.scope];
        if (typeof v === 'boolean') el.checked = v;
    });
    setChk('psShowOutcomesHeader',  cfg.psShowOutcomesHeader);
    setChk('psShowOutcomeChips',    cfg.psShowOutcomeChips);
    setChk('keyShowWorked',         cfg.keyShowWorked);
    setChk('showCues',              cfg.showCues !== false);
    setChk('showFormulaSheet',      cfg.showFormulaSheet);
    setChk('psShowDiagrams',        cfg.showDiagrams);
    setVal('psCols',                cfg.cols);
    setVal('psDensity',             cfg.questionDensity || 'compact');

    if (cfg.wmOpacity !== undefined) {
        document.documentElement.style.setProperty('--wm-opacity', cfg.wmOpacity);
        const slider = document.getElementById('wmOpacity');
        if (slider) slider.value = cfg.wmOpacity;
        const disp = document.getElementById('wmOpacityVal');
        if (disp) disp.innerText = parseFloat(cfg.wmOpacity).toFixed(2);
    }

    if (cfg.opts) {
        // Ensure all difficulty-page opts exist (default true if key is absent from a saved state)
        cfg.opts.easy   = cfg.opts.easy   ?? true;
        cfg.opts.medium = cfg.opts.medium ?? true;
        cfg.opts.hard   = cfg.opts.hard   ?? true;
        cfg.opts.key    = cfg.opts.key    ?? true;
        cfg.opts.blank  = cfg.opts.blank  ?? false;   // saved states from before the working page
        cfg.opts.worked = cfg.opts.worked ?? false;   // saved states from before the worked copy
        setChk('sel-easy',   cfg.opts.easy);
        setChk('sel-medium', cfg.opts.medium);
        setChk('sel-hard',   cfg.opts.hard);
        setChk('sel-key',    cfg.opts.key);
        setChk('sel-blank',  cfg.opts.blank);
    }
    setVal('blankWorkPattern', cfg.blankWorkPattern);
    setVal('blankWorkLayout',  cfg.blankWorkLayout);

    if (cfg.pageOrder && cfg.pageOrder.length > 0) {
        const list = document.getElementById('page-order-list');
        if (list) {
            const itemMap = {};
            Array.from(list.children).forEach(el => { itemMap[el.dataset.page] = el; });
            list.innerHTML = '';
            cfg.pageOrder.forEach(page => { if (itemMap[page]) list.appendChild(itemMap[page]); });
            Object.keys(itemMap).forEach(page => {
                if (!cfg.pageOrder.includes(page)) list.appendChild(itemMap[page]);
            });
        }
    }

    // '420px' was the old default. A saved copy of it must not pin the sheet to the old width.
    if (cfg.sidebarWidth && cfg.sidebarWidth !== '420px') {
        document.documentElement.style.setProperty('--sidebar-width', cfg.sidebarWidth);
    }

    if (s.zoom !== undefined || cfg.zoom !== undefined) {
        const z = s.zoom ?? cfg.zoom;
        state.currentZoom = Math.max(0.25, Math.min(8, parseFloat(z) || 1));
        document.querySelectorAll('.page').forEach(p => {
            p.style.transform = `scale(${state.currentZoom})`;
        });
    }
}

// ---- Imported-config sanitisation ----------------------------
// Imported .json files are the one untrusted input path into state (shared
// between teachers, drag-dropped). applyStateToDOM() merges whatever it gets,
// so unknown keys must be stripped BEFORE the merge, and the watermark must
// be an image data URL. Pure function (no DOM) so it is unit-testable.

const IMPORT_TOP_KEYS = [
    'settings', 'selectedTopics', 'selectedSubOps', 'selectedOutcomes',
    'stage', 'course', 'includePath', 'questionsPerSet', 'watermarkSrc', 'headerLogo', 'zoom',
];
// showDiagrams/zoom are written by handlers rather than seeded in defaults,
// so they aren't in Object.keys(state.settings) and need listing explicitly.
const IMPORT_SETTINGS_EXTRA_KEYS = ['showDiagrams', 'zoom', 'watermarkSrc'];

/** A header logo as the app saves it: a redrawn PNG or JPEG and its size. */
export function isLogo(v) {
    return !!v && typeof v.src === 'string' && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v.src)
        && (v.format === 'PNG' || v.format === 'JPEG') && v.width > 0 && v.height > 0;
}

function _isSafeWatermark(v) {
    return typeof v === 'string' && (v === '' || v.startsWith('data:image/'));
}

/**
 * Returns a copy of an imported config containing only known keys, with the
 * watermark validated. Returns null when the input is not a plain object.
 * Legacy flat configs (settings keys at the top level, pre-`settings` nesting)
 * are normalised into { settings: {...} } so applyStateToDOM's flat-merge
 * branch never runs on unfiltered input.
 */
export function sanitizeImportedState(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const knownSettings = new Set([...Object.keys(state.settings), ...IMPORT_SETTINGS_EXTRA_KEYS]);
    const pickSettings = (src) => {
        const clean = {};
        for (const [k, v] of Object.entries(src)) {
            if (knownSettings.has(k)) clean[k] = v;
        }
        return clean;
    };

    const out = {};
    for (const k of IMPORT_TOP_KEYS) {
        if (parsed[k] !== undefined) out[k] = parsed[k];
    }
    out.settings = (out.settings && typeof out.settings === 'object' && !Array.isArray(out.settings))
        ? pickSettings(out.settings)
        : pickSettings(parsed); // legacy flat config

    if (out.stage !== undefined && !isKnownStage(out.stage)) delete out.stage;
    if (out.course !== undefined && !isKnownCourse(out.course)) delete out.course;
    if (out.watermarkSrc !== undefined && !_isSafeWatermark(out.watermarkSrc)) delete out.watermarkSrc;
    if (out.headerLogo !== undefined && out.headerLogo !== null && !isLogo(out.headerLogo)) delete out.headerLogo;
    if (out.settings.watermarkSrc !== undefined && !_isSafeWatermark(out.settings.watermarkSrc)) {
        delete out.settings.watermarkSrc;
    }
    return out;
}
