// =============================================================
// test/regression/checks.mjs — checks on what the export prints.
//
// Each check returns findings: { check, detail }. The sweep (sweep.mjs) adds
// where the finding came from. Checks read three things:
//   - the PDF page as test/_pdfHarness.mjs records it: text fragments, text boxes
//     and lines in millimetres;
//   - the question sets each copy printed (clue, worked, diagram, …);
//   - the HTML the preview would show for each clue (renderers/htmlUtils.js).
// Rules shared with the generator tests live in rules.mjs.
// =============================================================
import { formatClue } from '../../renderers/htmlUtils.js';
import { buildPrims, isPrimDiagram } from '../../renderers/diagramPrims.js';
import { formulaCardsFor } from '../../core/formulaSheet.js';
import { SUB_OPS, isSubOpAllowed } from '../../generators/subOps.js';
import {
    articleProblem, centNoteProblem, cueProblem, decimalMismatchProblem, factorisationProblem, histogramProblem,
    htmlText, lShapeProblem, matchstickProblem, precisionProblem, RAW_TOKENS, rawTokenIds, ropePieceProblem,
    ratioShareProblem, shapeKey, splitDelimiterProblem, triangleProblem, workingProblem,
} from './rules.mjs';

/** Overlap, in mm (or diagram units), below which two boxes are touching rather than colliding. */
export const TOL = 0.3;

// Line styles the drawers use (dash pattern, as jsPDF received it).
const WORKING_RULE = '0.5,1.5';   // "Working" dotted rules, grey 150
const WRITE_IN = ['0.8,1.2', '0.5,1'];  // answer tracks and key score rules
const CUE_UNDERLINE = '0.6,0.6';  // the Easy concept underline (pdfExport _drawClueInline)
const COLUMN_DIVIDER = '170,170,170';

const dashKey = (dash) => (dash && dash.length ? dash.join(',') : '');
const snip = (s, n = 60) => (String(s).length > n ? String(s).slice(0, n) + '…' : String(s));

// ---- Page roles --------------------------------------------------------------------

// The difficulty spectrum runs along the foot of each question page: grade letters
// sit on its track and profile words sit beside it (pdf/pdfSpectrum.js). The grade
// descriptor is drawn bold and its profile follows as a separate run (": guided, …"),
// so that run is matched by its lower-case profile start.
const SPECTRUM_TEXT = /^(([A-E]|Elementary|Basic|Sound|Thorough|Extensive)(\b|$)|: [a-z])/;
const isSpectrumText = (box, H) => box.y > H - 45 && SPECTRUM_TEXT.test(box.s);

/** 'key' for the answer key, otherwise 'band' (a worksheet page). */
export function pageRole(page) {
    return page.text.some(t => /ANSWER KEY/.test(t)) ? 'key' : 'band';
}

/** Difficulty named by a band page's pill ('EASY' etc.), or null for a running head with none. */
export function pillBand(page) {
    const pill = { EASY: 'Easy', MEDIUM: 'Medium', HARD: 'Hard' };
    for (const t of page.text) if (pill[t]) return pill[t];
    return null;
}

// ---- Geometry ----------------------------------------------------------------------

function boxesOverlap(a, b) {
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return ox > TOL && oy > TOL;
}

/** True when the segment (x1,y1)-(x2,y2) passes through the box, shrunk by `tol` on each side. */
function segmentHitsBox(seg, box, tol = TOL) {
    const l = box.x + tol, r = box.x + box.w - tol, t = box.y + tol, b = box.y + box.h - tol;
    if (r <= l || b <= t) return false;
    const minX = Math.min(seg.x1, seg.x2), maxX = Math.max(seg.x1, seg.x2);
    const minY = Math.min(seg.y1, seg.y2), maxY = Math.max(seg.y1, seg.y2);
    if (maxX < l || minX > r || maxY < t || minY > b) return false;   // cheap reject
    const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    const steps = Math.max(2, Math.ceil(len / 0.2));
    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = seg.x1 + (seg.x2 - seg.x1) * u, y = seg.y1 + (seg.y2 - seg.y1) * u;
        if (x >= l && x <= r && y >= t && y <= b) return true;
    }
    return false;
}

