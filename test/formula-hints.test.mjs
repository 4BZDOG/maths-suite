// Formula hints (generators/formulaHints.js): the table is consistent with the
// sub-ops and the card, the hint goes before multiple-choice options, and a
// question carries its hint only when its group is switched on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';
import { FORMULA_HINTS, FORMULA_HINT_GROUPS, formulaHintFor, withFormulaHint } from '../generators/formulaHints.js';
import { SUB_OPS } from '../generators/subOps.js';
import { FORMULA_GROUPS } from '../core/state.js';
import { setCuesShown, fadeForDifficulty } from '../core/semanticMarkup.js';

const ALL_ON = g => ({ [g]: { easy: true, medium: true, hard: true } });

test('every hint names a real sub-op and a group the card shows', () => {
    for (const [id, h] of Object.entries(FORMULA_HINTS)) {
        const [topic, key] = id.split('|');
        assert.ok((SUB_OPS[topic] || []).some(op => op.key === key), `${id} is not a sub-op`);
        assert.ok(FORMULA_HINT_GROUPS.includes(h.group), `${id} group ${h.group}`);
        assert.ok(FORMULA_GROUPS.includes(h.group), `${h.group} missing from FORMULA_GROUPS`);
    }
});

test('hint groups are the five new card groups, all in FORMULA_GROUPS', () => {
    assert.deepEqual(FORMULA_HINT_GROUPS, ['volume', 'surface-area', 'trigonometry', 'probability', 'iqr']);
    for (const g of FORMULA_HINT_GROUPS) assert.ok(FORMULA_GROUPS.includes(g));
});

test('formulaHintFor is empty when the switch is off or the op has no hint', () => {
    assert.equal(formulaHintFor('Volume', 'prism', 'Medium', {}), '');
    assert.equal(formulaHintFor('Volume', 'prism', 'Medium', ALL_ON('volume')).length > 0, true);
    assert.equal(formulaHintFor('Volume', 'prism', 'Hard', { volume: { easy: true, medium: true, hard: false } }), '');
    assert.equal(formulaHintFor('Trigonometry', 'bearings', 'Medium', ALL_ON('trigonometry')), '');
});

test('withFormulaHint leaves the question alone when the hint is off', () => {
    const q = { clue: 'Find the volume of a prism.', answer: '1' };
    assert.equal(withFormulaHint(q, 'Volume', 'prism', 'Medium', {}), q);
});

test('withFormulaHint adds the hint once, after the stem', () => {
    const q = { clue: 'Find the volume of a cylinder.', answer: '1' };
    const once = withFormulaHint(q, 'Volume', 'cylinder', 'Medium', ALL_ON('volume'));
    assert.match(once.clue, /^Find the volume of a cylinder\. Use \$V = \\pi r\^2 h\$\.$/);
    assert.equal(withFormulaHint(once, 'Volume', 'cylinder', 'Medium', ALL_ON('volume')).clue, once.clue);
});

test('withFormulaHint puts the hint before multiple-choice options', () => {
    const q = { clue: 'Find the probability of rolling a six.\n(A) 1/6\n(B) 1/3\n(C) 1/2\n(D) 2/3', answer: '1/6' };
    const out = withFormulaHint(q, 'Probability', 'theoretical', 'Easy', ALL_ON('probability'));
    const lines = out.clue.split('\n');
    assert.match(lines[0], /^Find the probability of rolling a six\. Use \$P/);
    assert.deepEqual(lines.slice(1), ['(A) 1/6', '(B) 1/3', '(C) 1/2', '(D) 2/3']);
});

// End to end: the group's switch decides whether its questions carry the hint.
const CASES = [
    ['Volume', 'prism', 'Stage 4', 'volume'],
    ['Volume', 'cone', 'Stage 5', 'volume', true],   // a Path op: needs the Path switch
    ['Geometry', 'surface-area', 'Stage 5', 'surface-area'],
    ['Trigonometry', 'find-side', 'Stage 5', 'trigonometry'],
    ['Probability', 'complementary', 'Stage 4', 'probability'],
    ['Statistics', 'iqr', 'Stage 5', 'iqr'],
];
for (const [topic, key, stage, group, includePath = false] of CASES) {
    test(`${topic} / ${key}: hint on for every question, off for none`, () => {
        const hint = FORMULA_HINTS[`${topic}|${key}`].text.trim();
        const on = generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty: 'Medium', count: 6, seed: 11, showFormulas: ALL_ON(group), stage, includePath });
        const off = generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty: 'Medium', count: 6, seed: 11, showFormulas: {}, stage, includePath });
        assert.ok(on.length > 0, 'nothing generated');
        for (const q of on) assert.ok(q.clue.includes(hint), `missing hint in: ${q.clue}`);
        for (const q of off) assert.ok(!q.clue.includes(hint), `unexpected hint in: ${q.clue}`);
    });
}

