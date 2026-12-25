// =============================================================
// test/topics/percent-pictures.test.mjs — Percentages: questions read from a drawing or set inside another
// topic (generators/exam/percentPictures.js), and the fixes to the older questions. Every answer is worked
// out again from the drawing and the words of the question.
// =============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFS, checkStructure, gen } from '../_helpers.mjs';
import { EXAM_OPS as PICTURES } from '../../generators/exam/percentPictures.js';
import { mulberry32 } from '../../generators/genUtils.js';

const TOPIC = 'Percentages';
const plain = (s) => s.replace(/\{\{\w+:([^}]*)\}\}/g, '$1').replace(/\\,/g, '').replace(/\\\$/g, '');
// "3/4", "1\frac{3}{4}", "0.75" and "75%" as numbers ("75%" reads as 75)
const value = (s) => {
    const m = /(\d*)\\frac\{(\d+)\}\{(\d+)\}|(\d+)\/(\d+)|(\d+(?:\.\d+)?)/.exec(s);
    return m[6] ? Number(m[6]) : Number(m[1] || 0) + Number(m[2] ?? m[4]) / Number(m[3] ?? m[5]);
};
const values = (c) => [...c.matchAll(/\$([^$]*)\$/g)].map(m => value(m[1]));
// Each number of the clue as a percentage of one whole, whichever way it is written
const asPercents = (c) => [...c.matchAll(/\$([^$]*)\$/g)].map(m => (/%/.test(m[1]) ? value(m[1]) : 100 * value(m[1])));
const sum = (list) => list.reduce((t, v) => t + v, 0);
const near = (a, b) => Math.abs(a - b) < 1e-6;
const box = (pts) => [0, 1].map(k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k])));
const area = (pts) => Math.abs(pts.reduce((t, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return t + x * b - a * y; }, 0)) / 2;
const DAY = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
const column = (d, c) => d.points.find(p => c.includes(DAY[p.x] || `by ${p.x}`)).v;
const named = (d, c) => d.parts.filter(p => c.includes(p.name)).sort((a, b) => c.indexOf(a.name) - c.indexOf(b.name));
const bars = (d) => 100 * d.shaded / (d.kind === 'grid' ? 100 : d.parts);

const questions = (op, difficulty, n = 1500) => {
    const out = [];
    for (let seed = 1; seed <= n; seed++) {
        const q = PICTURES[TOPIC][op].fn(mulberry32(seed * 37), difficulty, { stage: 'Stage 4' });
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
        assert.ok(near(value(plain(q.answerDisplay)), e), `shown as ${q.answerDisplay}, expected ${e}. ${L}`);
        assert.doesNotMatch(q.worked, /undefined|NaN|\d\.\d{5,}/, L);
    }
}

test('convert and order: hundred squares, number lines, bars and sectors', () => {
    tried('fdp-convert-order', 'Easy', (c, d) => {
        if (d.type === 'number-line') return 100 * d.marks[0].v;
        const p = /not shaded/.test(c) ? 100 - bars(d) : bars(d);
        return /percentage/.test(c) ? p : p / 100;
    });
    tried('fdp-convert-order', 'Medium', (c, d, q) => {
        if (d.type === 'number-line') {
            const right = asPercents(c).filter(p => near(p, 100 * d.marks[0].v));
            assert.equal(right.length, 1, c);
            return /%/.test(q.answer) ? right[0] : right[0] / 100;
        }
        if (d.type === 'sector-graph') { const share = named(d, c)[0].share; return /its angle|the angle of/.test(c) ? share * 3.6 : share; }
        const p = d.rows.map(r => 100 * r.shaded / r.parts), want = /greatest/.test(c) ? Math.max(...p) : Math.min(...p);
        assert.equal(q.answer[0], d.rows[p.indexOf(want)].s, c);
        return want;
    });
    tried('fdp-convert-order', 'Hard', (c, d) => {
        if (d) { const rest = 100 - sum(d.parts.filter(p => p.s !== '?').map(p => 100 * value(p.s))); return /a decimal/.test(c) ? rest / 100 : rest; }
        const p = asPercents(c);
        return /halfway/.test(c) ? (p[0] + p[1]) / 2 / (/decimal/.test(c) ? 100 : 1) : Math.max(...p) - Math.min(...p);
    });
});

test('find a percentage: bars, graphs, areas and test marks', () => {
    tried('find-pct', 'Easy', (c, d) => values(c).find(v => v >= 100) * (/unshaded/.test(c) ? 100 - bars(d) : bars(d)) / 100);
    tried('find-pct', 'Medium', (c, d) => (d.points ? 100 * column(d, c) / sum(d.points.map(p => p.v)) : values(c)[0] * named(d, c)[0].share / 100));
    tried('find-pct', 'Hard', (c, d) => {
        const v = values(c);
        if (d?.holes) { const inner = area(d.holes[0].pts), all = area(d.pts); return 100 * (/yard is the|area that is the/.test(c) ? inner : all - inner) / all; }
        if (d) { const [a, b] = named(d, c); return v[0] / a.share * (/altogether/.test(c) ? 100 : b.share); }
        if (/out of/.test(c)) return 100 * (v[0] + v[2]) / (v[1] + v[3]);
        const [a, b] = [...c.matchAll(/(\d+)\\%/g)].map(m => Number(m[1])), N = v.find(x => x !== a && x !== b) ?? Math.max(...v);
        return N * (100 - a) / 100 * b / 100;
    });
});

