// =============================================================
// pdf/pdfExport.js — PDF export orchestrator (Maths Question Sets Edition)
// =============================================================
import { state, syncSettingsFromDOM } from '../core/state.js';
import { showToast } from '../ui/toast.js';
import { generateSetBands } from '../generators/mathsQuestionGen.js';
import { defaultSubOpKeys } from '../generators/subOps.js';
import { repeatKey } from '../generators/repeatKey.js';
import { loadJSPDF, loadFontForPDF, registerCachedFontFace, aliasBoldToRegular, FONT_SELECT_MAP } from './pdfFonts.js';
import { buildCtx, drawPageHead, PRINT_BANDS, PRINT_INK, PRINT_MUTED, drawSetFooter, drawSourceLabel, drawExportIdFooter, makeExportId, latexToText, hasFraction, drawFractionClue, fracGeometry, drawText, setLatexAsciiFallback, fontGlyphTest, drawSup, measureSup } from './pdfHelpers.js';
import { pdfMarkup, plainText, setCuesShown } from '../core/semanticMarkup.js';
// PAYMENTS: import access helpers — replace session.js backend stub when server is ready
import { requestedExportCopies, requestedSameCopies, FREE_LIMITS, hasFeature } from '../payments/access.js';
import { splitForCopies } from '../core/exportPlan.js';
import { FEATURE } from '../payments/config.js';
import { getOutcomesForTopics, getQuestionOutcomeCodes } from '../core/outcomes.js';
import { drawFormulaSheet } from './pdfDrawFormulas.js';
import { formulaCardsFor } from '../core/formulaSheet.js';
import { drawBlankWorkPage, LINE_PITCH_MM } from './pdfDrawBlank.js';
import { checkedNote } from '../core/checked.js';
import { drawPrimDiagramPDF } from './pdfPrims.js';
import { preferredHeightMM } from '../renderers/diagramPrims.js';
import { ink } from '../core/ink.js';
import { maxPerPage } from '../core/density.js';
import { drawDiffIcon } from './pdfIcons.js';
import { parseMcqOptions, isMcqGrid, isLongKeyAnswer, keyDrawingMM, sketchOf } from '../renderers/questionLayout.js';
import { topicPill } from '../core/topicPill.js';
import { glue, gluedWhole, pieces, ungluedText } from './pdfWrap.js';
import { packWorkedRows, workedAnswerText, WORKED_INK } from '../core/worked.js';
import { guideNote, spectrumLayout } from '../core/spectrum.js';
import { TICK, TICK_KEY, guideLines, shortCriteria, markedSegments, marksText, ticksOf, totalMarks, withoutTicks, workingLines, marksOf } from '../core/marks.js';
import { codeChipsFor, anyCodeVisible, codeVisible } from '../core/codeSystems.js';
import { DEFAULT_TITLE, SOURCE_FOOT_CHARS, sourceLabel } from '../core/autoTitle.js';
import { activeTopicsOf, guideOf, sheetContents } from '../core/selection.js';
import { printableWatermark } from '../core/watermark.js';
import { drawSpectrum, spectrumTop, scoreLineY, SPECTRUM_GAP_MM } from './pdfSpectrum.js';

// Print text colours (core/ink.js): accents stay bright on bars, rules and
// fills; lettering takes the darker shade so it reads, and greys well, on paper.
const TEAL_INK  = ink([13, 148, 136]);   // italic emphasis in fonts with no italic
const MUTED_INK = PRINT_MUTED;           // secondary labels, #555 7.5:1 on white
const RULE_GREY = [120, 120, 120];       // write-in rules that must survive a greyscale laser
const SOFT_INK  = [71, 85, 105];         // text on light chips, 7:1

let isExporting = false;

// ─── PDF Diagram Drawing ──────────────────────────────────────────────────────
// Every diagram is built from the renderer-neutral primitives in
// renderers/diagramPrims.js and drawn by pdf/pdfPrims.js — the same primitives
// the on-screen SVG uses, so preview and print cannot drift.

function _drawDiagramInPDF(doc, diagram, x0, y0, w, h, ps, font) {
    if (!diagram) return;
    drawPrimDiagramPDF(doc, diagram, x0, y0, w, h, ps, font);
    // Restore defaults
    doc.setTextColor(15, 23, 42);
    doc.setDrawColor(100, 116, 139);
    doc.setFillColor(255, 255, 255);
}

/** An empty box to sketch in. */
function _drawSketchBox(doc, x, y, w, h) {
    doc.setDrawColor(190, 198, 208); doc.setLineWidth(0.25); doc.setLineDashPattern([], 0);
    doc.rect(x, y, w, h, 'S');
}

const TOPIC_COLOURS_RGB = {
    'Number': [59, 130, 246], 'Algebra': [139, 92, 246], 'Geometry': [16, 185, 129],
    'Statistics': [245, 158, 11], 'Financial Maths': [239, 68, 68],
    'Trigonometry': [6, 182, 212], 'Probability': [168, 85, 247],
    'Ratios & Rates': [14, 165, 233],
    'Integers': [59, 130, 246], 'Decimals': [59, 130, 246], 'Rounding': [59, 130, 246],
    'Fractions': [59, 130, 246], 'Percentages': [59, 130, 246],
};


/**
 * Draw a "Label: ___ / N = ___ %" score row.
 * Right-anchored: the % glyph ends exactly at `rightX`. The block grows leftward.
 *
 * @param {object} doc        jsPDF
 * @param {number} rightX     Right edge (where % ends)
 * @param {number} y          Baseline Y
 * @param {string} label      Label text (e.g. "Score:" or "TOTAL:")
 * @param {number} count      Total marks (the N in "/ N")
 * @param {object} opts       { fontPt, blankW, gap, color, lineColor, pdfFont }
 * @returns {number}          Left X of the drawn block
 */
function _drawScoreLine(doc, rightX, y, label, count, opts) {
    const { fontPt, blankW, gap, color, lineColor, pdfFont } = opts;
    doc.setFont(pdfFont, 'bold'); doc.setFontSize(fontPt); doc.setTextColor(...color);

    const pctStr = '%';
    const sepStr = `/ ${count}  =`;

    // Walk right→left, drawing each piece anchored to its right edge.
    let x = rightX;
    doc.text(pctStr, x, y, { align: 'right' });
    x -= doc.getTextWidth(pctStr) + gap;

    doc.setDrawColor(...lineColor); doc.setLineWidth(0.3); doc.setLineDashPattern([0.5, 1], 0);
    doc.line(x - blankW, y, x, y);
    doc.setLineDashPattern([], 0);
    x -= blankW + gap;

    doc.setFont(pdfFont, 'bold'); doc.setFontSize(fontPt); doc.setTextColor(...color);
    doc.text(sepStr, x, y, { align: 'right' });
    x -= doc.getTextWidth(sepStr) + gap;

    doc.setDrawColor(...lineColor); doc.setLineWidth(0.3); doc.setLineDashPattern([0.5, 1], 0);
    doc.line(x - blankW, y, x, y);
    doc.setLineDashPattern([], 0);
    x -= blankW + gap;

    doc.setFont(pdfFont, 'bold'); doc.setFontSize(fontPt); doc.setTextColor(...color);
    doc.text(label, x, y, { align: 'right' });
    return x - doc.getTextWidth(label);
}

/** Words for line wrapping, in text marked by glue(). A coordinate pair "(8, 25)" stays on one line. */
const WRAP_TOKEN_RE = /\(\d\u00a0marks?\)|\(\s*[-−]?\d+(?:\.\d+)?\s*,\s*[-−]?\d+(?:\.\d+)?\s*\)|\S+|\s+/g;
function wrapTokens(text) { return String(text).match(WRAP_TOKEN_RE) || []; }

/**
 * Wrap a maths answer or worked line for the answer key. It breaks only at a space
 * outside brackets, so a signed number ("-14.6") or a bracketed surd ("(4 ± 2√19)/6")
 * is never split. A piece wider than the line keeps its own line, rather than being
 * cut by character as jsPDF's splitTextToSize would cut it.
 */
export function wrapMathsLines(doc, text, width) {
    const parts = [], wide = (t) => measureSup(doc, ungluedText(t), doc.getFontSize());
    let depth = 0, cur = '';
    for (const ch of glue(text)) {
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
        if (ch === ' ' && depth === 0) { if (cur) parts.push(cur); cur = ''; }
        else cur += ch;
    }
    if (cur) parts.push(cur);
    // A bracketed reason in words, e.g. "(opposite angles of a cyclic quad sum
    // to 180°)", is prose, not maths: when it is wider than the line it wraps at
    // its own spaces, so it cannot run past the column into the next one.
    const words = parts.flatMap(p => (p.includes(' ') && /[A-Za-z]{3}/.test(p) && wide(p) > width)
        ? p.split(' ') : [p]).flatMap(p => pieces(p, t => wide(t) <= width));
    const lines = [];
    let line = '';
    for (const piece of words) {
        const next = line ? `${line} ${piece}` : piece;
        if (line && wide(next) > width) { lines.push(line); line = piece; }
        else line = next;
    }
    if (line) lines.push(line);
    return lines.length ? lines.map(ungluedText) : [''];
}

/**
 * Draw a single answer-key clue with the same bold/italic emphasis the
 * problem-set body uses (auto-bold verb, **bold**, *italic*). Wraps within
 * `maxW`, capped at `maxLines` lines (last line ellipsised if there's more).
 * Returns the number of lines actually drawn.
 */
function _drawKeyClueRich(doc, prefix, clue, x, y, {
    maxW, lineH, fontSizePt, pdfFont, color, maxLines = 3, dry = false,
}) {
    // The key shows every cue (the teacher's copy), so it uses the Easy form.
    // Plain text: the key summary carries no cue underline or bold (they clip in its compact rows).
    let rawClue = plainText(clue || '');
    // The key cell is one block, so its lines run on. A comma keeps two equations apart: "x + y = 7, x - y = 1".
    // A formula on a line of its own has no full stop, so one goes in before the next sentence.
    rawClue = rawClue.replace(/\$\n+(?=\$)/g, '$, ').replace(/\$\n+(?=[A-Z][a-z])/g, '$. ').replace(/\n+/g, ' ');

    // Each maths run moves to the next line whole when it fits there. Emphasis markers stay for the parser below.
    const fits = (t) => measureSup(doc, t, fontSizePt) <= maxW;
    const withLatex = glue(_convertMathAtomic(rawClue, '\x03', '\x04').replace(/\x03([^\x04]*)\x04/g, (_, m) => gluedWhole(m)));

    const segs = _parseEmphasisSegments(withLatex);
    let curX = x, curY = y, line = 0;

    // Draw the leading "N. " prefix in normal style first.
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(fontSizePt);
    doc.setTextColor(...color);
    if (!dry) doc.text(prefix, curX, curY);
    curX += doc.getTextWidth(prefix);

    const advanceLine = () => {
        line++;
        if (line >= maxLines) return false;
        curY += lineH;
        curX = x;
        return true;
    };

    for (const seg of segs) {
        const isBold   = !!seg.bold;
        const isItalic = !!seg.italic;
        const useNativeItalic = isItalic && pdfFont === 'helvetica';
        const style = isBold ? 'bold' : (useNativeItalic ? 'italic' : 'normal');
        const drawColor = (isItalic && !useNativeItalic) ? TEAL_INK : color;
        doc.setFont(pdfFont, style);
        doc.setTextColor(...drawColor);

        const tokens = wrapTokens(seg.t).flatMap(t => pieces(t, fits, { deep: true }).flatMap((p, i) => (i ? [' ', p] : [p]))).map(ungluedText);
        for (const token of tokens) {
            const tw = measureSup(doc, token, fontSizePt);
            if (token.trim() === '') { curX += tw; continue; }
            if (curX + tw > x + maxW + 0.5 && curX > x) {
                if (!advanceLine()) {
                    // Out of lines — ellipsise on the previous line and stop.
                    doc.setFont(pdfFont, 'normal');
                    doc.setTextColor(...color);
                    if (!dry) doc.text('…', curX, curY);
                    return line + 1;
                }
                doc.setFont(pdfFont, style);
                doc.setTextColor(...drawColor);
            }
            curX = dry ? curX + tw : drawSup(doc, token, curX, curY, fontSizePt);
        }
    }
    return line + 1;
}

/**
 * Parse a clue string (AFTER LaTeX→text conversion but with emphasis markers
 * still present) into an array of {t, bold, italic} segments.
 */
function _parseEmphasisSegments(text) {
    const segs = [];
    // Match ** bold ** and * italic * markers
    // Concepts and constraints both arrive as **bold** (pdfMarkup).
    const re = /(\*\*([^*]+)\*\*(?!\*)|(?<![*\w)\]])\*([^*\s][^*]*?)\*(?![*\w(]))/g;
    let lastIdx = 0, m;
    while ((m = re.exec(text)) !== null) {
        if (m.index > lastIdx) segs.push({ t: text.slice(lastIdx, m.index), bold: false, italic: false });
        if (m[0].startsWith('**')) segs.push({ t: m[2], bold: true,  italic: false });
        else                        segs.push({ t: m[3], bold: false, italic: true  });
        lastIdx = m.index + m[0].length;
    }
    if (lastIdx < text.length) segs.push({ t: text.slice(lastIdx), bold: false, italic: false });
    return segs;
}

/**
 * Convert every $...$ math region in a clue to unicode and wrap it in atomic
 * sentinels (open…close) so the inline renderer can keep each expression on a
 * single line instead of breaking it between operators. Bold/italic emphasis
 * markers are left intact (they live in the prose and may even surround a math
 * region, e.g. the auto-bolded verb "Find $x$:"). Escaped \$ are preserved as
 * literal dollar signs.
 */
function _convertMathAtomic(clue, open, close) {
    const safe = (clue || '').replace(/\\\$/g, '\x00');
    return safe
        // Punctuation right after the maths joins the atom, so a line never
        // starts with the "," or "?" that belongs to it ("by $13{:}30$, what…").
        .replace(/\$([^$]+)\$([,.;:?!)%]*)/g, (_, inner, punct) =>
            open + latexToText('$' + inner.split('\x00').join('\\$') + '$', { draw: true }) + punct + close)
        .split('\x00').join('$');
}

/**
 * Draw clue text inline, switching font weight for **bold** and *italic* markers.
 * LaTeX is converted to unicode before rendering.
 * Returns the Y baseline of the last drawn line.
 *
 * @param {object} doc    jsPDF instance
 * @param {string} clue   Raw clue string (with LaTeX and emphasis markers)
 * @param {number} x      Left edge of text column (mm)
 * @param {number} y      Baseline Y for first line (mm)
 * @param {number} maxW   Maximum line width (mm)
 * @param {number} fontSizePt
 * @param {string} pdfFont
 * @param {number[]} color  [r, g, b]
 * @param {number} lineH  Line height (mm)
 * @returns {number}  Final baseline Y after last drawn character
 */
