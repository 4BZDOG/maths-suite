// =============================================================
// test/topics/progression-simultaneous-lines.test.mjs
//
// Easy / Medium / Hard must differ in *kind*, not just in number size.
// Covered:
//   • Algebra / Equations "simultaneous" (one shared generator):
//       Easy   one direct step (add/subtract, substitution, a single add)
//       Medium one equation multiplied before eliminating
//       Hard   both equations multiplied, fractional or rearranged forms,
//              or a worded set-up (tickets, coins, ages, punnet prices)
//   • Linear Relationships "parallel-perp":
//       Easy   parallel through a point
//       Medium perpendicular from a given gradient
//       Hard   perpendicular from two points, from general form, or through
//              the intersection of two lines
//
// Every answer is RECOMPUTED here from the numbers in the clue (never from the
// generator's own helpers): equations are solved by Cramer's rule and lines are
// checked by slope, substitution and the perpendicular-gradient condition.
// Each difficulty must show ≥ 4 clue shapes, and Easy and Hard share none.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { genStage5, DIFFS, checkStructure } from '../_helpers.mjs';

const SEEDS = 150;
const COUNT = 6;

function collect(topic, key, diff) {
    const out = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
        const qs = genStage5({ topic, difficulty: diff, count: COUNT, seed, subOpsFilter: { [topic]: [key] } });
        for (const q of qs) {
            checkStructure(q, `${topic}/${key}/${diff}/seed${seed}`, assert);
            out.push({ q, seed });
        }
    }
    assert.ok(out.length > 200, `${topic}/${key}/${diff}: only ${out.length} questions`);
    return out;
}
const tag = ({ q, seed }, diff) => `${diff}/seed${seed}: ${q.clue.replace(/\n/g, ' | ')} → ${q.answer}`;
const shape = (clue) => clue.replace(/\d+(?:\.\d+)?/g, '#');
const spans = (clue) => [...String(clue).matchAll(/\$([^$]+)\$/g)].map(m => m[1]);

