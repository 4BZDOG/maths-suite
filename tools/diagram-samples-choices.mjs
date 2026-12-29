// Questions whose four answers are drawings, with our own numbers: [what it asks, diagram, courses].
// A question generator makes these with fourChoices() (core/choices.js), which shuffles them.
const essential = true, PI = Math.PI;
const choices = (...options) => ({ type: 'choices', essential, options });
const graph = (o) => ({ type: 'curves', numbers: false, grid: false, ...o });
const sketch = (f, o) => graph({ x: [-4, 4], y: [-4, 4], curves: [f], ...o });
const scores = (...f) => ({ type: 'histogram', gapped: true, bins: f.map((freq, i) => ({ label: String(i), freq })), xTitle: 'Score' });
const cloud = (...pts) => ({ type: 'scatter', xMax: 10, yMax: 10, xStep: 5, yStep: 5, pts });
const box = (min, q1, med, q3, max) => ({ type: 'box-plot', min, q1, med, q3, max });
const net = (...edges) => ({ type: 'weighted-network', net: { at: { A: [0, 1], B: [1, 2], C: [1, 0], D: [2, 1] }, edges: edges.map(([a, b]) => [a, b]) } });
const line = (from, to, open) => ({ type: 'number-line', from: -5, to: 5, ranges: [{ from, to, open }] });

export const CHOICE_SAMPLES = [
    ['four parabolas', choices(sketch({ f: 'poly', c: [2, 0, -1] }), sketch({ f: 'poly', c: [-2, 0, 1] }), sketch({ f: 'poly', c: [2, 0, 1] }), sketch({ f: 'poly', c: [-2, 0, -1] })), 'Std 2, Adv'],
    ['four histograms', choices(scores(2, 4, 6, 4, 2), scores(6, 5, 3, 2, 1), scores(1, 2, 3, 5, 6), scores(5, 3, 1, 3, 5)), 'Std 1, Std 2, Adv'],
    ['four box plots', choices(box(4, 12, 20, 26, 38), box(4, 18, 22, 30, 38), box(8, 12, 16, 26, 34), box(4, 10, 14, 20, 38)), 'Std 2, Adv'],
    ['four scatter plots', choices(cloud([1, 2], [2, 2], [3, 4], [5, 5], [7, 6], [8, 9]), cloud([1, 9], [2, 7], [4, 7], [5, 4], [7, 3], [9, 1]), cloud([1, 5], [2, 9], [4, 2], [5, 7], [7, 1], [9, 6]), cloud([1, 1], [2, 5], [4, 8], [5, 8], [7, 6], [9, 1])), 'Std 1, Std 2'],
    ['four networks', choices(net('AB', 'BD', 'AC', 'CD'), net('AB', 'BD', 'BC', 'CD', 'AC'), net('AB', 'BC', 'CD'), net('AB', 'AC', 'AD', 'BD', 'CD')), 'Std 1, Std 2'],
    ['four solution sets', choices(line(-2, 3, [true, false]), line(-2, 3, [false, true]), line(3, null, [true]), line(null, -2, [null, false])), 'Ext 1'],
    ['four slope fields', choices(...[{ f: 'poly', c: [0, 1] }, { f: 'poly', c: [0, -1] }].flatMap(f => [{ type: 'slope-field', x: [-2, 2], y: [-2, 2], dx: f }, { type: 'slope-field', x: [-2, 2], y: [-2, 2], dy: f }])), 'Ext 1'],
    ['four normal curves', choices(...[{ from: -1, to: 1 }, { to: -1 }, { from: 1 }, { from: 0, to: 2 }].map(part => ({ type: 'normal-curve', shade: [part] }))), 'Std 2, Adv'],
    ['four waves', choices(...[['sin', 2, 1], ['cos', 2, 1], ['sin', 1, 2], ['cos', -2, 1]].map(([f, a, b]) => graph({ x: [0, 2 * PI], y: [-2.5, 2.5], curves: [{ f, a, b }] }))), 'Adv, Ext 1'],
];

