// =============================================================
// pdf/pdfDrawBlank.js — the blank working page.
//
// A worksheet page with no questions: ruled writing lines or a 5 mm grid, as
// one wide area or two columns. It carries the same head as the worksheets
// (drawPageHead, band 'blank') and the same export ID footer, so it files with
// the rest of the set. The preview draws the same pitches in CSS
// (.blank-work in puzzle-suite.css), so screen and print agree.
// =============================================================
import { drawExportIdFooter } from './pdfHelpers.js';

/** Writing-line pitch (mm). Also the question pages' working-line pitch: about a 30 px row. */
export const LINE_PITCH_MM = 8;
/** Grid square (mm): standard maths graph paper. */
export const GRID_PITCH_MM = 5;

export const BLANK_PATTERNS = ['lines', 'grid'];
export const BLANK_LAYOUTS  = ['full', 'two'];

const GUTTER     = 8;                 // the question pages' column gap
const WRITE_RULE = [140, 140, 140];   // visible when greyscale, lighter than the body ink
const GRID_RULE  = [175, 175, 175];
const DIVIDER    = [170, 170, 170];
const EPS        = 1e-6;
/** Clear space (mm) between the last rule and the footer's small print, which starts just inside the margin. */
const FOOT_CLEAR = 2;

/**
 * Horizontal extents of the writing area: one full-width column, or two
 * columns either side of the question pages' gutter.
 * @returns {Array<[number, number]>} [x0, x1] per column
 */
export function blankColumns(layout, left, right) {
    if (layout !== 'two') return [[left, right]];
    const colW = (right - left - GUTTER) / 2;
    return [
        [left, left + colW],
        [left + colW + GUTTER, right],
    ];
}

/**
 * Draw one blank working page below its head.
 * @param {object} ctx  drawing context from buildCtx() (PAGE_WIDTH, PAGE_HEIGHT, MARGIN, showExportId)
 * @param {number} startY  first y below the page head
 * @param {{pattern?: 'lines'|'grid', layout?: 'full'|'two', exportId?: string}} opts
 */
export function drawBlankWorkPage(ctx, startY, { pattern = 'lines', layout = 'full', exportId = '' } = {}) {
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN } = ctx;
    const left   = MARGIN;
    const right  = PAGE_WIDTH - MARGIN;
    const bottom = PAGE_HEIGHT - MARGIN - FOOT_CLEAR;
    const cols   = blankColumns(BLANK_LAYOUTS.includes(layout) ? layout : 'full', left, right);
    const useGrid = pattern === 'grid';
    const pitch   = useGrid ? GRID_PITCH_MM : LINE_PITCH_MM;

    doc.setLineDashPattern([], 0);

    if (useGrid) {
        // Whole squares only, so the grid ends on a complete row and column.
        const rows = Math.max(0, Math.floor((bottom - startY) / pitch + EPS));
        doc.setDrawColor(...GRID_RULE);
        doc.setLineWidth(0.2);
        for (const [x0, x1] of cols) {
            const cells = Math.max(0, Math.floor((x1 - x0) / pitch + EPS));
            const xEnd  = x0 + cells * pitch;
            const yEnd  = startY + rows * pitch;
            for (let i = 0; i <= cells; i++) {
                const x = x0 + i * pitch;
                doc.line(x, startY, x, yEnd);
            }
            for (let j = 0; j <= rows; j++) {
                const y = startY + j * pitch;
                doc.line(x0, y, xEnd, y);
            }
        }
    } else {
        // Ruled lines start one pitch below the head, so the first row has room to write.
        doc.setDrawColor(...WRITE_RULE);
        doc.setLineWidth(0.2);
        for (const [x0, x1] of cols) {
            for (let y = startY + pitch; y <= bottom + EPS; y += pitch) {
                doc.line(x0, y, x1, y);
            }
        }
    }

    if (cols.length === 2) {
        const gutterX = cols[0][1] + GUTTER / 2;
        doc.setDrawColor(...DIVIDER);
        doc.setLineWidth(0.35);
        doc.line(gutterX, startY, gutterX, bottom);
    }

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);
    drawExportIdFooter(ctx, exportId, 1);
}
