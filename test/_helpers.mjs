// =============================================================
// test/_helpers.mjs — shared utilities for the generator test suite.
// =============================================================
import { generateMathsQuestions as generateRaw, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { parseSemantic } from '../core/semanticMarkup.js';
import { EXAM_OPS } from '../generators/exam/index.js';

/** A number with the space that groups its thousands taken out, as the tests read it. */
export const ungroup = (text) => String(text ?? '').replace(/(\d)(?:\\,| )(?=\d{3}(?!\d))/g, '$1');
/** generateMathsQuestions with plain numbers in the question, answer and working. */
export const generateMathsQuestions = (cfg) => generateRaw(cfg).map(q => {
    const out = { ...q };
    for (const f of ['clue', 'answerDisplay', 'worked']) if (typeof q[f] === 'string') out[f] = ungroup(q[f]);
    return out;
});

export const DIFFS = ['Easy', 'Medium', 'Hard'];

export const STAGE4_TOPICS = [
    'Integers', 'Decimals', 'Rounding', 'Fractions', 'Percentages',
    'Algebra', 'Geometry', 'Statistics', 'Financial Maths',
    'Probability', 'Ratios & Rates',
    // 2022-syllabus focus areas
    'Indices', 'Equations', 'Linear Relationships',
    // NESA Measurement & Space + Statistics focus areas
    'Length', 'Area', 'Volume', 'Time', "Pythagoras' Theorem",
    'Data Classification and Visualisation',
];
// The stages outside Stage 4 and 5 that an op names: each is checked on its own, since the
// same op makes different numbers and wording in each (generators/shared/primary.js).
export const OWN_STAGES = ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 6'];
export const ownStagesOf = (op) => (op.stages || []).filter(s => OWN_STAGES.includes(s));

export const STAGE5_TOPICS = [
    'Trigonometry', 'Non-linear Relationships',
    // Algebraic Indices: letter bases are Stage 5 content (MA5-IND-C-01), so it is Stage 5 only
    'Algebraic Indices',
    // 2022-syllabus focus areas (Stage 5 only)
    'Properties of Geometrical Figures', 'Variation & Rates of Change',
];

export const VALID_DIAGRAMS = new Set([
    'rectangle', 'right-triangle', 'triangle-angles', 'triangle-area', 'circle',
    'right-triangle-trig', 'parabola', 'parallelogram', 'trapezium',
    'parallel-transversal', 'straight-line-angles', 'vertically-opposite',
    'number-plane', 'general-triangle', 'composite-prism',
    'rhombus', 'kite', 'sector',
    'coord-circle', 'semicircle', 'hyperbola', 'network', 'solid',
    'stem-leaf', 'stem-leaf-b2b', 'table', 'venn', 'spinner', 'tree', 'box-plot', 'box-plots', 'dot-plot', 'histogram', 'scatter',
    'scene', 'bearing', 'cuboid-diag', 'line-graph', 'similar', 'similar-pair', 'figure', 'congruent', 'quad-angles', 'joined-right-triangles', 'clock', 'fraction',
    'circle-theorem', 'distance-time', 'net', 'compound', 'cubes', 'sector-graph', 'divided-bar', 'data-graph', 'pattern', 'factor-tree', 'number-venn', 'block-rows', 'picture-graph', 'bag', 'scale-dial', 'calendar', 'objects', 'jugs', 'grid-map', 'angles', 'protractor', 'decimal-grid', 'area-model', 'balance', 'machine', 'number-pyramid', 'angle-parts',
    'number-line', 'base-ten', 'array', 'ten-frame', 'shapes', 'grid-shape', 'ruler', 'bar-model',
    'curves', 'slope-field',
    'weighted-network', 'activity-network', 'gantt',
    'normal-curve', 'density', 'prob-bars',
    'vectors', 'axes-3d', 'complex-plane', 'unit-circle',
    'radial-survey', 'offset-survey', 'floor-plan', 'globe', 'tower-3d', 'forces', 'revolution',
    'geometry', 'solid-figure', 'round-solid', 'pareto',
    'choices',
]);

// Generate with the right stage / includePath for the given topic.
// Stage 5 topics need stage='Stage 5'; sub-ops marked pathway:'path' need
// includePath=true. Pass includePath=true universally to give the widest
// coverage in tests.
// Stage 5 when the topic is Stage 5 only, or when every requested op is
// Stage 5 only (e.g. compound interest, which Stage 4 does not offer).
function stage5Only(topic, subOpsFilter) {
    const keys = subOpsFilter?.[topic];
    if (!keys?.length) return false;
    return keys.every(k => {
        const op = (SUB_OPS[topic] || []).find(o => o.key === k);
        return !!op?.stages && !op.stages.includes('Stage 4');
    });
}

// Clues come back as the tests read them (cueView). The semantic tests read the raw generator output.
export function gen({ topic, difficulty, count = 8, seed, subOpsFilter = null }) {
    const stage = STAGE5_TOPICS.includes(topic) || stage5Only(topic, subOpsFilter) ? 'Stage 5' : 'Stage 4';
    return cueClues(generateMathsQuestions({
        subTopic: topic, difficulty, count, seed, subOpsFilter,
        stage, includePath: true,
    }));
}
/**
 * Clue text for the tests: each {{concept}} / {{constraint}} cue is wrapped in *…* so the regexes
 * written for the older italic cues still match. Plain text is unchanged.
 */
export function cueView(text) {
    return parseSemantic(text).map(seg => (seg.kind === 'plain' ? seg.text : `*${seg.text}*`)).join('');
}
export const cueClues = (qs) => qs.map(q => ({ ...q, clue: cueView(q.clue) }));

// Generate at the higher stage so Stage-5 sub-ops on shared topics
// (Algebra/Geometry/Financial/Statistics) also fire.
export function genStage5({ topic, difficulty, count = 8, seed, subOpsFilter = null }) {
    return cueClues(generateMathsQuestions({
        subTopic: topic, difficulty, count, seed, subOpsFilter,
        stage: 'Stage 5', includePath: true,
    }));
}

// For a file whose parsers read one exam module's wordings: a topic keeps that module's variants and loses the
// others, which have test files of their own. node --test runs each file in its own process, so nothing leaks.
export function keepVariantsOf(topic, module) {
    for (const key of Object.keys(EXAM_OPS[topic])) {
        if (module[topic][key]) EXAM_OPS[topic][key] = module[topic][key];
        else delete EXAM_OPS[topic][key];
    }
}

export function approxEqual(a, b, tol = 1e-6) {
    if (a === b) return true;
    return Math.abs(a - b) < tol || Math.abs(a - b) < Math.abs(b) * 1e-9;
}

// ---- Independent arithmetic evaluator (shared) --------------
export function evalPlainExpr(raw) {
    let e = raw.trim();
    if (/\\frac|\\sqrt|%|\\%|[a-df-zA-DF-Z]|=|square|\\le|\\ge|\\approx/.test(e)) return null;
    e = e.replace(/\\times/g, '*').replace(/\\div/g, '/').replace(/×/g, '*').replace(/÷/g, '/');
    e = e.replace(/(\d+(?:\.\d+)?)\s*\^\s*\{?2\}?/g, '($1*$1)');
    e = e.replace(/−/g, '-');
    if (!/^[0-9+\-*/().\s]+$/.test(e)) return null;
    if (!/[\d)]\s*[-+*/]/.test(e)) return null;
    try {
        const v = Function(`"use strict"; return (${e});`)();
        return Number.isFinite(v) ? v : null;
    } catch { return null; }
}

