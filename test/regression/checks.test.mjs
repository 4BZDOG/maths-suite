// =============================================================
// test/regression/checks.test.mjs — each detector fires on a known defect and stays
// quiet on the right output. The sweep only means something if these hold.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { formulaFindings, geometryFindings, pageFindings, setFindings, truncationFindings } from './checks.mjs';
import {
    articleProblem, centNoteProblem, histogramProblem, matchstickProblem, rawTokenIds, ratioShareProblem,
    shapeKey, splitDelimiterProblem, triangleProblem,
} from './rules.mjs';

const W = 210, H = 297, M = 10;
const page = (over = {}) => ({ text: [], boxes: [], lines: [], q: 1, last: 1, ...over });
const box = (s, x, y, w = 10, h = 2) => ({ s, x, y, w, h });
const line = (x1, y1, x2, y2, dash = [], rgb = [17, 17, 17]) => ({ x1, y1, x2, y2, dash, rgb });
const geo = (p, band = 'Medium') => geometryFindings(p, { W, H, M, band }).map(f => f.check);

// ---- geometry ------------------------------------------------------------------------
test('text-overlap: two text boxes that collide are flagged, touching ones are not', () => {
    assert.deepEqual(geo(page({ boxes: [box('hours.', 40, 100), box('Working', 42, 100)] })), ['text-overlap']);
    assert.deepEqual(geo(page({ boxes: [box('ab', 40, 100, 10), box('cd', 50, 100, 10)] })), []);
});

test('prompt-on-working: text crossing a Working rule is flagged, text above it is not', () => {
    const rule = line(12, 110, 190, 110, [0.5, 1.5], [150, 150, 150]);
    assert.deepEqual(geo(page({ boxes: [box('clue', 20, 109)], lines: [rule] })), ['prompt-on-working']);
    assert.deepEqual(geo(page({ boxes: [box('clue', 20, 100)], lines: [rule] })), []);
});

test('text-on-line: a solid stroke through text is flagged; the column divider and concept underline are not', () => {
    assert.deepEqual(geo(page({ boxes: [box('x', 50, 100, 5)], lines: [line(40, 101, 60, 101)] })), ['text-on-line']);
    assert.deepEqual(geo(page({ boxes: [box('x', 50, 100, 5)], lines: [line(105, 90, 105, 200, [], [170, 170, 170])] })), []);
    assert.deepEqual(geo(page({ boxes: [box('x', 50, 100, 5, 2)], lines: [line(40, 102.9, 60, 102.9, [0.6, 0.6], [15, 23, 42])] }), 'Easy'), []);
});

test('off-page and out-of-margin: a box on the edge is flagged; the footer band is not', () => {
    assert.deepEqual(geo(page({ boxes: [box('x', 1, 100, 5)] })), ['off-page', 'out-of-margin']);
    assert.deepEqual(geo(page({ boxes: [box('x', 5, 100, 5)] })).includes('out-of-margin'), true);
    assert.deepEqual(geo(page({ boxes: [box('Page 1 of 4', 100, 292, 10)] })), []);
    assert.deepEqual(geo(page({ boxes: [box('body', 20, 280, 10, 10)] })), ['out-of-margin'], 'body text running into the footer band');
});

test('spectrum: grade markers may sit on the difficulty track at the foot of the page', () => {
    assert.deepEqual(geo(page({ boxes: [box('E', 60, 275, 2)], lines: [line(20, 276, 190, 276)] })), []);
    assert.deepEqual(geo(page({ boxes: [box('Elementary: guided', 60, 275, 30)], lines: [line(20, 276, 190, 276)] })), []);
});

test('cue-underline: a concept underline is drawn on Easy only', () => {
    const u = line(20, 102, 40, 102, [0.6, 0.6], [15, 23, 42]);
    assert.deepEqual(geo(page({ lines: [u] }), 'Easy'), []);
    assert.deepEqual(geo(page({ lines: [u] }), 'Medium'), ['cue-underline']);
    assert.deepEqual(geo(page({ lines: [u] }), 'Hard'), ['cue-underline']);
    assert.deepEqual(geo(page({ lines: [u] }), null), ['cue-underline'], 'the key');
});

