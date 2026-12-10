import { generateMathsQuestions } from '../generators/mathsQuestionGen.js';

// Generated sets for the formula-sheet scenarios. The sheet lists the formulas the
// printed questions need, and that needs each question's sub-op key, which the
// fixture questions do not carry.
const generatedSet = (subTopics, stage = 'Stage 4') => ({
    easy:   generateMathsQuestions({ subTopics, difficulty: 'Easy',   count: 9, seed: 11, stage, includePath: false }),
    medium: generateMathsQuestions({ subTopics, difficulty: 'Medium', count: 9, seed: 12, stage, includePath: false }),
    hard:   generateMathsQuestions({ subTopics, difficulty: 'Hard',   count: 9, seed: 13, stage, includePath: false }),
});
const CORE_TOPICS = ['Integers', 'Fractions', 'Percentages', 'Algebra'];

// Scenario list shared by test/pdf-golden.test.mjs and the one-off
// recorder. Names are stable keys into the goldens.
export const SCENARIOS = {
    'core a4 2col default':           { fixture: 'core' },
    'core a4 1col':                   { fixture: 'core', cols: 1 },
    'core letter 2col':               { fixture: 'core', paperSize: 'letter' },
    'core letter 1col':               { fixture: 'core', paperSize: 'letter', cols: 1 },
    'core 2 pages per band':          { fixture: 'core', questionsPerSet: 2 },
    'core 2 pages per band 1col':     { fixture: 'core', questionsPerSet: 2, cols: 1 },
    'core second seed group':         { fixture: 'core', count: 2, seed: 7 },
    'core large font 1.3':            { fixture: 'core', scale: 1.3 },
    'core small font 0.8':            { fixture: 'core', scale: 0.8, questionsPerSet: 2 },
    'core no key':                    { fixture: 'core', opts: { easy: true, medium: true, hard: true, key: false } },
    'core easy+key only':             { fixture: 'core', opts: { easy: true, medium: false, hard: false, key: true } },
    'core key first order':           { fixture: 'core', pageOrder: ['key', 'hard', 'medium', 'easy'] },
    'core formula sheet':             { fixture: 'core', showFormulaSheet: true, sets: generatedSet(CORE_TOPICS) },
    'core topic pills + chips':       { fixture: 'core', showTopic: true, chips: true },
    'core outcomes header':           { fixture: 'core', outcomesHeader: true, chips: true, questionsPerSet: 2 },
    'geom diagrams 2col':             { fixture: 'geom' },
    'geom diagrams 1col':             { fixture: 'geom', cols: 1 },
    'geom diagrams hidden':           { fixture: 'geom', showDiagrams: false },
    'geom 2 pages letter':            { fixture: 'geom', questionsPerSet: 2, paperSize: 'letter' },
    'geom formula sheet + key':       { fixture: 'geom', showFormulaSheet: true, questionsPerSet: 2, sets: generatedSet(['Geometry']) },
    'stats dense 2col':               { fixture: 'stats' },
    'stats 2 pages 1col':             { fixture: 'stats', questionsPerSet: 2, cols: 1 },
    'stage5 2col':                    { fixture: 'stage5' },
    'stage5 2 pages font 1.15':       { fixture: 'stage5', questionsPerSet: 2, scale: 1.15 },
    // Blank working page (opts.blank): after the worksheets, before the key
    'blank page lines (full)':        { fixture: 'core', opts: { easy: true, medium: true, hard: true, key: true, blank: true }, pageOrder: ['easy', 'medium', 'hard', 'blank', 'key'] },
    'blank page grid (two columns)':  { fixture: 'core', opts: { easy: true, medium: true, hard: true, key: true, blank: true }, pageOrder: ['easy', 'medium', 'hard', 'blank', 'key'], settings: { blankWorkPattern: 'grid', blankWorkLayout: 'two' } },
    'blank page first, no key':       { fixture: 'core', opts: { easy: false, medium: false, hard: false, key: false, blank: true }, pageOrder: ['blank', 'easy', 'medium', 'hard', 'key'] },
    // Duplex padding (3 copies so two non-final sets can be padded)
    'duplex off 3 copies (5 pages)':    { fixture: 'core', count: 3, blankPageMode: 'off', opts: { easy: true, medium: true, hard: true, key: true } },
    'duplex odd, even set (4 pages)':   { fixture: 'core', count: 3, blankPageMode: 'odd' },
    'duplex odd, odd set (3 pages)':    { fixture: 'core', count: 3, blankPageMode: 'odd', opts: { easy: true, medium: true, hard: false, key: true } },
    'duplex always 3 copies':           { fixture: 'core', count: 3, blankPageMode: 'always' },
    'duplex always single copy':        { fixture: 'core', count: 1, blankPageMode: 'always' },
    'duplex odd with formula sheet':    { fixture: 'core', count: 2, blankPageMode: 'odd', showFormulaSheet: true, sets: generatedSet(CORE_TOPICS) },
    'duplex always 2pp letter geom':    { fixture: 'geom', count: 2, blankPageMode: 'always', questionsPerSet: 2, paperSize: 'letter' },
};
