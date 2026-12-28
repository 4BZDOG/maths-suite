// renderers/spectrum.js — HTML for the grade guide at the foot of the preview's question
// pages. The steps and words come from core/spectrum.js, so the preview and the PDF
// (pdf/pdfSpectrum.js) print the same guide.
import { esc } from './htmlUtils.js';
import { SPECTRUM_BANDS, spectrumLayout, spectrumLabel, guideArrows, GUIDE_H, GUIDE_STROKE, GUIDE_CAP } from '../core/spectrum.js';

/** The row of arrows on its own: the PDF's shapes, in mm, coloured by the CSS. */
function _stepsHtml(layout) {
    const { width, arrows } = guideArrows(layout.steps);
    const n = v => +v.toFixed(3);
    const shapes = arrows.map(a =>
        `<g class="guide-step guide-step--${a.state}"><path d="M${a.points.map(p => p.map(n).join(' ')).join('L')}Z"/>` +
        (a.label ? `<text x="${n(a.cx)}" y="${n(GUIDE_H / 2 + GUIDE_CAP / 2)}">${esc(a.label)}</text>` : '') + '</g>'
    ).join('');
    return `<svg class="guide-steps" viewBox="0 0 ${n(width)} ${GUIDE_H}" stroke-width="${GUIDE_STROKE}" aria-hidden="true">${shapes}</svg>`;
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
