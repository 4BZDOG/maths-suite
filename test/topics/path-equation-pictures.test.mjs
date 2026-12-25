// Quadratic equations, pairs of equations and inequalities read from a drawing (generators/exam/quadraticPictures.js,
// pairPictures.js and inequalityPictures.js). The values are worked out again from the drawing and the amounts in the
// clue, never from the working, and every shape must be drawn to the scale of its labels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../../generators/genUtils.js';
import { EXAM_OPS as QUADRATICS } from '../../generators/exam/quadraticPictures.js';
import { EXAM_OPS as PAIRS } from '../../generators/exam/pairPictures.js';
import { EXAM_OPS as INEQUALITIES } from '../../generators/exam/inequalityPictures.js';
import { buildPrims } from '../../renderers/diagramPrims.js';
import { areaOf, lengths, lettersOf, maths, roundOf, value } from '../_drawings.mjs';

const LEVELS = ['Easy', 'Medium', 'Hard'], SEEDS = 250;
const MODULES = { quadratics: QUADRATICS.Algebra['quadratic-solve'], pairs: PAIRS.Equations.simultaneous, inequalities: INEQUALITIES.Equations.inequalities };
const each = (name, check) => {
    for (const diff of LEVELS) for (let s = 1; s <= SEEDS; s++) {
        const q = MODULES[name].fn(mulberry32(s * 104729), diff, { stage: 'Stage 5' });
        assert.ok(q, `${name} ${diff} seed ${s} gave nothing`);
        check(q, `${name} ${diff}: ${q.clue} → ${q.answerDisplay}`, diff);
    }
};
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const close = (a, b, msg) => assert.ok(near(a, b), `${msg}: ${a} is not ${b}`);
const sum = (list) => list.reduce((t, x) => t + x, 0);
/** The whole numbers a clue gives before a unit: "$36$ cm²". */
const amount = (clue, unit) => { const m = [...clue.matchAll(/\$(\d+)\$ (cm³|cm²|m²|cm|m)(?![a-z²³])/g)].filter(x => x[2] === unit).map(x => Number(x[1])); return m.length ? Math.max(...m) : undefined; };
const numbersIn = (s) => maths(s).filter(m => /^(?:\\\$)?-?[\d.]+$/.test(m)).map(m => Number(m.replace('\\$', '')));
const checked = (name, CHECKS) => {
    const seen = new Set();
    each(name, (q, note) => {
        const d = q.diagram;
        assert.ok(CHECKS[d?.type], `${note} has no check for ${d?.type}`);
        seen.add(d.type);
        CHECKS[d.type](q, d, note);
    });
    assert.deepEqual([...seen].sort(), Object.keys(CHECKS).sort());
};

