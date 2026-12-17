// =============================================================
// generators/shared/retry.js
// The one retry rule for generators. An attempt that drew numbers it
// can't use returns RETRY; retry() then runs it again with the same
// arguments, so it draws the next random numbers. After `limit`
// attempts it gives up and returns null, and the dispatcher picks
// another question. This replaced self-recursion, which had no limit
// in most generators (refactor step 4).
// =============================================================

export const RETRY = Symbol('retry');

export function retry(attempt, limit) {
    for (let i = 0; i < limit; i++) {
        const q = attempt();
        if (q !== RETRY) return q;
    }
    return null;
}
