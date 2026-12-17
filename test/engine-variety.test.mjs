// Direct tests for the variety rules in generators/engine/variety.js (refactor step 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questionFamily, clueShape, dataKey, createVarietyGuard, MAX_SAME_SHAPE } from '../generators/engine/variety.js';
import { questionFamily as reexported } from '../generators/mathsQuestionGen.js';

test('questionFamily keeps wording and maths shape, wildcarding digits', () => {
    assert.equal(questionFamily('Solve $2x + 3 = 11$ for x.'), questionFamily('Solve $5x + 9 = 41$ for x.'));
    assert.notEqual(questionFamily('Solve $\\sin\\theta = 0.5$'), questionFamily('Solve $2\\sin\\theta + 1 = 0.5$'));
    assert.equal(questionFamily('One two three four five six seven'), 'one two three four five six');
    assert.equal(questionFamily('Use $F = \\frac{9C}{5} + 32$ to find F.'), 'formula:temperature');
    assert.equal(reexported, questionFamily);
});

test('clueShape and dataKey', () => {
    assert.equal(clueShape('Add $3.5$ and $12$ \\square'), 'Add $#$ and $#$ □');
    assert.equal(dataKey('add', 'Add $3$ and $12.5$'), 'data:add:3,12.5');
    assert.equal(dataKey('add', 'Add these'), null);
});

test('strict pass takes one question per shape and per family', () => {
    const g = createVarietyGuard();
    assert.ok(g.admit('Add $3$ and $4$.', 'add', true));
    assert.ok(!g.admit('Add $5$ and $6$.', 'add', true));           // same shape
    assert.ok(!g.admit('Add $3$ and $4$ now.', 'add', true));       // same data key
    assert.ok(g.admit('What is $7$ plus $8$?', 'add', true));
    assert.deepEqual(g.shapes, ['Add $#$ and $#$.', 'What is $#$ plus $#$?']);
    assert.ok(g.families.includes('data:add:3,4'));
});

test('after the strict pass a shape may repeat up to MAX_SAME_SHAPE times', () => {
    const g = createVarietyGuard();
    let n = 0;
    for (let i = 1; i <= MAX_SAME_SHAPE + 2; i++) if (g.admit(`Add $${i}$ and $${i + 1}$.`, 'add', false)) n++;
    assert.equal(n, MAX_SAME_SHAPE);
});

test('shapes and families from earlier bands are avoided', () => {
    const g = createVarietyGuard({ avoidShapes: ['Add $#$ and $#$.'], avoidFamilies: [questionFamily('What is $9$ plus $9$?')] });
    assert.ok(!g.admit('Add $1$ and $2$.', 'add', false));             // prior shape, even after the strict pass
    assert.ok(!g.admit('What is $1$ plus $2$?', 'add', true));         // prior family while strict
    assert.ok(g.admit('What is $1$ plus $2$?', 'add', false));
});
