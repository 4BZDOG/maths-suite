// =============================================================
// test/topics/exam-displays.test.mjs — sector graphs, divided bars, column graphs and line graphs.
//
// Every answer is worked out again from the data in the diagram and the numbers in the clue, and
// every label on a graph has to agree with the size of the part it labels.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { labelHalf } from '../../renderers/diagramKit.js';

const TOPIC = 'Data Classification and Visualisation';
const LEVELS = ['Easy', 'Medium', 'Hard'];
const sample = (op, seeds = 40) => Object.fromEntries(LEVELS.map(difficulty => [difficulty, Array.from({ length: seeds }, (_, s) =>
    generateMathsQuestions({ subTopic: TOPIC, subOpsFilter: { [TOPIC]: [op] }, difficulty, count: 12, seed: (s + 1) * 149, stage: 'Stage 4' })).flat()]));
const PARTS = sample('sector-divided'), GRAPHS = sample('column-line');
const all = (qs) => Object.values(qs).flat();

const near = (a, b) => Math.abs(a - b) < 1e-9;
const sum = (list) => list.reduce((t, v) => t + v, 0);
const numbers = (clue) => [...clue.matchAll(/\$([\d.{},]+)\$/g)].map(m => Number(m[1].replace(/[^\d.]/g, '')));
const value = (answer) => { const [a, b = 1] = answer.split('/').map(Number); return a / b; };
/** The first rule whose pattern fits the clue gives the answer; a clue no rule fits is an error. */
function check(rules, q, data) {
    const rule = rules.find(([re]) => re.test(q.clue));
    assert.ok(rule, `no rule for: ${q.clue}`);
    const want = rule[1](data, q.clue), where = `${q.clue}\n${JSON.stringify(q.diagram)}`;
    if (typeof want === 'string') assert.equal(q.answer, want, where);
    else assert.ok(near(value(q.answer), want), `${where}\nexpected ${want}, got ${q.answer}`);
    return rule;
}

// ── Sector graphs and divided bars ───────────────────────────────────────────
// `at` lists the parts the clue names, in order, or the part marked '?' when it names none.
function surveyOf(q) {
    const { parts, total } = q.diagram, whole = sum(parts.map(p => p.share));
    const pc = parts.map(p => p.share / whole * 100);
    const named = parts.map((p, i) => ({ i, pos: q.clue.search(new RegExp(`\\b${p.name}\\b`)) })).filter(p => p.pos >= 0).sort((a, b) => a.pos - b.pos).map(p => p.i);
    return { parts, pc, at: named.length ? named : [parts.findIndex(p => p.s === '?')], n: numbers(q.clue), bar: total ? parseFloat(total) : null };
}
const extreme = (pick) => ({ parts, pc }) => parts[pc.indexOf(pick(...pc))].name;
const PART_RULES = [
    [/least popular/, extreme(Math.min)],
    [/most popular|the mode/, extreme(Math.max)],
    [/What fraction|as a fraction|as a fraction\}\}/, ({ pc, at }) => pc[at[0]] / 100],
    [/value of \$x\$|solve it to find \$x\$/, ({ parts, pc }) => pc[parts.findIndex(p => p.s === 'x°')] * 3.6],
    [/How long is|Find the length/, ({ pc, at, bar }, clue) => pc[at[0]] / 100 * (bar || Number(clue.match(/\$(\d+)\$ cm long/)[1]))],
    [/ngle (marked|should|will|Kim needs)|Find the angle/, ({ pc, at }) => pc[at[0]] * 3.6],
    [/percentage/, ({ pc, at }) => pc[at[0]]],
    [/surveyed altogether|in the survey/, ({ pc, at, n }) => n[0] / pc[at[0]] * 100],
    [/How many more|Find the difference/, ({ pc, at, n }) => (pc[at[0]] - pc[at[1]]) * n[0] / 100],
    [/(How many|number who) chose \w+ or \w+/, ({ pc, at, n }) => (pc[at[0]] + pc[at[1]]) * n[0] / 100],
    [/^\$\d+\$ of the|stands for/, ({ pc, at, n }) => n[0] / pc[at[0]] * pc[at[1]]],
    [/how many|How many/, ({ pc, at, n }) => pc[at[0]] * n[0] / 100],
];

test('sector graphs and divided bars: every answer follows from the drawing', () => {
    const used = new Set();
    for (const q of all(PARTS)) {
        assert.match(q.diagram.type, /^(sector-graph|divided-bar)$/);
        assert.ok(q.diagram.essential, 'the question needs its graph');
        used.add(check(PART_RULES, q, surveyOf(q)));
    }
    assert.equal(used.size, PART_RULES.length, 'every kind of question came up');
});

