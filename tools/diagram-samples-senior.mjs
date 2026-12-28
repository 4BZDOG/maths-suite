// The Stage 6 diagrams, one sample for each thing a course needs drawn: [what it shows, diagram, courses].
// No live topic uses them yet. tools/diagram-sheet.mjs prints them, tools/diagram-gallery.mjs shows them
// on screen, and the tests read them back. The map from focus area to diagram is docs/stages/stage-6-diagrams.md.
const PI = Math.PI;
const essential = true;

const TOWNS = { at: { Dapto: [0, 1], Kiama: [1.6, 0], Berry: [3.4, 0.2], Nowra: [5, 1], Bowral: [1.6, 2], Moss: [3.4, 2] }, edges: [['Dapto', 'Kiama', 27], ['Dapto', 'Bowral', 45], ['Kiama', 'Bowral', 38], ['Kiama', 'Berry', 26], ['Bowral', 'Moss', 11], ['Berry', 'Moss', 41], ['Berry', 'Nowra', 19], ['Moss', 'Nowra', 58]] };
const ROADS = { at: { A: [0, 1], B: [1.4, 2], C: [1.4, 0], D: [2.9, 1.1], E: [4.3, 2], F: [4.3, 0], G: [5.6, 1] }, edges: [['A', 'B', 6], ['A', 'C', 4], ['B', 'C', 5], ['B', 'D', 7], ['C', 'D', 9], ['B', 'E', 12], ['C', 'F', 15], ['D', 'E', 3], ['D', 'F', 5], ['E', 'F', 8], ['E', 'G', 6], ['F', 'G', 7]] };
const PIPES = { directed: true, at: { S: [0, 1], A: [1.7, 2], B: [1.7, 0], C: [3.7, 2], D: [3.7, 0], T: [5.4, 1] }, edges: [['S', 'A', 10], ['S', 'B', 8], ['A', 'C', 6], ['A', 'D', 5], ['B', 'A', 3], ['B', 'D', 7], ['C', 'T', 9], ['D', 'C', 2], ['D', 'T', 10]] };
const PROJECT = { at: { 1: [0, 1], 2: [1.3, 2], 3: [1.3, 0], 4: [2.8, 2], 5: [2.8, 0], 6: [4.3, 1], 7: [5.6, 1] }, edges: [[1, 2, 3, { name: 'A' }], [1, 3, 5, { name: 'B' }], [2, 4, 4, { name: 'C' }], [2, 3, 0, { dummy: true }], [3, 5, 6, { name: 'D' }], [4, 6, 2, { name: 'E' }], [5, 6, 3, { name: 'F' }], [6, 7, 2, { name: 'G' }]] };

const HEIGHTS = [{ label: '150-155', from: 150, to: 155, freq: 3 }, { label: '155-160', to: 160, freq: 7 }, { label: '160-165', to: 165, freq: 11 }, { label: '165-170', to: 170, freq: 9 }, { label: '170-175', to: 175, freq: 6 }];
const coin = (next) => [{ l: 'H', p: '1/2', ...(next && { next }) }, { l: 'T', p: '1/2', ...(next && { next }) }];
const SKEW = { f: 'poly', c: [0, 1, 0, -1 / 4] };        // f(x) = x(4 - x²)/4 on [0, 2]

