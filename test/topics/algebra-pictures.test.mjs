// Algebra questions read from a drawing (generators/exam/algebraPictures.js). Every answer is worked out again
// from the drawing: a shape is measured from its corners, once its labels have given the value of each letter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/algebraPictures.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { compoundOutline } from '../../renderers/diagramCompound.js';

const OPS = EXAM_OPS.Algebra, LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 160;
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${msg}: ${a} is not ${b}`);
const each = (check) => {
    for (const [op, { fn }] of Object.entries(OPS)) for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = fn(mulberry32(s * 104729), diff, { stage: 'Stage 4' });
        assert.ok(q, `${op} ${diff} seed ${s} gave nothing`);
        check(q, `${op} ${diff}: ${q.clue} → ${q.answerDisplay}`);
    }
};

// ── Reading an expression ────────────────────────────────────────────────────
const bare = (s) => String(s).replace(/ (?:cm|m)$/, '').replace(/−/g, '-').replace(/\s?cm[²³]?$/, '');
const lettersOf = (s) => [...new Set(bare(s).match(/[a-z]/g) || [])];
/** The value of a label or an answer when its letters are worth `at`. */
function value(s, at = {}) {
    const js = bare(s).replace(/\\frac\{(.+?)\}\{(.+?)\}/g, '(($1)/($2))').replace(/\\times/g, '*').replace(/[×]/g, '*').replace(/÷/g, '/')
        .replace(/\^?²|\^2/g, '**2').replace(/\^3|³/g, '**3')
        .replace(/([a-z])/g, (_, v) => { assert.ok(v in at, `no value for ${v} in "${s}"`); return `(${at[v]})`; })
        .replace(/(\d|\))\s*(?=\()/g, '$1*').replace(/(-\([^()]*\))\*\*/g, '($1)**');
    return Function(`return ${js.replace(/\((-?[\d.]+)\)\*\*/g, '(($1))**')}`)();
}
const maths = (s) => [...s.matchAll(/\$([^$]*)\$/g)].map(m => m[1]);
/** What a clue says a letter is worth: "when $x = 4$". */
const told = (clue) => Object.fromEntries(maths(clue).map(m => m.match(/^([a-z]) = (-?\d+)$/)).filter(Boolean).map(m => [m[1], Number(m[2])]));
const answerAt = (q, at) => value(q.answer.replace(/^\((.+)\)\/(\d+)$/, '\\frac{$1}{$2}').replace(/^([a-z])\/(\d+)$/, '\\frac{$1}{$2}'), at);

// ── Measuring a shape ────────────────────────────────────────────────────────
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const areaOf = (pts) => Math.abs(pts.reduce((t, p, i) => { const q = pts[(i + 1) % pts.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const roundOf = (pts) => pts.reduce((t, p, i) => t + dist(p, pts[(i + 1) % pts.length]), 0);
/** Every labelled length of a compound shape: its label and how long it is drawn. */
const lengths = (d) => [
    ...d.sides.map(({ i, s }) => ({ s, len: dist(d.pts[i], d.pts[(i + 1) % d.pts.length]) })),
    ...[...(d.dims || []), ...(d.lines || [])].filter(l => l.s).map(({ a, b, s }) => ({ s, len: dist(a, b) })),
];
/** The value each letter must have for the drawing to be true to its labels. */
function lettersFrom(list) {
    const at = {};
    for (const { s, len } of list) {
        const [v, ...more] = lettersOf(s);
        if (!v || more.length || s === '?' || v in at) continue;
        const zero = value(s, { [v]: 0 }), one = value(s, { [v]: 1 });
        at[v] = (len - zero) / (one - zero);
    }
    return at;
}

function checkShape(q, d, note) {
    const list = lengths(d), pts = compoundOutline(d), known = list.filter(l => l.s !== '?'), gap = list.find(l => l.s === '?');
    const regular = d.equal?.length === d.pts.length && d.sides.length === 1;
    const P = roundOf(pts), A = areaOf(pts) - (d.holes || []).reduce((t, h) => t + areaOf(h.pts), 0);
    const given = maths(q.clue).find(m => /[a-z]/.test(m) && !/=/.test(m) && !/\b(?:by|each)\b/.test(m));
    if (regular) {
        // drawn with sides of any length, so only the number of sides counts
        const n = d.pts.length, at = Object.keys(told(q.clue)).length ? told(q.clue) : Object.fromEntries(lettersOf(given || known[0].s).map(v => [v, 7]));
        return gap ? close(answerAt(q, at) * n, value(given, at), note) : close(answerAt(q, at), n * value(known[0].s, at), note);
    }
    if (/trapezium/.test(q.clue)) {
        const at = told(q.clue);
        for (const l of known) close(l.len, at[l.s], note);
        return close(answerAt(q, {}), A, note);
    }
    const at = lettersFrom(known);
    for (const l of known) close(l.len, value(l.s, at), `${note}, side ${l.s}`);
    for (const [v, x] of Object.entries(told(q.clue))) close(at[v], x, `${note}, ${v}`);
    if (/tiles?/i.test(q.clue)) {
        const [a, b] = maths(q.clue).map(m => value(m, at));
        return close(answerAt(q, {}), A / (a * b), note);
    }
    const total = /perimeter|around|sides|side labels|not labelled/i.test(q.clue) && !/area/i.test(q.clue) ? P : A;
    if (gap) {
        // a letter that is only in the missing side gets its value from the answer, and the given total checks it
        Object.assign(at, { ...lettersFrom([{ s: q.answer, len: gap.len }]), ...at });
        close(value(given, at), total, `${note}, given total`);
        return close(answerAt(q, at), gap.len, note);
    }
    return close(answerAt(q, at), total, note);
}

// ── The other drawings ───────────────────────────────────────────────────────
const some = (list) => Object.fromEntries([...new Set(list.flatMap(lettersOf))].map((v, i) => [v, 11 + 6 * i]));
const step = (x, s, at) => {
    const m = s.match(/^([+−×÷]) (\d+)$/);
    if (!m) return value(s, at);
    const n = Number(m[2]);
    return { '+': x + n, '−': x - n, '×': x * n, '÷': x / n }[m[1]];
};
const hcf = (a, b) => (b ? hcf(b, a % b) : Math.abs(a));

const CHECKS = {
    compound: checkShape,
    machine(q, d, note) {
        const set = d.input.match(/^([a-z]) = (\d+)$/), at = set ? { [set[1]]: Number(set[2]) } : { [d.input]: 13 };
        close(answerAt(q, at), d.steps.reduce((x, s) => step(x, s, at), Object.values(at)[0]), note);
    },
    'divided-bar'(q, d, note) {
        const shown = d.parts.map(p => p.s), at = some([d.total, ...shown]), parts = shown.filter(Boolean);
        if (shown.includes('')) return close(answerAt(q, at) * d.parts.length, value(d.total, at), note);
        const sum = parts.filter(s => s !== '?').reduce((t, s) => t + value(s, at), 0);
        close(answerAt(q, at), d.total === '?' ? sum : value(d.total, at) - sum, note);
    },
    'number-pyramid'(q, d, note) {
        const at = some(d.rows.flat().filter(s => s != null)), v = d.rows.map(r => r.map(s => (s == null || s === '?' ? null : value(s, at))));
        for (let i = 0; i < 4; i++) v.forEach((row, j) => row.forEach((x, k) => {
            const below = v[j + 1];
            if (!below) return;
            const [l, r] = [below[k], below[k + 1]];
            if (x == null && l != null && r != null) row[k] = l + r;
            if (x != null && l != null && r == null) below[k + 1] = x - l;
            if (x != null && l == null && r != null) below[k] = x - r;
            if (x != null && l != null && r != null) close(x, l + r, `${note}, brick`);
        }));
        const j = d.rows.findIndex(r => r.includes('?'));
        close(answerAt(q, at), v[j][d.rows[j].indexOf('?')], note);
    },
    table(q, d, note) {
        const names = [d.head[0], ...d.rows.slice(0, -1).map(r => r[0])], last = d.rows[d.rows.length - 1];
        last.slice(1).forEach((cell, i) => {
            const at = Object.fromEntries(names.map((v, j) => [v, value(j ? d.rows[j - 1][i + 1] : d.head[i + 1])]));
            close(cell.q ? Number(q.answer) : value(cell), value(last[0], at), `${note}, column ${i + 1}`);
        });
    },
    'straight-line-angles'(q, d, note) {
        const at = lettersFrom([{ s: d.labels[0], len: d.a }]);
        for (const [v, x] of Object.entries(told(q.clue))) close(at[v], x, note);
        close(answerAt(q, at), 180 - d.a, note);
    },
    'triangle-angles'(q, d, note) {
        const list = d.labels.map((s, i) => ({ s, len: [d.a1, d.a2, d.a3][i] })), at = lettersFrom(list);
        close(d.a1 + d.a2 + d.a3, 180, note);
        for (const l of list.filter(x => x.s !== '?')) close(l.len, value(l.s, at), note);
        close(answerAt(q, at), list.find(x => x.s === '?').len, note);
    },
    solid(q, d, note) {
        const list = ['l', 'w', 'h'].map(k => ({ s: d.names[k], len: d.dims[k] })), at = lettersFrom(list), V = d.dims.l * d.dims.w * d.dims.h;
        for (const l of list.filter(x => x.s !== '?')) close(l.len, value(l.s, at), note);
        if (d.names.h !== '?') return close(answerAt(q, at), V, note);
        const all = { ...at, ...Object.fromEntries(lettersOf(q.answer).map(v => [v, 5])) };
        close(answerAt(q, all) * d.dims.l * d.dims.w, value(maths(q.clue)[0], all), note);
    },
    'area-model'(q, d, note) {
        const cells = d.cells?.[0] || [], at = some([...d.cols.map(c => c.s || ''), ...d.rows.map(r => r.s || ''), ...cells.map(c => c || ''), ...maths(q.clue)]), H = d.rows[0].s;
        if (d.rows.length > 1) return close(answerAt(q, at), d.cols.length * d.rows.length * value(d.cols[0].s, at) * value(H, at), note);   // tiles
        if (H === '?') {
            const [, out, inside] = q.answerDisplay.match(/^\$(.*)\((.*)\)\$$/), k = [...inside.matchAll(/(\d+)?([a-z]\^?2?)?(?= [+-] |$)/g)].filter(m => m[0]).map(m => Number(m[1] || 1));
            close(answerAt(q, at), cells.reduce((t, c) => t + value(c, at), 0), note);
            assert.equal(k.reduce(hcf), 1, `${note} is not factorised fully`);
            assert.ok(out, note);
            return undefined;
        }
        const total = d.cols.reduce((t, c, i) => t + (cells[i] ? value(cells[i], at) : c.s === '?' ? 0 : value(c.s, at) * value(H, at)), 0);
        if (d.cols.some(c => c.s === '?')) return close(Number(q.answer) * value(H, at), value(maths(q.clue)[0], at) - total, note);
        return close(answerAt(q, at), total, note);
    },
};

test('every algebra answer agrees with its drawing', () => {
    const seen = new Set();
    each((q, note) => {
        assert.ok(CHECKS[q.diagram?.type], `${note} has no check for ${q.diagram?.type}`);
        seen.add(q.diagram.type);
        CHECKS[q.diagram.type](q, q.diagram, note);
    });
    assert.deepEqual([...seen].sort(), Object.keys(CHECKS).sort());
});

test('the working reaches the answer, and nothing is left unsimplified', () => {
    each((q, note) => {
        const text = `${q.clue} ${q.answerDisplay} ${q.worked}`;
        assert.ok(!/undefined|NaN|null/.test(text), note);
        assert.ok(!/[+-] -|[+-] 0\b|(?<![\d.])1[a-z]|\+ \+/.test(text.replace(/\\\w+/g, '')), `${note} | ${q.worked}`);
        const last = q.answerDisplay.match(/\$\(?(.+?)\)?\$/)[1].replace(/^(\w+)\((.*)$/, '$1($2');
        assert.ok(q.worked.replace(/[()]/g, '').includes(last.replace(/[()]/g, '')), `${note} | ${q.worked}`);
    });
});

test('Easy, Medium and Hard ask different kinds of question', () => {
    for (const [op, { fn }] of Object.entries(OPS)) {
        const shapes = LEVELS.map(diff => new Set(Array.from({ length: SEEDS }, (_, s) => fn(mulberry32(s * 31 + 5), diff, {}).clue.replace(/\$[^$]*\$/g, '#'))));
        shapes.forEach((set, i) => assert.ok(set.size >= 6, `${op} ${LEVELS[i]}: only ${set.size} wordings`));
        const both = [...shapes[2]].filter(c => shapes[1].has(c)).length;
        assert.ok(both / shapes[2].size <= 0.3, `${op}: ${both} of ${shapes[2].size} Hard wordings are used at Medium`);
    }
});

test('a long angle label stays beside its own corner', () => {
    const name = (s) => `${s}°`;
    each((q, note) => {
        if (q.diagram.type !== 'triangle-angles') return;
        const { items } = buildPrims(q.diagram), corners = items.find(i => i.t === 'poly').pts, angles = corners.map((V, i) => {
            const [p, r] = [corners[(i + 1) % 3], corners[(i + 2) % 3]].map(P => Math.atan2(P[1] - V[1], P[0] - V[0]));
            const turn = Math.abs(p - r) * 180 / Math.PI;
            return turn > 180 ? 360 - turn : turn;
        });
        q.diagram.labels.forEach((s, i) => {
            if (s === '?') return;
            const at = items.find(t => t.t === 'text' && t.s === name(s)), a = [q.diagram.a1, q.diagram.a2, q.diagram.a3][i];
            const near = corners.map((V, k) => ({ k, d: Math.hypot(V[0] - at.x, V[1] - at.y) })).sort((p, r) => p.d - r.d)[0].k;
            assert.ok(Math.abs(angles[near] - a) < 6, `${note}: ${s} is beside a corner of ${angles[near].toFixed(0)}°, not ${a}°`);
        });
    });
});