export function _drawClueInline(doc, clue, x, y, maxW, fontSizePt, pdfFont, color, lineH, difficulty = 'Easy') {
    // "Find a and b" keeps its two letters on one line.
    clue = (clue || '').replace(/\$([a-zA-Z])\$ and \$([a-zA-Z])\$/g, '$$$1\\text{ and }$2$$');
    // Multi-line clues (stem\nequation[\nequation2]) — draw stem, then each
    // equation line indented on its own line with a full lineH gap.
    const nlIdx = (clue || '').indexOf('\n');
    if (nlIdx !== -1) {
        const stem = clue.slice(0, nlIdx).trim();
        const eqs  = clue.slice(nlIdx + 1).split('\n');
        let curY = _drawClueInline(doc, stem, x, y, maxW, fontSizePt, pdfFont, color, lineH, difficulty);
        for (const eq of eqs) {
            const trimmed = eq.trim();
            const nextY = curY + lineH;
            if (hasFraction(trimmed)) {
                // An equation-only line carrying \frac{}{} is itself exactly the
                // single-line fraction clue drawFractionClue already stacks
                // correctly (numerator / bar / denominator) — it only stayed
                // unreached before because the *whole* "stem\nequation" clue
                // never counted as single-line at the call site, so it fell
                // through to plain text and flattened to "t/9" instead of a
                // stacked fraction. Use the real reported footprint (not the
                // fixed lineH) to place whatever comes next, or the diagram/
                // working section below would collide with the denominator.
                const r = drawFractionClue(doc, trimmed, x + 2, nextY, { fontSizePt, pdfFont, color });
                curY = nextY + r.belowBaseline;
            } else {
                curY = _drawClueInline(doc, trimmed, x + 2, nextY, maxW - 2, fontSizePt, pdfFont, color, lineH, difficulty);
            }
        }
        return curY;
    }

    // Cues from the prompt markup ({{concept}} / {{constraint}}) become emphasis markers.
    // The keyword verb colouring is gone; command verbs print like any other word.
    const rawClue = pdfMarkup(clue, difficulty);

    // Convert $...$ math to unicode and mark each expression as an ATOMIC unit
    // (between \x03…\x04), keeping the **bold**/*italic* markers. Emphasis is
    // then parsed on the prepared string; a segment may interleave breakable
    // prose with atomic math runs.
    const ATOM_O = '\x03', ATOM_C = '\x04';
    const prepared = _convertMathAtomic(rawClue, ATOM_O, ATOM_C);
    const segs = _parseEmphasisSegments(glue(prepared));
    let curX = x, curY = y;

    // Bold uses font weight (works on every font we ship). Italic: helvetica
    // supports it natively; the custom fonts (Inter/Roboto/Lora/Comic) only ship
    // normal+bold TTFs, so we substitute a teal accent colour so emphasis stays
    // visible. Re-applied after every Y advance.
    const applyStyle = (seg) => {
        const useNativeItalic = seg.italic && pdfFont === 'helvetica';
        doc.setFont(pdfFont, seg.bold ? 'bold' : (useNativeItalic ? 'italic' : 'normal'));
        doc.setFontSize(fontSizePt);
        doc.setTextColor(...((seg.italic && !useNativeItalic) ? TEAL_INK : color));
    };
    // Last-resort break for a token wider than the whole column (e.g. a lone
    // math expression too wide to fit) — split it character-by-character.
    const charBreak = (token, seg) => {
        let buf = '';
        for (const ch of token) {
            const next = buf + ch;
            if (curX + measureSup(doc, next, fontSizePt) > x + maxW + 0.5 && buf) {
                drawSup(doc, buf, curX, curY, fontSizePt);
                curY += lineH; curX = x; applyStyle(seg);
                buf = ch;
            } else { buf = next; }
        }
        if (buf) { curX = drawSup(doc, buf, curX, curY, fontSizePt); }
    };
    // Atomic run: keep the whole math expression on one line — wrap it as a unit
    // to the next line if it doesn't fit, and only char-break if it alone is
    // wider than the column. This stops expressions splitting between operators.
    const drawUnit = (marked, seg) => {
        const text = ungluedText(marked);
        const w = measureSup(doc, text, fontSizePt);
        if (w > maxW + 0.5) {
            // Wider than the column: it breaks before an operator, and only a single part wider still is cut.
            const parts = pieces(gluedWhole(text), t => measureSup(doc, t, fontSizePt) <= maxW + 0.5, { deep: true }).map(ungluedText);
            if (parts.length < 2) { charBreak(text, seg); return; }
            parts.forEach((p, i) => { if (i) curX += measureSup(doc, ' ', fontSizePt); drawUnit(p, seg); });
            return;
        }
        if (curX + w > x + maxW + 0.5 && curX > x) { curY += lineH; curX = x; applyStyle(seg); }
        curX = drawSup(doc, text, curX, curY, fontSizePt);
    };
    // Prose run: wrap on word boundaries.
    const drawWrapped = (text, seg) => {
        const tokens = wrapTokens(text).map(t => ungluedText(t));
        for (const token of tokens) {
            const tw = measureSup(doc, token, fontSizePt);
            if (token.trim() === '') { curX += tw; continue; }
            if (curX + tw > x + maxW + 0.5 && curX > x) { curY += lineH; curX = x; applyStyle(seg); }
            if (tw > maxW + 0.5) { charBreak(token, seg); continue; }
            curX = drawSup(doc, token, curX, curY, fontSizePt);
        }
    };

    // Every piece in drawing order: atomic maths runs and prose tokens (words and spaces).
    // A segment may interleave prose with atomic math runs (\x03…\x04).
    const run = [];
    for (const seg of segs) {
        const parts = seg.t.split(/(\x03[^\x04]*\x04)/);
        for (const part of parts) {
            if (!part) continue;
            if (part.charCodeAt(0) === 3) run.push({ unit: true, t: part.slice(1, -1), seg });
            else for (const tok of wrapTokens(part.replace(/[\x03\x04]/g, ''))) run.push({ unit: false, t: tok, seg });
        }
    }
    const isSpace = (pc) => !pc.unit && pc.t.trim() === '';
    for (let i = 0; i < run.length; i++) {
        const pc = run[i];
        applyStyle(pc.seg);
        // A word is every piece between two spaces: "$x$-coordinate" or "$4.5$." is one word,
        // so a line never breaks between the maths and the text joined to it.
        if (!isSpace(pc) && (i === 0 || isSpace(run[i - 1])) && curX > x) {
            let w = 0;
            for (let j = i; j < run.length && !isSpace(run[j]); j++) {
                applyStyle(run[j].seg);
                w += measureSup(doc, ungluedText(run[j].t), fontSizePt);
            }
            applyStyle(pc.seg);
            if (curX + w > x + maxW + 0.5 && w <= maxW + 0.5) { curY += lineH; curX = x; applyStyle(pc.seg); }
        }
        if (pc.unit) drawUnit(pc.t, pc.seg);
        else         drawWrapped(pc.t, pc.seg);
    }
    return curY;
}

const DIFF_RGB = { Easy: [16, 185, 129], Medium: [245, 158, 11], Hard: [239, 68, 68] };

/**
 * Generate a fresh set of questions for one export copy.
 */
export function createQuestionSets(cfg, seed, avoidKeys = null) {
    const topics = activeTopicsOf(state);
    if (topics.length === 0) return null;
    const n = 30; // always generate enough to fill the selected page count
    const showFormulas = state.settings.showFormulas;
    const stage        = state.stage ?? 'Stage 4';
    const includePath  = state.includePath ?? false;
    // The same sub-op choice as the preview (main.js generateAll): each topic's saved list,
    // or its defaults. Sending only the saved lists left a review-only topic (Stage 4
    // review in Stage 5, unticked by default) with nothing to draw, so sets 2 onwards were blank.
    const subOpsFilter = Object.fromEntries(topics.map(t => [t, state.selectedSubOps[t] ?? defaultSubOpKeys(t, stage, includePath)]));
    return generateSetBands({
        subTopics: topics, subOpsFilter, count: n, seed, showFormulas, stage, includePath, avoidKeys,
    });
}

/**
 * Page-wide layout constants for a question page (pure: derived from ctx,
 * settings and the page scale).
 */
function _questionPageMetrics(ctx, pScale) {
    const { PAGE_WIDTH, PAGE_HEIGHT, MARGIN } = ctx;
    const cfg = state.settings;
    const cols = cfg.cols || 2;
    const availW = PAGE_WIDTH - MARGIN * 2;
    return {
        pScale, cols, availW, PAGE_WIDTH, PAGE_HEIGHT, MARGIN,
        colW: (availW - (cols - 1) * 8) / cols,
        showTopic:          cfg.showTopic || false,
        showOutcomeChips:   (cfg.psShowOutcomeChips && anyCodeVisible(cfg, 'worksheet')) || false,
        showOutcomesHeader: (cfg.psShowOutcomesHeader && anyCodeVisible(cfg, 'worksheet')) || false,
        capPages:           cfg.psCapPages || 0,
        maxPerPage:         maxPerPage(cfg.questionDensity),   // 0 = no limit (compact)
        showDiagrams:       cfg.showDiagrams !== false,   // default true
        stage:              state.stage ?? 'Stage 4',
        DIAG_H:             30 * pScale,                  // allocated height (mm) per diagram
        chipFontPt:         5.5 * pScale,
        // 8 mm working-line pitch: room to write a line of working between
        // rules (it was 5 mm, too tight for a pen). Same pitch as the preview's
        // working rows and the blank working page's writing lines.
        workingLineSpacing: LINE_PITCH_MM,
        answerLineSpacing:  9 * pScale,
        itemGap:            6 * pScale,
        // Padding between major item sections (12pt ≈ 4.2mm) — gives the
        // question, working area and answer track distinct visual zones.
        SECTION_PAD:        4.2 * pScale,
        // Content stops above the grade guide (drawn on every question page).
        pageBottom:         spectrumTop(PAGE_HEIGHT, MARGIN) - SPECTRUM_GAP_MM,
        spectrum:           null,                          // set per band by drawQuestionPage
        worked:             false,                         // worked-answers copy (set by drawQuestionPage)
    };
}

// ── Worked answers ──────────────────────────────────────────────
// The worked copy is the student sheet with each question's working written on
// its working lines and the answer on its answer track, in blue ink. Rows sit on
// the rules when they fit; with more rows than rules they close up (down to
// WORKED_MIN_PITCH) inside the same area, so the item keeps its height; only
// past that does the area gain extra rules.
const WORKED_PT       = 8.5;   // ink size (pt, × page scale)
const WORKED_PT_SMALL = 7.5;   // used when the rows have to close up
const WORKED_PT_TINY  = 6.5;   // last size tried before the area grows
const WORKED_MIN_PITCH = 4.4;  // mm between ink baselines at the closest (8.5 and 7.5 pt)
const WORKED_MIN_PITCH_TINY = 3.6; // mm, at 6.5 pt
const WORKED_ROW_LIFT = 1.0;   // mm a baseline sits above its rule
const TICK_MM = 2.3;          // width of the tick beside a line that earns a mark (at WORKED_PT)
const WORKED_ANS_PT   = 9;     // answer on the track (pt, × page scale)

/** Rows of working for a question at `pt`, wrapped to `width` (mm). */
function _workedRows(doc, item, width, pt, pdfFont, maxRows) {
    if (!item.worked) return [];
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(pt);
    const segs = markedSegments(item).map(sg => ({ ...sg, text: latexToText(sg.text, { draw: true }),
        join: sg.join == null ? undefined : latexToText(sg.join, { draw: true }) }));
    const room = (t) => ticksOf(t) * (TICK_MM + 0.6) * (pt / WORKED_PT);
    const wrap = (t, w) => {
        const lines = wrapMathsLines(doc, withoutTicks(t), w - room(t));
        return [...lines.slice(0, -1), lines.at(-1) + TICK.repeat(ticksOf(t))];
    };
    return packWorkedRows(segs, width, t => measureSup(doc, withoutTicks(t), pt) + room(t), wrap, { maxRows });
}

/**
 * Where the working ink goes for one question: the rows, the number of rules
 * (at least the student sheet's), and each row's baseline as an offset from the
 * "Working" label's baseline. Also the answer, as rows for the answer track.
 */
function _workedLayout(ctx, m, item, workingCount) {
    const { doc, pdfFont } = ctx;
    const { pScale, colW, SECTION_PAD, workingLineSpacing } = m;
    const inkW = colW - 15;                 // clueX + 1 to just inside the rules' end
    const out = { rows: [], baselines: [], lines: workingCount, pt: WORKED_PT * pScale, ans: null };

    if (workingCount > 0 && item.worked) {
        const capOf = (pt) => pt * 0.3528 * 0.72;
        // Offsets from the label baseline: rule k (1-based) is at PAD + k × spacing.
        const plan = (rows, n, pt) => {
            const ruleY = (k) => SECTION_PAD + k * workingLineSpacing;
            if (rows <= n) return { pitch: workingLineSpacing, baselines: rows === 0 ? [] : Array.from({ length: rows }, (_, k) => ruleY(k + 1) - WORKED_ROW_LIFT) };
            const lastBase = ruleY(n) - WORKED_ROW_LIFT;
            const firstBase = 2.6 + capOf(pt);         // clear of the "Working" label above
            const pitch = Math.min(workingLineSpacing, (lastBase - firstBase) / (rows - 1));
            const minPitch = pt < WORKED_PT_SMALL * pScale ? WORKED_MIN_PITCH_TINY : WORKED_MIN_PITCH;
            if (pitch < minPitch * Math.max(1, pScale)) return null;
            return { pitch, baselines: Array.from({ length: rows }, (_, k) => lastBase - (rows - 1 - k) * pitch) };
        };
        let chosen = null;
        // Working goes down the page, one step a line: first try every step on its own
        // row (closed up, smaller ink), and only then pack steps side by side.
        for (const maxRows of [Infinity, workingCount]) {
            for (const base of [WORKED_PT, WORKED_PT_SMALL, WORKED_PT_TINY]) {
                const pt = base * pScale;
                const rows = _workedRows(doc, item, inkW, pt, pdfFont, maxRows);
                const p = plan(rows.length, workingCount, pt);
                if (p) { chosen = { rows, pt, n: workingCount, ...p }; break; }
            }
            if (chosen) break;
        }
        if (!chosen) {
            // More working than the area holds even closed up: add rules until it fits.
            const pt = WORKED_PT_TINY * pScale;
            const rows = _workedRows(doc, item, inkW, pt, pdfFont, workingCount);
            let n = workingCount, p = null;
            while (!(p = plan(rows.length, n, pt))) n++;
            chosen = { rows, pt, n, ...p };
        }
        out.rows = chosen.rows;
        out.closed = chosen.pitch < workingLineSpacing;   // rows closer than the rules: re-rule under them
        out.pt = chosen.pt;
        out.lines = chosen.n;
        out.baselines = chosen.baselines;
    }

    // The answer: on the track when it fits. A longer answer (a sentence, a reason)
    // first gets a longer track, reaching left towards the working; only past that
    // is it wrapped, the last row on the track and the rows before it stacked above
    // (right-aligned, so the label stays clear).
    const raw = workedAnswerText(item);
    if (raw) {
        const rightEdge = colW - 4;                          // offsets from itemX
        const trackLength = Math.min(46 * pScale, colW - 26);
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8 * pScale);
        const wideTrack = Math.max(trackLength, rightEdge - 2 - doc.getTextWidth('Answer:') - 2);
        const text = latexToText(raw, { draw: true });
        doc.setFont(pdfFont, 'bold');
        const widthAt = (pt) => { doc.setFontSize(pt); return measureSup(doc, text, pt); };
        let pt = WORKED_ANS_PT * pScale, track = trackLength;
        if (widthAt(pt) > track - 1) pt = WORKED_PT_SMALL * pScale;
        if (widthAt(pt) > track - 1) track = Math.min(wideTrack, Math.max(trackLength, widthAt(pt) + 2));
        doc.setFontSize(pt);
        let rows = [text];
        if (measureSup(doc, text, pt) > track - 1) {
            rows = wrapMathsLines(doc, text, rightEdge - 9);
            const last = rows[rows.length - 1];
            if (measureSup(doc, last, pt) > track - 1) rows.splice(rows.length - 1, 1, ...wrapMathsLines(doc, last, track - 1));
        }
        const rowH = pt * 0.3528 * 1.35;
        out.ans = { rows, pt, rowH, track, aboveH: (rows.length - 1) * rowH };
    }
    return out;
}

/** A marker's tick, its right end at x and its foot on the baseline y. The PDF fonts have no such letter. */
function _drawTick(doc, x, y, w) {
    doc.setDrawColor(...WORKED_INK);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([], 0);
    doc.lines([[w * 0.35, w * 0.4], [w * 0.65, -w]], x - w, y - w * 0.4, [1, 1], 'S');
}

const GUIDE_PT = 7, GUIDE_ROW_MM = 3.3;
/** The marking guide of a long question, wrapped: [{ text, first }], `first` on the line that starts a mark. */
function _guideRows(ctx, m, item) {
    const { doc, pdfFont } = ctx;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(GUIDE_PT * m.pScale);
    return guideLines(item).flatMap(g => wrapMathsLines(doc, latexToText(g.text, { draw: true }), m.colW - 9 - 4 - 4 * m.pScale)
        .map((text, i) => ({ text, first: g.tick && i === 0 })));
}
const _guideH = (rows, pScale) => (rows.length ? (rows.length * GUIDE_ROW_MM + 1.5) * pScale : 0);
function _drawGuide(ctx, m, rows, x, y) {
    const { doc, pdfFont } = ctx, pt = GUIDE_PT * m.pScale;
    rows.forEach(({ text, first }, i) => {
        const base = y + i * GUIDE_ROW_MM * m.pScale;
        if (first) _drawTick(doc, x + 2 * m.pScale, base, 1.8 * m.pScale);
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(pt);
        doc.setTextColor(...MUTED_INK);
        drawSup(doc, text, x + 3.5 * m.pScale, base, pt);
    });
    return y + _guideH(rows, m.pScale);
}

