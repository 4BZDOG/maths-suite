// pdf/pdfPrims.js
// jsPDF adapter for the renderer-neutral diagram primitives in
// renderers/diagramPrims.js — draws exactly what the on-screen SVG shows.
import { buildPrims, printScale, GC, MC } from '../renderers/diagramPrims.js';
import { ink } from '../core/ink.js';
import { trueMinus } from '../core/minus.js';
import { drawSupAligned } from './pdfHelpers.js';

const hexRGB = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const RGB = {
    g: hexRGB(GC),
    m: hexRGB(MC),
    l: [80, 96, 116],
    f: [205, 210, 220],
};
// Fill keys → colour and opacity. A tint is see-through, as in the preview: a solid's hidden
// edges, the axes behind a circle and the overlap of a Venn diagram are all drawn under one.
const FILL = {
    tint:  { rgb: RGB.l, a: 0.12 },
    gtint: { rgb: RGB.g, a: 0.15 },
    gshade: { rgb: RGB.g, a: 0.34 },
    mtint: { rgb: RGB.m, a: 0.13 },
    white: { rgb: [255, 255, 255], a: 1 },
    g:     { rgb: RGB.g, a: 1 },
    m:     { rgb: RGB.m, a: 1 },
    l:     { rgb: RGB.l, a: 1 },
};
const PT_PER_MM = 2.835;
// A fill key, or a '#rrggbb' colour (spinners) at the preview's 0.85 opacity.
function fillOf(f) {
    if (typeof f === 'string' && f[0] === '#') return { rgb: hexRGB(f), a: 0.85 };
    return FILL[f];
}

/**
 * Draw a primitive-based diagram into the box (x0,y0,w,h) in mm, at its print
 * scale (smaller if the box is) and centred. Returns false when the diagram type has no primitive builder.
 */
export function drawPrimDiagramPDF(doc, diagram, x0, y0, w, h, ps, font) {
    const prims = buildPrims(diagram);
    if (!prims) return false;
    const k = Math.min(printScale(diagram, prims, w, ps), h / prims.h);
    const ox = x0 + (w - prims.w * k) / 2, oy = y0 + (h - prims.h * k) / 2;
    const X = (x) => ox + x * k, Y = (y) => oy + y * k;
    const lw = (sw) => Math.min(0.7, Math.max(0.2, sw * k * 1.5));
    // jsPDF's opacity is a named graphics state, so it is set only when it changes.
    let alpha = 1;
    const setFill = (f) => {
        doc.setFillColor(...f.rgb);
        setAlpha(f.a);
    };
    const setAlpha = (a) => {
        if (a !== alpha) doc.setGState(new doc.GState({ opacity: a }));
        alpha = a;
    };
    doc.setLineJoin('round');   // a mitred corner grows a spike at a pyramid's apex
    const setStroke = (it) => {
        const col = RGB[it.stroke];
        if (!col) return false;
        // PDF has no stroke opacity here, so fade by blending towards white.
        const a = it.op != null ? it.op : (it.stroke === 'l' ? 0.6 : 1);
        doc.setDrawColor(...col.map(c => Math.round(255 - (255 - c) * a)));
        doc.setLineWidth(lw(it.sw ?? 1.5));
        doc.setLineDashPattern(it.dash ? [1.1, 0.9] : [], 0);
        doc.setLineCap(it.dash ? 'butt' : 'round');   // round caps would close the gaps between dashes
        return true;
    };
    const rel = (pts) => pts.slice(1).map((p, i) => [(p[0] - pts[i][0]) * k, (p[1] - pts[i][1]) * k]);

    for (const it of prims.items) {
        if (it.t === 'poly') {
            const fill = fillOf(it.fill);
            const stroked = setStroke(it);
            if (fill) setFill(fill);
            const style = fill && stroked ? 'FD' : fill ? 'F' : stroked ? 'S' : null;
            if (style) doc.lines(rel(it.pts), X(it.pts[0][0]), Y(it.pts[0][1]), [1, 1], style, true);
        } else if (it.t === 'path') {
            if (!setStroke(it)) continue;
            doc.lines(rel(it.pts), X(it.pts[0][0]), Y(it.pts[0][1]), [1, 1], 'S', false);
        } else if (it.t === 'circle') {
            const fill = fillOf(it.fill);
            const stroked = setStroke(it);
            if (fill) setFill(fill);
            const style = fill && stroked ? 'FD' : fill ? 'F' : stroked ? 'S' : null;
            if (style) doc.circle(X(it.cx), Y(it.cy), it.r * k, style);
        } else if (it.t === 'text') {
            setAlpha(1);
            doc.setLineDashPattern([], 0);
            doc.setFont(font, it.bold || it.color === 'm' ? 'bold' : 'normal');
            doc.setFontSize(Math.max(5.5, it.size * k * PT_PER_MM));
            const col = RGB[it.color] || RGB.l;
            const a = it.op != null ? it.op : 1;
            // A faded label (axis numbers, formula hints) keeps its lighter tone
            // but never drops below 4.7:1 on paper: ink() darkens it if it would.
            doc.setTextColor(...ink(col.map(c => Math.round(255 - (255 - c) * a))));
            // drawSup draws the symbols (π, θ, ×, superscripts) that the font lacks.
            drawSupAligned(doc, trueMinus(it.p != null ? it.p : it.s), X(it.x), Y(it.y), Math.max(5.5, it.size * k * PT_PER_MM),
                it.anchor === 'end' ? 'right' : it.anchor === 'start' ? 'left' : 'center');
        }
    }
    setAlpha(1);
    doc.setLineDashPattern([], 0);
    doc.setLineJoin('miter');
    doc.setLineCap('butt');
    return true;
}
