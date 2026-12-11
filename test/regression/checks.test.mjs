// =============================================================
// test/regression/checks.test.mjs — each detector fires on a known defect and stays
// quiet on the right output. The sweep only means something if these hold.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { geometryFindings, pageFindings, setFindings, truncationFindings } from './checks.mjs';
import { centNoteProblem, rawTokenIds, shapeKey, triangleProblem } from './rules.mjs';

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
