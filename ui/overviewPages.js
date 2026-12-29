// =============================================================
// ui/overviewPages.js — the little pages in the print overview
//
// The student pages and the answer key are copies of the preview pages, which already show what the
// PDF prints. The worked answers are the same copies with the working written in, and the formula
// sheet, which has no page in the preview, is built from the cards the PDF draws
// (core/formulaSheet.js). Every page is inert: no ids, buttons or fields.
// =============================================================
import { renderProblemSet } from '../renderers/problemSet.js';
import { renderFormulaCards } from '../renderers/formulaCards.js';

const BANDS = { easy: ['page1', 'p1-area', 'Easy'], medium: ['page2', 'p2-area', 'Medium'], hard: ['page3', 'p3-area', 'Hard'] };
const PAGE_IDS = { easy: 'page1', medium: 'page2', hard: 'page3', key: 'page4', blank: 'page6' };
const BAND_KEYS = Object.keys(BANDS);

/** Take out what only the live preview needs. */
function _inert(page) {
    for (const el of [page, ...page.querySelectorAll('[id]')]) el.removeAttribute('id');
    page.querySelectorAll('button, input, select, .problem-actions').forEach(el => el.remove());
    page.removeAttribute('style');
    page.classList.add('visible');
    return page;
}

function _copyOf(id) {
    return document.getElementById(id)?.cloneNode(true) ?? null;
}

/** One question page, as the students get it or with the working and answers in ink. */
function _bandPage(band, questions, startNum, settings, worked) {
    const [pageId, areaId, label] = BANDS[band];
    const page = _copyOf(pageId);
    // The preview can be showing worked answers, or not: draw the questions again when it differs.
    if (page && worked !== !!settings.previewWorked) {
        renderProblemSet(page.querySelector(`#${areaId}`), questions, { ...settings, previewWorked: worked }, label, startNum);
    }
    return page;
}

/**
 * The bands the worked copy repeats, each with its first question number: the printed question pages,
 * or, with none ticked, the whole worksheet numbered from 1 (_drawWorkedPages in pdf/pdfExport.js).
 */
export function workedBands({ order, visible, startNum }) {
    if (order.length) return order.filter(b => visible[b]).map(band => ({ band, start: startNum[band] }));
    let next = 1;
    return BAND_KEYS.filter(b => visible[b]).map(band => { const start = next; next += visible[band]; return { band, start }; });
}

function _workedPages(sets, layout, settings) {
    return workedBands(layout).map(({ band, start }, i) => {
        const page = _bandPage(band, (sets[band] || []).slice(0, layout.visible[band]), start, settings, true);
        if (!page) return null;
        // As the PDF heads it: the worksheet's own head on the first page, a stamp for the Name field.
        page.classList.toggle('page--lead', i === 0);
        page.classList.toggle('page--running', i > 0);
        const instr = page.querySelector('.band-instr');
        if (instr) instr.textContent = 'Worked answers: teacher copy';
        page.querySelectorAll('.page-header-right, .run-right').forEach(el => {
            const stamp = document.createElement('span');
            stamp.className = `po-stamp${el.classList.contains('run-right') ? ' run-right' : ''}`;
            stamp.textContent = 'Worked answers';
            el.replaceWith(stamp);
        });
        // The copy has page numbers of its own, which the student page's foot does not know.
        page.querySelector('.sheet-foot--page')?.remove();
        return page;
    }).filter(Boolean);
}

function _formulaPage(sets, order) {
    const page = document.createElement('div');
    page.className = 'page po-formulas';
    page.innerHTML = renderFormulaCards(order.flatMap(b => sets[b] || []));
    return page;
}

/**
 * The pages to show for one part of the print job, or [] when it has none to show.
 * @param {string} part  'formula', a band, 'blank', 'key' or 'worked'
 * @param {{ sets:object, layout:object, settings:object }} ctx  the preview's question sets, its page
 *        plan (planPreviewPages) and the settings renderProblemSet() takes
 */
export function overviewPages(part, { sets, layout, settings }) {
    if (!layout) return [];   // a new font is still loading
    if (part === 'formula') return [_inert(_formulaPage(sets, layout.order))];
    if (part === 'worked') return _workedPages(sets, layout, settings).map(_inert);
    const page = BANDS[part]
        ? _bandPage(part, (sets[part] || []).slice(0, layout.visible[part]), layout.startNum[part], settings, false)
        : _copyOf(PAGE_IDS[part]);
    return page ? [_inert(page)] : [];
}
