// =============================================================
// core/acFilter.js — the Australian Curriculum (AC) code picker in the sidebar.
//
// A topic's question types (sub-ops) each teach a NESA focus area, and
// core/acara.js maps each focus area to AC codes. The picker lists the AC
// codes a topic covers, and ticking codes filters that topic's question types
// to the ones that teach a ticked code. Pure data (no DOM), so it is unit-tested
// in test/ac-filter.test.mjs.
// =============================================================
import { acCodesFor, AC_DESCRIPTORS } from './acara.js';
import { opOutcomeCodesIn } from './outcomes.js';

// The NESA codes an op teaches in the stage the picker is shown for. Without a topic and stage
// (the older callers) it is the op's own code.
function nesaCodesOf(op, ctx) {
    if (!ctx || !ctx.topic || !ctx.stage) return op.outcome ? [op.outcome] : [];
    return opOutcomeCodesIn(ctx.topic, op, ctx.stage);
}

/**
 * The sorted, unique AC codes taught by a list of sub-ops (each with an `outcome`).
 * Pass { topic, stage } to read the codes in that stage (see opOutcomeCodesIn).
 */
export function acCodesForOps(ops, ctx) {
    const codes = new Set();
    for (const op of ops) for (const n of nesaCodesOf(op, ctx)) for (const c of acCodesFor(n)) codes.add(c);
    return [...codes].sort();
}

/**
 * The AC codes one sub-op teaches ([] when uncoded). Pass { topic, stage } to read them in
 * that stage, so a Stage 4 row never shows a Year 9 or 10 code from a Stage 5 tag.
 */
export function acCodesOfOp(op, ctx) {
    if (!ctx || !ctx.topic || !ctx.stage) return [...new Set(acCodesFor(op.outcome))].sort();
    const codes = new Set();
    for (const n of nesaCodesOf(op, ctx)) for (const c of acCodesFor(n)) codes.add(c);
    return [...codes].sort();
}

/**
 * Whether a sub-op matches the selected AC codes. An empty selection matches
 * everything; otherwise the op must teach at least one selected code.
 * @param {{outcome?: string|null}} op
 * @param {Set<string>} selected
 */
export function opMatchesAc(op, selected) {
    if (!selected || selected.size === 0) return true;
    return acCodesOfOp(op).some(c => selected.has(c));
}

/** The descriptor text for an AC code, or '' when the code is unknown. */
export function acDescriptor(code) {
    return AC_DESCRIPTORS[code]?.text ?? '';
}
