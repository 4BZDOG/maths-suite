// renderers/diagramSVG.js
// Generates inline SVG strings for geometry question diagrams.
// Colors adapt to light/dark mode via currentColor where possible.

import { buildPrims, primsToSVG, describeDiagram, printScale } from './diagramPrims.js';

/**
 * Inline SVG for a diagram. Every diagram type is built from the
 * renderer-neutral primitives in diagramPrims.js — the PDF export draws the
 * very same primitives, so preview and print cannot drift. The SVG carries the
 * width it prints at (--print-w), which the page's CSS scales with its text.
 */
export function renderDiagramSVG(diagram, maxMM = Infinity) {
    if (!diagram) return '';
    const pr = buildPrims(diagram);
    return pr ? primsToSVG(pr, describeDiagram(diagram, pr), pr.w * Math.min(printScale(diagram, pr), maxMM / pr.h)) : '';
}
