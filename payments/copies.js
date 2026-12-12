// =============================================================
// payments/copies.js — copy allowance wording and reply handling
//
// Pure (no DOM, no network), so the tests can check exactly what a teacher
// reads when an export is refused. The network calls live in payments/stripe.js.
// =============================================================
import { TIER, COPY_ALLOWANCE } from './config.js';

const WINDOW_WORDS = {
    week:  { adjective: 'weekly',  period: 'this week',  unit: 'a week'  },
    month: { adjective: 'monthly', period: 'this month', unit: 'a month' },
};

/**
 * A Sydney calendar date as words: "2026-12-14" → "Monday 14 December".
 * The date has no time of day, so it is formatted in UTC to avoid any shift.
 * @param {string} ymd  YYYY-MM-DD
 * @returns {string}
 */
export function formatResetDate(ymd) {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Intl.DateTimeFormat('en-AU', {
        timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long',
    }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * The sentence a teacher reads when the worker refuses an export.
 * @param {{window:string, copies:number, tier?:string, remaining:Object, resetsOn:Object}} refusal
 *        The worker's 429 body.
 * @returns {string}
 */
export function copyLimitMessage({ window: windowKey, copies, tier, remaining, resetsOn }) {
    const words = WINDOW_WORDS[windowKey] ?? WINDOW_WORDS.week;
    const left  = Math.max(0, remaining?.[windowKey] ?? 0);
    const head  = left === 0
        ? `You have used all the copies for ${words.period}.`
        : `This export needs ${copies} copies, but only ${left} are left for ${words.period}.`;
    const reset = `Your ${words.adjective} allowance resets on ${formatResetDate(resetsOn[windowKey])}.`;
    const upgrade = tier === TIER.FREE
        ? ` Pro allows ${COPY_ALLOWANCE[TIER.PRO][windowKey]} ${words.unit}.`
        : '';
    return `${head} ${reset}${upgrade}`;
}

/**
 * Reads a reserve reply.
 *  - 2xx with a body → 'ok' (a receipt token, or no token when the tier is uncapped)
 *  - 429 with a body → 'limit' (the allowance is full)
 *  - anything else   → 'unchecked' (the export is allowed; a broken worker never blocks teachers)
 * @param {number} status
 * @param {object|null} body
 * @returns {{status:'ok'|'limit'|'unchecked', token:string|null, body:object|null}}
 */
export function reserveOutcome(status, body) {
    if (status === 429 && body) return { status: 'limit', token: null, body };
    if (status >= 200 && status < 300 && body) return { status: 'ok', token: body.token ?? null, body };
    return { status: 'unchecked', token: null, body: null };
}
