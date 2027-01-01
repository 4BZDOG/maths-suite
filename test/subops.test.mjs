// Sub-operation table: structure, gating, group metadata and teaching-order snapshot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUB_OPS, activeSubOps, groupSubOps } from '../generators/subOps.js';
import { SUB_OPS as SUB_OPS_VIA_GEN, generateMathsQuestions, ALL_SUBTOPICS } from '../generators/mathsQuestionGen.js';
import { SUB_OPS as SUB_OPS_VIA_STATE } from '../core/state.js';
import { STAGE_IDS } from '../core/stages.js';

// Expected NESA teaching order per topic (Stage 4 first, then Stage 5; Path ops sit in
// teaching order too, and the sidebar groups them into their own tier).
// Update deliberately when the sequence is revised; keys must never be renamed.
const EXPECTED_ORDER = {
    'Integers': ['order-compare', 'add', 'subtract', 'multiply', 'divide', 'bodmas', 'directed-context'],
    'Decimals': ['place-value', 'add-subtract', 'multiply-divide'],
    'Rounding': ['nearest', 'decimal-places', 'sig-figs', 'sci-notation', 'measurement-error'],
    'Fractions': ['simplify-convert', 'fraction-of', 'add-subtract', 'multiply-divide'],
    'Percentages': ['fdp-convert-order', 'find-pct', 'increase-decrease', 'reverse-change'],
    'Algebra': ['terminology', 'word-expression', 'substitution', 'like-terms', 'multiply-terms', 'indices-laws', 'expand-simplify', 'expand', 'special-products', 'alg-fractions-core', 'factorise-hcf', 'factorise-bracket', 'factorise-grouping', 'factorise', 'factorise-nonmonic', 'alg-fractions', 'solve', 'quadratic-solve', 'simultaneous', 'surds-simplify', 'surds-operate', 'surds-rationalise'],
    'Geometry': ['angles', 'area-perimeter', 'circles', 'pythagoras', 'surface-area', 'composite-volume', 'similar-triangles'],
    'Statistics': ['mode-range', 'mean-median', 'stem-leaf', 'frequency-histogram', 'iqr', 'five-number-summary', 'box-plot', 'std-dev', 'compare-data', 'bivariate', 'scatter', 'line-of-best-fit', 'statistical-inquiry', 'distribution-shape'],
    'Financial Maths': ['markup-profit', 'gst', 'currency', 'income-types', 'wages', 'commission', 'income-tax', 'simple-interest', 'compound-interest', 'simple-vs-compound', 'compound-period', 'depreciation', 'term-payments', 'loans-bnpl'],
    'Trigonometry': ['trig-ratios', 'find-side', 'find-angle', 'applications', 'exact-values', 'sine-rule', 'cosine-rule', 'area-rule', 'elevation-depression', 'bearings', 'trig-3d', 'obtuse-angles', 'trig-equations', 'trig-graphs'],
    'Non-linear Relationships': ['parabola-features', 'table-equation', 'growth-decay', 'match-graph', 'identify-graph', 'exponential-graph', 'identify-graph-path', 'parabola-sketch'],
    'Probability': ['theoretical', 'experimental', 'complementary', 'multi-event', 'replacement', 'tree-grid', 'venn', 'two-way', 'conditional'],
    'Ratios & Rates': ['simplify', 'equivalent', 'unit-ratio', 'divide-ratio', 'map-scale', 'unit-rate', 'speed', 'distance-time-graph'],
    'Indices': ['divisibility', 'primes', 'hcf-lcm', 'indices-evaluate', 'roots', 'indices-multiply', 'indices-divide', 'indices-power', 'indices-zero', 'indices-negative', 'indices-fraction'],
    'Algebraic Indices': ['alg-multiply', 'alg-divide', 'alg-power', 'alg-coefficients', 'alg-zero', 'alg-negative', 'alg-negative-evaluate', 'alg-fraction'],
    'Equations': ['one-step', 'two-step', 'brackets', 'both-sides', 'fractions', 'substitution', 'word-problems', 'inequalities', 'simultaneous', 'quadratic-square', 'complete-square', 'quad-formula', 'simultaneous-nonlinear', 'change-subject', 'cubic-equations'],
    'Linear Relationships': ['pattern-rule', 'plot-line', 'intercepts', 'linear-models', 'gradient-two-points', 'midpoint', 'distance', 'line-equation', 'graph-gradient-intercept', 'equation-from-gp', 'general-form', 'parallel-perp'],
    'Properties of Geometrical Figures': ['angles', 'classify-shapes', 'quad-properties', 'angle-sums', 'exterior-angle', 'angle-pairs', 'congruent-tests', 'proof-reasons', 'similar-ratio', 'similar-area-volume', 'circle-geometry', 'circle-reasons'],
    'Variation & Rates of Change': ['direct-variation', 'inverse-variation', 'rates-of-change', 'rate-graphs'],
    'Length': ['unit-convert', 'perimeter', 'circumference', 'composite-perimeter'],
    'Area': ['area-perimeter', 'circles', 'composite-area', 'area-units', 'nets', 'surface-area', 'surface-area-path'],
    'Volume': ['views', 'prism', 'capacity', 'cylinder', 'composite-removed', 'pyramid', 'cone', 'sphere'],
    'Time': ['convert', 'duration', 'zones'],
    "Pythagoras' Theorem": ['identify', 'hypotenuse', 'short-side', 'triads'],
    'Data Classification and Visualisation': ['data-type', 'tally', 'frequency-total', 'dot-plot-read', 'column-line', 'sector-divided', 'graph-choice'],
    'Networks': ['degree-sum', 'euler-trail', 'euler'],
    'Polynomials': ['degree', 'remainder', 'factor-theorem'],
    'Logarithms': ['evaluate', 'laws', 'solve', 'exp-equations-logs'],
    'Functions': ['evaluate', 'inverse-composite', 'domain-range', 'hyperbola', 'circle'],
    'Whole Numbers': ['place-value', 'order-compare', 'partition', 'rounding', 'decimals', 'factors', 'negatives', 'percentages'],
    'Shapes and Area': ['shape-features', 'symmetry', 'area', 'area-triangles', 'transform'],
    'Length and Perimeter': ['length', 'perimeter', 'fraction-length', 'position', 'angles'],
    'Addition and Subtraction': ['mental', 'written', 'missing', 'problems', 'decimals'],
    'Multiplication and Division': ['groups', 'facts', 'divide', 'multiply', 'decimals-x', 'order-ops'],
    'Primary 3D Shapes': ['objects', 'nets', 'capacity', 'volume'],
    'Primary Time and Mass': ['mass', 'clock-time', 'time-units', 'time-24', 'duration'],
    'Primary Chance': ['chance-words', 'outcomes', 'experiments', 'probability'],
    'Primary Data': ['sort-tally', 'picture-graph', 'column-graph', 'dot-plot', 'line-graph', 'interpret'],
    'Primary Fractions': ['parts', 'frac-line', 'equivalent', 'mixed', 'compare', 'add-sub', 'fraction-of'],
    'Std 11 Data': ['sampling', 'displays', 'centre', 'quartiles'],
    'Std 11 Earning': ['pay', 'commission', 'loading', 'tax', 'refund'],
    'Std 11 Linear': ['gradient', 'graphing', 'models', 'variation'],
    'Std 11 Managing': ['prices', 'terms', 'vehicle', 'bills', 'budgets'],
    'Std 11 Measurement': ['units', 'area', 'surface', 'volume', 'trapezoidal'],
    'Std 11 Networks': ['terms', 'shortest', 'spanning'],
    'Std 11 Time': ['elapsed', 'location', 'zones'],
    'Std 11 Formulas': ['substitute', 'speed', 'bac', 'medication', 'subject', 'worded'],
    'Std 1 Bivariate': ['variables', 'scatter', 'fit'],
    'Std 2 Bivariate': ['scatter', 'pearson', 'regression'],
    'Std 1 Algebra': ['simultaneous', 'breakeven', 'practical'],
    'Std 2 Algebra': ['simultaneous', 'exponential', 'quadratic', 'reciprocal'],
    'Std 1 Ratios': ['ratio', 'scale', 'rates', 'speed'],
    'Std 2 Ratios': ['ratio', 'scale', 'rates', 'speed'],
    'Std 2 Flow': ['terms', 'maximum', 'capacity'],
    'Std 2 Critical Path': ['project', 'starts', 'critical'],
    'Std 1 Investment': ['simple', 'compound', 'compare'],
    'Std 1 Loans': ['straight', 'declining', 'loans', 'cards'],
    'Std 2 Investment': ['interest', 'shares', 'depreciation', 'loans', 'cards'],
    'Std 2 Annuities': ['model', 'factors', 'decide'],
    'Std 1 Triangles': ['pythagoras', 'trig', 'practical'],
    'Std 2 Trigonometry': ['right', 'sine', 'cosine', 'area', 'bearings'],
    'Std 1 Probability': ['simple', 'two-stage', 'frequency'],
    'Std 2 Probability': ['multistage', 'tables', 'frequency'],
    'Std 2 Normal Distribution': ['features', 'z', 'rule'],
    'Adv 11 Functions': ['indices', 'quadratics', 'functions', 'lines', 'curves', 'circles', 'types', 'models'],
    'Adv 11 Trigonometry': ['exact', 'any', 'rules', 'radians', 'graphs'],
    'Adv 11 Identities': ['identities', 'prove', 'equations'],
    'Adv 11 Differentiation': ['principles', 'rules', 'tangents', 'stationary', 'motion'],
    'Adv 11 Logarithms': ['laws', 'equations', 'exp-graphs', 'log-graphs'],
    'Adv 11 Transformations': ['moves', 'dilations', 'combined', 'circles'],
    'Adv 11 Probability': ['sets', 'conditional', 'random', 'summary'],
    'Adv 12 Waves and Scales': ['waves', 'solve', 'periodic', 'scales'],
    'Adv 12 Series': ['sigma', 'arithmetic', 'geometric', 'limits'],
    'Adv 12 Differentiation': ['exponential', 'logarithmic', 'trig', 'mixed'],
    'Adv 12 Integration': ['primitives', 'definite', 'functions', 'areas'],
    'Adv 12 Calculus Applications': ['concavity', 'optimise', 'rates', 'motion'],
    'Adv 12 Random Variables': ['discrete', 'continuous', 'normal'],
    'Adv 12 Finance': ['compound', 'annuities', 'loans'],
    'Ext 11 Functions': ['graphs', 'inverse', 'parametric', 'inequalities'],
    'Ext 11 Polynomials': ['graphs', 'theorems', 'zeroes'],
    'Ext 11 Trigonometry': ['space', 'compound', 'equations'],
    'Ext 11 Counting': ['factorial', 'permutations', 'combinations', 'probability'],
    'Ext 11 Binomial Theorem': ['expand', 'term', 'identities'],
    'Ext 12 Proof by Induction': ['sums', 'multiples', 'errors'],
    'Ext 12 Vectors': ['notation', 'combine', 'scalar', 'motion'],
    'Ext 12 Inverse Trigonometry': ['values', 'graphs', 'compose'],
    'Ext 12 Calculus Skills': ['derivatives', 'substitution', 'inverse', 'squares'],
    'Ext 12 Applications of Calculus': ['multiplicity', 'rates', 'volumes', 'equations'],
    'Ext 12 Binomial Distribution': ['binomial', 'sampling', 'clt'],
    'Ext 2 Proof': ['language', 'methods', 'inequality', 'induction'],
    'Ext 2 Vectors': ['lines', 'spheres', 'geometry'],
    'Ext 2 Complex Numbers': ['arithmetic', 'polar', 'equations', 'powers', 'loci'],
    'Ext 2 Integration': ['products', 'substitution', 'partial', 'parts'],
    'Ext 2 Mechanics': ['forces', 'harmonic', 'smooth', 'resisted', 'projectiles'],
};

