// =============================================================
// test/subops-schema.test.mjs — schema lint for the sub-op table and its links.
//
// - every op's outcome is null or a code the outcomes module knows
// - Stage 4 only ops carry an MA4 code (or none); Stage 5 only ops carry MA5 (or none)
// - a Path op carries a -P- code, and an MA5 -C- code is never a Path code
// - every op named in a formula table exists in SUB_OPS
// - every topic in TOPIC_OUTCOME_MAP is a SUB_OPS topic or a stage topic
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS } from '../generators/subOps.js';
import { STAGE_OUTCOMES, TOPIC_OUTCOME_MAP } from '../core/outcomes.js';
import { SUB_OP_FORMULAS } from '../core/formulaSheet.js';

const known = new Set();
for (const stage of Object.values(STAGE_OUTCOMES)) {
    for (const o of stage.outcomes || []) known.add(o.code);
}

test('outcome codes exist in core/outcomes.js (or are null)', () => {
    assert.ok(known.size > 40, `outcome codes loaded: ${known.size}`);
    const bad = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            if (op.outcome === null || op.outcome === undefined) continue;
            if (!known.has(op.outcome)) bad.push(`${topic} / ${op.key}: ${op.outcome}`);
        }
    }
    assert.deepEqual(bad, [], 'outcome codes with no outcome prefix');
});

test('Stage 4 only ops carry an MA4 code or none', () => {
    const bad = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            if (!op.stages || !op.stages.includes('Stage 4') || op.stages.includes('Stage 5')) continue;
            if (op.outcome && !op.outcome.startsWith('MA4-')) bad.push(`${topic} / ${op.key}: ${op.outcome}`);
        }
    }
    assert.deepEqual(bad, [], 'Stage 4 only ops with a non-MA4 code');
});

test('Stage 5 only ops carry an MA5 code or none', () => {
    const bad = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            if (!op.stages || op.stages.length !== 1 || op.stages[0] !== 'Stage 5') continue;
            if (op.outcome && !op.outcome.startsWith('MA5-')) bad.push(`${topic} / ${op.key}: ${op.outcome}`);
        }
    }
    assert.deepEqual(bad, [], 'Stage 5 only ops with a non-MA5 code');
});

test('Path ops carry a -P- code; -C- codes are never Path', () => {
    const bad = [];
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            if (op.pathway === 'path' && !(op.outcome || '').includes('-P-')) bad.push(`${topic} / ${op.key}: path op with ${op.outcome}`);
            if (op.outcome && op.outcome.includes('-C-') && op.pathway === 'path') bad.push(`${topic} / ${op.key}: -C- code on a path op`);
        }
    }
    assert.deepEqual(bad, [], 'path tagging');
});

test('every op named in the formula table exists in SUB_OPS', () => {
    const bad = [];
    for (const [topic, byOp] of Object.entries(SUB_OP_FORMULAS)) {
        const keys = new Set((SUB_OPS[topic] || []).map(o => o.key));
        for (const key of Object.keys(byOp)) if (!keys.has(key)) bad.push(`${topic} / ${key}`);
    }
    assert.deepEqual(bad, [], 'formula table names unknown ops');
});

test('TOPIC_OUTCOME_MAP names only known topics', () => {
    const bad = Object.keys(TOPIC_OUTCOME_MAP).filter(t => !SUB_OPS[t]);
    assert.deepEqual(bad, [], 'outcome map topics with no sub-ops');
});
