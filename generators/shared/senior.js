// =============================================================
// generators/shared/senior.js — what the Stage 6 topics share.
//
// A Stage 6 topic is a table: { [sub-op key]: { Easy: [kinds], Medium: [kinds], Hard: [kinds] } }.
// Each kind is a function (rng) => question or null. seniorTopic() draws the kind first and then
// gives it up to 300 tries, so a kind whose numbers rarely work out keeps its share.
// Every kind works its answer out from the numbers it prints, states any rounding in its own
// clue, prints its own unit and decimal places (`final`, see finishQuestion()), and writes working whose every "=" is true (test/_worked.mjs checks the arithmetic).
// =============================================================

import { rc, rcFresh, round, money } from '../genUtils.js';
import { pickOp } from './opPicker.js';
import { firstOf } from './retry.js';
import { marksFor } from '../../core/marks.js';

const attempt = firstOf(300);
const LONG_SHARE = 0.3;

const FRACTION_FORMULA = /^([^$\n]*?(?:\$[^$]*\$[^$\n]*?)*?) ?(\$[^$]*=[^$]*\\frac[^$]*\$)([.,?]?) ?([^]*)$/;
/**
 * A formula with a fraction gets a line of its own in a clue longer than one line, so that the PDF
 * stacks the fraction as an exam paper does. A clue that already sets its own lines is left alone.
 */
export function displayFormula(clue) {
    if (clue.length < 60 || clue.includes('\n')) return clue;
    const m = FRACTION_FORMULA.exec(clue);
    if (!m || m[1].includes('\\frac')) return clue;
    const [, before, formula, stop, after] = m;
    // A few words that lead into it ("Use", "Then use") stay on its line.
    const cut = before.lastIndexOf('. ') + 1, lead = before.slice(cut).trim(), short = lead.length <= 14;
    const line = `${short && lead ? `${lead} ` : ''}${formula}${after && stop !== '?' ? '' : stop}`;
    return [short ? before.slice(0, cut) : before, line, after].filter(Boolean).join('\n');
}

/** The generator of a Stage 6 topic, in the shape the topic registry takes. */
export function seniorTopic(kinds) {
    const ops = Object.keys(kinds);
    return (rng, diff, allowedOps) => {
        const pool = ops.filter(k => allowedOps.includes(k));
        if (!pool.length) return null;
        const op = pickOp(rng, pool), long = diff === 'Hard' && kinds[op].Long;
        // A sub-topic's long questions have a share of its Hard ones, however many other kinds it has.
        const list = long && rng() < LONG_SHARE ? long : kinds[op][diff], kind = rcFresh(rng, list, `senior ${op} ${list === long ? 'Long' : diff}`);
        const q = attempt(() => kind(rng));
        // One sentence per line of working: core/worked.js starts a new row after each, and the key runs them on.
        return q && { ...q, marks: marksFor(q, diff), clue: displayFormula(q.clue), worked: q.worked?.replace(/\n/g, '. '), final: true };
    };
}

/** Several tables of kinds for one sub-op as one table, level by level. */
export const merged = (...tables) => Object.fromEntries(['Easy', 'Medium', 'Hard'].map(d => [d, tables.flatMap(t => t[d] ?? [])]));
/** The named kinds of a table, for a course that takes only some of them. */
export const only = (kinds, ...names) => Object.fromEntries(Object.entries(kinds).map(([d, list]) => [d, list.filter(k => names.includes(k.name))]));

/** A table of kinds without the named ones. */
export const without = (kinds, ...names) => Object.fromEntries(Object.entries(kinds).map(([d, list]) => [d, list.filter(k => !names.includes(k.name))]));

/** Whole part in groups of three, decimals left alone: 12 345.6789. */
export const thin = (v) => {
    const [whole, dec] = String(v).split('.');
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') + (dec ? `.${dec}` : '');
};
/** A number inside its own maths span. */
export const n = (v) => `$${thin(v)}$`;
/** Dollars as they are written inside a span: whole dollars, or two decimal places. */
export const cashTex = (v) => `\\$${thin(Number.isInteger(v) ? v : money(v))}`;
export const cash = (v) => `$${cashTex(v)}$`;
/** An amount inside a calculation, to the cent: 400.40, or 24 when it is whole. */
export const inCents = (v) => { const c = Math.round(v * 100) / 100; return Number.isInteger(c) ? c : c.toFixed(2); };
/** An answer in dollars. */
export const cashAnswer = (v) => ({ answer: Number.isInteger(v) ? String(v) : money(v), answerDisplay: cash(v) });
/** An answer with its unit (" km"). */
export const amount = (v, unit = '') => ({ answer: String(v), answerDisplay: `${n(v)}${unit}` });
/** The unit that an axis title names, as it follows a value: "Age (years)" gives " years". */
export const unitIn = (title = '') => {
    const u = /\(([^)]*)\)/.exec(title)?.[1];
    return !u || /[,=]/.test(u) ? '' : u === '%' ? '%' : ` ${{ $: 'dollars', '$1000s': 'thousand dollars', '$100s': 'hundred dollars' }[u] ?? u}`;
};
/** A value read from an axis, with the unit in its title; money as money. */
export const readOff = (v, title) => (/\(\$\)/.test(title) ? cashAnswer(v) : amount(v, unitIn(title)));
/** An answer in words. */
export const say = (s) => ({ answer: s, answerDisplay: s });
/** An answer that is a formula. */
export const formula = (tex) => ({ answer: tex.replace(/\s+/g, ''), answerDisplay: `$${tex}$` });
/** "=" when the value shown is exact, "≈" when it is rounded. */
export const eq = (exact, shown) => (Math.abs(exact - shown) < 1e-9 ? '=' : '\\approx');
/** The value to `dp` places, and the sign that goes in front of it. */
export const rounded = (v, dp) => { const r = round(v, dp); return { v: r, eq: eq(v, r) }; };
/** A value to `dp` places as it prints: 19.0 when it was rounded, 19 when it is exact. */
export const shown = (v, dp) => { const r = round(v, dp); return eq(v, r) === '=' ? String(r) : r.toFixed(dp); };
/** True when a value sits so close to a rounding boundary that two methods could disagree. */
export const onEdge = (v, dp) => { const x = Math.abs(v) * 10 ** dp; return Math.abs(x - Math.floor(x) - 0.5) < 0.03; };
/** a, a + step, …, b: one of them. */
export const step = (rng, a, b, s = 1) => round(a + s * Math.floor(rng() * (Math.round((b - a) / s) + 1)), 6);
export const pick = rc;
/** Hours as "2 h 30 min" (minutes a whole number). */
export const hoursMinutes = (minutes) => {
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return [h ? `$${h}$ h` : '', m || !h ? `$${m}$ min` : ''].filter(Boolean).join(' ');
};
/** Minutes after midnight as a clock time: 1290 → "9:30 pm". */
export const clock = (minutes) => {
    const t = ((Math.round(minutes) % 1440) + 1440) % 1440, h = Math.floor(t / 60);
    return `$${h % 12 || 12}$:$${String(t % 60).padStart(2, '0')}$ ${h < 12 ? 'am' : 'pm'}`.replace('$:$', ':');
};
/** A table: heads, then rows; '?' is the value to find. */
export const table = (head, rows, more = {}) => ({ type: 'table', essential: true, head, rows: rows.map(r => r.map(c => (c === '?' ? { q: true } : c))), ...more });
/** The same as a spreadsheet, with lettered columns and numbered rows. */
export const sheet = (head, rows, more = {}) => table(head, rows, { sheet: true, ...more });