// Gating snapshot per topic: keys of Stage-5-only ops (s5), Stage-4-only ops
// shown as Stage 4 review in Stage 5 (s4), and Path ops (path). Ops with no
// `stages` are in both stages and appear in none of the three lists.
const EXPECTED_GATING = {
    'Integers': { s5: [], s4: ['order-compare', 'add', 'subtract', 'multiply', 'divide', 'bodmas', 'directed-context'], path: [] },
    'Decimals': { s5: [], s4: ['place-value', 'add-subtract', 'multiply-divide'], path: [] },
    'Rounding': { s5: ['sig-figs', 'sci-notation', 'measurement-error'], s4: ['nearest', 'decimal-places'], path: [] },
    'Fractions': { s5: [], s4: ['simplify-convert', 'fraction-of', 'add-subtract', 'multiply-divide'], path: [] },
    'Percentages': { s5: [], s4: ['fdp-convert-order', 'find-pct', 'increase-decrease', 'reverse-change'], path: [] },
    'Algebra': { s5: ['indices-laws', 'expand', 'special-products', 'alg-fractions-core', 'factorise-bracket', 'factorise-grouping', 'factorise', 'factorise-nonmonic', 'alg-fractions', 'quadratic-solve', 'simultaneous', 'surds-simplify', 'surds-operate', 'surds-rationalise'], s4: ['terminology', 'word-expression', 'substitution', 'like-terms', 'multiply-terms', 'factorise-hcf'], path: ['special-products', 'factorise-bracket', 'factorise-grouping', 'factorise', 'factorise-nonmonic', 'alg-fractions', 'quadratic-solve', 'simultaneous', 'surds-simplify', 'surds-operate', 'surds-rationalise'] },
    'Geometry': { s5: ['surface-area', 'composite-volume', 'similar-triangles'], s4: ['angles', 'pythagoras'], path: [] },
    'Statistics': { s5: ['iqr', 'five-number-summary', 'box-plot', 'std-dev', 'compare-data', 'bivariate', 'scatter', 'line-of-best-fit', 'statistical-inquiry', 'distribution-shape'], s4: ['mode-range', 'mean-median', 'stem-leaf'], path: ['statistical-inquiry'] },
    'Financial Maths': { s5: ['currency', 'income-types', 'simple-interest', 'compound-interest', 'wages', 'commission', 'income-tax', 'simple-vs-compound', 'compound-period', 'depreciation', 'term-payments', 'loans-bnpl'], s4: [], path: [] },
    'Trigonometry': { s5: ['trig-ratios', 'find-side', 'find-angle', 'applications', 'exact-values', 'sine-rule', 'cosine-rule', 'area-rule', 'elevation-depression', 'bearings', 'trig-3d', 'obtuse-angles', 'trig-equations', 'trig-graphs'], s4: [], path: ['exact-values', 'sine-rule', 'cosine-rule', 'area-rule', 'trig-3d', 'obtuse-angles', 'trig-equations', 'trig-graphs'] },
    'Non-linear Relationships': { s5: ['parabola-features', 'table-equation', 'growth-decay', 'match-graph', 'identify-graph', 'exponential-graph', 'identify-graph-path', 'parabola-sketch'], s4: [], path: ['parabola-features', 'identify-graph-path'] },
    'Probability': { s5: ['multi-event', 'replacement', 'tree-grid', 'venn', 'two-way', 'conditional'], s4: ['theoretical', 'experimental', 'complementary'], path: ['venn', 'two-way', 'conditional'] },
    'Ratios & Rates': { s5: [], s4: ['simplify', 'equivalent', 'unit-ratio', 'divide-ratio', 'map-scale', 'unit-rate', 'speed', 'distance-time-graph'], path: [] },
    'Indices': { s5: ['indices-negative', 'indices-fraction'], s4: ['divisibility', 'primes', 'hcf-lcm', 'indices-evaluate', 'roots', 'indices-multiply', 'indices-divide', 'indices-power'], path: ['indices-fraction'] },
    'Algebraic Indices': { s5: ['alg-multiply', 'alg-divide', 'alg-power', 'alg-coefficients', 'alg-zero', 'alg-negative', 'alg-negative-evaluate', 'alg-fraction'], s4: [], path: ['alg-negative', 'alg-negative-evaluate', 'alg-fraction'] },
    'Equations': { s5: ['both-sides', 'inequalities', 'simultaneous', 'complete-square', 'quad-formula', 'simultaneous-nonlinear', 'change-subject', 'cubic-equations'], s4: ['one-step', 'two-step', 'quadratic-square'], path: ['inequalities', 'simultaneous', 'complete-square', 'quad-formula', 'simultaneous-nonlinear', 'change-subject', 'cubic-equations'] },
    'Linear Relationships': { s5: ['plot-line', 'gradient-two-points', 'midpoint', 'distance', 'line-equation', 'graph-gradient-intercept', 'equation-from-gp', 'general-form', 'parallel-perp'], s4: ['pattern-rule'], path: ['equation-from-gp', 'general-form'] },
    'Properties of Geometrical Figures': { s5: ['congruent-tests', 'proof-reasons', 'similar-ratio', 'similar-area-volume', 'circle-geometry', 'circle-reasons'], s4: ['angles', 'classify-shapes', 'quad-properties', 'angle-sums', 'exterior-angle', 'angle-pairs'], path: ['congruent-tests', 'proof-reasons', 'similar-area-volume', 'circle-geometry', 'circle-reasons'] },
    'Variation & Rates of Change': { s5: ['direct-variation', 'inverse-variation', 'rates-of-change', 'rate-graphs'], s4: [], path: ['direct-variation', 'inverse-variation', 'rates-of-change', 'rate-graphs'] },
    'Length': { s5: [], s4: ['unit-convert', 'perimeter', 'circumference', 'composite-perimeter'], path: [] },
    'Area': { s5: ['nets', 'surface-area', 'surface-area-path'], s4: ['area-units'], path: ['surface-area-path'] },
    'Volume': { s5: ['composite-removed', 'pyramid', 'cone', 'sphere'], s4: ['views'], path: ['pyramid', 'cone', 'sphere'] },
    'Time': { s5: [], s4: ['convert', 'duration', 'zones'], path: [] },
    "Pythagoras' Theorem": { s5: [], s4: ['identify', 'hypotenuse', 'short-side', 'triads'], path: [] },
    'Data Classification and Visualisation': { s5: [], s4: ['data-type', 'tally', 'frequency-total', 'dot-plot-read', 'column-line', 'sector-divided', 'graph-choice'], path: [] },
    'Networks': { s5: ['degree-sum', 'euler-trail', 'euler'], s4: [], path: ['degree-sum', 'euler-trail', 'euler'] },
    'Polynomials': { s5: ['degree', 'remainder', 'factor-theorem'], s4: [], path: ['degree', 'remainder', 'factor-theorem'] },
    'Logarithms': { s5: ['evaluate', 'laws', 'solve', 'exp-equations-logs'], s4: [], path: ['evaluate', 'laws', 'solve', 'exp-equations-logs'] },
    'Functions': { s5: ['evaluate', 'inverse-composite', 'domain-range', 'hyperbola', 'circle'], s4: [], path: ['evaluate', 'inverse-composite', 'domain-range', 'hyperbola', 'circle'] },
};