export const SENIOR_SAMPLES = [
    ['normal curve in z-scores', { type: 'normal-curve', essential, shade: [{ from: -1, to: 2 }], title: 'z' }, 'Std 2, Adv'],
    ['normal curve with values and z-scores', { type: 'normal-curve', essential, mu: 170, sigma: 8, both: true, title: 'cm', shade: [{ from: 178, label: 'percent' }] }, 'Std 2, Adv'],
    ['68, 95 and 99.7 per cent', { type: 'normal-curve', essential, mu: 60, sigma: 12, rule: true }, 'Std 2, Adv'],
    ['percentages in each strip', { type: 'normal-curve', essential, rule: 'strips' }, 'Std 2, Adv'],
    ['normal curve, two tails', { type: 'normal-curve', essential, marks: [{ at: -1.5, label: '-a' }, 0, { at: 1.5, label: 'a' }], shade: [{ to: -1.5, hatch: true }, { from: 1.5, hatch: true }] }, 'Adv'],
    ['normal curve with an area', { type: 'normal-curve', essential, marks: [0, 1.25], shade: [{ to: 1.25, label: 'area' }] }, 'Adv, Ext 1'],
    ['density function with a shaded chance', { type: 'density', essential, of: SKEW, on: [0, 2], shade: [{ from: 0.5, to: 1 }] }, 'Adv'],
    ['uniform density', { type: 'density', essential, of: { f: 'poly', c: [0.2] }, on: [2, 7], xStep: 1, shade: [{ from: 4, hatch: true }] }, 'Adv'],
    ['median of a density', { type: 'density', essential, of: { f: 'poly', c: [0, 0, 3 / 8] }, on: [0, 2], marks: ['median'] }, 'Adv'],
    ['cumulative distribution function', { type: 'density', essential, cumulative: true, of: SKEW, on: [0, 2], marks: ['median'] }, 'Adv'],
    ['discrete distribution', { type: 'prob-bars', essential, dist: { x: [0, 1, 2, 3, 4], p: [0.1, 0.25, 0.35, 0.2, 0.1] }, values: true }, 'Adv'],
    ['discrete distribution with a value to find', { type: 'prob-bars', essential, dist: { x: [1, 2, 3, 4], p: [0.4, 0.3, 0.2, 0.1] }, values: true, hide: [3] }, 'Adv'],
    ['binomial distribution', { type: 'prob-bars', essential, dist: { f: 'binomial', n: 12, p: 0.4 }, shade: { from: 7 }, mean: true }, 'Ext 1'],
    ['three-stage tree', { type: 'tree', essential, stages: coin(coin(coin())) }, 'Std 1, Std 2, Adv'],
    ['tree without replacement', { type: 'tree', essential, products: true, stages: [{ l: 'R', p: '5/8', next: [{ l: 'R', p: '4/7', next: [{ l: 'R', p: '3/6' }, { l: 'B', p: '3/6' }] }, { l: 'B', p: '3/7', next: [{ l: 'R', p: '4/6' }, { l: 'B', p: '2/6' }] }] }, { l: 'B', p: '3/8', next: [{ l: 'R', p: '5/7', next: [{ l: 'R', p: '4/6' }, { l: 'B', p: '2/6' }] }, { l: 'B', p: '2/7', next: [{ l: 'R', p: '5/6' }, { l: 'B', p: '1/6' }] }] }] }, 'Std 2, Adv'],
    ['Venn diagram, A or B but not both', { type: 'venn', essential, labels: ['A', 'B'], shade: ['a', 'b'] }, 'Adv'],
    ['Venn diagram, given B', { type: 'venn', essential, labels: ['Music', 'Sport'], regions: { a: 8, ab: 5, b: 12, out: 3 }, shade: ['ab', 'b'], total: 28 }, 'Std 2, Adv'],
    ['frequency polygon', { type: 'histogram', essential, polygon: true, bins: HEIGHTS.map((b, i) => ({ label: String(152.5 + 5 * i), freq: b.freq })), xTitle: 'Height (cm)', yTitle: 'Frequency' }, 'Std 11'],
    ['cumulative frequency polygon', { type: 'histogram', essential, polygon: true, cumulative: true, read: ['median'], bins: HEIGHTS, xTitle: 'Height (cm)', yTitle: 'Cumulative frequency' }, 'Std 11'],
    ['scatter plot with its least-squares line', { type: 'scatter', essential, fit: true, pts: [[150, 52], [156, 55], [161, 61], [165, 60], [170, 68], [174, 70], [181, 79]], xMin: 145, xMax: 185, yMin: 45, yMax: 85, xStep: 5, yStep: 10, xTitle: 'Height (cm)', yTitle: 'Mass (kg)' }, 'Std 1, Std 2'],
    ['network of towns', { type: 'weighted-network', essential, net: TOWNS }, 'Std 11'],
    ['shortest path', { type: 'weighted-network', essential, net: ROADS, path: ['A', 'G'] }, 'Std 11'],
    ['minimum spanning tree', { type: 'weighted-network', essential, net: ROADS, tree: true }, 'Std 11'],
    ['network with a weight to find', { type: 'weighted-network', essential, net: ROADS, hide: [6] }, 'Std 11'],
    ['flow network', { type: 'weighted-network', essential, net: PIPES }, 'Std 2'],
    ['flow network with a cut', { type: 'weighted-network', essential, net: PIPES, cut: ['S', 'A'] }, 'Std 2'],
    ['greatest flow and minimum cut', { type: 'weighted-network', essential, net: PIPES, flow: ['S', 'T'], cut: { min: ['S', 'T'] } }, 'Std 2'],
    ['directed network with one-way pairs', { type: 'weighted-network', essential, net: { directed: true, at: { P: [0, 1], Q: [2, 2], R: [2, 0], S: [4, 1] }, edges: [['P', 'Q', 4, { bend: 0.3 }], ['Q', 'P', 6, { bend: 0.3 }], ['P', 'R', 3], ['Q', 'R', 2], ['Q', 'S', 9], ['R', 'S', 5]] } }, 'Std 2'],
    ['activity network', { type: 'activity-network', essential, net: PROJECT }, 'Std 2'],
    ['activity network with boxes to fill in', { type: 'activity-network', essential, net: PROJECT, times: 'blank' }, 'Std 2'],
    ['critical path with EST and LST', { type: 'activity-network', essential, net: PROJECT, times: true, critical: true }, 'Std 2'],
    ['Gantt chart', { type: 'gantt', essential, net: PROJECT }, 'Std 2'],
    ['break-even graph', { type: 'curves', essential, x: [0, 100], y: [0, 1000], xStep: 20, yStep: 200, xTitle: 'Number sold', yTitle: 'Dollars ($)', curves: [{ f: 'poly', c: [300, 4], label: 'Cost' }, { f: 'poly', c: [0, 10], label: 'Income', color: 'm' }], points: [{ meet: [0, 1] }] }, 'Std 1, Std 2'],
    ['exponential growth in context', { type: 'curves', essential, x: [0, 8], y: [0, 1000], xStep: 1, yStep: 200, xTitle: 'Time (hours)', yTitle: 'Bacteria', curves: [{ f: 'exp', base: 2, a: 40, b: 0.5 }], points: [{ on: 0, x: 0 }, { on: 0, x: 6 }] }, 'Std 1, Std 2, Adv'],
    ['quadratic model', { type: 'curves', essential, x: [0, 20], y: [0, 120], xStep: 5, yStep: 20, xTitle: 'Width (m)', yTitle: 'Area (m²)', curves: [{ f: 'poly', c: [0, 20, -1], to: 20 }], points: [{ on: 0, find: 'stationary', label: 'coords' }] }, 'Std 2, Adv'],
    ['inverse variation', { type: 'curves', essential, x: [0, 12], y: [0, 60], xStep: 2, yStep: 10, xTitle: 'Workers', yTitle: 'Days', curves: [{ f: 'recip', a: 48, from: 0.8 }], points: [{ on: 0, x: 4 }] }, 'Std 2, Adv'],
    ['cubic with its features', { type: 'curves', essential, x: [-4, 3], y: [-6, 8], xStep: 1, yStep: 2, curves: [{ f: 'zeros', z: [[-2], [1, 2]], label: 'y = f(x)' }], points: [{ on: 0, find: 'zeroes', label: 'x' }, { on: 0, find: 'stationary', labels: ['A', null] }, { on: 0, find: 'inflections', label: 'P' }] }, 'Adv, Ext 1'],
    ['sketch without a scale', { type: 'curves', essential, x: [-3.4, 4.4], y: [-9, 9], numbers: false, grid: false, curves: [{ f: 'zeros', a: 0.5, z: [[-2], [1], [3]] }], points: [{ on: 0, find: 'zeroes', label: 'x' }, { on: 0, find: 'y-intercept', label: 'y' }] }, 'Adv, Ext 1'],
    ['hyperbola and asymptotes', { type: 'curves', essential, x: [-4, 8], y: [-6, 6], xStep: 2, yStep: 2, curves: [{ f: 'recip', a: 3, h: 2, k: 1 }], asymptotes: true, points: [{ on: 0, find: 'zeroes', label: 'x' }] }, 'Adv'],
    ['piecewise function', { type: 'curves', essential, x: [-4, 5], y: [-2, 6], xStep: 1, yStep: 1, curves: [{ f: 'poly', c: [3, 1], from: -4, to: 0, ends: [null, 'open'] }, { f: 'poly', c: [1, 0, 0.25], from: 0, to: 4, ends: ['closed', 'closed'] }] }, 'Adv'],
    ['absolute value and a line', { type: 'curves', essential, x: [-4, 6], y: [-2, 7], xStep: 1, yStep: 1, curves: [{ f: 'abs', b: 2, h: 1, label: 'y = |2x - 2|' }, { f: 'poly', c: [4], color: 'm', label: 'y = 4' }], points: [{ meet: [0, 1], label: 'coords' }] }, 'Adv, Ext 1'],
    ['circle and semicircle', { type: 'curves', essential, square: true, x: [-6, 6], y: [-6, 6], xStep: 2, yStep: 2, circles: [{ h: 0, k: 0, r: 5 }], points: [{ x: 3, y: 4, label: 'coords' }] }, 'Adv'],
    ['sine and cosine in radians', { type: 'curves', essential, x: [0, 2 * PI], y: [-1.5, 1.5], xPi: 2, yStep: 1, W: 260, H: 120, curves: [{ f: 'sin', label: 'y = sin x' }, { f: 'cos', color: 'm', dash: true, label: 'y = cos x' }] }, 'Adv'],
    ['transformed cosine', { type: 'curves', essential, x: [0, 2 * PI], y: [-3, 5], xPi: 3, yStep: 1, W: 260, curves: [{ f: 'cos', a: 3, b: 2, h: PI / 6, k: 1 }], lines: [{ y: 1 }], points: [{ on: 0, find: 'stationary' }] }, 'Adv'],
    ['tangent graph in degrees', { type: 'curves', essential, x: [-180, 180], y: [-4, 4], xStep: 90, yStep: 2, xDeg: true, W: 260, H: 130, curves: [{ f: 'tan', b: PI / 180 }], asymptotes: true }, 'Adv'],
    ['tide model', { type: 'curves', essential, x: [0, 24], y: [0, 3], xStep: 4, yStep: 0.5, W: 270, H: 120, xTitle: 'Hours after midnight', yTitle: 'Depth (m)', curves: [{ f: 'cos', a: 0.9, b: PI / 6, h: 3, k: 1.5 }], lines: [{ y: 2 }], points: [{ on: 0, x: 3 }] }, 'Adv'],
    ['exponential, logarithm and y = x', { type: 'curves', essential, square: true, x: [-4, 6], y: [-4, 6], xStep: 2, yStep: 2, curves: [{ f: 'exp', label: 'y = eˣ' }, { f: 'ln', color: 'm', label: 'y = ln x' }, { f: 'poly', c: [0, 1], dash: true }] }, 'Adv, Ext 1'],
    ['tangent and normal', { type: 'curves', essential, square: true, x: [-2, 6], y: [-1, 5], xStep: 1, yStep: 1, curves: [{ f: 'poly', c: [0, 2, -0.5] }], tangents: [{ on: 0, x: 1, label: 'tangent' }, { on: 0, x: 1, normal: true, dash: true, label: 'normal', end: 0 }], points: [{ on: 0, x: 1, label: 'P' }] }, 'Adv'],
    ['secant for first principles', { type: 'curves', essential, x: [-0.5, 4.5], y: [-1, 10], numbers: false, grid: false, xTicks: [{ at: 1, s: 'x' }, { at: 3, s: 'x + h' }], curves: [{ f: 'poly', c: [1, 0, 0.8], label: 'y = f(x)' }], chords: [{ on: 0, x: [1, 3] }], points: [{ on: 0, x: 1, label: 'P' }, { on: 0, x: 3, label: 'Q' }], lines: [{ from: [1, 0], to: [1, 1.8] }, { from: [3, 0], to: [3, 8.2] }] }, 'Adv'],
    ['function and its derivative', { type: 'curves', essential, x: [-3, 3], y: [-6, 6], xStep: 1, yStep: 2, curves: [{ f: 'poly', c: [0, -3, 0, 1], label: 'y = f(x)' }, { f: 'slope-of', p: { f: 'poly', c: [0, -3, 0, 1] }, color: 'm', dash: true, label: "y = f '(x)" }] }, 'Adv'],
    ['area under a curve', { type: 'curves', essential, x: [-1, 5], y: [-1, 7], xStep: 1, yStep: 1, curves: [{ f: 'poly', c: [1, 0, 0.25], label: 'y = f(x)' }], shade: [{ on: 0, x: [1, 4] }] }, 'Adv'],
    ['area between two curves', { type: 'curves', essential, x: [-3, 4], y: [-2, 7], xStep: 1, yStep: 1, curves: [{ f: 'square' }, { f: 'poly', c: [2, 1], color: 'm' }], shade: [{ on: 1, and: 0, x: [-1, 2] }], points: [{ meet: [0, 1], label: 'coords' }] }, 'Adv, Ext 1'],
    ['area above and below the axis', { type: 'curves', essential, x: [0, 2 * PI], y: [-1.5, 1.5], xPi: 2, yStep: 1, W: 260, H: 120, curves: [{ f: 'sin' }], shade: [{ on: 0, x: [0, PI] }, { on: 0, x: [PI, 2 * PI], hatch: true }] }, 'Adv'],
    ['area beside the y-axis', { type: 'curves', essential, x: [-1, 4], y: [-1, 5], xStep: 1, yStep: 1, curves: [{ f: 'poly', c: [0, 0, 1], from: 0 }], shade: [{ on: 0, x: [1, 2], beside: true }] }, 'Adv, Ext 1'],
    ['trapezoidal strips', { type: 'curves', essential, x: [0, 5], y: [0, 7], xStep: 1, yStep: 1, curves: [{ f: 'poly', c: [2, 3, -0.6] }], strips: [{ on: 0, from: 1, to: 4, n: 3, kind: 'trapezium' }] }, 'Std 11, Adv'],
    ['reciprocal of a function', { type: 'curves', essential, x: [-4, 4], y: [-5, 5], xStep: 1, yStep: 1, curves: [{ f: 'poly', c: [-4, 0, 1], dash: true, label: 'y = f(x)' }, { f: 'recip-of', p: { f: 'poly', c: [-4, 0, 1] }, color: 'm' }], asymptotes: [1] }, 'Ext 1'],
    ['inverse sine', { type: 'curves', essential, x: [-2, 2], y: [-2, 2], xStep: 1, yTicks: [{ at: -PI / 2, s: '-π/2' }, { at: PI / 2, s: 'π/2' }], square: true, H: 150, curves: [{ f: 'asin', ends: ['closed', 'closed'], from: -1, to: 1 }] }, 'Ext 1'],
    ['parametric parabola', { type: 'curves', essential, x: [-6, 6], y: [-1, 6], xStep: 2, yStep: 1, paths: [{ x: { f: 'poly', c: [0, 2] }, y: { f: 'square' }, t: [-3, 3] }], points: [{ x: 4, y: 4, label: 'P(2t, t²)' }] }, 'Ext 1'],
    ['projectile path', { type: 'curves', essential, x: [0, 60], y: [0, 24], xStep: 10, yStep: 5, W: 280, H: 120, xTitle: 'Distance (m)', yTitle: 'Height (m)', paths: [{ x: { f: 'poly', c: [0, 15] }, y: { f: 'poly', c: [2, 18, -5] }, t: [0, 3.8], arrow: 0.5 }], points: [{ x: 0, y: 2 }] }, 'Ext 1, Ext 2'],
    ['simple harmonic motion', { type: 'curves', essential, x: [0, 4], y: [-4, 4], xStep: 1, yStep: 2, xTitle: 't', yTitle: 'x', H: 130, curves: [{ f: 'cos', a: 3, b: PI }], lines: [{ y: 3 }, { y: -3 }] }, 'Ext 2'],
    ['slope field', { type: 'slope-field', essential, x: [-4, 4], y: [-3, 3], dx: { f: 'poly', c: [0, 1] }, dy: { f: 'poly', c: [0, -0.5] } }, 'Ext 1'],
    ['slope field with a solution', { type: 'slope-field', essential, x: [0, 8], y: [0, 6], dy: { f: 'poly', c: [0, 0.8, -0.2] }, solutions: [[0, 0.5]] }, 'Ext 1'],
];
