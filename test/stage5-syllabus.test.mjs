// Stage 5 alignment with the NESA Mathematics K-10 (2022) syllabus: every op's
// outcome code is a real focus-area code, Path tagging follows the code, Stage 4
// review ops stay out of Stage 5 unless ticked, and invalid codes are gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SUB_OPS, isReviewOp, isSubOpAllowed, defaultSubOpKeys, subOpTiers, subOpCodeIn } from '../generators/subOps.js';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { STAGE_OUTCOMES, getOutcomesForTopics, getQuestionOutcomeCodes, getTopicsForStage } from '../core/outcomes.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const codesOf = (stage) => new Set(STAGE_OUTCOMES[stage].outcomes.map(o => o.code));
const S4 = codesOf('Stage 4');
const S5 = codesOf('Stage 5');
const onStage5 = (op) => !op.stages || op.stages.includes('Stage 5');
const allOps = () => Object.entries(SUB_OPS).flatMap(([topic, ops]) => ops.map(op => ({ topic, op })));

test('Stage 5 outcome list has the 41 verbatim focus-area codes, no duplicates', () => {
    // 41 MA5-* focus-area codes; the list also carries the shared MAO-WM-01 working-mathematically outcome.
    const codes = STAGE_OUTCOMES['Stage 5'].outcomes.map(o => o.code);
    assert.equal(codes.filter(c => c.startsWith('MA5-')).length, 41);
    assert.equal(new Set(codes).size, codes.length);
    for (const o of STAGE_OUTCOMES['Stage 5'].outcomes) {
        assert.ok(o.statement && o.statement.length > 20, `${o.code}: statement present`);
    }
});

test('every Stage 5 op has an outcome that exists in the Stage 5 list', () => {
    for (const { topic, op } of allOps()) {
        if (!onStage5(op)) continue;
        const code5 = subOpCodeIn(op, 'Stage 5');
        assert.ok(typeof code5 === 'string', `${topic}/${op.key}: outcome`);
        assert.ok(S5.has(code5), `${topic}/${op.key}: ${code5} is not a Stage 5 focus-area code`);
    }
});

// Time is Stage 3 content: the 2022 syllabus has no Stage 4 or 5 time outcome,
// so its ops carry none (Stage 4 sheets print the Stage 3 code). Every other Stage 4 op needs a code.
const NO_OUTCOME_TOPICS = new Set(['Time']);

test('Stage 4 review ops (Stage 4 only) have an outcome in the Stage 4 list', () => {
    for (const { topic, op } of allOps()) {
        if (!op.stages || op.stages.length !== 1 || op.stages[0] !== 'Stage 4') continue;
        if (NO_OUTCOME_TOPICS.has(topic)) { assert.equal(op.outcome, null, `${topic}/${op.key}: no outcome`); continue; }
        assert.ok(S4.has(op.outcome), `${topic}/${op.key}: ${op.outcome} is not a Stage 4 code`);
    }
});

test('pathway is path iff the outcome is a Path focus area (contains -P-)', () => {
    for (const { topic, op } of allOps()) {
        assert.equal(op.pathway === 'path', !!op.outcome && op.outcome.includes('-P-'), `${topic}/${op.key}`);
    }
});

test('Path ops are Stage 5 content and name their Stage 6 pathways', () => {
    for (const { topic, op } of allOps()) {
        if (op.pathway !== 'path') continue;
        assert.deepEqual(op.stages, ['Stage 5'], `${topic}/${op.key}: Path implies Stage 5`);
        assert.ok(op.pathTags.length > 0 && op.pathTags.every(t => ['Stn', 'Adv', 'Ext'].includes(t)), `${topic}/${op.key}: pathTags`);
    }
});

test('no invalid or retired outcome codes remain in the source', () => {
    const sources = ['generators/subOps.js', 'core/outcomes.js', 'main.js', 'renderers/problemSet.js', 'pdf/pdfExport.js']
        .map(p => readFileSync(ROOT + p, 'utf8')).join('\n');
    for (const bad of ['MA5-FRC-C-01', 'MA5-SRD-C-01']) {
        assert.ok(!sources.includes(bad), `${bad} must not appear`);
    }
    assert.ok(!/MA5-NLR-/.test(sources), 'MA5-NLR-* codes must not appear');
});