const sorted = (a) => [...a].sort();

test('SUB_OPS is re-exported unchanged through the generator and core/state', () => {
    assert.equal(SUB_OPS_VIA_GEN, SUB_OPS);
    assert.equal(SUB_OPS_VIA_STATE, SUB_OPS);
});

test('every topic with sub-ops has a generator and vice versa', () => {
    assert.deepEqual(sorted(Object.keys(SUB_OPS)), sorted(ALL_SUBTOPICS));
});

test('order matches the expected teaching-sequence snapshot, topic by topic', () => {
    assert.deepEqual(sorted(Object.keys(SUB_OPS)), sorted(Object.keys(EXPECTED_ORDER)));
    for (const [topic, keys] of Object.entries(EXPECTED_ORDER)) {
        assert.deepEqual(SUB_OPS[topic].map(o => o.key), keys, `order of ${topic}`);
    }
});

test('no duplicate keys or labels within a topic; entries are well-formed', () => {
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        const keys = ops.map(o => o.key), labels = ops.map(o => o.label);
        assert.equal(new Set(keys).size, keys.length, `duplicate key in ${topic}`);
        assert.equal(new Set(labels).size, labels.length, `duplicate label in ${topic}`);
        for (const o of ops) {
            assert.ok(o.key && typeof o.key === 'string', `${topic}: key`);
            assert.ok(o.label && typeof o.label === 'string', `${topic}/${o.key}: label`);
            assert.ok(o.pathway === undefined || o.pathway === 'path', `${topic}/${o.key}: pathway`);
            assert.ok(o.stages === undefined || (Array.isArray(o.stages) && o.stages.every(s => STAGE_IDS.includes(s))), `${topic}/${o.key}: stages`);
            assert.ok(o.group === undefined || (typeof o.group === 'string' && o.group.trim() === o.group && o.group), `${topic}/${o.key}: group`);
        }
    }
});

