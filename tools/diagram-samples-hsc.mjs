// Diagrams of the kinds past HSC papers print, with our own numbers: [what it shows, diagram, courses].
// docs/stages/stage-6-hsc-diagrams.md says how often each kind turns up and what it needs. These are the
// models for a question generator to copy: measurements come from core/figures.js, so a label is never typed.
import { between, cuboid, lyingPrism, onBearing, polar, pyramid, regularPolygon, triangleFrom } from '../core/figures.js';

const essential = true, PI = Math.PI;
const fig = (o) => ({ type: 'geometry', essential, ...o });
const solid = ({ pts, faces }, more, o) => ({ type: 'solid-figure', essential, pts: { ...pts, ...more }, faces, ...o });

const FIELD = triangleFrom({ b: 85, c: 120, A: 52 });
const P = [0, 0], Q = onBearing(P, 12, 58), R = onBearing(Q, 9, 142);
const TOWER = { A: [0, 0], B: [18, 0], D: [30, 0], C: [18, 18 * Math.tan(40 * PI / 180)] };
const FAN = { O: [0, 0], A: polar(P, 24, 35), B: polar(P, 24, 145), C: polar(P, 9, 35), D: polar(P, 9, 145) };
const PIPE = { O: [0, 0], A: polar(P, 25, 270 - 53.13010235), B: polar(P, 25, 270 + 53.13010235) };
const SHED = { A: [0, 0], B: [8, 0], C: [8, 5], D: [0, 5], O: [4, 5 - 4 / Math.tan(55 * PI / 180)] };
const BOX = cuboid(12, 5, 6), SPIRE = pyramid([[0, 0], [10, 0], [10, 10], [0, 10]], 12), TENT = lyingPrism([[0, 0], [3, 0], [1.5, 2]], 4.2);
const DEPOTS = { at: { P: [0, 1], Q: [1.5, 2], R: [1.5, 0], S: [3.2, 1.9], T: [3.2, 0.1], U: [4.7, 1] }, edges: [['P', 'Q', 12], ['P', 'R', 9], ['Q', 'R', 7], ['Q', 'S', 14], ['R', 'T', 10], ['S', 'T', 6], ['S', 'U', 8], ['T', 'U', 13]] };

