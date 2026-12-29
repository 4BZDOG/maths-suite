// =============================================================
// core/classSizes.js — the class sizes a teacher has printed for, kept in this browser
//
// The count itself goes back to 1 on each visit, so a class set is never printed (or taken from the
// quota) by surprise. The last few sizes stay as buttons beside Copies of each. Pure.
// =============================================================
export const CLASS_SIZES_KEY = 'mathsSuiteClassSizesV1';
export const CLASS_SIZES_KEPT = 3;

const _valid = n => Number.isInteger(n) && n > 1 && n <= 200;

/** The stored sizes, the latest first. Anything that is not a size is dropped. */
export function readClassSizes(raw) {
    let list = null;
    try { list = JSON.parse(raw); } catch { /* unreadable: none */ }
    return Array.isArray(list) ? [...new Set(list.filter(_valid))].slice(0, CLASS_SIZES_KEPT) : [];
}

/** The text to store once `size` copies have printed. */
export function rememberClassSize(raw, size) {
    return JSON.stringify([...new Set([size, ...readClassSizes(raw)])].filter(_valid).slice(0, CLASS_SIZES_KEPT));
}