// ---- page roles -----------------------------------------------------------------------
test('pageFindings: a band page with no questions is blank; one question is near-empty', () => {
    assert.deepEqual(pageFindings(page({ q: 0, text: ['EASY'] }), { role: 'band', band: 'Easy' }).map(f => f.check), ['blank-page']);
    assert.deepEqual(pageFindings(page({ q: 1, text: ['EASY'] }), { role: 'band', band: 'Easy' }).map(f => f.check), ['near-empty-page']);
    assert.deepEqual(pageFindings(page({ q: 4, text: ['EASY'] }), { role: 'band', band: 'Easy' }), []);
});

test('pageFindings: an answer key with no numbered answers is blank', () => {
    assert.deepEqual(pageFindings(page({ text: ['ANSWER KEY'] }), { role: 'key', band: null }).map(f => f.check), ['blank-page']);
    assert.deepEqual(pageFindings(page({ text: ['ANSWER KEY', '1.  ', 'Factorise'] }), { role: 'key', band: null }), []);
});

test('pageFindings: raw tokens on the page are reported by name', () => {
    const f = pageFindings(page({ q: 4, text: ['Area of 4×5 prism'] }), { role: 'band', band: 'Easy' });
    assert.deepEqual(f.map(x => x.check), ['raw-token']);
    assert.match(f[0].detail, /missing-space-x/);
});

// ---- rules -----------------------------------------------------------------------------
test('rawTokenIds: each markup or notation problem is named, clean maths is not', () => {
    assert.deepEqual(rawTokenIds('6×4 m'), ['missing-space-x']);
    assert.deepEqual(rawTokenIds('6 × 4 m'), []);
    assert.deepEqual(rawTokenIds('Solve for Q_1'), ['raw-subscript']);
    assert.deepEqual(rawTokenIds('a {{concept:mean}} here'), ['cue-markup']);
    assert.deepEqual(rawTokenIds('use \\frac{1}{2}'), ['latex-leak']);
    assert.deepEqual(rawTokenIds('x + 0 = 4'), ['plus-zero']);
    assert.deepEqual(rawTokenIds('x + 0.5 = 4'), []);
});

test('centNoteProblem: "nearest cent" needs a currency, and not on yen, pounds or exact statistics', () => {
    const q = (clue, answerDisplay = '12') => ({ clue, answerDisplay });
    assert.equal(centNoteProblem(q('Find the total, to the nearest cent.')), 'no currency');
    assert.equal(centNoteProblem(q('Pay \\$40 for 3, to the nearest cent.')), null);
    assert.equal(centNoteProblem(q('Convert \\$520 to yen, to the nearest cent.', '¥520')), 'non-cent currency');
    assert.equal(centNoteProblem(q('Find the median cost of \\$3 items, to the nearest cent.')), 'exact statistic');
    assert.equal(centNoteProblem(q('Find the mean of 4, 5 and 6.', '5')), null, 'no note, nothing to check');
});

test('triangleProblem: each side must be shorter than the other two together', () => {
    assert.match(triangleProblem({ type: 'general-triangle', sides: { a: 2, b: 3, c: 6 } }), /inequality/);
    assert.equal(triangleProblem({ type: 'general-triangle', sides: { a: 3, b: 4, c: 5 } }), null);
    assert.equal(triangleProblem({ type: 'general-triangle', sides: { a: 5, b: 6, c: 7 }, missing: 'b' }), null);
    assert.match(triangleProblem({ type: 'right-triangle', a: 5, b: 12, c: 5 }), /hypotenuse/);
    assert.equal(triangleProblem({ type: 'right-triangle', a: 3, b: 4, c: 5 }), null);
    assert.equal(triangleProblem({ type: 'circle', r: 3 }), null);
});

test('shapeKey: digits are wildcarded, so the same template with new numbers is one shape', () => {
    assert.equal(shapeKey('Find 12 of $3x$ and 4.5 more'), 'Find # of $#x$ and # more');
    assert.equal(shapeKey('Find 2 of $3x$'), shapeKey('Find 9 of $7x$'));
});

// ---- sets and text ---------------------------------------------------------------------
test('setFindings: duplicate templates, a bad cent note and a bad triangle are reported per set', () => {
    const sets = {
        easy: [
            { clue: 'Express $12$ as a product of primes.', answerDisplay: '2^2 × 3', difficulty: 'Easy' },
            { clue: 'Express $30$ as a product of primes.', answerDisplay: '2 × 3 × 5', difficulty: 'Easy' },
        ],
        medium: [{ clue: 'Find the total, to the nearest cent.', answerDisplay: '12', difficulty: 'Medium' }],
        hard: [{ clue: 'Triangle sides.', answerDisplay: '', difficulty: 'Hard', diagram: { type: 'general-triangle', sides: { a: 2, b: 3, c: 6 } } }],
    };
    const checks = setFindings(sets).map(f => f.check).sort();
    for (const c of ['duplicate-template', 'nearest-cent', 'triangle']) assert.ok(checks.includes(c), `${c} not reported: ${checks}`);
});