/** Write the working rows (worked copy), with a tick at the right for each mark. `y` is the "Working" label's baseline. */
function _drawWorkedRows(ctx, q, clueX, y, rightX) {
    const { doc, pdfFont } = ctx;
    const w = q.worked;
    if (!w || !w.rows.length) return;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(w.pt);
    doc.setTextColor(...WORKED_INK);
    const tickW = TICK_MM * (w.pt / WORKED_PT);
    w.rows.forEach((row, i) => {
        const base = y + w.baselines[i];
        drawSup(doc, withoutTicks(row), clueX + 1, base, w.pt);
        for (let k = 0; k < ticksOf(row); k++) _drawTick(doc, rightX - k * (tickW + 0.6), base, tickW);
    });
}

/**
 * Optional outcomes header strip. Returns the vertical space it consumed
 * (0 when the strip is off or there are no outcomes to list).
 */
function _drawOutcomesStrip(ctx, m, y, { dry = false } = {}) {
    const { doc, pdfFont } = ctx;
    const { pScale, MARGIN, availW, stage } = m;
    if (!m.showOutcomesHeader) return 0;
    const activeTopics = activeTopicsOf(state);
    const outcomes = getOutcomesForTopics(activeTopics, stage);
    if (outcomes.length === 0) return 0;

    const hdr_y = y;
    const hdr_pad = 2 * pScale;
    const fontPt = 5.5 * pScale;
    const rowH = 5.2 * pScale;                       // one row of pills
    const pillH = 3.8 * pScale;
    // Baseline that centres cap-height text vertically inside a pill
    const capH = fontPt * 0.3528 * 0.72;
    const pillBaseline = (rowTop) => rowTop + (rowH - pillH) / 2 + pillH / 2 + capH / 2;
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(fontPt);
    const labelW = doc.getTextWidth('OUTCOMES') + 3 * pScale;
    // One pill per code system on for the worksheet: NESA first, then the other
    // systems' codes for the same focus area (the non-NESA pills print in grey).
    const tokens = [];
    outcomes.forEach(o => {
        codeChipsFor(o.code, state.settings, 'worksheet').forEach(chip =>
            tokens.push({ o, text: chip.text, ac: chip.systemId !== 'nesa' }));
    });
    // Pass 1: flow the pills onto as many rows as they need (never drop an outcome).
    const rows = [[]];
    let rx = MARGIN + hdr_pad + labelW;
    tokens.forEach(t => {
        const codeW = doc.getTextWidth(t.text) + 3 * pScale;
        if (rx + codeW > MARGIN + availW - hdr_pad && rows[rows.length - 1].length) { rows.push([]); rx = MARGIN + hdr_pad + labelW; }
        rows[rows.length - 1].push({ t, codeW, x: rx });
        rx += codeW + 2 * pScale;
    });
    const hdr_h = rows.length * rowH + 1.6 * pScale;
    if (dry) { doc.setFont(pdfFont, 'normal'); return hdr_h + 6 * pScale; }
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(170, 170, 170);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, hdr_y, availW, hdr_h, 1.5, 1.5, 'FD');
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(fontPt);
    doc.setTextColor(...SOFT_INK);
    doc.text('OUTCOMES', MARGIN + hdr_pad, pillBaseline(hdr_y + 0.8 * pScale));
    // Pass 2: draw the pills
    rows.forEach((row, ri2) => {
        const rowTop = hdr_y + 0.8 * pScale + ri2 * rowH;
        row.forEach(({ t, codeW, x }) => {
            if (t.ac) {
                // ACARA codes: neutral grey, as the question meta chips are.
                doc.setFillColor(243, 245, 250);
                doc.setDrawColor(160, 160, 160);
                doc.roundedRect(x, rowTop + (rowH - pillH) / 2, codeW, pillH, 1, 1, 'FD');
                doc.setTextColor(...SOFT_INK);
                doc.text(t.text, x + 1.5 * pScale, pillBaseline(rowTop));
                return;
            }
            const pillColor = t.o.appliesAll ? [99, 102, 241] : [16, 185, 129];
            doc.setFillColor(...pillColor.map(c => Math.round(c * 0.15 + 255 * 0.85)));
            doc.setDrawColor(...pillColor.map(c => Math.round(c * 0.3 + 255 * 0.7)));
            doc.roundedRect(x, rowTop + (rowH - pillH) / 2, codeW, pillH, 1, 1, 'FD');
            doc.setTextColor(...ink(pillColor));
            doc.text(t.text, x + 1.5 * pScale, pillBaseline(rowTop));
        });
    });
    // First question must clear the strip by a cap-height or more, and the
    // column divider should start below it rather than cut through it.
    return hdr_h + 6 * pScale;
}

/**
 * Topic pill + outcome-chip descriptors for an item's meta row, with widths
 * measured in the current font. `padW` is the horizontal padding added to the
 * measured text (the height estimate and the drawing pass historically use
 * different paddings — see _measureMetaH).
 */
function _metaPills(ctx, m, item, itemCodes, topicPad, chipPad) {
    const { doc, pdfFont } = ctx;
    const { pScale, chipFontPt } = m;
    const pills = [];
    if (m.showTopic && item.topic) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(6 * pScale);
        const label = topicPill(item).toUpperCase();
        pills.push({ text: label, w: doc.getTextWidth(label) + topicPad, style: 'topic' });
    }
    if (itemCodes.length > 0) {
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(chipFontPt);
        // One chip per code system on for the worksheet, NESA first (core/codeSystems.js).
        itemCodes.forEach(code => {
            codeChipsFor(code, state.settings, 'worksheet').forEach(chip =>
                pills.push({ text: chip.text, w: doc.getTextWidth(chip.text) + chipPad, style: 'chip' }));
        });
    }
    return pills;
}

/** Height reserved for the combined meta row (topic pill + outcome chips on one centred line). */
function _measureMetaH(ctx, m, item, itemCodes) {
    const { pScale, colW } = m;
    const chipH  = 3.5 * pScale;
    const maxMetaW = colW - 4;
    let lineW = 0, metaRows = 1;
    // Estimate pass pads each pill by 6 mm (the draw pass uses 4 mm).
    _metaPills(ctx, m, item, itemCodes, 6, 6).forEach(p => {
        if (p.style === 'topic') { lineW += p.w; return; }
        if (lineW + p.w > maxMetaW && lineW > 0) { metaRows++; lineW = p.w; }
        else lineW += p.w;
    });
    return 4 * pScale + metaRows * (chipH + 1);
}

// Clue layout constants (mm at 9 pt, scaled by pScale). The measurement and the
// drawing both read these through _planClue / layoutClueStack, so they cannot drift.
const CLUE_BELOW_MM   = 1.5;  // ink below a plain line: descenders plus clearance
const CLUE_CLEAR_MM   = 0.6;  // clearance between one line's ink and the next line's ink
const MCQ_OPTION_LH   = 1.4;  // multiple-choice option rows sit at 1.4 × the base line height
const MCQ_STEM_GAP_MM = 1.5;  // extra space between the stem and the first option

/** A marked clue without its invisible concept sentinels: the text that is measured and shown. */
function _cueStrip(s) {
    return s.replace(/[\u000b\u000c]/g, '');
}

function _lineCount(doc, text, width) {
    return doc.splitTextToSize(latexToText(text), width).length || 1;
}

/**
 * Stack clue lines vertically. Each spec is { frac, lines, minPitch, gapBefore }:
 * a stacked-fraction line (frac) or a plain line wrapped to `lines` rows.
 * minPitch (mm) is the smallest baseline-to-baseline advance into the line and
 * gapBefore extra space above it. A line is never placed so that its ink (a
 * fraction's numerator, say) reaches the ink of the line above it.
 * Returns the first baseline of each spec relative to the block top, and `end`,
 * the bottom of the block's ink below the top baseline.
 */
/** Ink above a clue part's baseline (a fraction's numerator, or a plain line's capitals). */
function _clueAbove(spec, pScale) {
    return spec.frac ? fracGeometry(9 * pScale).above : 9 * pScale * 0.352778 * 0.72;
}
/** Ink below a clue part's baseline. */
function _clueBelow(spec, pScale) {
    return spec.frac ? fracGeometry(9 * pScale).below : CLUE_BELOW_MM * pScale;
}
/**
 * Baseline of the part that follows one whose last line sits at `prevLast`:
 * at least its minimum pitch, and far enough that the ink does not touch.
 */
function _nextClueBase(prevLast, prevSpec, spec, pScale) {
    const L = 4.5 * pScale;
    const clear = CLUE_CLEAR_MM * pScale;
    return prevLast + Math.max(spec.minPitch ?? L, _clueBelow(prevSpec, pScale) + _clueAbove(spec, pScale) + clear)
        + (spec.gapBefore ?? 0);
}

export function layoutClueStack(specs, pScale) {
    if (specs.length === 0) return { bases: [], end: 0 };
    const L = 4.5 * pScale;
    const bases = [];
    let first = 0, lastBase = 0, prev = null;
    specs.forEach((s, i) => {
        if (i > 0) first = _nextClueBase(lastBase, prev, s, pScale);
        bases.push(first);
        lastBase = first + (s.frac ? 0 : (s.lines - 1) * L);
        prev = s;
    });
    return { bases, end: lastBase + _clueBelow(prev, pScale) };
}

/** 2×2 cell width for a multiple-choice clue whose options all fit, else null. */
function _mcqGridCellW(doc, parsed, m, pdfFont) {
    const { pScale, colW } = m;
    const cellW = ((colW - 14) - 4 * pScale) / 2;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(9 * pScale);
    const fits = parsed.options.every(o =>
        doc.getTextWidth(`(${o.letter}) ${latexToText(o.text)}`) + (hasFraction(o.text) ? 2 : 0) <= cellW - 1);
    return fits ? cellW : null;
}

/**
 * Plan how one question's clue is drawn: a list of parts (each a layout spec
 * plus a draw function taking x and the part's first baseline) and the stacked
 * layout that places them. Used by _measureQuestion and _drawClue alike.
 *   - Multiple choice: the stem, then the options as a 2×2 grid (short options)
 *     or one per line. Each option row is 1.4 line heights from the last.
 *   - Other clues: one part per line. A line holding a \frac that fits on one
 *     line is drawn as a stacked fraction; continuation lines are indented 2 mm.
 */
function _planClue(ctx, m, item) {
    const { doc, pdfFont } = ctx;
    const { pScale, colW } = m;
    const fontPt = 9 * pScale;
    const L = 4.5 * pScale;
    const color = [15, 23, 42];
    const width = colW - 14;
    const optPitch = MCQ_OPTION_LH * L;
    const stemGap = MCQ_STEM_GAP_MM * pScale;
    const fontOpts = { fontSizePt: fontPt, pdfFont, color };
    const parts = [];
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(fontPt);

    // One part per line of the stem: a line holding a stacked fraction is laid out as a fraction
    // row (room above for its numerator), so it never runs into the instruction above it.
    const pushStemLines = (stem) => {
        stem.split('\n').forEach((raw, i) => {
            const text = pdfMarkup(raw.trim(), item.difficulty);
            const indent = i === 0 ? 0 : 2;
            const w = width - indent;
            const lines = _lineCount(doc, _cueStrip(text), w);
            const frac = hasFraction(text) && lines === 1;
            parts.push({
                spec: frac ? { frac: true } : { lines },
                draw: (x, b) => {
                    if (frac) { drawFractionClue(doc, _cueStrip(text), x + indent, b, fontOpts); return b; }
                    return _drawClueInline(doc, text, x + indent, b, w, fontPt, pdfFont, color, L, item.difficulty);
                },
            });
        });
    };

    const parsed = parseMcqOptions(item.clue || '');
    if (parsed) {
        if (/\n/.test(parsed.stem) && hasFraction(parsed.stem)) pushStemLines(parsed.stem);
        else {
            parts.push({
                spec: { lines: _lineCount(doc, _cueStrip(pdfMarkup(parsed.stem, item.difficulty)), width) },
                draw: (x, b) => _drawClueInline(doc, parsed.stem, x, b, width, fontPt, pdfFont, color, L, item.difficulty),
            });
        }
        const cellW = isMcqGrid(parsed) ? _mcqGridCellW(doc, parsed, m, pdfFont) : null;
        if (cellW !== null) {
            const gap = 4 * pScale;
            for (let r = 0; r < Math.ceil(parsed.options.length / 2); r++) {
                const opts = parsed.options.slice(r * 2, r * 2 + 2);
                parts.push({
                    spec: { frac: opts.some(o => hasFraction(o.text)), lines: 1, minPitch: optPitch, gapBefore: r === 0 ? stemGap : 0 },
                    draw: (x, b) => {
                        let last = b;
                        opts.forEach((o, ci) => {
                            const ox = x + ci * (cellW + gap);
                            const txt = pdfMarkup(`(${o.letter}) ${o.text}`, item.difficulty);
                            if (hasFraction(o.text)) drawFractionClue(doc, _cueStrip(txt).replace(/\*\*/g, ''), ox, b, fontOpts);
                            else last = Math.max(last, _drawClueInline(doc, txt, ox, b, cellW, fontPt, pdfFont, color, L, item.difficulty));
                        });
                        return last;
                    },
                });
            }
        } else {
            parsed.options.forEach((o, i) => {
                const txt = pdfMarkup(`(${o.letter}) ${o.text}`, item.difficulty);
                const lines = _lineCount(doc, _cueStrip(txt), width);
                const frac = hasFraction(o.text) && lines === 1;
                parts.push({
                    spec: { frac, lines, minPitch: optPitch, gapBefore: i === 0 ? stemGap : 0 },
                    draw: (x, b) => {
                        if (frac) { drawFractionClue(doc, _cueStrip(txt).replace(/\*\*/g, ''), x, b, fontOpts); return b; }
                        return _drawClueInline(doc, txt, x, b, width, fontPt, pdfFont, color, L, item.difficulty);
                    },
                });
            });
        }
    } else {
        pushStemLines(item.clue || '');
    }
    return { parts, pScale, layout: layoutClueStack(parts.map(p => p.spec), pScale) };
}

/**
 * Measure everything about one question that placement needs: clue layout,
 * working lines, meta row and diagram heights, and the total item height.
 * A question with `noWorking: true` reserves no working area.
 */
function _measureQuestion(ctx, m, item) {
    const { pScale, colW, stage, SECTION_PAD, workingLineSpacing, answerLineSpacing, itemGap } = m;

    const plan = _planClue(ctx, m, item);
    const clueBlockH = plan.layout.end;

    let workingCount = workingLines(item);
    // Worked copy: the ink layout may need more rules (rarely) and a taller answer track.
    const worked = m.worked ? _workedLayout(ctx, m, item, workingCount) : null;
    if (worked) workingCount = worked.lines;
    const ansAboveH = worked?.ans ? worked.ans.aboveH : 0;
    const guide = worked ? _guideRows(ctx, m, item) : [];
    // Look outcomes up by the question's own op (item.subOp), else its sub-topic key (item.notes); item.category is only the pill colour group
    const itemCodes = m.showOutcomeChips && item.notes ? getQuestionOutcomeCodes(item, stage) : [];
    const hasMeta = (m.showTopic && item.topic) || itemCodes.length > 0;
    const metaH = hasMeta ? _measureMetaH(ctx, m, item, itemCodes) : 0;

    const sketch = sketchOf(item), sized = item.diagram || sketch;
    const hasDiagram = !!sized && (m.showDiagrams || !!sketch || !!item.diagram?.essential);
    const diagH = !hasDiagram ? 0
        : preferredHeightMM(sized, colW - 13, pScale, m.DIAG_H);
    // Mirrors drawQuestionPage: SECTION_PAD after the clue, then the optional
    // diagram, working area, answer track and meta row, then the item gap.
    const itemH = clueBlockH + SECTION_PAD
        + (hasDiagram ? diagH + SECTION_PAD : 0)
        + (workingCount > 0 ? SECTION_PAD + workingCount * workingLineSpacing + SECTION_PAD : 0)
        + ansAboveH + answerLineSpacing + SECTION_PAD + 6 * pScale
        + _guideH(guide, pScale) + metaH + itemGap;

    return { guide, plan, clueBlockH, workingCount, itemCodes, hasMeta, hasDiagram, diagH, itemH, worked };
}

/** Draw the clue from its plan; returns the Y at the bottom of its ink. */
/**
 * Draw a question's clue part by part. Each part sits below the last line actually
 * drawn above it, not the planned line, so a clue that wraps further than it was
 * measured pushes the rest down instead of onto the working area. Where the
 * measure was right, the positions are the planned ones.
 */
function _drawClue(q, clueX, drawY) {
    const { parts, pScale } = q.plan;
    let last = drawY, prev = null;
    parts.forEach((p, i) => {
        const base = i === 0 ? drawY : _nextClueBase(last, prev, p.spec, pScale);
        last = p.draw(clueX, base);
        prev = p.spec;
    });
    return prev ? last + _clueBelow(prev, pScale) : drawY;
}