// ── Quadratic equations ──────────────────────────────────────────────────────
/** The one positive value of the letter (to the nearest half) for which every condition is true. */
function only(v, holds, note) {
    const all = Array.from({ length: 200 }, (_, i) => (i + 1) / 2).filter(t => holds({ [v]: t }));
    assert.equal(all.length, 1, `${note}: ${v} could be ${all}`);
    return all[0];
}
const letterIn = (labels) => [...new Set(labels.filter(Boolean).flatMap(s => lettersOf(String(s))))];
/** The answer is the letter's value, or one of the sizes a question can ask for by name. */
function answers(q, v, x, sizes, note) {
    const eq = q.answerDisplay.match(/^\$([a-z]) = (-?\d+)\$$/);
    if (eq) { assert.equal(eq[1], v, note); close(Number(eq[2]), x, note); return; }
    const name = Object.keys(sizes).find(k => new RegExp(k).test(q.clue.split(/(?<=[.?]) /).at(-1)));
    assert.ok(name, `${note}: nothing to compare with`);
    assert.deepEqual(numbersIn(q.answerDisplay).sort((a, b) => a - b), [sizes[name]].flat().map(n => Math.round(n)).sort((a, b) => a - b), note);
}
test('each quadratic equation is true for its drawing', () => {
    checked('quadratics', {
        machine(q, d, note) {
            const run = (x) => d.steps.reduce((t, s) => (s === 'square' ? t * t : t + Number(s.replace(/−/g, '-').replace(/ /g, ''))), x);
            const n = Number(q.answer.match(/^±(\d+)$/)[1]);
            for (const x of [n, -n]) assert.equal(run(x), Number(d.output), note);
        },
        'angle-parts'(q, d, note) {
            const labels = d.parts.map(p => p.s), [v] = letterIn(labels), x = only(v, at => near(sum(labels.map(s => value(s, at))), d.span), note);
            d.parts.forEach(p => close(p.a, value(p.s, { [v]: x }), note));
            answers(q, v, x, {}, note);
        },
        'area-model'(q, d, note) {
            const h = d.rows[0], [v] = letterIn([h.s]), total = amount(q.clue, 'cm²'), x = h.h;
            d.cols.forEach((c, i) => {
                close(value(d.cells[0][i], { [v]: x }), c.w * x, `${note}, cell ${i}`);
                if (c.s) close(value(c.s, { [v]: x }), c.w, note);
            });
            close(sum(d.cols.map(c => c.w * x)), total, note);
            assert.equal(only(v, at => near(sum(d.cells[0].map(s => value(s, at))), total), note), x);
            answers(q, v, x, {}, note);
        },
        'number-pyramid'(q, d, note) {
            const [a, b, c] = d.rows.at(-1).map(String), [v] = letterIn([a, b, c]), x = only(v, at => near(value(a, at) + 2 * value(b, at) + value(c, at), Number(d.rows[0][0])), note);
            answers(q, v, x, {}, note);
        },
        table(q, d, note) {
            const [heads, dots] = d.rows.map(r => r.slice(1).map(String)), rule = maths(q.clue).find(m => /n.*n/.test(m)).replace(/^\\frac\{1\}\{2\}n/, '0.5n'), at = (n) => value(rule.replace(/(\d|n)n?\(/, m => `${m.slice(0, -1)}*(`).replace(/(\d)n/g, '$1*n'), { n });
            heads.forEach((n, i) => { if (/^\d+$/.test(n)) assert.equal(at(Number(n)), Number(dots[i]), `${note}, pattern ${n}`); });
            const asked = Math.max(...numbersIn(q.clue)), n = only('n', ({ n: t }) => near(at(t), asked), note);
            assert.deepEqual(numbersIn(q.answerDisplay), [n], note);
        },
        solid(q, d, note) {
            const { l, w, h } = d.dims, names = Object.values(d.names).map(String), [v] = letterIn(names), sizes = [l, w, h];
            const x = only(v, at => ['l', 'w', 'h'].every((k, i) => near(value(String(d.names[k]), at), sizes[i])), note), volume = amount(q.clue, 'cm³');
            if (volume) close(l * w * h, volume, note); else close(2 * (l * w + l * h + w * h), amount(q.clue, 'cm²'), note);
            answers(q, v, x, {}, note);
        },
        compound(q, d, note) {
            if (d.splits) {
                const sides = d.pts.length, asked = Math.max(...numbersIn(q.clue));
                assert.equal(d.splits.length, sides * (sides - 3) / 2, note);
                assert.ok(maths(q.clue).includes(String(d.splits.length)), note);
                const n = only('n', ({ n: t }) => t * (t - 3) / 2 === asked, note);
                assert.deepEqual(numbersIn(q.answerDisplay), [n], note);
                return;
            }
            const list = lengths(d), [v] = letterIn(list.map(l => l.s)), x = only(v, at => list.every(l => near(value(l.s, at), l.len)), note);
            const A = areaOf(d.pts), hole = sum((d.holes || []).map(h => areaOf(h.pts))), P = roundOf(d.pts), unit = /\$ m²/.test(q.clue) ? 'm²' : 'cm²', told = amount(q.clue, unit), around = q.clue.match(/perimeter of \$(\d+)\$|is \$(\d+)\$ cm around/);
            if (told) close(told, /leaving|shaded/.test(q.clue) ? A - hole : A, `${note}, area`);
            if (around) close(Number(around[1] || around[2]), P, `${note}, perimeter`);
            const len = list.map(l => l.len).sort((a, b) => a - b);
            if (d.pts.length === 3 && !told) close(len[0] ** 2 + len[1] ** 2, len[2] ** 2, `${note}, Pythagoras`);
            answers(q, v, x, { hypotenuse: len[2], 'longer leg': len[1], base: d.sides.length ? list[0].len : 0, 'length and width|its sides': [len[0], len[1]], 'path|paving': x }, note);
        },
    });
});

// ── Pairs of equations ───────────────────────────────────────────────────────
/** The values that make two rules zero, each rule being a·x + b·y + c. */
function solve(rules, note) {
    const rows = rules.map(f => { const c = f(0, 0); return [f(1, 0) - c, f(0, 1) - c, -c]; });
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
        const [a, b, r] = rows[i], [c, d, s] = rows[j], det = a * d - b * c;
        if (Math.abs(det) < 1e-9) continue;
        const x = (r * d - s * b) / det, y = (a * s - c * r) / det;
        rows.forEach(([m, n, k]) => close(m * x + n * y, k, note));
        return [x, y];
    }
    return assert.fail(`${note}: the equations do not fix x and y`);
}
const at2 = (s) => (x, y) => value(String(s).replace(/ (?:hours|kg|c|cm)$/, ''), { x, y });
/** An equation that the clue gives in its words: "$x - y = 18$", "angle $x$ is $22$° bigger than angle $y$". */
function said(clue) {
    const eq = maths(clue).find(m => /=/.test(m)), more = clue.match(/\$x\$ is \$(\d+)\$/), box = clue.match(/marked \$y\$ is \$(\d+)\$ kg heavier/), part = clue.match(/is \$(\d+)\$ cm longer/);
    if (eq) { const [l, r] = eq.split(' = ').map(at2); return (x, y) => l(x, y) - r(x, y); }
    if (more) return (x, y) => x - y - Number(more[1]);
    if (box) return (x, y) => y - x - Number(box[1]);
    return part ? (x, y) => x - y - Number(part[1]) : null;
}
const dollars = (s) => Number(String(s).replace(/[^\d.]/g, ''));
test('each pair of equations is true for its drawing', () => {
    const pair = (q, rules, note, also = () => null) => {
        const [x, y] = solve(rules, note), m = q.answer.match(/^x=(-?\d+),y=(-?\d+)$/);
        if (m) { close(Number(m[1]), x, note); close(Number(m[2]), y, note); } else assert.deepEqual(numbersIn(q.answerDisplay), [also(x, y)], note);
        return [x, y];
    };
    checked('pairs', {
        'number-pyramid'(q, d, note) {
            const [, two, base] = d.rows;
            pair(q, two.map((n, i) => (x, y) => at2(base[i])(x, y) + at2(base[i + 1])(x, y) - n), note);
        },
        balance(q, d, note) {
            const pan = (side, x, y) => sum(side.map(s => at2(s)(x, y)));
            pair(q, [(x, y) => pan(d.left, x, y) - pan(d.right, x, y), said(q.clue)], note);
        },
        'divided-bar'(q, d, note) {
            const [x, y] = pair(q, [(a, b) => a + b - parseFloat(d.total), said(q.clue)], note);
            close(d.parts[0].share / d.parts[1].share, x / y, note);
        },
        'angle-parts'(q, d, note) {
            const f = d.parts.map(p => at2(p.s)), rules = d.span === 360 ? [(x, y) => f[0](x, y) - f[2](x, y), (x, y) => f[1](x, y) - f[3](x, y), (x, y) => sum(f.map(g => g(x, y))) - 360] : [(x, y) => sum(f.map(g => g(x, y))) - d.span, said(q.clue)];
            const [x, y] = pair(q, rules, note);
            d.parts.forEach((p, i) => close(p.a, f[i](x, y), note));
        },
        'triangle-angles'(q, d, note) {
            const f = d.labels.map(at2), [x, y] = pair(q, [(a, b) => sum(f.map(g => g(a, b))) - 180, said(q.clue)], note);
            [d.a1, d.a2, d.a3].forEach((a, i) => close(a, f[i](x, y), note));
        },
        compound(q, d, note) {
            const f = d.sides.map(s => at2(s.s)), P = amount(q.clue, 'cm'), around = (x, y) => sum(f.map(g => g(x, y)));
            const same = (i, j) => (x, y) => f[i](x, y) - f[j](x, y);
            const rules = d.pts.length === 4 ? (f.length === 4 ? [same(0, 2), same(1, 3)] : [(x, y) => 2 * around(x, y) - P, said(q.clue)]) : d.equal.length === 3 ? [same(0, 1), same(1, 2)] : [same(1, 2), (x, y) => around(x, y) - P];
            const [x, y] = pair(q, rules, note, (a, b) => Math.round(f[0](a, b) * f[1](a, b)));
            const drawn = lengths(d).map(l => l.len), k = drawn[0] / f[0](x, y);
            drawn.forEach((l, i) => close(l, k * f[i](x, y), `${note}, side ${i}`));
        },
        'sector-graph'(q, d, note) {
            const [all] = numbersIn(q.clue), other = d.parts.find(p => /°/.test(p.s)), more = Number(q.clue.match(/and \$(\d+)\$ more/)[1]);
            const [x, y] = pair(q, [(a, b) => a + b - all * (1 - other.share / 360), (a, b) => a - b - more], note);
            close(d.parts[0].share / 360, x / all, note);
            close(d.parts[1].share / 360, y / all, note);
        },
        'line-graph'(q, d, note) {
            const [x, y] = solve(d.lines.map(({ m, c }) => (a, b) => m * a + c - b), note);
            assert.equal(q.answer, `(${x}, ${y})`, note);
            assert.ok(Math.max(Math.abs(x), Math.abs(y)) > d.xMax, `${note} is on the grid`);
            d.points.forEach(([a, b], i) => { const { m, c } = d.lines[i < 2 ? 0 : 1]; close(b, m * a + c, note); assert.ok(Math.abs(a) <= d.xMax && Math.abs(b) <= d.yMax, note); });
        },
        table(q, d, note) {
            const rows = d.rows.map(r => r.map(String)), given = numbersIn(q.clue);
            if (d.head.at(-1) === 'Cost') return void pair(q, rows.map(([, a, b, cost]) => (x, y) => a * x + b * y - dollars(cost)), note, (x, y) => x + y);
            if (rows[0][0] === 'Frequency') {
                const [all, mean] = given, f = rows[0].slice(1).map(at2), score = d.head.slice(1).map(Number);
                return void pair(q, [(x, y) => sum(f.map(g => g(x, y))) - all, (x, y) => sum(f.map((g, i) => score[i] * g(x, y))) - all * mean], note);
            }
            const trip = d.head.includes('Speed'), [n, k] = rows.map(r => r[trip ? 1 : 2]).map(dollars);
            return void pair(q, [(x, y) => x + y - given[0], (x, y) => n * x + k * y - given[1]], note);
        },
    });
});

