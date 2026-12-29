// =============================================================
// ui/planDashboard.js — Usage meter (sidebar), plan pill (brand band) and the
// "Plan and usage" dialog
//
// Three views of one usage model (payments/usage.js usageView()):
//   - #plan-pill      the plan name in the brand band; opens the dialog
//   - #usage-dock     the meter above Export PDF: worksheets used this month and week, and
//                     what this export will use drawn on the same sheets (hatched)
//   - #plan-dialog    a <dialog>: this month's and this week's worksheets, the plan
//                     table (Free and Pro, from the entitlements config), the
//                     upgrade or billing button, and the account card
//
// Stripe hooks are passed in by main.js (setPlanHandlers), so this file never
// starts a checkout itself and payments/stripe.js stays the one place that does.
// All text is set with textContent; nothing here comes from the network as HTML.
// =============================================================
import { TIER, COPY_ALLOWANCE, SAME_COPIES, PRICING, AI_CONFIG } from '../payments/config.js';
import { proPlanOptions } from '../payments/plans.js';
import { featureComparison } from '../payments/access.js';
import { formatResetDate } from '../payments/copies.js';
import {
    meterSentence, meterSheets, monthName, worksheets, yearlySaving,
    readDockCollapsed, writeDockCollapsed, copiesLeftText, DOCK_PREF_KEY,
} from '../payments/usage.js';

let _handlers = { upgrade: null, manageBilling: null };
let _interval = 'monthly';
let _lastView = null;
let _lastTier = TIER.FREE;

/** main.js passes the Stripe actions: upgrade(btn, interval), manageBilling(btn). */
export function setPlanHandlers(handlers) {
    _handlers = { ..._handlers, ...handlers };
}

const PLAN_NAMES = { [TIER.FREE]: 'Free', [TIER.PRO]: 'Pro', [TIER.ADMIN]: 'Admin' };

function _el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
}

/** "Two-Page Mode" → "Two-page mode"; words in capitals (CSV, PDF) stay. */
export function sentenceCase(label) {
    return label.split(' ').map((w, i) => {
        if (i === 0 || /^[A-Z0-9]{2,}$/.test(w)) return w;
        return w.toLowerCase();
    }).join(' ').replace(/-([A-Z])(?=[a-z])/g, (_, c) => `-${c.toLowerCase()}`);
}

// How each paid feature reads in a sentence ("Pro adds …"). A feature missing
// here falls back to its label, so a new paid feature still shows.
const FEATURE_PHRASE = {
    custom_font:      'your choice of font',
    two_page_mode:    'two pages per difficulty',
    curriculum_presets: 'every curriculum preset',
    saved_setups:       'more saved setups',
    bulk_export:      'many different worksheets in one export',
    same_copies:      'class copies of one worksheet',
};
// Paid features left out of the plan table and the offer: AI generation while it is
// switched off (AI_CONFIG.enabled in payments/config.js). Every other feature follows FEATURE_MIN_TIER: one on Free is not listed
// as a Pro extra, and moving it to Pro lists it here and in the offer.
const NOT_LISTED = AI_CONFIG.enabled ? new Set() : new Set(['ai_generation']);

/** The paid features worth naming to a Free user, in config order. */
export function proFeatures() {
    return featureComparison().filter(f => f.minTier !== TIER.FREE && !NOT_LISTED.has(f.key));
}

