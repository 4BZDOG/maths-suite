// =============================================================
// test/topics/fraction-pictures.test.mjs — Fractions: questions read from a drawing or set inside another
// topic (generators/exam/fractionPictures.js), and the fixes to the older questions. Every answer is
// worked out again from the drawing and the words of the question.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFS, checkStructure, gen } from '../_helpers.mjs';
import { EXAM_OPS as PICTURES } from '../../generators/exam/fractionPictures.js';
import { mulberry32 } from '../../generators/genUtils.js';

const TOPIC = 'Fractions';
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const plain = (s) => s.replace(/\{\{\w+:([^}]*)\}\}/g, '$1').replace(/\\,/g, '');
// "3/4", "2 3/8 m", "2\frac{3}{8}" and "12" as numbers
const value = (s) => {
    const m = /(?:(\d+)\s*)?\\frac\{(\d+)\}\{(\d+)\}|(?:(\d+) )?(\d+)\/(\d+)|(\d+(?:\.\d+)?)/.exec(s);
    return m[7] ? Number(m[7]) : Number(m[1] ?? m[4] ?? 0) + Number(m[2] ?? m[5]) / Number(m[3] ?? m[6]);
};
const values = (c) => [...c.replace(/\\\$/g, '').matchAll(/\$([^$]*)\$/g)].map(m => value(m[1]));
const fractionsIn = (c) => [...c.matchAll(/(\d*)\\frac\{(\d+)\}\{(\d+)\}/g)].map(m => value(m[0]));
const near = (a, b) => Math.abs(a - b) < 1e-9;
const area = (pts) => Math.abs(pts.reduce((t, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return t + x * b - a * y; }, 0)) / 2;
// The two lengths written on a drawing (a third may be "?")
const lengths = (d) => d.sides.filter(s => s.s && s.s !== '?').map(s => value(s.s));
const sum = (list) => list.reduce((t, v) => t + v, 0);

const questions = (op, difficulty, n = 1500) => {
    const out = [];
    for (let seed = 1; seed <= n; seed++) {
        const q = PICTURES[TOPIC][op].fn(mulberry32(seed * 31), difficulty, { stage: 'Stage 4' });
        if (q) out.push({ ...q, c: plain(q.clue) });
    }
    return out;
};
function tried(op, difficulty, answer) {
    const list = questions(op, difficulty);
    assert.ok(list.length > 1400, `${op}/${difficulty}: only ${list.length} questions`);
    for (const q of list) {
        const L = `${op}/${difficulty}: ${q.c} → ${q.answer} (${q.worked})`, e = answer(q.c, q.diagram, q);
        checkStructure({ id: 'x', topic: TOPIC, difficulty, notes: '', ...q }, L, assert);
        assert.ok(near(value(q.answer), e), `expected ${e}. ${L}`);
        assert.ok(near(value(q.answerDisplay.replace(/\\,/g, '')), e), `shown as ${q.answerDisplay}, expected ${e}. ${L}`);
        const f = /^(\d+)\/(\d+)$/.exec(q.answer);
        if (f) assert.equal(gcd(+f[1], +f[2]), 1, `not in simplest form. ${L}`);
        assert.doesNotMatch(q.worked, /undefined|NaN|\d\.\d{5,}/, L);
    }
}

test('simplify and convert: number lines, bars, angles, graphs and areas', () => {
    tried('simplify-convert', 'Easy', (c, d) => (d.type === 'number-line' ? d.marks[0].v : d.rows[1].shaded));
    tried('simplify-convert', 'Medium', (c, d) => {
        if (d.type === 'number-line') return d.marks[0].v;
        if (d.type === 'sector-graph') return d.parts.find(p => c.includes(`the ${p.name} sector`)).share / 360;
        const full = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
        return d.points.find(p => c.includes(full[p.x] || `by ${p.x}?`)).v / sum(d.points.map(p => p.v));
    });
    tried('simplify-convert', 'Hard', (c, d) => {
        if (d.type === 'number-line') return (d.marks[0].v + d.marks[1].v) / 2;
        if (d.type === 'sector-graph') return (360 - sum(d.parts.filter(p => p.s !== '?').map(p => parseInt(p.s, 10)))) / 360;
        const inner = area(d.holes[0].pts), all = area(d.pts), name = /rectangular (pond|pool|garden bed) inside|is a (pond|pool|garden bed)/.exec(c);
        const asked = /is (?:the )?([a-z ]+?)(?:\?|\.)/.exec(c.slice(c.search(/[Ff]raction of/)))[1];
        return (asked === (name[1] || name[2]) ? inner : all - inner) / all;
    });
});

