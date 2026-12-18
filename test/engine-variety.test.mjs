// Direct tests for the variety rules in generators/engine/variety.js (refactor step 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questionFamily, clueShape, dataKey, createVarietyGuard, MAX_SAME_SHAPE, templateSig } from '../generators/engine/variety.js';
import { generateSetBands } from '../generators/mathsQuestionGen.js';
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

test('templateSig: one template however it is worded, numbered or lettered', () => {
    const a = templateSig('capacity', 'A tank holds $9000\\text{ cm}^3$ of water. What is this capacity in litres (L)?', '$9\\text{ L}$', null);
    const b = templateSig('capacity', 'A drum has a volume of $4000\\text{ cm}^3$. Convert this volume into litres (L).', '$4\\text{ L}$', null);
    assert.equal(a, b);
    // Escaped dollars stay inside the maths span; letters are wildcarded.
    assert.equal(templateSig('gst', 'Find the total price of a $\\$260$ item once $10\\%$ GST has been added.', '$\\$286$', null),
        templateSig('gst', 'A shop adds $10\\%$ GST to a $\\$90$ order. What is the total to pay?', '$\\$99$', null));
    assert.equal(templateSig('mul', 'Simplify $x^{3} \\times x^{4}$.', '$x^{7}$', null), templateSig('mul', 'Simplify: $a^{2} \\times a^{5}$', '$a^{7}$', null));
    // Other maths, another answer form or another sub-op is another template.
    assert.notEqual(a, templateSig('capacity', 'A tank holds $9$ L. How many $\\text{cm}^3$ is this?', '$9000\\text{ cm}^3$', null));
    assert.notEqual(a, templateSig('prism', 'A tank holds $9000\\text{ cm}^3$ of water. What is this capacity in litres (L)?', '$9\\text{ L}$', null));
});

test('a template appears once in the strict pass and at most twice in the middle pass', () => {
    const sig = 'sig:t';
    const g = createVarietyGuard();
    assert.ok(g.admit('Convert $9000$ to litres.', 'cap', true, sig));
    assert.ok(!g.admit('How many litres is $4000$?', 'cap', true, sig));
    assert.ok(g.admit('How many litres is $4000$?', 'cap', 'mid', sig));
    assert.ok(!g.admit('What capacity is $2000$?', 'cap', 'mid', sig));
    assert.ok(g.admit('What capacity is $2000$?', 'cap', false, sig));   // a small pool still fills
    // The next band avoids the template while it is strict.
    const next = createVarietyGuard({ avoidFamilies: g.families });
    assert.ok(!next.admit('Turn $7000$ into litres.', 'cap', true, sig));
});

test('a worksheet band repeats one template at most twice where the topic has enough', () => {
    const cases = [['Volume', 'Stage 4'], ['Probability', 'Stage 4'], ['Algebra', 'Stage 4'], ['Indices', 'Stage 5'], ['Financial Maths', 'Stage 5']];
    const bad = [];
    for (const [topic, stage] of cases) {
        for (const seed of [7, 14, 21, 28]) {
            const bands = generateSetBands({ subTopics: [topic], count: 10, seed, stage, includePath: stage === 'Stage 5' });
            for (const [band, qs] of Object.entries(bands)) {
                assert.equal(qs.length, 10, `${stage} ${topic} ${band} seed ${seed} is short`);
                const n = {};
                for (const q of qs) { const k = templateSig(q.subOp, q.clue, q.answerDisplay, q.diagram); n[k] = (n[k] || 0) + 1; }
                for (const [k, c] of Object.entries(n)) if (c > 2) bad.push(`${stage} ${topic} ${band} seed ${seed}: ${k} ×${c}`);
            }
        }
    }
    assert.deepEqual(bad, []);
});
