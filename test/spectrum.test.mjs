// test/spectrum.test.mjs — the grade guide's words and steps (core/spectrum.js), its preview
// markup (renderers/spectrum.js) and the sidebar copy that repeats it. The PDF draws the same
// layout (pdf/pdfSpectrum.js, test/spectrum-footer.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECTRUM_BANDS, spectrumLayout, spectrumLabel, guideArrows, GUIDE_H, difficultyLine, guideNote, YEAR_11_GUIDE } from '../core/spectrum.js';
import { guideOf } from '../core/selection.js';
import { COURSES } from '../core/senior.js';
import { renderSpectrumHtml, renderDifficultyKey } from '../renderers/spectrum.js';

const YEAR_12 = ['std1-12', 'std2-12', 'adv-12', 'ext1-12', 'ext2-12'];
const STAGES = ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', YEAR_11_GUIDE, ...YEAR_12];
const states = (band, stage) => spectrumLayout(band, stage).steps.map(s => s.state).join(' ');

test('Stages 3 to 5: five steps, filled up to the page\'s level', () => {
    for (const stage of ['Stage 3', 'Stage 4', 'Stage 5']) {
        assert.equal(states('easy', stage), 'here here next next next');
        assert.equal(states('medium', stage), 'done done here here next');
        assert.equal(states('hard', stage), 'done done done done here');
        assert.deepEqual(SPECTRUM_BANDS.flatMap(b => spectrumLayout(b, stage).grades), ['E', 'D', 'C', 'B', 'A']);
    }
    assert.deepEqual(spectrumLayout('easy'), spectrumLayout('easy', 'Stage 4'), 'Stage 4 is the default');
});

test('Year 11 keeps the grades but not the K to 10 words "expected standard"', () => {
    assert.deepEqual(SPECTRUM_BANDS.map(b => spectrumLayout(b, YEAR_11_GUIDE).text), [
        "Get these right consistently and you're ready to step up to C.",
        "Get these right consistently and you're at C or above.",
        "Get these right consistently and you're working towards A.",
    ]);
});

