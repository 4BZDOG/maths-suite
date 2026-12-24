// =============================================================
// test/topics/exam-compound.test.mjs — compound shapes (generators/exam/compound.js: Length
// 'composite-perimeter', Area 'composite-area') and their 'compound' diagram. Every answer is
// measured again from the diagram's own corners, arcs and holes.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMathsQuestions } from '../../generators/mathsQuestionGen.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { compoundOutline } from '../../renderers/diagramCompound.js';

const num = (s) => Number(String(s).replace(/\\,/g, '').replace(/[^\d.]/g, ''));
const pages = (topic, op, difficulty, stage = 'Stage 4', seeds = 40) => Array.from({ length: seeds }, (_, i) =>
    generateMathsQuestions({ subTopic: topic, subOpsFilter: { [topic]: [op] }, difficulty, count: 12, seed: 11 + i * 53, stage })).flat();
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const shoelace = (P) => Math.abs(P.reduce((t, [x, y], i) => { const [p, q] = P[(i + 1) % P.length]; return t + x * q - p * y; }, 0)) / 2;

// The shape's measurements from first principles: [exact straight part, coefficient of pi].
function measure({ pts, arcs = [], holes = [] }) {
    const per = [0, 0], area = [shoelace(pts), 0];
    pts.forEach((P, i) => {
        const c = gap(P, pts[(i + 1) % pts.length]), arc = arcs.find(a => a.i === i);
        if (!arc) { per[0] += c; return; }
        const r = arc.turn === 180 ? c / 2 : c / Math.SQRT2, way = arc.in ? -1 : 1;
        per[1] += r * arc.turn / 180;
        area[1] += way * r * r * arc.turn / 360;
        if (arc.turn === 90) area[0] -= way * r * r / 2;   // the triangle under a quarter circle's chord
    });
    for (const h of holes) { if (h.r) area[1] -= h.r ** 2; else area[0] -= shoelace(h.pts); }
    return { per, area, side: (i) => gap(pts[i], pts[(i + 1) % pts.length]) };
}
const value = ([n, pi]) => n + pi * Math.PI;

function check(q, what) {
    const d = q.diagram, m = measure(d), total = value(m[what]), clue = q.clue, shown = q.answerDisplay;
    const x = (d.sides || []).find(s => s.s === 'x');
    if (x) {
        assert.ok(Math.abs(num(/\$([\d\\,]+)\$ (?:cm²|m)/.exec(clue)[1]) - total) < 1e-9, `${clue}: the given total is not ${total}`);
        assert.equal(shown, `$x = ${m.side(x.i)}$ ${what === 'area' ? 'cm' : 'm'}`, clue);
        return;
    }
    const rate = /\$\\\$(\d+)\$ per (square )?metre/.exec(clue), laps = /\$(\d+)\$ laps/.exec(clue);
    if (rate) { assert.equal(num(shown.replace('\\$', '')), Math.round(total * rate[1] * 1e6) / 1e6, `${clue} → ${shown}`); return; }
    if (/exact/.test(clue)) { assert.equal(shown, `$${Math.round(m.per[0])} + ${m.per[1]}\\pi$ cm`, clue); return; }
    const want = total * (laps ? laps[1] : 1), decimal = /decimal place/.test(clue), n = num(shown.replace(/ (c?m)²?$/, ''));
    assert.ok(Math.abs(n - want) <= (decimal ? 0.0500001 : 1e-6), `${clue} → ${shown}, measured ${want}`);
    assert.equal(decimal, m[what][1] !== 0, `${clue}: rounds only when the answer has pi in it`);
    assert.match(shown, what === 'area' ? /(c?m)²$/ : /\$ c?m$/, clue);
}

for (const [topic, op, what, stage] of [
    ['Length', 'composite-perimeter', 'per', 'Stage 4'], ['Area', 'composite-area', 'area', 'Stage 4'], ['Area', 'composite-area', 'area', 'Stage 5'],
]) for (const difficulty of ['Easy', 'Medium', 'Hard']) {
    test(`${stage} ${op}, ${difficulty}: the answer is what the drawing measures`, () => {
        const qs = pages(topic, op, difficulty, stage, stage === 'Stage 4' ? 40 : 10);
        assert.ok(qs.length > 100);
        for (const q of qs) {
            const d = q.diagram;
            assert.equal(d.type, 'compound');
            assert.equal(d.essential, true, 'the measurements are only on the diagram');
            check(q, what);
            // every labelled length is the length it is drawn along
            const near = (s, v) => assert.ok(Math.abs(num(s) - v) < 0.006, `${q.clue}: "${s}" is drawn ${v} long`);
            for (const { i, s } of d.sides || []) if (/^\d/.test(s)) near(s, measure(d).side(i));
            for (const { a, b, s } of [...(d.dims || []), ...(d.lines || [])]) if (/^\d/.test(s)) near(s, gap(a, b));
            assert.ok(q.worked, q.clue);
        }
    });
}

