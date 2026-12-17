// =============================================================
// generators/mathsQuestionGen.js
// The question dispatcher: generateMathsQuestions() picks a sub-op,
// calls the topic's generator (generators/topics/), mixes in the
// exam-style variants (generators/exam/), and post-processes and
// de-duplicates each question (generators/engine/).
// =============================================================

import { SUB_OPS, isSubOpAllowed } from './subOps.js';
import { mulberry32, rc, resetFresh } from './genUtils.js';
import { EXAM_OPS, EXAM_SHARE } from './exam/index.js';
import { repeatKey } from './repeatKey.js';
import { finishQuestion, isPrintableAnswer } from './engine/postprocess.js';
import { questionFamily, createVarietyGuard } from './engine/variety.js';
import { genGeometry } from './topics/measurement/geometryEngine.js';
import { genDecimals } from './topics/number/decimals.js';
import { genFractions } from './topics/number/fractions.js';
import { genIntegers } from './topics/number/integers.js';
import { genPercentages } from './topics/number/percentages.js';
import { genRatiosRates } from './topics/number/ratiosRates.js';
import { genRounding } from './topics/number/rounding.js';
import { genDataViz } from './topics/statistics/dataViz.js';
import { genProbability } from './topics/statistics/probability.js';
import { genStatistics } from './topics/statistics/statistics.js';
import { genFinancial } from './topics/finance/financial.js';
import { genArea } from './topics/measurement/area.js';
import { genLength } from './topics/measurement/length.js';
import { genProperties } from './topics/measurement/properties.js';
import { genPythagoras } from './topics/measurement/pythagoras.js';
import { genTime } from './topics/measurement/time.js';
import { genTrigonometry } from './topics/measurement/trigonometry.js';
import { genVolume } from './topics/measurement/volume.js';
import { genAlgebra } from './topics/algebra/algebra.js';
import { genAlgebraicIndices } from './topics/algebra/algebraicIndices.js';
import { genEquations } from './topics/algebra/equations.js';
import { genIndices } from './topics/algebra/indices.js';
import { genLinear } from './topics/algebra/linear.js';
import { genNonLinear } from './topics/algebra/nonLinear.js';
import { genFunctions } from './topics/path/functions.js';
import { genLogarithms } from './topics/path/logarithms.js';
import { genNetworks } from './topics/path/networks.js';
import { genPolynomials } from './topics/path/polynomials.js';
import { genVariation } from './topics/path/variation.js';

// SUB_OPS (selectable sub-operations per topic) lives in ./subOps.js and is
// re-exported here so existing importers keep working.
export { SUB_OPS };

// ============================================================
// DISPATCH table
// ============================================================
const GENERATORS = {
    'Integers':                 genIntegers,
    'Decimals':                 genDecimals,
    'Rounding':                 genRounding,
    'Fractions':                genFractions,
    'Percentages':              genPercentages,
    'Algebra':                  genAlgebra,
    'Geometry':                 genGeometry,
    'Statistics':               genStatistics,
    'Financial Maths':          genFinancial,
    'Trigonometry':             genTrigonometry,
    'Non-linear Relationships': genNonLinear,
    'Probability':              genProbability,
    'Ratios & Rates':           genRatiosRates,
    // 2022-syllabus focus areas (additive — see comment near SUB_OPS)
    'Indices':                          genIndices,
    'Algebraic Indices':                genAlgebraicIndices,
    'Equations':                        genEquations,
    'Linear Relationships':             genLinear,
    'Properties of Geometrical Figures': genProperties,
    'Variation & Rates of Change':      genVariation,
    // Measurement & Space focus areas (NESA structure). Area / Pythagoras
    // reuse the geometry engine; Length / Volume / Time are standalone.
    'Length':                           genLength,
    'Area':                             genArea,
    'Volume':                           genVolume,
    'Time':                             genTime,
    "Pythagoras' Theorem":              genPythagoras,
    // Statistics & Probability focus areas
    'Data Classification and Visualisation': genDataViz,
    // Stage 5 Path new topics
    'Networks':                 genNetworks,
    'Polynomials':              genPolynomials,
    'Logarithms':               genLogarithms,
    'Functions':                genFunctions,
};

// Map generator sub-topic → clue bank topic field
const TOPIC_MAP = {
    'Integers':                 'Number',
    'Decimals':                 'Number',
    'Rounding':                 'Number',
    'Fractions':                'Number',
    'Percentages':              'Number',
    'Algebra':                  'Algebra',
    'Geometry':                 'Geometry',
    'Statistics':               'Statistics',
    'Financial Maths':          'Financial Maths',
    'Trigonometry':             'Trigonometry',
    'Non-linear Relationships': 'Algebra',
    'Probability':              'Probability',
    'Ratios & Rates':           'Number',
    'Indices':                          'Algebra',
    'Algebraic Indices':                'Algebra',
    'Equations':                        'Algebra',
    'Linear Relationships':             'Algebra',
    'Properties of Geometrical Figures': 'Geometry',
    'Variation & Rates of Change':      'Algebra',
    'Length':                           'Geometry',
    'Area':                             'Geometry',
    'Volume':                           'Geometry',
    'Time':                             'Geometry',
    "Pythagoras' Theorem":              'Geometry',
    'Data Classification and Visualisation': 'Statistics',
    'Networks':                 'Algebra',
    'Polynomials':              'Algebra',
    'Logarithms':               'Algebra',
    'Functions':                'Algebra',
};