test('setFindings: the preview draws no cue at Hard, and no concept cue at Medium', () => {
    const cue = 'Find the {{concept:mean}} of $3$, {{constraint:to 2 d.p.}}.';
    assert.deepEqual(setFindings({ easy: [], medium: [], hard: [{ clue: cue, difficulty: 'Hard', answerDisplay: '' }] }), []);
    assert.deepEqual(setFindings({ easy: [], medium: [{ clue: cue, difficulty: 'Medium', answerDisplay: '' }], hard: [] }), []);
});

test('truncationFindings: an ellipsis the source never wrote means the PDF cut text short', () => {
    const pages = [{ text: ['worked…'] }];
    assert.deepEqual(truncationFindings(pages, [{ easy: [{ clue: 'x', worked: 'a' }], medium: [], hard: [] }]).map(f => f.check), ['truncated-text']);
    assert.deepEqual(truncationFindings(pages, [{ easy: [{ clue: 'x', worked: 'a…' }], medium: [], hard: [] }]), []);
    assert.deepEqual(truncationFindings([{ text: ['plain'] }], []), []);
});

test('truncationFindings: a "…" the maths printed from \\ldots in the source is not a cut', () => {
    const pages = [{ text: ['2, 4, 6, 8, …'] }];
    assert.deepEqual(truncationFindings(pages, [{ easy: [{ clue: 'Continue $2, 4, 6, 8, \\ldots$' }], medium: [], hard: [] }]), []);
    assert.deepEqual(truncationFindings(pages, [{ easy: [{ clue: 'Continue the pattern.', worked: 'Add 2.' }], medium: [], hard: [] }]).map(f => f.check), ['truncated-text']);
});

