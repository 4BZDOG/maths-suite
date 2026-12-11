// =============================================================
// test/batch-repeats.test.mjs — a batch export never prints blank sets.
//
// Sets 2..N of a batch are built with the maths already printed by earlier sets
// (avoidKeys). On a narrow selection (a Stage 4 review skill on its own) that pool
// used to run out after set 1, so every later set came back with no questions:
// blank band pages, no answer key. Avoidance is now a preference: a repeat across
// sets is allowed when the pool runs short, but never twice on one page.
// =============================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { repeatKey } from '../generators/repeatKey.js';
import { state } from '../core/state.js';
import { jsPDF } from 'jspdf';
import { createExportDoc, drawExportSync } from '../pdf/pdfExport.js';

const DIFFS = ['Easy', 'Medium', 'Hard'];
const keyOf = (q) => repeatKey({ clue: q.clue, answer: q.answer, answerDisplay: q.answerDisplay, diagram: q.diagram });

// Stage 4 review ops: the ones offered in Stage 5 only when ticked.
function reviewOps(topic) {
    return SUB_OPS[topic].filter(o => o.stages?.join() === 'Stage 4').map(o => o.key);
}

test('a batch of sets over a one-skill pool keeps filling every page', () => {
    const topic = 'Area';
    const subOpsFilter = { [topic]: reviewOps(topic) };
    assert.ok(subOpsFilter[topic].length > 0, 'Area has a Stage 4 review op');

    const printed = new Set();
    for (let set = 0; set < 4; set++) {
        for (let d = 0; d < DIFFS.length; d++) {
            const qs = generateMathsQuestions({
                subTopics: [topic], subOpsFilter, difficulty: DIFFS[d], count: 30,
                seed: 777 + set * 1_000_000 + d, stage: 'Stage 5', includePath: false,
                avoidKeys: printed,
            });
            // A page of 8+ questions: the pool is far smaller than the page count, so
            // this used to come back empty from set 2 on.
            assert.ok(qs.length >= 8, `set ${set + 1} ${DIFFS[d]}: ${qs.length} questions`);
            // Still no repeat on one page.
            const keys = qs.map(keyOf).filter(k => k != null);
            assert.equal(new Set(keys).size, keys.length, `set ${set + 1} ${DIFFS[d]} repeats a question on one page`);
            for (const k of keys) printed.add(k);
        }
    }
});

test('a batch prefers fresh questions while the pool has them', () => {
    // A wide selection has plenty of fresh maths, so set 2 should share none of set 1's.
    const topics = ['Integers', 'Fractions', 'Algebra', 'Percentages'];
    const subOpsFilter = Object.fromEntries(topics.map(t => [t, SUB_OPS[t].map(o => o.key)]));
    const first = generateMathsQuestions({ subTopics: topics, subOpsFilter, difficulty: 'Medium', count: 12, seed: 91, stage: 'Stage 4' });
    const used = new Set(first.map(keyOf).filter(k => k != null));
    const second = generateMathsQuestions({ subTopics: topics, subOpsFilter, difficulty: 'Medium', count: 12, seed: 91 + 1_000_000, stage: 'Stage 4', avoidKeys: used });
    assert.equal(second.length, 12);
    const overlap = second.filter(q => used.has(keyOf(q)));
    assert.equal(overlap.length, 0, 'fresh pool should not repeat set 1');
});

test('a Stage 4 review export prints questions on every set', () => {
    // Three review skills: the pool is small enough to exhaust within a few sets.
    const topics = ['Area', 'Linear Relationships', 'Geometry'];
    const selectedSubOps = Object.fromEntries(topics.map(t => [t, reviewOps(t)]));
    const saved = {
        selectedTopics: state.selectedTopics, selectedSubOps: state.selectedSubOps,
        stage: state.stage, includePath: state.includePath, generatedSets: state.generatedSets,
        settings: state.settings,
    };
    try {
        state.selectedTopics = Object.fromEntries(topics.map(t => [t, true]));
        state.selectedSubOps = selectedSubOps;
        state.stage = 'Stage 5';
        state.includePath = false;
        state.questionsPerSet = 1;
        state.generatedSets = { easy: [], medium: [], hard: [] };
        state.settings = {
            ...structuredClone(saved.settings),
            paperSize: 'a4', cols: 2, showFormulaSheet: false, blankPageMode: 'off',
            opts: { easy: true, medium: true, hard: true, key: true },
            pageOrder: ['easy', 'medium', 'hard', 'key'],
        };

        const doc = createExportDoc(jsPDF, state.settings);
        // Count the numbered question labels ("12.") on each page, as pdf-golden does.
        const labels = {};
        const origText = doc.text.bind(doc);
        doc.text = (t, ...rest) => {
            const page = doc.internal.getCurrentPageInfo().pageNumber;
            const s = Array.isArray(t) ? t.join(' ') : String(t);
            if (/^\d+\.$/.test(s)) labels[page] = (labels[page] || 0) + 1;
            return origText(t, ...rest);
        };

        const SETS = 6;
        drawExportSync(doc, { count: SETS, exportBase: 12345, title: 'Stage 4 review', sub: 'Stage 5 · Mixed skills' });
        const pagesPerSet = doc.getNumberOfPages() / SETS;
        assert.equal(pagesPerSet, 4, 'each set is Easy, Medium, Hard and the key');

        for (let s = 0; s < SETS; s++) {
            const first = s * pagesPerSet + 1;
            for (const band of [0, 1, 2]) {
                const page = first + band;
                // A full page holds several questions; the bug printed none. Three is well
                // clear of a blank page and well under what a page takes.
                assert.ok((labels[page] || 0) >= 3,
                    `set ${s + 1} page ${page} (${DIFFS[band]}) prints ${labels[page] || 0} questions`);
            }
        }
    } finally {
        Object.assign(state, saved);
    }
});