/**
 * Checks one PDF page's geometry.
 * @param {object} page  { text, boxes, lines } from the harness
 * @param {object} o     { W, H, M, band } — page size and margin in mm, and the page's difficulty
 */
export function geometryFindings(page, { W, H, M, band }) {
    const out = [];
    const boxes = page.boxes || [];
    const lines = page.lines || [];

    // Text on text
    for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
            if (boxesOverlap(boxes[i], boxes[j])) {
                out.push({ check: 'text-overlap', detail: `"${snip(boxes[i].s, 30)}" over "${snip(boxes[j].s, 30)}"` });
            }
        }
    }

    // Prompt text on a write-in rule (Working dots, answer track, score line)
    const writeIn = lines.filter(l => WRITE_IN.includes(dashKey(l.dash)) || dashKey(l.dash) === WORKING_RULE);
    for (const box of boxes) {
        const hit = writeIn.find(l => segmentHitsBox(l, box));
        if (hit) out.push({ check: 'prompt-on-working', detail: `"${snip(box.s)}" crosses a ${dashKey(hit.dash) === WORKING_RULE ? 'Working' : 'write-in'} rule` });
    }

    // Text on any other drawn line (diagram strokes, rules). Column dividers, the
    // Easy concept underline and the write-in rules above are not prompt text.
    // The difficulty spectrum's grade markers sit on its track by design.
    const others = lines.filter(l => !WRITE_IN.includes(dashKey(l.dash)) && dashKey(l.dash) !== WORKING_RULE &&
        dashKey(l.dash) !== CUE_UNDERLINE && l.rgb.join(',') !== COLUMN_DIVIDER);
    for (const box of boxes) {
        if (isSpectrumText(box, H)) continue;
        const hit = others.find(l => segmentHitsBox(l, box));
        if (hit) out.push({ check: 'text-on-line', detail: `"${snip(box.s)}" sits on a drawn line at (${hit.x1.toFixed(1)}, ${hit.y1.toFixed(1)})` });
    }

    // Printing: nothing off the sheet (3 mm, past most printers' edge), and body
    // text within the margins. The footer and running head sit in the margin by design.
    const onSheet = (x0, y0, x1, y1) => x0 >= 3 && y0 >= 3 && x1 <= W - 3 && y1 <= H - 3;
    for (const box of boxes) {
        if (!onSheet(box.x, box.y, box.x + box.w, box.y + box.h)) {
            out.push({ check: 'off-page', detail: `"${snip(box.s)}" at (${box.x.toFixed(1)}, ${box.y.toFixed(1)})` });
        }
        if (box.x < M - 0.5 || box.x + box.w > W - M + 0.5) {
            out.push({ check: 'out-of-margin', detail: `"${snip(box.s)}" runs past the side margin` });
        }
        // Body text (above the footer band) must not run down into it
        if (box.y < H - M && box.y + box.h > H - M + 0.5) {
            out.push({ check: 'out-of-margin', detail: `"${snip(box.s)}" runs into the footer band` });
        }
    }
    for (const l of lines) {
        const x0 = Math.min(l.x1, l.x2), x1 = Math.max(l.x1, l.x2);
        const y0 = Math.min(l.y1, l.y2), y1 = Math.max(l.y1, l.y2);
        if (x0 < 3 || y0 < 3 || x1 > W - 3 || y1 > H - 3) {
            out.push({ check: 'off-page', detail: `line at (${l.x1.toFixed(1)}, ${l.y1.toFixed(1)})` });
        }
        // The spectrum track (foot of the page) may run to the edge: it is a scale, not text
        const spectrum = y0 > H - 45;
        if (!spectrum && (x0 < M - 0.5 || x1 > W - M + 0.5)) out.push({ check: 'out-of-margin', detail: `line at (${l.x1.toFixed(1)}, ${l.y1.toFixed(1)}) runs past the side margin` });
    }

    // Cue markup: the concept underline is an Easy-only cue, so Medium, Hard and the key must not draw it
    if (band !== 'Easy') {
        const n = lines.filter(l => dashKey(l.dash) === CUE_UNDERLINE).length;
        if (n) out.push({ check: 'cue-underline', detail: `${n} concept underline(s) on a ${band ?? 'key'} page` });
    }
    return out;
}