/** Dotted working lines on a 5 mm pitch; returns the Y below the area. */
function _drawWorkingArea(ctx, m, q, clueX, itemX, y, marks = '') {
    const { doc, pdfFont } = ctx;
    const { pScale, SECTION_PAD, workingLineSpacing, colW } = m;
    let nextY = y;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(6.5 * pScale);
    doc.setTextColor(...MUTED_INK);
    doc.text('Working', clueX, nextY);
    if (marks) {                            // what it is worth, at the end of the same line
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(7.5 * pScale);
        doc.setTextColor(...PRINT_INK);
        doc.text(marks, itemX + colW - 4, nextY, { align: 'right' });
    }
    const labelY = nextY;
    nextY += SECTION_PAD;
    // Worked copy with the rows closed up: a rule under each row instead, in the same area.
    const ruleYs = q.worked?.closed
        ? q.worked.baselines.map(b => labelY + b + WORKED_ROW_LIFT)
        : Array.from({ length: q.workingCount }, (_, wl) => nextY + (wl + 1) * workingLineSpacing);
    for (const ry of ruleYs) {
        doc.setDrawColor(150, 150, 150);       // was 1.35:1 — vanished on greyscale lasers
        doc.setLineWidth(0.25);
        doc.setLineDashPattern([0.5, 1.5], 0);
        doc.line(clueX, ry, itemX + colW - 4, ry);
        doc.setLineDashPattern([], 0);
    }
    nextY += q.workingCount * workingLineSpacing;
    if (q.worked) _drawWorkedRows(ctx, q, clueX, labelY, itemX + colW - 4);
    return nextY + SECTION_PAD;
}

/** Worked copy: gap (mm) between "Answer:" and the answer on the track, and from the answer to the dotted leader. */
const ANSWER_START_MM = 0.5;
const ANSWER_LEADER_GAP_MM = 1.5;

/** Right-aligned "Answer: ____ unit" marking track; returns the Y below it. */
function _drawAnswerTrack(ctx, m, item, itemX, y, q = null) {
    const { doc, pdfFont } = ctx;
    const { pScale, colW, answerLineSpacing, SECTION_PAD } = m;
    const ans = q?.worked?.ans || null;
    const lineY = y + (ans ? ans.aboveH : 0) + answerLineSpacing;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(8 * pScale);
    doc.setTextColor(...MUTED_INK);
    // No unit is pre-printed: students write the unit with their answer, as
    // NESA marking requires, so the track is the same on every question.
    // Right edge of the line is the column edge; label sits to the
    // left of a fixed-length track so teachers can scan answers in a
    // consistent vertical "rail" down the page.
    const rightEdge   = itemX + colW - 4;
    const trackLength = ans?.track ?? Math.min(46 * pScale, colW - 26);
    const trackStart  = rightEdge - trackLength;
    doc.text('Answer:', trackStart - 2, lineY, { align: 'right' });
    // Worked copy: the answer sits on the track, starting just after "Answer:", and the
    // dotted leader runs on after it to the column edge (the same track as the band copy).
    let leaderStart = trackStart;
    if (ans) {
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(ans.pt);
        const lastW = measureSup(doc, ans.rows[ans.rows.length - 1], ans.pt);
        leaderStart = Math.min(rightEdge, trackStart + ANSWER_START_MM + lastW + ANSWER_LEADER_GAP_MM);
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8 * pScale);
    }
    doc.setDrawColor(...RULE_GREY);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([0.8, 1.2], 0);
    if (leaderStart < rightEdge) doc.line(leaderStart, lineY, rightEdge, lineY);
    doc.setLineDashPattern([], 0);
    if (ans) {
        // Worked copy: the answer in ink, on the track (earlier rows stacked above it, left-aligned).
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(ans.pt);
        doc.setTextColor(...WORKED_INK);
        const last = ans.rows.length - 1;
        ans.rows.forEach((row, i) => {
            drawSup(doc, row, trackStart + ANSWER_START_MM, lineY - 1.0 - (last - i) * ans.rowH, ans.pt);
        });
    }
    return lineY + SECTION_PAD;
}

/**
 * Meta row: topic pill + outcome chips, centred in the column. Muted
 * styling — these chips are administrative metadata and should not compete
 * with the question text. Returns the Y below the row(s).
 */
function _drawMetaRow(ctx, m, item, q, itemX, y) {
    const { doc, pdfFont } = ctx;
    const { pScale, colW, chipFontPt } = m;
    let nextY = y + 2 * pScale;
    const chipH = 3.5 * pScale;
    const gap   = 2;
    // Ordered pill list: topic first, then outcome chips
    const pills = _metaPills(ctx, m, item, q.itemCodes, 4, 4);
    pills.forEach(p => { if (p.style === 'topic') p.rgb = TOPIC_COLOURS_RGB[item.category || item.topic] || [100, 116, 139]; });
    // Wrap pills into rows, then centre each row in the column
    const colCenterX = itemX + colW / 2;
    const maxRowW    = colW - 4;
    const pillRows = [];
    let curRow = [], curRowW = 0;
    for (const p of pills) {
        const needed = curRowW > 0 ? gap + p.w : p.w;
        if (curRowW > 0 && curRowW + gap + p.w > maxRowW) {
            pillRows.push(curRow);
            curRow  = [p];
            curRowW = p.w;
        } else {
            curRow.push(p);
            curRowW += needed;
        }
    }
    if (curRow.length > 0) pillRows.push(curRow);
    for (const r of pillRows) {
        const totalW = r.reduce((s, p) => s + p.w, 0) + gap * (r.length - 1);
        let px = colCenterX - totalW / 2;
        for (const p of r) {
            const pillTop = nextY - 2.5 * pScale;
            if (p.style === 'topic') {
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(6 * pScale);
                doc.setFillColor(
                    Math.round(255 * 0.88 + p.rgb[0] * 0.12),
                    Math.round(255 * 0.88 + p.rgb[1] * 0.12),
                    Math.round(255 * 0.88 + p.rgb[2] * 0.12)
                );
                doc.roundedRect(px, pillTop, p.w, chipH, 1, 1, 'F');
                doc.setDrawColor(...p.rgb);
                doc.setLineWidth(0.2);
                doc.roundedRect(px, pillTop, p.w, chipH, 1, 1, 'S');
                doc.setTextColor(...ink(p.rgb));
                doc.text(p.text, px + 2, nextY);
            } else {
                // Outcome code chip — neutral slate so it reads as
                // metadata, not a coloured callout.
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(chipFontPt);
                doc.setFillColor(243, 245, 250);
                doc.roundedRect(px, pillTop, p.w, chipH, 1, 1, 'F');
                doc.setDrawColor(160, 160, 160);
                doc.setLineWidth(0.2);
                doc.roundedRect(px, pillTop, p.w, chipH, 1, 1, 'S');
                doc.setTextColor(...SOFT_INK);
                doc.text(p.text, px + 2, nextY);
            }
            px += p.w + gap;
        }
        nextY += chipH + 1;
    }
    return nextY - 1;  // remove trailing inter-row gap
}

/**
 * Placement. COLUMN-MAJOR fill (newspaper style): stack items down the
 * current column until one won't fit, then move to the next column; when the
 * last column on the page is full, break to a new page. This keeps the
 * question numbers continuous down a column and then down the next — unlike
 * shortest-column balancing, which interleaves 1,3,5 / 2,4,6.
 *
 * `flow` carries { cy, col, colY, pagesUsed, pageStartY, placedOnPage }.
 * Standard density (m.maxPerPage) starts a new page once placedOnPage reaches
 * the limit. Returns false when the page cap stops further questions, true when
 * the item can be drawn.
 */
function _placeItem(ctx, m, flow, itemH, exportId) {
    const { doc, drawWatermark, scale } = ctx;
    const { cols, MARGIN, colW, pageBottom, capPages } = m;
    const breakToNewPage = () => {
        flow.pagesUsed++;
        if (cols === 2) {
            _drawColumnDivider(doc, MARGIN, colW, flow.pageStartY, Math.max(flow.colY[0], flow.colY[1]));
        }
        drawSpectrum(ctx, m.spectrum);
        drawExportIdFooter(ctx, exportId, m.pScale);
        doc.addPage();
        drawWatermark();
        flow.pageStartY = flow.onNewPage ? flow.onNewPage() : MARGIN + 15 * scale;
        flow.cy         = flow.pageStartY;
        flow.colY       = [flow.pageStartY, flow.pageStartY];
        flow.col        = 0;
        flow.placedOnPage = 0;
    };

    // Standard density: a page that already holds its maximum starts the next one.
    if (m.maxPerPage > 0 && flow.placedOnPage >= m.maxPerPage) {
        if (capPages > 0 && flow.pagesUsed >= capPages) return false;
        breakToNewPage();
    }

    if (cols === 2) {
        if (flow.colY[flow.col] + itemH > pageBottom) {
            if (flow.col === 0) {
                // Left column full → continue at the top of the right column.
                flow.col = 1;
            } else {
                // Both columns full → next page (subject to the page cap).
                if (capPages > 0 && flow.pagesUsed >= capPages) return false;
                breakToNewPage();
            }
        }
    } else if (flow.cy + itemH > pageBottom) {
        if (capPages > 0 && flow.pagesUsed >= capPages) return false;
        breakToNewPage();
    }
    return true;
}

/** Whether a question of height itemH fits in the room left in the column being filled. */
function _fitsColumn(m, flow, itemH) {
    if (m.maxPerPage > 0 && flow.placedOnPage >= m.maxPerPage) return false;
    return (m.cols === 2 ? flow.colY[flow.col] : flow.cy) + itemH <= m.pageBottom;
}

/**
 * Whether a question of height itemH can go on this page without starting a new one.
 * Follows _placeItem's column rules, but moves nothing.
 */
function _fitsWithoutBreak(m, flow, itemH) {
    if (_fitsColumn(m, flow, itemH)) return true;
    if (m.maxPerPage > 0 && flow.placedOnPage >= m.maxPerPage) return false;
    return m.cols === 2 && flow.col === 0 && flow.colY[1] + itemH <= m.pageBottom;
}

/**
 * When question i is too tall for the room left in this column, the first later question
 * that does fit there moves up to position i. If none does and question i has to start a
 * new page, the first later question that fits anywhere on this one moves up. So a tall
 * question leaves neither the foot of the left column nor the page half empty. The printed
 * questions stay a prefix of the array in printed order, so numbering, the answer key and
 * the worked copy all follow the array.
 */
function _pullFittingQuestion(ctx, m, flow, questions, i) {
    const height = (j) => _measureQuestion(ctx, m, questions[j]).itemH;
    for (const fits of [_fitsColumn, _fitsWithoutBreak]) {
        for (let j = i; j < questions.length; j++) {
            if (!fits(m, flow, height(j))) continue;
            if (j > i) questions.splice(i, 0, ...questions.splice(j, 1));
            return;
        }
    }
}

/**
 * Draw a question page (Easy / Medium / Hard) in PDF.
 * Returns the number of questions that did NOT fit (overflow count).
 */
function drawQuestionPage(ctx, questions, startY, pScale, exportId, startNum = 1, onNewPage = null, spectrum = null, { worked = false, noCap = false } = {}) {
    if (!questions || !questions.length) return 0;
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, scale, pdfFont } = ctx;
    pScale = pScale || scale;
    const m = _questionPageMetrics(ctx, pScale);
    m.spectrum = spectrum;                              // every page of this band carries it
    m.worked = worked;
    // The worked copy prints exactly the questions the student sheet printed (the
    // caller slices them), so its own page cap and per-page limit are lifted.
    if (noCap) { m.capPages = 0; }
    const { cols, colW, itemGap } = m;

    // Per-column Y trackers (2-column mode); cy tracks the single column / deepest extent.
    const flow = { cy: startY, col: 0, colY: [startY, startY], pagesUsed: 1, pageStartY: startY, onNewPage, placedOnPage: 0 };

    const strip = _drawOutcomesStrip(ctx, m, flow.cy);
    if (strip > 0) {
        flow.cy += strip;
        flow.colY = [flow.cy, flow.cy];   // header consumed space; reset both column trackers
        flow.pageStartY = flow.cy;        // content begins below the outcomes strip
    }
    let overflowCount = 0;

    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(9 * pScale);

    for (let i = 0; i < questions.length; i++) {
        // The worked copy keeps the student sheet's order: it is laid out at its own scale.
        if (!worked) _pullFittingQuestion(ctx, m, flow, questions, i);
        const item = questions[i];
        const q = _measureQuestion(ctx, m, item);

        if (!_placeItem(ctx, m, flow, q.itemH, exportId)) {
            overflowCount = questions.length - i;
            break;
        }
        flow.placedOnPage++;

        const itemX = flow.col === 0 ? MARGIN : MARGIN + colW + 8;
        const drawY = cols === 2 ? flow.colY[flow.col] : flow.cy;

        // ── Question number (inline with clue) ───────────────────────
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(9 * pScale);
        doc.setTextColor(17, 17, 17);            // numbers in full ink, as on the sudoku sheet
        doc.text(`${startNum + i}.`, itemX, drawY);

        const clueX = itemX + 9;
        let nextY = _drawClue(q, clueX, drawY) + m.SECTION_PAD;

        // ── Geometry diagram ─────────────────────────────────────────
        if (q.hasDiagram) {
            // The worked copy has the finished drawing in the box the student draws in.
            if (!item.diagram && !m.worked) _drawSketchBox(doc, itemX + 9, nextY, colW - 13, q.diagH);
            else _drawDiagramInPDF(doc, (m.worked && item.answerDiagram) || item.diagram, itemX + 9, nextY, colW - 13, q.diagH, pScale, pdfFont);
            nextY += q.diagH + m.SECTION_PAD;
        }

        // ── Working area: 5 mm grid pitch for algebra alignment ─────
        if (q.workingCount > 0) nextY = _drawWorkingArea(ctx, m, q, clueX, itemX, nextY, worked || ctx.showMarks ? marksText(item) : '');

        // ── Answer line: right-aligned marking track ─────────────────
        nextY = _drawAnswerTrack(ctx, m, item, itemX, nextY, q);

        // ── Marking guide (worked copy of a long question) ───────────
        if (q.guide.length) nextY = _drawGuide(ctx, m, q.guide, clueX, nextY);

        // ── Meta row ─────────────────────────────────────────────────
        if (q.hasMeta) nextY = _drawMetaRow(ctx, m, item, q, itemX, nextY);

        const actualItemH = nextY - drawY + itemGap;

        if (cols === 2) {
            flow.colY[flow.col] += actualItemH;
            // Track the deepest column for divider/page-break geometry.
            flow.cy = Math.max(flow.colY[0], flow.colY[1]);
        } else {
            flow.cy += actualItemH;
        }
    }

    // Final page: draw the divider down to the deepest column extent.
    if (cols === 2) {
        _drawColumnDivider(doc, MARGIN, colW, flow.pageStartY, Math.max(flow.colY[0], flow.colY[1]));
    }

    drawSpectrum(ctx, m.spectrum);

    // The rule that closes the questions, as in the preview.
    const footY = spectrumTop(PAGE_HEIGHT, MARGIN);
    doc.setDrawColor(204, 204, 204);
    doc.setLineWidth(0.25);
    doc.line(MARGIN, footY, PAGE_WIDTH - MARGIN, footY);

    // Score footer — right-aligned "Score: ___ / N = ___ %"
    const outOf = totalMarks(questions.slice(0, questions.length - overflowCount));
    _drawScoreLine(doc, PAGE_WIDTH - MARGIN, scoreLineY(PAGE_HEIGHT, MARGIN),
        'Score:', outOf, {
            fontPt:    7.5 * pScale,
            blankW:    18 * pScale,
            gap:        3 * pScale,
            color:     MUTED_INK,
            lineColor: RULE_GREY,
            pdfFont,
        });

    // The worked answers' key to the ticks, at the other end of the score's line.
    if (worked && questions.some(q => q.marks > 1)) {
        const y = scoreLineY(PAGE_HEIGHT, MARGIN);
        _drawTick(doc, MARGIN + TICK_MM, y, TICK_MM);
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(7 * Math.min(1, pScale));
        doc.setTextColor(...MUTED_INK);
        doc.text(TICK_KEY, MARGIN + TICK_MM + 1, y);
    }

    drawExportIdFooter(ctx, exportId, pScale);
    return overflowCount;
}

