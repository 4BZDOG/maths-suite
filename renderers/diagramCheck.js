// renderers/diagramCheck.js
// diagramProblems(diagram): everything in a diagram's data that would make the picture disagree with
// itself or hide something the question needs. A Stage 6 diagram should give an empty list; the tests
// run it over every sample and every question the generators write (test/diagrams.test.mjs), so a
// question whose picture and answer key could differ fails before it reaches a worksheet.

import { valueAt, crossingsOf, integralOf } from '../core/functions.js';
import { outcomesOf } from '../core/distributions.js';
import { rulePercent, leavesOf, densityWindow } from './diagramStats.js';
import { exactPoint, complexText } from './diagramVectors.js';
import { vectorOf, plus, lengthOf, angleBetween, rootsOf, satisfies } from '../core/vectors.js';
import { globePoint, globeFace } from './diagramSurvey.js';
import { trianglesOf, observersOf } from '../core/surveys.js';
import { pointsOf } from './diagramPlane.js';
import { placeVertices, separate } from './diagramNetwork.js';
import { verticesOf, shortestPath, spanningTree, maxFlow, criticalPath, eventOrder } from '../core/networks.js';

const near = (p, q, tol = 1e-6) => Math.abs(p - q) <= tol * Math.max(1, Math.abs(p), Math.abs(q));
/** "(3, -4)" as numbers, or null for any other text. */
export const coordsIn = (s) => { const m = String(s).match(/^[A-Z]?\s?\((-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\)$/); return m && [Number(m[1]), Number(m[2])]; };

// What can be wrong with any network: a vertex left out, an edge drawn through a vertex it doesn't meet.
function netProblems(net, W, H) {
    const out = [], vs = verticesOf(net), pos = placeVertices(net, W, H);
    for (const [a, b, w] of net.edges) {
        for (const v of [a, b]) if (!pos.has(v)) out.push(`the edge ${a} to ${b} ends at ${v}, which has no place`);
        if (!(w >= 0)) out.push(`the edge ${a} to ${b} has the weight ${w}`);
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

const CHECKS = {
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
    'floor-plan'({ rooms, doors = [], windows = [] }) {
        const out = [], over = (p, q) => p.x < q.x + q.w - 1e-9 && q.x < p.x + p.w - 1e-9 && p.y < q.y + q.h - 1e-9 && q.y < p.y + p.h - 1e-9;
        rooms.forEach((p, i) => rooms.slice(i + 1).forEach(q => { if (over(p, q)) out.push(`${p.name} and ${q.name} overlap`); }));
        const onWall = (o) => rooms.some(r => (o.up ? [r.x, r.x + r.w].some(x => near(x, o.x)) && o.y >= r.y - 1e-9 && o.y + o.w <= r.y + r.h + 1e-9 : [r.y, r.y + r.h].some(y => near(y, o.y)) && o.x >= r.x - 1e-9 && o.x + o.w <= r.x + r.w + 1e-9));
        for (const o of [...doors, ...windows]) if (!onWall(o)) out.push(`a door or window at (${o.x}, ${o.y}) is not in a wall`);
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
    'axes-3d'({ size, defs = {}, points = [], arrows = [], lines = [], spheres = [] }) {
        const out = [], V = (e) => (e === 'O' ? [0, 0, 0] : vectorOf(defs, e)), fits = (p) => p.every((v, i) => v >= -size[i] * 0.55 && v <= size[i] + 1e-9);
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
    histogram({ bins, polygon, cumulative, read = [] }) {
        const out = [], sum = bins.reduce((s, b) => s + b.freq, 0);
        if (bins.some(b => b.from != null || b.to != null) && bins.some((b, i) => !(b.to > (i ? bins[i - 1].to : b.from)))) out.push('the classes do not follow on from each other');
        if (read.length && !(polygon && cumulative)) out.push('values are read from a cumulative frequency polygon');
        if (read.some(r => r !== 'median' && !(r > 0 && r <= sum))) out.push('a reading is above the total frequency');
        return out;
    },
    scatter({ pts, line, fit, xMin = 0, yMin = 0, xMax, yMax }) {
        const out = line && fit ? ['a scatter plot takes a line or fit, not both'] : [];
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
        if (out.length) return out;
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
