// renderers/spectrum.js — HTML for the difficulty spectrum on the preview's
// question pages. Geometry comes from core/spectrum.js, so the preview and the
// PDF agree on which stops sit where and which edges join.
import { esc } from './htmlUtils.js';
import { spectrumLabel } from '../core/spectrum.js';

/** @returns {string} markup for one page's spectrum ('' when there is no layout) */
export function renderSpectrumHtml(layout) {
    if (!layout) return '';
    const edges = [
        layout.joinLeft ? 'spec-track--join-left' : 'spec-track--cap-left',
        layout.openEnd ? 'spec-track--open-end' : (layout.joinRight ? 'spec-track--join-right' : 'spec-track--cap-right'),
    ].join(' ');
    // The grade descriptor is bold; its profile follows in the regular weight (as the PDF).
    const stops = layout.stops.map(s =>
        `<span class="spec-stop${s.centred ? ' spec-stop--centred' : ''}" style="left:${s.at * 100}%">` +
            `<span class="spec-dot">${esc(s.grade)}</span>` +
            `<span class="spec-word"><strong class="spec-grade">${esc(s.word)}</strong>: ${esc(s.profile)}</span>` +
        `</span>`
    ).join('');
    // Open end: solid to the last stop, then dashed on towards A (not a claimed grade).
    const last = layout.stops[layout.stops.length - 1];
    const line = layout.openEnd
        ? `<i class="spec-line" aria-hidden="true" style="right:${100 - last.at * 100}%"></i>` +
          `<i class="spec-tail" aria-hidden="true" style="left:${last.at * 100}%"></i>`
        : '<i class="spec-line" aria-hidden="true"></i>';
    return `<div class="spec-track ${edges}" role="img" aria-label="${esc(spectrumLabel(layout))}">` +
        `${line}${stops}` +
    `</div>`;
}
