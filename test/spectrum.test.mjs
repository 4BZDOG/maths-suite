// test/spectrum.test.mjs — the difficulty spectrum's layout model (core/spectrum.js)
// and its preview markup (renderers/spectrum.js). The PDF draws the same layout
// (pdf/pdfSpectrum.js), so these pin what both renderers receive.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECTRUM_BANDS, GRADE_WORDS, GRADE_PROFILES, spectrumLayout, spectrumLabel } from '../core/spectrum.js';
import { renderSpectrumHtml } from '../renderers/spectrum.js';

test('grade words are the NESA Common Grade Scale descriptors, one per grade', () => {
    assert.deepEqual(GRADE_WORDS, {
        E: 'Elementary', D: 'Basic', C: 'Sound', B: 'Thorough', A: 'Extensive',
    });
    assert.equal(new Set(Object.values(GRADE_WORDS)).size, 5, 'descriptors are distinct');
});

test('every stage has a short profile for each grade A–E', () => {
    for (const stage of ['Stage 4', 'Stage 5']) {
        for (const g of ['A', 'B', 'C', 'D', 'E']) {
            const p = GRADE_PROFILES[stage][g];
            assert.ok(p && p.length > 0, `${stage} ${g} has a profile`);
            assert.ok(p.length <= 30, `${stage} ${g} "${p}" is short enough for a footer`);
        }
    }
});

test('the profile follows the stage: Stage 5 C reads as core routine', () => {
    assert.equal(spectrumLayout('medium', [], 'Stage 5').stops[0].label, 'Sound: core routine');
    assert.equal(spectrumLayout('medium', [], 'Stage 4').stops[0].label, 'Sound: routine, familiar');
    assert.equal(spectrumLayout('medium', []).stops[0].label, 'Sound: routine, familiar', 'Stage 4 is the default');
});

test('the bands run Easy → Medium → Hard and cover E→D, C→B, A→Hard in order', () => {
    assert.deepEqual(SPECTRUM_BANDS, ['easy', 'medium', 'hard']);
    const grades = SPECTRUM_BANDS.map(b => spectrumLayout(b, SPECTRUM_BANDS).stops.map(s => s.grade));
    assert.deepEqual(grades, [['E', 'D'], ['C', 'B'], ['A', null]]);
    // The scale never runs backwards: E, D, C, B, A, Hard.
    const flat = grades.flat().filter(Boolean);
    assert.deepEqual(flat, ['E', 'D', 'C', 'B', 'A']);
});

test('the Hard band ends the scale with the word Hard, which has no profile', () => {
    const stops = spectrumLayout('hard', ['hard']).stops;
    assert.equal(stops[1].grade, null);
    assert.equal(stops[1].word, 'Hard');
    assert.equal(stops[1].profile, null);
    assert.equal(stops[1].label, 'Hard');
});

test('stops sit inside the page track, left to right', () => {
    for (const band of SPECTRUM_BANDS) {
        const at = spectrumLayout(band, [band]).stops.map(s => s.at);
        assert.ok(at.every(x => x > 0 && x < 1), `${band} stops inside 0..1`);
        assert.ok(at[0] < at[1], `${band} stops ascend`);
    }
});

test('each label fits beside its stop: the right-hand label stays clear of the margin', () => {
    // A rough bound in characters (the PDF is checked for real widths in the render test).
    for (const stage of ['Stage 4', 'Stage 5']) {
        for (const band of SPECTRUM_BANDS) {
            const [left, right] = spectrumLayout(band, SPECTRUM_BANDS, stage).stops;
            assert.ok(left.label.length <= 48, `${stage} ${band} left "${left.label}"`);
            assert.ok(right.label.length <= 36, `${stage} ${band} right "${right.label}"`);
        }
    }
});

test('a band joins a neighbour only when that neighbour has questions', () => {
    // Easy alone: closed at both ends.
    let l = spectrumLayout('easy', ['easy']);
    assert.equal(l.joinLeft, false);
    assert.equal(l.joinRight, false);

    // All three present: Easy opens to the right, Medium joins both sides, Hard closes on the left.
    const all = SPECTRUM_BANDS;
    l = spectrumLayout('easy', all);
    assert.deepEqual([l.joinLeft, l.joinRight], [false, true]);
    l = spectrumLayout('medium', all);
    assert.deepEqual([l.joinLeft, l.joinRight], [true, true]);
    l = spectrumLayout('hard', all);
    assert.deepEqual([l.joinLeft, l.joinRight], [true, false]);

    // Medium and Hard only: Easy absent, so Medium's left edge is closed.
    l = spectrumLayout('medium', ['medium', 'hard']);
    assert.deepEqual([l.joinLeft, l.joinRight], [false, true]);
});

test('joins follow the difficulty scale, not the order the pages are printed in', () => {
    // A worksheet whose Hard page is printed first still joins Easy and Hard across the set.
    const l = spectrumLayout('hard', ['hard', 'easy']);
    assert.equal(l.joinLeft, true);
});

test('an unknown band has no layout', () => {
    assert.equal(spectrumLayout('key', ['easy']), null);
    assert.equal(spectrumLayout(undefined, []), null);
});

test('the screen-reader label names each grade with its profile, in order', () => {
    assert.equal(spectrumLabel(spectrumLayout('easy', ['easy'])),
        'Difficulty spectrum: E Elementary (guided, recognition) to D Basic (scaffolded, single-step)');
    assert.equal(spectrumLabel(spectrumLayout('hard', ['hard'])),
        'Difficulty spectrum: A Extensive (unfamiliar, multi-step) to Hard');
    assert.equal(spectrumLabel(null), '');
});

test('the preview markup places each stop and draws the join edges it was given', () => {
    const html = renderSpectrumHtml(spectrumLayout('medium', SPECTRUM_BANDS));
    assert.match(html, /class="spec-track spec-track--join-left spec-track--join-right"/);
    assert.match(html, /<span class="spec-stop" style="left:12%">/);
    assert.match(html, /<span class="spec-stop" style="left:60%">/);
    assert.match(html, /<span class="spec-dot">C<\/span><span class="spec-word">Sound: routine, familiar<\/span>/);
    assert.match(html, /<span class="spec-dot">B<\/span><span class="spec-word">Thorough: applied, two-step<\/span>/);
    assert.match(html, /aria-label="Difficulty spectrum: C Sound \(routine, familiar\) to B Thorough \(applied, two-step\)"/);
});

test('the Hard end-stop has no letter and is styled as the end of the scale', () => {
    const html = renderSpectrumHtml(spectrumLayout('hard', SPECTRUM_BANDS));
    assert.match(html, /class="spec-stop spec-stop--end" style="left:60%"><span class="spec-dot"><\/span><span class="spec-word">Hard<\/span>/);
    assert.match(html, /spec-track--cap-right/, 'closed right edge gets a tick');
    assert.match(html, /spec-track--join-left/, 'Hard joins Medium on the left');
});

test('the stage reaches the preview markup', () => {
    const html = renderSpectrumHtml(spectrumLayout('easy', SPECTRUM_BANDS, 'Stage 5'));
    assert.match(html, /<span class="spec-word">Elementary: identification<\/span>/);
    assert.match(html, /<span class="spec-word">Basic: direct formula<\/span>/);
});

test('a band with no layout renders nothing', () => {
    assert.equal(renderSpectrumHtml(null), '');
});
