// =============================================================
// test/topics/sp-tiering.test.mjs
// Pins the Statistics & Probability worksheet fixes:
//   - the nested-fraction working line (28 ÷ 4/5) prints with \div, not a nested \frac;
//   - "a number card from 2 to 4" replaces the ambiguous "a card less than 5";
//   - whole-number counts use gapped column graphs, not touching histogram bars;
//   - price answers carry a dollar sign, and a mean hint follows a full stop;
//   - unrealistic data contexts (heights, heart rates, reaction times, hours slept,
//     step counts) are out of the generic statistics pool;
//   - tiers: the Stage 5 "at least one" trials item is not in Stage 4; Hard mode and
//     range is two steps; Hard tally asks for a missing frequency; Hard dot plots
//     ask for a mean or a sum, not a comparison of two columns.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { gen, genStage5, keepVariantsOf } from '../_helpers.mjs';
import { EXAM_OPS as PROBABILITY } from '../../generators/exam/probability.js';

// Questions read from a drawing are worked out again in chance-pictures.test.mjs.
keepVariantsOf('Probability', PROBABILITY);

const SEEDS = Array.from({ length: 120 }, (_, i) => (i + 1) * 7919);

function collect(fn, opts) {
    const out = [];
    for (const seed of SEEDS) for (const q of fn({ count: 8, seed, ...opts })) out.push(q);
    return out;
}

