// =============================================================
// generators/mathsQuestionGen.js
// The question dispatcher: generateMathsQuestions() picks a sub-op,
// calls the topic's generator (generators/topics/), mixes in the
// exam-style variants (generators/exam/), and post-processes and
// de-duplicates each question (generators/engine/).
// =============================================================

import { SUB_OPS, isSubOpAllowed } from './subOps.js';
import { mulberry32, rc } from './genUtils.js';
import { EXAM_OPS, EXAM_SHARE } from './exam/index.js';
import { repeatKey } from './repeatKey.js';
import { finishQuestion, isPrintableAnswer } from './engine/postprocess.js';
import { questionFamily, createVarietyGuard, templateSig, spreadPage } from './engine/variety.js';
import { TOPICS } from './topics/index.js';

// SUB_OPS (selectable sub-operations per topic) lives in ./subOps.js and is
// re-exported here so existing importers keep working.
const LINEAR_SOLVE = /(?:^|\n|:)\s*\$-?\d+[a-z]\s*[+-]\s*\d+\s*=\s*-?\d+\$\.?$/;

export { SUB_OPS };

const ALL_SUBTOPICS = Object.keys(TOPICS);

// Re-exported so callers keep importing it from here.
export { questionFamily };

/**
 * Generate maths questions.
 * @param {object} opts
 * @param {string}  opts.subTopic    - 'All' | any key of TOPICS (generators/topics/index.js)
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

    // subTopics array takes priority over subTopic string
    let subtopics;
    if (subTopics && subTopics.length > 0) {
        subtopics = subTopics.filter(t => TOPICS[t]);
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
    // lasts, then up to MAX_SAME_TEMPLATE per template however it is worded, then up to
    // MAX_SAME_SHAPE per wording so a small pool still fills its page.
    const variety = createVarietyGuard({ avoidShapes, avoidFamilies });
    // With several topics, a bare "solve ax + b = c" counts as one idea whatever the letter or
    // wording, so Algebra and Equations do not print two side by side. A one-topic page keeps them.
    const mixedPage = subtopics.length > 1;
    const acceptedKeys = [];
    let attempts = 0;
    let planIdx = 0;
    const maxAttempts = count * 20;
    const strictUntil = count * 6;
    const midUntil = count * 12;

    // Adds a candidate unless it repeats a question or a template already on this page.
    const acceptCandidate = ({ q, st, diff, pickedKey, ans, displayStr, rk }) => {
        if (seenClues.has(q.clue)) return false;
        if (rk != null && seenRepeatKeys.has(rk)) return false;
        const pass = attempts <= strictUntil ? true : attempts <= midUntil ? 'mid' : false;
        if (!variety.admit(q.clue, pickedKey, pass, templateSig(pickedKey, q.clue, displayStr, q.diagram),
            q.idea ?? (mixedPage && LINEAR_SOLVE.test(q.clue) ? 'ax+b=c' : null))) return false;

        seenClues.add(q.clue);
        if (rk != null) { seenRepeatKeys.add(rk); acceptedKeys.push(rk); }
        results.push({
            id: 'gen_' + results.length + '_' + (seed || Date.now()),
            topic: st,                          // the topic the user selected (SUB_OPS key)
            category: TOPICS[st].category,     // colour group for the sheet's topic pill
            difficulty: diff,
            clue: q.clue || '',
            answer: ans,
            answerDisplay: displayStr,
            notes: st,
            subOp: pickedKey,
            diagram: q.diagram || null,
            ...(q.answerDiagram && { answerDiagram: q.answerDiagram }),   // the drawing finished, for a question answered by drawing
            worked: q.worked || null,
            unit: q.unit || null,
            ...(q.marks && { marks: q.marks }),   // Stage 6 (core/marks.js)
            ...(q.partMarks && { partMarks: q.partMarks }),
            ...(q.guide && { guide: q.guide }),
            ...noWorkingField(q),
            ...(q.hintSwap && { hintSwap: q.hintSwap }),   // the clue with its formula hint switched (formulaHints.js)
        });
        return true;
    };

    // A Hard sheet with a Year 12 topic has a long question in parts: when its first `count` have none,
    // up to three times as many more are tried, and the first long one takes the place of the last.
    const wantLong = stage === 'Stage 6' && difficulty === 'Hard' && count > 1 && subtopics.some(t => /^(?:Std [12]|\w+ 12|Ext 2) /.test(t));
    const noLong = () => wantLong && attempts < count * 9 && !results.some(q => q.partMarks);

    while (attempts < maxAttempts && (results.length < count || noLong())) {
        attempts++;
        // Advance planIdx on every attempt so a failing topic doesn't block the whole run
        const st = topicPlan[planIdx % topicPlan.length];
        planIdx++;
        const diff = rc(rng, diffs);
        const ops = TOPICS[st]?.ops;
        if (!ops) continue;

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
            const ctx = { stage, includePath, showFormulas };
            const entry = EXAM_OPS[st]?.[key] || null;
            let examTried = false;
            if (entry && (entry.exclusive || rng() < EXAM_SHARE)) { examTried = true; q = entry.fn(rng, diff, ctx); }
            if (!q && !entry?.exclusive) q = ops[key]?.(rng, diff, ctx) ?? null;
            if (!q && entry && !examTried) q = entry.fn(rng, diff, ctx);
        } catch (e) { console.error(e); continue; }
        if (!q) continue;
        if (results.length >= count && !q.partMarks) continue;
        // Rounding note, formula hint, tidy maths, punctuation, units (engine/postprocess.js).
        let ans, displayStr, final;
        ({ q, ans, displayStr, final } = finishQuestion(q, st, pickedKey, diff, showFormulas));
        if (!isPrintableAnswer(ans, displayStr, final)) continue;

        if (seenClues.has(q.clue)) continue;

        // Same maths and same answer as a question already on the page (e.g.
        // "Evaluate $5^0$" and "Find the value of $5^0$"): redraw. Bounded by
        // maxAttempts, so a small pool yields a shorter page instead of looping.
        const rk = repeatKey({ clue: q.clue, answer: ans, answerDisplay: displayStr, diagram: q.diagram });
        const cand = { q, st, diff, pickedKey, ans, displayStr, rk };
        // Printed elsewhere in the export: hold it back while fresh questions last.
        if (rk != null && batchKeys.has(rk) && !seenRepeatKeys.has(rk)) { reserve.push(cand); continue; }
        if (acceptCandidate(cand) && results.length > count) results.splice(count - 1, 1);
    }

    // The export's pool ran short: fill the page with held-back repeats (never twice on this page).
    for (const cand of reserve) {
        if (results.length >= count) break;
        acceptCandidate(cand);
    }

    // Order the band so the questions a page prints first do not bunch one sub-op, template or
    // explain-the-error form together (engine/variety.js); the band holds the same questions.
    const spread = spreadPage(results);
    // A long question in parts (Year 12, Hard) is among the first two, so every page of them prints one.
    const longAt = spread.findIndex(q => q.partMarks);
    if (longAt > 1) spread.splice(1, 0, ...spread.splice(longAt, 1));
    results.splice(0, results.length, ...spread);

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