test('every label on a sector graph or divided bar agrees with the part it labels', () => {
    for (const q of all(PARTS)) {
        const { parts, pc, bar, n } = surveyOf(q);
        assert.ok(near(sum(pc), 100) && new Set(pc).size === pc.length, 'the parts make a whole and all differ');
        const x = parts.findIndex(p => p.s === 'x°');
        parts.forEach((p, i) => {
            const v = parseFloat(p.s);
            if (p.square) assert.ok(near(pc[i], 25), `a right angle on ${pc[i]}%`);
            if (!p.s || p.s === '?' || p.s === 'x°') return;
            if (/x°$/.test(p.s)) assert.ok(near(pc[i], v * pc[x]), `${p.s} beside x`);
            else if (/°$/.test(p.s)) assert.ok(near(v, pc[i] * 3.6), `${p.s} on ${pc[i]}%`);
            else if (/%$/.test(p.s)) assert.ok(near(v, pc[i]), `${p.s} on ${pc[i]}%`);
            else assert.ok(/ cm$/.test(p.s) && near(v, pc[i] / 100 * bar), `${p.s} on ${pc[i]}% of ${bar} cm`);
        });
        // "54 of the 180 campers chose Cat": the two counts give the share that is drawn
        const given = q.clue.match(/\$(\d+)\$ (?:of them|who) chose (\w+)|\$(\d+)\$ out of \$\d+\$ [\w ]+ chose (\w+)/) || q.clue.match(/the \$(\d+)\$ who chose (\w+)/);
        if (given) {
            const f = Number(given[1] || given[3]), name = given[2] || given[4], N = Math.max(...n);
            assert.ok(near(f / N * 100, pc[parts.findIndex(p => p.name === name)]), q.clue);
        }
    }
});

// ── Column graphs and line graphs ────────────────────────────────────────────
const FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
function graphOf(q) {
    const { points, from = 0 } = q.diagram, names = points.map(p => FULL[p.x] || p.x), v = points.map(p => p.v);
    const at = names.map((name, i) => ({ i, pos: q.clue.search(new RegExp(`(^|[^\\d])${name}\\b`)) })).filter(p => p.pos >= 0).sort((a, b) => a.pos - b.pos).map(p => p.i);
    return { names, v, at, n: numbers(q.clue), from };
}
const hours = (name) => { const [h, half] = name.split(' '); return Number(h) % 12 + (half === 'pm' ? 12 : 0); };
const change = ({ v, at: [i, j] }) => Math.abs(v[j] - v[i]);
const GRAPH_RULES = [
    [/greatest\?|the most \w+\?/, ({ names, v }) => names[v.indexOf(Math.max(...v))]],
    [/smallest\?|least\?|the fewest/, ({ names, v }) => names[v.indexOf(Math.min(...v))]],
    [/more than \$/, ({ v, n }) => v.filter(x => x > n[0]).length],
    [/(rise|fall) the most/, ({ names, v }, clue) => {
        const steps = v.slice(1).map((x, i) => (/rise/.test(clue) ? x - v[i] : v[i] - x)), i = steps.indexOf(Math.max(...steps));
        return `${names[i]} to ${names[i + 1]}`;
    }],
    [/\{\{concept:range\}\}|the range|highest and lowest/, ({ v }) => Math.max(...v) - Math.min(...v)],
    [/missing/, ({ v, n }, clue) => (/mean/.test(clue) ? n[0] * n[1] : n[0]) - sum(v)],
    [/What fraction/, ({ v, at }) => v[at[0]] / sum(v)],
    [/(real|actual) percentage increase|really increase/, ({ v }) => 100 * (v[1] - v[0]) / v[0]],
    [/percentage (increase|decrease)/, (g) => 100 * change(g) / g.v[g.at[0]]],
    [/percentage/, ({ v, at }) => 100 * v[at[0]] / sum(v)],
    [/per hour|each hour/, (g) => change(g) / (hours(g.names[g.at[1]]) - hours(g.names[g.at[0]]))],
    [/How many more|difference between|By how much|Find the (increase|decrease)/, change],
    [/altogether/, ({ v }) => sum(v)],
    [/How many|how many|What was|find the/, ({ v, at }) => v[at[0]]],
];

