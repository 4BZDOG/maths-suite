// renderers/diagramMechanics.js
// Forces on a particle and solids of revolution.

import { poly, path, line, circle, text, fitPrims, ellipsePts, centreBase } from './diagramKit.js';
import { knockOutGrid } from './diagramGrid.js';
import { arrow, dot, putLabel, labelBoxes } from './diagramMarks.js';
import { plane } from './diagramPlane.js';
import { valueAt } from '../core/functions.js';

const RAD = Math.PI / 180;

// ─── Forces ───────────────────────────────────────────────────────────────────
// diagram: { type:'forces', scene:'level' | 'incline' | 'air' | 'hanging' | 'table',
//            angle? (degrees, for an incline),  angleLabel?, mass?: text on the block,
//            forces:[{ to: 'up' | 'down' | 'left' | 'right' | 'normal' | 'up-slope' | 'down-slope' | degrees above the
//                      horizontal, label, size?: 1, dash?, on?: 0 | 1 (which mass, with a pulley) }],
//            motion?: { to, label } }                 a separate arrow beside the block, for velocity or acceleration
//   hanging: two masses over one pulley.  table: a mass on a table joined over a pulley to one that hangs.
/** The direction of a force on the page, as a unit vector (y down). */
export function forceWay(to, angle = 0) {
    const a = { up: 90, down: -90, left: 180, right: 0, normal: 90 + angle, 'up-slope': angle, 'down-slope': 180 + angle }[to] ?? Number(to);
    return [Math.cos(a * RAD), -Math.sin(a * RAD)];
}
export function forcesPrims({ scene, angle = 0, angleLabel, mass, masses = [], forces, motion }) {
    const items = [], at = [], ink = { stroke: 'l', sw: 1.6 }, B = scene === 'level' ? Math.max(11, String(mass ?? '').length * 3) : 11;   // wide enough for its mass
    const block = ([x, y], tilt = 0, s) => { const c = Math.cos(tilt * RAD), n = Math.sin(tilt * RAD), q = (u, v) => [x + u * c + v * n, y - u * n + v * c]; items.push(poly([q(-B, -B), q(B, -B), q(B, B), q(-B, B)], { fill: 'gtint', sw: 1.8 })); at.push([x, y]); if (s) items.push(text(x, y + centreBase(9), String(s), { size: 9, bold: true })); };
    const ground = (a, b) => { items.push(line(a, b, ink)); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let t = 6; t < L; t += 9) items.push(line([a[0] + u[0] * t, a[1] + u[1] * t], [a[0] + u[0] * t - 5, a[1] + u[1] * t + 5], { stroke: 'l', sw: 0.8, op: 0.55 })); };
    const wheel = (x, y) => items.push(circle(x, y, 14, { fill: 'none', stroke: 'l', sw: 1.8 }), dot([x, y], { color: 'l', r: 2 }));
    if (scene === 'level') { block([0, 0], 0, mass); ground([-70, B + 1], [70, B + 1]); }
    else if (scene === 'air') { items.push(circle(0, 0, 7, { fill: 'gtint', sw: 1.8 })); at.push([0, 0]); }
    else if (scene === 'incline') {
        const L = 175, c = Math.cos(angle * RAD), n = Math.sin(angle * RAD), foot = [-L * 0.55 * c, L * 0.55 * n], top = [L * 0.45 * c, -L * 0.45 * n], out = [n * -(B + 1), -c * (B + 1)];
        items.push(poly([foot, [top[0], foot[1]], top], { fill: 'tint', stroke: 'l', sw: 1.6 }));
        items.push(path(ellipsePts(foot[0], foot[1], 26, 26, 0, -angle * RAD, 14), { stroke: 'l', sw: 1.2 }));
        block(out, angle, mass);
        putLabel(items, angleLabel ?? `${angle}°`, [foot[0] + 26 * Math.cos(angle * RAD / 2), foot[1] - 26 * Math.sin(angle * RAD / 2)], { ways: [[1, -angle * RAD / 2]], gap: 3, size: 10 });
    } else if (scene === 'hanging') {
        ground([30, -62], [-30, -62]); items.push(line([0, -62], [0, -40], ink)); wheel(0, -40);
        const y = [34, 18]; items.push(line([-14, -40], [-14, y[0] - B], { sw: 1.4 }), line([14, -40], [14, y[1] - B], { sw: 1.4 }));
        const beside = (m) => String(m ?? '').includes(' ');   // "6 kg" is wider than its box, so it stands beside it
        [[-14, 'end'], [14, 'start']].forEach(([x, anchor], i) => { block([x, y[i]], 0, beside(masses[i]) ? null : masses[i]); if (beside(masses[i])) items.push(text(x + Math.sign(x) * (B + 4), y[i] + centreBase(9), masses[i], { size: 9, bold: true, anchor })); });
    } else {
        ground([-95, 0], [40, 0]); items.push(line([40, 0], [40, 74], ink)); wheel(55, -4);
        items.push(line([-55 + B, -18], [55, -18], { sw: 1.4 }), line([69, -4], [69, 34 - B], { sw: 1.4 }), line([40, 0], [55, -4], ink));
        block([-55, -B - 1], 0, masses[0]); block([69, 34], 0, masses[1]);
    }
    const drawn = forces.map(f => {
        const p = at[f.on ?? 0], [ux, uy] = forceWay(f.to, angle), edge = scene === 'air' ? 7 : B, r = Math.min(Math.abs(ux) > 1e-6 ? edge / Math.abs(ux) : 99, Math.abs(uy) > 1e-6 ? edge / Math.abs(uy) : 99, edge * 1.15), L = 38 * (f.size ?? 1);
        const slope = /slope|normal/.test(f.to), s = slope ? edge : r, a = [p[0] + ux * s, p[1] + uy * s], b = [a[0] + ux * L, a[1] + uy * L];
        items.push(...arrow(a, b, { stroke: f.dash ? 'l' : 'm', dash: !!f.dash, sw: 2, size: 8 }));
        return [f, b, [ux, uy], a];
    });
    if (motion) { const [ux, uy] = forceWay(motion.to, angle), x = Math.max(...items.flatMap(it => (it.pts ? it.pts.map(p => p[0]) : [it.cx ?? it.x]))) + (scene === 'air' ? 34 : 24), y = scene === 'incline' ? -30 : 0, a = [x - ux * 17, y - uy * 17], b = [x + ux * 17, y + uy * 17]; items.push(...arrow(a, b, { stroke: 'l', sw: 1.4, size: 7 })); putLabel(items, motion.label, [x, y], { ways: [[-uy, ux], [uy, -ux], [1, 0]], gap: 5, size: 10 }); }
    for (const [f, b, u, a] of drawn) if (!putLabel(items, f.label, b, { ways: [u, [u[0] - u[1], u[1] + u[0]], [u[0] + u[1], u[1] - u[0]]], gap: 3, reach: 6, need: true, size: 10.5, bold: true, color: f.dash ? 'l' : 'm' })) putLabel(items, f.label, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { ways: [[1, 0], [-1, 0]], gap: 4, size: 10.5, bold: true, color: f.dash ? 'l' : 'm' });
    return fitPrims(items, 6);
}