/** Raw-token and near-empty checks for one page. */
export function pageFindings(page, { role, band }) {
    const out = [];
    const joined = page.text.join(' ');
    for (const id of rawTokenIds(joined)) {
        const rule = RAW_TOKENS.find(t => t.id === id);
        const m = rule.re.exec(joined);
        out.push({ check: 'raw-token', detail: `${id}: ${rule.why}, "${snip(joined.slice(Math.max(0, m.index - 20), m.index + 25), 60)}"` });
    }
    if (role === 'band') {
        if (page.q === 0) out.push({ check: 'blank-page', detail: `${band} page has no questions` });
        else if (page.q === 1) out.push({ check: 'near-empty-page', detail: `${band} page has one question` });
    } else {
        const answers = page.text.filter(t => /^\d+\.\s*$/.test(t)).length;
        if (answers === 0) out.push({ check: 'blank-page', detail: 'answer key page has no answers' });
    }
    return out;
}

// ---- Diagram labels ---------------------------------------------------------------

/** Segments of a primitive diagram's strokes, in its own units. */
function strokeSegments(prims) {
    const segs = [];
    for (const it of prims.items) {
        if (it.t === 'path' || it.t === 'poly') {
            const pts = it.pts || [];
            for (let i = 0; i + 1 < pts.length; i++) segs.push({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1] });
            if (it.t === 'poly' && pts.length > 2) {
                const [a, b] = [pts[pts.length - 1], pts[0]];
                segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
            }
        } else if (it.t === 'circle') {
            const n = 36;
            for (let i = 0; i < n; i++) {
                const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
                segs.push({ x1: it.cx + it.r * Math.cos(a0), y1: it.cy + it.r * Math.sin(a0), x2: it.cx + it.r * Math.cos(a1), y2: it.cy + it.r * Math.sin(a1) });
            }
        }
    }
    return segs;
}

/** Labels of a diagram that sit on one of its own strokes or on another label, in diagram units. */
export function diagramLabelFindings(diagram, { tol = 0.5 } = {}) {
    if (!isPrimDiagram(diagram)) return [];
    const prims = buildPrims(diagram);
    if (!prims) return [];
    const segs = strokeSegments(prims);
    const out = [], boxes = [];
    for (const it of prims.items) {
        if (it.t !== 'text' || !it.s || !it.size) continue;
        // Ink box: average glyph width, cap height above the baseline
        const w = String(it.s).length * it.size * 0.5;
        const x0 = it.anchor === 'end' ? it.x - w : it.anchor === 'start' ? it.x : it.x - w / 2;
        const box = { x: x0, y: it.y - it.size * 0.72, w, h: it.size * 0.72 };
        const hit = segs.find(s => segmentHitsBox(s, box, tol));
        if (hit) out.push({ check: 'label-on-line', detail: `${diagram.type} label "${snip(it.s, 30)}" sits on a stroke` });
        const other = boxes.find(o => o.x < box.x + box.w && box.x < o.x + o.w && o.y < box.y + box.h && box.y < o.y + o.h);
        if (other) out.push({ check: 'label-on-label', detail: `${diagram.type} labels "${snip(other.s, 30)}" and "${snip(it.s, 30)}" overlap` });
        boxes.push({ ...box, s: it.s });
    }
    return out;
}

// ---- Question sets -------------------------------------------------------------------

/** The text of every $…$ maths span in a clue, joined. */
// An escaped dollar (\$) is currency inside the maths, not a maths delimiter, so it is masked first.
const ESCAPED_DOLLAR = /\\\$/g;
const maths = (clue) => [...String(clue).replace(ESCAPED_DOLLAR, '\u0001').matchAll(/\$([^$]*)\$/g)].map(m => m[1]).join(' ');

