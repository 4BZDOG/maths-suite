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
/** Clear space (mm) after a centred stop's label before the dashed open end (Hard), so the dashes do not touch the text. */
const OPEN_END_GAP_MM = 2.2;

/** Top edge (mm) of the spectrum row. It sits above the score line and footer. */
export function spectrumTop(PAGE_HEIGHT, MARGIN) {
    return PAGE_HEIGHT - MARGIN - 9 - SPECTRUM_BLOCK_MM;
}

/**
 * Draw the spectrum for one question page.
 * `layout` is from spectrumLayout(). The track runs across the content width,
 * with each stop a grade ring (letter inside) and its NESA descriptor beside it.
 * A join leaves the page with an arrowhead in the margin, or enters with a stub.
 * An open end (Hard) is solid up to its last stop, then dashed on with an open
 * arrowhead, so the scale heads towards A without claiming the grade.
 */
export function drawSpectrum(ctx, layout) {
    if (!layout) return;
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    const yc = spectrumTop(PAGE_HEIGHT, MARGIN) + SPECTRUM_BLOCK_MM / 2;   // track centre line
    const left = MARGIN;
    const right = PAGE_WIDTH - MARGIN;
    const trackStart = layout.joinLeft ? left - JOIN_MM : left;
    const xAt = (at) => left + (right - left) * at;

    doc.setLineDashPattern([], 0);
    doc.setDrawColor(...PRINT_INK);
    doc.setLineWidth(0.3);

    if (layout.openEnd) {
        const lastX = xAt(layout.stops[layout.stops.length - 1].at);
        doc.line(trackStart, yc, lastX, yc);
        doc.setLineDashPattern([0.8, 0.8], 0);
        doc.line(lastX, yc, right, yc);
        doc.setLineDashPattern([], 0);
        doc.line(right - 1.6, yc - 1.2, right, yc);
        doc.line(right - 1.6, yc + 1.2, right, yc);
    } else {
        // Track: a stub leads in from a left join; the line stops short of the
        // arrowhead on a right join.
        doc.line(trackStart, yc, layout.joinRight ? right + JOIN_MM - 1.2 : right, yc);
        if (layout.joinRight) {
            const tip = right + JOIN_MM;
            doc.line(tip - 1.6, yc - 1.2, tip, yc);
            doc.line(tip - 1.6, yc + 1.2, tip, yc);
        } else {
            doc.line(right, yc - 1.2, right, yc + 1.2);
        }
    }
    if (!layout.joinLeft) doc.line(left, yc - 1.2, left, yc + 1.2);

    // Stops: each grade is a ring with its letter. The descriptor is bold and its profile
    // follows in the regular weight. Each label sits on a white plate so the track does not
    // run through it. A centred stop (Hard, in the last column) centres its ring and label
    // on `at` as one unit; the others start the ring at `at`.
    for (const s of layout.stops) {
        doc.setFontSize(WORD_PT);
        doc.setFont(pdfFont, 'bold');
        const gradeW = doc.getTextWidth(s.word);
        doc.setFont(pdfFont, 'normal');
        const restW = doc.getTextWidth(`: ${s.profile}`);
        const groupW = RING_R * 2 + 1.2 + gradeW + restW;
        const cx = xAt(s.at);
        const ringX = s.centred ? cx - groupW / 2 + RING_R : cx;
        const wordX = ringX + RING_R + 1.2;
        const baseY = yc + (WORD_PT * MM_PER_PT * 0.72) / 2;

        doc.setFillColor(255, 255, 255);
        const gapW = s.centred ? OPEN_END_GAP_MM : 0;
        doc.rect(ringX - RING_R - 0.4, yc - RING_R - 0.4, groupW + 0.8 + gapW, RING_R * 2 + 0.8, 'F');

        doc.setLineWidth(0.4);
        doc.setFillColor(255, 255, 255);
        doc.circle(ringX, yc, RING_R, 'FD');
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(6);
        doc.setTextColor(...PRINT_INK);
        doc.text(s.grade, ringX, yc + (6 * MM_PER_PT * 0.72) / 2, { align: 'center' });
        doc.setFontSize(WORD_PT);
        doc.setTextColor(...PRINT_INK);
        doc.text(s.word, wordX, baseY);
        doc.setFont(pdfFont, 'normal');
        doc.text(`: ${s.profile}`, wordX + gradeW, baseY);
    }
}
