// =============================================================
// ui/zoom.js — Preview zoom controls
// =============================================================
import { state, setZoom } from '../core/state.js';
import { saveState } from '../core/storage.js';

// 'user'   — state.currentZoom as set by the +/- buttons (on top of the auto-fit)
// 'page'   — the whole sheet in view
// 'actual' — the sheet at true size (100 %), overriding the auto-fit
// The readout button switches between 'page' and 'actual'. A mode, not a number,
// decides the switch, so the click always does something and survives resizes.
let _mode = 'user';
const ZOOM_MIN = 0.25, ZOOM_MAX = 2;

// When the preview pane is narrower than the paper (phones, narrow windows, or a
// wide sidebar) the page is scaled down to fit instead of being squashed: the
// worksheet keeps its true paper layout and the user's own zoom (state.currentZoom)
// is applied on top of that "fit" factor.
function _fitFactor() {
    const vp = document.querySelector('.viewport');
    const pg = document.querySelector('.page.visible') || document.querySelector('.page');
    if (!vp || !pg || !pg.offsetWidth) return 1;
    const cs = getComputedStyle(vp);
    const avail = vp.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    return pg.offsetWidth > avail ? Math.max(ZOOM_MIN, avail / pg.offsetWidth) : 1;
}

/** The zoom actually drawn: the whole-page or actual-size mode, else the user's
 *  own zoom on top of the auto-fit. The modes never write state.currentZoom, so
 *  only a zoom the user chose with +/- is ever saved. */
function _effective() {
    if (_mode === 'page') return _wholePageZoom();
    if (_mode === 'actual') return 1;
    return state.currentZoom * _fitFactor();
}

/** (Re)apply the effective zoom to every page. Safe to call any time (resize, sidebar toggle…). */
export function applyZoom() {
    const eff = _effective();
    document.querySelectorAll('.page').forEach(p => {
        p.style.transform = `scale(${eff})`;
        // transform doesn't change layout size, so trim (or extend) the margins to
        // match: no dead space when scaled down, full scroll range when scaled up.
        // Whole-page mode drops the 40 px gap below the sheet: the viewport's own
        // padding already frames it, and the gap made the page overflow by 40 px,
        // so "whole page" always showed a scrollbar.
        const w = p.offsetWidth, h = p.offsetHeight, gap = _mode === 'page' ? 0 : 40;
        p.style.marginLeft = p.style.marginRight = `${(eff - 1) * w / 2}px`;
        p.style.marginBottom = `${gap + (eff - 1) * h}px`;
    });
    const disp = document.getElementById('zoom-level');
    if (disp) disp.textContent = Math.round(eff * 100) + '%';
    // At a limit the button dims. It stays focusable, so the keyboard keeps its place.
    document.getElementById('zoom-out')?.setAttribute('aria-disabled', String(eff <= ZOOM_MIN + 0.001));
    document.getElementById('zoom-in')?.setAttribute('aria-disabled', String(eff >= ZOOM_MAX - 0.001));
}

let _resizeTimer = null;
/** Keep the fit factor current as the window, the sidebar toggle or the
 *  sidebar resize handle changes the size of the preview. */
export function setupZoomAutoFit() {
    const later = () => { clearTimeout(_resizeTimer); _resizeTimer = setTimeout(applyZoom, 80); };
    window.addEventListener('resize', later);
    const vp = document.querySelector('.viewport');
    if (vp && window.ResizeObserver) new ResizeObserver(later).observe(vp);
}

/** Effective zoom at which the whole sheet is in view (width only on phones). */
function _wholePageZoom() {
    const vp = document.querySelector('.viewport');
    const pg = document.querySelector('.page.visible') || document.querySelector('.page');
    if (!vp || !pg || !pg.offsetWidth || !pg.offsetHeight) return 1;
    const cs = getComputedStyle(vp);
    const availW = vp.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    const availH = vp.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    const byWidth = availW / pg.offsetWidth;
    const eff = window.innerWidth <= 900 ? byWidth : Math.min(byWidth, availH / pg.offsetHeight);
    return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, eff));
}

export function adjustZoom(delta) {
    // Step from what is on screen, whatever mode drew it, then go back to the
    // user's own zoom (stored relative to the auto-fit, as before).
    const target = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round((_effective() + delta) * 100) / 100));
    _mode = 'user';
    setZoom(target / _fitFactor());
    applyZoom();
    saveState();
}

export function resetZoom() {
    // If the sheet is already shown whole (e.g. a phone, where the auto-fit
    // and "whole page" coincide), go straight to actual size.
    const alreadyWhole = Math.abs(_effective() - _wholePageZoom()) < 0.01;
    _mode = (_mode === 'page' || alreadyWhole) ? 'actual' : 'page';
    applyZoom();
}