// ── Inequalities ─────────────────────────────────────────────────────────────
const POINTS = Array.from({ length: 521 }, (_, i) => i / 4 - 30);
const SIGN = { '<': (a, b) => a < b - 1e-9, '>': (a, b) => a > b + 1e-9, '≤': (a, b) => a <= b + 1e-9, '≥': (a, b) => a >= b - 1e-9 };
/** The set an answer describes: "x≥3" or "3≤x<9". */
function setOf(answer) {
    const two = answer.match(/^(-?[\d.]+)([<≤])[a-z]([<≤])(-?[\d.]+)$/), one = answer.match(/^[a-z]([<>≤≥])(-?[\d.]+)$/);
    if (two) return (t) => SIGN[two[2]](Number(two[1]), t) && SIGN[two[3]](t, Number(two[4]));
    return one && ((t) => SIGN[one[1]](t, Number(one[2])));
}
/** Every number is in the set exactly when it makes the drawing's statement true. A size has to be positive. */
function sameSet(q, holds, note, size = false) {
    const set = setOf(q.answer);
    assert.ok(set, `${note}: ${q.answer} is not a set`);
    for (const t of POINTS) if (!size || t > 0) assert.equal(set(t), holds(t), `${note}, at ${t}`);
}
const says = (clue) => (/at least/.test(clue) ? '≥' : /at most|no more than|no longer than/.test(clue) ? '≤' : /less than/.test(clue) ? '<' : /more than|longer than/.test(clue) ? '>' : null);
const toSign = (s) => s.replace(/\\leq/g, '≤').replace(/\\geq/g, '≥');
test('each inequality holds for its drawing, and only there', () => {
    checked('inequalities', {
        'number-line'(q, d, note) {
            const [{ from, to, open }] = d.ranges, ends = [from != null && (open[0] ? '>' : '≥'), to != null && (open[1] ?? open[0] ? '<' : '≤')];
            const inSet = (t) => (!ends[0] || SIGN[ends[0]](t, from)) && (!ends[1] || SIGN[ends[1]](t, to)), ints = Array.from({ length: d.to - d.from + 1 }, (_, i) => d.from + i).filter(inSet);
            const shown = numbersIn(q.answerDisplay), asks = q.clue, k = q.answer.match(/^k = (-?\d+)$/);
            if (k) {
                const [, l, r, n] = toSign(maths(asks).find(m => /k.*x|x.*k/.test(m))).match(/^(.+) ([<>≤≥]) (-?\d+)$/);
                for (const t of POINTS) assert.equal(SIGN[r](value(l, { x: t, k: Number(k[1]) }), Number(n)), inSet(t), `${note}, at ${t}`);
            } else if (/smallest/.test(asks)) assert.deepEqual(shown, [ints[0]], note);
            else if (/largest/.test(asks)) assert.deepEqual(shown, [ints.at(-1)], note);
            else if (/How many/.test(asks)) assert.deepEqual(shown, [ints.length], note);
            else if (/integers/.test(asks)) assert.equal(q.answer, ints.join(', '), note);
            else if (/numbers? (?:are|that)/.test(asks)) assert.equal(q.answer, maths(asks).at(-1).split(', ').map(Number).filter(inSet).join(', '), note);
            else sameSet(q, inSet, note);
        },
        balance(q, d, note) {
            const [v] = letterIn([...d.left, ...d.right]), pan = (side, t) => sum(side.map(s => value(String(s), { [v]: t })));
            sameSet(q, t => (d.heavier === 'left' ? pan(d.left, t) > pan(d.right, t) : pan(d.right, t) > pan(d.left, t)), note);
        },
        'divided-bar'(q, d, note) {
            const labels = d.parts.map(p => p.s), [v] = letterIn(labels);
            if (v) return void sameSet(q, t => SIGN[says(q.clue)](sum(labels.map(s => value(s, { [v]: t }))), amount(q.clue, 'cm')), note);
            const [piece, total, left] = numbersIn(q.clue), most = Array.from({ length: 200 }, (_, n) => n).filter(n => total - n * piece >= left).at(-1);
            close(d.parts[0].share / sum(d.parts.map(p => p.share)), piece / total, note);
            assert.deepEqual(numbersIn(q.answerDisplay), [most], note);
        },
        compound(q, d, note) {
            const list = lengths(d), [v] = letterIn(list.map(l => l.s)), at = (t) => list.map(l => value(l.s, { [v]: t }));
            if (/Any two sides/.test(q.clue)) return void sameSet(q, t => { const [a, b, c] = at(t); return a + b > c + 1e-9 && b + c > a + 1e-9 && a + c > b + 1e-9; }, note);
            const round = (t) => (list.length === 1 ? d.pts.length * t : 2 * sum(at(t))), both = q.clue.match(/more than \$(\d+)\$ cm but less than \$(\d+)\$/);
            sameSet(q, both ? t => round(t) > +both[1] && round(t) < +both[2] : t => SIGN[says(q.clue)](round(t), amount(q.clue, 'cm')), note, true);
        },
        solid(q, d, note) {
            const names = Object.values(d.names).map(String), [v] = letterIn(names);
            sameSet(q, t => SIGN[says(q.clue)](names.reduce((p, s) => p * value(s, { [v]: t }), 1), amount(q.clue, 'cm³')), note, true);
        },
        'line-graph'(q, d, note) {
            const [L, M] = d.lines.map(({ m, c }) => (t) => m * t + c), asked = toSign(maths(q.clue)[0]).match(/ ([<>]) /), sign = asked ? asked[1] : /above/.test(q.clue) ? '>' : '<';
            const [[x, y]] = d.points;
            close(L(x), y, note);
            close(M(x), y, note);
            sameSet(q, t => SIGN[sign](L(t), M(t)), note);
        },
        table(q, d, note) {
            const n = Array.from({ length: 200 }, (_, i) => i), [answer] = numbersIn(q.answerDisplay);
            if (d.rows[0][0] === 'Mark') {
                const marks = d.rows[0].slice(1, -1).map(Number), [goal, count] = numbersIn(q.clue);
                assert.equal(marks.length + 1, count, note);
                const enough = (t) => (sum(marks) + t) / count >= goal - 1e-9;
                return void (answer ? assert.equal(answer, n.find(enough), note) : n.forEach(t => assert.equal(setOf(q.answer)(t), enough(t), `${note}, at ${t}`)));
            }
            if (d.head[1] === 'Cost') return void assert.equal(answer, n.filter(t => dollars(d.rows[0][1]) + t * dollars(d.rows[1][1]) <= amountOf(q.clue)).at(-1), note);
            const cost = d.rows.map(r => r.slice(1).map(dollars));
            assert.ok(q.clue.includes(`"${d.rows[0][0]}"`), note);
            return void assert.equal(answer, n.find(t => cost[0][0] + t * cost[0][1] < cost[1][0] + t * cost[1][1]), note);
        },
        'angle-parts'(q, d, note) {
            const [{ s, a }] = d.parts, [v] = letterIn([s]);
            assert.ok(a > 90 && a < 180, note);
            sameSet(q, t => value(s, { [v]: t }) > 90 && value(s, { [v]: t }) < 180, note);
        },
    });
});
const amountOf = (clue) => Math.max(...numbersIn(clue));