test('stage and Path gating matches the snapshot', () => {
    for (const topic of Object.keys(SUB_OPS)) {
        const ops = SUB_OPS[topic];
        const exp = EXPECTED_GATING[topic] || { s5: [], s4: [], path: [] };
        const only = (stage) => ops.filter(o => o.stages?.length === 1 && o.stages[0] === stage).map(o => o.key);
        assert.deepEqual(sorted(only('Stage 5')), sorted(exp.s5), `${topic} Stage 5-only keys`);
        assert.deepEqual(sorted(only('Stage 4')), sorted(exp.s4), `${topic} Stage 4-only (review) keys`);
        assert.deepEqual(sorted(ops.filter(o => o.pathway === 'path').map(o => o.key)), sorted(exp.path), `${topic} Path keys`);
        for (const o of ops.filter(o => o.pathway === 'path')) assert.deepEqual(o.stages, ['Stage 5'], `${topic}/${o.key}: Path implies Stage 5`);
    }
});

test('tiers: Path ops carry pathTags; no Path op is Stage 4 only', () => {
    // The sidebar renders Core, Path and Stage 4 review as separate tiers, so
    // array order need not put Path last. Each Path op must name its pathways.
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const o of ops.filter(o => o.pathway === 'path')) {
            assert.ok(Array.isArray(o.pathTags) && o.pathTags.length > 0, `${topic}/${o.key}: pathTags`);
            assert.ok(!(o.stages && o.stages.includes('Stage 4') && !o.stages.includes('Stage 5')), `${topic}/${o.key}: Path op is Stage 4 only`);
        }
    }
});

