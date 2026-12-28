// pdf/pdfSpectrum.js — draws the grade guide along the foot of each question page. The
// steps and words come from core/spectrum.js; the preview draws the same guide in
// renderers/spectrum.js (CSS: .grade-guide in puzzle-suite.css).
import { stepHeight } from '../core/spectrum.js';
import { PRINT_INK } from './pdfHelpers.js';

const MM_PER_PT = 25.4 / 72;
/** Height (mm) of the guide: the tallest step. */
export const SPECTRUM_BLOCK_MM = 5;
/** Clear space (mm) kept between the content above and the guide. */
export const SPECTRUM_GAP_MM = 2.5;
const STEP_W = 5;            // one step (mm)
const STEP_GAP = 0.6;
const TEXT_GAP = 3;          // steps to sentence (mm)
const LABEL_PT = 6.5;
const TEXT_PT = 7.5;
const DONE_FILL = [217, 217, 217];
const NEXT_INK = [85, 85, 85];

const FOOT_CLEAR = 2.5;      // guide to the footer's small print (mm)
const SCORE_ROW = 6.5;       // the score line's room above the guide (mm)

/** Bottom edge (mm) of the guide: the last thing above the footer, as in the preview. */
const guideBottom = (PAGE_HEIGHT, MARGIN) => PAGE_HEIGHT - MARGIN - FOOT_CLEAR;

/** Baseline (mm) of the score line, which sits on the guide. */
export function scoreLineY(PAGE_HEIGHT, MARGIN) {
    return guideBottom(PAGE_HEIGHT, MARGIN) - SPECTRUM_BLOCK_MM - 3;
}

/** Top edge (mm) of the block the score line and the guide share. */
export function spectrumTop(PAGE_HEIGHT, MARGIN) {
    return guideBottom(PAGE_HEIGHT, MARGIN) - SPECTRUM_BLOCK_MM - SCORE_ROW;
}

/**
 * Draw the guide for one question page. `layout` is from spectrumLayout(). Steps reached
 * are grey, this page's are black and the ones above are outlined, so it reads in
 * black and white too.
 */
export function drawSpectrum(ctx, layout) {
    if (!layout) return;
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    const bottom = guideBottom(PAGE_HEIGHT, MARGIN);
    const n = layout.steps.length;

    doc.setLineDashPattern([], 0);
    doc.setLineWidth(0.25);
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(LABEL_PT);
    const labelY = bottom - 0.75;    // the letters stand on one line, near the foot of the steps
    layout.steps.forEach((s, i) => {
        const h = stepHeight(i, n) * SPECTRUM_BLOCK_MM;
        const x = MARGIN + i * (STEP_W + STEP_GAP);
        const here = s.state === 'here', done = s.state === 'done';
        doc.setDrawColor(...(here ? PRINT_INK : done ? DONE_FILL : NEXT_INK));
        doc.setFillColor(...(here ? PRINT_INK : done ? DONE_FILL : [255, 255, 255]));
        doc.roundedRect(x + 0.125, bottom - h + 0.125, STEP_W - 0.25, h - 0.25, 0.6, 0.6, 'FD');
        if (!s.label) return;
        doc.setTextColor(...(here ? [255, 255, 255] : done ? PRINT_INK : NEXT_INK));
        doc.text(s.label, x + STEP_W / 2, labelY, { align: 'center' });
    });

    // The sentence, on the letters' line. A wide font closes up until it fits.
    const textX = MARGIN + n * (STEP_W + STEP_GAP) - STEP_GAP + TEXT_GAP;
    const maxW = PAGE_WIDTH - MARGIN - textX;
    const lead = `${layout.lead} `;
    const measure = (pt) => {
        doc.setFontSize(pt);
        doc.setFont(pdfFont, 'bold');
        const leadW = doc.getTextWidth(lead);
        doc.setFont(pdfFont, 'normal');
        return { leadW, width: leadW + doc.getTextWidth(layout.text) };
    };
    let pt = TEXT_PT, m = measure(pt);
    if (m.width > maxW) { pt = Math.floor(pt * (maxW / m.width) * 20) / 20; m = measure(pt); }
    const y = labelY + (LABEL_PT - pt) * MM_PER_PT * 0.1;
    doc.setTextColor(...PRINT_INK);
    doc.setFont(pdfFont, 'bold');
    doc.text(layout.lead, textX, y);
    doc.setFont(pdfFont, 'normal');
    doc.text(layout.text, textX + m.leadW, y);
}
