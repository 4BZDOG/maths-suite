// renderers/diagramCheck.js
// diagramProblems(diagram): everything in a diagram's data that would make the picture disagree with
// itself or hide something the question needs. A Stage 6 diagram should give an empty list; the tests
// run it over every sample and every question the generators write (test/diagrams.test.mjs), so a
// question whose picture and answer key could differ fails before it reaches a worksheet.

import { valueAt, crossingsOf, integralOf } from '../core/functions.js';
import { outcomesOf } from '../core/distributions.js';
import { rulePercent, leavesOf, densityWindow } from './diagramStats.js';
import { exactPoint, complexText } from './diagramVectors.js';
import { vectorOf, plus, minus, dotOf, crossOf, lengthOf, angleBetween, rootsOf, satisfies } from '../core/vectors.js';
import { globePoint, globeFace } from './diagramSurvey.js';
import { trianglesOf, observersOf } from '../core/surveys.js';
import { pointsOf, launchOf } from './diagramPlane.js';
import { angleSize, arcLength, endsOf, segOf } from './diagramGeometry.js';
import { clearView } from './diagramSolids.js';
import { paretoOrder } from './diagramCharts.js';
import { buildPrims } from './diagramPrims.js';
import { alike } from './diagramChoices.js';
import { angleAt, distance, heightOfPart, heightOfParts, radiusOfPart } from '../core/figures.js';
import { placeVertices, separate } from './diagramNetwork.js';
import { verticesOf, shortestPath, spanningTree, maxFlow, criticalPath, eventOrder } from '../core/networks.js';

const near = (p, q, tol = 1e-6) => Math.abs(p - q) <= tol * Math.max(1, Math.abs(p), Math.abs(q));
/** "(3, -4)" as numbers, or null for any other text. */
export const coordsIn = (s) => { const m = String(s).match(/^[A-Z]?\s?\((-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\)$/); return m && [Number(m[1]), Number(m[2])]; };

// What can be wrong with any network: a vertex left out, an edge drawn through a vertex it doesn't meet.
function netProblems(net, W, H) {
    const out = [], vs = verticesOf(net), pos = placeVertices(net, W, H), plain = net.edges.every(e => e[2] == null);
    for (const [a, b, w] of net.edges) {
        for (const v of [a, b]) if (!pos.has(v)) out.push(`the edge ${a} to ${b} ends at ${v}, which has no place`);
        if (!(w >= 0) && !plain) out.push(`the edge ${a} to ${b} has the weight ${w}`);
        if (a === b) out.push(`the edge ${a} to ${b} goes nowhere`);
    }
    if (out.length) return out;
    for (const v of vs) if (!net.edges.some(([a, b]) => a === v || b === v)) out.push(`nothing joins ${v}`);
    for (const [i, u] of vs.entries()) for (const v of vs.slice(i + 1)) {
        const [p, q] = [pos.get(u), pos.get(v)], both = net.edges.filter(([a, b]) => (a === u && b === v) || (a === v && b === u));
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 34) out.push(`${u} and ${v} are drawn too close together`);
        if (new Set(both.map(([a, , , o]) => (o?.bend || 0) * (a === u ? 1 : -1))).size < both.length) out.push(`two edges from ${u} to ${v} are drawn on top of each other: bend one`);
        if (both.some(([, , , o]) => !o?.bend)) for (const x of vs) {
            if (x === u || x === v) continue;
            const c = pos.get(x), L2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, t = Math.max(0, Math.min(1, ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / L2));
            if (Math.hypot(p[0] + (q[0] - p[0]) * t - c[0], p[1] + (q[1] - p[1]) * t - c[1]) < 13) out.push(`the edge ${u} to ${v} runs through ${x}`);
        }
    }
    return out;
}
function projectProblems({ net, W = 250, H = 118 }) {
    const out = netProblems(net, W, H), vs = verticesOf(net), names = net.edges.filter(e => !e[3]?.dummy).map(e => e[3]?.name);
    if (names.some(n => !n)) out.push('an activity has no name');
    if (new Set(names).size < names.length) out.push('two activities have the same name');
    if (net.edges.some(e => e[3]?.dummy && e[2])) out.push('a dummy activity takes time');
    if (!eventOrder(net)) return [...out, 'the activities wait on each other in a loop'];
    if (vs.filter(v => !net.edges.some(e => e[1] === v)).length !== 1) out.push('the project needs exactly one start');
    if (vs.filter(v => !net.edges.some(e => e[0] === v)).length !== 1) out.push('the project needs exactly one finish');
    if (new Set(net.edges.map(([a, b]) => `${a}>${b}`)).size < net.edges.length) out.push('two activities share a start and a finish: one needs a dummy');
    return out;
}

