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

/** The sorted, unique AC codes taught by a list of sub-ops (each with an `outcome`). */
export function acCodesForOps(ops) {
    const codes = new Set();
    for (const op of ops) for (const c of acCodesFor(op.outcome)) codes.add(c);
    return [...codes].sort();
}

/** The AC codes one sub-op teaches (its NESA focus area's codes; [] when uncoded). */
export function acCodesOfOp(op) {
    return acCodesFor(op.outcome);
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
