// generators/shared/trig.js — angles in degrees and minutes, compass bearings and triangles to scale.
// A drawing is built from the same measurements as its question (core/figures.js), so it can't disagree.

import { rc, rcFresh, ri, round } from '../genUtils.js';
import { eq, onEdge, shown } from './senior.js';
import { degMin, turned } from '../../core/figures.js';

const RAD = Math.PI / 180;
export const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD), tan = (d) => Math.tan(d * RAD);
export const asin = (v) => Math.asin(v) / RAD, acos = (v) => Math.acos(v) / RAD, atan = (v) => Math.atan(v) / RAD;

/** An angle in a formula: 38^\circ, or 38^\circ 15' when it has minutes. */
export const degTex = (v) => { const [, d, m] = /(\d+)°(\d+)'/.exec(degMin(v)); return `${d}^\\circ${+m ? ` ${m}'` : ''}`; };
/** An angle for a question: whole degrees, or degrees and minutes. */
export const angle = (rng, a, b, minutes = false) => ri(rng, a, b) + (minutes ? ri(rng, 1, 11) * 5 / 60 : 0);
/** An angle as an answer, to the nearest degree or the nearest minute: { v, tex, answer, answerDisplay }. */
export function angleAnswer(v, minutes = false) {
    const r = minutes ? Math.round(v * 60) / 60 : Math.round(v), tex = degTex(r);
    return { v: r, tex, eq: eq(v, r), out: { answer: minutes ? degMin(r) : `${r}°`, answerDisplay: `$${tex}$` } };
}
export const NEAREST = (minutes) => (minutes ? 'to the nearest minute' : 'to the nearest degree');
/** Both can be asked for: neither sits where a rounding slip would change it. */
export const clearAngle = (v, minutes = false) => (minutes ? !onEdge(v * 60, 0) && Math.round(v * 60) % 60 !== 0 : !onEdge(v, 0));

export const PLACES = (dp) => (dp ? `to ${dp} decimal place${dp > 1 ? 's' : ''}` : 'to the nearest whole number');
/** A length that has to be rounded: { tex "\approx 7.4", v, out: the answer }, or null when it is exact or on an edge. */
export function length(v, dp = 1, unit = '') {
    if (!(v > 0) || onEdge(v, dp) || eq(v, round(v, dp)) === '=') return null;
    const s = shown(v, dp);
    return { v: round(v, dp), s, tex: `\\approx ${s}`, out: { answer: s, answerDisplay: `$${s}$${unit}` } };
}
/** The value and its rounded working value, when both give the same answer at the end: f(exact) and f(rounded). */
export const agrees = (f, exact, used, dp) => round(f(exact), dp) === round(f(used), dp);

// ── Bearings ────────────────────────────────────────────────────────────────────
export const three = (b) => String(((Math.round(b) % 360) + 360) % 360).padStart(3, '0');
/** A true bearing in a sentence: $048^\circ$T. */
export const trueB = (b) => `$${three(b)}^\\circ$T`;
/** A compass bearing in a sentence: N$48^\circ$E. */
export function compassB(b) {
    const B = ((Math.round(b) % 360) + 360) % 360, ns = B < 90 || B > 270 ? 'N' : 'S', ew = B < 180 ? 'E' : 'W';
    const a = B <= 90 ? B : B <= 180 ? 180 - B : B <= 270 ? B - 180 : 360 - B;
    return `${ns}$${a}^\\circ$${ew}`;
}
/** A bearing that is not close to a compass direction, so that its compass form has an angle to state. */
export const bearing = (rng) => 90 * ri(rng, 0, 3) + ri(rng, 12, 78);

// ── Asking for a marked part of a drawing ───────────────────────────────────────
export const theSide = (rng, dp = 1) => `${rcFresh(rng, ['Find the unknown side', 'Find the length marked ?', 'What is the length of the side marked ?', 'Calculate the unknown length'], 'trig ask side')}, ${PLACES(dp)}.`.replace(/(What[^,]*), (.*)\.$/, '$1, $2?');
export const theAngle = (rng, minutes = false) => `${rcFresh(rng, ['Find the size of the marked angle', 'Find θ', 'Calculate the size of the angle marked θ', 'What is the size of θ'], 'trig ask angle')}, ${NEAREST(minutes)}.`.replace(/(What[^,]*), (.*)\.$/, '$1, $2?');

// ── Figures ─────────────────────────────────────────────────────────────────────
export const fig = (o) => ({ type: 'geometry', essential: true, ...o });
/** A figure turned a quarter turn, or flipped, so that the same question is not always drawn the same way. */
export function posed(rng, pts) {
    const flip = rng() < 0.5, P = Object.fromEntries(Object.entries(pts).map(([k, [x, y]]) => [k, [flip ? -x : x, y]]));
    const T = turned(P, 90 * ri(rng, 0, 3)), span = (i) => Math.max(...Object.values(T).map(p => p[i])) - Math.min(...Object.values(T).map(p => p[i]));
    return span(0) < 0.6 * span(1) ? turned(T, 90) : T;                          // a tall thin drawing is hard to label
}
/**
 * A right-angled triangle: the angle at A, the right angle at C. `show` labels its parts:
 * { adj, opp, hyp } 'len', '?' or text, and A or B 'deg', 'min' or '?'.
 */
export function rightTriangle(rng, adj, opp, show, { unit = 'm', dp = 1, names = {}, still = false } = {}) {
    const pts = { A: [0, 0], C: [adj, 0], B: [adj, opp] }, side = { adj: 'AC', opp: 'BC', hyp: 'AB' };
    return fig({
        pts: still ? pts : posed(rng, pts), unit, shapes: [['A', 'B', 'C']], names,
        segs: Object.entries(side).filter(([k]) => show[k]).map(([k, of]) => ({ of, label: show[k], dp })),
        angles: [{ at: 'C', from: 'A', to: 'B', right: true }, ...['A', 'B'].filter(k => show[k]).map(k => ({ at: k, from: k === 'A' ? 'B' : 'A', to: 'C', label: show[k] }))],
    });
}
export const NONE = { A: null, B: null, C: null };
/** A triangle with corners from triangleFrom(): `show` labels sides a, b, c and angles A, B, C. */
export function triangle(rng, T, show, { unit = 'm', dp = 1, names = {}, still = false } = {}) {
    const side = { a: 'BC', b: 'AC', c: 'AB' };
    return fig({
        pts: still ? T : posed(rng, T), unit, shapes: [['A', 'B', 'C']], names,
        segs: Object.entries(side).filter(([k]) => show[k]).map(([k, of]) => ({ of, label: show[k], dp })),
        angles: ['A', 'B', 'C'].filter(k => show[k]).map(k => { const [p, q] = ['A', 'B', 'C'].filter(x => x !== k); return { at: k, from: p, to: q, label: show[k] }; }),
    });
}
export const UNITS = [['cm', 4, 30], ['m', 5, 60], ['mm', 15, 90], ['km', 4, 40]];
export const unitOf = (rng) => rc(rng, UNITS);
