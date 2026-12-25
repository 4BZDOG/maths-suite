// =============================================================
// test/regression/rules-open.test.mjs — the detectors for the testing skill's open items.
// Each one fires on a known defect and stays quiet on the right output.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    cueProblem, decimalMismatchProblem, factorisationProblem, lShapeProblem, precisionProblem,
    ropePieceProblem, workingProblem,
} from './rules.mjs';

test('lShapeProblem: six sides must split into a horizontal and a vertical L, and the perimeter is their sum', () => {
    const clue = (sides) => `An L-shaped garden has sides of length $${sides}\\text{ m}$. Find its perimeter.`;
    assert.equal(lShapeProblem(clue('8, 2, 3, 4, 5, 6'), '$28\\text{ m}$'), null);
    assert.match(lShapeProblem(clue('8, 2, 3, 4, 5, 7'), '$29\\text{ m}$'), /do not split into an L/);
    assert.match(lShapeProblem(clue('8, 2, 3, 4, 5, 6'), '$30\\text{ m}$'), /is not the sum/);
    assert.equal(lShapeProblem('Find the area of a rectangle.', '$4$'), null, 'not an L-shape question');
});

test('ropePieceProblem: a piece must be shorter than its rope, and each share of a cut rope too', () => {
    assert.equal(ropePieceProblem('A rope $24.8$ m is cut into pieces of $0.8$ m. How many pieces?', '31'), null);
    assert.match(ropePieceProblem('A rope $\\frac{1}{6}$ m long is cut into full pieces of $\\frac{1}{6}$ m.', '1'), /not shorter/);
    assert.equal(ropePieceProblem('A rope $\\frac{3}{5}$ m long is cut into full pieces of $\\frac{1}{6}$ m.', '3'), null);
    assert.equal(ropePieceProblem('A rope $120$ cm long is cut into three pieces in the ratio $5 : 4 : 1$. Find the length of each piece.', '$60$, $48$ and $12$ cm'), null);
    assert.match(ropePieceProblem('A rope $120$ cm long is cut into two pieces. Find the length of each piece.', '$130$ and $-10$ cm'), /not shorter/);
});

test('decimalMismatchProblem: the working must keep the places the bold answer shows', () => {
    assert.match(decimalMismatchProblem('$87.50', '$\\$70 \\times 1.25 = \\$87.5$'), /working ends 87\.5 but the answer is 87\.50/);
    assert.equal(decimalMismatchProblem('$21.20 mm²', '$A = 21.20$ mm²'), null);
    assert.equal(decimalMismatchProblem('$10.5$', '$3.5 \\times 3 = 10.5$'), null);
});

test('precisionProblem: no decimal places for an exact whole number; a rounded answer shows the places asked', () => {
    assert.match(precisionProblem('Give your answer correct to $1$ decimal place.', '$2$ days', '$\\frac{18}{9} = 2$ days'), /exact answer is 2/);
    assert.match(precisionProblem('Give your answer correct to $1$ decimal place.', '$87\\text{ km}$', '$\\sqrt{7565} \\approx 87$ km'), /shows fewer/);
    assert.equal(precisionProblem('Give your answer correct to $1$ decimal place.', '$87.0\\text{ km}$', '$\\sqrt{7565} \\approx 87.0$ km'), null);
    assert.equal(precisionProblem('Find the area.', '$12$', '$3 \\times 4 = 12$'), null, 'no precision asked');
});

test('factorisationProblem: no bracket keeps a common factor; coordinates are not brackets', () => {
    assert.match(factorisationProblem('$(3x - 6)(y + 6)$'), /common factor 3/);
    assert.equal(factorisationProblem('$3(x - 2)(y + 6)$'), null);
    assert.equal(factorisationProblem('$(x - 3)^2$'), null);
    assert.equal(factorisationProblem('Vertex $(5, -5)$'), null);
    assert.equal(factorisationProblem('$(18 - 2x)$ cm'), null, 'a length in brackets, with its unit');
    assert.equal(factorisationProblem('$(180 - 4a)$°'), null, 'an angle in brackets');
    assert.match(factorisationProblem('$3(18 - 2x)$ cm'), /common factor 2/);
});

test('workingProblem: repeated values, double minus, broken circle formula and raw placeholders are caught', () => {
    assert.match(workingProblem('Solve.', '$(x - 3)^2 = 9  = 9 \\Rightarrow x = 0, 6$'), /repeated value/);
    assert.match(workingProblem('Solve.', '$x = --10 / 2$'), /double minus/);
    assert.match(workingProblem('Find the area.', '$A = \\pi ((D)2)^2$'), /broken circle/);
    assert.match(workingProblem('Use pi = 3.14 in your working.', '$A = 12$'), /typed as the word "pi"/);
    assert.match(workingProblem('Find x.', 'Use x1 for the first value.'), /raw placeholder/);
    assert.equal(workingProblem('Find the area of the circle.', '$A = \\pi r^2 = 12.56$'), null);
});

test('cueProblem: at most two cue tags, each four words or fewer', () => {
    assert.match(cueProblem('A {{concept:area}} and {{concept:width}} and {{constraint:exact}}.'), /3 cue tags/);
    assert.match(cueProblem('Find the {{concept:the very long cue words here}}.'), /four words/);
    assert.equal(cueProblem('Find the {{concept:area}} of a {{constraint:square}}.'), null);
});