export const HSC_SAMPLES = [
    // ── figures drawn from their measurements
    ['triangle from two sides and an angle', fig({ pts: FIELD, unit: 'm', shapes: [['A', 'B', 'C']], segs: [{ of: 'AB', label: 'len' }, { of: 'AC', label: 'len' }, { of: 'BC', label: '?' }], angles: [{ at: 'A', from: 'B', to: 'C' }] }), 'Std 2, Adv'],
    ['two legs with bearings', fig({ pts: { P, Q, R }, unit: 'km', segs: [{ of: 'PQ', label: 'len' }, { of: 'QR', label: 'len' }, { of: 'PR', dash: true }], north: ['P', 'Q'], angles: [{ at: 'P', from: 'N', to: 'Q', turn: -1 }, { at: 'Q', from: 'N', to: 'R', turn: -1 }], dots: ['P', 'Q', 'R'] }), 'Std 2, Adv'],
    ['bearing past 180°', fig({ pts: { A: P, B: onBearing(P, 7, 235), C: onBearing(P, 5, 120) }, unit: 'km', segs: [{ of: 'AB', label: 'len' }, { of: 'AC', label: 'len' }, 'BC'], north: ['A'], angles: [{ at: 'A', from: 'N', to: 'C', turn: -1 }, { at: 'A', from: 'N', to: 'B', turn: -1 }] }), 'Std 2, Adv'],
    ['two triangles that share a height', fig({ pts: TOWER, unit: 'm', shapes: [['A', 'D', 'C']], segs: [{ of: 'BC', label: 'h' }], angles: [{ at: 'A', from: 'B', to: 'C' }, { at: 'D', from: 'B', to: 'C', label: 'min' }, { at: 'B', from: 'D', to: 'C', right: true }], dims: [{ of: 'AB' }, { of: 'BD' }] }), 'Std 2, Adv'],
    ['triangle not to scale', fig({ pts: triangleFrom({ a: 7, b: 9, c: 11 }), nts: true, shapes: [['A', 'B', 'C']], segs: [{ of: 'AB', label: '2x' }, { of: 'AC', label: 'x + 3' }], angles: [{ at: 'A', from: 'B', to: 'C', label: '60°' }] }), 'Adv, Ext 1'],
    ['wiper blade: part of a sector', fig({ pts: FAN, unit: 'cm', shapes: [[['O', 'A', 'B'], ['O', 'D', 'C', -1]]], segs: [{ of: 'OC', dash: true, label: 'len' }, { of: 'OD', dash: true }, { of: 'CA', label: 'len' }], shade: [{ in: [[['O', 'A', 'B'], ['O', 'D', 'C', -1]]] }], angles: [{ at: 'O', from: 'A', to: 'B', turn: 1 }], names: { A: null, B: null, C: null, D: null } }), 'Std 2, Adv'],
    ['water in a pipe: a segment', fig({ pts: PIPE, unit: 'cm', circles: [{ c: 'O', to: 'A' }], segs: [{ of: 'AB', label: 'len' }, { of: 'OA', label: 'len' }, 'OB'], shade: [{ in: [[['O', 'A', 'B']]] }], angles: [{ at: 'O', from: 'A', to: 'B', label: 'θ' }] }), 'Std 2, Adv'],
    ['wall with an arc on top', fig({ pts: SHED, unit: 'm', shapes: [['A', 'B', 'C', ['O', 'C', 'D']]], segs: [{ of: 'CD', dash: true }, { of: 'OC', dash: true }, { of: 'OD', dash: true }], angles: [{ at: 'O', from: 'C', to: 'D' }], dims: [{ of: 'AB' }, { of: 'AD' }] }), 'Std 2, Adv'],
    ['semicircle with a triangle cut out', fig({ pts: { O: P, A: [-6.5, 0], B: [6.5, 0], C: polar(P, 6.5, 112.61986495) }, unit: 'cm', shapes: [['A', 'B', ['O', 'B', 'A']]], segs: [{ of: 'AC', label: 'len' }, { of: 'BC', label: 'len' }], shade: [{ in: [['A', 'B', ['O', 'B', 'A']]], out: [['A', 'B', 'C']] }], angles: [{ at: 'C', from: 'A', to: 'B', right: true }] }), 'Std 2, Adv'],
    ['two circles that overlap', fig({ pts: { P, Q: [6, 0] }, unit: 'cm', circles: [{ c: 'P', to: 'Q' }, { c: 'Q', to: 'P' }], shade: [{ in: [{ c: 'P', to: 'Q' }, { c: 'Q', to: 'P' }] }], segs: [{ of: 'PQ', label: 'len' }] }), 'Adv'],
    ['regular polygon and its centre', fig({ pts: regularPolygon(10, 6), unit: 'cm', shapes: [[...'ABCDEFGHIJ']], segs: [{ of: 'OA', label: 'len' }, 'OB'], angles: [{ at: 'O', from: 'A', to: 'B', label: 'θ' }], names: Object.fromEntries([...'CDEFGHIJ'].map(n => [n, null])) }), 'Std 2, Adv'],
    ['paddock cut by a fence', fig({ pts: { A: [0, 0], B: [40, 0], C: [40, 22], D: [0, 22], E: [15, 0], F: [15, 22] }, unit: 'm', shapes: [['A', 'B', 'C', 'D']], segs: [{ of: 'EF', dash: true }], dims: [{ of: 'AE', label: 'x m' }, { of: 'AB' }, { of: 'BC' }], names: { E: null, F: null } }), 'Std 1, Std 2, Adv'],
    // ── solids with lettered corners
    ['box and its long diagonal', solid(BOX, {}, { unit: 'cm', segs: ['AG', 'AC', { of: 'AB', label: 'len' }, { of: 'BC', label: 'len' }, { of: 'CG', label: 'len' }], shade: [['A', 'C', 'G']], angles: [{ at: 'A', from: 'C', to: 'G', label: 'θ' }, { at: 'C', from: 'A', to: 'G', right: true }] }), 'Std 2, Adv, Ext 1'],
    ['box with a midpoint', solid(BOX, { M: between(BOX.pts.G, BOX.pts.H) }, { unit: 'cm', segs: ['AM', 'BM', { of: 'AB', label: 'len' }], dots: ['M'], angles: [{ at: 'M', from: 'A', to: 'B', label: '?' }] }), 'Ext 1, Ext 2'],
    ['pyramid with its height', solid(SPIRE, { O: [5, 5, 0] }, { unit: 'm', segs: ['AC', 'BD', { of: 'VO', label: 'len' }, { of: 'AB', label: 'len' }], angles: [{ at: 'O', from: 'C', to: 'V', right: true }] }), 'Std 2, Adv, Ext 1'],
    ['tent: a triangular prism', solid(TENT, {}, { unit: 'm', segs: [{ of: 'AB', label: 'len' }, { of: 'BE', label: 'len' }, { of: 'AC', label: 'len' }] }), 'Std 1, Std 2'],
    ['tetrahedron with midpoints', solid(pyramid([[0, 0], [6, 0], [2, 5]], 5.5, { apex: 'D' }), { M: [3, 0, 0], N: between([2, 5, 0], [8 / 3, 5 / 3, 5.5]) }, { segs: [{ of: 'MN' }], dots: ['M', 'N'] }), 'Ext 2'],
    // ── round solids joined end to end
    ['silo: a cylinder and a hemisphere', { type: 'round-solid', essential, unit: 'm', parts: [{ kind: 'cylinder', d: 5, h: 8 }, { kind: 'hemisphere', d: 5 }] }, 'Std 1, Std 2'],
    ['capsule on its side', { type: 'round-solid', essential, unit: 'mm', lying: true, total: true, parts: [{ kind: 'hemisphere', d: 7, down: true }, { kind: 'cylinder', d: 7, h: 12, show: { h: null } }, { kind: 'hemisphere', d: 7 }] }, 'Std 2, Adv'],
    ['cone filling with water', { type: 'round-solid', essential, unit: 'cm', parts: [{ kind: 'cone', r: 6, h: 15, down: true }], water: { depth: 9, label: 'h' } }, 'Adv, Ext 1'],
    ['container made of two cylinders', { type: 'round-solid', essential, unit: 'cm', parts: [{ kind: 'cylinder', r: 9, h: 6 }, { kind: 'cylinder', r: 4, h: 10 }] }, 'Std 2, Adv'],
    ['bucket: part of a cone', { type: 'round-solid', essential, unit: 'cm', parts: [{ kind: 'frustum', r: 11, top: 15, h: 28 }] }, 'Adv, Ext 1'],
    // ── data, tables and networks to complete
    ['Pareto chart', { type: 'pareto', essential, step: 20, read: 80, bars: [{ x: 'Late delivery', freq: 48 }, { x: 'Damaged goods', freq: 30 }, { x: 'Wrong item', freq: 18 }, { x: 'Billing error', freq: 12 }, { x: 'Slow reply', freq: 7 }, { x: 'Other', freq: 5 }] }, 'Std 1, Std 2, Adv'],
    ['Pareto chart to complete', { type: 'pareto', essential, step: 10, line: false, hide: ['Traffic'], bars: [{ x: 'Bus late', freq: 21 }, { x: 'Slept in', freq: 9 }, { x: 'Traffic', freq: 14 }, { x: 'Illness', freq: 6 }] }, 'Std 2, Adv'],
    ['scatter plot of two groups', { type: 'scatter', essential, xMax: 10, yMax: 50, xTitle: 'Training (hours a week)', yTitle: 'Push-ups', groups: [{ label: 'Rowers', pts: [[2, 12], [3, 18], [5, 24], [7, 33], [9, 41]] }, { label: 'Runners', pts: [[2, 7], [4, 11], [6, 17], [7, 18], [9, 25]] }] }, 'Std 2, Adv'],
    ['axes to plot a scatter plot on', { type: 'scatter', essential, xMax: 10, yMax: 50, xTitle: 'Age (years)', yTitle: 'Value ($1000)', pts: [] }, 'Std 1, Std 2'],
    ['spreadsheet with cells to find', { type: 'table', essential, sheet: true, head: ['Item', 'Weekly', 'Yearly'], rows: [['Rent', 410, 21320], ['Phone', 15, ''], ['Food', 120, 6240], ['Total', '', '']] }, 'Std 1, Std 2'],
    ['loan repayment table', { type: 'table', essential, head: ['Month', 'Amount owing at start', 'Interest', 'Repayment', 'Amount owing at end'], rows: [[1, '$8000.00', '$40.00', '$500.00', '$7540.00'], [2, '$7540.00', '$37.70', '$500.00', { b: true, s: 'A' }], [3, '', { b: true, s: 'B' }, '$500.00', '']] }, 'Std 1, Std 2, Adv'],
    ['network to finish from a table', { type: 'weighted-network', essential, net: DEPOTS, omit: [3, 6], blank: [1] }, 'Std 2'],
    // ── projectiles and curves in space
    ['launch speed and angle', { type: 'curves', essential, x: [0, 60], y: [0, 24], numbers: false, grid: false, W: 280, H: 112, paths: [{ x: { f: 'poly', c: [0, 15] }, y: { f: 'poly', c: [0, 18, -5] }, t: [0, 3.6] }], launch: [{ speed: 'u', angle: 'θ' }] }, 'Ext 1, Ext 2'],
    ['thrown from a cliff', { type: 'curves', essential, x: [0, 80], y: [0, 60], numbers: false, grid: false, square: true, W: 220, paths: [{ x: { f: 'poly', c: [0, 18] }, y: { f: 'poly', c: [40, 10, -5] }, t: [0, 4] }], launch: [{ speed: 'V', angle: 'θ' }], points: [{ x: 0, y: 40, label: '40 m' }] }, 'Ext 1, Ext 2'],
    ['helix', { type: 'axes-3d', essential, size: [4, 4, 6], low: [4, 4, 0], paths: [{ x: { f: 'cos', a: 3 }, y: { f: 'sin', a: 3 }, z: { f: 'poly', c: [0, 0.3] }, t: [0, 6 * PI] }] }, 'Ext 2'],
    ['spiral on a sphere', { type: 'axes-3d', essential, size: [4, 4, 4], low: [4, 4, 4], numbers: false, spheres: [{ c: [0, 0, 0], r: 3 }], paths: [{ x: { f: 'prod', p: [{ f: 'sin', a: 3 }, { f: 'cos', b: 6 }] }, y: { f: 'prod', p: [{ f: 'sin', a: 3 }, { f: 'sin', b: 6 }] }, z: { f: 'cos', a: 3 }, t: [0, PI] }] }, 'Ext 2'],
];