function _drawColumnDivider(doc, MARGIN, colW, fromY, toY) {
    doc.setDrawColor(170, 170, 170);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([], 0);
    doc.line(MARGIN + colW + 4, fromY, MARGIN + colW + 4, toY);
}


/**
 * Draw the answer key page showing all 3 difficulty sets.
 */
// Layout of one answer-key row, measured before anything is drawn. The clue, the answer
// (beside the clue, or on its own line when long) and the worked solution are all measured in
// full: nothing is cut short. The drawing and the fit check both read this, so they cannot disagree.
/** How the key numbers a question: "7. ", with what it is worth in Stage 6 ("7. (3 marks) "). */
const _keyNumber = (qNum, q) => `${qNum}. ${q.marks ? `(${marksText(q)}) ` : ''}`;

function _keyRowMetrics(doc, q, qNum, { colW, pScale, pdfFont, showWorked, lineH, drawingMM }) {
    const ansStripW = Math.max(18 * pScale, colW * 0.32);
    const clueW     = colW - ansStripW - 3;
    const rawAns    = String(q.answerDisplay || q.answer || '');
    const rows      = rawAns.split(/\n|\\\\/).map(r => r.trim()).filter(Boolean);
    const multiRow  = rows.length > 1;
    const ansText   = latexToText(rawAns, { draw: true });
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(8 * pScale);
    const ansW      = measureSup(doc, ansText, 8 * pScale);
    const longAns   = multiRow || isLongKeyAnswer(rawAns) || ansW > ansStripW - 1;
    const ansLines  = !longAns ? []
        : multiRow ? rows.flatMap(r => wrapMathsLines(doc, latexToText(r, { draw: true }), colW - 6 * pScale))
        : wrapMathsLines(doc, ansText, colW - 6 * pScale);
    const clueLines = _drawKeyClueRich(doc, _keyNumber(qNum, q), q.clue || '', 0, 0, {
        maxW: longAns ? colW : clueW, lineH, fontSizePt: 7 * pScale, pdfFont,
        color: MUTED_INK, maxLines: 99, dry: true,
    });
    let workedLines = [];
    if (showWorked && q.worked) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(6.5 * pScale);
        // A step that starts with "=" carries on from the one before it, so no full stop comes between them.
        workedLines = wrapMathsLines(doc, latexToText(q.worked.replace(/\.\s+(?=\$=)/g, ' '), { draw: true }), colW - 4);
    }
    let blockH = Math.max(clueLines * lineH, 5 * pScale);
    if (longAns) blockH += 0.6 * pScale + ansLines.length * lineH;
    // A question answered with a drawing shows the finished one, under its answer.
    const drawingH = q.answerDiagram ? Math.min(drawingMM * pScale, preferredHeightMM(q.answerDiagram, colW - 4, pScale, 30 * pScale)) : 0;
    if (drawingH) blockH += drawingH + 1.5 * pScale;
    if (workedLines.length) blockH += workedLines.length * 3.3 * pScale + 1;
    // Top of this row to top of the next: the separator sits 1.9 pt below the last baseline,
    // and the next row starts 3.6 pt below the separator.
    const rowH = blockH - lineH + 5.5 * pScale;
    return { clueW, ansStripW, ansText, ansW, longAns, ansLines, workedLines, drawingH, blockH, rowH };
}

// True when every section's rows fit between the top of its column and `bottom`.
function _keySectionsFit(doc, sections, { cy, colW, pScale, pdfFont, showWorked, bottom, startNums, drawingMM }) {
    const lineH = 3.4 * pScale;
    return sections.every(sec => {
        let ky = cy + 8 * pScale;
        const start = startNums[sec.key] || 1;
        return sec.questions.every((q, i) => {
            const m = _keyRowMetrics(doc, q, start + i, { colW, pScale, pdfFont, showWorked, lineH, drawingMM });
            if (ky + m.rowH - 3.6 * pScale > bottom) return false;
            ky += m.rowH;
            return true;
        });
    });
}

function drawKeyPage(ctx, sets, startY, pScale, exportId, startNums = {}) {
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, scale, pdfFont } = ctx;
    pScale = pScale || scale;

    const cfg              = state.settings;
    const showOutcomesHdr  = (cfg.psShowOutcomesHeader && anyCodeVisible(cfg, 'worksheet')) || false;
    const stage            = state.stage ?? 'Stage 4';
    const availW           = PAGE_WIDTH - MARGIN * 2;

    let cy = startY;

    // ── Outcomes summary header (only on key page) ────────────
    if (showOutcomesHdr) {
        const activeTopics = activeTopicsOf(state);
        const outcomes = getOutcomesForTopics(activeTopics, stage);
        if (outcomes.length > 0) {
            const headerPad  = 2.5 * pScale;
            const lineH      = 4.2 * pScale;
            const titleH     = 5 * pScale;
            const descFontPt = 6 * pScale;

            // Pass 1: pre-compute per-row data so we can size the border rect correctly
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(descFontPt);
            const rows = outcomes.map(o => {
                const codeW    = doc.getTextWidth(o.code) + 4;
                const descText = `${o.contentLabel} — ${o.statement}`;
                const descW    = availW - headerPad * 2 - codeW - 3;
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(descFontPt);
                const lines = doc.splitTextToSize(descText, descW);
                doc.setFont(pdfFont, 'bold');
                doc.setFontSize(descFontPt);
                return { o, codeW, descText, descW, lines };
            });
            const totalH = titleH + rows.reduce((s, r) => s + r.lines.length * lineH, 0) + headerPad * 2;

            doc.setDrawColor(99, 102, 241);
            doc.setLineWidth(0.3);
            doc.roundedRect(MARGIN, cy, availW, totalH, 2, 2, 'S');

            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(6.5 * pScale);
            doc.setTextColor(...ink([99, 102, 241]));
            doc.text(`${codeVisible(cfg, 'nesa', 'worksheet') ? 'NESA ' : ''}${stage} Outcomes`, MARGIN + headerPad, cy + headerPad + 1.8 * pScale);

            // Pass 2: draw each row
            let oy = cy + headerPad + titleH + 1.4 * pScale;   // the first pill starts clear of the title
            rows.forEach(({ o, codeW, lines }) => {
                const isWM      = o.appliesAll;
                const pillColor = isWM ? [22, 163, 74] : [99, 102, 241];

                doc.setFont(pdfFont, 'bold');
                doc.setFontSize(descFontPt);
                doc.setFillColor(isWM ? 240 : 239, isWM ? 253 : 238, isWM ? 244 : 255);
                doc.roundedRect(MARGIN + headerPad, oy - 2.8 * pScale, codeW, 3.5 * pScale, 1, 1, 'F');
                doc.setTextColor(...ink(pillColor));
                doc.text(o.code, MARGIN + headerPad + 1.5, oy);

                const descX = MARGIN + headerPad + codeW + 3;
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(descFontPt);
                doc.setTextColor(80, 90, 110);
                lines.forEach((line, li) => doc.text(line, descX, oy + li * lineH));

                oy += lines.length * lineH;
            });

            cy += totalH + 5 * pScale;
        }
    }

    const sections = [
        { key: 'Easy',   rgb: DIFF_RGB.Easy,   questions: sets.easy   || [] },
        { key: 'Medium', rgb: DIFF_RGB.Medium,  questions: sets.medium || [] },
        { key: 'Hard',   rgb: DIFF_RGB.Hard,    questions: sets.hard   || [] },
    ].filter(s => s.questions.length > 0);

    if (sections.length === 0) { drawExportIdFooter(ctx, exportId, pScale); return; }

    const colW = (availW - (sections.length - 1) * 6) / sections.length;

    // Fit the key to one page. A column that would run off the bottom makes the whole key a little
    // smaller (down to 70%), rather than dropping answers or cutting a worked solution short.
    const showWorkedFit = cfg.keyShowWorked || false, drawingMM = keyDrawingMM(sets);
    while (pScale > 0.7 && !_keySectionsFit(doc, sections, {
        cy, colW, pScale, pdfFont, showWorked: showWorkedFit, startNums, drawingMM,
        bottom: PAGE_HEIGHT - MARGIN - 12 * pScale,
    })) {
        pScale = Math.max(0.7, pScale * 0.95);
    }

    sections.forEach((sec, si) => {
        const cx = MARGIN + si * (colW + 6);

        // Section title: the difficulty's icon, then its name
        const titlePt = 9 * pScale;
        const capMm   = titlePt * 0.3528 * 0.72;
        const iconH   = capMm * 1.45;
        const iconW   = drawDiffIcon(doc, sec.key, cx, cy - capMm / 2 - iconH / 2, iconH, sec.rgb);
        drawText(doc, sec.key.toUpperCase(), cx + (iconW ? iconW + 1.5 : 0), cy, {
            fontSizePt: 9 * pScale, bold: true, color: ink(sec.rgb), pdfFont,
        });
        doc.setDrawColor(...sec.rgb);
        doc.setLineWidth(0.5);
        doc.line(cx, cy + 2 * pScale, cx + colW, cy + 2 * pScale);

        let ky = cy + 8 * pScale;

        const showWorkedPDF = cfg.keyShowWorked || false;
        const lineH     = 3.4 * pScale;
        // First question number for this section — keeps the key's numbering
        // continuous across difficulties, matching the worksheet pages.
        const secStart  = startNums[sec.key] || 1;

        const keyBottom = PAGE_HEIGHT - MARGIN - 12 * pScale;

        sec.questions.forEach((q, i) => {
            const qNum = secStart + i;
            const m = _keyRowMetrics(doc, q, qNum, { colW, pScale, pdfFont, showWorked: showWorkedPDF, lineH, drawingMM });
            if (ky + m.rowH - 3.6 * pScale > keyBottom) {
                // Cannot happen after the fit above unless the key is already at its smallest size.
                console.warn(`Answer key: question ${qNum} (${sec.key}) does not fit on the key page`);
                return;
            }

            // Clue first (wrapping as needed), then the answer: on the marking rail, or under the clue when long.
            const linesDrawn = _drawKeyClueRich(doc, _keyNumber(qNum, q), q.clue || '', cx, ky, {
                maxW: m.longAns ? colW : m.clueW, lineH, fontSizePt: 7 * pScale, pdfFont,
                color: MUTED_INK, maxLines: 99,
            });

            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(8 * pScale);
            doc.setTextColor(...ink(sec.rgb));
            let blockH = Math.max(linesDrawn * lineH, 5 * pScale);
            if (m.longAns) {
                // Full-width answer lines under the clue, indented to the clue text.
                const ansY = ky + linesDrawn * lineH + 0.6 * pScale;
                m.ansLines.forEach((line, li) => drawSup(doc, line, cx + 6 * pScale, ansY + li * lineH, 8 * pScale));
                blockH += 0.6 * pScale + m.ansLines.length * lineH;
            } else {
                // Right-align manually so superscript exponents still sit flush to the marking rail.
                drawSup(doc, m.ansText, cx + colW - m.ansW, ky, 8 * pScale);
            }

            if (m.drawingH) {
                _drawDiagramInPDF(doc, q.answerDiagram, cx + 2, ky + blockH - lineH + 1.5 * pScale, colW - 4, m.drawingH, pScale, pdfFont);
                blockH += m.drawingH + 1.5 * pScale;
            }

            // Worked solution (shown when "Show worked" is on), in full: no line cap.
            if (m.workedLines.length) {
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(6.5 * pScale);
                doc.setTextColor(71, 85, 105);          // slate-600 — legible
                m.workedLines.forEach((line, li) => drawSup(doc, line, cx + 2, ky + blockH + li * 3.3 * pScale, 6.5 * pScale));
                blockH += m.workedLines.length * 3.3 * pScale + 1;
            }

            // Separator sits just below the last baseline of this row (clear of its descenders).
            const lastBaseline = ky + blockH - lineH;
            const sepY = lastBaseline + 1.9 * pScale;
            doc.setDrawColor(190, 190, 190);
            doc.setLineWidth(0.2);
            doc.line(cx, sepY, cx + colW, sepY);

            ky = sepY + 3.6 * pScale;
        });

        // Per-section score sits directly under the last question in this
        // column so each "/ N" reads as the marker for the column above it.
        // Clamp so it can't collide with the centered TOTAL row at the very
        // bottom of the page.
        const secTotal     = totalMarks(sec.questions);
        const scoreFontPt  = 7   * pScale;
        const scoreBlankW  = 14  * pScale;
        const maxScoreY    = PAGE_HEIGHT - MARGIN - 9 * pScale;
        const sectionRowY  = Math.min(ky + 3 * pScale, maxScoreY);
        doc.setDrawColor(...ink(sec.rgb)); doc.setLineWidth(0.3); doc.setLineDashPattern([0.5, 1], 0);
        doc.line(cx, sectionRowY, cx + scoreBlankW, sectionRowY);
        doc.setLineDashPattern([], 0);
        doc.setFont(pdfFont, 'bold'); doc.setFontSize(scoreFontPt); doc.setTextColor(...ink(sec.rgb));
        doc.text(`/ ${secTotal}`, cx + scoreBlankW + 2, sectionRowY);
    });

    // Overall total: "TOTAL: ___ / N = ___ %", right-aligned to the page edge
    const totalQ = sections.reduce((s, sec) => s + totalMarks(sec.questions), 0);
    const totalY = PAGE_HEIGHT - MARGIN - 3 * pScale;
    const totalX = _drawScoreLine(doc, PAGE_WIDTH - MARGIN, totalY,
        'TOTAL:', totalQ, {
            fontPt:    8 * pScale,
            blankW:   18 * pScale,
            gap:       3 * pScale,
            color:     MUTED_INK,
            lineColor: RULE_GREY,
            pdfFont,
        });

    // Year 12: what the bands on the question pages mean, in the room left of the total.
    // How the answers were reached, and for Year 12 what the bands on the question pages mean.
    const checked = checkedNote(sections.flatMap(s => s.questions), ctx.showExportId ? exportId : '');
    const notes = [ctx.showBandGuide && guideNote(guideOf(state)), checked].filter(Boolean);
    notes.reverse().forEach((note, k) => {
        const pt = Math.min(7, 6.5 * pScale), room = totalX - MARGIN - 4;
        doc.setFont(pdfFont, 'normal'); doc.setFontSize(pt);
        doc.setFontSize(Math.min(pt, pt * room / doc.getTextWidth(note)));
        doc.setTextColor(...PRINT_MUTED);
        doc.text(note, MARGIN, totalY - k * 3 * pScale);
    });

    drawExportIdFooter(ctx, exportId, pScale);
}

// =============================================================
// Fonts for the page fit (shared by the export and the preview's planning)
// =============================================================

/** The jsPDF name of the sheet's chosen face, or null for the standard font. */
export function exportFontName(cfg) {
    return FONT_SELECT_MAP[cfg.font || "'Inter', sans-serif"] || null;
}

/**
 * Download the chosen face (regular and bold) into the cache and register it with `doc`.
 * Resolves to the font the sheet is set in: the face, or 'helvetica' when it cannot load.
 */
export async function loadExportFont(doc, cfg) {
    const fontName = exportFontName(cfg);
    if (!fontName) return 'helvetica';
    let pdfFont = 'helvetica';
    try {
        // One retry each: a single CDN hiccup shouldn't silently downgrade the export.
        const ok = (await loadFontForPDF(doc, fontName, 400)) || (await loadFontForPDF(doc, fontName, 400));
        if (ok) {
            pdfFont = fontName;
            const okBold = (await loadFontForPDF(doc, fontName, 700)) || (await loadFontForPDF(doc, fontName, 700));
            // No bold face? Alias the regular face as bold. Without this jsPDF falls
            // back to a serif font for every bold run (title, verbs, headings).
            if (!okBold) aliasBoldToRegular(doc, fontName);
        }
    } catch (e) { console.warn('Unexpected font load error:', e); }
    return pdfFont;
}

/**
 * The same registration as loadExportFont, from the faces already in the cache. Synchronous,
 * so the preview can plan its pages without waiting on the network.
 */
export function registerCachedExportFont(doc, cfg) {
    const fontName = exportFontName(cfg);
    if (!fontName || !registerCachedFontFace(doc, fontName, 400)) return 'helvetica';
    if (!registerCachedFontFace(doc, fontName, 700)) aliasBoldToRegular(doc, fontName);
    return fontName;
}

/**
 * Map maths symbols the PDF font can't draw to readable ASCII. With the standard (helvetica)
 * font, e.g. when the font CDN is blocked, that is every non-WinAnsi symbol; an embedded
 * "latin" subset font still lacks π, θ, ≈, ∠, □, arrows and more, which would otherwise print as gaps.
 */