test('increase and decrease: sale prices, growing columns and rectangles, two discounts', () => {
    tried('increase-decrease', 'Easy', (c, d) => values(c)[0] * (100 - bars(d)) / 100);
    const factor = (c, p) => 1 + (/fall|decrease|reduced|smaller/.test(c) ? -p : p) / 100;
    tried('increase-decrease', 'Medium', (c, d) => {
        const m = factor(c, Number(/(\d+)\\%/.exec(c)[1]));
        return (d.points ? column(d, c) : box(d.pts)[/new length/.test(c) ? 0 : 1]) * m;
    });
    tried('increase-decrease', 'Hard', (c, d) => {
        const [a, b] = [...c.matchAll(/(\d+)\\%/g)].map(m => Number(m[1])), v = values(c);
        if (d) return area(d.pts) * (1 + a / 100) * (1 + (/narrower|decreased/.test(c) ? -b : b) / 100);
        if (b) return 100 - (100 - a) * (100 - b) / 100;
        return v[0] - Math.max(v[0] * a / 100, v[2]);
    });
});

test('percentage change and working backwards: columns, bars, sectors and areas', () => {
    tried('reverse-change', 'Easy', (c, d) => {
        if (d.type === 'fraction') return values(c)[0] / bars(d) * 100;
        const [a, b] = d.points.map(p => p.v);
        assert.equal(b > a, /increase/.test(c), c);
        return 100 * Math.abs(b - a) / a;
    });
    tried('reverse-change', 'Medium', (c, d) => {
        if (d.type === 'sector-graph') return values(c)[0] / value(d.parts.find(p => p.s).s) * 100;
        const [a, b] = c.match(/\b20\d\d\b/g).map(y => d.points.find(p => p.x === y).v);
        assert.equal(b > a, /increase/.test(c), c);
        return 100 * Math.abs(b - a) / a;
    });
    tried('reverse-change', 'Hard', (c, d) => {
        const p = Number(/(\d+)\\%/.exec(c)?.[1]);
        if (!d) { const m = 1 + (/goes up|flight rises/.test(c) ? p : -p) / 100; return 100 * Math.abs(1 - m) / m; }
        if (d.points) return Math.max(...d.points.slice(1).map((q, i) => 100 * (q.v - d.points[i].v) / d.points[i].v));
        if (/before/.test(c)) return area(d.pts) / (1 + p / 100);
        const m = 1 + (/reduced|smaller/.test(c) ? -p : p) / 100;
        return 100 * Math.abs(m * m - 1);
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
    for (let seed = 1; seed <= seeds; seed++) out.push(...gen({ topic: TOPIC, difficulty, count: 12, seed: seed * 19, subOpsFilter: { [TOPIC]: [op] } }));
    return out;
};

test('numbers to put in order are never printed in the order asked for', () => {
    for (const difficulty of ['Medium', 'Hard']) {
        const list = older('fdp-convert-order', difficulty).filter(q => /order|smallest to largest|largest to smallest|largest first|smallest first/i.test(q.clue) && !q.diagram);
        assert.ok(list.length > 40, `${difficulty}: only ${list.length}`);
        for (const q of list) {
            const down = /descending|largest first|largest to smallest|greatest first|from largest/i.test(q.clue), shown = asPercents(plain(q.clue));
            const right = [...shown].sort((a, b) => (down ? b - a : a - b));
            assert.notDeepEqual(shown, right, `the clue gives its answer away: ${q.clue}`);
        }
    }
});

test('no answer or working carries the dust of decimal arithmetic', () => {
    for (const op of ['find-pct', 'increase-decrease', 'reverse-change']) for (const difficulty of DIFFS) {
        for (const q of older(op, difficulty, 60)) for (const text of [q.clue, q.answer, q.answerDisplay || '', q.worked]) assert.doesNotMatch(text, /\d\.\d{6,}/, `${q.clue} → ${text}`);
    }
});

test('classes, schools and salaries are the right size, and the articles agree', () => {
    const SIZES = [[/class of \$(\d+)\$/, 16, 30], [/school has \$(\d+)\$/, 100, 2000], [/(?:village|town) has \$(\d+)\$/, 200, 9000], [/\$(\d+)\$-page book/, 60, 900], [/(?:salary|wage) of \$(\d+)\$/, 20000, 200000]];
    let seen = 0;
    for (const op of ['find-pct', 'increase-decrease', 'reverse-change']) for (const difficulty of DIFFS) for (const q of older(op, difficulty)) {
        const c = plain(q.clue);
        assert.doesNotMatch(c, /\b[Aa] (?:attendance|amount|increase)\b|\b[Aa]n (?:price|value|cost|score|membership)\b/, c);
        for (const [re, lo, hi] of SIZES) { const m = re.exec(c); if (!m) continue; seen++; assert.ok(Number(m[1]) >= lo && Number(m[1]) <= hi, c); }
    }
    assert.ok(seen > 40, `only ${seen}`);
});

test('Hard increase and decrease: two changes in a row as one overall change', () => {
    const list = older('increase-decrease', 'Hard').filter(q => /overall/i.test(q.clue) && !q.diagram);
    assert.ok(list.length > 30, `only ${list.length}`);
    for (const q of list) {
        const steps = [...plain(q.clue).matchAll(/(increase|rise|grow|up|decrease|fall|drop|down|discount|reduc|cut)[a-z]*[^%$]*\$(\d+)\\%\$|\$(\d+)\\%\$ (increase|rise|growth|decrease|fall|drop|discount|reduction)/gi)];
        assert.ok(steps.length >= 2, q.clue);
        const m = steps.slice(0, 2).reduce((t, s) => { const w = (s[1] || s[4]).toLowerCase(), p = Number(s[2] || s[3]); return t * (1 + (/^(increase|rise|grow|up)/.test(w) ? p : -p) / 100); }, 1);
        assert.ok(near(value(q.answer), Math.abs(100 * (m - 1))), `expected ${100 * (m - 1)}: ${q.clue} → ${q.answer}`);
    }
});