test('column graphs and line graphs: every answer follows from the drawing', () => {
    const used = new Set();
    for (const q of all(GRAPHS)) {
        assert.equal(q.diagram.type, 'data-graph');
        assert.ok(q.diagram.essential, 'the question needs its graph');
        const g = graphOf(q);
        used.add(check(GRAPH_RULES, q, g));
        if (q.diagram.from) continue;
        // a rise is a rise, and a fall is a fall
        if (/\b(rise|increase)\b/.test(q.clue) && g.at.length === 2) assert.ok(g.v[g.at[1]] > g.v[g.at[0]], q.clue);
        if (/\b(fall|decrease)\b/.test(q.clue) && g.at.length === 2) assert.ok(g.v[g.at[1]] < g.v[g.at[0]], q.clue);
    }
    assert.equal(used.size, GRAPH_RULES.length, 'every kind of question came up');
});

test('every graph is a size that fits its place on the page', () => {
    for (const q of [...all(PARTS), ...all(GRAPHS)]) {
        const { w, h } = buildPrims(q.diagram);
        assert.ok(w >= 60 && w <= 340 && h >= 40 && h <= 200, `drawing ${w} by ${h}: ${JSON.stringify(q.diagram)}`);
    }
});

test('every value can be read exactly off a gridline', () => {
    for (const q of all(GRAPHS)) {
        const { points, step, top, from = 0, minor } = q.diagram, unit = minor ? step / 2 : step;
        for (const { v } of points.filter(p => p.v !== null)) {
            assert.ok(v > from && v <= top && near((v - from) / unit % 1, 0), `${v} on an axis from ${from} to ${top} in ${unit}s`);
        }
        const hidden = points.filter(p => p.v === null).length;
        assert.equal(hidden, /missing/.test(q.clue) ? 1 : 0, q.clue);
    }
});

test('a graph with a cut axis is only used in the question about it', () => {
    for (const q of all(GRAPHS)) {
        if (!q.diagram.from) { assert.doesNotMatch(q.clue, /start at zero|misleading|actual/); continue; }
        const [a, b] = q.diagram.points.map(p => p.v - q.diagram.from), looks = near(b / a, 2) ? /twice/.test(q.clue) : numbers(q.clue).some(n => near(n, b / a));
        assert.ok(looks || /scale starts at/.test(q.clue), `${q.clue} ${b / a}`);
    }
});

// ── The drawings ─────────────────────────────────────────────────────────────
const area = (pts) => Math.abs(pts.reduce((t, [x, y], i) => { const [u, w] = pts[(i + 1) % pts.length]; return t + x * w - u * y; }, 0)) / 2;
const filled = (d) => buildPrims(d).items.filter(p => p.pts && p.close !== false && p.fill !== undefined).map(p => p.pts);

test('a label stays inside the narrowest sector, whichever way it points', () => {
    const inside = ([x, y], pts) => pts.reduce((c, [a, b], i) => { const [u, w] = pts[(i + 1) % pts.length]; return (b > y) !== (w > y) && x < (u - a) * (y - b) / (w - b) + a ? !c : c; }, false);
    for (const s of ['10%', '36°', '?']) for (let before = 5; before <= 85; before += 5) {
        const d = { type: 'sector-graph', parts: [{ name: 'Cat', share: before }, { name: 'Dog', share: 10, s }, { name: 'Fish', share: 90 - before }] };
        const at = buildPrims(d).items.find(p => p.s === s), hw = labelHalf(s, 10.5).hw + 2.5, pts = filled(d)[1];
        for (const x of [-hw, hw]) for (const y of [0, -7.5]) assert.ok(inside([at.x + x, at.y + y], pts), `"${s}" after ${before}%`);
    }
});

test('sectors, pieces and columns are drawn to size', () => {
    const parts = [['Red', 45], ['Blue', 30], ['Green', 15], ['Pink', 10]].map(([name, share]) => ({ name, share }));
    for (const type of ['sector-graph', 'divided-bar']) {
        const shapes = filled({ type, parts }).slice(0, 4).map(area), whole = sum(shapes);
        shapes.forEach((a, i) => assert.ok(Math.abs(a / whole * 100 - parts[i].share) < 0.6, `${type} ${parts[i].name}: ${a / whole * 100}%`));
    }
    const columns = (from) => filled({ type: 'data-graph', kind: 'column', step: 10, top: 60, from, points: [{ x: 'May', v: 50 }, { x: 'June', v: 60 }] }).slice(0, 2).map(area);
    const [a, b] = columns(0), [c, d] = columns(40);
    assert.ok(Math.abs(b / a - 1.2) < 0.01, 'a graph from zero shows the real ratio');
    assert.ok(Math.abs(d / c - 2) < 0.01, 'an axis from 40 makes 60 look twice 50');
});