export function evalNumericClue(clue) {
    const spans = [...clue.matchAll(/\$([^$]+)\$/g)].map(m => m[1]);
    if (spans.length !== 1) return null;
    return evalPlainExpr(spans[0]);
}

// ---- Structural invariants (shared) -------------------------
export function checkStructure(q, label, assert) {
    assert.ok(q.clue && q.clue.length > 0, `${label}: empty clue`);
    assert.ok(q.answer != null && String(q.answer).length > 0, `${label}: empty answer`);
    const ansStr = String(q.answer);
    assert.ok(!['NaN', 'Infinity', '-Infinity', 'null', 'undefined'].includes(ansStr),
        `${label}: bad answer "${ansStr}" for clue "${q.clue}"`);
    const disp = String(q.answerDisplay || q.answer);
    assert.ok(disp.length <= 60, `${label}: answerDisplay too long: "${disp}"`);
    if (q.diagram) {
        assert.ok(VALID_DIAGRAMS.has(q.diagram.type),
            `${label}: unknown diagram type "${q.diagram.type}"`);
    }
}

// A question's answer as a plain lowercase word, for comparing with a classification.
// Multiple choice: the text of the correct option (answer is a letter). A "name and a
// reason" answer ("Numerical: the number of siblings is a count."): the part before the colon.
export function answerWord(q) {
    if (/\n\([A-D]\) /.test(String(q.clue))) {
        return String(q.answerDisplay).replace(/^\([A-D]\)\s*/, '').trim().toLowerCase();
    }
    return String(q.answer).split(':')[0].trim().toLowerCase();
}

// Parse the FIRST integer-list inline math span like "$3, 5, 7, 8$" → [3,5,7,8].
// Returns null if no such span exists.
export function parseDataList(clue) {
    for (const m of clue.matchAll(/\$([^$]+)\$/g)) {
        const s = m[1];
        // A list named after a set ("The scores for Set B are: $…$") compares two sets;
        // it is not a plain data set that the clue's statistic is asked about.
        if (/\bSet [A-Z]\b[^$]*$/.test(clue.slice(0, m.index))) continue;
        if (!/^[\d,\s.?-]+$/.test(s)) continue;
        if (!/,/.test(s)) continue;
        const items = s.split(',').map(t => t.trim()).filter(Boolean);
        if (items.length < 2) continue;
        if (items.some(t => t === '?')) continue;            // skip "find the missing value" lists
        const nums = items.map(Number);
        if (nums.every(Number.isFinite)) return nums;
    }
    return null;
}

