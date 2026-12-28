// renderers/diagramCheck.js
// diagramProblems(diagram): everything in a diagram's data that would make the picture disagree with
// itself or hide something the question needs. A Stage 6 diagram should give an empty list; the tests
// run it over every sample and every question the generators write (test/diagrams.test.mjs), so a
// question whose picture and answer key could differ fails before it reaches a worksheet.

import { valueAt, crossingsOf } from '../core/functions.js';
import { pointsOf } from './diagramPlane.js';

const near = (p, q, tol = 1e-6) => Math.abs(p - q) <= tol * Math.max(1, Math.abs(p), Math.abs(q));
/** "(3, -4)" as numbers, or null for any other text. */
export const coordsIn = (s) => { const m = String(s).match(/^[A-Z]?\s?\((-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\)$/); return m && [Number(m[1]), Number(m[2])]; };

const CHECKS = {
    curves(d) {
        const out = [], { x: [a, b], y: [c, e], curves = [] } = d, inX = (x) => x >= a - 1e-9 && x <= b + 1e-9, inY = (y) => y >= c - 1e-9 && y <= e + 1e-9;
        const has = (i, what) => { const ok = !!curves[i]; if (!ok) out.push(`${what} names curve ${i}, which is not drawn`); return ok; };
        const real = (i, x, what) => { const y = valueAt(curves[i], x); if (!Number.isFinite(y)) out.push(`${what}: curve ${i} has no value at x = ${x}`); return y; };
        curves.forEach((s, i) => {
            const lo = Math.max(a, s.from ?? a), hi = Math.min(b, s.to ?? b);
            if (!Array.from({ length: 200 }, (_, k) => valueAt(s, lo + (hi - lo) * k / 199)).some(inY)) out.push(`curve ${i} never shows in the window`);
        });
        for (const p of d.points || []) {
            for (const i of p.meet || (p.on == null ? [] : [p.on])) if (!has(i, 'a point')) return out;
            const n = pointsOf({ ...d, points: [p] }).length;
            if (!n) out.push(`there is nothing to mark for ${JSON.stringify(p)}`);
            if (p.labels && p.labels.length !== n) out.push(`${p.labels.length} labels for ${n} points`);
        }
        for (const p of pointsOf(d)) {
            if (!Number.isFinite(p.y)) { out.push(`a point at x = ${p.x} is off its curve`); continue; }
            if (!inX(p.x) || !inY(p.y)) out.push(`the point (${p.x}, ${p.y}) is outside the window`);
            const told = p.label != null && coordsIn(p.label);
            if (told && !(near(told[0], p.x, 5e-3) && near(told[1], p.y, 5e-3))) out.push(`a point at (${p.x}, ${p.y}) is labelled ${p.label}`);
            // A point typed by hand that all but touches a curve was meant to be on it.
            if (p.on == null) curves.forEach((s, i) => { const gap = Math.abs(valueAt(s, p.x) - p.y); if (gap > 1e-6 && gap < (e - c) * 0.03) out.push(`the point (${p.x}, ${p.y}) misses curve ${i} by ${gap.toPrecision(2)}`); });
        }
        for (const t of [...(d.tangents || []), ...(d.chords || [])]) if (has(t.on, 'a tangent or chord')) for (const x of [t.x].flat()) { const y = real(t.on, x, 'a tangent or chord'); if (!inX(x) || !inY(y)) out.push(`a tangent or chord meets its curve outside the window, at x = ${x}`); }
        for (const s of d.shade || []) {
            if (!has(s.on, 'shading') || s.and != null && !has(s.and, 'shading')) continue;
            const [p, q] = s.x;
            if (!(p < q)) out.push(`shading runs from ${p} to ${q}`);
            if (!inX(p) || !inX(q)) out.push('shading runs past the window');
            for (let k = 0; k <= 60; k++) { const y = valueAt(curves[s.on], p + (q - p) * k / 60); if (!Number.isFinite(y)) { out.push('shading covers a gap in its curve'); break; } if (!inY(y)) { out.push('shading is cut off by the window'); break; } }
            if (s.and != null) { const inside = crossingsOf(curves[s.on], curves[s.and], p, q).filter(m => m.x > p + 1e-6 && m.x < q - 1e-6); if (inside.length) out.push(`the shaded curves cross at x = ${inside[0].x}: shade each part`); }
        }
        for (const s of d.strips || []) if (has(s.on, 'strips')) for (let k = 0; k <= s.n; k++) if (!inY(real(s.on, s.from + (s.to - s.from) * k / s.n, 'strips'))) out.push('a strip is cut off by the window');
        return out;
    },
    'slope-field'(d) {
        const out = [];
        if (!d.dx && !d.dy) out.push('a slope field needs dx, dy or both');
        for (const [x, y] of d.solutions || []) if (x < d.x[0] || x > d.x[1] || y < d.y[0] || y > d.y[1]) out.push(`a solution starts outside the window at (${x}, ${y})`);
        return out;
    },
};

/** What is wrong with a diagram's data, as sentences; an empty list when nothing is. */
export function diagramProblems(diagram) {
    const check = diagram && CHECKS[diagram.type];
    return check ? [...new Set(check(diagram))] : [];
}
/** The types it knows how to check. */
export const CHECKED_TYPES = Object.keys(CHECKS);
