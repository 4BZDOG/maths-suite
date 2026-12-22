// core/aiVerify.js: the independent answer check, and what it does to a draft.
// Also the on-screen draft flag (preview only). Pure and offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyAnswer, AGREES, DISAGREES, UNCHECKED } from '../core/aiVerify.js';
import { checkDraft, parseAiRequest, toWorksheetQuestion } from '../core/aiQuestions.js';
import { aiDraftFlagHtml } from '../renderers/problemSet.js';
import { SUB_OPS } from '../generators/subOps.js';

const v = (clue, answer) => verifyAnswer(clue, answer);

test('verifyAnswer: a plain calculation agrees with the right answer and disagrees with a wrong one', () => {
    assert.equal(v('Calculate $-5 + 9$.', '4'), AGREES);
    assert.equal(v('Calculate $3 \\times 7$ and write the answer.', '21'), AGREES);
    assert.equal(v('Calculate $3 \\times 7$ and write the answer.', '22'), DISAGREES);
    assert.equal(v('Calculate $10 - 4 \\div 2$.', '8'), AGREES, 'division before subtraction');
    assert.equal(v('Calculate $10 - 4 \\div 2$.', '3'), DISAGREES);
});

test('verifyAnswer: brackets, powers and the unary minus follow the usual order', () => {
    assert.equal(v('Calculate $2 \\times (3 + 4)^2$.', '98'), AGREES);
    assert.equal(v('Calculate $-3^2$.', '-9'), AGREES, 'the power binds before the minus');
    assert.equal(v('Calculate $-3^2$.', '9'), DISAGREES);
    assert.equal(v('Calculate $2(3 + 4)$.', '14'), AGREES, 'implicit multiplication');
});

test('verifyAnswer: fractions and decimals compare as exact values', () => {
    assert.equal(v('Calculate $\\frac{3}{4} + \\frac{1}{2}$. Give your answer as a fraction in simplest form.', '5/4'), AGREES);
    assert.equal(v('Calculate $\\dfrac{1}{2} \\times \\dfrac{2}{3}$.', '\\frac{1}{3}'), AGREES);
    assert.equal(v('Calculate $1 \\div 4$.', '0.25'), AGREES, 'a decimal answer to a terminating value');
    assert.equal(v('Calculate $1.5 \\times 4$.', '6'), AGREES);
    assert.equal(v('Find $12 \\div 5$.', '2.4'), AGREES);
    assert.equal(v('Find $12 \\div 5$.', '2.5'), DISAGREES);
});

test('verifyAnswer: a unit or a $-wrapped answer is read as its number', () => {
    assert.equal(v('Calculate $-5 + 9$.', '$4$'), AGREES);
    // A unit in the stem is outside the calculation words, so the clue is left unchecked.
    assert.equal(v('Calculate $3 \\times 4$ cm².', '12 cm²'), UNCHECKED);
});

test('verifyAnswer: a linear equation is solved and compared', () => {
    assert.equal(v('Solve $2x + 3 = 11$ for $x$.', 'x = 4'), AGREES);
    assert.equal(v('Solve $2x + 3 = 11$.', '4'), AGREES);
    assert.equal(v('Solve $2x + 3 = 11$.', 'x = 5'), DISAGREES);
    assert.equal(v('Solve $3x - 4 = 2x + 7$.', '11'), AGREES, 'unknowns on both sides');
});

test('verifyAnswer: a rounded answer to a non-terminating value is left unchecked, not dropped', () => {
    assert.equal(v('Calculate $1 \\div 3$.', '0.33'), UNCHECKED);
    assert.equal(v('Calculate $3 \\times 4$ to 2 decimal places.', '12'), UNCHECKED);
    assert.equal(v('Calculate $12 \\div 5$, correct to the nearest whole number.', '2'), UNCHECKED);
});