// Questions a student answers by drawing: [what it asks, the drawing on the sheet, the finished drawing, courses].
// The finished one is the question's `answerDiagram`. Both come from the same data, so they lie over each other.
const AGES = { type: 'scatter', essential, xMax: 10, yMax: 50, yStep: 10, xTitle: 'Age (years)', yTitle: 'Value ($1000)' };
const PARABOLA = { type: 'curves', essential, x: [-3, 5], y: [-6, 6], xStep: 1, yStep: 2 };
const ROADS = { type: 'weighted-network', essential, net: { at: { P: [0, 1], Q: [1, 2], R: [1, 0], S: [2.4, 1] }, edges: [['P', 'Q', 12], ['P', 'R', 9], ['Q', 'R', 7], ['Q', 'S', 14], ['R', 'S', 11]] } };
const LATE = { type: 'pareto', essential, step: 10, bars: [{ x: 'Bus late', freq: 21 }, { x: 'Slept in', freq: 9 }, { x: 'Traffic', freq: 14 }, { x: 'Illness', freq: 6 }] };
const HEIGHTS = { type: 'box-plot', essential, min: 148, q1: 156, med: 161, q3: 170, max: 182, lo: 145, hi: 185, title: 'Height (cm)' };
const MARKS = { type: 'histogram', essential, bins: [['40–49', 3], ['50–59', 6], ['60–69', 9], ['70–79', 5], ['80–89', 2]].map(([label, freq]) => ({ label, freq })), xTitle: 'Mark', yTitle: 'Frequency' };
const BUDGET = (gym, total) => ({ type: 'table', essential, sheet: true, head: ['Item', 'Weekly ($)', 'Yearly ($)'], rows: [['Rent', 410, 21320], ['Gym', 15, gym], ['Total', 425, total]] });

export const DRAWING_SAMPLES = [
    ['plot the points and the line of best fit', { ...AGES, pts: [] }, { ...AGES, pts: [[1, 42], [2, 38], [4, 30], [6, 21], [8, 14], [9, 9]], fit: true }, 'Std 1, Std 2'],
    ['sketch the parabola', { ...PARABOLA, curves: [] }, { ...PARABOLA, curves: [{ f: 'poly', c: [-3, -2, 1] }], points: [{ on: 0, find: 'zeroes', label: 'x' }, { on: 0, find: 'stationary', label: 'coords' }] }, 'Adv'],
    ['draw the network from its table', { ...ROADS, omit: true }, ROADS, 'Std 2'],
    ['finish the Pareto chart', { ...LATE, line: false, hide: ['Traffic'] }, LATE, 'Std 2, Adv'],
    ['draw the box plot', { ...HEIGHTS, blank: true }, HEIGHTS, 'Std 2, Adv'],
    ['draw the histogram', { ...MARKS, blank: true }, MARKS, 'Std 1, Std 2'],
    ['finish the spreadsheet', BUDGET('', ''), BUDGET({ b: true, s: 780 }, { b: true, s: 22100 }), 'Std 1, Std 2'],
    ['mark the fifth roots', { type: 'complex-plane', essential, x: [-1.6, 1.6], y: [-1.4, 1.4], xStep: 1, yStep: 1, loci: [{ mod: [0, 0], op: '=', r: 1 }] }, { type: 'complex-plane', essential, x: [-1.6, 1.6], y: [-1.4, 1.4], xStep: 1, yStep: 1, loci: [{ mod: [0, 0], op: '=', r: 1 }], roots: { of: [1, 0], n: 5 } }, 'Ext 2'],
    ['draw a solution curve', { type: 'slope-field', essential, x: [-3, 3], y: [-2, 4], dx: { f: 'poly', c: [0, 1] }, solutions: [] }, { type: 'slope-field', essential, x: [-3, 3], y: [-2, 4], dx: { f: 'poly', c: [0, 1] }, solutions: [[0, -1]] }, 'Ext 1'],
];
