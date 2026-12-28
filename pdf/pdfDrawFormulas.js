// =============================================================
// pdf/pdfDrawFormulas.js — Formula reference sheet for PDF export
// =============================================================
import { latexToText, drawSup, drawDisplayLine, PRINT_INK, PRINT_MUTED } from './pdfHelpers.js';
import { formulaCardsFor } from '../core/formulaSheet.js';

const _CARD_BG  = [246, 248, 252];
const _CARD_BD  = [170, 170, 170];   // card outline that survives a greyscale laser
const _HDR_CLR  = [30,  41,  59];   // slate-800
const _FML_CLR  = [55,  65,  81];   // slate-700
const _HNT_CLR  = [100, 116, 139];  // slate-500
const _ACCENT   = [4, 120, 87];     // emerald-700: white headings on it are 5.5:1

/**
 * Draw a standalone formula reference sheet page for one set.
 * The cards are the ones the set's questions need (core/formulaSheet.js).
 * @param {object} ctx   - PDF context from buildCtx()
 * @param {object[]} questions - the questions printed in this set
 * @param {number} pScale - per-page font scale
 * @param {{ setIndicator?: string }} [opts] - "SET 2" in a batch, so a loose sheet can be matched to its set
 */
export function drawFormulaSheet(ctx, questions, pScale, { setIndicator = '' } = {}) {
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;

    pScale = pScale || 1;
    const availW = PAGE_WIDTH - MARGIN * 2;
    // The embedded "latin" font subset has no glyphs for the math symbols these
    // formulas use (π, θ, √, ≤, sin⁻¹, →, …), so they silently vanish in the
    // PDF — not just on the helvetica fallback. Downgrade them to ASCII spellings
    // ("pi", "theta", "sin^-1") unconditionally so the sheet is always readable.
    // Draw mode: drawSup() renders π, θ, √, ≤, →, superscripts itself.
    const safe = s => latexToText(String(s || ''), { draw: true });

    // The cards this set's questions need. Nothing to show means no sheet page.
    const cards = formulaCardsFor(questions);
    if (cards.length === 0) return;

    // Page header — the worksheet's monochrome voice: slanted capitals over a
    // 1.5 pt black rule, no toner-heavy fill band.
    const headerH = 14 * pScale;
    const drawSheetHead = (label, note) => {
        drawDisplayLine(doc, label, MARGIN, MARGIN + 9 * pScale, { fontPt: 12 * pScale, color: PRINT_INK, pdfFont });
        if (note) {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(7 * pScale);
            doc.setTextColor(...PRINT_MUTED);
            doc.text(note, PAGE_WIDTH - MARGIN, MARGIN + 9 * pScale, { align: 'right' });
        }
        doc.setDrawColor(...PRINT_INK);
        doc.setLineWidth(0.53);
        doc.line(MARGIN, MARGIN + headerH - 2 * pScale, PAGE_WIDTH - MARGIN, MARGIN + headerH - 2 * pScale);
    };
    drawSheetHead('Formula sheet', [setIndicator, 'Keep this sheet beside you as you work.'].filter(Boolean).join('  ·  '));

    // Two-column grid layout
    const cols       = 2;
    const gutter     = 4 * pScale;
    const colW       = (availW - gutter) / cols;
    const startY     = MARGIN + headerH + 4 * pScale;
    const maxY       = PAGE_HEIGHT - MARGIN - 6 * pScale;

    const colX = [MARGIN, MARGIN + colW + gutter];
    const colY = [startY, startY];

    const titleFontPt   = 7.5 * pScale;
    const formulaFontPt = 6.8 * pScale;
    const hintFontPt    = 6   * pScale;
    const lineH         = 4.8 * pScale;
    const cardPad       = 3   * pScale;
    const cardGap       = 2.5 * pScale;

    // Pre-measure each card height so we can flow them into columns
    function measureCard(card) {
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(titleFontPt);
        const titleH = 5 * pScale;

        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(formulaFontPt);
        const totalLines = card.formulas.reduce((sum, f) => {
            return sum + doc.splitTextToSize(safe(f), colW - cardPad * 2).length;
        }, 0);

        const hintH = card.hint ? lineH : 0;
        return cardPad + titleH + totalLines * lineH + hintH + cardPad;
    }

    // Draw a single formula card. Caller must verify the card fits before calling.
    function drawCard(card, cx, cy, cw, cardH) {
        // Card background
        doc.setFillColor(..._CARD_BG);
        doc.setDrawColor(..._CARD_BD);
        doc.setLineWidth(0.25);
        doc.roundedRect(cx, cy, cw, cardH, 1.5, 1.5, 'FD');

        // Accent bar on left edge
        doc.setFillColor(..._ACCENT);
        doc.roundedRect(cx, cy, 1.2, cardH, 0.6, 0.6, 'F');

        let iy = cy + cardPad + 4.5 * pScale;

        // Card title
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(titleFontPt);
        doc.setTextColor(..._HDR_CLR);
        drawSup(doc, safe(card.name), cx + cardPad + 1.5, iy, titleFontPt);
        iy += lineH * 0.2;

        // Formula lines
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(formulaFontPt);
        doc.setTextColor(..._FML_CLR);
        card.formulas.forEach(f => {
            const fLines = doc.splitTextToSize(safe(f), cw - cardPad * 2 - 1.5);
            fLines.forEach(line => {
                iy += lineH;
                drawSup(doc, line, cx + cardPad + 1.5, iy, formulaFontPt);
            });
        });

        // Optional hint line
        if (card.hint) {
            iy += lineH;
            doc.setFont(pdfFont, pdfFont === 'helvetica' ? 'italic' : 'normal');
            doc.setFontSize(hintFontPt);
            doc.setTextColor(..._HNT_CLR);
            drawSup(doc, safe(card.hint), cx + cardPad + 1.5, iy, hintFontPt);
        }
    }

    // Place cards into columns. If a card doesn't fit in the shorter column,
    // try the other one; if neither fits, return remaining cards for next page.
    function placeCards(remaining) {
        const overflow = [];
        for (const card of remaining) {
            const cardH = measureCard(card);
            // Prefer the shorter column for balance
            const tryOrder = colY[0] <= colY[1] ? [0, 1] : [1, 0];
            let placed = false;
            for (const col of tryOrder) {
                if (colY[col] + cardH <= maxY) {
                    drawCard(card, colX[col], colY[col], colW, cardH);
                    colY[col] += cardH + cardGap;
                    placed = true;
                    break;
                }
            }
            if (!placed) overflow.push(card);
        }
        return overflow;
    }

    function drawFooter() {
        doc.setFont(pdfFont, pdfFont === 'helvetica' ? 'italic' : 'normal');
        doc.setFontSize(6 * pScale);
        doc.setTextColor(..._HNT_CLR);
        doc.text('These are the formulas the questions on this worksheet use.', PAGE_WIDTH / 2, PAGE_HEIGHT - MARGIN - 2 * pScale, { align: 'center' });
    }

    // First page: header is already drawn above
    let remaining = placeCards(cards);
    drawFooter();

    // Continuation pages — header repeats so the sheet is self-explanatory
    while (remaining.length > 0) {
        doc.addPage();
        if (ctx.drawWatermark) ctx.drawWatermark();

        drawSheetHead('Formula sheet (continued)', setIndicator);

        colY[0] = startY;
        colY[1] = startY;
        remaining = placeCards(remaining);
        drawFooter();
    }
}
