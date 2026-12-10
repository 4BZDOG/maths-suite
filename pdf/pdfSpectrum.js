// pdf/pdfSpectrum.js — draws the difficulty spectrum along the foot of each
// question page. Layout comes from core/spectrum.js; the preview draws the same
// stops and joins in renderers/spectrum.js (CSS: .spec-track in puzzle-suite.css).
import { PRINT_INK } from './pdfHelpers.js';

const MM_PER_PT = 25.4 / 72;
/** Height (mm) of the spectrum row: one line of grade rings and words. */
export const SPECTRUM_BLOCK_MM = 5;
/** Clear space (mm) kept between the content above and the spectrum. */
export const SPECTRUM_GAP_MM = 2.5;
const RING_R = 2.1;          // grade ring radius (mm)
const JOIN_MM = 4;           // how far a join reaches into the margin (mm)
const WORD_PT = 6.5;

/** Top edge (mm) of the spectrum row. It sits above the score line and footer. */
export function spectrumTop(PAGE_HEIGHT, MARGIN) {
    return PAGE_HEIGHT - MARGIN - 9 - SPECTRUM_BLOCK_MM;
}

/**
 * Draw the spectrum for one question page.
 * `layout` is from spectrumLayout(). The track runs across the content width,
 * with each stop a grade ring (letter inside) and its NESA descriptor beside it.
 * A join leaves the page with an arrowhead in the margin, or enters with a stub;
 * a closed end gets a short tick.
 */
export function drawSpectrum(ctx, layout) {
    if (!layout) return;
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    const yc = spectrumTop(PAGE_HEIGHT, MARGIN) + SPECTRUM_BLOCK_MM / 2;   // track centre line
    const left = MARGIN;
    const right = PAGE_WIDTH - MARGIN;

    doc.setLineDashPattern([], 0);
    doc.setDrawColor(...PRINT_INK);
    doc.setLineWidth(0.3);

    // Track: a stub leads in from a left join; the line stops short of the
    // arrowhead on a right join.
    doc.line(layout.joinLeft ? left - JOIN_MM : left, yc, layout.joinRight ? right + JOIN_MM - 1.2 : right, yc);
    if (layout.joinRight) {
        const tip = right + JOIN_MM;
        doc.line(tip - 1.6, yc - 1.2, tip, yc);
        doc.line(tip - 1.6, yc + 1.2, tip, yc);
    } else {
        doc.line(right, yc - 1.2, right, yc + 1.2);
    }
    if (!layout.joinLeft) doc.line(left, yc - 1.2, left, yc + 1.2);

    // Stops: a grade is a ring with its letter; the end of the scale is a solid dot.
    // Each word sits on a white plate so the track does not run through it.
    for (const s of layout.stops) {
        const cx = left + (right - left) * s.at;
        const word = s.label;
        doc.setFont(pdfFont, s.grade ? 'normal' : 'bold');
        doc.setFontSize(WORD_PT);
        const wordW = doc.getTextWidth(word);
        const wordX = cx + RING_R + 1.2;

        doc.setFillColor(255, 255, 255);
        doc.rect(cx - RING_R - 0.4, yc - RING_R - 0.4, RING_R * 2 + 0.8 + 1.2 + wordW + 0.8, RING_R * 2 + 0.8, 'F');

        doc.setLineWidth(0.4);
        if (s.grade) {
            doc.setFillColor(255, 255, 255);
            doc.circle(cx, yc, RING_R, 'FD');
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(6);
            doc.setTextColor(...PRINT_INK);
            doc.text(s.grade, cx, yc + (6 * MM_PER_PT * 0.72) / 2, { align: 'center' });
        } else {
            doc.setFillColor(...PRINT_INK);
            doc.circle(cx, yc, RING_R, 'FD');
        }
        doc.setFont(pdfFont, s.grade ? 'normal' : 'bold');
        doc.setFontSize(WORD_PT);
        doc.setTextColor(...PRINT_INK);
        doc.text(word, wordX, yc + (WORD_PT * MM_PER_PT * 0.72) / 2);
    }
}
