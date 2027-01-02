// =============================================================
// pdf/pdfHelpers.js — Shared helpers used by all PDF draw modules
// =============================================================
import { ink } from '../core/ink.js';
import { trueMinus } from '../core/minus.js';
import { watermarkSizeMM } from '../core/watermark.js';
import { drawDiffIcon, DIFF_ICON_PATHS } from './pdfIcons.js';

const TEAL_INK  = ink([13, 148, 136]);   // italic emphasis in fonts with no italic

/**
 * Build a context object passed to all draw functions. `wmImg` comes from printableWatermark().
 */
export function buildCtx(doc, pdfFont, wmImg, scale, { PAGE_WIDTH, PAGE_HEIGHT, MARGIN }, settings = {}) {
    const mmToPt = mm => mm * 2.83465;

    const drawWatermark = () => {
        if (!wmImg) return;
        const opac = settings.wmOpacity !== undefined
            ? settings.wmOpacity
            : (parseFloat(document.documentElement.style.getPropertyValue('--wm-opacity')) || 0.15);
        doc.setGState(new doc.GState({ opacity: opac }));
        const { w, h } = watermarkSizeMM(wmImg.width, wmImg.height);
        // The alias stores the picture once, however many pages it is on.
        doc.addImage(wmImg.src, wmImg.format, (PAGE_WIDTH - w) / 2, (PAGE_HEIGHT - h) / 2, w, h, 'watermark', 'FAST');
        doc.setGState(new doc.GState({ opacity: 1 }));
    };

    return {
        doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, scale, mmToPt, pdfFont, wmImg, drawWatermark,
        problemSetConfig: settings.problemSetConfig || { cols: 2, showTopic: false, shuffle: false },
        wsInternalGrid:   settings.wsInternalGrid || false,
        titleScale:       settings.titleScale || 1,
        showExportId:     settings.showExportId !== false,
        showMarks:        settings.showMarks !== false,
        showBandGuide:    settings.showBandGuide !== false,
    };
}

// =============================================================
// LaTeX → Unicode text conversion (for PDF rendering)
// =============================================================
// KaTeX is used in the HTML preview; here we convert common
// LaTeX commands to their Unicode equivalents so jsPDF can
// render math as plain text (no rasterisation required).

/**
 * LaTeX → plain text for the PDF.
 *
 * Default (`draw: false`): every glyph the PDF font cannot draw is mapped to
 * an ASCII spelling. Use this for text that is only measured or wrapped.
 *
 * `draw: true`: the string is about to be drawn with drawSup() (or drawText(),
 * which uses it), so π, ≈, □ and the other symbols are kept. drawSup() draws
 * them itself, with the Symbol font or a vector box, so they print as real
 * symbols rather than "pi" or "[ ]".
 */
export function latexToText(str, { draw = false } = {}) {
    if (!str) return str;
    // Protect escaped dollar signs (\$) before splitting on $ delimiters
    let s = _protectEscapedDollars(str);
    // Replace $$...$$ and $...$ blocks with converted unicode
    s = s
        .replace(/\$\$([^$]+)\$\$/g, (_, m) => _mathMinus(_parseLatex(_restoreDollars(m))))
        .replace(/\$([^$]+)\$/g, (_, m) => _mathMinus(_parseLatex(_restoreDollars(m))));
    // Restore any remaining escaped dollar signs as literal $
    s = _restoreDollars(s);
    // Strip the small markdown-emphasis subset used in clue templates so
    // PDF text doesn't contain stray asterisks. (Bold/italic-aware drawing
    // is a future enhancement — for now we keep the words plain.)
    s = s
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/(^|[^*\w)\]])\*([^*\s][^*]*?)\*(?![*\w(])/g, '$1$2');
    // Characters the PDF font can't draw become readable ASCII ("pi", "x^6"),
    // so the worksheet stays correct instead of printing a gap or garbage.
    // Measurement-only text: a lowered log base is written inline ("log5(125)").
    if (!draw) s = s.replace(/_\(([^()]*)\)/g, '$1');
    return pdfSafeText(s, { draw });
}

// ─── Glyph fallback safety ──────────────────────────────────────────────────
// jsPDF's built-in fonts use WinAnsi encoding, which has no glyphs for π, √,
// Greek letters, or superscripts above ³ — so a clue like "π ≈ 3.14" or "x⁶"
// renders as mojibake. The embedded fonts (Inter/Roboto/… "latin" subsets from
// fontsource) lack most of them too: jsPDF then prints nothing, so "Use π ≈ 3.14"
// read "Use   3.14" and x⁶ printed as x. The exporter calls
// setLatexAsciiFallback() with `true` (standard font: map every listed glyph)
// or with a predicate hasGlyph(codePoint) for the loaded font (map only the
// glyphs it lacks). `false` turns the mapping off (unit tests, preview).
let _asciiFallback = false;
export function setLatexAsciiFallback(on) { _asciiFallback = typeof on === 'function' ? on : !!on; }

// Maths prints a true minus sign (U+2212, as KaTeX shows it in the preview): the embedded
// font's own glyph, or the Symbol font's when the standard font is used. Text that is only
// measured, and unit tests with the fallback off, keep the ASCII hyphen.
const _fontHas = (cp) => typeof _asciiFallback === 'function' && _asciiFallback(cp);
function _mathMinus(t) {
    if (!_asciiFallback) return t;
    return trueMinus(t);
}

/**
 * Apply the active glyph fallback to text about to be measured or drawn.
 * With `draw: true` nothing is mapped: drawSup() draws every symbol itself.
 */
export function pdfSafeText(s, { draw = false } = {}) {
    if (draw || !_asciiFallback || !s) return s;
    return _winAnsiSafe(s, typeof _asciiFallback === 'function' ? _asciiFallback : null);
}

/**
 * A hasGlyph(codePoint) test for an embedded font, read from the cmap jsPDF
 * parsed when the font was added. Returns null when the font has no cmap
 * (jsPDF's standard fonts), which callers treat as "map everything".
 */
export function fontGlyphTest(doc, fontName) {
    const prev = doc.getFont();
    try {
        doc.setFont(fontName, 'normal');
        const codeMap = doc.getFont()?.metadata?.cmap?.unicode?.codeMap;
        return codeMap ? (cp) => codeMap[cp] !== undefined : null;
    } catch {
        return null;
    } finally {
        doc.setFont(prev.fontName, prev.fontStyle);
    }
}

const _WINANSI_MAP = {
    'π':'pi', '≈':'~', '≤':'<=', '≥':'>=', '≠':'!=', '√':'sqrt', '∞':'inf',
    'θ':'theta', 'φ':'phi', 'μ':'mu', 'λ':'lambda', 'ω':'omega', 'α':'alpha', 'β':'beta', 'γ':'gamma', 'σ':'sigma', 'Σ':'sum', '∠':'angle ',
    'Δ':'Delta', '△':'triangle ',
    '⇒':'=>',   // U+21D2 implies
    '∪':'U',    // union
    '∩':'n',    // intersection
    '∝':'prop. to',
    '−':'-',    // U+2212 minus sign → ASCII hyphen
    '→':'->',   // U+2192 rightwards arrow
    '□':'[ ]',  // U+25A1 fill-in-the-box placeholder
    '″':"''",
    '′':"'",   // U+2032 prime (minutes, 36°52′): not in WinAnsi, so ASCII apostrophe
    '∫':'integral ', '∈':' in ', '∉':' not in ', '⊂':' subset of ', '∅':'{}', '∀':'for all ', '∃':'there exists ', '∧':' and ', '∨':' or ', '⇔':'<=>', '⊥':' perp. to ',
    'ρ':'rho', 'τ':'tau', 'ε':'epsilon', 'δ':'delta', '∂':'d',
    '̇':"'", '̈':"''", '̰':'',   // combining dot, two dots (ẋ, ẍ) and tilde below (a vector)
    '\u0302':'-hat', // combining circumflex (p̂, a sample proportion), drawn by drawSup()
    '̄':'-bar', // combining macron (overline, e.g. x̄) → "x-bar"; the glyph is not in the font
};
/**
 * drawSup() with jsPDF-style alignment ('left' | 'center' | 'right') about x.
 * Use for any text that may carry symbols, superscripts or a box.
 * @returns {number} the X position after the last glyph.
 */
export function drawSupAligned(doc, text, x, y, fontSizePt, align = 'left') {
    const w = measureSup(doc, text, fontSizePt);
    const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    return drawSup(doc, text, left, y, fontSizePt);
}

// Symbols the embedded latin subset lacks, drawn with jsPDF's built-in Symbol
// font (always available, no embedding). Values are Adobe Symbol encoding codes.
const SYMBOL_FONT_CODE = {
    'π': 'p', '≈': '\xBB', '≤': '\xA3', '≥': '\xB3', '≠': '\xB9', '∞': '\xA5',
    '→': '\xAE', '⇒': '\xDE', '∪': '\xC8', '∩': '\xC7', '∝': '\xB5', '∠': '\xD0',
    'θ': 'q', 'α': 'a', 'β': 'b', 'γ': 'g', 'σ': 's', 'Σ': 'S', 'Δ': 'D',
    'μ': 'm', 'λ': 'l', 'ω': 'w', 'φ': 'f', 'ρ': 'r', 'τ': 't', 'ε': 'e', 'δ': 'd', '∂': '\xB6',
    '∫': '\xF2', '∈': '\xCE', '∉': '\xCF', '⊂': '\xCC', '∅': '\xC6', '∀': '"', '∃': '$', '∧': '\xD9', '∨': '\xDA', '⇔': '\xDB', '⊥': '^', '′': '\xA2', '″': '\xB2',
};
// hasGlyph(codePoint), when given (an embedded font is loaded), keeps every
// character the font can draw, plus superscripts and √: drawSup() draws those
// itself (raised digits, a stroked radical), so they need no glyph.
export function _winAnsiSafe(s, hasGlyph = null) {
    if (!s) return s;
    const keep = (c) => !!hasGlyph && (c === '√' || hasGlyph(c.codePointAt(0)));
    // Standard font only: collapse runs of superscript characters into caret
    // notation, x⁴→x^4, 2¹²→2^12.
    if (!hasGlyph) s = s.replace(_SUP_RUN_RE, run => '^' + [...run].map(c => _SUP_DOWN[c] || '').join(''));
    // Subscripts (y₂, d₁) have no caret form in a plain-text string: write them inline, as ASCII.
    if (!hasGlyph) s = s.replace(_SUBC_RUN_RE, run => [...run].map(c => _SUB_DOWN[c] || '').join(''));
    if (!keep('\u0305')) s = s.replace(/(?:[^\u0305]\u0305)+/g, run => `(${run.replace(/\u0305/g, '').replace(/\u00a0/g, ' ')})'`);
    return s.replace(/[π≈≤≥≠√∞θφμλωαβγσΣ∠Δ△−→⇒∪∩∝□′″∫∈∉⊂∅∀∃∧∨⇔⊥ρτεδ∂]/g, c => (!keep(c) && c in _WINANSI_MAP ? _WINANSI_MAP[c] : c))
        .replace(/[\u0302\u0304\u0307\u0308\u0330]/g, c => (keep(c) ? c : _WINANSI_MAP[c]));
}

