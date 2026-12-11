// =============================================================
// test/regression/tags.test.mjs — static checks on the sub-op table, and the header/content pool.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS } from '../../generators/subOps.js';
import { setFindings } from './checks.mjs';

const allOps = () => Object.entries(SUB_OPS).flatMap(([topic, ops]) => ops.map(op => ({ topic, op })));

// Primes and HCF/LCM also carry an indices code (MA4-IND-C-01); the skill names only divisibility, so
// those two are not checked here. Whether NESA files prime factorisation under indices is for David to decide.
test('divisibility tests are tagged with an integer outcome, never an indices outcome', () => {
    const found = allOps().filter(({ op }) => op.key === 'divisibility');
    assert.equal(found.length, 1, 'the divisibility op is missing from the table');
    assert.doesNotMatch(found[0].op.outcome ?? '', /-IND-/, `${found[0].topic} / divisibility is tagged ${found[0].op.outcome}`);
});

test('pool: a Stage 5 only op in a Stage 4 sheet is flagged; the same op is fine in Stage 5', () => {
    const { topic, op } = allOps().find(({ op }) => op.stages && op.stages.length === 1 && op.stages[0] === 'Stage 5');
    const sets = (stage) => setFindings({ easy: [{ clue: 'Q', answerDisplay: '', difficulty: 'Easy', topic, subOp: op.key }], medium: [], hard: [] }, { stage });
    assert.ok(sets('Stage 4').some(f => f.check === 'pool'), `${topic} / ${op.key} not flagged in Stage 4`);
    assert.ok(!sets('Stage 5').some(f => f.check === 'pool'), `${topic} / ${op.key} flagged in Stage 5`);
});

test('pool: a Path op on a sheet without Path is flagged; with Path it is not', () => {
    const { topic, op } = allOps().find(({ op }) => op.pathway === 'path');
    const sets = (includePath) => setFindings({ easy: [{ clue: 'Q', answerDisplay: '', difficulty: 'Easy', topic, subOp: op.key }], medium: [], hard: [] }, { stage: 'Stage 5', includePath });
    assert.ok(sets(false).some(f => f.check === 'pool'), `${topic} / ${op.key} not flagged without Path`);
    assert.ok(!sets(true).some(f => f.check === 'pool'), `${topic} / ${op.key} flagged with Path`);
});