// One hint path: a generator's own formulaHint goes through withFormulaHint like a table hint.
test('a question\'s own formulaHint is used when on, and never left on the question', () => {
    const own = { group: 'circles', text: ' Use $A = \\pi r^2$.' };
    const q = { clue: 'Find the area of a circle with radius $3$ cm', answer: '28.26', formulaHint: own };
    const on = withFormulaHint(q, 'Geometry', 'circles', 'Easy', ALL_ON('circles'));
    assert.equal(on.clue, 'Find the area of a circle with radius $3$ cm. Use $A = \\pi r^2$.');
    assert.equal('formulaHint' in on, false);
    const off = withFormulaHint(q, 'Geometry', 'circles', 'Easy', {});
    assert.equal(off.clue, q.clue);
    assert.equal('formulaHint' in off, false);
    assert.equal(q.formulaHint, own, 'the input question is not changed');
});

test('no topic generator reads showFormulas itself', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const root = new URL('../generators/', import.meta.url).pathname;
    const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []);
    for (const f of walk(join(root, 'topics')).concat(walk(join(root, 'exam')))) {
        assert.doesNotMatch(readFileSync(f, 'utf8'), /showFormulas/, `${f} reads showFormulas: return formulaHint instead`);
    }
});

// The six older groups, whose hint depends on the shape asked about.
const OWN_CASES = [
    ['Geometry', 'area-perimeter', 'Stage 4', 'area-perimeter', 'Easy'],
    ['Geometry', 'circles', 'Stage 4', 'circles', 'Hard'],
    ['Geometry', 'pythagoras', 'Stage 4', 'pythagoras', 'Easy'],
    ['Financial Maths', 'simple-interest', 'Stage 5', 'simple-interest', 'Easy'],
    ['Financial Maths', 'compound-interest', 'Stage 5', 'compound-interest', 'Medium'],
    ['Statistics', 'mean-median', 'Stage 4', 'mean-median', 'Easy'],
];
for (const [topic, key, stage, group, difficulty] of OWN_CASES) {
    test(`${topic} / ${key}: the ${group} switch adds its own hints, as a sentence of their own`, () => {
        const args = { subTopic: topic, subOpsFilter: { [topic]: [key] }, difficulty, count: 8, stage, includePath: true };
        let hinted = 0;
        for (let seed = 1; seed <= 6; seed++) {
            const on = generateMathsQuestions({ ...args, seed, showFormulas: ALL_ON(group) });
            const off = generateMathsQuestions({ ...args, seed, showFormulas: {} });
            // (hinted clues change the page's repeat checks, so the two lists need not match one for one)
            on.forEach((q, i) => {
                assert.equal('formulaHint' in q, false, 'formulaHint left on the question');
                if (off[i]) assert.doesNotMatch(off[i].clue, / Use \$(?!\\pi \\approx)/, `hint while off: ${off[i].clue}`);
                if (/ Use \$(?!\\pi \\approx)/.test(q.clue)) {
                    hinted++;
                    assert.match(q.clue, /[.?!] Use \$/, `the hint is its own sentence: ${q.clue}`);
                }
            });
        }
        assert.ok(hinted > 0, `no ${group} hints at all`);
    });
}

test('the Highlight Concepts & Constraints switch turns every cue into plain text', () => {
    const text = 'Find the {{concept:percentage decrease}} of $40$, to {{constraint:2 d.p.}}';
    try {
        setCuesShown(true);
        assert.ok(fadeForDifficulty(text, 'Easy').some(seg => seg.kind !== 'plain'));
        setCuesShown(false);
        for (const d of ['Easy', 'Medium', 'Hard']) {
            assert.ok(fadeForDifficulty(text, d).every(seg => seg.kind === 'plain'), d);
        }
    } finally {
        setCuesShown(true);
    }
});
