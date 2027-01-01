// =============================================================
// test/regression/sweep.mjs — generate worksheet exports and check what they print.
//
// Seven modes cover what a teacher can print:
//   stage1, stage2, stage3  the primary stages
//   std11   Year 11 Mathematics Standard
//   stage4  Stage 4 strands (no Path, no Stage 4 review)
//   stage5  Stage 5 strands (no Path)
//   path    Stage 5 with the Path focus areas switched on
//   review  Stage 5 with Stage 4 review content ticked explicitly
// Each mode runs SEEDS_PER_MODE seeds. A seed picks 1–4 topics from the mode's
// pool, plus a random paper, column count, pages-per-band and (half the time) a
// shuffled order for the Easy, Medium and Hard pages, and prints COPIES
// sets through the real export path (createQuestionSets, the repeat keys of
// earlier sets, and the layout engine). Several copies matter: the cross-set
// repeat guard runs out of questions from the third set on.
//
// FIXED plans add one single-topic review export per review topic, ten copies
// each, so that case is always covered whatever the random draw.
//
// Everything is deterministic: the same plan always prints the same sets.
// =============================================================
import { runExport } from '../_pdfHarness.mjs';
import { SUB_OPS, isSubOpActive, isReviewOp } from '../../generators/subOps.js';
import { getTopicsForStage, getReviewTopics } from '../../core/outcomes.js';
import { mulberry32 } from '../../generators/genUtils.js';
import { geometryFindings, pageFindings, pageRole, pillBand, previewFindings, setFindings, truncationFindings } from './checks.mjs';

export const SEEDS_PER_MODE = 20;
export const COPIES = 5;
const FIXED_COPIES = 10;
const PAGE_W = { a4: 210, letter: 215.9 }, PAGE_H = { a4: 297, letter: 279.4 };
const MARGIN = 10;
const TRIANGLE_TYPES = ['general-triangle', 'right-triangle'];

const topicsWhere = (pred) => Object.keys(SUB_OPS).filter(t => SUB_OPS[t].some(pred));

/** Stage 4 review ops in Stage 5, by topic: they print only when ticked explicitly. */
export function reviewOps() {
    const out = {};
    for (const t of Object.keys(SUB_OPS)) {
        const keys = SUB_OPS[t].filter(op => isReviewOp(op, 'Stage 5')).map(op => op.key);
        if (keys.length) out[t] = keys;
    }
    return out;
}

/** A course's own topics, without the Year 11 ones it lists as review (std11 covers those). */
const ownTopics = (course) => { const review = getReviewTopics('Stage 6', course); return getTopicsForStage('Stage 6', course).filter(t => !review.includes(t)); };

/** The mode table: stage, Path switch, topic pool and any explicit review ticks. */
export const MODES = {
    stage4: {
        stage: 'Stage 4', includePath: false,
        pool: () => topicsWhere(op => isSubOpActive(op, 'Stage 4', false)),
        subOps: () => ({}),
    },
    stage5: {
        stage: 'Stage 5', includePath: false,
        pool: () => topicsWhere(op => isSubOpActive(op, 'Stage 5', false)),
        subOps: () => ({}),
    },
    path: {
        stage: 'Stage 5', includePath: true,
        pool: () => topicsWhere(op => op.pathway === 'path' && isSubOpActive(op, 'Stage 5', true)),
        subOps: () => ({}),
    },
    review: {
        stage: 'Stage 5', includePath: false,
        pool: () => Object.keys(reviewOps()),
        subOps: () => reviewOps(),
    },
    // The primary stages come last, so the seeds of the modes above draw the same plans as before.
    stage1: {
        stage: 'Stage 1', includePath: false,
        pool: () => topicsWhere(op => isSubOpActive(op, 'Stage 1', false)),
        subOps: () => ({}),
    },
    stage2: {
        stage: 'Stage 2', includePath: false,
        pool: () => topicsWhere(op => isSubOpActive(op, 'Stage 2', false)),
        subOps: () => ({}),
    },
    stage3: {
        stage: 'Stage 3', includePath: false,
        pool: () => topicsWhere(op => isSubOpActive(op, 'Stage 3', false)),
        subOps: () => ({}),
    },
    // Year 11 Standard, the course state.course starts on (core/senior.js).
    std11: {
        stage: 'Stage 6', course: 'std-11', includePath: false,
        pool: () => getTopicsForStage('Stage 6', 'std-11'),
        subOps: () => ({}),
    },
    std1: { stage: 'Stage 6', course: 'std1-12', includePath: false, pool: () => ownTopics('std1-12'), subOps: () => ({}) },
    std2: { stage: 'Stage 6', course: 'std2-12', includePath: false, pool: () => ownTopics('std2-12'), subOps: () => ({}) },
    adv11: { stage: 'Stage 6', course: 'adv-11', includePath: false, pool: () => ownTopics('adv-11'), subOps: () => ({}) },
    adv12: { stage: 'Stage 6', course: 'adv-12', includePath: false, pool: () => ownTopics('adv-12'), subOps: () => ({}) },
    ext11: { stage: 'Stage 6', course: 'ext1-11', includePath: false, pool: () => ownTopics('ext1-11'), subOps: () => ({}) },
    ext12: { stage: 'Stage 6', course: 'ext1-12', includePath: false, pool: () => ownTopics('ext1-12'), subOps: () => ({}) },
    ext2: { stage: 'Stage 6', course: 'ext2-12', includePath: false, pool: () => ownTopics('ext2-12'), subOps: () => ({}) },
};

