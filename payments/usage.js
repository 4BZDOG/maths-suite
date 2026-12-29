// =============================================================
// payments/usage.js — The worksheet quota: usage meter, print overview, plan dashboard
//
// Pure (no DOM, no network) so the tests can check exactly what a teacher sees.
//
// Where the numbers come from:
//   - the worker's GET /api/copies (getCopyStatus() in payments/stripe.js) once the
//     payment server is deployed: the account's real count, the one that is enforced;
//   - otherwise a tally kept in this browser (recordLocalExport()), so the meter
//     still shows what has been exported this week and month. It is never enforced.
//
// The Sydney week / month windows match the worker's (stripe-worker/index.js:
// weekKey, sydneyMonthKey, copyWindowResets); test/usage.test.mjs checks they agree.
// =============================================================
import { TIER, COPY_ALLOWANCE, PRICING, SAME_COPIES, quotaUnits } from './config.js';
import { formatResetDate } from './copies.js';

const SYDNEY_TZ     = 'Australia/Sydney';
const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** localStorage key of the in-browser tally. */
export const LOCAL_USAGE_KEY = 'mathsSuiteUsageV1';

function sydneyDay(d) {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
            timeZone: SYDNEY_TZ, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short',
        }).formatToParts(d).map(p => [p.type, p.value])
    );
    return {
        year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
        weekday: WEEKDAY_INDEX[parts.weekday],
    };
}

