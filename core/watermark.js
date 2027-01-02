// core/watermark.js — the teacher's watermark picture (a school crest, for example).
//
// Any picture the browser can open is redrawn as a PNG or JPEG no larger than it needs to be. jsPDF
// can't place an SVG or an AVIF, and a large photo would fill the browser's storage and the PDF.

/** The picture prints as large as fits in this box, in the middle of the page (.watermark-img matches it). */
export const WATERMARK_BOX_MM = { w: 150, h: 200 };
export const WATERMARK_MAX_BYTES = 10e6;
const SIDES = [1400, 1000, 700];      // pixels along the longer side; the next size is tried when the result is too big
const MAX_SAVED_CHARS = 1.5e6;        // of localStorage's 5 million or so

/** Width and height in mm of a picture `w` by `h` (in any unit). */
export function watermarkSizeMM(w, h) {
    const k = Math.min(WATERMARK_BOX_MM.w / w, WATERMARK_BOX_MM.h / h);
    return { w: w * k, h: h * k };
}

/** Pixels to redraw a `w` by `h` picture at. Only a vector picture is ever made larger. */
export function watermarkPixels(w, h, side, vector = false) {
    const k = vector ? side / Math.max(w, h) : Math.min(1, side / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image(), timer = setTimeout(() => reject(new Error('The picture took too long to open')), 8000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); reject(new Error('The picture could not be opened')); };
    img.src = src;
});

/**
 * Redraws a picture (a data: URL) for the preview and the PDF: { src, format, width, height }.
 * Rejects when the browser can't open it.
 */
export async function printableWatermark(src, sides = SIDES) {
    const img = await loadImage(src), { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error('The picture has no size');
    let out;
    for (const side of sides) {
        const size = watermarkPixels(w, h, side, src.startsWith('data:image/svg'));
        const canvas = Object.assign(document.createElement('canvas'), { width: size.w, height: size.h });
        const g = canvas.getContext('2d');
        g.drawImage(img, 0, 0, size.w, size.h);
        const { data } = g.getImageData(0, 0, size.w, size.h);
        let clear = false;
        for (let i = 3; i < data.length && !clear; i += 4) clear = data[i] < 255;
        // JPEG is far smaller for a photo, but has no transparency
        out = { src: clear ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9), format: clear ? 'PNG' : 'JPEG', width: size.w, height: size.h };
        if (out.src.length <= MAX_SAVED_CHARS) break;
    }
    return out;
}
