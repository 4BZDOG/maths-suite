// =============================================================
// core/presets.js — Curriculum presets: ready-made selections by NESA focus area
//
// A preset names the focus-area codes it teaches (for example MA4-INT-C-01),
// and the question types it turns on are every sub-op that teaches one of
// those codes at that stage, under the same stage and Path rules the sidebar
// uses (generators/subOps.js). So a preset can never pull in content its
// stage does not cover, and adding a question type that teaches a listed code
// adds it to the preset too.
//
// Pure logic: no DOM. The sidebar card is ui/presetsPanel.js; applying a
// preset is main.js → restoreSnapshot() (core/history.js), the same path as
// undo and redo, so Undo puts the previous selection back.
//
// Pro gating is FEATURE.CURRICULUM_PRESETS in payments/config.js; the few in
// FREE_LIMITS.PRESETS are free. Teachers' own saved setups (core/savedSetups.js)
// are free up to FREE_LIMITS.SAVED_SETUPS, then FEATURE.SAVED_SETUPS.
// =============================================================
import { ALL_SUBTOPICS, SUB_OPS } from '../generators/mathsQuestionGen.js';
import { defaultSubOpKeys, isSubOpActive, subOpCodeIn } from '../generators/subOps.js';
import { STAGE_TOPICS, findOutcome } from './outcomes.js';

/** Stages a preset can belong to, in the order the picker lists them. */
export const PRESET_STAGES = ['Stage 4', 'Stage 5'];

/**
 * Each preset: { id, stage, label, codes, path? }.
 *   id     stable, lower-case, never renamed once shipped
 *   stage  'Stage 4' or 'Stage 5'
 *   label  the picker's name, in sentence case
 *   codes  NESA focus-area codes the preset teaches (each must exist for the stage)
 *   path   true for Stage 5 Path presets (they switch on Include Path content)
 */