test('group metadata: contiguous, no group split across the list, no single run reused', () => {
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        const seen = new Set();
        for (const run of groupSubOps(ops)) {
            if (!run.group) continue;
            assert.ok(!seen.has(run.group), `${topic}: group "${run.group}" is not contiguous`);
            seen.add(run.group);
        }
        // Either every op is grouped or none is (no half-headed panels).
        const grouped = ops.filter(o => o.group).length;
        assert.ok(grouped === 0 || grouped === ops.length, `${topic}: mix of grouped and ungrouped ops`);
    }
});

test('groupSubOps / activeSubOps helpers', () => {
    const runs = groupSubOps([{ key: 'a', group: 'X' }, { key: 'b', group: 'X' }, { key: 'c' }, { key: 'd', group: 'Y' }]);
    assert.deepEqual(runs.map(r => [r.group, r.ops.map(o => o.key)]), [['X', ['a', 'b']], [null, ['c']], ['Y', ['d']]]);
    assert.deepEqual(groupSubOps([]), []);
    // Trigonometry is Stage 5 content: nothing is offered in Stage 4.
    assert.deepEqual(activeSubOps('Trigonometry', 'Stage 4', false), []);
    const s4 = activeSubOps('Probability', 'Stage 4', false).map(o => o.key);
    assert.deepEqual(s4, ['theoretical', 'experimental', 'complementary']);
    const s5 = activeSubOps('Trigonometry', 'Stage 5', false).map(o => o.key);
    // Path ops are hidden with Path off; right-angled bearings are Core.
    assert.ok(!s5.includes('sine-rule') && s5.includes('bearings'));
    assert.ok(activeSubOps('Trigonometry', 'Stage 5', true).some(o => o.key === 'sine-rule'));
    assert.deepEqual(activeSubOps('Nope', 'Stage 5', true), []);
});