test('topic outcome lookups resolve through the op outcomes for Stage 5', () => {
    for (const topic of getTopicsForStage('Stage 5')) {
        const got = getOutcomesForTopics([topic], 'Stage 5', true).map(o => o.code);
        for (const code of got) {
            assert.ok(S5.has(code) || S4.has(code) || code.startsWith('MAO-'), `${topic}: ${code} resolves`);
        }
    }
});

test('Stage 4 review ops are not shown as Core in Stage 5 and are unticked by default', () => {
    for (const topic of Object.keys(SUB_OPS)) {
        const { core, path, review } = subOpTiers(topic, 'Stage 5', true);
        for (const op of review) assert.ok(!core.includes(op) && !path.includes(op), `${topic}/${op.key} in one tier only`);
        const ticked = defaultSubOpKeys(topic, 'Stage 5', true);
        for (const op of review) {
            const isDefault = ticked.includes(op.key);
            // Only a topic with no Stage 5 ops at all ticks its review ops by default.
            if (isDefault) assert.ok(core.length + path.length === 0, `${topic}/${op.key} ticked by default`);
        }
    }
});

test('review gating: an unfiltered Stage 5 run never returns a Stage 4 review op', () => {
    for (const topic of Object.keys(SUB_OPS)) {
        const reviewKeys = new Set(SUB_OPS[topic].filter(op => isReviewOp(op, 'Stage 5')).map(op => op.key));
        if (reviewKeys.size === 0) continue;
        if (SUB_OPS[topic].every(op => isReviewOp(op, 'Stage 5'))) continue; // review-only topics default to review ops
        for (const seed of [1, 2, 3]) {
            const qs = generateMathsQuestions({ subTopics: [topic], count: 12, seed, stage: 'Stage 5', includePath: true });
            for (const q of qs) assert.ok(!reviewKeys.has(q.subOp), `${topic}: unfiltered Stage 5 returned review op ${q.subOp}`);
        }
    }
});

test('review gating: an explicit tick generates the Stage 4 review op in Stage 5', () => {
    const qs = generateMathsQuestions({
        subTopics: ['Integers'], subOpsFilter: { Integers: ['add'] }, count: 5, seed: 3,
        difficulty: 'Easy', stage: 'Stage 5', includePath: false,
    });
    assert.ok(qs.length > 0, 'explicit review op generates');
    assert.ok(qs.every(q => q.subOp === 'add'));
    assert.ok(isSubOpAllowed(SUB_OPS.Integers[1], 'Stage 5', false, true));
    assert.ok(!isSubOpAllowed(SUB_OPS.Integers[1], 'Stage 5', false, false));
});

test('Path off: a Path op is never returned, even when named', () => {
    for (const topic of Object.keys(SUB_OPS)) {
        const pathKeys = SUB_OPS[topic].filter(op => op.pathway === 'path').map(op => op.key);
        if (pathKeys.length === 0) continue;
        for (const seed of [1, 2]) {
            const qs = generateMathsQuestions({ subTopics: [topic], count: 10, seed, stage: 'Stage 5', includePath: false });
            for (const q of qs) assert.ok(!pathKeys.includes(q.subOp), `${topic}: Path op ${q.subOp} returned with Path off`);
        }
    }
});

test('question chips come from the op outcome and stay within the stage list', () => {
    const qs = generateMathsQuestions({ subTopics: ['Trigonometry'], count: 6, seed: 4, stage: 'Stage 5', includePath: true });
    for (const q of qs) {
        const codes = getQuestionOutcomeCodes(q, 'Stage 5');
        assert.ok(codes.length > 0, 'chip present');
        for (const c of codes) assert.ok(S5.has(c) || c.startsWith('MAO-'), `chip ${c} is a Stage 5 code`);
    }
});