/** Formula cards a set prints: each must keep its variables, and Stage 4 sets carry no Stage 5 card. */
const STAGE5_CARDS = ['iqr', 'compound-interest', 'depreciation'];
const CARD_VARIABLES = {
    'index-laws': [/ᵐ/, /ⁿ/],                    // m and n, as superscripts
    'linear-gradient': [/x₁/, /x₂/, /y₁/, /y₂/],
    'midpoint-distance': [/x₁/, /x₂/, /y₁/, /y₂/],
};
export function formulaFindings(sets, { stage }) {
    if (!sets) return [];
    const cards = formulaCardsFor([...(sets.easy || []), ...(sets.medium || []), ...(sets.hard || [])]);
    const out = [];
    for (const c of cards) {
        const text = c.formulas.join(' ');
        for (const re of CARD_VARIABLES[c.id] || []) {
            if (!re.test(text)) out.push({ check: 'formula-card', detail: `${c.name} card lost a variable (${re.source})` });
        }
        if (/\b([xy])\s*[−+\-]\s*\1\b/.test(text)) out.push({ check: 'formula-card', detail: `${c.name} card reads "x − x" or "y + y"` });
        if (c.id === 'percentage-of' && !/÷ 100/.test(text)) out.push({ check: 'formula-card', detail: 'Percentage card does not read (p ÷ 100) × x' });
        if (stage === 'Stage 4' && STAGE5_CARDS.includes(c.id)) out.push({ check: 'formula-card', detail: `Stage 4 set prints the Stage 5 card ${c.name}` });
    }
    const names = cards.map(c => c.name);
    if (names.includes('Range')) out.push({ check: 'formula-card', detail: 'a Range card is not disambiguated (Data or Probability)' });
    return out;
}

/** Source-level checks on one copy's question sets (clue, worked, diagram, template). */
export function setFindings(sets, { stage = null, includePath = false } = {}) {
    const out = [];
    if (!sets) return out;
    const all = [...(sets.easy || []), ...(sets.medium || []), ...(sets.hard || [])];
    const shapes = new Map();
    out.push(...formulaFindings(sets, { stage: stage ?? 'Stage 5' }));
    for (const q of all) {
        const why = centNoteProblem(q);
        if (why) out.push({ check: 'nearest-cent', detail: `${why}: "${snip(q.clue, 50)}"` });
        const tri = triangleProblem(q.diagram);
        if (tri) out.push({ check: 'triangle', detail: `${tri}: "${snip(q.clue, 50)}"` });
        out.push(...diagramLabelFindings(q.diagram));
        const article = articleProblem(q.clue);
        if (article) out.push({ check: 'article', detail: `${article}: "${snip(q.clue, 50)}"` });
        const split = splitDelimiterProblem(q.clue);
        if (split) out.push({ check: 'split-delimiter', detail: `${split}: "${snip(q.clue, 50)}"` });
        // Stage 1 and 2 items: sides, rope pieces, decimals and precision, factorising, working, cues, pool.
        const found = [
            ['l-shape', lShapeProblem(q.clue, q.answerDisplay)],
            ['rope-piece', ropePieceProblem(q.clue, q.answerDisplay)],
            ['decimal-mismatch', decimalMismatchProblem(q.answerDisplay, q.worked)],
            ['precision', precisionProblem(q.clue, q.answerDisplay, q.worked)],
            ['factorisation', factorisationProblem(q.answerDisplay)],
            ['working', workingProblem(q.clue, q.worked)],
            ['cue-limit', cueProblem(q.clue)],
        ];
        if (stage) {
            const op = (SUB_OPS[q.topic] || []).find(o => o.key === q.subOp);
            if (op && !isSubOpAllowed(op, stage, includePath, true)) {
                found.push(['pool', `${q.topic} / ${q.subOp} is not in the ${stage}${includePath ? ' with Path' : ''} pool`]);
            }
        }
        for (const [check, why] of found) if (why) out.push({ check, detail: `${why}: "${snip(q.clue, 50)}"` });
        const share = ratioShareProblem(q);
        if (share) out.push({ check: 'ratio-share', detail: `${share}: "${snip(q.clue, 50)}"` });
        const stick = matchstickProblem(q);
        if (stick) out.push({ check: 'matchstick', detail: `${stick}: "${snip(q.clue, 50)}"` });
        const hist = histogramProblem(q.diagram);
        if (hist) out.push({ check: 'histogram', detail: `${hist}: "${snip(q.clue, 50)}"` });

        // The text the preview shows for this clue: no cue markup at Hard, and no cue spans at Medium/Hard.
        const html = formatClue(q.clue, { mcqGrid: false, difficulty: q.difficulty || 'Easy' });
        const prose = htmlText(html).replace(ESCAPED_DOLLAR, '\u0001').replace(/\$[^$]*\$/g, ' ');
        for (const id of rawTokenIds(prose)) {
            out.push({ check: 'raw-token', detail: `preview ${id} outside the maths: "${snip(q.clue, 50)}"` });
        }
        // A "+ 0" term is wrong inside the maths too, so check the source maths as well
        if (rawTokenIds(maths(q.clue)).includes('plus-zero')) {
            out.push({ check: 'raw-token', detail: `preview plus-zero in the maths: "${snip(q.clue, 50)}"` });
        }
        if (q.difficulty === 'Hard' && /sem-concept|sem-constraint/.test(html)) {
            out.push({ check: 'cue-on-hard', detail: `preview draws a cue at Hard: "${snip(q.clue, 50)}"` });
        }
        if (q.difficulty === 'Medium' && /sem-concept/.test(html)) {
            out.push({ check: 'cue-on-hard', detail: `preview draws a concept cue at Medium: "${snip(q.clue, 50)}"` });
        }

        const shape = shapeKey(q.clue);
        shapes.set(shape, (shapes.get(shape) || 0) + 1);
    }
    for (const [shape, n] of shapes) {
        if (n > 1) out.push({ check: 'duplicate-template', detail: `${n} questions share a template in one set: "${snip(shape, 60)}"` });
    }
    return out;
}

