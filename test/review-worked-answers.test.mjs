// =============================================================
// test/review-worked-answers.test.mjs — fixes from the review of the Stage 4 and
// Stage 5 worksheets with Worked Answers pages (dropped ×, units, prompts, hints).
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { drawFractionClue, latexToText } from '../pdf/pdfHelpers.js';
import { bracketCompoundUnit, fitFractionVerb } from '../generators/engine/postprocess.js';
import { hintForClue } from '../generators/formulaHints.js';

const ALL_ON = { easy: true, medium: true, hard: true };

function many(opts, seeds = 40, count = 12) {
    const out = [];
    for (let s = 1; s <= seeds; s++) out.push(...generateMathsQuestions({ count, seed: s * 977, includePath: true, ...opts }));
    return out;
}

// Every string a stacked-fraction clue draws, joined in order.
function drawnText(clue) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const seen = [];
    const orig = doc.text.bind(doc);
    doc.text = (t, ...rest) => { seen.push(Array.isArray(t) ? t.join(' ') : String(t)); return orig(t, ...rest); };
    drawFractionClue(doc, clue, 10, 20, { fontSizePt: 9 });
    return seen.join('');
}

test('a × between or beside stacked fractions is drawn', () => {
    for (const clue of ['Compute: $\\frac{1}{3} \\times 5$.', 'Calculate: $12 \\times \\frac{3}{4}$.',
        'Work out: $\\frac{1}{2} \\times \\frac{1}{2}$.', 'Evaluate: $\\frac{2}{9} \\times \\frac{3}{5}$.']) {
        assert.match(drawnText(clue), /×/, clue);
    }
    // A lone \times, or one that starts a maths run, keeps its sign in plain text too.
    assert.equal(latexToText('the value $\\times$ frequency'), 'the value × frequency');
    assert.match(latexToText('then $\\times m^{3}$'), /×/);
});

test('an amount with a sum or difference is bracketed before its unit', () => {
    assert.equal(bracketCompoundUnit('$350 - 5\\pi\\text{ cm}^3$'), '$(350 - 5\\pi)\\text{ cm}^3$');
    assert.equal(bracketCompoundUnit('$-5\\text{ cm}$'), '$-5\\text{ cm}$');
    assert.equal(bracketCompoundUnit('$12\\pi\\text{ cm}$'), '$12\\pi\\text{ cm}$');
    assert.equal(bracketCompoundUnit('$4.61 \\times 10^{3}\\text{ s}$'), '$4.61 \\times 10^{3}\\text{ s}$');
    const qs = many({ subTopic: 'Volume', difficulty: 'Medium', stage: 'Stage 5' }).filter(q => /hole/.test(q.clue) && /in terms of/.test(q.clue));
    assert.ok(qs.length > 0);
    assert.ok(qs.some(q => / - /.test(q.answerDisplay)));
    for (const q of qs.filter(x => / - /.test(x.answerDisplay))) assert.match(q.answerDisplay, /^\$\(.+\)\\text\{ cm\}\^3\$$/, q.answerDisplay);
});

test('"single fraction" is asked only when the answer is a fraction', () => {
    assert.equal(fitFractionVerb('Write as a single fraction:\n$\\frac{24b - 20y}{4}$', '$6b - 5y$'), 'Simplify:\n$\\frac{24b - 20y}{4}$');
    assert.equal(fitFractionVerb('Write as a single fraction:\n$\\frac{x}{2} + \\frac{x}{3}$', '$\\frac{5x}{6}$'), 'Write as a single fraction:\n$\\frac{x}{2} + \\frac{x}{3}$');
    for (const q of many({ subTopic: 'Algebra', difficulty: 'All', stage: 'Stage 5' })) {
        if (/single fraction/.test(q.clue.split('\n')[0]) && !/positive indices/.test(q.clue)) {
            assert.match(q.answerDisplay, /\\[dt]?frac|\//, `${q.clue} → ${q.answerDisplay}`);
        }
    }
});

test('a perimeter answer takes the unit its clue gives', () => {
    const qs = many({ subTopic: 'Length', difficulty: 'Easy', stage: 'Stage 4' }, 80).filter(q => /^A rectangular|with sides of/.test(q.clue));
    assert.ok(qs.some(q => /table/.test(q.clue)) && qs.some(q => /garden/.test(q.clue)), 'both units turn up');
    for (const q of qs) {
        const unit = /(?:text\{ |\$ )(cm|mm|m)\b/.exec(q.clue)[1];
        assert.match(String(q.answerDisplay), new RegExp(` ${unit}\\}?\\$?$`), q.clue);
    }
});

test('volume hints match what the clue gives', () => {
    assert.match(hintForClue('Volume', 'cylinder', 'A cylinder has a base area of $22\\text{ cm}^2$').text, /V = Ah/);
    assert.match(hintForClue('Volume', 'prism', 'Find the volume of a rectangular prism $6\\text{ cm} \\times 2\\text{ cm}$').text, /l \\times w \\times h/);
    assert.equal(hintForClue('Volume', 'cylinder', 'A cylinder has radius $4\\text{ cm}$'), null);
    const qs = many({ subTopic: 'Volume', difficulty: 'Easy', stage: 'Stage 4', showFormulas: { volume: ALL_ON } });
    for (const q of qs) {
        if (/base area/.test(q.clue)) assert.doesNotMatch(q.clue, /\\pi r\^2 h/, q.clue);
    }
});

test('time-zone "explain the error" questions give the time difference', () => {
    const qs = many({ subTopic: 'Time', difficulty: 'Hard', stage: 'Stage 4' }, 80).filter(q => /Explain/.test(q.clue) && /Sydney|Perth|Adelaide|Darwin/.test(q.clue));
    assert.ok(qs.length > 0);
    for (const q of qs) {
        assert.match(q.clue, /is \$\d+\$ (?:minutes|hours?) (?:ahead of|behind)/, q.clue);
        assert.match(q.answerDisplay, /\((?:add|subtract) \d+ min/, q.answerDisplay);
    }
});

test('index working shows both factors of the last product', () => {
    const qs = many({ subTopic: 'Algebraic Indices', difficulty: 'Hard', stage: 'Stage 5' }, 80).filter(q => /then \$/.test(q.worked || '') && /\)\^\{\d+\}/.test(q.worked));
    assert.ok(qs.length > 0);
    for (const q of qs) assert.doesNotMatch(q.worked, /then \$\\times/, q.worked);
});