test('every sub-op key is served by its topic generator (stage/Path aware)', () => {
    for (const [topic, ops] of Object.entries(SUB_OPS)) {
        for (const op of ops) {
            const stage = op.stages ? op.stages[0] : 'Stage 4';
            const includePath = op.pathway === 'path';
            let n = 0;
            for (const seed of [1, 2, 3]) {
                n += generateMathsQuestions({
                    subTopics: [topic], count: 8, seed, stage, includePath,
                    subOpsFilter: { [topic]: [op.key] },
                }).length;
            }
            assert.ok(n > 0, `${topic}/${op.key} produced no questions`);
        }
    }
});

test('selection order does not change which questions a fixed seed yields (non-Algebra topics)', () => {
    // The generator's pick for most topics is independent of the order of the
    // allowed-key list; Algebra builds its pool from it (documented in subOps.js).
    for (const topic of ['Statistics', 'Financial Maths', 'Trigonometry', 'Probability']) {
        const keys = activeSubOps(topic, 'Stage 5', true).map(o => o.key);
        const run = (list) => generateMathsQuestions({ subTopics: [topic], count: 10, seed: 11, stage: 'Stage 5', includePath: true, subOpsFilter: { [topic]: list } }).map(q => q.clue);
        assert.deepEqual(run(keys), run([...keys].reverse()), topic);
    }
});