// ── Every module ─────────────────────────────────────────────────────────────
test('the working is written properly and reaches the answer', () => {
    for (const name of Object.keys(MODULES)) each(name, (q, note) => {
        const text = `${q.clue} ${q.answerDisplay} ${q.worked}`;
        assert.ok(!/undefined|NaN|null|Infinity/.test(text), note);
        assert.ok(!/[+-] -|[+-] 0\b|(?<![\d.])1[a-z]|\+ \+/.test(text.replace(/\\\w+/g, '')), `${note} | ${q.worked}`);
        for (const n of q.answerDisplay.match(/-?\d+/g)) assert.ok(q.worked.includes(n), `${note} | ${q.worked}`);
    });
});

test('Easy, Medium and Hard ask different kinds of question', () => {
    for (const [name, { fn }] of Object.entries(MODULES)) {
        const shapes = LEVELS.map(diff => new Set(Array.from({ length: SEEDS }, (_, s) => fn(mulberry32(s * 31 + 5), diff, { stage: 'Stage 5' }).clue.replace(/\$[^$]*\$/g, '#'))));
        shapes.forEach((set, i) => assert.ok(set.size >= 12, `${name} ${LEVELS[i]}: only ${set.size} wordings`));
        const both = [...shapes[2]].filter(c => shapes[1].has(c)).length;
        assert.ok(both / shapes[2].size <= 0.3, `${name}: ${both} of ${shapes[2].size} Hard wordings are used at Medium`);
    }
});

test('labels stay clear of each other', () => {
    const TYPES = new Set(['angle-parts', 'balance', 'number-pyramid', 'machine', 'number-line']);
    const boxOf = (t) => { const w = t.s.length * (t.size || 11) * 0.27, h = (t.size || 11) * 0.36; return [t.x - w, t.y - 2 * h, t.x + w, t.y]; };
    let pairs = 0;
    for (const name of Object.keys(MODULES)) each(name, (q, note) => {
        if (!TYPES.has(q.diagram.type)) return;
        const texts = buildPrims(q.diagram).items.filter(i => i.t === 'text' && i.anchor !== 'start').map(t => ({ s: t.s, box: boxOf(t) }));
        texts.forEach((a, i) => texts.slice(i + 1).forEach(b => {
            assert.ok(a.box[2] <= b.box[0] || b.box[2] <= a.box[0] || a.box[3] <= b.box[1] || b.box[3] <= a.box[1], `${note}: ${a.s} touches ${b.s}`);
            pairs++;
        }));
    });
    assert.ok(pairs > 1000, `${pairs} pairs checked`);
});