const ALL_SUBTOPICS = Object.keys(GENERATORS);

// Re-exported so callers keep importing it from here.
export { questionFamily };

/**
 * Generate maths questions.
 * @param {object} opts
 * @param {string}  opts.subTopic    - 'All' | any key of GENERATORS
 * @param {string}  opts.difficulty  - 'All' | 'Easy' | 'Medium' | 'Hard'
 * @param {number}  opts.count       - number of questions to generate
 * @param {number}  [opts.seed]      - optional seed (uses Date.now() if omitted)
 * @param {object}  [opts.subOpsFilter] - { topic: [allowedOpKeys] } or null for all
 * @param {string}  [opts.stage]     - 'Stage 4' | 'Stage 5' (default 'Stage 4')
 * @param {boolean} [opts.includePath] - include Stage 5 Path ops (default false)
 * @returns {Array} clue bank items
 */
export function generateMathsQuestions({ subTopic = 'All', subTopics = null, subOpsFilter = null, difficulty = 'All', count = 10, seed, showFormulas, stage = 'Stage 4', includePath = false, avoidKeys = null, avoidShapes = null, avoidFamilies = null } = {}) {
    const rng = mulberry32(seed != null ? seed : Date.now());
    resetFresh();   // context variety is per worksheet

    // subTopics array takes priority over subTopic string
    let subtopics;
    if (subTopics && subTopics.length > 0) {
        subtopics = subTopics.filter(t => GENERATORS[t]);
        if (subtopics.length === 0) subtopics = ALL_SUBTOPICS;
    } else {
        subtopics = subTopic === 'All' ? ALL_SUBTOPICS : [subTopic];
    }

    // Filter to topics that have at least one op available for the current stage.
    // Stage 4 review ops (Stage 5 only) count only when named in subOpsFilter.
    subtopics = subtopics.filter(t => {
        const ops = SUB_OPS[t];
        if (!ops) return false;
        const named = subOpsFilter?.[t] || [];
        return ops.some(op => isSubOpAllowed(op, stage, includePath, named.includes(op.key)));
    });

    const diffs = difficulty === 'All' ? ['Easy', 'Medium', 'Hard'] : [difficulty];

    // Build a balanced topic plan: cycle through shuffled topics so every
    // topic appears roughly equally — avoids 4× rounding with 0× algebra.
    function shuffled(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    const topicPlan = [];
    if (subtopics.length === 0) return Object.assign([], { _shapes: [], _keys: [], _families: [] });
    while (topicPlan.length < count) topicPlan.push(...shuffled(subtopics));

    const results = [];
    const seenClues = new Set();
    // Maths key + answer of each accepted question on this page. `avoidKeys` holds
    // the keys already printed elsewhere in the same export (other sets). That is a
    // preference, not a rule: a candidate that only collides with it is held in
    // `reserve` and used at the end if the pool runs short, so a small pool still
    // fills its page. A blank page is worse than a repeat across sets.
    const seenRepeatKeys = new Set();
    const batchKeys = new Set(avoidKeys || []);
    const reserve = [];
    // Variety floor (engine/variety.js): one question per template while the strict pass
    // lasts, then up to MAX_SAME_SHAPE per template so a small pool still fills its page.
    const variety = createVarietyGuard({ avoidShapes, avoidFamilies });
    const acceptedKeys = [];
    let attempts = 0;
    let planIdx = 0;
    const maxAttempts = count * 20;
    const strictUntil = count * 6;

    // Adds a candidate unless it repeats a question or a template already on this page.
    const acceptCandidate = ({ q, st, diff, pickedKey, ans, displayStr, rk }) => {
        if (seenClues.has(q.clue)) return false;
        if (rk != null && seenRepeatKeys.has(rk)) return false;
        if (!variety.admit(q.clue, pickedKey, attempts <= strictUntil)) return false;

        seenClues.add(q.clue);
        if (rk != null) { seenRepeatKeys.add(rk); acceptedKeys.push(rk); }
        results.push({
            id: 'gen_' + results.length + '_' + (seed || Date.now()),
            topic: st,                          // the topic the user selected (SUB_OPS key)
            category: TOPIC_MAP[st] || 'Number', // colour group for the sheet's topic pill
            difficulty: diff,
            clue: q.clue || '',
            answer: ans,
            answerDisplay: displayStr,
            notes: st,
            subOp: pickedKey,
            diagram: q.diagram || null,
            worked: q.worked || null,
            unit: q.unit || null,
            ...noWorkingField(q),
        });
        return true;
    };

    while (results.length < count && attempts < maxAttempts) {
        attempts++;
        // Advance planIdx on every attempt so a failing topic doesn't block the whole run
        const st = topicPlan[planIdx % topicPlan.length];
        planIdx++;
        const diff = rc(rng, diffs);
        const gen = GENERATORS[st];
        if (!gen) continue;

        // Compute stage-allowed keys for this topic. A Stage 4 review op is
        // allowed only when the caller names it in subOpsFilter.
        const userFilter = subOpsFilter?.[st] || null;
        const stageAllowedKeys = (SUB_OPS[st] || [])
            .filter(op => isSubOpAllowed(op, stage, includePath, !!userFilter?.includes(op.key)))
            .map(op => op.key);

        // Intersect with user's sub-op filter if present.
        // Always pass an explicit list (never null) so wrappers don't
        // mis-detect "no filter" as "S4-only" for Stage 5 topics.
        const allowedOps = userFilter
            ? userFilter.filter(k => stageAllowedKeys.includes(k))
            : stageAllowedKeys;
        if (allowedOps.length === 0) continue;

        let q = null;
        let pickedKey = null;
        try {
            // Pick one allowed op first, uniformly and in canonical (teaching)
            // order, so every ticked op gets a fair share of the page whatever
            // the generator's internal weighting, and tick order never changes
            // a seed's output. Then:
            // - exam-style variants (generators/exam/): an exclusive op (one the
            //   topic's own generator does not know) always routes to its exam
            //   generator; an extra variant of an existing op does so
            //   EXAM_SHARE of the time;
            // - otherwise the topic's own generator makes a question for that op;
            // - if it has nothing at this difficulty, the exam variant gets a
            //   second chance, so a difficulty only the exam module covers
            //   still fills the page.
            const key = rc(rng, stageAllowedKeys.filter(k => allowedOps.includes(k)));
            pickedKey = key;
            const entry = EXAM_OPS[st]?.[key] || null;
            let examTried = false;
            if (entry && (entry.exclusive || rng() < EXAM_SHARE)) { examTried = true; q = entry.fn(rng, diff, { stage }); }
            if (!q && !entry?.exclusive) q = gen(rng, diff, [key], { showFormulas, stage, includePath });
            if (!q && entry && !examTried) q = entry.fn(rng, diff, { stage });
        } catch (e) { console.error(e); continue; }
        if (!q) continue;
        // Rounding note, formula hint, tidy maths, punctuation, units (engine/postprocess.js).
        let ans, displayStr;
        ({ q, ans, displayStr } = finishQuestion(q, st, pickedKey, diff, showFormulas));
        if (!isPrintableAnswer(ans, displayStr)) continue;

        if (seenClues.has(q.clue)) continue;

        // Same maths and same answer as a question already on the page (e.g.
        // "Evaluate $5^0$" and "Find the value of $5^0$"): redraw. Bounded by
        // maxAttempts, so a small pool yields a shorter page instead of looping.
        const rk = repeatKey({ clue: q.clue, answer: ans, answerDisplay: displayStr, diagram: q.diagram });
        const cand = { q, st, diff, pickedKey, ans, displayStr, rk };
        // Printed elsewhere in the export: hold it back while fresh questions last.
        if (rk != null && batchKeys.has(rk) && !seenRepeatKeys.has(rk)) { reserve.push(cand); continue; }
        acceptCandidate(cand);
    }

    // The export's pool ran short: fill the page with held-back repeats (never twice on this page).
    for (const cand of reserve) {
        if (results.length >= count) break;
        acceptCandidate(cand);
    }

    results._requested = count;
    // The shapes and repeat keys this band used, so the next band of the set can avoid them.
    results._shapes = variety.shapes;
    results._keys = acceptedKeys;
    results._families = variety.families;
    results._failCount = count - results.length;
    return results;
}

/**
 * Carries a generator's `noWorking: true` flag onto the dispatcher's question
 * record. The field is spread in only when set, so other records are unchanged.
 * noWorking means the question needs no working area (PDF and preview).
 */
export function noWorkingField(q) {
    return q && q.noWorking ? { noWorking: true } : {};
}

export { ALL_SUBTOPICS };

/**
 * The three difficulty bands of one worksheet, built in turn. A later band avoids the maths
 * (repeat keys) and the clue templates (shapes) of the earlier bands, so no template repeats
 * across Easy, Medium and Hard. The preview and the PDF both build sets this way.
 */
export function generateSetBands({ count, seed, avoidKeys = null, ...opts }) {
    const gen = (difficulty, s, keys, shapes, families) =>
        generateMathsQuestions({ ...opts, difficulty, count, seed: s, avoidKeys: keys, avoidShapes: shapes, avoidFamilies: families });
    const easy = gen('Easy', seed, avoidKeys, null, null);
    const keysSoFar = [...(avoidKeys || []), ...easy._keys];
    const medium = gen('Medium', seed + 1, keysSoFar, easy._shapes, easy._families);
    const hard = gen('Hard', seed + 2, [...keysSoFar, ...medium._keys], [...easy._shapes, ...medium._shapes],
        [...easy._families, ...medium._families]);
    return { easy, medium, hard };
}