export function applyGlyphFallback(doc, pdfFont) {
    setLatexAsciiFallback(pdfFont === 'helvetica' ? true : (fontGlyphTest(doc, pdfFont) || true));
}

// =============================================================
// Page fit for the preview
// =============================================================

const BAND_KEYS = ['easy', 'medium', 'hard'];

/**
 * The first question number of each band. The sheet numbers its questions as they print: the
 * printed bands count on from one another in print order (Easy 1.. then Medium n+1.. under the
 * default order, so a band moved to the top starts at 1). `printOrder` lists the printed bands in
 * that order and `countOf(band)` gives how many of a band's questions print. A band that does not
 * print starts after the printed ones. The preview and the PDF both number from this one function.
 */
export function bandStartNumbers(printOrder, countOf) {
    const start = {};
    let next = 1;
    for (const b of printOrder) {
        start[b] = next;
        next += countOf(b);
    }
    for (const b of BAND_KEYS) if (!(b in start)) start[b] = next;
    return start;
}

/** The first question number of each band on a sheet, from the questions it has drawn so far. */
function sheetStartNumbers(selectedPages, sets, visibleCounts) {
    return bandStartNumbers(
        (selectedPages || []).filter(p => BAND_KEYS.includes(p)),
        b => visibleCounts[b] ?? (sets[b] || []).length,
    );
}

/** The pages that print, in page order: the ones ticked under Output → Pages. */
export function printedPagesOf(cfg = state.settings) {
    const pageOrder = cfg.pageOrder || ['easy', 'medium', 'hard', 'key'];
    return pageOrder.filter(p => cfg.opts?.[p]);
}

/**
 * One export layout pass over `sets`, as copy 1 of an export: a scratch document (nothing is
 * saved), the same fonts, page size and page list. Returns the visible count of each band and the
 * pages each part took.
 * `sets` is reordered in place, as the export reorders it.
 */
function _planRun(jsPDF, cfg, selectedPages, sets) {
    const doc = createExportDoc(jsPDF, cfg);
    const pdfFont = registerCachedExportFont(doc, cfg);
    applyGlyphFallback(doc, pdfFont);
    const activeTopics = activeTopicsOf(state);
    const env = createExportEnv(doc, { cfg, pdfFont, wmImg: null, activeTopics, selectedPages });
    const visible = drawExportSet(env, 0, 1, cfg.previewSeed ?? 0, {
        title: cfg.title || DEFAULT_TITLE, sub: cfg.sub || '', previewSets: sets,
    });
    return visible && { visible, runs: env.pageRuns };
}

/**
 * Plans the preview's question pages with the export's own layout, so the preview shows the
 * questions the PDF prints, in the same order and with the same numbers.
 *
 * The preview has no layout of its own: each pass draws the sheet's pages into a scratch document
 * through drawExportSet, the code the export runs. The questions are reordered in
 * state.generatedSets as the export reorders them, so rerolls, locks, the answer key and the export
 * all work on the order that is shown.
 *
 * Returns { visible, startNum, printed, runs } or null when there are no questions:
 *  - visible: how many questions of each band show;
 *  - startNum: the number of each band's first question (printed bands count on from one another);
 *  - printed: the bands that print;
 *  - runs: the parts of one set in print order and the pages each takes (core/exportPlan.js).
 * A band that is not ticked for printing is planned as if it were, so the preview can still show it.
 */
export function planPreviewPages(jsPDF, cfg = state.settings) {
    const sets = state.generatedSets;
    if (!sets || !BAND_KEYS.some(b => (sets[b] || []).length)) return null;
    const printed = printedPagesOf(cfg);
    const visible = { easy: 0, medium: 0, hard: 0 };

    const drawn = _planRun(jsPDF, cfg, printed, sets);
    if (!drawn) return null;
    for (const b of BAND_KEYS) if (printed.includes(b)) visible[b] = drawn.visible[b];

    for (const b of BAND_KEYS) {
        if (printed.includes(b)) continue;
        // A copy of the arrays, so the printed bands keep the order they were just planned in.
        const copy = { ...sets, easy: [...(sets.easy || [])], medium: [...(sets.medium || [])], hard: [...(sets.hard || [])] };
        const as = (cfg.pageOrder || ['easy', 'medium', 'hard', 'key']).filter(p => printed.includes(p) || p === b);
        const alone = _planRun(jsPDF, cfg, as, copy);
        if (!alone) continue;
        visible[b] = alone.visible[b];
        state.generatedSets[b] = copy[b];
    }

    const order = printed.filter(b => BAND_KEYS.includes(b));
    const startNum = bandStartNumbers(order, b => visible[b]);
    return { visible, startNum, order, printed: new Set(order), runs: drawn.runs };
}

/**
 * Load what the page fit needs: the PDF engine, and the chosen faces into the font cache.
 * Resolves to { jsPDF, font } (font is the cfg.font value the faces were loaded for).
 */
export async function preparePlanningEngine(cfg = state.settings) {
    const { jsPDF } = await loadJSPDF();
    await loadExportFont(createExportDoc(jsPDF, cfg), cfg);
    return { jsPDF, font: cfg.font || "'Inter', sans-serif" };
}

// =============================================================
// DOM-free export core
//
// Everything below touches only a jsPDF document, `state` and the generators,
// so the same code path runs in the browser (exportPDF) and under Node
// (test/pdf-golden.test.mjs).
// =============================================================

// Page margin (mm) on every edge. 10 mm clears the unprintable border of
// office and school printers (about 4-6 mm) while leaving room for another
// row of questions; the HTML preview's .page padding matches it.
export const PDF_MARGIN = 10;

/** Create the jsPDF document for the configured paper size. */
export function createExportDoc(jsPDF, cfg, { compress = false } = {}) {
    const paperSize = cfg.paperSize || 'a4';
    return measureAsDrawn(new jsPDF({ unit: 'mm', format: paperSize, orientation: 'portrait', compress }));
}

/**
 * Make the document measure text as it is drawn. For its built-in fonts jsPDF takes the kerning
 * between two letters off a width ("P," comes out 0.18 of the type size narrower), yet it writes the
 * text without kerning, so whatever came next was drawn too close: "P,the number". Its Helvetica
 * tables also leave out some characters, "×" among them, and give each the width of a "0": the
 * words after "n × n × s" lost their space. The font tables are copied, because every document
 * shares the originals.
 */
function measureAsDrawn(doc) {
    for (const [name, styles] of Object.entries(doc.getFontList())) {
        for (const style of styles) {
            const { metadata } = doc.internal.getFont(name, style);
            const tables = metadata?.Unicode;
            if (!tables?.kerning) continue;
            let { widths } = tables;
            if (name.toLowerCase() === 'helvetica') {
                widths = { ...widths };
                for (const [char, afm] of Object.entries(HELVETICA_MISSING_WIDTHS)) {
                    widths[char.charCodeAt(0)] = afm / 1000 * widths.fof;
                }
            }
            metadata.Unicode = { ...tables, widths, kerning: {} };
        }
    }
    return doc;
}

// Adobe AFM widths (per 1000 em; the same in all four Helvetica styles) of the Latin-1 signs
// jsPDF's tables leave out. The no-break space is written as an escape so it can be seen.
const HELVETICA_MISSING_WIDTHS = {
    '\u00a0': 278, '×': 584, '²': 333, '³': 333, '¹': 333, '¼': 834, '½': 834, '¾': 834,
};

/**
 * Bundle everything a set needs to be drawn: the document, drawing context,
 * page selection and per-page font scales. `env.setFont()` rebuilds the
 * context after a custom font has been registered.
 */
export function createExportEnv(doc, { cfg = state.settings, pdfFont = 'helvetica', wmImg = null, activeTopics = null, selectedPages = null } = {}) {
    const isLetter    = (cfg.paperSize || 'a4') === 'letter';
    const dims = { PAGE_WIDTH: isLetter ? 215.9 : 210, PAGE_HEIGHT: isLetter ? 279.4 : 297, MARGIN: PDF_MARGIN };
    const scale = parseFloat(cfg.globalFontScale) || 1;
    const getPScale = (key) => {
        const val = cfg.scales?.[key];
        return scale * (val !== undefined ? parseFloat(val) || 1 : 1);
    };
    const pageOrder = cfg.pageOrder || ['easy', 'medium', 'hard', 'key'];
    const pagesToDraw = selectedPages || pageOrder.filter(p => cfg.opts?.[p]);
    // With the answer keys in their own PDF, every page of the sheets and the keys carries the
    // worksheet ID: that ID is how a key is matched to its sheet.
    const keysInOwnFile = keyPlan(cfg, pagesToDraw).file;
    const contents = sheetContents(state);
    const env = {
        source: { head: sourceLabel(contents), foot: sourceLabel(contents, SOURCE_FOOT_CHARS) },
        doc, cfg, dims, scale, getPScale, wmImg,
        activeTopics: activeTopics || activeTopicsOf(state),
        selectedPages: pagesToDraw,
        isFirstPage: true,
        ctx: null,
        usedKeys: new Set(),   // repeat keys of every question printed in this export
        each: 1,               // copies of each worksheet (the student pages repeat, the answers print once)
        keysDeferred: false,   // true: the answer keys go to their own PDF (prepareKeyDeferral)
        keyQueue: [],          // each set's key record, drawn after the sets (drawKeySet)
        setFont(font) {
            env.ctx = buildCtx(doc, font, wmImg, scale, dims, cfg);
            env.ctx.logo = hasFeature(FEATURE.HEADER_LOGO) ? state.headerLogo : null;
            if (keysInOwnFile) env.ctx.showExportId = true;
        },
    };
    env.setFont(pdfFont);
    // Derive cap from pages-per-difficulty selector (state.questionsPerSet is 1 or 2)
    cfg.psCapPages = state.questionsPerSet || 1;
    return env;
}

/** The small print in a page's margins: the title and page number, and the set's stage and topics. */
function _drawPageMargins(env, { title, page, pages }) {
    drawSetFooter(env.ctx, { title, page, pages });
    drawSourceLabel(env.ctx, env.source);
}

