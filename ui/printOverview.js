// =============================================================
// ui/printOverview.js — the print overview: what the PDF will hold and what it uses of the quota
//
// Export PDF opens this <dialog> first (a teacher can turn that off for single worksheets), and
// the Overview button above it opens it at any time. Everything it says comes from the print job
// that main.js works out for the Output tab (renderExportPreview), so the two and the PDF agree. The
// little pages come from ui/overviewPages.js.
//
// All text is set with textContent. Closing the dialog removes the page copies.
// =============================================================
import { quotaBreakdown, meterSentence, monthName, usageView } from '../payments/usage.js';
import { TIER, COPY_ALLOWANCE } from '../payments/config.js';
import { formatResetDate } from '../payments/copies.js';
import { ANSWER_PARTS } from '../core/exportPlan.js';
import { drawQuotaRows } from './planDashboard.js';
import { drawClassSizes } from './classSizes.js';

const _el = (tag, className, text) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
};
const _byId = id => document.getElementById(id);
const _plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** "30 copies of 1 worksheet", "3 different worksheets", "10 copies of each of 3 worksheets". */
export function jobTitle({ different, each }) {
    if (each > 1) return different > 1 ? `${each} copies of each of ${different} worksheets` : `${each} copies of 1 worksheet`;
    return different > 1 ? `${different} different worksheets` : '1 worksheet';
}

/** The pages line: the PDF, the sheets of paper when it is padded for both sides, and the other files. */
export function pagesText({ plan, blankMode }) {
    const out = [`${_plural(plan.total, 'page')} in the PDF`];
    if (plan.blanks) out[0] += `, ${plan.blanks} of them blank`;
    if (blankMode !== 'off') out.push(`${_plural(Math.ceil(plan.total / 2), 'sheet')} of paper, printed on both sides`);
    if (plan.keyFile) out.push(`${_plural(plan.keyFile, 'page')} in a separate answer key PDF`);
    if (plan.workedFile) out.push(`${_plural(plan.workedFile, 'page')} in a separate worked answers PDF`);
    return out;
}

/** The groups of pages shown, each with how many of it print. */
export function overviewGroups({ different, each, parts, inTurn = false }) {
    const main = parts.filter(p => p.place === 'copy'), once = parts.filter(p => p.place !== 'copy');
    const pages = main.reduce((n, p) => n + p.pages, 0);
    const groups = [{
        // An answer key inside the set is not for the students.
        heading: main.some(p => ANSWER_PARTS.includes(p.part)) ? 'The worksheet' : 'For students',
        times: different * each,
        note: [
            each > 1 ? (different > 1 ? (inTurn ? `Worksheets 1 to ${different} in turn, ${each} times over.` : `${each} copies of each worksheet, one after the other.`) : 'Every copy has the same questions.') : '',
            different > 1 ? 'The first is shown, and the others have their own questions.' : '',
            different * each > 1 ? `${_plural(pages, 'page')} each.` : '',
        ].filter(Boolean).join(' '),
        parts: main,
    }];
    if (once.length) {
        groups.push({
            heading: groups[0].heading === 'For students' ? 'Answers for you' : 'Worked answers',
            times: different,
            note: different > 1 ? 'One for each different worksheet.' : each > 1 ? 'They print once, however many copies you make.' : '',
            parts: once,
        });
    }
    return groups;
}

// ---- The little pages ------------------------------------------

// The pages drawn for this opening of the dialog: a changed count draws none of them again.
const _drawn = new Map();

function _pagesOf(part) {
    if (!_drawn.has(part.part)) _drawn.set(part.part, _actions.drawPart(part.part));
    return _drawn.get(part.part);
}

function _thumb(part, stacked) {
    const fig = _el('figure', 'po-page');
    const row = _el('div', 'po-papers');
    row.setAttribute('aria-hidden', 'true');
    row.inert = true;
    const pages = _pagesOf(part);
    // A part with nothing to show still gets its place, with its icon.
    for (const page of pages.length ? pages : [_el('i', `fas ${part.icon} po-frame-icon`)]) {
        const paper = _el('div', `po-paper${stacked ? ' po-paper--stack' : ''}`);
        const frame = _el('div', 'po-frame');
        frame.append(page);
        paper.append(frame);
        row.append(paper);
    }
    const cap = _el('figcaption', 'po-cap');
    cap.append(_el('strong', null, part.name), _el('span', null, part.detail));
    fig.append(row, cap);
    return fig;
}

// ---- The dialog ------------------------------------------------

let _job = null, _usage = null, _actions = {};

function _renderGroups() {
    const host = _byId('po-groups');
    const groups = overviewGroups(_job);
    host.replaceChildren(...groups.map(g => {
        const box = _el('section', 'po-group');
        const head = _el('h3', 'po-group-head', g.heading);
        if (g.times > 1 || groups.length > 1) head.append(_el('span', 'po-times', `× ${g.times}`));
        const pages = _el('div', 'po-pages');
        pages.append(...g.parts.map(p => _thumb(p, g.times > 1)));
        box.append(head);
        if (g.note) box.append(_el('p', 'po-note', g.note));
        box.append(pages);
        return box;
    }));
}

