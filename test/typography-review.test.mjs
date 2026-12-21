// =============================================================
// test/typography-review.test.mjs — print typography from the worksheet review:
// trig spacing in the PDF, map scales "1 : 50 000", commas kept when worked steps share a
// row, and trig side pronumerals that cannot be read as h(yp), b(ase), o(pp) or a(dj).
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latexToText } from '../pdf/pdfHelpers.js';
import { workedSegments, packWorkedRows, workedRowsForLines } from '../core/worked.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';

test('PDF text sets trig functions apart from a coefficient and a Greek argument', () => {
    assert.equal(latexToText('$h = 38\\sin(33°33′)$'), 'h = 38 sin(33°33′)');
    assert.equal(latexToText('$72\\tan 50°$'), '72 tan 50°');
    assert.equal(latexToText('$\\sin\\theta = \\frac{a}{b}$'), 'sin θ = a/b');
    assert.equal(latexToText('$\\tan(\\theta)$'), 'tan(θ)');
    assert.equal(latexToText('$\\cos^{-1}(0.5)$'), 'cos⁻¹(0.5)');
});

test('worked steps that share a row keep the comma between statements', () => {
    const segs = workedSegments('$Q_1 = 8,\\; Q_3 = 17,\\; \\text{IQR} = 17 - 8 = 9$');
    const one = packWorkedRows(segs, 999, t => t.length, t => [t], { maxRows: 1 })[0];
    assert.match(one, /Q_3 = 17,\$ \$\\text\{IQR\}/, one);
    for (const row of workedRowsForLines(segs, 1)) assert.doesNotMatch(row, /17\$ \$\\text/, row);
});

function many(opts, seeds = 40) {
    const out = [];
    for (let s = 1; s <= seeds; s++) out.push(...generateMathsQuestions({ count: 12, seed: s * 613, includePath: true, ...opts }));
    return out;
}

test('map scales are written 1 : n with thin-spaced thousands', () => {
    const qs = many({ subTopic: 'Properties of Geometrical Figures', difficulty: 'All', stage: 'Stage 5' }).filter(q => /scale/.test(q.clue) && /map/.test(q.clue));
    assert.ok(qs.length > 0);
    for (const q of qs) {
        assert.doesNotMatch(q.clue, /1:\d|1:n/, q.clue);
        assert.doesNotMatch(String(q.answerDisplay), /1:\d/, q.answerDisplay);
    }
});

test('trig side pronumerals are never h, b, o or a, and = has spaces after an angle', () => {
    const qs = many({ subTopic: 'Trigonometry', difficulty: 'Medium', stage: 'Stage 5' }, 60);
    for (const q of qs) {
        assert.doesNotMatch(q.clue, /°=/, q.clue);
        const m = /the sides are labelled \$(\w)\$, \$(\w)\$ and \$(\w)\$/.exec(q.clue);
        if (m) for (const l of m.slice(1)) assert.ok(!['h', 'b', 'o', 'a'].includes(l), q.clue);
    }
});
