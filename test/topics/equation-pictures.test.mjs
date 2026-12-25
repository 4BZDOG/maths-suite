// Equations read from a drawing (generators/exam/equationPictures.js). The value of the letter is worked out again
// from the drawing alone (a scale that balances, angles that add to 180°, a shape measured from its corners), and
// the answer, the equation it gives and the size of every drawn part must agree with that value.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS } from '../../generators/exam/equationPictures.js';
import { compoundOutline } from '../../renderers/diagramCompound.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { areaOf, lengths, lettersFrom, lettersOf, maths, roundOf, value } from '../_drawings.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 150, STAGES = ['Stage 4', 'Stage 5'];
const ONLY_5 = new Set(['both-sides']);
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${msg}: ${a} is not ${b}`);
const each = (check, stages = STAGES) => {
    for (const stage of stages) for (const [topic, ops] of Object.entries(EXAM_OPS)) for (const [op, { fn }] of Object.entries(ops)) {
        if (stage === 'Stage 4' && ONLY_5.has(op)) continue;
        for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
            const q = fn(mulberry32(s * 104729), diff, { stage });
            assert.ok(q, `${stage} ${topic} ${op} ${diff} seed ${s} gave nothing`);
            check(q, `${stage} ${topic} ${op} ${diff}: ${q.clue} → ${q.answerDisplay}`, op, diff);
        }
    }
};

// ── What the clue says ───────────────────────────────────────────────────────
/** The amounts a clue gives in one unit: "$A = 36$ cm²", "$54$ cm". */
const amounts = (clue, unit) => [...clue.matchAll(/\$(?:[A-Za-z] = )?(\d+)\$ (cm³|cm²|m²|cm|m)(?![a-z²³])/g)].filter(m => m[2] === unit).map(m => Number(m[1]));
const area = (clue) => [...amounts(clue, 'cm²'), ...amounts(clue, 'm²')], length = (clue) => [...amounts(clue, 'cm'), ...amounts(clue, 'm')];
/** The value of x that makes a straight-line rule f zero. */
const root = (f) => -f(0) / (f(1) - f(0));
const sum = (list) => list.reduce((t, x) => t + x, 0);
const money = (s) => s.replace(/^\w+: /, '').replace(/^\$/, '');
/** The one letter in a drawing's labels. */
const letterOf = (labels, note) => {
    const all = [...new Set(labels.filter(s => s != null).flatMap(s => lettersOf(money(String(s)))))];
    assert.ok(all.length === 1, `${note}: letters ${all}`);
    return all[0];
};

// ── Each drawing gives the letter's value, and the size that a question may ask for instead ──
const CHECKS = {
    balance(q, d, note) {
        const v = letterOf([...d.left, ...d.right], note), pan = (list, x) => sum(list.map(s => value(s, { [v]: x })));
        return { v, x: root(x => pan(d.left, x) - pan(d.right, x)) };
    },
    machine(q, d) {
        const run = (x) => d.steps.reduce((t, s) => {
            const [, sign, n] = s.replace(/−/g, '-').match(/^(\+|-|×|÷) \(?(-?\d+)\)?$/);
            return { '+': t + +n, '-': t - +n, '×': t * +n, '÷': t / +n }[sign];
        }, x);
        const x = root(t => run(t) - value(d.output));
        return { v: d.input, x, other: x };
    },
    'divided-bar'(q, d, note) {
        const labels = d.parts.map(p => money(p.s)), total = money(d.total), v = letterOf([...labels, total], note), at = (x) => ({ [v]: x });
        const all = labels.map(s => s || labels[0]), x = root(t => sum(all.map(s => value(s, at(t)))) - value(total, at(t))), len = all.map(s => value(s, at(x)));
        const whole = sum(len), drawn = sum(d.parts.map(p => p.share));
        len.forEach((l, i) => close(d.parts[i].share / drawn, l / whole, `${note}, part ${all[i]}`));
        // the longest part, the first of two people or the middle one of three
        return { v, x, other: /longest/.test(q.clue) ? Math.max(...len) : len[d.parts.length === 3 ? 1 : 0] };
    },
    'number-pyramid'(q, d, note) {
        const v = letterOf(d.rows.flat(), note), base = d.rows.at(-1);
        const top = (x) => { let row = base.map(s => value(s, { [v]: x })); while (row.length > 1) row = row.slice(1).map((r, i) => row[i] + r); return row[0]; };
        return { v, x: root(x => top(x) - value(d.rows[0][0])) };
    },
    'angle-parts'(q, d, note) {
        const labels = d.parts.map(p => p.s), v = letterOf(labels, note), x = root(t => sum(labels.map(s => value(s, { [v]: t }))) - d.span);
        d.parts.forEach(({ a, s }) => close(a, value(s, { [v]: x }), `${note}, angle ${s}`));
        return { v, x, other: Math.max(...d.parts.map(p => p.a)) };
    },
    'triangle-angles'(q, d, note) {
        const a = [d.a1, d.a2, d.a3], labels = d.labels, v = letterOf(labels.filter(s => s !== '?'), note);
        close(sum(a), 180, note);
        if (labels.includes(null)) {
            // two of the angles are described in the clue
            const x = a[0], k = /twice/.test(q.clue) ? 2 : 3, [c] = maths(q.clue.split('another is')[1]).map(Number);
            close(a[1], k * x, note);
            close(a[2], /less/.test(q.clue) ? x - c : x + c, note);
            return { v, x, other: Math.max(...a) };
        }
        const at = (t) => labels.map(s => (s === '?' ? 0 : value(s, { [v]: t }))), equal = labels.includes('?');
        const x = root(t => (equal ? at(t)[0] - at(t)[1] : sum(at(t)) - 180));
        labels.forEach((s, i) => { if (s !== '?') close(a[i], at(x)[i], `${note}, angle ${s}`); });
        return { v, x, other: equal ? a[2] : Math[/smallest/.test(q.clue) ? 'min' : 'max'](...a) };
    },
    'quad-angles'(q, d, note) {
        const v = letterOf(d.labels, note), at = (t) => d.labels.map(s => (s == null ? null : value(s, { [v]: t }))), pair = d.labels.includes(null);
        close(sum(d.angles), 360, note);
        const x = root(t => (pair ? at(t)[0] - at(t)[2] : sum(at(t)) - 360));
        at(x).forEach((a, i) => { if (a != null) close(d.angles[i], a, `${note}, angle ${d.labels[i]}`); });
        return { v, x, other: Math.max(...d.angles) };
    },
    'vertically-opposite': pairOfAngles,
    'parallel-transversal': pairOfAngles,
    solid(q, d, note) {
        const list = ['l', 'w', 'h'].map(k => ({ s: d.names[k], len: d.dims[k] })), at = lettersFrom(list), v = letterOf(list.map(l => l.s), note);
        for (const l of list) close(l.len, value(l.s, at), `${note}, side ${l.s}`);
        close(amounts(q.clue, 'cm³')[0], d.dims.l * d.dims.w * d.dims.h, `${note}, volume`);
        return { v, x: at[v] };
    },
    compound: shape,
    fraction(q, d) {
        const given = Number(q.clue.match(/: \$(?:\\\$)?(\d+)\$/)[1]);
        return { v: '', other: given * d.parts / d.shaded };
    },
    'area-model'(q, d, note) {
        if (d.rows.length > 1) {
            close(d.cols.length, d.rows.length, note);
            assert.equal(d.cols.length ** 2, Number(q.clue.match(/has \$(\d+)\$ square tiles/)?.[1] ?? d.cols.length ** 2), note);
            return { v: 'x', other: d.cols.length * Math.sqrt(area(q.clue)[0]) };
        }
        const x = d.rows[0].h, part = value(d.cells[0][1]), whole = Math.max(...area(q.clue));
        close(d.cols[0].w, x, note);
        close(x * d.cols[1].w, part, `${note}, rectangle`);
        close(x * x + part, whole, `${note}, whole`);
        return { v: 'x', x };
    },
    table(q, d, note) {
        const cells = d.rows.map(r => r.map(c => (c?.q ? '?' : String(c))));
        if (/\bC = /.test(q.clue)) {
            const [, rule] = q.clue.match(/\$C = (.+?)\$/), last = cells[0].length - 1;
            cells[0].forEach((n, i) => { if (i && i < last) close(value(cells[1][i]), value(rule, { n: Number(n) }), `${note}, column ${i}`); });
            return { v: 'n', x: root(n => value(rule, { n }) - value(cells[1][last])) };
        }
        if (/d = st/.test(q.clue)) {
            const [dist, s, t] = cells[0].slice(1).map(c => parseFloat(c)), v = Number.isNaN(s) ? 's' : 't';
            assert.equal(cells[0][v === 's' ? 2 : 3], v, note);
            return { v, x: dist / (v === 's' ? t : s) };
        }
        if (d.head.includes('Speed')) {
            const hours = Number(q.clue.match(/\$(\d+)\$ hour/)[1]);
            return { v: 'd', x: root(x => sum(cells.map(r => x / parseFloat(r[2]))) - hours) };
        }
        const col = cells.map(r => money(r[1]));
        if (cells.at(-1)[0] === 'Total') {
            const x = root(p => sum(col.slice(0, -1).map(s => value(s, { p }))) - value(col.at(-1))), [many] = cells[0][0].match(/^\d+/);
            assert.equal(col[0], `${many}p`, note);
            return { v: 'p', x, other: /more than one/.test(q.clue) ? value(col[1], { p: x }) : x };
        }
        const v = letterOf(col, note), mean = Number(q.clue.match(/mean (?:is|of) \$(\d+)\$/)?.[1] ?? q.clue.match(/is \$(\d+)\$/)[1]);
        const x = root(t => sum(col.map(s => value(s, { [v]: t }))) - mean * col.length);
        return { v, x, other: Math.max(...col.map(s => value(s, { [v]: x }))) };
    },
    'distance-time'(q, d, note) {
        const slope = ([[x0, y0], [x1, y1]]) => (y1 - y0) / (x1 - x0);
        if (!d.other) {
            const [u, v, t] = ['u', 'v', 't'].map(k => Number(q.clue.match(new RegExp(`\\$${k} = (\\d+)\\$`))[1]));
            assert.deepEqual(d.pts, [[0, u], [t, v]], note);
            return { v: 'a', x: slope(d.pts) };
        }
        const [p, r] = [d.pts, d.other.pts];
        return { v: 'n', other: (p[0][1] - r[0][1]) / (slope(r) - slope(p)) };
    },
};
function pairOfAngles(q, d, note) {
    const [a, b] = d.labels.map(s => s.replace('°', '')), v = letterOf([a, b], note), x = root(t => value(a, { [v]: t }) - value(b, { [v]: t }));
    close(value(a, { [v]: x }), d.a, note);
    return { v, x, other: /obtuse/.test(q.clue) ? Math.max(d.a, 180 - d.a) : Math.min(d.a, 180 - d.a) };
}
function shape(q, d, note) {
    const list = lengths(d).filter(l => l.s !== 'river'), v = letterOf(list.map(l => l.s), note), asks = q.clue.split(/(?<=[.?]) /).at(-1);
    if (d.equal?.length === d.pts.length && d.sides.length === 1) {
        // a regular shape, drawn with sides of any length
        const n = d.pts.length, [label] = list.map(l => l.s), [A] = area(q.clue), T = length(q.clue)[0];
        if (A) return { v, x: Math.sqrt(A), other: 4 * Math.sqrt(A) };
        const x = root(t => n * value(label, { [v]: t }) - T);
        return { v, x, other: x };
    }
    const at = lettersFrom(list), x = at[v], pts = compoundOutline(d), sides = lengths({ pts, sides: pts.map((_, i) => ({ i, s: '' })) }).map(l => l.len);
    if (d.splits && /equal squares|squares have/.test(q.clue)) {
        const [A] = area(q.clue), n = d.splits.length + 1;
        close(sides[0] / sides[1], n, note);
        return { v, x: Math.sqrt(A / n) };
    }
    for (const l of list) close(l.len, value(l.s, at), `${note}, side ${l.s}`);
    const A = areaOf(pts) - sum((d.holes || []).map(h => areaOf(h.pts))), P = roundOf(pts), river = d.sides.some(s => s.s === 'river');
    const [a] = area(q.clue), [p] = length(q.clue).filter(n => /perimeter|around|sides|fencing|edge/.test(q.clue) && n !== undefined).sort((m, n) => n - m);
    if (a) close(a, A, `${note}, area`);
    else if (p) close(p, river ? P - sides[2] : P, `${note}, perimeter`);
    const width = Number(q.clue.match(/rectangle \$(\d+)\$ cm wide|width of \$(\d+)\$ cm/)?.slice(1).find(Boolean));
    const other = width ? A / width : /[Aa]rea|cover/.test(asks) ? A : /perimeter|around/.test(asks) ? P : /longe(?:st|r)/.test(q.clue) ? Math.max(...sides) : x;
    return { v, x, other, sides };
}

test('every answer agrees with its drawing', () => {
    const seen = new Set();
    each((q, note) => {
        const d = q.diagram;
        assert.ok(CHECKS[d?.type], `${note} has no check for ${d?.type}`);
        seen.add(d.type);
        const { v, x, other, sides } = CHECKS[d.type](q, d, note);
        // "$3x + 5 = 20$, $x = 5$", "$x = 5$", "$w = 9$, area $126$ cm²", "Length $12$ m, width $5$ m" or one amount
        const shown = maths(q.answerDisplay), letter = shown.map(m => m.match(/^([a-z]) = (-?[\d.]+)$/)).find(Boolean), rest = shown.filter(m => /^(?:\\\$)?-?[\d.]+$/.test(m)).map(m => Number(m.replace('\\$', '')));
        if (letter) {
            assert.equal(letter[1], v, `${note}: the drawing has ${v}`);
            close(Number(letter[2]), x, note);
        }
        if (/^Length/.test(q.answerDisplay)) assert.deepEqual(rest, [Math.max(...sides), Math.min(...sides)].map(n => Math.round(n)), note);
        else rest.forEach(n => close(n, other, note));
        assert.ok(letter || rest.length, note);
        for (const eq of shown.filter(m => /=/.test(m) && !/^[a-z] = /.test(m))) {
            const [l, r] = eq.split(' = ');
            close(value(l, { [v]: x }), value(r, { [v]: x }), `${note}, ${eq}`);
            assert.notEqual(value(l, { [v]: x + 1 }), value(r, { [v]: x + 1 }), `${note}, ${eq}`);
        }
    });
    assert.deepEqual([...seen].sort(), Object.keys(CHECKS).sort());
});

/** The equations in some working: each maths span with a letter in it, cut at its equals sign. */
const equations = (s) => maths(s).filter(m => /=/.test(m)).map(m => m.split(/ = /)).filter(p => lettersOf(p.join(' ')).length);

test('Stage 4 keeps the letter on one side, and Stage 5 has it on both', () => {
    each((q, note) => {
        for (const sides of equations(`${q.answerDisplay} ${q.worked}`)) {
            const both = lettersOf(sides[0]).filter(v => sides.slice(1).some(s => lettersOf(s).includes(v)));
            assert.deepEqual(both, [], `${note} | ${q.worked}`);
        }
    }, ['Stage 4']);
    let both = 0;
    each((q, note, op) => { if (op === 'both-sides' && equations(q.worked).some(([l, r]) => lettersOf(l).length && lettersOf(r).length)) both++; }, ['Stage 5']);
    assert.ok(both > 300, `${both} equations with the letter on both sides`);
});

test('the working uses the letter in the drawing and reaches the answer', () => {
    each((q, note) => {
        const text = `${q.clue} ${q.answerDisplay} ${q.worked}`;
        assert.ok(!/undefined|NaN|null|Infinity/.test(text), note);
        assert.ok(!/[+-] -|[+-] 0\b|(?<![\d.])1[a-z]|\+ \+/.test(text.replace(/\\\w+/g, '')), `${note} | ${q.worked}`);
        for (const part of maths(q.answerDisplay).filter(m => !/[a-z].* = .*\d.*[a-z]/.test(m))) {
            const n = part.replace('\\$', '').split(' = ').at(-1);
            assert.ok(q.worked.includes(n), `${note} | ${q.worked}`);
        }
        // the same statement is not written twice in a row
        const said = maths(q.worked).flatMap(m => m.split(/, /));
        said.forEach((m, i) => assert.ok(!i || m !== said[i - 1] || !/=/.test(m), `${note} | ${q.worked}`));
        const used = new Set([q.worked, q.clue].flatMap(maths).filter(m => /=/.test(m)).flatMap(m => lettersOf(m.replace(/\\frac/g, ''))));
        const drawn = JSON.stringify(q.diagram);
        if (q.diagram.type === 'machine' && q.diagram.input !== '?') assert.deepEqual([...used], [q.diagram.input], `${note} | ${q.worked}`);
        assert.ok(!/\ba (?:equilateral|octagon)/i.test(q.clue), note);
        assert.ok(drawn.length > 20, note);
    });
});

test('Easy, Medium and Hard ask different kinds of question', () => {
    for (const stage of STAGES) for (const [topic, ops] of Object.entries(EXAM_OPS)) for (const [op, { fn }] of Object.entries(ops)) {
        if (stage === 'Stage 4' && ONLY_5.has(op)) continue;
        const shapes = LEVELS.map(diff => new Set(Array.from({ length: SEEDS }, (_, s) => fn(mulberry32(s * 31 + 5), diff, { stage }).clue.replace(/\$[^$]*\$/g, '#'))));
        shapes.forEach((set, i) => assert.ok(set.size >= 6, `${stage} ${topic} ${op} ${LEVELS[i]}: only ${set.size} wordings`));
        const both = [...shapes[2]].filter(c => shapes[1].has(c)).length;
        assert.ok(both / shapes[2].size <= 0.3, `${stage} ${topic} ${op}: ${both} of ${shapes[2].size} Hard wordings are used at Medium`);
    }
});

test('labels stay clear of each other and of the lines beside them', () => {
    const TYPES = new Set(['angle-parts', 'vertically-opposite', 'quad-angles', 'balance']);
    const boxOf = (t) => { const w = t.s.length * (t.size || 11) * 0.27, h = (t.size || 11) * 0.36; return [t.x - w, t.y - 2 * h, t.x + w, t.y]; };
    let checked = 0;
    each((q, note) => {
        if (!TYPES.has(q.diagram.type)) return;
        const texts = buildPrims(q.diagram).items.filter(i => i.t === 'text' && i.anchor !== 'start').map(t => ({ s: t.s, box: boxOf(t) }));
        texts.forEach((a, i) => texts.slice(i + 1).forEach(b => {
            const apart = a.box[2] <= b.box[0] || b.box[2] <= a.box[0] || a.box[3] <= b.box[1] || b.box[3] <= a.box[1];
            assert.ok(apart, `${note}: ${a.s} touches ${b.s}`);
            checked++;
        }));
    });
    assert.ok(checked > 1000, `${checked} pairs checked`);
});
