// renderers/spectrum.js — HTML for the difficulty spectrum on the preview's
// question pages. Geometry comes from core/spectrum.js, so the preview and the
// PDF agree on which stops sit where and which edges join.
import { esc } from './htmlUtils.js';
import { spectrumLabel } from '../core/spectrum.js';

/** @returns {string} markup for one page's spectrum ('' when there is no layout) */
export function renderSpectrumHtml(layout) {
    if (!layout) return '';
    const edges = [
        layout.joinLeft  ? 'spec-track--join-left'  : 'spec-track--cap-left',
        layout.joinRight ? 'spec-track--join-right' : 'spec-track--cap-right',
    ].join(' ');
    const stops = layout.stops.map(s =>
        `<span class="spec-stop${s.grade ? '' : ' spec-stop--end'}" style="left:${s.at * 100}%">` +
            `<span class="spec-dot">${s.grade ? esc(s.grade) : ''}</span>` +
            `<span class="spec-word">${esc(s.label)}</span>` +
        `</span>`
    ).join('');
    return `<div class="spec-track ${edges}" role="img" aria-label="${esc(spectrumLabel(layout))}">` +
        `<i class="spec-line" aria-hidden="true"></i>${stops}` +
    `</div>`;
}