const _SUP_MAP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','n':'ⁿ','x':'ˣ','+':'⁺','-':'⁻'};
function _toSuperscript(s) {
    // Superscript glyphs only when every character has one. A mixed run such as
    // "-7/3" would print "⁻⁷/³", which reads as x⁻⁷ ÷ 3, so write "^(-7/3)",
    // which drawSup() still raises as one unit.
    const chars = [...s];
    return chars.every(c => _SUP_MAP[c]) ? chars.map(c => _SUP_MAP[c]).join('') : `^(${s})`;
}

// ─── True superscript rendering (font-subset-proof) ─────────────────────────
// latexToText emits Unicode superscript glyphs (x⁶, 5⁰). The fontsource "latin"
// TTF subset we embed (pdfFonts.js → latin-*.ttf) only covers ¹²³ (Latin-1
// Supplement, U+00B9/B2/B3) — the U+2070 block (⁰⁴⁵⁶⁷⁸⁹ⁿ) is absent, so those
// exponents silently vanish in the PDF (an answer key showed "125x" for 125x⁶,
// "5" for 5⁰). To render every exponent reliably we draw the superscript run as
// a smaller, raised glyph using ASCII digits (always present in the subset)
// rather than trusting the superscript codepoints to exist in the font.
// Superscript glyphs and the ASCII each stands for. Besides the U+2070 block this
// covers the modifier letters a formula uses (aᵐ, aⁿ, aᵏ): U+1D50 and friends are
// missing from the subset too, so they must be drawn as raised ASCII as well.
const _SUP_DOWN = {
    '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9',
    '⁺':'+','⁻':'-',
    'ᵃ':'a','ᵇ':'b','ᶜ':'c','ᵈ':'d','ᵉ':'e','ᶠ':'f','ᵍ':'g','ʰ':'h','ⁱ':'i','ʲ':'j','ᵏ':'k','ˡ':'l',
    'ᵐ':'m','ⁿ':'n','ᵒ':'o','ᵖ':'p','ʳ':'r','ˢ':'s','ᵗ':'t','ᵘ':'u','ᵛ':'v','ʷ':'w','ˣ':'x','ʸ':'y','ᶻ':'z',
};
const _SUP_RE = new RegExp('[' + Object.keys(_SUP_DOWN).join('') + ']');
const _SUP_RUN_RE = new RegExp('[' + Object.keys(_SUP_DOWN).join('') + ']+', 'g');
// Subscript glyphs (the U+2080 block plus the lowercase letters a formula uses: y₂, xₘ, dᵢ).
// The embedded subset has none of them, so a formula's x₁ printed as "x".
const _SUB_DOWN = {
    '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9',
    '₊':'+','₋':'-','₌':'=','₍':'(','₎':')',
    'ₐ':'a','ₑ':'e','ₒ':'o','ₓ':'x','ₕ':'h','ₖ':'k','ₗ':'l','ₘ':'m','ₙ':'n','ₚ':'p','ₛ':'s','ₜ':'t',
    'ᵢ':'i','ᵣ':'r','ᵤ':'u','ᵥ':'v','ⱼ':'j',
};
const _SUBC_RE = new RegExp('[' + Object.keys(_SUB_DOWN).join('') + ']');
const _SUBC_RUN_RE = new RegExp('[' + Object.keys(_SUB_DOWN).join('') + ']+', 'g');
// _toSuperscript() can't map an exponent that has no Unicode superscript glyph
// (the "find the missing index" placeholder, e.g. $3^{?}$) and falls back to
// caret notation "^(?)". Treat that as a superscript run too so it renders as a
// raised "?" instead of a literal "^(?)".
const _CARET_RE = /\^\(/;
// The same "latin" subset is also missing every non-Latin-1 math symbol
// latexToText can emit — √ π θ ∠ ≈ ≤ ≥ ≠ ∞ → and the fill-in box □ — so they
// vanish too (an answer of 2√(3) printed as "2(3)", marking students wrong).
// drawSup() remaps those to the ASCII spellings in _WINANSI_MAP as it draws, so
// every symbol prints as something correct instead of disappearing. (The
// superscript glyphs are handled separately above — they stay raised, not ASCII.)
// √ is the one exception: rather than spell it out as "sqrt", it's drawn as a
// small vector tick (see _drawRadical below) — real vector strokes need no font
// glyph at all, so the actual radical symbol survives even though the font can't
// render it as text.
// Every character drawSup() draws itself (Symbol font, vector box or radical,
// or an ASCII spelling from _WINANSI_MAP). If a string holds any of them it must
// go through the run splitter, or the raw glyph reaches doc.text and prints blank.
const _escRe = c => c.replace(/[\]\\^\-[]/g, '\\$&');
const _SYMBOL_RE = new RegExp(
    '[' + [...new Set([...Object.keys(SYMBOL_FONT_CODE), ...Object.keys(_WINANSI_MAP), '□', '√'])].map(_escRe).join('') + ']|\\u0304'
);
const _SUB_RE = /_\(/;
const _needsRich = s => _SUP_RE.test(s || '') || _SUBC_RE.test(s || '') || _CARET_RE.test(s || '') || _SUB_RE.test(s || '') || _SYMBOL_RE.test(s || '') || _BAR_RE.test(s || '');
// Combining marks on the letter before them, which the font has no glyph for: a rule or a hat over it (x̄, p̂), one or two
// dots over it (ẋ, ẍ) and a tilde under it (a vector). drawSup() draws them.
const _BAR_RE = /[\u0302\u0304\u0305\u0307\u0308\u0330]/;
// The bracket that closes the one at `from`, so an exponent may hold brackets of its own: e^(-(x + 1)).
function _closing(s, from) {
    let depth = 0;
    for (let i = from; i < s.length; i++) { if (s[i] === '(') depth++; else if (s[i] === ')' && !--depth) return i; }
    return -1;
}

/** True when the string contains a superscript glyph or a "^(…)" caret run. */
export function hasSuperscript(s) { return _SUP_RE.test(s || '') || _CARET_RE.test(s || ''); }

// Split a string into consecutive { sup, text } or { radical: true } runs:
// Unicode superscript glyphs are de-superscripted back to ASCII, "^(inner)"
// caret fallbacks contribute their inner text as a superscript run, √ becomes
// its own standalone radical run (drawn as vector strokes, not text), and
// other out-of-subset symbols are remapped to their ASCII spelling so they
// survive the font subset.
function _superscriptRuns(s) {
    const runs = [];
    let buf = '', sup = false;
    const flush = () => { if (buf) { runs.push({ sup, text: buf }); buf = ''; } };
    const push = (isSup, text) => {
        if (isSup === sup) { buf += text; }
        else { flush(); sup = isSup; buf = text; }
    };
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === '^' && s[i + 1] === '(') {
            const close = _closing(s, i + 1);
            if (close !== -1) { push(true, s.slice(i + 2, close)); flush(); sup = false; i = close; continue; }
        }
        // "_(…)" is a lowered subscript (log bases: log_(5)).
        if (ch === '_' && s[i + 1] === '(') {
            const close = _closing(s, i + 1);
            if (close !== -1) {
                flush();
                const run = { sub: true, text: s.slice(i + 2, close) };
                i = close;
                // Limits, _(0)^(1), share one column: the integral sign's two ends.
                if (s[i + 1] === '^' && s[i + 2] === '(') { const end = _closing(s, i + 2); if (end !== -1) { run.over = s.slice(i + 3, end); i = end; } }
                runs.push(run);
                continue;
            }
        }
        // A run of subscript glyphs (x₁₂) is one lowered run, drawn at the subscript size.
        if (_SUBC_RE.test(ch)) {
            flush();
            let t = '';
            while (i < s.length && _SUBC_RE.test(s[i])) { t += _SUB_DOWN[s[i]]; i++; }
            i--;
            runs.push({ sub: true, text: t });
            continue;
        }
        if (ch === '√') { flush(); runs.push({ radical: true }); continue; }
        if (ch === '□') { flush(); runs.push({ box: true }); continue; }
        if (ch === '\u0305') {
            if (!sup && buf) { const prev = buf.slice(-1); buf = buf.slice(0, -1); flush(); runs.push({ sup: false, text: prev, rule: true }); }
            else if (runs.length) runs[runs.length - 1].rule = true;
            continue;
        }
        if (_BAR_RE.test(ch)) {
            // Overline on the letter before it (x̄): that letter becomes its own barred run.
            if (!sup && buf) { const prev = buf.slice(-1); buf = buf.slice(0, -1); flush(); runs.push({ bar: prev, mark: ch }); }
            continue;
        }
        // The standard font has no minus sign, so its en dash, the same stroke, stands for one.
        if (ch === '−' && _asciiFallback && !_fontHas(0x2212)) { push(false, '–'); continue; }
        // These are in the fonts we embed; the standard font takes the primes from Symbol.
        if ('−′″'.includes(ch) && (!_asciiFallback || _fontHas(ch.codePointAt(0)))) { push(false, _asciiFallback ? ch : _WINANSI_MAP[ch]); continue; }
        if (ch in SYMBOL_FONT_CODE) { flush(); runs.push({ sym: SYMBOL_FONT_CODE[ch] }); continue; }
        const isSup = _SUP_RE.test(ch);
        if (isSup) { push(true, ch === '⁻' && _asciiFallback ? (_fontHas(0x2212) ? '−' : '–') : _SUP_DOWN[ch] || ch); }
        else       { push(false, ch in _WINANSI_MAP ? _WINANSI_MAP[ch] : ch); }
    }
    flush();
    // A comma or semicolon straight after an exponent stands clear of it.
    runs.forEach((run, i) => { if (run.sup && /^[,;]/.test(runs[i + 1]?.text ?? '') && !runs[i + 1].sub) run.gap = true; });
    return runs;
}

