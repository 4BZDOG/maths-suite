// Expanding, factorising and algebraic fractions read from a drawing (generators/exam/productPictures.js).
// Every answer is worked out again from the drawing: its labels give the value of each letter, and its lengths
// give the area, the perimeter or the missing side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/productPictures.js';
import { compoundOutline } from '../../renderers/diagramCompound.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { answerAt, areaOf, dist, lengths, lettersFrom, lettersOf, maths, roundOf, value } from '../_drawings.mjs';
import { factorisationProblem } from '../regression/rules.mjs';

const OPS = EXAM_OPS.Algebra, LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 160;
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${msg}: ${a} is not ${b}`);
const each = (check) => {
    for (const [op, { fn }] of Object.entries(OPS)) for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = fn(mulberry32(s * 104729), diff, { stage: 'Stage 5', includePath: true });
        assert.ok(q, `${op} ${diff} seed ${s} gave nothing`);
        check(q, `${op} ${diff}: ${q.clue} → ${q.answerDisplay}`, op, diff);
    }
};
/** Values for letters that a drawing does not fix. */
const some = (list) => Object.fromEntries([...new Set(list.flatMap(lettersOf))].map((v, i) => [v, 11 + 6 * i]));
/** The answer when its letters are worth `at`; an answer that is already fully written in LaTeX is read from there. */
const got = (q, at) => (/\\frac/.test(q.answerDisplay) ? value(q.answerDisplay.replace(/\$/g, ''), at) : answerAt(q, at));
/** The area or volume that the clue gives, not one of its side lengths. */
const totalOf = (q) => maths(q.clue).find(m => /\^2|[a-z]{2}|\\frac/.test(m));

/** The letters of a given total: one that is in no label has the value that makes the total right. */
function solved(total, at, target) {
    const more = lettersOf(total).filter(v => !(v in at));
    assert.ok(more.length < 2, total);
    if (!more.length) return at;
    const [zero, one] = [0, 1].map(x => value(total, { ...at, [more[0]]: x }));
    return { ...at, [more[0]]: (target - zero) / (one - zero) };
}

function shape(q, d, note) {
    const list = lengths(d), known = list.filter(l => l.s !== '?'), gap = list.find(l => l.s === '?');
    const isSquare = d.pts.length === 4 && d.equal?.length === 4 && d.sides.length === 1, asksRound = /perimeter|around/.test(q.clue);
    if (d.equal && d.equal.length === d.pts.length) {
        // a regular shape, drawn with sides of any length
        const n = d.pts.length, at = some([known[0]?.s ?? totalOf(q)]);
        if (!gap) return close(got(q, at), asksRound ? n * value(known[0].s, at) : value(known[0].s, at) ** 2, note);
        assert.ok(isSquare, note);
        const side = asksRound ? got(q, at) / 4 : got(q, at);
        return close(side ** 2, value(totalOf(q), at), note);
    }
    if (/trapezium/.test(q.clue)) {
        const at = some(known.map(l => l.s)), [a, b, h] = known.map(l => value(l.s, at));
        return close(got(q, at), (a + b) / 2 * h, note);
    }
    // two squares are drawn at any size when their sides are letters or have a letter each
    const drawn = lettersFrom(known), fits = known.every(l => lettersOf(l.s).every(v => v in drawn) && Math.abs(l.len - value(l.s, drawn)) < 1e-6);
    if (d.holes?.length && d.sides.length === 1) {
        const at = fits && lettersOf(known.map(l => l.s).join()).length ? drawn : some(known.map(l => l.s)), [W, w] = known.map(l => value(l.s, at));
        return close(got(q, at), W * W - w * w, note);
    }
    const at = { ...drawn };
    if (d.splits && d.dims && /strip/.test(q.clue)) {
        // the whole width is a letter; the strip and the height have their labels
        const [W, strip, H] = known.map(l => value(l.s, at));
        close(known[1].len, strip, `${note}, strip`);
        return close(got(q, at), (W - strip) * H, note);
    }
    for (const l of known) if (l.s !== 'c' || !/c\^2/.test(q.clue)) close(l.len, value(l.s, at), `${note}, side ${l.s}`);
    const pts = compoundOutline(d), A = areaOf(pts) - (d.holes || []).reduce((t, h) => t + areaOf(h.pts), 0), P = roundOf(pts);
    if (/c\^2/.test(q.clue)) { delete at.c; return close(got(q, { ...lettersFrom(known.filter(l => l.s !== 'c')) }), dist(d.pts[1], d.pts[2]) ** 2, note); }
    if (!gap) return close(got(q, at), asksRound || /three sides/.test(q.clue) ? P : A, note);
    const total = totalOf(q);
    if (total) {
        const all = solved(total, at, A);
        close(value(total, all), A, `${note}, given area`);
        return close(got(q, all), asksRound ? P : gap.len, note);
    }
    return close(got(q, at), gap.len, note);
}

function areaModel(q, d, note) {
    const cells = d.cells || d.rows.map(() => d.cols.map(() => null)), flat = cells.flat().filter(s => s != null && s !== '?');
    const sided = d.cols.every(c => c.s) && d.rows.every(r => r.s), given = totalOf(q);
    const at = some([...d.cols, ...d.rows].map(x => x.s || '').concat(flat, given || ''));
    const w = d.cols.map(c => c.s && value(c.s, at)), h = d.rows.map(r => r.s && value(r.s, at));
    if (sided) {
        // drawn to scale, and every area that is written in is right
        const fit = lettersFrom([...d.cols.map(c => ({ s: c.s, len: c.w })), ...d.rows.map(r => ({ s: r.s, len: r.h }))]);
        if (d.rows.length > 1) [...d.cols.map(c => [c.s, c.w]), ...d.rows.map(r => [r.s, r.h])].forEach(([s, len]) => close(value(s, fit), len, `${note}, ${s}`));
        cells.forEach((row, j) => row.forEach((s, i) => { if (s != null && s !== '?') close(value(s, at), w[i] * h[j], `${note}, part ${s}`); }));
        const j = cells.findIndex(r => r.includes('?')), sum = (l) => l.reduce((x, y) => x + y, 0);
        return close(got(q, at), j < 0 ? sum(w) * sum(h) : h[j] * w[cells[j].indexOf('?')], note);
    }
    let v = cells.map(r => r.map(s => (s == null ? null : value(s, at))));
    if (given && flat.length === 2) {
        // two opposite parts and the total: the other two parts make up the rest, and their product is the same
        const [p, r] = [v[0][0], v[1][1]], rest = value(given, at) - p - r, root = Math.sqrt(rest * rest - 4 * p * r);
        v = [[p, (rest + root) / 2], [(rest - root) / 2, r]];
        assert.ok(Number.isInteger(root), note);
    }
    // a missing part follows from the other three
    if (v.length === 2 && v[0].length === 2) for (const [a, b, c, e] of [[0, 1, 2, 3], [3, 1, 2, 0]]) {
        const g = v.flat();
        if (g[e] == null) v[e >> 1][e % 2] = g[b] * g[c] / g[a];
    }
    const total = v.flat().reduce((x, y) => x + y, 0), sides = /long is each side|side length/.test(q.clue);
    return close(sides ? got(q, at) ** 2 : got(q, at), total, note);
}

const CHECKS = {
    compound: shape,
    'area-model': areaModel,
    solid(q, d, note) {
        const list = ['l', 'w', 'h'].map(k => ({ s: d.names[k], len: d.dims[k] })), gap = list.find(x => x.s === '?');
        const V = d.dims.l * d.dims.w * d.dims.h, at = gap ? solved(totalOf(q), lettersFrom(list), V) : lettersFrom(list);
        for (const l of list) if (l !== gap) close(l.len, value(l.s, at), `${note}, side ${l.s}`);
        if (!gap) return close(got(q, at), V, note);
        close(value(totalOf(q), at), V, `${note}, volume`);
        return close(got(q, at), gap.len, note);
    },
    'divided-bar'(q, d, note) {
        const shown = d.parts.map(p => p.s), at = some([d.total, ...shown]), sum = shown.filter(s => s !== '?').reduce((t, s) => t + value(s, at), 0);
        close(got(q, at), d.total === '?' ? sum : value(d.total, at) - sum, note);
    },
    table(q, d, note) {
        const at = some(d.rows.map(r => r[1].replace(' km', ''))), time = d.rows.reduce((t, r) => t + value(r[1].replace(' km', ''), at) / parseFloat(r[2]), 0);
        close(got(q, at), time, note);
        // walking is slower than running, which is slower than riding
        const [a, b] = d.rows.map(r => parseFloat(r[2]));
        assert.ok(a < b && b <= 30, `${note}: ${a} and ${b} km/h`);
    },
};

test('every answer agrees with its drawing', () => {
    const seen = new Set();
    each((q, note) => {
        assert.ok(CHECKS[q.diagram?.type], `${note} has no check for ${q.diagram?.type}`);
        seen.add(q.diagram.type);
        CHECKS[q.diagram.type](q, q.diagram, note);
    });
    assert.deepEqual([...seen].sort(), Object.keys(CHECKS).sort());
});

test('an expanded answer has no brackets, and a factorised one is factorised fully', () => {
    each((q, note, op) => {
        const a = q.answerDisplay.replace(/\$/g, '');
        if (op === 'expand') assert.ok(!/[()]/.test(a), note);
        if (/two brackets|two factors|factorised form|[Ff]actorise (?:their|the) total|then factorise it/.test(q.clue)) assert.match(a, /^\(.+\)(?:\(.+\)|\^2)$/, note);
        assert.equal(factorisationProblem(q.answerDisplay), null, note);
    });
});

test('the working reaches the answer, and nothing is left unsimplified', () => {
    each((q, note) => {
        const text = `${q.clue} ${q.answerDisplay} ${q.worked}`, shown = q.answerDisplay.match(/^\$(.+?)\$/)[1].replace('\\,', '');
        assert.ok(!/undefined|NaN|null/.test(text), note);
        assert.ok(!/[+-] -|[+-] 0\b|(?<![\d.])1[a-z]|\+ \+/.test(text.replace(/\\\w+/g, '')), `${note} | ${q.worked}`);
        assert.ok(q.worked.includes(shown), `${note} | ${q.worked}`);
        if (/(?:single|one) fraction/.test(q.clue)) assert.match(q.answerDisplay, /frac/, note);
    });
});

test('Easy, Medium and Hard ask different kinds of question', () => {
    for (const [op, { fn }] of Object.entries(OPS)) {
        const shapes = LEVELS.map(diff => new Set(Array.from({ length: SEEDS }, (_, s) => fn(mulberry32(s * 31 + 5), diff, {}).clue.replace(/\$[^$]*\$/g, '#'))));
        shapes.forEach((set, i) => assert.ok(set.size >= 4, `${op} ${LEVELS[i]}: only ${set.size} wordings`));
        const both = [...shapes[2]].filter(c => shapes[1].has(c)).length;
        assert.ok(both / shapes[2].size <= 0.3, `${op}: ${both} of ${shapes[2].size} Hard wordings are used at Medium`);
    }
});

test('the label of a height is on the same side of the outline as the height', () => {
    const across = (a, b, p, q) => { const s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return s(a, b, p) * s(a, b, q) < 0 && s(p, q, a) * s(p, q, b) < 0; };
    let beside = 0, outside = 0;
    each((q, note) => {
        const height = q.diagram.lines?.find(l => l.dash);
        if (!height || q.diagram.type !== 'compound') return;
        const { items } = buildPrims(q.diagram), outline = items.find(i => i.t === 'poly').pts, dashed = items.find(i => i.dash).pts;
        const label = items.find(i => i.t === 'text' && i.s === height.s), mid = [(dashed[0][0] + dashed[1][0]) / 2, label.y - 4];
        const edges = outline.map((p, i) => [p, outline[(i + 1) % outline.length]]), right = Math.max(...outline.map(p => p[0]));
        if (edges.some(([p, r]) => across(mid, [label.x, label.y - 4], p, r))) {
            // measured outside the shape: a dimension line stands between the shape and the label
            assert.ok(items.some(i => i.t === 'path' && i.pts.every(p => p[0] === i.pts[0][0] && p[0] > right && p[0] < label.x)), `${note}: ${height.s} reads as the length of a side`);
            outside++;
        } else beside++;
    });
    assert.ok(beside > 20 && outside > 5, `${beside} labels beside a height, ${outside} outside`);
});
