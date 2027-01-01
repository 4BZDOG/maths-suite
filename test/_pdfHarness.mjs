// =============================================================
// test/_pdfHarness.mjs — run the real PDF export pipeline DOM-free under Node
// with jsPDF (devDependency, same 2.5.1 build the browser loads from the CDN).
//
// Questions come from a frozen fixture (test/fixtures/pdf-golden-questions.json,
// built by tools/make-pdf-fixtures.mjs) so layout goldens are independent of
// generator wording changes. The regression sweep (test/pdf-regression.test.mjs)
// instead asks for freshly generated sets (`generate: true`) in a given stage and
// Path/Review mode.
//
// Besides the question labels, every page records its text boxes and straight
// lines in millimetres (`boxes`, `lines`; a box also says whether it is `bold`), so layout
// checks can measure where things landed without a browser.
// =============================================================
import { readFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';
import { state } from '../core/state.js';
import { DEFAULT_TITLE } from '../core/autoTitle.js';
import { symbolWidth } from '../pdf/pdfHelpers.js';
import { createExportDoc, drawExportSync, createQuestionSets, planPreviewPages, PDF_MARGIN } from '../pdf/pdfExport.js';

const FIXTURES = JSON.parse(readFileSync(new URL('./fixtures/pdf-golden-questions.json', import.meta.url), 'utf8'));
const PRISTINE_SETTINGS = structuredClone(state.settings);

export const FIXTURE_KEYS = Object.keys(FIXTURES);

// 1 pt in mm. jsPDF text baselines sit on y; ascent/descent are approximate
// for the built-in Helvetica (cap height ~0.72 em, descender ~0.21 em).
const PT_MM = 25.4 / 72;
const ASCENT = 0.72, DESCENT = 0.22;

/**
 * scenario: { fixture, count, each (copies of each worksheet), paperSize, cols, questionsPerSet, blankPageMode,
 *             opts, pageOrder, showFormulaSheet, scale, showTopic, chips,
 *             outcomesHeader, showDiagrams, sets (override fixture group), settings,
 *             generate, stage, includePath, topics, subOps, seed, workedPlacement }
 *   generate: true  → every copy comes from createQuestionSets() (the real export
 *                     path, with the repeat keys of earlier copies passed on).
 *   stage / includePath / topics / subOps (topic → op keys) set the selection
 *                     for a generated run; they default to the fixture's.
 *   workedPlacement: 'each' | 'end' | 'file' | 'end-file' (settings.workedPlacement).
 * Returns { total, pages: [{ q, last, text, boxes, lines }], doc, copies, worked } where q is the
 * number of numbered question labels ("12.") drawn on that PDF page, last the
 * highest, boxes = [{ s, x, y, w, h, ink }] (mm, ink the text colour [r, g, b], top-left origin per jsPDF) and
 * lines = [{ x1, y1, x2, y2, dash, rgb }]; copies = the { easy, medium, hard } sets
 * each copy printed.
 */
export function runExport(sc = {}) {
    const fx = FIXTURES[sc.fixture || 'core'];
    const topics = sc.topics || fx.topics;
    state.selectedTopics = Object.fromEntries(topics.map(t => [t, true]));
    state.selectedSubOps = sc.subOps ? structuredClone(sc.subOps) : {};
    state.stage = sc.stage || fx.stage;
    if (sc.course) state.course = sc.course;
    state.includePath = !!sc.includePath;
    state.questionsPerSet = sc.questionsPerSet || 1;
    state.generatedSets = { easy: [], medium: [], hard: [] };
    state.settings = Object.assign(structuredClone(PRISTINE_SETTINGS), {
        paperSize: sc.paperSize || 'a4',
        cols: sc.cols || 2,
        blankPageMode: sc.blankPageMode || 'off',
        showFormulaSheet: !!sc.showFormulaSheet,
        globalFontScale: sc.scale || 1,
        showTopic: !!sc.showTopic,
        psShowOutcomeChips: !!sc.chips,
        psShowOutcomesHeader: !!sc.outcomesHeader,
        showDiagrams: sc.showDiagrams !== false,
        opts: sc.opts || { easy: true, medium: true, hard: true, key: true },
        pageOrder: sc.pageOrder || ['easy', 'medium', 'hard', 'key'],
        showExportId: true,
        workedPlacement: sc.workedPlacement || 'each',
        keyPlacement: sc.keyPlacement || 'each',
        ...(sc.settings || {}),
    });

    const doc = createExportDoc(jsPDF, state.settings);
    // A question label ("12.") sits at the left edge of a column: the page
    // margin, or W/2 + 4 for the right column (two columns of (W - 2M - 8)/2
    // with an 8 mm gutter). Clue text that happens to read "5." (maths plus
    // its full stop) starts further right and is not counted.
    const pageW = doc.internal.pageSize.getWidth();
    const isLabelX = (x) => Math.abs(x - PDF_MARGIN) < 0.01 || Math.abs(x - (pageW / 2 + 4)) < 0.01;
    const pageInfo = {};
    const rec = () => {
        const n = doc.internal.getCurrentPageInfo().pageNumber;
        return (pageInfo[n] ||= { q: 0, last: 0, labels: [], text: [], boxes: [], lines: [] });
    };
    // movePage (a key or worked copy put into Page Order after drawing) moves the records with the pages.
    const origMovePage = doc.movePage.bind(doc);
    doc.movePage = (target, before) => {
        const order = Array.from({ length: doc.getNumberOfPages() }, (_, i) => pageInfo[i + 1]);
        const [moved] = order.splice(target - 1, 1);
        order.splice(before - 1, 0, moved);
        order.forEach((r, i) => { if (r) pageInfo[i + 1] = r; else delete pageInfo[i + 1]; });
        return origMovePage(target, before);
    };

    // Draw state, so each line can be tagged with the dash and colour it was drawn with.
    let dash = [], rgb = [0, 0, 0], ink = [0, 0, 0];
    const origDash = doc.setLineDashPattern.bind(doc);
    doc.setLineDashPattern = (pattern, phase) => { dash = [...pattern]; return origDash(pattern, phase); };
    const origDraw = doc.setDrawColor.bind(doc);
    doc.setDrawColor = (...args) => {
        rgb = args.length === 1 ? [args[0], args[0], args[0]] : args.slice(0, 3);
        return origDraw(...args);
    };

    const origTextColor = doc.setTextColor.bind(doc);
    doc.setTextColor = (...args) => {
        ink = args.length === 1 && typeof args[0] === 'number' ? [args[0], args[0], args[0]] : args.slice(0, 3);
        return origTextColor(...args);
    };

    // Italic-style shear (drawDisplayLine): the call's x is offset by shear × (pageH − y)
    // so the lean cancels at the baseline. Track the shear so boxes report the baseline x.
    let shear = 0;
    const shearStack = [];
    const origSave = doc.saveGraphicsState?.bind(doc), origRestore = doc.restoreGraphicsState?.bind(doc);
    const origMatrix = doc.setCurrentTransformationMatrix?.bind(doc);
    if (origSave) doc.saveGraphicsState = () => { shearStack.push(shear); return origSave(); };
    if (origRestore) doc.restoreGraphicsState = () => { shear = shearStack.pop() ?? 0; return origRestore(); };
    if (origMatrix) doc.setCurrentTransformationMatrix = (m) => { shear = m?.shx ?? 0; return origMatrix(m); };

    const origText = doc.text.bind(doc);
    doc.text = (...args) => {
        const [t, x, y, opts] = args;
        const r = rec();
        const s = Array.isArray(t) ? t.join(' ') : String(t);
        const m = /^(\d+)\.$/.exec(s);
        if (m && isLabelX(x)) { r.q++; r.last = Math.max(r.last, +m[1]); r.labels.push(+m[1]); }
        r.text.push(s);
        if (typeof x === 'number' && typeof y === 'number' && !(opts && typeof opts === 'object' && opts.angle)) {
            const size = doc.getFontSize() * PT_MM;
            const lh = size * 1.15;
            const pageH = doc.internal.pageSize.getHeight();
            const x0 = x + shear * (pageH - y);
            const rows = (Array.isArray(t) ? t : String(t).split('\n'));
            rows.forEach((row, i) => {
                const line = String(row);
                const w = doc.getFont().fontName === 'symbol' ? symbolWidth(line, size) : doc.getTextWidth(line);
                let left = x0;
                if (opts && typeof opts === 'object') {
                    if (opts.align === 'right') left = x0 - w;
                    else if (opts.align === 'center') left = x0 - w / 2;
                }
                r.boxes.push({ s: line, x: left, y: y + i * lh - size * ASCENT, w, h: size * (ASCENT + DESCENT), ink: [...ink], bold: doc.getFont().fontStyle === 'bold' });
            });
        }
        return origText(...args);
    };

    const origLine = doc.line.bind(doc);
    doc.line = (x1, y1, x2, y2, ...rest) => {
        rec().lines.push({ x1, y1, x2, y2, dash: [...dash], rgb: [...rgb] });
        return origLine(x1, y1, x2, y2, ...rest);
    };

    const count = sc.count || 1;
    const exportBase = sc.seed ?? 1;
    const groups = fx.groups;
    // The question sets each copy printed, in order (null for a copy with no topics).
    const copies = [];
    // The question sets copy `seed` is drawn from (the fixture's, or generated for `generate`).
    const setsFor = (seed, usedKeys) => sc.generate
        ? createQuestionSets(state.settings, seed, usedKeys)
        : (sc.sets || groups[Math.round((seed - exportBase) / 1_000_000) % groups.length]);
    // The first page of each copy: copy k spans the pages from copyPages[k] up to copyPages[k + 1].
    const copyPages = [];
    const makeSets = (_cfg, seed, usedKeys) => {
        const sets = setsFor(seed, usedKeys);
        copies.push(sets);
        copyPages.push(doc.getNumberOfPages());
        return sets;
    };
    // A separate worked-answers PDF: its pages' text and numbered labels.
    const workedDoc = createExportDoc(jsPDF, state.settings);
    const wInfo = {};
    const wText = workedDoc.text.bind(workedDoc);
    workedDoc.text = (...args) => {
        const n = workedDoc.internal.getCurrentPageInfo().pageNumber;
        const r = (wInfo[n] ||= { q: 0, last: 0, text: [] });
        const str = Array.isArray(args[0]) ? args[0].join(' ') : String(args[0]);
        const m = /^(\d+)\.$/.exec(str);
        if (m && isLabelX(args[1])) { r.q++; r.last = Math.max(r.last, +m[1]); }
        r.text.push(str);
        return wText(...args);
    };
    // A separate answer-key PDF (keyPlacement 'file'): its pages' text, as for the worked copy.
    const keyDoc = createExportDoc(jsPDF, state.settings);
    const kInfo = {};
    const kText = keyDoc.text.bind(keyDoc);
    keyDoc.text = (...args) => {
        const n = keyDoc.internal.getCurrentPageInfo().pageNumber;
        const r = (kInfo[n] ||= { text: [] });
        r.text.push(Array.isArray(args[0]) ? args[0].join(' ') : String(args[0]));
        return kText(...args);
    };
    // What the preview would show for copy 1: the export's own page fit, run on the same
    // sets copy 1 is made from (createQuestionSets with no earlier copies), before drawing.
    let planned = null;
    if (sc.previewCheck) {
        // A copy of the sets: the plan reorders what it is given, and copy 1 must start unplanned.
        state.generatedSets = structuredClone(setsFor(exportBase, new Set())) || state.generatedSets;
        planned = planPreviewPages(jsPDF, state.settings);
        state.generatedSets = { easy: [], medium: [], hard: [] };
    }
    // The title and subtitle come from the settings, as exportPDF passes them (the subtitle can wrap
    // and change the page head's height, so the harness must not use drawExportSync's defaults).
    const env = drawExportSync(doc, {
        count, each: sc.each || 1, exportBase, makeSets, workedDoc, keyDoc,
        title: state.settings.title || DEFAULT_TITLE, sub: state.settings.sub || '',
    });
    const total = doc.getNumberOfPages();
    const pages = [];
    for (let i = 1; i <= total; i++) pages.push(pageInfo[i] || { q: 0, last: 0, labels: [], text: [], boxes: [], lines: [] });
    let worked = null;
    if (env.workedEnv) {
        const wTotal = workedDoc.getNumberOfPages();
        worked = { total: wTotal, pages: Array.from({ length: wTotal }, (_, i) => wInfo[i + 1] || { q: 0, last: 0, text: [] }) };
    }
    let keys = null;
    if (env.keyEnv) {
        const kTotal = keyDoc.getNumberOfPages();
        keys = { total: kTotal, pages: Array.from({ length: kTotal }, (_, i) => kInfo[i + 1] || { text: [] }) };
    }
    return { total, pages, doc, copies, worked, keys, planned, copyPages };
}
