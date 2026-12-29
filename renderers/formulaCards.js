// renderers/formulaCards.js — the formula sheet as HTML, for the print overview's little page
//
// The PDF draws the same cards (pdf/pdfDrawFormulas.js): two columns, each card in the shorter one.
import { formulaCardsFor } from '../core/formulaSheet.js';
import { esc } from './htmlUtils.js';

/** The cards in two columns, in the order the PDF fills them. */
export function formulaColumns(cards) {
    const cols = [[], []], height = [0, 0];
    for (const card of cards) {
        const c = height[0] <= height[1] ? 0 : 1;
        cols[c].push(card);
        height[c] += 2.5 + card.formulas.length + (card.hint ? 1 : 0);
    }
    return cols;
}

/** @param {object[]} questions  the questions of the bands that print */
export function renderFormulaCards(questions) {
    const card = c => `<div class="fc-card"><strong>${esc(c.name)}</strong>${c.formulas.map(f => `<span>${esc(f)}</span>`).join('')}${c.hint ? `<em>${esc(c.hint)}</em>` : ''}</div>`;
    return `<div class="fc-head"><strong>Formula sheet</strong><span>Keep this sheet beside you as you work.</span></div>
        <div class="fc-cols">${formulaColumns(formulaCardsFor(questions)).map(col => `<div>${col.map(card).join('')}</div>`).join('')}</div>`;
}