// ─── Vector radical (√) mark ─────────────────────────────────────────────────
// Drawn as 2 strokes (short dip, then a rise) forming the left "tick" of a
// radical sign — legible on its own ahead of the "(…)" that already wraps the
// radicand, without needing a font glyph or a full vinculum overline.
function _radicalWidth(fontSizePt) {
    return fontSizePt * 0.352778 * 0.56; // pt → mm: the stroke below plus a small gap
}

function _currentDrawColor(doc) {
    try {
        const c = doc.getTextColor();
        if (typeof c === 'string') {
            const hex = c.replace('#', '');
            if (hex.length === 6) {
                return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
            }
        }
    } catch (_e) { /* fall through to default */ }
    return [15, 23, 42]; // matches the app's default clue/answer text colour
}

function _drawRadical(doc, x, y, fontSizePt) {
    const h = fontSizePt * 0.352778; // pt → mm, matches the "latin" subset's cap height
    const [r, g, b] = _currentDrawColor(doc);
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(Math.max(0.11, h * 0.06));
    // A full-height radical: short tick, down to the baseline, up past cap height.
    doc.line(x,            y - h * 0.30, x + h * 0.08, y - h * 0.34);
    doc.line(x + h * 0.08, y - h * 0.34, x + h * 0.20, y + h * 0.04);
    doc.line(x + h * 0.20, y + h * 0.04, x + h * 0.40, y - h * 0.80);
    doc.line(x + h * 0.40, y - h * 0.80, x + h * 0.52, y - h * 0.80);
    return x + _radicalWidth(fontSizePt);
}

// Vector placeholder box for the missing-number symbol (□). The embedded font
// has no U+25A1 glyph, so the box is stroked: a square of cap height with a
// small gap either side, sized to read as a blank for a student to write in.
const _CAP = 0.72;   // cap height as a fraction of the font size
function _boxSide(fontSizePt) { return fontSizePt * 0.352778 * _CAP; }
function _boxWidth(fontSizePt) { const h = _boxSide(fontSizePt); return h + 2 * h * 0.2; }
function _drawBox(doc, x, y, fontSizePt) {
    const h = _boxSide(fontSizePt), gap = h * 0.2;
    const [r, g, b] = _currentDrawColor(doc);
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(Math.max(0.14, h * 0.1));
    doc.rect(x + gap, y - h, h, h, 'S');
    return x + h + 2 * gap;
}

// Run the callback with jsPDF's built-in Symbol font, then restore the caller's font.
// Advance widths (1/1000 em) from Adobe's Symbol AFM: jsPDF has no metrics for its
// built-in Symbol font and returns one generic width, which left a gap before
// "≈" and none after it. A small pad each side keeps a viewer's substitute font
// clear of the neighbouring text.
// γ is 411 in the font, but viewers draw it with a wider letter, which ran into what follows.
const _SYMBOL_AFM = {
    '\xA2': 247, '\xB2': 411, 'p': 549, '\xBB': 549, '\xA3': 549, '\xB3': 549, '\xB9': 549, '\xA5': 713,
    '\xAE': 987, '\xDE': 987, '\xC8': 768, '\xC7': 768, '\xB5': 713, '\xD0': 768,
    'q': 521, 'a': 631, 'b': 549, 'g': 520, 's': 603, 'S': 592, 'D': 612,
    'm': 576, 'l': 549, 'w': 686, 'f': 521, 'r': 549, 't': 439, 'e': 439, 'd': 494, '\xB6': 494,
    '\xF2': 274, '\xCE': 713, '\xCF': 713, '\xCC': 713, '\xC6': 823, '"': 713, '$': 549, '\xDB': 1042, '^': 658,
};
/** The width of text set in the Symbol font, in the unit of `size`. */
export const symbolWidth = (text, size) => [...text].reduce((w, ch) => w + (_SYMBOL_AFM[ch] ?? 600) / 1000 * size, 0);
const _SYM_PAD_EM = 0.06;
const _k = doc => doc.internal?.scaleFactor ?? 72 / 25.4;   // pt per user unit (mm)
function _symPad(doc, fontSizePt) { return _SYM_PAD_EM * fontSizePt / _k(doc); }
// An integral sign is drawn as a curve, taller than the text as it is in a book: a viewer's substitute for
// the Symbol font's own sign runs into whatever follows it.
const _INT = '\xF2', _INT_EM = 0.5;
function _drawIntegral(doc, x, y, fontSizePt) {
    const em = fontSizePt / _k(doc), dc = _currentDrawColor(doc);
    if (dc) doc.setDrawColor(...dc);
    doc.setLineWidth(0.055 * em);
    doc.lines([[0.04 * em, 0.1 * em, 0.12 * em, 0.06 * em, 0.14 * em, -0.08 * em], [0.05 * em, -0.3 * em, 0.05 * em, -0.62 * em, 0.1 * em, -0.92 * em], [0.02 * em, -0.14 * em, 0.1 * em, -0.18 * em, 0.14 * em, -0.08 * em]], x + 0.04 * em, y + 0.22 * em, [1, 1], 'S');
}
function _symWidth(doc, code, fontSizePt) {
    if (code === _INT) return _INT_EM * fontSizePt / _k(doc);
    return (_SYMBOL_AFM[code] ?? 600) / 1000 * fontSizePt / _k(doc) + 2 * _symPad(doc, fontSizePt);
}

function _withSymbolFont(doc, fn) {
    const prev = doc.getFont();
    doc.setFont('symbol', 'normal');
    try { return fn(); } finally { doc.setFont(prev.fontName, prev.fontStyle); }
}

// Lowered subscript: 70% size, dropped below the baseline (log bases).
const _SUB_DROP = 0.352778 * 0.2;

// Superscript glyphs render at 70% size; the raised runs sit ~32% of the cap
// height above the baseline (pt → mm via 0.352778).
const _SUP_SCALE = 0.7;
const _SUP_RISE  = 0.352778 * 0.32;
const _gapAfter = (run, pt) => (run.gap ? pt * 0.352778 * 0.1 : 0);

/**
 * Measure the rendered width (mm) of a string that drawSup() would draw — the
 * superscript runs are measured at the reduced size so callers laying out or
 * right-aligning text get the true advance. `fontSizePt` is the base size; the
 * doc's current font family/style must already be set.
 */
export function measureSup(doc, text, fontSizePt) {
    if (!_needsRich(text)) return doc.getTextWidth(text);
    let w = 0;
    for (const run of _superscriptRuns(text)) {
        if (run.radical) {
            w += _radicalWidth(fontSizePt);
        } else if (run.box) {
            w += _boxWidth(fontSizePt);
        } else if (run.sym) {
            w += _symWidth(doc, run.sym, fontSizePt);
        } else if (run.sub || run.sup) {
            // A raised or lowered part may hold symbols of its own (π/2), so it is measured the same way.
            doc.setFontSize(fontSizePt * _SUP_SCALE);
            w += Math.max(measureSup(doc, run.text, fontSizePt * _SUP_SCALE), run.over ? measureSup(doc, run.over, fontSizePt * _SUP_SCALE) : 0) + _gapAfter(run, fontSizePt);
            doc.setFontSize(fontSizePt);
        } else if (run.bar) {
            w += doc.getTextWidth(run.bar);
        } else {
            w += doc.getTextWidth(run.text);
        }
    }
    return w;
}

/**
 * Draw `text` at baseline (x, y), rendering superscript runs as smaller, raised
 * glyphs so exponents survive even when the embedded font subset lacks the
 * superscript codepoints. The caller must set font family, style, colour and
 * base size first; the size is restored to `fontSizePt` on return.
 * @returns {number} the X position after the last glyph.
 */
export function drawSup(doc, text, x, y, fontSizePt) {
    if (!_needsRich(text)) { doc.text(text, x, y); return x + doc.getTextWidth(text); }
    const rise = fontSizePt * _SUP_RISE;
    let cx = x;
    for (const run of _superscriptRuns(text)) {
        const from = cx;
        if (run.radical) {
            cx = _drawRadical(doc, cx, y, fontSizePt);
        } else if (run.box) {
            cx = _drawBox(doc, cx, y, fontSizePt);
        } else if (run.sym) {
            if (run.sym === _INT) _drawIntegral(doc, cx, y, fontSizePt);
            else _withSymbolFont(doc, () => doc.text(run.sym, cx + _symPad(doc, fontSizePt), y));
            doc.setFontSize(fontSizePt);
            cx += _symWidth(doc, run.sym, fontSizePt);
        } else if (run.sub) {
            const small = fontSizePt * _SUP_SCALE, spread = run.over ? 1.6 : 1;   // limits stand clear of each other
            doc.setFontSize(small);
            const low = drawSup(doc, run.text, cx, y + fontSizePt * _SUB_DROP * spread, small);
            const top = run.over ? drawSup(doc, run.over, cx, y - rise * 1.15 * 1.35, small) : 0;
            cx = Math.max(low, top);
            doc.setFontSize(fontSizePt);
        } else if (run.sup) {
            doc.setFontSize(fontSizePt * _SUP_SCALE);
            cx = drawSup(doc, run.text, cx, y - rise, fontSizePt * _SUP_SCALE) + _gapAfter(run, fontSizePt);
            doc.setFontSize(fontSizePt);
        } else if (run.bar) {
            const bw = doc.getTextWidth(run.bar);
            doc.text(run.bar, cx, y);
            const em = fontSizePt * 0.352778, tall = /[A-Zbdfhklt0-9]/.test(run.bar), mid = cx + bw / 2;
            const yBar = y - em * _CAP - 0.6;
            const dc = _currentDrawColor(doc);
            if (dc) doc.setDrawColor(...dc);
            doc.setLineWidth(0.12);
            if (run.mark === '\u0330') {
                // the tilde under a vector: a hump, then a dip
                const u = em * 0.11, yt = y + em * (/[gjpqy]/.test(run.bar) ? 0.3 : 0.17);
                doc.line(mid - 2 * u, yt + u * 0.5, mid - u, yt - u * 0.5); doc.line(mid - u, yt - u * 0.5, mid + u, yt + u * 0.5); doc.line(mid + u, yt + u * 0.5, mid + 2 * u, yt - u * 0.5);
            } else if (run.mark === '\u0302') {
                // the hat over a sample proportion
                const top = y - em * (tall ? 0.95 : 0.76), u = em * 0.13;
                doc.line(mid - u, top + u, mid, top); doc.line(mid, top, mid + u, top + u);
            } else if (run.mark === '\u0304') {
                doc.line(cx + 0.2, yBar, cx + bw - 0.2, yBar);
            } else {
                if (dc && doc.setFillColor) doc.setFillColor(...dc);
                const yd = y - em * (tall ? 0.84 : 0.66), gap = run.mark === '\u0308' ? em * 0.1 : 0;
                for (const d of gap ? [-gap, gap] : [0]) doc.circle(mid + d, yd, em * 0.045, 'F');
            }
            cx += bw;
        } else {
            doc.text(run.text, cx, y);
            cx += doc.getTextWidth(run.text);
        }
        if (run.rule) {
            const yRule = y - fontSizePt * 0.352778 * _CAP - 0.6, dc = _currentDrawColor(doc);
            if (dc) doc.setDrawColor(...dc);
            doc.setLineWidth(0.12);
            doc.line(from, yRule, cx, yRule);
        }
    }
    return cx;
}