// ─── Solid of revolution ────────────────────────────────────────────────────
// diagram: { type:'revolution', of: a function, on:[a, b], about?: 'x' | 'y', inner?: a second function (a hole),
//            x, y (the window), label?, xStep?, yStep? }
//   about 'y': `of` gives x for each y, and `on` is an interval of the y-axis. The region is shaded, the
//   solid it sweeps out is outlined, the far half of each circle is dashed
//   except on the end that faces the reader.
export function revolutionPrims(d) {
    const { of, on: [a, b], about = 'x', inner, label } = d, turn = about === 'y', P = plane({ ...d, W: d.W ?? 230, H: d.H ?? 140 }), items = [...P.items];
    const at = (t, v) => (turn ? [P.X(v), P.Y(t)] : [P.X(t), P.Y(v)]), ts = Array.from({ length: 61 }, (_, i) => a + (b - a) * i / 60), f = (t) => valueAt(of, t), g = (t) => (inner ? valueAt(inner, t) : 0);
    items.unshift(poly([...ts.map(t => at(t, f(t))), ...ts.map(t => at(t, g(t))).reverse()], { fill: 'gshade', stroke: 'none', sw: 0 }));
    const ring = (t, v, o = {}) => {
        const c = at(t, 0), r = Math.abs((turn ? P.X(v) - P.X(0) : P.Y(0) - P.Y(v))); if (r < 1) return;
        const e = turn ? [r, r * 0.2] : [r * 0.2, r], half = (from) => ellipsePts(c[0], c[1], ...e, from, from + Math.PI, 28);
        items.push(path(half(turn ? 0 : Math.PI / 2), { sw: 1.5, ...o }), path(half(turn ? Math.PI : -Math.PI / 2), { sw: 1.5, dash: t !== b, ...o }));
    };
    items.push(path(ts.map(t => at(t, f(t))), { sw: 2.2 }), path(ts.map(t => at(t, -f(t))), { sw: 1.4 }));
    if (inner) items.push(path(ts.map(t => at(t, g(t))), { sw: 2.2 }), path(ts.map(t => at(t, -g(t))), { sw: 1.2, dash: true }));
    ring(a, f(a)); ring(b, f(b)); if (inner) { ring(b, g(b), { sw: 1.2 }); }
    ring((a + b) / 2, f((a + b) / 2), { stroke: 'l', sw: 0.9 });
    items.push(...P.titles());
    if (label) { for (const k of [48, 40, 30, 55]) if (putLabel(items, label, at(ts[k], f(ts[k])), { ways: turn ? [[1, -0.3]] : [[-0.4, -1]], gap: 4, reach: 12, need: true, size: 10, bold: true, color: 'g' })) break; }
    items.push(...P.number(items));
    return fitPrims(knockOutGrid(items, labelBoxes(items)), 4);
}
