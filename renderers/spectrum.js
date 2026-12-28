// renderers/spectrum.js — HTML for the grade guide at the foot of the preview's question
// pages. The steps and words come from core/spectrum.js, so the preview and the PDF
// (pdf/pdfSpectrum.js) print the same guide.
import { esc } from './htmlUtils.js';
import { SPECTRUM_BANDS, spectrumLayout, spectrumLabel, stepHeight } from '../core/spectrum.js';

/** The rising steps on their own. */
function _stepsHtml(layout) {
    const n = layout.steps.length;
    const steps = layout.steps.map((s, i) =>
        `<i class="guide-step guide-step--${s.state}" style="height:${(stepHeight(i, n) * 100).toFixed(1)}%">${esc(s.label)}</i>`
    ).join('');
    return `<span class="guide-steps" aria-hidden="true">${steps}</span>`;
}

/** @returns {string} markup for one page's guide ('' when there is no layout) */
export function renderSpectrumHtml(layout) {
    if (!layout) return '';
    return `<div class="grade-guide" role="img" aria-label="${esc(spectrumLabel(layout))}">` +
        _stepsHtml(layout) +
        `<span class="guide-text"><strong>${esc(layout.lead)}</strong> ${esc(layout.text)}</span>` +
    `</div>`;
}

const BAND_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/** The Editor's key to the three difficulties: the footer's steps and opening words. */
export function renderDifficultyKey(stage) {
    return SPECTRUM_BANDS.map(band => {
        const layout = spectrumLayout(band, stage);
        return `<div class="difficulty-key-row" title="${esc(layout.text)}">` +
            `<dt>${BAND_NAMES[band]}</dt><dd>${_stepsHtml(layout)}<span>${esc(layout.lead)}</span></dd></div>`;
    }).join('');
}