// Chances on the branches from one point of a tree that don't add to 1.
const chance = (p) => { const m = String(p).match(/^(\d+)\/(\d+)$/); return m ? m[1] / m[2] : /^\d*\.?\d+$/.test(String(p)) ? Number(p) : NaN; };
const branchProblems = (list, at = 'the start') => {
    const sum = list.reduce((s, b) => s + chance(b.p), 0);
    return [...(Number.isNaN(sum) || near(sum, 1, 0.006) ? [] : [`the branches from ${at} add to ${sum}`]), ...list.flatMap(b => (b.next ? branchProblems(b.next, b.l) : []))];
};

// A measurement typed on a drawing ("12.4 cm", "36°52'") that isn't what the drawing measures, to the places typed.
const typed = (s) => { const t = String(s ?? ''), m = t.match(/^(\d+(?:\.(\d+))?)(?: ?(?:mm|cm|m|km|units?))?$/), a = t.match(/^(\d+(?:\.(\d+))?)°(?:(\d+)')?$/); return m ? { v: Number(m[1]), tol: 0.5 * 10 ** -(m[2]?.length ?? 0) } : a ? { v: Number(a[1]) + (a[3] ? a[3] / 60 : 0), tol: a[3] ? 0.5 / 60 : 0.5 * 10 ** -(a[2]?.length ?? 0) } : null; };
const misread = (what, s, true_) => { const t = typed(s); return t && Math.abs(t.v - true_) > t.tol + 1e-6 ? [`${what} measures ${Number(true_.toFixed(2))} but is labelled ${s}`] : []; };
// Points a figure or a solid names but doesn't have.
const lost = (pts, names) => [...new Set(names)].filter(n => typeof n === 'string' && !pts[n]).map(n => `there is no point ${n}`);

const CHECKS = {
    choices(d) {
        const { options } = d, out = options.flatMap((o, i) => (o.type === 'choices' ? [`option ${'ABCD'[i]} is itself a set of options`] : diagramProblems(o).map(s => `${'ABCD'[i]}: ${s}`)));
        if (options.length !== 4) out.push(`${options.length} drawings, not four`);
        if (out.length) return out;
        const seen = alike(options).map(o => JSON.stringify(buildPrims(o).items.map(({ t, pts, x, y, cx, cy, r, s, fill, dash }) => [t, pts, x, y, cx, cy, r, s, fill, dash])));
        seen.forEach((s, i) => { const j = seen.indexOf(s); if (j < i) out.push(`${'ABCD'[j]} and ${'ABCD'[i]} are the same drawing`); });
        const least = Math.min(...buildPrims(d).items.filter(it => it.t === 'text').map(it => it.size));
        if (least < 6.75) out.push('the lettering inside the options is too small to read');
        return out;
    },
    geometry(d) {
        const { pts, shapes = [], circles = [], arcs = [], shade = [], angles = [], dims = [], north = [], dots = [], names = {}, nts } = d, segs = (d.segs || []).map(segOf);
        const regions = shade.flatMap(s => [...s.in, ...(s.out || [])]), curved = [...arcs.map(a => a.of), ...[...shapes, ...regions.filter(Array.isArray)].flat().filter(Array.isArray)], whole = [...circles, ...regions.filter(r => !Array.isArray(r))];
        const gone = lost(pts, [...segs, ...dims].flatMap(s => endsOf(s.of)).concat([...shapes, ...regions.filter(Array.isArray)].flat(2), arcs.flatMap(a => a.of), whole.flatMap(c => [c.c, c.to ?? c.c]), angles.flatMap(a => [a.at, a.from, a.to]).filter(n => n !== 'N'), north, dots, Object.keys(names)).filter(n => typeof n === 'string'));
        if (gone.length) return gone;
        const out = [], P = Object.entries(pts), size = Math.max(...P.flatMap(([, p]) => P.map(([, q]) => distance(p, q))), ...circles.map(c => c.r ?? 0));
        P.forEach(([m, p], i) => P.slice(i + 1).forEach(([n, q]) => { if (distance(p, q) < size * 0.012) out.push(`${m} and ${n} are drawn on top of each other`); }));
        for (const [c, p, q] of curved) if (!near(distance(pts[c], pts[p]), distance(pts[c], pts[q]), 1e-6)) out.push(`the arc from ${p} to ${q} is not the same distance from ${c} at both ends`);
        const run = (s) => minus(...endsOf(s.of).map(n => pts[n])), len = (s) => lengthOf(run(s));
        if (!nts) for (const s of [...segs, ...dims]) out.push(...misread(endsOf(s.of).join(''), s.label, len(s)));
        if (!nts) for (const a of arcs) out.push(...misread(`the arc ${a.of[1]}${a.of[2]}`, a.label, arcLength(d, a.of)));
        for (const a of angles) {
            const deg = angleSize(d, a), name = `the angle at ${a.at} from ${a.from} to ${a.to}`;
            if (a.right && Math.abs(deg - 90) > 0.05 && Math.abs(deg - 270) > 0.05) out.push(`${name} is marked as a right angle but measures ${deg.toFixed(1)}°`);
            if (!a.right && deg < 7) out.push(`${name} is too small to mark`);
            if (!a.right && !nts) out.push(...misread(name, a.label, deg));
        }
        // the same ticks mean the same length, and the same arrows mean the same direction
        for (const n of [1, 2, 3]) {
            const same = segs.filter(s => s.ticks === n), along = segs.filter(s => s.arrows === n).map(run);
            if (same.some(s => !near(len(s), len(same[0]), 1e-3))) out.push('sides marked equal are not the same length');
            if (along.some(u => Math.abs(u[0] * along[0][1] - u[1] * along[0][0]) > 1e-3 * lengthOf(u) * lengthOf(along[0]))) out.push('sides marked parallel are not');
        }
        return out;
    },
    'solid-figure'(d) {
        const { pts, faces, shade = [], angles = [], dots = [], names = {}, nts } = d, segs = (d.segs || []).map(segOf), gone = lost(pts, [...faces.flat(), ...segs.flatMap(s => endsOf(s.of)), ...shade.flatMap(s => [...s]), ...angles.flatMap(a => [a.at, a.from, a.to]), ...dots, ...Object.keys(names)]);
        if (gone.length) return gone;
        const out = [];
        for (const f of [...faces, ...shade.map(s => [...s])]) { const p = f.map(v => pts[v]), n = crossOf(minus(p[1], p[0]), minus(p[2], p[0])); if (p.some(q => Math.abs(dotOf(n, minus(q, p[0]))) > 1e-6 * lengthOf(n) * Math.max(1, lengthOf(minus(q, p[0]))))) out.push(`${f.join('')} is not flat`); }
        for (const s of segs) if (!nts) { const [a, b] = endsOf(s.of); out.push(...misread(`${a}${b}`, s.label, distance(pts[a], pts[b]))); }
        for (const a of angles) {
            const deg = angleAt(pts[a.at], pts[a.from], pts[a.to]), name = `the angle ${a.from}${a.at}${a.to}`;
            if (a.right && Math.abs(deg - 90) > 0.05) out.push(`${name} is marked as a right angle but measures ${deg.toFixed(1)}°`);
            if (!a.right && !nts) out.push(...misread(name, a.label, deg));
        }
        if (clearView(d).clear < 7) out.push('a corner is drawn on top of another corner or line: choose a view');
        return out;
    },
    'round-solid'({ parts, water }) {
        const out = [], ends = parts.map(p => [radiusOfPart(p, 0), radiusOfPart(p, heightOfPart(p))]), good = parts.every(p => ['cylinder', 'cone', 'hemisphere', 'frustum'].includes(p.kind) && (p.r ?? p.d) > 0 && heightOfPart(p) > 0 && (p.kind !== 'frustum' || p.top > 0));
        if (!good) return ['every part needs a kind, a radius or diameter, and a height'];
        parts.forEach((p, i) => {
            if (i && (ends[i][0] < 1e-9 || ends[i - 1][1] < 1e-9)) out.push('two parts meet at a point');
            for (const [k, v] of [['r', p.r ?? p.d / 2], ['d', p.d ?? 2 * p.r], ['h', heightOfPart(p)], ['top', p.top]]) if (p.show?.[k] != null) out.push(...misread(`the ${p.kind}'s ${k}`, p.show[k], v));
        });
        if (water && !(water.depth > 0 && water.depth <= heightOfParts(parts) + 1e-9)) out.push('the water is deeper than the container');
        if (water) out.push(...misread('the water', water.label, water.depth));
        return out;
    },
    pareto({ bars, step, read, hide = [] }) {
        const total = bars.reduce((s, b) => s + b.freq, 0), out = [];
        if (bars.some(b => !(b.freq > 0))) out.push('every column needs a frequency');
        if (new Set(bars.map(b => b.x)).size < bars.length) out.push('two columns have the same name');
        if (step && !near(total / step, Math.round(total / step))) out.push(`the total ${total} is not on a gridline, so 100% is level with no frequency`);
        if (read != null && !(read * total / 100 >= paretoOrder(bars)[0].freq - 1e-9 && read <= 100)) out.push(`the line does not reach ${read}%`);
        for (const n of hide) if (!bars.some(b => b.x === n)) out.push(`there is no column ${n}`);
        return out;
    },
    table({ head, rows }) {
        return head && rows.some(r => r.length > head.length) ? ['a row has more cells than the headings'] : [];
    },
    'radial-survey'(d) {
        const out = d.stations.some(s => !(s.dist > 0)) ? ['a distance must be positive'] : [], T = trianglesOf(d);
        if (d.stations.length < 3 || !near(T.reduce((s, t) => s + t.angle, 0), 360)) out.push('the corners must go once round, in order of bearing');
        if (T.some(t => t.angle >= 180)) out.push('the point measured from is not inside the block');
        for (const n of d.hide || []) if (!d.stations.some(s => s.name === n)) out.push(`there is no corner ${n}`);
        for (const n of d.side || []) if (!T.some(t => t.names === n)) out.push(`there is no boundary ${n}`);
        return out;
    },
    'offset-survey'({ at, above, below }) {
        const out = [above, below].some(h => h && h.length !== at.length) ? ['every offset needs a place along the line'] : [];
        if (at.some((v, i) => i && v <= at[i - 1])) out.push('the places along the line must increase');
        if ([...above, ...(below || [])].some(h => h < 0)) out.push('an offset is negative');
        return out;
    },
    'floor-plan'({ rooms, doors = [], windows = [], fittings = [] }) {
        const out = [], over = (p, q) => p.x < q.x + q.w - 1e-9 && q.x < p.x + p.w - 1e-9 && p.y < q.y + q.h - 1e-9 && q.y < p.y + p.h - 1e-9;
        rooms.forEach((p, i) => rooms.slice(i + 1).forEach(q => { if (over(p, q)) out.push(`${p.name} and ${q.name} overlap`); }));
        const onWall = (o) => rooms.some(r => (o.up ? [r.x, r.x + r.w].some(x => near(x, o.x)) && o.y >= r.y - 1e-9 && o.y + o.w <= r.y + r.h + 1e-9 : [r.y, r.y + r.h].some(y => near(y, o.y)) && o.x >= r.x - 1e-9 && o.x + o.w <= r.x + r.w + 1e-9));
        for (const o of [...doors, ...windows]) if (!onWall(o)) out.push(`a door or window at (${o.x}, ${o.y}) is not in a wall`);
        for (const f of fittings) if (!rooms.some(r => f.x >= r.x - 1e-9 && f.y >= r.y - 1e-9 && f.x + f.w <= r.x + r.w + 1e-9 && f.y + f.h <= r.y + r.h + 1e-9)) out.push(`the ${f.kind} is not inside a room`);
        return out;
    },
    globe({ places, face = globeFace(places), tilt = 12 }) {
        return places.flatMap(p => (Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 ? [`${p.name} is not on the Earth`] : globePoint(p, face, tilt)[2] < 0.08 ? [`${p.name} is on the far side of the globe`] : []));
    },
    'tower-3d'(d) {
        const out = [], obs = observersOf(d);
        if (d.from.length < 2) out.push('a tower is sighted from two points');
        if (obs.some(o => !(o.elevation > 0 && o.elevation < 90))) out.push('an angle of elevation must be between 0° and 90°');
        (Array.isArray(d.show?.elevation) ? d.show.elevation : []).forEach((s, i) => { const m = String(s).match(/^(\d+(?:\.\d+)?)°$/); if (m && !near(+m[1], obs[i].elevation)) out.push(`an elevation of ${obs[i].elevation}° is labelled ${s}`); });
        return out;
    },
    forces({ scene, angle = 0, angleLabel, forces, masses = [] }) {
        const out = [], two = scene === 'hanging' || scene === 'table', m = String(angleLabel ?? '').match(/^(\d+(?:\.\d+)?)°$/);
        if (!['level', 'incline', 'air', 'hanging', 'table'].includes(scene)) out.push(`no scene called ${scene}`);
        if (scene === 'incline' && !(angle >= 10 && angle <= 60)) out.push('a slope is drawn from 10° to 60°');
        if (m && +m[1] !== angle) out.push(`a slope of ${angle}° is labelled ${angleLabel}`);
        if (two && masses.length !== 2) out.push('a pulley joins two masses');
        for (const f of forces) if (f.on && !two || f.on > 1) out.push(`${f.label} acts on a mass that is not there`);
        if (new Set(forces.map(f => `${f.on ?? 0} ${f.to}`)).size < forces.length) out.push('two forces are drawn on top of each other');
        return out;
    },
    revolution({ of, on: [a, b], about = 'x', inner, x, y }) {
        const out = [], ts = Array.from({ length: 61 }, (_, i) => a + (b - a) * i / 60), v = ts.map(t => valueAt(of, t)), g = ts.map(t => (inner ? valueAt(inner, t) : 0)), [along, across] = about === 'y' ? [y, x] : [x, y];
        if (v.some(n => !Number.isFinite(n))) return ['the curve has a gap in the region'];
        if (v.some((n, i) => n < g[i] - 1e-9 || g[i] < 0)) out.push('the curve must stay outside the hole, on one side of the axis');
        if (a < along[0] || b > along[1] || Math.max(...v) > Math.min(across[1], -across[0])) out.push('the solid runs past the window');
        return out;
    },
    vectors(d) {
        const out = [], V = (e) => vectorOf(d.defs, e), scales = [];
        try {
            for (const a of [...d.angles || []]) {
                const deg = angleBetween(...a.of.map(V)), m = String(a.label ?? '').match(/^(\d+(?:\.\d+)?)°$/);
                if (!Number.isFinite(deg)) out.push('an angle needs two vectors with length');
                if (m && Math.abs(m[1] - deg) > 1) out.push(`an angle of ${deg.toFixed(1)}° is labelled ${a.label}`);
            }
            for (const a of d.arrows || []) {
                if (lengthOf(V(a.v)) < 1e-9) out.push(`${a.v} has no length to draw`);
                const m = String(a.label ?? '').match(/^(\d+(?:\.\d+)?)( \D.*)?$/);
                if (m) scales.push(m[1] / lengthOf(V(a.v)));
                if (d.x) for (const p of [V(a.from ?? 'O'), plus(V(a.from ?? 'O'), V(a.v))]) if (p[0] < d.x[0] || p[0] > d.x[1] || p[1] < d.y[0] || p[1] > d.y[1]) out.push(`${a.v} leaves the window`);
            }
            for (const p of d.projections || []) { V(p.of); V(p.on); }
            for (const e of [...(d.shapes || []).flat(), ...(d.components || []), ...(d.points || []).map(p => p.at)]) V(e);
        } catch (e) { return [e.message]; }
        if (scales.some(s => !near(s, scales[0], 0.02))) out.push('the lengths written on the arrows are not in proportion to the arrows');
        return out;
    },
    'axes-3d'({ size, low = [0, 0, 0], defs = {}, points = [], arrows = [], lines = [], spheres = [], paths = [] }) {
        const out = [], V = (e) => (e === 'O' ? [0, 0, 0] : vectorOf(defs, e)), fits = (p) => p.every((v, i) => v >= -Math.max(low[i], size[i] * 0.55) - 1e-9 && v <= size[i] + 1e-9);
        try {
            for (const p of points) {
                if (!fits(V(p.at))) out.push(`(${V(p.at).join(', ')}) is outside the axes`);
                const m = String(p.label ?? '').match(/\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)$/);
                if (m && !V(p.at).every((v, i) => near(v, Number(m[i + 1]), 5e-3))) out.push(`the point (${V(p.at).join(', ')}) is labelled ${p.label}`);
            }
            for (const a of arrows) if (!fits(plus(V(a.from ?? 'O'), V(a.v)))) out.push(`${a.v} leaves the axes`);
            for (const l of lines) if (lengthOf(V(l.along)) < 1e-9 || !fits(V(l.through))) out.push('a line needs a direction and a point inside the axes');
        } catch (e) { return [e.message]; }
        for (const s of spheres) if (!(s.r > 0)) out.push('a sphere needs a radius');
        for (const c of paths) if (Array.from({ length: 121 }, (_, i) => { const t = c.t[0] + (c.t[1] - c.t[0]) * i / 120; return [c.x, c.y, c.z].map(f => valueAt(f, t)); }).some(p => !p.every(Number.isFinite) || !fits(p))) out.push('a curve leaves the axes');
        return out;
    },
    'complex-plane'(d) {
        const out = [], { x, y, points = [], roots, loci = [], region = [] } = d, inside = ([a, b]) => a >= x[0] && a <= x[1] && b >= y[0] && b <= y[1];
        for (const p of points) {
            if (!inside(p.z)) out.push(`${complexText(p.z)} is outside the window`);
            if (/^-?[\d.]*i?$|^-?[\d.]+ [-+] [\d.]*i$/.test(p.label ?? '-') && p.label && p.label !== complexText(p.z)) out.push(`${complexText(p.z)} is labelled ${p.label}`);
        }
        if (roots && !rootsOf(roots.of, roots.n).every(inside)) out.push('a root is outside the window');
        if (roots?.labels && roots.labels.length !== roots.n) out.push(`${roots.labels.length} labels for ${roots.n} roots`);
        const holds = (cs) => { for (let i = 1; i < 60; i++) for (let j = 1; j < 60; j++) if (cs.every(c => satisfies(c, [x[0] + (x[1] - x[0]) * i / 60, y[0] + (y[1] - y[0]) * j / 60]))) return true; return false; };
        if (region.length && !holds(region)) out.push('nothing in the window satisfies the region');
        if (region.some(c => c.op === '=' || c.is != null) || loci.some(c => c.op !== '=' && c.is == null)) out.push('a locus is a line or curve (=), a region an inequality');
        return out;
    },
    sector: ({ theta, missing }) => (!(theta > 0 && theta < 360) ? [`a sector can't turn through ${theta}°`] : missing === 'segment' && theta >= 180 ? ['the shaded segment is the smaller part, so its angle is under 180°'] : []),
    'unit-circle': ({ angle, point }) => (point === 'exact' && !exactPoint(angle) ? [`${angle}° has no exact values to print`] : []),
    tree(d) {
        const out = d.stages ? branchProblems(d.stages) : [...branchProblems(d.first), ...d.second.flatMap((b, i) => branchProblems(b, d.first[i].l))];
        if (d.products && leavesOf(d.stages).some(o => !o.p)) out.push('a branch has no chance to multiply');
        return out;
    },
    'normal-curve'({ mu = 0, sigma = 1, shade = [], marks = [] }) {
        const out = sigma > 0 ? [] : ['the standard deviation must be positive'];
        for (const s of shade) {
            if (s.from != null && s.to != null && !(s.from < s.to)) out.push(`shading runs from ${s.from} to ${s.to}`);
            if (s.label === 'percent' && rulePercent(s, mu, sigma) == null) out.push('the 68–95–99.7 rule needs whole standard deviations');
        }
        for (const v of [...marks.map(m => m?.at ?? m), ...shade.flatMap(s => [s.from, s.to])]) if (v != null && Math.abs((v - mu) / sigma) > 3.6) out.push(`${v} is off the end of the curve`);
        return out;
    },
    density(d) {
        const { of, on: [a, b], shade = [], marks = [] } = d, out = [], total = integralOf(of, a, b), [lo, hi] = densityWindow(d).x;
        if (!near(total, 1, 1e-4)) out.push(`the area under the density is ${total}, not 1`);
        if (Array.from({ length: 201 }, (_, i) => valueAt(of, a + (b - a) * i / 200)).some(v => v < -1e-9)) out.push('the density goes below zero');
        for (const s of shade) if ((s.from ?? a) < a || (s.to ?? b) > b || !((s.from ?? a) < (s.to ?? b))) out.push('shading runs past the density');
        for (const m of marks) if (typeof m === 'object' && (m.at < lo || m.at > hi)) out.push(`${m.at} is outside the window`);
        return out;
    },
    'prob-bars'({ dist, hide = [], shade }) {
        const all = outcomesOf(dist), sum = all.reduce((s, o) => s + o.p, 0), out = [];
        if (!near(sum, 1, 1e-6)) out.push(`the probabilities add to ${sum}`);
        if (all.some(o => !(o.p >= 0 && o.p <= 1))) out.push('a probability is not between 0 and 1');
        if (hide.some(x => !all.some(o => o.x === x))) out.push('a hidden value is not in the distribution');
        if (shade && !all.some(o => o.x >= (shade.from ?? -Infinity) && o.x <= (shade.to ?? Infinity))) out.push('no column is shaded');
        return out;
    },
    'box-plot'({ min, q1, med, q3, max, outliers = [], lo = -Infinity, hi = Infinity }) {
        const five = [min, q1, med, q3, max], out = [];
        if (five.some((v, i) => i && !(v >= five[i - 1]))) out.push('the five values of the box plot are not in order');
        if (outliers.some(v => v >= min && v <= max)) out.push('an outlier sits on the box plot itself');
        if ([...five, ...outliers].some(v => v < lo || v > hi)) out.push('the box plot runs off its number line');
        return out;
    },
    histogram({ bins, polygon, cumulative, read = [] }) {
        const out = [], sum = bins.reduce((s, b) => s + b.freq, 0);
        if (bins.some(b => b.from != null || b.to != null) && bins.some((b, i) => !(b.to > (i ? bins[i - 1].to : b.from)))) out.push('the classes do not follow on from each other');
        if (read.length && !(polygon && cumulative)) out.push('values are read from a cumulative frequency polygon');
        if (read.some(r => r !== 'median' && !(r > 0 && r <= sum))) out.push('a reading is above the total frequency');
        return out;
    },
    scatter({ groups, pts = (groups || []).flatMap(g => g.pts), line, fit, xMin = 0, yMin = 0, xMax, yMax }) {
        const out = line && fit ? ['a scatter plot takes a line or fit, not both'] : [];
        if (groups && (groups.length > 3 || groups.some(g => !g.label))) out.push('a scatter plot tells two or three named groups apart');
        if (!pts.length && !(xMax && yMax)) out.push('axes with no points need xMax and yMax');
        for (const [x, y] of pts) if (x < xMin || y < yMin || x > (xMax ?? Infinity) || y > (yMax ?? Infinity)) out.push(`the point (${x}, ${y}) is outside the axes`);
        return out;
    },
    venn({ regions = {}, total, sets, shade = [] }) {
        const { a, ab, b, out: rest } = regions, all = [a, ab, b, rest], out = [], num = (v) => typeof v === 'number';
        if (num(total) && all.every(num) && !near(a + ab + b + rest, total)) out.push(`the regions add to ${a + ab + b + rest}, not ${total}`);
        if (num(sets?.a) && num(a) && num(ab) && !near(a + ab, sets.a)) out.push('the first set does not add up');
        if (num(sets?.b) && num(b) && num(ab) && !near(b + ab, sets.b)) out.push('the second set does not add up');
        if (shade.some(r => !['a', 'ab', 'b', 'out'].includes(r))) out.push('no such region to shade');
        return out;
    },
    'weighted-network'(d) {
        const { net, W, H, path, tree, flow, cut } = d, out = netProblems(net, W, H);
        if ((path || tree || flow || cut) && net.edges.some(e => e[2] == null)) return [...out, 'a marked path, tree, flow or cut needs a weight on every edge'];
        if (out.length) return out;
        if ([d.hide, d.blank, d.omit].some(l => Array.isArray(l) && l.some(i => !net.edges[i]))) out.push('an edge to leave out is not in the network');
        const best = path && shortestPath(net, ...path), least = tree && spanningTree(net);
        if (path && !best) out.push(`there is no route from ${path[0]} to ${path[1]}`);
        if (tree && !least) out.push('the network is in pieces, so it has no spanning tree');
        // One answer is marked as the answer, so there must be only one. ties: true is for a question about ties.
        if (!d.ties && best?.count > 1) out.push(`${best.count} routes from ${path[0]} to ${path[1]} are equally short, and one is marked`);
        if (!d.ties && least && !least.unique) out.push('another spanning tree is as light as the one marked');
        if (!d.ties && cut?.min && !maxFlow(net, ...cut.min).unique) out.push('another cut is as small as the one marked');
        if (flow && !net.directed || cut && !net.directed) out.push('flows and cuts need a directed network');
        if (flow === true) {
            net.edges.forEach(([a, b, w, o]) => { if (!(o?.flow >= 0 && o.flow <= w)) out.push(`the flow ${o?.flow} from ${a} to ${b} does not fit its capacity ${w}`); });
            for (const v of verticesOf(net)) {
                const sum = (k) => net.edges.filter(e => e[k] === v).reduce((s, e) => s + (e[3]?.flow || 0), 0), into = net.edges.some(e => e[1] === v), from = net.edges.some(e => e[0] === v);
                if (into && from && sum(0) !== sum(1)) out.push(`the flow into ${v} is ${sum(1)} and the flow out is ${sum(0)}`);
            }
        }
        if (Array.isArray(cut)) {
            if (cut.some(v => !verticesOf(net).includes(v)) || !cut.length || cut.length >= verticesOf(net).length) out.push('a cut needs vertices on both sides');
            else if (!separate(placeVertices(net, W, H), cut)) out.push('no straight line makes this cut: move the vertices');
        }
        return out;
    },
    'activity-network'(d) {
        const out = projectProblems(d);
        if (!out.length && d.critical && !d.ties && criticalPath(d.net).paths.length > 1) out.push('the project has more than one critical path');
        return out;
    },
    gantt: projectProblems,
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
        for (const l of d.launch || []) {
            const c = d.paths?.[l.path ?? 0], v = c && launchOf(c)[1], mps = String(l.speed ?? '').match(/^(\d+(?:\.\d+)?)( m\/s)?$/);
            if (!v || !(lengthOf(v) > 0)) { out.push('a launch needs a path that starts with some speed'); continue; }
            if (mps && Math.abs(mps[1] - lengthOf(v)) > 0.05) out.push(`the launch speed is ${lengthOf(v).toFixed(2)} but is labelled ${l.speed}`);
            out.push(...misread('the launch angle', l.angle, Math.atan2(Math.abs(v[1]), Math.abs(v[0])) * 180 / Math.PI));
        }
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
    const check = diagram && CHECKS[diagram.type], out = check ? check(diagram) : [];
    return check && !out.length ? unread(diagram) : [...new Set(out)];
}
// An option the drawing never looks at is a slip in the question that made it (`fns` for `curves`), and would
// otherwise be dropped without a word.
function unread(d) {
    const seen = new Set(['type', 'essential', 'W', 'H', 'ties']);
    buildPrims(new Proxy(d, { get: (o, k) => (seen.add(k), o[k]), ownKeys: (o) => { Object.keys(o).forEach(k => seen.add(k)); return Reflect.ownKeys(o); } }));
    return Object.keys(d).filter(k => d[k] !== undefined && !seen.has(k)).map(k => `nothing in the drawing uses "${k}"`);
}
/** What is wrong with a question's drawings: its diagram, and the finished drawing when a student draws the answer. */
export function questionProblems({ diagram, answerDiagram, answer }) {
    const out = [...diagramProblems(diagram)];
    if (diagram?.type === 'choices' && !(diagram.essential && ['A', 'B', 'C', 'D'].includes(answer))) out.push('four drawings to choose from are essential, and the answer is the letter A, B, C or D');
    if (!answerDiagram) return out;
    out.push(...diagramProblems(answerDiagram).map(s => `finished drawing: ${s}`));
    if (!diagram?.essential) return [...out, 'a question answered with a drawing needs an essential diagram to draw on'];
    const [p, q] = [diagram, answerDiagram].map(buildPrims);
    if (JSON.stringify(p) === JSON.stringify(q)) out.push('the finished drawing is the same as the one in the question');
    // The same picture, finished, takes the same space. A different one (a table drawn as a network) is scaled to fit it.
    if (diagram.type === answerDiagram.type && (Math.abs(p.w - q.w) > 0.12 * p.w + 6 || Math.abs(p.h - q.h) > 0.12 * p.h + 6)) out.push(`the finished drawing is ${q.w} by ${q.h}, not ${p.w} by ${p.h}`);
    return out;
}
/** The types it knows how to check. */
export const CHECKED_TYPES = Object.keys(CHECKS);
