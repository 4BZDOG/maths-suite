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
    return pg.offsetWidth > avail ? Math.max(0.25, avail / pg.offsetWidth) : 1;
}

/** (Re)apply the effective zoom to every page. Safe to call any time (resize, sidebar toggle…). */
export function applyZoom() {
    if (_mode === 'page') state.currentZoom = _wholePageZoom();
    else if (_mode === 'actual') state.currentZoom = 1 / _fitFactor();
    const eff = state.currentZoom * _fitFactor();
    document.querySelectorAll('.page').forEach(p => {
        p.style.transform = `scale(${eff})`;
        // transform doesn't change layout size, so trim (or extend) the margins to
        // match: no dead space when scaled down, full scroll range when scaled up.
        const w = p.offsetWidth, h = p.offsetHeight;
        p.style.marginLeft = p.style.marginRight = `${(eff - 1) * w / 2}px`;
        p.style.marginBottom = `${40 + (eff - 1) * h}px`;
    });
    const disp = document.getElementById('zoom-level');
    if (disp) disp.textContent = Math.round(eff * 100) + '%';
}

let _resizeTimer = null;
/** Keep the fit factor current as the window (or sidebar) changes size. */
export function setupZoomAutoFit() {
    window.addEventListener('resize', () => {
        clearTimeout(_resizeTimer);
        _resizeTimer = setTimeout(applyZoom, 80);
    });
}

function _wholePageZoom() {
    const vp = document.querySelector('.viewport');
    const pg = document.querySelector('.page.visible') || document.querySelector('.page');
    if (!vp || !pg || !pg.offsetWidth || !pg.offsetHeight) return 1;
    const cs = getComputedStyle(vp);
    const availW = vp.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    const availH = vp.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    const byWidth = availW / pg.offsetWidth;
    // Phones: fit the width only so the sheet stays legible and scrolls.
    const eff = window.innerWidth <= 900 ? byWidth : Math.min(byWidth, availH / pg.offsetHeight);
    // state.currentZoom is applied on top of the automatic fit factor.
    return Math.max(0.25, Math.min(2, eff)) / _fitFactor();
}

export function adjustZoom(delta) {
    _mode = 'user';
    setZoom(state.currentZoom + delta);
    applyZoom();
    saveState();
}

export function resetZoom() {
    // If the sheet is already shown whole (e.g. a phone, where the auto-fit
    // and "whole page" coincide), go straight to actual size.
    const alreadyWhole = Math.abs(state.currentZoom - _wholePageZoom()) < 0.01;
    if (_mode === 'page' || alreadyWhole) {
        _mode = 'actual';
        setZoom(1);      // what is remembered for next time is the normal default
        saveState();
    } else {
        _mode = 'page';
    }
    applyZoom();
}