test('experimental (Hard reverse): the working divides with \\div, never a nested \\frac', () => {
    const qs = collect(gen, { topic: 'Probability', difficulty: 'Hard', subOpsFilter: { Probability: ['experimental'] } });
    const reverse = qs.filter(q => /How many \w+ were there altogether|find the total number of|Find the number of/.test(q.clue));
    assert.ok(reverse.length > 10, `only ${reverse.length} reverse relative-frequency questions`);
    for (const q of reverse) {
        assert.doesNotMatch(q.worked, /\\frac\{[^{}]*\}\{\\frac/, `nested fraction in: ${q.worked}`);
        assert.match(q.worked, /\\div \\frac\{/, `expected a \\div working in: ${q.worked}`);
    }
});

test('theoretical (Hard cards): two-step removed-cards form; no "a card less than 5"', () => {
    const qs = collect(gen, { topic: 'Probability', difficulty: 'Hard', subOpsFilter: { Probability: ['theoretical'] } });
    const cards = qs.filter(q => /standard (52-card )?deck|52-card deck/.test(q.clue));
    assert.ok(cards.length > 5, `only ${cards.length} card questions`);
    for (const q of cards) assert.doesNotMatch(q.clue, /less than 5/, q.clue);
    assert.ok(cards.some(q => /removed|taken out/.test(q.clue)), 'the two-step removed-cards form never appears');
});

test('frequency-histogram: whole-number counts are gapped column graphs, labelled as such', () => {
    for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        const qs = collect(gen, { topic: 'Statistics', difficulty, subOpsFilter: { Statistics: ['frequency-histogram'] } });
        assert.ok(qs.length > 40, `${difficulty}: only ${qs.length} questions`);
        for (const q of qs) {
            if (q.diagram?.type === 'histogram') {
                assert.equal(q.diagram.gapped, true, `${difficulty}: histogram of counts must be gapped: ${q.clue}`);
            }
            assert.doesNotMatch(q.clue, /histogram/i, `${difficulty}: clue still says histogram: ${q.clue}`);
        }
    }
});

test('histogram primitive: gapped columns are narrower than their slots and keep their labels', async () => {
    const { buildPrims } = await import('../../renderers/diagramPrims.js');
    const bins = [{ label: 0, freq: 2 }, { label: 1, freq: 5 }, { label: 2, freq: 3 }];
    const widths = (diagram) => buildPrims(diagram).items.filter(p => p.t === 'poly' && p.fill === 'gtint').map(p => {
        const xs = p.pts.map(pt => pt[0]);
        return Math.max(...xs) - Math.min(...xs);
    });
    const solid = widths({ type: 'histogram', bins });
    const gapped = widths({ type: 'histogram', bins, gapped: true });
    assert.equal(solid.length, 3);
    assert.equal(gapped.length, 3);
    assert.ok(gapped[0] < solid[0] * 0.8, `gapped ${gapped[0]} should be narrower than solid ${solid[0]}`);
});

test('prices: a dollar answer prints with $, and the mean hint follows a full stop', () => {
    const qs = collect(gen, { topic: 'Statistics', difficulty: 'Easy', subOpsFilter: { Statistics: ['mean-median'] } });
    const priced = qs.filter(q => /prices \(in dollars\)/.test(q.clue));
    assert.ok(priced.length > 0, 'no price questions in the sample');
    for (const q of priced) assert.match(q.answerDisplay, /\\\$/, `answer should carry a dollar sign: ${q.answerDisplay}`);
    for (const q of qs) {
        if (q.clue.includes('\\overline{x}')) assert.doesNotMatch(q.clue, /\$ Use \$\\overline/, `missing full stop: ${q.clue}`);
    }
    const plots = collect(gen, { topic: 'Statistics', difficulty: 'Easy', subOpsFilter: { Statistics: ['stem-leaf'] } })
        .filter(q => /prices \(in dollars\)/.test(q.clue));
    assert.ok(plots.length > 0, 'no price stem-and-leaf questions in the sample');
    // a price has a dollar sign; the number of prices in a row does not
    for (const q of plots) assert.match(q.answerDisplay, /How many/.test(q.clue) ? /^\$\d+\$$/ : /^\$\\\$\d+\$$/, `${q.clue} ${q.answerDisplay}`);
});

test('data contexts: no unrealistic values for heights, heart rates, reaction times, hours slept or step counts', () => {
    const qs = collect(gen, { topic: 'Statistics', difficulty: 'Medium', subOpsFilter: { Statistics: ['mode-range', 'mean-median'] } });
    for (const q of qs) {
        assert.doesNotMatch(q.clue, /heights \(cm\)|heart rates|reaction times|hours slept|step counts/, q.clue);
    }
});

test('Stage 4 probability never asks the three-trial "at least one" item; Stage 5 still does', () => {
    const atLeastOne = /P\(at least one (head|success)\)/;
    const stage4 = collect(gen, { topic: 'Probability', difficulty: 'Hard' });
    assert.equal(stage4.filter(q => atLeastOne.test(q.clue)).length, 0, 'Stage 4 Hard still has the trials item');
    const stage5 = collect(genStage5, { topic: 'Probability', difficulty: 'Hard', subOpsFilter: { Probability: ['multi-event'] } });
    assert.ok(stage5.some(q => atLeastOne.test(q.clue)), 'Stage 5 multi-event Hard lost the trials item');
});

test('Stage 4 complementary Hard is two steps: the bag total changes before the fraction', () => {
    const qs = collect(gen, { topic: 'Probability', difficulty: 'Hard', subOpsFilter: { Probability: ['complementary'] } });
    const comp = qs.filter(q => /not red/i.test(q.clue));
    assert.ok(comp.length > 10, `only ${comp.length} Hard complementary questions`);
    for (const q of comp) assert.match(q.worked, /^Total \$= /, `Hard complement should show the new total: ${q.worked}`);
});

test('Statistics Hard mode-range: a mode question always has a second step', () => {
    const qs = collect(gen, { topic: 'Statistics', difficulty: 'Hard', subOpsFilter: { Statistics: ['mode-range'] } });
    const modes = qs.filter(q => /\bmode\b/i.test(q.clue));
    assert.ok(modes.length > 20, `only ${modes.length} Hard mode questions`);
    for (const q of modes) assert.match(q.clue, /\brange\b|value of \$x\$|angle of the sector/i, `Hard mode asked alone: ${q.clue}`);
});

test('Data Hard tally: the hidden frequency is total minus the known tallies', () => {
    const qs = collect(gen, { topic: 'Data Classification and Visualisation', difficulty: 'Hard', subOpsFilter: { 'Data Classification and Visualisation': ['tally'] } });
    const missing = qs.filter(q => q.diagram?.rows?.some(r => r.some(c => c && c.q)));
    assert.ok(missing.length > 20, `only ${missing.length} missing-tally questions`);
    for (const q of missing) {
        const total = Number(q.clue.match(/\$(\d+)\$ (responses|students each)/)?.[1]);
        assert.ok(Number.isFinite(total), `no total in: ${q.clue}`);
        const known = q.diagram.rows.reduce((s, r) => s + (r[1] && r[1].tally != null ? r[1].tally : 0), 0);
        assert.equal(Number(q.answer), total - known, `answer ${q.answer} vs ${total} - ${known}`);
    }
});

test('Data Hard dot plot: a mean or a sum, never a comparison of two columns', () => {
    const qs = collect(gen, { topic: 'Data Classification and Visualisation', difficulty: 'Hard', subOpsFilter: { 'Data Classification and Visualisation': ['dot-plot-read'] } });
    assert.ok(qs.length > 40, `only ${qs.length} Hard dot-plot questions`);
    for (const q of qs) assert.doesNotMatch(q.clue, /more data values have the value/, q.clue);
});
