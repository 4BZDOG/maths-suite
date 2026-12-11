// =============================================================
// test/clue-flow.test.mjs — the Working label never sits on the clue's last line.
//
// The clue is planned from a measure of its lines, and drawn with its own wrap.
// Where the two disagreed (a long list in $…$ is one unbreakable unit when drawn,
// but breaks inside when measured), the drawn clue ran one line past its plan and
// the Working label printed on top of it. The clue now flows from the lines it
// actually drew, so the label sits below them.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { state } from '../core/state.js';
import { createExportDoc, drawExportSync } from '../pdf/pdfExport.js';

// One question whose clue wraps one line further when drawn than when measured.
const CLUE = 'Identify the mode of these shoe sizes: $15, 39, 15, 3, 36, 30, 14, 11, 24, 15, 26$, then calculate the range.';

test('a clue that wraps further than measured keeps its Working label clear', () => {
    const saved = { selectedTopics: state.selectedTopics, selectedSubOps: state.selectedSubOps,
        stage: state.stage, includePath: state.includePath, generatedSets: state.generatedSets, settings: state.settings };
    try {
        state.selectedTopics = { Statistics: true };
        state.selectedSubOps = {};
        state.stage = 'Stage 4';
        state.includePath = false;
        state.questionsPerSet = 1;
        state.generatedSets = { easy: [], medium: [], hard: [] };
        state.settings = { ...structuredClone(saved.settings), paperSize: 'a4', cols: 2, showFormulaSheet: false,
            blankPageMode: 'off', opts: { easy: false, medium: false, hard: true, key: false }, pageOrder: ['hard'] };

        const doc = createExportDoc(jsPDF, state.settings);
        const drawn = [];
        const origText = doc.text.bind(doc);
        doc.text = (t, x, y, ...rest) => {
            drawn.push({ text: Array.isArray(t) ? t.join(' ') : String(t), x, y });
            return origText(t, x, y, ...rest);
        };
        const question = { id: 'q', topic: 'Statistics', difficulty: 'Hard', clue: CLUE,
            answer: '13', answerDisplay: '$13$', notes: 'Statistics', subOp: 'mode-range', worked: 'Range $= 39 - 3 = 36$', diagram: null };
        drawExportSync(doc, { count: 1, exportBase: 9, title: 'Clue flow', sub: 'x',
            makeSets: () => ({ easy: [], medium: [], hard: [question] }) });

        const clueLastY = Math.max(...drawn.filter(d => /range/.test(d.text)).map(d => d.y));
        const workingY = Math.min(...drawn.filter(d => d.text === 'Working').map(d => d.y));
        assert.ok(Number.isFinite(clueLastY) && Number.isFinite(workingY), 'clue and Working label were drawn');
        assert.ok(workingY - clueLastY >= 4, `Working label ${workingY - clueLastY} mm below the clue's last line (need at least 4 mm)`);
    } finally {
        Object.assign(state, saved);
    }
});