/** The export a seed asks for: topics, sub-ops and page settings, all drawn from one PRNG. */
export function planFor(modeName, seed) {
    const mode = MODES[modeName];
    const modeIndex = Object.keys(MODES).indexOf(modeName);
    const rng = mulberry32(seed * 7919 + modeIndex * 104729 + 1);
    const shuffled = [...mode.pool()];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const k = 1 + Math.floor(rng() * 4);
    const topics = shuffled.slice(0, Math.min(k, shuffled.length));
    const allOps = mode.subOps();
    return {
        mode: modeName, seed,
        exportSeed: 1000 + seed * 7, copies: COPIES,
        stage: mode.stage, course: mode.course, includePath: mode.includePath,
        topics, subOps: Object.fromEntries(topics.filter(t => allOps[t]).map(t => [t, allOps[t]])),
        paperSize: rng() < 0.5 ? 'a4' : 'letter',
        cols: rng() < 0.5 ? 1 : 2,
        questionsPerSet: rng() < 0.5 ? 1 : 2,
        pageOrder: pageOrderFor(rng),
    };
}

/**
 * Page Order for a plan: half the time the default (Easy, Medium, Hard), otherwise the bands in a
 * shuffled order. The key is last half the time, otherwise at a random place among the four.
 * The numbering, the key and the page tabs all follow the printed order.
 */
function pageOrderFor(rng) {
    const bands = ['easy', 'medium', 'hard'];
    if (rng() >= 0.5) {
        for (let i = bands.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [bands[i], bands[j]] = [bands[j], bands[i]];
        }
    }
    if (rng() < 0.5) return [...bands, 'key'];
    const at = Math.floor(rng() * (bands.length + 1));
    return [...bands.slice(0, at), 'key', ...bands.slice(at)];
}

/** One review topic on its own, ten copies: the repeat guard running out of questions. */
export function fixedPlan(topic) {
    return {
        mode: 'review', seed: `single ${topic}`,
        exportSeed: 3, copies: FIXED_COPIES,
        stage: 'Stage 5', includePath: false,
        topics: [topic], subOps: { [topic]: reviewOps()[topic] },
        paperSize: 'a4', cols: 2, questionsPerSet: 1,
    };
}

/**
 * David's case (Dec 2026): Stage 5 with only the nine Stage 4 review topics ticked, every
 * review skill on, ten sets. Nothing is stored per sub-op (the defaults apply), so the
 * export must build each set from those defaults, not from a saved list.
 */
const REVIEW_NINE = ['Integers', 'Decimals', 'Fractions', 'Percentages', 'Ratios & Rates', 'Length', 'Time', "Pythagoras' Theorem", 'Data Classification and Visualisation'];
export function stage4ReviewTenSetsPlan() {
    return {
        mode: 'review-ten', seed: 'stage 4 review, 10 sets',
        exportSeed: 1007, copies: 10,
        stage: 'Stage 5', includePath: false,
        topics: REVIEW_NINE, subOps: {},
        paperSize: 'a4', cols: 2, questionsPerSet: 1,
    };
}