export const CURRICULUM_PRESETS = Object.freeze([
    // ---- Stage 4 (Years 7–8) -----------------------------------------------
    { id: 's4-integers',        stage: 'Stage 4', label: 'Integers, BODMAS and divisibility', codes: ['MA4-INT-C-01'] },
    { id: 's4-fractions',       stage: 'Stage 4', label: 'Fractions, decimals and percentages', codes: ['MA4-FRC-C-01'] },
    { id: 's4-ratios',          stage: 'Stage 4', label: 'Ratios and rates',                   codes: ['MA4-RAT-C-01'] },
    { id: 's4-indices',         stage: 'Stage 4', label: 'Indices, primes and HCF',            codes: ['MA4-IND-C-01'] },
    { id: 's4-algebra',         stage: 'Stage 4', label: 'Algebra basics',                     codes: ['MA4-ALG-C-01'] },
    { id: 's4-equations',       stage: 'Stage 4', label: 'Equations',                          codes: ['MA4-EQU-C-01'] },
    { id: 's4-patterns',        stage: 'Stage 4', label: 'Patterns and linear rules',          codes: ['MA4-LIN-C-01'] },
    { id: 's4-measurement',     stage: 'Stage 4', label: 'Length, perimeter and area',         codes: ['MA4-LEN-C-01', 'MA4-ARE-C-01'] },
    { id: 's4-volume',          stage: 'Stage 4', label: 'Volume and capacity',                codes: ['MA4-VOL-C-01'] },
    { id: 's4-geometry',        stage: 'Stage 4', label: 'Angles and geometric properties',    codes: ['MA4-ANG-C-01', 'MA4-GEO-C-01'] },
    { id: 's4-pythagoras',      stage: 'Stage 4', label: "Pythagoras' theorem",                codes: ['MA4-PYT-C-01'] },
    { id: 's4-data',            stage: 'Stage 4', label: 'Data displays and statistics',       codes: ['MA4-DAT-C-01', 'MA4-DAT-C-02'] },
    { id: 's4-probability',     stage: 'Stage 4', label: 'Probability',                        codes: ['MA4-PRO-C-01'] },

    // ---- Stage 5 Core (Years 9–10) -----------------------------------------
    { id: 's5-indices',         stage: 'Stage 5', label: 'Indices and algebraic indices',      codes: ['MA5-IND-C-01'] },
    { id: 's5-expanding',       stage: 'Stage 5', label: 'Expanding and algebraic fractions',  codes: ['MA5-ALG-C-01'] },
    { id: 's5-equations',       stage: 'Stage 5', label: 'Solving equations',                  codes: ['MA5-EQU-C-01'] },
    { id: 's5-linear',          stage: 'Stage 5', label: 'Linear relationships',               codes: ['MA5-LIN-C-01', 'MA5-LIN-C-02'] },
    { id: 's5-nonlinear',       stage: 'Stage 5', label: 'Non-linear relationships',           codes: ['MA5-NLI-C-01', 'MA5-NLI-C-02'] },
    { id: 's5-financial',       stage: 'Stage 5', label: 'Financial maths',                    codes: ['MA5-FIN-C-01', 'MA5-FIN-C-02'] },
    { id: 's5-significant',     stage: 'Stage 5', label: 'Significant figures and scientific notation', codes: ['MA5-MAG-C-01'] },
    { id: 's5-area-volume',     stage: 'Stage 5', label: 'Area and volume',                    codes: ['MA5-ARE-C-01', 'MA5-VOL-C-01'] },
    { id: 's5-trigonometry',    stage: 'Stage 5', label: 'Trigonometry',                       codes: ['MA5-TRG-C-01', 'MA5-TRG-C-02'] },
    { id: 's5-statistics',      stage: 'Stage 5', label: 'Statistics and data analysis',       codes: ['MA5-DAT-C-01', 'MA5-DAT-C-02'] },
    { id: 's5-probability',     stage: 'Stage 5', label: 'Probability',                        codes: ['MA5-PRO-C-01'] },

    // ---- Stage 5 Path (Stage 6 Standard, Advanced and Extension) -----------
    { id: 'p5-factorising',     stage: 'Stage 5', path: true, label: 'Factorising and special products', codes: ['MA5-ALG-P-01', 'MA5-ALG-P-02'] },
    { id: 'p5-indices-surds',   stage: 'Stage 5', path: true, label: 'Negative indices and surds',       codes: ['MA5-IND-P-01', 'MA5-IND-P-02'] },
    { id: 'p5-equations',       stage: 'Stage 5', path: true, label: 'Quadratic and simultaneous equations', codes: ['MA5-EQU-P-02'] },
    { id: 'p5-inequalities',    stage: 'Stage 5', path: true, label: 'Inequalities and cubic equations', codes: ['MA5-EQU-P-01'] },
    { id: 'p5-lines',           stage: 'Stage 5', path: true, label: 'Equations of lines',               codes: ['MA5-LIN-P-01'] },
    { id: 'p5-nonlinear-graphs', stage: 'Stage 5', path: true, label: 'Parabolas and graph features',   codes: ['MA5-NLI-P-01'] },
    { id: 'p5-variation',       stage: 'Stage 5', path: true, label: 'Variation and rates of change',    codes: ['MA5-RAT-P-01', 'MA5-RAT-P-02'] },
    { id: 'p5-trig-rules',      stage: 'Stage 5', path: true, label: 'Sine, cosine and area rules',      codes: ['MA5-TRG-P-01'] },
    { id: 'p5-trig-exact',      stage: 'Stage 5', path: true, label: 'Exact values and trig graphs',     codes: ['MA5-TRG-P-02'] },
    { id: 'p5-solids',          stage: 'Stage 5', path: true, label: 'Pyramids, cones, spheres and their surface areas', codes: ['MA5-VOL-P-01', 'MA5-ARE-P-01'] },
    { id: 'p5-geometry',        stage: 'Stage 5', path: true, label: 'Congruence, proofs and circle theorems', codes: ['MA5-GEO-P-01', 'MA5-GEO-P-02', 'MA5-CIR-P-01'] },
    { id: 'p5-stats-prob',      stage: 'Stage 5', path: true, label: 'Two-way tables, Venn diagrams and statistical inquiry', codes: ['MA5-PRO-P-01', 'MA5-DAT-P-01'] },
    { id: 'p5-logarithms',      stage: 'Stage 5', path: true, label: 'Logarithms',                       codes: ['MA5-LOG-P-01'] },
    { id: 'p5-polynomials',     stage: 'Stage 5', path: true, label: 'Polynomials',                      codes: ['MA5-POL-P-01'] },
    { id: 'p5-networks',        stage: 'Stage 5', path: true, label: 'Networks',                         codes: ['MA5-NET-P-01'] },
    { id: 'p5-functions',       stage: 'Stage 5', path: true, label: 'Functions',                        codes: ['MA5-FNC-P-01'] },
]);

