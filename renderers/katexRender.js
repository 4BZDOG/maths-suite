// =============================================================
// renderers/katexRender.js — Shared KaTeX auto-render utility
// =============================================================
// Renders all $...$ inline math inside an element using KaTeX
// auto-render. KaTeX is loaded from CDN in puzzle-suite.html. When it is not
// available (school networks that block the CDN, offline use) the maths falls
// back to the same plain-Unicode text the PDF uses, so the worksheet stays
// readable instead of showing raw LaTeX such as "$\\frac{3}{4}$".
import { latexToText } from '../pdf/pdfHelpers.js';

function _plainTextFallback(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue.includes('$')) nodes.push(n);
    for (const n of nodes) n.nodeValue = latexToText(n.nodeValue);
    el.classList.add('katex-fallback');
}

// Punctuation that belongs to the maths before it ("radius $7$ cm?", "Red: $15$, Blue").
const _TRAILING_PUNCT = /^[,.;:?!)%]+/;
// Longer maths (a list of numbers, a long expression) may need its own line
// breaks, so only short maths is glued to its punctuation.
const _GLUE_MAX_CHARS = 20;

/**
 * Keep punctuation on the same line as the inline maths it follows. KaTeX's
 * output is an inline box, so the browser may otherwise break between it and
 * a "," or "?" and leave the mark alone at the start of the next line.
 */
/**
 * A maths span inside a multiple-choice option stays whole. Words in the option
 * may still wrap, but KaTeX must not split "y = −2x + 5" after its "=".
 */
function _keepOptionMathsWhole(el) {
    for (const k of el.querySelectorAll('.clue-opt .katex')) {
        const p = k.parentElement;
        const host = p && p !== el && p.childNodes.length === 1 && !p.className ? p : k;
        if (host.parentNode && host.parentNode.classList && host.parentNode.classList.contains('katex-nowrap')) continue;
        const wrap = document.createElement('span');
        wrap.className = 'katex-nowrap';
        host.parentNode.insertBefore(wrap, host);
        wrap.appendChild(host);
    }
}

function _gluePunctuation(el) {
    for (const k of el.querySelectorAll('.katex')) {
        // auto-render wraps each formula in a plain <span>; the punctuation
        // follows that wrapper, so glue the wrapper rather than the .katex node.
        const p = k.parentElement;
        const host = p && p !== el && p.childNodes.length === 1 && !p.className ? p : k;
        const next = host.nextSibling;
        if (!next || next.nodeType !== 3) continue;
        const m = next.nodeValue.match(_TRAILING_PUNCT);
        const annotation = k.querySelector('annotation');
        const len = (annotation ? annotation.textContent : k.textContent).length;
        if (!m || len > _GLUE_MAX_CHARS) continue;
        const wrap = document.createElement('span');
        wrap.className = 'katex-nowrap';
        host.parentNode.insertBefore(wrap, host);
        wrap.appendChild(host);
        wrap.appendChild(document.createTextNode(m[0]));
        next.nodeValue = next.nodeValue.slice(m[0].length);
    }
}

/**
 * Auto-render all $...$ math inside the given DOM element.
 * Call this after setting innerHTML on any preview container.
 * @param {HTMLElement} el
 */
export function renderKaTeX(el) {
    if (!el) return;
    // KaTeX auto-render extension exposed as window.renderMathInElement
    if (typeof window !== 'undefined' && window.renderMathInElement) {
        try {
            window.renderMathInElement(el, {
                delimiters: [
                    { left: '$$', right: '$$', display: true  },
                    { left: '$',  right: '$',  display: false },
                ],
                throwOnError: false,
                output: 'html',
            });
            _keepOptionMathsWhole(el);
            _gluePunctuation(el);
        } catch (e) {
            // Graceful fallback: readable plain text rather than raw LaTeX
            console.warn('KaTeX render error:', e);
            _plainTextFallback(el);
        }
    } else if (typeof document !== 'undefined') {
        _plainTextFallback(el);
    }
}
