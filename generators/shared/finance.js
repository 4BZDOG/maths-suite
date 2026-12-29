// generators/shared/finance.js — money that grows, shrinks or is paid back over several periods.
// A question states a yearly rate; PERIODS gives the rates whose rate for each period is exact.

import { rcFresh, rc, round } from '../genUtils.js';
import { cashAnswer, cashTex, eq, onEdge } from './senior.js';

export const cents = (v) => round(v, 2);
export const isCents = (v) => Math.abs(v - cents(v)) < 1e-9;
/** ", to the nearest cent" when the amount has to be rounded. */
export const nearCent = (v) => (isCents(v) ? '' : ', to the nearest cent');
/** "= \$12.50" or "\approx \$12.57": the end of a line of working. */
export const toCent = (v) => `${eq(v, cents(v))} ${cashTex(cents(v))}`;
/** An amount that can be asked for: rounding it can't be argued about. */
export const payable = (...list) => list.every(v => v > 0 && (isCents(v) || !onEdge(v, 2)));
/** An answer in dollars and cents. */
export const paid = (v) => cashAnswer(cents(v));

export const PERIODS = [
    { each: 'yearly', unit: 'year', many: 'years', per: 1, rates: [2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8] },
    { each: 'half-yearly', unit: 'half-year', many: 'half-years', per: 2, rates: [3, 4, 5, 6, 7, 8] },
    { each: 'quarterly', unit: 'quarter', many: 'quarters', per: 4, rates: [2, 3, 3.2, 4, 5, 6, 8] },
    { each: 'monthly', unit: 'month', many: 'months', per: 12, rates: [2.4, 3, 3.6, 4.8, 6, 7.2, 8.4, 9] },
];
/** A compounding period, a yearly rate p in %, and the rate r for each period as a decimal. */
export function interest(rng, key, only = PERIODS.map(q => q.each)) {
    const Q = rcFresh(rng, PERIODS.filter(q => only.includes(q.each)), `s12 period ${key}`), p = rc(rng, Q.rates);
    return { ...Q, p, r: round(p / 100 / Q.per, 6) };
}
/**
 * A balance period by period: { rows: [{ start, interest, change, end }] }. Each amount is rounded to the
 * cent, as a bank does it. `change(k, start, interest)` is what is paid in (+) or paid off (−) at the end.
 */
export function ledger(start, r, periods, change) {
    const rows = [];
    for (let k = 1, s = start; k <= periods; k++) {
        const i = cents(s * r), c = change(k, s, i), end = cents(s + i + c);
        rows.push({ start: s, interest: i, change: c, end, clear: isCents(s * r) || !onEdge(s * r, 2) }); s = end;
    }
    return rows;
}