/** The preset with this id, or null. */
export function findPreset(id) {
    return CURRICULUM_PRESETS.find(p => p.id === id) ?? null;
}

/** The group a preset is listed under in the picker: 'Stage 4', 'Stage 5 Core' or 'Stage 5 Path'. */
export function presetGroup(preset) {
    if (preset.stage === 'Stage 4') return 'Stage 4';
    return preset.path ? 'Stage 5 Path' : 'Stage 5 Core';
}

/**
 * The presets for one stage: Stage 4's, or Stage 5's Core and Path presets. The
 * picker lists only these, so applying a preset never changes the stage behind
 * the teacher's back.
 */
export function presetsForStage(stage) {
    return CURRICULUM_PRESETS.filter(p => p.stage === stage);
}

/**
 * The sub-ops a preset turns on, grouped by topic: { [topic]: [opKey, …] }.
 * Only ops active for the preset's stage and Path setting count, so a Stage 4
 * preset never selects a Stage 5-only question type.
 */
export function presetOps(preset) {
    const picked = {};
    const includePath = !!preset.path;
    for (const topic of STAGE_TOPICS[preset.stage] ?? []) {
        const keys = (SUB_OPS[topic] ?? [])
            .filter(op => isSubOpActive(op, preset.stage, includePath) && preset.codes.includes(subOpCodeIn(op, preset.stage)))
            .map(op => op.key);
        if (keys.length) picked[topic] = keys;
    }
    return picked;
}

/**
 * The selection a preset applies, in the shape core/historyCore.js restores:
 * { selectedTopics, selectedSubOps, stage, includePath, selectedOutcomes }.
 * A topic's sub-op list is stored only when it differs from the stage's default,
 * the same rule syncSettingsFromDOM() uses, so defaults stay defaults.
 * The pages-per-difficulty setting is not part of a preset.
 */
export function presetSelection(preset) {
    const stage = preset.stage;
    const includePath = !!preset.path;
    const picked = presetOps(preset);
    const selectedTopics = {};
    const selectedSubOps = {};
    for (const topic of ALL_SUBTOPICS) {
        const keys = picked[topic] ?? [];
        selectedTopics[topic] = keys.length > 0;
        if (!(STAGE_TOPICS[stage] ?? []).includes(topic) || !SUB_OPS[topic]) continue;
        const defaults = defaultSubOpKeys(topic, stage, includePath);
        const isDefault = keys.length === defaults.length && defaults.every(k => keys.includes(k));
        if (!isDefault) selectedSubOps[topic] = keys;
    }
    return { selectedTopics, selectedSubOps, stage, includePath, selectedOutcomes: {} };
}

/** The focus areas a preset teaches, as { code, name } for the picker card. */
export function presetFocusAreas(preset) {
    return preset.codes.map(code => {
        const outcome = findOutcome(code, preset.stage);
        return { code, name: outcome?.contentLabel ?? code };
    });
}

/** Topics a preset turns on, in sidebar order, and how many question types it adds. */
export function presetSummary(preset) {
    const picked = presetOps(preset);
    const topics = ALL_SUBTOPICS.filter(t => picked[t]);
    const questionTypes = topics.reduce((n, t) => n + picked[t].length, 0);
    return { topics, questionTypes };
}