/**
 * The preview and the PDF must show the same questions: the page fit the preview plans
 * (planPreviewPages, the export's own layout) against the questions copy 1 prints, band by band,
 * in order, with their numbers. `pages` are copy 1's pages. `planned` is null when the run did
 * not plan (no preview check).
 */
export function previewFindings(pages, planned) {
    if (!planned) return [];
    const { visible, startNum, printed, order = ['easy', 'medium', 'hard'] } = planned;
    // The bands in the order the sheet prints them, as the PDF's pages come.
    const shown = [];
    for (const b of order) {
        if (!printed.has(b)) continue;
        for (let k = 0; k < visible[b]; k++) shown.push(startNum[b] + k);
    }
    // The band pages of copy 1: the answer key and the worked copy repeat numbers, so they are left out.
    const printedNums = [];
    for (const page of pages) {
        if (pageRole(page) !== 'band' || page.text.some(t => /WORKED ANSWERS|Worked answers: teacher copy/.test(t))) continue;
        printedNums.push(...page.labels);
    }
    if (shown.join(',') === printedNums.join(',')) return [];
    return [{
        check: 'preview-mismatch',
        detail: `preview shows ${shown.length} questions (${shown.join(',') || 'none'}); the PDF prints ${printedNums.length} (${printedNums.join(',') || 'none'})`,
    }];
}

/** Text in the PDF that the source does not contain (a worked line cut off with an ellipsis). */
export function truncationFindings(pages, copies) {
    const printed = pages.some(p => p.text.some(t => t.includes('…')));
    if (!printed) return [];
    const source = copies.flatMap(s => s ? [...s.easy, ...s.medium, ...s.hard] : []);
    // \ldots, \dots and \cdots are written in the source as maths and print as "…" (pdfHelpers latexToText),
    // so a printed ellipsis may come from them as well as from a literal "…".
    const hasEllipsis = source.some(q => /…|\\(?:l|c)?dots(?![A-Za-z])/.test(`${q.clue} ${q.worked || ''} ${q.answerDisplay || ''}`));
    return hasEllipsis ? [] : [{ check: 'truncated-text', detail: 'the PDF cuts text short with an ellipsis (…)' }];
}