test('fraction of an amount: bars, slices, plans, tanks and sector graphs', () => {
    tried('fraction-of', 'Easy', (c, d) => values(c)[0] * d.shaded / d.parts);
    tried('fraction-of', 'Medium', (c, d) => {
        if (d.type === 'fraction') return values(c)[0] * d.parts / d.shaded;
        const f = fractionsIn(c)[0];
        return area(d.pts) * (/that is left|is not/.test(c) ? 1 - f : f);
    });
    tried('fraction-of', 'Hard', (c, d) => {
        const f = fractionsIn(c);
        if (!d) return values(c)[0] * (1 - f[0]) * (1 - f[1]);
        if (d.type === 'solid') { const V = d.dims.l * d.dims.w * d.dims.h / 1000; return V * (/more litres|must be added/.test(c) ? 1 - f[0] : f[0]); }
        if (d.type === 'sector-graph') return values(c)[0] / (1 - sum(d.parts.filter(p => p.s).map(p => value(p.s))));
        return area(d.pts) * (1 - f[0]) * Number(/\\\$(\d+)\$ per/.exec(c)[1]);
    });
});

test('add and subtract: bars, jumps, perimeters and distances', () => {
    tried('add-subtract', 'Easy', (c, d) => {
        if (d.type === 'number-line') { const [a, b] = fractionsIn(c), e = /back|ac\{\d+\}\{\d+\} - /.test(c) ? a - b : a + b; assert.ok(near(d.jumps[0].to, e), c); return e; }
        return d.rows ? sum(d.rows.map(r => r.shaded / r.parts)) : 1 - d.shaded / d.parts;
    });
    tried('add-subtract', 'Medium', (c, d) => {
        if (d.rows) { const [a, b] = d.rows.map(r => r.shaded / r.parts); return /more|difference/.test(c) ? Math.abs(a - b) : a + b; }
        if (d.type === 'compound') return sum(lengths(d)) * (/plus the width|strip of tape/.test(c) ? 1 : 2);
        return 1 - sum(d.parts.filter(p => p.s !== '?').map(p => value(p.s)));
    });
    tried('add-subtract', 'Hard', (c, d) => {
        if (d.type === 'divided-bar') return values(c)[0] - sum(d.parts.filter(p => p.s !== '?').map(p => value(p.s)));
        return d.pts.length === 6 ? 2 * sum(lengths(d)) : values(c)[0] / 2 - lengths(d)[0];
    });
});

test('multiply and divide: repeated bars, areas, jumps, bottles and speed', () => {
    tried('multiply-divide', 'Easy', (c, d) => sum(d.rows.map(r => r.shaded / r.parts)));
    tried('multiply-divide', 'Medium', (c, d) => {
        if (d.type === 'fraction') return d.across / d.cols * d.down / d.rows;
        if (d.type === 'number-line') return d.to / (d.jumps[0].to - d.jumps[0].from);
        return lengths(d)[0] * lengths(d)[1];
    });
    tried('multiply-divide', 'Hard', (c, d) => {
        const v = values(c);
        if (d) return d.sides.some(s => s.s === '?') ? v[0] / lengths(d)[0] : lengths(d)[0] * lengths(d)[1] / (d.pts.length === 3 ? 2 : 1);
        if (/km\/h/.test(c)) return /Find the time|How many minutes/.test(c) ? v[0] / v[1] * 60 : v[0] * v[1] / 60;
        return Math.floor(v[0] / v[1] + 1e-9);
    });
});

test('every kind of picture question keeps its share', () => {
    for (const op of Object.keys(PICTURES[TOPIC])) for (const difficulty of DIFFS) {
        const kinds = new Map(), list = questions(op, difficulty, 600);
        for (const q of list) { const k = `${q.diagram?.type}|${q.diagram?.kind || ''}`; kinds.set(k, (kinds.get(k) || 0) + 1); }
        for (const [k, n] of kinds) assert.ok(n > list.length * 0.08, `${op}/${difficulty}: ${k} is only ${n} of ${list.length}`);
    }
});

// ── The older questions ──────────────────────────────────────────────────────
const older = (op, difficulty, seeds = 120) => {
    const out = [];
    for (let seed = 1; seed <= seeds; seed++) out.push(...gen({ topic: TOPIC, difficulty, count: 12, seed: seed * 17, subOpsFilter: { [TOPIC]: [op] } }));
    return out;
};

test('fractions to put in order are never printed in the order asked for', () => {
    const list = older('simplify-convert', 'Hard').filter(q => /in order|Order these/.test(q.clue));
    assert.ok(list.length > 40, `only ${list.length}`);
    for (const q of list) {
        const shown = fractionsIn(q.clue), right = [...shown].sort((a, b) => a - b);
        assert.deepEqual(fractionsIn(q.answer), right, q.clue);
        assert.notDeepEqual(shown, right, `the clue gives its answer away: ${q.clue}`);
    }
});