/** The blank sheet that duplex padding adds after a set or a copy. */
function _drawPadPage({ doc, cfg, dims, ctx }) {
    doc.addPage();
    // "Leave blank pages fully empty" omits the faint footer line.
    if (cfg.blankPageEmpty) return;
    doc.setFont(ctx.pdfFont || 'helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED_INK);
    doc.text('This page is intentionally left blank', dims.PAGE_WIDTH / 2, dims.PAGE_HEIGHT - dims.MARGIN, { align: 'center' });
}

/** Does a run of this many pages get a blank sheet after it (Output → Double-sided printing)? */
function _needsPad(cfg, pages) {
    const mode = cfg.blankPageMode || 'off';
    return pages > 0 && (mode === 'always' || (mode === 'odd' && pages % 2 === 1));
}

/**
 * Copies of the same worksheet. `sets` are worksheets already drawn once each, one after another to
 * the end of the document: `{ from, student, answers }`, the first page of each and how many pages
 * its student part and then its answers take. Every student part repeats `each` times and the
 * answers print once: the sets in turn (1, 2, 3, 1, 2, 3), then their answers. One set at a time
 * gives all its copies together. A blank sheet for duplex printing goes between two pieces, and
 * after the last one when `follows` says that more pages come. jsPDF keeps a page as a list of
 * drawing commands, so a repeat is the same page.
 */
function _printCopies(env, sets, each, follows) {
    const { doc, cfg } = env;
    const { pages } = doc.internal;
    const start = sets[0].from;
    const cut = (from, n) => pages.slice(from, from + n);
    const students = sets.map(s => cut(s.from, s.student));
    const answers = sets.map(s => cut(s.from + s.student, s.answers));
    const pieces = [...Array.from({ length: each }, () => students).flat(), ...answers].filter(p => p.length);

    let blank = null;
    if (pieces.some((p, k) => _needsPad(cfg, p.length) && (follows || k < pieces.length - 1))) {
        _drawPadPage(env);
        blank = pages[doc.getNumberOfPages()];
    }
    const order = pieces.flatMap((p, k) => (blank && _needsPad(cfg, p.length) && (follows || k < pieces.length - 1) ? [...p, blank] : p));
    while (doc.getNumberOfPages() < start - 1 + order.length) doc.addPage();
    order.forEach((page, k) => { pages[start + k] = [...page]; });
    doc.setPage(start - 1 + order.length);
}

/** Copies in turn: once every set is drawn, repeat them (see _printCopies). */
function printCopiesInTurn(env) {
    if (env.copySets?.length) _printCopies(env, env.copySets, env.each, env.workedFollows);
    env.copySets = null;
}

/** Collect the sets for printCopiesInTurn() when the export makes copies of several worksheets in turn. */
function _prepareCopies(env, count, each) {
    env.each = each;
    env.copySets = each > 1 && count > 1 && env.cfg.copiesInTurn ? [] : null;
}

/** What tells one worksheet of an export from another: "VERSION B" or "SET 2", or '' for a single sheet. */
function setLabel(env, i, count) {
    if (env.versions) return `VERSION ${VERSION_LETTERS[i]}`;
    return count > 1 ? `SET ${i + 1}` : '';
}
export const VERSION_LETTERS = 'ABCD';

/**
 * Draw one set (number i of count) into env.doc: the optional formula sheet, each
 * selected page in order, and any duplex padding page. With `env.each` above 1 the student
 * pages print that many times, then the answer key and worked answers once. With `env.copySets`
 * the set prints once here and printCopiesInTurn() repeats it after the last set.
 */
export function drawExportSet(env, i, count, exportBase, { title = DEFAULT_TITLE, sub = '', makeSets = createQuestionSets, previewSets = state.generatedSets } = {}) {
    const { doc, cfg, getPScale, selectedPages, ctx } = env;
    const pv = previewSets;
    const havePreview = pv && (pv.easy?.length || pv.medium?.length || pv.hard?.length);

    // Set #1 reuses the on-screen preview questions exactly (incl. rerolls
    // and locked slots); alternates are reproducible offsets of its seed.
    let sets, seed;
    if (i === 0 && havePreview) {
        sets = pv;
        seed = exportBase;
    } else {
        seed = exportBase + i * 1_000_000;
        sets = makeSets(cfg, seed, env.usedKeys);
    }
    const exportId = makeExportId(seed);
    if (!sets) return null;

    const setIndicator = setLabel(env, i, count);
    const pagesBeforeSet = env.isFirstPage ? 0 : doc.getNumberOfPages();

    const addPage = () => {
        if (!env.isFirstPage) doc.addPage();
        env.isFirstPage = false;
        ctx.drawWatermark();
    };

    // Optional formula reference sheet — one page per set, prepended before question pages
    // The sheet lists the formulas this set's printed questions need (core/formulaSheet.js).
    if (cfg.showFormulaSheet) {
        const setQuestions = ['easy', 'medium', 'hard'].filter(k => selectedPages.includes(k)).flatMap(k => sets[k] || []);
        if (formulaCardsFor(setQuestions).length > 0) {
            addPage();
            drawFormulaSheet(ctx, setQuestions, getPScale('easy'), { setIndicator });
            // Its pages carry the worksheet ID too, like every other page of the set.
            for (let p = pagesBeforeSet + 1; p <= doc.getNumberOfPages(); p++) {
                doc.setPage(p);
                drawExportIdFooter(ctx, exportId);
            }
        }
    }

    const formulaPages = env.isFirstPage ? 0 : doc.getNumberOfPages() - pagesBeforeSet;

    // Track visible question counts per difficulty.
    // Pages not in selectedPages default to 0 so their answers are excluded from the key.
    const visibleCounts = {
        easy:   selectedPages.includes('easy')   ? null : 0,
        medium: selectedPages.includes('medium') ? null : 0,
        hard:   selectedPages.includes('hard')   ? null : 0,
    };

    // Continuous numbering across the printed bands, in print order (Easy 1.., Medium n+1..,
    // Hard ..). A band is drawn after every band before it, so their visible counts are known.
    // The answer key and the worked copy use the same numbering.
    const startNumFor = (diff) => sheetStartNumbers(selectedPages, sets, visibleCounts)[diff];

    // The first band page of the set carries the hero head (title + Name /
    // Class / Date); every other page a one-line running head.
    let heroDone = false;
    const head = (band, ps, cont = false, worked = false) => {
        const hero = !heroDone && band !== 'key';
        if (hero) heroDone = true;
        return drawPageHead(ctx, { title, sub, band, hero, setIndicator, pScale: ps, cont, worked });
    };
    // The worked copy opens with its own hero head, like a fresh student sheet.
    let workedHeroDone = false;
    const workedHead = (band, ps, cont = false) => {
        const hero = !workedHeroDone;
        workedHeroDone = true;
        return drawPageHead(ctx, { title, sub, band, hero, setIndicator, pScale: ps, cont, worked: true });
    };

    // A worked copy or the answer key placed before the question pages it repeats cannot yet know
    // how many of their questions print, so it is drawn after them, still inside this set.
    const lastBandAt = selectedPages.reduce((at, p, k) => (BAND_KEYS.includes(p) ? k : at), -1);
    const afterBands = [];
    // The page runs this set draws, in drawing order: { pType, from, to } (see _orderSetPages).
    const pieces = [];

    for (const [at, pType] of selectedPages.entries()) {
        const from = env.isFirstPage ? 0 : doc.getNumberOfPages();
        if (pType === 'blank') {
            addPage();
            const ps = getPScale('blank');          // no per-band scale: the global font scale only
            const sy = head('blank', ps);
            drawBlankWorkPage(ctx, sy, {
                pattern: cfg.blankWorkPattern || 'lines',
                layout:  cfg.blankWorkLayout  || 'full',
                exportId,
            });

        } else if (PRINT_BANDS[pType]) {
            addPage();
            const ps = getPScale(pType);
            const sy = head(pType, ps);
            const overflow = drawQuestionPage(ctx, sets[pType], sy, ps, exportId, startNumFor(pType), () => head(pType, ps, true), cfg.showBandGuide === false ? null : spectrumLayout(pType, guideOf(state)));
            visibleCounts[pType] = (sets[pType] || []).length - overflow;

        } else if (pType === 'worked') {
            // After all the sets or in a separate PDF: drawn later from this set's record.
            if (env.workedDeferred) continue;
            if (at < lastBandAt) { afterBands.push(pType); continue; }
            _drawWorkedPages(env, { sets, visibleCounts, startNumFor, exportId, workedHead, addPage });

        } else if (pType === 'key') {
            // In its own PDF: drawn after the sets from this set's record (prepareKeyDeferral).
            if (env.keysDeferred) continue;
            if (at < lastBandAt) { afterBands.push(pType); continue; }
            addPage();
            const ps = getPScale('key');
            const sy = head('key', ps);
            drawKeyPage(ctx, keySetsOf(sets, visibleCounts), sy, ps, exportId, keyStartNumsOf(sets, visibleCounts, selectedPages));
        }
        if (doc.getNumberOfPages() > from) pieces.push({ pType, from: from + 1, to: doc.getNumberOfPages() });
    }

    // The worked copy or key that came before its question pages, now that their counts are known.
    for (const pType of afterBands) {
        const from = doc.getNumberOfPages();
        if (pType === 'key') {
            addPage();
            const ps = getPScale('key');
            const sy = head('key', ps);
            drawKeyPage(ctx, keySetsOf(sets, visibleCounts), sy, ps, exportId, keyStartNumsOf(sets, visibleCounts, selectedPages));
        } else {
            _drawWorkedPages(env, { sets, visibleCounts, startNumFor, exportId, workedHead, addPage });
        }
        if (doc.getNumberOfPages() > from) pieces.push({ pType, from: from + 1, to: doc.getNumberOfPages() });
    }
    // Page Order: a key or worked copy placed first was drawn after its questions; move it into place.
    // With copies of the same worksheet the answers follow the copies instead (splitForCopies).
    const each = env.each || 1;
    const split = splitForCopies(pieces.map(pc => pc.pType), each);
    const printOrder = split.answers.length
        ? [...selectedPages.filter(p => !split.answers.includes(p)), ...selectedPages.filter(p => split.answers.includes(p))]
        : selectedPages;
    _orderSetPages(doc, pieces, printOrder);

    // How many pages each part of this set took, in print order (planPreviewPages passes it on).
    env.pageRuns = [
        ...(formulaPages ? [{ part: 'formula', pages: formulaPages }] : []),
        ...pieces.map(pc => ({ part: pc.pType, pages: pc.to - pc.from + 1 }))
            .sort((a, b) => printOrder.indexOf(a.part) - printOrder.indexOf(b.part)),
    ];

    // A worked copy that goes after all the sets (or in its own PDF) keeps what it needs:
    // the questions this set printed, its numbering and its export ID.
    if (env.workedDeferred && selectedPages.includes('worked')) {
        env.workedQueue.push({ sets, visibleCounts: { ...visibleCounts }, exportId });
    }
    // The same for the answer key when it is printed in its own PDF.
    if (env.keysDeferred && selectedPages.includes('key')) {
        env.keyQueue.push({ sets, visibleCounts: { ...visibleCounts }, exportId });
    }
    // The marking guidelines are a PDF of their own. With no question page ticked they cover the whole set.
    if (env.guideQueue) {
        const solo = !selectedPages.some(p => BAND_KEYS.includes(p));
        env.guideQueue.push({ sets, visibleCounts: solo ? {} : { ...visibleCounts }, exportId, label: setIndicator });
    }

    // Every question this set prints so far in the export: later sets avoid repeating
    // them. Questions that overflow the page cap are never printed, so they stay free.
    for (const k of ['easy', 'medium', 'hard']) {
        const shown = (sets?.[k] || []).slice(0, visibleCounts[k] ?? (sets?.[k] || []).length);
        for (const q of shown) {
            const rk = repeatKey({ clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, diagram: q.diagram });
            if (rk != null) env.usedKeys.add(rk);
        }
    }

    // Page n of N + title on every page of this set (formula sheet included). The answers that follow
    // the copies are numbered on their own.
    const setStart = pagesBeforeSet + 1;
    const setPages = env.isFirstPage ? 0 : doc.getNumberOfPages() - pagesBeforeSet;
    const answerPages = pieces.filter(pc => split.answers.includes(pc.pType)).reduce((n, pc) => n + pc.to - pc.from + 1, 0);
    const studentPages = setPages - answerPages;
    for (let k = 1; k <= setPages; k++) {
        doc.setPage(pagesBeforeSet + k);
        const inAnswers = k > studentPages;
        _drawPageMargins(env, { title, page: inAnswers ? k - studentPages : k, pages: inAnswers ? answerPages : studentPages });
    }
    doc.setPage(doc.getNumberOfPages());
    const follows = i < count - 1 || !!env.workedFollows;
    if (each > 1 && setPages) {
        const set = { from: setStart, student: studentPages, answers: answerPages };
        if (env.copySets) env.copySets.push(set);
        else _printCopies(env, [set], each, follows);
        return visibleCounts;
    }

    // Back-to-back printing: a blank page keeps the next set on a fresh sheet.
    // 'odd' pads only sets with an odd page count; 'always' adds one after every set.
    // Never after the final set (nothing follows it).
    if (follows && _needsPad(cfg, setPages)) _drawPadPage(env);
    return visibleCounts;
}

/**
 * The worked-answers copy of one set: each band page again, with the working and
 * answer in ink. It prints the questions the student pages printed. Placed before
 * them in the page order it uses the same page cap instead. With no question page
 * ticked it is a copy of the whole worksheet on its own, numbered from 1.
 */
/**
 * How many pages a band's questions take at page scale `ps`, the first one starting at `startY`
 * and the rest at `nextY`. Mirrors _placeItem's flow (two columns, then a new page) without drawing.
 */
function _bandPages(ctx, questions, startY, nextY, ps, worked) {
    const m = _questionPageMetrics(ctx, ps);
    m.worked = worked;
    const { cols, pageBottom } = m;
    let y = startY, top = startY, col = 0, pages = 1;
    for (const item of questions) {
        const { itemH, hasMeta } = _measureQuestion(ctx, m, item);
        if (y + itemH > pageBottom && y > top) {
            if (cols === 2 && col === 0) col = 1;
            else { col = 0; pages++; top = nextY; }
            y = top;
        }
        // drawQuestionPage checks the measured height but moves down by the drawn one, which
        // leaves out the measure's 6 mm reserve and draws the meta row 2 mm shorter (at most).
        y += itemH - 6 * ps - (hasMeta ? 2 * ps : 0);
    }
    return pages;
}

/**
 * The page scale for one band of the worked copy. Its ink (working rows, a wrapped answer)
 * can make a question taller than on the student sheet, which pushed the last question or
 * two onto a page of its own. Each band keeps to as many pages as the student sheet used:
 * the scale closes up in small steps (to 85%) until it does.
 */
function _workedBandScale(ctx, m0, questions, startY, ps) {
    if (m0.maxPerPage > 0) return ps;   // laid out by the density rule
    const first = (k) => startY + _drawOutcomesStrip(ctx, _questionPageMetrics(ctx, ps * k), startY, { dry: true });
    const room = _bandPages(ctx, questions, first(1), startY, ps, false);
    for (const k of [1, 0.95, 0.9, 0.85]) {
        if (_bandPages(ctx, questions, first(k), startY, ps * k, true) <= room) return ps * k;
    }
    return ps;
}

/**
 * Puts a set's pages into Page Order. `pieces` are the page runs the set drew, in drawing order
 * ({ pType, from, to }, page numbers, contiguous). A key or worked copy placed before its question
 * pages is drawn after them, because it needs their counts; here its pages move into place.
 * jsPDF's movePage moves one page to a new index and shifts the rest, as this loop does on `cur`.
 */
function _orderSetPages(doc, pieces, selectedPages) {
    const rank = (pType) => selectedPages.indexOf(pType);
    const runs = (list) => list.flatMap(pc => Array.from({ length: pc.to - pc.from + 1 }, (_, k) => pc.from + k));
    const drawn = runs(pieces);
    if (!drawn.length) return;
    const wanted = runs([...pieces].sort((a, b) => rank(a.pType) - rank(b.pType)));
    if (drawn.every((page, k) => page === wanted[k])) return;
    const first = drawn[0];
    const cur = [...drawn];          // cur[k] is the page now at index first + k
    wanted.forEach((page, k) => {
        const j = cur.indexOf(page, k);
        if (j !== k) {
            doc.movePage(first + j, first + k);
            cur.splice(k, 0, ...cur.splice(j, 1));
        }
    });
}

function _drawWorkedPages(env, { sets, visibleCounts, startNumFor, exportId, workedHead, addPage }) {
    const { getPScale, selectedPages, ctx } = env;
    // The copy repeats the student pages in their print order.
    const studentBands = selectedPages.filter(b => BAND_KEYS.includes(b));
    const solo = studentBands.length === 0;
    const bands = solo ? ['easy', 'medium', 'hard'] : studentBands;
    let soloNum = 1;
    for (const band of bands) {
        const known = solo ? null : visibleCounts[band];
        const qs = (sets[band] || []).slice(0, known ?? (sets[band] || []).length);
        if (!qs.length) continue;
        addPage();
        const ps = getPScale(band);
        const sy = workedHead(band, ps);
        const start = solo ? soloNum : startNumFor(band);
        // A band the student sheet printed on one page stays on one page here.
        const wps = known != null ? _workedBandScale(ctx, _questionPageMetrics(ctx, ps), qs, sy, ps) : ps;
        const overflow = drawQuestionPage(ctx, qs, sy, wps, exportId, start, () => workedHead(band, ps, true),
            env.cfg.showBandGuide === false ? null : spectrumLayout(band, guideOf(state)),
            { worked: true, noCap: known != null });
        soloNum += qs.length - overflow;
    }
}

/** The questions an answer key shows: those the set printed on its question pages. */
function keySetsOf(sets, visibleCounts) {
    return {
        easy:   (sets.easy   || []).slice(0, visibleCounts.easy   ?? (sets.easy   || []).length),
        medium: (sets.medium || []).slice(0, visibleCounts.medium ?? (sets.medium || []).length),
        hard:   (sets.hard   || []).slice(0, visibleCounts.hard   ?? (sets.hard   || []).length),
    };
}

/** The first number of each band, as the sheet numbers it (see sheetStartNumbers). */
function keyStartNumsOf(sets, visibleCounts, selectedPages) {
    const at = sheetStartNumbers(selectedPages, sets, visibleCounts);
    return { Easy: at.easy, Medium: at.medium, Hard: at.hard };
}

/**
 * Output → Answers → Answer keys as it applies to this session. A separate PDF is
 * part of batch export, so it follows bulk export's tier (FEATURE_MIN_TIER): on the free
 * plan the keys stay with each set.
 */
export function effectiveKeyPlacement(cfg = state.settings) {
    return cfg.keyPlacement === 'file' && hasFeature(FEATURE.BULK_EXPORT) ? 'file' : 'each';
}

/**
 * Where the answer keys go for this export: { each, file }. A separate PDF needs a
 * question page ticked as well; with the key alone it is the whole PDF, so it stays in place.
 */
export function keyPlan(cfg, selectedPages) {
    if (!selectedPages.includes('key')) return { each: false, file: false };
    if (selectedPages.every(p => p === 'key')) return { each: true, file: false };
    const file = effectiveKeyPlacement(cfg) === 'file';
    return { each: !file, file };
}

/** Keys in their own PDF: each set's key is kept and drawn after the sets (drawKeySet). */
export function prepareKeyDeferral(env, plan) {
    env.keysDeferred = plan.file;
    env.keyQueue = [];
}

/**
 * Draw one set's answer key into the separate answer-key PDF: a page headed with the set
 * number and the worksheet ID, so it matches the sheet with the same ID.
 */
export function drawKeySet(env, rec, i, count, { title = DEFAULT_TITLE, sub = '' } = {}) {
    const { doc, ctx } = env;
    const { sets, visibleCounts, exportId } = rec;
    const pagesBefore = env.isFirstPage ? 0 : doc.getNumberOfPages();
    if (!env.isFirstPage) doc.addPage();
    env.isFirstPage = false;
    ctx.drawWatermark();
    const ps = env.getPScale('key');
    const setIndicator = [setLabel(env, i, count), `ID ${exportId}`].filter(Boolean).join(' · ');
    const sy = drawPageHead(ctx, { title, sub, band: 'key', hero: false, setIndicator, pScale: ps });
    drawKeyPage(ctx, keySetsOf(sets, visibleCounts), sy, ps, exportId, keyStartNumsOf(sets, visibleCounts, env.selectedPages));
    const end = doc.getNumberOfPages();
    for (let p = pagesBefore + 1; !env.isFirstPage && p <= end; p++) {
        doc.setPage(p);
        _drawPageMargins(env, { title, page: p - pagesBefore, pages: end - pagesBefore });
    }
    doc.setPage(end);
}

const GUIDELINE_PT = 8, GUIDELINE_ROW_MM = 3.9;
const BAND_TITLES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/**
 * One question's entry in the marking guidelines: its number, marks and answer, then its criteria.
 * Returns rows of { text, indent, bold, tick }.
 */
function _guidelineRows(doc, q, number, { width, pt, pdfFont }) {
    const wrap = (text, w, bold = false) => {
        doc.setFont(pdfFont, bold ? 'bold' : 'normal');
        doc.setFontSize(pt);
        return wrapMathsLines(doc, latexToText(text, { draw: true }), w);
    };
    const marks = marksOf(q);
    // A question in parts lists each part's answer, as the key does.
    const answer = (q.partMarks ? String(q.answerDisplay).split('\n').join(';  ') : workedAnswerText(q)) || 'See the worked answers.';
    const head = wrap(`${number}.  (${marks} mark${marks === 1 ? '' : 's'})  ${answer}`, width - 2, true)
        .map((text, i) => ({ text, indent: i ? 5 : 0, bold: true }));
    let lines = guideLines(q);
    // Below 3 marks the levels are short enough to say outright.
    if (!lines.length && marks === 2) {
        lines = shortCriteria(q).map(text => ({ text }));
    }
    if (!lines.length) lines = [{ text: '1 mark: correct answer.' }];
    const body = lines.flatMap(g => wrap(g.text, width - 9).map((text, i) => ({ text, indent: 5, tick: g.tick && i === 0 })));
    return [...head, ...body];
}

/**
 * Draw one set's marking guidelines into their own PDF, in two columns: each set opens on a new
 * page, headed with its label and worksheet ID so it matches the sheet.
 */
export function drawGuidelines(env, rec, { title = DEFAULT_TITLE, sub = '' } = {}) {
    const { doc, ctx, dims } = env;
    const { sets, visibleCounts, exportId, label } = rec;
    const { PAGE_WIDTH, PAGE_HEIGHT, MARGIN } = dims;
    const ps = env.getPScale('key');
    const pt = GUIDELINE_PT * ps, rowH = GUIDELINE_ROW_MM * ps;
    const colW = (PAGE_WIDTH - 2 * MARGIN - 8) / 2;
    const bottom = PAGE_HEIGHT - MARGIN - 6;
    const pagesBefore = env.isFirstPage ? 0 : doc.getNumberOfPages();
    let top, y, col;
    const addPage = (cont) => {
        if (!env.isFirstPage) doc.addPage();
        env.isFirstPage = false;
        ctx.drawWatermark();
        const setIndicator = [label, `ID ${exportId}`].filter(Boolean).join(' · ');
        top = y = drawPageHead(ctx, { title, sub, band: 'guidelines', hero: false, setIndicator, pScale: ps, cont });
        col = 0;
    };
    addPage(false);
    const room = (h) => {
        if (y + h <= bottom || y === top) return;
        if (col === 0) { col = 1; y = top; } else addPage(true);
    };
    const shown = keySetsOf(sets, visibleCounts);
    const starts = keyStartNumsOf(sets, visibleCounts, env.selectedPages);
    for (const band of BAND_KEYS) {
        const questions = shown[band];
        if (!questions.length) continue;
        const entries = questions.map((q, i) => _guidelineRows(doc, q, (starts[BAND_TITLES[band]] ?? 1) + i, { width: colW, pt, pdfFont: ctx.pdfFont }));
        room((entries[0].length + 2) * rowH);   // a heading never sits alone at the foot
        doc.setFont(ctx.pdfFont, 'bold'); doc.setFontSize(pt + 1); doc.setTextColor(...PRINT_INK);
        doc.text(`${BAND_TITLES[band]}: ${totalMarks(questions)} marks`, MARGIN + col * (colW + 8), y);
        y += rowH * 1.4;
        for (const rows of entries) {
            room(rows.length * rowH);
            for (const row of rows) {
                if (y > bottom) room(rowH);
                const x = MARGIN + col * (colW + 8) + row.indent;
                if (row.tick) _drawTick(doc, x - 1.2, y, 1.8 * ps);
                doc.setFont(ctx.pdfFont, row.bold ? 'bold' : 'normal'); doc.setFontSize(pt);
                doc.setTextColor(...(row.bold ? PRINT_INK : SOFT_INK));
                drawSup(doc, row.text, x, y, pt);
                y += rowH;
            }
            y += rowH * 0.45;
        }
    }
    const end = doc.getNumberOfPages();
    for (let p = pagesBefore + 1; p <= end; p++) {
        doc.setPage(p);
        _drawPageMargins(env, { title, page: p - pagesBefore, pages: end - pagesBefore });
        drawExportIdFooter(ctx, exportId);
    }
    doc.setPage(end);
}

/**
 * Where the worked-answers copy goes for this export: { each, end, file }. 'each'
 * keeps it inside every set (its place in the page order). With no other page
 * ticked the worked copy is the whole PDF, so it is drawn in place.
 */
export function workedPlan(cfg, selectedPages) {
    if (!selectedPages.includes('worked')) return { each: false, end: false, file: false };
    const place = cfg.workedPlacement || 'each';
    if (selectedPages.every(p => p === 'worked')) return { each: true, end: false, file: false };
    return { each: place === 'each', end: place === 'end' || place === 'end-file', file: place === 'file' || place === 'end-file' };
}

/** Get an export env ready to collect worked copies for after the sets or another file. */
export function prepareWorkedDeferral(env, plan) {
    env.workedDeferred = plan.end || plan.file;
    env.workedFollows  = plan.end;
    env.workedQueue    = [];
}

/**
 * Draw one set's worked copy from its record (prepareWorkedDeferral), after all the
 * sets of `env`'s PDF or into a second PDF. Each copy opens with its own head and
 * carries its own "Page n of N" footer; duplex padding follows the export's setting.
 */
export function drawWorkedSet(env, rec, i, count, { title = DEFAULT_TITLE, sub = '' } = {}) {
    const { doc, cfg, ctx } = env;
    const { sets, visibleCounts, exportId } = rec;
    const pagesBefore = env.isFirstPage ? 0 : doc.getNumberOfPages();
    const addPage = () => {
        if (!env.isFirstPage) doc.addPage();
        env.isFirstPage = false;
        ctx.drawWatermark();
    };
    const setIndicator = setLabel(env, i, count);
    let heroDone = false;
    const workedHead = (band, ps, cont = false) => {
        const hero = !heroDone;
        heroDone = true;
        return drawPageHead(ctx, { title, sub, band, hero, setIndicator, pScale: ps, cont, worked: true });
    };
    const startNumFor = (diff) => sheetStartNumbers(env.selectedPages, sets, visibleCounts)[diff];
    _drawWorkedPages(env, { sets, visibleCounts, startNumFor, exportId, workedHead, addPage });

    const end = doc.getNumberOfPages();
    for (let p = pagesBefore + 1; !env.isFirstPage && p <= end; p++) {
        doc.setPage(p);
        _drawPageMargins(env, { title, page: p - pagesBefore, pages: end - pagesBefore });
    }
    doc.setPage(end);
    if (i < count - 1 && !env.isFirstPage && _needsPad(cfg, end - pagesBefore)) _drawPadPage(env);
}

/**
 * Synchronous whole-export driver (used by tests; the UI loops itself to show progress).
 * `workedDoc` receives the worked copies when the plan puts them in a separate PDF;
 * the result then carries `workedEnv`.
 */
export function drawExportSync(doc, { count = 1, each = 1, exportBase = 1, title = DEFAULT_TITLE, sub = '', pdfFont = 'helvetica', makeSets, workedDoc = null, keyDoc = null, guideDoc = null, versions = false } = {}) {
    const env = createExportEnv(doc, { pdfFont });
    _prepareCopies(env, count, each);
    env.versions = versions;
    if (guideDoc) env.guideQueue = [];
    const plan = workedPlan(env.cfg, env.selectedPages);
    prepareWorkedDeferral(env, plan);
    prepareKeyDeferral(env, keyPlan(env.cfg, env.selectedPages));
    for (let i = 0; i < count; i++) {
        env.cfg.exportCount = (env.cfg.exportCount || 0) + 1;
        drawExportSet(env, i, count, exportBase, { title, sub, makeSets });
    }
    printCopiesInTurn(env);
    if (plan.end) env.workedQueue.forEach((rec, k) => drawWorkedSet(env, rec, k, count, { title, sub }));
    if (plan.file && workedDoc) {
        const wenv = createExportEnv(workedDoc, { pdfFont, selectedPages: env.selectedPages });
        env.workedQueue.forEach((rec, k) => drawWorkedSet(wenv, rec, k, count, { title, sub }));
        env.workedEnv = wenv;
    }
    if (env.keysDeferred && keyDoc) {
        const kenv = createExportEnv(keyDoc, { pdfFont, selectedPages: env.selectedPages });
        env.keyQueue.forEach((rec, k) => drawKeySet(kenv, rec, k, count, { title, sub }));
        env.keyEnv = kenv;
    }
    if (env.guideQueue?.length) {
        const genv = createExportEnv(guideDoc, { pdfFont, selectedPages: env.selectedPages });
        env.guideQueue.forEach(rec => drawGuidelines(genv, rec, { title, sub }));
        env.guideEnv = genv;
    }
    return env;
}

export async function exportPDF({ versions = false } = {}) {
    if (isExporting) return false;

    syncSettingsFromDOM();

    const activeTopics = activeTopicsOf(state);
    if (activeTopics.length === 0) {
        showToast('Select at least one topic to export.', 'error');
        return false;
    }

    // What was exported, in words, once the PDF is saved. The caller says it with what is left of
    // the quota, or gives back unused copies when it stays false.
    let exported = false;
    isExporting = true;
    const exportBtn = document.getElementById('export-btn-main');
    const exportBtnOrigHTML = exportBtn ? exportBtn.innerHTML : '';
    if (exportBtn) {
        exportBtn.disabled = true;
        exportBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating…';
    }

    const cfg = state.settings;
    setCuesShown(cfg.showCues !== false);
    const pageOrder   = cfg.pageOrder || ['easy', 'medium', 'hard', 'key'];
    const selections  = cfg.opts;
    const selectedPages = pageOrder.filter(p => selections[p]);
    // Versions A to D always come with their answer keys.
    if (versions && !selectedPages.includes('key')) selectedPages.push('key');

    if (selectedPages.length === 0) {
        showToast('Select at least one page.', 'error');
        isExporting = false;
        if (exportBtn) { exportBtn.disabled = false; exportBtn.innerHTML = exportBtnOrigHTML; }
        return false;
    }

    const diffInPDF = ['easy', 'medium', 'hard'].filter(p => selectedPages.includes(p));
    if (diffInPDF.length > 0 && diffInPDF.length < 3) {
        const skipped = ['Easy', 'Medium', 'Hard'].filter((_, i) => !diffInPDF.includes(['easy', 'medium', 'hard'][i]));
        const included = diffInPDF.map(d => d[0].toUpperCase() + d.slice(1));
        const join = list => list.length <= 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
        showToast(`This PDF has ${join(included)} questions only. To add ${join(skipped)}, tick ${skipped.length === 1 ? 'it' : 'them'} under Output, Pages.`, 'warning');
    }

    const L = document.getElementById('loading-overlay');
    const T = document.getElementById('loading-text');
    const B = document.getElementById('loading-progress');

    const title    = cfg.title || DEFAULT_TITLE;
    const sub      = cfg.sub   || '';
    // Clamp the requested bulk count to the universal hard ceiling and tier limit.
    const count    = versions ? requestedExportCopies(VERSION_LETTERS.length) : (() => {
        const el = document.getElementById('bulkCount');
        const raw = el ? Math.max(1, parseInt(el.value, 10) || 1) : 1;
        const ceiling = Math.min(raw, FREE_LIMITS.BULK_EXPORT_MAX);
        const clamped = requestedExportCopies(raw);
        if (clamped < raw) {
            const msg = clamped < ceiling
                ? `This plan exports ${clamped} ${clamped === 1 ? 'worksheet' : 'worksheets'} at a time. Bulk export is on the Pro plan.`
                : `One export holds up to ${FREE_LIMITS.BULK_EXPORT_MAX} different worksheets.`;
            showToast(msg, 'warning');
        }
        return clamped;
    })();
    // Copies of each worksheet: the student pages repeat, the answers print once.
    const each = requestedSameCopies(document.getElementById('sameCount')?.value, count);
    const filename = (() => { const el = document.getElementById('exportFilename'); return el ? el.value : 'MathsQuiz'; })()
        .trim().replace(/[^a-z0-9-_]/gi, '_') || 'MathsQuiz';

    if (L) { L.style.display = 'flex'; L.style.opacity = '1'; }
    if (T) T.innerText = 'Starting Export...';
    if (B) B.style.width = '0%';

    try {
        if (T) T.innerText = 'Loading PDF Engine...';
        const jspdfModule = await loadJSPDF();
        const { jsPDF } = jspdfModule;

        const doc = createExportDoc(jsPDF, cfg, { compress: each > 1 });
        let pdfFont = 'helvetica';

        let wmImg = null;
        if (state.watermarkSrc) {
            wmImg = await printableWatermark(state.watermarkSrc)
                .catch(() => { showToast("The watermark picture can't be opened, so this PDF has no watermark.", 'warning'); return null; });
        }

        const env = createExportEnv(doc, { cfg, pdfFont, wmImg, activeTopics, selectedPages });
        _prepareCopies(env, count, each);
        env.versions = versions;
        const guides = cfg.guidelinesPdf && state.stage === 'Stage 6' && hasFeature(FEATURE.MARKING_GUIDES);
        if (guides) env.guideQueue = [];
        // Worked answers with each set, after all the sets, or in a second PDF.
        const wPlan = workedPlan(cfg, selectedPages);
        prepareWorkedDeferral(env, wPlan);
        prepareKeyDeferral(env, keyPlan(cfg, selectedPages));

        const fontName = exportFontName(cfg);
        if (fontName) {
            if (T) T.innerText = 'Loading fonts...';
            pdfFont = await loadExportFont(doc, cfg);
            if (pdfFont === 'helvetica') {
                showToast(`Couldn't load the "${fontName}" font — exporting with the standard PDF font instead.`, 'warning');
            }
        }
        env.setFont(pdfFont);
        applyGlyphFallback(doc, pdfFont);

        // Capture the base seed once so all alternate sets are consistent
        // offsets of it, even if the loop yields to the event loop between iterations.
        const exportBase = cfg.previewSeed ?? Date.now();

        for (let i = 0; i < count; i++) {
            if (T) T.innerText = `Generating Set ${i + 1}/${count}`;
            if (B) B.style.width = Math.round((i / count) * 100) + '%';
            await new Promise(r => setTimeout(r, 10));
            cfg.exportCount = (cfg.exportCount || 0) + 1;
            drawExportSet(env, i, count, exportBase, { title, sub });
        }
        printCopiesInTurn(env);

        if (wPlan.end) {
            if (T) T.innerText = 'Adding worked answers...';
            await new Promise(r => setTimeout(r, 10));
            env.workedQueue.forEach((rec, k) => drawWorkedSet(env, rec, k, count, { title, sub }));
        }

        if (T) T.innerText = 'Saving PDF...';
        if (B) B.style.width = '100%';
        await new Promise(r => setTimeout(r, 100));

        doc.save(filename + '.pdf');

        // The worked answers on their own: a second file with the same font and watermark.
        if (wPlan.file && env.workedQueue.length) {
            if (T) T.innerText = 'Saving worked answers PDF...';
            const wdoc = createExportDoc(jsPDF, cfg);
            if (pdfFont !== 'helvetica') {
                const ok = await loadFontForPDF(wdoc, pdfFont, 400);
                if (ok && !(await loadFontForPDF(wdoc, pdfFont, 700))) aliasBoldToRegular(wdoc, pdfFont);
            }
            const wenv = createExportEnv(wdoc, { cfg, pdfFont, wmImg, activeTopics, selectedPages });
            wenv.setFont(pdfFont);
            env.workedQueue.forEach((rec, k) => drawWorkedSet(wenv, rec, k, count, { title, sub }));
            await new Promise(r => setTimeout(r, 300));   // let the first download start
            wdoc.save(filename + '-worked-answers.pdf');
        }

        // The answer keys on their own: a second file, one key per sheet, matched by worksheet ID.
        if (env.keysDeferred && env.keyQueue.length) {
            if (T) T.innerText = 'Saving answer keys PDF...';
            const kdoc = createExportDoc(jsPDF, cfg);
            if (pdfFont !== 'helvetica') {
                const ok = await loadFontForPDF(kdoc, pdfFont, 400);
                if (ok && !(await loadFontForPDF(kdoc, pdfFont, 700))) aliasBoldToRegular(kdoc, pdfFont);
            }
            const kenv = createExportEnv(kdoc, { cfg, pdfFont, wmImg, activeTopics, selectedPages });
            kenv.setFont(pdfFont);
            env.keyQueue.forEach((rec, k) => drawKeySet(kenv, rec, k, count, { title, sub }));
            await new Promise(r => setTimeout(r, 300));   // let the download start
            kdoc.save(filename + '-answer-keys.pdf');
        }

        // Marking guidelines: a file of their own, one set after another.
        if (env.guideQueue?.length) {
            if (T) T.innerText = 'Saving marking guidelines PDF...';
            const gdoc = createExportDoc(jsPDF, cfg);
            if (pdfFont !== 'helvetica') {
                const ok = await loadFontForPDF(gdoc, pdfFont, 400);
                if (ok && !(await loadFontForPDF(gdoc, pdfFont, 700))) aliasBoldToRegular(gdoc, pdfFont);
            }
            const genv = createExportEnv(gdoc, { cfg, pdfFont, wmImg, activeTopics, selectedPages });
            genv.setFont(pdfFont);
            env.guideQueue.forEach(rec => drawGuidelines(genv, rec, { title, sub }));
            await new Promise(r => setTimeout(r, 300));   // let the download start
            gdoc.save(filename + '-marking-guidelines.pdf');
        }

        const totalPages = doc.getNumberOfPages();
        const sheets = count === 1 ? '1 worksheet' : `${count} worksheets`;
        const copyMsg = each > 1 ? `${each} copies of ${count === 1 ? '1 worksheet' : `each of ${count} worksheets`}` : sheets;
        const pageMsg = totalPages === 1 ? '1 page' : `${totalPages} pages`;
        exported = `Exported ${copyMsg} · ${pageMsg}`;

    } catch (e) {
        console.error(e);
        const detail = (e && e.message) ? `: ${e.message}` : '';
        showToast(`PDF export failed${detail}`, 'error');
    } finally {
        isExporting = false;
        if (exportBtn) {
            exportBtn.disabled = false;
            exportBtn.innerHTML = exportBtnOrigHTML;
        }
        if (L) { L.style.opacity = '0'; setTimeout(() => L.style.display = 'none', 300); }
    }
    return exported;
}