/**
 * Runs one plan through the harness and every check.
 * Returns { where, mode, findings: [{ check, where, detail }], stats }.
 */
export function runPlan(plan) {
    const where = `${plan.mode}#${plan.seed}`;
    const r = runExport({
        generate: true, count: plan.copies, seed: plan.exportSeed,
        stage: plan.stage, course: plan.course, includePath: plan.includePath, topics: plan.topics,
        subOps: plan.subOps, paperSize: plan.paperSize, cols: plan.cols,
        questionsPerSet: plan.questionsPerSet, pageOrder: plan.pageOrder, previewCheck: true,
    });
    const W = PAGE_W[plan.paperSize], H = PAGE_H[plan.paperSize];
    const findings = [];
    const add = (f, at) => findings.push({ check: f.check, where: at, detail: f.detail });

    // Each page's copy and difficulty: the pill names the band. A copy starts where its sets do
    // (r.copyPages); the key can come first in a copy, so the key does not mark the end of one.
    let band = null;
    r.pages.forEach((page, i) => {
        const copy = r.copyPages.slice(1).filter(p => p <= i).length;
        const role = pageRole(page);
        const pill = pillBand(page);
        if (role === 'band' && pill) band = pill;
        const at = `${where} copy ${copy + 1} p${i + 1} ${role === 'key' ? 'key' : band}`;
        for (const f of pageFindings(page, { role, band })) add(f, at);
        for (const f of geometryFindings(page, { W, H, M: MARGIN, band: role === 'key' ? null : band })) add(f, at);
    });

    // What the sweep looked at, so a silent pipeline cannot pass as clean.
    const stats = { pages: r.total, copies: r.copies.length, questions: 0, triangles: 0, centNotes: 0, diagrams: 0, previews: r.planned ? 1 : 0 };
    r.copies.forEach((sets, c) => {
        if (!sets) return;
        for (const q of [...sets.easy, ...sets.medium, ...sets.hard]) {
            stats.questions++;
            if (q.diagram) stats.diagrams++;
            if (q.diagram && TRIANGLE_TYPES.includes(q.diagram.type)) stats.triangles++;
            if (/to (?:\{\{constraint:)?the nearest cent(?:\}\})?\./.test(q.clue)) stats.centNotes++;
        }
        for (const f of setFindings(sets, { stage: plan.stage, includePath: plan.includePath })) add(f, `${where} copy ${c + 1}`);
    });
    // Every set that was asked for must print questions (a blank set is a failure).
    r.copies.forEach((sets, c) => {
        if (!sets) return;
        const n = sets.easy.length + sets.medium.length + sets.hard.length;
        if (n === 0) add({ check: 'empty-set', detail: `set ${c + 1} printed no questions` }, `${where} copy ${c + 1}`);
    });
    for (const f of truncationFindings(r.pages, r.copies)) add(f, where);
    // The preview's page fit against what copy 1 prints (the preview shows the same questions).
    for (const f of previewFindings(r.pages.slice(0, r.copyPages[1] ?? r.pages.length), r.planned)) add(f, `${where} copy 1`);
    return { where, mode: plan.mode, findings, stats };
}

/** Every random plan (MODES × SEEDS_PER_MODE), then the fixed single-topic plans. */
export function sweep({ seeds = SEEDS_PER_MODE } = {}) {
    const runs = [];
    for (const mode of Object.keys(MODES)) {
        for (let seed = 1; seed <= seeds; seed++) runs.push(runPlan(planFor(mode, seed)));
    }
    for (const topic of Object.keys(reviewOps())) runs.push(runPlan(fixedPlan(topic)));
    runs.push(runPlan(stage4ReviewTenSetsPlan()));
    return runs;
}

/** True when an allowlist entry covers a finding: same check id, and `match` (if given) appears in its location or text. */
export function matches(entry, f) {
    if (entry.check !== f.check) return false;
    return !entry.match || `${f.where} ${f.detail}`.includes(entry.match);
}

/** The findings no allowlist entry covers. */
export function unexpectedFindings(findings, allowances) {
    return findings.filter(f => !allowances.some(a => matches(a, f)));
}

/** Allowlist entries that match no finding: the fix has landed, so the entry should go. */
export function unusedAllowances(findings, allowances) {
    return allowances.filter(a => !findings.some(f => matches(a, f)));
}
