// pdf/pdfSpectrum.js — draws the grade guide along the foot of each question page. The
// arrows and words come from core/spectrum.js; the preview draws the same guide in
// renderers/spectrum.js (CSS: .grade-guide in puzzle-suite.css).
import { guideArrows, GUIDE_H, GUIDE_STROKE, GUIDE_CAP } from '../core/spectrum.js';
import { PRINT_INK } from './pdfHelpers.js';

/** Clear space (mm) kept between the content above and the foot of the page. */
export const SPECTRUM_GAP_MM = 2;
const TEXT_GAP = 3;          // arrows to sentence (mm)
const WORD_GAP = 0.9;        // opening to the rest of the sentence (mm)
const TEXT_PT = 7.5;
const DONE_FILL = [217, 217, 217];
const NEXT_INK = [85, 85, 85];

// The foot of a question page, from the small print up (mm): the guide, the score line, then
// a rule under the questions. The gaps above and below the guide look the same.
const FOOT_CLEAR = 2.5;
const SCORE_GAP = 3.2;
const SCORE_ROW = 4.3;

const guideTop = (PAGE_HEIGHT, MARGIN) => PAGE_HEIGHT - MARGIN - FOOT_CLEAR - GUIDE_H;

/** Baseline (mm) of the score line, which sits on the guide. */
export function scoreLineY(PAGE_HEIGHT, MARGIN) {
    return guideTop(PAGE_HEIGHT, MARGIN) - SCORE_GAP;
}

/** Top edge (mm) of the block the score line and the guide share: where its rule is drawn. */
export function spectrumTop(PAGE_HEIGHT, MARGIN) {
    return scoreLineY(PAGE_HEIGHT, MARGIN) - SCORE_ROW;
}

/**
 * Draw the guide for one question page. `layout` is from spectrumLayout(). Arrows below this
 * page's level are grey, this page's are black and the ones above are outlined, so it reads
 * in black and white too.
 */
export function drawSpectrum(ctx, layout) {
    if (!layout) return;
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    const top = guideTop(PAGE_HEIGHT, MARGIN);
    const { width, arrows } = guideArrows(layout.steps);
    const baseline = pt => top + GUIDE_H / 2 + GUIDE_CAP * (pt / TEXT_PT) / 2;

    doc.setLineDashPattern([], 0);
    doc.setLineWidth(GUIDE_STROKE);
    doc.setLineJoin('round');
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(TEXT_PT);
    for (const { points, cx, label, state } of arrows) {
        const here = state === 'here', done = state === 'done';
        doc.setDrawColor(...(here ? PRINT_INK : done ? DONE_FILL : NEXT_INK));
        doc.setFillColor(...(here ? PRINT_INK : done ? DONE_FILL : [255, 255, 255]));
        const moves = points.slice(1).map(([x, y], i) => [x - points[i][0], y - points[i][1]]);
        doc.lines(moves, MARGIN + points[0][0], top + points[0][1], [1, 1], 'FD', true);
        if (!label) continue;
        doc.setTextColor(...(here ? [255, 255, 255] : done ? PRINT_INK : NEXT_INK));
        doc.text(label, MARGIN + cx, baseline(TEXT_PT), { align: 'center' });
    }
    doc.setLineJoin('miter');

    // The sentence, on the letters' line. A wide font closes up until it fits.
    const textX = MARGIN + width + TEXT_GAP;
    const maxW = PAGE_WIDTH - MARGIN - textX;
    const measure = (pt) => {
        doc.setFontSize(pt);
        doc.setFont(pdfFont, 'bold');
        const leadW = doc.getTextWidth(layout.lead) + WORD_GAP;
        doc.setFont(pdfFont, 'normal');
        return { leadW, width: leadW + doc.getTextWidth(layout.text) };
    };
    let pt = TEXT_PT, m = measure(pt);
    if (m.width > maxW) { pt = Math.floor(pt * (maxW / m.width) * 20) / 20; m = measure(pt); }
    doc.setTextColor(...PRINT_INK);
    doc.setFont(pdfFont, 'bold');
    doc.text(layout.lead, textX, baseline(pt));
    doc.setFont(pdfFont, 'normal');
    doc.text(layout.text, textX + m.leadW, baseline(pt));
}