function _renderQuota() {
    const { different, each } = _job;
    const cost = quotaBreakdown(different, each);
    _byId('po-units').textContent = String(cost.units);
    const lines = _byId('po-lines');
    lines.replaceChildren();
    if (cost.lines.length > 1) {
        for (const l of cost.lines) {
            const li = _el('li', null);
            li.append(_el('span', null, l.text), _el('strong', null, String(l.units)));
            lines.append(li);
        }
    }
    lines.hidden = !lines.children.length;
    const saving = _byId('po-saving');
    saving.textContent = cost.saving;

    const view = usageView({ ..._usage, pending: cost.units });
    const rows = _byId('po-rows');
    rows.hidden = !view.capped;
    const say = _byId('po-sentence');
    let blocked = false;
    if (view.capped) {
        drawQuotaRows(_byId('po-month'), _byId('po-week'), view);
        const s = meterSentence(view);
        say.textContent = s.tone === 'over' ? s.text : `${view.binding === 'week' ? "This week's" : `${monthName()}'s`} count restarts on ${formatResetDate(view[view.binding].resetsOn)}.`;
        say.dataset.tone = s.tone === 'over' ? 'over' : 'ok';
        // Only the account's own count refuses an export. This browser's tally is a guide.
        blocked = s.tone === 'over' && view.source === 'account';
        _byId('po-more').hidden = !(s.tone === 'over' && view.tier === TIER.FREE);
    } else {
        say.textContent = `Admin has no limit. On Pro this would use ${cost.units} of ${COPY_ALLOWANCE[TIER.PRO].week} worksheets a week.`;
        say.dataset.tone = 'ok';
        _byId('po-more').hidden = true;
    }
    _byId('po-export').disabled = blocked;
}

function _render() {
    const { different, each, plan, blankMode } = _job;
    _byId('po-lead').textContent = `${jobTitle(_job)}, ${_plural(plan.allFiles, 'page')} in all.`;
    // A field being typed in keeps what is typed until it is left.
    for (const [id, value] of [['po-different', different], ['po-each', each]]) {
        const el = _byId(id);
        if (document.activeElement !== el) el.value = value;
    }
    _byId('print-overview').dataset.paper = _job.paper;
    // Printing in turn is a choice only with several worksheets and several copies.
    _byId('po-turn-row').hidden = !(different > 1 && each > 1);
    _byId('po-turn').checked = _job.inTurn;
    drawClassSizes(_byId('po-sizes'), _job.sizes, each, n => _actions.onCounts({ different: _byId('po-different').value, each: n }));
    _byId('po-warning').textContent = _job.warning;
    _byId('po-warning').hidden = !_job.warning;
    _renderGroups();
    _byId('po-pages-list').replaceChildren(...pagesText(_job).map(t => _el('li', null, t)));
    // Three-page copies printed on both sides put the next copy on the back of the last page.
    _byId('po-duplex').hidden = !(blankMode === 'off' && different * each > 1 && plan.perCopy % 2 === 1);
    _byId('po-duplex-text').textContent = `Printing on both sides? Each copy has ${_plural(plan.perCopy, 'page')}, so the next one would start on its back.`;
    _renderQuota();
}

/** Draw the overview again with a new job (a count was changed while it is open). */
export function updatePrintOverview(job, usage) {
    if (!_byId('print-overview')?.open || !job) return;
    _job = job; _usage = usage;
    _render();
}

/**
 * Open the print overview.
 * @param {object} job    the print job (main.js renderExportPreview)
 * @param {{tier:string, status:object|null, local:object|null}} usage  usageView() arguments
 * @param {{drawPart:(part:string) => Element[], onTurn:(on:boolean) => void, onExport:() => void, onCounts:(c:{different:string, each:string}) => void,
 *          onDuplex:() => void, onAsk:(first:boolean) => void, first:boolean}} actions
 */
export function openPrintOverview(job, usage, actions) {
    const dlg = _byId('print-overview');
    if (!dlg) { actions.onExport(); return; }
    _job = job; _usage = usage; _actions = actions;
    _drawn.clear();
    _bind(dlg);
    _byId('po-first').checked = actions.first;
    _render();
    if (!dlg.open) dlg.showModal();
    dlg.querySelector('.pd-body').scrollTop = 0;
    _byId('po-export').focus();
}

function _bind(dlg) {
    if (dlg.dataset.bound) return;
    dlg.dataset.bound = '1';
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { _drawn.clear(); _byId('po-groups').replaceChildren(); });
    _byId('po-close').addEventListener('click', () => dlg.close());
    _byId('po-back').addEventListener('click', () => dlg.close());
    _byId('po-export').addEventListener('click', () => { dlg.close(); _actions.onExport(); });
    _byId('po-duplex-btn').addEventListener('click', () => _actions.onDuplex());
    _byId('po-turn').addEventListener('change', e => _actions.onTurn(e.target.checked));
    _byId('po-first').addEventListener('change', e => _actions.onAsk(e.target.checked));
    for (const id of ['po-different', 'po-each']) {
        const send = () => _actions.onCounts({ different: _byId('po-different').value, each: _byId('po-each').value });
        _byId(id).addEventListener('input', send);
        _byId(id).addEventListener('blur', () => _render());
    }
}