/** "a, b and c" */
function _list(items) {
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

/** The offer under the Free meter: what Pro adds, in one sentence. */
export function proOfferText() {
    const p = COPY_ALLOWANCE[TIER.PRO];
    const extras = proFeatures().map(f => FEATURE_PHRASE[f.key] ?? sentenceCase(f.label).toLowerCase());
    return `Pro gives you ${p.week} worksheets a week and ${p.month} a month${extras.length ? `, ${_list(extras)}` : ''}.`;
}

/** Play a one-off animation class on an element, from its start even when it is already playing. */
function _play(el, cls, delay = 0) {
    el.classList.remove(cls);
    void el.offsetWidth;   // restart the animation
    el.style.animationDelay = `${delay}ms`;
    el.classList.add(cls);
    el.addEventListener('animationend', () => { el.classList.remove(cls); el.style.animationDelay = ''; }, { once: true });
}

/**
 * Draw a meter into `host`: a row of little sheets that fill from the foot. Used is solid, this
 * export is hatched, the rest is blank paper. An export past the limit is drawn in the danger
 * colour. The sheets this export would fill lift when it changes, and the ones an export has just
 * used are printed one after another.
 * @param {HTMLElement} host
 * @param {{used:number, limit:number, pending:number, over:boolean}} w
 * @param {string} label  accessible name
 */
export function drawMeter(host, w, label) {
    const sheets = meterSheets(w);
    const before = host._sheets?.length === sheets.length ? host._sheets : null;
    host._sheets = sheets;
    host.classList.add('meter');
    host.classList.toggle('meter--over', w.over);
    host.setAttribute('role', 'meter');
    host.setAttribute('aria-valuemin', '0');
    host.setAttribute('aria-valuemax', String(w.limit));
    host.setAttribute('aria-valuenow', String(Math.min(w.used, w.limit)));
    host.setAttribute('aria-label', label);
    host.setAttribute('aria-valuetext', `${w.used} of ${worksheets(w.limit)} used`
        + (w.pending ? `; this export uses ${w.pending}` : ''));
    if (!before) {
        host.replaceChildren(...sheets.map(() => {
            const sheet = _el('span', 'sheet');
            sheet.append(_el('span', 'sheet-pending'), _el('span', 'sheet-used'));
            return sheet;
        }));
    }
    let moved = 0;
    sheets.forEach(({ used, pending }, i) => {
        const el = host.children[i];
        el.style.setProperty('--used', used);
        el.style.setProperty('--next', used + pending);
        if (!before) return;
        if (used > before[i].used + 1e-9) _play(el, 'sheet--printed', 350 + 60 * moved++);   // after the export's progress screen fades
        else if (pending > before[i].pending + 1e-9) _play(el, 'sheet--lift', 30 * moved++);
    });
}

/** One line of the quota: the month or week, its meter, and the number left: after this export, or now when it asks for too many. */
export function drawQuotaRow(host, name, w, label) {
    if (!host.firstChild) {
        const left = _el('span', 'quota-left');
        left.append(_el('strong', 'quota-num'), _el('span', 'quota-word', ' left'));
        host.append(_el('span', 'quota-name'), _el('div', 'meter'), left);
    }
    const [nameEl, meter, left] = host.children;
    nameEl.textContent = name;
    drawMeter(meter, w, label);
    const num = left.firstChild, text = String(w.over ? w.left : w.leftAfter);
    if (num.textContent && num.textContent !== text) _play(num, 'quota-num--changed');
    num.textContent = text;
    left.dataset.tone = w.over || w.leftAfter === 0 ? 'over' : w.low ? 'warn' : 'ok';
}

/** The two lines the sidebar and the print overview both show: this month and this week. */
export function drawQuotaRows(monthHost, weekHost, view) {
    drawQuotaRow(monthHost, monthName(), view.month, `Worksheets used in ${monthName()}`);
    drawQuotaRow(weekHost, 'This week', view.week, 'Worksheets used this week');
}

// ---- Brand band pill ----------------------------------------------

function _renderPill(tier) {
    const pill = document.getElementById('plan-pill');
    if (!pill) return;
    const name = PLAN_NAMES[tier] ?? 'Free';
    pill.textContent = name;
    pill.dataset.plan = tier;
    pill.title = `Your plan: ${name}. Open plan and usage`;
    pill.setAttribute('aria-label', `${name} plan. Open plan and usage`);
}

// ---- Sidebar meter --------------------------------------------------

let _dockBound = false;

/** Fold or open the sidebar meter. Folded, it is one line: the plan, a small meter, what is left and See Pro. */
function _setDockFolded(folded) {
    const dock = document.getElementById('usage-dock');
    const body = document.getElementById('usage-dock-body');
    const btn  = document.getElementById('usage-dock-toggle');
    const left = document.getElementById('usage-dock-left');
    const count = document.getElementById('usage-dock-count');
    dock?.classList.toggle('usage-dock--folded', folded);
    if (body) body.hidden = folded;
    if (left) left.hidden = !folded;
    const mini = document.getElementById('usage-dock-mini');
    if (mini) mini.hidden = !folded;
    if (count) count.hidden = folded;
    if (btn) {
        const label = folded ? 'Show usage meter' : 'Hide usage meter';
        btn.setAttribute('aria-expanded', String(!folded));
        btn.setAttribute('aria-label', label);
        btn.title = label;
    }
}

/** Wire the fold button once, and restore the teacher's last choice in this browser. */
function _bindDockToggle() {
    if (_dockBound) return;
    const btn = document.getElementById('usage-dock-toggle');
    if (!btn) return;
    _dockBound = true;
    let folded = true;
    try { folded = readDockCollapsed(localStorage.getItem(DOCK_PREF_KEY)); } catch { /* storage blocked: folded */ }
    _setDockFolded(folded);
    btn.addEventListener('click', () => {
        const next = !document.getElementById('usage-dock')?.classList.contains('usage-dock--folded');
        _setDockFolded(next);
        try { localStorage.setItem(DOCK_PREF_KEY, writeDockCollapsed(next)); } catch { /* choice not kept */ }
    });
}

function _renderDock(view) {
    const dock = document.getElementById('usage-dock');
    if (!dock) return;
    _bindDockToggle();
    if (!view.capped) { dock.hidden = true; return; }
    dock.hidden = false;
    const m = view.month;
    const title = document.getElementById('usage-dock-title');
    const count = document.getElementById('usage-dock-count');
    const note  = document.getElementById('usage-dock-note');
    const left  = document.getElementById('usage-dock-left');
    if (title) title.textContent = `${PLAN_NAMES[view.tier] ?? 'Free'} plan`;
    if (count) count.textContent = `${m.used} of ${worksheets(m.limit)} used in ${monthName()}`;
    // Folded, the small meter shows the window that decides: the one the words beside it name.
    const bound = view[view.binding];
    const mini = document.getElementById('usage-dock-mini');
    if (mini) drawMeter(mini, { ...bound, over: bound.over || (bound.pending > 0 && bound.full) },
        `Worksheets used ${view.binding === 'week' ? 'this week' : `in ${monthName()}`}`);
    const [month, week] = ['usage-dock-month', 'usage-dock-week'].map(id => document.getElementById(id));
    if (month && week) drawQuotaRows(month, week, view);
    const s = meterSentence(view);
    if (note) { note.textContent = s.text; note.dataset.tone = s.tone; }
    // Folded, an export that cannot go through still says why.
    if (left) { left.textContent = s.tone === 'over' ? s.text : copiesLeftText(view); left.dataset.tone = s.tone; }
    dock.dataset.tone = s.tone;

    // Free: what Pro adds and the way to it. When the quota runs out, the offer
    // is about worksheets and the button becomes the strong one.
    const isFree = view.tier === TIER.FREE;
    const blocked = s.tone === 'over';
    const offer = document.getElementById('usage-dock-offer');
    if (offer) offer.hidden = !isFree;
    const p = COPY_ALLOWANCE[TIER.PRO];
    const text = document.getElementById('usage-dock-offer-text');
    if (text) text.textContent = blocked ? `Pro gives you ${p.week} worksheets a week and ${p.month} a month.` : proOfferText();
    // The same button sits in the folded line and beside the offer; CSS shows one of them.
    for (const cta of dock.querySelectorAll('.usage-dock-cta')) {
        cta.hidden = !isFree;
        cta.textContent = blocked ? 'Get more' : 'See Pro';
        cta.classList.toggle('usage-dock-cta--strong', blocked);
    }
}

// ---- Dialog ----------------------------------------------------------

function _windowBlock(id, heading, w, label) {
    const host = document.getElementById(id);
    if (!host) return;
    host.replaceChildren();
    host.append(_el('h3', 'pd-window-heading', heading));
    const figure = _el('p', 'pd-figure');
    figure.append(_el('span', 'pd-figure-num', String(w.used)), _el('span', 'pd-figure-of', ` of ${worksheets(w.limit)}`));
    host.append(figure);
    const meter = _el('div', 'meter');
    drawMeter(meter, { ...w, pending: 0, over: w.used > w.limit }, label);
    host.append(meter);
    host.append(_el('p', 'pd-window-note',
        w.full ? `None left. The count restarts on ${formatResetDate(w.resetsOn)}.`
               : `${worksheets(w.left)} left. The count restarts on ${formatResetDate(w.resetsOn)}.`));
}

function _renderUsage(view) {
    const usage = document.getElementById('pd-usage');
    if (!usage) return;
    const uncapped = document.getElementById('pd-uncapped');
    if (!view.capped) {
        usage.hidden = true;
        if (uncapped) uncapped.hidden = false;
        return;
    }
    usage.hidden = false;
    if (uncapped) uncapped.hidden = true;
    _windowBlock('pd-month', monthName(), view.month, `Worksheets used in ${monthName()}`);
    _windowBlock('pd-week', 'This week', view.week, 'Worksheets used this week');
    const rule = document.getElementById('pd-rule');
    if (rule) rule.textContent = `Each different worksheet in an export uses 1, with its answer key. Copies of the same worksheet use less: every ${SAME_COPIES.PER_UNIT} extra copies use 1.`;
    const worked = document.getElementById('pd-worked');
    if (worked) {
        worked.textContent = view.worked.month > 0
            ? `${worksheets(view.worked.month)} this month came with worked answers. Worked answers are free and use none of your quota.`
            : 'Worked answers are free and use none of your quota.';
    }
}

function _renderLead(tier, view) {
    const lead = document.getElementById('pd-lead');
    if (!lead) return;
    const name = PLAN_NAMES[tier] ?? 'Free';
    let text = `You're on the ${name} plan.`;
    if (view.capped) {
        const w = view[view.binding];
        const when = view.binding === 'week' ? 'this week' : `in ${monthName()}`;
        text += w.left === 0 ? ` No worksheets left ${when}.` : ` ${worksheets(w.left)} left ${when}.`;
        text += view.source === 'account'
            ? ' They are counted on your account, on every device.'
            : ' They are counted on this browser.';
    } else {
        text += ' It has no worksheet limit.';
    }
    lead.textContent = text;
}

function _renderPlans(tier) {
    const table = document.getElementById('pd-plan-table');
    if (!table) return;
    const pro = PRICING[TIER.PRO];
    const plan = pro.plans[_interval] ?? pro.plans.monthly;
    const isPro = tier === TIER.PRO;
    const isFree = tier === TIER.FREE;

    table.querySelectorAll('[data-col]').forEach(c => {
        c.classList.toggle('is-current', (c.dataset.col === 'free' && isFree) || (c.dataset.col === 'pro' && isPro));
    });
    const freeCap = document.getElementById('pd-cap-free');
    const proCap  = document.getElementById('pd-cap-pro');
    if (freeCap) freeCap.textContent = isFree ? 'Your plan' : '';
    if (proCap)  proCap.textContent  = isPro ? 'Your plan' : '';

    const body = table.querySelector('tbody');
    body.replaceChildren();
    const mark = v => {
        const td = _el('td');
        if (v === 'Yes' || v === 'No') {
            const i = _el('i', `fas ${v === 'Yes' ? 'fa-check' : 'fa-minus'} pd-mark pd-mark--${v.toLowerCase()}`);
            i.setAttribute('aria-hidden', 'true');
            td.append(i, _el('span', 'pd-mark-text', v === 'Yes' ? 'Included' : 'Not included'));
        } else td.textContent = v;
        return td;
    };
    const row = (label, free, proVal, cls, { desc, feature } = {}) => {
        const tr = _el('tr', cls);
        if (feature) tr.dataset.feature = feature;
        const th = _el('th', null, label);
        th.scope = 'row';
        if (desc) th.append(_el('span', 'pd-row-desc', desc));
        const f = mark(free), pr = mark(proVal);
        f.classList.add('pd-col-free'); pr.classList.add('pd-col-pro');
        tr.append(th, f, pr);
        body.append(tr);
    };
    const f = COPY_ALLOWANCE[TIER.FREE], p = COPY_ALLOWANCE[TIER.PRO];
    row('Price', 'A$0', `${plan.priceLabel} ${plan.period}`, 'pd-row-price');
    row('Worksheets a month', String(f.month), String(p.month));
    row('Worksheets a week', String(f.week), String(p.week));
    // Everything both plans have goes in one row; then each paid feature.
    row('Every topic, answer keys and worked answers', 'Yes', 'Yes');
    for (const feat of proFeatures()) {
        row(sentenceCase(feat.label), 'No', 'Yes', 'pd-row-paid', { desc: feat.desc, feature: feat.key });
    }

    const saving = document.getElementById('pd-saving');
    const s = yearlySaving();
    if (saving) saving.textContent = s > 0 ? `Yearly costs A$${s} less than paying monthly.` : '';

    _renderPlanAction(tier);
}

function _renderPlanAction(tier) {
    const host = document.getElementById('pd-plan-action');
    if (!host) return;
    host.replaceChildren();
    const note = document.getElementById('pd-plan-note');
    if (note) note.textContent = '';
    if (tier === TIER.PRO) {
        const btn = _el('button', 'btn-sec pd-action', 'Manage billing');
        btn.type = 'button';
        btn.addEventListener('click', () => _handlers.manageBilling?.(btn));
        host.append(btn);
        if (note) note.textContent = 'Change your plan or card, or cancel, in the billing portal.';
        return;
    }
    if (tier !== TIER.FREE) return;
    const opt = proPlanOptions().find(o => o.interval === _interval);
    const btn = _el('button', 'btn-main pd-action',
        opt?.configured ? `Upgrade to Pro, ${opt.priceLabel} ${opt.period}` : 'Upgrade to Pro');
    btn.type = 'button';
    if (!opt?.configured) {
        btn.disabled = true;
        if (note) note.textContent = "Pro can't be bought yet. Everything on the Free plan works now.";
    } else {
        btn.addEventListener('click', () => _handlers.upgrade?.(btn, _interval));
    }
    host.append(btn);
}

/** Switch the plan table between monthly and yearly prices. */
export function setPlanInterval(interval) {
    if (!PRICING[TIER.PRO].plans[interval]) return;
    _interval = interval;
    document.querySelectorAll('[name="pd-interval"]').forEach(r => { r.checked = r.value === interval; });
    _renderPlans(_lastTier);
}

// ---- Public -------------------------------------------------------------

/**
 * Redraw the pill, the meter and (if open) the dialog.
 * @param {string} tier
 * @param {ReturnType<import('../payments/usage.js').usageView>} view
 */
export function renderPlanUI(tier, view) {
    _lastTier = tier;
    _lastView = view;
    _renderPill(tier);
    _renderDock(view);
    const dlg = document.getElementById('plan-dialog');
    if (dlg?.open) _renderDialog();
}

function _renderDialog() {
    if (!_lastView) return;
    _renderLead(_lastTier, _lastView);
    _renderUsage(_lastView);
    _renderPlans(_lastTier);
}

/**
 * Open the "Plan and usage" dialog.
 * @param {{section?:'plans', feature?:string, notice?:string}} [opts]
 *   section: scroll to the plans; feature: mark that feature's row (a locked
 *   control was pressed); notice: a sentence shown under the title (an export
 *   the allowance refused).
 */
export function openPlanDialog(opts = {}) {
    const dlg = document.getElementById('plan-dialog');
    if (!dlg) return;
    _renderDialog();
    const notice = document.getElementById('pd-notice');
    if (notice) { notice.textContent = opts.notice ?? ''; notice.hidden = !opts.notice; }
    if (!dlg.open) dlg.showModal();
    const row = opts.feature
        ? dlg.querySelector(`tr[data-feature="${CSS.escape(opts.feature)}"]`)
        : null;
    dlg.querySelectorAll('tr.is-asked').forEach(r => r.classList.remove('is-asked'));
    if (row) row.classList.add('is-asked');
    const target = row ?? ((opts.section === 'plans' || opts.notice) ? document.getElementById('pd-plans') : null);
    target?.scrollIntoView({ block: row ? 'center' : 'start' });
}

export function closePlanDialog() {
    document.getElementById('plan-dialog')?.close();
}

/** Close on a click on the backdrop (outside the dialog box). */
export function bindPlanDialog() {
    const dlg = document.getElementById('plan-dialog');
    if (!dlg || dlg.dataset.bound) return;
    dlg.dataset.bound = '1';
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}
