// =============================================================
// pdf/pdfFonts.js — Font loading for jsPDF
// =============================================================

const pdfFontCache = {};

export const PDF_FONT_CDN = {
    ComicNeue: 'comic-neue',
    Lora:      'lora',
    Roboto:    'roboto',
    Inter:     'inter',
};

// Map CSS font-family strings → jsPDF font names
export const FONT_SELECT_MAP = {
    "'Comic Neue', cursive": 'ComicNeue',
    "'Lora', serif":         'Lora',
    "'Roboto', sans-serif":  'Roboto',
    "'Inter', sans-serif":   'Inter',
};

// Replaced with the real sha384 hash by tools/stamp-sri.mjs during the build
// (the sandbox/CI computes it from the live CDN bytes). When the sentinel is
// still in place (e.g. SKIP_SRI=1 local build), the script loads without SRI.
const JSPDF_SRI = '__JSPDF_SRI__';
const JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

/**
 * Lazy-load jsPDF from CDN.
 * Returns the jspdf module (window.jspdf).
 */
export async function loadJSPDF() {
    if (window.jspdf) return window.jspdf;
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = JSPDF_URL;
        if (!JSPDF_SRI.startsWith('__')) {
            s.integrity   = JSPDF_SRI;
            s.crossOrigin = 'anonymous';
        }
        s.onload  = () => resolve(window.jspdf);
        s.onerror = () => {
            reject(new Error('PDF engine failed to load'));
        };
        document.head.appendChild(s);
    });
}

/**
 * Register the already-cached regular face under the 'bold' style, so a failed
 * bold download degrades to regular weight rather than jsPDF's serif fallback.
 * @returns {boolean} true if a regular face was available to alias
 */
export function aliasBoldToRegular(doc, jsPDFFontName) {
    const b64 = pdfFontCache[`${jsPDFFontName}:400`];
    if (!b64) return false;
    const filename = `${jsPDFFontName}-bold-alias.ttf`;
    doc.addFileToVFS(filename, b64);
    doc.addFont(filename, jsPDFFontName, 'bold');
    return !!(doc.getFontList()[jsPDFFontName]);
}

/**
 * Register a face that has already been downloaded (see loadFontForPDF) with a jsPDF document.
 * Synchronous, so the preview's page-fit planning can register it without awaiting.
 * @returns {boolean} true if the face is cached and the font is registered
 */
export function registerCachedFontFace(doc, jsPDFFontName, weight) {
    const b64 = pdfFontCache[`${jsPDFFontName}:${weight}`];
    if (!b64) return false;
    const styleName = weight >= 700 ? 'bold' : 'normal';
    const filename  = `${jsPDFFontName}-${styleName}.ttf`;
    doc.addFileToVFS(filename, b64);
    doc.addFont(filename, jsPDFFontName, styleName);
    return !!(doc.getFontList()[jsPDFFontName]);
}

/**
 * Load a TTF font from jsDelivr and register it with jsPDF.
 * Caches base64 data in memory to avoid re-fetching across exports.
 *
 * @returns {boolean} true if font loaded & registered successfully
 */
export async function loadFontForPDF(doc, jsPDFFontName, weight) {
    const cacheKey = `${jsPDFFontName}:${weight}`;
    const styleName = weight >= 700 ? 'bold' : 'normal';
    const filename  = `${jsPDFFontName}-${styleName}.ttf`;

    if (pdfFontCache[cacheKey]) return registerCachedFontFace(doc, jsPDFFontName, weight);

    const fontId = PDF_FONT_CDN[jsPDFFontName];
    if (!fontId) return false;

    // @latest is deliberate-but-imperfect: fontsource package versions differ
    // per font and break URLs when pinned stale. The TTF signature check below
    // rejects anything that isn't a real font file, and a failed load falls
    // back to helvetica rather than breaking the export.
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/${fontId}@latest/latin-${weight}-normal.ttf`;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        let resp;
        try {
            resp = await fetch(url, { signal: controller.signal });
        } finally {
            clearTimeout(timeoutId);
        }
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

        const bytes = new Uint8Array(await resp.arrayBuffer());
        const sig = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
        if (sig !== 0x00010000 && sig !== 0x4F54544F && sig !== 0x74727565) {
            throw new Error('Not a valid TTF');
        }

        let b64 = '';
        const CHUNK = 8190;
        for (let i = 0; i < bytes.length; i += CHUNK) {
            b64 += btoa(String.fromCharCode(...bytes.subarray(i, Math.min(i + CHUNK, bytes.length))));
        }

        doc.addFileToVFS(filename, b64);
        doc.addFont(filename, jsPDFFontName, styleName);
        if (!doc.getFontList()[jsPDFFontName]) throw new Error('jsPDF font registration failed');

        pdfFontCache[cacheKey] = b64;
        return true;
    } catch (e) {
        console.warn(`PDF font load failed (${jsPDFFontName} ${weight}):`, e.message);
        return false;
    }
}