test('verifyAnswer: clues it cannot read exactly are unchecked', () => {
    assert.equal(v('Calculate $\\frac{3}{4}$ of 20.', '15'), UNCHECKED, 'of changes the calculation');
    assert.equal(v('Calculate $3 \\times 4$ and add 2.', '14'), UNCHECKED, 'a number in the stem');
    assert.equal(v('Calculate $12 \\div 0$.', '5'), UNCHECKED, 'division by zero');
    assert.equal(v('Calculate $2x + 3$.', '3'), UNCHECKED, 'no equation to solve');
    assert.equal(v('Solve $x^2 = 4$.', 'x = 2'), UNCHECKED, 'not linear');
    assert.equal(v('Solve $2x + 3 = 11$ and $x$ is positive.', '4'), UNCHECKED, 'a second idea in the stem');
    assert.equal(v('Calculate $3 + 4$ or $5$.', '7'), UNCHECKED, 'two maths spans');
    assert.equal(v('Calculate $1 + 1$.', '2, 3'), UNCHECKED, 'several answers');
    assert.equal(v('Which is larger, $-3$ or $2$?\n(A) $-3$\n(B) $2$', '2'), UNCHECKED, 'not a calculation');
});

// ---- The draft check -----------------------------------------------

const op = SUB_OPS.Integers.find(o => o.key === 'add');
const request = parseAiRequest({
    stage: 'Stage 4', difficulty: 'Medium', count: 3,
    subOps: [{ topic: 'Integers', key: op.key }],
}).request;
const draft = over => ({
    ref: request.ops[0].ref,
    clue: 'Calculate $-4 + 9$.',
    answer: '5',
    answerDisplay: '5',
    worked: '$-4 + 9 = 5$',
    ...over,
});

test('checkDraft: a wrong calculated answer is dropped with answer_disagrees', () => {
    const r = checkDraft(draft({ answer: '6', worked: '$-4 + 9 = 6$' }), request);
    assert.deepEqual(r, { ok: false, code: 'answer_disagrees' });
});

test('checkDraft: a right calculated answer is kept and marked checked', () => {
    const r = checkDraft(draft(), request);
    assert.equal(r.ok, true);
    assert.equal(r.draft.checked, true);
});

test('checkDraft: a draft the check cannot read is kept and marked unchecked', () => {
    const r = checkDraft(draft({ clue: 'Calculate $\\frac{3}{4}$ of 20.', answer: '15', worked: '$\\frac{1}{4} \\times 20 = 5$ and $3 \\times 5 = 15$' }), request);
    assert.equal(r.ok, true);
    assert.equal(r.draft.checked, false);
});

test('toWorksheetQuestion carries the checked flag into the worksheet shape', () => {
    const checked = toWorksheetQuestion(checkDraft(draft(), request).draft, request);
    assert.equal(checked.checked, true);
    assert.equal(checked.source, 'ai');
    const unchecked = toWorksheetQuestion({ ...checkDraft(draft(), request).draft, checked: false }, request);
    assert.equal(unchecked.checked, false);
});

// ---- The on-screen flag --------------------------------------------

test('aiDraftFlagHtml: only drafted questions get a flag, and it says whether the maths was checked', () => {
    assert.equal(aiDraftFlagHtml({ source: undefined, checked: true }), '', 'a generated question has no flag');
    assert.match(aiDraftFlagHtml({ source: 'ai', checked: true }), /AI draft: maths checked/);
    assert.match(aiDraftFlagHtml({ source: 'ai', checked: false }), /maths not checked/);
});

test('aiDraftFlagHtml: the flag text is escaped', () => {
    // The text is fixed, but the wrapper must always be a plain note element.
    const html = aiDraftFlagHtml({ source: 'ai', checked: false });
    assert.match(html, /^<div class="problem-ai-flag" role="note">/);
    assert.ok(!html.includes('<script'));
});

test('the printed sheet hides the AI draft flag', () => {
    const css = readFileSync(new URL('../puzzle-suite.css', import.meta.url), 'utf8');
    const print = css.match(/@media print \{[^}]*\.problem-ai-flag \{ display: none !important; \}/);
    assert.ok(print, 'an @media print rule hides .problem-ai-flag');
});
