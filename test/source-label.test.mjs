/**
 * Every page of a set says where it came from (stage and topics), in the page margins, and every
 * set of an export draws from the topics the outcome filter lets through.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { state, ALL_SUBTOPICS } from '../core/state.js';
import { sourceLabel, SOURCE_HEAD_CHARS, SOURCE_FOOT_CHARS } from '../core/autoTitle.js';
import { sheetContents } from '../core/selection.js';
import { getTopicsForStage } from '../core/outcomes.js';
import { createQuestionSets } from '../pdf/pdfExport.js';
import { runExport } from './_pdfHarness.mjs';

const LABEL = 'Stage 4 · Integers, fractions, ratios and rates';
const TOPICS = ['Integers', 'Fractions', 'Ratios & Rates'];
const ticks = (topics) => Object.fromEntries(topics.map(t => [t, true]));

test('the label is the stage and the topics, and a long list is counted', () => {
    assert.equal(sourceLabel({ stage: 'Stage 4', topics: TOPICS }), LABEL);
    assert.equal(sourceLabel({ stage: 'Stage 4', topics: [] }), '');
    assert.equal(sourceLabel({ stage: 'Stage 5', topics: ['Networks'], hasPath: true, hasCore: false }), 'Stage 5 Path · Networks');
    const many = { stage: 'Stage 4', topics: getTopicsForStage('Stage 4') };
    for (const max of [SOURCE_HEAD_CHARS, SOURCE_FOOT_CHARS]) {
        const label = sourceLabel(many, max);
        assert.ok(label.length <= max, `${label.length} > ${max}: ${label}`);
        const more = +/ \+ (\d+) more$/.exec(label)[1];
        assert.equal(label.split(' + ')[0].split(' · ')[1].split(', ').length + more, many.topics.length);
    }
});

test('the longest labels fit the page width in every built-in style', () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFontSize(6.5);
    for (const stage of ['Stage 4', 'Stage 5']) {
        const topics = getTopicsForStage(stage);
        for (let i = 0; i < topics.length; i++) {
            const from = { stage, topics: [...topics.slice(i), ...topics.slice(0, i)], hasPath: stage === 'Stage 5', hasCore: true };
            // Embedded fonts run up to about 20% wider than Helvetica.
            assert.ok(doc.getTextWidth(sourceLabel(from)) * 1.2 < 190);
            assert.ok(doc.getTextWidth(sourceLabel(from, SOURCE_FOOT_CHARS)) * 1.2 < 95);
        }
    }
});

test('only topics with a question on the sheet are named', () => {
    const st = { stage: 'Stage 5', includePath: false, selectedOutcomes: {}, selectedSubOps: {}, selectedTopics: ticks(['Trigonometry', 'Networks', 'Logarithms']) };
    assert.ok(!sheetContents(st).topics.includes('Logarithms'), 'a Path topic with the Path switch off');
    assert.ok(sheetContents({ ...st, includePath: true }).topics.includes('Logarithms'));
    assert.deepEqual(sheetContents({ ...st, selectedSubOps: { Trigonometry: [] } }).topics.includes('Trigonometry'), false);
});

for (const paperSize of ['a4', 'letter']) {
    test(`every page of every set carries the label, head and foot (${paperSize})`, () => {
        const opts = { easy: true, medium: true, hard: true, blank: true, worked: true, key: true };
        const pageOrder = ['easy', 'medium', 'hard', 'blank', 'worked', 'key'];
        const base = { generate: true, stage: 'Stage 4', topics: TOPICS, count: 2, seed: 7, paperSize, opts, pageOrder, showFormulaSheet: true };
        const r = runExport({ ...base, settings: { title: 'Friday quiz' } });
        assert.ok(r.total > 8);
        r.pages.forEach((page, i) => {
            const at = page.boxes.filter(b => b.s === LABEL);
            assert.equal(at.length, 2, `page ${i + 1}: ${at.length} labels`);
            for (const b of at) {
                const clash = page.boxes.filter(o => o !== b && o.s.trim() && o.x < b.x + b.w && b.x < o.x + o.w && o.y < b.y + b.h && b.y < o.y + o.h);
                assert.deepEqual(clash.map(o => o.s), [], `page ${i + 1}: overlaps`);
            }
        });
        for (const own of [{ workedPlacement: 'file' }, { keyPlacement: 'file' }]) {
            const f = runExport({ ...base, ...own });
            (f.worked ?? f.keys).pages.forEach(p => assert.equal(p.text.filter(t => t === LABEL).length, 2));
        }
    });
}

test('later sets of an export keep to the outcome filter, as the preview does', () => {
    const saved = { t: state.selectedTopics, o: state.selectedOutcomes, s: state.stage, k: state.selectedSubOps };
    try {
        state.stage = 'Stage 4';
        state.selectedSubOps = {};
        state.selectedTopics = { ...Object.fromEntries(ALL_SUBTOPICS.map(t => [t, false])), ...ticks(['Integers', 'Probability']) };
        state.selectedOutcomes = { 'MA4-INT-C-01': true };
        const sets = createQuestionSets(state.settings, 1_000_001);
        const topics = new Set(['easy', 'medium', 'hard'].flatMap(b => sets[b].map(q => q.notes)));
        assert.deepEqual([...topics], ['Integers']);
    } finally {
        state.selectedTopics = saved.t; state.selectedOutcomes = saved.o; state.stage = saved.s; state.selectedSubOps = saved.k;
    }
});
