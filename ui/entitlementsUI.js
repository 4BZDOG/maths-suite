// =============================================================
// ui/entitlementsUI.js — Grey out paid controls and explain them
//
// Any element with data-feature="<FEATURE key>" follows the entitlements
// config (payments/config.js, FEATURE_MIN_TIER). For a feature this session
// does not have:
//   - a control gets .is-locked and aria-disabled, and its tooltip names the plan;
//   - an <option> is disabled;
//   - an element with data-teaser (an upsell row) is shown, and it can be
//     reached by keyboard;
//   - an element with data-pro-badge (a PRO pill) is shown.
// For a feature the session has, those are reversed: teasers and badges are
// hidden and controls are enabled. Clicking or pressing Enter or Space on a
// locked control shows the lock message. Nothing here names a tier, so moving a
// feature between Free and Pro needs no change in this file.
// =============================================================
import { hasFeature, lockedMessage } from '../payments/access.js';
import { showToast } from './toast.js';

const LOCK_CLASS = 'is-locked';
const LOCKED_SELECTOR = `.${LOCK_CLASS}[data-feature]`;
let _clicksBound = false;
let _onLocked = null;

/**
 * What a press on a locked control does: main.js opens Plan and usage at that
 * feature. Without a handler it shows the lock message.
 * @param {(featureKey:string) => void} fn
 */
export function setLockedHandler(fn) { _onLocked = fn; }

/**
 * Apply the current session's entitlements to every data-feature element.
 * Safe to call again whenever the tier or overrides change.
 * @param {ParentNode} [root=document]
 */
export function applyEntitlements(root = document) {
    for (const el of root.querySelectorAll('[data-feature]')) {
        const key      = el.dataset.feature;
        const locked   = !hasFeature(key);
        const isBadge  = el.hasAttribute('data-pro-badge');
        const isTeaser = el.hasAttribute('data-teaser');

        if (isBadge || isTeaser) el.style.display = locked ? '' : 'none';
        if (isBadge) continue;

        if (el.tagName === 'OPTION') { el.disabled = locked; continue; }
        // A locked number or text field keeps its value but cannot be typed in.
        if (el.tagName === 'INPUT') el.readOnly = locked;

        // Keep the tooltip the markup gave, and restore it when the feature unlocks.
        if (!('origTitle' in el.dataset)) el.dataset.origTitle = el.getAttribute('title') ?? '';
        el.classList.toggle(LOCK_CLASS, locked);
        if (locked) {
            el.setAttribute('aria-disabled', 'true');
            el.title = lockedMessage(key);
            if (isTeaser) { el.setAttribute('role', 'button'); el.tabIndex = 0; }
        } else {
            el.removeAttribute('aria-disabled');
            if (el.dataset.origTitle) el.title = el.dataset.origTitle;
            else el.removeAttribute('title');
            if (isTeaser) { el.removeAttribute('role'); el.removeAttribute('tabindex'); }
        }
    }
}

/**
 * Make a click or Enter / Space on a locked control show the lock message.
 * Bound once; later calls do nothing.
 */
export function bindLockedClicks() {
    if (_clicksBound) return;
    _clicksBound = true;

    const explain = el => {
        if (_onLocked) _onLocked(el.dataset.feature);
        else showToast(lockedMessage(el.dataset.feature), 'info');
    };
    const lockedFrom = target =>
        (target instanceof Element) ? target.closest(LOCKED_SELECTOR) : null;

    document.addEventListener('click', e => {
        const el = lockedFrom(e.target);
        if (!el) return;
        e.preventDefault();
        explain(el);
    });
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = lockedFrom(e.target);
        if (!el) return;
        e.preventDefault();
        explain(el);
    });
}