test('Year 12: each course climbs the bands its HSC examination reports', () => {
    const labels = c => spectrumLayout('easy', c).steps.map(s => s.label).join(' ');
    for (const c of ['std1-12', 'std2-12', 'adv-12']) assert.equal(labels(c), '2 3 4 5 6', c);
    for (const c of ['ext1-12', 'ext2-12']) assert.equal(labels(c), 'E2 E3 E4', c);
    for (const c of YEAR_12) {
        const words = SPECTRUM_BANDS.map(b => spectrumLayout(b, c)).map(l => `${l.lead} ${l.text} ${l.short}`).join(' ');
        // NESA: Band 1 and Band E1 mean that the minimum standard was not demonstrated.
        assert.doesNotMatch(words, /Band (1|E1)\b/, c);
        assert.match(spectrumLayout('hard', c).text, /working towards Band (6|E4)/, `${c}: the top band is never claimed`);
        const at = b => spectrumLayout(b, c).grades.map(g => labels(c).split(' ').indexOf(g));
        assert.ok(at('easy')[0] === 0 && at('hard').at(-1) === labels(c).split(' ').length - 1, `${c} covers the scale`);
        assert.ok(Math.min(...at('medium')) >= Math.min(...at('easy')) && Math.min(...at('hard')) >= Math.min(...at('medium')));
        assert.match(guideNote(c), /guide/);
        assert.match(difficultyLine(c).title, /^Easy \(Bands? /);
    }
    assert.match(guideNote('std1-12'), /optional HSC exam.*A to E/);
    assert.equal(guideNote(YEAR_11_GUIDE) + guideNote('Stage 4'), '');
});

test('a sheet takes its course\'s guide, and Year 11 topics on their own keep the Year 11 grades', () => {
    const on = (course, ...topics) => guideOf({ stage: 'Stage 6', course, selectedTopics: Object.fromEntries(topics.map(t => [t, true])) });
    assert.equal(guideOf({ stage: 'Stage 5', course: 'adv-12', selectedTopics: {} }), 'Stage 5');
    assert.equal(on('adv-12', 'Adv 12 Series'), 'adv-12');
    assert.equal(on('adv-12', 'Adv 12 Series', 'Adv 11 Functions'), 'adv-12');
    assert.equal(on('adv-12', 'Adv 11 Functions'), YEAR_11_GUIDE);
    assert.equal(on('std-11', 'Std 11 Data'), YEAR_11_GUIDE);
    for (const c of COURSES) assert.ok(spectrumLayout('easy', on(c.id)), c.id);
});

test('no page prints an E or a D: the lower steps carry no letter', () => {
    for (const band of SPECTRUM_BANDS) {
        assert.deepEqual(spectrumLayout(band, 'Stage 4').steps.map(s => s.label), ['', '', 'C', 'B', 'A']);
        assert.doesNotMatch(renderSpectrumHtml(spectrumLayout(band, 'Stage 4')), />[ED]</);
    }
});

test('Stages 1 and 2: three steps, no grades and no letters in the words', () => {
    for (const stage of ['Stage 1', 'Stage 2']) {
        assert.equal(states('easy', stage), 'here next next');
        assert.equal(states('hard', stage), 'done done here');
        for (const band of SPECTRUM_BANDS) {
            const l = spectrumLayout(band, stage);
            assert.deepEqual(l.grades, []);
            assert.ok(l.steps.every(s => s.label === ''));
            assert.doesNotMatch(`${l.lead} ${l.text} ${l.short}`, /\b[B-E]\b|grade|standard/, `${stage} ${band}`);
        }
    }
});

test('every sentence says it takes more than one page of right answers', () => {
    for (const stage of STAGES) for (const band of SPECTRUM_BANDS) {
        assert.match(spectrumLayout(band, stage).text, /consistently|every time/, `${stage} ${band}`);
    }
    assert.match(spectrumLayout('hard', 'Stage 5').text, /working towards A\.$/, 'A is never claimed');
});

test('the arrows run left to right without touching, each letter in the middle of its own', () => {
    for (const stage of STAGES) {
        const { width, arrows } = guideArrows(spectrumLayout('medium', stage).steps);
        arrows.forEach((a, i) => {
            const xs = a.points.map(p => p[0]), ys = a.points.map(p => p[1]);
            assert.ok(Math.min(...ys) >= 0 && Math.max(...ys) <= GUIDE_H && Math.min(...xs) >= 0 && Math.max(...xs) <= width);
            assert.ok(Math.abs(a.cx - (Math.min(...xs) + Math.max(...xs)) / 2) < 0.01, 'letter centred');
            // The next arrow's notch and shoulders clear this one's point and shoulders by the same gap.
            const next = arrows[i + 1];
            if (next) assert.ok(next.points[0][0] - a.points[1][0] > 0.5 && next.points[5][0] - a.points[2][0] > 0.5, `${stage} gap ${i}`);
        });
    }
});

test('an unknown band has no guide', () => {
    assert.equal(spectrumLayout('key'), null);
    assert.equal(spectrumLayout(undefined), null);
    assert.equal(spectrumLabel(null), '');
    assert.equal(renderSpectrumHtml(null), '');
});

test('the preview markup carries the steps, the bold opening and a full spoken label', () => {
    const l = spectrumLayout('medium', 'Stage 4');
    const html = renderSpectrumHtml(l);
    assert.equal((html.match(/guide-step--done/g) || []).length, 2);
    assert.match(html, /guide-step--here"><path d="M[^"]+Z"\/><text [^>]+>C<\/text>/);
    assert.ok(html.includes(`<strong>${l.lead}</strong>`));
    assert.equal(spectrumLabel(l), `Steps 3 and 4 of 5. ${l.lead} ${l.text}`);
    assert.match(spectrumLabel(spectrumLayout('hard')), /^Step 5 of 5\. /);
});

test('the sidebar says what the footer says', () => {
    assert.equal(difficultyLine('Stage 4').text, 'Easy builds up to C, Medium is C or above, Hard works towards A');
    for (const stage of STAGES) {
        const key = renderDifficultyKey(stage), { title } = difficultyLine(stage);
        for (const band of SPECTRUM_BANDS) {
            const { lead, text } = spectrumLayout(band, stage);
            assert.ok(key.includes(`<span>${lead}</span>`), `${stage} ${band} key`);
            assert.ok(title.includes(`${lead} ${text}`), `${stage} ${band} hover text`);
        }
    }
    assert.match(difficultyLine('Stage 5').title, /^Easy \(E and D\): /);
    assert.match(difficultyLine('Stage 1').title, /^Easy: A good place to start\./);
});
