// =============================================================
// test/pdf-layout-spacing.test.mjs — spacing rules for the clue layout.
//
// Pure checks on the stacking geometry the PDF measurement and drawing share
// (pdf/pdfExport.js layoutClueStack, pdf/pdfHelpers.js fracGeometry), plus the
// noWorking pass-through and the preview's multiple-choice markup. No jsPDF.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutClueStack } from '../pdf/pdfExport.js';
import { fracGeometry } from '../pdf/pdfHelpers.js';
import { noWorkingField } from '../generators/mathsQuestionGen.js';
import { formatClue } from '../renderers/htmlUtils.js';

const L = 4.5;            // base line height at 9 pt, pScale 1

test('fraction numerator and denominator keep clear of the bar', () => {
    const g = fracGeometry(9);
    assert.ok(g.gap >= 1.5 - 1e-9, `bar clearance ${g.gap} mm`);
    // Numerator ink reaches above the clue baseline by barUp + gap + ink.
    assert.ok(g.above > g.barUp + g.gap + 1.9, `numerator ink above ${g.above}`);
    // Denominator baseline sits a full gap below the bar, plus its ink.
    assert.ok(g.denBase >= g.gap + 1.9, `denominator baseline ${g.denBase}`);
    assert.ok(g.below > g.denBase - g.barUp, 'denominator descenders are reserved');
});

test('fraction clearances scale with the clue font size', () => {
    const small = fracGeometry(9), big = fracGeometry(18);
    assert.ok(big.gap > small.gap * 1.9 && big.gap < small.gap * 2.1);
    assert.ok(big.above > small.above * 1.9);
});

test('a stacked fraction line after prose starts below the prose ink', () => {
    // "Simplify the expression:" then a fraction on the next line.
    const { bases, end } = layoutClueStack([{ lines: 1 }, { frac: true }], 1);
    const fracAbove = fracGeometry(9).above;
    const proseBelow = 1.5;                       // CLUE_BELOW_MM at pScale 1
    assert.ok(bases[1] - fracAbove >= bases[0] + proseBelow, 'numerator clears the line above');
    assert.ok(end >= bases[1] + fracGeometry(9).below - 1e-9);
});

test('plain lines keep the ordinary 4.5 mm pitch', () => {
    const { bases } = layoutClueStack([{ lines: 1 }, { lines: 1 }, { lines: 2 }, { lines: 1 }], 1);
    assert.deepEqual(bases.map(b => Math.round(b * 1000) / 1000), [0, L, 2 * L, 4 * L]);
});

test('multiple-choice option rows sit 1.4 line heights apart', () => {
    const optPitch = 1.4 * L;
    const { bases } = layoutClueStack([
        { lines: 2 },                                       // stem
        { lines: 1, minPitch: optPitch, gapBefore: 1.5 },   // A/B row
        { lines: 1, minPitch: optPitch },                   // C/D row
    ], 1);
    assert.ok(Math.abs((bases[2] - bases[1]) - optPitch) < 1e-9, 'option pitch is 1.4 L');
    // Clear gap between the stem and the first option, beyond the option pitch.
    assert.ok(bases[1] - bases[0] >= L + 1.5 - 1e-9);
});

test('a stacked fraction option row is spaced clear of the row above', () => {
    const { bases } = layoutClueStack([
        { lines: 1 },
        { frac: true, minPitch: 1.4 * L },
        { lines: 1, minPitch: 1.4 * L },
    ], 1);
    assert.ok(bases[1] - fracGeometry(9).above >= bases[0] + 1.5, 'fraction row clears the stem');
    assert.ok(bases[2] - bases[1] >= 1.4 * L - 1e-9);
});

test('layout end is the bottom of the last line ink', () => {
    const plain = layoutClueStack([{ lines: 3 }], 1);
    assert.ok(Math.abs(plain.end - (2 * L + 1.5)) < 1e-9);
    const frac = layoutClueStack([{ lines: 1 }, { frac: true }], 1);
    assert.ok(Math.abs(frac.end - (frac.bases[1] + fracGeometry(9).below)) < 1e-9);
});

test('noWorking is carried through the dispatcher field helper', () => {
    assert.deepEqual(noWorkingField({ noWorking: true, clue: 'x' }), { noWorking: true });
    assert.deepEqual(noWorkingField({ clue: 'x' }), {});
    assert.deepEqual(noWorkingField({ noWorking: false }), {});
});

test('preview marks multiple-choice options as a grid or a list', () => {
    const stem = 'Which is largest?';
    const opts = '\n(A) $1$\n(B) $2$\n(C) $3$\n(D) $4$';
    assert.match(formatClue(stem + opts), /clue-options--grid/);
    const longOpts = '\n(A) an option that is much longer than eighteen characters\n(B) $2$\n(C) $3$\n(D) $4$';
    assert.match(formatClue(stem + longOpts), /clue-options--list/);
    assert.doesNotMatch(formatClue(stem + longOpts, { mcqGrid: false }), /clue-options/);
});