function _ymd(year, month, day) {
    return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

/** The Sydney Monday that starts the current week, as YYYY-MM-DD. */
export function weekKey(d = new Date()) {
    const { year, month, day, weekday } = sydneyDay(d);
    return _ymd(year, month, day - ((weekday + 6) % 7));
}

/** The current Sydney calendar month, as YYYY-MM. */
export function monthKey(d = new Date()) {
    const { year, month } = sydneyDay(d);
    return _ymd(year, month, 1).slice(0, 7);
}

/** The Sydney date each window restarts: the next Monday and the 1st of next month. */
export function windowResets(d = new Date()) {
    const { year, month, day, weekday } = sydneyDay(d);
    return {
        week:  _ymd(year, month, day + (7 - ((weekday + 6) % 7))),
        month: _ymd(year, month + 1, 1),
    };
}

/** "December" for the current Sydney month. */
export function monthName(d = new Date()) {
    return new Intl.DateTimeFormat('en-AU', { timeZone: SYDNEY_TZ, month: 'long' }).format(d);
}

// ---- In-browser tally ----------------------------------------

/**
 * Read the in-browser tally for the current windows. A tally from an earlier
 * week or month counts as zero.
 * @param {string|null} raw  the stored JSON, or null
 * @param {Date} [now]
 * @returns {{week:number, month:number, workedWeek:number, workedMonth:number}}
 */
export function readLocalUsage(raw, now = new Date()) {
    let t = null;
    try { t = raw ? JSON.parse(raw) : null; } catch { t = null; }
    const wk = weekKey(now), mo = monthKey(now);
    const sameWeek  = t?.week?.key  === wk;
    const sameMonth = t?.month?.key === mo;
    const n = v => (Number.isInteger(v) && v > 0 ? v : 0);
    return {
        week:        sameWeek  ? n(t.week.copies)   : 0,
        month:       sameMonth ? n(t.month.copies)  : 0,
        workedWeek:  sameWeek  ? n(t.week.worked)   : 0,
        workedMonth: sameMonth ? n(t.month.worked)  : 0,
    };
}

/**
 * The tally after an export, as the JSON to store.
 * @param {string|null} raw
 * @param {{copies:number, worked?:number}} exp
 * @param {Date} [now]
 * @returns {string}
 */
export function recordLocalExport(raw, { copies, worked = 0 }, now = new Date()) {
    const cur = readLocalUsage(raw, now);
    const c = Math.max(0, copies | 0), w = Math.max(0, worked | 0);
    return JSON.stringify({
        week:  { key: weekKey(now),  copies: cur.week  + c, worked: cur.workedWeek  + w },
        month: { key: monthKey(now), copies: cur.month + c, worked: cur.workedMonth + w },
    });
}

// ---- What the meter and dashboard show --------------------------

const LOW_SHARE = 0.2;

function _window(used, limit, pending, resetsOn) {
    const left   = Math.max(0, limit - used);
    const after  = used + pending;
    return {
        used, limit, left, pending, resetsOn,
        leftAfter: Math.max(0, limit - after),
        over:      after > limit,
        full:      used >= limit,
        // A fifth or less left: the count turns amber before it runs out.
        low:       limit - after <= limit * LOW_SHARE,
    };
}

/**
 * Everything the usage meter and the plan dashboard show.
 *
 * @param {object} args
 * @param {string} args.tier            current tier
 * @param {object|null} args.status     GET /api/copies body, or null when the worker did not answer
 * @param {{week:number, month:number, workedWeek:number, workedMonth:number}} [args.local]  in-browser tally
 * @param {number} [args.pending]       what the next export would use (quotaUnits)
 * @param {Date}   [args.now]
 * @returns {{capped:false, tier:string} | {
 *   capped:true, tier:string, source:'account'|'browser',
 *   month:object, week:object, binding:'week'|'month', worked:{week:number, month:number}}}
 */
export function usageView({ tier, status = null, local = null, pending = 0, now = new Date() }) {
    const allowance = COPY_ALLOWANCE[tier] ?? (tier === TIER.ADMIN ? null : COPY_ALLOWANCE[TIER.FREE]);
    if (!allowance) return { capped: false, tier };

    const fromAccount = !!(status?.used && status?.resetsOn);
    const used = fromAccount
        ? { week: status.used.week, month: status.used.month }
        : { week: local?.week ?? 0, month: local?.month ?? 0 };
    const resets = fromAccount ? status.resetsOn : windowResets(now);
    const worked = fromAccount
        ? { week: status.worked?.used?.week ?? 0, month: status.worked?.used?.month ?? 0 }
        : { week: local?.workedWeek ?? 0, month: local?.workedMonth ?? 0 };
    const p = Math.max(0, pending | 0);

    const month = _window(used.month, allowance.month, p, resets.month);
    const week  = _window(used.week,  allowance.week,  p, resets.week);
    // The meter shows the month. The week speaks instead only when it is the one
    // that stops (or empties with) this export: fewer left this week than
    // this month, and the week is full, would go over, or would end at zero.
    const weekStops = week.full || week.over || (p > 0 && week.leftAfter === 0);
    const binding = weekStops && week.left < month.left ? 'week' : 'month';
    return { capped: true, tier, source: fromAccount ? 'account' : 'browser', month, week, binding, worked };
}

/**
 * The sentence under the meter in the sidebar: what this export does to the allowance.
 * @param {ReturnType<typeof usageView>} v
 * @returns {{text:string, tone:'ok'|'warn'|'over'}}
 */
export function meterSentence(v) {
    if (!v.capped) return { text: 'No worksheet limit on this plan.', tone: 'ok' };
    const w = v[v.binding];
    const span = v.binding === 'week' ? 'this week' : 'this month';
    const resets = formatResetDate(w.resetsOn);
    if (w.full && w.pending > 0) {
        return { text: `You have used every worksheet ${span}. More arrive on ${resets}.`, tone: 'over' };
    }
    if (w.over) {
        return { text: `This export needs ${w.pending} from your quota, and ${w.left} ${w.left === 1 ? 'is' : 'are'} left ${span}.`, tone: 'over' };
    }
    if (w.pending > 0) {
        const tone = w.low ? 'warn' : 'ok';
        return { text: `This export uses ${w.pending} from your quota, leaving ${worksheets(w.leftAfter)} ${span}.`, tone };
    }
    return { text: `${worksheets(w.left)} left ${span}. The count restarts on ${resets}.`, tone: w.left === 0 ? 'over' : w.low ? 'warn' : 'ok' };
}

/** "1 worksheet", "4 worksheets": what the quota counts. */
export function worksheets(n) {
    return `${n} ${n === 1 ? 'worksheet' : 'worksheets'}`;
}

/** The most little sheets a meter draws. A bigger allowance shares them out: 200 is 20 sheets of 10. */
export const METER_SHEETS = 20;

/**
 * The meter as a row of little sheets that fill up: how much of each one is used, and how much
 * the next export would fill, as shares from 0 to 1.
 * @param {{used:number, limit:number, pending:number}} w
 * @returns {Array<{used:number, pending:number}>}
 */
export function meterSheets({ used, limit, pending }) {
    const n = Math.min(limit, METER_SHEETS), size = limit / n;
    const share = (amount, i) => Math.min(1, Math.max(0, (amount - i * size) / size));
    return Array.from({ length: n }, (_, i) => ({ used: share(used, i), pending: share(used + pending, i) - share(used, i) }));
}

/**
 * How an export adds up on the quota, one line for each part, and what the same number of
 * different worksheets would use.
 * @param {number} different  different worksheets
 * @param {number} each       copies of each one
 * @returns {{ units:number, lines:Array<{text:string, units:number}>, saving:string }}
 */
export function quotaBreakdown(different, each) {
    const units = quotaUnits(different, each);
    const extra = different * (each - 1);
    const lines = [{ text: different === 1 ? '1 worksheet' : `${different} different worksheets`, units: different }];
    if (!extra) return { units, lines, saving: '' };
    lines.push({ text: `${extra} extra ${extra === 1 ? 'copy' : 'copies'} (every ${SAME_COPIES.PER_UNIT} use 1)`, units: units - different });
    const all = different * each;
    return { units, lines, saving: all > units ? `${all} different worksheets would use ${all}.` : '' };
}

// ---- Folded meter (the sidebar's usage dock) --------------------

/** localStorage key for whether Export PDF opens the print overview first. */
export const OVERVIEW_PREF_KEY = 'mathsSuiteOverviewV1';

/** The overview opens before every export, except for a teacher who turned that off in this browser. */
export function readOverviewFirst(raw) {
    try { return JSON.parse(raw)?.first !== false; } catch { return true; }
}

/** localStorage key for whether the sidebar's usage meter is folded away. */
export const DOCK_PREF_KEY = 'mathsSuiteUsageDockV1';

/**
 * Read the stored preference. The meter starts folded, as one line, so the topic list
 * has the room. It opens only for a teacher who has opened it in this browser.
 */
export function readDockCollapsed(raw) {
    try { return JSON.parse(raw)?.collapsed !== false; } catch { return true; }
}

/** The text to store for the preference. */
export function writeDockCollapsed(collapsed) {
    return JSON.stringify({ collapsed: collapsed === true });
}

/**
 * What a folded meter still says: what is left in the window that binds the
 * next export, e.g. "9 left this month". Empty when the plan has no cap.
 */
export function copiesLeftText(v) {
    if (!v.capped) return '';
    const w = v[v.binding];
    const span = v.binding === 'week' ? 'this week' : 'this month';
    return `${w.left} left ${span}`;
}

/**
 * What a teacher reads once a PDF is saved: what it used and what is left, e.g.
 * "It used 4 of your quota, and 44 are left this week." Empty when the plan has no cap.
 * @param {ReturnType<typeof usageView>} v  the usage after the export, with nothing pending
 * @param {number} units  what the export used
 */
export function afterExportText(v, units) {
    if (!v.capped) return '';
    const w = v[v.binding];
    const span = v.binding === 'week' ? 'this week' : 'this month';
    const left = w.left === 0 ? `none are left ${span}. More arrive on ${formatResetDate(w.resetsOn)}` : `${w.left} ${w.left === 1 ? 'is' : 'are'} left ${span}`;
    return `It used ${units} of your quota, and ${left}.`;
}

// ---- Plans for the dashboard ------------------------------------

/**
 * The yearly saving against twelve monthly payments, in whole currency units.
 * @returns {number}  0 when there is none
 */
export function yearlySaving(plans = PRICING[TIER.PRO].plans) {
    const m = plans.monthly?.amount, y = plans.yearly?.amount;
    if (!(m > 0 && y > 0)) return 0;
    return Math.max(0, Math.round(m * 12 - y));
}