test('Easy perimeters label every side; Medium ones leave something to work out', () => {
    for (const q of pages('Length', 'composite-perimeter', 'Easy')) {
        assert.deepEqual(q.diagram.sides.map(s => s.i).sort((a, b) => a - b), q.diagram.pts.map((_, i) => i), q.clue);
    }
    for (const q of pages('Length', 'composite-perimeter', 'Medium')) assert.ok(q.diagram.sides.length < q.diagram.pts.length, q.clue);
});

test('a round end with no split line marks both ends of the straight side', () => {
    // otherwise "14 cm" under the shape could be read as its whole width
    const round = ['Length', 'Area'].flatMap(t => ['Medium', 'Hard'].flatMap(d => pages(t, t === 'Length' ? 'composite-perimeter' : 'composite-area', d)))
        .filter(({ diagram: d }) => d.pts.length === 4 && !(d.splits || []).length && (d.arcs || []).some(a => a.turn === 180 && !a.in));
    assert.ok(round.length > 10);
    for (const { clue, diagram: d } of round) {
        const mark = d.dims.find(v => v.off && gap(v.a, v.b) === gap(d.pts[0], d.pts[1]));
        assert.ok(mark, clue);
        // and its label sits outside the shape, beyond the line, whichever way the shape is turned
        const { items } = buildPrims(d), label = items.find(p => p.s === mark.s), low = Math.max(...items.filter(p => p.fill === 'gtint').flatMap(p => p.pts).map(p => p[1]));
        assert.ok(label.y > low, `${clue}: ${mark.s} at ${label.y}, shape down to ${low}`);
    }
});

// A shape with a missing side can still be solved: every direction has either the full length or all of its parts.
test('the unlabelled sides of a right-angled shape follow from the labelled ones', () => {
    for (const [t, op] of [['Length', 'composite-perimeter'], ['Area', 'composite-area']]) for (const q of pages(t, op, 'Medium')) {
        const { pts, sides, arcs } = q.diagram;
        if (arcs || pts.length < 6) continue;
        const N = pts.length, known = new Set(sides.map(s => s.i));
        for (const axis of [0, 1]) {
            // unknown sides along one axis, solved from "steps one way = steps back" and equal levels
            const cols = [...new Set(pts.map(p => p[axis]))].sort((a, b) => a - b), at = new Map([[cols[0], 0]]);
            for (let pass = 0; pass < N; pass++) pts.forEach((P, i) => {
                const Q = pts[(i + 1) % N];
                if (!known.has(i) || P[axis] === Q[axis]) return;
                if (at.has(P[axis])) at.set(Q[axis], 1); else if (at.has(Q[axis])) at.set(P[axis], 1);
            });
            const loose = cols.length - at.size;
            // a T or a U may leave the two outer pieces open: only their sum matters
            assert.ok(loose === 0 || (N === 8 && loose <= 2), `${q.clue}: ${JSON.stringify(sides)}`);
        }
    }
});

test('the outline is drawn to scale, arcs included', () => {
    for (const q of [...pages('Area', 'composite-area', 'Hard', 'Stage 4', 15), ...pages('Length', 'composite-perimeter', 'Hard', 'Stage 4', 15)]) {
        const d = q.diagram, m = measure({ ...d, holes: [] }), outline = compoundOutline(d);
        assert.ok(Math.abs(shoelace(outline) - value(m.area)) < value(m.area) * 0.01, `${q.clue}: outline ${shoelace(outline)}, shape ${value(m.area)}`);
        const drawn = buildPrims(d).items.find(i => i.t === 'poly').pts;
        const k = gap(drawn[0], drawn[1]) / gap(outline[0], outline[1]);
        assert.ok(Math.abs(shoelace(drawn) / k ** 2 - shoelace(outline)) < 0.02 * shoelace(outline), q.clue);
    }
});