test('two people never eat more than one whole pizza', () => {
    const list = older('add-subtract', 'Hard').filter(q => /Ben (?:eats|ate)/.test(q.clue));
    assert.ok(list.length > 30, `only ${list.length}`);
    for (const q of list) assert.ok(sum(fractionsIn(q.clue)) <= 1 + 1e-9, q.clue);
});

test('amounts are the right size: classes, pizzas and seasons', () => {
    let seen = 0;
    for (const q of older('fraction-of', 'Easy', 240)) {
        const m = /class has \$(\d+)\$|pizza has \$(\d+)\$|plays \$(\d+)\$ games/.exec(q.clue);
        if (!m) continue;
        seen++;
        const [, students, slices, games] = m.map(Number);
        if (students) assert.ok(students >= 18 && students <= 30, q.clue);
        if (slices) assert.ok(slices >= 6 && slices <= 12, q.clue);
        if (games) assert.ok(games >= 6 && games <= 24, q.clue);
    }
    assert.ok(seen > 40, `only ${seen}`);
});

test('worded sums, differences and products carry their unit', () => {
    const units = [[/ribbon|sheet of paper|plank/, / m²?$/], [/walks? \$/, / km$/], [/cups? of/, / cups?$/], [/jugs/, / L$/]];
    let seen = 0;
    for (const [op, difficulty] of [['add-subtract', 'Medium'], ['add-subtract', 'Hard'], ['multiply-divide', 'Medium']]) {
        for (const q of older(op, difficulty)) for (const [scene, unit] of units) {
            if (q.diagram || !scene.test(q.clue)) continue;
            assert.match(q.answerDisplay, unit, q.clue);
            seen++;
        }
    }
    assert.ok(seen > 100, `only ${seen}`);
});

test('a mixed number is set as a fraction, never as "8 2/5"', () => {
    const list = older('simplify-convert', 'Medium').filter(q => /mixed number/.test(q.clue) && !q.diagram);
    assert.ok(list.length > 30, `only ${list.length}`);
    for (const q of list) {
        assert.match(q.answerDisplay, /^\$\d+\\frac\{\d+\}\{\d+\}\$$/, q.clue);
        assert.ok(near(value(q.answerDisplay), fractionsIn(q.clue)[0]), q.clue);
    }
});

test('Hard equivalent fractions have to be simplified first', () => {
    const list = older('simplify-convert', 'Hard').filter(q => /\\square/.test(q.clue));
    assert.ok(list.length > 40, `only ${list.length}`);
    for (const q of list) {
        const [, a, b, c, d] = /\\frac\{(\d+)\}\{(\d+)\} = \\frac\{(\d+|\\square)\}\{(\d+|\\square)\}/.exec(q.clue), x = Number(q.answer);
        assert.equal(a * (d === '\\square' ? x : d), b * (c === '\\square' ? x : c), q.clue);
        assert.ok(gcd(+a, +b) > 1, `already in simplest form: ${q.clue}`);
        const [p, r] = c === '\\square' ? [+b, +d] : [+a, +c];
        assert.ok(p % r && r % p, `one step is enough: ${q.clue}`);
    }
});

test('Hard division: mixed numbers, missing factors and two operations', () => {
    const list = older('multiply-divide', 'Hard').filter(q => !q.diagram && /\\div|\\square|of a number is|The product of|go into|Divide/.test(q.clue));
    const ops = { mixed: 0, missing: 0, two: 0, one: 0 };
    for (const q of list) {
        const f = fractionsIn(q.clue), got = value(q.answer);
        let e;
        if (/go into/.test(q.clue)) { e = f[1] / f[0]; ops.mixed++; }
        else if (/\\square|of a number is/.test(q.clue)) { e = f[1] / f[0]; ops.missing++; }
        else if (/The product of/.test(q.clue)) { e = f[0] / f[1]; ops.missing++; }
        else if (f.length === 3) { e = / \+ /.test(q.clue) ? f[0] + f[1] / f[2] : f[0] * f[1] / f[2]; ops.two++; }
        else { e = f[0] / f[1]; ops[/\d\\frac/.test(q.clue) ? 'mixed' : 'one']++; }
        assert.ok(near(got, e), `expected ${e}: ${q.clue} → ${q.answer}`);
        assert.ok(near(value(q.answerDisplay || q.answer), e), `${q.clue} → ${q.answerDisplay}`);
    }
    for (const [k, n] of Object.entries(ops)) assert.ok(n > 30, `${k}: only ${n}`);
});