// ---- expression parsing (LaTeX-ish or plain, in x and y) -------------
function toJs(tex) {
    let s = String(tex).replace(/\\[dt]?frac/g, '\\frac');
    for (let i = 0; i < 3; i++) s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    s = s.replace(/\\ /g, '').replace(/\s+/g, '');
    s = s.replace(/(\d|\))(?=[xy(])/g, '$1*');          // 2x, (1/4)x, 3y
    s = s.replace(/(^|[-+(])([xy])/g, (_, p, v) => `${p}1*${v}`); // x, -x, +y
    return s;
}
function fnOf(tex) {
    return new Function('x', 'y', `"use strict"; return (${toJs(tex)});`);
}
// y = (expr in x) → { m, c }, with linearity checked at three points
function lineOf(tex) {
    const f = fnOf(String(tex).replace(/^\s*y\s*=\s*/, ''));
    const c = f(0, 0), m = f(1, 0) - c;
    assert.ok(Math.abs(f(2, 0) - (c + 2 * m)) < 1e-9, `not linear: ${tex}`);
    return { m, c };
}
// "L = R" → [A, B, C] meaning A x + B y = C
function eqOf(tex) {
    const [l, r] = String(tex).split('=');
    assert.ok(r !== undefined, `no '=' in ${tex}`);
    const L = fnOf(l), R = fnOf(r);
    const g = (x, y) => L(x, y) - R(x, y);
    const k = g(0, 0), A = g(1, 0) - k, B = g(0, 1) - k;
    assert.ok(Math.abs(g(2, 3) - (k + 2 * A + 3 * B)) < 1e-9, `not linear: ${tex}`);
    return [A, B, -k];
}
function solve2([a1, b1, c1], [a2, b2, c2]) {
    const det = a1 * b2 - a2 * b1;
    assert.notEqual(det, 0, 'singular system');
    return { x: (c1 * b2 - b1 * c2) / det, y: (a1 * c2 - c1 * a2) / det };
}
const near = (a, b) => Math.abs(a - b) < 1e-9;
const parseSol = (ans) => {
    const m = String(ans).match(/^x=(-?\d+(?:\.\d+)?),y=(-?\d+(?:\.\d+)?)$/);
    assert.ok(m, `answer not x=…,y=…: ${ans}`);
    return { x: Number(m[1]), y: Number(m[2]) };
};

// ==================================================================
// 1. Simultaneous equations (Algebra and Equations share the generator)
// ==================================================================
function simultaneousEquations(q) {
    const c = q.clue;
    if (/tickets were sold/.test(c)) {            // pA, pS, N, T
        const [pA, pS, N, T] = c.match(/\d+/g).map(Number);
        return [[1, 1, N], [pA, pS, T]];
    }
    if (/coins, all/.test(c)) {                   // N, c1, c2, V
        const [N, c1, c2, V] = c.match(/\d+/g).map(Number);
        return [[1, 1, N], [c1, c2, V]];
    }
    if (/ages is/.test(c)) {                      // S, N: x + y = S, x − 2y = N
        const [S, N] = c.match(/\d+/g).map(Number);
        return [[1, 1, S], [1, -2, N]];
    }
    if (/punnet/.test(c)) {                      // p x + q y = T per order (prices in $ to the cent)
        // Each order is "$p$ punnets of strawberries and $q$ punnets of blueberries", and its cost
        // "\$T" sits in the same sentence; the two may come in either order, so read them by pattern.
        const orders = [...c.matchAll(/\$(\d+)\$ punnets? of strawberries and \$(\d+)\$ punnets? of blueberries/g)]
            .map(m => [Number(m[1]), Number(m[2])]);
        const costs = [...c.matchAll(/\\\$(\d+\.\d+)/g)].map(m => Number(m[1]));
        return orders.map(([p, q], i) => [p, q, costs[i]]);
    }
    return spans(c).filter(s => s.includes('=')).map(eqOf);
}

for (const [topic] of [['Algebra'], ['Equations']]) {
    for (const diff of DIFFS) {
        test(`${topic} / simultaneous / ${diff}: every answer is recomputed from its clue`, () => {
            for (const item of collect(topic, 'simultaneous', diff)) {
                const { q } = item;
                const eqs = simultaneousEquations(q);
                assert.equal(eqs.length, 2, `two equations expected: ${tag(item, diff)}`);
                const { x, y } = solve2(eqs[0], eqs[1]);
                const ans = parseSol(q.answer);
                assert.ok(near(ans.x, x) && near(ans.y, y), `${tag(item, diff)} (recomputed x=${x}, y=${y})`);
                assert.equal(q.answerDisplay, `$x = ${ans.x},\\ y = ${ans.y}$`, `answerDisplay: ${tag(item, diff)}`);
                assert.ok(!/\n/.test(q.worked), `worked must be one line: ${q.worked}`);
                assert.ok(q.worked.includes(`${ans.x}`) && q.worked.includes(`${ans.y}`), `worked omits answer: ${tag(item, diff)}`);
            }
        });
    }

    test(`${topic} / simultaneous: Medium multiplies one equation, Hard needs both multiplied or a set-up`, () => {
        // Medium: the worked line multiplies exactly one equation; Hard: a fraction, a rearrangement,
        // a second multiplication or a worded context.
        const medium = collect(topic, 'simultaneous', 'Medium').map(i => i.q.worked);
        assert.ok(medium.every(w => /^Multiply/.test(w)), 'Medium worked lines should start by multiplying an equation');
        const hard = collect(topic, 'simultaneous', 'Hard');
        const hardKinds = new Set(hard.map(({ q }) => {
            if (/tickets were sold/.test(q.clue)) return 'tickets';
            if (/coins, all/.test(q.clue)) return 'coins';
            if (/ages is/.test(q.clue)) return 'ages';
            if (/punnet/.test(q.clue)) return 'punnets';
            if (/dfrac/.test(q.clue)) return 'fractions';
            if (/Rearrange/.test(q.worked)) return 'rearranged';
            if (/the second by/.test(q.worked)) return 'both-multiplied';
            return 'other';
        }));
        for (const k of ['tickets', 'coins', 'ages', 'fractions', 'rearranged', 'both-multiplied']) {
            assert.ok(hardKinds.has(k), `Hard should include ${k} (got ${[...hardKinds].join(', ')})`);
        }
        assert.ok(!hardKinds.has('other'), 'Hard has a branch with no recognised kind');
    });
}

test('Algebra and Equations simultaneous: ≥4 shapes per difficulty; Easy and Hard share none', () => {
    for (const topic of ['Algebra', 'Equations']) {
        const shapes = {};
        for (const diff of DIFFS) {
            shapes[diff] = new Set(collect(topic, 'simultaneous', diff).map(({ q }) => shape(q.clue)));
            assert.ok(shapes[diff].size >= 4, `${topic}/${diff}: only ${shapes[diff].size} shapes`);
        }
        const shared = [...shapes.Easy].filter(s => shapes.Hard.has(s));
        assert.deepEqual(shared, [], `${topic}: Easy and Hard share shapes: ${shared.slice(0, 3).join(' || ')}`);
    }
});

test('Simultaneous graph reading: Equations offers it at Easy only, Algebra never', () => {
    // Algebra / simultaneous is the algebraic-methods option; graph reading is in Equations.
    for (const diff of DIFFS) {
        const n = collect('Algebra', 'simultaneous', diff).filter(({ q }) => q.diagram).length;
        assert.equal(n, 0, `Algebra ${diff} should not draw graphs`);
    }
    for (const diff of ['Medium', 'Hard']) {
        const n = collect('Equations', 'simultaneous', diff).filter(({ q }) => /plotted on the grid/.test(q.clue)).length;
        assert.equal(n, 0, `Equations ${diff} should not use the graph variant`);
    }
    const easy = collect('Equations', 'simultaneous', 'Easy').filter(({ q }) => /plotted on the grid/.test(q.clue));
    assert.ok(easy.length > 0, 'Equations Easy should include graph reading');
    for (const item of easy) {
        const eqs = simultaneousEquations(item.q);
        const { x, y } = solve2(eqs[0], eqs[1]);
        const ans = parseSol(item.q.answer);
        assert.ok(near(ans.x, x) && near(ans.y, y), tag(item, 'Easy'));
    }
});

// ==================================================================
// 2. Parallel / perpendicular lines
// ==================================================================
const perpOK = (m1, m2) => near(m1 * m2, -1);

const pointIn = (clue) => {
    const pts = spans(clue).filter(s => /^\(/.test(s));
    return pts.map(p => p.match(/-?\d+/g).map(Number));
};

function recomputeParallelPerp(q) {
    const c = q.clue;
    // given lines are "y = <numbers>"; the "y = mx + c" answer-format hint is not a line
    const ys = spans(c).filter(s => /^y\s*=/.test(s) && !/mx/.test(s));
    // Hard, general form: the given line is a span "… = 0"
    const gen = spans(c).find(s => /= 0$/.test(s));
    if (gen) {
        const f = fnOf(gen.replace(/=\s*0$/, ''));
        const C = f(0, 0), A = f(1, 0) - C, B = f(0, 1) - C;
        const [[x1, y1]] = pointIn(c);
        const mGiven = -A / B;
        assert.ok(B !== 0, 'vertical line in general form');
        return { kind: 'general', mGiven, pt: [x1, y1] };
    }
    if (/parallel|same gradient/.test(c)) {
        const given = lineOf(ys[0]);
        const [[x1, y1]] = pointIn(c);
        return { kind: 'parallel', mGiven: given.m, pt: [x1, y1] };
    }
    if (ys.length >= 2) {
        // two lines meet; the perpendicular passes through their intersection
        const l1 = lineOf(ys[0]), l2 = lineOf(ys[1]);
        const xi = (l2.c - l1.c) / (l1.m - l2.m), yi = l1.m * xi + l1.c;
        return { kind: 'intersect', mGiven: l1.m, pt: [xi, yi] };
    }
    if (pointIn(c).length >= 2) {
        // two points define the given line, a third point is passed through
        const [[x1, y1], [x2, y2], [x3, y3]] = pointIn(c);
        return { kind: 'two-points', mGiven: (y2 - y1) / (x2 - x1), pt: [x3, y3] };
    }
    const gradSpan = spans(c).find(s => !s.includes('=') && !/^\(/.test(s));
    if (gradSpan) {
        const g = fnOf(gradSpan)(0, 0);
        const [[x1, y1]] = pointIn(c);
        return { kind: 'grad', mGiven: g, pt: [x1, y1] };
    }
    const given = lineOf(ys[0]);
    const [[x1, y1]] = pointIn(c);
    return { kind: 'perp-line', mGiven: given.m, pt: [x1, y1] };
}

// The line an answer gives: a typed "y=mx+c" answer, or the chosen option of a multiple-choice item.
const answerLine = (q) => (/^[A-D]$/.test(q.answer)
    ? q.answerDisplay.replace(/^\([A-D]\) /, '').replace(/\$/g, '')
    : q.answer.replace(/^y=/, 'y = '));

test('Linear Relationships parallel-perp: every answer is recomputed from its clue', () => {
    for (const diff of DIFFS) {
        for (const item of collect('Linear Relationships', 'parallel-perp', diff)) {
            const { q } = item;
            const r = recomputeParallelPerp(q);
            const [x0, y0] = r.pt;
            const label = tag(item, diff);
            if (r.kind === 'parallel') {
                const a = lineOf(answerLine(q));
                assert.ok(near(a.m, r.mGiven), `parallel gradient: ${label}`);
                assert.ok(near(y0, a.m * x0 + a.c), `through point: ${label}`);
                assert.match(q.clue, /parallel|same gradient/, label);
                continue;
            }
            // every other kind is perpendicular
            const a = lineOf(q.answer.replace(/^y=/, 'y = '));
            assert.ok(perpOK(a.m, r.mGiven), `perpendicular gradient ${a.m} × ${r.mGiven} ≠ −1: ${label}`);
            assert.ok(near(y0, a.m * x0 + a.c), `through point: ${label}`);
            if (r.kind === 'two-points') {
                // the answer must pass through the third point and be perpendicular to the two-point line
                const pts = pointIn(q.clue);
                assert.equal(pts.length, 3, label);
            }
            if (r.kind === 'intersect') {
                // the line must pass through the intersection of the two lines
                const ys = spans(q.clue).filter(s => /^y\s*=/.test(s) && !/mx/.test(s));
                const l1 = lineOf(ys[0]), l2 = lineOf(ys[1]);
                const xi = (l2.c - l1.c) / (l1.m - l2.m), yi = l1.m * xi + l1.c;
                assert.ok(near(yi, a.m * xi + a.c), `through intersection: ${label}`);
            }
        }
    }
});

test('Linear Relationships parallel-perp: ≥4 shapes per difficulty; Easy and Hard share none', () => {
    const shapes = {};
    for (const diff of DIFFS) {
        shapes[diff] = new Set(collect('Linear Relationships', 'parallel-perp', diff).map(({ q }) => shape(q.clue)));
        assert.ok(shapes[diff].size >= 4, `${diff}: only ${shapes[diff].size} shapes`);
    }
    const shared = [...shapes.Easy].filter(s => shapes.Hard.has(s));
    assert.deepEqual(shared, [], `Easy and Hard share shapes: ${shared.slice(0, 3).join(' || ')}`);
    // Easy is only the parallel template; Hard never asks for a parallel line
    for (const { q } of collect('Linear Relationships', 'parallel-perp', 'Hard')) {
        assert.ok(!/parallel/.test(q.clue), `Hard should not be parallel: ${q.clue}`);
    }
    for (const { q } of collect('Linear Relationships', 'parallel-perp', 'Easy')) {
        assert.ok(/parallel|same gradient/.test(q.clue), `Easy should be parallel: ${q.clue}`);
    }
});

test('Linear Relationships parallel-perp: Hard covers all three extra-step kinds', () => {
    const kinds = new Set(collect('Linear Relationships', 'parallel-perp', 'Hard').map(({ q }) => recomputeParallelPerp(q).kind));
    for (const k of ['two-points', 'general', 'intersect']) {
        assert.ok(kinds.has(k), `Hard should include ${k} (got ${[...kinds].join(', ')})`);
    }
});
