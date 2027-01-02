// =============================================================
// ui/previewPlan.js — which questions the preview shows on each band page.
//
// The preview does not decide the page fit itself. The PDF export's own layout
// decides it (planPreviewPages in pdf/pdfExport.js), so the preview shows the
// questions the PDF prints, in the same order and with the same numbers. That
// layout needs the PDF engine and the chosen font, which load from the CDN: until
// they have loaded the preview keeps what it showed.
// =============================================================
import { state } from '../core/state.js';
import { hasFeature, FEATURE } from '../payments/access.js';
import { bandStartNumbers, planPreviewPages, preparePlanningEngine, printedPagesOf } from '../pdf/pdfExport.js';

const BANDS = ['easy', 'medium', 'hard'];

let _engine = null;        // { jsPDF, font } once the engine and the font's faces are loaded
let _loading = null;       // the pending preparePlanningEngine() promise
let _failedFont = null;    // the font whose engine could not load (not retried until it changes)
let _cache = null;         // { key, layout }: the last plan, valid while the key matches

/** Everything a page fit depends on, read after the last plan so a planned order still matches. */
function _key(cfg) {
    const layoutSettings = { ...cfg };
    for (const k of ['exportCount', 'previewSeed', 'sidebarWidth', 'currentZoom']) delete layoutSettings[k];
    return JSON.stringify([
        layoutSettings, state.generatedSets, state.stage, state.includePath, state.questionsPerSet,
        Object.keys(state.selectedTopics).filter(t => state.selectedTopics[t]),
        // The logo narrows the title, which can take a second line.
        state.headerLogo && [state.headerLogo.width, state.headerLogo.height], hasFeature(FEATURE.HEADER_LOGO),
    ]);
}

/** Every question shows, numbered as the sheet prints them (the fallback without the engine). */
function _unplanned(cfg) {
    const sets = state.generatedSets || {};
    const visible = Object.fromEntries(BANDS.map(b => [b, (sets[b] || []).length]));
    const printOrder = printedPagesOf(cfg).filter(b => BANDS.includes(b));
    return {
        visible,
        startNum: bandStartNumbers(printOrder, b => visible[b]),
        order: printOrder,
        printed: new Set(printOrder),
        runs: printedPagesOf(cfg).map(part => ({ part, pages: 1 })),
    };
}

/** Start loading the engine for this font, unless it is loaded or loading. Resolves when it has settled. */
function _startEngine(cfg, font, onReady) {
    if (!_loading) {
        _loading = preparePlanningEngine(cfg)
            .then(engine => { _engine = engine; _failedFont = null; })
            .catch(err => { console.warn('Preview page fit: the PDF engine did not load.', err); _failedFont = font; })
            .finally(() => { _loading = null; _cache = null; onReady?.(); });
    }
    return _loading;
}

/**
 * Resolves once the PDF engine and the chosen font are loaded (or have failed to load), so the
 * first preview is planned at once. Startup waits on it.
 */
export function ensurePreviewPageFit(cfg) {
    const font = cfg.font || "'Inter', sans-serif";
    if (_engine && _engine.font === font) return Promise.resolve();
    return _startEngine(cfg, font, null);
}

/**
 * The page fit for the preview as it stands.
 *   status 'ready'       → layout: { visible, startNum, printed } from the export's own layout;
 *   status 'loading'     → the engine is still loading; `onReady` is called once it has
 *                          settled (the caller re-renders then), and the preview keeps its last page;
 *   status 'unavailable' → the engine did not load; every question shows, unfitted.
 */
export function previewPageFit(cfg, onReady) {
    const font = cfg.font || "'Inter', sans-serif";
    if (!_engine || _engine.font !== font) {
        if (_failedFont === font) return { status: 'unavailable', layout: _unplanned(cfg) };
        _startEngine(cfg, font, onReady);
        return { status: 'loading' };
    }
    const key = _key(cfg);
    if (_cache && _cache.key === key) return { status: 'ready', layout: _cache.layout };
    const plan = planPreviewPages(_engine.jsPDF, cfg);
    if (!plan) return { status: 'ready', layout: _unplanned(cfg) };
    // The plan reorders the questions, so the key is read again: the next call finds it unchanged.
    _cache = { key: _key(cfg), layout: plan };
    return { status: 'ready', layout: _cache.layout };
}