// A single term (a number, a letter, optionally with an exponent, or a surd of
// one of those) needs no brackets around it when it is a fraction part or radicand.
// A leading minus is not a term of its own, so "-√2" is still a single atom.
function _isAtom(t) {
    const u = String(t).trim().replace(/^-/, '').replace(/\^\{[^{}]*\}|\^\w/g, '');
    return /^(?:\d+(?:\.\d+)?|d?[A-Za-zθπαβγδσμ]|\d+π|□|√(?:\d+|[A-Za-z]|\([^()]*\)))$/.test(u);
}
// Flattened fraction (key, worked lines, inline): compound parts get brackets,
// so (3 + √3)/3 and (x - 2)/(x + 5) keep their grouping; 3 and x stay bare.
function _fracFlat(num, den, signBefore = false) {
    const part = t => (_isAtom(t) ? t : `(${t})`);
    const top = signBefore && /^\s*-/.test(num) ? `(${num})` : part(num);
    return `${top}/${/^\d+π$/.test(String(den).trim()) ? `(${String(den).trim()})` : part(den)}`;   // C/(2π), not C/2π
}
// \frac{a}{b} → a/b, with the offset of the match so a minus sign just before it can be seen.
const _FRAC_RE = /\\frac\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g;
// A flattened fraction straight before a letter, a bracket or π multiplies it, so it keeps
// brackets: -\frac{1}{2}x is "-(1/2)x", since "-1/2x" reads as -1 over 2x.
const _FRAC_TIMES_NEXT = /^(?:\s*\\(?:ln|log|sin|cos|tan|sum)(?![A-Za-z])|[A-Za-z(√πθαβ]|\\(?:pi|theta|alpha|beta|sqrt|left)(?![A-Za-z]))/;
function _flatFrac(m, n, d, off, str) {
    const flat = _fracFlat(n, d, /[-−]\s*$/.test(str.slice(0, off)));
    if (!_FRAC_TIMES_NEXT.test(str.slice(off + m.length))) return flat;
    return /^\(.*\)$/.test(flat) && !/\)\//.test(flat) ? flat : `(${flat})`;
}
function _flatFracCb(m, n, d, off, str) {
    return _flatFrac(m, n, d, off, str);
}
// Radicand: bracket only a multi-term radicand (√8, 2√2, but √(x + 1)).
function _rad(x) { return _isAtom(x) ? x : `(${x})`; }
// A fraction used as an exponent ("49^{\frac{1}{2}}") is not a stacked fraction:
// it becomes a raised "1/2" via the caret run that drawSup draws smaller and higher.
function _expFrac(s) {
    return _expMixed(String(s || '')).replace(/\^\s*\{\s*\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}\s*\}/g,
        (_, n, d) => `^(${n}/${d})`);
}

// An exponent that holds a fraction and something else, e^{-\frac{t}{3}}: one raised part, −t/3.
function _expMixed(s) {
    let out = s;
    for (let i = out.indexOf('^{'); i >= 0; i = out.indexOf('^{', i + 2)) {
        let depth = 0, j = i + 1;
        for (; j < out.length; j++) { if (out[j] === '{') depth++; else if (out[j] === '}' && !--depth) break; }
        const inner = out.slice(i + 2, j);
        if (/\\[dt]?frac/.test(inner) && !/^\s*\\[dt]?frac\s*\{[^{}]+\}\s*\{[^{}]+\}\s*$/.test(inner)) out = `${out.slice(0, i)}^(${trueMinusIf(_parseLatex(inner).trim())})${out.slice(j + 1)}`;
    }
    return out;
}
const trueMinusIf = (t) => _mathMinus(t);

// The limits of an integral, a sum or a limit as one lowered and one raised part.
const _limits = (lo, hi) => [[lo, '_'], [hi, '^']].filter(([t]) => t).map(([t, k]) => `${k}(${t.replace(/^[{(]|[})]$/g, '').replace(/\s*=\s*/g, '=')})`).join('');
// A function named in letters (cosec, cot) stands apart from what it follows, as \sin does.
const _fn = (t) => `\uE002${t}`;