// ---- grammar and format (testing skill, Stage 2) ----------------------------------
test('articleProblem: "a" before a vowel-sound number is flagged, "an" and other numbers are not', () => {
    assert.match(articleProblem('Find a $8$ cm side.'), /should be "an/);
    assert.match(articleProblem('Write a $11$ term sum.'), /should be "an/);
    assert.match(articleProblem('A tank holds a $800$ L load.'), /should be "an/);
    assert.equal(articleProblem('Find an $8$ cm side.'), null);
    assert.equal(articleProblem('Find a $12$ cm side.'), null);
    assert.equal(articleProblem('A $180$ km trip is 1 800 m longer.'), null, '1800 is not 18 or 80');
});

test('splitDelimiterProblem: an unpaired $ or a $ inside a number is flagged; escaped currency is not', () => {
    assert.match(splitDelimiterProblem('Find $x + 2 = 5.'), /unpaired/);
    assert.match(splitDelimiterProblem('A tank holds 60$,000\\text{ m}^2$ of water.'), /inside a number/);
    assert.equal(splitDelimiterProblem('Decrease $\\$560$ by $\\frac{5}{7}$.'), null);
    assert.equal(splitDelimiterProblem('Find $12 + 3$, then add $4$.'), null);
});

test('ratioShareProblem: every part of a sharing ratio is checked, not just the first two', () => {
    const q = (clue, answerDisplay = '') => ({ clue, answerDisplay });
    // Simplest form with unequal parts: fine, including 1 : 1 : 3 (the first two parts match).
    assert.equal(ratioShareProblem(q('Divide $240$ points in the ratio $1 : 1 : 3$.')), null);
    assert.equal(ratioShareProblem(q('Share $120$ stickers in the ratio $1 : 2 : 5$.', '$15$, $30$ and $75$')), null);
    // Not in simplest form: the common factor is 2, 4 or 8.
    assert.match(ratioShareProblem(q('Divide $60$ cards in the ratio $2 : 4$.')), /2 : 4 is not in simplest form/);
    assert.match(ratioShareProblem(q('Share $1000$ litres in the ratio $4 : 8 : 8$.')), /4 : 8 : 8 is not in simplest form/);
    // Equal parts are not a ratio question.
    assert.match(ratioShareProblem(q('Share $1000$ litres in the ratio $4 : 4$.')), /equal ratio parts 4 : 4/);
    // A colon ratio given as the answer, rather than each share.
    assert.match(ratioShareProblem(q('Share $60$ in the ratio $1 : 2$.', '$1 : 2$')), /printed as the answer/);
    // Not a sharing question: the rule does not apply.
    assert.equal(ratioShareProblem(q('Write $2 : 4$ in simplest form.')), null);
});

test('matchstickProblem: k sticks a shape, 2k − 1 for two, and the rule is T = (k − 1)n + 1', () => {
    const q = (clue, answerDisplay = '') => ({ clue, answerDisplay });
    assert.equal(matchstickProblem(q('Joined squares. 1 shape uses $4$ matchsticks and 2 use $7$ matchsticks.', 'T = 3n + 1')), null);
    assert.match(matchstickProblem(q('Joined triangles. 1 shape uses $4$ matchsticks.')), /uses 4 matchsticks, not 3/);
    assert.match(matchstickProblem(q('Joined squares. 2 use $8$ matchsticks.')), /use 8 matchsticks, not 7/);
    assert.match(matchstickProblem(q('Joined squares. 1 shape uses $4$ matchsticks.', 'T = 4n + 1')), /should be T = 3n \+ 1/);
    assert.equal(matchstickProblem(q('Count the sides of a square.')), null, 'not a matchstick question');
});

test('histogramProblem: grouped intervals are drawn without gaps, discrete counts with gaps', () => {
    const hist = (gapped, labels) => ({ type: 'histogram', gapped, bins: labels.map(label => ({ label })) });
    assert.equal(histogramProblem(hist(false, ['0–9', '10–19'])), null);
    assert.equal(histogramProblem(hist(true, ['1', '2', '3'])), null);
    assert.match(histogramProblem(hist(true, ['0–9', '10–19'])), /grouped intervals drawn as a column graph/);
    assert.match(histogramProblem(hist(false, ['1', '2', '3'])), /discrete counts drawn as a histogram/);
    assert.equal(histogramProblem({ type: 'bar' }), null, 'only histograms are checked');
});

test('formulaFindings: a Stage 4 set may not print a Stage 5 card; the current sheet is clean', () => {
    const iqr = { topic: 'Statistics', subOp: 'iqr' };
    assert.match(formulaFindings({ easy: [iqr], medium: [], hard: [] }, { stage: 'Stage 4' })[0].detail,
        /Stage 4 set prints the Stage 5 card IQR/);
    assert.deepEqual(formulaFindings({ easy: [iqr], medium: [], hard: [] }, { stage: 'Stage 5' }), []);
    // The cards that must keep their variables and wording, as they print now.
    const cards = [
        { topic: 'Ratios & Rates', subOp: 'indices-multiply' },      // index laws: m and n
        { topic: 'Linear Relationships', subOp: 'gradient-two-points' }, // gradient: x₁ x₂ y₁ y₂
        { topic: 'Linear Relationships', subOp: 'midpoint' },        // midpoint and distance
        { topic: 'Percentages', subOp: 'find-pct' },                 // (p ÷ 100) × x
        { topic: 'Statistics', subOp: 'mode-range' },                // Data Range, not "Range"
    ];
    assert.deepEqual(formulaFindings({ easy: cards, medium: [], hard: [] }, { stage: 'Stage 4' }), []);
});

test('setFindings: the grammar, ratio and matchstick rules report under their own check names', () => {
    const qs = {
        easy: [
            { clue: 'Find a $8$ cm side.', answerDisplay: '', difficulty: 'Easy' },
            { clue: 'Divide $60$ cards in the ratio $2 : 4$.', answerDisplay: '', difficulty: 'Easy' },
        ],
        medium: [],
        hard: [],
    };
    const checks = setFindings(qs, { stage: 'Stage 5' }).map(f => f.check);
    assert.ok(checks.includes('article'), `article not reported: ${checks}`);
    assert.ok(checks.includes('ratio-share'), `ratio-share not reported: ${checks}`);
});

test('setFindings: an escaped currency dollar inside maths is not read as a maths delimiter', () => {
    const at = (clue) => setFindings({ easy: [{ clue, answerDisplay: '', difficulty: 'Easy' }], medium: [], hard: [] }, { stage: 'Stage 5' })
        .filter(f => f.check === 'raw-token').map(f => f.detail);
    assert.deepEqual(at('Decrease the amount $\\$560$ by $\\frac{5}{7}$.'), []);
    assert.equal(at('Find \\frac{1}{2} of $10$.').length, 1, 'a LaTeX command outside the maths is still a leak');
});