function _parseLatex(s) {
    return _expFrac(s)
        // A set's own braces, \{H, T\}, are held aside while the grouping braces are used and dropped.
        .replace(/\\([{}])/g, (_, b) => (b === '{' ? '\uE000' : '\uE001'))
        // Normalise display-fraction to inline-fraction before other rules
        .replace(/\\[dt]frac/g, '\\frac')
        // Escaped special chars (must come first)
        .replace(/\\\$/g,     '$')   // \$ → literal dollar sign
        .replace(/\\%/g,      '%')   // \% → literal percent sign
        // Operators with limits: the limits are lowered and raised whole, whatever they hold.
        .replace(/_\s*\{\s*(-?)\\frac\{([^{}]+)\}\{([^{}]+)\}\s*\}/g, '_{$1$2/$3}')
        .replace(/\\(int|sum|lim)(?![A-Za-z])\s*(?:_(\{(?:[^{}]|\{[^{}]*\})*\}|\w))?\s*(?:\^(\{(?:[^{}]|\{[^{}]*\})*\}|\w|\([^()]*\)))?\s*/g, (_, op, lo, hi) => `${{ int: '∫', sum: 'Σ', lim: 'lim' }[op]}${_limits(lo, hi)}${op === 'int' && !lo ? '' : ' '}`)
        .replace(/(\]|\\right\]|\\right\|)\s*_(\{[^{}]*\}|\w)\s*\^(\{[^{}]*\}|\w|\([^()]*\))/g, (_, b, lo, hi) => `${b}${_limits(lo, hi)}`)
        .replace(/\\(?:operatorname|mathrm|mathbb)\{([^{}]*)\}/g, (m, t) => (m.startsWith('\\o') ? _fn(t) : t))
        .replace(/\\(sec|cot|csc)(?![A-Za-z])/g, (_, t) => _fn(t))
        .replace(/\\sim(?![A-Za-z])/g, '~').replace(/\\bar\{([^{}])\}/g, '$1\u0304')
        .replace(/\\utilde\{([^{}])\}/g, '$1\u0330').replace(/\\hat\{([^{}])\}/g, '$1\u0302')
        .replace(/\\dot\{([^{}])\}/g, '$1\u0307').replace(/\\ddot\{([^{}])\}/g, '$1\u0308')
        .replace(/\\notin(?![A-Za-z])/g, '∉').replace(/\\in(?![A-Za-z])/g, '∈').replace(/\\subset(?![A-Za-z])/g, '⊂').replace(/\\(?:emptyset|varnothing)(?![A-Za-z])/g, '∅')
        .replace(/\\neg(?![A-Za-z])\s*/g, '¬').replace(/\\land(?![A-Za-z])/g, '∧').replace(/\\lor(?![A-Za-z])/g, '∨')
        .replace(/\\forall(?![A-Za-z])\s*/g, '∀').replace(/\\exists(?![A-Za-z])\s*/g, '∃').replace(/\\(?:iff|Leftrightarrow)(?![A-Za-z])/g, '⇔').replace(/\\perp(?![A-Za-z])/g, '⊥')
        .replace(/\\(?:mid|vert)(?![A-Za-z])/g, '|').replace(/\\lambda(?![A-Za-z])/g, 'λ').replace(/\\omega(?![A-Za-z])/g, 'ω').replace(/\\rho(?![A-Za-z])/g, 'ρ').replace(/\\phi(?![A-Za-z])/g, 'φ')
        // Common symbols
        // Keep a space either side of ×: "3\\times 3^x" prints "3 × 3ˣ", not "3× 3ˣ".
        .replace(/(\S)\s*\\times\s*(?=\S)/g, '$1 × ')
        // A \times at either end of a maths run (between two stacked fractions, "$\\times$"
        // alone in a sentence, "then $\\times m^3 = …$") keeps its sign: the rule above
        // needs a character on both sides, and the catch-all \command strip would drop it.
        .replace(/\\times(?![A-Za-z])/g, '×')
        // Trig functions read apart from a coefficient and a Greek argument, as KaTeX sets
        // them: "38 sin(33°)", "72 tan 50°", "sin θ" (not "38sin", "sinθ").
        .replace(/([\w)}])\s*\\(sin|cos|tan|ln|log)(?![A-Za-z])/g, '$1 \\$2')
        // and take a whole fraction as their argument: sin(π/6).
        .replace(/((?:\\(?:sin|cos|tan|ln)|\uE002\w+)(?:\^\{?-?\d\}?)?)\s*\\frac\s*(\{[^{}]*\})\s*(\{[^{}]*\})/g, '$1(\\frac$2$3)')
        .replace(/\\(sin|cos|tan)\s*(?=\\(?:theta|alpha|beta|gamma|delta|varphi)(?![A-Za-z]))/g, '\\$1 ')
        .replace(/\\div/g,    '÷')
        .replace(/\\pm/g,     '±')
        .replace(/\\approx/g, '≈')
        .replace(/\\neq?(?![A-Za-z])/g,  '≠')
        .replace(/\\leq?(?![A-Za-z])/g,  '≤')
        .replace(/\\geq?(?![A-Za-z])/g,  '≥')
        // Arrows, set symbols, relations and dots used in worked solutions
        .replace(/\\(?:Long)?[Rr]ightarrow(?![A-Za-z])|\\implies(?![A-Za-z])/g, (m) => (/R|implies/.test(m) ? '⇒' : '→'))
        .replace(/\\to(?![A-Za-z])/g,       '→')
        .replace(/\\cup(?![A-Za-z])/g,      '∪')
        .replace(/\\cap(?![A-Za-z])/g,      '∩')
        .replace(/\\propto(?![A-Za-z])/g,   '∝')
        .replace(/\\(?:l|c)?dots(?![A-Za-z])/g, '…')
        .replace(/\\cdot(?![A-Za-z])/g,     '·')
        .replace(/\\sigma(?![A-Za-z])/g,    'σ')
        .replace(/σ_([A-Za-z0-9])/g, 'σ_($1)')
        .replace(/\\Sigma(?![A-Za-z])|\\sum(?![A-Za-z])/g, 'Σ')
        .replace(/\\mu(?![A-Za-z])/g,       'µ')
        .replace(/\\ell(?![A-Za-z])/g,      'l')
        .replace(/\\deg(?![A-Za-z])/g,      'deg')
        // LaTeX spacing commands: \; \, \: \! \quad \qquad — spaces, never literal text
        .replace(/\\(?:q?quad)(?![A-Za-z])/g, ' ')
        .replace(/\s*\\,\s*(?=d(?:[a-z]|\\theta)(?![a-z]))/g, ' ')   // \int x^2 \, dx: one space
        .replace(/\\[;:, ]/g,      ' ')
        .replace(/\\!/g,           '')
        .replace(/\\pi/g,     'π')
        .replace(/\\infty/g,  '∞')
        .replace(/\\degree/g, '°')
        // 90^\circ, 90^{\circ} and a bare \circ are degree signs
        .replace(/\^\s*(?:\{\\circ\}|\\circ(?![A-Za-z]))/g, '°')
        .replace(/\\circ/g, '°')
        .replace(/°/g,        '°')
        // Fill-in-the-box placeholder for missing-number questions (□).
        // Must come before the catch-all \command strip below, or the box
        // vanishes and the question reads "  - 48 = 92".
        // In 8\square 0 the box stands for a digit, so the space that ends the command goes.
        .replace(/(^|[\d$])\\square\s+(?=\d)/g, '$1□')
        .replace(/\\square/g, '□')
        // Greek letters and angle marks — needed by Trigonometry answer keys
        // ("\theta = 22.6°") and obtuse-angle clues ("\angle A = 60°").
        .replace(/\\theta/g, 'θ')
        .replace(/\\varphi/g, 'φ')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g,  'β')
        .replace(/\\gamma/g, 'γ').replace(/\\delta/g, 'δ')
        .replace(/\\angle\s*/g, '∠')
        .replace(/\\triangle\s*/g, '△')
        .replace(/\\Delta/g, 'Δ')
        // \overline{x} → x̄ (combining macron). Used in stats formula hints.
        // Two or more characters, \overline{A \cup B}, take a mark each, which drawSup() joins into one rule.
        .replace(/\\overline\{([^}]+)\}/g, (_, x) => (x.trim().length === 1 ? x.trim() + '\u0304' : [...x.replace(/\\cup/g, '∪').replace(/\\cap/g, '∩')].map(c => (c === ' ' ? '\u00a0' : c) + '\u0305').join('')))
        // \text{...} → ... (plain text inside math mode). Used in stats: "\text{sum}".
        .replace(/\\text\{([^}]+)\}/g, '$1')
        // Indexed root: \sqrt[n]{x} → ⁿ√(x). Cube roots (\sqrt[3]{216}) MUST be
        // handled before the plain \sqrt{x} rule below — otherwise the [n] index
        // is left behind and the catch-all \command strip turns "\sqrt[3]{216}"
        // into "[3]216".
        .replace(/\\sqrt\s*\[([^\]]+)\]\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, idx, x) => _toSuperscript(idx) + '√' + _rad(x))
        // Square root: \sqrt{8} → √8, \sqrt{x + 1} → √(x + 1)
        // The radicand may hold one level of braces (\sqrt{(\tfrac{D}{2})^2 + F}), as \frac does below.
        .replace(/\\sqrt\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, x) => '√' + _rad(x))
        .replace(/\\sqrt\s+(\S+)/g,    '√$1')
        // Mixed numbers: "2\frac{2}{63}" must keep a gap between the whole number
        // and the numerator, or the \frac rule below collapses it to "22/63" and
        // the answer key prints a completely different value. Insert the space
        // *before* the \frac rule so both clues ("Evaluate 3 8/9 - 1 6/7") and
        // answers ("2 2/63") read correctly.
        .replace(/(\d)\s*\\frac(\s*\{)/g, '$1 \\frac$2')
        // A log base takes a whole fraction as its argument: \log_3\frac{x}{x - 16}
        // is log3(x/(x - 16)), not log3x/(x - 16).
        .replace(/(\\log_(?:\{[^{}]+\}|\w))\s*\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, lg, n, d) => `${lg}\\left(\\frac{${n}}{${d}}\\right)`)
        // Innermost fractions first, so a fraction inside another one
        // (\dfrac{\log\left(\frac{78}{5}\right)}{\log 10}) is flattened too. The outer
        // rule below takes one level of braces and would leave the inner one raw.
        .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, _flatFrac)
        // Fractions: \frac{a}{b} → a/b. The numerator/denominator may themselves
        // contain a braced group (an exponent, e.g. \frac{d^{8}}{d^{5}}), so the
        // capture must allow one level of nesting — a plain [^}]+ stops at the
        // first inner "}" and the whole \frac then fails to match, silently
        // dropping the bar and printing "d⁸d⁵" with no division sign.
        .replace(_FRAC_RE, _flatFracCb).replace(_FRAC_RE, _flatFracCb)
        // Superscripts: convert to Unicode superscript characters
        .replace(/\^\{([^}]+)\}/g,  (_, inner) => _toSuperscript(inner))
        // Without braces the index is one character, as in KaTeX: k^2n is k²n.
        .replace(/\^(\w)/g,         (_, exp)   => _toSuperscript(exp))
        // Subscripts: the embedded font subset has no subscript glyphs (U+2080 block), so
        // a short subscript is written inline (Q_1 / Q_{1} → Q1, x_{n} → xn) and a longer
        // one in brackets (a_{max} → a(max)).
        // Log bases are lowered: \log_5(125) → log_(5)(125), drawn as a small
        // subscript under the baseline (the PDF's ASCII fallback writes log5).
        .replace(/\\log_\{([^{}]+)\}/g, (_, b) => `log_(${b})`)
        .replace(/\\log_(\w)/g, (_, b) => `log_(${b})`)
        // Other short subscripts are lowered the same way (T_n, Q_1, x_{12}), so T_n reads
        // as T with a small n, not "Tn"; measuring and the plain-text path write them inline.
        // One with a + or - in it is lowered whole: n-1 in a_{n - 1}.
        .replace(/\_\{([^}]+)\}/g,  (_, t) => (/^(?:[A-Za-z0-9]{1,2}|[A-Za-z0-9]+ ?[-+] ?[A-Za-z0-9]+)$/.test(t) ? `_(${t.replace(/ /g, '')})` : `(${t})`))
        .replace(/((?:[A-Za-z0-9)σµ]|\u0307|\u0308|\u0330))_([A-Za-z0-9])(?!\()/g, '$1_($2)')
        // Trig functions: keep as-is but remove backslash
        .replace(/([A-Za-z)])''(?![A-Za-z'])/g, '$1″').replace(/([A-Za-z)])'(?![A-Za-z'])/g, '$1′')   // f′(x), P″(x)
        .replace(/\\sin/g, 'sin')
        .replace(/\\cos/g, 'cos')
        .replace(/\\tan/g, 'tan')
        .replace(/\\log/g, 'log')
        .replace(/\\ln/g,  'ln')
        .replace(/\uE002(\w+)\s*(?=[θαβγφ])/g, '\uE002$1 ').replace(/([\w)πθαβ²³ˣ])\s*\uE002/g, '$1 ').replace(/\uE002/g, '')
        // Strip remaining \commands
        .replace(/\\[a-zA-Z]+/g, '')
        // Remove LaTeX braces
        .replace(/[{}]/g, '')
        .replace(/\uE000/g, '{').replace(/\uE001/g, '}')
        // Clean up double backslashes
        .replace(/\\\\/g, ' ');
}

// =============================================================
// Inline fraction rendering — stacked numerator/bar/denominator
// =============================================================

/**
 * Returns true if the text contains a LaTeX \frac{}{} or \dfrac{}{} command.
 */
export function hasFraction(str) {
    return /\\d?frac\{/.test(str || '');
}

/**
 * Parse a mixed LaTeX clue string into renderable segments.
 * Returns array of:
 *   { type: 'plain', value }   — literal text outside $...$
 *   { type: 'math',  value }   — converted math token (no fraction)
 *   { type: 'frac',  num, den} — a stacked fraction
 */
const DOLLAR_PLACEHOLDER = '\x00DOLLAR\x00';

function _protectEscapedDollars(s) { return (s || '').replace(/\\\$/g, DOLLAR_PLACEHOLDER); }
function _restoreDollars(s)        { return (s || '').replace(/\x00DOLLAR\x00/g, '$'); }

function _parseClueSegments(text) {
    const result = [];
    // Protect \$ before splitting on $ delimiters
    const safeText = _protectEscapedDollars(text);
    const mathRe = /\$([^$]+)\$/g;
    let lastIdx = 0, m;

    while ((m = mathRe.exec(safeText)) !== null) {
        if (m.index > lastIdx) {
            result.push({ type: 'plain', value: _restoreDollars(safeText.slice(lastIdx, m.index)) });
        }
        // Inside $...$, split on \frac{n}{d} / \dfrac{n}{d}. The capture allows
        // one level of nested braces so a numerator/denominator carrying an
        // exponent (\dfrac{d^{8}}{d^{5}}) is matched whole instead of slipping
        // through as plain text. num/den are run through _parseLatex so their
        // exponents become superscripts before the stacked drawer renders them.
        const mathStr = _expFrac(_restoreDollars(m[1]));
        const fracRe = /\\d?frac\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g;
        let ml = 0, fm;
        while ((fm = fracRe.exec(mathStr)) !== null) {
            if (fm.index > ml) {
                const v = _parseLatex(mathStr.slice(ml, fm.index));
                if (v.trim()) result.push({ type: 'math', value: v });
            }
            result.push({ type: 'frac', num: _parseLatex(fm[1]), den: _parseLatex(fm[2]) });
            ml = fm.index + fm[0].length;
        }
        if (ml < mathStr.length) {
            const v = _parseLatex(mathStr.slice(ml));
            if (v.trim()) result.push({ type: 'math', value: v });
        }
        lastIdx = m.index + m[0].length;
    }
    if (lastIdx < safeText.length) {
        result.push({ type: 'plain', value: _restoreDollars(safeText.slice(lastIdx)) });
    }
    return result;
}

/**
 * Draw a run of plain text at baseline y, honouring **bold** / *italic*
 * markers. Italics fall back to a teal accent colour for the custom fonts
 * (which ship normal+bold only), matching _drawClueInline in pdfExport.js.
 * Returns the X position after the last glyph. Single-line only (no wrapping)
 * — fraction clues are only drawn this way when they fit on one line.
 */
function _drawEmphasisTokens(doc, value, x, y, fontSizePt, pdfFont, color) {
    if (!value) return x;
    let curX = x;
    const re = /(\*\*([^*]+)\*\*(?!\*)|(?<![*\w)\]])\*([^*\s][^*]*?)\*(?![*\w(]))/g;
    let lastIdx = 0, m;
    const draw = (t, bold, italic) => {
        if (!t) return;
        const useNativeItalic = italic && pdfFont === 'helvetica';
        doc.setFont(pdfFont, bold ? 'bold' : (useNativeItalic ? 'italic' : 'normal'));
        doc.setFontSize(fontSizePt);
        doc.setTextColor(...((italic && !useNativeItalic) ? TEAL_INK : color));
        curX = drawSup(doc, t, curX, y, fontSizePt);
    };
    while ((m = re.exec(value)) !== null) {
        if (m.index > lastIdx) draw(value.slice(lastIdx, m.index), false, false);
        if (m[0].startsWith('**')) draw(m[2], true, false);
        else                        draw(m[3], false, true);
        lastIdx = m.index + m[0].length;
    }
    if (lastIdx < value.length) draw(value.slice(lastIdx), false, false);
    return curX;
}

// Stacked-fraction clearances at 9 pt (scaled with the clue font size).
const FRAC_GAP_MM  = 1.5;   // bar to numerator baseline, and bar to denominator ink
const FRAC_DESC_MM = 0.7;   // reserved under the denominator for descenders

/**
 * Vertical geometry of a stacked fraction, in mm relative to the clue baseline
 * y. Shared by drawFractionClue and the PDF layout (pdfExport.js) so measured
 * and drawn heights agree.
 *   barUp   bar height above y
 *   gap     clear space between the bar and each part
 *   denBase denominator baseline, measured below the bar
 *   above   ink above y (numerator, incl. superscripts)
 *   below   ink below y (denominator, incl. superscripts and descenders)
 */
export function fracGeometry(fontSizePt = 9) {
    const k      = fontSizePt / 9;
    const pt2mm  = p => p * 0.352778;
    const fs     = pt2mm(fontSizePt);
    const fracPt = fontSizePt * 0.86;           // fraction numerals — 86% of main for readability
    const fracH  = pt2mm(fracPt);
    const digit  = 0.72 * fracH;                // numeral height
    // A superscript on a part is raised by _SUP_RISE and is itself 70% size,
    // so its ink reaches above the part's own baseline by more than a digit.
    const supTop = fracPt * _SUP_RISE + 0.72 * _SUP_SCALE * fracH;
    const ink    = Math.max(digit, supTop);
    const barUp  = fs * 0.40;
    const gap    = FRAC_GAP_MM * k;
    return {
        barUp,
        gap,
        denBase: gap + ink,
        above:   barUp + gap + ink,
        below:   gap + ink - barUp + FRAC_DESC_MM * k,
    };
}

/**
 * Draw a clue inline, rendering \frac{n}{d} as a stacked fraction.
 * All plain/math text baselines are at y.
 * The fraction bar sits at y − 40% of the main font height, so fractions
 * straddle the text baseline the same way they do in KaTeX. Numerator and
 * denominator keep FRAC_GAP_MM clear of the bar (see fracGeometry).
 *
 * @returns {{ height, belowBaseline }}
 *   height        — total vertical span (mm), for itemH row calculation
 *   belowBaseline — mm below y used, for positioning the next element
 */
export function drawFractionClue(doc, text, x, y, {
    fontSizePt = 9,
    pdfFont    = 'helvetica',
    color      = [15, 23, 42],
} = {}) {
    const fracPt = fontSizePt * 0.86;          // fraction numerals — 86% of main for readability
    const geo    = fracGeometry(fontSizePt);
    const barY   = y - geo.barUp;              // bar above baseline

    let curX = x;
    const segs = _parseClueSegments(text);
    // Punctuation that belongs to the fraction before it ("$\frac{1}{5}$.", "?").
    const PUNCT_NEXT = /^\s*[.,;:?!)%]/;

    segs.forEach((seg, i) => {
        if (seg.type === 'plain') {
            // A fraction takes no space before the punctuation that follows it.
            let value = seg.value;
            if (i > 0 && segs[i - 1].type === 'frac' && PUNCT_NEXT.test(value)) value = value.replace(/^\s+/, '');
            // Plain text may carry **bold** / *italic* emphasis markers (incl.
            // the auto-bolded leading verb). Render each run in its own weight so
            // fraction-bearing clues bold their key words like every other clue.
            curX = _drawEmphasisTokens(doc, value, curX, y, fontSizePt, pdfFont, color);
        } else if (seg.type === 'math') {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(fontSizePt);
            doc.setTextColor(...color);
            if (seg.value) {
                curX = drawSup(doc, seg.value, curX, y, fontSizePt);
            }
        } else {   // frac
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(fracPt);
            doc.setTextColor(...color);

            const nW = measureSup(doc, seg.num, fracPt);
            const dW = measureSup(doc, seg.den, fracPt);
            const fw = Math.max(nW, dW) + 1.5;

            // Numerator — baseline just above bar
            drawSup(doc, seg.num, curX + (fw - nW) / 2, barY - geo.gap, fracPt);

            // Fraction bar
            doc.setDrawColor(...color);
            doc.setLineWidth(0.3);
            doc.line(curX, barY, curX + fw, barY);

            // Denominator — baseline below bar
            drawSup(doc, seg.den, curX + (fw - dW) / 2, barY + geo.denBase, fracPt);

            const next = segs[i + 1];
            const beforePunct = !!next && next.type === 'plain' && PUNCT_NEXT.test(next.value);
            curX += fw + (beforePunct ? 0 : 1.0);
        }
    });

    return { height: geo.above + geo.below, belowBaseline: geo.below };
}

// =============================================================
// Export ID — unique 8-char hex derived from seed
// =============================================================

export function makeExportId(seed) {
    // Simple hash of seed value → 8-char hex string
    let h = (seed | 0) ^ 0xDEADBEEF;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    h = h ^ (h >>> 16);
    return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

// =============================================================
// Emoji helpers
// =============================================================

function hasEmoji(str) {
    return /\p{Emoji_Presentation}|\p{Extended_Pictographic}/u.test(str);
}

function textToImgPDF(text, { fontSizePt, bold = false, italic = false, color = [0, 0, 0] }) {
    const SCALE = 3;
    const ptToPx = 96 / 72;
    const pxSize = fontSizePt * ptToPx * SCALE;
    const lineH = Math.ceil(pxSize * 1.4);

    const canvas = document.createElement('canvas');
    canvas.width = 3000;
    canvas.height = lineH;
    const ctx = canvas.getContext('2d');

    const weight = bold ? 'bold' : 'normal';
    const style  = italic ? 'italic' : 'normal';
    ctx.font = `${style} ${weight} ${pxSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = `rgb(${color.join(',')})`;
    ctx.textBaseline = 'bottom';
    ctx.fillText(text, 0, lineH);

    const w = Math.min(Math.ceil(ctx.measureText(text).width) + 4, 3000);

    const crop = document.createElement('canvas');
    crop.width = w;
    crop.height = lineH;
    crop.getContext('2d').drawImage(canvas, 0, 0);

    const mmPerPx = 25.4 / (96 * SCALE);
    return {
        url: crop.toDataURL('image/png'),
        widthMm: w * mmPerPx,
        heightMm: lineH * mmPerPx,
    };
}

/**
 * Draw text at (x, y) where y is the baseline.
 * - Converts $...$ LaTeX to Unicode before rendering.
 * - Falls back to canvas image if text contains emoji.
 */
export function drawText(doc, text, x, y, { fontSizePt, bold = false, italic = false, color = [0, 0, 0], pdfFont = 'helvetica', align = 'left' }) {
    if (!text) return;

    // Convert LaTeX math to unicode text for PDF rendering (symbols kept: drawSup draws them)
    let renderText = latexToText(text, { draw: true });
    // No canvas outside the browser (Node test harness): drop the emoji and draw plain text.
    const canRasterise = typeof document !== 'undefined';
    if (!canRasterise) renderText = renderText.replace(/\p{Emoji_Presentation}|\p{Extended_Pictographic}|\uFE0F/gu, '').trim();
    if (canRasterise && hasEmoji(renderText)) {
        const img = textToImgPDF(renderText, { fontSizePt, bold, italic, color });
        const imgX = align === 'right' ? x - img.widthMm : x;
        doc.addImage(img.url, 'PNG', imgX, y - img.heightMm, img.widthMm, img.heightMm);
    } else {
        // jsPDF only natively supports italic for helvetica; 
        // custom fonts are only loaded as normal/bold TTFs
        const style = (pdfFont === 'helvetica' && italic)
            ? (bold ? 'bolditalic' : 'italic')
            : (bold ? 'bold' : 'normal');

        doc.setFont(pdfFont, style);
        doc.setFontSize(fontSizePt);
        doc.setTextColor(...color);
        if (_needsRich(renderText)) {
            // Resolve alignment to a left edge, then draw runs with raised
            // superscripts and ASCII-remapped symbols (the font subset lacks
            // both the U+2070 glyphs and √ π θ ∠ ≈ …).
            const w = measureSup(doc, renderText, fontSizePt);
            const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
            drawSup(doc, renderText, left, y, fontSizePt);
        } else {
            doc.text(renderText, x, y, { align });
        }
    }
}

// =============================================================
// Page heads — print-first, monochrome
// =============================================================
// The sheet follows the sudoku-print-studio look: black ink, hierarchy from
// weight, size and capitals, solid black rules and an outlined difficulty
// pill — no tinted bars or emoji, so it prints crisp on a greyscale laser.
// The title takes the Band 6 display voice: bold capitals, slanted 12°.
//
// The first page of each set carries the HERO head (title, subtitle,
// Name / Class / Date). Every other page carries a one-line RUNNING head so
// the space goes to questions.

export const PRINT_INK   = [17, 17, 17];     // #111 — body ink, 18.9:1
export const PRINT_MUTED = [85, 85, 85];     // #555 — secondary text, 7.5:1
const WRITE_LINE  = [120, 120, 120];         // write-in rules: visible, not heavy
const MM_PER_PT   = 0.3528;
const DISPLAY_SHEAR = Math.tan((12 * Math.PI) / 180);
const DISPLAY_TRACK = 0.02;                  // letter-spacing, em

/** Difficulty bands as printed: label and how many of the three dots are filled. */
export const PRINT_BANDS = {
    easy:   { label: 'EASY',   dots: 1 },
    medium: { label: 'MEDIUM', dots: 2 },
    hard:   { label: 'HARD',   dots: 3 },
};
const INSTRUCTION = 'Solve each problem and write your answer.';
const WORKING_INSTRUCTION = 'Use this page for your working.';
const WORKED_INSTRUCTION = 'Worked answers: teacher copy';
/** What the band row says when its instruction does not fit (large text, a set number): a whole phrase, never a cut one. */
const SHORT_INSTRUCTION = 'Write your answers.';
const SHORT_WORKED = 'Teacher copy';
const CONTINUED = 'Continued';
const WORKED_STAMP = 'WORKED ANSWERS';
// Blue 700 (core/worked.js WORKED_INK), kept local so pdfHelpers needs no core import.
const WORKED_STAMP_INK = [29, 78, 216];

/** "WORKED ANSWERS" in the worked-answers ink, right-aligned at (right, y). Returns its width. */
function _workedStamp(doc, right, y, { pt, pdfFont }) {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(pt);
    doc.setTextColor(...WORKED_STAMP_INK);
    const charSpace = pt * MM_PER_PT * 0.08;
    const w = doc.getTextWidth(WORKED_STAMP) + (WORKED_STAMP.length - 1) * charSpace;
    doc.text(WORKED_STAMP, right - w, y, { charSpace });
    return w;
}

const _stripEmoji = (t) => String(t || '').replace(/\p{Extended_Pictographic}|️|‍/gu, '').replace(/\s{2,}/g, ' ').trim();

/** Prepare user text for a header line: LaTeX → text, no emoji, WinAnsi-safe for custom fonts. */
function _headText(t, pdfFont) {
    const s = _stripEmoji(latexToText(t || ''));
    return pdfFont === 'helvetica' ? s : _winAnsiSafe(s);
}

/** The logo's room at the top left of a first page (mm, at page scale 1); .head-logo matches it. */
const LOGO_BOX_MM = { w: 28, h: 12 };
export function logoSizeMM({ width, height }, ps = 1) {
    const k = Math.min(LOGO_BOX_MM.w / width, LOGO_BOX_MM.h / height) * Math.min(ps, 1);
    return { w: width * k, h: height * k };
}

/** Width (mm) of a display line at fontPt, letter-spacing included. */
export function measureDisplay(doc, text, fontPt, pdfFont) {
    const up = String(text).toUpperCase();
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(fontPt);
    return doc.getTextWidth(up) + Math.max(0, up.length - 1) * fontPt * MM_PER_PT * DISPLAY_TRACK;
}

/**
 * Draw one line in the DISPLAY voice: bold capitals, slanted 12°. The embedded
 * fonts have no italic face, so the slant is a shear of the text matrix (what
 * a PDF producer does for a synthetic italic). The shear acts in PDF space,
 * where y runs up from the foot of the page, so the pen is pulled back by the
 * offset that distance produces.
 */
export function drawDisplayLine(doc, text, x, y, { fontPt, color = PRINT_INK, pdfFont = 'helvetica', align = 'left' }) {
    const up = String(text).toUpperCase();
    if (!up) return 0;
    const w = measureDisplay(doc, up, fontPt, pdfFont);
    // The slant leans the cap tops right by shear × cap height: pull a
    // right-aligned line in by that much so it stays inside the margin.
    const lean = DISPLAY_SHEAR * fontPt * MM_PER_PT * 0.72;
    const left = align === 'right' ? x - w - lean : align === 'center' ? x - (w + lean) / 2 : x;
    doc.setTextColor(...color);
    const charSpace = fontPt * MM_PER_PT * DISPLAY_TRACK;
    const canShear = typeof doc.saveGraphicsState === 'function'
        && typeof doc.setCurrentTransformationMatrix === 'function'
        && typeof doc.Matrix === 'function';
    if (!canShear) { doc.text(up, left, y, { charSpace }); return w; }
    const pageH = doc.internal.pageSize.getHeight();
    doc.saveGraphicsState();
    try {
        doc.setCurrentTransformationMatrix(new doc.Matrix(1, 0, DISPLAY_SHEAR, 1, 0, 0));
        doc.text(up, left - DISPLAY_SHEAR * (pageH - y), y, { charSpace });
    } finally {
        doc.restoreGraphicsState();
    }
    return w;
}

/** Largest size in [minPt, startPt] at which a display line fits maxW (ellipsised if not even then). */
function _fitDisplay(doc, text, startPt, minPt, maxW, pdfFont) {
    let t = String(text).toUpperCase();
    let w = measureDisplay(doc, t, startPt, pdfFont);
    if (w <= maxW) return { pt: startPt, text: t };
    const pt = Math.max(minPt, startPt * (maxW / w) * 0.98);
    if (measureDisplay(doc, t, pt, pdfFont) <= maxW) return { pt, text: t };
    while (t.length > 1 && measureDisplay(doc, t + '…', pt, pdfFont) > maxW) t = t.slice(0, -1);
    return { pt, text: t.trimEnd() + '…' };
}

/** A footer title as at most two wrapped lines at `pt`, the second shortened with … if needed. */
function _footerLines(doc, text, pt, maxW, pdfFont) {
    const lines = _wrapDisplay(doc, text, pt, maxW, pdfFont);
    if (lines.length <= 2 && lines.every(l => measureDisplay(doc, l, pt, pdfFont) <= maxW)) return lines;
    let second = lines.slice(1).join(' ');
    if (lines.length === 1) return [_fitDisplay(doc, lines[0], pt, pt, maxW, pdfFont).text];
    while (second.length > 1 && measureDisplay(doc, second + '…', pt, pdfFont) > maxW) second = second.slice(0, -1);
    return [lines[0], second.trimEnd() + '…'];
}

/** Greedy word wrap for a display line. */
function _wrapDisplay(doc, text, pt, maxW, pdfFont) {
    const words = String(text).toUpperCase().split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
        const t = cur ? `${cur} ${w}` : w;
        if (!cur || measureDisplay(doc, t, pt, pdfFont) <= maxW) cur = t;
        else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
}

/**
 * Difficulty pill: capitals in an outlined capsule, then three dots with
 * 1 / 2 / 3 filled — the band reads in greyscale without relying on hue.
 * `solid` inverts it (black capsule, white capitals) for the answer key.
 * `y` is the text baseline. Returns the x just past the drawn mark.
 */
export function drawBandPill(doc, x, y, { label, dots = 0, solid = false, icon = null, pScale = 1, pdfFont = 'helvetica' }) {
    const pt = 7 * pScale;
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(pt);
    const charSpace = pt * MM_PER_PT * 0.08;
    const tw = doc.getTextWidth(label) + (label.length - 1) * charSpace;
    const padX = 2.2 * pScale, h = 4.4 * pScale;
    const capH = pt * MM_PER_PT * 0.72;
    const top = y - capH / 2 - h / 2;
    // Optional difficulty icon (seedling / bolt / fire) in front of the label.
    const iconH = capH * 1.35, iconGap = 1 * pScale;
    const iconW = icon && DIFF_ICON_PATHS[icon] ? DIFF_ICON_PATHS[icon].w * iconH : 0;
    const labelX = x + padX + (iconW ? iconW + iconGap : 0);
    const w = tw + padX * 2 + (iconW ? iconW + iconGap : 0);
    doc.setLineDashPattern([], 0);
    doc.setDrawColor(...PRINT_INK);
    doc.setLineWidth(0.4);
    if (solid) {
        doc.setFillColor(...PRINT_INK);
        doc.roundedRect(x, top, w, h, h / 2, h / 2, 'FD');
        doc.setTextColor(255, 255, 255);
    } else {
        doc.roundedRect(x, top, w, h, h / 2, h / 2, 'S');
        doc.setTextColor(...PRINT_INK);
    }
    if (iconW) drawDiffIcon(doc, icon, x + padX, y - capH / 2 - iconH / 2, iconH, solid ? [255, 255, 255] : PRINT_INK);
    doc.text(label, labelX, y, { charSpace });
    let cx = x + w + 2.2 * pScale;
    if (dots > 0) {
        const r = 0.85 * pScale, cy = y - capH / 2;
        doc.setLineWidth(0.25);
        doc.setFillColor(...PRINT_INK);
        for (let i = 0; i < 3; i++) {
            doc.circle(cx + r, cy, r, i < dots ? 'FD' : 'S');
            cx += r * 2 + 1 * pScale;
        }
        cx += 1.2 * pScale;
    }
    return cx;
}

/** Solid write-in rule with a capitals label in front. Returns the rule's end x. */
function _writeField(doc, label, x, y, endX, { pt, pdfFont }) {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(pt);
    doc.setTextColor(...PRINT_MUTED);
    doc.text(label, x, y);
    const lx = x + doc.getTextWidth(label) + 1.5;
    doc.setLineDashPattern([], 0);
    doc.setDrawColor(...WRITE_LINE);
    doc.setLineWidth(0.25);
    doc.line(lx, y + 0.6, endX, y + 0.6);
    return endX;
}

/**
 * Draw a page head.
 *
 * opts: { title, sub, band ('easy'|'medium'|'hard'|'key'|'blank'), hero, setIndicator,
 *         pScale, cont (continuation page of the same band), worked }
 * `worked` is the worked-answers copy of a band page: the same head, with a
 * WORKED ANSWERS stamp in place of the Name / Class / Date fields.
 * The 'blank' band is the working page: the same head as a worksheet, with a
 * WORKING pill and no difficulty dots or icon.
 * HERO (first page of a set): display title + subtitle on the left,
 * Name / Class / Date on the right, a heavy rule, then the band row.
 * RUNNING (every other page): one band row with a Name field (or, on the key,
 * the title) on the right and a light rule — about 22 mm less than the hero.
 * @returns {number} Y where content should start
 */
export function drawPageHead(ctx, { title = '', sub = '', band = 'easy', hero = false, setIndicator = '', pScale, cont = false, worked = false } = {}) {
    const { doc, PAGE_WIDTH, MARGIN, scale, pdfFont } = ctx;
    const ps = pScale || scale || 1;
    const ts = ctx.titleScale || 1;
    const right = PAGE_WIDTH - MARGIN;
    const isKey = band === 'key' || band === 'guidelines';
    const isBlank = band === 'blank';
    const bandInfo = isKey ? { label: band === 'key' ? 'ANSWER KEY' : 'MARKING GUIDELINES', dots: 0 }
        : isBlank ? { label: 'WORKING', dots: 0 }
        : (PRINT_BANDS[band] || PRINT_BANDS.easy);
    const titleTxt = _headText(title, pdfFont) || 'Worksheet';
    const subTxt   = _headText(sub, pdfFont);
    const setTxt   = _headText(setIndicator, pdfFont);

    // The band row: pill + dots, the instruction, and (hero only) the set tag.
    const bandRow = (y, { rightReserve }) => {
        const x = drawBandPill(doc, MARGIN, y, { label: bandInfo.label, dots: bandInfo.dots, solid: isKey, icon: (isKey || isBlank) ? null : (PRINT_BANDS[band] ? band : 'easy'), pScale: ps, pdfFont });
        const base = worked ? WORKED_INSTRUCTION : INSTRUCTION;
        const wordings = isKey ? [SHORT_WORKED]
            : isBlank ? [WORKING_INSTRUCTION, 'For your working.']
            : cont ? [`${base} (continued)`, CONTINUED]
            : [base, worked ? SHORT_WORKED : SHORT_INSTRUCTION];
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8 * ps);
        doc.setTextColor(...PRINT_MUTED);
        const maxW = right - rightReserve - x - 3;
        const t = wordings.find(w => doc.getTextWidth(w) <= maxW);
        if (t) doc.text(t, x, y);
    };

    if (hero) {
        // Right-hand Name / Class / Date block (the key's hero carries no fields).
        const fieldsW = isKey ? 0 : worked ? 36 * ps : 70;
        // The school's logo, top left; the title and subtitle start to its right.
        const logo = ctx.logo ? logoSizeMM(ctx.logo, ps) : null;
        let left = MARGIN;
        if (logo) {
            try {
                doc.addImage(ctx.logo.src, ctx.logo.format, MARGIN, MARGIN, logo.w, logo.h);
                left += logo.w + 3;
            } catch { /* a picture jsPDF can't read prints no logo */ }
        }
        const titleMaxW = right - left - fieldsW - (fieldsW ? 6 : 0);
        // One line down to 14 pt; past that, two lines (wrapped at a space) so
        // a long title stays readable instead of shrinking to a whisper.
        const startPt = 22 * ps * ts;
        let lines, titlePt;
        const one = _fitDisplay(doc, titleTxt, startPt, Math.min(startPt, 14 * ps), titleMaxW, pdfFont);
        if (!one.text.endsWith('…')) {
            lines = [one.text]; titlePt = one.pt;
        } else {
            titlePt = Math.min(startPt, 16 * ps);
            for (;;) {
                lines = _wrapDisplay(doc, titleTxt, titlePt, titleMaxW, pdfFont);
                if (lines.length <= 2 || titlePt <= 9 * ps) break;
                titlePt = Math.max(9 * ps, titlePt - 1);
            }
            if (lines.length > 2) lines = [lines[0], _fitDisplay(doc, lines.slice(1).join(' '), titlePt, titlePt, titleMaxW, pdfFont).text];
        }
        const capMm = (pt) => pt * MM_PER_PT * 0.72;
        const lineGap = titlePt * MM_PER_PT * 1.1;
        let titleY = MARGIN + capMm(titlePt) + 0.5;
        lines.forEach((ln, k) => drawDisplayLine(doc, ln, left, titleY + k * lineGap, { fontPt: titlePt, pdfFont }));
        titleY += (lines.length - 1) * lineGap;
        let headBottom = titleY;
        if (subTxt) {
            doc.setFont(pdfFont, 'normal');
            let subPt = 10 * ps * ts;
            doc.setFontSize(subPt);
            const w = doc.getTextWidth(subTxt);
            if (w > titleMaxW) { subPt = Math.max(6.5 * ps, subPt * titleMaxW / w * 0.98); doc.setFontSize(subPt); }
            let st = subTxt;
            while (st.length > 1 && doc.getTextWidth(st) > titleMaxW) st = st.slice(0, -2) + '…';
            doc.setTextColor(...PRINT_MUTED);
            // Title descent + subtitle cap height + a 2 mm gap, so the pair
            // stays balanced at any Title Scale.
            headBottom = titleY + titlePt * MM_PER_PT * 0.22 + capMm(subPt) + 2.2 * ps;
            doc.text(st, left, headBottom);
        }
        if (fieldsW && !worked) {
            const fx = right - fieldsW;
            const fpt = 7.5 * ps;
            _writeField(doc, 'NAME', fx, MARGIN + 4 * ps, right, { pt: fpt, pdfFont });
            const classEnd = fx + fieldsW * 0.52;
            _writeField(doc, 'CLASS', fx, MARGIN + 11 * ps, classEnd, { pt: fpt, pdfFont });
            _writeField(doc, 'DATE', classEnd + 3, MARGIN + 11 * ps, right, { pt: fpt, pdfFont });
        }
        if (worked) _workedStamp(doc, right, MARGIN + 4 * ps, { pt: 9 * ps, pdfFont });
        const ruleY = Math.max(headBottom, MARGIN + 11 * ps) + 4 * ps;
        doc.setDrawColor(...PRINT_INK);
        doc.setLineWidth(0.53);                      // 1.5 pt, as on the sudoku sheet
        doc.line(MARGIN, ruleY, right, ruleY);
        const rowY = ruleY + 6 * ps;
        if (setTxt) {
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(7.5 * ps);
            doc.setTextColor(...PRINT_INK);
            doc.text(setTxt, right, rowY, { align: 'right' });
        }
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(7.5 * ps);
        bandRow(rowY, { rightReserve: setTxt ? Math.max(18, doc.getTextWidth(setTxt) + 3) : 0 });
        return rowY + 7 * ps;
    }

    // Running head: one line, light rule.
    const rowY = MARGIN + 3.5 * ps;
    let reserve;
    if (isKey) {
        // A long title may use the row up to the short "Teacher copy" note (not just half of it)
        // and close up to 5 pt before it is cut, so the key's head reads like the footer's.
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8 * ps);
        const avail = Math.max((right - MARGIN) * 0.5, right - MARGIN - 34 * ps - doc.getTextWidth('Teacher copy') - 6);
        const label = setTxt ? `${titleTxt} · ${setTxt}` : titleTxt;
        let fit = _fitDisplay(doc, label, 8.5 * ps, 6 * ps, (right - MARGIN) * 0.5, pdfFont);
        if (fit.text.endsWith('…')) fit = _fitDisplay(doc, label, 8.5 * ps, 5 * ps, avail, pdfFont);
        // Still too long: cut the title, never the set number after it.
        if (fit.text.endsWith('…') && setTxt) {
            const tail = ` · ${setTxt}`;
            const head = _fitDisplay(doc, titleTxt, fit.pt, fit.pt, avail - measureDisplay(doc, tail, fit.pt, pdfFont), pdfFont);
            fit = { text: head.text + tail, pt: fit.pt };
        }
        reserve = measureDisplay(doc, fit.text, fit.pt, pdfFont) + 2;
        drawDisplayLine(doc, fit.text, right, rowY, { fontPt: fit.pt, pdfFont, align: 'right' });
    } else if (worked) {
        const sw = _workedStamp(doc, right, rowY, { pt: 7.5 * ps, pdfFont });
        reserve = sw + 2;
        if (setTxt) {
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(7.5 * ps);
            doc.setTextColor(...PRINT_INK);
            doc.text(setTxt, right - sw - 4, rowY, { align: 'right' });
            reserve += 4 + doc.getTextWidth(setTxt);
        }
    } else {
        const fpt = 7.5 * ps;
        let fx = right - 62;
        if (setTxt) {
            doc.setFont(pdfFont, 'bold');
            doc.setFontSize(fpt);
            doc.setTextColor(...PRINT_INK);
            doc.text(setTxt, fx - 4, rowY, { align: 'right' });
            fx -= 0;
            reserve = 62 + 6 + doc.getTextWidth(setTxt);
        } else {
            reserve = 64;
        }
        _writeField(doc, 'NAME', fx, rowY, right, { pt: fpt, pdfFont });
    }
    bandRow(rowY, { rightReserve: reserve });
    const ruleY = rowY + 3 * ps;
    doc.setDrawColor(...PRINT_INK);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, ruleY, right, ruleY);
    return ruleY + 6.5 * ps;
}

/**
 * Footer on every printed page of a set: the worksheet title in the display
 * voice (left) and "Page n of N" (centre). Drawn after the set is laid out.
 */
export function drawSetFooter(ctx, { title = '', page, pages }) {
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    const y = PAGE_HEIGHT - 5;
    const t = _headText(title, pdfFont);
    if (t) {
        // One line when the title fits at 5 pt or more; otherwise two lines (the second ending
        // in … only if even that is too short), so a long title is not cut to a stub.
        const maxW = PAGE_WIDTH / 2 - MARGIN - 18;
        const fit = _fitDisplay(doc, t, 6, 5, maxW, pdfFont);
        const lines = fit.text.endsWith('…') ? _footerLines(doc, t, 5, maxW, pdfFont) : [fit.text];
        const pt = lines.length > 1 ? 5 : fit.pt;
        lines.forEach((l, i) => drawDisplayLine(doc, l, MARGIN, y - (lines.length - 1 - i) * 2.2, { fontPt: pt, color: PRINT_MUTED, pdfFont }));
    }
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PRINT_MUTED);
    doc.text(`Page ${page} of ${pages}`, PAGE_WIDTH / 2, y, { align: 'center' });
}

/**
 * Where the set came from (stage and topics, core/autoTitle.js sourceLabel), in small print in
 * the page margins so no question moves: `head` above the page head, `foot` in the footer on the
 * line above the export ID.
 */
export function drawSourceLabel(ctx, { head = '', foot = '' }) {
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PRINT_MUTED);
    if (head) doc.text(_headText(head, pdfFont), MARGIN, 7);
    if (foot) _textToMargin(doc, _headText(foot, pdfFont), PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 7.6);
}

/**
 * Text that ends on `right`. jsPDF's own right alignment takes off kerning that it does not
 * print, so a long line runs past the margin; this adds up the letters as they are printed.
 */
function _textToMargin(doc, text, right, y) {
    doc.text(text, right - [...text].reduce((w, ch) => w + doc.getTextWidth(ch), 0), y);
}

/** The footer's ID and date: "ID: 1A2B3C4D  |  29 Dec 2026" (the preview prints the same line). */
export function exportIdText(exportId, date = new Date()) {
    return `ID: ${exportId}  |  ${date.toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' })}`;
}

/**
 * Draw the export ID in the page footer.
 */
export function drawExportIdFooter(ctx, exportId, pScale) {
    if (!ctx.showExportId || !exportId) return;
    const { doc, PAGE_WIDTH, PAGE_HEIGHT, MARGIN, pdfFont } = ctx;
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(6.5);   // the size of the line above it and of the page number
    doc.setTextColor(...PRINT_MUTED);
    _textToMargin(doc, exportIdText(exportId), PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 5);
}
